import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync,readdirSync} from 'node:fs'
import {dirname,join,posix} from 'node:path'
import {fileURLToPath} from 'node:url'
import {lines} from '../site/play/sound.js'
import {story} from '../site/play/radio.js'

const root=fileURLToPath(new URL('../site/',import.meta.url))
const file=name=>readFileSync(join(root,name))
const text=name=>file(name).toString()
const files=new Set(readdirSync(root,{recursive:true,withFileTypes:true})
  .filter(e=>e.isFile()).map(e=>posix.join((e.parentPath??e.path).slice(root.length),e.name)))

test('the site resolves static paths under /lungsea/ and ships only runtime files',()=>{
  for(const name of files){
    assert.match(name,/^(?:\.nojekyll|[^.][a-z0-9/.-]*\.(?:html|js|css|txt|wasm|mp3|mp4|webp|svg|vtt|woff2|png|webmanifest))$/i)
    if(!/\.(css|html|js)$/.test(name))continue
    const source=text(name)
    const references=source.matchAll(/(?:\bsrc="|\bposter="|\bhref="|\burl\(['"]?|\bfrom ['"])([^"'(){}$\s]+)/g)
    for(const [fragment,path] of references){
      if(fragment.startsWith('href=')&&(path.startsWith('https://')||path.startsWith('#')))continue
      assert.ok(!path.startsWith('/')&&!path.includes(':'),name+' loads '+path)
      const local=posix.join(dirname(name),path.endsWith('/')?path+'index.html':path)
      assert.ok(files.has(local),name+' points to missing '+local)
    }
  }
  assert.ok(files.has('.nojekyll'))
  assert.match(text('index.html'),/https:\/\/github\.com\/nearbycoder\/lungsea"/)
  for(const name of ['index.html','play/screens.js'])assert.match(text(name),/https:\/\/buymeacoffee\.com\/nearbycoder"/)
})

test('every performed line has an audio file, a speaker and a caption',()=>{
  assert.equal(Object.keys(lines).length,24)
  for(const id of Object.values(story).flat())assert.ok(lines[id],id)
  for(const [id,line] of Object.entries(lines)){
    assert.ok(line.text.length>5 && line.speaker && line.length>1,id)
    const data=file('sound/'+id+'.mp3')
    assert.ok(data.length>9000*line.length,id+' is truncated')
  }
  assert.equal(lines.n4.text,'Our little reef is breathing.')
  assert.deepEqual(file('media/voice.mp3'),file('sound/n4.mp3'))
})

test('the trailer puts its index before the H.264 and AAC data and has a matching caption track',()=>{
  const video=file('media/trailer-720.mp4')
  const boxes=[]
  for(let offset=0;offset<video.length;){
    const bytes=video.readUInt32BE(offset)
    assert.ok(bytes>=8 && offset+bytes<=video.length)
    boxes.push(video.toString('ascii',offset+4,offset+8))
    offset+=bytes
  }
  assert.equal(boxes[0],'ftyp')
  assert.ok(boxes.includes('moov')&&boxes.indexOf('moov')<boxes.indexOf('mdat'))
  for(const codec of ['avc1','mp4a'])assert.ok(video.includes(codec),codec)
  const [header,...cues]=text('media/trailer.vtt').trim().split(/\n\n+/)
  assert.equal(header,'WEBVTT')
  assert.equal(cues.length,20)
  let previous=0
  for(const cue of cues){
    const [time,...body]=cue.split('\n')
    assert.match(time,/^00:00:\d{2}\.\d{3} --> 00:00:\d{2}\.\d{3}$/)
    const [lo,hi]=time.split(' --> ').map(v=>Number(v.slice(6)))
    assert.ok(lo>=previous&&lo<hi&&hi<=60&&body.join('').trim().length>0,cue)
    previous=hi
  }
})
