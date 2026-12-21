import assert from 'node:assert/strict'
import {execFileSync,spawnSync} from 'node:child_process'
import {mkdtempSync,readFileSync,rmSync,writeFileSync,symlinkSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {demo} from './scenedemo.js'

const cwd=mkdtempSync(join(tmpdir(),'guflix-voice-profile-'))
const cli=resolve('scripts/cli.js')
const save=(file,data)=>writeFileSync(join(cwd,file),JSON.stringify(data))
const call=(ok,...args)=>{
  const r=spawnSync(process.execPath,[cli,'scene',...args],{cwd,encoding:'utf8'})
  assert.equal(r.status,ok?0:1,r.stderr)
  return ok?r.stdout:r.stderr
}
const wav=(file,hz)=>execFileSync('ffmpeg',['-nostdin','-v','error','-y','-f','lavfi','-i','sine=frequency='+hz+':duration=1',file],{cwd})
try{
  save('draft.json',{title:'Voice test',scenes:[{...structuredClone(demo.scenes[0]),sounds:[]}]})
  save('sources.json',[{id:'earthrise',file:'note.txt',url:'https://www.nasa.gov/'}])
  writeFileSync(join(cwd,'note.txt'),'Fixture source only.')
  writeFileSync(join(cwd,'earth.jpg'),'Fixture visual bytes')
  const reference={voiceId:'fixture-host',speed:1.05,sample:'host-ref.wav',consent:true,pronunciation:['Gió: say ZAW']}
  const profile={engine:'fixture',model:'fixture',preset:'approved-host',provenance:'synthetic',approved:true,reference}
  const voices=()=>save('voices.json',{maker:profile})
  voices()
  assert.match(call(false,'plan','.'),/host-ref\.wav/)
  wav('host-ref.wav',300);wav('earth.wav',440)
  const plan=JSON.parse(call(true,'plan','.'))
  assert.equal(plan.rows[0].voice.reference.speed,1.05)
  assert.match(plan.rows[0].voice.reference.sha256,/^[a-f0-9]{64}$/)
  reference.consent=false;voices()
  assert.match(call(false,'plan','.'),/permission/)
  reference.consent=true;reference.speed=3;voices()
  assert.match(call(false,'plan','.'),/Voice speed/)
  reference.speed=1.05;reference.sample='alias.wav';voices()
  symlinkSync('host-ref.wav',join(cwd,'alias.wav'))
  assert.match(call(false,'plan','.'),/symlink/)
  reference.sample='host-ref.wav';voices()
  call(true,'compile','.');call(true,'bind','.','--approved')
  const prior=readFileSync(join(cwd,'takes.json'))
  assert.equal(JSON.parse(prior).takes[0].speechContent,'unchecked')
  wav('host-ref.wav',600)
  assert.match(call(false,'review','.'),/Stale manifest/)
  rmSync(join(cwd,'manifest.json'));call(true,'compile','.')
  assert.match(call(false,'review','.'),/Stale voice/)
  assert.deepEqual(readFileSync(join(cwd,'takes.json')),prior)
  console.log('Voice profile: explicit local reference, expected settings, consent and stale take rejection passed')
}finally{rmSync(cwd,{recursive:true,force:true})}
