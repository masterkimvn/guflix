import fs from 'node:fs'
import assert from 'node:assert/strict'
import { execFileSync as run } from 'node:child_process'
import { resolve } from 'node:path'
import { read, validate } from './brief.js'
import { designs, definition, slug, boardMotion } from './templates.js'
import { sample } from './gallery.js'
const fresh = () => JSON.parse(fs.readFileSync('examples/starter.json'))
const template = JSON.parse(fs.readFileSync('examples/templates/moonrise.json'))
for (const patch of [
  { shape: 'url' },
  { enter: 0 },
  { enter: 0.1 },
  { enter: Infinity },
  { hold: 11 },
  { version: 2 },
  { zoom: 31 },
  { direction: 'x' },
  { easing: 'js' },
  { run: 'x' },
  { preset: 'constructor' },
]) {
  assert.throws(() => definition({ ...template, ...patch }))
}
for (const id of [
  '../x',
  'bad/path',
  'https://example.org',
  'UP',
  '1bad',
  '__proto__',
])
  assert.throws(() => slug(id))
for (const patch of [
  { path: 'secret' },
  { image: 'https://example.org' },
  { url: 'file:///a' },
  { motion: {} },
  { frames: 60 },
  { layout: 'custom:../bad' },
  { layout: 'board:missing' },
  { layout: 'custom:crossing' },
]) {
  const b = fresh()
  Object.assign(b.scenes[0], patch)
  if (patch.image) assert.throws(() => readTemp(b), /filename/)
  else assert.throws(() => validate(b))
}
function readTemp(b) {
  const dir = fs.mkdtempSync('test-')
  try {
    fs.cpSync('examples/templates', dir + '/templates', { recursive: true })
    fs.writeFileSync(dir + '/b.json', JSON.stringify(b))
    fs.symlinkSync(resolve('examples/dome.png'), dir + '/dome.png')
    return read(dir + '/b.json')
  } finally {
    fs.rmSync(dir, { recursive: true })
  }
}
assert.throws(() => readTemp(fresh()), /symlinks/)
for (const x of ['../file.png', '../file.jpg', 'a/b.png', 'file:///a.png']) {
  const b = fresh()
  b.scenes[0].image = x
  assert.throws(() => readTemp(b), /filename/)
}
assert.throws(() =>
  definition({ ...boardMotion('prism'), design: '../outside' }),
)
assert.throws(() =>
  definition({ ...boardMotion('prism'), __injection: 'eval' }),
)
assert.throws(() => validate({ ...fresh(), avatar: 'https://example.org/' }))
assert.throws(() => validate({ ...fresh(), demo: false }))
assert.throws(() => validate({ ...fresh(), neutral: false }))
read('examples/encore.json', ['examples/starter.json'])
assert.throws(() => read('examples/starter.json', ['examples/starter.json']))
read('examples/showcase.json')
for (const id of designs.keys()) {
  definition(boardMotion(id))
  validate({
    ...fresh(),
    neutral: true,
    scenes: [sample(id), fresh().scenes[3]],
  })
}
const id = 'probe-' + process.pid
const call = () =>
  run(process.execPath, ['scripts/studio.js', 'new', id], { stdio: 'pipe' })
call()
try {
  const dir = 'local/' + id + '/'
  assert.throws(call)
  const a = read(dir + 'starter.json'),
    b = read(dir + 'encore.json', [dir + 'starter.json'])
  assert.deepEqual(a.scenes[0].motion, b.scenes[1].motion)
  assert.notEqual(a.scenes[0].question, b.scenes[1].question)
  const t = dir + 'templates/' + id + '.json'
  fs.writeFileSync(t, JSON.stringify({ ...template, enter: 33 }))
  assert.equal(read(dir + 'encore.json').scenes[1].motion.enter, 33)
} finally {
  fs.rmSync('local/' + id, { recursive: true })
}
console.log(
  'Validation, safe paths, reuse and ' +
    designs.size +
    ' registered designs passed',
)
// Round-trip every CLI starter with its own history-aware follow-up.
for (const preset of [...designs.keys(), 'lens', 'dial', 'relay']) {
  const name = 'trial-' + process.pid + '-' + preset
  const dir = 'local/' + name + '/'
  run(process.execPath, ['scripts/studio.js', 'new', name, preset], {
    stdio: 'pipe',
  })
  try {
    const a = read(dir + 'starter.json')
    const b = read(dir + 'encore.json', [dir + 'starter.json'])
    const key = 'custom:' + name
    assert.deepEqual(
      a.scenes.find((s) => s.layout === key).motion,
      b.scenes.find((s) => s.layout === key).motion,
    )
  } finally {
    fs.rmSync(dir, { recursive: true })
  }
}
console.log(
  'All ' +
    (designs.size + 3) +
    ' generated pairs passed history-aware validation',
)

// Assemble every board once in multi-scene briefs. Reject collisions and unsafe paths.
const mix = (...args) =>
  run(process.execPath, ['scripts/studio.js', 'mix', ...args], {
    stdio: 'pipe',
  })
const all = Array.from(designs.keys())
assert.equal(new Set(all.map((x) => x.replaceAll('-', ''))).size, all.length)
assert.throws(() => mix('../escape', 'prism', 'echo'))
assert.throws(() => mix(id, 'prism', 'prism'))
assert.throws(() => mix(id, 'prism', 'absent'))
for (let i = 0; i < all.length; i += 20) {
  const group = all.slice(i, i + 20)
  if (group.length === 1) group.push(all[0])
  mix(id, ...group)
  try {
    assert.deepEqual(
      read('local/' + id + '/cut.json').scenes.map((x) => x.motion.design),
      group,
    )
    assert.throws(() => mix(id, ...group))
  } finally {
    fs.rmSync('local/' + id, { recursive: true })
  }
}
console.log('Ordered multi-board assembly passed')
