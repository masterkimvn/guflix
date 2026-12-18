import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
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
  save('sources.json',[{id:'pattern',url:source,file:'notes.txt'}])
  writeFileSync(cwd+'/notes.txt','Synthetic framing test')
  save('voices.json',{tone:{engine:'test',model:'sine',preset:'440',provenance:'Signal only',approved:true}})
  ff('-f','lavfi','-i','color=red:s=320x180,drawbox=x=160:y=0:w=160:h=180:c=blue:t=fill','-frames:v','1','bars.png')
  const scenes=['contain','crop'].map((fit,i)=>{
    ff('-f','lavfi','-i','sine=d=0.4:f='+(440+i*220),fit+'.wav')
    return {id:fit,start:i*30,end:(i+1)*30,offset:3,character:'tone',line:fit,claim:'Fixture',
      refs:['pattern'],action:'Hold',camera:'Locked',query:'bars',illustration:'Color bars',sounds:[],
      visual:{kind:'illustration',file:'bars.png',fit,x:1,y:0.5,in:0,
        rights:{creator:'Fixture',source,date:'2026-01-01',license:'Original',verified:true}}}
  })
  save('draft.json',{title:'Bars',scenes})
  cli('scene','compile','.')
  cli('scene','bind','.','--approved')
  const renders=[]
  for(const [profile,width,height,aspect] of [['landscape',960,540,'16:9'],['portrait',540,960,'9:16']]){
    const {film,output}=JSON.parse(cli('scene','render','.',...(profile==='portrait'?['--portrait']:[])))
    const dir=film.slice(0,-8)
    const timeline=JSON.parse(read(dir+'timeline.json'))
    assert.deepEqual(output,{profile,width,height,aspect})
    assert.deepEqual(timeline.output,output)
    const qa=JSON.parse(cli('qa',film,'--aspect',aspect,'--duration','2','--frames','60','--voice',dir+'dialogue.wav'))
    assert.deepEqual([qa.width,qa.height,qa.fps],[width,height,30])
    const frame=t=>ff('-ss',t,'-i',film,'-frames:v','1','-pix_fmt','rgb24','-f','rawvideo','-')
    const first=frame('0.5'), second=frame('1.5')
    const rgb=(buf,x,y)=>[...buf.subarray(3*(y*width+x),3*(y*width+x)+3)]
    assert(rgb(first,20,height/2)[0]>220 && rgb(first,width-20,height/2)[2]>220)
    if(profile==='portrait'){
      assert(rgb(first,20,300)[0]<50 && rgb(first,20,340)[0]>220)
      assert(rgb(second,20,20)[2]>220 && rgb(second,500,900)[2]>220)
    }else assert(rgb(first,20,20)[0]>220)
    renders.push({srt:read(dir+'film.srt'),cues:timeline.cues,audio:ff('-i',film,'-vn','-f','s16le','-')})
    console.log(profile,width,height,qa.frames,qa.seconds)
  }
  assert.deepEqual(renders[0],renders[1])
  console.log('Framing, decoded audio, cues and SRT passed')
} finally {rmSync(cwd,{recursive:true,force:true})}
