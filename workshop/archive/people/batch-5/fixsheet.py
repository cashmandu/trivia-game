"""python fixsheet.py <today repo> <fixed repo> out.png: pairs of the same picture, today and fixed."""
import sys,re
from PIL import Image,ImageDraw,ImageFont
T,Fx,out=sys.argv[1:4]; S=6
B=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',26); s=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',22)
P=[("Captain's shirt collar was see-through",'captain',(5,0,65,50)),
   ("Captain carried a different case than the buyer",'captain-grip',(0,60,68,125)),
   ("Buyer's flower switched sides when he ran",'buyer-bolt',(20,0,82,60)),
   ("Curator's gloves were brown, now black as up close",'curator-surrender',(0,10,60,60)),
   ("Flirty guest lost the pocket square",'admirer-scoff',(0,5,62,60)),
   ("Ponytail had the color of the jacket",'guest-man-24-quarter-back',(0,0,55,50)),
   ("Black gaps on light jackets",'guest-man-35-quarter-lift',(5,10,62,62)),
   ("Odd shoes",'guest-woman-22-quarter',(0,112,46,147)),
   ("Leftover pink on dark skin and gown edges",'guest-woman-23-back',(5,15,60,65)),
   ("The case vanished while he used his radio",'captain-radio',(0,40,68,125)),
   ("Glass took the color of the jacket",'guest-woman-7-side',(5,25,46,70)),
   ("Case missing when he walks away",'buyer-leave>buyer-leave-case',(28,70,104,130))]
def pic(r,n,b):
    i=Image.open(f'{r}/scenarios/gala/art/{n}.png').convert('RGBA'); c=Image.new('RGBA',(b[2]-b[0],b[3]-b[1]),(70,132,140,255)); f=i.crop(b); c.alpha_composite(f); return c.resize((c.width*S,c.height*S),0)
cw,ch=950,470; im=Image.new('RGB',(cw*2,ch*((len(P)+1)//2)),(16,20,28)); d=ImageDraw.Draw(im)
for k,(t,n,b) in enumerate(P):
    x,y=k%2*cw,k//2*ch; d.text((x+20,y+14),t,font=B,fill=(240,240,240))
    for j,(r,l,c) in enumerate(((T,'Today',(240,170,120)),(Fx,'Fixed',(140,230,170)))):
        p=pic(r,n.split('>')[-1 if j else 0],b); h=min(p.height,ch-100); p=p.crop((0,0,min(p.width,440),h)); X=x+20+j*460; im.paste(p.convert('RGB'),(X,y+84)); d.text((X,y+52),l,font=s,fill=c)
im.save(out); print(im.size)
