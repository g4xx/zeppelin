// Rooted cutouts use a shared botanical atlas. Geometry is in world space,
// including all crowns, so the plants have parallax when walking around them.
function plant(g,base,width,height,tile,angle,leanX,leanZ,tint=0xffffff){
  const [x,y,z]=base,u=Math.cos(angle)*width*.5,v=Math.sin(angle)*width*.5;
  const tip=y+height,top=x+leanX,far=z+leanZ;
  g.card([x-u,y,z-v],[x+u,y,z+v],[top+u,tip,far+v],[top-u,tip,far-v],32+tile,tint);
}
// A blade has a spine and a bend. Broad leaves fold away from a raised
// central vein. UV coordinates control pigmentation and wind from root to tip.
function blade(g,base,a,w,h,out,bend,k,fold,tipBias=0){
  const u=Math.cos(a),v=Math.sin(a);
  const p=(t,l)=>{
    const d=out*(.64*t+.36*t*t),side=t*t*tipBias+l*w;
    return [base[0]+u*d-v*side,base[1]+h*t-bend*t*t-Math.abs(l)*w*.38,base[2]+v*d+u*side];
  };
  if(!fold){
    const l=p(0,-.52),r=p(0,.52),c=p(.53,-.42),d=p(.53,.42);
    g.tri(l,r,d,k,[0,0],[1,0],[1,.53]);
    g.tri(l,d,c,k,[0,0],[1,.53],[0,.53]);
    g.tri(c,d,p(1,0),k,[0,.53],[1,.53],[.5,1]);
  }else if(w>.074&&h>.205&&Math.abs(base[0])<6.87&&base[1]<2.6){
    // Buckled leaves have a curved midrib, a rolling, asymmetric edge and
    // small tears. The spine remains attached to the base when it sways.
    const phase=base[2]*37.18+a*11.37;
    const curl=Math.cos(phase)*w*.77;
    let last;
    const segments=w>.131?7:4;
    for(let j=0;j<=segments;j++){
      const t=j/segments,center=p(t,0);
      center[1]+=curl*t*t*t;
      const row=[center];
      for(const s of [-1,1]){
        const arch=Math.sin(Math.PI*t);
        const width=.51*Math.pow(Math.max(0,arch),.684)*(1.12-.29*t);
        const notch=Math.sin(phase*3+s*2.7+j*3.89);
        const d=width*(notch>.855?.47:1.+.129*notch);
        const edge=p(t,s*d);
        edge[1]+=curl*t*t*t+s*d*w*Math.sin(phase+t*4.11)*.52;
        row.push(edge);
      }
      if(j){
        const prev=(j-1)/segments;
        for(const [side,u] of [[1,0],[2,1]]){
          const a0=[.5,prev],a1=[u,prev],b0=[.5,t],b1=[u,t];
          if(j!==1)g.tri(last[0],last[side],row[0],k,a0,a1,b0);
          if(j!==segments)g.tri(row[0],last[side],row[side],k,b0,a1,b1);
        }
      }
      last=row;
    }
  }else{
    const mid=p(.442,0),root=p(0,0),tip=p(1,0);
    for(const s of [-1,1]){
      const l=p(.313,s*.53),r=p(.683,s*.377),i=.5+s*.5;
      g.tri(root,l,mid,k,[.5,0],[i,.313],[.5,.442]);
      g.tri(mid,l,r,k,[.5,.442],[i,.313],[i,.683]);
      g.tri(mid,r,tip,k,[.5,.442],[i,.683],[.5,1]);
    }
  }
}
function rosette(g,r,base,w,h,tile,count=3,tint=0xffffff){
  const phase=r()*6.283;
  // Preserve the host's layout stream independently of botanical complexity.
  for(let i=0;i<count*2;i++)r();
  const random=randomStream(Math.floor(phase*1000009)+676);
  if(tile===12){
    // Curved, asymmetric moss clumps conform to the surface underneath.
    const top=[base[0],base[1]+h*.91,base[2]],edge=[];
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4+phase,w0=w*(.27+random()*.23);
      edge.push([base[0]+Math.cos(a)*w0,base[1]-.035,base[2]+Math.sin(a)*w0]);
    }
    for(let i=0;i<8;i++)g.tri(top,edge[i],edge[(i+1)%8],0x1e859059);
    return;
  }
  if(tile>12){plant(g,base,w,h,tile,phase,0,0,tint);return}
  const grass=[0,1,3].includes(tile),dry=tile===1||tile===3;
  const shades=dry?[0x8e7947,0xb3985b,0x897644,0x726432]:
    tile===6?[0x985e39,0x98482e,0x9a853d]:[0x718644,0x637b36,0x556534,0x909742,0x81994a];
  const n=grass?(h>.34?10:6):(h>.23?6:4);
  for(let i=0;i<n;i++){
    const a=phase+i*2.39996,u=i/n;
    const height=h*(1.12-.49*u)*(.81+.37*random());
    const reach=w*(.09+.517*u)*(.65+.57*random());
    const width=grass?Math.min(.032,w*(.037+.032*random())):w*(.145+.22*random());
    const offset=w*(.016+random()*.121);
    const at=[base[0]+offset*Math.cos(a),base[1],base[2]+offset*Math.sin(a)];
    const color=(grass?0x1b000000:0x1a000000)+shades[(random()*shades.length)|0];
    blade(g,at,a,width,height,reach,height*(.02+.706*u*u),color,!grass,reach*(.32*random()-.16));
  }
  // One offset, leaning flowering stem interrupts the profile. It is never
  // paired with a perpendicular copy. The silhouette is carried by real leaves.
  if((tile===4||tile===5||tile===7||tile===1||tile===2)&&h>.19){
    plant(g,base,w*.806,h*.985,tile,phase,w*.112*Math.sin(phase),.133*w*Math.cos(phase),tint);
  }
}

