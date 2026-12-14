// Read back the live solver on Mesa. The GL wrapper observes the real shader
// outputs and uniforms, so no extra debug code is shipped in the browser.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {context,decode}=require('./native.cjs');
for(const [,file] of fs.readFileSync('index.html','utf8').matchAll(/src="(.*?\.js)"/g)){
  if(file!=='game.js')vm.runInThisContext(fs.readFileSync(file,'utf8'),{filename:file});
}
const images={};
for(const [key,[w,h]] of Object.entries(maps.sizes))images[key]=decode(maps[key],w,h);
const width=224,height=126,gl=context(width,height),observe={};
const sources=new Map(),programs=new Map();
let current,w,h,grid,maxSampler=0;
const bindSampler=gl.uniform1i;
gl.uniform1i=(loc,unit)=>{
  if(loc!==null)maxSampler=Math.max(maxSampler,unit+1);
  bindSampler(loc,unit);
};
for(const name of ['shaderSource','attachShader','useProgram','viewport','drawArrays','uniform4fv']){
  const call=gl[name];
  gl[name]=(...a)=>{
    call(...a);
    if(name==='shaderSource')sources.set(a[0],a[1]);
    if(name==='attachShader'&&sources.get(a[1])!==screenVertex)programs.set(a[0],sources.get(a[1]));
    if(name==='useProgram')current=programs.get(a[0]);
    if(name==='viewport')[,,w,h]=a;
    if(name==='uniform4fv'&&current===projectFlow)grid=a[1];
    if(name==='drawArrays'&&(current===projectFlow||current===transport||current===lightFlow)){
      const buffer=new Float32Array(w*h*4);
      gl.readFloat(w,h,buffer);
      observe[current===projectFlow?'state':current===transport?'estimate':'lighting']=buffer;
    }
  };
}
const draw=renderer({getContext:()=>gl},images);
let stamp=[0,0,-10];
function tick(t,lowCost,z=5){
  const lamps=searchLight(t,mooring);
  draw(width,height,{eye:[0,1.64,z],right:[1,0,0],up:[0,1,0],front:[0,0,-1],
    time:t,scale:[1.1,.619],...lamps,lowCost,stampA:stamp},mooring);
}
function report(){
  const {estimate:q,state:v,lighting:l}=observe;
  const [nx,ny,nz,dx]=grid;
  assert.equal(q.length,nx*ny*nz*4);
  for(const a of [q,v,l])assert.ok(a.every(Number.isFinite));
  let blocked=0,light=0,dark=0,diff=0,before=0,after=0,mass=0;
  const offset=(i,j,k)=>((Math.floor(j/6)*nz+k)*6*nx+j%6*nx+i)*4;
  for(let j=0;j<ny;j++)for(let k=0;k<nz;k++)for(let i=0;i<nx;i++){
    const u=offset(i,j,k);
    if(q[u+3]<0){
      assert.equal(Math.abs(v[u])+Math.abs(v[u+1])+Math.abs(v[u+2])+v[u+3]+l[u],0,'dust in solid');
      blocked++;continue;
    }
    const a=v[u+3];
    assert.ok(a>=0&&a<1.86);
    if(a>.045){
      if(l[u+1]>.22*a)light++;
      if(l[u+1]<.04*a)dark++;
      if(j>=4)diff++;
    }
    mass+=a*dx**3;
    if(!i||!j||!k||i===nx-1||k===nz-1||j===ny-1)continue;
    const divergence=f=>{
      const face=(c,index)=>q[c+3]<0?-f[u+index]:f[c+index];
      return face(u+4,0)-face(u-4,0)+face(offset(i,j+1,k),1)-face(offset(i,j-1,k),1)
          +face(offset(i,j,k+1),2)-face(offset(i,j,k-1),2);
    };
    before+=divergence(q)**2;after+=divergence(v)**2;
  }
  assert.ok(after<before,'pressure projection');
  assert.ok(blocked>1000&&mass>1&&diff>100&&light>80&&dark>80,'3D obscuration');
  console.log(nx+'×'+ny+'×'+nz,{blocked,aboveGround:diff,light,dark,divergenceRatio:Math.sqrt(after/before).toFixed(3)});
}
for(const small of [false,true]){
  const dt=small?1/14:1/24;
  stamp=[0,0,-10];
  for(let i=0;i<=6;i++)tick(i*dt,small);
  report();
  const calm=observe.state;
  // Replay the exact same initial state with one footfall.
  for(let i=0;i<=6;i++){
    if(i===1)stamp=[.13,4.76,dt];
    tick(i*dt,small);
  }
  let affected=0;
  for(let i=3;i<calm.length;i+=4)if(Math.abs(calm[i]-observe.state[i])>.01)affected++;
  assert.ok(affected>2&&affected<2000,'localized footstep '+affected);
  console.log('Footstep changed density in',affected,'cells');
  tick(.7,small,-36);
  for(let i=1;i<=5;i++)tick(.7+i*dt,small,-36-i*.17);
  report();
}
assert.ok(maxSampler<=16,'texture unit budget');
console.log('Peak simultaneous texture bindings',maxSampler);
console.log('Transport, pressure, illumination, footstep, scroll and teleport checks passed.');
