/* ===== Pistas: fábrica de circuitos. Metros; x e y no plano (y para a "esquerda" de quem anda em +x), z para cima. ===== */
const Tracks=(()=>{
const DS=2,KW=1.35;
/* Autódromo Serra Verde: traçado original do jogo (pontos de controle) */
const SERRA=[-200,0,60,0,300,0,405,18,455,80,438,150,375,172,300,152,232,160,205,222,243,282,335,305,405,355,402,430,330,470,215,452,100,415,-20,408,-105,362,-112,285,-70,225,-95,170,-175,150,-262,190,-352,215,-428,165,-440,80,-385,18,-300,0];
/* Rali misto: traçados originais do jogo, estradas de serra com trechos de terra e de asfalto */
const CANASTRA=[0,-314,119,-307,166,-300,201,-295,235,-296,273,-303,313,-313,350,-318,378,-313,387,-294,375,-261,349,-222,324,-187,314,-163,327,-150,362,-142,411,-131,462,-104,501,0,518,116,507,162,474,187,428,196,379,197,338,195,310,197,295,205,289,219,285,236,279,253,268,268,252,281,233,294,210,309,181,327,135,347,0,364,-146,374,-205,371,-241,353,-257,324,-259,288,-255,255,-255,231,-268,223,-300,228,-346,241,-398,253,-444,256,-471,245,-473,217,-449,177,-407,130,-361,81,-324,0,-306,-69,-311,-99,-336,-132,-372,-170,-406,-211,-429,-248,-436,-277,-422,-294,-396,-301,-365,-303,-335,-304,-305,-305,-276,-307,-244,-308,-210,-308,-170,-308,-121,-310];
const ESTRADA=[0,-357,179,-360,261,-368,328,-375,379,-371,407,-351,412,-317,404,-281,402,-253,416,-237,447,-230,484,-223,517,-210,549,-191,586,-164,624,-123,652,0,655,129,626,176,576,200,526,213,495,228,487,251,491,280,486,306,456,317,405,312,348,300,300,294,267,305,235,332,182,366,0,393,-202,405,-286,404,-346,395,-391,382,-423,364,-438,338,-432,300,-410,258,-391,223,-397,205,-440,203,-512,208,-589,204,-642,180,-655,129,-635,0,-603,-119,-577,-162,-566,-196,-561,-227,-548,-252,-520,-268,-482,-275,-449,-283,-424,-295,-404,-311,-379,-326,-344,-337,-300,-343,-247,-348,-176,-354];
/* Arrancada: reta de 3,4 km (área de largada, até 2.000 m de prova e frenagem) com estrada de retorno */
const RETA=[-400,0,-200,0,0,0,200,0,400,0,600,0,800,0,1000,0,1200,0,1400,0,1600,0,1800,0,2000,0,2200,0,2400,0,2600,0,2800,0,3000,0,3034,4,3065,17,3092,38,3113,65,3126,96,3130,130,3126,164,3113,195,3092,222,3065,243,3034,256,3000,260,2800,260,2600,260,2400,260,2200,260,2000,260,1800,260,1600,260,1400,260,1200,260,1000,260,800,260,600,260,400,260,200,260,0,260,-200,260,-400,260,-434,256,-465,243,-492,222,-513,195,-526,164,-530,130,-526,96,-513,65,-492,38,-465,17,-434,4];
/* elev: [fração da volta, altura em metros]. O relevo é aproximado, feito à mão.
   terra: trechos de estrada de terra, em [início, fim] como fração da volta (o resto é asfalto). */
const DEFS=[
{id:'interlagos',name:'Interlagos',local:'São Paulo',HW:6.4,data:'interlagos',theme:{trees:.75,pine:.15,palm:.1,city:1,hills:.45},
 elev:[[0,0],[.05,1],[.087,0],[.108,-4],[.147,-9],[.22,-13],[.3,-17],[.345,-27],[.4,-33],[.47,-23],[.54,-17],[.575,-22],[.635,-20],[.7,-29],[.76,-37],[.8,-31],[.86,-18],[.93,-6]]},
{id:'jacarepagua',name:'Jacarepaguá',local:'Rio de Janeiro, traçado antigo',HW:7,data:'jacarepagua',theme:{trees:.3,pine:0,palm:.75,city:.35,hills:2.1},elev:null},
{id:'serra',name:'Serra Verde',local:'Traçado original',HW:6.2,ctrl:SERRA,startX:-40,theme:{trees:1,pine:.5,palm:0,city:0,hills:1},
 elev:[[0,0],[.08,0],[.2,6],[.32,12],[.45,7],[.57,2],[.7,-6],[.82,-3],[.92,0]]},
{id:'spielberg',name:'Spielberg',local:'Áustria',HW:6,data:'spielberg',theme:{trees:1,pine:.92,palm:0,city:0,hills:2.3},
 elev:[[0,0],[.104,12],[.2,37],[.323,60],[.42,44],[.512,34],[.62,26],[.72,16],[.877,6],[.95,1]]},
{id:'norisring',name:'Norisring',local:'Nuremberg',HW:7,data:'norisring',theme:{trees:.5,pine:.2,palm:0,city:1.5,hills:.1},elev:null},
{id:'monza',name:'Monza',local:'Itália',HW:6.2,data:'monza',theme:{trees:1.3,pine:.15,palm:0,city:.1,hills:.5},
 elev:[[0,0],[.2,2],[.42,6],[.6,8],[.75,2],[.9,-2]]},
{id:'spa',name:'Spa-Francorchamps',local:'Bélgica',HW:6.2,data:'spa',theme:{trees:1.25,pine:.9,palm:0,city:0,hills:2.4},
 elev:[[0,0],[.06,-6],[.125,-24],[.17,4],[.23,24],[.3,46],[.37,26],[.47,-4],[.56,-28],[.66,-48],[.76,-30],[.85,-13],[.94,-1]]},
{id:'silverstone',name:'Silverstone',local:'Inglaterra',HW:6.8,data:'silverstone',theme:{trees:.35,pine:.2,palm:0,city:.15,hills:.35},
 elev:[[0,0],[.25,-4],[.5,4],[.75,-2]]},
{id:'nurburgring',name:'Nürburgring GP',local:'Alemanha',HW:6.3,data:'nurburgring',theme:{trees:.9,pine:.8,palm:0,city:0,hills:1.8},
 elev:[[0,0],[.1,-11],[.24,-27],[.4,-40],[.5,-47],[.62,-36],[.76,-22],[.9,-7]]},
{id:'brands',name:'Brands Hatch',local:'Inglaterra',HW:5.8,data:'brands',theme:{trees:1.2,pine:.35,palm:0,city:0,hills:1.4},
 elev:[[0,0],[.09,-20],[.17,-8],[.27,-22],[.36,-9],[.47,-3],[.58,-17],[.7,-6],[.82,-12],[.92,-2]]},
{id:'montreal',name:'Montreal',local:'Canadá',HW:6.2,data:'montreal',theme:{trees:.95,pine:.2,palm:0,city:1.1,hills:.15},elev:null},
{id:'canastra',name:'Rali Serra da Canastra',local:'Rali misto, traçado original',HW:4.6,ctrl:CANASTRA,theme:{trees:.7,pine:.1,palm:0,city:0,hills:2.2},rali:true,
 terra:[[.13,.47],[.58,.9]],elev:[[0,0],[.1,4],[.2,16],[.3,28],[.4,22],[.5,9],[.6,14],[.7,26],[.8,15],[.9,4]]},
{id:'estradareal',name:'Rali Estrada Real',local:'Rali misto, traçado original',HW:4.8,ctrl:ESTRADA,theme:{trees:.9,pine:0,palm:.2,city:0,hills:1.6},rali:true,
 terra:[[.2,.42],[.55,.68],[.78,.93]],elev:[[0,0],[.12,-6],[.25,-15],[.37,-8],[.5,6],[.62,13],[.75,5],[.88,-3]]},
{id:'arrancada',name:'Reta Grande (arrancada)',local:'Pista de arrancada, até 2.000 m',HW:6,ctrl:RETA,startX:0,arrancada:true,theme:{trees:.5,pine:0,palm:.3,city:.4,hills:.6},elev:null},
{id:'zandvoort',name:'Zandvoort',local:'Países Baixos',HW:5.9,data:'zandvoort',theme:{trees:.35,pine:.6,palm:0,city:.15,hills:1.1},
 elev:[[0,0],[.12,1],[.21,9],[.33,3],[.45,10],[.58,1],[.73,7],[.88,0]]}];

/* curva periódica suave para o relevo */
function periodic(P,f){const n=P.length;let i=n-1;for(let k=0;k<n;k++)if(P[k][0]<=f)i=k;
 const at=k=>{const m=((k%n)+n)%n,w=Math.floor(k/n);return[P[m][0]+w,P[m][1]]},a=at(i-1),b=at(i),c=at(i+1),d=at(i+2);if(f<b[0])f+=1;const h=c[0]-b[0],t=(f-b[0])/h,t2=t*t,t3=t2*t,m1=(c[1]-a[1])/(c[0]-a[0]),m2=(d[1]-b[1])/(d[0]-b[0]);
 return(2*t3-3*t2+1)*b[1]+(t3-2*t2+t)*h*m1+(-2*t3+3*t2)*c[1]+(t3-t2)*h*m2}

function build(D){
const HW=D.HW,flat=D.ctrl||DADOS[D.data],k=D.ctrl?1:.1,CP=[];for(let i=0;i<flat.length;i+=2)CP.push([flat[i]*k,flat[i+1]*k]);
/* Catmull-Rom centrípeta, fechada */
function cr(p0,p1,p2,p3,t){const q=(a,b,tp)=>tp+Math.max(1e-3,Math.sqrt(Math.hypot(b[0]-a[0],b[1]-a[1])));const t0=0,t1=q(p0,p1,t0),t2=q(p1,p2,t1),t3=q(p2,p3,t2),u=t1+(t2-t1)*t;
const L=(a,b,ta,tb)=>[(tb-u)/(tb-ta)*a[0]+(u-ta)/(tb-ta)*b[0],(tb-u)/(tb-ta)*a[1]+(u-ta)/(tb-ta)*b[1]];
const A1=L(p0,p1,t0,t1),A2=L(p1,p2,t1,t2),A3=L(p2,p3,t2,t3),B1=L(A1,A2,t0,t2),B2=L(A2,A3,t1,t3);return L(B1,B2,t1,t2)}
const dense=[],M=CP.length;
for(let i=0;i<M;i++){const a=CP[i],b=CP[(i+1)%M],sub=Math.max(8,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])));for(let j=0;j<sub;j++)dense.push(cr(CP[(i+M-1)%M],a,b,CP[(i+2)%M],j/sub))}
const cum=[0];for(let i=1;i<=dense.length;i++){const a=dense[i-1],b=dense[i%dense.length];cum.push(cum[i-1]+Math.hypot(b[0]-a[0],b[1]-a[1]))}
const total=cum[dense.length],N=Math.round(total/DS),ds=total/N;
let s0=0;if(D.startX!==undefined){let best=1e9;dense.forEach((p,i)=>{const d=Math.hypot(p[0]-D.startX,p[1]);if(d<best){best=d;s0=cum[i]}})}
const px=new Float32Array(N),py=new Float32Array(N);
for(let i=0,j=0,prev=-1;i<N;i++){const s=(s0+i*ds)%total;if(s<prev)j=0;prev=s;while(cum[j+1]<s)j++;const a=dense[j%dense.length],b=dense[(j+1)%dense.length],f=(s-cum[j])/Math.max(1e-6,cum[j+1]-cum[j]);px[i]=a[0]+(b[0]-a[0])*f;py[i]=a[1]+(b[1]-a[1])*f}
const wrap=i=>((i%N)+N)%N;
/* suaviza o ruído dos dados de GPS */
if(D.data)for(let r=0;r<3;r++){const X=px.slice(),Y=py.slice();for(let i=0;i<N;i++){const a=wrap(i-1),b=wrap(i+1);px[i]=(X[a]+2*X[i]+X[b])/4;py[i]=(Y[a]+2*Y[i]+Y[b])/4}}
const tx=new Float32Array(N),ty=new Float32Array(N),nx=new Float32Array(N),ny=new Float32Array(N),curv=new Float32Array(N);
for(let i=0;i<N;i++){const a=wrap(i-1),b=wrap(i+1);let x=px[b]-px[a],y=py[b]-py[a];const l=Math.hypot(x,y);tx[i]=x/l;ty[i]=y/l;nx[i]=-ty[i];ny[i]=tx[i]}
const raw=new Float32Array(N);for(let i=0;i<N;i++){const a=wrap(i-2),b=wrap(i+2);let d=Math.atan2(ty[b],tx[b])-Math.atan2(ty[a],tx[a]);while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;raw[i]=d/(4*ds)}
for(let i=0;i<N;i++){let s=0;for(let q=-3;q<=3;q++)s+=raw[wrap(i+q)];curv[i]=s/7}
/* relevo */
const z=new Float32Array(N),slope=new Float32Array(N),vc=new Float32Array(N);
if(D.elev){for(let i=0;i<N;i++)z[i]=periodic(D.elev,i/N);for(let r=0;r<40;r++){const c=z.slice();for(let i=0;i<N;i++)z[i]=(c[wrap(i-2)]+c[i]+c[wrap(i+2)])/3}}
for(let i=0;i<N;i++)slope[i]=(z[wrap(i+2)]-z[wrap(i-2)])/(4*ds);
for(let i=0;i<N;i++)vc[i]=(slope[wrap(i+3)]-slope[wrap(i-3)])/(6*ds);
/* piso: 1 = estrada de terra */
const dirt=new Uint8Array(N);if(D.terra)for(const[a,b]of D.terra)for(let i=Math.floor(a*N);i<Math.ceil(b*N);i++)dirt[wrap(i)]=1;
/* índice espacial */
const CELL=32,hash=new Map(),key=(a,b)=>(a+4096)*8192+b+4096;
for(let i=0;i<N;i++){const h=key(Math.floor(px[i]/CELL),Math.floor(py[i]/CELL));let l=hash.get(h);if(!l)hash.set(h,l=[]);l.push(i)}
/* amostra mais próxima num raio r (<= múltiplo de CELL); -1 se não houver */
function find(x,y,r,skip,from){const a=Math.floor((x-r)/CELL),b=Math.floor((x+r)/CELL),c=Math.floor((y-r)/CELL),d=Math.floor((y+r)/CELL);let bi=-1,bd=r*r;
 for(let i=a;i<=b;i++)for(let j=c;j<=d;j++){const l=hash.get(key(i,j));if(!l)continue;for(const q of l){if(skip){let g=Math.abs(q-from);g=Math.min(g,N-g);if(g<skip)continue}const e=(px[q]-x)**2+(py[q]-y)**2;if(e<bd){bd=e;bi=q}}}return bi}
