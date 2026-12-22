import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {dirname,join,resolve} from 'node:path'

const [input]=process.argv.slice(2)
assert(input,'Usage: node scripts/blenderhandofftest.js CUP_FIXTURE_DIRECTORY')
const folder=resolve(input)
const trace=JSON.parse(readFileSync(join(folder,'contact.json'),'utf8'))
const hit=trace.guflix_contact_frame
assert(trace.fps===30 && ['Blender rigid body (Bullet)','Physika Blender extension 0.3.0'].includes(trace.engine) && hit===trace.contact_frame-1)
assert(Number.isInteger(hit) && hit>=14 && hit<=29 && Object.keys(trace.samples).length===42)
for(const beat of ['hold','contact','settle']){
  const image=view=>readFileSync(join(folder,view+'-'+beat+'.png'))
  const a=image('main'),b=image('side')
  assert(a.length>1000 && b.length>1000 && !a.equals(b))
}

const cwd=mkdtempSync(join(tmpdir(),'guflix-blender-shot-')), cliPath=resolve('scripts/cli.js')
const ff=(...args)=>execFileSync('ffmpeg',['-v','error','-nostdin','-n',...args],{cwd,timeout:30000})
const cli=(...args)=>execFileSync(process.execPath,[cliPath,'scene',...args],{cwd,encoding:'utf8',timeout:30000})
const save=(name,obj)=>writeFileSync(join(cwd,name),JSON.stringify(obj),{flag:'wx'})
const url='https://github.com/masterkimvn/guflix'
const rights={creator:'GUFLIX original fixture',source:url,date:'2026-12-22',license:'Original',verified:true}
try{
  // Move only the 42 expected frame bytes into a fresh local project.
  for(let i=1;i<=42;i++){
    const name='frame-'+String(i).padStart(4,'0')+'.png'
    writeFileSync(join(cwd,name),readFileSync(join(folder,name)),{flag:'wx'})
  }
  ff('-framerate','30','-start_number','1','-i','frame-%04d.png','-frames:v','42',
    '-an','-c:v','libx264','-threads','2','-pix_fmt','yuv420p','cup.mp4')
  ff('-f','lavfi','-i','sine=d=0.2:r=48000','shot.wav')
  ff('-f','lavfi','-i','aevalsrc=0.3*eq(n\\,0):s=48000:d=0.1','click.wav')
  save('sources.json',[{id:'trace',url,file:'contact.txt'}])
  writeFileSync(join(cwd,'contact.txt'),'Original simulation trace; GUFLIX contact at frame '+hit+' of 42.')
  save('voices.json',{tone:{engine:'fixture',model:'tone',preset:'default',provenance:'synthetic',approved:true}})
  save('draft.json',{title:'Cup Handoff',scenes:[{id:'shot',start:0,end:42,offset:2,character:'tone',
    line:'Contact timing fixture',claim:'Original illustrative cup motion',refs:['trace'],
    action:'Release, fall, contact and settle',camera:'Main',query:'Cup on table',illustration:'Original fixture',
    visual:{kind:'animation',file:'cup.mp4',fit:'contain',x:0,y:0,in:0,rights},
    sounds:[{bus:'foley',file:'click.wav',rights,at:hit,db:-3}]}]})
  cli('compile','.')
  cli('bind','.','--approved')
  for(const portrait of [false,true]){
    const result=JSON.parse(cli('render','.','--scene','shot',...(portrait?['--portrait']:[])))
    const preview=result.preview
    const size=execFileSync('ffprobe',['-v','error','-select_streams','v:0',
      '-show_entries','stream=width,height,nb_frames','-of','csv=p=0',preview],{cwd,encoding:'utf8'}).trim()
    assert.equal(size,portrait?'540,960,42':'960,540,42')
    const pcm=ff('-i',join(dirname(preview),'foley.wav'),'-f','f32le','-')
    const events=[]
    for(let i=0;i<pcm.length/4;i++) if(Math.abs(pcm.readFloatLE(i*4))>1e-4) events.push(i)
    assert.deepEqual(events,[hit*1600], 'Foley did not land on the observed fixture frame')
  }
  console.log('Blender PNG → GUFLIX MP4, both profiles, Foley sample '+hit*1600)
}finally{rmSync(cwd,{recursive:true,force:true})}
