/* The pistol for NEON CITY. index.html loads this once when you start to play and calls: tick (every simulated step), ent (somebody who is
   down, running away or ducking), world (arms and pistol, every frame), look (camera behind the shoulder), hud, touch / release (phone buttons).
   People who are shot die and stay down; once you have left, somebody new takes the place. There is no blood. Other players cannot be hit. */
export function gun(G){
const {THREE,sc,cam,me,q,mob,B}=G,NOW=G.NOW,V3=THREE.Vector3;
const cl=(v,a,b)=>Math.max(a,Math.min(b,v)),na=a=>Math.atan2(Math.sin(a),Math.cos(a)),any=a=>a[Math.floor(Math.random()*a.length)],rn=(a,b)=>a+Math.random()*(b-a),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const MAG=12,GAP=.27,FAR=95;
let out=false,k=0,up=0,mag=MAG,rel=0,cool=0,trig=false,tid=null,zoom=false,z=0,rec=0,spread=0,last=-9,by=0,aimAt=null,mark=0,hint=0,noLock=false,netT=0;
/* ---------- sounds ---------- */
function noiseBuf(ac,d,p){const b=ac.createBuffer(1,Math.floor(ac.sampleRate*d),ac.sampleRate),a=b.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*Math.pow(1-i/a.length,p);return b}
function snd(f){try{const ac=G.getAC();if(ac)f(ac,ac.currentTime)}catch(_){}}
const burst=(ac,t,d,p,type,fr,v)=>{const n=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();n.buffer=noiseBuf(ac,d,p);f.type=type;f.frequency.value=fr;g.gain.value=v;n.connect(f);f.connect(g);g.connect(ac.destination);n.start(t)};
const thump=(ac,t,f0,f1,d,v)=>{const o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+d+.02)};
const S={bang:()=>snd((ac,t)=>{burst(ac,t,.22,5,'lowpass',5200,.3);burst(ac,t+.02,.7,3,'lowpass',700,.16);thump(ac,t,150,42,.16,.3)}),click:()=>snd((ac,t)=>burst(ac,t,.03,3,'highpass',2600,.18)),
load:()=>snd((ac,t)=>{burst(ac,t,.04,3,'highpass',1800,.2);burst(ac,t+.42,.05,3,'bandpass',1500,.3);burst(ac,t+.95,.05,3,'highpass',2200,.24)}),clank:()=>snd((ac,t)=>burst(ac,t,.09,4,'bandpass',3400,.12)),thud:()=>snd((ac,t)=>thump(ac,t,120,55,.12,.22))};
/* ---------- the pistol, the flash, sparks ---------- */
const nb=o=>{o.traverse(m=>{m.userData.noBatch=1});return o},pistol=new THREE.Group();{const st=new THREE.MeshStandardMaterial({color:0x2b2d33,roughness:.34,metalness:.85}),gr=new THREE.MeshStandardMaterial({color:0x111114,roughness:.75,metalness:.1});
const bx=(w,h,d,m,x,y,zz,rx)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,zz);o.rotation.x=rx||0;o.castShadow=true;pistol.add(o)};
bx(.032,.036,.215,st,0,.052,.035);bx(.028,.022,.19,gr,0,.024,.03);bx(.03,.118,.05,gr,0,-.035,-.045,.24);bx(.006,.006,.012,st,0,.074,.13);bx(.014,.008,.012,st,0,.074,-.06);bx(.006,.03,.006,gr,0,-.004,.052);bx(.006,.006,.05,gr,0,-.018,.03);const b=new THREE.Mesh(new THREE.CylinderGeometry(.0085,.0085,.02,10).rotateX(Math.PI/2),gr);b.position.set(0,.054,.15);pistol.add(b)}
pistol.scale.setScalar(1);nb(pistol);pistol.visible=false;
const tx=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t};
const star=tx(64,64,(x)=>{x.translate(32,32);const g=x.createRadialGradient(0,0,0,0,0,30);g.addColorStop(0,'#fff');g.addColorStop(.3,'#ffd27a');g.addColorStop(1,'#000');x.fillStyle=g;x.beginPath();for(let i=0;i<14;i++){const a=i/14*6.283,r=i%2?11:30;x.lineTo(Math.cos(a)*r,Math.sin(a)*r)}x.fill()});
const addM=(m,c,o)=>new THREE.MeshBasicMaterial({map:m,color:c,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false});
const flash=new THREE.Mesh(new THREE.PlaneGeometry(.34,.34),addM(star,new THREE.Color(3,2.4,1.5),1));flash.position.set(0,.054,.24);flash.visible=false;const flash2=flash.clone();flash2.rotation.y=Math.PI/2;flash2.scale.set(1.5,.6,1);pistol.add(flash,flash2);nb(pistol);let flT=0,aT=0;
const NP=mob?60:120,pp=new Float32Array(NP*3).fill(-999),pv=new Float32Array(NP*3),pc=new Float32Array(NP*3),pa=new Float32Array(NP).fill(9),pk=new Float32Array(NP*3),pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(pp,3));pg.setAttribute('color',new THREE.BufferAttribute(pc,3));
const dots=nb(new THREE.Points(pg,new THREE.PointsMaterial({size:.045,vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false})));dots.frustumCulled=false;dots.visible=false;let pi=0;
const line=nb(new THREE.Mesh(new THREE.CylinderGeometry(.007,.007,1,5,1,true).rotateX(Math.PI/2).translate(0,0,.5),addM(null,new THREE.Color(2.4,1.9,1.1),.55)));line.frustumCulled=false;line.visible=false;let lnT=0;sc.add(dots,line);
function puff(p,n,c,num,sp){for(let i=0;i<num;i++){const j=pi;pi=(pi+1)%NP;pp.set([p.x,p.y,p.z],j*3);pv.set([n.x*sp+rn(-1,1)*sp*.7,n.y*sp+rn(-.2,1.1)*sp*.7,n.z*sp+rn(-1,1)*sp*.7],j*3);pk.set(c,j*3);pa[j]=rn(0,.12)}}
function parts(dt){let on=false;for(let j=0;j<NP;j++){if(pa[j]>.5){if(pp[j*3+1]>-900)pp[j*3+1]=-999;continue}on=true;pa[j]+=dt;pv[j*3+1]-=9*dt;const w=Math.max(0,1-pa[j]/.5);for(let a=0;a<3;a++){pp[j*3+a]+=pv[j*3+a]*dt;pc[j*3+a]=pk[j*3+a]*w}}dots.visible=on;if(on){pg.attributes.position.needsUpdate=true;pg.attributes.color.needsUpdate=true}}

