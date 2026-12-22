import assert from 'node:assert/strict'
import {execFileSync,spawnSync} from 'node:child_process'
import {mkdirSync,mkdtempSync,readFileSync,rmSync,symlinkSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
const cli=resolve('scripts/cli.js')
const root=mkdtempSync(join(tmpdir(),'guflix-image-frame-'))
const ff=(...args)=>execFileSync('ffmpeg',['-nostdin','-v','error',...args],{cwd:root,maxBuffer:4000000})
const run=(source,dest,...args)=>spawnSync(process.execPath,[cli,'scene','image-frame',source,dest,...args],{encoding:'utf8',cwd:root})
const call=(...args)=>{const r=run(...args);assert.equal(r.status,0,r.stderr);return JSON.parse(r.stdout)}
const pixel=(data,width,x,y)=>[...data.subarray(3*(width*y+x),3*(width*y+x)+3)]
const raw=file=>ff('-i',file,'-pix_fmt','rgb24','-f','rawvideo','pipe:1')
try {
  ff('-f','lavfi','-i','color=red:s=320x180,drawbox=x=160:y=0:w=160:h=180:c=blue:t=fill','-frames:v','1','source.png')
  const original=readFileSync(join(root,'source.png'))
  const left=call('source.png','left.png','--portrait','--fit','crop','--x','0')
  assert.deepEqual(left,{width:540,height:960,fit:'crop',guide:null,reviewOnly:false})
  const right=call('source.png','right.png','--portrait','--fit','crop','--x','1')
  assert.equal(right.width,540)
  assert(pixel(raw('left.png'),540,270,480)[0]>240)
  assert(pixel(raw('right.png'),540,270,480)[2]>240)
  const guide=call('source.png','guide.png','--guides')
  assert.equal(raw('guide.png').length,960*540*3)
  const [r,g,b]=pixel(raw('guide.png'),960,guide.guide.left,guide.guide.top)
  assert(r>220&&g>220&&b<40)
  const contain=call('source.png','contain.png','--portrait')
  assert.deepEqual(pixel(raw('contain.png'),540,270,20),[16,25,38])
  assert.equal(contain.height,960)
  const grade=call('source.png','grade.png','--portrait','--fit','crop','--x','0',
    '--brightness','0.1','--contrast','1.1','--saturation','0')
  assert.deepEqual(grade.grade,{brightness:.1,contrast:1.1,saturation:0})
  const mono=pixel(raw('grade.png'),540,270,480)
  assert(Math.max(...mono)-Math.min(...mono)<=2&&mono[0]>60&&mono[0]<110)
  call('source.png','gradedpad.png','--portrait','--brightness','0.2','--guides')
  assert.deepEqual(pixel(raw('gradedpad.png'),540,270,20),[16,25,38])
  const guideColor=pixel(raw('gradedpad.png'),540,54,96)
  assert(guideColor[0]>220&&guideColor[1]>220&&guideColor[2]<40)
  ff('-f','lavfi','-i','color=c=red@0.5:s=320x180,format=rgba','-frames:v','1','alpha.png')
  call('alpha.png','alphaout.png','--saturation','0.5','--brightness=-0.2')
  const alpha=ff('-i','alphaout.png','-pix_fmt','rgba','-f','rawvideo','pipe:1')
  assert.equal(alpha[4*(960*270+480)+3],127)
  ff('-i','source.png','-frames:v','1','source.jpg')
  assert.equal(call('source.jpg','jpeg.png').width,960)
  symlinkSync('source.png',join(root,'alias.png'));mkdirSync(join(root,'folder.png'))
  const rejects=[
    [run('source.png','source.png'),/new PNG/], [run('source.png','left.png'),/new PNG/],
    [run('source.png','bad.png','--fit','crop','--x','1.5'),/anchor/],
    [run('source.png','bad.png','--portrait','--portrait'),/Duplicate/],
    [run('source.png','bad.png','--brightness','0.3'),/brightness/],
    [run('source.png','bad.png','--contrast','1,negate'),/contrast/],
    [run('source.png','bad.png','--saturation','2.1'),/saturation/],
    [run('alias.png','bad.png'),/regular/],[run('folder.png','bad.png'),/regular/]
  ]
  for(const [res,message] of rejects){assert.equal(res.status,1);assert.match(res.stderr,message)}
  assert.deepEqual(readFileSync(join(root,'source.png')),original)
  console.log('Image framing: portrait anchors, landscape guides, contain padding, JPG/PNG color/alpha, and no overwrite passed')
}finally{rmSync(root,{recursive:true,force:true})}
