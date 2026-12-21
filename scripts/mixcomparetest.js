import assert from 'node:assert/strict'
import {execFileSync,spawnSync} from 'node:child_process'
import {existsSync,mkdirSync,mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {tmpdir} from 'node:os'

const root=mkdtempSync(join(tmpdir(),'guflix-mix-compare-'))
const cli=resolve('scripts/cli.js')
const dir=name=>join(root,name)
const ff=(name,expr,duration=3)=>{
  mkdirSync(dir(name))
  execFileSync('ffmpeg',['-nostdin','-v','error','-f','lavfi','-i',
    'aevalsrc='+expr+':s=48000:d='+duration,'-c:a','pcm_f32le',join(dir(name),'mix.wav')])
}
const run=(a,b,d)=>spawnSync(process.execPath,[cli,'scene','mix-compare',dir(a),dir(b),dir(d)],{encoding:'utf8'})
try{
  ff('loud','0.85*sin(2*PI*1000*t)');ff('quiet','0.1*sin(2*PI*1000*t)')
  ff('silent','0');ff('short','0.1*sin(2*PI*1000*t)',2)
  const loud=readFileSync(join(dir('loud'),'mix.wav'))
  const quiet=readFileSync(join(dir('quiet'),'mix.wav'))
  const actual=run('loud','quiet','review')
  assert.equal(actual.status,0,actual.stderr)
  const report=JSON.parse(actual.stdout)
  assert.deepEqual(report,JSON.parse(readFileSync(join(dir('review'),'ab-report.json'),'utf8')))
  const [a,b]=report.variants
  assert(a.gainDb<-15 && b.gainDb===0)
  assert(Math.abs(a.previewLufs-b.previewLufs)<=.25)
  for(const v of report.variants){
    assert(v.previewTruePeakDbtp<=-1)
    assert(existsSync(join(dir('review'),v.file)))
  }
  assert.deepEqual(loud,readFileSync(join(dir('loud'),'mix.wav')))
  assert.deepEqual(quiet,readFileSync(join(dir('quiet'),'mix.wav')))
  for(const [source,pattern] of [['silent',/unmeasurable/],['short',/same sample count/]]){
    const rejected=run('loud',source,'rejected')
    assert.equal(rejected.status,1)
    assert.match(rejected.stderr,pattern)
    assert(!existsSync(dir('rejected')))
  }
  assert.match(run('loud','quiet','review').stderr,/new output folder/)
  console.log('A/B WAV: measured matching, no boosts, immutable inputs, invalid mixes and no overwrite passed')
}finally{rmSync(root,{recursive:true,force:true})}
