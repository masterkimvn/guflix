import { execFileSync as run } from 'node:child_process'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
if (+process.versions.node.split('.')[0] < 22)
  throw Error('Use Node 22 or newer')
for (const bin of [
  'ffmpeg',
  'ffprobe',
  process.env.HYPERFRAMES_BROWSER_PATH || 'chromium',
]) {
  console.log(
    run(bin, [bin.startsWith('ff') ? '-version' : '--version'], {
      encoding: 'utf8',
    }).split('\n')[0],
  )
}
for (const [name, v] of Object.entries(
  require('../package.json').dependencies,
)) {
  if (require('../node_modules/' + name + '/package.json').version !== v)
    throw Error('Run npm ci first')
}
