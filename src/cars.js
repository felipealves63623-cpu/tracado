/* ===== Carros originais: chassi, motor, câmbio, suspensão, som e câmeras ===== */
const Cars=(()=>{
const ecu=(boost,ign,limit,launch,o={})=>Object.assign({fuel:'gas',boost,ign,lambda:.82,limit,launch,antilag:false,knockCtl:true},o);
const IGN=[20,17,17,18,19,20,21];
/* rs leva a rotação real para a faixa de referência do mapa (7600 rpm); tq escala o torque;
   bg é o ganho por bar e kb o peso do bar na detonação. df = [diant, diant/asa, tras, tras/asa] em m². */
const LIST=[
{id:'onca',name:'Onça RS',tipo:'Cupê turbo',drive:'rwd',
 M:1285,A:1.22,B:1.33,TW:1.58,H:.46,IZ:1850,R:.32,IW:1.15,IE:.17,
 ratios:[3.55,2.2,1.6,1.27,1.04,.87],rev:3.3,rs:1,tq:1,fr:1,bg:.9,kb:1,boostCap:2.3,boostMax:1.8,lag:1,idle:950,clutch:620,
 limits:[6500,8200],launches:[3000,6000],mu:1.42,fz0:3200,topt:85,brk:6600,cda:.66,wd:.12,df:[.16,.22,.2,.55],steerMax:.56,rl:1,
 sus:{f:[2.2,2.35],z:.65,arb:.6,hrc:.08,hpc:.12},pOpt:27,pRange:[22,34],finals:[3.2,4.6],
 ecu:ecu([.5,.9,1,1,1,.9,.8],IGN,7600,4500),set:{bias:67,wing:5,diff:40,final:3.9,arb:56,paint:'#1f8a4c'},
 len:[2.2,2.2],wid:.92,sound:['i4',1],ai:[1,1,80],
 cam:{d:5.95,h:2.08,eye:[-.22,1.105,-.34],hood:[.92,1.14]},wheelW:[1,1]},
{id:'tatu',name:'Tatu Copa',tipo:'Hatch de copa',drive:'fwd',
 M:1060,A:1.02,B:1.48,TW:1.5,H:.47,IZ:1380,R:.3,IW:.95,IE:.13,
 ratios:[3.5,2.2,1.6,1.24,1.0,.84],rev:3.3,rs:1.05,tq:.65,fr:.7,bg:.9,kb:1,boostCap:2.3,boostMax:1.6,lag:.85,idle:950,clutch:420,
 limits:[6200,7800],launches:[3000,5500],mu:1.44,fz0:2640,topt:82,brk:5000,cda:.66,wd:.1,df:[.12,.1,.12,.35],steerMax:.57,rl:1,
 sus:{f:[2.3,2.55],z:.68,arb:.55,hrc:.07,hpc:.1},pOpt:28,pRange:[22,36],finals:[3.6,5],
 ecu:ecu([.45,.8,.9,.9,.9,.82,.7],IGN,7200,4000),set:{bias:70,wing:4,diff:35,final:4.2,arb:44,paint:'#f2b705'},
 len:[1.86,1.96],wid:.88,sound:['i4',1.04],ai:[.99,.95,70],
 cam:{d:5.6,h:2.15,eye:[-.3,1.27,-.34],hood:[.82,1.22]},wheelW:[.92,.92]},
{id:'lobo',name:'Lobo 4x4',tipo:'Sedã de rali',drive:'awd',
 M:1360,A:1.15,B:1.47,TW:1.56,H:.49,IZ:1950,R:.32,IW:1.15,IE:.16,
 ratios:[3.4,2.25,1.65,1.28,1.03,.85],rev:3.3,rs:1.04,tq:1.08,fr:1,bg:.9,kb:1,boostCap:2.3,boostMax:1.8,lag:1,idle:950,clutch:680,
 limits:[6200,7800],launches:[3000,6000],mu:1.46,fz0:3390,topt:80,brk:7200,cda:.76,wd:.1,df:[.15,.2,.22,.5],steerMax:.6,rl:1,
 sus:{f:[1.75,1.85],z:.75,arb:.35,hrc:.09,hpc:.12},pOpt:28,pRange:[22,36],finals:[3.5,4.8],
 ecu:ecu([.6,1,1.15,1.15,1.1,1,.85],IGN,7300,5000),set:{bias:64,wing:5,diff:50,final:4.1,arb:52,split:42,paint:'#1546b0'},
 len:[2.17,2.17],wid:.92,sound:['b4',1],ai:[.99,.98,75],
 cam:{d:6.1,h:2.3,eye:[-.28,1.27,-.34],hood:[.95,1.24]},wheelW:[1,1]},
{id:'jaguatirica',name:'Jaguatirica GT',tipo:'Gran turismo',drive:'rwd',
 M:1270,A:1.36,B:1.34,TW:1.7,H:.4,IZ:1720,R:.34,IW:1.35,IE:.16,
 ratios:[2.9,2.12,1.68,1.38,1.17,1.0],rev:3.1,rs:.97,tq:2.4,fr:1.6,bg:.9,kb:1,boostCap:2.3,boostMax:1,lag:.6,idle:1100,clutch:1000,
 limits:[6800,8400],launches:[3500,6000],mu:1.6,fz0:3160,topt:90,brk:10200,cda:.82,wd:.16,df:[.7,.55,.85,1.05],steerMax:.5,rl:.9,
 sus:{f:[3.1,3.3],z:.7,arb:.8,hrc:.06,hpc:.09},pOpt:27,pRange:[22,34],finals:[3.2,4.6],
 ecu:ecu([.25,.32,.35,.35,.35,.34,.3],[22,21,21,22,23,24,25],7800,4800),set:{bias:61,wing:6,diff:55,final:3.8,arb:54,paint:'#ff6a13'},
 len:[2.32,2.22],wid:1.01,sound:['v8',1],ai:[1,1,84],
 cam:{d:6.2,h:2.02,eye:[-.3,1.03,-.35],hood:[.98,1.04]},wheelW:[1.12,1.2]},
{id:'carcara',name:'Carcará F',tipo:'Fórmula',drive:'rwd',
 M:720,A:1.65,B:1.35,TW:1.62,H:.29,IZ:900,R:.33,IW:.85,IE:.09,
 ratios:[2.75,2.1,1.72,1.45,1.25,1.1],rev:3,rs:.66,tq:.95,fr:.8,bg:.9,kb:1,boostCap:2.3,boostMax:1.6,lag:.6,idle:3200,clutch:640,
 limits:[9500,12500],launches:[5000,9000],mu:1.72,fz0:1800,topt:95,brk:7600,cda:.95,wd:.2,df:[1,.8,1.25,1.35],steerMax:.42,rl:.75,
 sus:{f:[4.2,4.5],z:.7,arb:1,hrc:.03,hpc:.05},pOpt:21,pRange:[17,27],finals:[3.2,4.6],
 ecu:ecu([.5,.85,.95,1,1,.95,.85],IGN,11500,7000),set:{bias:59,wing:6,diff:45,final:3.9,arb:55,paint:'#c8261c'},
 len:[2.75,2.05],wid:.98,sound:['v6',1],ai:[.98,.98,92],
 cam:{d:5.9,h:1.9,eye:[-.2,.93,0],hood:[.75,.94],open:true},wheelW:[1.05,1.4]},
{id:'boi',name:'Boi Bravo',tipo:'Caminhão de corrida',drive:'rwd',
 M:5300,A:1.65,B:2.25,TW:2.12,H:.98,IZ:19500,R:.52,IW:14,IE:2.4,
 ratios:[4.3,3.05,2.2,1.65,1.28,1.0],rev:4.6,rs:2.8,tq:14,fr:14,bg:.45,kb:.35,boostCap:3.4,boostMax:3.2,lag:1.5,idle:650,clutch:9500,
 limits:[2100,2900],launches:[900,1800],mu:1.14,fz0:13200,topt:75,brk:31000,cda:4.4,wd:.3,df:[0,0,.1,.25],steerMax:.62,rl:1.6,
 sus:{f:[2.0,2.2],z:.65,arb:1,hrc:.35,hpc:.3},pOpt:115,pRange:[95,135],finals:[2.9,4.2],vlim:160/3.6,
 curve:[120,168,188,196,192,180,160,135,105,70],
 ecu:ecu([1.4,1.9,2.2,2.4,2.4,2.2,1.9],[16,15,15,16,17,18,19],2600,1400),set:{bias:62,wing:5,diff:60,final:3.3,arb:55,paint:'#e9e7e0'},
 len:[3.05,3.25],wid:1.26,sound:['diesel',1.5],ai:[.93,.9,44],
 cam:{d:11.2,h:4.3,eye:[2.05,2.55,-.55],hood:[3.2,2.4]},wheelW:[1.25,1.25],dual:true}];
/* aderência longitudinal em relação à lateral */
const MUX={onca:.9,tatu:.9,lobo:.9,jaguatirica:.93,carcara:.97,boi:.92};
for(const c of LIST){c.L=c.A+c.B;c.mux=MUX[c.id];Object.assign(c.set,{pf:c.pOpt,pr:c.pOpt,kf:100,kr:100,damp:100});if(c.drive!=='awd')c.set.split=c.drive==='fwd'?100:0}
const copy=o=>JSON.parse(JSON.stringify(o));
return{list:LIST,has:id=>LIST.some(c=>c.id===id),get:id=>LIST.find(c=>c.id===id)||LIST[0],ecu0:id=>copy((LIST.find(c=>c.id===id)||LIST[0]).ecu),set0:id=>copy((LIST.find(c=>c.id===id)||LIST[0]).set)}})();
