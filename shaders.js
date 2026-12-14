const base=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
precision highp sampler2DShadow;
precision highp sampler3D;
uniform vec3 eye,right,up,front,offset,lamp,target;
uniform vec3 aim,scanFront,scanUp,projector,stampA,stampB;
uniform float time,signal,lightOn,indirectView;
uniform vec2 scale,jitter,screenTexel;
uniform sampler2D atlas,detailMap,asphalt,ruin,earth,contact,plants,prints,noiseTex,scene,mirrorMap,relayMap;
uniform sampler2DShadow shade,spotMap,roomMap,upperShade;
uniform float farShadow;
uniform vec3 fixture,stampC,stampD;
uniform float spanX,budget,scanWidth;
uniform sampler3D cloud,probes;
uniform sampler3D obstacles;
// The distance texture holds three overlapping 36 m sections of street.
// The extra slice at each end preserves the gradient across the joins.
float obstacle(vec3 p){
 vec3 q=(p+vec3(12.,.6,96.))/.15;
 vec3 c=clamp(q,vec3(.5),vec3(159.5,47.5,719.5));
 float row=floor((c.z-.5)/240.);
 vec3 st=(c+vec3(0.,row*48.,-row*240.))/vec3(160.,144.,241.);
 float sdf=(textureLod(obstacles,st,0.).r*255.-64.)/64.;
 return sdf+.15*length(q-c);
}
// The same low sun illuminates the three-bounce probe field offline.
const vec3 sun=normalize(vec3(.039,.145,-1.));
const vec3 sunshine=vec3(8.7,5.08,2.52);
const vec3 X=normalize(vec3(1.,0.,.039)),Y=cross(X,sun);
const vec3 amber=vec3(1.,.493,.214);
const float pi=3.14159265;
float sat(float v){return clamp(v,0.,1.);}
float luminance(vec3 c){return dot(c,vec3(.23,.66,.11));}
vec3 lightSpace(vec3 v){
 v.z+=49.;
 return vec3(dot(v,X)/23.,(dot(v,Y)-6.)/26.,-dot(v,sun)/110.);
}
vec3 highLightSpace(vec3 v){
 v.z+=49.;
 return vec3(dot(v,X)/69.,(dot(v,Y)-48.)/85.,-dot(v,sun)/157.);
}
float highVisibility(vec3 p){
 vec3 q=highLightSpace(p)*.5+.5;
 if(any(greaterThan(abs(q-.5),vec3(.5))))return 1.;
 return texture(upperShade,q-vec3(0.,0.,.000165));
}
float lit(vec3 q){
 if(any(greaterThan(abs(q-.5),vec3(.5))))return .86;
 return texture(shade,q);
}
float sunAt(vec3 p){
 vec3 q=lightSpace(p)*.5+.5;
 if(any(greaterThan(abs(q-.5),vec3(.498))))return highVisibility(p);
 return texture(shade,q);
}
vec3 sight(vec2 uv){
 vec2 p=((uv-jitter)*2.-1.)*scale;
 return normalize(front+right*p.x+up*p.y);
}
float noise2(vec2 uv){return texture(noiseTex,uv/256.).r;}
float scannerVisibility(vec3 p){
 vec3 d=p-projector;
 float z=dot(d,scanFront);
 if(z<.74)return 1.;
 vec2 st=vec2(d.x,dot(d,scanUp))/(scanWidth*z)+.5;
 if(any(greaterThan(abs(st-.5),vec2(.5))))return 1.;
 float depth=1.0003-.05/(z-.023);
 return texture(spotMap,vec3(st,depth));
}
float beam(vec3 p,vec3 nrm){
 vec3 d=p-lamp;
 float t=dot(d,aim);
 vec3 delta=d-aim*t;
 float q=length(delta)/max(.001,t+1.2);
 if(q>.132||t<0.||lightOn==0.)return 0.;
 float normal=sat(dot(-aim,nrm));
 float edge=1.-smoothstep(.039,.124,q);
 // Diffuse falloff, a faint secondary ring and contact shadows.
 float profile=edge*(.68+.21*cos(q*19.)+.11*smoothstep(.04,.087,q));
 return profile*exp(-t*.058)*(.035+.965*normal)*lightOn*scannerVisibility(p+nrm*.018);

}
// Build cloud banks on a curved layer above the district. No edges, clamped
// image coordinates or UV poles, even when looking straight up or behind.
vec3 skyColor(vec3 ray){
 float sunward=sat(dot(ray,sun));
 float mu=max(0.,ray.y);
 float h=1./(sqrt(mu*mu+.17)+mu);
 vec3 drift=vec3(-time*.0035,.0,time*.0016);
 vec3 q=vec3(ray.x,ray.y*.57,ray.z)*h*.374+drift+vec3(.39,.21,.067);
 float level=texture(cloud,q).r;
 float billow=texture(cloud,q*2.9+drift*.36).r;
 float fringe=texture(cloud,q*8.15+drift*.93).r;
 float wisps=texture(cloud,q*19.4+drift*2.62).r;
 float gap=.31*pow(sunward,22.);
 float height=.62*level+.26*billow+.09*fringe+.035*wisps-gap;
 float storm=smoothstep(.306,.632,height);
 float rim=smoothstep(.276,.52,height)*(1.-storm);
 vec3 horizon=mix(vec3(.36,.265,.194),vec3(.103,.187,.246),smoothstep(.0,.58,mu));
 vec3 base=mix(horizon,vec3(.082,.097,.123)*(.47+billow),storm);
 base+=vec3(.96,.462,.197)*(.26+.97*rim)*pow(sunward,5.6);
 base+=amber*(.59*pow(sunward,32.)+1.14*pow(sunward,135.)+4.4*pow(sunward,780.));
 // Resolve the small solar disc independently from the cloud silver lining.
 // Use the display pixel's angular width to keep it round at low resolution.
 float aa=max(.00065,screenTexel.y*scale.y);
 base+=vec3(38.,32.,21.)*(1.-smoothstep(.0078-aa,.0078+aa,length(ray-sun)));
 return base;
}
// The first 161 slices hold the street probes. The last 81 hold the
// district, including the high rooftops. The extra slice at each join
// allows the hardware to filter on both sides of the brick boundary.
const vec3 probeAtlas=vec3(128.,232.,242.);
vec3 probeCoord(vec3 p,bool city){
 vec3 size=vec3(64.,32.,city?160.:320.);
 vec3 local=city?(p+vec3(54.,1.,156.))/vec3(108.,112.,208.):
                 (p+vec3(18.,.35,94.))/vec3(36.,11.2,108.);
 vec3 q=clamp(local*size,vec3(.5),size-.5);
 if(q.z>=.5*size.z+.5)q+=vec3(64.,0.,-.5*size.z);
 if(city)q.z+=161.;
 return q/probeAtlas;
}
vec3 skyBounce(vec3 p){
 bool city=p.y>10.25||abs(p.x)>17.36||p.z< -93.67||p.z>13.65;
 vec3 light=texture(probes,probeCoord(p,city)).rgb;
 return light*light;
}
vec4 diffuseAt(vec3 p,vec3 n,bool city){
 vec3 q=probeCoord(p,city);
 vec4 value=texture(probes,q);
 vec4 mx=texture(probes,q+vec3(0.,32./232.,0.));
 vec4 my=texture(probes,q+vec3(0.,64./232.,0.));
 vec4 mz=texture(probes,q+vec3(0.,96./232.,0.));
 // Project the incident field against 4 max(N.L,0). Its first three
 // Legendre coefficients are 1, 2 and 5/4. The directional colour is
 // retained in the first moment. The quadratic term shares luminance.
 vec3 linear=(mx.rgb*2.-1.)*n.x+(my.rgb*2.-1.)*n.y+(mz.rgb*2.-1.)*n.z;
 vec3 mixed=texture(probes,q+vec3(0.,128./232.,0.)).rgb-.5;
 float m2=dot(n*n,vec3(mx.a,my.a,mz.a))+2.*dot(n.xxy*n.yzz,mixed);
 vec3 irradiance=value.rgb*value.rgb*clamp(vec3(1.+.625*(3.*m2-1.))+2.*linear,.04,3.98);
 return vec4(irradiance,value.a);
}
vec4 irradiance(vec3 p,vec3 geo,vec3 n){
 float edge=max(abs(p.x)-16.27,max(p.y-9.,abs(p.z+40.)-52.));
 float t=smoothstep(.0,1.42,edge);
 if(t>=1.)return diffuseAt(p+geo*1.04,n,true);
 vec4 a=diffuseAt(p+geo*vec3(.269,.195,.19),n,false);
 if(t<=0.)return a;
 return mix(a,diffuseAt(p+geo*1.04,n,true),t);
}
// The scanner repeats its orbit. Interpolate consecutive transfer volumes
// in radiance space, including the wrap from phase 95 to phase zero.
vec3 scannerTransfer(vec3 q,float stateIndex,vec3 n){
 float index=mod(stateIndex,96.);
 vec3 brick=vec3(mod(index,4.),mod(floor(index*.25),3.),floor(index/12.));
 vec3 at=(q+vec3(32.,12.,30.)*brick+vec3(0.,160.,0.))/probeAtlas;
 vec3 e=textureLod(probes,at,0.).rgb;
 vec3 m=textureLod(probes,at+vec3(0.,36./232.,0.),0.).rgb*2.-1.;
 return e*e*(2.*max(.035,1.+2.*dot(n,m)));
}
vec3 scannerBounce(vec3 pos,vec3 n){
 if(lightOn<.01||pos.y>11.75||abs(pos.x)>11.98||abs(pos.z+20.5)>15.)return vec3(0.);
 vec3 p=pos+.41*n;
 vec3 q=vec3((p.x+12.)*(32./24.),p.y+.25,p.z+35.5);
 float gate=1.-smoothstep(.77,1.,max(max(abs(p.x)/12.,p.y/11.75),abs(p.z+20.5)/15.));
 q=clamp(q,vec3(.5),vec3(31.5,11.5,29.5));
 float u=time*(.26*96./(2.*pi));
 vec3 a=scannerTransfer(q,floor(u),n);
 vec3 b=scannerTransfer(q,floor(u)+1.,n);
 return lightOn*gate*mix(a,b,fract(u));
}
vec3 workLamp(vec3 p){
 return p.x<0.?vec3(-12.9,2.38,-20.595):
   (p.z< -40.?vec3(13.18,2.38,-74.845):vec3(13.46,2.38,-13.315));
}

