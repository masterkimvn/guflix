// Offline fictional acceptance fixture. Write the project under the caller’s local/ directory.
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import {once} from 'node:events'
import {accessSync,constants,statSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {delimiter,dirname,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {performance} from 'node:perf_hooks'

const [mode,project,approval,format]=process.argv.slice(2)
const json=mode==='build' && format==='--json' && process.argv.length===6
const build=mode==='build' && approval==='--approved' && (json || process.argv.length===5)
const prepare=mode==='prepare' && process.argv.length===4
const standalone=mode==='preflight' && process.argv.length===3
assert(standalone || ((prepare || build) && /^local\/[a-z][a-z0-9-]*$/.test(project)),
  'Use preflight, prepare local/harbor or build local/harbor --approved [--json]')
const cli=fileURLToPath(new URL('./cli.js',import.meta.url))
function probe(binary,...args){
  try{
    return execFileSync(binary,args,{encoding:'utf8',stdio:['ignore','pipe','ignore'],
      timeout:3000,maxBuffer:65536}).trim()
  }catch{return null}
}
function checkout(){
  const result={revision:null,trackedChanges:null}
  if(dirname(dirname(cli))!==process.cwd()) return result
  const git=(...args)=>probe('git','--no-optional-locks','--no-lazy-fetch','-c','core.fsmonitor=false',...args)
  if(process.env.GIT_DIR || process.env.GIT_WORK_TREE || git('rev-parse','--show-toplevel')!==process.cwd()) return result
  const sha=git('rev-parse','--verify','HEAD')
  if(/^[0-9a-f]{40}$/.test(sha)){
    result.revision=sha
    const status=git('status','--porcelain','--untracked-files=no','--ignore-submodules=all')
    if(status!==null) result.trackedChanges=status!==''
  }
  return result
}
function version(tool){
  return probe(tool,'-version')?.match(/^\w+ version n?(\d{1,4}(?:\.\d{1,4}){1,3})\b/)?.[1]??null
}
const receipt=json && {demo:'Two Lights',git:checkout(),versions:{
  node:process.versions.node.match(/^\d+\.\d+\.\d+$/)?.[0]??null,
  ffmpeg:version('ffmpeg'),ffprobe:version('ffprobe')
},outputs:[]}
const start=performance.now()
const run=(...args)=>execFileSync(process.execPath,[cli,...args],{encoding:'utf8'})
const scene=(op,...args)=>run('scene',op,'.',...args)
const save=(name,x)=>writeFileSync(name,JSON.stringify(x,null,2)+'\n',{flag:'wx'})
const read=name=>JSON.parse(readFileSync(name))
const ff=(...args)=>execFileSync('ffmpeg',['-nostdin','-v','error','-n',...args],{maxBuffer:8000000})
const source='https://github.com/masterkimvn/guflix/blob/main/scripts/harbor.js'
const beats=[
  ['lost','A boat waits between two lights.',
    'I was almost home when the rain came down. Two lights on the shore. Which one marked the harbor?',
    'A small boat pitches between two distant towers'],
  ['count','Only the eastern tower flashes twice.',
    'Then I remembered the note in my pocket. Look for two flashes. One on the left. Now watch the right.',
    'Move closer as the eastern light flashes twice'],
  ['home','The boat reaches the eastern pier.',
    'One, two! I turned toward the second tower. Through the rain, I heard the bell at the end of our pier.',
    'The boat moves right and docks beside the bell']
]

// Draw original flat-color illustrations in a square stage shared by both formats.
function frame(shot,i){
  const b=Buffer.alloc(480*480*3)
  function box(x,y,w,h,color){
    const left=Math.max(0,Math.round(x)), right=Math.min(480,Math.round(x+w))
    if(left>=right)return
    const rgb=Buffer.from(color,'hex')
    for(let k=Math.max(0,Math.round(y));k<Math.min(480,Math.round(y+h));k++)
      b.fill(rgb,(k*480+left)*3,(k*480+right)*3)
  }
  function disc(x,y,r,color){
    for(let j=-r;j<=r;j++){
      const dx=Math.sqrt(r*r-j*j)
      box(x-dx,y+j,2*dx+1,1,color)
    }
  }
  const t=i/30, swell=Math.sin(t*3), dark='10233e', gold='ffca60'
  box(0,0,480,480,'243959')
  disc(242,82,37,'ffdfa4')
  disc(226,72,34,'243959')
  for(let j=0;j<36;j++) box((j*117+12*t)%480,(j*67)%145,2,2,'c6ddee')
  box(0,208,480,100,'476180')
  for(let j=0;j<12;j++)disc(48*j,303,53+j%3*9,'1b3652')
  box(0,293,480,187,'155571')
  for(let j=0;j<100;j++)box((j*131+t*14)%480,296+j*43%184+3*swell,12+j%22,2,'368498')
  for(const east of [false,true]){
    const x=240+(east?1:-1)*(shot===1?117:159)
    const phase=shot===1?t:t%5
    const lit=shot===0 || (east?(shot===1?(t>=6.2&&t<6.75)||(t>=7.25&&t<7.8):phase<.55||(phase>=1&&phase<1.55)):phase>=4&&phase<4.6)
    if(lit){
      disc(x,158,40,'bd7650')
      disc(x,158,28,gold)
      for(let j=0;j<9;j++)box(x-12+j%3*4,302+8*j+swell,24-j*2,3,'ffbb61')
    }
    for(let j=0;j<113;j++){
      const w=14+j/12
      box(x-w,177+j,w*2,1,Math.floor(j/23)%2?'da604f':'ffe5bb')
    }
    box(x-19,141,38,34,dark)
    box(x-13,147,26,22,lit?'fffbc5':'52708a')
    box(x-25,173,50,7,dark)
    for(let j=0;j<18;j++)box(x-j,123+j,2*j,1,'eb7450')
    box(x-41,286,82,12,dark)
  }
  if(shot===2){
    for(let j=365;j<480;j+=32) box(j,365,8,48,dark)
    box(350,365,130,10,'bf8154')
    box(416,317,5,50,dark)
    box(396,316,25,5,dark)
    disc(399,333,9,gold)
    box(386,338,26,4,gold)
  }
  const x=shot===2?73+225*(1-Math.cos(Math.PI*Math.min(1,t/7)))/2:220+15*swell
  const y=388+4*swell
  box(x-29,y-31,43,31,'f7e2b8')
  box(x-33,y-36,50,6,dark)
  box(x-24,y-26,31,14,gold)
  box(x-9,y-26,3,14,dark)
  box(x-16,y-59,3,26,dark)
  box(x-13,y-58,20,10,'ff794b')
  for(let j=0;j<24;j++)box(x-54+j*.6,y+j,115-j*1.5,1,j<6?'ff7957':dark)
  for(let j=0;j<90;j++){
    const r=(j*79+i*11)%520
    box((j*113+520-r/5)%480,r,1,9,'9fc9d9')
  }
  return b
}

async function animate(id,shot){
  const child=spawn('ffmpeg',['-v','error','-n','-f','rawvideo','-pix_fmt','rgb24','-s','480x480',
    '-r','30','-i','pipe:0','-c:v','libx264','-preset','veryfast','-pix_fmt','yuv420p',id+'.mp4'],
    {stdio:['pipe','ignore','inherit']})
  const finished=once(child,'close')
  for(let i=0;i<270;i++)if(!child.stdin.write(frame(shot,i)))await once(child.stdin,'drain')
  child.stdin.end()
  assert.equal((await finished)[0],0,'Illustration encoding failed')
}

function executable(name){
  for(const dir of (process.env.PATH??'').split(delimiter)){
    const path=resolve(dir,process.platform==='win32'?name+'.exe':name)
    try{
      accessSync(path,constants.X_OK)
      if(statSync(path).isFile()) return path
    }catch{ /* Continue searching PATH. */ }
  }
  throw Error('Missing '+name+'. Put the executable on PATH and retry.')
}

function preflight(){
  const ffmpeg=executable('ffmpeg'), probe=executable('ffprobe')
  console.log('ffmpeg',ffmpeg)
  console.log('ffprobe',probe)
  const cue=fileURLToPath(new URL('../docs/media/sfx/rain-window.ogg',import.meta.url))
  const env={...process.env}
  delete env.FFREPORT
  function check(label,tool,args,valid=buf=>buf.length>0){
    try{
      const data=execFileSync(tool,['-v','error',...args],{
        env,timeout:10000,maxBuffer:1048576,stdio:['ignore','pipe','pipe']
      })
      if(!valid(data))throw Error('No usable output')
    }catch(err){
      const detail=err.stderr?.toString().trim().slice(0,240)||err.message
      throw Error(label+' failed. '+detail)
    }
    console.log('OK',label)
  }
  try{accessSync(cue,constants.R_OK)}
  catch{throw Error('Restore docs/media/sfx/rain-window.ogg from the checkout.')}
  const input=['-protocol_whitelist','file','-f','ogg','-i',cue]
  check('ffprobe Vorbis stream inspection',probe,[...input,'-select_streams','a:0',
    '-show_entries','stream=codec_name','-of','csv=p=0'],buf=>buf.toString().trim()==='vorbis')
  check('Ogg Vorbis decoding',ffmpeg,[...input,'-t','0.1','-f','s16le','pipe:1'])
  check('Flite slt voice',ffmpeg,['-f','lavfi','-i','flite=text=ready:voice=slt','-f','s16le','pipe:1'],
    buf=>buf.some(Boolean))
  check('H.264 libx264 encoding',ffmpeg,['-f','lavfi','-i','color=s=64x64','-frames:v','1',
    '-c:v','libx264','-f','h264','pipe:1'])
  check('AAC encoding',ffmpeg,['-f','lavfi','-i','anullsrc=r=48000:cl=mono','-t','0.1',
    '-c:a','aac','-f','adts','pipe:1'])
}

if(standalone || mode==='prepare'){
  try{ preflight() }
  catch(err){
    console.error(err.message+' Check the bundled cue and tool requirements in HARBOR.md.')
    process.exit(1)
  }
}
if(mode==='prepare'){
  mkdirSync('local',{recursive:true})
  mkdirSync(project)
  process.chdir(project)
  writeFileSync('log.md','# Fictional harbor log\n'+beats.map(b=>b[1]).join('\n')+'\n')
  save('sources.json',[{id:'log',file:'log.md',url:source}])
  save('voices.json',{keeper:{engine:'FFmpeg Flite',model:'slt',preset:'default',provenance:'Synthetic scratch read',approved:true}})
  const scenes=[]
  for(const [i,[id,quote,line,action]] of beats.entries()){
    writeFileSync(id+'.txt',line)
    ff('-f','lavfi','-i','flite=textfile='+id+'.txt:voice=slt','-ar','48000',id+'.wav')
    await animate(id,i)
    scenes.push({id,start:270*i,end:270*(i+1),character:'keeper',offset:6,line,
      claim:'Fiction. '+quote,refs:['log'],anchor:{source:'log',quote},action,camera:'Fixed square view',
      query:'Fictional harbor',illustration:action,
      visual:{kind:'animation',file:id+'.mp4',fit:'contain',x:.5,y:.5,in:0,
        rights:{creator:'GUFLIX contributors',source,date:'2026-12-18',license:'Original',verified:true}},
      sounds:i===0?[{bus:'environment',at:210,db:-16,catalog:'rain-window',carry:true}]:
        i===2?[{bus:'foley',at:130,db:-16,catalog:'bell'}]:[]})
  }
  save('draft.json',{title:'Two lights',scenes})
  scene('compile')
  console.log('Review the log, draft, WAVs and silent MP4s before binding.')
}else if(mode==='build'){
  process.chdir(project)
  scene('bind','--approved')
  const review=JSON.parse(scene('review'))
  assert.equal(review.rows.length,3)
  assert(review.rows.every(r=>r.anchor.status==='located' && r.visual.status==='illustrative'))
  save('review.json',review)
  const pcm=file=>ff('-i',file,'-f','f32le','-')
  let baseline
  for(const aspect of ['16:9','9:16']){
    const {film}=JSON.parse(scene('render',...(aspect==='9:16'?['--portrait']:[])))
    const dir=dirname(film)
    const qa=JSON.parse(run('qa',film,'--duration','27','--frames','810','--aspect',aspect,'--voice',dir+'/dialogue.wav'))
    assert(qa.ok)
    const blocks=readFileSync(dir+'/film.srt','utf8').trim().split('\n\n')
    assert.deepEqual(blocks,review.rows.map((r,i)=>[i+1,r.dialogue.srt,r.line].join('\n')))
    const env=pcm(dir+'/environment.wav'), second=48000*4
    const tail=env.subarray(9*second,13*second)
    assert(tail.some(Boolean))
    assert(env.subarray(14*second).every(x=>!x))
    const cue=read(dir+'/credits.json')[1].sounds[0]
    assert.equal(cue.skipSamples,96000)
    assert.equal(cue.catalog,'rain-window')
    const result=[pcm(dir+'/dialogue.wav'),env]
    if(baseline) assert(result.every((x,i)=>x.equals(baseline[i])))
    else baseline=result
    save(dir+'/qa.json',qa)
    if(json){
      const {width,height,frames,seconds,fps}=qa
      assert([width,height,frames,seconds,fps].every(Number.isFinite) && qa.signal && qa.voice.signal)
      receipt.outputs.push({aspect,width,height,frames,seconds,fps})
    }else console.log(film,qa.width,qa.height,qa.frames,qa.seconds,qa.peakDB)
  }
}
if(json){
  assert.equal(receipt.outputs.length,2)
  console.log(JSON.stringify({...receipt,elapsedMs:Math.round(performance.now()-start),
    checks:['aspect, frames and duration','mix and dialogue signal','three located anchors and illustrative visuals',
      'SRT matches review','rain tail, stop and credit offset','matching dialogue and environment PCM across formats'],
    unmeasured:['intelligibility','device playback','independent reproduction']},null,2))
}else console.log(mode,((performance.now()-start)/1000).toFixed(2),'seconds')
