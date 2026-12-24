import sys,os,json,re
from PIL import Image
for r in sys.argv[1:]:
    A=r+'/scenarios/gala/art/'; n=b=p=0
    s=open(r+'/scenarios/gala/stage.json').read(); used=set(re.findall(r'art/[A-Za-z0-9-]+\.png',s))
    for f in used:
        if os.path.exists(A+f[4:]): i=Image.open(A+f[4:]); n+=1; b+=os.path.getsize(A+f[4:]); p+=i.width*i.height
    print('%-12s pictures loaded %d, files %.1f MB, unpacked %.1f MB, stage.json %d KB, art folder %d files'%(r,n,b/1e6,p*4/1e6,len(s)//1024,len(os.listdir(A))))
