const $=s=>document.querySelector(s);
/* Настройки: spawnMs — как часто появляется новая альтушка (мс), maxAlts — сколько максимум одновременно */
const CFG={maxAlts:3,spawnMs:30000,firstSpawn:1};
const M='assets/models/michelle.glb';
const BALLS=[{n:'Обычный',c:'#e53935',m:1},{n:'Супер',c:'#1e88e5',m:1.5},{n:'Ультра',c:'#fdd835',m:2.2}];
const ALTS=[
 {n:'Эмо-грязнуля',r:'Обычная',base:.55,xp:30,w:60,hair:'#1a1a1a',s:'#ff4fa3',top:'#444',g:'#ffffff',model:M,tint:'#a79aa6',em:'#000000'},
 {n:'Гранж-грязнуля',r:'Редкая',base:.35,xp:60,w:30,hair:'#2e9e5b',s:'#c6ff4f',top:'#7a2a2a',g:'#4fc3ff',model:M,tint:'#9fd9ac',em:'#0a2a10'},
 {n:'Кибер-готка',r:'Эпическая',base:.18,xp:120,w:10,hair:'#8a3ffc',s:'#00e5ff',top:'#15151f',g:'#ffd54f',model:M,tint:'#b7a0ff',em:'#2a1060'}];
let S={lvl:1,xp:0,balls:[10,3,1],caught:[0,0,0],sel:0};
try{const j=JSON.parse(localStorage.getItem('altgo'));if(j&&j.balls&&j.caught)S=j}catch(e){}
const save=()=>{try{localStorage.setItem('altgo',JSON.stringify(S))}catch(e){}};
const need=l=>50+(l-1)*25, chance=(t,b)=>Math.min(.95,ALTS[t].base*BALLS[b].m);
// ---------- 3D ----------
const mt=(c,o)=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.7},o||{}));
const mk=(g,c,x,y,z,o)=>{const m=new THREE.Mesh(g,mt(c,o));m.position.set(x,y,z);return m};
const SK='#ffe0cf',SP=THREE.SphereGeometry,CY=THREE.CylinderGeometry,BX=THREE.BoxGeometry,TR=THREE.TorusGeometry;
const loader=new THREE.GLTFLoader(),GL={},clock=new THREE.Clock();
const loadAll=()=>Promise.all([...new Set(ALTS.map(a=>a.model))].map(u=>new Promise((ok,no)=>loader.load(u,g=>{GL[u]=g;ok()},undefined,no))));
function makeAlt(t){const a=ALTS[t],g=GL[a.model],G=new THREE.Group(),m=THREE.SkeletonUtils.clone(g.scene);
 m.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.material=o.material.clone();o.material.color.set(a.tint);o.material.emissive=new THREE.Color(a.em)}});
 let b=new THREE.Box3().setFromObject(m);m.scale.multiplyScalar(1.7/(b.max.y-b.min.y));m.updateMatrixWorld(true);
 b=new THREE.Box3().setFromObject(m);m.position.set(-(b.max.x+b.min.x)/2,-.85-b.min.y,-(b.max.z+b.min.z)/2);G.add(m);
 const mx=new THREE.AnimationMixer(m),cl=THREE.AnimationClip.findByName(g.animations,a.anim||'SambaDance')||g.animations[0];
 if(cl){const ac=mx.clipAction(cl);ac.play();mx.timeScale=.6+Math.random()*.5;G.userData.mx=mx}
 const gl=new THREE.Mesh(new THREE.RingGeometry(.35,.43,32),new THREE.MeshBasicMaterial({color:a.g,transparent:true,opacity:.8,side:2}));gl.rotation.x=-Math.PI/2;gl.position.y=-.84;G.add(gl);
 return G}
function makeBall(c){const G=new THREE.Group(),r=.2;
 const top=new THREE.Mesh(new SP(r,24,16,0,6.283,0,Math.PI/2),mt(c,{roughness:.35}));G.add(top);
 G.add(new THREE.Mesh(new SP(r,24,16,0,6.283,Math.PI/2,Math.PI/2),mt('#f5f5f5',{roughness:.35})));
 G.add(new THREE.Mesh(new CY(r+.002,r+.002,.035,24,1,true),mt('#222')));
 const bt=new THREE.Mesh(new CY(.05,.05,.04,16),mt('#fff'));bt.rotation.x=Math.PI/2;bt.position.z=r;G.add(bt);
 const rg=new THREE.Mesh(new TR(.05,.012,8,16),mt('#222'));rg.position.z=r+.01;G.add(rg);G.userData.top=top;return G}
