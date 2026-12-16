import '../src/boards.js'
export const designs = globalThis.boardKit.library
export const boardMotion = (design) => ({
  version: 1,
  preset: 'board',
  design,
  enter: 36,
  hold: 18,
  direction: 'right',
  easing: 'smooth',
})
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { resolve } from 'node:path'

export function keys(obj, allowed, where) {
  assert(
    obj && typeof obj === 'object' && !Array.isArray(obj),
    where + ' must be an object',
  )
  for (const k of Object.keys(obj))
    assert(allowed.includes(k), where + ' has unknown field ' + k)
}
export function slug(id) {
  assert(
    typeof id === 'string' && /^[a-z][a-z0-9-]{1,31}$/.test(id),
    'Use a 2–32 character lowercase template name starting with a letter, e.g. night-lens',
  )
  return id
}
export function safeFile(path, max = 1024 * 1024) {
  const abs = resolve(path)
  const stat = fs.lstatSync(abs)
  assert(
    stat.isFile() && fs.realpathSync(abs) === abs && stat.size <= max,
    'Expected a regular local file, no symlinks: ' + path,
  )
  return abs
}
export function json(path, max) {
  try {
    return JSON.parse(fs.readFileSync(safeFile(path, max), 'utf8'))
  } catch (e) {
    throw Error(path + ': ' + e.message)
  }
}
export const presets = {
  board: ['design', 'direction'],
  lens: ['shape', 'direction', 'zoom'],
  dial: ['direction', 'rings'],
  relay: ['direction', 'bend'],
}
export function definition(m) {
  assert(
    Object.hasOwn(presets, m?.preset) && typeof m.preset === 'string',
    'Select lens, dial or relay',
  )
  keys(
    m,
    ['version', 'preset', 'enter', 'hold', 'easing', ...presets[m.preset]],
    'Template',
  )
  assert(m.version === 1, 'Template version must be 1')
  function range(k, a, b) {
    assert(
      Number.isInteger(m[k]) && m[k] >= a && m[k] <= b,
      k + ' must be an integer from ' + a + ' to ' + b,
    )
  }
  range('enter', 12, 90)
  range('hold', 12, 120)
  assert(
    ['left', 'right'].includes(m.direction),
    'direction must be left or right',
  )
  assert(['smooth', 'out'].includes(m.easing), 'easing must be smooth or out')
  if (m.preset === 'board')
    assert(designs.has(m.design), 'Unknown registered design')
  if (m.preset === 'lens') {
    assert(['circle', 'diamond'].includes(m.shape), 'Choose circle or diamond')
    range('zoom', 0, 30)
  }
  if (m.preset === 'dial') range('rings', 1, 4)
  if (m.preset === 'relay') range('bend', 0, 170)
  return m
}
export function loadTemplate(dir, name) {
  const file = resolve(dir, 'templates', slug(name) + '.json')
  try {
    return definition(json(file, 4096))
  } catch (e) {
    throw Error('Template ' + name + ': ' + e.message)
  }
}
