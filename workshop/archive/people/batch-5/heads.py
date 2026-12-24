"""python heads.py <repo> <who> <out.png> [scale] [rows]: heads and chests of every picture of someone, enlarged."""
import sys,glob,os,re,numpy as np
from PIL import Image,ImageDraw
repo,who,out=sys.argv[1:4]; sc=int(sys.argv[4]) if len(sys.argv)>4 else 5; HH=int(sys.argv[5]) if len(sys.argv)>5 else 46; F={}
for s in glob.glob(repo+'/scenarios/*/stage.json'):
    for m in re.finditer(r'"art":\s*"art/([^"]+)\.png",\s*"frames":\s*(\d+)',open(s).read()): F[m[1]]=int(m[2])
A=repo+'/scenarios/gala/art/'; fs=sorted((f for f in os.listdir(A) if (f==who+'.png' or f.startswith(who+'-')) and not re.search('palms?-only|fist|file',f)),key=lambda f:(f!=who+'.png',f)); cells=[]; W=44
for f in fs:
    i=Image.open(A+f).convert('RGBA'); n=F.get(f[:-4],1); w=i.width//n; c=i.crop((0,0,w,i.height)); a=np.array(c)[...,3]>127
    top=np.flatnonzero(a.sum(1)>6); 
    if not len(top): continue
    # the head: the topmost blob wide enough
    t=top[0]; xs=np.flatnonzero(a[t:t+12].any(0)); m=int(np.median(xs)); q=Image.new('RGBA',(W,HH)); q.paste(c.crop((m-W//2,t-2,m+W//2,t-2+HH))); cells.append((f[len(who):-4].strip('-') or 'STAND',q))
per=1900//(W*sc); rows=-(-len(cells)//per); im=Image.new('RGB',(per*W*sc,rows*(HH*sc+12)),(92,100,112)); d=ImageDraw.Draw(im)
for k,(t,q) in enumerate(cells):
    x,y=k%per*W*sc,k//per*(HH*sc+12); g=q.resize((W*sc,HH*sc),0); im.paste(g,(x,y+12),g); d.text((x+2,y),t,fill='white')
im.save(out); print(len(cells),im.size)
