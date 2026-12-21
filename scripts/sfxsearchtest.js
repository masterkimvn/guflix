import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {copyFileSync,mkdirSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'

const root=mkdtempSync(join(tmpdir(),'guflix-sfx-search-'))
try {
  const fixture=[
    ['a','impact',0.5,'CC0-1.0'],
    ['b','impact',1.2,'CC-BY-4.0'],
    ['c','impact',1.8,'CC0-1.0'],
    ['d','bells-alerts',0.6,'CC0-1.0'],
  ].map(([id,category,duration_s,license])=>({
    id,category,duration_s,license,title:'metal',path:'audio/'+category+'/'+id+'.ogg',
  }))
  mkdirSync(join(root,'local','sfx-v2'),{recursive:true})
  mkdirSync(join(root,'scripts'))
  for(const file of ['scripts/cli.js','scripts/sfx.js','scripts/sfxpack.py','package.json','sound-effects.json'])
    copyFileSync(resolve(file),join(root,file))
  writeFileSync(join(root,'sfx-pack.json'),JSON.stringify({sounds:fixture.length}))
  writeFileSync(join(root,'local','sfx-v2','catalog.json'),JSON.stringify({sounds:fixture}))
  const run=(...args)=>spawnSync(process.execPath,[join(root,'scripts','cli.js'),'sfx','pack','search',...args],{cwd:root,encoding:'utf8'})
  const list=(...args)=>{
    const r=run(...args,'--json')
    assert.equal(r.status,0,r.stderr)
    return JSON.parse(r.stdout)
  }
  assert.deepEqual(list('kim loại').map(x=>x.id),['a','b','c','d'])
  const picked=list('metal','--category','impact','--min-seconds','.5','--max-seconds','.5','--license','cc0-1.0')
  assert.deepEqual(picked.map(x=>x.id),['a'])
  assert.equal(picked[0].path,'local/sfx-v2/audio/impact/a.ogg')
  assert.deepEqual(list('--max-seconds','0'),[])
  assert.deepEqual(list('--license','CC-BY').map(x=>x.id),[])
  assert.deepEqual(list('--license','CC-BY-4.0').map(x=>x.id),['b'])
  for(const args of [['--min-seconds','2','--max-seconds','1'],['--max-seconds','NaN'],['--max-seconds','inf'],['--min-seconds','-1']]){
    const r=run(...args)
    assert.notEqual(r.status,0)
    assert.equal(r.stdout,'')
    assert.match(r.stderr,/seconds/)
  }
  console.log('SFX pack search: duration, exact license, category, Vietnamese alias and invalid bounds passed')
}finally{
  rmSync(root,{recursive:true,force:true})
}
