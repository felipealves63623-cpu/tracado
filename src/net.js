/* ===== Online: sala por código, com as mensagens passando por um servidor MQTT público ===== */
const Net=(()=>{
const BROKERS={E:'wss://broker.emqx.io:8084/mqtt',H:'wss://broker.hivemq.com:8884/mqtt'};
const ABC='ABCDEFGHJKMNPQRSTUVWXYZ23456789',MAXP=6,VER=2;
const rnd=n=>{const a=new Uint32Array(n);try{crypto.getRandomValues(a)}catch(e){for(let i=0;i<n;i++)a[i]=Math.random()*4e9}return[...a].map(v=>ABC[v%ABC.length]).join('')};
const clock=()=>performance.now();
/* ---------- MQTT 3.1.1 mínimo sobre WebSocket (só o necessário, sempre QoS 0) ---------- */
const enc=new TextEncoder(),dec=new TextDecoder();
const str=s=>{const b=enc.encode(s),o=new Uint8Array(b.length+2);o[0]=b.length>>8;o[1]=b.length&255;o.set(b,2);return o};
function packet(type,...parts){let len=0;for(const p of parts)len+=p.length;const head=[type];let l=len;do{let b=l%128;l=Math.floor(l/128);if(l)b|=128;head.push(b)}while(l);
const o=new Uint8Array(head.length+len);o.set(head);let i=head.length;for(const p of parts){o.set(p,i);i+=p.length}return o}
function mqtt(url,topic,will,onmsg,onclose){return new Promise((res,rej)=>{let ws,buf=new Uint8Array(0),ready=false,done=false,ping=0,timeout=0;
try{ws=new WebSocket(url,'mqtt')}catch(e){rej(e);return}
ws.binaryType='arraybuffer';
const fail=()=>{if(done)return;done=true;clearInterval(ping);clearTimeout(timeout);try{ws.close()}catch(e){}if(ready)onclose();else rej(new Error('sem conexão'))};
timeout=setTimeout(fail,7000);
const link={publish(o){if(!done&&ws.readyState===1&&ws.bufferedAmount<65536)ws.send(packet(0x30,str(topic),enc.encode(JSON.stringify(o))))},
 close(last){if(done)return;if(last)link.publish(last);done=true;clearInterval(ping);try{ws.send(new Uint8Array([0xe0,0]));ws.close()}catch(e){}}};
/* a mensagem de "testamento" avisa os outros se a conexão cair */
ws.onopen=()=>ws.send(packet(0x10,str('MQTT'),new Uint8Array([4,0x06,0,30]),str('trc'+rnd(12)),str(topic),str(JSON.stringify(will))));
ws.onclose=ws.onerror=fail;
ws.onmessage=e=>{const d=new Uint8Array(e.data);if(buf.length){const n=new Uint8Array(buf.length+d.length);n.set(buf);n.set(d,buf.length);buf=n}else buf=d;
 while(!done&&buf.length>=2){let len=0,mul=1,i=1;for(;;i++){if(i>=buf.length)return;len+=(buf[i]&127)*mul;mul*=128;if(!(buf[i]&128))break;if(i>=4){fail();return}}
  const start=i+1;if(len>65536){fail();return}if(buf.length<start+len)return;const type=buf[0]>>4,body=buf.slice(start,start+len);buf=buf.slice(start+len);
  if(type===2){if(body[1]!==0){fail();return}ws.send(packet(0x82,new Uint8Array([0,1]),str(topic),new Uint8Array([0])))}
  else if(type===9){ready=true;clearTimeout(timeout);ping=setInterval(()=>{if(ws.readyState===1)ws.send(new Uint8Array([0xc0,0]))},12000);res(link)}
  else if(type===3&&len<=8192){const tl=(body[0]<<8)|body[1];onmsg(dec.decode(body.subarray(2+tl)))}}}})}
/* ---------- tudo que chega de fora é conferido antes de ser usado ---------- */
const clean=s=>String(s==null?'':s).replace(/[<>&"'`\\\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e]/g,'').trim().slice(0,14);
const num=(v,a,b)=>typeof v==='number'&&isFinite(v)&&v>=a&&v<=b;
const isId=s=>typeof s==='string'&&/^[A-Z0-9]{8}$/.test(s),isBot=s=>typeof s==='string'&&/^A[0-7]$/.test(s);
const person=m=>({n:clean(m.n)||'Piloto',car:Cars.has(m.car)?m.car:'onca',paint:/^#[0-9a-fA-F]{6}$/.test(m.paint)?m.paint:'#c8261c'});
const config=c=>{c=c||{};return{track:Tracks.has(c.track)?c.track:'interlagos',laps:num(c.laps,1,10)?Math.round(c.laps):3,ai:num(c.ai,0,7)?Math.round(c.ai):0,level:num(c.level,0,2)?Math.round(c.level):1,sky:Object.prototype.hasOwnProperty.call(SKIES,c.sky)?c.sky:'tarde'}};
/* cada carro: id, x, y, rumo, u, v, giro, volante, rpm, freio, avanço, tempo final, melhor volta, voltas */
const LIM=[[-2e4,2e4],[-2e4,2e4],[-1e5,1e5],[-150,150],[-80,80],[-30,30],[-1.5,1.5],[0,30000],[0,1],[-1e6,1e6],[-1,1e5],[-1,1e5],[0,99]];
const state=a=>Array.isArray(a)&&a.length===LIM.length+1&&(isId(a[0])||isBot(a[0]))&&LIM.every(([lo,hi],i)=>num(a[i+1],lo,hi));
const gridOf=g=>{if(!Array.isArray(g)||g.length<1||g.length>8)return null;const seen=new Set(),out=[];for(const q of g){if(!q||!(isId(q.k)||isBot(q.k))||seen.has(q.k))return null;seen.add(q.k);out.push(Object.assign({k:q.k},person(q)))}return out};
const validCode=s=>typeof s==='string'&&new RegExp('^[EH]['+ABC+']{4}$').test(s);

/* ---------- sala ---------- */
async function connect({code,host,me,cfg,on}){
const id=rnd(8),peers=new Map(),S={id,host,me:person(me),peers,hostId:host?id:null,cfg:host?config(cfg):null,phase:'lobby',raceId:null,rtt:null,closed:false};
let link=null,offset=0,seq=0,timer=0,ticks=0,missing=0,tries=0,started=clock(),seen=clock(),timers=[];const samples=[],lastQ=new Map(),pending=[];
const hostNow=()=>clock()+offset;
const send=m=>link&&link.publish(Object.assign({v:VER,id},m));
const hello=()=>send(Object.assign({t:'hi'},S.me));
const room=()=>send({t:'room',cfg:S.cfg,phase:S.phase,members:[id,...peers.keys()]});
const ping=()=>S.hostId&&send({t:'ping',to:S.hostId,c:clock()});
function receive(raw){if(S.closed)return;let m;try{m=JSON.parse(raw)}catch(e){return}
 if(!m||typeof m!=='object'||m.v!==VER||!isId(m.id)||m.id===id)return;const now=clock();
 let p=peers.get(m.id);if(p)p.last=now;
 switch(m.t){
 case'hi':{if(!p){if(host&&peers.size>=MAXP-1)return;if(peers.size>=12)return;p={id:m.id,last:now};peers.set(m.id,p);Object.assign(p,person(m));if(host)room();hello();on.roster()}else{const q=person(m);if(q.n!==p.n||q.car!==p.car||q.paint!==p.paint){Object.assign(p,q);on.roster()}}break}
 case'room':{if(host)return;if(!S.hostId){S.hostId=m.id;ping()}if(m.id!==S.hostId)return;if(!Array.isArray(m.members))return;
  S.cfg=config(m.cfg);S.phase=m.phase==='race'?'race':'lobby';S.members=m.members.filter(isId).slice(0,MAXP);
  if(!S.members.includes(id)){if(S.members.length>=MAXP&&++missing>3){close();on.fail('A sala está cheia.')}}else missing=0;on.roster();break}
 case'ping':if(host&&m.to===id&&num(m.c,0,1e12))send({t:'pong',to:m.id,c:m.c,h:clock()});break;
 case'pong':{if(host||m.id!==S.hostId||m.to!==id||!num(m.c,0,1e12)||!num(m.h,0,1e12))return;const r=clock(),rtt=r-m.c;if(rtt<0||rtt>8000)return;
  samples.push({rtt,off:m.h-(m.c+r)/2});if(samples.length>12)samples.shift();const best=samples.reduce((a,b)=>b.rtt<a.rtt?b:a);offset=best.off;S.rtt=best.rtt;if(pending.length){const g=pending.pop();pending.length=0;on.go(g)}break}
 case'go':{if(host||m.id!==S.hostId||!isId(m.race)||m.race===S.raceId||!num(m.at,0,1e12)||!num(m.lights,1,12))return;const grid=gridOf(m.grid);if(!grid||!grid.some(q=>q.k===id))return;
  S.raceId=m.race;S.phase='race';lastQ.clear();const g={at:m.at,lights:m.lights,cfg:config(m.cfg),grid};if(samples.length)on.go(g);else{pending.push(g);ping()}break}
 case's':{if(m.race!==S.raceId||!S.raceId||!(p||m.id===S.hostId)||!num(m.q,0,1e9)||!num(m.T,0,1e12)||!Array.isArray(m.c)||m.c.length>8)return;if(m.q<=(lastQ.get(m.id)||0))return;lastQ.set(m.id,m.q);
  const cars=m.c.filter(a=>state(a)&&(a[0]===m.id||(m.id===S.hostId&&isBot(a[0]))));if(cars.length)on.state(m.T,cars);break}
 /* conexão que caiu sozinha: espera um tempo antes de desistir da pessoa */
 case'drop':break;
 case'bye':{if(!p&&m.id!==S.hostId)return;peers.delete(m.id);if(!host&&m.id===S.hostId){on.hostLeft()}else on.left(m.id);on.roster();break}}}
function tick(){ticks++;const now=clock();
 /* o celular pode congelar a página (por exemplo, ao mandar o convite): na volta ninguém é dado como ausente de imediato */
 if(now-seen>3500){for(const p of peers.values())p.last=now;started=now;samples.length=0}seen=now;
 if(!link){started=now;for(const p of peers.values())p.last=now;return}
 if(ticks%4===0)hello();
 if(host){if(ticks%3===0)room()}else if(S.hostId){if(samples.length<6||ticks%6===0)ping()}else if(now-started>12000){close();on.fail('Sala não encontrada. Confira o código ou peça um novo convite.');return}
 let changed=false;for(const[k,p]of peers){const limit=S.phase==='race'?7000:k===S.hostId?60000:15000;if(now-p.last<=limit)continue;peers.delete(k);changed=true;if(!host&&k===S.hostId){on.hostLeft();return}on.left(k)}if(changed)on.roster()}
function close(){if(S.closed)return;S.closed=true;clearInterval(timer);timers.forEach(clearTimeout);if(link)link.close({v:VER,t:'bye',id})}
const open=async c=>{const topic='tracado'+VER+'/'+c+'/r',l=await mqtt(BROKERS[c[0]],topic,{v:VER,t:'drop',id},receive,dropped);if(S.closed){l.close();return}link=l;S.code=c};
/* queda de conexão: tenta voltar para a mesma sala antes de desistir */
function dropped(){if(S.closed)return;link=null;tries=0;retry()}
function retry(){if(S.closed)return;const wait=[400,1500,3000,5000,8000][tries++];if(wait===undefined){close();on.fail('A conexão com o servidor caiu.');return}
 timers.push(setTimeout(()=>open(S.code).then(()=>{if(!S.closed){hello();if(host)room()}},retry),wait))}
if(host){let ok=false;for(const letter of['E','H']){try{await open(letter+rnd(4));ok=true;break}catch(e){}}if(!ok)throw new Error('sem conexão')}else await open(code);
timer=setInterval(tick,500);hello();if(host)room();
return Object.assign(S,{close,hostNow,
 setMe(m){S.me=person(m);hello()},
 setCfg(c){if(!host)return;S.cfg=config(c);room()},
 setPhase(v){if(!host)return;S.phase=v;room()},
 /* o anfitrião marca a largada no próprio relógio e repete o aviso para o caso de perda */
 start(grid){const race=rnd(8),msg={t:'go',race,at:clock()+4000,lights:4.2+Math.random()*1.4,cfg:S.cfg,grid};S.raceId=race;S.phase='race';lastQ.clear();
  for(const d of[0,350,1100,2400])timers.push(setTimeout(()=>send(msg),d));room();return{at:msg.at,lights:msg.lights,cfg:S.cfg,grid}},
 sendState(cars){send({t:'s',race:S.raceId,q:++seq,T:Math.round(hostNow()),c:cars})}})}
return{BROKERS,connect,validCode,clean,MAXP}})();
