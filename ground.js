// Subsidence, washed-out tracks and hummocks. Sampled by the surface mesh,
// props, plant roots, camera and the footstep mixer.
const waterLine=-.041;
function roadGrade(x,z){
  const {sin,cos,abs,min,max}=Math;
  const u=x+.19*sin(2.42*z+sin(x))+.08*sin(z*5.2-x*3.1);
  const a=sin(.94*u+.28*z)*sin(z*.42+.54*u)+.56*cos(1.38*x-.72*z)+.27*sin(z*3.4+u*2);
  const lane=abs(abs(u)-1.12);
  let y=-.005+.029*a+.007*sin(x*9-z*6.6)*sin(z*8.6)-.024*max(0,1-lane*2.7);
  y+=.033*max(0,abs(x)-2.5)*(.6+.4*sin(x*1.65-z*.84));
  y-=.047*max(0,1-((u-.38)**2*.54+(z+.46)**2*.36));
  if(x<-2.9&&z>-17)y-=.05;
  return min(.13,y);
}

// Each break has its own bearing, throat width, raised side and amount of
// lateral slip. The wearing course sits above a scoured, water-filled bed.
const pavingFaults=[
  // from x,z      to x,z       gap    lift   bend   seed
  [.58,.46,        4.77,2.77,   .34,   .426, -.413,  711],
  [-3.26,.072,    -.28,-1.82,   .184,  .287,  .281,  808],
  [-1.12,-4.75,   -2.77,-9.41,  .211,  .329, -.398,  242],
  [2.77,-7.72,     .94,-8.71,   .109, -.151, -.128,  422],
  [-4.94,-16.17,  -.34,-13.93,  .295,  .368, -.338,  146],
  [1.73,-12.88,    5.72,-15.99, .183,  .323,  .342,  135],
  [-6.98,-24.39,  -1.84,-22.87, .207,  .337,  .056,  932],
  [3.51,-24.74,    1.64,-30.73, .444, -.415, -.556,  272],
  [-4.62,-34.17,    .34,-37.72, .223,  .395, -.518,  501],
  [.55,-40.87,     4.62,-44.04, .294,  .39,  -.267,  144],
  [-4.68,-54.4,   -.82,-50.34,  .108, -.331, -.442,  244],
  [ .37,-63.7,     4.15,-61.1,  .364,  .359,  .268,  281],
  [-1.86,-69.15,  -1.75,-74.7,  .215,  .396,  .492,  773],
  [4.96,-74.88,    6.96,-72.4,  .276, -.35,   .384,  647],
  [-3.55,-82.33,   .445,-85.15, .175,  .268,  .236,  668]
].map(([x,z,a,b,gap,lift,bend,seed])=>{
  const length=Math.hypot(a-x,b-z),dx=(a-x)/length,dz=(b-z)/length;
  return {x,z,dx,dz,length,gap,lift,bend,seed,lo:Math.min(z,b)-2.32,hi:Math.max(z,b)+2.32};
});
function faultSection(f,t){
  const {sin,abs,min,max}=Math;
  const phase=f.seed*.143;
  const w=sin(Math.PI*t),u=f.length*t;
  const turn=w*(f.bend+.083*sin(3.12*u+phase)+.026*sin(9.7*u-phase));
  const x=f.x+u*f.dx-turn*f.dz,z=f.z+u*f.dz+turn*f.dx;
  const taper=min(1,w*2.1)*min(1,max(0,(abs(x)-.54)*1.24));
  const width=f.gap*taper*(.78+.22*sin(u*3.05+phase)+.071*sin(u*8.3));
  const height=abs(f.lift)*taper*(.77+.21*sin(u*2.9-phase)+.08*sin(u*5.9));
  return {x,z,width,height,taper,turn};
}
function roadHeight(x,z,bed=false){
  const {abs,sin,min,max}=Math;
  let y=roadGrade(x,z);
  if(!bed&&abs(x)>7.06){
    const t=min(1,(abs(x)-7.06)*4);
    return y+t*(.15+.016*sin(z*.94)-y);
  }
  for(const f of pavingFaults){
    if(z<f.lo||z>f.hi)continue;
    const t=((x-f.x)*f.dx+(z-f.z)*f.dz)/f.length;
    const cross=(z-f.z)*f.dx-(x-f.x)*f.dz;
    if(t<=0||t>=1||abs(cross)>2.24)continue;
    const s=faultSection(f,t);
    const v=cross-s.turn,d=abs(v)-s.width;
    const scour=min(1,max(0,1-(d+.013)*3.1));
    y-=scour*(bed?.148:.103)*s.taper;
    if(!bed){
      const side=v*f.lift<0?1:.296;
      y+=s.height*side*min(1,max(0,(d+.154)*5.71))*max(0,1-abs(d-.084)*1.54);
    }
  }
  return max(-.144,y);
}
function surfaceHeight(x,z){return Math.max(roadHeight(x,z),waterLine)}

