/* ===== Renderizador ===== */
const lin=h=>[1,3,5].map(i=>Math.pow(parseInt(h.slice(i,i+2),16)/255,2.2));
const SKIES={
tarde:{name:'Fim de tarde',az:2.42,el:.27,sun:[3.5,2.1,1.08],top:[.075,.17,.42],hor:[.78,.5,.34],ambS:[.30,.36,.55],ambG:[.14,.10,.07],fog:.00085,exp:1.0,cloud:.18},
dia:{name:'Meio-dia',foto:{img:'ceu_sol',rot:.4564,el:.836,mul:[1.15,1.15,1.15],hor:[.47,.55,.73],top:[.12,.24,.52],ambS:[.45,.55,.8]},az:.9,el:.92,sun:[2.45,2.3,2.08],top:[.07,.22,.6],hor:[.55,.7,.88],ambS:[.42,.55,.82],ambG:[.16,.16,.11],fog:.00062,exp:.8,cloud:.08},
nublado:{name:'Nublado',foto:{img:'ceu_nublado',rot:.2,mul:[.53,.55,.58],hor:[.38,.39,.41],top:[.8,.82,.86]},az:1.7,el:.7,sun:[.75,.76,.8],top:[.25,.29,.35],hor:[.52,.55,.59],ambS:[.72,.77,.86],ambG:[.2,.2,.18],fog:.0016,exp:1.05,cloud:.95},
noite:{name:'Noite',az:-.62,el:.34,sun:[.1,.135,.22],top:[.0035,.0058,.016],hor:[.021,.027,.047],ambS:[.045,.06,.105],ambG:[.018,.016,.016],fog:.0011,exp:1.12,cloud:0,night:1},
chuva:{name:'Chuva',foto:{img:'ceu_nublado',rot:.65,mul:[.29,.32,.38],hor:[.24,.27,.32],top:[.4,.44,.52]},az:1.7,el:.7,sun:[.4,.43,.5],top:[.13,.15,.19],hor:[.36,.39,.44],ambS:[.58,.64,.75],ambG:[.15,.15,.14],fog:.0034,exp:1.08,cloud:1.0,wet:1}};

function Renderer(canvas,lite){
const gl=canvas.getContext('webgl2',{antialias:!!lite,alpha:false,powerPreference:'high-performance'});if(!gl)return null;
const prog=(vs,fs)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error('shader: '+gl.getShaderInfoLog(o));gl.attachShader(p,o)}
gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error('link: '+gl.getProgramInfoLog(p));const U={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const nm=gl.getActiveUniform(p,i).name;U[nm]=gl.getUniformLocation(p,nm)}return{p,U}};
const P={world:prog(VS_MESH,FS_WORLD),tree:prog(VS_MESH,FS_TREE),car:prog(VS_MESH,FS_CAR),sky:prog(VS_SKY,FS_SKY),depth:prog(VS_DEPTH,FS_DEPTH),fx:prog(VS_FX,FS_FX),down:prog(VS_QUAD,FS_DOWN),up:prog(VS_QUAD,FS_UP),comp:prog(VS_QUAD,FS_COMP),ao:prog(VS_QUAD,FS_AO),aob:prog(VS_QUAD,FS_AOBLUR),rain:prog(VS_QUAD,FS_RAIN)};
const texNoise=Tex.make(gl,Tex.noise(),{srgb:false,aniso:false});
const T={uNoise:texNoise,uAsph:Tex.make(gl,Tex.asphalt()),uGrass:Tex.make(gl,Tex.grass()),uGravel:Tex.make(gl,Tex.gravel()),uCrowd:Tex.make(gl,Tex.crowd()),uAtlas:Tex.make(gl,Tex.atlas(),{repeat:false}),uTree:Tex.make(gl,Tex.trees(),{repeat:false,aniso:false})};
const UNITS={uNoise:0,uAsph:1,uGrass:2,uGravel:3,uCrowd:4,uAtlas:5,uTree:6,uShadow:7,uShadow2:8,uSky:11,uAsphN:12,uGrassN:13,uConc:14,uLamp:15};
for(const k in T){gl.activeTexture(gl.TEXTURE0+UNITS[k]);gl.bindTexture(gl.TEXTURE_2D,T[k])}
/* ---- fotos (texturas e céus HDR do Poly Haven, CC0); até carregarem, vale o desenho feito por código ---- */
for(const k of['uSky','uAsphN','uGrassN','uConc']){gl.activeTexture(gl.TEXTURE0+UNITS[k]);Tex.make(gl,new ImageData(new Uint8ClampedArray([128,128,255,255]),1,1),{srgb:false,aniso:false})}
const photo={ready:false,sky:{}};
const decode=k=>{const viaImg=()=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src='data:image/jpeg;base64,'+ARTE[k]});
 try{return createImageBitmap(new Blob([Uint8Array.from(atob(ARTE[k]),c=>c.charCodeAt(0))],{type:'image/jpeg'}),{premultiplyAlpha:'none',colorSpaceConversion:'none'}).catch(viaImg)}catch(e){return viaImg()}};
