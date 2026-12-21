import assert from 'node:assert/strict'
import {execFileSync,spawnSync} from 'node:child_process'
import {copyFileSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import puppeteer from 'puppeteer-core'

const root=mkdtempSync(join(tmpdir(),'guflix-wave-player-'))
const file=name=>join(root,name)
const ff=(...args)=>execFileSync('ffmpeg',['-nostdin','-v','error',...args])
let browser
try {
  ff('-f','lavfi','-i','sine=r=48000:d=2','-c:a','pcm_f32le',file('mix.wav'))
  for(const name of ['dialogue','music','foley','environment'])copyFileSync(file('mix.wav'),file(name+'.wav'))
  for(const [name,duration] of [['same',2],['other',1]])
    ff('-f','lavfi','-i','color=s=160x90:r=30','-i',file('mix.wav'),'-t',String(duration),
      '-c:v','libx264','-pix_fmt','yuv420p','-c:a','aac',file(name+'.mp4'))
  const args=[resolve('scripts/cli.js'),'scene','mix-report',root,'--player']
  const text='1\n00:00:00,620 --> 00:00:01,030\n<em>Gió</em> & rồi.\n\n2\n00:00:01,130 --> 00:00:01,750\nDòng thứ hai.\n'
  writeFileSync(file('same.srt'),text)
  const html=execFileSync(process.execPath,[...args,'--captions',file('same.srt')])
  writeFileSync(file('review.html'),html)
  assert.equal(readFileSync(file('same.srt'),'utf8'),text)
  for(const [name,contents] of [['past-end',text.replace('01,750','02,001')],['overlap',text.replace('01,130','00,900')]]){
    writeFileSync(file(name+'.srt'),contents)
    const rejected=spawnSync(process.execPath,[...args,'--captions',file(name+'.srt')],{encoding:'utf8'})
    assert.equal(rejected.status,1)
    assert.equal(rejected.stdout,'')
    assert.match(rejected.stderr,new RegExp('Invalid SRT: '+(name==='overlap'?'overlap':'past-video-end')))
  }
  assert(!execFileSync(process.execPath,args,{encoding:'utf8'}).includes('id="cues"'))
  browser=await puppeteer.launch({
    executablePath:process.env.HYPERFRAMES_BROWSER_PATH||execFileSync('which',['chromium'],{encoding:'utf8'}).trim(),
    args:process.env.STUDIO_CONTAINER==='1'?['--no-sandbox']:[],
  })
  const page=await browser.newPage()
  await page.setViewport({width:600,height:800})
  const outbound=[], errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  await page.setRequestInterception(true)
  page.on('request',r=>{
    if(/^https?:/.test(r.url())) {outbound.push(r.url());return r.abort()}
    return r.continue()
  })
  await page.goto(pathToFileURL(file('review.html')).href)
  const picker=await page.$('#pick')
  assert(await page.$eval('#position',node=>node.disabled))
  assert(await page.$eval('#cues button',node=>node.disabled))
  assert.match(await page.$eval('#cues button',node=>node.textContent),/<em>Gió<\/em> & rồi/)
  assert.equal(await page.$('#cues em'),null)
  await picker.uploadFile(file('same.mp4'))
  await page.waitForFunction(()=>!document.querySelector('#position').disabled)
  await page.click('#cues button')
  await page.waitForFunction(()=>Math.abs(document.querySelector('video').currentTime-.620)<.01)
  assert(!(await page.$eval('#repeat',node=>node.disabled)))
  await page.evaluate(()=>{
    const video=document.querySelector('video')
    window.replays=0
    video.addEventListener('seeked',()=>{if(Math.abs(video.currentTime-.620)<.025)window.replays++})
  })
  await page.click('#repeat')
  await page.waitForFunction(()=>window.replays>=3)
  assert.equal(await page.$eval('#repeat',node=>node.getAttribute('aria-pressed')),'true')
  await page.evaluate(()=>document.querySelector('video').pause())
  await page.evaluate(()=>{
    const svg=document.querySelector('svg')
    const p=new DOMPoint(660,224).matrixTransform(svg.getScreenCTM())
    svg.dispatchEvent(new MouseEvent('click',{clientX:p.x,clientY:p.y,bubbles:true}))
  })
  await page.waitForFunction(()=>Math.abs(document.querySelector('video').currentTime-1.5)<.025)
  assert.equal(await page.$eval('#repeat',node=>node.getAttribute('aria-pressed')),'false')
  await page.evaluate(()=>{
    const range=document.querySelector('#position')
    range.value=.25
    range.dispatchEvent(new Event('input'))
  })
  await page.waitForFunction(()=>Math.abs(document.querySelector('video').currentTime-.25)<.01)
  await page.evaluate(async()=>{await document.querySelector('video').play()})
  await page.waitForFunction(()=>Number(document.querySelector('#clock').value.split(' ')[0])>.28)
  await picker.uploadFile(file('other.mp4'))
  await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('Duration differs'))
  assert(await page.$eval('#position',node=>node.disabled))
  assert(await page.$eval('#cues button',node=>node.disabled))
  assert(await page.$eval('#repeat',node=>node.disabled))
  assert.deepEqual(outbound,[])
  assert.deepEqual(errors,[])
  console.log('Offline player: real MP4, resized waveform seek, slider, playback cursor, duration mismatch, zero network')
} finally {
  if(browser)await browser.close()
  rmSync(root,{recursive:true,force:true})
}
