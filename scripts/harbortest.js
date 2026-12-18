// Linux PATH fixtures isolate missing codec failures from the host's FFmpeg build.
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {mkdirSync,mkdtempSync,readdirSync,rmSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'

if(process.platform==='linux'){
  mkdirSync('local',{recursive:true})
  const cwd=mkdtempSync('local/preflight-')
  const run=(failure,...args)=>spawnSync(process.execPath,[resolve('scripts/harbor.js'),...args],{
    cwd,env:{PATH:resolve(cwd),FAIL:failure},encoding:'utf8',timeout:15000
  })
  try{
    assert.match(run('','preflight').stderr,/Missing ffmpeg/)
    writeFileSync(cwd+'/ffprobe','#!/bin/sh\necho vorbis\n',{mode:0o755})
    writeFileSync(cwd+'/ffmpeg',`#!/bin/sh
for arg do
  if [ "$arg" = "$FAIL" ]; then echo "unsupported $arg" >&2; exit 1; fi
done
printf 'sample'
`,{mode:0o755})
    const files=readdirSync(cwd)
    assert.equal(run('','preflight').status,0)
    for(const [failure,label] of [['aac','AAC encoding'],['ogg','Ogg Vorbis decoding']]){
      for(const args of [['preflight'],['prepare','local/harbor']]){
        const result=run(failure,...args)
        assert.equal(result.status,1)
        assert(result.stderr.includes(label+' failed'),result.stderr)
        assert.deepEqual(readdirSync(cwd),files)
      }
    }
    console.log('Preflight and prepare reject missing AAC or Ogg without creating local/')
  }finally{rmSync(cwd,{recursive:true,force:true})}
}
