import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {linkSync,lstatSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {dirname,join,resolve} from 'node:path'

const mp4Input=['-protocol_whitelist','file','-f','mov','-enable_drefs','0']
function probe(file,...args){
  return JSON.parse(execFileSync('ffprobe',['-v','error',...args,...mp4Input,'-of','json',file],
    {timeout:90000,maxBuffer:4*1024*1024}))
}
function fileSize(file,limit){
  const st=lstatSync(file)
  assert(st.isFile() && st.size>0 && st.size<=limit,'Input must be a bounded local file, not a symlink')
}
function read(file,limit){
  fileSize(file,limit)
  const buffer=readFileSync(file)
  assert(buffer.length<=limit,'Input exceeded its size limit')
  return buffer
}
function profile(file,width,height){
  const {streams}=probe(file,'-show_streams')
  const videos=streams.filter(s=>s.codec_type==='video')
  const s=videos[0]
  assert(videos.length===1 && streams.length<=8 && streams.every(a=>
    ['video','audio'].includes(a.codec_type)||(a.codec_type==='subtitle'&&a.codec_name==='mov_text')),
  'Expected one picture stream with optional audio and MP4 text subtitles')
  assert(s.width===width && s.height===height && s.sample_aspect_ratio==='1:1' &&
    !s.side_data_list?.some(d=>d.side_data_type==='Display Matrix') &&
    s.avg_frame_rate==='30/1' && Number(s.start_time)===0,
  'Video must match the overlay dimensions, with square pixels, 30 fps, no rotation and zero start')
  const [a,b]=s.time_base.split('/').map(Number)
  const count=Number(s.nb_frames)
  assert(a===1 && Number.isSafeInteger(b) && b>0 && b<=1000000 &&
    Number.isSafeInteger(count) && count>0 && count<=18000,'Unsupported video clock or more than 10 minutes')
  const {frames}=probe(file,'-select_streams','v:0','-show_frames','-show_entries','frame=best_effort_timestamp')
  assert(frames.length===count && frames.every((f,i)=>f.best_effort_timestamp*30===i*b),
    'Expected continuous, constant 30 fps presentation timestamps')
  return {count,streams:streams.filter(x=>x.codec_type!=='video').map(x=>[x.codec_type,x.codec_name])}
}
export function overlayFrames(input,manifest,output,start='0'){
  assert(/\.mp4$/i.test(input??'') && /\.json$/i.test(manifest??'') && /\.mp4$/i.test(output??''),
    'Expected overlay-frames INPUT.mp4 FRAMES.json NEW.mp4 [--start-frame N]')
  assert(/^\d{1,6}$/.test(start),'Expected a nonnegative integer start frame')
  const first=Number(start), source=resolve(input), sheet=resolve(manifest), dest=resolve(output)
  try {lstatSync(dest);assert.fail('Output already exists')} catch(e){if(e.code!=='ENOENT')throw e}
  fileSize(source,512*1024*1024)
  const {fps,width,height,frames}=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(read(sheet,16384)))
  assert(fps===30 && [[540,960],[960,540]].some(([w,h])=>w===width && h===height) &&
    Array.isArray(frames) && frames.length>0 && frames.length<=60 &&
    frames.every((f,i)=>f==='frame-'+String(i).padStart(4,'0')+'.png'),
  'Expected 1–60 canonically numbered PNGs from a 30 fps overlay manifest')
  const base=profile(source,width,height)
  assert(first+frames.length<=base.count,'Overlay extends past source video')
  const work=mkdtempSync(join(dirname(dest),'.guflix-overlay-'))
  const bufferFile=join(work,'render.mp4')
  try{
    let total=0
    for(const [i,name] of frames.entries()){
      const png=read(join(dirname(sheet),name),3*1024*1024)
      total+=png.length
      assert(total<=24*1024*1024 && png.length>=33 &&
        png.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])) &&
        png.readUInt32BE(8)===13 && png.toString('ascii',12,16)==='IHDR' &&
        png.readUInt32BE(16)===width && png.readUInt32BE(20)===height &&
        png[24]===8 && png[25]===6,'Expected bounded 8-bit RGBA PNG frames with the declared dimensions')
      writeFileSync(join(work,i+'.png'),png,{flag:'wx'})
    }
    execFileSync('ffmpeg',['-nostdin','-v','error','-xerror','-n','-filter_complex_threads','1',
      ...mp4Input,'-i',source,'-protocol_whitelist','file','-f','image2','-framerate','30',
      '-start_number','0','-i','%d.png','-filter_complex',
      '[1:v]setpts=PTS+'+first+'/(30*TB)[layer];[0:v][layer]overlay=eof_action=pass:repeatlast=0:alpha=straight[v]',
      '-map','[v]','-map','0:a?','-map','0:s?','-c:v','libx264','-threads','2','-pix_fmt','yuv420p',
      '-c:a','copy','-c:s','copy','-movflags','+faststart','render.mp4'],
    {cwd:work,timeout:180000,maxBuffer:4*1024*1024})
    assert.deepEqual(profile(bufferFile,width,height),base,'Output timeline or copied stream layout changed')
    linkSync(bufferFile,dest)
    return {output:dest,fps,width,height,videoFrames:base.count,startFrame:first,endFrameExclusive:first+frames.length}
  }finally{rmSync(work,{recursive:true,force:true})}
}