// Hanging tendrils attach at their top corners. Each strand has its own
// length, outward bow and wind phase. Some are stripped to the bare stem.
function vine(g,[x,y,z],normal,length,seed){
  const r=randomStream(seed+407),n=Math.hypot(normal[0],normal[2])||1;
  const a=normal[0]/n,b=normal[2]/n;
  const reach=Math.min(y+.04,length);
  const spread=Math.min(.94,reach*.52),species=r()<.17?10:8;
  const count=3+Math.floor(Math.min(6,length*1.72));
  for(let branch=0;branch<count;branch++){
    const shift=(r()-.5)*spread;
    const L=reach*(branch===0?1:.33+r()*.61),bias=(r()-.5)*L*.16,phase=r()*5;
    const stem=t=>{
      const h=shift+t*bias+.046*Math.sin(t*7+phase)*L*.39;
      const d=.031+Math.sin(t*2.8)*.092+.015*branch;
      return [x+h*b+d*a,y-t*L,z-h*a+d*b];
    };
    const pieces=Math.ceil(L/.73);
    for(let i=0;i<pieces;i++){
      const lo=stem((i+1)/pieces),hi=stem(i/pieces);
      if(branch%3===0)g.rod(lo,hi,.004+Math.min(.01,reach*.0016),0xf63513a,3);
      if(branch!==1||r()>.32){
        const t=Math.atan2(-a,b)+(r()-.5)*1.43;
        const w=Math.min(spread,.32+.33*r())*(.63+.51*r())*(1-.38*i/pieces);
        const tile=r()<.23?9:species;
        plant(g,[lo[0],lo[1]-.06,lo[2]],w,hi[1]-lo[1]+.09,tile,t,hi[0]-lo[0],hi[2]-lo[2],r()<.4?0xb9ac76:0xc2cb90);
      }
    }
  }
}

