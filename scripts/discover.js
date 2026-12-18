import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const read = n => JSON.parse(readFileSync(new URL('../'+n,import.meta.url),'utf8'));
const models=read('packs.json'), layouts=read('catalog.json'), profiles=read('video-profiles.json'), sounds=read('sound-effects.json');
const records=[
 ...Object.entries(profiles.profiles).map(([id,p])=>({kind:'profile',id,title:p.title,summary:p.goal,availability:'bundled',references:p.shots.map(s=>({layout:s.scene.layout,models:s.posters??[]})),guide:'docs/video/'+id+'.md'})),
 ...layouts.map(x=>({kind:'layout',id:x.id,title:x.topic,summary:x.use,availability:x.status,guide:'TEMPLATES.md'})),
 ...models.items.map(x=>({kind:x.format==='geojson'?'map':'model',id:x.id,title:x.id.replaceAll('/',' / '),summary:x.use,availability:'optional pack; installation not checked',tags:x.tags,pack:x.pack,license:x.license,format:x.format,source:x.page??x.source,guide:'ASSETS.md'})),
 ...sounds.sounds.map(x=>({kind:'sound',id:x.id,title:x.title,summary:x.category,availability:'bundled',tags:x.tags,path:x.path,license:x.license,source:x.source,guide:'SOUND_EFFECTS.md'})),
 ...sounds.scenes.map(s=>({kind:'sound-scene',id:s.id,title:s.title,summary:s.description,availability:'bundled',path:s.path,references:s.cues.map(x=>x.id),guide:'SOUND_EFFECTS.md'}))
];
const kinds=['profile','layout','model','map','sound','sound-scene'];
const byKey=new Map(records.map(x=>[x.kind+':'+x.id,x]));
const norm=x=>String(x??'').toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/đ/g,'d').replace(/[-_/]+/g,' ');
const words=x=>norm(x).trim().split(/\s+/).filter(Boolean);
function query(value,kind,limit,license){
 const tokens=words(value), q=tokens.join(' ');
 return records.filter(x=>(!kind||x.kind===kind)&&(!license||x.license?.toLowerCase()===license)).map(x=>{
  const id=norm(x.id), title=norm(x.title), text=norm([x.id,x.title,x.summary,x.tags,x.pack,x.format].join(' '));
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
  console.log(records.length+' catalog records checked across '+kinds.length+' kinds');
 } else if(op==='show'){
   if(args.length!==2||!byKey.has(args.join(':')))throw Error('Usage: discover show KIND ID (exact catalog ID)');
   console.log(JSON.stringify(byKey.get(args.join(':')),null,2));
 } else if(op==='search'){
   let kind, license, limit=12, json=false;const q=[];
   for(let i=0;i<args.length;i++){
    if(args[i]==='--kind'){kind=args[++i];if(!kinds.includes(kind))throw Error('Unknown kind: '+kind);}
    else if(args[i]==='--license'){license=args[++i]?.trim().toLowerCase();if(!license||license.startsWith('--'))throw Error('Expected license ID');}
    else if(args[i]==='--limit'){limit=Number(args[++i]);if(!Number.isInteger(limit)||limit<1||limit>100)throw Error('Limit must be 1–100');}
    else if(args[i]==='--json')json=true;
    else if(args[i].startsWith('--'))throw Error('Unknown option: '+args[i]);
    else q.push(args[i]);
   }
   if(!q.length&&!kind)throw Error('Provide words or --kind');
   const found=query(q.join(' '),kind,limit,license);
   if(json)console.log(JSON.stringify(found,null,2));
   else if(found.length)for(const x of found) console.log([x.kind,x.id,x.title,x.availability,x.summary].join('\t'));
   else console.log('No matches. Try fewer words or a different --kind.');
 }else {
   console.log('npm run discover -- search WORDS [--kind '+kinds.join('|')+'] [--license ID] [--limit N] [--json]\nnpm run discover -- show KIND ID\nnpm run discover -- check');
   if(op!=='help')process.exitCode=1;
 }
}catch(e){console.error(e.message);process.exitCode=1;}
