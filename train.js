// Motor coach 724. All car dimensions are metres, measured aft from the cab.
function train(g) {
  const {sin,cos,PI,abs}=Math, tau=2*PI;
  let seed=724;
  const r=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
  const choose=a=>a[Math.floor(r()*a.length)];
  const sides=[-1,1];
  const ivory=0x7e0d4ad, enamel=0x72a918b, teal=0x7175955, ochre=0x7eb821f;
  const soot=0x3202121, hot=0x3834228, rust=0x3573426, iron=0x3505350, steel=0x39e9b86;
  const rubber=0x91a1817, glass=0x8244145, glassEdge=0x888ada3;
  const liner=0x7838270, dark=0x32d3131, copper=0x3956335, seat=0x4445854;
  const nickel=0x5bebba5, verdigris=0x3637666, gasket=0x93f3931;
  const yaw=.156, roll=.145;
  function orient([x,y,u]) {
    const a=cos(roll)*x+sin(roll)*y;
    return [cos(yaw)*a-sin(yaw)*u,cos(roll)*y-sin(roll)*x+.013*u,-sin(yaw)*a-cos(yaw)*u];
  }
  function world(p) {
    const [x,y,z]=orient(p);
    return [-4.56+x,.016+y,-1.16+z];
  }
  const add=(a,b)=>a.map((v,i)=>v+b[i]);
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  const tri=(a,b,c,k)=>g.tri(world(a),world(b),world(c),k);
  function quad(a,b,c,d,k) {tri(a,b,c,k);tri(a,c,d,k)}
  function bar(a,b,radius,k,n=5) {g.rod(world(a),world(b),radius,k,n)}
  function pipe(path,radius,k,n=5) {
    for(let i=1;i<path.length;i++) bar(path[i-1],path[i],radius,k,n);
  }
  function cable(a,b,sag,swell,radius,k,n=9) {
    let v=a;
    for(let i=1;i<=n;i++) {
      const t=i/n,s=4*t*(1-t);
      const q=add(mix(a,b,t),[s*swell,-s*sag,s*.07]);
      bar(v,q,radius,k,4);v=q;
    }
  }
  function slab(x,y,u,w,h,d,k,rx=0,ry=0,rz=0) {
    const pts=[];
    for(let i=0;i<8;i++){
      let a=(i&1?w:-w)*.5,b=(i&2?h:-h)*.5,c=(i&4?d:-d)*.5;
      if(rx)[b,c]=[b*cos(rx)-c*sin(rx),c*cos(rx)+b*sin(rx)];
      if(ry)[a,c]=[a*cos(ry)+c*sin(ry),c*cos(ry)-a*sin(ry)];
      if(rz)[a,b]=[a*cos(rz)-b*sin(rz),a*sin(rz)+b*cos(rz)];
      pts.push([x+a,y+b,u+c]);
    }
    for(const [a,b,c,d] of [[0,1,3,2],[4,5,7,6],[0,2,6,4],[1,3,7,5],[0,1,5,4],[2,3,7,6]])
      quad(pts[a],pts[b],pts[c],pts[d],k);
  }
  // Capped round fittings on the front, flanks or roof.
  function cap(p,rad,depth,k,axis=2,n=12){
    const q=[...p];q[axis]+=depth;
    bar(p,q,rad,k,n);
    let last;
    for(let i=0;i<=n;i++){
      const v=[...q],t=tau*i/n;
      v[(axis+1)%3]+=cos(t)*rad;v[(axis+2)%3]+=sin(t)*rad;
      if(i)tri(q,last,v,k);
      last=v;
    }
  }

  // Swept rims share the adjacent cross sections of a cast or rolled profile.
  function lathe(point,profile,steps) {
    let prev;
    for(let i=0;i<=steps;i++){
      const row=profile.map(([rad,z])=>point(rad*cos(i*tau/steps),rad*sin(i*tau/steps),z));
      if(prev)for(let k=1;k<row.length;k++)quad(prev[k-1],prev[k],row[k],row[k-1],profile[k][2]);
      prev=row;
    }
  }

  // Safety glass. The perimeter is a rounded rectangle seated inside two
  // rubber lips. Missing pieces follow several long fractures with chipped
  // edges rather than an even distribution of teeth around a central point.
  let paneIndex=0;
  function pane(map,w,h,damage) {
    const rng=randomStream(20161+71*paneIndex++);
    const frame=[],inner=[];
    const hx=(rng()-.5)*w*.32,hy=(rng()-.5)*h*.38;
    const rad=Math.min(w*.18,.109);
    for(let j=0;j<4;j++) {
      const x=j===0||j===3?1:-1,y=j<2?1:-1;
      const apex=map(x*(w/2+.022),y*(h/2+.02),0);
      for(let i=0;i<5;i++) {
        const a=(j+i/4)*PI/2;
        const p=[x*(w/2-rad)+rad*cos(a),y*(h/2-rad)+rad*sin(a)];
        if(i)tri(apex,map(...frame.at(-1),0),map(...p,0),rubber);
        frame.push(p);
      }
    }
    for(let i=0;i<frame.length;i++) {
      const a=frame[i],b=frame[(i+1)%frame.length];
      bar(map(...a,.003),map(...b,.003),.031,rubber,6);
      if(w>1)bar(map(...a,.029),map(...b,.029),.008,iron,4);
      const n=Math.max(1,Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.156));
      for(let j=0;j<n;j++)inner.push(mix(a,b,j/n));
    }

    // Fractures connect corners of large missing flakes. Deeply broken
    // windows have whole sections gone down to the weather strip.
    const phase=rng()*tau,split=[0,0,0];
    const edge=inner.map(([x,y],j)=>{
      const a=Math.atan2(y-hy,x-hx);
      const s=.87+.23*cos(2*a+phase)+.133*sin(3*a-phase)+.093*sin(5*a+phase);
      const loss=Math.min(1,damage*(s+.203*(rng()-.5)));
      if(loss===1)return [x,y,0];
      const wx=hx+(x-hx)*loss,wy=hy+(y-hy)*loss;
      if(loss<1 && damage>0 && j%7===1){
        split[0]=(rng()-.5)*.043;split[1]=(rng()-.5)*.04;
        split[2]=(rng()-.35)*.029;
      }
      const d=Math.min(1,(1-loss)*4.6);
      return [wx+split[0]*d,wy+split[1]*d,d*split[2]];
    });
    const rim=[0x54f7c74,0x569958d,0x595aca1];
    for(let j=0;j<inner.length;j++){
      const i=(j+1)%inner.length;
      const a=map(...inner[j],0),b=map(...inner[i],0);
      if(!damage) {tri(a,b,map(hx,hy,0),glass);continue}
      const u=edge[j],v=edge[i];
      const gone1=u[0]===inner[j][0]&&u[1]===inner[j][1];
      const gone2=v[0]===inner[i][0]&&v[1]===inner[i][1];
      if(gone1&&gone2)continue;
      const len=Math.hypot(v[0]-u[0],v[1]-u[1]);
      const n=Math.max(1,Math.min(7,Math.ceil(len/.043)));
      let prev=u;
      for(let k=1;k<=n;k++){
        const next=k===n?v:mix(u,v,(k+(rng()-.5)*.72)/n);
        if(k<n){
          next[0]+=(rng()-.5)*.022;
          next[1]+=(rng()-.5)*.022;
          next[2]+=(rng()-.5)*.0015;
          if(k===1&&j%6===2){
            const dx=(next[0]-hx),dy=(next[1]-hy);
            next[0]-=dx*.34;
            next[1]-=dy*.34;
            next[2]+=.017;
          }
        }
        const c=map(...next),d=map(...prev);
        tri(d,c,gone1?b:a,glass);
        const bevel=p=>map(p[0],p[1],p[2]-.007);
        quad(c,d,bevel(prev),bevel(next),rim[Math.floor(rng()*rim.length)]);
        prev=next;
      }
      if(!gone1&&!gone2)tri(map(...v),b,a,glass);
      // A few long stress fractures fan out from the cab impacts.
      if(paneIndex<3&&!gone1&&!gone2&&j%4===1){
        const edge=mix(u,[...inner[j],0],.02);
        const corner=[...inner[j],0];
        const pts=[edge,mix(edge,corner,.36),mix(edge,corner,.57),mix(edge,corner,.95)];
        pts[1][0]+=.009;
        pts[2][1]+=.008;
        for(let l=1;l<4;l++){
          const strip=(p,d)=>map(p[0]+d*sin(j*2.39),p[1]+d*cos(j*2.39),p[2]+.003);
          const f=pts[l-1],t=pts[l],w=.0038-l*.00073;
          quad(strip(f,-w),strip(f,w),strip(t,w*.68),strip(t,-w*.68),0x579968f);
        }
      }
    }
  }
  // Narrow stencil lettering on the fleet plates and blind destination roll.
  const glyph={
    '7':'00 40 14','2':'01 10 30 41 42 04 44','4':'30 03 43|30 34',
    '0':'10 30 41 43 34 14 03 01 10','N':'04 00 44 40','O':'10 30 41 43 34 14 03 01 10',
    'R':'04 00 30 41 32 02|22 44','T':'00 40|20 24','H':'00 04|02 42|40 44'
  };
  function stencil(word,map,size,k) {
    [...word].forEach((ch,j)=>{
      for(const path of glyph[ch].split('|')){
        let prev;
        for(const [x,y] of path.split(' ')){
          const p=[(j*5.7+(+x)-((word.length-1)*2.85+2))*size,(2-y)*size*1.35];
          if(prev){
            const dx=p[0]-prev[0],dy=p[1]-prev[1],t=size*.38/Math.hypot(dx,dy);
            const v=(a,s)=>map(a[0]-dy*t*s,a[1]+dx*t*s);
            quad(v(prev,-1),v(p,-1),v(p,1),v(prev,1),k);
          }
          prev=p;
        }
      }
    });
  }

  // Floor, ceiling and crash members.
  slab(0,1.083,6.12,3,.18,12.04,dark);
  slab(0,1.183,6.12,2.88,.028,12.04,0x645f50);
  slab(0,3.586,5.59,2.91,.068,10.48,liner);
  for(const s of sides){
    slab(s*1.288,.923,6.095,.148,.221,12.12,rust);
    slab(s*1.349,.815,6.095,.129,.054,12.12,iron);
    slab(s*.59,.877,6.27,.142,.25,12.4,soot);
    slab(s*.79,3.54,5.53,.168,.061,10.19,dark);
    for(let j=0;j<6;j++)slab(s*.79,3.499,1.28+j*1.62,.12,.026,1.38,0x7b4ab96);
  }
  for(let i=0;i<12;i++)slab(0,.962,i+.32,2.89,.129,.091,rust);
  for(let i=0;i<16;i++){
    const [x,,z]=world([.123,1,.43+i*.76]);
    g.block(x,z,3.13,.83);
  }
  const [cx,,cz]=world([0,.66,-.41]);
  g.block(cx,cz,1.37,.91);

  // The prow is swept back at the corners. The right corner has buckled
  // against the cab floor, exposing the ends of the transverse frames.
  function nose(x,y) {
    const a=abs(x),corner=Math.max(0,(a-1.11)/.41);
    const dent=Math.max(0,(x-.67)/.85)*Math.max(0,1-abs(y-1.36)/.75);
    return [x-.175*dent,y+.125*dent, -.248+.08*a*a+.417*corner*corner+.32*dent+.087*dent*sin(y*19)];
  }
  const face=[-1.52,-1.48,-1.37,-1.24,-1.11,-.84,-.51,0,.51,.84,1.11,1.24,1.37,1.48,1.52];
  for(let i=1;i<face.length;i++) {
    function bands(x) {
      const drop=.234*Math.max(0,1-abs(x)/1.31);
      return [.84,.935,1.284,1.62-drop,1.715-drop,1.813-drop,2.014,2.102];
    }
    const a=face[i-1],b=face[i],left=bands(a),right=bands(b);
    const colors=[rust,teal,enamel,enamel,ochre,ivory,enamel,teal];
    for(let j=1;j<left.length;j++){
      if(a>=1.11&&j<5)continue;
      quad(nose(a,left[j-1]),nose(b,right[j-1]),nose(b,right[j]),nose(a,left[j]),colors[j]);
    }
    bar(nose(a,2.102),nose(b,2.102),.028,iron);
    if(a<1.11)bar(nose(a,.936),nose(b,.936),.023,steel);
  }
  slab(0,1.44,.15,2.33,1.066,.36,soot);
  for(let i=0;i<6;i++)slab(1.239,.988+i*.135,.297,.4,.042,.31,rust,.214*i,0,-.088*i);
  for(let j=0;j<7;j++){
    const p=nose(1.11,.94+j*.106), q=nose(1.11,1.046+j*.106);
    tri(p,q,add(p,[.09+r()*.26,.08-r()*.15,-.14*r()]),j===6?ochre:teal);
  }
  cable([1.13,1.5,.06],[1.545,1.19,.56],.639,.09,.028,rubber);
  cable([1.134,1.32,.08],[1.517,1.45,.62],.727,.224,.015,copper);
  // Raked cab glass and wraparound posts.
  const front=(x,y)=>[x,y,-.154+.238*(y-2.08)];
  for(const s of sides){
    const windowP=(x,y,t)=>add(front(s*.592+x,y+2.715),[0,0,-t]);
    pane(windowP,1.075,1.126,s===1?.93:.38);
    for(const y of [2.129,3.301]) {
      const v=front(s*.59,y);
      slab(...v,1.172,.084,.093,ivory,.23);
    }
    const round=[[1.124,0],[1.246,.039],[1.385,.134],[1.474,.261],[1.52,.484]];
    const corner=(i,t)=>{
      const [x,z]=round[i];
      return [x*s,2.079+1.285*t,-.154+z+.307*t*(1-z/.484)];
    };
    for(let j=1;j<round.length;j++){
      quad(corner(j-1,0),corner(j,0),corner(j,1),corner(j-1,1),ivory);
      quad(corner(j-1,0),corner(j,0),nose(round[j][0]*s,2.102),nose(round[j-1][0]*s,2.102),teal);
      quad(corner(j-1,1),corner(j,1),[round[j][0]*s,3.595,.34],[round[j-1][0]*s,3.595,.34],ivory);
    }
    // Wiper arms, blades and washers.
    const tip=s<0?[.195,-.128]:[-.138,-.366];
    for(const a of [-.018,.018])bar(windowP(.24+a,-.591,.126),windowP(tip[0]+a,tip[1],.107),.011,soot);
    bar(windowP(tip[0]-.098,tip[1]-.302,.086),windowP(tip[0]+.098,tip[1]+.302,.086),.021,rubber);
    cap(windowP(.24,-.59,.05),.046,-.091,iron);
  }
  slab(0,2.722,0,.099,1.317,.138,ivory,.235);
  slab(0,3.455,.216,2.316,.28,.246,ivory);
  // Curved rain hood and corroded end plates on the destination box.
  for(const s of sides){
    slab(s*.792,3.455,.029,.057,.255,.118,iron);
    for(const dy of [-.085,.085])cap([s*.791,3.455+dy,-.028],.014,-.011,steel,2,6);
    slab(s*.889,3.466,.078,.115,.203,.053,ivory);
    for(let i=0;i<4;i++)slab(s*.888,3.416+i*.034,.047,.084,.013,.029,iron,.46);
  }
  slab(0,3.602,-.025,1.663,.034,.268,teal,.15);
  bar([-.834,3.618,-.157],[.834,3.618,-.157],.016,steel,6);
  slab(0,3.454,.082,1.516,.264,.05,iron);
  slab(0,3.454,.053,1.487,.239,.023,rubber);
  slab(-.515,3.454,.036,.009,.232,.021,iron);
  stencil('07',(x,y)=>[x-.633,y+3.46,.032],.022,0xd39844);
  stencil('NORTH',(x,y)=>[x+.123,y+3.46,.032],.029,0xe3ce98);
  // Bolted-on route signs, one at the cab and one beside the door.
  function signPlate(p,u,v,id){
    const point=(a,b)=>world(p.map((x,j)=>x+u[j]*a+v[j]*b));
    g.card(point(-1,-1),point(1,-1),point(1,1),point(-1,1),id,0xffffff);
  }
  for(const x of sides)for(const y of sides){
    cap([x*.215,1.236+.214*y,-.288],.014,-.015,steel,2,6);
    cap([1.56,1.43+.263*y,4.291+.261*x],.014,.016,iron,0,6);
  }
  slab(0,1.236,-.261,.492,.492,.041,iron);
  signPlate([0,1.236,-.293],[.235,0,0],[0,.235,0],49);
  slab(1.539,1.43,4.291,.038,.594,.594,steel);
  signPlate([1.569,1.43,4.291],[0,0,.285],[0,.285,0],49);
  // A faded network diagram in the open vestibule.
  slab(.98,2.52,2.197,.918,1.059,.024,iron);
  signPlate([.98,2.52,2.219],[-.445,0,0],[0,.514,0],51);
  for(const s of sides){
    // Recessed paired sealed beams in cast bezels.
    const x=s*.834, y=s>0?1.289:1.324;
    const lamp=(u,v,z)=>[x+u,y+v,z];
    // Tapered pressed-steel housing, rounded trim and a silvered bowl.
    lathe(lamp,[
      [.205,-.044],[.222,-.21,soot],[.215,-.233,gasket],
      [.199,-.238,iron],[.196,-.266,steel],[.186,-.282,nickel],
      [.166,-.282,steel],[.154,-.265,iron],[.146,-.268,rubber],
      [.14,-.237,dark],[.104,-.209,steel],[.053,-.194,iron]
    ],28);
    cap(lamp(0,0,-.183),.056,-.035,dark);
    if(s<0) {
      // Flutes follow the curve of the surviving convex lens.
      lathe(lamp,[[.15,-.264],[.122,-.282,0x86b7d75],[.07,-.298,0x87a8e82],[0,-.302,0x8889a8d]],20);
      for(let j=-5;j<=5;j++){
        const dy=j*.024,half=Math.sqrt(.02-dy*dy);
        const q=t=>lamp(t*half,dy,-.305+1.48*(dy*dy+t*t*half*half));
        pipe([q(-1),q(-.5),q(0),q(.5),q(1)],.0035,0x583988e,4);
      }
    } else {
      cap(lamp(0,0,-.206),.035,-.054,iron);
      cap(lamp(0,0,-.257),.023,-.017,hot);
      const rng=randomStream(697);
      const point=(a,r,z)=>lamp(cos(a)*r,sin(a)*r,z);
      let prev=point(-.15,.095,-.283);
      for(let j=0;j<20;j++){
        const t=j*.197-.15;
        const u=point(t,.151,-.267),v=point(t+.197,.151,-.267);
        const next=point(t+.197,.057+.087*rng(),-.265-rng()*.048);
        quad(prev,u,v,next,glass);
        bar(prev,next,.0024,0x591a59c,3);
        prev=next;
      }
    }
    cap([s*.604,y+.042,-.205],.075,-.04,iron);
    cap([s*.604,y+.042,-.245],.056,-.014,0x8752419);
    for(let j=0;j<6;j++) {
      const a=tau*j/6;
      cap([x+.175*cos(a),y+.175*sin(a),-.28],.009,-.008,dark,2,6);
    }
    for(const x of [.29,.82]){
      const z=x>.5?-.185:-.227;
      cap([s*x,1.9,z+.054],.048,-.074,iron);
      cap([s*x,1.9,z-.013],.034,-.023,verdigris,2,8);
    }
    pipe([[s*.82,1.9,-.185],[s*.82,1.9,-.312],[s*.29,1.9,-.355],[s*.29,1.9,-.227]],.022,steel,8);
  }
  slab(0,1.854,-.246,.474,.342,.033,soot);
  for(const s of sides)slab(s*.219,1.854,-.281,.019,.34,.044,iron);
  for(let i=0;i<7;i++)slab(0,1.723+i*.043,-.282,.427,.019,.057,i===4?rust:verdigris,.379);
  // Center split in the window surround, hinge bolts and a broken washer jet.
  for(let j=0;j<7;j++){
    const [x,y,z]=front(0,2.214+j*.156);
    cap([x,y,z-.063],.014,-.018,iron,2,6);
  }
  for(const s of sides){
    const mount=front(s*.759,2.125);
    pipe([mount,add(mount,[0,.035,-.079]),add(mount,[.083,.062,-.073])],.013,iron);
    for(let i=0;i<7;i++){
      const p=nose(s*(.339+i*.129),1.028);
      if(s>0&&i>4)continue;
      cap(add(p,[0,0,.006]),.014,-.016,iron,2,6);
    }
  }

  // Draft gear, ribbed anti-climbers, bent guard and loose brake lines.
  for(const s of sides) {
    for(let i=0;i<4;i++)slab(s*.77,.69+i*.071,-.149,.86,.036,.321,iron,0,-s*.162,s<0?0:-.094);
    slab(s*.75,.751,.023,.803,.29,.12,rust);
    pipe([[s*.455,.735,-.261],[s*.45,.686,-.434],[s*.43,.49,-.493]],.046,hot);
    cable([s*.43,.49,-.493],[s*.883,.604,-.342],.32,.11,.041,rubber);
    cap([s*.89,.615,-.213],.087,-.142,iron,2,8);
    for(let j=0;j<4;j++) {
      const rail=[[0,.29+j*.076,-.459],[s*.916,.28+j*.076,-.229],[s*1.295,.285+j*.08,.05]];
      if(s>0) rail[2]=[1.374,.317+j*.088,.313-r()*.198];
      pipe(rail,.034,rust,5);
    }
    slab(s*.218,.408,-.389,.068,.36,.076,iron);
  }
  cap([0,.784,-.168],.24,-.204,soot,2,16);
  cap([0,.784,-.372],.158,-.359,iron,2,8);
  slab(0,.784,-.752,.459,.311,.198,rust,0,-.074);
  slab(-.134,.771,-.902,.156,.286,.147,dark,0,.043);
  slab(.146,.76,-.94,.152,.236,.214,iron,0,.227);
  cap([-.124,.791,-.987],.079,-.027,soot);
  cap([.112,.765,-.99],.081,-.185,rust);
  cap([.114,.765,-1.175],.062,-.017,iron);

  // Driver's compartment.
  slab(0,1.61,.456,2.52,.844,.77,dark);
  slab(0,2.021,.56,2.573,.116,.799,iron,-.071);
  slab(-.578,2.093,.575,.896,.162,.425,soot,.332);
  for(let i=0;i<3;i++)cap([-.85+i*.28,2.14,.757],.092,.031,0x776d67);
  for(let i=0;i<6;i++)cap([.114+i*.124,2.056,.568],.029,.05,i%2?rust:soot,1,7);
  bar([-1.183,2.021,.724],[-1.183,2.335,.864],.024,iron);
  cap([-1.183,2.316,.864],.05,.053,rubber,1);
  slab(-.542,1.555,1.359,.12,.756,.14,iron);
  slab(-.542,1.899,1.35,.657,.176,.575,rubber);
  slab(-.542,2.283,1.64,.632,.822,.165,seat,.094);
  for(const s of sides){
    slab(s*.979,2.362,2.094,1.001,2.36,.083,liner);
    slab(s*.979,2.658,2.151,.792,.084,.032,teal);
  }

  // Sun visor slumped from a single hinge. The sprung partition door
  // hangs half open, retaining a sliver of dusty wired glass in the frame.
  bar([-.994,3.378,.331],[-.103,3.378,.331],.022,iron,6);
  slab(-.619,3.228,.319,.8,.257,.027,0x45c5340,.182,.057,-.094);
  bar([-.927,3.355,.316],[-.927,3.31,.311],.031,steel,6);
  slab(.983,2.719,2.047,.67,.625,.019,soot);
  signPlate([.983,2.719,2.026],[.312,0,0],[0,.293,0],51);
  slab(-.952,2.475,2.013,.528,.631,.071,teal);
  slab(-.952,2.475,1.964,.446,.519,.019,iron);
  for(let i=0;i<5;i++)slab(-.952,2.562+i*.031,1.939,.369,.013,.036,dark,.413);
  for(const s of sides){
    slab(s*.488,2.36,2.087,.047,2.318,.129,teal);
    slab(s*.481,2.36,2.01,.026,2.301,.029,steel);
    slab(s*.474,2.173,1.949,.092,.158,.073,iron);
  }
  slab(-.265,1.748,2.085,.414,1.107,.046,teal);
  slab(-.265,3.295,2.085,.423,.534,.046,teal);
  slab(-.105,2.668,2.085,.097,.778,.046,teal);
  pane((u,y,d)=>[u-.294,y+2.663,2.089-d],.309,.749,.838);
  slab(-.066,2.218,2.073,.025,2.116,.079,rubber);
  // Fallen shift log and old enamel mug left on the console.
  slab(.879,2.066,.573,.342,.035,.462,0x4553622,-.073,-.23);
  slab(.876,2.087,.571,.319,.023,.443,0xb7aa86,-.073,-.23);
  lathe((x,z,y)=>[.485+x,y,.333+z],[[.067,2.052],[.066,2.225,0x7d7c6a9],[.071,2.234,teal],[.064,2.241,teal],[.06,2.221,teal],[.059,2.107,iron]],16);
  pipe([[.424,2.214,.331],[.386,2.218,.329],[.367,2.187,.329],[.364,2.138,.332],[.423,2.105,.331]],.011,ivory);
  // Brass rings, parchment dials and needles on the driver's desk.
  for(let i=0;i<3;i++){
    const x=-.851+i*.281;
    cap([x,2.14,.783],.075,.012,iron);
    cap([x,2.14,.795],.069,.01,0x5c4ba9e);
    bar([x,2.14,.807],[x+.041*cos(i*2),2.14+.047*sin(i*2),.807],.004,soot,3);
  }

  // Saloon windows, opening doors, sill strips and interior jambs.
  for(const s of sides) {
    const x=1.478*s;
    function panel(y,h,a,b,c,offset=0,width=.093){
      slab(x+offset*s,y,(a+b)*.5,width,h,b-a,c);
    }
    function bay(a,b,crack){
      const u=(a+b)*.5;
      const torn=s>0&&a>5&&a<8;
      if(!torn){
        panel(1.014,.263,a,b,teal);
        panel(1.379,.47,a,b,enamel);
        panel(1.664,.10,a,b,ochre);
        panel(1.759,.089,a,b,ivory);
        panel(1.911,.215,a,b,enamel);
        for(let j=0;j<3;j++)panel(1.052+.079*j,.028,a+.008,b-.008,teal,.052,.026);
        panel(1.487,.793,b-.014,b,rust,.047,.009);
        for(let j=0;j<5;j++) cap([x+s*.047,1.245+j*.184,b-.045],.012,.013*s,iron,0,6);
      }
      panel(2.07,.108,a,b,ivory);
      panel(3.43,.272,a,b,ivory);
      const gap=.125;
      panel(2.709,1.17,a,a+gap,ivory);
      panel(2.709,1.17,b-gap,b,ivory);
      const p=(j,y,d)=>[x+s*(.021+d),2.709+y,u+j];
      pane(p,b-a-gap*2-.033,1.151,crack);
      panel(3.078,.037,a+gap,b-gap,iron,.014,.063);
      panel(2.016,.031,a,b,steel,.052,.044);
      // Sill and channel visible through the broken windows.
      panel(2.108,.066,a,b,iron,-.087,.058);
      panel(2.102,.021,a+.021,b-.021,dark,.061,.071);
      panel(3.304,.026,a+.024,b-.024,steel,.054,.04);
      for(const u of [a+gap,b-gap])panel(2.705,1.159,u-.011,u+.011,iron,.042,.027);
      if(a>3){
        panel(1.644,.931,a+.014,b-.014,liner,-.065,.044);
      }
    }
    bay(.33,2.152,s>0?.68:.27);
    bay(3.624,5.322,.18);
    bay(5.322,7.02,s>0?.98:0);
    bay(7.02,8.718,.74);
    if(s<0)bay(10.19,11.876,.94);
    // Manually released sliding doors.
    for(const a of [2.152,8.718]) {
      const bent=a>8&&s>0;
      panel(3.431,.271,a,a+1.472,ivory);
      panel(3.274,.079,a,a+1.472,iron);
      panel(1.065,.143,a,a+1.472,iron);
      panel(3.229,.028,a+.021,a+1.45,dark,.023,.174);
      // Head rail, guides, access cover, step nosings and striped kick plate.
      panel(3.326,.048,a+.019,a+1.458,teal,.092,.116);
      panel(3.431,.138,a+.477,a+.984,iron,.049,.041);
      panel(3.431,.085,a+.497,a+.964,bent?rubber:0x7b25b25,.074,.025);
      panel(1.127,.075,a+.079,a+1.396,ochre,.127,.027);
      for(let j=0;j<9;j++){
        const z=a+.086+.142*j;
        const p=(u,y)=>[s*1.624,1.094+y,z+u];
        quad(p(.002,0),p(.066,0),p(.107,.066),p(.043,.066),soot);
      }
      for(const j of sides) {
        const u=a+.736+j*.702;
        slab(x,2.15,u,.152,2.177,.066,iron);
        pipe([[s*1.534,1.214,u],[s*1.642,1.29,u],[s*1.642,2.56,u],[s*1.534,2.61,u]],.022,steel,7);
        for(const y of [1.32,2.547]){
          cap([s*1.545,y,u],.049,s*.043,steel,0,8);
          cap([s*1.585,y,u],.031,s*.031,iron,0,8);
        }
        // Knurled grips; flecks of the older ochre enamel show at the ends.
        bar([s*1.642,1.691,u],[s*1.642,2.269,u],.0255,0x56f7266,8);
        for(const y of [1.654,2.269])bar([s*1.642,y,u],[s*1.642,y+.039,u],.028,ochre,8);
        slab(s*1.533,2.882,u,.091,.491,.074,steel);
        slab(s*1.58,2.882,u,.012,.399,.051,gasket);
        if(bent&&j===1)continue;
        const slide=s<0?.016:bent?.069:.519;
        const z=a+.736+j*(.344+slide), k=x-.131*s;
        slab(k,1.656,z,.068,1.094,.678,teal);
        slab(k,1.662,z,.079,.099,.675,ochre);
        slab(k,3.126,z,.065,.247,.678,teal);
        for(const t of sides)slab(k,2.602,z+t*.289,.068,.807,.099,teal);
        slab(k,2.166,z-j*.332,.087,2.15,.048,rubber);
        pane((v,y,d)=>[k+s*d,2.601+y,z+v],.471,.781,bent?.86:.33);
        const knob=z-j*.214;
        slab(k+.038*s,1.916,knob,.026,.195,.093,iron);
        slab(k+.054*s,1.921,knob,.009,.124,.062,rubber);
        cap([k+.055*s,1.878,knob],.023,s*.014,steel,0,7);
        slab(k,1.261,z,.083,.162,.613,iron);
        for(const v of [-1,1]){
          const side=v*.047+k;
          slab(side,1.295,z,.014,.026,.591,steel);
          slab(side,1.46,z,.015,.05,.548,dark);
          for(const y of [1.462,2.063])slab(side,y,z,.022,.021,.573,teal);
          slab(side,2.121,z,.01,.063,.411,0x7bdb080);
          slab(side+v*.01,2.122,z-j*.15,.012,.03,.081,0x7b34d36);
          slab(side+v*.01,2.121,z+j*.044,.009,.012,.192,iron);
        }
      }
      for(let i=0;i<3;i++){
        const dx=s*(1.495+.098*i),dy=1.146-i*.199;
        slab(dx,dy,a+.736,.221,.042,1.317,iron);
        slab(dx+s*.107,dy,a+.736,.016,.045,1.317,i===0?ochre:rust);
        for(const t of sides){
          const z=a+.736+t*.607;
          cap([dx+s*.111,dy,z],.011,.012*s,steel,0,6);
        }
        for(let j=1;j<5;j++)slab(dx+j*.037*s-s*.103,dy+.021,a+.736,.009,.008,1.29,steel);
      }
      for(const z of [a+.158,a+1.311])slab(1.555*s,.904,z,.101,.63,.074,rust,0,0,.425*s);
    }
    // Weathered button with a small hand-applied direction arrow.
    const u=3.844;
    slab(s*1.534,1.721,u,.046,.314,.184,teal);
    slab(s*1.568,1.721,u,.027,.293,.154,0x59d957f);
    const button=(a,b,d)=>[s*d,1.768+b,u+a];
    lathe(button,[[.064,1.577],[.062,1.591,iron],[.056,1.605,nickel],[.049,1.611,dark],
      [.046,1.599,rubber],[.039,1.603,iron],[.037,1.621,0x57f3822],[.031,1.626,0x59a4826],[0,1.628,0x59e4928]],14);
    for(const dy of [-.123,.122])for(const dz of [-.056,.056])
      cap([s*1.579,1.721+dy,u+dz],.007,s*.008,iron,0,6);
    slab(s*1.584,1.645,u,.011,.014,.093,iron);
    tri([s*1.593,1.619,u-.025],[s*1.593,1.646,u-.061],[s*1.593,1.67,u-.025],iron);
    // Long bench seats and grab rails.
    slab(s*1.167,1.407,6.17,.449,.408,4.79,dark);
    for(let j=0;j<9;j++){
      if(j===5&&s>0)continue;
      const u=3.993+j*.541,t=j===4&&s>0;
      slab(s*1.127,1.665,u,.557,.105,.527,seat,t?.221:0);
      slab(s*1.371,1.908,u,.096,.433,.524,j===6?0x452402c:seat,0,0,-s*.134);
      bar([s*.87,1.67,u-.25],[s*.87,1.67,u+.25],.028,rubber);
    }
    bar([s*.736,3.224,2.38],[s*.736,3.224,10.52],.027,steel,7);
    for(const u of [3.71,6.179,8.595]){
      bar([s*.736,1.191,u],[s*.736,3.547,u],.028,steel,7);
      cap([s*.736,1.195,u],.084,.034,iron,1,8);
      cap([s*.736,1.227,u],.047,.082,steel,1,8);
      cap([s*.736,3.179,u],.049,.091,iron,1,8);
      if(u!==6.179){
        pipe([[s*.736,1.668,u],[s*.852,1.89,u],[s*1.222,1.89,u],[s*1.41,2.035,u]],.025,steel,6);
        pipe([[s*.736,2.408,u],[s*1.216,2.408,u],[s*1.386,2.283,u],[s*1.386,2.067,u]],.024,iron,6);
        slab(s*1.061,2.146,u,.586,.466,.039,0x7617977);
        slab(s*1.061,2.326,u,.461,.057,.051,ivory);
      }
    }
    for(let j=0;j<11;j++){
      if(r()<.27)continue;
      const z=3.837+.447*j;
      const point=(y,u)=>[s*.736+.135*(3.22-y),y,z+u];
      bar(point(3.219,0),point(3.052,0),.014,rubber,4);
      pipe([point(3.052,0),point(2.939,.081),point(2.939,-.081),point(3.052,0)],.016,0x7bfb39a,4);
    }
    slab(s*1.542,1.386,1.586,.039,.262,.638,iron);
    slab(s*1.567,1.386,1.586,.019,.212,.586,0x5314745);
    stencil('724',(a,b)=>[s*1.581,1.386+b,1.586+a*s],.026,0x5e3d2a9);
    for(const j of sides)cap([s*1.575,1.386,1.586+j*.259],.015,.014*s,steel,0,6);
    // Cab vent and rear-view mirror.
    panel(1.4,.358,.523,1.193,teal,.052,.034);
    for(let j=0;j<6;j++)slab(s*1.556,1.259+.055*j,.861,.064,.023,.574,iron,0,0,-s*.31);
    pipe([[s*1.51,3.245,.643],[s*1.809,3.208,.469],[s*1.863,2.786,.436]],.019,iron);
    slab(s*1.872,2.749,.434,.158,.332,.071,soot,0,s*.457);
  }

  // The side skin split along a vertical seam. Keep the paint stripes
  // continuous across each crease and return the metal on the torn edges.
  function rupture(){
    const rng=randomStream(4021);
    const rows=[.883,.921,.953,.994,1.035,1.108,1.174,1.247,1.296,1.38,1.462,1.55,1.614,1.664,1.714,1.754,1.803,1.874,1.956,2.018];
    const colors=y=>y<1.145?teal:y<1.614?enamel:y<1.714?ochre:y<1.803?ivory:enamel;
    // Open hat-section ribs and fragments of inner lining.
    slab(1.441,1.475,7.02,.054,1.104,2.25,dark);
    for(let i=0;i<5;i++){
      const u=6.154+.42*i;
      slab(1.478,1.437,u,.071,1.071,.068,rust);
      slab(1.513,1.437,u,.016,1.058,.136,iron);
      for(let j=0;j<4;j++)cap([1.519,1.028+j*.264,u],.014,.014,steel,0,6);
      for(const y of [1.01,1.815]){
        for(let j=0;j<6;j++){
          const a=u+.052+.046*j;
          const p=[1.477,y,a],q=[1.49,y,a+.054];
          tri(p,q,[1.488+rng()*.018,y+(y>1.5?-1:1)*(.037+rng()*.16),a+.027],0x47c6547);
        }
      }
    }
    const torn=[[],[]];
    for(const s of sides){
      const shape=torn[s>0?1:0];
      for(const y of rows){
        const t=(y-.883)/1.135;
        const bend=sin(t*PI),gap=bend**.7*(.427+.08*s+.09*sin(t*9+s))+.048;
        const shift=.149*sin(t*4.8+.423);
        const tear=Math.max(0,1-Math.abs(t-.628)*7.4);
        const seam=7.02+s*gap+shift*bend+tear*.18+.066*sin(t*19+s)*bend;
        const lift=.022+.323*bend*(1.12+.32*sin(13*t+s));
        const rip=.075*(rng()-.5);
        // Longitudinal section, starting at an intact door post.
        shape.push([
          [1.525,y,7.02+s*1.698],[1.525,y,7.02+s*1.283],
          [1.525+.042*bend,y,7.02+s*(.925+.077*bend)],
          [1.529+.174*bend,y+.024*bend,seam+s*.268],
          [1.515+lift*.79,y-.038*bend,seam+s*.132],
          [1.531+lift,y-.075*bend,seam+s*.059],
          [1.521+lift+rip,y-.061*bend,seam+rip],
          [1.5+lift+rip,y-.053*bend,seam+rip+s*.012]
        ]);
      }
      for(let j=1;j<shape.length;j++){
        const a=shape[j-1],b=shape[j],y=rows[j-1];
        for(let i=0;i<7;i++){
          const k=i===6?iron:i===5&&rng()>.59?hot:colors(y);
          quad(a[i],a[i+1],b[i+1],b[i],k);
        }
        // Bare metal border folded back where the paint has delaminated.
        const end=add(mix(a[5],b[5],.15+rng()*.68),[.011,0,s*.035*rng()]);
        if(rng()<.64)tri(a[6],end,b[6],rng()<.35?hot:iron);
        if(j%3===0)cap(add(a[5],[-.012,0,0]),.013,.028,rust,0,6);
        if(j===4||j===5||j===6){
          for(let i=0;i<5;i++)bar(a[i],a[i+1],.017,teal,4);
        }
      }
      // Two loose flaps project past the seam in opposite directions.
      const first=s<0?8:3;
      let previous;
      for(let j=first;j<first+7;j++){
        const p=shape[j][6],t=(j-first)/6;
        const stretch=sin(t*PI)*(.234+rng()*.142);
        const row=[p,add(p,[stretch*.46,-stretch*.1,-s*stretch*.31]),
            add(p,[stretch*.33,-stretch*.49,-s*stretch]),
            add(p,[-stretch*.08,-stretch*.628,-s*stretch*1.063])];
        if(previous){
          for(let l=0;l<3;l++)quad(previous[l],previous[l+1],row[l+1],row[l],l===2?rust:colors(rows[j-1]));
        }
        previous=row;
      }
      for(const j of [0,shape.length-1]){
        const row=shape[j];
        for(let i=0;i<6;i++)quad(row[i],row[i+1],[1.426,rows[j],row[i+1][2]],[1.426,rows[j],row[i][2]],dark);
      }
    }
    // A fractured cable trunk sags through the hole. The lower rubber
    // bundle carries the ties, smaller copper tails split off near the tear.
    for(let j=0;j<5;j++){
      const a=[1.516,1.82-.048*j,6.369],b=[1.515,1.452-.041*j,7.667];
      if(j===4){
        pipe([a,[1.752,1.327,6.677],[1.84,1.02,6.816],[1.877,.865,6.939],[1.809,.689,6.912]],.024,rubber,7);
        for(let i=0;i<4;i++)bar([1.809,.689,6.912],[1.808+.059*rng(),.586+.062*rng(),6.924-.044*rng()],.007,copper,4);
      }else{
        cable(a,b,[.164,.267,.147,.38][j],.124+j*.051,[.045,.023,.012,.016][j],[rubber,iron,hot,copper][j],12);
      }
    }
    pipe([[1.525,1.876,7.335],[1.638,1.642,7.217],[1.594,1.53,7.211],[1.651,1.327,7.11]],.023,verdigris,6);
    for(let i=0;i<3;i++){
      const p=[1.653,1.321,7.109];
      pipe([p,add(p,[.028,-.063,.041*i]),add(p,[.044+i*.018,-.13-.08*rng(),.09*i-.042])],.007,copper,4);
    }
  }
  rupture();

  // Vaulted roof, drip rails, electrical insulators and pantograph linkage.
  function arch(t,u) {
    const a=PI*t;
    return [-1.52*cos(a),3.564+.422*sin(a),u];
  }
  const ends=Array.from({length:25},(_,j)=>11.424+.565*sin(j*.78)+r()*.778-j*.019);
  for(let j=0;j<24;j++) {
    const a=j/24,b=(j+1)/24;
    const c=j===0||j===23?ivory:j%4===0?0x76d756c:0x7818273;
    quad(arch(a,.339),arch(b,.339),arch(b,ends[j+1]),arch(a,ends[j]),c);
    tri(arch(a,.339),arch(b,.339),[0,3.565,.339],ivory);
    if(j%2===1)bar(arch(a,.339),arch(a,ends[j]),.022,iron,4);
    for(const u of [.311,2.125,5.299,8.718,10.198]){
      bar(arch(a,u),arch(b,u),.035,u===.311?ivory:iron,5);
    }
    if(j%2===0) {
      const p=arch(a,ends[j]),q=arch(b,ends[j+1]);
      tri(p,q,add(p,[.222*r(),-.884*r(),.8*r()]),iron);
    }
  }
  for(const s of sides){
    slab(s*1.519,3.58,5.267,.09,.078,9.879,teal);
    for(const u of [2.5,4.62]){
      for(let j=0;j<5;j++)cap([s*.774,3.897+.062*j,u],.123-j*.007,.045,0x7544539,1,9);
      bar([s*.774,3.878,u],[s*.774,4.27,u],.054,rust);
      bar([s*.774,4.238,u],[-s*.774,4.238,u],.053,iron,4);
    }
    const a=[s*.64,4.254,2.529],b=[s*.64,4.254,4.637],c=[s*.44+.176,4.773,1.825],d=[s*.48+.191,4.777,5.254],e=[s*.221+.544,5.521,3.51];
    pipe([a,c,e,d,b],.043,dark,6);
    bar(c,d,.021,iron,5);
    bar(a,d,.018,rust,4);
    bar(b,c,.018,rust,4);
    cap(c,.086,s*.056,iron,0);
    cap(d,.086,s*.056,iron,0);
    bar(e,[s*1.027+.544,5.521,3.51],.054,soot,4);
    bar([s*1.027+.544,5.521,3.51],[s*1.264+.544,5.371,3.51],.024,steel);
  }
  bar([.763,5.521,3.51],[.316,5.521,3.51],.054,soot);
  cable([1.8,5.371,3.51],[1.505,3.199,5.368],.447,.21,.019,copper,14);
  slab(0,4.055,7.342,1.82,.33,2.743,iron);
  for(const s of sides)for(let j=0;j<19;j++)slab(s*.918,4.068,6.139+j*.13,.046,.202,.075,dark);
  slab(0,4.234,7.34,1.94,.063,2.812,0x77a7869);

  // Cast double air horns on the forehead and broken roof antenna.
  slab(.356,3.98,.792,.68,.069,.422,iron);
  for(const s of sides){
    const x=.356+s*.143;
    const mount=(u,v,z)=>[x+u,4.118+v,z+(s>0?0:.153)];
    lathe(mount,[
      [.071,.915],[.079,.873,verdigris],[.081,.808,teal],[.051,.788,steel],
      [.039,.586,iron],[.051,.377,iron],[.078,.279,steel],[.119,.228,verdigris],
      [.129,.211,nickel],[.122,.202,steel],[.11,.217,iron],[.073,.269,dark],
      [.044,.364,soot],[.016,.512,rubber],[0,.512,rubber]
    ],18);
    cap(mount(0,0,.891),.073,.082,iron);
    cap(mount(0,0,.968),.047,.042,teal);
    bar(mount(0,-.116,.733),mount(0,-.026,.733),.039,iron,6);
    pipe([mount(0,0,.999),mount(0,0,1.181),mount(-s*.089,-.052,1.248),mount(-s*.113,-.132,1.26)],.014,copper);
  }
  cap([-.753,3.88,1.426],.105,.145,iron,1);
  pipe([[-.753,3.926,1.426],[-.747,4.286,1.429],[-.892,4.349,1.481],[-1.439,4.486,1.471]],.0125,iron);
  // A gutter warped by the impact drops away from the roof at the back.
  pipe([[1.533,3.571,9.816],[1.566,3.586,10.288],[1.718,3.334,10.883],
        [2.208,3.334,11.419],[2.5,2.994,11.574]],.052,iron,5);

  // Truck frames, wheels and exposed suspension.
  for(const center of [2.396,10.327]){
    for(const s of sides) {
      slab(s*1.08,.529,center,.186,.195,2.66,dark);
      slab(s*1.144,.384,center,.053,.133,1.481,rust);
      for(const j of sides){
        const z=center+.366*j;
        bar([s*1.17,.459,z],[s*1.17,.811,z],.081,soot);
        for(let n=0;n<6;n++)cap([s*1.17,.486+.053*n,z],.105,.029,iron,1,8);
      }
      slab(s*1.162,.808,center,.349,.049,1.09,rust);
      slab(s*1.278,.609,center,.151,.133,.352,rust);
    }
    for(const j of sides) {
      const u=center+j*.975;
      bar([-1.242,.388,u],[1.242,.388,u],.095,rust,8);
      for(const s of sides){
        for(const [x,rad,d,k,n] of [[.644,.446,.033,rust,20],[.677,.415,.12,iron,20],[.797,.366,.014,rust,20],[.811,.284,.012,dark,16],[.823,.171,.096,iron,12],[1.159,.158,.104,iron,10],[1.263,.113,.047,rust,8],[1.31,.064,.016,steel,6]])
          cap([s*x,.388,u],rad,s*d,k,0,n);
        slab(s*1.13,.599,u,.244,.359,.364,iron);
        slab(s*1.15,.782,u,.369,.084,.398,rust);
        for(let i=0;i<5;i++){
          const a=tau*i/5;
          cap([s*1.309,.388+.088*sin(a),u+.088*cos(a)],.015,s*.025,steel,0,5);
        }
      }
    }
  }
  for(const s of sides){
    for(let j=0;j<3;j++){
      const u=4.779+1.136*j;
      slab(s*.903,.617,u,.585,.526,1.062,iron);
      slab(s*1.215,.617,u,.043,.446,.978,dark);
      for(let i=0;i<6;i++)slab(s*1.236,.464+.057*i,u,.054,.03,.807,iron,0,0,-.34*s);
    }
    for(let j=0;j<4;j++)cable([s*1.13,.852,7.731],[s*1.249,.724,9.093],.549-.091*j,r()*.1,.024,j%2?rubber:copper);
    cap([s*.64,.567,4.376],.244,3.456,soot,2,10);
  }

  // The missing gangway leaves a sheared frame and a peeled section of skin.
  for(const s of sides){
    const floor=[s*1.436,1.097,12.105],hip=[s*1.521,2.211,11.878],
      shoulder=[s*1.345,3.368,11.499],top=[s*.938,3.779,11.457];
    pipe([floor,hip,shoulder,top],.106,rust,4);
    pipe([floor,[s*1.669,.827,13.665],[s*1.585,.544,14.467]],.088,iron,4);
    slab(s*.648,.755,13.23,.154,.259,2.317,rust,-.029,.097*s);
    for(let i=0;i<5;i++){
      const p=[s*(1.106-.124*i),1.062,12.077],q=[s*(1.211-.106*i),.531+r()*.431,12.966+r()];
      bar(p,q,.038,iron,4);
      cable(q,[s*(1.5-.225*i),.013,14.773],.166,.344*r(),.022,i%2?rubber:copper);
    }
    for(let j=0;j<7;j++){
      const a=[s*(1.31-r()*.33),3.676,10.588+1.092*r()];
      const b=[s*(1.1-.781*r()),1.291+1.284*r(),11.784+.883*r()];
      cable(a,b,r()*.836,r()*.492,.009+r()*.031,choose([copper,soot,rubber,hot]));
    }
  }
  for(const y of [1.804,2.132,3.315]){
    pipe([[1.487,y,10.106],[1.365,y-.147,10.776],[1.918,y-.548,11.345]],.052,iron,4);
  }
  // Folded skin has two exposed sheared edges and fragments of the
  // window channel. The original belt stripe wraps into the folds.
  function rearSkin(){
    const rng=randomStream(1387);
    const path=[[1.52,10.19,2.011],[1.526,10.346,2.047],[1.546,10.427,1.892],
      [1.587,10.531,1.729],[1.577,10.611,1.776],[1.627,10.722,1.609],
      [1.374,10.829,1.577],[1.363,10.972,1.54],[1.483,11.099,1.367],
      [1.825,11.235,1.442],[1.84,11.323,1.634],[1.92,11.552,1.49],
      [1.845,11.69,1.372],[1.787,11.747,1.262],[1.769,11.863,1.089]];
    let prev;
    const heights=[.892,1.103,1.281,1.426,1.614,1.717,1.809,2.07];
    const colors=[teal,teal,enamel,enamel,enamel,ochre,ivory,enamel];
    path.forEach(([x,z,limit],j)=>{
      const row=heights.map(y=>{
        const h=Math.min(y,limit);
        return [1.523+(x-1.523)*(h-.834)*1.327,h+.037*sin(4*z+j*.55),z+(h-.831)*.145*sin(j*.63)];
      });
      const p=row.at(-1);
      const q=add(p,[.027-rng()*.086,.018+rng()*.108,.039*rng()]);
      if(prev){
        for(let i=1;i<row.length;i++){
          quad(prev[i-1],prev[i],row[i],row[i-1],colors[i]);
        }
        // Curled steel lip catches the raking sun.
        const a=prev.at(-1),b=add(a,[-.06,.021,.011]);
        quad(a,b,q,p,rng()<.41?hot:steel);
        tri(b,q,add(q,[-.113,-.105*rng(),.012]),rust);
        bar(prev[1],row[1],.017,iron,4);
      }
      prev=row;
    });
    let old;
    for(let i=0;i<19;i++){
      const t=i/18;
      const x=1.521+.404*t+.136*sin(7*t)*t;
      const y=3.564-.359*t+.146*sin(t*9);
      const z=10.151+1.663*t;
      const row=[[x,y,z],[x+.013,y-.178,z],[x-.025,y-.25-.116*rng(),z+.026],
        [x-.078-.104*rng(),y-.326-.159*rng(),z+.083]];
      if(old){
        for(let j=0;j<3;j++)quad(old[j],old[j+1],row[j+1],row[j],j===2?rust:ivory);
        bar(old[1],row[1],.023,iron,5);
        if(i>10&&rng()<.61)tri(row[3],old[3],add(row[3],[-.117,-.264*rng(),.211]),iron);
      }
      old=row;
    }
    // A window seal is still held by a couple of crimps.
    cable([1.54,3.289,10.309],[1.927,3.135,11.604],.583,.124,.029,rubber,14);
    cable([1.932,3.128,11.6],[1.711,1.645,11.917],.236,.25,.023,rubber,8);
  }
  rearSkin();
  // Fragment of the following coach, folded low across the track.
  const spar=(j,t)=>[-1.385+j*.233,1.286-.852*t+.122*cos(j),12.079+2.146*t+.144*sin(j)];
  for(let i=0;i<12;i++){
    const a=spar(i,0),b=spar(i+1,0),d=spar(i,1),c=spar(i+1,1);
    quad(a,b,c,d,i%2?iron:dark);
    bar(a,d,.048,rust,4);
    tri(c,d,add(d,[r()*.57-.245,.448*r(),.667*r()]),iron);
  }
  // Accordion bellows of the severed gangway, still clamped between
  // curved aluminium hoops. Alternating peaks and returns give depth.
  let previousFold;
  for(let j=0;j<14;j++){
    const t=j/13,x=-1.234+1.201*t;
    const fold=j%2?.067:-.06;
    const row=[[x,.975,12.493],[x+.063,1.54+fold,12.69],
      [x+.112,1.919+fold,12.807],[x+.157,2.029+fold,12.953],
      [x+.275,2.047+fold-.036*t,13.982+fold],[x+.298,1.959+fold-.03*t,14.124+fold],
      [x+.282,1.809+fold-.106*t,14.191+fold],[x+.181,1.476-.177*t,14.202+fold],
      [x+.082,.694+.079*sin(j),14.154+fold]];
    if(previousFold){
      for(let j=1;j<row.length;j++)quad(previousFold[j-1],previousFold[j],row[j],row[j-1],rubber);
      if(j%2)pipe(row,.018,j===13?steel:iron,5);
    }
    previousFold=row;
  }
  slab(.746,.654,14.226,1.467,.103,1.29,enamel,.49,.204,-.517);
  slab(1.605,.424,13.349,1.439,.168,.767,seat,.34,.23,-.27);
  slab(.159,1.301,13.173,.644,.089,.811,ivory,.62,.27,-.67);
  for(let i=0;i<15;i++){
    const p=[r()*2.784-1.024,.718+r(),12.184+r()*1.571];
    const q=add(p,[r()-.53,-.147,.632]);
    const v=add(q,[r()-.346,-.553,.915*r()]);
    pipe([p,q,v],.025+r()*.032,choose([rust,dark,steel]),4);
    if(i%3===0)tri(p,q,v,choose([teal,iron,ivory]));
  }
  for(const [x,y,z] of [[0,1.204,12.772],[.5,.87,13.846],[.36,.3,14.63]]){
    const p=world([x,y,z]);g.block(p[0],p[2],3.64,1.244);
  }

  // Splintered ties still bedded in the broken road. The two rails kink
  // independently where their fishplates have come loose.
  function railPoint(s,z) {
    const center=-4.778+.107*sin(.521*z)-Math.max(0,-z-1.2)*.054;
    let x=center+.747*s,y=.071;
    if(s>0) {
      if(z<1.375){
        const t=Math.max(0,1-(1.375-z)/4.3);
        x+=.949*t*t;
        y+=.175*t*t;
      } else {
        const t=Math.max(0,1-(z-1.375)/4.79);
        x-=.485*t*t; y+=.214*t*t;
      }
    } else {
      const t=Math.max(0,1-abs(z+6.05)/3.275);
      x-=.377*t;
      y+=.081*t;
    }
    return [x,y,z];
  }
  function section(s,z){
    const [x,y]=railPoint(s,z);
    return [[-.067,0],[.067,0],[.067,.014],[.011,.033],[.011,.108],[.036,.122],[.036,.153],[.028,.162],[-.028,.162],[-.036,.153],[-.036,.122],[-.011,.108],[-.011,.033],[-.067,.014]].map(([u,v])=>[x+u,y+v,z]);
  }
  for(const s of sides){
    for(const [start,end] of (s<0?[[-16.41,-6.367],[-6.021,13.923]]:[[-16.649,1.083],[1.697,13.927]])){
      const n=Math.ceil((end-start)/.511);
      let prev;
      for(let j=0;j<=n;j++){
        const next=section(s,start+j*(end-start)/n);
        for(let i=0;i<next.length;i++){
          const m=(i+1)%next.length;
          if(j){
            const c=i===7?steel:i===6||i===8?iron:i===3||i===11?rust:hot;
            g.tri(prev[i],prev[m],next[m],c);
            g.tri(next[m],next[i],prev[i],c);
          }
          if(!j||j===n)g.tri(next[i],next[m],mix(next[0],next[7],.5),rust);
        }
        prev=next;
      }
    }
  }
  for(let i=0;i<45;i++){
    const z=-16.28+i*.663+.046*r();
    const [x1]=railPoint(-1,z),[x2]=railPoint(1,z);
    const center=-4.778+.107*sin(.521*z)-Math.max(0,-z-1.2)*.054;
    const twist=(r()-.5)*(abs(z-1.35)<2?.43:.133);
    const k=choose([0x554539,0x645346,0x504237,0x49392c]);
    if(i===26||i===28||i===16){
      g.box(center-.557,-.02,z,1.622,.171,.264,k,0,twist);
      g.box(center+1.22,-.017,z+.105,.939,.173,.264,k,0,twist+.192);
      for(let j=0;j<9;j++){
        const p=[center+.211,.064,z+(r()-.543)*.219];
        g.tri(p,add(p,[.457*r(),r()*.064,.032]),add(p,[0,-.093,.036]),0x93806a);
      }
    } else g.box(center,-.021,z,2.509,.174,.255,k,0,twist);
    for(const x of [x1,x2]) {
      if(abs(x-center)>1.21)continue;
      g.box(x,.067,z,.294,.023,.174,rust);
      for(const s of sides){
        const a=x+s*.113;
        g.rod([a,.078,z],[a,.123,z],.021,iron,5);
        g.box(a,.121,z,.056,.017,.041,iron,0,r()*.4);
      }
    }
    for(let j=0;j<21;j++){
      const x=center+(r()-.5)*3.087;
      const a=.016+.121*r(),b=.017+.086*r();
      const p=[x,-.021,z+r()*.389+.115],q=add(p,[a,.009,b*.29]),v=add(p,[a*.21,0,b]),w=add(p,[a*.53,.023+r()*.079,b*.617]);
      const stone=choose([0x554e45,0x797065,0x635e52,0x423e37]);
      g.tri(p,q,w,stone);g.tri(q,v,w,stone);g.tri(v,p,w,stone);
    }
  }
  // Fragments shed from the window frames and the cab.
  for(let i=0;i<233;i++){
    const [x,,z]=world(i<171?[1.741+1.244*r(),0,.52+11.399*r()]:[r()*2.896-1.378,0,-.521-r()*1.147]);
    if(x> -2.25)continue;
    const a=.017+r()*.113,b=.012+r()*.119;
    const p=[x,-.013,z];
    g.tri(p,add(p,[a,.002+r()*.023,.016]),add(p,[.024,r()*.017,b]),choose([glass,glassEdge,teal,iron]));
  }

  // The peeled cab corner hangs by its seam. Layers of paint are still
  // aligned with the livery where the sheet is attached.
  const flap=[
    [[1.521,1.798,.339],[1.545,1.787,.246],[1.659,1.666,.124],[1.674,1.591,.018]],
    [[1.52,1.708,.338],[1.561,1.704,.245],[1.684,1.582,.138],[1.73,1.496,-.026]],
    [[1.524,1.61,.337],[1.592,1.595,.263],[1.764,1.486,.136],[1.852,1.417,.003]],
    [[1.521,1.48,.337],[1.605,1.265,.271],[1.897,1.134,.129],[1.863,1.298,.043]],
    [[1.517,1.211,.337],[1.628,1.105,.293],[1.804,.935,.146],[1.936,1.076,.042]]
  ];
  for(let i=1;i<flap.length;i++){
    const a=flap[i-1],b=flap[i];
    for(let j=1;j<4;j++)quad(a[j-1],a[j],b[j],b[j-1],[0,ivory,ochre,enamel,teal][i]);
    bar(a[3],b[3],.009,hot,4);
  }
  for(let j=0;j<5;j++){
    const p=[1.297+.035*j,1.475,.242];
    cable(p,[1.159,.994+j*.038,-.055],.323+.059*j,.217+r()*.13,.009,j%2?hot:rubber,8);
  }

  // Laminated edge and folded channels on the peeled cab corner.
  for(let i=1;i<flap.length;i++){
    const a=flap[i-1][3],b=flap[i][3];
    const p=add(a,[-.043,-.021,-.018]),q=add(b,[-.043,-.021,-.018]);
    quad(a,p,q,b,iron);
    const edge=add(mix(q,p,.393),[-.047,.008,-.017]);
    tri(p,q,edge,hot);
    if(i>1){
      cap(add(a,[-.023,0,.001]),.013,-.012,iron,2,6);
      tri(a,b,add(mix(a,b,.608),[.021,-.04,.113]),i===3?rust:hot);
    }
  }
  pipe([[1.117,1.81,.18],[1.21,1.547,.095],[1.437,1.364,.16],[1.673,1.113,.092]],.034,rust,5);
  for(let j=0;j<4;j++) {
    const v=j*.045;
    pipe([[1.413,1.555-v,.312],[1.327,1.331-v,.058],[1.541,1.127-v,.027],
      [1.587,1.016-v,.099],[1.607,.796-v,.268]],.014,j%2?copper:dark,4);
  }

  // Wrecked sliding door twisted across the trailing axle.
  function looseDoor(x,y,z){
    return [1.739+.757*x+.22*y,1.162+.927*y-.15*x,11.457-.635*x-.246*y+z];
  }
  const corner=(u,v)=>looseDoor(u,v,0);
  quad(corner(-.352,-.971),corner(.352,-.971),corner(.352,.078),corner(-.352,.078),teal);
  for(const s of sides){
    const x=s*.341;
    pipe([corner(x,-.978),corner(x,.042),corner(x,1.084),corner(0,1.067)],.048,iron,4);
    quad(corner(x,.057),corner(x,1.045),corner(x*.682,1.045),corner(x*.682,.057),teal);
  }
  for(const [a,b,k] of [[-.409,-.319,ochre],[.912,1.058,teal]]) {
    quad(corner(-.341,a),corner(.341,a),corner(.341,b),corner(-.341,b),k);
  }
  pane((x,y,d)=>looseDoor(x,y+.488,d),.466,.829,.931);
  bar(corner(-.269,-.79),corner(-.224,-.061),.018,steel);
  cable([1.397,3.519,10.614],corner(.32,.998),.439,.045,.02,rubber);

  // Loose belongings in the saloon and shattered fluorescent fixture.
  // A soft-sided field satchel slipped against the jammed door. Two
  // continuous tanned leather straps buckle over a creased canvas flap.
  function satchel(x,z,yaw){
    const leather=0x4563726, welt=0x49f7552, canvas=0x4926740, buckle=0x5b49958;
    const P=(u,y,v)=>[x+v*cos(yaw)+u*sin(yaw),1.197+y,z+u*cos(yaw)-v*sin(yaw)];
    let prev;
    // Rolled shell. The base is visibly flattened under the load.
    for(const [y,w,d,lean] of [[0,.22,.11,0],[.026,.256,.132,0],[.121,.262,.144,-.005],[.236,.25,.122,-.031],[.301,.21,.091,-.04],[.318,.16,.047,-.045]]){
      const row=[];
      for(let j=0;j<=16;j++){
        const a=tau*j/16;
        const u=Math.sign(cos(a))*Math.pow(abs(cos(a)),.52)*w;
        const v=Math.sign(sin(a))*Math.pow(abs(sin(a)),.55)*d;
        row.push(P(u,y+.006*sin(a*3),v+lean));
        if(!j)continue;
        if(prev)quad(prev[j-1],prev[j],row[j],row[j-1],y<.036?leather:canvas);
        if(y===.318)tri(row[j-1],row[j],P(0,.325,-.045),canvas);
        if(y===.026||y===.301)bar(row[j-1],row[j],.0045,leather,4);
      }
      prev=row;
    }
    const flap=(u,j)=>{
      const [y,v]=[[.262,-.137],[.32,-.081],[.325,.033],[.278,.102],[.168,.147]][j];
      return P(u,y-.016*abs(u)+.005*sin(26*u),v+.005*sin(41*u));
    };
    for(let i=0;i<8;i++){
      const u=(i-4)*.058;
      for(let j=0;j<4;j++){
        quad(flap(u,j),flap(u+.058,j),flap(u+.058,j+1),flap(u,j+1),0x494754e);
      }
      bar(flap(u,4),flap(u+.058,4),.007,leather,4);
    }
    for(const s of sides){
      const strap=(u,j)=>{
        const [y,v]=[[.046,.142],[.132,.155],[.194,.155],[.279,.117],[.337,.047],[.338,-.082],[.224,-.155],[.056,-.144]][j];
        return P(.151*s+u,y,v);
      };
      for(let j=0;j<7;j++){
        quad(strap(-.021,j),strap(.021,j),strap(.021,j+1),strap(-.021,j+1),leather);
        bar(strap(-.019,j),strap(-.019,j+1),.0025,welt,3);
      }
      const clasp=(du,y)=>P(.151*s+du,y,.166);
      pipe([clasp(-.027,.129),clasp(.027,.129),clasp(.027,.169),clasp(-.027,.169),clasp(-.027,.129)],.005,buckle,5);
      bar(clasp(0,.127),clasp(0,.163),.004,buckle);
      bar(P(s*.097,.297,-.013),P(s*.097,.354,-.013),.018,buckle);
    }
    pipe([P(-.1,.343,-.013),P(-.073,.393,-.013),P(.044,.397,-.018),P(.101,.347,-.016)],.017,leather,7);
    const strapPath=[P(.244,.194,.036),P(.317,.148,.075),P(.356,.012,.097),P(.214,.008,.236),P(-.134,.009,.197),P(-.273,.014,.15),P(-.31,.043,.063),P(-.242,.186,.033)];
    for(let j=1;j<strapPath.length;j++){
      const a=strapPath[j-1],b=strapPath[j];
      quad(a,b,add(b,[.036,.003,.012]),add(a,[.036,.003,.012]),leather);
    }
  }
  satchel(.879,3.126,.169);
  // A creased newspaper caught on the sill bends into the track groove.
  function newspaper(x,y,z,angle,w,d,id){
    const k=(id<<24)|0xd9cdb5;
    const point=(u,v)=>{
      const du=w*(u-.5),dv=d*(v-.5);
      const fold=.014*abs(v-.47)+.009*abs(u-.48)+.004*sin(11*u+v*5);
      return world([x+dv*cos(angle)+du*sin(angle),y+fold,z+du*cos(angle)-dv*sin(angle)]);
    };
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){
      const u=i*.25,v=j*.25;
      const a=point(u,v),b=point(u+.25,v),c=point(u+.25,v+.25),d=point(u,v+.25);
      g.tri(a,b,c,k,[u,v],[u+.25,v],[u+.25,v+.25]);
      g.tri(a,c,d,k,[u,v],[u+.25,v+.25],[u,v+.25]);
    }
  }
  newspaper(1.213,1.201,2.794,.23,.337,.438,50);
  newspaper(.814,1.198,9.81,-.622,.248,.291,51);
  newspaper(.086,1.199,5.631,1.217,.378,.42,50);
  for(let j=0;j<58;j++){
    const x=r()*1.93-.993,z=2.296+r()*9.488;
    slab(x,1.199+.004*r(),z,.082+.086*r(),.005,.09+.186*r(),choose([0x958975,0xa89977,0x4d4a3b,glass]),.053*r(),r()*4);
  }
  slab(.359,1.267,7.435,.48,.105,.723,seat,-.117,.821);
  slab(.379,1.378,7.886,.493,.115,.484,rust,.57,.53);
  const a=[.322,2.658,5.921],b=[.803,3.46,7.181];
  cable([.791,3.522,5.731],a,.117,.086,.013,rubber);
  cable([.791,3.522,5.731],a,.195,-.11,.009,copper);
  bar(a,b,.063,iron,4);
  bar(add(a,[0,-.045,0]),add(b,[0,-.045,0]),.031,0x7adac92,6);

  // Woodbine growing over the rain channels and into the carriage.
  // Shoots share forks, but each leaf has a distinct tilt and central fold.
  function woodbine(origin,side,len,id,drift){
    const rng=randomStream(id);
    const colors=[0xf7a883a,0xf78833a,0xf4f6329,0xf52642b,0xf647332,0xf9d8433];
    const amber=[0xfab602a,0xf924023,0xf955727,0xf80632b,0xf73813a];
    const palette=id%5===0?amber:colors;
    function pt(p,u,y,d){
      return add(p,side?[d,y,u]:[u,y,-d]);
    }
    function leaf(p,w,h,k){
      const theta=h*(.51+.962*rng()),a=cos(theta),b=sin(theta);
      const cu=.66+.417*rng(),lift=rng()*.91;
      const Q=(u,v,d)=>pt(p,w*(u*a+v*b),w*(u*b-v*a),w*(d+v*lift));
      const root=Q(0,.122,.043),mid=Q(0,.594,.156),tip=Q(0,1.22,-.036);
      bar(p,root,.0025,0xf65502b,3);
      for(const s of sides){
        const e=Q(.328*s*cu,.035,.126),f=Q(.498*s*cu,.22,.176);
        const q=Q(.427*s*cu,.454,.11),lobe=Q(.456*s*cu,.545,.154),v=Q(.28*s*cu,.69,.055);
        const pale=k+0x101007;
        tri(root,e,mid,k);
        tri(e,f,mid,k);
        tri(f,q,mid,k);
        tri(q,lobe,mid,pale);
        tri(lobe,v,mid,k);
        tri(v,tip,mid,pale);
      }
    }
    function shoot(p,n,bias,branch){
      const phase=rng()*tau,scale=.043+rng()*.017;
      for(let j=0;j<n;j++){
        const t=j/n;
        const followGlass=!side&&p[1]>2.084&&p[1]<3.534;
        const q=pt(p,bias/n+.014*sin(phase+j*.57),-scale,(followGlass?.0135:.003)+.009*cos(j*.434));
        bar(p,q,branch?.0035:.0065,0xf5c4d2a,4);
        const k=palette[Math.floor(rng()*palette.length)];
        if(rng()<.94)leaf(q,(branch?.045:.073)*(1-.46*t)*(.69+rng()*.661),j%2?1:-1,k);
        if(!branch&&j%6===1&&n-j>3){
          shoot(q,Math.floor(4+5*rng()),(.104+.139*rng())*(j%4===1?-1:1),true);
        }
        p=q;
      }
    }
    const root=pt(origin,0,0,.066);
    bar(origin,root,.012,0xf523f2e);
    shoot(root,Math.ceil(len/.055),drift,false);
  }
  woodbine([-1.018,3.575,.136],false,1.422,945,.115);
  woodbine([-1.21,3.554,.258],false,.686,951,.081);
  woodbine([.931,3.578,.108],false,.897,181,-.286);
  woodbine([1.088,2.133,-.136],false,.466,499,.086);
  woodbine([1.542,3.594,.838],true,1.054,1944,.256);
  woodbine([1.544,2.083,.915],true,.552,2923,-.09);
  woodbine([1.548,3.554,3.899],true,1.13,3944,-.131);
  woodbine([1.546,2.092,5.217],true,.823,2310,.246);
  woodbine([1.536,2.111,7.218],true,.778,3195,-.174);
  woodbine([1.615,1.592,7.035],true,.678,2421,.207);
  woodbine([1.778,3.335,10.906],true,1.512,3892,.073);
  woodbine([1.84,3.312,11.31],true,1.133,3782,-.134);

  // Damp mineral beds collect on horizontal lips and in the broken glazing.
  // Small roots, moss and ferns share the sill instead of hovering in air.
  function bed(p,radius,seed,tile){
    const rng=randomStream(seed);
    const base=world(p);
    for(let i=0;i<4;i++){
      const a=i*2.39,d=radius*(.07+rng()*.23);
      const q=add(base,[sin(a)*d,-.018,cos(a)*d]);
      rosette(g,rng,q,radius*.57,radius*(.131+.166*rng()),12,2,0xb7bd79);
    }
    rosette(g,rng,add(base,[0,-.013,0]),radius*1.065,radius*(.613+rng()*.381),tile,3,0xc0c97f);
  }
  bed([-.931,3.883,.532],.482,7341,4);
  bed([-.559,3.935,.689],.392,7315,0);
  bed([.996,3.886,.822],.529,8191,2);
  bed([1.237,3.783,.462],.293,3311,3);
  bed([1.122,3.81,4.496],.496,4811,0);
  bed([1.187,3.8,4.723],.44,4817,4);
  bed([1.349,2.104,1.266],.269,2311,4);
  bed([1.426,2.102,6.876],.387,2371,4);
  bed([1.296,1.193,6.958],.57,4564,0);
  bed([1.387,1.2,9.936],.439,3812,4);
  bed([1.083,1.189,10.809],.778,2145,2);
  bed([1.335,1.19,11.139],.473,2138,5);
  bed([-.464,2.096,13.787],.751,2746,2);
  bed([-.678,2.091,13.886],.446,2747,1);
  // Silt, wet leaves and glass chips trapped against step risers.
  for(const z of [2.91,9.441]){
    const rng=randomStream(Math.floor(3169*z));
    for(let i=0;i<37;i++){
      const step=i%3,x=1.439+step*.098+rng()*.142,y=1.169-step*.199;
      const u=z+(rng()-.5)*1.23;
      const w=.009+rng()*.026;
      const p=[x,y,u],q=[x+w,y-.002,u+w],m=[x+.62*w,y+w*.39,u+1.66*w];
      tri(p,q,m,i%3?0x4654a27:glass);
      tri(q,m,[x+w*1.08,y-.003,u+2.286*w],i%3?0x4775d2f:glassEdge);
    }
    for(const s of sides)bed([1.612,.965,z+s*.549],.119,Math.floor(z*518+s),0);
  }
  // Keep the destination board, grille, lamps and fleet number readable.
  const vines=[
    [[-1.22,3.384,.215],[0,0,-1],.564],[[.871,3.578,.331],[0,0,-1],.464],
    [[-1.012,2.118,-.184],[0,0,-1],.462],[[1.132,1.697,-.032],[0,0,-1],.574],
    [[-.855,.902,-.265],[0,0,-1],.438],[[.366,.73,-.354],[0,0,-1],.28],
    [[1.52,3.59,.563],[1,0,0],.687],[[1.522,2.077,1.417],[1,0,0],.44],
    [[1.522,1.238,2.112],[1,0,0],.736],[[1.519,3.552,3.889],[1,0,0],.947],
    [[1.516,2.102,5.48],[1,0,0],.657],[[1.526,3.553,8.169],[1,0,0],.899],
    [[1.519,1.129,8.361],[1,0,0],.529],[[1.711,1.28,11.03],[1,0,0],.744],
    [[-.25,1.124,13.097],[0,1,0],.695],[[-1.522,2.103,4.876],[-1,0,0],.513],
    [[-1.527,3.478,8.237],[-1,0,0],.845]
  ];
  vines.forEach(([p,n,size],i)=>{
    const normal=orient(n);
    growth(g,world(p),normal.map(a=>a/Math.hypot(...normal)),size,1793+i);
  });
}
