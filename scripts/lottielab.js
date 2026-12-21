import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {createServer} from 'node:http'
import {readFileSync,statSync} from 'node:fs'
import {resolve} from 'node:path'
import puppeteer from 'puppeteer-core'

// This opt-in lab accepts only the reviewed pair, not arbitrary browser code.
const files = [
  ['/runtime.js','index.js','text/javascript',165095,'476c7fa8cb58aa021c2a084ad8d6566beed306b6bdb582f64d3f37315405b94f'],
  ['/player.wasm','dotlottie-player.wasm','application/wasm',1238072,'92822207905406eee4f0785e8d4a99a504a24db6f658abfaec074a9420471b25'],
]
const [dist,...extra] = process.argv.slice(2)
const executablePath = process.env.HYPERFRAMES_BROWSER_PATH
if (!dist || extra.length || !executablePath)
  throw new Error('Usage: HYPERFRAMES_BROWSER_PATH=CHROME node scripts/lottielab.js DOTLOTTIE_0_80_0_DIST')
const resources = new Map(files.map(([route,name,type,size,hash]) => {
  const path = resolve(dist,name)
  const st = statSync(path)
  assert(st.isFile() && st.size === size, 'Unexpected runtime file or size: '+name)
  const bytes = readFileSync(path)
  assert.equal(createHash('sha256').update(bytes).digest('hex'),hash,'Unreviewed runtime: '+name)
  return [route,{bytes,type}]
}))
const server = createServer((req,res) => {
  res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self'; worker-src 'none'; img-src 'none'; base-uri 'none'; form-action 'none'")
  res.setHeader('X-Content-Type-Options','nosniff')
  const entry = resources.get(req.url)
  if (req.method !== 'GET') { res.writeHead(405).end(); return }
  if (entry) { res.writeHead(200,{'Content-Type':entry.type}).end(entry.bytes); return }
  if (req.url === '/') { res.writeHead(200,{'Content-Type':'text/html'}).end('<!doctype html><title>GUFLIX overlay lab</title>'); return }
  res.writeHead(404).end()
})
let browser
try {
  await new Promise((yes,no)=>{server.once('error',no);server.listen(0,'127.0.0.1',yes)})
  const base = 'http://127.0.0.1:'+server.address().port
  browser = await puppeteer.launch({executablePath,timeout:15000,args:[
    '--disable-background-networking','--disable-dev-shm-usage',
    ...(process.env.STUDIO_CONTAINER==='1'?['--no-sandbox']:[]),
  ]})
  const report = []
  for (const [w,h,missing] of [[960,540,false],[540,960,false],[540,960,true]]) {
    const page = await browser.newPage()
    const outside = [], requests = []
    try {
      await page.setRequestInterception(true)
      page.on('request',req=>{
        const url = req.url()
        if (new URL(url).origin !== base) { outside.push(new URL(url).origin); return req.abort() }
        requests.push(new URL(url).pathname)
        return req.continue()
      })
      await page.goto(base,{timeout:10000})
      const result = await page.evaluate(async (w,h,missing)=>{
        const {DotLottie} = await import('/runtime.js')
        DotLottie.setWasmUrl(location.origin + (missing ? '/missing.wasm' : '/player.wasm'))
        const canvas = document.createElement('canvas')
        canvas.width=w; canvas.height=h
        const scale = {a:0,k:[100,100,100]}
        const data = {
          v:'5.9.0',fr:30,ip:0,op:30,w,h,nm:'GUFLIX original moving dot',ddd:0,assets:[],
          layers:[{ty:4,ind:1,nm:'Dot',sr:1,ip:0,op:30,st:0,bm:0,ks:{
            o:{a:0,k:100},r:{a:0,k:0},s:scale,a:{a:0,k:[0,0,0]},
            p:{a:1,k:[
              {t:0,s:[w*.25,h*.5,0],e:[w*.75,h*.5,0],i:{x:.667,y:1},o:{x:.333,y:0}},
              {t:29,s:[w*.75,h*.5,0]},
            ]},
          },shapes:[{ty:'el',p:{a:0,k:[0,0]},s:{a:0,k:[80,80]},d:1},{ty:'fl',c:{a:0,k:[1,.3,.05,1]},o:{a:0,k:100},r:1}]}],
        }
        const player = new DotLottie({canvas,data,autoplay:false,loop:false,useFrameInterpolation:false,
          renderConfig:{devicePixelRatio:1,autoResize:false}})
        try {
          const state=await new Promise(resolve=>{
            if (player.isLoaded) { resolve('load'); return }
            const timer=setTimeout(()=>resolve('timeout'),4000)
            for (const event of ['load','loadError']) player.addEventListener(event,()=>{
              clearTimeout(timer); resolve(event)
            })
          })
          if (state!=='load') return {state}
          const ctx=canvas.getContext('2d')
          const samples=[]
          for (const frame of [0,15,29,15,0]) {
            player.setFrame(frame)
            await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
            const rgba=ctx.getImageData(0,0,w,h).data
            let pixels=0, xsum=0
            for(let i=3;i<rgba.length;i+=4) if(rgba[i]) {pixels++;xsum+=((i-3)/4)%w}
            samples.push({frame:player.currentFrame,pixels,centerX:xsum/pixels,cornerAlpha:rgba[3],png:canvas.toDataURL()})
          }
          const repeats=samples[0].png===samples[4].png && samples[1].png===samples[3].png
          return {state,repeats,width:canvas.width,height:canvas.height,samples:samples.map(({png,...s})=>s)}
        } finally { player.destroy() }
      },w,h,missing)
      assert.deepEqual(outside,[],'Overlay tried to contact an external origin')
      if (missing) {
        assert.equal(result.state,'loadError','Missing WASM must fail clearly without fallback')
        assert(requests.includes('/missing.wasm') && !requests.includes('/player.wasm'))
      } else {
        assert(requests.includes('/player.wasm'))
        assert.deepEqual([result.state,result.repeats,result.width,result.height],['load',true,w,h])
        assert.deepEqual(result.samples.map(s=>s.frame),[0,15,29,15,0])
        assert(result.samples.every(s=>s.cornerAlpha===0 && s.pixels>1000 && s.pixels<10000))
        assert(result.samples[2].centerX-result.samples[0].centerX>w*.45)
      }
      report.push({w,h,missing,state:result.state,requests})
    } finally {await page.close()}
  }
  console.log(JSON.stringify(report,null,2))
} finally {
  try {await browser?.close()} finally {server.close()}
}
