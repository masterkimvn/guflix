import {mkdirSync,lstatSync,readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {resolve,join} from 'node:path'
import {execFileSync} from 'node:child_process'
import puppeteer from 'puppeteer-core'
import assert from 'node:assert/strict'

const [bundleInput,outputDir,optIn,...extra]=process.argv.slice(2)
assert(bundleInput && outputDir && optIn==='--reviewed-local' && !extra.length,
  'Usage: node scripts/propturntable.js REVIEWED_BUNDLE.js NEW_DIR --reviewed-local')
const bundle=resolve(bundleInput), output=resolve(outputDir)
const info=lstatSync(bundle)
assert(info.isFile() && info.size>0 && info.size<8*1024*1024 && bundle.endsWith('.js'),
  'Expected a plain local JavaScript bundle under 8 MiB')
const executablePath=process.env.HYPERFRAMES_BROWSER_PATH
assert(executablePath,'Expected the local Chromium executable path')
mkdirSync(output)
const dir=join(output,'frames'); mkdirSync(dir)
const frames=new Set()
const browser=await puppeteer.launch({executablePath,timeout:15000,args:[
  '--disable-background-networking','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader',
  ...(process.env.STUDIO_CONTAINER==='1'?['--no-sandbox']:[])
]})
try {
  const page=await browser.newPage()
  page.setDefaultTimeout(10000)
  await page.setRequestInterception(true); page.on('request',r=>r.abort())
  await page.setViewport({width:512,height:512,deviceScaleFactor:1})
  await page.setContent('<!doctype html><title>Prop turntable</title>')
  await page.addScriptTag({path:bundle})
  for(let i=0;i<72;i++){
    const angle=Math.PI*2*i/72
    await page.evaluate(t=>window.renderProp(t),angle)
    const frame=join(dir,'frame-'+String(i).padStart(4,'0')+'.png')
    await page.screenshot({path:frame})
    frames.add(createHash('sha256').update(readFileSync(frame)).digest('hex'))
  }
}finally{await browser.close()}
assert(frames.size>=12,'The reviewed bundle did not show a moving turntable')
const plate=join(output,'turntable.mp4')
execFileSync('ffmpeg',['-v','error','-nostdin','-n','-framerate','30','-i',join(dir,'frame-%04d.png'),
  '-frames:v','72','-an','-c:v','libx264','-threads','2','-pix_fmt','yuv420p',plate],{timeout:30000})
const data=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries','stream=width,height,nb_frames,r_frame_rate','-of','json',plate]))
assert.deepEqual(data.streams,[{width:512,height:512,r_frame_rate:'30/1',nb_frames:'72'}])
console.log(JSON.stringify({plate,frames:72,fps:30,width:512,height:512}))
