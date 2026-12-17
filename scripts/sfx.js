import { readFileSync as read, writeFileSync as write, mkdirSync as mkdir } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
const root = fileURLToPath(new URL('../', import.meta.url));
const catalog = JSON.parse(read(resolve(root, 'sound-effects.json')));
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd');
const indexed = x => norm([x.id,x.title,x.category,x.tags].join(' '));
const escape = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sha = b => createHash('sha256').update(b).digest('hex');
const asset = p => {
  assert(/^docs\/media\/sfx\/[a-z-]+\.ogg$/.test(p), 'Unexpected SFX path');
  return read(resolve(root,p));
};
const [cmd='help',...args] = process.argv.slice(2);
const rows = catalog.sounds;
const idMap = new Map(rows.map(x=>[x.id,x]));
const matches = query => {
  const tokens=norm(query).trim().split(/\s+/).filter(Boolean);
  return rows.filter(x=>tokens.every(t=>indexed(x).includes(t)));
};
if (cmd==='pack') {
  const child=spawnSync('python3',[resolve(root,'scripts/sfxpack.py'),...args],{stdio:'inherit'});
  if(child.error) console.error('Python 3.11+ is required for the optional SFX v2 pack.');
  process.exitCode=child.status??1;
} else if (cmd==='search') {
  const hits = matches(args.join(' '));
  for (const x of hits) console.log(x.id+'\t'+x.title+'\t'+x.category+'\t'+x.duration_s+'s\t'+x.path);
  if (!hits.length) { console.error('No matches. Try rain, metal, hand or npm run sfx -- browse.'); process.exitCode=1; }
} else if (cmd==='scenes') {
  for(const x of catalog.scenes) console.log(x.id+'\t'+x.title+'\t'+x.description);
} else if (cmd==='plan') {
  const s=catalog.scenes.find(x=>x.id===args[0]);
  if (!s) { console.error('Unknown scene. Run npm run sfx -- scenes.'); process.exitCode=1; }
  else console.log(JSON.stringify({...s,cues:s.cues.map(c=>({...c,path:idMap.get(c.id).path,source:idMap.get(c.id).source}))},null,2));
} else if (cmd==='check') {
  assert.equal(idMap.size,rows.length,'Duplicate ID');
  const verify = x => {
    const b=asset(x.path); assert.equal(b.subarray(0,4).toString(),'OggS'); assert.equal(sha(b),x.sha256);
  };
  for(const x of rows){assert(x.license==='CC0-1.0');verify(x);}
  const sceneIds=new Set();
  for(const s of catalog.scenes){
    assert(!sceneIds.has(s.id));sceneIds.add(s.id);
    assert(s.duration>0);verify(s.demo);
    for(const c of s.cues)assert(idMap.has(c.id)&&c.at>=0&&c.at<s.duration&&c.gain>0&&c.gain<=1);
  }
  assert(matches('mưa').some(x=>x.id==='rain-window'));
  console.log(rows.length+' effects and '+catalog.scenes.length+' audible scenes verified');
} else if (cmd==='browse') {
  const uri = p => 'data:audio/ogg;base64,'+asset(p).toString('base64');
  const categories = [...new Set(rows.map(x=>x.category))].sort();
  const cards = rows.map(x=>'<article class="effect" data-cat="'+escape(x.category)+'" data-q="'+escape(indexed(x))+'"><strong>'+escape(x.title)+'</strong><small>'+escape(x.id+' · '+x.category+' · '+x.duration_s+'s')+'</small><audio controls preload="none" src="'+uri(x.path)+'"></audio><code>'+escape(x.path)+'</code><small>'+escape(x.author+' · '+x.license)+'</small></article>').join('');
  const demo = catalog.scenes.map(x=>'<article><strong>'+escape(x.title)+'</strong><p>'+escape(x.description)+'</p><audio controls preload="none" src="'+uri(x.demo.path)+'"></audio><small>'+escape(x.cues.map(c=>c.at+'s '+c.id).join(' · '))+'</small></article>').join('');
  const html='<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>GUFLIX Sound Library</title><style>body{font:16px system-ui;background:#0e111c;color:#f2f2f8;padding:2rem;max-width:950px;margin:auto}h1{color:#ffac70}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(245px,1fr));gap:12px}article{background:#202537;padding:1rem;border-radius:12px}article[hidden]{display:none}small,code{display:block;overflow-wrap:anywhere;margin:.4rem 0;color:#cdd5ec}audio{width:100%;height:40px}input,select{font:inherit;padding:.55rem;margin:.4rem}.label{margin-bottom:1rem}</style><h1>GUFLIX Sound Library</h1><p>Local sound effects. Search English or Vietnamese, audition with one click, then copy the file path into your sound cue sheet.</p><h2>Scene demos</h2><section>'+demo+'</section><h2>Find a sound</h2><div class="label"><label>Search <input id="q" placeholder="rain, kim loại, hand"></label><label>Category <select id="cat"><option value="">All</option>'+categories.map(x=>'<option>'+escape(x)+'</option>').join('')+'</select></label><span id="count" role="status"></span></div><section>'+cards+'</section><script>const q=document.querySelector("#q"), cat=document.querySelector("#cat"), count=document.querySelector("#count"), cards=[...document.querySelectorAll(".effect")];function filter(){const tokens=q.value.toLowerCase().normalize("NFD").replace(/\\p{M}/gu,"").replace(/đ/g,"d").trim().split(/\\s+/).filter(Boolean); let n=0; for(const c of cards){c.hidden=!(tokens.every(t=>c.dataset.q.includes(t))&&(!cat.value||c.dataset.cat===cat.value));if(!c.hidden)n++;}count.textContent=n+" sounds";}q.addEventListener("input",filter);cat.addEventListener("change",filter);document.addEventListener("play",e=>{for(const a of document.querySelectorAll("audio"))if(a!==e.target)a.pause();},true);filter();</script>';
  mkdir(resolve(root,'dist'),{recursive:true});write(resolve(root,'dist/sound-effects.html'),html);
  console.log('Open dist/sound-effects.html (works offline)');
} else {
  console.log('npm run sfx -- search QUERY | browse | scenes | plan SCENE | check | pack --help');
  if(cmd!=='help')process.exitCode=1;
}
