/* ===== Jogo: estado, controles, corrida, câmeras e painel ===== */
(function main(){
const $=s=>document.querySelector(s),root=$('#root'),cv=$('#gl');
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,wrapA=a=>Math.atan2(Math.sin(a),Math.cos(a));
const br=(v,n=0)=>v.toFixed(n).replace('.',',');
const fmt=t=>{if(t==null||!isFinite(t))return'–:––.–––';const ms=Math.round(t*1000),m=Math.floor(ms/60000),s=(ms%60000)/1000;return m+':'+(s<10?'0':'')+s.toFixed(3)};
const L=Track.length,N=Track.N;
/* ---------- dados salvos ---------- */
const DEF={opt:{abs:true,tc:true,auto:true,steerHelp:true,ctl:'slide',sens:1,quality:1,sky:'tarde',ai:1,laps:3,vol:.8,ghost:true,cam:0},setup:Phys.SET0(),ecu:Phys.ECU0(),health:1,best:null,bestSec:[null,null,null],trace:null,ghost:null,prevRun:null};
const D=JSON.parse(JSON.stringify(DEF));
try{const s=JSON.parse(localStorage.getItem('tracado-v1')||'null');if(s){for(const k of['opt','setup','ecu'])Object.assign(D[k],s[k]);for(const k of['health','best','bestSec','trace','ghost'])if(s[k]!==undefined)D[k]=s[k]}}catch(e){}
for(const k of['boost','ign'])if(!Array.isArray(D.ecu[k])||D.ecu[k].length!==7||!D.ecu[k].every(isFinite))D.ecu[k]=DEF.ecu[k].slice();
if(!(D.health>0&&D.health<=1))D.health=1;if(!Array.isArray(D.bestSec))D.bestSec=[null,null,null];
let saveT=0;const save=()=>{clearTimeout(saveT);saveT=setTimeout(()=>{try{localStorage.setItem('tracado-v1',JSON.stringify(D))}catch(e){}},250)};
const O=D.opt;

let R=null;try{R=Renderer(cv)}catch(e){console.error(e)}
if(!R){$('#loading').innerHTML='<p>Este aparelho não conseguiu abrir os gráficos 3D (WebGL 2).<br>Atualize o navegador ou tente em outro aparelho.</p>';return}
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();$('#loading').hidden=false;$('#loading').innerHTML='<p>Os gráficos foram interrompidos pelo aparelho.<br>Toque para recarregar.</p>';$('#loading').onclick=()=>location.reload()});

/* ---------- tela, rotação e qualidade ---------- */
let rot=false,uprightOk=false,scale=1,W=0,H=0;
const touch=matchMedia('(pointer:coarse)').matches||'ontouchstart' in window;
const QUAL=[{dpr:1.15,shadow:0,max:7e5},{dpr:1.6,shadow:1536,max:1.35e6},{dpr:2,shadow:2048,max:2.6e6}];
function layout(){if(innerWidth>innerHeight)rot=false;
 root.style.cssText=rot?`width:${innerHeight}px;height:${innerWidth}px;transform:translateX(${innerWidth}px) rotate(90deg)`:'';
 W=root.clientWidth;H=root.clientHeight;root.classList.toggle('portrait',W<H);root.classList.toggle('short',H<430);resize();hudSize();if(screen_==='garage')garage.redraw();hint()}
function resize(){const q=QUAL[O.quality];let r=Math.min(devicePixelRatio||1,q.dpr);r=Math.min(r,Math.sqrt(q.max/Math.max(1,W*H)))*scale;const w=Math.max(2,Math.round(W*r)),h=Math.max(2,Math.round(H*r));if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}}
const loc=e=>rot?[e.clientY,innerWidth-e.clientX]:[e.clientX,e.clientY];
function rectOf(el){let x=0,y=0,n=el;while(n&&n!==root){x+=n.offsetLeft;y+=n.offsetTop;n=n.offsetParent}for(n=el.parentElement;n&&n!==root;n=n.parentElement){x-=n.scrollLeft;y-=n.scrollTop}return{x,y,w:el.offsetWidth,h:el.offsetHeight}}
function hint(){$('#rotate').hidden=!(touch&&screen_==='drive'&&W<H&&!uprightOk)}
function goFull(){try{const p=document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen({navigationUI:'hide'});if(p)p.then(()=>{try{screen.orientation.lock('landscape').catch(()=>{})}catch(e){}}).catch(()=>{})}catch(e){}}
$('#rotYes').onclick=()=>{rot=true;uprightOk=true;layout()};$('#rotNo').onclick=()=>{uprightOk=true;hint()};

/* ---------- carros ---------- */
const mkEnt=(name,paint,stripe,setup,ecu,opts)=>({name,paint,stripe,car:Phys.create(setup,ecu,opts),setup,ps:{i:0,off:0},idx:0,s:0,prog:0,maxLap:-1,lapStart:null,laps:[],trace:[],sec:[],invalid:false,fin:null,vis:{roll:0,pitch:0,heave:0},stuck:0,react:0});
const aidOpts=()=>({abs:O.abs,tc:O.tc,auto:O.auto,steerHelp:O.steerHelp});
function placeAt(e,s,d,speed){const i=Track.wrap(Math.round(s/Track.ds)),x=Track.px[i]+Track.nx[i]*d,y=Track.py[i]+Track.ny[i]*d;e.car.place(x,y,Math.atan2(Track.ty[i],Track.tx[i]),speed,i);e.ps.i=e.idx=i;e.ps.off=0;e.s=i*Track.ds;e.vis.roll=e.vis.pitch=0}
const RIVALS=[['R. Falcão','#c8261c','#f4f1e6'],['M. Quintela','#1546b0','#ffd23f'],['J. Sabiá','#f2b705','#15171b'],['L. Caetano','#e9e7e0','#c8261c'],['T. Brandão','#15171b','#ff6a13']];
let ents=[],player=null,mode='menu',screen_='menu',back='menu',paused=false,time=0,race=null,lights=0,green=0,cam=O.cam,profiles=[];
let prof=Track.profile(10.6,7.6,78);
const stripeFor=c=>['#e9e7e0','#f2b705'].includes(c)?'#15171b':'#ece8da';
function demo(){mode='menu';race=null;lights=0;R.fx.clear();const e=mkEnt('Demo',D.setup.paint,stripeFor(D.setup.paint),D.setup,Phys.ECU0(),{abs:true,tc:true,auto:true,steerHelp:true});e.prof=prof;ents=[e];player=e;placeAt(e,L-260,0,34)}
function startHot(){mode='hot';race=null;lights=0;green=0;time=0;R.fx.clear();player=mkEnt('Você',D.setup.paint,stripeFor(D.setup.paint),D.setup,D.ecu,aidOpts());player.car.health=D.health;ents=[player];placeAt(player,L-95,0,0);player.prog=player.s-L;drive();toast('Cruze a linha para abrir a volta',3)}
function startRace(){mode='race';time=0;R.fx.clear();ents=[];const k=[.72,.82,.92][O.ai];let r=0;
 for(let slot=0;slot<6;slot++){let e;if(slot===3){e=player=mkEnt('Você',D.setup.paint,stripeFor(D.setup.paint),D.setup,D.ecu,aidOpts());e.car.health=D.health}else{const[n,p,s]=RIVALS[r];const ecu=Phys.ECU0();e=mkEnt(n,p,s,Object.assign(Phys.SET0(),{paint:p}),ecu,{abs:true,tc:true,auto:true,steerHelp:true});const kk=k*(1.025-r*.014);e.prof=Track.profile(11.2*kk,8.3*kk,60+22*kk);r++;e.react=.12+Math.random()*.3}
  const backm=7.6+slot*8;placeAt(e,L-backm,slot%2?2.6:-2.6,0);e.prog=e.s-L;ents.push(e)}
 race={t:-1,go:3.4+1+Math.random()*1.4,started:false,over:0,laps:O.laps,beep:0};lights=0;green=0;drive()}
