import assert from 'node:assert/strict'
import {execFileSync,spawnSync} from 'node:child_process'
import {existsSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const dir=mkdtempSync(join(tmpdir(),'guflix-overlay-test-'))
const ff=(...a)=>execFileSync('ffmpeg',['-nostdin','-v','error','-n',...a],{timeout:20000})
const args=(base,json,out,start)=>['scripts/cli.js','scene','overlay-frames',base,json,out,'--start-frame',start]
try{
  for(const [width,height] of [[960,540],[540,960]]){
    const base=join(dir,width+'-base.mp4'),out=join(dir,width+'-overlay.mp4')
    const srt=join(dir,width+'.srt'),json=join(dir,width+'.json')
    writeFileSync(srt,'1\n00:00:00,300 --> 00:00:00,700\nReviewed text\n')
    ff('-f','lavfi','-i','color=c=0x2040A0:s='+width+'x'+height+':r=30:d=1',
      '-f','lavfi','-i','sine=frequency=440:sample_rate=48000:duration=1',
      '-i',srt,'-map','0:v','-map','1:a','-map','2:s','-c:s','mov_text',
      '-c:v','libx264','-threads','2','-pix_fmt','yuv420p','-c:a','aac',base)
    for(const i of [0,1]){
      if(width===540)rmSync(join(dir,'frame-000'+i+'.png'))
      ff('-f','lavfi','-i','color=c=black@0.0:s='+width+'x'+height+',format=rgba',
        '-vf','drawbox=x='+(100+30*i)+':y=150:w=26:h=26:color=orange@0.6:t=fill:replace=1',
        '-frames:v','1','-threads','1',join(dir,'frame-000'+i+'.png'))
    }
    const data={width,height,fps:30,frames:['frame-0000.png','frame-0001.png']}
    writeFileSync(json,JSON.stringify(data))
    const original=readFileSync(base)
    const report=JSON.parse(execFileSync(process.execPath,args(base,json,out,'12'),{timeout:30000}))
    assert.deepEqual([report.videoFrames,report.startFrame,report.endFrameExclusive],[30,12,14])
    const audio=file=>ff('-i',file,'-map','0:a','-c:a','copy','-f','adts','pipe:1')
    assert.deepEqual(audio(out),audio(base))
    const subs=file=>ff('-i',file,'-map','0:s','-f','srt','pipe:1').toString()
    assert.equal(subs(out),subs(base))
    const strip=ff('-i',out,'-vf','crop=iw:2:0:160','-pix_fmt','rgb24','-threads','1','-f','rawvideo','pipe:1')
    assert.equal(strip.length,30*2*width*3)
    const color=(n,x)=>strip[(n*width*2+x)*3]
    for(let n=0;n<30;n++){
      assert.equal(color(n,112)>100,n===12)
      assert.equal(color(n,142)>100,n===13)
    }
    assert(readFileSync(base).equals(original))
    const blocked=join(dir,width+'-blocked.mp4')
    function reject(path,start,pattern){
      const r=spawnSync(process.execPath,args(base,path,blocked,start),{encoding:'utf8',timeout:10000})
      assert.equal(r.status,1)
      assert.match(r.stderr,pattern)
      assert(!existsSync(blocked))
    }
    reject(json,'29',/past source/)
    writeFileSync(json,JSON.stringify({...data,frames:['../frame-0000.png']}))
    reject(json,'0',/canonically numbered/)
    const existing=spawnSync(process.execPath,args(base,json,out,'0'),{encoding:'utf8',timeout:10000})
    assert.equal(existing.status,1)
    assert.match(existing.stderr,/already exists/)
  }
  console.log('Both aspect ratios: exact overlay frames, unchanged AAC and subtitle timing, no overwrites or traversal.')
}finally{rmSync(dir,{recursive:true,force:true})}
