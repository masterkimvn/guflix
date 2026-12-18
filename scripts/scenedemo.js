import {writeFileSync,copyFileSync} from 'node:fs'
import {resolve} from 'node:path'

const nasa='https://commons.wikimedia.org/wiki/File:NASA-Apollo8-Dec24-Earthrise.jpg'
const repo='https://github.com/masterkimvn/guflix'
const original={creator:'GUFLIX demo',source:repo,date:new Date().toISOString().slice(0,10),license:'Original',verified:true}
const rows=[
 ['earth',6,'I put this photograph above my model village. Can you find the border?', 'Reveal the Earth above the lunar horizon','Hold entire photograph','Apollo 8 Earthrise','Paint a round blue Earth over a grey horizon','hand-slide',0],
 ['snow',7,'My sister pointed at the snow. Down here, she said, the border runs between those two men.', 'Two figures start across snow','Track across the field','winter snow field','Two toy figures on opposite sides of a snowy model','wood-step',108],
 ['meet',7,'So I gave one of them a lantern. Watch what happens when they meet.', 'Bring the lantern toward the waiting hand','Follow the light into a two shot','lantern snow','Warm lamp between wooden toys','wood-step',46],
 ['pass',7,'Wait. Now the light is on the other side. Did you move the border?', 'Transfer the light and separate','Ease out from the handoff','lantern handoff','Two figures separate in blue twilight','bell',3],
 ['home',6,'No. We moved the light. From up here, I still can’t see the line.', 'Return to Earthrise','Center Earth above the horizon','Earthrise Anders 1968','Blue planet in black space','hand-tap',0]
]
let start=0
const scenes=rows.map(([id,sec,line,action,camera,query,illustration,catalog,at],i)=>{
  const photo=i===0||i===4, end=start+sec*30
  const scene={id,start,end,line,character:i===3?'sister':'maker',offset:i===3?10:3,
    claim:photo?'Apollo 8 Earthrise photograph. Model story is fiction.':'Fictional dialogue over a miniature animation.',refs:[photo?'earthrise':'model'],
    action,camera,query,illustration,
    visual:{kind:photo?'photo':'animation',file:photo?'earth.jpg':'model.mp4',fit:i===4?'crop':'contain',x:.5,y:.45,in:photo?0:(i-1)*210,
      ...(photo?{evidence:{reviewed:true,note:'NASA file page identifies Anders and Apollo 8. The image supports Earthrise only, not the fictional village.',
        expected:{place:'lunar-orbit',event:'apollo-8'},observed:{place:'lunar-orbit',event:'apollo-8'}}}:{}),
      rights:photo?{creator:'William Anders / NASA',source:nasa,date:'1968-12-24',license:'Public-Domain',verified:true}:{...original,creator:'Master Kim / GUFLIX',license:'Original'}},
    sounds:[{bus:'foley',catalog,at,db:-18},{bus:'music',file:'chord'+i+'.wav',at:0,db:-12,rights:original}]}
  if(i===0) scene.sounds.push({bus:'environment',catalog:'rain-window',at:0,db:-24})
  start=end
  return scene
})
export const demo={
  scenes,photo:'24fd2a4f833534ca6741ed96d03b028ac1d8fda2cd129ded4d208535f541d4da',
  create({root,ff,save,photo}){
    writeFileSync('earth.jpg',photo)
    copyFileSync(resolve(root,'docs/media/demos/christmas-truce.mp4'),'model.mp4')
    writeFileSync('earth.md','William Anders photographed Earthrise during Apollo 8 on December 24, 1968. No fictional dialogue is archival.')
    writeFileSync('model.md','Fiction seed. Two siblings compare a photograph with a miniature winter scene where two figures pass a light. No historical testimony.')
    save('sources.json',[{id:'earthrise',file:'earth.md',url:nasa},{id:'model',file:'model.md',url:repo}])
    save('draft.json',{title:'Where is the line?',scenes})
    const voice=model=>({engine:'FFmpeg flite',model,preset:'default',provenance:'Local synthetic scratch voice supplied by libflite',approved:true})
    const profiles={maker:voice('awb'),sister:voice('slt')}
    save('voices.json',profiles)
    for(const [i,s] of scenes.entries()){
      writeFileSync(s.id+'.txt',s.line.replace('’',"'"))
      ff('-f','lavfi','-i','flite=textfile='+s.id+'.txt:voice='+profiles[s.character].model,'-ar','48000',s.id+'.wav')
      const d=(s.end-s.start)/30, f=[196,165,147,174,196][i]
      ff('-f','lavfi','-i','aevalsrc=0.055*sin(2*PI*'+f+'*t)+0.04*sin(3*PI*'+f+'*t):d='+d,
        '-af','afade=in:d=0.45,afade=out:st='+(d-.8)+':d=0.8','-ar','48000','chord'+i+'.wav')
    }
  }
}
