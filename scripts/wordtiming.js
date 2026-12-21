import assert from 'node:assert/strict'

const rate=48000
function fields(obj,keys){
  assert(obj&&typeof obj==='object'&&!Array.isArray(obj),'Expected timing object')
  assert.deepEqual(Object.keys(obj).sort(),keys.split(' ').sort(),'Expected timing fields: '+keys)
}
export function wordTiming(data,project,takes){
  fields(data,'version sampleRate scene audioSha256 line words')
  assert(data.version===1 && data.sampleRate===rate,'Expected version 1 timing at 48000 Hz')
  const i=project.scenes.findIndex(s=>s.id===data.scene)
  assert(i>=0,'Unknown timing scene')
  const scene=project.scenes[i], take=takes[i]
  assert(data.audioSha256===take.sha256,'Word timings belong to a different audio take')
  assert(data.line===scene.line,'Word timings belong to a different approved line')
  const tokens=scene.line.match(/\S+/gu)
  assert(Array.isArray(data.words)&&data.words.length===tokens.length,'Expected every script token; use null timings for unknowns')
  const limit=Math.round(take.seconds*rate)
  const origin=(scene.start+scene.offset)*rate/project.fps
  assert(Number.isSafeInteger(origin),'Scene timing is not sample-aligned')
  let missing=0, previousEnd=0
  const words=data.words.map((w,index)=>{
    fields(w,'text startSample endSample')
    assert(w.text===tokens[index],'Script token mismatch at '+(index+1))
    if(w.startSample===null && w.endSample===null){
      missing++
      return {text:w.text,status:'needs-review',startSample:null,endSample:null,timelineStartSample:null,timelineEndSample:null}
    }
    assert(Number.isSafeInteger(w.startSample)&&Number.isSafeInteger(w.endSample)
      &&w.startSample>=previousEnd&&w.endSample>w.startSample&&w.endSample<=limit,
    'Invalid, overlapping or out-of-take timing at token '+(index+1))
    previousEnd=w.endSample
    return {...w,status:'timing-provided',timelineStartSample:origin+w.startSample,timelineEndSample:origin+w.endSample}
  })
  return {version:1,sampleRate:rate,scene:scene.id,audioSha256:take.sha256,takeStartSample:origin,
    status:missing?'needs-review':'complete-timing-data',missing,speechContent:'unchecked',words}
}
