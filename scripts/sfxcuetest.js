import assert from 'node:assert/strict'
import {execFileSync,spawnSync} from 'node:child_process'
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {dirname,join,resolve} from 'node:path'

const cwd=mkdtempSync(join(tmpdir(),'guflix-sfx-cue-'))
const bin=resolve('scripts/cli.js')
const cli=(...args)=>execFileSync(process.execPath,[bin,...args],{cwd,encoding:'utf8'})
const ff=(...args)=>execFileSync('ffmpeg',['-nostdin','-v','error',...args],{cwd})
const save=(name,v)=>writeFileSync(join(cwd,name),JSON.stringify(v))
const source='https://github.com/masterkimvn/guflix'
const id='impact-sounds_impactBell_heavy_002'
const rights={creator:'Fixture',source,date:'2026-01-01',license:'Original',verified:true}
try{
  const visual={kind:'illustration',file:'shot.png',fit:'contain',x:0,y:0,in:0,rights}
  const scene={id:'shot',start:0,end:30,offset:0,character:'tone',line:'Fixture',claim:'Fixture',
    refs:['test'],action:'Hold',camera:'Locked',query:'Black',illustration:'Black',visual,sounds:[]}
  save('draft.json',{title:'SFX fixture',scenes:[scene]})
  const args=['sfx','pack','cue',id,'.','--bus','foley','--at','6','--db','-6','--reviewed-date','2026-12-21']
  const cue=JSON.parse(cli(...args))
  assert.equal(cue.rights.creator,'Kenney')
  assert.equal(cue.rights.license,'CC0-1.0')
  assert.equal(cue.rights.source,'https://kenney.nl/assets/impact-sounds')
  const wav=readFileSync(join(cwd,cue.file))
  const duplicate=spawnSync(process.execPath,[bin,...args],{cwd,encoding:'utf8'})
  assert.equal(duplicate.status,1)
  assert.match(duplicate.stderr,/not overwritten/)
  assert.ok(wav.equals(readFileSync(join(cwd,cue.file))))
  rmSync(join(cwd,cue.file))
  const rejectCue=(...extra)=>spawnSync(process.execPath,[bin,...args,...extra],{cwd,encoding:'utf8'})
  const invalid=rejectCue('--onset-sample','9601')
  assert.equal(invalid.status,1)
  assert.match(invalid.stderr,/fit before/)
  const marked=JSON.parse(cli(...args,'--onset-sample','5761'))
  assert.equal(marked.onsetSample,5761)
  assert.deepEqual(readFileSync(join(cwd,cue.file)),wav)
  scene.sounds=[marked,{catalog:'bell',bus:'foley',at:20,db:-9}]
  save('draft.json',{title:'SFX fixture',scenes:[scene]})
  save('sources.json',[{id:'test',file:'note.txt',url:source}])
  writeFileSync(join(cwd,'note.txt'),'Synthetic visual and voice')
  save('voices.json',{tone:{engine:'fixture',model:'tone',preset:'default',provenance:'synthetic',approved:true}})
  ff('-f','lavfi','-i','color=s=160x90','-frames:v','1','shot.png')
  ff('-f','lavfi','-i','sine=d=0.1','shot.wav')
  const early=[{...marked,at:1}]
  save('draft.json',{title:'SFX fixture',scenes:[{...scene,sounds:early}]})
  const earlyResult=spawnSync(process.execPath,[bin,'scene','compile','.'],{cwd,encoding:'utf8'})
  assert.equal(earlyResult.status,1)
  assert.match(earlyResult.stderr,/fit before the cue frame/)
  save('draft.json',{title:'SFX fixture',scenes:[scene]})
  cli('scene','compile','.')
  cli('scene','bind','.','--approved')
  const dir=dirname(JSON.parse(cli('scene','render','.','--scene','shot')).preview)
  const pcm=ff('-i',dir+'/foley.wav','-f','f32le','-')
  assert.equal(pcm.length,48000*4)
  const bundled=JSON.parse(readFileSync(resolve('sound-effects.json'))).sounds.find(s=>s.id==='bell')
  const decode=(file,db)=>ff('-i',file,'-af','aresample=48000,volume='+db+'dB','-ac','1','-f','f32le','-')
  const optionalPCM=decode(cue.file,-6)
  const bundledPCM=decode(resolve(bundled.path),-9)
  const value=(bytes,n)=>n<0 || n>=bytes.length/4?0:bytes.readFloatLE(n*4)
  const signalsMatch=(optionalAt,bundledAt,includeOptional=true,includeBundled=true)=>{
    for(let n=0;n<48000;n++){
      const a=includeOptional?value(optionalPCM,n-optionalAt):0
      const b=includeBundled?value(bundledPCM,n-bundledAt):0
      if(Math.abs(value(pcm,n)-(a+b))>2e-6) return false
    }
    return true
  }
  assert.ok(signalsMatch(3839,32000),'Both independently decoded effects must match their PCM placements')
  assert.ok(!signalsMatch(3839,32000,true,false),'The check must catch a missing bundled effect')
  assert.ok(!signalsMatch(3839,32000,false,true),'The check must catch a missing optional effect')
  assert.ok(!signalsMatch(3839,33600),'The check must catch a bundled effect one frame late')
  assert.ok(!signalsMatch(3840,32000),'The check must catch an optional effect one sample late')
  assert.ok(!signalsMatch(9600,32000),'The check must catch forgetting the onset entirely')
  const [{sounds}]=JSON.parse(readFileSync(join(cwd,dir,'credits.json')))
  assert.deepEqual(sounds[0].rights,cue.rights)
  assert.equal(sounds[0].onsetSample,5761)
  assert.equal(sounds[1].id,'bell')
  console.log('Optional pack: cue conversion, scene playback, bundled cue and original credits passed')
}finally{
  rmSync(cwd,{recursive:true,force:true})
}
