/* Wanted stars and police for NEON CITY. index.html loads this once when you start to play and calls: tick (every simulated step), ent (moves an
   officer), world (caps, pistols, patrol cars, every frame), hud (stars, health, minimap), punch. city/gun.js reports shots and deaths (heard, hit,
   killed). It borrows the way people walk from city/missions.js (nav) and the way they hold a pistol from city/gun.js (hold). No blood. */
export function police(G){
const {THREE,sc,cam,me,q,mob,B}=G,NOW=G.NOW,V3=THREE.Vector3;
const cl=(v,a,b)=>Math.max(a,Math.min(b,v)),na=a=>Math.atan2(Math.sin(a),Math.cos(a)),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),any=a=>a[Math.floor(Math.random()*a.length)],rn=(a,b)=>a+Math.random()*(b-a);
const STEP=[1,3,7,12,20],CREW=[0,2,3,5,7,9],CARN=[0,0,1,1,2,2],MAXC=mob?6:10;
let arrest=false,calm=0,quiet=false,heat=0,stars=0,call=0,vis=false,hid=0,last={x:0,z:0},hp=100,hurtT=-99,bust=0,end=null,safe=0,fired=-99,spT=0,carT=0,live0=0,told=false,near=false,starT=0,look=0;try{told=!!localStorage.getItem('nc.police.seen')}catch(_){}
const st0=document.createElement('style');st0.textContent='#gmr.dead b{color:#d4d4da;letter-spacing:.06em}#gmr.bust b{color:#5a9aff;letter-spacing:.06em}';document.head.appendChild(st0);
const cops=[],cars=[],nav=()=>G.MIS()&&G.MIS().nav;
/* ---------- sounds ---------- */
function snd(f){try{const ac=G.getAC();if(ac)f(ac,ac.currentTime)}catch(_){}}
const tone=(ac,t,f,d,v,ty)=>{const o=ac.createOscillator(),g=ac.createGain();o.type=ty||'triangle';o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+d+.03)};
const shotAt=v=>snd((ac,t)=>{const n=ac.createBufferSource(),b=ac.createBuffer(1,Math.floor(ac.sampleRate*.3),ac.sampleRate),a=b.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*Math.pow(1-i/a.length,5);n.buffer=b;const f=ac.createBiquadFilter(),g=ac.createGain();f.type='lowpass';f.frequency.value=1200+v*3600;g.gain.value=.26*v;n.connect(f);f.connect(g);g.connect(ac.destination);n.start(t)});
const star1=()=>snd((ac,t)=>{tone(ac,t,880,.16,.06,'square');tone(ac,t+.14,1175,.26,.06,'square')}),low1=()=>snd((ac,t)=>{tone(ac,t,220,.6,.1,'sawtooth');tone(ac,t+.3,165,.9,.1,'sawtooth')}),free1=()=>snd((ac,t)=>{tone(ac,t,523,.2,.07);tone(ac,t+.15,784,.4,.07)});
/* one siren for the nearest car */
let SI=null;function siren(d){const on=d<95&&G.playing()&&G.onScr();if(!on){if(SI){const s=SI;SI=null;try{s.g.gain.setTargetAtTime(0,s.ac.currentTime,.1);s.o.stop(s.ac.currentTime+.6);s.l.stop(s.ac.currentTime+.6)}catch(_){}}return}
if(!SI)snd((ac,t)=>{const o=ac.createOscillator(),l=ac.createOscillator(),lg=ac.createGain(),g=ac.createGain(),f=ac.createBiquadFilter();o.type='square';o.frequency.value=820;l.type='triangle';l.frequency.value=.55;lg.gain.value=260;l.connect(lg);lg.connect(o.frequency);f.type='lowpass';f.frequency.value=1500;g.gain.value=0;o.connect(f);f.connect(g);g.connect(ac.destination);o.start(t);l.start(t);SI={o,l,g,ac}});
if(SI)SI.g.gain.setTargetAtTime(.034*Math.pow(1-d/95,1.6),SI.ac.currentTime,.12)}

/* ---------- crimes: only what somebody sees or hears counts ---------- */
const inside=()=>!!G.XT.cur&&G.XT.cur!=='roof';
function witness(x){for(const e of G.ents)if(e!==me&&e!==x&&!e.shot&&!e.xin&&e.pose!=='ko'&&dist(e,me)<45)return true;return G.ZN.on}
const pass=()=>{const m=G.MIS();return!!(m&&m.active&&m.active.onShot)};/* chasing the phone thief is on the side of the law */
function up(h,quick){heat=Math.min(24,Math.max(heat,h));if(!stars&&!call)call=NOW()+(quick?rn(1.4,2.4):rn(2.6,4.4));else if(stars)level()}
function level(){let s=0;for(const t of STEP)if(heat>=t)s++;if(s>stars){const f=!stars;stars=s;starT=NOW();star1();vis=!f;hid=f?-9:0;last={x:me.x,z:me.z};spT=Math.min(spT,NOW()+.6);if(f){G.toast('\u2B50 Somebody called the police!');if(!told){told=true;try{localStorage.setItem('nc.police.seen','1')}catch(_){}G.toast('Run and hide until the stars are gone, or stand still and they take you in.')}}}}
function heard(){fired=NOW();if(end||pass())return;if(stars){if(vis)up(heat+.04)}else if(witness())up(1)}
function hit(e){if(end)return;fired=NOW();e.mad=1;up(Math.max(heat+.8,3),1)}
function killed(e){if(end||pass()&&!e.cop)return;if(e.cop)up(Math.max(heat+2.2,4),1);else if(stars||witness(e))up(heat+1,1)}

