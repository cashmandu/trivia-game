/* The skirt of a gown seen from the side: a front edge and a back edge of points, hung from the hips, held together by the
   cloth between them. Gravity, air, the legs inside, the floor. Metres and seconds; x is the way she faces, y up.
   gcc -O3 -ffast-math -shared -fPIC cloth.c -o cloth.so -lm */
#include <math.h>
typedef struct{double x,y;} P;
static double cl(double v,double a,double b){return v<a?a:v>b?b:v;}
/* no longer than most, no shorter than least, w: how freely each end moves */
static void hold(P*a,P*b,double wa,double wb,double least,double most,double soft){
  double dx=b->x-a->x,dy=b->y-a->y,l=sqrt(dx*dx+dy*dy)+1e-9,want=l>most?most:l<least?least+(l-least)*(1-soft):l; if(want==l||wa+wb==0) return;
  double k=(l-want)/l/(wa+wb); a->x+=dx*k*wa;a->y+=dy*k*wa;b->x-=dx*k*wb;b->y-=dy*k*wb;}
/* where cloth lies when it hangs still: down from the hip, over whatever sticks out on its side (side 1: the front), and
   straight down from there. g: the points of the cloth, n: which way is out */
static void rests(const P*J,P top,const double*len,int rows,int side,const double*rad,P*g,P*n){
  P at=top,d={0,-1}; int used[4]={0,0,0,0},first=1; double left=0,go=0,done=0,pos=0; for(int i=1;i<rows-1;i++)left+=len[i];
  for(int r=2;r<rows;r++){ pos+=len[r-1];
    while(first||pos-done>go+1e-9){ if(!first){at.x+=d.x*go;at.y+=d.y*go;done+=go;} first=0;
      double best=0; int pick=-1; P bd={0,-1}; double bl=1e9;
      for(int i=0;i<4;i++) if(!used[i]){ const P*j=J+(i/2)*3+1+i%2; double R=rad[1+i%2],x=j->x+side*R-at.x,y=j->y-at.y,l=sqrt(x*x+y*y)+1e-9,an=atan2(x*side,-y); if(l>left-done+R) continue;
        if(an>best&&an<2.4){best=an;pick=i;bd.x=x/l;bd.y=y/l;bl=l;} }
      if(pick<0){d.x=0;d.y=-1;go=1e9;} else {used[pick]=1;d=bd;go=bl;} }
    double k=pos-done; g[r].x=at.x+d.x*k; g[r].y=at.y+d.y*k; n[r].x=-d.y*side; n[r].y=d.x*side; }
 }
/* pins: T x 2 x 4: front and back of rows 0 and 1. joints: T x 6 x 2: hip knee ankle of the near and the far leg. ground: T. rest: front,back: rows x 2 in the picture.
   out: T x 2 x rows x 2 */
