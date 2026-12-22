// Cut-level OpenTimelineIO export from completed GUFLIX render products only.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {lstatSync, readFileSync, writeFileSync} from 'node:fs'
import {join, resolve} from 'node:path'
import {readCaptions} from './captioninput.js'

const atom=(schema,values)=>({OTIO_SCHEMA:schema,...values})
const time=value=>atom('RationalTime.1',{rate:30,value})
const range=frames=>atom('TimeRange.1',{start_time:time(0),duration:time(frames)})
const item=(name,source_range=null)=>({metadata:{},name,source_range,effects:[],markers:[],enabled:true,color:null})
const clip=(name,file,frames)=>atom('Clip.2',{...item(name,range(frames)),media_references:{
  DEFAULT_MEDIA:atom('ExternalReference.1',{metadata:{},name:'',available_range:range(frames),
    available_image_bounds:null,target_url:file})},active_media_reference_key:'DEFAULT_MEDIA'})
const track=(name,kind,children)=>atom('Track.1',{...item(name),kind,children})

function local(path,max=undefined){
  const f=lstatSync(path)
  assert(f.isFile()&&f.size>0&&(max===undefined||f.size<=max),'Expected a regular local build file')
  return path
}
function probe(file,format){
  return JSON.parse(execFileSync('ffprobe',['-v','error','-protocol_whitelist','file','-f',format,
    '-show_entries','stream=codec_name,codec_type,width,height,r_frame_rate,avg_frame_rate,start_pts,time_base,duration_ts,nb_frames,sample_rate,channels',
    '-of','json',local(file)],{timeout:15000,maxBuffer:65536})).streams
}
function length(stream,frames){
  const [numerator,denominator]=String(stream?.time_base).split('/')
  return [numerator,denominator,stream?.duration_ts].every(x=>/^\d+$/.test(String(x)))&&
    BigInt(numerator)*BigInt(stream.duration_ts)*30n===BigInt(denominator)*BigInt(frames)
}
function video(stream,frames,width,height){
  return stream?.codec_type==='video'&&stream.codec_name==='h264'&&stream.width===width&&stream.height===height&&
    stream.r_frame_rate==='30/1'&&stream.avg_frame_rate==='30/1'&&Number(stream.nb_frames)===frames&&
    stream.start_pts===0&&length(stream,frames)
}
export function exportTimeline(folder,filename='edit.otio'){
  assert(folder&&/^[a-z0-9][a-z0-9_-]{0,63}\.otio$/i.test(filename),'Use export-timeline BUILD_DIR [NEW.otio]')
  const dir=resolve(folder),output=join(dir,filename)
  assert(lstatSync(dir).isDirectory(),'Use a local build directory')
  assert(!lstatSync(output,{throwIfNoEntry:false}),'Choose a new OTIO filename')
  const t=JSON.parse(readFileSync(local(join(dir,'timeline.json'),4*1024*1024),'utf8'))
  assert(t.fps===30&&Array.isArray(t.scenes)&&t.scenes.length>=1&&t.scenes.length<=120,'Invalid GUFLIX timeline')
  const {profile,width,height}=t.output??{}
  assert((profile==='landscape'&&width===960&&height===540)||
    (profile==='portrait'&&width===540&&height===960),'Unsupported frame profile')
  const preview=Object.hasOwn(t,'preview')
  assert(!preview||(t.scenes.length===1&&t.preview?.scene===t.scenes[0]?.id&&
    Number.isSafeInteger(t.preview?.sourceStart)&&t.preview.sourceStart>=0&&
    t.preview.sourceEnd-t.preview.sourceStart===t.scenes[0].end),'Invalid scene preview')
  let end=0
  const ranges=t.scenes.map((s,i)=>{
    assert(/^[a-z0-9][a-z0-9-]{0,63}$/.test(s?.id??'')&&s.start===end&&
      Number.isSafeInteger(s.end)&&s.end>s.start&&s.end<=216000,'Invalid scene frame range')
    end=s.end
    return {name:s.id,file:'video'+i+'.mp4',frames:s.end-s.start}
  })
  const [check,...other]=probe(join(dir,preview?'preview.mp4':'film.mp4'),'mov')
  // Final AAC has MP4 edit-list rounding; the separately exported PCM must be exact.
  assert(video(check,end,width,height)&&other.length===1&&other[0].codec_type==='audio'&&
    other[0].sample_rate==='48000'&&other[0].time_base==='1/48000'&&
    Math.abs(Number(other[0].duration_ts)-end*1600)<=48,'Missing or incomplete final MP4')
  const [mix,...streams]=probe(join(dir,'mix.wav'),'wav')
  assert(!streams.length&&mix?.codec_type==='audio'&&mix.codec_name==='pcm_s24le'&&mix.channels===1&&
    mix.sample_rate==='48000'&&(mix.start_pts===undefined||mix.start_pts===0)&&length(mix,end),
    'Mix must be zero-start 48 kHz PCM matching the timeline length')
  const captions=preview?'preview.srt':'film.srt'
  const qc=readCaptions(local(join(dir,captions),5*1024*1024),{duration:Math.ceil(end*1000/30),line:42,cps:20})
  assert(!qc.errors.length,'Build SRT does not match the timeline')
  const picture=ranges.map(r=>{
    const [plate,...rest]=probe(join(dir,r.file),'mov')
    assert(!rest.length&&video(plate,r.frames,width,height),'Plate does not match scene '+r.name)
    return clip(r.name,r.file,r.frames)
  })
  const root=atom('Timeline.1',{metadata:{},name:'GUFLIX Edit',global_start_time:time(0),
    tracks:atom('Stack.1',{...item('tracks'),children:[
      track('Picture','Video',picture),track('Final mix','Audio',[clip('Final mix','mix.wav',end)])
    ]})})
  writeFileSync(output,JSON.stringify(root,null,2)+'\n',{flag:'wx'})
  return {output,fps:30,frames:end,clips:picture.length,captions,preview}
}
