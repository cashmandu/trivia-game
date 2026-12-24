"""Before and after, side by side: the same moments of the game."""
import subprocess,sys,numpy as np
from PIL import Image,ImageDraw,ImageFont
F=lambda n,b='':ImageFont.truetype(f'/usr/share/fonts/truetype/dejavu/DejaVuSans{b}.ttf',n)
def film(d,n): a=np.memmap(f'/tmp/w/{d}/{n}.raw',np.uint8,'r'); return a.reshape(-1,270,480,4)
SEG=[('Walking: weight on each step, a lean to set off, a small settle at the end','admirer',7,66,1),
 ('Arms travel between poses, and hands move while they talk','admirer',136,178,1),
 ('Everyone runs and marches in their own way, at 12 pictures a second','norway',26,68,1),
 ('Listening: they look at whoever talks, nod, sip and breathe out of step','couple',0,84,1),
 ('Gestures that go somewhere, instead of jumping','banana',150,186,1),
 ('Real reactions: the buyer recoils as the crocodile comes past','croc',74,102,2),
 ('The captain marches','sea',17,46,1),
 ('Small habits: the dealer checks through his loupe while he waits, then explains','salon',176,262,1)]
W,H=1920,640
p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','12','-i','-','-c:v','libx264','-crf','19','-preset','fast','-pix_fmt','yuv420p','-movflags','+faststart',sys.argv[1]],stdin=subprocess.PIPE)
n=0; shots=[]
for title,name,a,b,slow in SEG:
    base=Image.new('RGB',(W,H),(24,28,34)); d=ImageDraw.Draw(base); d.text((24,14),title,fill=(255,255,255),font=F(26,'-Bold'))
    d.text((24,58),'Before',fill=(190,198,206),font=F(20)); d.text((984,58),'After',fill=(190,198,206),font=F(20))
    o,w=film('old',name),film('new',name)
    for i in range(a,min(b,len(o),len(w))):
        f=base.copy()
        for x,s in((0,o),(962,w)): f.paste(Image.fromarray(np.asarray(s[i,22:202,80:400,:3])).resize((958,539),0),(x,96))
        for _ in range(slow): p.stdin.write(f.tobytes()); n+=1
        if i==(a+b)//2: shots.append(f)
p.stdin.close(); p.wait(); print(n/12,'s'); S=Image.new('RGB',(W,H//2*((len(shots)+1)//2)))
for i,s in enumerate(shots): S.paste(s.resize((W//2,H//2)),(i%2*W//2,i//2*H//2))
S.save('/tmp/w/shots.png')
