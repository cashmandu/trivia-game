from puppets import *
def pick(a,b,ca,cb,m,A):
    best=a if ca+60<cb else b if cb+60<ca else m; low=min(ca,cb)
    if low>120:
        c=Pic(CLEAN[A.split('-')[0]]); cc=covered(c)[0]
        if cc+50<low: return c
    return best
def tween(A,B,ts=(.2,.5,.8),turns={},front=('L','R'),wide={},wideB=None,own=False):
    a,b=Pic(A,wide=wide),Pic(B,wide=wideB or wide); out=[]
    (ca,fa),(cb,fb)=covered(a),covered(b)
    for t in ts:
        j=mix(a.j,b.j,t,turns); m,o=(a,b) if t<.5 else (b,a); body=m if own else pick(a,b,ca,cb,m,A); ob=None; legs=b if (a.part>=30).any() and not (b.part>=30).any() else a if (b.part>=30).any() and not (a.part>=30).any() else body if body in (a,b) else m
        head=a if fa+6<fb else b if fb+6<fa else m
        out.append(draw(m,j,b=ob,front=front,use={1:head,0:body,**{k:legs for k in (20,21,22,23,24,25)}}))
    return a,out,b
def show(rows,file,z=3,cols=None):
    W=sum(f.shape[1] for f in rows[0]); W=max(sum(f.shape[1] for f in r) for r in rows); H=sum(max(f.shape[0] for f in r) for r in rows); s=Image.new('RGBA',(W,H),(120,130,120,255)); y=0
    for r in rows:
        x=0
        for f in r: im=Image.fromarray(f); s.paste(im,(x,y),im); x+=f.shape[1]
        y+=max(f.shape[0] for f in r)
    s.resize((s.width*z,s.height*z),0).convert('RGB').save(file); print(s.size)
def col(p):   # which part is which
    c=np.zeros((*p.part.shape,4),np.uint8); rng=np.random.RandomState(3); C=rng.randint(40,255,(30,3))
    for k in range(30): c[p.part==k]=[*C[k],255]
    return c
if __name__=='__main__':
    import sys
    ALL=[('admirer','admirer-bow-half'),('admirer-bow-half','admirer-bow'),('admirer','admirer-curious'),('admirer','admirer-scoff'),('admirer','admirer-talk'),
     ('dealer','dealer-raise'),('dealer-raise','dealer-loupe'),('dealer-loupe','dealer'),('dealer','dealer-explain'),('dealer','dealer-bow'),('dealer','dealer-talk'),
     ('captain','captain-badge'),('captain-badge','captain-raise'),('captain','captain-raise'),('captain-raise','captain-grip'),('captain-grip','captain-radio'),('captain','captain-point'),('captain','captain-sigh'),('captain','captain-talk'),
     ('auctioneer','auctioneer-raise'),('auctioneer-raise','auctioneer-swing'),('auctioneer-raise','auctioneer-throw'),('auctioneer-swing','auctioneer-reach'),('auctioneer','auctioneer-reach'),('auctioneer','auctioneer-talk'),('auctioneer-talk','auctioneer-laugh'),
     ('valet-talk','valet-palm'),('valet','valet-palm'),('valet','valet-talk'),
     ('curator','curator-surrender'),('curator','curator-talk'),('curator-talk','curator-grip'),('curator','curator-smile'),('curator-ring','curator-smile'),
     ('guard','guard-palm'),('buyer-grip','buyer-smug'),('buyer-grip','buyer-tie'),('buyer-grip','buyer-talk'),('buyer','buyer-talk'),('buyer-talk','buyer-raise'),('buyer-raise','buyer-swung'),('concierge','concierge-reach'),('concierge','concierge-talk')]
    rows=[]
    for a,b in ALL: A,o,B=tween(a,b); rows.append([A.p,*o,B.p])
    for i in range(0,len(rows),6):
        r=rows[i:i+6]; pairs=[r[k]+[np.zeros((10,14,4),np.uint8)]+(r[k+1] if k+1<len(r) else []) for k in range(0,len(r),2)]; show(pairs,'t%d.png'%(i//6),2)
