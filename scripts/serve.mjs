// Zero-dependency static server. Expose the same project subpath used by Pages.
import http from 'node:http'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { extname, resolve, sep } from 'node:path'
const root = fileURLToPath(new URL('../site/', import.meta.url))
const mime = {
  '.txt': 'text/plain; charset=utf-8', '.html': 'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8', '.json':'application/json',
  '.wasm':'application/wasm', '.mp3':'audio/mpeg', '.webp':'image/webp',
  '.svg':'image/svg+xml', '.mp4':'video/mp4', '.vtt':'text/vtt', '.woff2':'font/woff2',
  '.png':'image/png', '.webmanifest':'application/manifest+json'
}

export async function serve(port=0) {
  const server = http.createServer(async (req,res) => {
    try {
      let path = decodeURIComponent(new URL(req.url,'http://localhost').pathname)
      if (path === '/' || path === '/lungsea' || path === '/lungsea/play') {
        res.writeHead(302,{ Location: path === '/' ? '/lungsea/' : path + '/' }).end()
        return
      }
      if (!path.startsWith('/lungsea/')) throw Error()
      if (path.endsWith('/')) path += 'index.html'
      const f = resolve(root, path.slice('/lungsea/'.length))
      if (!f.startsWith(resolve(root)+sep)) throw Error()
      const data = await readFile(f)
      const headers = { 'Content-Type': mime[extname(f)] || 'text/plain', 'Accept-Ranges':'bytes', 'Cache-Control':'no-cache' }
      const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '')
      if (range) {
        const lo=Number(range[1]), hi=Math.min(data.length-1,range[2]?Number(range[2]):data.length-1)
        if (lo > hi) return res.writeHead(416).end()
        res.writeHead(206, {...headers, 'Content-Range': 'bytes '+lo+'-'+hi+'/'+data.length, 'Content-Length':hi-lo+1}).end(data.subarray(lo,hi+1))
      } else res.writeHead(200, {...headers, 'Content-Length':data.length}).end(data)
    } catch { res.writeHead(404).end('Outside the survey area') }
  })
  await new Promise(resolve => server.listen(port,'127.0.0.1',resolve))
  return {url:'http://127.0.0.1:'+server.address().port+'/lungsea/', close:()=>server.close()}
}

if(process.argv[1] === fileURLToPath(import.meta.url)) console.log((await serve(Number(process.env.PORT)||8427)).url)
