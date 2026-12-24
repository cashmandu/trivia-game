"""One picture per person: how they looked, and the new pictures next to it. python sheet6.py out.png"""
import sys,os
from PIL import Image,ImageDraw,ImageFont
O='/tmp/g11/scenarios/gala/art/'; N='/tmp/b6/fin/'; L='FILES/new-plot/buyer-turns-2/art/'
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',24); S=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',17)
def fr(p,n,i=0): a=Image.open(p).convert('RGBA'); w=a.width//n; return a.crop((i*w,0,i*w+w,a.height))
R=[('Captain',(O+'captain.png',1),[(N+'captain-cross.png',6,0,'walk'),(N+'captain-cross.png',6,3,''),(N+'captain-run.png',4,0,'run'),(N+'captain-run.png',4,2,''),(N+'captain-startled.png',1,0,'startled'),(N+'captain-hat-in-hand.png',1,0,'hat (Lot 13)')]),
('Buyer',(O+'buyer-grip.png',1),[(N+'buyer-grip.png',1,0,'brass case'),(N+'buyer-cross.png',2,0,'run'),(N+'buyer-cross.png',2,1,''),(N+'buyer-cross-back.png',2,0,'looks back'),(L+'buyer-hurries.png',2,0,'“Wait!” (Lot 13)'),(L+'buyer-lot-13-clutches.png',1,0,'Lot 13')]),
('Valet',(O+'valet.png',1),[(N+'valet-cross.png',6,i,'walk' if i==0 else '') for i in(0,2,3,5)]),
('Dealer',(O+'dealer.png',1),[(N+'dealer-cross.png',6,0,'walk'),(N+'dealer-cross.png',6,3,''),(N+'dealer-glove.png',1,0,'glove')]),
('Guard',(O+'guard.png',1),[(N+'guard-walk.png',4,0,'walk'),(N+'guard-walk.png',4,2,''),(N+'guard-startled.png',1,0,'startled')]),
('Curator',(O+'curator.png',1),[(N+'curator-drive.png',1,0,'at the wheel')]),
('Flirty guest',(O+'admirer.png',1),[(N+'admirer-quarter.png',1,0,'half-turned'),(N+'admirer-cuff.png',1,0,'cuff')]),
('Baron',(O+'guest-man-42-quarter.png',1),[(N+'guest-man-42-quarter-watch.png',1,0,'watch'),(N+'guest-man-42-quarter-aside.png',1,0,'looks round')]),
('Baroness',(O+'guest-woman-23-quarter.png',1),[(N+'guest-woman-23-quarter-hair.png',1,0,'hair'),(N+'guest-woman-23-quarter-aside.png',1,0,'looks round')]),
('Auctioneer',(O+'auctioneer.png',1),[(N+'auctioneer-raise.png',1,0,'gavel up')])]
Z=2; H=156*Z+70; rows=[[0],[1],[2,3],[4,5,6],[7,8,9]]; im=Image.new('RGB',(1420,H*len(rows)+10),(226,224,218)); d=ImageDraw.Draw(im)
for r,ps in enumerate(rows):
    x=20
    for p in ps:
        name,(o,k),new=R[p]; base=(r+1)*H-28; d.text((x,r*H+10),name,font=F,fill=(30,30,40))
        for q,(f,n,i,t) in enumerate([(o,k,0,'before')]+new):
            a=fr(f,n,i); b=a.getbbox(); a=a.crop((b[0],0,b[2],a.height)); a=a.resize((a.width*Z,a.height*Z),0); im.paste(a,(x,base-a.height),a); d.text((x,base+4),t,font=S,fill=(150,80,30) if q==0 else (30,100,60)); x+=max(a.width,60,int(d.textlength(t,font=S)))+(34 if q==0 else 14)
        x+=50
    print(r,x)
im.save(sys.argv[1]); print(im.size)
