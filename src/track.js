/* ===== Pista: Autódromo Serra Verde (traçado original). Coordenadas 2D em metros, y para a "esquerda" da reta. ===== */
const Track=(()=>{
const CP=[[-200,0],[60,0],[300,0],[405,18],[455,80],[438,150],[375,172],[300,152],[232,160],[205,222],[243,282],[335,305],[405,355],[402,430],[330,470],[215,452],[100,415],[-20,408],[-105,362],[-112,285],[-70,225],[-95,170],[-175,150],[-262,190],[-352,215],[-428,165],[-440,80],[-385,18],[-300,0]];
const DS=2,HW=6.2,KW=1.35;
/* Catmull-Rom centrípeta, fechada */
function cr(p0,p1,p2,p3,t){const k=(a,b,tp)=>tp+Math.pow(Math.hypot(b[0]-a[0],b[1]-a[1]),.5);const t0=0,t1=k(p0,p1,t0),t2=k(p1,p2,t1),t3=k(p2,p3,t2),u=t1+(t2-t1)*t;
const L=(a,b,ta,tb)=>[(tb-u)/(tb-ta)*a[0]+(u-ta)/(tb-ta)*b[0],(tb-u)/(tb-ta)*a[1]+(u-ta)/(tb-ta)*b[1]];
const A1=L(p0,p1,t0,t1),A2=L(p1,p2,t1,t2),A3=L(p2,p3,t2,t3),B1=L(A1,A2,t0,t2),B2=L(A2,A3,t1,t3);return L(B1,B2,t1,t2)}
const dense=[],M=CP.length;
for(let i=0;i<M;i++)for(let j=0;j<60;j++)dense.push(cr(CP[(i+M-1)%M],CP[i],CP[(i+1)%M],CP[(i+2)%M],j/60));
const cum=[0];for(let i=1;i<=dense.length;i++){const a=dense[i-1],b=dense[i%dense.length];cum.push(cum[i-1]+Math.hypot(b[0]-a[0],b[1]-a[1]))}
const total=cum[dense.length],N=Math.round(total/DS),ds=total/N;
const px=new Float32Array(N),py=new Float32Array(N);
/* a linha de chegada fica em x = -40 na reta principal */
let s0=0;{let best=1e9;dense.forEach((p,i)=>{const d=Math.hypot(p[0]+40,p[1]);if(d<best){best=d;s0=cum[i]}})}
for(let i=0,j=0;i<N;i++){const s=(s0+i*ds)%total;if(i&&s<(s0+(i-1)*ds)%total)j=0;while(cum[j+1]<s)j++;const a=dense[j%dense.length],b=dense[(j+1)%dense.length],f=(s-cum[j])/Math.max(1e-6,cum[j+1]-cum[j]);px[i]=a[0]+(b[0]-a[0])*f;py[i]=a[1]+(b[1]-a[1])*f}
const wrap=i=>((i%N)+N)%N;
const tx=new Float32Array(N),ty=new Float32Array(N),nx=new Float32Array(N),ny=new Float32Array(N),curv=new Float32Array(N);
for(let i=0;i<N;i++){const a=wrap(i-1),b=wrap(i+1);let x=px[b]-px[a],y=py[b]-py[a];const l=Math.hypot(x,y);tx[i]=x/l;ty[i]=y/l;nx[i]=-ty[i];ny[i]=tx[i]}
const raw=new Float32Array(N);for(let i=0;i<N;i++){const a=wrap(i-2),b=wrap(i+2);let d=Math.atan2(ty[b],tx[b])-Math.atan2(ty[a],tx[a]);while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;raw[i]=d/(4*ds)}
for(let i=0;i<N;i++){let s=0;for(let k=-3;k<=3;k++)s+=raw[wrap(i+k)];curv[i]=s/7}
/* traçado ideal: relaxa o deslocamento lateral até a curvatura ficar mínima */
const line=new Float32Array(N),LM=HW-1.25;
for(const[K,it]of[[16,500],[9,350],[4,120]])for(let n=0;n<it;n++)for(let i=0;i<N;i++){const a=wrap(i-K),b=wrap(i+K);
const mx=(px[a]+nx[a]*line[a]+px[b]+nx[b]*line[b])/2,my=(py[a]+ny[a]*line[a]+py[b]+ny[b]*line[b])/2;
let o=(mx-px[i])*nx[i]+(my-py[i])*ny[i];o=Math.max(-LM,Math.min(LM,o));line[i]+=(o-line[i])*.6}
const lc=new Float32Array(N);
for(let i=0;i<N;i++){const P=k=>{const j=wrap(i+k);return[px[j]+nx[j]*line[j],py[j]+ny[j]*line[j]]};const a=P(-5),b=P(0),c=P(5);
const A=Math.hypot(b[0]-a[0],b[1]-a[1]),B=Math.hypot(c[0]-b[0],c[1]-b[1]),C=Math.hypot(c[0]-a[0],c[1]-a[1]),cr2=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);lc[i]=2*cr2/(A*B*C)}
function profile(aLat,aBrk,vMax){const v=new Float32Array(N);for(let i=0;i<N;i++)v[i]=Math.min(vMax,Math.sqrt(aLat/Math.max(1e-4,Math.abs(lc[i]))));
for(let r=0;r<2;r++)for(let i=N-1;i>=0;i--){const j=wrap(i+1);v[i]=Math.min(v[i],Math.sqrt(v[j]*v[j]+2*aBrk*ds))}return v}
/* zebras, caixas de brita e muros */
const dil=(f,r)=>{const o=f.slice();for(let i=0;i<N;i++)if(f[i])for(let k=-r;k<=r;k++)if(!o[wrap(i+k)])o[wrap(i+k)]=f[i];return o};
const kerb=dil(Uint8Array.from(curv,k=>Math.abs(k)>1/140?1:0),7);
const gravel=dil(Int8Array.from(curv,k=>Math.abs(k)>1/62?(k>0?-1:1):0),9);
const wl=new Float32Array(N),wr=new Float32Array(N);
for(let i=0;i<N;i++){wl[i]=gravel[i]>0?19:13.5;wr[i]=gravel[i]<0?19:13.5}
/* o muro nunca invade outro trecho da pista nem dobra por dentro das curvas */
for(let i=0;i<N;i++)for(const side of[1,-1]){const W=side>0?wl:wr;if(curv[i]*side>0)W[i]=Math.min(W[i],Math.max(HW+3,.8/Math.abs(curv[i])));
while(W[i]>HW+2.5){const x=px[i]+nx[i]*side*W[i],y=py[i]+ny[i]*side*W[i];let bad=false;for(let j=0;j<N;j+=2){let d=Math.abs(j-i);d=Math.min(d,N-d);if(d<40)continue;if((px[j]-x)**2+(py[j]-y)**2<(HW+3.5)**2){bad=true;break}}if(!bad)break;W[i]-=.5}}
for(const W of[wl,wr])for(let r=0;r<2;r++){const c=W.slice();for(let i=0;i<N;i++){let s=0,m=1e9;for(let k=-4;k<=4;k++){s+=c[wrap(i+k)];m=Math.min(m,c[wrap(i+k)])}W[i]=Math.min(c[i],(s/9+m)/2)}}
function nearest(x,y,hint){let bi=-1,bd=1e18;
if(hint>=0)for(let k=-14;k<=14;k++){const j=wrap(hint+k),d=(px[j]-x)**2+(py[j]-y)**2;if(d<bd){bd=d;bi=j}}
if(bi<0||bd>900){for(let j=0;j<N;j++){const d=(px[j]-x)**2+(py[j]-y)**2;if(d<bd){bd=d;bi=j}}}
const dx=x-px[bi],dy=y-py[bi];return{i:bi,d:dx*nx[bi]+dy*ny[bi],along:dx*tx[bi]+dy*ty[bi]}}
/* 0 asfalto, 1 zebra, 2 grama, 3 brita */
function surface(i,d){const a=Math.abs(d);if(a<=HW)return 0;if(kerb[i]&&a<=HW+KW)return 1;if(gravel[i]&&Math.sign(d)===gravel[i]&&a>HW+2.4)return 3;return 2}
return{N,ds,length:total,HW,KW,px,py,tx,ty,nx,ny,curv,line,lineCurv:lc,kerb,gravel,wl,wr,wrap,nearest,surface,profile}})();
