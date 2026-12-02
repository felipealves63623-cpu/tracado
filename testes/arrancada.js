/* Arrancada simulada com o piloto automático em cada carro. Uso: node testes/arrancada.js [carro] [metros] */
const fs=require('fs'),path=require('path');
const ler=n=>fs.readFileSync(path.join(__dirname,'..','src',n),'utf8');
const {Tracks,Cars,Phys,Arrancada:A}=new Function(['dados.js','track.js','cars.js','phys.js','arrancada.js'].map(ler).join('\n')+';return {Tracks,Cars,Phys,Arrancada}')();
const T=Tracks.get('arrancada'),H=.001,[qc,qd]=process.argv.slice(2);
const dist=qd?+qd:402.34,cars=Cars.list.filter(c=>!qc||qc==='-'||c.id===qc);
const prof={vai:new Float32Array(T.N).fill(150),para:new Float32Array(T.N).fill(0)};
console.log(`distância ${dist} m   (piloto solta 0,15 s antes do verde)`);
for(const C of cars){
 const car=Phys.create(C,Cars.set0(C.id),Cars.ecu0(C.id),{abs:true,tc:true,auto:true,steerHelp:true,esc:true,damage:false,fuelUse:0,wearUse:0});
 const i0=T.wrap(Math.round(-C.len[0]/T.ds));car.place(T.px[i0]+T.nx[i0]*3,T.py[i0]+T.ny[i0]*3,0,0,i0,T);car.w.forEach(w=>{w.temp=C.topt;w.core=C.topt});
 const p={ent:null,lado:3,sx:car.x+C.len[0],sy:car.y,idx0:i0,reacao:-.15};const D=A.nova(dist,'sportsman',[p]);D.arvoreEm=2;const q=D.pistas[0];
 const pos=()=>car.x+C.len[0]-q.sx;let vmax=0,ymax=0;
 while(D.t<120&&!(D.acabou&&car.u<1)){const inp=A.piloto(D,q,car,T,prof);car.step(inp,H,T);A.passo(D,H,pos);vmax=Math.max(vmax,car.u);ymax=Math.max(ymax,Math.abs(car.y-3))}
 const m=A.MARCAS.filter(M=>M.m<=dist).map(M=>`${M.nome.split(' (')[0]} ${A.fmtS(q.marcas[M.m])}`).join(' | ');
 console.log(`${C.id.padEnd(11)} TR ${A.fmtS(q.tr)} TE ${A.fmtS(q.chegou)} @ ${q.vel?q.vel.toFixed(1):'–'} km/h | ${m} | desvio lateral máx ${ymax.toFixed(2)} m | parou em ${(car.x-q.sx).toFixed(0)} m`)}
