"""The new frames beside the pictures they came from, and at work in the game."""
import json,subprocess,numpy as np
from PIL import Image,ImageDraw,ImageFont
B='/tmp/base/scenarios/gala/art/'; M='/tmp/new26/made/'; BG=(96,104,98); F=lambda n:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',n)
def scene(n): k=len(json.load(open(f'f-{n}.raw.json'))); return np.memmap(f'f-{n}.raw',np.uint8,'r').reshape(k,180,320,4)
def cut(path,of): i=Image.open(path).convert('RGBA'); w=i.width//of; return [i.crop((k*w,0,k*w+w,i.height)) for k in range(of)]
def head(i,box): return i.crop(box)
SEG=[('Dealer, walking sideways','dealer-cross','dealer-cross',4,[('salon',400,411),('salon',413,431)]),
 ('Captain, walking sideways','captain-cross','captain-cross',4,[('claim',14,34),('sea',18,45)]),
 ('Buyer, running with the case','buyer-cross','buyer-cross',4,[('norway',24,50)]),
 ('Valet, walking sideways','valet-cross','valet-cross',4,[('warn',6,30)]),
 ('Host, stepping aside','concierge-cross','concierge-cross',4,[('list',62,84)]),
 ('Buyer, running away','buyer-away','buyer-away',4,[('sold',56,86)]),
 ('Captain, walking away','captain-leave','captain-leave',4,[('claim',34,54)]),
 ('Swedish delegation, cases now in hand','delegation-sweden','delegation-sweden-walk',4,[('claim',10,26)]),
 ('Finnish delegation','delegation-finland','delegation-finland-walk',4,[('sling',18,50)]),
 ('Danish delegation','delegation-denmark','delegation-denmark-walk',4,[('sea',12,36)]),
 ('Guest: mouth now moves in this pose','admirer-curious','admirer-curious',2,[('charm',132,166)]),
 ('Host: blinks','concierge','concierge-blink',1,[('list',0,40)])]
p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s','1280x720','-r','12','-i','-','-c:v','libx264','-crf','20','-preset','fast','-pix_fmt','yuv420p','-movflags','+faststart','clip27.mp4'],stdin=subprocess.PIPE)
n=0; shots=[]
for title,old,new,of,plays in SEG:
    o=cut(B+old+'.png',1)[0]; fs=cut(M+new+'.png',of)
    if of==1: fs=[o]*20+fs*2; small=[o,cut(M+new+'.png',1)[0]]
    else: small=fs
    if new=='concierge-blink' or of==2: box=(o.width//2-26,0,o.width//2+26,52); o=o.crop(box); fs=[f.crop(box) for f in fs]; small=[f.crop(box) for f in small]
    z=max(1,min(312//o.width,316//o.height)); base=Image.new('RGB',(1280,720),BG); d=ImageDraw.Draw(base); d.text((24,18),title,fill=(255,255,255),font=F(28))
    d.text((24,56),'Your picture',fill=(225,230,225),font=F(17)); d.text((24,386),'With the new frames',fill=(225,230,225),font=F(17)); d.text((340,628),'The frames',fill=(225,230,225),font=F(15))
    big=lambda i,y:base2.paste(i.resize((i.width*z,i.height*z),0),(4+(312-i.width*z)//2,y),i.resize((i.width*z,i.height*z),0))
    x=440
    sy=1 if small[0].height>100 else 2
    frames=[f for s,a,b in plays for f in (scene(s)[a:b])]; reps=2 if len(frames)<46 else 1; t=0
    for r in range(reps):
        for f in frames:
            base2=base.copy(); big(o,76); big(fs[(t//2)%len(fs)],406)
            base2.paste(Image.fromarray(np.asarray(f[...,:3])).resize((960,540),0),(320,72)); x=440
            for i in small:
                j=i.resize((i.width*92//i.height,92),Image.BOX if False else 0); base2.paste(j,(x,622),j); x+=j.width+16
            p.stdin.write(base2.tobytes()); t+=1; n+=1
            if t==len(frames)//2 and r==0: shots.append(base2)
p.stdin.close(); p.wait(); print(n/12,'s'); W=Image.new('RGB',(1280*2,720*((len(shots)+1)//2)))
for i,s in enumerate(shots): W.paste(s,(i%2*1280,i//2*720))
W.resize((W.width//2,W.height//2)).save('shots27.png')