function lights(sc){sc.add(new THREE.AmbientLight(0xffffff,.85));const d=new THREE.DirectionalLight(0xffffff,.9);d.position.set(2,4,5);sc.add(d)}
const r2=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
function snap(o,dist,w,h){r2.setSize(w,h);const sc=new THREE.Scene(),c=new THREE.PerspectiveCamera(35,w/h,.1,50);lights(sc);sc.add(o);c.position.z=dist;o.rotation.y=-.35;if(o.userData.mx)o.userData.mx.update(.5);r2.render(sc,c);return r2.domElement.toDataURL()}
let altImg=[];const ballImg=BALLS.map(b=>snap(makeBall(b.c),1.2,68,68));
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(50,innerWidth/innerHeight,.1,100),rd=new THREE.WebGLRenderer({alpha:true,antialias:true});
rd.setPixelRatio(Math.min(devicePixelRatio,2));rd.setSize(innerWidth,innerHeight);$('#world').appendChild(rd.domElement);lights(scene);
addEventListener('resize',()=>{cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();rd.setSize(innerWidth,innerHeight)});
const ball=makeBall(BALLS[S.sel].c);scene.add(ball);let shk=0;
function at(o,sx,sy,d){const v=new THREE.Vector3(sx/innerWidth*2-1,-sy/innerHeight*2+1,.5).unproject(cam).sub(cam.position).normalize();o.position.copy(v.multiplyScalar(d/-v.z))}
function placeBall(x,y,s){at(ball,x,y,5);ball.scale.setScalar(s)}
function setBall(){ball.userData.top.material.color.set(BALLS[S.sel].c)}
// ---------- state ----------
let sp=0,pitch=0,heading=0,sensorH=0,off=0,gotAbs=false,hasSensor=false,px=0,py=0,lat0=null,lon0=null,geo=false;
let alts=[],busy=false,lastSpawn=0,toastT;
const W=()=>innerWidth,H=()=>innerHeight;
function toast(t,ms=1600){const e=$('#toast');e.innerHTML=t;e.style.opacity=1;clearTimeout(toastT);toastT=setTimeout(()=>e.style.opacity=0,ms)}
function hud(){$('#lv').textContent='⭐ Ур. '+S.lvl;$('#nx').textContent='🎁 награда на ур. '+((Math.floor(S.lvl/5)+1)*5);
 $('#xp').style.width=(S.xp/need(S.lvl)*100)+'%';
 $('#sel').innerHTML=BALLS.map((b,i)=>`<button class="${i==S.sel?'on':''}" data-b="${i}"><img src="${ballImg[i]}" width="34" height="34"><span>${b.n}<small>×${S.balls[i]} · шанс ×${b.m}</small></span></button>`).join('');
 setBall();save()}
function addXp(n){S.xp+=n;while(S.xp>=need(S.lvl)){S.xp-=need(S.lvl);S.lvl++;
 if(S.lvl%5==0){[10,4,2].forEach((v,i)=>S.balls[i]+=v);toast(`🎉 Уровень ${S.lvl}!<br>Награда: 10 обычных, 4 супер, 2 ультра`,3000)}else toast('🎉 Уровень '+S.lvl+'!')}hud()}
function restBall(){shk=0;ball.rotation.set(0,0,0);placeBall(W()/2,H()-143,1)}

// ---------- spawn ----------
function spawn(){const r=Math.random()*100;let t=0,acc=0;for(let i=0;i<3;i++){acc+=ALTS[i].w;if(r<acc){t=i;break}}
 const ang=Math.random()*6.283,d=3+Math.random()*13;
 const el=makeAlt(t);scene.add(el);
 alts.push({t,x:px+Math.sin(ang)*d,y:py+Math.cos(ang)*d,el,born:performance.now(),ph:Math.random()*6,busy:false,vis:false,sx:0,sy:0,w:0,h:0})}
