const fs=require('fs'),assert=require('assert/strict'),{compile}=require('./runtime.cjs'),hash=x=>require('crypto').createHash('sha256').update(x).digest('hex')
global.CharTracks=require('../proof-of-concept/cues.json')
const lines=require('../proof-of-concept/lines.json')
for(const id of ['A','A2','B','C','D','E','E2','F','G']){
 const text=fs.readFileSync('test-scenes/'+id+'.char','utf8'),f=compile(text)
 const times=[0.25,1.5,f.duration/2,f.duration-0.5]
 const h=times.map(t=>hash(f.frame(t)))
 const rev=times.slice().reverse().map(t=>hash(f.frame(t))).reverse()
 assert.deepEqual(h,rev,id+' seek mismatch'); console.log(id,'reverse seek OK')
 if(!'BF'.includes(id))continue
 const owner=t=>f.actors.filter(a=>a.sample(t).held?.prop==='lantern').map(a=>a.name)
 console.log('owners',owner(1),owner(f.duration-.5))
 assert.deepEqual(owner(1),[id==='B'?'Tess':'Kai'])
 assert.deepEqual(owner(f.duration-.5),['Kai'])
 let bad=[]
 for(let i=12;i<f.duration*24;i++)if(owner(i/24).length!==1)bad.push(i)
 assert.deepEqual(bad,id==='B'?[376,377,378]:[],'unexpected grip overlap')
 for(let i=12;i<f.duration*24;i++)assert.equal(f.frame(i/24).split("#f2c463").length-1,1,id+i)
 console.log("single visible lantern node in all checked SVGs")
 for(let [t,d,s,name,k] of lines.filter(l=>l[4][0]===id)){
  let a=f.actors.find(q=>q.name===name),v=new Set()
  for(let j=1;j<d*24;j++){
   let face=a.sample(t-(id==='B'?0:18)+j/24).pose.face
   if(face.speaking)v.add(face.mouth)
  }
  console.log(k,'cues',CharTracks[k].mouthCues.length,'mouth states',v.size)
  assert(v.size>1)
 }
}
