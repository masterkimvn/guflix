#!/usr/bin/env node
import {cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const root=fileURLToPath(new URL('../',import.meta.url));
const manifest=JSON.parse(readFileSync(resolve(root,'package.json'),'utf8'));
const [op='help',...args]=process.argv.slice(2);
try{
 if(op==='--version'||op==='-v')console.log(manifest.version);
 else if(op==='captions'){
  const result=spawnSync(process.execPath,[resolve(root,'scripts/captions.js'),...args],{stdio:'inherit'});
  if(result.error)throw result.error;
  process.exitCode=result.status??1;
 }
 else if(op==='scene'||op==='cues'||op==='qa'){
  const result=spawnSync(process.execPath,[resolve(root,op==='scene'?'scripts/scene.js':'scripts/review.js'),...(op==='scene'?[]:[op]),...args],{stdio:'inherit'});
  if(result.error)throw result.error;
  process.exitCode=result.status??1;
 }
 else if(op==='init'){
  if(args.length!==1||!/^[a-z][a-z0-9-]{1,62}$/i.test(args[0]))throw Error('Choose a new folder name: guflix init my-film');
  const dest=resolve(args[0]);if(existsSync(dest))throw Error('Folder already exists: '+dest);
  const stage=mkdtempSync(resolve('.guflix-init-'));
  try{
   const dirs=new Set(['src','scripts','docs','examples','licenses']);
   const explicit=new Set(['LICENSE','package.json','npm-shrinkwrap.json','catalog.json','packs.json','asset-actions.json','sfx-pack.json','sound-effects.json','video-profiles.json']);
   for(const e of readdirSync(root,{withFileTypes:true})){
    if(e.isDirectory()&&dirs.has(e.name)||e.isFile()&&(explicit.has(e.name)||e.name.endsWith('.md'))){
      cpSync(resolve(root,e.name),resolve(stage,e.name),{recursive:true,errorOnExist:true,force:false});
    }
   }
   if(existsSync(dest))throw Error('Folder appeared while initializing');
   renameSync(stage,dest);
  } finally {rmSync(stage,{recursive:true,force:true});}
  console.log('Created '+args[0]+'. Next: cd '+args[0]+' && npm ci && npm run setup');
 }else if(op==='discover'||op==='sfx'&&['help','search','check','scenes','plan','pack'].includes(args[0]??'help')){
  const child=spawnSync(process.execPath,[resolve(root,'scripts',op+'.js'),...args],{cwd:op==='sfx' && args[0]==='pack'?process.cwd():root,stdio:'inherit'});
  if(child.error)throw child.error; process.exitCode=child.status??1;
 } else if(op==='help'||op==='--help') {
  console.log('GUFLIX '+manifest.version+'\nguflix discover search QUERY [--json]\nguflix sfx search QUERY\nguflix sfx pack --help\nguflix init my-film\nguflix scene help\nguflix scene plan DIR\nguflix scene review DIR [--text|--pace|--captions|--sounds [--check-carry]|--gaps|--sources [--scene ID]]\nguflix scene still DIR --scene ID [--frame N] [--portrait]\nguflix scene render DIR [--scene ID] [--portrait]\nguflix scene mix-report BUILD_DIR\nguflix scene word-timing DIR WORDS.json\nguflix cues BRIEF SHEET [--voice FILE] [--srt NEW_FILE]\nguflix captions INPUT.srt [--duration SECONDS] [--max-cps N] [--max-line N] [--vtt NEW_FILE.vtt] [--video INPUT.mp4 --mux NEW_FILE.mp4] [--retime CUE:START_MS:END_MS --srt NEW_FILE.srt]\nguflix qa VIDEO [--aspect W:H] [--duration SEC] [--frames N] [--require-audio] [--voice FILE]\nRun authoring, rendering and audio browsing in an initialized project.');
 } else throw Error('Unknown command. Run guflix --help; render and browse inside your project.');
}catch(e){console.error(e.message);process.exitCode=1;}