const art=(async()=>{const img=await Promise.all(['asfalto','asfalto_n','grama','grama_n','concreto','ceu_sol','ceu_nublado'].map(decode));
 const up=(unit,i,o)=>{gl.activeTexture(gl.TEXTURE0+UNITS[unit]);const t=Tex.make(gl,img[i],o);if(img[i].close)img[i].close();return t};
 photo.sky.ceu_sol=up('uSky',5,{clampT:true,aniso:false});photo.sky.ceu_nublado=up('uSky',6,{clampT:true,aniso:false});
 up('uAsph',0);up('uAsphN',1,{srgb:false});up('uGrass',2);up('uGrassN',3,{srgb:false});up('uConc',4,{srgb:false});
 gl.deleteTexture(T.uAsph);gl.deleteTexture(T.uGrass);photo.ready=true;return true})().catch(e=>{console.warn('fotos não carregadas',e);return false});
/* mapas de sombra: um perto do carro e, no gráfico Alto, outro cobrindo o horizonte */
function depthMap(unit,s){const tex=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,s,s,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL]])gl.texParameteri(gl.TEXTURE_2D,k,v);
const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,tex,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);gl.clear(gl.DEPTH_BUFFER_BIT);gl.bindFramebuffer(gl.FRAMEBUFFER,null);return{tex,fb,size:s}}
let near=null,farMap=null,farAt=null,farSM=M4.id();const dummy=depthMap(8,1);
function shadowSize(n){const s=n||1;if(near&&near.size===s)return;if(near){gl.deleteTexture(near.tex);gl.deleteFramebuffer(near.fb)}near=depthMap(7,s)}
shadowSize(2048);
/* ---- alvos do pós-processamento (HDR com antisserrilhado e brilho) ---- */
let HDR=!!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float')),post=null;
const maxS=HDR?((gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES)||[0])[0]||0):0;
function freePost(){if(!post)return;post.rbs.forEach(r=>gl.deleteRenderbuffer(r));post.fbs.forEach(f=>gl.deleteFramebuffer(f));post.texs.forEach(t=>gl.deleteTexture(t));post=null}
function postTargets(W,H,q){if(!HDR||q<1){freePost();return null}const s=Math.min(q>1?4:2,maxS),key=W+'x'+H+':'+s+':'+(q>2?'u':'');if(post&&post.key===key)return post;freePost();
const o={key,rbs:[],fbs:[],texs:[],mips:[],ok:true},fbo=()=>{const f=gl.createFramebuffer();o.fbs.push(f);gl.bindFramebuffer(gl.FRAMEBUFFER,f);return f},check=()=>{if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)o.ok=false};
o.ms=fbo();for(const[fmt,att]of[[gl.RGBA16F,gl.COLOR_ATTACHMENT0],[gl.DEPTH_COMPONENT24,gl.DEPTH_ATTACHMENT]]){const r=gl.createRenderbuffer();o.rbs.push(r);gl.bindRenderbuffer(gl.RENDERBUFFER,r);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,s,fmt,W,H);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,att,gl.RENDERBUFFER,r)}check();
const target=(w,h)=>{const t=gl.createTexture();o.texs.push(t);gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA16F,w,h);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);const fb=fbo();gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);check();return{t,fb,w,h}};
o.res=target(W,H);for(let i=1;i<=5;i++)o.mips.push(target(Math.max(1,W>>i),Math.max(1,H>>i)));
if(q>2){/* profundidade resolvida (sem MSAA) para a oclusão de ambiente */
 const t=gl.createTexture();o.texs.push(t);gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,W,H);
 for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
 const fb=fbo();gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,t,0);check();o.dep={t,fb,w:W,h:H};
 o.ao=target(Math.max(1,W>>1),Math.max(1,H>>1));o.ao2=target(Math.max(1,W>>1),Math.max(1,H>>1));}gl.bindFramebuffer(gl.FRAMEBUFFER,null);
