/* City light for NEON CITY. Every glowing thing (signs, tubes, bulbs, lamps, shopfronts) is found once, and the light it throws is summed
   into a block of small cells around the whole city, with the buildings in the way. Every lit material then reads its light from that block:
   walls, road, cars and people pick up the neon next to them, and the wet air glows a little in front of the signs.
   It costs two texture reads a pixel, however many lights there are. Nothing is downloaded. */
const S=12; // the brightest value a cell can hold
const PARS=`
#define NCF_LIT
uniform highp sampler3D ncfA,ncfB;uniform sampler2D ncfT;uniform vec3 ncfO,ncfN;uniform float ncfK,ncfM;
float ncfIn(vec3 q){vec3 a=smoothstep(vec3(0.),vec3(.012),q)*smoothstep(vec3(1.),vec3(.988),q);return a.x*a.z*smoothstep(1.25,.8,q.y)*step(-.12,q.y);}
vec3 ncfAt(vec3 p,float l){vec3 q=(p-ncfO)/ncfN;vec3 a=textureLod(ncfA,q,l).rgb;return a*a*${S.toFixed(1)}*ncfIn(q);}
/* light hanging in the air between the eye and a point */
vec3 ncfAir(vec3 p){vec3 r=p-cameraPosition;float d=length(r),m=min(d,60.);r/=max(d,.01);vec3 g=vec3(0.);for(int i=0;i<4;i++)g+=ncfAt(cameraPosition+r*m*(float(i)+.5)*.25,2.);g*=.75;return g*m*ncfM;}
`;
const LIT=`
#if defined(RE_Direct)&&defined(RE_IndirectDiffuse)
#define NCF_USED
if(ncfK>0.){vec3 fW=cameraPosition+(vec4(-vViewPosition,0.)*viewMatrix).xyz,fN=normalize((vec4(normal,0.)*viewMatrix).xyz),fQ=(fW+fN*.55-ncfO)/ncfN;float fI=ncfIn(fQ)*ncfK;
if(fI>0.){vec3 a=textureLod(ncfA,fQ,0.).rgb,b=textureLod(ncfB,fQ,0.).rgb*2.-1.;vec3 fE=a*a*${S.toFixed(1)}*fI;float l=clamp(length(b),0.,1.);b/=max(l,1e-3);
irradiance+=fE*(1.-l*.78);
IncidentLight fL;fL.visible=true;fL.color=fE*l*.46;fL.direction=normalize((viewMatrix*vec4(b,0.)).xyz);RE_Direct(fL,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);}}
#endif
`;
/* plain painted things: grain, dirt and stains, laid on by position so nothing repeats; it fades out with distance */
const GRIT=`
#if defined(NC_GRIT)&&defined(NCF_LIT)
float ncgH=0.;{vec3 gW=cameraPosition+(vec4(-vViewPosition,0.)*viewMatrix).xyz,gN=normalize((vec4(normalize(vNormal),0.)*viewMatrix).xyz),gA=abs(gN);vec2 g=gA.y>.6?gW.xz:gA.x>gA.z?gW.zy:gW.xy;
float gD=length(vViewPosition),gF=smoothstep(34.,9.,gD);vec4 g1=texture2D(ncfT,g*.083),g2=texture2D(ncfT,g*.47+.3),g3=texture2D(ncfT,g*2.9);float run=gA.y>.6?0.:texture2D(ncfT,vec2(g.x*.55,g.y*.035)).r;
float dirt=(.80+.34*g1.r)*(.90+.20*g2.g)*mix(1.,.86+.28*g3.r,gF)*mix(1.,.70,smoothstep(.50,.72,run)*smoothstep(.35,.6,g1.g));if(gA.y<.6)dirt*=mix(.62,1.,smoothstep(0.,1.1,gW.y+g2.r*.5-.25));
diffuseColor.rgb*=dirt;ncgH=(g3.r*.0035+g2.g*.004)*gF;}
#endif
`;
const BUMP=`
#if defined(NC_GRIT)&&defined(NCF_LIT)
{vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition),r1=cross(q1,normal),r2=cross(normal,q0);float dt=dot(q0,r1);vec3 gr=sign(dt)*(dFdx(ncgH)*r1+dFdy(ncgH)*r2);normal=normalize(abs(dt)*normal-gr+1e-9);}
#endif
`;
export const U={};
export function patchLight(T){
  const t3=d=>{const t=new T.Data3DTexture(new Uint8Array(d),1,1,1);t.needsUpdate=true;return t};
  Object.assign(U,{ncfA:{value:t3([0,0,0,0])},ncfB:{value:t3([128,128,128,0])},ncfT:{value:null},ncfO:{value:new T.Vector3},ncfN:{value:new T.Vector3(1,1,1)},ncfK:{value:0},ncfM:{value:0}});
  /* soft noise at two sizes */
  {const n=256,d=new Uint8Array(n*n*4);let s=7;const R=()=>(s=(s*16807)%2147483647)/2147483647,lay=q=>{const a=Float32Array.from({length:q*q},R),f=t=>t*t*(3-2*t);return(x,y)=>{const X=x/n*q,Y=y/n*q,i=X|0,j=Y|0,u=f(X-i),v=f(Y-j),I=(i+1)%q,J=(j+1)%q;return(a[j*q+i]*(1-u)+a[j*q+I]*u)*(1-v)+(a[J*q+i]*(1-u)+a[J*q+I]*u)*v}},A=[5,11,27,64,128].map(lay),B=[9,23,53,110].map(lay);
    for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i+=4){d[i]=255*(A[0](x,y)*.34+A[1](x,y)*.26+A[2](x,y)*.18+A[3](x,y)*.13+A[4](x,y)*.09);d[i+1]=255*(B[0](x,y)*.38+B[1](x,y)*.28+B[2](x,y)*.2+B[3](x,y)*.14);d[i+2]=R()*255;d[i+3]=255}
    const t=new T.DataTexture(d,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;U.ncfT.value=t}
  const C=T.ShaderChunk;C.lights_pars_begin+=PARS;C.lights_fragment_maps=LIT+C.lights_fragment_maps;C.color_fragment+=GRIT;C.normal_fragment_maps+=BUMP;
  C.fog_fragment+='\n#ifdef NCF_USED\nif(ncfK>0.&&ncfM>0.){vec3 fA=ncfAir(cameraPosition+(vec4(-vViewPosition,0.)*viewMatrix).xyz)*ncfK;gl_FragColor.rgb+=fA*gl_FragColor.a;}\n#endif\n';
  /* hand the shared values to every built-in material, whatever else it does when it compiles */
  const P=T.Material.prototype,d0=P.onBeforeCompile,txt=d0.toString(),none=function(){};const mk=(m,f)=>{const w=function(sh,r){if(!m.isShaderMaterial)Object.assign(sh.uniforms,U);f.call(m,sh,r)};w.toString=()=>f===none?txt:f.toString();return w};
  Object.defineProperty(P,'onBeforeCompile',{configurable:true,get(){return this._ncObc||(this._ncObc=mk(this,none))},set(f){this._ncObc=mk(this,f)}});
}
/* GLSL for the game's own shaders (the wet road) */
export const PARS_OWN=PARS;