function ground(g){
  const {abs,cos,sin,max,min,PI}=Math,{tri,quad,box,rod,card}=g;
  const r=randomStream(42607),pick=a=>a[Math.floor(r()*a.length)];
  // Jittered roadbed. Preserve fine spacing in both traffic lanes, with
  // fewer vertices beneath the sidewalk and past the ends of the street.
  const cracks=splitPavement(g);
  let prev;
  for(let i=0;i<630;i++){
    cracks.select(16-i*.19);
    if((i<14||i>580)&&i%6&&i!==629)continue;
    const row=[];
    for(let j=0;j<=96;j++){
      if((j<8||j>88)&&j%4)continue;
      const x=j*.195-9.36+(r()-.5)*.117,z=16-i*.19+(r()-.5)*.115;
      row.push([x,roadHeight(x,z,true),z]);
      const k=row.length-1;
      if(prev&&k){
        if((i+j)%2)cracks.face(prev[k-1],prev[k],row[k],row[k-1]);
        else cracks.face(prev[k],row[k],row[k-1],prev[k-1]);
      }
    }
    prev=row;
  }
  quad([-9.33,waterLine,16],[9.33,waterLine,16],[9.33,waterLine,-103],[-9.33,waterLine,-103],0xe423d31);
  box(0,-.655,-50,60,1,175,0x2514c46);

  for(const s of [-1,1]){
    for(let j=0;j<110;j++){
      const z=14-j*1.07,breach=r()<.17;
      box(s*(7.19+(breach?.21*r():0)),.066,z,.22,.21,1.05,0x8e8477,.085*r(),(breach?.46:.02)*r(),.12*r());
      for(let k=0;k<2;k++){
        if(breach&&r()<.32)continue;
        box(s*(8.07+k*1.52),.054,z,1.50,.163,1.055,pick([0x8e8374,0x70685d,0x756964]),r()*.05,0,r()*.03);
      }
    }
  }

  fracturedRoad(g);
  // Grit clusters: weathered concrete, little trapezoidal shards of brick,
  // glass and plaster chips. Do not scatter perfectly square cubes.
  const rubble=[0x938776,0x5b5750,0x3c3934,0xa48e75,0x754533,0x53453b,0x463c32,0x98948c];
  for(let j=0;j<234;j++){
    const z0=12-r()*106,x0=(r()-.5)*13.2;
    const spread=.41+r()*1.29;
    for(let i=0;i<42;i++){
      const a=r()*6.28,d=r()*spread,x=x0+d*sin(a),z=z0+d*cos(a)*1.58;
      const w=.009+r()**3*(.05+.028*min(4,abs(x)))*(1.27-d/spread);
      const h=w*(.16+.48*r()),y=roadHeight(x,z),k=pick(rubble);
      if(w>.098&&r()<.13){
        const s=sin(a),c=cos(a),pt=(u,v,b)=>[x+w*(c*u+s*b)*2,y+h*(v+.23)*1.77,z+w*(c*b-s*u)*1.7];
        for(let f of models[i%12])tri(pt(...f.slice(0,3)),pt(...f.slice(3,6)),pt(...f.slice(6)),k)
      }else{
        const p=[x,y+h,z],a1=[x-w,y-.011,z-w*.32],a2=[x+w*.1,y-.012,z+w*.71],a3=[x+w*.65,y-.01,z-w*.45];
        tri(p,a1,a2,k);tri(p,a2,a3,k);tri(p,a3,a1,k);
      }
    }
  }
  // Herringbone storm grates and manhole covers periodically emerge from the silt.
  for(const [x,z] of [[-1.42,.58],[2.5,-13.1],[-2.2,-28],[.48,-51],[3,-68],[-2.55,-80]]){
    const y=surfaceHeight(x,z)+.014;
    const rim=(a,d,h)=>[x+d*cos(a),y+h,z+d*sin(a)];
    for(let j=0;j<40;j++){
      const a=j*PI/20,b=(j+1)*PI/20;
      quad(rim(a,.434,-.09),rim(b,.434,-.09),rim(b,.434,0),rim(a,.434,0),0x3433832);
      quad(rim(a,.434,0),rim(b,.434,0),rim(b,.391,.008),rim(a,.391,.008),0x36a5242);
      tri(rim(a,.39,.002),rim(b,.39,.002),[x,y+.002,z],0x3453b33);
    }
    for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++){
      if(i*i+j*j>40)continue;
      box(x+i*.056,y+.005,z+j*.056,.015,.007,.046,0x35f5146,0,(i+j)%2?.68:-.68);
    }
    for(const s of [-1,1])box(x+s*.29,y+.012,z,.042,.005,.083,0x91f1a17);
  }
  for(const s of [-1,1])for(let i=0;i<9;i++){
    const x=s*6.87,z=11-i*12.34;
    box(x,.119,z,.391,.029,.79,0x9202020);
    for(let j=-6;j<=6;j++)box(x,.145,z+j*.061,.404,.023,.029,0x35a4938);
    for(let j=-1;j<=1;j++)box(x+j*.18,.143,z,.022,.033,.78,0x3483c2d);
  }
  aftermath(g);
}

