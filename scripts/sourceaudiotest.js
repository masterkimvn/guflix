import assert from 'node:assert/strict'
import {execFileSync,spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {dirname,join,resolve} from 'node:path'

const cwd=mkdtempSync(join(tmpdir(),'guflix-source-audio-'))
const cliPath=resolve('scripts/cli.js')
const ff=(...args)=>execFileSync('ffmpeg',['-v','error','-nostdin',...args],{cwd})
const cli=(...args)=>execFileSync(process.execPath,[cliPath,'scene',...args],{cwd,encoding:'utf8'})
const fails=(re,...args)=>{
  const r=spawnSync(process.execPath,[cliPath,'scene',...args],{cwd,encoding:'utf8'})
  assert.equal(r.status,1)
  assert.match(r.stderr,re)
}
const save=(name,obj)=>writeFileSync(join(cwd,name),JSON.stringify(obj))
const baked=()=>dirname(JSON.parse(cli('render','.','--scene','shot')).preview)
const stem=dir=>ff('-i',dir+'/environment.wav','-f','f32le','-')
const url='https://github.com/masterkimvn/guflix'
const rights={creator:'Synthetic fixture',source:url,date:'2026-01-01',license:'Original',verified:true}
try {
  ff('-f','lavfi','-i','color=s=160x90:r=30:d=2',
    '-f','lavfi','-i','aevalsrc=0.5:s=48000:d=2',
    '-itsoffset','0.35','-f','lavfi','-i',
    'aevalsrc=0.1*eq(n\\,2400)+0.25*eq(n\\,16800)+0.5*eq(n\\,55200):s=48000:d=1.5',
    '-map','0:v','-map','1:a','-map','2:a','-c:v','libx264','-c:a','alac','scene.mp4')
  ff('-f','lavfi','-i','sine=d=0.1:r=16000','shot.wav')
  save('sources.json',[{id:'fixture',url,file:'note.txt'}])
  writeFileSync(join(cwd,'note.txt'),'Synthetic scene')
  save('voices.json',{tone:{engine:'fixture',model:'tone',preset:'default',provenance:'synthetic',approved:true}})
  const visual={kind:'animation',file:'scene.mp4',fit:'contain',x:0,y:0,in:15,rights}
  const draft={title:'Source audio',scenes:[{id:'shot',start:0,end:30,offset:3,character:'tone',
    line:'Chào bạn!',claim:'Test',refs:['fixture'],action:'Hold',camera:'Locked',query:'Black',
    illustration:'Black',visual,sounds:[]}]}
  const compile=()=>{save('draft.json',draft);rmSync(join(cwd,'manifest.json'),{force:true});cli('compile','.')}
  const bind=()=>{rmSync(join(cwd,'takes.json'),{force:true});cli('bind','.','--approved')}
  compile()
  bind()
  const sidecar={version:1,sampleRate:48000,scene:'shot',line:'Chào bạn!',
    audioSha256:JSON.parse(readFileSync(join(cwd,'takes.json'))).takes[0].sha256,
    words:[{text:'Chào',startSample:240,endSample:1440},{text:'bạn!',startSample:null,endSample:null}]}
  const timing=data=>{
    save('words.json',data)
    return JSON.parse(cli('word-timing','.','words.json'))
  }
  const first=timing(sidecar)
  assert.equal(first.status,'needs-review')
  assert.equal(first.speechContent,'unchecked')
  assert.equal(first.words[0].timelineStartSample,5040)
  assert.equal(first.words[0].timelineEndSample,6240)
  assert.equal(first.words[1].timelineStartSample,null)
  sidecar.words[1].startSample=1440
  sidecar.words[1].endSample=4800
  assert.equal(timing(sidecar).status,'complete-timing-data')
  for(const [data,error] of [
    [{...sidecar,audioSha256:'0'.repeat(64)},/different audio take/],
    [{...sidecar,line:'Chào bạn'},/different approved line/],
    [{...sidecar,words:[sidecar.words[0]]},/every script token/],
    [{...sidecar,words:[sidecar.words[0],{...sidecar.words[1],text:'ban!'}]},/token mismatch/],
    [{...sidecar,words:[sidecar.words[0],{...sidecar.words[1],startSample:1439}]},/overlapping/],
    [{...sidecar,words:[sidecar.words[0],{...sidecar.words[1],endSample:4801}]},/out-of-take/],
  ]){
    save('words.json',data)
    fails(error,'word-timing','.','words.json')
  }
  const takeHash=sidecar.audioSha256
  const rawAlignment=[
    {start_sample:80,end_sample:480,word:'CHÀO',confidence:0},
    {start_sample:480,end_sample:1440,word:'ba\u0323n',confidence:0},
  ]
  save('raw.json',rawAlignment)
  const importArgs=['import-alignment','.','shot','raw.json','converted.json','--take-sha256',takeHash]
  const imported=JSON.parse(cli(...importArgs))
  assert.equal(imported.status,'needs-human-review')
  assert.equal(imported.sourceRate,16000)
  assert.equal(imported.words[1].timelineStartSample,6240)
  assert.equal(JSON.parse(cli('word-timing','.','converted.json')).words[1].text,'bạn!')
  fails(/EEXIST/,...importArgs)
  fails(/hash must match/,...importArgs.slice(0,-1),'0'.repeat(64))
  save('raw.json',[rawAlignment[0],{...rawAlignment[1],word:'ban'}])
  fails(/word differs/,...importArgs)
  save('raw.json',[rawAlignment[0],{...rawAlignment[1],start_sample:470}])
  fails(/overlapping/,...importArgs)
  assert.equal(JSON.parse(readFileSync(join(cwd,'converted.json'))).words[1].startSample,1440)
  // Stub the selected local runner to test the CLI contract, not model accuracy.
  const engine=join(cwd,'aligner'), model=join(cwd,'model.gguf')
  const engineText=`#!/bin/sh
while [ "$#" -gt 0 ]; do
  if [ "$1" = --words-out ]; then
    printf '%s' '${JSON.stringify(rawAlignment)}' > "$2"
    exit $?
  fi
  shift
done
exit 1
`
  writeFileSync(engine,engineText,{mode:0o700})
  writeFileSync(model,'fixture')
  const checksum=file=>createHash('sha256').update(readFileSync(file)).digest('hex')
  const alignArgs=['align-local','.','shot','local.json',engine,checksum(engine),model,checksum(model),'--trusted-local']
  fails(/--trusted-local/,...alignArgs.slice(0,-1))
  const badModel=[...alignArgs]; badModel[7]='0'.repeat(64)
  fails(/model SHA-256 mismatch/,...badModel)
  assert.equal(JSON.parse(cli(...alignArgs)).status,'needs-human-review')
  assert.deepEqual(readFileSync(join(cwd,'local.json')),readFileSync(join(cwd,'converted.json')))
  fails(/output already exists/,...alignArgs)
  console.log('Word timing: Unicode, missing data, film offset, revised take and invalid ranges verified')
  const muted=stem(baked())
  assert.equal(muted.length,48000*4)
  assert.ok(muted.every(x=>x===0),'MP4 audio must be muted by default')
  visual.sourceAudio={track:2,db:-6,rights}
  compile()
  rmSync(join(cwd,'takes.json'))
  fails(/Requested source audio track is missing/,'bind','.','--approved')
  visual.sourceAudio.track=1
  compile()
  bind()
  const dir=baked(), mixed=stem(dir)
  const report=JSON.parse(cli('mix-report',dir))
  const svg=cli('mix-report',dir,'--waveform')
  assert.match(svg,/id="environment" data-samples="48000"[^>]*>.*?d="M263.715 292V/)
  assert.ok(mixed.equals(stem(dir)))
  assert.ok(report.stems.find(s=>s.stem==='music').warnings.includes('silent'))
  assert.ok(!report.stems.find(s=>s.stem==='environment').warnings.includes('silent'))
  assert.equal(mixed.length,48000*4)
  const hits=[]
  for(let i=0;i<48000;i++) if(Math.abs(mixed.readFloatLE(i*4))>1e-4) hits.push(i)
  assert.deepEqual(hits,[9600])
  assert.ok(Math.abs(mixed.readFloatLE(9600*4)-0.25*10**(-6/20))<1e-4)
  assert.equal(JSON.parse(readFileSync(join(cwd,dir,'credits.json')))[0].visual.sourceAudio.track,1)
  assert.equal(JSON.parse(cli('review','.')).rows[0].visual.sourceAudio.track,1)
  visual.sourceAudio.db=-9
  compile()
  fails(/Stale media or rights/,'render','.')
  console.log('Scene source audio: opt-in, selected track, picture-clock trim and stale approval checks passed')
}finally{
  rmSync(cwd,{recursive:true,force:true})
}
