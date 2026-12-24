import sys; sys.path.insert(0,'/tmp/w')
import numpy as np
from PIL import Image,ImageDraw
A='/tmp/base/scenarios/gala/art/'
def grid(names,file,z=8):
    T=[]
    for n in names:
        i=Image.open(A+n+'.png').convert('RGBA'); h=110; i=i.crop((0,0,i.width,h)); im=Image.new('RGBA',(i.width*z,h*z),(120,130,120,255)); b=i.resize(im.size,0); im.paste(b,(0,0),b); d=ImageDraw.Draw(im)
        for x in range(0,i.width,10): d.line((x*z,0,x*z,h*z),fill=(255,255,0,255)); d.text((x*z+2,0),str(x),fill='red')
        for y in range(0,h,10): d.line((0,y*z,i.width*z,y*z),fill=(255,255,0,255)); d.text((0,y*z),str(y),fill='red')
        T.append(im); print(n,Image.open(A+n+'.png').size)
    s=Image.new('RGB',(sum(t.width for t in T),T[0].height)); x=0
    for t in T: s.paste(t.convert('RGB'),(x,0)); x+=t.width
    s.save(file)
import os
G=sorted({f.split('-quarter')[0] for f in os.listdir(A) if f.endswith('-quarter-lift.png')}); print(len(G)); print({(g.split('-')[1],Image.open(A+g+'-quarter.png').size) for g in G})
grid(['guest-man-42-quarter'+s for s in('','-lift','-sip')],'g0.png'); grid(['guest-man-42-quarter'+s for s in('-laugh',)]+['guest-man-11-quarter-talk','guest-man-11-quarter'],'g1.png')
grid(['guest-woman-1-quarter'+s for s in('','-lift','-sip')],'g2.png'); grid(['guest-woman-1-quarter'+s for s in('-laugh','-talk')],'g3.png')