/* ---------- where a gun is allowed ---------- */
function why(){if(me.ride||me.seat||me.ko)return'-';const m=G.MIS();if(m&&m.noGun)return'No guns in the ring. Use your fists!';if(G.inRoom(me.x,me.z)||G.inBar(me.x,me.z)||G.XT.cur&&G.XT.cur!=='roof')return'No guns inside. You put it away.';return''}
function toggle(){if(!G.playing())return;if(out){out=false;trig=false;zoom=false;S.click();return}const w=why();if(w){G.sfx('nope');if(w!=='-')G.toast(w.replace(' You put it away.',''));return}out=true;hint=NOW()+7;S.click()}
function reload(){if(!out||rel>0||mag===MAG)return;rel=1.15;S.load()}

/* ---------- what the bullet meets ---------- */
const sit=e=>!!e.pose&&/^(sit|stool)/.test(e.pose),riding=e=>e.pose==='ride'||e.pose==='rideback';
const top=b=>b.top!==undefined?b.top:b.w*b.d>300?(b.h||14):Math.max(b.w,b.d)<1.3?1.1:2.6;
const alive=e=>e!==me&&!e.shot&&e.pose!=='ko'&&!e.xin&&!e.dancer&&(e.y||0)<1.6&&(!G.ZN.on||G.ZN.wants(e))&&!G.inRoom(e.x,e.z)&&!G.inBar(e.x,e.z);
const low=(x,zz)=>G.walkY(x,zz)-(G.ZN.on?G.ZN.m.drop(x,zz):0);
/* a box, straight or turned: the distance and the side that was hit */
function slab(ox,oy,oz,dx,dy,dz,x0,x1,y1,z0,z1,t0,t1){let ax=-1,s=0;for(const[i,o,d,a,b]of[[0,ox,dx,x0,x1],[1,oy,dy,0,y1],[2,oz,dz,z0,z1]]){if(Math.abs(d)<1e-7){if(o<a||o>b)return null;continue}let u=(a-o)/d,v=(b-o)/d,g=-1;if(u>v){[u,v]=[v,u];g=1}if(u>t0){t0=u;ax=i;s=g}if(v<t1)t1=v;if(t0>t1)return null}return ax<0?null:{t:t0,ax,s}}
function cast(o,d,assist,t0){let best={t:FAR,k:null,n:new V3(0,1,0)};
if(d.y<-1e-4){let gy=0,t=0;for(let i=0;i<2;i++){t=(gy-o.y)/d.y;gy=low(o.x+d.x*t,o.z+d.z*t)}if(t>0&&t<best.t)best={t,k:'g',n:new V3(0,1,0)}}
for(const b of B){const h=slab(o.x,o.y,o.z,d.x,d.y,d.z,b.x,b.x+b.w,top(b),b.z,b.z+b.d,t0,best.t);if(h)best={t:h.t,k:'w',n:new V3(h.ax===0?h.s:0,h.ax===1?h.s:0,h.ax===2?h.s:0)}}
if(!G.ZN.on)for(const c of G.cars){if(c.k!==1||Math.abs(c.px-o.x)+Math.abs(c.pz-o.z)>120)continue;const C=Math.cos(c.yaw),n=Math.sin(c.yaw),x=o.x-c.px,y=o.z-c.pz,l=c.bus?2.6:2.25,h=slab(x*C+y*n,o.y,-x*n+y*C,d.x*C+d.z*n,d.y,-d.x*n+d.z*C,-l,l,c.bus?2.1:1.42,-.92,.92,t0,best.t);if(h){const a=h.ax===0?h.s:0,w=h.ax===2?h.s:0;best={t:h.t,k:'c',n:new V3(a*C-w*n,h.ax===1?h.s:0,a*n+w*C)}}}
if(!G.ZN.on){const po=G.POL();if(po)for(const c of po.cars){const C=Math.cos(c.yaw),n=Math.sin(c.yaw),x=o.x-c.x,y=o.z-c.z,h=slab(x*C+y*n,o.y,-x*n+y*C,d.x*C+d.z*n,d.y,-d.x*n+d.z*C,-2.5,2.5,1.75,-.95,.95,t0,best.t);if(h){const a=h.ax===0?h.s:0,w=h.ax===2?h.s:0;best={t:h.t,k:'c',n:new V3(a*C-w*n,h.ax===1?h.s:0,a*n+w*C)}}}}
if(G.ZN.on)for(const c of G.ZN.m.cars){if(c.gone||Math.abs(c.x-o.x)+Math.abs(c.z-o.z)>90)continue;const C=Math.sin(c.a),n=Math.cos(c.a),x=o.x-c.x,y=o.z-c.z,bk=c.k==='bike',h=slab(x*C+y*n,o.y,-x*n+y*C,d.x*C+d.z*n,d.y,-d.x*n+d.z*C,-c.h,c.h,bk?.95:1.4,bk?-.3:-.92,bk?.3:.92,t0,best.t);if(h){const a=h.ax===0?h.s:0,w=h.ax===2?h.s:0;best={t:h.t,k:'c',n:new V3(a*C-w*n,h.ax===1?h.s:0,a*n+w*C)}}}
/* people: a straight hit first, otherwise whoever is closest to the line within the help you get */
const a2=d.x*d.x+d.z*d.z;let near=null,nq=1;const test=(x,zz,b,H,o2)=>{if(a2<1e-4)return;const t=((x-o.x)*d.x+(zz-o.z)*d.z)/a2;if(t<t0||t>best.t+.4)return;const p=Math.hypot(o.x+d.x*t-x,o.z+d.z*t-zz),y=o.y+d.y*t-b;
if(p<.3&&y>-.05&&y<H+.06){best={t,k:o2.f?'f':'e',o:o2,head:y>H-.3&&p<.19,n:new V3(-d.x,.2,-d.z)};near=null;nq=0;return}
if(nq&&assist){const r=.3+assist*t,dy=y<0?-y:y>H?y-H:0,u=Math.max(p-.3,0)/(r-.3+1e-3)+dy/(assist*t+.05);if(u<nq){nq=u;near={t,k:o2.f?'f':'e',o:o2,head:false,n:new V3(-d.x,.2,-d.z)}}}};
for(const e of G.ents){if(!alive(e))continue;if(Math.abs(e.x-o.x)+Math.abs(e.z-o.z)>130)continue;const m=G.meshes.get(e.id);if(!m||!m.visible)continue;const r=riding(e);test(e.x,e.z,low(e.x,e.z)+(e.y||0)+(r?.3:0),sit(e)?1.32:r?1.5:1.74,{e})}
for(const e of G.others.values())test(e.x,e.z,low(e.x,e.z)+(e.y||0),1.74,{e,net:1});
if(G.ZN.on)for(const f of G.ZN.m.folk)if(!f.off&&Math.abs(f.x-me.x)<70&&f.pose!==undefined)test(f.x,f.z,f.y,(f.pose===2?1.3:1.72)*f.h,{f});
if(near&&nq<1&&near.t<best.t+.4)best=near;return best}

