/* Missions for NEON CITY. index.html loads this once and calls: tick (every simulated step), ent (moves a mission character),
   near / prompt / use (the E button), punch, hud (markers and minimap), menu (M). Everything a mission adds is taken away when it ends.
   A mission is one entry in LIST: its story is a generator that says what to do and waits for it (see city/README.md). */
export function missions(G){
const {THREE,sc,cam,me,q,mob,B}=G,NOW=G.NOW,esc=G.esc;
const cl=(v,a,b)=>Math.max(a,Math.min(b,v)),na=a=>Math.atan2(Math.sin(a),Math.cos(a)),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),any=a=>a[Math.floor(Math.random()*a.length)],rn=(a,b)=>a+Math.random()*(b-a);
const mmss=s=>{s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')},baht=n=>n.toLocaleString('en-US')+'\u0E3F';
const ent0=id=>G.ents.find(e=>e.id===id);
/* ---------- places: blocks are 38 m, streets every 56 m, pavements hug the blocks ---------- */
const clear=(x,z,m)=>!B.some(b=>x>b.x-m&&x<b.x+b.w+m&&z>b.z-m&&z<b.z+b.d+m);
/* the nearest free place; never slips from the pavement into a building or a bar */
const inBlock=(x,z)=>{const a=((x-9)%56+56)%56,b=((z-9)%56+56)%56;return a<38&&b<38&&z<385};
function spot(x,z,m){m=m||.6;if(clear(x,z,m))return{x,z};const own=inBlock(x,z);for(let r=.5;r<9;r+=.5)for(let a=0;a<12;a++){const px=x+Math.cos(a*.5236)*r,pz=z+Math.sin(a*.5236)*r;if(clear(px,pz,m)&&(own||!inBlock(px,pz)))return{x:px,z:pz}}return{x,z}}
/* the pavement along one side of a block, o metres from its middle */
const side=(i,j,s,o)=>{const x=9+56*i,z=9+56*j,c=19+(o||0);return s==='n'?{x:x+c,z:z-.95}:s==='s'?{x:x+c,z:z+38.95}:s==='w'?{x:x-.95,z:z+c}:{x:x+38.95,z:z+c}};
const FACE={n:-Math.PI/2,s:Math.PI/2,w:Math.PI,e:0};
/* can somebody at a see b, or is a building in the way */
function sees(a,b,all){const dx=b.x-a.x,dz=b.z-a.z,e=all?.35:0;for(let i=0,n=all?B.length:G.NB;i<n;i++){const o=B[i];if(all&&o.w<1&&o.d<1)continue;let t0=0,t1=1,hit=true;for(const [p,d,lo,hi] of [[a.x,dx,o.x-e,o.x+o.w+e],[a.z,dz,o.z-e,o.z+o.d+e]]){if(Math.abs(d)<1e-6){if(p<lo||p>hi){hit=false;break}}else{let u=(lo-p)/d,v=(hi-p)/d;if(u>v)[u,v]=[v,u];t0=Math.max(t0,u);t1=Math.min(t1,v);if(t0>t1){hit=false;break}}}if(hit)return false}return true}
/* ---------- characters ---------- */
function person(id,name,type,shirt,p,yaw,o){G.GEN[id]=type;if(shirt!=null)G.UNI[id]=[type,shirt];if(o&&o.fat){G.FAT[id]=o.fat}
const e=G.mk(id,name,0xffd23a,'fixed'),s=spot(p.x,p.z);Object.assign(e,{x:s.x,z:s.z,yaw,hy:yaw,ms:1,vd:75,home:{x:s.x,z:s.z,yaw},lines:['Sawasdee krub!']},o||{});G.ents.push(e);return e}
const still=e=>{e.in.ix=e.in.iz=0;e.vx=e.vz=0;e.spd=0};
const turn=(e,y,dt,k)=>{e.yaw+=na(y-e.yaw)*Math.min(1,dt*(k||5))},faceMe=(e,dt,k)=>turn(e,Math.atan2(me.z-e.z,me.x-e.x),dt,k);
/* the free direction closest to where somebody wants to go; keeps to one side of an obstacle until it is passed */
const TRY=[0,.45,.9,1.35,1.8,2.3];
function steer(e,dx,dz,d,dt){if(e.rnT>0){e.rnT-=dt;return e.rnD}const a0=Math.atan2(dz,dx),f=Math.min(d,1),g=Math.min(d,2.1);let out=null;
for(const t of TRY){for(const s of t?(e.sd<0?[-1,1]:[1,-1]):[1]){const a=a0+t*s,c=Math.cos(a),n=Math.sin(a);if(clear(e.x+c*f,e.z+n*f,.53)&&(d<1.2||clear(e.x+c*g,e.z+n*g,.53))){if(t){e.sd=s;e.sdT=1.2}out=[c,n];break}}if(out)break}
if(e.sdT>0)e.sdT-=dt;else e.sd=0;
/* no progress for a second: a short step somewhere else */
e.pgT=(e.pgT||0)+dt;if(e.pgT>1){if(e.pgX!==undefined&&Math.hypot(e.x-e.pgX,e.z-e.pgZ)<.35&&d>1){const a=rn(0,6.28);e.rnD=[Math.cos(a),Math.sin(a)];e.rnT=.7}e.pgX=e.x;e.pgZ=e.z;e.pgT=0}
return out||[dx,dz]}
/* walk or run towards a point round whatever is in the way; gives the distance left */
function go(e,x,z,sp,dt,sway){const dx=x-e.x,dz=z-e.z,d=Math.hypot(dx,dz)||1;let r=steer(e,dx/d,dz/d,d,dt);if(sway){const c=Math.cos(sway),s=Math.sin(sway);r=[r[0]*c-r[1]*s,r[0]*s+r[1]*c]}
e.in.ix=r[0];e.in.iz=r[1];e.in.sp=1;e.in.j=0;e.max=sp;G.step(e,dt);return d}
function ent(e,dt,now){if(e.talk>0)e.talk-=dt;if(e.ai){e.ai(e,dt,now);return}still(e);if(e.pose!=='ko')turn(e,dist(e,me)<7&&!me.ko?Math.atan2(me.z-e.z,me.x-e.x):e.hy,dt,4)}
/* come after the player: straight on when nothing is in between, otherwise along the way you walked */
const TRAIL=[];
function trail(){const l=TRAIL[TRAIL.length-1],d=l?dist(l,me):9;if(d>40)TRAIL.length=0;if(d>1.3){TRAIL.push({x:me.x,z:me.z});if(TRAIL.length>90)TRAIL.shift()}}
function chase(e,sp,dt,sway){e.ft=(e.ft||0)-dt;if(e.ft<=0||!e.tg){e.ft=.25;e.tg=me;if(!sees(e,me,1))for(let i=TRAIL.length-1;i>=0;i--)if(sees(e,TRAIL[i],1)){e.tg=TRAIL[i];if(dist(e,e.tg)<1&&TRAIL[i+1])e.tg=TRAIL[i+1];break}}go(e,e.tg.x,e.tg.z,sp,dt,sway)}
/* follow the player, one behind the other */
function tagAlong(k){return(e,dt)=>{const d=dist(e,me);if(d>60&&!me.ride&&!G.XT.cur){const p=spot(me.x-Math.cos(me.yaw)*(2+k*.8),me.z-Math.sin(me.yaw)*(2+k*.8));e.x=p.x;e.z=p.z;e.phx=undefined}
if(d>2.2+k*1.1)chase(e,d>9?7.6:d>5?5:2.6,dt);else{still(e);faceMe(e,dt)}}}

/* ---------- things on the ground: beam of light, ring, "!" over people with a job, suitcases ---------- */
const add=o=>{o.traverse(m=>{m.userData.noBatch=1});sc.add(o);return o},off=o=>{sc.remove(o);o.traverse(m=>{if(m.geometry&&!m.userData.keep)m.geometry.dispose()})};
const tx=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t};
const glow=(map,col,op)=>new THREE.MeshBasicMaterial({map,color:col,transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false});
const upT=tx(4,64,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#000');g.addColorStop(.55,'#2a2a2a');g.addColorStop(1,'#fff');x.fillStyle=g;x.fillRect(0,0,w,h)});
const bangT=tx(128,128,(x,w,h)=>{x.textAlign='center';x.textBaseline='middle';x.font='900 112px sans-serif';x.shadowColor='#ffb000';x.shadowBlur=14;x.fillStyle='#ffc81e';x.fillText('!',w/2,h/2+4)});
const BEAMS=[];function beam(i){if(BEAMS[i])return BEAMS[i];const g=new THREE.Group(),c=new THREE.Mesh(new THREE.CylinderGeometry(1,1,7,28,1,true).translate(0,3.5,0),glow(upT,0xffc21a,.5)),r=new THREE.Mesh(new THREE.RingGeometry(.9,1.04,40).rotateX(-Math.PI/2).translate(0,.05,0),glow(null,0xffc21a,.9));g.add(c,r);g.userData={c,r};g.visible=false;add(g);return BEAMS[i]=g}
const bangG=new THREE.PlaneGeometry(.95,.95),bangM=new THREE.MeshBasicMaterial({map:bangT,transparent:true,depthWrite:false,fog:false,side:THREE.DoubleSide});
function suitcase(x,z,col){const g=new THREE.Group(),m=(c,r,k)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:k}),bx=(w,h,d,mt,px,py,pz)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mt);o.position.set(px,py,pz);o.castShadow=true;g.add(o)};
const a=m(col,.42,.05),k=m(0x16161a,.6,.2),s=m(0xb8bcc4,.3,.9);bx(.5,.72,.28,a,0,.46,0);for(const o of[-.16,0,.16])bx(.03,.68,.3,m(col,.6,.05),o,.46,0);bx(.02,.34,.02,s,-.11,.98,0);bx(.02,.34,.02,s,.11,.98,0);bx(.26,.04,.04,k,0,1.15,0);for(const o of[-.19,.19]){bx(.07,.08,.07,k,o,.05,-.09);bx(.07,.08,.07,k,o,.05,.09)}
g.position.set(x,G.walkY(x,z),z);g.rotation.y=rn(0,6.28);return add(g)}