post=o;if(!o.ok){freePost();HDR=false;return null}return o}
/* ---- malhas ---- */
const shared={wheel:CarModel.wheel().build(gl),caliper:CarModel.caliper().build(gl),interior:CarModel.interior().build(gl),steering:CarModel.steering().build(gl)};
const carCache={},rims={};
const rimOf=st=>st?rims[st]||(rims[st]=CarModel.wheel(st).build(gl)):shared.wheel;
function carMesh(id){if(!Cars.has(id))id='onca';let m=carCache[id];if(m)return m;const c=CarModel.build(id);return carCache[id]={body:c.body.build(gl),cabin:c.cabin.build(gl),wing:c.wing&&c.wing.build(gl),pivot:c.pivot,liv:c.liv,stripe:c.stripe,int:c.int,wheel:c.wheel,clip:c.clip,rim:rimOf(c.rim),spec:Cars.get(id)}}
let world=null,worldKey='';
function buildWorld(track,q){const key=track.id+':'+q;if(key===worldKey)return;worldKey=key;if(world)for(const k in world){gl.deleteVertexArray(world[k].vao);world[k].buffers.forEach(b=>gl.deleteBuffer(b))}
const W=World.build(track,q),L=W.lamps;delete W.lamps;world={};for(const k in W)world[k]=W[k].build(gl);lampMap(L);farAt=null;fx.clear()}
/* luz dos postes assada num mapa visto de cima (uma amostra de textura por pixel, com centenas de lâmpadas) */
let heads=[],lampT=[0,0,0,0],lampTex=null;
function lampMap(L){heads=L.heads;const REACH=27,pad=REACH+6;let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const[x,z]of L.pools){x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z)}
 if(!L.pools.length){x0=z0=0;x1=z1=1}x0-=pad;x1+=pad;z0-=pad;z1+=pad;const n=lite?512:1024,cv=document.createElement('canvas');cv.width=cv.height=n;const g=cv.getContext('2d'),sx=n/(x1-x0),sz=n/(z1-z0);
 g.fillStyle='#000';g.fillRect(0,0,n,n);g.globalCompositeOperation='lighter';g.setTransform(sx,0,0,sz,-x0*sx,-z0*sz);
 for(const[x,z]of L.pools){const q=g.createRadialGradient(x,z,0,x,z,REACH);for(const[t,a]of[[0,.5],[.2,.43],[.45,.24],[.7,.09],[1,0]])q.addColorStop(t,`rgba(255,255,255,${a})`);g.fillStyle=q;g.fillRect(x-REACH,z-REACH,2*REACH,2*REACH)}
 gl.activeTexture(gl.TEXTURE0+UNITS.uLamp);if(lampTex)gl.deleteTexture(lampTex);lampTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,lampTex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,cv);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
 lampT=[x0,z0,1/(x1-x0),1/(z1-z0)]}
/* geometria dinâmica: fumaça, marcas de pneu e sombra de contato */
function dyn(maxQuads){const vao=gl.createVertexArray(),vb=gl.createBuffer(),ib=gl.createBuffer(),data=new Float32Array(maxQuads*36),idx=new Uint16Array(maxQuads*6);
for(let i=0;i<maxQuads;i++)idx.set([0,1,2,0,2,3].map(k=>k+i*4),i*6);
gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);let o=0;[3,2,4].forEach((s,i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,s,gl.FLOAT,false,36,o);o+=s*4});
gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,idx,gl.STATIC_DRAW);gl.bindVertexArray(null);return{vao,vb,data,max:maxQuads}}
const UV=[[0,0],[1,0],[1,1],[0,1]];
function putQuad(D,i,pts,rgb,alpha){for(let k=0;k<4;k++){const o=i*36+k*9,p=pts[k];D.data.set([p[0],p[1],p[2],UV[k][0],UV[k][1],rgb[0],rgb[1],rgb[2],Array.isArray(alpha)?alpha[k]:alpha],o)}}
const skid=dyn(2600),blob=dyn(12),smoke=dyn(420),glow=dyn(96);const headP=new Float32Array(24),headF=new Float32Array(18);let skidHead=0,skidCount=0;const skidLast=new Map();
const parts=[];
const fx={
skid(key,x,y,z,a){const prev=skidLast.get(key);if(a<=0){skidLast.delete(key);return}
 if(!prev){skidLast.set(key,{x,y,z,a:0});return}const dx=x-prev.x,dz=z-prev.z,l=Math.hypot(dx,dz);if(l<.28)return;if(l>3){skidLast.set(key,{x,y,z,a});return}
 const nx=-dz/l*.13,nz=dx/l*.13,lx=prev.nx??nx,lz=prev.nz??nz,y0=prev.y+.014,y1=y+.014;
 putQuad(skid,skidHead,[[prev.x+lx,y0,prev.z+lz],[prev.x-lx,y0,prev.z-lz],[x-nx,y1,z-nz],[x+nx,y1,z+nz]],[0,0,0],[prev.a,prev.a,a,a]);
 /* uv.x atravessa a marca */
 const d=skid.data,o=skidHead*36;[[0,0],[1,0],[1,1],[0,1]].forEach((u,k)=>{d[o+k*9+3]=u[0];d[o+k*9+4]=u[1]});
 gl.bindBuffer(gl.ARRAY_BUFFER,skid.vb);gl.bufferSubData(gl.ARRAY_BUFFER,o*4,d,o,36);
 skidHead=(skidHead+1)%skid.max;skidCount=Math.min(skid.max,skidCount+1);skidLast.set(key,{x,y,z,a,nx,nz})},
puff(p,v,color,size,life,alpha){if(parts.length>=smoke.max)parts.shift();parts.push({p,v,color,size,life,t:0,alpha,seed:Math.random()})},
clear(){skidHead=skidCount=0;skidLast.clear();parts.length=0},
update(dt){for(let i=parts.length-1;i>=0;i--){const q=parts[i];q.t+=dt;if(q.t>q.life){parts.splice(i,1);continue}const k=Math.exp(-dt*1.6);q.v[0]*=k;q.v[2]*=k;q.v[1]=q.v[1]*k+dt*.5;for(let a=0;a<3;a++)q.p[a]+=q.v[a]*dt}}};

