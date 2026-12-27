// gcc -O3 -march=native -ffast-math -fopenmp rendu.c -o rendu -lm ; ./rendu W H echelle ox oy  -> bois.raw (RGBA) sol.raw (L)
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
typedef struct{float x,y,z;}V;static inline V v(float x,float y,float z){V a={x,y,z};return a;}
static inline V add(V a,V b){return v(a.x+b.x,a.y+b.y,a.z+b.z);}static inline V sub(V a,V b){return v(a.x-b.x,a.y-b.y,a.z-b.z);}static inline V mul(V a,float s){return v(a.x*s,a.y*s,a.z*s);}static inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}static inline V nor(V a){return mul(a,1/sqrtf(dot(a,a)+1e-12f));}
static inline float cl(float x,float a,float b){return x<a?a:x>b?b:x;}static inline float ss(float a,float b,float x){x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);}
typedef struct{int b;V a,c;float r,s;V d;float l2;}C;C*c;int n;
static float h3(int x,int y,int z){unsigned h=x*374761393u+y*668265263u+z*2147483647u*3u+z*1274126177u;h=(h^(h>>13))*1274126177u;return((h^(h>>16))&0xffffff)/16777215.f;}
static float ns(V p){int X=floorf(p.x),Y=floorf(p.y),Z=floorf(p.z);float a=p.x-X,b=p.y-Y,d=p.z-Z;a=a*a*(3-2*a);b=b*b*(3-2*b);d=d*d*(3-2*d);float r=0;for(int i=0;i<8;i++)r+=h3(X+(i&1),Y+(i>>1&1),Z+(i>>2))*((i&1)?a:1-a)*((i>>1&1)?b:1-b)*((i>>2)?d:1-d);return r;}
static float fb(V p,int o){float s=0,a=.5,t=0;for(int i=0;i<o;i++){s+=ns(p)*a;t+=a;a*=.5;p=add(mul(p,2.03f),v(7.1,3.7,11.3));}return s/t;}
static float sol(float x,float z){return 9*expf(-(x*x+z*z)/9000)+2.2f*sinf(x*.021f+1)+1.6f*sinf(z*.05f+x*.013f);}
// grille 3D : pour chaque case, les cônes proches
#define CS 24.f
int gx,gy,gz;float bx0=-620,by0=-40,bz0=-330;int*st,*ls;
static int cell(V p){int i=(p.x-bx0)/CS,j=(p.y-by0)/CS,k=(p.z-bz0)/CS;if(p.x<bx0||p.y<by0||p.z<bz0||i>=gx||j>=gy||k>=gz)return -1;return(k*gy+j)*gx+i;}
static float cone(const C*q,V p,float*h){V w=sub(p,q->a);float t=cl(dot(w,q->d)/q->l2,0,1);*h=t;V e=sub(w,mul(q->d,t));return sqrtf(dot(e,e))-(q->r+(q->s-q->r)*t);}
typedef struct{float d,r;V ax;int racine;}Q;
static int nb;
static Q map(V p){Q o={1e9,1,{0,1,0},0};int g=cell(p);if(g<0){o.d=30;return o;}float D=14;int first=1;float bd=1e9;int i=st[g],e=st[g+1];
  while(i<e){int b=c[ls[i]].b;float d=1e9,h,r=1;V ax={0,1,0};int id=0;for(;i<e&&c[ls[i]].b==b;i++){float q=cone(&c[ls[i]],p,&h);if(q<d){d=q;const C*z=&c[ls[i]];r=z->r+(z->s-z->r)*h;ax=z->d;id=ls[i];}}
    if(d<bd){bd=d;o.r=r;o.ax=ax;o.racine=id>=nb;}
    if(first){D=fminf(d,14);first=0;if(d>14)D=14;}else{float k=cl(r*.75f,.6f,20);float f=fmaxf(k-fabsf(D-d),0)/k;D=fminf(D,d)-f*f*k*.25f;}}
  o.d=D;return o;}
