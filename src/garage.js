/* ===== Garagem: acerto, ECU programável e dinamômetro ===== */
function Garage(el,D,api){
const $=s=>el.querySelector(s),clamp=(v,a,b)=>v<a?a:v>b?b:v;
const br=(v,n=0)=>v.toFixed(n).replace('.',',');
const PRESETS={
Rua:{fuel:'gas',boost:[.35,.6,.65,.65,.65,.6,.5],ign:[18,17,18,19,20,21,22],lambda:.85,limit:7000,launch:3800,antilag:false,knockCtl:true},
Original:Phys.ECU0(),
Pista:{fuel:'eth',boost:[.7,1.35,1.5,1.5,1.45,1.35,1.2],ign:[23,20,20,21,22,23,24],lambda:.8,limit:7900,launch:4800,antilag:true,knockCtl:true},
Perigoso:{fuel:'gas',boost:[.9,1.6,1.8,1.8,1.75,1.65,1.5],ign:[24,22,22,23,24,25,26],lambda:.96,limit:8200,launch:5500,antilag:true,knockCtl:false}};
const SETS=[['pf','Pressão dianteira',22,34,.5,v=>br(v,1)+' psi','O pneu agarra mais perto de 27 psi.'],['pr','Pressão traseira',22,34,.5,v=>br(v,1)+' psi','Mais alta deixa a traseira mais arisca.'],
['bias','Freio na dianteira',55,78,1,v=>v+' %','Para trás o carro gira mais na entrada.'],['wing','Asa traseira',0,10,1,v=>v,'Mais asa: mais curva, menos velocidade final.'],
['diff','Bloqueio do diferencial',0,100,5,v=>v+' %','Alto traciona melhor, mas empurra ou solta a traseira.'],['arb','Rigidez na dianteira',35,70,1,v=>v+' %','Mais na frente: carro mais dócil.'],['final','Relação final',3.2,4.6,.05,v=>br(v,2),'Maior acelera mais; menor dá mais velocidade.']];
const PAINTS=['#1f8a4c','#c8261c','#1546b0','#f2b705','#e9e7e0','#15171b','#ff6a13','#7a2bd0','#0aa3a3'];
const slider=(id,label,min,max,step,val,fmt,help)=>`<label class="sl"><span><b>${label}</b><output id="o_${id}">${fmt(val)}</output></span><input type="range" id="i_${id}" min="${min}" max="${max}" step="${step}" value="${val}">${help?`<small>${help}</small>`:''}</label>`;
let tab='set',map='boost',dyn=null,prev=D.prevRun||null,cur=null;
function renderSet(){const S=D.setup;$('#g_set').innerHTML=SETS.map(([k,l,a,b,s,f,h])=>slider(k,l,a,b,s,S[k],f,h)).join('')+
`<div class="sw"><b>Pintura</b><div>${PAINTS.map(c=>`<button type="button" data-c="${c}" style="background:${c}" class="${c===S.paint?'on':''}" aria-label="cor ${c}"></button>`).join('')}</div></div><button type="button" class="btn ghost" id="setReset">Voltar ao acerto original</button>`;
for(const[k,,,,,f]of SETS)$('#i_'+k).oninput=e=>{S[k]=+e.target.value;$('#o_'+k).value=f(S[k]);api.changed()};
$('#g_set').querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{S.paint=b.dataset.c;api.changed();renderSet()});
$('#setReset').onclick=()=>{Object.assign(S,Phys.SET0(),{paint:S.paint});api.changed();renderSet()}}
const MAPS={boost:{label:'Pressão do turbo (bar)',min:0,max:1.8,step:.05,fmt:v=>br(v,2)},ign:{label:'Avanço de ignição (graus)',min:6,max:34,step:.5,fmt:v=>br(v,v%1?1:0)}};
function drawMap(){const c=$('#mapCv'),w=c.clientWidth,h=c.clientHeight;if(!w)return;const d=Math.min(2,devicePixelRatio||1);c.width=w*d;c.height=h*d;const g=c.getContext('2d');g.scale(d,d);
const E=D.ecu,m=MAPS[map],n=7,L=4,B=16,T=16,cw=(w-L*2)/n,Y=v=>T+(h-B-T)*(1-(v-m.min)/(m.max-m.min));g.font='600 11px UI,sans-serif';g.textAlign='center';
const eth=E.fuel==='eth';
for(let i=0;i<n;i++){const x=L+i*cw,v=E[map][i],rpm=Phys.RPM[i];g.fillStyle='rgba(255,255,255,.06)';g.fillRect(x+3,T,cw-6,h-B-T);
 let col='#4fd8e8';if(map==='ign'){const kl=Phys.knockLimit(rpm,Phys.boostAvail(rpm,E),E.lambda,eth);col=v>kl+.01?'#ff4326':v<kl-5?'#7d8794':'#2fd27a'}
 g.fillStyle=col;g.fillRect(x+3,Y(v),cw-6,h-B-Y(v));
 if(map==='ign'){const kl=Phys.knockLimit(rpm,Phys.boostAvail(rpm,E),E.lambda,eth);g.fillStyle='#ffb100';g.fillRect(x+1,Y(clamp(kl,m.min,m.max))-1.5,cw-2,3)}
 else{const real=Phys.boostAvail(rpm,E);if(real<v-.02){g.fillStyle='#ffb100';g.fillRect(x+1,Y(real)-1.5,cw-2,3)}}
 g.fillStyle='#f3f1e8';g.fillText(m.fmt(v),x+cw/2,Math.max(11,Y(v)-4));g.fillStyle='#9a9ea6';g.fillText(rpm/1000+'k',x+cw/2,h-4)}
$('#mapHelp').textContent=map==='ign'?'Linha amarela: limite de detonação. Verde: perto do ideal. Cinza: dá para avançar. Vermelho: detona.':'A linha amarela mostra até onde o turbo consegue encher em cada rotação.'}
function renderEcu(){const E=D.ecu;
$('#g_ecu').innerHTML=`<div class="ecuTop"><div class="seg" id="fuel">${[['gas','Gasolina'],['eth','Etanol']].map(([k,l])=>`<button type="button" data-v="${k}" class="${E.fuel===k?'on':''}">${l}</button>`).join('')}</div>
<div class="seg" id="presets">${Object.keys(PRESETS).map(k=>`<button type="button" data-v="${k}">${k}</button>`).join('')}</div></div>
<div class="ecuGrid"><div><div class="seg" id="mapSel">${Object.entries({boost:'Turbo',ign:'Ignição'}).map(([k,l])=>`<button type="button" data-v="${k}" class="${map===k?'on':''}">${l}</button>`).join('')}</div>
<p class="mapT">${MAPS[map].label}. Arraste sobre as barras.</p><canvas id="mapCv"></canvas><small id="mapHelp"></small></div>
<div>${slider('lambda','Mistura (lambda)',.72,1.05,.01,E.lambda,v=>br(v,2),'Pico de força perto de '+(E.fuel==='eth'?'0,85':'0,87')+'. Mais rica esfria o motor.')}
${slider('limit','Corte de giro',6500,8200,100,E.limit,v=>v+' rpm')}${slider('launch','Giro de largada',3000,6000,100,E.launch,v=>v+' rpm','Segure freio e acelerador parado.')}
<label class="tg"><input type="checkbox" id="i_antilag" ${E.antilag?'checked':''}><span>Antilag (mantém o turbo cheio)</span></label>
<label class="tg"><input type="checkbox" id="i_knockCtl" ${E.knockCtl?'checked':''}><span>Corte de ignição por detonação</span></label>
<div class="health"><span>Saúde do motor: <b>${Math.round(D.health*100)} %</b></span><button type="button" class="btn ghost" id="fix" ${D.health>.995?'disabled':''}>Retificar motor</button></div></div></div>`;
$('#fuel').onclick=e=>{const v=e.target.dataset.v;if(v){E.fuel=v;api.changed();renderEcu()}};
$('#presets').onclick=e=>{const v=e.target.dataset.v;if(v){const p=JSON.parse(JSON.stringify(PRESETS[v]));Object.assign(E,p);api.changed();renderEcu()}};
$('#mapSel').onclick=e=>{const v=e.target.dataset.v;if(v){map=v;renderEcu()}};
for(const[k,f]of[['lambda',v=>br(v,2)],['limit',v=>v+' rpm'],['launch',v=>v+' rpm']])$('#i_'+k).oninput=e=>{E[k]=+e.target.value;$('#o_'+k).value=f(E[k]);api.changed();drawMap()};
for(const k of['antilag','knockCtl'])$('#i_'+k).onchange=e=>{E[k]=e.target.checked;api.changed()};
$('#fix').onclick=()=>{D.health=1;api.changed();renderEcu()};
const c=$('#mapCv');let drag=false;const edit=e=>{const r=api.rectOf(c),[x,y]=api.loc(e),m=MAPS[map],i=clamp(Math.floor((x-r.x-4)/((r.w-8)/7)),0,6),v=m.min+(1-clamp((y-r.y-16)/(r.h-32),0,1))*(m.max-m.min);E[map][i]=+(Math.round(v/m.step)*m.step).toFixed(2);api.changed();drawMap()};
c.onpointerdown=e=>{drag=true;try{c.setPointerCapture(e.pointerId)}catch(_){}edit(e);e.preventDefault()};c.onpointermove=e=>{if(drag)edit(e)};c.onpointerup=c.onpointercancel=()=>drag=false;
requestAnimationFrame(drawMap)}
function summary(run){let cv=run[0],nm=run[0],egt=0,k=0,boost=0;for(const p of run){if(p.cv>cv.cv)cv=p;if(p.nm>nm.nm)nm=p;egt=Math.max(egt,p.egt);k=Math.max(k,p.knock);boost=Math.max(boost,p.boost)}return{cv,nm,egt,k,boost}}
function renderDyno(){$('#g_dyn').innerHTML=`<div class="dynTop"><button type="button" class="btn" id="pull">Fazer puxada</button><div id="dynNum"></div></div><canvas id="dynCv"></canvas><small id="dynHelp">Linha cheia: puxada atual. Tracejada: a anterior.</small>`;
$('#pull').onclick=()=>{if(dyn)return;api.audio();if(cur)prev=D.prevRun=cur;cur=Phys.dyno(D.ecu);dyn={t:0};$('#pull').disabled=true;$('#dynNum').textContent='Puxando…'};
if(cur&&!dyn)numbers();requestAnimationFrame(()=>drawDyno(dyn?0:1))}
function numbers(){const a=summary(cur),b=prev&&summary(prev),diff=(x,y)=>b?`<i class="${x-y>=0?'up':'dn'}">${x-y>=0?'+':''}${br(x-y,0)}</i>`:'';
const k=a.k>0?(D.ecu.knockCtl?`<b class="warn">Detonação: a ECU atrasou ${br(a.k,1)}°</b>`:`<b class="bad">Detonando ${br(a.k,1)}° além do limite. O motor vai quebrar.</b>`):'<b class="ok">Sem detonação</b>';
const t=a.egt>990?`<b class="bad">Escape a ${br(a.egt)} °C: enriqueça a mistura</b>`:`<span>Escape até ${br(a.egt)} °C</span>`;
$('#dynNum').innerHTML=`<div class="big"><span><em>${br(a.cv.cv)}</em> cv ${b?diff(a.cv.cv,b.cv.cv):''}<small>a ${a.cv.rpm} rpm</small></span><span><em>${br(a.nm.nm/9.807,1)}</em> kgfm ${b?diff(a.nm.nm/9.807,b.nm.nm/9.807):''}<small>a ${a.nm.rpm} rpm</small></span></div><div class="notes">${k}${t}<span>Turbo até ${br(a.boost,2)} bar</span></div>`}
function drawDyno(prog){const c=$('#dynCv');if(!c)return;const w=c.clientWidth,h=c.clientHeight;if(!w)return;const d=Math.min(2,devicePixelRatio||1);if(c.width!==Math.round(w*d)){c.width=w*d;c.height=h*d}const g=c.getContext('2d');g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);
const L=34,R=30,T=22,B=18,all=[...(cur||[]),...(prev||[])],mcv=Math.ceil(Math.max(300,...all.map(p=>p.cv+20),...all.map(p=>p.nm/9.807*10+20))/100)*100,mkg=mcv/10,X=r=>L+(w-L-R)*(r-1500)/6800,Y=(v,m)=>T+(h-T-B)*(1-v/m);
g.strokeStyle='rgba(255,255,255,.1)';g.lineWidth=1;g.fillStyle='#9a9ea6';g.font='600 10px UI,sans-serif';
for(let i=0;i<=4;i++){const y=T+(h-T-B)*i/4;g.beginPath();g.moveTo(L,y);g.lineTo(w-R,y);g.stroke();g.textAlign='right';g.fillStyle='#ff6a4d';g.fillText(br(mcv*(1-i/4)),L-5,y+3);g.textAlign='left';g.fillStyle='#4fd8e8';g.fillText(br(mkg*(1-i/4)),w-R+5,y+3)}
g.fillStyle='#9a9ea6';g.textAlign='center';for(let r=2000;r<=8000;r+=1000){g.fillText(r/1000+'k',X(r),h-4);g.beginPath();g.moveTo(X(r),T);g.lineTo(X(r),h-B);g.stroke()}
g.textAlign='left';g.fillStyle='#ff6a4d';g.fillText('cv',4,10);g.fillStyle='#4fd8e8';g.textAlign='right';g.fillText('kgfm',w-2,10);
const line=(run,key,div,max,col,dash,f)=>{const n=Math.max(1,Math.floor(run.length*f));g.setLineDash(dash?[5,5]:[]);g.strokeStyle=col;g.lineWidth=dash?1.5:3;g.globalAlpha=dash?.6:1;g.beginPath();for(let i=0;i<n;i++){const p=run[i],x=X(p.rpm),y=Y(p[key]/div,max);i?g.lineTo(x,y):g.moveTo(x,y)}g.stroke();g.globalAlpha=1;g.setLineDash([])};
if(prev){line(prev,'cv',1,mcv,'#ff6a4d',true,1);line(prev,'nm',9.807,mkg,'#4fd8e8',true,1)}
if(cur){line(cur,'cv',1,mcv,'#ff6a4d',false,prog);line(cur,'nm',9.807,mkg,'#4fd8e8',false,prog);for(let i=0;i<cur.length*prog;i++)if(cur[i].knock>0){g.fillStyle='#ffb100';g.fillRect(X(cur[i].rpm)-2,h-B-5,4,5)}}
if(!cur){g.fillStyle='#f3f1e8';g.textAlign='center';g.font='600 14px UI,sans-serif';g.fillText('Toque em “Fazer puxada” para medir o motor',w/2,h/2)}}
function show(t){tab=t;el.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('on',b.dataset.tab===t));for(const k of['set','ecu','dyn'])$('#g_'+k).hidden=k!==t;el.classList.toggle('side',t==='set');dyn=null;({set:renderSet,ecu:renderEcu,dyn:renderDyno})[t]()}
el.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>show(b.dataset.tab));
return{open(){show(tab)},redraw(){if(tab==='ecu')drawMap();if(tab==='dyn')drawDyno(dyn?0:1)},
/* avança a animação da puxada e devolve o estado do som */
tick(dt){if(!dyn||!cur)return null;dyn.t+=dt;const f=Math.min(1,dyn.t/4.5),p=cur[Math.min(cur.length-1,Math.floor(f*(cur.length-1)))];drawDyno(f);
if(dyn.t>4.5){dyn=null;const b=$('#pull');if(b)b.disabled=false;numbers();api.changed();return null}return{rpm:p.rpm,boost:p.boost,throttle:1}}}}
