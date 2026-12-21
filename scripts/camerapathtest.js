import assert from 'node:assert/strict'
import {orbitPath} from '../src/camerapath.js'

const config={angle:[[1,0],[3,Math.PI/2]],distance:[[0,4],[2,2],[4,3]],height:[[0,.5]],offset:[0,.25,0]}
const sample=orbitPath(config)
const subject=[1,2,3]
const first=sample(-1,subject), mid=sample(2,subject), last=sample(5,subject)
assert.deepEqual(first,{position:[1,2.75,7],target:[1,2.25,3]})
assert.deepEqual(mid.target,[1,2.25,3])
assert.ok(Math.abs(mid.position[0]-(1+Math.SQRT2))<1e-12)
assert.ok(Math.abs(last.position[0]-4)<1e-12)
config.distance[0][1]=100
assert.deepEqual(sample(-1,subject),first)
assert.deepEqual(sample(2,subject),mid)
assert.deepEqual(sample(2,[1,3,3]).position,mid.position.map((x,i)=>x+(i===1?1:0)))
for(const invalid of [[[-1,3],[-1,4]],[[0,0]],[[1,Infinity]]])
 assert.throws(()=>orbitPath({...config,distance:invalid}),/Invalid distance/)
assert.throws(()=>sample(NaN,subject),/finite camera time/)
assert.throws(()=>sample(0,[0,Infinity,0]),/finite coordinates/)
console.log('Camera orbit sampler: clamping, key interpolation, moving target, deterministic seeks and invalid inputs passed')
