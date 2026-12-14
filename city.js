// The avenue is measured in metres. Each lot has a street frontage and two
// returns. The section through each bay describes how much of it survived.
function city(g) {
  const {box, rod, tri} = g;
  // Independent random stream so that editing a facade won't move parked cars.
  let seed = 89129;
  const rand = () => (seed = Math.imul(seed,1664525)+1013904223 >>> 0) / 4294967296;
  const pick = a => a[Math.floor(rand()*a.length)];
  const metal=0x3000000, glass=0x8000000, wood=0xb000000, cloth=0x4000000;
  const rust=metal+0x77412b, iron=metal+0x373534, zinc=metal+0x868579;
  const soot=0x25231f, plaster=0xb9ac91;
  const quad=(a,b,c,d,k)=>{ tri(a,b,c,k); tri(c,d,a,k); };
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  const grow=(p,n,h)=>vine(g,p,n,h,Math.floor(rand()*65535));
  function cable(a,b,sag,r=.019,k=iron) {
    let v=a;
    for(let i=1;i<=9;i++) {
      const t=i/9, p=mix(a,b,t);
      p[1]-=4*sag*t*(1-t);
      rod(v,p,r,k,3);
      v=p;
    }
  }

  // Wall-local coordinates. u is horizontal, v goes into the building.
  function frame(X,Y,Z,side,end=0) {
    const p=(u,y,v)=>end ? [X+side*u,Y+y,Z-end*v] : [X+side*v,Y+y,Z-u];
    const b=(u,y,v,w,h,d,k,tilt=0)=>end
      ? box(...p(u,y,v),w,h,d,k,0,0,side*tilt)
      : box(...p(u,y,v),d,h,w,k,tilt);
    const line=(a,c,r,k,s=4)=>rod(p(...a),p(...c),r,k,s);
    const panel=(a,c,bottom,top,v,k)=>
      quad(p(a,bottom,v),p(c,bottom,v),p(c,top,v),p(a,top,v),k);
    return {p,b,line,panel,read:end?side*end:-side};
  }

  // Local random streams keep a window's damage independent of the number
  // of fragments in the neighbouring bay. Only the coarse state (intact,
  // shattered, missing) is shared with the structural damage generator.
  function weatherAt([x,y,z]){
    return randomStream(Math.round(x*67433+y*33857+z*22719));
  }
  function windowGlass({p,panel},l,r,lo,hi,damage) {
    const k=glass+pick([0x293535,0x26373e,0x444740,0x1e2929]);
    if(rand()>damage) {
      panel(l,r,lo,hi,.123,k);
      return;
    }
    const w=r-l,h=hi-lo;
    if(rand()<.43) return;
    // A fractured ring following the perimeter. Each sector has an outer
    // edge seated in the sash and an inner edge pointing towards the impact.
    const impact=[l+w*(.23+rand()*.54),lo+h*(.25+rand()*.47)];
    const dust=weatherAt(p(l,lo,.121));
    const corners=[[l,lo],[r,lo],[r,hi],[l,hi]];
    let last;
    const steps=12;
    for(let i=0;i<=steps;i++){
      const n=(i/3|0)%4,t=i%3/3;
      const edge=mix(corners[n],corners[(n+1)%4],t);
      const seat=p(...edge,.121);
      const reach=t===0?.34+.58*dust():.037+.49*dust()**2;
      const tip=p(...mix(edge,impact,reach),.121+(dust()-.6)*.049);
      if(last&&dust()>.23){
        const {border,shard}=last;
        quad(border,seat,tip,shard,k);
        // Chipped faces scatter the sky differently from the clean pane.
        if(dust()>.71)tri(mix(tip,seat,.18),tip,shard,glass+0x718683);
      }
      last={border:seat,shard:tip};
    }
  }

  // At a breach, the inner masonry and the remaining facing shear along
  // different planes. Make a closed return at each step of the fracture.
  function tooth({p},x,y,v,dir,w,h,k) {
    const rows=Math.ceil(h/.23), dy=h/rows;
    const origin=p(x,y,v),r=weatherAt(origin);
    const masonry=(k>>>24)===10;
    const near=origin[1]<19&&Math.abs(origin[0])<18;
    const core=masonry?0x8e573d:0x867869;
    let last;
    for(let j=0;j<rows;j++){
      const reach=x+dir*w*(1-.83*j/rows)*(.66+rand()*.4);
      const a=y+j*dy,b=a+dy;
      const chip=Math.min(w*.09,.033+r()*.126);
      const point=(u,Y,d)=>p(reach+dir*u,Y,v+d);
      const cut=(Y,top)=>{
        const shear=masonry?0:(top?.5:-.5)*chip;
        return [p(x,Y,v),point(-chip+shear,Y,0),point(shear,Y,.055+.047*r()),
                point(shear-.056,Y,.29),p(x,Y,v+.29)];
      };
      const bottom=cut(a,false),top=cut(b,true);
      // The visible face and backing are joined by a chipped arris.
      for(let i=0;i<4;i++)quad(bottom[i],bottom[i+1],top[i+1],top[i],
        i===0?k:i===3?0x594e45:i===1?core:0x6a5241);
      if(last){
        for(let i=1;i<3;i++)quad(last[i],bottom[i],bottom[i+1],last[i+1],0x897461);
      }
      if(near&&r()<.32&&Math.abs(reach-x)>.24){
        const P=point(-.19,a+.016,0),Q=point(-chip,a+.017,-.071);
        const R=point(-.08,b-.016,-.028),S=point(-.19,b-.018,0);
        quad(P,Q,R,S,masonry?0x965136:0x918475);
        tri(Q,R,point(-chip,b-.03,.042),core);
      }
      last=top;
    }
    quad(last[0],last[1],last[3],last[4],0x897461);
    tri(last[1],last[2],last[3],core);
    if(!masonry&&near&&r()<.37){
      for(const d of [.24,.46]){
        const u=x+dir*w*d;
        const t=y+h*(1-d*.61);
        const elbow=p(u,t,v+.11);
        rod(p(u,y,v+.118),elbow,.026,rust,3);
        rod(elbow,p(u+dir*.24,t+.21+r()*.37,v-.14),.025,rust,3);
      }
    }
  }

  // A segmented arch has wedge-shaped voussoirs, a recessed soffit and a
  // heavier central keystone. The inset frame follows the masonry curve.
  function brickArch({p,b},half,y,framed) {
    const n=framed?9:5;
    const pos=(t,h,d)=>p((half+h*.53)*t,y+.061+h-.35*t*t,d);
    for(let i=0;i<n;i++){
      const a=2*i/n-1,c=2*(i+1)/n-1,key=i===(n-1)/2;
      const v=key?-.375:-.304;
      const h=key?.404:.255;
      const tint=key?0xbeaa91:i%2?0xa38c71:0x867361;
      quad(pos(a,0,v),pos(c,0,v),pos(c,h,v),pos(a,h,v),tint);
      quad(pos(a,0,v),pos(c,0,v),pos(c,0,.12),pos(a,0,.12),0x726050);
      quad(pos(a,h,v),pos(c,h,v),pos(c,h,.01),pos(a,h,.01),tint);
      if(key){
        for(const t of [a,c])quad(pos(t,0,v),pos(t,h,v),pos(t,h,.02),pos(t,0,.02),0x8e755f);
      }
    }
    if(framed)for(const d of [-1,1]) {
      b(d*(half+.07),y-.358,-.15,.297,.178,.354,0xaf9270);
      b(d*(half-.21),.725,-.19,.176,.263,.295,0x85705e);
    }
  }

  function windowBay(wall,w,H,style,k,damage,detail) {
    const {b,line,p,panel}=wall;
    const brick=style==='brick', deco=style==='deco', mill=style==='mill';
    const sill=brick?.89:deco?.71:mill?.95:.31, hi=H-(brick?.62:.39);
    const a=w/2, half=a-(brick?.74:deco?.56:.19), trim=deco?plaster:iron;
    const blasted=rand()<damage*.53;
    if(blasted){
      tooth(wall,-a,.12,-.09,1,.4+rand()*(a-.4),sill+rand()*1.14,k);
      if(rand()<.68) tooth(wall,a,.12,-.09,-1,.86,.54+rand()*1.24,k);
      if(rand()<.74) line([a-.09,H-.18,0],[.25,H-.26-rand()*1.7,-.29],.053,iron);
      return;
    }
    // Solid piers and recessed glazing give the deep masonry openings weight.
    b(0,sill*.5,0,w,sill,.39,k);
    b(0,(hi+H)*.5,0,w,H-hi,.4,k);
    for(const dir of [-1,1]) {
      b(dir*(a+half)*.5,(hi+sill)/2,0,a-half,hi-sill,.38,k);
      if(detail) b(dir*half,(hi+sill)/2,.046,.069,hi-sill,.13,trim);
    }
    if(brick) {
      brickArch(wall,half,hi,detail);
    } else if(deco) {
      b(-a+.22,H/2,-.25,.46,H,.41,plaster);
      b(-a+.22,H/2,-.48,.21,H,.11,0x9b947d);
      b(0,.27,-.206,half*2,.52,.06,0x486063);
    }
    if(style!=='office'||detail) b(0,sill,-.14,half*2+.28,.116,.42,brick?plaster:trim);
    const panes=(style==='office'||mill)?3:2;
    for(let j=0;j<panes;j++){
      const l=-half+j*2*half/panes, r=l+2*half/panes;
      if(j) b(l,(hi+sill)*.5,.049,.067,hi-sill,.131,iron);
      windowGlass(wall,l,r,sill,hi,damage);
    }
    if(!detail) return;
    b(0,hi-.51,.049,2*half,.061,.13,iron);
    if(mill) b(0,sill+.7,.043,2*half,.05,.11,iron);
    const condition=rand();
    if(condition<.24) {
      // Bent venetian blinds.
      for(let j=0;j<8;j++)
        panel(-half,half,hi-.1-j*.114,hi-.017-j*.114,.24+j*.006,j<5?0x797265:0x56514a);
    } else if(condition<.34) {
      // One hanging curtain, torn and gathered at its lower corner.
      for(let j=0;j<9;j++){
        const point=(i,bottom)=>p(-half+i*.14+bottom*.33,
          bottom?sill+.15+Math.sin(i*.92)*.26:hi,.255+Math.cos(i*2.7)*.09-bottom*.22);
        quad(point(j,0),point(j+1,0),point(j+1,1),point(j,1),cloth+0x938872);
      }
    } else if(condition<.47 && sill>.6) {
      b(.27,sill+.17,-.28,.94,.46,.58,zinc);
      for(let j=0;j<6;j++) panel(-.1,.41,sill+j*.06,sill+j*.06+.029,-.577,soot);
      cable(p(.68,sill,-.46),p(.83,.13,-.21),.35,.012);
    }
  }

  // Painted capitals on fascias and vitreous enamel signs. The strokes use
  // wall coordinates, so the lettering still reads from either pavement.
  const strokes={
    A:'003960 1454', B:'000959686554045463615000', C:'6859190801105061',
    D:'00093968513000', E:'69090060 0454', F:'000969 0454', G:'681909011050616434',
    H:'0009 0464 6069', I:'0900', J:'6961501002', K:'0009 690360',
    L:'090060', M:'0009346960', N:'00096069', O:'195968615010010819',
    P:'00095968655404', R:'00095968655404 3460', S:'685919080615546361501001',
    T:'0969 3930', U:'090110506169', V:'093069', W:'0910345069',
    X:'0960 0069', Y:'093469 3430', Z:'690060 0969',
    '0':'195968615010010819','1':'173930 1050','2':'08195968650060','7':'096920'
  };
  const enamel=0x5edcf91,cream=0x5f3e7c9,brass=0x5bf9052,green=0x32d5046;
  function lettering(wall,name,u,y,v,width,h,color=cream,tilt=0) {
    const advance=c=>c==='I'?3:c===' '?4:8.6;
    const run=[...name].reduce((l,c)=>l+advance(c),0)-2.6;
    const xScale=Math.min((width-.16*h)/run,h*.123);
    const point=(x,Y)=>wall.p(u+wall.read*(x-Y*tilt),y+Y+x*tilt,v);
    let at=-run*.5;
    for(const c of name){
      if(c!==' ')for(const path of strokes[c].split(' ')){
        for(let j=2;j<path.length;j+=2){
          const x=(+path[j-2]+at)*xScale, a=(path[j-1]-4.5)*h/9;
          const X=(+path[j]+at)*xScale, A=(path[j+1]-4.5)*h/9;
          const s=.072*h/Math.hypot(X-x,A-a), dx=(X-x)*s,dy=(A-a)*s;
          quad(point(x-dx-dy,a-dy+dx),point(X+dx-dy,A+dy+dx),
               point(X+dx+dy,A+dy-dx),point(x-dx+dy,a-dy-dx),color);
        }
      }
      at+=advance(c);
    }
  }

  function print(wall,id,u,y,v,w,tint=0xdccbb2) {
    const a=wall.read*w/2, d=w/2,p=wall.p;
    g.card(p(u-a,y-d,v),p(u+a,y-d,v),p(u+a,y+d,v),p(u-a,y+d,v),id,tint);
  }

  function clockFace(wall,u,y,v,r) {
    const {p,line}=wall;
    const at=(t,l,d=0)=>p(u+wall.read*r*l*Math.sin(t),y+r*l*Math.cos(t),v-d*r);
    rod(p(u,y,v+.21),p(u,y,v),r*1.1,iron,32);
    for(let i=0;i<32;i++){
      const a=i*Math.PI/16,b=(i+1)*Math.PI/16;
      quad(at(a,1.1),at(a,.97),at(b,.97),at(b,1.1),brass);
      tri(at(a,.97),at(b,.97),p(u,y,v),0x5d1b480);
    }
    for(let i=0;i<12;i++){
      const t=i*Math.PI/6;
      rod(at(t,.87,.014),at(t,i%3?.73:.61,.014),r*(i%3?.028:.049),iron,5);
    }
    rod(at(.75,-.13,.027),at(.75,.54,.027),r*.062,iron,5);
    rod(at(2.31,-.17,.055),at(2.31,.84,.055),r*.036,iron,5);
    line([u,y,v],[u,y,v-r*.11],r*.087,rust,9);
  }

  // The trade in each bay is fixed rather than picked independently. Several
  // businesses occupy pairs of bays with a common canopy, doorway and sign.
  function storefront(wall,w,H,k,trade) {
    const {b,p,panel,line,read}=wall;
    if(['cinema','boxoffice','metro','tickets','clinic','aid'].includes(trade))return;
    const h=H-.81, a=w/2-.2;
    const r=randomStream(Math.round((p(0,0,0)[2]+143)*811));
    const paint={cinema:0x3762820,boxoffice:0x3762820,hotel:0x32b4542,
      clinic:0x32a625f,aid:0x32a625f,pharmacy:green,bread:0x37a3625,
      news:0x3335455,cafe:0x3384d42,metro:0x3235153,tickets:0x3235153,
      market:0x369381e,laundry:0x3356070,garage:0x350554f,bank:0x33d453e}[trade]||iron;
    const title={bank:'BANK',cafe:'CAFE',bread:'BREAD',laundry:'LAUNDRY',
      tickets:'TICKETS',metro:'NORTH',hotel:'LOBBY',pharmacy:'PHARMACY',
      news:'NEWS',clinic:'CLINIC',market:'MARKET',garage:'SERVICE'}[trade];
    const door=['hotel','bank','cinema','metro','clinic'].includes(trade);
    const store=['bread','cafe','news','market','pharmacy','aid','laundry'].includes(trade);
    const shutter=['garage','shut','broken'].includes(trade);
    const counter=trade==='tickets'||trade==='boxoffice';

    // Soot-stained recess, deep cornice and stone door jambs.
    b(0,.026,2.4,w,.12,5.48,0x645e51);
    b(0,h/2,3.83,w,h,.14,0x211f1a);
    b(0,H-.41,-.09,w-.044,.803,.54,paint);
    b(0,h,-.26,w,.084,.5,zinc);
    b(0,H-.083,-.24,w,.106,.47,iron);
    for(const s of [-1,1]){
      b(a*s,h/2,.055,.39,h,.69,k);
      b(a*s,.34,-.03,.451,.67,.67,0x766858);
      b(a*s,h-.13,-.09,.44,.28,.59,0x9d8e76);
      if(door||store||counter)b((a-.21)*s,h/2,.093,.092,h,.238,paint);
    }
    if(trade==='market'||trade==='news'){
      const tilt=trade==='news'?-.071:.13;
      const c=trade==='news'?0x33e534d:wood+0x5c3828;
      b(0,H-.51,-.49,w-.37,.69,.15,c,tilt);
      lettering(wall,title,0,H-.53,-.581,w-.85,.41,cream,tilt*read);
      line([a-.47,H-.12,-.19],[a-.47,H-.58,-.54],.035,iron);
    }else if(title){
      lettering(wall,title,trade==='tickets'?-.14:0,H-.419,-.375,w-.89,.427,enamel);
      if(title.length<=5&&trade!=='metro'&&trade!=='bank')for(const d of [-1,1]) {
        b(d*(a-.136),H-.418,-.376,.138,.136,.047,brass,.785);
      }
    }
    if(shutter) {
      // Rolled steel doors buckle into the room under the fallen lintel.
      const bend=trade==='broken'?1.31:.12, n=Math.round(h/.141);
      const rib=(j,t)=>p(t*(a-.2),h-j*(h-.15)/n+bend*(j/n)**3*(1-t*t),
        .024+(j%2)*.044+bend*(j/n)**2*(1-t*t));
      for(let j=0;j<n;j++){
        for(let l=-2;l<2;l++)quad(rib(j,l/2),rib(j,(l+1)/2),
          rib(j+1,(l+1)/2),rib(j+1,l/2),j%2?0x36f7169:0x3494e48);
      }
      for(let i=-2;i<2;i++)rod(rib(n,i/2),rib(n,(i+1)/2),.074,iron,4);
      if(trade==='shut'){
        print(wall,50,-.56,1.52,-.003,.51);
        print(wall,48,-.17,1.24,-.02,.37,0xb7ae89);
      }
    } else if(door) {
      // A stepped threshold and brass-framed leaves, with one door ajar.
      const d=trade==='metro'?1.37:1.04;
      for(let j=0;j<2;j++)b(0,.085+.101*j,-.45+j*.39,2*d+.38,.166,.63,0x857a66);
      b(0,.14,1.19,2*d+.33,.258,1.71,0x594b3d);
      b(0,h-.238,.49,2*d,.36,.15,glass+0x29302e);
      b(0,h-.469,.48,2*d,.14,.29,paint);
      for(const s of [-1,1]){
        b(s*d,h/2,.41,.136,h,.35,paint);
        b(s*(d+a-.2)/2,h/2,.25,a-d-.2,h,.42,k);
        const swing=s<0?.02:.82+r()*.61;
        const leaf=(t,y)=>p(s*d*(1-t*Math.cos(swing)),y,.5+t*d*Math.sin(swing));
        const top=h-.53;
        for(const y of [.34,.59,top])rod(leaf(0,y),leaf(1,y),.068,paint,4);
        for(const t of [0,.946])rod(leaf(t,.34),leaf(t,top),.064,paint,4);
        quad(leaf(0,.34),leaf(.94,.34),leaf(.94,.59),leaf(0,.59),brass);
        const key=glass+0x293735;
        tri(leaf(0,top),leaf(.96,top),leaf(0,top-.63),key);
        tri(leaf(.96,top),leaf(.96,.61),leaf(.53,.61),key);
        rod(leaf(.86,.95),leaf(.86,1.41),.039,brass,7);
      }
      if(trade==='metro'||trade==='clinic'){
        b(0,1.32,2.64,.98,2.33,.16,iron);
        print(wall,trade==='metro'?51:48,0,1.56,2.539,.86);
      }
      if(trade==='hotel'){
        b(0,.65,2.77,2.65,1.13,.79,wood+0x643a2a);
        b(0,1.21,2.77,2.91,.083,.9,0xafa181);
        clockFace(wall,.12,1.98,3.68,.37);
      }
    } else if(counter) {
      const booth=trade==='boxoffice', width=booth?1.54:2.7;
      const v=booth?-.64:.073;
      b(0,.59,v+.69,width,1.1,1.39,paint);
      b(0,1.14,v+.69,width+.22,.094,1.62,0x987749);
      b(0,2.32,v+.65,width+.21,.32,1.59,paint);
      b(0,2.47,v+.61,width+.29,.079,1.71,brass);
      for(const s of [-1,1]){
        const u=s*(width*.5-.05);
        b(u,1.66,v,.083,1.09,.081,brass);
        b(u,1.66,v+.67,.047,1.09,1.27,glass+0x273335);
      }
      for(let i=-2;i<=2;i++)b(i*width*.16,1.81,v,.039,.71,.043,zinc);
      panel(-width*.5,width*.5,1.51,2.21,v+.059,glass+0x273335);
      if(booth)lettering(wall,'TICKETS',0,2.31,v-.161,1.42,.19,cream);
      else {
        b(0,1.63,2.16,1.97,1.99,.23,iron);
        print(wall,51,0,1.73,2.017,1.37);
      }
    } else {
      const height=h-.47;
      for(let j=-1;j<2;j++){
        const c=j*(a-.2)*2/3,l=c-(a-.2)/3,t=c+(a-.2)/3;
        b(t,height*.5,.034,.053,height,.158,zinc);
        if(!store||r()<.36) {
          const key=glass+0x394244;
          tri(p(l,height,.054),p(t,height,.054),p(l,height-r()*.97,.073),key);
          tri(p(t,.34,.044),p(t,.49+r()*.54,.044),p(t-.52,.34,.044),key);
        }
        panel(l,t,height,h,.16,glass+0x1e2c29);
      }
      b(0,height,.04,a*2,.071,.18,paint);
      b(0,.224,0,a*2,.42,.3,k);
      b(0,.456,-.09,a*2,.094,.47,zinc);
      if(store) display(wall,trade,r);
      else {
        // Split boarding over a gutted shop, notched out at one corner.
        for(let j=0;j<5;j++){
          const length=(2*a-.22)*(j===2?.52:1);
          b((length+.22)*.5-a,.51+j*.36,-.21-j*.067,length,.23+r()*.09,.056,
             wood+pickWood(r),r()*.32-.14);
        }
        b(.64,1.32,-.56,.19,2.57,.14,wood+0x70634d,-.46);
      }
    }
    if(trade==='cafe'||trade==='bread'||trade==='market'){
      const d=trade==='cafe'?.64:.23;
      const pt=(j,t)=>p(a*(j/7-1),h+.09-t*(.29+d*(j/14)**3)+.043*Math.cos(j*Math.PI),
          -.26-.91*t);
      for(let j=0;j<14;j++){
        if(j===11)continue;
        const k=cloth+(j%4<2?(trade==='cafe'?0x375146:0x963c28):0xc6b68f);
        quad(pt(j,0),pt(j+1,0),pt(j+1,1),pt(j,1),k);
        const e=pt(j,1), f=pt(j+1,1);
        quad(e,f,[f[0],f[1]-.14,f[2]],[e[0],e[1]-.13-r()*.25,e[2]],k);
      }
      for(const j of [0,14])rod(pt(j,1),p(j?a:-a,h-.94,-.15),.041,iron,4);
    }
    if(r()<.34){
      b(-a,1.52,-.38,.35,.55,.26,metal+0x746e5b);
      for(let j=0;j<3;j++)line([-a-.11+j*.09,1.32,-.43],[-a-.11+j*.09,.11,-.39],.022,rust);
      panel(-a-.12,-a+.12,1.51,1.68,-.52,0xbd863f);
    }
  }
  const pickWood=r=>[0x795b43,0x8c785a,0x5a493d,0x4f3f2a][Math.floor(r()*4)];

  function display(wall,trade,r) {
    const {b,p,line}=wall;
    if(trade==='laundry'){
      for(let j=0;j<5;j++){
        const u=j%3*.91-.91,y=j<3?.69:1.67;
        b(u,y,.96,.89,.97,1.09,0x79d9a83);
        b(u,y+.36,.394,.8,.149,.054,iron);
        for(const [d,z,k] of [[.33,.38,zinc],[.27,.33,iron],[.22,.327,glass+0x3c4141]]){
          const pt=t=>p(u+d*Math.sin(t),y-.063+d*Math.cos(t),z);
          for(let i=0;i<16;i++)tri(p(u,y-.063,z),pt(i*Math.PI/8),pt((i+1)*Math.PI/8),k);
        }
      }
      return;
    }
    if(trade==='cafe'){
      b(0,.59,1.66,3.23,1,.65,wood+0x62442d);
      b(0,1.11,1.66,3.31,.11,.73,0x907453);
      for(const u of [-.94,0,.94]){
        line([u,.12,1],[u,.72,1],.093,iron,7);
        line([u,.72,1],[u,.83,1],.293,0x3793227,12);
        for(let i=0;i<12;i++)tri(p(u,.83,1),p(u+.293*Math.cos(i*.524),.83,1+.293*Math.sin(i*.524)),
          p(u+.293*Math.cos((i+1)*.524),.83,1+.293*Math.sin((i+1)*.524)),0x3793227);
        line([u,2.16,1.63],[u,2.98,1.63],.033,iron);
        line([u,2.01,1.63],[u,2.19,1.63],.194,brass,9);
      }
      return;
    }
    const news=trade==='news', medical=trade==='pharmacy'||trade==='aid';
    for(let i=0;i<2;i++){
      const u=i?-.79:.79;
      const d=i?.73:1.21;
      b(u,1.09,d+.23,1.47,2,.079,wood+0x402f24);
      for(const s of [-1,1])b(u+s*.71,1.09,d,.091,2,.54,wood+0x836043);
      for(let j=0;j<4;j++){
        const y=.43+.51*j;
        b(u,y,d,1.45,.07,.53,wood+0x8d7355);
        if(news&&j<3){
          for(let l=-1;l<=1;l++)print(wall,l<1?50:48,u+l*.42,y+.26,d-.16,.39);
        } else if(medical) {
          for(let l=-3;l<=3;l++){
            if(r()<.38)continue;
            const h=.14+r()*.21;
            b(u+l*.18,y+.035+h*.5,d-.11,.14,h,.2,r()>.28?0xb7b8a4:0x527576);
          }
        } else if(j<3){
          for(let s=0;s<3;s++)b(u,y+.09+.106*s,d-.21,1.37,.093,.093,wood+pickWood(r));
        }
      }
    }
    if(medical) {
      b(.74,1.24,-.013,.84,.84,.078,0xd7cfba);
      b(.74,1.24,-.061,.67,.19,.037,0x5a82f21);
      b(.74,1.24,-.066,.19,.67,.038,0x5a82f21);
    }
  }

  // A dropped floor. A coarse diagonal rupture through the bay is exposed
  // in section. The edge of the pour, steel cage and spalled underside have
  // separate profiles and are visible from the street below.
  function slabEdge(wall,w,cut,drop,reach,k,detail) {
    const {p}=wall,N=detail?12:7;
    const r=weatherAt(p(.12,.07,cut));
    const pivot=.18+r()*.61,dir=r()>.5?1:-1;
    const damage=drop<.55?.41:.87,depth=reach-cut;
    let last,lastBar;
    for(let j=0;j<=N;j++){
      const t=j/N,u=w*(t-.5);
      const delta=Math.abs(t-pivot);
      const d=cut+.17+.39*r()+Math.max(0,.63-delta)*damage*1.63;
      const h=drop*(dir===1?1-.69*t:.21+.79*t)+.18*r();
      const depthBreak=d+(reach-d)*(.3+.23*t);
      const row=[p(u,.14,reach),p(u,.12-h*.37,depthBreak),
        p(u,.13-h,d+.14*r()),p(u,.061-h,d-.14*r()),p(u,-.07-h,d+.15*r()),
        p(u,-.164-h,d+.28*r()),p(u,-.177-h*.37,depthBreak),p(u,-.14,reach)];
      if(j){
        for(let a=0;a<7;a++){
          const tint=a===2?0xb7a890:a===3?0x6b5b4c:a===4?0x857264:a===6?0x635a51:k;
          quad(last[a],last[a+1],row[a+1],row[a],tint);
        }
      }
      if(!j||j===N){
        quad(row[0],row[1],row[6],row[7],k);
        quad(row[1],row[2],row[5],row[6],k);
        quad(row[2],row[3],row[4],row[5],k);
      }
      if(detail&&j%2===1){
        const start=p(u,-h,d+.13),bent=p(u+.09,-h-.16,d-.29);
        rod(start,bent,.027,rust,4);
        rod(bent,p(u+.23*r(),-h-.24-r()*.81,d-.56-r()*.35),.022,iron,3);
        if(lastBar&&r()<.76)rod(lastBar,bent,.024,rust,3);
        lastBar=bent;
      }
      last=row;
    }
    // A cross member and the jacking bracket remain behind a torn edge.
    if(detail&&depth>1.3&&r()<.69){
      const q=p(-w*.5,-.043,reach),end=p(w*.47,-.44-r()*.75,reach-.25);
      rod(q,end,.138,rust,4);
      if(r()<.51)cable(q,end,.43+r()*1.28,.031,iron);
    }
  }

  function escape(wall,H,top) {
    const {b,line,p}=wall;
    // The bottom flight has pulled away from its landing.
    for(let f=1;f<=top;f++) {
      const y=f*H, dir=f%2?1:-1, fall=f===1?.59:0;
      const at=(t,v,lift=0)=>[dir*(1.9-t*3.8),y-t*(H-fall)+lift,v];
      for(const v of [-1.22,-.37]) {
        line(at(0,v),at(1,v),.078,rust);
        line(at(0,v,1),at(1,v,1),.033,iron);
        for(let j=0;j<=8;j++)line(at(j/8,v),at(j/8,v,1),.023,iron);
      }
      for(let j=0;j<18;j++){
        if((f===1 && j>12) || (f===2 && j===11)) continue;
        b(...at(j/18,-.79),.24,.052,.86,j%3?iron:rust);
      }
      b(dir*2.52,y,-.6,1.31,.117,1.27,rust);
      for(const u of [1.93,3.12]) {
        line([dir*u,y,-1.23],[dir*u,y-1.42,.09],.053,iron);
        line([dir*u,y,-1.23],[dir*u,y+1,-1.23],.047,iron);
      }
      for(let j=0;j<3;j++){
        b(dir*2.52,y+.33+j*.33,-1.23,1.25,.04,.04,iron);
        b(dir*3.12,y+.33+j*.33,-.62,.04,.04,1.25,iron);
      }
      if(f===1) cable(p(-2,.68,-1.17),p(-1.35,1.91,-.43),.53);
    }
  }

  function blade(wall,hotel) {
    const {b,p,line}=wall;
    // Steel backing with a failed lower bracket; the face is out of plumb.
    const bottom=hotel?4.7:3.98, height=hotel?6.65:1.55;
    const paint=metal+(hotel?0x97392a:0x326255);
    const pt=(x,y)=>p(-1.32+x+(y-height)*.054,bottom+y,-.173);
    const mark=(x,y,w,h,k)=>box(...pt(x,y),w,h,.09,k,0,0,-.054);
    b(-1.32-.027*height,bottom+height/2,0,1.25,height,.3,paint,-.054);
    for(const s of [-1,1]) mark(.585*s,height/2,.055,height,plaster);
    for(const y of [.09,height-.09])mark(0,y,1.18,.05,zinc);
    if(hotel) {
      // H O T E L, with a missing return on the second neon channel.
      const k=metal+0xe0c897;
      for(let i=0;i<5;i++){
        const y=height-.86-i*1.22;
        if(i!==2)mark(-.307,y,.107,.949,k);
        if(i<2)mark(.307,y,.107,i?.73:.949,k);
        if(i===2)mark(0,y,.098,.95,k);
        if(i===0||i===3)mark(0,y,.63,.1,k);
        if(i===1||i>2)mark(0,y-.415,.69,.109,k);
        if(i>0&&i!==4)mark(0,y+.42,.69,.107,k);
      }
      cable(pt(.46,.19),pt(-.1,1.96),1.32,.031,iron);
    } else {
      mark(0,.775,.27,.99,plaster);
      mark(0,.775,.96,.27,plaster);
    }
    for(const y of [height-.35,height*.44]){
      b(-.56,bottom+y,0,1.08,.14,.12,rust);
      line([-.95,bottom+y,0],[0,bottom+y+.57,0],.066,iron);
    }
  }

  function tank(X,Y,Z) {
    // Rooftop cistern with cladding, steel hoops and an exposed trestle.
    const at=(a,h,r)=>[X+Math.cos(a)*r,Y+h,Z+Math.sin(a)*r];
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4;
      rod(at(a,0,1.59),at(a,2.7,1.19),.089,iron);
      rod(at(a,0,1.59),at(a+.785,2.7,1.19),.055,rust);
      rod(at(a,1.07,1.43),at(a+.785,1.07,1.43),.053,iron);
    }
    for(let j=0;j<26;j++) {
      const a=j*2*Math.PI/26,b=(j+1)*2*Math.PI/26;
      const k=wood+pick([0x704d37,0x7e5439,0x5b412f]);
      quad(at(a,2.65,1.73),at(b,2.65,1.73),at(b,6.42,1.73),at(a,6.42,1.73),k);
      tri(at(a,6.44,1.91),at(b,6.44,1.91),at(a,7.53,0),iron);
      tri(at(a,2.65,1.73),at(b,2.65,1.73),at(a,2.65,0),iron);
    }
    for(const y of [2.67,3.3,4.4,5.63,6.36])
      rod([X,Y+y,Z],[X,Y+y+.087,Z],1.759,iron,26);
    for(const sign of [-1,1])
      rod([X+.26*sign,Y,Z+1.89],[X+.26*sign,Y+6.84,Z+1.89],.04,rust);
    for(let j=0;j<18;j++)box(X,Y+j*.37,Z+1.89,.59,.05,.06,iron);
  }

  function relay(X,Y,Z,h) {
    const pt=(i,t)=>[X+(1.13-.94*t)*Math.cos(i*2.094)+t*.78,Y+t*h,Z+(1.13-.94*t)*Math.sin(i*2.094)];
    for(let i=0;i<3;i++) {
      rod(pt(i,0),pt(i,1),.074,iron);
      rod(pt(i,.82),pt(i,-.01).map((v,j)=>j===1?v:v+5*Math.sin(i*2.094+j)),.024,iron,3);
      for(let j=0;j<9;j++) {
        rod(pt(i,j/9),pt(i+1,(j+1)/9),.041,rust,3);
        rod(pt(i,j/9),pt(i+1,j/9),.049,iron,3);
      }
      box(...pt(i,.76),.47,1.74,.34,zinc,.06,.47*i,-.083);
    }
    rod(pt(0,1),pt(0,1.24),.049,iron);
  }

  function truss(wall,w,h,panels) {
    const {line}=wall;
    const step=w/panels;
    for(const v of [-.21,.21]) {
      for(const y of [0,h])line([0,y,v],[w,y,v],.085,iron);
      for(let j=0;j<panels;j++){
        const y=j%2?h:0;
        line([j*step,y,v],[(j+1)*step,h-y,v],.047,rust);
        if(v>0)line([j*step,y,-v],[j*step,y,v],.047,iron);
      }
    }
  }

  // Each pair gives the number of unbroken storeys at the street and at
  // the core. Rupture steps back as it rises, forming a diagonal scar.
  function block(side,edge,start,W,H,style,k,section,tenants) {
    const n=section.length, depth=W*3, mid=depth*.57;
    const x=v=>side*(edge+v),z=u=>start-u*W;
    const slab=pick([0x918673,0x776b5e,0x979085,0x68635d]);
    const front=(i,y)=>frame(x(0),y,z(i),side);
    const close=start>-55, old=style==='brick'||style==='mill';
    const normal=[-side,0,0];
    const endHeight=(i,j)=>Math.round(section[i][0]+j/2*(section[i][1]-section[i][0]));
    for(let i=0;i<n;i++) {
      const [whole,rear]=section[i], U=i+.5, Z=z(U);
      const erosion=randomStream(Math.round((Z+123.4)*5194));
      const detail=close||i===0;
      const damage=whole===rear?.43:.82;
      // Back masonry and a darkened inner stairwell, visible through shell.
      box(x(depth),H*rear*.5,Z,.27,rear*H,W,k);
      box(x(depth-.17),H*rear*.5,Z,.12,rear*H,W,soot);
      if(i===n-1||section[i+1][1]<rear){
        const base=(i===n-1?rear:section[i+1][1])*H;
        if(base<rear*H) box(x(mid+1.5),(base+rear*H)/2,z(i+1),3,rear*H-base,.28,k);
      }
      for(let f=0;f<=rear;f++){
        const y=f*H, wall=front(U,y);
        const broken=f>whole;
        const cut=broken?(f-whole-1)/(rear-whole)*mid+.21:0;
        const reach=broken?Math.min(mid+1,cut+2.86):0;
        if(f) {
          box(x((reach+depth)/2),y,Z,depth-reach,.272,W,slab);
          if(broken) {
            if(f===whole+1&&i%3===1&&style!=='mill'){
              failure(wall,W,H,reach,1.52+erosion()*1.37,Math.round(Z*121));
            } else slabEdge(wall,W,cut,rand()*1.23+.16,reach,slab,detail);
            if(f===whole+1||f===rear) {
              // Piles sitting just behind the broken edge.
              for(let j=0;j<9;j++)
                spall(wall,(erosion()-.5)*W*.89,.21,reach+erosion()*.92,
                  .16+erosion()*.67,erosion,j%3?k:slab);
            }
          }
        }
        if(f===rear)break;
        const exposed=f>=whole;
        if(!exposed) {
          if(f===0){
            storefront(wall,W,H,k,tenants[i]);
            if(tenants[i]==='clinic')lettering(wall,'CLINIC',0,H-.422,-.272,W-.934,.438,enamel);
            if(tenants[i]==='metro')lettering(wall,'NORTH',0,H-.422,-.272,W-.934,.438,enamel);
          }
          else windowBay(wall,W,H,style,k,damage,detail);
          // Pillars and belts read differently on the continuous curtain wall.
          wall.b(-W/2,H/2,-.024,.34,H,.48,old?k:slab);
          if(style==='office') {
            wall.b(-W/2,H/2,-.29,.17,H,.24,metal+0x597073);
            wall.b(0,.15,-.25,W,.37,.14,metal+0x475550);
          }
        } else {
          const toe=cut+.19;
          if(f===whole){
            if(old)parapet(wall,W,.83+erosion()*1.23,k,erosion,i%2?0:-1);
            else tooth(wall,-W/2,.12,-.07,1,W*(.33+erosion()*.53),H*.49,k);
            pier(wall,-W*.41,toe,H*(.31+erosion()*.37),erosion);
            for(let j=0;j<10;j++)
              spall(wall,(erosion()-.5)*W*.94,.184,erosion()*.87,.13+erosion()*.47,erosion,j%2?k:slab);
          }
          // Open rooms with partly demolished returns.
          if(detail && rand()<.63)
            tooth(frame(x(reach),y,z(i),side,-1),0,.12,.02,1,1.58,H*.74,k);
          if(rand()<.43) {
            const a=wall.p(-W*.46,.2,reach+.43), b=wall.p(W*.29,H-.11,reach+.2);
            rod(a,b,.136,rust,4);
            rod([a[0],a[1],a[2]+.16],[b[0],b[1],b[2]+.16],.074,iron,4);
          }
        }

        // Interior partitions and shafts support the remaining back floors.
        if(i>0) box(x(depth*.78),y+H*.5,z(i),depth*.44,H,.23,pick([soot,0x51483e,k]));
        if(!exposed||i%2===0) {
          const d=exposed?depth*.78:depth*.55;
          box(x(d),y+H*.5,Z-.39,.22,H,W-.78,0x38332e);
        }
        wall.b(-W*.5,H/2,mid,.39,H,.41,slab);
        wall.b(0,H-.29,mid,W,.33,.41,0x554d42);

        // Windowed returns on both corners prevent blank party walls when
        // looking back along the route. An open end exposes the cross section.
        if(!i||i===n-1) {
          const end=i===0?1:-1;
          const Z0=i===0?start:z(n);
          for(let j=0;j<3;j++){
            const root=frame(x((j+.5)*W),y,Z0,side,end);
            const levels=endHeight(i,j);
            if(f<levels){
              windowBay(root,W,H,style,k,damage,close&&j===0);
              root.b(-W/2+.055,H*.5,0,.39,H,.51,slab);
            } else if(f===levels && j>0) {
              tooth(root,W*.5,.08,-.09,-1,W*.84,H*.69,k);
            }
          }
        }
      }

      // Cornices end abruptly at the missing bays.
      const roof=whole*H;
      const cap=front(U,roof);
      if(whole===rear) {
        if(i%2===0)parapet(cap,W,1.26,k,erosion,i?0:-1);
        else{
          cap.b(0,.27,0,W,.65,.29,k);
          cap.b(0,.64,-.04,W,.14,.53,slab);
        }
        if(old) {
          cap.b(0,-.17,-.22,W,.22,.46,plaster);
          for(let j=-2;j<=2;j++) cap.b(j*W/5,-.4,-.23,.18,.26,.27,slab);
        }
      }
      if(whole!==rear&&i%2===0) {
        const d=mid+1.38;
        const top=frame(x(d),rear*H,Z,side);
        parapet(top,W,1.44+erosion()*1.25,old?k:slab,erosion,i%3?-1:1);
        pier(top,.41*W,.13,1.72+erosion()*1.93,erosion);
      }
      if((whole!==rear&&i%2===0)||i===1) {
        const h=1.36+rand()*Math.min(4,roof*.45);
        grow(cap.p(W*.28,.14,-.38),normal,h);
        if(i===0&&close)grow(cap.p(W*.28-.31,.13,-.39),normal,h*.64);
      }
      if(detail&&i%2===0&&whole>1) {
        const high=roof-.39;
        const a=front(i,0);
        a.line([.16,.41,-.49],[.16,high,-.49],.093,rust,7);
        a.line([.16,.41,-.49],[.16,.15,-.79],.098,iron,7);
        a.line([.16,high,-.49],[.16,high+.32,.1],.103,rust,7);
        for(let j=.84;j<high;j+=1.84)a.b(.16,j,-.334,.23,.093,.54,iron);
        const drop=rand()*4+1;
        cable(a.p(-.04,high,-.46),a.p(.66,high-drop,-.61),.38);
        cable(a.p(.66,high-drop,-.61),a.p(W*.93,high-1.6,-.33),.65,.016);
      }
      if(detail&&i%3===1){
        const a=front(U,H);
        a.b(-.54,.21,-.37,1.58,.33,.54,0x714939);
        a.b(-.54,.39,-.37,1.68,.083,.62,0x977153);
        grow(a.p(-.95,.41,-.68),normal,2.38);
        grow(a.p(-.39,.4,-.68),normal,1.09);
      }
    }
  }

  // Distinct silhouettes on opposite sides of the street. Beyond the mill
  // the west lot is set back to accommodate the moored dirigible.
  const red=0xa844e3c, kiln=0xa704933, pale=0xbaa886;
  block(-1,10.48,17,3.54,3.42,'office',0x535f5b,[[10,10],[9,11],[5,9],[7,10],[8,8]],
    'board shut broken news board'.split(' '));
  block(-1,10.67,-2,3.67,3.38,'brick',red,[[9,9],[9,9],[6,8],[2,5]],
    'broken shut pharmacy board'.split(' '));
  block(-1,10.38,-18,4.35,4.16,'mill',kiln,[[2,2],[1,2],[1,1],[1,2]],
    'clinic aid board shut'.split(' '));
  block(-1,12.76,-38,3.72,3.48,'office',0x455754,[[2,4],[5,9],[6,11],[9,14],[12,14],[14,14]],
    'broken news market broken board cafe'.split(' '));
  block(-1,10.53,-63,3.56,3.38,'brick',0xa895d48,[[6,9],[8,10],[10,10],[7,9],[3,7]],
    'shut board broken laundry bread'.split(' '));
  block(-1,10.72,-83,3.93,3.97,'deco',pale,[[7,7],[7,7],[7,7],[7,7],[5,7],[3,5]],
    'board bank shut board broken shut'.split(' '));

  block(1,10.28,17,3.6,3.32,'brick',kiln,[[7,8],[9,9],[6,7],[5,7]],
    'shut board broken board'.split(' '));
  block(1,10.94,1,3.97,3.68,'deco',0xa39479,[[9,10],[5,8],[3,9],[7,12],[11,12]],
    'board broken shut cinema boxoffice'.split(' '));
  block(1,11.27,-21,4.18,3.25,'brick',red,[[8,8],[8,8],[5,7],[3,5]],
    'broken board hotel cafe'.split(' '));
  block(1,10.43,-41,3.83,3.56,'office',0x657879,[[4,7],[3,8],[6,10],[10,10],[5,7]],
    'broken garage broken news shut'.split(' '));
  block(1,10.66,-64,4.17,4.26,'mill',0xa745539,[[2,2],[1,2],[1,1],[2,2],[2,2]],
    'board broken metro tickets shut'.split(' '));
  block(1,10.24,-87,3.56,3.4,'brick',0xa83553e,[[2,3],[2,3],[1,2],[2,3],[3,3],[2,2]],
    'shut board broken board shut broken'.split(' '));

  escape(frame(-10.67,0,-5.67,-1),3.38,4);
  escape(frame(11.27,0,-25.18,1),3.25,4);
  escape(frame(-10.53,0,-70.12,-1),3.38,4);
  blade(frame(11.45,0,-22.01,1,1),true);
  blade(frame(-11.12,0,-9.6,-1,1),false);
  tank(-17.88,30.42,-5.63);
  tank(18.9,26.0,-25.18);
  tank(-18.43,33.8,-71.92);
  relay(-20.78,48.72,-57.31,9.23);
  relay(17.92,35.6,-54.4,11.8);

  // The cinema canopy sits over the ticket window. A twisted bracket leaves
  // the old blade sign hanging at an angle above its chaser lamps.
  function cinema() {
    const s=frame(10.94,0,-14.88,1), {b,p,line}=s;
    const red=0x789271e, gold=0x5d69c54, back=0x379251c;
    for(const dir of [-1,1]){
      const u=dir*3.59;
      b(u,2.1,-.38,.49,4.24,.46,0x927966);
      for(let j=0;j<3;j++){
        b(u+dir*(j-1)*.142,2.24,-.63,.092,4.2-j*.28,.14,brass);
        b(u,.31+j*.21,-.371,.77-j*.09,.21,.63,0x8c6b4c);
      }
      line([u,4.53,-.13],[u,3.54,-1.62],.072,iron);
      line([u,4.66,-.13],[u,3.56,-1.62],.039,rust);
    }
    b(0,3.12,-.93,7.59,.897,1.63,back);
    for(const y of [2.67,3.53])b(0,y,-.932,7.87,.108,1.83,gold);
    b(0,3.1,-1.763,5.08,.67,.087,0x5e3c587);
    for(const u of [-3.23,3.23]){
      for(let j=0;j<3;j++)b(u,2.89+j*.19,-1.76,.94,.068,.13,gold);
    }
    lettering(s,'CINEMA',0,3.13,-1.83,4.6,.437,0x537281f);
    for(let i=0;i<34;i++){
      if(i===12||i>23&&i<28)continue;
      line([i*.219-3.59,2.647,-1.72],[i*.219-3.59,2.57,-1.72],.057,i%5?enamel:soot,6);
    }
    const a=frame(10.04,3.59,-12.1,1,1);
    const at=(u,h,d)=>a.p(u+.065*h-.23,h,d);
    const plate=(u,h,d,w,H,t,c)=>box(...at(u,h,d),w,H,t,c,0,0,-.065);
    plate(0,2.97,0,1.49,5.99,.361,red);
    for(const d of [-1,1]){
      plate(.697*d,2.99,-.191,.091,6.1,.105,brass);
      plate(.639*d,2.97,-.19,.027,5.98,.034,enamel);
    }
    for(let j=-3;j<=3;j++){
      const h=1.77-.33*Math.abs(j);
      plate(j*.209,5.82+h*.5,0,.191,h,.28,j%2?back:gold);
    }
    for(let j=0;j<3;j++){
      const y=4.97-j*1.848;
      lettering(a,'LUX'[j],y*.065-.23,y,-.21,1.03,1.34,enamel,-.065);
      if(j!==0)lettering(frame(10.04,3.59,-12.1,1,-1),'LUX'[j],y*.065-.23,y,-.21,1.01,1.3,brass,.065);
    }
    for(const h of [1.01,5.52]){
      rod(at(.52,h,0),p(-2.78,h+3.59,.14),.12,rust,5);
      rod(at(.57,h,0),p(-2.78,h+4.09,.14),.064,iron,4);
    }
    cable(at(.25,1.3,.22),p(-2.64,4.99,-.31),1.32,.031,iron);
    // Split copper downspout and a loose wire draped across the side.
    cable(p(3.64,3.56,-1.63),p(2.42,3.56,-1.68),1.25,.019,iron);
  }

  // Transit hall: cast iron arch, cracked fans of glass, fluted columns
  // and a corner clock with a partial zinc cupola.
  function concourse(){
    const a=frame(10.66,0,-76.51,1),{p,b,line}=a;
    const copper=0x741695b, stone=0x978977, dark=0x32f423e;
    const arch=(t,r,v)=>p(r*Math.cos(t),4.08+r*Math.sin(t),v);
    for(const d of [-1,1]){
      b(d*3.74,2,-.37,.78,4,.78,stone);
      for(const y of [.41,3.67]){
        b(d*3.74,y,-.37,1.03,.53,1.044,0x837564);
        b(d*3.74,y+.32,-.37,1.15,.123,1.12,0xb3a38c);
      }
      for(let j=-1;j<2;j++)
        line([d*3.74+j*.191,.74,-.73],[d*3.74+j*.191,3.57,-.73],.086,stone,6);
    }
    for(let j=0;j<24;j++){
      const t=j*Math.PI/24,T=(j+1)*Math.PI/24;
      const v=-.89-(j%2)*.037;
      const mat=j%3?stone:0xb5a283;
      const segment=(r,s,d,e,k)=>quad(arch(t,r,d),arch(t,s,e),arch(T,s,e),arch(T,r,d),k);
      segment(4.14,3.39,v,v,mat);
      segment(4.14,4.14,v,.69,stone);
      segment(3.39,3.39,v,-.34,0x695a4b);
      segment(3.42,3.26,-.66,-.66,copper);
      segment(1.48,1.31,-.63,-.63,brass);
      if(j%2===0)rod(arch(t,1.39,-.61),arch(t,3.38,-.61),.065,dark);
      if(j<5||j>14){
        segment(3.35,1.37,-.55,-.55,glass+0x293d39);
      }else if(j===6||j===8||j===12){
        tri(arch(t,3.29,-.55),arch(T,3.29,-.55),arch(t,1.96,-.54),glass+0x354941);
      }
    }
    b(0,4.07,-.63,7.88,.18,.57,copper);
    b(0,4.68,-.54,2.31,1.06,.35,dark);
    lettering(a,'07',0,4.71,-.73,1.65,.75,enamel);
    // Clock tower overlooks the arriving trains. The rear quarter of its
    // dome has lost the copper cladding and exposes the arc of the ribs.
    const X=12.04,Z=-76.51,Y=10.61;
    box(X,8.39,Z,4.03,.44,8.33,stone);
    for(const dir of [-1,1]){
      box(X,4.24,Z+dir*3.79,.93,8.28,.68,0xa70452e);
      box(X,7.99,Z+dir*3.79,4.15,.42,.71,stone);
    }
    box(X,Y,Z,3.69,4.11,3.64,0xa7a4f3d);
    for(const y of [7.89,11.55,11.91]){
      box(X,y+.82,Z,3.98,.23,3.94,stone);
      box(X,y+.96,Z,4.26,.105,4.19,copper);
    }
    for(const dx of [-1.76,1.76])for(const dz of [-1.76,1.76]){
      box(X+dx,Y,Z+dz,.39,3.59,.38,stone);
      box(X+dx,12.2,Z+dz,.5,.5,.46,0xb0a895);
    }
    clockFace(frame(X,Y,Z+1.94,1,1),0,0,-.106,1.26);
    clockFace(frame(X-1.94,Y,Z,1),0,0,-.106,1.26);
    const dome=(i,j)=>{
      const r=1.94*Math.cos(j*Math.PI/12),t=i*Math.PI/10;
      return [X+Math.cos(t)*r,12.79+2.17*Math.sin(j*Math.PI/12),Z+Math.sin(t)*r];
    };
    for(let i=0;i<20;i++)for(let j=0;j<6;j++){
      if(i%2===0)rod(dome(i,j),dome(i,j+1),.065,iron,4);
      if(i<11||i===19||j===0)
        quad(dome(i,j),dome(i,j+1),dome(i+1,j+1),dome(i+1,j),copper);
    }
    rod([X,14.75,Z],[X,15.5,Z],.29,brass,10);
    rod([X,15.5,Z],[X+.19,16.39,Z],.063,iron,7);
    cable([X+1.89,12.66,Z+1.85],p(-7.12,7.69,.13),2.51,.035);
  }
  cinema();
  concourse();

  // Over the aid station, two patched sheets are still pegged to a sagging
  // line. The corners follow the same catenary as the cable.
  function washing(wall,width,h,seed) {
    const {p,line}=wall,r=randomStream(seed);
    const start=p(-width/2,h,-.94),end=p(width/2,h+.21,-.94);
    cable(start,end,.42,.028,iron);
    for(const dir of [-1,1]){
      const u=dir*width/2,y=dir===1?h+.21:h;
      line([u,y,-1.03],[u,y,.25],.055,rust);
      line([u,y,-.92],[u,y-.81,.08],.043,iron);
    }
    const colors=[0x4a69273,0x459655b,0x4956b4d,0x45b5550];
    for(let i=0;i<4;i++){
      const len=(i===1?.59:1.04)+r()*.62;
      const at=(j,t)=>{
        const x=(i+.13+j*.071)/4;
        const y=h+.21*x-1.68*x*(1-x)-len*t-.12*Math.sin(j*.68)*t*t;
        return p(width*(x-.5)+.19*t*t,y,-.94-(.033+t*.072)*Math.sin(j*1.72)-.11*t*t);
      };
      for(let j=0;j<10;j++){
        for(let l=0;l<4;l++){
          if(l===3&&i!==1&&(j===6||j===7))continue;
          quad(at(j,l/4),at(j+1,l/4),at(j+1,(l+1)/4),at(j,(l+1)/4),colors[i]);
        }
      }
      for(const j of [1,9])box(...at(j,0),.09,.153,.045,wood+0x846044);
    }
  }
  washing(frame(-10.38,0,-22.29,-1),6.79,6.53,1224);
  washing(frame(11.27,0,-33.16,1),5.04,7.63,166);

  // The clinic's original sign is partly hidden behind a field canopy.
  function clinic() {
    const a=frame(-10.38,0,-22.35,-1),{p,b,line}=a;
    const r=randomStream(104);
    const edge=(j,t)=>p(j*.27-3.78,3.11-.34*t-.37*Math.sin(j*Math.PI/14)*t
      -.13*Math.sin(t*Math.PI)+.027*Math.cos(j*2.7),-.24-t*.967);
    for(let j=0;j<28;j++){
      if(j===21||j===22)continue;
      for(let i=0;i<3;i++)
        quad(edge(j,i/3),edge(j+1,i/3),edge(j+1,(i+1)/3),edge(j,(i+1)/3),0x484896d);
      const u=edge(j,1),v=edge(j+1,1);
      const hem=(c,d)=>[c[0]+.018,c[1]-d,c[2]];
      quad(u,v,hem(v,.17),hem(u,.12+r()*.26),0x473755e);
    }
    for(const j of [0,14,28]){
      const u=j*.27-3.78;
      line([u,.04,-1.19],[u,2.83,-1.19],.046,rust);
      rod(edge(j,1),edge(j,0),.057,iron);
    }
    b(2.21,3.64,-.42,1.31,1.14,.11,0x5c4ba9e);
    b(2.21,3.64,-.491,.91,.26,.055,0x5902b20);
    b(2.21,3.64,-.496,.26,.91,.054,0x5902b20);
    for(let i=0;i<3;i++){
      const u=3.12+i*.07;
      b(u,.27+i*.47,-.61,.91,.46,.74,0x765664b,(i-1)*.07);
      for(const s of [-1,1])b(u+s*.29,.27+i*.47,-.61,.059,.47,.77,iron);
      b(u,.27+i*.47,-.992,.23,.124,.045,zinc);
    }
  }
  clinic();

  // Broken pallets and crates wedged against the recessed shops. Some still
  // have paper notices tacked over their slats.
  function crates(wall,seed) {
    const {b}=wall,r=randomStream(seed);
    for(let i=0;i<3;i++) {
      const col=i===2?1:0, u=i===1?.59:-.51+r()*.13;
      const y=.126+.571*col;
      for(const s of [-1,1])for(const d of [-1,1])
        b(u+.46*s,y+.26,-.64+.29*d,.067,.56,.07,wood+pickWood(r));
      for(let j=0;j<3;j++){
        if(j===2&&i===1)continue;
        b(u,y+.093+.18*j,-.97,.99,.14,.054,wood+pickWood(r),r()*.06);
        for(const s of [-1,1])b(u+s*.49,y+.093+.18*j,-.657,.044,.14,.59,wood+pickWood(r));
      }
      for(let j=-1;j<=1;j++)b(u,y+.54,-.64+.19*j,.98,.054,.188,wood+pickWood(r));
      if(i===2)print(wall,50,u+.16,y+.28,-1.022,.33);
    }
  }
  for(const [x,z] of [[-12.76,-46.53],[10.43,-58.72],[-10.53,-64.54],[10.24,-91.7],[-10.72,-98.46],[10.28,5.21]])
    crates(frame(x,0,z,Math.sign(x)),Math.round(x*z*127));

  // Broken pavement and pieces of the facade accumulate at entrances,
  // stopping short of the playable sidewalk.
  function thresholds() {
    const r=randomStream(882), alleys=[
      [-10.48,10,-1],[-10.67,-2,-16],[-10.38,-18,-35],[-12.76,-38,-60],
      [-10.53,-63,-80],[-10.72,-83,-106],[10.28,10,3],[10.94,1,-18],
      [11.27,-21,-37],[10.43,-41,-60],[10.66,-64,-85],[10.24,-87,-108]];
    for(const [x,start,end] of alleys){
      const a=frame(x,0,start,Math.sign(x));
      for(let j=0;j<5;j++){
        const u=(start-end)*r();
        const depth=Math.abs(x)-9.48;
        for(let i=0;i<11;i++){
          const t=r(),size=.066+.38*r()*(1-t*.58);
          spall(a,u+(r()-.5)*2.46,.125+.21*size,-.21-depth*t,size,r,i%3?0x70604e:0x89503c);
        }
      }
    }
  }
  thresholds();

  // The two old sheds share a steel roof system. Sections of the skylight
  // have fallen through, leaving gaps between the surviving bowstring ribs.
  function millRoof(side,edge,start,y,W) {
    const X=side*(edge+.24), w=W*2.85;
    const point=(i,j)=>[X+side*i*w/12,y+2.42*Math.sin(i*Math.PI/12),start-j*W*.46];
    for(let j=0;j<=2;j++){
      rod(point(0,j),point(12,j),.118,rust);
      for(let i=0;i<12;i++){
        const a=point(i,j),b=point(i+1,j);
        const base=[a[0],y,a[2]];
        rod(a,b,.092,iron);
        if(i)rod(a,base,.044,rust);
        if(i&&i!==11)rod(base,b,.054,iron);
        if(j===2)continue;
        const c=point(i+1,j+1),d=point(i,j+1);
        rod(a,d,.048,rust);
        if(rand()<.38)quad(a,b,c,d,glass+0x455655);
        else if(rand()<.67)tri(a,b,mix(c,d,.87),glass+0x5c6358);
      }
    }
    // Brick chimney with cast iron compression straps and a damaged cap.
    const chimney=(angle,h,radius)=>[X+side*(w+3.1+Math.cos(angle)*radius),h,start-5+Math.sin(angle)*radius];
    for(let i=0;i<24;i++) {
      const a=i*Math.PI/12,b=a+Math.PI/12;
      const top=side===1?14:18.5;
      const crown=t=>top-.15*(Math.floor(t*4)%3)-Math.max(0,Math.sin(t*2))*1.12;
      quad(chimney(a,0,1.79),chimney(b,0,1.79),chimney(b,crown(b),1.1),chimney(a,crown(a),1.1),kiln);
      quad(chimney(a,crown(a),1.1),chimney(b,crown(b),1.1),chimney(b,crown(b),.85),chimney(a,crown(a),.85),slabTop);
      quad(chimney(a,crown(a),.85),chimney(b,crown(b),.85),chimney(b,top-4,.85),chimney(a,top-4,.85),soot);
    }
    for(let h=3;h<(side===1?12:17);h+=2.2)
      rod(chimney(0,h,0),chimney(0,h+.138,0),1.9-.04*h,iron,24);
  }
  const slabTop=0x93806a;
  millRoof(-1,10.38,-18.14,8.32,4.35);
  millRoof(1,10.66,-64.14,8.52,4.17);

  // Remnants of a billboard on the exposed western office core. The poster
  // is mostly gone, leaving a black iron frame and strips of folded vinyl.
  function billboard(X,Y,Z) {
    truss(frame(X,Y,Z,1,1),8.6,1.13,9);
    for(let j=0;j<7;j++){
      const a=X+j*1.43;
      rod([a,Y-1.6,Z],[a,Y+4.12,Z],.093,iron);
      rod([a,Y+3.18,Z],[a,Y-1.5,Z-2.8],.088,rust);
    }
    for(let j=0;j<3;j++)box(X+4.29,Y+j*1.43+1.14,Z,8.67,.11,.14,iron);
    const ends=[.4,.65,1.1,.37,.48,1.47,2.4,2.04,3.8,3.78,2.47,3.54,3.99,2.07,1.62,.8,.86];
    const pt=(i,t)=>[X+i*.536,Y+4+(ends[i]-4)*t,Z+.19+t*t*.26*(1+Math.cos(i*1.73))];
    for(let i=0;i<16;i++) {
      if(i<9&&Z<0){
        const uv=(j,t)=>[j/9,(4-ends[j])*t*.25];
        const ad=(48<<24)|0xd4c19e;
        tri(pt(i,0),pt(i+1,0),pt(i+1,1),ad,uv(i,0),uv(i+1,0),uv(i+1,1));
        tri(pt(i+1,1),pt(i,1),pt(i,0),ad,uv(i+1,1),uv(i,1),uv(i,0));
      } else {
        quad(pt(i,0),pt(i+1,0),pt(i+1,1),pt(i,1),cloth+(i<4?0x934032:0xb8a982));
      }
    }
    cable([X,Y+2,Z],[X+8.6,Y+4.1,Z],4.6,.037);
  }
  billboard(-23.47,15.38,-38.7);
  for(let i=0;i<2;i++){
    const x=-14.89-i*1.43;
    rod([x,13.93,-38.7],[x,6.92,-38.7],.116,iron);
    rod([x,13.93,-38.7],[x-3.41,7.44,-38.7],.096,rust);
  }

  // Broken parapets catch the sky in their interlocking courses. The inner
  // face shares the same missing teeth, even when seen from a side alley.
  function parapet(wall,width,h,k,r,fall=1) {
    const {p}=wall,N=Math.ceil(width/.31),dy=.137;
    const profile=[];
    for(let i=0;i<N;i++){
      const t=(i+.5)/N;
      const shape=fall===0?Math.abs(2*t-1):fall>0?1-t:t;
      const steps=Math.max(0,Math.floor((h*(.15+.85*shape)+r()*.4-.21)/dy));
      profile.push(steps);
    }
    const edge=i=>width*(i/N-.5);
    for(let i=0;i<N;i++){
      const a=edge(i),b=edge(i+1),top=profile[i]*dy;
      if(!top)continue;
      for(const depth of [-.141,.141])
        quad(p(a,0,depth),p(b,0,depth),p(b,top,depth),p(a,top,depth),k);
      quad(p(a,top,-.141),p(a,top,.141),p(b,top,.141),p(b,top,-.141),0x897460);
      for(const d of [-1,1]){
        const lower=(profile[i+d]||0)*dy, u=edge(d===1?i+1:i);
        if(top>lower)
          quad(p(u,lower,-.141),p(u,top,-.141),p(u,top,.141),p(u,lower,.141),k);
      }
      if(profile[i]>1&&r()<.52) {
        const d=r()*.114-.032;
        wall.b((a+b)*.5,top+.033,d,(b-a)*.86,.123,.217,k,r()*.31-.155);
      }
    }
  }

  // Splinter the exposed end of a support into uneven aggregate and bent
  // reinforcing bars. These sit on real floor plates, never in the air gap.
  function pier(wall,u,v,h,r) {
    const {p,line}=wall;
    const lean=(r()-.5)*.51;
    const ring=(j,top)=>{
      const a=j*Math.PI/4;
      return p(u+.31*Math.cos(a)+(top?lean:0),top?h*(.76+r()*.24):.087,v+.31*Math.sin(a));
    };
    const vertices=Array.from({length:8},(_,i)=>ring(i,true));
    const core=p(u+lean,h*.78,v);
    for(let j=0;j<8;j++){
      const b=(j+1)%8;
      quad(ring(j,false),ring(b,false),vertices[b],vertices[j],0x72685a);
      tri(vertices[b],vertices[j],core,0x948169);
    }
    const bend=(r()-.5)*.86;
    for(let j=0;j<3;j++){
      const x=u+lean+j*.117-.135;
      const t=h+.37+r()*.61;
      line([x,h*.68,v],[x+bend*.28,t,v+.05],.031,rust,3);
      if(r()<.71)line([x+bend*.28,t,v+.05],[x+bend,t+.35-r()*.37,v+.13],.029,rust,3);
    }
  }

  // Angular concrete spalls, with a different stain inside each fracture.
  function spall(wall,u,y,d,size,r,k) {
    const {p}=wall;
    const theta=r()*6.28,points=[];
    for(let i=0;i<5;i++){
      const t=theta+i*1.257, l=size*(.35+.64*r());
      points.push(p(u+l*Math.cos(t),y+size*(r()-.38)*.3,d+l*Math.sin(t)));
    }
    const top=p(u,y+size*(.35+r()*.4),d), bottom=p(u,y-size*.29,d);
    for(let i=0;i<5;i++){
      const a=points[i],b=points[(i+1)%5];
      tri(a,b,top,i===2?0x8c7d68:k);
      tri(a,b,bottom,k);
    }
  }

  // A dropped section still hangs from its steel spandrel. A break line in
  // each span changes the outline without making the whole wall sag.
  function failure(wall,w,height,reach,drop,seed) {
    const {p,b,line}=wall, r=randomStream(seed);
    const edge=(t,y,v)=>p(w*(t-.5),y-drop*t*t,v+t*.58-.51);
    let last;
    for(let i=0;i<=12;i++){
      const t=i/12, v=.12+r()*.39, h=r()*.16;
      const u=w*(t-.5);
      const row=[edge(t,h,v),edge(t,h-.37,v+r()*.16),
                 p(u,.13,reach),p(u,-.142,reach)];
      if(i){
        for(const [a,b] of [[0,1],[0,2],[1,3],[2,3]])
          quad(last[a],last[b],row[b],row[a],a===0?0x847765:0x5c554e);
      }
      if(!i||i===12)quad(row[0],row[1],row[3],row[2],0x6e6254);
      if(i%4===0){
        const x=w*(t-.5);
        const j=v+t*.58-.51;
        const u=x+(r()-.52)*.43;
        line([x,h-drop*t*t-.17,j+.11],[u,-.37-drop*t*t,j-.5],.034,rust);
        line([u,-.37-drop*t*t,j-.5],[x+.25,-1.19-drop*t*t,j-.38],.032,iron);
      }
      last=row;
    }
    b(-w*.5,-height*.5,.67,.47,height,.56,0x635749);
    line([-w*.5,-height,.72],[w*.3,-drop*.51,.91],.129,rust);
    cable(edge(.09,-.13,.19),edge(.88,-.14,.28),1.69,.04);
  }

  // On the skyline, the lift machinery used to have a pitched enclosure.
  // Some rafters remain at the east corner. The roof skin beneath them is
  // pressed down onto the motors, still fastened at the other end.
  function machineRoom(X,Y,Z,side) {
    const wall=frame(X,Y,Z,side,1),{p,b,line}=wall;
    const r=randomStream(581);
    b(0,0,2.37,5.33,.39,5.07,0x696159);
    const at=(i,t)=>{
      const x=2.44*t;
      const buckle=.4*Math.max(0,i-2)*Math.max(0,.5+t);
      return p(x,2.52+1.49*(1-Math.abs(t))-buckle,.94*i);
    };
    for(let i=0;i<6;i++) {
      for(const d of [-1,1]){
        const end=at(i,d);
        rod(p(d*2.35,.04,.94*i),end,.107,iron,4);
        rod(end,at(i,0),.126,rust,4);
        if(i<5){
          rod(end,at(i+1,d),.092,iron,4);
          if(d<0||i<2)quad(end,at(i+1,d),at(i+1,0),at(i,0),0x7565c56);
        }
      }
      if(i<5)rod(at(i,0),at(i+1,0),.105,rust,4);
    }
    b(-1.37,1.21,.06,2.04,2.49,.33,0x806956);
    b(0,1.22,4.59,4.79,2.52,.26,0x675644);
    b(0,2.32,0,4.91,.37,.31,0x53463b);
    line([-.27,.13,0],[2.37,2.36,0],.083,iron);
    for(let j=0;j<3;j++){
      b(-1.62,1.27,1.12+j*1.21,1.15,2.43,1,0x363675b);
      line([-1.57,2,.97+j*1.21],[-1.54,4.33+j*.67,1+j*1.21],.238,rust,9);
      line([-1.54,4.29+j*.67,1+j*1.21],[-1.54,4.47+j*.67,1+j*1.21],.358,iron,9);
      for(let i=0;i<6;i++)b(.79,.24+i*.22,1.27+j*1.09,2.11,.13,.95,metal+0x534f43);
    }
    for(let j=0;j<23;j++)
      spall(wall,2.29+r()*.65,.22,.21+r()*3.43,.2+r()*.42,r,0x736555);
    cable(p(-2.44,2.51,.02),p(2.19,2.44,.02),1.2,.047,rust);
  }
  machineRoom(-20.94,48.72,-49.49,1);
  machineRoom(18.8,44.16,-14.03,1);

  // The roof access stairs have lost most of their glass. One bay of
  // curtain wall is still swinging out from its aluminium hanger.
  function roofStair() {
    const a=frame(10.43,35.6,-52.64,1,1);
    const {p,line,b}=a;
    const r=randomStream(46);
    const top=(j,h=0)=>p(.27+j*1.29,.17+(.47*j)+h,j*.52);
    for(let j=0;j<4;j++) {
      const row=t=>p(.36+j*1.29,.17+t*(1.71+(.39*j)),0);
      rod(row(0),row(1),.093,iron);
      if(j>0) {
        rod(row(1),p(.36+(j-1)*1.29,1.88+(.39*(j-1)),0),.085,iron);
        rod(top(j,2.09),top(j-1,2.09),.077,rust,4);
        rod(row(1),top(j,2.09),.094,zinc);
      }
      line([.35+j*1.29,.04,2.93],[.32+j*1.29,1.84+j*.59,2.93],.148,iron);
    }
    for(let j=0;j<13;j++)b(2+j*.24,.14+j*.19,2.11,.265,.162,1.05,0x716356);
    b(5.41,2.43,2.11,1.12,.22,1.58,0x726958);
    line([3.62,.11,2.37],[5.58,2.41,2.28],.133,rust);
    line([2.11,.12,2.37],[4.88,2.41,2.28],.085,iron);
    line([5.58,2.41,2.28],[5.58,.11,2.28],.136,iron);
    for(let j=0;j<3;j++){
      const lo=.22+j*1.29,hi=lo+1.28;
      tri(p(lo,1.84+j*.39,0),p(hi,2.23+j*.39,0),p(hi,.46+j*.39,-.21),glass+0x405554);
    }
    for(let j=0;j<11;j++)spall(a,r()*3.8,.19,r(),.18+r()*.39,r,0x655b4b);
    // Peeling face panels hang from the last two surviving clips.
    for(let j=0;j<3;j++){
      const left=.39+j*.82;
      const corner=(u,t)=>p(left+u-.55*t,-.21-t*(1.31+.51*j),-.34-.61*t);
      if(j!==1)quad(corner(0,0),corner(.77,0),corner(.77,1),corner(0,1),0x74e605d);
      rod(corner(0,0),corner(0,1),.056,iron,4);
      line([left,-.11,.14],[left,-.22,-.34],.067,iron);
    }
  }
  roofStair();

  // A corner bank with fluted piers, deep shadows under the cornice and
  // a stepped limestone crown. One broken return reveals the steel frame.
  function bank() {
    const k=0xb6a483, dark=0x3435049;
    for(const a of [frame(-10.72,0,-83,-1),frame(-10.72,0,-83,-1,1)]){
      const {b,p,line}=a;
      for(let i=0;i<3;i++){
        b(.22+i*.177,13.8,-.539,.136,27.61,.192,k);
        b(.22+i*.177,28.31,-.57,.156,2.27-i*.34,.25,brass);
        b(.22+i*.177,.84,-.61,.159,1.68,.22,dark);
      }
      for(const y of [4.1,23.91,27.69]) {
        b(1.97,y,-.19,4.33,.364,.99,k);
        b(1.97,y+.21,-.19,4.44,.12,1.09,dark);
      }
      for(let i=1;i<6;i++) {
        const y=i*3.97;
        b(2.03,y,-.31,2.75,.71,.18,dark);
        for(let j=-1;j<=1;j++){
          b(2.03+.62*j,y,-.44,.31,.31,.11,brass,.785);
        }
      }
      b(2,28.19,.25,3.98,.83,1.1,k);
      for(let j=-3;j<=3;j++) {
        const h=2.57-Math.abs(j)*.63;
        b(2+.467*j,28.49+h*.5,.26,.49,h,.97,k);
        b(2+.467*j,28.39+h*.5,-.29,.25,h,.23,dark);
      }
      line([.74,28.44,.14],[2.17,31.03,1.89],.116,rust);
      line([3.55,28.44,.14],[2.17,31.03,1.89],.116,iron);
      cable(p(.16,23.98,-.66),p(5.12,19.86,-.17),3.76,.034);
    }
    const a=frame(-10.72,0,-88.895,-1);
    for(const d of [-1,1]){
      const u=d*1.69;
      a.line([u,.08,-.43],[u,3.27,-.43],.229,k,10);
      for(const y of [.23,3.05])
        a.b(u,y,-.43,.62,.48,.62,0x8e836b);
    }
    a.b(0,3.14,-.38,4.11,.167,1.46,0x987b52);
    a.b(0,3.92,-.38,4.24,.19,1.61,dark);
    a.b(0,3.49,-.71,3.97,.64,.65,0x312c29);
    lettering(a,'BANK',0,3.5,-1.053,3.31,.48,enamel);
    // Emergency plywood under the missing revolving door.
    a.b(-1.58,1.25,-.724,.88,2.37,.092,wood+0x736048,.08);
    print(a,50,-1.53,1.31,-.788,.54);
  }
  bank();

  // The cinema used to wrap the corner in a half-round restaurant. Each
  // window occupies its own chord. The shell opens out towards the hotel
  // where several storeys have lost their stone facing and the glass behind.
  function rotunda(){
    const r=randomStream(2609),levels=11,H=3.68,sectors=10;
    const stone=0xbaa98c,copper=0x753736b,sand=0x887663,tarnish=0x3674f39;
    const R=3.84,X=13.55,Z=-16.68;
    const pos=(theta,h,radius)=>[X-radius*Math.cos(theta),h,Z-radius*Math.sin(theta)];
    const arc=(t,y,radius)=>pos(-1.06+t*.383,y,radius);
    // Mouldings and ledges are swept around the curve; their thickness
    // remains visible when looking up from directly underneath the tower.
    function skin(P,a,b,Y,r1,h1,r2,h2,k) {
      quad(P(a,Y+h1,r1),P(b,Y+h1,r1),P(b,Y+h2,r2),P(a,Y+h2,r2),k);
    }
    function course(P,a,b,Y,section,c){
      for(let j=1;j<section.length;j++){
        const [u,h]=section[j-1],[v,t]=section[j];
        skin(P,a,b,Y,u,h,v,t,c[(j-1)%c.length]);
      }
    }
    // Soffit, corbels and the stepped balcony over the original entrance.
    for(let i=0;i<20;i++) {
      course(arc,i*.5,i*.5+.5,H,[[.25,-.28],[2.5,-.34],[3.3,-.74],
        [3.71,-.62],[3.74,-.45],[4.14,-.38],[4.15,-.26],[4.38,-.24],[4.39,.09],
        [3.42,.10]],[sand,iron,stone,sand,brass,copper,sand,stone,copper]);
      if(i%2===0)rod(arc(i*.5,2.38,1.56),arc(i*.5,3.04,3.61),.153,tarnish,5);
    }
    for(let i=0;i<10;i++){
      const a=i+.5;
      if(i===4||i===5)continue;
      const base=arc(a,0,2.71);
      if(base[0]>10.89&&base[2]>-18.9)continue;
      rod(arc(a,0,2.71),arc(a,3.21,2.71),.18,sand,8);
      rod(arc(a,2.63,2.71),arc(a,2.93,2.71),.273,stone,8);
      rod(arc(a,.02,2.71),arc(a,.59,2.71),.253,sand,8);
    }
    for(let f=1;f<=levels;f++){
      const y=f*H;
      const arcCrack=t=>Math.max(0,1-Math.abs(t-6.7+.3*f)/1.93);
      const lost=f>=4&&f<=8;
      for(let i=0;i<sectors;i++){
        const breach=lost&&arcCrack(i+.5)>.18;
        const broken=breach||f>=9&&i>7||f===2&&i===1;
        const c=broken?sand:stone;
        const foot=(t,k=0)=>arc(i+t,y+k,broken?R-.12-arcCrack(i+t)*.62:R+.03);
        for(let l=0;l<3;l++){
          const a=i+l/3,b=a+1/3;
          if(!breach){
            course(arc,a,b,y,[[R-.74,-.18],[R+.05,-.21],[R+.13,-.084],[R+.12,.139],
              [R+.051,.224],[R-.51,.224]],[sand,tarnish,c,sand,stone]);
            if(f===2||f===8) course(arc,a,b,y,
              [[R,-.21],[R+.27,-.14],[R+.34,.07],[R+.34,.15],[R,.17]],
              [brass,stone,copper,sand]);
          }
        }
        // Floor webs split back towards the support rather than ending at a
        // razor edge. The upper and lower boundaries share their break line.
        let last;
        const n=breach?8:3;
        for(let j=0;j<=n;j++){
          const t=j/n;
          const q=foot(t);
          if(breach){
            q[1]-=.43*arcCrack(i+t)+r()*.12;
            q[0]+=r()*.24;
          }
          const high=[q[0],q[1]+.114,q[2]],lo=[q[0]-.05,q[1]-.175,q[2]+.03];
          if(j){
            tri([X,y+.11,Z],last[0],high,sand);
            tri([X,y-.175,Z],last[1],lo,0x645546);
            quad(last[0],high,lo,last[1],0x8e8067);
          }
          if(breach&&j%3===2){
            const tip=arc(i+t,y-.71-r()*.8,R+.31);
            rod(q,tip,.024,rust,3);
            rod(tip,[tip[0]-.11,tip[1]-.47,tip[2]-.19],.022,iron,3);
          }
          last=[high,lo];
        }
        if(f===levels)continue;
        if(!broken){
          // A pressed bronze spandrel, rolled stone sill and inset glazing.
          course(arc,i,i+1,y,[[R-.33,.13],[R-.07,.19],[R-.07,.72],
            [R+.09,.76],[R+.11,.86],[R-.38,.88]],[tarnish,copper,tarnish,c,stone]);
          skin(arc,i,i+1,y,R-.15,H-.4,R-.15,H-.1,sand);
          skin(arc,i,i+1,y,R-.33,H-.41,R-.08,H-.41,tarnish);
          for(const j of [0,.5]){
            if(r()<.48) {
              skin(arc,i+j,i+j+.5,y,R-.29,.86,R-.29,H-.4,
                   glass+(i%3?0x28444c:0x405554));
            } else {
              const up=y+H-.44;
              tri(arc(i+j,up,R-.29),arc(i+j+.5,up,R-.29),arc(i+j,up-.4-r(),R-.26),glass+0x395559);
              if(r()<.64)tri(arc(i+j,y+.86,R-.29),arc(i+j+.5,y+.86,R-.29),
                  arc(i+j+.5,y+1.62,R-.32),glass+0x405457);
            }
          }
          rod(arc(i+.5,y+.77,R-.28),arc(i+.5,y+H-.35,R-.28),.046,copper,4);
          rod(arc(i,y+2.68,R-.23),arc(i+1,y+2.68,R-.23),.042,tarnish,4);
        }
        if(breach){
          rod(arc(i,y-.11,R-.92),arc(i+.23,y+H-.08,R-1.02),.113,iron,4);
          if(i%2===0){
            rod(arc(i,y+H-.26,R-.71),arc(i+.86,y+.23,R-.75),.092,rust,4);
            cable(arc(i,y+H-.2,R-.88),arc(i+1,y+H-.12,R-.64),1.31,.026,iron);
          }
        } else {
          // Folded pilaster profile, with a bright metal flute at the arris.
          for(const [a,b,k] of [[-.086,-.043,sand],[-.043,.043,c],[.043,.086,sand]]){
            const l=Math.abs(a)<.05?R+.15:R-.34,u=Math.abs(b)<.05?R+.15:R-.34;
            quad(arc(i+a,y,l),arc(i+a,y+H,l),arc(i+b,y+H,u),arc(i+b,y,u),k);
          }
          if(i%2===0)rod(arc(i,y+.06,R+.165),arc(i,y+H,R+.165),.058,copper,4);
        }
      }
    }
    // The top storey steps down to the damaged north return.
    for(let i=0;i<20;i++){
      const a=i*.5,b=a+.5,y=levels*H;
      const rise=i<12?1.99-.13*Math.abs(6-i):r()*.89;
      course(arc,a,b,y,[[R-.22,.07],[R+.46,.17],[R+.46,.39],[R,.52],
        [R,rise+.48],[R-.42,rise+.48],[R-.42,.08]],[sand,copper,stone,stone,sand,0x514539]);
      if(i<11)rod(arc(a,y+.5,R+.01),arc(a,y+rise+.57,R+.01),.075,tarnish,5);
    }
    for(let i=0;i<32;i++){
      const a=i*Math.PI/16,b=a+Math.PI/16;
      const tiers=[[3.63,.18],[3.63,1.29],[3.05,1.52],[2.93,2.38],[2.33,2.43],
          [2.26,3.13],[1.28,3.57],[1.21,4.14],[0,4.47]];
      course(pos,a,b,H*levels,tiers,[sand,copper,stone,tarnish]);
    }
    rod([X,H*levels+4.41,Z],[X+.11,H*levels+7.13,Z],.098,brass,7);
    vine(g,arc(2.61,H*3+.18,R+.21),[-1,0,0],4.12,1991);
    vine(g,arc(5.42,H*6-.02,R-.42),[-.53,0,-.85],3.91,1221);
  }
  rotunda();

  // An older setback tower above the bank. Corners are chamfered in plan,
  // the limestone piers continue past the windows and the returns are deep.
  function exchangeTower() {
    const X=-16.65,Z=-91.39,Y=27.79,H=3.59;
    const stone=0xb3a38c,shadow=0x766957,verdigris=0x741554e;
    const r=randomStream(6617);
    const contour=(y,w,d,c)=>[[w,d-c],[w-c,d],[-w+c,d],[-w,d-c],[-w,-d+c],
      [-w+c,-d],[w-c,-d],[w,-d+c]].map(([x,z])=>[X+x,Y+y,Z+z]);
    const levels=[[4.85,6.78,1.29,4],[4.03,5.63,1.03,2],[3.16,4.36,1.12,2],[2.39,3.1,.88,1]];
    let floor=0;
    for(const [w,d,c,count] of levels){
      const shape=contour(floor*H,w,d,c);
      const height=count*H;
      for(let i=0;i<8;i++){
        const a=shape[i],b=shape[(i+1)%8],dx=b[0]-a[0],dz=b[2]-a[2];
        const L=Math.hypot(dx,dz),n=Math.max(1,Math.round(L/1.76)),span=L/n;
        const point=(u,y,v)=>[a[0]+(dx*u+dz*v)/L,a[1]+y,a[2]+(dz*u-dx*v)/L];
        function profile(u,A,v,B,y,h,k){
          quad(point(u,y,v),point(A,y,B),point(A,y+h,B),point(u,y+h,v),k);
        }
        const broken=(floor===0&&i===3)||(floor===4&&i===1)||(floor===6&&i===7);
        // Cap and terrace separate the stacked segments.
        tri(point(0,height,0),point(L,height,0),[X,a[1]+height,Z],shadow);
        profile(0,L,-.18,-.18,.05,height,0x302d28);
        for(const y of [.04,height-.39]){
          const bed=contour(floor*H+y,w+.21,d+.21,c+.09);
          const A=bed[i],B=bed[(i+1)%8];
          quad(A,B,point(L,y,0),point(0,y,0),shadow);
          const up=q=>[q[0],q[1]+.34,q[2]];
          quad(A,B,up(B),up(A),y<1?shadow:stone);
          quad(up(A),up(B),point(L,y+.34,0),point(0,y+.34,0),verdigris);
        }
        for(let j=0;j<n;j++){
          const u=j*span,v=u+span;
          const lost=broken&&j<n*.61;
          const h=lost?height*(.18+r()*.62):height+.35;
          profile(u,u+.11,0,.24,.1,h,shadow);
          profile(u+.11,u+.34,.24,.24,.1,h,stone);
          profile(u+.34,u+.48,.24,-.05,.1,h,shadow);
          if(!lost&&i%2===1){
            rod(point(u+.21,.13,.245),point(u+.21,h+.4,.245),.058,verdigris,4);
          }else if(lost){
            rod(point(u+.18,h,.18),point(u+.26,h+.38+r(),.09),.043,rust,3);
          }
          for(let l=0;l<count;l++){
            const t=l*H;
            if(lost&&t>h-.5){
              rod(point(u,t-.12,.04),point(v,t-.22,.12),.109,rust,4);
              rod(point(u,t-.15,.04),point(v-.12,t-1.57,.14),.056,iron,3);
              continue;
            }
            profile(u,v,.01,.01,t,.77,verdigris);
            profile(u,v,.09,.09,t+.73,.143,stone);
            profile(u,v,.03,.03,t+H-.37,.37,stone);
            if(r()>.3){
              profile(u+.29,v,-.044,-.044,t+.8,H-1.11,glass+0x243633);
            } else {
              tri(point(u+.33,t+H-.33,-.03),point(v,t+H-.33,-.03),
                point(v,t+H-.58-r(),-.05),glass+0x324742);
            }
            profile((u+v)/2+.14,(u+v)/2+.21,.01,.01,t+.86,H-1.19,brass);
            profile(u,v,.02,.02,t+H-1,.084,iron);
          }
        }
      }
      floor+=count;
    }
    const crown=contour(floor*H,2.41,3.12,.88);
    const finial=[X,Y+floor*H+5.23,Z];
    for(let i=0;i<8;i++){
      const a=crown[i],b=crown[(i+1)%8];
      tri(a,b,finial,verdigris);
      rod(a,finial,.087,brass,5);
    }
    rod(finial,[X+.34,finial[1]+5.13,Z-.12],.11,iron,5);
  }
  exchangeTower();

  // Detail on the blocks behind the broken viaduct. The old telephone
  // exchange and the half-gutted housing slab have different floor rhythms.
  function skylineBay(side,x,z,j,h,w,top,k) {
    const r=randomStream(Math.round((317+x)*433+z));
    const a=frame(x,h,z+6.5,1,1);
    const bank=z===-130;
    const near=z<=-120;
    if(near){
      for(let f=0;f<h-.1;f+=3.6){
        const b=frame(x,f,z+6.5,1,1);
        b.b(0,.27,-.11,w,.31,.43,k);
        for(const d of [-1,1]){
          b.b(d*w*.186,1.89,-.095,.141,2.39,.22,bank?0xb7a58d:iron);
          if(bank)b.b(d*(w*.5-.17),1.81,-.19,.33,3.59,.48,0xbeb092);
        }
        if(!bank&&r()<.57){
          b.b(0,.57,-.61,w,.21,1.39,0x8e816e);
          b.b(0,1.49,-1.23,w,.118,.123,iron);
          for(let l=-3;l<=3;l++){
            if(l===1&&r()<.54)continue;
            b.b(l*w*.16,1.01,-1.23,.081,.91,.086,iron);
          }
          b.b(.11,.95,-1.26,w*.51,.69,.095,metal+0x534536);
        } else b.b(0,2.53,-.093,w,.119,.18,0x665a51);
        if(!j){
          const c=frame(x-side*w*.5,f,z,side);
          c.b(0,.31,-.17,13,.46,.39,k);
          for(let l=-2;l<=2;l++)c.b(1.16+l*2.39,1.94,-.079,.117,2.48,.24,iron);
        }
      }
      if(z===-136&&!j)parapet(a,w,.38,k,r,-1);
      else parapet(a,w,1.6+r(),k,r,j%2?-1:1);
      const roof=frame(x,h,z+5.88,1,1);
      for(let i=0;i<11;i++)spall(roof,(r()-.5)*w,.21,r()*3.72,.23+r()*.69,r,0x786855);
      if(j%2===0) {
        const point=[x+w*.31,h+.26,z+4.4];
        rod(point,[point[0]+1.84,h+3.68,z+4.21],.158,rust,4);
        rod(point,[point[0]-.77,h+2.42,z+4.67],.133,iron,4);
      }
    }
    // Fractured, returning end walls on bare upper stories.
    const wall=frame(x,h,z+2,side);
    if(!j||near){
      const shallow=r()*.24;
      const A=wall.p(-4.42,.09,-w*.5);
      const B=wall.p(4,.09,-w*.5);
      const C=wall.p(4,top-h,-w*.5+shallow);
      const D=wall.p(.78,top-h-.83,-w*.5+shallow);
      quad(A,B,C,D,k);
      rod(D,A,.109,0x594638,4);
      rod(C,wall.p(4.23,top-h+.64,-w*.5+shallow+.14),.061,rust,4);
    }
    if(top-h>3.7&&j===0) {
      // The unsupported corner has folded away from the top floor.
      const v=frame(x,h+3.6,z+6.41,1,1);
      const end=v.p(w*.53,-1.13,-1.52);
      const p=v.p(-w*.5,0,.37);
      tri(p,v.p(w*.5,0,.32),end,0x8f8070);
      rod(p,end,.11,iron,4);
    }
  }

  // Distant towers are several independently fractured vertical stacks.
  // Each stack loses the cladding first, then the deck and finally its piers.
  function tower(side,X,Z,height,w,material) {
    const levels=Math.round(height/3.6), bays=4;
    const depth=13;
    const damage=pick([0,bays-1]);
    for(let j=0;j<bays;j++){
      const x=X+side*w*j;
      const f=Math.max(1,levels-Math.max(0,4-Math.abs(j-damage)*2)-Math.floor(rand()*1.7));
      const h=3.6*f;
      box(x,h/2,Z,w,h,depth,material);
      for(let i=0;i<f;i++) {
        const y=i*3.6+1.87;
        box(x,y,Z+depth*.5,w-.37,2.24,.104,rand()>.35?glass+0x333e3f:soot);
        if(!j)box(x-side*w*.5,y,Z,.14,2.24,depth-.8,glass+0x273333);
      }
      if(!j)for(let k=-2;k<=2;k++)
        box(x-side*w*.5,h*.5,Z+k*2.4,.47,h,.43,material);
      const top=h+1.2+rand()*4.7;
      skylineBay(side,x,Z,j,h,w,top,material);
      for(let k=0;k<4;k++){
        const xx=x+w*(k%2-.5),zz=Z+(k<2?.49:-.49)*depth;
        const t=top+rand()*1.43;
        box(xx,h*.5,zz,.52,h,.57,material);
        const lean=Math.sin(xx*2.1+zz);
        rod([xx,h-.18,zz],[xx+lean*.49,t,zz-.32*lean],.3,material,5);
        rod([xx+lean*.49,t,zz-.32*lean],[xx+lean*.65+rand()*.4,t+rand()*1.67+.27,zz-.35*lean],.063,rust,3);
      }
      box(x,h,Z,w,.39,depth,0x73706a);
      if(top-h>3.7)box(x,h+3.6,Z,w+.22,.31,depth-.52,0x615e58,.04*rand());
    }
  }
  // Keep the sun gap fixed when the ground-floor details change.
  seed=31260708;
  for(const [x,z,height,w,k] of [
    [-17,-130,36,3.88,0x6c6453],
    [9,-136,18,4.16,0x7d695b],[-4,-148,22,3.23,0x6d6354]
  ])tower(Math.sign(x),x,z,height,w,k);

  // A block across the side street behind the starting point.
  for(const [i,count] of [5,4,3,3,2,2,4,6,6,5].entries()) {
    const X=(i-4.5)*3.95;
    box(X,count*1.68,28,3.95,count*3.36,8,soot);
    for(let j=0;j<count;j++){
      const w=frame(X,j*3.36,23.72,1,-1);
      if(!j)storefront(w,3.95,3.36,kiln,['board','broken','shut'][i%3]);
      else windowBay(w,3.95,3.36,'brick',kiln,.84,true);
      w.b(0,0,.03,3.95,.25,.73,0x988b78);
      if(j===count-1)tooth(w,-1.96,3.36,0,1,3.3,1.91,kiln);
    }
  }
  tank(-13.71,13.43,28);
  billboard(6.51,21.23,26);

  // The viaduct has lost the middle of its span. One cantilever still
  // stands; the opposite deck and rails have folded down onto the rubble.
  for(const s of [-1,1]){
    const z=-113, foot=s*9.12;
    for(const x of [foot,s*20.8]){
      for(const dz of [-1.23,1.23]){
        box(x,3.14,z+dz,1.07,6.28,1.23,0x736b60);
        box(x,.49,z+dz,1.76,.98,1.71,0x62584f);
        box(x,5.93,z+dz,1.52,.79,1.49,0x897c69);
      }
      box(x,6.41,z,2.38,.67,5.03,0x7d7467);
      for(const d of [-1,1])
        rod([x,3.65,z+d*1.23],[x,6.33,z-d*1.28],.26,0x67564a,5);
    }
    box(s*17.53,7.07,z,17.92,.78,4.87,0x6a6153);
    for(const dz of [-2.32,2.32]){
      truss(frame(s*8.59,7.48,z+dz,s,1),17.84,2.47,12);
      box(s*17.53,6.92,z+dz,18.02,.52,.33,rust);
    }
    for(const dz of [-.78,.78]){
      box(s*17.53,7.73,z+dz,17.95,.18,.16,iron);
      const joint=[s*8.61,7.73,z+dz];
      const p=[s*5.36,s<0?7.53:3.64,z+dz+.24];
      const q=[s*3.1,s<0?6.78:1.75,z+dz+.63];
      rod(joint,p,.093,rust,5);
      rod(p,q,.078,iron,5);
    }
    for(let i=0;i<26;i++)
      box(s*(8.68+i*.683),7.55,z,.26,.18,2.63,wood+0x614d39);
    const wall=frame(foot,7.12,z,s);
    slabEdge(wall,4.68,-3.69,s<0?.93:5.72,.18,0x80776a,true);
    for(let i=0;i<3;i++){
      const p=[foot+s*i*.46,6.61,z+2.42];
      const q=[s*(18+i*2.7),6.77,z+2.41];
      cable(p,q,1.3+i*.72,.049,iron);
      grow([foot+s*.43*i,7.48,z+2.5],[0,0,1],2.34+i*.94);
    }
    const x=s*12.33;
    rod([x,7.47,z+2.44],[x,12.12,z+2.44],.121,iron);
    rod([x,11.94,z+2.44],[x,11.94,z-1.6],.081,iron);
    rod([x,10.43,z+2.44],[x,11.94,z+.31],.063,rust);
    if(s<0){
      box(x,8.48,z+2.68,2.77,2.77,.12,iron,0,0,-.061);
      const corner=(a,b)=>[x+1.37*a+.084*b,8.48+1.37*b-.084*a,z+2.754];
      g.card(corner(-1,-1),corner(1,-1),corner(1,1),corner(-1,1),49,0xc0ad8e);
    }
    cable([x,11.94,z],[s*7.31,5.23,z],1.46,.031);
    for(let j=0;j<93;j++){
      const t=rand(), a=j*2.4, r=4.63*t;
      const w=.43+rand()*1.34;
      box(s*(4.73+Math.cos(a)*r),.09+(1-t)**2*2.24,z+Math.sin(a)*r,
        w,.19+rand()*.66,w*1.44,pick([0x6d6154,0x83684f,0x9a8b7b]),rand()*.71,a,rand()*.53);
    }
  }
}
