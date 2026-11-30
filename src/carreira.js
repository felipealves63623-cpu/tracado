/* ===== Carreira: campeonatos, prêmios, compra de carros e conquistas (só regras; a tela fica em app.js) ===== */
const Career=(()=>{
const PRICE={quati:0,tatu:10000,boi:22000,gaviao:28000,lince:30000,lobo:32000,carcara:45000,onca:55000,jaguatirica:90000};
const PTS=[25,18,15,12,10,8,6,4],SHARE=[1,.7,.5,.34,.24,.18,.12,.1],FINAL=[1,.5,.25];
const R=(track,sky,laps)=>({track,sky,laps});
const SERIES=[
{id:'anos90',nome:'Troféu Anos 90',desc:'Hatches dos anos 90, adversários calmos. É por aqui que se começa.',cars:['quati'],ai:0,prize:6000,bonus:8000,rounds:[R('serra','tarde',3),R('interlagos','dia',3),R('brands','nublado',3)]},
{id:'tatu',nome:'Copa Tatu',desc:'Hatches de copa, todos iguais, em pistas apertadas.',cars:['tatu'],ai:1,prize:8000,bonus:10000,rounds:[R('jacarepagua','dia',3),R('norisring','tarde',4),R('zandvoort','nublado',3)]},
{id:'turbo',nome:'Desafio Turbo',desc:'Sedãs turbo com tração integral. Tem etapa noturna.',cars:['gaviao'],ai:1,prize:10000,bonus:14000,rounds:[R('spielberg','tarde',3),R('interlagos','noite',3),R('monza','dia',3)]},
{id:'pesados',nome:'Brutos do Asfalto',desc:'Caminhões de corrida: freie muito antes.',cars:['boi'],ai:1,prize:10000,bonus:13000,rounds:[R('norisring','dia',3),R('jacarepagua','tarde',2),R('montreal','nublado',3)]},
{id:'rali',nome:'Rali Misto',desc:'Estradas de serra com trechos de terra e de asfalto. Pneu misto rende na terra; pneu de pista, no asfalto.',cars:['lince','lobo'],ai:1,prize:13000,bonus:18000,rounds:[R('canastra','dia',3),R('estradareal','tarde',3),R('canastra','chuva',2)]},
{id:'chuva',nome:'Mestres da Chuva',desc:'Sedãs de rali na pista molhada. Leve pneus de chuva.',cars:['lobo'],ai:1,prize:12000,bonus:16000,rounds:[R('serra','chuva',3),R('spa','chuva',2),R('nurburgring','chuva',3)]},
{id:'cupe',nome:'Super Cupês',desc:'Cupês e sedãs turbinados contra rivais rápidos.',cars:['onca','lobo'],ai:2,prize:15000,bonus:22000,rounds:[R('silverstone','dia',3),R('montreal','tarde',3),R('interlagos','noite',3)]},
{id:'resist',nome:'Resistência Noturna',desc:'Seis voltas em Spa à noite, com consumo e desgaste 4 vezes mais rápidos. Planeje a parada.',cars:['gaviao','lobo','onca'],ai:1,prize:36000,bonus:18000,wear:4,stops:true,rounds:[R('spa','noite',6)]},
{id:'formula',nome:'Fórmula Carcará',desc:'Monopostos. Muita asa, pouca margem de erro.',cars:['carcara'],ai:2,prize:18000,bonus:28000,rounds:[R('spielberg','dia',4),R('zandvoort','tarde',4),R('interlagos','dia',4)]},
{id:'gt',nome:'Grande Prêmio GT',desc:'A final: gran turismo em quatro autódromos.',cars:['jaguatirica'],ai:2,prize:24000,bonus:50000,rounds:[R('monza','dia',3),R('silverstone','nublado',3),R('spa','tarde',3),R('interlagos','noite',4)]}];
const ACH=[['vitoria','Primeira vitória','Vença uma corrida'],['limpa','Prova limpa','Vença sem bater nem sair da pista'],['noite','Dono da noite','Vença à noite'],['chuva','Pé na água','Vença na chuva'],['dificil','Sem moleza','Vença contra rivais no Difícil'],['boxes','Trabalho de equipe','Complete uma parada nos boxes'],['v200','200 por hora','Passe de 200 km/h'],['v300','300 por hora','Passe de 300 km/h'],['campeao','Campeão','Ganhe um campeonato'],['colecao','Garagem cheia','Tenha todos os carros'],['lenda','Lenda do Freio','Ganhe todos os campeonatos']];
const get=id=>SERIES.find(s=>s.id===id);
const int=(v,a,b,d)=>Number.isInteger(v)&&v>=a&&v<=b?v:d;
/* conserta o que veio salvo */
function fix(c){c=c&&typeof c==='object'?c:{};const o={money:Number.isFinite(c.money)&&c.money>0?Math.round(c.money):0,owned:['quati'],done:{},prog:{},ach:{},races:int(c.races,0,1e6,0),wins:int(c.wins,0,1e6,0)};
 if(Array.isArray(c.owned))for(const id of c.owned)if(id in PRICE&&!o.owned.includes(id))o.owned.push(id);
 for(const s of SERIES){const d=c.done&&c.done[s.id];if(int(d,1,8,0))o.done[s.id]=d;const p=c.prog&&c.prog[s.id];
  if(p&&int(p.round,1,s.rounds.length-1,0)&&s.cars.includes(p.car)&&p.pts&&typeof p.pts==='object'){const pts={};for(const k in p.pts)if(Number.isFinite(p.pts[k]))pts[k]=p.pts[k];o.prog[s.id]={round:p.round,car:p.car,pts}}}
 for(const[id]of ACH)if(c.ach&&c.ach[id])o.ach[id]=1;return o}
const unlocked=(c,id)=>{const i=SERIES.findIndex(s=>s.id===id);return i===0||i>0&&c.done[SERIES[i-1].id]<=3};
const grant=(c,id)=>{if(c.ach[id])return null;c.ach[id]=1;return ACH.find(a=>a[0]===id)[1]};
function buy(c,id){if(c.owned.includes(id)||!(id in PRICE)||c.money<PRICE[id])return false;c.money-=PRICE[id];c.owned.push(id);return true}
/* etapa que vem a seguir neste campeonato */
function event(c,id,car){const s=get(id);if(!s||!unlocked(c,id))return null;const p=c.prog[id],use=p?p.car:car;if(!s.cars.includes(use)||!c.owned.includes(use))return null;const round=p?p.round:0;
 return Object.assign({series:id,round,car:use,ai:s.ai,opp:5,wear:s.wear!=null?s.wear:null,stops:!!s.stops},s.rounds[round])}
const sortStand=(pts,last)=>Object.keys(pts).sort((a,b)=>pts[b]-pts[a]||last.indexOf(a)-last.indexOf(b)).map(n=>({n,p:pts[n]}));
/* registra o resultado: order é a lista de nomes na ordem de chegada; o jogador é 'Você'; damage vai de 0 a 1 */
function finish(c,ev,order,damage){const s=get(ev.series),pos=order.indexOf('Você'),p=c.prog[s.id]||{round:0,car:ev.car,pts:{}};
 order.forEach((n,i)=>p.pts[n]=(p.pts[n]||0)+(PTS[i]||0));
 const prize=Math.round(s.prize*(SHARE[pos]||0)/100)*100,repair=Math.min(prize+c.money,Math.round(Math.min(1,damage)*s.prize*.6/100)*100),stand=sortStand(p.pts,order);
 const out={series:s,round:ev.round,pos:pos+1,prize,repair,stand,over:ev.round+1>=s.rounds.length,place:stand.findIndex(q=>q.n==='Você')+1,bonus:0,opened:null};
 c.races++;if(pos===0)c.wins++;
 if(out.over){delete c.prog[s.id];const i=SERIES.indexOf(s),next=SERIES[i+1],was=next&&unlocked(c,next.id);out.bonus=Math.round(s.bonus*(FINAL[out.place-1]||0));
  if(!c.done[s.id]||out.place<c.done[s.id])c.done[s.id]=out.place;if(next&&!was&&unlocked(c,next.id))out.opened=next}
 else{p.round=ev.round+1;c.prog[s.id]=p}
 c.money=Math.max(0,c.money+prize+out.bonus-repair);return out}
return{SERIES,PRICE,ACH,get,fix,unlocked,grant,buy,event,finish,sortStand}})();
