# SOI 6 for NEON CITY, "Ultra" graphics: models the lane and its twelve bars, places every light,
# packs the light atlas and writes the viewer files plus the input for bake.c
from kit import *
import gzip
W='/tmp/wr/'
X0,X1,Z0,Z1,ZC=177.,215.,65.,103.,84.;SLN,SBD=3.6,6.4;L0,L1=ZC-SLN,ZC+SLN;NBK,SBK=L0-SBD,L1+SBD;BW=(X1-X0)/6;FY=.145;HC=3.3;HT=14.6
lin=lambda h:tuple(((c/255)/12.92 if c/255<.04045 else ((c/255+.055)/1.055)**2.4) for c in((h>>16)&255,(h>>8)&255,h&255))
COL=[lin(c) for c in(0xff3ab8,0xffb52a,0x3ae8ff,0xff3a5a,0x9a6aff,0x6aff5a,0xff5ac8,0xffd21a,0xff2a4a,0x2affc0,0xff7a1a,0xffc02a)]
HB=[11,HT,11,HT,11,11,HT,11,11,HT,11,HT];POOL=(1,4,7,10)
mul=lambda c,k:tuple(v*k for v in c);mixc=lambda a,b,t:tuple(x+(y-x)*t for x,y in zip(a,b))
WARM=(1.,.62,.30);COOL=(.86,.94,1.);R_=lambda a=0,b=1:float(rng.uniform(a,b));pick=lambda s:s[int(rng.integers(len(s)))]
IRON=(.055,.055,.06);STEEL=(.56,.57,.58);BRASS=(.80,.55,.22);ALU=(.62,.63,.64);RUST=(.32,.17,.10)
PO=lambda i:((i%8)*256,0,256,384);BOARD=lambda i:((i%4)*384,384,384,512);BAN=lambda i:(1536,384+(i%4)*128,512,128)
cyl=lambda p,q,r,mat=METAL,k=8,**kw:tube([p,(A(p,float)+A(q,float))/2,q],r,mat,k,**kw)

def bottle(x,y,z,s,t,lab,n=9):
    r=.034*s;h=.27*s
    lathe((x,y,z),[(.001,0),(r*.95,0),(r,.01),(r,h*.52),(r*.72,h*.68),(r*.36,h*.78),(r*.36,h*.97),(r*.42,h*.975),(r*.42,h),(.001,h)],SMOOTH,n,tint=t,rough=.45,dens=.04);lathe((x,y+h*.16,z),[(r*1.02,0),(r*1.02,h*.26)],SMOOTH,n,tint=lab,rough=3.,dens=.04)
BT=[((.10,.035,.008),(.75,.62,.35)),((.015,.09,.03),(.80,.78,.70)),((.42,.46,.50),(.12,.2,.55)),((.35,.02,.03),(.85,.8,.7)),((.02,.05,.22),(.8,.8,.8)),((.5,.30,.04),(.45,.04,.04)),((.62,.62,.60),(.03,.03,.03)),((.03,.02,.02),(.65,.48,.12))]
def frame(c,n,w,h,t=.025,d=.02,mat=WOOD,tint=(1,1,1)):
    c=A(c,float);n=A(n,float);r=np.cross((0,1,0),n)
    for s in(-1,1):bar(c+r*s*(w/2)-A([0,h/2+t/2,0]),c+r*s*(w/2)+A([0,h/2+t/2,0]),t,d,up=n,r=.004,mat=mat,tint=tint,dens=.05);bar(c+A([0,s*h/2,0])-r*(w/2),c+A([0,s*h/2,0])+r*(w/2),t,d,up=n,r=.004,mat=mat,tint=tint,dens=.05)
def poster(c,n,i,w=.5,fr=False):
    n=A(n,float);rr=A([0,1,0]);panel(A(c)+n*.012,n,w,w*1.5,PO(i),dens=.05)
    if fr:frame(A(c)+n*.012,n,w,w*1.5,tint=(.5,.5,.5))
def table_top_things():pass

