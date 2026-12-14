// The high district beyond the low street fronts. Each deck is swept between
// two independently damaged rings. A vertical core and surviving outriggers
// carry the load where the outer wall and the slab have fallen through.
function towers({quad,tri,rod,box}){
  const {sin,cos,abs,pow,min,max,floor,PI}=Math;
  const steel=0x3433834,rust=0x3584035,ledge=0x948978,soffit=0x49453d;
  function highrise(X,Z,rx,rz,floors,style,drift,skin,seed){
    const r=randomStream(seed);
    const n=style===2?18:16,step=2*PI/n;
    const floorH=style===0?3.41:3.72;
    const hinge=floor(floors*(.48+r()*.19)),dents=2+floor(r()*5);
    const yaw=.22*(r()-.5),twist=(r()-.5)*.11;
    const rib=style===0?0xaba391:style===2?0x3495452:0x756858;
    const scarp=r()*2*PI,voidCenter=scarp+1.57,voidLevel=hinge+1+r()*3;
    const power=style===2?.86:.33;
    const shoulder=d=>Math.sign(d)*pow(abs(d),power);
    const px=[],loss=[],limit=[],windows=[];
    for(let i=0;i<n;i++){
      const a=step*(i+.5);
      px.push([shoulder(cos(a)),shoulder(sin(a))]);
      const scar=max(0,cos(a-scarp));
      const b=floors-floor(scar*scar*dents+.55*r()+.58);
      limit.push(b);
      loss.push(floor(1.7*r()+2*scar+1.2));
      windows.push([0x8314044,0x8293033,0x8404b4c,0x8252a29][floor(r()*4)]);
    }
    function surface(f,i){
      const notch=pow(max(0,cos(i*step-voidCenter)),4);
      const breach=max(0,(1-abs(f-voidLevel)/3.7))*notch;
      const tear=max(0,1-(limit[i]-f)/2.4);
      return max(.23,min(1,1.21-1.08*breach-.75*tear+(.5-r())*(.06+.42*tear+.19*breach)));
    }
    // A lateral shear occurs at the damaged transfer storey. Loose panels
    // above it lean with the shaft. Below the hinge the base stays plumb.
    function center(f){
      const u=max(0,(f-hinge)/(floors-hinge));
      return [X+u*drift,f*floorH,Z+u*drift*.27];
    }
    function at(i,f,size){
      const [x,y,z]=center(f),a=yaw+twist*max(0,f-hinge)/(floors-hinge);
      const [u,v]=px[i%n];
      return [x+size*(u*rx*cos(a)-v*rz*sin(a)),y,z+size*(v*rz*cos(a)+u*rx*sin(a))];
    }
    const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
    const ring=[];
    for(let f=0;f<=floors;f++){
      const setback=style===0?(f>=floors-4?.72:f>=floors-9?.86:1):style===2?(1-.11*f/floors):1;
      const out=[];
      for(let i=0;i<n;i++){
        const w=surface(f,i),sag=(1-w)*(.18+r()*.52);
        out.push({w,edge:at(i,f-sag,w*setback),back:at(i,f,.212),face:at(i,f+.183-sag,.967*w*setback)});
      }
      ring.push(out);
    }
    for(let f=0;f<floors;f++){
      const top=f+1;
      for(let i=0;i<n;i++){
        const j=(i+1)%n;
        // Outside half is never seen from the avenue. Keep the rear edge
        // intact for sunlight, and spend detail on the two visible returns.
        const detailed=px[i][0]*Math.sign(X)<.4||px[i][1]>.58;
        const a=ring[f][i],b=ring[f][j],c=ring[top][j],d=ring[top][i];
        const damaged=min(a.w,b.w,c.w,d.w)<.97;
        const wall=top<=limit[i]-loss[i]&&!damaged;
        quad(a.back,b.back,c.back,d.back,soffit);
        if(f>=limit[i])continue;
        if(!wall||f>limit[i]-loss[i]-2||f===hinge||f%5===0){
          quad(a.back,b.back,b.edge,a.edge,soffit);
        }
        const drop=p=>[p[0],p[1]-.39,p[2]],lo=drop(a.edge),hi=drop(b.edge);
        quad(a.edge,b.edge,hi,lo,skin);
        if(wall){
          quad(a.edge,b.edge,b.face,a.face,style===2?steel:skin);
          const burn=r()<.17;
          if(!burn){
            quad(a.face,b.face,drop(c.edge),drop(d.edge),r()<.46?windows[i]:0x8273133);
          }else if(detailed){
            const q=lerp(a.face,d.edge,r()*.31);
            tri(a.face,b.face,q,0x83a423f);
          }
          if(detailed){
            const u=style===0?.139:.066;
            const p=lerp(a.edge,b.edge,u),s=lerp(d.edge,c.edge,u);
            quad(a.edge,p,s,d.edge,rib);
            quad(a.face,a.edge,d.edge,d.face,steel);
            if(style!==0&&r()<.72)quad(lerp(a.face,b.face,.49),lerp(a.face,b.face,.514),lerp(d.edge,c.edge,.514),lerp(d.edge,c.edge,.49),steel);
            if(f%5===0||style===2)quad(lo,hi,drop(b.face),drop(a.face),ledge);
          }
        }else if(detailed){
          const split=lerp(a.edge,b.edge,.21+.58*r());
          split[1]-=.37+1.43*r();split[0]+=(r()-.5)*.39;
          tri(lo,hi,split,r()<.43?skin:rust);
          if(top<limit[i]&&a.w>.62){
            rod(a.edge,d.edge,.169,rib,4);
            if(f===hinge||r()<.18)rod(a.edge,c.edge,.123,rust,4);
          }else if(r()<.7){
            const q=lerp(a.edge,d.edge,.4+.53*r());
            q[0]+=(r()-.5)*2.1;
            rod(a.edge,q,.09,steel,4);
          }
          if(r()<.24){
            let t=lerp(a.edge,b.edge,r());
            for(let s=0;s<4;s++){
              const end=[t[0]+.18*sin(s),t[1]-.66-r(),t[2]+.16*cos(s)];
              rod(t,end,.042,rust,3);t=end;
            }
          }
        }
      }
    }
    const [x,y,z]=center(floors);
    for(let i=0;i<n;i++)tri([x,y,z],ring[floors][i].back,ring[floors][(i+1)%n].back,soffit);
    if(style===1||seed%3===0){
      // Bolted aerial on a tripod with a partly fallen guy.
      const h=7+r()*8;
      const mast=[x+.64,y+h,z-.48];
      rod([x,y,z],mast,.108,rust,6);
      for(let j=0;j<3;j++){
        const a=j*PI*2/3;
        const toe=[x+cos(a)*1.47,y-.02,z+sin(a)*.94];
        rod(toe,lerp([x,y,z],mast,.4),.117,steel,4);
        rod(toe,mast,.028,steel,3);
      }
      for(let j=0;j<4;j++)box(x+.39,y+h-3-j*.64,z-.3,2.4-j*.37,.092,.13,steel,0,j*.57);
      if(seed%3===0)box(...mast,.21,.23,.21,0x1ff4825);
    }
  }
  [
    [-34,10,7.8,9.3,19,1,1.9,0x80766b,923],
    [-39,-13,10.7,10.1,14,2,-3.6,0x556162,314],
    [-37,-37,9.7,10.4,26,0,2.1,0x867764,855],
    [-34,-63,7.5,10.4,18,1,-5.7,0x70695e,813],
    [-38,-89,10.9,11.8,24,2,1.3,0x5e645e,394],
    [-42,-114,7.6,8.6,17,0,-1.7,0x897860,87],
    [36,13,9.2,10.2,23,2,2.5,0x65696a,322],
    [38,-14,10.7,11.3,18,0,2.1,0x8e816b,832],
    [34,-38,7.2,9.7,26,1,-4.1,0x6a6f69,732],
    [39,-59,10.4,8.9,16,2,-1.5,0x526266,624],
    [37,-81,9.1,10.8,24,0,3.6,0x9c8873,442],
    [35,-108,7.6,12.4,16,1,1.8,0x6b584b,44],
    // The thin section of the telephone exchange leans over the viaduct.
    [-12.4,-119.7,8.6,3.71,19,1,4.7,0x7d7262,671],
    [22.8,-123.9,8.6,6.1,14,0,1.43,0x846a54,74],
    [-7.3,42,12.4,9.8,21,2,-2.5,0x68665d,977],
    [14.2,40,6.6,7.9,14,0,3.6,0x5d5e51,317],
  ].forEach(spec=>highrise(...spec));
}