let curSky=null;
function frameUniforms(pr,F){const U=pr.U,S=curSky;gl.useProgram(pr.p);
for(const k in UNITS)if(U[k]!==undefined)gl.uniform1i(U[k],UNITS[k]);
const f=(n,v)=>{if(U[n]!==undefined)gl.uniform3fv(U[n],v)},s=(n,v)=>{if(U[n]!==undefined)gl.uniform1f(U[n],v)};
f('uSun',S.dir);f('uSunCol',S.sun);f('uSkyTop',S.top);f('uSkyHor',S.hor);f('uAmbSky',S.ambS);f('uAmbGnd',S.ambG);f('uCam',F.eye);
s('uPhoto',photo.ready?1:0);s('uNight',S.night||0);if(S.night){if(U.uLampT)gl.uniform4fv(U.uLampT,lampT);if(U['uHeadP[0]'])gl.uniform4fv(U['uHeadP[0]'],headP);if(U['uHeadF[0]'])gl.uniform3fv(U['uHeadF[0]'],headF)}if(U.uHeadN!==undefined)gl.uniform1i(U.uHeadN,S.night?F.nHead:0);s('uSkyOn',S.skyOn?1:0);s('uSkyRot',S.rot||0);f('uSkyMul',S.mul||[1,1,1]);s('uFog',S.fog);s('uExp',S.exp);s('uCloud',S.cloud);s('uShadowOn',F.shadows?1:0);s('uFarOn',F.far?1:0);s('uTexel',1/Math.max(1,near.size));s('uTime',F.time%600);s('uHDR',F.hdr);s('uUltra',F.quality>2?1:0);s('uWet',S.wet||0);
if(U.uSM)gl.uniformMatrix4fv(U.uSM,false,F.SM);if(U.uSM2)gl.uniformMatrix4fv(U.uSM2,false,farSM);if(U.uVP)gl.uniformMatrix4fv(U.uVP,false,F.VP)}
const ID=M4.id();
const draw=(pr,mesh,model)=>{if(!mesh.count)return;if(pr.U.uM)gl.uniformMatrix4fv(pr.U.uM,false,model||ID);gl.bindVertexArray(mesh.vao);gl.drawElements(gl.TRIANGLES,mesh.count,gl.UNSIGNED_INT,0)};
/* matrizes do carro: corpo (com rolagem, mergulho e curso da suspensão) e rodas */
function carMats(c,m){const S=m.spec;
const base=M4.chain(M4.tr(c.x,c.z,-c.y),M4.ry(c.h),M4.rz(c.rp||0),M4.rx(c.rr||0));
const body=M4.chain(base,M4.tr(0,S.H+c.heave,0),M4.rz(c.pitch),M4.rx(c.roll),M4.tr(0,-S.H,0));
const r=S.R/.32,wheels=[];
for(let k=0;k<4;k++){const front=k<2,left=k%2===0,sc=M4.sc(r,r,S.wheelW[front?0:1]);
 for(const off of(S.dual&&!front?[0,-.37]:[0])){const pos=M4.tr(front?S.A:-S.B,S.R,(left?-1:1)*(S.TW/2+off)),yaw=M4.ry(front?c.steer:0);
  wheels.push({tyre:M4.chain(base,pos,yaw,M4.rz(-c.spin[k]),left?M4.ry(Math.PI):ID,sc),cal:off?null:M4.chain(base,pos,yaw,M4.tr(0,0,left?-.02:.02),left?M4.sc(1,1,-1):ID,sc)})}}
return{base,body,wheels}}
function drawCar(pr,c,m,mt,opt={}){const U=pr.U;
if(U.uPaint!==undefined){gl.uniform3fv(U.uPaint,lin(c.paint));gl.uniform3fv(U.uStripe,lin(c.stripe||'#e9e4d4'));gl.uniform1f(U.uBrake,c.brake||0);gl.uniform1f(U.uClip,-100);gl.uniform4fv(U.uLiv,m.liv);gl.uniform2fv(U.uStripeZ,m.stripe)}
if(opt.cockpit){gl.uniform1f(U.uClip,m.clip);draw(pr,m.body,mt.body);gl.uniform1f(U.uClip,-100);
 if(m.int){const[tx,ty,sy,sz]=m.int;draw(pr,shared.interior,M4.chain(mt.body,M4.tr(tx,ty,0),M4.sc(1,sy,sz)))}else draw(pr,m.cabin,mt.body);
 const[wx,wy,wz,ws]=m.wheel;draw(pr,shared.steering,M4.chain(mt.body,M4.tr(wx,wy,wz),M4.sc(ws,ws,ws),M4.rz(-.33),M4.rx(Math.max(-2.4,Math.min(2.4,-c.steer*5)))));return}
if(!opt.wheelsOnly){draw(pr,m.body,mt.body);draw(pr,m.cabin,mt.body);if(m.wing){const k=.45+(c.wing??5)*.075,[px,py]=m.pivot;draw(pr,m.wing,M4.chain(mt.body,M4.tr(px,py,0),M4.sc(k,1,1),M4.tr(-px,-py,0)))}}
for(const w of mt.wheels){draw(pr,m.rim,w.tyre);if(!opt.noCal&&w.cal)draw(pr,shared.caliper,w.cal)}}
/* matriz da luz presa à grade de texels, para as sombras não tremerem */
function lightMat(center,R,dist,size){const sd=curSky.dir,lf=V3.mul(sd,-1),lr=V3.norm(V3.cross(lf,[0,1,0])),lu=V3.cross(lr,lf);
const tx=2*R/Math.max(1,size),a=V3.dot(center,lr),b=V3.dot(center,lu),c=V3.add(center,V3.add(V3.mul(lr,Math.round(a/tx)*tx-a),V3.mul(lu,Math.round(b/tx)*tx-b)));
return M4.mul(M4.ortho(R,R,1,dist*2),M4.view(V3.add(c,V3.mul(sd,dist)),lf,[0,1,0]))}
function depthPass(map,vp,casters){gl.bindFramebuffer(gl.FRAMEBUFFER,map.fb);gl.viewport(0,0,map.size,map.size);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.6,3);
const d=P.depth;gl.useProgram(d.p);gl.uniformMatrix4fv(d.U.uVP,false,vp);gl.uniform1i(d.U.uTree,6);gl.uniform1f(d.U.uAlpha,0);draw(d,world.props);if(casters)casters(d);gl.useProgram(d.p);gl.uniform1f(d.U.uAlpha,1);draw(d,world.trees);gl.disable(gl.POLYGON_OFFSET_FILL)}

