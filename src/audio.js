/* ===== Som sintetizado ===== */
const Sound=(()=>{
let C=null,out,E,turbo,whine,tyre,wind,dirt,kerb,noise,vol=.8,lastBlow=0,lastGear=1;
function init(){try{if(C){C.resume&&C.resume();return}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;C=new A();
out=C.createGain();out.gain.value=0;const comp=C.createDynamicsCompressor();out.connect(comp);comp.connect(C.destination);
noise=C.createBuffer(1,C.sampleRate*2,C.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
const gain=(v,to)=>{const g=C.createGain();g.gain.value=v;g.connect(to||out);return g},filt=(t,f,q,to)=>{const b=C.createBiquadFilter();b.type=t;b.frequency.value=f;b.Q.value=q;b.connect(to);return b};
const osc=(t,f,to)=>{const o=C.createOscillator();if(typeof t=='string')o.type=t;else o.setPeriodicWave(t);o.frequency.value=f;o.connect(to);o.start();return o},src=to=>{const s=C.createBufferSource();s.buffer=noise;s.loop=true;s.connect(to);s.start(0,Math.random());return s};
/* motor 4 cilindros: onda com um ciclo completo (duas voltas), ordem de ignição no 4º harmônico */
const N=48,re=new Float32Array(N),im=new Float32Array(N),amp=[0,.16,.42,.13,1,.1,.26,.09,.7,.07,.16,.06,.45,.05,.1,.05,.3,.04,.08,.03,.2];
for(let k=1;k<N;k++){const a=amp[k]!==undefined?amp[k]:(k%4===0?.14:.02)*20/k,ph=k*k*.7;re[k]=a*Math.cos(ph);im[k]=a*Math.sin(ph)}
const wave=C.createPeriodicWave(re,im);
const eg=gain(0),lp=filt('lowpass',900,.9,eg),peak=filt('peaking',420,1.2,lp);peak.gain.value=7;
const shaper=C.createWaveShaper(),cur=new Float32Array(512);for(let i=0;i<512;i++){const x=i/255.5-1;cur[i]=Math.tanh(x*2.4)}shaper.curve=cur;shaper.connect(peak);
const pre=gain(.8,shaper),o1=osc(wave,8,pre),det=gain(.45,pre),o2=osc(wave,8.04,det),ig=gain(0,eg),ib=filt('bandpass',600,1.4,ig);src(ib);
E={eg,lp,pre,o1,o2,ig,ib};
const tg=gain(0),to=osc('sine',2000,tg);turbo={g:tg,o:to};
const wg=gain(0),wo=osc('triangle',500,wg);whine={g:wg,o:wo};
const sg=gain(0),sf=filt('bandpass',950,7,sg);src(sf);const sg2=gain(.5,sg),sf2=filt('bandpass',1500,9,sg2);src(sf2);tyre={g:sg,f:sf,f2:sf2};
const ng=gain(0),nf=filt('lowpass',500,.3,ng);src(nf);wind={g:ng,f:nf};
const dg=gain(0),df=filt('lowpass',240,.8,dg);src(df);dirt={g:dg};
const kg=gain(0),kf=filt('lowpass',200,1,kg),ko=osc('square',40,kf);kerb={g:kg,o:ko}}catch(e){C=null}}
const set=(p,v,t=.03)=>p.setTargetAtTime(v,C.currentTime,t);
function burst(freq,end,dur,g,q=1.2,type='bandpass'){if(!C)return;try{const s=C.createBufferSource(),f=C.createBiquadFilter(),a=C.createGain(),t=C.currentTime;s.buffer=noise;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(freq,t);f.frequency.exponentialRampToValueAtTime(end,t+dur);a.gain.setValueAtTime(g,t);a.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(f);f.connect(a);a.connect(out);s.start(t,Math.random());s.stop(t+dur+.05)}catch(e){}}
function update(s){if(!C)return;set(out.gain,s.on?vol:0,.08);if(!s.on)return;
const f=Math.max(6,s.rpm/120),thr=s.throttle;set(E.o1.frequency,f,.012);set(E.o2.frequency,f*1.006,.012);
const cut=s.limit?(Math.sin(C.currentTime*140)>0?.25:1):1;
set(E.lp.frequency,350+s.rpm*.24+thr*2100+(s.cockpit?-200:300),.03);set(E.pre.gain,.45+thr*.75,.03);set(E.eg.gain,(.11+thr*.17+s.rpm/90000)*cut*(s.shifting?.45:1),.015);
set(E.ib.frequency,f*14,.03);set(E.ig.gain,thr*.1*Math.min(1,s.rpm/5000),.05);
set(turbo.o.frequency,1500+s.boost*3300+s.rpm*.1,.05);set(turbo.g.gain,Math.max(0,s.boost)**1.6*.014,.08);
set(whine.o.frequency,40+s.speed*21,.03);set(whine.g.gain,Math.min(.018,s.speed*.00032)*(s.cockpit?1.8:1),.05);
set(tyre.g.gain,Math.min(.34,s.skid*.2),.04);set(tyre.f.frequency,760+s.skid*180+s.speed*2,.05);set(tyre.f2.frequency,1320+s.skid*260,.05);
set(wind.g.gain,Math.min(.3,s.speed*s.speed*.000055),.1);set(wind.f.frequency,240+s.speed*13,.1);
set(dirt.g.gain,s.dirt*Math.min(.9,s.speed*.04),.05);set(kerb.g.gain,s.kerb&&s.speed>3?.16:0,.01);set(kerb.o.frequency,Math.min(110,14+s.speed*1.5),.02);
if(s.blow>.9&&lastBlow<=.9)burst(4200,900,.42,.16,.8);lastBlow=s.blow;
if(s.gear!==lastGear){if(Math.abs(s.speed)>8)burst(900,120,.09,.12,.7,'lowpass');lastGear=s.gear}}
return{init,update,burst,setVol(v){vol=v},crash(v){burst(700,60,.35,Math.min(.8,v*.07),.5,'lowpass')},beep(f,d=.14){if(!C)return;try{const o=C.createOscillator(),g=C.createGain(),t=C.currentTime;o.frequency.value=f;g.gain.setValueAtTime(.14*vol,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(C.destination);o.start(t);o.stop(t+d)}catch(e){}},suspend(){try{C&&C.suspend()}catch(e){}}}})();
