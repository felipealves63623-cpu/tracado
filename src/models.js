/* ===== Modelos 3D: carros originais e cenário dos autódromos ===== */
const CarModel=(()=>{
const K=[0,0,0],BK=[.02,.02,.022];
let FINO=1;/* 1 no jogo; menor refina as malhas na exportação para CAD */
const keyed=(T,x)=>{ /* spline monotônica simples entre estações */
 if(x>=T[0][0])return T[0].slice(1);for(let i=1;i<T.length;i++)if(x>=T[i][0]){const a=T[i-1],b=T[i],t=(x-a[0])/(b[0]-a[0]),p=T[Math.max(0,i-2)],n=T[Math.min(T.length-1,i+1)];
 return a.slice(1).map((v,k)=>{const q=k+1,m0=(b[q]-p[q])/(b[0]-p[0]||1),m1=(n[q]-a[q])/(n[0]-a[0]||1),h=b[0]-a[0],t2=t*t,t3=t2*t;return(2*t3-3*t2+1)*v+(t3-2*t2+t)*h*m0+(-2*t3+3*t2)*b[q]+(t3-t2)*h*m1})}return T[T.length-1].slice(1)};
function loft(B,xs,sec,matOf,crease){ /* sec(x) devolve pontos [z,y] do centro de baixo ao centro de cima */
 const S=xs.map(x=>({x,p:sec(x)})),J=S[0].p.length;
 for(const side of[1,-1]){const P=(i,j)=>[S[i].x,S[i].p[j][1],S[i].p[j][0]*side];
 const FN=[];for(let i=0;i<S.length-1;i++){FN.push([]);for(let j=0;j<J-1;j++){let n=V3.cross(V3.sub(P(i+1,j+1),P(i,j)),V3.sub(P(i,j+1),P(i+1,j)));n=V3.mul(n,side);FN[i].push(V3.norm(n))}}
 /* garante normais apontando para fora */
 let vote=0,my=0;for(let i=0;i<S.length;i++)my+=(S[i].p[0][1]+S[i].p[J-1][1])/2;my/=S.length;
 for(let i=0;i<S.length-1;i++)for(let j=0;j<J-1;j++){const c=P(i,j);vote+=V3.dot(FN[i][j],[0,c[1]-my,c[2]])}const sg=vote<0?-1:1;
 for(let j=0;j<J-1;j++){const ids=[];for(let i=0;i<S.length;i++){const col=[];for(const q of[j,j+1]){let n=[0,0,0];const segs=[j];if(q===j&&j>0&&!crease.includes(q))segs.push(j-1);if(q===j+1&&j+1<J-1&&!crease.includes(q))segs.push(j+1);
 for(const s of segs)for(const a of[i-1,i])if(a>=0&&a<S.length-1)n=V3.add(n,FN[a][s]);col.push([P(i,q),V3.mul(V3.norm(n),sg)])}ids.push(col)}
 for(let i=0;i<S.length-1;i++){const m=matOf((S[i].x+S[i+1].x)/2,j);const a=ids[i].map(([p,n])=>B.v(p,n,[0,0],K,m)),b=ids[i+1].map(([p,n])=>B.v(p,n,[0,0],K,m));B.quad(a[0],a[1],b[1],b[0])}}}
 return S}
/* carroceria lofteada. T: [x, meia largura, assoalho, ombro, topo central] */
function shell(B,T,AX,wr,arch){
 const sec=x=>{const[w,zb,zs,zt]=keyed(T,x);let a1=zb,a2=zb+.075,mid=(zb+zs)/2;
  for(const xa of AX){const d=Math.abs(x-xa);if(d<arch){const h=wr-.02+Math.sqrt(arch*arch-d*d);a1=Math.max(a1,h);a2=Math.max(a2,h+.018);mid=Math.max(mid,h+.045)}}
  return[[0,zb],[w*.55,zb],[w*.62,a1],[w*.985,a2],[w,mid],[w*.978,Math.max(mid+.015,zs-.055)],[w*.885,zs+.012],[w*.55,zt+(zs-zt)*.12-.004],[0,zt]]};
 const x0=T[0][0],x1=T[T.length-1][0],s=new Set();for(let x=x0;x>x1+.005;x-=.085*FINO)s.add(+x.toFixed(3));s.add(x1);
 for(const xa of AX)for(let k=-1;k<=1.001;k+=.125)for(const q of[xa+k*arch*.999,xa+Math.sin(k*1.5708)*arch*1.002])if(q<x0&&q>x1)s.add(+q.toFixed(3));
 loft(B,[...s].sort((a,b)=>b-a),sec,(x,j)=>j<3?2:0,[1,2,3]);
 for(const[x,m,nx]of[[x0,2,1],[x1,0,-1]]){const p=sec(x),pts=[...p.map(([z,y])=>[x,y,z]),...p.slice(1,-1).reverse().map(([z,y])=>[x,y,-z])];const c=B.v([x,(p[0][1]+p[8][1])/2,0],[nx,0,0],[0,0],K,m),id=pts.map(q=>B.v(q,[nx,0,0],[0,0],K,m));for(let i=0;i<id.length;i++)B.tri(c,id[i],id[(i+1)%id.length])}
 return sec}
/* cabine. T: [x, meia largura na base, no teto, altura do teto]; g: limites dos vidros */
function greenhouse(B,T,body,g){const x0=T[0][0],x1=T[T.length-1][0],xs=[];for(let x=x0;x>x1+.01;x-=.0843*FINO)xs.push(x);xs.push(x1);
 loft(B,xs,x=>{const[wb,wr,h]=keyed(T,x),zs=keyed(body,x)[2]-.03,hh=Math.max(h,zs+.012);
  return[[wb,zs],[wr+(wb-wr)*.2+.012,Math.max(zs+.004,hh-.09)],[wr*.9,Math.max(zs+.007,hh-.028)],[wr*.52,Math.max(zs+.01,hh-.006)],[0,Math.max(zs+.012,hh)]]},
  (x,j)=>j===0?(x<g.side[0]&&x>g.side[1]?(x<g.pillar&&x>g.pillar-.12?2:1):0):j===1?0:(x>g.front||x<g.rear?1:0),[1,2])}
const face=(B,p,c,m,n)=>B.face(p,c,m,null,V3.norm(n));
const mirrors=(B,x,y,z,k=1)=>{for(const s of[1,-1]){B.bar([x+.08,y-.12*k,(z-.16*k)*s],[x+.02,y-.03*k,z*s],.018*k,BK,2);B.obox([x,y,(z+.04*k)*s],[.07*k,0,0],[0,.055*k,0],[0,0,.095*k],K,0);const f=x-.073*k;face(B,[[f,y-.045*k,(z-.04*k)*s],[f,y-.045*k,(z+.12*k)*s],[f,y+.045*k,(z+.12*k)*s],[f,y+.045*k,(z-.04*k)*s]],K,1,[-1,0,0])}};
const pipes=(B,x,y,z,r=.055)=>{for(const s of[1,-1]){B.bar([x+.15,y,z*s],[x,y,z*s],r,[.3,.3,.32],4);B.bar([x+.03,y,z*s],[x-.006,y,z*s],r*.65,K,2)}};
const plate=(B,x,y,w=.42,h=.13)=>B.box(x,y,0,.018,h,w,[.5,.5,.5],10);
const wingSet=(x,y,span,chord,legX,legY,legZ,end=.095)=>{const B=MB(),C=[.015,.015,.017];
 B.obox([x,y,0],[chord,chord*.14,0],[-.002,.016,0],[0,0,span],C,2);for(const s of[1,-1]){B.obox([x-.01,y,(span+.01)*s],[chord+.03,0,0],[0,end,0],[0,0,.012],K,0);B.bar([legX,legY,legZ*s],[x-.02,y-.01,legZ*s],.018,C,2)}return B};
/* esfera achatada simples (capacete e faróis redondos) */
function ball(B,c,rx,ry,rz,col,m,n=10){for(let i=0;i<n;i++){const a=i/n*Math.PI-Math.PI/2,b=(i+1)/n*Math.PI-Math.PI/2;for(let k=0;k<n*2;k++){const u=k/n*Math.PI,v=(k+1)/n*Math.PI,V=(la,lo)=>{const nr=[Math.cos(la)*Math.cos(lo),Math.sin(la),Math.cos(la)*Math.sin(lo)];return B.v([c[0]+nr[0]*rx,c[1]+nr[1]*ry,c[2]+nr[2]*rz],nr,[0,0],col,m)};B.quad(V(a,u),V(a,v),V(b,v),V(b,u))}}}

const CAR={
onca(){const T=[[2.2,.6,.23,.40,.43],[2.08,.8,.16,.50,.52],[1.75,.915,.15,.66,.62],[1.25,.955,.16,.755,.675],[.82,.9,.17,.735,.755],[.3,.865,.17,.745,.8],[-.4,.885,.17,.785,.83],[-.95,.945,.17,.85,.855],[-1.35,.975,.18,.885,.875],[-1.8,.935,.2,.85,.9],[-2.08,.86,.27,.77,.875],[-2.18,.79,.34,.66,.82]];
 const B=MB(),C=MB();shell(B,T,[1.22,-1.33],.32,.415);
 greenhouse(C,[[.98,.70,.68,.775],[.6,.745,.64,.99],[.18,.755,.60,1.175],[-.28,.76,.595,1.225],[-.7,.745,.56,1.175],[-1.1,.72,.54,1.04],[-1.55,.65,.52,.89]],T,{side:[.74,-1],pillar:-.3,front:.14,rear:-.74});
 B.box(2.12,.135,0,.34,.035,1.66,BK,2);B.box(-.06,.185,.9,1.75,.07,.1,BK,2);B.box(-.06,.185,-.9,1.75,.07,.1,BK,2);
 B.box(-2.07,.285,0,.3,.12,1.5,BK,2);for(const z of[-.52,-.18,.18,.52])B.box(-2.16,.22,z,.24,.16,.025,BK,2);
 face(B,[[2.212,.19,.44],[2.212,.19,-.44],[2.212,.33,-.5],[2.212,.33,.5]],[.004,.004,.004],2,[1,0,0]);
 for(const s of[1,-1]){face(B,[[2.17,.455,.40*s],[2.095,.512,.74*s],[2.01,.575,.745*s],[2.10,.535,.37*s]],[1,1,1],5,[.55,.83,0]);
  face(B,[[2.214,.40,.30*s],[2.14,.45,.68*s],[2.14,.485,.68*s],[2.214,.44,.30*s]],K,2,[1,0,0]);B.box(-2.192,.70,.50*s,.025,.07,.46,K,6);
  face(B,[[-.55,.40,.893*s],[-.98,.44,.949*s],[-.98,.68,.945*s],[-.72,.62,.915*s]],[.003,.003,.003],2,[0,0,s])}
 pipes(B,-2.25,.30,.30);mirrors(B,.6,.9,1.0);B.box(-2.19,.70,0,.02,.025,.55,K,6);plate(B,-2.19,.52);
 for(let i=0;i<4;i++)B.box(-1.55-i*.1,.9,0,.045,.012,.7,BK,2);
 return{body:B,cabin:C,wing:wingSet(-2.04,1.14,.83,.17,-1.9,.86,.48),pivot:[-2.04,1.14],liv:[.58,.425,.468,.7],stripe:[.07,.235],int:[0,0,1,1],wheel:[.30,.825,-.36,1],clip:.8}},
tatu(){const T=[[1.86,.62,.22,.46,.50],[1.72,.79,.17,.60,.63],[1.45,.85,.16,.72,.71],[1.0,.87,.17,.83,.82],[.55,.85,.17,.85,.89],[0,.85,.17,.86,.90],[-.6,.86,.17,.88,.91],[-1.1,.88,.18,.92,.92],[-1.55,.88,.19,.94,.93],[-1.84,.85,.24,.90,.91],[-1.96,.77,.32,.74,.84]];
 const B=MB(),C=MB();shell(B,T,[1.02,-1.48],.30,.39);
 greenhouse(C,[[.86,.70,.68,.87],[.45,.74,.63,1.19],[.02,.76,.61,1.41],[-.6,.76,.61,1.45],[-1.22,.75,.59,1.40],[-1.64,.72,.56,1.22],[-1.9,.64,.52,.90]],T,{side:[.62,-1.4],pillar:-.34,front:.08,rear:-1.28});
 B.box(1.8,.14,0,.3,.04,1.58,BK,2);for(const s of[1,-1])B.box(-.22,.2,.85*s,1.7,.08,.1,BK,2);B.box(-1.86,.3,0,.24,.16,1.52,BK,2);
 face(B,[[1.868,.22,.5],[1.868,.22,-.5],[1.866,.38,-.56],[1.866,.38,.56]],[.004,.004,.004],2,[1,0,0]);
 for(const s of[1,-1]){face(B,[[1.855,.49,.34*s],[1.76,.60,.74*s],[1.66,.66,.72*s],[1.77,.57,.33*s]],[1,1,1],5,[.6,.8,0]);B.box(-1.945,.76,.62*s,.04,.24,.13,K,6);
  B.box(-.05,.62,.865*s,.2,.03,.02,BK,2)}
 pipes(B,-2.0,.27,.34,.05);mirrors(B,.62,.98,.99);plate(B,-1.975,.55,.4);
 B.obox([-1.4,1.445,0],[.2,-.015,0],[0,.016,0],[0,0,.64],BK,2);
 return{body:B,cabin:C,wing:wingSet(-1.78,1.46,.62,.12,-1.5,1.40,.4,.05),pivot:[-1.78,1.46],liv:[1.36,.55,.66,.7],stripe:[.1,.3],int:[-.08,.09,1.07,.98],wheel:[.22,.97,-.36,1],clip:.74}},
lobo(){const T=[[2.17,.62,.30,.50,.55],[2.0,.81,.25,.65,.68],[1.6,.89,.23,.78,.77],[1.15,.91,.23,.84,.82],[.7,.88,.24,.84,.87],[0,.87,.24,.86,.89],[-.8,.89,.24,.90,.93],[-1.47,.91,.25,.93,.97],[-1.9,.87,.29,.91,.98],[-2.16,.77,.37,.74,.93]];
 const B=MB(),C=MB();shell(B,T,[1.15,-1.47],.32,.43);
 greenhouse(C,[[.84,.71,.69,.87],[.44,.75,.62,1.20],[0,.76,.60,1.40],[-.5,.76,.60,1.43],[-.98,.74,.57,1.36],[-1.36,.71,.55,1.10],[-1.58,.62,.5,.97]],T,{side:[.62,-1.18],pillar:-.34,front:.08,rear:-.9});
 B.box(2.1,.25,0,.28,.07,1.6,BK,2);for(const s of[1,-1]){B.box(-.15,.26,.88*s,1.7,.09,.1,BK,2);
  for(const x of[.68,-1.95])B.box(x,.27,.83*s,.03,.32,.3,[.35,.02,.01],2)}
 face(B,[[2.18,.34,.46],[2.18,.34,-.46],[2.17,.49,-.52],[2.17,.49,.52]],[.004,.004,.004],2,[1,0,0]);
 for(const s of[1,-1]){face(B,[[2.15,.54,.44*s],[2.04,.65,.78*s],[1.93,.70,.76*s],[2.05,.62,.42*s]],[1,1,1],5,[.55,.83,0]);B.box(-2.165,.80,.54*s,.03,.13,.34,K,6)}
 for(const z of[-.48,-.17,.17,.48]){B.bar([2.1,.72,z],[2.23,.72,z],.115,BK,2);ball(B,[2.235,.72,z],.025,.095,.095,[1,1,1],5,6)}
 B.obox([1.2,.875,0],[.22,-.02,0],[0,.045,0],[0,0,.2],K,0);face(B,[[1.43,.84,.18],[1.43,.84,-.18],[1.43,.89,-.18],[1.43,.89,.18]],K,2,[1,0,0]);
 B.obox([-.25,1.465,0],[.2,0,0],[0,.04,0],[0,0,.17],K,0);face(B,[[-.04,1.435,.15],[-.04,1.435,-.15],[-.04,1.495,-.15],[-.04,1.495,.15]],K,2,[1,0,0]);
 pipes(B,-2.2,.33,.42,.065);mirrors(B,.62,.97,1.0);plate(B,-2.175,.6);
 return{body:B,cabin:C,wing:wingSet(-1.98,1.2,.78,.16,-1.85,.95,.6),pivot:[-1.98,1.2],liv:[.7,.50,.60,.72],stripe:[.2,.34],int:[-.06,.085,1.06,1],wheel:[.24,.95,-.36,1],clip:.76}},
jaguatirica(){const T=[[2.32,.76,.12,.28,.30],[2.1,.96,.09,.46,.46],[1.75,1.02,.09,.68,.56],[1.36,1.03,.10,.76,.60],[.85,.94,.11,.66,.69],[.3,.9,.11,.67,.73],[-.4,.94,.11,.73,.77],[-.95,1.02,.11,.84,.79],[-1.34,1.04,.12,.89,.81],[-1.8,1.0,.15,.84,.83],[-2.12,.94,.24,.76,.81],[-2.22,.86,.30,.62,.76]];
 const B=MB(),C=MB();shell(B,T,[1.36,-1.34],.34,.43);
 greenhouse(C,[[.88,.68,.66,.71],[.46,.72,.60,.97],[.05,.73,.56,1.13],[-.42,.73,.55,1.16],[-.88,.71,.52,1.08],[-1.32,.66,.48,.93],[-1.74,.56,.45,.82]],T,{side:[.64,-1.02],pillar:-.34,front:.06,rear:-.8});
 B.box(2.22,.075,0,.42,.03,1.98,BK,2);for(const s of[1,-1]){B.box(-.02,.12,.96*s,1.8,.07,.13,BK,2);
  B.obox([2.0,.28,.98*s],[.16,.04,0],[0,.008,0],[0,0,.07],BK,2);B.obox([1.9,.40,.99*s],[.14,.045,0],[0,.008,0],[0,0,.05],BK,2);
  face(B,[[2.19,.40,.52*s],[2.08,.475,.90*s],[1.93,.535,.91*s],[2.05,.465,.50*s]],[1,1,1],5,[.5,.86,0]);B.box(-2.23,.68,.54*s,.025,.045,.56,K,6);
  for(let i=0;i<5;i++)B.box(1.55-i*.13,.79-Math.abs(i-2)*.008-i*.012,.72*s,.05,.012,.3,BK,2);
  face(B,[[-.5,.34,.935*s],[-1.0,.40,1.02*s],[-1.0,.70,1.01*s],[-.7,.60,.96*s]],[.003,.003,.003],2,[0,0,s]);
  B.bar([-.45,.18,1.0*s],[-.78,.18,1.03*s],.05,[.3,.3,.32],4)}
 face(B,[[2.33,.13,.6],[2.33,.13,-.6],[2.322,.26,-.66],[2.322,.26,.66]],[.004,.004,.004],2,[1,0,0]);
 B.box(-2.1,.24,0,.34,.1,1.7,BK,2);for(const z of[-.66,-.4,-.13,.13,.4,.66])B.box(-2.22,.18,z,.28,.18,.022,BK,2);
 mirrors(B,.56,.86,1.04);plate(B,-2.235,.5,.36,.11);B.box(-2.23,.34,0,.03,.08,.12,[.6,.02,.01],6);
 return{body:B,cabin:C,wing:wingSet(-2.12,1.17,.96,.22,-1.72,.82,.38,.13),pivot:[-2.12,1.17],liv:[.5,.30,.37,.78],stripe:[.16,.36],int:[-.07,-.065,.97,1.03],wheel:[.23,.76,-.37,1],clip:.8}},
carcara(){const T=[[2.7,.07,.20,.27,.29],[2.25,.13,.15,.34,.38],[1.65,.2,.11,.46,.53],[1.05,.29,.09,.55,.61],[.62,.34,.08,.62,.66],[.2,.36,.08,.62,.63],[-.15,.7,.08,.52,.55],[-.75,.74,.08,.5,.60],[-1.3,.46,.1,.46,.62],[-1.7,.28,.15,.43,.55],[-2.02,.18,.22,.36,.42]];
 const B=MB(),C=MB(),CF=[.014,.014,.016];shell(B,T,[],.33,.1);
 B.box(-.4,.075,0,2.4,.025,1.5,CF,2);
 /* asa dianteira */
 for(const[x,y,c]of[[2.55,.11,.2],[2.4,.19,.12]])B.obox([x,y,0],[c,y*.12,0],[0,.012,0],[0,0,.94],CF,2);
 for(const s of[1,-1]){B.obox([2.48,.17,.96*s],[.26,0,0],[0,.1,0],[0,0,.014],K,0);B.bar([2.45,.27,.09*s],[2.5,.13,.2*s],.02,CF,2)}
 /* entradas laterais, cobertura do motor e tomada de ar */
 for(const s of[1,-1])face(B,[[-.14,.16,.69*s],[-.14,.16,.34*s],[-.14,.52,.36*s],[-.14,.49,.68*s]],[.003,.003,.003],2,[1,0,0]);
 B.obox([-.72,.76,0],[.34,-.05,0],[.02,.2,0],[0,0,.12],K,0);face(B,[[-.39,.74,.1],[-.39,.74,-.1],[-.37,.93,-.1],[-.37,.93,.1]],[.003,.003,.003],2,[1,0,0]);
 B.obox([-1.35,.68,0],[.45,-.1,0],[.01,.12,0],[0,0,.05],K,0);
 /* piloto: capacete e ombros */
 ball(B,[-.17,.85,0],.15,.14,.13,[.8,.65,.05],10,9);face(B,[[-.025,.85,.1],[-.025,.85,-.1],[-.055,.915,-.09],[-.055,.915,.09]],K,1,[1,.3,0]);B.box(-.22,.68,0,.25,.1,.42,[.03,.03,.04],2);
 for(const s of[1,-1]){B.box(.05,.69,.31*s,.9,.07,.06,CF,2);
  /* braços de suspensão */
  for(const[xw,xb,zb]of[[1.65,1.55,.2],[-1.35,-1.4,.34]])for(const y of[.22,.46]){B.bar([xb+.28,y+.03,zb*s],[xw,y,.68*s],.016,CF,2);B.bar([xb-.2,y+.03,zb*s],[xw,y,.68*s],.016,CF,2)}
  mirrors(B,.58,.7,.56,.6)}
 B.bar([-2.0,.34,0],[-2.14,.34,0],.075,[.3,.3,.32],4);B.box(-2.1,.45,0,.03,.07,.1,K,6);B.box(-2.0,.17,0,.3,.06,.9,CF,2);
 const halo=MB();halo.bar([.58,.62,0],[.44,1.05,0],.014,CF,2);for(const s of[1,-1]){halo.bar([.44,1.05,0],[.14,1.08,.27*s],.022,CF,2);halo.bar([.14,1.08,.27*s],[-.42,.99,.31*s],.028,CF,2);halo.bar([-.42,.99,.31*s],[-.52,.66,.3*s],.03,CF,2)}
 return{body:B,cabin:halo,wing:wingSet(-1.98,.98,.54,.22,-1.85,.45,.08,.2),pivot:[-1.98,.98],liv:[.4,.28,.38,.4],stripe:[.03,.1],int:null,wheel:[.36,.67,0,.78],clip:.4}},
boi(){const T=[[3.05,1.08,.55,1.42,1.48],[2.96,1.2,.45,1.66,1.72],[2.5,1.23,.45,1.72,1.78],[1.0,1.23,.58,1.74,1.80],[.55,1.17,.62,1.66,1.72]];
 const B=MB(),C=MB(),DK=[.035,.037,.04],AL=[.3,.31,.33];shell(B,T,[1.65],.52,.66);
 greenhouse(C,[[2.98,1.15,1.12,1.84],[2.86,1.19,1.09,2.66],[2.45,1.2,1.06,2.96],[1.1,1.2,1.08,2.98],[.62,1.15,1.03,2.62]],T,{side:[2.9,1.5],pillar:1.5,front:2.5,rear:.0});
 /* grade, para-choque e faróis */
 face(B,[[3.062,.82,.78],[3.062,.82,-.78],[3.062,1.38,-.82],[3.062,1.38,.82]],[.004,.004,.004],2,[1,0,0]);for(let i=0;i<5;i++)B.box(3.075,.9+i*.11,0,.02,.025,1.5,AL,4);
 B.box(3.0,.46,0,.34,.3,2.5,DK,2);B.box(3.12,.27,0,.26,.05,2.4,BK,2);
 for(const s of[1,-1]){B.box(3.175,.47,.9*s,.02,.13,.34,[1,1,1],5);
  B.box(.7,.46,1.04*s,.9,.34,.28,AL,4);B.box(-1.1,.56,.9*s,1.3,.4,.3,DK,2);
  B.obox([-2.3,1.16,.98*s],[.72,0,0],[0,.045,0],[0,0,.3],K,0);for(const q of[-1,1])B.obox([-2.3+q*.8,1.0,.98*s],[.1,-.13*q,0],[.02,.02*q,0],[0,0,.3],K,0);
  B.box(-3.1,.62,1.0*s,.03,.55,.55,BK,2);B.box(-3.24,.9,.82*s,.04,.13,.34,K,6);
  B.bar([2.88,1.75,1.18*s],[3.12,1.75,1.46*s],.025,BK,2);B.obox([3.12,1.9,1.47*s],[.05,0,0],[0,.24,0],[0,0,.1],DK,2);
  B.bar([.42,.9,.85*s],[.42,2.75,.85*s],.1,AL,4);B.bar([.42,2.7,.85*s],[.42,2.86,.85*s],.06,K,2)}
 B.box(-1.25,.8,0,3.9,.22,1.05,DK,2);B.box(-2.35,1.0,0,.9,.1,.9,AL,4);B.box(-3.2,.8,0,.1,.2,2.3,DK,2);plate(B,-3.26,.8,.5,.14);
 B.obox([1.55,3.1,0],[.8,.12,0],[0,.05,0],[0,0,.98],K,0);
 return{body:B,cabin:C,wing:null,pivot:[0,0],liv:[9,1.22,1.42,1.0],stripe:[.1,.5],int:[2.1,.22,2.2,1.5],wheel:[2.52,2.2,-.55,1.35],clip:9}}};

/* detalhes que acompanham a superfície lateral: vincos, folgas das portas, frisos */
const sideZ=(sec,x,y)=>{const p=sec(x);for(let j=3;j<p.length-1;j++){const[za,ya]=p[j],[zb,yb]=p[j+1];if(y>=ya&&y<=yb)return lerpN(za,zb,(y-ya)/(yb-ya||1))}return p[4][0]};
const lerpN=(a,b,t)=>a+(b-a)*t;
function seam(B,sec,pts,r=.0045,col=BK,m=2,off=.004){for(const s of[1,-1])for(let i=0;i<pts.length-1;i++){const[xa,ya]=pts[i],[xb,yb]=pts[i+1],n=Math.max(1,Math.ceil(Math.hypot(xb-xa,yb-ya)/.12));
 for(let k=0;k<n;k++){const q=t=>{const x=lerpN(xa,xb,t),y=lerpN(ya,yb,t);return[x,y,(sideZ(sec,x,y)+off)*s]};B.bar(q(k/n),q((k+1)/n),r,col,m)}}}
/* limpadores sobre o para-brisa */
const wipers=(B,x,y,span)=>{for(const[z,d]of[[-.05,1],[span,1]]){B.bar([x,y,z],[x-.1,y+.075,z-.4*d],.007,BK,2);B.bar([x-.04,y+.032,z-.16],[x-.13,y+.1,z-.5],.009,BK,2)}};
const AMB=[.9,.32,.01];
CAR.quati=()=>{const T=[[1.82,.6,.24,.46,.48],[1.74,.74,.19,.55,.57],[1.55,.81,.18,.65,.665],[1.15,.835,.18,.755,.755],[.78,.805,.18,.8,.845],[.35,.8,.19,.83,.872],[-.3,.805,.19,.85,.885],[-.9,.815,.19,.88,.9],[-1.45,.825,.2,.905,.912],[-1.78,.8,.24,.9,.9],[-1.9,.73,.34,.8,.86]];
 const B=MB(),C=MB(),sec=shell(B,T,[.98,-1.42],.29,.385);
 greenhouse(C,[[.84,.67,.65,.86],[.52,.7,.6,1.12],[.14,.72,.58,1.36],[-.42,.725,.58,1.43],[-1.12,.72,.565,1.41],[-1.52,.7,.545,1.32],[-1.72,.665,.52,1.16],[-1.86,.6,.5,.9]],T,{side:[.66,-1.34],pillar:-.34,front:.12,rear:-1.5});
 /* para-choques pretos e proteção lateral, como nos anos 90 */
 B.box(1.775,.285,0,.17,.2,1.42,BK,2);B.box(1.72,.17,0,.22,.04,1.3,BK,2);B.box(-1.86,.34,0,.17,.2,1.44,BK,2);
 seam(B,sec,[[.58,.43],[-.98,.43]],.032,BK,2,-.008);
 /* faróis finos que dobram nos cantos, grade estreita e luzes de neblina */
 for(const s of[1,-1]){const K_=(x,y,o=.007)=>[x,y,(sideZ(sec,x,y)+o)*s];
  face(B,[[1.828,.388,.27*s],[1.828,.46,.28*s],[1.828,.452,.555*s],[1.828,.385,.565*s]],[1,1,1],5,[1,0,0]);
  face(B,[K_(1.815,.39),K_(1.815,.448),K_(1.72,.49),K_(1.72,.432)],[1,1,1],5,[.5,.2,s]);
  face(B,[K_(1.71,.436),K_(1.71,.492),K_(1.62,.52),K_(1.62,.468)],AMB,9,[.35,.2,s]);
  B.box(1.866,.29,.46*s,.006,.1,.17,[.004,.004,.004],2);ball(B,[1.868,.29,.46*s],.012,.036,.055,[1,1,1],5,6);
  /* lanternas verticais nas colunas */
  B.box(-1.9,.77,.655*s,.04,.24,.11,K,6);B.box(-1.902,.62,.655*s,.04,.055,.11,AMB,9);
  B.box(-.08,.68,(sideZ(sec,-.08,.68)+.008)*s,.15,.026,.012,BK,2)}
 face(B,[[1.831,.395,.22],[1.831,.395,-.22],[1.831,.45,-.235],[1.831,.45,.235]],[.004,.004,.004],2,[1,0,0]);B.box(1.836,.423,0,.008,.012,.42,[.55,.56,.58],4);
 seam(B,sec,[[.6,.84],[.58,.43],[.54,.33]]);seam(B,sec,[[-.5,.33],[-.58,.46],[-.62,.87]]);
 B.box(-1.915,.63,0,.012,.12,1.04,BK,2);plate(B,-1.924,.63,.4,.11);B.box(-1.9,.86,0,.02,.012,.5,BK,2);
 B.bar([-1.74,.245,.42],[-1.97,.245,.42],.034,[.3,.3,.32],4);B.bar([-1.955,.245,.42],[-1.975,.245,.42],.022,K,2);
 mirrors(B,.62,.97,.95,.95);wipers(B,.86,.885,.42);B.bar([-.95,1.435,-.3],[-1.28,1.66,-.34],.006,BK,2);
 /* limpador traseiro */
 B.bar([-1.815,1.02,0],[-1.8,1.1,.24],.007,BK,2);
 return{body:B,cabin:C,wing:wingSet(-1.6,1.43,.55,.1,-1.45,1.385,.4,.028),pivot:[-1.6,1.43],liv:[9,.585,.608,.74],stripe:[9,9.1],int:[-.02,.05,1.02,.97],wheel:[.2,.94,-.33,1],clip:.74,rim:'furos'}};
CAR.gaviao=()=>{const T=[[2.12,.62,.2,.42,.44],[2.02,.8,.15,.5,.52],[1.7,.885,.15,.63,.64],[1.22,.918,.15,.74,.725],[.78,.875,.16,.765,.8],[.2,.858,.17,.78,.832],[-.4,.868,.17,.81,.852],[-1,.9,.17,.87,.878],[-1.44,.932,.18,.912,.915],[-1.85,.905,.2,.93,.958],[-2.1,.845,.27,.9,.955],[-2.2,.77,.36,.74,.88]];
 const B=MB(),C=MB(),sec=shell(B,T,[1.08,-1.44],.31,.405);
 greenhouse(C,[[.92,.68,.66,.8],[.5,.72,.62,1.05],[.08,.74,.58,1.26],[-.45,.74,.575,1.305],[-.9,.72,.55,1.235],[-1.25,.69,.53,1.08],[-1.56,.62,.5,.93]],T,{side:[.7,-1.08],pillar:-.34,front:.1,rear:-.76});
 /* frente: faixa preta de ponta a ponta com faróis nas extremidades e boca baixa */
 face(B,[[2.127,.352,.58],[2.127,.352,-.58],[2.12,.43,-.62],[2.12,.43,.62]],[.004,.004,.004],2,[1,.15,0]);
 for(const s of[1,-1]){const K_=(x,y,o=.008)=>[x,y,(sideZ(sec,x,y)+o)*s];
  face(B,[[2.134,.362,.29*s],[2.134,.418,.3*s],[2.134,.418,.585*s],[2.134,.362,.575*s]],[1,1,1],5,[1,0,0]);
  face(B,[K_(2.115,.362),K_(2.115,.418),K_(2.0,.472),K_(2.0,.412)],[1,1,1],5,[.5,.2,s]);
  face(B,[K_(1.99,.416),K_(1.99,.474),K_(1.89,.5),K_(1.89,.45)],AMB,9,[.35,.2,s]);
  B.box(2.134,.265,.49*s,.008,.085,.17,[.004,.004,.004],2);ball(B,[2.14,.265,.49*s],.012,.03,.06,[1,1,1],5,6);
  /* saídas de ar no capô */
  for(let i=0;i<4;i++)B.obox([1.36-i*.075,.737+i*.017,.36*s],[.017,-.003,0],[0,.005,0],[0,0,.15-i*.012],BK,2);
  B.box(-2.19,.74,.56*s,.045,.1,.34,K,6);B.box(-2.19,.665,.62*s,.04,.035,.22,[1,1,1],5);
  B.box(-.2,.2,.855*s,1.75,.085,.1,BK,2);
  for(const x of[.12,-.74])B.box(x,.69,(sideZ(sec,x,.69)+.008)*s,.15,.028,.012,BK,2)}
 B.box(-2.2,.745,0,.022,.05,.78,K,6);
 B.box(2.07,.17,0,.24,.045,1.52,BK,2);B.box(2.115,.255,0,.04,.12,.82,BK,2);for(let i=0;i<3;i++)B.box(2.142,.215+i*.036,0,.006,.008,.78,[.35,.36,.38],4);
 seam(B,sec,[[.62,.78],[.64,.34],[.58,.3]]);seam(B,sec,[[-.36,.3],[-.37,.84]]);seam(B,sec,[[-.95,.31],[-1.02,.5],[-1.2,.72],[-1.2,.87]]);
 seam(B,sec,[[1.62,.52],[.9,.585],[-.4,.61],[-1.85,.66]],.007,[.012,.012,.014],2,.002);
 B.box(-2.13,.27,0,.2,.13,1.42,BK,2);for(const z of[-.36,-.12,.12,.36])B.box(-2.2,.225,z,.2,.1,.018,BK,2);
 pipes(B,-2.26,.275,.56,.052);plate(B,-2.215,.565,.42,.12);mirrors(B,.68,.9,.99);wipers(B,.95,.825,.42);
 B.obox([-.95,1.275,0],[.09,.022,0],[0,.014,0],[0,0,.018],BK,2);
 /* aerofólio baixo integrado à tampa do porta-malas */
 return{body:B,cabin:C,wing:wingSet(-2.08,1.065,.76,.13,-1.98,.95,.6,.045),pivot:[-2.08,1.065],liv:[9,.3,.37,.76],stripe:[9,9.1],int:[-.04,.045,1.03,1],wheel:[.24,.92,-.35,1],clip:.76,rim:'turbina'}};

/* Lince 2.2T: sedã de rali dos anos 90 levantado, com pneus mistos 245/75 R16 */
const LIFT_LINCE=.12;
CAR.lince=()=>{const T=[[2.12,.62,.2,.42,.44],[2.02,.8,.15,.5,.52],[1.7,.885,.15,.63,.64],[1.22,.918,.15,.74,.725],[.78,.875,.16,.765,.8],[.2,.858,.17,.78,.832],[-.4,.868,.17,.81,.852],[-1,.9,.17,.87,.878],[-1.44,.932,.18,.912,.915],[-1.85,.905,.2,.93,.958],[-2.1,.845,.27,.9,.955],[-2.2,.77,.36,.74,.88]];
 const B=MB(),C=MB(),sec=shell(B,T,[1.08,-1.44],.31,.405);
 greenhouse(C,[[.92,.68,.66,.8],[.5,.72,.62,1.05],[.08,.74,.58,1.26],[-.45,.74,.575,1.305],[-.9,.72,.55,1.235],[-1.25,.69,.53,1.08],[-1.56,.62,.5,.93]],T,{side:[.7,-1.08],pillar:-.34,front:.1,rear:-.76});
 /* frente: faixa preta de ponta a ponta com faróis nas extremidades e boca baixa */
 face(B,[[2.127,.352,.58],[2.127,.352,-.58],[2.12,.43,-.62],[2.12,.43,.62]],[.004,.004,.004],2,[1,.15,0]);
 for(const s of[1,-1]){const K_=(x,y,o=.008)=>[x,y,(sideZ(sec,x,y)+o)*s];
  face(B,[[2.134,.362,.29*s],[2.134,.418,.3*s],[2.134,.418,.585*s],[2.134,.362,.575*s]],[1,1,1],5,[1,0,0]);
  face(B,[K_(2.115,.362),K_(2.115,.418),K_(2.0,.472),K_(2.0,.412)],[1,1,1],5,[.5,.2,s]);
  face(B,[K_(1.99,.416),K_(1.99,.474),K_(1.89,.5),K_(1.89,.45)],AMB,9,[.35,.2,s]);
  B.box(2.134,.265,.49*s,.008,.085,.17,[.004,.004,.004],2);ball(B,[2.14,.265,.49*s],.012,.03,.06,[1,1,1],5,6);
  B.box(-2.19,.74,.56*s,.045,.1,.34,K,6);B.box(-2.19,.665,.62*s,.04,.035,.22,[1,1,1],5);
  B.box(-.2,.2,.855*s,1.75,.085,.1,BK,2);
  for(const x of[.12,-.74])B.box(x,.69,(sideZ(sec,x,.69)+.008)*s,.15,.028,.012,BK,2)}
 B.box(-2.2,.745,0,.022,.05,.78,K,6);
 B.box(2.07,.17,0,.24,.045,1.52,BK,2);B.box(2.115,.255,0,.04,.12,.82,BK,2);for(let i=0;i<3;i++)B.box(2.142,.215+i*.036,0,.006,.008,.78,[.35,.36,.38],4);
 seam(B,sec,[[.62,.78],[.64,.34],[.58,.3]]);seam(B,sec,[[-.36,.3],[-.37,.84]]);seam(B,sec,[[-.95,.31],[-1.02,.5],[-1.2,.72],[-1.2,.87]]);
 seam(B,sec,[[1.62,.52],[.9,.585],[-.4,.61],[-1.85,.66]],.007,[.012,.012,.014],2,.002);
 B.box(-2.13,.27,0,.2,.13,1.42,BK,2);for(const z of[-.36,-.12,.12,.36])B.box(-2.2,.225,z,.2,.1,.018,BK,2);
 pipes(B,-2.26,.275,.56,.052);plate(B,-2.215,.565,.42,.12);mirrors(B,.68,.9,.99);wipers(B,.95,.825,.42);
 B.obox([-.95,1.275,0],[.09,.022,0],[0,.014,0],[0,0,.018],BK,2);
 /* aerofólio alto sobre pés, como nos sedãs esportivos de rali */
 const WG=wingSet(-2.05,1.13,.78,.15,-1.97,.955,.6,.05);
 /* levante: carroceria, cabine e aerofólio sobem juntos (pneu maior + molas e calços) */
 for(const M of[B,C,WG]){const v=M.raw().v;for(let q=1;q<v.length;q+=12)v[q]+=LIFT_LINCE}
 const L=LIFT_LINCE,RW=.387;
 for(const s of[1,-1])for(const xa of[1.08,-1.44]){
  /* alargadores: arco preto acompanhando a caixa de roda */
  const n=14,ra=.47;for(let k=0;k<n;k++){const a0=(.12+.76*k/n)*Math.PI,a1=(.12+.76*(k+1)/n)*Math.PI,p=a=>{const x=xa+Math.cos(a)*ra,y=RW+Math.sin(a)*ra;return[x,y,(sideZ(sec,x,Math.max(.2,y-L))+.03)*s]};B.bar(p(a0),p(a1),.035,BK,2)}
  /* para-barros de rali atrás de cada roda */
  {const x=xa-.47,z=(sideZ(sec,x,.4)-.06)*s;B.obox([x,.27,z],[.006,0,0],[0,.17,0],[0,0,.13],[.05,.05,.055],2)}}
 return{body:B,cabin:C,wing:WG,pivot:[-2.05,1.13+LIFT_LINCE],liv:[9,.3+LIFT_LINCE,.37+LIFT_LINCE,.76],stripe:[9,9.1],int:[-.04,.045+LIFT_LINCE,1.03,1],wheel:[.24,.92+LIFT_LINCE,-.35,1],clip:.76+LIFT_LINCE}};

function revolve(B,prof,seg,m,col,uvx){for(let i=0;i<prof.length-1;i++){const[r0,t0]=prof[i],[r1,t1]=prof[i+1];let nr=t1-t0,nt=-(r1-r0);const l=Math.hypot(nr,nt)||1;nr/=l;nt/=l;
 for(let k=0;k<seg;k++){const a=k/seg*6.28318,b=(k+1)/seg*6.28318,V=(r,t,an)=>B.v([Math.cos(an)*r,Math.sin(an)*r,t],[Math.cos(an)*nr,Math.sin(an)*nr,nt],[uvx?uvx(i):0,0],col,m);B.quad(V(r0,t0,a),V(r0,t0,b),V(r1,t1,b),V(r1,t1,a))}}}
/* roda direita (face externa em +Z), raio de referência 0,32 m */
function wheel(style){const B=MB(),RM=style==='turbina'?[.13,.14,.16]:style==='furos'?[.5,.52,.55]:[.42,.43,.46],DK=[.05,.05,.055];
 revolve(B,[[.222,-.128],[.262,-.14],[.3,-.134],[.317,-.112],[.32,-.06],[.32,.06],[.317,.112],[.3,.134]],30,3,K);
 revolve(B,[[.3,.134],[.288,.1395]],30,3,K);revolve(B,[[.288,.1395],[.268,.1412]],30,3,K,()=>1);revolve(B,[[.268,.1412],[.222,.128]],30,3,K);
 revolve(B,[[.222,.128],[.214,.134],[.2,.122],[.19,.05],[.19,-.1]],30,4,RM);
 revolve(B,[[.19,-.06],[.001,-.06]],30,2,DK);revolve(B,[[.158,.012],[.07,.012],[.06,.03]],30,7,DK);
 if(style==='furos'){/* disco fechado com oito furos */
  revolve(B,[[.193,.108],[.165,.116],[.1,.104],[.06,.112]],32,4,RM);
  for(let k=0;k<8;k++){const a=k/8*6.28318+.2,cx=Math.cos(a)*.134,cy=Math.sin(a)*.134;for(let j=0;j<10;j++){const u=j/10*6.28318,v=(j+1)/10*6.28318;B.face([[cx,cy,.1185],[cx+Math.cos(u)*.029,cy+Math.sin(u)*.029,.1185],[cx+Math.cos(v)*.029,cy+Math.sin(v)*.029,.1185]],DK,2,null,[0,0,1])}}}
 else if(style==='turbina'){/* sete pás curvas */
  for(let k=0;k<7;k++){const a=k/7*6.28318,pt=(r,d,z)=>[Math.cos(a+d)*r,Math.sin(a+d)*r,z],P0=[pt(.05,-.22,.115),pt(.125,.02,.121),pt(.197,.3,.116)];for(let j=0;j<2;j++){B.bar(P0[j],P0[j+1],.017,RM,4);B.bar(pt(j?.125:.055,j?.2:-.02,.108),pt(j?.197:.125,j?.42:.2,.108),.01,RM,4)}}
  revolve(B,[[.205,.12],[.192,.126]],30,4,[.55,.57,.6])}
 else for(let k=0;k<10;k++){const a=(Math.floor(k/2)*72+(k%2?9:-9))/57.2958,a2=(Math.floor(k/2)*72+(k%2?17:-17))/57.2958,p=[Math.cos(a)*.05,Math.sin(a)*.05,.112],q=[Math.cos(a2)*.197,Math.sin(a2)*.197,.118];B.bar(p,q,.0135,RM,4)}
 revolve(B,[[.07,.095],[.062,.128],[.03,.134]],20,4,RM);revolve(B,[[.03,.134],[.001,.137]],20,4,[.55,.05,.03]);return B}
function caliper(){const B=MB();for(let k=0;k<5;k++){const a=(150-k*15)/57.2958,b=(150-(k+1)*15)/57.2958,r0=.105,r1=.178;B.face([[Math.cos(a)*r0,Math.sin(a)*r0,.062],[Math.cos(b)*r0,Math.sin(b)*r0,.062],[Math.cos(b)*r1,Math.sin(b)*r1,.062],[Math.cos(a)*r1,Math.sin(a)*r1,.062]],K,8,null,[0,0,1])}return B}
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
return{build:(id,fino)=>{FINO=fino||1;try{return(CAR[id]||CAR.onca)()}finally{FINO=1}},has:id=>!!CAR[id],wheel,caliper,interior,steering}})();

