import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,writeFileSync,symlinkSync,readFileSync,existsSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {join,resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {packGLB} from './glbcompact.js'

const dir=mkdtempSync(join(tmpdir(),'guflix-compact-'))
const path=name=>join(dir,name+'.glb')
const cli=resolve('scripts/cli.js')
const run=(from,to,...extra)=>spawnSync(process.execPath,
  [cli,'scene','asset-compact',path(from),path(to),...extra],{encoding:'utf8'})
const bin=Buffer.alloc(1064,0x41)
const triangle=Buffer.alloc(36)
for(const [i,v] of [0,0,0,1,0,0,0,1,0].entries()) triangle.writeFloatLE(v,4*i)
triangle.copy(bin,1028)
const graph={asset:{version:'2.0'},buffers:[{byteLength:bin.length}],
  bufferViews:[{buffer:0,byteOffset:0,byteLength:1024},{buffer:0,byteOffset:1028,byteLength:36,target:34962}],
  accessors:[{bufferView:1,componentType:5126,count:3,type:'VEC3',min:[0,0,0],max:[1,1,0]}],
  meshes:[{primitives:[{attributes:{POSITION:0}}]}],nodes:[{mesh:0}],scenes:[{nodes:[0]}],scene:0}
try {
  const original=packGLB(graph,bin)
  writeFileSync(path('source'),original)
  const ok=run('source','smaller')
  assert.equal(ok.status,0,ok.stderr)
  const result=JSON.parse(ok.stdout)
  assert.equal(result.removedViews,1)
  assert(result.savedBytes>=1028)
  const output=readFileSync(path('smaller')),len=output.readUInt32LE(12)
  const checked=JSON.parse(output.toString('utf8',20,20+len))
  assert.equal(checked.accessors[0].bufferView,0)
  assert.equal(checked.bufferViews[0].byteOffset,0)
  assert.deepEqual(output.subarray(28+len),triangle)
  assert.equal(JSON.parse(run('smaller','stable').stdout).written,false)
  assert.equal(existsSync(path('stable')),false)
  symlinkSync(path('source'),path('alias'))
  for(const x of [['source','source'],['source','smaller'],['alias','unused'],['source','unused','--bad']])
    assert.equal(run(...x).status,1)
  assert.deepEqual(readFileSync(path('source')),original)
  assert.deepEqual(readFileSync(path('smaller')),output)
  for(const [name,change] of [
    ['external',g=>{g.buffers[0].uri='https://example.invalid/a.bin'}],
    ['sparse',g=>{g.accessors[0].sparse={}}],
    ['outside',g=>{g.bufferViews[1].byteOffset=1064}],
    ['extension',g=>{g.meshes[0].extensions={TEST:{}}}],
    ['badref',g=>{g.accessors[0].bufferView=3}],
  ]){
    const candidate=structuredClone(graph);change(candidate)
    writeFileSync(path(name),packGLB(candidate,bin))
    assert.equal(run(name,'unused').status,1)
    assert.equal(existsSync(path('unused')),false)
  }
  console.log('GLB compact: unused view and gap removed, geometry bytes unchanged, protected paths and unsupported inputs rejected')
} finally {rmSync(dir,{recursive:true,force:true})}
