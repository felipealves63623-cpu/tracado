/* ===== Jogo: estado, controles, corrida, online, câmeras e painel ===== */
(function main(){
const $=s=>document.querySelector(s),root=$('#root'),cv=$('#gl');
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,wrapA=a=>Math.atan2(Math.sin(a),Math.cos(a));
const br=(v,n=0)=>v.toFixed(n).replace('.',',');
const fmt=t=>{if(t==null||!isFinite(t))return'–:––.–––';const ms=Math.round(t*1000),m=Math.floor(ms/60000),s=(ms%60000)/1000;return m+':'+(s<10?'0':'')+s.toFixed(3)};
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const SITE='https://felipealves63623-cpu.github.io/tracado/';

/* ---------- dados salvos ---------- */
const KEY='tracado-v1';
const D={opt:{abs:true,tc:true,auto:true,steerHelp:true,ctl:'slide',sens:1,quality:1,sky:'tarde',ai:1,laps:3,vol:.8,ghost:true,cam:0,mode:'hot',track:'interlagos',car:'onca',opp:5,name:'',esc:true,damage:true,wear:1,blur:true,wheel:null,dragDist:402.34,tree:'sportsman',dragOpp:1},garage:{},rec:{},career:Career.fix()};
const finite=v=>typeof v==='number'&&isFinite(v);
function fixCar(id,g){g=g&&typeof g==='object'?g:{};const s0=Cars.set0(id),e0=Cars.ecu0(id),s=Object.assign({},s0,g.setup),e=Object.assign({},e0,g.ecu);
 for(const k in s0)if(typeof s0[k]==='number'&&!finite(s[k]))s[k]=s0[k];
 if(!/^#[0-9a-f]{6}$/i.test(s.paint))s.paint=s0.paint;
 for(const k of['boost','ign'])if(!Array.isArray(e[k])||e[k].length!==7||!e[k].every(finite))e[k]=e0[k].slice();
 for(const k of['limit','launch','lambda'])if(!finite(e[k]))e[k]=e0[k];
 if(!Object.prototype.hasOwnProperty.call(Phys.TYRES,s.tyre))s.tyre=s0.tyre;s.fuel=Math.max(5,Math.min(Cars.get(id).tank,s.fuel));
 return{setup:s,ecu:e,health:g.health>0&&g.health<=1?g.health:1,prevRun:Array.isArray(g.prevRun)?g.prevRun:null}}
const gd=id=>D.garage[id]||(D.garage[id]=fixCar(id));
try{const s=JSON.parse(localStorage.getItem(KEY)||'null');if(s){Object.assign(D.opt,s.opt);D.career=Career.fix(s.career);
 if(s.garage){for(const c of Cars.list)if(s.garage[c.id])D.garage[c.id]=fixCar(c.id,s.garage[c.id]);if(s.rec&&typeof s.rec==='object')D.rec=s.rec}
 else{/* progresso da primeira versão (um carro e uma pista) continua valendo */
  if(s.setup||s.ecu)D.garage.onca=fixCar('onca',{setup:s.setup,ecu:s.ecu,health:s.health,prevRun:s.prevRun});
  if(finite(s.best))D.rec['serra:onca']={best:s.best,bestSec:Array.isArray(s.bestSec)?s.bestSec:[null,null,null],trace:s.trace||null,ghost:s.ghost||null}}}}catch(e){}
const O=D.opt;
{const pick=(k,ok,def)=>{if(!ok(O[k]))O[k]=def};
 pick('track',v=>Tracks.has(v),'interlagos');pick('car',v=>Cars.has(v),'onca');pick('sky',v=>Object.prototype.hasOwnProperty.call(SKIES,v),'tarde');pick('mode',v=>v==='hot'||v==='race','hot');
 pick('quality',v=>[0,1,2].includes(v),1);pick('ai',v=>[0,1,2].includes(v),1);pick('laps',v=>v>=1&&v<=10,3);pick('opp',v=>v>=1&&v<=7,5);pick('cam',v=>[0,1,2,3,4].includes(v),0);pick('wear',v=>[0,1,4].includes(v),1);pick('esc',v=>typeof v==='boolean',true);pick('damage',v=>typeof v==='boolean',true);pick('blur',v=>typeof v==='boolean',true);pick('name',v=>typeof v==='string','')}
let saveT=0;
const store=()=>{try{localStorage.setItem(KEY,JSON.stringify(D))}catch(e){/* sem espaço: guarda tudo menos os fantasmas */try{const slim=JSON.parse(JSON.stringify(D));for(const k in slim.rec)slim.rec[k].ghost=null;localStorage.setItem(KEY,JSON.stringify(slim))}catch(_){}}};
const save=()=>{clearTimeout(saveT);saveT=setTimeout(store,250)};

let R=null;try{R=Renderer(cv,O.quality===0)}catch(e){console.error(e)}
if(!R){$('#loading').innerHTML='<p>Este aparelho não conseguiu abrir os gráficos 3D (WebGL 2).<br>Atualize o navegador ou tente em outro aparelho.</p>';return}
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();$('#loading').hidden=false;$('#loading').innerHTML='<p>Os gráficos foram interrompidos pelo aparelho.<br>Toque para recarregar.</p>';$('#loading').onclick=()=>location.reload()});

/* ---------- tela, rotação e qualidade ---------- */
let rot=false,uprightOk=false,scale=1,W=0,H=0,screen_='menu',back='menu';
const touch=matchMedia('(pointer:coarse)').matches||'ontouchstart' in window;
const QUAL=[{dpr:1.15,shadow:0,max:7e5},{dpr:1.6,shadow:1536,max:1.15e6},{dpr:2,shadow:2048,max:2.1e6}];
function layout(){if(innerWidth>innerHeight)rot=false;
 root.style.cssText=rot?`width:${innerHeight}px;height:${innerWidth}px;transform:translateX(${innerWidth}px) rotate(90deg)`:'';root.classList.toggle('rot',rot);
 W=root.clientWidth;H=root.clientHeight;root.classList.toggle('portrait',W<H);root.classList.toggle('short',H<430);resize();hudSize();if(screen_==='garage')garage.redraw();hint()}
function resize(){const q=QUAL[O.quality];let r=Math.min(devicePixelRatio||1,q.dpr);r=Math.min(r,Math.sqrt(q.max/Math.max(1,W*H)))*scale;const w=Math.max(2,Math.round(W*r)),h=Math.max(2,Math.round(H*r));if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}}
const loc=e=>rot?[e.clientY,innerWidth-e.clientX]:[e.clientX,e.clientY];
function rectOf(el){let x=0,y=0,n=el;while(n&&n!==root){x+=n.offsetLeft;y+=n.offsetTop;n=n.offsetParent}for(n=el.parentElement;n&&n!==root;n=n.parentElement){x-=n.scrollLeft;y-=n.scrollTop}return{x,y,w:el.offsetWidth,h:el.offsetHeight}}
function hint(){$('#rotate').hidden=!(touch&&screen_==='drive'&&W<H&&!uprightOk)}
function goFull(){try{const p=document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen({navigationUI:'hide'});if(p)p.then(()=>{try{screen.orientation.lock('landscape').catch(()=>{})}catch(e){}}).catch(()=>{})}catch(e){}}
$('#rotYes').onclick=()=>{rot=true;uprightOk=true;layout()};$('#rotNo').onclick=()=>{uprightOk=true;hint()};

/* ---------- pista em uso ---------- */
let T=null,built='',tvList=[],mapBase=null,mapT=null,loadingFor='';
function tvCams(){tvList=[];for(let s=60,k=0;s<T.length-30;s+=165,k++){const i=T.wrap(Math.round(s/T.ds)),side=T.curv[i]>.004?-1:T.curv[i]<-.004?1:(k%2?1:-1),w_=side>0?T.wl[i]:T.wr[i],d=side*(w_-1.2);tvList.push({i,p:[T.px[i]+T.nx[i]*d,T.z[i]+3.4+(k%3),-(T.py[i]+T.ny[i]*d)]})}}
function applyScene(id,sky){T=Tracks.get(id);T.grip=sky==='chuva'?.76:1;sceneSky=sky;R.buildWorld(T,O.quality);built=id+':'+O.quality;tvCams();mapBase=null}
let sceneSky='tarde';
/* monta a pista (com aviso na tela quando for demorar) e depois chama done */
function loadScene(id,sky,done){if(built===id+':'+O.quality){applyScene(id,sky);done&&done();return}
 const token=loadingFor=id+':'+sky+':'+Math.random();$('#loading').hidden=false;$('#loading').innerHTML='<h2>Montando o autódromo…</h2>';
 setTimeout(()=>{if(token!==loadingFor)return;applyScene(id,sky);done&&done();$('#loading').hidden=true},40)}

/* ---------- carros ---------- */
const stripeFor=c=>['#e9e7e0','#f2b705','#0aa3a3','#ff6a13'].includes(c.toLowerCase())?'#15171b':'#ece8da';
/* online as regras de realismo são iguais para todos: sem danos, consumo e desgaste reais */
let ev=null;/* etapa da carreira em disputa */
const wearRule=()=>mode==='online'?1:mode==='race'&&ev&&ev.wear!=null?ev.wear:O.wear;
const aidOpts=()=>({abs:O.abs,tc:O.tc,auto:O.auto,steerHelp:O.steerHelp,esc:O.esc,damage:mode!=='online'&&O.damage,fuelUse:wearRule(),wearUse:wearRule()});
const BOT_AIDS={abs:true,tc:true,auto:true,steerHelp:true,esc:true,damage:false,fuelUse:0,wearUse:0};
function mkEnt(name,id,setup,ecu,opts,stripe){const spec=Cars.get(id);return{name,id:spec.id,spec,paint:setup.paint,stripe:stripe||stripeFor(setup.paint),car:Phys.create(spec,setup,ecu,opts),setup,ecu,ps:{i:0,off:0},idx:0,s:0,prog:0,maxLap:-1,lapStart:null,laps:[],trace:[],sec:[],invalid:false,fin:null,best:null,stuck:0,react:0,key:'',remote:false,net:null,inp:null}}
const mkMine=()=>{const g=gd(O.car),e=mkEnt('Você',O.car,g.setup,g.ecu,aidOpts());e.car.health=g.health;return e};
const RIVALS=[['R. Falcão','#c8261c','#f4f1e6'],['M. Quintela','#1546b0','#ffd23f'],['J. Sabiá','#f2b705','#15171b'],['L. Caetano','#e9e7e0','#c8261c'],['T. Brandão','#15171b','#ff6a13'],['A. Pimenta','#0aa3a3','#15171b'],['C. Moreira','#7a2bd0','#ffd23f']];
const LEVEL=[.84,.92,.99];
function mkBot(i,carId,level,paint){const[n,p,s]=RIVALS[i],col=paint||p,e=mkEnt(n,carId,Object.assign(Cars.set0(carId),{paint:col,tyre:T.grip<1?'chuva':'medio'}),Cars.ecu0(carId),BOT_AIDS,col===p?s:stripeFor(col));e.prof=e.base=Phys.aiProfile(e.spec,T,LEVEL[level]*(1.012-i*.009));e.rival=i;e.react=.12+Math.random()*.3;return e}
function placeAt(e,s,d,speed){const i=T.wrap(Math.round(s/T.ds)),x=T.px[i]+T.nx[i]*d,y=T.py[i]+T.ny[i]*d;e.car.place(x,y,Math.atan2(T.ty[i],T.tx[i]),speed,i,T);e.ps.i=e.idx=i;e.ps.off=0;e.s=i*T.ds}
const gridPlace=(e,slot)=>{const g=Math.min(2.6,T.HW*.42);placeAt(e,T.length-(7.6+slot*8),slot%2?g:-g,0);e.prog=e.s-T.length};

let ents=[],player=null,mode='menu',paused=false,time=0,race=null,lights=0,green=0,cam=O.cam;
let reel=[];
function reset(){R.fx.clear();ents=[];race=null;drag=null;{const th=$('#results thead');if(th)th.hidden=false}lights=0;green=0;time=0;reel=[]}
function demo(){reset();mode='menu';const g=gd(O.car),e=mkEnt('Demo',O.car,g.setup,Cars.ecu0(O.car),BOT_AIDS);e.prof=Phys.aiProfile(e.spec,T,.93);ents=[e];player=e;placeAt(e,T.length-260,0,Math.min(30,e.prof[T.wrap(T.N-130)]))}
function startHot(){ev=null;loadScene(O.track,O.sky,()=>{reset();mode='hot';player=mkMine();ents=[player];placeAt(player,T.length-110,0,0);player.prog=player.s-T.length;drive();toast('Cruze a linha para abrir a volta',3)})}
function startRace(){const C=ev||{track:O.track,sky:O.sky,car:O.car,opp:O.opp,laps:O.laps,ai:O.ai};loadScene(C.track,C.sky,()=>{reset();mode='race';O.car=C.car;const n=C.opp,mine=Math.ceil(n*.6),paint=gd(C.car).setup.paint;let r=0;
 if(ev){const s=gd(C.car).setup;if(T.grip<1)s.tyre='chuva';else if(s.tyre==='chuva')s.tyre='medio';save()}
 for(let slot=0;slot<=n;slot++){let e;if(slot===mine)e=player=mkMine();else{const clash=RIVALS[r][1]===paint.toLowerCase();e=mkBot(r,C.car,C.ai,clash?'#d6246e':null);r++}gridPlace(e,slot);ents.push(e)}
 /* na resistência todos largam de tanque cheio */
 if(ev&&ev.stops)for(const e of ents){e.car.fuel=e.spec.tank}
 race={t:-1,go:4.4+Math.random()*1.4,started:false,over:0,laps:C.laps,ai:C.ai};drive();if(ev)toast(`${Career.get(ev.series).nome}, etapa ${ev.round+1}: ${T.name}`,3)})}
/* ---------- arrancada ---------- */
let drag=null;const DRAG_PROF={};
function startDrag(){ev=null;loadScene('arrancada',O.sky,()=>{reset();mode='drag';const dist=+O.dragDist||402.34,pistas=[];
 const pv=DRAG_PROF.vai||(DRAG_PROF.vai=new Float32Array(T.N).fill(150));DRAG_PROF.para=DRAG_PROF.para||new Float32Array(T.N).fill(0);
 const raia=(e,lado,bot)=>{placeAt(e,T.length-e.spec.len[0],lado,0);const c=e.car;e.car.w.forEach(w=>{w.temp=e.spec.topt*.9;w.core=e.spec.topt*.8});
  pistas.push({ent:e,lado,bot,idx0:e.idx,sx:c.x+e.spec.len[0]*Math.cos(c.h),sy:c.y+e.spec.len[0]*Math.sin(c.h),tx:Math.cos(c.h),ty:Math.sin(c.h),reacao:bot?Arrancada.reacaoBot(O.ai):0})};
 player=mkMine();ents=[player];raia(player,-3,false);
 if(O.dragOpp){const paint=gd(O.car).setup.paint,b=mkBot(0,O.car,O.ai,RIVALS[0][1]===paint.toLowerCase()?'#d6246e':null);ents.push(b);raia(b,3,true)}
 drag=Arrancada.nova(dist,O.tree,pistas);drag.prev={amb:0,verde:false};drive();
 toast(O.auto?'Segure FREIO + ACELERADOR. Solte o freio no verde!':'Engate a 1ª, segure FREIO + ACELERADOR e solte o freio no verde!',4)})}
