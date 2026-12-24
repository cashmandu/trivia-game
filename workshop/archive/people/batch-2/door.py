from lib import *
rgb,a,o=get('C2','door',gaps=False)
y,x=np.mgrid[:a.shape[0],:a.shape[1]]
a=np.where(x*.805+y*.593>403,0,a)
ys,xs=np.nonzero(a>.5)
v=dict(rgb=rgb,alpha=a,origin=o,anchor=((xs.min()+xs.max()+1)/2+o[0],ys.max()+1+o[1]),head=None)
im=px.make({'d':v},1.83,colours=24,skin=0,alone=True,calm=1.0)['d']
im.save('out/hands/door.png'); print(im.size, im.width/465, im.height/465, len(im.getcolors(9999)))
w=Image.open('/tmp/g26/scenarios/gala/art/carter-hand-wheel-left.png').convert('RGBA')
s=Image.new('RGBA',(330,270),(150,160,150,255)); s.paste(w,(0,0),w); s.paste(im,(150,60),im); s.resize((1320,1080),0).save('door.png')