/* ---------- people: hit, dead, replaced, running, ducking ---------- */
const OW=['Ow!','Argh!','My leg!','Hey! Stop!'],SCREAM=['Aaaah!','GUN! RUN!','Help!!','Somebody call the police!','Run run run!'];
const mobile=e=>!!e.swap||!!e.cop||!riding(e)&&(e.kind==='crowd'||e.kind==='npc'||(e.s6||e.bk)&&e.mode==='walk'||e.br&&e.mode==='stroll');
const still=e=>{e.in.ix=e.in.iz=0;e.vx=e.vz=0;e.spd=0};
function lay(e,d,side){const now=NOW(),s=e.shot={at:now,t:now+rn(30,50),x:e.x,z:e.z,y:e.y||0,yaw:e.yaw,hy:e.hy,pose:e.pose,mob:mobile(e)};e.bub='';e.emoT=0;e.talk=0;e.fol=false;e.flT=0;e.ret=0;e.bend=0;e.duT=0;if(side){e.x+=side[0];e.z+=side[1];e.phx=undefined}e.pose='ko';e.lean=0;still(e);e.y=s.mob?0:e.y;
if(G.PHY.ok&&G.PHY.rags.length<(mob?4:7)&&dist(e,me)<60){if(G.meshes.get(e.id))s.rag=G.ragStart(e,d.x,d.z,4.4);else s.late={x:d.x,z:d.z}}const m=G.MIS(),po=G.POL();if(m&&m.died)m.died(e);if(po)po.killed(e)}
const duel=e=>G.FTS.find(f=>f.a===e||f.b===e);
function fall(e,d){if(e.taxi){const T=G.TX;swapIn({x:T.x+Math.sin(T.yaw)*.9,z:T.z-Math.cos(T.yaw)*.9,yaw:T.yaw},'m5',0xff7a1a,{},d);wreck(T.x,T.z,T.yaw,new THREE.Color(0xb81822));T.st='off';G.BIKE.g.visible=false;const i=G.ents.indexOf(e);if(i>=0)G.ents.splice(i,1);e.hits=0;return}
if(e.guard)e.mode='down',e.upT=1e12;const F=duel(e);if(F){F.st='cool';[F.a,F.b].forEach(o=>{if(o.pose==='punch'||o.pose==='cheer')o.pose=null})}
if(riding(e)){const r=e.bike?e:G.ents.find(o=>o.pax===e);if(r){const y=r.yaw,s=[Math.sin(y),-Math.cos(y)];[r,r.pax].forEach((o,i)=>{if(o&&!o.shot)lay(o,d,[s[0]*(.95+i*.5)-Math.cos(y)*i*.7,s[1]*(.95+i*.5)-Math.sin(y)*i*.7])});r.v=0;if(r.bike){r.bike.rotation.order='YXZ';r.bike.rotation.x=1.22;r.shot.bike=r.bike}return}}lay(e,d)}
/* a body that has come to rest keeps its shape and costs no physics any more */
function rest1(e){const s=e.shot,g=G.meshes.get(e.id),rg=g&&g.userData.rag;s.fz=1;if(!rg||!rg.parts)return;for(const p of rg.parts)G.PHY.w.removeRigidBody(p.b);const i=G.PHY.rags.indexOf(rg);if(i>=0)G.PHY.rags.splice(i,1);g.userData.rag={fz:1}}
/* out of sight: far away, or behind your back */
const unseen=(o,near,far)=>{const d=dist(o,me);return d>far||d>near&&Math.cos(G.cy())*(o.x-me.x)+Math.sin(G.cy())*(o.z-me.z)<0};
/* the body is gone and somebody new does the job: passers-by come back elsewhere, shopkeepers and guests in their own place */
function back(e){const s=e.shot,g=G.meshes.get(e.id);if(!s)return;if(g&&g.userData.rag){if(g.userData.rag.fz)g.userData.rag=null;else G.ragStop(e,false)}e.shot=null;e.hits=0;e.phx=undefined;e.vy=0;e.flT=e.duT=e.ret=0;e.bend=0;still(e);if(s.bike)s.bike.rotation.x=0;if(e.swap||e.cop){gone(e);return}
e.y=s.mob?0:s.y;e.pose=s.mob?null:s.pose;e.yaw=s.yaw;e.hy=s.hy;e.x=s.x;e.z=s.z;if(e.guard)e.hp=3;if(e.pose==='punch'||e.pose==='cheer'||e.guard)e.pose=null;
if(e.home){e.x=e.home.x;e.z=e.home.z;e.yaw=e.hy=e.home.yaw;if(e.home.mode)e.mode=e.home.mode;if(e.ms){e.ai=null;e.away=false;e.pose=null}}
else if(e.br&&e.mode==='stroll'){e.z=e.hz===undefined?s.z:e.hz;for(let i=0;i<12;i++){e.x=rn(e.x0,e.x1);if(dist(e,me)>45)break}}
else if(s.mob){for(let i=0;i<24;i++){const p=G.spawn();e.x=p.x;e.z=p.z;if(dist(e,me)>60)break}e.wx=0;if(e.kind==='crowd'&&!e.drunk){G.GEN[e.id]=any(['m1','m2','m3','m4','m5','m6','f1','f2','f3','f4']);delete G.UNI[e.id];if(g){sc.remove(g);G.meshes.delete(e.id)}}}
e.tg=null;e.stop=null}
function hurt(e,d,head){e.hits=(e.hits||0)+(head?2:1);S.thud();const po=G.POL();if(po&&e.cop)po.hit(e);if(e.hits>=(e.cop?head?2:3:2))fall(e,d);else if(e.taxi)G.say(e,any(OW),1.6);else{if(G.PHY.ok&&mobile(e))e.kb={x:d.x*2.4,z:d.z*2.4};G.say(e,any(OW),1.6)}}
/* the soi's own strollers, guests and riders are drawn by city/buakhao.js: when one is hit, somebody in the same clothes takes the place */
let sn=0;function swapIn(p,type,shirt,f,d,alive){const id='gz'+(sn++%12),old=G.ents.find(e=>e.id===id);if(old)gone(old);G.GEN[id]=type;if(shirt==null)delete G.UNI[id];else G.UNI[id]=[type,shirt];const g=G.meshes.get(id);if(g){sc.remove(g);G.meshes.delete(id)}
const e=G.mk(id,'',0xcccccc,'crowd');Object.assign(e,{x:p.x,z:p.z,yaw:p.yaw,hy:0,swap:f,swT:NOW()+26,vd:70,sl:['Leave me alone!']});G.ents.push(e);if(alive){hurt(e,d);if(!e.shot)e.flT=NOW()+rn(6,9)}else{e.hits=2;lay(e,d)}return e}
function swap(f,d,head){const c=f.car,look=()=>f.fem?[any(['f1','f2']),null]:[any(['m1','m5','m6']),new THREE.Color().setRGB(f.shirt[0],f.shirt[1],f.shirt[2]).getHex()];
if(c){f.hits=(f.hits||0)+(head?2:1);S.thud();if(f.hits<2)return;f.hits=0;const all=c.k==='bike'?G.ZN.m.folk.filter(o=>o.car===c&&!o.off):[f];if(c.k==='bike'){c.gone=true;wreck(c.x,c.z,Math.PI/2-c.a,new THREE.Color().setRGB(...c.c),c)}
all.forEach((o,i)=>{const s=o===f?look():o.fem?['f2',null]:['m1',0x2a2c33];o.off=true;swapIn({x:c.x+Math.cos(c.a)*(1+i*.4)-Math.sin(c.a)*i*.8,z:c.z-Math.sin(c.a)*(1+i*.4)-Math.cos(c.a)*i*.8,yaw:Math.PI/2-c.a},s[0],s[1],o,d)});return}
f.off=true;const l=look(),p={x:f.x,z:f.z,yaw:Math.PI/2-f.a};if(head){S.thud();swapIn(p,l[0],l[1],f,d)}else swapIn(p,l[0],l[1],f,d,1)}
/* a scooter on its side where somebody was riding */
const WR=[];function wreck(x,zz,yaw,col,car){const g=G.mkScoot(col.getHex());g.rotation.order='YXZ';g.position.set(x,low(x,zz)+.02,zz);g.rotation.y=-yaw;g.rotation.x=1.22;g.traverse(m=>{m.userData.noBatch=1});WR.push({g,car,x,z:zz,t:NOW()+rn(30,45)})}
function clear1(now){for(let i=WR.length-1;i>=0;i--){const w=WR[i],leftSoi=w.car&&!G.ZN.on;if(!(leftSoi||now>w.t&&unseen(w,7,45)))continue;if(w.car&&!leftSoi&&!unseen(w.car,8,45))continue;if(w.car){w.car.gone=false;for(const f of G.ZN.m.folk)if(f.car===w.car)f.off=false}sc.remove(w.g);WR.splice(i,1)}}
function gone(e){try{G.ragStop(e,false)}catch(_){}const i=G.ents.indexOf(e);if(i>=0)G.ents.splice(i,1);const c=G.PHY.ch&&G.PHY.ch.get(e);if(c){try{G.PHY.w.removeCollider(c.col,false)}catch(_){}G.PHY.ch.delete(e)}if(e.swap&&!(e.swap.car&&e.swap.car.k==='bike'))e.swap.off=false}
function run(e,dt,now){if(e.br&&e.hz===undefined)e.hz=e.z;if(!e.fdT||now>e.fdT){e.fdT=now+rn(.6,1.2);const a=Math.atan2(e.z-me.z,e.x-me.x)+rn(-.6,.6);e.fd=[Math.cos(a),Math.sin(a)]}const r=G.avoid(e,e.fd[0],e.fd[1],dt),m=e.max;e.in.ix=r[0];e.in.iz=r[1];e.in.sp=1;e.in.j=0;e.max=e.drunk?3.2:5.7;G.step(e,dt);e.max=m}
/* true: this person is dead or running, nothing else to do for them this step */
function ent(e,dt,now){const s=e.shot;if(s){still(e);e.pose='ko';if(e.fz){const F=duel(e);if(F)F.t=Math.max(F.t,6)}if(s.late&&G.meshes.get(e.id)){if(G.PHY.ok)s.rag=G.ragStart(e,s.late.x,s.late.z,4.4);s.late=null}if(s.rag&&!s.fz&&now>s.at+4.5)rest1(e);const h=e.home&&dist(e.home,e)>3?e.home:null;
if(e.swap?!G.ZN.on&&e.swap.x!==undefined||now>s.t&&unseen(e,7,45):now>s.t&&(s.mob?unseen(e,7,45):unseen(e,30,55))&&(!h||unseen(h,15,50)))back(e);return true}
if(e.flT){if(now<e.flT){if(e.pose)e.pose=null;e.talk=0;run(e,dt,now);return true}e.flT=0;e.tg=null;e.wx=0;e.stop=null;if(e.br&&e.hz!==undefined)e.ret=now+12}
/* back to the promenade after running */
if(e.ret){const dz=e.hz-e.z;if(Math.abs(dz)<.3||now>e.ret){e.ret=0;e.z=e.hz}else{const m=e.max;e.in.ix=0;e.in.iz=Math.sign(dz);e.in.sp=1;e.in.j=0;e.max=1.6;G.step(e,dt);e.max=m;return true}}
if(e.duT){const on=now<e.duT;e.bend=cl((e.bend||0)+(on?dt*5:-dt*2.4),0,.95);if(!on&&e.bend<=0)e.duT=0}
if(e.swap){const c=Math.cos(G.cy())*(e.x-me.x)+Math.sin(G.cy())*(e.z-me.z),d=dist(e,me);if(!G.ZN.on||d>30||d>6&&c<0||now>e.swT&&d>8)e.rm=1;else run(e,dt,now);return true}return false}
let scT=0;function noise(now){const m=G.MIS(),po=G.POL();if(m&&m.noise)m.noise();if(po)po.heard();panic(now)}
function panic(now){const m=G.MIS();if(now<scT)return;scT=now+.5;for(const e of G.ents){if(e===me||e.cop||e.shot||e.xin||e.dancer||e.guard||e.taxi||e.pose==='ko'||e.ms&&m&&m.active)continue;const d=dist(e,me);if(d>42||G.ZN.on&&!G.ZN.wants(e)||G.inRoom(e.x,e.z)||G.inBar(e.x,e.z))continue;
if(mobile(e)){if(!e.flT&&Math.random()<.4)G.say(e,any(SCREAM),2.4);e.flT=now+rn(5,9)}else if(!riding(e)){if(!e.duT&&Math.random()<.18)G.say(e,any(SCREAM),2);e.duT=now+rn(3.5,6)}}
if(G.ZN.on)for(const w of G.ZN.m.walkers)if(Math.abs(w.x-me.x)<40){w.hurry=3.4;w.calm=now+rn(5,9);w.dir=w.x>=me.x?1:-1}}