function drive(){screen_='drive';paused=false;camYaw=null;msgT=0;$('#msg').hidden=true;show();accum=0;hint()}
const restart=()=>mode==='race'?startRace():startHot();

/* ---------- telas ---------- */
function show(){for(const id of['menu','garage','opts','pause','results'])$('#'+id).hidden=screen_!==id;const d=screen_==='drive';$('#hud').hidden=!d;$('#ctl').hidden=!d;root.classList.toggle('manual',!O.auto);root.classList.toggle('btnsteer',O.ctl==='buttons');releaseAll();hint();if(d){hudSize();drawMapBase()}}
function menu(){screen_='menu';paused=false;demo();$('#bestMenu').textContent=D.best?'Sua melhor volta: '+fmt(D.best):'Nenhuma volta registrada ainda';show()}
function openGarage(from){back=from;screen_='garage';show();garage.open()}
function openOpts(from){back=from;screen_='opts';renderOpts();show()}
function leaveSub(){if(back==='pause'){screen_='pause';applyLive();show()}else menu()}
function applyLive(){if(player&&mode!=='menu'){Object.assign(player.car.opts,aidOpts());player.car.health=D.health;player.paint=D.setup.paint;player.stripe=stripeFor(D.setup.paint)}root.classList.toggle('manual',!O.auto)}
function pause(){if(screen_!=='drive')return;save();screen_='pause';paused=true;$('#pauseInfo').textContent=mode==='race'?`Corrida, ${race.laps} voltas`:'Volta rápida';show()}
const on=(id,fn)=>$(id).onclick=()=>{Sound.init();fn()};
on('#bHot',()=>{if(touch)goFull();startHot()});on('#bRace',()=>{if(touch)goFull();startRace()});on('#bGar',()=>openGarage('menu'));on('#bOpt',()=>openOpts('menu'));
on('#pGo',()=>drive_resume());on('#pRe',restart);on('#pGar',()=>openGarage('pause'));on('#pOpt',()=>openOpts('pause'));on('#pMenu',menu);
on('#pRot',()=>{rot=!rot;if(innerWidth>innerHeight){rot=false;goFull()}uprightOk=true;layout()});
on('#gBack',leaveSub);on('#oBack',leaveSub);on('#rAgain',startRace);on('#rMenu',menu);
function drive_resume(){screen_='drive';paused=false;show()}
on('#bPause',pause);on('#bCam',nextCam);on('#bReset',resetCar);
function nextCam(){cam=(cam+1)%5;O.cam=cam;camYaw=null;save();toast(['Perseguição','Perseguição distante','Cockpit','Capô','Câmera de TV'][cam],1.4)}
function resetCar(){if(mode==='menu'||!player||(race&&!race.started))return;const n=Track.nearest(player.car.x,player.car.y,player.idx),p=player.prog;placeAt(player,n.i*Track.ds,Track.line[n.i]*.6,0);player.invalid=true;player.s=n.i*Track.ds;toast('Carro recolocado na pista',1.5)}

const garage=Garage($('#garage'),D,{loc,rectOf,audio:()=>Sound.init(),changed(){save();if(player){player.paint=D.setup.paint;player.stripe=stripeFor(D.setup.paint)}}});

function renderOpts(){const tg=(k,l,h)=>`<label class="tg"><input type="checkbox" data-k="${k}" ${O[k]?'checked':''}><span>${l}${h?`<small>${h}</small>`:''}</span></label>`;
const sg=(k,l,items)=>`<div class="row"><b>${l}</b><div class="seg" data-s="${k}">${items.map(([v,t])=>`<button type="button" data-v="${v}" class="${String(O[k])===String(v)?'on':''}">${t}</button>`).join('')}</div></div>`;
$('#optBody').innerHTML=`<div><h3>Ajudas</h3>${tg('abs','ABS','Impede as rodas de travar')}${tg('tc','Controle de tração','Segura a patinada na saída')}${tg('auto','Câmbio automático')}${tg('steerHelp','Ajuda de direção','Contraesterço automático em derrapagens')}
${sg('ctl','Direção',[['slide','Deslizar'],['buttons','Botões']])}<label class="sl"><span><b>Sensibilidade</b></span><input type="range" id="oSens" min="0.6" max="1.7" step="0.1" value="${O.sens}"></label></div>
<div><h3>Pista e imagem</h3>${sg('quality','Gráficos',[[0,'Leve'],[1,'Médio'],[2,'Alto']])}${sg('sky','Clima',[['tarde','Tarde'],['dia','Dia'],['nublado','Nublado']])}${sg('ai','Adversários',[[0,'Fácil'],[1,'Médio'],[2,'Difícil']])}${sg('laps','Voltas',[[2,'2'],[3,'3'],[5,'5']])}
${tg('ghost','Carro fantasma da melhor volta')}<label class="sl"><span><b>Volume</b></span><input type="range" id="oVol" min="0" max="1" step="0.05" value="${O.vol}"></label><button type="button" class="btn ghost" id="oWipe" ${D.best?'':'disabled'}>Apagar melhor volta</button></div>`;
$('#optBody').querySelectorAll('[data-k]').forEach(i=>i.onchange=()=>{O[i.dataset.k]=i.checked;save()});
$('#optBody').querySelectorAll('[data-s]').forEach(s=>s.onclick=e=>{let v=e.target.dataset.v;if(v===undefined)return;const k=s.dataset.s;if(!isNaN(+v))v=+v;O[k]=v;save();if(k==='quality'){scale=1;R.buildWorld(Track,v);resize()}renderOpts()});
$('#oSens').oninput=e=>{O.sens=+e.target.value;save()};$('#oVol').oninput=e=>{O.vol=+e.target.value;Sound.setVol(O.vol);save()};
let sure=false;$('#oWipe').onclick=e=>{if(!sure){sure=true;e.target.textContent='Toque de novo para apagar';return}D.best=null;D.trace=null;D.ghost=null;D.bestSec=[null,null,null];save();renderOpts()}}

