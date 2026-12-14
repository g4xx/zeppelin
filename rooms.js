// The same bay measurements drive the open shopfronts, floor, collision
// volumes, navigation tests and indoor light. u runs north, d into the lot.
const rooms=[
 {name:'cinema',x:10.94,z:-12.895,w:3.97,h:3.68,tint:0x7833230,bench:0x4893026},
 {name:'clinic',x:-10.38,z:-20.175,w:4.35,h:4.16,tint:0x7355a53,bench:0x4577867},
 {name:'metro',x:10.66,z:-74.425,w:4.17,h:4.26,tint:0x73c615f,bench:0xb775238}
];
function roomAt(x,z){
 return rooms.find(a=>Math.sign(x)===Math.sign(a.x)&&
  Math.abs(x)<Math.abs(a.x)+5.72&&Math.abs(z-a.z+a.w*.5)<a.w-.36);
}
function walkFloor(x,z){
 const a=roomAt(x,z);
 if(a&&Math.abs(x)>8.22)return .145;
 return surfaceHeight(x,z);
}
function interiors(g){
 const {box,rod,tri,quad,card,block}=g;
 const steel=0x3424845,brass=0x39e8059,wood=0xb6b4d38,rust=0x35d3929;
 for(const room of rooms){
  const {name,x,z,w,h,tint,bench}=room,s=Math.sign(x),r=randomStream(137+Math.round(-z*438));
  const clinic=name==='clinic',theatre=name==='cinema';
  const p=(u,y,d)=>[x+s*d,y,z-u];
  const b=(u,y,d,W,H,D,k,tilt=0)=>box(...p(u,y,d),D,H,W,k,tilt);
  const line=(a,c,r,k=steel,n=6)=>rod(p(...a),p(...c),r,k,n);
  const stop=(u,d,W,D)=>block(x+s*d,z-u,D,W);
  const poster=(u,y,d,w,h,id,tint=0xd6cbb6)=>card(p(u+s*w/2,y-h/2,d),p(u-s*w/2,y-h/2,d),
    p(u-s*w/2,y+h/2,d),p(u+s*w/2,y+h/2,d),id,tint);
  const start=-w/2,end=1.5*w;
  // A continuous sill from the broken pavement. The two adjoining bays
  // form one room with a shattered display and a separate, open entrance.
  const path=Math.abs(x)-8.6;
  b(.5*w,.054,-path/2,2*w,.176,path+.023,0x716757);
  b(.5*w,.047,3,2*w,.165,6.12,0x4a433a);
  b(.5*w,h-.4,0,2*w-.1,.77,.44,tint);
  b(.5*w,h-.81,-.19,2*w,.104,.43,brass);
  b(.5*w,h-.117,-.185,2*w,.131,.48,steel);
  const width=2*w/17;
  for(let i=0;i<17;i++)for(let j=0;j<13;j++){
    const u=start+(i+.5)*width,d=.23+j*.464;
    let k=clinic?0x989585:theatre?0x675348:0x72695f;
    if((i+j)%2===0)k-=clinic?0x26221b:0x120f0b;
    if(r()<.052&&i>8)continue;
    b(u,.131+r()*.004,d,width-.005,.022,.459,k,r()<.04?r()*.084:0);
  }
  for(const u of [start,end]){
    const sign=u===start?1:-1;
    b(u,h/2,3,.24,h,6,0xa7c5042);
    b(u+sign*.136,.79,3,.039,1.32,6,tint);
    for(const y of [.23,1.42,h-.43])b(u+sign*.156,y,3,.109,.089,6,brass);
    for(let i=0;i<12;i++){
      const d=i*.475+.312;
      b(u+sign*.154,1.,d,.046,.74,.437,tint);
      if(r()<.73)b(u+sign*.134,2.24,d,.056,1.37+r()*.49,.482,0x8c8172);
    }
  }
  b(w/2,h/2,6.086,2*w,h,.19,0xa7d5140);
  b(.5*w,.925,5.977,2*w,1.64,.077,tint);
  for(const y of [.247,1.733,h-.51])b(.5*w,y,5.91,2*w,.069,.086,wood);
  for(let i=0;i<11;i++){
    const u=start+.42+i*.73;
    b(u,h-.258,3,.075,.19,5.89,i%3?steel:wood);
    if(i%3===0)line([u,h-.39,.14],[u,h-.39,5.97],.046,rust);
  }
  // Splintered jambs and a door swung against one wall.
  for(const side of [-1,1]){
    const lo=side<0?start:1.28,hi=side<0?-1.28:w/2;
    b((lo+hi)*.5,h*.5,0,hi-lo,h,.365,0xa79513f);
    b(side*1.243,(h-.8)*.5,0,.108,h-.81,.31,tint);
    b(side*1.27,(h-.8)*.5,-.177,.049,h-.8,.052,brass);
    stop((lo+hi)*.5,0,hi-lo+.08,.43);
    for(let j=0;j<12;j++)b(side*(1.343+r()*.12),.23+j*.2,-.234,.169,.162,.083,0xa7b5444,r()*.2);
  }
  b(-1.183,1.332,.712,.092,2.39,1.35,tint);
  b(-1.132,1.539,.704,.024,1.299,1.08,0x8273937);
  line([-1.052,.96,1.16],[-1.052,1.274,1.16],.021,brass);
  stop(-1.176,.72,.16,1.414);
  b(0,2.612,-.021,2.44,.152,.338,tint);
  b(0,2.788,-.022,2.48,.214,.137,0x9292922);
  // A broken window opens to the same lobby. The low wall is solid.
  b(w,.488,.013,w,.912,.382,tint);
  b(w,.944,-.014,w,.135,.593,0x97856d);
  stop(w,0,w,.51);
  for(let i=0;i<=6;i++){
    const u=w*.5+i*w/6;
    if(i!==3)b(u,1.89,0,.044,1.91,.094,steel);
    if(i<6){
      const t=u+w/6;
      tri(p(u,1,.04),p(t,1,.04),p(u+r()*.6,1.07+r()*.33,.018),0x1f405354,[0,0],[1,0],[.5,1]);
      tri(p(t,h-.812,0),p(u,h-.812,0),p(u+.21,h-1-r()*.62,.049),0x1f374643,[1,0],[0,0],[.31,1]);
    }
  }
  if(!theatre)poster(w,2.157,-.063,.881,.881,clinic?48:49);
  // Hanging work lamp and its metal shade. Its position also drives
  // local light and dust scattering in the surface and volume shaders.
  line([.42,h-.15,2.52],[.42,2.651,2.52],.016,0x9262727);
  line([.42,2.712,2.52],[.42,2.57,2.52],.071,steel,12);
  for(let i=0;i<18;i++){
    const edge=(a,R,Y)=>p(.42+R*Math.cos(a*Math.PI/9),Y,2.52+R*Math.sin(a*Math.PI/9));
    quad(edge(i,.073,2.69),edge(i+1,.073,2.69),edge(i+1,.288,2.504),edge(i,.288,2.504),tint);
    tri(edge(i,.266,2.505),edge(i+1,.266,2.505),p(.42,2.626,2.52),0x1cf3c08b);
    quad(edge(i,.048,2.561),edge(i+1,.048,2.561),edge(i+1,.067,2.437),edge(i,.067,2.437),0x1cffe8aa);
    tri(edge(i,.067,2.437),edge(i+1,.067,2.437),p(.42,2.394,2.52),0x1cffeab4);
  }
  // Walled-up passage, pinned schedules and one last marked escape route.
  const exit=.033;
  b(exit,1.344,5.861,1.524,2.39,.151,wood);
  for(let j=0;j<9;j++)b(exit+(j-4)*.154,1.297,5.766,.142,2.284,.073,j%3?wood:0xb826b4b);
  for(let j=0;j<3;j++)b(0,.762+.437*j,5.689,1.903,.138,.143,rust,j%2?.34:-.19);
  poster(w*.71,2.04,5.86,1.737,1.737,clinic?51:55,0xd4cab3);
  poster(.096,1.863,5.593,.537,.512,50);
  stop(0,5.819,1.84,.46);
  // Salvageable belongings and fixtures differ between the three buildings.
  function seat(u,d){
    const L=.61,c=theatre?bench:wood;
    for(const k of [-1,1]){
      b(u+k*.279,.421,d,.064,.576,.397,steel);
      b(u+k*.279,.725,d,.088,.056,.491,c);
    }
    b(u,.572,d,.513,.122,.493,c);
    b(u,1.014,d+.238,.514,.711,.113,bench,.04);
    b(u,1.367,d+.225,.456,.066,.094,c);
    for(const h of [.772,.974,1.183])b(u,h,d+.17,.469,.015,.013,brass);
    stop(u,d,L,.629);
  }
  function caseAt(u,d,k){
    b(u,.323,d,.633,.336,.414,k);
    b(u,.49,d,.637,.048,.415,k);
    for(const j of [-1,1]){
      b(u+j*.217,.493,d,.036,.055,.427,0x9362419);
      b(u+j*.217,.337,d-.209,.036,.352,.013,0x9362419);
      b(u+j*.217,.429,d-.216,.043,.052,.028,brass);
    }
    line([u-.108,.546,d],[u+.108,.546,d],.022,steel);
  }
  if(theatre){
    for(let j=0;j<5;j++)seat(2.041+j*.683,4.811);
    for(let j=0;j<3;j++)if(j!==1)seat(2.442+j*.688,3.239);
    caseAt(3.128,3.36,0x4475142);
    poster(4.688,2.272,5.86,.996,1.238,48);
    for(let j=0;j<11;j++)line([-1.611,.88,j*.424+.876],[-1.611,3.42,j*.424+.876],.12,j%3?0x4492927:0x4693131,7);
  }else if(clinic){
    for(let i=0;i<2;i++){
      const u=2.69+2.42*i;
      b(u,.647,4.44,1.032,.175,2.068,0x49f9777);
      b(u,.812,5.065,.872,.158,.463,0x4c0af95);
      for(const f of [-1,1]){
        for(const a of [-1,1])line([u+f*.536,.132,4.44+a],[u+f*.536,1.01,4.44+a],.031);
        line([u-.536,1.006,4.44+f],[u+.536,1.006,4.44+f],.024);
        for(let l=-3;l<=3;l++)line([u+l*.141,.659,4.44+f],[u+l*.141,1.006,4.44+f],.014);
      }
      stop(u,4.441,1.133,2.083);
    }
    for(let j=0;j<5;j++){
      b(-1.613,.493+j*.443,2.902,.447,.047,2.589,steel);
      for(let i=0;i<8;i++){
        const d=1.85+i*.309,H=.083+r()*.23;
        line([-1.519,.511+j*.443,d],[-1.519,.511+j*.443+H,d],.071,i%3?0x84a5636:0x3859074,9);
        line([-1.519,.512+j*.443+H,d],[-1.519,.535+j*.443+H,d],.075,brass,9);
      }
    }
    stop(-1.633,2.894,.51,2.616);
  }else{
    for(let j=0;j<5;j++)seat(2.04+j*.65,5.072);
    for(let i=0;i<7;i++){
      const u=1.774+i*.528;
      for(let j=0;j<2;j++){
        b(u,.787+j*1.236,2.969,.503,1.178,.542,tint);
        for(let k=0;k<4;k++)b(u,.97+k*.04+j*1.236,2.68,.301,.019,.042,steel);
        b(u-.159,.603+j*1.236,2.675,.058,.191,.054,brass);
      }
    }
    stop(3.344,2.966,3.767,.674);
    caseAt(4.872,2.131,0x46f5045);
    caseAt(4.438,1.762,0x4535a4a);
  }
  // Reclaimed window box, delaminated wallpaper and soil at the threshold.
  for(let i=0;i<97;i++){
    const u=start+.32+r()*(2*w-.65),d=.242+r()*5.51;
    const size=.028+r()**3*.114;
    tri(p(u-size,.145,d-size*.54),p(u+.073,.151,d-size),p(u,.155+r()*.057,d+size),i%4?0xc766858:0xa804b35);
    if(i%11===1){
      card(p(u-.11,.166,d+.094),p(u+.108,.163,d+.112),p(u+.084,.165,d-.122),p(u-.09,.176,d-.111),50,0xd3c6aa);
    }
  }
  for(const side of [-1,1]){
    vine(g,p(side*1.293,h-.6,-.273),[-s,0,0],side===1?2.36:1.11,552+Math.floor(w*46)+side*19);
    for(let i=0;i<7;i++)rosette(g,r,p(w+(r()-.5)*2.883,.996,.026),.475,.341,i%3===1?0:4,3,0xb5b473);
  }
  mushrooms(g,r,p(w,.157,.56),.162,8);
  growth(g,p(1.59,1.14,-.209),[-s,0,0],.83,710+Math.floor(w*5));
 }
}
