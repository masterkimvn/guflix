// Optional fixture using an already reviewed local Three.js install.
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { clipBlend } from '../src/clipblend.js'

assert.equal(process.argv.length, 3, 'Pass the local path to build/three.module.js')
const T = await import(pathToFileURL(resolve(process.argv[2])).href)
assert.equal(T.REVISION, '187')
const root = new T.Group()
const shoulder = new T.Bone(), wrist = new T.Bone(), tip = new T.Object3D()
shoulder.name = 'shoulder'
wrist.name = 'wrist'
wrist.position.y = 1
tip.position.y = 0.5
root.add(shoulder); shoulder.add(wrist); wrist.add(tip)
const rotations = (name, axis, ...angles) => new T.QuaternionKeyframeTrack(
  name + '.quaternion', [0, 1], angles.flatMap(angle => new T.Quaternion().setFromAxisAngle(axis, angle).toArray())
)
const z = new T.Vector3(0, 0, 1), x = new T.Vector3(1, 0, 0)
const from = new T.AnimationClip('anticipate', 1, [rotations('shoulder', z, 0, -0.8), rotations('wrist', x, 0, 0.2)])
const to = new T.AnimationClip('reach', 1, [rotations('wrist', x, 0.2, 0.8), rotations('shoulder', z, 0.3, 1.2)])
const run = clipBlend(T, root, from, to, { start: 0.5, end: 1 })
const capture = frame => {
  const weight = run.sample(frame / 30)
  return [weight, ...shoulder.quaternion.toArray(), ...wrist.quaternion.toArray(),
    ...tip.getWorldPosition(new T.Vector3()).toArray()]
}
const samples = Array.from({ length: 61 }, (_, i) => capture(i))
assert.equal(samples[15][0], 0)
assert.equal(samples[30][0], 1)
assert.equal(run.sample(0.75), 0.5)
assert(Math.abs(2 * Math.atan2(shoulder.quaternion.z, shoulder.quaternion.w) + 0.0375) < 1e-6)
assert(shoulder.quaternion.length() > 0.999999)
for (let i = 60; i >= 0; i--) {
  assert.deepEqual(capture(i), samples[i])
  if (i) assert(new T.Vector3(...samples[i].slice(-3)).distanceTo(
    new T.Vector3(...samples[i - 1].slice(-3))) < 0.23)
}
assert.deepEqual(capture(90), samples[60])
assert.throws(() => run.sample(NaN), /finite/)
assert.throws(() => clipBlend(T, root, from, new T.AnimationClip('mismatch', 1, to.tracks.slice(0, 1)),
  { start: 0.5, end: 1 }), /same tracks/)
assert.throws(() => clipBlend(T, root, from, to, { start: 1, end: 1 }), /interval/)
run.dispose()
run.dispose()
assert.throws(() => run.sample(0), /disposed/)
assert.deepEqual(shoulder.quaternion.toArray(), [0, 0, 0, 1])
console.log('Same-rig clip crossfade: 61 forward/reverse frames, quaternion midpoint, wrist continuity and disposal passed')
