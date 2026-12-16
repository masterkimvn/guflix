import {
  designs,
  boardMotion,
  keys,
  json,
  loadTemplate,
  safeFile,
} from './templates.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { resolve, extname, dirname } from 'node:path'
export const catalog = JSON.parse(fs.readFileSync('catalog.json'))
const layoutKeys = new WeakMap()
const norm = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
const label = (s, max = 36) =>
  assert(
    typeof s === 'string' &&
      s.trim() &&
      s.length <= max &&
      !/[<>\x00-\x1f]/.test(s),
    'Missing or unsafe text: ' + String(s).slice(0, 32),
  )
export function media(path, extensions) {
  assert(
    extensions.includes(extname(path).toLowerCase()) &&
      fs.statSync(path).isFile(),
    'Unsupported media',
  )
  return path
}
export function validate(b, old = [], dir = 'examples') {
  keys(b, ['title', 'date', 'demo', 'neutral', 'tones', 'scenes'], 'Brief')
  for (const k of ['demo', 'neutral', 'tones'])
    if (k in b) assert(typeof b[k] === 'boolean', k + ' must be boolean')
  assert(
    Array.isArray(b.scenes) && b.scenes.length >= 2 && b.scenes.length <= 40,
  )
  assert(b.neutral !== false, 'Only neutral output supported')
  label(b.title, 48)
  label(b.date, 24)
  assert(
    b.scenes.reduce((t, s) => t + Number(s?.frames), 0) <= 5400,
    'Keep episodes under 180 seconds',
  )
  const used = new Set(),
    questions = new Set(),
    stories = new Set()
  for (const s of b.scenes) {
    assert(typeof s?.layout === 'string', 'Scene needs a layout')
    const custom = s.layout.startsWith('custom:')
    const m = custom
      ? loadTemplate(dir, s.layout.slice(7))
      : s.layout.startsWith('board:')
        ? boardMotion(s.layout.slice(6))
        : null
    const board = m?.preset === 'board' ? designs.get(m.design) : null
    if (m?.preset === 'board') assert(board, 'Unknown board design')
    const kind = m?.preset ?? s.layout
    assert(norm(s.layout), 'Invalid layout')
    const slots = {
      lens: ['image', 'credit', 'context', 'rights'],
      photo: ['image', 'credit', 'context', 'rights'],
      dial: ['unit', 'value'],
      counter: ['unit', 'value'],
      grid: ['value'],
      split: ['value'],
    }
    if (board)
      slots.board =
        board.group === 'data'
          ? ['value']
          : board.group === 'photo'
            ? [...slots.photo, 'left', 'right']
            : ['left', 'right']
    const pair = [
      'map',
      'timeline',
      'compare',
      'match',
      'verdict',
      'relay',
    ].includes(kind)
    keys(
      s,
      [
        'layout',
        'question',
        'answer',
        'source',
        'url',
        'frames',
        'caption',
        'quiet',
        ...(pair ? ['left', 'right'] : (slots[kind] ?? [])),
      ],
      s.layout,
    )
    if ('quiet' in s)
      assert(typeof s.quiet === 'boolean', 'quiet must be boolean')
    assert(
      board ||
        custom ||
        catalog.some((x) => x.id === s.layout && x.status === 'tested native'),
      'Unknown layout',
    )
    assert(!used.has(board?.id ?? kind), 'Repeat layout or preset: ' + kind)
    used.add(board?.id ?? kind)
    label(s.question, 39)
    assert(norm(s.question), 'Provide a readable question')
    label(s.answer, 35)
    label(s.source, 35)
    assert(!questions.has(norm(s.question)), 'Repeat question')
    questions.add(norm(s.question))
    assert(!stories.has(norm(s.answer)), 'Repeat answer')
    stories.add(norm(s.answer))
    assert(
      Number.isInteger(s.frames) && s.frames >= 30 && s.frames <= 900,
      'Use 30–900 frames',
    )
    if (m) {
      assert(
        s.frames >= m.enter + m.hold + 9,
        'Increase frames to fit enter + hold + 9',
      )
      if (board) {
        if (board.group === 'data')
          assert(
            Number.isInteger(s.value) && s.value >= 0 && s.value <= 100,
            'Provide integer value from 0 to 100',
          )
        else {
          label(s.left, 18)
          label(s.right, 18)
        }
      }
      if (kind === 'dial') {
        label(s.unit, 15)
        assert(
          Number.isInteger(s.value) && s.value >= 0 && s.value <= 100,
          'dial requires a percentage from 0 to 100',
        )
      }
      if (kind === 'relay') {
        label(s.left, 18)
        label(s.right, 18)
      }
    }
    if (b.demo !== true || s.url) {
      const u = new URL(s.url)
      assert(
        u.protocol === 'https:' &&
          !u.username &&
          !u.password &&
          !u.port &&
          /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(u.hostname) &&
          !/(localhost|\.local|\.internal|\.invalid|\.test|\.example)$/.test(
            u.hostname,
          ) &&
          !/(token|signature|password|api_key)=/i.test(u.search),
        'Use a public HTTPS citation',
      )
    }
    if (['split', 'grid', 'counter'].includes(s.layout))
      assert(
        Number.isFinite(s.value) &&
          s.value >= 0 &&
          s.value <= (s.layout === 'counter' ? 99999 : 100) &&
          Number.isInteger(s.value),
      )
    if (['map', 'timeline', 'compare', 'match', 'verdict'].includes(s.layout)) {
      label(s.left, 18)
      label(s.right, 18)
    }
    if (s.layout === 'counter') label(s.unit, 15)
    if (s.layout === 'match')
      assert(
        [s.left, s.right].every((x) => /^.+• *[0-9]+$/.test(x)),
        'Expected Team • 2',
      )
    if (board?.group === 'photo' || kind === 'lens' || kind === 'photo') {
      label(s.credit, 44)
      label(s.context, 29)
      label(s.rights, 90)
      label(s.image, 90)
    }
    if (s.quiet)
      assert(
        ['timeline', 'photo', 'underline'].includes(s.layout),
        'Choose restrained layout',
      )
    if ('caption' in s) label(s.caption, 40)
  }
  const order = Array.from(used)
  layoutKeys.set(b, order)
  for (const prior of old) {
    for (const a of prior.scenes) {
      assert(
        !questions.has(norm(a.question)) && !stories.has(norm(a.answer)),
        'Earlier question or payoff repeated',
      )
    }
    assert(
      order.filter(
        (x, i) => (layoutKeys.get(prior)?.[i] ?? prior.scenes[i]?.layout) !== x,
      ).length >= 2,
      'Change at least two shots',
    )
  }
  return b
}
export function read(file, history = []) {
  const load = (f) => json(f)
  const b = validate(
    load(file),
    history.map((f) => validate(load(f), [], dirname(f))),
    dirname(file),
  )
  for (const s of b.scenes) {
    if (s.layout.startsWith('custom:'))
      s.motion = loadTemplate(dirname(file), s.layout.slice(7))
    if (s.layout.startsWith('board:')) s.motion = boardMotion(s.layout.slice(6))
    if (s.image) {
      assert(
        /^[a-z0-9_.-]+$/i.test(s.image),
        'Use a filename within the brief directory',
      )
      s.path = media(resolve(dirname(file), s.image), [
        '.jpg',
        '.jpeg',
        '.png',
        '.webp',
      ])
      safeFile(s.path, 32 * 1024 * 1024)
      const bytes = fs.readFileSync(s.path).subarray(0, 12)
      const sig = bytes.toString('hex')
      const ext = extname(s.path).toLowerCase()
      assert(
        ext === '.png'
          ? sig.startsWith('89504e470d0a1a0a')
          : ext === '.webp'
            ? sig.startsWith('52494646') && sig.endsWith('57454250')
            : sig.startsWith('ffd8ff'),
        'Invalid local image signature',
      )
    }
  }
  return b
}
