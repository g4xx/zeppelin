// A roadside willow growing through a split concrete floor. Every limb has
// a transported cross-section. The same sections locate bark, scars, roots,
// fungal attachment points and the small shoots sheltering in the forks.
function snag(g) {
  const {sin,cos,min,max,abs,PI,exp,sqrt,floor,hypot}=Math, tau=2*PI;
  const {tri,quad,block}=g;
  const mix=(a,b,t)=>a+(b-a)*t;
  const clamp=t=>max(0,min(1,t));
  const add=(a,b,t=1)=>[a[0]+b[0]*t,a[1]+b[1]*t,a[2]+b[2]*t];
  const sub=(a,b)=>add(a,b,-1);
  const mid=(a,b,t)=>add(a,sub(b,a),t);
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u];
  const unit=a=>{ const h=hypot(...a)||1;return [a[0]/h,a[1]/h,a[2]/h] };
  const rotate=(a,b,angle)=>add([a[0]*cos(angle),a[1]*cos(angle),a[2]*cos(angle)],b,sin(angle));
  const tint=(color,k)=>((color&0xff000000)|
    (min(255,(color>>16&255)*k)<<16)|(min(255,(color>>8&255)*k)<<8)|min(255,(color&255)*k));
  const pick=(r,items)=>items[floor(r()*items.length)];
  const up=[0,1,0],front=[0,0,1],west=[-1,0,0];
  const bark=0x0d807361, scab=0x0d483b2d, dark=0x0d2f241d;
  const heart=0x0d955f38, cambium=0x0db49364, wood=0x0d72614a, moss=0x1e73773f;
  const stem=0x0f463525;

  // Cardinal spline through the bend, radius and position control points.
  function sample(nodes,t){
    const u=clamp(t)*(nodes.length-1),i=min(nodes.length-2,floor(u)),x=u-i;
    const a=nodes[max(0,i-1)],b=nodes[i],c=nodes[i+1],d=nodes[min(nodes.length-1,i+2)];
    return b.map((y,j)=>y+.5*x*(c[j]-a[j]+x*(2*a[j]-5*y+4*c[j]-d[j]+x*(3*(y-c[j])+d[j]-a[j]))));
  }

  // Parallel transport keeps a long fissure on one side of the branch
  // even where its tangent comes back down toward the pavement.
  function timber(nodes,sides,steps,seed,opts={}){
    const rng=randomStream(seed),phase=rng()*tau,frames=[];
    const avg=nodes.reduce((n,a)=>n+a[3],0)/nodes.length;
    const stops=Array.from({length:sides},(_,i)=>(i+.53*(rng()-.5))*tau/sides);
    const broken=opts.fracture||0;
    const splits=stops.map(a=>broken*(.17*sin(a*4+phase)+.17*sin(2*a)+.17*rng()+.61*rng()**4));
    let distance=0;
    for(let i=0;i<=steps;i++){
      const t=i/steps,node=sample(nodes,t);
      const axis=unit(sub(sample(nodes,t+.002),sample(nodes,t-.002)));
      const previous=i?frames[i-1].u:abs(axis[0])<.81?west:front;
      const v=unit(cross(axis,previous)),u=cross(v,axis);
      const point=node.slice(0,3);
      if(i)distance+=hypot(...sub(point,frames[i-1].point));
      frames.push({point,radius:max(.001,node[3]),axis,u,v,distance});
    }
    function frame(t){
      const h=clamp(t)*steps,i=min(steps-1,floor(h)),f=h-i;
      const a=frames[i],b=frames[i+1];
      if(f===0)return a;
      return {point:mid(a.point,b.point,f),radius:mix(a.radius,b.radius,f),
        axis:unit(mid(a.axis,b.axis,f)),u:unit(mid(a.u,b.u,f)),v:unit(mid(a.v,b.v,f)),
        distance:mix(a.distance,b.distance,f)};
    }
    function profile(t,theta){
      const F=frame(t),R=F.radius;
      const wave=theta+.19*sin(4*t+phase)+.068*sin(t*12+3*theta+phase);
      const a=wave+.58*t+.057*sin(5*t+theta*4);
      const normal=rotate(F.u,F.v,wave);
      // The deep, tapering hollow is cut between two rolls of living bark.
      let groove=0,lip=0;
      if(opts.wound){
        const [u,v,w,h]=opts.wound;
        const angle=2*sin((theta-u+.093*sin(t*12)-.044*cos(t*25))*.5)/w;
        const edge=hypot(angle,(t-v)/h)+.028*sin(44*t+theta*8);
        groove=clamp((1.15-edge)*2.46);
        lip=exp(-((edge-1.09)**2)*26);
      }
      const ridges=.074*sin(5*a+phase)+.045*sin(a*9-1.4*t)+.035*sin(a*13+t*3.1)
        -.072*abs(cos(8*a+phase))**9+.027*sin(17*a+11*t+phase);
      const flare=opts.flare||.97;
      const width=R*(1+ridges*flare+.093*cos(2*wave+phase)+.21*lip-.68*groove);
      return {F,normal,width,groove,lip};
    }
    function surface(t,a,d=0){
      const {F,normal,width}=profile(t,a);
      return add(F.point,normal,width+d);
    }
    const rings=[];
    for(let j=0;j<=steps;j++){
      const t=j/steps,row=[];
      for(let i=0;i<=sides;i++){
        const a=stops[i%sides],{F,normal,width,groove,lip}=profile(t,a);
        const split=splits[i%sides]*clamp((t-.75)*4)**2;
        const point=add(add(F.point,normal,width),F.axis,split);
        const uv=[(.26+(a+(i===sides?tau:0))*avg)/16,(F.distance+split+.47)/16];
        const shade=clamp(.19+.91*width/F.radius);
        const color=groove>.67?dark:groove>.17?heart:lip>.42?wood:opts.color||bark;
        row.push({point,uv,color:tint(color,(.89+.16*rng())*shade),width});
        if(i&&j){
          const A=rings[j-1][i-1],B=rings[j-1][i],C=row[i],D=row[i-1];
          tri(A.point,B.point,C.point,C.color,A.uv,B.uv,C.uv);
          tri(A.point,C.point,D.point,D.color,A.uv,C.uv,D.uv);
        }
      }
      rings.push(row);
    }
    if(broken){
      // Three irregular shells expose splintered bark, pale cambium and
      // a recessed cone of decaying heartwood, never a flat circular cap.
      const last=frames[steps],end=rings[steps];
      const tip=add(last.point,last.axis,-min(distance*.2,last.radius*1.41));
      const ringsAcross=[end.map(a=>a.point)];
      for(let j=0;j<3;j++){
        const row=stops.map((a,i)=>{
          const n=profile(1,a).normal;
          const radius=end[i].width*[.86,.68,.49][j]*(.96+.06*rng());
          const depth=splits[i]*[.94,.72,.26][j]-last.radius*[.015,.14,.56][j];
          return add(add(last.point,n,radius),last.axis,depth);
        });
        row.push(row[0]);ringsAcross.push(row);
      }
      for(let i=0;i<sides;i++){
        const colors=[pick(rng,[heart,cambium,wood]),pick(rng,[heart,cambium]),scab];
        for(let j=0;j<3;j++){
          const a=ringsAcross[j],b=ringsAcross[j+1];
          quad(a[i],a[i+1],b[i+1],b[i],colors[j]);
        }
        tri(ringsAcross[3][i],ringsAcross[3][i+1],tip,dark);
      }
    }
    return {frame,profile,surface,length:distance,avg};
  }

  // The split trunk leans out over the verge. Two large forks were torn
  // away above the crown, leaving an open notch between the surviving limbs.
  const trunk=timber([
    [7.54,.78,-5.69,1.11],[7.38,1.49,-5.72,.92],[6.91,2.01,-5.58,.746],
    [6.68,2.56,-5.47,.66],[6.75,3.18,-5.54,.563],[6.97,3.81,-5.57,.607],
    [6.84,4.36,-5.63,.678],[6.65,4.94,-5.68,.491],[6.61,5.67,-5.48,.446],
    [6.84,6.32,-5.56,.326],[6.71,7.13,-5.81,.272]
  ],63,53,7,{flare:1.28,fracture:1.29,wound:[.38,.34,.391,.161]});
  const reach=timber([
    [6.91,3.77,-5.51,.492],[6.35,4.25,-5.46,.414],[5.85,4.5,-5.38,.354],
    [5.56,4.98,-5.49,.303],[5.27,5.62,-5.75,.238],[4.74,5.91,-5.83,.193],
    [4.13,5.86,-5.92,.17],[3.58,6.02,-5.96,.14],[3.09,6.54,-6.27,.101],
    [2.78,6.66,-6.58,.057],[2.51,6.91,-6.68,.039]
  ],20,26,91,{fracture:.26,wound:[1.95,.35,.333,.137]});
  const eastern=timber([
    [6.72,4.17,-5.78,.537],[7.42,4.75,-5.58,.386],[7.72,5.22,-5.36,.3],
    [8.14,5.36,-4.86,.26],[8.49,5.82,-4.63,.192],[8.65,6.4,-4.42,.156],
    [8.53,7.17,-4.08,.133],[8.91,7.74,-3.97,.107],[9.24,8.48,-4.09,.076]
  ],16,19,13,{fracture:.432});
  const back=timber([
    [6.81,3.34,-5.55,.396],[6.76,3.83,-6.16,.301],[6.44,4.09,-6.62,.222],
    [6.03,4.16,-7.27,.18],[5.77,4.53,-7.96,.129],[5.34,4.66,-8.23,.091],
    [4.87,4.61,-8.72,.036]
  ],14,15,28,{fracture:.21});
  const stump=timber([
    [6.91,3.01,-5.36,.315],[6.73,3.33,-4.89,.297],[6.44,3.66,-4.56,.244],
    [6.36,3.99,-4.39,.186]
  ],21,9,38,{fracture:.67});
  const split=timber([
    [6.67,5.03,-5.7,.28],[6.06,5.83,-5.6,.183],[5.78,6.68,-5.75,.131],
    [5.87,7.48,-5.49,.101],[5.72,7.83,-5.35,.067]
  ],12,14,39,{fracture:.43});

  // Buttresses follow the pitch of the three collapsed balcony slabs.
  // Their fine ends curl around the lower edges and disappear in the gravel.
  const roots=[
    [[7.19,2.57,-5.47,.46],[6.57,1.88,-5.47,.413],[6.31,1.2,-5.54,.31],
      [5.94,.647,-5.6,.259],[5.498,.231,-5.71,.168],[5.07,.167,-5.87,.095],[4.68,-.019,-5.82,.044]],
    [[7.01,2.32,-5.76,.42],[6.57,1.61,-6.08,.346],[6.44,1.05,-6.43,.284],
      [6.22,.734,-6.94,.215],[5.89,.57,-7.13,.161],[5.49,.339,-7.42,.099],
      [5.31,.085,-7.97,.076],[5.04,-.033,-8.12,.032]],
    [[7.14,2.43,-5.23,.391],[6.98,1.74,-4.92,.358],[6.59,1.03,-4.77,.274],
      [6.09,.593,-4.84,.177],[5.82,.43,-4.66,.142],[5.72,.239,-4.18,.083],
      [5.62,-.031,-3.92,.057]],
    [[7.36,2.1,-5.54,.374],[7.84,1.957,-5.09,.381],[7.97,1.818,-4.62,.253],
      [7.79,1.432,-4.19,.233],[7.57,.978,-3.95,.147],[7.21,.66,-3.46,.092],[7.04,-.028,-3.11,.048]],
    [[7.24,2.28,-5.69,.374],[7.61,1.985,-6.37,.342],[7.42,1.68,-6.82,.216],
      [7.65,1.51,-7.53,.174],[7.58,.852,-8.19,.145],[7.32,.314,-8.63,.09],[7.28,-.04,-8.98,.034]],
    [[7.21,2.38,-5.41,.331],[7.96,2.08,-5.69,.303],[8.7,2.32,-5.45,.211],
      [9.18,2.41,-5.05,.128],[9.36,2.28,-4.8,.073]]
  ].map((nodes,i)=>timber(nodes,i<3?15:10,14,67+i*4,{flare:1.43,color:wood}));
  block(5.75,-5.67,.66,.72);
  block(5.69,-7.31,.58,.67);
  // Raised bark plates scallop the edges of deep channels. Every plate
  // begins and ends inside the skin and rises toward the splintered tip.
  function fissures(host,count,seed,span){
    const r=randomStream(seed);
    for(let j=0;j<count;j++){
      const a=r()*tau,t=.018+.834*r();
      const length=min(.946-t,(.28+.84*r())*span/host.length);
      const w=.026+r()*.099;
      const depth=.032+r()*.082,lean=(r()-.5)*.23;
      const steps=3+floor(r()*5);
      const color=pick(r,[wood,wood,bark,bark,scab]);
      let prev;
      for(let i=0;i<=steps;i++){
        const k=i/steps,v=t+k*length;
        const centre=a+k*lean+.042*sin(7*k+j);
        const width=w*(.5+.64*r())*(.55+.45*sin(PI*k));
        const R=host.frame(v).radius,raise=(depth*(.51+.43*r())*sin(k*PI*.93)-.012)*R;
        const edge=host.surface(v,centre-width,-R*.044);
        const rim=host.surface(v,centre-width*.42,raise);
        const back=host.surface(v,centre+width*.52,raise*.83);
        const crack=host.surface(v,centre+width,-R*.08);
        const points=[edge,rim,back,crack],paints=[scab,color,dark];
        const tex=points.map((_,j)=>[(.31+(centre+width*(j/1.5-1))*host.avg)/16,(.47+host.frame(v).distance)/16]);
        if(prev)for(let k=0;k<3;k++){
          tri(prev.points[k],points[k],points[k+1],paints[k],prev.tex[k],tex[k],tex[k+1]);
          tri(prev.points[k],points[k+1],prev.points[k+1],paints[k],prev.tex[k],tex[k+1],prev.tex[k+1]);
        }
        prev={points,tex};
      }
    }
  }
  fissures(trunk,86,35,1.26);
  fissures(reach,28,92,1.06);
  fissures(eastern,19,26,1.13);
  for(let i=0;i<3;i++)fissures(roots[i],13,413+i,.71);

  // Secondary limbs are individually posed. The crown was sheared in one
  // direction, and the few green shoots hang low on the windward side.
  const spur=(host,t,r,waypoints,seed,cut=0,paint=wood)=>{
    const start=host.frame(t).point;
    const nodes=[[...start,r],...waypoints];
    return timber(nodes,r>.12?9:6,waypoints.length*2,seed,{fracture:cut,color:paint});
  };
  const skyline=spur(reach,.564,.147,[
    [4.67,6.27,-5.7,.129],[4.61,6.79,-5.85,.1],[4.19,7.23,-5.89,.084],
    [3.59,7.44,-5.83,.061],[3.23,7.86,-5.98,.034],[3.12,8.52,-6.11,.021]],211,.23);
  const hooked=spur(skyline,.535,.061,[
    [3.68,7.66,-5.67,.048],[3.43,8.03,-5.53,.036],[3.67,8.48,-5.23,.019]],212,.12);
  const top=spur(split,.63,.089,[
    [5.36,6.93,-5.74,.073],[5.01,7.45,-6.11,.052],[4.92,8.29,-6.49,.033],
    [5.15,8.65,-6.87,.014]],213,.18);
  const elbow=spur(reach,.371,.176,[
    [5.31,5.17,-5.18,.123],[4.95,5.12,-4.75,.098],[4.68,5.26,-4.52,.077],
    [4.32,5.25,-4.21,.041],[4.14,5.09,-3.72,.026]],214,.17);
  const pendant=spur(eastern,.414,.182,[
    [7.95,5.58,-4.21,.153],[7.81,5.64,-3.65,.105],[7.27,5.42,-3.21,.083],
    [6.85,5.26,-2.61,.043],[6.79,4.96,-2.31,.025]],215,.16);
  const veil=spur(pendant,.531,.079,[
    [7.51,5.28,-2.81,.046],[7.48,5.32,-2.21,.033],[7.64,5.07,-1.92,.024]],216,.08);
  const fork=spur(eastern,.692,.121,[
    [8.14,6.91,-4.61,.108],[7.92,7.36,-4.98,.076],[7.76,8.14,-4.96,.053],
    [7.46,8.53,-5.1,.032],[7.13,8.9,-5.41,.016]],217,.24,cambium);
  const claw=spur(back,.53,.112,[
    [5.87,4.69,-7.42,.103],[5.79,5.41,-7.81,.063],[5.59,5.73,-8.19,.051],
    [5.55,5.74,-8.91,.039],[5.19,5.93,-9.41,.021]],218,.18);
  const snapped=spur(eastern,.65,.128,[
    [8.92,6.54,-4.11,.092],[9.24,6.97,-3.68,.083],[9.64,6.96,-3.26,.051]],219,.331);
  const fracture=spur(trunk,.758,.196,[
    [6.74,5.8,-6.1,.182],[6.93,6.04,-6.63,.133],[6.86,6.47,-6.91,.102]],220,.43);
  const branch=spur(reach,.742,.087,[
    [3.52,6.38,-5.5,.075],[3.23,6.56,-5.15,.048],[2.91,6.53,-4.97,.024]],221,.11);

  // A whip tapers to a point; wind flexes the small leaves individually.
  // Some stricken tips carry only bare stalks and last year's leaves.
  const sprout=randomStream(239);
  const greens=[0x1a728349,0x1a8b9642,0x1a536b31,0x1a9c963a,0x1a92994a];
  const washed=[0x1a94783c,0x1a796032,0x1a694a24];
  function whip(anchor,vector,thickness,sag,n,alive){
    const r=sprout;
    const phase=tau*r(),sway=hypot(...vector)*(.041+.097*r());
    const axis=unit(vector),u=unit(cross(axis,abs(axis[1])<.9?up:front)),v=cross(axis,u);
    let last;
    for(let i=0;i<=n;i++){
      const t=i/n,a=phase+3.9*t;
      const p=add(add(anchor,vector,t),rotate(u,v,a),sway*sin(PI*t));
      p[1]-=sag*t*t;
      const radius=thickness*(1.03-.91*t);
      const points=[0,1,2].map(j=>add(p,rotate(u,v,j*tau/3),radius));
      if(i)for(let j=0;j<3;j++){
        const k=(j+1)%3;
        quad(last[j],last[k],points[k],points[j],stem);
      }
      last=points;
      if(i&&alive>0){
        const angle=phase+i*2.39;
        const L=(.105+.182*r())*alive*(1.11-.32*t),width=(.22+.24*r())*L;
        const high=L*(.34+.36*r()),bend=high+L*(.37+.66*r());
        blade(g,p,angle,width,high,L*.84,bend,pick(r,r()<.081?washed:greens),true,L*(r()-.47)*.67);
        if(i%3===0)blade(g,p,angle+2.6,width*.76,high*.73,L*.68,bend*.61,pick(r,greens),true);
      }
    }
  }
  function shoots(host,t,dir,span,green){
    const r=sprout,base=host.frame(t).point;
    let last=base;
    for(let j=0;j<5;j++){
      const hand=j%2?1:-1,t=(j+1)/5;
      const point=add(base,dir,t);
      point[0]+=(r()-.5)*.212*span;
      point[2]+=(r()-.5)*.276*span;
      point[1]+=sin(PI*t)*.159*span;
      g.rod(last,point,(.025-.018*t)*span,wood,4);
      last=point;
      if(j===0)continue;
      const x=span*((.14+.24*r())*hand+dir[0]*.37);
      const z=span*((r()-.45)*.64+dir[2]*.27);
      const y=green?span*(r()*.24-.14):span*(r()*.57+.11);
      whip(point,[x,y,z],.011*span,green?span*(.21+.53*r()):.126,green?7:4,green);
    }
  }
  shoots(skyline,.54,[-.021,.76,.14],.72,0);
  shoots(skyline,.83,[-.68,.49,-.14],.79,0);
  shoots(skyline,.23,[.09,.92,.35],.8,0);
  shoots(top,.71,[-.45,.67,.06],.87,0);
  shoots(hooked,.61,[.45,.4,.29],.64,0);
  shoots(fork,.64,[-.46,.62,-.51],.82,0);
  shoots(snapped,.72,[.34,.73,.11],.75,0);
  shoots(claw,.56,[.59,.52,.33],.93,0);
  shoots(reach,.77,[-.12,.93,-.33],.56,0);
  shoots(branch,.71,[-.495,.07,.29],.87,1.12);
  shoots(reach,.89,[.13,.052,-.68],.79,.94);
  shoots(reach,.957,[.21,-.218,-.044],.62,.76);
  shoots(elbow,.51,[-.32,-.226,.72],.68,1.12);
  shoots(elbow,.794,[-.554,-.288,-.106],.91,1.23);
  shoots(pendant,.435,[-.56,-.1,.42],.85,1.28);
  shoots(pendant,.723,[-.816,-.034,-.22],.83,1.08);
  shoots(pendant,.932,[-.284,-.28,.627],1.22,1.11);
  shoots(veil,.69,[.61,-.3,.16],.86,1.15);
  shoots(back,.884,[-.565,-.084,-.057],.76,.97);
  shoots(claw,.931,[-.304,-.279,-.366],.86,1.18);

  // Old fibres and the occasional surviving creeper drape below crooked
  // limbs. Varying their fall leaves the garden of fungi visible underneath.
  function hanging(host,t,L,number,dry){
    const r=sprout;
    for(let j=0;j<number;j++){
      const base=host.frame(t+.058*min(1,r()-.48)).point;
      const d=(j?.26+.68*r():1)*L;
      const direction=r()*tau,w=.13+.22*r();
      const sway=rotate(front,west,direction);
      const tip=add(base,sway,(.18*r()-.09)*L);
      tip[1]-=d;
      const midPoint=add(mid(base,tip,.45),front,.034*r());
      g.rod(base,midPoint,.005,stem,3);
      g.rod(midPoint,tip,.003,stem,3);
      const tile=dry?9:j%3===2?11:8;
      if(j%3!==0||dry){
        const half=rotate(west,front,direction*.3);
        const point=(p,hand)=>add(p,half,w*hand*.5);
        g.card(point(tip,-1),point(tip,1),point(base,1),point(base,-1),
          32+tile,dry?0xb7aa75:0xb8c076);
      }
    }
  }
  hanging(elbow,.84,.96,5,false);
  hanging(pendant,.91,1.64,8,false);
  hanging(reach,.651,.68,4,true);
  hanging(reach,.836,1.23,5,false);
  hanging(eastern,.359,1.01,4,true);
  hanging(back,.751,.71,3,true);
}