/* frente do carro em relação à posição de estágio */
const dragPos=p=>{const c=p.ent.car,L=p.ent.spec.len[0];return(c.x+L*Math.cos(c.h)-p.sx)*p.tx+(c.y+L*Math.sin(c.h)-p.sy)*p.ty};
function dragStep(){const A=drag,me=A.pistas.find(p=>p.ent===player);
 for(const p of A.pistas){const e=p.ent,c=e.car;
  if(p.bot){if(tick%2===0)c.step(Arrancada.piloto(A,p,c,T,DRAG_PROF),H1*2,T);continue}
  if(p.chegou!=null){if(tick%10===0)e.inp=Arrancada.piloto(A,p,c,T,DRAG_PROF);c.step(e.inp||inp,H1,T);continue}
  /* transbrake: o carro fica preso enquanto o freio está apertado (ou sem acelerador); soltar com acelerador larga */
  if(!p.solto&&A.t>=1.4&&inp.throttle>.05&&inp.brake<.3)p.solto=true;
  c.step(p.solto?inp:{steer:inp.steer,throttle:A.t<1.4?Math.min(inp.throttle,.3):inp.throttle,brake:1,hold:true},H1,T)}
 Arrancada.passo(A,H1,dragPos);
 /* sons da árvore */
 const l=Arrancada.luzes(A,me),amb=l.ambar.filter(Boolean).length;if(amb>A.prev.amb)Sound.beep(440,.12);if(l.verde&&!A.prev.verde)Sound.beep(980,.35);A.prev={amb,verde:l.verde};
 if(me.queimou&&!A.avisouQ){A.avisouQ=true;toast('Queimou a largada! Luz vermelha',3,'bad');Sound.beep(220,.5)}
 if(A.acabou&&A.fim>3.2&&!A.mostrou){A.mostrou=true;dragResults()}}
function dragHud(){const A=drag;if(!A)return;const box=$('#tree');box.hidden=false;
 box.innerHTML=A.pistas.map(p=>{const l=Arrancada.luzes(A,p),b=(on,cls)=>`<i class="${cls}${on?' on':''}"></i>`;
  return`<div class="raia"><small>${p.ent===player?'Você':esc(p.ent.name)}</small>${b(l.pre,'pre')}${b(l.stage,'pre')}${l.ambar.map(a=>b(a,'amb')).join('')}${b(l.verde,'ver')}${b(l.vermelho,'red')}</div>`}).join('');
 const me=A.pistas.find(p=>p.ent===player),et=me.saiu!=null?(me.chegou!=null?me.chegou:A.t-me.saiu):null,falta=Math.max(0,A.dist-Math.max(0,me.pos-Arrancada.ROLLOUT));
 $('#dragInfo').hidden=false;$('#dragInfo').innerHTML=`<b>${et==null?'0,000':Arrancada.fmtS(et)}</b> s<span>${me.tr!=null?'TR '+Arrancada.fmtS(me.tr):Arrancada.fase(A)==='alinhando'?'Alinhando…':'Aguarde o verde'}</span><span>${me.chegou!=null?Math.round(me.vel)+' km/h na chegada':'Faltam '+Math.round(falta)+' m'}</span>`}
function dragResults(){const A=drag,ord=Arrancada.resultado(A),me=A.pistas.find(p=>p.ent===player),won=ord[0]===me;screen_='results';paused=true;
 const key='drag:'+A.dist+':'+player.id,r=D.rec[key]||(D.rec[key]={et:null,vel:null,tr:null});let novo='';
 if(!me.queimou&&me.chegou!=null){if(r.et==null||me.chegou<r.et){r.et=me.chegou;r.vel=me.vel;novo='Novo recorde pessoal de TE!'}if(me.tr>=0&&(r.tr==null||me.tr<r.tr))r.tr=me.tr}
 if(won&&A.pistas.length>1&&!me.queimou)award('vitoria');save();
 const outro=A.pistas.find(p=>p!==me),dif=outro&&!me.queimou&&!outro.queimou&&me.chegou!=null&&outro.chegou!=null?Math.abs((me.tr+me.chegou)-(outro.tr+outro.chegou)):null;
 $('#rTitle').textContent=me.queimou?'Queimou a largada':A.pistas.length<2?'Passada de treino':won?'Você venceu!':'Você perdeu';
 const dnome=Arrancada.DIST.find(d=>Math.abs(d.m-A.dist)<.1),col=p=>`<th>${p.ent===player?'Você':esc(p.ent.name)}${p.queimou?' <em class="bad">vermelha</em>':''}</th>`;
 const linha=(nome,f)=>`<tr><td>${nome}</td>${A.pistas.map(p=>`<td>${f(p)}</td>`).join('')}</tr>`;
 const marcas=Arrancada.MARCAS.filter(M=>M.m<=A.dist+.01);
 $('#rBody').innerHTML='';$('#results thead').hidden=true;
 $('#rExtra').innerHTML=`<div class="slip"><p class="lead">${dnome?dnome.nome+' ('+dnome.sub+')':Math.round(A.dist)+' m'} · árvore ${A.arvore.nome} · ${T.name}</p>
  <table><thead><tr><th></th>${A.pistas.map(col).join('')}</tr></thead><tbody>
  ${linha('Tempo de reação (TR)',p=>p.tr==null?'–':(p.tr<0?'−':'')+Arrancada.fmtS(Math.abs(p.tr)))}
  ${marcas.map(M=>linha(M.nome,p=>Arrancada.fmtS(p.marcas[M.m]))).join('')}
  ${linha('<b>Tempo final (TE)</b>',p=>'<b>'+Arrancada.fmtS(p.chegou)+'</b>')}
  ${linha('Velocidade na chegada',p=>p.vel?Math.round(p.vel)+' km/h':'–')}
  ${linha('TR + TE',p=>p.chegou!=null&&p.tr!=null?Arrancada.fmtS(p.tr+p.chegou):'–')}
  </tbody></table>
  ${dif!=null?`<p>Diferença na chegada: <b>${Arrancada.fmtS(dif)} s</b>${won&&outro&&outro.chegou<me.chegou?' (venceu no tempo de reação!)':''}</p>`:''}
  <p>${r.et!=null?`Seu melhor TE com este carro: <b>${Arrancada.fmtS(r.et)} s</b> a ${Math.round(r.vel)} km/h`:''}${r.tr!=null?` · melhor TR ${Arrancada.fmtS(r.tr)}`:''}</p>${novo?`<p class="ok">${novo}</p>`:''}</div>`;
 $('#rAgain').textContent='Correr de novo';$('#rMenu').textContent='Menu principal';$('#rReplay').hidden=reel.length<40;show()}
function startCareer(id,car){const e=Career.event(D.career,id,car);if(!e)return;ev=e;O.car=e.car;save();startRace()}
function drive(){screen_='drive';paused=false;camYaw=camZ=null;msgT=0;$('#msg').hidden=true;show();accum=0;hint();pitBtn();const wet=T.grip<1,rainy=player.setup.tyre==='chuva';
 if(wet&&!rainy)toast('Pista molhada: use pneus de chuva (garagem ou botão Boxes)',3.5,'bad');else if(!wet&&rainy&&mode!=='menu')toast('Você está de pneus de chuva em pista seca',3.5,'bad')}
/* ---------- boxes: o pedido vale na próxima passagem pela linha ---------- */
const PIT=['macio','medio','duro','chuva'];
function pitBtn(){const b=$('#bBox');b.hidden=!player||mode==='menu'||mode==='drag'||!(wearRule()>0||(O.damage&&mode!=='online'));const r=player&&player.pitReq;b.textContent=r?'Boxes: '+Phys.TYRES[r].nome.toLowerCase():'Boxes';b.classList.toggle('on',!!r)}
function pitCycle(){if(!player||mode==='menu'||player.pit)return;player.pitReq=PIT[PIT.indexOf(player.pitReq)+1]||null;pitBtn();toast(player.pitReq?'Vai parar na próxima passagem pela linha, com pneu '+Phys.TYRES[player.pitReq].nome.toLowerCase():'Parada cancelada',2)}
/* o carro freia sozinho, fica parado durante o serviço e volta ao piloto */
function pitStep(e,h){const c=e.car,P=e.pit;if(!P.stopped){if(tick%10===0||!P.inp){e.prof=e.prof||Phys.aiProfile(e.spec,T,.8);/* encosta no lado esquerdo */e.ps.off+=clamp(T.HW-e.spec.wid-.4-T.line[T.wrap(e.idx+8)]-e.ps.off,-.07,.07);P.inp=Phys.pilot(c,T,e.prof,e.ps)}c.step({steer:P.inp.steer,throttle:0,brake:.75},h,T);if(c.u<1.2)P.stopped=true}
 else{c.step({steer:0,throttle:0,brake:1,hold:true},h,T);P.t-=h;if(P.t<=0){c.service(P.comp);e.pit=null;e.pitReq=null;e.pitLap=e.laps.length;if(e===player){pitBtn();award('boxes');toast('Pneus novos, tanque cheio. Vá!',2.5,'good');Sound.beep(1320,.2)}}}}
function award(id){const n=Career.grant(D.career,id);if(!n)return;if(race)(race.fresh||(race.fresh=[])).push(n);if(screen_==='drive')toast('Conquista: '+n,2.5,'good');save()}
/* vácuo: quem anda colado atrás de outro carro encontra menos ar */
function slipstream(){for(const e of ents){if(e.remote)continue;const c=e.car,co=Math.cos(c.h),si=Math.sin(c.h);let best=0;if(c.u>16)for(const o of ents){if(o===e)continue;const dx=o.car.x-c.x,dy=o.car.y-c.y,a=dx*co+dy*si;if(a<3||a>34)continue;const l=Math.abs(dy*co-dx*si);if(l<2.5)best=Math.max(best,(1-Math.max(0,a-8)/26)*(1-l/2.5))}c.draft+=(best-c.draft)*.12}}
const restart=()=>mode==='race'?startRace():mode==='drag'?startDrag():startHot();

/* ---------- telas ---------- */
const SCREENS=['menu','setup','online','garage','opts','pause','results','career','replay'];
function show(){for(const id of SCREENS)$('#'+id).hidden=screen_!==id;const d=screen_==='drive';$('#hud').hidden=!d;$('#ctl').hidden=!d;root.classList.toggle('manual',!O.auto);root.classList.toggle('btnsteer',O.ctl==='buttons');releaseAll();hint();if(d){hudSize()}}
const carName=id=>Cars.get(id).name;
function menu(){leaveRoom();ev=null;screen_='menu';paused=false;show();loadScene(O.track,O.sky,()=>{demo();const r=D.rec[O.track+':'+O.car+(O.sky==='chuva'?':w':'')];
 $('#menuSel').textContent=`${T.name}, ${carName(O.car)}`;$('#bestMenu').textContent=r&&r.best?'Sua melhor volta aqui: '+fmt(r.best):'Nenhuma volta registrada nesta combinação'})}
function openGarage(from){back=from;screen_='garage';show();garage.open()}
function openOpts(from){back=from;screen_='opts';renderOpts();show()}
function leaveSub(){if(back==='pause'){screen_='pause';applyLive();show()}else if(back==='setup')openSetup();else menu()}
function applyLive(){if(player&&mode!=='menu'){Object.assign(player.car.opts,aidOpts());pitBtn();player.car.health=gd(player.id).health;player.paint=player.setup.paint;player.stripe=stripeFor(player.paint)}root.classList.toggle('manual',!O.auto)}
function pause(){if(screen_!=='drive')return;save();screen_='pause';const online=mode==='online';paused=!online;Object.assign(inp,{steer:0,throttle:0,brake:0});
 $('#pauseInfo').textContent=online?'Corrida online: os outros continuam correndo.':mode==='race'?`Corrida em ${T.name}, ${race.laps} voltas`:`Volta rápida em ${T.name}`;
 $('#pRe').hidden=$('#pGar').hidden=online;$('#pReplay').hidden=online||reel.length<40;$('#pMenu').textContent=online?'Sair da sala':'Menu principal';show()}
function drive_resume(){screen_='drive';paused=false;show()}
const on=(id,fn)=>$(id).onclick=()=>{Sound.init();fn()};
on('#bPlay',()=>openSetup());on('#bCareer',()=>openCareer());on('#cBack',()=>careerSel?openCareer():menu());on('#rReplay',()=>openReplay('results'));on('#pReplay',()=>openReplay('pause'));on('#bOnline',()=>openOnline());on('#bGar',()=>openGarage('menu'));on('#bOpt',()=>openOpts('menu'));
on('#pGo',drive_resume);on('#pRe',restart);on('#pGar',()=>openGarage('pause'));on('#pOpt',()=>openOpts('pause'));on('#pMenu',menu);
on('#pRot',()=>{rot=!rot;if(innerWidth>innerHeight){rot=false;goFull()}uprightOk=true;layout()});
on('#gBack',leaveSub);on('#oBack',leaveSub);on('#sBack',menu);on('#sGo',()=>{if(touch)goFull();save();ev=null;O.mode==='race'?startRace():O.mode==='drag'?startDrag():startHot()});
on('#rAgain',()=>{if(mode==='online')backToRoom();else if(ev){if(race.summary.over)openCareer(ev.series);else startCareer(ev.series)}else if(mode==='drag')startDrag();else startRace()});
on('#rMenu',()=>ev&&!race.summary.over?openCareer(ev.series):menu());
on('#bPause',pause);on('#bCam',nextCam);on('#bReset',resetCar);on('#bBox',pitCycle);
function nextCam(){cam=(cam+1)%5;O.cam=cam;camYaw=null;save();toast(['Perseguição','Perseguição distante','Cockpit','Capô','Câmera de TV'][cam],1.4)}
function resetCar(){if(mode==='menu'||!player||(race&&!race.started))return;const n=T.nearest(player.car.x,player.car.y,player.idx);placeAt(player,n.i*T.ds,T.line[n.i]*.6,0);player.invalid=true;toast('Carro recolocado na pista',1.5)}