/* ---------- controles ---------- */
const inp={steer:0,throttle:0,brake:0},T={steer:0,gas:0,brk:0,l:false,r:false},keys={};
const steerEl=$('#steer'),knob=$('#knob'),peds=$('#pedals'),gas=$('#gas'),brk=$('#brake');
let sp=null;const pp=new Map();
function releaseAll(){sp=null;pp.clear();T.steer=0;T.l=T.r=false;pedalCalc();knob.style.left='50%';knob.style.rotate='0deg';for(const k in keys)keys[k]=false;document.querySelectorAll('.held').forEach(e=>e.classList.remove('held'))}
const capture=(el,e)=>{try{el.setPointerCapture(e.pointerId)}catch(_){}e.preventDefault()};
steerEl.onpointerdown=e=>{capture(steerEl,e);const r=rectOf(steerEl),[x]=loc(e);
 /* o ponto tocado vira o centro, para não dar tranco */
 sp={id:e.pointerId,x0:x}};
steerEl.onpointermove=e=>{if(!sp||sp.id!==e.pointerId)return;const[x]=loc(e),range=Math.min(96,rectOf(steerEl).w*.36)/O.sens;let d=(x-sp.x0)/range;if(Math.abs(d)>1){sp.x0+=(Math.abs(d)-1)*Math.sign(d)*range;d=Math.sign(d)}T.steer=Math.sign(d)*Math.pow(Math.abs(d),1.25);knob.style.left=50+d*34+'%';knob.style.rotate=d*110+'deg'};
steerEl.onpointerup=steerEl.onpointercancel=steerEl.onlostpointercapture=e=>{if(sp&&sp.id===e.pointerId){sp=null;T.steer=0;knob.style.left='50%';knob.style.rotate='0deg'}};
const hold=(el,fn)=>{el.onpointerdown=e=>{capture(el,e);el.classList.add('held');fn(true)};el.onpointerup=el.onpointercancel=el.onlostpointercapture=()=>{el.classList.remove('held');fn(false)}};
hold($('#left'),v=>T.l=v);hold($('#right'),v=>T.r=v);
$('#gup').onpointerdown=e=>{e.preventDefault();gearStep(1)};$('#gdn').onpointerdown=e=>{e.preventDefault();gearStep(-1)};
function gearStep(d){if(!player||mode==='menu'||O.auto)return;const c=player.car;let g=c.gear+d;if(g===0)g+=d;if(g<0&&Math.abs(c.u)>2)return;if(!c.shift(g)&&d<0)toast('Giro alto demais para reduzir',1)}
function pedalCalc(){let g=0,b=0;const rg=rectOf(gas),rb=rectOf(brk),mid=(rb.x+rb.w+rg.x)/2;for(const[,p]of pp){const isGas=p[0]>mid,r=isGas?rg:rb,f=(p[1]-r.y)/Math.max(1,r.h),v=f<.58?1:clamp(1-(f-.58)/.4*.8,.2,1);if(isGas)g=Math.max(g,v);else b=Math.max(b,v)}T.gas=g;T.brk=b;gas.style.setProperty('--v',g);brk.style.setProperty('--v',b)}
peds.onpointerdown=e=>{capture(peds,e);pp.set(e.pointerId,loc(e));pedalCalc()};peds.onpointermove=e=>{if(pp.has(e.pointerId)){pp.set(e.pointerId,loc(e));pedalCalc()}};peds.onpointerup=peds.onpointercancel=peds.onlostpointercapture=e=>{pp.delete(e.pointerId);pedalCalc()};
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k)&&screen_==='drive')e.preventDefault();if(e.repeat)return;keys[k]=true;
 if(screen_==='drive'){Sound.init();if(k==='e'||k==='shift')gearStep(1);if(k==='q'||k==='control')gearStep(-1);if(k==='c')nextCam();if(k==='r')resetCar();if(k==='p'||k==='escape')pause()}else if(screen_==='pause'&&(k==='p'||k==='escape'))drive_resume()});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);addEventListener('blur',releaseAll);
document.addEventListener('contextmenu',e=>e.preventDefault());
let kSteer=0,padPrev=[],autoP=false;
function readInput(dt){if(autoP&&player){Object.assign(inp,Phys.pilot(player.car,Track,player.prof||prof,player.ps));return}const kl=T.l||keys.arrowleft||keys.a,kr=T.r||keys.arrowright||keys.d,tg=(kr?1:0)-(kl?1:0),rate=(tg===0||tg*kSteer<0?5.5:2.7*O.sens)*dt;kSteer+=clamp(tg-kSteer,-rate,rate);
 inp.steer=sp?T.steer:kSteer;inp.throttle=Math.max(T.gas,keys.arrowup||keys.w?1:0);inp.brake=Math.max(T.brk,keys.arrowdown||keys.s||keys[' ']?1:0);
 let pad=null;try{pad=[...(navigator.getGamepads?navigator.getGamepads():[])].find(p=>p&&p.connected)}catch(e){}
 if(pad){const a=pad.axes[0]||0,b=i=>pad.buttons[i]?pad.buttons[i].value:0;if(Math.abs(a)>.08)inp.steer=Math.sign(a)*Math.pow((Math.abs(a)-.08)/.92,1.4);inp.throttle=Math.max(inp.throttle,b(7));inp.brake=Math.max(inp.brake,b(6));
  for(const[i,f]of[[5,()=>gearStep(1)],[4,()=>gearStep(-1)],[3,nextCam],[9,pause]]){const v=b(i)>.5;if(v&&!padPrev[i])f();padPrev[i]=v}}}

