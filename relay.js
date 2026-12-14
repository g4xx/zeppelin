// North Line field relay. A receiver patched into a station battery sits at
// the edge of the old line. All distances are in metres, +Z faces the street.
function radio(g){
  const {box,rod,quad,tri,card,block}=g;
  const r=randomStream(13750),{sin,cos,PI}=Math,tau=PI*2;
  const brass=0x39d7349,oxidized=0x36b5846,iron=0x3414540,wire=0x91e1a18,vinyl=0x92b2b26;
  const wood=0xb806248,olive=0x74e594e,signalLamp=0x1340edb8,tungsten=0x14ffc87b;
  function cable(a,b,drop,radius,tint=wire,n=12){
    let u=a;
    for(let i=1;i<=n;i++){
      const t=i/n,v=a.map((x,j)=>x+(b[j]-x)*t);
      v[1]-=4*t*(1-t)*drop;
      rod(u,v,radius,tint,5);u=v;
    }
  }
  // Polygon rings form bevels, socket contacts and curved glass.
  function turned(x,y,z,vertical,profile,n=16){
    function vertex(row,i){
      const [radius,d]=row,angle=i*tau/n;
      return vertical?[x+cos(angle)*radius,y+d,z+sin(angle)*radius]
        :[x+cos(angle)*radius,y+sin(angle)*radius,z+d];
    }
    for(let l=1;l<profile.length;l++){
      let a=profile[l-1],b=profile[l];
      for(let i=0;i<n;i++)quad(vertex(a,i),vertex(a,i+1),vertex(b,i+1),vertex(b,i),b[2]);
    }
  }
  // Tune, band and gain knobs use matching parts of the fascia atlas as
  // their faces, preserving their printed marks as the viewer moves around.
  function knob(x,y,z,size,u,v,radius,depth){
    const R=radius*size,cx=x+(u-.5)*size,cy=y+(.5-v)*size;
    turned(cx,cy,z,false,[[R*1.04,0],[R,.008,brass],[R*.96,.011,vinyl],
      [R*.94,depth-.006,vinyl],[R*.87,depth,iron]],32);
    const pt=(a,f=1)=>[cx+f*R*cos(a),cy+f*R*sin(a),z+depth];
    const st=a=>[u+radius*cos(a)*.81,v-radius*sin(a)*.81];
    for(let i=0;i<32;i++){
      const a=i/32*tau,b=(i+1)/32*tau;
      tri(pt(a,.878),pt(b,.878),[cx,cy,z+depth+.003],0x34ffffff,st(a),st(b),[u,v]);
      if(radius>.1||i%2===0){
        const p=pt(a,.96);
        rod([p[0],p[1],z+.012],[p[0],p[1],z+depth-.008],.0018,0x9393634,4);
      }
    }
  }
  function receiver(){
    const x=-.394,y=1.285,z=-89.958,d=.515;
    box(-.145,1.278,-90.172,1.063,.56,.43,0x3353a30);
    box(-.145,1.279,-89.968,1.027,.525,.023,vinyl);
    // Protective rails and folding carry strap.
    for(const s of [-1,1]){
      const u=-.145+s*.535;
      box(u,1.281,-90.172,.028,.526,.445,iron);
      for(const h of [1.029,1.531]){
        box(u,h,-90.172,.046,.048,.449,oxidized);
        box(-.145,h+s*.003,-90.172,1.061,.026,.441,iron);
      }
      box(u-s*.101,.999,-90.144,.128,.073,.291,wire);
      box(u-s*.167,1.563,-90.172,.084,.032,.107,brass);
      rod([u-s*.166,1.563,-90.172],[u-s*.226,1.681,-90.128],.018,iron,8);
      turned(u-s*.04,1.508,z,false,[[.012,0],[.012,.013,brass],[0,.016,iron]],8);
    }
    rod([-.462,1.679,-90.127],[.168,1.679,-90.127],.022,vinyl,12);
    for(let i=0;i<13;i++)box(-.43+i*.048,1.558,-90.06,.02,.005,.107,wire);
    const face=(u,v)=>[x+(u-.5)*d,y+(.5-v)*d,z+.004];
    card(face(0,1),face(1,1),face(1,0),face(0,0),52);
    for(const [u,v,R,D] of [[.5,.74,.155,.052],[.175,.735,.071,.036],[.846,.742,.07,.041]])
      knob(x,y,z+.004,d,u,v,R,D);
    for(const u of [.035,.96])for(const v of [.038,.96,.175,.44]){
      const [px,py]=face(u,v);
      turned(px,py,z,false,[[.007,.004],[.006,.009,brass],[0,.009,iron]],7);
    }
    for(const v of [.157,.457])box(x,y+(.5-v)*d,z+.009,.482,.007,.01,oxidized);
    // A recessed speaker cone under the louvred steel guard.
    const C=.106;
    turned(C,y,z+.003,false,[[.211,0],[.212,.012,iron],[.202,.017,oxidized],
      [.19,.013,wire],[.148,.019,vinyl],[.074,.008,wire],[.067,.014,iron],[0,.019,wire]],32);
    for(let i=-13;i<=13;i++){
      const py=y+i*.015;
      const length=2*Math.sqrt(.204**2-(i*.015)**2);
      box(C,py,z+.029,length,.0055,.009,i%7===0?oxidized:0x3464a3e,.27,0,0);
    }
    for(const side of [-1,1]){
      box(C+side*.225,y,z+.012,.012,.493,.019,oxidized);
      for(let j=0;j<4;j++)box(C+side*.218,y-.111+.052*j,z+.024,.035,.01,.019,0x32d302b);
    }
    for(let j=0;j<6;j++){
      turned(C-.15+j*.061,1.055,z,false,[[.012,0],[.013,.019,vinyl],[0,.023,j===0?signalLamp:j===1?tungsten:0x39e8d70]],10);
    }
    // A coiled lead drops off the speaker unit into a handheld microphone.
    let p=[.317,1.055,-89.917];
    for(let i=1;i<=97;i++){
      const t=i/97,a=t*tau*13;
      const q=[.317+.175*t+.017*sin(a),1.055-.17*t-.041*sin(PI*t),-89.917+.284*t+.009*cos(a)];
      rod(p,q,.005,wire,4);p=q;
    }
    box(.479,.815,-89.622,.096,.189,.057,vinyl,0,-.17,.155);
    for(let i=0;i<6;i++)box(.475,.796+i*.014,-89.588,.066,.005,.009,iron,0,-.17,.155);
    cable([-.44,1.563,-90.284],[-1.224,2.185,-90.55],.37,.012);
  }
  function logbook(){
    // Leaves curve into the gutter and lift a little at the spine.
    const page=(u,v)=>{
      const x=(u-.5)*.505,z=(v-.5)*.404;
      return [.717+.99*x+.142*z,1.121-.41*z+.037*sin(PI*u*2)**2+.011*cos(6*v+u)-.019*Math.abs(2*u-1),-89.924+.99*z-.142*x];
    };
    for(let i=0;i<16;i++)for(let j=0;j<6;j++){
      const a=[i/16,j/6],b=[(i+1)/16,j/6],c=[(i+1)/16,(j+1)/6],d=[i/16,(j+1)/6];
      tri(page(...a),page(...b),page(...c),0x36fff5e3,a,b,c);
      tri(page(...a),page(...c),page(...d),0x36fff5e3,a,c,d);
    }
    for(let i=0;i<16;i++)for(const v of [0,1]){
      const a=page(i/16,v),b=page((i+1)/16,v);
      const low=p=>[p[0],p[1]-.02,p[2]];
      quad(a,b,low(b),low(a),0x4c0af91);
    }
    box(.717,1.08,-89.929,.523,.04,.45,0x44a3630,.374,.142);
    rod([.77,.985,-89.694],[1.003,.982,-89.82],.009,0xbaba454,7);
  }
  function bench(){
    // Splayed legs, crossed braces, nail heads, salvaged timber.
    for(const s of [-1,1])for(const v of [-1,1]){
      const x=s*1.03,z=-90.15+v*.333;
      box(x,.465,z,.086,1.004,.088,wood,0,.03,.035*s);
      rod([x,.239,z],[x,.79,z-v*.664],.026,iron,6);
      box(x,.121,z,.11,.203,.111,oxidized);
    }
    for(const v of [-1,1]){
      box(0,.851,-90.15+.314*v,2.27,.087,.055,0xb644d3e);
      box(0,.359,-90.15+.265*v,2.18,.065,.057,0xb866e50);
      rod([-1.01,.163,-90.513],[.96,.79,-90.513],.03,oxidized,5);
    }
    for(let i=0;i<5;i++){
      const z=-90.55+i*.201;
      box((r()-.5)*.064,.932,z,2.383+r()*.054,.073,.198,i%2?0xb7e644a:0xb99765a,0,.012*r(),(r()-.5)*.008);
      if(i<4)box(0,.4,z+.115,2.17,.043,.194,wood);
      for(const s of [-1,1])turned(s*1.03,.968,z,true,[[.007,0],[.007,.004,iron],[0,.005,iron]],6);
    }
    // Rechargeable battery and fabric document case on the lower shelf.
    box(-.461,.665,-90.099,.57,.472,.57,0x7884120);
    card([-.739,.433,-89.808],[-.186,.433,-89.808],[-.186,.897,-89.808],[-.739,.897,-89.808],53);
    for(let s of [-1,1]){
      box(-.461+s*.258,.667,-90.097,.029,.505,.61,iron);
      const tint=s===1?wire:0x97e2e1f;
      const x=-.46+s*.186;
      turned(x,.855,-89.814,false,[[.023,.001],[.025,.043,brass],[0,.052,tint]],8);
      cable([x,.855,-89.76],[-.82+s*.04,1.04,-89.909],.24,.014,tint);
      rod([-.82+s*.04,1.04,-89.91],[-.52,1.147,-90.044],.014,tint,7);
    }
    box(.471,.559,-90.046,.762,.267,.494,0x4585344,0,.145);
    box(.471,.701,-90.046,.748,.073,.477,0x4766344,0,.145);
    for(let s of [-1,1])box(.498+.236*s,.603,-89.82-.035*s,.054,.352,.069,0x9493928,0,.145);
    receiver();logbook();
  }
  function mast(){
    const x=-1.224,z=-90.55;
    rod([x,-.1,z],[x,5.75,z],.05,iron,10);
    for(const h of [.14,1.3,1.38,2.24,2.87,4.14,4.74,5.1]){
      rod([x,h,z],[x,h+.067,z],.079,oxidized,9);
    }
    for(const h of [4.15,4.74,5.1]){
      const arm=1.12-(h-4.1)*.5;
      for(const s of [-1,1]){
        rod([x,h,z],[x+s*arm,h,z],.018,iron,7);
        rod([x+s*arm,h-.154,z],[x+s*arm,h+.154,z],.024,brass);
      }
    }
    for(const a of [[-3.49,0,-89.68],[1.82,0,-92.54],[-1.42,0,-93.75]]){
      cable([x,4.09,z],a,.045,.01,oxidized);
    }
    turned(x,5.48,z,true,[[.15,0],[.15,.06,iron],[.116,.065,brass],
      [.116,.299,signalLamp],[.135,.301,iron],[.086,.352,iron],[0,.37,brass]]);
    const a=[x,2.88,z],b=[1.612,2.66,-90.61];
    rod([1.62,-.13,-90.64],b,.047,iron,8);
    cable(a,b,.407,.013,wire);
    for(const t of [.09,.306,.54,.779,.934]){
      const pos=a.map((v,i)=>v+(b[i]-v)*t);
      pos[1]-=4*t*(1-t)*.407;
      turned(...pos,true,[[.016,0],[.017,-.089,wire],[.046,-.093,brass],
        [.046,-.151,iron],[.034,-.163,brass],[.061,-.224,tungsten],
        [.055,-.267,tungsten],[0,-.292,tungsten]],12);
    }
    vine(g,[1.615,2.645,-90.61],[0,0,1],1.952,8995);
    growth(g,[-1.11,.641,-89.838],[0,0,1],.472,5029);
  }
  bench();
  mast();
  block(0,-90.155,2.54,.966);
}
