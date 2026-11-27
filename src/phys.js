/* ===== Física: motor com ECU, transmissão, pneus, transferência de peso e aerodinâmica ===== */
const Phys=(()=>{
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const interp=(X,Y,x)=>{if(x<=X[0])return Y[0];for(let i=1;i<X.length;i++)if(x<=X[i])return lerp(Y[i-1],Y[i],(x-X[i-1])/(X[i]-X[i-1]));return Y[Y.length-1]};
const RPM=[2000,3000,4000,5000,6000,7000,8000];
const ECU0=()=>({fuel:'gas',boost:[.5,.9,1,1,1,.9,.8],ign:[20,17,17,18,19,20,21],lambda:.82,limit:7600,launch:4500,antilag:false,knockCtl:true});
const SET0=()=>({pf:27,pr:27,bias:67,wing:5,diff:40,final:3.9,arb:56,paint:'#1f8a4c'});
const T_RPM=[800,1500,2000,3000,4000,5000,6000,7000,8000,9000],T_NM=[100,132,150,173,189,196,192,178,156,128];
/* avanço de máximo torque e limite de detonação (graus antes do PMS) */
const mbt=(rpm,b,eth)=>22+(rpm-2000)/600-5*b+(eth?2:0);
const knockLimit=(rpm,b,lam,eth)=>27-10*b+(rpm-4000)/900+(lam<1?(1-lam)*25:-(lam-1)*45)+(eth?8:0);
function engine(rpm,boost,ecu,health){const eth=ecu.fuel==='eth',adv=interp(RPM,ecu.ign,rpm),kl=knockLimit(rpm,boost,ecu.lambda,eth),knock=Math.max(0,adv-kl);
const used=ecu.knockCtl?Math.min(adv,kl):adv,m=mbt(rpm,boost,eth);
const fi=clamp(1-.0006*(used-m)**2,.55,1),fl=clamp(1-1.3*(ecu.lambda-(eth?.85:.87))**2,.6,1),fk=ecu.knockCtl?1:clamp(1-.025*knock,.5,1);
const fric=8+rpm*.0035,gross=interp(T_RPM,T_NM,rpm)*(1+boost*.9)*fi*fl*fk*(eth?1.05:1)*health;
const egt=760+480*(ecu.lambda-.8)+70*boost+(m-used)*7+(rpm-5000)*.012-(eth?70:0);
return{full:gross-fric,fric,knock,egt,adv:used}}
const spool=rpm=>smooth(1500,4300,rpm)*(1-Math.max(0,rpm-7200)/7000);
const boostAvail=(rpm,ecu)=>Math.min(interp(RPM,ecu.boost,rpm),2.3*spool(rpm));
/* puxada no dinamômetro: mesma função de motor usada na pista */
function dyno(ecu){const out=[];for(let r=1500;r<=ecu.limit;r+=100){const b=boostAvail(r,ecu),e=engine(r,b,ecu,1);out.push({rpm:r,nm:e.full,cv:e.full*r/7023.5,boost:b,knock:e.knock,egt:e.egt,adv:e.adv})}return out}

const M=1285,G=9.81,L=2.55,A=1.22,B=1.33,TW=1.58,H=.46,IZ=1850,R=.32,IW=1.15,IE=.17,RHO=1.2,CDA=.66;
const RATIOS=[3.55,2.2,1.6,1.27,1.04,.87],REV=3.3,IDLE=950*Math.PI/30,RAD=30/Math.PI;
/* fórmula mágica normalizada: pico de aderência em rho = 1 */
const TC_=1.42,TB=Math.tan(Math.PI/(2*TC_));
const shape=r=>Math.sin(TC_*Math.atan(TB*r));
/* curso de direção sensível à velocidade (a ajuda deixa um pouco menor) */
const steerRange=(v,help)=>Math.min(.56,L*(help?15:19)/Math.max(60,v*v)+(help?.085:.1));
const WP=[[A,TW/2],[A,-TW/2],[-B,TW/2],[-B,-TW/2]];

function create(setup,ecu,opts){
const car={setup,ecu,opts,x:0,y:0,h:0,u:0,v:0,r:0,ax:0,ay:0,steer:0,gear:1,shiftT:0,locked:false,we:IDLE,rpm:950,boost:0,health:1,egt:400,knock:0,limiting:false,tcCut:1,tcOn:false,absOn:false,throttle:0,brake:0,blow:0,revT:0,hit:0,
w:WP.map(()=>({om:0,sx:0,sy:0,fz:M*G/4,temp:68,slip:0,surf:0,abs:1,spin:0,idx:-1,d:0,fx:0,fy:0}))};
car.place=(x,y,h,speed,idx)=>{let g=1;while(g<6&&speed/R*RATIOS[g-1]*setup.final>6200/RAD)g++;
Object.assign(car,{x,y,h,u:speed,v:0,r:0,ax:0,ay:0,steer:0,shiftT:0,boost:0,gear:g,hit:0,blow:0,tcCut:1,limiting:false});
car.w.forEach(w=>{w.om=speed/R;w.sx=w.sy=0;w.idx=idx;w.abs=1});car.we=Math.max(IDLE,speed/R*RATIOS[g-1]*setup.final);car.locked=speed>3};

function shift(to){if(car.shiftT>0||to===car.gear||to<-1||to>6||to===0)return false;
if(to>0&&car.gear>0&&to<car.gear){const rpm=Math.abs(car.u)/R*RATIOS[to-1]*setup.final*RAD;if(rpm>ecu.limit+500)return false}
if(car.gear>0&&to>car.gear&&car.boost>.5)car.blow=Math.max(car.blow,.5);
car.gear=to;car.shiftT=.11;car.locked=false;return true}
car.shift=shift;

car.step=function(inp,dt,T){const S=this.setup,E=this.ecu,O=this.opts,w=this.w;
let thr=clamp(inp.throttle,0,1),brk=clamp(inp.brake,0,1),hand=0;
const speed=Math.hypot(this.u,this.v);
/* câmbio automático e ré */
if(O.auto){if(this.gear>0){if(speed<.6&&brk>.5&&thr<.1&&!inp.hold){this.revT+=dt;if(this.revT>.55){shift(-1);this.revT=0}}else this.revT=0;
 if(this.shiftT<=0&&this.locked){const rpm=this.rpm,g=this.gear;this.limT=rpm>E.limit-220?(this.limT||0)+dt:0;
 if(g<6&&rpm>E.limit-260&&thr>.3&&(w[2].slip<1.6&&w[3].slip<1.6||this.limT>.5))shift(g+1);
 else if(g>1){const lower=rpm*RATIOS[g-2]/RATIOS[g-1];if(lower<E.limit-(brk>.2?1500:2300)&&(rpm<4300||brk>.2))shift(g-1)}}
 else if(this.shiftT<=0&&this.gear>1&&speed<6)shift(1)}
 else if(this.gear<0){const t=thr;thr=brk;brk=t;if(speed<.8&&brk>.4)shift(1)}}
this.throttle=thr;this.brake=brk;
/* direção: limite depende da velocidade; ajuda de contraesterço opcional */
const dmax=steerRange(speed,O.steerHelp);
let target=-clamp(inp.steer,-1,1)*dmax;
if(O.steerHelp&&this.u>8){const beta=Math.atan2(this.v+(-B)*this.r,this.u);if(Math.abs(beta)>.1)target+=(beta-Math.sign(beta)*.1)*.9}
target=clamp(target,-.58,.58);const rate=(O.steerHelp?2.4:3.4)*dt;this.steer+=clamp(target-this.steer,-rate,rate);
/* turbo */
const rpm=this.we*RAD;this.rpm=rpm;
const want=boostAvail(rpm,E)*(E.antilag&&thr<.2&&rpm>3000?.72:Math.pow(thr,1.4));
const tau=want>this.boost?.42-.2*spool(rpm):.12;
if(thr<.15&&this.boost>.45&&!E.antilag&&this.blow<=0&&this.lastThr>.6)this.blow=1;
this.lastThr=lerp(this.lastThr||0,thr,Math.min(1,dt*14));this.blow=Math.max(0,this.blow-dt*3);
this.boost+=(want-this.boost)*Math.min(1,dt/tau);
const en=engine(rpm,this.boost,E,this.health);
this.knock=thr>.7?en.knock:0;this.egt=lerp(this.egt,lerp(420,en.egt,thr),Math.min(1,dt*1.5));
if(!E.knockCtl&&this.knock>0)this.health=Math.max(.35,this.health-this.knock*dt*.0018);
if(this.egt>990)this.health=Math.max(.35,this.health-(this.egt-990)*dt*.00004);
/* largada: segura o giro com freio e acelerador */
this.launching=speed<1.2&&thr>.8&&brk>.5&&this.gear===1;
const lim=this.launching?E.launch:E.limit;
if(rpm>lim)this.limiting=true;else if(rpm<lim-140)this.limiting=false;
if(this.launching)this.boost=Math.max(this.boost,this.boost+(boostAvail(rpm,E)*.8-this.boost)*Math.min(1,dt*3));
/* controle de tração */
const rs=Math.max(w[2].sx,w[3].sx)*(this.gear<0?-1:1),rl=Math.max(Math.abs(w[2].sy),Math.abs(w[3].sy));
if(O.tc&&thr>.1&&speed>1&&(rs>.115||(rl>.19&&rs>.04))){this.tcCut=Math.max(.12,this.tcCut-dt*14);this.tcOn=true}else{this.tcCut=Math.min(1,this.tcCut+dt*4);if(this.tcCut>.97)this.tcOn=false}
let Te=this.limiting?-en.fric:thr*this.tcCut*(en.full+en.fric)-en.fric-(1-thr)*(10+rpm*.0042);
if(this.shiftT>0)this.shiftT-=dt;
/* forças nos pneus */
const c=Math.cos(this.h),sn=Math.sin(this.h),q=.5*RHO*speed*speed;
const wing=S.wing/10,dfF=q*(.16+.22*wing),dfR=q*(.2+.55*wing),cda=CDA+.12*wing;
const wF=M*G*B/L-M*this.ax*H/L+dfF,wR=M*G*A/L+M*this.ax*H/L+dfR,lt=M*this.ay*H/TW,arb=S.arb/100;
w[0].fz=Math.max(0,wF/2-lt*arb);w[1].fz=Math.max(0,wF/2+lt*arb);w[2].fz=Math.max(0,wR/2-lt*(1-arb));w[3].fz=Math.max(0,wR/2+lt*(1-arb));
let Fx=0,Fy=0,Mz=0;this.absOn=false;
for(let k=0;k<4;k++){const wh=w[k],[wx,wy]=WP[k],front=k<2;
 const gx=this.x+wx*c-wy*sn,gy=this.y+wx*sn+wy*c;
 if(T){const n=T.nearest(gx,gy,wh.idx);wh.idx=n.i;wh.d=n.d;wh.surf=T.surface(n.i,n.d)}
 const del=front?this.steer:0,cd=Math.cos(del),sd=Math.sin(del);
 const vx=this.u-this.r*wy,vy=this.v+this.r*wx,vl=vx*cd+vy*sd,vt=-vx*sd+vy*cd,av=Math.abs(vl),slipV=wh.om*R-vl;
 /* comprimento de relaxação mantém o pneu estável parado e em alta */
 wh.sx=clamp((wh.sx+dt*slipV/.11)/(1+dt*av/.11),-3,3);wh.sy=clamp((wh.sy-dt*vt/.22)/(1+dt*av/.22),-2,2);
 const low=Math.max(0,1-av/4),kx=wh.sx+slipV*.045*low,ky=wh.sy-vt*.06*low;
 const press=front?S.pf:S.pr,pg=1-.0007*(press-27)**2,tg=1-Math.min(.14,.00004*(wh.temp-85)**2);
 const surfMu=[1,.93,.5,.62][wh.surf],mu=1.42*surfMu*pg*tg*(1-.075*(wh.fz/3200-1));
 const px_=.105*(1+(press-27)*-.008),py_=.135*(1+(press-27)*-.01)*(front?1.04:.94);
 const sx=kx/px_,sy=ky/py_,rho=Math.hypot(sx,sy);let fx=0,fy=0;
 if(rho>1e-6){const F=mu*wh.fz*shape(rho);fx=F*sx/rho;fy=F*sy/rho*.98}
 wh.fx=fx;wh.fy=fy;wh.slip=rho;wh.speed=Math.hypot(vl,vt);
 /* aquecimento e resfriamento do pneu */
 const power=Math.abs(fx*slipV)+Math.abs(fy*vt);
 wh.temp=clamp(wh.temp+dt*(Math.min(power,60000)*(wh.surf<2?.00028:.00004)+av*.012*(wh.surf<2?1:0)-(wh.temp-26)*(.012+.0006*av)),20,170);
 const roll=(wh.surf===2?.055:wh.surf===3?.24:.012)*wh.fz,rf=roll*clamp(vl*2,-1,1);
 const bx=(fx-rf)*cd-fy*sd,by=(fx-rf)*sd+fy*cd;Fx+=bx;Fy+=by;Mz+=wx*by-wy*bx;
 if(wh.surf===1&&speed>3)Mz+=Math.sin(this.x*4.1+this.y*3.7)*wh.fz*.012;}
/* freios com ABS */
const bt=brk*6600,bias=S.bias/100;
/* ABS: controlador proporcional-integral sobre o escorregamento de cada roda */
const Tb=w.map((wh,k)=>{let f=1;if(O.abs&&brk>.05&&speed>2.5){const err=wh.sx+.105;wh.abs=clamp(wh.abs+err*100*dt,.1,1);f=clamp(wh.abs+Math.min(0,err)*8,.05,1);if(f<.97)this.absOn=true}else wh.abs=1;return bt*(k<2?bias:1-bias)/2*f});
if(this.launching){Tb[2]=Tb[3]=3000}
const toward0=(o,d)=>o>0?Math.max(0,o-d):Math.min(0,o+d);
for(let k=0;k<2;k++){const wh=w[k];wh.om=toward0(wh.om-wh.fx*R/IW*dt,Tb[k]/IW*dt)}
/* eixo traseiro: embreagem, câmbio e diferencial autoblocante */
const ratio=(this.gear>0?RATIOS[this.gear-1]:-REV)*S.final,eff=.9;
let l=w[2],rr=w[3],avg=(l.om+rr.om)/2,dif=rr.om-l.om,Tin=0;
const Fl=(l.fx+rr.fx)*R,win=avg*ratio;
if(this.shiftT>0||this.launching){this.locked=false;
 if(this.launching)this.we+=Te/IE*dt;else this.we+=clamp(Math.max(IDLE,win)-this.we,-2400*dt,1700*dt);
 avg+=-Fl/(2*IW)*dt}
else{/* embreagem de atrito resolvida implicitamente: trava quando o torque necessário cabe na capacidade */
 const engage=speed<9?smooth(IDLE*1.15,IDLE*1.15+(O.tc?210:260),this.we):1;
 const cap=engage*(speed<9&&O.tc?clamp(en.full*1.05,120,330)*Math.max(.5,this.tcCut):620);
 const slip=this.we-win,need=(slip/dt+Te/IE+ratio*Fl/(2*IW))/(1/IE+ratio*ratio*eff/(2*IW)),Tc=clamp(need,-cap,cap);
 this.we+=(Te-Tc)/IE*dt;Tin=Tc*ratio*eff;avg+=(Tin-Fl)/(2*IW)*dt;
 this.locked=cap>1&&Math.abs(need)<=cap}
if(this.we<IDLE){this.we=Math.min(IDLE,this.we+500*dt)}
this.we=Math.min(this.we,(E.limit+700)/RAD);
avg=toward0(avg,(Tb[2]+Tb[3])/(this.locked?2*IW+IE*ratio*ratio:2*IW)*dt);
dif+=-(rr.fx-l.fx)*R/IW*dt;dif=toward0(dif,(60+S.diff/100*Math.abs(Tin))*2/IW*dt);
if(Tb[2]>0&&Math.abs(avg)<.01)dif=0;
l.om=avg-dif/2;rr.om=avg+dif/2;
/* corpo */
const drag=.5*RHO*cda*speed;Fx-=drag*this.u;Fy-=drag*this.v*2.2;
const ax=Fx/M,ay=Fy/M;this.u+=(ax+this.r*this.v)*dt;this.v+=(ay-this.r*this.u)*dt;this.r+=Mz/IZ*dt;
const f=Math.min(1,dt/.075);this.ax+=(ax-this.ax)*f;this.ay+=(ay-this.ay)*f;
if(speed<.25&&thr<.02){const k=Math.max(0,1-dt*(brk>.05?30:3));this.u*=k;this.v*=k;this.r*=k}
this.x+=(this.u*c-this.v*sn)*dt;this.y+=(this.u*sn+this.v*c)*dt;this.h+=this.r*dt;
for(const wh of w)wh.spin=(wh.spin+wh.om*dt)%(Math.PI*200);
if(T)this.walls(T)};

/* batida nos muros: impulso nos quatro cantos do carro */
car.walls=function(T){const c=Math.cos(this.h),sn=Math.sin(this.h);
for(let k=0;k<4;k++){const lx=k<2?2.1:-2.1,ly=k%2?-.9:.9,rx=lx*c-ly*sn,ry=lx*sn+ly*c;
const n=T.nearest(this.x+rx,this.y+ry,this.w[k].idx),i=n.i,lim=n.d>0?T.wl[i]:T.wr[i],pen=Math.abs(n.d)-(lim-.25);if(pen<=0)continue;
const s=Math.sign(n.d),ox=T.nx[i]*s,oy=T.ny[i]*s;this.x-=ox*Math.min(pen,.5);this.y-=oy*Math.min(pen,.5);
let vx=this.u*c-this.v*sn,vy=this.u*sn+this.v*c;const pvx=vx-this.r*ry,pvy=vy+this.r*rx,vn=pvx*ox+pvy*oy;if(vn<=0)continue;
const rn=rx*oy-ry*ox,j=1.25*vn/(1/M+rn*rn/IZ);vx-=j*ox/M;vy-=j*oy/M;this.r-=j*rn/IZ;
const tx=-oy,ty=ox,vt=pvx*tx+pvy*ty,rt=rx*ty-ry*tx,jt=clamp(vt/(1/M+rt*rt/IZ),-.35*j,.35*j);vx-=jt*tx/M;vy-=jt*ty/M;this.r-=jt*rt/IZ;
this.u=vx*c+vy*sn;this.v=-vx*sn+vy*c;this.hit=Math.max(this.hit,vn)}};
return car}

/* piloto automático: usado no menu e nos testes */
function pilot(car,T,prof,state){const n=T.nearest(car.x,car.y,state.i);state.i=n.i;const sp=Math.hypot(car.u,car.v);
const look=Math.round((7+sp*.42)/T.ds),j=T.wrap(n.i+look),off=clamp(T.line[j]+(state.off||0),-T.HW+1,T.HW-1),gx=T.px[j]+T.nx[j]*off,gy=T.py[j]+T.ny[j]*off;
const dx=gx-car.x,dy=gy-car.y,c=Math.cos(car.h),s=Math.sin(car.h),lx=dx*c+dy*s,ly=-dx*s+dy*c,delta=Math.atan(2*L*ly/(lx*lx+ly*ly));
const dmax=steerRange(sp,car.opts.steerHelp);
const vt=prof[T.wrap(n.i+Math.round(sp*.2/T.ds))],e=vt-sp;
return{steer:clamp(-delta*1.12/dmax,-1,1),throttle:clamp(e*.45+.1,0,1)*(1-clamp(Math.abs(car.v)/6,0,.7)),brake:clamp(-e*.3-.05,0,1)}}
return{create,pilot,dyno,engine,knockLimit,boostAvail,ECU0,SET0,RPM,RATIOS,R,L}})();
