// Import the audio.cpp v0.9.8 single-take --words-out schema for human review.
import assert from 'node:assert/strict'
import { wordTiming } from './wordtiming.js'

export function importAlignment(raw, project, takes, sceneId, sourceRate, sourceSha) {
  const i = project.scenes.findIndex(s => s.id === sceneId)
  assert(i >= 0, 'Unknown alignment scene')
  const { line } = project.scenes[i], take = takes[i]
  assert(/^[a-f0-9]{64}$/.test(sourceSha) && sourceSha === take.sha256,
    'Aligner input hash must match the approved WAV')
  assert(Number.isSafeInteger(sourceRate) && sourceRate >= 8000 && sourceRate <= 192000,
    'Unsupported aligner input sample rate')
  const tokens = line.match(/\S+/gu)
  assert(Array.isArray(raw) && raw.length === tokens.length,
    'Aligner segmentation differs from the approved script; review manually')
  const comparable = word => word.normalize('NFC').replace(/^\p{P}+|\p{P}+$/gu, '').toLowerCase()
  const scale = n => Math.round(n * 48000 / sourceRate)
  const limit = Math.round(take.seconds * sourceRate)
  let end = 0
  const words = raw.map((row, j) => {
    assert(row && typeof row === 'object' && !Array.isArray(row), 'Expected one aligner object per word')
    assert.deepEqual(Object.keys(row).sort(), ['confidence', 'end_sample', 'start_sample', 'word'],
      'Unexpected audio.cpp word fields')
    assert(typeof row.word === 'string' && comparable(row.word) &&
      comparable(row.word) === comparable(tokens[j]), 'Aligner word differs at token '+(j+1))
    assert(Number.isFinite(row.confidence), 'Invalid confidence field')
    assert(Number.isSafeInteger(row.start_sample) && Number.isSafeInteger(row.end_sample) &&
      row.start_sample >= end && row.end_sample > row.start_sample && row.end_sample <= limit,
      'Invalid, overlapping or out-of-take alignment at token '+(j+1))
    end = row.end_sample
    return { text: tokens[j], startSample: scale(row.start_sample), endSample: scale(end) }
  })
  const sidecar = { version: 1, sampleRate: 48000, scene: sceneId, audioSha256: take.sha256, line, words }
  const report = wordTiming(sidecar, project, takes)
  return { sidecar, report: { ...report, status: 'needs-human-review', sourceRate, sourceFormat: 'audio.cpp-v0.9.8-words' } }
}
