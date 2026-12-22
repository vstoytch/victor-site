# Modelling kit shared by the detailed NEON CITY streets: parametric patches, sweeps, lathes, rounded beams
import numpy as np, json, math
pi=math.pi;rng=np.random.default_rng(6)
WALL,CONC,CTILE,MOS,WOOD,SMOOTH,METAL,CLOTH,PRINT,GLOW,EMIT=range(11)
A=np.array;PATCH=[];TS=[];LIGHTS=[]
nrm=lambda v:v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
class at:
    def __init__(s,t=(0,0,0),ry=0,rz=0,rx=0,sc=1.):
        c,q=math.cos(ry),math.sin(ry);R=A([[c,0,q],[0,1,0],[-q,0,c]]);c,q=math.cos(rz),math.sin(rz);R=R@A([[c,-q,0],[q,c,0],[0,0,1]]);c,q=math.cos(rx),math.sin(rx);s.R=R@A([[1,0,0],[0,c,-q],[0,q,c]]);s.t=A(t,float);s.s=sc
    def __enter__(s):TS.append(s)
    def __exit__(s,*a):TS.pop()
def grid(P,mat,ref=None,N=None,uv=None,tint=(1,1,1),rough=1.,dens=.02,two=False,closed=False,bake=True,mx=4000,em=0.):
    P=np.asarray(P,float);nu,nv=P.shape[:2]
    if N is None:
        if closed:du=np.roll(P[:-1],-1,0)-np.roll(P[:-1],1,0);du=np.concatenate([du,du[:1]])
        else:du=np.gradient(P,axis=0)
        dv=np.gradient(P,axis=1);N=np.cross(du,dv);l=np.linalg.norm(N,axis=-1);bad=l<1e-10
        if bad.any():
            for j in range(nv):
                if bad[:,j].all():N[:,j]=N[:,j-1 if j else 1].mean(0)
        N=nrm(N)
        if ref is not None:
            R=np.broadcast_to(ref,P.shape)
            if (N*R).sum(-1).mean()<0:N=-N
    else:N=nrm(np.broadcast_to(np.asarray(N,float),P.shape))
    lu=np.linalg.norm(np.diff(P,axis=0),axis=-1).mean(1);lv=np.linalg.norm(np.diff(P,axis=1),axis=-1).mean(0)
    cu=np.r_[0,np.cumsum(lu)];cv=np.r_[0,np.cumsum(lv)]
    if uv is None:
        o=rng.random(2)*3 if mat in(WOOD,CONC,METAL,SMOOTH,CLOTH) else (0,0);uv=np.stack(np.broadcast_arrays(cu[:,None]+o[0],cv[None]+o[1]),-1)
    sc=1.
    for t in reversed(TS):P=(P*t.s)@t.R.T+t.t;N=N@t.R.T;sc*=t.s
    cu=cu*sc;cv=cv*sc
    # winding follows the normals
    g=np.cross(P[1:,:-1]-P[:-1,:-1],P[:-1,1:]-P[:-1,:-1])+np.cross(P[1:,1:]-P[:-1,1:],P[1:,1:]-P[1:,:-1])
    flip=(g*(N[:-1,:-1]+N[1:,1:])).sum()<0
    PATCH.append(dict(P=P,N=N,uv=uv,mat=mat,tint=tint,rough=rough,cu=cu,cv=cv,w=int(np.clip(round(cu[-1]/dens)+1,3,mx)),h=int(np.clip(round(cv[-1]/dens)+1,3,mx)),two=two,flip=flip,bake=bake,em=em))
def spl(p,n=6):
    p=A(p,float);q=np.vstack([2*p[0]-p[1],p,2*p[-1]-p[-2]]);o=[]
    for i in range(1,len(q)-2):
        for t in np.arange(n)/n:o.append(.5*(2*q[i]+(q[i+1]-q[i-1])*t+(2*q[i-1]-5*q[i]+4*q[i+1]-q[i+2])*t*t+(3*q[i]-q[i-1]-3*q[i+1]+q[i+2])*t**3))
    return np.vstack([o,p[-1]])
