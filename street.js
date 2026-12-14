// The municipal light poles, traction line and remnants of a station entrance.
function street(g) {
  const {box, tri, rod, block, card}=g,rand=randomStream(176);
  const steel=0x35c5a51,rust=0x3703b26,wire=0x3282728;
  function quad(a,b,c,d,col) {
    tri(a,b,c,col);
    tri(c,d,a,col);
  }
  function rope(a,b,sag,r=.013,c=wire) {
    let v=a;
    for(let i=1;i<=12;i++){
      const t=i/12, p=a.map((x,j)=>x+(b[j]-x)*t);
      p[1]-=4*t*(1-t)*sag;
      rod(v,p,r,c,3);
      v=p;
    }
  }

  // Broken barriers with remnants of hazard paint.
  function barrier(x,z) {
    block(x,z,2.66,.69);
    box(x,.16,z,2.66,.32,.69,0x878278);
    box(x,.52,z,2.65,.78,.342,0x9a8f7e);
    for(const s of [-1,1]) {
      const k=z+s*.174;
      for(let i=0;i<6;i++) {
        const u=x-1.28+.414*i;
        quad([u,.5,k],[u+.18,.5,k],[u+.36,.84,k],[u+.18,.84,k],0x77331b);
      }
      quad([x-1.32,.32,z+s*.345],[x+1.32,.32,z+s*.345],[x+1.32,.55,k],[x-1.32,.55,k],0x948a7c);
    }
    for(const dx of [-1,1]){
      const a=[x+dx-.09,.9,z],b=[x+dx,.995,z],c=[x+dx+.09,.9,z];
      rod(a,b,.018,rust);
      rod(b,c,.018,rust);
    }
  }
  function lamp(s,z,lean) {
    const x=s*(s<0&&z>-17?8.68:7.39);
    const base=[x,.05,z], bend=[x+lean,6.91,z+.27], end=[x+lean-s*2.1,7.44,z+.27];
    rod(base,bend,.087,steel,8);
    rod(base,[x+lean*.17,1.22,z+.044],.164,steel,8);
    rod(bend,end,.057,steel);
    rod([x+lean*.8,5.57,z+.22],[x+lean-s*1.2,7.22,z+.27],.034,rust);
    box(...end,1.03,.22,.41,steel);
    box(end[0],end[1]-.12,end[2],.815,.053,.34,0x968e77);
    block(x,z,.33,.33);
    return bend;
  }

  for(const [x,z] of [[4.29,-15.65],[-4.8,-24.86],[3.89,-32.66],[-4.85,-42],[5.3,-60],[-4.31,-83]])barrier(x,z);
  for(const s of [-1,1]){
    let last;
    for(let i=0;i<6;i++){
      const pole=lamp(s,i===1?(s===1?-10.42:-23.54):(s===1?3.5:-4.67)-17*i,s*(rand()-.71)*2.1);
      if(last) rope(last,pole,.75+rand()*1.65,.023);
      if(last&&rand()<.7) rope(last,pole,1.25+rand()*2.21);
      if(i===1||i===3||i===5){
        const other=[-s*10.4,7.21+rand()*4,pole[2]-5];
        rope(pole,other,1.69,.021);
        rope(pole,other,2.35,.031);
      }
      last=pole;
    }
  }
  // Tangled slack overhead lines and suspension clips above the old rails.
  for(let i=0;i<5;i++){
    const z=4.8-20*i,tip=[-4.8,5.86,z-.24],a=[-8.74,.06,z];
    const b=[-8.5,6.52,z];
    rod(a,b,.085,rust,9);
    rod([-8.5,5.84,z],tip,.041,steel);
    rod(b,tip,.027,rust);
    rod(a,[-8.68,1.12,z],.148,steel,9);
    block(a[0],z,.42,.42);
    if(i!==1){
      let end=i===0?[-5.21,5.86,-15.4]:[-4.8,5.86,z-20.24];
      rope(tip,end,i===0?1.13:1.75,.024);
      if(i===0)rope(b,[-8.3,6.53,z-20],1.46,.014);
    }else{
      rope(tip,[-4.7,.1,z-.93],1,.013,0x3533328);
    }
    for(let j=0;j<5;j++)rod([-5.27+j*.08,5.86,z-.22],[-5.23+j*.08,5.86,z-.22],.092,0x3645549,10);
  }
  function board(x,z,id) {
    for(const s of [-1,1]){
      rod([x+s*.61,0,z],[x+s*.61,2.52,z],.043,steel,8);
      for(const y of [.23,.28,2.42])rod([x+s*.61,y,z],[x+s*.61,y+.04,z],.063,rust,6)
    }
    box(x,1.62,z,1.53,1.53,.1,steel);
    box(x,2.41,z,1.62,.075,.29,rust,.09);
    card([x-.72,.9,z+.062],[x+.72,.9,z+.062],[x+.72,2.34,z+.062],[x-.72,2.34,z+.062],id,0xbcb9ac);
    card([x+.69,.96,z-.061],[x-.69,.96,z-.061],[x-.69,2.32,z-.061],[x+.69,2.32,z-.061],id===48?51:48,0xbab9a4);
    block(x,z,1.5,.16);
    vine(g,[x+.64,2.45,z+.13],[0,0,1],1.28,id*356);
  }
  board(-3.92,-16.43,51);
  board(5.5,-29.4,48);
  board(-4.2,-52.8,49);
  board(4.82,-82.8,48);
}
