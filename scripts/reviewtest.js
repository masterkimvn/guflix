import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { appendFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

mkdirSync('local', { recursive: true })
const dir = mkdtempSync('local/review-')
const cli = resolve('scripts/cli.js')
const sample = resolve('docs/skills/narrator-first')
const cues = ['cues', sample + '/brief.json', 'sheet.json']
function run(args, ok = true) {
  const result = spawnSync(process.execPath, [cli, ...args], { cwd: dir, encoding: 'utf8' })
  assert.equal(result.status, ok ? 0 : 1, result.stdout + result.stderr)
  const report = JSON.parse(result.stdout)
  if (!Array.isArray(report)) assert.equal(report.ok, ok)
  return report
}
const sheet = JSON.parse(readFileSync(sample + '/cues.json'))
const save = data => writeFileSync(dir + '/sheet.json', JSON.stringify(data))
function core() {
  run([...cues, '--srt', 'test.srt'])
  assert.match(readFileSync(dir + '/test.srt', 'utf8'), /00:00:03,000 --> 00:00:06,000/)
  run([...cues, '--srt', 'test.srt'], false)
  const [a,b] = sheet.cues
  for (const rows of [[b,a], [a,{...a,start:60}], [{...a,end:91}], [{...a,camera:''}], [{...b,sfx:1}]]) {
    save({fps:30,cues:rows})
    run(cues, false)
  }
  for (const kind of ['sound','model']) {
    const search = ['discover','search','--kind',kind,'--json','--license']
    const items = run([...search,'cc0-1.0'])
    assert(items.length && items.every(x => x.license === 'CC0-1.0'))
    assert.deepEqual(run([...search,'absent']), [])
  }
  execFileSync(process.execPath, [cli,'init','sample'], { cwd: dir })
  const cwd = dir + '/sample'
  const root = cwd + '/docs/skills/'
  const check = () => spawnSync(process.execPath, ['scripts/skillcheck.js'], { cwd }).status
  mkdirSync(root + 'extra')
  const guide = root + 'extra/SKILL.md'
  writeFileSync(guide, readFileSync(root + 'sound-mix/SKILL.md','utf8').replace('name: sound-mix','name: extra'))
  assert.equal(check(), 1)
  appendFileSync(root + 'README.md','\n[Extra](extra/SKILL.md)\n')
  assert.equal(check(), 0)
  rmSync(root + 'sound-mix', { recursive:true })
  assert.equal(check(), 1)
}
function media() {
  const ff = (...args) => execFileSync('ffmpeg',['-v','error','-f','lavfi','-i',...args],{cwd:dir})
  ff('sine=d=6','tone.wav')
  ff('anullsrc=d=6','silent.wav')
  ff('sine=d=2','short.wav')
  ff('sine=d=7','long.wav')
  ff('testsrc2=s=160x90:r=30:d=6','-i','tone.wav','-c:v','mpeg4','-c:a','aac','clip.mp4')
  ff('color=s=160x90:d=1','-i','silent.wav','-shortest','-c:v','mpeg4','-c:a','aac','quiet.mp4')
  run([...cues,'--voice','tone.wav'])
  for (const stem of ['silent.wav','short.wav','long.wav']) run([...cues,'--voice',stem], false)
  const qa = ['qa','clip.mp4']
  run([...qa,'--voice','tone.wav','--frames','180','--aspect','16:9','--duration','6'])
  assert.equal(run([...qa,'--frames','179','--aspect','9:16','--duration','4'],false).errors.length,3)
  assert.equal(run([...qa,'--voice','silent.wav'],false).voice.signal,false)
  run(['qa','quiet.mp4','--require-audio'],false)
  run(['qa','sheet.json'],false)
}
try {
  save(sheet)
  if (process.argv[2] === 'media') media()
  else core()
  console.log('Review checks passed', process.argv[2] || 'core')
} finally {
  rmSync(dir, { recursive:true, force:true })
}
