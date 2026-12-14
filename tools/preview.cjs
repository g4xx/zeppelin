// Run render.js unmodified with the JS engine in Node and a real OpenGL ES context.
const fs=require('node:fs'),vm=require('node:vm');
const {context,decode}=require('./native.cjs');
const width=+(process.env.WIDTH||960),height=+(process.env.HEIGHT||Math.round(width*9/16));
const gl=context(width,height),canvas={getContext:()=>gl};
const root=process.env.SOURCE||'.';
for(const [,file] of fs.readFileSync(root+'/index.html','utf8').matchAll(/src="(.*?\.js)"/g)){
  if(file!=='game.js')vm.runInThisContext(fs.readFileSync(root+'/'+file,'utf8'),{filename:file});
}
const images={};
for(const [key,data] of Object.entries(maps)){
  if(typeof data==='string' && data.startsWith('data:image/')){
    const [w,h]=maps.sizes?.[key]||[1254,1254];
    images[key]=decode(data,w,h);
  }
}
console.time('scene');
const draw=renderer(canvas,maps.sizes?images:images.albedo);
console.timeEnd('scene');
const poses={
  cinema:[14.91,1.73,-14.94,-1.364,-.082],clinic:[-14.54,1.74,-21.96,1.32,-.109],
  station:[15.71,1.72,-74.18,-2.05,-.13],door:[6.5,1.69,-13.02,1.57,.14],
  start:[0,1.64,5,0,.12],tram:[0,1.58,3,-.74,.015],cars:[0,1.55,3,.78,-.13],
  floor:[0,1.55,4,0,-.84],crossing:[0,1.67,-11,0,.10],mid:[0,1.62,-35,.04,.02],
  final:[0,1.65,-60,0,.12],back:[0,1.62,-12,Math.PI,0],radio:[0,1.61,-86,0,0],relay:[.04,1.61,-88.47,-.061,-.19]
};
const args=process.argv.slice(2);
for(const key of args.length?args:['start']){
  const [x,y,z,h,v]=poses[key] || (key.includes(',')?key.split(',').map(Number):[0,1.64,Number(key),0,.12]);
  const frames=+(process.env.FRAMES||1);
  const {sin,cos}=Math;
  console.time(key);
  for(let i=0;i<frames;i++){
    const t=+(process.env.TIME||0)+i*Number(process.env.DELTA||0);
    const yaw=h+i*Number(process.env.PAN||0);
    const front=[sin(yaw)*cos(v),sin(v),-cos(yaw)*cos(v)],right=[cos(yaw),0,sin(yaw)],up=[-sin(yaw)*sin(v),cos(v),cos(yaw)*sin(v)];
    const fov=Math.max(.619,.78*height/width);
    const eye=[x,y,z-Number(process.env.MOTION||0)*i];
    const {lamp,target}=typeof searchLight==='function'?searchLight(t,mooring):{lamp:[mooring[0],mooring[1]-3,mooring[2]],target:[4.4*Math.tanh(2.5*sin(t*.26)),.45,-18+5*sin(t*.52)]};
    draw(width,height,{time:t,indirectView:+!!process.env.GI,hideDust:+!!process.env.CLEAR,lowCost:!!process.env.LOW,eye,right,up,front,lamp,target,signal:Number(process.env.SIGNAL||0),scale:[fov*width/height,fov]},mooring);
    if(process.env.SEQUENCE)gl.save('.work/'+process.env.SEQUENCE+String(i).padStart(3,'0')+'.png');
  }
  gl.save('.work/'+(process.env.PREFIX||'')+key+'.png');
  console.timeEnd(key);
}
