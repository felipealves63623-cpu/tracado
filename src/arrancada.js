/* ===== Arrancada: regras, árvore de luzes, cronometragem e piloto da outra pista =====
   Segue o funcionamento real:
   - Os carros se alinham: primeiro acende o pré-estágio, depois o estágio (carro na linha).
   - Árvore Sportsman: três âmbares em sequência a cada 0,5 s e verde 0,5 s depois do último.
     Árvore Pro: os três âmbares juntos e verde 0,4 s depois.
   - Tempo de reação (TR) = do verde até o carro deixar o feixe de estágio (rollout de ~30 cm).
     Sair antes do verde = queimar a largada (luz vermelha) e perder a disputa.
   - O cronômetro (TE) só começa quando o carro deixa o feixe; parciais em 60 pés, 330 pés,
     1/8 de milha, 1.000 pés, 1/4 de milha, 1/2 milha, 1.000 m e 2.000 m, conforme a distância.
   - Velocidade de chegada medida nos últimos 66 pés (20,12 m), como na pista.
   - Vence quem cruza primeiro: menor TR + TE. */
const Arrancada=(()=>{
const ROLLOUT=.30,TRAP=20.12;
const DIST=[{m:201.17,nome:'201 m',sub:'1/8 de milha'},{m:402.34,nome:'402 m',sub:'1/4 de milha'},{m:804.67,nome:'805 m',sub:'1/2 milha'},{m:1000,nome:'1.000 m',sub:'reta longa'},{m:2000,nome:'2.000 m',sub:'reta longa'}];
const MARCAS=[{m:18.29,nome:'60 pés (18 m)'},{m:100.58,nome:'330 pés (101 m)'},{m:201.17,nome:'1/8 de milha (201 m)'},{m:304.8,nome:'1.000 pés (305 m)'},{m:402.34,nome:'1/4 de milha (402 m)'},{m:804.67,nome:'1/2 milha (805 m)'},{m:1000,nome:'1.000 m'},{m:2000,nome:'2.000 m'}];
const ARVORE={sportsman:{nome:'Sportsman (0,5 s)',ambar:[0,.5,1],verde:1.5},pro:{nome:'Pro (0,4 s)',ambar:[0,0,0],verde:.4}};
const PRE=.6,STAGE=1.4;

/* d: distância (m); arvore: 'sportsman' | 'pro'; pistas: [{ent, lado, frente0, sx, sy, tx, ty}] */
function nova(d,arvore,pistas){const a=ARVORE[arvore]||ARVORE.sportsman;
 return{dist:d,arvore:a,t:0,arvoreEm:STAGE+.9+Math.random()*1.4,verdeEm:null,fim:0,acabou:false,
  pistas:pistas.map(p=>Object.assign({pos:0,ant:0,saiu:null,tr:null,queimou:false,marcas:{},trapEm:null,chegou:null,vel:null,vmax:0},p))}}
/* luzes de cada pista para desenhar a árvore */
function luzes(A,p){const t=A.t,ini=A.arvoreEm,v=ini+A.arvore.verde;
 return{pre:t>=PRE&&p.pos<ROLLOUT+.15,stage:t>=STAGE&&p.pos<ROLLOUT,
  ambar:A.arvore.ambar.map(x=>t>=ini+x&&t<v&&!p.queimou),verde:t>=v&&!p.queimou,vermelho:p.queimou}}
const fase=A=>A.t<STAGE?'alinhando':A.verdeEm==null?'arvore':A.acabou?'fim':'correndo';
/* avança o relógio; pos = distância percorrida pela frente do carro desde a posição de estágio */
function passo(A,h,posDe){A.t+=h;const v=A.arvoreEm+A.arvore.verde;if(A.verdeEm==null&&A.t>=v)A.verdeEm=v;
 for(const p of A.pistas){p.ant=p.pos;p.pos=posDe(p);const t=A.t;
  const cruzou=m=>p.ant<m&&p.pos>=m?t-h*(p.pos-m)/Math.max(1e-6,p.pos-p.ant):null;
  if(p.saiu==null){const c=cruzou(ROLLOUT);if(c!=null){p.saiu=c;if(A.verdeEm==null||c<A.verdeEm){p.queimou=true;p.tr=c-v}else p.tr=c-A.verdeEm}continue}
  for(const M of MARCAS){if(M.m>A.dist+.01||p.marcas[M.m]!=null)continue;const c=cruzou(M.m+ROLLOUT);if(c!=null)p.marcas[M.m]=c-p.saiu}
  if(p.trapEm==null){const c=cruzou(A.dist-TRAP+ROLLOUT);if(c!=null)p.trapEm=c}
  if(p.chegou==null){const c=cruzou(A.dist+ROLLOUT);if(c!=null){p.chegou=c-p.saiu;p.vel=TRAP/Math.max(.05,c-p.trapEm)*3.6}}}
 /* termina quando todos cruzam, ou 8 s depois do primeiro */
 const ch=A.pistas.filter(p=>p.chegou!=null);if(!A.acabou&&ch.length&&(ch.length===A.pistas.length||A.t-Math.min(...ch.map(p=>p.saiu+p.chegou))>8))A.acabou=true;
 if(A.acabou)A.fim+=h}
/* classificação: queimar perde; entre dois que queimaram perde quem queimou antes */
function resultado(A){const total=p=>p.chegou==null?1e9:p.tr+p.chegou;
 return[...A.pistas].sort((a,b)=>a.queimou!==b.queimou?(a.queimou?1:-1):a.queimou?b.tr-a.tr:total(a)-total(b))}
/* piloto da outra pista: mantém a faixa, acelera tudo, troca no automático e freia depois da chegada */
function piloto(A,p,car,T,prof){const st=p.ps||(p.ps={i:p.idx0||0,off:0});const n=T.nearest(car.x,car.y,st.i);st.off=p.lado-T.line[T.wrap(n.i+20)];
 const pass=p.chegou!=null||p.pos>A.dist+ROLLOUT,base=Phys.pilot(car,T,pass?prof.para:prof.vai,st);
 /* solta o transbrake no instante p.reacao em relação ao verde (negativo = antecipa no último âmbar) */
 if(A.t<A.arvoreEm+A.arvore.verde+(p.reacao??.15))return{steer:0,throttle:1,brake:1,hold:true};
 return pass?{steer:base.steer,throttle:0,brake:Math.max(.55,base.brake)}:{steer:base.steer,throttle:1,brake:0}}
/* reação de um piloto do computador: quase sempre entre 0,00 e 0,15 s de TR; às vezes queima */
const reacaoBot=nivel=>Math.random()<.04?-.45:[-.05,-.12,-.17][nivel]+Math.random()*[.3,.22,.14][nivel];
const fmtS=(v,n=3)=>v==null?'–':v.toFixed(n).replace('.',',');
return{reacaoBot,ROLLOUT,TRAP,DIST,MARCAS,ARVORE,nova,passo,luzes,fase,resultado,piloto,fmtS}})();
