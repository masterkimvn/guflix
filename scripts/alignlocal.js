// Explicit, opt-in runner for a locally reviewed audio.cpp CPU installation.
import assert from 'node:assert/strict'
import {execFileSync,spawnSync} from 'node:child_process'
import {closeSync,fstatSync,lstatSync,mkdtempSync,openSync,readFileSync,readSync,rmSync,writeFileSync,constants} from 'node:fs'
import {createHash} from 'node:crypto'
import {isAbsolute,join} from 'node:path'
import {tmpdir} from 'node:os'
import {importAlignment} from './alignimport.js'

function verify(file,expected,maxSize,label) {
  assert(isAbsolute(file) && /^[a-f0-9]{64}$/.test(expected), 'Provide an absolute '+label+' path and SHA-256')
  const fd=openSync(file,constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK)
  try {
    const info=fstatSync(fd)
    assert(info.isFile() && info.size>0 && info.size<=maxSize,'Invalid '+label+' file')
    const hash=createHash('sha256'), buffer=Buffer.allocUnsafe(1024*1024)
    let n, total=0
    while ((n=readSync(fd,buffer))!==0) {
      total+=n
      assert(total<=info.size,label+' changed while checking')
      hash.update(buffer.subarray(0,n))
    }
    assert(total===info.size && hash.digest('hex')===expected,label+' SHA-256 mismatch')
  } finally {closeSync(fd)}
}

export function alignmentSampleRate(file) {
  return Number(execFileSync('ffprobe',['-v','error','-protocol_whitelist','file','-f','wav',
    '-select_streams','a:0','-show_entries','stream=sample_rate','-of','csv=p=0',file],
    {timeout:15000,maxBuffer:65536}).toString().trim())
}

export function alignLocal(project,takes,sceneId,{engine,engineSha,model,modelSha}) {
  const i=project.scenes.findIndex(s=>s.id===sceneId)
  assert(i>=0,'Unknown alignment scene')
  const {line}=project.scenes[i], take=takes[i]
  assert(!line.startsWith('-') && take.seconds<=120,'Expected dialogue text and a WAV up to 120 seconds')
  const info=lstatSync(take.file)
  assert(info.isFile() && info.size<=32*1024*1024,'Expected a plain WAV up to 32 MiB')
  const wav=readFileSync(take.file)
  const sourceSha=createHash('sha256').update(wav).digest('hex')
  assert(sourceSha===take.sha256,'Approved WAV changed')
  verify(engine,engineSha,256*1024**2,'engine')
  verify(model,modelSha,8*1024**3,'model')

  const cwd=mkdtempSync(join(tmpdir(),'guflix-align-'))
  try {
    const audio=join(cwd,'take.wav'), raw=join(cwd,'words.json')
    writeFileSync(audio,wav,{mode:0o600,flag:'wx'})
    const rate=alignmentSampleRate(audio)
    const result=spawnSync(engine,['--task','align','--family','qwen3_forced_aligner',
      '--backend','cpu','--threads','4','--model',model,'--audio',audio,'--text',line,
      '--language','English','--request-option','clamp_timestamps_to_audio=true','--words-out',raw],
      {cwd,env:{HOME:cwd,TMPDIR:cwd,PATH:'/usr/bin:/bin',LANG:'C.UTF-8'},
        timeout:180000,killSignal:'SIGKILL',maxBuffer:262144,stdio:['ignore','pipe','pipe']})
    assert(!result.error && result.status===0,
      'Local aligner failed; check the reviewed runtime and model with the manual workflow')
    const output=lstatSync(raw)
    assert(output.isFile() && output.size>0 && output.size<=1048576,'Invalid local aligner output')
    const {sidecar,report}=importAlignment(JSON.parse(readFileSync(raw,'utf8')),project,takes,sceneId,rate,sourceSha)
    return {sidecar,report:{...report,engineSha256:engineSha,modelSha256:modelSha,language:'English'}}
  } finally {rmSync(cwd,{recursive:true,force:true})}
}