const garage=Garage($('#garage'),{id:()=>O.car,data:()=>gd(O.car),setCar(id){O.car=id;save();if(mode==='menu')demo()}},
 {loc,rectOf,audio:()=>Sound.init(),changed(){save();if(player&&player.id===O.car){player.paint=player.setup.paint;player.stripe=stripeFor(player.paint)}}});

/* ---------- preparar corrida ---------- */
const seg=(key,label,items,val)=>`<div class="row"><b>${label}</b><div class="seg" data-s="${key}">${items.map(([v,t])=>`<button type="button" data-v="${v}" class="${String(val)===String(v)?'on':''}">${t}</button>`).join('')}</div></div>`;
const segBind=(el,fn)=>el.querySelectorAll('[data-s]').forEach(s=>s.onclick=e=>{let v=e.target.dataset.v;if(v===undefined)return;if(!isNaN(+v))v=+v;fn(s.dataset.s,v)});
const SKY_ITEMS=[['tarde','Tarde'],['dia','Dia'],['nublado','Nublado'],['chuva','Chuva'],['noite','Noite']],AI_ITEMS=[[0,'Fácil'],[1,'Médio'],[2,'Difícil']],LAP_ITEMS=[[2,'2'],[3,'3'],[5,'5'],[8,'8']];
function thumb(c,t){const d=Math.min(2,devicePixelRatio||1),w=c.clientWidth||112,h=c.clientHeight||70;c.width=w*d;c.height=h*d;const g=c.getContext('2d');g.scale(d,d);const[a,b,e,f]=t.box,s=Math.min((w-8)/(b-a),(h-8)/(f-e)),ox=(w-(b-a)*s)/2,oy=(h-(f-e)*s)/2;
 g.strokeStyle='#f5f6f8';g.lineWidth=2.2;g.lineJoin='round';g.beginPath();for(let i=0;i<t.N;i+=4){const x=ox+(t.px[i]-a)*s,y=h-oy-(t.py[i]-e)*s;i?g.lineTo(x,y):g.moveTo(x,y)}g.closePath();g.stroke();g.fillStyle='#e0121d';g.beginPath();g.arc(ox+(t.px[0]-a)*s,h-oy-(t.py[0]-e)*s,3.4,0,7);g.fill()}
function setupDetails(){$('#sOpts').innerHTML=seg('sky','Clima',SKY_ITEMS,O.sky)+(O.mode==='drag'?seg('dragDist','Distância',Arrancada.DIST.map(d=>[d.m,`${d.nome} <small>${d.sub}</small>`]),O.dragDist)+seg('tree','Árvore',Object.entries(Arrancada.ARVORE).map(([k,a])=>[k,a.nome]),O.tree)+seg('dragOpp','Adversário',[[1,'Computador'],[0,'Sozinho (treino)']],O.dragOpp)+(O.dragOpp?seg('ai','Dificuldade',AI_ITEMS,O.ai):'')+'<p class="hint">A arrancada é sempre na Reta Grande, contra o mesmo carro. Segure o FREIO e o ACELERADOR enquanto a árvore acende e solte o freio no verde.</p>':'')+(O.mode==='race'?seg('laps','Voltas',LAP_ITEMS,O.laps)+seg('opp','Adversários',[[1,'1'],[3,'3'],[5,'5'],[7,'7']],O.opp)+seg('ai','Dificuldade',AI_ITEMS,O.ai):'');
 segBind($('#sOpts'),(k,v)=>{O[k]=v;save();setupDetails()});
 $('#sMode').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.v===O.mode));
 $('#sTracks').querySelectorAll('[data-t]').forEach(b=>{b.classList.toggle('on',b.dataset.t===O.track);const r=D.rec[b.dataset.t+':'+O.car+(O.sky==='chuva'?':w':'')];b.querySelector('em').textContent=r&&r.best?fmt(r.best):'sem tempo'});
 $('#sCars').querySelectorAll('[data-c]').forEach(b=>b.classList.toggle('on',b.dataset.c===O.car))}
function openSetup(){ev=null;screen_='setup';
 $('#sTracks').innerHTML=Tracks.list.map(t=>`<button type="button" class="card" data-t="${t.id}"><canvas></canvas><b>${t.name}</b><small>${t.local}</small><small>${br(Tracks.get(t.id).length/1000,2)} km <em></em></small></button>`).join('');
 /* a pista em uso mantém o seu clima enquanto as miniaturas são desenhadas */
 $('#sCars').innerHTML=Cars.list.map(c=>`<button type="button" class="card car" data-c="${c.id}"><i style="background:${gd(c.id).setup.paint}"></i><b>${c.name}</b><small>${c.tipo}</small><small>${carPower(c,gd(c.id).ecu)} cv, ${c.M.toLocaleString('pt-BR')} kg</small><small>Tração ${DRIVE[c.drive]}</small></button>`).join('');
 $('#sTracks').querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{O.track=b.dataset.t;save();setupDetails()});
 $('#sCars').querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{O.car=b.dataset.c;save();setupDetails()});
 $('#sMode').onclick=e=>{const v=e.target.dataset.v;if(v){O.mode=v;save();setupDetails()}};
 setupDetails();show();$('#sTracks').querySelectorAll('[data-t]').forEach(b=>thumb(b.querySelector('canvas'),Tracks.get(b.dataset.t)));
 for(const el of['#sTracks','#sCars']){const s=$(el+' .on');if(s)s.parentElement.scrollLeft=Math.max(0,s.offsetLeft-s.parentElement.offsetLeft-40)}}

/* ---------- opções ---------- */
function renderOpts(){const tg=(k,l,h)=>`<label class="tg"><input type="checkbox" data-k="${k}" ${O[k]?'checked':''}><span>${l}${h?`<small>${h}</small>`:''}</span></label>`;
$('#optBody').innerHTML=`<div><h3>Ajudas</h3>${tg('abs','ABS','Impede as rodas de travar')}${tg('tc','Controle de tração','Segura a patinada na saída')}${tg('esc','Controle de estabilidade','Freia uma roda para o carro não rodar')}${tg('auto','Câmbio automático')}${tg('steerHelp','Ajuda de direção','Contraesterço automático em derrapagens')}
${seg('ctl','Direção',[['slide','Deslizar'],['buttons','Botões']],O.ctl)}<label class="sl"><span><b>Sensibilidade da direção</b></span><input type="range" id="oSens" min="0.6" max="1.7" step="0.1" value="${O.sens}"></label><small>Acelerador e freio são deslizantes: quanto mais alto o dedo, mais força. Soltar volta a zero.</small>
${volOpts()}<h3>Realismo</h3>${tg('damage','Danos nas batidas','Pioram a aerodinâmica, a direção e o motor')}${seg('wear','Consumo e desgaste',[[0,'Desligado'],[1,'Real'],[4,'Rápido']],O.wear)}<small>Combustível pesa no carro e acaba, e o pneu gasta. "Rápido" faz isso 4 vezes mais depressa. O botão Boxes troca pneus, abastece e conserta. Online não há danos.</small></div>
<div><h3>Imagem e som</h3>${seg('quality','Gráficos',[[0,'Leve'],[1,'Médio'],[2,'Alto']],O.quality)}<small>Alto liga sombras distantes e suavização mais forte. Use Leve se o jogo engasgar.</small>
${tg('ghost','Carro fantasma da melhor volta')}${tg('blur','Desfoque de velocidade','Nos gráficos Médio e Alto')}<label class="sl"><span><b>Volume</b></span><input type="range" id="oVol" min="0" max="1" step="0.05" value="${O.vol}"></label><button type="button" class="btn ghost" id="oWipe" ${Object.keys(D.rec).length?'':'disabled'}>Apagar todos os tempos</button>
<p class="credits">Traçados de Interlagos, Spielberg, Norisring, Monza, Spa, Silverstone, Nürburgring, Brands Hatch, Montreal e Zandvoort: TUMFTM racetrack-database (LGPL-3.0), com dados © colaboradores do OpenStreetMap. Jacarepaguá: bacinger/f1-circuits (MIT). Relevo aproximado. Formato e coeficientes do pneu: Project Chrono (BSD-3-Clause, © projectchrono.org). Fotos de asfalto, grama, concreto e céus: Poly Haven (CC0). Carros e cenários originais.</p></div>`;
$('#optBody').querySelectorAll('[data-k]').forEach(i=>i.onchange=()=>{O[i.dataset.k]=i.checked;save()});
segBind($('#optBody'),(k,v)=>{O[k]=v;save();if(k==='quality'){scale=1;resize();loadScene(T.id,sceneSky)}renderOpts()});
$('#oSens').oninput=e=>{O.sens=+e.target.value;save()};volBind();$('#oVol').oninput=e=>{O.vol=+e.target.value;Sound.setVol(O.vol);save()};
let sure=false;$('#oWipe').onclick=e=>{if(!sure){sure=true;e.target.textContent='Toque de novo para apagar';return}D.rec={};save();renderOpts()}}

/* ---------- volante ---------- */
let WC=Volante.config(O.wheel);
const volSave=c=>{WC=Volante.config(c);O.wheel=Object.assign({},WC);save()};
function volOpts(){const s=Volante.estado(),ok=s.ok,cal=!!(WC.map&&WC.map.dir),sl=(id,l,min,max,st,v,txt)=>`<label class="sl"><span><b>${l}</b> <em id="${id}V">${txt}</em></span><input type="range" id="${id}" min="${min}" max="${max}" step="${st}" value="${v}"></label>`;
 const est=ok?`<b>${esc(s.nome||'Volante')}</b> — ${s.fonte==='pc'?(s.ff?'com force feedback':'sem force feedback'):'no navegador, sem force feedback (use o programa de PC para ter força)'}`:(Volante.nativo?'Nenhum volante ligado. Ligue o volante com o Logitech G HUB aberto.':'Nenhum volante ou controle ligado.');
 return `<h3>Volante</h3><p class="vol-est" data-ok="${ok}">${est}</p><p class="vol-est">${cal?'Calibrado.':'Ainda não calibrado: o volante só funciona depois da calibração.'}</p>
<button type="button" class="btn" id="oCal" ${ok?'':'disabled'}>${cal?'Calibrar de novo':'Calibrar volante'}</button>
${sl('oHub','Giro configurado no G HUB',270,1080,90,WC.hub,WC.hub+'°')}${sl('oGiro','Giro para esterçar tudo',180,900,30,WC.giro,WC.giro+'°')}<small>Com 900° no G HUB e 450° aqui, meia volta para cada lado vira as rodas até o fim, como num carro de rua.</small>
${sl('oFor','Força geral',0,1,.05,WC.forca,Math.round(WC.forca*100)+'%')}${sl('oPeso','Peso da direção',0,2,.1,WC.peso,Math.round(WC.peso*100)+'%')}${sl('oPista','Tremor de zebra e terra',0,1,.05,WC.pista,Math.round(WC.pista*100)+'%')}
<label class="tg"><input type="checkbox" id="oInv" ${WC.inverte?'checked':''}><span>Inverter força<small>Ligue se o volante puxar para o lado da curva em vez de voltar ao centro</small></span></label>
<label class="tg"><input type="checkbox" id="oEmb" ${WC.embreagem?'checked':''}><span>Câmbio H só com embreagem<small>Engatar exige pisar na embreagem</small></span></label>`}
function volBind(){const b=$('#oCal');if(b)b.onclick=()=>Volante.calibrar($('#optBody'),renderOpts,volSave);
 for(const[id,k,f]of[['oHub','hub',v=>v+'°'],['oGiro','giro',v=>v+'°'],['oFor','forca',v=>Math.round(v*100)+'%'],['oPeso','peso',v=>Math.round(v*100)+'%'],['oPista','pista',v=>Math.round(v*100)+'%']]){const el=$('#'+id);if(el)el.oninput=e=>{const c=Object.assign({},WC,{[k]:+e.target.value});volSave(c);$('#'+id+'V').textContent=f(+e.target.value)}}
 for(const[id,k]of[['oInv','inverte'],['oEmb','embreagem']]){const el=$('#'+id);if(el)el.onchange=e=>volSave(Object.assign({},WC,{[k]:e.target.checked}))}}
/* a tela de opções acompanha o volante sendo ligado ou desligado */
Volante.ouvir(()=>{if(screen_==='opts'&&!document.querySelector('.vol-cal')){const est=document.querySelector('.vol-est');if(est&&est.dataset.ok!==String(Volante.estado().ok)){renderOpts()}}});

/* ---------- online ---------- */
let net=null,netToken=0,netState='home',netError='',roomDead='',lastSend=0,resultT=0,drawnLobby='';
const myCard=()=>({n:Net.clean(O.name)||'Piloto',car:O.car,paint:gd(O.car).setup.paint});
function openOnline(code){screen_='online';netState=net?'lobby':'home';show();renderOnline(code)}
function leaveRoom(){netToken++;if(net){net.close();net=null}netState='home';roomDead='';if(mode==='online'){mode='menu';race=null}}
function dropRoom(msg){leaveRoom();netError=msg;screen_='online';show();renderOnline();loadScene(T.id,sceneSky,demo)}
async function enterRoom(host,code){const token=++netToken;netState='wait';netError='';renderOnline();const live=()=>token===netToken;
 const handlers={
  roster(){if(!live()||!net)return;if(screen_==='online')renderOnline();preload()},
  go(g){if(live()&&net)startOnline(g)},
  state(t,cars){if(!live())return;for(const a of cars){const e=ents.find(e=>e.remote&&e.key===a[0]);if(e)e.net={T:t,x:a[1],y:a[2],h:a[3],u:a[4],v:a[5],r:a[6],steer:a[7],rpm:a[8],brake:a[9],prog:a[10],fin:a[11],best:a[12],laps:a[13]}}},
  left(k){if(!live())return;const i=ents.findIndex(e=>e.remote&&e.key===k);if(i>=0&&ents[i].fin==null){if(screen_==='drive')toast(ents[i].name+' saiu da corrida',2.5);ents.splice(i,1);R.fx.clear()}},
  hostLeft(){if(!live())return;lost('O anfitrião saiu e a sala foi encerrada.')},
  fail(msg){if(live())lost(msg)}};
 try{const s=await Net.connect({host,code,me:myCard(),cfg:{track:O.track,laps:O.laps,ai:Math.min(O.opp,7),level:O.ai,sky:O.sky},on:handlers});
  if(!live()){s.close();return}net=s;netState='lobby';if(screen_==='online')renderOnline();preload()}
 catch(e){if(!live())return;netState='home';netError=`Não deu para conectar ao servidor. Confira a internet. Dentro do Claude o modo online é bloqueado: abra o jogo em ${SITE}`;if(screen_==='online')renderOnline(code)}}
