import sys;sys.path.insert(0,'WORK/chase/gen');from lib import *
# a long luggage bench: brass legs and rails, a slatted walnut top. 6.6 m long, its top at 0.5 m
m=Model("luggage-bench","A long, low luggage bench with a slatted walnut top on brass legs.")
L=6.6
for i in range(5): z=-.24+.12*i; m.box("slat",walnutH,-L/2,L/2,.46,.5,z-.05,z+.05)
for i in range(8):
    x=-L/2+.12+i*(L-.24)/7
    m.box("cross bar",walnutD,x-.03,x+.03,.42,.46,-.27,.27)
    for z in(-.24,.24):
        m.add("leg",brass,tube=[[x,0,z,.036],[x,.42,z,.036]],round=8,thin=True); m.add("foot",brass,ball=[.06,.04,.06],at=[x,0,z],round=8)
m.add("rail",brass,tube=[[-L/2+.12,.13,-.24,.026],[L/2-.12,.13,-.24,.026]],round=6,thin=True)
m.add("rail",brass,tube=[[-L/2+.12,.13,.24,.026],[L/2-.12,.13,.24,.026]],round=6,thin=True)
m.save()
# desk flags: a flag of cloth on a brass pole with a round foot. The hoist is on the viewer's left
def flag(name,about,field,cross,inner=None):
    m=Model(name,about)
    W,H=.44,.32; top=.70; x0=.012; y1=top-.02; y0=y1-H
    m.lathe("foot",brass,[(0,.07),(.012,.07),(.02,.05),(.034,.016),(.05,.011)],round=14)
    m.add("pole",brass,tube=[[0,.03,0,.014],[0,top,0,.014]],round=6,thin=True)
    m.add("finial",brass,ball=[.034,.034,.034],at=[0,top-.004,0],round=8)
    # columns and rows in the proportions of a Nordic flag, wavy like cloth
    if inner: xs=[0,6,7,9,10,22]; ys=[0,6,7,9,10,16]; cols=lambda i,j:inner if(i==2 or j==2) else cross if(1<=i<=3 or 1<=j<=3) else field
    else: xs=[0,6.2,10,22]; ys=[0,6.1,9.9,16]; cols=lambda i,j:cross if(i==1 or j==1) else field
    X=[a/22*W for a in xs]; Y=[a/16*H for a in ys]
    def p(x,y): u=x/W; return [x0+x,y0+y-.022*u*u,.022*math.sin(u*2*pi*1.05)*min(1,2.5*u)]
    for i in range(len(X)-1):
        for j in range(len(Y)-1):
            k=max(1,round((X[i+1]-X[i])/.028)); xx=fr(X[i],X[i+1],k)
            rows=[[p(x,Y[j]) for x in xx],[p(x,Y[j+1]) for x in xx]]
            M=mat(cols(i,j),.08)
            m.add("cloth",M,skin=rows); m.add("cloth back",M,skin=[r[::-1] for r in rows])
    m.save()
RED,BLUE,WHITE="#c22335","#1b3a78","#f1efe6"
flag("flag-red-blue-cross","A desk flag: red with a blue cross edged in white.",RED,WHITE,BLUE)
flag("flag-red-white-cross","A desk flag: red with a white cross.",RED,WHITE)
flag("flag-blue-yellow-cross","A desk flag: blue with a yellow cross.","#1f5fa5","#f2c62c")
flag("flag-white-blue-cross","A desk flag: white with a blue cross.",WHITE,"#1d448f")
