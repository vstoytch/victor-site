/* NEON CITY "Ultra" graphics. Loaded only when somebody picks Ultra; the other settings never touch this file.
   It swaps Soi 6 for a detailed model whose light was simulated in advance (see src/), lights people and scooters
   from the same simulation, and adds a mirror-wet lane, haze and a calmer lens. */
export async function ultra(C,say){
const{THREE:T,rd,sc,cam,comp,gtao,grade,refl,SOI}=C,DIR='city/',VER='?r=1';
const MAT={WALL:0,CONC:1,CTILE:2,MOS:3,WOOD:4,SMOOTH:5,METAL:6,CLOTH:7,PRINT:8,GLOW:9,EMIT:10},SIZE=[4,1,2.4,1,1.2,.6,.4,.16,1,1,1],FILE=['wall','trim','ctile','mosaic','wood','smooth','metal','cloth'];
let done=0;const N=FILE.length*2+9,tick=x=>{say('Loading Ultra… '+Math.round(++done/N*100)+'%');return x};
const get=u=>fetch(DIR+u+VER).then(r=>{if(!r.ok)throw Error(u+' '+r.status);return r}),gun=u=>get(u).then(r=>new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()).then(tick);
const TL=new T.TextureLoader(),tex=(u,o={})=>new Promise((ok,no)=>TL.load(DIR+u+VER,t=>{t.flipY=false;t.colorSpace=T.NoColorSpace;if(o.lm){t.generateMipmaps=false;t.minFilter=T.LinearFilter}else{t.wrapS=t.wrapT=o.atlas?T.ClampToEdgeWrapping:T.RepeatWrapping;t.anisotropy=8}t.needsUpdate=true;ok(tick(t))},undefined,()=>no(Error(u))));
const[J,mesh,air,lm,ld,noise,prints,signs,asA,asN,...mt]=await Promise.all([get('soi6.json').then(r=>r.json()),gun('soi6.bin'),gun('soi6_air.bin'),tex('soi6_lm.jpg',{lm:1}),tex('soi6_ld.jpg',{lm:1}),tex('noise.jpg'),tex('prints.jpg',{atlas:1}),tex('signs.jpg',{atlas:1}),tex('asphalt_a.jpg'),tex('asphalt_n.jpg'),...FILE.flatMap(n=>[tex(n+'_a.jpg'),tex(n+'_n.jpg')])]);
const G=J.grid,[gx,gy,gz]=G.n,vol=o=>{const t=new T.Data3DTexture(new Uint8Array(air,o,gx*gy*gz*4),gx,gy,gz);t.format=T.RGBAFormat;t.type=T.UnsignedByteType;t.minFilter=t.magFilter=T.LinearFilter;t.wrapS=t.wrapT=t.wrapR=T.ClampToEdgeWrapping;t.unpackAlignment=4;t.needsUpdate=true;return t},vA=vol(0),vB=vol(gx*gy*gz*4);
const AO=new T.Vector3(...G.o),AN=new T.Vector3(gx*G.d[0],gy*G.d[1],gz*G.d[2]),AH=new T.Vector3(.5/gx,.5/gy,.5/gz);
/* uniforms shared by everything */
const U={t:{value:0},tLM:{value:lm},tLD:{value:ld},tN:{value:noise},tC:{value:null},fl:{value:1},ppl:{value:Array.from({length:24},()=>new T.Vector4(0,-99,0,0))},ncA:{value:vA},ncB:{value:vB},ncO:{value:AO},ncN:{value:AN},ncH:{value:AH}};

/* ---------- the detailed model ---------- */
const b=mesh,nv=J.nv,st=J.stride,src=new DataView(b),pos=new Uint16Array(nv*3),nor=new Int8Array(nv*4),uv=new Float32Array(nv*2),lmu=new Uint16Array(nv*2),col=new Uint8Array(nv*4),emi=new Uint16Array(nv);
{const u16=new Uint16Array(b,0,nv*st/2),f32=new Float32Array(b,0,nv*st/4),i8=new Int8Array(b,0,nv*st),u8=new Uint8Array(b,0,nv*st);for(let i=0;i<nv;i++){const h=i*st/2,f=i*st/4,q=i*st;pos[i*3]=u16[h];pos[i*3+1]=u16[h+1];pos[i*3+2]=u16[h+2];emi[i]=u16[h+3];nor[i*4]=i8[q+8];nor[i*4+1]=i8[q+9];nor[i*4+2]=i8[q+10];nor[i*4+3]=i8[q+11];uv[i*2]=f32[f+3];uv[i*2+1]=f32[f+4];lmu[i*2]=u16[h+10];lmu[i*2+1]=u16[h+11];for(let k=0;k<4;k++)col[i*4+k]=u8[q+24+k]}}
const attr={position:new T.BufferAttribute(pos,3,true),nq:new T.BufferAttribute(nor,4,true),uv:new T.BufferAttribute(uv,2),lmu:new T.BufferAttribute(lmu,2,true),cq:new T.BufferAttribute(col,4,true),em:new T.BufferAttribute(emi,1,false)};
{const n3=new Int8Array(nv*4);n3.set(nor);attr.normal=new T.InterleavedBufferAttribute(new T.InterleavedBuffer(n3,4),3,0,true)}
const idx=new T.BufferAttribute(new Uint32Array(b,nv*st,J.ni),1),GRP=new T.Group();GRP.visible=false;
const VS=`attribute vec4 nq,cq;attribute vec2 lmu;attribute float em;uniform float fogDensity;varying vec3 P,Nn;varying vec2 U2,L2;varying vec4 C;varying float E0,vFd;
void main(){vec4 w=modelMatrix*vec4(position,1.);P=w.xyz;Nn=nq.xyz;U2=uv;L2=lmu;C=vec4(cq.rgb*cq.rgb*(nq.w>.5?6.:1.),cq.a*6.375);E0=em/4000.;vec4 mv=viewMatrix*w;vFd=-mv.z;gl_Position=projectionMatrix*mv;}`;
const COMMON=`uniform float t,fl,fogDensity;uniform vec3 fogColor;uniform sampler2D tLM,tLD,tN;uniform samplerCube tC;uniform vec4 ppl[24];varying float vFd;
const vec3 PRB=vec3(196.,2.4,84.),B0=vec3(173.,.145,80.4),B1=vec3(219.,13.,87.6);float lu(vec3 c){return dot(c,vec3(.3,.59,.11));}
vec3 env(vec3 p,vec3 r,float ro){vec3 q=clamp(p,B0+.05,B1-.05),a=(B1-q)/r,b=(B0-q)/r,f=max(a,b);float d=min(min(f.x,f.y),f.z);bool o=any(greaterThan(abs(p-q),vec3(.3)));return textureLod(tC,o?r+(p-PRB)*.05:q+r*max(d,0.)-PRB,sqrt(ro)*6.6-.6).rgb;}
float blob(vec3 p){float s=1.;for(int i=0;i<24;i++){vec4 q=ppl[i];if(q.w<.01)continue;vec2 d=p.xz-q.xz;float r=dot(d,d)/(q.w*q.w);if(r<6.)s*=1.-.62*exp(-r*1.9);}return s;}`;
const FS=m=>`#define MT ${m}
${COMMON}uniform float size;uniform sampler2D tA,tB;varying vec3 P,Nn;varying vec2 U2,L2;varying vec4 C;varying float E0;
void main(){vec3 V=cameraPosition-P;float dist=length(V);V/=dist;vec3 G=normalize(Nn);if(dot(G,V)<0.)G=-G;vec3 col;
#if MT==${MAT.EMIT}
 col=C.rgb*E0*(.55+.45*max(dot(G,V),0.));
#elif MT==${MAT.GLOW}
 vec3 s=texture2D(tA,U2).rgb;s=pow(s,vec3(2.2));float fk=1.-.10*step(.93,fract(sin(floor(t*13.)+floor(P.x*.31)*7.7)*437.5));vec3 R=env(P,reflect(-V,G),.12);float f=.04+.96*pow(1.-max(dot(G,V),0.),5.);col=s*C.rgb*E0*fk*1.25+R*f*.6;
#else
 vec3 lm=texture2D(tLM,L2).rgb;vec3 E=lm*lm*lm*10.;vec3 D=texture2D(tLD,L2).rgb*2.-1.;float dl=clamp(length(D),0.,.97);D/=max(dl,1e-3);vec3 al,n=G;float ro,me=0.;
#if MT==${MAT.PRINT}
 al=pow(texture2D(tA,U2).rgb,vec3(2.2))*C.rgb*.85;ro=.45;vec2 k=texture2D(tN,U2*9.).rg-.5;n=normalize(G+vec3(k.x,k.y,k.x-k.y)*.05);
#else
 vec2 q2=U2/size;al=texture2D(tA,q2).rgb;al*=al*(.305*al+.6822)+.0125;vec3 bb=texture2D(tB,q2).rgb;ro=bb.z;vec2 q=bb.xy*2.-1.;vec3 d1=dFdx(P),d2=dFdy(P);vec2 u1=dFdx(q2),u2=dFdy(q2);vec3 a2=cross(d2,G),a1=cross(G,d1),T1=a2*u1.x+a1*u2.x,B2=a2*u1.y+a1*u2.y;float iv=inversesqrt(max(max(dot(T1,T1),dot(B2,B2)),1e-20));if(dot(cross(d1,d2),G)<0.)iv=-iv;
 al*=C.rgb;float w1=texture2D(tN,vec2(U2.x*.23,U2.y*.05)).r,w2=texture2D(tN,U2*.11+.3).b;
#if MT==${MAT.WALL}
 al*=mix(1.,.50,smoothstep(.50,.74,w1)*.75)*(.74+.5*w2);al=mix(al,al*vec3(.62,.66,.58),smoothstep(1.3,.2,P.y)*.55);q*=1.3;
#elif MT==${MAT.CONC}
 al*=.72+.55*texture2D(tN,(P.xy+P.zz)*.21).b;
#elif MT==${MAT.CTILE}
 float dirt=texture2D(tN,P.xz*.13).r;al*=.62+.6*texture2D(tN,P.xz*.31+.2).g;ro+=smoothstep(.5,.72,dirt)*.22;al*=mix(1.,.72,smoothstep(.5,.72,dirt));al*=blob(P);E*=mix(1.,blob(P),.6);
#elif MT==${MAT.MOS}
 al*=.75+.45*w2;al*=mix(.55,1.,smoothstep(.15,.7,P.y));
#elif MT==${MAT.METAL}
 me=1.;if(C.a>1.55){al=mix(al,C.rgb*(.55+.4*lu(al/max(C.rgb,.01))),.8);me=.12;}
#elif MT==${MAT.WOOD}
 q*=1.2;
#endif
 n=normalize(G+(T1*q.x+B2*q.y)*iv*mix(1.,.25,smoothstep(8.,26.,dist)));{vec3 nx=dFdx(n),ny=dFdy(n);ro=sqrt(clamp(ro*ro*C.a*C.a+min((dot(nx,nx)+dot(ny,ny))*.30,.22),.0012,1.));}
#if MT==${MAT.SMOOTH}
 if(C.r<.25&&C.g<.25&&C.b<.25)al=C.rgb*(.8+.4*bb.z);if(C.a>2.5)me=0.;
#endif
#endif
 float g=max(dot(G,D),.14),wn=max(dot(n,D),0.),dk=dl*dl;vec3 dif=E*(1.-dk+dk*min(wn/g,2.2));vec3 F0=mix(vec3(.04),al,me),H=normalize(D+V);float nv=max(dot(n,V),.02),nh=max(dot(n,H),0.),a=max(ro*ro,.006),a22=a*a,dd=nh*nh*(a22-1.)+1.,Dg=a22/(3.14159*dd*dd),k1=(ro+1.)*(ro+1.)/8.,vis=1./(4.*(wn*(1.-k1)+k1)*(nv*(1.-k1)+k1));
 vec3 Fh=F0+(1.-F0)*pow(1.-max(dot(H,V),0.),5.),sp=min(E*dk/g,3.5)*wn*Fh*min(Dg*vis,14.);vec4 r4=ro*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);float a4=min(r4.x*r4.x,exp2(-9.28*nv))*r4.x+r4.y;vec2 ab=vec2(-1.04,1.04)*a4+r4.zw;vec3 Fe=F0*ab.x+ab.y;
 float so=clamp(lu(E)*3.2+.05,.05,1.);vec3 R=env(P,reflect(-V,n),ro);col=al*(1.-me)*dif*(1.-Fe*.6)*.318+sp+R*Fe*so;
#if MT==${MAT.CLOTH}
 col+=al*dif*.10*pow(1.-nv,3.);
#endif
 col+=al*E0*.8;
#endif
 col=max(col,0.)*1.0;float fk2=exp(-fogDensity*fogDensity*vFd*vFd);gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 gl_FragColor.rgb=mix(fogColor,gl_FragColor.rgb,fk2);
 #include <colorspace_fragment>
}`;
const fogU=()=>T.UniformsUtils.clone(T.UniformsLib.fog),MS=[];
J.ranges.forEach(([s,n],m)=>{if(!n)return;const g=new T.BufferGeometry();for(const k in attr)g.setAttribute(k,attr[k]);g.setIndex(idx);g.setDrawRange(s,n);g.boundingSphere=new T.Sphere(new T.Vector3((196-J.b0[0])/J.bs,(6-J.b0[1])/J.bs,(84-J.b0[2])/J.bs),30/J.bs);
 const tA=m<8?mt[m*2]:m===MAT.PRINT?prints:signs,tB=m<8?mt[m*2+1]:noise,M=new T.ShaderMaterial({name:'ultra'+m,uniforms:Object.assign(fogU(),U,{tA:{value:tA},tB:{value:tB},size:{value:SIZE[m]}}),vertexShader:VS,fragmentShader:FS(m),fog:true,side:[MAT.CLOTH,MAT.SMOOTH,MAT.WOOD,MAT.METAL].includes(m)?T.DoubleSide:T.FrontSide});
 const o=new T.Mesh(g,M);o.position.set(...J.b0);o.scale.setScalar(J.bs);o.matrixAutoUpdate=false;o.updateMatrix();o.castShadow=o.receiveShadow=false;GRP.add(o);MS.push(o)});

/* ---------- the wet lane, with a real mirror image in it ---------- */
const[lx0,lx1,lz0,lz1,ly]=J.lane,lmq=J.lanelm,LS={uniforms:Object.assign({color:{value:null},tDiffuse:{value:null},textureMatrix:{value:null}},fogU()),
vertexShader:`uniform mat4 textureMatrix;varying vec4 vR;varying vec3 P;varying float vFd;void main(){vR=textureMatrix*vec4(position,1.);vec4 w=modelMatrix*vec4(position,1.);P=w.xyz;vec4 mv=viewMatrix*w;vFd=-mv.z;gl_Position=projectionMatrix*mv;}`,
fragmentShader:`${COMMON}uniform sampler2D tDiffuse,tA,tB;varying vec4 vR;varying vec3 P;
void main(){vec2 f=vec2((P.x-${lx0.toFixed(3)})/${(lx1-lx0).toFixed(3)},(P.z-${lz0.toFixed(3)})/${(lz1-lz0).toFixed(3)});vec2 l0=vec2(${lmq[0].map(v=>v.toFixed(7))}),lm2=l0+(vec2(${lmq[1].map(v=>v.toFixed(7))})-l0)*f.x+(vec2(${lmq[2].map(v=>v.toFixed(7))})-l0)*f.y;
 vec3 lm=texture2D(tLM,lm2).rgb,E=lm*lm*lm*10.;vec3 D=texture2D(tLD,lm2).rgb*2.-1.;float dl=clamp(length(D),0.,.97);D/=max(dl,1e-3);vec3 V=cameraPosition-P;float dist=length(V);V/=dist;
 vec2 q2=P.xz/3.1;vec3 al=texture2D(tA,q2).rgb;al*=al*(.305*al+.6822)+.0125;vec3 bb=texture2D(tB,q2).rgb;vec2 q=bb.xy*2.-1.;float ro=bb.z;
 float big=textureLod(tN,P.xz*.034+.21,2.).r*.66+textureLod(tN,P.xz*.083,2.).g*.34,cx=abs(P.z-84.);
 float slab=min(abs(fract(P.x/4.75)-.5),.5)*4.75,jn=smoothstep(.030,.012,2.375-slab)+smoothstep(.022,.010,abs(P.z-84.));al*=1.-.65*min(jn,1.);
 float pn=big+.050*smoothstep(1.2,2.9,cx)+(bb.y-.5)*.02+.015*jn,pud=smoothstep(.52,.545,pn),damp=smoothstep(.34,.50,pn);al=mix(vec3(lu(al)),al,.45)*2.1*(.75+.5*texture2D(tN,P.xz*.09).b);al*=mix(1.,.45,damp);
 ro=mix(ro,.27,damp*.85);ro=mix(ro,.02,pud);vec2 rip=(textureLod(tN,P.xz*.7+t*vec2(.012,.009),1.5).rg-.5)*.012;vec3 n=normalize(vec3(q.x*(1.-pud)*1.1+rip.x*pud,1.,q.y*(1.-pud)*1.1+rip.y*pud));
 float sh=blob(P);E*=sh;float g=max(D.y,.14),wn=max(dot(n,D),0.),dk=dl*dl;vec3 dif=E*(1.-dk+dk*min(wn/g,2.2));float nv=max(dot(n,V),.02);vec3 H=normalize(D+V);float nh=max(dot(n,H),0.),a=max(ro*ro,.004),a22=a*a,dd=nh*nh*(a22-1.)+1.,sp=min(a22/(3.14159*dd*dd)*.25/max(nv,.1),10.);
 float F=.040+.96*pow(1.-nv,4.6);vec2 uv=vR.xy/vR.w;vec2 off=vec2(n.x,n.z)*mix(.055,.35,pud)*clamp(3./dist+.25,.25,1.);float lod=clamp(ro*9.,0.,5.);vec3 R=vec3(0.);float ws=0.;
 for(int i=-3;i<=3;i++){float k=float(i),w=exp(-k*k*.18);R+=textureLod(tDiffuse,uv+off+vec2(0.,k*.012*ro*2.2),lod).rgb*w;ws+=w;}R/=ws;
 vec3 c=al*dif*.318*(1.-F)+E*dk/g*wn*F*sp*.5+R*F*mix(.5,1.1,pud)*mix(1.,1.7,damp);
 float fk=exp(-fogDensity*fogDensity*vFd*vFd);gl_FragColor=vec4(max(c,0.),1.);
 #include <tonemapping_fragment>
 gl_FragColor.rgb=mix(fogColor,gl_FragColor.rgb,fk);
 #include <colorspace_fragment>
}`};
const lane=new T.Reflector(new T.PlaneGeometry(lx1-lx0,lz1-lz0),{shader:LS,textureWidth:512,textureHeight:512,clipBias:.002,multisample:0});Object.assign(lane.material.uniforms,U,{tA:{value:asA},tB:{value:asN}});lane.material.fog=true;lane.rotation.x=-Math.PI/2;lane.position.set((lx0+lx1)/2,ly,(lz0+lz1)/2);
const LRT=lane.getRenderTarget();LRT.texture.generateMipmaps=true;LRT.texture.minFilter=T.LinearMipmapLinearFilter;GRP.add(lane);sc.add(GRP);
/* mirrors never draw each other, and the depth pass never redraws them */
let busy=false,inMir=false;{const RB=lane.onBeforeRender;lane.onBeforeRender=function(r,s){if(busy||inMir||s.overrideMaterial)return;inMir=true;try{RB.apply(this,arguments)}finally{inMir=false}}}
const CRT=new T.WebGLCubeRenderTarget(256,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}),cube=new T.CubeCamera(.1,140,CRT);cube.position.set(196,2.4,84);

