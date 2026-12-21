// Local GLB 2.0 metadata preflight; deliberately does not decode or load assets.
import assert from 'node:assert/strict'
import {closeSync, constants, fstatSync, openSync, readSync} from 'node:fs'
import {TextDecoder} from 'node:util'

const JSON_CHUNK=0x4e4f534a, BIN_CHUNK=0x004e4942
const object=x=>x!==null && typeof x==='object' && !Array.isArray(x)
function read(fd,count,offset){
  const b=Buffer.alloc(count)
  for(let got=0;got<count;){
    const n=readSync(fd,b,got,count-got,offset+got)
    assert(n>0,'Truncated GLB')
    got+=n
  }
  return b
}
function rows(value){
  if(value===undefined)return []
  assert(Array.isArray(value) && value.every(object),'Expected glTF object array')
  return value
}
function extensions(value){
  if(value===undefined)return []
  assert(Array.isArray(value) && value.every(x=>typeof x==='string'&&/^[A-Za-z0-9_]{1,100}$/.test(x)),
    'Invalid glTF extensions list')
  return value
}
function summarize(g,bin,unknown,size){
  assert(object(g) && object(g.asset) && g.asset.version==='2.0','Expected glTF 2.0 asset')
  const buffers=rows(g.buffers), images=rows(g.images), nodes=rows(g.nodes)
  const accessors=rows(g.accessors), meshes=rows(g.meshes), skins=rows(g.skins)
  const animations=rows(g.animations), bufferViews=rows(g.bufferViews)
  const requiredExtensions=extensions(g.extensionsRequired), usedExtensions=extensions(g.extensionsUsed)
  assert(requiredExtensions.every(x=>usedExtensions.includes(x)),'Required extension not listed as used')
  const uriCounts=items=>{
    const counts={external:0,inline:0}
    for(const item of items)if(Object.hasOwn(item,'uri')){
      assert(typeof item.uri==='string' && item.uri.trim(),'Invalid resource URI field')
      counts[/^data:/i.test(item.uri)?'inline':'external']++
    }
    return counts
  }
  const imageUris=uriCounts(images), bufferUris=uriCounts(buffers)
  let hasLocalBin=false
  for(const [i,b] of buffers.entries()){
    assert(Number.isSafeInteger(b.byteLength)&&b.byteLength>0,'Invalid declared buffer length')
    if(!Object.hasOwn(b,'uri')){
      assert(i===0 && bin!==null && bin>=b.byteLength && bin-b.byteLength<=3,'BIN chunk does not match the first buffer')
      hasLocalBin=true
    }
  }
  assert(bin===null||hasLocalBin,'BIN chunk without a declared local buffer')
  const radius=meshes.map(m=>{
    const lim=(x)=>Array.isArray(x)&&x.length===3&&x.every(Number.isFinite)
    const parts=rows(m.primitives).map(p=>Number.isInteger(p.attributes?.POSITION)?accessors[p.attributes.POSITION]:undefined)
    if(!parts.length||parts.some(a=>a?.type!=='VEC3'||!lim(a.min)||!lim(a.max)||a.min.some((v,i)=>v>a.max[i])))
      return null
    const min=[...parts[0].min],max=[...parts[0].max]
    for(const box of parts)for(let axis=0;axis<3;axis++){
      min[axis]=Math.min(min[axis],box.min[axis])
      max[axis]=Math.max(max[axis],box.max[axis])
    }
    return {min,max}
  })
  return {version:1,scope:'Container and declared metadata only; no conformance, license or rendering decision',
    bytes:size,binBytes:bin??0,unknownChunks:unknown,counts:{nodes:nodes.length,meshes:meshes.length,
      skins:skins.length,animations:animations.length,images:images.length,bufferViews:bufferViews.length},
    resources:{images:imageUris,buffers:bufferUris,imagesWithBufferView:images.filter(x=>Object.hasOwn(x,'bufferView')).length},
    embeddedImageReviewRequired:images.length>imageUris.external || usedExtensions.length>0,
    meshLocalBounds:radius,requiredExtensions,usedExtensions}
}
export function inspectGLB(file){
  assert(typeof file==='string' && /\.glb$/i.test(file),'Expected a local .glb file')
  const fd=openSync(file,constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK)
  try{
    const st=fstatSync(fd)
    assert(st.isFile() && st.size>=24 && st.size<=256*1024*1024,'Expected a regular GLB of at most 256 MiB')
    const head=read(fd,12,0)
    assert(head.toString('ascii',0,4)==='glTF' && head.readUInt32LE(4)===2 && head.readUInt32LE(8)===st.size,
      'Invalid GLB 2.0 header or length')
    let graph, bin=null, unknown=0, position=12, chunks=0
    while(position<st.size){
      assert(++chunks<=64 && st.size-position>=8,'Invalid GLB chunk table')
      const chunk=read(fd,8,position)
      const size=chunk.readUInt32LE(0), type=chunk.readUInt32LE(4)
      position+=8
      assert(size%4===0 && size<=st.size-position,'Invalid GLB chunk size')
      if(chunks===1){
        assert(type===JSON_CHUNK && size>0 && size<=8*1024*1024,'Expected a first JSON chunk of at most 8 MiB')
        graph=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(read(fd,size,position)))
      }else if(type===BIN_CHUNK){
        assert(chunks===2,'BIN chunk must follow JSON')
        bin=size
      }else{
        assert(type!==JSON_CHUNK,'Unexpected duplicate GLB JSON chunk')
        unknown++
      }
      position+=size
    }
    return summarize(graph,bin,unknown,st.size)
  }finally{closeSync(fd)}
}