/* ---------- simulação ---------- */
let accum=0,tick=0,msgT=0,warnT=0;
function toast(t,d=2,cls=''){const m=$('#msg');m.textContent=t;m.className=cls;m.hidden=false;msgT=d}
function advance(e){const c=e.car,n=Track.nearest(c.x,c.y,e.idx);e.idx=n.i;const s=n.i*Track.ds+n.along;let d=s-e.s;if(d>L/2)d-=L;if(d<-L/2)d+=L;e.s=s;if(Math.abs(d)>40){e.invalid=true;return}e.prog+=d;
 if(e===player&&mode!=='menu'&&c.w.every(w=>Math.abs(w.d)>Track.HW+Track.KW)&&!e.invalid&&e.lapStart!=null){e.invalid=true;if(mode==='hot')toast('Volta anulada: saiu da pista',2,'bad')}
 const lap=Math.floor(e.prog/L);
 if(e.lapStart!=null&&e.maxLap>=0){const el=time-e.lapStart,bin=Math.floor((e.prog-e.maxLap*L)/5);if(bin>=0&&bin<L/5&&e.trace[bin]===undefined)e.trace[bin]=el;
  const sec=Math.floor((e.prog-e.maxLap*L)/(L/3));if(e===player&&sec>e.sec.length&&sec<3){const prevSum=e.sec.reduce((a,b)=>a+b,0);e.sec.push(el-prevSum)}}
 if(lap<=e.maxLap)return;const cross=time-(e.prog-lap*L)/Math.max(4,Math.hypot(c.u,c.v));
 if(mode==='race'&&e.maxLap<0){e.maxLap=lap;return}
 if(e.maxLap>=0&&e.lapStart!=null)completeLap(e,cross-e.lapStart,cross);
 e.maxLap=lap;e.lapStart=cross;e.trace=[];e.sec=[];e.invalid=false;if(e===player)e.rec=[]}
function completeLap(e,t,cross){e.laps.push(t);
 if(e===player&&mode!=='menu'){const sec=[...e.sec,t-e.sec.reduce((a,b)=>a+b,0)];
  if(!e.invalid){if(sec.length===3)sec.forEach((v,i)=>{if(D.bestSec[i]==null||v<D.bestSec[i])D.bestSec[i]=v});e.lastSec=sec;
   if(D.best==null||t<D.best){D.best=t;D.trace=e.trace.slice();D.ghost=e.rec&&e.rec.length>60?e.rec.slice():null;toast('Melhor volta  '+fmt(t),3.5,'good');Sound.beep(880,.12);setTimeout(()=>Sound.beep(1320,.2),130)}else toast('Volta  '+fmt(t),2.5)}
  else toast('Volta  '+fmt(t)+'  (anulada)',2.5,'bad');save()}
 if(race&&e.fin==null&&e.laps.length>=race.laps){e.fin=cross-race.t0;if(e===player){race.over=.001;toast('Bandeirada!',3,'good')}}}
function ranking(){return[...ents].sort((a,b)=>a.fin!=null&&b.fin!=null?a.fin-b.fin:a.fin!=null?-1:b.fin!=null?1:b.prog-a.prog)}
function aiInput(e){const c=e.car,v=Math.hypot(c.u,c.v);let want=0,cap=1e9;const me=Track.nearest(c.x,c.y,e.idx);
 for(const o of ents){if(o===e)continue;const along=o.prog-e.prog,a=((along+L/2)%L+L)%L-L/2;if(a<-4.8||a>24)continue;const lat=o.car.w[0].d-c.w[0].d,od=(o.car.w[0].d+o.car.w[1].d)/2;
  if(Math.abs(lat)<3){const side=od>Track.line[me.i]?-1:1;let target=clamp(od+side*3.1,-Track.HW+1.2,Track.HW-1.2);if(Math.abs(target-od)<2.4)target=clamp(od-side*3.1,-Track.HW+1.2,Track.HW-1.2);want=target-Track.line[Track.wrap(me.i+8)];
   if(a>4.5&&a<12&&Math.abs(lat)<2)cap=Math.min(cap,Math.hypot(o.car.u,o.car.v)+(a-6)*.9)}}
 e.ps.off+=clamp(want-e.ps.off,-.06,.06);const p=Phys.pilot(c,Track,e.prof||prof,e.ps);
 if(v>cap){p.throttle=0;p.brake=Math.max(p.brake,clamp((v-cap)*.15,0,.7))}
 if(v<2.5&&(!race||race.started&&race.t>4)){e.stuck+=.01;if(e.stuck>3.5){const i=me.i;placeAt(e,i*Track.ds,Track.line[i]*.7,6);e.stuck=0}}else e.stuck=0;
 e.inp=p}
/* contato entre carros: dois círculos por carro */
function collide(){for(let i=0;i<ents.length;i++)for(let j=i+1;j<ents.length;j++){const A=ents[i].car,B=ents[j].car;if((A.x-B.x)**2+(A.y-B.y)**2>30)continue;
 for(const a of[1.25,-1.25])for(const b of[1.25,-1.25]){const rax=a*Math.cos(A.h),ray=a*Math.sin(A.h),rbx=b*Math.cos(B.h),rby=b*Math.sin(B.h);const dx=B.x+rbx-A.x-rax,dy=B.y+rby-A.y-ray,d=Math.hypot(dx,dy),pen=1.92-d;if(pen<=0||d<1e-3)continue;const nx=dx/d,ny=dy/d;
  A.x-=nx*pen*.5;A.y-=ny*pen*.5;B.x+=nx*pen*.5;B.y+=ny*pen*.5;
  const vel=C=>{const c=Math.cos(C.h),s=Math.sin(C.h);return[C.u*c-C.v*s,C.u*s+C.v*c]},va=vel(A),vb=vel(B),rel=(vb[0]-B.r*rby-va[0]+A.r*ray)*nx+(vb[1]+B.r*rbx-va[1]-A.r*rax)*ny;if(rel>=0)continue;
  const ca=rax*ny-ray*nx,cb=rbx*ny-rby*nx,J=-1.2*rel/(2/1285+(ca*ca+cb*cb)/1850);
  const apply=(C,v,sg,cr)=>{const x=v[0]+sg*J*nx/1285,y=v[1]+sg*J*ny/1285,c=Math.cos(C.h),s=Math.sin(C.h);C.u=x*c+y*s;C.v=-x*s+y*c;C.r+=sg*J*cr/1850*.6};apply(A,va,-1,ca);apply(B,vb,1,cb);
  const h=-rel*.8;if(h>1){A.hit=Math.max(A.hit,h);B.hit=Math.max(B.hit,h)}}}}
