'use strict';
const canvas=document.querySelector('canvas'),panel=document.querySelector('#intro'),note=document.querySelector('#note');
let draw,highQuality=false,economy=false,indirectView=false,hideDust=false;
const meter=document.querySelector('#meter');
let frameCount=0,frameSeconds=0,groundLevel=0;
async function loadGame(){
 try{
  const images={};
  await Promise.all(Object.keys(maps.sizes).map(async key=>{
    const image=new Image();
    image.src=maps[key];
    await image.decode();
    images[key]=image;
  }));
  draw=renderer(canvas,images);
  const start=document.querySelector('#start');
  start.disabled=false;
  start.textContent='ENTER THE CITY  →';
  requestAnimationFrame(frame);
 }catch(error){
 document.querySelector('#objective').textContent=error.message;
 document.querySelector('#start').hidden=true;throw error;
 }
}
const keys=new Set(), fingers=new Map(),sin=Math.sin,cos=Math.cos;
const clamp=(x,l,h)=>Math.max(l,Math.min(x,h));
let active=false,started=false,won=false,restoredAt=0,x=0,z=5,yaw=0,pitch=.12,pan=0,tilt=.12,phase=0,vx=0,vz=0,time=0;
let audio,noiseBuffer,hum,wind,master,mute=false;
function sound(){
 if(audio){audio.resume();return}
 audio=new AudioContext();
 master=audio.createGain();master.connect(audio.destination);
 noiseBuffer=audio.createBuffer(1,audio.sampleRate*5,audio.sampleRate);
 let data=noiseBuffer.getChannelData(0);
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
 const breeze=audio.createBufferSource();breeze.buffer=noiseBuffer;breeze.loop=true;
 wind=audio.createBiquadFilter();wind.type='lowpass';wind.Q.value=2;
 breeze.connect(wind).connect(master);breeze.start();
 hum=audio.createGain();hum.connect(master);
 for(let hz of [43,44.1,86.2,129.4]){
  let osc=audio.createOscillator();osc.frequency.value=hz;osc.connect(hum);osc.start()
 }
 master.gain.value=mute?0:.46
}
// A short impact, followed by the sole scuff and the surface it disturbed.
// Random offsets into the shared noise buffer keep consecutive steps distinct.
function step(px,pz){
 if(!audio||mute)return;
 const t=audio.currentTime,inside=Math.abs(px)>8.62,water=!inside&&roadHeight(px,pz)<waterLine;
 const sprint=Math.min(1.42,.84+.142*Math.hypot(vx,vz));
 function noise(delay,freq,gain,duration,type='lowpass'){
  const source=audio.createBufferSource(),filter=audio.createBiquadFilter(),amp=audio.createGain();
  source.buffer=noiseBuffer;filter.type=type;
  filter.frequency.value=freq*(.849+Math.random()*.288);
  filter.Q.value=type==='bandpass'?1.55:.91;
  const start=t+delay;
  amp.gain.setValueAtTime(.0001,start);
  amp.gain.exponentialRampToValueAtTime(gain*sprint,start+.007);
  amp.gain.exponentialRampToValueAtTime(.0001,start+duration);
  source.connect(filter).connect(amp).connect(master);
  source.start(start,Math.random()*4,duration);
 }
 noise(0,inside?193:126,1.58,.266);
 noise(.039,inside?713:1168,.19,.175,'bandpass');
 if(water){
  noise(.016,2240,.42,.268,'bandpass');
  for(let i=0;i<6;i++)noise(.07+Math.random()*.232,2050+Math.random()*1810,.092,.057,'bandpass');
 }else if(inside){
  noise(.096,363,.31,.267);
  noise(.16,699,.1,.325,'bandpass');
 }else{
  noise(.08,1572,.117,.198);
  for(let j=0;j<4;j++)noise(.021+Math.random()*.113,2137+Math.random()*2607,.113,.04,'bandpass');
 }
}
let drag=null,lockWanted=false,locked=false,noticeTimer;
let photo=false,showMeter=false;
function notifyPlayer(message,ms=2000){
 clearTimeout(noticeTimer);
 note.textContent=message;
 noticeTimer=setTimeout(()=>{if(note.textContent===message)note.textContent=''},ms);
}
function releaseMouse(){
 lockWanted=false;
 locked=false;
 drag=null;
 if(document.pointerLockElement===canvas)document.exitPointerLock?.();
}
// A region picker can take focus, then give it back just before capture.
// Keep the composited frame clean. Only an explicit pause opens the menu.
function suspendPlay(){
 releaseMouse();
 keys.clear();fingers.clear();
 vx=vz=0;pan=yaw;tilt=pitch;
 clearTimeout(noticeTimer);
 note.textContent='';meter.hidden=true;
 if(!active)return;
 active=false;
 audio?.suspend();
}
function pause(){
 suspendPlay();
 photo=false;panel.hidden=false;
 document.querySelector('#start').textContent='RESUME  →';
}
function resumePlay(){
 if(!started||active||photo||!panel.hidden||document.hidden||document.hasFocus?.()===false)return;
 active=true;meter.hidden=!showMeter;
 previous=performance.now();
 if(window.AudioContext)sound();
}
panel.onclick=()=>{
 if(!draw)return;
 started=true;panel.hidden=true;
 canvas.focus?.({preventScroll:true});
 resumePlay();
};
// Dragging works with ordinary mouse events, without locking or hiding the
// system cursor. Only an explicit press of L requests relative mouse input.
function toggleCapture(){
 if(lockWanted||document.pointerLockElement===canvas){
   releaseMouse();notifyPlayer('DRAG TO LOOK');return;
 }
 if(!canvas.requestPointerLock){notifyPlayer('DRAG TO LOOK');return}
 drag=null;lockWanted=true;
 try{canvas.requestPointerLock()?.catch(()=>document.onpointerlockerror())}
 catch{document.onpointerlockerror()}
}
document.onpointerlockerror=()=>{
 lockWanted=false;
 if(active)notifyPlayer('MOUSE CAPTURE UNAVAILABLE  /  DRAG TO LOOK');
};
document.onpointerlockchange=()=>{
 if(document.pointerLockElement===canvas){
  if(!active||!lockWanted||document.hidden){releaseMouse();return}
  locked=true;notifyPlayer('MOUSE CAPTURED  /  L TO RELEASE');
 }else if(locked){
  locked=lockWanted=false;
  note.textContent='';
 }
};
window.onblur=window.onpagehide=suspendPlay;
window.onfocus=window.onpageshow=resumePlay;
document.onvisibilitychange=()=>{if(document.hidden)suspendPlay();else resumePlay()};
const keyCode=e=>e.code&&e.code!=='Unidentified'?e.code:
  /^[a-z]$/i.test(e.key)?'Key'+e.key.toUpperCase():e.key;