/* ---------- words on the screen ---------- */
const css=document.createElement('style');css.textContent=`
#gms{position:absolute;left:8px;top:64px;max-width:min(46%,300px);display:flex;flex-direction:column;align-items:flex-start;gap:5px;text-align:left}
#gms button{padding:5px 11px;font-size:13px;border-color:rgba(255,194,26,.6)}#gms button b{color:#00e8ff;margin-right:3px}#gms button i{font-style:normal;color:#ffc81e;margin-left:3px}
#gms .bx{background:rgba(8,4,20,.74);border-left:3px solid #ffc81e;border-radius:4px 12px 12px 4px;padding:7px 11px;color:#fff;font-weight:600;font-size:13px;line-height:1.35;pointer-events:auto;cursor:pointer}
#gms .bx em{display:block;font-style:normal;font-weight:800;font-size:11px;letter-spacing:.05em;color:#ffc81e;margin-bottom:1px}
#gms .st{display:flex;flex-wrap:wrap;gap:5px}#gms .st span{background:rgba(8,4,20,.8);color:#fff;border-radius:12px;padding:3px 10px;font-weight:800;font-size:13px;font-variant-numeric:tabular-nums}#gms .st span.hot{background:#c8102e}
#gms .br{width:150px;max-width:100%;background:rgba(8,4,20,.8);border-radius:8px;padding:4px 7px 6px;color:#fff;font-size:11px;font-weight:700}#gms .br u{display:block;height:5px;margin-top:3px;border-radius:4px;background:rgba(255,255,255,.18);overflow:hidden}#gms .br u i{display:block;height:100%;border-radius:4px}
#gmc{position:absolute;left:50%;bottom:104px;transform:translateX(-50%);width:max-content;max-width:min(86%,520px);text-align:center;color:#fff;font-weight:600;font-size:15px;line-height:1.35;text-shadow:0 1px 3px #000,0 0 8px #000;opacity:0;transition:opacity .2s}#gmc.on{opacity:1}#gmc b{color:#ffc81e}
#gmr{position:absolute;left:0;right:0;top:36%;transform:translateY(-50%);text-align:center;color:#fff;opacity:0;transition:opacity .25s;text-shadow:0 2px 6px rgba(0,0,0,.9);background:linear-gradient(90deg,transparent,rgba(5,2,15,.72) 22%,rgba(5,2,15,.72) 78%,transparent);padding:14px 0}#gmr.on{opacity:1}#gmr.cd{background:none}
#gmr b{display:block;font:italic 900 clamp(28px,7.6vw,56px)/1.05 -apple-system,"Segoe UI",sans-serif;color:#ffc81e}#gmr.bad b{color:#ff4a4a}#gmr.cd b{font-size:clamp(70px,18vw,130px)}#gmr span{display:block;margin-top:6px;font-weight:700;font-size:clamp(14px,3.6vw,18px)}
#gmf{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none;transition:opacity .5s}
#gtx p{margin:0 2px 5px;max-width:330px;color:#fff;font-weight:500;font-size:14px;line-height:1.45}#gtx small{display:block;opacity:.68;font-weight:500;font-size:12px}#gtx .ok span{color:#7dff9a}#gtx .now{border-color:#ffc81e}
#gtx .mg{display:grid;gap:7px}#gtx:has(.mg){transform:translate(-50%,-50%)}@media (min-width:640px){#gtx .mg{grid-template-columns:1fr 1fr;min-width:520px}}`;document.head.appendChild(css);
const gui=document.getElementById('gui'),el=id=>{const d=document.createElement('div');d.id=id;gui.insertBefore(d,gui.firstChild);return d},pnl=el('gms'),capE=el('gmc'),big=el('gmr'),fl=el('gmf');capE.setAttribute('aria-live','polite');
let capT=0,bigT=0,sig='',topS=0;
function cap(who,t,s){capE.innerHTML=(who?'<b>'+esc(who)+':</b> ':'')+esc(t);capE.classList.add('on');capT=NOW()+(s||Math.max(2.6,t.length*.062))}
function banner(a,b,c,s){big.className='on '+(c||'');big.innerHTML='<b>'+esc(a)+'</b>'+(b?'<span>'+esc(b)+'</span>':'');bigT=NOW()+(s||3.6)}
function flash(){fl.style.transition='none';fl.style.opacity=.95;fl.offsetWidth;fl.style.transition='';fl.style.opacity=0}
function tune(a,ty,v){try{const ac=G.getAC();if(!ac)return;for(const[f,s,d]of a){const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+s;o.type=ty||'triangle';o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v||.09,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+d+.05)}}catch(_){}}
const SND={start:()=>tune([[392,0,.18],[523,.13,.3]]),step:()=>tune([[784,0,.12],[1047,.09,.22]],'triangle',.07),pass:()=>tune([[523,0,.2],[659,.14,.2],[784,.28,.2],[1047,.42,.75],[784,.42,.75],[659,.42,.75]],'triangle',.08),fail:()=>tune([[392,0,.3],[370,.26,.3],[349,.52,.7]],'sawtooth',.035),beep:()=>tune([[660,0,.14]],'square',.04),go:()=>tune([[1320,0,.45]],'square',.045),ping:()=>tune([[1568,0,.09]],'sine',.06),snap:()=>tune([[2400,0,.03],[1500,.06,.04]],'square',.05),
boom(){try{const ac=G.getAC();if(!ac)return;const t=ac.currentTime+.25,n=ac.createBufferSource(),b=ac.createBuffer(1,Math.floor(ac.sampleRate*.9),ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,4);n.buffer=b;const f=ac.createBiquadFilter(),g=ac.createGain();f.type='lowpass';f.frequency.value=420;g.gain.value=.3;n.connect(f);f.connect(g);g.connect(ac.destination);n.start(t)}catch(_){}}};

/* ---------- saved progress ---------- */
let DONE={};try{const o=JSON.parse(localStorage.getItem('nc.missions')||'null');if(o&&typeof o==='object')DONE=o}catch(_){}
const save=()=>{try{localStorage.setItem('nc.missions',JSON.stringify(DONE))}catch(_){}};

/* ---------- the people who hand out jobs ---------- */
const noi=ent0('noi'),P={noi};
const add1=(k,name,type,shirt,p,yaw,lines,o)=>{P[k]=person('ms_'+k,name,type,shirt,p,yaw,Object.assign({lines},o||{}))};
add1('lek','Lek','m6',0x1fb45a,{x:343.7,z:323},Math.PI,['Five stars please krub!','Sixteen orders tonight. Sixteen!','My phone says two minutes. My phone is lying.']);
add1('praew','Praew','f2',null,side(3,3,'w',4),FACE.w,['I keep my phone in my shoe now.','Thank you again! You run so fast.']);
add1('anan','Khun Anan','m3',null,side(1,1,'e',9),FACE.e,['Next time, hand luggage only.','All seven kilos of dried mango, still inside!']);
add1('dave','Dave','m1',0xc8102e,side(3,1,'w',14),FACE.w,['Alright mate? Love this place!','Which way\u2019s me hotel again?'],{fat:1.34});
add1('nok','Nok','f1',0xff3ab8,side(2,2,'s',9),FACE.s,['Two for one, all night ka!','Take a flyer? Please? My feet hurt ka.']);
add1('som','Khun Som','f3',0x2c2c34,side(7,2,'s',12),FACE.s,['Act natural.','You never saw me. Unless you need a detective, then you saw me.']);
add1('boy','Boy','m5',0xffd21a,{x:432,z:231.4},-Math.PI/2,['Four laps before breakfast. Easy!','Warm up first, my friend.']);
add1('daeng','Kru Daeng','m5',0xb01020,{x:427,z:240},Math.PI,['Hands up. Always hands up.','Good fighter eats, sleeps, trains. And eats.']);
const PALM=(()=>{const h=G.XT.HOT.find(h=>h.n==='PALM INN');return h?G.XT.facePt(h.b,h.f,h.lux?0:6,1.7):side(6,2,'w',6)})(),PIT=(()=>{const h=G.XT.ROCK.find(h=>h.n==='THE ROCK PIT');return h?G.XT.facePt(h.b,h.f,6,1.7):side(4,3,'w',6)})();