function aftermath(g){
  const {box,rod,card,tri,quad}=g,r=randomStream(817);
  const {cos,sin,PI}=Math;
  // Mud-stained newspaper and torn remnants of the last service timetable.
  function sheet(x,z,angle,w,id){
    const c=cos(angle),s=sin(angle);
    const pt=(u,v)=>{
      const dx=(u-.5)*w,dz=(v-.5)*w*.82;
      const X=x+c*dx+s*dz,Z=z-s*dx+c*dz;
      const curl=Math.pow(u,6)*.102+.022*sin(10*u+v*1.6)+.047*v*v;
      return [X,surfaceHeight(X,Z)+.017+w*curl,Z];
    };
    const f=(u,v)=>[pt(u,v),[u,v]];
    for(let i=0;i<6;i++)for(let j=0;j<4;j++){
      const a=f(i/6,j/4),b=f((i+1)/6,j/4),c=f((i+1)/6,(j+1)/4),d=f(i/6,(j+1)/4);
      const k=(id<<24)|0xd9ccb4;
      tri(a[0],b[0],c[0],k,a[1],b[1],c[1]);
      tri(a[0],c[0],d[0],k,a[1],c[1],d[1]);
    }
  }
  sheet(-.97,1.86,.42,.48,50);
  sheet(1.8,-1.65,-.4,.39,51);
  for(let i=0;i<62;i++){
    const x=(r()-.5)*12,z=12-r()*100;
    sheet(x,z,r()*6.28,.136+r()*.26,i%5===0?51:50);
  }
  // Suitcases left near the boarding doors. Leather piping, metal corners,
  // broken latches and a loosened telescopic handle.
  for(const [x,z,a] of [[-2.85,-.71,-.61],[-2.92,-5.7,.84],[-3.3,-9.6,.18],[-3,-15.86,-.87],[-5.58,-54,1.1]]){
    const y=surfaceHeight(x,z)+.02;
    const p=(u,v,w)=>[x+cos(a)*u+sin(a)*w,y+v,z+cos(a)*w-sin(a)*u];
    const b=(u,v,w,du,dv,dw,k)=>box(...p(u,v,w),du,dv,dw,k,0,a);
    const cloth=r()<.5?0x4723e2d:0x449534c;
    b(0,.124,0,.68,.229,.424,cloth);
    for(const h of [.035,.153,.211]){
      for(const s of [-1,1]){
        b(s*.34,h,0,.012,.017,.427,0x9342823);
        b(0,h,s*.212,.694,.017,.014,0x9342823);
      }
    }
    for(const s of [-1,1]){
      b(s*.218,.242,0,.057,.014,.44,0x9423325);
      b(s*.218,.123,.216,.054,.23,.014,0x9423325);
      b(s*.218,.147,.228,.045,.045,.023,0x3a78a53);
      b(s*.09,.118,.254,.023,.03,.079,0x9443330);
    }
    b(0,.12,.294,.215,.03,.024,0x92c2821);
    card(p(-.116,.255,.097),p(.03,.255,.079),p(.018,.255,-.071),p(-.138,.255,-.055),51,0xe3cab0);
    g.block(x,z,.64,.48);
  }
  // Crushed cans, green glass and lengths of oxidised pipe.
  for(let i=0;i<189;i++){
    const x=(r()-.5)*12,z=7-98*r(),a=r()*PI*2,y=surfaceHeight(x,z);
    const width=.028+r()*.024;
    const p=t=>[x+t*sin(a),y+width*.73,z+t*cos(a)];
    const k=[0x3746450,0x7386854,0x37a3629,0x398524c,0x8244632][i%5];
    if(i%5===4){
      rod(p(0),p(.21),width,k,9);rod(p(.21),p(.32),width*.53,k,8);
      rod(p(.302),p(.32),width*.71,0x8586b48,9);
    }else{
      const h=i%7===0?.34+r()*.46:.094;
      rod(p(0),p(h),width,k,9);
      for(const u of [0,h])rod(p(u),p(u+.008),width*1.09,0x37a7061,9);
    }
  }
}

