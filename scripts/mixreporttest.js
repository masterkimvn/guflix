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
  const waveArgs=[...args,'--waveform']
  const wave=()=>execFileSync(process.execPath,waveArgs,{encoding:'utf8'})
  const svg=wave()
  assert.match(svg,/^<svg .*GUFLIX mix waveform/)
  assert.match(svg,/id="music" data-samples="96000"[^>]*><text[^>]*>music<\/text><path d="M120 156H840"[^>]*\/><path d=""/)
  assert.match(svg,/id="foley" data-samples="1920"[^>]*><text[^>]*>foley<\/text><path d="M120 224H134.4"/)
  assert.equal(svg,wave(),'Repeated extraction must match byte-for-byte')
  rmSync(join(cwd,'environment.wav'))
  ff('environment',"aevalsrc=if(eq(n\\,48000)\\,0.9\\,0):s=48000:d=2")
  assert.match(wave(),/id="environment".*?d="M479.79 292V270.4"/)
  rmSync(join(cwd,'environment.wav'))
  ff('environment','anullsrc=r=44100:cl=mono:d=1')
  const wrongRate=spawnSync(process.execPath,waveArgs,{encoding:'utf8'})
  assert.equal(wrongRate.status,1)
  assert.equal(wrongRate.stdout,'')
  assert.match(wrongRate.stderr,/mono 48 kHz/)
  rmSync(join(cwd,'environment.wav'))
  ff('environment','anullsrc=r=48000:cl=mono:d=1')
  for(const stem of ['dialogue','music','foley','environment','mix']){
    rmSync(join(cwd,stem+'.wav'))
    if(stem==='environment'){
      ff(stem,'aevalsrc=if(eq(n\\,1440480)+eq(n\\,1442496)\\,0.9\\,0):s=48000:d=60')
    }else ff(stem,'anullsrc=r=48000:cl=mono:d='+ (stem==='foley'?1:60))
  }
  const envPath=svg=>/id="environment"[^>]*>.*?<path[^>]*\/><path d="([^"]*)"/.exec(svg)[1]
  assert.equal(envPath(wave()),'M480 292V270.4','Overview combines two nearby hits')
  const detail=(a,b)=>execFileSync(process.execPath,[...args,'--window',a,b],{encoding:'utf8'})
  const zoom=detail('29','31')
  assert.match(zoom,/29\.000 s/)
  assert.match(zoom,/31\.000 s/)
  assert.match(zoom,/2\.79 ms per column/)
  assert.equal(envPath(zoom),'M482.805 292V270.4M497.88 292V270.4','Zoom recomputes distinct transient buckets')
  assert.match(zoom,/id="foley" data-samples="0"[^>]*><text[^>]*>foley<\/text><path d="M120 224H120"/)
  for(const [a,b] of [['29','29'],['0','60'],['59','60.001'],['29.0001','30'],['NaN','30']]){
    const invalid=spawnSync(process.execPath,[...args,'--window',a,b],{encoding:'utf8'})
    assert.equal(invalid.status,1)
    assert.equal(invalid.stdout,'')
  }
  rmSync(join(cwd,'mix.wav'))
  symlinkSync('dialogue.wav',join(cwd,'mix.wav'))
  const rejected=spawnSync(process.execPath,args,{encoding:'utf8'})
  assert.equal(rejected.status,1)
  assert.equal(rejected.stdout,'')
  assert.match(rejected.stderr,/regular render WAV: mix.wav/)
  const badWave=spawnSync(process.execPath,waveArgs,{encoding:'utf8'})
  assert.equal(badWave.status,1)
  assert.equal(badWave.stdout,'')
  assert.match(badWave.stderr,/regular render WAV: mix.wav/)
  console.log('Waveform shares a timeline, retains a single-sample impulse, handles short/silent stems and rejects unsafe input')
  console.log('Mix report: five stems, silence, peak warnings, immutable input and symlink rejection passed')
}finally{
  rmSync(cwd,{recursive:true,force:true})
}
