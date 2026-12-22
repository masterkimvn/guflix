// Called with the freshly installed bin and a disposable consumer directory.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

export function packHandoff(cli, consumer) {
  for (const [w, h] of [[960, 540], [540, 960]]) {
    const cwd = join(consumer, 'handoff-' + w)
    mkdirSync(cwd)
    const path = file => join(cwd, file)
    const ff = (...args) => execFileSync('ffmpeg', ['-nostdin', '-v', 'error', '-n', ...args],
      { cwd, timeout: 45000, maxBuffer: 4 * 1024 * 1024 })
    const color = (expression, pixelFormat, destination) => ff('-f', 'lavfi', '-i', expression,
      '-frames:v', '1', '-pix_fmt', pixelFormat, '-threads', '1', destination)
    color('color=blue:s=' + (w + 32) + 'x' + h, 'rgb24', 'back.png')
    color('color=black@0:s=' + w + 'x' + h + ',format=rgba', 'rgba', 'front.png')
    const still = readFileSync(path('back.png'))
    assert.equal(JSON.parse(cli('scene', 'parallax', path('back.png'), path('front.png'), path('plate.mp4'),
      '--frames', '60', ...(w < h ? ['--portrait'] : []))).frames, 60)
    ff('-i', 'plate.mp4', '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=48000:duration=2',
      '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', 'with-audio.mp4')
    const source = readFileSync(path('with-audio.mp4'))
    const text = '1\n00:00:00,250 --> 00:00:01,750\nReviewed test cue\n'
    writeFileSync(path('take.srt'), text, { flag: 'wx' })
    cli('captions', path('take.srt'), '--video', path('with-audio.mp4'), '--mux', path('captioned.mp4'))
    const video = file => ff('-i', file, '-map', '0:v', '-c:v', 'copy', '-f', 'h264', 'pipe:1')
    assert.deepEqual(video('captioned.mp4'), video('with-audio.mp4'))
    const frames = Array.from({ length: 10 }, (_, i) => 'frame-' + String(i).padStart(4, '0') + '.png')
    for (const frame of frames) color('color=black@0:s=' + w + 'x' + h +
      ',format=rgba,drawbox=x=80:y=150:w=28:h=26:color=orange@0.6:t=fill:replace=1', 'rgba', frame)
    writeFileSync(path('layer.json'), JSON.stringify({ width: w, height: h, fps: 30, frames }), { flag: 'wx' })
    const report = JSON.parse(cli('scene', 'overlay-frames', path('captioned.mp4'), path('layer.json'),
      path('final.mp4'), '--start-frame', '12'))
    assert.deepEqual([report.width, report.height, report.fps, report.videoFrames, report.startFrame, report.endFrameExclusive],
      [w, h, 30, 60, 12, 22])
    const audio = file => ff('-i', file, '-map', '0:a', '-c:a', 'copy', '-f', 'adts', 'pipe:1')
    assert.deepEqual(audio('captioned.mp4'), audio('with-audio.mp4'))
    assert.deepEqual(audio('final.mp4'), audio('with-audio.mp4'))
    const subs = file => ff('-i', file, '-map', '0:s', '-f', 'srt', 'pipe:1').toString().trim()
    assert.equal(subs('captioned.mp4'), text.trim())
    assert.equal(subs('final.mp4'), text.trim())
    const strip = ff('-i', 'final.mp4', '-vf', 'crop=iw:2:0:160', '-threads', '1', '-pix_fmt', 'rgb24', '-f', 'rawvideo', 'pipe:1')
    assert.equal(strip.length, 60 * w * 2 * 3)
    for (let i = 0; i < 60; i++) assert.equal(strip[(i * 2 * w + 94) * 3] > 100, i >= 12 && i < 22)
    assert.deepEqual(readFileSync(path('back.png')), still)
    assert.deepEqual(readFileSync(path('with-audio.mp4')), source)
  }
  console.log('Installed parallax, caption mux and overlay preserved AAC and cue timing in both formats')
}
