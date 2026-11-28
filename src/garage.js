/* ===== Garagem: acerto, ECU programável e dinamômetro, um conjunto por carro ===== */
const carPower=(spec,ecu)=>Math.round(Math.max(...Phys.dyno(spec,ecu).map(p=>p.cv)));
const DRIVE={rwd:'traseira',fwd:'dianteira',awd:'integral'};
/* G: {id(), data(), setCar(id)}  api: {loc, rectOf, audio, changed} */
function Garage(el,G,api){
const $=s=>el.querySelector(s),clamp=(v,a,b)=>v<a?a:v>b?b:v;
const br=(v,n=0)=>v.toFixed(n).replace('.',',');
const spec=()=>Cars.get(G.id());
const step100=v=>Math.round(v/100)*100;
function preset(name){const P=spec(),o=Cars.ecu0(P.id),scale=(k,add)=>({boost:o.boost.map(v=>+Math.min(P.boostMax,Math.round(v*k*20)/20).toFixed(2)),ign:o.ign.map(v=>clamp(v+add,6,34))}),L=P.limits,S=P.launches;
 if(name==='Rua')return Object.assign({fuel:'gas',lambda:.85,limit:step100(L[0]+(o.limit-L[0])*.55),launch:clamp(step100(o.launch*.85),S[0],S[1]),antilag:false,knockCtl:true},scale(.65,-1));
 if(name==='Pista')return Object.assign({fuel:'eth',lambda:.8,limit:step100(o.limit+(L[1]-o.limit)*.5),launch:clamp(step100(o.launch*1.08),S[0],S[1]),antilag:true,knockCtl:true},scale(1.45,3));
 if(name==='Perigoso')return Object.assign({fuel:'gas',lambda:.96,limit:L[1],launch:clamp(step100(o.launch*1.2),S[0],S[1]),antilag:true,knockCtl:false},scale(1.8,4));
 return o}
const PRESETS=['Rua','Original','Pista','Perigoso'];
function sets(P){const[a,b]=P.pRange,st=b>60?1:.5;return[
['pf','Pressão dianteira',a,b,st,v=>br(v,st<1?1:0)+' psi',`O pneu agarra mais perto de ${P.pOpt} psi.`],['pr','Pressão traseira',a,b,st,v=>br(v,st<1?1:0)+' psi','Mais alta deixa a traseira mais arisca.'],
['bias','Freio na dianteira',50,78,1,v=>v+' %','Para trás o carro gira mais na entrada.'],['wing','Asa traseira',0,10,1,v=>v,'Mais asa: mais curva, menos velocidade final.'],
['diff','Bloqueio do diferencial',0,100,5,v=>v+' %','Alto traciona melhor, mas empurra ou solta a traseira.'],...(P.drive==='awd'?[['split','Torque na dianteira',25,65,1,v=>v+' %','Menos na frente deixa o carro girar mais na saída.']]:[]),
['arb','Rigidez na dianteira',35,70,1,v=>v+' %','Mais na frente: carro mais dócil.'],['kf','Molas dianteiras',60,150,5,v=>v+' %','Duras reagem rápido; macias engolem zebra.'],['kr','Molas traseiras',60,150,5,v=>v+' %','Macias ajudam a tração na saída.'],['damp','Amortecedores',60,160,5,v=>v+' %','Pouco amortecimento deixa o carro balançando.'],
['final','Relação final',P.finals[0],P.finals[1],.05,v=>br(v,2),'Maior acelera mais; menor dá mais velocidade.'],['fuel','Combustível na largada',5,P.tank,1,v=>v+' L','Menos combustível deixa o carro leve, mas pode acabar antes da bandeirada.']]}
const PAINTS=['#1f8a4c','#c8261c','#1546b0','#f2b705','#e9e7e0','#15171b','#ff6a13','#7a2bd0','#0aa3a3','#d6246e'];
const slider=(id,label,min,max,step,val,fmt,help)=>`<label class="sl"><span><b>${label}</b><output id="o_${id}">${fmt(val)}</output></span><input type="range" id="i_${id}" min="${min}" max="${max}" step="${step}" value="${val}">${help?`<small>${help}</small>`:''}</label>`;
let tab='set',map='boost',dyn=null;const runs={};
function head(){const P=spec(),D=G.data();$('#gName').textContent=P.name;$('#gInfo').textContent=`${P.tipo}, tração ${DRIVE[P.drive]}, ${carPower(P,D.ecu)} cv, ${P.M.toLocaleString('pt-BR')} kg`}
const changed=()=>{api.changed();head()};
function renderSet(){const S=G.data().setup,list=sets(spec()),TY=Phys.TYRES,HELP={macio:'Mais aderência, gasta depressa.',medio:'O equilíbrio entre aderência e duração.',duro:'Dura muito mais, agarra um pouco menos.',chuva:'Para pista molhada. No seco esquenta e gasta.'};
$('#g_set').innerHTML=`<div class="sw"><b>Pneus</b><div class="seg" id="tyreSel">${Object.keys(TY).map(k=>`<button type="button" data-t="${k}" class="${S.tyre===k?'on':''}">${TY[k].nome}</button>`).join('')}</div><small>${HELP[S.tyre]||''}</small></div>`+list.map(([k,l,a,b,s,f,h])=>slider(k,l,a,b,s,S[k],f,h)).join('')+
`<div class="sw"><b>Pintura</b><div>${PAINTS.map(c=>`<button type="button" data-c="${c}" style="background:${c}" class="${c===S.paint?'on':''}" aria-label="cor ${c}"></button>`).join('')}</div></div><button type="button" class="btn ghost" id="setReset">Voltar ao acerto original</button>`;
for(const[k,,,,,f]of list)$('#i_'+k).oninput=e=>{S[k]=+e.target.value;$('#o_'+k).value=f(S[k]);api.changed()};
$('#g_set').querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{S.tyre=b.dataset.t;api.changed();renderSet()});
$('#g_set').querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{S.paint=b.dataset.c;api.changed();renderSet()});
$('#setReset').onclick=()=>{Object.assign(S,Cars.set0(G.id()),{paint:S.paint});api.changed();renderSet()}}
const MAPS=()=>({boost:{label:'Pressão do turbo (bar)',min:0,max:spec().boostMax,step:.05,fmt:v=>br(v,2)},ign:{label:'Avanço de ignição (graus)',min:6,max:34,step:.5,fmt:v=>br(v,v%1?1:0)}});
const krpm=r=>{const v=Math.round(r/100)/10;return br(v,v%1?1:0)+'k'};
function drawMap(){const c=$('#mapCv');if(!c)return;const w=c.clientWidth,h=c.clientHeight;if(!w)return;const d=Math.min(2,devicePixelRatio||1);c.width=w*d;c.height=h*d;const g=c.getContext('2d');g.scale(d,d);
const P=spec(),E=G.data().ecu,m=MAPS()[map],n=7,L=4,B=16,T=16,cw=(w-L*2)/n,Y=v=>T+(h-B-T)*(1-(v-m.min)/(m.max-m.min));g.font='600 11px UI,sans-serif';g.textAlign='center';
const eth=E.fuel==='eth';
for(let i=0;i<n;i++){const x=L+i*cw,v=E[map][i],ref=Phys.RPM[i],real=Phys.boostRef(P,ref,E);g.fillStyle='rgba(255,255,255,.06)';g.fillRect(x+3,T,cw-6,h-B-T);
 let col='#4fd8e8',kl=0;if(map==='ign'){kl=Phys.knockAt(P,ref,real,E.lambda,eth);col=v>kl+.01?'#ff4326':v<kl-5?'#7d8794':'#2fd27a'}
 g.fillStyle=col;g.fillRect(x+3,Y(v),cw-6,h-B-Y(v));
 if(map==='ign'){g.fillStyle='#ffb100';g.fillRect(x+1,Y(clamp(kl,m.min,m.max))-1.5,cw-2,3)}
 else if(real<v-.02){g.fillStyle='#ffb100';g.fillRect(x+1,Y(real)-1.5,cw-2,3)}
 g.fillStyle='#f5f6f8';g.fillText(m.fmt(v),x+cw/2,Math.max(11,Y(v)-4));g.fillStyle='#9a9ea6';g.fillText(krpm(ref/P.rs),x+cw/2,h-4)}
$('#mapHelp').textContent=map==='ign'?'Linha amarela: limite de detonação. Verde: perto do ideal. Cinza: dá para avançar. Vermelho: detona.':'A linha amarela mostra até onde o turbo consegue encher em cada rotação.'}
function renderEcu(){const P=spec(),D=G.data(),E=D.ecu;
if(P.na)map='ign';
$('#g_ecu').innerHTML=`<div class="ecuTop"><div class="seg" id="fuel">${[['gas',P.id==='boi'?'Diesel':'Gasolina'],['eth',P.id==='boi'?'Biodiesel':'Etanol']].map(([k,l])=>`<button type="button" data-v="${k}" class="${E.fuel===k?'on':''}">${l}</button>`).join('')}</div>
<div class="seg" id="presets">${PRESETS.map(k=>`<button type="button" data-v="${k}">${k}</button>`).join('')}</div></div>
<div class="ecuGrid"><div><div class="seg" id="mapSel">${Object.entries(P.na?{ign:'Ignição'}:{boost:'Turbo',ign:'Ignição'}).map(([k,l])=>`<button type="button" data-v="${k}" class="${map===k?'on':''}">${l}</button>`).join('')}</div>
<p class="mapT">${MAPS()[map].label}. Arraste sobre as barras.</p><canvas id="mapCv"></canvas><small id="mapHelp"></small></div>
<div>${slider('lambda','Mistura (lambda)',.72,1.05,.01,E.lambda,v=>br(v,2),'Pico de força perto de '+(E.fuel==='eth'?'0,85':'0,87')+'. Mais rica esfria o motor.')}
${slider('limit','Corte de giro',P.limits[0],P.limits[1],100,E.limit,v=>v+' rpm')}${slider('launch','Giro de largada',P.launches[0],P.launches[1],100,E.launch,v=>v+' rpm','Segure freio e acelerador parado.')}
${P.na?'<small>Motor aspirado: não tem turbo. O ganho vem do avanço, da mistura, do combustível e do corte de giro.</small>':`<label class="tg"><input type="checkbox" id="i_antilag" ${E.antilag?'checked':''}><span>Antilag (mantém o turbo cheio)</span></label>`}
<label class="tg"><input type="checkbox" id="i_knockCtl" ${E.knockCtl?'checked':''}><span>Corte de ignição por detonação</span></label>
<div class="health"><span>Saúde do motor: <b>${Math.round(D.health*100)} %</b></span><button type="button" class="btn ghost" id="fix" ${D.health>.995?'disabled':''}>Retificar motor</button></div></div></div>`;
$('#fuel').onclick=e=>{const v=e.target.dataset.v;if(v){E.fuel=v;changed();renderEcu()}};
$('#presets').onclick=e=>{const v=e.target.dataset.v;if(v){Object.assign(E,preset(v));changed();renderEcu()}};
$('#mapSel').onclick=e=>{const v=e.target.dataset.v;if(v){map=v;renderEcu()}};
for(const[k,f]of[['lambda',v=>br(v,2)],['limit',v=>v+' rpm'],['launch',v=>v+' rpm']])$('#i_'+k).oninput=e=>{E[k]=+e.target.value;$('#o_'+k).value=f(E[k]);changed();drawMap()};
for(const k of P.na?['knockCtl']:['antilag','knockCtl'])$('#i_'+k).onchange=e=>{E[k]=e.target.checked;api.changed()};
$('#fix').onclick=()=>{D.health=1;api.changed();renderEcu()};
const c=$('#mapCv');let drag=false;const edit=e=>{const r=api.rectOf(c),[x,y]=api.loc(e),m=MAPS()[map],i=clamp(Math.floor((x-r.x-4)/((r.w-8)/7)),0,6),v=m.min+(1-clamp((y-r.y-16)/(r.h-32),0,1))*(m.max-m.min);E[map][i]=+clamp(Math.round(v/m.step)*m.step,m.min,m.max).toFixed(2);changed();drawMap()};
c.onpointerdown=e=>{drag=true;try{c.setPointerCapture(e.pointerId)}catch(_){}edit(e);e.preventDefault()};c.onpointermove=e=>{if(drag)edit(e)};c.onpointerup=c.onpointercancel=()=>drag=false;
requestAnimationFrame(drawMap)}
const run=()=>runs[G.id()]||(runs[G.id()]={cur:null,prev:G.data().prevRun||null});
function summary(r){let cv=r[0],nm=r[0],egt=0,k=0,boost=0;for(const p of r){if(p.cv>cv.cv)cv=p;if(p.nm>nm.nm)nm=p;egt=Math.max(egt,p.egt);k=Math.max(k,p.knock);boost=Math.max(boost,p.boost)}return{cv,nm,egt,k,boost}}
function renderDyno(){$('#g_dyn').innerHTML=`<div class="dynTop"><button type="button" class="btn" id="pull">Fazer puxada</button><div id="dynNum"></div></div><canvas id="dynCv"></canvas><small id="dynHelp">Linha cheia: puxada atual. Tracejada: a anterior.</small>`;
$('#pull').onclick=()=>{if(dyn)return;api.audio();const R=run(),D=G.data();if(R.cur)R.prev=D.prevRun=R.cur;R.cur=Phys.dyno(spec(),D.ecu);dyn={t:0};$('#pull').disabled=true;$('#dynNum').textContent='Puxando…'};
if(run().cur&&!dyn)numbers();requestAnimationFrame(()=>drawDyno(dyn?0:1))}
function numbers(){const R=run(),D=G.data();if(!R.cur||!$('#dynNum'))return;const a=summary(R.cur),b=R.prev&&summary(R.prev),diff=(x,y)=>b?`<i class="${x-y>=0?'up':'dn'}">${x-y>=0?'+':''}${br(x-y,0)}</i>`:'';
const k=a.k>0?(D.ecu.knockCtl?`<b class="warn">Detonação: a ECU atrasou ${br(a.k,1)}°</b>`:`<b class="bad">Detonando ${br(a.k,1)}° além do limite. O motor vai quebrar.</b>`):'<b class="ok">Sem detonação</b>';
const t=a.egt>990?`<b class="bad">Escape a ${br(a.egt)} °C: enriqueça a mistura</b>`:`<span>Escape até ${br(a.egt)} °C</span>`;
$('#dynNum').innerHTML=`<div class="big"><span><em>${br(a.cv.cv)}</em> cv ${b?diff(a.cv.cv,b.cv.cv):''}<small>a ${a.cv.rpm} rpm</small></span><span><em>${br(a.nm.nm/9.807,a.nm.nm>980?0:1)}</em> kgfm ${b?diff(a.nm.nm/9.807,b.nm.nm/9.807):''}<small>a ${a.nm.rpm} rpm</small></span></div><div class="notes">${k}${t}<span>${spec().na?'Motor aspirado':`Turbo até ${br(a.boost,2)} bar`}</span></div>`}
/* passo "redondo" para dividir um eixo em n partes */
const nice=(v,n)=>{const raw=v/n,p=10**Math.floor(Math.log10(raw));return[1,2,2.5,4,5,10].map(k=>k*p).find(s=>s>=raw-1e-9)};
function drawDyno(prog){const c=$('#dynCv');if(!c)return;const w=c.clientWidth,h=c.clientHeight;if(!w)return;const d=Math.min(2,devicePixelRatio||1);if(c.width!==Math.round(w*d)){c.width=w*d;c.height=h*d}const g=c.getContext('2d');g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);
const P=spec(),{cur,prev}=run(),L=36,R=34,T=22,B=18,all=[...(cur||Phys.dyno(P,G.data().ecu)),...(prev||[])];
const sc=nice(Math.max(...all.map(p=>p.cv))*1.12,4),sk=nice(Math.max(...all.map(p=>p.nm/9.807))*1.12,4),mcv=sc*4,mkg=sk*4;
const x0=1500/P.rs,x1=Math.max(G.data().ecu.limit,...all.map(p=>p.rpm)),X=r=>L+(w-L-R)*(r-x0)/(x1-x0),Y=(v,m)=>T+(h-T-B)*(1-v/m);
g.strokeStyle='rgba(255,255,255,.1)';g.lineWidth=1;g.font='600 10px UI,sans-serif';
for(let i=0;i<=4;i++){const y=T+(h-T-B)*i/4;g.beginPath();g.moveTo(L,y);g.lineTo(w-R,y);g.stroke();g.textAlign='right';g.fillStyle='#ff6a4d';g.fillText(br(sc*(4-i)),L-5,y+3);g.textAlign='left';g.fillStyle='#4fd8e8';g.fillText(br(sk*(4-i),sk%1?1:0),w-R+5,y+3)}
g.fillStyle='#9a9ea6';g.textAlign='center';const sx=nice(x1-x0,6);for(let r=Math.ceil(x0/sx)*sx;r<=x1;r+=sx){g.fillText(krpm(r),X(r),h-4);g.beginPath();g.moveTo(X(r),T);g.lineTo(X(r),h-B);g.stroke()}
g.textAlign='left';g.fillStyle='#ff6a4d';g.fillText('cv',4,10);g.fillStyle='#4fd8e8';g.textAlign='right';g.fillText('kgfm',w-2,10);
const line=(r,key,div,max,col,dash,f)=>{const n=Math.max(1,Math.floor(r.length*f));g.setLineDash(dash?[5,5]:[]);g.strokeStyle=col;g.lineWidth=dash?1.5:3;g.globalAlpha=dash?.6:1;g.beginPath();for(let i=0;i<n;i++){const p=r[i],x=X(p.rpm),y=Y(p[key]/div,max);i?g.lineTo(x,y):g.moveTo(x,y)}g.stroke();g.globalAlpha=1;g.setLineDash([])};
if(prev){line(prev,'cv',1,mcv,'#ff6a4d',true,1);line(prev,'nm',9.807,mkg,'#4fd8e8',true,1)}
if(cur){line(cur,'cv',1,mcv,'#ff6a4d',false,prog);line(cur,'nm',9.807,mkg,'#4fd8e8',false,prog);for(let i=0;i<cur.length*prog;i++)if(cur[i].knock>0){g.fillStyle='#ffb100';g.fillRect(X(cur[i].rpm)-2,h-B-5,4,5)}}
if(!cur){g.fillStyle='#f5f6f8';g.textAlign='center';g.font='600 14px UI,sans-serif';g.fillText('Toque em “Fazer puxada” para medir o motor',w/2,h/2)}}
function show(t){tab=t;el.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('on',b.dataset.tab===t));for(const k of['set','ecu','dyn'])$('#g_'+k).hidden=k!==t;el.classList.toggle('side',t==='set');dyn=null;head();({set:renderSet,ecu:renderEcu,dyn:renderDyno})[t]()}
el.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>show(b.dataset.tab));
const turn=d=>{const i=Cars.list.findIndex(c=>c.id===G.id()),n=Cars.list.length;G.setCar(Cars.list[(i+d+n)%n].id);show(tab)};
$('#gPrev').onclick=()=>turn(-1);$('#gNext').onclick=()=>turn(1);
return{open(){show(tab)},redraw(){if(tab==='ecu')drawMap();if(tab==='dyn')drawDyno(dyn?0:1)},
/* avança a animação da puxada e devolve o estado do som */
tick(dt){const cur=dyn&&run().cur;if(!cur)return null;dyn.t+=dt;const f=Math.min(1,dyn.t/4.5),p=cur[Math.min(cur.length-1,Math.floor(f*(cur.length-1)))];drawDyno(f);
if(dyn.t>4.5){dyn=null;const b=$('#pull');if(b)b.disabled=false;numbers();api.changed();return null}return{rpm:p.rpm,boost:p.boost,throttle:1}}}}
