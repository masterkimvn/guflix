import fs from 'node:fs'
import { resolve } from 'node:path'
import { sample } from './gallery.js'
import {
  slug,
  definition,
  json,
  presets,
  designs,
  boardMotion,
} from './templates.js'
import { execFileSync } from 'node:child_process'
const [op, name, preset = 'lens', ...extra] = process.argv.slice(2)
const help = `npm run studio -- new my-lens [lens|dial|relay|DESIGN]
npm run studio -- mix my-cut proof-sheet city-block seat-plan
npm run studio -- list [group or search term]
npm run studio -- profiles [list|check|plan PROFILE|draft PROFILE NAME [--posters]]
npm run gallery
npm run studio -- demo
npm run studio -- preview local/my-lens/starter.json
npm run studio -- preview local/my-lens/encore.json local/my-lens/starter.json`
function run(task, ...args) {
  execFileSync(process.execPath, ['scripts/' + task + '.js', ...args], {
    stdio: 'inherit',
  })
}
try {
  if (!op || op === 'help' || op === '--help') console.log(help)
  else if (op === 'profiles') {
    const { runProfiles } = await import('./profiles.js')
    await runProfiles(process.argv.slice(3))
  } else if (op === 'list') {
    const search = process.argv.slice(3).join(' ').toLowerCase()
    const matches = (x) => x.toLowerCase().includes(search)
    console.log('Authoring presets: lens, dial, relay')
    for (const { group, id, use } of designs.values())
      if (matches(group + ' ' + id + ' ' + use))
        console.log(group.padEnd(14), id.padEnd(22), use)

    for (const status of ['tested native', 'reference / adapt'])
      console.log(
        status,
        json('catalog.json')
          .filter(
            (x) =>
              x.status === status &&
              matches(x.id + ' ' + x.topic + ' ' + x.use),
          )
          .map((x) => x.id)
          .join(', '),
      )
  } else if (op === 'mix') {
    slug(name)
    const ids = process.argv.slice(4)
    if (
      ids.length < 2 ||
      ids.length > 40 ||
      ids.some((x) => !designs.has(x)) ||
      new Set(ids).size !== ids.length
    )
      throw Error('Choose 2–40 distinct board names from the gallery')
    const brief = {
      title: 'Motion study',
      date: 'DEMO',
      demo: true,
      tones: true,
      scenes: ids.map((id, i) => ({
        ...sample(id),
        question: 'Which design is in shot ' + (i + 1) + '?',
        answer: id.replaceAll('-', ' '),
        source: 'Example ' + (i + 1),
      })),
    }
    const { validate } = await import('./brief.js')
    validate(brief)
    fs.mkdirSync('local', { recursive: true })
    if (fs.realpathSync('local') !== resolve('local'))
      throw Error('Unsafe local directory')
    const dir = 'local/' + name
    if (fs.existsSync(dir)) throw Error('Choose a new folder name')
    fs.mkdirSync(dir)
    fs.copyFileSync(
      'examples/dome.png',
      dir + '/dome.png',
      fs.constants.COPYFILE_EXCL,
    )
    fs.writeFileSync(dir + '/cut.json', JSON.stringify(brief, null, 2) + '\n', {
      flag: 'wx',
    })
    console.log('Edit or run npm run studio -- preview ' + dir + '/cut.json')
  } else if (op === 'new') {
    slug(name)
    const ids = { lens: 'moonrise', dial: 'pulse', relay: 'crossing' }
    const selectedBoard = designs.get(preset)
    if ((!selectedBoard && !Object.hasOwn(ids, preset)) || extra.length)
      throw Error(help)
    const id = selectedBoard ? 'moonrise' : ids[preset]
    if (Object.values(ids).includes(name) && name !== id)
      throw Error('Name reserved for another preset')
    if (!fs.existsSync('local')) fs.mkdirSync('local')
    if (fs.realpathSync('local') !== resolve('local'))
      throw Error('local must not be a symlink')
    const dir = 'local/' + name
    if (fs.existsSync(dir))
      throw Error('Already exists: ' + dir + '. Choose a new name.')
    fs.mkdirSync(dir)
    fs.mkdirSync(dir + '/templates')
    const write = (path, obj) =>
      fs.writeFileSync(dir + '/' + path, JSON.stringify(obj, null, 2) + '\n', {
        flag: 'wx',
      })
    if (selectedBoard) write('templates/' + name + '.json', boardMotion(preset))
    else
      for (const base of Object.values(ids))
        write(
          'templates/' + (base === id ? name : base) + '.json',
          definition(json('examples/templates/' + base + '.json')),
        )
    fs.copyFileSync(
      'examples/dome.png',
      dir + '/dome.png',
      fs.constants.COPYFILE_EXCL,
    )
    const a = json('examples/starter.json'),
      b = json('examples/encore.json')
    if (selectedBoard) {
      const scene = sample(preset)
      scene.layout = 'custom:' + name
      scene.question = 'What does the example show?'
      scene.answer = 'A sample scene'
      a.neutral = b.neutral = true
      a.scenes = [scene, a.scenes[3]]
      b.scenes[1] = {
        ...scene,
        question: 'How did the result change?',
        answer: 'A second example',
      }
      if ('value' in scene) b.scenes[1].value = 38
      else Object.assign(b.scenes[1], { left: 'Morning', right: 'Evening' })
    } else {
      const selected = a.scenes.find((s) => s.layout === 'custom:' + id)
      selected.layout = 'custom:' + name
      if (preset === 'lens') b.scenes[1].layout = selected.layout
      else if (preset === 'dial')
        b.scenes[1] = {
          ...selected,
          question: 'How many seats are free?',
          answer: 'Half the seats remain',
          unit: 'free',
          value: 50,
        }
      else
        b.scenes[1] = {
          ...selected,
          question: 'Where is the morning walk?',
          left: 'Lobby',
          right: 'Terrace',
          answer: 'Up to the terrace',
        }
    }
    if (preset === 'relay') b.scenes.reverse()
    write('starter.json', a)
    write('encore.json', b)
    console.log('Edit ' + dir + '/templates/' + name + '.json')
    console.log('npm run studio -- preview ' + dir + '/starter.json')
    console.log(
      'npm run studio -- preview ' +
        dir +
        '/encore.json ' +
        dir +
        '/starter.json',
    )
  } else if (op === 'preview' || op === 'demo') {
    const args =
      op === 'demo' ? ['examples/starter.json'] : process.argv.slice(3)
    if (!args.length) throw Error(help)
    run('setup')
    run('check', ...args)
    run('render', ...args)
    run('verify')
    console.log('Open dist/episode.mp4 and dist/review.png')
  } else throw Error(help)
} catch (e) {
  console.error(e.message)
  process.exitCode = 1
}