// Some exposed aggregate remains in the binder. Some has been washed
// into the fault. The same angular split stones collect along the kerb.
function pavingChip(g,r,[x,y,z],width,h,tint){
  const a=6.283*r(),c=Math.cos(a)*width,s=Math.sin(a)*width;
  const p=(u,v,w)=>[x+u*c+w*s,y+h*v,z+w*c-u*s];
  const a0=p(-.93,-.62,-.54),a1=p(.43,-.67,-.748),a2=p(.96,-.67,.394),a3=p(-.53,-.47,.66);
  const a4=p(-.471,.37+r()*.4,-.062),a5=p(.21,.76+r()*.13,.09);
  g.tri(a0,a1,a4,tint);g.tri(a1,a5,a4,tint);
  g.tri(a1,a2,a5,tint);g.tri(a2,a3,a5,tint);
  g.tri(a3,a4,a5,tint);g.tri(a3,a0,a4,tint);
  g.quad(a0,a1,a2,a3,tint);
}

function fracturedRoad(g){
  const {sin,cos,min,max,ceil,abs}=Math,{tri,quad,rod}=g;
  const tar=0x2514c46,seal=0x302d28,bitumen=0xc453f38;
  const stone=[0xc776958,0xc8d7f65,0x64605a,0xc615746,0x3e3a32,0xc584c3c,0x847762];
  const lerp=(p,q,t)=>p.map((v,k)=>v+(q[k]-v)*t);
  for(const f of pavingFaults){
    const r=randomStream(f.seed),pick=()=>stone[Math.floor(r()*stone.length)];
    function along(section,across,height,offset=0){
      return [section.x-across*f.dz+offset*f.dx,height,section.z+across*f.dx+offset*f.dz];
    }
    const n=ceil(f.length/(f.seed===711?.095:.142));
    for(const side of [-1,1]){
      const high=side*f.lift<0;
      // Plates share a broken outline but are free to rotate independently.
      // Split ends expose darker shear faces and the thickness of the deck.
      let j=0;
      while(j<n){
        const stop=min(n,j+3+Math.floor(r()*6));
        const lean=(r()-.47)*.44;
        const heave=(high?.83:.092)+r()*(high?.42:.369);
        const run=high?.52+.492*r():.32+.42*r();
        const split=.004+r()**3*.035;
        let prev;
        for(let i=j;i<=stop;i++){
          const cut=i===j?split:i===stop?-split:0;
          const t=min(1,max(0,(i+cut/.143)/n)),s=faultSection(f,t);
          const irregular=(r()-.5)*.094*s.taper;
          const inner=max(.012,s.width+irregular);
          const push=r()*.048*s.taper;
          const ramp=(.87+.263*r())*run*min(1,s.taper+.182);
          const [x,,z]=along(s,side*inner,0);
          const grade=roadGrade(x,z),base=roadHeight(x,z,true);
          const inflect=(i-j)/(stop-j)-.5;
          const rise=s.height*(heave+inflect*lean);
          const crest=grade+rise+(.012+r()*.025)*s.taper;
          const joint=(d,h,u=0)=>along(s,side*(inner+d),h,u);
          const reach=(v,h)=>{
            const q=joint(ramp*v,0);
            q[1]=roadGrade(q[0],q[2])+h;
            return q;
          };
          const row=[
            reach(1.091,-.061),reach(.665,rise*.23+.004),
            reach(.32,rise*.64+.012),joint(.066+push,crest-.003),
            joint(.022+push*.44,crest-.013-r()*.014),
            joint(0,crest-.042-r()*.014),
            joint(-push*.36,crest-.068-r()*.025),
            joint(.032+r()*.029,crest-.104-r()*.028),
            joint(.058+.085*r(),crest-.178-r()*.074),
            joint(.06*r()-.021,min(base-.07,crest-.302))
          ];
          if(prev){
            const layers=[tar,tar,tar,0x4a4640,0xc52483c,seal,bitumen,pick(),0xc524635];
            for(let k=0;k<layers.length;k++)
              quad(prev[k],row[k],row[k+1],prev[k+1],layers[k]);
            // Embedded river gravel, flaked asphalt and fallen spalls.
            if(s.taper>.25&&rise>.037){
              for(let k=0;k<(high?4:2);k++){
                const alongEdge=lerp(prev[6],row[6],r());
                const depth=.025+r()*.126;
                const w=.009+r()**2*.042;
                const exposure=side*(depth*.407-.01);
                const p=[alongEdge[0]-f.dz*exposure,alongEdge[1]-depth,alongEdge[2]+f.dx*exposure];
                if(p[1]>waterLine-.012)pavingChip(g,r,p,w,w*.877,pick());
              }
              if(r()<.59){
                const q=joint(-inner*r(),0);
                q[1]=roadHeight(q[0],q[2],true);
                const w=.037+.112*r();
                pavingChip(g,r,q,w,w*.856,pick());
              }
            }
          }
          if(i===j||i===stop){
            // The dark underside returns into a narrow open crack. Bury
            // the back of the cap in the roadbed to avoid visible gaps.
            const foot=joint(ramp*.343,min(base,crest)-.092);
            for(let k=1;k<row.length;k++)tri(row[k-1],row[k],foot,k>6?bitumen:seal);
            tri(foot,row[9],row[0],bitumen);
          }
          prev=row;
        }
        j=stop;
      }
    }
  }
}

