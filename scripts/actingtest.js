import assert from 'node:assert/strict'
import {gazeBeat, propTransfer} from '../src/acting.js'

const config = {engage:[0,1], redirect:[2,3], release:[4,5], maxPitch:.38, maxYaw:.44}
const gaze = gazeBeat(config)
const a = [-2,-1,1], b = [2,1,1]
for (const t of [-1,5,6]) assert.deepEqual([gaze(t,a,b).pitch,gaze(t,a,b).yaw],[0,0])
assert.equal(gaze(.5,a,b).attention,.5)
assert.equal(gaze(1.9,a,b).pitch,.38)
assert.equal(gaze(1.9,a,b).yaw,-.44)
assert.equal(gaze(2.5,a,b).redirectWeight,.5)
assert.equal(gaze(3,a,b).yaw,.44)
assert.equal(gaze(4.5,a,b).attention,.5)
config.redirect[0] = 100
const mid = gaze(2.5,a,b)
gaze(3,a,b); gaze(0,a,b)
assert.deepEqual(gaze(2.5,a,b),mid)
assert.throws(() => gaze(2,[Infinity,0,0],b),/vector/)
assert.throws(() => gazeBeat({...config,redirect:[.5,2]}),/overlap/)
assert.throws(() => propTransfer([1,1]),/interval/)
const transfer = propTransfer([3,5])
assert.deepEqual(transfer(3,a,b),{weight:0,position:a})
assert.deepEqual(transfer(4,a,b),{weight:.5,position:[0,0,1]})
assert.deepEqual(transfer(5,a,b),{weight:1,position:b})
assert.deepEqual(transfer(4,a,[2,1,3]).position,[0,0,2])
assert.throws(() => transfer(NaN,a,b),/time/)
console.log('Gaze phases, movable anchors, exact transfer endpoints and reverse-seek sampling passed')