def hard(p,closed=False):
    """polyline -> duplicated points with one normal per segment (sharp edges)"""
    p=A(p,float);q=[];n=[]
    if closed:p=np.vstack([p,p[:1]])
    for a,b in zip(p[:-1],p[1:]):
        t=b-a;t=t/np.linalg.norm(t);q+=[a,b];n+=[(t[1],-t[0])]*2
    return A(q),A(n)
def rrect(w,h,r,k=3):
    r=min(r,w*.499,h*.499);q=[];n=[]
    for i,(sx,sy) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)]):
        for t in np.linspace(i*pi/2,(i+1)*pi/2,k):q.append((sx*(w/2-r)+r*math.cos(t),sy*(h/2-r)+r*math.sin(t)));n.append((math.cos(t),math.sin(t)))
    return A(q+q[:1]),A(n+n[:1])
def sweep(path,side,up,prof,pn=None,mat=CONC,ref=None,scale=None,**k):
    path=A(path,float);side=np.broadcast_to(A(side,float),path.shape);up=np.broadcast_to(A(up,float),path.shape);s=np.ones(len(path)) if scale is None else A(scale)
    prof=A(prof,float);P=path[:,None]+side[:,None]*prof[None,:,:1]*s[:,None,None]+up[:,None]*prof[None,:,1:]*s[:,None,None]
    N=None if pn is None else side[:,None]*pn[None,:,:1]+up[:,None]*pn[None,:,1:]
    grid(P,mat,N=N,ref=ref,**k)
def frames(p,closed=False):
    t=np.gradient(p,axis=0)
    if closed:t[0]=t[-1]=p[1]-p[-2]
    t=nrm(t);a=A([0,1,0.]) if abs(t[0,1])<.9 else A([1.,0,0]);s=[nrm(np.cross(t[0],a))]
    for i in range(1,len(p)):v=s[-1]-t[i]*np.dot(s[-1],t[i]);s.append(nrm(v))
    s=A(s);return s,np.cross(t,s)
def tube(p,r,mat=METAL,k=10,closed=False,cap=True,**kw):
    p=A(p,float);s,u=frames(p,closed);a=np.linspace(0,2*pi,k+1);c=np.stack([np.cos(a),np.sin(a)],-1);r=np.broadcast_to(r,(len(p),)).astype(float)
    if cap and not closed:
        t0=nrm(p[1]-p[0]);t1=nrm(p[-1]-p[-2]);p=np.vstack([p[:1]-t0*r[0]*.35,p[:1]-t0*r[0]*.25,p,p[-1:]+t1*r[-1]*.25,p[-1:]+t1*r[-1]*.35]);s=np.vstack([s[:1]]*2+[s]+[s[-1:]]*2);u=np.vstack([u[:1]]*2+[u]+[u[-1:]]*2);r=np.r_[r[0]*.05,r[0]*.8,r,r[-1]*.8,r[-1]*.05]
    P=p[:,None]+r[:,None,None]*(s[:,None]*c[None,:,:1]+u[:,None]*c[None,:,1:]);grid(P,mat,ref=P-p[:,None],**kw)
def lathe(c,prof,mat=CONC,n=24,A_=0,B_=0,mod=None,sm=0,inside=False,hardp=False,a0=0,**k):
    """prof = (radius,y); A_,B_ add to the radius along x / z; mod(theta,y)->radius factor"""
    prof=A(prof,float);pn=None
    if sm:prof=spl(prof,sm)
    if hardp:prof,pn=hard(prof)
    a=np.linspace(0,2*pi,n+1)+a0;r=prof[None,:,0]*np.ones((n+1,1));y=prof[None,:,1]*np.ones((n+1,1))
    if mod is not None:r=r*mod(a[:,None],y)
    P=np.stack([c[0]+np.cos(a)[:,None]*(r+A_),c[1]+y,c[2]+np.sin(a)[:,None]*(r+B_)],-1)
    N=None
    if pn is not None:N=np.stack([np.cos(a)[:,None]*pn[None,:,0],np.ones((n+1,1))*pn[None,:,1],np.sin(a)[:,None]*pn[None,:,0]],-1)
    if N is None:
        # orientation: profile runs bottom->top on an outside surface
        t=np.gradient(prof,axis=0);ref=np.stack([np.cos(a)[:,None]*t[None,:,1],-np.ones((n+1,1))*t[None,:,0],np.sin(a)[:,None]*t[None,:,1]],-1);grid(P,mat,ref=ref,closed=True,**k)
    else:grid(P,mat,N=N,closed=True,**k)