const H1=.001;
function simulate(dt){accum+=dt;let n=Math.floor(accum/H1);accum-=n*H1;n=Math.min(n,50);
 for(let k=0;k<n;k++){time+=H1;tick++;
  if(race){const before=race.t;race.t+=H1;if(!race.started){const l=Math.min(5,Math.max(0,Math.floor(race.t/.8)+1));if(race.t>=0&&l!==lights&&race.t<race.go){lights=l;Sound.beep(440,.16)}
     if(race.t>=race.go){race.started=true;lights=0;green=1;race.t0=time;race.go_=race.t;for(const e of ents){e.lapStart=time;e.wait=e.react}Sound.beep(980,.5)}}else if(green&&race.t-race.go_>3)green=0}
  const held=race&&!race.started;
  for(const e of ents){const me=e===player&&mode!=='menu';
   if(me){/* depois da bandeirada o piloto automático leva o carro */
    if(race&&e.fin!=null){if(tick%10===0)aiInput(e);e.car.step(e.inp||inp,H1,Track)}else e.car.step(held?{steer:inp.steer,throttle:inp.throttle,brake:1,hold:true}:inp,H1,Track)}
   else if(tick%2===0){if(tick%10===0)aiInput(e);let p=e.inp||{steer:0,throttle:0,brake:0};if(held)p={steer:0,throttle:1,brake:1,hold:true};else if(e.wait>0){e.wait-=H1*2;p={steer:0,throttle:1,brake:1,hold:true}}e.car.step(p,H1*2,Track)}}
  if(tick%2===0&&ents.length>1)collide();
  if(tick%10===0){for(const e of ents)advance(e);
   if(player&&mode!=='menu'&&player.lapStart!=null&&tick%50===0&&player.rec&&player.rec.length<9000){const c=player.car;player.rec.push(+c.x.toFixed(2),+c.y.toFixed(2),+c.h.toFixed(3))}}}
 if(race&&race.over){race.over+=dt;if(race.over>3.2){race.over=0;results()}}
 if(player&&mode!=='menu'){const c=player.car;D.health=c.health;warnT-=dt;if(warnT<=0){if(!D.ecu.knockCtl&&c.knock>.5){toast('Detonação! Reduza o avanço ou o turbo',2,'bad');warnT=4}else if(c.egt>995){toast('Escape superaquecendo: enriqueça a mistura',2,'bad');warnT=6}}}}
function results(){screen_='results';paused=true;const r=ranking(),me=r.indexOf(player);save();
 $('#rTitle').textContent=me===0?'Vitória!':`Você chegou em ${me+1}º`;const lead=r[0].fin;
 $('#rBody').innerHTML=r.map((e,i)=>`<tr class="${e===player?'me':''}"><td>${i+1}º</td><td>${e.name}</td><td>${e.fin!=null?(i===0?fmt(e.fin):'+'+br(e.fin-lead,3)):'na pista'}</td><td>${e.laps.length?fmt(Math.min(...e.laps)):'–'}</td></tr>`).join('');show()}

/* ---------- câmeras ---------- */
let camYaw=null,tvList=[],menuT=0,garT=0,eyeS=null;
for(let s=60,k=0;s<L-30;s+=165,k++){const i=Math.round(s/Track.ds),side=Track.curv[i]>.004?-1:Track.curv[i]<-.004?1:(k%2?1:-1),W_=side>0?Track.wl[i]:Track.wr[i],d=side*(W_-1.2);tvList.push({i,p:[Track.px[i]+Track.nx[i]*d,3.4+(k%3),-(Track.py[i]+Track.ny[i]*d)]})}
function bodyM(e){const c=e.car;return M4.chain(M4.tr(c.x,0,-c.y),M4.ry(c.h),M4.tr(0,.42+e.vis.heave,0),M4.rz(e.vis.pitch),M4.rx(e.vis.roll),M4.tr(0,-.42,0))}
const xf=(m,p,w=1)=>[0,1,2].map(i=>m[i]*p[0]+m[4+i]*p[1]+m[8+i]*p[2]+m[12+i]*w);
function camera(dt){const C=view(dt);if(W<H&&mode==='menu'&&screen_!=='garage')C.lift=.42;return C}
function view(dt){const e=player,c=e.car,px=c.x,pz=-c.y,v=Math.hypot(c.u,c.v),aspect=W/H;let m=cam;
 const rough=c.w.reduce((a,w)=>a+(w.surf===1?.5:w.surf>1?1:0),0)*.25*Math.min(1,v/30),shake=()=>(Math.random()-.5)*rough*.07+(c.hit>1?(Math.random()-.5)*.18:0);
 const fovFor=(vf,minH)=>Math.max(vf,2*Math.atan(Math.tan(minH/2)/aspect));
 if(screen_==='garage'){garT+=dt;const a=garT*.22+2.3,gx=18,gz=0,small=aspect<1,dist=small?9.4:8.1,eye=[gx+Math.cos(a)*dist,1.75+(small?.6:0),gz+Math.sin(a)*dist],f=V3.norm(V3.sub([gx,.65,gz],eye)),rt=V3.norm(V3.cross(f,[0,1,0])),shift=small?0:3.5;
  return{eye,at:small?[gx,.6,gz]:V3.add([gx,.55,gz],V3.mul(rt,shift)),up:[0,1,0],fov:fovFor(small?1.0:.72,.9),lift:small?.55:0}}
 if(mode==='menu'){menuT+=dt;const ph=Math.floor(menuT/7)%3;if(ph===0)m=4;else if(ph===1){const a=c.h+2.55+Math.sin(menuT*.3)*.5,dist=6.4,eye=[px+Math.cos(a)*dist,1.25,pz-Math.sin(a)*dist],f=V3.norm(V3.sub([px,.7,pz],eye)),rt=V3.norm(V3.cross(f,[0,1,0]));return{eye,at:V3.add([px,.6,pz],V3.mul(rt,aspect>1?-2:0)),up:[0,1,0],fov:fovFor(.74,.95)}}else m=1}
 if(m===2||m===3){const B=bodyM(e),gx=clamp(c.ax,-12,12),gy=clamp(c.ay,-14,14);const el=m===2?[-.22-gx*.0022,1.105+shake()*.35,-.34+gy*.0016+shake()*.3]:[.92,1.14+shake()*.3,0];
  const look=m===2?[10,-.82+el[1],el[2]+(-c.steer)*1.4]:[10,.5,0];
  return{eye:xf(B,el),at:xf(B,m===2?[look[0],look[1],look[2]]:look),up:xf(B,[0,1,0],0),fov:fovFor(m===2?.98:1.0,1.3),cockpit:m===2,lift:aspect>1?(m===2?.22:.1):.3}}
 if(m===4){let best=tvList[0],bd=1e9;for(const t of tvList){let d=t.i-e.idx;d=((d%N)+N+30)%N;if(d<bd){bd=d;best=t}}const dist=Math.hypot(best.p[0]-px,best.p[2]-pz);return{eye:best.p,at:[px,.6,pz],up:[0,1,0],fov:fovFor(clamp(2*Math.atan(5.2/dist),.17,.85),.3)}}
 let vy=c.h;if(v>5&&c.u>0){vy=c.h+Math.atan2(c.v,c.u)*.6}if(camYaw==null)camYaw=vy;camYaw+=wrapA(vy-camYaw)*Math.min(1,dt*6.5);
 const far=m===1,dist=(far?8.5:5.95)+clamp(c.ax,-13,8)*.035,ht=far?2.9:2.08,cy=Math.cos(camYaw),sy=Math.sin(camYaw);
 return{eye:[px-cy*dist,ht+shake(),pz+sy*dist+shake()],at:[px+cy*2.4,.62,pz-sy*2.4],up:[0,1,0],fov:fovFor(.8+Math.min(.2,v*.0027),1.05),lift:aspect>1?.2:.32}}

