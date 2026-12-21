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
  scene.sounds=[cue,{catalog:'bell',bus:'foley',at:20,db:-9}]
  save('draft.json',{title:'SFX fixture',scenes:[scene]})
  save('sources.json',[{id:'test',file:'note.txt',url:source}])
  writeFileSync(join(cwd,'note.txt'),'Synthetic visual and voice')
  save('voices.json',{tone:{engine:'fixture',model:'tone',preset:'default',provenance:'synthetic',approved:true}})
  ff('-f','lavfi','-i','color=s=160x90','-frames:v','1','shot.png')
  ff('-f','lavfi','-i','sine=d=0.1','shot.wav')
  cli('scene','compile','.')
  cli('scene','bind','.','--approved')
  const dir=dirname(JSON.parse(cli('scene','render','.','--scene','shot')).preview)
  const pcm=ff('-i',dir+'/foley.wav','-f','f32le','-')
  assert.equal(pcm.length,48000*4)
  assert.ok(pcm.subarray(0,9600*4).every(x=>x===0),'Nothing plays before the authored frame')
  assert.ok(pcm.subarray(9600*4,32000*4).some(x=>x!==0),'Optional effect appears in the rendered Foley stem')
  const [{sounds}]=JSON.parse(readFileSync(join(cwd,dir,'credits.json')))
  assert.deepEqual(sounds[0].rights,cue.rights)
  assert.equal(sounds[1].id,'bell')
  console.log('Optional pack: cue conversion, scene playback, bundled cue and original credits passed')
}finally{
  rmSync(cwd,{recursive:true,force:true})
}
