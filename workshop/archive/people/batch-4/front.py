"""Steps toward us, sixteen pictures from the two there are: each foot lifts and lands in its own time, the body is highest over the standing leg and leans over it, the arms follow late."""
from tw import *
from math import cos,pi
OUT='/tmp/w/made/'
def moved(j,dx,dy): return {k:(v if k=='legs' else tuple(tuple(np.add(q,(dx,dy))) for q in v) if k in 'LR' else tuple(np.add(v,(dx,dy)))) for k,v in j.items()}
def walk(name,n=16,up=2.2,over=1.6,late=.07):
    a,b=Pic(name+'#0'),Pic(name+'#1'); la,lb=a.j['legs'],b.j['legs']; hi=[0 if la[i][3][1]<lb[i][3][1] else 1 for i in(0,1)]; assert hi[0]!=hi[1],hi; out=[]
    low=max(max(l[3][1] for l in la),max(l[3][1] for l in lb))
    for k in range(n):
        p=k/n; c=cos(2*pi*p); w=.5-.5*c; wa=.5-.5*cos(2*pi*(p-late)); m=a if w<.5 else b
        j=mix(a.j,b.j,w,arm=wa); legs=[]; use={}
        for i in(0,1):
            lift=max(0,c if hi[i]==0 else -c)**.8; A,B=(la[i],lb[i]) if hi[i]==0 else (lb[i],la[i])   # A lifted, B standing
            l=[mixpt(B[q],A[q],lift) for q in range(4)]; legs.append(tuple(l)); src=(a if hi[i]==0 else b) if lift>.35 else (b if hi[i]==0 else a)
            for q in(0,1,2): use[20+i*3+q]=src
        j=moved(j,(over*c if hi[0]==0 else -over*c),-up*abs(c)**1.5); j['legs']=tuple(((legs[i][0][0]+(over*c if hi[0]==0 else -over*c)*.6,legs[i][0][1]-up*abs(c)**1.5),)+legs[i][1:] for i in(0,1))
        out.append(draw(m,j,use={0:m,1:m,**use}))
    return out
def save(fs,name): os.makedirs(OUT,exist_ok=True); Image.fromarray(np.concatenate(fs,1)).save(OUT+name+'.png')
import os
if __name__=='__main__':
    rows=[]
    for n in('admirer-walk','valet-run','curator-walk','guard-walk'):
        f=walk(n); save(f,n); rows.append(f[::2])
    show(rows,'f0.png',2)
