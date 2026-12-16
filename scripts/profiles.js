import fs from 'node:fs'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { json, keys, safeFile, slug, designs } from './templates.js'
import { read, validate } from './brief.js'

const repo = process.cwd()
const format = (x) => JSON.stringify(x, null, 2) + '\n'
const ids = (a) => Array.isArray(a) && new Set(a).size === a.length
const local = resolve(repo, 'local')
const posterContext = '3D illustration'

function named(x) {
  assert(typeof x === 'string' && x.trim() && x.length < 400 && !/[<>\x00-\x1f]/.test(x), 'Invalid profile text')
}

function demo(profile) {
  return {
    title: profile.title, date: 'ILLUSTRATIVE DEMO', demo: true, neutral: true,
    tones: false, scenes: profile.shots.map(({ scene }) => ({ ...scene })),
  }
}

export function loadProfiles(config = json('video-profiles.json'), catalog = json('packs.json', 4_000_000)) {
  keys(config, ['version', 'profiles'], 'Profile catalog')
  assert.equal(config.version, 1)
  const library = new Map(catalog.items.map(x => [x.id, x]))
  assert.equal(library.size, catalog.items.length, 'Duplicate asset ID')
  const profiles = new Map(Object.entries(config.profiles))
  assert(profiles.size > 0, 'No profiles')
  for (const [id, p] of profiles) {
    slug(id)
    keys(p, ['title', 'goal', 'evidence', 'review', 'shots', 'referenceAssets'], id)
    for (const k of ['title', 'goal', 'evidence', 'review']) named(p[k])
    safeFile('docs/video/' + id + '.md', 100_000)
    validate(demo(p))
    assert(p.shots.some(s => s.posters?.length), 'Profile needs a configured media option')
    for (const s of p.shots) {
      keys(s, ['beat', 'scene', 'posters'], id + ' shot')
      named(s.beat)
      const isPhoto = s.scene.layout === 'photo' || designs.get(s.scene.layout.replace(/^board:/, ''))?.group === 'photo'
      assert.equal(Boolean(s.scene.image), isPhoto, 'Incorrect photo slots')
      if (isPhoto) {
        assert.equal(s.scene.image, 'dome.png', 'Default demos use the owned placeholder')
        assert(ids(s.posters) && s.posters.length >= 2, 'Photo shot needs two different poster options')
      }
      if ('posters' in s) {
        assert(isPhoto && ids(s.posters), 'Poster options are only valid for photo layouts')
        for (const asset of s.posters) assert(library.get(asset)?.format === 'glb', 'Unknown GLB: ' + asset)
      }
    }
    if ('referenceAssets' in p) {
      assert(ids(p.referenceAssets), 'Invalid reference assets')
      for (const asset of p.referenceAssets) assert(library.get(asset)?.format === 'geojson', 'Unknown map reference: ' + asset)
    }
  }
  return { profiles, library, packs: catalog.packs, kenneyBase: catalog.kenneyBase }
}

function resolvePackAsset(id) {
  return execFileSync('python3', ['scripts/assets.py', 'path', id], {encoding:'utf8', stdio:['ignore','pipe','pipe']}).trim()
}

async function draft(profile, name, usePosters, library, kenneyBase) {
  slug(name)
  fs.mkdirSync(local, {recursive:true})
  assert.equal(fs.realpathSync(local), local, 'local may not be a symlink')
  const dest = resolve(local, name)
  assert(!fs.existsSync(dest), 'Choose a new local project name')
  const b = demo(profile)
  let renderPoster
  if (usePosters) {
    // Fail before creating the project when a required pinned model is absent.
    for (const s of profile.shots.filter(s => s.posters)) resolvePackAsset(s.posters[0])
    ;({ renderPoster } = await import('./poster.js'))
  }
  const scratch = fs.mkdtempSync(resolve(local, 'guflix-profile-'))
  const provenance = []
  try {
    for (const [index, s] of profile.shots.entries()) {
      if (!s.posters) continue
      const shot = b.scenes[index]
      if (usePosters) {
        const id = s.posters[0], asset = library.get(id)
        const filename = 'poster-' + (index + 1) + '.png'
        const png = await renderPoster(id)
        fs.writeFileSync(resolve(scratch, filename), png, {flag:'wx'})
        Object.assign(shot, {image:filename, credit:asset.author.slice(0,44), rights:asset.license, context:posterContext})
        provenance.push({
          shot:index+1,filename,id,license:asset.license,creator:asset.author,
          source:asset.author==='Kenney' && !asset.source.startsWith('https://') ? new URL(asset.source,kenneyBase).href : asset.source,
          ...(asset.page ? {sourcePage:asset.page} : {}),
          assetSha256:asset.sha256, stillSha256:createHash('sha256').update(png).digest('hex'),
        })
      } else if (!fs.existsSync(resolve(scratch, 'dome.png'))) {
        fs.copyFileSync(safeFile('examples/dome.png'), resolve(scratch, 'dome.png'), fs.constants.COPYFILE_EXCL)
      }
    }
    const brief = resolve(scratch, 'brief.json')
    fs.writeFileSync(brief, format(b), {flag:'wx'})
    read(brief)
    fs.writeFileSync(resolve(scratch, 'provenance.json'), format({status:'demo',posters:provenance}), {flag:'wx'})
    // Claim the destination without replacing anything, then move the approved demo files.
    fs.mkdirSync(dest)
    for (const f of fs.readdirSync(scratch)) fs.copyFileSync(resolve(scratch,f), resolve(dest,f), fs.constants.COPYFILE_EXCL)
    console.log('local/' + name + '/brief.json')
  } finally {
    fs.rmSync(scratch,{force:true,recursive:true})
  }
}

export async function runProfiles(args) {
  const {profiles,library,packs,kenneyBase} = loadProfiles()
  const [op,id,name,flag,...extra] = args
  const usage = 'profiles list | check | plan PROFILE | draft PROFILE NAME [--posters]'
  if ((!op || op==='list') && !id) {
    for (const [key,p] of profiles) console.log(key.padEnd(11),p.title)
    return
  }
  if (op==='check' && !id) {
    const shots = [...profiles.values()].flatMap(p=>p.shots)
    console.log(profiles.size+' profiles, '+shots.length+' valid shots, '+new Set(shots.map(s=>s.scene.layout)).size+' distinct layouts and '+new Set(shots.flatMap(s=>s.posters??[])).size+' poster options')
    return
  }
  if (op==='help' && !id) return console.log(usage)
  assert(profiles.has(id), 'Unknown video profile. Use profiles list')
  const p = profiles.get(id)
  if (op==='plan' && !name) {
    const show = (asset) => {
      const a=library.get(asset)
      return {id:asset, pack:a.pack, zip:packs[a.pack].file, license:a.license, creator:a.author}
    }
    console.log(format({
      profile:id,title:p.title,guide:'docs/video/'+id+'.md',goal:p.goal,evidence:p.evidence,review:p.review,
      shots:p.shots.map(x=>({layout:x.scene.layout,beat:x.beat,posters:(x.posters??[]).map(show)})),
      referenceAssets:(p.referenceAssets??[]).map(show),
    }).trimEnd())
    return
  }
  assert(op==='draft' && name && !extra.length && (!flag || flag==='--posters'), usage)
  return draft(p,name,flag==='--posters',library,kenneyBase)
}
