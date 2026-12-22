import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { clipBlend } from '../src/clipblend.js'
import { retargetRotations } from '../src/retarget.js'

assert.equal(process.argv.length, 3, 'Pass the local path to build/three.module.js')
const T = await import(pathToFileURL(resolve(process.argv[2])).href)
assert.equal(T.REVISION, '187')
const x = new T.Vector3(1, 0, 0), z = new T.Vector3(0, 0, 1)
const rotation = (axis, angle) => new T.Quaternion().setFromAxisAngle(axis, angle)
function rig(prefix, length, offset) {
  const root = new T.Group(), arm = new T.Bone(), wrist = new T.Bone()
  arm.name = prefix + '_arm'
  wrist.name = prefix + '_wrist'
  arm.quaternion.copy(rotation(x, offset))
  wrist.quaternion.copy(rotation(z, offset / 2))
  wrist.position.y = length
  root.add(arm); arm.add(wrist)
  return { root, arm, wrist }
}
const original = rig('A', 1, 0.1), longer = rig('B', 1.6, 0.4)
const bones = new Map([[original.arm.name, longer.arm.name], [original.wrist.name, longer.wrist.name]])
const rests = [original.arm, original.wrist, longer.arm, longer.wrist].map(b => b.quaternion.clone())
const build = (name, angle) => new T.AnimationClip(name, 1, [original.arm, original.wrist].map((b, i) => {
  const rest = b.quaternion.clone()
  return new T.QuaternionKeyframeTrack(b.name + '.quaternion', [0, 1],
    [...rest.toArray(), ...rest.clone().multiply(rotation(i ? x : z, angle)).toArray()])
}))
const reach = build('reach', 1.1), greet = build('greet', -0.6)
const out = retargetRotations(T, reach, original.root, longer.root, bones)
const next = retargetRotations(T, greet, original.root, longer.root, bones)
assert.deepEqual(out.tracks.map(t => t.name), ['B_arm.quaternion', 'B_wrist.quaternion'])
const same = (a, b) => assert(Math.abs(1 - Math.abs(a.clone().normalize().dot(b.clone().normalize()))) < 1e-7)
for (const [i, track] of out.tracks.entries()) {
  same(new T.Quaternion().fromArray(track.values), rests[i + 2])
  same(new T.Quaternion().fromArray(track.values, 4), rests[i + 2].clone().multiply(rotation(i ? x : z, 1.1)))
  same(new T.Quaternion().fromArray(reach.tracks[i].values), rests[i])
  same(new T.Quaternion().fromArray(reach.tracks[i].values, 4), rests[i].clone().multiply(rotation(i ? x : z, 1.1)))
}
const blend = clipBlend(T, longer.root, out, next, { start: 1, end: 1.5 })
const capture = n => {
  blend.sample(n / 30)
  return [longer.arm.quaternion.toArray(), longer.wrist.getWorldPosition(new T.Vector3()).toArray()]
}
const rendered = Array.from({ length: 61 }, (_, n) => capture(n))
assert.notDeepEqual(rendered[0], rendered[30])
assert.notDeepEqual(rendered[30], rendered[60])
for (let n = 60; n >= 0; n--) assert.deepEqual(capture(n), rendered[n])
blend.dispose()
assert.equal(longer.wrist.position.y, 1.6)
same(longer.arm.quaternion, rests[2])
same(original.arm.quaternion, rests[0])
assert.throws(() => retargetRotations(T, reach, original.root, longer.root, new Map([[original.wrist.name, longer.wrist.name]])), /parent/)
const animatedRoot = new T.AnimationClip('unsupported', 1, [
  new T.VectorKeyframeTrack('A_arm.position', [0, 1], [0, 0, 0, 1, 0, 0]),
])
assert.throws(() => retargetRotations(T, animatedRoot, original.root, longer.root, bones), /quaternion/)
const bad = reach.clone()
bad.tracks[0].values.fill(0)
assert.throws(() => retargetRotations(T, bad, original.root, longer.root, bones), /normalized/)
console.log('Rotation retarget: preserved rest pose and bone length, checked endpoints and 61 crossfade samples on the target')
