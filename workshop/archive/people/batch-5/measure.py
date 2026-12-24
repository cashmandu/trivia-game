"""How much of someone changes from one picture to the next, in the art itself and on the feed."""
import json,sys,numpy as np
from PIL import Image
def art(repo):
    s=json.load(open(repo+'/scenarios/gala/stage.json')); out={}
    def walk(o,k=None):
        if isinstance(o,dict):
            if isinstance(o.get('art'),str) and ('talk' in o['art'] or 'speaking' in o['art']) and o.get('frames'): out[o['art']]=(o['frames'],o['framesPerSecond'])
            for v in o.values(): walk(v)
        elif isinstance(o,list): [walk(v) for v in o]
    walk(s); return out
for repo in sys.argv[1:]:
    tot=[];print(repo)
    for a,(n,f) in sorted(art(repo).items()):
        i=np.array(Image.open(f'{repo}/scenarios/gala/{a}').convert('RGBA')).astype(int); w=i.shape[1]//n; fr=[i[:,k*w:(k+1)*w] for k in range(n)]
        body=(fr[0][...,3]>127).sum(); ch=[(u!=v).any(2).sum() for u,v in zip(fr,fr[1:]+fr[:1])]; edge=[((u[...,3]>127)!=(v[...,3]>127)).sum() for u,v in zip(fr,fr[1:]+fr[:1])]
        tot.append((np.mean(ch)/body*100,np.max(ch),np.mean(edge))); print('  %-34s %d fps, body %d px, changed per picture mean %.0f (%.1f%%) most %d, outline %.0f'%(a[4:-4],f,body,np.mean(ch),np.mean(ch)/body*100,max(ch),np.mean(edge)))
    print('  ALL mean %.1f%%, most %d px, outline %.0f px'%(np.mean([t[0] for t in tot]),max(t[1] for t in tot),np.mean([t[2] for t in tot])))
