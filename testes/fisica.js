const fs=require('fs');
const src=fs.readFileSync(__dirname+'/../src/track.js','utf8')+fs.readFileSync(__dirname+'/../src/phys.js','utf8')+';return {Track,Phys}';
const {Track:T,Phys:P}=new Function(src)();
const DT=0.001;
let mr=1e9,minW=1e9;for(let i=0;i<T.N;i++){mr=Math.min(mr,1/Math.max(1e-6,Math.abs(T.curv[i])));minW=Math.min(minW,T.wl[i],T.wr[i])}
let close=1e9;for(let i=0;i<T.N;i+=2)for(let j=0;j<T.N;j+=2){let d=Math.abs(i-j);d=Math.min(d,T.N-d);if(d<60)continue;close=Math.min(close,Math.hypot(T.px[i]-T.px[j],T.py[i]-T.py[j]))}
console.log('pista',T.length.toFixed(0),'m  amostras',T.N,' raio mín',mr.toFixed(1),' muro mín',minW.toFixed(1),' trechos mais próximos',close.toFixed(1));
const opts={abs:true,tc:true,auto:true,steerHelp:true};
const mk=(o={},e)=>{const c=P.create(P.SET0(),e||P.ECU0(),Object.assign({},opts,o));c.place(0,0,0,0,-1);return c};
for(const tc of[true,false]){const c=mk({tc});let t=0,t100,t200,spin=0;while(t<60){c.step({steer:0,throttle:1,brake:0},DT,null);t+=DT;spin=Math.max(spin,c.w[2].slip);if(!t100&&c.u>=27.78)t100=t;if(!t200&&c.u>=55.56)t200=t}
console.log('TC',tc,'0-100',t100&&t100.toFixed(2),'0-200',t200&&t200.toFixed(2),'vmax',(c.u*3.6).toFixed(0),'marcha',c.gear,'desvio y',c.y.toFixed(2),'escorreg max',spin.toFixed(1));}
for(const abs of[true,false]){const c=mk({abs});c.place(0,0,0,27.78,-1);c.w.forEach(w=>w.temp=80);let t=0,x0=c.x;while(c.u>.3&&t<10){c.step({steer:0,throttle:0,brake:1},DT,null);t+=DT}console.log('ABS',abs,'100-0',(c.x-x0).toFixed(1),'m',t.toFixed(2),'s lat',c.y.toFixed(2))}
/* círculo: aderência lateral máxima */
for(const v of[20,35,50]){let best=0;for(let st=.2;st<=1;st+=.05){const c=mk();c.place(0,0,0,v,-1);let t=0;while(t<6){c.step({steer:st,throttle:Math.max(0,Math.min(1,(v-c.u)*.5+.2)),brake:0},DT,null);t+=DT}const g=Math.abs(c.u*c.r)/9.81;if(Math.abs(c.v)<4)best=Math.max(best,g)}console.log('g lateral a',v*3.6,'km/h:',best.toFixed(2))}
/* parado não deve vibrar */
{const c=mk();for(let i=0;i<5000;i++)c.step({steer:0,throttle:0,brake:0},DT,null);console.log('parado: u',c.u.toFixed(4),'v',c.v.toFixed(4),'rpm',c.rpm.toFixed(0),'x',c.x.toFixed(3));
 for(let i=0;i<3000;i++)c.step({steer:0,throttle:0,brake:1},DT,null);console.log('ré: marcha',c.gear,'u',c.u.toFixed(2))}
/* voltas com piloto automático */
for(const cfg of[{abs:true,tc:true,steerHelp:true},{abs:false,tc:false,steerHelp:false}]){const c=mk(cfg),prof=T.profile(11.2,8.2,80),st={i:T.N-60};const i=T.N-60;c.place(T.px[i],T.py[i],Math.atan2(T.ty[i],T.tx[i]),0,i);
let t=0,last=i,laps=[],ls=0,off=0,maxd=0,hits=0,vmax=0,inp,tm=[0,0];while(t<420&&laps.length<4){if(Math.round(t/DT)%10===0)inp=P.pilot(c,T,prof,st);c.step(inp,DT,T);t+=DT;const j=st.i;if(last>T.N-30&&j<30){if(ls)laps.push(t-ls);ls=t}last=j;const d=Math.abs(T.nearest(c.x,c.y,j).d);maxd=Math.max(maxd,d);if(d>T.HW+1.4)off+=DT;if(c.hit>1){hits++;c.hit=0}vmax=Math.max(vmax,c.u);tm[0]=Math.max(tm[0],...c.w.map(w=>w.temp));if(!isFinite(c.x))break}
console.log(JSON.stringify(cfg),'voltas',laps.map(x=>x.toFixed(2)),'fora',off.toFixed(1),'s maxd',maxd.toFixed(1),'batidas',hits,'vmax',(vmax*3.6).toFixed(0),'temp max',tm[0].toFixed(0),'saúde',c.health)}
const d=P.dyno(P.ECU0()),pk=d.reduce((a,b)=>b.cv>a.cv?b:a),tq=d.reduce((a,b)=>b.nm>a.nm?b:a);console.log('dino padrão',pk.cv.toFixed(0),'cv @',pk.rpm,(tq.nm/9.807).toFixed(1),'kgfm @',tq.rpm,'knock',d.filter(x=>x.knock>0).length);
const e=P.ECU0();e.boost=[.8,1.5,1.7,1.7,1.6,1.5,1.3];const d2=P.dyno(e);console.log('turbo alto gas: cv',Math.max(...d2.map(x=>x.cv)).toFixed(0),'pontos com knock',d2.filter(x=>x.knock>0).length);e.fuel='eth';const d3=P.dyno(e);console.log('turbo alto etanol: cv',Math.max(...d3.map(x=>x.cv)).toFixed(0),'knock',d3.filter(x=>x.knock>0).length);
for(const tc of[true,false]){const c=mk({tc});let t=0,m={};while(t<45){c.step({steer:0,throttle:1,brake:0},DT,null);t+=DT;for(const v of[100,200,240])if(!m[v]&&c.u*3.6>=v)m[v]=t.toFixed(2)}console.log('reta tc',tc,m,'vmax',(c.u*3.6).toFixed(0),'marcha',c.gear,'rpm',c.rpm.toFixed(0))}
for(const[abs,tc,k]of[[true,true,.9],[false,false,.9],[false,false,.8],[true,false,.85]]){const c=mk({abs,tc,steerHelp:false}),prof=T.profile(11.2*k,8.2*k,80),i=T.N-60,st={i};c.place(T.px[i],T.py[i],Math.atan2(T.ty[i],T.tx[i]),0,i);let t=0,last=i,laps=[],ls=0,off=0,inp,hits=0;while(t<400&&laps.length<3){if(Math.round(t/DT)%10===0){inp=P.pilot(c,T,prof,st);if(!tc)inp.throttle*=.8+.2*Math.min(1,Math.abs(c.u)/45)}c.step(inp,DT,T);t+=DT;const j=st.i;if(last>T.N-30&&j<30){if(ls)laps.push((t-ls).toFixed(2));ls=t}last=j;if(Math.abs(T.nearest(c.x,c.y,j).d)>T.HW+1.4)off+=DT;if(c.hit>1){hits++;c.hit=0}}console.log('sem ajuda abs',abs,'tc',tc,'ritmo',k,laps,'fora',off.toFixed(1),'batidas',hits)}
