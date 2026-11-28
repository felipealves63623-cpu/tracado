/* Exporta os carros do jogo para arquivos 3D que o SolidCraft e outros programas abrem.
   Uso: node ferramentas/exportar3d.js [pasta] [carro ...]   (padrão: 3d/ quati gaviao)
   .obj + .mtl e .stl: milímetros, eixo Z para cima, frente em +X.  .glb: metros, eixo Y para cima. */
const fs=require('fs'),path=require('path');
const ler=n=>fs.readFileSync(path.join(__dirname,'..','src',n),'utf8');
const{Cars,CarModel,MB}=new Function(['gfx.js','cars.js','models.js'].map(ler).join('\n')+';return{Cars,CarModel,MB}')();
const[saida='3d',...pedidos]=process.argv.slice(2),ids=pedidos.length?pedidos:['quati','gaviao'];
fs.mkdirSync(saida,{recursive:true});
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
const NOMES={0:'pintura',1:'vidro',2:'plastico_preto',3:'pneu',4:'metal',5:'farol',6:'lanterna',7:'roda_escura',8:'pinca',9:'detalhe',10:'placa'};
const FIXA={1:[.06,.08,.1],2:[.09,.09,.095],3:[.07,.07,.07],5:[.88,.92,.96],6:[.6,.02,.02],7:[.3,.29,.28],8:[.75,.12,.08],10:[.75,.75,.75]};
const gama=c=>Math.pow(Math.max(0,Math.min(1,c)),1/2.2),lin=c=>Math.pow(c,2.2);
for(const id of ids){const P=Cars.get(id),m=CarModel.build(id,.33),paint=hex(P.set.paint),pecas=[];
 const add=(nome,mb,f=p=>p,g=n=>n)=>{if(!mb)return;const{v,ix}=mb.raw();pecas.push({nome,v,ix,f,g})};
 add('carroceria',m.body);add('cabine',m.cabin);add('aerofolio',m.wing);
 const roda=CarModel.wheel(m.rim),r=P.R/.32;
 for(let k=0;k<4;k++){const frente=k<2,esq=k%2===0,px=frente?P.A:-P.B,pz=(esq?-1:1)*P.TW/2,w=P.wheelW[frente?0:1],s=esq?-1:1;
  add('roda_'+['dianteira_esquerda','dianteira_direita','traseira_esquerda','traseira_direita'][k],roda,p=>[px+p[0]*r*s,P.R+p[1]*r,pz+p[2]*w*s],n=>[n[0]/r*s,n[1]/r,n[2]/w*s])}
 const mats=new Map(),objs=[];
 for(const pc of pecas){const grupos=new Map(),V=i=>{const o=i*12,a=pc.v;const p=pc.f([a[o],a[o+1],a[o+2]]),n=pc.g([a[o+3],a[o+4],a[o+5]]),l=Math.hypot(...n)||1;return{p,n:n.map(x=>x/l),c:[a[o+8],a[o+9],a[o+10]],u:a[o+6],m:a[o+11]}};
  for(let t=0;t<pc.ix.length;t+=3){const q=[V(pc.ix[t]),V(pc.ix[t+1]),V(pc.ix[t+2])];const mid=q[0].m;
   const e1=q[1].p.map((x,i)=>x-q[0].p[i]),e2=q[2].p.map((x,i)=>x-q[0].p[i]),cr=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]];
   if(Math.hypot(...cr)<1e-9)continue;
   /* orienta a face pela normal do modelo */
   if(cr[0]*(q[0].n[0]+q[1].n[0]+q[2].n[0])+cr[1]*(q[0].n[1]+q[1].n[1]+q[2].n[1])+cr[2]*(q[0].n[2]+q[1].n[2]+q[2].n[2])<0)[q[1],q[2]]=[q[2],q[1]];
   let nome=NOMES[mid]||'outro',cor=mid===0?paint:FIXA[mid];
   if(mid===3&&q[0].u>.5&&q[1].u>.5&&q[2].u>.5){nome='faixa_do_pneu';cor=[.82,.68,.12]}
   if(!cor){cor=q[0].c.map(gama).map(x=>Math.round(x*32)/32);nome+='_'+cor.map(x=>Math.round(x*255).toString(16).padStart(2,'0')).join('')}
   if(!mats.has(nome))mats.set(nome,{cor,id:mid});if(!grupos.has(nome))grupos.set(nome,[]);grupos.get(nome).push(q)}
  objs.push({nome:pc.nome,grupos})}
 const cad=p=>[p[0]*1000,-p[2]*1000,p[1]*1000],cadN=n=>[n[0],-n[2],n[1]],f3=x=>+x.toFixed(2);
 /* OBJ */
 let obj=`# ${P.name} (carro original do jogo Traçado). Unidade: mm, Z para cima.\nmtllib ${id}.mtl\n`,nv=1;
 for(const o of objs){obj+=`o ${o.nome}\n`;for(const[nome,tris]of o.grupos){obj+=`g ${o.nome}_${nome}\nusemtl ${nome}\n`;
  for(const q of tris){for(const v of q)obj+=`v ${cad(v.p).map(f3).join(' ')}\nvn ${cadN(v.n).map(x=>+x.toFixed(4)).join(' ')}\n`;obj+=`f ${nv}//${nv} ${nv+1}//${nv+1} ${nv+2}//${nv+2}\n`;nv+=3}}}
 fs.writeFileSync(path.join(saida,id+'.obj'),obj);
 let mtl='';for(const[nome,{cor,id:mi}]of mats)mtl+=`newmtl ${nome}\nKd ${cor.map(x=>x.toFixed(4)).join(' ')}\nKs ${mi===0||mi===1?'0.6 0.6 0.6':'0.1 0.1 0.1'}\nNs ${mi===0||mi===1?200:20}\nd ${mi===1?0.75:1}\n\n`;
 fs.writeFileSync(path.join(saida,id+'.mtl'),mtl);
 /* STL binário */
 const todos=objs.flatMap(o=>[...o.grupos.values()].flat()),stl=Buffer.alloc(84+todos.length*50);stl.write(`${P.name} - Tracado - mm`,0);stl.writeUInt32LE(todos.length,80);
 todos.forEach((q,i)=>{let o=84+i*50;const pts=q.map(v=>cad(v.p)),e1=pts[1].map((x,k)=>x-pts[0][k]),e2=pts[2].map((x,k)=>x-pts[0][k]),n=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]],l=Math.hypot(...n)||1;
  for(const x of[...n.map(x=>x/l),...pts.flat()]){stl.writeFloatLE(x,o);o+=4}});
 fs.writeFileSync(path.join(saida,id+'.stl'),stl);
 /* GLB */
 const partes=[],J={asset:{version:'2.0',generator:'Traçado'},scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],materials:[],accessors:[],bufferViews:[],buffers:[]},mIdx={};let off=0;
 for(const[nome,{cor,id:mi}]of mats){mIdx[nome]=J.materials.length;J.materials.push({name:nome,doubleSided:true,pbrMetallicRoughness:{baseColorFactor:[...cor.map(lin),1],metallicFactor:mi===0?.35:mi===4?.8:0,roughnessFactor:mi===0?.3:mi===1?.08:mi===3?.9:.55},...(mi===5?{emissiveFactor:[.5,.5,.45]}:{})})}
 const view=(arr,target)=>{const b=Buffer.from(arr.buffer);const pad=(4-b.length%4)%4;J.bufferViews.push({buffer:0,byteOffset:off,byteLength:b.length,target});partes.push(b,Buffer.alloc(pad));off+=b.length+pad;return J.bufferViews.length-1};
 for(const o of objs){const prims=[];for(const[nome,tris]of o.grupos){const pos=new Float32Array(tris.length*9),nor=new Float32Array(tris.length*9),mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];
   tris.forEach((q,t)=>q.forEach((v,k)=>{for(let a=0;a<3;a++){const i=t*9+k*3+a;pos[i]=v.p[a];nor[i]=v.n[a];mn[a]=Math.min(mn[a],pos[i]);mx[a]=Math.max(mx[a],pos[i])}}));
   const ap=J.accessors.length;J.accessors.push({bufferView:view(pos,34962),componentType:5126,count:tris.length*3,type:'VEC3',min:mn,max:mx});J.accessors.push({bufferView:view(nor,34962),componentType:5126,count:tris.length*3,type:'VEC3'});
   prims.push({attributes:{POSITION:ap,NORMAL:ap+1},material:mIdx[nome]})}
  J.scenes[0].nodes.push(J.nodes.length);J.nodes.push({name:o.nome,mesh:J.meshes.length});J.meshes.push({name:o.nome,primitives:prims})}
 J.buffers.push({byteLength:off});
 let json=Buffer.from(JSON.stringify(J));json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,0x20)]);const bin=Buffer.concat(partes);
 const cab=(len,tipo)=>{const b=Buffer.alloc(8);b.writeUInt32LE(len,0);b.writeUInt32LE(tipo,4);return b},topo=Buffer.alloc(12);topo.writeUInt32LE(0x46546C67,0);topo.writeUInt32LE(2,4);topo.writeUInt32LE(28+json.length+bin.length,8);
 fs.writeFileSync(path.join(saida,id+'.glb'),Buffer.concat([topo,cab(json.length,0x4E4F534A),json,cab(bin.length,0x004E4942),bin]));
 const todosP=todos.flatMap(q=>q.map(v=>v.p)),dim=[0,2,1].map(a=>(Math.max(...todosP.map(p=>p[a]))-Math.min(...todosP.map(p=>p[a])))*1000);
 console.log(`${P.name}: ${todos.length} triângulos, ${mats.size} materiais, ${dim[0].toFixed(0)} x ${dim[1].toFixed(0)} x ${dim[2].toFixed(0)} mm`)}
