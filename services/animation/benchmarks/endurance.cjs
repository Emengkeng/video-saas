const {compile}=require('../scripts/runtime.cjs'),fs=require('fs')
global.CharTracks=require('../proof-of-concept/cues.json')
const [B,F]=['B','F'].map(id=>compile(fs.readFileSync('test-scenes/'+id+'.char','utf8')))
let checksum=0, start=performance.now(),cpu=process.cpuUsage()
for(let i=0;i<72000;i++){
 let j=i%(34*24), f=j<432?B:F,t=(j<432?j:j-432)/24
 for(let actor of f.actors){
  const s=actor.sample(t)
  checksum+=s.x+s.y+(s.pose.face.open||0)
 }
}
if(!Number.isFinite(checksum))throw Error('pose invalid')
console.log(JSON.stringify({frames:72000,poseSamples:144000,seconds:(performance.now()-start)/1000,cpu:process.cpuUsage(cpu),peakKiB:process.resourceUsage().maxRSS,checksum}))
