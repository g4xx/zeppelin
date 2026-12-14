const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const context=vm.createContext({Math,Buffer,window:{},document:{querySelector:()=>({})},performance,requestAnimationFrame(){},setTimeout(){},clearTimeout(){},assert,atob,console});
for(const [,file] of fs.readFileSync('index.html','utf8').matchAll(/src="(.*?\.js)"/g)){
 let src=fs.readFileSync(file,'utf8');
 if(file==='game.js')src=src.replace('loadGame();','');
 vm.runInContext(src,context,{filename:file});
}
vm.runInContext(`
for(const [k,n] of Object.entries({contact:400*2048,elevation:400*2048,cloud:96**3,probes:128*232*242*4,obstacles:160*144*241})){
 assert.equal(atob(maps[k]).length,n,k);
}
const solid=Buffer.from(maps.obstacles,'base64');
const sdf=(x,y,z)=>{
 const k=Math.floor((z+96)/.15),slice=Math.floor(k/240);
 return (solid[((k-240*slice)*144+48*slice+Math.floor((y+.6)/.15))*160+Math.floor((x+12)/.15)]-64)/64;
};
assert.ok(sdf(0,1.56,-1.85)>1&&sdf(0,-.39,-1.85)<0,'lane and subgrade');
assert.ok(sdf(4.2,.43,-1.85)<0&&sdf(-3.6,1.38,-1.85)<0,'wagon and railcar');
for(const i of [0,1]){
 const seam=(240*144+i*48)*160,join=48*160*(i+1);
 assert.ok(solid.subarray(seam,seam+48*160).equals(solid.subarray(join,join+48*160)),'continuous SDF');
}
const illumination=Buffer.from(maps.probes,'base64');
const at=(x,y,z,c)=>illumination[((z*232+y)*128+x)*4+c];
for(const [start,count] of [[0,160],[161,80]]){
 let energy=0,bright=0,shadow=0;
 for(let z=0;z<count;z+=2)for(let y=0;y<32;y+=2)for(let x=0;x<128;x+=2){
    energy+=at(x,y,start+z,1);
    const vis=at(x,y+128,start+z,3);
    if(vis>=220)bright++;
    if(vis<45)shadow++;
 }
 assert.ok(energy>1e5&&bright>120&&shadow>120,'non-constant sun visibility in each lighting volume');
 for(let y=0;y<160;y++)for(let x=0;x<64;x++)for(let c=0;c<4;c++){
   assert.equal(at(x,y,start+count,c),at(64+x,y,start,c),'light probe seam');
 }
}
for(const [phase,side] of [[24,1],[72,-1]]){
 let energy=0,center=0;
 for(let z=0;z<30;z++)for(let y=0;y<12;y++)for(let x=0;x<32;x++){
   const blue=at(x,160+y,phase/12*30+z,2);
   energy+=blue*blue;
   center+=blue*blue*((x+.5)*.75-12);
 }
 assert.ok(energy>0&&side*center/energy>1.5,'reflected light follows gimbal');
}
console.log('Signed distances, shadow coverage and continuous field joins passed.');
for(const k of Object.keys(maps.sizes))assert(maps[k].startsWith('data:image/'),k);
for(const builder of [avenue,ship,airborne]){
 const data=mesh(builder);
 if(builder===avenue){assert.equal(atob(maps.occlusion).length,data.length/stride,'vertex occlusion');assert.equal(maps.spanX,36)}
 assert(data.length>0&&data.length%(stride*3)===0&&data.every(Number.isFinite));
 const batches=makeBatches(data,builder===avenue?Buffer.from(maps.occlusion,'base64'):null);
 assert.equal(batches.groups.reduce((n,g)=>n+g.count,0),data.length/stride);
 const copy=new Uint32Array(batches.bytes.slice().buffer);
 const {vertices,elements}=indexVertices(batches.bytes);
 const packed=new Uint32Array(vertices.buffer,vertices.byteOffset,vertices.byteLength/4);
 assert.equal(elements.length,data.length/stride);
 for(let i=0;i<elements.length;i++){
   for(let j=0;j<6;j++)if(packed[elements[i]*6+j]!==copy[i*6+j])assert.fail('indexed vertex changed');
 }
 console.log(builder.name, data.length/(stride*3),'triangles,',vertices.length/24,'packed vertices');
}
assert(walls.length>100);
for(const [cx,cz] of walls)assert(!clearAt(cx,cz));
for(let z=-88;z<=9;z+=.1)for(let x of [-1.4,0,1.4])assert(clearAt(x,z));
const view=canvas;
let requested=0,released=0;
draw=()=>{};
view.requestPointerLock=()=>{requested++};
document.exitPointerLock=()=>{released++;document.pointerLockElement=null};
window.onfocus();
assert(!active&&!panel.hidden,'focus cannot start the game');
panel.onclick();
assert(active&&requested===0,'enter without pointer lock');
for(const [code,d] of [['KeyA',-1],['KeyD',1]]){
 for(const h of [0,.5*Math.PI,Math.PI,1.5*Math.PI]){
  x=0;z=5;vx=vz=0;yaw=pan=h;
  window.onkeydown({code});
  for(let i=0;i<36;i++)move(1/60);
  window.onkeyup({code});
  assert.ok(d*(x*Math.cos(h)+(z-5)*Math.sin(h))>.72,'strafe '+code+' at '+h);
  assert.ok(Math.abs(x*Math.sin(h)-(z-5)*Math.cos(h))<.005,'no forward drift');
 }
}
window.onkeydown({code:'KeyL'});
document.pointerLockElement=view;document.onpointerlockchange();
assert(locked&&requested===1);
window.onkeydown({code:'KeyW'});
window.onblur();
assert(!active&&!locked&&!keys.size&&released===1&&panel.hidden&&!note.textContent);
window.onfocus();
assert(active&&panel.hidden&&requested===1,'silent focus return without recapturing');
window.onkeydown({code:'KeyL'});
document.hidden=true;document.onvisibilitychange();
document.pointerLockElement=view;document.onpointerlockchange();
assert(!active&&!locked&&released===2&&panel.hidden,'late mouse capture released');
window.onfocus();assert(!active,'still hidden');
document.hidden=false;document.onvisibilitychange();
assert(active&&panel.hidden,'visible again');
window.onkeydown({code:'KeyL'});
document.pointerLockElement=view;document.onpointerlockchange();
document.pointerLockElement=null;document.onpointerlockchange();
assert(!locked&&panel.hidden,'capture loss before blur leaves the frame clear');
window.onkeydown({code:'KeyF'});
notifyPlayer('TEST');
window.onkeydown({code:'KeyP'});
window.onkeydown({code:'KeyP',repeat:true});
window.onblur();window.onfocus();
assert(photo&&!active&&panel.hidden&&meter.hidden&&!note.textContent,'clean photo stays frozen');
window.onkeydown({code:'KeyP'});
assert(active&&!photo&&!meter.hidden&&panel.hidden,'photo resume restores the meter');
window.onkeydown({code:'KeyP'});
window.onkeydown({code:'Escape'});
window.onblur();window.onfocus();
assert(!photo&&!panel.hidden&&!active,'Escape opens a persistent menu');
panel.onclick();
canvas.onmousedown({button:0,clientX:32,clientY:120});
const oldPan=pan;
document.onmousemove({buttons:1,clientX:34,clientY:117});
assert(pan>oldPan,'plain mouse drag');
document.onmouseup();pause();
assert(!locked&&!drag&&!active);
x=0;z=5;yaw=pan=0;phase=vx=vz=0;
console.log('Strafing, drag, capture, silent focus loss, photo freeze and Escape passed.');
// Take physically reachable turns around the wrecks, then strafe through
// each public opening. Both jambs and the end wall should stop the camera.
for(const a of rooms){
 const side=Math.sign(a.x);
 const lane=a.name==='cinema'?-14.13:a.name==='clinic'?-22.74:a.z;
 for(let u=0;u<=8.4;u+=.05)assert(clearAt(u*side,lane),'street approach '+a.name+' '+u);
 for(let t=0;t<=100;t++)assert(clearAt(8.43*side,lane+(a.z-lane)*t/100),'pavement '+a.name);
 x=side*8.43;z=a.z;vx=vz=0;yaw=pan=0;
 const toward=side===1?'KeyD':'KeyA';
 keys.clear();keys.add(toward);
 for(let i=0;i<380;i++)move(1/60);
 assert(Math.abs(x-a.x)>5&&Math.abs(x-a.x)<5.73,a.name+' rear stop '+x);
 assert(!clearAt(a.x,a.z-1.42)&&!clearAt(a.x,a.z+1.42),a.name+' jambs');
 keys.clear();keys.add(side===1?'KeyA':'KeyD');
 for(let i=0;i<324;i++)move(1/60);
 assert(Math.abs(x)<8.6,a.name+' exit '+x);
 keys.clear();
}
console.log('Cinema, clinic and station approach, entry and exit passed.');
x=0;z=5;yaw=pan=0;phase=vx=vz=0;
keys.add('KeyW');
for(let i=0;i<3800;i++)move(1/60);
assert(won&&z>=-89&&z<-88);
keys.clear();keys.add('KeyS');
for(let i=0;i<3800;i++)move(1/60);
assert(z>9&&z<=10);
`,context)
console.log('Assets, mesh, collision, walking and beacon checks passed.')