/* ---------- finding what glows ---------- */
function* collect(T,sc,yMax){const jobs=[];const V=[0,1,2].map(()=>new T.Vector3),cells=new Map(),px=new Map(),cv=document.createElement('canvas');cv.width=cv.height=128;const x=cv.getContext('2d',{willReadFrequently:true}),L=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4};
  const read=t=>{if(px.has(t))return px.get(t);let r=null;try{const i=t.image;if(i&&(i.width||i.videoWidth)>1){x.clearRect(0,0,128,128);x.drawImage(i,0,0,128,128);r=x.getImageData(0,0,128,128).data}}catch(_){}px.set(t,r);return r};
  sc.updateMatrixWorld(true);sc.traverse(o=>{if(!o.isMesh||o.isSkinnedMesh||o.userData.noGlow)return;const m=Array.isArray(o.material)?o.material[0]:o.material;if(!m||m.isShaderMaterial||m.blending===T.AdditiveBlending||m.fog===false&&m.map===null)return;
    let c,t;if(m.isMeshBasicMaterial){c=m.color;t=m.map}else if(m.emissive&&m.emissiveIntensity>0){c=m.emissive.clone().multiplyScalar(m.emissiveIntensity);t=m.emissiveMap}else return;if(m.transparent&&m.opacity<.5)return;const top=Math.max(c.r,c.g,c.b);if(top<.12)return;if(!m.isMeshBasicMaterial&&m.customProgramCacheKey&&/^fac/.test(m.customProgramCacheKey()))return;
    const g=o.geometry,p=g&&g.attributes.position;if(!p)return;const uv=g.attributes.uv,co=m.vertexColors&&g.attributes.color,D=t?read(t):null;if(t&&!D)return;const ix=g.index,n=ix?ix.count:p.count,inst=o.isInstancedMesh?o.count:1;if(n*inst>400000)return;const base=o.matrixWorld.clone();
    jobs.push(function*(){const M=new T.Matrix4,I=new T.Matrix4;for(let q=0;q<inst;q++){if(o.isInstancedMesh){o.getMatrixAt(q,I);M.multiplyMatrices(base,I)}else M.copy(base);
      for(let i=0;i<n;i+=3){if((++tick&511)===0)yield;const a=ix?ix.getX(i):i,b=ix?ix.getX(i+1):i+1,e=ix?ix.getX(i+2):i+2;V[0].fromBufferAttribute(p,a).applyMatrix4(M);if(V[0].y>yMax+4)continue;V[1].fromBufferAttribute(p,b).applyMatrix4(M);V[2].fromBufferAttribute(p,e).applyMatrix4(M);
        const x1=V[1].x-V[0].x,y1=V[1].y-V[0].y,z1=V[1].z-V[0].z,x2=V[2].x-V[0].x,y2=V[2].y-V[0].y,z2=V[2].z-V[0].z,nx=y1*z2-z1*y2,ny=z1*x2-x1*z2,nz=x1*y2-y1*x2,A=Math.hypot(nx,ny,nz)/2;if(A<1e-7)continue;
        let r=c.r,G=c.g,B=c.b;if(co){r*=co.getX(a);G*=co.getY(a);B*=co.getZ(a)}
        if(D&&uv){let R=0,g1=0,b1=0;for(const[k,l,s]of[[.33,.33,.34],[.6,.2,.2],[.2,.6,.2],[.2,.2,.6],[.45,.45,.1],[.1,.45,.45]]){let u=uv.getX(a)*k+uv.getX(b)*l+uv.getX(e)*s,v=uv.getY(a)*k+uv.getY(b)*l+uv.getY(e)*s;u=(u%1+1)%1;v=(v%1+1)%1;if(t.flipY)v=1-v;const j=(Math.min(127,v*128|0)*128+Math.min(127,u*128|0))*4,al=D[j+3]/255;R+=L(D[j])*al;g1+=L(D[j+1])*al;b1+=L(D[j+2])*al}r*=R/6;G*=g1/6;B*=b1/6}
        const X=(V[0].x+V[1].x+V[2].x)/3,Y=(V[0].y+V[1].y+V[2].y)/3,Z=(V[0].z+V[1].z+V[2].z)/3,w=(r*.3+G*.59+B*.11)*A;if(!(w>1e-6))continue;const h=2*A,ct=A>6?1:0;
        /* a big sheet of light is several lights */
        const pts=ct?[[.67,.17,.17],[.17,.67,.17],[.17,.17,.67]]:[[1/3,1/3,1/3]];for(const f of pts){const X2=V[0].x*f[0]+V[1].x*f[1]+V[2].x*f[2],Y2=V[0].y*f[0]+V[1].y*f[1]+V[2].y*f[2],Z2=V[0].z*f[0]+V[1].z*f[1]+V[2].z*f[2],k=(X2/1.6|0)+'|'+(Y2/1.6|0)+'|'+(Z2/1.6|0),W=w/pts.length,Q=A/pts.length;let s=cells.get(k);if(!s)cells.set(k,s=new Float64Array(10));
          s[0]+=X2*W;s[1]+=Y2*W;s[2]+=Z2*W;s[3]+=W;s[4]+=r*Q;s[5]+=G*Q;s[6]+=B*Q;s[7]+=nx/h*W;s[8]+=ny/h*W;s[9]+=nz/h*W}}}})});
  let tick=0;yield;for(const f of jobs)yield*f();
  const out=[];cells.forEach(s=>{const w=s[3];if(w<.004)return;out.push({x:s[0]/w,y:s[1]/w,z:s[2]/w,r:s[4],g:s[5],b:s[6],nx:s[7]/w,ny:s[8]/w,nz:s[9]/w})});return out}