/* ---------- efeitos e objetos para desenhar ---------- */
function effects(dt){for(const e of ents){const c=e.car,v=Math.hypot(c.u,c.v),V=e.vis,k=Math.min(1,dt*9);
 V.roll=lerp(V.roll,clamp(c.ay*.0046,-.065,.065),k);V.pitch=lerp(V.pitch,clamp(c.ax*.0030,-.045,.035),k);
 V.heave=c.w.some(w=>w.surf)&&v>4?(Math.random()-.5)*.016*Math.min(1,v/25):v*.0+(-Math.min(.02,v*v*.000004));
 const near=(c.x-player.car.x)**2+(c.y-player.car.y)**2<12000,co=Math.cos(c.h),si=Math.sin(c.h);
 c.w.forEach((w,i)=>{const wx=i<2?1.22:-1.33,wy=(i%2?-.79:.79),x=c.x+wx*co-wy*si,y=c.y+wx*si+wy*co,vl=c.u,slipV=Math.abs(w.om*Phys.R-vl)+Math.abs(c.v+c.r*wx)*.7,hard=w.surf<2&&w.fz>200;
  const a=hard&&(w.slip>1.12)&&slipV>1.6?clamp((w.slip-1)*.45+(slipV-2)*.04,0,.7):0;R.fx.skid(ents.indexOf(e)*4+i,x,-y,a);
  if(!near)return;const vx=c.u*co*.25,vz=-c.u*si*.25;
  if(hard&&slipV>5.5&&w.slip>1.5&&Math.random()<dt*Math.min(34,slipV*2.4))R.fx.puff([x,.22,-y],[vx+(Math.random()-.5)*1.5,.7,vz+(Math.random()-.5)*1.5],[.8,.8,.82],.42,1.1+Math.random()*.7,Math.min(.55,slipV*.032));
  if(w.surf>1&&v>6&&i>1&&Math.random()<dt*Math.min(30,v))R.fx.puff([x,.2,-y],[vx+(Math.random()-.5)*2,.9,vz+(Math.random()-.5)*2],w.surf===3?[.5,.38,.22]:[.25,.2,.1],.5,.9+Math.random()*.6,.5)});
 if(c.health<.75&&Math.random()<dt*20*(1-c.health))R.fx.puff([c.x-2.3*co,.35,-(c.y-2.3*si)],[-co,.8,si],[.2,.2,.22],.4,1.6,.45)}
 R.fx.update(dt)}
const carObj=(e,isP)=>{const c=e.car,V=e.vis;return{x:c.x,y:c.y,h:c.h,roll:V.roll,pitch:V.pitch,heave:V.heave,steer:c.steer,spin:c.w.map(w=>w.spin),paint:e.paint,stripe:e.stripe,wing:e.setup.wing,brake:c.brake>.05?1:0,player:isP}};
function ghostObj(){if(mode!=='hot'||!O.ghost||!D.ghost||player.lapStart==null)return null;const G=D.ghost,f=(time-player.lapStart)/.05,i=Math.floor(f),t=f-i;if(i<0||(i+2)*3>G.length)return null;const a=i*3,b=a+3,x=lerp(G[a],G[b],t),y=lerp(G[a+1],G[b+1],t),h=G[a+2]+wrapA(G[b+2]-G[a+2])*t;
 if(Math.hypot(x-player.car.x,y-player.car.y)<4.2)return null;const sp_=f*.05*140;return{x,y,h,roll:0,pitch:0,heave:0,steer:0,spin:[sp_,sp_,sp_,sp_],paint:'#4fd8e8',wing:5,ghost:true}}

/* ---------- painel ---------- */
const hd=$('#dash'),hm=$('#map'),ht=$('#tyres');let mapBase=null,mapT=null;
function fit(c){const d=Math.min(2,devicePixelRatio||1),w=c.clientWidth,h=c.clientHeight;if(!w)return;c.width=Math.round(w*d);c.height=Math.round(h*d)}
function hudSize(){for(const c of[hd,hm,ht])fit(c);mapBase=null}
function drawMapBase(){if(!hm.width)return;const c=document.createElement('canvas');c.width=hm.width;c.height=hm.height;const g=c.getContext('2d');let a=1e9,b=-1e9,d=1e9,e=-1e9;for(let i=0;i<N;i++){a=Math.min(a,Track.px[i]);b=Math.max(b,Track.px[i]);d=Math.min(d,Track.py[i]);e=Math.max(e,Track.py[i])}
 const s=Math.min((c.width-14)/(b-a),(c.height-14)/(e-d)),ox=(c.width-(b-a)*s)/2,oy=(c.height-(e-d)*s)/2;mapT=(x,y)=>[ox+(x-a)*s,c.height-oy-(y-d)*s];
 g.lineJoin='round';for(const[w,col]of[[c.width*.05,'rgba(0,0,0,.55)'],[c.width*.026,'#f3f1e8']]){g.strokeStyle=col;g.lineWidth=w;g.beginPath();for(let i=0;i<N;i+=3){const p=mapT(Track.px[i],Track.py[i]);i?g.lineTo(...p):g.moveTo(...p)}g.closePath();g.stroke()}
 const p=mapT(Track.px[0],Track.py[0]);g.fillStyle='#e8361c';g.fillRect(p[0]-2,p[1]-c.width*.045,4,c.width*.09);mapBase=c}
