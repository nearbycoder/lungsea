// Verify the bytes players receive, including paths outside the first dive.
// With LUNGSEA_URL set, test a public deployment against the current tree.
import assert from 'node:assert/strict'
import {readFile,readdir} from 'node:fs/promises'
import {extname} from 'node:path'
import {serve} from '../scripts/serve.mjs'

const site=process.env.LUNGSEA_URL?{url:process.env.LUNGSEA_URL,close(){}}:await serve()
const types={'.html':'text/html','.css':'text/css','.wasm':'application/wasm',
  '.js':'text/javascript application/javascript','.vtt':'text/vtt','.mp4':'video/mp4',
  '.mp3':'audio/mpeg audio/mp3','.svg':'image/svg+xml','.webp':'image/webp','.woff2':'font/woff2 application/font-woff2',
  '.txt':'text/plain','.png':'image/png','.webmanifest':'application/manifest+json'}
const actual=new Set()
let total=0

async function check(file){
  if(file.endsWith('.nojekyll'))return
  const path=file.replace(/index\.html$/,'')
  const local=await readFile('site/'+file)
  const response=await fetch(new URL(path,site.url),{signal:AbortSignal.timeout(60000)})
  assert.ok(response.status===200,response.status+' '+file)
  const mime=response.headers.get('content-type')?.split(';')[0]
  assert.ok(types[extname(file)].split(' ').includes(mime),file+' MIME '+mime)
  const data=Buffer.from(await response.arrayBuffer())
  assert.ok(data.equals(local),'Bytes differ for '+file+' ('+data.length+' versus '+local.length+')')
  if(file==='play/game.wasm')assert.ok(WebAssembly.validate(data))
  total+=data.length
  actual.add(file)
}
async function collect(folder=''){
  const entries=await readdir('site/'+folder,{withFileTypes:true})
  const paths=[]
  for(const entry of entries){
    if(entry.isFile())paths.push(folder+entry.name)
    if(entry.isDirectory())paths.push(...await collect(folder+entry.name+'/'))
  }
  return paths
}
try{
  const paths=await collect()
  for(let i=0;i<paths.length;i+=4)await Promise.all(paths.slice(i,i+4).map(check))
  console.log('PASS',site.url,actual.size,'responses equal to',total,'local bytes')
  const path='media/trailer-720.mp4'
  const movie=await readFile('site/'+path)
  for(const lo of [0,Math.floor(movie.length/2),movie.length-512]){
    const hi=lo+511
    const req=await fetch(new URL(path,site.url),{headers:{Range:'bytes='+lo+'-'+hi},signal:AbortSignal.timeout(30000)})
    assert.equal(req.status,206)
    assert.equal(req.headers.get('content-range'),'bytes '+lo+'-'+hi+'/'+movie.length)
    assert.ok(movie.subarray(lo,hi+1).equals(Buffer.from(await req.arrayBuffer())))
  }
  console.log('PASS trailer seeks at the beginning, middle and end')
}finally{site.close()}
