import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, symlinkSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'

const cli = resolve('scripts/cli.js')
const cwd = mkdtempSync(join(tmpdir(), 'guflix-parallax-'))
const ff = (...args) => execFileSync('ffmpeg', ['-nostdin', '-v', 'error', ...args], { cwd, maxBuffer: 8 * 1024 * 1024 })
const run = (...args) => spawnSync(process.execPath, [cli, 'scene', 'parallax', ...args], { cwd, encoding: 'utf8' })
try {
  for (const [width, height, flags] of [[960, 540, []], [540, 960, ['--portrait']]]) {
    const back = 'back' + width + '.png', front = 'front' + width + '.png'
    ff('-f', 'lavfi', '-i', 'color=blue:s=' + (width + 32) + 'x' + height +
      ',drawbox=x=' + (width / 2) + ':y=0:w=24:h=100:c=yellow:t=fill',
    '-frames:v', '1', '-pix_fmt', 'rgb24', '-threads', '1', back)
    ff('-f', 'lavfi', '-i', 'color=black@0:s=' + width + 'x' + height + ',format=rgba,drawbox=x=' +
      (width / 2) + ':y=160:w=24:h=100:c=red:t=fill:replace=1', '-frames:v', '1', '-threads', '1', front)
    const sources = [back, front].map(f => readFileSync(join(cwd, f)))
    const output = 'motion' + width + '.mp4'
    for (const rev of [false, true]) {
      const target = rev ? 'reverse' + width + '.mp4' : output
      const r = run(back, front, target, '--frames', '30', ...flags, ...(rev ? ['--reverse'] : []))
      assert.equal(r.status, 0, r.stderr)
      assert.deepEqual(JSON.parse(r.stdout), { output: join(cwd, target), width, height, fps: 30, frames: 30, audio: false })
      const rgb = ff('-i', target, '-vf', "select='eq(n,0)+eq(n,29)'", '-fps_mode', 'passthrough', '-pix_fmt', 'rgb24', '-f', 'rawvideo', 'pipe:1')
      assert.equal(rgb.length, width * height * 6)
      const colorShift = (row, predicate) => [0, 1].map(i => {
        const offset = (i * height + row) * width * 3
        assert(rgb[offset + 2] > 180, 'Background should reach the frame edge')
        for (let x = 0; x < width; x++) {
          const k = offset + 3 * x
          if (predicate(rgb[k], rgb[k + 1], rgb[k + 2])) return x
        }
        assert.fail('Missing marker')
      }).reduce((a, b) => b - a)
      assert.equal(colorShift(40, (r, g, b) => r > 180 && g > 180 && b < 60), rev ? 16 : -16)
      assert.equal(colorShift(200, (r, g, b) => r > 180 && g < 60 && b < 60), rev ? 48 : -48)
    }
    assert.equal(run(back, front, output, ...flags).status, 1)
    assert.equal(run(front, back, 'bad.mp4', ...flags).status, 1)
    assert(!existsSync(join(cwd, 'bad.mp4')))
    for (const [i, f] of [back, front].entries()) assert.deepEqual(readFileSync(join(cwd, f)), sources[i])
  }
  symlinkSync('back960.png', join(cwd, 'alias.png'))
  assert.match(run('alias.png', 'front960.png', 'bad.mp4').stderr, /regular PNG/)
  assert.equal(run('back960.png', 'front960.png', 'bad.mp4', '--frames', '1000').status, 1)
  console.log('Parallax CLI: layered PNGs, exact 30 fps, 16/48 px drift, reverse, portrait/landscape, immutable input passed')
} finally {
  rmSync(cwd, { recursive: true, force: true })
}
