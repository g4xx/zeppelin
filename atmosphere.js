// The local solver is a world-aligned 3D grid. Six XZ slices per row let
// WebGL draw the entire volume in one pass on every supported device.
// All field positions, velocities, optical distances and times use SI units.
const flowGrid=base+`
uniform vec4 grid;
uniform float zStart,oldStart,stepTime,firstStep,flowMix;
uniform sampler2D state,estimate,pressure,previousLight,flowLight;
in vec2 uv;
out vec4 result;

vec3 cell(){
 vec2 tile=floor(gl_FragCoord.xy/grid.xz);
 return vec3(mod(gl_FragCoord.x,grid.x),tile.x+tile.y*6.+.5,mod(gl_FragCoord.y,grid.z));
}
vec3 world(vec3 c){
 return (c-vec3(.5*grid.x,1.,0.))*grid.w+vec3(0.,0.,zStart);
}
vec3 address(vec3 p,float start){
 return (p-vec3(0.,0.,start))/grid.w+vec3(.5*grid.x,1.,0.);
}
bool inside(vec3 c){
 return all(greaterThanEqual(c,vec3(.5)))&&all(lessThanEqual(c,grid.xyz-.5));
}
vec2 sliceUV(vec2 xz,float layer){
 vec2 tile=vec2(mod(layer,6.),floor(layer/6.));
 return (tile+xz/grid.xz)/vec2(6.,grid.y/6.);
}
// Hardware bilinear in XZ. The two slices never sample across a tile border.
vec4 trilinear(sampler2D source,vec3 c){
 c=clamp(c,vec3(.5),grid.xyz-.5);
 float i=floor(c.y-.5);
 vec4 a=textureLod(source,sliceUV(c.xz,i),0.);
 vec4 b=textureLod(source,sliceUV(c.xz,min(i+1.,grid.y-1.)),0.);
 return mix(a,b,c.y-.5-i);
}
ivec2 texel(vec3 c){
 vec2 tile=vec2(mod(floor(c.y),6.),floor(c.y/6.));
 return ivec2(c.xz+tile*grid.xz);
}
const vec3 DX=vec3(1.,0.,0.),DY=vec3(0.,1.,0.),DZ=vec3(0.,0.,1.);
vec3 normalOfField(vec3 p){
 float h=.14;
 vec3 n=vec3(obstacle(p+h*DX)-obstacle(p-h*DX),
             obstacle(p+h*DY)-obstacle(p-h*DY),
             obstacle(p+h*DZ)-obstacle(p-h*DZ));
 return n*inversesqrt(max(.0000001,dot(n,n)));
}
vec3 slide(vec3 v,vec3 n,float sd){
 // A free-slip boundary. Remove the inward component over two cells.
 return v-n*min(0.,dot(v,n))*(1.-smoothstep(.085,grid.w*2.15,sd));
}
`;

