# Balances neon against white light and stores the results of bake.c: soi6_lm.jpg (light), soi6_ld.jpg (its direction), soi6_air.bin (light in the air)
import numpy as np, sys, json, gzip
from PIL import Image
S=3072;KN=float(sys.argv[1]) if len(sys.argv)>1 else 1.;KW=float(sys.argv[2]) if len(sys.argv)>2 else 1.;M=10.;MA=16.
J=json.load(open('../soi6.json'));n=J['grid']['n'];nG=n[0]*n[1]*n[2]
f=np.memmap('/tmp/wr/soi.out',np.float32,'r');a=np.array(f[:nG*13]).reshape(*n,13);w=np.array([.3,.59,.11],np.float32)
ok=a[...,12]>.5;q=a[...,:12]*np.array([KN]*6+[KW]*6,np.float32);E=q[...,:3]+q[...,6:9];D=q[...,3:6]+q[...,9:12]
for _ in range(10):      # fill points inside solid things from their neighbours
    if ok.all():break
    s=np.zeros_like(E);d=np.zeros_like(D);c=np.zeros(ok.shape,np.float32)
    for ax in range(3):
        for sh in(-1,1):o=np.roll(ok,sh,ax);s+=np.roll(E,sh,ax)*o[...,None];d+=np.roll(D,sh,ax)*o[...,None];c+=o
    m=(~ok)&(c>0);E[m]=s[m]/c[m][:,None];D[m]=d[m]/c[m][:,None];ok=ok|m
l=E@w;d=D/np.maximum(l,1e-6)[...,None];k=np.linalg.norm(d,axis=-1,keepdims=True);d/=np.maximum(k,1);print('air median',np.median(l),'max',l.max())
A8=np.zeros((*n,8),np.uint8);A8[...,:3]=np.clip(np.sqrt(np.clip(E/np.maximum(E.max(-1,keepdims=True)/MA,1)/MA,0,1))*255+.5,0,255);A8[...,3]=255;A8[...,4:7]=np.clip(d*127.5+128,0,255);A8[...,7]=255
T=A8.transpose(2,1,0,3);open('../soi6_air.bin','wb').write(gzip.compress(T[...,:4].tobytes()+T[...,4:].tobytes(),9))   # z,y,x order
r=np.random.default_rng(1);F=f[nG*13:].reshape(S,S,12);L=np.zeros((S,S,3),np.uint8);G=np.zeros((S,S,3),np.uint8);med=[]
for y in range(0,S,256):
    q=np.array(F[y:y+256])*np.array([KN]*6+[KW]*6,np.float32);E=q[...,:3]+q[...,6:9];D=q[...,3:6]+q[...,9:12];l=E@w;med.append(l[l>0]);d=D/np.maximum(l,1e-7)[...,None];d/=np.maximum(np.linalg.norm(d,axis=-1,keepdims=True),1);E=E/np.maximum(E.max(-1,keepdims=True)/M,1)
    L[y:y+256]=np.clip((E/M)**(1/3)*255+r.random((*l.shape,1)),0,255);G[y:y+256]=np.clip(d*127.5+128,0,255)
Image.fromarray(L).save('../soi6_lm.jpg',quality=91,subsampling=0);Image.fromarray(G).resize((S//2,S//2),Image.BOX).save('../soi6_ld.jpg',quality=88,subsampling=0);u=np.concatenate(med);print('median %.3f p90 %.2f p99 %.2f'%(np.median(u),*np.percentile(u,[90,99])))