/* ---------- people, scooters, stools: lit by the light simulated in the air ---------- */
const SM=new Map();function patch(m,on){let r=SM.get(m);if(!r){if(!on)return;const f=m.onBeforeCompile,k0=m.customProgramCacheKey.call(m);r={on:false};SM.set(m,r);m.onBeforeCompile=function(sh,q){sh.uniforms.ncA=U.ncA;sh.uniforms.ncB=U.ncB;sh.uniforms.ncO=U.ncO;sh.uniforms.ncN=U.ncN;sh.uniforms.ncH=U.ncH;f.call(m,sh,q)};m.customProgramCacheKey=()=>k0+(r.on?'|ultra':'')}
 if(r.on!==on){r.on=on;m.defines=Object.assign({},m.defines);if(on)m.defines.NC_ULTRA='';else delete m.defines.NC_ULTRA;m.needsUpdate=true}}
const BX=[174,218,72,96],W3=new T.Vector3(),near=o=>{o.getWorldPosition(W3);return W3.x>BX[0]&&W3.x<BX[1]&&W3.z>BX[2]&&W3.z<BX[3]&&W3.y<5};
function relight(){sc.traverse(o=>{if(!o.isMesh||!o.material||MS.includes(o)||o===lane)return;for(const m of Array.isArray(o.material)?o.material:[o.material]){if(!m.isMeshStandardMaterial||(SM.has(m)&&SM.get(m).on))continue;if(o.isSkinnedMesh||C.vehKey(m)||C.inIG(o)||near(o))patch(m,true)}})}