function drawDash(){const g=hd.getContext('2d'),w=hd.clientWidth,h=hd.clientHeight;if(!w)return;g.setTransform(hd.width/w,0,0,hd.height/h,0,0);g.clearRect(0,0,w,h);const c=player.car,k=w/250;g.scale(k,k);
 g.fillStyle='rgba(10,12,15,.64)';g.beginPath();g.moveTo(14,0);g.lineTo(236,0);g.lineTo(250,106);g.lineTo(0,106);g.closePath();g.fill();
 const lim=D.ecu.limit,lo=lim*.68,f=clamp((c.rpm-lo)/(lim-220-lo),0,1),flash=c.rpm>lim-190&&(performance.now()%130<65);
 for(let i=0;i<12;i++){const onl=f*12>i+.2;g.fillStyle=flash?'#3b8cff':onl?(i<5?'#2fd27a':i<9?'#ffb100':'#ff3520'):'rgba(255,255,255,.1)';g.fillRect(26+i*16.7,6,13,7)}
 g.fillStyle='rgba(255,255,255,.12)';g.fillRect(24,18,202,3);g.fillStyle=c.rpm>lim-500?'#ff3520':'#f3f1e8';g.fillRect(24,18,202*clamp(c.rpm/lim,0,1),3);
 g.textAlign='center';g.textBaseline='alphabetic';g.fillStyle='#f3f1e8';g.font='58px Disp,Impact,sans-serif';g.fillText(c.gear<0?'R':c.gear,125,78);
 g.font='34px Disp,Impact,sans-serif';g.textAlign='right';g.fillText(Math.round(Math.hypot(c.u,c.v)*3.6),88,60);g.textAlign='left';g.font='22px Disp,Impact,sans-serif';g.fillText(Math.round(c.rpm/10)*10,164,52);
 g.font='700 10px UI,sans-serif';g.fillStyle='#9a9ea6';g.textAlign='right';g.fillText('km/h',88,73);g.textAlign='left';g.fillText('rpm',164,65);
 g.fillStyle='rgba(255,255,255,.12)';g.fillRect(164,72,62,5);g.fillStyle='#4fd8e8';g.fillRect(164,72,62*clamp(c.boost/1.8,0,1),5);g.fillStyle='#9a9ea6';g.fillText(br(Math.max(0,c.boost),2)+' bar',164,89);
 const lamp=(x,t,onl,en)=>{g.fillStyle=onl?'#ffb100':'rgba(255,255,255,.08)';g.fillRect(x,87,30,14);g.fillStyle=onl?'#15120a':en?'#c9ccd2':'#5b606a';g.textAlign='center';g.font='700 10px UI,sans-serif';g.fillText(t,x+15,97.5)};lamp(24,'TC',c.tcOn,c.opts.tc);lamp(58,'ABS',c.absOn,c.opts.abs);
 if(c.health<.99){g.fillStyle=c.health<.7?'#ff3520':'#ffb100';g.textAlign='center';g.fillText('motor '+Math.round(c.health*100)+'%',125,98)}}
function drawTyres(){const g=ht.getContext('2d'),w=ht.clientWidth,h=ht.clientHeight;if(!w)return;g.setTransform(ht.width/w,0,0,ht.height/h,0,0);g.clearRect(0,0,w,h);const c=player.car;
 const col=t=>{const S=[[35,[70,130,255]],[68,[47,210,122]],[102,[47,210,122]],[122,[255,177,0]],[150,[255,53,32]]];if(t<=S[0][0])return`rgb(${S[0][1]})`;for(let i=1;i<S.length;i++)if(t<S[i][0]){const a=S[i-1],b=S[i],f=(t-a[0])/(b[0]-a[0]);return`rgb(${a[1].map((v,k)=>Math.round(lerp(v,b[1][k],f)))})`}return'rgb(255,53,32)'};
 g.font='700 10px UI,sans-serif';g.textAlign='center';
 c.w.forEach((t,i)=>{const x=i%2?38:4,y=i<2?2:44;g.fillStyle=col(t.temp);g.globalAlpha=.9;g.fillRect(x,y,22,36);g.globalAlpha=1;g.strokeStyle=t.slip>1.15?'#fff':'rgba(0,0,0,.5)';g.lineWidth=t.slip>1.15?2.5:1;g.strokeRect(x,y,22,36);g.fillStyle='#0d0f12';g.fillText(Math.round(t.temp)+'°',x+11,y+22)});
 const cx=96,cy=40,r=27;g.fillStyle='rgba(10,12,15,.6)';g.beginPath();g.arc(cx,cy,r+3,0,7);g.fill();g.strokeStyle='rgba(255,255,255,.22)';g.lineWidth=1;for(const q of[r,r/2]){g.beginPath();g.arc(cx,cy,q,0,7);g.stroke()}
 const gx=clamp(c.ay/9.81/1.6,-1,1),gy=clamp(c.ax/9.81/1.6,-1,1);g.fillStyle='#e8361c';g.beginPath();g.arc(cx+gx*r,cy+gy*r,4,0,7);g.fill();g.fillStyle='#f3f1e8';g.fillText(br(Math.hypot(c.ax,c.ay)/9.81,1)+' g',cx,cy+r+13)}
function drawMini(){if(!mapBase)drawMapBase();if(!mapBase)return;const g=hm.getContext('2d');g.clearRect(0,0,hm.width,hm.height);g.drawImage(mapBase,0,0);const r=hm.width*.028;
 for(const e of[...ents].sort(a=>a===player?1:-1)){const p=mapT(e.car.x,e.car.y);g.fillStyle=e===player?'#e8361c':e.paint;g.beginPath();g.arc(p[0],p[1],e===player?r*1.5:r,0,7);g.fill();g.lineWidth=1.5;g.strokeStyle=e===player?'#fff':'#000';g.stroke()}}
