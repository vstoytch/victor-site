# Procedural, tileable street surfaces for NEON CITY: python3 surfaces.py
# Each material -> <name>_a.jpg (colour with cavity shading) and <name>_n.jpg (normal x, normal y, roughness)
import numpy as np, scipy.fft as sf, cv2, json, sys
from scipy.spatial import cKDTree
from PIL import Image
OUT='../'
def fb(n,beta=2.,lo=1,hi=1e9,seed=0,ax=1.,ay=1.):
    r=np.random.default_rng(seed);w=sf.rfft2(r.standard_normal((n,n)).astype(np.float32),workers=2)
    fy=np.fft.fftfreq(n,1/n)[:,None]*ay;fx=np.arange(n//2+1)[None]*ax;f=np.hypot(fx,fy)
    a=np.where((f>=lo)&(f<=hi),np.maximum(f,1e-3)**(-beta/2),0);a[0,0]=0
    o=sf.irfft2(w*a,(n,n),workers=2);return (o/o.std()).astype(np.float32)
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
blur=lambda a,s:cv2.GaussianBlur(np.tile(a,(1,1)),(0,0),s,borderType=cv2.BORDER_REFLECT) if s<1 else wrapblur(a,s)
def wrapblur(a,s):
    p=int(min(s*3+2,a.shape[0]));b=np.pad(a,p,mode='wrap');return cv2.GaussianBlur(b,(0,0),s)[p:-p,p:-p]
def worley(n,cnt,seed,k=2):
    r=np.random.default_rng(seed);P=r.random((cnt,2));m=min(n,1024);g=(np.arange(m)+.5)/m;X=np.stack(np.meshgrid(g,g),-1).reshape(-1,2)
    d,i=cKDTree(P,boxsize=1).query(X,k=k,workers=2);d=d.reshape(m,m,k).astype(np.float32);i=i.reshape(m,m,k)
    up=lambda a:cv2.resize(a,(n,n),interpolation=cv2.INTER_LINEAR)
    return np.stack([up(d[...,j]) for j in range(k)],-1),cv2.resize(i[...,0].astype(np.float32),(n,n),interpolation=cv2.INTER_NEAREST).astype(int)
def warp(a,dx,dy):
    n=a.shape[0];y,x=np.mgrid[0:n,0:n].astype(np.float32);return cv2.remap(a,(x+dx)%n,(y+dy)%n,cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP)
def save(name,col,h,rough,size,cav=.5,cavr=(3,14),q=86,out=None):
    """h in metres, size = metres covered by the texture"""
    n=h.shape[0];px=size/n;gx=(np.roll(h,-1,1)-np.roll(h,1,1))/(2*px);gy=(np.roll(h,-1,0)-np.roll(h,1,0))/(2*px)
    c=np.ones_like(h)
    for s in cavr:
        s=s*n/2048;d=(h-wrapblur(h,s))/(px*s);c*=np.clip(1+cav*1.5*np.minimum(d,0.12)*1.2,.3,1.12)
    col=np.clip(col*c[...,None],0,1);l=1/np.sqrt(1+gx*gx+gy*gy)
    N=np.stack([-gx*l*.5+.5,-gy*l*.5+.5,np.clip(rough,0,1)],-1)
    A=np.clip(col,0,1)**(1/2.2)
    a=Image.fromarray((A*255+.5).astype(np.uint8));b=Image.fromarray((np.clip(N,0,1)*255+.5).astype(np.uint8))
    a.resize((out or n,)*2,Image.LANCZOS).save(OUT+name+'_a.jpg',quality=84);b.resize((out or n,)*2,Image.LANCZOS).save(OUT+name+'_n.jpg',quality=80,subsampling=0)
    m=col.reshape(-1,3).mean(0);print(name,'mean',m.round(3),flush=True);return m.tolist()
rgb=lambda *c:np.array(c,np.float32)
def mix(a,b,t):return a+(b-a)*t[...,None]


def asphalt():
    n=2048;size=4.;y,x=np.mgrid[0:n,0:n].astype(np.float32)/n
    d1,i1=worley(n,52000,1);d2,i2=worley(n,14000,2);r=np.random.default_rng(3)
    st=1-np.clip(d1[...,0]/.0030,0,1)**2;st2=1-np.clip(d2[...,0]/.0052,0,1)**2;t1=r.random(52000).astype(np.float32)[i1%52000];t2=r.random(14000).astype(np.float32)[i2%14000]
    big=fb(n,2.6,1,20,4);f=fb(n,1.4,40,1000,5);wear=sm(-.4,1.4,fb(n,2.4,2,60,6))
    agg=np.clip(st*(.4+.6*t1),0,1);agg2=np.clip(st2*(t2>.45)*(.4+.6*t2),0,1)
    col=np.ones((n,n,3),np.float32)*rgb(.040,.040,.043);col=mix(col,rgb(.115,.112,.108),agg*.55*(.35+.65*wear));col=mix(col,rgb(.20,.19,.175),agg2*.45*(.3+.7*wear)*(t2>.72));col*=(1+.13*big+.10*f)[...,None]
    dc,_=worley(n,16,8);w=np.abs(cv2.GaussianBlur(dc[...,1]-dc[...,0],(0,0),1.5)+fb(n,2.1,5,400,9)*.006);crk=sm(.0022,.0004,w)*sm(-.1,.8,fb(n,2.4,1,10,10));seal=sm(.010,.006,np.abs(cv2.GaussianBlur(dc[...,1]-dc[...,0],(0,0),2)+fb(n,2.3,3,60,19)*.010))*sm(.7,1.2,fb(n,2.4,1,8,12))
    col=mix(col,rgb(.008,.008,.009),np.clip(crk*.9,0,1));col=mix(col,rgb(.016,.016,.018),seal*.8)
    oil=sm(1.3,2.6,fb(n,2.7,3,60,13));col*=(1-.5*oil)[...,None]
    h=agg*.0011*(.4+.6*wear)+agg2*.0018*wear+f*.00012+big*.0010-crk*.004;h=h*(1-seal*.8)+seal*.0012
    return save('asphalt',np.clip(col,.003,.9),h,.80-.10*wear-.25*seal-.25*oil+.06*f*.5,size,cav=.5,cavr=(2,5))
def pave():
    n=2048;size=2.4;px=size/n;y,x=np.mgrid[0:n,0:n].astype(np.float32)*px;r=np.random.default_rng(5);T=.3;X=x+fb(n,2.2,3,200,1)*.0008;Y=y+fb(n,2.2,3,200,2)*.0008
    c=np.floor(X/T).astype(int)%8;q=np.floor(Y/T).astype(int)%8;u=(X/T)%1-.5;v=(Y/T)%1-.5;D=np.minimum(.5-np.abs(u),.5-np.abs(v))*T;R=r.random((64,6)).astype(np.float32)[q*8+c]
    # square Thai pavement tiles with four pressed grooves
    g1=np.abs(((u*3)%1)-.5)/3*T;g2=np.abs(((v*3)%1)-.5)/3*T;gr=np.minimum(T/6-g1,T/6-g2);gr=np.where(np.minimum(np.abs(u),np.abs(v))<.499,np.minimum(np.abs((u*3+1.5)%1-0.),1-np.abs((u*3+1.5)%1))*T/3,0);gr2=np.minimum((v*3+1.5)%1,1-(v*3+1.5)%1)*T/3;gd=np.minimum(gr,gr2)
    f=fb(n,1.5,30,1000,3);big=fb(n,2.5,1,30,4);red=((c+q)%2).astype(np.float32)
    col=mix(np.ones((n,n,3),np.float32)*rgb(.185,.175,.165),rgb(.20,.105,.075),red*.8);col*=(1+(R[...,0]-.5)*.45+.09*f+.10*big)[...,None]
    e=sm(.0018,.0050,D);gv=sm(.0012,.0040,gd);chip=sm(.9,1.7,fb(n,2.,12,300,6))*sm(.03,.004,D);brk=(R[...,3]>.93).astype(np.float32)
    dirt=sm(.0,2.,fb(n,2.4,2,120,7));gum=sm(.0050,.0040,worley(n,130,8)[0][...,0]*size*.5);col*=(1-.45*dirt)[...,None]*(.55+.45*gv)[...,None];col=mix(col,rgb(.05,.048,.045),np.clip(gum*.7,0,1));col=mix(rgb(.035,.032,.030)*np.ones((n,n,3),np.float32),col,e);col=mix(col,rgb(.16,.15,.14),chip*.5)
    h=(R[...,1]-.5)*.005+u*(R[...,2]-.5)*.010+v*(R[...,4]-.5)*.010+f*.00018-chip*.004-brk*.006;h=-.006+e*(h+.006)-(1-gv)*.0016*e
    return save('pave',np.clip(col,.004,.9),h,.66+.05*f-.18*(1-e)-.2*dirt*.5,size,cav=.5,cavr=(2,6),out=1024)
def wall():
    n=2048;size=4.;f=fb(n,2.2,3,900,1);f2=fb(n,1.4,40,1000,2);tr=fb(n,2.0,6,300,3,ax=1.,ay=2.2);drip=sm(.5,2.,fb(n,2.2,2,300,4,ay=7.));mold=sm(.7,2.,fb(n,2.4,2,200,5));dc,_=worley(n,14,6);w=np.abs(cv2.GaussianBlur(dc[...,1]-dc[...,0],(0,0),1.3)+fb(n,2.1,5,400,9)*.007);crk=sm(.0022,.0004,w)*sm(.3,1.1,fb(n,2.4,1,10,10));peel=sm(1.5,1.62,fb(n,2.3,3,250,11))
    c=np.ones((n,n,3),np.float32)*(.62+.035*f+.035*f2)[...,None];c=mix(c,c*rgb(.52,.47,.40),drip*.65);c=mix(c,rgb(.13,.14,.11),mold*.40);c=mix(c,rgb(.40,.37,.34)*(1+.1*f2)[...,None],peel);c=mix(c,rgb(.06,.055,.05),crk*.8)
    return save('wall',np.clip(c,.01,.95),f*.0007+f2*.00022+tr*.0005-crk*.004-peel*.0022,.80+.05*f2-.1*mold,size,cav=.5,cavr=(3,8),out=1024)
def ctile():
    n=2048;size=2.4;px=size/n;y,x=np.mgrid[0:n,0:n].astype(np.float32)*px;r=np.random.default_rng(5);T=.3;c=np.floor(x/T).astype(int)%8;q=np.floor(y/T).astype(int)%8;u=(x/T)%1-.5;v=(y/T)%1-.5;D=np.minimum(.5-np.abs(u),.5-np.abs(v))*T;R=r.random((64,6)).astype(np.float32)[q*8+c]
    f=fb(n,1.5,30,1000,3);cl=fb(n,2.6,3,200,4);e=sm(.0015,.0030,D);wear=sm(.2,2.,fb(n,2.3,2,60,5));dirt=sm(.012,.0,D-.001)*.5+sm(.7,2.2,fb(n,2.4,2,100,7))*.6
    col=np.ones((n,n,3),np.float32)*rgb(.62,.60,.56);col*=(1+(R[...,0]-.5)*.14+.05*cl+.02*f)[...,None];col=mix(col,rgb(.30,.24,.18),np.clip(dirt,0,1)*.55);chip=sm(1.2,1.8,fb(n,2.,12,300,6))*sm(.02,.002,D);col=mix(col,rgb(.30,.24,.20),chip)
    d,i=worley(n,7,8);w=np.abs(cv2.GaussianBlur(d[...,1]-d[...,0],(0,0),1.2)+fb(n,2.2,6,300,35)*.003);crk=sm(.0022,.0005,w)*sm(.55,.6,R[...,3]);col=mix(col,rgb(.10,.085,.07),crk*.8);col=mix(rgb(.13,.115,.10)*np.ones((n,n,3),np.float32),col,e)
    h=(R[...,1]-.5)*.0012+u*(R[...,2]-.5)*.0025+v*(R[...,4]-.5)*.0025-chip*.0015-crk*.001;h=-.0016+e*(h+.0016)
    return save('ctile',np.clip(col,.01,.9),h,np.where(e>.5,.16+.16*wear+.22*np.clip(dirt,0,1)+chip*.4,.85),size,cav=.4,cavr=(2,5),out=1024)
def mosaic():
    n=2048;size=1.;px=size/n;y,x=np.mgrid[0:n,0:n].astype(np.float32)*px;r=np.random.default_rng(9);T=.1;X=x+fb(n,2.2,3,200,1)*.0004;Y=y+fb(n,2.2,3,200,2)*.0004;c=np.floor(X/T).astype(int)%10;q=np.floor(Y/T).astype(int)%10;u=(X/T)%1-.5;v=(Y/T)%1-.5;D=np.minimum(.5-np.abs(u),.5-np.abs(v))*T;R=r.random((100,6)).astype(np.float32)[q*10+c]
    e=sm(.0010,.0045,D);f=fb(n,2.4,3,200,3);dirt=sm(.3,2.,fb(n,2.4,2,80,5,ay=.4));col=np.ones((n,n,3),np.float32)*.66;col*=(1+(R[...,0]-.5)*.34+.05*f)[...,None];chip=sm(1.0,1.6,fb(n,2.1,10,260,7))*sm(.010,.001,D);col=mix(col,rgb(.34,.28,.23),chip);col=mix(col,col*rgb(.6,.52,.42),dirt*.7);col=mix(rgb(.16,.145,.125)*np.ones((n,n,3),np.float32),col,sm(.0008,.0018,D))
    h=e*.0028+u*(R[...,1]-.5)*.0030+v*(R[...,2]-.5)*.0030+f*.00012-chip*.0016;return save('mosaic',np.clip(col,.01,.9),h,np.where(D>.0014,.10+.08*R[...,3]+.25*dirt+.5*chip,.85),size,cav=.4,cavr=(2,5),out=1024)
if __name__=='__main__':
    J=dict(asphalt=asphalt(),pave=pave(),wall=wall(),ctile=ctile(),mosaic=mosaic());json.dump(J,open('means.json','w'))
