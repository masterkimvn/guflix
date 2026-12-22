// Playback QA for original/approved Physika rigiddrop.py fixtures only.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join, resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {inspectGLB} from './glbinspect.js'

const [fixture, threeRoot, derivative, ...extra] = process.argv.slice(2)
assert(fixture && threeRoot && extra.length === 0,
  'Usage: node scripts/glbplaytest.js FIXTURE_DIR LOCAL_THREE_ROOT [DERIVATIVE.glb]')
const T = await import(pathToFileURL(resolve(threeRoot, 'build/three.module.js')).href)
const {GLTFLoader} = await import(pathToFileURL(resolve(threeRoot, 'examples/jsm/loaders/GLTFLoader.js')).href)
assert.equal(T.REVISION, '187', 'Use reviewed Three.js 0.187.0')

const report = JSON.parse(readFileSync(join(fixture, 'contact.json'), 'utf8'))
assert.equal(report.engine, 'Physika 0.3.0 standalone')
assert.equal(report.fps, 30)
assert.equal(report.bottoms_z?.length, 42)
assert(report.bottoms_z.every(Number.isFinite))
assert(report.first_contact_tick > 0 && report.first_contact_tick < 41)
assert.equal(report.guflix_contact_frame, report.first_contact_tick)
const close = (actual, expected, tolerance, label) =>
  assert(Math.abs(actual - expected) <= tolerance, label)

async function review(file) {
  const meta = inspectGLB(file)
  assert(meta.bytes <= 1024 * 1024 && meta.unknownChunks === 0, 'Expected a small GLB fixture')
  assert.equal(meta.counts.images, 0, 'Only texture-free fixture playback is supported')
  assert.equal(meta.usedExtensions.length, 0, 'Fixture must not use extensions')
  assert.deepEqual(meta.resources.buffers, {external: 0, inline: 0})
  // GLTFLoader normally asks FileLoader for external dependencies. Fail closed here.
  const manager = new T.LoadingManager().setURLModifier(() => {
    throw new Error('This fixture must not fetch resources')
  })
  const data = readFileSync(file)
  const {scene, animations} = await new GLTFLoader(manager).parseAsync(
    data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength), '')
  assert.equal(animations.length, 1)
  const balls = []
  scene.traverse(node => { if (node.isMesh && /^Ball_/.test(node.name)) balls.push(node) })
  assert.equal(balls.length, 1)
  const [ball] = balls
  const mixer = new T.AnimationMixer(scene)
  const action = mixer.clipAction(animations[0]).setLoop(T.LoopOnce, 1)
  action.clampWhenFinished = true
  close(animations[0].duration, 41/30, 1e-6, 'Wrong clip duration')
  function sample(tick) {
    // Restart first; otherwise seeking after LoopOnce clamped can freeze the playhead.
    action.reset().play()
    mixer.setTime(Math.min(tick/30, animations[0].duration))
    scene.updateMatrixWorld(true)
    return ball.getWorldPosition(new T.Vector3()).toArray()
  }
  const positions = Array.from({length: 42}, (_, tick) => {
    const p = sample(tick)
    // GLTFLoader keeps glTF's Y-up axis, unlike Blender's Z-up import.
    close(p[1] - .24, report.bottoms_z[tick], .003, 'Wrong height at tick ' + tick)
    return p
  })
  for (let tick = 41; tick >= 0; tick--) assert.deepEqual(sample(tick), positions[tick])
  assert.equal(positions.findIndex(p => p[1] - .24 < .035), report.first_contact_tick)
  mixer.stopAllAction()
  mixer.uncacheRoot(scene)
  return {bytes: meta.bytes, positions}
}

const original = await review(join(fixture, 'ball.glb'))
if (derivative) {
  const candidate = await review(resolve(derivative))
  for (let i = 0; i < 42; i++) {
    for (let axis = 0; axis < 3; axis++)
      close(candidate.positions[i][axis], original.positions[i][axis], 1e-5,
        'Derivative moved the ball at tick ' + i)
  }
  console.log('Derivative sizes: original %d bytes, candidate %d bytes', original.bytes, candidate.bytes)
}
console.log('Three.js replay matched all 42 Physika ticks, contact tick %d and reverse seeks', report.first_contact_tick)