/* ---------- firing ---------- */
const O=new V3(),D=new V3(),P=new V3(),M=new V3();
function shoot(now){mag--;cool=GAP;last=now;rec=1;S.bang();cam.updateMatrixWorld();cam.getWorldPosition(O);cam.getWorldDirection(D);const a=(.002+spread*.014+(me.spd>1?.006:0))*(zoom?.35:1);D.x+=rn(-a,a);D.y+=rn(-a,a);D.z+=rn(-a,a);D.normalize();spread=Math.min(1,spread+.24);
const t0=reach(),h=cast(O,D,help(),t0);P.copy(O).addScaledVector(D,h.t);flT=now+.05;flash.rotation.z=rn(0,6.28);
if(h.k){if(h.k==='e'){const e=h.o.e;P.set(e.x,cl(P.y,low(e.x,e.z)+.5,low(e.x,e.z)+1.65),e.z).addScaledVector(D,-.25);puff(P,h.n,[.5,.45,.4],mob?5:9,1.1);const m=G.MIS();
if(h.o.net){if(now>netT){netT=now+15;G.toast('You can\u2019t hurt other players.')}}else{mark=now+.18;if(m&&m.shot(e,h.head))S.thud();else hurt(e,D,h.head)}}
else if(h.k==='f'){puff(P,h.n,[.5,.45,.4],mob?5:9,1.1);mark=now+.18;swap(h.o.f,D,h.head)}
else{puff(P,h.n,h.k==='c'?[3,2.4,1.4]:[1.6,1.25,.8],mob?6:11,h.k==='c'?2.6:1.9);if(h.k==='c')S.clank();G.propHit(P.x,P.z,D.x,D.z,1.1,2.4)}}
lnT=now+.045;line.userData.to=P.clone();G.kick(rn(-.004,.004),-.011);noise(now);if(mag<=0)reload()}
const reach=()=>{const l=Math.hypot(D.x,D.z)||1;return Math.max(.2,((me.x-O.x)*D.x+(me.z-O.z)*D.z)/(l*l)+.45)},help=()=>G.touchUI()?.028:G.pad()?.022:.004;
function fire(on,id){trig=on;tid=on&&id!==undefined?id:null}
let told=false;try{told=!!localStorage.getItem('nc.gun.seen')}catch(_){}
function tick(dt,now){if(!told&&now>9){told=true;try{localStorage.setItem('nc.gun.seen','1')}catch(_){}G.toast('\uD83D\uDD2B New: a gun! '+(G.touchUI()?'Tap the gun button above JUMP.':G.pad()?'Press the right stick.':'Press G to take it out.'))}if(out){const w=why();if(w){out=false;trig=false;zoom=false;if(w!=='-')G.toast(w)}}const ok=out&&!G.MENU.open;k+=((out?1:0)-k)*Math.min(1,dt*7);if(!out&&k<.004)k=0;z+=((ok&&zoom?1:0)-z)*Math.min(1,dt*10);const run=me.spd>5.4&&now-last>.9&&!trig&&!zoom;up+=((out&&!run?1:0)-up)*Math.min(1,dt*11);rec*=Math.exp(-dt*10);spread=Math.max(0,spread-dt*1.5);cool-=dt;
if(rel>0){rel-=dt;if(rel<=0)mag=MAG}if(ok&&trig&&rel<=0&&cool<=0){if(mag>0)shoot(now);else reload()}
/* with the gun up you face where you look; the legs go where you walk */
if(out&&!run&&!me.ko){let t=G.cy(),rv=1;if(me.spd>.4){let d=na(Math.atan2(me.vz,me.vx)-t);if(Math.abs(d)>1.8){d=na(d+Math.PI);rv=-1}t+=cl(d,-1.1,1.1)}by+=na(t-by)*Math.min(1,dt*13);me.yaw=by;me.rev=rv}else{by=me.yaw;me.rev=1}
if(G.ZN.on)for(const w of G.ZN.m.walkers)if(w.calm&&now>w.calm){w.calm=0;w.hurry=1}if(WR.length)clear1(now);for(let i=G.ents.length-1;i>=0;i--)if(G.ents[i].rm)gone(G.ents[i])}