/* traçado ideal: relaxa o deslocamento lateral até a curvatura ficar mínima */
const line=new Float32Array(N),LM=HW-1.25;
for(const[K,it]of[[16,500],[9,350],[4,120]])for(let n=0;n<it;n++)for(let i=0;i<N;i++){const a=wrap(i-K),b=wrap(i+K);
const mx=(px[a]+nx[a]*line[a]+px[b]+nx[b]*line[b])/2,my=(py[a]+ny[a]*line[a]+py[b]+ny[b]*line[b])/2;
let o=(mx-px[i])*nx[i]+(my-py[i])*ny[i];o=o<-LM?-LM:o>LM?LM:o;line[i]+=(o-line[i])*.6}
const lc=new Float32Array(N);
for(let i=0;i<N;i++){const P=q=>{const j=wrap(i+q);return[px[j]+nx[j]*line[j],py[j]+ny[j]*line[j]]};const a=P(-5),b=P(0),c=P(5);
const A=Math.hypot(b[0]-a[0],b[1]-a[1]),B=Math.hypot(c[0]-b[0],c[1]-b[1]),C=Math.hypot(c[0]-a[0],c[1]-a[1]),cr2=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);lc[i]=2*cr2/(A*B*C)}
/* velocidade possível em cada ponto. aero: ganho de aderência lateral por v² */
function profile(aLat,aBrk,vMax,aero=0,grip=1,dk=.66){const v=new Float32Array(N),ab0=aBrk*grip,ae=aero*grip;
 const gk=i=>dirt[i]?dk:1;
 for(let i=0;i<N;i++){const al=aLat*grip*gk(i),c=Math.abs(lc[i]);let q=c>ae+1e-5?Math.sqrt(al/(c-ae)):vMax;q=Math.min(q,vMax);const g=1+Math.max(-.3,Math.min(.15,q*q*vc[i]/9.81));v[i]=Math.min(q,c>ae+1e-5?Math.sqrt(al*g/(c-ae)):vMax)}
 for(let r=0;r<2;r++)for(let i=N-1;i>=0;i--){const j=wrap(i+1),ab=ab0*gk(i),dec=Math.max(2,ab+ae*.7*v[j]*v[j]+9.81*slope[i]+Math.min(0,v[j]*v[j]*vc[i])*.8);v[i]=Math.min(v[i],Math.sqrt(v[j]*v[j]+2*dec*ds))}return v}
