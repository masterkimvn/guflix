import fs from 'node:fs'
import { execFileSync as run } from 'node:child_process'
import assert from 'node:assert/strict'
const file = 'dist/episode.mp4',
  b = JSON.parse(fs.readFileSync('dist/timing.json'))
const p = JSON.parse(
  run('ffprobe', [
    '-v',
    'error',
    '-show_entries',
    'stream=codec_name,width,height,r_frame_rate,duration,nb_frames:format=size',
    '-of',
    'json',
    file,
  ]),
)
const v = p.streams.find((x) => x.codec_name === 'h264'),
  a = p.streams.find((x) => x.codec_name === 'aac')
assert(
  v.width === 1080 &&
    v.height === 1920 &&
    v.r_frame_rate === '30/1' &&
    +v.nb_frames === Math.round(b.duration * 30),
)
assert(Math.abs(+a.duration - b.duration) < 0.05)
const stride = 180 * 320 * 3
const frames = run(
  'ffmpeg',
  [
    '-v',
    'error',
    '-i',
    file,
    '-vf',
    'scale=180:320',
    '-pix_fmt',
    'rgb24',
    '-f',
    'rawvideo',
    '-',
  ],
  { maxBuffer: stride * (+v.nb_frames + 1) },
)
const picks = []
for (const s of b.scenes) {
  const f = s.start + Math.floor(s.frames * 0.75)
  picks.push(f)
  let diff = 0
  for (let i = 90 * 540; i < 220 * 540; i += 3)
    diff += Math.abs(frames[s.start * stride + i] - frames[f * stride + i])
  console.log(
    s.layout,
    'frame',
    f,
    'mean red change',
    Number((diff / 23400).toFixed(3)),
  )
}
const select = picks.map((x) => 'eq(n,' + x + ')').join('+')
run('ffmpeg', [
  '-v',
  'error',
  '-y',
  '-i',
  file,
  '-vf',
  "select='" + select + "',scale=216:384,tile=4x" + Math.ceil(picks.length / 4),
  '-frames:v',
  '1',
  'dist/review.png',
])
console.log(p)
