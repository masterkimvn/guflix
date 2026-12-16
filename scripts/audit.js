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
  assert(
    /^(scripts\/assets\.py|LICENSE|\.github\/ISSUE_TEMPLATE\/bug.md|docs\/(video\/(README|science|space|history|travel|compare|nature|data|process|culture|evidence)\.md|showcase\.png|media\/(demo\.gif|guflix\.svg|hero\.png|(frames|gallery|sampler|workflow)\.webp))|examples\/(demo.json|template.json|dome.svg|dome.png|starter.json|encore.json|showcase.json|templates\/[a-z-]+\.json)|src\/[a-z]+\.(html|js)|scripts\/[a-z]+\.js|licenses\/[\w.-]+\.txt|[\w-]+\.(md|json)|\.gitignore)$/.test(
      f,
    ),
    'Unexpected file ' + f,
  )
  const s = run('git', ['show', ':' + f], { maxBuffer: 8000000 }).toString(
    'latin1',
  )
  for (const pattern of forbidden)
    assert(!pattern.test(s), 'Review staged ' + f)
}
console.log(files.length, 'index files passed path and credential checks')
