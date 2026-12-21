import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'

mkdirSync('local', { recursive: true })
const dir = mkdtempSync('local/contact-')
try {
  const times = [13.6, 13.95, 14, 14.4]
  execFileSync(process.execPath, ['examples/animation/render.mjs', 'truce', dir + '/pass.mp4',
    'contact', times.join(',')], { stdio: 'inherit' })
  const rows = JSON.parse(readFileSync(dir + '/pass.json'))
  assert.equal(rows.length, times.length * 2)
  for (const [i, t] of times.entries()) {
    const [main, side] = rows.slice(2 * i)
    assert.deepEqual([main.t, side.t, main.view, side.view], [t, t, 'production', 'side'])
    assert.deepEqual(side.camera, rows[1].camera)
    assert.deepEqual(main.prop, side.prop)
    const images = [main, side].map(row => readFileSync(dir + '/' + row.file))
    for (const image of images) assert(image.length > 1000 && image.readUInt16BE() === 0xffd8)
    assert(!images[0].equals(images[1]))
  }
  assert.notDeepEqual(rows[0].camera, rows.at(-2).camera)
  assert.notDeepEqual(rows[0].prop, rows.at(-1).prop)
  assert.equal(rows[0].fromDistance, 0)
  assert.equal(rows.at(-1).toDistance, 0)
  assert(Math.abs(rows[4].mix - 0.5) < 1e-6)
  console.log('Paired views, lantern anchors and backward seek passed')
  const cameraTimes = [13.45, 13.6, 13.8, 14, 14.2, 14.4, 14.55]
  execFileSync(process.execPath, ['examples/animation/render.mjs', 'truce', dir + '/follow.mp4',
    'camera', cameraTimes.join(',')], { stdio: 'inherit' })
  const follow = JSON.parse(readFileSync(dir + '/follow.json'))
  assert.equal(follow.length, 2 * cameraTimes.length)
  const n = cameraTimes.length
  for (const [i, aspect, size] of [[0, 'landscape', [960, 540]], [n, 'portrait', [540, 960]]]) {
    const shots = follow.slice(i, i + n)
    assert.deepEqual(shots.map(row => row.t), cameraTimes)
    assert.notDeepEqual(shots[0].camera, shots.at(-1).camera)
    for (let j = 0; j < n; j++) {
      const row = shots[j]
      assert.equal(row.aspect, aspect)
      assert.equal(row.view, 'follow')
      assert.deepEqual(row.size, size)
      for (const [x, y, z] of row.framing)
        assert(Math.abs(x) <= .8 && Math.abs(y) <= .8 && z > -1 && z < 1, 'Prop or hand outside safe frame')
      if (j) {
        const prev = shots[j - 1]
        const speed = Math.hypot(...row.camera.map((v, k) => v - prev.camera[k])) / (row.t - prev.t)
        assert(speed < 6, 'Follow camera jumps across the handoff')
      }
      assert.equal(row.gaze.length, 2)
      for (const {pitch,yaw,attention,partner} of row.gaze) {
        assert([pitch,yaw,attention,partner].every(Number.isFinite))
        assert(Math.abs(pitch) <= .38 && Math.abs(yaw) <= .44)
        assert(attention >= 0 && attention <= 1 && partner >= 0 && partner <= 1)
      }
      if (i) {
        assert.deepEqual(row.prop, follow[j].prop)
        assert.deepEqual(row.gaze, follow[j].gaze)
      }
    }
    for (let actor = 0; actor < 2; actor++) {
      const before = shots[0].gaze[actor], after = shots.at(-1).gaze[actor]
      assert(before.pitch > .1 && before.partner === 0, 'Actor should look down at the lantern')
      assert(after.partner > .4 && after.pitch < before.pitch, 'Actor should glance back up')
    }
    const dimensions = execFileSync('ffprobe', ['-v','error','-select_streams','v:0',
      '-show_entries','stream=width,height','-of','csv=p=0',dir + '/' + shots[3].file],
      { encoding: 'utf8' }).trim()
    assert.equal(dimensions, size.join(','))
  }
  const framing = JSON.parse(readFileSync(dir + '/follow-framing.json'))
  assert.deepEqual(framing.map(row => row.aspect), ['landscape','portrait'])
  for (const [{fps,size,frames},w,h] of [[framing[0],960,540],[framing[1],540,960]]) {
    assert.equal(fps,24)
    assert.deepEqual(size,[w,h])
    assert.deepEqual(frames.map(row=>row.frame),Array.from({length:43},(_,i)=>315+i))
    for(const {frame,lantern,hands} of frames) for(const [what,bounds] of Object.entries({lantern,hands}))
      assert(bounds.inDepth && bounds.x <= .8 && bounds.y <= .8,
        `Unsafe ${what} framing at ${w}x${h} frame ${frame}: ${JSON.stringify(bounds)}`)
  }
  // A synthetic move can pass both endpoints while crossing the portrait edge in between.
  const maxX=(aspect,u)=>(.36+.96*u*(1-u))/(3*Math.tan(Math.PI/10)*aspect)
  assert(maxX(9/16,0)<.8 && maxX(9/16,1)<.8 && maxX(9/16,.5)>1 && maxX(16/9,.5)<.8)
  console.log('Follow camera keeps the prop and both hand anchors in frame in 9:16 and 16:9')
} finally {
  rmSync(dir, { recursive: true, force: true })
}
