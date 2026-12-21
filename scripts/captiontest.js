import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const cli = fileURLToPath(new URL('./cli.js', import.meta.url))
const dir = mkdtempSync(join(tmpdir(), 'guflix-caption-'))
const run = (...args) => spawnSync(process.execPath, [cli, 'captions', ...args], { cwd: dir, encoding: 'utf8' })
const inspect = (...args) => {
  const process = run(...args)
  return [process.status, JSON.parse(process.stdout)]
}

const cue = (id, start, end, text) => id + '\n00:00:' + start + ' --> 00:00:' + end + '\n' + text
try {
  const valid = [cue(1, '00,000', '01,200', '<i>Cha\u0300o</i> & 3 < 4\n<i> </i>'), cue(2, '01,200', '02,500', '👨‍👩‍👧‍👦 Hi')].join('\n\n')
  const source = '\ufeff' + valid.replaceAll('\n', '\r\n')
  writeFileSync(join(dir, 'in.srt'), source)
  let [status, report] = inspect('in.srt', '--duration', '2.5', '--max-line', '13', '--vtt', 'out.vtt')
  assert.equal(status, 0)
  assert.equal(report.cueCount, 2)
  assert.equal(report.lastEndMs, 2500)
  assert.deepEqual(report.warnings, [])
  assert.equal(readFileSync(join(dir, 'in.srt'), 'utf8'), source)
  assert.equal(readFileSync(join(dir, 'out.vtt'), 'utf8'),
    'WEBVTT\n\n00:00:00.000 --> 00:00:01.200\nCha\u0300o &amp; 3 &lt; 4\n\n00:00:01.200 --> 00:00:02.500\n👨‍👩‍👧‍👦 Hi\n')
  assert.equal(inspect('in.srt', '--vtt', 'out.vtt')[0], 1)

  ;[status, report] = inspect('in.srt', '--max-line', '3', '--max-cps', '2')
  assert.equal(status, 0)
  assert.equal(report.warnings.find(x => x.code === 'long-line' && x.cue === 2).graphemes, 4)
  assert(report.warnings.some(x => x.code === 'fast-reading'))
  ;[status, report] = inspect('in.srt', '--duration', '2.499', '--vtt', 'blocked.vtt')
  assert.equal(status, 1)
  assert.deepEqual(report.errors, [{ cue: 2, code: 'past-video-end', ms: 1 }])
  assert(!existsSync(join(dir, 'blocked.vtt')))

  const first = cue(1, '00,000', '02,000', 'First speaker.')
  const second = cue(2, '03,000', '09,000', 'Lunch is 12:00 --> 12:30.')
  const missingSeparator = first + '\n' + second
  writeFileSync(join(dir, 'joined.srt'), missingSeparator)
  ;[status, report] = inspect('joined.srt', '--duration', '10', '--vtt', 'joined.vtt')
  assert.equal(status, 1)
  assert.deepEqual(report.errors, [{ cue: 1, code: 'missing-cue-separator' }])
  assert(!existsSync(join(dir, 'joined.vtt')))
  assert.equal(readFileSync(join(dir, 'joined.srt'), 'utf8'), missingSeparator)
  writeFileSync(join(dir, 'separated.srt'), first + '\n\n' + second)
  ;[status, report] = inspect('separated.srt', '--duration', '10', '--vtt', 'separated.vtt')
  assert.equal(status, 0)
  assert.equal(report.cueCount, 2)
  assert.equal(report.lastEndMs, 9000)
  assert.match(readFileSync(join(dir, 'separated.vtt'), 'utf8'), /00:00:03\.000 --> 00:00:09\.000\nLunch is 12:00 --&gt; 12:30\./)

  const repair = cue(1, '00,000', '02,000', '<i>Chào</i>') + '\n\n' +
    cue(7, '01,500', '03,000', '👨‍👩‍👧‍👦 Hi & bye') + '\n'
  writeFileSync(join(dir, 'repair.srt'), repair)
  ;[status, report] = inspect('repair.srt', '--duration', '3', '--retime', '2:2000:3000', '--srt', 'fixed.srt')
  assert.equal(status, 0)
  assert.deepEqual(report.retime, { cue: 2, previous: { start: 1500, end: 3000 }, start: 2000, end: 3000 })
  assert.equal(readFileSync(join(dir, 'fixed.srt'), 'utf8'), repair.replace('01,500', '02,000'))
  assert.equal(readFileSync(join(dir, 'repair.srt'), 'utf8'), repair)
  assert.equal(inspect('fixed.srt', '--vtt', 'fixed.vtt')[0], 0)
  assert.match(readFileSync(join(dir, 'fixed.vtt'), 'utf8'), /00:00:02\.000 --> 00:00:03\.000/)
  for (const change of ['2:1999:3000', '2:2000:3001', '2:3000:2000', '3:0:10', '0:10:20', '2:1.5:9']) {
    assert.equal(inspect('repair.srt', '--duration', '3', '--retime', change, '--srt', 'no.srt')[0], 1)
    assert(!existsSync(join(dir, 'no.srt')))
  }
  assert.equal(inspect('repair.srt', '--retime', '2:2100:3000', '--srt', 'fixed.srt')[0], 1)
  assert.equal(readFileSync(join(dir, 'fixed.srt'), 'utf8'), repair.replace('01,500', '02,000'))
  assert.equal(inspect('repair.srt', '--retime', '2:2000:3000', '--srt', 'repair.srt')[0], 1)
  assert.equal(inspect('repair.srt', '--retime', '2:2000:3000')[0], 1)

  const invalid = [
    cue(1, '01,000', '04,000', 'A'),
    cue(2, '02,000', '02,500', 'B\nC\nD'),
    cue(3, '03,000', '05,000', 'E'),
    cue(5, '00,000', '00,500', '<i></i>'),
    cue(6, '05,000', '05,000', 'Reversed'),
    '7\nno timestamp\nStill here'
  ].join('\n\n')
  writeFileSync(join(dir, 'broken.srt'), invalid)
  ;[status, report] = inspect('broken.srt')
  assert.equal(status, 1)
  assert.deepEqual(report.errors.filter(x => x.code === 'overlap').map(x => [x.cue, x.previousCue, x.ms]), [[2, 1, 500], [3, 1, 1000]])
  for (const code of ['invalid-timing', 'invalid-range', 'empty-text', 'out-of-order']) assert(report.errors.some(x => x.code === code))
  for (const code of ['too-many-lines', 'nonsequential-index']) assert(report.warnings.some(x => x.code === code))
  for (const bytes of [Buffer.alloc(0), Buffer.from([0xff]), Buffer.alloc(5 * 1024 * 1024 + 1)]) {
    writeFileSync(join(dir, 'unsupported.srt'), bytes)
    assert.equal(inspect('unsupported.srt')[0], 1)
  }
  assert.equal(inspect('in.srt', '--max-line', '4.5')[0], 1)
  assert.match(run('--help').stdout, /guflix captions INPUT\.srt/)
  console.log('Caption CLI: UTF-8, Unicode, timing, overlap, warnings and safe WebVTT export passed')
} finally {
  rmSync(dir, { recursive: true, force: true })
}