const txt=(id,v)=>{const e=$(id);if(e.textContent!==v)e.textContent=v};
function hud(){if(mode==='menu')return;const p=player,el=p.lapStart!=null?time-p.lapStart:null;
 txt('#tLap',mode==='race'?`Volta ${clamp(p.maxLap+1,1,race.laps)} de ${race.laps}`:p.lapStart==null?'Saída dos boxes':`Volta ${p.laps.length+1}`);
 txt('#tCur',fmt(el==null?0:p.fin!=null?p.laps[p.laps.length-1]:el));txt('#tLast',fmt(p.laps.length?p.laps[p.laps.length-1]:null));txt('#tBest',fmt(D.best));
 const dEl=$('#tDelta');let dv=null;if(el!=null&&D.trace&&p.fin==null&&!(mode==='race'&&p.maxLap<1)){const bin=Math.floor((p.prog-p.maxLap*L)/5);if(bin>3&&D.trace[bin]!=null&&p.trace[bin]!=null)dv=p.trace[bin]-D.trace[bin]}
 dEl.hidden=dv==null;if(dv!=null){txt('#tDelta',(dv>=0?'+':'−')+br(Math.abs(dv),2));dEl.className=dv<0?'good':'bad'}
 $('#tCur').classList.toggle('inv',p.invalid&&el!=null);
 [...$('#secs').children].forEach((s,i)=>{const done=p.sec[i]!==undefined?p.sec[i]:p.sec.length===0&&p.lastSec?p.lastSec[i]:null;s.className=done==null?'':D.bestSec[i]!=null&&done<=D.bestSec[i]+.001?'best':D.bestSec[i]!=null&&done<D.bestSec[i]+.35?'near':'slow'});
 const pos=$('#pos');pos.hidden=mode!=='race';if(mode==='race')txt('#pos',`${ranking().indexOf(p)+1}º de ${ents.length}`);
 const li=$('#lights');li.hidden=!(race&&(!race.started||green));[...li.children].forEach((d,i)=>d.className=green?'go':i<lights?'on':'')}

/* ---------- laço principal ---------- */
let last=0,ema=16.7,perfT=0,hudT=0,clock=0,frames=0;
function frame(ts){requestAnimationFrame(frame);const raw=last?ts-last:16.7;last=ts;const dt=Math.min(.05,raw/1000);clock+=dt;frames++;
 if(screen_==='drive')readInput(dt);
 const running=screen_==='drive'||screen_==='menu'||(screen_==='opts'&&back==='menu');
 if(running)simulate(dt);
 if(running){effects(dt);msgT-=dt;if(msgT<=0)$('#msg').hidden=true}
 const dy=screen_==='garage'?garage.tick(Math.min(.3,raw/1000)):null;
 const C=camera(dt),cars=[];
 if(screen_==='garage'){const s=D.setup;cars.push({x:18,y:0,h:0,roll:0,pitch:0,heave:0,steer:.42,spin:[0,0,0,0],paint:s.paint,stripe:stripeFor(s.paint),wing:s.wing,brake:0,player:true})}
 else{for(const e of ents)cars.push(carObj(e,e===player&&mode!=='menu'));const g=ghostObj();if(g)cars.push(g)}
 if(mode==='menu'&&C.cockpit)C.cockpit=false;
 R.render({cam:C,cars,sky:O.sky,time:clock,shadowRes:QUAL[O.quality].shadow,focus:screen_==='garage'?[18,0,0]:[player.car.x,0,-player.car.y],trackLen:L,lights,green});
 for(const e of ents)if(e.car.hit>0){if(e===player&&e.car.hit>1.5&&screen_==='drive'){Sound.crash(e.car.hit);try{navigator.vibrate&&navigator.vibrate(Math.min(120,e.car.hit*14))}catch(_){}}e.car.hit=0}
 if(screen_==='drive'){hudT+=dt;if(hudT>.032){hudT=0;hud();drawDash();drawTyres();drawMini()}}
 const c=player.car,driving=screen_==='drive'&&mode!=='menu';
 if(dy)Sound.update({on:true,rpm:dy.rpm,boost:dy.boost,throttle:1,limit:false,speed:0,skid:0,dirt:0,kerb:false,blow:0,gear:1,cockpit:false,shifting:false});
 else if(driving){let skid=0,dirt=0,kerb=false;for(const w of c.w){if(w.surf<2){if(w.speed>3||Math.abs(w.om*Phys.R)>4)skid=Math.max(skid,clamp(w.slip-1.05,0,1.6))}else dirt+=.25;if(w.surf===1)kerb=true}
  Sound.update({on:true,rpm:c.rpm,boost:c.boost,throttle:c.throttle*c.tcCut,limit:c.limiting,speed:Math.hypot(c.u,c.v),skid,dirt,kerb,blow:c.blow,gear:c.gear,cockpit:cam===2,shifting:c.shiftT>0})}
 else Sound.update({on:false});
 /* resolução dinâmica para manter a fluidez */
 if(raw<200)ema=ema*.95+raw*.05;perfT+=dt;if(perfT>1.6){perfT=0;if(ema>23&&scale>.55){scale=Math.max(.55,scale-.1);resize()}else if(ema<17.4&&scale<1){scale=Math.min(1,scale+.05);resize()}}}
addEventListener('resize',layout);addEventListener('orientationchange',()=>setTimeout(layout,250));
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(screen_==='drive')pause();Sound.suspend()}else{last=0;if(screen_!=='menu')Sound.init()}});
document.addEventListener('pointerdown',()=>Sound.init(),{once:true});
Sound.setVol(O.vol);
setTimeout(()=>{R.buildWorld(Track,O.quality);menu();layout();$('#loading').hidden=true;requestAnimationFrame(frame);
 window.__jogo={D,O,state:()=>({screen:screen_,mode,time,ents,player,race,frames,ema,scale,cam}),startHot,startRace,setCam:v=>{cam=v;camYaw=null},openGarage,openOpts,pause,menu,sim:s=>{for(let i=0;i<s*50;i++){if(screen_==='drive')readInput(.02);if(screen_==='drive'||screen_==='menu')simulate(.02);effects(.02)}},auto(v){autoP=v}}},60);
})();
