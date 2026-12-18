import assert from 'node:assert/strict'
import { readFileSync, statSync, writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { parseArgs } from 'node:util'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const cwd = process.cwd()
const local = path => resolve(cwd, path)
const root = fileURLToPath(new URL('../', import.meta.url))
const [command, ...args] = process.argv.slice(2)
const string = { type: 'string' }
const options = command === 'cues'
  ? { voice: string, srt: string }
  : { aspect: string, duration: string, frames: string, voice: string, 'require-audio': { type: 'boolean' } }

function run(tool, args) {
  const result = spawnSync(tool, args, { encoding: 'utf8', timeout: 300000 })
  if (result.error) throw result.error
  if (result.status !== 0) throw Error(tool + ' failed: ' + result.stderr.slice(-500))
  return result
}

function probe(path) {
  assert(statSync(path).isFile(), 'Expected a regular local file')
  return JSON.parse(run('ffprobe', [
    '-v', 'error', '-protocol_whitelist', 'file', '-show_entries',
    'stream=codec_type,codec_name,width,height,duration,avg_frame_rate,sample_aspect_ratio:stream_side_data=rotation:format=duration',
    '-of', 'json', path,
  ]).stdout)
}

function decode(path, video, audio) {
  const { stdout, stderr } = run('ffmpeg', [
    '-hide_banner', '-nostats', '-loglevel', 'info', '-xerror', '-progress', 'pipe:1',
    '-protocol_whitelist', 'file', '-i', path,
    ...(video ? ['-map', '0:v:0', '-fps_mode', 'passthrough'] : []),
    ...(audio ? ['-map', '0:a:0', '-af', 'volumedetect'] : []),
    '-f', 'null', '-',
  ])
  assert(stdout.includes('progress=end'), 'Incomplete decode')
  const frames = Number([...stdout.matchAll(/^frame=(\d+)/gm)].at(-1)?.[1])
  if (video) assert(frames > 0, 'No decoded video frames')
  const peakDB = Number(stderr.match(/max_volume:\s*(-?[\d.]+) dB/)?.[1])
  if (audio) assert(Number.isFinite(peakDB), 'No decoded audio samples')
  return {
    ...(video && { frames }),
    ...(audio && { peakDB, signal: peakDB > -60 }),
  }
}

function voiceReport(file, timeline, tolerance) {
  const path = local(file)
  const info = probe(path)
  const audio = info.streams.find(s => s.codec_type === 'audio')
  assert(audio && !info.streams.some(s => s.codec_type === 'video'), 'Supply an audio-only voice stem')
  const seconds = Number(audio.duration ?? info.format.duration)
  assert(seconds > 0 && seconds <= timeline + tolerance, 'Voice must fit the timeline')
  return { seconds, ...decode(path, false, true) }
}

function timestamp(frame) {
  const ms = Math.round(frame * 1000 / 30)
  const pad = (n, digits = 2) => String(n).padStart(digits, '0')
  return [Math.floor(ms / 3600000), Math.floor(ms / 60000) % 60, Math.floor(ms / 1000) % 60]
    .map(n => pad(n)).join(':') + ',' + pad(ms % 1000, 3)
}

async function cues([briefPath, sheetPath], opts) {
  // The existing brief validator loads the catalog relative to the project.
  process.chdir(root)
  const { read } = await import('./brief.js')
  const { scenes } = read(local(briefPath))
  const { fps, cues } = JSON.parse(readFileSync(local(sheetPath), 'utf8'))
  assert(fps === 30 && Array.isArray(cues) && cues.length, 'Expected 30 fps and nonempty cues')
  let total = 0
  const bounds = new Map()
  for (const scene of scenes) {
    bounds.set(scene.layout, [total, total + scene.frames])
    total += scene.frames
  }
  let previous = 0
  const subtitles = cues.map((cue, i) => {
    const { start, end, layout } = cue
    const id = 'Cue ' + (i + 1)
    assert(Number.isInteger(start) && Number.isInteger(end) && start < end, id + ' invalid frames')
    assert(start >= previous, id + ' overlaps or is out of order')
    const range = bounds.get(layout)
    assert(range && start >= range[0] && end <= range[1], id + ' outside scene ' + layout)
    for (const key of ['line', 'picture', 'camera', 'asset', 'sound', 'sfx']) {
      if (['sound', 'sfx'].includes(key) && !(key in cue)) continue
      const value = cue[key]
      assert(typeof value === 'string' && value.trim() && !/[\r\n<>]/.test(value), id + ' invalid ' + key)
    }
    previous = end
    return [i + 1, timestamp(start) + ' --> ' + timestamp(end), cue.line.trim(), ''].join('\n')
  })
  const result = { fps, frames: total, seconds: total / fps, cues }
  if (opts.voice) {
    result.voice = voiceReport(opts.voice, result.seconds, 0.01)
    assert(result.voice.signal, 'Voice is silent or below threshold')
    assert(result.voice.seconds > cues.at(-1).start / fps, 'Voice ends before last cue starts')
  }
  if (opts.srt) writeFileSync(local(opts.srt), subtitles.join('\n'), { flag: 'wx' })
  return result
}

function qa([input], opts) {
  const path = local(input)
  const { streams, format } = probe(path)
  const video = streams.find(s => s.codec_type === 'video')
  assert(video, 'No video stream')
  const audio = streams.some(s => s.codec_type === 'audio')
  const seconds = Number(video.duration ?? format.duration)
  assert(seconds > 0, 'No video duration')
  const [num, den] = video.avg_frame_rate.split('/').map(Number)
  const fps = num / den
  assert(Number.isFinite(fps) && fps > 0, 'Invalid average frame rate')
  const [w, h] = (video.sample_aspect_ratio || '1:1').split(':').map(Number)
  const rotate = video.side_data_list?.some(x => Math.abs(x.rotation) % 180 === 90)
  const ratio = (video.width / video.height) * (w / h || 1)
  const aspect = rotate ? 1 / ratio : ratio
  const result = { seconds, fps, aspect, audio, ...decode(path, true, audio), errors: [] }
  if ('aspect' in opts) {
    assert(/^[1-9]\d*:[1-9]\d*$/.test(opts.aspect), 'Expected aspect W:H')
    const [x, y] = opts.aspect.split(':').map(Number)
    assert(Number.isFinite(x / y) && x / y > 0, 'Invalid aspect')
    if (Math.abs(aspect / (x / y) - 1) > 0.001) result.errors.push('aspect mismatch')
  }
  if ('duration' in opts) {
    const expected = Number(opts.duration)
    assert(Number.isFinite(expected) && expected > 0, 'Expected positive duration')
    if (Math.abs(seconds - expected) > 1 / fps + 1e-6) result.errors.push('duration mismatch')
  }
  if ('frames' in opts) {
    const count = Number(opts.frames)
    assert(Number.isSafeInteger(count) && count > 0, 'Expected positive integer frames')
    if (count !== result.frames) result.errors.push('frame count mismatch')
  }
  if (opts.voice || opts['require-audio']) {
    if (!audio || !result.signal) result.errors.push('missing or silent program audio')
  }
  if (opts.voice) {
    result.voice = voiceReport(opts.voice, seconds, 1 / fps)
    if (!result.voice.signal) result.errors.push('silent voice stem')
  }
  return result
}

try {
  const { positionals, values } = parseArgs({ args, options, allowPositionals: true })
  const timing = command === 'cues'
  assert(timing || command === 'qa', 'Expected cues or qa')
  assert(positionals.length === (timing ? 2 : 1), timing ? 'Expected BRIEF CUES' : 'Expected VIDEO')
  for (const value of Object.values(values)) assert(value, 'Empty option')
  const report = timing ? await cues(positionals, values) : qa(positionals, values)
  const ok = !report.errors?.length
  console.log(JSON.stringify({ ok, ...report }, null, 2))
  if (!ok) process.exitCode = 1
} catch (error) {
  console.log(JSON.stringify({ ok: false, errors: [error.message] }))
  process.exitCode = 1
}