// Bracket fungi have concentric chestnut bands, an irregular pale growing lip
// and a cream underside. Geometry follows the local outward normal of the host.
function brackets(g,r,base,normal,scale,count){
  const {sin,cos,PI}=Math;
  const dir=Math.atan2(normal[0],normal[2]);
  const dark=r()<.4,tones=dark?[0x11542f1a,0x11944f23,0x116c341b,0x11ac5824]:[0x11854a20,0x11b86925,0x11974519,0x11da8b38];
  for(let j=0;j<count;j++){
    const t=j/count,a=dir+(r()-.5)*1.35;
    const w=scale*(.44+.83*r())*(1-.27*t),phase=r()*5.28;
    const cx=base[0]+scale*(.6*sin(j*2.1)*cos(dir)+sin(dir)*.03);
    const cz=base[2]+scale*(-.6*sin(j*2.1)*sin(dir)+cos(dir)*.03);
    const cy=base[1]+scale*(t-.48)*2.32+.019*sin(j*9);
    const point=(k,radius,h)=>{
      const theta=k*2.94;
      const l=radius*w*(.93+.055*cos(8*theta+phase)+.082*sin(3*theta+phase));
      const u=l*sin(theta),v=l*cos(theta)*.83;
      const y=w*(h+.083*sin(theta*2.7+phase)+.042*sin(theta*8.)+.16*theta*t)*radius;
      return [cx+u*cos(a)+v*sin(a),cy+y,cz-u*sin(a)+v*cos(a)];
    };
    const steps=w>.102?14:9;
    let last;
    for(let k=0;k<=steps;k++){
      const u=k/steps-.5;
      const row=[[.45,.22],[.69,.13],[.88,.092],[.984,.056],[1,.018],[.88,-.083]].map(([rad,y])=>point(u,rad,y));
      if(k){
        g.tri([cx,cy+.119*w,cz],row[0],last[0],tones[0]);
        for(let l=0;l<5;l++){
          const color=l<3?tones[l+1]:l===3?0x11f4d18c:0x10dabe85;
          g.quad(last[l],row[l],row[l+1],last[l+1],color);
        }
        g.tri([cx,cy-.112*w,cz],last[5],row[5],0x10caa572);
      }
      last=row;
    }
  }
}
// Rounded caps in damp pockets with pale, slightly bent stems.
function mushrooms(g,r,[x,y,z],height,count){
  const {cos,sin,PI}=Math;
  for(let j=0;j<count;j++){
    const h=height*(.45+r()*.65),a=r()*2*PI;
    const bottom=[x+h*.81*cos(a),y-.014,z+h*.66*sin(a)];
    const top=[bottom[0]+h*.22*cos(a),y+h,bottom[2]+h*.22*sin(a)];
    const w=h*(.26+.26*r());
    g.rod(bottom,top,h*.071,0x10d9ba84,5);
    const color=r()<.41?0x11b26b2b:0x11c1894c;
    // Broad caps are domes with a curled-back margin and radial gills.
    // Tiny, distant colonies use just the crown and outer skirt.
    const S=w>.042?15:9;
    const profile=w>.042?[[.24,.551],[.56,.449],[.82,.256],[.973,.038],[1,-.101],[.935,-.165]]:
      [[.6,.41],[1,-.12]];
    let last;
    const shape=(theta,R,Y)=>{
      const r=w*R*(1+.051*cos(3*theta+a)+.02*sin(6*theta+3*a));
      const lip=.129*cos(theta+a)+.035*sin(theta*4)+.034*sin(theta*6+a);
      return [top[0]+cos(theta)*r,top[1]+w*(Y+R*lip),top[2]+sin(theta)*r];
    };
    const core=[top[0],top[1]+w*.552,top[2]];
    for(let i=0;i<=S;i++){
      const section=profile.map(([R,Y])=>shape(i*2*PI/S,R,Y));
      if(i){
        g.tri(core,last[0],section[0],color);
        for(let l=1;l<profile.length;l++){
          const lip=l===5?0x11dfae69:color;
          g.quad(last[l-1],last[l],section[l],section[l-1],lip);
        }
        const u=profile.length-1;
        g.tri(top,section[u],last[u],0x10dec193);
        if(w>.061){
          const ridge=shape((i-.5)*2*PI/S,.817,-.19);
          g.tri(top,last[u],ridge,0x10c9945d);
          g.tri(top,ridge,section[u],0x10e4b375);
        }
      }
      last=section;
    }

  }
}
function growth(g,origin,normal,size,seed){
  const r=randomStream(seed+95);
  const [x,y,z]=origin,[nx,ny,nz]=normal;
  const top=ny>.66,dir=Math.atan2(nx,nz);
  if(top){
    // Interlocked mats of moss and sprouting ferns along leaking roof seams.
    for(let i=0;i<5;i++){
      const a=i*2.39;
      const p=[x+Math.cos(a)*size*.23,y-.03+r()*.044,z+Math.sin(a)*size*.26];
      rosette(g,r,p,size*.51,size*(.13+r()*.17),12,2,0xb5b873);
    }
    rosette(g,r,[x,y-.025,z],size*.77,size*(.53+r()*.2),r()<.52?4:2,3,0xbfc58c);
    if(r()<.7)mushrooms(g,r,[x+.041,y,z+.064],.14*size,3+Math.floor(r()*6));
  }else{
    const w=size*(.46+.47*r());
    plant(g,[x+nx*.036,y-w*.39,z+nz*.036],w,w*.87,12,-dir,nx*.052,nz*.052,0xb3ba7f);
    if(r()<.78)vine(g,[x+nx*.036,y+size*.12,z+nz*.036],normal,size*(.63+r()*.99),seed);
    if(seed%4!==1){
      brackets(g,r,[x+nx*.029,y,z+nz*.029],normal,size*(.155+.156*r()),3+Math.floor(r()*7));
      if(seed%2===0)brackets(g,r,[x+nx*.035+.16*size*Math.cos(dir),y+.24*size,z+nz*.035-.16*size*Math.sin(dir)],normal,size*.14,4);
    }
    if(seed%3===0){
      rosette(g,r,[x,y-.03,z],size*.47,size*.34,14,2,0xe6c7a2);
    }
  }
}

