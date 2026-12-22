import assert from 'node:assert/strict'
import {execFileSync,spawnSync} from 'node:child_process'
import {existsSync,mkdtempSync,readFileSync,renameSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
const root=mkdtempSync(join(tmpdir(),'guflix-timeline-'))
const cli=resolve('scripts/cli.js')
const ff=(...a)=>execFileSync('ffmpeg',['-nostdin','-v','error','-n',...a],{cwd:root,timeout:40000})
const write=(f,v)=>writeFileSync(join(root,f),v)
const read=f=>readFileSync(join(root,f),'utf8')
const run=(...a)=>spawnSync(process.execPath,[cli,'scene','export-timeline',root,...a],{encoding:'utf8'})
const timeline=(scenes,extra={})=>JSON.stringify({fps:30,output:{profile:'landscape',width:960,height:540},
  scenes,...extra})
const mix=(duration,path)=>ff('-f','lavfi','-i','sine=r=48000:d='+duration,'-c:a','pcm_s24le',path)
const film=(src,sound,name)=>ff(...src,'-i',sound,'-c:v','copy','-c:a','aac',name)
try{
  for(const [i,[color,n]] of [['red',90],['green',120],['blue',240]].entries())
    ff('-f','lavfi','-i','color='+color+':s=960x540:r=30','-frames:v',String(n),'-c:v','libx264',
      '-threads','2','-pix_fmt','yuv420p','video'+i+'.mp4')
  mix(15,'mix.wav')
  write('video.txt',[0,1,2].map(i=>'file video'+i+'.mp4').join('\n')+'\n')
  film(['-f','concat','-safe','1','-i','video.txt'],'mix.wav','film.mp4')
  const srt='1\n00:00:03,000 --> 00:00:04,000\nMiddle scene\n'
  write('film.srt',srt)
  const scenes=[{id:'red',start:0,end:90},{id:'green',start:90,end:210,visual:{in:37,file:'/private/reference.mp4'}},
    {id:'blue',start:210,end:450}]
  write('timeline.json',timeline(scenes))
  const a=run()
  assert.equal(a.status,0,a.stderr)
  const edit=JSON.parse(read('edit.otio'))
  const [v,m]=edit.tracks.children
  assert.deepEqual([v.kind,m.kind],['Video','Audio'])
  assert.deepEqual(v.children.map(c=>[c.source_range.start_time.value,c.source_range.duration.value]),[[0,90],[0,120],[0,240]])
  assert.deepEqual(v.children.map(c=>c.media_references.DEFAULT_MEDIA.target_url),['video0.mp4','video1.mp4','video2.mp4'])
  assert.equal(m.children.length,1)
  assert.equal(m.children[0].source_range.duration.value,450)
  assert.equal(m.children[0].media_references.DEFAULT_MEDIA.target_url,'mix.wav')
  assert.doesNotMatch(read('edit.otio'),/private/)
  assert.equal(read('film.srt'),srt)
  assert.equal(run().status,1)
  assert.equal(run('../outside.otio').status,1)
  renameSync(join(root,'video1.mp4'),join(root,'hidden.mp4'))
  assert.equal(run('missing.otio').status,1)
  assert(!existsSync(join(root,'missing.otio')))
  renameSync(join(root,'mix.wav'),join(root,'film-mix.wav'))
  mix(4,'mix.wav')
  assert.equal(run('badmix.otio').status,1)
  assert(!existsSync(join(root,'badmix.otio')))
  renameSync(join(root,'hidden.mp4'),join(root,'video0.mp4'))
  film(['-i','video0.mp4'],'mix.wav','preview.mp4')
  write('preview.srt','1\n00:00:00,100 --> 00:00:01,000\nMiddle preview\n')
  write('timeline.json',timeline([{...scenes[1],start:0,end:120}],
    {preview:{scene:'green',sourceStart:90,sourceEnd:210}}))
  const b=run('preview.otio')
  assert.equal(b.status,0,b.stderr)
  const shot=JSON.parse(read('preview.otio')).tracks.children[0].children[0]
  assert.equal(shot.source_range.start_time.value,0)
  assert.equal(shot.source_range.duration.value,120)
  assert.equal(JSON.parse(b.stdout).captions,'preview.srt')
  console.log('Editable timeline passed: cut frames 90/210, one audio mix, preview starts at zero, missing media blocked')
}finally{rmSync(root,{recursive:true,force:true})}
