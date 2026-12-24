"""Puts the pictures M1 to M5 into the game: python wire5.py <repo> [scenario]. Safe to run again."""
import sys,re,json,shutil
repo=sys.argv[1]; name=sys.argv[2] if len(sys.argv)>2 else 'gala'; S=f'{repo}/scenarios/{name}/'; O='/tmp/m5/out/'
FILES={**{f'{w}-{v}':f'{w}-{v}' for w in('captain','buyer','dealer','valet') for v in('quarter','side','quarterBack')},'captain-run-strip':'captain-run','buyer-cross-back':'buyer-cross-back','buyer-leave-case':'buyer-leave-case',
 'dealer-startled':'dealer-startled','valet-startled':'valet-startled','delegation-finland-leaving':'delegation-finland-leaving','delegation-finland-turning':'delegation-finland-turning'}
kebab=lambda n:n.replace('quarterBack','quarter-back')
def art(n): return f'art/{kebab(n)}.png'
def walk(n,**k): return {'art':art(n),'frames':16,'steps':2,**k}
def wire(t):
    a=t.get('art','')[4:-4]; L=t.get('looks')
    if a=='delegation-finland': L['leave']=walk('delegation-finland-leaving'); t['changes']=[{'from':L['walk']['art'],'to':L['leave']['art'],'art':art('delegation-finland-turning'),'frames':3}]; return True
    who=a.split('-')[0]
    if not L or who not in('captain','buyer','dealer','valet') or 'cross' not in L: return False
    if a=='buyer': return False                      # without his case there are no sides of him
    out={}
    for k,v in t.items():
        if k in('facing','views'): continue
        out[k]=v
        if k=='color': out['facing']='camera'
        if k=='looks': out['views']={v_:art(f'{who}-{v_}') for v_ in('quarter','side','quarterBack')}
    t.clear(); t.update(out); L=t['looks']
    if who=='captain': L['run']=walk('captain-run',stride=1.15)
    if who=='buyer':
        L['lookBack']=walk('buyer-cross-back')
        if L.get('leave',{}).get('art')=='art/buyer-leave.png': L['leave']=walk('buyer-leave-case')
    if who in('dealer','valet'):
        L['startled']=art(who+'-startled')
    return True
def lines(path):
    T=open(path).read().split('\n'); n=0
    for i,l in enumerate(T):
        m=re.match(r'^(\s*)"([^"]+)": (\{.*\})(,?)$',l)
        if not m or '"looks"' not in l: continue
        t=json.loads(m[3])
        if wire(t): T[i]=m[1]+json.dumps(m[2],ensure_ascii=False)+': '+json.dumps(t,ensure_ascii=False)+m[4]; n+=1
    s='\n'.join(T); json.loads(s); open(path,'w').write(s); print(path,n,'lines')
if __name__=='__main__':
    for a,b in FILES.items(): shutil.copy(O+a+'.png',S+'art/'+kebab(b)+'.png')
    lines(S+'stage.json')
