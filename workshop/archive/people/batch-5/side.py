"""today next to calm. python side.py out.mp4"""
import sys,subprocess,numpy as np
from PIL import Image,ImageDraw,ImageFont
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',44)
parts=[('admirer',10,133,(166,25,160,176)),('admirer',156,80,(166,25,160,176)),('salon',480,95,(222,25,160,176)),('couple',0,96,(160,25,160,176)),('norway',46,84,(239,28,160,176))]
A,B=sys.argv[2:4] if len(sys.argv)>3 else ('today','calm')
LA,LB=sys.argv[4:6] if len(sys.argv)>5 else ('Today','Calm')
p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s','1920x1130','-r','12','-i','-','-vf','pad=1920:1132','-r','24','-c:v','libx264','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',sys.argv[1]],stdin=subprocess.PIPE)
bar=Image.new('RGB',(1920,74),(16,20,28)); d=ImageDraw.Draw(bar); d.text((480,37),LA,font=F,fill=(240,170,120),anchor='mm'); d.text((1440,37),LB,font=F,fill=(140,230,170),anchor='mm'); bar=np.array(bar)
for name,a,n,(x,y,w,h) in parts:
    ms=[np.memmap(f'/tmp/m5/{q}/{name}.raw',np.uint8,'r').reshape(-1,270,480,4) for q in (A,B)]
    for i in range(a,a+n):
        c=[np.array(m[min(i,len(m)-1),y:y+h,x:x+w,:3]).repeat(6,0).repeat(6,1) for m in ms]
        f=np.concatenate(c,1); f[:,957:963]=16; p.stdin.write(np.concatenate([bar,f],0).tobytes())
p.stdin.close(); p.wait()
