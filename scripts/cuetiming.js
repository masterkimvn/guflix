import assert from 'node:assert/strict'
export const subtitleMs = frame => Math.round(frame * 1000 / 30)

function timestamp(frame) {
  const ms = subtitleMs(frame)
  const pad = (n, digits = 2) => String(n).padStart(digits, '0')
  return [Math.floor(ms / 3600000), Math.floor(ms / 60000) % 60, Math.floor(ms / 1000) % 60]
    .map(n => pad(n)).join(':') + ',' + pad(ms % 1000, 3)
}

export function validateCues(scenes, {fps, cues}) {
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
  return { total, subtitles }
}
