CharProps.mug={name:'mug',base:[0,15],size:[30,30],weight:0,hang:true,draw(t,ctx){
 const a=Math.max(0,Math.min(1,(t-10.4)*3,(11.9-t)*3))
 const y=-85*Math.pow(Math.max(0,Math.min(1,(t-16)/.35)),2); return '<g transform="translate(0 '+y+') rotate('+(-50*a-ctx.swing)+')"><path d="M-10 -14h23v23q0 6-6 6H-4q-6 0-6-6Z" fill="#208a92" stroke="#185258" stroke-width="2"/><path d="M-10 -6q-16 -2-13 8q0 7 13 5" fill="none" stroke="#185258" stroke-width="4"/></g>'
}}
