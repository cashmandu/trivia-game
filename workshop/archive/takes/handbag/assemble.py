"""Joins the dog, the baroness, the bag and the leash into one take, and writes my part of the new version."""
import json,shutil,os,glob,numpy as np
from plan import *
J=lambda n:json.load(open(n)); dog,lady,bag,things=J('out/dog.json'),J('out/lady.json'),J('out/bag.json'),J('out/bag-things.json')
COUNT=len(lady['at']); r=lambda v,n=3:[round(float(x),n) for x in v]
# ---- the leash: points joined by equal lengths, falling, dragging, held at the collar and until LET at her hand
collar=np.array([dog['collar'][min(t,len(dog['collar'])-1)] for t in range(COUNT)],float); hand=np.array(lady['hand'],float); LET=47
far=max(np.linalg.norm(collar[t]-hand[t]) for t in range(6,LET)); print('leash',round(far,2),[round(float(np.linalg.norm(collar[t]-hand[t])),2) for t in range(0,LET,3)])
N=15; LEN=far*1.01; seg=LEN/(N-1); P=np.linspace(collar[0],hand[0],N)+np.array([0,-1,0])*np.sin(np.linspace(0,np.pi,N))[:,None]*.2; Q=P.copy(); SUB=16; dt=1/12/SUB; lines=[]
def ground(p): return np.where(p[:,0]<-63.0,1.012,np.where((p[:,0]<-62.05)&(abs(p[:,2]-16.25)<.82),np.interp(p[:,0],[-63,-62.05],[.8,.2]),.012))
for t in range(-12,COUNT):
    a,b=max(t,0),max(t+1,0); b=min(b,COUNT-1)
    if t>=0: lines.append(P.copy())
    for s in range(SUB):
        k=(s+1)/SUB; c=collar[a]+(collar[b]-collar[a])*k; h=hand[a]+(hand[b]-hand[a])*k; held=t<LET
        V=(P-Q)*.995; Q=P.copy(); P=P+V+np.array([0,-9.81,0])*dt*dt
        for _ in range(30):
            P[0]=c
            if held: P[-1]=h
            d=P[1:]-P[:-1]; l=np.maximum(np.linalg.norm(d,axis=1),1e-6); off=(d*((l-seg)/l*.5)[:,None])
            for o in(0,1): i=np.arange(o,N-1,2); d=P[i+1]-P[i]; l=np.maximum(np.linalg.norm(d,axis=1),1e-6)[:,None]; e=d*(l-seg)/l*.5; P[i]+=e; P[i+1]-=e
        P[0]=c; g=ground(P); low=P[:,1]<g; step=low&(g-P[:,1]>.3); P[low&~step,1]=g[low&~step]; Q[low]=P[low]-(P[low]-Q[low])*np.array([.8,0,.8])
        P[step,0]=np.maximum(P[step,0],-62.95)
lines=np.array(lines); 
from tight import tight
os.makedirs('out/tight',exist_ok=True)
lady['at'],lady['picture'],lady['strip']=tight('out/lady.png',lady,lady['strip'],'out/tight/lady.png',foot=168,trim=46)
dog['at'],dog['picture'],dog['strip']=tight('out/dog.png',dog,dog['strip'],'out/tight/dog.png')
act={}
act['dog']={'at':[r(v) for v in dog['at']],'picture':dog['picture'],'yaw':[round(float(v),1) for v in dog['yaw']],'shown':[int(v) for v in dog['shown']]}
END_=COUNT-1
act['baroness']={'at':[r(v) for v in lady['at']],'picture':lady['picture'],'yaw':lady['yaw'],'shown':[1]*(COUNT-1)+[0]}
act['leash']={'at':[r(l[0]) for l in lines],'line':[[r(p-l[0]) for p in l] for l in lines],'shown':[int(dog['shown'][min(t,len(dog['shown'])-1)]) for t in range(COUNT)]}
for k,v in bag['things'].items(): act[k]=v
if 'torn bag' in act:
    a=act['torn bag']; a['shown']=[int(s and dog['shown'][min(a['from']+i,len(dog['shown'])-1)]) for i,s in enumerate(a['shown'])]
for k,a in act.items():
    if k.startswith(('tissue','gold bit')): a['shown']=[int(v and a['from']+i<150) for i,v in enumerate(a['shown'])]     # swept away while nobody looks
if 'torn handles' in act: act['torn handles']['shown'][-1]=0
marks={'drag':[0,GRAB-1],'fight':[GRAB,SAT],'escape':[SAT+1,run-1] if (run:=OUT) else 0,'chase':[OUT,COUNT-1]}
take={'framesPerSecond':12,'count':COUNT,'marks':marks,'things':act}
PART='part'; shutil.rmtree(PART,ignore_errors=True)
for d in('art','models','takes','audio'): os.makedirs(f'{PART}/{d}')
json.dump(take,open(f'{PART}/takes/dog-steals-the-handbag.json','w'),separators=(',',':'))
shutil.copy('out/tight/dog.png',f'{PART}/art/great-dane.png'); shutil.copy('out/tight/lady.png',f'{PART}/art/baroness-take.png')
for f in glob.glob('out/talk/*.png'): shutil.copy(f,f'{PART}/art/')     # her pictures for the small talk (talkart.py)
G='WORK/build/old/gala-handbag/models/'
for f in glob.glob(G+'*'):
    if os.path.basename(f).startswith(('handbag','bag-stand','tissue','gold-')): shutil.copy(f,f'{PART}/models/')
strip=lambda s,art:{'art':art,'frames':s['frames'],'rows':s['rows'],'size':[round(v,4) for v in s['size']]}
ls=strip(lady['strip'],'art/baroness-take.png'); ds=strip(dog['strip'],'art/great-dane.png')
new={'dog':{'label':'Dog','shape':'card','at':act['dog']['at'][0],'size':ds['size'],'color':'#6b6664','strip':ds,'hidden':True},
 'baroness':{'label':'Baroness','shape':'card','at':act['baroness']['at'][0],'size':ls['size'],'color':'#ff8a78','strip':ls,'hidden':True},
 'leash':{'label':'Leash','shape':'model','at':act['leash']['at'][0],'size':[1,1,1],'color':'#7a2a22','rope':.012,'hidden':True}}
json.dump({'new':new,'things':things},open('out/entries.json','w'),indent=1)
print(COUNT,os.path.getsize(f'{PART}/takes/dog-steals-the-handbag.json')//1024,'KB'); print('leash end', [round(float(l[:,1].min()),2) for l in lines[::12]])
