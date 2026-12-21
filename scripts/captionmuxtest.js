import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const temp = mkdtempSync(join(tmpdir(), 'guflix-caption-mux-test-'))
const cli = fileURLToPath(new URL('./cli.js', import.meta.url))

function run(executable, args, status = 0) {
  const result = spawnSync(executable, args, { cwd: temp, encoding: 'utf8' })
  assert.ifError(result.error)
  assert.equal(result.status, status, result.stderr || result.stdout)
  return result.stdout
}
const ff = args => run('ffmpeg', ['-v', 'error', '-nostdin', ...args])
const captions = (args, status) => JSON.parse(run(process.execPath, [cli, 'captions', ...args], status))
const original = '1\n00:00:00,200 --> 00:00:00,800\nFirst line\n\n2\n00:00:00,810 --> 00:00:01,100\nSecond line\n'
try {
  writeFileSync(join(temp, 'valid.srt'), original)
  ff(['-f','lavfi','-i','color=c=blue:s=160x90:r=30:d=1.2',
    '-f','lavfi','-i','sine=f=440:d=1.2','-f','lavfi','-i','sine=f=700:d=1.2',
    '-map','0:v','-map','1:a','-map','2:a','-c:v','mpeg4','-c:a','aac','input.mp4'])
  const inputBytes = readFileSync(join(temp, 'input.mp4'))
  const mux = (input, output, source = 'valid.srt', status) =>
    captions([source, '--video', input, '--mux', output], status)
  assert.equal(mux('input.mp4', 'captioned.mp4').mux.captions, 'mov_text')
  const hash = f => ff(['-i', f, '-map','0:v','-map','0:a','-c','copy','-f','streamhash','-'])
  assert.equal(hash('captioned.mp4'), hash('input.mp4'))
  assert.equal(ff(['-i','captioned.mp4','-map','0:s:0','-f','srt','-']).trim(), original.trim())
  const outputBytes = readFileSync(join(temp, 'captioned.mp4'))
  assert.equal(mux('input.mp4', 'captioned.mp4', 'valid.srt', 1).ok, false)
  assert.deepEqual(readFileSync(join(temp, 'captioned.mp4')), outputBytes)
  assert.deepEqual(readFileSync(join(temp, 'input.mp4')), inputBytes)
  assert.equal(readFileSync(join(temp, 'valid.srt'), 'utf8'), original)

  ff(['-i','input.mp4','-map','0:v','-c','copy','silent.mp4'])
  assert.equal(mux('silent.mp4', 'silent-captioned.mp4').ok, true)
  assert.equal(run('ffprobe', ['-v','error','-select_streams','a','-show_entries','stream=index',
    '-of','csv=p=0','silent-captioned.mp4']).trim(), '')

  writeFileSync(join(temp, 'bad.srt'), original.replace('\n\n2', '\n2'))
  assert.equal(mux('input.mp4', 'bad.mp4', 'bad.srt', 1).errors[0].code, 'missing-cue-separator')
  assert.equal(existsSync(join(temp, 'bad.mp4')), false)
  writeFileSync(join(temp, 'late.srt'), original.replace('00:00:01,100','00:00:01,500'))
  assert.match(mux('input.mp4', 'late.mp4', 'late.srt', 1).errors[0], /ends after the video/)
  assert.equal(existsSync(join(temp, 'late.mp4')), false)
  console.log('Caption mux: video and both AAC streams match; subtitle timing, silent clip and failure cases pass.')
} finally {
  rmSync(temp, { recursive: true, force: true })
}