/* ---------- haze: the coloured light hanging in the damp air ---------- */
const FQ=(()=>{const s=new T.Scene(),c=new T.OrthographicCamera(-1,1,1,-1,0,1),m=new T.Mesh(new T.PlaneGeometry(2,2));m.frustumCulled=false;s.add(m);return(r,mat,rt)=>{m.material=mat;r.setRenderTarget(rt);r.render(s,c)}})();
const qv='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',HU={tD:{value:null},iP:{value:new T.Matrix4()},iV:{value:new T.Matrix4()},ce:{value:new T.Vector3()},t:U.t,tN:U.tN,ncA:U.ncA,ncO:U.ncO,ncN:U.ncN,ncH:U.ncH};
const HM=new T.ShaderMaterial({uniforms:HU,depthTest:false,depthWrite:false,toneMapped:false,vertexShader:qv,fragmentShader:`varying vec2 v;uniform sampler2D tD,tN;uniform mat4 iP,iV;uniform vec3 ce,ncO,ncN,ncH;uniform float t;uniform highp sampler3D ncA;
void main(){float z=texture2D(tD,v).r;vec4 p=iP*vec4(v*2.-1.,z*2.-1.,1.);vec3 w=(iV*vec4(p.xyz/p.w,1.)).xyz,r=w-ce;float d=length(r);r/=d;vec3 lo=vec3(174.,.1,72.),hi=vec3(218.,8.5,96.),a=(lo-ce)/r,b=(hi-ce)/r,mn=min(a,b),mx=max(a,b);float t0=max(max(mn.x,max(mn.y,mn.z)),0.),t1=min(min(mx.x,min(mx.y,mx.z)),d);vec3 c=vec3(0.);
 if(t1>t0){float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),st=(t1-t0)/18.;for(int i=0;i<18;i++){vec3 q=ce+r*(t0+(float(i)+j)*st);vec3 u=(q-ncO)/ncN+ncH;vec3 e=texture(ncA,u).rgb;float n=texture2D(tN,q.xz*.055+vec2(q.y*.11-t*.004,t*.003)).r;float ed=smoothstep(0.,2.5,min(min(q.x-lo.x,hi.x-q.x),min(q.z-lo.z,hi.z-q.z)))*smoothstep(8.5,5.,q.y);c+=e*e*16.*(.35+1.3*n)*ed;}c*=st*.00078;}gl_FragColor=vec4(c,1.);}`});