const World=(()=>{
const clamp=(v,a,b)=>v<a?a:v>b?b:v,smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
function build(T,quality){
const th=T.theme,noise=vnoise(77),HW=T.HW;
const P=(i,d,y)=>{i=T.wrap(i);return[T.px[i]+T.nx[i]*d,T.z[i]+y,-(T.py[i]+T.ny[i]*d)]};
const up=i=>{i=T.wrap(i);return V3.norm([-T.slope[i]*T.tx[i],1,T.slope[i]*T.ty[i]])};
const inward=(i,s)=>{i=T.wrap(i);return[-T.nx[i]*s,0,T.ny[i]*s]};
const sparse=[];for(let i=0;i<T.N;i+=12)sparse.push(i);
/* altura do chão em (x, y) do plano da física: acompanha a pista e se mistura com os morros */
function ground(x,y){let bi=T.find(x,y,64),bd;
 if(bi<0){bd=1e18;for(const i of sparse){const e=(T.px[i]-x)**2+(T.py[i]-y)**2;if(e<bd){bd=e;bi=i}}}
 const dx=x-T.px[bi],dy=y-T.py[bi],d=Math.hypot(dx,dy),zn=T.zAt(bi,dx*T.tx[bi]+dy*T.ty[bi]);
 if(d<=HW+15)return{y:zn,d,hill:0};
 let sw=0,sz=0;for(const i of sparse){const q=(T.px[i]-x)**2+(T.py[i]-y)**2+220,w=1/(q*Math.sqrt(q));sw+=w;sz+=w*T.z[i]}
 const base=zn+(sz/sw-zn)*smooth(HW+15,HW+55,d),hill=smooth(80,390,d)*(4+60*fbm(noise,x/210+9,-y/210+3,256,4)**1.7)*th.hills;
 return{y:base+hill,d,hill}}
const[bx0,bx1,by0,by1]=T.box,rz0=-by1,rz1=-by0;
/* terreno: malha fina junto à pista, cada vez mais larga ao longe */
const cell=Math.max(quality>0?4.5:6,Math.max(bx1-bx0,by1-by0)/(quality>0?250:190));
const axis=(lo,hi)=>{const a=[];for(let v=lo-50;v<=hi+50+cell;v+=cell)a.push(v);let s=cell,v=a[0];while(v>lo-1100){s=Math.min(90,s*1.25);v-=s;a.unshift(v)}s=cell;v=a[a.length-1];while(v<hi+1100){s=Math.min(90,s*1.25);v+=s;a.push(v)}return a};
const G=MB(),X=axis(bx0,bx1),Z=axis(rz0,rz1),NX=X.length,NZ=Z.length,hs=new Float32Array(NX*NZ),tint=new Float32Array(NX*NZ);
for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const g=ground(X[i],-Z[j]);hs[j*NX+i]=g.y-(g.d<HW+1.5?.14:.085);tint[j*NX+i]=Math.min(1,g.hill/18)}
const H=(i,j)=>hs[clamp(j,0,NZ-1)*NX+clamp(i,0,NX-1)];
for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const a=Math.min(NX-1,i+1),b=Math.max(0,i-1),c=Math.min(NZ-1,j+1),d=Math.max(0,j-1),n=V3.norm([-(H(a,j)-H(b,j))/(X[a]-X[b]),1,-(H(i,c)-H(i,d))/(Z[c]-Z[d])]),f=tint[j*NX+i];G.v([X[i],H(i,j),Z[j]],n,[0,0],[1-.55*f,1-.4*f,1-.35*f],2)}
for(let j=0;j<NZ-1;j++)for(let i=0;i<NX-1;i++){const a=j*NX+i;G.quad(a,a+NX,a+NX+1,a+1)}
/* asfalto com marca de borracha no traçado */
const R=MB(),prof=T.profile(11,9,80),M=14;
for(let i=0;i<=T.N;i++){const k=T.wrap(i),braking=Math.min(1,Math.max(0,(prof[T.wrap(k-6)]-prof[T.wrap(k+6)])/5)),n=up(k);
 for(let j=0;j<=M;j++){const d=-HW+2*HW*j/M,r=Math.exp(-(((d-T.line[k])/1.5)**2))*(.25+.28*braking),v=1.02-r;R.v(P(k,d,0),n,[d,i*T.ds],[v,v,v],1)}}
/* estrada de terra: mesmas fileiras com cascalho batido; o rastro dos carros fica mais escuro */
const OD=(T.N+1)*(M+1);
if(T.rali)for(let i=0;i<=T.N;i++){const k=T.wrap(i),n=up(k);
 for(let j=0;j<=M;j++){const d=-HW+2*HW*j/M,r=Math.exp(-(((Math.abs(d)-1)/.7)**2))*.22,v=1-r;R.v(P(k,d,0),n,[d,i*T.ds],[1.08*v,.9*v,.7*v],4)}}
for(let i=0;i<T.N;i++)for(let j=0;j<M;j++){const a=(T.rali&&T.dirt[i]?OD:0)+i*(M+1)+j;R.quad(a,a+1,a+M+2,a+M+1)}
/* zebras, brita, muros */
const K=MB(),S=MB(),W=[.7,.7,.7],GR=[.3,.32,.35];
for(let i=0;i<T.N;i++){const j=i+1,s0=i*T.ds,s1=j*T.ds,n0=up(i);
 for(const side of[1,-1]){
  if(T.kerb[i]&&T.kerb[T.wrap(j)]){const a=HW*side,m=(HW+T.KW*.65)*side,b=(HW+T.KW)*side;
   K.face([P(i,a,.006),P(j,a,.006),P(j,m,.05),P(i,m,.05)],W,3,[[0,s0],[0,s1],[1,s1],[1,s0]],n0);K.face([P(i,m,.05),P(j,m,.05),P(j,b,-.02),P(i,b,-.02)],W,3,[[0,s0],[0,s1],[1,s1],[1,s0]],n0)}
  const Wd=side>0?T.wl:T.wr;
  if(T.gravel[i]===side&&T.gravel[T.wrap(j)]===side){const a=(HW+2.4)*side,b0=Wd[i]-.3,b1=Wd[T.wrap(j)]-.3;if(b0>HW+3&&b1>HW+3)K.face([P(i,a,-.012),P(j,a,-.012),P(j,b1*side,-.012),P(i,b0*side,-.012)],[1,1,1],4,null,n0)}
  const w0=Wd[i]*side,w1=Wd[T.wrap(j)]*side,n=inward(i,side),tyre=T.gravel[i]===side,col=tyre?((i>>1)%2?[.55,.03,.02]:[.68,.68,.66]):GR;
  S.face([P(i,w0,-.4),P(j,w1,-.4),P(j,w1,.95),P(i,w0,.95)],col,5,[[0,-.4],[1,-.4],[1,.95],[0,.95]],n);
  S.face([P(i,w0,.95),P(j,w1,.95),P(j,w1+.3*side,.95),P(i,w0+.3*side,.95)],tyre?[.04,.04,.04]:[.2,.21,.23],0,null,[0,1,0]);
  if(i%4===0){const q=P(i,w0+.45*side,0);const tall=!tyre&&Math.abs(T.curv[i])<.003;S.box(q[0],q[1]+(tall?1.6:.55),q[2],.14,tall?3.2:1.1,.14,[.12,.13,.14],0);
   if(tall){const q2=P(i+4,(Wd[T.wrap(i+4)]+.45)*side,0);for(const y of[1.7,2.45,3.15])S.bar([q[0],q[1]+y,q[2]],[q2[0],q2[1]+y,q2[2]],.018,[.14,.15,.17],0)}}
 }}
/* faixas publicitárias nos muros */
let ad=0;for(let i=10;i<T.N-14;i+=23){let straight=true;for(let k=0;k<7;k++)if(Math.abs(T.curv[T.wrap(i+k)])>.006)straight=false;if(!straight)continue;
 const side=ad%2?1:-1,Wd=side>0?T.wl:T.wr,[u0,v0,u1,v1]=Tex.cell(ad%10),a=side>0?i:i+5,b=side>0?i+5:i,da=(Wd[T.wrap(a)]-.09)*side,db=(Wd[T.wrap(b)]-.09)*side;
 S.face([P(a,da,.06),P(b,db,.06),P(b,db,1.22),P(a,da,1.22)],[1,1,1],6,[[u0,v1],[u1,v1],[u1,v0],[u0,v0]],inward(i,side));ad++}
/* placas de distância de frenagem */
for(let i=0;i<T.N;i++){if(!(prof[i]<42&&prof[i]<=prof[T.wrap(i-1)]&&prof[i]<prof[T.wrap(i+1)]))continue;let t=i,g=0;while(Math.abs(T.curv[T.wrap(t)])>.006&&g++<120)t--;
 [150,100,50].forEach((m,k)=>{const j=T.wrap(t-Math.round(m/T.ds));if(Math.abs(T.curv[j])>.008)return;const side=T.curv[T.wrap(i)]>0?-1:1,Wd=side>0?T.wl:T.wr,d=(Math.min(Wd[j]-1,HW+3.4))*side,[u0,v0,u1,v1]=Tex.board(k);
 S.face([P(j,d+.8,.45),P(j,d-.8,.45),P(j,d-.8,1.65),P(j,d+.8,1.65)],[1,1,1],6,[[u0,v1],[u1,v1],[u1,v0],[u0,v0]],[-T.tx[j],0,T.ty[j]]);const q=P(j,d,0);S.box(q[0]+T.tx[j]*.06,q[1]+.25,q[2]-T.ty[j]*.06,.1,.5,.1,[.1,.1,.1],0)})}
/* ---- construções junto à reta principal, cada módulo alinhado ao seu trecho ---- */
const used=[];
const frame=(u,side)=>{const i=T.wrap(Math.round(u/T.ds));return{i,side,o:P(i,0,0),f:[T.tx[i],0,-T.ty[i]],s:[T.nx[i]*side,0,-T.ny[i]*side]}};
const at=(F,du,d,y)=>[F.o[0]+F.f[0]*du+F.s[0]*d,F.o[1]+y+T.slope[F.i]*du,F.o[2]+F.f[2]*du+F.s[2]*d];
const fits=(F,hl,d0,d1)=>{for(let du=-hl;du<=hl+.1;du+=hl/2){if(Math.abs(T.curv[T.wrap(F.i+Math.round(du/T.ds))])>.0065)return false;for(const d of[d0,(d0+d1)/2,d1]){const p=at(F,du,d,0),x=p[0],y=-p[2];
 if(T.find(x,y,HW+12,Math.round((hl+30)/T.ds),F.i)>=0)return false;if(T.find(x,y,HW+7.5)>=0)return false;if(used.some(q=>(q[0]-x)**2+(q[1]-y)**2<q[2]*q[2]))return false}}return true};
const mark=(F,hl,d,r)=>{for(let du=-hl;du<=hl;du+=r){const p=at(F,du,d,0);used.push([p[0],-p[2],r*.75])}};
const box=(F,du,d,y,lu,ly,ld,c,m=0)=>S.obox(at(F,du,d,y),V3.mul(F.f,lu/2),[0,ly/2,0],V3.mul(F.s,ld/2),c,m);
/* quadro voltado para quem está na pista */
const sign=(F,du,d,y,w,h,cellId)=>{const c=at(F,du,d,y),r=V3.norm(V3.cross(F.s,[0,1,0])),[u0,v0,u1,v1]=Tex.cell(cellId),q=(a,b)=>[c[0]+r[0]*a,c[1]+b,c[2]+r[2]*a];
 S.face([q(-w/2,0),q(w/2,0),q(w/2,h),q(-w/2,h)],[1,1,1],6,[[u0,v1],[u1,v1],[u1,v0],[u0,v0]],V3.mul(F.s,-1))};
const near=HW+16.7,count=side=>{let n=0;for(let u=-130;u<130;u+=13)if(fits(frame(u+6.5,side),6.5,near-1,near+13))n++;return n};
const pit=count(1)>=count(-1)?1:-1;
let k=0;for(let u=-130;u<130;u+=13,k++){const F=frame(u+6.5,pit),o=near-22.9;if(!fits(F,6.5,near-1,near+13))continue;
 box(F,0,29+o,3,13.2,6,12,[.55,.56,.55]);box(F,0,22.9+o,1.7,10.4,3.4,.2,k%5===2?[.5,.04,.02]:[.015,.016,.02]);box(F,-6,22.8+o,2,1,4,.5,[.12,.35,.14]);
 box(F,0,22.92+o,4.9,11.6,1.5,.12,[.03,.05,.07],9);box(F,0,27.5+o,6.2,13.4,.35,17,[.1,.1,.11]);box(F,0,21.6+o,3.8,13.2,.2,2.8,[.65,.66,.62]);
 if(k%4===1){sign(F,0,19.2+o,6.4,12.4,3.2,[1,0,3,9,2][(k>>2)%5]);for(const du of[-5.8,5.8])box(F,du,19.4+o,3.9,.25,5,.25,[.1,.1,.1])}mark(F,6.5,29+o,9)}
for(const u of[150,-150,-200,185]){const F=frame(u,pit);if(!fits(F,6,near+1,near+14))continue;const o=near-22.9;box(F,0,30+o,9,8,18,9,[.5,.52,.5]);box(F,0,30+o,19.5,10,4,11,[.02,.05,.07],9);box(F,0,30+o,22,11,.5,12,[.12,.35,.14]);mark(F,5,30+o,9);break}
const std=HW+11.3;
for(const u of[-105,-37,31,99,167,-173]){const F=frame(u,-pit);if(!fits(F,30,std-.5,std+14))continue;const o=std-17.5;
 const xa=-30,xb=30,q=[at(F,xa,17.5+o,1.5),at(F,xb,17.5+o,1.5),at(F,xb,30+o,8.2),at(F,xa,30+o,8.2)];
 S.face(q,[1,1,1],7,[[0,1],[5,1],[5,0],[0,0]],V3.norm(V3.add(V3.mul(F.s,-6.7),[0,12.5,0])));
 box(F,0,17.4+o,.7,60,1.5,.25,[.14,.38,.17]);box(F,0,30.2+o,4.1,60,8.4,.3,[.35,.36,.37]);
 for(const x of[xa,xb])S.face([at(F,x,17.5+o,0),at(F,x,30+o,0),at(F,x,30+o,8.2),at(F,x,17.5+o,1.5)],[.28,.29,.3],0,null,V3.mul(F.f,x<0?-1:1));
 box(F,0,26+o,11.6,62,.3,12,[.62,.08,.04]);for(let x=xa;x<=xb;x+=15)box(F,x,30.5+o,6,.35,11.4,.35,[.25,.26,.28]);mark(F,30,24+o,11)}
/* pórtico de largada */
{const F=frame(0,1),e=HW+2.4,r=V3.norm(V3.cross(F.f,[0,1,0]));
 for(const d of[-e,e])box(F,0,d,3.5,.55,7,.55,[.08,.085,.09]);box(F,0,0,6.5,.7,1.45,2*e+.4,[.035,.037,.04]);
 for(const[dir,du]of[[1,-.37],[-1,.37]])for(const[from,to,id]of[[-e+.7,-.4,dir>0?0:1],[.4,e-.7,dir>0?1:0]]){const[u0,v0,u1,v1]=Tex.cell(id),q=(a,y)=>{const p=at(F,du,0,y);return[p[0]+r[0]*dir*a,p[1],p[2]+r[2]*dir*a]};
  S.face([q(from,5.9),q(to,5.9),q(to,7.1),q(from,7.1)],[1,1,1],6,[[u0,v1],[u1,v1],[u1,v0],[u0,v0]],V3.mul(F.f,-dir))}
 for(let q=0;q<5;q++){const d=(q-2)*1.05,p=(a,y)=>{const c=at(F,-.31,0,y);return[c[0]+r[0]*(d+a),c[1],c[2]+r[2]*(d+a)]};const c=at(F,-.1,0,5.45);S.obox([c[0]+r[0]*d,c[1],c[2]+r[2]*d],V3.mul(F.f,.2),[0,.31,0],V3.mul(r,.36),[.012,.012,.014],0);
  S.face([p(-.22,5.28),p(.22,5.28),p(.22,5.64),p(-.22,5.64)],[1,0,0],10,[[q+.5,0],[q+.5,0],[q+.5,0],[q+.5,0]],V3.mul(F.f,-1))}}
const r=rng(1234+T.N);
/* prédios ao longe */
const far=(x,y,min)=>T.find(x,y,min)<0;
if(th.city>0){const want=Math.round(th.city*(quality>0?120:60)),PAL=[[.55,.52,.46],[.4,.42,.46],[.62,.35,.22],[.7,.68,.62],[.24,.3,.36],[.5,.46,.4]];let made=0;
 for(let t=0;t<want*40&&made<want;t++){const x=bx0-330+r()*(bx1-bx0+660),y=by0-330+r()*(by1-by0+660),w=12+r()*20,dp=12+r()*18,clear=Math.max(w,dp)*.8+(th.city>1?30:75);
  if(!far(x,y,clear)||used.some(q=>(q[0]-x)**2+(q[1]-y)**2<(q[2]+26)**2))continue;const g=ground(x,y);if(g.d>420&&r()<.7)continue;
  const h=7+r()**2.2*(g.d>140?52:22),a=r()*.5,u=[Math.cos(a),0,Math.sin(a)],v=[-Math.sin(a),0,Math.cos(a)],c=PAL[Math.floor(r()*PAL.length)],base=g.y-1.5,o=[x,base,-y];
  const C=(i,j,k)=>[o[0]+u[0]*i*w/2+v[0]*j*dp/2,o[1]+k*(h+1.5),o[2]+u[2]*i*w/2+v[2]*j*dp/2];
  for(const[i0,j0,i1,j1,n,len]of[[-1,1,1,1,v,w],[1,1,1,-1,u,dp],[1,-1,-1,-1,V3.mul(v,-1),w],[-1,-1,-1,1,V3.mul(u,-1),dp]])S.face([C(i0,j0,0),C(i1,j1,0),C(i1,j1,1),C(i0,j0,1)],c,11,[[0,0],[len,0],[len,h+1.5],[0,h+1.5]],n);
  S.face([C(-1,-1,1),C(1,-1,1),C(1,1,1),C(-1,1,1)],[.2,.2,.21],0,null,[0,1,0]);used.push([x,y,Math.max(w,dp)*.8]);made++}}
/* postes de iluminação, alternando os lados; acendem à noite */
const lamps={pools:[],heads:[]};
{const step=Math.max(4,Math.round(34/T.ds));let k=0;
 for(let i=Math.round(step/2);i<T.N-step/2;i+=step,k++){for(const side of k%2?[1,-1]:[-1,1]){const wall=(side>0?T.wl:T.wr)[i],base=P(i,(wall+1.1)*side,0),x=base[0],y=-base[2];
  if(T.find(x,y,HW+3)>=0||used.some(q=>(q[0]-x)**2+(q[1]-y)**2<q[2]*q[2]))continue;
  const top=[base[0],base[1]+9.2,base[2]],tip=P(i,(wall-1.4)*side,0);tip[1]=base[1]+9.5;
  S.box(base[0],base[1]+4.4,base[2],.2,9.8,.2,[.16,.17,.19],0);S.bar(top,tip,.07,[.16,.17,.19],0);
  S.obox(tip,[T.tx[i]*.55,0,-T.ty[i]*.55],[0,.11,0],[T.nx[i]*.24,0,-T.ny[i]*.24],[.62,.63,.6],12);
  const pool=P(i,Math.min(HW*.6,wall-2)*side,0);lamps.pools.push([pool[0],pool[2]]);lamps.heads.push([tip[0],tip[1]-.15,tip[2]]);break}}
 /* iluminação extra sobre a largada */
 for(const d of[-1,1]){const p=P(0,d*HW*.5,0);lamps.pools.push([p[0],p[2]])}}
/* árvores */
const TR=MB(),n=vnoise(91),want=Math.round((quality>1?2600:quality>0?1700:850)*th.trees);let made=0;
for(let t=0;t<60000&&made<want;t++){const x=bx0-300+r()*(bx1-bx0+600),y=by0-300+r()*(by1-by0+600),i=T.find(x,y,40);
 if(i>=0){const dd=Math.hypot(T.px[i]-x,T.py[i]-y);if(dd<Math.max(T.wl[i],T.wr[i])+7)continue}
 if(used.some(q=>(q[0]-x)**2+(q[1]-y)**2<(q[2]+3)**2))continue;
 const g=ground(x,y),dens=fbm(n,x/90,-y/90,256,3);if(dens<(g.d<70?.47:.4)&&r()>.07)continue;
 const kind=r()<th.palm?2:fbm(n,x/150+30,-y/150,256,2)<.3+th.pine*.45?0:1,h=kind===2?6.5+r()*5:5+r()*7,w=h*(kind===2?.72:.62+r()*.2),u0=kind/3,tn=.7+r()*.55,c=[tn*(.9+r()*.3),tn,tn*(.8+r()*.2)],a=r()*3.14,yy=g.y-.3,z=-y;
 for(const q of[a,a+1.5708]){const dx=Math.cos(q)*w/2,dz=Math.sin(q)*w/2;TR.face([[x-dx,yy,z-dz],[x+dx,yy,z+dz],[x+dx,yy+h,z+dz],[x-dx,yy+h,z-dz]],c,0,[[u0+.002,.998],[u0+.331,.998],[u0+.331,.002],[u0+.002,.002]],[0,1,0])}made++}
return{ground:G,road:R,kerbs:K,props:S,trees:TR,lamps}}
return{build}})();