function habitat(g){
  const r=randomStream(7331),{sin,cos,abs,min,max}=Math,pick=rows=>rows[Math.floor(rows.length*r())];
  function patch(cx,cz,radius,h,n,kind){
    for(let j=0;j<n;j++){
      const a=r()*6.28,d=r()**.59,x=cx+radius*d*cos(a),z=cz+radius*d*sin(a);
      const y=roadHeight(x,z);
      if(y<waterLine-.012||abs(x)>8.89)continue;
      if(x>2.65&&x<4.87&&z< -20.37&&z> -22.05)continue;
      const door=roomAt(x,z);
      if(door&&abs(x)>5.8&&abs(z-door.z)<1.186)continue;
      const tile=pick(kind);
      const w=h*(.31+.8*r())*(1.34-.82*d);
      const tint=pick([0xd1c08e,0xb3b882,0xcac89d,0xbdc09b,0x9ca57e,0xdac6a0]);
      const height=w*(tile===4?.74:tile===12?.33:tile===1?1.86:1.04);
      rosette(g,r,[x,y-.02-height*.039,z],w,height,tile,w>.24?3:2,tint);
    }
  }
  const verge=[0,0,1,1,1,2,3,3,4,5,6,12],damp=[0,0,2,2,2,4,4,5,6,7,12];
  const drifts=[[-2.64,.42,1.31,.71],[3.08,.96,1.05,.48],[2.67,-2.61,1.18,.77],[-2.57,-6.69,.96,.93],
    [-2.74,-11.22,1.28,.72],[3.68,-7.12,1.92,.56],[1.87,-13.21,1,.65],[-3.61,-18,2,.56],
    [3.59,-24,2.1,.9],[-3.89,-28,1.21,.95],[3.42,-36,2.6,.68],[-2.66,-42,1.34,.66],
    [-2.9,-46,1.57,.82],[2.9,-52,1.93,.84],[-3.53,-60,2.33,.75],[3.56,-73,2.16,.65],[-3.4,-72,2.11,.82],[-2.76,-87,1.7,.67],[1.8,-90,1.44,.78]];
  for(const [x,z,radius,h] of drifts)patch(x,z,radius,h,Math.round(radius*42),x<0?damp:verge);
  // Upper-canopy islands and low herbs colonise the broken facade edges.
  for(const s of [-1,1])for(let i=0;i<77;i++){
    const z=11-r()*103;
    patch(s*(3.28+r()*4.9),z,.73+r()*1.41,.4+r()*.86,12+r()*17, i%3?verge:damp);
  }
  // Weeds down the middle find narrower cracks. Leave an open ribbon of water.
  for(let i=0;i<92;i++){
    const z=8-r()*99,x=(r()-.5)*5.45;
    patch(x,z,.13+r()*.39,.061+.22*r(),3+r()*8,[0,0,1,2,3,5,12]);
  }
  // Leaves caught in gutters and little windrows against the ballast.
  for(let i=0;i<137;i++){
    const cx=(r()-.5)*12,cz=11-r()*102;
    for(let j=0;j<12;j++){
      const x=cx+(r()-.5)*1.27,z=cz+r()*2.13,h=surfaceHeight(x,z)+.011;
      const w=.05+r()*.145,a=r()*6.28;
      const p=(u,v)=>[x+w*(cos(a)*u+sin(a)*v),h+w*(.034+u*v*.065),z+w*(cos(a)*v-sin(a)*u)];
      const tone=pick([0x8e836a,0xb89668,0x968971]);
      if(j%5===0)g.card(p(-.5,.5),p(.5,.5),p(.5,-.5),p(-.5,-.5),45,tone);
      else{
        const k=0x12000000+[0x8f4927,0xa77b35,0x804d27,0x714328,0x694835,0x574531,0x553826][(j+i)%7];
        const P=(u,v,e)=>{
          let a=p(u,v);a[1]+=e*w;return a;
        };
        const stalk=P(-.43,0,.01),tip=P(.44,.026,.13),vein=P(0,0,.06);
        for(const s of [-1,1]){
          const a=P(-.18,.158*s,.015),b=P(.153,s*.118,.05);
          g.tri(stalk,vein,a,k);g.tri(a,vein,b,k);g.tri(b,vein,tip,k);
        }
      }
    }
  }
  // Dwarf birch and sumac saplings with separate thin leaves on forked crowns.
  function sapling(x,z,h){
    const y=roadHeight(x,z),dx=(r()-.5)*.24,dz=(r()-.5)*.22;
    const at=t=>[x+t*h*dx+.033*sin(t*9),y+t*h,z+t*h*dz];
    let last=at(0);
    for(let i=1;i<=13;i++){
      const t=i/13,p=at(t);
      g.rod(last,p,h*(.003+.012*(1-t)),0xb62533b,5);
      if(t>.18){
        const a=i*2.399+z,l=h*(.05+.31*(1-t))*(1+r()*.36);
        const tip=[p[0]+cos(a)*l,p[1]+l*.42,p[2]+sin(a)*l];
        g.rod(p,tip,.004+.009*l,0xb4e462c,4);
        for(let j=0;j<4;j++){
          const u=.4+.2*j,q=tip.map((e,k)=>u*e+(1-u)*p[k]);
          const w=(.14+r()*.24)*Math.sqrt(h);
          plant(g,[q[0],q[1]-w*.6,q[2]],w,w*.86,11,a+r()*1.87,sin(a)*w*.22,cos(a)*w*.22,pick([0x8e995a,0xa1ad7d,0xc0ad62]));
        }
      }
      last=p;
    }
  }
  for(const [x,z,h] of [[-2.85,-7,2.9],[7.6,-7.3,3.8],[3.8,-7,2.35],[-5.47,-18,4.36],[3.52,-27,4.8],[-4.8,-36,3.1],[-3.32,-49,3],[6.68,-58,4.12],[3.54,-73,4.45],[-2.86,-85,2.56]]){
    sapling(x,z,h);
    sapling(x+.37,z+.18,h*.6);
    growth(g,[x,1.07,z],[0,0,1],.43,Math.floor(r()*5e5));
  }
  for(const [x,z] of [[-2.21,-.37],[2.18,.71],[-2.45,-8.25],[3,-12.1],[-2.66,-21.5],[1.85,-22],[-2.48,-57],[1.67,-89]]){
    for(let j=0;j<6;j++){
      const a=x+r()*.81-.4,b=z+r()*.6-.3;
      mushrooms(g,r,[a,surfaceHeight(a,b),b],.077+r()*.18,3+Math.floor(r()*4))
    }
  }
}