/* ---------- a running mission ---------- */
let C=null,track=null,over=null;class Fail extends Error{}
const mark=(o,opt)=>{const m=Object.assign({o,beam:!o.id,col:'#ffc81e'},opt||{});C.marks.push(m);return m},unmark=m=>{const i=C?C.marks.indexOf(m):-1;if(i>=0)C.marks.splice(i,1)};
const offer=(o,label,r)=>{const s={o,label,r:r||(o.id?3:2.2),done:false};C.spots.push(s);return s},unoffer=s=>{const i=C?C.spots.indexOf(s):-1;if(i>=0)C.spots.splice(i,1)};
const M={
obj(t){C.obj=t},/* people with a name speak at the bottom of the screen, passers-by in a bubble */
say(e,t,s){if(e.name)cap(e.name,t,s);else G.say(e,t,s||2.6)},
fail(t){throw new Fail(t)},
timer(s,msg){C.left=s;C.late=msg},add(s){C.left+=s},noTimer(){C.left=null},
*wait(s){let t=0;while(t<s)t+=yield},
*until(f){let dt=0;while(!f(dt))dt=yield},
/* walk up to somebody or something and press E */
*talk(o,label,opt){opt=opt||{};const m=mark(o,opt),s=offer(o,label,opt.r);while(!s.done){if(opt.each)opt.each(yield);else yield}unmark(m);unoffer(s);SND.step()},
*reach(p,r,opt){const m=mark(p,opt);while(dist(me,p)>r||me.ride)yield;unmark(m);SND.step()},
cast(id,name,type,shirt,p,yaw,o){const e=person('mx_'+id+(M.n=(M.n||0)+1),name,type,shirt,p,yaw,o);C.ents.push(e);return e},
prop(o){C.props.push(o);return o},drop(o){const i=C.props.indexOf(o);if(i>=0){C.props.splice(i,1);off(o)}}};
function down(e,ax,az){e.pose='ko';e.ai=e2=>still(e2);still(e);G.ragStart(e,ax,az,3.6)}
function begin(id){const d=LIST.find(m=>m.id===id);if(C||!d)return;if(me.ride){G.toast('Get off first, then take the job.');return}track=null;over=null;const gn=G.GUN();if(gn)for(const k in P)if(P[k].shot)gn.back(P[k]);sweep(true);if(me.seat)G.standUp();C={d,t:0,left:null,late:'',obj:'',marks:[],spots:[],ents:[],props:[],bar:null,stat:null,hearts:0,punch:null,punchy:false,tick:null};C.g=d.run(M,P[d.by]);SND.start();banner(d.n,'Reward '+baht(pay(d)),'',2.2)}
const pay=d=>DONE[d.id]?Math.round(d.pay/20)*10:d.pay;
/* whoever took part stays about until you have walked on, so nobody vanishes in front of you */
const LEFT=[];
function gone(l){if(l.e){try{G.ragStop(l.e,false)}catch(_){}const i=G.ents.indexOf(l.e);if(i>=0)G.ents.splice(i,1);const c=G.PHY.ch&&G.PHY.ch.get(l.e);if(c){try{G.PHY.w.removeCollider(c.col,false)}catch(_){}G.PHY.ch.delete(l.e)}}else off(l.o)}
function snap(e){if(e.shot)return;Object.assign(e,{ai:null,pose:null,away:false,x:e.home.x,z:e.home.z,yaw:e.home.yaw,hy:e.home.yaw,phx:undefined,k:0});still(e)}
function sweep(all){const now=NOW();for(let i=LEFT.length-1;i>=0;i--){const l=LEFT[i];if(all||now>l.t||dist(l.e||l.o.position,me)>42)gone(LEFT.splice(i,1)[0])}for(const k in P){const e=P[k];if(e.away&&(all||dist(e,me)>42))snap(e)}}
function clean(){const t=NOW()+30;for(const e of C.ents){e.ai=e.pose==='ko'?still:null;e.hy=e.yaw;LEFT.push({e,t})}C.props.forEach(o=>o.isPoints?off(o):LEFT.push({o,t}));for(const k in P){const e=P[k];if(!e.home)continue;e.ai=null;if(e.shot)continue;e.pose=null;e.hy=e.yaw;e.away=dist(e,e.home)>1.5;if(!e.away)e.hy=e.home.yaw}if(me.ko){me.ko=0;me.pose=null}C=null}
function pass(){const d=C.d,t=C.t,p=pay(d),b=DONE[d.id],first=!b;clean();if(first||t<b)DONE[d.id]=Math.round(t*10)/10;save();G.WAL.b+=p;G.saveW();SND.pass();const n=LIST.filter(m=>DONE[m.id]).length;
banner(first&&n===LIST.length?'LEGEND OF PATTAYA':'MISSION PASSED','+'+baht(p)+'  \u2022  '+mmss(t)+(first?'':t<b?'  \u2022  new best time!':'  \u2022  best '+mmss(b)),'',5);
if(first&&n===LIST.length-1)G.toast('\uD83C\uDF86 One last job is open: talk to Auntie Noi.')}
function lose(msg){const id=C.d.id;clean();SND.fail();banner('MISSION FAILED',msg,'bad',3);over={id,at:NOW()+2.6}}
function again(id){const d=LIST.find(m=>m.id===id),e=P[d.by];if(me.ride)return;G.fade(.25,()=>{if(me.seat)G.standUp();const h=e.home||{x:e.x,z:e.z,yaw:e.hy},p=spot(h.x+Math.cos(h.yaw)*1.7,h.z+Math.sin(h.yaw)*1.7);G.XT.go(null,p.x,p.z,h.yaw+Math.PI,G.walkY(p.x,p.z));begin(id)},'')}
function menuAgain(id){const d=LIST.find(m=>m.id===id),kb=!G.touchUI();G.openMenu('<div class="tt">'+d.ic+' '+esc(d.n)+'</div>'+row(kb,1,'y','Try again')+row(kb,2,'n','Leave it for now','','cx'),['y','n'],k=>{G.closeMenu();if(k==='y')again(id)})}

