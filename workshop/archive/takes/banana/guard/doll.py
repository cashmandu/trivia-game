"""The museum guard from the side, with arms that bend: cut out of Cashus's sheet C14, nothing drawn but the front of his jacket where the arms hid it."""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
SHEET=Image.open('/home/user/trivia-game/workshop/pictures/C14-Museum-guard.webp').convert('RGB')
K=2                                   # everything is put together at twice the size of the sheet
BOX=(1040,60,1360,722)                # the part of the sheet he stands in
CELL,X0,Y0=4.28,1246,716              # pixels of the sheet in one of the game's; the column of his middle; the floor
W,H=BOX[2]-BOX[0],BOX[3]-BOX[1]
def poly(points,origin,size,k,soft=.6):
    m=Image.new('L',(size[0]*k,size[1]*k),0);ImageDraw.Draw(m).polygon([((x-origin[0])*k,(y-origin[1])*k) for x,y in points],fill=255)
    return m.filter(ImageFilter.GaussianBlur(soft*k))
def background(im):
    """how much each pixel is him and not the plain grey behind him"""
    from scipy import ndimage as ndi
    a=np.asarray(im).astype(int);flat=(a.min(2)>205)&(a.max(2)-a.min(2)<14)
    lab,n=ndi.label(flat);edge=np.unique(np.r_[lab[0],lab[-1],lab[:,0],lab[:,-1]]);bg=np.isin(lab,edge[edge>0])
    return Image.fromarray((~ndi.binary_dilation(bg,iterations=1)*255).astype(np.uint8))
def piece(points,box,cut=True,keep=None):
    """a part of the sheet inside an outline, K times as large, and where its corner is"""
    c=SHEET.crop(box);a=background(SHEET).crop(box) if cut else Image.new('L',c.size,255)
    if keep: d=ImageDraw.Draw(a);d.polygon([(x-box[0],y-box[1]) for x,y in keep],fill=255)
    size=(c.width*K,c.height*K);c=c.resize(size,Image.BICUBIC).convert('RGBA');m=poly(points,box,(box[2]-box[0],box[3]-box[1]),K)
    m=Image.fromarray(np.minimum(np.asarray(m),np.asarray(a.resize(size,Image.BILINEAR))));c.putalpha(m);return c,np.array(box[:2],float)
# his arm on the near side, in the sheet
S,E,WR=np.array([1278,222.]),np.array([1205,265.]),np.array([1117,246.])
UPPER=[(1262,193),(1275,190),(1290,195),(1300,207),(1303,222),(1300,248),(1290,257),(1270,266),(1250,274),(1230,281),(1212,286),(1203,287.5),(1192,286),(1183,270),(1186,250),(1197,243),(1212,239),(1222,235),(1236,226),(1246,212),(1254,200)]
FORE=[(1121,231.5),(1140,235),(1151,238),(1160,239),(1170,241),(1183,242),(1197,242),(1212,240),(1224,250),(1227,266),(1220,281),(1203,288),(1190,286),(1170,282),(1140,275),(1118,271),(1117,260),(1111,257),(1111,247),(1114,238)]
PALM=[(1121,232),(1117,248),(1111,249),(1102,246),(1095,240),(1090,229),(1086,216),(1078,204),(1077,196),(1082,196),(1079,188),(1078,180),(1083,177),(1092,179),(1102,193),(1110,210),(1116,226)]
FARPALM=[(1134,207),(1133,213),(1128,224),(1120,221),(1112,212),(1108,200),(1103,186),(1099,168),(1099,158),(1102,151),(1108,152),(1117,165),(1123,183),(1129,200)]
GRIP=[(511,353),(514,345),(520,340.5),(530,341.5),(540,342),(550,347),(561,351),(561.5,354.5),(554,355),(558,360),(564,366),(562,371.5),(557,370.5),(559.5,374),(557,377.5),(552,377.5),(554,379),(546,381),(537,381),(529,376),(520,371),(512,365),(508,360)]
def flipped(c): return c.transpose(Image.FLIP_LEFT_RIGHT)
PARTS={}
def load():
    PARTS['upper']=piece(UPPER,(1170,180,1310,295))
    PARTS['fore']=piece(FORE,(1105,225,1235,295),keep=[(1109,232),(1124,231),(1121,262),(1109,260)])
    PARTS['palm']=piece(PALM,(1070,170,1130,255))
    PARTS['far palm']=piece(FARPALM,(1090,145,1140,230))
    c,o=piece(GRIP,(500,335,570,385),cut=False);PARTS['grip']=(flipped(c),np.array([-570.,335.])) # mirrored: x becomes -x
