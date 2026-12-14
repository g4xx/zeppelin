'use strict';
// WebGL 2 frame graph: cached sun depth, reflected scene, opaque HDR,
// camera-reprojected resolve, volumetric dust, lens and floating particles.
function renderer(canvas,images){
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:false,powerPreference:'high-performance'});
  if(!gl||!gl.getExtension('EXT_color_buffer_float'))throw Error('WebGL 2 with floating-point render targets is required. Enable hardware acceleration.');
  const af=gl.getExtension('EXT_texture_filter_anisotropic');
  const locations=new Map();
  function program(vert,frag){
    const p=gl.createProgram();
    for(const [type,src] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
      const s=gl.createShader(type);
      gl.shaderSource(s,src);gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(p,s);gl.deleteShader(s);
    }
    gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
    locations.set(p,new Map());
    return p;
  }
  function uniform(p,key){
    const table=locations.get(p);
    if(!table.has(key))table.set(key,gl.getUniformLocation(p,key));
    return table.get(key);
  }
  const shadow=program(vertex(true),reflectFS),spot=program(vertex(false),reflectFS);
  const main=program(vertex(false),surface);
  const reflected=program(vertex(false),reflection),prepare=program(screenVertex,post);
  const resolve=program(screenVertex,temporal),optics=program(screenVertex,lens);
  const scatter=program(screenVertex,medium),particles=program(moteVertex,moteFragment);
  const upload=(data,visibility)=>{
    const mesh=makeBatches(data,visibility),vao=gl.createVertexArray();
    const {vertices,elements}=indexVertices(mesh.bytes);
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,elements,gl.STATIC_DRAW);
    const layout=[[3,gl.FLOAT,false,0],[3,gl.BYTE,true,12],[4,gl.UNSIGNED_BYTE,true,16],[2,gl.UNSIGNED_SHORT,true,20],[1,gl.UNSIGNED_BYTE,false,15]];
    layout.forEach(([n,type,normalized,offset],j)=>{
      gl.enableVertexAttribArray(j);gl.vertexAttribPointer(j,n,type,normalized,24,offset);
    });
    const batches=mesh.groups,elementCount=elements.length;
    // Keep only ranges and bounds in the CPU-side draw list.
    return camera=>{
      gl.bindVertexArray(vao);
      if(!camera){
        gl.drawElements(gl.TRIANGLES,elementCount,gl.UNSIGNED_INT,0);
        return;
      }
      const {front,right,up,eye,scale}=camera;
      // Test each bounding box directly against all five frustum planes.
      // A diagonal can be several times larger than a narrow tower's depth.
      const planes=[front];
      for(const sign of [-1,1]){
        planes.push(front.map((f,i)=>f*scale[0]+right[i]*sign));
        planes.push(front.map((f,i)=>f*scale[1]+up[i]*sign));
      }
      let start=0,end=0;
      visible:for(const b of batches){
        const x=b.x-eye[0],y=b.y-eye[1],z=b.z-eye[2];
        const maxD=Math.min(camera.far||159,b.reach===159?159:b.reach*(camera.detail||1));
        const dx=Math.max(0,Math.abs(x)-b.hx),dy=Math.max(0,Math.abs(y)-b.hy),dz=Math.max(0,Math.abs(z)-b.hz);
        if(dx*dx+dy*dy+dz*dz>maxD*maxD)continue;
        if(camera.clipWater&&(b.hi[1]<waterLine||b.reach<=26))continue;
        for(const [a,c,d] of planes){
          if(a*x+c*y+d*z+Math.abs(a)*b.hx+Math.abs(c)*b.hy+Math.abs(d)*b.hz<0)continue visible;
        }
        if(camera.far===5&&(b.lo[1]>2.5||b.hi[0]<eye[0]-6||b.lo[0]>eye[0]+6||
           b.hi[2]<eye[2]-6||b.lo[2]>eye[2]+6))continue;
        if(b.start!==end){
          if(end>start)gl.drawElements(gl.TRIANGLES,end-start,gl.UNSIGNED_INT,start*4);
          start=b.start;
        }
        end=b.start+b.count;
      }
      if(end>start)gl.drawElements(gl.TRIANGLES,end-start,gl.UNSIGNED_INT,start*4);
    };
  };
  const town=upload(mesh(avenue),maps.occlusion?unpack('occlusion'):null);
  const air=upload(mesh(ship)),actors=upload(mesh(airborne));
  const T=gl.TEXTURE_2D,V=gl.TEXTURE_3D;
  function sampler(type,min,mag,wrap){
    gl.texParameteri(type,gl.TEXTURE_MIN_FILTER,min);gl.texParameteri(type,gl.TEXTURE_MAG_FILTER,mag);
    for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(type,p,wrap);
    if(type===V)gl.texParameteri(type,gl.TEXTURE_WRAP_R,wrap);
  }
  function image(key){
    const t=gl.createTexture();gl.bindTexture(T,t);
    gl.texImage2D(T,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,images[key]);
    gl.generateMipmap(T);
    sampler(T,gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR,gl.CLAMP_TO_EDGE);
    if(af)gl.texParameterf(T,af.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(key==='plants'?4:8,gl.getParameter(af.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    return t;
  }
  function unpack(key){
    const raw=atob(maps[key]),a=new Uint8Array(raw.length);
    for(let i=0;i<raw.length;i++)a[i]=raw.charCodeAt(i);
    return a;
  }
  function volume(key,w,h,d){
    const t=gl.createTexture();gl.bindTexture(V,t);
    const rgb=key==='probes';
    gl.texImage3D(V,0,rgb?gl.RGBA8:gl.R8,w,h,d,0,rgb?gl.RGBA:gl.RED,gl.UNSIGNED_BYTE,unpack(key));
    sampler(V,gl.LINEAR,gl.LINEAR,key==='cloud'?gl.REPEAT:gl.CLAMP_TO_EDGE);
    return t;
  }
  function single(w,h,bytes,repeat,pair=false){
    const t=gl.createTexture();gl.bindTexture(T,t);
    gl.texImage2D(T,0,pair?gl.RG8:gl.R8,w,h,0,pair?gl.RG:gl.RED,gl.UNSIGNED_BYTE,bytes);
    sampler(T,gl.LINEAR,gl.LINEAR,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE);
    return t;
  }
  const rng=randomStream(3169);
  const noiseTex=single(256,256,Uint8Array.from({length:65536},()=>rng()*256),true);
  function roadField(){
    const ao=unpack('contact'),height=unpack('elevation'),bytes=new Uint8Array(ao.length*2);
    for(let i=0;i<ao.length;i++){bytes[2*i]=ao[i];bytes[2*i+1]=height[i]}
    return single(400,2048,bytes,false,true);
  }
  const contact=roadField();
  const cloud=volume('cloud',96,96,96),probes=volume('probes',128,232,242);
  const obstacles=volume('obstacles',160,144,241);
  const atlas=image('albedo'),plants=image('plants'),earth=image('earth');
  const detailMap=image('detail'),asphalt=image('asphalt'),ruin=image('ruin'),prints=image('print'),relayMap=image('relay');

  function buffer(w,h,depth=false,sunMap=false){
    const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);
    const c=gl.createTexture();
    gl.bindTexture(T,c);
    gl.texImage2D(T,0,sunMap?gl.R8:gl.RGBA16F,w,h,0,sunMap?gl.RED:gl.RGBA,sunMap?gl.UNSIGNED_BYTE:gl.HALF_FLOAT,null);
    sampler(T,gl.LINEAR,gl.LINEAR,gl.CLAMP_TO_EDGE);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,T,c,0);
    let d;
    if(depth){
      d=gl.createTexture();gl.bindTexture(T,d);
      gl.texImage2D(T,0,gl.DEPTH_COMPONENT24,w,h,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
      sampler(T,sunMap?gl.LINEAR:gl.NEAREST,sunMap?gl.LINEAR:gl.NEAREST,gl.CLAMP_TO_EDGE);
      if(sunMap){
        gl.texParameteri(T,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
        gl.texParameteri(T,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);
      }
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,T,d,0);
    }
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Floating-point framebuffer unavailable.');
    return {f,c,d,w,h};
  }
  function dispose(t){
    if(!t)return;
    if(t.d)gl.deleteTexture(t.d);
    gl.deleteTexture(t.c);gl.deleteFramebuffer(t.f);
  }
  function begin(p,b,values,tex){
    gl.useProgram(p);gl.bindFramebuffer(gl.FRAMEBUFFER,b.f);gl.viewport(0,0,b.w,b.h);
    if(b.d){gl.enable(gl.DEPTH_TEST);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)}
    else {gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(null)}
    for(const [key,v] of Object.entries(values)){
      const loc=uniform(p,key);
      if(loc!==null)typeof v==='number'?gl.uniform1f(loc,v):gl['uniform'+v.length+'fv'](loc,v);
    }
    let i=0;
    for(const [name,t] of Object.entries(tex)){
      const loc=uniform(p,name);
      if(loc===null)continue;
      gl.activeTexture(gl.TEXTURE0+i);
      gl.bindTexture(t===cloud||t===probes||t===obstacles?V:T,t);
      gl.uniform1i(loc,i++);
    }
  }
  function scene(p,b,camera,tex,pos){
    begin(p,b,camera||{time:0,farShadow:b===highDepth?1:0},tex);
    const move=uniform(p,'offset');
    gl.uniform3f(move,0,0,0);town(camera);
    gl.uniform3fv(move,pos);air();
    if(p!==shadow){gl.uniform3f(move,0,0,0);actors()}
  }
  function screenPass(p,b,values,tex){
    begin(p,b,values,tex);gl.drawArrays(gl.TRIANGLES,0,3);
  }
  const sunSize=Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE),4096);
  const depth=buffer(sunSize,sunSize,true,true),scanner=buffer(1536,1536,true,true);
  const highDepth=buffer(2048,2048,true,true);
  scene(shadow,depth,null,{plants},mooring);
  scene(shadow,highDepth,null,{plants},mooring);
  // One fixed perspective covers the entire sweep from the gimbal pivot.
  // Cache the occluders once. The beam angle and the lit surfaces still
  // change every frame without rerendering the street from the lamp.
  const scan={
    eye:[mooring[0],mooring[1]-2.825,mooring[2]],front:[0,-Math.SQRT1_2,Math.SQRT1_2],
    right:[1,0,0],up:[0,Math.SQRT1_2,Math.SQRT1_2],jitter:[0,0],scale:[.73,.73],far:36,time:0
  };
  begin(spot,scanner,scan,{plants});
  gl.uniform3f(uniform(spot,'offset'),0,0,0);
  town(scan);
  const objects={shade:depth.d,upperShade:highDepth.d,spotMap:scanner.d,atlas,detailMap,asphalt,ruin,earth,contact,probes,cloud,plants,prints,relayMap};
  // Three fixed, shadow-casting room lights. Only the nearest light needs a
  // shadow texture at a given moment. Cache the rendered maps across visits.
  const fixtures=rooms.map(room=>({pos:[room.x+Math.sign(room.x)*2.52,2.38,room.z-.42]}));
  function lightAt(eye){
    const dist=({pos})=>Math.hypot(pos[0]-eye[0],pos[2]-eye[2]);
    const light=fixtures.reduce((best,l)=>dist(l)<dist(best)?l:best);
    if(!light.map){
      light.map=buffer(768,768,true,true);
      const look={eye:light.pos,front:[0,-1,0],right:[1,0,0],up:[0,0,1],jitter:[0,0],scale:[3.6,3.6],far:5,time:0};
      begin(spot,light.map,look,{plants});
      gl.uniform3f(uniform(spot,'offset'),0,0,0);
      town(look);
    }
    objects.roomMap=light.map.d;
    return light.pos;
  }
  // Simulation time advances independently from TAA and render resolution.
  // The clipmap scrolls by whole cells, retaining all overlapping state.
  const advection=program(screenVertex,transport);
  const measure=program(screenVertex,divergence);
  const relax=program(screenVertex,relaxPressure);
  const project=program(screenVertex,projectFlow);
  const illuminate=program(screenVertex,lightFlow);
  let fluid;
  function simulate(current,resources){
    const small=!!current.budget;
    if(!fluid||fluid.small!==small){
      if(fluid)for(const t of fluid.maps)dispose(t);
      const grid=small?[78,18,114,.28]:[108,24,156,.2];
      const maps=Array.from({length:6},()=>buffer(grid[0]*6,grid[2]*(grid[1]/6)));
      fluid={grid,small,maps,clock:-1,origin:0,past:0};
    }
    const {grid,maps}=fluid;
    const [state,estimate,p0,p1]=maps;
    const period=small?1/14:1/24;
    const now=current.time;
    const start=Math.round((Math.max(-96,Math.min(12-grid[2]*grid[3],
      current.eye[2]-grid[2]*grid[3]*.5)))/grid[3])*grid[3];
    let dt=now-fluid.clock;
    const reset=fluid.clock<0||dt<-.00001||dt>.35||Math.abs(start-fluid.origin)>3.;
    if(reset||dt>=period-.00001){
      const ticks=reset?1:Math.floor((dt+.00001)/period);
      const stepTime=Math.min(.096,period*ticks);
      const values={...current,grid,zStart:start,oldStart:fluid.origin,firstStep:reset?1:0,stepTime};
      screenPass(advection,estimate,values,{state:state.c,obstacles,cloud});
      screenPass(measure,p0,values,{estimate:estimate.c});
      let a=p0,b=p1;
      for(let k=0;k<(small?1:4);k++){
        screenPass(relax,b,values,{pressure:a.c});
        [a,b]=[b,a];
      }
      screenPass(project,state,values,{estimate:estimate.c,pressure:a.c,obstacles});
      screenPass(illuminate,maps[5],values,{state:state.c,shade:depth.d,upperShade:highDepth.d,probes});
      [maps[4],maps[5]]=[maps[5],maps[4]];
      fluid.past=reset?start:fluid.origin;
      fluid.origin=start;
      fluid.clock=reset?now:fluid.clock+ticks*period;
      fluid.warm=!reset;
    }
    current.flowMix=fluid.warm?Math.max(0,Math.min(1,(now-fluid.clock)/period)):1;
    current.grid=grid;current.zStart=fluid.origin;current.oldStart=fluid.past;
    resources.flowLight=maps[4].c;
    resources.previousLight=fluid.warm?maps[5].c:maps[4].c;
  }
  let hdr,mirror,opaque,mist,history,next,last=null,frame=0,exposure=1.04,lowCost=false;
  const samples=[[.5,1/3],[.25,2/3],[.75,1/9],[.125,4/9],[.625,7/9],[.375,2/9],[.875,5/9],[.0625,8/9]];
  return (w,h,view,pos)=>{
    if(!hdr||hdr.w!==w||hdr.h!==h||!!view.lowCost!==lowCost){
      lowCost=!!view.lowCost;
      for(const t of [hdr,mirror,opaque,mist,history,next])dispose(t);
      canvas.width=w;canvas.height=h;
      hdr=buffer(w,h,true);mirror=buffer(Math.ceil(w*.348),Math.ceil(h*.348),true);
      const fraction=lowCost?.45:.64;
      opaque=buffer(w,h);mist=buffer(Math.ceil(w*fraction),Math.ceil(h*fraction));
      history=buffer(w,h);next=buffer(w,h);
      last=null;frame=0;
    }
    const sub=samples[frame%8],jitter=[(sub[0]-.4453125)/w,(sub[1]-.5)/h];
    const {lamp,target}=view;
    const axis=target.map((n,i)=>n-lamp[i]),length=Math.hypot(...axis);
    const aim=axis.map(n=>n/length);
    const lightOn=Math.min(1,Math.max(0,(view.eye[2]+64)/12));
    const current={indirectView:0,hideDust:0,detail:lowCost?.72:1,budget:lowCost?1:0,fixture:lightAt(view.eye),spanX:maps.spanX||22,stampC:[0,0,-10],stampD:[0,0,-10],signal:0,stampA:[0,0,-10],stampB:[0,0,-10],...view,aim,projector:scan.eye,
      scanFront:scan.front,scanUp:scan.up,scanWidth:2*scan.scale[0],lightOn,
      jitter,screenTexel:[1/w,1/h]};
    const reflectedVector=([x,y,z])=>[x,-y,z];
    const mirrored={...current,detail:lowCost?.138:.245,far:lowCost?24:43,clipWater:true,eye:[view.eye[0],2*waterLine-view.eye[1],view.eye[2]],
      front:reflectedVector(view.front),right:reflectedVector(view.right),up:reflectedVector(view.up)};
    // The top half of a level shot cannot contain horizontal water.
    const lowestRay=view.front[1]-Math.abs(view.right[1])*view.scale[0]-Math.abs(view.up[1])*view.scale[1];
    if(lowestRay<-.019&&!current.indirectView)scene(reflected,mirror,mirrored,objects,pos);
    scene(main,hdr,current,{...objects,mirrorMap:mirror.c},pos);
    screenPass(prepare,opaque,current,{scene:hdr.c,cloud});
    const old=last||current;
    const valid=last&&frame>0&&current.indirectView===old.indirectView&&
      Math.abs(view.time-last.time)<.2&&Math.hypot(...view.eye.map((v,i)=>v-old.eye[i]))<1.6?1:0;
    screenPass(resolve,next,{...current,oldEye:old.eye,oldFront:old.front,oldRight:old.right,oldUp:old.up,
      oldScale:old.scale,valid},{scene:opaque.c,previousMap:history.c});
    const resources={scene:next.c,shade:depth.d,upperShade:highDepth.d,spotMap:scanner.d,noiseTex,cloud,obstacles,probes};
    const clearAir=+(!!current.indirectView||!!current.hideDust);
    if(!clearAir){
      simulate(current,resources);
      screenPass(scatter,mist,current,resources);
    }
    const interior=roomAt(view.eye[0],view.eye[2]);
    const depthInside=interior?Math.min(1,Math.max(0,(Math.abs(view.eye[0])-Math.abs(interior.x)+.72)/2.92)):0;
    const targetEV=current.indirectView?1.64:1.086+.85*depthInside;
    exposure+=(targetEV-exposure)*(valid?1-Math.exp(-Math.max(0,view.time-old.time)*2.7):1);
    const display={w,h,f:null};
    screenPass(optics,display,{time:view.time,exposure,clearAir},{scene:next.c,mist:mist.c,noiseTex});
    if(!clearAir){
      begin(particles,display,current,resources);
      gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
      gl.drawArrays(gl.POINTS,0,lowCost?880:1880);gl.disable(gl.BLEND);
    }
    [history,next]=[next,history];
    last=current;frame++;
  };
}