/* ---------- the jobs ---------- */
const LIST=[
{id:'sticky',ic:'\uD83E\uDD6D',n:'Sticky Situation',by:'noi',pay:300,brief:'No coconut milk, no mango sticky rice, no money! Ploy at the 24/7 MART keeps some cold for me. Bring it back before it gets warm, na?',
*run(M,noi){const k=ent0('k1');M.obj('Go to the 24/7 MART and ask Ploy for the coconut milk.');yield*M.talk(k,'Ask Ploy for coconut milk',{r:3.6});M.say(k,'Last two boxes ka! It is so hot outside, run!');M.timer(32,'The coconut milk went warm.');
M.obj('Run back to Auntie Noi while it is still cold.');yield*M.talk(noi,'Give her the coconut milk');M.noTimer();M.say(noi,'Still ice cold! You saved my night ka.');yield*M.wait(1.6)}},

{id:'food',ic:'\uD83D\uDEF5',n:'Hot Delivery',by:'lek',pay:600,brief:'My scooter is dead and four people are hungry. Pick up the bag at the first food stall inside Soi Buakhao, then bring it to them while it is hot. Every drop buys you more time.',
*run(M,lek){const a=G.BK.IA.find(a=>a.ia==='bkf'),v=G.BK.V[a.v];M.obj('Pick up the order at '+v.n+' in Soi Buakhao.');yield*M.talk({x:a.x,z:a.z+Math.sign(G.TXD.bk.z-a.z)*3.4},'Pick up the order',{r:3});if(v.vend&&!v.vend.shot){v.vend.name=v.vend.name||'Cook';M.say(v.vend,'Four boxes, one extra spicy. Go go go!')}M.timer(36,'The food went cold.');
const D=[[side(5,4,'s',-2),'s','Mek',['Finally! I was about to eat the menu.']],[side(4,3,'e',4),'e','Fon',['Still steaming! Five stars.']],[side(5,2,'w',-6),'w','Tan',['Extra spicy? You are brave to carry this.']],[side(6,2,'w',-9),'w','Joy',['You ran the whole way? Here, keep the change!']]];
const C4=D.map((d,i)=>M.cast('c',d[2],['m5','f1','m1','f4'][i],null,d[0],FACE[d[1]],{lines:d[3]}));
for(let i=0;i<4;i++){C.stat='\uD83E\uDD61 '+(4-i)+' to deliver';M.obj('Deliver to '+C4[i].name+'.');yield*M.talk(C4[i],'Hand over the food');M.say(C4[i],D[i][3][0]);if(i<3){M.add(14);G.toast('\u23F1\uFE0F +14 seconds')}}M.noTimer();yield*M.wait(1.4)}},

{id:'thief',ic:'\uD83D\uDCF1',n:'Stop, Thief!',by:'praew',pay:700,brief:'That man in the black shirt just took my phone! He is fast, but he smokes, so he has to stop for breath. Please catch him!',
*run(M,praew){const st={i:3,j:4,sx:1,sz:-1},t=M.cast('t','Phone thief','m6',0x121216,{x:praew.x,z:praew.z+14},Math.PI/2,{mute:1});let px=0,pz=1,puff=9,rest=0,hit=false;const aim=()=>({x:56*st.i+8.1*st.sx,z:56*st.j+8.1*st.sz});
t.ai=(e,dt)=>{const a=aim(),d=dist(e,me);puff-=dt;if(puff<=0&&!rest){rest=2.6;puff=rn(7,10);G.say(e,'*huff* *puff*',2.2)}if(rest>0)rest=Math.max(0,rest-dt);const s=(rest?4.2:d<5?6.6:d>34?5.3:6.2)-cl((C?C.t-45:0)*.015,0,1.2);e.stk2=(e.stk2||0)+(e.spd<1?dt:-dt*2);if(e.stk2<0)e.stk2=0;
if(go(e,a.x,a.z,s,dt)<1.3||e.stk2>2.5){e.stk2=0;let b=-9,c=null;for(const[ux,uz]of[[1,0],[-1,0],[0,1],[0,-1]]){const i=st.i+ux,j=st.j+uz;if(i<1||i>8||j<1||j>6||(ux===-px&&uz===-pz&&d>9))continue;const f=((e.x-me.x)*ux+(e.z-me.z)*uz)/(d||1)+Math.random()*.7;if(f>b){b=f;c=[ux,uz]}}if(c){px=c[0];pz=c[1];st.i+=px;st.j+=pz}}};
M.say(praew,'That way! The black shirt!');M.obj('Catch the thief. Run into him or punch him.');M.timer(160,'The thief got away.');const m=mark(t,{col:'#ff4a4a',beam:false});C.punchy=true;C.punch=()=>{if(dist(me,t)<2.3){hit=true;return true}return false};let th=0,dead=false;C.onShot=(e,head)=>{if(e!==t)return false;th+=head?2:1;if(th>1)hit=dead=true;else G.say(t,'Ow!',1.5);return true};
let far=0;yield*M.until(dt=>{const d=dist(me,t);far=d>85?far+dt:0;if(far>4)M.fail('The thief got away.');return hit||(d<1.25&&!me.ride)});C.punch=C.onShot=null;C.punchy=false;unmark(m);M.noTimer();const a=Math.atan2(t.z-me.z,t.x-me.x);G.sfx('punch');down(t,Math.cos(a),Math.sin(a));t.name='';if(!dead)M.say({name:'Phone thief',id:t.id},'Okay, okay! Take it! *cough*');yield*M.wait(1.4);if(dist(me,t)>3){M.obj('Pick up the phone.');yield*M.reach({x:t.x,z:t.z},2.4)}G.toast('\uD83D\uDCF1 You got Praew\u2019s phone back');
M.obj('Bring the phone back to Praew.');yield*M.talk(praew,'Give back the phone');M.say(praew,'My phone! Forty missed calls, all from my mother.');yield*M.wait(1.6)}},

{id:'bags',ic:'\uD83E\uDDF3',n:'Lost Luggage',by:'anan',pay:600,brief:'The tuk-tuk took one corner too fast and five suitcases fell off! They are somewhere in the streets around here. My phone can beep when a bag tag is close.',
*run(M,anan){const W=[side(0,1,'e',4),side(1,0,'s',2),side(2,1,'w',2),side(2,0,'s',-4),side(1,2,'n',3),side(1,2,'e',2),side(0,2,'e',-3),side(2,1,'s',4),side(0,0,'e',8),side(1,1,'w',-6),side(2,2,'n',4)],col=[0xc8202a,0x1a6ad0,0xf0b018,0x18a080,0x8a3ac0];
for(let i=W.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[W[i],W[j]]=[W[j],W[i]]}const bags=W.slice(0,5).map((p,i)=>{const s=spot(p.x,p.z,.5),a=rn(0,6.28);return{x:s.x,z:s.z,g:M.prop(suitcase(s.x,s.z,col[i])),m:mark({x:s.x+Math.cos(a)*9,z:s.z+Math.sin(a)*9},{area:17,beam:false,arrow:false})}});
M.obj('Find the five suitcases. Each one is somewhere inside a circle on your map.');M.timer(180,'The airport bus left without the bags.');let n=0,p=0;
yield*M.until(dt=>{let b=null,bd=1e9;for(const o of bags){const d=dist(me,o);if(d<bd){bd=d;b=o}}const h=cl(1-(bd-2)/38,0,1);C.bar={t:'\uD83D\uDCE1 Bag signal',v:h,c:h>.75?'#39ff88':h>.4?'#ffc81e':'#ff7a3a'};if(h>0){p-=dt;if(p<=0){p=.18+(1-h)*1.3;SND.ping()}}
if(bd<1.7&&!me.ride){n++;bags.splice(bags.indexOf(b),1);unmark(b.m);M.drop(b.g);SND.step();G.toast('\uD83E\uDDF3 Suitcase '+n+' of 5')}C.stat='\uD83E\uDDF3 '+n+' / 5';return n===5});C.bar=null;M.noTimer();
M.obj('Bring the suitcases to Khun Anan.');yield*M.talk(anan,'Hand over the suitcases');M.say(anan,'All five! My wife will never know. Thank you krub!');yield*M.wait(1.6)}},

{id:'dave',ic:'\uD83C\uDF7B',n:'Get Dave Home',by:'dave',pay:500,brief:'Mate. MATE. I\u2019m at the Palm Inn, right, but somebody moved it. Walk us home? I might stop to look at stuff. If I do, just come and get me.',
*run(M,dave){let next=rn(9,13),look=null,far=0;const see=['Ooh, is that a cat?','Hang on, that sign\u2019s well shiny.','Can you smell noodles?','Hold on, me shoe\u2019s talking.','I know that bloke! No, I don\u2019t.','Is that\u2026 the moon?'];
dave.ai=(e,dt,now)=>{const d=dist(e,me),sw=Math.sin(now*1.7)*.45+Math.sin(now*3.7)*.18;if(look){if(!look.there){look.t+=dt;if(go(e,look.x,look.z,2.7,dt,sw*.5)<1||look.t>6)look.there=true}else{still(e);turn(e,look.a,dt,3);if(d<2.8){look=null;next=rn(10,15);M.say(e,any(['Right, yeah. Hotel. Sorry mate.','Lead on, captain!','Best walk ever, this.']),2.4)}}return}
next-=dt;if(next<=0&&d<14&&dist(e,PALM)>16){for(let k=0;k<14;k++){const a=rn(0,6.28),r=rn(6,9),x=e.x+Math.cos(a)*r,z=e.z+Math.sin(a)*r;if(clear(x,z,1)&&sees(e,{x,z})){look={x,z,a:rn(0,6.28),t:0,there:false};M.say(e,any(see),2.8);break}}if(!look)next=2;return}
if(d>2.4&&d<46)chase(e,d>8?4.7:3.7,dt,sw*.7);else{still(e);faceMe(e,dt)}};
M.say(dave,'Lead the way, captain!',2.6);M.timer(200,'Dave fell asleep on a bench.');const m=mark(PALM,{});let md=null;
yield*M.until(dt=>{if(look&&!md)md=mark(dave,{col:'#ff8ad4',beam:false});if(!look&&md){unmark(md);md=null}C.obj=look?'Dave wandered off. Go and get him.':'Walk Dave to the PALM INN. Don\u2019t run too far ahead.';const d=dist(me,dave);far=d>42?far+dt:0;if(far>.1&&far-dt<=.1)M.say(dave,'Oi! Wait for me!',2);if(far>7)M.fail('You lost Dave.');return dist(me,PALM)<6&&d<8&&!look});
unmark(m);M.noTimer();M.say(dave,'That\u2019s the one! They moved it back! Cheers mate!');dave.emo='heart';dave.emoT=NOW()+3;yield*M.wait(2)}},

{id:'flyers',ic:'\uD83D\uDCC4',n:'Flyer Night',by:'nok',pay:450,brief:'My boss says I can go home when these flyers are gone. People like it more when you smile ka. Some will say no, that is normal!',
*run(M,nok){const T=mob?8:10,need=mob?5:6,W=[side(2,2,'s',-10),side(2,2,'e',6),side(3,2,'s',-8),side(3,2,'s',9),side(2,3,'n',-9),side(2,3,'n',8),side(3,3,'n',-8),side(3,3,'n',9),side(2,3,'e',0),side(3,3,'w',-8),side(1,2,'s',8),side(1,3,'n',9),side(2,2,'w',8)];
for(let i=W.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[W[i],W[j]]=[W[j],W[i]]}const F=[];
for(let i=0;i<T;i++){const p=W[i],al=Math.abs((p.x-9)%56-19)<19.2&&(Math.abs((p.z-9)%56-38.95)<.1||Math.abs((p.z-9)%56-55.05)<.1),e=M.cast('f','',['m1','f1','m2','f2','m4','f3','m5','f4','m6','m3'][i],null,p,0,{amb:true});e.sl=['Nice night for a walk.'];
const h={x:e.x,z:e.z,al},no=i<3-(mob?1:0);let to=null,w=rn(0,2);e.ai=(e,dt)=>{if(w>0){w-=dt;still(e);if(dist(e,me)<4)faceMe(e,dt);return}if(!to){const o=rn(-6,6);to=spot(h.x+(al?o:0),h.z+(al?0:o),.45)}if(dist(e,me)<2.6){still(e);faceMe(e,dt);return}if(go(e,to.x,to.z,1.25,dt)<.6||e.rnT>0){to=null;w=rn(1,5)}};
F.push({e,no,s:offer(e,'Give a flyer',2.6),m:mark(e,{small:1,col:'#ff5ac0',beam:false})})}
M.obj('Give the flyers to people with a pink dot over their head.');M.timer(90,'Nok\u2019s boss came out to check.');let n=0;yield*M.until(()=>{for(const f of F.slice())if(f.s.done){F.splice(F.indexOf(f),1);unoffer(f.s);unmark(f.m);if(f.no){G.sfx('nope');M.say(f.e,any(['No thank you.','I already have three of these.','Mai ao krub, thank you.']),2)}else{n++;SND.step();M.say(f.e,any(['Two for one? Say no more!','Ooh, thank you!','See you there!','Khob khun!']),2)}}C.stat='\uD83D\uDCC4 '+n+' / '+need;return n>=need});
M.noTimer();F.forEach(f=>{unoffer(f.s);unmark(f.m)});M.obj('Tell Nok the flyers are gone.');yield*M.talk(nok,'\u201CAll gone!\u201D');M.say(nok,'Already?! Next drink is on my boss ka!');yield*M.wait(1.6)}},

{id:'tail',ic:'\uD83D\uDD75\uFE0F',n:'Mr. Wit\u2019s Secret',by:'som',pay:900,brief:'My client\u2019s husband says he is at the gym every night. He has never lifted anything. He wears a purple shirt. Follow him, stay back, and stand still when he turns round. I need one photo of where he goes.',
*run(M,som){const N=(i,j,sx,sz)=>({x:56*i+8.1*sx,z:56*j+8.1*sz}),R=[N(7,3,-1,-1),N(6,3,1,-1),N(5,3,1,-1),N(5,3,-1,-1),N(5,3,-1,1),N(4,3,1,1),PIT],w=M.cast('w','Mr. Wit','m5',0x7a3ac8,{x:som.x-15,z:som.z},Math.PI,{mute:1});
let k=0,s=0,cd=rn(6,8),lookT=0,warn=0,stuck=0,arrived=false;w.ai=(e,dt)=>{if(arrived){still(e);turn(e,Math.PI,dt);return}if(warn>0){warn-=dt;still(e);if(warn<=0)lookT=2.1;return}if(lookT>0){lookT-=dt;still(e);turn(e,e.by,dt,9);if(lookT<=0)cd=rn(6,9);return}
cd-=dt;if(cd<=0&&k<R.length-1){warn=.75;e.by=na(e.yaw+Math.PI);G.say(e,'\u2026?',1.6);SND.beep();return}const d=go(e,R[k].x,R[k].z,2.7,dt);stuck=e.spd<.5?stuck+dt:0;if(d<1||stuck>4){stuck=0;if(d<1||k<R.length-1)k++;if(k>=R.length)arrived=true}};
M.obj('Follow Mr. Wit. Not too close, and stand still when he looks back.');const m=mark(w,{col:'#6ad0ff',beam:false});let far=0;
yield*M.until(dt=>{const d=dist(me,w),lk=lookT>0&&Math.abs(na(Math.atan2(me.z-w.z,me.x-w.x)-w.yaw))<1&&d<30&&sees(w,me);s+=dt*(d<6?.7:lk?(me.spd>.7?.75:d<11?.3:-.05):-.09);s=cl(s,0,1);C.bar={t:lookT>0||warn>0?'\uD83D\uDC40 Stand still!':d<8.5?'\u26A0\uFE0F Too close':'\uD83D\uDC41\uFE0F Suspicion',v:s,c:s>.6?'#ff4a4a':s>.3?'#ffc81e':'#39ff88'};if(s>=1)M.fail('Mr. Wit noticed you.');far=d>52?far+dt:0;if(far>.1&&far-dt<=.1)G.toast('You are losing him!');if(far>7)M.fail('You lost Mr. Wit.');return arrived});C.bar=null;
M.say(w,'Good evening, boys. From the top!');w.ai=(e,dt)=>{still(e);turn(e,Math.PI,dt);e.pose='dance1'};G.sfx('chime');M.obj('He sings in a rock band! Take the photo.');unmark(m);yield*M.talk(w,'\uD83D\uDCF8 Take the photo',{r:15,col:'#6ad0ff',beam:false});flash();SND.snap();yield*M.wait(.7);cap('Khun Som','A rock band?! His wife will love this. She thought it was golf.');yield*M.wait(3)}},

{id:'race',ic:'\uD83C\uDFC3',n:'City Loop',by:'boy',pay:1000,brief:'One loop round the city, on foot, me and my two friends. First one back at the beach wins the pot. Shoes only, no taxi! A Gold Bull from the 24/7 MART helps, but you did not hear that from me.',
*run(M,boy){const Q=[[392,224],[392,168],[336,168],[280,168],[280,224],[280,280],[336,280],[392,280],[448,280],[448,224],[420,224]].map(p=>({x:p[0],z:p[1]})),S={x:420,z:224},at=(o,i)=>{let s=0;for(let k=o.k;k<Q.length;k++)s+=k===o.k?dist(i||o,Q[k]):dist(Q[k-1],Q[k]);return s};
const R=[['m5',0xffd21a,'Boy',-3.2],['f4',0x12a89e,'Mint',3],['m1',0xe84a1a,'Ton',5]].map((r,i)=>i?M.cast('r',r[2],r[0],r[1],{x:S.x+1.2,z:S.z+r[3]},Math.PI,{mute:1}):boy);boy.away=true;
R.forEach((e,i)=>{e.k=0;e.lo=[-3.2,3,5][i];e.sp0=[5.75,5.55,5.35][i];e.fin=0;const h={x:S.x+1.2,z:S.z+e.lo};e.ai=(e,dt)=>{if(dist(e,h)>.6)go(e,h.x,h.z,3.4,dt);else{still(e);turn(e,Math.PI,dt)}}});M.obj('Get to the start line.');yield*M.reach(S,2.4);
M.obj('Wait for GO!');for(let c=3;c>0;c--){banner(String(c),'','cd',.9);SND.beep();let t=0;while(t<1){t+=yield;if(dist(me,S)>4){G.toast('False start! Back to the line.');G.sfx('whistle');yield*M.reach(S,2.4);c=4;break}}}
banner('GO!','','cd',.8);SND.go();const my={k:0};R.forEach((e,i)=>{e.ai=(e,dt)=>{if(e.k>=Q.length){still(e);faceMe(e,dt);return}const p=Q[e.k],n=Q[Math.max(0,e.k-1)],hx=Math.sign(Math.round(p.x-(e.k?n.x:S.x))),hz=Math.sign(Math.round(p.z-(e.k?n.z:S.z))),gap=at(e)-at(my,me),d=go(e,p.x-hz*e.lo*.6,p.z+hx*e.lo*.6,e.sp0+cl(gap/45,-.9,.7),dt);e.stk3=e.spd<1?(e.stk3||0)+dt:0;if(d<4.5||dist(e,p)<5||e.stk3>3){e.stk3=0;e.k++;if(e.k===Q.length)e.fin=C.t}}});
let ma=null,mb=null;const next=()=>{if(ma)unmark(ma);if(mb)unmark(mb);ma=mark(Q[my.k],{wide:3.2});mb=my.k+1<Q.length?mark(Q[my.k+1],{wide:3.2,arrow:false,dim:1}):null};next();
yield*M.until(()=>{if(me.ride)M.fail('No taxi in a foot race!');if(dist(me,Q[my.k])<6.5){my.k++;SND.step();if(my.k<Q.length)next()}if(R.some(e=>e.fin)&&my.k<Q.length)M.fail(R.find(e=>e.fin).name+' won the race.');const pos=my.k>=Q.length?1:1+R.filter(e=>at(e)<at(my,me)).length;C.stat=['\uD83E\uDD47 1st','\uD83E\uDD48 2nd','\uD83E\uDD49 3rd','4th'][pos-1]+' of 4';M.obj('Run through the lights: '+Math.min(my.k+1,Q.length)+' / '+Q.length);return my.k>=Q.length});
unmark(ma);R.forEach(e=>{e.ai=(e,dt)=>{still(e);faceMe(e,dt)}});M.say(boy,'What do you eat for breakfast?! You win, my friend.');yield*M.wait(1.6)}},

{id:'fight',ic:'\uD83E\uDD4A',n:'Three Rounds',by:'daeng',pay:1200,brief:'You look strong. Maybe. Three of my students, one after another, here on the sand. When you see the red mark over his head, step back, then hit. Punch with the fist button (or Q).',
*run(M,daeng){const O={x:415,z:242},g=new THREE.Group(),y=G.walkY(O.x,O.z),pm=new THREE.MeshStandardMaterial({color:0xb01020,roughness:.5}),rm=[0xe8e8ec,0xc8202a,0x2a4ad0].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:.7})),R0=5.2;
for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4,b=a+Math.PI/2,p=new THREE.Mesh(new THREE.CylinderGeometry(.09,.11,1.5,12),pm);p.position.set(Math.cos(a)*R0,.75,Math.sin(a)*R0);p.castShadow=true;g.add(p);if(i!==3)rm.forEach((m,k)=>{const L=R0*Math.SQRT2,r=new THREE.Mesh(new THREE.CylinderGeometry(.022,.022,L,6).rotateZ(Math.PI/2),m);r.position.set((Math.cos(a)+Math.cos(b))*R0/2,.5+k*.38,(Math.sin(a)+Math.sin(b))*R0/2);r.rotation.y=-Math.atan2(Math.sin(b)-Math.sin(a),Math.cos(b)-Math.cos(a));g.add(r)})}
g.position.set(O.x,y,O.z);M.prop(add(g));M.obj('Step into the ring.');yield*M.reach(O,2.6);let hp=6,out=0;C.hearts=hp;C.punchy=true;
const F=[['Noom','m5',0xf2f2f2,5,1.9,.62,1],['Big Chai','m1',0x2a2a30,8,1.6,.55,1.22],['The Golden Fist','m6',0xf0b018,12,1.2,.42,1]];
for(let r=0;r<3;r++){const[n,ty,sh,H,every,tell,fat]=F[r],f=M.cast('b',n,ty,sh,{x:O.x+3.2,z:O.z},Math.PI,{fat,mute:1});let h=H,stun=0,atk=1.4,wind=0,swing=0,comb=0,combT=0,guard=0,dead=false,pT=0;
f.ai=(e,dt)=>{const d=dist(e,me);if(pT>0){pT-=dt;if(pT<=0&&e.pose==='punch')e.pose=null}combT-=dt;if(combT<=0)comb=0;if(guard>0)guard-=dt;faceMe(e,dt,11);if(stun>0){stun-=dt;still(e);return}
if(wind>0){wind-=dt;still(e);if(wind<=0){e.pose='punch';pT=.5;swing=.2}return}if(swing>0){swing-=dt;still(e);if(swing<=0&&!me.ko&&dist(e,me)<1.75){hp--;C.hearts=hp;G.sfx('punch');const a=Math.atan2(me.z-e.z,me.x-e.x);if(G.PHY.ok)me.kb={x:Math.cos(a)*3,z:Math.sin(a)*3};G.hurt();G.say(me,any(['Oof!','Ouch!','Hey!']),.8)}return}
atk-=dt;if(d>1.25){const l=Math.hypot(me.x-O.x,me.z-O.z);if(l<R0+1.2)go(e,me.x,me.z,r===2?4.6:3.5,dt);else still(e);faceMe(e,dt,11)}else still(e);if(atk<=0&&d<2){atk=every+Math.random()*.6;wind=tell;warnT=NOW()+tell;warnE=e;SND.beep()}};
C.punch=()=>{if(dead||dist(me,f)>2)return false;const a=Math.atan2(f.z-me.z,f.x-me.x);me.yaw=a;if(guard>0){G.sfx('nope');G.say(f,'Blocked!',.7);return true}h--;comb++;combT=1.6;G.sfx('punch');/* once he is winding up a punch does not stop him, only stepping back helps */if(!(wind>0||swing>0)){stun=.42;if(G.PHY.ok)f.kb={x:Math.cos(a)*3.4,z:Math.sin(a)*3.4};else{f.x+=Math.cos(a)*.35;f.z+=Math.sin(a)*.35}}if(comb>=(r===2?2:3)){comb=0;guard=1;stun=0;atk=Math.min(atk,.15)}
if(h<=0){dead=true;down(f,Math.cos(a),Math.sin(a))}else G.say(f,any(['Oof!','Ow!','Not bad!']),.9);return true};
const m=mark(f,{col:'#ff4a4a',beam:false});banner('ROUND '+(r+1),n,'',1.5);SND.go();M.obj('Beat '+n+'. Step back when a red ! shows.');
yield*M.until(dt=>{C.bar={t:n,v:Math.max(0,h/H),c:'#ff4a4a'};if(hp<=0){me.pose='ko';me.ko=1;out+=dt;if(out>2.2)M.fail(n+' knocked you out.');return false}out=dist(me,O)>11?out+dt:0;if(out>.1&&out-dt<=.1)G.toast('Get back to the ring!');if(out>6)M.fail('You left the ring.');return dead});
C.bar=null;C.punch=null;unmark(m);G.toast(r<2?'Round '+(r+1)+' is yours! +1 \u2764\uFE0F':'\uD83C\uDFC6 Three rounds, three wins!');hp=Math.min(6,hp+1);C.hearts=hp;yield*M.wait(2.6);f.pose=null;f.ai=null;try{G.ragStop(f,true)}catch(_){}f.x=O.x+R0+1.4;f.z=O.z-2.5+r*2.2;f.hy=Math.PI;f.phx=undefined}
C.punchy=false;C.hearts=0;M.obj('Talk to Kru Daeng.');yield*M.talk(daeng,'Bow to Kru Daeng');M.say(daeng,'Good hands. Now go and drink water.');yield*M.wait(1.6)}},