const transport=flowGrid+`
vec3 curl(vec3 p){
 // Curl of a scalar noise potential about a tilted axis. Tetrahedral
 // differencing keeps the stirring field smooth across slice boundaries.
 vec3 q=p*vec3(.089,.146,.1)+vec3(-.084,.033,.039)*time;
 const vec2 h=vec2(.036,-.036);
 vec3 g=vec3(1.,-1.,-1.)*textureLod(cloud,q+h.xyy,0.).r
       +vec3(-1.,1.,-1.)*textureLod(cloud,q+h.yxy,0.).r
       +vec3(-1.,-1.,1.)*textureLod(cloud,q+h.yyx,0.).r
       +vec3(1.)*textureLod(cloud,q+h.xxx,0.).r;
 return cross(g*vec3(.89,1.46,1.),vec3(.37,.71,1.06));
}
float seedDust(vec3 p,float sd){
 // Soft windrows and discrete updrafts from the ruins. This is the source
 // and initial condition. Suspended dust is subsequently transported.
 vec3 q=(p+time*vec3(-.58,.04,.16))*vec3(.062,.111,.071);
 float warp=textureLod(cloud,q.yzx*1.76+vec3(.03*time,.083,.05),0.).r;
 float a=textureLod(cloud,q+vec3(.061,-.133,.096)*(warp-.5),0.).r;
 float b=textureLod(cloud,q*2.45+vec3(.14*warp,-.032*time,.22),0.).r;
 float c=textureLod(cloud,q*4.06+vec3(.02*time,.093*a,.12*b),0.).r;
 // The source is strongest in sheltered pockets. Let gusts peel
 // coherent lobes off the ground instead of fitting a single upper contour.
 float y=max(p.y,0.);
 float cover=smoothstep(.35,.76,.54*a+.24*b+.22*c);
 float shoulder=smoothstep(.62,3.8,abs(p.x));
 vec3 shifted=q*1.53+vec3(.11*c,.068*b,-.178*warp);
 float gust=textureLod(cloud,shifted+vec3(.058,-.22,.19),0.).r;
 float pocket=smoothstep(.36,.76,b*.56+warp*.18+.26*c);
 float saltation=(.027+.461*cover)*exp(-y*(2.45+2.8*(1.-warp)));
 float uplift=smoothstep(.44,.77,.42*warp+.38*b+.2*a);
 float thickness=.15+.47*cover+.21*uplift;
 float h=(y-.085-1.11*uplift-.36*(a-.5)-.26*(c-.5))/thickness;
 float drift=exp(-h*h)*smoothstep(.365,.781,.33*a+.38*gust+.29*c);
 // Each sheltered eddy has a moving head, a thinning tail and a
 // different rise height. Density also falls away on the lee side.
 float eddy=.62*gust+.24*warp+.14*a;
 float head=smoothstep(.481,.784,eddy)*exp(-y*(1.9-1.26*pocket));
 float plume=exp(-.81*y)*smoothstep(.618,.84,.42*warp+.36*a+.22*c);
 float loose=saltation+(.23+.81*pocket)*drift+.823*head+.39*plume;
 return loose*(.71+.88*shoulder)*(1.+.39*exp(-sd*2.9))*(1.-smoothstep(2.84,4.27,y));
}
void foot(vec3 p,vec3 stamp,inout vec3 v,inout float dust){
 float age=time-stamp.z;
 if(age<0.||age>.7||p.y>1.32)return;
 vec2 d=p.xz-stamp.xy-vec2(.31,-.06)*age;
 float r=length(d),a=(r-.135-.64*age)/(.146+.098*age);
 float h=(p.y-.09-.46*age)/(.21+.21*age);
 float pulse=exp(-a*a-h*h)*(1.-age/.7);
 vec2 push=d/max(.036,r);
 v+=vec3(push.x,.63,push.y)*(pulse*stepTime*9.3);
 dust+=pulse*stepTime*2.89;
 dust*=1.-min(1.,stepTime*9.5)*exp(-r*r*14.-h*h);
}
void main(){
 vec3 c=cell(),p=world(c);
 float sd=obstacle(p);
 if(sd<=.007){result=vec4(0.,0.,0.,-1.);return;}
 vec3 normal=sd<.77?normalOfField(p):vec3(0.);
 vec3 from=address(p,oldStart);
 bool reset=firstStep>.5||!inside(from);
 float supply=seedDust(p,sd);
 vec3 air=curl(p);
 float shear=sin(p.z*.87+time*.74+sin(p.x*.62-.52*time));
 vec3 wind=vec3(.56+.31*shear,
    .072*cos(p.x*1.76+time)-.057,
    -.139+.226*sin(.61*time+.81*p.x))+.94*air;
 // Deflect the wind up and around windward obstacles. The projected
 // velocity carries this circulation into the wake on subsequent steps.
 float front=max(0.,-dot(normal,wind))*(1.-smoothstep(.13,.74,sd));
 wind+=front*(DY*.68+cross(normal,DY)*(.29+.45*shear));
 wind=slide(wind,normal,sd);
 vec3 velocity=wind;
 float dust=supply;
 if(!reset){
   vec3 drift=slide(texelFetch(state,texel(from),0).xyz,normal,sd);
   vec3 source=p-drift*stepTime;
   float gap=obstacle(source);
   // Clip backtraces to the fluid side before interpolation. The CFL
   // bound on velocity keeps a trace shorter than a wall voxel.
   if(gap<.035)source+=(.035-gap)*normal;
   vec3 donor=address(source,oldStart);
   if(inside(donor)&&obstacle(source)>.0){
     vec4 old=trilinear(state,donor);
     velocity=mix(old.xyz,wind,1.-exp(-stepTime*1.86));
     dust=mix(old.a,supply,1.-exp(-stepTime*(.51+1.38*exp(-4.*sd))));
     velocity.y+=stepTime*(.71*dust-.08);
   }
 }
 foot(p,stampA,velocity,dust);foot(p,stampB,velocity,dust);
 foot(p,stampC,velocity,dust);foot(p,stampD,velocity,dust);
 velocity=slide(velocity,normal,sd);
 velocity*=min(1.,.139/max(.00001,stepTime*length(velocity)));
 result=vec4(velocity,min(dust,1.85));
}`;

