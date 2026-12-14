// North Line survey tender. The upper and lower pressure cells enclose an
// open service gallery. The ship holds station while its optical head sweeps.
function ship(g){
  const {tri,quad,box,rod,rand}=g,{cos,sin,PI}=Math,tau=2*PI;
  const dark=0x1b2628,frame=0x3d5354,silver=0x99a8a2,paint=0x718b89;
  const red=0x942d23,ice=0x159d7e7,beacon=0x1fc3121;
  // Offsets are measured at the gallery edge. Each elliptical section has
  // a shallow keel on the inside and a deeper crown facing the open sky.
  const stations=[[-9.94,.04],[-9.84,.39],[-9.28,.65],[-8,.73],[-6,.798],[-4,.874],[-2,.943],
   [0,.996],[1.83,1],[3.57,.988],[5.16,.941],[6.68,.862],[7.82,.761],
   [8.98,.605],[9.72,.462],[10.23,.318],[10.58,.175],[10.78,.005]];
  const n=40;
  for(const upper of [true,false]){
    const f=upper?1:-1;
    function pt(i,j,lift=0){
      const k=Math.min(stations.length-2,Math.floor(i)),a=stations[k],b=stations[k+1],t=i-k;
      const x=a[0]+t*(b[0]-a[0]),R=a[1]+t*(b[1]-a[1]);
      const theta=tau*j/n,v=sin(theta),w=cos(theta);
      const depth=v>0?(upper?2.54:1.75):.408;
      return [x*(upper?1:.934)+.18*(upper?0:1),f*((upper?.988:.786)+(R*depth+lift)*v)+.064*x/10,
        (R*(upper?2.63:2.06)+lift)*w];
    }
    function skin(i,j,w,h,lift,k){
      quad(pt(i,j,lift),pt(i+w,j,lift),pt(i+w,j+h,lift),pt(i,j+h,lift),k);
    }
    for(let i=0;i<stations.length-1;i++)for(let j=0;j<n;j++){
      const c=j<20?(upper?0x849f9c:0x668683):0x354447;
      skin(i,j,1,1,0,0x293536);
      const ring=i===4||i===8||i===12||i===14;
      const edge=ring?.052:.006,off=j===0||j===20?.066:.003;
      skin(i+edge,j+off,.994-edge,.996-off,.022,c+0x10101*Math.floor(rand()*7));
      if(ring&&j<21)skin(i+.009,j,.036,1,.04,silver);
      if(j===0||j===19){
        rod(pt(i,j===0?0:20,.05),pt(i+1,j===0?0:20,.05),.033,frame,5);
        if(i>2&&i<14)skin(i+.21,j+.29,.57,.29,.049,(i===12||i===5)?ice:frame);
      }
    }
    // Intermittent running lights in the window strip along the service deck.
    for(const j of [21.64,38.36]){
      for(let i=2;i<14;i++){
        rod(pt(i,j,-.025),pt(i+1,j,-.025),.081,dark,7);
        for(let l=0;l<5;l++)skin(i+.044+.183*l,j-.25,.139,.4,.051,(i+l)%3?0x72918b:0x1d09856);
      }
    }
    for(let j of [2.4,17.6]){
      for(let i=3;i<15;i++){
        rod(pt(i,j,.055),pt(i+1,j,.055),.044,frame,6);
        if(i%3===0)rod(pt(i,j,.059),pt(i+.096,j,.059),.072,silver,7);
      }
    }
    // A circular enamel insignia wraps independently around each flank.
    for(const side of [-1,1]){
      const mark=(a,R)=>pt(10.03+R*.47*cos(a),(side<0?16.72:3.28)+R*1.83*sin(a),.067);
      for(let j=0;j<36;j++){
        const a=tau*j/36,b=tau*(j+1)/36;
        if(upper)tri(mark(0,0),mark(a,.74),mark(b,.74),red);
        quad(mark(a,.84),mark(b,.84),mark(b,.949),mark(a,.949),upper?0xc0c7b1:frame);
      }
    }
  }
  for(const s of [-1,1]){
    for(let i=0;i<13;i++){
      const x=-8.47+1.314*i,z=s*(1.118+.322*sin((i+.5)*.24));
      const p=[x,.761,z],q=[x,-.587,z*.932];
      rod(p,q,.064,frame,7);
      rod(p,[x+1.314,-.63,z*.927],.047,dark,6);
      if(i%3!==1)rod(q,[x+1.314,.77,z],.034,silver,5);
      if(i<11)for(const y of [-.47,-.22,.028]){
        rod([x,y,s*1.33],[x+1.314,y,s*1.33],y>-.01?.019:.027,frame,4);
      }
      if(i%3===2)box(x+.28,-.48,z,.34,.087,.164,ice);
    }
    // Side-mounted electric lift compressors, intake rings and pipes.
    for(const x of [-7.82,-5.24]){
      const z=1.54*s;
      rod([x-1.228,-.916,z],[x+1.232,-.916,z],.478,paint,18);
      for(const d of [-1.23,-1.08,-.28,.308,1.138]){
        rod([x+d,-.916,z],[x+d+.081,-.916,z],.513,dark,20);
      }
      for(let i=0;i<14;i++){
        const a=tau*i/14;
        rod([x-1.25,-.916,z],[x-1.27,-.916+.45*cos(a),z+.45*sin(a)],.051,frame,5);
      }
    }
    for(let j=0;j<3;j++){
      rod([-7.8,-1.35-j*.11,s*1.39],[-3.97,-1.52-j*.11,s*1.409],.054,dark,6);
      rod([-3.97,-1.52-j*.11,s*1.409],[-3.49,-1.26,s*1.064],.064,silver,6);
    }
    // Swept copper rudders at the tail.
    for(const dz of [1.124,1.234]){
      quad([-10.18,3.713,s*dz],[-8.37,3.228,s*dz],[-6.42,1.53,s*dz],[-9.952,1.297,s*dz],paint);
      quad([-10.18,3.713,s*dz],[-8.37,3.228,s*dz],[-8.286,3.094,s*dz],[-10.15,3.56,s*dz],red);
    }
    rod([-9.91,1.21,s*1.179],[-10.19,3.73,s*1.179],.086,frame,6);
    rod([-10.17,3.69,s*1.179],[-10.1,3.73,s*1.179],.094,beacon,8);
    rod([-9.766,.938,s*.6],[-9.883,.782,s*2.9],.131,dark,6);
    for(const y of [.68,.831])quad([-9.6,y,s*.7],[-10.134,y,s*2.939],[-8.767,y,s*3.082],[-6.435,y,s*.83],paint);
    for(let i=0;i<8;i++){
      box(2.812+i*.374,-1.873,s*1.057,.325,.302,.117,frame,0,0,.048);
      box(2.808+i*.374,-1.881,s*1.121,.276,.16,.026,i%3?0x1d0985d:dark);
    }
    for(const x of [-5.168,5.641]){
      box(x,-2.047,s*.847,1.456,.376,.898,frame);
      for(let i=0;i<5;i++){
        const u=x-.51+i*.259;
        box(u,-2.263,s*.881,.188,.091,.616,dark);
        box(u,-2.314,s*.869,.13,.017,.452,i===4?ice:paint);
      }
      rod([x,-2.1,s*.854],[x-.155,-2.818,s*.875],.057,silver,7);
      rod([x-.155,-2.751,s*.875],[x-.154,-2.898,s*.875],.072,beacon,8);
    }
  }
  for(let i=0;i<5;i++)rod([-8.56,.104+i*.093,-.375],[-5.34,.101+i*.093,-.375],.152,i%2?dark:frame,8);
  box(-4.255,.02,0,5.82,1.26,1.528,frame);
  for(let i=0;i<9;i++){
    box(-6.557+i*.56,.224,.782,.389,.39,.041,i%2?dark:0x187afa6);
    box(-6.557+i*.56,.209,-.782,.388,.369,.041,i%3?0x187afa6:dark);
  }
  // Upper-deck bridge and a flexible line of signal pennants.
  box(-6.94,2.911,0,2.418,.797,1.72,frame);
  box(-6.74,3.626,0,1.741,.92,1.328,paint);
  box(-6.74,3.855,0,1.869,.364,1.44,dark);
  box(-6.739,4.068,0,2.014,.098,1.574,silver);
  for(let j=-3;j<=3;j++)for(const s of [-1,1])box(-6.74+j*.257,3.859,s*.725,.176,.258,.019,j%3?0x1d89d55:frame);
  rod([-6.75,4,0],[-6.75,5.694,0],.068,dark,8);
  rod([-6.75,5.623,0],[-6.75,5.758,0],.117,beacon,8);
  rod([3.834,3.246,0],[3.834,3.997,0],.051,frame);
  for(let j=0;j<21;j++){
    const q=t=>[-6.75+10.584*t,5.491-1.511*t-3.502*t*(1-t),0];
    const a=q(j/21),b=q((j+1)/21);
    rod(a,b,.012,dark,4);
    if(j%3!==0){
      const tip=[a[0]+.119,a[1]-.248,.089];
      tri(a,b,tip,j%3===2?0x1d982f24:0x1ddacba1,[0,0],[1,0],[.5,1]);
    }
  }
  // Sensor cradle, bearing rings and an articulated Fresnel searchlight.
  // Material 21 rotates about the universal joint, 22 is the luminous lens.
  const sphere=(i,r,h)=>[Math.cos(tau*i/40)*r,h,Math.sin(tau*i/40)*r];
  function lathe(rows,colors){
    for(let j=0;j<rows.length-1;j++){
      for(let i=0;i<40;i++){
        quad(sphere(i,...rows[j]),sphere(i+1,...rows[j]),sphere(i+1,...rows[j+1]),sphere(i,...rows[j+1]),colors[j]);
      }
    }
  }
  lathe([[.87,-2.31],[.92,-2.46],[.92,-2.53],[.77,-2.57],[.77,-2.68],[.691,-2.708],[.644,-2.772],[.53,-2.78],[.12,-2.82]],
    [dark,frame,silver,dark,frame,silver,dark,dark]);
  const moving=0x15000000;
  lathe([[.12,-2.44],[.39,-2.56],[.556,-2.76],[.552,-2.93],[.517,-3.04],[.52,-3.09],
    [.471,-3.147],[.481,-3.211],[.397,-3.252],[.372,-3.204],[.24,-3.231],[.08,-3.252],[0,-3.256]],
    [moving|dark,moving|frame,moving|dark,moving|frame,moving|silver,moving|dark,moving|frame,
     moving|silver,moving|dark,0x166dd8f5,0x16a8ebfa,0x16e9fafb]);
  for(let j=0;j<40;j+=2){
    rod(sphere(j,.895,-2.5),sphere(j,.902,-2.34),.043,j%4?frame:silver,5);
    rod(sphere(j,.516,-3.055),sphere(j,.488,-3.225),.022,moving|frame,5);
  }
}

// The hull holds station in clear air. Only the optics track the ground.
function searchLight(time,shipPos){
  const swivel=[shipPos[0],shipPos[1]-2.825,shipPos[2]];
  const target=[4.4*Math.tanh(2.5*Math.sin(time*.26)),.45,-18+5*Math.sin(time*.52)];
  const length=Math.hypot(...target.map((n,i)=>n-swivel[i]));
  const lamp=swivel.map((n,i)=>n+.433*(target[i]-n)/length);
  return {lamp,target};
}