/* a sala acabou: quem está correndo termina a prova sozinho; fora da corrida, volta para o começo */
function lost(msg){const racing=mode==='online'&&(screen_==='drive'||screen_==='pause'||screen_==='opts');
 if(!racing){dropRoom(msg);return}roomDead=msg;if(net){net.close();net=null}for(let i=ents.length-1;i>=0;i--)if(ents[i].remote&&ents[i].fin==null)ents.splice(i,1);R.fx.clear();toast(msg,4,'bad')}
/* deixa a pista da sala pronta antes da largada */
let preloaded='';
function preload(){if(!net||!net.cfg||mode!=='menu'||screen_!=='online')return;const k=net.cfg.track+':'+net.cfg.sky;if(k===preloaded&&T.id===net.cfg.track&&sceneSky===net.cfg.sky)return;preloaded=k;loadScene(net.cfg.track,net.cfg.sky,demo)}
function hostStart(){if(!net||!net.host)return;const c=net.cfg,me=myCard(),humans=[Object.assign({k:net.id},me),...[...net.peers.values()].slice(0,Net.MAXP-1).map(p=>({k:p.id,n:p.n,car:p.car,paint:p.paint}))];
 humans.sort(()=>Math.random()-.5);const n=Math.min(c.ai,8-humans.length),bots=[];for(let i=0;i<n;i++)bots.push({k:'A'+i,n:RIVALS[i][0],car:me.car,paint:RIVALS[i][1]});
 const half=Math.ceil(n/2);startOnline(net.start([...bots.slice(0,half),...humans,...bots.slice(half)]))}
function startOnline(g){ev=null;const c=g.cfg;$('#loading').hidden=true;loadingFor='';applyScene(c.track,c.sky);reset();mode='online';roomDead='';
 g.grid.forEach((q,slot)=>{let e;if(q.k===net.id){const mine=gd(O.car);e=player=mkMine();e.paint=mine.setup.paint}
  else if(net.host&&/^A/.test(q.k))e=mkBot(+q.k[1],q.car,c.level,q.paint);
  else{e=mkEnt(q.n,q.car,Object.assign(Cars.set0(q.car),{paint:q.paint}),Cars.ecu0(q.car),BOT_AIDS);e.remote=true}
  e.key=q.k;gridPlace(e,slot);ents.push(e)});
 race={online:true,at:g.at,go:g.lights,t:(net.hostNow()-g.at)/1000,started:false,over:0,laps:c.laps,ai:c.level};drive();toast('Prepare-se para a largada',2.5)}
function backToRoom(){if(roomDead||!net){const m=roomDead||'Você saiu da sala.';dropRoom(m);return}if(net.host)net.setPhase('lobby');screen_='online';netState='lobby';show();renderOnline()}
function sendStates(){const now=performance.now();if(!net||!race||!race.online||now-lastSend<50)return;lastSend=now;
 const f=(v,n)=>+(+v).toFixed(n),pack=e=>{const c=e.car;return[e.key,f(c.x,2),f(c.y,2),f(c.h,4),f(c.u,2),f(c.v,2),f(clamp(c.r,-29,29),3),f(c.steer,3),Math.round(c.rpm),c.brake>.05?1:0,f(e.prog,2),e.fin==null?-1:f(e.fin,3),e.laps.length?f(Math.min(...e.laps),3):-1,e.laps.length]};
 net.sendState(ents.filter(e=>!e.remote).map(pack))}
const inviteURL=code=>location.href.split(/[?#]/)[0]+'?sala='+code;
function renderOnline(prefill){const box=$('#nBody'),start=$('#nStart');start.hidden=!(netState==='lobby'&&net&&net.host);
 $('#nBack').textContent=netState==='home'?'‹ Voltar':'‹ Sair da sala';
 if(netState!=='lobby'||!net)drawnLobby='';
 if(netState==='wait'){box.innerHTML='<p class="wait">Conectando…</p>';return}
 if(netState!=='lobby'||!net){box.innerHTML=`<label class="field"><span>Seu apelido na corrida</span><input id="nName" maxlength="14" autocomplete="off" value="${esc(O.name)}" placeholder="Piloto"></label>
  <div class="ncols"><div><h3>Criar uma sala</h3><p>Você escolhe a pista, chama os amigos e dá a largada.</p><button type="button" class="btn" id="nCreate">Criar sala</button></div>
  <div><h3>Entrar numa sala</h3><label class="field"><span>Código de 5 letras e números</span><input id="nCode" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${esc(prefill||'')}"></label><button type="button" class="btn" id="nJoin">Entrar</button></div></div>
  <p id="nErr" role="alert">${esc(netError)}</p><p class="credits">As posições passam por um servidor público e gratuito. Use um apelido e não escreva dados pessoais. A resposta depende da internet de cada um.</p>`;
  $('#nName').oninput=e=>{O.name=e.target.value.slice(0,14);save()};$('#nCode').oninput=e=>e.target.value=e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,'');
  $('#nCreate').onclick=()=>{Sound.init();enterRoom(true)};
  $('#nJoin').onclick=()=>{Sound.init();const code=$('#nCode').value.trim().toUpperCase();if(!Net.validCode(code)){$('#nErr').textContent='Esse código não existe. Ele tem 5 caracteres, como no convite.';return}enterRoom(false,code)};return}
 const c=net.cfg,people=[Object.assign({id:net.id,me:true},net.me),...net.peers.values()],hostId=net.hostId,url=inviteURL(net.code);
 const cfgBox=!c?'<p class="wait">Procurando o anfitrião…</p>':net.host?`<label class="field"><span>Pista</span><select id="nTrack">${Tracks.list.map(t=>`<option value="${t.id}" ${t.id===c.track?'selected':''}>${t.name}</option>`).join('')}</select></label>
  ${seg('sky','Clima',SKY_ITEMS,c.sky)}${seg('laps','Voltas',LAP_ITEMS,c.laps)}${seg('ai','Carros do computador',[[0,'0'],[1,'1'],[3,'3'],[5,'5'],[7,'7']],c.ai)}${seg('level','Dificuldade deles',AI_ITEMS,c.level)}`
  :`<p><b>${esc(Tracks.get(c.track).name)}</b>, ${c.laps} voltas, ${SKIES[c.sky].name.toLowerCase()}${c.ai?`, mais ${c.ai} do computador`:''}.</p><p class="wait">${net.phase==='race'?'Há uma corrida em andamento. Você entra na próxima.':'Esperando o anfitrião dar a largada.'}</p>`;
 const html=`<div class="ncols"><div><p class="codeT">Código da sala</p><p class="code">${esc(net.code)}</p><div class="invite"><input readonly id="nLink" value="${esc(url)}" aria-label="Link do convite"><button type="button" class="btn ghost" id="nCopy">${navigator.share?'Enviar convite':'Copiar convite'}</button></div><p id="nMsg" role="status"></p>
  <ul class="people">${people.map(p=>`<li><i style="background:${p.paint}"></i><b>${esc(p.n)}${p.me?' (você)':''}</b><span>${esc(carName(p.car))}${p.id===hostId?', anfitrião':''}</span></li>`).join('')}</ul>
  <div class="pick"><button type="button" id="nPrev" aria-label="Carro anterior">‹</button><span>Seu carro: <b>${esc(carName(O.car))}</b></span><button type="button" id="nNext" aria-label="Próximo carro">›</button></div></div><div>${cfgBox}</div></div>`;
 /* só redesenha quando algo mudou, para não engolir toques nos botões */
 if(html===drawnLobby)return;drawnLobby=html;box.innerHTML=html;
 const turn=d=>{const n=Cars.list.length,i=Cars.list.findIndex(q=>q.id===O.car);O.car=Cars.list[(i+d+n)%n].id;save();net.setMe(myCard());renderOnline()};
 $('#nPrev').onclick=()=>turn(-1);$('#nNext').onclick=()=>turn(1);
 $('#nCopy').onclick=()=>{const say=t=>{const m=$('#nMsg');if(m)m.textContent=t},manual=()=>{$('#nLink').select();say('Selecione o link e copie.')};
  if(navigator.share)navigator.share({title:'PQP Pisa no Freio Zé',text:'Corra comigo no PQP Pisa no Freio Zé. Sala '+net.code,url}).catch(manual);else if(navigator.clipboard)navigator.clipboard.writeText(url).then(()=>say('Convite copiado.')).catch(manual);else manual()};
 if(net.host&&c){const set=(k,v)=>{net.setCfg(Object.assign({},net.cfg,{[k]:v}));const o={track:'track',sky:'sky',laps:'laps',level:'ai'}[k];if(o)O[o]=v;save();renderOnline();preload()};
  $('#nTrack').onchange=e=>set('track',e.target.value);segBind(box,set)}}
on('#nBack',()=>{if(netState==='home')menu();else{leaveRoom();netError='';openOnline();loadScene(T.id,sceneSky,demo)}});
on('#nStart',()=>{if(touch)goFull();hostStart()});

/* ---------- controles ---------- */
const inp={steer:0,throttle:0,brake:0},In={steer:0,gas:0,brk:0,l:false,r:false},keys={};
const steerEl=$('#steer'),knob=$('#knob'),peds=$('#pedals'),gas=$('#gas'),brk=$('#brake');
let sp=null;const pp=new Map();
function releaseAll(){sp=null;pp.clear();In.steer=0;In.l=In.r=false;pedalCalc();knob.style.left='50%';knob.style.rotate='0deg';for(const k in keys)keys[k]=false;document.querySelectorAll('.held').forEach(e=>e.classList.remove('held'))}
const capture=(el,e)=>{try{el.setPointerCapture(e.pointerId)}catch(_){}e.preventDefault()};
steerEl.onpointerdown=e=>{capture(steerEl,e);const[x]=loc(e);/* o ponto tocado vira o centro, para não dar tranco */sp={id:e.pointerId,x0:x}};
steerEl.onpointermove=e=>{if(!sp||sp.id!==e.pointerId)return;const[x]=loc(e),range=Math.min(96,rectOf(steerEl).w*.36)/O.sens;let d=(x-sp.x0)/range;if(Math.abs(d)>1){sp.x0+=(Math.abs(d)-1)*Math.sign(d)*range;d=Math.sign(d)}In.steer=Math.sign(d)*Math.pow(Math.abs(d),1.25);knob.style.left=50+d*34+'%';knob.style.rotate=d*110+'deg'};
steerEl.onpointerup=steerEl.onpointercancel=steerEl.onlostpointercapture=e=>{if(sp&&sp.id===e.pointerId){sp=null;In.steer=0;knob.style.left='50%';knob.style.rotate='0deg'}};
const hold=(el,fn)=>{el.onpointerdown=e=>{capture(el,e);el.classList.add('held');fn(true)};el.onpointerup=el.onpointercancel=el.onlostpointercapture=()=>{el.classList.remove('held');fn(false)}};
hold($('#left'),v=>In.l=v);hold($('#right'),v=>In.r=v);
$('#gup').onpointerdown=e=>{e.preventDefault();gearStep(1)};$('#gdn').onpointerdown=e=>{e.preventDefault();gearStep(-1)};
function gearStep(d){if(!player||mode==='menu'||O.auto)return;const c=player.car;let g=c.gear+d;if(g===0)g+=d;if(g<0&&Math.abs(c.u)>2)return;if(!c.shift(g)&&d<0)toast('Giro alto demais para reduzir',1)}
/* pedais deslizantes: a altura do dedo dá de 0 a 100 %, com folga embaixo e em cima */
const FOOT=.08,HEAD=.14;
function pedalCalc(){let g=0,b=0;for(const p of pp.values()){const r=rectOf(p.gas?gas:brk),v=clamp((1-FOOT-(p.y-r.y)/Math.max(1,r.h))/(1-FOOT-HEAD),0,1);if(p.gas)g=Math.max(g,v);else b=Math.max(b,v)}
 In.gas=g;In.brk=b;for(const[el,v]of[[gas,g],[brk,b]]){el.style.setProperty('--v',FOOT*(v>0?1:0)+v*(1-FOOT-HEAD));el.firstElementChild.textContent=v>0?Math.round(v*100)+' %':'';el.classList.toggle('full',v>=1)}}
const pedalAt=(e,prev)=>{const[x,y]=loc(e),rg=rectOf(gas),rb=rectOf(brk);let isGas=prev;
 if(prev===undefined)isGas=x>(rb.x+rb.w+rg.x)/2;else if(prev&&x<rb.x+rb.w*.6)isGas=false;else if(!prev&&x>rg.x+rg.w*.4)isGas=true;return{y,gas:isGas}};
peds.onpointerdown=e=>{capture(peds,e);pp.set(e.pointerId,pedalAt(e));pedalCalc()};peds.onpointermove=e=>{const p=pp.get(e.pointerId);if(p){pp.set(e.pointerId,pedalAt(e,p.gas));pedalCalc()}};peds.onpointerup=peds.onpointercancel=peds.onlostpointercapture=e=>{pp.delete(e.pointerId);pedalCalc()};
addEventListener('keydown',e=>{if(/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName))return;const k=e.key.toLowerCase();if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k)&&screen_==='drive')e.preventDefault();if(e.repeat)return;keys[k]=true;
 if(screen_==='drive'){Sound.init();if(k==='e'||k==='shift')gearStep(1);if(k==='q'||k==='control')gearStep(-1);if(k==='c')nextCam();if(k==='r')resetCar();if(k==='b'&&!$('#bBox').hidden)pitCycle();if(k==='p'||k==='escape')pause()}else if(screen_==='pause'&&(k==='p'||k==='escape'))drive_resume();else if(screen_==='replay'&&k==='escape')closeReplay()});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);addEventListener('blur',releaseAll);