def ball(c,r,mat=METAL,n=10,m=7,sy=1.,**k):
    t=np.linspace(-pi/2,pi/2,m);lathe(c,np.stack([np.cos(t)*r+1e-5,np.sin(t)*r*sy],-1),mat,n,**k)
def bar(p0,p1,w,h,up=(0,1,0),r=.004,mat=WOOD,k=3,caps=True,bow=0,**kw):
    """rounded beam from p0 to p1; w across, h along 'up'"""
    p0=A(p0,float);p1=A(p1,float);t=nrm(p1-p0);u=A(up,float);u=nrm(u-t*np.dot(u,t));s=np.cross(t,u);q,n=rrect(w,h,r,k);e=min(r,np.linalg.norm(p1-p0)*.3)
    path=A([p0,p0+t*e*.35,p0+t*e,p1-t*e,p1-t*e*.35,p1]);m=[1-2*e/max(w,h),1-.6*e/max(w,h),1,1,1-.6*e/max(w,h),1-2*e/max(w,h)]
    sweep(path,s,u,q,n,mat,scale=m,**kw)
    if caps:
        for p,sg in((p0,-1),(p1,1)):
            a,b=w/2-e*w/max(w,h),h/2-e*h/max(w,h);grid([[p-s*a-u*b,p-s*a+u*b],[p+s*a-u*b,p+s*a+u*b]],mat,N=t*sg,**kw)
def box(x,y,z,w,h,d,mat=CONC,r=.006,**k):
    if w>=d:bar((x-w/2,y+h/2,z),(x+w/2,y+h/2,z),d,h,r=r,mat=mat,**k)
    else:bar((x,y+h/2,z-d/2),(x,y+h/2,z+d/2),w,h,r=r,mat=mat,**k)
def post(x,y,z,w,h,d,mat=WOOD,r=.004,**k):bar((x,y,z),(x,y+h,z),w,d,up=(0,0,1),r=r,mat=mat,**k)   # vertical grain


def world(p,vec=False):
    p=A(p,float)
    for t in reversed(TS):p=(p*t.s)@t.R.T+(0 if vec else t.t)
    return p
def light(o,rgb,u=(0,0,0),v=(0,0,0),n=None,g=0):
    """soft light: a parallelogram o+u*a+v*b (a,b in -.5..+.5); n makes it shine one way only; g = balance group"""
    LIGHTS.append([*world(o),*world(u,True),*world(v,True),*(world(n,True) if n is not None else (0,0,0)),0 if n is None else 1,*rgb,g])
def panel(c,n,w,h,reg,mat=PRINT,em=0.,up=(0,1,0),dens=.03,curve=0,**k):
    """flat picture: reg=(x,y,w,h) in pixels of the 2048 sheet"""
    c=A(c,float);n=nrm(A(n,float));up=A(up,float);r=np.cross(up,n);s=np.linspace(-.5,.5,2 if not curve else 9);t=np.linspace(.5,-.5,2);S,T=np.meshgrid(s,t,indexing='ij')
    P=c+r*(S*w)[...,None]+up*(T*h)[...,None]+n*(curve*(1-(2*S)**2))[...,None];x,y,a,b=reg;grid(P,mat,N=n,uv=np.stack([(x+1+(S+.5)*(a-2))/2048,(y+1+(.5-T)*(b-2))/2048],-1),em=em,dens=dens,**k)
def plane(p,a,b,mat,n,nu=2,nv=2,uv=None,**k):
    """p + a*s + b*t"""
    p,a,b=A(p,float),A(a,float),A(b,float);s,t=np.meshgrid(np.linspace(0,1,nu),np.linspace(0,1,nv),indexing='ij');P=p+a*s[...,None]+b*t[...,None]
    if uv is None:
        o=rng.random(2)*4;uv=np.stack([s*np.linalg.norm(a)+o[0],t*np.linalg.norm(b)+o[1]],-1)
    grid(P,mat,N=n,uv=uv,**k)