static float bark(V p,Q*q){if(q->r<7||q->d>6)return 0;float a=ss(7,30,q->r);V u=nor(q->ax);float al=dot(p,u);V pe=sub(p,mul(u,al));
  float low=ss(150,10,p.y);float sil=fb(add(mul(pe,.16f),mul(u,al*.022f)),4);float R=1-fabsf(sil*2-1);// sillons dans le sens du tronc
  float an=fb(add(mul(pe,.055f),mul(u,al*.13f)),4);// anneaux du cerisier
  return a*((R-.62f)*(2.2f+5.6f*low)+(an-.5f)*3.2f*(1-.5f*low)+(fb(mul(p,.04f),2)-.5f)*11*ss(14,34,q->r));}
static float mapb(V p,Q*q){*q=map(p);return q->d<6?q->d-bark(p,q):q->d;}
static float ombre(V p,V l,float mx,float k){float t=3,o=1;for(int i=0;i<60&&t<mx;i++){float d=map(add(p,mul(l,t))).d;o=fminf(o,.5f+.5f*d*k/t);if(o<0)return 0;t+=cl(d*.8f,2.5f,28);}return cl(o,0,1)*cl(o,0,1)*(3-2*cl(o,0,1));}
int main(int A,char**a){int W=atoi(a[1]),H=atoi(a[2]);float ec=atof(a[3]),ox=atof(a[4]),oy=atof(a[5]);nb=atoi(a[6]);
  FILE*f=fopen("cones.txt","r");fscanf(f,"%d",&n);c=malloc(sizeof(C)*n);for(int i=0;i<n;i++){C*q=c+i;float B;fscanf(f,"%f %f %f %f %f %f %f %f %f",&B,&q->a.x,&q->a.y,&q->a.z,&q->r,&q->c.x,&q->c.y,&q->c.z,&q->s);q->b=B;q->d=sub(q->c,q->a);q->l2=dot(q->d,q->d)+1e-6f;}fclose(f);
  gx=1240/CS+1;gy=1000/CS+1;gz=660/CS+1;int G=gx*gy*gz;st=calloc(G+2,4);ls=0;for(int ps=0;ps<2;ps++){if(ps){int s=0;for(int i=0;i<=G;i++){int t=st[i];st[i]=s;s+=t;}ls=malloc(4*(s+1));}int*po=ps?malloc(4*(G+1)):0;if(ps)memcpy(po,st,4*(G+1));
    for(int i=0;i<n;i++){C*q=c+i;float R=fmaxf(q->r,q->s)+16+CS*.5f;V lo=v(fminf(q->a.x,q->c.x)-R,fminf(q->a.y,q->c.y)-R,fminf(q->a.z,q->c.z)-R),hi=v(fmaxf(q->a.x,q->c.x)+R,fmaxf(q->a.y,q->c.y)+R,fmaxf(q->a.z,q->c.z)+R);
      for(int z=fmaxf(0,(lo.z-bz0)/CS);z<gz&&z*CS+bz0<hi.z;z++)for(int y=fmaxf(0,(lo.y-by0)/CS);y<gy&&y*CS+by0<hi.y;y++)for(int x=fmaxf(0,(lo.x-bx0)/CS);x<gx&&x*CS+bx0<hi.x;x++){V m=v(bx0+(x+.5f)*CS,by0+(y+.5f)*CS,bz0+(z+.5f)*CS);float h;if(cone(q,m,&h)>16+CS*.87f)continue;int g=(z*gy+y)*gx+x;if(ps)ls[po[g]++]=i;else st[g]++;}}}
  float pi=.21f,sp=sinf(pi),cp=cosf(pi);V dir=v(0,-sp,-cp),up=v(0,cp,-sp);V L=nor(v(-.62f,.66f,.44f)),LP=v(-400,62,70);
  unsigned char*O=calloc(W*H,4),*S=calloc(W*H,1);
  #pragma omp parallel for schedule(dynamic,4)
  for(int j=0;j<H;j++)for(int i=0;i<W;i++){float sx=(i+.5f)/ec-ox,sy=oy-(j+.5f)/ec;V o=add(add(v(sx,0,0),mul(up,sy)),mul(dir,-340));float t=0;Q q;V p;int hit=0;
    for(int k=0;k<190&&t<700;k++){p=add(o,mul(dir,t));float d=mapb(p,&q),g=(p.y-sol(p.x,p.z))*.9f;if(d<.16f){hit=1;break;}if(g<.1f){hit=2;break;}t+=fminf(fmaxf(d*.72f,.12f),fmaxf(g,.12f));}
    unsigned char*P=O+(j*W+i)*4;
    if(hit==1){float e=q.r<6?.35f:.9f;Q z;V N=nor(v(mapb(add(p,v(e,0,0)),&z)-mapb(add(p,v(-e,0,0)),&z),mapb(add(p,v(0,e,0)),&z)-mapb(add(p,v(0,-e,0)),&z),mapb(add(p,v(0,0,e)),&z)-mapb(add(p,v(0,0,-e)),&z)));
      float gh=p.y-sol(p.x,p.z);float ao=1;for(int k=1;k<=5;k++){float h=k*k*1.9f;float d=fminf(map(add(p,mul(N,h))).d,p.y+N.y*h-sol(p.x,p.z)+1);ao-=fmaxf(0,h-d)*(.30f/h)/k*1.3f;}ao=cl(ao,.12f,1);
      V b=add(p,mul(N,2));float sh=ombre(b,L,420,5);float df=fmaxf(0,dot(N,L));V l2=sub(LP,p);float ld=sqrtf(dot(l2,l2));l2=mul(l2,1/ld);float dl=fmaxf(0,dot(N,l2)*.85f+.15f)*(dl=ombre(b,l2,ld-10,6))/(1+ld*ld/90000.f)*1.5f;
      V u=nor(q.ax);float al=dot(p,u);V pe=sub(p,mul(u,al));float g=ss(5,20,q.r);
      float al1=.5f+.22f*(fb(mul(p,.11f),3)-.5f)*2;float an=fb(add(mul(pe,.06f),mul(u,al*.3f)),4),ta=fb(mul(p,.022f),3);al1*=1-g*.3f*ss(.5f,.68f,an)*ss(.35f,.6f,ta);al1*=1+g*.55f*ss(.37f,.27f,an);al1*=1+g*.5f*(ta-.5f);// lenticelles claires, bandes sombres
      float cr=fb(add(mul(pe,.17f),mul(u,al*.024f)),4);al1*=1-g*.5f*ss(.075f,0,fabsf(cr-.5f))*(.35f+.65f*ss(170,20,p.y));
      if(q.r<6)al1*=.86f;
      float rim=powf(1-fabsf(dot(N,dir)),3);
      float lum=al1*(df*sh*1.62f+ao*(.27f+.24f*(N.y*.5f+.5f)))+rim*.1f*ao*sh;lum*=.62f+.38f*ao;
      // la mousse prend sur le dessus des racines et au pied, côté ombre
      float mo=ss(.5f,.66f,fb(mul(p,.035f),4)+.2f*(N.y-.45f)+.07f*ss(90,0,p.y)-.3f*ss(60,260,p.y))*ss(9,16,q.r+ (q.racine?6:0));
      // le bord d'une racine disparaît dans la terre
      float af=ss(-.2f,2.6f,gh+2.4f*(fb(mul(p,.16f),3)-.5f));if(!q.racine&&p.y>40)af=1;
      P[0]=255*powf(cl(lum,0,1),1/1.6f);P[1]=255*mo;P[2]=255*cl(powf(cl(dl*al1*1.5f*(.5f+.5f*ao),0,1),1/1.6f),0,1);P[3]=255*af;if(af<.99f)hit=2;}
    if(hit==2){V gp=p;gp.y=sol(p.x,p.z);float oc=0;for(int k=1;k<=6;k++){float h=k*k*1.6f;oc+=fmaxf(0,h-map(add(gp,v(0,h,0))).d)/h/k*.62f;}float sh=ombre(add(gp,v(0,2.5f,0)),L,420,3);S[j*W+i]=255*cl(1-(1-cl(oc,0,.85f))*(.52f+.48f*sh),0,1);}
  }
  f=fopen("bois.raw","wb");fwrite(O,4,W*H,f);fclose(f);f=fopen("sol.raw","wb");fwrite(S,1,W*H,f);fclose(f);return 0;}