document.addEventListener('contextmenu',e=>e.preventDefault());
let kSteer=0,kGas=0,kBrk=0,padPrev=[],autoP=false;
function readInput(dt){if(autoP&&player){player.prof=player.prof||Phys.aiProfile(player.spec,T,.92);Object.assign(inp,Phys.pilot(player.car,T,player.prof,player.ps));return}
 const kl=In.l||keys.arrowleft||keys.a,kr=In.r||keys.arrowright||keys.d,tg=(kr?1:0)-(kl?1:0),rate=(tg===0||tg*kSteer<0?5.5:2.7*O.sens)*dt;kSteer+=clamp(tg-kSteer,-rate,rate);
 /* no teclado os pedais sobem em uma fração de segundo */
 kGas=keys.arrowup||keys.w?Math.min(1,kGas+dt*7):0;kBrk=keys.arrowdown||keys.s||keys[' ']?Math.min(1,kBrk+dt*8):0;
 inp.steer=sp?In.steer:kSteer;inp.throttle=Math.max(In.gas,kGas);inp.brake=Math.max(In.brk,kBrk);
 let pad=null;try{pad=[...(navigator.getGamepads?navigator.getGamepads():[])].find(p=>p&&p.connected)}catch(e){}
 if(pad&&!Volante.ativo()){const a=pad.axes[0]||0,b=i=>pad.buttons[i]?pad.buttons[i].value:0;if(Math.abs(a)>.08)inp.steer=Math.sign(a)*Math.pow((Math.abs(a)-.08)/.92,1.4);inp.throttle=Math.max(inp.throttle,b(7));inp.brake=Math.max(inp.brake,b(6));
  for(const[i,f]of[[5,()=>gearStep(1)],[4,()=>gearStep(-1)],[3,nextCam],[9,pause]]){const v=b(i)>.5;if(v&&!padPrev[i])f();padPrev[i]=v}}
 /* volante calibrado (G920 e outros): direção, pedais, borboletas e câmbio H */
 if(Volante.ativo()){const ev=Volante.aplicar(inp);if(ev){if(ev.subir)gearStep(1);if(ev.descer)gearStep(-1);if(ev.cam)nextCam();if(ev.pausa)pause();
  const c=player&&player.car;if(c&&ev.marcha!=null&&!O.auto&&mode!=='menu'&&c.gear!==ev.marcha&&!(ev.marcha<0&&Math.abs(c.u)>2))c.shift(ev.marcha)}}}

/* ---------- simulação ---------- */
let accum=0,tick=0,msgT=0,warnT=0;
function toast(t,d=2,cls=''){const m=$('#msg');m.textContent=t;m.className=cls;m.hidden=false;msgT=d}
const rkey=()=>T.id+':'+player.id+(T.grip<1?':w':'');
const record=()=>D.rec[rkey()]||null;
function advance(e){const c=e.car,L=T.length,n=T.nearest(c.x,c.y,e.idx);e.idx=n.i;if(mode==='drag'){e.s=n.i*T.ds+n.along;return}const s=n.i*T.ds+n.along;let d=s-e.s;if(d>L/2)d-=L;if(d<-L/2)d+=L;e.s=s;if(Math.abs(d)>40){e.invalid=true;return}e.prog+=d;
 if(e===player&&mode!=='menu'&&c.w.every(w=>Math.abs(w.d)>T.HW+T.KW)&&!e.pit)e.dirty=true;
 if(e===player&&mode!=='menu'&&c.w.every(w=>Math.abs(w.d)>T.HW+T.KW)&&!e.invalid&&e.lapStart!=null){e.invalid=true;if(mode==='hot')toast('Volta anulada: saiu da pista',2,'bad')}
 const lap=Math.floor(e.prog/L);
 if(e.lapStart!=null&&e.maxLap>=0){const el=time-e.lapStart,bin=Math.floor((e.prog-e.maxLap*L)/5);if(bin>=0&&bin<L/5&&e.trace[bin]==null)e.trace[bin]=+el.toFixed(3);
  const sec=Math.floor((e.prog-e.maxLap*L)/(L/3));if(e===player&&sec>e.sec.length&&sec<3){const prevSum=e.sec.reduce((a,b)=>a+b,0);e.sec.push(el-prevSum)}}
 if(lap<=e.maxLap)return;const cross=time-(e.prog-lap*L)/Math.max(4,Math.hypot(c.u,c.v));
 if(race&&e.maxLap<0){e.maxLap=lap;return}
 const full=e.maxLap>=0&&e.lapStart!=null;if(full)completeLap(e,cross-e.lapStart,cross);
 e.maxLap=lap;e.lapStart=cross;e.trace=[];e.sec=[];e.invalid=false;if(e===player){e.rec=[];e.usedMark=e.car.used;
  if(full&&e.pitReq&&!e.pit&&e.fin==null&&mode!=='menu'){e.pit={t:4.5,comp:e.pitReq,stopped:false};e.invalid=true;toast('Parando nos boxes',2)}}
 /* na resistência os rivais também param, no meio da prova */
 else if(full&&e.base&&ev&&ev.stops&&!e.pitted&&e.fin==null&&e.laps.length>=Math.floor(race.laps/2)+e.rival%2){e.pitted=true;e.pit={t:4.5,comp:'medio',stopped:false}}}
function completeLap(e,t,cross){e.laps.push(t);
 if(e===player&&e.usedMark!=null)e.perLap=e.car.used-e.usedMark;
 /* com consumo ligado os rivais também perdem rendimento ao longo da prova */
 if(e.base&&wearRule()>0){const k=1-Math.min(.06,.0016*wearRule()*(e.laps.length-(e.pitLap||0)));e.prof=e.base.map(v=>v*k)}
 if(e===player&&mode!=='menu'){const sec=[...e.sec,t-e.sec.reduce((a,b)=>a+b,0)];
  if(!e.invalid){const k=rkey(),r=D.rec[k]||(D.rec[k]={best:null,bestSec:[null,null,null],trace:null,ghost:null});if(sec.length===3)sec.forEach((v,i)=>{if(r.bestSec[i]==null||v<r.bestSec[i])r.bestSec[i]=v});e.lastSec=sec;
   if(r.best==null||t<r.best){r.best=t;r.trace=e.trace.slice();r.ghost=e.rec&&e.rec.length>60?e.rec.slice():null;toast('Melhor volta  '+fmt(t),3.5,'good');Sound.beep(880,.12);setTimeout(()=>Sound.beep(1320,.2),130)}else toast('Volta  '+fmt(t),2.5)}
  else toast('Volta  '+fmt(t)+'  (anulada)',2.5,'bad');save()}
 /* o tempo final usa o relógio da corrida; online ele é o mesmo para todos */
 if(race&&e.fin==null&&e.laps.length>=race.laps){e.fin=race.t-race.go-(time-cross);if(e===player){race.over=.001;toast('Bandeirada!',3,'good')}}}
function ranking(){return[...ents].sort((a,b)=>a.fin!=null&&b.fin!=null?a.fin-b.fin:a.fin!=null?-1:b.fin!=null?1:b.prog-a.prog)}
function aiInput(e){const c=e.car,L=T.length,v=Math.hypot(c.u,c.v);let want=0,cap=1e9;const me=T.nearest(c.x,c.y,e.idx),lim=T.HW-e.spec.wid-.25;
 for(const o of ents){if(o===e)continue;const along=o.prog-e.prog,a=((along+L/2)%L+L)%L-L/2,reach=e.spec.len[0]+o.spec.len[1];if(a<-reach||a>26)continue;const od=(o.car.w[0].d+o.car.w[1].d)/2,lat=od-(c.w[0].d+c.w[1].d)/2,gap=e.spec.wid+o.spec.wid+1.15;
  if(Math.abs(lat)<gap){const side=od>T.line[me.i]?-1:1;let target=clamp(od+side*gap,-lim,lim);if(Math.abs(target-od)<gap*.77)target=clamp(od-side*gap,-lim,lim);want=target-T.line[T.wrap(me.i+8)];
   if(a>reach&&a<reach+7.5&&Math.abs(lat)<gap*.65)cap=Math.min(cap,Math.hypot(o.car.u,o.car.v)+(a-reach-1.5)*.9)}}
 e.ps.off+=clamp(want-e.ps.off,-.06,.06);const p=Phys.pilot(c,T,e.prof,e.ps);
 if(v>cap){p.throttle=0;p.brake=Math.max(p.brake,clamp((v-cap)*.15,0,.7))}
 if(v<2.5&&(!race||race.started&&race.t>race.go+4)){e.stuck+=.01;if(e.stuck>3.5){const i=me.i;placeAt(e,i*T.ds,T.line[i]*.7,6);e.stuck=0}}else e.stuck=0;
 e.inp=p}
/* carros de outros jogadores: previsão a partir da última posição recebida */
function updateRemote(e,dt){const S=e.net,c=e.car;if(!S)return;const now=net?net.hostNow():S.T,lag=clamp((now-S.T)/1000,0,.45),hm=S.h+S.r*lag/2,vx=S.u*Math.cos(hm)-S.v*Math.sin(hm),vy=S.u*Math.sin(hm)+S.v*Math.cos(hm),px=S.x+vx*lag,py=S.y+vy*lag,ph=S.h+S.r*lag;
 if((c.x-px)**2+(c.y-py)**2>80){c.x=px;c.y=py;c.h=ph}else{const k=Math.min(1,dt*9);c.x+=vx*dt+(px-c.x-vx*dt)*k;c.y+=vy*dt+(py-c.y-vy*dt)*k;c.h+=wrapA(ph-c.h)*k}
 c.u=S.u;c.v=S.v;c.r=S.r;c.steer=S.steer;c.rpm=S.rpm;c.brake=S.brake;
 e.prog=S.prog+(S.fin<0?S.u*lag:0);e.fin=S.fin<0?null:S.fin;e.best=S.best<0?null:S.best;
 const n=T.nearest(c.x,c.y,e.idx),co=Math.cos(c.h),si=Math.sin(c.h),sl=T.slope[n.i];e.idx=c.idx=n.i;c.z=T.zAt(n.i,n.along);c.pitchR=Math.atan(sl*(T.tx[n.i]*co+T.ty[n.i]*si));c.rollR=Math.atan(sl*(-T.tx[n.i]*si+T.ty[n.i]*co));c.sus.ph=clamp(S.u*S.r*.0028,-.05,.05);
 c.w.forEach((w,i)=>{const wx=i<2?e.spec.A:-e.spec.B,wy=(i%2?-.5:.5)*e.spec.TW,q=T.nearest(c.x+wx*co-wy*si,c.y+wx*si+wy*co,w.idx>=0?w.idx:n.i);w.idx=q.i;w.d=q.d;w.along=q.along;w.surf=T.surface(q.i,q.d);w.om=S.u/e.spec.R;w.spin=(w.spin+w.om*dt)%(Math.PI*200);w.slip=0;w.fz=1000})}
/* contato: três círculos por carro; carro de outro jogador não é empurrado aqui */
const circles=s=>{const a=s.len[0]-s.wid,b=-(s.len[1]-s.wid);return[a,(a+b)/2,b]};
function collide(){for(let i=0;i<ents.length;i++)for(let j=i+1;j<ents.length;j++){const EA=ents[i],EB=ents[j];if(EA.remote&&EB.remote)continue;const A=EA.car,B=EB.car,SA=EA.spec,SB=EB.spec,reach=Math.max(...SA.len)+Math.max(...SB.len)+.2;if((A.x-B.x)**2+(A.y-B.y)**2>reach*reach)continue;
 for(const a of circles(SA))for(const b of circles(SB)){const rax=a*Math.cos(A.h),ray=a*Math.sin(A.h),rbx=b*Math.cos(B.h),rby=b*Math.sin(B.h);const dx=B.x+rbx-A.x-rax,dy=B.y+rby-A.y-ray,d=Math.hypot(dx,dy),pen=(SA.wid+SB.wid)*1.03-d;if(pen<=0||d<1e-3)continue;const nx=dx/d,ny=dy/d,both=!EA.remote&&!EB.remote;
  const wa=EA.remote?0:both?SB.M/(SA.M+SB.M):.7,wb=EB.remote?0:both?SA.M/(SA.M+SB.M):.7;A.x-=nx*pen*wa;A.y-=ny*pen*wa;B.x+=nx*pen*wb;B.y+=ny*pen*wb;
  const vel=C=>{const c=Math.cos(C.h),s=Math.sin(C.h);return[C.u*c-C.v*s,C.u*s+C.v*c]},va=vel(A),vb=vel(B),rel=(vb[0]-B.r*rby-va[0]+A.r*ray)*nx+(vb[1]+B.r*rbx-va[1]-A.r*rax)*ny;if(rel>=0)continue;
  const ca=rax*ny-ray*nx,cb=rbx*ny-rby*nx,J=-1.2*rel/(1/SA.M+1/SB.M+ca*ca/SA.IZ+cb*cb/SB.IZ);
  const apply=(C,S,v,sg,cr)=>{const x=v[0]+sg*J*nx/S.M,y=v[1]+sg*J*ny/S.M,c=Math.cos(C.h),s=Math.sin(C.h);C.u=x*c+y*s;C.v=-x*s+y*c;C.r+=sg*J*cr/S.IZ*.6};if(!EA.remote)apply(A,SA,va,-1,ca);if(!EB.remote)apply(B,SB,vb,1,cb);
  const h=-rel*.8;if(h>1){if(h>A.hit&&!EA.remote)A.damage(h,a>0);if(h>B.hit&&!EB.remote)B.damage(h,b>0);A.hit=Math.max(A.hit,h);B.hit=Math.max(B.hit,h)}}}}
const H1=.001;
function simulate(dt){const online=!!(race&&race.online);accum+=dt;let n=Math.floor(accum/H1);accum-=n*H1;n=Math.min(n,online?140:50);
 if(online){if(net)race.t=(net.hostNow()-race.at)/1000-n*H1;for(const e of ents)if(e.remote)updateRemote(e,dt)}
 for(let k=0;k<n;k++){time+=H1;tick++;
  if(race){race.t+=H1;if(!race.started){const l=Math.min(5,Math.max(0,Math.floor(race.t/.8)+1));if(race.t>=0&&l!==lights&&race.t<race.go){lights=l;Sound.beep(440,.16)}
     if(race.t>=race.go){race.started=true;lights=0;green=1;for(const e of ents){e.lapStart=time-(race.t-race.go);e.wait=e.react}Sound.beep(980,.5)}}else if(green&&race.t-race.go>3)green=0}
  if(mode==='drag'&&drag){dragStep();if(tick%10===0){for(const e of ents)advance(e);if(screen_==='drive'&&tick%50===0){reel.push(snapshot());if(reel.length>18000)reel.shift()}}continue}
  const held=race&&!race.started;
  for(const e of ents){if(e.remote)continue;
   if(e===player&&mode!=='menu'){/* depois da bandeirada o piloto automático leva o carro */
    if(race&&e.fin!=null){if(tick%10===0){e.prof=e.prof||Phys.aiProfile(e.spec,T,.8);aiInput(e)}e.car.step(e.inp||inp,H1,T)}else if(e.pit)pitStep(e,H1);else e.car.step(held?{steer:inp.steer,throttle:inp.throttle,brake:1,hold:true}:inp,H1,T)}
   else if(tick%2===0){if(e.pit){pitStep(e,H1*2);continue}if(tick%10===0)aiInput(e);let p=e.inp||{steer:0,throttle:0,brake:0};if(held)p={steer:0,throttle:1,brake:1,hold:true};else if(e.wait>0){e.wait-=H1*2;p={steer:0,throttle:1,brake:1,hold:true}}e.car.step(p,H1*2,T)}}
  if(tick%2===0&&ents.length>1)collide();
  if(tick%10===0){if(ents.length>1)slipstream();for(const e of ents)if(!e.remote)advance(e);
   if(mode!=='menu'&&screen_==='drive'&&!online&&tick%50===0){reel.push(snapshot());if(reel.length>18000)reel.shift()}
   if(player&&mode!=='menu'&&player.lapStart!=null&&tick%50===0&&player.rec&&player.rec.length<12000){const c=player.car;player.rec.push(+c.x.toFixed(2),+c.y.toFixed(2),+c.h.toFixed(3))}}}
 if(race&&race.over){race.over+=dt;if(race.over>3.2){race.over=0;results()}}
 if(player&&mode!=='menu'){const c=player.car;gd(player.id).health=c.health;warnT-=dt;if(warnT<=0){if(!player.ecu.knockCtl&&c.knock>.5){toast('Detonação! Reduza o avanço ou o turbo',2,'bad');warnT=4}else if(c.egt>995){toast('Escape superaquecendo: enriqueça a mistura',2,'bad');warnT=6}}}}
