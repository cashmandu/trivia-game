# The buyer's pictures with the Lot 13 case (a picture of its 3D model) in the place of the tan bag. Nothing is drawn by hand.
#   python3 brass.py <game> <folder for the new ones> <folder with brass.mjs's pictures>
# It also writes strips.json there: how many moments each strip has, as the gala's stage.json says. Run it again when those pictures change.
import sys,math,json
from collections import deque
from PIL import Image
GAME,OUT,CASE=sys.argv[1:4]
SRC=f"{GAME}/scenarios/gala/art"
TAN={(149,119,77),(175,144,95),(125,99,63),(216,185,127)}
EDGE={(99,76,54),(188,153,111),(142,89,70),(155,119,87),(125,90,64),(141,123,104),(248,241,224),(186,129,105),(166,113,69)}
BODY=.275*156/1.87   # how tall the case is without its handle, in pixels
LOW={"buyer-quarter":5,"buyer-quarter-back":5} # there no finger reaches further down the case than this, so what looks like skin below it is leather
SKIN=lambda c:c[0]>c[1]*1.2 and c[0]>c[2]*1.35 and c[3]>0
def biggest(points):
    left,best=set(points),[]
    while left:
        start=left.pop();part=[start];todo=[start]
        while todo:
            x,y=todo.pop()
            for q in((x+1,y),(x-1,y),(x,y+1),(x,y-1),(x+1,y+1),(x-1,y-1),(x+1,y-1),(x-1,y+1)):
                if q in left: left.remove(q);part.append(q);todo.append(q)
        if len(part)>len(best): best=part
    return best
def box(points,most=45):
    """The smallest rectangle round the points: degrees it leans, and how far it goes to each side in its own directions."""
    best=None
    for a in range(-most,most+1):
        c,s=math.cos(math.radians(a)),math.sin(math.radians(a))
        us=[x*c+y*s for x,y in points];vs=[-x*s+y*c for x,y in points]
        u=(min(us),max(us));v=(min(vs),max(vs));area=(u[1]-u[0]+1)*(v[1]-v[0]+1)
        if best is None or area<best[0]-1e-6: best=(area,a,u,v)
    return best[1:]
def palette(im,n=14):
    q=im.convert("RGB").quantize(n,dither=0).convert("RGB");q.putalpha(im.getchannel("A"));return q
