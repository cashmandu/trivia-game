from PIL import Image,ImageDraw
A='/tmp/base/scenarios/gala/art/'
import sys
def cell(name,k=0,of=1,z=6):
    i=Image.open(A+name+'.png').convert('RGBA'); w=i.width//of; i=i.crop((k*w,0,k*w+w,i.height)); b=Image.new('RGBA',i.size,(120,150,120,255)); b.alpha_composite(i); b=b.convert('RGB').resize((w*z,i.height*z),0); d=ImageDraw.Draw(b)
    for x in range(0,w,10): d.line([(x*z,0),(x*z,b.height)],fill=(255,255,0) if x%50==0 else (150,150,70)); d.text((x*z+1,1),str(x),fill=(255,255,255))
    for y in range(0,i.height,10): d.line([(0,y*z),(b.width,y*z)],fill=(255,255,0) if y%50==0 else (150,150,70)); d.text((1,y*z+1),str(y),fill=(255,255,255))
    d.text((30,b.height-14),name+' '+str(k),fill=(255,60,60)); return b
def page(items,out,z=6,crop=None):
    c=[cell(*i,z=z) for i in items]
    if crop: c=[i.crop((0,crop[0]*z,i.width,crop[1]*z)) for i in c]
    W=Image.new('RGB',(sum(i.width+6 for i in c),max(i.height for i in c))); x=0
    for i in c: W.paste(i,(x,0)); x+=i.width+6
    W.save(out); print(out,W.size)
P={'a1':['admirer','admirer-bow-half','admirer-bow','admirer-curious'],'a2':['admirer-scoff',('admirer-talk',0,2),('admirer-walk',0,2),('admirer-walk',1,2)],
'd1':['dealer','dealer-raise','dealer-loupe','dealer-explain'],'d2':['dealer-bow','dealer-reach',('dealer-talk',0,2)],
'c1':['captain','captain-badge','captain-raise','captain-radio'],'c2':['captain-grip','captain-point','captain-sigh',('captain-talk',0,2)],
'u1':['auctioneer','auctioneer-raise','auctioneer-swing','auctioneer-reach'],'u2':['auctioneer-throw','auctioneer-sweep','auctioneer-laugh',('auctioneer-talk',0,2)],
'v1':['valet','valet-palm','valet-knees','valet-look-back'],'v2':[('valet-talk',0,2),('valet-run',0,2),('valet-run',1,2)],
'k1':['curator','curator-ring','curator-smile','curator-surrender'],'k2':['curator-grip',('curator-talk',0,2),('curator-walk',0,2),('curator-walk',1,2)],
'g1':['guard','guard-palm','guard-reach',('guard-talk',0,2)],'g2':[('guard-walk',0,2),('guard-walk',1,2)],
'b1':['buyer','buyer-grip','buyer-raise','buyer-swung'],'b2':['buyer-smug','buyer-tie',('buyer-talk',0,2)],'h1':['concierge','concierge-reach',('concierge-talk',0,2)]}
if __name__=='__main__':
    for k,v in P.items(): page([(i,) if isinstance(i,str) else i for i in v],'/tmp/w/j-%s.png'%k)
