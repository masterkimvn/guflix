import assert from 'node:assert/strict'
import {execFileSync,spawnSync} from 'node:child_process'
import {existsSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

const [dist]=process.argv.slice(2)
assert(dist,'Usage: node scripts/lottieexporttest.js DOTLOTTIE_0_80_0_DIST')
const dir=mkdtempSync(join(tmpdir(),'guflix-vector-'))
try {
  const data={v:'5.9.0',fr:30,ip:0,op:3,w:540,h:960,assets:[],layers:[{
    ty:4,ind:1,ip:0,op:3,st:0,sr:1,ks:{o:{a:0,k:100},p:{a:1,k:[
      {t:0,s:[120,250,0],e:[420,250,0],i:{x:.67,y:1},o:{x:.33,y:0}},
      {t:2,s:[420,250,0]},
    ]}},shapes:[
      {ty:'rc',p:{a:0,k:[0,0]},s:{a:0,k:[60,40]},r:{a:0,k:8}},
      {ty:'fl',c:{a:0,k:[1,.3,.05,1]},o:{a:0,k:60},r:1},
    ],
  }]}
  const put=(name,doc)=>{
    const path=join(dir,name+'.json')
    writeFileSync(path,JSON.stringify(doc))
    return path
  }
  const args=(input,out)=>['scripts/lottielab.js',dist,'--export',input,out]
  const source=put('approved',data), out=join(dir,'render')
  execFileSync(process.execPath,args(source,out),{timeout:30000})
  const result=JSON.parse(readFileSync(join(out,'frames.json'),'utf8'))
  assert.deepEqual(result,{fps:30,width:540,height:960,frames:['frame-0000.png','frame-0001.png','frame-0002.png']})
  const eps=result.frames.map(file=>join(out,file))
  const a=readFileSync(eps[0]),b=readFileSync(eps[2])
  assert(!a.equals(b),'Frames must reflect the moving shape')
  const rgba=execFileSync('ffmpeg',['-v','error','-i',eps[0],'-f','rawvideo','-pix_fmt','rgba','-threads','1','pipe:1'],
    {timeout:10000,maxBuffer:4*540*960+100})
  assert.equal(rgba[3],0)
  assert(Math.abs(rgba[(250*540+120)*4+3]-153)<=2,'Shape alpha changed during export')
  function reject(input,target,message){
    const run=spawnSync(process.execPath,args(input,target),{encoding:'utf8',timeout:10000})
    assert.equal(run.status,1)
    assert.match(run.stderr,message)
  }
  reject(source,out,/already exists/)
  assert(readFileSync(eps[0]).equals(a),'An existing export was modified')
  const rejected=join(dir,'rejected')
  reject(put('media',{...data,assets:[{p:'other.png'}]}),rejected,/without embedded media/)
  const expression=structuredClone(data)
  expression.layers[0].ks.o.x='value + 1'
  reject(put('expression',expression),rejected,/Unsupported text field/)
  assert(!existsSync(rejected),'Invalid input must not create output')
  assert.deepEqual(JSON.parse(readFileSync(source,'utf8')),data)
  console.log('Three portrait PNG frames, transparency, unchanged input and rejection checks passed.')
} finally {rmSync(dir,{recursive:true,force:true})}