/* ---------- ways through the city: along the middle of the streets ---------- */
function way(A,Z){const a=G.roadPt(A.x,A.z),z=G.roadPt(Z.x,Z.z),C=56,P=[a.ax?[a.line,A.z]:[A.x,a.line]],cx=v=>Math.round(cl(v,C,504)/C)*C,cz=v=>Math.round(cl(v,C,392)/C)*C;
if(a.ax===z.ax){if(a.line!==z.line){const c=a.ax?cz((A.z+Z.z)/2):cx((A.x+Z.x)/2);P.push(a.ax?[a.line,c]:[c,a.line],a.ax?[z.line,c]:[c,z.line])}}else P.push(a.ax?[a.line,z.line]:[z.line,a.line]);
P.push(z.ax?[z.line,cl(Z.z,8,G.H-4)]:[cl(Z.x,8,G.W-8),z.line]);return P.filter((p,i)=>!i||Math.hypot(p[0]-P[i-1][0],p[1]-P[i-1][1])>1)}
const Zn=()=>({x0:G.BKR[0].x,x1:G.BKR[1].x+G.BKR[1].w,g0:G.BKR[0].x+G.BKR[0].w,g1:G.BKR[1].x,z:G.TXD.bk.z}),inSoi=p=>{const s=Zn();return p.x>s.x0-1&&p.x<s.x1+1&&Math.abs(p.z-s.z)<11.4};
const seesMe=(e,all)=>{const n=nav();return!!n&&!inside()&&n.sees(e,me,all)};
/* a place to appear: not too close, not where you are looking */
function away(a,b){const n=nav(),y=G.cy(),c=vis||hid<0?me:last;let best=null,bs=-1;for(let i=0;i<14;i++){const t=rn(0,6.28),d=rn(a,b),x=cl(c.x+Math.cos(t)*d,5,G.W-5),z=cl(c.z+Math.sin(t)*d,5,G.H+6),r=G.roadPt(x,z),p=n.spot(r.ax?r.line+any([-8,8,5,-5]):x,r.ax?z:r.line+any([-8,8,5,-5]));const dd=dist(p,me);if(dd<a*.8||inSoi(p))continue;
const s=n.sees(p,me),back=Math.cos(y)*(p.x-me.x)+Math.sin(y)*(p.z-me.z)<0,sc1=(s?back?1:0:2.4)+(stars>1&&me.spd>2?((p.x-me.x)*me.vx+(p.z-me.z)*me.vz)/(dd*me.spd)*.6:0);if(sc1>bs){bs=sc1;best=p}}return best}

