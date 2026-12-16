import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

window.drawPoster = async encoded => {
  const renderer = new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
  renderer.setSize(1200,900)
  const bytes = Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))
  const { scene: model } = await new GLTFLoader().parseAsync(bytes.buffer,'')
  const scene=new T.Scene(), pivot=new T.Group()
  pivot.add(model)
  pivot.rotation.set(.22,-.45,0)
  const box=new T.Box3().setFromObject(pivot,true)
  const size=box.getSize(new T.Vector3())
  const span=Math.max(size.x,size.y,size.z)
  if (!(span>0 && Number.isFinite(span))) throw Error('Empty bounds')
  pivot.position.sub(box.getCenter(new T.Vector3()))
  const camera=new T.OrthographicCamera(-span,span,.75*span,-.75*span,.01*span,10*span)
  camera.position.z=3*span
  const key=new T.DirectionalLight(0xfff1d9,2.2)
  key.position.set(-4,6,4)
  scene.background=new T.Color(0x21324b)
  scene.add(pivot,key,new T.HemisphereLight(0xfffaff,0xd494b5,1.8))
  renderer.render(scene,camera)
  return renderer.domElement.toDataURL('image/png').split(',')[1]
}
