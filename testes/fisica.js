/* Testes numéricos da física. Uso: node testes/fisica.js [carro] [pista] */
const fs=require('fs'),path=require('path');
const ler=n=>fs.readFileSync(path.join(__dirname,'..','src',n),'utf8');
const {Tracks,Cars,Phys:P}=new Function(['dados.js','track.js','cars.js','phys.js'].map(ler).join('\n')+';return {Tracks,Cars,Phys}')();
const DT=.001,AUX={abs:true,tc:true,auto:true,steerHelp:true,esc:process.env.ESC!=='0'};
const mk=(C,o={},e)=>{const c=P.create(C,Cars.set0(C.id),e||Cars.ecu0(C.id),Object.assign({},AUX,o));c.place(0,0,0,0,-1);return c};
const [qCar,qTrack]=process.argv.slice(2);
const carros=Cars.list.filter(c=>!qCar||qCar==='-'||c.id===qCar);
if(!process.env.SO_VOLTAS)for(const C of carros){
 const d=P.dyno(C,Cars.ecu0(C.id)),pk=d.reduce((a,b)=>b.cv>a.cv?b:a),tq=d.reduce((a,b)=>b.nm>a.nm?b:a);
 let out=`${C.id.padEnd(12)} ${pk.cv.toFixed(0)}cv@${pk.rpm} ${(tq.nm/9.807).toFixed(0)}kgfm@${tq.rpm} knock ${d.filter(x=>x.knock>0).length}`;
 {const c=mk(C);let t=0,m={},mx=0;while(t<45){c.step({steer:0,throttle:1,brake:0},DT,null);t+=DT;for(const v of[100,200])if(!m[v]&&c.u*3.6>=v)m[v]=t.toFixed(2);mx=Math.max(mx,c.u)}out+=` | 0-100 ${m[100]} 0-200 ${m[200]||'-'} vmax ${(mx*3.6).toFixed(0)} m${c.gear} y ${c.y.toFixed(2)}`}
 for(const abs of[true,false]){const c=mk(C,{abs});c.place(0,0,0,27.78,-1);c.w.forEach(w=>{w.temp=C.topt;w.core=C.topt});let t=0;while(c.u>.3&&t<12){c.step({steer:0,throttle:0,brake:1},DT,null);t+=DT}out+=` | ${abs?'abs':'seco'} ${c.x.toFixed(1)}m`}
 out+=' | g';
 for(const v of[22,45]){let best=0;for(let st=.2;st<=1.001;st+=.1){const c=mk(C);c.place(0,0,0,v,-1);c.w.forEach(w=>{w.temp=C.topt;w.core=C.topt});let t=0;while(t<5){c.step({steer:st,throttle:Math.max(0,Math.min(1,(v-c.u)*.5+.25)),brake:0},DT,null);t+=DT}const g=Math.abs(c.u*c.r)/9.81;if(Math.abs(c.v)<4&&isFinite(g))best=Math.max(best,g)}out+=` ${best.toFixed(2)}`}
 {const c=mk(C);for(let i=0;i<4000;i++)c.step({steer:0,throttle:0,brake:0},DT,null);out+=` | parado v=${Math.hypot(c.u,c.v).toFixed(4)} rpm ${c.rpm.toFixed(0)}`;for(let i=0;i<3000;i++)c.step({steer:0,throttle:0,brake:1},DT,null);out+=` ré ${c.gear} ${c.u.toFixed(1)}`}
 console.log(out)}
/* voltas com o piloto automático, no mesmo passo usado pelos adversários (2 ms) */
const pistas=Tracks.list.filter(t=>!qTrack||qTrack==='-'||t.id===qTrack);
const ritmo=+(process.env.RITMO||.92),chuva=!!process.env.CHUVA;
for(const t of pistas){const T=Tracks.get(t.id);T.grip=chuva?.76:1;let minW=1e9,zr=[0,0],ms=0;for(let i=0;i<T.N;i++){minW=Math.min(minW,T.wl[i],T.wr[i]);zr=[Math.min(zr[0],T.z[i]),Math.max(zr[1],T.z[i])];ms=Math.max(ms,Math.abs(T.slope[i]))}
 console.log(`== ${t.id} ${T.length.toFixed(0)} m, muro mín ${minW.toFixed(1)}, relevo ${zr[0].toFixed(0)}..${zr[1].toFixed(0)} m, rampa máx ${(ms*100).toFixed(1)}%`);
 for(const C of carros){const c=mk(C,{fuelUse:1,damage:true}),prof=P.aiProfile(C,T,ritmo),i=T.N-60,st={i};let bmax=0,fmin=1;c.place(T.px[i],T.py[i],Math.atan2(T.ty[i],T.tx[i]),0,i,T);
  let tm=0,last=i,laps=[],ls=0,off=0,maxd=0,hits=0,vmax=0,inp,k=0,where=[];
  while(tm<700&&laps.length<2){if(k%5===0)inp=P.pilot(c,T,prof,st);c.step(inp,.002,T);tm+=.002;k++;const j=st.i;if(last>T.N-40&&j<40){if(ls)laps.push(tm-ls);ls=tm}last=j;const d=Math.abs(T.nearest(c.x,c.y,j).d);maxd=Math.max(maxd,d);if(d>T.HW+1.4){off+=.002;if(where.length<6&&!where.includes((j/T.N).toFixed(2)))where.push((j/T.N).toFixed(2))}bmax=Math.max(bmax,c.bt[0],c.bt[1]);fmin=Math.min(fmin,c.fade);if(c.hit>1){hits++;c.hit=0}vmax=Math.max(vmax,c.u);if(!isFinite(c.x)){console.log('NaN!');break}}
  console.log(`   ${C.id.padEnd(12)} voltas ${laps.map(x=>x.toFixed(2)).join(' ')||'nenhuma'} fora ${off.toFixed(1)}s ${where.join(',')} dmax ${maxd.toFixed(1)} batidas ${hits} vmax ${(vmax*3.6).toFixed(0)} pneu ${Math.max(...c.w.map(w=>w.temp)).toFixed(0)}° gasto ${(Math.max(...c.w.map(w=>w.wear))*100).toFixed(1)}% freio ${bmax.toFixed(0)}° fade ${fmin.toFixed(2)} comb ${(c.used/(tm/(laps.length?laps.reduce((a,b)=>a+b)/laps.length:tm))).toFixed(2)} L/volta`)}}
