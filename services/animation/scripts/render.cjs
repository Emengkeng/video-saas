const {compile,raster}=require('./runtime.cjs'),fs=require('fs'),{once}=require('events')
const [key,width,hz,mode]=process.argv.slice(2),w=+width,fps=+hz
global.CharTracks=require('../proof-of-concept/cues.json')
const f=compile(fs.readFileSync('test-scenes/'+key+'.char','utf8'))
async function render(){
 const n=f.duration*fps
 for(let i=0;i<n;i++){
  let t=i/fps,svg=f.frame(t)
  if(/[\s"=](NaN|Infinity)/.test(svg))throw Error(t)
  if(['A','C','D','E'].includes(key))svg=svg.replace('<defs>', '<rect width="1280" height="720" fill="#f3e6cb"/><path d="M0 600H1280V720H0Z" fill="#c9b596"/><defs>')
  if(mode==='sheet'){
   await require('sharp')(await raster(svg,w),{raw:{width:w,height:w*9/16,channels:3}}).png().toFile('/tmp/'+key+i+'.png')
  }else if(!process.stdout.write(await raster(svg,w)))await once(process.stdout,'drain')
 }
 console.error(JSON.stringify({key,w,fps,n,rssKiB:process.resourceUsage().maxRSS,cpu:process.cpuUsage(),seconds:process.uptime()}))
}
render().catch(e=>{console.error(e);process.exitCode=1})
