// Optional playback QA for the exact public CC0 Fox GLB, not arbitrary uploads.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {lstatSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {inspectGLB} from './glbinspect.js'

const [file, three, ...extra]=process.argv.slice(2)
assert(file&&three&&!extra.length,'Usage: node scripts/foxplaytest.js FOX.glb LOCAL_THREE_ROOT')
const manifest=JSON.parse(readFileSync(new URL('../packs.json',import.meta.url),'utf8'))
const fox=manifest.items.find(x=>x.id==='animals/fox')
const pinned='46c849f445d9ae25b11568b72c09a75ed3e17c79b36c5e8bc58ffadb41812ecf'
assert(fox.sha256===pinned && fox.license==='CC0-1.0')
const stat=lstatSync(file)
assert(stat.isFile()&&stat.size===fox.bytes,'Expected exact public Fox member size')
const data=readFileSync(file)
assert.equal(createHash('sha256').update(data).digest('hex'),pinned,'Fox member digest mismatch')
const meta=inspectGLB(file)
assert.equal(meta.counts.skins,1)
assert.equal(meta.counts.images,0)
assert.equal(meta.usedExtensions.length,0)
assert.deepEqual(meta.resources.buffers,{external:0,inline:0})
const T=await import(pathToFileURL(resolve(three,'build/three.module.js')).href)
const {GLTFLoader}=await import(pathToFileURL(resolve(three,'examples/jsm/loaders/GLTFLoader.js')).href)
assert.equal(T.REVISION,'187')
const manager=new T.LoadingManager().setURLModifier(()=>{throw Error('No external resources expected')})
const {scene,animations}=await new GLTFLoader(manager).parseAsync(
  data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'')
assert.equal(animations.length,fox.clips)
const meshes=[]
scene.traverse(n=>{if(n.isSkinnedMesh)meshes.push(n)})
assert(meshes.length>0)
const points=meshes.map(m=>{
  const count=m.geometry.attributes.position.count
  assert(count>=8)
  return Array.from({length:Math.min(64,count)},(_,i)=>
    Math.floor(i*(count-1)/(Math.min(64,count)-1)))
})
const ticks=61
const delta=(a,b)=>Math.max(...a.map((v,i)=>Math.abs(v-b[i])))
function play(clip){
  const mixer=new T.AnimationMixer(scene)
  const action=mixer.clipAction(clip).setLoop(T.LoopOnce,1)
  action.clampWhenFinished=true
  const sample=i=>{
    action.reset().play()
    mixer.setTime(clip.duration*i/(ticks-1))
    scene.updateMatrixWorld(true)
    return meshes.flatMap((m,j)=>points[j].flatMap(k=>
      m.getVertexPosition(k,new T.Vector3()).applyMatrix4(m.matrixWorld).toArray()))
  }
  const frame=Array.from({length:ticks},(_,i)=>sample(i))
  assert(frame.every(a=>a.every(Number.isFinite)))
  for(let i=ticks-1;i>=0;i--)assert(delta(frame[i],sample(i))<1e-7,'Reverse seek differs')
  mixer.stopAllAction()
  mixer.uncacheRoot(scene)
  return frame
}
function requireMovement(frames, name){
  const travel=Math.max(...frames.map(f=>delta(f,frames[0])))
  assert(travel>1e-4,'No demonstrated skinned movement for '+name)
  return travel
}
const clips=['Walk','Idle'].map(name=>{
  const matches=animations.filter(a=>a.name===name)
  assert.equal(matches.length,1)
  const [clip]=matches
  assert(Number.isFinite(clip.duration)&&clip.duration>0)
  const frames=play(clip), travel=requireMovement(frames,name)
  const frozen=new T.AnimationClip(name,clip.duration,clip.tracks.map(track=>{
    const result=track.clone(),stride=result.getValueSize(), first=result.values.slice(0,stride)
    for(let i=0;i<result.values.length;i+=stride)result.values.set(first,i)
    return result
  }))
  assert.throws(()=>requireMovement(play(frozen),name),/No demonstrated skinned movement/)
  return {name,durationMs:Math.round(clip.duration*1000),sampledTicks:ticks,travel,
    seamDelta:delta(frames[0],frames.at(-1)),frames}
})
assert(Math.max(...clips[0].frames.map((f,i)=>delta(f,clips[1].frames[i])))>1e-4)
const card=JSON.parse(readFileSync(new URL('../asset-actions.json',import.meta.url),'utf8')).cards
  .find(x=>x.id===fox.id)
assert.equal(card.sha256,pinned)
assert.deepEqual(clips.map(({name,durationMs})=>({name,durationMs})),card.actions)
console.log(JSON.stringify(clips.map(({frames,...result})=>result),null,2))
