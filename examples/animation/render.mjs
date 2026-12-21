import path from 'node:path';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {createRequire} from 'node:module';
import {once} from 'node:events';
import {fileURLToPath} from 'node:url';
import {spawn,execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const [name='truce',out=path.resolve('local/'+name+'.mp4'), mode,times]=process.argv.slice(2);
assert(['truce','banners'].includes(name),'Choose truce or banners');
const req=createRequire(path.resolve(process.env.GUFLIX_PACKAGE||'package.json'));
const pup=req('puppeteer-core');
const here=path.dirname(fileURLToPath(import.meta.url));
const output=path.resolve(out);await mkdir(path.dirname(output),{recursive:true});
const clean=path.join(path.dirname(output),'.'+name+'-score.wav');
const samples=times===undefined?[13.6,13.8,14,14.2,14.4]:times.split(',').map(x=>x.trim()?Number(x):NaN);
if(mode==='contact'||mode==='camera'){
 assert(name==='truce' && samples.length<=60 && samples.every((t,i)=>t>=0 && t<21 && (!i||t>samples[i-1])),
   'Use truce with up to 60 increasing seconds in [0,21)');
}else if(mode!=='stills')execFileSync('python3',[path.join(here,'sound.py'),name,clean]);
const server=createServer(async(req,res)=>{
 try{const u=new URL(req.url,'http://127.0.0.1'), f=u.pathname==='/'?'index.html':u.pathname==='/bundle.js'?'bundle.js':null;if(!f)return res.writeHead(404).end();res.setHeader('content-type',f.endsWith('js')?'text/javascript':'text/html');res.end(await readFile(path.join(here,f)))}catch{res.writeHead(500).end()}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser,ff;
try{
 const exe=process.env.HYPERFRAMES_BROWSER_PATH||execFileSync('which',['chromium'],{encoding:'utf8'}).trim()
 browser=await pup.launch({executablePath:exe,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage',...(process.env.STUDIO_CONTAINER==='1'?['--no-sandbox']:[])]});
 const p=await browser.newPage();await p.setViewport({width:960,height:540});
 const err=[];p.on('pageerror',e=>err.push(e.message));
 const open=async (aspect='landscape')=>{
   await p.setViewport(aspect==='portrait'?{width:540,height:960}:{width:960,height:540});
   await p.goto('http://127.0.0.1:'+server.address().port+'/?scene='+name+'&aspect='+aspect,{waitUntil:'load'});
   await p.waitForFunction(()=>window.demoReady===true);
 };
 if(mode!=='camera')await open();
 if(mode==='camera'){
   const prefix=output.replace(/\.mp4$/,'');
   const rows=[],framing=[];
   for(const aspect of ['landscape','portrait']){
     await open(aspect);
     framing.push({aspect,...await p.evaluate(()=>window.followFraming())});
     const capture=t=>p.evaluate(t=>({jpg:window.draw(t,'follow'),pose:window.contact}),t);
     let first;
     for(const t of samples){
       const frame=await capture(t);
       first??=frame;
       const file=prefix+'-'+aspect+'-'+t+'.jpg';
       await writeFile(file,Buffer.from(frame.jpg,'base64'));
       rows.push({...frame.pose,aspect,file:path.basename(file)});
     }
     assert.deepEqual(await capture(samples[0]),first,'Follow view changed after seek');
   }
   await writeFile(prefix+'.json',JSON.stringify(rows,null,2)+'\n');
   await writeFile(prefix+'-framing.json',JSON.stringify(framing,null,2)+'\n');
   console.log(prefix+'.json');
 }else if(mode==='contact'){
   const prefix=output.replace(/\.mp4$/,'');
   const capture=(t,view)=>p.evaluate((t,view)=>({jpg:window.draw(t,view),pose:window.contact}),t,view);
   const rows=[];
   for(const t of samples){
     for(const view of ['production','side']){
       const {jpg,pose}=await capture(t,view);
       assert(pose?.view===view,'Rebuild the animation bundle');
       const file=prefix+'-'+view+'-'+t+'.jpg';
       await writeFile(file,Buffer.from(jpg,'base64'));
       rows.push({...pose,file:path.basename(file)});
     }
   }
   const replay=await capture(samples[0],'production');
   const {file,...first}=rows[0];
   assert.deepEqual(replay.pose,first,'Pose changed after seek');
   await writeFile(prefix+'.json',JSON.stringify(rows,null,2)+'\n');
   console.log(prefix+'.json');
 }else if(mode==='stills'){
   for(const t of [2.2,6.2,9.9,12.8,17.5,20.7]){
    const v=await p.evaluate(t=>window.draw(t),t);await writeFile(output.replace(/\.mp4$/,'')+'-'+t+'.jpg',Buffer.from(v,'base64'))
   }
 }else{
  const fps=24, n=fps*21;
  ff=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0','-i',clean,'-c:v','libx264','-crf','23','-preset','fast','-pix_fmt','yuv420p','-c:a','aac','-b:a','96k','-movflags','+faststart','-t','21',output],{stdio:['pipe','inherit','inherit']});
  const finished=once(ff,'close');
  for(let i=0;i<n;i++){
   const v=await p.evaluate(t=>window.draw(t),i/fps);
   if(!ff.stdin.write(Buffer.from(v,'base64')))await once(ff.stdin,'drain');
   if(i%126===0)console.log(name,i+'/'+n)
  }
  ff.stdin.end();assert.equal((await finished)[0],0,'FFmpeg failed');console.log(output);
 }
 assert.deepEqual(err,[]);
}finally{if(ff&&ff.exitCode===null)ff.kill();if(browser)await browser.close();server.close()}
