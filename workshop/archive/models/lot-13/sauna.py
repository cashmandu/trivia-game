# The Finnish case is a travel sauna: a thermostat behind a flap in its front, its glow, and the steam.
# Models: sauna-flap, sauna-dial, sauna-knob, sauna-ember. Art: sauna-puffs.png, pictures of lumps of steam made from balls. Sounds: made with ffmpeg.
import sys,os,subprocess;sys.path.insert(0,'WORK/chase/gen');from lib import *
P=os.path.dirname(M.rstrip('/'))
B=mat("#a88743",.55,.18,speckle=["#a88743","#ae8d48","#a1803e"],grain=.02);BD=mat("#7a6030",.5,.1);BL=mat("#c9a75c",.7,.25)
f=Model("sauna-flap","The flap over the thermostat of the travel sauna. Shut, it looks like the front of the case.")
f.box("flap",B,-.06,.06,0,.106,-.0015,.0015)
f.box("edge",BD,-.06,.06,0,.003,-.0022,.0022);f.box("edge",BD,-.06,.06,.103,.106,-.0022,.0022);f.box("edge",BD,.057,.06,0,.106,-.0022,.0022)
f.save()
def disc(m,name,mt,r,z,cx=0,cy=0,n=24,**k): # flat, seen from the south
    a=[2*pi*i/n for i in range(n+1)]
    m.add(name,mt,skin=[[[cx+r*math.cos(t),cy+r*math.sin(t),z] for t in a],[[cx,cy,z] for t in a]],facets=True,**k)
def arc(m,name,mt,r0,r1,a0,a1,z,n=5): # degrees clockwise from the top
    ts=[math.radians(90-(a0+(a1-a0)*i/n)) for i in range(n+1)]
    m.add(name,mt,skin=[[[r0*math.cos(t),r0*math.sin(t)+.053,z] for t in ts],[[r1*math.cos(t),r1*math.sin(t)+.053,z] for t in ts]],facets=True)
d=Model("sauna-dial","The thermostat of the travel sauna: a white dial that goes from blue by way of yellow to a lot of red.")
d.box("well",mat("#2b2013"),-.057,.057,.003,.103,-.0005,.0015)
arc(d,"rim",BL,.0455,.0495,0,360,-.0025,24);disc(d,"enamel",mat("#f1ead6",.4),.046,-.0020,cy=.053)
cols=["#3f78c9","#58a7c4","#e8c544","#e58a2c","#d8432a","#c41f1f"]
for i,c in enumerate(cols): arc(d,"heat",mat(c),.031,.043,-130+i*44,-130+i*44+40,-.0035)
d.save()
k=Model("sauna-knob","The knob of the travel sauna, pointing up at its middle.")
k.add("knob",mat("#33261a",.5),tube=[[0,0,-.012,.05],[0,0,-.001,.052]],round=16)
k.box("pointer",mat("#fff3d6",glow=True),-.0035,.0035,.004,.027,-.0145,-.011)
k.save()
e=Model("sauna-ember","The thermostat glows: a ring of red light round its dial.")
n=28
for r0,r1,c in((.0465,.053,"#ff5a2a"),(.0,.012,"#ffb14a")):
    a=[2*pi*i/n for i in range(n+1)]
    if r0: e.add("ring",mat(c,glow=True),skin=[[[r0*math.cos(t),r0*math.sin(t),-.0022] for t in a][::-1],[[r1*math.cos(t),r1*math.sin(t),-.0022] for t in a][::-1]],facets=True)
e.box("back",mat("#7a1a10",glow=True),-.002,.002,.05,.052,-.0012,.0)
e.save()
# --- lumps of steam: balls of a few sizes, lit from above, in five flat tones, no see-through pixels
import numpy as np
from PIL import Image
rng=np.random.default_rng(7);N,F=56,8;im=np.zeros((N,N*F,4),np.uint8)
tones=np.array([[176,184,198],[200,207,217],[221,226,232],[238,240,243],[250,250,250]])
yy,xx=np.mgrid[0:N,0:N]+.5
for q in range(F):
    z=np.full((N,N),-1.);nz=np.zeros((N,N,3))
    for b in range(12):
        r=N*rng.uniform(.15,.26) if b else N*.28
        a,w=rng.uniform(0,2*pi),(N*.5-r-.5)*rng.uniform(.55,1) if b else 0
        cx,cy=N/2+w*math.cos(a),N/2+w*math.sin(a)*.8;cz=rng.uniform(-1,2)
        h=r*r-(xx-cx)**2-(yy-cy)**2;s=np.sqrt(np.maximum(h,0));zz=cz+s+20;ok=(h>0)&(zz>z);z[ok]=zz[ok]
        nz[ok]=np.stack([(xx-cx)/r,(yy-cy)/r,s/r],-1)[ok]
    li=nz@np.array([-.35,-.75,.56]);t=np.clip(((li+.55)/1.5*5).astype(int),0,4)
    im[:,q*N:(q+1)*N,:3]=tones[t];im[:,q*N:(q+1)*N,3]=np.where(z>0,255,0)
os.makedirs(P+'/art',exist_ok=True);Image.fromarray(im).save(P+'/art/sauna-puffs.png')
# --- sounds. A kettle: two reeds close together, and air
A=P+'/audio/'
def ff(out,src,filt,rate='96k'): subprocess.run(['ffmpeg','-v','error','-y',*sum([['-f','lavfi','-i',s] for s in src],[]),'-filter_complex',filt,'-ac','1','-ar','44100','-b:a',rate,A+out],check=True)
def whistle(d,p,v): return f"aevalsrc=exprs='{v}*(sin(2*PI*({p}))+0.45*sin(2*PI*1.026*({p}))+0.12*sin(4*PI*({p})))*(0.88+0.12*sin(2*PI*17*t))':d={d}:s=44100"
noise=lambda d:f"anoisesrc=d={d}:c=pink:a=0.5:s=44100:seed=3"
ff('sauna-kettle.mp3',[whistle(4,"1250*t+95*t*t","0.10*pow(t/4,2)"),noise(4)],"[1]highpass=f=2500,lowpass=f=8000,volume='0.10+0.5*pow(t/4,2)':eval=frame[n];[0][n]amix=2:normalize=0,afade=in:d=0.3,afade=out:st=3.92:d=0.08")
ff('sauna-liftoff.mp3',[whistle(3.6,"2010*t+110*t*t-12*t*t*t","0.085*min(1,t*8)*(1-t/5)"),noise(3.6)],"[1]highpass=f=500,lowpass=f=6500,volume='0.85*exp(-t/2.2)':eval=frame[n];[0][n]amix=2:normalize=0,afade=in:d=0.04,afade=out:st=3:d=0.6")
ff('sauna-runs-out.mp3',[whistle(1.8,"2100*t-420*t*t","0.07*max(0,1-t/1.1)"),noise(1.8)],"[1]highpass=f=900,lowpass=f=6000,volume='0.32*max(0,1-t/1.05)*(0.6+0.4*sin(2*PI*(5*t+3*t*t)))+if(between(t,1.35,1.6),0.4*(1.6-t)/0.25,0)':eval=frame[n];[0][n]amix=2:normalize=0,afade=in:d=0.05")
