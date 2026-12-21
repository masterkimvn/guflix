import {gazeBeat, propTransfer} from '../../src/acting.js';
import {orbitPath} from '../../src/camerapath.js';
// Original procedural GUFLIX showcase. All scene motion is computed from absolute time.
import * as T from 'three'
const params=new URLSearchParams(location.search)
const portrait=params.get('aspect')==='portrait'
const W=portrait?540:960,H=portrait?960:540
const scenario=params.get('scene')==='truce'?'truce':'banners'
const winter=scenario==='truce'
const renderer=new T.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true})
renderer.setSize(W,H);renderer.setPixelRatio(1);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=winter?1.02:1.13
const screen=document.querySelector('canvas');screen.width=W;screen.height=H
const ctx=screen.getContext('2d',{alpha:false})
const scene=new T.Scene()
scene.background=new T.Color(winter?0x162238:0x391d4a)
scene.fog=new T.FogExp2(winter?0x283a54:0x523158,winter?.031:.036)
const cam=new T.PerspectiveCamera(36,W/H,.07,130)
const hem=new T.HemisphereLight(winter?0xb0c9ff:0xffc591,winter?0x625a60:0x542147,2.08);scene.add(hem)
const key=new T.DirectionalLight(winter?0xf7d5ac:0xffb17e,winter?2.3:2.55);key.position.set(-5,13,8);scene.add(key)
const rim=new T.DirectionalLight(winter?0x9ec5ff:0x88aaff,1.9);rim.position.set(3,5,-9);scene.add(rim)
const M=(c)=>new T.MeshStandardMaterial({color:c,roughness:.84})
const skins=[M(0xe8ae81),M(0xaf765b),M(0xde9977),M(0x8a5c50)]
const dark=M(0x282032), metal=M(winter?0x4d546a:0x7d605d), snow=M(winter?0xb4c9e1:0xad6776), ridge=M(winter?0x38496a:0x633957)
const deep=M(winter?0x192b43:0x492948), wood=M(0x81504c), lightM=new T.MeshBasicMaterial({color:winter?0xffcd83:0xffb75b})
const colors=winter?[M(0x727f9b),M(0x596d65)]:[M(0xca5b67),M(0x549ab9)]
const accents=winter?[M(0xdb9d67),M(0x93a483)]:[M(0xf3a85d),M(0x8cd6d5)]
const geo={
 box:new T.BoxGeometry(1,1,1),ball:new T.SphereGeometry(1,14,10),peg:new T.CylinderGeometry(.83,1,1,12),
 cone:new T.ConeGeometry(1,1,8), disc:new T.CylinderGeometry(1,1,.16,16),rock:new T.IcosahedronGeometry(1,0)
}
const C=t=>Math.max(0,Math.min(1,t)),S=(a,b,t)=>{const u=C((t-a)/(b-a));return u*u*(3-2*u)}, V=(x,y,z)=>new T.Vector3(x,y,z)
function mesh(type,m,x=0,y=0,z=0,sx=1,sy=sx,sz=sx,g=scene){
 const o=new T.Mesh(geo[type],m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);g.add(o);return o;
}
function seeded(k){let q=Math.sin(k*93.41+12.77)*56465.757;return q-Math.floor(q)}
function chain(g,x,y,z){const a=new T.Group();a.position.set(x,y,z);g.add(a);return a}
mesh('box',deep,0,-.39,0,78,.57,70)
mesh('box',snow,0,-.115,0,58,.23,49)
for(let i=0;i<65;i++){
 const x=seeded(i+3)*64-32,z=-3-seeded(i+34)*43,h=1+seeded(i+121)*6;
 if(z>-12&&Math.abs(x)<8) continue;
 const o=mesh('rock',i%4?snow:ridge,x,h*.07,z,1.2+h,h*.48,1.5+h*.47);o.rotation.set(.1,seeded(i+13)*5,.16);
}
for(let i=0;i<27;i++){
 const x=seeded(i+539)*31-15.5,z=seeded(i+933)*23-13,h=.15+seeded(i+1456)*.7;
 if(Math.abs(x)<5.4&&Math.abs(z)<5)continue;
 mesh('rock',i%2?ridge:snow,x,.04,z,h,h*.47,h*.48).rotation.y=i*2;
}
if(winter){
 for(let i=0;i<27;i++){
  const x=seeded(i+404)*60-30,z=-9-seeded(i+431)*26,h=1.4+seeded(i+432)*3.5;
  if(Math.abs(x)<3&&z>-14)continue;
  mesh('peg',wood,x,h*.28,z,h*.08,h*.65,h*.075);
  for(let j=0;j<3;j++)mesh('cone',j===2?snow:ridge,x,h*(.43+j*.19),z,h*(.28-j*.042),h*.58,h*(.27-j*.04))
 }
}else{
 for(let i=0;i<11;i++)mesh('box',ridge,0,.42+i*.083,-6-i*.59,7+i*.28,.88+i*.16,.52);
 const gate=new T.Group();gate.position.set(0,0,-9);scene.add(gate)
 for(const x of [-3.25,3.25]){
  mesh('box',ridge,x,2.1,0,1.3,4.1,1.34,gate);mesh('box',wood,x,4.29,0,1.65,.45,1.49,gate);
 }
 mesh('box',ridge,0,4.6,0,6.7,1.15,1.34,gate);mesh('box',wood,0,5.2,0,7.2,.25,1.6,gate)
 for(let i=0;i<13;i++)mesh('box',snow,(i-6)*.52,5.47,0,.22,.45,1.06,gate)
}
const pieces=[];
function figure(i,side,isHero=false){
 const parent=new T.Group();scene.add(parent);const root=chain(parent,0,0,0);
 const s=isHero?1.13:.8+seeded(i+975)*.27;root.scale.setScalar(s)
 const coat=colors[side], cloth=accents[side];
 mesh('ball',coat,0,1.03,0,.37,.50,.25,root)
 mesh('box',cloth,0,1.27,.17,.46,.13,.19,root)
 const head=chain(root,0,1.48,.02)
 mesh('ball',skins[i%4],0,1.60-1.48,.033-.02,.274,.306,.247,head)
 mesh('ball',metal,0,1.79-1.48,-.01-.02,.292,.186,.25,head)
 mesh('disc',cloth,0,1.681-1.48,.097-.02,.295,.07,.205,head)
 const arms=[-1,1].map(sign=>{
  const a=chain(root,sign*.331,1.28,0);mesh('peg',coat,0,-.22,0,.106,.49,.103,a)
  const b=chain(a,0,-.43,0);mesh('ball',skins[i%4],0,-.055,.034,.099,.105,.084,b);return {a,b}
 })
 const legs=[-1,1].map(sign=>{
  const a=chain(root,sign*.16,.78,0)
  mesh('peg',dark,0,-.26,0,.115,.49,.11,a);mesh('ball',metal,0,-.665,.08,.141,.101,.20,a);return a
 })
 const eyesY=1.625+(i%2)*.01
 for(const x of [-.093,.093])mesh('ball',dark,x,eyesY-1.48,.251-.02,.022,.032,.014,head)
 const sh=new T.Mesh(new T.CircleGeometry(.34,18),new T.MeshBasicMaterial({color:winter?0x385272:0x63304e,transparent:true,opacity:.25,depthWrite:false}));
 sh.rotation.x=-Math.PI/2;sh.position.y=.009;sh.scale.set(1,.65,1);parent.add(sh)
 let shield=null
 if(!winter){
  shield=chain(root,0,1.055,.39)
  const a=mesh('disc',cloth,0,0,0,.32,1,.34,shield);a.rotation.x=Math.PI/2
  const b=mesh('disc',coat,0,0,.093,.24,.23,.25,shield);b.rotation.x=Math.PI/2
  mesh('ball',metal,0,0,.134,.064,.061,.039,shield)
 }
 const p={parent,root,head,arms,legs,shield,side,i,isHero,s};pieces.push(p);return p
}
const rows=winter?3:17
for(let si=0;si<2;si++){
 for(let j=0;j<rows;j++)figure(si*rows+j,si,j===0);
}
const clothGeo=new T.PlaneGeometry(1.37,.91,12,5);clothGeo.translate(.69,1.72,0)
const flags=[]
for(let i=0;i<2;i++){
 const g=new T.Group();scene.add(g)
 mesh('peg',wood,0,1.08,0,.042,2.17,.04,g)
 mesh('ball',lightM,0,2.15,0,.074,.075,.075,g)
 const f=new T.Mesh(clothGeo.clone(),new T.MeshStandardMaterial({color:i?(winter?0x81a0a5:0x65aace):(winter?0xcd9566:0xe77872),side:T.DoubleSide,roughness:.86}))
 g.add(f);flags.push({g,f})
}
// One lantern, two hand anchors. Animate the transfer without detaching it mid-shot.
let lantern;
if(winter){
 const heroes=pieces.filter(p=>p.isHero);
 const prop=new T.Group();scene.add(prop);
 const w=1.04;
 mesh('box',wood,0,-.17,0,.24*w,.05,.25*w,prop);
 mesh('box',lightM,0,-.055,0,.15*w,.18,.15*w,prop);
 mesh('cone',wood,0,.073,0,.154,.10,.154,prop);
 for(const x of [-.082,.082])for(const z of [-.082,.082])mesh('box',wood,x,-.05,z,.023,.22,.023,prop);
 const L=new T.PointLight(0xffac58,28,5.7,1.75);L.position.set(0,-.05,0);prop.add(L);
 const from=chain(heroes[0].arms[1].b,0,-.089,.11);
 const to=chain(heroes[1].arms[0].b,0,-.089,.11);
 lantern={prop,from,to,L,heroes};
}
const particlesMat=new T.PointsMaterial({color:winter?0xe6eaff:0xffd7a5,size:winter?.075:.105,transparent:true,opacity:winter?.73:.72,depthWrite:false,sizeAttenuation:true})
const pp=new T.BufferGeometry(), a=new Float32Array(360*3)
pp.setAttribute('position',new T.BufferAttribute(a,3));scene.add(new T.Points(pp,particlesMat))
const impulse=(t)=>Math.max(0,Math.sin(Math.PI*(S(8.4,9.12,t)-S(10.45,12.5,t))));
function pose(p,t){
 const {parent,root,head,arms,legs,shield,side,i,isHero}=p, j=i%rows,sign=side?1:-1
 head.rotation.set(0,0,0)
 if(winter){
  let w=S(isHero?4.5:5.4,11.6,t);if(!isHero)w*=.53
  const close=isHero?.31*(S(11.73,13.20,t)-S(14.55,16.35,t)):0;
  parent.position.set(sign*(3.85+j*.8-(isHero?3.01:1.70)*w-close),0,j===0?0:-j*1.550)
  parent.rotation.y=-sign*(Math.PI/2-.15*S(9,13,t))
  const walk=(S(4.5,5.25,t)-S(10.95,11.64,t))*(isHero?1:.41);
  const beat=Math.sin(t*9.5+i*1.29)*walk
  root.position.y=.083*Math.abs(beat);root.rotation.x=.075*walk
  legs[0].rotation.x=.55*beat;legs[1].rotation.x=-.55*beat
  const offer=S(11.7,13.65,t)-S(14.13,15.04,t)
  const reach=S(12.05,13.74,t)-S(14.47,16.0,t)
  const received=S(13.94,14.53,t)
  arms[0].a.rotation.x=-.30*beat-(isHero&&side?1.24*reach+.40*received:0)
  arms[1].a.rotation.x=isHero&&!side?-.62-.17*Math.sin(t*3+i)*walk-1.02*offer+.42*received:-.30*beat
  if(isHero&&!side)arms[1].a.rotation.z=.17*offer
  if(isHero&&side)arms[0].a.rotation.z=-.16*reach
 }else{
  const wait=.012*Math.sin(i*3.5+t)
  const approach=S(3.25+j*.022,8.97+j*.04,t), rebound=S(9.0,9.44,t)-S(9.48,11.6,t)
  const dance=(S(3.38,4.5,t)-S(8.78,9.4,t))*(1+.013*j), wobble=Math.sin(t*11+i*.55)
  const scatter=S(14.1,19.9,t)
  const lines=Math.floor(j/5),column=j%5
  const x=sign*(5.85+lines*.96-column*.09-(4.8+lines*.12)*approach+(.33+j*.018)*rebound+(isHero?1.0:2.1+j*.067)*scatter)
  parent.position.set(x,0,(column-2)*1.18+(side?.36:-.01)+wait)
  parent.rotation.y=-sign*(Math.PI/2)+.10*Math.sin(t*2+i)*(dance+.16)
  root.position.set(0,.10*Math.abs(wobble)*dance,0)
  root.rotation.x=.16*dance-.20*rebound+.12*Math.sin((t-9)*5+i)*impulse(t)
  root.rotation.z=.03*Math.sin(t*7+i)*dance+.098*Math.sin(t*4+i)*impulse(t)
  legs[0].rotation.x=.73*wobble*dance;legs[1].rotation.x=-.73*wobble*dance
  arms[0].a.rotation.x=-.15-.44*dance*wobble-.48*impulse(t)
  arms[1].a.rotation.x=-.24+.44*dance*wobble-.45*impulse(t)
  shield.position.set(.03+.04*wobble*dance,1.045+.06*dance,.38+.16*impulse(t));shield.rotation.x=-.07+.1*rebound
 }
}
function camAt(t){
 let v,target
 if(winter){
  if(t<4.3){let p=S(0,4.3,t);v=V(-8+2*p,4.6-.7*p,14-3.1*p);target=V(-.2,.70,0)}
  else if(t<12.2){let p=S(4.3,12.2,t);v=V(-6.9+7.8*p,2.6+.44*p,6.35+1.25*p);target=V(-.1,.96,0)}
  else if(t<16.3){let p=S(12.2,16.3,t);v=V(.27+2.65*p,1.73+.51*p,4.2+1.05*p);target=V(0,1.1,0)}
  else{let p=S(16.3,21,t);v=V(4.7+1.6*p,3.9+2.1*p,9+3.15*p);target=V(0,.77,-.6)}
 }else{
  if(t<4){let p=S(0,4,t);v=V(-11.2+4.2*p,5.9-.95*p,17-3.6*p);target=V(0,1.0,-1.2)}
  else if(t<8.6){let p=S(4,8.6,t);v=V(-7.2+7.6*p,2.1+.71*p,5.1+1.65*p);target=V(0,.97,-.7)}
  else if(t<12.2){let p=S(8.6,12.2,t),q=(S(8.65,9.0,t)-S(9.0,10.15,t))*.1*Math.sin(t*43);v=V(2.2+2.98*p+q,2.82+1.5*p,8.18+1.96*p);target=V(q,1.1,-.7)}
  else if(t<16.7){let p=S(12.2,16.7,t);v=V(-3.27+2.1*p,1.55+.63*p,6.1+.93*p);target=V(0,.96,-.65)}
  else{let p=S(16.7,21,t);v=V(.2+3.2*p,5.6+2.47*p,15.1+4*p);target=V(0,.75,-1.06)}
 }
 cam.position.copy(v);cam.lookAt(target)
}
function flagsAt(t){flags.forEach(({g,f},i)=>{
 const s=i?1:-1;
 g.position.set(winter?s*4.5:s*(5.95-3.25*S(3.3,9.2,t)+1.7*S(14.65,20.8,t)),0,winter?-2.44:-1.8)
 g.rotation.set(0,s*.5-.15*Math.sin(t*2),winter?.047*Math.sin(t*1.3):.19*s*(S(8.5,9.4,t)-S(11,15,t)))
 const ar=f.geometry.getAttribute('position');
 for(let q=0;q<ar.count;q++){const x=ar.getX(q),y=ar.getY(q);ar.setZ(q,Math.sin(x*5.0+t*5.95-y*2.1+i)*(.02+.15*x))}
 ar.needsUpdate=true;f.geometry.computeVertexNormals()
 })}
