/* ===== Modelos 3D: carro original (cupê "Onça RS") e cenário do autódromo ===== */
const CarModel=(()=>{
const K=[0,0,0];
const keyed=(T,x)=>{ /* spline monotônica simples entre estações */
 if(x>=T[0][0])return T[0].slice(1);for(let i=1;i<T.length;i++)if(x>=T[i][0]){const a=T[i-1],b=T[i],t=(x-a[0])/(b[0]-a[0]),p=T[Math.max(0,i-2)],n=T[Math.min(T.length-1,i+1)];
 return a.slice(1).map((v,k)=>{const q=k+1,m0=(b[q]-p[q])/(b[0]-p[0]||1),m1=(n[q]-a[q])/(n[0]-a[0]||1),h=b[0]-a[0],t2=t*t,t3=t2*t;return(2*t3-3*t2+1)*v+(t3-2*t2+t)*h*m0+(-2*t3+3*t2)*b[q]+(t3-t2)*h*m1})}return T[T.length-1].slice(1)};
/* x, meia largura, assoalho, ombro, topo central */
const BODY=[[2.2,.6,.23,.40,.43],[2.08,.8,.16,.50,.52],[1.75,.915,.15,.66,.62],[1.25,.955,.16,.755,.675],[.82,.9,.17,.735,.755],[.3,.865,.17,.745,.8],[-.4,.885,.17,.785,.83],[-.95,.945,.17,.85,.855],[-1.35,.975,.18,.885,.875],[-1.8,.935,.2,.85,.9],[-2.08,.86,.27,.77,.875],[-2.18,.79,.34,.66,.82]];
/* x, meia largura na base, no teto, altura do teto */
const CAB=[[.98,.70,.68,.775],[.6,.745,.64,.99],[.18,.755,.60,1.175],[-.28,.76,.595,1.225],[-.7,.745,.56,1.175],[-1.1,.72,.54,1.04],[-1.55,.65,.52,.89]];
const AX=[1.22,-1.33],ARCH=.415;
function loft(B,xs,sec,matOf,crease){ /* sec(x) devolve pontos [z,y] do centro de baixo ao centro de cima */
 const S=xs.map(x=>({x,p:sec(x)})),J=S[0].p.length;
 for(const side of[1,-1]){const P=(i,j)=>[S[i].x,S[i].p[j][1],S[i].p[j][0]*side];
 const FN=[];for(let i=0;i<S.length-1;i++){FN.push([]);for(let j=0;j<J-1;j++){let n=V3.cross(V3.sub(P(i+1,j+1),P(i,j)),V3.sub(P(i,j+1),P(i+1,j)));n=V3.mul(n,side);FN[i].push(V3.norm(n))}}
 /* garante normais apontando para fora */
 let vote=0;for(let i=0;i<S.length-1;i++)for(let j=0;j<J-1;j++){const c=P(i,j);vote+=V3.dot(FN[i][j],[0,c[1]-.55,c[2]])}const sg=vote<0?-1:1;
 for(let j=0;j<J-1;j++){const ids=[];for(let i=0;i<S.length;i++){const col=[];for(const q of[j,j+1]){let n=[0,0,0];const segs=[j];if(q===j&&j>0&&!crease.includes(q))segs.push(j-1);if(q===j+1&&j+1<J-1&&!crease.includes(q))segs.push(j+1);
 for(const s of segs)for(const a of[i-1,i])if(a>=0&&a<S.length-1)n=V3.add(n,FN[a][s]);col.push([P(i,q),V3.mul(V3.norm(n),sg)])}ids.push(col)}
 for(let i=0;i<S.length-1;i++){const m=matOf((S[i].x+S[i+1].x)/2,j);const a=ids[i].map(([p,n])=>B.v(p,n,[0,0],K,m)),b=ids[i+1].map(([p,n])=>B.v(p,n,[0,0],K,m));B.quad(a[0],a[1],b[1],b[0])}}}
 return S}
const bodySec=x=>{const[w,zb,zs,zt]=keyed(BODY,x);let a1=zb,a2=zb+.075,mid=(zb+zs)/2;
 for(const xa of AX){const d=Math.abs(x-xa);if(d<ARCH){const h=.30+Math.sqrt(ARCH*ARCH-d*d);a1=Math.max(a1,h);a2=Math.max(a2,h+.018);mid=Math.max(mid,h+.045)}}
 return[[0,zb],[w*.55,zb],[w*.62,a1],[w*.985,a2],[w,mid],[w*.978,Math.max(mid+.015,zs-.055)],[w*.885,zs+.012],[w*.55,zt+(zs-zt)*.12-.004],[0,zt]]};
const xsBody=(()=>{const s=new Set();for(let x=2.2;x>-2.18;x-=.085)s.add(+x.toFixed(3));s.add(-2.18);for(const xa of AX)for(let k=-1;k<=1.001;k+=.125)s.add(+(xa+k*ARCH*.999).toFixed(3)),s.add(+(xa+Math.sin(k*1.5708)*ARCH*1.002).toFixed(3));return[...s].sort((a,b)=>b-a)})();
function endCap(B,x,m,nx){const p=bodySec(x),pts=[...p.map(([z,y])=>[x,y,z]),...p.slice(1,-1).reverse().map(([z,y])=>[x,y,-z])];const c=B.v([x,(p[0][1]+p[8][1])/2,0],[nx,0,0],[0,0],K,m),id=pts.map(q=>B.v(q,[nx,0,0],[0,0],K,m));for(let i=0;i<id.length;i++)B.tri(c,id[i],id[(i+1)%id.length])}
function body(){const B=MB(),BK=[.02,.02,.022];
 loft(B,xsBody,bodySec,(x,j)=>j<3?2:0,[1,2,3]);endCap(B,2.2,2,1);endCap(B,-2.18,0,-1);
 /* divisor dianteiro, saias e difusor */
 B.box(2.12,.135,0,.34,.035,1.66,BK,2);B.box(-.06,.185,.9,1.75,.07,.1,BK,2);B.box(-.06,.185,-.9,1.75,.07,.1,BK,2);
 B.box(-2.07,.285,0,.3,.12,1.5,BK,2);for(const z of[-.52,-.18,.18,.52])B.box(-2.16,.22,z,.24,.16,.025,BK,2);
 /* grade, faróis, lanternas e escapamentos */
 B.face([[2.212,.19,.44],[2.212,.19,-.44],[2.212,.33,-.5],[2.212,.33,.5]],[.004,.004,.004],2,null,[1,0,0]);
 for(const s of[1,-1]){
  B.face([[2.17,.455,.40*s],[2.095,.512,.74*s],[2.01,.575,.745*s],[2.10,.535,.37*s]],[1,1,1],5,null,V3.norm([.55,.83,0]));
  B.face([[2.214,.40,.30*s],[2.14,.45,.68*s],[2.14,.485,.68*s],[2.214,.44,.30*s]],[0,0,0],2,null,[1,0,0]);
  B.box(-2.192,.70,.50*s,.025,.07,.46,[0,0,0],6);
  B.bar([-2.1,.30,.30*s],[-2.25,.30,.30*s],.055,[.3,.3,.32],4);B.bar([-2.22,.30,.30*s],[-2.256,.30,.30*s],.035,[0,0,0],2);
  /* retrovisores */
  B.bar([.68,.78,.84*s],[.62,.87,1.0*s],.018,BK,2);B.obox([.6,.9,1.04*s],[.07,0,0],[0,.055,0],[0,0,.095],[0,0,0],0);B.face([[.527,.855,(1.04-.08)*s],[.527,.855,(1.04+.08)*s],[.527,.945,(1.04+.08)*s],[.527,.945,(1.04-.08)*s]],[0,0,0],1,null,[-1,0,0]);
  /* tomada de ar lateral */
  B.face([[-.55,.40,.893*s],[-.98,.44,.949*s],[-.98,.68,.945*s],[-.72,.62,.915*s]],[.003,.003,.003],2,null,[0,0,s]);
 }
 B.box(-2.19,.70,0,.02,.025,.55,[0,0,0],6);B.box(-2.19,.52,0,.018,.13,.42,[.5,.5,.5],10);
 for(let i=0;i<4;i++)B.box(-1.55-i*.1,.9+i*.0,0,.045,.012,.7,BK,2);
 return B}
function cabin(){const B=MB();const xs=[];for(let x=.98;x>-1.55;x-=.0843)xs.push(x);xs.push(-1.55);
 loft(B,xs,x=>{const[wb,wr,h]=keyed(CAB,x),zs=keyed(BODY,x)[2]-.03,hh=Math.max(h,zs+.012);
 return[[wb,zs],[wr+(wb-wr)*.2+.012,Math.max(zs+.004,hh-.09)],[wr*.9,Math.max(zs+.007,hh-.028)],[wr*.52,Math.max(zs+.01,hh-.006)],[0,Math.max(zs+.012,hh)]]},
 (x,j)=>j===0?(x<.74&&x>-1.0&&!(x<-.3&&x>-.42)?1:(x<-.3&&x>-.42?2:0)):j===1?0:(x>.14||x<-.74?1:0),[1,2]);return B}
function wing(){const B=MB(),C=[.015,.015,.017];
 B.obox([-2.04,1.14,0],[.17,.025,0],[-.002,.016,0],[0,0,.83],C,2);for(const s of[1,-1]){B.obox([-2.05,1.14,.84*s],[.2,0,0],[0,.095,0],[0,0,.012],[0,0,0],0);B.bar([-1.9,.86,.48*s],[-2.06,1.13,.48*s],.018,C,2)}return B}
function revolve(B,prof,seg,m,col,uvx){for(let i=0;i<prof.length-1;i++){const[r0,t0]=prof[i],[r1,t1]=prof[i+1];let nr=t1-t0,nt=-(r1-r0);const l=Math.hypot(nr,nt)||1;nr/=l;nt/=l;
 for(let k=0;k<seg;k++){const a=k/seg*6.28318,b=(k+1)/seg*6.28318,V=(r,t,an)=>B.v([Math.cos(an)*r,Math.sin(an)*r,t],[Math.cos(an)*nr,Math.sin(an)*nr,nt],[uvx?uvx(i):0,0],col,m);B.quad(V(r0,t0,a),V(r0,t0,b),V(r1,t1,b),V(r1,t1,a))}}}
/* roda direita (face externa em +Z) */
function wheel(){const B=MB(),RM=[.42,.43,.46],DK=[.05,.05,.055];
 revolve(B,[[.222,-.128],[.262,-.14],[.3,-.134],[.317,-.112],[.32,-.06],[.32,.06],[.317,.112],[.3,.134]],30,3,K);
 revolve(B,[[.3,.134],[.288,.1395]],30,3,K);revolve(B,[[.288,.1395],[.268,.1412]],30,3,K,()=>1);revolve(B,[[.268,.1412],[.222,.128]],30,3,K);
 revolve(B,[[.222,.128],[.214,.134],[.2,.122],[.19,.05],[.19,-.1]],30,4,RM);
 revolve(B,[[.19,-.06],[.001,-.06]],30,2,DK);revolve(B,[[.158,.012],[.07,.012],[.06,.03]],30,7,DK);
 for(let k=0;k<10;k++){const a=(Math.floor(k/2)*72+(k%2?9:-9))/57.2958,a2=(Math.floor(k/2)*72+(k%2?17:-17))/57.2958,p=[Math.cos(a)*.05,Math.sin(a)*.05,.112],q=[Math.cos(a2)*.197,Math.sin(a2)*.197,.118];B.bar(p,q,.0135,RM,4)}
 revolve(B,[[.07,.095],[.062,.128],[.03,.134]],20,4,RM);revolve(B,[[.03,.134],[.001,.137]],20,4,[.55,.05,.03]);return B}
function caliper(){const B=MB();for(let k=0;k<5;k++){const a=(150-k*15)/57.2958,b=(150-(k+1)*15)/57.2958,r0=.105,r1=.178;B.face([[Math.cos(a)*r0,Math.sin(a)*r0,.062],[Math.cos(b)*r0,Math.sin(b)*r0,.062],[Math.cos(b)*r1,Math.sin(b)*r1,.062],[Math.cos(a)*r1,Math.sin(a)*r1,.062]],[0,0,0],8,null,[0,0,1])}return B}
/* interior visto na câmera do piloto (motorista à esquerda, z negativo) */
function interior(){const B=MB(),D=[.012,.012,.013],D2=[.03,.03,.033],C=[.02,.02,.022];
 const prof=[[.82,.79],[.62,.845],[.46,.83],[.43,.76],[.45,.6]],W=[.79,.8,.8,.8,.8];
 const NR=[[.26,1,0],[-.1,1,0],[-1,.4,0],[-1,-.1,0]];
 for(let i=0;i<prof.length-1;i++){const[a,ya]=prof[i],[b,yb]=prof[i+1];B.face([[a,ya,-W[i]],[a,ya,W[i]],[b,yb,W[i+1]],[b,yb,-W[i+1]]],i===1?D2:D,9,null,V3.norm(NR[i]))}
 /* painel de instrumentos e tela central */
 B.obox([.50,.862,-.36],[.07,0,0],[0,.032,0],[0,0,.16],D,9);B.face([[.428,.842,-.47],[.428,.842,-.25],[.428,.882,-.25],[.428,.882,-.47]],[.02,.3,.36],9,null,[-1,0,0]);
 B.obox([.46,.84,.02],[.02,0,0],[0,.045,0],[0,0,.1],D,9);B.face([[.438,.81,-.06],[.438,.81,.1],[.438,.87,.1],[.438,.87,-.06]],[.05,.1,.2],9,null,[-1,0,0]);
 for(const s of[1,-1]){B.bar([.9,.77,.76*s],[.12,1.228,.635*s],.027,C,9);B.bar([.12,1.228,.635*s],[-.55,1.25,.64*s],.026,C,9);B.face([[.82,.79,.79*s],[-.9,.84,.82*s],[-.9,.5,.82*s],[.82,.5,.79*s]],D,9,null,[0,0,-s]);B.bar([.82,.805,.8*s],[-.9,.855,.82*s],.026,D2,9)}
 B.bar([.12,1.235,-.64],[.12,1.235,.64],.022,C,9);
 B.box(-.1,.45,0,1.4,.04,1.6,D,9);return B}
/* volante no plano YZ local, centrado na origem; gira em torno de X */
function steering(){const B=MB(),D=[.01,.01,.011],R=.158;
 for(let k=0;k<32;k++){const a=k/32*6.28318,b=(k+1)/32*6.28318,flat=y=>Math.max(y,-R*.78);const top=Math.abs(k+.5-8)<1.1;B.bar([0,flat(Math.sin(a)*R),Math.cos(a)*R],[0,flat(Math.sin(b)*R),Math.cos(b)*R],.0165,top?[.5,.3,.01]:D,9)}
 B.bar([0,0,-R],[0,-.012,-.04],.017,[.03,.03,.034],9);B.bar([0,0,R],[0,-.012,.04],.017,[.03,.03,.034],9);B.bar([0,-.03,0],[0,-R*.78,0],.02,[.03,.03,.034],9);
 B.box(0,-.012,0,.03,.075,.11,[.025,.025,.028],9);B.box(-.017,-.006,0,.008,.022,.022,[.5,.03,.02],9);
 for(const s of[1,-1]){B.obox([-.012,.012,R*s],[.028,0,0],[0,.047,0],[0,0,.028],[.09,.008,.006],9);B.bar([-.02,.045,R*s],[-.012,.015,(R-.05)*s],.012,[.09,.008,.006],9);B.bar([-.05,-.01,(R+.005)*s],[-.27,-.2,(R+.1)*s],.037,[.02,.021,.025],9)}
 return B}
return{body,cabin,wing,wheel,caliper,interior,steering}})();

