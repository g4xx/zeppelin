// Units are metres. Material is the high byte of the sRGB tint.
// Triangle stream: position, face normal, tint + material, optional surface UV.
const mooring=[-1.85,14.4,-30],walls=[];
const stride=12;
function randomStream(seed){
  return ()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
}
function mesh(build){
  let data=new Float32Array((build===avenue?1520000:21000)*stride*3),i=0;
  if(build===avenue)walls.length=0;
  const sub=(a,b)=>a.map((v,j)=>v-b[j]);
  const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
  const unit=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)};
  const origin=[0,0],tl=[0,0],tr=[1,0],br=[1,1],bl=[0,1];
  function vertex(p,nx,ny,nz,k,id,uv){
    data[i++]=p[0];data[i++]=p[1];data[i++]=p[2];
    data[i++]=nx;data[i++]=ny;data[i++]=nz;
    data[i++]=(k>>16&255)/255;data[i++]=(k>>8&255)/255;
    data[i++]=(k&255)/255;data[i++]=id;
    data[i++]=uv[0];data[i++]=uv[1];
  }
  function tri(a,b,c,k,ta=origin,tb=origin,tc=origin){
    const j=b[0]-a[0],l=b[1]-a[1],m=b[2]-a[2];
    const d=c[0]-a[0],e=c[1]-a[1],f=c[2]-a[2];
    const nx=l*f-m*e,ny=m*d-j*f,nz=j*e-l*d;
    const len=Math.sqrt(nx*nx+ny*ny+nz*nz);
    if(len<1e-10)return;
    const id=(k>>>24)||(build===ship?5:0);
    if(i+36>data.length){
      const larger=new Float32Array(Math.ceil(data.length*1.35));
      larger.set(data);data=larger;
    }
    vertex(a,nx/len,ny/len,nz/len,k,id,ta);
    vertex(b,nx/len,ny/len,nz/len,k,id,tb);
    vertex(c,nx/len,ny/len,nz/len,k,id,tc);
  }
  function quad(a,b,c,d,k){tri(a,b,c,k);tri(a,c,d,k)}
  function card(a,b,c,d,id,tint=0xffffff){
    const k=(id<<24)|(tint&0xffffff);
    tri(a,b,c,k,bl,br,tr);tri(a,c,d,k,bl,tr,tl);
  }
  function box(x,y,z,w,h,d,k,u=0,v=0,t=0){
    const A=Math.cos(u),B=Math.sin(u),C=Math.cos(v),D=Math.sin(v),E=Math.cos(t),F=Math.sin(t);
    const p=[];
    for(let j=0;j<8;j++){
      let a=(j&1?w:-w)/2,b=(j&2?h:-h)/2,c=(j&4?d:-d)/2;
      [b,c]=[A*b-B*c,B*b+A*c];[a,c]=[C*a+D*c,C*c-D*a];
      p.push([x+E*a-F*b,y+F*a+E*b,z+c]);
    }
    for(let [a,b,c,d] of [[0,1,3,2],[4,5,7,6],[0,2,6,4],[1,3,7,5],[0,1,5,4],[2,3,7,6]])quad(p[a],p[b],p[c],p[d],k)
  }
  function rod(a,b,r,k,m=5){
    const n=unit(sub(b,a)),u=unit(cross(n,Math.abs(n[1])>.9?[1,0,0]:[0,1,0])),v=cross(n,u);
    let p,q;
    for(let j=0;j<=m;j++){
      const t=j*2*Math.PI/m,cs=r*Math.cos(t),sn=r*Math.sin(t);
      const x=u[0]*cs+v[0]*sn,y=u[1]*cs+v[1]*sn,z=u[2]*cs+v[2]*sn;
      const A=[a[0]+x,a[1]+y,a[2]+z],B=[b[0]+x,b[1]+y,b[2]+z];
      if(j)quad(p,A,B,q,k);
      p=A;q=B;
    }
  }
  build({rand:randomStream(412),tri,box,rod,quad,card,block:(...v)=>walls.push(v)});
  // The moored hull follows the avenue diagonally, clear of the facades.
  if(build===ship)for(let j=0;j<i;j+=stride)for(let a of [j,j+3]){
    let x=data[a],z=data[a+2];
    data[a]=-.613106*x-.79*z;data[a+2]=.79*x-.613106*z
  }
  return data.subarray(0,i)
}
function avenue(g){
  ground(g);
  city(g);
  street(g);
  train(g);
  traffic(g);
  collapse({...g,rand:randomStream(85231)});
  habitat(g);
  radio(g);
  interiors(g);
  reclaim(g);
  snag(g);
  towers(g);
}
// Collapse fans taper toward the lane. The walkable center stays open.
function collapse({rand,tri,quad,rod,block}){
 const rust=0x34e3527,ash=0x756960,damage=randomStream(39223);
 // Cast-off masonry breaks along the aggregate. Irregular bevelled blocks
 // replace the square fragments of the collapse piles.
 function fragment(x,y,z,w,h,d,k,u,v,t){
   const c=Math.cos(v),s=Math.sin(v),top=[],mid=[],low=[];
   for(let j=0;j<7;j++){
     const a=(j+.21*damage())*Math.PI*2/7;
     const r=.373+.267*damage(),dx=w*r*Math.cos(a),dz=d*r*Math.sin(a);
     const pt=(lift,scale)=>[x+(dx*c+dz*s)*scale,y+lift*h+dx*(u-.5)*.49+dz*(t-.5)*.37,z+(dz*c-dx*s)*scale];
     low.push(pt(-.47-.21*damage(),.86+.25*damage()));
     mid.push(pt(.145+.107*damage(),1));
     top.push(pt(.304+.227*damage(),.63+.274*damage()));
   }
   for(let j=0;j<7;j++){
     const b=(j+1)%7;
     tri(low[j],low[b],mid[j],k);tri(mid[j],low[b],mid[b],k);
     tri(mid[j],mid[b],top[j],0xc766959);tri(mid[b],top[j],top[b],k);
     tri(top[j],top[b],[x,y+h*.515,z],k);
   }
 }

 // A peeled concrete floor has three torn laminae. Their outside edges
 // weather independently, revealing a rusty lattice and aggregate.
 const weather=randomStream(87931);
 function slab(x,z,side,pitch,roll,turn){
   const {cos,sin}=Math,c=cos(pitch),s=sin(pitch);
   const p=(u,v,h)=>[x+side*(c*u-s*h),1.94+u*s+c*h+roll*v,z+v+turn*u];
   const corner=weather()*1.7-.85,cut=weather()*1.34+.42;
   const low=[],mid=[],crest=[],cap=[];
   const broken=(v,j)=>-3.49+cut*Math.max(0,1-Math.abs(v-corner)*2.5)+.22*j;
   for(let j=0;j<=16;j++){
     const v=j*1.18/16-.59,u=broken(v,weather()-.45);
     low.push(p(u+.18*weather(),v,-.159));
     mid.push(p(u-.15*weather(),v,-.065+.058*weather()));
     crest.push(p(u+.11*weather(),v,.09+.041*weather()));
     cap.push(p(u+.17*weather(),v,.157));
   }
   for(let j=0;j<16;j++){
     const edge=(a,b,k)=>quad(a[j],a[j+1],b[j+1],b[j],k);
     edge(low,mid,0xc736455);edge(mid,crest,weather()>.6?0xc92846b:0xc605342);
     edge(crest,cap,0xa18a70);
     const v=j*1.18/16-.59,w=v+1.18/16;
     quad(low[j],low[j+1],p(-1.63,w,-.159),p(-1.63,v,-.159),0x554b3b);
     quad(cap[j],cap[j+1],p(-1.63,w,.157),p(-1.63,v,.157),ash);
   }
   for(const v of [-.59,.59]){
     const j=v<0?0:16;
     const height=h=>p(-1.63,v,h);
     quad(low[j],mid[j],height(-.029),height(-.159),0xc564d47);
     quad(mid[j],crest[j],height(.107),height(-.029),0xc847766);
     quad(crest[j],cap[j],height(.157),height(.107),0x8e816e);
     let last=[height(-.159),height(-.029),height(.107),height(.157)];
     for(let k=1;k<=15;k++){
       const u=-1.63+k*.351;
       const depth=k<5?weather()*.125:.007;
       const row=[p(u,v,-.159),p(u,v+depth,-.061+weather()*.069),p(u,v+depth*.66,.105),p(u,v,.157)];
       for(let n=0;n<3;n++)quad(last[n],last[n+1],row[n+1],row[n],[0x6a6158,0xc776556,0x948671][n]);
       last=row;
     }
   }
   for(const h of [-.159,.157])quad(p(-1.63,-.59,h),p(-1.63,.59,h),p(3.635,.59,h),p(3.635,-.59,h),h>0?ash:0x554b3b);
   for(let j=0;j<5;j++){
     const v=j*.248-.485,a=broken(v,-.68);
     const base=p(a+.62,v,.049),tip=p(a-.38*weather(),v,.036+weather()*.1);
     rod(base,tip,.019,rust);
     rod(tip,p(a-.27-weather()*.51,v+weather()*.32-.16,.06-weather()*.66),.016,rust,4);
     if(j<4)rod(p(a,v,.05),p(broken(v+.248,-.68),v+.248,.045),.014,rust,4);
   }
 }

 for(const [side,z,span] of [[1,-6,3.8],[1,-28,3.6],[-1,-39,5.2],[1,-46,5.4],[-1,-58,4.3],[1,-68,4.7],[-1,-84,5.8]]){
  let x=side*8.6;
  block(side*(9.6-span*.5),z,span,4.1);
  // Slabs anchored to the remains of first-floor balconies.
  let pitch=.46+rand()*.36;
  for(let i=0;i<3;i++){
   let cz=z+(i-1)*1.21;
   slab(x,cz,side,pitch,.14*rand(),.1*rand());
   for(let j=0;j<7;j++){
    const a=[x-side*3.35*Math.cos(pitch),1.94-3.35*Math.sin(pitch),cz-.51+j*.16];
    const b=[a[0]-side*(.35+rand()),a[1]+rand()*.64,a[2]+rand()*.3];
    rod(a,b,.016,rust,4);
    rod(b,[b[0]+rand()-.5,b[1]+rand()*.52,b[2]+rand()*.36],.016,rust,4)
   }
  }
  for(let i=0;i<132;i++){
   let t=rand(),u=rand()*2-1;
   let cx=side*(9.5-t*span),cz=z+u*3.7;
   let h=Math.max(0,(1-t)*(1-u*u));
   let w=.09+rand()*(.32+h*1.14);
   const p=(a,b,c)=>[cx+a*w,.24*w+h*1.78+b*w*.85,cz+c*w];
   const k=[0x675c51,0x897d6d,0x4a4641,0x8e5840][i%4];
   if(i%6===0)for(let f of models[i%12])tri(p(...f.slice(0,3)),p(...f.slice(3,6)),p(...f.slice(6)),k);
   else fragment(cx,h*1.73,cz,w,w*.69,w*1.32,k,rand(),rand()*4,rand())
  }
  // Bent steel beams and broken reinforced columns.
  for(let j=0;j<3;j++){
   let a=[side*(6.3+rand()*2),.23,z+rand()*3-1.5],b=[side*(7+rand()*3),2.6+rand()*3.4,z+rand()*4-2];
   for(let s of [-1,1])rod([a[0]+s*.08,a[1],a[2]],[b[0]+s*.08,b[1],b[2]],.075,rust,4);
   for(let i=0;i<8;i++){
    let t=i/8;
    let [X,Y,Z]=a.map((v,k)=>v*(1-t)+b[k]*t);
    rod([X-.11,Y,Z],[X+.11,Y,Z],.02,0x31271e,4)
   }
  }
 }
 // Street trees stripped of leaves, with splintered secondary branches.
 function branch(a,dx,dy,dz,r,n){
  const b=[a[0]+dx,a[1]+dy,a[2]+dz];
  rod(a,b,r,0x392d25,6);
  if(n<=0)return;
  for(let j=0;j<2;j++){
   let f=j?.49:.84;
   branch(b,dx*f+(rand()-.5)*dy,dy*(.44+rand()*.4),dz*f+(rand()-.5)*dy,r*(j?.54:.73),n-1)
  }
 }
 for(const [x,z] of [[7.25,-19],[-6.8,-37],[6.62,-51],[-7,-61],[6.65,-72]]){
  branch([x,0,z],-.25*Math.sign(x),2.18,.06,.147,7);
  block(x,z,.6,.6)
 }
}
