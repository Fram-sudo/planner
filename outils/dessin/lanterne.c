// gcc -O3 -march=native -ffast-math -fopenmp rendu.c -o rendu -lm ; ./rendu W H echelle ox oy  -> bois.raw (RGBA) sol.raw (L)
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
typedef struct{float x,y,z;}V;static inline V v(float x,float y,float z){V a={x,y,z};return a;}
static inline V add(V a,V b){return v(a.x+b.x,a.y+b.y,a.z+b.z);}static inline V sub(V a,V b){return v(a.x-b.x,a.y-b.y,a.z-b.z);}static inline V mul(V a,float s){return v(a.x*s,a.y*s,a.z*s);}static inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}static inline V nor(V a){return mul(a,1/sqrtf(dot(a,a)+1e-12f));}
static inline float cl(float x,float a,float b){return x<a?a:x>b?b:x;}static inline float ss(float a,float b,float x){x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);}
static float h3(int x,int y,int z){unsigned h=x*374761393u+y*668265263u+z*2147483647u*3u+z*1274126177u;h=(h^(h>>13))*1274126177u;return((h^(h>>16))&0xffffff)/16777215.f;}
static float ns(V p){int X=floorf(p.x),Y=floorf(p.y),Z=floorf(p.z);float a=p.x-X,b=p.y-Y,d=p.z-Z;a=a*a*(3-2*a);b=b*b*(3-2*b);d=d*d*(3-2*d);float r=0;for(int i=0;i<8;i++)r+=h3(X+(i&1),Y+(i>>1&1),Z+(i>>2))*((i&1)?a:1-a)*((i>>1&1)?b:1-b)*((i>>2)?d:1-d);return r;}
static float fb(V p,int o){float s=0,a=.5,t=0;for(int i=0;i<o;i++){s+=ns(p)*a;t+=a;a*=.5;p=add(mul(p,2.03f),v(7.1,3.7,11.3));}return s/t;}

static float hexa(float x,float z){x=fabsf(x);z=fabsf(z);float d=fminf(.8660254f*-1*0+0,0);(void)d;const float kx=-.8660254f,ky=.5f,kz=.57735f;float m=2*fminf(kx*x+ky*z,0);x-=m*kx;z-=m*ky;return z;}// distance au bord : hexa - r
static float smi(float a,float b,float k){float f=fmaxf(k-fabsf(a-b),0)/k;return fminf(a,b)-f*f*k*.25f;}
static float sma(float a,float b,float k){return -smi(-a,-b,k);}
static float li(float a,float b,float t){return a+(b-a)*cl(t,0,1);}
static float dalle(float h,float y,float y0,float y1,float r0,float r1,float a){float r=li(r0,r1,(y-y0)/(y1-y0));float dy=fmaxf(y0-y,y-y1);return sma(h-r,dy,a);}
static int mat;
#pragma omp threadprivate(mat)
static float map(V p){float ca=cosf(.24f),sa=sinf(.24f);float x=p.x*ca-p.z*sa,z=p.x*sa+p.z*ca,y=p.y;float h=hexa(x,z),R=sqrtf(x*x+z*z);
  float an=atan2f(x,z),co=cosf(an*6);// 1 au milieu d'une face, -1 dans un angle
  float d=dalle(h,y,-8,11,33,31.5f,3);d=smi(d,dalle(h,y,9,17,26,20,4),2.5f);
  float s=sma(R-(10.2f+1.6f*powf(fabsf(y-47)/32,3)),fmaxf(14-y,y-80),2);d=smi(d,s,2.5f);d=smi(d,sma(R-12.6f,fabsf(y-47)-2.6f,2.2f),1.2f);
  d=smi(d,dalle(h,y,76,88,15,27,3),2.5f);d=smi(d,dalle(h,y,87,93,28,28,2),1);
  float bx=dalle(h,y,92,120,18.2f,18.2f,1.5f);{float A=an+.5235988f*0;float se=1.0471976f;A=A-se*roundf(A/se);float u=R*sinf(A),w=R*cosf(A);float f=fmaxf(fabsf(u)-6.6f,fabsf(y-106)-8.6f);float gr=fminf(fabsf(u)-.75f,fabsf(y-106)-.75f);f=fmaxf(f,-gr);f=fmaxf(f,8-w);bx=sma(bx,-f,.8f);float cav=fmaxf(R-15.6f,fabsf(y-106)-11);bx=fmaxf(bx,-cav);}
  d=fminf(d,bx);d=fminf(d,dalle(h,y,96,116.5f,12.6f,12.6f,.5f));
  {float q=cl(h/47,0,1.15f);float up=9*powf(q,3.2f)*(.5f-.5f*co)+2.5f*q*q*q;float yy=y-up;float top=li(0,1,q);float hy=147-31*powf(top,.62f)+3;float und=119+1.2f*q;float roof=fmaxf(fmaxf((yy-hy)*.62f,(und-yy)*.8f),h-47);roof=sma(roof,h-46.5f,3);
   float ar=fabsf(co+1);roof-=1.3f*expf(-ar*9)*ss(4,14,h);d=fminf(d,roof);}
  d=smi(d,sma(R-li(6.5f,11.5f,(y-146)/6),fmaxf(144-y,y-152.5f),2),1.5f);
  {float t=(y-152)/24;float r=y<152?0:9.4f*powf(cl(sinf(3.14159f*powf(cl(t,0,1),.62f)),0,1),.8f)*(1-.28f*t);d=fminf(d,fmaxf((R-r)*.6f,fmaxf(151-y,y-177)));}
  return d-(fb(mul(p,.16f),3)-.5f)*1.1f-(fb(mul(p,.6f),2)-.5f)*.35f;}