const World=(()=>{
function hills(){const n=vnoise(77);return{height(x,z,d){const t=Math.max(0,Math.min(1,(d-85)/330));return t*t*(3-2*t)*(4+62*fbm(n,x/210+9,z/210+3,256,4)**1.7)}}}
function build(T,quality){
const H=hills(),P=(i,d,y)=>{i=T.wrap(i);return[T.px[i]+T.nx[i]*d,y,-(T.py[i]+T.ny[i]*d)]};
const inward=(i,s)=>{i=T.wrap(i);return[-T.nx[i]*s,0,T.ny[i]*s]};
const dist=(x,z,step=6)=>{let b=1e18;for(let i=0;i<T.N;i+=step){const d=(T.px[i]-x)**2+(T.py[i]+z)**2;if(d<b)b=d}return Math.sqrt(b)};
/* terreno */
const G=MB(),NX=150,NZ=130,x0=-1150,x1=1150,z0=-1230,z1=760,grid=[];
for(let j=0;j<=NZ;j++)for(let i=0;i<=NX;i++){const x=x0+(x1-x0)*i/NX,z=z0+(z1-z0)*j/NZ,d=dist(x,z,10),y=H.height(x,z,d)-.035;grid.push([x,y,z])}
const gv=(i,j)=>grid[Math.max(0,Math.min(NZ,j))*(NX+1)+Math.max(0,Math.min(NX,i))];
for(let j=0;j<=NZ;j++)for(let i=0;i<=NX;i++){const p=gv(i,j),a=gv(i+1,j),b=gv(i-1,j),c=gv(i,j+1),d=gv(i,j-1),n=V3.norm([-(a[1]-b[1])/(a[0]-b[0]),1,-(c[1]-d[1])/(c[2]-d[2])]);const f=Math.min(1,Math.max(0,p[1]/18));G.v(p,n,[0,0],[1-.55*f,1-.4*f,1-.35*f],2)}
for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const a=j*(NX+1)+i;G.quad(a,a+NX+1,a+NX+2,a+1)}
/* asfalto com marca de borracha no traçado */
const R=MB(),prof=T.profile(11,9,80),M=14;
for(let i=0;i<=T.N;i++){const k=T.wrap(i),braking=Math.min(1,Math.max(0,(prof[T.wrap(k-6)]-prof[T.wrap(k+6)])/5));
 for(let j=0;j<=M;j++){const d=-T.HW+2*T.HW*j/M,r=Math.exp(-(((d-T.line[k])/1.5)**2))*(.25+.28*braking),v=1.02-r;R.v(P(k,d,0),[0,1,0],[d,i*T.ds],[v,v,v],1)}}
for(let i=0;i<T.N;i++)for(let j=0;j<M;j++){const a=i*(M+1)+j;R.quad(a,a+1,a+M+2,a+M+1)}
/* zebras, brita, muros */
const K=MB(),S=MB(),W=[.7,.7,.7],GR=[.3,.32,.35];
for(let i=0;i<T.N;i++){const j=i+1,s0=i*T.ds,s1=j*T.ds;
 for(const side of[1,-1]){
  if(T.kerb[i]&&T.kerb[T.wrap(j)]){const a=T.HW*side,m=(T.HW+T.KW*.65)*side,b=(T.HW+T.KW)*side;
   K.face([P(i,a,.006),P(j,a,.006),P(j,m,.05),P(i,m,.05)],W,3,[[0,s0],[0,s1],[1,s1],[1,s0]],[0,1,0]);K.face([P(i,m,.05),P(j,m,.05),P(j,b,-.02),P(i,b,-.02)],W,3,[[0,s0],[0,s1],[1,s1],[1,s0]],[0,1,0])}
  if(T.gravel[i]===side&&T.gravel[T.wrap(j)]===side){const a=(T.HW+2.4)*side,b0=(T.wl&&side>0?T.wl[i]:T.wr[i])-.3,b1=(side>0?T.wl[T.wrap(j)]:T.wr[T.wrap(j)])-.3;if(b0>T.HW+3&&b1>T.HW+3)K.face([P(i,a,-.012),P(j,a,-.012),P(j,b1*side,-.012),P(i,b0*side,-.012)],[1,1,1],4,null,[0,1,0])}
  const Wd=side>0?T.wl:T.wr,w0=Wd[i]*side,w1=Wd[T.wrap(j)]*side,n=inward(i,side),tyre=T.gravel[i]===side,col=tyre?((i>>1)%2?[.55,.03,.02]:[.68,.68,.66]):GR;
  S.face([P(i,w0,-.05),P(j,w1,-.05),P(j,w1,.95),P(i,w0,.95)],col,5,[[0,0],[1,0],[1,.95],[0,.95]],n);
  S.face([P(i,w0,.95),P(j,w1,.95),P(j,w1+.3*side,.95),P(i,w0+.3*side,.95)],tyre?[.04,.04,.04]:[.2,.21,.23],0,null,[0,1,0]);
  if(i%4===0){const q=P(i,w0+.45*side,0);const tall=!tyre&&Math.abs(T.curv[i])<.003;S.box(q[0],tall?1.6:.55,q[2],.14,tall?3.2:1.1,.14,[.12,.13,.14],0);
   if(tall){const q2=P(i+4,Wd[T.wrap(i+4)]*side+.45*side,0);for(const y of[1.7,2.45,3.15])S.bar([q[0],y,q[2]],[q2[0],y,q2[2]],.018,[.14,.15,.17],0)}}
 }}
/* faixas publicitárias nos muros */
let ad=0;for(let i=10;i<T.N-14;i+=23){let straight=true;for(let k=0;k<7;k++)if(Math.abs(T.curv[T.wrap(i+k)])>.006)straight=false;if(!straight)continue;
 const side=ad%2?1:-1,Wd=side>0?T.wl:T.wr,[u0,v0,u1,v1]=Tex.cell(ad%10),a=side>0?i:i+5,b=side>0?i+5:i,da=(Wd[T.wrap(a)]-.09)*side,db=(Wd[T.wrap(b)]-.09)*side;
 S.face([P(a,da,.06),P(b,db,.06),P(b,db,1.22),P(a,da,1.22)],[1,1,1],6,[[u0,v1],[u1,v1],[u1,v0],[u0,v0]],inward(i,side));ad++}
/* placas de distância de frenagem */
for(let i=0;i<T.N;i++){if(!(prof[i]<42&&prof[i]<=prof[T.wrap(i-1)]&&prof[i]<prof[T.wrap(i+1)]))continue;let t=i,g=0;while(Math.abs(T.curv[T.wrap(t)])>.006&&g++<120)t--;
 [150,100,50].forEach((m,k)=>{const j=T.wrap(t-Math.round(m/T.ds));if(Math.abs(T.curv[j])>.008)return;const side=T.curv[T.wrap(i)]>0?-1:1,Wd=side>0?T.wl:T.wr,d=(Math.min(Wd[j]-1,T.HW+3.4))*side,[u0,v0,u1,v1]=Tex.board(k);
 S.face([P(j,d+.8,.45),P(j,d-.8,.45),P(j,d-.8,1.65),P(j,d+.8,1.65)],[1,1,1],6,[[u0,v1],[u1,v1],[u1,v0],[u0,v0]],[-T.tx[j],0,T.ty[j]]);const q=P(j,d,0);S.box(q[0]+T.tx[j]*.06,.25,q[2]-T.ty[j]*.06,.1,.5,.1,[.1,.1,.1],0)})}
/* boxes (lado interno da reta) — z = -y */
const box=(x,y,z,sx,sy,sz,c,m=0)=>S.box(x,y,z,sx,sy,sz,c,m);
for(let k=0;k<20;k++){const x=-170+k*13;box(x+6.5,3,-29,13,6,12,[.55,.56,.55]);box(x+6.5,1.7,-22.9,10.4,3.4,.2,k%5===2?[.5,.04,.02]:[.015,.016,.02]);box(x+.5,2,-22.8,1,4,.5,[.12,.35,.14]);
 box(x+6.5,4.9,-22.92,11.6,1.5,.12,[.03,.05,.07],9);box(x+6.5,6.2,-27.5,13.2,.35,17,[.1,.1,.11]);box(x+6.5,3.8,-21.6,13,.2,2.8,[.65,.66,.62])}
for(let k=0;k<5;k++){const[u0,v0,u1,v1]=Tex.cell([1,0,3,9,2][k]),x=-150+k*54;S.face([[x,6.4,-19],[x+30,6.4,-19],[x+30,10.1,-19],[x,10.1,-19]],[1,1,1],6,[[u0,v1],[u1,v1],[u1,v0],[u0,v0]],[0,0,1]);box(x+2,3.9,-19.2,.25,5,.25,[.1,.1,.1]);box(x+28,3.9,-19.2,.25,5,.25,[.1,.1,.1])}
/* torre de cronometragem */
box(100,9,-30,8,18,9,[.5,.52,.5]);box(100,19.5,-30,10,4,11,[.02,.05,.07],9);box(100,22,-30,11,.5,12,[.12,.35,.14]);
/* arquibancada (lado externo da reta) */
for(let s=0;s<4;s++){const xa=-175+s*68,xb=xa+60;
 S.face([[xa,1.5,17.5],[xb,1.5,17.5],[xb,8.2,30],[xa,8.2,30]],[1,1,1],7,[[0,1],[5,1],[5,0],[0,0]],V3.norm([0,12.5,-6.7]));
 box((xa+xb)/2,.7,17.4,60,1.5,.25,[.14,.38,.17]);box((xa+xb)/2,4.1,30.2,60,8.4,.3,[.35,.36,.37]);
 for(const x of[xa,xb])S.face([[x,0,17.5],[x,0,30],[x,8.2,30],[x,1.5,17.5]],[.28,.29,.3],0,null,[x===xa?-1:1,0,0]);
 box((xa+xb)/2,11.6,26,62,.3,12,[.62,.08,.04]);for(let x=xa;x<=xb;x+=15)box(x,6,30.5,.35,11.4,.35,[.25,.26,.28])}
/* pórtico de largada */
{const x=T.px[0];for(const z of[-8.6,8.6])box(x,3.5,z,.55,7,.55,[.08,.085,.09]);box(x,6.5,0,.7,1.45,17.6,[.035,.037,.04]);
const[u0,v0,u1,v1]=Tex.cell(0),[a0,b0,a1,b1]=Tex.cell(1);
S.face([[x-.37,5.9,-7.9],[x-.37,5.9,-.4],[x-.37,7.1,-.4],[x-.37,7.1,-7.9]],[1,1,1],6,[[u0,v1],[u1,v1],[u1,v0],[u0,v0]],[-1,0,0]);
S.face([[x-.37,5.9,.4],[x-.37,5.9,7.9],[x-.37,7.1,7.9],[x-.37,7.1,.4]],[1,1,1],6,[[a0,b1],[a1,b1],[a1,b0],[a0,b0]],[-1,0,0]);
S.face([[x+.37,5.9,6],[x+.37,5.9,-6],[x+.37,7.1,-6],[x+.37,7.1,6]],[1,1,1],6,[[u0,v1],[u1,v1],[u1,v0],[u0,v0]],[1,0,0]);
for(let k=0;k<5;k++){const z=(k-2)*1.05;box(x-.1,5.45,z,.4,.62,.72,[.012,.012,.014]);S.face([[x-.31,5.28,z-.22],[x-.31,5.28,z+.22],[x-.31,5.64,z+.22],[x-.31,5.64,z-.22]],[1,0,0],10,[[k+.5,0],[k+.5,0],[k+.5,0],[k+.5,0]],[-1,0,0])}}
/* árvores */
const TR=MB(),r=rng(1234),n=vnoise(91),want=quality>1?2300:quality>0?1500:800;let made=0;
for(let t=0;t<40000&&made<want;t++){const x=-720+r()*1480,z=-770+r()*1050;
 if(x>-200&&x<125&&z>-48&&z<46)continue;const d=dist(x,z,5);if(d<24)continue;const dens=fbm(n,x/90,z/90,256,3);if(dens<(d<70?.47:.4)&&r()>.07)continue;
 const y=H.height(x,z,d)-.3,h=5+r()*7,w=h*(.62+r()*.2),pine=fbm(n,x/150+30,z/150,256,2)>.5,u0=pine?0:.5,tint=.7+r()*.55,c=[tint*(.9+r()*.3),tint,tint*(.8+r()*.2)],a=r()*3.14;
 for(const q of[a,a+1.5708]){const dx=Math.cos(q)*w/2,dz=Math.sin(q)*w/2;TR.face([[x-dx,y,z-dz],[x+dx,y,z+dz],[x+dx,y+h,z+dz],[x-dx,y+h,z-dz]],c,0,[[u0,.998],[u0+.5,.998],[u0+.5,.002],[u0,.002]],[0,1,0])}made++}
return{ground:G,road:R,kerbs:K,props:S,trees:TR}}
return{build}})();