/* zebras, caixas de brita e muros */
const dil=(f,r)=>{const o=f.slice();for(let i=0;i<N;i++)if(f[i])for(let q=-r;q<=r;q++)if(!o[wrap(i+q)])o[wrap(i+q)]=f[i];return o};
const kerb=dil(Uint8Array.from(curv,q=>Math.abs(q)>1/140?1:0),7);
const gravel=dil(Int8Array.from(curv,q=>Math.abs(q)>1/62?(q>0?-1:1):0),9);
for(let i=0;i<N;i++)if(dirt[i]){kerb[i]=0;gravel[i]=0}
const wl=new Float32Array(N),wr=new Float32Array(N),base=HW+7.3;
for(let i=0;i<N;i++){wl[i]=gravel[i]>0?base+5.5:base;wr[i]=gravel[i]<0?base+5.5:base}
/* o muro nunca invade outro trecho da pista nem dobra por dentro das curvas */
for(let i=0;i<N;i++)for(const side of[1,-1]){const W=side>0?wl:wr;if(curv[i]*side>0)W[i]=Math.min(W[i],Math.max(HW+3,.8/Math.abs(curv[i])));
 while(W[i]>HW+2.2){const x=px[i]+nx[i]*side*W[i],y=py[i]+ny[i]*side*W[i];if(find(x,y,HW+3.2,40,i)<0)break;W[i]-=.5}}