`;
const vertex=shadow=>base+`
layout(location=0) in vec3 pos;
layout(location=1) in vec3 normal;
layout(location=2) in vec4 color;
layout(location=3) in vec2 st;
layout(location=4) in float sidedAO;
out vec2 occlusion;
out vec3 p,N;
out vec4 col;
out vec2 uv;
flat out int id;
void main(){
 p=pos+offset;
 N=normal;
 occlusion=vec2(mod(sidedAO,16.),floor(sidedAO/16.))/15.;
 col=color;
 uv=st;
 id=int(color.a*255.+.5);
 if(id==21||id==22){
   // Minimal rotation from local down to the beam direction.
   vec3 anchor=offset+vec3(0.,-2.825,0.);
   vec3 k=vec3(-aim.z,0.,aim.x);
   float inv=1./max(.01,1.-aim.y);
   vec3 d=p-anchor;
   p+=cross(k,d)+cross(k,cross(k,d))*inv;
   N+=cross(k,N)+cross(k,cross(k,N))*inv;
 }
 if(id==29){
   p.z+=st.y*.117*sin(time*4.51+p.x*2.34);
   p.x+=st.y*(.072+.102*sin(time*3.41+p.z*2.13));
 }
 if(id==24){
   // Stragglers bank at different points and flap in short bursts.
   float i=round(st.x*16.);
   float phase=i*2.174;
   float t=mod(time+6.-(i<8.?i*.181:14.+(i-8.)*.26),31.);
   float targetZ=i<8.?-53.:-85.;
   float x=5.56*sin(t*.71+sin(phase)*.56)+1.16*sin(phase);
   float path=t-5.;
   float z=targetZ+path*7.+cos(phase)*1.24;
   float y=11.2+1.6*sin(phase*3.1)+.96*sin(.85*t+i)+3.62*pow(max(0.,abs(path)-1.51),1.64);
   // Climb past the airship high enough to miss its stabilisers.
   y+=i<8.?13.6*smoothstep(.15,1.49,path):0.;
   float flap=time*(15.+1.78*sin(i*4.))+phase;
   float beat=smoothstep(.04,.53,.52+.48*cos(time*2.8+phase));
   float angle=(.12+beat*.93*sin(flap-.79*st.y))-.21*smoothstep(.21,.41,st.y);
   p.y+=st.y*sin(angle);
   p.x=sign(p.x)*(min(.051,abs(p.x))+st.y*cos(angle));
   float roll=.44*sin(.68*t+phase*.06);
   p.xy=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*p.xy;
   float yaw=3.14159265+.54*cos(t*.71+sin(phase)*.56);
   p.xz=mat2(cos(yaw),-sin(yaw),sin(yaw),cos(yaw))*p.xz;
   p+=vec3(x,y+.046*sin(flap),z);
 }
 if(id==25){
   float speed=7.+st.x*11.;
   float cycle=fract(time/speed+st.x*14.+st.y*.33);
   float phase=st.y*281.+time*(2.+st.x*2.6);
   float a=sin(phase*1.96)*2.;
   p.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xy;
   p.xz=mat2(cos(phase),sin(phase),-sin(phase),cos(phase))*p.xz;
   p+=vec3(mix(-7.3,8.1,cycle)+1.37*sin(phase*.56),.23+cycle*(1.-cycle)*11.*st.x+.185*sin(phase),11.-104.*st.y+1.38*sin(phase*.34));
 }
 if(id==26||id==27){
   float wind=sin(time*1.73+p.z*1.4+sin(time*.61+p.x))+.33*sin(time*3.1+p.y*7.4+p.x*4.);
   p.xz+=st.y*st.y*vec2(.029,.013)*wind*(id==26?.56:1.);
 }
 if(id>=32&&id<44){
   float t=(id>=40?st.y:1.-st.y);
   float pull=t*t*(id>=40?.049:.072);
   float wave=sin(time*1.69+p.z*1.44+sin(time*.61+p.x))+.38*sin(time*3.1+p.y*7.4+p.x*4.);
   p.xz+=pull*vec2(wave,.52*wave);
 }
 vec3 v=p-eye;
 float z=dot(v,front);
 gl_Position=${shadow?'vec4(farShadow>.5?highLightSpace(p):lightSpace(p),1.)':'vec4(vec2(dot(v,right),dot(v,up))/scale+2.*jitter*z,z*1.0006-.1,z)'};
}`;
const inputs=`
in vec3 p,N;
in vec2 occlusion;
in vec4 col;
in vec2 uv;
flat in int id;
out vec4 result;
// Broken storefront panes retain short irregular slivers seated in the
// frame. Share the same cut profile in the shadow, mirror and color passes.
float brokenEdge(){
 float band=floor(p.z*1.52);
 float seed=fract(sin(band*13.47+floor(abs(p.x)*31.))*726.23);
 float cut=.11+.51*seed+.24*sin(p.z*17.2+band)+.17*abs(fract(p.z*12.01)-.5)
            +.12*abs(fract(p.z*43.1+p.y*7.7)-.5);
 float edge=cut-uv.y;
 if(edge<0.)discard;
 return 1.-smoothstep(.0,.038,edge);
}
vec4 leaf(){
 int i=id-32;
 vec2 cell=vec2(i%4,i/4);
 vec2 local=clamp(uv,.012,.988);
 vec2 tc=(cell+local)*.25;
 vec4 s=textureGrad(plants,tc,.25*dFdx(uv),.25*dFdy(uv));
 float minC=min(min(s.r,s.g),s.b);
 float alpha=s.a*smoothstep(.03,.46,1.-minC);
 float edge=smoothstep(.0,.033,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)));
 if(alpha*edge<.48)discard;
 vec3 pigment=clamp(s.rgb-(1.-alpha)*.71,0.,1.);
 return vec4(pigment*col.rgb,alpha);
}
`;
const reflectFS=base+inputs+`
void main(){
 if(id==14||id==28)discard;
 if(id==31)brokenEdge();
 if(id>=32&&id<48)leaf();
 result=vec4(0.);
}`;
// Reflected objects occupy a small, rough patch of pavement. One light sample
// and vertex colour suffice here. The sun and gimbal still occlude correctly.
const reflection=base+inputs+`
void main(){
 if(p.y<-.028||id==14)discard;
 if(id==31)brokenEdge();
 float d=distance(eye,p);
 vec3 pigment=col.rgb;
 if(id>=32&&id<48)pigment=leaf().rgb;
 if(id==1||id==19||id==22||id==28){
   result=vec4(pigment*3.,d);return;
 }
 vec3 n=normalize(N)*(dot(N,eye-p)>=0.?1.:-1.);
 float l=sunAt(p+.028*n);
 vec3 light=skyBounce(p+n*.196)*(.72+.46*n.y)+scannerBounce(p,n)+.8*sunshine*(l*sat(dot(n,sun)));
 light+=vec3(4.,8.,12.)*beam(p,n);
 result=vec4(pigment*pigment*light,d);
}`;
const surface=base+inputs+`
// Mirrored repeat within one atlas cell. Gradients are taken before wrapping.
vec3 layer(sampler2D tex,vec2 coord,vec2 cell){
 vec2 q=1.-abs(mod(coord,2.)-1.);
 return textureGrad(tex,cell*.5+.009+.482*q,dFdx(coord)*.482,dFdy(coord)*.482).rgb;
}
float shadowFactor(vec3 point,vec3 n,float bias){
 vec3 q=lightSpace(point+n*bias)*.5+.5;
 if(any(greaterThan(abs(q-.5),vec3(.498))))return highVisibility(point+n*.063);
 q.z-=.000033;
 if(budget>.5)return lit(q);
 vec2 texel=1./vec2(textureSize(shade,0));
 float d=distance(eye,point);
 float w=mix(.67,1.47,smoothstep(3.,39.,d));
 float factor=lit(q)*2.;
 for(int i=0;i<6;i++){
   float a=6.2831853*(float(i)+.14)/6.;
   factor+=lit(q+vec3(texel*w*vec2(cos(a),sin(a)),0.));
 }
 return factor*.125;
}
vec2 footprintRipple(vec3 point,vec3 foot){
 float age=time-foot.z;
 if(age<0.||age>1.47)return vec2(0.);
 vec2 d=point.xz-foot.xy;
 float radius=length(d);
 float front=radius-.87*age;
 float wave=sin(front*51.)*exp(-abs(front)*10.)*(1.-age*.68);
 return wave*d/max(radius,.015);
}
vec3 sunLamp(vec3 pos,vec3 n){
 float d=distance(pos,lamp);
 return vec3(8.15,13.7,18.)*beam(pos,n)*min(3.,18./max(d,.1));
}
void main(){
 vec3 view=normalize(eye-p);
 float dist=length(eye-p);
 bool facing=dot(N,view)>=0.;
 vec3 n=normalize(N)*(facing?1.:-1.);
 float cavity=facing?occlusion.x:occlusion.y;
 vec2 pavement=texture(contact,vec2(.5+p.x/20.,(12.-p.z)/102.4)).rg;
 bool road=id==2||id==14;
 bool shipMetal=id==5||id==21||id==23;
 bool metal=id==3||shipMetal||id==7;
 bool shaped=id==26||id==27;
 bool flora=id>=32&&id<48;
 bool glass=id==6||id==8||id==31;
 float chipped=id==31?brokenEdge():0.;
 bool cap=id==16||id==17;
 bool paper=id>=48;
 // A neutral diffuse receiver makes the probe field visible without
 // albedo, direct illumination, reflections or the participating media.
 if(indirectView>.5){
   if(flora)leaf();
   if(id==14||id==24||id==25)discard;
   vec4 env=irradiance(p,n,n);
   vec3 indirect=env.rgb*mix(.78,1.,env.a)+scannerBounce(p,n);
   result=vec4(indirect*mix(.34,1.,cavity)*.82,dist);
   return;
 }
 if(id==24||id==25){
   float highlight=id==25?.8+.54*abs(dot(n,sun)):.3;
   result=vec4(col.rgb*col.rgb*highlight,-dist);return;
 }
 vec4 botany=vec4(0.);
 if(flora)botany=leaf();
 vec3 local=p-offset;
 vec2 plane=abs(n.y)>.71?local.xz:vec2(abs(n.z)>.707?local.x:local.z,-local.y);
 vec3 geom=n;
 float broad=texture(cloud,local*.083).r;
 float weather=texture(cloud,local*vec3(.43,.17,.43)).r;
 float wet=0.,height=0.,rough=.78;
 vec3 albedo=col.rgb*col.rgb;
 float fresnel=.035;
 if(id==28){
   result=vec4(col.rgb*4.92,dist);return;
 }
 if(id==19||id==20){
   float flux=id==19?2.35+2.*sin(time*3.1):.034+signal*(3.52+.12*sin(time*13.+p.x));
   result=vec4(col.rgb*flux,dist);return;
 }
 if(id==22){
   result=vec4(col.rgb*(1.83+18.*pow(sat(dot(aim,view)),6.)),dist);return;
 }
 if(id==1){
   float power=6.;
   if(p.y>9.&&col.r>.94&&col.g<.4)power*=.09+1.36*pow(max(0.,cos(time*3.59)),21.);
   result=vec4(col.rgb*power,dist);return;
 }
 if(road){
   vec2 q=p.xz;
   vec2 offsetUV=q+.064*vec2(broad,weather);
   mat2 rot=mat2(.929,.37,-.37,.929);
   vec2 surfaceUV=rot*offsetUV/3.68+.361;
   vec2 tile=1.-abs(mod(surfaceUV,2.)-1.);
   vec2 dx=dFdx(surfaceUV),dy=dFdy(surfaceUV);
   vec3 tar=textureGrad(asphalt,tile,dx,dy).rgb;
   vec2 inc=1./vec2(textureSize(asphalt,0));
   float left=luminance(textureGrad(asphalt,tile-vec2(inc.x,0),dx,dy).rgb);
   float right=luminance(textureGrad(asphalt,tile+vec2(inc.x,0),dx,dy).rgb);
   float upper=luminance(textureGrad(asphalt,tile-vec2(0,inc.y),dx,dy).rgb);
   float lower=luminance(textureGrad(asphalt,tile+vec2(0,inc.y),dx,dy).rgb);
   vec2 gr=vec2(left-right,upper-lower)*sign(1.-mod(surfaceUV,2.))*rot;
   vec3 cracks=layer(earth,offsetUV/2.63+vec2(.38,.57),vec2(1));
   vec3 moss=layer(earth,q/1.88+.46,vec2(0));
   vec3 litter=layer(earth,q/2.06,vec2(1,0));
   vec3 rubble=layer(earth,q/2.54+.34,vec2(0,1));
   float edge=smoothstep(1.,6.5,abs(p.x));
   float speck=texture(cloud,vec3(q*1.62,2.1)).r;
   float bed=texture(cloud,vec3(q*.294,1.1)).r;
   float cover=.24*speck+.51*bed+.25*weather;
   float wear=smoothstep(.39,.73,cover)*.73;
   vec3 mixTar=mix(tar,cracks,wear);
   float verge=smoothstep(.47,.67,cover+.16*edge+.09*(luminance(tar)-.34));
   float plantsHere=smoothstep(.35,.598,.64*broad+.36*speck+.14*edge);
   float leafPile=smoothstep(.39,.58,.72*weather+.28*speck);
   vec3 organic=mix(rubble,mix(litter,moss,plantsHere),leafPile);
   vec3 surfaceColor=mix(mixTar,organic,verge);
   albedo=surfaceColor*surfaceColor*mix(.68,1.06,broad);
   // Sun-bleached lane paint, turnouts and a fading zebra crossing.
   float line=1.-smoothstep(.033,.048,abs(abs(q.x)-.111));
   line*=smoothstep(.43,.52,abs(fract(q.y*.19)-.5)+.39);
   float stripe=(1.-smoothstep(3.6,3.68,abs(q.x)))*(1.-smoothstep(1.13,1.16,min(abs(q.y+15.),abs(q.y+42.))));
   stripe*=smoothstep(.19,.216,abs(fract(q.x*1.18)-.5));
   float paint=smoothstep(.40,.605,weather*.42+speck*.22+luminance(tar)*.48)*(1.-verge);
   albedo=mix(albedo,mix(vec3(.49,.314,.087),vec3(.54,.485,.386),stripe),paint*max(line,stripe)*.75);
   // The reflective film extends uphill through depressions in the aggregate.
   // The water plane and bank share the same substrate, normal and blend.
   float terrain=(pavement.g-.5)/3.;
   float lip=terrain+.021*(speck-.5)+.013*(luminance(tar)-.39)+.019*(bed-.5);
   wet=1.-smoothstep(-.062,.019,lip);
   wet*=.98-.26*smoothstep(-.032,.0,lip)*verge;
   albedo*=1.-.52*wet;
   height=.002*luminance(organic)*verge*(1.-.65*wet);
   rough=mix(.84,.326,wet);
   n=normalize(mix(geom,vec3(0,1,0),.76+.225*wet)+vec3(gr.x,0.,gr.y)*.86*(1.-.72*wet));
 }else if(shaped){
   float mid=1.-smoothstep(.0,.034+fwidth(uv.x),abs(uv.x-.5));
   float vein=.051*sin(uv.y*59.+12.*abs(uv.x-.5));
   albedo*=(.55+.45*weather+.26*broad)*(.37+.64*uv.y+.31*mid+vein);
   rough=.61+.17*weather;
   height=.0006*mid;
 }else if(id==13){
   // Metric UVs follow the limb's transported frame. The pale fungal
   // growth and the fissures in the outer bark follow different directions.
   vec2 along=uv*16.;
   if(dot(along,along)<.00001)along=plane;
   vec2 q=along*vec2(2.81,.68);
   q.x+=.034*sin(along.y*6.92+along.x*16.)+.082*(weather-.5);
   vec3 fibre=layer(ruin,q,vec2(0,0));
   vec3 bark=layer(earth,q*.53+vec2(.31,.77),vec2(0,1));
   vec3 lichen=layer(detailMap,plane/.5,vec2(0,1));
   float seam=abs(fract(q.x*4.67+.88*luminance(bark)+.31*fibre.r)-.5);
   float crack=1.-smoothstep(.0,.076+fwidth(q.x)*5.,seam);
   float stain=smoothstep(.46,.656,.54*broad+.23*weather+.31*lichen.g+.11*n.y);
   float grain=.31+.76*luminance(fibre)+1.08*luminance(bark)-.46*crack;
   albedo=mix(albedo*grain*vec3(.85,.89,.86),lichen*lichen*.93,stain);
   height=.009*grain+.015*stain;
   rough=.808;
 }else if(id==30){
   vec3 moss=layer(detailMap,plane/.35,vec2(0,1));
   albedo=moss*moss*.79;
   height=.011*luminance(moss);
 }else if(flora){
   albedo=botany.rgb*botany.rgb;
   // Backlit leaf blades, dark stalks below, lighter seed heads above.
   float top=id>=40&&id<44?uv.y:1.-uv.y;
   albedo*=id<44?(.57+.59*top):.82;
   if(id==45)albedo*=.56;
   if(id==44){
     vec3 moss=layer(detailMap,plane/.29,vec2(0,1));
     albedo=mix(albedo,moss*moss*.67,.61);
   }
   height=luminance(botany.rgb)*.003;
   rough=.82;
 }else if(paper){
   int tile=(id-48)%4;
   vec2 texel=(vec2(tile%2,tile/2)+.012+.976*uv)*.5;
   vec3 ink=id>=52?texture(relayMap,texel).rgb:texture(prints,texel).rgb;
   albedo*=ink*ink;
   if(id==52&&uv.y>.193&&uv.y<.423&&uv.x>.062&&uv.x<.94){
     result=vec4(ink*ink*(1.12+signal*1.07),dist);return;
   }
   height=.003*luminance(ink);
   rough=.63;
 }else if(metal||glass){
   vec3 aged=layer(ruin,plane/1.57,vec2(0));
   vec3 rust=layer(atlas,plane/2.34+.42,vec2(0,1));
   float oxidation=smoothstep(.047,.14,aged.r-aged.b+.062*(weather-.38));
   float stain=mix(.67,1.49,luminance(aged))+.34*(weather-.42);
   if(glass){
     vec3 cracks=layer(detailMap,plane/.87+.31,vec2(0));
     float crack=smoothstep(.15,.55,luminance(cracks));
     float silt=smoothstep(.44,.67,weather+.23*(luminance(aged)-.43));
     if(id==6){
       // Smoked safety glass. Dirt sits on the laminate, and the exposed
       // fracture edges scatter much more light than the rest of the pane.
       float edge=smoothstep(.72,.99,crack);
       float grime=silt*(.26+.56*aged.g);
       rough=.168+.29*grime+.074*edge;
       fresnel=.041;
       albedo=mix(albedo*.44,vec3(.132,.093,.062),grime*.36);
       albedo+=vec3(.073,.092,.084)*edge;
       height=.00024*luminance(rust)+.00055*edge;
     }else{
       rough=.16+.21*weather;
       fresnel=.092;
       albedo*=.52+.44*luminance(rust);
       albedo=mix(albedo,vec3(.205,.168,.135),silt*.31)+crack*vec3(.24,.283,.27);
       height=.00071*luminance(rust)+.0012*crack;
     }
   }else if(id==7){
     vec3 metalPaint=mix(albedo*stain,aged*aged*.76,oxidation);
     vec3 lichen=layer(detailMap,plane/.77+.56,vec2(0,1));
     vec3 web=layer(detailMap,plane/.98+.72,vec2(1,0));
     float dampness=texture(cloud,vec3(local.xz*1.03,local.y*.37)).r;
     float vein=smoothstep(.26,.65,luminance(web))*smoothstep(.41,.57,dampness+.14*n.y);
     float damp=smoothstep(.53,.71,.36*weather+.17*broad+.32*dampness+.18*lichen.g+.11*max(0.,n.y)+.105*(1.-smoothstep(.0,.77,p.y))+.09*vein);
     albedo=mix(metalPaint,lichen*lichen*.87,damp);
     albedo=mix(albedo,web*web*vec3(1.,.68,.37),vein*.69);
     rough=.36+.41*max(damp,oxidation);
     height=.0028*luminance(aged)+.009*damp*luminance(lichen)+.0018*vein;
     fresnel=.053;
   }else{
     float dirt=shipMetal?.125:.67;
     albedo=mix(albedo*stain,albedo*rust*rust*4.,dirt);
     rough=shipMetal?.31:.44+.29*weather;
     height=(shipMetal?.0018:.006)*luminance(rust);
     fresnel=shipMetal?.074:.051;
   }
 }else if(cap){
   float band=sin(214.*p.y+weather*25.+13.*p.x+21.*p.z);
   vec3 shell=layer(detailMap,plane/.37+vec2(.12,.75),vec2(1));
   albedo*=.73+.34*broad+.085*band;
   if(id==17){
     albedo*=.33+1.79*luminance(shell);
   }
   rough=id==17?.49:.78;
   height=.00053*band+.0013*luminance(shell);
 }else if(id==9||id==15||id==18){
   albedo*=.66+.6*weather;
   rough=.82;
 }else if(id!=14){
   vec3 base=layer(atlas,plane/(id==4?1.06:4.7),id==4?vec2(1):vec2(1,0));
   vec3 grain=layer(ruin,plane/2.92,vec2(1,1));
   if(id==10)base=layer(ruin,plane/2.57,vec2(1,0));
   if(id==11)base=layer(ruin,plane/1.32,vec2(0,1));
   if(id==12)base=layer(earth,plane/.98,vec2(0,1));
   float moss=smoothstep(.39,.69,weather-.16*broad+.11*(1.-smoothstep(.0,3.8,p.y))+.27*(grain.g-grain.r));
   vec3 normTex=base/(id==10?.41:id==4?.55:.47);
   albedo*=mix(vec3(1.),normTex*normTex,id==4?.63:.87);
   albedo=mix(albedo,grain*grain*.75,moss*.77);
   albedo*=.71+.49*broad;
   height=luminance(mix(base,grain,moss))*(id==4?.004:.012);
 }
 // Relief from filtered albedo and surface derivatives. Specular variance is
 // included in roughness to limit single-pixel glints on rough distant faces.
 vec3 dx=dFdx(p),dy=dFdy(p),a=cross(dy,n),b=cross(n,dx);
 float det=dot(dx,a);
 vec3 grad=dFdx(height)*a+dFdy(height)*b;
 float falloff=1.-smoothstep(10.,48.,dist);
 vec3 perturb=grad*sign(det)/max(abs(det),.0000001);
 n=normalize(n-falloff*perturb);
 rough=min(.96,rough+min(.21,length(perturb)*.07)+.086*(1.-falloff));
 float nl=max(0.,dot(n,sun)),nv=sat(dot(n,view));
 float visibility=shadowFactor(p,geom,flora?.022:.019);
 vec4 field=irradiance(p,geom,n);
 float ao=mix(pavement.r,1.,smoothstep(.02,.38,p.y));
 // The directional estimate already contains broad sky visibility.
 // Two-sided visibility only attenuates contact within the probe spacing.
 vec3 ambient=field.rgb*mix(.78,1.,field.a)+scannerBounce(p,n);
 ambient*=mix(.45,1.,ao)*mix(.34,1.,cavity);
 if(p.z< -84.){
   vec3 bulb=vec3(clamp(p.x,-.94,1.368),2.212,-90.46)-p;
   ambient+=vec3(1.,.51,.192)*(.091+signal*1.24)*(.37+.63*sat(dot(n,normalize(bulb))))/(.39+dot(bulb,bulb));
   vec3 dial=vec3(-.4,1.34,-89.77)-p;
   ambient+=vec3(.11,.062,.025)/(.076+dot(dial,dial));
 }
 // Inverse square falloff from an actual lamp in each room. A cached
 // wide-angle depth map projects the slats, furniture and door frames.
 if(abs(p.x)>7.55&&p.y<3.96){
   vec3 bulb=workLamp(p);
   vec3 rel=p-bulb;
   float r2=dot(rel,rel);
   if(r2<35.){
     float d=sqrt(max(.002,r2));
     float lCos=sat(-rel.y/d);
     float vis=1.;
     if(distance(fixture,bulb)<.05&&rel.y<-.05){
       vec3 q=rel+n*.011;
       float z=max(.047,-q.y);
       vec2 st=.5+q.xz/(z*7.2);
       if(max(abs(st.x-.5),abs(st.y-.5))<.5){
        float depth=1.0003-.05/(z-.013);
        vec2 tap=vec2(.0013,0.);
        vis=.25*(texture(roomMap,vec3(st+tap.xy,depth))+texture(roomMap,vec3(st-tap.xy,depth))+
          texture(roomMap,vec3(st+tap.yx,depth))+texture(roomMap,vec3(st-tap.yx,depth)));
       }
     }
     float incidence=sat(dot(n,-rel/d));
     float glow=(.06+.94*smoothstep(-.19,.25,-rel.y))*(.32+.68*lCos);
     ambient+=vec3(5.4,2.57,.96)*(incidence*vis*glow+.041*cavity)*
       (1.-smoothstep(20.,35.,r2))/(.31+r2);
   }
 }
 vec3 direct=sunshine*visibility;
 vec3 halfVector=normalize(view+sun);
 float nh=sat(dot(n,halfVector)),vh=sat(dot(view,halfVector));
 float k=pow(rough+1.,2.)*.125;
 float a2=rough*rough*rough*rough;
 float distribution=a2/(pi*pow(nh*nh*(a2-1.)+1.,2.));
 float F=fresnel+(1.-fresnel)*pow(1.-vh,5.);
 float spec=distribution*F/(4.*mix(nv,1.,k)*mix(nl,1.,k));
 vec3 hdr=albedo*(ambient+direct*nl+sunLamp(p,n));
 if((flora||shaped)&&id!=45&&id!=44){
   float transmission=.093+.23*abs(dot(n,sun))+.28*pow(sat(dot(-view,sun)),4.);
   hdr=albedo*(ambient*1.42+direct*(.46*nl+transmission)+sunLamp(p,n));
 }else{
   hdr+=direct*nl*min(1.24,spec);
 }
 if(glass||shipMetal||id==7){
    vec3 ray=reflect(-view,n);
    float amount=id==6?.235:glass?.73:id==7?.08*(1.-rough):.35;
    float streetGap=smoothstep(.0,.28,ray.y-.69*abs(ray.x)+.11*broad);
    vec3 reflection=mix(ambient*.41,min(skyColor(ray),vec3(2.4)),streetGap);
    hdr+=reflection*amount*(.15+.85*pow(1.-nv,3.));
    if(glass&&id!=6)hdr+=vec3(.043,.061,.079)*smoothstep(.03,.24,ray.y)*(.63+.37*weather);
    if(id==31){
      float dirt=texture(cloud,p*1.83).r;
      float cracks=layer(detailMap,plane/.65,vec2(0)).r;
      hdr=hdr*(.12+.32*dirt)+vec3(.24,.284,.255)*(chipped+.48*cracks);
    }
 }
 if(road&&wet>.064){
   vec2 pos=gl_FragCoord.xy*screenTexel;
   vec3 waveP=vec3(p.x*.22,p.z*.95,time*.054);
   vec2 ripple=vec2(texture(cloud,waveP).r,texture(cloud,waveP.yxz+.27).r)-.5;
   ripple+=.38*vec2(sin(53.*p.z+.95*time),cos(19.*p.z+time))*.23;
   if(dist<4.96){
     ripple+=1.17*(footprintRipple(p,stampA)+footprintRipple(p,stampB)
                +footprintRipple(p,stampC)+footprintRipple(p,stampD));
   }
   vec2 waterUV=pos+ripple*vec2(.005,.012)+n.xz*.019*(1.-wet);
   vec4 mirror=texture(mirrorMap,waterUV);
   vec3 reflectedRay=reflect(-view,vec3(0,1,0));
   vec3 reflectedSky=skyColor(reflectedRay+vec3(ripple.x*.016,ripple.y*.02,0.));
   vec3 reflection=mirror.a<.01?reflectedSky:mix(mirror.rgb,vec3(.24,.178,.124),1.-exp(-mirror.a*.032));
   float amount=.066+.83*pow(1.-abs(view.y),4.);
   float film=smoothstep(.24,.982,wet);
   vec3 submerged=albedo*(ambient+.32*direct*nl)*.64;
   float sparkle=pow(sat(dot(reflectedRay,sun)+ripple.y*.00089),386.);
   vec3 pool=mix(submerged,reflection,amount);
   pool+=direct*(.36*amount*sparkle+.0024)+sunLamp(p,n)*.057;
   hdr=mix(hdr,pool,film);
 }
 result=vec4(min(hdr,vec3(32.)),dist);
}`;

const screenVertex=base+`out vec2 uv;void main(){
 uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
 gl_Position=vec4(uv*2.-1.,0.,1.);
}`;
// Geometry alone receives temporal accumulation. A reversible highlight
// compression keeps the history filter well behaved around bright glass.
const post=base+`in vec2 uv;out vec4 result;
void main(){
 vec3 ray=sight(uv);
 vec4 s=texelFetch(scene,ivec2(gl_FragCoord.xy),0);
 float dist=s.a==0.?149.:abs(s.a);
 vec3 radiance=s.rgb;
 if(indirectView>.5){
   if(s.a==0.)radiance=vec3(.052,.073,.088);
   result=vec4(sqrt(radiance/(radiance+.71)),dist);
   return;
 }
 if(s.a==0.)radiance=skyColor(ray);
 float ao=0.;
 vec3 bloom=vec3(0.);
 vec2 px=1./vec2(textureSize(scene,0));
 for(int i=0;i<8;i++){
   float f=float(i)+.51;
   vec2 axis=vec2(cos(f*2.4),sin(f*2.4));
   vec4 v=texture(scene,uv+axis*px*(f*f*.26+1.));
   bloom+=min(max(v.rgb-.97,0.),vec3(5.));
   vec2 contactPoint=uv+axis*(f*.012/max(dist,.91))/scale;
   float dz=dist-abs(texture(scene,contactPoint).a);
   ao+=sign(dz)*smoothstep(.009,.066,abs(dz))*(1.-smoothstep(.17,.61,abs(dz)));
 }
 radiance*=1.-clamp(ao*.083,0.,.61);
 radiance+=bloom*.007;
 result=vec4(sqrt(radiance/(radiance+.71)),s.a<0.?-dist:dist);
}`;

// Camera jitter is removed before reprojection. The foreground wins at
// silhouettes so thin geometry keeps a stable history when walking past it.
const temporal=base+`
uniform sampler2D previousMap;
uniform vec3 oldEye,oldFront,oldRight,oldUp;
uniform vec2 oldScale;
uniform float valid;
in vec2 uv;
out vec4 result;
vec3 ycocg(vec3 c){
 return vec3(.25*c.r+.5*c.g+.25*c.b,.5*c.r-.5*c.b,.5*c.g-.25*(c.r+c.b));
}
vec3 rgb(vec3 c){return vec3(c.x+c.y-c.z,c.x+c.z,c.x-c.y-c.z);}
// Five bilinear samples approximate a Catmull-Rom history reconstruction.
vec4 reconstruct(vec2 at,vec2 res){
 vec2 center=at*res;
 vec2 basePixel=floor(center-.5)+.5;
 vec2 v=center-basePixel;
 vec2 w0=v*(-.5+v*(1.-.5*v));
 vec2 w1=1.+v*v*(-2.5+1.5*v);
 vec2 w2=v*(.5+v*(2.-1.5*v));
 vec2 w3=v*v*(-.5+.5*v);
 vec2 middle=w1+w2;
 vec2 mid=(basePixel+w2/middle)/res;
 vec2 before=(basePixel-1.)/res,after=(basePixel+2.)/res;
 vec4 old=texture(previousMap,mid);
 vec3 sharp=old.rgb*middle.x*middle.y;
 sharp+=texture(previousMap,vec2(before.x,mid.y)).rgb*w0.x*middle.y;
 sharp+=texture(previousMap,vec2(after.x,mid.y)).rgb*w3.x*middle.y;
 sharp+=texture(previousMap,vec2(mid.x,before.y)).rgb*middle.x*w0.y;
 sharp+=texture(previousMap,vec2(mid.x,after.y)).rgb*middle.x*w3.y;
 old.rgb=sharp/(middle.x+middle.y-middle.x*middle.y);
 return old;
}
void main(){
 vec4 now=texelFetch(scene,ivec2(gl_FragCoord.xy),0);
 if(now.a<0.){result=vec4(now.rgb,-now.a);return;}
 vec2 res=vec2(textureSize(scene,0)),pixel=1./res;
 vec3 lo=vec3(2.),hi=vec3(-2.),sum=vec3(0.),sq=vec3(0.);
 float nearD=now.a,farD=now.a,depthSum=0.;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
  vec4 v=texture(scene,uv+vec2(i,j)*pixel);
  vec3 c=ycocg(v.rgb);
  sum+=c;sq+=c*c;
  lo=min(lo,c);hi=max(hi,c);
  nearD=min(nearD,abs(v.a));farD=max(farD,abs(v.a));
  depthSum+=sqrt(abs(v.a));
 }
 vec3 delta=sight(uv+jitter)*nearD+eye-oldEye;
 float z=dot(delta,oldFront);
 vec2 hist=.5+.5*vec2(dot(delta,oldRight),dot(delta,oldUp))/(max(.001,z)*oldScale);
 vec3 aligned=texture(scene,uv+jitter).rgb;
 if(valid<.5||z<=0.||any(greaterThan(abs(hist-.5),vec2(.5)))){
   result=vec4(aligned,now.a);return;
 }
 vec4 old=reconstruct(hist,res);
 vec3 m=sum/9.,sd=sqrt(abs(sq/9.-m*m));
 float speed=length((hist-uv)*res);
 float still=1.-smoothstep(.2,5.5,speed);
 float steady=1.-smoothstep(.0,.48,speed);
 float crossed=smoothstep(.018,.19,(farD-nearD)/max(.1,nearD));
 // Clamp luminance and chroma separately so a moving bright edge doesn't
 // leave a colored trail on the surface it just uncovered.
 float width=mix(1.48,2.4,still);
 vec3 radius=sd*width+vec3(.014,.007,.007)+steady*vec3(.024,.012,.012);
 lo=max(lo-.022-.034*steady,m-radius);
 hi=min(hi+.022+.034*steady,m+radius);
 vec3 sampleOld=ycocg(old.rgb);
 vec3 clipped=clamp(sampleOld,lo,hi);
 float error=abs(old.a-length(delta))/max(.1,nearD);
 float mismatch=smoothstep(.028,.28,error);
 float confidence=1.-mismatch*(1.-.91*crossed)*(1.-.98*steady);
 float blend=mix(.76,.891,still)+.031*steady;
 float lost=smoothstep(.03,.24,abs(sampleOld.x-clipped.x));
 float reactive=smoothstep(.066,.32,abs(clipped.x-m.x)-.56*sd.x);
 blend*=mix(.24,1.,confidence)*(1.-.46*lost-.32*reactive);
 // Use the full subpixel sample at rest. At speed, reconstruct a portion
 // at the display pixel centre to damp flashes from very small highlights.
 vec3 fresh=mix(now.rgb,aligned,.06+.33*(1.-still)+.21*(1.-confidence));
 // At silhouettes filter the path length as well as color. Keep the
 // previous length only while it stays inside the local depth interval.
 float path=mix(sqrt(now.a),depthSum/9.,.39*crossed);
 float continuity=.64*crossed*(1.-lost)*(.64+.36*still);
 path=mix(path,sqrt(clamp(old.a,nearD,farD)),continuity);
 result=vec4(mix(fresh,rgb(clipped),blend),path*path);
}`;

// Lens distortion comes last. All taps use filtered history, which prevents
// the old one-pixel discontinuities around the edge of the wide lens.
const lens=base+`in vec2 uv;
uniform sampler2D mist;
uniform float exposure,clearAir;
vec3 film(vec3 x){return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}
// Joint bilateral upsample. Match the four low-resolution fog samples to
// the high-resolution depth to avoid light leaking around the train and wires.
vec4 gatherMist(vec2 st,float depth){
 vec2 size=vec2(textureSize(mist,0));
 vec2 center=st*size-.5;
 vec2 f=fract(center),origin=floor(center)+.5;
 float sum=0.;
 vec4 accum=vec4(0.);
 for(int i=0;i<2;i++)for(int j=0;j<2;j++){
   vec2 tap=(origin+vec2(i,j))/size;
   float t=texture(scene,tap).a;
   float err=abs(depth-t)/max(.2,depth*.109);
   float weight=(i==0?1.-f.x:f.x)*(j==0?1.-f.y:f.y)/(1.+err*err);
   accum+=weight*texture(mist,tap);
   sum+=weight;
 }
 if(sum<.001)return mix(vec4(0,0,0,1),texture(mist,st),smoothstep(.0,19.,depth));
 return accum/sum;
}

