// Lossless repack of the base, texture-free GLB subset. Does not decode or transform accessors.
import assert from 'node:assert/strict'
import {closeSync, constants, fstatSync, openSync, readSync, writeFileSync, linkSync, mkdtempSync, rmSync, lstatSync} from 'node:fs'
import {dirname, join, resolve} from 'node:path'
import {TextDecoder} from 'node:util'

const jsonType=0x4e4f534a, binType=0x004e4942
const limit=32*1024*1024, align=n=>(n+3)&~3
const decoder=new TextDecoder('utf-8',{fatal:true})
const list=(x)=>{ assert(Array.isArray(x),'Expected a GLB object array'); return x }

export function packGLB(graph,bin){
  const json=Buffer.from(JSON.stringify(graph))
  const length=align(json.length)
  const data=Buffer.alloc(28+length+align(bin.length))
  data.write('glTF'); data.writeUInt32LE(2,4); data.writeUInt32LE(data.length,8)
  data.writeUInt32LE(length,12); data.writeUInt32LE(jsonType,16)
  data.fill(32,20,20+length); json.copy(data,20)
  data.writeUInt32LE(align(bin.length),20+length); data.writeUInt32LE(binType,24+length)
  bin.copy(data,28+length)
  return data
}

function readLocal(file){
  assert(/\.glb$/i.test(file??''),'Expected a local GLB path')
  const fd=openSync(file,constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK)
  try {
    const st=fstatSync(fd)
    assert(st.isFile() && st.size>=32 && st.size<=limit,'Expected a regular GLB of at most 32 MiB')
    const buffer=Buffer.alloc(st.size)
    for(let offset=0;offset<buffer.length;){
      const count=readSync(fd,buffer,offset,buffer.length-offset,offset)
      assert(count>0,'Input was truncated')
      offset+=count
    }
    return buffer
  } finally { closeSync(fd) }
}

function readGraph(buffer){
  assert(buffer.toString('ascii',0,4)==='glTF' && buffer.readUInt32LE(4)===2 &&
    buffer.readUInt32LE(8)===buffer.length,'Invalid GLB 2.0 header')
  const size=buffer.readUInt32LE(12), end=20+size
  assert(size>0 && size<=2*1024*1024 && size%4===0 && end+8<=buffer.length &&
    buffer.readUInt32LE(16)===jsonType,'Invalid GLB JSON chunk')
  const bin=buffer.subarray(end+8)
  assert(bin.length>0 && bin.length%4===0 && buffer.readUInt32LE(end)===bin.length &&
    buffer.readUInt32LE(end+4)===binType,'Expected one BIN chunk and no extra chunks')
  const g=JSON.parse(decoder.decode(buffer.subarray(20,end)))
  assert(g?.asset?.version==='2.0' && !g.asset.minVersion,'Expected base glTF 2.0')
  for(const key of ['images','textures','extensionsUsed','extensionsRequired'])
    assert(g[key]===undefined || list(g[key]).length===0,'Textures and extensions are not supported')
  const work=[g]
  while(work.length){
    const item=work.pop()
    if(item===null || typeof item!=='object')continue
    assert(!Object.hasOwn(item,'extensions') && !Object.hasOwn(item,'extras') &&
      !Object.hasOwn(item,'uri'),'Extensions, custom metadata and URIs are not supported')
    for(const val of Object.values(item))work.push(val)
  }
  return {g,bin}
}

export function compactGLB(input,output){
  assert(/\.glb$/i.test(output??''),'Expected asset-compact INPUT.glb NEW.glb')
  const dest=resolve(output)
  assert(!lstatSync(dest,{throwIfNoEntry:false}),'Choose a new GLB path')
  const data=readLocal(input)
  const {g,bin}=readGraph(data)
  const buffers=list(g.buffers)
  const n=buffers[0]?.byteLength
  assert(buffers.length===1 && Number.isInteger(n) && n>0 && n<=bin.length && bin.length-n<=3,'Expected one local buffer')
  const views=list(g.bufferViews)
  const bytes=views.map(v=>{
    assert(v && v.buffer===0,'Expected a local buffer view')
    const start=v.byteOffset??0,len=v.byteLength
    assert(Number.isInteger(start)&&start>=0&&start%4===0&&Number.isInteger(len)&&len>0&&start+len<=n,
      'Invalid buffer view range or alignment')
    return bin.subarray(start,start+len)
  })
  const accessors=list(g.accessors), used=new Set()
  for(const a of accessors){
    assert(a && !Object.hasOwn(a,'sparse'),'Sparse accessors are not supported')
    if(a.bufferView===undefined)continue
    assert(Number.isInteger(a.bufferView)&&a.bufferView>=0&&a.bufferView<views.length,'Invalid accessor buffer view')
    used.add(a.bufferView)
  }
  assert(used.size>0,'No referenced data to compact')
  const mapped=new Map(), parts=[]
  let offset=0
  g.bufferViews=views.flatMap((view,i)=>{
    if(!used.has(i))return []
    mapped.set(i,mapped.size)
    const part=bytes[i]
    parts.push(part,Buffer.alloc(align(part.length)-part.length))
    const result={...view,byteOffset:offset}
    offset+=align(part.length)
    assert(offset<=limit,'Repacked buffer exceeds 32 MiB')
    return [result]
  })
  for(const a of accessors) if(a.bufferView!==undefined) a.bufferView=mapped.get(a.bufferView)
  buffers[0].byteLength=offset
  const result=packGLB(g,Buffer.concat(parts,offset))
  const saved=data.length-result.length
  if(saved<=0)return {written:false,reason:'No smaller derivative',inputBytes:data.length}
  const work=mkdtempSync(join(dirname(dest),'.guflix-compact-'))
  try {
    const fresh=join(work,'result.glb')
    writeFileSync(fresh,result,{flag:'wx'})
    linkSync(fresh,dest)
  } finally {rmSync(work,{recursive:true,force:true})}
  return {written:true,output:dest,inputBytes:data.length,outputBytes:result.length,
    savedBytes:saved,removedViews:views.length-used.size}
}
