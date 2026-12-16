import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import { basename, resolve } from 'node:path'
import { read } from './brief.js'
import { json } from './templates.js'
import { loadProfiles } from './profiles.js'

function run(...args) {
  return execFileSync(process.execPath,['scripts/studio.js','profiles',...args],{encoding:'utf8',stdio:['ignore','pipe','pipe']})
}

const {profiles,library} = loadProfiles()
assert.equal(profiles.size,10)
for (const [id,profile] of profiles) {
  const plan=JSON.parse(run('plan',id))
  assert.equal(plan.shots.length,profile.shots.length)
  assert(plan.shots.flatMap(s=>s.posters).every(s=>s.zip.endsWith('.zip') && s.pack===library.get(s.id).pack))
}
for (const mutate of [
  p=>{p.science.shots[0].posters[0]='absent/no-such-asset'},
  p=>{p.science.shots[0].posters[0]='earth/coastline'},
  p=>{p.science.shots[1].posters=['food/apple','food/apple-half']},
  p=>{p.science.shots[1].scene.layout='board:not-registered'},
  p=>{p.science.shots[1].scene.arbitraryInput='https://example.com/model.glb'},
  p=>{p.history.referenceAssets=['food/apple']},
  p=>{p.science.shots[0].scene.image='../outside.png'},
]) {
  const x=json('video-profiles.json')
  mutate(x.profiles)
  assert.throws(()=>loadProfiles(x))
}
assert.throws(()=>run('draft','science','../outside'))
assert.throws(()=>run('plan','missing'))
fs.mkdirSync('local',{recursive:true})
assert.equal(fs.realpathSync('local'),resolve('local'))
const tmp = fs.mkdtempSync('local/profiletest-')
try {
  for (const id of profiles.keys()) {
    const key = basename(tmp).toLowerCase()+'-'+id
    const dest = resolve('local',key)
    assert(!fs.existsSync(dest))
    try {
      const file=run('draft',id,key).trim()
      assert.equal(resolve(file),resolve(dest,'brief.json'))
      assert.equal(read(file).demo,true)
      assert.deepEqual(json(resolve(dest,'provenance.json')).posters,[])
      const original=fs.readFileSync(file)
      assert.throws(()=>run('draft',id,key))
      assert.deepEqual(fs.readFileSync(file),original)
    } finally {
      fs.rmSync(dest,{recursive:true,force:true})
    }
  }
} finally { fs.rmSync(tmp,{recursive:true,force:true}) }
console.log('All 10 profile plans and local drafts passed; invalid assets, layouts and paths rejected')