// One divergence pass, followed by pressure relaxation with a Neumann
// boundary at solids. The pressure scale absorbs grid spacing and dt.
const divergence=flowGrid+`
float component(vec3 c,vec3 axis,float face){
 if(!inside(c))return face;
 vec4 v=texelFetch(estimate,texel(c),0);
 return v.a<0.?-face:dot(v.xyz,axis);
}
void main(){
 vec3 c=cell();
 vec4 v=texelFetch(estimate,texel(c),0);
 if(v.a<0.){result=vec4(0.,0.,0.,-1.);return;}
 float div=.5*(component(c+DX,DX,v.x)-component(c-DX,DX,v.x)+
   component(c+DY,DY,v.y)-component(c-DY,DY,v.y)+
   component(c+DZ,DZ,v.z)-component(c-DZ,DZ,v.z));
 result=vec4(-div/6.,div,0.,0.);
}`;
const pressureGrid=flowGrid+`
float pressureAt(vec3 c,float wall){
 if(!inside(c))return 0.;
 vec4 other=texelFetch(pressure,texel(c),0);
 return other.a<0.?wall:other.r;
}
`;
const relaxPressure=pressureGrid+`
void main(){
 vec3 c=cell();
 vec4 v=texelFetch(pressure,texel(c),0);
 if(v.a<0.){result=v;return;}
 float sum=pressureAt(c+DX,v.r)+pressureAt(c-DX,v.r)+
   pressureAt(c+DY,v.r)+pressureAt(c-DY,v.r)+pressureAt(c+DZ,v.r)+pressureAt(c-DZ,v.r);
 result=vec4((sum-v.g)/6.,v.g,0.,0.);
}`;
const projectFlow=pressureGrid+`
void main(){
 vec3 c=cell(),p=world(c);
 vec4 v=texelFetch(estimate,texel(c),0);
 if(v.a<0.){result=vec4(0.);return;}
 float h=texelFetch(pressure,texel(c),0).r;
 vec3 grad=vec3(pressureAt(c+DX,h)-pressureAt(c-DX,h),
   pressureAt(c+DY,h)-pressureAt(c-DY,h),pressureAt(c+DZ,h)-pressureAt(c-DZ,h));
 v.xyz-=.5*grad;
 float sd=obstacle(p);
 if(sd<grid.w*2.16)v.xyz=slide(v.xyz,normalOfField(p),sd);
 v.xyz*=min(1.,.139/max(.00001,stepTime*length(v.xyz)));
 result=v;
}`;