function render(F){
if(!world)return;
const base=SKIES[F.sky]||SKIES.tarde,shot=photo.ready&&base.foto,S=shot?{...base,...base.foto,skyOn:true}:base,ce=Math.cos(S.el);curSky={...S,dir:[Math.cos(S.az)*ce,Math.sin(S.el),Math.sin(S.az)*ce]};
if(shot){gl.activeTexture(gl.TEXTURE0+UNITS.uSky);gl.bindTexture(gl.TEXTURE_2D,photo.sky[S.img])}
shadowSize(F.shadowRes);F.shadows=F.shadowRes>0;
const W=canvas.width,H=canvas.height,cam=F.cam,aspect=W/H,O=postTargets(W,H,F.quality);F.hdr=O?1:0;
const fwd=V3.norm(V3.sub(cam.at,cam.eye)),right=V3.norm(V3.cross(fwd,cam.up)),up=V3.cross(right,fwd);
const view=M4.view(cam.eye,fwd,cam.up),proj=M4.persp(cam.fov,aspect,.4,3200),lift=cam.lift||0;proj[9]=-lift;
F.eye=cam.eye;F.VP=M4.mul(proj,view);
const flat=V3.norm([fwd[0],0,fwd[2]]),R=F.shadowRes>1500?48:38;
F.SM=lightMat(V3.add(F.focus,V3.mul(flat,R*.55)),R,150,near.size);
const cars=F.cars.map(c=>{const m=carMesh(c.m);return{c,m,mt:carMats(c,m)}});
/* faróis que iluminam a cena: o do jogador e os dos carros mais próximos */
F.nHead=0;if(S.night){const d2=q=>q.c.player?-1:(q.c.x-F.focus[0])**2+(-q.c.y-F.focus[2])**2;
 for(const q of cars.filter(q=>!q.c.ghost).sort((a,b)=>d2(a)-d2(b)).slice(0,F.quality>0?6:3)){const b=q.mt.base,a=q.m.spec.len[0]+.12,h=.68,i=F.nHead++;
  headP.set([b[0]*a+b[4]*h+b[12],b[1]*a+b[5]*h+b[13],b[2]*a+b[6]*h+b[14],q.c.player?4.6:3.4],i*4);headF.set([b[0],b[1],b[2]],i*3)}}
gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.depthMask(true);
F.far=F.shadows&&F.quality>1;
if(F.shadows){gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,null);gl.activeTexture(gl.TEXTURE8);gl.bindTexture(gl.TEXTURE_2D,null);
 depthPass(near,F.SM,d=>cars.forEach(q=>{if(!q.c.ghost)drawCar(d,q.c,q.m,q.mt,{noCal:true})}));
 if(F.far){if(!farMap){farMap=depthMap(9,2048);farAt=null}const at=V3.add(F.focus,V3.mul(flat,110));
  if(!farAt||farAt.sky!==F.sky+photo.ready||Math.hypot(at[0]-farAt.p[0],at[2]-farAt.p[2])>38){farAt={p:at,sky:F.sky+photo.ready};farSM=lightMat(at,210,360,farMap.size);gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_2D,null);depthPass(farMap,farSM)}}}
gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,near.tex);gl.activeTexture(gl.TEXTURE8);gl.bindTexture(gl.TEXTURE_2D,F.far?farMap.tex:dummy.tex);
gl.bindFramebuffer(gl.FRAMEBUFFER,O?O.ms:null);gl.viewport(0,0,W,H);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
const w=P.world;frameUniforms(w,F);gl.uniform1f(w.U.uLen,F.trackLen);gl.uniform1f(w.U.uHW,F.trackHW);gl.uniform1f(w.U.uLights,F.lights);gl.uniform1f(w.U.uGreen,F.green);
draw(w,world.props);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(-1,-2);draw(w,world.kerbs);gl.polygonOffset(0,0);draw(w,world.road);gl.polygonOffset(2,6);draw(w,world.ground);gl.disable(gl.POLYGON_OFFSET_FILL);
const cp=P.car;frameUniforms(cp,F);gl.uniform1f(cp.U.uGhost,0);
for(const q of cars){if(q.c.ghost)continue;if(q.c.player&&cam.cockpit){if(!q.m.int)drawCar(cp,q.c,q.m,q.mt,{wheelsOnly:true});continue}drawCar(cp,q.c,q.m,q.mt)}
frameUniforms(P.tree,F);draw(P.tree,world.trees);
const sk=P.sky;frameUniforms(sk,F);gl.uniform3fv(sk.U.uFwd,fwd);gl.uniform3fv(sk.U.uRight,right);gl.uniform3fv(sk.U.uUp,up);gl.uniform2f(sk.U.uTan,Math.tan(cam.fov/2)*aspect,Math.tan(cam.fov/2));gl.uniform1f(sk.U.uLift,lift);gl.bindVertexArray(null);gl.drawArrays(gl.TRIANGLES,0,3);
/* efeitos translúcidos */
const x=P.fx;frameUniforms(x,F);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(-2,-6);
if(skidCount){gl.uniform1i(x.U.uMode,0);gl.bindVertexArray(skid.vao);gl.drawElements(gl.TRIANGLES,skidCount*6,gl.UNSIGNED_SHORT,0)}
let nb=0;for(const{c,m,mt}of cars){if(c.ghost||nb>=blob.max)continue;const s=m.spec,b=mt.base,fr=s.len[0]+.33,re=-(s.len[1]+.33),wd=s.wid+.3,q=(a,z)=>[b[0]*a+b[4]*.022+b[8]*z+b[12],b[1]*a+b[5]*.022+b[9]*z+b[13],b[2]*a+b[6]*.022+b[10]*z+b[14]];putQuad(blob,nb++,[q(re,-wd),q(fr,-wd),q(fr,wd),q(re,wd)],[0,0,0],F.shadows?.62:.78)}
if(nb){gl.uniform1i(x.U.uMode,1);gl.bindVertexArray(blob.vao);gl.bindBuffer(gl.ARRAY_BUFFER,blob.vb);gl.bufferSubData(gl.ARRAY_BUFFER,0,blob.data,0,nb*36);gl.drawElements(gl.TRIANGLES,nb*6,gl.UNSIGNED_SHORT,0)}gl.disable(gl.POLYGON_OFFSET_FILL);
if(parts.length){const sorted=parts.map(q=>[q,(q.p[0]-cam.eye[0])**2+(q.p[2]-cam.eye[2])**2]).sort((a,b)=>b[1]-a[1]);let n=0;for(const[q]of sorted){const k=q.t/q.life,r=q.size*(.45+k*1.9),a=q.alpha*Math.min(1,k*7)*(1-k);const rx=V3.mul(right,r),ry=V3.mul(up,r);
 putQuad(smoke,n++,[V3.sub(V3.sub(q.p,rx),ry),V3.sub(V3.add(q.p,rx),ry),V3.add(V3.add(q.p,rx),ry),V3.add(V3.sub(q.p,rx),ry)],q.color,a)}
 gl.uniform1i(x.U.uMode,2);gl.bindVertexArray(smoke.vao);gl.bindBuffer(gl.ARRAY_BUFFER,smoke.vb);gl.bufferSubData(gl.ARRAY_BUFFER,0,smoke.data,0,n*36);gl.drawElements(gl.TRIANGLES,n*6,gl.UNSIGNED_SHORT,0)}
