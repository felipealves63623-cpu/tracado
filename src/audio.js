/* ===== Som sintetizado ===== */
const Sound=(()=>{
let C=null,out,E,turbo,whine,tyre,wind,dirt,kerb,rain,noise,vol=.8,lastBlow=0,lastGear=1,voice='';const waves={};
/* um ciclo completo do motor (duas voltas); a ordem de ignição cai no harmônico igual ao número de cilindros */
const VOICES={
i4:[4,[0,.16,.42,.13,1,.1,.26,.09,.7,.07,.16,.06,.45,.05,.1,.05,.3,.04,.08,.03,.2]],
b4:[4,[0,.5,.72,.4,1,.34,.5,.22,.55,.16,.28,.12,.38,.08,.14,.06,.24,.04,.08,.03,.15]],
v8:[8,[0,.14,.55,.24,.66,.28,.52,.2,1,.14,.34,.1,.36,.08,.2,.07,.55,.05,.12,.04,.18,.03,.08,.03,.3]],
v6:[6,[0,.06,.14,.45,.2,.08,1,.07,.14,.36,.1,.05,.75,.04,.07,.16,.05,.03,.5,.02,.04,.1,.03,.02,.38]],
diesel:[6,[0,.3,.45,.65,.5,.4,1,.42,.55,.4,.38,.28,.7,.24,.3,.22,.24,.18,.42,.14,.18,.12,.14,.1,.25]]};
function wave(type){if(waves[type])return waves[type];const[cyl,amp]=VOICES[type]||VOICES.i4,N=48,re=new Float32Array(N),im=new Float32Array(N);
for(let k=1;k<N;k++){const a=amp[k]!==undefined?amp[k]:(k%cyl===0?.14:.02)*20/k,ph=k*k*.7;re[k]=a*Math.cos(ph);im[k]=a*Math.sin(ph)}return waves[type]=C.createPeriodicWave(re,im)}
/* iPhone: 'playback' faz o som tocar mesmo com a chave de silêncio; após ligação ou app em segundo plano o contexto fica
   'interrupted' e só volta dentro de um toque. Se nem assim voltar, o contexto é recriado. */
function destravar(){try{const b=C.createBuffer(1,1,22050),s=C.createBufferSource();s.buffer=b;s.connect(C.destination);s.start(0)}catch(e){}}
function recriar(){try{C&&C.close&&C.close()}catch(e){}C=null;voice='';init()}
function init(){try{try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}
 if(C){if(C.state!=='running'){destravar();const p=C.resume&&C.resume();if(p&&p.then)p.then(()=>{if(C&&C.state!=='running')recriar()},recriar)}return}
 const A=window.AudioContext||window.webkitAudioContext;if(!A)return;C=new A();destravar();
out=C.createGain();out.gain.value=0;const comp=C.createDynamicsCompressor();out.connect(comp);comp.connect(C.destination);
noise=C.createBuffer(1,C.sampleRate*2,C.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
const gain=(v,to)=>{const g=C.createGain();g.gain.value=v;g.connect(to||out);return g},filt=(t,f,q,to)=>{const b=C.createBiquadFilter();b.type=t;b.frequency.value=f;b.Q.value=q;b.connect(to);return b};
const osc=(t,f,to)=>{const o=C.createOscillator();if(typeof t=='string')o.type=t;else o.setPeriodicWave(t);o.frequency.value=f;o.connect(to);o.start();return o},src=to=>{const s=C.createBufferSource();s.buffer=noise;s.loop=true;s.connect(to);s.start(0,Math.random());return s};
/* motor */
voice='i4';const w4=wave(voice);
const eg=gain(0),lp=filt('lowpass',900,.9,eg),peak=filt('peaking',420,1.2,lp);peak.gain.value=7;
const shaper=C.createWaveShaper(),cur=new Float32Array(512);for(let i=0;i<512;i++){const x=i/255.5-1;cur[i]=Math.tanh(x*2.4)}shaper.curve=cur;shaper.connect(peak);
const pre=gain(.8,shaper),o1=osc(w4,8,pre),det=gain(.45,pre),o2=osc(w4,8.04,det),ig=gain(0,eg),ib=filt('bandpass',600,1.4,ig);src(ib);
E={eg,lp,pre,o1,o2,ig,ib};
const tg=gain(0),to=osc('sine',2000,tg);turbo={g:tg,o:to};
const wg=gain(0),wo=osc('triangle',500,wg);whine={g:wg,o:wo};
const sg=gain(0),sf=filt('bandpass',950,7,sg);src(sf);const sg2=gain(.5,sg),sf2=filt('bandpass',1500,9,sg2);src(sf2);tyre={g:sg,f:sf,f2:sf2};
const ng=gain(0),nf=filt('lowpass',500,.3,ng);src(nf);wind={g:ng,f:nf};
const dg=gain(0),df=filt('lowpass',240,.8,dg);src(df);dirt={g:dg};
const kg=gain(0),kf=filt('lowpass',200,1,kg),ko=osc('square',40,kf);kerb={g:kg,o:ko};
const rg=gain(0),rf=filt('highpass',2600,.4,rg);src(rf);const pg=gain(0),pf=filt('bandpass',1900,.5,pg);src(pf);rain={g:rg,p:pg,f:pf}}catch(e){C=null}}
const set=(p,v,t=.03)=>p.setTargetAtTime(v,C.currentTime,t);
function burst(freq,end,dur,g,q=1.2,type='bandpass'){if(!C)return;try{const s=C.createBufferSource(),f=C.createBiquadFilter(),a=C.createGain(),t=C.currentTime;s.buffer=noise;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(freq,t);f.frequency.exponentialRampToValueAtTime(end,t+dur);a.gain.setValueAtTime(g,t);a.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(f);f.connect(a);a.connect(out);s.start(t,Math.random());s.stop(t+dur+.05)}catch(e){}}
function update(s){if(!C)return;set(out.gain,s.on?vol:0,.08);if(!s.on)return;
const[type,mul]=s.voice||['i4',1];if(type!==voice){voice=type;const w=wave(type);E.o1.setPeriodicWave(w);E.o2.setPeriodicWave(w)}
const ref=s.rpm*(s.rs||1),f=Math.max(6,s.rpm/120*mul),thr=s.throttle,big=type==='diesel',wet=s.wet||0;set(E.o1.frequency,f,.012);set(E.o2.frequency,f*(type==='v8'||big?1.011:1.006),.012);
const cut=s.limit?(Math.sin(C.currentTime*140)>0?.25:1):1;
set(E.lp.frequency,(350+ref*.24+thr*2100+(s.cockpit?-200:300))*(big?.6:type==='v6'?1.35:1),.03);set(E.pre.gain,.45+thr*.75,.03);set(E.eg.gain,(.11+thr*.17+ref/90000)*cut*(s.shifting?.45:1),.015);
set(E.ib.frequency,f*(big?22:14),.03);set(E.ig.gain,big?.05+thr*.13:thr*.1*Math.min(1,ref/5000),.05);
set(turbo.o.frequency,(big?900:1500)+s.boost*(big?900:3300)+ref*.1,.05);set(turbo.g.gain,Math.min(.07,Math.max(0,s.boost)**1.6*(big?.007:.014)),.08);
set(whine.o.frequency,40+s.speed*(big?34:21),.03);set(whine.g.gain,Math.min(.018,s.speed*.00032)*(s.cockpit?1.8:1),.05);
set(tyre.g.gain,Math.min(.34,s.skid*.2)*(1-.65*wet),.04);set(tyre.f.frequency,(big?480:760)+s.skid*180+s.speed*2,.05);set(tyre.f2.frequency,(big?900:1320)+s.skid*260,.05);
set(wind.g.gain,Math.min(.3,s.speed*s.speed*.000055),.1);set(wind.f.frequency,240+s.speed*13,.1);
set(dirt.g.gain,s.dirt*Math.min(.9,s.speed*.04),.05);set(kerb.g.gain,s.kerb&&s.speed>3?.16:0,.01);set(kerb.o.frequency,Math.min(110,14+s.speed*1.5),.02);
set(rain.g.gain,wet*(s.cockpit?.07:.1),.4);set(rain.p.gain,wet*Math.min(.26,s.speed*.0042),.08);set(rain.f.frequency,1500+s.speed*26,.1);
if(s.blow>.9&&lastBlow<=.9)burst(big?2600:4200,big?500:900,big?.7:.42,.16,.8);lastBlow=s.blow;
if(s.gear!==lastGear){if(Math.abs(s.speed)>8)burst(big?500:900,big?80:120,big?.16:.09,.12,.7,'lowpass');lastGear=s.gear}}
return{init,estado:()=>C?C.state:'sem',update,burst,setVol(v){vol=v},crash(v){burst(700,60,.35,Math.min(.8,v*.07),.5,'lowpass')},beep(f,d=.14){if(!C)return;try{const o=C.createOscillator(),g=C.createGain(),t=C.currentTime;o.frequency.value=f;g.gain.setValueAtTime(.14*vol,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(C.destination);o.start(t);o.stop(t+d)}catch(e){}},suspend(){try{C&&C.suspend()}catch(e){}}}})();