# each part: the two ends of its bone in the sheet
BONE={'upper':(S,E),'fore':(E,WR),'palm':(np.array([1117,241.]),np.array([1090,195.])),'far palm':(np.array([1129,215.]),np.array([1106,165.])),'grip':(np.array([-512,353.]),np.array([-548,362.]))}
def put(canvas,name,a,b,stretch=True,dark=1.,clip=None):
    """draws a part so that its bone goes from a to b"""
    im,o=PARTS[name];p,q=BONE[name];d0,d1=q-p,np.asarray(b,float)-a
    l0,l1=np.hypot(*d0),np.hypot(*d1);s=l1/l0 if stretch else 1.
    u0,u1=d0/l0,d1/l1;n0,n1=np.array([-u0[1],u0[0]]),np.array([-u1[1],u1[0]])
    # from the canvas back to the part: along the bone by 1/s, across as it is
    M=np.outer(u0,u1)/s+np.outer(n0,n1);origin=np.array(BOX[:2],float)
    c=(p-o)-M@(np.asarray(a,float)-origin)
    t=im.transform(canvas.size,Image.AFFINE,(M[0,0],M[0,1],c[0]*K,M[1,0],M[1,1],c[1]*K),Image.BICUBIC)
    if dark!=1: r,g,bl,al=t.split();t=Image.merge('RGBA',[x.point(lambda v:int(v*dark)) for x in (r,g,bl)]+[al])
    if clip is not None: t.putalpha(Image.fromarray(np.minimum(np.asarray(t.split()[3]),np.asarray(clip))))
    canvas.alpha_composite(t)
def elbow(s,w,l1=float(np.hypot(*(E-S))),l2=float(np.hypot(*(WR-E)))):
    """where the elbow goes, below the line from the shoulder to the wrist"""
    s,w=np.asarray(s,float),np.asarray(w,float);d=w-s;r=np.hypot(*d)
    if r>=l1+l2-.5: return s+d*l1/(l1+l2)
    a=(l1**2-l2**2+r**2)/(2*r);h=np.sqrt(max(0,l1**2-a**2));u=d/r;n=np.array([-u[1],u[0]])
    one,two=s+u*a+n*h,s+u*a-n*h
    return one if one[1]>two[1] else two
