// Linux smoke check for a trusted, locally built distribution.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync,statSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {resolve} from 'node:path'
import {createRequire} from 'node:module'

const version=createRequire(import.meta.url)('../package.json').version
const archive=resolve(process.argv[2])
assert(archive.endsWith('.tgz') && statSync(archive).isFile())
const cwd=mkdtempSync(resolve(tmpdir(),'guflix-install-'))
try{
  const run=(bin,...args)=>execFileSync(bin,args,{cwd,encoding:'utf8'}).trim()
  run('npm','install','--ignore-scripts','--no-audit','--no-fund','--prefix',cwd,archive)
  const cli=(...args)=>run(resolve(cwd,'node_modules/.bin/guflix'),...args)
  assert.equal(cli('--version'),version)
  assert.match(cli('scene','help'),/--frame N/)
  assert.match(cli('sfx','search','rain'),/rain-window/)
  assert(JSON.parse(cli('discover','search','lantern','--json')).some(x=>x.kind==='model'))
  cli('init','film')
  assert.equal(run(process.execPath,'film/scripts/cli.js','--version'),version)
  console.log('Installed CLI, scene help, searches and init passed',version)
}finally{rmSync(cwd,{recursive:true,force:true})}
