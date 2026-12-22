// Light simulation for the detailed NEON CITY streets: soft light from every neon sign, tube, strip, lamp and window,
// plus several bounces, for every texel of the light atlas and for a grid of points in the air (lights people and scooters).
// gcc -O3 -march=native -ffast-math -fopenmp bake.c -o /tmp/wr/bakesoi -lm ; ./bakesoi in out samples
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <omp.h>
#include <immintrin.h>
typedef struct{float x,y,z;}V;
static inline V v3(float a,float b,float c){V r={a,b,c};return r;}
static inline V add(V a,V b){return v3(a.x+b.x,a.y+b.y,a.z+b.z);}static inline V sub(V a,V b){return v3(a.x-b.x,a.y-b.y,a.z-b.z);}
static inline V mul(V a,float s){return v3(a.x*s,a.y*s,a.z*s);}static inline V had(V a,V b){return v3(a.x*b.x,a.y*b.y,a.z*b.z);}
static inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}static inline V cross(V a,V b){return v3(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}
static inline V nz(V a){return mul(a,1.f/sqrtf(dot(a,a)+1e-20f));}
static inline float lum(V a){return .3f*a.x+.59f*a.y+.11f*a.z;}
typedef struct{V a,e1,e2,n;int p;}Tri;typedef struct{float lo[4],hi[4];int l,r,s,c;}Node;   // c>0 leaf
static int nT,nP,nX,nL,nG,S;static Tri*T;static float*TV,*PT,*TX,*LG,*GP;static int*TP,*TI;static Node*N;static int nN;static int*O;static V*C;
static unsigned long long nrays;
static void build(int id,int s,int c){Node*n=&N[id];float lo[3]={1e9,1e9,1e9},hi[3]={-1e9,-1e9,-1e9},cl[3]={1e9,1e9,1e9},ch[3]={-1e9,-1e9,-1e9};
 for(int i=s;i<s+c;i++){float*t=TV+9*O[i];for(int k=0;k<9;k++){lo[k%3]=fminf(lo[k%3],t[k]);hi[k%3]=fmaxf(hi[k%3],t[k]);}float*q=(float*)&C[O[i]];for(int k=0;k<3;k++){cl[k]=fminf(cl[k],q[k]);ch[k]=fmaxf(ch[k],q[k]);}}
 for(int k=0;k<3;k++){n->lo[k]=lo[k]-1e-5f;n->hi[k]=hi[k]+1e-5f;}n->lo[3]=-1e30f;n->hi[3]=1e30f;n->s=s;n->c=c;if(c<=4)return;
 float best=1e30f;int ba=-1,bb=0;enum{B=16};
 for(int a=0;a<3;a++){float w=ch[a]-cl[a];if(w<1e-6f)continue;int cn[B]={0};float bl[B][3],bh[B][3];for(int i=0;i<B;i++)for(int k=0;k<3;k++){bl[i][k]=1e9;bh[i][k]=-1e9;}
  for(int i=s;i<s+c;i++){int b=(int)((((float*)&C[O[i]])[a]-cl[a])/w*B*.9999f);cn[b]++;float*t=TV+9*O[i];for(int k=0;k<9;k++){bl[b][k%3]=fminf(bl[b][k%3],t[k]);bh[b][k%3]=fmaxf(bh[b][k%3],t[k]);}}
  float ra[B];int rc[B];float l[3]={1e9,1e9,1e9},h[3]={-1e9,-1e9,-1e9};int m=0;
  for(int i=B-1;i>0;i--){m+=cn[i];for(int k=0;k<3;k++){l[k]=fminf(l[k],bl[i][k]);h[k]=fmaxf(h[k],bh[i][k]);}float x=h[0]-l[0],y=h[1]-l[1],z=h[2]-l[2];ra[i]=m?x*y+y*z+z*x:0;rc[i]=m;}
  for(int k=0;k<3;k++){l[k]=1e9;h[k]=-1e9;}m=0;
  for(int i=0;i<B-1;i++){m+=cn[i];for(int k=0;k<3;k++){l[k]=fminf(l[k],bl[i][k]);h[k]=fmaxf(h[k],bh[i][k]);}if(!m||!rc[i+1])continue;float x=h[0]-l[0],y=h[1]-l[1],z=h[2]-l[2];float co=(x*y+y*z+z*x)*m+ra[i+1]*rc[i+1];if(co<best){best=co;ba=a;bb=i;}}}
 int mid;if(ba<0)mid=s+c/2;else{float w=ch[ba]-cl[ba];int i=s,j=s+c-1;while(i<=j){int b=(int)((((float*)&C[O[i]])[ba]-cl[ba])/w*B*.9999f);if(b<=bb)i++;else{int t=O[i];O[i]=O[j];O[j]=t;j--;}}mid=i;if(mid==s||mid==s+c)mid=s+c/2;}
 int L=nN;nN+=2;n->l=L;n->r=L+1;n->c=0;build(L,s,mid-s);build(L+1,mid,s+c-mid);}
static inline float slab(const Node*n,__m128 o,__m128 inv,float tm){__m128 a=_mm_mul_ps(_mm_sub_ps(_mm_loadu_ps(n->lo),o),inv),b=_mm_mul_ps(_mm_sub_ps(_mm_loadu_ps(n->hi),o),inv);__m128 lo=_mm_min_ps(a,b),hi=_mm_max_ps(a,b);
 float l[4],h[4];_mm_storeu_ps(l,lo);_mm_storeu_ps(h,hi);float t0=fmaxf(fmaxf(l[0],l[1]),fmaxf(l[2],0)),t1=fminf(fminf(h[0],h[1]),fminf(h[2],tm));return t0<=t1?t0:1e30f;}
static int trace(V o,V d,float*tm,int any){float e=1e-9f;V dd=v3(fabsf(d.x)<e?e:d.x,fabsf(d.y)<e?e:d.y,fabsf(d.z)<e?e:d.z);__m128 O4=_mm_set_ps(0,o.z,o.y,o.x),I=_mm_set_ps(1,1/dd.z,1/dd.y,1/dd.x);int st[64],sp=0,cur=0,hit=-1;float t=*tm;
 for(;;){Node*n=&N[cur];if(n->c){for(int i=n->s;i<n->s+n->c;i++){Tri*q=&T[i];V p=cross(d,q->e2);float det=dot(q->e1,p);if(fabsf(det)<1e-14f)continue;float iv=1/det;V s=sub(o,q->a);float u=dot(s,p)*iv;if(u<0||u>1)continue;V r=cross(s,q->e1);float w=dot(d,r)*iv;if(w<0||u+w>1)continue;float tt=dot(q->e2,r)*iv;if(tt>1e-5f&&tt<t){t=tt;hit=i;if(any){*tm=t;return hit;}}}}
  else{float a=slab(&N[n->l],O4,I,t),b=slab(&N[n->r],O4,I,t);int l=n->l,r=n->r;if(a>b){float q=a;a=b;b=q;int k=l;l=r;r=k;}if(a<1e29f){if(b<1e29f)st[sp++]=r;cur=l;continue;}}
  if(!sp)break;cur=st[--sp];}
 *tm=t;return hit;}
typedef struct{unsigned long long s;}R;static inline float rnd(R*r){r->s=r->s*6364136223846793005ULL+1442695040888963407ULL;unsigned x=(unsigned)((r->s>>22^r->s)>>(22+(r->s>>61)));return (x>>8)*(1.f/16777216.f);}
static void basis(V n,V*a,V*b){float s=n.z>=0?1:-1,q=-1/(s+n.z),c=n.x*n.y*q;*a=v3(1+s*n.x*n.x*q,s*c,-s*n.x);*b=v3(c,s+n.y*n.y*q,-n.y);}
static void put(float*o,V c,V d){o[0]+=c.x;o[1]+=c.y;o[2]+=c.z;float l=lum(c);o[3]+=d.x*l;o[4]+=d.y*l;o[5]+=d.z*l;}

#define LS 17
static inline V sky(V d){float u=fmaxf(d.y,0);float h=powf(1-u,5);return v3(.016f+.070f*h,.020f+.045f*h,.040f+.060f*h);}
static inline float lumL(const float*l){return .3f*l[13]+.59f*l[14]+.11f*l[15];}
/* unshadowed estimate used to pick lights */
static inline float est(const float*l,V p,V n,int useN){V e=sub(v3(l[0],l[1],l[2]),p);float d2=dot(e,e)+.02f,D=sqrtf(d2);float ext=.25f*(l[3]*l[3]+l[4]*l[4]+l[5]*l[5]+l[6]*l[6]+l[7]*l[7]+l[8]*l[8]);float w=lumL(l)/(d2+ext*.3f);if(l[12]>.5f){float c=-(e.x*l[9]+e.y*l[10]+e.z*l[11])/D;w*=fmaxf(c+.25f*fminf(1,ext/d2),0);}if(useN){float c=dot(e,n)/D;w*=fmaxf(c+.35f*fminf(1,ext/d2+.1f),0);}return w;}
static V lray(V p,V n,int i,R*r,V*dir,int useN){float*l=LG+LS*i;float a=rnd(r)-.5f,b=rnd(r)-.5f;V q=v3(l[0]+l[3]*a+l[6]*b+(rnd(r)-.5f)*.02f,l[1]+l[4]*a+l[7]*b+(rnd(r)-.5f)*.02f,l[2]+l[5]*a+l[8]*b+(rnd(r)-.5f)*.02f);V d=sub(q,p);float d2=dot(d,d),D=sqrtf(d2);d=mul(d,1/D);*dir=d;float c=useN?dot(n,d):1;if(c<=0)return v3(0,0,0);if(l[12]>.5f){float k=-(d.x*l[9]+d.y*l[10]+d.z*l[11]);if(k<=0)return v3(0,0,0);c*=k*1.3f;}
 float t=D-.035f;if(t>0&&trace(p,d,&t,1)>=0)return v3(0,0,0);return mul(v3(l[13],l[14],l[15]),c/(d2+.015f));}
/* lists of the lights that matter around each 2 m cell */
#define CN 26
#define CK 28
static unsigned char*CL;static int cell(V p){int x=(int)((p.x-172)/2),y=(int)(p.y/3),z=(int)((p.z-60)/2);x=x<0?0:x>25?25:x;z=z<0?0:z>25?25:z;y=y<0?0:y>5?5:y;return ((y*26+z)*26+x);}
static void lists(void){CL=malloc(26*26*6*CK);for(int c=0;c<26*26*6;c++){V p=v3(173+(c%26)*2,1.5f+(c/676)*3,61+(c/26%26)*2);float w[256];for(int i=0;i<nL;i++)w[i]=est(LG+LS*i,p,p,0);for(int k=0;k<CK;k++){int b=0;for(int i=1;i<nL;i++)if(w[i]>w[b])b=i;CL[c*CK+k]=b;w[b]=-1;}}}
static void path(V o,V dir,R*r,V*M,V*F,int*back,int maxb){V th=v3(1,1,1);for(int b=0;b<maxb;b++){float t=1e9;int hi=trace(o,dir,&t,0);if(hi<0){*F=add(*F,had(th,sky(dir)));return;}Tri*q=&T[hi];float*pt=PT+4*q->p;V nn=q->n;if(dot(nn,dir)>0){if(pt[3]<.5f){if(!b)(*back)++;return;}nn=mul(nn,-1);}
  th=had(th,v3(pt[0],pt[1],pt[2]));V hp=add(add(o,mul(dir,t)),mul(nn,.002f)),dr;unsigned char*cl=CL+cell(hp)*CK;float cw[CK],Ws=0;for(int i=0;i<CK;i++){Ws+=est(LG+LS*cl[i],hp,nn,1);cw[i]=Ws;}
  if(Ws>0){float z=rnd(r)*Ws;int i=0;while(i<CK-1&&cw[i]<z)i++;float pr=(cw[i]-(i?cw[i-1]:0))/Ws;if(pr>0){V c=lray(hp,nn,cl[i],r,&dr,1);float mx=fmaxf(c.x,fmaxf(c.y,c.z))/pr;float k=mx>25?25/mx:1;c=mul(c,k/pr*.31831f);if(LG[LS*cl[i]+16]<.5f)*M=add(*M,had(th,c));else *F=add(*F,had(th,c));}}
  float pc=fmaxf(th.x,fmaxf(th.y,th.z));if(b>0){if(rnd(r)>pc)return;th=mul(th,1/pc);}V a2,b2;basis(nn,&a2,&b2);float u2=rnd(r),p2=6.28318f*rnd(r),s2=sqrtf(u2);dir=nz(add(add(mul(a2,cosf(p2)*s2),mul(b2,sinf(p2)*s2)),mul(nn,sqrtf(1-u2))));o=hp;}}
int main(int ac,char**av){int K=ac>3?atoi(av[3]):8;FILE*f=fopen(av[1],"rb");int h[6];if(!f||fread(h,4,6,f)!=6)return 1;nT=h[0];nP=h[1];nX=h[2];nL=h[3];nG=h[4];S=h[5];
#define RD(p,n) p=malloc((size_t)(n)*4);if(fread(p,4,n,f)!=(size_t)(n))return 1
 RD(TV,(size_t)nT*9);RD(TP,nT);RD(PT,nP*4);RD(TX,(size_t)nX*6);RD(TI,(size_t)nX*2);RD(LG,nL*LS);RD(GP,nG*3);fclose(f);
 O=malloc(nT*4);C=malloc(nT*sizeof(V));for(int i=0;i<nT;i++){O[i]=i;float*t=TV+9*(size_t)i;C[i]=v3((t[0]+t[3]+t[6])/3,(t[1]+t[4]+t[7])/3,(t[2]+t[5]+t[8])/3);}
 N=malloc(sizeof(Node)*nT*2);nN=1;build(0,0,nT);T=malloc(sizeof(Tri)*nT);for(int i=0;i<nT;i++){float*t=TV+9*(size_t)O[i];V a=v3(t[0],t[1],t[2]);T[i].a=a;T[i].e1=sub(v3(t[3],t[4],t[5]),a);T[i].e2=sub(v3(t[6],t[7],t[8]),a);T[i].n=nz(cross(T[i].e1,T[i].e2));T[i].p=TP[O[i]];}
 free(TV);lists();double t0=omp_get_wtime();f=fopen(av[2],"wb");
 /* points in the air: total light (as if from all sides) and its main direction */
 {float*Q=calloc((size_t)nG*13,4);int KP=K*6;
#pragma omp parallel for schedule(dynamic,64)
 for(int x=0;x<nG;x++){V p=v3(GP[3*x],GP[3*x+1],GP[3*x+2]);R r={x*7919ULL+99};rnd(&r);rnd(&r);float*q=Q+13*(size_t)x;V dr;for(int i=0;i<nL;i++){float w=est(LG+LS*i,p,p,0);if(w<.002f)continue;int m=w>.05f?6:2;float b[6]={0};for(int k=0;k<m;k++){V c=lray(p,p,i,&r,&dr,0);put(b,c,dr);}int g=LG[LS*i+16]<.5f?0:6;for(int k=0;k<6;k++)q[g+k]+=b[k]/m;}
  int back=0;for(int k=0;k<KP;k++){float z=1-2*(k+rnd(&r))/KP,ph=6.28318f*rnd(&r),s=sqrtf(1-z*z);V d=v3(cosf(ph)*s,z,sinf(ph)*s),M=v3(0,0,0),F=v3(0,0,0);path(p,d,&r,&M,&F,&back,4);put(q,mul(M,12.566f/KP),d);put(q+6,mul(F,12.566f/KP),d);}q[12]=back<KP*.25f;}
 fwrite(Q,4,(size_t)nG*13,f);free(Q);fprintf(stderr,"air %.0fs\n",omp_get_wtime()-t0);}
 size_t A=(size_t)S*S;float*D=calloc(A*12,4),*I=calloc(A*12,4);int*pid=malloc(A*4);memset(pid,-1,A*4);unsigned char*ok=calloc(A,1);
#pragma omp parallel for schedule(dynamic,2048)
 for(int x=0;x<nX;x++){float*q=TX+6*(size_t)x;V n=nz(v3(q[3],q[4],q[5])),p=add(v3(q[0],q[1],q[2]),mul(n,.002f));size_t at=TI[2*(size_t)x];pid[at]=TI[2*(size_t)x+1];R r={x*7919ULL+12345};rnd(&r);rnd(&r);float*d=D+12*at,*in=I+12*at;V dr;
  for(int i=0;i<nL;i++){float w=est(LG+LS*i,p,n,1);if(w<.0015f)continue;int m=w>1.f?14:w>.2f?8:w>.03f?4:1;float b[6]={0};for(int k=0;k<m;k++){V c=lray(p,n,i,&r,&dr,1);put(b,c,dr);}int g=LG[LS*i+16]<.5f?0:6;for(int k=0;k<6;k++)d[g+k]+=b[k]/m;}
  V ta,tb;basis(n,&ta,&tb);int back=0;for(int k=0;k<K;k++){float u=(k+rnd(&r))/K,ph=6.28318f*rnd(&r),s=sqrtf(u);V dir=nz(add(add(mul(ta,cosf(ph)*s),mul(tb,sinf(ph)*s)),mul(n,sqrtf(1-u)))),M=v3(0,0,0),F=v3(0,0,0);path(p,dir,&r,&M,&F,&back,4);put(in,mul(M,3.14159f/K),dir);put(in+6,mul(F,3.14159f/K),dir);}
  ok[at]=back<K*.34f;if((x&0xfffff)==0)fprintf(stderr,"%.0f%% %.0fs\n",100.*x/nX,omp_get_wtime()-t0);}
 fprintf(stderr,"traced %.0fs\n",omp_get_wtime()-t0);
 // smooth the indirect part inside each patch, then combine
 float*Q=calloc(A*12,4);int rad=K>=40?2:4;float sg=K>=40?1.4f:2.6f;
#pragma omp parallel for schedule(dynamic,8)
 for(int y=0;y<S;y++)for(int x=0;x<S;x++){size_t a=(size_t)y*S+x;if(pid[a]<0||!ok[a])continue;float w=0,s[12]={0};for(int j=-rad;j<=rad;j++)for(int i=-rad;i<=rad;i++){int X=x+i,Y=y+j;if(X<0||Y<0||X>=S||Y>=S)continue;size_t b=(size_t)Y*S+X;if(pid[b]!=pid[a]||!ok[b])continue;float g=expf(-(i*i+j*j)/(2*sg*sg));w+=g;for(int k=0;k<12;k++)s[k]+=g*I[b*12+k];}for(int k=0;k<12;k++)Q[a*12+k]=D[a*12+k]+s[k]/w;}
 for(int it=0;it<24;it++){unsigned char*o2=malloc(A);memcpy(o2,ok,A);
#pragma omp parallel for
  for(int y=0;y<S;y++)for(int x=0;x<S;x++){size_t a=(size_t)y*S+x;if(ok[a])continue;float w=0,s[12]={0};for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){int X=x+i,Y=y+j;if(X<0||Y<0||X>=S||Y>=S)continue;size_t b=(size_t)Y*S+X;if(!ok[b])continue;if(pid[a]>=0&&pid[b]>=0&&pid[b]!=pid[a])continue;if(pid[a]<0&&it>3)continue;w+=1;for(int k=0;k<12;k++)s[k]+=Q[b*12+k];}if(w>0){for(int k=0;k<12;k++)Q[a*12+k]=s[k]/w;o2[a]=1;}}
  memcpy(ok,o2,A);free(o2);}
 fwrite(Q,4,A*12,f);fclose(f);fprintf(stderr,"done %.0fs\n",omp_get_wtime()-t0);return 0;}