/* ---------- summing it, a few milliseconds at a time ---------- */
export function cityLight(o){const{T,sc,box,boxes,extra=[],cell=1,high=11,gain=1,rooms=[],ready}=o,dy=high/Math.round(high/Math.max(1,cell*.8)),NX=Math.ceil((box[2]-box[0])/cell),NZ=Math.ceil((box[3]-box[1])/cell),NY=Math.round(high/dy),gl=o.rd.getContext(),mx=gl.getParameter(gl.MAX_3D_TEXTURE_SIZE);if(NX>mx||NZ>mx)return null;
  const job={done:false,ms:0,lights:0,dims:[NX,NY,NZ],step(ms=7){if(job.done)return true;const t=performance.now();while(performance.now()-t<ms)if(g.next().done){job.done=true;break}job.ms+=performance.now()-t;if(job.done&&ready)ready(job);return job.done}},g=run();g.next();return job;
  function* run(){let src=[];{const it=collect(T,sc,high);it.next();yield;let q;while(!(q=it.next()).done)yield;src=q.value}
    /* rooms that bring their own lighting are left alone */const inR=(x,z,m=0)=>rooms.some(q=>x>q[0]+m&&x<q[2]-m&&z>q[1]+m&&z<q[3]-m);src=src.filter(s=>!inR(s.x,s.z));
    for(const s of src){const l=s.r*.3+s.g*.59+s.b*.11,m=Math.max(s.r,s.g,s.b),sat=m>0?1-Math.min(s.r,s.g,s.b)/m:0;let q=gain*(.45+.75*sat);/* coloured signs count for more than plain white panels */q*=Math.min(1,20/(l*q+1e-6));s.r*=q;s.g*=q;s.b*=q}
    src=src.concat(extra);job.lights=src.length;const n=NX*NY*NZ,E=new Float32Array(n*3),D=new Float32Array(n*3),solid=new Uint8Array(NX*NZ);yield;
    const bx=boxes.map(b=>[b.x+.35,b.z+.35,b.x+b.w-.35,b.z+b.d-.35,b.h||99]).filter(b=>b[4]>=4&&b[2]-b[0]>=2.5&&b[3]-b[1]>=2.5);
    for(const b of bx)for(let z=Math.max(0,Math.ceil((b[1]-box[1])/cell-.5));z<NZ&&box[1]+(z+.5)*cell<b[3];z++)for(let x=Math.max(0,Math.ceil((b[0]-box[0])/cell-.5));x<NX&&box[0]+(x+.5)*cell<b[2];x++)solid[z*NX+x]=1;
    if(rooms.length)for(let z=0;z<NZ;z++)for(let x=0;x<NX;x++)if(inR(box[0]+(x+.5)*cell,box[1]+(z+.5)*cell))solid[z*NX+x]=3;
    const seg=(ox,oz,dx,dz,b)=>{let a=0,c=1;if(Math.abs(dx)<1e-6){if(ox<b[0]||ox>b[2])return false}else{let u=(b[0]-ox)/dx,v=(b[2]-ox)/dx;if(u>v){const s=u;u=v;v=s}a=Math.max(a,u);c=Math.min(c,v)}if(Math.abs(dz)<1e-6){if(oz<b[1]||oz>b[3])return false}else{let u=(b[1]-oz)/dz,v=(b[3]-oz)/dz;if(u>v){const s=u;u=v;v=s}a=Math.max(a,u);c=Math.min(c,v)}return a<c-1e-4};
    for(const s of src){const I=s.r*.3+s.g*.59+s.b*.11,R=s.R||Math.max(2.5,Math.min(22,Math.sqrt(I/.012))),m=Math.hypot(s.nx,s.ny,s.nz),ax=m>1e-3?s.nx/m:0,ay=m>1e-3?s.ny/m:0,az=m>1e-3?s.nz/m:0,near=[];for(const b of bx){if(b[0]>s.x+R||b[2]<s.x-R||b[1]>s.z+R||b[3]<s.z-R)continue;if(s.x>b[0]&&s.x<b[2]&&s.z>b[1]&&s.z<b[3])continue;near.push(b)}
      const x0=Math.max(0,Math.floor((s.x-R-box[0])/cell)),x1=Math.min(NX-1,Math.ceil((s.x+R-box[0])/cell)),z0=Math.max(0,Math.floor((s.z-R-box[1])/cell)),z1=Math.min(NZ-1,Math.ceil((s.z+R-box[1])/cell)),R2=R*R;
      for(let z=z0;z<=z1;z++){const pz=box[1]+(z+.5)*cell,dz=s.z-pz;for(let x=x0;x<=x1;x++){if(solid[z*NX+x])continue;const pxx=box[0]+(x+.5)*cell,dx=s.x-pxx,h=dx*dx+dz*dz;if(h>R2)continue;let hid=0;for(const b of near)if(seg(s.x,s.z,-dx,-dz,b)){hid=b[4];break}
        for(let y=0;y<NY;y++){const py=(y+.5)*dy;if(hid&&hid>Math.min(py,s.y))continue;const dyy=s.y-py,d2=h+dyy*dyy;if(d2>R2)continue;const d=Math.sqrt(d2)+1e-4,co=-(dx*ax+dyy*ay+dz*az)/d,f=1-m+m*2*Math.max(0,co);if(f<=0)continue;const w=1-d2/R2,k=f*w*w/(d2+.8+cell*.4),i=((z*NY+y)*NX+x)*3;E[i]+=s.r*k;E[i+1]+=s.g*k;E[i+2]+=s.b*k;const q=I*k/d;D[i]+=dx*q;D[i+1]+=dyy*q;D[i+2]+=dz*q}}}yield}
    /* walls: cells just inside a building borrow from the street next to them, so the light does not fade at the wall */
    for(let pass=0;pass<2;pass++){const add=[];for(let z=1;z<NZ-1;z++)for(let x=1;x<NX-1;x++){if(solid[z*NX+x]!==1)continue;const q=[];for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const v=solid[(z+b)*NX+x+a];if(!v||v===2)q.push((z+b)*NY*NX+x+a)}if(q.length)add.push([z,x,q])}yield;
      let c0=0;for(const[z,x,q]of add){if((++c0&127)===0)yield;for(let y=0;y<NY;y++){const j=((z*NY+y)*NX+x)*3;for(const u of q){const k=(u+y*NX)*3;for(let c=0;c<3;c++){E[j+c]+=E[k+c]/q.length;D[j+c]+=D[k+c]/q.length}}}}for(const[z,x]of add)solid[z*NX+x]=2}
    const A=new Uint8Array(n*4),V=new Uint8Array(n*4);for(let q=0;q<n;q++){if((q&8191)===0)yield;const j=q*3,k=q*4,l=E[j]*.3+E[j+1]*.59+E[j+2]*.11+1e-5,f=1/(1+l/4.5);for(let c=0;c<3;c++){A[k+c]=Math.min(255,Math.sqrt(E[j+c]*f/S)*255+.5);V[k+c]=Math.max(0,Math.min(255,(D[j+c]/l*.5+.5)*255))}A[k+3]=V[k+3]=255}yield;
    const tx=a=>{const t=new T.Data3DTexture(a,NX,NY,NZ);t.format=T.RGBAFormat;t.type=T.UnsignedByteType;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.unpackAlignment=1;t.needsUpdate=true;return t};
    U.ncfA.value.dispose();U.ncfB.value.dispose();U.ncfA.value=tx(A);U.ncfB.value=tx(V);U.ncfO.value.set(box[0],0,box[1]);U.ncfN.value.set(NX*cell,NY*dy,NZ*cell)}}

/* plain, dull, painted surfaces get dirt and grain */
export function weather(T,sc){let n=0;const seen=new Set;sc.traverse(o=>{if(!o.isMesh||o.isSkinnedMesh)return;for(const m of Array.isArray(o.material)?o.material:[o.material]){if(!m||seen.has(m))continue;seen.add(m);if(!m.isMeshStandardMaterial||m.transparent||m.normalMap||m.metalness>.5||m.roughness<.45)continue;const e=m.emissive;if(e&&!m.emissiveMap&&(e.r+e.g+e.b)*m.emissiveIntensity>.3)continue;if(/^veh/.test(m.customProgramCacheKey()))continue;m.defines=Object.assign({},m.defines,{NC_GRIT:''});m.needsUpdate=true;n++}});return n}
