// No pack downloads. With --all require every installed file to verify.
import assert from 'node:assert/strict'
import {execFileSync as run} from 'node:child_process'
import fs from 'node:fs'
import puppeteer from 'puppeteer-core'
const {items,packs}=JSON.parse(fs.readFileSync('packs.json'))
const ids=new Set(items.map(x=>x.id))
assert.equal(new Set(items.map(x=>x.id.toLowerCase())).size,items.length)
assert.equal(new Set(items.map(x=>x.sha256)).size,items.length)
for(const x of items){
  assert(/^[\w-]+\/[\w-]+$/.test(x.id))
  assert(Object.hasOwn(packs,x.pack))
  assert(['glb','geojson'].includes(x.format))
  assert.equal(x.license,x.format==='glb'?'CC0-1.0':'Public-Domain')
  assert(/^[a-f0-9]{64}$/.test(x.sha256))
  if(x.variantOf)assert(ids.has(x.variantOf))
}
for(const [k,v] of Object.entries(packs)){
  assert.equal(v.count,items.filter(x=>x.pack===k).length)
  assert.match(v.sha256,/^[a-f0-9]{64}$/)
}
const cli=(...args)=>run('python3',['scripts/assets.py',...args],{encoding:'utf8'})
assert.match(cli('search','apple','--pack','table','--format','glb'),/food\/apple /)
cli('browse')
const browser=await puppeteer.launch({
  executablePath:process.env.HYPERFRAMES_BROWSER_PATH||run('which',['chromium'],{encoding:'utf8'}).trim(),
  args:process.env.STUDIO_CONTAINER==='1'?['--no-sandbox']:[]
})
try{
  const p=await browser.newPage()
  await p.setOfflineMode(true)
  await p.setContent(fs.readFileSync('dist/assets.html','utf8'))
  assert.equal((await p.$$('article')).length,24)
  await p.click('#next')
  assert.match(await p.$eval('#total',e=>e.innerText),/Page 2 /)
  if(process.argv.includes('--all')){
    await p.select('[aria-label=status]','installed')
    assert.equal(parseInt(await p.$eval('#total',e=>e.innerText)),items.length)
  }
  await p.type('#q','food/apple')
  assert.equal((await p.$$('article')).length,2)
  await p.select('[aria-label=format]','geojson')
  assert.equal((await p.$$('article')).length,0)
  console.log(items.length,'unique records, CLI, offline catalog and filters passed')
}finally{await browser.close()}
