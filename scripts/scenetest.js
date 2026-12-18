import assert from 'node:assert/strict'
import {execFileSync,spawnSync} from 'node:child_process'
import {readdirSync,mkdirSync,mkdtempSync,writeFileSync,rmSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {demo} from './scenedemo.js'

mkdirSync('local',{recursive:true})
const cwd=mkdtempSync('local/scene-')
const save=(file,x)=>writeFileSync(cwd+'/'+file,JSON.stringify(x))
const run=(ok,...args)=>{
  const r=spawnSync(process.execPath,[resolve('scripts/cli.js'),'scene',...args],{cwd,encoding:'utf8'})
  assert.equal(r.status,ok?0:1,r.stderr)
  return r.stdout||r.stderr
}
try {
  const scene=structuredClone(demo.scenes[0])
  const draft={title:'Example',scenes:[scene]}
  const saveDraft=()=>save('draft.json',draft)
  save('sources.json',[{id:'earthrise',file:'source.md',url:'https://www.nasa.gov/'},
    {id:'other',file:'other.txt',url:'https://www.nasa.gov/other'}])
  save('voices.json',{maker:{engine:'fixture',model:'test',preset:'default',provenance:'synthetic',approved:true}})
  const excerpt='Phà đỏ ⛴ đã đến. \u001b[31m\u202e'
  const note='Bến tàu 🌊\n'+excerpt+' A red ferry arrived. A red ferry left.'
  writeFileSync(cwd+'/source.md',note)
  writeFileSync(cwd+'/other.txt','An unrelated ferry.')
  for(const [source,quote,error] of [
    ['earthrise','a red ferry arrived.',/No exact/],
    ['earthrise','A red ferry',/Ambiguous/],
    ['other','An unrelated ferry.',/must be in refs/],
    ['earthrise',' ',/nonblank/],['earthrise','a'.repeat(241),/240/]
  ]){
    scene.anchor={source,quote}
    saveDraft()
    assert.match(run(false,'compile','.'),error)
  }
  scene.anchor={source:'earthrise',quote:excerpt}
  draft.scenes.push({...structuredClone(demo.scenes[1]),refs:['other']})
  saveDraft()
  const before=readdirSync(cwd)
  const plan=run(true,'plan','.')
  assert.deepEqual(readdirSync(cwd),before)
  assert.doesNotMatch(plan,/Phà đỏ|Bến tàu|An unrelated ferry/)
  const {stage,fps,rows}=JSON.parse(plan)
  assert.equal(stage,'draft')
  assert.equal(fps,30)
  assert.deepEqual(rows.map(r=>[r.scene,r.shot,r.plannedVoiceStart,r.anchor,r.visual.kind,r.visual.file]),[
    ['earth',{start:0,end:180},3,{status:'located',source:'earthrise'},'photo','earth.jpg'],
    ['snow',{start:180,end:390},183,{status:'unanchored'},'animation','model.mp4']
  ])
  assert.deepEqual(rows.map(r=>[r.claim,r.refs]),draft.scenes.map(s=>[s.claim,s.refs]))
  run(false,'plan','.','--approved')
  writeFileSync(cwd+'/source.md','Changed note')
  assert.match(run(false,'plan','.'),/No exact anchor match/)
  writeFileSync(cwd+'/source.md',note)
  draft.scenes.pop()
  delete scene.anchor
  saveDraft()
  for(const p of ['short','long']){
    const prompt=JSON.parse(run(true,'prompt','.',p))
    assert.equal(prompt.profile,p)
    assert.equal(prompt.sceneFields,'id start end line character offset claim refs action camera query illustration visual sounds')
    const guidance=prompt.instruction.find(line=>line.includes('anchor: {source, quote}'))
    assert.match(guidance,/optional.*ID in refs.*verbatim.*local note.*exactly once/)
    assert.match(guidance,/Never invent.*Omit anchor.*fictional bridges.*no relevant unique passage/)
    assert.match(guidance,/neither relevance nor truth/)
    assert.ok(prompt.instruction.some(line=>line.includes('Do not grant approvals')))
  }
  save('result.json',{query:{pages:{1:{title:'Sample',imageinfo:[{extmetadata:{Artist:{value:'<b>X</b>'}}}]}}}})
  const hit=JSON.parse(run(true,'fixture','result.json')).results[0]
  assert.equal(hit.verified,false)
  assert.equal(hit.creator,'X')
  run(false,'search','test')
  run(false,'search','test','--dimensions')
  run(false,'search','test','--online','--dimensions','--dimensions')
  run(false,'fixture','result.json','--dimensions','--dimensions')
  const sizes=(items)=>{
    save('result.json',{query:{pages:items.map(([width,height,mime='image/jpeg'],i)=>({
      title:String(i),imageinfo:[{width,height,mime}]
    }))}})
    const plain=JSON.parse(run(true,'fixture','result.json')).results
    const detailed=JSON.parse(run(true,'fixture','result.json','--dimensions')).results
    assert.deepEqual(detailed.map(({dimensions,...candidate})=>candidate),plain)
    assert(detailed.every(x=>x.verified===false))
    return detailed.map(x=>x.dimensions)
  }
  assert.deepEqual(sizes([[60,90],[90,60,'image/png'],[50,50],[],[0,40],[1,2]]),[
    {width:60,height:90,orientation:'portrait'},
    {width:90,height:60,orientation:'landscape'},
    {width:50,height:50,orientation:'square'},null,null
  ])
  assert.deepEqual(sizes([['3',2],[3,2.5],[2,-1],[3,2,'image/svg+xml'],[3,2,'image/tiff']]),Array(5).fill(null))
  for(const change of [s=>s.start++,s=>s.refs=['missing'],s=>s.visual.rights.verified=false,
    s=>s.visual.evidence.reviewed=false,s=>delete s.visual.evidence,
    s=>s.sounds[0].carry='true',s=>s.sounds[1].carry=true,
    s=>s.visual.rights.license='Unknown',s=>s.sounds[0].at=s.end,s=>s.extra=true]){
    const copy=structuredClone(draft)
    change(copy.scenes[0])
    save('draft.json',copy)
    run(false,'compile','.')
  }
  const evidence=scene.visual.evidence
  const match=structuredClone(evidence)
  for(const key of ['place','event']){
    evidence.observed[key]='other'
    saveDraft()
    assert.match(run(false,'compile','.'),new RegExp('Photo '+key+' mismatch'))
    for(const value of [null,undefined,' ']){
      evidence.observed[key]=value
      saveDraft()
      assert(run(false,'compile','.').includes('Missing observed.'+key))
    }
    evidence.observed[key]=match.observed[key]
  }
  saveDraft()
  run(true,'compile','.')
  run(false,'review','.')
  run(false,'bind','.','--approved')
  if(process.argv[2]==='media'){
    const tone=source=>execFileSync('ffmpeg',['-v','error','-y','-f','lavfi','-i',source,'earth.wav'],{cwd})
    tone('anullsrc=d=2')
    assert.match(run(false,'bind','.','--approved'),/Silent/)
    tone('sine=d=7')
    assert.match(run(false,'bind','.','--approved'),/overruns/)
    tone('sine=d=0.1,apad=whole_dur=5')
    writeFileSync(cwd+'/earth.jpg','hash fixture')
    writeFileSync(cwd+'/chord0.wav',readFileSync(cwd+'/earth.wav'))
    run(true,'bind','.','--approved')
    const read=name=>JSON.parse(readFileSync(cwd+'/'+name))
    const status=()=>JSON.parse(run(true,'review','.')).rows[0].visual.status
    assert.equal(status(),'manual-review-recorded')
    assert.equal(JSON.parse(run(true,'review','.')).rows[0].anchor.status,'unanchored')
    assert.equal(run(true,'review','.','--sources').trim(),'earth | unanchored')
    // Reproduce previously accepted metadata in all three records.
    const manifest=read('manifest.json'), bound=read('takes.json')
    function setEvidence(value){
      scene.visual.evidence=manifest.scenes[0].visual.evidence=bound.media[0].visual.evidence=value
      saveDraft()
      save('manifest.json',manifest)
      save('takes.json',bound)
    }
    evidence.observed.event=null
    setEvidence(evidence)
    for(const args of [['bind','.','--approved'],['review','.'],['render','.'],['render','.','--scene',scene.id]])
      assert(run(false,...args).includes('Missing observed.event'))
    const general={place:null,event:null}
    setEvidence({...match,expected:general,observed:general,note:'Background only'})
    assert.equal(status(),'context-only')
    assert.match(run(true,'review','.','--text'),/photo \(context-only\)/)
    assert.match(run(false,'review','.','--text','--text'),/Unexpected arguments/)
    assert.match(run(false,'review','.','--text','--pace'),/Unexpected arguments/)
    assert.match(run(false,'review','.','--bad'),/Expected review/)
    setEvidence({...match,expected:{place:match.expected.place,event:null},observed:{place:match.observed.place,event:null}})
    assert.equal(status(),'manual-review-recorded')
    setEvidence(match)
    // A short tone padded with silence passes the signal gate without any words.
    const take=JSON.parse(readFileSync(cwd+'/takes.json')).takes[0]
    assert.equal(take.seconds,5)
    assert.equal(take.speechContent,'unchecked')
    const row=()=>JSON.parse(run(true,'review','.')).rows[0]
    const padded=row()
    assert.equal(padded.speechContent,'unchecked')
    assert.deepEqual(padded.voiceSignal.warnings,['long-trailing-gap','low-active-fraction'])
    assert.equal(padded.voiceSignal.trailingMs,4900)
    assert.equal(padded.voiceSignal.activeFraction,0.02)
    function compare(source){
      rmSync(cwd+'/takes.json')
      tone(source)
      run(true,'bind','.','--approved')
      const result=row()
      assert.deepEqual(result.dialogue,padded.dialogue)
      return result.voiceSignal
    }
    const gap=()=>run(true,'review','.','--gaps').trim().split('\n')[1]
    assert.equal(gap(),'earth | none') // trailing padding
    const bursts=compare("sine=d=5:r=24000,asetnsamples=n=480,volume=0:enable='between(n,50,199)'")
    assert.deepEqual(bursts.warnings,[])
    assert.equal(bursts.activeFraction,0.4)
    assert.equal(gap(),'earth | [1000, 4000) | 3000 ms')
    compare("sine=d=5:r=24000,asetnsamples=n=480,volume=0:enable='between(n,10,19)+between(n,100,149)'")
    assert.equal(gap(),'earth | [2000, 3000) | 1000 ms')
    const baseline=compare('sine=d=5')
    assert.equal(gap(),'earth | none')
    assert.equal(baseline.peak,padded.voiceSignal.peak)
    assert.deepEqual(baseline.warnings,[])
    assert.equal(baseline.activeFraction,1)
    const delayed=compare('sine=d=4,adelay=1000:all=1')
    assert.deepEqual(delayed.warnings,['long-leading-gap'])
    assert.equal(delayed.leadingMs,1000)
    assert.equal(gap(),'earth | none')
    assert.match(run(true,'review','.','--text'),/Voice warnings: long-leading-gap/)
    assert.deepEqual(compare('sine=d=4.02,adelay=980:all=1').warnings,[])
    assert.deepEqual(compare('sine=d=0.1,apad=whole_dur=5'),padded.voiceSignal)
    console.log('Matched peak',baseline.peak,'trailing ms',padded.voiceSignal.trailingMs,'leading ms',delayed.leadingMs)
    const recompile=()=>{
      rmSync(cwd+'/manifest.json')
      saveDraft()
      run(true,'compile','.')
    }
    scene.anchor={source:'earthrise',quote:excerpt}
    recompile()
    assert.match(run(false,'review','.'),/Stale media/)
    rmSync(cwd+'/takes.json')
    run(true,'bind','.','--approved')
    const display=run(true,'review','.','--sources')
    assert.equal(display.trim(),'earth | earthrise | Phà đỏ ⛴ đã đến. �[31m�')
    assert(!run(true,'review','.','--text').includes('Phà đỏ'))
    const located=row().anchor
    assert.equal(located.source,'earthrise')
    assert.equal(located.status,'located')
    assert.equal(located.startByte,Buffer.byteLength('Bến tàu 🌊\n'))
    assert.equal(Buffer.from(note).subarray(located.startByte,located.endByte).toString(),scene.anchor.quote)
    assert(!JSON.stringify(row()).includes(scene.anchor.quote))
    writeFileSync(cwd+'/source.md','A blue ferry arrived.')
    assert.match(run(false,'review','.'),/No exact/)
    assert.match(run(false,'review','.','--sources'),/No exact/)
    writeFileSync(cwd+'/source.md',note+' More context.')
    assert.match(run(false,'review','.','--sources'),/Stale manifest/)
    assert.match(run(false,'review','.'),/Stale manifest/)
    recompile()
    assert.match(run(false,'review','.'),/Stale media/)
    writeFileSync(cwd+'/source.md',note)
    scene.anchor.quote='A red ferry left.'
    recompile()
    assert.match(run(false,'render','.'),/Stale media/)
    delete scene.anchor
    recompile()
    assert.match(run(false,'review','.'),/Stale media/)
    rmSync(cwd+'/takes.json')
    run(true,'bind','.','--approved')
    writeFileSync(cwd+'/earth.jpg','new bytes')
    assert.match(run(false,'render','.'),/Stale media/)
    assert.match(run(false,'review','.'),/Stale media/)
    tone('sine=d=3')
    assert.match(run(false,'render','.'),/Stale voice/)
    assert.match(run(false,'review','.'),/Stale voice/)
    assert.match(run(false,'review','.','--text'),/Stale voice/)
    assert.match(run(false,'review','.','--pace'),/Stale voice/)
    assert.match(run(false,'review','.','--captions'),/Stale voice/)
    assert.match(run(false,'review','.','--sounds'),/Stale voice/)
    assert.match(run(false,'review','.','--gaps'),/Stale voice/)
    scene.line='A different line.'
    saveDraft()
    assert.match(run(false,'render','.'),/Stale manifest/)
    assert.match(run(false,'review','.'),/Stale manifest/)
    rmSync(cwd+'/manifest.json')
    run(true,'compile','.')
    tone('sine=d=0.1,apad=whole_dur=5')
    assert.match(run(false,'render','.'),/Stale voice/)
  }
  console.log('Scene pipeline tests passed')
} finally {rmSync(cwd,{recursive:true,force:true})}
