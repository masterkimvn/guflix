import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,writeFileSync,symlinkSync,readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {join,resolve} from 'node:path'
import {tmpdir} from 'node:os'
const dir=mkdtempSync(join(tmpdir(),'guflix-glb-'))
const cli=resolve('scripts/cli.js')
function make(g){
  const json=Buffer.from(JSON.stringify(g))
  const padded=(json.length+3)&~3
  const bytes=Buffer.alloc(28+padded+36)
  bytes.write('glTF');bytes.writeUInt32LE(2,4);bytes.writeUInt32LE(bytes.length,8)
  bytes.writeUInt32LE(padded,12);bytes.writeUInt32LE(0x4e4f534a,16)
  bytes.fill(32,20,20+padded);json.copy(bytes,20)
  bytes.writeUInt32LE(36,20+padded);bytes.writeUInt32LE(0x004e4942,24+padded)
  for(const [i,value] of [0,0,0,1,0,0,0,1,0].entries())bytes.writeFloatLE(value,28+padded+4*i)
  return bytes
}
const asset={asset:{version:'2.0'},buffers:[{byteLength:36}],bufferViews:[{buffer:0,byteLength:36}],
  accessors:[{bufferView:0,componentType:5126,count:3,type:'VEC3',min:[0,0,0],max:[1,1,0]}],
  meshes:[{primitives:[{attributes:{POSITION:0}}]}],nodes:[{mesh:0}],scenes:[{nodes:[0]}],scene:0}
const path=name=>join(dir,name+'.glb')
const run=name=>spawnSync(process.execPath,[cli,'scene','asset-inspect',path(name)],{encoding:'utf8'})
try{
  const original=make(asset);writeFileSync(path('triangle'),original)
  const r=run('triangle')
  assert.equal(r.status,0,r.stderr)
  const report=JSON.parse(r.stdout)
  assert.deepEqual(report.meshLocalBounds,[{min:[0,0,0],max:[1,1,0]}])
  assert.equal(report.binBytes,36)
  assert.equal(report.embeddedImageReviewRequired,false)
  const mock={...asset,images:[{uri:'https://example.invalid/private-ref.png'},{uri:'data:image/png;base64,AA=='}]}
  writeFileSync(path('images'),make(mock))
  const inspected=run('images');assert.equal(inspected.status,0,inspected.stderr)
  const info=JSON.parse(inspected.stdout)
  assert.deepEqual(info.resources.images,{external:1,inline:1})
  assert.equal(info.embeddedImageReviewRequired,true)
  assert.doesNotMatch(inspected.stdout,/private-ref|base64/)
  const corrupt=Buffer.from(original);corrupt.writeUInt32LE(0xffffffff,12)
  writeFileSync(path('bad-chunk'),corrupt)
  writeFileSync(path('bad-bin'),make({...asset,buffers:[{byteLength:20}]}))
  symlinkSync(path('triangle'),path('alias'))
  for(const [file,error] of [['bad-chunk',/chunk size/],['bad-bin',/BIN chunk/],['alias',/ELOOP/]]){
    const failure=run(file);assert.equal(failure.status,1);assert.match(failure.stderr,error);assert.equal(failure.stdout,'')
  }
  assert.deepEqual(readFileSync(path('triangle')),original)
  console.log('GLB preflight: geometry declarations, resource classification, no URI output, malformed chunks and symlinks passed')
}finally{rmSync(dir,{recursive:true,force:true})}
