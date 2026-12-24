import numpy as np;from PIL import Image,ImageDraw;from scipy import ndimage as ndi
P12='/tmp/z/plates/12-Carter-empty-hands.png';P13='/tmp/z/plates/13-Carter-hands-with-objects.png';C2='/tmp/C2-Carter-five-hand-poses.png'
B={'openR':(P12,141,50,375,381),'gripL':(P12,895,130,1092,379),'gripR':(P12,1118,130,1330,379),'pointR':(P12,370,430,600,735),
'spreadL':(C2,880,85,1093,378),'spreadR':(C2,1098,85,1310,378),'paddleR':(P13,155,35,385,425),'pinchR':(P13,620,150,862,395),
'wheelL':(P13,895,140,1050,385),'wheelR':(P13,1150,140,1310,385),'dropR':(P13,350,430,645,730),'reachR':(C2,140,70,450,378),
'cupL':(C2,540,70,676,378),'cupR':(C2,672,70,805,378),'tug':(C2,265,405,655,728),'pressL':(P13,700,500,905,730),'pressR':(P13,905,500,1110,730),'hookL':(C2,812,420,1108,735)}
def cut(n):
    f,x0,y0,x1,y1=B[n];im=np.asarray(Image.open(f).convert('RGB')).astype(int);bg=np.array([236,236,236])
    d=np.abs(im-im[5,5]).max(2);sat=im.max(2)-im.min(2);solid=(d>26)|(sat>14)
    a=solid[y0:y1,x0:x1];a=ndi.binary_fill_holes(a) if n not in('tug',) else a
    l,k=ndi.label(a);s=np.bincount(l.ravel());s[0]=0;a=l==s.argmax()
    return im[y0:y1,x0:x1].astype(np.uint8),a
if __name__=='__main__':
    names=list(B);cells=[]
    for n in names:
        rgb,a=cut(n);o=np.dstack([rgb,a*255]).astype(np.uint8);Image.fromarray(o).save(f'{n}.png')
    def sheet(ns,out,z=2):
        ims=[]
        for n in ns:
            i=Image.open(f'{n}.png');b=Image.new('RGBA',i.size,(70,150,90,255));b.alpha_composite(i);b=b.resize((i.width*z,i.height*z),Image.LANCZOS);d=ImageDraw.Draw(b)
            for x in range(0,i.width,20): d.line([(x*z,0),(x*z,b.height)],fill=(255,255,0,255) if x%100==0 else (255,255,255,70),width=1);d.text((x*z+1,1),str(x),fill='yellow') if x%40==0 else 0
            for y in range(0,i.height,20): d.line([(0,y*z),(b.width,y*z)],fill=(255,255,0,255) if y%100==0 else (255,255,255,70),width=1);d.text((1,y*z),str(y),fill='yellow') if y%40==0 else 0
            d.text((4,b.height-14),n,fill='red');ims.append(b)
        W=sum(i.width+6 for i in ims);H=max(i.height for i in ims);s=Image.new('RGB',(W,H));x=0
        for i in ims: s.paste(i,(x,0));x+=i.width+6
        s.save(out);print(out,s.size)
    sheet(['openR','gripL','gripR','pointR'],'s1.png');sheet(['spreadL','spreadR','reachR'],'s2.png');sheet(['paddleR','pinchR','dropR'],'s3.png');sheet(['wheelL','wheelR','cupL','cupR'],'s4.png');sheet(['pressL','pressR','hookL'],'s5.png');sheet(['tug'],'s6.png')
