import assert from 'node:assert/strict'
import {execFileSync,spawnSync} from 'node:child_process'
import {readdirSync,mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'

mkdirSync('local',{recursive:true})
const cwd=mkdtempSync('local/portrait-')
const save=(name,data)=>writeFileSync(cwd+'/'+name,JSON.stringify(data))
const read=file=>readFileSync(cwd+'/'+file)
const cli=(...args)=>execFileSync(process.execPath,[resolve('scripts/cli.js'),...args],{cwd,encoding:'utf8'})
const ff=(...args)=>execFileSync('ffmpeg',['-v','error',...args],{cwd,maxBuffer:2000000})
try {
  assert.match(cli('scene','help'),/--portrait/)
  const source='https://github.com/masterkimvn/guflix'
  save('sources.json',[{id:'pattern',url:source,file:'notes.txt'},{id:'detail',url:source+'/tree/main',file:'detail.txt'}])
  writeFileSync(cwd+'/notes.txt','Synthetic framing test')
  save('voices.json',{tone:{engine:'test',model:'sine',preset:'440',provenance:'Signal only',approved:true}})
  ff('-f','lavfi','-i','color=red:s=320x180,drawbox=x=160:y=0:w=160:h=180:c=blue:t=fill','-frames:v','1','bars.png')
  writeFileSync(cwd+'/detail.txt','Synthetic crop test')
  ff('-i','bars.png','-vf','drawbox=x=0:y=0:w=50:h=180:c=green:t=fill','detail.png')
  const scenes=['contain','crop'].map((fit,i)=>{
    ff('-f','lavfi','-i','sine=d='+(i?0.4:0.411)+':f='+(440+i*220),fit+'.wav')
    return {id:fit,start:i*30,end:(i+1)*30,offset:3,character:'tone',line:fit,claim:'Fixture',
      refs:[i?'detail':'pattern'],action:'Hold',camera:'Locked',query:'bars',illustration:'Color bars',sounds:[],
      visual:{kind:'illustration',file:i?'detail.png':'bars.png',fit,x:1,y:0.5,in:0,
        rights:{creator:'Fixture',source,date:'2026-01-01',license:'Original',verified:true}}}
  })
  ff('-f','lavfi','-i','sine=d=0.1:f=1200','cue.wav')
  scenes[1].sounds.push({bus:'foley',at:21,db:0,file:'cue.wav',rights:scenes[1].visual.rights})
  scenes[0].anchor={source:'pattern',quote:'framing'}
  scenes[1].action='Café 🌊\u009b31m\u202e\u2066\u2028Hold'
  save('draft.json',{title:'Bars',scenes})
  cli('scene','compile','.')
  cli('scene','bind','.','--approved')
  const reject=(scene,why)=>{
    const r=spawnSync(process.execPath,[resolve('scripts/cli.js'),'scene','render','.','--scene',scene],{cwd,encoding:'utf8'})
    assert.equal(r.status,1)
    assert.match(r.stderr,why)
  }
  reject('absent',/Unknown scene ID/)
  const before=readdirSync(cwd)
  const sheet=JSON.parse(cli('scene','review','.'))
  const captions=cli('scene','review','.','--captions').trim().split('\n')
  assert.equal(captions[1],'1 contain | 00:00:00,100 --> 00:00:00,533 | 433 ms | 7 code points | 16.17 CPS')
  const pace=cli('scene','review','.','--pace')
  assert(sheet.rows.every(r=>r.voiceSignal.activeFraction===1))
  assert.ok(pace.includes('contain | Before 3 frames (0.100 s) | After 14 frames (0.467 s)'))
  assert.ok(pace.includes('crop | Before 3 frames (0.100 s) | After 15 frames (0.500 s)'))
  assert.ok(pace.includes('contain -> crop [16, 33) | 17 frames (0.567 s)'))
  assert.equal(pace.match(/ -> /g).length,1)
  assert.doesNotMatch(pace,/-\d+ frames/)
  const board=cli('scene','review','.','--text')
  assert.match(board,/Anchor: pattern UTF-8 bytes \[10, 17\)/)
  assert.match(board,/Anchor: unanchored/)
  assert.match(board,/Café 🌊�31m���Hold/)
  assert.doesNotMatch(board,/framing|[\u009b\u202e\u2066\u2028]/)
  assert.deepEqual(readdirSync(cwd),before)
  assert.equal(sheet.speechContent,'unchecked')
  assert.equal(sheet.rows.length,2)
  for(const [i,r] of sheet.rows.entries()){
    const s=scenes[i]
    const block=board.split('\n\n')[i+1]
    assert.ok(block.includes(r.scene+' | Picture ['+r.shot.start+', '+r.shot.end+') | Dialogue ['+r.dialogue.start+', '+r.dialogue.end+') | '+r.dialogue.srt))
    assert.ok(block.includes(r.character+': '+r.line))
    assert.ok(block.includes('illustration (illustrative) '+r.visual.file))
    assert.deepEqual(r.shot,{start:s.start,end:s.end})
    assert.deepEqual([r.scene,r.line,r.claim,r.character,r.refs,r.visual.file,r.visual.status],
      [s.id,s.line,s.claim,s.character,s.refs,s.visual.file,'illustrative'])
    assert.deepEqual([r.dialogue.start,r.dialogue.end],i?[33,45]:[3,16])
  }
  const still=(...args)=>spawnSync(process.execPath,[resolve('scripts/cli.js'),'scene','still','.',...args],{cwd,maxBuffer:4000000})
  const failStill=(why,...args)=>{
    const r=still(...args)
    assert.equal(r.status,1)
    assert.equal(r.stdout.length,0)
    assert.match(r.stderr.toString(),why)
  }
  failStill(/Expected still/)
  failStill(/Unknown scene ID/,'--scene','absent')
  failStill(/Duplicate/,'--scene','crop','--portrait','--portrait')
  for(const value of ['-1','1.5','01','1e1','+1',''])
    failStill(/decimal integer/,'--scene','crop','--frame='+value)
  failStill(/Last frame: 29/,'--scene','crop','--frame','30')
  failStill(/Duplicate/,'--scene','crop','--frame','0','--frame','1')
  function compare(id,width,height,reference,...args){
    const files=readdirSync(cwd)
    const r=still('--scene',id,...args,...(width<height?['--portrait']:[]))
    assert.equal(r.status,0,r.stderr.toString())
    assert.deepEqual(readdirSync(cwd),files)
    assert.equal(r.stdout.toString('hex',0,8),'89504e470d0a1a0a')
    assert.deepEqual([r.stdout.readUInt32BE(16),r.stdout.readUInt32BE(20)],[width,height])
    const rgb=execFileSync('ffmpeg',['-v','error','-i','pipe:0','-pix_fmt','rgb24','-f','rawvideo','-'],{input:r.stdout,maxBuffer:2000000})
    assert.equal(rgb.length,reference.length)
    const mae=rgb.reduce((sum,x,i)=>sum+Math.abs(x-reference[i]),0)/rgb.length
    console.log('Still',id,width,height,'mean absolute RGB error',mae)
    assert(mae<5)
    for(const x of [20,width-20]) for(const y of [20,height/2,height-20]){
      const start=3*(y*width+x)
      for(let i=start;i<start+3;i++) assert(Math.abs(rgb[i]-reference[i])<12)
    }
  }
  const renders=[]
  for(const [profile,width,height,aspect] of [['landscape',960,540,'16:9'],['portrait',540,960,'9:16']]){
    const {film,output}=JSON.parse(cli('scene','render','.',...(profile==='portrait'?['--portrait']:[])))
    const dir=film.slice(0,-8)
    const timeline=JSON.parse(read(dir+'timeline.json'))
    assert.deepEqual(output,{profile,width,height,aspect})
    assert.deepEqual(timeline.output,output)
    const blocks=read(dir+'film.srt').toString().trim().split('\n\n')
    for(const [i,{dialogue,line}] of sheet.rows.entries()){
      const cue=timeline.cues[i]
      assert.deepEqual([cue.start,cue.end],[dialogue.start,dialogue.end])
      assert.ok(captions[i+1].includes(blocks[i].split('\n')[1]))
      assert.equal(blocks[i],[i+1,dialogue.srt,line].join('\n'))
    }
    const qa=JSON.parse(cli('qa',film,'--aspect',aspect,'--duration','2','--frames','60','--voice',dir+'dialogue.wav'))
    assert.deepEqual([qa.width,qa.height,qa.fps],[width,height,30])
    const frame=t=>ff('-ss',t,'-i',film,'-frames:v','1','-pix_fmt','rgb24','-f','rawvideo','-')
    compare('contain',width,height,frame('0'))
    compare('crop',width,height,frame('1'))
    const first=frame('0.5'), second=frame('1.5')
    const rgb=(buf,x,y)=>[...buf.subarray(3*(y*width+x),3*(y*width+x)+3)]
    assert(rgb(first,20,height/2)[0]>220 && rgb(first,width-20,height/2)[2]>220)
    if(profile==='portrait'){
      assert(rgb(first,20,300)[0]<50 && rgb(first,20,340)[0]>220)
      assert(rgb(second,20,20)[2]>220 && rgb(second,500,900)[2]>220)
    }else assert(rgb(first,20,20)[0]>220)
    const args=profile==='portrait'?['--portrait','--scene','crop']:['--scene','crop']
    const preview=JSON.parse(cli('scene','render','.',...args))
    assert.equal(preview.film,undefined)
    assert.match(preview.preview,/^preview-crop-[^/]+\/preview\.mp4$/)
    const base=preview.preview.slice(0,-11)
    const local=JSON.parse(read(base+'timeline.json'))
    assert.deepEqual(local.preview,{scene:'crop',sourceStart:30,sourceEnd:60})
    assert.equal(local.scenes.length,1)
    assert.deepEqual([local.scenes[0].start,local.scenes[0].end,local.cues[0].start,local.cues[0].end],[0,30,3,15])
    assert.equal(read(base+'preview.srt').toString().trim(),'1\n00:00:00,100 --> 00:00:00,500\ncrop')
    const check=JSON.parse(cli('qa',preview.preview,'--frames','30','--aspect',aspect,'--duration','1','--require-audio'))
    assert.deepEqual([check.width,check.height],[width,height])
    const pixels=ff('-ss','0.5','-i',preview.preview,'-frames:v','1','-pix_fmt','rgb24','-f','rawvideo','-')
    assert.deepEqual(rgb(pixels,20,20),rgb(second,20,20))
    const pcm=ff('-i',preview.preview,'-ac','1','-ar','48000','-f','s16le','-')
    const onset=start=>{
      for(let i=start;i<pcm.length/2;i++) if(Math.abs(pcm.readInt16LE(i*2))>500) return i/48000
      throw Error('Missing cue')
    }
    const voice=onset(0), effect=onset(28800)
    assert(Math.abs(voice-.1)<.002 && Math.abs(effect-.7)<.002)
    console.log('Preview',profile,check.frames,voice,effect)
    renders.push({srt:read(dir+'film.srt'),cues:timeline.cues,audio:ff('-i',film,'-vn','-f','s16le','-')})
    console.log(profile,width,height,qa.frames,qa.seconds)
  }
  assert.deepEqual(renders[0],renders[1])
  writeFileSync(cwd+'/detail.png',read('bars.png'))
  failStill(/Stale media/,'--scene','contain')
  // A display circle stored at half width with 2:1 pixels.
  ff('-f','lavfi','-i',"nullsrc=s=160x320:r=30:d=2,geq=lum='if(lte(4*(X-80)^2+(Y-160)^2,3600),235,16)':cb=128:cr=128,setsar=2",
    '-c:v','libx264','circle.mp4')
  for(const file of ['draft.json','manifest.json','takes.json']) rmSync(cwd+'/'+file)
  const circles=structuredClone(scenes)
  for(const s of circles) Object.assign(s.visual,{kind:'animation',file:'circle.mp4',in:15,x:0.5})
  save('draft.json',{title:'Anamorphic',scenes:circles})
  cli('scene','compile','.')
  cli('scene','bind','.','--approved')
  for(const {id} of scenes) for(const flags of [[],['--portrait']]){
    const {preview}=JSON.parse(cli('scene','render','.','--scene',id,...flags))
    const png=still('--scene',id,...flags)
    assert.equal(png.status,0)
    writeFileSync(cwd+'/circle.png',png.stdout)
    const [w,h]=flags.length?[540,960]:[960,540]
    for(const file of ['circle.png',preview]){
      const gray=ff('-i',file,'-frames:v','1','-pix_fmt','gray','-f','rawvideo','-')
      assert.equal(gray.length,w*h)
      const dx=gray.subarray(w*h/2,w*h/2+w).filter(v=>v>128).length
      let dy=0
      for(let y=0;y<h;y++) if(gray[y*w+w/2]>128) dy++
      console.log('Circle',id,w,h,file,dx,dy)
      const diameter=(id==='contain'?540:960)*120/320
      assert(Math.abs(dx-diameter)<5 && Math.abs(dy-diameter)<5)
    }
  }
  for(const file of ['draft.json','manifest.json','takes.json']) rmSync(cwd+'/'+file)
  // The larger default track is blue with 2:1 pixels. The first is red and square.
  ff('-f','lavfi','-i','color=red:s=160x160:r=30:d=2',
    '-f','lavfi','-i','color=blue:s=320x320:r=30:d=2,setsar=2',
    '-map','0:v','-map','1:v','-disposition:v:0','0','-disposition:v:1','default',
    '-c:v','libx264','tracks.mp4')
  const tracks=structuredClone(scenes)
  for(const s of tracks) Object.assign(s.visual,{kind:'animation',file:'tracks.mp4',in:15})
  save('draft.json',{title:'Tracks',scenes:tracks})
  cli('scene','compile','.')
  cli('scene','bind','.','--approved')
  for(const flags of [[],['--portrait']]){
    const {preview}=JSON.parse(cli('scene','render','.','--scene','contain',...flags))
    const png=still('--scene','contain',...flags)
    assert.equal(png.status,0)
    writeFileSync(cwd+'/tracks.png',png.stdout)
    const [w,h]=flags.length?[540,960]:[960,540]
    for(const file of ['tracks.png',preview]){
      const rgb=ff('-i',file,'-frames:v','1','-pix_fmt','rgb24','-f','rawvideo','-')
      const red=i=>rgb[i*3]>200 && rgb[i*3+2]<30
      let dx=0,dy=0
      for(let x=0;x<w;x++) if(red(w*h/2+x)) dx++
      for(let y=0;y<h;y++) if(red(y*w+w/2)) dy++
      console.log('Tracks',w,h,file,dx,dy)
      assert.equal(dx,540)
      assert.equal(dy,540)
    }
  }
  // 60 fps input. After the red lead-in, only output frame 14 is yellow and 29 is lime.
  ff('-f','lavfi','-i','color=red:s=320x180:r=60:d=2','-vf',"drawbox=color=blue:t=fill:enable='gte(n,60)',drawbox=color=yellow:t=fill:enable='between(n,88,89)',drawbox=color=lime:t=fill:enable='gte(n,118)'",'-c:v','libx264','switch.mp4')
  for(const file of ['draft.json','manifest.json','takes.json']) rmSync(cwd+'/'+file)
  Object.assign(scenes[1].visual,{kind:'animation',file:'switch.mp4',in:30})
  scenes[1].line='  🌊 e\u0301  '
  ff('-y','-f','lavfi','-i','sine=d=0.03','crop.wav')
  save('draft.json',{title:'Switch',scenes})
  cli('scene','compile','.')
  cli('scene','bind','.','--approved')
  const {preview}=JSON.parse(cli('scene','render','.','--scene','crop','--portrait'))
  const short=cli('scene','review','.','--captions')
  assert.ok(short.includes('2 crop | 00:00:01,100 --> 00:00:01,133 | 33 ms | 4 code points | 121.21 CPS | dense'))
  assert.equal(read(preview.replace('.mp4','.srt')).toString().trim(),'1\n00:00:00,100 --> 00:00:00,133\n🌊 e\u0301')
  const blue=ff('-i',preview,'-frames:v','1','-pix_fmt','rgb24','-f','rawvideo','-')
  assert(blue[2]>220)
  compare('crop',540,960,blue)
  const first=still('--scene','crop','--portrait')
  assert.equal(first.status,0)
  assert.deepEqual(still('--scene','crop','--portrait','--frame','0').stdout,first.stdout)
  const landscape=JSON.parse(cli('scene','render','.','--scene','crop')).preview
  for(const [file,w,h] of [[landscape,960,540],[preview,540,960]]){
    for(const n of [14,29]){
      const ref=ff('-i',file,'-vf',"select='eq(n,"+n+")'",'-frames:v','1','-pix_fmt','rgb24','-f','rawvideo','-')
      assert(ref[1]>220 && ref[2]<30 && (n===14?ref[0]>220:ref[0]<30))
      compare('crop',w,h,ref,'--frame',String(n))
    }
  }
  // Leave only half a second of animation for a one-second shot.
  for(const file of ['draft.json','manifest.json','takes.json']) rmSync(cwd+'/'+file)
  scenes[1].visual.in=45
  save('draft.json',{title:'Short',scenes})
  cli('scene','compile','.')
  cli('scene','bind','.','--approved')
  const existing=readdirSync(cwd)
  const saved=read(preview)
  for(const args of [[],['--scene','crop','--portrait']]){
    const failure=spawnSync(process.execPath,[resolve('scripts/cli.js'),'scene','render','.',...args],{cwd,encoding:'utf8'})
    assert.equal(failure.status,1)
    assert.equal(failure.stdout,'')
    assert.equal(failure.stderr.trim(),'Short visual crop')
    assert.deepEqual(readdirSync(cwd),existing)
    assert.deepEqual(read(preview),saved)
  }
  console.log('Short visual: failed film and portrait preview left prior outputs intact')
  writeFileSync(cwd+'/contain.wav',read('crop.wav'))
  reject('crop',/Stale voice/)
  failStill(/Stale voice/,'--scene','crop')
  console.log('Framing, decoded audio, cues and SRT passed')
} finally {rmSync(cwd,{recursive:true,force:true})}