{id:'last',ic:'\uD83C\uDF86',n:'One Last Night',by:'noi',pay:3000,last:1,brief:'You helped everybody in this city ka. Tonight there are fireworks at the beach. Go and pick up our friends, and be on the sand at Beach Road before they start!',
*run(M){const L=[P.nok,P.praew,P.dave,P.lek],W=['Fireworks? Let me drop these flyers!','Yes! My phone is in my shoe, let\u2019s go!','Is there beer? I\u2019m coming.','One more order\u2026 no. Forget it, let\u2019s go!'],S=L.map((e,i)=>({e,w:W[i],s:offer(e,'\u201CCome to the beach!\u201D'),m:mark(e,{beam:false,col:'#ff8ad4'})}));let n=0;M.timer(260,'The fireworks started without you.');
yield*M.until(()=>{for(const o of S.slice())if(o.s.done){S.splice(S.indexOf(o),1);unoffer(o.s);unmark(o.m);M.say(o.e,o.w);SND.step();o.e.ai=tagAlong(n);n++}M.obj('Pick up your friends.');C.stat='\uD83E\uDDD1\u200D\uD83E\uDD1D\u200D\uD83E\uDDD1 '+n+' / 4';return n===4});
const sand={x:240,z:G.H+28};M.obj('Take everybody to the sand at Beach Road.');yield*M.reach(sand,7);M.noTimer();C.stat=null;M.obj('Look at the sky over the sea!');L.forEach((e,i)=>{const p=spot(sand.x-3+i*2,sand.z+3.4);e.ai=(e,dt)=>{if(go(e,p.x,p.z,5,dt)<.6||e.there){e.there=1;still(e);turn(e,Math.PI/2,dt);e.pose=i%2?'cheer':'dance1'}}});
const K=works();C.tick=K.tick;M.prop(K.o);let t=0,b=0;yield*M.until(dt=>{t+=dt;b-=dt;if(b<=0&&t<17){b=t>13?.16:rn(.35,.95);K.fire(me.x+rn(-55,55),rn(15,36),G.H+rn(92,135));SND.boom()}return t>20});L.forEach(e=>{e.there=0});M.say(P.nok,'Best night ever ka.')}}
];
let warnE=null,warnT=0;
/* fireworks over the sea */
function works(){const N=mob?1100:2600,P0=new Float32Array(N*3).fill(-999),V=new Float32Array(N*3),K=new Float32Array(N*3),A=new Float32Array(N).fill(9),C0=new Float32Array(N*3),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P0,3));g.setAttribute('color',new THREE.BufferAttribute(K,3));
const dot=tx(32,32,(x,w)=>{const r=x.createRadialGradient(16,16,0,16,16,16);r.addColorStop(0,'#fff');r.addColorStop(.35,'#aaa');r.addColorStop(1,'#000');x.fillStyle=r;x.fillRect(0,0,w,w)}),o=new THREE.Points(g,new THREE.PointsMaterial({map:dot,size:1.7,vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));o.frustumCulled=false;add(o);let i=0;const PAL=[[1,.35,.2],[1,.8,.25],[.3,.8,1],[1,.3,.75],[.4,1,.45],[.8,.6,1]],c=new THREE.Color();
return{o,fire(x,y,z){const p=any(PAL),n=mob?80:170,s=rn(10,17);for(let k=0;k<n;k++){const j=i;i=(i+1)%N;const u=Math.random()*2-1,a=Math.random()*6.283,r=Math.sqrt(1-u*u),v=s*rn(.82,1.05);P0.set([x,y,z],j*3);V.set([Math.cos(a)*r*v,u*v,Math.sin(a)*r*v],j*3);A[j]=0;c.setRGB(p[0],p[1],p[2]);C0.set([c.r*4,c.g*4,c.b*4],j*3)}},
tick(dt){const f=Math.exp(-dt*1.1);for(let j=0;j<N;j++){if(A[j]>2.6){if(P0[j*3+1]>-900)P0[j*3+1]=-999;continue}A[j]+=dt;for(let a=0;a<3;a++){V[j*3+a]*=f;P0[j*3+a]+=V[j*3+a]*dt}V[j*3+1]-=3.4*dt;const l=Math.max(0,1-A[j]/2.6),w=l*l*(A[j]>1.5&&Math.random()<.4?.3:1);for(let a=0;a<3;a++)K[j*3+a]=C0[j*3+a]*w}g.attributes.position.needsUpdate=g.attributes.color.needsUpdate=true}}}

