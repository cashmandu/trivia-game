"""The clip before | after of the new pictures of people: python side6.py out.mp4 [gala|lot]"""
import sys,subprocess,numpy as np
from PIL import Image,ImageDraw,ImageFont
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',40); S=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',30)
# film before, first picture, film after, first picture, how many, what to look at
GALA=[('G2_11',0,'H2_12',0,56,'Baroness: a hand to her hair'),('G2_11',122,'H2_12',129,34,'Baron: looks at his watch'),('G1_11',146,'H1_12',146,46,'Flirty guest: straightens his cuff'),
('G3_11',6,'H3_12',10,78,'Dealer: tugs at his glove, new walk'),('G3_11',216,'G3_12',216,22,'Buyer: the brass case from your pictures'),('A11',488,'A12',488,16,'Guard: walks upright'),
('S3_11',20,'S3_12',20,42,'Buyer and captain: new runs'),('S2_11',14,'S2_12',14,24,'Captain: new run'),('S4_11',18,'S4_12',18,30,'Captain: new walk'),('S5_11',118,'S5_12',118,30,'Valet: new walk')]
LOT=[('L1_11',250,'L1_12',250,50,'Lot 13, captain: new walk, hat in his hand'),('L2_11',70,'L2_12',70,60,'Lot 13, Curator: hands on the wheel')]
out=sys.argv[1]; p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s','1920x664','-r','12','-i','-','-r','24','-c:v','libx264','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',out],stdin=subprocess.PIPE)
n=0
for a,i,b,j,k,text in GALA+LOT:
    bar=Image.new('RGB',(1920,124),(16,20,28)); d=ImageDraw.Draw(bar); d.text((480,34),'Before',font=F,fill=(240,170,120),anchor='mm'); d.text((1440,34),'With the new pictures',font=F,fill=(140,230,170),anchor='mm'); d.text((960,94),text,font=S,fill=(235,235,240),anchor='mm'); bar=np.array(bar)
    A,B=[np.memmap(f'/tmp/b6/film/{x}.raw',np.uint8,'r').reshape(-1,180,320,3) for x in(a,b)]
    for q in range(k):
        f=np.concatenate([np.array(m[min(s+q,len(m)-1)]).repeat(3,0).repeat(3,1) for m,s in((A,i),(B,j))],1); f[:,957:963]=16
        p.stdin.write(np.concatenate([bar,f],0).tobytes()); n+=1
p.stdin.close(); p.wait(); print(n/12,'seconds')
