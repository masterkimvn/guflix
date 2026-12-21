import { existsSync, linkSync, mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { dirname, join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { readCaptions, retimeCaption } from './captioninput.js'

const usage = 'guflix captions INPUT.srt [--duration SECONDS] [--max-cps N] [--max-line N] [--vtt NEW_FILE.vtt] [--video INPUT.mp4 --mux NEW_FILE.mp4] [--retime CUE:START_MS:END_MS --srt NEW_FILE.srt]'
function timestamp(value) {
  const sec = Math.floor(value / 1000)
  const pad = n => String(n).padStart(2, '0')
  return pad(Math.floor(sec / 3600)) + ':' + pad(Math.floor(sec / 60) % 60) + ':' +
    pad(sec % 60) + '.' + String(value % 1000).padStart(3, '0')
}

function positive(raw, fallback, name) {
  if (raw === undefined) return fallback
  if (!/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(raw) || !Number.isFinite(Number(raw)) || Number(raw) <= 0) {
    throw Error('Expected a positive number for --' + name)
  }
  return Number(raw)
}

function retimeSpec(raw) {
  const match = /^([1-9]\d*):(0|[1-9]\d*):(0|[1-9]\d*)$/.exec(raw)
  if (!match) throw Error('Expected --retime CUE:START_MS:END_MS with one-based cue position')
  const [cue, start, end] = match.slice(1).map(Number)
  if (![cue, start, end].every(Number.isSafeInteger) || end <= start)
    throw Error('Expected safe integer milliseconds with end after start')
  const time = n => timestamp(n).replace('.', ',')
  return { cue, start, end, timingLine: time(start) + ' --> ' + time(end) }
}

function escapeText(text) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

// Copy video and audio packets; only the subtitle track is encoded.
function muxLocalVideo(input, output, validatedSrt, lastEndMs) {
  if (!/\.mp4$/i.test(output)) throw Error('Choose a new .mp4 output path for muxing')
  if (!/\.mp4$/i.test(input) || !statSync(input).isFile()) throw Error('Expected a local .mp4 video file')
  const destination = resolve(output)
  if (existsSync(destination)) throw Error('Mux output already exists')
  const probe = spawnSync('ffprobe', [
    '-v', 'error', '-protocol_whitelist', 'file', '-f', 'mov', '-select_streams', 'V:0',
    '-show_entries', 'stream=duration,start_time', '-of', 'json', resolve(input)
  ], { encoding: 'utf8' })
  if (probe.error || probe.status !== 0) throw Error('ffprobe could not read the source video')
  const video = JSON.parse(probe.stdout).streams?.[0]
  const streamDuration = Number(video?.duration)
  if (!(streamDuration > 0) || !Number.isFinite(streamDuration) || Number(video?.start_time) !== 0) {
    throw Error('Expected a video track with known duration and a zero start time')
  }
  if (lastEndMs > Math.floor(streamDuration * 1000 + 1e-6)) throw Error('A caption ends after the video track')
  const temp = mkdtempSync(join(dirname(destination), '.guflix-captions-'))
  try {
    const subtitles = join(temp, 'validated.srt')
    const result = join(temp, 'result.mp4')
    writeFileSync(subtitles, validatedSrt)
    const run = spawnSync('ffmpeg', [
      '-hide_banner', '-loglevel', 'error', '-nostdin', '-xerror',
      '-protocol_whitelist', 'file', '-f', 'mov', '-i', resolve(input),
      '-protocol_whitelist', 'file', '-f', 'srt', '-i', subtitles,
      '-map', '0:V:0', '-map', '0:a?', '-map', '1:s:0',
      '-c:v', 'copy', '-c:a', 'copy', '-c:s', 'mov_text', '-movflags', '+faststart', result
    ], { encoding: 'utf8' })
    if (run.error || run.status !== 0) {
      throw Error('FFmpeg could not mux captions without re-encoding: ' +
        (run.error?.message ?? run.stderr.trim().slice(0, 500) ?? ''))
    }
    linkSync(result, destination)
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
}

try {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: { help: { type: 'boolean' }, duration: { type: 'string' }, vtt: { type: 'string' }, video: { type: 'string' }, mux: { type: 'string' },
      retime: { type: 'string' }, srt: { type: 'string' }, 'max-cps': { type: 'string' }, 'max-line': { type: 'string' } }
  })
  if (values.help || positionals[0] === 'help' && positionals.length === 1) {
    console.log(usage)
  } else {
    if (positionals.length !== 1 || !/\.srt$/i.test(positionals[0])) throw Error(usage)
    const input = positionals[0]
    const duration = positive(values.duration, undefined, 'duration')
    const durationMs = duration === undefined ? undefined : Math.round(duration * 1000)
    if (durationMs !== undefined && (!Number.isSafeInteger(durationMs) || durationMs < 1)) throw Error('Invalid video duration in milliseconds')
    const cps = positive(values['max-cps'], 20, 'max-cps')
    const line = positive(values['max-line'], 42, 'max-line')
    if (!Number.isSafeInteger(line)) throw Error('Expected a positive integer for --max-line')
    if (values.vtt !== undefined && !/\.vtt$/i.test(values.vtt)) throw Error('Choose a new .vtt output path')
    if ((values.video === undefined) !== (values.mux === undefined)) throw Error('--video and --mux must be supplied together')
    if (values.mux !== undefined && values.vtt !== undefined) throw Error('Use separate calls for --mux and --vtt')
    if ((values.retime === undefined) !== (values.srt === undefined)) throw Error('--retime and --srt must be supplied together')
    if (values.srt !== undefined && (!/\.srt$/i.test(values.srt) || values.vtt !== undefined || values.mux !== undefined))
      throw Error('Choose a new .srt output path and export VTT or mux in a separate call')
    const options = { duration: durationMs, cps, line }
    const { errors, warnings, cues, edited, change } = values.retime === undefined
      ? readCaptions(input, options)
      : retimeCaption(input, options, retimeSpec(values.retime))
    const report = { ok: !errors.length, cueCount: cues.length, thresholds: { maxCps: cps, maxLine: line, maxLines: 2 },
      lastEndMs: cues.reduce((end, cue) => Math.max(end, cue.end), 0), errors, warnings }
    if (change) report.retime = change
    if (report.ok && edited !== undefined) {
      writeFileSync(values.srt, edited, { flag: 'wx' })
      report.srt = values.srt
    }
    if (report.ok && values.vtt !== undefined) {
      const blocks = cues.map(cue => [
        timestamp(cue.start) + ' --> ' + timestamp(cue.end),
        ...cue.lines.map(escapeText)
      ].join('\n'))
      writeFileSync(values.vtt, 'WEBVTT\n\n' + blocks.join('\n\n') + '\n', { flag: 'wx' })
      report.vtt = values.vtt
    }
    if (report.ok && values.mux !== undefined) {
      const sanitized = cues.map((cue, i) => [
        String(i + 1),
        timestamp(cue.start).replace('.', ',') + ' --> ' + timestamp(cue.end).replace('.', ','),
        ...cue.lines
      ].join('\n')).join('\n\n') + '\n'
      muxLocalVideo(values.video, values.mux, sanitized, report.lastEndMs)
      report.mux = { file: values.mux, video: 'copy', audio: 'copy-if-present', captions: 'mov_text' }
    }
    console.log(JSON.stringify(report, null, 2))
    if (!report.ok) process.exitCode = 1
  }
} catch (error) {
  console.log(JSON.stringify({ ok: false, errors: [error.message] }))
  process.exitCode = 1
}
