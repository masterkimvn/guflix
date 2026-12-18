import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { read } from './brief.js'

const root = 'docs/skills'
const text = path => readFileSync(path, 'utf8')
const index = text(root + '/README.md')
const skills = readdirSync(root, { withFileTypes: true })
  .filter(entry => entry.isDirectory())
  .map(entry => entry.name)
const core = ['narrator-first', 'character-contact', 'camera-continuity', 'asset-research', 'sound-mix', 'delivery-review']
for (const id of core) assert(skills.includes(id), 'Missing required skill ' + id)
for (const file of ['AGENTS.md', 'AGENT_PLAYBOOK.md', 'README.md'])
  assert(text(file).includes('](docs/skills/README.md)'), file)

function checkLinks(path) {
  for (const [, url] of text(path).matchAll(/\]\(([^)]+)\)/g)) {
    if (url.startsWith('https://')) {
      assert(new URL(url).hostname)
    } else {
      const target = resolve(dirname(path), url.split('#')[0])
      assert(statSync(target).isFile(), path + ' links to ' + url)
    }
  }
}
checkLinks(root + '/README.md')
for (const id of skills) {
  const path = root + '/' + id + '/SKILL.md'
  const guide = text(path)
  const header = guide.match(/^---\nname: ([a-z0-9-]+)\ndescription: ([^\n]+)\n---\n/)
  assert(header && header[1] === id && header[2].trim().length >= 32, path)
  assert(index.includes('](' + id + '/SKILL.md)'), 'Missing route for ' + id)
  assert(guide.includes('```sh') && guide.includes('- [ ]') && guide.includes('https://'), path)
  checkLinks(path)
}

const sample = root + '/narrator-first/'
const { scenes, demo } = read(sample + 'brief.json')
const { fps, cues } = JSON.parse(text(sample + 'cues.json'))
assert.equal(demo, true)
assert.equal(fps, 30)
assert.equal(cues.length, scenes.length)
let frame = 0
for (const [i, scene] of scenes.entries()) {
  const cue = cues[i]
  assert.equal(cue.layout, scene.layout)
  assert.equal(cue.start, frame)
  frame += scene.frames
  assert.equal(cue.end, frame)
  for (const key of ['line', 'picture', 'camera', 'asset', 'sound'])
    assert(typeof cue[key] === 'string' && cue[key].trim(), 'Missing ' + key)
}
assert.equal(frame, 6 * fps)
console.log(skills.length, 'production skills and', frame, 'fictional cue frames checked')