// Spatially sorted, compact interleaved vertices. Opaque triangles precede
// leaf cutouts so that most hidden vegetation fails the hardware depth test.
function makeBatches(data,visibility){
  const smooth=curvedNormals(data);
  const baked=visibility?.length===data.length/stride;
  const cells=new Map(),n=data.length/(stride*3),index=new Uint16Array(n);
  for(let j=0,i=0;j<n;j++,i+=stride*3){
    const x=(data[i]+data[i+stride]+data[i+stride*2])/3;
    const z=(data[i+2]+data[i+stride+2]+data[i+stride*2+2])/3;
    const id=data[i+9];
    // Discard sub-pixel screws, grit and foliage patches well inside the
    // distant dust bank. Group tall structures separately from street detail.
    const span=Math.max(Math.abs(x-data[i]),Math.abs(z-data[i+2]),
      Math.abs(data[i+1]-data[i+1+stride]),Math.abs(data[i+1]-data[i+1+2*stride]),
      Math.abs(data[i+stride]-data[i+2*stride]),Math.abs(data[i+2+stride]-data[i+2+2*stride]));
    const reach=span<.04?15:span<.092?26:span<.17?43:span<.34?67:159;
    const tier=data[i+1]>29?3:data[i+1]>11?2:data[i+1]>4.55?1:0;
    const tile=tier===0?5.25:tier===1?8:12;
    const key=(id>=32&&id<48?1e8:0)+reach*1e5+tier*2e4-Math.floor(z/tile)*128+Math.floor(x/tile);
    let group=cells.get(key);
    if(!group){
      group={id:cells.size,key,reach,count:0,lo:[Infinity,Infinity,Infinity],hi:[-Infinity,-Infinity,-Infinity]};
      cells.set(key,group);
    }
    group.count+=3;
    index[j]=group.id;
  }
  const unsorted=Array.from(cells.values()),groups=unsorted.slice().sort((a,b)=>a.key-b.key);
  let length=0;
  for(const g of groups){g.start=g.write=length;length+=g.count}
  const bytes=new Uint8Array(length*24),floats=new Float32Array(bytes.buffer),shorts=new Uint16Array(bytes.buffer);
  for(let j=0,i=0;j<n;j++){
    const g=unsorted[index[j]];
    for(let k=0;k<3;k++,i+=stride){
      const base=g.write++*24;
      for(let a=0;a<3;a++){
        const v=data[i+a];
        g.lo[a]=Math.min(g.lo[a],v);g.hi[a]=Math.max(g.hi[a],v);
        floats[base/4+a]=v;
        bytes[base+12+a]=Math.round(data[i+3+a]*127);
        bytes[base+16+a]=Math.round(data[i+6+a]*255);
      }
      smooth(i,bytes,base);
      bytes[base+15]=baked?visibility[i/stride]:255;
      bytes[base+19]=data[i+9];
      shorts[base/2+10]=Math.round(data[i+10]*65535);
      shorts[base/2+11]=Math.round(data[i+11]*65535);
    }
  }
  for(const g of groups){
    [g.x,g.y,g.z]=g.lo.map((v,k)=>(v+g.hi[k])*.5);
    [g.hx,g.hy,g.hz]=g.hi.map((v,k)=>.21+.5*(v-g.lo[k]));
  }
  return {bytes,groups};
}

