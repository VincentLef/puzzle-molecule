"""Draws the blackboard, frame and chalk tray backgrounds into design/assets."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter, ImageDraw
ASSETS=Path(__file__).resolve().parent.parent/'assets'
rng=np.random.default_rng(7)
def noise(w,h,cx,cy):
    a=rng.random((max(2,int(h/cy)+2),max(2,int(w/cx)+2)))*255
    return np.asarray(Image.fromarray(a.astype('uint8')).resize((w,h),Image.BICUBIC)).astype('float32')/255-.5
def board(w,h):
    n=noise(w,h,700,420)*.5+noise(w,h,260,150)*.35+noise(w,h,90,60)*.12
    # wiped arcs left by the eraser
    im=Image.new('L',(w//4,h//4),0)
    for i in range(26):
        l=Image.new('L',im.size,0);d=ImageDraw.Draw(l)
        x,y=rng.integers(-60,w//4),rng.integers(-30,h//4);L=rng.integers(120,330);r=rng.integers(-60,60)
        d.line([(x+t*L/12,y+r*(t/12)**2) for t in range(13)],fill=int(rng.integers(8,26)),width=int(rng.integers(16,34)))
        im=Image.fromarray(np.clip(np.asarray(im).astype(int)+np.asarray(l.filter(ImageFilter.GaussianBlur(5))),0,255).astype('uint8'))
    sm=np.asarray(im.resize((w,h),Image.BICUBIC)).astype('float32')/255
    streak=noise(w,h,160,3)*sm*.5
    v=n*.11+sm*.30+streak*.5+noise(w,h,2,2)*.035
    base=np.array([33,43,41],'float32')
    yy,xx=np.mgrid[0:h,0:w];vg=((xx/w-.5)**2+(yy/h-.5)**2)*.35
    return np.clip(base*(1-vg[...,None])+v[...,None]*np.array([150,162,156]),0,255)
def wood(w,h,horiz=True,b=(126,84,50)):
    if not horiz:return wood(h,w,True,b).transpose(1,0,2)
    v=noise(w,h,500,14)*.35+noise(w,h,260,4)*.3+noise(w,h,60,2)*.12
    return np.clip(np.array(b,'float32')*(1+v[...,None]),0,255)
def make(w,h,f,tray,out,s=2):
    w*=s;h*=s;f*=s;tray*=s
    a=board(w,h)
    a[:f]=wood(w,f);a[:, :f]=wood(f,h,False);a[:,-f:]=wood(f,h,False);a[:f]=wood(w,f)
    def shade(sl,ax,vals):
        k=np.linspace(*vals,a[sl].shape[ax]);a[sl]*=k[:,None,None] if ax==0 else k[None,:,None]
    shade(np.s_[:f],0,(1.25,.8));shade(np.s_[:,:f],1,(1.15,.75));shade(np.s_[:,-f:],1,(.75,1.1))
    sh=9*s
    a[f:f+sh,f:-f]*=np.linspace(.45,1,sh)[:,None,None];a[f:-f,f:f+sh]*=np.linspace(.6,1,sh)[None,:,None]
    if tray:
        t=h-tray;lip=int(tray*.3)
        a[t:]=wood(w,tray,b=(104,67,39));a[t:t+8*s]*=np.linspace(.35,.9,8*s)[:,None,None]
        a[h-lip:]=wood(w,lip,b=(142,96,58))*np.linspace(1.15,.7,lip)[:,None,None]
        a[h-lip:h-lip+2*s]*=1.2
        # chalk dust on the shelf
        d=np.clip(noise(w,tray-lip,120,14)+noise(w,tray-lip,3,3)*.7-.12,0,1)[...,None]*.5
        a[t+8*s:h-lip]=(a[t:h-lip]*(1-d)+225*d)[8*s:]
    else:
        a[-f:]=wood(w,f)*np.linspace(1.1,.7,f)[:,None,None]
    Image.fromarray(np.clip(a,0,255).astype('uint8')).save(ASSETS/out,quality=84)
make(1280,800,20,104,'desk.jpg')
make(1280,800,20,0,'plain.jpg')
make(390,844,10,128,'phone.jpg')
make(1280,560,20,0,'styles.jpg')
rng=np.random.default_rng(7)
make(390,844,10,0,'phone-plain.jpg')
