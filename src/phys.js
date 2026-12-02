/* ===== Física: motor com ECU, transmissão (traseira, dianteira ou integral), pneus, suspensão, relevo e aerodinâmica ===== */
const Phys=(()=>{
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const interp=(X,Y,x)=>{if(x<=X[0])return Y[0];for(let i=1;i<X.length;i++)if(x<=X[i])return lerp(Y[i-1],Y[i],(x-X[i-1])/(X[i]-X[i-1]));return Y[Y.length-1]};
const RPM=[2000,3000,4000,5000,6000,7000,8000];
const T_RPM=[800,1500,2000,3000,4000,5000,6000,7000,8000,9000],T_NM=[100,132,150,173,189,196,192,178,156,128];
const G=9.81,RHO=1.2,RAD=30/Math.PI;
/* avanço de máximo torque e limite de detonação (graus antes do PMS). r = rotação na faixa de referência */
const mbt=(r,b,eth)=>22+(r-2000)/600-5*b+(eth?2:0);
const knockLimit=(r,b,lam,eth)=>27-10*b+(r-4000)/900+(lam<1?(1-lam)*25:-(lam-1)*45)+(eth?8:0);
const knockAt=(P,r,boost,lam,eth)=>knockLimit(r,boost*P.kb,lam,eth);
function engine(P,rpm,boost,ecu,health){const r=rpm*P.rs,eth=ecu.fuel==='eth',be=boost*P.kb,adv=interp(RPM,ecu.ign,r),kl=knockLimit(r,be,ecu.lambda,eth),knock=Math.max(0,adv-kl);
const used=ecu.knockCtl?Math.min(adv,kl):adv,m=mbt(r,be,eth);
const fi=clamp(1-.0006*(used-m)**2,.55,1),fl=clamp(1-1.3*(ecu.lambda-(eth?.85:.87))**2,.6,1),fk=ecu.knockCtl?1:clamp(1-.025*knock,.5,1);
const fric=(8+r*.0035)*P.fr,gross=interp(T_RPM,P.curve||T_NM,r)*P.tq*(1+boost*P.bg)*fi*fl*fk*(eth?1.05:1)*health;
const egt=760+480*(ecu.lambda-.8)+70*be+(m-used)*7+(r-5000)*.012-(eth?70:0);
return{full:gross-fric,fric,knock,egt,adv:used}}
const spool=r=>smooth(1500,4300,r)*(1-Math.max(0,r-7200)/7000);
/* pressão que o turbo consegue entregar na rotação de referência r */
const boostRef=(P,r,ecu)=>Math.min(interp(RPM,ecu.boost,r),P.boostCap*spool(r));
const boostAvail=(P,rpm,ecu)=>boostRef(P,rpm*P.rs,ecu);
/* puxada no dinamômetro: mesma função de motor usada na pista */
function dyno(P,ecu){const out=[],step=100/P.rs;for(let r=1500/P.rs;r<=ecu.limit+1;r+=step){const b=boostAvail(P,r,ecu),e=engine(P,r,b,ecu,1);out.push({rpm:Math.round(r),nm:e.full,cv:e.full*r/7023.5,boost:b,knock:e.knock,egt:e.egt,adv:e.adv})}return out}
/* ===== Pneus: fórmula mágica (Pacejka 2002) =====
 Formato das curvas (C e E), sensibilidade à carga (PD*2/PD*1, PKY2, PKX2/3) e interação entre frear/acelerar e fazer curva (RBX, RBY, RCX, RCY)
 vêm dos arquivos .tir do Project Chrono (BSD-3): 245/40 R18 (esporte), 185/80 R14 (estreito) e 315/80 R22.5 (pesado).
 A aderência máxima e a rigidez são calibradas carro a carro (mu, kp e ap). O 245/40 não traz a interação; usa o conjunto genérico do Chrono. */
const FAM={
 esporte:{Cx:1.6411,Ex:.464,Cy:1.3507,Ey:-.0075,lx:-.1397,ly:-.1719,ky2:2.0012,kx2:.0219,kx3:.2125,kpr:.151,apr:.187,bx1:11.13,bx2:-12.494,cx1:.975,by1:13.271,by2:5.2405,cy1:1.01},
 estreito:{Cx:1.5587,Ex:.274,Cy:1.4675,Ey:.004,lx:-.0728,ly:-.188,ky2:1.3856,kx2:.0047,kx3:.1243,kpr:.154,apr:.211,bx1:14.927,bx2:-10.534,cx1:1.1288,by1:5.5228,by2:2.7966,cy1:1.0783},
 pesado:{Cx:1.7204,Ex:.4666,Cy:1.5874,Ey:.3756,lx:-.3143,ly:-.1014,ky2:3.3343,kx2:-.35,kx3:.1582,kpr:.14,apr:.373,bx1:14.927,bx2:-10.534,cx1:1.1288,by1:5.5228,by2:2.7966,cy1:1.0783}};
/* ponto do pico: u - E(u - atan u) = tan(pi/2C) */
for(const k in FAM){const F=FAM[k],solve=(C,E)=>{const t=Math.tan(Math.PI/(2*C));let a=0,b=30;for(let i=0;i<60;i++){const u=(a+b)/2;if(u-E*(u-Math.atan(u))<t)a=u;else b=u}return a};
 F.ux=solve(F.Cx,F.Ex);F.uy=solve(F.Cy,F.Ey);F.ky0=Math.sin(2*Math.atan(1/F.ky2))}
/* compostos: aderência no seco e no molhado, desgaste, temperatura ideal e aquecimento */
/* aderência por piso: asfalto, zebra, grama, brita, terra (seco e molhado). Pneus de pista perdem um terço na terra. */
const SURF=[1,.93,.5,.62,.66],SURF_W=[1,.82,.46,.66,.52];
const TYRES={macio:{nome:'Macio',mu:1.035,wet:.9,wear:2.2,dt:-8,heat:1.15},medio:{nome:'Médio',mu:1,wet:1,wear:1,dt:0,heat:1},duro:{nome:'Duro',mu:.972,wet:.97,wear:.5,dt:9,heat:.9},chuva:{nome:'Chuva',mu:.93,wet:1.13,wear:2,dt:-22,heat:1.2}};
const magic=(u,C,E)=>Math.sin(C*Math.atan(u-E*(u-Math.atan(u))));
/* forças do pneu para escorregamento longitudinal k e lateral a (tangente da deriva), carga fz e atrito de pico mu */
const FF=[0,0];
function tyre(P,k,a,fz,mu){if(fz<=1){FF[0]=FF[1]=0;return FF}
 const F=FAM[P.tire],r=fz/P.fz0,d=r-1,Dx=clamp(1+F.lx*P.ls*d,.66,1.14),Dy=clamp(1+F.ly*P.ls*d,.66,1.14);
 /* rigidez cresce menos que a carga: o pico de deriva se afasta quando o pneu está carregado */
 const kx=clamp((1+F.kx2*d)*Math.exp(F.kx3*d*P.ls),.75,1.3),ky=Math.sin(2*Math.atan(r/F.ky2))/F.ky0/r;
 const ky_=1+(ky-1)*P.ls,Bx=F.ux/P.kp*clamp(kx/Dx,.75,1.35),By=F.uy/P.ap*clamp(ky_/Dy,.7,1.35);
 const fx=Dx*magic(Bx*k,F.Cx,F.Ex),fy=Dy*magic(By*a,F.Cy,F.Ey);
 const kr=k*F.kpr/P.kp,ar=a*F.apr/P.ap;
 const Gx=Math.max(.1,Math.cos(F.cx1*Math.atan(F.bx1*Math.cos(Math.atan(F.bx2*kr))*ar))),Gy=Math.max(.1,Math.cos(F.cy1*Math.atan(F.by1*Math.cos(Math.atan(F.by2*ar))*kr)));
 FF[0]=mu*fz*fx*Gx*P.mux;FF[1]=mu*fz*fy*Gy*.98;return FF}
/* curso de direção sensível à velocidade; cresce com a aderência do carro */
const steerRange=(P,v,help)=>{const df=P.df[0]+P.df[2]+(P.df[1]+P.df[3])*.5,gf=(P.mu*G+.5*RHO*df*v*v/P.M*P.mu)/(1.42*G);
 return Math.min(P.steerMax,P.L*(help?15:19)*gf/Math.max(60,v*v)+(help?.085:.1))};

/* ===== ajustes de desenvolvedor: multiplicadores aplicados sobre a ficha do carro (1 = original) ===== */
const DEV={massa:1,distrib:0,cg:1,inercia:1,grip:1,gripD:1,gripT:1,deslize:1,tracao:1,rigidez:1,potencia:1,freio:1,freioMao:1,blocante:1,direcao:1,velDir:1,contra:1,molas:1,amort:1,arrasto:1,downforce:1,aeroBal:0,solo:1};
function tuned(P,d){if(!d)return P;const v=k=>typeof d[k]==='number'&&isFinite(d[k])?d[k]:DEV[k];
 const L=P.A+P.B,sh=clamp(v('distrib'),-.25,.25)*L,m=clamp(v('massa'),.3,4),db=Math.max(0,v('downforce')),ab=clamp(v('aeroBal'),-.8,.8),ar=Math.max(0,v('arrasto')),cg=clamp(v('cg'),.3,3);
 return Object.assign({},P,{M:P.M*m,A:clamp(P.A-sh,.2*L,.8*L),B:clamp(P.B+sh,.2*L,.8*L),IZ:P.IZ*m*clamp(v('inercia'),.2,4),H:P.H*cg,
  sus:Object.assign({},P.sus,{f:P.sus.f.map(f=>f*Math.sqrt(clamp(v('molas'),.2,5))),z:P.sus.z*clamp(v('amort'),.2,5),hrc:P.sus.hrc*cg,hpc:P.sus.hpc*cg}),
  mu:P.mu*clamp(v('grip'),.2,3),gF:clamp(v('gripD'),.2,3),gR:clamp(v('gripT'),.2,3),slide:clamp(v('deslize'),.3,1.6),mux:(P.mux||1)*clamp(v('tracao'),.2,3),
  kp:P.kp/clamp(v('rigidez'),.2,5),ap:P.ap/clamp(v('rigidez'),.2,5),tq:P.tq*clamp(v('potencia'),.1,6),brk:P.brk*clamp(v('freio'),.1,4),hb:clamp(v('freioMao'),0,5),
  diffK:clamp(v('blocante'),0,5),steerMax:Math.min(1.2,P.steerMax*clamp(v('direcao'),.3,3)),srate:clamp(v('velDir'),.2,4),csK:clamp(v('contra'),0,4),
  cda:P.cda*ar,wd:P.wd*ar,df:[P.df[0]*db*(1+ab),P.df[1]*db*(1+ab),P.df[2]*db*(1-ab),P.df[3]*db*(1-ab)],solo:clamp(v('solo'),0,4)})}

function create(P0,setup,ecu,opts){
let P=tuned(P0,opts.dev),A=P.A,B=P.B,L=P.L,TW=P.TW,R=P.R;
let M=P.M;
let WP=[[A,TW/2],[A,-TW/2],[-B,TW/2],[-B,-TW/2]];
/* reaplica os ajustes de desenvolvedor no meio da corrida */
const retune=()=>{P=tuned(P0,opts.dev);A=P.A;B=P.B;L=P.L;TW=P.TW;R=P.R;WP=[[A,TW/2],[A,-TW/2],[-B,TW/2],[-B,-TW/2]]};
const tf=P.drive==='fwd'?1:P.drive==='rwd'?0:clamp((setup.split??42)/100,.2,.7),shares=[tf,1-tf];
const IDLE=P.idle*Math.PI/30;
const car={spec:P0,setup,ecu,opts,hb:0,beta:0,aero:{dfF:0,dfR:0,drag:0},x:0,y:0,z:0,h:0,u:0,v:0,r:0,ax:0,ay:0,steer:0,gear:1,shiftT:0,locked:false,we:IDLE,rpm:P.idle,boost:0,health:1,egt:400,knock:0,limiting:false,tcCut:1,tcOn:false,absOn:false,throttle:0,brake:0,blow:0,revT:0,hit:0,
idx:-1,pitchR:0,rollR:0,axT:0,ayT:0,sus:{z:0,vz:0,th:0,vth:0,ph:0,vph:0},
fuel:setup.fuel,used:0,dry:false,bt:[90,90],fade:1,draft:0,dmg:{aero:0,eng:0,pull:0},pitting:0,
w:WP.map((p,k)=>({om:0,sx:0,sy:0,fz:M*G/4,temp:70,core:70,wear:0,slip:0,surf:0,abs:1,spin:0,idx:-1,d:0,along:0,fx:0,fy:0,road:0}))};
const ground=(T,i,x,y)=>{const al=(x-T.px[i])*T.tx[i]+(y-T.py[i])*T.ty[i];return T.zAt(i,al)};
car.place=(x,y,h,speed,idx,T)=>{let g=1;while(g<6&&speed/R*P.ratios[g-1]*setup.final>ecu.limit*.82/RAD)g++;
Object.assign(car,{x,y,h,u:speed,v:0,r:0,ax:0,ay:0,axT:0,ayT:0,steer:0,shiftT:0,boost:0,gear:g,hit:0,blow:0,tcCut:1,limiting:false,idx,z:T&&idx>=0?ground(T,idx,x,y):0,pitchR:0,rollR:0});
Object.assign(car.sus,{z:0,vz:0,th:0,vth:0,ph:0,vph:0});car.draft=0;car.dry=car.fuel<=0;
car.w.forEach(w=>{w.om=speed/R;w.sx=w.sy=0;w.idx=idx;w.along=0;w.d=0;w.surf=0;w.abs=1;w.road=0});car.we=Math.max(IDLE,speed/R*P.ratios[g-1]*setup.final);car.locked=speed>3};

function shift(to){if(car.shiftT>0||to===car.gear||to<-1||to>6||to===0)return false;
if(to>0&&car.gear>0&&to<car.gear){const rpm=Math.abs(car.u)/R*P.ratios[to-1]*setup.final*RAD;if(rpm>ecu.limit+500/P.rs)return false}
if(car.gear>0&&to>car.gear&&car.boost>.5)car.blow=Math.max(car.blow,.5);
car.gear=to;car.shiftT=P.id==='boi'?.22:P.id==='carcara'?.05:.11;car.locked=false;return true}
car.shift=shift;car.retune=retune;car.tunedSpec=()=>P;
/* batidas: perda de carga aerodinâmica, desalinhamento e, de frente, perda de motor */
car.damage=function(v,front){if(!this.opts.damage||v<4.5)return;const k=Math.min(1,(v-4.5)/20),D=this.dmg;D.aero=Math.min(1,D.aero+k*.6);D.pull=clamp(D.pull+(Math.random()-.5)*k*.07,-.045,.045);if(front)D.eng=Math.min(1,D.eng+k*.5)};
/* serviço de boxes: pneus novos, tanque cheio e conserto */
car.service=function(compound){if(compound)this.setup.tyre=compound;for(const w of this.w){w.wear=0;w.temp=w.core=70}this.fuel=P.tank;this.dry=false;this.dmg.aero=this.dmg.eng=this.dmg.pull=0;this.bt[0]=this.bt[1]=120};


car.step=function(inp,dt,T){const S=this.setup,E=this.ecu,O=this.opts,w=this.w,k_=1/P.rs,TY=TYRES[S.tyre]||TYRES.medio;
M=P.M+(this.fuel-P.fuelRef)*.75;
let thr=clamp(inp.throttle,0,1),brk=clamp(inp.brake,0,1);
const speed=Math.hypot(this.u,this.v);
/* câmbio automático e ré */
if(O.auto){if(this.gear>0){if(speed<.6&&brk>.5&&thr<.1&&!inp.hold){this.revT+=dt;if(this.revT>.55){shift(-1);this.revT=0}}else this.revT=0;
 if(this.shiftT<=0&&this.locked){const rpm=this.rpm,g=this.gear;this.limT=rpm>E.limit-220*k_?(this.limT||0)+dt:0;
 const spin=(tf<1?Math.max(w[2].slip,w[3].slip):0),spinF=(tf>0?Math.max(w[0].slip,w[1].slip):0);
 if(g<6&&rpm>E.limit-260*k_&&thr>.3&&(Math.max(spin,spinF)<1.6||this.limT>.5))shift(g+1);
 else if(g>1){const lower=rpm*P.ratios[g-2]/P.ratios[g-1];if(lower<E.limit-(brk>.2?1500:2300)*k_&&(rpm<4300*k_||brk>.2))shift(g-1)}}
 else if(this.shiftT<=0&&this.gear>1&&speed<6)shift(1)}
 else if(this.gear<0){const t=thr;thr=brk;brk=t;if(speed<.8&&brk>.4)shift(1)}}
this.throttle=thr;this.brake=brk;
/* direção: limite depende da velocidade; ajuda de contraesterço opcional */
/* de lado (drift) o curso cresce com o ângulo de deriva, para dar contraesterço de verdade */
const slideB=speed>3?Math.atan2(this.v,Math.max(.5,Math.abs(this.u))):0;this.beta=slideB;
const dmax=Math.min(P.steerMax,steerRange(P,speed,O.steerHelp)+Math.abs(slideB)*.85);
let target=-clamp(inp.steer,-1,1)*dmax;
if(O.steerHelp&&this.u>8){const beta=Math.atan2(this.v+(-B)*this.r,this.u);if(Math.abs(beta)>.1)target+=(beta-Math.sign(beta)*.1)*.9*(P.csK??1)}
target=clamp(target,-P.steerMax-.02,P.steerMax+.02);const rate=(O.steerHelp?2.4:3.4)*dt*(P.id==='boi'?.7:1)*(P.srate??1);this.steer+=clamp(target-this.steer,-rate,rate);
/* turbo */
const rpm=this.we*RAD,rr_=rpm*P.rs;this.rpm=rpm;
const want=boostAvail(P,rpm,E)*(E.antilag&&thr<.2&&rr_>3000?.72:Math.pow(thr,1.4));
const tau=(want>this.boost?.42-.2*spool(rr_):.12)*P.lag;
if(thr<.15&&this.boost>.45&&!E.antilag&&this.blow<=0&&this.lastThr>.6)this.blow=1;
this.lastThr=lerp(this.lastThr||0,thr,Math.min(1,dt*14));this.blow=Math.max(0,this.blow-dt*3);
this.boost+=(want-this.boost)*Math.min(1,dt/tau);
const en=engine(P,rpm,this.boost,E,this.health*(1-.4*this.dmg.eng));
this.knock=thr>.7?en.knock:0;this.egt=lerp(this.egt,lerp(420,en.egt,thr),Math.min(1,dt*1.5));
if(!E.knockCtl&&this.knock>0)this.health=Math.max(.35,this.health-this.knock*dt*.0018);
if(this.egt>990)this.health=Math.max(.35,this.health-(this.egt-990)*dt*.00004);
/* largada: segura o giro com freio e acelerador */
/* freio de mão (rodas traseiras) e trava de linha do burnout (segura só um eixo) */
const hb=clamp(inp.handbrake||0,0,1);this.hb=hb;const ll=!!inp.lineLock&&brk>.2;this.lineLock=ll;
/* com o freio de mão puxado num carro de tração traseira, a embreagem é pisada junto (como no drift) */
const hbClutch=hb>.3&&shares[1]>0&&this.gear!==0&&speed>1.5;
this.launching=!ll&&speed<1.2&&thr>.8&&brk>.5&&this.gear===1;
const lim=this.launching?E.launch:E.limit;
if(rpm>lim)this.limiting=true;else if(rpm<lim-140*k_)this.limiting=false;
if(this.launching)this.boost=Math.max(this.boost,this.boost+(boostAvail(P,rpm,E)*.8-this.boost)*Math.min(1,dt*3));
/* controle de tração (olha só as rodas motrizes) */
const dir=this.gear<0?-1:1;let rs=-9,rl=0;
for(let i=0;i<4;i++){if(shares[i<2?0:1]<=0)continue;rs=Math.max(rs,w[i].sx*dir);if(i>1)rl=Math.max(rl,Math.abs(w[i].sy))}
if(O.tc&&!ll&&thr>.1&&speed>1&&(rs>P.kp*1.1||(rl>P.ap*1.4&&rs>.04))){this.tcCut=Math.max(.12,this.tcCut-dt*14);this.tcOn=true}else{this.tcCut=Math.min(1,this.tcCut+dt*4);if(this.tcCut>.97)this.tcOn=false}
const cut=this.dry||this.limiting||(P.vlim&&speed>P.vlim);
let Te=cut?-en.fric:thr*this.tcCut*(en.full+en.fric)-en.fric-(1-thr)*(10+rr_*.0042)*P.fr;
/* consumo: cerca de 300 g por kWh, mais a marcha lenta; opts.fuelUse acelera para corridas curtas */
if(O.fuelUse&&!this.dry){const kw=cut?0:Math.max(0,thr*this.tcCut*(en.full+en.fric))*this.we/1000,l=(kw*1.11e-4+P.tank*5e-6)*(E.fuel==='eth'?1.45:1)*(.85/clamp(E.lambda,.7,1.05))*O.fuelUse*dt;this.fuel=Math.max(0,this.fuel-l);this.used+=l;if(this.fuel<=0)this.dry=true}
if(this.shiftT>0)this.shiftT-=dt;
/* aerodinâmica e relevo */
const c=Math.cos(this.h),sn=Math.sin(this.h),q=.5*RHO*speed*speed;
/* aerodinâmica: de lado a asa perde carga e o arrasto cresce; mais baixo (efeito solo) e com o bico abaixado a frente ganha carga */
const yb=Math.min(1.3,Math.abs(slideB)),yawK=Math.cos(yb)**2,sideK=1+1.6*Math.sin(yb)**2,su_=this.sus;
const ge=1+clamp(-su_.z*2.5,-.1,.2)*(P.solo??1),rake=clamp(su_.th*3,-.2,.2);
const wing=S.wing/10,aeroK=(1-.5*this.dmg.aero)*yawK*ge,dfF=q*(P.df[0]+P.df[1]*wing)*aeroK*(1-.22*this.draft)*(1+rake),dfR=q*(P.df[2]+P.df[3]*wing)*aeroK*(1-.1*this.draft)*(1-rake),cda=(P.cda+P.wd*wing)*(1+.3*this.dmg.aero)*(1-.34*this.draft)*sideK;
this.aero.dfF=dfF;this.aero.dfR=dfR;
let gF=0,gL=0,geff=G,grip=1;
if(T){const n=T.nearest(this.x,this.y,this.idx),i=n.i;this.idx=i;const sl=T.slope[i],gx=sl*T.tx[i],gy=sl*T.ty[i];gF=gx*c+gy*sn;gL=-gx*sn+gy*c;geff=G+clamp(speed*speed*T.vc[i],-G*.75,G*1.1);grip=T.grip;
 this.z=T.zAt(i,n.along);this.pitchR=Math.atan(gF);this.rollR=Math.atan(gL)}
/* suspensão: massa suspensa com mergulho, rolagem e curso, uma mola e um amortecedor por canto */
const U=P.sus,s=this.sus,mf=M*B/L/2,mr=M*A/L/2;
const kf=mf*(6.2832*U.f[0])**2*S.kf/100,kr=mr*(6.2832*U.f[1])**2*S.kr/100,cf=2*U.z*Math.sqrt(kf*mf)*S.damp/100,cr=2*U.z*Math.sqrt(kr*mr)*S.damp/100;
const arb=S.arb/100,Kt=(kf+kr)*TW*TW/2*(1+U.arb),Ct=(cf+cr)*TW*TW/2*(1+U.arb*.5);
const roadV=[0,0,0,0],Fs=[0,0,0,0];let sumF=0,sumX=0;
for(let i=0;i<4;i++){const wh=w[i],[wx]=WP[i];let bump=0;
 if(T&&speed>1&&wh.idx>=0){const p=wh.idx*T.ds+wh.along;bump=wh.surf===1?.022+.016*Math.sin(p*7.4):wh.surf===2?.012*Math.sin(p*2.3+i)*Math.sin(p*.71):wh.surf===3?-.015+.014*Math.sin(p*4.9+i*2):.0016*Math.sin(p*1.9+i)*Math.sin(p*.43)}
 const old=wh.road;wh.road+=(bump-wh.road)*Math.min(1,dt/.025);roadV[i]=(wh.road-old)/dt;
 const k=i<2?kf:kr,cc=i<2?cf:cr,F=k*(-(s.z-wx*s.th)+wh.road)+cc*(-(s.vz-wx*s.vth)+roadV[i]);Fs[i]=F;sumF+=F;sumX+=wx*F}
const MRf=Kt*arb*(s.ph+(w[1].road-w[0].road)/TW)+Ct*arb*s.vph,MRr=Kt*(1-arb)*(s.ph+(w[3].road-w[2].road)/TW)+Ct*(1-arb)*s.vph;
s.vz+=(sumF-M*(geff-G))/M*dt;s.vth+=(-sumX+M*(-this.axT)*(P.H-U.hpc))/(M*A*B*.95)*dt;s.vph+=(-(MRf+MRr)+M*this.ayT*(P.H-U.hrc))/(M*TW*TW*.14)*dt;
s.z+=s.vz*dt;s.th+=s.vth*dt;s.ph+=s.vph*dt;
const sf=(M*G*B/L+dfF)/2,sr=(M*G*A/L+dfR)/2,lgf=M*B/L*this.ayT*U.hrc/TW,lgr=M*A/L*this.ayT*U.hrc/TW,lgx=M*this.axT*U.hpc/L/2;
w[0].fz=Math.max(0,sf+Fs[0]-MRf/TW-lgf-lgx);w[1].fz=Math.max(0,sf+Fs[1]+MRf/TW+lgf-lgx);
w[2].fz=Math.max(0,sr+Fs[2]-MRr/TW-lgr+lgx);w[3].fz=Math.max(0,sr+Fs[3]+MRr/TW+lgr+lgx);
/* forças nos pneus */
let Fx=0,Fy=0,Mz=0;this.absOn=false;const hf=1285/M;
for(let k=0;k<4;k++){const wh=w[k],[wx,wy]=WP[k],front=k<2;
 const gx=this.x+wx*c-wy*sn,gy=this.y+wx*sn+wy*c;
 if(T){const n=T.nearest(gx,gy,wh.idx);wh.idx=n.i;wh.d=n.d;wh.along=n.along;wh.surf=T.surface(n.i,n.d)}
 const del=front?this.steer+this.dmg.pull:0,cd=Math.cos(del),sd=Math.sin(del);
 const vx=this.u-this.r*wy,vy=this.v+this.r*wx,vl=vx*cd+vy*sd,vt=-vx*sd+vy*cd,av=Math.abs(vl),slipV=wh.om*R-vl;
 /* comprimento de relaxação mantém o pneu estável parado e em alta */
 const rx_=.11*P.rl,ry_=.22*P.rl;
 wh.sx=clamp((wh.sx+dt*slipV/rx_)/(1+dt*av/rx_),-3,3);wh.sy=clamp((wh.sy-dt*vt/ry_)/(1+dt*av/ry_),-2,2);
 const low=Math.max(0,1-av/4),kx=wh.sx+slipV*.045*low,ky=wh.sy-vt*.06*low;
 const press=front?S.pf:S.pr,pn=(press-P.pOpt)*(27/P.pOpt),pg=1-.0007*pn*pn,tm=wh.temp*.65+wh.core*.35,tg=1-Math.min(.14,.00004*(tm-P.topt-TY.dt)**2),wg=1-.09*wh.wear-.13*smooth(.65,1,wh.wear);
 const surfMu=(P.surf?(grip<1?P.surf[1]:P.surf[0]):grip<1?SURF_W:SURF)[wh.surf],mu=P.mu*surfMu*grip*(grip<1?TY.wet:TY.mu)*pg*tg*wg*(front?(P.gF??1):(P.gR??1));
 /* a pressão muda a rigidez: pneu cheio responde antes */
 const bal=P.bal||1,sx=kx*(1+pn*.008),sy=ky*(1+pn*.01)*(front?.96*bal:1.06/bal)*(grip<1?.93:1);
 let fx=0,fy=0;const rho=Math.hypot(sx/P.kp,sy/P.ap);
 if(rho>1e-6){const F=tyre(P,sx,sy,wh.fz,mu);fx=F[0];fy=F[1];
  /* aderência depois do limite: abaixo de 1 o pneu solta de vez, acima segura o carro de lado */
  if(P.slide!==undefined&&P.slide!==1){const k=1+(P.slide-1)*smooth(1,2.5,rho);fx*=k;fy*=k}}
 wh.fx=fx;wh.fy=fy;wh.slip=rho;wh.speed=Math.hypot(vl,vt);
 /* aquecimento, resfriamento e desgaste do pneu */
 const power=Math.min((Math.abs(fx*slipV)+Math.abs(fy*vt))*hf,60000);
 wh.temp=clamp(wh.temp+dt*(power*TY.heat*(wh.surf<2?.00028:.00004)*(grip<1?.55:1)+av*.012*(wh.surf<2?1:0)-(wh.temp-26)*(.012+.0006*av)*(grip<1?1.35:1)),20,170);
 wh.core+=(wh.temp-wh.core)*dt*.06;wh.wear=Math.min(1,wh.wear+dt*power*(grip<1?.4:1)*1.5e-8*TY.wear*(O.wearUse??1));
 const roll=(wh.surf===2?.055:wh.surf===3?.24:wh.surf===4?.03:.012)*wh.fz,rf=roll*clamp(vl*2,-1,1);
 const bx=(fx-rf)*cd-fy*sd,by=(fx-rf)*sd+fy*cd;Fx+=bx;Fy+=by;Mz+=wx*by-wy*bx;}
/* controle de estabilidade: compara a rotação do carro com a pedida pelo volante; se a traseira escapa, freia a roda dianteira de fora e corta potência */
const Esc=[0,0,0,0];this.escOn=false;
if(O.esc&&this.u>9&&!this.launching&&hb<.1){const mx=P.mu*G*grip/this.u,ref=clamp(this.u*this.steer/(P.L*(1+(this.u/30)**2)),-mx,mx),beta=Math.atan2(this.v-B*this.r,this.u);
 const over=Math.abs(this.r)-Math.abs(ref)*1.2-.09,slide=Math.abs(beta)-.1,k=clamp(Math.max(over*2.6,slide*5),0,1);
 if(k>.02){const o=(Math.abs(this.r)>.05?this.r>0:beta<0)?1:0;Esc[o]=P.brk*.34*k;this.tcCut=Math.min(this.tcCut,1-.8*k);this.escOn=true}}
/* freios com ABS */
const bt=brk*P.brk,bias=S.bias/100;
/* discos quentes perdem atrito (fade) e esfriam com a velocidade */
const fadeF=1-.42*smooth(P.bfade,P.bfade+260,this.bt[0]),fadeR=1-.42*smooth(P.bfade,P.bfade+260,this.bt[1]);this.fade=Math.min(fadeF,fadeR);
/* ABS: controlador proporcional-integral sobre o escorregamento de cada roda */
const Tb=w.map((wh,k)=>{let f=1;if(O.abs&&brk>.05&&speed>2.5){const err=wh.sx+P.kp;wh.abs=clamp(wh.abs+err*100*dt,.1,1);f=clamp(wh.abs+Math.min(0,err)*8,.05,1);if(f<.97)this.absOn=true}else wh.abs=1;return bt*(k<2?bias*fadeF:(1-bias)*fadeR)/2*f});
for(let k=0;k<4;k++)Tb[k]+=Esc[k];
if(hb>0){const t=P.brk*.38*(P.hb??1)*hb;Tb[2]+=t;Tb[3]+=t}
if(ll){const hold=P.brk*.6*brk,a=tf<1?0:1;Tb[a*2]=Tb[a*2+1]=hold;Tb[(1-a)*2]=Tb[(1-a)*2+1]=0}
if(this.launching){const hold=P.brk*.46;Tb[0]=Tb[1]=Tb[2]=Tb[3]=hold}
const toward0=(o,d)=>o>0?Math.max(0,o-d):Math.min(0,o+d);
/* embreagem, câmbio, diferenciais autoblocantes e acoplamento central */
const IW=P.IW,IE=P.IE,ratio=(this.gear>0?P.ratios[this.gear-1]:-P.rev)*S.final,eff=.9;
const avg=[(w[0].om+w[1].om)/2,(w[2].om+w[3].om)/2],dif=[w[1].om-w[0].om,w[3].om-w[2].om],Fl=[(w[0].fx+w[1].fx)*R,(w[2].fx+w[3].fx)*R];
const win=(shares[0]*avg[0]+shares[1]*avg[1])*ratio;let Tin=0;
if(this.shiftT>0||this.launching||hbClutch){this.locked=false;
 if(this.launching||hbClutch)this.we+=Te/IE*dt;else this.we+=clamp(Math.max(IDLE,win)-this.we,-2400*k_*dt,1700*k_*dt)}
else{/* embreagem de atrito resolvida implicitamente: trava quando o torque necessário cabe na capacidade */
 /* no burnout o piloto sobe o giro e solta a embreagem, como numa largada */
 const e0=ll?Math.max(IDLE*1.15,E.launch*.8/RAD):IDLE*1.15,engage=speed<9?smooth(e0,e0+(ll?900:O.tc?210:260)*k_,this.we):1,t1=P.tq;
 const cap=engage*(speed<9&&O.tc&&!ll?clamp(en.full*1.05,120*t1,330*t1)*Math.max(.5,this.tcCut):P.clutch);
 const refl=(shares[0]**2+shares[1]**2)/(2*IW),load=(shares[0]*Fl[0]+shares[1]*Fl[1])/(2*IW);
 const slip=this.we-win,need=(slip/dt+Te/IE+ratio*load)/(1/IE+ratio*ratio*eff*refl),Tc=clamp(need,-cap,cap);
 this.we+=(Te-Tc)/IE*dt;Tin=Tc*ratio*eff;
 this.locked=cap>1&&Math.abs(need)<=cap}
/* marcha lenta: o regulador repõe mais torque quanto mais o giro cai */
if(this.we<IDLE){this.we=Math.min(IDLE,this.we+(500*k_+(IDLE-this.we)*40)*dt)}
this.we=Math.min(this.we,(E.limit+700*k_)/RAD);
for(let a=0;a<2;a++){const sh=shares[a],l=w[a*2],rr=w[a*2+1];avg[a]+=(sh*Tin-Fl[a])/(2*IW)*dt;
 dif[a]+=-(rr.fx-l.fx)*R/IW*dt;if(sh>0)dif[a]=toward0(dif[a],(P.clutch*.1+Math.min(1,S.diff/100*(P.diffK??1))*Math.abs(Tin*sh)+(P.diffK>1?(P.diffK-1)*P.clutch*.15:0))*2/IW*dt)}
if(tf>0&&tf<1){/* tração integral: acoplamento viscoso entre os eixos */
 const gap=avg[0]-avg[1],move=clamp(gap*P.clutch*.12,-P.clutch,P.clutch)/(2*IW)*dt,m=Math.sign(gap)*Math.min(Math.abs(move),Math.abs(gap)/2);avg[0]-=m;avg[1]+=m}
/* o freio age na roda; a embreagem repassa a inércia do motor no passo seguinte */
for(let a=0;a<2;a++)for(let j=0;j<2;j++){const wh=w[a*2+j],om=avg[a]+(j?.5:-.5)*dif[a];wh.om=toward0(om,Tb[a*2+j]/IW*dt);if(ll&&this.gear>0&&wh.om<0)wh.om=0}
for(let a=0;a<2;a++){const q=(Tb[a*2]*Math.abs(w[a*2].om)+Tb[a*2+1]*Math.abs(w[a*2+1].om))/2;this.bt[a]+=dt*(q/(P.brk*.25)-(this.bt[a]-35)*(.013+.00125*speed))}
/* corpo */
const drag=.5*RHO*cda*speed;const tx_=Fx/M,ty_=Fy/M;this.aero.drag=drag*speed;
/* o ar empurra a lateral do carro atrás do centro de gravidade: tende a alinhar o bico com a direção do movimento */
const side=drag*this.v*2.2/Math.max(1,P.cda);Mz+=-.15*L*-side;
Fx-=drag*this.u+M*G*gF;Fy-=side+M*G*gL;
const ax=Fx/M,ay=Fy/M;this.u+=(ax+this.r*this.v)*dt;this.v+=(ay-this.r*this.u)*dt;this.r+=Mz/P.IZ*dt;
const f=Math.min(1,dt/.075);this.ax+=(tx_-this.ax)*f;this.ay+=(ty_-this.ay)*f;
const f2=Math.min(1,dt/.012);this.axT+=(tx_-this.axT)*f2;this.ayT+=(ty_-this.ayT)*f2;
if(speed<.3&&thr<.02){const k=Math.max(0,1-dt*30);this.u*=k;this.v*=k;this.r*=k}
this.x+=(this.u*c-this.v*sn)*dt;this.y+=(this.u*sn+this.v*c)*dt;this.h+=this.r*dt;
for(const wh of w)wh.spin=(wh.spin+wh.om*dt)%(Math.PI*200);
if(T)this.walls(T)};

/* batida nos muros: impulso nos quatro cantos do carro */
car.walls=function(T){const c=Math.cos(this.h),sn=Math.sin(this.h);
for(let k=0;k<4;k++){const lx=k<2?P.len[0]-.1:-(P.len[1]-.1),ly=(k%2?-1:1)*(P.wid-.04),rx=lx*c-ly*sn,ry=lx*sn+ly*c;
const n=T.nearest(this.x+rx,this.y+ry,this.w[k].idx),i=n.i,lim=n.d>0?T.wl[i]:T.wr[i],pen=Math.abs(n.d)-(lim-.25);if(pen<=0)continue;
const s=Math.sign(n.d),ox=T.nx[i]*s,oy=T.ny[i]*s;this.x-=ox*Math.min(pen,.5);this.y-=oy*Math.min(pen,.5);
let vx=this.u*c-this.v*sn,vy=this.u*sn+this.v*c;const pvx=vx-this.r*ry,pvy=vy+this.r*rx,vn=pvx*ox+pvy*oy;if(vn<=0)continue;
const IZ=P.IZ,rn=rx*oy-ry*ox,j=1.25*vn/(1/M+rn*rn/IZ);vx-=j*ox/M;vy-=j*oy/M;this.r-=j*rn/IZ;
const tx=-oy,ty=ox,vt=pvx*tx+pvy*ty,rt=rx*ty-ry*tx,jt=clamp(vt/(1/M+rt*rt/IZ),-.35*j,.35*j);vx-=jt*tx/M;vy-=jt*ty/M;this.r-=jt*rt/IZ;
this.u=vx*c+vy*sn;this.v=-vx*sn+vy*c;if(vn>this.hit)this.damage(vn,k<2);this.hit=Math.max(this.hit,vn)}};
return car}

/* piloto automático: usado pelos adversários, no menu e nos testes */
function pilot(car,T,prof,state){const P=car.spec,n=T.nearest(car.x,car.y,state.i);state.i=n.i;const sp=Math.hypot(car.u,car.v);
const look=Math.round((4.5+P.L+sp*(.36+P.L*.025))/T.ds),j=T.wrap(n.i+look),off=clamp(T.line[j]+(state.off||0),-T.HW+1,T.HW-1),gx=T.px[j]+T.nx[j]*off,gy=T.py[j]+T.ny[j]*off;
const dx=gx-car.x,dy=gy-car.y,c=Math.cos(car.h),s=Math.sin(car.h),lx=dx*c+dy*s,ly=-dx*s+dy*c,delta=Math.atan(2*P.L*ly/(lx*lx+ly*ly));
const dmax=steerRange(P,sp,car.opts.steerHelp);
const vt=prof[T.wrap(n.i+Math.round(sp*.22/T.ds))],e=vt-sp;
return{steer:clamp(-delta*1.12/dmax,-1,1),throttle:clamp(e*.45+.1,0,1)*(1-clamp(Math.abs(car.v)/6,0,.7)),brake:clamp(-e*.3-.05,0,1)}}
/* perfil de velocidade do piloto automático para um carro numa pista */
function aiProfile(P,T,k=1){const df=P.df[0]+P.df[2]+(P.df[1]+P.df[3])*.5;
const sf=P.surf?P.surf[T.grip<1?1:0]:T.grip<1?SURF_W:SURF;
return T.profile(P.mu*G*.8*P.ai[0]*k,P.mu*G*P.mux*.65*P.ai[1]*k,P.ai[2]*(.78+.22*k),P.mu*.5*RHO*df/P.M*.62*k,T.grip,sf[4]/sf[0])}
return{DEV,tuned,steerRange,SURF,SURF_W,create,pilot,aiProfile,dyno,engine,knockAt,boostRef,boostAvail,tyre,TYRES,FAM,RPM}})();
