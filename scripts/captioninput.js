import { readFileSync, statSync } from 'node:fs'
import { TextDecoder } from 'node:util'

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

const blocksOf = normalized => normalized ? normalized.split(/\n(?:[ \t]*\n)+/) : []

function inspect(source, options) {
  const errors = [], warnings = [], cues = []
  const normalized = source.replace(/\r\n?/g, '\n').trim()
  let priorStart = -1
  for (const [index, block] of blocksOf(normalized).entries()) {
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

function loadCaptions(input) {
  if (!/\.srt$/i.test(input)) throw Error('Expected a local .srt file')
  const stat = statSync(input)
  if (!stat.isFile() || stat.size > limit) throw Error('Expected a local SRT file of at most 5 MiB')
  const bytes = readFileSync(input)
  if (bytes.length > limit) throw Error('Expected a local SRT file of at most 5 MiB')
  const source = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  if (source.includes('\0')) throw Error('Unexpected null byte in SRT')
  return source
}

export function readCaptions(input, options) {
  return inspect(loadCaptions(input), options)
}

export function retimeCaption(input, options, { cue, start, end, timingLine }) {
  const source = loadCaptions(input)
  // Preserve numbering, text and inline markup. Normalize CRLF and separators.
  const blocks = blocksOf(source.replace(/\r\n?/g, '\n').trimEnd())
  if (cue > blocks.length) throw Error('Cue position is not present in the SRT')
  const lines = blocks[cue - 1].split('\n')
  const match = timing.exec(lines[1]?.trim() ?? '')
  if (!match) throw Error('The selected cue must have a recognizable SRT timing line')
  const previous = { start: ms(match.slice(1, 5)), end: ms(match.slice(5, 9)) }
  if (!Number.isSafeInteger(previous.start) || !Number.isSafeInteger(previous.end)) throw Error('Invalid original timestamp')
  lines[1] = timingLine
  blocks[cue - 1] = lines.join('\n')
  const edited = blocks.join('\n\n') + '\n'
  if (Buffer.byteLength(edited) > limit) throw Error('Edited SRT exceeds 5 MiB')
  return { ...inspect(edited, options), edited, change: { cue, previous, start, end } }
}