// Bake the dust's own optical depth towards the sun into the dynamic grid.
// Premultiplication lets trilinear interpolation preserve thin lit margins.
const lightFlow=flowGrid+`
void main(){
 vec3 c=cell(),p=world(c);
 float d=texelFetch(state,texel(c),0).a;
 if(d<=.00001){result=vec4(0.);return;}
 float optical=0.,prev=0.;
 for(int i=0;i<5;i++){
   float next=.31+float(i)*(.42+.151*float(i));
   vec3 at=c+sun*(.5*(prev+next)/grid.w);
   if(!inside(at))break;
   optical+=trilinear(state,at).a*(next-prev);
   prev=next;
 }
 float direct=sunAt(p)*exp(-optical*.87);
 vec3 sky=skyBounce(p)+scannerBounce(p,vec3(0.));
 result=vec4(1.,direct,sky.r,sky.b)*d;
}`;

// Front-to-back integration of two participating media. Suspended dust in
// the local volume receives its own extinction, sun and indirect lighting.
// The skyline extends the volume through much larger wind-driven plumes.
const medium=flowGrid+`
float phaseHG(float mu,float g){
 float d=1.+g*g-2.*g*mu;
 return (1.-g*g)/(d*sqrt(d));
}
vec4 suspension(vec3 p,float swirl,float turbulence,float thick,float direct,float t){
 if(p.y>4.5)return vec4(0.);
 // Sub-cell erosion adds detail without locking a noise pattern to the
 // camera. Advection and illumination remain in world coordinates.
 float fine=turbulence;
 if(t<11.&&p.y<2.2&&budget<.5){
   vec3 q=p*vec3(.237,.319,.221)+vec3(-.129,.048,.041)*time;
   q+=vec3(thick,swirl,turbulence)*.163;
   float local=textureLod(cloud,q,0.).r;
   fine=mix(local,turbulence,smoothstep(4.,11.,t));
 }
 vec3 drift=vec3(swirl-.5,fine-.5,thick-.5);
 vec3 at=p+vec3(.228,.43,.294)*drift;
 vec3 c=address(at,zStart);
 vec3 edge=min(c,grid.xyz-c)*grid.w;
 float weight=smoothstep(.04,1.56,edge.x)*smoothstep(.19,3.31,edge.z);
 vec4 value=vec4(0.);
 if(weight>0.){
   vec4 newest=trilinear(flowLight,c);
   vec4 last=trilinear(previousLight,address(at,oldStart));
   value=mix(last,newest,flowMix)*(.21+1.53*smoothstep(.19,.81,fine));
 }
 if(weight<1.){
   float outside=(.014+.62*thick*thick+.22*swirl*swirl)*exp(-1.68*max(.0,p.y));
   value=mix(vec4(1.,direct*.79,.135,.17)*outside,value,weight);
 }
 return value*smoothstep(-.012,.108,obstacle(p));
}
void main(){
 vec3 ray=sight(uv+jitter);
 float dist=texture(scene,uv).a;
 float glare=sat(dot(ray,sun));
 vec3 fog=vec3(0.);
 float trans=1.,reach=min(dist,105.);
 float mu=dot(ray,sun);
 float phase=.021+.046*phaseHG(mu,.59)+.0074*phaseHG(mu,.91);
 vec3 wind=vec3(-.69,.019,.193)*time;
 float cursor=0.;
 // Keep segment boundaries independent of the scene depth. The last
 // segment alone is cut short as a silhouette crosses the viewing ray.
 for(int i=0;i<60;i++){
   if(cursor>=reach||trans<.004)break;
   float ds=min(reach-cursor,mix(.156+.077*cursor,.232+.109*cursor,budget));
   float t=cursor+.5*ds;
   cursor+=ds;
   vec3 p=eye+ray*t;
   vec3 at=(p+wind)*vec3(.039,.084,.047);
   float swirl=textureLod(cloud,at*1.67-wind*.018,0.).r;
   float dust=textureLod(cloud,at+vec3(swirl*.052,-swirl*.11,0.),0.).r;
   float turbulence=textureLod(cloud,at*4.63+vec3(.11*swirl,time*.021,0.),0.).r;
   float puffs=smoothstep(.307,.768,.59*dust+.27*swirl+.14*turbulence);
   float y=max(.0,p.y);
   float shelf=exp(-abs(p.y-6.7+dust*4.1+swirl)*.59);
   float density=(.0056+.0081*exp(-y*.48)+(.036+.123*shelf)*puffs)*exp(-.009*y);
   // Use visibility filtered over the actual probe cells in long
   // segments. This suppresses the sawtooth shadows of overhead wires.
   float direct=0.;
   float broad=smoothstep(3.,16.,t);
   if(broad<1.)direct=sunAt(p);
   if(broad>0.){
     bool high=p.y>10.23||abs(p.x)>17.68||p.z< -93.67||p.z>13.65;
     vec3 q=probeCoord(p,high);
     float sunFraction=textureLod(probes,q+vec3(0.,128./232.,0.),0.).a;
     direct=mix(direct,sunFraction,broad);
   }
   vec4 bed=suspension(p,swirl,turbulence,puffs,direct,t);
   float room=smoothstep(8.7,11.44,abs(p.x))*(1.-smoothstep(2.1,5.56,p.y));
   float sigma=(density+bed.r)*(1.-.84*room);
   float absorb=1.-exp(-sigma*ds);
   // 'bed' stores density-weighted sun visibility and the red/blue
   // components of diffuse skylight. Use the same light probes as the road.
   vec3 ambient=vec3(bed.b,mix(bed.b,bed.a,.54),bed.a)*vec3(.77,.74,.746);
   ambient+=bed.r*vec3(.026,.034,.045);
   vec3 high=mix(vec3(.021,.037,.054),vec3(.064,.061,.061),smoothstep(.8,14.,y));
   vec3 src=(ambient+density*high)*(1.-.65*room);
   src+=phase*(amber*direct*density*(1.46-.85*dust+.26*turbulence)+
               vec3(1.,.733,.481)*bed.g*1.92);
   // The beam also illuminates dense drifting lobes at street level.
   if(lightOn>.01&&p.y<4.2&&bed.r>.001&&abs(p.z+18.)<10.){
     src+=vec3(.135,.354,.661)*bed.r*beam(p,-aim);
   }
   vec3 scatter=src/max(.00001,density+bed.r);
   if(room>.05){
     vec3 d=workLamp(p)-p;
     scatter+=room*vec3(.5,.263,.093)*smoothstep(-.043,.238,d.y)/(.31+dot(d,d));
   }
   fog+=trans*absorb*scatter;
   trans*=1.-absorb;
 }
 // Integrate over the section of this viewing ray that is inside the cone.
 // A finite integral also handles a camera inside the beam, facing sideways.
 vec3 axis=normalize(target-lamp),rel=lamp-eye;
 float ca=dot(axis,ray),sine=sqrt(max(.00001,1.-ca*ca));
 float along=clamp((ca*dot(ray,rel)-dot(axis,rel))/(sine*sine),0.,30.);
 vec3 center=rel+axis*along;
 float depth=dot(ray,center),width=.14+.071*along;
 float extent=2.16*width/max(.14,sine);
 float lo=max(.015,depth-extent),hi=min(dist,depth+extent);
 float cone=0.;
 if(lightOn>0.&&hi>lo&&length(ray*depth-center)<width*2.83){
   float ds=(hi-lo)/10.;
   for(int i=0;i<10;i++){
     float z=lo+(float(i)+.5)*ds;
     vec3 q=ray*z-rel;
     float t=dot(axis,q);
     float radius=.14+.071*max(t,0.);
     vec3 delta=q-axis*t;
     float falloff=exp(-dot(delta,delta)/(radius*radius));
     vec3 at=(eye+ray*z+wind)*vec3(.048,.116,.058);
     float dust=texture(cloud,at).r+.43*(texture(cloud,at*4.1-wind*.16).r-.5);
     dust=smoothstep(.22,.77,dust);
     float atten=exp(-z*.032-max(t,0.)*.055)*smoothstep(-.05,.14,t);
     float mask=scannerVisibility(eye+ray*z);
     cone+=ds*.42*falloff*atten*(.38+1.05*dust)*mask*lightOn/radius;
   }
 }
 fog+=cone*vec3(.178,.417,.81)+amber*.039*pow(glare,60.);
 result=vec4(fog,trans);
}`;

