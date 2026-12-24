"""Puts the new movement frames into a copy of the game: python wire27.py <repo>"""
import sys,re,shutil,os
repo=sys.argv[1]; A=repo+'/scenarios/gala/art/'; M='/tmp/new26/made/'
STRIDE=['concierge-cross','dealer-cross','captain-cross','valet-cross','buyer-cross','dealer-leave','captain-leave','buyer-leave','buyer-away','delegation-sweden-leaving']
POSES=['guard-palm','admirer-curious','dealer-explain','dealer-bow','curator-grip','captain-radio','captain-raise']
p=repo+'/scenarios/gala/stage.json'; s=open(p).read(); L=s.split('\n')
for n in STRIDE: shutil.copy(M+n+'.png',A+n+'.png')
for n in ('concierge-talk','buyer-talk','captain-walk')+tuple('delegation-%s-walk'%c for c in('sweden','finland','denmark','norway')): shutil.copy(M+n+'.png',A+n+'.png')
for n in POSES: shutil.copy(M+n+'.png',A+n+'-talk.png')
from PIL import Image
i=Image.open(M+'guard-palm.png'); i.crop((i.width//2,0,i.width,i.height)).save(A+'guard-palm.png')  # quiet, his mouth is shut
for n in os.listdir(M):
    if n.endswith('-blink.png'): shutil.copy(M+n,A+n)
out=[]
for l in L:
    for n in STRIDE: l=re.sub(r'"(cross|leave)": "art/%s\.png"'%n,r'"\1": {"art": "art/%s.png", "frames": 4, "steps": 2}'%n,l)
    for n in POSES: l=re.sub(r'"(\w+)": "art/%s\.png"'%n,r'"\1": {"art": "art/%s.png", "talk": {"art": "art/%s-talk.png", "frames": 2, "framesPerSecond": 5}}'%(n,n),l)
    l=re.sub(r'"talk": "art/(concierge|buyer)-talk\.png"',r'"talk": {"art": "art/\1-talk.png", "frames": 2, "framesPerSecond": 5}',l)
    l=re.sub(r'(-(?:walk|run|cross)\.png", "frames": 2), "framesPerSecond": \d+',r'\1, "steps": 2',l)
    if '"captain": {"label": "Captain"' in l: l=l.replace('"looks": {','"looks": {"walk": {"art": "art/captain-walk.png", "frames": 4, "steps": 2}, ',1)
    m=re.search(r'"art": "art/delegation-(sweden|finland|denmark|norway)\.png"',l)
    if m: l=l.replace(m.group(0),m.group(0)+', "looks": {"walk": {"art": "art/delegation-%s-walk.png", "frames": 4, "steps": 2}}'%m.group(1))
    if '"art": "art/delegation-sweden-leaving.png"' in l: l=l.replace('"art": "art/delegation-sweden-leaving.png"','"art": "art/delegation-sweden-leaving.png", "frames": 4, "steps": 2')
    for w,f in(('concierge','concierge'),('dealer','dealer'),('admirer','admirer'),('guard','guard'),('captain','captain'),('valet','valet'),('buyer-grip','buyer')):
        if re.search(r'"art": "art/%s\.png", "looks"'%w,l): l=l.replace('"art": "art/%s.png", '%w,'"art": "art/%s.png", "blink": "art/%s-blink.png", '%(w,f),1)
    out.append(l)
open(p,'w').write('\n'.join(out)); print(sum(a!=b for a,b in zip(L,out)),'lines changed')