out vec4 result;
void main(){
 vec2 a=uv*2.-1.;
 float r=dot(a,a);
 vec2 st=.5+.5*a*(.915+.041*r);
 vec2 px=1./vec2(textureSize(scene,0));
 vec3 center=texture(scene,st).rgb;
 vec3 l=texture(scene,st-vec2(px.x,0)).rgb,rgt=texture(scene,st+vec2(px.x,0)).rgb;
 vec3 top=texture(scene,st+vec2(0,px.y)).rgb,b=texture(scene,st-vec2(0,px.y)).rgb;
 vec2 dir=vec2(luminance(top-b),luminance(l-rgt));
 float edge=smoothstep(.064,.30,length(dir));
 vec2 stepUV=px*dir/max(length(dir),.001)*.66;
 vec3 along=(texture(scene,st+stepUV).rgb+texture(scene,st-stepUV).rgb)*.5;
 vec3 color=mix(center,along,.27*edge);
 color+=clamp(center-.25*(l+rgt+top+b),-.042,.042)*(.52-.26*edge);
 vec2 shift=a*r*.22*px;
 color.r+=.57*(texture(scene,st+shift).r-center.r);
 color.b+=.57*(texture(scene,st-shift).b-center.b);
 // Decode HDR, compose scattering, then tone-map once for display.
 vec4 layers=clearAir>.5?vec4(0.,0.,0.,1.):gatherMist(st,texture(scene,st).a);
 vec3 energy=clamp(color*color,vec3(0.),vec3(.982));
 vec3 radiance=.71*energy/(1.-energy)*layers.a+layers.rgb;
 color=pow(film(max(radiance,vec3(0.))*exposure),vec3(.46));
 color=mix(vec3(luminance(color)),color,.966);
 float grain=texture(noiseTex,(gl_FragCoord.xy+floor(time*18.)*vec2(13.,7.))/256.).r;
 color*=1.-.149*r;
 result=vec4(color+(grain-.5)*.007,1.);
}`;

// Draw dust motes after the lens and history resolve. These are world-space
// points, tested against scene depth and lit by the sun or the searchlight.
const moteVertex=base+`
out vec3 intensity;
float seed(uint i){
 i^=i>>16u;i*=0x7feb352du;i^=i>>15u;i*=0x846ca68bu;i^=i>>16u;
 return float(i>>8u)/16777216.;
}
void main(){
 uint i=uint(gl_VertexID)*4u;
 vec3 random=vec3(seed(i+1u),seed(i+2u),seed(i+3u));
 float size=seed(i+4u);
 float phase=time*(.73+size)+random.x*41.;
 vec3 drift=vec3(time*(.17+.36*size)+.172*sin(phase),.117*cos(phase)-time*.043,.21*cos(phase*.66));
 vec3 dims=vec3(13.,6.4,13.);
 vec3 v=(fract(random+(drift-eye)/dims)-.5)*dims;
 vec3 p=eye+v;
 float z=dot(v,front);
 gl_Position=vec4(-2.,-2.,0.,1.);
 gl_PointSize=1.;
 intensity=vec3(0.);
 if(z<.12||p.y<.021||z>6.36||obstacle(p)<.027)return;
 vec2 raw=vec2(dot(v,right),dot(v,up))/(scale*z);
 if(max(abs(raw.x),abs(raw.y))>1.02)return;
 vec2 lens=raw/(.915+.041*dot(raw,raw));
 lens=raw/(.915+.041*dot(lens,lens));
 float dist=length(v);
 float visible=smoothstep(.03,.24,textureLod(scene,.5+.5*raw,0.).a-dist);
 float alpha=(1.-smoothstep(.32,.5,max(max(abs(v.x)/13.,abs(v.z)/13.),abs(v.y)/6.4)))*visible;
 float light=sunAt(p);
 float against=pow(max(0.,dot(v/dist,sun)),6.);
 float diameter=(.00046+.0027*pow(size,5.))/(screenTexel.y*z);
 vec3 lightColor=vec3(.86,.64,.39)*(.104+light*(.42+.45*against));
 lightColor+=vec3(.31,.6,.81)*beam(p,-aim);
 intensity=lightColor*(.62+.31*sin(phase*1.72))*alpha*min(1.,diameter);
 gl_PointSize=clamp(1.35+diameter,1.42,8.);
 gl_Position=vec4(lens,0.,1.);
}`;
const moteFragment=base+`
in vec3 intensity;
out vec4 result;
void main(){
 vec2 d=gl_PointCoord*2.-1.;
 result=vec4(intensity*exp(-dot(d,d)*3.94),0.);
}`;