function resultRows(){const r=ranking(),me=r.indexOf(player),lead=r[0].fin;
 $('#rTitle').textContent=me===0?'Vitória!':`Você chegou em ${me+1}º`;
 $('#rBody').innerHTML=r.map((e,i)=>{const lap=e.remote?e.best:e.laps.length?Math.min(...e.laps):null;return`<tr class="${e===player?'me':''}"><td>${i+1}º</td><td>${esc(e===player?'Você':e.name)}</td><td>${e.fin!=null?(i===0||lead==null?fmt(e.fin):'+'+br(e.fin-lead,3)):'na pista'}</td><td>${lap!=null?fmt(lap):'–'}</td></tr>`}).join('')}
const money=v=>'R$ '+v.toLocaleString('pt-BR');
/* placar, prêmios e conquistas: calculados uma vez, na bandeirada */
function score(){if(race.scored)return;race.scored=true;const order=ranking(),won=order[0]===player;
 if(won){award('vitoria');if(!player.dirty)award('limpa');if(sceneSky==='noite')award('noite');if(sceneSky==='chuva')award('chuva');if(race.ai===2)award('dificil')}
 if(ev&&mode==='race'){const c=player.car,hurt=c.dmg.aero*.5+c.dmg.eng*.5+Math.abs(c.dmg.pull)/.045*.2,o=race.summary=Career.finish(D.career,ev,order.map(e=>e===player?'Você':e.name),hurt);
  if(o.over&&o.place===1)award('campeao');if(Career.SERIES.every(s=>D.career.done[s.id]===1))award('lenda')}}
function results(){score();screen_='results';paused=mode!=='online';save();const o=ev&&race.summary;
 $('#rAgain').textContent=mode==='online'?'Voltar à sala':o?(o.over?'Ver carreira':'Próxima etapa'):'Correr de novo';$('#rMenu').textContent=mode==='online'?'Sair para o menu':o&&!o.over?'Voltar à carreira':'Menu principal';
 let h='';if(o){h+=`<p class="prize">Prêmio ${money(o.prize)}${o.bonus?`, bônus do campeonato ${money(o.bonus)}`:''}${o.repair?`, conserto −${money(o.repair)}`:''}. Saldo: ${money(D.career.money)}</p>
  <p><b>${o.over?`${o.series.nome}: você terminou em ${o.place}º`:`${o.series.nome} após ${o.round+1} de ${o.series.rounds.length} etapas`}</b></p><ol class="stand">${o.stand.map(q=>`<li class="${q.n==='Você'?'me':''}"><span>${esc(q.n)}</span><b>${q.p}</b></li>`).join('')}</ol>
  ${o.opened?`<p class="ok">Novo campeonato liberado: ${o.opened.nome}</p>`:''}${o.over&&o.place>3?'<p class="warn">Termine entre os três primeiros para liberar o próximo campeonato.</p>':''}`}
 if(race.fresh)h+=race.fresh.map(n=>`<p class="ok">Conquista: ${n}</p>`).join('');
 $('#rExtra').innerHTML=h;$('#rReplay').hidden=mode==='online'||reel.length<40;resultRows();show()}

/* ---------- carreira ---------- */
let careerSel=null,careerCar=null,careerSure=false;
const SKY_NAME={tarde:'fim de tarde',dia:'meio-dia',nublado:'nublado',chuva:'chuva',noite:'noite'};
function openCareer(sel){if(screen_!=='career')menu();screen_='career';careerSel=sel||null;careerSure=false;show();renderCareer();$('#cBody').scrollTop=0}
function renderCareer(){const C=D.career,box=$('#cBody');$('#cMoney').textContent=money(C.money);
 if(!careerSel){const n=Object.keys(C.ach).length;
  box.innerHTML=`<p class="lead">Vença corridas, ganhe prêmios, compre carros. Um pódio no campeonato libera o seguinte.</p><div class="series">${Career.SERIES.map((s,i)=>{const open=Career.unlocked(C,s.id),p=C.prog[s.id],d=C.done[s.id];
   return`<button type="button" class="serie${open?'':' locked'}${d===1?' champ':''}" data-s="${s.id}"><b>${i+1}. ${s.nome}</b><small>${s.cars.map(carName).join(' ou ')}, ${s.rounds.length>1?s.rounds.length+' etapas':'1 etapa'}</small><em>${!open?'Bloqueado':p?`Em andamento: etapa ${p.round+1}`:d===1?'Campeão':d?`Melhor resultado: ${d}º`:'Disponível'}</em></button>`}).join('')}</div>
  <h3>Conquistas: ${n} de ${Career.ACH.length}</h3><ul class="ach">${Career.ACH.map(([id,t,h])=>`<li class="${C.ach[id]?'got':''}"><b>${t}</b><small>${h}</small></li>`).join('')}</ul>
  <p class="lead">${C.races} corridas na carreira, ${C.wins} vitórias.</p><button type="button" class="btn ghost" id="cReset">${careerSure?'Toque de novo para apagar tudo':'Recomeçar a carreira'}</button>`;
  box.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{careerCar=null;openCareer(b.dataset.s)});
  $('#cReset').onclick=()=>{if(!careerSure){careerSure=true;renderCareer();return}D.career=Career.fix();careerSure=false;save();renderCareer()};return}
 const s=Career.get(careerSel),open=Career.unlocked(C,s.id),p=C.prog[s.id],round=p?p.round:0;
 const mine=s.cars.filter(id=>C.owned.includes(id)),car=p?p.car:mine.includes(careerCar)?careerCar:mine.includes(O.car)?O.car:mine[0];
 const i=Career.SERIES.indexOf(s),why=!open?`Bloqueado: termine "${Career.SERIES[i-1].nome}" entre os três primeiros.`:!car?'Compre um dos carros abaixo para participar.':'';
 box.innerHTML=`<h3>${s.nome}</h3><p class="lead">${s.desc}</p>
 <div class="cgo">${why?`<p class="warn">${why}</p>`:''}<button type="button" class="btn" id="cGo" ${why?'disabled':''}>Correr etapa ${round+1}${car?`, com ${carName(car)}`:''}</button>
 <small>Vitória: ${money(s.prize)} por etapa, mais ${money(s.bonus)} pelo título. Bater custa conserto. A equipe monta pneus de chuva quando a pista está molhada.</small></div>
 <table><tbody>${s.rounds.map((r,k)=>`<tr class="${k===round?'me':k<round?'done':''}"><td>${k+1}</td><td>${Tracks.get(r.track).name}</td><td>${SKY_NAME[r.sky]}</td><td>${r.laps} voltas</td></tr>`).join('')}</tbody></table>
 <h3>Carro</h3><div class="ccars">${s.cars.map(id=>{const own=C.owned.includes(id),c=Cars.get(id),price=Career.PRICE[id];
  return`<div class="${id===car?'on':''}"><b>${c.name}</b><small>${c.tipo}, ${carPower(c,gd(id).ecu)} cv</small>${own?(p?`<small>${id===car?'Inscrito neste campeonato':'Na sua garagem'}</small>`:`<button type="button" class="btn ghost" data-use="${id}">${id===car?'Escolhido':'Escolher'}</button>`):`<button type="button" class="btn" data-buy="${id}" ${C.money<price?'disabled':''}>Comprar por ${money(price)}</button>`}</div>`}).join('')}</div>
 ${p?`<h3>Classificação</h3><ol class="stand">${Career.sortStand(p.pts,Object.keys(p.pts)).map(q=>`<li class="${q.n==='Você'?'me':''}"><span>${esc(q.n)}</span><b>${q.p}</b></li>`).join('')}</ol>`:''}`;
 $('#cGo').onclick=()=>{Sound.init();if(touch)goFull();startCareer(s.id,car)};
 box.querySelectorAll('[data-use]').forEach(b=>b.onclick=()=>{careerCar=b.dataset.use;renderCareer()});
 box.querySelectorAll('[data-buy]').forEach(b=>b.onclick=()=>{if(Career.buy(D.career,b.dataset.buy)){careerCar=b.dataset.buy;if(D.career.owned.length===Cars.list.length)award('colecao');Sound.beep(1100,.14);save();renderCareer()}})}

/* ---------- replay e modo foto ---------- */
const REC=18,CAMS=[[4,'TV'],[0,'Perseguição'],[2,'Cockpit'],[3,'Capô'],[5,'Livre']];
function snapshot(){const a=new Float32Array(ents.length*REC);ents.forEach((e,j)=>{const c=e.car;a.set([c.x,c.y,c.z,c.h,c.pitchR,c.rollR,c.sus.ph,c.sus.th,c.sus.z,c.steer,c.w[0].spin,c.w[2].spin,c.brake,c.rpm,c.u,c.v,e.idx,c.throttle],j*REC)});return a}
function putState(j,a,b,t){const e=ents[j],c=e.car,o=j*REC,L=k=>a[o+k]+(b[o+k]-a[o+k])*t,A=k=>a[o+k]+wrapA(b[o+k]-a[o+k])*t,spin=k=>Math.abs(b[o+k]-a[o+k])>200?a[o+k]:L(k);
 c.x=L(0);c.y=L(1);c.z=L(2);c.h=A(3);c.pitchR=L(4);c.rollR=L(5);c.sus.ph=L(6);c.sus.th=L(7);c.sus.z=L(8);c.steer=L(9);c.w[0].spin=c.w[1].spin=spin(10);c.w[2].spin=c.w[3].spin=spin(11);c.brake=a[o+12];c.rpm=L(13);c.u=L(14);c.v=L(15);e.idx=a[o+16];c.throttle=L(17)}
let rp=null;
function openReplay(from){if(reel.length<40||!player)return;R.fx.clear();
 rp={from,t:0,play:true,speed:1,cam:4,me:player,who:ents.indexOf(player),az:2.5,el:.22,dist:player.spec.cam.d*1.15,photo:false,keep:snapshot(),len:(reel.length-1)/20};
 /* de dentro da pausa o replay começa pelos últimos 30 segundos */
 if(from==='pause')rp.t=Math.max(0,rp.len-30);screen_='replay';paused=true;lights=0;green=0;camYaw=camZ=null;show();replayBar()}
function closeReplay(){const keep=rp.keep;ents.forEach((e,j)=>putState(j,keep,keep,0));player=rp.me;screen_=rp.from;rp=null;camYaw=camZ=null;R.fx.clear();show()}
function replayTick(dt){if(rp.play&&!rp.photo){rp.t+=dt*rp.speed;if(rp.t>=rp.len)rp.t=rp.from==='pause'?Math.max(0,rp.len-30):0}
 const f=rp.t*20,i=Math.min(reel.length-2,Math.floor(f)),k=clamp(f-i,0,1),a=reel[i],b=reel[i+1];ents.forEach((e,j)=>{if((j+1)*REC<=a.length&&(j+1)*REC<=b.length)putState(j,a,b,k)});
 if(document.activeElement!==$('#vTime'))$('#vTime').value=Math.round(rp.t/rp.len*1000)}
function replayBar(){$('#vBar').hidden=rp.photo;$('#vHint').hidden=!rp.photo&&rp.cam!==5;
 $('#vHint').textContent=rp.photo?'Arraste para girar, use dois dedos para aproximar. Tire um print e toque uma vez para voltar.':'Arraste para girar a câmera.';
 txt('#vPlay',rp.play?'Pausar':'Continuar');txt('#vCam','Câmera: '+CAMS.find(c=>c[0]===rp.cam)[1]);txt('#vWho',ents[rp.who]===rp.me?'Seu carro':ents[rp.who].name);txt('#vSpeed',String(rp.speed).replace('.',',')+'×');
 clearTimeout(rp.hintT);if(rp.photo)rp.hintT=setTimeout(()=>{if(rp&&rp.photo)$('#vHint').hidden=true},3500)}
const vdo=(id,fn)=>on(id,()=>{if(!rp)return;fn();if(rp)replayBar()});
vdo('#vExit',closeReplay);vdo('#vPlay',()=>rp.play=!rp.play);
vdo('#vCam',()=>{const i=CAMS.findIndex(c=>c[0]===rp.cam);rp.cam=CAMS[(i+1)%CAMS.length][0];camYaw=null});
vdo('#vWho',()=>{rp.who=(rp.who+1)%ents.length;player=ents[rp.who];camYaw=camZ=null});
vdo('#vSpeed',()=>rp.speed=rp.speed===1?2:rp.speed===2?.25:rp.speed===.25?.5:1);
vdo('#vPhoto',()=>{rp.photo=true;if(rp.cam!==5)rp.cam=5});
$('#vTime').oninput=e=>{if(rp)rp.t=+e.target.value/1000*rp.len};$('#vTime').onchange=e=>e.target.blur();
{const area=$('#vArea'),pts=new Map();let moved=0,spread=0;
 const gap=()=>{const[a,b]=[...pts.values()];return Math.hypot(a[0]-b[0],a[1]-b[1])};
 area.onpointerdown=e=>{capture(area,e);pts.set(e.pointerId,loc(e));if(pts.size===1)moved=0;if(pts.size===2){spread=gap();moved=99}};
 area.onpointermove=e=>{const p=pts.get(e.pointerId);if(!p||!rp)return;const q=loc(e),dx=q[0]-p[0],dy=q[1]-p[1];pts.set(e.pointerId,q);moved+=Math.abs(dx)+Math.abs(dy);
  if(pts.size===2){const g=gap();if(g>8&&spread>8){rp.dist=clamp(rp.dist*spread/g,2.6,34)}spread=g}else if(moved>6){if(rp.cam!==5){rp.cam=5;replayBar()}rp.az+=dx*.009;rp.el=clamp(rp.el+dy*.006,-.04,1.35)}};
 area.onpointerup=area.onpointercancel=e=>{const had=pts.delete(e.pointerId);if(had&&!pts.size&&moved<=6&&rp&&rp.photo){rp.photo=false;replayBar()}};
 area.onwheel=e=>{if(rp){rp.dist=clamp(rp.dist*(e.deltaY>0?1.1:.9),2.6,34);e.preventDefault()}}}

