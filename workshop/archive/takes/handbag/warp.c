/* Draws triangles of a picture, moved. tex: th x tw x 4 (r,g,b,alpha as floats), out: h x w x 4, z: h x w (nearer = larger). */
#include <math.h>
static float at(const float*t,int tw,int th,float x,float y,int c){
  x-=.5f;y-=.5f;int x0=(int)floorf(x),y0=(int)floorf(y);float fx=x-x0,fy=y-y0;
#define P(i,j) t[(((j)<0?0:(j)>=th?th-1:(j))*tw+((i)<0?0:(i)>=tw?tw-1:(i)))*4+c]
  return (P(x0,y0)*(1-fx)+P(x0+1,y0)*fx)*(1-fy)+(P(x0,y0+1)*(1-fx)+P(x0+1,y0+1)*fx)*fy;
}
void warp(int nt,const int*tri,const float*src,const float*dst,const float*vz,int tw,int th,const float*tex,int w,int h,float*out,float*z){
  for(int i=0;i<nt;i++){const int*t=tri+3*i;const float*a=dst+2*t[0],*b=dst+2*t[1],*c=dst+2*t[2];
    float d=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]);if(fabsf(d)<1e-6f)continue;
    int x0=(int)floorf(fminf(a[0],fminf(b[0],c[0]))-.5f),x1=(int)ceilf(fmaxf(a[0],fmaxf(b[0],c[0]))),y0=(int)floorf(fminf(a[1],fminf(b[1],c[1]))-.5f),y1=(int)ceilf(fmaxf(a[1],fmaxf(b[1],c[1])));
    if(x0<0)x0=0;if(y0<0)y0=0;if(x1>=w)x1=w-1;if(y1>=h)y1=h-1;
    for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){float X=x+.5f-a[0],Y=y+.5f-a[1];
      float v=(X*(c[1]-a[1])-(c[0]-a[0])*Y)/d,q=((b[0]-a[0])*Y-X*(b[1]-a[1]))/d,u=1-v-q;if(u<-1e-4f||v<-1e-4f||q<-1e-4f)continue;
      float zz=u*vz[t[0]]+v*vz[t[1]]+q*vz[t[2]];int k=y*w+x;if(zz<z[k])continue;
      const float*s0=src+2*t[0],*s1=src+2*t[1],*s2=src+2*t[2];float sx=u*s0[0]+v*s1[0]+q*s2[0],sy=u*s0[1]+v*s1[1]+q*s2[1];
      float al=at(tex,tw,th,sx,sy,3);if(al<.02f)continue;z[k]=zz;for(int j=0;j<3;j++)out[4*k+j]=at(tex,tw,th,sx,sy,j);out[4*k+3]=al;}}
}