// Narrow secondary fissures crossing the painted lanes. Clip each affected
// road triangle around a channel, sharing its cut points with both neighbours.
// Width vanishes at the ends. There are no coplanar strips on the asphalt.
function splitPavement(g){
  const {sin,cos,min,max,abs}=Math;
  const tar=0x2514c46;
  const paths=[
    [.069,[-3.61,4.87],[-2.2,3.54],[-1.28,3.33],[-.65,2.77],[.66,2.59],[1.83,1.56]],
    [.037,[-2.65,.32],[-1.74,1.02],[-.87,1.22],[-.15,1.96],[.67,2.55]],
    [.032,[-1.49,-1.34],[.11,-.83],[1.32,-1.11],[2.43,-.14]],
    [.073,[-2.71,-6.14],[-1.51,-5.56],[-.07,-5.96],[.47,-5.82],[2.84,-7.16]],
    [.041,[-2.69,-9.41],[-.48,-9.26],[1.41,-10.65],[3.58,-10.48]],
    [.068,[-1.71,-15.08],[-.63,-14.13],[.63,-14.35],[1.64,-13.81],[3.12,-14.33]],
    [.048,[-4.7,-23.53],[-1.83,-23.4],[-.76,-24.39],[1.35,-24.82]],
    [.032,[-1.13,-30.37],[.32,-29.64],[.83,-28.68],[2.72,-27.51]],
    [.042,[-6.85,-32.12],[-5.28,-33.47],[-4.38,-33.59],[-2.37,-35.82]],
    [.061,[-3.14,-34.79],[-.38,-37.42],[1.33,-37.65],[2.35,-38.68]],
    [.063,[-3.24,-43.27],[-1.04,-41.41],[.19,-41.51],[1.71,-40.57]],
    [.036,[-1.62,-51.18],[.15,-50.82],[1.38,-51.93],[3.6,-53.01]],
    [.051,[-2.89,-58.56],[-.74,-59.86],[2.51,-60.26],[5.41,-61.36]],
    [.029,[-2.45,-68.93],[-.67,-68.82],[1.38,-67.25],[3.51,-67.58]],
    [.059,[-2.5,-74.7],[-.79,-73.47],[.42,-71.96],[2.63,-72.54]],
    [.066,[-2.34,-79.82],[-1.38,-80.81],[.22,-80.37],[1.87,-81.24],[3.23,-81.27]],
    [.047,[-1.39,-84.97],[.79,-85.35],[1.65,-86.26],[2.44,-86.14]]
  ].map(([width,...path])=>{
    const z=path.map(a=>a[1]);
    return {path,width,left:path[0][0],right:path[path.length-1][0],lo:min(...z)-.59,hi:max(...z)+.59};
  });
  function distance(p,line){
    const x=p[0],pts=line.path;
    let j=1;
    while(j<pts.length-1&&x>pts[j][0])j++;
    const [a,b]=pts[j-1],[u,v]=pts[j];
    return p[2]-b-(x-a)*(v-b)/(u-a)+.079*sin(x*9.41+line.left)+.04*sin(x*24.13+line.hi);
  }
  function cut(a,b,da,db,line){
    const t=da/(da-db);
    const x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t,z=a[2]+(b[2]-a[2])*t;
    const w=line.width*max(0,min(1,(x-line.left)*1.75,(line.right-x)*1.75))*
      (.72+.27*sin(x*13+z*2.7)+.145*cos(z*26-x*7));
    const bank=(p,u,dy)=>{
      const s=min(.73,w*u/(.0001+Math.hypot(p[0]-x,p[2]-z)));
      return [x+(p[0]-x)*s,y+(p[1]-y)*s+w*dy,z+(p[2]-z)*s];
    };
    const h=(p,d)=>[bank(p,1.16,d>0?.37:.16),bank(p,.693,.17),bank(p,.41,-.285)];
    return [...h(a,da),[x,y-w*1.28,z],...h(b,db).reverse()];
  }
  let active=[];
  function triangle(a,b,c){
    for(const f of active){
      if(a[0]<f.left-.356||a[0]>f.right+.356)continue;
      let da=distance(a,f),db=distance(b,f),dc=distance(c,f);
      if((da<0)===(db<0)&&(da<0)===(dc<0))continue;
      // Rotate the winding until A is the lone vertex on its side.
      if((da<0)===(dc<0)){[a,b,c]=[b,c,a];[da,db,dc]=[db,dc,da]}
      else if((da<0)===(db<0)){[a,b,c]=[c,a,b];[da,db,dc]=[dc,da,db]}
      const p=cut(a,b,da,db,f),q=cut(a,c,da,dc,f);
      g.tri(a,p[0],q[0],tar);
      g.quad(b,c,q[6],p[6],tar);
      const mats=[tar,0xc585044,0x922201c,0x9201d19,0xc473c34,tar];
      for(let j=0;j<6;j++)g.quad(p[j],p[j+1],q[j+1],q[j],mats[j]);
      return;
    }
    g.tri(a,b,c,tar);
  }
  return {
    select:z=>{active=paths.filter(f=>z>f.lo&&z<f.hi)},
    face(a,b,c,d){
      if(!active.length)g.quad(a,b,c,d,tar);
      else{triangle(a,b,c);triangle(c,d,a)}
    }
  };
}

