// Explicit, project-local reuse of picture-only plates from a completed render.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { closeSync, constants, copyFileSync, fstatSync, lstatSync, openSync, readFileSync, readSync, realpathSync, unlinkSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'

export function hashPlate(file){
  const fd=openSync(file,constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK)
  try{
    assert(fstatSync(fd).isFile(),'Expected a regular picture plate')
    const buf=Buffer.allocUnsafe(256*1024), h=createHash('sha256')
    let n
    while((n=readSync(fd,buf,0,buf.length,null))>0)h.update(buf.subarray(0,n))
    return h.digest('hex')
  }finally{closeSync(fd)}
}
export function openPictureReuse(source,project){
  if(source===undefined)return new Map()
  assert(source,'Choose a prior build folder')
  const dir=resolve(source)
  assert(lstatSync(dir).isDirectory()&&realpathSync(dir)===dir&&dirname(dir)===process.cwd()&&
    /^(?:build-|preview-[a-z0-9-]+-)[a-z0-9]{6}$/i.test(basename(dir)),
    'Choose an existing GUFLIX build inside this project')
  const manifest=join(dir,'picture-reuse.json'), stat=lstatSync(manifest)
  assert(stat.isFile()&&stat.size<=256*1024,'Invalid picture reuse manifest')
  const report=JSON.parse(readFileSync(manifest,'utf8'))
  assert(report.version===1&&report.project===project&&Array.isArray(report.plates)&&report.plates.length<=120,
    'Picture reuse manifest is not for this project')
  const final=join(dir,report.kind==='preview'?'preview.mp4':'film.mp4')
  assert(['preview','film'].includes(report.kind)&&lstatSync(final).isFile(),'Expected a completed build')
  const entries=new Map()
  for(const [i,row] of report.plates.entries()){
    assert(/^[a-z][a-z0-9-]{0,39}$/.test(row?.id??'')&&!entries.has(row.id)&&
      /^[a-f0-9]{64}$/.test(row.key??'')&&/^[a-f0-9]{64}$/.test(row.sha256??''),
      'Invalid picture reuse record')
    entries.set(row.id,{key:row.key,sha256:row.sha256,file:join(dir,'video'+i+'.mp4')})
  }
  return entries
}
export function restorePicture(entry,key,output){
  if(!entry||entry.key!==key)return false
  const stat=lstatSync(entry.file,{throwIfNoEntry:false})
  if(!stat?.isFile()||hashPlate(entry.file)!==entry.sha256)return false
  copyFileSync(entry.file,output,constants.COPYFILE_EXCL)
  if(hashPlate(output)===entry.sha256)return true
  unlinkSync(output)
  return false
}
