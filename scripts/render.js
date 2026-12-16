import { read, media } from './brief.js'
import fs from 'node:fs'

import { resolve, extname } from 'node:path'
import { execFileSync as run } from 'node:child_process'
const [file = 'examples/starter.json', ...history] = process.argv.slice(2)
const b = read(file === '--gallery' ? 'examples/demo.json' : file, history),
  env = process.env
b.neutral ??= true
const work = fs.mkdtempSync('.work-'),
  dir = work + '/scene'
fs.mkdirSync(dir)
fs.mkdirSync('dist', { recursive: true })
const copy = (f, name) => {
  fs.copyFileSync(f, dir + '/' + name)
  return name
}
const frames = b.scenes.reduce((n, s, i) => {
  s.start = n
  if (s.path) {
    s.image = copy(s.path, 'media' + i + extname(s.path))
    delete s.path
  }
  return n + s.frames
}, 0)
b.duration = frames / 30
copy('src/boards.js', 'boards.js')
copy('src/motion.js', 'motion.js')
copy('src/art.js', 'art.js')
fs.writeFileSync(dir + '/brief.js', 'window.brief=' + JSON.stringify(b))
let html = fs
  .readFileSync('src/index.html', 'utf8')
  .replaceAll('DURATION', String(b.duration))
fs.writeFileSync(dir + '/index.html', html)
let audio = ['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=mono']
if (file !== '--gallery' && env.VOICE_PATH) {
  const f = resolve(media(env.VOICE_PATH, ['.wav', '.m4a', '.mp3', '.flac']))
  const length = +run('ffprobe', [
    '-v',
    'error',
    '-show_entries',
    'format=duration',
    '-of',
    'csv=p=0',
    f,
  ])
  if (!(length > 0 && length <= b.duration + 0.01))
    throw Error('Voice does not fit brief')
  audio = ['-i', f]
} else if (b.tones) {
  const wave = Buffer.alloc(frames * 1600 * 2)
  for (const [j, s] of b.scenes.entries())
    if (!s.quiet) {
      for (let n = 0; n < 12000; n++) {
        const t = n / 48000,
          frequency = [392, 493.88, 587.33, 783.99][j % 4]
        wave.writeInt16LE(
          Math.round(
            3300 *
              Math.sin(t * frequency * 2 * Math.PI) *
              Math.min(1, n / 500) *
              Math.exp(-16 * t),
          ),
          2 * (1600 * s.start + n),
        )
      }
    }
  fs.writeFileSync(work + '/tones.raw', wave)
  audio = ['-f', 's16le', '-ar', '48000', '-ac', '1', '-i', work + '/tones.raw']
}
run('ffmpeg', [
  '-v',
  'error',
  ...audio,
  '-af',
  'apad',
  '-t',
  String(b.duration),
  '-ar',
  '48000',
  '-ac',
  '1',
  dir + '/track.wav',
])
const browser =
  env.HYPERFRAMES_BROWSER_PATH ||
  run('which', ['chromium'], { encoding: 'utf8' }).trim()
if (process.argv[2] === '--gallery') {
  try {
    await (
      await import('./seek.js')
    ).seek(dir, browser, (await import('./gallery.js')).gallery)
  } finally {
    fs.rmSync(work, { recursive: true })
  }
  process.exit(0)
}
if (env.CHECK_SEEK === '1') await (await import('./seek.js')).seek(dir, browser)
run(
  'node_modules/.bin/hyperframes',
  [
    'render',
    dir,
    '--workers',
    '2',
    '--fps',
    '30',
    '--no-browser-gpu',
    '--output',
    resolve(work, 'picture.mp4'),
  ],
  { stdio: 'inherit', env: { ...env, HYPERFRAMES_BROWSER_PATH: browser } },
)
run('ffmpeg', [
  '-v',
  'error',
  '-y',
  '-i',
  work + '/picture.mp4',
  '-i',
  dir + '/track.wav',
  '-map',
  '0:v',
  '-map',
  '1:a',
  '-c:v',
  'copy',
  '-c:a',
  'aac',
  '-b:a',
  '144k',
  '-movflags',
  '+faststart',
  'dist/episode.mp4',
])
fs.writeFileSync('dist/timing.json', JSON.stringify(b, null, 2))
fs.rmSync(work, { recursive: true })
