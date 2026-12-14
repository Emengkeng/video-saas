const {loadEngine}=require('../vendor/char/tools/check.cjs')
const sharp=require('sharp');sharp.concurrency(1)
function compile(src){
 const e=loadEngine('test-scenes'), f=e.CharStage.compile(e.CharScript.parse(src),e.lib)
 if(e.errors.length||f.standin||f.diagnostics.some(d=>d.severity==='error'))throw Error(JSON.stringify([f.diagnostics,e.errors]))
 return f
}
function raster(svg,width){return sharp(Buffer.from(svg.replace('width="100%" height="100%"','width="'+width+'" height="'+width*9/16+'"'))).flatten({background:'#ffedd0'}).removeAlpha().raw().toBuffer()}
module.exports={compile,raster}
