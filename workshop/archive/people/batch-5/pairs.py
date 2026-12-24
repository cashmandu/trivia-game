"""Pairs of pictures that follow each other on one person, standing: base -> pose/gesture/blink."""
import json,sys,numpy as np,re
from PIL import Image
def first(repo,l):
    p=l if isinstance(l,str) else l['art']; i=np.array(Image.open(f'{repo}/scenarios/gala/{p}').convert('RGBA')); n=1 if isinstance(l,str) else l.get('frames',1); return p,i[:,:i.shape[1]//n]
MOVE={'walk','cross','leave','run','lookBack'}
def pairs(repo):
    s=json.load(open(repo+'/scenarios/gala/stage.json')); out={}
    def add(base,l,kind):
        if isinstance(base,str) and base!=(l if isinstance(l,str) else l['art']): out[(base,(l if isinstance(l,str) else l['art']))]=(l,kind)
    def person(t):
        b=t['art']
        for k,l in t.get('looks',{}).items():
            if k not in MOVE:
                add(b,l,k)
                if isinstance(l,dict) and l.get('talk'): add(l['art'],l['talk'],k+' talk')
        vs={'front':t,**{k:(v if isinstance(v,dict) else {'art':v}) for k,v in t.get('views',{}).items()}}
        for k,v in vs.items():
            if v.get('blink'): add(v['art'],v['blink'],'blink')
            if k!='front':
                for q,l in (v.get('looks')or{}).items(): add(v['art'],l,q)
        for g in t.get('gestures',[]):
            if g['view'] in vs: 
                for a,_ in g['steps']: add(vs[g['view']]['art'],a,'gesture')
    def walk(o):
        if isinstance(o,dict):
            if 'art' in o and not str(o['art']).startswith('shared') and ('looks' in o or 'views' in o or 'gestures' in o): person(o)
            else: [walk(v) for v in o.values()]
        elif isinstance(o,list): [walk(v) for v in o]
    walk(s); return out
def diff(a,b):
    A,B=a.astype(int),b.astype(int); oa,ob=A[...,3]>127,B[...,3]>127; c=abs(A[...,:3]-B[...,:3]).max(2)
    return (oa!=ob)|(oa&ob&(c>0)), oa!=ob, oa&ob&(c>40)
if __name__=='__main__':
    seen=set()
    for (b,p),(l,k) in sorted(pairs(sys.argv[1]).items()):
        fam=re.sub(r'(guest-(man|woman)|bidder)-\d+(-[a-e])?',r'\1',p)
        if 'guest-' in p or 'bidder' in p:
            if (fam in seen and 'speaking' not in p) : continue
            seen.add(fam)
        _,x=first(sys.argv[1],b); _,y=first(sys.argv[1],l)
        if x.shape!=y.shape: print(b[4:],p[4:],'size',x.shape,y.shape); continue
        d,e,f=diff(x,y); h=x.shape[0]; body=(x[...,3]>127).sum(); w=int(h*.5)
        print('%-28s %-34s %-9s changed %3d%%  outline %4d (legs %3d)  strongly different: above waist %4d, legs %4d of %d'%(b[4:-4],p[4:-4],k,100*d.sum()/body,e.sum(),e[w:].sum(),f[:w].sum(),f[w:].sum(),(x[w:,:,3]>127).sum()))