def body():
    """him without his arms"""
    c=SHEET.crop(BOX).resize((W*K,H*K),Image.BICUBIC).convert('RGBA')
    a=np.asarray(background(SHEET).crop(BOX).resize((W*K,H*K),Image.BILINEAR)).copy()
    c.putalpha(Image.fromarray(a))
    q=lambda pts:[((x-BOX[0])*K,(y-BOX[1])*K) for x,y in pts]
    # take the arms off
    gone=poly([(1070,140),(1140,140),(1140,200),(1190,222),(1212,212),(1232,196),(1245,186),(1249,196),(1236,218),(1262,192),(1275,189),(1292,194),(1302,207),(1304,222),(1302,250),(1300,262),(1300,300),(1200,300),(1060,300)],BOX,(W,H),K,.3)
    arr=np.asarray(c).copy();arr[...,3]=np.minimum(arr[...,3],255-np.asarray(gone))
    yy,xx=np.mgrid[:H*K,:W*K];x=xx/K+BOX[0];y=yy/K+BOX[1]
    arr[...,3]=np.where((x<1165)&~((y>600)&(x>1180)),0,arr[...,3]) # the man beside him on the sheet
    fade=np.clip((y-292)/22,0,1);inside=(x>1203)&(x<1302)&(y<316)&(y>284) # his jacket under the arm goes over into the new front of it
    arr[...,3]=np.where(inside,np.minimum(arr[...,3],fade*255),arr[...,3]);c=Image.fromarray(arr.astype(np.uint8))
    # the front of the jacket behind them
    f=Image.new('RGBA',c.size,(0,0,0,0));d=ImageDraw.Draw(f)
    front=[(1249,186),(1236,199),(1226,213),(1218,229),(1213,246),(1210,264),(1207.5,285),(1206.5,302),(1206,318),(1303,318),(1304,302),(1306,262),(1308,215),(1296,190),(1275,186)]
    d.polygon(q(front),fill=(46,71,58,255))
    base=np.asarray(f).astype(float).copy();yy,xx=np.mgrid[:H*K,:W*K];x=xx/K+BOX[0];y=yy/K+BOX[1]
    edge=np.interp(y,[186,199,213,229,246,264,285,302,318],[1249,1236,1226,1218,1213,1210,1207.5,1206.5,1206])
    t=np.clip((x-edge)/70,0,1);shade=np.where(t<.12,1.0-.25*(1-t/.12),1.05-.42*np.clip((t-.25)/.6,0,1)) # rounded: lit in front, darker to the arm
    for i,v in enumerate((50,76,62)): base[...,i]=np.where(base[...,3]>0,v*shade,0)
    f=Image.fromarray(base.clip(0,255).astype(np.uint8));d=ImageDraw.Draw(f)
    # shirt and tie go down behind the lapel
    d.polygon(q([(1249,184),(1244,190),(1236,200),(1229,211),(1226,219),(1231,220),(1240,209),(1249,197)]),fill=(29,31,33,255))
    lapel=[(1252,198),(1243,209),(1234,221),(1228,234),(1222,252),(1216,270),(1211,284)]
    d.line(q(lapel),fill=(24,36,30,255),width=3*K//2,joint='curve')
    d.line(q([(x,y) for x,y in front[1:9]]),fill=(22,30,26,255),width=K,joint='curve')
    f=f.filter(ImageFilter.GaussianBlur(.8));g=np.asarray(f).copy();g[...,3]=np.where(x>1250,np.minimum(g[...,3],a),g[...,3]);f=Image.fromarray(g);f.alpha_composite(c)
    knob=SHEET.crop((1205,312,1212,324)).resize((7*K,12*K),Image.BICUBIC).convert('RGBA');knob.putalpha(poly([(1206.5,314),(1210,313),(1211.5,318),(1210,323),(1206.5,322)],(1205,312),(7,12),K,.4));f.alpha_composite(knob,((1207-BOX[0])*K,(285-BOX[1])*K)) # the top button
    return f
if __name__=='__main__':
    load();b=body();out=Image.new('RGBA',(b.width*3,b.height),(214,218,224,255))
    out.alpha_composite(b,(0,0))
    c=body();far=np.array([1266.,210.])
    fw=np.array([1128.,215.]);e=elbow(far,fw);
    layer=Image.new('RGBA',b.size,(0,0,0,0));put(layer,'upper',far,e,dark=.8);put(layer,'fore',e,fw,dark=.85);put(layer,'far palm',fw,fw+[-23,-50],False)
    layer.alpha_composite(c);e=elbow(S,WR);put(layer,'fore',e,WR);put(layer,'upper',S,e);put(layer,'palm',WR,WR+[-27,-46],False);out.alpha_composite(layer,(b.width,0))
    layer=body();w=np.array([1190.,262.]);e=elbow(S,w);put(layer,'fore',e,w);put(layer,'grip',w,w+[-40,-20],False);put(layer,'upper',S,e);out.alpha_composite(layer,(b.width*2,0))
    out.crop((0,0,out.width,800)).convert('RGB').save('/tmp/doll.png');print(out.size)
