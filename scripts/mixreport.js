import assert from 'node:assert/strict'
import {spawn,spawnSync} from 'node:child_process'
import {lstatSync} from 'node:fs'
import {resolve} from 'node:path'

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
async function waveformColumns(file,count,timeline){
  const bucketSize=Math.ceil(timeline/COLS)
  const width=Math.ceil(count/bucketSize)
  const lo=new Float32Array(width).fill(Infinity), hi=new Float32Array(width).fill(-Infinity)
  const decoder=spawn('ffmpeg',['-nostdin','-v','error','-xerror','-protocol_whitelist','file',
    '-f','wav','-i',file,'-map','0:a:0','-c:a','pcm_f32le','-f','f32le','pipe:1'],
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
export async function mixWaveform(directory){
  const files=stems.map(stem=>renderWav(directory,stem))
  const counts=files.map(renderSamples), timeline=Math.max(...counts)
  const colors=['#73e2ff','#fdd778','#ff9eba','#8ee6b6','#f3f6fc']
  const rows=[]
  const clamp=x=>Math.max(-1,Math.min(1,x))
  const f=x=>Number(x.toFixed(3))
  for(const [i,file] of files.entries()){
    const {lo,hi,bucketSize}=await waveformColumns(file,counts[i],timeline)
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
    return `<path d="M${x} 58V385" stroke="#384764"/><text x="${x}" y="405" text-anchor="middle">${(timeline/RATE*i/4).toFixed(3)} s</text>`
  })
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 425" role="img" aria-labelledby="title"><title id="title">GUFLIX mix waveform</title><rect width="900" height="425" fill="#111a2b"/><g fill="#e8f0fa" font-family="sans-serif" font-size="13"><text x="12" y="25" font-size="19">GUFLIX mix waveform</text><text x="12" y="45">Shared time and amplitude scales · peaks above full scale are clipped in this view</text>'+ticks.join('')+rows.join('')+'</g></svg>'
}
