import json,re,sys,collections
from PIL import Image
R=sys.argv[1]; want=sys.argv[2].split(',')
st=json.load(open(R+'/scenarios/gala/stage.json')); js=json.dumps(st); rows=collections.OrderedDict()
def arts(o):
    if isinstance(o,str) and o.startswith('art/'): yield o
    elif isinstance(o,dict):
        for k,v in o.items():
            if k not in('left','blink'): yield from arts(v)
    elif isinstance(o,list):
        for v in o: yield from arts(v)
for rn,room in st['rooms'].items():
    for tn,t in room['things'].items():
        if t.get('label') in want or tn in want: rows[f'{rn}/{tn}']=list(dict.fromkeys(a for k in('art','looks','gestures') for a in arts(t.get(k,{}))))
H=130; o=Image.new('RGB',(1900,(H+4)*len(rows)),(70,132,140)); y=0
for n,a in rows.items():
    x=0; print(n,[p[4:-4] for p in a])
    for p in a:
        i=Image.open(R+'/scenarios/gala/'+p).convert('RGBA'); m=re.search(re.escape(p)+r'", (?:"left": "[^"]*", )?"frames": (\d+)',js); f=int(m.group(1)) if m else 1
        i=i.crop((0,0,i.width//f,min(i.height,H))); o.paste(i,(x,y),i); x+=min(i.width,104)
    y+=H+4
o.save('/tmp/m5/z9.png'); print(o.size)
