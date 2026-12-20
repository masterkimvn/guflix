import { readFileSync, statSync, writeFileSync } from 'node:fs'
import { parseArgs, TextDecoder } from 'node:util'

const usage = 'guflix captions INPUT.srt [--duration SECONDS] [--max-cps N] [--max-line N] [--vtt NEW_FILE.vtt]'
const limit = 5 * 1024 * 1024
const splitter = new Intl.Segmenter(undefined, { granularity: 'grapheme' })
function length(text) {
  let count = 0
  for (const _ of splitter.segment(text)) count++
  return count
}
const time = String.raw`(\d{2,}):([0-5]\d):([0-5]\d),(\d{3})`
const timing = new RegExp('^' + time + '\\s+-->\\s+' + time + '$')
const ms = ([h, m, s, fraction]) => ((Number(h) * 60 + Number(m)) * 60 + Number(s)) * 1000 + Number(fraction)

function timestamp(value) {
  const sec = Math.floor(value / 1000)
  const pad = n => String(n).padStart(2, '0')
  return pad(Math.floor(sec / 3600)) + ':' + pad(Math.floor(sec / 60) % 60) + ':' +
    pad(sec % 60) + '.' + String(value % 1000).padStart(3, '0')
}

function inspect(source, options) {
  const errors = [], warnings = [], cues = []
  const normalized = source.replace(/\r\n?/g, '\n').trim()
  let priorStart = -1
  for (const [index, block] of (normalized ? normalized.split(/\n(?:[ \t]*\n)+/) : []).entries()) {
    const cue = index + 1
    const [id, times, ...lines] = block.split('\n')
    if (!/^[1-9]\d*$/.test(id.trim())) {
      errors.push({ cue, code: 'invalid-index' })
    } else if (Number(id) !== cue) {
      warnings.push({ cue, code: 'nonsequential-index', actual: id.trim() })
    }
    const match = timing.exec(times?.trim() ?? '')
    if (!match) { errors.push({ cue, code: 'invalid-timing' }); continue }
    const start = ms(match.slice(1, 5)), end = ms(match.slice(5, 9))
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || end <= start) {
      errors.push({ cue, code: 'invalid-range' }); continue
    }

    if (lines.reduce((sum, line) => sum + line.length + 1, 0) > 8192) {
      errors.push({ cue, code: 'cue-text-too-large' }); continue
    }
    if (lines.some((line, i) => i > 0 && /^[1-9]\d*$/.test(lines[i - 1].trim()) && timing.test(line.trim()))) {
      errors.push({ cue, code: 'missing-cue-separator' }); continue
    }
    const plain = lines.map(line => line.replace(/<\/?(?:b|i|u|s)>/gi, '').trim()).filter(Boolean)
    if (!plain.length) errors.push({ cue, code: 'empty-text' })
    if (start < priorStart) errors.push({ cue, code: 'out-of-order' })
    priorStart = start
    if (options.duration !== undefined && end > options.duration) {
      errors.push({ cue, code: 'past-video-end', ms: end - options.duration })
    }
    const maxWidth = plain.reduce((width, line) => Math.max(width, length(line)), 0)
    const cps = length(plain.join(' ').trim()) * 1000 / (end - start)
    if (cps > options.cps) warnings.push({ cue, code: 'fast-reading', cps: Number(cps.toFixed(2)) })
    if (maxWidth > options.line) warnings.push({ cue, code: 'long-line', graphemes: maxWidth })
    if (plain.length > 2) warnings.push({ cue, code: 'too-many-lines', lines: plain.length })
    cues.push({ cue, start, end, lines: plain })
  }
  let latest = null
  for (const row of cues.slice().sort((a, b) => a.start - b.start)) {
    if (latest && row.start < latest.end) {
      errors.push({ cue: row.cue, code: 'overlap', previousCue: latest.cue, ms: Math.min(latest.end, row.end) - row.start })
    }
    if (!latest || row.end > latest.end) latest = row
  }
  if (!normalized) errors.push({ code: 'empty-file' })
  return { errors, warnings, cues }
}

function positive(raw, fallback, name) {
  if (raw === undefined) return fallback
  if (!/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(raw) || !Number.isFinite(Number(raw)) || Number(raw) <= 0) {
    throw Error('Expected a positive number for --' + name)
  }
  return Number(raw)
}

function escapeText(text) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

try {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: { help: { type: 'boolean' }, duration: { type: 'string' }, vtt: { type: 'string' },
      'max-cps': { type: 'string' }, 'max-line': { type: 'string' } }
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
    const stat = statSync(input)
    if (!stat.isFile() || stat.size > limit) throw Error('Expected a local SRT file of at most 5 MiB')
    const bytes = readFileSync(input)
    if (bytes.length > limit) throw Error('Expected a local SRT file of at most 5 MiB')
    const source = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
    if (source.includes('\0')) throw Error('Unexpected null byte in SRT')
    const { errors, warnings, cues } = inspect(source, { duration: durationMs, cps, line })
    const report = { ok: !errors.length, cueCount: cues.length, thresholds: { maxCps: cps, maxLine: line, maxLines: 2 },
      lastEndMs: cues.reduce((end, cue) => Math.max(end, cue.end), 0), errors, warnings }
    if (report.ok && values.vtt !== undefined) {
      const blocks = cues.map(cue => [
        timestamp(cue.start) + ' --> ' + timestamp(cue.end),
        ...cue.lines.map(escapeText)
      ].join('\n'))
      writeFileSync(values.vtt, 'WEBVTT\n\n' + blocks.join('\n\n') + '\n', { flag: 'wx' })
      report.vtt = values.vtt
    }
    console.log(JSON.stringify(report, null, 2))
    if (!report.ok) process.exitCode = 1
  }
} catch (error) {
  console.log(JSON.stringify({ ok: false, errors: [error.message] }))
  process.exitCode = 1
}
