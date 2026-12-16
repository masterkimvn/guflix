import { read, validate, catalog } from './brief.js'
import assert from 'node:assert/strict'
const [file = 'examples/starter.json', ...old] = process.argv.slice(2)
const brief = read(file, old)
const demo = read('examples/demo.json')
assert.equal(new Set(catalog.map((s) => s.id)).size, catalog.length)
assert.deepEqual(
  demo.scenes.map((x) => x.layout).sort(),
  catalog
    .filter((x) => x.status === 'tested native')
    .map((x) => x.id)
    .sort(),
)
for (const patch of [
  { url: 'javascript:alert(1)' },
  { layout: demo.scenes[1].layout },
  { question: demo.scenes[1].question },
  { frames: 0 },
  { layout: 'missing' },
]) {
  const b = structuredClone(demo)
  Object.assign(b.scenes[0], patch)
  assert.throws(() => validate(b))
}
assert.throws(() => validate(demo, [demo]))
console.log(
  brief.title,
  brief.scenes.length,
  'scenes',
  brief.scenes.reduce((a, b) => a + b.frames, 0) / 30,
  'seconds',
)
