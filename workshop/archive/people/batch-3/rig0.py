from srcs import *
from PIL import ImageDraw
import people
def crossof(w):
    if w=='concierge':
        v=np.asarray(Image.open('/tmp/convert/tool/work/walk-cut.png').convert('RGBA'))/255.; rgb,a=v[...,:3],v[...,3]
    else: rgb,a,o=old(w,'cross')
    if w=='valet': rgb,a=rgb[:,::-1],a[:,::-1]
    ys,xs=np.nonzero(a>.5); s=np.s_[ys.min():ys.max()+1,xs.min():xs.max()+1]; return rgb[s],a[s]
if __name__=='__main__':
    ims=[]
    for w in('dealer','captain','buyer','valet'):
        rgb,a=crossof(w); c=(rgb*a[...,None]+.55*(1-a[...,None])); i=Image.fromarray((c*255).clip(0,255).astype(np.uint8)); i=i.resize((i.width*2,i.height*2),1); d=ImageDraw.Draw(i)
        for x in range(0,i.width,50): d.line((x,0,x,i.height),fill=(255,0,0) if x%100==0 else (255,170,0)); d.text((x+1,1),str(x//2),fill=(255,255,0))
        for y in range(0,i.height,50): d.line((0,y,i.width,y),fill=(255,0,0) if y%100==0 else (255,170,0)); d.text((1,y+1),str(y//2),fill=(255,255,0))
        ims.append(i)
    s=Image.new('RGB',(sum(i.width+10 for i in ims),max(i.height for i in ims))); x=0
    for i in ims: s.paste(i,(x,0)); x+=i.width+10
    s.save('/tmp/new26/y2.png'); print(s.size)