/* ---------- câmeras ---------- */
let camYaw=null,camZ=null,menuT=0,garT=0,garHold=null;
const poseOf=(e,isP)=>{const c=e.car,s=c.sus;return{m:e.id,x:c.x,y:c.y,z:c.z,h:c.h,rp:c.pitchR,rr:c.rollR,roll:clamp(s.ph*1.3,-.09,.09),pitch:clamp(-s.th*1.3,-.07,.07),heave:clamp(s.z*1.2,-.08,.08),steer:c.steer,spin:c.w.map(w=>w.spin),paint:e.paint,stripe:e.stripe,wing:e.setup.wing,brake:c.brake>.05?1:0,player:isP}};
function bodyM(e){const p=poseOf(e),h=e.spec.H;return M4.chain(M4.tr(p.x,p.z,-p.y),M4.ry(p.h),M4.rz(p.rp),M4.rx(p.rr),M4.tr(0,h+p.heave,0),M4.rz(p.pitch),M4.rx(p.roll),M4.tr(0,-h,0))}
const xf=(m,p,w=1)=>[0,1,2].map(i=>m[i]*p[0]+m[4+i]*p[1]+m[8+i]*p[2]+m[12+i]*w);
function showroom(){const i=T.wrap(T.N-Math.round(38/T.ds)),s=gd(O.car).setup;return{m:O.car,x:T.px[i],y:T.py[i],z:T.z[i],h:Math.atan2(T.ty[i],T.tx[i]),rp:Math.atan(T.slope[i]),rr:0,roll:0,pitch:0,heave:0,steer:.42,spin:[0,0,0,0],paint:s.paint,stripe:stripeFor(s.paint),wing:s.wing,brake:0,player:true}}
function camera(dt){const C=view(dt);if(W<H&&(mode==='menu'||screen_==='online')&&screen_!=='garage')C.lift=.42;return C}
function view(dt){const e=player,c=e.car,S=e.spec,px=c.x,pz=-c.y,v=Math.hypot(c.u,c.v),aspect=W/H,cine=mode==='menu'||screen_==='online';let m=rp?rp.cam:cam;
 const rough=c.w.reduce((a,w)=>a+(w.surf===1?.5:w.surf>1?1:0),0)*.25*Math.min(1,v/30),shake=()=>(Math.random()-.5)*rough*.07+(c.hit>1?(Math.random()-.5)*.18:0);
 const fovFor=(vf,minH)=>Math.max(vf,2*Math.atan(Math.tan(minH/2)/aspect));
 if(screen_==='garage'){garT=garHold??garT+dt;const g=showroom(),sp_=Cars.get(g.m),big=Math.max(.96,(sp_.len[0]+sp_.len[1])/4.4),a=garT*.22+2.3-g.h,small=aspect<1,dist=(small?9.4:8.1)*big,gx=g.x,gz=-g.y,eye=[gx+Math.cos(a)*dist,g.z+(1.75+(small?.6:0))*big,gz+Math.sin(a)*dist],f=V3.norm(V3.sub([gx,g.z+.65,gz],eye)),rt=V3.norm(V3.cross(f,[0,1,0])),shift=small?0:3*big;
  /* a câmera gira em volta do carro sem atravessar muros e prédios */
  const q=T.nearest(eye[0],-eye[2],T.wrap(T.N-Math.round(38/T.ds))),lim=Math.max(2,(q.d>0?T.wl[q.i]:T.wr[q.i])-1.1);if(Math.abs(q.d)>lim){const back_=Math.abs(q.d)-lim,s_=Math.sign(q.d);eye[0]-=T.nx[q.i]*s_*back_;eye[2]+=T.ny[q.i]*s_*back_;eye[1]+=back_*.35}
  return{eye,at:small?[gx,g.z+.6,gz]:V3.add([gx,g.z+.55*big,gz],V3.mul(rt,shift)),up:[0,1,0],fov:fovFor(small?1.0:.72,.9),lift:small?.55:0}}
 if(cine){menuT+=dt;const ph=Math.floor(menuT/7)%3;if(ph===0)m=4;else if(ph===1){const a=c.h+2.55+Math.sin(menuT*.3)*.5,dist=S.cam.d*1.08,eye=[px+Math.cos(a)*dist,c.z+1.25,pz-Math.sin(a)*dist];const q=T.nearest(eye[0],-eye[2],e.idx);eye[1]=Math.max(eye[1],T.zAt(q.i,q.along)+.8);const f=V3.norm(V3.sub([px,c.z+.7,pz],eye)),rt=V3.norm(V3.cross(f,[0,1,0]));return{eye,at:V3.add([px,c.z+.6,pz],V3.mul(rt,aspect>1?-2:0)),up:[0,1,0],fov:fovFor(.74,.95)}}else m=1}
 if(m===5){const a=rp.az-c.h,ce=Math.cos(rp.el),d=rp.dist,eye=[px+Math.cos(a)*ce*d,c.z+.65+Math.sin(rp.el)*d,pz+Math.sin(a)*ce*d],q=T.nearest(eye[0],-eye[2],e.idx);eye[1]=Math.max(eye[1],T.zAt(q.i,q.along)+.25);return{eye,at:[px,c.z+.62,pz],up:[0,1,0],fov:fovFor(.66,.85)}}
 if(m===2||m===3){const B=bodyM(e),gx=clamp(c.ax,-12,12),gy=clamp(c.ay,-14,14),E=S.cam.eye;
  const el=m===2?[E[0]-gx*.0022,E[1]+shake()*.35,E[2]+(E[2]?gy*.0016:gy*.001)+shake()*.3]:[S.cam.hood[0],S.cam.hood[1]+shake()*.3,0];
  const look=m===2?[el[0]+10.2,el[1]-.82-Math.max(0,E[1]-1.15)*.5,el[2]-c.steer*1.4]:[el[0]+10,el[1]-.64-Math.max(0,el[1]-1.15)*.5,0];
  return{eye:xf(B,el),at:xf(B,look),up:xf(B,[0,1,0],0),fov:fovFor(m===2?.98:1.0,1.3),cockpit:m===2,lift:aspect>1?(m===2?.22:.1):.3}}
 if(m===4){let best=tvList[0],bd=1e9;for(const t of tvList){let d=t.i-e.idx;d=((d%T.N)+T.N+30)%T.N;if(d<bd){bd=d;best=t}}const dist=Math.hypot(best.p[0]-px,best.p[1]-c.z,best.p[2]-pz);return{eye:best.p,at:[px,c.z+.6,pz],up:[0,1,0],fov:fovFor(clamp(2*Math.atan(S.cam.d*.87/dist),.17,.85),.3)}}
 let vy=c.h;if(v>5&&c.u>0)vy=c.h+Math.atan2(c.v,c.u)*.6;if(camYaw==null)camYaw=vy;camYaw+=wrapA(vy-camYaw)*Math.min(1,dt*6.5);
 if(camZ==null||Math.abs(camZ-c.z)>6)camZ=c.z;camZ+=(c.z-camZ)*Math.min(1,dt*14);
 const far=m===1,dist=S.cam.d*(far?1.43:1)+clamp(c.ax,-13,8)*.035,ht=S.cam.h*(far?1.4:1),cy=Math.cos(camYaw),sy=Math.sin(camYaw),ex=px-cy*dist,ez=pz+sy*dist,q=T.nearest(ex,-ez,e.idx),floor=T.zAt(q.i,q.along);
 return{eye:[ex,Math.max(camZ+ht-c.pitchR*dist*.7,floor+1)+shake(),ez+shake()],at:[px+cy*2.4,camZ+.62+c.pitchR*2.4,pz-sy*2.4],up:[0,1,0],fov:fovFor(.8+Math.min(.2,v*.0027),1.05),lift:aspect>1?.2:.32}}

/* ---------- efeitos e fantasma ---------- */
function effects(dt){const wet=T.grip<1;ents.forEach((e,n_)=>{const c=e.car,S=e.spec,v=Math.hypot(c.u,c.v),near=(c.x-player.car.x)**2+(c.y-player.car.y)**2<12000,co=Math.cos(c.h),si=Math.sin(c.h),vx=c.u*co*.25,vz=-c.u*si*.25,rnd=k=>(Math.random()-.5)*k;
 c.w.forEach((w,i)=>{const wx=i<2?S.A:-S.B,wy=(i%2?-.5:.5)*S.TW,x=c.x+wx*co-wy*si,y=c.y+wx*si+wy*co,slipV=Math.abs(w.om*S.R-c.u)+Math.abs(c.v+c.r*wx)*.7,hard=w.surf<2&&w.fz>200,h=w.idx>=0?T.zAt(w.idx,w.along):c.z;
  if(!e.remote)R.fx.skid(n_*4+i,x,h,-y,hard&&w.slip>1.12&&slipV>1.6?clamp((w.slip-1)*.45+(slipV-2)*.04,0,.7)*(wet?.25:1):0);
  if(!near)return;
  if(!wet&&hard&&slipV>5.5&&w.slip>1.5&&Math.random()<dt*Math.min(34,slipV*2.4))R.fx.puff([x,h+.22,-y],[vx+rnd(1.5),.7,vz+rnd(1.5)],[.8,.8,.82],.42*(S.R/.32),1.1+Math.random()*.7,Math.min(.55,slipV*.032));
  if(w.surf>1&&v>6&&i>1&&Math.random()<dt*Math.min(30,v))R.fx.puff([x,h+.2,-y],[vx+rnd(2),.9,vz+rnd(2)],w.surf===3?[.5,.38,.22]:wet?[.18,.15,.09]:[.25,.2,.1],.5,.9+Math.random()*.6,.5);
  if(wet&&hard&&i>1&&v>9&&Math.random()<dt*24)R.fx.puff([x-co*.6,h+.28,-(y-si*.6)],[vx*2.2+rnd(1.6),.9+Math.random(),vz*2.2+rnd(1.6)],[.78,.82,.88],.5*(S.R/.32),.5+Math.random()*.45,Math.min(.22,v*.0042))});
 if(near&&c.health<.75&&Math.random()<dt*20*(1-c.health))R.fx.puff([c.x-S.len[1]*co,c.z+.35,-(c.y-S.len[1]*si)],[-co,.8,si],[.2,.2,.22],.4,1.6,.45)});
 R.fx.update(dt)}
function ghostObj(){if(mode!=='hot'||!O.ghost||player.lapStart==null)return null;const r=record(),G=r&&r.ghost;if(!G)return null;const f=(time-player.lapStart)/.05,i=Math.floor(f),t=f-i;if(i<0||(i+2)*3>G.length)return null;const a=i*3,b=a+3,x=lerp(G[a],G[b],t),y=lerp(G[a+1],G[b+1],t),h=G[a+2]+wrapA(G[b+2]-G[a+2])*t;
 if(Math.hypot(x-player.car.x,y-player.car.y)<player.spec.len[0]+player.spec.len[1])return null;const n=T.nearest(x,y,player.idx),spin=f*2.4;
 return{m:player.id,x,y,z:T.zAt(n.i,n.along),h,rp:Math.atan(T.slope[n.i]),rr:0,roll:0,pitch:0,heave:0,steer:0,spin:[spin,spin,spin,spin],paint:'#4fd8e8',wing:5,brake:0,ghost:true}}

/* ---------- painel ---------- */
const hd=$('#dash'),hm=$('#map'),ht=$('#tyres');
function fit(c){const d=Math.min(2,devicePixelRatio||1),w=c.clientWidth,h=c.clientHeight;if(!w)return;c.width=Math.round(w*d);c.height=Math.round(h*d)}
function hudSize(){for(const c of[hd,hm,ht])fit(c);mapBase=null}
function drawMapBase(){if(!hm.width||!T)return;const c=document.createElement('canvas');c.width=hm.width;c.height=hm.height;const g=c.getContext('2d'),[a,b,d,e]=T.box;
 const s=Math.min((c.width-14)/(b-a),(c.height-14)/(e-d)),ox=(c.width-(b-a)*s)/2,oy=(c.height-(e-d)*s)/2;mapT=(x,y)=>[ox+(x-a)*s,c.height-oy-(y-d)*s];
 g.lineJoin='round';for(const[w,col]of[[c.width*.05,'rgba(0,0,0,.55)'],[c.width*.024,'#f5f6f8']]){g.strokeStyle=col;g.lineWidth=w;g.beginPath();for(let i=0;i<T.N;i+=3){const p=mapT(T.px[i],T.py[i]);i?g.lineTo(...p):g.moveTo(...p)}g.closePath();g.stroke()}
 const p=mapT(T.px[0],T.py[0]);g.fillStyle='#e0121d';g.beginPath();g.arc(p[0],p[1],c.width*.028,0,7);g.fill();mapBase=c}
