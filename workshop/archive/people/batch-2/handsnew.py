"""Carter's hands from C2, at the size of the ones already in the game (212 x 162, cut off at the bottom), and her legs (C13)."""
from lib import *
S={'reach':378,'palms':378,'shield':378,'glove':729}
views={}
for k,cut in S.items():
    rgb,a,o=get('C2',k,gaps=(k!='x'),biggest=(k!='shield'))
    a=a.copy(); a[cut-2-o[1]:]=0
    p,n=ndi.label(a>.5,np.ones((3,3))); s=np.bincount(p.ravel()); a=np.where((s[p]>400)|(a<=.5),a,0)
    ys,xs=np.nonzero(a>.5); print(k,xs.min()+o[0],xs.max()+o[0],ys.min()+o[1],ys.max()+o[1])
    views[k]=dict(rgb=rgb,alpha=a,origin=o,anchor=((xs.min()+xs.max()+1)/2+o[0],cut-2),head=None)
art=px.make(views,2.1,colours=24,skin=0,alone=True,calm=1.0)
for k,i in art.items(): i.save(f'out/hands/{k}.png'); print(k,i.size)
rgb,a,o=get('C13','legs',gaps=False); ys,xs=np.nonzero(a>.5)
legs=px.make({'l':dict(rgb=rgb,alpha=a,origin=o,anchor=((xs.min()+xs.max()+1)/2+o[0],ys.max()+1+o[1]),head=None)},(ys.max()+1-ys.min())/88,colours=24,skin=0,alone=True)['l']
legs.save('out/hands/legs.png'); print('legs',legs.size)
g='/tmp/g26/scenarios/gala/art/'
s=Image.new('RGBA',(660,520),(125,135,125,255)); x=y=0
for i in list(art.values())+[legs]+[Image.open(g+f'carter-hands-{n}.png').convert('RGBA') for n in('palm','surrender','grip')]:
    if x+i.width>660: x=0;y+=170
    s.paste(i,(x,y),i); x+=i.width+8
s.resize((1320,1040),0).save('hands.png')