/* ---------- arms and pistol ---------- */
const Q0=new THREE.Quaternion(),Q1=new THREE.Quaternion(),Q2=new THREE.Quaternion(),UP=new V3(0,1,0),A=new V3(),A2=new V3(),C=new V3(),E=new V3(),F=new V3(),R=new V3(),T=new V3(),W=new V3(),X=new V3();
/* turn a bone so that its child lies in direction dir (w: how much of it) */
function point(b,c,dir,w){b.getWorldPosition(A);c.getWorldPosition(A2);Q0.setFromUnitVectors(A2.sub(A).normalize(),dir);b.getWorldQuaternion(Q1);Q0.multiply(Q1);b.parent.getWorldQuaternion(Q2).invert();Q2.multiply(Q0);b.quaternion.slerp(Q2,w);b.updateMatrixWorld(true)}
function arm(u,s,to,w,pole){const b=u.gb,a=b['upperarm_'+s],l=b['lowerarm_'+s],h=b['hand_'+s];a.getWorldPosition(C);l.getWorldPosition(E);h.getWorldPosition(F);const la=C.distanceTo(E),lb=E.distanceTo(F);W.copy(to).sub(C);const d=Math.min(W.length(),(la+lb)*.985);W.normalize();const x=(la*la-lb*lb+d*d)/(2*d),y=Math.sqrt(Math.max(0,la*la-x*x));X.copy(pole).addScaledVector(W,-pole.dot(W)).normalize();
const el=C.clone().addScaledVector(W,x).addScaledVector(X,y),end=C.clone().addScaledVector(W,d);point(a,l,el.sub(C).normalize(),w);l.getWorldPosition(E);point(l,h,end.sub(E).normalize(),w)}
/* hands: the palm on the grip, thumb side up, fingers closed */
const M0=new THREE.Matrix4(),FI=['index','middle','ring','pinky'],BEND=[[.95,1.25,.7],[1,1.3,.75],[1.05,1.3,.8]];
const frame=(a,b,o)=>{const s=new V3().crossVectors(b,a).normalize(),v=new V3().crossVectors(a,s);return o.setFromRotationMatrix(M0.makeBasis(s,v,a))};
function hand(u,s,fwd,up2,w){const m=u.m,g=u.gb,h=g['hand_'+s];if(!g['f'+s]){const c=[],get=n=>m.getObjectByName(n+'_'+s);g['k'+s]=[get('middle_01'),get('index_01'),get('pinky_01')];if(g['k'+s].some(b=>!b)){g['f'+s]=c;return}
g['k'+s][1].getWorldPosition(A);g['k'+s][2].getWorldPosition(A2);const ax=A.clone().sub(A2).normalize();FI.forEach((f,i)=>{const tr=s==='r'&&i===0;[1,2,3].forEach((k,j)=>{const b=get(f+'_0'+k);if(!b)return;const rest=b.quaternion.clone(),an=(tr?[.35,.75,.45]:BEND[Math.min(i,2)])[j]*(s==='r'?1:-1);Q0.setFromAxisAngle(ax,an);b.getWorldQuaternion(Q1);Q0.multiply(Q1);b.parent.getWorldQuaternion(Q2).invert();b.quaternion.copy(Q2.multiply(Q0));b.updateMatrixWorld(true);c.push([b,rest,b.quaternion.clone()])})});g['f'+s]=c}
const K=g['k'+s];if(K.some(b=>!b))return;h.getWorldPosition(A);K[0].getWorldPosition(A2);const a=A2.clone().sub(A).normalize();K[1].getWorldPosition(A);K[2].getWorldPosition(A2);const b=A.clone().sub(A2).normalize(),q1=frame(a,b,new THREE.Quaternion()).invert(),q2=frame(fwd,up2,new THREE.Quaternion());q2.multiply(q1);h.getWorldQuaternion(Q1);q2.multiply(Q1);h.parent.getWorldQuaternion(Q2).invert();h.quaternion.slerp(Q2.multiply(q2),w);for(const f of g['f'+s])f[0].quaternion.slerpQuaternions(f[1],f[2],w);h.updateMatrixWorld(true)}
function rest(u){if(u.gb&&u.gw){u.gw=0;for(const s of['r','l'])for(const f of u.gb['f'+s]||[])f[0].quaternion.copy(f[1])}}
/* somebody (g, u: the drawn body) holds a pistol: y and pt say where it points, up how far it is raised, w how much of it all */
function hold(g,u,gunG,o){const{y,pt,up:h,w,rec:rc,rel:rl,body}=o;R.set(Math.cos(y)*Math.cos(pt),Math.sin(pt),Math.sin(y)*Math.cos(pt));g.updateMatrixWorld(true);
/* while running or loading the pistol points at the ground */
const lowr=1-h*(rl?.45:1);T.copy(R);if(lowr>.01){X.set(Math.cos(body)*.5,-.9,Math.sin(body)*.5).normalize();T.lerp(X,lowr).normalize()}
if(!u.m||!u.k){gunG.position.set(.45,1.25,.2);gunG.rotation.set(0,Math.PI/2,0);return}
if(!u.gb){u.gb={};for(const n of['spine_01','spine_03','neck_01','upperarm_r','lowerarm_r','hand_r','upperarm_l','lowerarm_l','hand_l'])u.gb[n]=u.m.getObjectByName(n)}const b=u.gb;if(!b.upperarm_r||!b.hand_r||!b.upperarm_l||!b.hand_l)return;
/* the chest turns to where you aim */
const tw=-na(y-body)*h*w;for(const[n,f]of[['spine_01',.45],['spine_03',.55]]){const s=b[n];if(!s)continue;Q0.setFromAxisAngle(UP,cl(tw,-1.3,1.3)*f);s.getWorldQuaternion(Q1);Q0.multiply(Q1);s.parent.getWorldQuaternion(Q2).invert();s.quaternion.copy(Q2.multiply(Q0));s.updateMatrixWorld(true)}
b.upperarm_r.getWorldPosition(A);b.upperarm_l.getWorldPosition(A2);const mid=A.clone().add(A2).multiplyScalar(.5),rt=new V3(-Math.sin(y),0,Math.cos(y)),pol=new V3(rt.x*.5,-1,rt.z*.5),pl=new V3(-rt.x*.7,-1,-rt.z*.7);
const hr=mid.clone().addScaledVector(T,.5-rc*.05).addScaledVector(rt,.075).add(new V3(0,.03+rc*.05-lowr*.02,0)),hl=hr.clone().addScaledVector(rt,-.075);hl.y-=.03;
arm(u,'r',hr,w,pol);arm(u,'l',hl,w*(.25+.75*h),pl);
u.gw=1;X.copy(T);X.y+=rc*.1;X.normalize();{const s=new V3().crossVectors(UP,X).normalize(),v=new V3().crossVectors(X,s).normalize();hand(u,'r',X.clone(),v,w);hand(u,'l',X.clone().addScaledVector(rt,.55).normalize(),v,w*(.25+.75*h))}
b.hand_r.getWorldPosition(A);g.getWorldQuaternion(Q0).invert();/* the pistol stays upright */{const f=X.clone(),s=new V3().crossVectors(UP,f).normalize(),v=new V3().crossVectors(f,s);Q1.setFromRotationMatrix(new THREE.Matrix4().makeBasis(s,v,f))}
gunG.quaternion.copy(Q0).multiply(Q1);gunG.position.copy(g.worldToLocal(A.addScaledVector(X,.115).addScaledVector(rt,-.028).add(new V3(0,.028,0))));gunG.updateMatrixWorld(true)}
function world(dt,now){parts(dt);const g=G.meshes.get('me');line.visible=now<lnT&&!!line.userData.to;if(!g){return}const u=g.userData,busy=!!(me.pose||me.ride||me.seat||me.ko||u.rag);u.rev=me.rev||1;if(pistol.parent!==g)g.add(pistol);const w=busy?0:k;pistol.visible=w>.35;const fl=now<flT&&pistol.visible;flash.visible=flash2.visible=fl;if(w<.02){rest(u);return}
hold(g,u,pistol,{y:G.cy(),pt:-(G.cp()-.2)*1.05,up,w,rec,rel:rel>0,body:me.yaw});if(!u.m||!u.k)return;
if(line.visible){M.set(0,.054,.2);pistol.localToWorld(M);const to=line.userData.to,l=M.distanceTo(to);line.position.copy(M);line.scale.set(1,1,l);line.lookAt(to)}
/* who is in the sights */
if(up>.6){if(now<aT)return;aT=now+.07;cam.getWorldPosition(O);cam.getWorldDirection(D);const h=cast(O,D,help(),reach());aimAt=h.k==='e'&&!h.o.net||h.k==='f'?h:null}else aimAt=null}