const AM=new T.ShaderMaterial({uniforms:{tS:{value:null},tH:{value:null},px:{value:new T.Vector2()}},depthTest:false,depthWrite:false,toneMapped:false,vertexShader:qv,fragmentShader:`varying vec2 v;uniform sampler2D tS,tH;uniform vec2 px;void main(){vec3 h=vec3(0.);for(int i=0;i<4;i++){vec2 k=vec2(i==1||i==3?1.:-1.,i>1?1.:-1.);h+=texture2D(tH,v+k*px*1.4).rgb;}vec4 s=texture2D(tS,v);gl_FragColor=vec4(s.rgb+h*.25,s.a);}`});
const HRT=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,depthBuffer:false}),haze={enabled:false,needsSwap:true,clear:false,renderToScreen:false,setSize(w,h){HRT.setSize(Math.max(2,w>>1),Math.max(2,h>>1));AM.uniforms.px.value.set(2/w,2/h)},dispose(){},render(r,wb,rb){const dt=gtao&&gtao.enabled&&gtao.depthTexture;HU.tD.value=dt;cam.updateMatrixWorld();HU.iP.value.copy(cam.projectionMatrixInverse);HU.iV.value.copy(cam.matrixWorld);HU.ce.value.setFromMatrixPosition(cam.matrixWorld);if(dt)FQ(r,HM,HRT);AM.uniforms.tS.value=rb.texture;AM.uniforms.tH.value=HRT.texture;FQ(r,AM,wb)}};
comp.insertPass(haze,2);