# ------------------------------------------------------------------ one bar, seen from the lane: u to the right, v from the back wall to the front
def bar_room(b):
    s=-1 if b<6 else 1;i=b%6;c=COL[b];cx=BW/2;pool=b in POOL;w=BW
    wallc=mixc((.55,.50,.46),mul(c,.55),.62);low=[(.42,.30,.22),(.20,.17,.19),(.30,.22,.16),(.12,.16,.20)][b%4]
    H=HC-FY
    # shell
    plane((.07,1.02,0),(w-.14,0,0),(0,H-1.02,0),WALL,(0,0,1),tint=wallc,dens=.045)
    for u0,n in((.07,1),(w-.07,-1)):
        plane((u0,1.02,0),(0,0,SBD-.30),(0,H-1.02,0),WALL,(n,0,0),tint=mul(wallc,.92),dens=.05)
        for k in range(12):z0=.02+k*(SBD-.34)/12;post(u0+n*.010,0,z0+(SBD-.34)/24,.02,1.0,(SBD-.34)/12-.006,WOOD,r=.004,tint=mul((2.2,2.,1.9),low[0]*1.6),dens=.07,caps=False)
        bar((u0+n*.022,1.02,0),(u0+n*.022,1.02,SBD-.32),.045,.05,r=.01,mat=WOOD,dens=.06)
    plane((0,H-.002,0),(w,0,0),(0,0,SBD),WALL,(0,-1,0),tint=(.30,.28,.27),dens=.07)
    plane((0,.004,0),(w,0,0),(0,0,SBD),CTILE,(0,1,0),uv=None,tint=[(1,.97,.9),(1.,.88,.86),(.92,.86,.76),(.88,.94,.98)][b%4],dens=.030)
    # backlit bottle shelves
    a,z=1.55,w-1.55;plane((a,1.15,.012),(z-a,0,0),(0,1.62,0),EMIT,(0,0,1),tint=mixc(c,(1,1,1),.12),em=.55,dens=.1)
    light((cx,1.95,.10),mul(mixc(c,(1,1,1),.12),1.5),u=(z-a,0,0),v=(0,1.4,0),n=(0,0,1),g=0)
    for u in(a-.03,cx,z+.03):post(u,1.05,.11,.045,1.82,.22,WOOD,dens=.05)
    for y in(1.12,1.66,2.20):
        bar((a-.03,y,.12),(z+.03,y,.12),.23,.03,r=.004,mat=WOOD,dens=.05);u=a+.09
        while u<z-.08:
            if abs(u-cx)>.07:t,l=pick(BT);bottle(u,y+.016,.11+R_(-.035,.035),R_(1.0,1.42),t,l)
            u+=R_(.085,.135)
    bar((a-.08,2.88,.13),(z+.08,2.88,.13),.28,.06,r=.01,mat=WOOD,dens=.05)
    box(cx,0,.21,w-2.9,.90,.42,WOOD,r=.01,tint=(.8,.75,.7),dens=.05);bar((1.4,.92,.22),(w-1.4,.92,.22),.48,.035,r=.01,mat=WOOD,dens=.05)
    # glass-door fridge
    fw=[(.75,.05,.05),(.05,.16,.42),(.72,.72,.72)][b%3];box(.78,0,.33,.96,2.02,.60,SMOOTH,r=.02,tint=fw,rough=1.6,dens=.05);panel((.78,1.0,.638),(0,0,1),.80,1.62,(0,896,512,1024),em=1.15,dens=.08)
    for q in(-1,1):post(.78+q*.415,.17,.64,.035,1.66,.03,METAL,tint=ALU,dens=.05)
    for y in(.18,1.82):bar((.36,y,.64),(1.20,y,.64),.03,.035,r=.004,mat=METAL,tint=ALU,dens=.05)
    cyl((1.17,.75,.67),(1.17,1.25,.67),.012,tint=IRON);panel((.78,1.925,.637),(0,0,1),.86,.17,(960+(b%4)*256,1800,250,96),GLOW,em=1.1,dens=.08)
    light((.78,1.0,.72),mul((.62,.82,1.),1.15),u=(.75,0,0),v=(0,1.5,0),n=(0,0,1),g=1)
    # television, board, photos
    tu=w-.83;box(tu,2.12,.10,1.12,.68,.07,SMOOTH,r=.012,tint=(.012,.012,.014),rough=2.,dens=.05);panel((tu,2.46,.137),(0,0,1),1.05,.60,(960,1900,256,144),GLOW,em=1.3,dens=.08);light((tu,2.46,.17),(.10,.42,.14),u=(1,0,0),v=(0,.55,0),n=(0,0,1),g=1)
    panel((tu,1.52,.02),(0,0,1),.62,.83,BOARD(b),dens=.04);panel((.80,2.42,.012),(0,0,1),.95,.48,(1024,896,512,256),dens=.05)
    if b%2:panel((cx,2.98,.012),(0,0,1),1.4,.30,(1024,1152,512,128),dens=.05)
    # counter: padded front, wooden top, foot rail
    for q in(-1,1):post(cx+q*2.11,0,1.29,.08,1.0,.58,WOOD,dens=.05)
    plane((cx-2.1,0,1.545),(4.2,0,0),(0,1.0,0),WOOD,(0,0,1),tint=(.6,.55,.5),dens=.05);vin=[(.42,.02,.03),(.05,.05,.055),(.30,.05,.16),(.05,.12,.10)][b%4]
    for p in range(7):
        for q in range(2):
            g=np.linspace(-1,1,9);S,T=np.meshgrid(g,g,indexing='ij');bul=(1-S**6)*(1-T**6);uu=cx-1.8+p*.6;yy=.30+q*.42;P=np.stack([uu+S*.292,yy+T*.202,1.555+.045*bul**.5],-1);grid(P,SMOOTH,ref=(0,0,1),tint=vin,rough=2.6,dens=.035)
            ball((uu+.3,yy+.21,1.566),.010,tint=BRASS,dens=.05) if p<6 else None
    bar((cx-2.22,1.035,1.31),(cx+2.22,1.035,1.31),.64,.07,r=.022,mat=WOOD,tint=(1.5,1.35,1.2),dens=.03);bar((cx-2.12,.945,1.60),(cx+2.12,.945,1.60),.02,.016,r=.004,mat=EMIT,tint=mixc(c,(1,1,1),.25),em=3.2,dens=.1)
    light((cx,.94,1.66),mul(c,1.5),u=(4.2,0,0),n=nrm(A([0,-.5,1.])),g=0)
    tube([(cx-2.1,.20,1.80),(cx,.20,1.80),(cx+2.1,.20,1.80)],.022,METAL,10,tint=BRASS,dens=.04)
    for q in(-2.,-.7,.7,2.):cyl((cx+q,.20,1.80),(cx+q,.20,1.56),.012,tint=BRASS)
    # on the counter: beer tap, glasses, napkins, ashtray, jar
    y=1.07;lathe((cx-.35,y,1.22),[(.07,0),(.07,.015),(.035,.03),(.03,.30),(.05,.34),(.05,.40),(.001,.43)],METAL,16,sm=2,tint=STEEL,dens=.03)
    for q in(-1,1):cyl((cx-.35,y+.33,1.22),(cx-.35+q*.09,y+.33,1.28),.012,tint=STEEL);cyl((cx-.35+q*.09,y+.33,1.28),(cx-.35+q*.09,y+.29,1.29),.008,tint=STEEL);cyl((cx-.35+q*.085,y+.34,1.27),(cx-.35+q*.09,y+.50,1.25),.014,SMOOTH,tint=[(.6,.04,.04),(.04,.25,.08)][q>0])
    for k in range(6):x=cx+R_(.7,2.);lathe((x,y,R_(1.12,1.5)),[(.001,.004),(.030,.0),(.036,.13),(.033,.13),(.028,.01),(.001,.012)],SMOOTH,12,tint=(.55,.60,.60) if k%2 else (.62,.40,.10),rough=.6,dens=.04)
    box(cx-1.55,y,1.40,.12,.13,.10,METAL,r=.01,tint=STEEL);panel((cx-1.55,y+.065,1.452),(0,0,1),.10,.10,(512+(b%4)*128,896,128,128))
    lathe((cx+1.0,y,1.44),[(.05,0),(.06,.03),(.055,.03),(.045,.012),(.001,.01)],SMOOTH,14,tint=(.1,.1,.11))
    # ceiling: two strip lights in dusty trays, conduit, a fan or the pool lamp
    for f in(.3,.7):
        u=w*f;box(u,H-.075,3.2,1.30,.055,.15,METAL,r=.008,tint=(.75,.75,.72),rough=2.,dens=.06);cyl((u-.60,H-.10,3.2),(u+.60,H-.10,3.2),.017,EMIT,8,tint=(1.,.97,.92),em=7.,dens=.1)
        for q in(-1,1):cyl((u+q*.60,H-.10,3.2),(u+q*.64,H-.10,3.2),.019,SMOOTH,8,tint=(.7,.7,.68))
        light((u,H-.13,3.2),mul((1.,.93,.82),1.55),u=(1.2,0,0),g=1)
        cyl((u,H-.02,3.2),(u,H-.02,.05),.011,SMOOTH,6,tint=(.7,.69,.64),dens=.06)
    if pool:
        z=4.15;gr=(.012,.085,.045)
        for q in(-1,1):plane((cx-.78,2.32,z+q*.24),(1.56,0,0),(0,.17,-q*.17),SMOOTH,(0,.6,q),tint=gr,rough=2.,two=True,dens=.05);plane((cx+q*.78,2.32,z-.24),(-q*.17,.17,.07),(0,0,.48),SMOOTH,(q,.6,0),tint=gr,rough=2.,two=True,dens=.05);cyl((cx+q*.5,2.49,z),(cx+q*.5,H,z),.004,k=5,tint=IRON)
        bar((cx-.72,2.485,z),(cx+.72,2.485,z),.16,.02,r=.004,mat=SMOOTH,tint=gr);plane((cx-.70,2.335,z-.18),(1.4,0,0),(0,0,.36),EMIT,(0,-1,0),tint=(1.,.88,.66),em=5.,dens=.1);light((cx,2.32,z),mul((1.,.84,.56),3.4),u=(1.4,0,0),v=(0,0,.36),n=(0,-1,0),g=1)
        # the table
        gw=(.012,.17,.055);plane((cx-1.0,.861,z-.52),(2.0,0,0),(0,0,1.04),CLOTH,(0,1,0),tint=gw,dens=.014);box(cx,.60,z,2.16,.22,1.20,WOOD,r=.02,dens=.03)
        for q in(-1,1):
            bar((cx-1.13,.865,z+q*.60),(cx+1.13,.865,z+q*.60),.125,.075,r=.022,mat=WOOD,tint=(1.4,1.2,1.1),dens=.02);bar((cx+q*1.08,.865,z-.62),(cx+q*1.08,.865,z+.62),.125,.075,r=.022,mat=WOOD,tint=(1.4,1.2,1.1),dens=.02)
            for e in(-1,1):bar((cx+e*.52-.43,.884,z+q*.515),(cx+e*.52+.43,.884,z+q*.515),.05,.04,r=.014,mat=CLOTH,tint=mul(gw,.9),dens=.02)
            bar((cx+q*.995,.884,z-.43),(cx+q*.995,.884,z+.43),.05,.04,r=.014,mat=CLOTH,tint=mul(gw,.9),dens=.02)
            for e in(-1,1):lathe((cx+q*.90,0,z+e*.42),[(.07,0),(.075,.03),(.05,.06),(.045,.18),(.075,.36),(.085,.46),(.06,.52),(.08,.60)],WOOD,18,sm=2,dens=.03)
        for px,pz in((-1.03,-.55),(0,-.57),(1.03,-.55),(-1.03,.55),(0,.57),(1.03,.55)):lathe((cx+px,.800,z+pz),[(.001,.004),(.045,.0),(.060,.085),(.066,.107),(.072,.106)],SMOOTH,16,tint=(.012,.012,.012),rough=3.,dens=.03)
        for k in range(18):
            q=k%3-1;e=-1 if k<9 else 1;ball((cx+q*.25+.52*(1 if (k//3)%3==0 else -1 if (k//3)%3==1 else 0),.904,z+e*.60),.007,SMOOTH,6,4,tint=(.8,.78,.7),dens=.05)
        u=.11 if b%2 else w-.11;n=1 if b%2 else -1
        for y in(.55,1.45):bar((u+n*.02,y,2.55),(u+n*.02,y,3.25),.05,.05,r=.006,mat=WOOD,dens=.05)
        for k in range(5):tube([(u+n*.05,.10,2.62+k*.13),(u+n*.035,.8,2.62+k*.13),(u+n*.02,1.52,2.62+k*.13)],[.014,.011,.006],WOOD,7,tint=(3.2,2.8,2.2),dens=.05)
    else:
        z=4.1;cyl((cx,H-.28,z),(cx,H,z),.014,tint=STEEL);lathe((cx,H-.40,z),[(.001,0),(.06,.005),(.095,.04),(.095,.09),(.05,.12),(.001,.125)],METAL,20,sm=2,tint=BRASS,dens=.03)
        for k in range(4):t=k*pi/2+.4;d=A([math.cos(t),0,math.sin(t)]);q=A([-d[2],0,d[0]]);g=np.linspace(0,1,8);P=np.stack([A([cx,H-.34,z])+d*(.10+g*.58)[:,None]+q*(e*(.05+.025*np.sin(g*pi)))[:,None]+A([0,1,0])*(e*.018) for e in(-1,0,1)],1);grid(P,WOOD,ref=(0,1,0),two=True,tint=(1.4,1.2,1.1),dens=.04)
        light((cx,H-.46,z),mul(WARM,.55),g=1);lathe((cx,H-.47,z),[(.001,0),(.05,.01),(.065,.045),(.04,.075)],EMIT,16,sm=2,tint=(1.,.80,.50),em=3.,dens=.1)
    # walls: posters, neon icon, speakers, flags, a little red shrine shelf
    for u0,n,k in((.075,1,b*3),(w-.075,-1,b*3+5)):
        poster((u0,1.72,2.05),(n,0,0),k,.52);poster((u0,1.80,3.75+.35*(b%2)),(n,0,0),k+3,.60,True);panel((u0+n*.012,1.36,5.45),(n,0,0),.46,.345,(1536,896,512,384),dens=.05) if b%3==0 else None
        box(u0+n*.12,2.42,5.3,.22,.46,.28,SMOOTH,r=.015,tint=(.02,.02,.022),rough=3.,dens=.05);panel((u0+n*.236,2.65,5.3),(n,0,0),.24,.42,(1536,1728,240,320),dens=.06)
        ic=(b+(0 if n>0 else 3))%6;ccol=[lin(q) for q in(0xffc21a,0x2ae0ff,0xff2a5a,0xb06aff,0x4aff7a,0xffe23a)][ic]
        panel((u0+n*.05,2.55,2.95),(n,0,0),.42,.63,(960+ic*170,1536,170,256),GLOW,em=1.5,dens=.08);light((u0+n*.10,2.55,2.95),mul(ccol,.55),u=(0,0,.3),v=(0,.4,0),g=0)
    for k in range(22):
        u=.35+k*(w-.7)/22;sg=.10*math.sin(k/21*pi);P=A([[(u,2.98-sg,5.95),(u+.10,2.76-sg,5.96)],[(u+.22,2.98-sg-.004,5.95),(u+.12,2.76-sg,5.96)]]);grid(P,CLOTH,ref=(0,0,1),two=True,tint=pick([(.75,.05,.05),(.04,.14,.55),(.85,.85,.82),(.05,.4,.12),(.8,.55,.05)]),dens=.08)
    sx=w-.32 if b%2 else 1.62;box(w-.30,2.90,.16,.34,.03,.28,WOOD,tint=(3,.5,.4));box(w-.30,2.93,.10,.26,.16,.10,WOOD,tint=(5,.4,.2),r=.01)
    for q in(-1,1):cyl((w-.30+q*.10,2.93,.22),(w-.30+q*.10,2.99,.22),.008,EMIT,6,tint=(1.,.10,.05),em=3.)
    bar((cx+.90,H-.17,1.30),(cx+.90,H,1.30),.05,.05,up=(1,0,0),r=.006,mat=METAL,tint=BRASS)
    # kerb of the bar, shutter box, light strip, sign
    bar((0,-.012,SBD-.02),(w,-.012,SBD-.02),.14,.05,r=.012,mat=CONC,dens=.03);box(cx,H-.32,SBD-.14,w-.34,.32,.26,METAL,r=.02,tint=(.42,.43,.45),rough=2.2,dens=.05)
    for k in range(5):bar((.2,H-.30+k*.06,SBD-.005),(w-.2,H-.30+k*.06,SBD-.005),.012,.018,r=.004,mat=METAL,tint=(.40,.41,.43),rough=2.,dens=.06)
    bar((.22,H-.345,SBD-.05),(w-.22,H-.345,SBD-.05),.022,.022,r=.006,mat=EMIT,tint=mixc(c,(1,1,1),.25),em=4.2,dens=.1);light((cx,H-.39,SBD-.05),mul(c,2.4),u=(w-.4,0,0),g=0)

def pillar(b_col,w=.34):
    H=HC-FY;post(0,0,SBD-.16,w,H,.34,MOS,r=.012,tint=mixc((.92,.90,.86),b_col,.18),dens=.025);post(0,0,SBD-.16,w+.03,.32,.37,MOS,r=.012,tint=(.06,.06,.065),dens=.025);box(0,H-.10,SBD-.16,w+.07,.10,.41,CONC,r=.012,dens=.03)

# ------------------------------------------------------------------ facades
def window_unit(u,y,w,h,k,tint,lit):
    d=.17;dk=mul(tint,.85)
    for s in(-1,1):plane((u+s*w/2,y,-d),(0,0,d),(0,h,0),WALL,(-s,0,0),tint=dk,dens=.05);plane((u-w/2,y+(0 if s<0 else h),-d),(w,0,0),(0,0,d),WALL,(0,-s,0),tint=dk,dens=.05)
    bar((u-w/2-.10,y-.035,.05),(u+w/2+.10,y-.035,.05),.24,.07,r=.01,mat=CONC,dens=.04);bar((u-w/2-.16,y+h+.10,.20),(u+w/2+.16,y+h+.10,.20),.46,.075,r=.01,mat=CONC,dens=.04)
    al=pick([ALU,(.10,.07,.05),(.70,.70,.68)])
    for s in(-1,1):post(u+s*(w/2-.02),y,-d+.03,.045,h,.05,METAL,tint=al,rough=1.4,dens=.06);bar((u-w/2,y+h/2+s*(h/2-.02),-d+.03),(u+w/2,y+h/2+s*(h/2-.02),-d+.03),.05,.045,r=.004,mat=METAL,tint=al,rough=1.4,dens=.06)
    post(u,y,-d+.035,.05,h,.045,METAL,tint=al,rough=1.4,dens=.06)
    zz=-d+.012;cur=pick([(.62,.10,.12),(.12,.2,.45),(.70,.55,.32),(.18,.32,.18),(.40,.14,.42),(.75,.72,.66)])
    if lit:
        wc=pick([(1.,.60,.27),(1.,.66,.34),(.85,.93,1.),(1.,.42,.62)]);n=33;g=np.linspace(0,1,n)
        for s,a,bb in((-1,0,R_(.3,.52)),(1,1-R_(.3,.52),1)):
            uu=u-w/2+w*(a+(bb-a)*g);P=np.stack([np.stack([uu,0*g+yy,zz+.012*np.sin(g*46*(bb-a)+k)-.02],-1) for yy in np.linspace(y,y+h,3)],1);grid(P,CLOTH,ref=(0,0,1),tint=mixc(cur,wc,.35),em=.75,dens=.06)
        plane((u-w/2,y,-d-.05),(w,0,0),(0,h,0),EMIT,(0,0,1),tint=wc,em=.85,dens=.1);light((u,y+h/2,.02),mul(wc,.62),u=(w,0,0),v=(0,h,0),n=(0,0,1),g=1)
    else:
        plane((u-w/2,y,zz),(w,0,0),(0,h,0),SMOOTH,(0,0,1),tint=(.012,.016,.022),rough=.5,dens=.06)
def grille(u,y,w,h,k):
    z=.045;t=pick([(.03,.03,.033),(.55,.55,.53),(.18,.10,.06)]);n=11
    for q in range(n+1):cyl((u-w/2+q*w/n,y,z),(u-w/2+q*w/n,y+h,z),.0075,METAL,5,tint=t,rough=2.,dens=.08)
    for f in(0,.33,.66,1):bar((u-w/2-.02,y+h*f,z),(u+w/2+.02,y+h*f,z),.012,.026,r=.003,mat=METAL,tint=t,rough=2.,dens=.08)
    if k%2:
        for q in range(4):a=np.linspace(0,2*pi,17);cxx=u-w/2+(q+.5)*w/4;tube(np.stack([cxx+np.cos(a)*w*.11,y+h*.5+np.sin(a)*w*.11,0*a+z+.006],-1),.006,METAL,5,closed=True,tint=t,rough=2.,dens=.08)
def ac(u,y,z=0.):
    w,h,d=.82,.56,.29;box(u,y,z+.10+d/2,w,h,d,SMOOTH,r=.02,tint=(.66,.65,.60),rough=3.,dens=.045);panel((u,y+h/2,z+.10+d+.003),(0,0,1),w-.05,h-.05,(1024,1728,512,320),dens=.05)
    cxx=u-w*.17;cy=y+h*.5;a=np.linspace(0,2*pi,25);zf=z+.10+d+.006
    lathe_z=lambda r0,r1,dz,t:grid(np.stack([np.stack([cxx+np.cos(a)*r,cy+np.sin(a)*r,0*a+zf+q],-1) for r,q in((r0,0),(r0,dz),(r1,dz),(r1,0))],1),METAL,ref=(0,0,1),tint=t,dens=.05)
    lathe_z(.225,.205,.012,(.5,.5,.47));grid(np.stack([np.stack([cxx+np.cos(a)*r,cy+np.sin(a)*r,0*a+zf-.001],-1) for r in(.002,.205)],1),SMOOTH,ref=(0,0,1),tint=(.015,.015,.016),rough=4.,dens=.05)
    for r in(.06,.10,.14,.18):tube(np.stack([cxx+np.cos(a)*r,cy+np.sin(a)*r,0*a+zf+.006],-1),.0028,METAL,4,closed=True,tint=(.55,.55,.52),dens=.1)
    for q in range(4):t=q*pi/4;cyl((cxx-math.cos(t)*.2,cy-math.sin(t)*.2,zf+.008),(cxx+math.cos(t)*.2,cy+math.sin(t)*.2,zf+.008),.003,METAL,4,tint=(.55,.55,.52),dens=.1)
    for q in(-1,1):bar((u+q*.28,y-.02,z),(u+q*.28,y-.02,z+.42),.03,.03,r=.003,mat=METAL,tint=RUST,rough=2.5,dens=.08);cyl((u+q*.28,y-.30,z+.01),(u+q*.28,y-.03,z+.36),.009,METAL,5,tint=RUST,dens=.08)
    x=u+w/2;tube(spl([(x,y+.18,z+.22),(x+.10,y+.17,z+.20),(x+.13,y+.05,z+.08),(x+.12,y-.25,z+.035),(x+.13,y-.75,z+.03)],4),.019,SMOOTH,7,tint=(.72,.71,.66),rough=4.,dens=.06)
def laundry(p,q,n):
    p=A(p,float);q=A(q,float);cyl(p,q,.004,SMOOTH,4,tint=(.6,.6,.6),dens=.1);d=nrm(q-p);L=np.linalg.norm(q-p);x=.12
    for _ in range(n):
        w=R_(.32,.5);h=R_(.45,.8)
        if x+w>L-.05:break
        g=np.linspace(0,1,12);P=np.stack([p+d*(x+g*w)[:,None]+A([0,1,0])*(-t*h*(1-.03*np.sin(g*9)))[:,None]+A([d[2],0,-d[0]])*(.018*np.sin(g*17+_)*t)[:,None] for t in np.linspace(0,1,4)],1);grid(P,CLOTH,ref=(0,.1,1),two=True,tint=pick([(.8,.8,.78),(.5,.06,.08),(.08,.16,.42),(.7,.55,.1),(.10,.34,.26),(.62,.30,.40)]),dens=.05);x+=w+R_(.04,.14)
def plant(x,y,z,s=1.,pot=None):
    pot=pot or pick([(.45,.18,.09),(.10,.18,.35),(.6,.58,.54)]);r=.15*s;lathe((x,y,z),[(r*.68,0),(r*.72,.02),(r*.96,.24*s),(r*1.08,.25*s),(r*1.08,.29*s),(r*.94,.29*s),(r*.90,.25*s),(.001,.24*s)],SMOOTH,20,tint=pot,rough=4.,dens=.03);kind=rng.integers(3)
    for i in range(16 if kind else 26):
        az=i*2.4+R_(-.3,.3);L=s*R_(.38,.75);el=R_(.75,1.45) if kind==1 else R_(.45,1.3);t=np.linspace(0,1,9);d=A([math.cos(az),0,math.sin(az)]);bend=.12 if kind==1 else .55;P=A([x,y+.24*s,z])+d*(.03+L*(t*math.cos(el)+t*t*.2))[:,None]+A([0,1,0])*(L*(t*math.sin(el)-t*t*bend))[:,None];q=A([-d[2],0,d[0]]);w=(.045 if kind==1 else .022 if kind==0 else .075)*s*np.sin(np.clip(t*.94+.05,0,1)*pi)**.8+.002
        c=R_(.7,1.3);grid(np.stack([P+q*(w*e)[:,None]-A([0,1,0])*(abs(e)*w*.3)[:,None] for e in(-1,0,1)],1),SMOOTH,ref=(0,1,0),two=True,tint=(.045*c,.15*c,.035*c),rough=3.,dens=.05)
def wall_holes(w,y0,y1,holes,tint,dens=.045):
    ys=sorted({y0,y1,*[h[1] for h in holes],*[h[3] for h in holes]})
    for a,b in zip(ys[:-1],ys[1:]):
        us=[0.]
        for h in sorted(holes):
            if h[1]<=a+1e-6 and h[3]>=b-1e-6:us+=[h[0],h[2]]
        us.append(w)
        for p,q in zip(us[::2],us[1::2]):plane((p,a,0),(q-p,0,0),(0,b-a,0),WALL,(0,0,1),tint=tint,dens=dens,uv=None if 0 else np.stack(np.meshgrid([p+TS[-1].t[0],q+TS[-1].t[0]],[a,b],indexing='ij'),-1))
PAINT=[(.74,.62,.52),(.60,.66,.60),(.78,.72,.56),(.62,.60,.68),(.72,.52,.46),(.50,.62,.66)]
def facade(k,w,hb,nw,balc=False,sign=True):
    """upper floors, local frame: wall in the plane z=0 facing +z, world heights"""
    tint=mul(PAINT[k%6],1.15);holes=[];units=[];nf=int(round((hb-3.3)/3.65))
    for f in range(nf):
        y0=3.3+f*3.65
        for q in range(nw):
            u=w*(q+.5)/nw+(.0 if nw<3 else 0);ww=1.45+.12*((k+q)%2)
            if balc and f>=1 and q==0:holes.append((u-.85,y0+.28,u+.85,y0+2.55));units.append((u,y0+.28,1.7,2.27,2,f))
            else:holes.append((u-ww/2,y0+1.28,u+ww/2,y0+2.72));units.append((u,y0+1.28,ww,1.44,(k+f)%3,f))
    wall_holes(w,HC-.02,hb,[h for h in holes if h[3]<hb-.1],tint)
    for j,(u,y,ww,h,st,f) in enumerate(units):
        if y+h>hb-.1:continue
        lit=rng.random()<.46;window_unit(u,y,ww,h,k+j,tint,lit)
        if h>2:   # balcony
            sl=y-.28;x0,x1=.35,w/2+.15;bar((x0,sl+.09,.42),(x1,sl+.09,.42),.98,.18,r=.012,mat=CONC,dens=.04);T_=(.05,.05,.055);bar((x0,sl+1.12,.86),(x1,sl+1.12,.86),.05,.04,r=.008,mat=METAL,tint=T_,rough=2.,dens=.06)
            for q in np.linspace(x0+.03,x1-.03,18):cyl((q,sl+.18,.86),(q,sl+1.11,.86),.007,METAL,5,tint=T_,rough=2.,dens=.1)
            for xx in(x0+.02,x1-.02):
                bar((xx,sl+1.12,.0),(xx,sl+1.12,.86),.04,.04,r=.008,mat=METAL,tint=T_,rough=2.,dens=.08)
                for q in(.2,.42,.64):cyl((xx,sl+.18,q),(xx,sl+1.11,q),.007,METAL,5,tint=T_,rough=2.,dens=.1)
            laundry((x0+.1,sl+2.05,.70),(x1-.1,sl+2.02,.70),6);plant(x0+.32,sl+.18,.62,.9);plant(x1-.3,sl+.18,.60,.75);ac(x1-.75,sl+.24,-.05) if j%2 else None
        else:
            if st!=2 or lit:grille(u,y,ww,h,k+j)
            if rng.random()<.62 and (f or not sign):ac(u+R_(-.2,.2),y-.82,0.)
            if rng.random()<.32 and f:laundry((u-ww/2,y+.25,.34),(u+ww/2,y+.22,.34),4)
    for f in range(nf+1):
        y=3.3+f*3.65
        if f and y<hb-.2:bar((0,y,.03),(w,y,.03),.10,.16,r=.012,mat=CONC,tint=mul(tint,1.3),dens=.05,caps=False)
    bar((0,hb+.05,.06),(w,hb+.05,.06),.30,.20,r=.02,mat=CONC,dens=.05);post(.02,HC,.045,.15,hb-HC,.09,CONC,r=.012,tint=mul(tint,1.4),dens=.05)
    if w<8:tube([(.24,HC+.1,.09),(.24,(HC+hb)/2,.09),(.24,hb-.1,.09)],.05,SMOOTH,10,tint=(.55,.55,.52),rough=4.,dens=.05);[bar((.17,y,.09),(.31,y,.09),.12,.03,r=.004,mat=METAL,tint=RUST,dens=.1) for y in np.arange(HC+.8,hb,1.8)]
def sign(b,w):
    c=COL[b];z=.0;box(w/2,3.38,.075,w-.68,1.08,.13,METAL,r=.012,tint=(.05,.05,.055),rough=1.8,dens=.05);panel((w/2,3.92,.146),(0,0,1),w-.80,.98,((b%2)*1024,(b//2)*256,1024,256),GLOW,em=2.3,dens=.08)
    light((w/2,3.92,.17),mul(c,5.2),u=(w-1.4,0,0),v=(0,.6,0),n=(0,0,1),g=0);light((w/2,3.92,.17),mul([(.05,.8,1.),(1.,.05,.45),(1.,.64,.02)][b%3],1.2),u=(w-.9,0,0),v=(0,.9,0),n=(0,0,1),g=0)
    for q in(.6,w-.6):cyl((q,4.44,.10),(q,4.95,.01),.012,tint=IRON,dens=.08)
    for q in(1.1,w-1.3):tube(spl([(q,4.46,.06),(q+.03,4.62,.12),(q+.14,4.72,.05),(q+.2,4.9,.02)],4),.007,SMOOTH,5,tint=(.02,.02,.02),dens=.1)

for b in range(12):
    north=b<6;i=b%6;fr=at((X0+i*BW,FY,NBK)) if north else at((X0+(i+1)*BW,FY,SBK),ry=pi)
    with fr:bar_room(b)
    ff=at((X0+i*BW,0,L0)) if north else at((X0+(i+1)*BW,0,L1),ry=pi)
    with ff:facade(b,BW,HB[b],2,balc=b%3==1);sign(b,BW)
    zo=Z0 if north else Z1;zf=L0 if north else L1;plane((X0+i*BW,HB[b],min(zo,zf)),(BW,0,0),(0,0,abs(zf-zo)),WALL,(0,1,0),tint=(.35,.34,.33),dens=.2)
    if i<5 and HB[b+1]!=HB[b]:
        x=X0+(i+1)*BW;lo,hi=sorted((HB[b],HB[b+1]));plane((x,lo,min(zo,zf)),(0,0,abs(zf-zo)),(0,hi-lo,0),WALL,(1 if HB[b]>HB[b+1] else -1,0,0),tint=mul(PAINT[(b if HB[b]>HB[b+1] else b+1)%6],1.),dens=.10)
for s in(-1,1):
    for k in range(7):
        x=X0+k*BW
        with (at((x,FY,NBK)) if s<0 else at((x,FY,SBK),ry=pi)):pillar(COL[(0 if s<0 else 6)+min(k,5)])
# ends of the two rows, facing the streets
for ex,nx in((X0,-1),(X1,1)):
    for s in(-1,1):
        zo,zf=(Z0,L0) if s<0 else (L1,Z1);w=zf-zo;b=(0 if s<0 else 6)+(0 if nx<0 else 5)
        with (at((ex-.075,0,zo),ry=-pi/2) if nx<0 else at((ex+.075,0,zf),ry=pi/2)):
            wall_holes(w,.0,HC-.02,[],mul(PAINT[b%6],1.05));facade(b+3,w,HB[b],4,sign=False);bar((0,.16,.02),(w,.16,.02),.07,.32,r=.01,mat=CONC,tint=(.5,.5,.5),dens=.05)
            near=(w-1.6) if (nx<0)==(s<0) else 1.6;d=-1 if near>w/2 else 1
            box(near+d*2.9,.12,.03,2.5,2.45,.05,METAL,r=.01,tint=(.4,.4,.4),dens=.06);panel((near+d*2.9,1.32,.062),(0,0,1),2.4,2.4,(512,1408,512,512),dens=.05);box(near+d*2.9,2.58,.12,2.7,.30,.26,METAL,r=.02,tint=(.4,.41,.42),rough=2.,dens=.05)
            for q in range(3):poster((near+d*(.1+q*.56),1.75+.06*(q%2),.0),(0,0,1),b+q*3,.50)
            panel((near+d*.6,2.72,.012),(0,0,1),1.7,.43,BAN(b),dens=.05);panel((near+d*6.2,1.75,.012),(0,0,1),1.8,.45,BAN(b+1),dens=.05);panel((near-d*.75,1.9,.012),(0,0,1),.42,.42,(1152,1280,192,192),dens=.05);panel((near-d*.8,1.2,.012),(0,0,1),.8,.6,(1536,896,512,384),dens=.05)
            for q in range(4):xx=near+d*(4.55+q*.30);box(xx,1.95,.09,.24,.36,.16,SMOOTH,r=.02,tint=(.6,.62,.6),rough=2.,dens=.05);panel((xx,2.13,.173),(0,0,1),.20,.30,(1024,1280,128,192),dens=.05);cyl((xx,2.31,.08),(xx,3.2,.05),.012,SMOOTH,6,tint=(.03,.03,.03),dens=.08)
            cyl((near+d*2.9,2.98,.0),(near+d*2.9,3.02,.5),.016,tint=IRON);lathe((near+d*2.9,2.86,.52),[(.12,0),(.10,.06),(.03,.13),(.001,.14)],METAL,18,sm=2,tint=(.05,.12,.09),two=True,dens=.04);lathe((near+d*2.9,2.83,.52),[(.001,0),(.04,.01),(.05,.05),(.02,.08)],EMIT,12,sm=2,tint=(1.,.74,.40),em=6.,dens=.1);light((near+d*2.9,2.82,.52),mul(WARM,2.2),g=1);ac(near+d*8.6,2.35)
# projecting signs over the lane
for s,k,j in((-1,1,0),(-1,3,2),(-1,5,4),(1,1,1),(1,2,3),(1,4,5)):
    x=X0+k*BW;zf=L0 if s<0 else L1;dz=1 if s<0 else -1;z=zf+dz*.62;VC=[lin(c) for c in(0xffc21a,0x2ae0ff,0xff2aa8,0x5aff6a,0xff3b3b,0xff8a2a)][j]
    box(x,4.72,z,.15,2.78,.94,METAL,r=.02,tint=(.045,.045,.05),rough=1.6,dens=.06)
    for n in(-1,1):panel((x+n*.0765,6.11,z),(n,0,0),.86,2.68,(j*160,1536,160,512),GLOW,em=2.2,dens=.1);light((x+n*.10,6.11,z),mul(VC,1.7),u=(0,0,.7),v=(0,2.3,0),n=(n,0,0),g=0)
    for y in(4.95,7.25):bar((x,y,zf),(x,y,zf+dz*.2),.05,.05,r=.006,mat=METAL,tint=IRON,dens=.1)
    cyl((x,7.5,zf+dz*1.0),(x,8.3,zf+dz*.02),.008,tint=IRON,dens=.1)
# street lamps of the crossing streets, just outside both ends
for x in(X0-4.6,X1+4.6):
    for z in(70.,97.):light((x,6.1,z),(15.,13.6,11.6) if (x<196)==(z<84) else (15.,9.,4.6),n=(0,-1,0),g=1)
# ------------------------------------------------------------------ the lane: gutters, clutter
for s in(-1,1):
    zf=L0 if s<0 else L1;dz=1 if s<0 else -1;zc=zf+dz*.42;n=76
    for k in range(n):
        x=X0+(k+.5)*(X1-X0)/n;t=R_(.75,1.1);bar((x-.243,FY+.006+R_(-.004,.004),zc),(x+.243,FY+.006+R_(-.004,.004),zc),.36,.05,r=.008,mat=CONC,tint=(t*.8,t*.78,t*.75),dens=.035,caps=False)
        for q in(-.06,.06):bar((x-.13,FY+.0325,zc+q),(x+.13,FY+.0325,zc+q),.022,.003,r=.001,mat=SMOOTH,tint=(.004,.004,.004),rough=6.,dens=.1,caps=False)
def crate(x,y,z,ry,full=True):
    with at((x,y,z),ry=ry):
        c=pick([(.50,.02,.02),(.02,.16,.06),(.55,.30,.02)])
        for q in(-1,1):
            for yy,h in((.03,.06),(.15,.045),(.25,.05)):bar((-.21,yy,q*.15),(.21,yy,q*.15),.018,h,r=.004,mat=SMOOTH,tint=c,rough=3.,dens=.05);bar((q*.21,yy,-.15),(q*.21,yy,.15),.018,h,r=.004,mat=SMOOTH,tint=c,rough=3.,dens=.05)
            for e in(-1,1):post(q*.205,0,e*.145,.03,.275,.03,SMOOTH,r=.004,tint=c,rough=3.,dens=.06)
        bar((-.2,.012,0),(.2,.012,0),.29,.02,r=.004,mat=SMOOTH,tint=mul(c,.7),rough=3.,dens=.05)
        if full:
            for a in range(4):
                for e in range(3):t,l=BT[(a+e)%2];bottle(-.15+a*.10,.02,-.095+e*.095,.98,t,l,7)
def chair(x,z,ry,n=1,c=(.55,.02,.02)):
    for k in range(n):
        with at((x,FY+k*.07,z),ry=ry):
            g=np.linspace(-1,1,9);S,T=np.meshgrid(g,g,indexing='ij');grid(np.stack([S*.20,.42-.012*(1-S**2)*(1-T**2)*2,T*.20],-1),SMOOTH,ref=(0,1,0),two=True,tint=c,rough=2.5,dens=.03);y=np.linspace(0,1,9);S,T=np.meshgrid(g,y,indexing='ij');grid(np.stack([S*(.20-.02*T),.43+T*.40,-.20-.07*T-.02*(1-S**2)],-1),SMOOTH,ref=(0,0,1),two=True,tint=c,rough=2.5,dens=.03)
            for a in(-1,1):
                for b in(-1,1):tube([(a*.18,.42,b*.18),(a*.205,.2,b*.205),(a*.225,0,b*.225)],[.018,.016,.014],SMOOTH,6,tint=c,rough=2.5,dens=.05)
def aframe(x,z,ry,i):
    with at((x,FY,z),ry=ry):
        for q in(-1,1):
            t=.22;n=nrm(A([0,.25,q]));c=A([0,.50,q*.13]);up=nrm(A([0,1,-q*.25]));panel(c+n*.012,n,.56,.80,BOARD(i),up=up,dens=.03);r=A([1,0,0])
            for e in(-1,1):bar(c+r*e*.30-up*.52,c+r*e*.30+up*.44,.04,.025,up=n,r=.004,mat=WOOD,dens=.05);bar(c+up*e*.42-r*.3,c+up*e*.42+r*.3,.025,.04,up=up,r=.004,mat=WOOD,dens=.05)
def bag(x,z,s):
    n=26;a=np.linspace(0,2*pi,n+1);t=np.linspace(0,1,12);ph=rng.random(3)*6;P=np.zeros((n+1,12,3))
    for j,q in enumerate(t):r=s*.24*np.sin(np.clip(q*.86+.09,0,1)*pi)**.6*(1+.07*np.sin(a*5+ph[0]+q*4)+.05*np.sin(a*9+ph[1]-q*7)) if q<.93 else s*.03+0*a;P[:,j]=np.stack([x+np.cos(a)*r,FY+s*.42*q+0*a,z+np.sin(a)*r],-1)
    P[-1]=P[0];grid(P,SMOOTH,ref=P-A([x,FY+s*.2,z]),closed=True,tint=(.012,.012,.014),rough=2.2,dens=.03)
SC=lambda k,s:X0+k*BW+(.55 if (k-1)%2 else -.55)          # parked scooters stand here
for s in(-1,1):
    zf=L0 if s<0 else L1;dz=1 if s<0 else -1
    for b in range(6):
        x=X0+(b+.5)*BW;k=b+(0 if s<0 else 6);zz=zf+dz*.30;m=k%6
        v5=zf-dz*1.42;v4=zf-dz*1.95;F=0 if s<0 else pi      # beside the partitions, behind the stools
        if m==0:aframe(x+1.9,zz+dz*.12,F,k);plant(x-2.80,FY,v5,1.2)
        if m==1:plant(x-2.82,FY,v5,1.5);plant(x-2.86,FY,v4,1.0);crate(x+2.80,FY,v5,1.5);crate(x+2.80,FY+.28,v5,1.62);crate(x+2.80,FY+.56,v5,1.4,False)
        if m==2:chair(x+2.72,v5,F+.2,5);aframe(x-1.9,zz+dz*.12,F,k+1)
        if m==3:crate(x-2.80,FY,v5,1.65);crate(x-2.80,FY+.28,v5,1.5);plant(x+2.76,FY,v5,1.7)
        if m==4:bag(x+2.76,v5,1.1);bag(x+2.80,v4,.85);aframe(x-1.7,zz+dz*.12,F,k+2);plant(x-2.80,FY,v5,1.3)
        if m==5:
            lathe((x+2.74,FY,v5),[(.001,0),(.27,0),(.28,.03),(.28,.28),(.29,.30),(.28,.32),(.28,.58),(.29,.60),(.28,.62),(.28,.86),(.265,.88),(.262,.80),(.001,.78)],SMOOTH,28,tint=(.02,.09,.30),rough=3.,dens=.03);crate(x-2.80,FY,v5,1.45)
# ------------------------------------------------------------------ overhead: poles, transformers, a tangle of cables, string-light wires
def cable(a,b,sag,r=.009,n=14,k=5):
    t=np.linspace(0,1,n);a=A(a,float);b=A(b,float);P=a+(b-a)*t[:,None];P[:,1]-=sag*4*t*(1-t);tube(P,r,SMOOTH,k,cap=False,tint=(.012,.012,.013),rough=4.,dens=.10)
PL=[(X0+.45,L0+.42),(X0+.45,L1-.42),(X1-.45,L0+.42),(X1-.45,L1-.42)]
for i,(x,z) in enumerate(PL):
    tube([(x,0,z),(x,4,z),(x,9.4,z)],[.165,.145,.115],CONC,8,dens=.03,tint=(.9,.9,.88));dx=-1 if i<2 else 1
    for y in(7.6,8.4):
        bar((x,y,z-.75),(x,y,z+.75),.10,.10,r=.01,mat=CONC,dens=.05)
        for q in(-.6,-.3,.3,.6):lathe((x,y+.05,z+q),[(.02,0),(.02,.03),(.045,.04),(.045,.06),(.025,.07),(.04,.08),(.04,.10),(.001,.12)],SMOOTH,10,tint=(.30,.12,.06),rough=1.2,dens=.04)
    for q in range(3):a=np.linspace(0,2*pi*2.2,46);tube(np.stack([x+dx*(.20+.02*q)+0*a+.03*np.sin(a*.5),6.3-q*.42+np.sin(a)*(.30+.05*q),z+np.cos(a)*(.30+.05*q)],-1),.014,SMOOTH,5,tint=(.012,.012,.013),rough=4.,dens=.06)
    if i in(0,3):
        lathe((x-dx*.36,6.75,z),[(.001,0),(.26,.0),(.28,.03),(.28,.80),(.29,.82),(.29,.86),(.10,.92),(.001,.93)],METAL,24,tint=(.42,.45,.46),rough=2.4,dens=.04)
        for q in range(10):t=q*pi/5;bar((x-dx*.36+math.cos(t)*.29,6.85,z+math.sin(t)*.29),(x-dx*.36+math.cos(t)*.29,7.45,z+math.sin(t)*.29),.02,.07,up=(math.cos(t),0,math.sin(t)),r=.004,mat=METAL,tint=(.40,.43,.44),rough=2.4,dens=.08)
    box(x-dx*.02,1.5,z+(.19 if z<ZC else -.19),.30,.42,.14,METAL,r=.01,tint=(.5,.5,.48),rough=2.2,dens=.05);panel((x,2.35,z+(.158 if z<ZC else -.158)),(0,0,1 if z<ZC else -1),.24,.34,PO(i+2),curve=.03,dens=.05)
for s in(-1,1):
    z0=L0+.42 if s<0 else L1-.42
    for q in range(15):y=8.25-q*.075+R_(-.04,.04);cable((X0+.45,y,z0+R_(-.3,.3)),(X1-.45,y,z0+R_(-.3,.3)),R_(.7,1.9),R_(.007,.018),40)
    for q in range(7):y=8-R_(0,.6);cable((X0+.45,y,z0),(X0-3.5,y-R_(0,.8),z0+R_(-1.6,1.6)),R_(.2,.5));cable((X1-.45,y,z0),(X1+3.5,y-R_(0,.8),z0+R_(-1.6,1.6)),R_(.2,.5))
    zf=L0+.04 if s<0 else L1-.04
    for q in range(5):
        x=X0+.3;y=6.62+q*.028
        while x<X1-1:nx_=min(x+R_(2.4,3.4),X1-.3);cable((x,y,zf+(.03 if s<0 else -.03)),(nx_,y,zf+(.03 if s<0 else -.03)),R_(.04,.16),.010,8,4);x=nx_
for q in range(24):x=X0+.8+R_(0,1)*(BW*6-1.6);cable((x,5.4+R_(0,2.4),L0+.05),(x+R_(-2.2,2.2),5.4+R_(0,2.4),L1-.05),R_(.25,.8),R_(.006,.012))
for k in range(16):
    xa=X0+1+k*2.4;xb=xa+2.4
    if xb>X1-.5:break
    za,zb=(L1-.1,L0+.1) if k%2 else (L0+.1,L1-.1);cable((xa,4.9,za),(xb,4.9,zb),.5,.007,17,5);light(((xa+xb)/2,4.42,ZC),mul((1.,.62,.52),1.15),u=(1.9,0,(zb-za)*.8),g=1)

# ------------------------------------------------------------------ the wet lane itself: one flat patch, drawn by the mirror shader
LX0,LX1,LZ0,LZ1=X0-1.6,X1+1.6,L0,L1
lane=len(PATCH);plane((LX0,FY,LZ0),(LX1-LX0,0,0),(0,0,LZ1-LZ0),CONC,(0,1,0),dens=.016,tint=(.14,.14,.145))
for z0,z1 in((Z0-1.6,L0),(L1,Z1+1.6)):
    for x0,x1 in((X0-1.6,X0-.06),(X1+.06,X1+1.6)):plane((x0,FY,z0),(x1-x0,0,0),(0,0,z1-z0),CONC,(0,1,0),dens=.05,tint=(.42,.41,.40))
for z0,z1 in((Z0-1.6,Z0),(Z1,Z1+1.6)):plane((X0-.06,FY,z0),(X1-X0+.12,0,0),(0,0,z1-z0),CONC,(0,1,0),dens=.10,tint=(.42,.41,.40))
for p,q,n in(((X0-1.6,Z0-1.6),(X0-1.6,Z1+1.6),(-1,0,0)),((X1+1.6,Z0-1.6),(X1+1.6,Z1+1.6),(1,0,0)),((X0-1.6,Z0-1.6),(X1+1.6,Z0-1.6),(0,0,-1)),((X0-1.6,Z1+1.6),(X1+1.6,Z1+1.6),(0,0,1))):bar((p[0]-n[0]*.06,FY/2-.01,p[1]-n[2]*.06),(q[0]-n[0]*.06,FY/2-.01,q[1]-n[2]*.06),.14,FY+.03,r=.02,mat=CONC,tint=(.6,.6,.58),dens=.06)

# ================= pack and export =================
S=3072;ps=[p for p in PATCH if p['bake']]
def pack(k):
    for p in ps:a,b=max(3,int(p['w']*k)),max(3,int(p['h']*k));p['rot']=a<b;a,b=(b,a) if p['rot'] else (a,b);p['aw'],p['ah']=min(a,S-2),min(b,S-2)
    x=y=hh=0
    for p in sorted(ps,key=lambda p:(-p['ah'],-p['aw'])):
        if x+p['aw']+2>S:x=0;y+=hh;hh=0
        if y+p['ah']+2>S:return None
        p['ax'],p['ay']=x+1,y+1;x+=p['aw']+2;hh=max(hh,p['ah']+2)
    return y+hh
k=1.5
while pack(k) is None:k*=.97
print('patches',len(PATCH),'atlas scale %.2f'%k,'texels',sum(p['aw']*p['ah'] for p in ps))
MEAN=json.load(open('means.json'));DM=json.load(open('/home/claude/daybook/worlds/src/means.json')) if 0 else {'wood':[.132,.064,.029],'trim':[.404,.370,.315],'smooth':[.92,.92,.915],'metal':[.81,.80,.79],'cloth':[.57,.57,.57]}
ALB={WALL:MEAN['wall'],CONC:DM['trim'],CTILE:MEAN['ctile'],MOS:MEAN['mosaic'],WOOD:DM['wood'],SMOOTH:DM['smooth'],METAL:DM['metal'],CLOTH:DM['cloth'],PRINT:[.35,.3,.28],GLOW:[.05]*3,EMIT:[.3]*3}
NMAT=11;VB=[];IB={m:[] for m in range(NMAT)};off=0;TV=[];TP=[];PT=[];TX=[];TI=[];B0=A([170.,-1.,60.]);BS=52.;laneinfo=None
for pi_,p in enumerate(PATCH):
    P,N=p['P'],p['N'];nu,nv=P.shape[:2];m=p['mat'];su=p['cu']/max(p['cu'][-1],1e-9);sv=p['cv']/max(p['cv'][-1],1e-9)
    a,b=(p['ah'],p['aw']) if p['rot'] else (p['aw'],p['ah']);U,V=np.meshgrid(su*(a-1)+.5,sv*(b-1)+.5,indexing='ij');lm=(np.stack([V,U] if p['rot'] else [U,V],-1)+A([p['ax'],p['ay']]))/S
    gi=np.interp(np.linspace(0,1,a),su,np.arange(nu));gj=np.interp(np.linspace(0,1,b),sv,np.arange(nv));i0=np.minimum(gi.astype(int),nu-2);j0=np.minimum(gj.astype(int),nv-2);fu=(gi-i0)[:,None,None];fv=(gj-j0)[None,:,None];bl=lambda Q:Q[i0][:,j0]*(1-fu)*(1-fv)+Q[i0+1][:,j0]*fu*(1-fv)+Q[i0][:,j0+1]*(1-fu)*fv+Q[i0+1][:,j0+1]*fu*fv
    q,n=bl(P),nrm(bl(N));ii,jj=np.meshgrid(np.arange(a),np.arange(b),indexing='ij');xx,yy=(jj,ii) if p['rot'] else (ii,jj);TX.append(np.concatenate([q,n],-1).reshape(-1,6).astype(np.float32));TI.append(np.stack([(yy+p['ay'])*S+xx+p['ax'],0*xx+pi_],-1).reshape(-1,2).astype(np.int32))
    i=np.arange(nu*nv).reshape(nu,nv);a_,b_,c_,d_=i[:-1,:-1],i[1:,:-1],i[1:,1:],i[:-1,1:];T=np.stack([a_,b_,c_,a_,c_,d_],-1).reshape(-1,3)
    if p['flip']:T=T[:,::-1]
    Q=P.reshape(-1,3);ar=np.linalg.norm(np.cross(Q[T[:,1]]-Q[T[:,0]],Q[T[:,2]]-Q[T[:,0]]),axis=1);T=T[ar>1e-12]
    alb=A(ALB[m])*A(p['tint'],float)*(.55 if m==METAL else 1);PT.append([*np.clip(alb,0,.85),1. if p['two'] else 0.]);TV.append(Q[T].reshape(-1,9).astype(np.float32));TP.append(np.full(len(T),pi_,np.int32))
    if pi_==lane:laneinfo=[lm[0,0].tolist(),lm[1,0].tolist(),lm[0,1].tolist()];continue
    v=np.zeros(nu*nv,dtype=[('p','<u2',3),('e','<u2'),('n','i1',4),('uv','<f4',2),('lm','<u2',2),('c','u1',4)]);v['p']=np.clip((P.reshape(-1,3)-B0)/BS*65535+.5,0,65535);v['e']=min(65535,int(p['em']*4000));v['n'][:,:3]=np.round(N.reshape(-1,3)*127);v['uv']=p['uv'].reshape(-1,2);v['lm']=np.round(lm.reshape(-1,2)*65535);t=A(p['tint'],float)
    v['c'][:,:3]=np.round(np.sqrt(np.clip(t if t.max()<=1 else t/6,0,1))*255);v['n'][:,3]=0 if t.max()<=1 else 127;v['c'][:,3]=np.clip(p['rough']*40,0,255);VB.append(v);IB[m].append((T+off).astype(np.uint32));off+=nu*nv
V=np.concatenate(VB);rg=[];I=[];c=0
for m in range(NMAT):q=np.concatenate(IB[m]).ravel() if IB[m] else np.zeros(0,np.uint32);rg.append([c,len(q)]);I.append(q);c+=len(q)
I=np.concatenate(I);open('../soi6.bin','wb').write(gzip.compress(V.tobytes()+I.tobytes(),9))
GR=dict(o=[174.,FY+.08,71.],n=[90,54,9],d=[.5,.55,.5])
json.dump(dict(nv=len(V),stride=28,ni=len(I),ranges=rg,b0=B0.tolist(),bs=BS,lane=[LX0,LX1,LZ0,LZ1,FY],lanelm=laneinfo,grid=GR),open('../soi6.json','w'),default=float)
TV=np.concatenate(TV);TP=np.concatenate(TP);TX=np.concatenate(TX);TI=np.concatenate(TI);PT=A(PT,np.float32);L=A(LIGHTS,np.float32)
g=np.stack(np.meshgrid(*[np.arange(n) for n in GR['n']],indexing='ij'),-1).reshape(-1,3).astype(np.float32);G=A(GR['o'])+g*A(GR['d']);G=G.astype(np.float32)
with open(W+'soi.in','wb') as f:np.array([len(TV),len(PT),len(TX),len(L),len(G),S],np.int32).tofile(f);[q.tofile(f) for q in(TV,TP,PT,TX,TI,L,G)]
print('verts',len(V),'tris',len(I)//3,'lights',len(L),L.shape,'probes',len(G))
