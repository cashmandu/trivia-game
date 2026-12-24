"""python who.py <repo> <who> <out.png> [scale]: every picture of someone, first frame of strips (and the middle one), standing on one line."""
import sys,glob,os,json,re
from PIL import Image,ImageDraw
import numpy as np
repo,who,out=sys.argv[1:4]; sc=int(sys.argv[4]) if len(sys.argv)>4 else 2; pat=sys.argv[5] if len(sys.argv)>5 else None
F={}
for s in glob.glob(repo+'/scenarios/*/stage.json'):
    for m in re.finditer(r'"art":\s*"art/([^"]+)\.png",\s*"frames":\s*(\d+)',open(s).read()): F[m[1]]=int(m[2])
A=repo+'/scenarios/gala/art/'; fs=sorted(f for f in os.listdir(A) if (f==who+'.png' or f.startswith(who+'-')) and (not pat or re.search(pat,f))); fs.sort(key=lambda f:f!=who+'.png')
cells=[]
for f in fs:
    i=Image.open(A+f).convert('RGBA'); n=F.get(f[:-4],1); w=i.width//n
    for k in ([0] if n==1 else [0,n//2] if n>4 else [0]):
        c=i.crop((k*w,0,(k+1)*w,i.height)); b=c.getbbox() or (0,0,1,1); cells.append((f[len(who):-4].strip('-') or 'STAND',c.crop((b[0],0,b[2],c.height)),c.height))
H=max(h for *_,h in cells); rows=[[]]; x=0
for t,c,h in cells:
    if x+c.width+8>1900//sc: rows.append([]); x=0
    rows[-1].append((t,c,x)); x+=c.width+8
im=Image.new('RGB',(1900,(H*sc+14)*len(rows)),(92,100,112)); d=ImageDraw.Draw(im)
for r,row in enumerate(rows):
    for t,c,x in row:
        q=c.resize((c.width*sc,c.height*sc),0); im.paste(q,(x*sc,r*(H*sc+14)+12+(H-c.height)*sc),q); d.text((x*sc,r*(H*sc+14)),t[:max(6,c.width*sc//6)],fill='white')
im.save(out); print(len(cells),im.size)
