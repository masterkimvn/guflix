// The gallery evaluates the production painters against the real canvas. No external requests.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { validate, read } from './brief.js'
import { designs, boardMotion } from './templates.js'

export function sample(id) {
  const { group } = designs.get(id)
  const s = {
    layout: 'board:' + id,
    frames: 90,
    question: 'What changed?',
    answer: 'A worked example',
    source: 'Test chart',
  }
  if (group === 'data') s.value = 64
  else Object.assign(s, { left: 'Opening', right: 'Result' })
  if (group === 'photo')
    Object.assign(s, {
      image: 'dome.png',
      context: 'Illustration',
      credit: 'Studio',
      rights: 'Owned',
    })
  return s
}
export async function gallery(page) {
  const base = read('examples/demo.json')

  const tests = []
  for (const { id, group, use } of designs.values()) {
    const scene = sample(id)
    validate({
      ...base,
      scenes: [scene, base.scenes.find((x) => x.layout === 'map')],
    })
    tests.push({ id, group, use, scene: { ...scene, motion: boardMotion(id) } })
  }
  for (const scene of [
    ...base.scenes,
    ...read('examples/starter.json').scenes.slice(0, 3),
  ]) {
    delete scene.path
    tests.push({
      id: scene.layout,
      group: scene.motion ? 'authoring' : 'native',
      use: scene.question,
      scene,
    })
  }
  // Check that the same media and words actually move differently under an edited template.
  const changed = await page.evaluate(() => {
    const prev = window.brief.scenes
    const s = {
      ...prev.find((x) => x.layout === 'photo'),
      start: 0,
      layout: 'custom:probe',
      motion: {
        preset: 'lens',
        enter: 42,
        shape: 'circle',
        direction: 'left',
        zoom: 14,
        easing: 'smooth',
      },
    }
    window.brief.scenes = [s]
    clock.t = 18 / 30
    const snap = () => {
      draw()
      return document.querySelector('canvas').toDataURL()
    }
    const a = snap()
    s.motion.shape = 'diamond'
    const b = snap()
    s.motion.enter = 25
    const d = snap()
    window.brief.scenes = prev
    return a !== b && b !== d
  })
  assert(changed, 'Editing shape or timing did not affect output')
  assert.equal(new Set(tests.map((x) => x.id)).size, tests.length)
  const output = [],
    unique = new Set()
  for (const { id, group, use, scene } of tests) {
    const [first, mid, last, replay] = await page.evaluate(async (s) => {
      const prev = window.brief.scenes
      const src = prev.find((x) => x.image).image
      if (s.image) s.image = src
      window.brief.scenes = [
        { ...s, start: 0, quiet: s.motion?.preset === 'board' || s.quiet },
      ]
      const probe = document.createElement('canvas')
      probe.width = 300
      probe.height = 238
      function snap(f) {
        clock.t = f / 30
        window.draw()
        probe
          .getContext('2d')
          .drawImage(
            document.querySelector('canvas'),
            58,
            562,
            900,
            714,
            0,
            0,
            300,
            238,
          )
        return probe.toDataURL('image/webp', 0.9)
      }
      const middle = Math.floor(s.frames * 0.31)
      const frames = [
        snap(0),
        snap(middle),
        snap(Math.floor(s.frames * 0.78)),
        snap(middle),
      ]
      window.brief.scenes = prev
      return frames
    }, scene)
    assert.equal(mid === replay, true, 'Replay differed for ' + id)
    assert(first !== last && first !== mid, 'Static scene ' + id)
    const digest = createHash('sha256')
      .update(first + mid + last)
      .digest('hex')
    assert(!unique.has(digest), 'Duplicate geometry ' + id)
    unique.add(digest)
    output.push({
      id,
      group,
      use,
      digest,
      layout: scene.layout,
      fields: Object.keys(scene).filter((k) => !['motion', 'path'].includes(k)),
      frames: [first, mid, last],
    })
  }
  fs.writeFileSync(
    'dist/gallery.json',
    JSON.stringify(
      output.map(({ frames, ...meta }) => meta),
      null,
      2,
    ),
  )
  const cards = output
    .map(
      ({ id, group, use, frames, layout }) =>
        `<article>${layout.startsWith('board:') ? `<label><input type="checkbox" value="${id}">Add to cut</label>` : ''}<img alt="${id}" src="${frames[2]}" data-first="${frames[0]}" data-mid="${frames[1]}" data-last="${frames[2]}"><small>${group}</small><h2>${layout}</h2><p>${use}</p></article>`,
    )
    .join('')
  fs.writeFileSync(
    'dist/gallery.html',
    `<!doctype html><meta charset=utf-8><meta name="viewport" content="width=device-width,initial-scale=1"><title>Scene picker</title>
<style>body{background:#101729;color:#ffefd9;font:16px system-ui;margin:4vw}main{display:grid;grid-template-columns:repeat(auto-fill,minmax(235px,1fr));gap:20px}article{background:#202942;border-radius:16px;overflow:hidden;padding:15px}img{width:100%;border-radius:9px}small{color:#92efcd;text-transform:uppercase}h2{font-size:20px;margin:5px 0}p{margin:0}input,button{padding:12px;border:0;border-radius:9px;margin:0 6px 24px 0}button{background:#ffd362}</style>
<h1>Scene picker · ${output.length}</h1><p>Stage crops only. Search by purpose or name. Switch frames to compare the motion.</p><br><input placeholder="e.g. evidence" type=search><button>First</button><button>Mid</button><button>Last</button><aside style="position:sticky;top:0;background:#101729;padding:12px;overflow-wrap:anywhere"><code id="cmd">Select 2–40 boards in playback order to get a local command.</code></aside><main>${cards}</main><script>
const cut=new Set()
document.querySelectorAll('input[type=checkbox]').forEach(x=>x.onchange=()=>{
if(x.checked&&cut.size===40){x.checked=false;return}
if(x.checked)cut.add(x.value);else cut.delete(x.value)
document.querySelector('#cmd').textContent=cut.size<2?'Select at least two boards in playback order.':'npm run studio -- mix my-cut '+Array.from(cut).join(' ')
})
document.querySelector('input').oninput=e=>document.querySelectorAll('article').forEach(x=>x.hidden=!x.textContent.toLowerCase().includes(e.target.value.toLowerCase()))
document.querySelectorAll('button').forEach(b=>b.onclick=()=>document.querySelectorAll('img').forEach(x=>x.src=x.dataset[b.textContent.toLowerCase()]))
</script>`,
  )
  console.log(
    'Verified ' + output.length + ' stage crops. Open dist/gallery.html',
  )
}