function rem(a){scene.remove(a.el);alts=alts.filter(o=>o!==a)}
const wrap=a=>((a+540)%360)-180;
function frame(now){
 heading+=wrap(sensorH-heading)*.2;pitch+=(sp-pitch)*.2;const hd=heading+off;
 if(now-lastSpawn>CFG.spawnMs&&alts.length<CFG.maxAlts){spawn();lastSpawn=now}
 const dt=Math.min(clock.getDelta(),.1);alts.forEach(a=>a.el.userData.mx&&a.vis&&a.el.userData.mx.update(dt));if(shk)ball.rotation.z=Math.sin(now/80)*.5;rd.render(scene,cam);
 let best=null,bd=99;
 for(const a of [...alts]){
  const dx=a.x-px,dy=a.y-py,dist=Math.hypot(dx,dy);
  if(now-a.born>150000||dist>60){rem(a);continue}
  if(a.busy)continue;
  const diff=wrap(Math.atan2(dx,dy)*180/Math.PI-hd);
  a.vis=Math.abs(diff)<40;
  if(!a.vis){a.el.visible=false;continue}
  const sc=Math.max(.45,Math.min(1.3,1.5-dist/14));
  a.w=130*sc;a.h=a.w*1.6;a.sx=W()/2+diff/40*(W()/2);a.sy=H()*.5-Math.min(dist,15)*4+pitch/60*H();
  const bob=Math.sin(now/400+a.ph)*5;
  a.el.visible=true;at(a.el,a.sx,a.sy,7);a.el.scale.setScalar(a.h/innerHeight*3.84);a.el.rotation.y=Math.sin(now/700+a.ph)*.5;a.el.position.y+=Math.sin(now/400+a.ph)*.05;
  
  if(Math.abs(diff)<bd){bd=Math.abs(diff);best=a}}
 const c=$('#chip');if(best&&!busy){c.style.display='block';c.innerHTML=`${ALTS[best.t].n} · ${ALTS[best.t].r} · шанс <b>${Math.round(chance(best.t,S.sel)*100)}%</b>`}else c.style.display='none';
 if($('#mMap').classList.contains('on'))drawMap(hd);
 requestAnimationFrame(frame)}

// ---------- throw ----------
let ptr=null;
addEventListener('pointerdown',e=>{if(e.target.closest('button,.modal'))return;ptr={x:e.clientX,y:e.clientY,t:performance.now(),throw:e.clientY>H()*.6,lx:e.clientX}});
addEventListener('pointermove',e=>{if(!ptr||ptr.throw||hasSensor)return;off-=(e.clientX-ptr.lx)*.15;ptr.lx=e.clientX});
addEventListener('pointerup',e=>{if(!ptr)return;const p=ptr;ptr=null;if(!p.throw)return;
 const dx=e.clientX-p.x,dy=e.clientY-p.y;if(dy<-50&&!busy)doThrow(dx,dy,performance.now()-p.t)});
function doThrow(dx,dy,dt){
 const b=S.sel;if(S.balls[b]<=0){toast('Нет покеболлов этого типа!');return}
 busy=true;S.balls[b]--;hud();
 const sp=Math.min(1.6,Math.max(.6,-dy/dt*1.2));
 const sx=W()/2,sy=H()-143,ex=Math.max(20,Math.min(W()-20,sx+dx*1.4)),ey=Math.max(H()*.12,sy+dy*2.2*sp);
 const t0=performance.now(),D=650;
 (function fly(n){const t=Math.min(1,(n-t0)/D);const x=sx+(ex-sx)*t,y=sy+(ey-sy)*t-90*4*t*(1-t),s=1-.45*t;
  placeBall(x,y,s);ball.rotation.x-=.25;
  if(t<1)return requestAnimationFrame(fly);
  const hit=alts.find(a=>a.vis&&!a.busy&&Math.abs(ex-a.sx)<a.w*.6+12&&Math.abs(ey-a.sy)<a.h*.55+12);
  if(!hit){toast('Мимо! 😅');setTimeout(()=>{restBall();busy=false},700);return}
  catchSeq(hit,b,ex,ey)})(t0)}
function catchSeq(a,b,x,y){
 a.busy=true;a.el.visible=false;
 placeBall(a.sx,a.sy,1.1);ball.rotation.set(0,0,0);shk=1;
 setTimeout(()=>{shk=0;ball.rotation.set(0,0,0);
  if(Math.random()<chance(a.t,b)){S.caught[a.t]++;rem(a);toast(`✨ Поймана: ${ALTS[a.t].n}!<br>+${ALTS[a.t].xp} XP`,2200);addXp(ALTS[a.t].xp)}
  else if(Math.random()<.3){rem(a);toast('💨 Альтушка сбежала!')}
  else{a.busy=false;toast('Вырвалась! Попробуй ещё')}
  setTimeout(()=>{restBall();busy=false},800)},1900)}

// ---------- panels ----------
document.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;
 if(t.dataset.b!=null){S.sel=+t.dataset.b;hud()}
 if(t.dataset.x!=null)t.closest('.modal').classList.remove('on')});
$('#bInv').onclick=()=>{$('#invB').innerHTML=BALLS.map((b,i)=>`<div class="row"><img src="${ballImg[i]}" width="40" height="40"><div><b>${b.n} покеболл</b><br><small>×${S.balls[i]} шт. · множитель шанса ×${b.m}</small></div></div>`).join('');
 $('#invA').innerHTML=ALTS.map((a,i)=>`<div class="card ${S.caught[i]?'':'no'}"><img src="${altImg[i]}"><br><b>${a.n}</b><br>${a.r} · ×${S.caught[i]}<br>шанс ${Math.round(a.base*100)}%</div>`).join('');
 $('#mInv').classList.add('on')};
