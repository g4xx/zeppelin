// Bake a volume of indirect irradiance. Each probe samples an equal-area
// spherical Fibonacci set, three diffuse bounces and explicit sun visibility.
// Store RGB zeroth and first moments and a luminance second moment for
// clamped-cosine reconstruction. Use a fine volume at walking height and
// a second wide volume for the upper city.
// Two-sided short-range vertex occlusion provides finer contact shadows.
// This utility only runs during asset generation.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <vector>
#include <chrono>
using namespace std;
struct Vec {
    float x=0,y=0,z=0;
    float operator[](int a)const{return a==0?x:a==1?y:z;}
    Vec operator+(Vec b)const{return {x+b.x,y+b.y,z+b.z};}
    Vec operator-(Vec b)const{return {x-b.x,y-b.y,z-b.z};}
    Vec operator*(float a)const{return {x*a,y*a,z*a};}
    Vec operator*(Vec b)const{return {x*b.x,y*b.y,z*b.z};}
    float dot(Vec b)const{return x*b.x+y*b.y+z*b.z;}
    Vec cross(Vec b)const{return {y*b.z-z*b.y,z*b.x-x*b.z,x*b.y-y*b.x};}
    Vec normal()const{return *this*(1.f/sqrtf(max(1.e-25f,dot(*this))));}
};
const Vec sun=Vec{.039f,.145f,-1}.normal();
const Vec inverseSun={1/sun.x,1/sun.y,1/sun.z};
struct Face { Vec p,u,v,n,k,c; };
struct Bounds {
    Vec lo={1e7f,1e7f,1e7f},hi={-1e7f,-1e7f,-1e7f};
    void add(Vec p){
        lo={min(lo.x,p.x),min(lo.y,p.y),min(lo.z,p.z)};
        hi={max(hi.x,p.x),max(hi.y,p.y),max(hi.z,p.z)};
    }
    bool hit(Vec o,Vec inv,float len)const{
        Vec a=(lo-o)*inv,b=(hi-o)*inv;
        float start=max(0.f,max(min(a.x,b.x),max(min(a.y,b.y),min(a.z,b.z))));
        float end=min(len,min(max(a.x,b.x),min(max(a.y,b.y),max(a.z,b.z))));
        return start<=end;
    }
};
struct Node {
    Bounds b;int start=0,count=0,axis=0,l=0,r=0;
};
vector<Face> faces;
vector<Node> nodes;
// A binned surface-area split keeps the long faces of walls and floors
// from sharing large tree nodes with thousands of small pieces of debris.
int build(int i,int j,int level=0){
    int id=int(nodes.size());
    nodes.emplace_back();
    Bounds total,mid;
    auto include=[](Bounds &dst,const Face &f){
        dst.add(f.p);dst.add(f.p+f.u);dst.add(f.p+f.v);
    };
    for(int k=i;k<j;k++){include(total,faces[k]);mid.add(faces[k].c);}
    nodes[id].b=total;
    if(j-i<=5||level>=42){nodes[id].start=i;nodes[id].count=j-i;return id;}
    Vec span=mid.hi-mid.lo;
    int a=span.x>span.y?0:1;a=span[a]>span.z?a:2;
    constexpr int bins=12;
    int cut=-1;
    float best=1.e30f;
    auto bucket=[&](const Face &f,int axis){
        return clamp(int((f.c[axis]-mid.lo[axis])*(bins/span[axis])),0,bins-1);
    };
    auto weight=[](const Bounds &b,int count){
        const Vec s=b.hi-b.lo;
        return count*(s.x*s.y+s.y*s.z+s.z*s.x);
    };
    for(int axis=0;axis<3;axis++){
        if(span[axis]<.001f)continue;
        int counts[bins]={};
        Bounds tile[bins],left,right;
        for(int k=i;k<j;k++){
            const int which=bucket(faces[k],axis);
            include(tile[which],faces[k]);counts[which]++;
        }
        float prefix[bins];int n=0;
        for(int k=0;k<bins;k++){
            if(counts[k]){left.add(tile[k].lo);left.add(tile[k].hi);}
            n+=counts[k];prefix[k]=weight(left,n);
        }
        n=0;
        for(int k=bins-1;k>=1;k--){
            if(counts[k]){right.add(tile[k].lo);right.add(tile[k].hi);}
            n+=counts[k];
            const float cost=weight(right,n)+prefix[k-1];
            if(n&&n<j-i&&cost<best){best=cost;a=axis;cut=k;}
        }
    }
    int m=(i+j)/2;
    if(cut>0)m=int(partition(faces.begin()+i,faces.begin()+j,
        [&](const Face &f){return bucket(f,a)<cut;})-faces.begin());
    nodes[id].axis=a;
    int l=build(i,m,level+1),r=build(m,j,level+1);
    nodes[id].l=l;nodes[id].r=r;
    return id;
}
template<bool shadow> int trace(Vec o,Vec d,Vec inv,float &distance){
    int stack[48]={},top=1,best=-1;
    while(top){
        const Node &node=nodes[stack[--top]];
        if(!node.b.hit(o,inv,distance))continue;
        if(!node.count){
            bool forward=d[node.axis]>0;
            stack[top++]=forward?node.r:node.l;
            stack[top++]=forward?node.l:node.r;
        }else for(int i=node.start;i<node.start+node.count;i++){
            const Face &f=faces[i];
            Vec p=d.cross(f.v),q=o-f.p;
            float det=f.u.dot(p);
            if(fabs(det)<1.e-10f)continue;
            float u=q.dot(p)/det;
            if(u<0||u>1)continue;
            Vec v=q.cross(f.u);
            float b=d.dot(v)/det;
            if(b<0||b+u>1)continue;
            float t=f.v.dot(v)/det;
            if(t>.003f && t<distance){
                if(shadow)return i;
                distance=t;best=i;
            }
        }
    }
    return best;
}
struct Vertex { Vec p,n,k;float id,u,v; };
void load(const char *file,Vec move){
    FILE *f=fopen(file,"rb");if(!f){perror(file);exit(1);}
    Vertex v[3];
    while(fread(v,sizeof(v),1,f)){
        int id=v->id;
        // Cards have transparent margins. They receive GI, but do not occlude it.
        if((id>=32&&id<48)||id==31||id==14||id==1||id==19||id==20||id==22||id==28)continue;
        Vec u=v[1].p-v->p,w=v[2].p-v->p,k=v->k*v->k;
        if(id==2)k={.101f,.092f,.075f};
        if(id==0||id==10)k=k*.77f;
        if(id==3||id==5||id==8)k=k*.56f;
        if(id==6)k=k*.32f;
        k={min(k.x,.84f),min(k.y,.84f),min(k.z,.84f)};
        if(id==7||id>=48)k=k*.58f;
        faces.push_back({v->p+move,u,w,v->n,k,v->p+move+(u+w)*(1.f/3)});
    }
    fclose(f);
}
void save(const char *file,const vector<uint8_t>& bytes){
    auto f=fopen(file,"wb");
    if(!f||fwrite(bytes.data(),1,bytes.size(),f)!=bytes.size()){perror(file);exit(1);}
    fclose(f);
}
float luma(Vec c){return .25f*c.x+.65f*c.y+.1f*c.z;}
Vec sky(Vec d){
    // Circumsolar sky excludes the direct solar disc (sampled separately).
    if(d.y<-.01f)return Vec{.069f,.061f,.054f};
    const float h=max(0.f,d.y),cs=max(0.f,d.dot(sun));
    return Vec{.416f,.573f,.737f}*(.52f+.76f*h)
        +Vec{1.f,.597f,.31f}*(.127f*(1-h)+1.16f*powf(cs,14));
}
Vec sunshine(Vec p,Vec n){
    float mu=n.dot(sun),distance=236;
    if(mu<=0||trace<true>(p,sun,inverseSun,distance)>=0)return {};
    return Vec{8.7f,5.08f,2.52f}*mu;
}
// First and second hits inside the public rooms can also see a pendant.
Vec pendant(Vec p,Vec n){
    if(fabsf(p.x)<8||fabsf(p.x)>19||p.y>4.3f)return {};
    Vec light=p.x<0 ? Vec{-12.9f,2.38f,-20.595f} :
        (p.z< -40 ? Vec{13.18f,2.38f,-74.845f}:Vec{13.46f,2.38f,-13.315f});
    Vec delta=light-p;
    float d2=delta.dot(delta);
    if(d2>34.f||delta.y<0)return {};
    float distance=sqrtf(d2);
    Vec d=delta.normal();
    if(n.dot(d)<=0||trace<true>(p,d,{1/d.x,1/d.y,1/d.z},distance)>=0)return {};
    return Vec{5.4f,2.57f,.96f}*(n.dot(d)*(.28f+.72f*d.y)/(.31f+d2));
}
// A filtered shadow field for long volumetric segments. Stratified origins
// cover one probe cell. The near-field fog still sees the full sun map.
float sunlightFraction(Vec p,Vec extent){
    float visible=0;
    for(int j=0;j<16;j++){
        Vec offset={float(j)-7.5f,float((j*5)%16)-7.5f,float((j*9)%16)-7.5f};
        float length=236;
        if(trace<true>(p+offset*extent*(1.f/16),sun,inverseSun,length)<0)visible++;
    }
    return visible*(1.f/16);
}
Vec incident(Vec p,Vec dir,Vec seed,Vec secondary,float &visible){
    Vec total{},throughput{1,1,1};
    for(int bounce=0;bounce<3;bounce++){
        float t=232;
        int idx=trace<false>(p,dir,{1/dir.x,1/dir.y,1/dir.z},t);
        if(bounce==0)visible+=min(1.f,t/.92f);
        if(idx<0)return total+throughput*sky(dir);
        auto &f=faces[idx];
        Vec n=f.n*(f.n.dot(dir)<0?1:-1);
        p=p+dir*t+n*.006f;
        // Extinction on a segment replaces a fraction of bounced light by
        // diffuse skylight scattered in air. The direct camera ray is only
        // integrated by the runtime, so it is never counted here.
        float trans=expf(-.025f*t);
        total=total+throughput*(Vec{.123f,.134f,.154f}
            +Vec{.39f,.227f,.117f}*powf(max(0.f,sun.dot(dir)),5.f))*(1-trans);
        throughput=throughput*f.k*trans;
        total=total+throughput*(sunshine(p,n)+pendant(p,n));
        if(bounce==2||luma(throughput)<.0045f)break;
        dir=(n+(bounce?secondary:seed)).normal();
    }
    return total;
}
// Visibility on the two sides of each face is stored in a pair of nibbles.
// Both are interpolated separately before the shader chooses the visible side.
void vertexAO(int rays){
    FILE *f=fopen("tools/town.tmp","rb");if(!f){perror("tools/town.tmp");exit(1);}
    fseek(f,0,SEEK_END);
    int count=ftell(f)/sizeof(Vertex);
    rewind(f);
    vector<Vertex> v(count);
    if(fread(v.data(),sizeof(Vertex),count,f)!=size_t(count)){perror("town");exit(1);}
    fclose(f);
    vector<uint8_t> ao(count,255);
    auto start=chrono::steady_clock::now();
    #pragma omp parallel for schedule(dynamic,2048)
    for(int i=0;i<count;i++){
        Vec p=v[i].p,n=v[i].n;
        if(p.y<-.105f||p.y>65||p.z< -125||p.z>25||abs(p.x)>25||v[i].id==14||v[i].id==1)continue;
        // Reuse vertices shared by neighboring triangles of planar quads.
        if(i%6>=3) {
            int k=i-i%6;
            // Each worker owns a complete run of six vertices, except at
            // block boundaries. Never consult another worker's result.
            if(i/2048==k/2048){
                int j=k;
                for(;j<k+3;j++){
                    Vec q=v[j].p-p;
                    if(q.dot(q)<1e-12f&&v[j].n.dot(n)>.99999f)break;
                }
                if(j<k+3){ao[i]=ao[j];continue;}
            }
        }
        int samples=p.y>20?max(6,rays/3):p.y>8?max(8,rays/2):rays;
        Vec u=n.cross(abs(n.y)>.9f?Vec{1,0,0}:Vec{0,1,0}).normal(),w=n.cross(u);
        float vis[2]={},radius=p.y>5?1.46f:.76f;
        for(int j=0;j<samples;j++){
            float r=sqrtf((j+.5f)/samples),h=sqrtf(1-r*r),theta=j*2.39996323f;
            Vec lateral=u*(r*cosf(theta))+w*(r*sinf(theta));
            for(int k=0;k<2;k++){
                Vec normal=k?n*(-1):n;
                Vec d=lateral+normal*h;
                float distance=radius;
                trace<false>(p+normal*.005f,d,{1/d.x,1/d.y,1/d.z},distance);
                vis[k]+=min(1.f,sqrtf(distance/radius));
            }
        }
        auto compress=[&](float a){return int(roundf(15*powf(a/samples,1.45f)));};
        ao[i]=compress(vis[0])+16*compress(vis[1]);
    }
    save(".work/occlusion.bin",ao);
    printf("occlusion at %d vertices, %.1f s\n",count,chrono::duration<double>(chrono::steady_clock::now()-start).count());
    fflush(stdout);
}
// The gimbal repeats a known orbit. Cache diffuse transport for its path,
// sharing each visibility ray across every phase that can see the hit.
// A 32 x 12 x 30 region encloses the swept beam and nearby street walls.
void scannerBounce(int samples){
    constexpr int phases=96,nx=32,ny=12,nz=30;
    constexpr Vec swivel={-1.85f,11.575f,-30.f};
    constexpr Vec lamp={8.15f,13.7f,18.f};
    constexpr float tau=6.28318530718f;
    vector<uint8_t> volume(phases*nx*ny*nz*8);
    Vec axis[phases];
    for(int i=0;i<phases;i++){
        float t=tau*i/phases;
        Vec target={4.4f*tanhf(2.5f*sinf(t)),.45f,-18.f+5.f*sinf(2*t)};
        axis[i]=(target-swivel).normal();
    }
    vector<Vec> directions;
    for(int j=0;j<samples;j++){
        float y=(j+.5f)*2/samples-1,h=sqrtf(1-y*y),a=j*2.39996323f;
        directions.push_back({cosf(a)*h,y,sinf(a)*h});
    }
    auto start=chrono::steady_clock::now();
    #pragma omp parallel for schedule(dynamic,4)
    for(int probe=0;probe<nx*ny*nz;probe++){
        const int x=probe%nx,y=probe/nx%ny,z=probe/(nx*ny);
        Vec center={(x+.5f)*24/nx-12,y+.25f,z+.5f-35.5f};
        Vec energy[phases]={},moment[phases]={};
        uint32_t rng=uint32_t(probe)*27644437u;
        float angle=rng*1.46292e-9f;
        float sn=sinf(angle),cs=cosf(angle);
        for(Vec a:directions){
            Vec initial={cs*a.x+sn*a.z,a.y,cs*a.z-sn*a.x};
            Vec p=center,d=initial,k={1,1,1};
            for(int bounce=0;bounce<2;bounce++){
                float distance=28;
                const int idx=trace<false>(p,d,{1/d.x,1/d.y,1/d.z},distance);
                if(idx<0)break;
                const auto &face=faces[idx];
                const Vec n=face.n*(face.n.dot(d)<0?1:-1);
                p=p+d*distance+n*.009f;
                k=k*face.k*expf(-.025f*distance);
                const Vec delta=p-swivel;
                const float squared=delta.dot(delta);
                if(delta.y<0&&delta.z>-.3f&&squared<756.f&&fabsf(p.x)<9.5f){
                    const Vec toSource=delta.normal()*(-1);
                    float limit=sqrtf(squared)-.83f;
                    if(n.dot(toSource)>-.12f&&trace<true>(p,toSource,{1/toSource.x,1/toSource.y,1/toSource.z},limit)<0){
                        for(int i=0;i<phases;i++){
                            const float proj=delta.dot(axis[i]);
                            const float along=proj-.433f;
                            const float perp=max(0.f,squared-proj*proj);
                            if(along<0||perp>.015376f*(along+1.2f)*(along+1.2f))continue;
                            float q=sqrtf(perp)/(along+1.2f);
                            auto smooth=[](float u){u=clamp(u,0.f,1.f);return u*u*(3.f-2.f*u);};
                            float profile=(1-smooth((q-.039f)/.085f))*
                                (.68f+.21f*cosf(q*19)+.11f*smooth((q-.04f)/.047f));
                            float incidence=.035f+.965f*max(0.f,-n.dot(axis[i]));
                            float intensity=profile*incidence*expf(-along*.058f)*
                                min(3.f,18.f/sqrtf(perp+along*along+.0001f));
                            Vec light=k*lamp*intensity;
                            energy[i]=energy[i]+light;
                            moment[i]=moment[i]+initial*luma(light);
                        }
                    }
                }
                if(luma(k)<.0045f)break;
                rng=rng*1664525u+1013904223u;
                d=(n+directions[(uint64_t(rng)*samples)>>32]).normal();
            }
        }
        for(int i=0;i<phases;i++){
            uint8_t *dst=volume.data()+(i*nx*ny*nz+probe)*8;
            const Vec mean=energy[i]*(1.f/samples);
            const Vec direction=moment[i]*(1.f/max(.00001f,luma(energy[i])));
            for(int c=0;c<3;c++){
                dst[c]=uint8_t(roundf(clamp(255.f*sqrtf(mean[c]*.5f),0.f,255.f)));
                dst[c+4]=uint8_t(roundf(clamp(127.5f+127.5f*direction[c],0.f,255.f)));
            }
            dst[3]=dst[7]=255;
        }
    }
    save(".work/scanner.bin",volume);
    printf("Scanner transfer, %d phases, %d rays, %.1f s\n",phases,samples,chrono::duration<double>(chrono::steady_clock::now()-start).count());
}

