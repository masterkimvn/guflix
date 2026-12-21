import assert from 'node:assert/strict'
import {execFileSync,spawnSync} from 'node:child_process'
import {mkdtempSync,readFileSync,rmSync,symlinkSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'

const cwd=mkdtempSync(join(tmpdir(),'guflix-mix-test-'))
const cli=resolve('scripts/cli.js')
const args=[cli,'scene','mix-report',cwd]
const ff=(name,source)=>execFileSync('ffmpeg',['-nostdin','-v','error','-f','lavfi','-i',source,
  '-c:a','pcm_f32le',join(cwd,name+'.wav')])
try{
  ff('music','anullsrc=r=48000:cl=mono:d=2')
  ff('dialogue','aevalsrc=0.25*sin(2*PI*1000*t):s=48000:d=2')
  ff('foley','aevalsrc=1.1*sin(2*PI*1000*t):s=48000:d=0.04')
  ff('environment','aevalsrc=0.1*sin(2*PI*200*t):s=48000:d=2')
  ff('mix','aevalsrc=0.7*sin(2*PI*1000*t):s=48000:d=2')
  const before=readFileSync(join(cwd,'mix.wav'))
  const report=JSON.parse(execFileSync(process.execPath,args,{encoding:'utf8'}))
  const [d,m,f,e,x]=report.stems
  assert.deepEqual(report.stems.map(s=>s.stem),['dialogue','music','foley','environment','mix'])
  assert.deepEqual(m.warnings,['silent'])
  assert.equal(m.integratedLufs,null)
  assert.equal(m.samplePeakDbfs,null)
  assert.ok(Math.abs(d.samplePeakDbfs+12.04)<0.01)
  assert.ok(Number.isFinite(d.integratedLufs))
  assert.ok(f.warnings.includes('at-or-over-full-scale'))
  assert.ok(f.warnings.includes('low-true-peak-headroom'))
  assert.ok(!f.warnings.includes('silent'))
  assert.ok(e.samplePeakDbfs<d.samplePeakDbfs)
  assert.ok(x.truePeakDbtp< -1)
  assert.ok(before.equals(readFileSync(join(cwd,'mix.wav'))))
  rmSync(join(cwd,'mix.wav'))
  symlinkSync('dialogue.wav',join(cwd,'mix.wav'))
  const rejected=spawnSync(process.execPath,args,{encoding:'utf8'})
  assert.equal(rejected.status,1)
  assert.equal(rejected.stdout,'')
  assert.match(rejected.stderr,/regular render WAV: mix.wav/)
  console.log('Mix report: five stems, silence, peak warnings, immutable input and symlink rejection passed')
}finally{
  rmSync(cwd,{recursive:true,force:true})
}
