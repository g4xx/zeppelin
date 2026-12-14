// Motor pool. Coordinates within each shell run from the boot (-Z) to the nose (+Z).
function traffic(g) {
  const {sin, cos, abs, PI, exp, max, min} = Math;
  const tau = PI * 2;
  const mix = (a,b,t) => a+(b-a)*t;
  const lerp = (a,b,t) => a.map((v,i)=>mix(v,b[i],t));
  const unit = a => a.map(v=>v/Math.hypot(...a));
  const limit = v => max(0,min(1,v));
  const rust=0x3824830, steel=0x3979184, alloy=0x358544d, iron=0x3302d2b;
  const black=0x91f1e1a, rubber=0x9393631, glass=0x6253538, vinyl=0x465594b;
  const chrome=0x3c5b9a2, oxide=0x3452b20, lining=0x4484038;
  const bell=(a,b)=>exp(-(a*a+b*b));
  const red=0x6a22a19, amber=0x6bf6825, lens=0x678847b;
  const fleet = [
    // X, Z, yaw, shell, enamel, damage concentrated on left (-1) or right
    [4.2,-1.85,.29,'wagon',0x657e7c,-1],
    [4.65,-10.7,2.74,'van',0xc8c0ab,1],
    [-4.6,-20.3,-.24,'hatch',0x993b2b,1],
    [4.3,-23.1,-.60,'rollover',0x825d41,-1],
    [-5.4,-30.7,1.14,'saloon',0x839398,-1],
    [4.8,-39,3.54,'hatch',0xa87d45,1],
    [-4.65,-48,.11,'pickup',0x556a60,1],
    [4.5,-55.6,1.54,'saloon',0x4a586d,-1],
    [-5.15,-65,-.45,'van',0x8c4c3e,1],
    [-4.65,-76.3,2.52,'wagon',0x49564f,-1],
    [4.65,-78,.33,'hatch',0xb0a994,-1]
  ];
  fleet.forEach(([X,Z,yaw,type,color,impact],id)=>{
    // Isolate damage and plant placement from the avenue's random stream.
    let seed=381+id*563;
    const random=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
    const hero=id===0, van=type==='van', flip=type==='rollover';
    const truck=flip||type==='pickup', hatch=type==='hatch', sedan=type==='saloon';
    const tall=van||truck, paint=0x7000000+color;
    const near=hero||id===1;

    // Axle stations, front and rear overhangs, half track and loaded
    // wheel radius in metres. Only the overhangs deform with an impact.
    const [wheelbase,nose,tail,track,radius,sx,sy] = van ?
      [3.26,.953,1.187,.85,.348,1.091,1.086] : truck ?
      [3.18,.974,1.285,.84,.368,1.066,1.119] : hatch ?
      [2.523,.848,.662,.724,.299,.934,1.017] : sedan ?
      [2.792,.988,1.041,.779,.321,1.001,.985] :
      [2.711,.965,1.099,.768,.318,.992,1.008];
    const axle=1.44,sz=wheelbase/(2*axle);
    const station=z=>z*sz+max(0,z-axle)*(nose/.84-sz)-max(0,-z-axle)*(tail/.84-sz);
    const roll=flip?PI+.085:0, anchor=flip?1.736:0;
    const frontHit=[.34,.235,.52,.28,.21,.122,.43,.439,.36,.19,.54][id];
    const rearHit=[.104,.356,.16,.17,.24,.41,.19,.075,.29,.45,.22][id];
    const crush=[.22,.313,.32,.172,.34,.184,.198,.283,.452,.362,.28][id];
    const ramp=v=>limit(v)**2*(3-2*limit(v));
    // A continuous loft from the tailgate to the radiator. Every skin,
    // shut line and fastener follows the same crown, belt and corner radii.
    function shape([x,y,z]){
      const shoulder=ramp((y-.24)/.62),side=limit(abs(x)/.91);
      const front=limit((z-.62)/1.57),rear=limit((-z-.68)/1.54);
      const end=front+rear,cap=ramp((abs(z)-1.48)/.764);
      const coaming=ramp((y-.34)/.48)*ramp((1.66-y)/.74);
      const drop=front*(.047+(hatch?.158:sedan?.151:tall?.048:.126)*front);
      const rise=rear*(hatch?.091:truck?.016:sedan?.045:.036);
      const corner=(z>0?1:-1)*cap;
      const sweep=tall?.81:hatch?1.27:1;
      const inset=(.026*end+.048*cap+.073*cap*side**10)*sweep;
      return [x*(1-inset+.009*shoulder*(1-end)),
        y+coaming*(rise-drop-.019*side**4)-.016*end*ramp(y/.24),
        z-corner*(.104*side**2+.081*side**6)*sweep
         +corner*(.034*shoulder-.071*ramp((.36-y)/.23))];
    }
    function orient([x,y,z]) {
      const u=x*cos(roll)-y*sin(roll);
      return [u*cos(yaw)+z*sin(yaw),x*sin(roll)+y*cos(roll),z*cos(yaw)-u*sin(yaw)];
    }
    function world([x,y,z]) {
      const [u,v,w]=orient([x*sx,y*sy,station(z)]);
      return [X+u,anchor+v,Z+w];
    }
    // One continuous displacement field keeps trim, window seals and the
    // folded sheet metal together. Heavier damage at the point of impact.
    function dent(a) {
      const [x,y,z]=shape(a);
      const strike=limit(.60+.5*x*impact);
      const front=limit((z-.98)/1.23)*frontHit;
      const back=limit((-z-1.08)/1.15)*rearHit;
      const bend=(front+back)*strike;
      const buckle=limit((y-.21)*2.1)*(.35+.65*strike);
      // A sharp oblique compression fold, then a wider dent set back
      // along the fender. The wheel centres stay near their rest height.
      const diagonal=x*impact+.32*y-.66+.29*(2.18-abs(z))+.14*cos(id);
      const rib=exp(-abs(diagonal)*11);
      const crushLine=bell((diagonal-.19)*5,(y-.75)*2);
      const roof=limit((y-.85)/.61);
      const cave=crush*roof*bell((x*impact-.36)*1.1,(z+.12+sin(id*4)*.64)*1.35);
      const side=bell((z-.31*cos(id))*1.76,(y-.61)*3.3)*strike;
      const bowing=limit((y-.35)*2)*bell((abs(z)-1.68)*6,(y-.78)*3.2);
      const deck=bend*(.14*crushLine-.16*abs(diagonal)+.31*bowing);
      return [x+impact*(bend*(.18*bowing+.053*rib-.08)-side*(hero?.04:.15)-cave*.32),
        y + limit(y*2.5)*bend*(buckle*(.21*rib-.22*crushLine+.19*bowing)-.14)-cave
          -.025*strike*limit(y*3)+roof*.012*sin(5*z+2*x),
        z+(back-front)*(.17+.83*strike)-Math.sign(z)*deck*buckle+cave*.12];
    }
    const p = a => world(dent(a));
    const tri = (a,b,c,k)=>g.tri(p(a),p(b),p(c),k);
    const quad = (a,b,c,d,k)=>{tri(a,b,c,k);tri(a,c,d,k)};
    const tube = (a,b,r,k,n=4)=>g.rod(p(a),p(b),r,k,n);
    function line(n,point,r,k,slices=4){
      let last=point(0);
      for(let j=1;j<=n;j++){
        const next=point(j/n);
        tube(last,next,r,k,slices);
        last=next;
      }
    }
    function panel(n,m,pt,k) {
      let last;
      for(let j=0;j<=m;j++){
        const row=[];
        for(let i=0;i<=n;i++){
          row.push(pt(i/n,j/m));
          if(i&&j) quad(last[i-1],last[i],row[i],row[i-1],k);
        }
        last=row;
      }
    }
    function solid(x,y,z,w,h,d,k,transform=a=>a) {
      let v=[];
      for(let i=0;i<8;i++) v.push(transform([x+(i&1?w:-w)*.5,y+(i&2?h:-h)*.5,z+(i&4?d:-d)*.5]));
      for(let [a,b,c,e] of [[0,1,3,2],[4,5,7,6],[0,2,6,4],[1,3,7,5],[0,1,5,4],[2,3,7,6]])quad(v[a],v[b],v[c],v[e],k);
    }
    // A chain of short boxes approximates the rotated footprint.
    for(let i=-4;i<=4;i++){
      const [x,,z]=world([0,flip?.75:0,i*.493]);
      const w=(abs(i)===4?1.57:1.795)*sx,d=.52*(abs(i)>2?max(nose,tail)/.84:sz);
      g.block(x,z,w*abs(cos(yaw))+d*abs(sin(yaw)),w*abs(sin(yaw))+d*abs(cos(yaw)));
    }
    const sides=[-1,1];

    solid(0,.228,0,1.31,.14,4.04,iron);
    solid(0,.342,0,1.72,.1,1.92,rubber);
    for(const s of sides) {
      solid(s*.52,.158,0,.115,.14,4.23,rust);
      solid(s*.69,.394,0,.046,.33,4.17,iron);
    }
    for(const end of sides) tube([-.81,.29,end*axle],[.81,.29,end*axle],.064,rust,7);

    // Flat tyres, rounded sidewalls, stamped rims and exposed brake rotors.
    function wheel(s,end) {
      const stripped=(s===impact && end===(frontHit>rearHit?1:-1) && !hero);
      const broken=hero && s===-1 && end===1;
      const turn=broken?.22:(end>0?.19*sin(id+2):.026);
      const tilt=broken?-.36:stripped?-.32:.024;
      const slices=hero?36:near?26:19;
      const center=dent([s*track/sx,.278,end*axle]);
      const rigid=([x,y,z])=>{
        const [u,v,w]=orient([x+center[0]*sx,y,z+station(center[2])]);
        return [X+u,anchor+v,Z+w];
      };
      const tri=(a,b,c,k)=>g.tri(rigid(a),rigid(b),rigid(c),k);
      const quad=(a,b,c,d,k)=>g.quad(rigid(a),rigid(b),rigid(c),rigid(d),k);
      const tube=(a,b,r,k,n=4)=>g.rod(rigid(a),rigid(b),r,k,n);
      const sag=broken?.061:stripped?.083:.022+.018*(.5+.5*sin(id*77+s*12+end*4));
      const axleY=radius-sag;
      function at(u,y,z) {
        const a=u*cos(tilt)+y*sin(tilt), b=y*cos(tilt)-u*sin(tilt);
        const scale=radius/.345;
        return [s*((broken?.052:0)+scale*(a*cos(turn)+z*sin(turn))),
          max(-.008,axleY+b*scale),scale*(z*cos(turn)-a*sin(turn))];
      }
      const ring=(i,u,r)=>at(u,cos(tau*i/slices)*r,sin(tau*i/slices)*r);
      function lathe(profile) {
        for(let j=1;j<profile.length;j++){
          const [a,b]=profile[j-1], [c,d,k]=profile[j];
          for(let i=0;i<slices;i++){
            const l=ring(i,a,b), m=ring(i+1,a,b), n=ring(i,c,d);
            if(!d)tri(l,m,n,k);
            else quad(l,m,ring(i+1,c,d),n,k);
          }
        }
      }
      if(!stripped){
        // Rubber shoulders taper into a recessed rolled rim. A warped steel
        // disc sits behind the perforated wheel, visible through the slots.
        lathe([[-.091,.204],[-.11,.255,black],[-.104,.306,rubber],[-.08,.336,black],
          [-.068,.344,black],[.071,.344,black],[.093,.335,black],[.106,.311,rubber],
          [.111,.263,rubber],[.105,.223,black],[.11,.21,rubber],[.115,.205,alloy],
          [.114,.198,steel],[.095,.19,alloy],[.027,.179,oxide],[.022,0,iron]]);
        if(near||flip){
          lathe([[.106,.301],[.113,.296,black],[.111,.29,rubber]]);
          lathe([[.106,.246],[.115,.24,black],[.11,.237,rubber]]);
          lathe([[.033,.143],[.051,.142,rust],[.052,.107,alloy],[.049,.101,oxide]]);
          for(let i=0;i<slices;i++){
            // Shallow, staggered ribs meet four longitudinal grooves.
            for(const a of sides){
              for(const offset of [0,.046]){
                const o=i+.26*a+offset*6;
                quad(ring(o,a*offset,.345),ring(o+.6,a*offset,.345),
                  ring(o+.75,a*(.033+offset),.345),ring(o+.18,a*(.033+offset),.345),rubber);
              }
            }
          }
        }
        const spokes=van||truck?12:hatch?8:sedan?7:5;
        const cast=van||truck||id===5;
        const polar=(i,t,r,x)=>at(x,cos((i+t)*tau/spokes)*r,sin((i+t)*tau/spokes)*r);
        if(cast){
          // Pressed steel with an oval vent in each sector. The return
          // at the vent reveals the thinner stamped wall of the wheel.
          for(let i=0;i<spokes;i++){
            const lower=(t,d,x)=>polar(i,t,.127+d,x);
            const N=near?12:8;
            for(let j=0;j<N;j++){
              const edge=(k,inner,x)=>{
                const a=tau*k/N;
                return lower((inner?.292:.707)*cos(a),(inner?.024:.057)*sin(a),x);
              };
              quad(edge(j,true,.089),edge(j+1,true,.089),edge(j+1,false,.095),edge(j,false,.095),alloy);
              if(near)quad(edge(j,true,.089),edge(j+1,true,.089),edge(j+1,true,.072),edge(j,true,.072),rust);
            }
          }
        }else for(let i=0;i<spokes;i++){
          // A shallow crowning and two recessed side walls on each spoke.
          for(const d of sides){
            const a=(t,r,x)=>polar(i,d*t+.017*r,r,x);
            quad(a(0,.056,.112),a(.227,.061,.092),a(.085,.197,.096),a(0,.192,.112),alloy);
            quad(a(.202,.068,.094),a(.178,.068,.045),a(.069,.193,.041),a(.085,.197,.096),iron);
            if(near){
              const lip=(k,r,x)=>a(k,r,x);
              quad(lip(.156,.091,.099),lip(.128,.102,.101),lip(.067,.185,.103),lip(.083,.194,.099),steel);
            }
          }
        }
        if(near){
          tube(ring(7,.083,.176),ring(7,.133,.176),.005,black,5);
          for(let i=0;i<5;i++){
            const j=i*slices/5;
            tube(ring(j,.11,.047),ring(j,.125,.047),.012,iron,6);
            tube(ring(j,.125,.047),ring(j,.128,.047),.009,rust,6);
          }
        }
      } else {
        lathe([[0,.06],[.01,.176,iron],[.05,.176,rust],[.05,0,alloy]]);
        for(let i=0;i<5;i++) tube(ring(i*3,.06,.054),ring(i*3,.154,.054),.013,steel);
        tube([-s*.19,.2,-.14],at(.01,0,0),.037,rust);
      }
      lathe([[.053,.082],[.109,.068,alloy],[.115,.054,alloy],[.111,.026,oxide],[.112,0,steel]]);
    }
    for(const s of sides)for(const e of sides)wheel(s,e);

    // Doors hinge as complete assemblies, including the window surrounds.
    const hinge=1.006, join=truck||van?-.34:-.102;
    const open=hero?-.835:id===4?.82:id===8?.77:id===9?-.63:0;
    const belt=.898, top=van?2.013:truck?1.546:hatch?1.378:sedan?1.336:1.381;
    const bow=van?.552:truck?.382:hatch?.162:sedan?.151:.194;
    const aft=van?-2.084:truck?-.45:sedan?-.718:hatch?-1.498:-1.748;
    const base=van?-2.17:truck?-.53:sedan?-1.683:hatch?-2.128:-2.034;
    const roofWidth=van?.787:truck?.725:hatch?.632:sedan?.637:.664;
    function door(a) {
      const [x,y,z]=a;
      const arm=x-Math.sign(open)*.868, reach=hinge-z;
      return [Math.sign(open)*.868+arm*cos(open)+reach*sin(open),
        y-.102*reach*abs(open),hinge-reach*cos(open)+arm*sin(open)];
    }
    const identity=a=>a;
    const width=(z,y)=>{
      // Rolled rocker, lower swage, shallow hollow through the door
      // and the return to the window. An arch rises out of each quarter.
      const high=ramp((y-.776)/.131),low=ramp((y-.186)/.17);
      const rib=bell((y-.745)*32,0)-.58*bell((y-.691)*19,0);
      const haunch=bell((abs(z)-1.44)*2.1,(y-.612)*3.1);
      const sill=bell((y-.351)*25,0);
      return .842+.048*low+.021*haunch+.011*rib+.015*sill
        +.019*bell((y-.759)*6,0)-.062*high-.024*ramp((abs(z)-1.84)/.46);
    };
    const sidePoint=(s,y,z,d=0)=>[s*(width(z,y)+d),y,z];
    const roofEnd=z=>limit((z-aft)/(bow-aft));
    const gutter=z=>{
      const v=roofEnd(z);
      return [roofWidth+.037*sin(v*PI)-.042*v**4,
        top+.039*sin(v*PI)-(van?.012:sedan?.077:.047)*(v*2-1)**2];
    };
    const cabin=(s,t,z,d=0)=>{
      const [w,h]=gutter(z),edge=sin(t*PI);
      return [s*(mix(width(z,belt),w,t)+.042*edge+d),
        mix(belt,h,t)+.009*edge,z];
    };
    // Each surviving pane is an annulus around one off-centre impact.
    // Neighbouring cracks share a propagating edge, leaving broad glazed
    // corners, long runs of bare rubber and tiny slivers still in the frame.
    let paneNo=0;
    function fracture(pt,extent,detail) {
      const index=paneNo++,cuts=detail?22:9;
      const rng=randomStream(17203+id*538+index*1053);
      const cx=.28+rng()*.46,cy=.35+rng()*.34;
      const missing=extent<.2 && (hero||rng()<.66);
      const left=.32+.29*rng(),right=.16+.55*rng(),slope=rng()*.71;
      const retained=extent>.29&&index%3!==0;
      const point=(e,t,d)=>{
        const u=e===0?t:e===1?1:e===2?1-t:0;
        const v=e===0?0:e===1?t:e===2?1:1-t;
        return pt(mix(u,cx,d),mix(v,cy,d));
      };
      const count=cuts*4;
      const edge=[];
      for(let j=0;j<count;j++){
        const e=Math.floor(j/cuts),t=j%cuts;
        const v=(t+(t?.82*(rng()-.5):0))/cuts;
        const q=(e+v)*PI*.5;
        const attack=1-.41*abs(sin(q+left*4))-.27*cos(q*3+right*3);
        const corner=abs(v*2-1)**3;
        const spread=missing?.033:retained?1.52:1;
        const d=extent*spread*(.1+.71*corner+1.23*max(0,attack-.28));
        const disturbance=.22*(.5-rng())+.075*sin(9*q+slope);
        const depth=missing?.008+.037*rng()**4:min(.936,max(.018,d+disturbance));
        edge.push([e,v,depth]);
      }
      for(let i=0;i<count;i++) {
        const [e,u,depth]=edge[i], [f,v,next]=edge[(i+1)%count];
        const a=t=>point(e,u,t*depth),b=t=>point(f,v,t*next);
        const levels=detail&&max(depth,next)>.39?3:1;
        for(let l=0;l<levels;l++) {
          const s=l/levels,t=(l+1)/levels;
          quad(a(s),b(s),b(t),a(t),glass);
        }
        if(max(depth,next)>.074){
          tube(a(1),b(1),detail?.0026:.0018,0x8759794,3);
          if(detail&&rng()<.33)line(levels,a,.00125,0x8899f9e,3);
        }
      }
    }
    for(const s of sides) {
      const swing=open*s>0?door:identity;
      if(swing===door){
        for(let i=0;i<3;i++){
          const [x,,z]=p(door([s*.9,.52,mix(join,hinge,i*.35)]));
          g.block(x,z,.43,.43);
        }
      }
      // Form the flared wheel lip, inner return and creased steel from
      // common rings. The damaged corner is puckered around the tyre.
      for(const end of sides){
        const N=near?20:12;
        const arc=[[.992,.19],[1.028,.24]];
        for(let i=0;i<=N;i++)arc.push([axle-.406*cos(PI*i/N),.32+.41*sin(PI*i/N)]);
        arc.push([1.86,.235],[1.897,.195],[1.93,.185],[2.015,.185],[2.096,.185],[2.15,.185],[2.185,.185]);
        let last;
        const hit=(end>0?frontHit:rearHit)*(s===impact?1:.19);
        for(const [v,low] of arc) {
          const z=v*end,round=limit((v-1.83)/.355);
          const outward=(y,h)=>sidePoint(s,y,z,h+hit*bell((v-1.825)*9,(y-.665)*7)*.135
              -hit*.183*bell((v-2.017)*15,(y-.577)*9)-.014*round);
          const top=belt;
          const flare=(1-round)*(.019+.023*sin((low-.17)*5));
          const row=[outward(low,flare*.65),outward(low+.013,flare),
            outward(low+.038,flare*.91),outward(low+.065,.011),
            outward(mix(low,top,.57),.005),outward(mix(low,top,.78),.002),
            outward(mix(low,top,.907),0),outward(top,0)];
          if(last){
            for(let j=1;j<row.length;j++){
              const shade=j===1?((v+end*4.9)%1>.56?oxide:rust):paint;
              quad(last[j-1],row[j-1],row[j],last[j],shade);
            }
            const inner=a=>[s*.636,a[1]+.005,a[2]];
            quad(last[0],row[0],inner(row[0]),inner(last[0]),iron);
            const returnLip=a=>[a[0]-s*.021,a[1]-.01,a[2]];
            quad(last[0],row[0],returnLip(row[0]),returnLip(last[0]),oxide);
            const ridge=a=>[a[0]-s*.047,a[1]-.042,a[2]];
            quad(last[7],row[7],ridge(row[7]),ridge(last[7]),iron);
          }
          last=row;
        }
      }
      solid(s*.78,.209,0,.162,.113,2.034,alloy);
      // The lower pressing returns into a rolled weather strip.
      for(const [a,b,x,y,k] of [[.155,.182,-.056,.002,black],[.182,.232,.002,.025,paint],[.232,.244,.025,-.03,alloy]]){
        panel(near?12:5,1,(u,v)=>sidePoint(s,mix(a,b,v),mix(-.998,.996,u),mix(x,y,v)),k);
      }
      for(const front of [true,false]){
        const transform=front?swing:identity;
        const lo=front?join:-.997,hi=front?hinge:join;
        const skin=(z,y,d=0)=>{
          const u=(z-lo)/(hi-lo),v=(y-.243)/.655;
          const fold=bell((u-.41)*2.6,(v-.54)*3.2);
          const score=exp(-abs(v-.445-.27*(u-.5))*38);
          const crease=(s===impact?.093:.028)*fold*(.52*score-1);
          const crown=.023*sin(PI*u)*sin(PI*v);
          return transform(sidePoint(s,y,z,d+crease+crown));
        };
        const ys=near?[.243,.283,.308,.351,.386,.426,.46,.507,.545,.59,.614,.66,.695,.726,.745,.766,.815,.851,.878,belt]:
          [.243,.308,.351,.426,.46,.57,.695,.745,.815,.862,belt];
        for(let i=1;i<ys.length;i++){
          const y0=ys[i-1],y1=ys[i];
          panel(near?13:5,1,(t,h)=>skin(mix(lo,hi,t),mix(y0,y1,h)),paint);
        }
        for(const z of [lo,hi]){
          for(let i=1;i<ys.length;i++){
            const a=ys[i-1],b=ys[i];
            quad(skin(z,a),skin(z,b),skin(z,b,-.095),skin(z,a,-.095),iron);
            tube(skin(z,a,.007),skin(z,b,.007),.008,black,3);
          }
        }
        // A pressed recess with a clipped-on rubbing strip.
        const badged=van||truck||id%3===0;
        const moulding=(t,v,d)=>skin(mix(lo+.01,hi-.01,t),v+.012*(1-t),d);
        if(badged){
          for(const [a,b,x,y,k] of [[.418,.43,.005,.021,iron],[.43,.471,.021,.023,rubber],
            [.471,.482,.023,.017,alloy],[.482,.487,.017,.007,black]]){
            panel(near?12:5,1,(u,v)=>moulding(u,mix(a,b,v),mix(x,y,v)),k);
          }
        }
        line(near?9:5,t=>skin(mix(lo,hi,t),belt,.005),.012,black);
        // The folded lower hem flakes away in overlapping islands.
        for(let i=0;i<11;i++){
          const start=mix(lo+.01,hi-.106,random()),rise=.02+.105*random()**3;
          const chip=t=>skin(start+t*.096,.256+rise*sin(PI*t)*(.44+.56*random()),.007);
          let l=chip(0);
          for(let j=1;j<=6;j++){
            const t=j/6,r=chip(t);
            const base=k=>skin(start+.096*k,.25,.006);
            quad(base(t-1/6),l,r,base(t),j===3?iron:rust);
            l=r;
          }
        }
        // Thin stamped body line below the sill of each window.
        panel(8,1,(u,v)=>skin(mix(lo,hi,u),.795+.009*v,.006),paint);
        if(front||!truck){
          const z=lo+.184;
          const grip=(a,b)=>skin(z+.096*cos(a*tau)*b,.723+.034*sin(a*tau)*b,.007);
          for(let j=0;j<12;j++)tri(grip(j/12,1),grip((j+1)/12,1),grip(0,0),iron);
          const handle=(t,v)=>skin(z-.089+.178*t,.718+.026*v,
            .018+.031*limit(sin(PI*t)*2.87)+.008*sin(v*PI));
          panel(8,2,handle,tall?rubber:paint);
          line(6,t=>handle(t,.52),.006,alloy);
          tube(skin(z-.078,.735,.02),skin(z-.078,.735,.047),.013,steel,6);
        }
        if(transform===door){
          solid(s*.809,.567,(lo+hi)*.5,.1,.605,hi-lo-.037,vinyl,door);
          solid(s*.726,.546,(lo+hi)*.5,.088,.08,.56,iron,door);
          tube(door([s*.715,.55,.42]),door([s*.755,.73,.68]),.034,alloy);
          quad(skin(lo,belt),skin(hi,belt),skin(hi,belt,-.131),skin(lo,belt,-.131),black);
        }
      }
      // Die-pressed window frames. The glazing follows an inset path with
      // variable corner radii. Build the metal return, rubber and glass from
      // that path so they stay together across the bent door and pillars.
      function windowBand(z0,z1,t0,t1,transform,extent,kind) {
        const front=kind===0,quarter=kind===2;
        const length=(z1-z0+t1-t0)*.5;
        const l=(quarter?.119:front?.048:.054)/length;
        const r=(front?.038:.046)/length;
        const pane=(u,v,d=0)=>transform(cabin(s,v,mix(mix(z0,t0,v),mix(z1,t1,v),u),d));
        function rim(u,v,level=1,d=-.006) {
          const ceiling=van?.647:.91;
          const x=mix(l*level,1-r*level,u);
          const y=mix((.043+.031*quarter*(1-u))*level,1-(1-ceiling)*level,v);
          const radius=(quarter||sedan&&!front?.163:.096)*(front?1-.36*u:1-.51*u);
          const i=limit(1-min(u,1-u)*length/radius);
          const j=limit(1-min(v,1-v)*(top-belt)/radius);
          const arc=.33*(i*j)**1.72*level;
          return pane(x+Math.sign(.5-u)*arc*radius/length,
             y+Math.sign(.5-v)*arc*radius/(top-belt),d);
        }
        const glassPoint=(u,v)=>rim(u,v);
        const bands=near?[[0,.001],[.58,.008],[.68,.005],[.75,-.006],[.904,-.004],[1,-.006]]:
                    [[0,.001],[.68,.006],[1,-.006]];
        for(let edge=0;edge<4;edge++){
          const [a,b]=edge===0?[0,-1]:edge===1?[1,-1]:edge===2?[-1,0]:[-1,1];
          const div=near?9:5;
          for(let j=1;j<bands.length;j++){
            const [k,h]=bands[j-1],[m,n]=bands[j];
            const frame=(u,t)=>{
              const q=.5-.5*cos(u*PI);
              return rim(a<0?q:a,b<0?q:b,mix(k,m,t),mix(h,n,t));
            };
            const blackPillar=edge<2&&!(quarter&&edge===0)&&!(front&&edge===1)&&!(sedan&&!front&&edge===0);
            const tint=m>.69?(m>.88?black:rubber):blackPillar?iron:paint;
            panel(div,1,frame,tint);
          }
          if(near){
            const edgeAt=t=>a<0?pane(t,b):pane(a,t);
            line(7,edgeAt,.005,edge===2?steel:rubber,3);
          }
        }
        fracture(glassPoint,extent,hero);
      }
      windowBand(join,hinge,join-.061,bow,swing,.175,0);
      // The mirror stalk emerges from the triangular sail at the base
      // of the A pillar. Form its casing from shrinking elliptical rings.
      const sail=(t,d)=>swing(cabin(s,t,mix(hinge,bow,t),d));
      tri(sail(.024,.01),sail(van?.217:.296,.012),
          swing(cabin(s,.019,hinge-.248,.01)),iron);
      const root=swing([s*.882,.951,.857]);
      const stalk=swing([s*.987,.97,.798]);
      tube(root,stalk,.036,iron,6);
      if(!hero||s<0) {
        const node=(t,r,d)=>swing([s*(1.042+.106*r*cos(t*tau)),
          .984+(.062+Number(van)*.055)*r*sin(t*tau),.804+d-.022*r*cos(t*tau)]);
        const sections=[[0,.073],[.69,.052],[.93,.018],[1,-.022],[.938,-.042],[.799,-.036],[0,-.041]];
        for(let i=1;i<sections.length;i++){
          const [a,b]=sections[i-1],[c,d]=sections[i];
          panel(12,1,(u,v)=>node(u,mix(a,c,v),mix(b,d,v)),i<=3?paint:i===6?glass:black);
        }
      }
      // The B pillar remains attached to the sill when the door opens.
      panel(2,near?7:4,(u,t)=>cabin(s,t,join-.061*t-.078+.123*u,-.039),iron);
      line(6,t=>cabin(s,t,join-.061*t,-.067),.046,black,5);
      if(!truck&&!van){
        const seam=sedan?base:-1.174;
        const topSeam=sedan?aft:-1.218;
        windowBand(seam,join,topSeam,join-.061,identity,.356,1);
        if(!sedan)windowBand(base,seam,aft,topSeam,identity,.38,2);
      }
      const pillar=(t,d)=>cabin(s,t,mix(base,aft,t),d);
      line(near?10:5,t=>pillar(t,-.024),.036,paint,6);
      if(swing===door){
        // Load-bearing A pillar with a doubled return at the door seal.
        panel(3,9,(u,t)=>cabin(s,t,mix(hinge,bow,t)-.058*u,-.054*u),iron);
      }
      if(van){
        const cargo=(u,v,d=0)=>{
          const a=cabin(s,v,mix(mix(base,aft,v),join,u));
          a[0]+=s*d;
          return a;
        };
        panel(11,7,cargo,paint);
        panel(10,1,(u,v)=>cargo(u,.24+.084*v,.01),0x7823928);
        for(const u of [.035,.55,.92])tube(cargo(u,.05,.01),cargo(u,.95,.01),.014,alloy);
        tube(cargo(.08,.84,.008),cargo(.91,.84,.008),.018,alloy);
        tube(cargo(.04,.04,.027),cargo(.96,.04,.027),.024,iron);
      }
      if(truck) {
        panel(9,1,(u,v)=>[s*mix(.846,.728,v),belt,mix(-2.18,base,u)],paint);
        panel(8,3,(u,v)=>[s*.728,mix(.37,belt,v),mix(-2.18,base,u)],rust);
        solid(s*.625,.49,-axle,.21,.425,.805,iron);
      }
    }

    // Ribbed load beds and cracked, dished roofs.
    const roof=(u,v)=>{
      const x=u*2-1,z=mix(aft,bow,v);
      const [w,h]=gutter(z);
      const round=1-x*x;
      return [x*w,h+.042*round+.023*(1-x**8),
        z+(van?.051:.105)*round*(v*2-1)];
    };
    panel(near?22:14,near?23:14,roof,paint);
    for(const s of sides){
      const u=s>0?1:0;
      line(near?16:9,t=>roof(u,t),.014,paint,5);
      line(near?16:9,t=>roof(.5+s*.447,t),.009,rubber,4);
      if(van||type==='wagon'){
        const rail=(v,h=1)=>{
          let [x,y,z]=roof(.5+s*.397,.055+.858*v);
          return [x,y+h*(.029+.049*ramp(min(v,1-v)*9.4)),z];
        };
        const N=near?18:10;
        line(N,v=>rail(v),.018,alloy,6);
        for(const a of [0,.49,.89])panel(3,1,(u,v)=>rail(a+.112*u,v),black);
      }
    }
    if(van)for(let i=-3;i<=3;i++)line(9,t=>roof(.5+.083*i,.087+t*.86),.011,paint);
    const cowl=(t,end)=>{
      const z=end>0?hinge:base;
      return [(t*2-1)*width(z,belt),belt+.048*sin(PI*t),
        z+(end>0?.113:-.064)*sin(PI*t)];
    };
    for(const end of sides){
      const pane=(u,v)=>{
        const a=lerp(cowl(u,end),roof(u,end>0?1:0),v);
        const b=sin(PI*v);
        a[0]+=(u*2-1)*.042*b;
        a[1]+=.024*b;
        a[2]+=end*(.028+.042*sin(PI*u))*b;
        return a;
      };
      if(van&&end===-1){
        // The hinges of one cargo door have sprung. Split its skin at the
        // window reveal instead of painting a dark patch over the panel.
        for(const s of sides){
          const rear=(u,v)=>{
            const a=pane(.5+s*(.5-.495*u),v);
            if(s===impact){
              a[0]+=s*.39*u;
              a[1]-=.105*u;
              a[2]-=.62*u;
            }
            return a;
          };
          const window=(u,v)=>rear(.13+.73*u,.245+.51*v);
          panel(8,3,(u,v)=>rear(u,v*.245),paint);
          panel(8,3,(u,v)=>rear(u,.755+.245*v),paint);
          for(const d of [0,.86])panel(2,5,(u,v)=>rear(d+.14*u,.245+.51*v),paint);
          for(let j=0;j<6;j++) {
            for(const d of [0,1]){
              tube(window(d,j/6),window(d,(j+1)/6),.024,rubber);
              tube(window(j/6,d),window((j+1)/6,d),.024,rubber);
            }
            tube(rear(1,j/6),rear(1,(j+1)/6),.022,iron);
          }
          for(const d of [.14,.81])tube(rear(.02,d),rear(.02,d+.077),.033,alloy);
          line(6,t=>rear(.835,.05+.127*t),.021,iron);
          // Box the folded return of each rear door, including the edge
          // exposed where the sprung latch no longer catches.
          const inner=(u,v)=>{
            const a=rear(u,v);
            a[2]+=.041;
            a[0]-=s*.024;
            return a;
          };
          for(const d of [0,1]){
            panel(10,1,(t,h)=>lerp(rear(t,d),inner(t,d),h),alloy);
            panel(10,1,(t,h)=>lerp(rear(d,t),inner(d,t),h),iron);
          }
          for(const t of [.165,.76]){
            line(4,h=>rear(.06,t+.097*h),.021,alloy,6);
            for(const h of [0,.068]){
              tube(rear(.05,t+h),rear(.126,t+h),.013,steel);
            }
          }
          fracture(window,.32,false);
        }
        solid(0,.54,-1.47,1.57,.225,1.24,vinyl);
        solid(.21,.88,-1.31,.83,.495,.77,0x4695038);
      }else{
        const sticky=(u,v)=>{
          const x=.5-abs(.5-u),y=.5-abs(.5-v);
          const round=.5*limit(1-x/.066)**2*limit(1-y/.163)**2;
          const m=van?.036:mix(.059,.046,v);
          return pane(mix(m,1-m,u)+.075*round*Math.sign(.5-u),
            mix(.084,.933,v)+.13*round*Math.sign(.5-v));
        };
        const edges=[(t)=>[0,t],(t)=>[1,t],(t)=>[t,0],(t)=>[t,1]];
        for(const [j,edge] of edges.entries()){
          const N=near?16:7;
          const f=(t,h)=>lerp(pane(...edge(t)),sticky(...edge(t)),h);
          panel(N,1,(t,h)=>f(t,.688*h),j<2?paint:j===2?black:paint);
          panel(N,1,(t,h)=>f(t,.688+.312*h),iron);
          if(near){
            line(N,t=>f(t,.73),.008,black,4);
            line(N,t=>f(t,.986),.005,rubber,3);
          }
        }
        fracture(sticky,end<0?.462:.591,near);
        line(12,t=>pane(t,0),.012,black,4);
        if(end===1){
          for(let i=0;i<2;i++){
            const left=pane(.08+i*.39,.115),right=pane(.42+i*.39,i?.18:.105);
            tube(pane(.34+i*.31,.013),lerp(left,right,.54),.012,iron);
            line(7,t=>pane(.08+i*.39+t*.34,mix(.115,i?.18:.105,t)),.013,rubber);
          }
        }
      }
      line(12,t=>pane(t,1),.017,paint,5);
    }
    if(truck){
      solid(0,.348,-1.38,1.48,.064,1.62,alloy);
      for(let j=-5;j<=5;j++)solid(j*.112,.389,-1.39,.03,.021,1.56,rust);
      solid(0,.642,base,1.61,.074+.46,.064,paint);
    }else if(!van){
      panel(16,6,(u,v)=>lerp(cowl(u,-1),[(u*2-1)*width(-2.185,belt),belt+.047*sin(u*PI),-2.185],v),paint);
    }

    // Interior remains legible through open doors and missing panes.
    for(const s of sides){
      const x=s*.412;
      const recline=([u,y,z])=>[u,y,z-(y-.47)*(s===impact?.38:.153)];
      if(near){
        // Worn upholstery with rounded foam edges, piping and a hanging belt.
        const cushion=(y,z,w,h,d,transform)=>{
          const power=v=>Math.sign(v)*abs(v)**.42;
          const corner=(u,scale,depth)=>transform([x+w*power(cos(tau*u))*scale,y+h*depth,z+d*power(sin(tau*u))*scale]);
          const rings=[[-1,.75],[-.84,.93],[-.56,1],[.48,1],[.76,.965],[.96,.81]];
          for(let i=1;i<rings.length;i++) {
            const [a,b]=rings[i-1],[c,f]=rings[i];
            panel(16,1,(u,v)=>corner(u,mix(b,f,v),mix(a,c,v)),i===1?lining:vinyl);
          }
          for(let i=0;i<16;i++){
            tri(corner(i/16,.81,.96),corner((i+1)/16,.81,.96),corner(0,0,1.04),vinyl);
            tri(corner(i/16,.75,-1),corner((i+1)/16,.75,-1),corner(0,0,-1),lining);
          }
          line(16,t=>corner(t,.966,.76),.0055,lining);
        };
        cushion(.494,.257,.286,.088,.293,identity);
        cushion(.775,-.026,.272,.267,.082,recline);
        cushion(1.115,-.022,.158,.073,.083,recline);
        for(const d of sides) {
          const pin=y=>recline([x+d*.081,y,-.022]);
          tube(pin(.974),pin(1.105),.011,steel,5);
          line(7,t=>recline([x+.119*d,.577+t*.381,.06]),.005,lining);
          line(6,t=>[x+.119*d,.579,.035+.431*t],.005,lining);
        }
        const strap=(u,v)=>[s*(.769-.49*v+.047*u),1.01-.55*v,.018+.16*sin(PI*v)];
        panel(1,11,strap,rubber);
        solid(s*.263,.506,.053,.064,.09,.04,oxide);
      }else{
        solid(x,.495,.257,.577,.156,.559,vinyl);
        solid(x,.77,-.026,.568,.571,.135,vinyl,recline);
        solid(x,1.112,-.022,.315,.16,.135,vinyl,recline);
      }
      for(const side of sides){
        tube(recline([x+side*.245,.51,.041]),recline([x+side*.245,.994,.041]),.054,rubber,5);
        tube([x+side*.26,.564,.06],[x+side*.26,.564,.485],.036,rubber);
      }
    }
    if(!truck&&!van){
      solid(0,.472,-.684,1.47,.214,.5,vinyl);
      solid(0,.724,-1.02,1.47,.539,.186,vinyl);
    }
    solid(0,.723,.843,1.612,.243,.326,vinyl);
    solid(0,.539,.185,.225,.212,.841,iron);
    solid(0,.624,1.039,1.66,.52,.094,iron);
    tube([-.43,.753,.72],[-.43,.852,.471],.043,rubber,7);
    const rim=i=>[-.43+.164*cos(i*tau/16),.852+.142*sin(i*tau/16),.471+.082*sin(i*tau/16)];
    for(let i=0;i<16;i++){
      tube(rim(i),rim(i+1),.018,black);
      if(i%4===0)tube(rim(i),[-.43,.852,.471],.014,iron);
    }
    if(hero||open){
      // The half-folded map and paper lie on the exposed cushions.
      if(hero){
        const paper=(x,z,w,d,a,layer)=>{
          const corner=(u,v)=>p([x+w*u*cos(a)+d*v*sin(a),.586+.023*abs(u)+.011*v,
              z-w*u*sin(a)+d*v*cos(a)]);
          const corners=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]];
          const uv=([u,v])=>[.5+u,.5-v];
          for(let j=0;j<4;j++){
            const a=corners[j],b=corners[(j+1)%4];
            g.tri(corner(...a),corner(...b),corner(0,0),layer*0x1000000+0xded3b5,uv(a),uv(b),[.5,.5]);
          }
        };
        paper(-.42,.26,.267,.222,.33,51);
        paper(.419,.301,.27,.25,-.19,50);
      }
      // Cracked instrument binnacle, gear selector and a few exposed leads.
      solid(-.433,.846,.735,.405,.128,.198,rubber);
      for(const x of [-.512,-.354]){
        const dial=(t,r,z)=>[x+r*cos(t*tau),.843+r*sin(t*tau),z];
        for(let i=0;i<16;i++){
          const a=i/16,b=a+1/16;
          tri(dial(a,.057,.629),dial(b,.057,.629),dial(0,0,.625),black);
          quad(dial(a,.065,.63),dial(b,.065,.63),dial(b,.057,.627),dial(a,.057,.627),alloy);
        }
        tube(dial(0,0,.623),dial(.62,.046,.621),.0025,amber);
      }
      tube([0,.639,.32],[.021,.76,.283],.012,iron);
      tube([.02,.746,.279],[.02,.78,.28],.026,alloy,8);
      solid(0,.747,.668,.296,.149,.038,black);
      for(let j=0;j<7;j++)solid(j*.038-.117,.692,.644,.023,.013,.017,alloy);
      for(let i=0;i<4;i++){
        const point=t=>[-.092+i*.054+.046*sin(t*8+i),.684-.241*t,.632-.143*sin(PI*t*.84)];
        for(let j=0;j<8;j++)tube(point(j/8),point((j+1)/8),.005,i%2?rust:rubber,3);
      }
      solid(.41,.761,.682,.477,.136,.049,rubber);
      solid(.413,.796,.648,.117,.018,.032,alloy);
      // Window fragments scatter outward from the door and windscreen.
      for(let j=0;j<98;j++){
        const z=2.27*random()-.62;
        const x=Math.sign(open)*(1.032+.774*random());
        const shard=(u,v,h)=>{
          const a=world([x+u,0,z+v]);
          a[1]=surfaceHeight(a[0],a[2])+h;
          return a;
        };
        g.tri(shard(0,0,-.013),shard(random()*.071,0,.011),shard(.04,random()*.078,-.01),j%3?glass:0x8889a97);
      }
    }
    if(flip) {
      // Rolled pickup exposes the transmission, ladder frame and exhaust.
      solid(0,.091,.93,.6,.259,.94,alloy);
      tube([0,.034,.69],[0,.092,-axle],.072,iron,9);
      for(let j=0;j<7;j++)solid(0,.11,j*.51-1.6,1.07,.087,.07,rust);
      for(const s of sides){
        tube([s*.37,.075,.993],[s*.364,.078,-2.305],.046,steel,7);
        solid(s*.37,.058,-.58,.202,.125,.675,iron);
      }
    }
    // A torn bonnet peels away from the engine along an asymmetric crease.
    const peeled=hero||id===2||id===6||id===7;
    const tear=v=>.5+impact*(.5-.54*limit((v-.14)*1.48)+.018*sin(v*64)*v);
    const hood=(u,v)=>{
      const x=u*2-1;
      const curl=peeled?limit((v-.08)*1.37)*limit(.67+impact*x*.82):0;
      const ripple=limit(.6+x*impact*.5)*frontHit;
      const crease=exp(-abs(v+.31*x*impact-.59)*15);
      const lift=.51*curl+.112*ripple*sin(v*11+x*3)*v+.126*crease*ripple;
      const ridge=.019*exp(-abs(abs(x)-.69)*32);
      return [x*width(hinge+1.179*v,belt)+impact*.046*curl,
        belt+.051*(1-x*x)+ridge+.031*sin(v*PI)+lift,
        mix(hinge,2.185,v)-curl*.316];
    };
    if(peeled) {
      const face=(u,v)=>hood(mix(impact>0?0:1,tear(v),u),v);
      const under=(u,v)=>{
        const a=face(u,v);
        a[1]-=.028+.016*v;
        return a;
      };
      const count=near?25:16;
      panel(count,count,face,paint);
      panel(count,count,under,alloy);
      for(const u of [0,1]) {
        panel(count,1,(v,h)=>lerp(face(u,v),under(u,v),h),u?rust:alloy);
      }
      panel(count,1,(u,h)=>lerp(face(u,1),under(u,1),h),rust);
      for(const u of [.18,.52,.79]){
        line(12,v=>under(u,v),.018,iron,5);
      }
      for(let j=0;j<count;j++){
        const a=j/count,b=(j+1)/count;
        if(a>.18 && random()>.29) {
          const tip=face(1+.036+.16*random(),a+.02);
          tip[1]+=.097*random()-.034;
          tri(face(1,a),face(1,b),tip,j%3?alloy:rust);
        }
      }
      // A folded wing stays attached along its wheel arch. The torn
      // edge curls back around the engine instead of hanging in the air.
      const wing=(u,v)=>{
        const z=hinge+1.179*v,span=limit((v-.07)*2.3);
        const flap=.074+.31*bell((v-.37)*3,0);
        const lift=.018+.295*bell((v-.33)*4,0)-.083*bell((v-.78)*7,0);
        return [impact*(width(z,belt)-u*flap*span),belt+lift*u*span+.018*sin(PI*u),
          z-.13*span*u*sin(PI*v)];
      };
      panel(5,count,wing,paint);
      line(count,t=>wing(1,t),.011,rust);
      for(let j=4;j<count;j++){
        const v=j/count;
        const tip=wing(1+random()*.33,v+.026);
        tip[1]+=.065*random()-.041;
        tri(wing(1,v),wing(1,v+1/count),tip,j%2?rust:alloy);
      }
      solid(0,.43,1.55,1.368,.29,.855,iron);
      solid(0,.668,1.54,.73,.208,.593,alloy);
      for(let i=0;i<7;i++)solid(i*.084-.258,.811,1.54,.029,.081,.485,alloy);
      if(hero){
        // Valve cover returns, fill cap and a corroded bank of intake runners.

        const hose=(start,end,dy,dx,thickness,mat)=>{
          const path=t=>{
            const a=lerp(start,end,t);
            a[1]+=dy*sin(PI*t);
            a[0]+=dx*sin(PI*t);
            return a;
          };
          line(9,path,thickness,mat,7);
          for(const t of [.18,.87])tube(path(t),path(t+.046),thickness+.004,steel,7);
        };
        solid(.119,.856,1.501,.31,.116,.562,0x3988669);
        for(let i=0;i<5;i++){
          solid(.051+.036*i,.921,1.501,.012,.021,.475,steel);
        }
        for(const z of [1.273,1.735]){
          for(const x of [-.018,.253])tube([x,.904,z],[x,.932,z],.014,rust,6);
        }
        tube([.148,.901,1.686],[.148,.969,1.686],.056,iron,14);
        solid(.148,.967,1.686,.093,.017,.024,rubber);
        for(let j=0;j<4;j++){
          const z=1.328+.114*j;
          hose([-.017,.879,z],[-.259,.792,z+.025],.118,-.048,.042,0x3aa9276);
          hose([-.478,.685,z],[-.21,.854,z],.081,.04,.016,black);
        }
        // Ribbed air cleaner on a warped bracket, cracked battery with leads.
        solid(-.431,.754,1.764,.271,.195,.195,black);
        solid(-.431,.862,1.764,.29,.034,.204,alloy);
        for(const x of [-.537,-.341]){
          tube([x,.863,1.752],[x,.903,1.752],.018,steel,7);
          hose([x,.896,1.752],[-.556,.68,1.345],.103,-.063,.014,x<-.45?rust:rubber);
        }
        for(let j=0;j<7;j++){
          solid(-.735+.049*j,.727,1.29,.026,.186,.33,alloy);
        }
        hose([.214,.829,1.524],[.503,.622,1.789],.156,.042,.064,rubber);
        hose([-.134,.903,1.68],[-.079,.758,1.977],.176,-.068,.038,black);
        // Finned radiator top tank and a twisted hold-down.
        line(14,t=>[-.61+1.22*t,.838,1.944],.031,steel,6);
        line(9,t=>[-.59+.6*t,.81+.053*sin(t*PI),1.856],.012,chrome);
        for(let j=0;j<13;j++){
          solid(-.573+j*.088,.807,1.923,.028,.064,.076,alloy);
        }
        // Torn acoustic lining exposes stamped cross bracing.
        for(const d of sides)line(14,t=>under(.51+d*(t-.5)*.81,t),.021,steel,5);
      }
      for(let i=0;i<4;i++){
        const z=1.285+i*.143;
        tube([impact*.23,.815,z],[impact*.453,.841,z],.05,rust,6);
        tube([impact*.453,.841,z],[impact*.554,.54,z],.047,alloy,6);
      }
      for(let i=0;i<11;i++){
        const left=[impact*.62,.58+random()*.17,1.106+random()*.93];
        const right=[impact*(.17+.24*random()),.731,1.22+random()*.69];
        const arc=t=>{
          const a=lerp(left,right,t);
          a[1]+=.173*sin(PI*t);
          return a;
        };
        for(let j=0;j<6;j++)tube(arc(j/6),arc((j+1)/6),.007+random()*.009,i%3?black:rust,3);
      }
      solid(0,.58,1.979,1.294,.456,.136,iron);
      for(let i=0;i<11;i++)solid(0,.373+i*.038,2.051,1.101,.012,.014,alloy);
    }else panel(16,12,hood,paint);

    // Stamped tailgate, wraparound lamp sockets and a hanging front valance.
    const face=(x,y,end,d=0)=>[x,y,end*(2.185+.053*(1-x*x)+d)];
    for(const end of sides){
      const front=end>0;
      const apron=(u,v)=>face((u*2-1)*.799,mix(.219,belt,v),end);
      panel(near?28:18,near?10:6,apron,front?iron:paint);
      // The top return meets the hatch deck or the slam panel.
      panel(18,2,(u,v)=>lerp(apron(u,1),[(u*2-1)*.798,
        belt+(!front&&!truck&&!van?.047:0)*sin(PI*u),end*2.166],v),front?iron:paint);
      for(const s of sides){
        panel(2,5,(u,v)=>lerp(sidePoint(s,mix(.185,belt,v),end*2.185),apron(.5+.5*s,v),u),paint);
        const socket=(u,v,d=.015)=>{
          const corner=max(0,(abs(u-.5)-.415)*11)*max(0,(abs(v-.5)-.34)*6);
          return face(s*mix(.416,.798,u+.081*corner*(.5-u)),
            mix(.582,.791,v+.151*corner*(.5-v))+.048*u,end,d);
        };
        panel(6,3,(u,v)=>socket(u,v),black);
        if(near){
          for(const j of [0,1]){
            line(9,t=>socket(t,j,.02),.009,rubber);
            line(6,t=>socket(j,t,.02),.009,rubber);
            panel(8,1,(u,v)=>socket(u,j,.021*v),alloy);
          }
        }
        if(!front||s!==impact){
          panel(4,2,(u,v)=>socket(.064+.74*u,.11+.77*v,.034),front?lens:red);
          panel(1,2,(u,v)=>socket(.82+.16*u,.12+.76*v,.032),amber);
          if(!front){
            panel(4,1,(u,v)=>socket(.08+.52*u,.58+.21*v,.042),lens);
            for(let j=0;j<3;j++){
              panel(4,1,(u,v)=>socket(.084+.704*u,.169+.137*j+.031*v,.043),0x866130e);
            }
            if(near){
              const strip=(u,v,d)=>socket(.074+.71*u,.145+.693*v,d);
              for(const h of [0,1])line(6,t=>strip(t,h,.041),.004,steel,3);
              for(let j=0;j<12;j++){
                const v=j/12;
                panel(1,2,(t,u)=>socket(.841+.111*u,.13+.709*v+.016*t,.042),0x8e69a32);
              }
            }
          }
          else {
            // Twin sealed beams in a recessed chromed bezel.
            for(let c=0;c<2;c++) {
              const optic=(t,r,d)=>socket(.246+c*.367+.17*r*cos(t*tau),.51+.325*r*sin(t*tau),d);
              const N=near?20:14;
              for(let j=0;j<N;j++){
                const a=j/N,b=a+1/N;
                quad(optic(a,1,.046),optic(b,1,.046),optic(b,.84,.062),optic(a,.84,.062),alloy);
                quad(optic(a,.84,.062),optic(b,.84,.062),optic(b,.76,.065),optic(a,.76,.065),chrome);
                quad(optic(a,.76,.065),optic(b,.76,.065),optic(b,.54,.081),optic(a,.54,.081),c?glass:lens);
                tri(optic(a,.54,.081),optic(b,.54,.081),optic(0,0,.088),c?glass:lens);
              }
            }
          }
        }else{
          const cup=(t,r,d)=>face(s*(.55+cos(t*tau)*r),.693+sin(t*tau)*r,end,d);
          for(let j=0;j<12;j++){
            const l=j/12,h=(j+1)/12;
            quad(cup(l,.09,.067),cup(h,.09,.067),cup(h,.054,.021),cup(l,.054,.021),alloy);
            if(j%3===0)tri(cup(l,.087,.072),cup(h,.087,.072),cup(h,.036,.085),glass);
          }
          for(let i=0;i<8;i++) {
            const x=.42+i*.067;
            tri(socket(x,.97,.021),socket(x+.06,.97,.023),socket(x+.024,.59+.35*random(),.046+.061*random()),i%2?glass:alloy);
          }
          tube(socket(.84,.6,.036),socket(.879,-.5,.127),.01,rust);
          tube(socket(.879,-.5,.127),socket(.712,-1.2,.117),.01,black);
        }
      }
      if(front){
        // Pressed body lip and deep air intake below the grille.
        panel(18,2,(u,v)=>face((u-.5)*1.59,.817+v*.073,end,.011),paint);
        panel(18,2,(u,v)=>face((u-.5)*1.59,.454+v*.051,end,.009),paint);
        for(const s of sides){
          panel(5,2,(u,v)=>face(s*(.384+.416*u),.49+.089*v,end,.009),paint);
          for(let j=0;j<4;j++) {
            const x=s*(.475+j*.066);
            tube(face(x,.34,end,.012),face(x,.437,end,.013),.013,black);
          }
        }
        const grille=(u,v,d=.019)=>face((u*2-1)*(.32+.074*v),.507+.306*v,1,d);
        panel(9,3,(u,v)=>grille(u,v),black);
        if(truck||van) {
          for(let i=0;i<8;i++){
            const u=.067+i*.12;
            panel(2,5,(t,v)=>grille(u+t*.037,v,.039),alloy);
          }
        }else{
          for(let i=0;i<5;i++){
            const v=.12+i*.19;
            panel(10,1,(u,t)=>grille(u,v+t*.046,.042),i===4?steel:alloy);
          }
        }
        for(const v of [0,1]) panel(12,1,(u,t)=>grille(u,v+.036*t,.039),steel);
        for(const s of sides)tube(grille(.5+s*.5,0,.039),grille(.5+s*.5,1,.039),.019,steel);
        const crest=(t,r,d)=>face(.066*cos(t*tau)*r,.663+.048*sin(t*tau)*r,1,d);
        for(let i=0;i<14;i++){
          const a=i/14,b=(i+1)/14;
          quad(crest(a,1,.046),crest(b,1,.046),crest(b,.82,.078),crest(a,.82,.078),chrome);
          tri(crest(a,.82,.078),crest(b,.82,.078),crest(0,0,.082),iron);
        }
        tube(crest(.0,.52,.082),crest(.5,.52,.082),.006,steel);
        if(hero){
          // A torn-away lamp exposes a damaged cable loom.
          for(let j=0;j<3;j++) {
            const harness=t=>face(-.754+.217*t+.013*cos(7*t+j),.71-(.3+.045*j)*sin(PI*t),1,.10+.076*sin(t*4+j));
            line(12,harness,.006,j===2?rust:black);
          }
          for(let i=1;i<23;i++){
            const t=i/23;
            line(3,v=>grille(t,v,.028),.003,alloy,3);
          }
        }
      }else {
        line(6,t=>face(-.133+.266*t,.714,-1,.012),.023,iron);
        line(6,t=>face(-.095+.19*t,.725,-1,.035),.009,steel);
        for(const s of sides){
          line(6,t=>face(s*(.384+.019*t),.41+.451*t,-1,.005),.007,oxide);
        }
        if(!truck&&!van){
          // Liftgate pinch weld, rubber sill and an abandoned rear wiper.
          line(14,t=>face(-.774+1.548*t,.847,-1,.012),.014,alloy);
          const sweep=t=>lerp(cowl(t,-1),roof(t,0),.21+.047*t);
          line(5,t=>lerp(cowl(.47,-1),sweep(.31),t),.014,iron);
          line(9,t=>sweep(.102+.471*t),.012,rubber);
        }
      }
      const bumper=(u,v,d=0)=>{
        const x=u*2-1;
        const sag=limit(.53+x*impact*.58)*(front?frontHit:rearHit);
        const twist=limit(2.8*(x*impact-.59))*sag;
        return face(.872*x,.286+.146*v-.37*sag+.083*twist*(v-.5),
          end,.052+.261*sag+.031*sin(PI*v)+.143*twist-.08*x**6+d);
      };
      panel(20,4,bumper,tall?iron:alloy);
      panel(20,1,(u,v)=>bumper(u,0,-.116*v),oxide);
      if(near){
        line(24,t=>bumper(t,.861,.007),.009,steel);
        for(const s of sides){
          const hook=bumper(.5+.264*s,.43,-.069);
          tube([.436*s,.301,1.95*end],hook,.039,rust,5);
        }
      }
      panel(20,1,(u,v)=>bumper(u,.6+.135*v,.006),rubber);
      for(const s of sides) {
        const cap=(u,v)=>lerp(bumper(.5+s*.5,v),[s*.908,.289+.132*v,end*1.98],u);
        panel(4,2,cap,alloy);
        panel(4,1,(u,v)=>{const a=cap(u,.6+.135*v);a[0]+=s*.006;return a},rubber);
      }
      panel(18,1,(u,v)=>bumper(u,1,-v*.134),rust);
      const plate=(u,v)=>{
        if(!front)return face(.446*(u-.5),.483+.114*v,end,.021);
        // Keep the stamped plate wrapped along its width only.
        const side=.5+.264*(u-.5);
        const mid=bumper(side,.57,.034);
        mid[1]+=.114*(v-.5);
        mid[2]+=.015*(v-.5);
        return mid;
      };
      panel(10,3,plate,0x3c9b991);
      // Embossed inventory numbers. Face them toward the viewer at either end.
      const segments=[[0,1,1,1],[1,.5,1,1],[1,0,1,.5],[0,0,1,0],[0,0,0,.5],[0,.5,0,1],[0,.5,1,.5]];
      const mask=[63,6,91,79,102,109,125,7,127,111];
      const raised=(u,v,d=.006)=>{
        const a=plate(front?u:1-u,v);
        a[2]+=end*d;
        return a;
      };
      const digits=randomStream(9031+id*881);
      for(let j=0;j<6;j++){
        const num=mask[Math.floor(digits()*10)];
        const stamp=(x,y)=>raised(.108+.124*j+.054*(j>=3)+.089*x,.178+.629*y);
        for(let k=0;k<7;k++){
          if(!(num&(1<<k)))continue;
          const [a,b,c,d]=segments[k];
          const dx=a===c?.104:0,dy=b===d?.079:0;
          quad(stamp(a-dx,b-dy),stamp(a+dx,b+dy),stamp(c+dx,d+dy),stamp(c-dx,d-dy),iron);
        }
      }
      if(near){
        for(const d of [0,1]){
          line(12,t=>raised(t,d),.004,alloy,3);
          tube(raised(.037+.926*d,.5,.005),raised(.037+.926*d,.5,.014),.008,rust,6);
        }
      }
    }

    // Silt collects in low channels rather than growing uniformly on a
    // smooth roof. Each patch follows the same deformation as its host.
    const r=randomStream(24+id*173);
    function mat(surface,u,v,size,tile) {
      const centre=p(surface(u,v));
      const tuft=(origin,w,h,species,tint)=>{
        const root=origin.slice();
        root[1]-=min(.025,h*.14);
        rosette(g,r,root,w,h,species,3,tint);
      };
      for(let j=0;j<13;j++){
        const a=j*2.39,d=.27*size*Math.sqrt(j/13);
        const point=p(surface(limit(u+d*cos(a)),limit(v+d*sin(a))));
        const w=size*(.18+r()*.33),h=w*(.17+.28*r());
        tuft(point,w,h,12,j%3?0xa4ad78:0xb8a964);
      }
      tuft(centre,size*.79,size*(.51+r()*.11),tile,0xc0c696);
      if(near)tuft(centre,size*.56,size*.46,1,0xc4b67b);
    }
    // A continuous woody runner winds through the seals to the gutter.
    // Bent, individually folded leaves hold up close to the camera.
    function runner(path,normal,count,scale) {
      const n=unit(orient(normal)),right=[n[2],0,-n[0]];
      const at=(p,x,y,z)=>p.map((v,i)=>v+x*right[i]+y*(i===1?1:0)+n[i]*z);
      let prev=path(0);
      for(let j=1;j<=count;j++) {
        const t=j/count;
        const knot=at(path(t),.015*sin(19*t),.013*cos(7*t),.009+.013*sin(9*t));
        g.rod(prev,knot,scale*(.0075-.004*t),0xf65553b,4);
        prev=knot;
        const size=scale*(.048+.054*r())*(1-.38*t);
        const hand=j%2?1:-1;
        const leaf=(x,y,z)=>at(knot,x*size*hand,y*size,z*size);
        const stem=leaf(.47,.12,.33),vein=leaf(.65,-.25,.46);
        const tip=leaf(.48+.62*r(),-.65-r()*.32,.54+r()*.42);
        const ink=[0x12525e34,0x126e7532,0x12949845,0x124b562b,0x12898043][Math.floor(r()*5)];
        g.rod(knot,stem,.0024,0xf6e6a46,3);
        for(const s of sides) {
          const a=leaf(.49+s*.22,.19+s*.11,.25+r()*.18);
          const b=leaf(.59+s*.38,-.11+s*.12,.39+.21*r());
          const c=leaf(.63+s*.29,-.25+s*.16,.41+.18*r());
          const d=leaf(.74+s*.31,-.52+s*.08,.55+.15*r());
          g.tri(stem,vein,a,ink);
          g.tri(a,vein,b,ink);
          g.tri(vein,b,c,ink);
          g.tri(vein,c,d,ink);
          g.tri(vein,d,tip,ink);
          if(hero){
            g.tri(vein,at(vein,.002*s,0,.001),tip,0x1296944a);
            g.tri(vein,at(vein,.002*s,0,.001),stem,0x1296944a);
          }
        }
      }
    }
    // Drapes descend from a defined attachment. Their top edge follows
    // the bent frame, their loose ends are pulled away from the paint.
    function drape(edge,normal,length,width,species) {
      const n=unit(orient(normal));
      const hang=(a,h)=>a.map((v,i)=>v+n[i]*.115-(i===1?h:0));
      for(let j=0;j<4;j++) {
        const u=(j+.45)/4,w=.19+.18*r(),L=length*(1-.83*u*u)*(.81+.37*r());
        const a=p(edge((u-w-.5)*width)),b=p(edge((u+w-.5)*width));
        g.card(hang(a,L),hang(b,L),b,a,32+(j===2?9:species),j===3?0xaea26b:0xc2c98b);
      }
    }
    if(flip) {
      for(const s of sides){
        mat((u,v)=>[s*(u-.5+.5),.084,v*2-1],.49,.62,.65,2);
        drape(t=>[s*.76,.202,t+.09],[s,0,0],.93,1.37,8);
      }
    }else{
      const cover=hero?.71:van?.59:id%2?.37:.58;
      mat(roof,.5+impact*.31,.33,cover,id%3===0?4:2);
      mat(hood,.5-impact*.32,.4,.29+r()*.18,id%2?4:0);
      const s=impact;
      const rear=truck?-.88:-1.3;
      drape(t=>sidePoint(s,.872,rear+t,.013),[s,0,0],.83,.63,id%4===2?10:8);
      const climb=t=>{
        const y=mix(.02,belt,t),z=rear+.19+.086*sin(t*5);
        const point=sidePoint(s,y,z,.03+.065*(1-t));
        const root=p(point);
        if(t===0)root[1]=roadHeight(root[0],root[2])-.03;
        return root;
      };
      runner(climb,[s,0,0],18,1.06);
      if(!truck){
        const back=t=>cabin(s,t,mix(base,aft,t));
        runner(t=>p(back(t)),[s,0,0],van?17:11,1.04);
        drape(t=>roof(s<0?.009:.991,.34+t),[s,0,0],.89,.38,id===1?10:8);
      }
      if(van){
        drape(t=>roof(.42+t,0),[0,0,-1],1.42,.51,8);
        mat(roof,.39,.09,.58,4);
      }
      if(hero) {
        mat(roof,.14,.81,.62,4);
        mat(roof,.46,.39,.32,0);
        mat((u,v)=>[u-.76,.81,v+.99],.35,.44,.49,2);
        drape(t=>door(sidePoint(-1,belt,.247+t,.026)),[-.53,0,.85],.68,.46,8);
        drape(t=>sidePoint(-1,.872,1.38+t,.036),[-1,0,0],.38,.47,9);
        drape(t=>roof(.21+t,0),[0,0,-1],.46,.26,8);
        runner(t=>p(door(sidePoint(-1,.245+.65*t,.11+.29*t+.04*sin(t*10),.047))),[-.53,0,.85],18,.86);
        runner(t=>p(sidePoint(-1,.754+.061*sin(t*PI),-1.11+t*.86,.019)),[-1,0,0],19,.81);
        runner(t=>p(cabin(-1,t,-1.15+.09*t)),[-1,0,0],13,.92);
        runner(t=>p(cabin(-1,t,mix(hinge,bow,t))),[-1,0,0],17,.7);
        drape(t=>face(-.48+t,.807,1,.04),[0,0,1],.49,.44,8);
      }
    }
  });
}