for(const W of[wl,wr])for(let r=0;r<2;r++){const c=W.slice();for(let i=0;i<N;i++){let s=0,m=1e9;for(let q=-4;q<=4;q++){s+=c[wrap(i+q)];m=Math.min(m,c[wrap(i+q)])}W[i]=Math.min(c[i],(s/9+m)/2)}}
function nearest(x,y,hint){let bi=-1,bd=1e18;
 if(hint>=0)for(let q=-14;q<=14;q++){const j=wrap(hint+q),d=(px[j]-x)**2+(py[j]-y)**2;if(d<bd){bd=d;bi=j}}
 if(bi<0||bd>900){const f=find(x,y,64);if(f>=0){if((px[f]-x)**2+(py[f]-y)**2<bd)bi=f}else for(let j=0;j<N;j++){const d=(px[j]-x)**2+(py[j]-y)**2;if(d<bd){bd=d;bi=j}}}
 const dx=x-px[bi],dy=y-py[bi];return{i:bi,d:dx*nx[bi]+dy*ny[bi],along:dx*tx[bi]+dy*ty[bi]}}
/* 0 asfalto, 1 zebra, 2 grama, 3 brita, 4 terra */
function surface(i,d){const a=Math.abs(d);if(a<=HW)return dirt[i]?4:0;if(dirt[i]&&a<=HW+.6)return 4;if(kerb[i]&&a<=HW+KW)return 1;if(gravel[i]&&Math.sign(d)===gravel[i]&&a>HW+2.4)return 3;return 2}
const zAt=(i,along)=>z[i]+slope[i]*Math.max(-3,Math.min(3,along||0));
let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(let i=0;i<N;i++){x0=Math.min(x0,px[i]);x1=Math.max(x1,px[i]);y0=Math.min(y0,py[i]);y1=Math.max(y1,py[i])}
return{id:D.id,name:D.name,local:D.local,theme:D.theme,N,ds,length:total,HW,KW,px,py,tx,ty,nx,ny,curv,line,lineCurv:lc,kerb,gravel,dirt,rali:!!D.rali,arrancada:!!D.arrancada,wl,wr,z,slope,vc,box:[x0,x1,y0,y1],wrap,nearest,find,surface,zAt,profile,grip:1}}

const cache={};
return{list:DEFS.map(d=>({id:d.id,name:d.name,local:d.local,rali:!!d.rali,arrancada:!!d.arrancada})),
 has:id=>DEFS.some(d=>d.id===id),
 get(id){const D=DEFS.find(d=>d.id===id)||DEFS[0];return cache[D.id]||(cache[D.id]=build(D))}}})();