// Long creepers follow leaks and downpipes. Each lobe has its own orientation,
// fold, stem and attachment. The larger shelves emerge from rotting joints.
function reclaim(g){
  const r=randomStream(57184),{sin,cos,abs}=Math;
  const paths=[
   [10.33,1.3,9.2,2.4],[10.78,-2.62,13.4,3.8],[10.65,-7.95,9.4,3.9],
   [-10.31,1.46,12.23,2.83],[-10.39,-5.62,10.36,3.31],[-10.36,-11.46,7.88,2.62],
   [10.37,-17.07,8.94,1.68],[-10.14,-26.49,4.76,2.36],[10.93,-26.06,9.55,3.91],
   [11.02,-31.44,7.7,3.16],[-10.13,-31.14,4.51,2.85],[-12.48,-43.1,10.67,4.35],
   [10.08,-48.35,8.7,3.72],[-12.38,-56.96,12.11,4.02],[10.07,-57.04,13.77,3.24],
   [-10.17,-65.91,8.39,3.55],[10.25,-69.84,7.61,3.82],[-10.23,-73.14,9.4,2.37],
   [10.42,-81.67,7.46,2.41],[-10.38,-89.4,12.42,3.89]
  ];
  for(const [x,z,H,width] of paths){
    const s=-Math.sign(x),offset=6*r();
    for(let strand=0;strand<8;strand++){
      const drift=(r()-.5)*width,phase=r()*5;
      const end=H*(.49+.53*r()),rootY=strand<3?.05:H*(.27+.54*r());
      const n=Math.ceil(abs(end-rootY)/.19)+5;
      function at(t){
        const y=rootY+t*(end-rootY);
        const u=(.026+sin(y*1.07+phase)*.092+strand*.037);
        return [x+s*u,y,z+drift*(.49+.69*t)+.389*sin(.63*y+offset)+.185*sin(y*1.55+phase)];
      }
      let last=at(0);
      for(let i=1;i<=n;i++){
        const t=i/n,v=at(t);
        g.rod(last,v,(.018+.046*(1-t))*(strand<3?1:.54),0xb54422a,4);
        const a=(s===1?0:Math.PI)+(r()-.5)*3.81;
        const L=.11+.208*r();
        const color=[0x1a6c7834,0x1a7d8c46,0x1a485b33,0x1a596b2e,0x1a8b7b36][(i+strand)%5];
        blade(g,v,a,L*.694,L*.56,L,L*(.61+.62*r()),color,true);
        if(i%3===0)blade(g,v,a+1.86,L*.49,L*.967,L*.79,L*.337,color,true);
        last=v;
      }
      if(strand%3===0){
        vine(g,last,[s,0,0],.83+r()*3.061,(r()*5000)|0);
        const root=at(.389);
        brackets(g,r,root,[s,0,0],.201+.121*r(),3);
      }
    }
  }
}