/* ---------- officers ---------- */
const SP=()=>[5.6,5.6,5.9,6.3,6.7,7][stars],EYE=()=>30+stars*6;/* you run at 7, a Gold Bull makes it 9.8 */
let id=0;const SAY1=['Stop! Police!','Hands up!','Don\u2019t move!','You! Stop there!'],SAY2=['Shots fired!','Drop the gun!','He has a gun!','Cover me!'],SAY3=['Where did he go?','Check that corner.','He can\u2019t be far.','Anybody see him?'];
function officer(p,yaw,car){const i='pol'+(id++%24),old=G.ents.find(e=>e.id===i);if(old)drop(old);G.GEN[i]=any(['m1','m5','m6']);G.UNI[i]=[G.GEN[i],0xa88f62];const g=G.meshes.get(i);if(g){sc.remove(g);G.meshes.delete(i)}
const e=G.mk(i,'Police',0x4a7aff,'fixed');Object.assign(e,{x:p.x,z:p.z,yaw,hy:yaw,cop:1,mute:1,vd:95,car:car||null,cd:rn(.6,1.8),lo:rn(0,.2),off:[rn(-5,5),rn(-5,5)],sT:0,say:NOW()+rn(.5,3),aim:0});G.ents.push(e);cops.push(e);return e}
function drop(e){const i=cops.indexOf(e);if(i>=0)cops.splice(i,1);const g=G.GUN();if(g)g.gone(e);else{const j=G.ents.indexOf(e);if(j>=0)G.ents.splice(j,1)}}
/* where an officer runs when he cannot see you: along your footsteps, or through the streets */
function route(e,to,sp,dt){const n=nav(),now=NOW();if(!inSoi(e)&&inSoi(to)||inSoi(e)&&!inSoi(to)){const s=Zn(),o=inSoi(e)?e:to,gx=[s.x0,s.g0,s.g1,s.x1].reduce((b,x)=>Math.abs(x-o.x)<Math.abs(b-o.x)?x:b),out=gx===s.x0||gx===s.g1?-3:3,G1={x:gx+out,z:s.z+e.off[0]*.3},G2={x:gx-out*1.6,z:s.z+e.off[0]*.3},A=inSoi(e)?G2:G1,Bp=inSoi(e)?G1:G2;if(dist(e,A)<2.4)e.gate=now+4;if(e.gate>now)return n.go(e,Bp.x,Bp.z,sp,dt);to=A;if(dist(e,A)<14||inSoi(e))return n.go(e,A.x,A.z,sp,dt)}
if(vis||hid<5){if(now>(e.trT||0)){e.trT=now+.3;e.tr=null;for(let i=n.TRAIL.length-1;i>=0;i-=2)if(n.sees(e,n.TRAIL[i],1)){e.tr=n.TRAIL[Math.min(n.TRAIL.length-1,i+(dist(e,n.TRAIL[i])<1.5?2:0))];break}}if(e.tr)return n.go(e,e.tr.x,e.tr.z,sp,dt)}
if(n.sees(e,to,1))return n.go(e,to.x,to.z,sp,dt);
if(!e.P||now>e.pT||Math.hypot(e.pt.x-to.x,e.pt.z-to.z)>14){e.P=way(e,to);e.pi=1;e.pT=now+7;e.pt={x:to.x,z:to.z}}const p=e.P[Math.min(e.pi,e.P.length-1)],d=n.go(e,p[0]+e.off[0],p[1]+e.off[1],sp,dt);if(d<4){if(e.pi<e.P.length-1)e.pi++;else return n.go(e,to.x,to.z,sp,dt)}return d}
function ent(e,dt,now){const n=nav();if(!n){e.spd=0;return}const d=dist(e,me);
if(e.koT){n.still(e);e.pose='ko';if(now>e.koT){e.koT=0;e.pose=null;try{G.ragStop(e,true)}catch(_){}e.phx=undefined;e.mad=1}return}if(e.pose==='punch'&&now>(e.pT||0))e.pose=null;
if(e.stun>0){e.stun-=dt;e.aim=0;n.still(e);n.turn(e,Math.atan2(me.z-e.z,me.x-e.x),dt);return}
/* all over: walk away and be gone when nobody looks */
if(!stars){e.aim=0;e.leave=e.leave||now;if(now-e.leave>3&&(d>58||d>9&&Math.cos(G.cy())*(e.x-me.x)+Math.sin(G.cy())*(e.z-me.z)<0||now-e.leave>40)){e.rm=1;return}const a=Math.atan2(e.z-me.z,e.x-me.x)+e.off[0]*.12;n.go(e,e.x+Math.cos(a)*6,e.z+Math.sin(a)*6,1.7,dt);return}e.leave=0;
e.lo-=dt;if(e.lo<=0){e.lo=.2;e.los=d<62&&seesMe(e,d<26);e.los0=e.los||d<62&&seesMe(e)}
const armed=stars>=2||e.mad||now-fired<9,shoot=armed&&!end&&now>safe&&!quiet,inS=inSoi(me),rg=inS?15:21;
if(e.los&&now>e.say){e.say=now+rn(4,9);G.say(e,any(armed?SAY2.concat(SAY1):SAY1),1.8)}
/* close enough to take you in, if you stand still */
if(d<1.7&&!end&&!inside()&&me.spd<2.4&&now-fired>1.6&&now>safe&&(stars<4||quiet)){e.aim=0;n.still(e);n.turn(e,Math.atan2(me.z-e.z,me.x-e.x),dt,9);arrest=true;near=true;return}
if(shoot&&e.los&&d<rg){e.hold=(e.hold||0)-dt;if(e.hold<-1.3||d<7&&e.hold<=0)e.hold=rn(1.6,3);
if(e.hold>0||d<4.5&&now-fired<6){n.still(e);n.turn(e,Math.atan2(me.z-e.z,me.x-e.x),dt,9);e.aim=Math.min(1,e.aim+dt*5);e.cd-=dt;if(e.cd<=0&&e.aim>=1){e.cd=rn(1.05,1.9)-stars*.09;fire(e,d,now)}return}e.aim=Math.max(0,e.aim-dt*4);n.go(e,me.x,me.z,3.4,dt);return}
e.aim=Math.max(0,e.aim-dt*5);if(e.los&&d<36&&!inside()){if(d>1.2)n.go(e,me.x,me.z,d<3.4?Math.max(4.4,me.spd*.94):SP(),dt);else n.still(e);return}
/* looking for you */
if(!vis&&hid>2.5&&dist(e,last)<18){if(now>e.sT){e.sT=now+rn(3,6);const p=n.spot(last.x+rn(-17,17),last.z+rn(-17,17));e.go={x:p.x,z:p.z};if(Math.random()<.3)G.say(e,any(SAY3),2)}if(e.go&&dist(e,e.go)>1.2)n.go(e,e.go.x,e.go.z,3,dt);else{n.still(e);e.yaw+=Math.sin(now*1.3+e.off[0])*dt}return}
route(e,vis?me:last,SP()+.2,dt)}
/* an officer's shot: better close by and when you stand still */
const P1=new V3(),P2=new V3(),D1=new V3();
function fire(e,d,now){const g=G.GUN();e.flT=now+.06;e.rec=1;shotAt(cl(1-d/70,.15,1));if(g)g.panic(now);const p=cl(.3+stars*.055-d*.012-(me.spd>5?.2:me.spd>2?.08:0),.05,.55),h=Math.random()<p&&!me.ride,y=G.walkY(me.x,me.z)+(me.y||0);P2.set(me.x+(h?0:rn(-.9,.9)),y+(h?1.2:rn(.2,2)),me.z+(h?0:rn(-.9,.9)));if(!h){D1.set(P2.x-e.x,0,P2.z-e.z).normalize();P2.addScaledVector(D1,rn(1,5));if(g)g.puff(P2,new V3(-D1.x,.6,-D1.z),[1.6,1.25,.8],5,1.7)}e.to=P2.clone();if(h)hurt(rn(5,8)+stars*.5,e)}
function hurt(n,e){const now=NOW();if(end||now<safe||!G.playing())return;hp-=n;hurtT=now;G.red();if(e&&G.PHY.ok&&!me.seat){const a=Math.atan2(me.z-e.z,me.x-e.x);me.kb={x:Math.cos(a)*1.4,z:Math.sin(a)*1.4}}if(hp<=0){hp=0;over('dead',e)}else if(Math.random()<.35)G.say(me,any(['Ow!','Argh!','I\u2019m hit!']),.9)}
/* fists work too */
function punch(){let t=null,b=1.9;for(const e of cops)if(!e.shot&&!e.koT&&dist(e,me)<b){b=dist(e,me);t=e}if(!t)return false;const a=Math.atan2(t.z-me.z,t.x-me.x);me.yaw=a;G.sfx('punch');t.ph=(t.ph||0)+1;t.stun=.6;t.mad=1;if(G.PHY.ok)t.kb={x:Math.cos(a)*3.6,z:Math.sin(a)*3.6};if(t.ph>=4){t.ph=0;t.koT=NOW()+12;t.stun=0;t.pose='ko';G.ragStart(t,Math.cos(a),Math.sin(a),4)}else G.say(t,any(['Oof!','Hey!','Big mistake!']),1);up(Math.max(heat+.5,1),1);return true}