/* ---------- which job is open ---------- */
const open=d=>!d.last||LIST.every(m=>m.last||DONE[m.id]);
/* the job a person has for you now: the one you picked in the list, or the first one you have not done */
function jobOf(k){if(track){const t=LIST.find(m=>m.id===track);if(t.by===k)return t}return LIST.find(m=>m.by===k&&!DONE[m.id]&&open(m))||null}
function brief(id){const d=LIST.find(m=>m.id===id),e=P[d.by],kb=!G.touchUI();if(d.by==='noi')G.egg('mango');e.talk=3;
G.openMenu('<div class="tt">'+d.ic+' '+esc(d.n)+'</div><p>'+esc(d.brief)+'</p>'+row(kb,1,'y','Take the job','+'+baht(pay(d)))+row(kb,2,'n','Not now','','cx'),['y','n'],k=>{G.closeMenu();if(k==='y')begin(id);else if(track===id)track=null})}
const row=(kb,i,k,t,r,c,sm,dis)=>'<button data-a="mn:'+k+'"'+(c?' class="'+c+'"':'')+(dis?' disabled':'')+'>'+(kb&&i?'<b>'+i+'</b>':'')+'<span>'+t+(sm?'<small>'+sm+'</small>':'')+'</span>'+(r?'<i>'+r+'</i>':'')+'</button>';
function menu(){if(!G.playing())return;if(G.MENU.open){G.closeMenu();return}const kb=!G.touchUI();
if(C){const d=C.d;G.openMenu('<div class="tt">'+d.ic+' '+esc(d.n)+'</div><p>'+esc(C.obj)+'</p>'+row(kb,1,'go','Keep going')+row(kb,2,'quit','Give up this mission','','cx'),['go','quit'],k=>{G.closeMenu();if(k==='quit'&&C){const n=C.d.n;clean();G.toast('You gave up \u201C'+n+'\u201D.')}});return}
const n=LIST.filter(m=>DONE[m.id]).length;let h='<div class="tt">\uD83C\uDFAF Missions \u2014 '+n+' of '+LIST.length+' done</div><div class="mg">';
LIST.forEach((d,i)=>{const e=P[d.by],o=open(d),dn=DONE[d.id];h+=row(kb,i<9?i+1:0,d.id,d.ic+' '+esc(d.n)+(dn?' \u2713':''),baht(pay(d)),(dn?'ok':'')+(track===d.id?' now':''),!o?'Finish the other '+(LIST.length-1)+' first':track===d.id?'Marked on your map. Pick it again to clear':esc(e.name)+(e.shot?' \u2022 dead':' \u2022 '+Math.round(dist(e,me))+' m away')+(dn?' \u2022 best '+mmss(dn):''),!o)});
h+='</div>'+row(kb,0,'x','Close','','cx');const ks=LIST.map(m=>m.id);G.openMenu(h,ks,k=>{if(k==='cancel')k=LIST[9]?LIST[9].id:'x';G.closeMenu();const d=LIST.find(m=>m.id===k);if(!d||!open(d))return;if(track===k){track=null;return}const gv=P[d.by];if(gv.shot){if(dist(gv,me)>30)G.GUN().back(gv);else{G.toast(gv.name+' is dead. Go away for a while, then come back.');return}}track=k;if(P[d.by].away)snap(P[d.by]);if(dist(P[d.by],me)<4){brief(k);return}SND.step();G.toast(d.ic+' '+P[d.by].name+' is marked on your map.')})}

