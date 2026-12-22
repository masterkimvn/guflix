import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { linkSync, lstatSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { parseArgs } from 'node:util'

const pngMagic = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
function plate(path, width, height, colorType) {
  assert(/\.png$/i.test(path ?? ''), 'Expected a local PNG input')
  const file = resolve(path)
  const limit = 8 * 1024 * 1024
  const stat = lstatSync(file)
  assert(stat.isFile() && stat.size <= limit, 'Expected a regular PNG of at most 8 MiB')
  const data = readFileSync(file)
  assert(data.length >= 33 && data.length <= limit &&
    data.subarray(0, 8).equals(pngMagic) && data.readUInt32BE(8) === 13 &&
    data.toString('ascii', 12, 16) === 'IHDR' &&
    data.readUInt32BE(16) === width && data.readUInt32BE(20) === height && data[24] === 8 && data[25] === colorType,
  'Expected a matching ' + width + 'x' + height + ' 8-bit ' + (colorType === 2 ? 'RGB' : 'RGBA') + ' PNG')
  return data
}

export function renderParallax(background, foreground, output, flags) {
  assert(/\.mp4$/i.test(output ?? ''), 'Expected parallax BACK.png FRONT.png NEW.mp4')
  const { values } = parseArgs({ args: flags, options: {
    portrait: { type: 'boolean', multiple: true }, frames: { type: 'string', multiple: true },
    reverse: { type: 'boolean', multiple: true },
  } })
  assert(Object.values(values).every(v => v.length === 1), 'Duplicate parallax option')
  const count = values.frames?.[0] ?? '60'
  assert(/^[1-9]\d{0,2}$/.test(count) && +count >= 30 && +count <= 150, 'Use 30 to 150 output frames')
  const frames = +count, fps = 30
  const [width, height] = values.portrait ? [540, 960] : [960, 540]
  const destination = resolve(output)
  assert(!lstatSync(destination, { throwIfNoEntry: false }), 'Choose a new MP4 path')
  const back = plate(background, width + 32, height, 2)
  const front = plate(foreground, width, height, 6)
  const work = mkdtempSync(join(dirname(destination), '.guflix-parallax-'))
  const result = join(work, 'motion.mp4')
  try {
    writeFileSync(join(work, 'back.png'), back, { flag: 'wx' })
    writeFileSync(join(work, 'front.png'), front, { flag: 'wx' })
    // Both plates pan the same way but travel different distances in screen space.
    const t = '(t*30/' + (frames - 1) + ')'
    const eased = '(' + t + '*' + t + '*(3-2*' + t + '))'
    const dir = values.reverse ? -1 : 1
    const input = name => ['-protocol_whitelist', 'file', '-max_pixels', '1048576',
      '-f', 'image2', '-pattern_type', 'none', '-framerate', '30', '-loop', '1', '-c:v', 'png', '-i', name]
    execFileSync('ffmpeg', ['-nostdin', '-v', 'error', '-xerror', '-n', '-filter_complex_threads', '1',
      ...input('back.png'), ...input('front.png'), '-filter_complex',
      '[0:v]crop=' + width + ':' + height + ':16+' + dir + '*(16*' + eased + '-8):0[bg];' +
      '[bg][1:v]overlay=x=' + dir + '*(24-48*' + eased + '):y=0:alpha=straight,setsar=1[v]',
      '-map', '[v]', '-frames:v', count, '-c:v', 'libx264', '-threads', '2', '-pix_fmt', 'yuv420p',
      '-movflags', '+faststart', 'motion.mp4'], { cwd: work, timeout: 120000, maxBuffer: 1024 * 1024 })
    const { streams: [video], frames: timestamps } = JSON.parse(execFileSync('ffprobe', [
      '-v', 'error', '-protocol_whitelist', 'file', '-show_streams', '-show_frames',
      '-show_entries', 'stream=codec_type,width,height,sample_aspect_ratio,time_base:frame=best_effort_timestamp',
      '-of', 'json', result], { timeout: 60000, maxBuffer: 1024 * 1024 }))
    const [n, d] = video.time_base.split('/').map(Number)
    assert(video.codec_type === 'video' && video.width === width && video.height === height &&
      video.sample_aspect_ratio === '1:1' && timestamps.length === frames &&
      timestamps.every((f, i) => f.best_effort_timestamp * n * fps === d * i), 'Unexpected parallax output clock')
    linkSync(result, destination)
    return { output: destination, width, height, fps, frames, audio: false }
  } finally {
    rmSync(work, { recursive: true, force: true })
  }
}