// Angle-weighted corner normals for curved parts. Match positions across
// triangle seams, respecting the material boundary and sharp creases.
// Keep the original geometric normals for the offline visibility bake.
function curvedNormals(data){
  const count=data.length/stride;
  const limit=new Float32Array(64).fill(2);
  for(const [id,dot] of [[5,.74],[6,.82],[7,.79],[9,.71],[13,.57],[16,.56],[17,.29],[21,.73],[26,.34],[27,.39],[30,.52]])limit[id]=dot;
  const mask=count<100000?65535:524287;
  const heads=new Int32Array(mask+1).fill(-1),next=new Int32Array(count);
  const angle=new Uint8Array(count);
  function slot(i){
    return (Math.imul(Math.round(data[i]*8192),73856093)^
      Math.imul(Math.round(data[i+1]*8192),19349663)^
      Math.imul(Math.round(data[i+2]*8192),83492791))&mask;
  }
  for(let i=0,j=0;i<data.length;i+=stride,j++){
    if(limit[data[i+9]]>1)continue;
    const h=slot(i);
    next[j]=heads[h];heads[h]=j;
    const a=i+(j%3===2?-2:1)*stride,b=i+(j%3===0?2:-1)*stride;
    const u=data[a]-data[i],v=data[a+1]-data[i+1],w=data[a+2]-data[i+2];
    const x=data[b]-data[i],y=data[b+1]-data[i+1],z=data[b+2]-data[i+2];
    const t=(u*x+v*y+w*z)/Math.sqrt((u*u+v*v+w*w)*(x*x+y*y+z*z)||1);
    angle[j]=1+Math.acos(Math.max(-1,Math.min(1,t)))*80;
  }
  return (i,bytes,base)=>{
    if(!angle[i/stride])return;
    const nx=data[i+3],ny=data[i+4],nz=data[i+5];
    const id=data[i+9],threshold=limit[id];
    let x=0,y=0,z=0;
    for(let j=heads[slot(i)];j!==-1;j=next[j]){
      const k=j*stride;
      if(data[k+9]!==id||Math.abs(data[i]-data[k])>.00002||
         Math.abs(data[i+1]-data[k+1])>.00002||Math.abs(data[i+2]-data[k+2])>.00002)continue;
      const d=nx*data[k+3]+ny*data[k+4]+nz*data[k+5];
      if(d<threshold)continue;
      x+=data[k+3]*angle[j];y+=data[k+4]*angle[j];z+=data[k+5]*angle[j];
    }
    const scale=127/Math.sqrt(x*x+y*y+z*z||1);
    bytes[base+12]=Math.round(x*scale);
    bytes[base+13]=Math.round(y*scale);
    bytes[base+14]=Math.round(z*scale);
  };
}

// Merge byte-identical vertices after sorting. A direct-mapped cache bounds
// the temporary allocation. A hash collision can only miss a reuse, since
// every word, including UV bounds and two-sided occlusion, is compared.
function indexVertices(bytes){
  const words=new Uint32Array(bytes.buffer,bytes.byteOffset,bytes.byteLength/4);
  const elements=new Uint32Array(words.length/6);
  const slots=new Int32Array(65536).fill(-1);
  let length=0;
  for(let i=0,v=0;i<words.length;i+=6,v++){
    let h=Math.imul(words[i],0x8da6b343)^Math.imul(words[i+1],0xd8163841)^
      Math.imul(words[i+2],0xcb1ab31f)^words[i+3];
    h=(h^(h>>>16))&65535;
    const j=slots[h];
    if(j>=0&&words[j]===words[i]&&words[j+1]===words[i+1]&&words[j+2]===words[i+2]&&
       words[j+3]===words[i+3]&&words[j+4]===words[i+4]&&words[j+5]===words[i+5]){
      elements[v]=j/6;
    }else{
      slots[h]=length;
      elements[v]=length/6;
      for(let k=0;k<6;k++)words[length++]=words[i+k];
    }
  }
  return {vertices:bytes.subarray(0,length*4),elements};
}