cases={}
def case(side,lean,scale=1):
    """The case, leaning that many degrees clockwise, in the pictures' own pixels; and where the middle of the top of its body comes."""
    key=(side,lean,scale)
    if key not in cases:
        big=Image.open(f"{CASE}/{side}.png").convert("RGBA")
        l,t,r,b=big.getbbox()
        # the handle is .088 m tall, so the body starts that far down
        mid=((l+r)/2,t+.088*156/1.87*4*.98)
        turned=big.rotate(-lean,resample=Image.NEAREST,center=mid)
        small=Image.new("RGBA",(100,100))
        ox,oy=mid[0]-200/scale,mid[1]-200/scale
        px=turned.load();out=small.load()
        for y in range(100):
            for x in range(100):
                seen=[]
                for j in range(4):
                    for i in range(4):
                        X,Y=int(ox+(x*4+i+.5)/scale),int(oy+(y*4+j+.5)/scale)
                        if 0<=X<400 and 0<=Y<400 and px[X,Y][3]: seen.append(px[X,Y])
                if len(seen)>=8: out[x,y]=tuple(sum(c[k] for c in seen)//len(seen) for k in range(3))+(255,)
        cases[key]=palette(small)
    return cases[key],(50,50)
def swap(im,side,low=99):
    px=im.load();w,h=im.size
    bag=biggest([(x,y) for y in range(h//4,h) for x in range(w) if px[x,y][3] and px[x,y][:3] in TAN])
    if len(bag)<60: return None
    inside=set(bag);lean,u,v=box(bag)
    c,s=math.cos(math.radians(lean)),math.sin(math.radians(lean))
    # its darker lines, glints and rim belong to it too
    grow=deque(bag)
    while grow:
        x,y=grow.popleft()
        for q in((x+1,y),(x-1,y),(x,y+1),(x,y-1)):
            if q in inside or not(0<=q[0]<w and 0<=q[1]<h) or not px[q][3]: continue
            a,b=q[0]*c+q[1]*s,-q[0]*s+q[1]*c
            if u[0]-1.2<=a<=u[1]+1.2 and v[0]-.2<=b<=v[1]+1.2 and px[q][:3] in EDGE: inside.add(q);grow.append(q)
    top=((u[0]+u[1])/2,v[0]+1.5)
    at=(top[0]*c-top[1]*s,top[0]*s+top[1]*c)
    out=im.copy();op=out.load()
    # what was behind the bag: the nearest thing that isn't the bag, or nothing
    left=set(inside)
    while left:
        now={}
        for x,y in left:
            near=[op[q] if 0<=q[0]<w and 0<=q[1]<h else (0,0,0,0) for q in((x+1,y),(x-1,y),(x,y+1),(x,y-1)) if q not in left]
            dark=[n for n in near if n[3] and max(n[:3])<75]
            if near: now[x,y]=(0,0,0,0) if any(n[3]==0 for n in near) else (dark or near)[0]
        for q,n in now.items(): op[q]=n
        left-=set(now)
    picture,mid=case(side,round(lean));pp=picture.load()
    dx,dy=round(at[0])-mid[0],round(at[1])-mid[1]
    hand={(x,y) for y in range(h) for x in range(w) if (x,y) not in inside and SKIN(px[x,y]) and math.hypot(x-at[0],y-at[1])<17 and -x*s+y*c<v[0]+low}
    put=[]
    for y in range(100):
        for x in range(100):
            if pp[x,y][3]:
                X,Y=x+dx,y+dy
                if not(0<=X<w and 0<=Y<h): put.append(None);continue
                if (X,Y) in hand: continue
                op[X,Y]=pp[x,y]
    lost=put.count(None)
    return out,lean,at,lost
# His runs and the stills of the grab are not made here: they come from Cashus's pictures C21 to C23, new-plot/buyer-turns-2/.
LOOKS={"buyer-quarter": "front", "buyer-quarter-left": "front", "buyer-side": "front", "buyer-quarter-back": "front", "buyer-bolt": "front", "buyer-smug": "front", "buyer-grip": "front"}
def strips(o,found):
    if isinstance(o,dict):
        if o.get("art") and o.get("frames"): found[o["art"]]={k:o[k] for k in("frames","order","framesPerSecond","steps") if k in o};found[o.get("left")]=found[o["art"]]
        for v in o.values(): strips(v,found)
    elif isinstance(o,list):
        for v in o: strips(v,found)
    return found
if __name__=="__main__":
    told_by=strips(json.load(open(f"{GAME}/scenarios/gala/stage.json")),{});mine={}
    for name,side in LOOKS.items():
        strip=told_by.get(f"art/{name}.png",{"frames":1});frames=strip["frames"]
        whole=Image.open(f"{SRC}/{name}.png").convert("RGBA");w=whole.width//frames
        wide=max(w,136);pad=(wide-w)//2   # the case is wider than the bag, so a narrow picture gets some room on both sides
        new=Image.new("RGBA",(wide*frames,whole.height));told=[]
        for i in range(frames):
            one=Image.new("RGBA",(wide,whole.height));one.paste(whole.crop((i*w,0,i*w+w,whole.height)),(pad,0))
            got=swap(one,side,LOW.get(name,99))
            if not got: told.append("no bag")
            else: told.append(f"{got[1]}° at {got[2][0]:.0f},{got[2][1]:.0f}"+(f" lost {got[3]}" if got[3] else ""))
            new.paste(got[0] if got else one,(i*wide,0))
        file=name.replace("buyer","buyer-lot-13")+".png"
        if frames>1: mine[f"art/{file}"]=strip
        new.save(f"{OUT}/{file}",optimize=True);print(name,frames,"; ".join(told))
    json.dump(mine,open(f"{CASE}/strips.json","w"))