function pAt(t){
 for(let i=0;i<360;i++){
 const k=3*i, x=seeded(i+761)*33-16.5,y=seeded(i+441)*11,z=seeded(i+971)*22-13
 if(winter){a[k]=x+.39*t+.22*Math.sin(t*1.65+i);a[k+1]=(y+22-t*(.55+seeded(i)*.45))%11;a[k+2]=z+.17*Math.sin(t+i)}
 else{
   const g=S(8.95,11.0,t)-S(12.0,14.32,t);
   if(i<150&&g>.01){let r=.25+seeded(i)*g*3.92,ang=seeded(i+91)*6.283;a[k]=Math.cos(ang)*r;a[k+1]=.12+g*(.22+y*.19);a[k+2]=Math.sin(ang)*r*.72}
   else{a[k]=x+.056*t;a[k+1]=y*.44;a[k+2]=z}
 }
 }
 pp.attributes.position.needsUpdate=true;pp.computeBoundingSphere()
}
const subtitles=winter?[
 [0.7,4.45,'PARTS OF THE WESTERN FRONT · CHRISTMAS 1914'],
 [15.8,20.5,'It was local, unofficial, and temporary.']
]:[[.55,3.65,'THE TWO BANNERS'],[16.6,20.5,'A FICTIONAL MINIATURE']];
function composite(t){
 ctx.drawImage(renderer.domElement,0,0,W,H)
 const vg=ctx.createRadialGradient(portrait?W/2:477,portrait?H*.435:235,148,portrait?W/2:477,portrait?H*.49:265,portrait?Math.hypot(W,H)/2:560);vg.addColorStop(0,'transparent');vg.addColorStop(1,winter?'rgba(7,11,29,.56)':'rgba(17,8,26,.49)');ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
 ctx.fillStyle='rgba(7,12,24,.77)';ctx.fillRect(0,0,W,24);ctx.fillRect(0,H-24,W,24)
 ctx.fillStyle='#f0decd';ctx.font='bold 12px DejaVu Sans';ctx.fillText('GUFLIX   •   ANIMATION STUDIES',27,17);
 ctx.fillStyle='#f2cfaa';ctx.textAlign='right';ctx.fillText(winter?'DRAMATIZED HISTORY  /  02':'FICTION  /  03',W-28,17);ctx.textAlign='left'
 for(const [b,e,s] of subtitles)if(t>=b&&t<e){
   const alpha=S(b,b+.35,t)*(1-S(e-.44,e,t));ctx.globalAlpha=alpha;
   ctx.font=winter&&b>.8?'700 21px DejaVu Sans':'700 17px DejaVu Sans';
   const w=Math.min(W-54,ctx.measureText(s).width);ctx.fillStyle='rgba(13,12,27,.66)';ctx.fillRect((W-w)/2-17,H-74,w+34,40);
   ctx.fillStyle='#fff0d3';ctx.fillText(s,(W-w)/2,H-48,w);ctx.globalAlpha=1;
 }
}
// A look toward the lantern before contact, then a glance at the other figure.
const transfer=propTransfer([13.68,14.32]);
const gaze=[0,1].map(side=>gazeBeat({
 engage:[side?12.70:12.45,13.4],redirect:[side?14.17:14.28,14.75],release:[14.90,15.9],
 maxPitch:.38,maxYaw:.44,
}));
function handoffGaze(t,prop,heroes) {
 const eyeLines=heroes.map(({head})=>head.localToWorld(V(0,.15,.03)));
 return heroes.map(({root,head,side},i)=>{
   const direction=target=>root.worldToLocal(target.clone()).sub(head.position).toArray();
   const {pitch,yaw,attention,redirectWeight}=gaze[side](t,direction(prop),direction(eyeLines[1-i]));
   head.rotation.set(pitch,yaw,0,'YXZ');
   return {pitch,yaw,attention,partner:redirectWeight};
 });
}
// Absolute-time path: the same prop is framed before, during and after transfer.
const radius=portrait?4.7:3.55;
const followPath=orbitPath({angle:[[13.15,-.34],[14.85,.34]],
 distance:[[13.15,radius],[14.5,radius-.25]],height:[[0,.52]],offset:[0,.13,0]});