/* ---------- camera ---------- */
const L0=new V3(),L1=new V3();function look(bx,byy,bz){const y=G.cy(),p=-(G.cp()-.2)*1.05,c=Math.cos(p);L0.set(bx,byy,bz);L1.set(cam.position.x+Math.cos(y)*c*9,cam.position.y+Math.sin(p)*9,cam.position.z+Math.sin(y)*c*9);cam.lookAt(L0.lerp(L1,k))}

/* ---------- on the screen ---------- */
function icon(x,y,s,c){q.save();q.translate(x,y);q.scale(s,s);q.fillStyle=c;q.beginPath();q.moveTo(-9,-5);q.lineTo(10,-5);q.lineTo(10,0);q.lineTo(1,0);q.lineTo(0,3);q.lineTo(-3.4,3);q.lineTo(-4.6,8.4);q.lineTo(-9.4,8.4);q.lineTo(-7.4,0);q.lineTo(-9,-1);q.closePath();q.fill();q.restore()}
function hud(W,H,now){q.save();q.textBaseline='alphabetic';if(out&&up>.3&&!G.MENU.open){const x=W/2,y=H/2,r=5+spread*9+(me.spd>1?3:0)-z*2,c=aimAt?'#ff4a4a':'#fff';q.globalAlpha=up;q.lineCap='round';for(const[w,s]of[[4,'rgba(0,0,0,.55)'],[2,c]]){q.lineWidth=w;q.strokeStyle=s;q.beginPath();for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){q.moveTo(x+a*r,y+b*r);q.lineTo(x+a*(r+6),y+b*(r+6))}q.stroke()}
if(now<mark){q.lineWidth=2;q.strokeStyle='#fff';q.beginPath();for(const[a,b]of[[1,1],[-1,1],[1,-1],[-1,-1]]){q.moveTo(x+a*6,y+b*6);q.lineTo(x+a*12,y+b*12)}q.stroke()}q.globalAlpha=1}
const am=rel>0?'Loading\u2026':mag+' / '+MAG;q.shadowColor='rgba(0,0,0,.8)';
if(G.touchUI()){q.textAlign='center';if(out){q.fillStyle=trig?'rgba(255,60,50,.85)':'rgba(255,60,50,.55)';q.beginPath();q.arc(W-46,H-122,32,0,7);q.fill();q.fillStyle='#fff';q.font='800 12px sans-serif';q.fillText('FIRE',W-46,H-122);q.font='700 10px sans-serif';q.fillText(am,W-46,H-108);q.fillStyle='rgba(8,4,20,.75)';q.strokeStyle='rgba(255,255,255,.4)';q.lineWidth=1;q.beginPath();q.arc(W-108,H-122,21,0,7);q.fill();q.stroke();icon(W-108,H-123,.95,'#fff');q.strokeStyle='#ff5a5a';q.lineWidth=2.4;q.beginPath();q.moveTo(W-119,H-111);q.lineTo(W-97,H-133);q.stroke()}
else{q.fillStyle='rgba(8,4,20,.75)';q.strokeStyle='rgba(255,255,255,.4)';q.lineWidth=1;q.beginPath();q.arc(W-46,H-106,22,0,7);q.fill();q.stroke();icon(W-46,H-107,1,'#fff')}}
else{q.textAlign='right';q.shadowBlur=4;if(out){q.font='800 20px -apple-system,sans-serif';q.fillStyle=mag<=3||rel>0?'#ff8a5a':'#fff';q.fillText(am,W-14,H-16);icon(W-24-q.measureText(am).width,H-24,1.1,'#fff');if(now<hint){q.font='600 12px -apple-system,sans-serif';q.fillStyle='rgba(255,255,255,.9)';q.fillText(G.pad()?'':'Left click: shoot  \u2022  Right click: aim closer  \u2022  R: load  \u2022  G: put away',W-14,H-42)}}else if(!G.pad()){q.font='700 12px -apple-system,sans-serif';q.fillStyle='#00e8ff';q.fillText('G',W-38,H-14);icon(W-22,H-19,.8,'rgba(255,255,255,.85)')}}
q.restore()}
/* phone buttons: 0 not mine, 1 handled, 2 firing (the same finger also turns the camera) */
function touch(p,id,W,H){if(out){if(Math.hypot(p.x-(W-46),p.y-(H-122))<37){fire(true,id);return 2}if(Math.hypot(p.x-(W-108),p.y-(H-122))<25){toggle();return 1}return 0}if(Math.hypot(p.x-(W-46),p.y-(H-106))<26){toggle();return 1}return 0}
document.addEventListener('pointerlockerror',()=>{noLock=true});
document.addEventListener('mousedown',e=>{if(!out||G.MENU.open||!(document.pointerLockElement===G.el||noLock&&e.target===G.el))return;if(e.button===0)fire(true);else if(e.button===2)zoom=true});
document.addEventListener('mouseup',e=>{if(e.button===0&&tid===null)trig=false;else if(e.button===2)zoom=false});G.el.addEventListener('contextmenu',e=>{if(out)e.preventDefault()});addEventListener('blur',()=>{trig=false;zoom=false});
return{tick,ent,world,look,hud,touch,toggle,reload,release(id){if(tid!==null&&id===tid)fire(false)},padFire(v,zz){if(v||tid==='pad')fire(!!v,'pad');if(!v&&tid==='pad')tid=null;zoom=!!zz},get out(){return out},get k(){return k},get z(){return z},get mag(){return mag},get aim(){return aimAt},objs:[dots,line],cast,back,WR,gone,panic,puff,hold,rest,S,
/* a pistol and its flash for somebody else */copy(){const g=pistol.clone();g.visible=true;return{g,f:g.children.slice(-2)}},tracer:()=>nb(line.clone()),alive,low,shoot:()=>shoot(NOW()),fire,stay(){let n=0;for(const e of G.ents)if(e.shot)n++;return n}}}
