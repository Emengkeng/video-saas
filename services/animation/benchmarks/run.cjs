const fs=require('fs'),{performance:p}=require('perf_hooks'),{spawnSync}=require('child_process')
let stamp=p.now(), tick=()=>{let a=p.now()-stamp;stamp=p.now();return +a.toFixed(3)}
const {compile,raster}=require('../scripts/runtime.cjs')
const load=tick()
async function bench(scene,w,fps,n){
 const cpu=process.cpuUsage()
 tick()
 const f=compile(fs.readFileSync('test-scenes/'+scene+'.char','utf8')),init=tick()
 const first=await raster(f.frame(0),w),cold=tick()
 if(first.length!==w*w*9/16*3)throw Error(first.length)
 let loops=400
 for(let i=0;i<loops;i++)for(let a of f.actors)a.sample(i/loops*5)
 let sample=tick()/loops
 let svgs=Array.from({length:n},(_,i)=>f.frame(1+i/fps)),svg=tick()
 let frames=Buffer.alloc(first.length*n)
 for(let i=0;i<n;i++)(await raster(svgs[i],w)).copy(frames,i*first.length)
 let rasterMs=tick()
 let enc=spawnSync('ffmpeg',['-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',w+'x'+w*9/16,'-r',fps,'-i','-','-threads','3','-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-f','null','-'],{input:frames})
 if(enc.status!==0)throw Error(String(enc.stderr))
 let encode=tick(),u=process.cpuUsage(cpu)
 console.log(JSON.stringify({scene,w,fps,n,load,init,cold,sample,svg,rasterMs,encode,ratio:(svg+rasterMs+encode)*fps/(1000*n),nodeCPUms:(u.user+u.system)/1000,peakKiB:process.resourceUsage().maxRSS}))
}
bench(...process.argv.slice(2).map((s,i)=>i?+s:s))
