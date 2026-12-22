// Linux smoke check for a trusted, locally built distribution.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync,statSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {resolve} from 'node:path'
import {createRequire} from 'node:module'
import {packHandoff} from './packhandoff.js'

const version=createRequire(import.meta.url)('../package.json').version
const media=process.argv.length===4 && process.argv[3]==='--media'
const handoff=process.argv.length===4 && process.argv[3]==='--handoff'
assert(process.argv.length===3 || media || handoff,'Use packtest.js PATH_TO_TGZ [--media|--handoff]')
const archive=resolve(process.argv[2])
assert(archive.endsWith('.tgz') && statSync(archive).isFile())
const cwd=mkdtempSync(resolve(tmpdir(),'guflix-install-'))
try{
  const env={...process.env}
  if(media){
    // Isolate the temporary consumer repo from the caller's Git directory and hooks.
    for(const key of Object.keys(env)) if(key.startsWith('GIT_')) delete env[key]
    Object.assign(env,{GIT_CONFIG_GLOBAL:'/dev/null',GIT_CONFIG_NOSYSTEM:'1'})
  }
  const run=(bin,...args)=>execFileSync(bin,args,{cwd,env,encoding:'utf8'}).trim()
  run('npm','install','--ignore-scripts','--no-audit','--no-fund','--prefix',cwd,archive)
  const cli=(...args)=>run(resolve(cwd,'node_modules/.bin/guflix'),...args)
  assert.equal(cli('--version'),version)
  assert.match(cli('scene','help'),/--frame N/)
  assert.match(cli('sfx','search','rain'),/rain-window/)
  assert(JSON.parse(cli('discover','search','lantern','--json')).some(x=>x.kind==='model'))
  cli('init','film')
  assert.equal(run(process.execPath,'film/scripts/cli.js','--version'),version)
  assert(JSON.parse(run(process.execPath,'film/scripts/cli.js','discover','search','fox walk',
    '--kind','model','--action','Walk','--json')).some(x=>x.kind==='model'))
  console.log('Installed CLI, scene help, searches and init passed',version)
  if(media || handoff) packHandoff(cli,cwd)
  if(media){
    run('git','init','--quiet','--template=')
    run('git','-c','user.name=Fixture','-c','user.email=test@example.invalid','commit','--allow-empty','-m','Consumer')
    assert.match(run('git','--no-lazy-fetch','rev-parse','HEAD'),/^[0-9a-f]{40}$/)
    const harbor='node_modules/@masterkimvn/guflix/scripts/harbor.js'
    const project='local/harbor'
    run(process.execPath,harbor,'prepare',project)
    const receipt=JSON.parse(run(process.execPath,harbor,'build',project,'--approved','--json'))
    assert.deepEqual(receipt.git,{revision:null,trackedChanges:null})
    assert.deepEqual(receipt.outputs,[
      {aspect:'16:9',width:960,height:540,frames:810,seconds:27,fps:30},
      {aspect:'9:16',width:540,height:960,frames:810,seconds:27,fps:30}
    ])
    assert.match(cli('scene','review',project,'--sounds','--check-carry'),/skip 96000 samples .*duration unchecked/)
    console.log('Installed Two Lights passed both formats without consumer revision',receipt.outputs)
  }
}finally{rmSync(cwd,{recursive:true,force:true})}
