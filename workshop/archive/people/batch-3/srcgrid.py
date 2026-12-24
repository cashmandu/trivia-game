import sys; from puppet import *; from rig0 import crossof
from PIL import ImageDraw
def g(rgb,a,out,x0=0,y0=0,x1=None,y1=None,z=2,st=20):
    im=Image.fromarray((np.clip(rgb*255,0,255)*a[...,None]+np.array([120,150,120])*(1-a[...,None])).astype('uint8')).crop((x0,y0,x1 or rgb.shape[1],y1 or rgb.shape[0])); im=im.resize((im.width*z,im.height*z)); d=ImageDraw.Draw(im)
    for x in range(x0-x0%st+st,x0+im.width//z,st): d.line([((x-x0)*z,0),((x-x0)*z,im.height)],fill=(255,255,0) if x%100==0 else (150,150,60)); d.text(((x-x0)*z+1,1),str(x),fill=(255,255,255))
    for y in range(y0-y0%st+st,y0+im.height//z,st): d.line([(0,(y-y0)*z),(im.width,(y-y0)*z)],fill=(255,255,0) if y%100==0 else (150,150,60)); d.text((1,(y-y0)*z+1),str(y),fill=(255,255,255))
    im.save(out); print(im.size)
if __name__=='__main__':
    w=sys.argv[1]; g(*crossof(w),'/tmp/new26/g_%s.png'%w,z=int(sys.argv[2]))
