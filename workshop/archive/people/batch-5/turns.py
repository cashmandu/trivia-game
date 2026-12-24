"""python turns.py out.mp4 <before> <after>: runs and turns, first at normal speed, then slowly."""
import sys,subprocess,numpy as np
from PIL import Image,ImageDraw,ImageFont
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',40)
A,B=sys.argv[2:4]; X,Y,W,H=80,25,320,180; S=3
parts=[('norway',28,26),('sold',68,34),('ticket',16,16)]
p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W*S*2}x{H*S+70}','-r','12','-i','-','-r','24','-c:v','libx264','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart',sys.argv[1]],stdin=subprocess.PIPE)
def bar(slow):
    b=Image.new('RGB',(W*S*2,70),(16,20,28)); d=ImageDraw.Draw(b)
    for k,(t,c) in enumerate((('Calm version',(240,170,120)),('With the five pictures',(140,230,170)))): d.text((W*S*k+W*S//2,35),t+(', slow' if slow else ''),font=F,fill=c,anchor='mm')
    return np.array(b)
for name,a,n in parts:
    ms=[np.memmap(f'/tmp/m5/{q}/{name}.raw',np.uint8,'r').reshape(-1,270,480,4) for q in (A,B)]
    for times in (1,4):
        for i in range(a,a+n):
            f=np.concatenate([np.array(m[min(i,len(m)-1),Y:Y+H,X:X+W,:3]).repeat(S,0).repeat(S,1) for m in ms],1); f[:,W*S-3:W*S+3]=16
            z=np.concatenate([bar(times>1),f],0).tobytes()
            for _ in range(times): p.stdin.write(z)
p.stdin.close(); p.wait()
