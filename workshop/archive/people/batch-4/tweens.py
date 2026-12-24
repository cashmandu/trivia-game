"""Every change of pose in the gala, four pictures each, as art/<from>-to-<to without the name>.png."""
from tw import *
import ast,re
from front import save
TS=(.12,.36,.64,.88)
src=open('/tmp/w/tw.py').read(); ALL=ast.literal_eval(re.search(r'ALL=(\[.*?\])\n    rows',src,re.S).group(1))
ALL+=[('auctioneer-reach','auctioneer-sweep'),('auctioneer','auctioneer-sweep'),('auctioneer','auctioneer-laugh'),('curator','curator-ring')]
OWN={('auctioneer-reach','auctioneer-sweep')}
def name(a,b): return a+'-to-'+b.split('-',1)[1] if '-' in b else b+'-to-'+a.split('-',1)[1]
if __name__=='__main__':
    rows=[]
    for a,b in ALL:
        A,o,B=tween(a,b,TS,own=(a,b) in OWN); save(o,name(a,b)); rows.append([A.p,*o,B.p])
    print(len(ALL)); show([rows[-5]+rows[-4],rows[-3]+rows[-2],rows[-1]],'t9.png',2)