function followProp(t,prop) {
 const {position,target}=followPath(t,prop.toArray());
 cam.position.set(...position);
 cam.lookAt(...target);
}
function stageAt(t,view){for(const f of pieces)pose(f,t);camAt(t);
 if(lantern){
   scene.updateMatrixWorld(true);
   const a=lantern.from.getWorldPosition(new T.Vector3()), b=lantern.to.getWorldPosition(new T.Vector3());
   const {weight:mix,position}=transfer(t,a.toArray(),b.toArray());
   if(view==='side'){cam.position.set(0,1.72,1.85);cam.lookAt(0,1.55,-.35)}
   const prop=lantern.prop.position.set(...position);
   window.contact={t,view,mix,camera:cam.position.toArray(),prop:prop.toArray(),
     fromDistance:prop.distanceTo(a),toDistance:prop.distanceTo(b)};
   if(view==='follow'){
     window.contact.gaze=handoffGaze(t,prop,lantern.heroes);
     followProp(t,prop);
     cam.updateMatrixWorld(true);
     window.contact.camera=cam.position.toArray();
     window.contact.framing=[prop,a,b].map(p=>p.clone().project(cam).toArray());
     window.contact.size=[W,H];
   }
   lantern.prop.rotation.z=.12*Math.sin(t*7)*(S(4.6,5.2,t)-S(10.9,11.7,t))+.11*Math.sin(Math.PI*mix);
   lantern.L.intensity=27+1.15*Math.sin(t*8)+.52*Math.sin(t*16);
 }

}
function screenBounds(meshes) {
 let x=0,y=0,inDepth=true;
 for(const mesh of meshes){
   if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();
   const {min,max}=mesh.geometry.boundingBox;
   for(const px of [min.x,max.x])for(const py of [min.y,max.y])for(const pz of [min.z,max.z]){
     const world=V(px,py,pz).applyMatrix4(mesh.matrixWorld);
     const depth=-world.clone().applyMatrix4(cam.matrixWorldInverse).z;
     const projected=world.project(cam);
     inDepth&&=depth>cam.near&&depth<cam.far&&Number.isFinite(projected.x)&&Number.isFinite(projected.y);
     x=Math.max(x,Math.abs(projected.x));y=Math.max(y,Math.abs(projected.y));
   }
 }
 return {x,y,inDepth};
}
window.followFraming=()=>{
 const lanternMeshes=lantern.prop.children.filter(o=>o.isMesh);
 const hands=[...lantern.from.parent.children,...lantern.to.parent.children].filter(o=>o.isMesh);
 const frames=[];
 // Follow arc 13.15–14.85 s, including the immediately adjacent 24 fps frames.
 for(let frame=315;frame<=357;frame++){
   stageAt(frame/24,'follow');
   scene.updateMatrixWorld(true);
   frames.push({frame,lantern:screenBounds(lanternMeshes),hands:screenBounds(hands)});
 }
 return {fps:24,size:[W,H],frames};
}
window.draw=(t,view="production")=>{
 stageAt(t,view);flagsAt(t);pAt(t);
 renderer.render(scene,cam);composite(t);return screen.toDataURL('image/jpeg',.94).split(',')[1];
}
window.demoReady=true
