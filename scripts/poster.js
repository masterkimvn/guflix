// Optional local GLB -> still adapter. Templates continue to receive PNG only.
import { execFileSync } from 'node:child_process'
import { build } from 'esbuild'
import puppeteer from 'puppeteer-core'
import fs from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'

export async function renderPoster(id) {
  const item = JSON.parse(fs.readFileSync('packs.json')).items.find(x => x.id === id)
  assert(item?.format === 'glb', 'Choose a GLB ID from npm run assets -- search')
  const path = execFileSync('python3',['scripts/assets.py','path',id],{encoding:'utf8'}).trim()
  const model = fs.readFileSync(path)
  assert.equal(createHash('sha256').update(model).digest('hex'),item.sha256)
  const js = await build({entryPoints:['src/poster.js'],bundle:true,write:false,nodePaths:['local/node_modules']})
  const browser = await puppeteer.launch({
    executablePath: process.env.HYPERFRAMES_BROWSER_PATH || execFileSync('which',['chromium'],{encoding:'utf8'}).trim(),
    args: ['--enable-unsafe-swiftshader',...(process.env.STUDIO_CONTAINER==='1'?['--no-sandbox']:[])]
  })
  try {
    const p=await browser.newPage()
    await p.setOfflineMode(true)
    await p.setRequestInterception(true)
    p.on('request',r=>r.url().startsWith('blob:')?r.continue():r.abort())
    await p.addScriptTag({content:js.outputFiles[0].text})
    const png=await p.evaluate(data=>window.drawPoster(data),model.toString('base64'))
    return Buffer.from(png,'base64')
  } finally { await browser.close() }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const id = process.argv[2] ?? 'food/apple'
  const png = await renderPoster(id)
  const item = JSON.parse(fs.readFileSync('packs.json')).items.find(x => x.id === id)
  const dir=fs.mkdtempSync('local/poster-')
  fs.writeFileSync(dir+'/model.png',png)
  const name=id.split('/')[1].replaceAll('-',' ').slice(0,32)
  const brief = {title:'From model to scene',date:'STUDIO DEMO',demo:true,neutral:true,tones:true,scenes:[
    {layout:'photo',question:'What is in the frame?',answer:name,image:'model.png',
     context:'3D illustration',credit:item.author,rights:item.license,source:'Local asset library',frames:90},
    {layout:'timeline',question:'How was it made?',answer:'Light the model, then render',left:'3D model',right:'Still image',source:'Studio workflow',frames:72}
  ]}
  fs.writeFileSync(dir+'/shot.json',JSON.stringify(brief,null,2))
  console.log(dir+'/shot.json')
}