int main(int argc,char **argv){
    constexpr int W=64,H=32,street=320,D=street+160,record=20;
    const int N=argc>1?atoi(argv[1]):144;
    if((N<4 && !(N==0&&argc>=3))||N>4096)return 1;
    load("tools/town.tmp",{});load("tools/ship.tmp",{-1.85f,14.4f,-30});
    nodes.reserve(faces.size());
    build(0,int(faces.size()));
    printf("Trace %zu faces, %zu BVH nodes, %d rays per probe\n",faces.size(),nodes.size(),N);
    fflush(stdout);
    if(argc>=3&&atoi(argv[2])>0)vertexAO(clamp(atoi(argv[2]),4,256));
    if(N==0){if(argc>3&&atoi(argv[3])>0)scannerBounce(clamp(atoi(argv[3]),16,8192));return 0;}
    vector<uint8_t> volume(W*H*D*record);
    vector<Vec> dir;
    for(int i=0;i<N;i++){
        float y=(i+.5f)*2/N-1,h=sqrtf(1-y*y),a=i*2.39996323f;
        dir.push_back({cosf(a)*h,y,sinf(a)*h});
    }
    auto start=chrono::steady_clock::now();
    const int first=argc>=4?atoi(argv[3]):0;
    const int last=argc>=5?atoi(argv[4]):D;
    if(first<0||first>=last||first%16||last>D||last%16)return 1;
    const char *partial=".work/light.partial";
    if(first){
        FILE *f=fopen(partial,"rb");
        size_t length=size_t(first)*W*H*record;
        if(!f||fread(volume.data(),1,length,f)!=length){perror(partial);exit(1);}
        fclose(f);
    }
    for(int base=first;base<last;base+=16){
    #pragma omp parallel for schedule(dynamic,2)
    for(int row=0;row<16*H;row++){
        const int z=base+row/H,y=row%H;
        for(int x=0;x<W;x++){
            int idx=(z*H+y)*W+x;
            const Vec center=z<street?
                Vec{(x+.5f)*36/W-18,(y+.5f)*11.2f/H-.35f,(z+.5f)*108/street-94}:
                Vec{(x+.5f)*108/W-54,(y+.5f)*112/H-1,(z-street+.5f)*208/(D-street)-156};
            Vec indirect{},mx{},my{},mz{},diag{},sides{};
            float visible=0;
            uint32_t rng=uint32_t(idx)*27644437u;
            auto random=[&](){rng=rng*1664525u+1013904223u;return (uint64_t(rng)*N)>>32;};
            float angle=rng*1.46292e-9f;
            float sn=sinf(angle),cs=cosf(angle);
            for(Vec v:dir){
                Vec d={cs*v.x+sn*v.z,v.y,cs*v.z-sn*v.x};
                const auto a=random(),b=random();
                Vec sample=incident(center,d,dir[a],dir[b],visible);
                indirect=indirect+sample;
                mx=mx+sample*d.x;my=my+sample*d.y;mz=mz+sample*d.z;
                const float energy=luma(sample);
                diag=diag+d*d*energy;
                sides=sides+Vec{d.x*d.y,d.x*d.z,d.y*d.z}*energy;
            }
            // Store each RGB moment relative to its channel mean. Second
            // moments share a luminance weight. The trace of M2 is one.
            uint8_t *dst=volume.data()+record*idx;
            auto put=[&](int i,float v){dst[i]=uint8_t(roundf(255*clamp(v,0.f,1.f)));};
            const float norm=1/max(.0001f,luma(indirect));
            for(int j=0;j<3;j++){
                put(j,sqrtf(indirect[j]/N));
                const float scale=.5f/max(.0001f,indirect[j]);
                put(4+j,.5f+mx[j]*scale);
                put(8+j,.5f+my[j]*scale);
                put(12+j,.5f+mz[j]*scale);
                put(16+j,.5f+sides[j]*norm);
            }
            put(3,visible/N);
            put(7,diag.x*norm);put(11,diag.y*norm);put(15,diag.z*norm);
            put(19,sunlightFraction(center,z<street?Vec{36.f/W,11.2f/H,108.f/street}:
                 Vec{108.f/W,112.f/H,208.f/(D-street)}));
        }
    }
    save(partial,volume);
    printf("Completed %d/%d layers in %.1f s\n",base+16,D,chrono::duration<double>(chrono::steady_clock::now()-start).count());
    fflush(stdout);
    }
    if(last==D){save(".work/light.bin",volume);scannerBounce(1280);}
}
