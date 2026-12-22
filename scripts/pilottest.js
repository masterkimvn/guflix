// End-to-end 15-second media acceptance fixture with original visual inputs.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'

assert.equal(process.argv.length, 3, 'Pass the output folder from examples/blender/cup.py --frames')
const shot = resolve(process.argv[2])
const trace = JSON.parse(readFileSync(join(shot, 'contact.json'), 'utf8'))
assert(trace.fps === 30 && trace.engine === 'Blender rigid body (Bullet)')
const hit = trace.guflix_contact_frame
assert(Number.isInteger(hit) && hit >= 14 && hit <= 29)
const root = mkdtempSync(join(tmpdir(), 'guflix-pilot-'))
const cliPath = resolve('scripts/cli.js')
const url = 'https://github.com/masterkimvn/guflix'
const rights = { creator: 'GUFLIX original fixture', source: url, date: '2026-12-22', license: 'Original', verified: true }
try {
  for (const [w, h] of [[960, 540], [540, 960]]) {
    const cwd = join(root, String(w))
    mkdirSync(cwd)
    const run = (bin, args) => execFileSync(bin, args, { cwd, timeout: 180000, maxBuffer: 4 * 1024 * 1024 })
    const ff = (...args) => run('ffmpeg', ['-v', 'error', '-nostdin', '-n', ...args])
    const cli = (...args) => run(process.execPath, [cliPath, ...args]).toString()
    const write = (name, value) => writeFileSync(join(cwd, name), value, { flag: 'wx' })
    const save = (name, value) => write(name, JSON.stringify(value))
    const read = name => readFileSync(join(cwd, name))
    const png = (expr, format, path) => ff('-f', 'lavfi', '-i', expr, '-frames:v', '1',
      '-pix_fmt', format, '-threads', '1', path)
    const portrait = w < h ? ['--portrait'] : []
    png('color=blue:s=' + (w + 32) + 'x' + h, 'rgb24', 'bg.png')
    png('color=black@0:s=' + w + 'x' + h + ',format=rgba,drawbox=x=80:y=150:w=28:h=26:color=orange:t=fill:replace=1',
      'rgba', 'fg.png')
    cli('scene', 'parallax', 'bg.png', 'fg.png', 'intro-silent.mp4', '--frames', '150', ...portrait)
    ff('-i', 'intro-silent.mp4', '-f', 'lavfi', '-i', 'sine=f=223:r=48000:d=5',
      '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', 'intro.mp4')
    for (let i = 1; i <= 42; i++) {
      const name = 'frame-' + String(i).padStart(4, '0') + '.png'
      write(name, readFileSync(join(shot, name)))
    }
    ff('-framerate', '30', '-start_number', '1', '-i', 'frame-%04d.png',
      '-vf', "tpad=stop_mode=clone:stop=258", '-frames:v', '300', '-c:v', 'libx264',
      '-threads', '2', '-pix_fmt', 'yuv420p', 'cup.mp4')
    for (const [file, line] of [['intro.wav', 'Ready'], ['contact.wav', 'Listen']]) {
      ff('-f', 'lavfi', '-i', 'flite=text=' + line + ':voice=slt', '-ar', '48000', '-ac', '1', file)
    }
    ff('-f', 'lavfi', '-i', 'aevalsrc=0.3*eq(n\\,0):s=48000:d=0.1', 'click.wav')
    save('sources.json', [{ id: 'test', url, file: 'source.txt' }])
    write('source.txt', 'Synthetic media demonstration; original two-layer art and Blender cup footage.')
    save('voices.json', { host: { engine: 'flite', model: 'fixture', preset: 'slt', provenance: 'local synthetic fixture', approved: true } })
    const scene = (id, start, end, line, file, sounds, sourceAudio) => ({
      id, start, end, offset: 6, line, character: 'host', claim: 'Original visual fixture', refs: ['test'],
      action: 'Review shot timing', camera: 'Static test framing', query: 'Original art', illustration: 'Original art',
      visual: { kind: 'animation', file, fit: 'contain', x: 0.5, y: 0.5, in: 0, rights, ...(sourceAudio && { sourceAudio }) }, sounds,
    })
    save('draft.json', { title: '15-second media pilot', scenes: [
      scene('intro', 0, 150, 'Ready', 'intro.mp4', [], { track: 0, db: -15, rights }),
      scene('contact', 150, 450, 'Listen', 'cup.mp4', [{ bus: 'foley', file: 'click.wav', rights, at: hit, db: -3 }]),
    ] })
    cli('scene', 'compile', '.')
    cli('scene', 'bind', '.', '--approved')
    save('words.json', { version: 1, sampleRate: 48000, scene: 'contact', line: 'Listen',
      audioSha256: createHash('sha256').update(read('contact.wav')).digest('hex'),
      words: [{ text: 'Listen', startSample: 800, endSample: 6000 }] })
    const timing = JSON.parse(cli('scene', 'word-timing', '.', 'words.json'))
    assert.equal(timing.words[0].timelineStartSample, 156 * 1600 + 800)
    assert.equal(timing.speechContent, 'unchecked')
    const film = JSON.parse(cli('scene', 'render', '.', ...portrait))
    assert.equal(film.frames, 450)
    const dir = dirname(film.film), srt = join(dir, 'film.srt')
    const edit=JSON.parse(cli('scene','export-timeline',dir))
    assert.equal(edit.frames,450)
    assert.equal(edit.clips,2)
    const [picture,finalMix]=JSON.parse(readFileSync(edit.output,'utf8')).tracks.children
    assert.deepEqual(picture.children.map(c=>c.source_range.duration.value),[150,300])
    assert.equal(finalMix.children.length,1)
    const prior=read(join(dir,'video1.mp4'))
    const reuse=JSON.parse(cli('scene','render','.','--scene','contact','--reuse-picture',dir,...portrait))
    assert.deepEqual(reuse.pictureReuse,['contact'])
    assert.deepEqual(read(join(dirname(reuse.preview),'video0.mp4')),prior)
    assert.deepEqual(read(join(dir,'video1.mp4')),prior)
    if(w>h){
      const different=JSON.parse(cli('scene','render','.','--scene','contact','--portrait','--reuse-picture',dir))
      assert.deepEqual(different.pictureReuse,[])
      writeFileSync(join(cwd,dir,'video1.mp4'),Buffer.concat([prior,Buffer.from([0])]))
      const damaged=JSON.parse(cli('scene','render','.','--scene','contact','--reuse-picture',dir))
      assert.deepEqual(damaged.pictureReuse,[])
      writeFileSync(join(cwd,dir,'video1.mp4'),prior)
    }


    const foley = ff('-i', join(dir, 'foley.wav'), '-f', 'f32le', 'pipe:1')
    const impulses = []
    for (let i = 0; i < foley.length / 4; i++) if (Math.abs(foley.readFloatLE(i * 4)) > 1e-4) impulses.push(i)
    assert.deepEqual(impulses, [(150 + hit) * 1600])
    const room = ff('-i', join(dir, 'environment.wav'), '-f', 'f32le', 'pipe:1')
    assert(room.subarray(2000, 4000).some(byte => byte !== 0))
    assert(room.subarray(150 * 1600 * 4).every(byte => byte === 0))
    cli('captions', srt, '--video', film.film, '--mux', 'captioned.mp4')
    const frames = ['frame-0000.png', 'frame-0001.png']
    mkdirSync(join(cwd, 'overlay'))
    for (const frame of frames) write(join('overlay', frame), read('fg.png'))
    save('overlay/layer.json', { width: w, height: h, fps: 30, frames })
    const report = JSON.parse(cli('scene', 'overlay-frames', 'captioned.mp4', 'overlay/layer.json',
      'finished.mp4', '--start-frame', String(150 + hit)))
    assert.deepEqual([report.width, report.height, report.videoFrames, report.startFrame, report.endFrameExclusive],
      [w, h, 450, 150 + hit, 152 + hit])
    const audio = file => ff('-i', file, '-map', '0:a', '-c:a', 'copy', '-f', 'adts', 'pipe:1')
    assert.deepEqual(audio('finished.mp4'), audio(film.film))
    const text = ff('-i', 'finished.mp4', '-map', '0:s', '-f', 'srt', 'pipe:1').toString().trim()
    assert.equal(text, read(srt).toString().trim())
    console.log(w + 'x' + h + ': 450 frames, source audio limited to intro, exact Foley hit, reviewed cue clock and copied final AAC')
  }
} finally { rmSync(root, { recursive: true, force: true }) }
