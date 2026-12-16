// Exercise the generated composition in Chromium, with only a local loopback server.
import puppeteer from 'puppeteer-core'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
export async function seek(dir, browserPath, inspect) {
  const server = createServer(async (req, res) => {
    const name = req.url.slice(1)
    if (!/^[\w-]+\.[\w]+$/.test(name)) {
      res.writeHead(404).end()
      return
    }
    try {
      const bytes = await readFile(dir + '/' + name)
      res.setHeader(
        'Content-Type',
        { js: 'text/javascript', html: 'text/html', wav: 'audio/wav' }[
          name.split('.').pop()
        ] || 'application/octet-stream',
      )
      res.end(bytes)
    } catch {
      res.writeHead(404).end()
    }
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  let b
  try {
    b = await puppeteer.launch({
      executablePath: browserPath,
      args: [
        '--enable-unsafe-swiftshader',
        ...(process.env.STUDIO_CONTAINER === '1' ? ['--no-sandbox'] : []),
      ],
    })
    const p = await b.newPage()
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    await p.goto('http://127.0.0.1:' + server.address().port + '/index.html')
    await p.waitForFunction(
      () =>
        window.brief?.neutral &&
        Array.from(photos.values()).every((i) => i.naturalWidth > 0),
      { timeout: 20000 },
    )
    if (inspect) {
      await inspect(p)
      assert.deepEqual(errors, [])
      return
    }
    const matches = await p.evaluate(async () => {
      await document.fonts.ready
      const snap = (t) => {
        window.__timelines.edition.seek(t, false)
        window.draw()
        return document.querySelector('canvas').toDataURL()
      }
      const results = []
      for (const s of window.brief.scenes) {
        const t = (s.start + s.frames * 0.57) / 30
        const a = snap(t)
        snap(t * 0.19)
        results.push([s.layout, a === snap(t)])
      }
      return results
    })
    assert.deepEqual(errors, [])
    console.log('Repeat seek', matches)
    assert(matches.every((x) => x[1]))
  } finally {
    if (b) await b.close()
    server.close()
  }
}
