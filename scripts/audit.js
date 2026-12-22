import { execFileSync as run } from 'node:child_process'
import assert from 'node:assert/strict'
const files = run('git', ['ls-files', '-z'])
  .toString()
  .split('\0')
  .filter(Boolean)
assert(files.length)
const forbidden = [
  /gh[pousr]_[A-Za-z0-9]{20,}/,
  /github_pat_[A-Za-z0-9]{20,}/,
  /sk-[A-Za-z0-9_-]{20,}/,
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  /libfile_[0-9a-f]{20,}/,
  /Bearer\s+[A-Za-z0-9._-]{16,}/,
  /\/(workspace|home|Users|tmp)\//,
  /https?:\/\/[^/\s]+:[^/\s]+@/,
]
for (const f of files) {
  const animationExample = /^examples\/animation\/(stage\.mjs|render\.mjs|sound\.py|index\.html)$/.test(f)
  const animationMedia = /^docs\/media\/demos\/(exoplanets-opener\.mp4|christmas-truce\.mp4|two-banners\.mp4|(?:showcase|exoplanets-loop|christmas-pause)\.webp)$/.test(f)
  const soundMedia = /^docs\/media\/sfx\/(?:[a-z-]+\.ogg|workshop-contact\.mp4)$/.test(f)
  if (soundMedia) {
    const data = run('git', ['show', ':' + f], { maxBuffer: 1000000 })
    assert(data.length <= 400_000 && (f.endsWith('.ogg') ? data.toString('ascii',0,4) === 'OggS' : data.toString('ascii',4,8) === 'ftyp'), 'Unexpected SFX media: ' + f)
    continue
  }
  assert(
    /^docs\/skills\/(README\.md|narrator-first\/(brief|cues)\.json|(narrator-first|character-contact|camera-continuity|asset-research|sound-mix|delivery-review)\/SKILL\.md)$/.test(f) ||
    f === "docs/integrations/blender.md" || f === "docs/integrations/media-upgrades.md" ||
    animationExample || animationMedia || ["examples/blender/cup.py", "examples/blender/rigiddrop.py", "examples/blender/rigidreview.py", "examples/blender/mcpreview.py"].includes(f) || f === ".github/workflows/release.yml" ||
    /^(scripts\/(?:assets|sfxpack)\.py|LICENSE|\.github\/ISSUE_TEMPLATE\/bug.md|docs\/(video\/(README|science|space|history|travel|compare|nature|data|process|culture|evidence)\.md|showcase\.png|media\/(demo\.gif|guflix\.svg|hero\.png|(frames|gallery|sampler|workflow)\.webp))|examples\/(demo.json|template.json|dome.svg|dome.png|starter.json|encore.json|showcase.json|templates\/[a-z-]+\.json)|src\/[a-z]+\.(html|js)|scripts\/[a-z]+\.js|licenses\/[\w.-]+\.txt|[\w-]+\.(md|json)|\.gitignore)$/.test(
      f,
    ),
    'Unexpected file ' + f,
  )
  if (animationMedia) {
    const data = run('git', ['show', ':' + f], { maxBuffer: 8000000 })
    assert(data.length > 0 && data.length <= 3_000_000, 'Review showcase file size: ' + f)
    assert(f.endsWith('.mp4') ? data.toString('ascii', 4, 8) === 'ftyp' : data.toString('ascii', 8, 12) === 'WEBP', 'Unexpected showcase encoding: ' + f)
    continue
  }
  const s = run('git', ['show', ':' + f], { maxBuffer: 8000000 }).toString(
    'latin1',
  )
  for (const pattern of forbidden)
    assert(!pattern.test(s), 'Review staged ' + f)
}
console.log(files.length, 'index files passed path and credential checks')
