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
    // Outside the checkout, the bundled CLI should reach project validation.
    mkdirSync(cwd+'/local/empty',{recursive:true})
    const empty=run('','build','local/empty','--approved')
    assert.equal(empty.status,1)
    assert.match(empty.stderr,/sources\.json/)
    assert.doesNotMatch(empty.stderr,/MODULE_NOT_FOUND/)
    console.log('Preflight and prepare reject missing AAC or Ogg without creating local/')
  }finally{rmSync(cwd,{recursive:true,force:true})}
}

for(const flags of [['--json'],['--approved','--other'],['--approved','--json','--json']]){
  const bad=spawnSync(process.execPath,['scripts/harbor.js','build','local/harbor',...flags],{encoding:'utf8'})
  assert.equal(bad.status,1)
  assert.match(bad.stderr,/Use preflight/)
  assert.equal(bad.stdout,'')
}

// Opt in to two full builds on hosts with the demo codecs.
if(process.argv.includes('--build')){
  const invoke=(...args)=>spawnSync(process.execPath,['scripts/harbor.js',...args],{encoding:'utf8'})
  for(const json of [true,false]){
    const dir='local/test-'+crypto.randomUUID()
    const prep=invoke('prepare',dir)
    assert.equal(prep.status,0,prep.stderr)
    try{
      const args=['build',dir,'--approved']
      const r=invoke(...args,...(json?['--json']:[]))
      assert.equal(r.status,0,r.stderr)
      if(json){
        const report=JSON.parse(r.stdout)
        assert.doesNotMatch(r.stdout,/[\/\\]|keeper|rain came down/)
        assert.deepEqual(report.outputs,[
          {aspect:'16:9',width:960,height:540,frames:810,seconds:27,fps:30},
          {aspect:'9:16',width:540,height:960,frames:810,seconds:27,fps:30}
        ])
        assert(report.elapsedMs>0 && report.checks.length && report.unmeasured.includes('intelligibility'))
        assert(report.git.revision===null || /^[a-f0-9]{40}$/.test(report.git.revision))
        assert.equal(report.versions.node,process.versions.node)
        console.log(r.stdout)
      }else{
        assert.equal(r.stdout.match(/film\.mp4 /g)?.length,2)
        assert.match(r.stdout,/build \d+\.\d{2} seconds\n$/)
      }
      const repeat=invoke(...args,'--json')
      assert.equal(repeat.status,1)
      assert.equal(repeat.stdout,'')
    }finally{rmSync(dir,{recursive:true,force:true})}
  }
}
