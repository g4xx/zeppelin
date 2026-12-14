// Exercise the portable file's real image loader, input handlers, update loop,
// camera and renderer with an EGL framebuffer. The small host below supplies
// the DOM events. No browser, compositor, OS pointer lock or audio device runs.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {context,decode}=require('./native.cjs');
const width=Number(process.env.WIDTH||768),height=Number(process.env.HEIGHT||432);
const gl=context(width,height),elements=new Map();
let queued,requests=0;
const screen={getContext:()=>gl,clientWidth:width,clientHeight:height,
  focus(){},requestPointerLock(){requests++}};
const doc={
  hidden:false,pointerLockElement:null,
  querySelector(name){
    if(name==='canvas')return screen;
    if(!elements.has(name))elements.set(name,{hidden:name==='#meter',textContent:''});
    return elements.get(name);
  },
  exitPointerLock(){this.pointerLockElement=null}
};
Object.assign(globalThis,{
  innerWidth:width,innerHeight:height,devicePixelRatio:1,window:{},document:doc,
  requestAnimationFrame:fn=>{queued=fn},
  Image:class {
    set src(value){this.value=value}
    async decode(){
      const key=Object.keys(maps.sizes).find(k=>maps[k]===this.value);
      Object.assign(this,decode(this.value,...maps.sizes[key]));
    }
  }
});
const html=fs.readFileSync(process.env.FILE||'Dustfall.html','utf8');
let chunks=0;
for(const [,source] of html.matchAll(/<script>([\s\S]*?)<\/script>/g))
  vm.runInThisContext(source,{filename:'offline-'+(++chunks)+'.js'});
assert(chunks>10);
const run=code=>vm.runInThisContext(code);
setImmediate(()=>{
  assert(queued,'initial animation callback');
  doc.querySelector('#intro').onclick();
  assert.equal(requests,0);
  let t=performance.now(),index=0;
  const tick=(ms=1000/24)=>{const fn=queued;queued=null;fn(t+=ms);assert(queued)};
  window.onkeydown({code:'KeyD'});
  for(let i=0;i<5;i++)tick(100);
  window.onkeyup({code:'KeyD'});
  assert(run('x>.48&&Math.abs(z-5)<.004'));
  window.onkeydown({code:'KeyB'});tick();
  assert(run('economy&&canvas.width<=innerWidth*.84'));
  window.onkeydown({code:'KeyB'});tick();
  window.onkeydown({code:'KeyG'});tick();assert(run('indirectView'));
  window.onkeydown({code:'KeyG'});tick();assert(run('!indirectView'));
  window.onkeydown({code:'KeyV'});tick();assert(run('hideDust'));
  window.onkeydown({code:'KeyV'});tick();assert(run('!hideDust'));
  window.onkeydown({code:'KeyL'});
  assert.equal(requests,1);
  doc.pointerLockElement=screen;doc.onpointerlockchange();
  const image=()=>{
    const file='.work/capture-test-'+process.pid+'.png';
    gl.save(file);
    try{return fs.readFileSync(file)}finally{fs.unlinkSync(file)}
  };
  const beforeBlur=image();
  window.onblur();tick();
  assert(!doc.pointerLockElement&&run('!active&&panel.hidden&&!note.textContent'));
  assert(beforeBlur.equals(image()),'blur preserves the frame');
  window.onfocus();tick();
  assert(run('active&&!locked&&panel.hidden'));
  const beforePhoto=image();
  window.onkeydown({code:'KeyP'});tick();
  window.onblur();tick();window.onfocus();tick();
  assert(run('photo&&!active&&panel.hidden&&meter.hidden&&!note.textContent'));
  assert(beforePhoto.equals(image()),'photo survives the region picker returning focus');
  window.onkeydown({code:'KeyP'});tick();
  assert(run('active&&!photo')&&!beforePhoto.equals(image()));
  window.onkeydown({code:'Escape'});tick();
  window.onblur();window.onfocus();tick();
  assert(run('!active&&!panel.hidden'));
  doc.querySelector('#intro').onclick();
  assert.equal(requests,1);
  console.log('Offline loader, input, frame loop, pixel-identical captures, resume and menu checks passed.');
  if(!process.env.TOUR)return;
  fs.mkdirSync('.work/walk',{recursive:true});
  // A cut only changes the initial pose. Motion in every shot comes from the
  // same per-frame player code and inputs used by the browser.
  for(const [pose,length,walk,turn,nod] of [
    [[0,5,0,.127,.1],75,true,.18,.61],
    [[.06,2.1,-.38,-.144,9],45,true,2.68,.78],
    [[.04,-8.6,-.032,.267,16],61,true,-3.04,-2.61],
    [[0,-13.7,.068,.011,4.7],52,true,2.41,.7],
    [[0,-36.05,-.049,.032,25],63,true,.54,-.54]
  ]){
    if(process.env.SHOT&&index!==Number(process.env.SHOT)){index+=length;continue}
    run('[x,z,yaw,pitch,time]='+JSON.stringify(pose)+';pan=yaw;tilt=pitch;vx=vz=phase=0;groundLevel=walkFloor(x,z)*.78;resolution=1;');
    for(let i=0;i<8;i++){run('count=0;');tick()}
    if(walk)window.onkeydown({code:'KeyW'});
    for(let i=0;i<length;i++){
      run('count=0;look('+turn+','+nod+')');
      tick();gl.save('.work/walk/'+String(index++).padStart(4,'0')+'.png');
    }
    window.onkeyup({code:'KeyW'});
    console.log('Shot finished at',run('[x,z]'),index,'frames');
  }
  window.onpagehide();
});
