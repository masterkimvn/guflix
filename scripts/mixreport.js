import assert from 'node:assert/strict'
import {spawn,spawnSync} from 'node:child_process'
import {copyFileSync,constants,lstatSync,mkdtempSync,mkdirSync,rmSync,rmdirSync,writeFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {tmpdir} from 'node:os'
import {readCaptions} from './captioninput.js'

const stems=['dialogue','music','foley','environment','mix']
const levels=/^-?(?:\d+(?:\.\d+)?|inf)$/
function level(raw){
  assert(typeof raw==='string' && levels.test(raw) && raw!=='inf','Unexpected FFmpeg level')
  return raw==='-inf'?null:Number(raw)
}
function renderWav(directory,stem){
  const file=resolve(directory,stem+'.wav')
  const stat=lstatSync(file,{throwIfNoEntry:false})
  assert(stat?.isFile() && stat.size>0 && stat.size<=512*1024*1024,'Expected a regular render WAV: '+stem+'.wav')
  return file
}
function inspect(directory,stem){
  const file=renderWav(directory,stem)
  const r=spawnSync('ffmpeg',['-nostdin','-hide_banner','-nostats','-v','info','-xerror',
    '-protocol_whitelist','file','-f','wav','-i',file,'-map','0:a:0',
    '-af','astats=measure_perchannel=none:measure_overall=Peak_level+Number_of_samples,loudnorm=print_format=json',
    '-f','null','-'],{encoding:'utf8',timeout:120000,maxBuffer:1048576})
  assert(r.error?.code!=='ENOENT','FFmpeg is required for mix-report')
  assert(r.status===0,'Could not measure '+stem+'.wav with FFmpeg')
  const log=r.stderr
  const count=Number(/Number of samples:\s*(\d+)/.exec(log)?.[1])
  assert(Number.isSafeInteger(count) && count>0,'No decoded samples: '+stem+'.wav')
  const block=/\{\s*"input_i"\s*:[^{}]*\}/.exec(log)?.[0]
  assert(block,'FFmpeg did not return loudness data: '+stem+'.wav')
  const data=JSON.parse(block)
  const samplePeakDbfs=level(/Peak level dB:\s*(\S+)/.exec(log)?.[1])
  const truePeakDbtp=level(data.input_tp)
  const integratedLufs=level(data.input_i)
  const warnings=[]
  if(samplePeakDbfs===null) warnings.push('silent')
  else if(integratedLufs===null) warnings.push('loudness-unmeasurable')
  if(samplePeakDbfs!==null && samplePeakDbfs>=0) warnings.push('at-or-over-full-scale')
  if(truePeakDbtp!==null && truePeakDbtp>=-1) warnings.push('low-true-peak-headroom')
  return {stem,file:stem+'.wav',samplePeakDbfs,truePeakDbtp,integratedLufs,warnings}
}
export function mixReport(directory){
  return {version:1,measurement:'rendered WAV; final AAC not measured',stems:stems.map(stem=>inspect(directory,stem))}
}

const RATE=48000, COLS=720
function renderSamples(file){
  const r=spawnSync('ffprobe',['-v','error','-protocol_whitelist','file','-f','wav','-show_streams','-of','json',file],
    {encoding:'utf8',timeout:15000,maxBuffer:1048576})
  assert(r.status===0,'ffprobe could not inspect render WAV')
  const tracks=JSON.parse(r.stdout).streams, track=tracks?.[0]
  const count=Number(track?.duration_ts)
  assert(tracks?.length===1 && track.codec_name?.startsWith('pcm_') && track.channels===1 &&
    Number(track.sample_rate)===RATE && track.time_base==='1/48000' &&
    Number.isSafeInteger(count) && count>0 && count<=RATE*1800,
    'Waveform needs mono 48 kHz render PCM (maximum 30 minutes)')
  return count
}
export function mixCompare(buildA,buildB,output){
  const builds=[buildA,buildB], files=builds.map(dir=>renderWav(dir,'mix'))
  const [countA,countB]=files.map(renderSamples)
  assert(countA===countB,'Mix A and B need the same sample count and export timeline')
  const original=builds.map(dir=>inspect(dir,'mix'))
  assert(original.every(x=>x.integratedLufs!==null && x.truePeakDbtp!==null),
    'Cannot match silent or loudness-unmeasurable mixes')
  const target=Math.min(...original.map(x=>x.integratedLufs-Math.max(0,x.truePeakDbtp+1.1)))
  const dest=resolve(output)
  assert(!lstatSync(dest,{throwIfNoEntry:false}),'Choose a new output folder for A/B previews')
  const stage=mkdtempSync(join(tmpdir(),'guflix-mix-ab-')), names=['A.wav','B.wav','ab-report.json']
  try{
    const variants=files.map((file,i)=>{
      const name=names[i], label=name[0], before=original[i]
      const gainDb=Number((target-before.integratedLufs).toFixed(3))
      const path=join(stage,name)
      const result=spawnSync('ffmpeg',['-nostdin','-v','error','-xerror','-n','-protocol_whitelist','file','-f','wav',
        '-i',file,'-map','0:a:0','-af','volume='+gainDb+'dB','-c:a','pcm_f32le',path],
        {encoding:'utf8',timeout:120000,maxBuffer:1048576})
      assert(result.status===0 && renderSamples(path)===countA,'Could not create preview '+label)
      const measured=inspect(stage,label)
      assert(measured.integratedLufs!==null && Math.abs(measured.integratedLufs-target)<=.25
        && measured.truePeakDbtp!==null && measured.truePeakDbtp<=-1,
        'Preview '+label+' did not meet measured loudness or headroom targets')
      return {label,file:name,gainDb,originalLufs:before.integratedLufs,
        previewLufs:measured.integratedLufs,previewTruePeakDbtp:measured.truePeakDbtp}
    })
    const report={version:1,seconds:countA/RATE,targetLufs:target,variants,
      note:'Listening previews only. Use A and B from the same cut and keep player volume fixed. Sources are unchanged; AAC is not measured.'}
    writeFileSync(join(stage,names[2]),JSON.stringify(report,null,2)+'\n')
    mkdirSync(dest)
    const copied=[]
    try{
      for(const name of names){
        copyFileSync(join(stage,name),join(dest,name),constants.COPYFILE_EXCL)
        copied.push(name)
      }
    }catch(error){
      for(const name of copied)rmSync(join(dest,name),{force:true})
      try{rmdirSync(dest)}catch{}
      throw error
    }
    return report
  }finally{rmSync(stage,{force:true,recursive:true})}
}
async function waveformColumns(file,count,timeline,start=0,trim=false){
  const bucketSize=Math.ceil(timeline/COLS)
  const width=Math.ceil(count/bucketSize)
  const lo=new Float32Array(width).fill(Infinity), hi=new Float32Array(width).fill(-Infinity)
  if(!count) return {lo,hi,bucketSize}
  const filter=trim ? ['-af', 'atrim=start_sample='+start+':end_sample='+(start+count)] : []
  const decoder=spawn('ffmpeg',['-nostdin','-v','error','-xerror','-protocol_whitelist','file',
    '-f','wav','-i',file,'-map','0:a:0',...filter,'-c:a','pcm_f32le','-f','f32le','pipe:1'],
    {stdio:['ignore','pipe','ignore'],timeout:120000})
  const done=new Promise(resolve=>{
    decoder.once('error',()=>resolve(false))
    decoder.once('close',code=>resolve(code===0))
  })
  let tail=Buffer.alloc(0), index=0
  try{
    for await (const chunk of decoder.stdout){
      const data=tail.length?Buffer.concat([tail,chunk]):chunk
      const end=data.length-data.length%4
      for(let i=0;i<end;i+=4){
        const x=data.readFloatLE(i), col=Math.floor(index++/bucketSize)
        assert(index<=count && Number.isFinite(x),'Invalid or excess decoded waveform samples')
        lo[col]=Math.min(lo[col],x);hi[col]=Math.max(hi[col],x)
      }
      tail=data.subarray(end)
    }
    assert(await done && index===count && !tail.length,'Incomplete waveform decode')
  } catch(error){
    decoder.kill()
    await done
    throw error
  }
  return {lo,hi,bucketSize}
}
function sampleTime(value){
  assert(typeof value==='string' && /^\d{1,4}(?:\.\d{1,3})?$/.test(value),'Use seconds with up to three decimal places')
  const [seconds,ms='']=value.split('.')
  return Number(seconds)*RATE+Number(ms.padEnd(3,'0'))*48
}
export async function mixWaveform(directory,player=false,window,srt){
  const files=stems.map(stem=>renderWav(directory,stem))
  const totals=files.map(renderSamples), duration=Math.max(...totals)
  const [start,end]=window?window.map(sampleTime):[0,duration]
  assert(!window || (!player && end>start && end<=duration && end-start<=30*RATE),
    'Choose a positive waveform window of at most 30 seconds within the render')
  const timeline=end-start
  let cues
  if(srt!==undefined){
    assert(player,'Caption navigation requires the local player')
    const parsed=readCaptions(srt,{duration:Math.floor(timeline/48),cps:20,line:42})
    assert(!parsed.errors.length,'Invalid SRT: '+parsed.errors[0]?.code+' (use captions INPUT.srt to review)')
    cues=parsed.cues
  }
  const counts=totals.map(count=>Math.max(0,Math.min(count,end)-start))
  const colors=['#73e2ff','#fdd778','#ff9eba','#8ee6b6','#f3f6fc']
  const rows=[]
  const clamp=x=>Math.max(-1,Math.min(1,x))
  const f=x=>Number(x.toFixed(3))
  for(const [i,file] of files.entries()){
    const {lo,hi,bucketSize}=await waveformColumns(file,counts[i],timeline,start,Boolean(window))
    const y=88+i*68
    const segments=[]
    for(let c=0;c<lo.length;c++){
      const x=f(120+c*bucketSize/timeline*COLS)
      const start=f(y-clamp(lo[c])*24), end=f(y-clamp(hi[c])*24)
      if(start!==end) segments.push(`M${x} ${start}V${end}`)
      else if(hi[c]!==0) segments.push(`M${x} ${end}h0.8`)
    }
    const endX=f(120+counts[i]/timeline*COLS)
    rows.push(`<g id="${stems[i]}" data-samples="${counts[i]}"><text x="12" y="${y+4}">${stems[i]}</text><path d="M120 ${y}H${endX}" stroke="#61708b"/><path d="${segments.join('')}" stroke="${colors[i]}" fill="none"/></g>`)
  }
  const ticks=Array.from({length:5},(_,i)=>{
    const x=120+i*180
    return `<path d="M${x} 58V385" stroke="#384764"/><text x="${x}" y="405" text-anchor="middle">${((start+timeline*i/4)/RATE).toFixed(3)} s</text>`
  })
  const caption=window?'Render time · '+(Math.ceil(timeline/COLS)*1000/RATE).toFixed(2)+' ms per column · peaks above full scale clipped':'Shared time and amplitude scales · peaks above full scale are clipped in this view'
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 425" role="img" aria-labelledby="title"><title id="title">GUFLIX mix waveform</title><rect width="900" height="425" fill="#111a2b"/><g fill="#e8f0fa" font-family="sans-serif" font-size="13"><text x="12" y="25" font-size="19">GUFLIX mix waveform</text><text x="12" y="45">'+caption+'</text>'+ticks.join('')+rows.join('')+'</g></svg>'
  return player?wavePlayer(svg,timeline/RATE,cues):svg
}
function wavePlayer(svg,seconds,cues){
  const escape=text=>text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  const review=cues?'<section aria-labelledby="cue-heading"><h2 id="cue-heading">Subtitle cues</h2>'+
    '<p>Choose the video and SRT from the same export. Times are local to this render. This HTML contains a copy of the caption text.</p>'+
    '<button type="button" id="repeat" aria-pressed="false" disabled>Loop selected cue</button> '+
    '<span id="cue-status" role="status">No cue selected.</span>'+
    '<ol id="cues">'+cues.map(({start,end,lines})=>'<li><button type="button" data-start-ms="'+start+'" data-end-ms="'+end+'" disabled>'+
      (start/1000).toFixed(3)+'–'+(end/1000).toFixed(3)+' s · '+lines.map(escape).join('<br>')+'</button></li>').join('')+'</ol></section>':''
  return `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; media-src blob:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>GUFLIX offline mix review</title>
<style>
body{background:#111a2b;color:#e8f0fa;font:16px system-ui;max-width:900px;margin:auto;padding:16px}
video,svg{display:block;width:100%;height:auto;background:#111a2b}
video{max-height:56vh;margin-top:12px}svg{cursor:crosshair}
input[type=range]{width:min(80%,720px)} p{margin:8px 0 16px}
li button{font:inherit;text-align:left;margin-bottom:4px}
</style>
<h1>GUFLIX offline mix review</h1>
<label>Choose the MP4 from the same render <input id="pick" type="file" accept="video/mp4,.mp4"></label>
<p id="status" role="status">No video selected. Files stay on this device.</p>
<video id="video" controls playsinline preload="metadata"></video>
<label>Review position <input id="position" type="range" min="0" max="${seconds}" step="0.001" value="0" disabled></label>
<output id="clock">0.000 s</output>
${svg}
${review}
<script>
'use strict'
const video=document.querySelector('#video'), pick=document.querySelector('#pick')
const position=document.querySelector('#position'), status=document.querySelector('#status')
const clock=document.querySelector('#clock'), svg=document.querySelector('svg'), length=Number(position.max)
const cueList=document.querySelector('#cues'), cueButtons=cueList?.querySelectorAll('button')??[]
const repeat=document.querySelector('#repeat'), cueStatus=document.querySelector('#cue-status')
let url, ready=false, cue=null, repeating=false, frame=0
function refreshRepeat(){
  if(!repeat)return
  repeat.disabled=!ready || !cue || Math.min(cue.end,video.duration)-cue.start<.1
  repeat.setAttribute('aria-pressed',String(repeating))
  cueStatus.textContent=!cue?'No cue selected.':repeating?'Looping cue '+cue.index+'.':
    'Cue '+cue.index+' selected.'+(repeat.disabled?' Loop needs at least 100 ms of video.':'')
}
function stopLoop(){
  repeating=false
  if(frame)cancelAnimationFrame(frame)
  frame=0
  refreshRepeat()
}
function tick(){
  frame=0
  if(!repeating||video.paused||!ready)return
  if(!video.seeking&&(video.currentTime>=Math.min(cue.end,video.duration)||video.currentTime<cue.start-.02))seek(cue.start)
  frame=requestAnimationFrame(tick)
}
video.addEventListener('playing',()=>{if(repeating&&!frame)frame=requestAnimationFrame(tick)})
video.addEventListener('pause',()=>{if(frame)cancelAnimationFrame(frame);frame=0})
video.addEventListener('ended',()=>{
  if(repeating&&ready){seek(cue.start);video.play().catch(stopLoop)}
})
repeat?.addEventListener('click',()=>{
  if(repeating){stopLoop();return}
  if(!ready||repeat.disabled||!cue)return
  repeating=true;refreshRepeat();seek(cue.start)
  if(!frame)frame=requestAnimationFrame(tick)
  video.play().catch(stopLoop)
})
const line=document.createElementNS('http://www.w3.org/2000/svg','line')
line.setAttribute('y1','58');line.setAttribute('y2','385');line.setAttribute('stroke','#fff')
line.setAttribute('pointer-events','none');svg.append(line)
function sync(){
  const t=ready?Math.min(length,video.currentTime):0
  position.value=t;clock.value=t.toFixed(3)+' s'
  const x=120+720*t/length
  line.setAttribute('x1',x);line.setAttribute('x2',x)
}
function gate(value,message){
  ready=value;position.disabled=!value;for(const button of cueButtons)button.disabled=!value
  if(!value){cue=null;stopLoop()}else refreshRepeat()
  status.textContent=message;sync()
}
pick.addEventListener('change',()=>{
  if(!pick.files[0])return
  video.pause()
  if(url)URL.revokeObjectURL(url)
  gate(false,'Loading video metadata…')
  url=URL.createObjectURL(pick.files[0]);video.src=url
})
video.addEventListener('loadedmetadata',()=>{
  if(video.currentSrc!==url)return
  const matched=Number.isFinite(video.duration)&&Math.abs(video.duration-length)<=1/30+.002
  gate(matched,matched?'Ready. Click the waveform or use the position slider. Confirm this is the matching export.'
    :'Duration differs. Choose the MP4 from the same render.')
})
video.addEventListener('error',()=>gate(false,'Could not play that video. Choose a compatible MP4 from the same render.'))
for(const event of ['timeupdate','seeking','seeked'])video.addEventListener(event,sync)
function seek(t){if(ready)video.currentTime=Math.max(0,Math.min(video.duration,length,t))}
cueList?.addEventListener('click',event=>{
  const button=event.target.closest('button[data-start-ms]')
  if(!button||!ready)return
  const index=Array.prototype.indexOf.call(cueButtons,button)+1
  cue={index,start:Number(button.dataset.startMs)/1000,end:Number(button.dataset.endMs)/1000}
  stopLoop();seek(cue.start)
})
position.addEventListener('input',()=>{stopLoop();seek(Number(position.value))})
svg.addEventListener('click',event=>{
  const transform=svg.getScreenCTM()
  if(!transform)return
  const point=new DOMPoint(event.clientX,event.clientY).matrixTransform(transform.inverse())
  if(point.x>=120 && point.x<=840 && point.y>=58 && point.y<=385){stopLoop();seek((point.x-120)*length/720)}
})
sync()
</script></html>`
}