void cloth(int T,int rows,const double*pins,const double*joints,const double*ground,const double*rest,double*out,int steps,int settle,double fps,const double*radii,const double*tune){
  P p[2][64],q[2][64]; double lf[2][64],w[64],d1[64],d2[64],u15[64],far[2][64]; /* far: how far down the cloth it is from the hip */ const P*R=(const P*)rest; const P*F=R,*B=R+rows; double dt=1/fps/steps;
  #define D(a,b) sqrt(((a).x-(b).x)*((a).x-(b).x)+((a).y-(b).y)*((a).y-(b).y))
  for(int r=0;r<rows;r++){u15[r]=pow((double)r/(rows-1),1.3);w[r]=D(F[r],B[r]); if(r<rows-1){lf[0][r]=D(F[r],F[r+1]);lf[1][r]=D(B[r],B[r+1]);d1[r]=D(F[r],B[r+1]);d2[r]=D(B[r],F[r+1]);}}
  for(int c=0;c<2;c++){far[c][0]=0;for(int r=1;r<rows;r++)far[c][r]=far[c][r-1]+lf[c][r-1];}
  const P*pin=(const P*)pins,*jo=(const P*)joints; P m0={(pin[0].x+pin[2].x)/2,(pin[0].y+pin[2].y)/2}, c0={(F[0].x+B[0].x)/2,(F[0].y+B[0].y)/2};
  for(int r=0;r<rows;r++){p[0][r].x=m0.x+F[r].x-c0.x;p[0][r].y=ground[0]+B[rows-1].y-F[r].y;p[1][r].x=m0.x+B[r].x-c0.x;p[1][r].y=ground[0]+B[rows-1].y-B[r].y;}
  for(int s=0;s<2;s++)for(int r=0;r<rows;r++)q[s][r]=p[s][r];
  double drag=tune[0],wide=tune[1],thin=tune[2],slip=tune[3],free=tune[4];
  for(int t=-settle;t<T;t++){
    int a=t<0?0:t>0?t-1:0,b=t<0?0:t;
    for(int s=1;s<=steps;s++){ double k=(double)s/steps,g=ground[a]+(ground[b]-ground[a])*k; P J[6],N[4];double lift=0,tilt=0;
      for(int i=0;i<6;i++){J[i].x=jo[a*6+i].x+(jo[b*6+i].x-jo[a*6+i].x)*k;J[i].y=jo[a*6+i].y+(jo[b*6+i].y-jo[a*6+i].y)*k;}
      /* before the first picture she stands, and then takes her first pose */
      if(t<0){double u=cl((t+settle+k)/(settle*.6),0,1);u=u*u*(3-2*u);double hx=J[0].x,hy=J[0].y,th=D(J[0],J[1]),sh=D(J[1],J[2]);double up=(g+th+sh+.04-hy)*(1-u);if(up<0)up=0;lift=up;for(int l=0;l<2;l++){P h=J[l*3],kn=J[l*3+1],an=J[l*3+2];h.y+=up;
        double a1=atan2(kn.x-h.x,h.y-up-kn.y)*u,a2=atan2(an.x-kn.x,kn.y-an.y)*u;J[l*3]=h;J[l*3+1].x=h.x+sin(a1)*th;J[l*3+1].y=h.y-cos(a1)*th;J[l*3+2].x=J[l*3+1].x+sin(a2)*sh;J[l*3+2].y=J[l*3+1].y-cos(a2)*sh;}tilt=1-u;}else lift=tilt=0;
      for(int i=0;i<4;i++){N[i].x=pin[a*4+i].x+(pin[b*4+i].x-pin[a*4+i].x)*k;N[i].y=pin[a*4+i].y+(pin[b*4+i].y-pin[a*4+i].y)*k;}
      if(t<0){double hx=J[0].x,hy=J[0].y;for(int i=0;i<4;i++){const P*e=i<2?F+i:B+i-2;double sx=hx+e->x-c0.x,sy=hy-(e->y-F[0].y)+.02;N[i].x+=(sx-N[i].x)*tilt;N[i].y+=(sy-N[i].y)*tilt;}}
      for(int c=0;c<2;c++)for(int r=2;r<rows;r++){P o=p[c][r];double f=exp(-drag*dt);p[c][r].x+=(o.x-q[c][r].x)*f;p[c][r].y+=(o.y-q[c][r].y)*f-9.81*dt*dt;q[c][r]=o;}
      P H[2][64],U[2][64]; for(int c=0;c<2;c++){rests(J,N[c*2+1],lf[c],rows,c?-1:1,radii,H[c],U[c]);
        H[c][1]=N[c*2+1]; for(int i=0;i<10;i++){P was=H[c][1];for(int r=2;r<rows-1;r++){P me=H[c][r];H[c][r].x=(was.x+H[c][r+1].x)*.25+me.x*.5;H[c][r].y=(was.y+H[c][r+1].y)*.25+me.y*.5;was=me;}}      /* cloth rounds a knee */
        for(int r=2;r<rows-1;r++){double x=H[c][r+1].x-H[c][r-1].x,y=H[c][r+1].y-H[c][r-1].y,l=sqrt(x*x+y*y)+1e-9,o=c?-1:1;U[c][r].x=-y/l*o;U[c][r].y=x/l*o;}}
      for(int it=0;it<24;it++){
        p[0][0]=N[0];p[0][1]=N[1];p[1][0]=N[2];p[1][1]=N[3];
        for(int c=0;c<2;c++)for(int r=0;r<rows-1;r++)hold(&p[c][r],&p[c][r+1],r<2?0:1,r+1<2?0:1,lf[c][r]*.6,lf[c][r],.2);
        for(int r=2;r<rows;r++){hold(&p[0][r],&p[1][r],1,1,w[r]*thin,w[r]*(1.05+wide*u15[r]),.25);}
        for(int r=0;r<rows-1;r++){hold(&p[0][r],&p[1][r+1],r<2?0:1,r+1<2?0:1,0,d1[r]*(1.05+wide*u15[r]),1);hold(&p[1][r],&p[0][r+1],r<2?0:1,r+1<2?0:1,0,d2[r]*(1.05+wide*u15[r]),1);}
        /* cloth does not fold sharply */
        for(int c=0;c<2;c++)for(int r=1;r<rows-1;r++){double mx=(p[c][r-1].x+p[c][r+1].x)/2-p[c][r].x,my=(p[c][r-1].y+p[c][r+1].y)/2-p[c][r].y,e=.06; if(r>1){p[c][r].x+=mx*e;p[c][r].y+=my*e;} if(r+1>1){p[c][r+1].x-=mx*e*.5;p[c][r+1].y-=my*e*.5;} if(r-1>1){p[c][r-1].x-=mx*e*.5;p[c][r-1].y-=my*e*.5;}}
        for(int c=0;c<2;c++)for(int r=2;r<rows;r++){ double ex=p[c][r].x-H[c][r].x,ey=p[c][r].y-H[c][r].y,d=ex*U[c][r].x+ey*U[c][r].y;
          if(d<0){p[c][r].x-=U[c][r].x*d;p[c][r].y-=U[c][r].y*d;ex-=U[c][r].x*d;ey-=U[c][r].y*d;}
          double e=sqrt(ex*ex+ey*ey),m=.04+free*r/rows; if(e>m){p[c][r].x-=ex*(1-m/e);p[c][r].y-=ey*(1-m/e);}
          double fl=g-.012; if(p[c][r].y<fl){double pen=fl-p[c][r].y;p[c][r].y=fl;double mv=p[c][r].x-q[c][r].x,m=slip*pen+2e-5;p[c][r].x-=fabs(mv)<m?mv:(mv>0?m:-m);}}
      }
      /* never faster than a hand can throw it */
      for(int c=0;c<2;c++)for(int r=2;r<rows;r++){double vx=p[c][r].x-q[c][r].x,vy=p[c][r].y-q[c][r].y,v=sqrt(vx*vx+vy*vy),m=5*dt; if(v>m){q[c][r].x=p[c][r].x-vx*m/v;q[c][r].y=p[c][r].y-vy*m/v;}}
    }
    if(t>=0)for(int c=0;c<2;c++)for(int r=0;r<rows;r++)((P*)out)[(t*2+c)*rows+r]=p[c][r];
  }}