function drawDash(){const g=hd.getContext('2d'),w=hd.clientWidth,h=hd.clientHeight;if(!w)return;g.setTransform(hd.width/w,0,0,hd.height/h,0,0);g.clearRect(0,0,w,h);const c=player.car,k=w/250,q=1/player.spec.rs;g.scale(k,k);
 g.fillStyle='rgba(10,12,15,.64)';g.beginPath();g.moveTo(14,0);g.lineTo(236,0);g.lineTo(250,106);g.lineTo(0,106);g.closePath();g.fill();
 const lim=player.ecu.limit,lo=lim*.68,f=clamp((c.rpm-lo)/(lim-220*q-lo),0,1),flash=c.rpm>lim-190*q&&(performance.now()%130<65);
 for(let i=0;i<12;i++){const onl=f*12>i+.2;g.fillStyle=flash?'#3b8cff':onl?(i<5?'#2fd27a':i<9?'#ffb100':'#ff3520'):'rgba(255,255,255,.1)';g.fillRect(26+i*16.7,6,13,7)}
 g.fillStyle='rgba(255,255,255,.12)';g.fillRect(24,18,202,3);g.fillStyle=c.rpm>lim-500*q?'#ff3520':'#f5f6f8';g.fillRect(24,18,202*clamp(c.rpm/lim,0,1),3);
 g.textAlign='center';g.textBaseline='alphabetic';g.fillStyle='#f5f6f8';g.font='58px Disp,Impact,sans-serif';g.fillText(c.gear<0?'R':c.gear,125,78);
 g.font='34px Disp,Impact,sans-serif';g.textAlign='right';g.fillText(Math.round(Math.hypot(c.u,c.v)*3.6),88,60);g.textAlign='left';g.font='22px Disp,Impact,sans-serif';g.fillText(Math.round(c.rpm/10)*10,164,52);
 g.font='700 10px UI,sans-serif';g.fillStyle='#9a9ea6';g.textAlign='right';g.fillText('km/h',88,73);g.textAlign='left';g.fillText('rpm',164,65);
 g.fillStyle='rgba(255,255,255,.12)';g.fillRect(164,72,62,5);g.fillStyle='#4fd8e8';g.fillRect(164,72,62*clamp(c.boost/player.spec.boostMax,0,1),5);g.fillStyle='#9a9ea6';g.fillText(br(Math.max(0,c.boost),2)+' bar',164,89);
 const lamp=(x,t,onl,en)=>{g.fillStyle=onl?'#ffb100':'rgba(255,255,255,.08)';g.fillRect(x,87,30,14);g.fillStyle=onl?'#15120a':en?'#c9ccd2':'#5b606a';g.textAlign='center';g.font='700 10px UI,sans-serif';g.fillText(t,x+15,97.5)};lamp(24,'TC',c.tcOn,c.opts.tc);lamp(58,'ABS',c.absOn,c.opts.abs);lamp(196,'ESC',c.escOn,c.opts.esc);
 if(c.draft>.12){g.fillStyle='#4fd8e8';g.textAlign='center';g.fillText('vácuo',125,98)}}
/* combustível, pneus, freios e danos */
function drawStat(){const c=player.car,S=player.spec,out=[],tag=(t,cls)=>out.push(cls?`<span class="${cls}">${t}</span>`:`<span>${t}</span>`);
 if(c.opts.fuelUse){const laps=player.perLap>.05?c.fuel/player.perLap:null;tag(c.dry?'Sem combustível':`${br(c.fuel,c.fuel<10?1:0)} L${laps!=null?`, ${br(laps,1)} voltas`:''}`,c.dry?'bad':laps!=null&&laps<1.6?'warn':'')}
 if(c.opts.wearUse){const w=Math.max(...c.w.map(w=>w.wear));tag(`${Phys.TYRES[player.setup.tyre].nome} ${Math.round(w*100)}% gasto`,w>.75?'bad':w>.55?'warn':'')}
 const bt=Math.max(...c.bt);tag(`Freios ${Math.round(bt/10)*10}°`,c.fade<.8?'bad':bt>S.bfade?'warn':'');
 const D=c.dmg,d=Math.max(D.aero,D.eng,Math.abs(D.pull)/.045);if(d>.02)tag(`Dano ${Math.round(d*100)}%`,d>.5?'bad':'warn');
 if(c.health<.99)tag(`Motor ${Math.round(c.health*100)}%`,c.health<.7?'bad':'warn');
 const h=out.join(''),el=$('#stat');if(el.innerHTML!==h)el.innerHTML=h}
/* pneus: cor pela temperatura, altura do preenchimento pela borracha que resta */
function drawTyres(){const g=ht.getContext('2d'),w=ht.clientWidth,h=ht.clientHeight;if(!w)return;g.setTransform(ht.width/w,0,0,ht.height/h,0,0);g.clearRect(0,0,w,h);const c=player.car,ideal=player.spec.topt;
 const col=t=>{const d=t-ideal,S=[[-50,[70,130,255]],[-17,[47,210,122]],[17,[47,210,122]],[37,[255,177,0]],[65,[255,53,32]]];if(d<=S[0][0])return`rgb(${S[0][1]})`;for(let i=1;i<S.length;i++)if(d<S[i][0]){const a=S[i-1],b=S[i],f=(d-a[0])/(b[0]-a[0]);return`rgb(${a[1].map((v,k)=>Math.round(lerp(v,b[1][k],f)))})`}return'rgb(255,53,32)'};
 g.font='700 10px UI,sans-serif';g.textAlign='center';
 c.w.forEach((t,i)=>{const x=i%2?38:4,y=i<2?2:44,left=36*(1-clamp(t.wear,0,1));g.fillStyle='rgba(10,12,15,.65)';g.fillRect(x,y,22,36);g.fillStyle=col(t.temp);g.globalAlpha=.92;g.fillRect(x,y+36-left,22,left);g.globalAlpha=1;g.strokeStyle=t.slip>1.15?'#fff':'rgba(0,0,0,.5)';g.lineWidth=t.slip>1.15?2.5:1;g.strokeRect(x,y,22,36);g.fillStyle='#0d0f12';g.fillText(Math.round(t.temp)+'°',x+11,y+23)});
 const cx=96,cy=40,r=27;g.fillStyle='rgba(10,12,15,.6)';g.beginPath();g.arc(cx,cy,r+3,0,7);g.fill();g.strokeStyle='rgba(255,255,255,.22)';g.lineWidth=1;for(const q of[r,r/2]){g.beginPath();g.arc(cx,cy,q,0,7);g.stroke()}
 const gx=clamp(c.ay/9.81/1.8,-1,1),gy=clamp(c.ax/9.81/1.8,-1,1);g.fillStyle='#e0121d';g.beginPath();g.arc(cx+gx*r,cy+gy*r,4,0,7);g.fill();g.fillStyle='#f5f6f8';g.fillText(br(Math.hypot(c.ax,c.ay)/9.81,1)+' g',cx,cy+r+13)}
function drawMini(){if(!mapBase)drawMapBase();if(!mapBase)return;const g=hm.getContext('2d');g.clearRect(0,0,hm.width,hm.height);g.drawImage(mapBase,0,0);const r=hm.width*.028;
 for(const e of[...ents].sort(a=>a===player?1:-1)){const p=mapT(e.car.x,e.car.y);g.fillStyle=e===player?'#e0121d':e.paint;g.beginPath();g.arc(p[0],p[1],e===player?r*1.5:r,0,7);g.fill();g.lineWidth=1.5;g.strokeStyle=e===player?'#fff':'#000';g.stroke()}}
const txt=(id,v)=>{const e=$(id);if(e.textContent!==v)e.textContent=v};
function hud(){if(mode==='menu')return;const p=player,L=T.length,r=record(),el=p.lapStart!=null?time-p.lapStart:null;drawStat();
 $('#timing').hidden=mode==='drag';$('#tree').hidden=mode!=='drag';$('#dragInfo').hidden=mode!=='drag';if(mode==='drag'){dragHud();$('#lights').hidden=true;$('#pos').hidden=true;return}
 {const kmh=p.car.u*3.6;if(kmh>200)award('v200');if(kmh>300)award('v300')}
 if(p.pit&&p.pit.stopped){const m=$('#msg');m.textContent=`Boxes: ${br(Math.max(0,p.pit.t),1)} s`;m.className='';m.hidden=false;msgT=.2}
 txt('#tLap',race?`Volta ${clamp(p.maxLap+1,1,race.laps)} de ${race.laps}`:p.lapStart==null?'Saída dos boxes':`Volta ${p.laps.length+1}`);
 txt('#tCur',fmt(el==null?0:p.fin!=null?p.laps[p.laps.length-1]:el));txt('#tLast',fmt(p.laps.length?p.laps[p.laps.length-1]:null));txt('#tBest',fmt(r?r.best:null));
 const dEl=$('#tDelta');let dv=null;if(el!=null&&r&&r.trace&&p.fin==null&&!(race&&p.maxLap<1)){const bin=Math.floor((p.prog-p.maxLap*L)/5);if(bin>3&&r.trace[bin]!=null&&p.trace[bin]!=null)dv=p.trace[bin]-r.trace[bin]}
 dEl.hidden=dv==null;if(dv!=null){txt('#tDelta',(dv>=0?'+':'−')+br(Math.abs(dv),2));dEl.className=dv<0?'good':'bad'}
 $('#tCur').classList.toggle('inv',p.invalid&&el!=null);
 [...$('#secs').children].forEach((s,i)=>{const done=p.sec[i]!==undefined?p.sec[i]:p.sec.length===0&&p.lastSec?p.lastSec[i]:null,bs=r&&r.bestSec[i];s.className=done==null?'':bs!=null&&done<=bs+.001?'best':bs!=null&&done<bs+.35?'near':'slow'});
 const li=$('#lights');li.hidden=!(race&&(!race.started||green));
 const pos=$('#pos');pos.hidden=!race||!li.hidden;if(race)txt('#pos',`${ranking().indexOf(p)+1}º de ${ents.length}`);[...li.children].forEach((d,i)=>d.className=green?'go':i<lights?'on':'')}

/* ---------- laço principal ---------- */
let last=0,ema=16.7,perfT=0,hudT=0,clock=0,frames=0;
const running=()=>(race&&race.online)||screen_==='drive'||screen_==='menu'||(mode==='menu'&&(screen_==='setup'||screen_==='online'||screen_==='career'||(screen_==='opts'&&back==='menu')));
function frame(ts){requestAnimationFrame(frame);const raw=last?ts-last:16.7;last=ts;const dt=Math.min(.05,raw/1000);clock+=dt;frames++;
 if(!T||!player)return;
 /* resolução dinâmica para manter a fluidez; antes de desenhar, porque mudar o tamanho apaga o quadro */
 if(raw<200)ema=ema*.95+raw*.05;perfT+=dt;if(perfT>1.6){perfT=0;if(ema>23&&scale>.55){scale=Math.max(.55,scale-.1);resize()}else if(ema<17.4&&scale<1){scale=Math.min(1,scale+.05);resize()}}
 if(screen_==='drive')readInput(dt);
 const run=running(),online=!!(race&&race.online);
 if(run){simulate(online?Math.min(.14,raw/1000):dt);effects(dt);msgT-=dt;if(msgT<=0)$('#msg').hidden=true}
 if(online){sendStates();if(screen_==='results'){resultT+=dt;if(resultT>.5){resultT=0;resultRows()}}}
 if(rp&&screen_==='replay'){replayTick(dt);R.fx.update(dt)}
 const dy=screen_==='garage'?garage.tick(Math.min(.3,raw/1000)):null;
 const C=camera(dt);let cars;
 if(screen_==='garage')cars=[showroom()];else{cars=ents.map(e=>poseOf(e,e===player&&mode!=='menu'&&screen_!=='online'));const g=rp?null:ghostObj();if(g)cars.push(g)}
 if(mode==='menu'&&C.cockpit)C.cockpit=false;
 const f=screen_==='garage'?cars[0]:poseOf(player);
 R.render({cam:C,cars,sky:sceneSky,time:clock,quality:O.quality,shadowRes:QUAL[O.quality].shadow,focus:[f.x,f.z,-f.y],trackLen:T.length,trackHW:T.HW,lights,green,speed:screen_==='drive'?Math.abs(player.car.u):0,blur:O.blur&&cam!==4&&!rp});
 for(const e of ents)if(e.car.hit>0){if(e===player&&e.car.hit>1.5&&screen_==='drive'){e.dirty=true;Volante.batida(e.car.hit);Sound.crash(e.car.hit);try{navigator.vibrate&&navigator.vibrate(Math.min(120,e.car.hit*14))}catch(_){}}e.car.hit=0}
 if(screen_==='drive'){hudT+=dt;if(hudT>.032){hudT=0;hud();drawDash();drawTyres();drawMini()}}
 const c=player.car,S=player.spec,driving=screen_==='drive'&&mode!=='menu';
 if(dy){const g=Cars.get(O.car);Sound.update({on:true,voice:g.sound,rs:g.rs,rpm:dy.rpm,boost:dy.boost,throttle:1,limit:false,speed:0,skid:0,dirt:0,kerb:false,blow:0,gear:1,cockpit:false,shifting:false,wet:0})}
 else if(driving){let skid=0,dirt=0,kerb=false;for(const w of c.w){if(w.surf<2){if(w.speed>3||Math.abs(w.om*S.R)>4)skid=Math.max(skid,clamp(w.slip-1.05,0,1.6))}else dirt+=.25;if(w.surf===1)kerb=true}
  Sound.update({on:true,voice:S.sound,rs:S.rs,rpm:c.rpm,boost:c.boost,throttle:c.throttle*c.tcCut,limit:c.limiting,speed:Math.hypot(c.u,c.v),skid,dirt,kerb,blow:c.blow,gear:c.gear,cockpit:cam===2,shifting:c.shiftT>0,wet:T.grip<1?1:0})}
 else if(rp&&rp.play&&!rp.photo){Sound.update({on:true,voice:S.sound,rs:S.rs,rpm:c.rpm,boost:c.throttle*S.boostMax*.6,throttle:c.throttle,limit:false,speed:Math.hypot(c.u,c.v),skid:0,dirt:0,kerb:false,blow:0,gear:3,cockpit:rp.cam===2,shifting:false,wet:T.grip<1?1:0})}
 else Sound.update({on:false});
 if(driving&&run)Volante.forcas(player,dt);else Volante.parar();
 for(const a of Volante.avisos())toast(a,2.5);
}
addEventListener('resize',layout);addEventListener('orientationchange',()=>setTimeout(layout,250));
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(screen_==='drive')pause();store();Sound.suspend()}else{last=0;if(screen_!=='menu')Sound.init()}});
addEventListener('pagehide',()=>{store();if(net)net.close()});
/* qualquer toque, clique ou tecla religa o som se o sistema o pausou (iPhone após ligação ou segundo plano) */
for(const ev of['pointerdown','touchend','click','keydown'])document.addEventListener(ev,()=>{if(Sound.estado()!=='running')Sound.init()},{capture:true,passive:true});
addEventListener('pageshow',()=>{if(screen_!=='menu')Sound.init()});
Sound.setVol(O.vol);
setTimeout(()=>{applyScene(O.track,O.sky);menu();layout();$('#loading').hidden=true;requestAnimationFrame(frame);
 let invite='';try{invite=(new URLSearchParams(location.search).get('sala')||'').toUpperCase()}catch(e){}if(Net.validCode(invite))openOnline(invite);
 window.__jogo={D,O,Net,state:()=>({screen:screen_,mode,time,ents,player,race,frames,ema,scale,cam,net,track:T.id,hdr:R.hdr,photo:R.photo,ev,rp,reel:reel.length}),openCareer,startCareer,openReplay,results,startHot,startRace,startDrag,dragState:()=>drag,setCam:v=>{cam=v;camYaw=null},openGarage,openOpts,openSetup,openOnline,hostStart,pause,menu,
  garAng:v=>garHold=v,sim:s=>{for(let i=0;i<s*50;i++){if(screen_==='drive')readInput(.02);if(running())simulate(.02);effects(.02)}},auto(v){autoP=v}}},60);
})();