/* ---------- called by the game ---------- */
let swT=0,gpsT=0,gps=null,bangs={},hello=false;try{hello=!!localStorage.getItem('nc.missions.seen')}catch(_){}
function tick(dt,now){if(!hello&&now>4){hello=true;try{localStorage.setItem('nc.missions.seen','1')}catch(_){}G.toast('\uD83C\uDFAF New: missions! '+(G.touchUI()?'Tap Missions on the left.':'Press M, or look for people with a yellow \u201C!\u201D'))}
if(LEFT.length||now>swT){swT=now+1;sweep(false)}
if(over&&now>over.at&&!me.ko){const id=over.id;over=null;if(!G.MENU.open)menuAgain(id)}if(!C)return;trail();C.t+=dt;if(C.left!=null){const a=Math.ceil(C.left);C.left-=dt;if(C.left<10&&Math.ceil(C.left)!==a&&C.left>0)SND.beep();if(C.left<=0){lose(C.late);return}}
try{if(C.tick)C.tick(dt);if(C.g.next(dt).done)pass()}catch(e){if(e instanceof Fail)lose(e.message);else{console.error(e);clean();G.toast('Something went wrong, so the mission was stopped.')}}}
const NR={ia:'ms',x:0,z:0,s:null,id:null};
function near(){let b=null,bd=1e9;if(C){for(const s of C.spots){const d=dist(s.o,me);if(d<s.r&&d<bd){bd=d;b=s}}if(b){NR.s=b;NR.id=null;NR.x=b.o.x;NR.z=b.o.z;return NR}return null}
for(const k in P){const d=dist(P[k],me);if(d<3.4&&d<bd&&!P[k].away&&!P[k].shot){const j=jobOf(k);if(j){bd=d;b=j}}}if(b){NR.s=null;NR.id=b.id;return NR}return null}
const prompt=E=>{const t=NR.s?esc(NR.s.label):LIST.find(m=>m.id===NR.id).ic+' '+esc(P[LIST.find(m=>m.id===NR.id).by].name)+' has a job for you';return'<button data-a="talk">'+E+t+'</button>'};
function use(){if(NR.s){NR.s.done=true;G.sfx('pick')}else if(NR.id)brief(NR.id)}
const targets=()=>C?C.marks:track?[{o:P[LIST.find(m=>m.id===track).by],col:'#ffc81e',beam:false}]:[];
const V=new THREE.Vector3();
function panel(ly,now){const n=LIST.filter(m=>DONE[m.id]).length,kb=!G.touchUI();let h='',s;if(C){const t=C.left!=null?Math.ceil(C.left):-1,bv=C.bar?Math.round(C.bar.v*40):-1;s=[1,C.obj,t,bv,C.bar&&C.bar.t,C.bar&&C.bar.c,C.stat,C.hearts].join('|');if(s!==sig){h='<div class="bx" data-m="1"><em>'+C.d.ic+' '+esc(C.d.n.toUpperCase())+'</em>'+esc(C.obj)+'</div>';
if(t>=0||C.stat||C.hearts)h+='<div class="st">'+(t>=0?'<span'+(t<=10?' class="hot"':'')+'>\u23F1\uFE0F '+mmss(t)+'</span>':'')+(C.stat?'<span>'+C.stat+'</span>':'')+(C.hearts?'<span>'+'\u2764\uFE0F'.repeat(C.hearts)+'</span>':'')+'</div>';if(C.bar)h+='<div class="br">'+esc(C.bar.t)+'<u><i style="width:'+bv*2.5+'%;background:'+C.bar.c+'"></i></u></div>'}}
else{s=[0,n,track,kb].join('|');if(s!==sig){h='<button data-a="mis">'+(kb?'<b>M</b> ':'')+'\uD83C\uDFAF Missions <i>'+n+'/'+LIST.length+'</i></button>';if(track){const d=LIST.find(m=>m.id===track);h+='<div class="bx" data-m="1"><em>'+d.ic+' '+esc(d.n.toUpperCase())+'</em>Go to '+esc(P[d.by].name)+'.</div>'}}}
if(s!==sig){sig=s;pnl.innerHTML=h}const top=Math.round(Math.max(64,ly+4));if(top!==topS){topS=top;pnl.style.top=top+'px'}if(capT&&now>capT){capT=0;capE.classList.remove('on')}if(bigT&&now>bigT){bigT=0;big.classList.remove('on')}}
pnl.addEventListener('click',e=>{if(e.target.closest('.bx'))menu()});
/* the 3D parts: beams at places, "!" over people with a job */
function world(now){const T=targets();let i=0;if(!G.ZN.on)for(const m of T)if(m.beam&&m.o){const g=beam(i++),r=m.wide||1;g.visible=true;g.position.set(m.o.x,G.walkY(m.o.x,m.o.z)+(m.o.y||0),m.o.z);const p=1+Math.sin(now*3)*.05;g.scale.set(r*p,m.wide?1.15:1,r*p);const f=m.dim?.35:1;g.userData.c.material.opacity=(m.wide?.2:.5)*f;g.userData.r.material.opacity=.9*f}for(;i<BEAMS.length;i++)BEAMS[i].visible=false;
for(const k in P){const e=P[k],on=!C&&!e.away&&!e.shot&&!G.ZN.on&&!!jobOf(k)&&dist(e,cam.position)<75;let b=bangs[k];if(on&&!b){b=bangs[k]=new THREE.Mesh(bangG,bangM);b.userData.keep=1;b.renderOrder=3;add(b)}if(b){b.visible=on;if(on){b.position.set(e.x,G.walkY(e.x,e.z)+2.62+Math.sin(now*2.6)*.08,e.z);b.rotation.y=Math.atan2(cam.position.x-e.x,cam.position.z-e.z)}}}}
/* the 2D parts: where to go on the screen and on the minimap */
function hud(o){const{k,mx,my,mw,mh,W,H,now}=o;panel(o.ly,now);const T=targets();q.save();
let first=null;for(const m of T)if(m.arrow!==false&&!m.small){first=m;break}
if(first&&!me.ride||first&&me.ride){if(now>gpsT){gpsT=now+.4;const t=first.o,a=G.ZN.on?G.TXD.bk:me;gps=null;if(dist(a,t)>40&&!G.XT.cur){try{const A=G.roadPt(a.x,a.z),Z=G.roadPt(t.x,t.z);gps=[[me.x,me.z]].concat(G.txPath(A,Z).P,[[t.x,t.z]])}catch(_){gps=null}}}
if(gps){q.save();q.beginPath();q.rect(mx,my,mw,mh);q.clip();q.strokeStyle=first.col;q.globalAlpha=.85;q.lineWidth=1.6;q.setLineDash([4,3]);q.beginPath();gps.forEach((p,i)=>i?q.lineTo(mx+p[0]*k,my+p[1]*k):q.moveTo(mx+me.x*k,my+me.z*k));q.stroke();q.restore()}}else gps=null;
for(const m of T){const x=mx+cl(m.o.x*k,3,mw-3),y=my+cl(m.o.z*k,3,mh-3);if(m.area){q.fillStyle='rgba(255,200,30,.28)';q.strokeStyle=m.col;q.lineWidth=1;q.beginPath();q.arc(x,y,m.area*k,0,7);q.fill();q.stroke()}else{q.fillStyle=m.col;q.globalAlpha=m.dim?.5:1;q.beginPath();q.arc(x,y,m.small?1.8:3+Math.sin(now*5)*.7,0,7);q.fill();q.globalAlpha=1;if(!m.small){q.strokeStyle='#000';q.lineWidth=1;q.stroke()}}}
if(!C){q.font='900 9px sans-serif';q.textAlign='center';for(const p in P){if(!jobOf(p))continue;q.fillStyle='#ffc81e';q.strokeStyle='#000';q.lineWidth=2.5;const x=mx+P[p].x*k,y=my+P[p].z*k+3;q.strokeText('!',x,y);q.fillText('!',x,y)}}
q.textAlign='center';if(warnT>now){V.set(warnE.x,2.5+G.walkY(warnE.x,warnE.z),warnE.z).project(cam);if(V.z<1){q.font='900 58px sans-serif';q.lineWidth=9;q.strokeStyle='#fff';q.fillStyle='#ff2020';const x=(V.x+1)/2*W,y=(1-V.y)/2*H;q.strokeText('!',x,y);q.fillText('!',x,y)}}
for(const m of T){if(m.arrow===false||m.o===warnE&&warnT>now)continue;const t=m.o,d=dist(t,me);V.set(t.x,(t.y||0)+(t.id?2.55:m.wide?3.2:2.3)+G.walkY(t.x,t.z),t.z).applyMatrix4(cam.matrixWorldInverse);const f=V.z<-.1,ax=V.x,ay=V.y;V.applyMatrix4(cam.projectionMatrix);let x=(V.x+1)/2*W,y=(1-V.y)/2*H;const L=26,Tp=m.small?20:110,Bt=H-(G.touchUI()?150:96);
if(m.small){if(f&&d<60&&x>0&&x<W&&y>0&&y<H){q.fillStyle=m.col;q.beginPath();q.arc(x,y,4,0,7);q.fill();q.strokeStyle='rgba(0,0,0,.6)';q.lineWidth=1.5;q.stroke()}continue}
if(f&&x>L&&x<W-L&&y<Bt&&y>34){if(t.id)y-=16;y-=4+Math.sin(now*4)*3;q.fillStyle=m.col;q.strokeStyle='rgba(0,0,0,.7)';q.lineWidth=2;q.beginPath();q.moveTo(x,y);q.lineTo(x-9,y-13);q.lineTo(x+9,y-13);q.closePath();q.stroke();q.fill();y-=18}
else{const a=Math.atan2(-ay,f?ax:ax||1e-3),cx=W/2,cy=(Tp+Bt)/2,rx=W/2-L,ry=(Bt-Tp)/2,s=Math.min(rx/Math.max(1e-3,Math.abs(Math.cos(a))),ry/Math.max(1e-3,Math.abs(Math.sin(a))));let b=f?Math.atan2(y-cy,x-cx):(ax>=0?.25:Math.PI-.25);const u=Math.min(rx/Math.max(1e-3,Math.abs(Math.cos(b))),ry/Math.max(1e-3,Math.abs(Math.sin(b))));x=cx+Math.cos(b)*u;y=cy+Math.sin(b)*u;q.save();q.translate(x,y);q.rotate(b);q.fillStyle=m.col;q.strokeStyle='rgba(0,0,0,.7)';q.lineWidth=2;q.beginPath();q.moveTo(13,0);q.lineTo(-5,-10);q.lineTo(-5,10);q.closePath();q.stroke();q.fill();q.restore();y-=14}
if(d>6){q.font='800 12px -apple-system,sans-serif';q.lineWidth=3;q.strokeStyle='rgba(0,0,0,.75)';const s=Math.round(d)+' m';q.strokeText(s,x,y);q.fillStyle='#fff';q.fillText(s,x,y)}}
q.restore()}
/* the gun (city/gun.js): the thief may be shot; the job is over when somebody you need is dead, or when the wrong people hear a shot */
const shot=(e,head)=>C&&C.onShot&&C.onShot(e,head)?1:0;
function died(e){if(C&&(C.ents.includes(e)||P[C.d.by]===e||C.marks.some(m=>m.o===e)||e.ms&&e.ai))lose('You killed '+(e.name||'somebody you needed')+'.')}
function noise(){if(!C)return;if(C.d.id==='tail'&&C.bar)lose('Mr. Wit heard the shot.');else if(C.d.id==='flyers')lose('You scared everybody away.')}
return{tick,nav:{go,sees,spot,clear,turn,faceMe,still,trail,TRAIL},shot,died,noise,get noGun(){return!!C&&C.d.id==='fight'},ent,near,prompt,use,menu,hud,world,punch:()=>!!(C&&C.punch&&C.punch()),get punchy(){return!!C&&C.punchy},get active(){return C},begin,LIST,P,DONE,get gps(){return gps},banner,get warning(){return warnT>NOW()},lose:m=>C&&lose(m)}}
