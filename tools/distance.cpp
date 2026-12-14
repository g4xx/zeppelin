// Signed distances for dust transport. Use the same triangle stream as the
// renderer. Coordinates refer to cell centres, one cell every 15 cm.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdio>
#include <cstdint>
#include <vector>
#include <cassert>
using namespace std;

constexpr int W=160,H=48,D=720,S=W*H,N=S*D;
constexpr float pitch=.15f;
struct Point {
    float x,y,z;
    Point operator-(Point b)const{return {x-b.x,y-b.y,z-b.z};}
    Point operator+(Point b)const{return {x+b.x,y+b.y,z+b.z};}
    Point operator*(float s)const{return {x*s,y*s,z*s};}
    float dot(Point b)const{return x*b.x+y*b.y+z*b.z;}
    float d2()const{return dot(*this);}
    Point cross(Point b)const{return {y*b.z-z*b.y,z*b.x-x*b.z,x*b.y-y*b.x};}
};
struct Vertex {Point p,n,color;float id,u,v;};
constexpr Point origin={-12,-.6f,-96};
int at(int i,int j,int k){return k*S+j*W+i;}

float edge(Point q,Point u){
    return (q-u*clamp(q.dot(u)/u.d2(),0.f,1.f)).d2();
}
// The closest feature is either the orthogonal projection or a boundary edge.
float separation(Point q,Point u,Point v,Point normal){
    const float h=q.dot(normal);
    if(u.cross(q).dot(normal)>=0 && q.cross(v).dot(normal)>=0 &&
        (v-u).cross(q-u).dot(normal)>=0)return h*h;
    return min({edge(q,u),edge(q,v),edge(q-u,v-u)});
}

// One Euclidean distance transform along a line. Maintain the lower envelope
// of the squared distance parabolas. Apply in x, y and z for exact grid distances.
void sweep(float *a,int size,int stride){
    int site[D],m=0;
    float src[D],start[D+1];
    for(int q=0;q<size;q++)src[q]=a[q*stride];
    site[0]=0;start[0]=-1e8f;start[1]=1e8f;
    for(int q=1;q<size;q++){
        float cross;
        for(;;){
            const int p=site[m];
            cross=(src[q]-src[p]+float(q*q-p*p))/(2*(q-p));
            if(cross>start[m])break;
            m--;
        }
        site[++m]=q;start[m]=cross;start[m+1]=1e8f;
    }
    m=0;
    for(int q=0;q<size;q++){
        while(q>start[m+1])m++;
        int d=q-site[m];a[q*stride]=src[site[m]]+d*d;
    }
}

int main(){
    vector<float> closest(N,1e6f);
    auto file=fopen("tools/town.tmp","rb");
    if(!file){perror("tools/town.tmp");return 1;}
    Vertex v[3];int count=0;
    while(fread(v,sizeof(v),1,file)){
        const int id=int(v[0].id);
        // Foliage, emissive halos, loose leaf litter, fungi and painted
        // signs do not create impermeable barriers. Keep tree trunks.
        if(id>=14||id==1||id==4)continue;
        Point a=(v[0].p-origin)*(1/pitch),b=(v[1].p-origin)*(1/pitch),c=(v[2].p-origin)*(1/pitch);
        auto lo=[](float x,float y,float z){return max(0,int(ceil(min({x,y,z})-1.6f)));};
        auto hi=[](float x,float y,float z,int n){return min(n-1,int(floor(max({x,y,z})+.6f)));};
        int x0=lo(a.x,b.x,c.x),y0=lo(a.y,b.y,c.y),z0=lo(a.z,b.z,c.z);
        int x1=hi(a.x,b.x,c.x,W),y1=hi(a.y,b.y,c.y,H),z1=hi(a.z,b.z,c.z,D);
        if(x0>x1||y0>y1||z0>z1)continue;
        Point u=b-a,w=c-a,n=u.cross(w);
        if(n.d2()<.008f)continue;
        n=n*(1/sqrtf(n.d2()));count++;
        for(int z=z0;z<=z1;z++)for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){
            const int i=at(x,y,z);
            Point q=Point{x+.5f,y+.5f,z+.5f}-a;
            if(abs(n.dot(q))>1.1f)continue;
            closest[i]=min(closest[i],separation(q,u,w,n));
        }
    }
    fclose(file);
    // Seal the subgrade. Flood through open doors and windows to retain
    // recesses in the wrecks instead of using their collision boxes.
    vector<uint8_t> air(N),encoded(N);
    vector<int> wave;
    auto visit=[&](int i){
        if(!air[i]&&closest[i]>.57f*.57f){
            air[i]=1;wave.push_back(i);
        }
    };
    for(int k=0;k<D;k++)for(int i=0;i<W;i++){
        for(int j=0;j<3;j++)closest[at(i,j,k)]=0;
        visit(at(i,H-1,k));
    }
    for(size_t t=0;t<wave.size();t++){
        const int i=wave[t],x=i%W,y=(i/W)%H;
        if(x>0)visit(i-1);
        if(x+1<W)visit(i+1);
        if(y>0)visit(i-W);
        if(y+1<H)visit(i+W);
        if(i>=S)visit(i-S);
        if(i<N-S)visit(i+S);
    }
    vector<float> dist(N);
    for(int side=0;side<=1;side++){
        for(int i=0;i<N;i++)dist[i]=air[i]==side?1e6f:0;
        for(int i=0;i<N;i+=W)sweep(&dist[i],W,1);
        for(int k=0;k<D;k++)for(int i=0;i<W;i++)sweep(&dist[at(i,0,k)],H,W);
        for(int i=0;i<S;i++)sweep(&dist[i],D,S);
        for(int i=0;i<N;i++)if(air[i]==side){
            float d=(sqrtf(dist[i])-.5f)*pitch;
            if(side==1&&closest[i]<1.1f)d=min(d,(sqrtf(closest[i])-.35f)*pitch);
            encoded[i]=uint8_t(roundf(clamp(64.f+(side?64.f:-64.f)*d,0.f,255.f)));
        }
    }
    assert(encoded[at(W/2,1,D/2)]<64 && encoded[at(W/2,13,D/2)]>96);
    printf("%d obstacle triangles, %zu open cells of %d\n",count,wave.size(),N);
    auto dest=fopen(".work/distance.bin","wb");
    if(!dest||fwrite(encoded.data(),1,N,dest)!=N){perror("write distance");return 1;}
    fclose(dest);
}
