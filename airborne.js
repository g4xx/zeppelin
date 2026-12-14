// The birds are small articulated meshes. The second texture coordinate is
// the wing joint's distance from the breast. Primary feathers follow the wrist.
function airborne({tri}) {
  const r=randomStream(471);
  for(let i=0;i<13;i++){
    const black=0x18181614,slate=0x18272b30;
    function face(a,b,c,k=black){
      const hinge=p=>[i/16,Math.max(0,Math.abs(p[0])-.051)];
      tri(a,b,c,k,hinge(a),hinge(b),hinge(c));
    }
    function quad(a,b,c,d,k){face(a,b,c,k);face(a,c,d,k)}
    for(let s of [-1,1]){
      const breast=[0,-.088,-.056],back=[0,.062,.015],side=[s*.073,0,.03];
      const neck=[0,.052,-.188],eye=[s*.045,.015,-.156],chin=[0,-.032,-.165];
      const tail=[0,.029,.225],beak=[0,.004,-.281];
      face(breast,side,tail);face(breast,eye,chin);face(eye,side,breast);
      face(back,eye,side);face(back,neck,eye);face(back,side,tail);
      face(chin,eye,beak);face(neck,eye,beak);
      quad([0,0,.113],[s*.036,.008,.130],[s*.104,.038,.317],[0,.033,.365],slate);
      const shoulder=[s*.046,.015,-.087],elbow=[s*.163,.056,-.055],wrist=[s*.354,.015,-.172];
      const inner=[s*.047,0,.119],outer=[s*.229,.014,.134],knuckle=[s*.381,-.006,.035];
      quad(shoulder,elbow,outer,inner,black);
      quad(elbow,wrist,knuckle,outer,slate);
      for(let f=0;f<7;f++){
        const t=f/7,u=(f+1)/7;
        const root=u=>[s*(.35+.026*u),.005,.047-.219*u];
        const tip=u=>[s*(.365+.278*Math.sin(u*1.94)),u*.021-.022,.152-.25*u];
        const a=tip(t),b=tip(u);b[2]+=.012;b[0]-=.013;
        quad(root(t),root(u),b,a,f%2?slate:black);
      }
    }
  }
  // Scraps of leaves drift through gaps between the buildings. The UV pair
  // is a stable individual seed, independent of walk speed or frame rate.
  for(let i=0;i<191;i++){
    const seed=[r(),r()],w=.017+r()**3*.066;
    const k=0x19000000+[0xa16a32,0xc88440,0x966737,0x75633b,0xbcb292][i%5];
    const a=[-w,0,0],c=[w,w*.23,0];
    for(const s of [-1,1])tri(a,c,[-.12*w,w*.18,s*w*.42],k,seed,seed,seed);
  }
}
