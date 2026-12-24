"""python zoom.py out.png scale name[@frame/frames][:x0,y0,x1,y1] ..."""
import sys
from PIL import Image,ImageDraw
A='/tmp/h9/scenarios/gala/art/'
if sys.argv[1]=='-r': A=sys.argv[2]+'/scenarios/gala/art/'; del sys.argv[1:3]
out,sc=sys.argv[1],int(sys.argv[2]); ims=[]
for s in sys.argv[3:]:
    n,_,c=s.partition(':'); n,_,f=n.partition('@'); i=Image.open(A+n+'.png').convert('RGBA')
    if f: k,t=map(int,f.split('/')); w=i.width//t; i=i.crop((k*w,0,k*w+w,i.height))
    if c: i=i.crop(tuple(map(int,c.split(','))))
    else: b=i.getbbox(); i=i.crop((b[0],0,b[2],i.height))
    ims.append((s,i))
rows=[[]]; x=0
for t in ims:
    if x+t[1].width*sc>1900: rows.append([]); x=0
    rows[-1].append((x,t)); x+=(t[1].width+3)*sc
hs=[max(t[1].height for _,t in r)*sc+12 for r in rows]; o=Image.new('RGB',(1900,sum(hs)),(70,150,160)); d=ImageDraw.Draw(o); y=0
for r,h in zip(rows,hs):
    for x,(s,i) in r: q=i.resize((i.width*sc,i.height*sc),0); o.paste(q,(x,y+12),q); d.text((x,y),s,fill='white')
    y+=h
o.save(out); print(o.size)