/* ---------- caught, or shot ---------- */
function over(k,e){end={k,t:NOW(),s:Math.max(1,stars),done:false};const g=G.GUN();if(g&&g.out)g.toggle();if(me.seat)G.standUp();G.closeMenu();me.ko=1;me.vx=me.vz=0;low1();
if(k==='dead'){const a=e?Math.atan2(me.z-e.z,me.x-e.x):0;me.pose='ko';if(G.PHY.ok)end.rag=G.ragStart(me,Math.cos(a),Math.sin(a),3.6);G.banner('WASTED','','dead',3.4)}else{me.pose='cheer';G.banner('BUSTED','','bust',3.4);const c=cops.find(c=>!c.shot&&dist(c,me)<4);if(c)G.say(c,'You are coming with us.',3)}}
function finish(){const k=end.k,s=end.s,want=k==='dead'?500:400*s,pay=Math.min(G.WAL.b,want),P=k==='dead'?HOSP:STAT;if(end.rag)G.ragStop(me,false);me.ko=0;me.pose=null;me.kb=null;G.WAL.b-=pay;G.saveW();clear();for(const e of cops.slice())drop(e);for(const c of cars.slice())goneCar(c);const m=G.MIS();if(m&&m.active)m.lose(k==='dead'?'You died.':'The police took you in.');const p=nav().spot(P.x,P.z);G.XT.go(null,p.x,p.z,P.yaw,G.walkY(p.x,p.z));hp=100;safe=NOW()+5;end=null;
G.toast(k==='dead'?'\uD83C\uDFE5 You woke up outside the hospital. The bill: '+pay.toLocaleString('en-US')+'\u0E3F':'\uD83D\uDE94 The police let you go. The fine: '+pay.toLocaleString('en-US')+'\u0E3F')}
function clear(){heat=0;stars=0;call=0;vis=false;hid=0;bust=0;fired=-99}

