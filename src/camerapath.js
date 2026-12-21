// Deterministic camera offsets around a per-frame world-space subject.
// No renderer dependency, clock state, or angle wrapping: angles are authored
// in radians along the intended arc (including across +/-pi).
function track(keys,name){
 if(!Array.isArray(keys)||keys.length===0)throw new TypeError('Missing '+name+' keys')
 return keys.map((key,i)=>{
  if(!Array.isArray(key)||key.length!==2||!key.every(Number.isFinite)||
     (i>0&&key[0]<=keys[i-1][0])||(name==='distance'&&key[1]<=0))
    throw new RangeError('Invalid '+name+' key')
  return [...key]
 })
}
function value(keys,time){
 if(time<=keys[0][0])return keys[0][1]
 for(let i=1;i<keys.length;i++){
  const [end,to]=keys[i]
  if(time<=end){
   const [start,from]=keys[i-1], x=(time-start)/(end-start)
   return from+(to-from)*x*x*(3-2*x)
  }
 }
 return keys.at(-1)[1]
}
function vec(vector){
 if(!Array.isArray(vector)||vector.length!==3||!vector.every(Number.isFinite))
  throw new TypeError('Expected three finite coordinates')
 return vector
}
export function orbitPath({angle,distance,height,offset=[0,0,0]}){
 const angles=track(angle,'angle'), distances=track(distance,'distance'), heights=track(height,'height')
 const shift=[...vec(offset)]
 return (time,subject)=>{
  if(!Number.isFinite(time))throw new TypeError('Expected finite camera time')
  const target=vec(subject).map((x,i)=>x+shift[i])
  const a=value(angles,time), d=value(distances,time)
  const position=[target[0]+Math.sin(a)*d,target[1]+value(heights,time),target[2]+Math.cos(a)*d]
  if(!position.every(Number.isFinite))throw new RangeError('Camera position overflow')
  return {position,target}
 }
}
