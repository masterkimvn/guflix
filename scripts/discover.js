import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const read = n => JSON.parse(readFileSync(new URL('../'+n,import.meta.url),'utf8'));
const models=read('packs.json'), layouts=read('catalog.json'), profiles=read('video-profiles.json'), sounds=read('sound-effects.json');
const cards = read('asset-actions.json');
assert.equal(cards.version,1);
const modelById = new Map(models.items.map(x=>[x.id,x]));
const cardById = new Map();
for (const card of cards.cards) {
 const entry = modelById.get(card.id);
 assert(entry?.kind==='animated' && entry.sha256===card.sha256 && card.packVersion===models.version &&
   card.verification==='three-skinned-playback' && !cardById.has(card.id),'Stale or invalid action card: '+card.id);
 assert(Array.isArray(card.actions) && card.actions.length>0 && card.actions.length<=entry.clips &&
   card.actions.every(a=>/^[A-Za-z][A-Za-z0-9_ -]{0,79}$/.test(a.name) &&
     Number.isSafeInteger(a.durationMs) && a.durationMs>0) &&
   new Set(card.actions.map(a=>a.name.toLowerCase())).size===card.actions.length,'Invalid action rows: '+card.id);
 cardById.set(card.id,card);
}
const records=[
 ...Object.entries(profiles.profiles).map(([id,p])=>({kind:'profile',id,title:p.title,summary:p.goal,availability:'bundled',references:p.shots.map(s=>({layout:s.scene.layout,models:s.posters??[]})),guide:'docs/video/'+id+'.md'})),
 ...layouts.map(x=>({kind:'layout',id:x.id,title:x.topic,summary:x.use,availability:x.status,guide:'TEMPLATES.md'})),
 ...models.items.map(x=>({kind:x.format==='geojson'?'map':'model',id:x.id,title:x.id.replaceAll('/',' / '),summary:x.use,availability:'optional pack; installation not checked',tags:x.tags,pack:x.pack,license:x.license,format:x.format,source:x.page??x.source,guide:'ASSETS.md',
   ...(x.format==='glb'?{animated:x.kind==='animated',declaredClips:x.clips??0}:{}),
   ...(cardById.has(x.id)?{actionCard:cardById.get(x.id)}:{})})),
 ...sounds.sounds.map(x=>({kind:'sound',id:x.id,title:x.title,summary:x.category,availability:'bundled',tags:x.tags,path:x.path,license:x.license,source:x.source,guide:'SOUND_EFFECTS.md'})),
 ...sounds.scenes.map(s=>({kind:'sound-scene',id:s.id,title:s.title,summary:s.description,availability:'bundled',path:s.path,references:s.cues.map(x=>x.id),guide:'SOUND_EFFECTS.md'}))
];
const kinds=['profile','layout','model','map','sound','sound-scene'];
const byKey=new Map(records.map(x=>[x.kind+':'+x.id,x]));
const norm=x=>String(x??'').toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/đ/g,'d').replace(/[-_/]+/g,' ');
const words=x=>norm(x).trim().split(/\s+/).filter(Boolean);
function query(value,kind,limit,license,action){
 const tokens=words(value), q=tokens.join(' ');
 return records.filter(x=>(!kind||x.kind===kind)&&(!license||x.license?.toLowerCase()===license)&&
   (!action||x.actionCard?.actions.some(a=>norm(a.name)===action))).map(x=>{
  const id=norm(x.id), title=norm(x.title), text=norm([x.id,x.title,x.summary,x.tags,x.pack,x.format,x.actionCard?.actions.map(a=>a.name).join(' ')].join(' '));
  return {x,score:tokens.every(t=>text.includes(t))?(q&&id===q?200:q&&title===q?160:1)+8*tokens.filter(t=>id.includes(t)).length+4*tokens.filter(t=>title.includes(t)).length:0};
 }).filter(y=>y.score).sort((a,b)=>b.score-a.score || a.x.kind.localeCompare(b.x.kind)||a.x.id.localeCompare(b.x.id)).slice(0,limit).map(y=>y.x);
}
const [op='help',...args]=process.argv.slice(2);
try{
 if(op==='check'){
  assert.equal(byKey.size,records.length);for(const k of kinds)assert(records.some(x=>x.kind===k),k);
  for(const s of sounds.scenes)for(const c of s.cues)assert(byKey.has('sound:'+c.id));
  for(const p of Object.values(profiles.profiles))for(const s of p.shots)for(const id of s.posters??[])assert(byKey.has('model:'+id),id);
  assert.equal(query('food/apple','model',1)[0].id,'food/apple');
  assert(query('mưa','sound',5).some(x=>x.id==='rain-window'));
  for (const [id,card] of cardById) for (const a of card.actions)
   assert(query(id.split('/').at(-1)+' '+a.name,'model',10).some(x=>x.id===id));
  assert(query('','model',100,undefined,'walk').every(x=>x.actionCard?.actions.some(a=>norm(a.name)==='walk')));
  assert.equal(query('','model',1,undefined,'never reviewed action').length,0);
  assert.deepEqual(query('fox','model',10,undefined,'walk').map(x=>x.id),['animals/fox']);
  assert.deepEqual(query('fox','model',10,undefined,'attack'),[]);
  assert(!Object.hasOwn(byKey.get('model:food/apple'),'actionCard'));
  console.log(records.length+' catalog records checked across '+kinds.length+' kinds');
 } else if(op==='show'){
   if(args.length!==2||!byKey.has(args.join(':')))throw Error('Usage: discover show KIND ID (exact catalog ID)');
   console.log(JSON.stringify(byKey.get(args.join(':')),null,2));
 } else if(op==='search'){
   let kind, license, action, limit=12, json=false;const q=[];
   for(let i=0;i<args.length;i++){
    if(args[i]==='--kind'){kind=args[++i];if(!kinds.includes(kind))throw Error('Unknown kind: '+kind);}
    else if(args[i]==='--license'){license=args[++i]?.trim().toLowerCase();if(!license||license.startsWith('--'))throw Error('Expected license ID');}
    else if(args[i]==='--limit'){limit=Number(args[++i]);if(!Number.isInteger(limit)||limit<1||limit>100)throw Error('Limit must be 1–100');}
    else if(args[i]==='--action'){
     const value=args[++i]; if(!value?.trim()||value.startsWith('--'))throw Error('Expected exact verified action name');
     action=words(value).join(' ');
    }
    else if(args[i]==='--json')json=true;
    else if(args[i].startsWith('--'))throw Error('Unknown option: '+args[i]);
    else q.push(args[i]);
   }
   if(!q.length&&!kind&&!action)throw Error('Provide words or --kind');
   const found=query(q.join(' '),kind,limit,license,action);
   if(json)console.log(JSON.stringify(found,null,2));
   else if(found.length)for(const x of found) console.log([x.kind,x.id,x.title,x.availability,x.summary].join('\t'));
   else console.log('No matches. Try fewer words or a different --kind.');
 }else {
   console.log('npm run discover -- search WORDS [--kind '+kinds.join('|')+'] [--license ID] [--action NAME] [--limit N] [--json]\nnpm run discover -- show KIND ID\nnpm run discover -- check');
   if(op!=='help')process.exitCode=1;
 }
}catch(e){console.error(e.message);process.exitCode=1;}
