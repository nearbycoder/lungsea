// Render the closing title from the same artwork, lettering and crest as the field station.
import {mkdir} from 'node:fs/promises'
import {chromium} from 'playwright'
import {serve} from './serve.mjs'

const server=await serve()
const browser=await chromium.launch()
try {
  await mkdir('.work/film',{recursive:true})
  const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:2})
  await page.route('**/closing.html',r=>r.fulfill({contentType:'text/html',body:`
    <!doctype html><meta charset="utf-8">
    <link rel="stylesheet" href="./type.css">
    <style>
      body{margin:0;background:url(media/cover.webp) center /cover no-repeat}
      main{width:100vw;height:100vh;display:flex;align-items:center;background:
        linear-gradient(90deg,#00152cea,#01172ca3 30%,transparent 70%),
        radial-gradient(ellipse at center,transparent 44%,#03243c99)}
      section{text-align:center;margin-left:78px;margin-bottom:13px;width:553px}
      .station{display:flex;color:var(--gold);justify-content:center;align-items:center;gap:24px}
      .station:before,.station:after{content:"";display:block;width:78px;height:1px;background:#ffd67eb0}
      .station span{width:62px}
      h1.wordmark{font-size:168px;margin:2px 0 63px -.042em;text-shadow:0 5px 15px #02172d33}
      .kicker{font-size:17px;letter-spacing:.16em;color:var(--gold)}
      p{font-size:26px;line-height:1.6;font-weight:570;letter-spacing:.01em}
    </style>
    <main><section>
      <div class="station"><span data-crest></span></div>
      <h1 class="wordmark">Lungsea</h1>
      <div class="kicker">Play free in your browser</div>
      <p>nearbycoder.github.io/lungsea</p>
    </section></main>
    <script type="module">import {decorate} from './icons.js'; decorate()</script>`}))
  await page.goto(server.url+'closing.html')
  await page.evaluate(async()=>document.fonts.ready)
  await page.screenshot({path:'.work/film/card.png'})
}finally{await browser.close();server.close()}
