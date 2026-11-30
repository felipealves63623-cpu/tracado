/* ===== Volante (Logitech G920 e outros): calibração, leitura e force feedback =====
   Fonte nativa: o programa de PC (pc/) expõe window.pcJogo e lê o volante pelo DirectInput, com force feedback.
   Fonte do navegador: Gamepad API, sem force feedback (o navegador não manda força para volantes).
   Convenção: direção -1 (esquerda) .. +1 (direita); força constante +1 empurra o volante para a direita. */
const Volante=(()=>{
const clamp=(v,a,b)=>v<a?a:v>b?b:v,smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const PADRAO={map:null,hub:900,giro:450,forca:.7,peso:1,pista:.6,inverte:false,embreagem:false};
const nat=typeof window!=='undefined'&&window.pcJogo?window.pcJogo:null;
let estado={a:[],b:[],nome:'',ff:false,ok:false,fonte:nat?'pc':'web'},avisos=[],cfg=Object.assign({},PADRAO);
const ouvintes=new Set();
if(nat)nat.onVolante(m=>{
 if(m.t==='s'){estado.a=m.a.map(v=>v/10000);const b=[];for(let i=0;i<16;i++){const v=parseInt(m.b.substr(i*2,2),16);for(let j=0;j<8;j++)b.push(!!(v>>j&1))}estado.b=b;estado.pov=m.p;estado.ok=true}
 else if(m.t==='dev'){estado.nome=m.nome;estado.ff=!!m.ff;estado.ok=true;avisos.push('Volante conectado: '+m.nome+(m.ff?' (com force feedback)':''));nat.ganho(cfg.forca)}
 else if(m.t==='nodev'){if(estado.ok)avisos.push('Volante desconectado');estado.ok=false;estado.a=[];estado.b=[]}
 else if(m.t==='ff'&&!m.ok)avisos.push('O volante não aceitou o force feedback ('+m.err+')');
 ouvintes.forEach(f=>f())});
/* no navegador: primeiro controle conectado que pareça volante (ou o primeiro de todos) */
function padWeb(){if(nat)return null;let ps=[];try{ps=[...(navigator.getGamepads?navigator.getGamepads():[])].filter(p=>p&&p.connected)}catch(e){}
 return ps.find(p=>/wheel|volante|g9\d\d|g29|driving force|racing/i.test(p.id))||ps[0]||null}
function ler(){if(nat)return estado;const p=padWeb();if(!p){estado.ok=false;return estado}
 estado={a:p.axes.slice(),b:p.buttons.map(x=>x.pressed||x.value>.5),nome:p.id,ff:false,ok:true,fonte:'web'};return estado}

/* ---------- mapeamento ---------- */
const eixo=(s,m)=>m&&s.a[m.i]!==undefined?s.a[m.i]:null;
function pedal(s,m){const v=eixo(s,m);if(v===null)return 0;return clamp((v-m.solto)/((m.fundo-m.solto)||1),0,1)}
function direcao(s,m){const v=eixo(s,m);if(v===null)return 0;const d=(v-m.c)/((m.r-m.c)||1);const k=cfg.hub/Math.max(90,cfg.giro);return clamp(d*k,-1,1)}
const botao=(s,i)=>i!=null&&i>=0&&!!s.b[i];
let prevB=[],hMarcha=null;
/* aplica o volante sobre inp e devolve eventos de botão (borda de subida) */
function aplicar(inp){const s=ler(),m=cfg.map;if(!s.ok||!m||!m.dir)return null;
 inp.steer=direcao(s,m.dir);inp.throttle=pedal(s,m.acel);inp.brake=pedal(s,m.freio);
 const emb=m.emb?pedal(s,m.emb):1;const ev={subir:false,descer:false,cam:false,pausa:false,marcha:null,embreagem:emb};
 const borda=i=>botao(s,i)&&!prevB[i];
 ev.subir=borda(m.subir);ev.descer=borda(m.descer);ev.cam=borda(m.cam);ev.pausa=borda(m.pausa);
 if(m.h){let g=null;m.h.forEach((bi,k)=>{if(botao(s,bi))g=k===6?-1:k+1});if(g!==null&&g!==hMarcha&&(!cfg.embreagem||!m.emb||emb>.5))hMarcha=g;ev.marcha=hMarcha}
 prevB=s.b.slice();return ev}

/* ---------- force feedback ---------- */
let ultimo='',tranco=0,trancoDir=1,tVib=0;
function enviar(cf,mola,amort,vib,freq){if(!nat)return;const s=`F ${cf.toFixed(3)} ${mola.toFixed(3)} ${amort.toFixed(3)} ${vib.toFixed(3)} ${freq.toFixed(1)}`;if(s!==ultimo){ultimo=s;nat.forca(s)}}
function forcas(ent,dt){if(!nat||!estado.ff||!cfg.map)return;const c=ent.car,S=ent.spec,v=Math.hypot(c.u,c.v),w=c.w;
 /* torque de alinhamento: soma das forças laterais na frente vezes o rastro do pneu, que some quando a frente escorrega */
 const carga=S.M*9.81*S.B/S.L,fy=(w[0].fy+w[1].fy)/carga,rho=(w[0].slip+w[1].slip)/2,rastro=.18+.82*(1-smooth(.55,1.3,rho));
 let cf=Math.tanh(fy*rastro*1.15*cfg.peso)*.85*smooth(.5,4,v);
 /* trancos de batida */
 if(tranco>0){tranco-=dt;cf+=trancoDir*Math.min(1,tranco*8)}
 /* pista: zebra treme forte, terra, grama e brita tremem fino */
 let vib=0,freq=30;const zebra=w.some(q=>q.surf===1),fora=w.filter(q=>q.surf>=2).length;
 if(zebra){vib=.35;freq=clamp(v*1.3,12,60)}else if(fora){vib=.06+.05*fora*Math.min(1,v/25);freq=clamp(18+v*.6,18,45)}
 vib*=cfg.pista;
 const mola=.08*(1-smooth(2,8,v)),amort=.12+.18*smooth(0,30,v);
 if(cfg.inverte)cf=-cf;
 enviar(clamp(cf,-1,1),mola,amort,vib,freq)}
function batida(h){if(h<1.5)return;tranco=Math.min(.25,.05+h*.012);trancoDir=Math.random()<.5?-1:1}
function parar(){enviar(0,estado.ok?.15:0,.1,0,30)}

/* ---------- calibração ---------- */
const PASSOS=[
 {k:'centro',t:'Deixe o volante no centro e os pedais soltos.',dica:'Toque em Próximo quando estiver assim.'},
 {k:'dir',t:'Gire o volante todo para a DIREITA e segure.',tipo:'eixo'},
 {k:'acel',t:'Pise fundo no ACELERADOR e segure.',tipo:'eixo'},
 {k:'freio',t:'Pise fundo no FREIO e segure.',tipo:'eixo'},
 {k:'emb',t:'Pise na EMBREAGEM e segure.',tipo:'eixo',pular:true},
 {k:'subir',t:'Puxe a borboleta da DIREITA (sobe marcha).',tipo:'botao',pular:true},
 {k:'descer',t:'Puxe a borboleta da ESQUERDA (reduz marcha).',tipo:'botao',pular:true},
 {k:'cam',t:'Aperte o botão que vai trocar a CÂMERA.',tipo:'botao',pular:true},
 {k:'pausa',t:'Aperte o botão de PAUSA.',tipo:'botao',pular:true},
 {k:'h',t:'Câmbio H: engate a 1ª marcha.',tipo:'h',pular:true}];
const HN=['1ª','2ª','3ª','4ª','5ª','6ª','ré'];
function calibrar(el,fim,salvar){let p=0,repouso=null,usados=new Set(),novo={},achado=null,hIdx=0,raf=0,base=[];
 const s0=ler();if(!s0.ok){el.innerHTML='<p class="vol-msg">Nenhum volante encontrado. Ligue o volante (no PC, com o Logitech G HUB aberto) e tente de novo.</p><button type="button" class="btn" id="vcFim">Voltar</button>';el.querySelector('#vcFim').onclick=fim;return}
 function desenha(){const P=PASSOS[p],tit=P.k==='h'?`Câmbio H: engate a ${HN[hIdx]}.`:P.t;
  el.innerHTML=`<div class="vol-cal"><small>Passo ${p+1} de ${PASSOS.length}</small><h3>${tit}</h3><p>${P.dica||(P.tipo==='eixo'?'O jogo reconhece sozinho o eixo que você mexer.':'O jogo reconhece o botão que você apertar.')}</p>
  <div class="vol-barras" id="vcBar"></div><p class="vol-ok" id="vcOk"></p>
  <div class="vol-bts"><button type="button" class="btn ghost" id="vcCan">Cancelar</button>${P.pular?'<button type="button" class="btn ghost" id="vcPula">Pular</button>':''}<button type="button" class="btn" id="vcProx" ${P.k==='centro'?'':'disabled'}>Próximo</button></div></div>`;
  el.querySelector('#vcCan').onclick=()=>{cancelAnimationFrame(raf);fim()};
  if(P.pular)el.querySelector('#vcPula').onclick=()=>{if(P.k==='h'){novo.h=null}avanca()};
  el.querySelector('#vcProx').onclick=confirma;base=ler().b.slice();achado=null}
 function confirma(){const P=PASSOS[p],s=ler();
  if(P.k==='centro'){repouso=s.a.slice();return avanca()}
  if(!achado)return;
  if(P.tipo==='eixo'){const i=achado.i;usados.add(i);if(P.k==='dir')novo.dir={i,c:repouso[i],r:achado.v};else novo[P.k]={i,solto:repouso[i],fundo:achado.v}}
  else if(P.tipo==='botao'){novo[P.k]=achado.i}
  else if(P.tipo==='h'){(novo.h=novo.h||[])[hIdx]=achado.i;if(++hIdx<7){desenha();return}}
  avanca()}
 function avanca(){p++;if(p>=PASSOS.length){cancelAnimationFrame(raf);cfg.map=novo;salvar(cfg);el.innerHTML='<p class="vol-msg">Volante calibrado.</p><button type="button" class="btn" id="vcFim">Voltar às opções</button>';el.querySelector('#vcFim').onclick=fim;return}desenha()}
 function tick(){raf=requestAnimationFrame(tick);const P=PASSOS[p],s=ler();if(!s.ok)return;const bar=el.querySelector('#vcBar'),ok=el.querySelector('#vcOk'),bt=el.querySelector('#vcProx');if(!bar)return;
  if(P.tipo==='eixo'&&repouso){let best=null;s.a.forEach((v,i)=>{if(usados.has(i))return;const d=Math.abs(v-repouso[i]);if(d>.4&&(!best||d>best.d))best={i,v,d}});
   if(best&&(!achado||best.d>=achado.d*.9))achado=best;bt.disabled=!achado;ok.textContent=achado?`Reconhecido: eixo ${achado.i+1}`:''}
  else if(P.tipo==='botao'||P.tipo==='h'){const i=s.b.findIndex((x,k)=>x&&!base[k]);if(i>=0)achado={i};bt.disabled=!achado;ok.textContent=achado?`Reconhecido: botão ${achado.i+1}`:''}
  bar.innerHTML=s.a.map((v,i)=>`<i style="--v:${((v+1)/2*100).toFixed(1)}%" ${usados.has(i)?'class="u"':''}></i>`).join('')}
 desenha();tick()}

return{
 PADRAO,nativo:!!nat,
 config(c){cfg=Object.assign({},PADRAO,c||{});if(nat&&estado.ff)nat.ganho(cfg.forca);return cfg},
 estado:()=>ler(),
 ativo(){const s=ler();return s.ok&&!!(cfg.map&&cfg.map.dir)},
 aplicar,forcas,batida,parar,calibrar,
 avisos(){const a=avisos;avisos=[];return a},
 ouvir(f){ouvintes.add(f);return()=>ouvintes.delete(f)}}})();