$('#bMap').onclick=()=>$('#mMap').classList.add('on');
function drawMap(hd){const c=$('#map'),g=c.getContext('2d'),R=40,k=170/R;g.clearRect(0,0,340,340);
 g.fillStyle='#14102a';g.fillRect(0,0,340,340);g.strokeStyle='#8a3ffc55';g.lineWidth=1;
 for(let r=10;r<=40;r+=10){g.beginPath();g.arc(170,170,r*k,0,6.283);g.stroke()}
 g.beginPath();for(let i=-170;i<=170;i+=34){g.moveTo(170+i,0);g.lineTo(170+i,340);g.moveTo(0,170+i);g.lineTo(340,170+i)}g.strokeStyle='#ffffff10';g.stroke();
 g.save();g.translate(170,170);g.rotate(hd*Math.PI/180);g.fillStyle='#00e5ff22';g.beginPath();g.moveTo(0,0);g.arc(0,0,170,-Math.PI/2-.7,-Math.PI/2+.7);g.fill();g.restore();
 g.fillStyle='#fff';g.font='bold 11px system-ui';g.fillText('С',165,14);
 for(const a of alts){const X=170+(a.x-px)*k,Y=170-(a.y-py)*k;g.beginPath();g.arc(X,Y,9,0,6.283);g.fillStyle=ALTS[a.t].s;g.fill();g.strokeStyle=ALTS[a.t].g;g.lineWidth=2.5;g.stroke();g.fillStyle='#000';g.font='bold 10px system-ui';g.fillText(a.t+1,X-3,Y+4)}
 g.fillStyle='#fff';g.beginPath();g.arc(170,170,7,0,6.283);g.fill();g.fillStyle='#ff4fa3';g.beginPath();g.arc(170,170,4,0,6.283);g.fill();
 $('#mapInfo').innerHTML=`📍 ${geo?'GPS активен':'GPS недоступен — позиция условная'} · рядом альтушек: ${alts.length}<br><small>Цифра = тип (1 эмо, 2 гранж, 3 кибер). Кольца: 10/20/30/40 м.</small>`}

// ---------- start ----------
function orient(e){if(e.type=='deviceorientationabsolute')gotAbs=true;else if(gotAbs)return;
 if(e.alpha==null||e.beta==null||e.gamma==null)return;const r=Math.PI/180,a=e.alpha*r,b=e.beta*r,g=e.gamma*r;
 // куда смотрит задняя камера: азимут и наклон вверх/вниз
 const ex=-(Math.sin(g)*Math.cos(a)+Math.sin(b)*Math.cos(g)*Math.sin(a)),ny=-(Math.sin(g)*Math.sin(a)-Math.sin(b)*Math.cos(g)*Math.cos(a));
 let h=e.webkitCompassHeading!=null?e.webkitCompassHeading:(Math.atan2(ex,ny)/r+360)%360;
 sp=Math.asin(Math.max(-1,Math.min(1,-Math.cos(b)*Math.cos(g))))/r;
 sensorH=h;if(!hasSensor){hasSensor=true;heading=h}}
$('#go').onclick=async()=>{
 try{if(window.DeviceOrientationEvent&&DeviceOrientationEvent.requestPermission)await DeviceOrientationEvent.requestPermission()}catch(e){}
 addEventListener('deviceorientationabsolute',orient,true);addEventListener('deviceorientation',orient,true);
 try{const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});$('#cam').srcObject=s}catch(e){setTimeout(()=>toast('Камера недоступна — игра без видео'),300)}
 try{navigator.geolocation.watchPosition(p=>{geo=true;if(lat0==null){lat0=p.coords.latitude;lon0=p.coords.longitude}
  px=(p.coords.longitude-lon0)*111320*Math.cos(lat0*Math.PI/180);py=(p.coords.latitude-lat0)*110540},()=>{},{enableHighAccuracy:true})}catch(e){}
 $('#start').remove();hud();restBall();addEventListener('resize',restBall);
 for(let i=0;i<CFG.firstSpawn;i++)spawn();lastSpawn=performance.now();requestAnimationFrame(frame);
 setInterval(()=>{if(S.balls[0]+S.balls[1]+S.balls[2]<5){S.balls[0]++;hud()}},45000)};
hud();

$('#go').disabled=true;$('#go').textContent='⏳ Загрузка моделей…';
loadAll().then(()=>{altImg=[0,1,2].map(i=>snap(makeAlt(i),3.1,160,250));$('#go').disabled=false;$('#go').textContent='▶ Начать'})
 .catch(e=>{$('#go').textContent='Ошибка загрузки (нужен веб-сервер)';console.error(e)});