static float ombre(V p,V l,float mx,float k){float t=1.2f,o=1;for(int i=0;i<70&&t<mx;i++){float d=map(add(p,mul(l,t)));o=fminf(o,.5f+.5f*d*k/t);if(o<0)return 0;t+=cl(d*.7f,.7f,9);}o=cl(o,0,1);return o*o*(3-2*o);}
int main(int A,char**a){int W=atoi(a[1]),H=atoi(a[2]);float ec=atof(a[3]),ox=atof(a[4]),oy=atof(a[5]);float pi=.21f,sp=sinf(pi),cp=cosf(pi);V dir=v(0,-sp,-cp),up=v(0,cp,-sp),L=nor(v(-.62f,.66f,.44f)),FE=v(0,105,0);
  unsigned char*O=calloc(W*H,4),*S=calloc(W*H,1);
  #pragma omp parallel for schedule(dynamic,4)
  for(int j=0;j<H;j++)for(int i=0;i<W;i++){float sx=(i+.5f)/ec-ox,sy=oy-(j+.5f)/ec;V o=add(add(v(sx,0,0),mul(up,sy)),mul(dir,-90));float t=0;V p;int hit=0;
    for(int k=0;k<260&&t<260;k++){p=add(o,mul(dir,t));float d=map(p);float g=(p.y-.8f*(fb(mul(p,.09f),2)-.5f)*6)*.9f;if(d<.05f){hit=1;break;}if(g<.05f){hit=2;break;}t+=fminf(fmaxf(d*.6f,.05f),fmaxf(g,.05f));}
    unsigned char*P=O+(j*W+i)*4;if(hit==1){float e=.22f;V N=nor(v(map(add(p,v(e,0,0)))-map(add(p,v(-e,0,0))),map(add(p,v(0,e,0)))-map(add(p,v(0,-e,0))),map(add(p,v(0,0,e)))-map(add(p,v(0,0,-e)))));
      float ao=1;for(int k=1;k<=5;k++){float h=k*k*.8f;float d=fminf(map(add(p,mul(N,h))),p.y+N.y*h+.5f);ao-=fmaxf(0,h-d)*(.34f/h)/k*1.3f;}ao=cl(ao,.1f,1);
      V b=add(p,mul(N,.6f));float sh=ombre(b,L,110,7),df=fmaxf(0,dot(N,L));V l2=sub(FE,p);float ld=sqrtf(dot(l2,l2));l2=mul(l2,1/ld);
      float R=sqrtf(p.x*p.x+p.z*p.z);int in=R<15.3f&&fabsf(p.y-106)<11.5f;
      float al=.5f+.5f*(fb(mul(p,.35f),4)-.5f);al*=1-.35f*ss(.52f,.7f,fb(add(mul(v(p.x,p.y*.3f,p.z),.13f),v(9,0,0)),3));al*=.86f+.28f*ns(mul(p,1.7f));
      float rim=powf(1-fabsf(dot(N,dir)),3);float lum=al*(df*sh*1.55f+ao*(.27f+.24f*(N.y*.5f+.5f)))+rim*.09f*sh;
      float feu=in?.42f+.58f*expf(-(p.x*p.x*.012f+(p.y-103)*(p.y-103)*.014f)):fmaxf(0,dot(N,l2))*ombre(b,l2,ld-20,5)*cl(900/(ld*ld),0,1.2f);
      float mo=ss(.52f,.66f,fb(mul(p,.09f),4)+.2f*(N.y-.45f)+.08f*ss(30,0,p.y))*(in?0:1);float af=ss(-.6f,1.4f,p.y+1.5f*(fb(mul(p,.4f),2)-.5f));
      P[0]=255*powf(cl(lum,0,1),1/1.6f);P[1]=255*mo;P[2]=255*cl(powf(feu,1/1.6f),0,1);P[3]=255*af;if(af<.99f)hit=2;}
    if(hit==2){V gp=p;gp.y=.3f;float oc=0;for(int k=1;k<=6;k++){float h=k*k*.8f;oc+=fmaxf(0,h-map(add(gp,v(0,h,0))))/h/k*.62f;}float sh=ombre(add(gp,v(0,1,0)),L,130,5);S[j*W+i]=255*cl(1-(1-cl(oc,0,.85f))*(.52f+.48f*sh),0,1);}}
  FILE*f=fopen("lan.raw","wb");fwrite(O,4,W*H,f);fclose(f);f=fopen("lsol.raw","wb");fwrite(S,1,W*H,f);fclose(f);return 0;}
