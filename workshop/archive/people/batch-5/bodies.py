"""Which guests share one body: the same outline in the picture from the front (glass and gloves aside)."""
from PIL import Image
import numpy as np,os
def bodies(A):
    G=[]
    for s in('man','woman'):
        for i in range(1,46):
            f=f'{A}guest-{s}-{i}.png'
            if not os.path.exists(f): continue
            m=np.array(Image.open(f).convert('RGBA'))[...,3]>0
            for q in G:
                if q[0].shape==m.shape and (q[0]^m).sum()<120: q[1].append(f'guest-{s}-{i}'); break
            else: G.append((m,[f'guest-{s}-{i}']))
    return [q[1] for q in G]
if __name__=='__main__':
    import sys
    for v in bodies(sys.argv[1]+'/scenarios/gala/art/'): print(len(v),' '.join(x[6:] for x in v))