/* ---------- patrol cars ---------- */
const T0=G.VEH.car('pick'),wt=new THREE.Color(1,1,1),txt=(()=>{const c=document.createElement('canvas');c.width=512;c.height=96;const x=c.getContext('2d');x.fillStyle='#7a1020';x.fillRect(0,0,512,96);x.fillStyle='#f4f4f4';x.fillRect(0,6,512,4);x.fillRect(0,86,512,4);x.font='900 58px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('POLICE  \u0E15\u0E33\u0E23\u0E27\u0E08',256,50);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t})();
const sideM=new THREE.MeshStandardMaterial({map:txt,roughness:.5}),dark=new THREE.MeshStandardMaterial({color:0x15161a,roughness:.5}),lampM=c=>new THREE.MeshBasicMaterial({color:c}),glM=c=>new THREE.MeshBasicMaterial({map:G.glowT,color:c,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false,side:THREE.DoubleSide});
const RD=new THREE.Color(5,.12,.1),BL=new THREE.Color(.12,.4,6),RDo=new THREE.Color(.25,.01,.01),BLo=new THREE.Color(.01,.03,.3);
function build(){const g=new THREE.Group(),one=(geo,mat,c)=>{const m=new THREE.InstancedMesh(geo,mat,1);m.setMatrixAt(0,new THREE.Matrix4());m.setColorAt(0,c);m.frustumCulled=false;return m};const b0=one(T0.L[0],G.VEH.cmat,wt),b1=one(T0.L[1],G.VEH.cmat,wt),lp=one(T0.lamp,G.VEH.lmat,new THREE.Color(1,0,0));b0.castShadow=b1.castShadow=true;g.add(b0,b1,lp);
const W=T0.W.map(([x,y,z,s])=>{const h=new THREE.Group(),w=one(G.VEH.carWheel(1),G.VEH.cmat,wt);if(z<0)w.rotation.y=Math.PI;w.scale.setScalar(s);h.add(w);h.position.set(x,y,z);g.add(h);return h});
for(const s of[-1,1]){const p=new THREE.Mesh(new THREE.PlaneGeometry(2.1,.4),sideM);p.position.set(.02,.86,s*1.0);p.rotation.y=s>0?0:Math.PI;g.add(p)}
const bar=new THREE.Mesh(new THREE.BoxGeometry(.3,.07,1.2),dark);bar.position.set(.1,1.8,0);const r=new THREE.Mesh(new THREE.BoxGeometry(.26,.13,.52),lampM(0xff0000)),b=new THREE.Mesh(new THREE.BoxGeometry(.26,.13,.52),lampM(0x0000ff));r.position.set(.1,1.89,.3);b.position.set(.1,1.89,-.3);
const gr=new THREE.Mesh(new THREE.PlaneGeometry(3.4,3.4),glM(0xff2010)),gb=new THREE.Mesh(new THREE.PlaneGeometry(3.4,3.4),glM(0x2050ff)),fr=new THREE.Mesh(new THREE.PlaneGeometry(13,13).rotateX(-Math.PI/2),glM(0x801008)),fb=new THREE.Mesh(new THREE.PlaneGeometry(13,13).rotateX(-Math.PI/2),glM(0x0c2890));gr.position.set(.1,1.95,.3);gb.position.set(.1,1.95,-.3);fr.position.y=fb.position.y=.05;g.add(bar,r,b,gr,gb,fr,fb);g.traverse(o=>{o.userData.noBatch=1});sc.add(g);return{g,b0,b1,W,r,b,gr,gb,fr,fb,lp}}
const POOL=[];
function sendCar(now){let A=null,bs=-1;for(let i=0;i<20;i++){const t=rn(0,6.28),d=rn(95,150),x=me.x+Math.cos(t)*d,z=me.z+Math.sin(t)*d;if(x<10||z<10||x>G.W-10||z>G.H-6)continue;const r=G.roadPt(x,z),p=r.ax?{x:r.line,z}:{x,z:r.line},dd=dist(p,me);if(dd<70)continue;const s=nav().sees(p,me)?0:1;if(s>bs){bs=s;A=p}if(s)break}if(!A)return;const b=POOL.pop()||build();b.g.visible=true;const c={b,x:A.x,z:A.z,yaw:0,v:9,s:0,st:'come',t:now,crew:0,blk:0,out:0,wa:0};plan(c,target());const P=c.P;c.yaw=P.length>1?Math.atan2(P[1][1]-P[0][1],P[1][0]-P[0][0]):0;cars.push(c)}
const target=()=>{const o=vis?me:last;if(!inSoi(o))return{x:o.x,z:o.z};const s=Zn(),g=[[s.x0-7,s.z],[(s.g0+s.g1)/2,s.z-15],[s.x1+7,s.z]].sort((a,b)=>Math.abs(a[0]-o.x)-Math.abs(b[0]-o.x))[0];return{x:g[0],z:g[1]}};
function plan(c,to){c.P=way(c,to);c.to=to;c.S=[0];for(let i=1;i<c.P.length;i++)c.S.push(c.S[i-1]+Math.hypot(c.P[i][0]-c.P[i-1][0],c.P[i][1]-c.P[i-1][1]));c.s=0}
function at(c,s){const S=c.S,P=c.P;let i=1;while(i<S.length-1&&S[i]<s)i++;if(P.length<2)return P[0];const t=cl((s-S[i-1])/((S[i]-S[i-1])||1),0,1);return[P[i-1][0]+(P[i][0]-P[i-1][0])*t,P[i-1][1]+(P[i][1]-P[i-1][1])*t]}
/* a parked patrol car is solid: you can hide behind it */
function solid(c,on){if(on&&!c.box){const v=Math.abs(Math.sin(c.yaw))>.7,w=v?1.9:4.9,d=v?4.9:1.9;c.box={x:c.x-w/2,z:c.z-d/2,w,d,h:0,top:1.5};B.push(c.box);if(G.PHY.ok)c.box.col=G.fix(w/2,.75,d/2,c.x,.75,c.z);if(Math.abs(me.x-c.x)<w/2+.5&&Math.abs(me.z-c.z)<d/2+.5){me.z=c.z+(me.z<c.z?-1:1)*(d/2+.6);me.phx=undefined}}
else if(!on&&c.box){const i=B.indexOf(c.box);if(i>=0)B.splice(i,1);if(c.box.col)try{G.PHY.w.removeCollider(c.box.col,false)}catch(_){}c.box=null}}
function goneCar(c){solid(c,false);const i=cars.indexOf(c);if(i>=0)cars.splice(i,1);c.b.g.visible=false;POOL.push(c.b)}
function drive(c,dt,now){const d=dist(c,me),L=c.S[c.S.length-1];if(c.st==='stop'){c.v=0;if(!stars){if(now-c.t>7){solid(c,false);c.st='go';c.t=now;plan(c,{x:me.x<G.W/2?G.W-20:20,z:me.z<G.H/2?G.H-30:30})}}else if(d>70&&now-c.t>9||now-c.t>75&&d>40){solid(c,false);c.st='go';c.t=now;plan(c,{x:me.x<G.W/2?G.W-20:20,z:me.z<G.H/2?G.H-30:30})}
else{const n=stars>=4&&!mob?3:2;if(c.crew<n&&now>c.out&&live0<CREW[stars]+2&&cops.length<MAXC+2){c.out=now+.5;const s=c.crew%2?1:-1,x=c.x-Math.sin(c.yaw)*1.7*s-Math.cos(c.yaw)*(c.crew>1?1.5:0),z=c.z+Math.cos(c.yaw)*1.7*s-Math.sin(c.yaw)*(c.crew>1?1.5:0),p=nav().spot(x,z,.5);c.crew++;officer(p,c.yaw,c)}}return}
if(c.st==='come'){const to=target();if(!stars){c.st='go';plan(c,{x:c.x<G.W/2?G.W-20:20,z:c.z<G.H/2?G.H-30:30})}else if(Math.hypot(to.x-c.to.x,to.z-c.to.z)>22&&now>(c.re||0)){c.re=now+1.5;const v=c.v;plan(c,to);c.v=v}else if(d<21&&(d<13||seesMe(c))||L-c.s<1.2){c.v=0;c.st='stop';c.t=now;c.out=now+.3;c.yaw=Math.round(c.yaw/(Math.PI/2))*Math.PI/2;solid(c,true);return}}
else if(d>75&&!nav().sees(c,me)||d>150||L-c.s<2&&now-c.t>3){goneCar(c);return}
let vm=c.st==='go'?9:15.5;const rem=c.S[c.S.length-1]-c.s;for(let i=1;i<c.P.length-1;i++){const k=c.S[i]-c.s;if(k>-3&&k<20)vm=Math.min(vm,k<5?5.5:9)}if(c.st==='come')vm=Math.min(vm,Math.sqrt(2*6*Math.max(.05,rem)));
/* mind the people */
const fx=Math.cos(c.yaw),fz=Math.sin(c.yaw);let bl=false;for(const e of G.ents){if(e.shot||e.br||e.ride)continue;const rx=e.x-c.x,rz=e.z-c.z,f=rx*fx+rz*fz;if(f>1&&f<9&&Math.abs(-rx*fz+rz*fx)<1.5){bl=true;break}}if(bl&&c.blk<3){c.blk+=dt;vm=Math.min(vm,.4)}else if(!bl)c.blk=0;
c.v+=cl(vm-c.v,-15*dt,7*dt);c.s+=c.v*dt;const p=at(c,c.s+1.2),k=1-Math.exp(-dt*7),ox=c.x,oz=c.z;c.x+=(p[0]-c.x)*k;c.z+=(p[1]-c.z)*k;const mx=c.x-ox,mz=c.z-oz;if(mx*mx+mz*mz>1e-5)c.yaw+=na(Math.atan2(mz,mx)-c.yaw)*Math.min(1,dt*8);c.wa+=Math.hypot(mx,mz)/T0.R}

/* ---------- every step ---------- */
function tick(dt,now){if(end){me.ko=1;me.vx=me.vz=0;me.pose=end.k==='dead'?'ko':'cheer';if(!end.done&&now-end.t>3.1){end.done=true;G.fade(.5,finish,'')}return}
if(call&&now>call){call=0;level()}if(hp<100&&now-hurtT>7)hp=Math.min(100,hp+dt*9);
for(let i=cops.length-1;i>=0;i--){const e=cops[i];if(e.rm)drop(e);else if(G.ents.indexOf(e)<0)cops.splice(i,1)}
if(!stars&&!cops.length&&!cars.length){near=false;return}const n=nav();if(!n)return;for(const c of cars.slice())drive(c,dt,now);
near=false;let live=0;live0=0;for(const e of cops)if(!e.shot&&!e.koT){live++;live0=live;if(dist(e,me)<3)near=true}if(!stars)return;n.trail();
look-=dt;if(look<=0){look=.2;let v=false;if(!inside())for(const e of cops)if(!e.shot&&!e.koT&&!e.stun&&e.los0&&dist(e,me)<EYE()){v=true;break}if(!v&&!inside())for(const c of cars)if(c.st!=='go'&&dist(c,me)<EYE()&&n.sees(c,me)){v=true;break}vis=v}
if(vis){hid=0;last.x=me.x;last.z=me.z}else{const ins=inside();if(ins&&hid<0)hid=0;hid+=dt;if(hid<-3&&!ins){last.x=me.x;last.z=me.z}if(!ins&&now-fired<.4&&witness()){hid=0;last.x=me.x;last.z=me.z}if(hid>8+stars*4){clear();free1();G.toast('\uD83D\uDE0E You lost the police.');return}}
if(arrest){bust+=dt;if(bust>=1.7){bust=0;arrest=false;over('bust');return}}else bust=Math.max(0,bust-dt*1.6);arrest=false;
/* standing still with empty hands means you give up: up to three stars they come and take you in instead of shooting */
const gn=G.GUN();calm=me.spd<1.2&&now-fired>4&&!(gn&&gn.out)?calm+dt:0;quiet=stars<4&&calm>1;
/* nobody stands inside somebody else */
for(let i=0;i<cops.length;i++)for(let j=i+1;j<cops.length;j++){const a=cops[i],b=cops[j];if(a.shot||b.shot||a.koT||b.koT)continue;const dx=a.x-b.x,dz=a.z-b.z,d=Math.hypot(dx,dz);if(d<.85){const k=(.85-d)*Math.min(.5,dt*6),x=d>.01?dx/d:1,z=d>.01?dz/d:0;for(const[e,s]of[[a,1],[b,-1]]){const X=e.x+x*k*s,Z=e.z+z*k*s;if(n.clear(X,Z,.5)){e.x=X;e.z=Z}}}}
/* reinforcements */
const want=Math.min(MAXC,CREW[stars]);if(live<want&&now>spT&&cops.length<MAXC+4){spT=now+(live<2?rn(1.5,3):rn(3.5,6.5)-stars*.4);if(inSoi(last)){const s=Zn(),g=[[s.x0-6,s.z],[s.x1+6,s.z],[(s.g0+s.g1)/2,s.z-20],[(s.g0+s.g1)/2,s.z+20]].filter(p=>Math.hypot(p[0]-me.x,p[1]-me.z)>16),p=any(g);if(p){const o=n.spot(p[0],p[1]+rn(-1.5,1.5));officer(o,Math.atan2(me.z-o.z,me.x-o.x))}}else{const p=away(56-stars*6,78-stars*4);if(p){const k=Math.min(2,want-live);for(let i=0;i<k;i++){const o=n.spot(p.x+i*1.2,p.z+i*.6);officer(o,Math.atan2(me.z-o.z,me.x-o.x))}}}}
const nc=mob?Math.min(1,CARN[stars]):CARN[stars];if(cars.filter(c=>c.st!=='go').length<nc&&now>carT){carT=now+rn(9,15);sendCar(now)}}

/* ---------- pictures: cap, pistol, tracer, patrol cars ---------- */
const capM=new THREE.MeshStandardMaterial({color:0x4a3a26,roughness:.7}),visM=new THREE.MeshStandardMaterial({color:0x0c0c0e,roughness:.3}),badM=new THREE.MeshStandardMaterial({color:0xd8b040,roughness:.3,metalness:.9});
function cap(g,u){const h=u.m&&u.m.getObjectByName('head');if(!h)return;g.updateMatrixWorld(true);const c=new THREE.Group(),a=new THREE.Mesh(new THREE.CylinderGeometry(.135,.108,.075,18),capM),t=new THREE.Mesh(new THREE.CylinderGeometry(.128,.135,.02,18),capM),v=new THREE.Mesh(new THREE.CylinderGeometry(.1,.112,.014,16,1,false,0,Math.PI),visM),b=new THREE.Mesh(new THREE.SphereGeometry(.018,8,6),badM);t.position.y=.047;v.position.set(.055,-.034,0);v.rotation.z=-.18;b.position.set(.118,.01,0);c.add(a,t,v,b);c.traverse(o=>{o.userData.noBatch=1;o.castShadow=true});const p=h.getWorldPosition(new V3());g.worldToLocal(p);c.position.set(p.x+.018,p.y+.128,p.z);c.scale.setScalar(.9);g.add(c);c.updateMatrixWorld(true);h.attach(c);u.cap=c}
function world(dt,now){const gn=G.GUN(),cx=cam.position.x,cz=cam.position.z;for(const e of cops){const g=G.meshes.get(e.id);if(!g||!g.userData.m)continue;const u=g.userData;if(!u.cap)cap(g,u);if(!gn)continue;if(!e.pst){const c=gn.copy();e.pst=c.g;e.pf=c.f;e.ln=gn.tracer();sc.add(e.ln)}if(e.pst.parent!==g)g.add(e.pst);e.rec=(e.rec||0)*Math.exp(-dt*10);const armed=!e.shot&&!e.koT&&!u.rag&&!e.pose&&(e.aim>0||stars>=2||e.mad||now-fired<9)&&stars>0,far=Math.hypot(e.x-cx,e.z-cz)>48||!g.visible;e.w=cl((e.w||0)+(armed?dt*6:-dt*6),0,1);e.pst.visible=e.w>.3&&!far;const fl=now<(e.flT||0)&&e.pst.visible;e.pf.forEach(f=>f.visible=fl);if(e.w<.02||far){if(u.gw)gn.rest(u)}else{const dy=G.walkY(me.x,me.z)+(me.y||0)+1.15-(G.walkY(e.x,e.z)+1.4);gn.hold(g,u,e.pst,{y:Math.atan2(me.z-e.z,me.x-e.x),pt:Math.atan2(dy,Math.max(1,dist(e,me))),up:e.aim,w:e.w,rec:e.rec,rel:false,body:e.yaw})}
const L=now<(e.flT||0)&&e.to&&!far;e.ln.visible=!!L;if(L){P1.set(0,.054,.2);e.pst.localToWorld(P1);const l=P1.distanceTo(e.to);e.ln.position.copy(P1);e.ln.scale.set(1,1,l);e.ln.lookAt(e.to)}}
for(const o of LN)if(!cops.includes(o.e)&&o.e.ln){sc.remove(o.e.ln);o.e.ln=null}LN.length=0;for(const e of cops)LN.push({e});
let sd=1e9;const f=Math.floor(now*7)%4;for(const c of cars){const b=c.b,d=Math.hypot(c.x-cx,c.z-cz),on=c.st!=='go'||stars>0;if(c.st!=='go'&&stars>0)sd=Math.min(sd,c.st==='stop'&&now-c.t>6?d*1.6:d);b.g.visible=!G.ZN.on&&d<190;b.g.position.set(c.x,0,c.z);b.g.rotation.y=-c.yaw;b.b0.visible=d<32;b.b1.visible=d>=32;b.W.forEach(w=>{w.rotation.z=-c.wa});const r=on&&f<2,l=on&&f>=2;b.r.material.color.copy(r?RD:RDo);b.b.material.color.copy(l?BL:BLo);b.gr.visible=b.fr.visible=r;b.gb.visible=b.fb.visible=l;const a=Math.atan2(cx-c.x,cz-c.z)+c.yaw;b.gr.rotation.y=b.gb.rotation.y=a}siren(sd)}
const LN=[];

/* ---------- two places with a sign ---------- */
function sign(b,n,o,t1,t2,bg,fg,ic,br){const c=document.createElement('canvas');c.width=640;c.height=176;const x=c.getContext('2d');x.fillStyle=bg;x.fillRect(0,0,640,176);x.strokeStyle=fg;x.lineWidth=6;x.strokeRect(9,9,622,158);x.fillStyle=fg;x.textAlign='center';x.textBaseline='middle';x.font='900 62px sans-serif';x.fillText(ic+' '+t1,320,64,590);x.font='700 44px sans-serif';x.fillText(t2,320,130);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const p=G.XT.facePt(b,n,o,.34),m=new THREE.Mesh(new THREE.PlaneGeometry(6.4,1.76),new THREE.MeshBasicMaterial({map:t,color:new THREE.Color(br,br,br)}));m.position.set(p.x,5.1,p.z);m.rotation.y=Math.atan2(n[0],n[1]);const k=new THREE.Mesh(new THREE.BoxGeometry(6.6,1.96,.22),dark);k.position.set(p.x-n[0]*.13,5.1,p.z-n[1]*.13);k.rotation.y=m.rotation.y;m.userData.noBatch=k.userData.noBatch=1;sc.add(k,m);const q1=G.XT.facePt(b,n,o,2.2);return{x:q1.x,z:q1.z,yaw:Math.atan2(n[1],n[0])}}
const HOSP=sign(G.XB(7,1),[0,1],5.5,'HOSPITAL','\u0E42\u0E23\u0E07\u0E1E\u0E22\u0E32\u0E1A\u0E32\u0E25','#b01424','#ffffff','\u271A',1),STAT=sign(G.XB(1,4),[1,0],-6,'POLICE STATION','\u0E2A\u0E16\u0E32\u0E19\u0E35\u0E15\u0E33\u0E23\u0E27\u0E08','#141c48','#ffe08a','\u2605',1.2);

/* ---------- on the screen ---------- */
const S5=[0,1,2,3,4];function starP(x,y,r){q.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,k=i%2?r*.45:r;q.lineTo(x+Math.cos(a)*k,y+Math.sin(a)*k)}q.closePath()}
function hud(o){const{k,mx,my,mw,mh,now}=o;if(end)return;const show=stars>0||call>0;if(show){const r=mw>95?9:7.6,g=r*2.15;S5.forEach(i=>{const x=mx+mw-r-1-(4-i)*g,y=my+mh+r+16;starP(x,y,r);const on=i<stars,bk=on&&(!vis&&hid>1.2&&Math.floor(now*2.6)%2===0);q.fillStyle=on&&!bk?'#ffc81e':'rgba(8,4,20,.6)';q.fill();q.lineWidth=1.2;q.strokeStyle=on?'#fff':'rgba(255,255,255,.35)';q.stroke()})}
if(hp<100||stars>0){const y=my+mh+5;q.fillStyle='rgba(8,4,20,.75)';q.fillRect(mx,y,mw,6);q.fillStyle=hp<30?'#ff4a4a':hp<60?'#ffb02a':'#39e07a';q.fillRect(mx+1,y+1,(mw-2)*hp/100,4)}
if(stars){q.save();q.beginPath();q.rect(mx,my,mw,mh);q.clip();if(!vis&&hid>1.2){q.fillStyle='rgba(90,140,255,.24)';q.beginPath();q.arc(mx+last.x*k,my+last.z*k,24*k,0,7);q.fill()}const f=Math.floor(now*5)%2;for(const e of cops){if(e.shot)continue;q.fillStyle=f?'#ff4040':'#4a8aff';q.beginPath();q.arc(mx+e.x*k,my+e.z*k,2.1,0,7);q.fill()}for(const c of cars){q.fillStyle=f?'#4a8aff':'#ff4040';q.fillRect(mx+c.x*k-2.6,my+c.z*k-2.6,5.2,5.2)}q.restore()}
if(bust>.1){const w=110,x=o.W/2-w/2,y=o.H*.62;q.fillStyle='rgba(8,4,20,.8)';q.fillRect(x-4,y-20,w+8,32);q.fillStyle='#fff';q.font='800 12px -apple-system,sans-serif';q.textAlign='center';q.fillText('Run, or you\u2019re busted!',o.W/2,y-7);q.fillStyle='#4a8aff';q.fillRect(x,y,w*cl(bust/1.7,0,1),6)}}
return{tick,ent,world,hud,heard,hit,killed,punch,cars,cops,HOSP,STAT,get stars(){return stars},get near(){return near},get hp(){return hp},get hidH(){return stars||call?36:hp<100?14:0},get vis(){return vis},get hid(){return hid},get end(){return end},get heat(){return heat},set(s){heat=s?STEP[s-1]:0;if(s)level();else clear()},hurt,way,clear}}