/* halos de faróis, lanternas e postes (somados à imagem) */
if(S.night){let n=0;const halo=(p,r,rgb,a)=>{if(n>=glow.max||a<.01)return;const rx=V3.mul(right,r),ry=V3.mul(up,r),t=V3.norm(V3.sub(cam.eye,p)),o=V3.add(p,V3.mul(t,.45));putQuad(glow,n++,[V3.sub(V3.sub(o,rx),ry),V3.sub(V3.add(o,rx),ry),V3.add(V3.add(o,rx),ry),V3.add(V3.sub(o,rx),ry)],rgb,a)};
 for(const{c,m,mt}of cars){if(c.ghost||(c.player&&cam.cockpit))continue;const s=m.spec,b=mt.body,at=(a,y,z)=>[b[0]*a+b[4]*y+b[8]*z+b[12],b[1]*a+b[5]*y+b[9]*z+b[13],b[2]*a+b[6]*y+b[10]*z+b[14]],f=[b[0],b[1],b[2]];
  for(const side of[-1,1]){const h=at(s.len[0]+.06,.66,side*s.wid*.64),face=Math.max(0,V3.dot(f,V3.norm(V3.sub(cam.eye,h))));halo(h,.5+face*1.1,[1,.93,.8],face*face*1.7);
   const t=at(-s.len[1]-.06,.8,side*s.wid*.64),back=Math.max(0,-V3.dot(f,V3.norm(V3.sub(cam.eye,t))));halo(t,.32+(c.brake||0)*.18,[1,.04,.015],back*(.3+(c.brake||0)*.7))}}
 for(const p of heads){const d=Math.hypot(p[0]-cam.eye[0],p[2]-cam.eye[2]);if(d<260)halo(p,1.5+d*.006,[1,.86,.62],.8*Math.min(1,(260-d)/70))}
 if(n){gl.uniform1i(x.U.uMode,3);frameUniforms(x,F);gl.uniform1i(x.U.uMode,3);gl.bindVertexArray(glow.vao);gl.bindBuffer(gl.ARRAY_BUFFER,glow.vb);gl.bufferSubData(gl.ARRAY_BUFFER,0,glow.data,0,n*36);gl.drawElements(gl.TRIANGLES,n*6,gl.UNSIGNED_SHORT,0)}}
