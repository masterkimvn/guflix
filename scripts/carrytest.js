import assert from 'node:assert/strict'
import {execFileSync,spawnSync} from 'node:child_process'
import {mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {dirname,resolve} from 'node:path'

mkdirSync('local',{recursive:true})
const root=mkdtempSync('local/carry-')
function fixture(carry) {
  const cwd=mkdtempSync(root+'/project-')
  const save=(file,data)=>writeFileSync(cwd+'/'+file,JSON.stringify(data))
  const ff=(...args)=>execFileSync('ffmpeg',['-v','error',...args],{cwd})
  const cli=(...args)=>execFileSync(process.execPath,[resolve('scripts/cli.js'),'scene',...args],{cwd})
  const pcm=file=>ff('-i',file,'-ar','48000','-f','f32le','-')
  const source='https://github.com/masterkimvn/guflix'
  const rights={creator:'Synthetic fixture',date:'2026-01-01',source,license:'Original',verified:true}
  save('sources.json',[{id:'test',url:source,file:'note.txt'}])
  writeFileSync(cwd+'/note.txt','Synthetic timing fixture')
  save('voices.json',{tone:{engine:'fixture',model:'tone',preset:'default',provenance:'Synthetic',approved:true}})
  ff('-f','lavfi','-i','color=s=160x90','-frames:v','1','black.png')
  ff('-f','lavfi','-i','aevalsrc=0.2*sin(2*PI*(180*t+211*t*t)):s=48000:d=3','sweep.wav')
  const cue={file:'sweep.wav',rights,db:0,at:24, ...(carry?{carry:true}:{})}
  const scenes=['start','receive','stop'].map((id,i)=>{
    ff('-f','lavfi','-i','sine=d=0.3:f='+(300+i*100),id+'.wav')
    return {id,start:i*30,end:i*30+30,offset:3,character:'tone',line:id,claim:'Fixture',refs:['test'],
      action:'Hold',camera:'Locked',query:'Black',illustration:'Black',
      visual:{kind:'illustration',file:'black.png',fit:'contain',x:0,y:0,in:0,rights},
      sounds:i===0?[{...cue,bus:'environment',onsetSample:601},{bus:'foley',at:24,db:-6,catalog:'bell',carry}]
        :i===2?[{...cue,bus:'foley'}]:[]}
  })
  if(carry){
    scenes[0].anchor={source:'test',quote:'Synthetic'}
    scenes[2].anchor={source:'test',quote:'fixture'}
  }
  save('draft.json',{title:'Sweep',scenes})
  cli('compile','.')
  cli('bind','.','--approved')
  if(carry){
    const single=id=>cli('review','.','--sources','--scene',id).toString()
    assert.equal(single('start'),'start | test | Synthetic\n')
    assert.equal(single('receive'),'receive | unanchored\n')
    assert.equal(single('stop'),'stop | test | fixture\n')
    const reject=(...args)=>{
      const result=spawnSync(process.execPath,[resolve('scripts/cli.js'),'scene','review','.',...args],{cwd,encoding:'utf8'})
      assert.equal(result.status,1)
      assert.equal(result.stdout,'')
      assert.doesNotMatch(result.stderr,/Synthetic|fixture/)
      return result.stderr
    }
    reject('--check-carry')
    reject('--sounds','--check-carry','--check-carry')
    reject('--text','--check-carry')
    reject('--sources','--scene')
    reject('--sources','--scene','../start')
    reject('--sources','--scene','stop','--scene','start')
    reject('--text','--scene','stop')
    assert.match(reject('--sources','--scene','absent'),/Unknown scene ID/)
    writeFileSync(cwd+'/note.txt','Synthetic timing changed')
    assert.match(reject('--sources','--scene','start'),/No exact anchor match.*stop/)
    writeFileSync(cwd+'/note.txt','Synthetic timing fixture')
  }
  const schedule=cli('review','.','--sounds').toString().trim().split('\n').slice(1)
  const onward=carry?' -> receive':''
  assert.deepEqual(schedule,[
    'start | environment | file sweep.wav | local 24 | absolute 24 | authored'+onward+' | onset +601 samples; clip starts at local sample 37799',
    'start | foley | catalog bell | local 24 | absolute 24 | authored'+onward,
    ...(carry?[
      'receive | environment | file sweep.wav | local 0 | absolute 30 | from start at 24, skip 10201 samples',
      'receive | foley | catalog bell | local 0 | absolute 30 | from start at 24, skip 9600 samples'
    ]:['receive | no scheduled sounds']),
    'stop | foley | file sweep.wav | local 24 | absolute 84 | authored'
  ])
  const checked=()=>cli('review','.','--sounds','--check-carry').toString().trim().split('\n').slice(1)
  const expected=schedule.slice()
  if(carry){
    expected[2]+=' | duration remains'
    expected[3]+=' | duration unchecked'
  }
  assert.deepEqual(checked(),expected)
  const full=dirname(JSON.parse(cli('render','.')).film)
  const slice=(audio,start,end)=>audio.subarray(start*4,end*4)
  const env=pcm(full+'/environment.wav'), foley=pcm(full+'/foley.wav'), sweep=pcm('sweep.wav')
  assert.equal(env.length,144000*4)
  assert.equal(foley.length,144000*4)
  const end=carry?96000:48000
  assert(slice(env,0,37799).every(x=>!x))
  assert(slice(env,37799,end).equals(slice(sweep,0,end-37799)))
  assert(slice(env,end,144000).every(x=>!x))
  assert(slice(foley,134400,144000).equals(slice(sweep,0,9600)))
  assert.equal(slice(foley,48000,96000).some(Boolean),carry)
  if(carry){
    const preview=dirname(JSON.parse(cli('render','.','--scene','receive')).preview)
    for(const [bus,raw] of [['environment',env],['foley',foley]])
      assert(pcm(preview+'/'+bus+'.wav').equals(slice(raw,48000,96000)),bus)
    const credits=dir=>JSON.parse(readFileSync(cwd+'/'+dir+'/credits.json'))
    const incoming=credits(preview)[0].sounds
    assert.deepEqual(incoming,credits(full)[1].sounds)
    assert.equal(incoming.length,2)
    for(const [i,a] of incoming.entries()){
      assert.equal(a.fromScene,'start')
      assert.equal(a.skipSamples,i===0?10201:9600)
      assert.equal(a.sha256,credits(full)[0].sounds[i].sha256)
      assert.match(a.sha256,/^[0-9a-f]{64}$/)
    }
    for(const [seconds,status] of [[0.1,'duration exhausted'],[0.21252,'boundary uncertain']]){
      ff('-y','-f','lavfi','-i','sine=r=48000:d='+seconds,'sweep.wav')
      const stale=spawnSync(process.execPath,[resolve('scripts/cli.js'),'scene','review','.','--sounds','--check-carry'],{cwd,encoding:'utf8'})
      assert.equal(stale.status,1)
      assert.match(stale.stderr,/Stale media/)
      assert.equal(stale.stdout,'')
      rmSync(cwd+'/takes.json')
      cli('bind','.','--approved')
      expected[2]=schedule[2]+' | '+status
      assert.deepEqual(checked(),expected)
      assert.deepEqual(cli('review','.','--sounds').toString().trim().split('\n').slice(1),schedule)
      const dir=dirname(JSON.parse(cli('render','.','--scene','receive')).preview)
      assert(pcm(dir+'/environment.wav').equals(Buffer.alloc(48000*4)))
    }
  }
  return [pcm(full+'/dialogue.wav'),readFileSync(cwd+'/'+full+'/film.srt')]
}
try {
  const baseline=fixture(false), extended=fixture(true)
  assert(baseline.every((data,i)=>data.equals(extended[i])))
  console.log('Carry passed: clip starts at 37799, environment skips 10201 samples, both preview stems exact, stop 96000, film end 144000, dialogue and SRT identical')
} finally {rmSync(root,{recursive:true,force:true})}