/* ---------- on, off, every frame ---------- */
const ca0=grade.uniforms.ca.value;let on=false,frame=0,rl=0,env=false;const RB0=refl&&refl.onBeforeRender,inZone=()=>Math.abs(cam.position.x-196)<24&&Math.abs(cam.position.z-84)<10;
if(refl)refl.onBeforeRender=function(){if(busy||inMir||(on&&inZone()&&frame%4))return;const m=inMir;inMir=on;try{RB0.apply(this,arguments)}finally{inMir=m}};
function size(w,h){const pr=rd.getPixelRatio();LRT.setSize(Math.max(2,Math.round(w*pr*.6)),Math.max(2,Math.round(h*pr*.6)))}
return{ready:true,set(v){if(v===on)return;on=v;C.old.forEach(o=>o.visible=!v);GRP.visible=v;haze.enabled=v;grade.uniforms.ca.value=v?.0012:ca0;if(v){rl=0;relight()}else for(const m of SM.keys())patch(m,false)},size,
 tick(dt,now,cast){if(!on)return;frame++;U.t.value=now;const d=Math.hypot(cam.position.x-196,cam.position.z-84);GRP.visible=d<150;haze.enabled=d<70;if(!GRP.visible)return;
  if(!env){env=true;busy=true;const vis=[];sc.traverse(o=>{if(o.isSkinnedMesh&&o.visible){o.visible=false;vis.push(o)}});const sa=rd.shadowMap.autoUpdate;rd.shadowMap.autoUpdate=false;try{lane.visible=false;cube.update(rd,sc);U.tC.value=CRT.texture}finally{busy=false;lane.visible=true;rd.shadowMap.autoUpdate=sa;vis.forEach(o=>o.visible=true)}}
  if((rl-=dt)<0){rl=1.5;relight()}
  const L=[];for(const e of cast){if(e.x>174&&e.x<218&&e.z>73&&e.z<95)L.push([(e.x-cam.position.x)**2+(e.z-cam.position.z)**2,e])}L.sort((a,b)=>a[0]-b[0]);for(let i=0;i<24;i++){const q=U.ppl.value[i];if(i<L.length)q.set(L[i][1].x,0,L[i][1].z,L[i][1].r||.36);else q.w=0}}}}
