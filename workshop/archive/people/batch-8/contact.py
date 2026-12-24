import sys,glob,os
from PIL import Image,ImageDraw
def sheet(art,name,out,scale=2,only=None):
    ims=[]
    W={}
    base=Image.open(f'{art}/{name}.png'); w0=base.width
    for f in sorted(glob.glob(f'{art}/{name}.png')+glob.glob(f'{art}/{name}-*.png')):
        n=os.path.basename(f)[len(name):-4]
        im=Image.open(f).convert('RGBA')
        k=round(im.width/w0) if im.height==base.height else 1
        for i in range(k if 'talk' not in n else 1):
            w=im.width//k; ims.append((n+(f' {i}' if k>1 else ''),im.crop((i*w,0,i*w+w,im.height))))
    per=max(1,1800//(w0*scale+6)); rows=-(-len(ims)//per)
    H=max(i.height for _,i in ims if i.height<=base.height+2)*scale+16
    S=Image.new('RGB',(per*(w0*scale+6),rows*H),(206,206,210)); d=ImageDraw.Draw(S)
    for i,(n,im) in enumerate(ims):
        x=i%per*(w0*scale+6); y=i//per*H
        im=im.resize((im.width*scale,im.height*scale),0)
        S.paste(im,(x,y+14),im); d.text((x+2,y+1),n or 'front',fill=(0,0,0))
    S.save(out); print(S.size)
if __name__=='__main__': sheet(*sys.argv[1:4],scale=int(sys.argv[4]) if len(sys.argv)>4 else 2)