window.onkeydown=e=>{
 if((!active&&!photo)||e.ctrlKey||e.altKey||e.metaKey)return;
 const key=keyCode(e);
 if(key==='Escape'){pause();return}
 if(key==='KeyP'&&!e.repeat){
  photo=!photo;
  if(photo)suspendPlay();else resumePlay();
  return;
 }
 if(!active)return;
 keys.add(key);
 if(key.startsWith('Arrow'))e.preventDefault();
 if(e.repeat)return;
 if(key==='KeyL')toggleCapture();
 if(key==='KeyG'){
  indirectView=!indirectView;
  notifyPlayer(indirectView?'INDIRECT LIGHT   /   G TO RETURN':'FULL LIGHTING');
 }
 if(key==='KeyV'){
  hideDust=!hideDust;
  indirectView=false;
  notifyPlayer(hideDust?'DUST OFF   /   V TO RESTORE':'DUST ON');
 }
 if(key==='KeyF'){
  showMeter=!showMeter;meter.hidden=!showMeter;
  frameCount=0;frameSeconds=0;
 }
 if(key==='KeyB'){
  economy=!economy;highQuality=false;
  notifyPlayer(economy?'LOW GPU LOAD':'ADAPTIVE RESOLUTION');
 }
 if(key==='KeyH'){
  economy=false;
  highQuality=!highQuality;
  notifyPlayer(highQuality?'HIGH RESOLUTION':'ADAPTIVE RESOLUTION');
 }
 if(key==='KeyM'){
  mute=!mute;if(master)master.gain.value=mute?0:.46;
  notifyPlayer(mute?'AUDIO OFF':'AUDIO ON');
 }
};
window.onkeyup=e=>keys.delete(keyCode(e));
function look(dx,dy){
 if(!Number.isFinite(dx)||!Number.isFinite(dy))return;
 pan+=dx*.0023;tilt=clamp(tilt-dy*.0023,-1.34,1.43);
}
document.onmousemove=e=>{
 if(!active)return;
 if(locked){look(e.movementX,e.movementY);return}
 if(!drag||!(e.buttons&1)){drag=null;return}
 look(e.clientX-drag[0],e.clientY-drag[1]);
 drag=[e.clientX,e.clientY];
};
canvas.onmousedown=e=>{if(active&&!locked&&e.button===0)drag=[e.clientX,e.clientY]};
document.onmouseup=()=>{drag=null};
canvas.onpointerdown=e=>{
 if(!active||e.pointerType==='mouse')return;
 if(fingers.size>=2){pause();return}
 canvas.setPointerCapture(e.pointerId);
 fingers.set(e.pointerId,{x:e.clientX,y:e.clientY,walk:e.clientX<innerWidth*.5,a:0,b:0})
};
canvas.onpointermove=e=>{
 const f=fingers.get(e.pointerId);if(!f)return;
 let dx=e.clientX-f.x,dy=e.clientY-f.y;
 if(f.walk){f.a=dx/48;f.b=-dy/48}
 else{look(dx*2,dy*2);f.x=e.clientX;f.y=e.clientY}
};
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>fingers.delete(e.pointerId);
function clearAt(a,b){
 return (Math.abs(a)<8.9||!!roomAt(a,b))&&b<10&&b>-89&&!walls.some(([cx,cz,w,d])=>Math.abs(a-cx)<w*.5+.24&&Math.abs(b-cz)<d*.5+.24)
}
const down=k=>Number(keys.has(k));
const footfalls=[[0,0,-10],[0,0,-10],[0,0,-10],[0,0,-10]];
function move(dt){
 pan+=(down('ArrowRight')-down('ArrowLeft'))*dt*1.6;
 tilt=clamp(tilt+(down('ArrowUp')-down('ArrowDown'))*dt,-1.34,1.43);
 let a=down('KeyD')-down('KeyA'),b=down('KeyW')-down('KeyS');
 for(let f of fingers.values())if(f.walk){a+=f.a;b+=f.b}
 const speed=(down('ShiftLeft')||down('ShiftRight')?3.9:1.69)/Math.max(1,Math.hypot(a,b));
 const blend=1-Math.exp(-dt*10);
 vx+=((a*cos(yaw)+b*sin(yaw))*speed-vx)*blend;
 vz+=((a*sin(yaw)-b*cos(yaw))*speed-vz)*blend;
 if(clearAt(x+vx*dt,z))x+=vx*dt;else vx=0;
 if(clearAt(x,z+vz*dt))z+=vz*dt;else vz=0;
 const old=phase;
 phase+=dt*Math.hypot(vx,vz)*(speed>3?2.45:3.34);
 const foot=Math.floor(phase/Math.PI);
 if(Math.floor(old/Math.PI)!==foot){
  const shift=foot%2?.137:-.137;
  const px=x+shift*cos(yaw)+vx*.073,pz=z+shift*sin(yaw)+vz*.073;
  footfalls[foot%4]=[px,pz,time];
  step(px,pz);
 }
 const dist=Math.hypot(x,z+90);
 if(dist<3.5&&!won){
  won=true;restoredAt=time;notifyPlayer('SIGNAL RESTORED   /   07',6200);
  document.querySelector('#objective').textContent='Signal restored. The avenue is yours to explore.';

  if(audio)for(let i=0;i<3;i++){
   let o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+i*.24;
   o.frequency.value=[330,495,660][i];o.connect(g).connect(master);g.gain.setValueAtTime(.12,t);g.gain.exponentialRampToValueAtTime(.001,t+1.5);o.start(t);o.stop(t+1.5)
  }
 }
}
let lastWidth=0,lastHeight=0;
let previous=performance.now(),resolution=.79,avg=.027,count=0;
function frame(now){
 const elapsed=Math.max(0,(now-previous)/1000),dt=Math.min(.14,elapsed);previous=now;
 requestAnimationFrame(frame);
 if(document.hidden||photo||(started&&!active&&canvas.clientWidth===lastWidth&&canvas.clientHeight===lastHeight))return;
 lastWidth=canvas.clientWidth;lastHeight=canvas.clientHeight;
 time+=dt;
 if(active){
  const steps=Math.max(1,Math.ceil(dt*72));
  for(let i=0;i<steps;i++)move(dt/steps);
 }
 const stride=Math.min(1.45,Math.hypot(vx,vz)*.59);
 groundLevel+=(walkFloor(x,z)*.78-groundLevel)*(1-Math.exp(-dt*12.7));
 const roll=.012*sin(phase)*stride+.003*sin(time*1.7)+clamp((yaw-pan)*.05,-.042,.042);
 yaw+=(pan-yaw)*(1-Math.exp(-dt*23));pitch+=(tilt-pitch)*(1-Math.exp(-dt*22));
 const h=yaw+.006*sin(phase)*stride,v=pitch+.005*sin(time*1.48)+.008*sin(phase*2+.6)*stride;
 const front=[sin(h)*cos(v),sin(v),-cos(h)*cos(v)],R=[cos(h),0,sin(h)],U=[-sin(h)*sin(v),cos(v),cos(h)*sin(v)];
 const right=R.map((n,i)=>n*cos(roll)+U[i]*sin(roll)),up=U.map((n,i)=>n*cos(roll)-R[i]*sin(roll));
 const eye=[x+.047*sin(phase)*stride*cos(h),1.64+groundLevel+.009*sin(time*1.44)-.036*cos(phase*2)*stride,z+.047*sin(phase)*stride*sin(h)];
 const shipPos=mooring;
 const {lamp,target}=searchLight(time,shipPos);
 if(audio){
  const shelter=clamp((Math.abs(x)-9.8)*.37,0,1);
  wind.frequency.setTargetAtTime((298+110*sin(time*.43)+45*sin(time*1.3))*(1-.64*shelter),audio.currentTime,.088);
  hum.gain.setTargetAtTime((1-.685*shelter)*1.3/Math.hypot(z-shipPos[2],x-shipPos[0],14),audio.currentTime,.089);
 }
 avg+=.07*(Math.min(elapsed,.12)-avg);
 if(!highQuality&&!economy&&++count%40===0)resolution=clamp(resolution*(avg>.038?.84:avg>.024?.943:avg<.018?1.064:1),.48,1);
 const ratio=innerWidth/innerHeight,fov=Math.max(.619,.78/ratio);
 const factor=economy?Math.min(devicePixelRatio,.833,Math.sqrt(579000/(innerWidth*innerHeight))):highQuality?Math.min(devicePixelRatio*1.5,Math.sqrt(5300000/(innerWidth*innerHeight))):Math.min(devicePixelRatio,Math.sqrt(1960000/(innerWidth*innerHeight)))*resolution;
 const width=Math.max(1,Math.round(innerWidth*factor)),height=Math.max(1,Math.round(innerHeight*factor));
 if(!meter.hidden){
  frameSeconds+=elapsed;frameCount++;
  if(frameSeconds>=.52){
   meter.textContent=Math.round(frameCount/frameSeconds)+' fps  ·  '+width+'×'+height+
     (economy?'  ·  LOW':highQuality?'  ·  HIGH':'  ·  ADAPTIVE');
   frameCount=0;frameSeconds=0;
  }
 }
 draw(width,height,{time,eye,right,up,front,lamp,target,indirectView:+indirectView,hideDust:+hideDust,
  lowCost:economy||(!highQuality&&resolution<.65),
  stampA:footfalls[0],stampB:footfalls[1],stampC:footfalls[2],stampD:footfalls[3],
  signal:won?Math.min(1,(time-restoredAt)*2):0,scale:[fov*ratio,fov]},shipPos)
}
loadGame();
