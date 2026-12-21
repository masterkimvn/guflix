import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {createServer} from 'node:http'
import {existsSync,lstatSync,mkdirSync,mkdtempSync,readFileSync,rmSync,statSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import puppeteer from 'puppeteer-core'

// This opt-in lab accepts only the reviewed pair, not arbitrary browser code.
const files = [
  ['/runtime.js','index.js','text/javascript',165095,'476c7fa8cb58aa021c2a084ad8d6566beed306b6bdb582f64d3f37315405b94f'],
  ['/player.wasm','dotlottie-player.wasm','application/wasm',1238072,'92822207905406eee4f0785e8d4a99a504a24db6f658abfaec074a9420471b25'],
]
const [dist,...extra] = process.argv.slice(2)
const composite = extra.length === 1 && extra[0] === '--composite'
const exportMode = extra.length === 3 && extra[0] === '--export'
const executablePath = process.env.HYPERFRAMES_BROWSER_PATH
if (!dist || (extra.length && !composite && !exportMode) || !executablePath)
  throw new Error('Usage: HYPERFRAMES_BROWSER_PATH=CHROME node scripts/lottielab.js DOTLOTTIE_0_80_0_DIST [--composite|--export INPUT.json NEW_DIRECTORY]')

function loadVector(path) {
  const stat=lstatSync(path)
  assert(stat.isFile() && stat.size <= 128*1024 && /\.json$/i.test(path),'Expected a local Lottie JSON file up to 128 KiB')
  const raw=readFileSync(path)
  assert(raw.length<=128*1024,'Lottie JSON exceeds 128 KiB')
  const data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw))
  assert(data && data.fr===30 && data.ip===0 && Number.isInteger(data.op) && data.op>=1 && data.op<=60,
    'Expected an animation starting at frame 0, up to 60 frames at 30 fps')
  assert([[540,960],[960,540]].some(([w,h])=>data.w===w && data.h===h),'Canvas must be 540x960 or 960x540')
  assert((data.assets===undefined || (Array.isArray(data.assets) && !data.assets.length)) &&
    !data.fonts && !data.chars && !data.ddd && Array.isArray(data.layers) &&
    data.layers.length>=1 && data.layers.length<=16 &&
    data.layers.every(layer=>layer?.ty===4 && !layer.ddd && Array.isArray(layer.shapes)),
  'Only 2D shape layers without embedded media, precomps or fonts are supported')
  const shapeTypes=new Set(['el','rc','fl','st','tr','gr','sh'])
  const prohibited=new Set(['__proto__','constructor','prototype','refId','ef','tm'])
  let nodes=0
  function check(value,key,depth) {
    assert(depth<=24 && ++nodes<=16000,'Vector structure exceeds lab limits')
    if (typeof value==='string') {
      assert((key==='ty' && shapeTypes.has(value)) ||
        (['v','nm','mn','cl','ln'].includes(key) && value.length<=120),
      'Unsupported text field, expression or external asset reference: '+key)
    } else if (typeof value==='number') {
      assert(Number.isFinite(value) && Math.abs(value)<=100000,'Invalid numeric vector value')
    } else if (Array.isArray(value)) {
      for(const item of value) check(item,key,depth+1)
    } else if(value && typeof value==='object') {
      for(const [name,v] of Object.entries(value)) {
        assert(!prohibited.has(name),'Unsupported vector property: '+name)
        check(v,name,depth+1)
      }
    }
  }
  check(data,'',0)
  return data
}
const vector=exportMode ? loadVector(extra[1]) : null
const destination=vector ? resolve(extra[2]) : null
assert(!destination || !existsSync(destination),'Output directory already exists')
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
// Encode a real plate, then composite the PNGs at frames 10–39 without changing its audio.
function verifyComposite(pngs,w,h) {
  const dir=mkdtempSync(join(tmpdir(),'guflix-overlay-'))
  const ff=(...args)=>execFileSync('ffmpeg',['-nostdin','-v','error','-xerror','-n',...args],{
    timeout:30000,maxBuffer:32*1024*1024,
  })
  try {
    assert.equal(pngs.length,30)
    for(const [i,png] of pngs.entries()) {
      assert(png.startsWith('data:image/png;base64,'))
      writeFileSync(join(dir,i+'.png'),Buffer.from(png.split(',')[1],'base64'),{flag:'wx'})
    }
    const source=join(dir,'plate.mp4'), result=join(dir,'composite.mp4')
    ff('-f','lavfi','-i','color=c=0x2040A0:s='+w+'x'+h+':r=30:d=1.6',
      '-f','lavfi','-i','sine=frequency=440:sample_rate=48000:duration=1.6',
      '-c:v','libx264','-threads','2','-pix_fmt','yuv420p','-c:a','aac',source)
    ff('-filter_complex_threads','1','-i',source,'-framerate','30','-start_number','0',
      '-i',join(dir,'%d.png'),'-filter_complex',
      "[1:v]setpts=PTS+10/(30*TB)[layer];[0:v][layer]overlay=eof_action=pass:repeatlast=0:alpha=straight[v]",
      '-map','[v]','-map','0:a','-c:v','libx264','-threads','2','-pix_fmt','yuv420p','-c:a','copy',result)
    const probe=JSON.parse(execFileSync('ffprobe',['-v','error','-select_streams','v:0',
      '-show_entries','stream=width,height,avg_frame_rate,nb_frames','-of','json',result]))
    const {width,height,avg_frame_rate,nb_frames}=probe.streams[0]
    assert.deepEqual([width,height,avg_frame_rate,nb_frames],[w,h,'30/1','48'])
    const audio=file=>ff('-i',file,'-map','0:a:0','-c','copy','-f','adts','pipe:1')
    assert.deepEqual(audio(result),audio(source),'AAC bytes changed after compositing')
    const rgb=file=>ff('-i',file,'-vf',"select='eq(n,9)+eq(n,10)+eq(n,25)+eq(n,39)+eq(n,40)'",
      '-fps_mode','passthrough','-c:v','rawvideo','-threads','1','-pix_fmt','rgb24','-f','rawvideo','pipe:1')
    const before=rgb(source), after=rgb(result)
    assert.equal(after.length,5*w*h*3)
    const pixel=(buf,frame,x,y)=>{
      const i=(frame*w*h+y*w+x)*3
      return [...buf.subarray(i,i+3)]
    }
    const delta=(a,b)=>Math.max(...a.map((v,i)=>Math.abs(v-b[i])))
    const colors=pixel(before,0,20,20)
    for(let i=0;i<5;i++) assert(delta(pixel(after,i,20,20),colors)<8,'Transparent corner changed the plate')
    const y=h/2, left=Math.round(w*.25), right=Math.round(w*.75)
    const strip=ff('-i',result,'-vf','crop=iw:2:0:'+y,
      '-c:v','rawvideo','-threads','1','-pix_fmt','rgb24','-f','rawvideo','pipe:1')
    assert.equal(strip.length,48*w*2*3)
    for(let frame=0;frame<48;frame++){
      let orangePixels=0
      for(let x=0;x<w;x++){
        const i=(frame*w*2+x)*3
        if(strip[i]>100 && strip[i]>strip[i+2]) orangePixels++
      }
      assert.equal(orangePixels>30,frame>=10 && frame<40,'Unexpected overlay state at frame '+frame)
    }
    for(const [i,x] of [[0,left],[0,right],[1,right],[3,left],[4,left],[4,right]])
      assert(delta(pixel(after,i,x,y),colors)<8,'Overlay leaked to the wrong position or time')
    for(const [i,x] of [[1,left],[2,Math.round(w*.515)],[3,right]]) {
      const [r,,b]=pixel(after,i,x,y)
      assert(r>100 && r>b && r<245 && b>30,'Expected translucent orange over the blue plate')
    }
    return {videoFrames:48,visibleFrames:[10,39],audio:'copied-and-verified'}
  } finally {rmSync(dir,{recursive:true,force:true})}
}
let browser
try {
  await new Promise((yes,no)=>{server.once('error',no);server.listen(0,'127.0.0.1',yes)})
  const base = 'http://127.0.0.1:'+server.address().port
  browser = await puppeteer.launch({executablePath,timeout:15000,args:[
    '--disable-background-networking','--disable-dev-shm-usage',
    ...(process.env.STUDIO_CONTAINER==='1'?['--no-sandbox']:[]),
  ]})
  const report = []
  for (const [w,h,missing] of vector ? [[vector.w,vector.h,false]] : [[960,540,false],[540,960,false],[540,960,true]]) {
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
      const result = await page.evaluate(async (w,h,missing,composite,vector)=>{
        const {DotLottie} = await import('/runtime.js')
        DotLottie.setWasmUrl(location.origin + (missing ? '/missing.wasm' : '/player.wasm'))
        const canvas = document.createElement('canvas')
        canvas.width=w; canvas.height=h
        const scale = {a:0,k:[100,100,100]}
        const data = vector ?? {
          v:'5.9.0',fr:30,ip:0,op:30,w,h,nm:'GUFLIX original moving dot',ddd:0,assets:[],
          layers:[{ty:4,ind:1,nm:'Dot',sr:1,ip:0,op:30,st:0,bm:0,ks:{
            o:{a:0,k:60},r:{a:0,k:0},s:scale,a:{a:0,k:[0,0,0]},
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
          if(vector) {
            const pngs=[]
            let total=0
            for(let i=0;i<data.op;i++) {
              player.setFrame(i)
              await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
              if(player.currentFrame!==i) throw new Error('Overlay missed frame '+i)
              const png=canvas.toDataURL('image/png')
              total+=png.length
              if(total>16*1024*1024) throw new Error('PNG sequence exceeds the lab output limit')
              pngs.push(png)
            }
            return {state,width:canvas.width,height:canvas.height,pngs}
          }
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
          const pngs=[]
          if (composite) for(let i=0;i<30;i++) {
            player.setFrame(i)
            await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
            if(player.currentFrame!==i) throw new Error('Overlay missed frame '+i)
            pngs.push(canvas.toDataURL())
          }
          return {state,repeats,width:canvas.width,height:canvas.height,pngs,samples:samples.map(({png,...s})=>s)}
        } finally { player.destroy() }
      },w,h,missing,composite,vector)
      assert.deepEqual(outside,[],'Overlay tried to contact an external origin')
      if(vector) {
        assert.deepEqual([result.state,result.width,result.height,result.pngs?.length],['load',w,h,vector.op])
        assert(requests.includes('/player.wasm'))
        const frames=result.pngs.map((png,i)=>{
          assert(png.startsWith('data:image/png;base64,'))
          const bytes=Buffer.from(png.split(',')[1],'base64')
          assert(bytes.length>24 && bytes.readUInt32BE(16)===w && bytes.readUInt32BE(20)===h)
          return {file:'frame-'+String(i).padStart(4,'0')+'.png',bytes}
        })
        mkdirSync(destination)
        for(const {file,bytes} of frames) writeFileSync(join(destination,file),bytes,{flag:'wx'})
        const manifest={fps:30,width:w,height:h,frames:frames.map(({file})=>file)}
        writeFileSync(join(destination,'frames.json'),JSON.stringify(manifest,null,2)+'\n',{flag:'wx'})
        report.push(manifest)
        continue
      }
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
      const encoded = composite && !missing ? verifyComposite(result.pngs,w,h) : undefined
      report.push({w,h,missing,state:result.state,requests,encoded})
    } finally {await page.close()}
  }
  console.log(JSON.stringify(report,null,2))
} finally {
  try {await browser?.close()} finally {server.close()}
}
