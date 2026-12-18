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
} finally {
  rmSync(dir, { recursive: true, force: true })
}
