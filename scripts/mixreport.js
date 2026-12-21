import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {lstatSync} from 'node:fs'
import {resolve} from 'node:path'

const stems=['dialogue','music','foley','environment','mix']
const levels=/^-?(?:\d+(?:\.\d+)?|inf)$/
function level(raw){
  assert(typeof raw==='string' && levels.test(raw) && raw!=='inf','Unexpected FFmpeg level')
  return raw==='-inf'?null:Number(raw)
}
function inspect(directory,stem){
  const file=resolve(directory,stem+'.wav')
  const stat=lstatSync(file,{throwIfNoEntry:false})
  assert(stat?.isFile() && stat.size>0 && stat.size<=512*1024*1024,'Expected a regular render WAV: '+stem+'.wav')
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