for(const q of cars){if(!q.c.ghost)continue;frameUniforms(cp,F);gl.uniform1f(cp.U.uGhost,1);drawCar(cp,q.c,q.m,q.mt,{noCal:true})}
gl.depthMask(true);gl.disable(gl.BLEND);
/* câmera do piloto: segunda passada com plano próximo curto */
if(cam.cockpit){const q=cars.find(q=>q.c.player);if(q){gl.clear(gl.DEPTH_BUFFER_BIT);const np=M4.persp(cam.fov,aspect,.05,40);np[9]=-lift;F.VP=M4.mul(np,view);frameUniforms(cp,F);gl.uniform1f(cp.U.uGhost,0);drawCar(cp,q.c,q.m,q.mt,{cockpit:true})}}
gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(null);
if(S.wet){const p=P.rain;gl.useProgram(p.p);gl.uniform1f(p.U.uTime,F.time%600);gl.uniform1f(p.U.uSpeed,F.speed||0);gl.uniform1f(p.U.uAspect,aspect);gl.uniform1f(p.U.uHDR,F.hdr);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.drawArrays(gl.TRIANGLES,0,3);gl.disable(gl.BLEND)}
if(O){gl.bindFramebuffer(gl.READ_FRAMEBUFFER,O.ms);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,O.res.fb);gl.blitFramebuffer(0,0,W,H,0,0,W,H,gl.COLOR_BUFFER_BIT,gl.NEAREST);const aoOn=!!(O.dep&&!cam.cockpit);if(aoOn){gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,O.dep.fb);gl.blitFramebuffer(0,0,W,H,0,0,W,H,gl.DEPTH_BUFFER_BIT,gl.NEAREST)}gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER,[gl.COLOR_ATTACHMENT0,gl.DEPTH_ATTACHMENT]);
 const pass=(pr,fb,vw,vh,tex,sw,sh)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,vw,vh);gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_2D,tex);if(pr.U.uStep)gl.uniform2f(pr.U.uStep,1/sw,1/sh);gl.drawArrays(gl.TRIANGLES,0,3)};
 if(aoOn){const a=P.ao;gl.useProgram(a.p);gl.uniform1i(a.U.uDepth,9);gl.uniform2f(a.U.uTan,Math.tan(cam.fov/2)*aspect,Math.tan(cam.fov/2));gl.uniform2f(a.U.uNF,.4,3200);gl.uniform1f(a.U.uLift,lift);gl.uniform2f(a.U.uRes,O.ao.w,O.ao.h);pass(a,O.ao.fb,O.ao.w,O.ao.h,O.dep.t,W,H);
 gl.useProgram(P.aob.p);gl.uniform1i(P.aob.U.uSrc,9);pass(P.aob,O.ao2.fb,O.ao2.w,O.ao2.h,O.ao.t,O.ao.w,O.ao.h)}
 const m=O.mips;gl.useProgram(P.down.p);gl.uniform1i(P.down.U.uSrc,9);let src=O.res;for(let i=0;i<m.length;i++){gl.uniform1f(P.down.U.uFirst,i?0:1);pass(P.down,m[i].fb,m[i].w,m[i].h,src.t,src.w,src.h);src=m[i]}
 gl.useProgram(P.up.p);gl.uniform1i(P.up.U.uSrc,9);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);for(let i=m.length-1;i>0;i--)pass(P.up,m[i-1].fb,m[i-1].w,m[i-1].h,m[i].t,m[i].w,m[i].h);gl.disable(gl.BLEND);
 gl.useProgram(P.comp.p);gl.uniform1i(P.comp.U.uSrc,9);gl.uniform1i(P.comp.U.uBloom,10);gl.activeTexture(gl.TEXTURE10);gl.bindTexture(gl.TEXTURE_2D,m[0].t);gl.uniform1i(P.comp.U.uAO,16);gl.activeTexture(gl.TEXTURE16);gl.bindTexture(gl.TEXTURE_2D,aoOn?O.ao2.t:null);gl.uniform1f(P.comp.U.uAOOn,aoOn?1:0);gl.uniform1f(P.comp.U.uUltra,F.quality>2?1:0);
 const k=F.blur?Math.max(0,Math.min(1,((F.speed||0)-24)/52)):0;gl.uniform1f(P.comp.U.uBlur,k*(cam.cockpit?.04:.065));gl.uniform2f(P.comp.U.uHole,cam.cockpit?.5:.32,cam.cockpit?.52:0);gl.uniform1f(P.comp.U.uGlow,S.night?.24:.16);pass(P.comp,null,W,H,O.res.t,W,H)}}
return{gl,render,buildWorld,fx,art,get photo(){return photo.ready},get hdr(){return HDR}}}
