/* ===== Renderizador ===== */
const lin=h=>[1,3,5].map(i=>Math.pow(parseInt(h.slice(i,i+2),16)/255,2.2));
const SKIES={
tarde:{name:'Fim de tarde',az:2.42,el:.27,sun:[3.5,2.1,1.08],top:[.075,.17,.42],hor:[.78,.5,.34],ambS:[.30,.36,.55],ambG:[.14,.10,.07],fog:.00085,exp:1.0,cloud:.18},
dia:{name:'Meio-dia',az:.9,el:.92,sun:[2.45,2.3,2.08],top:[.07,.22,.6],hor:[.55,.7,.88],ambS:[.42,.55,.82],ambG:[.16,.16,.11],fog:.00062,exp:.8,cloud:.08},
nublado:{name:'Nublado',az:1.7,el:.7,sun:[.75,.76,.8],top:[.25,.29,.35],hor:[.52,.55,.59],ambS:[.72,.77,.86],ambG:[.2,.2,.18],fog:.0016,exp:1.05,cloud:.95}};

function Renderer(canvas){
const gl=canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});if(!gl)return null;
const prog=(vs,fs)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error('shader: '+gl.getShaderInfoLog(o));gl.attachShader(p,o)}
gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error('link: '+gl.getProgramInfoLog(p));const U={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const nm=gl.getActiveUniform(p,i).name;U[nm]=gl.getUniformLocation(p,nm)}return{p,U}};
const P={world:prog(VS_MESH,FS_WORLD),tree:prog(VS_MESH,FS_TREE),car:prog(VS_MESH,FS_CAR),sky:prog(VS_SKY,FS_SKY),depth:prog(VS_DEPTH,FS_DEPTH),fx:prog(VS_FX,FS_FX)};
const texNoise=Tex.make(gl,Tex.noise(),{srgb:false,aniso:false});
const T={uNoise:texNoise,uAsph:Tex.make(gl,Tex.asphalt()),uGrass:Tex.make(gl,Tex.grass()),uGravel:Tex.make(gl,Tex.gravel()),uCrowd:Tex.make(gl,Tex.crowd()),uAtlas:Tex.make(gl,Tex.atlas(),{repeat:false}),uTree:Tex.make(gl,Tex.trees(),{repeat:false,aniso:false})};
const UNITS={uNoise:0,uAsph:1,uGrass:2,uGravel:3,uCrowd:4,uAtlas:5,uTree:6,uShadow:7};
for(const k in T){gl.activeTexture(gl.TEXTURE0+UNITS[k]);gl.bindTexture(gl.TEXTURE_2D,T[k])}
/* mapa de sombras */
let smSize=0,smTex=null,smFB=null;
function shadowSize(n){if(n===smSize)return;smSize=n;if(smTex){gl.deleteTexture(smTex);gl.deleteFramebuffer(smFB)}const s=n||1;
smTex=gl.createTexture();gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,smTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,s,s,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL]])gl.texParameteri(gl.TEXTURE_2D,k,v);
smFB=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,smFB);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,smTex,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
shadowSize(2048);
const M={};{const c=CarModel;for(const k of['body','cabin','wing','wheel','caliper','interior','steering'])M[k]=c[k]().build(gl)}
let worldQ=-1;
function buildWorld(track,q){if(q===worldQ)return;worldQ=q;const W=World.build(track,q);for(const k in W){if(M[k]){gl.deleteVertexArray(M[k].vao);M[k].buffers.forEach(b=>gl.deleteBuffer(b))}M[k]=W[k].build(gl)}}
/* geometria dinâmica: fumaça, marcas de pneu e sombra de contato */
function dyn(maxQuads){const vao=gl.createVertexArray(),vb=gl.createBuffer(),ib=gl.createBuffer(),data=new Float32Array(maxQuads*36),idx=new Uint16Array(maxQuads*6);
for(let i=0;i<maxQuads;i++)idx.set([0,1,2,0,2,3].map(k=>k+i*4),i*6);
gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);let o=0;[3,2,4].forEach((s,i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,s,gl.FLOAT,false,36,o);o+=s*4});
gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,idx,gl.STATIC_DRAW);gl.bindVertexArray(null);return{vao,vb,data,max:maxQuads}}
const UV=[[0,0],[1,0],[1,1],[0,1]];
function putQuad(D,i,pts,rgb,alpha){for(let k=0;k<4;k++){const o=i*36+k*9,p=pts[k];D.data.set([p[0],p[1],p[2],UV[k][0],UV[k][1],rgb[0],rgb[1],rgb[2],Array.isArray(alpha)?alpha[k]:alpha],o)}}
const skid=dyn(2600),blob=dyn(12),smoke=dyn(360);let skidHead=0,skidCount=0;const skidLast=new Map();
const parts=[];
const fx={
skid(key,x,z,a){const prev=skidLast.get(key);if(a<=0){skidLast.delete(key);return}
 if(!prev){skidLast.set(key,{x,z,a:0});return}const dx=x-prev.x,dz=z-prev.z,l=Math.hypot(dx,dz);if(l<.28)return;if(l>3){skidLast.set(key,{x,z,a});return}
 const nx=-dz/l*.13,nz=dx/l*.13,lx=prev.nx??nx,lz=prev.nz??nz;
 putQuad(skid,skidHead,[[prev.x+lx,.012,prev.z+lz],[prev.x-lx,.012,prev.z-lz],[x-nx,.012,z-nz],[x+nx,.012,z+nz]],[0,0,0],[prev.a,prev.a,a,a]);
 /* uv.x atravessa a marca */
 const d=skid.data,o=skidHead*36;[[0,0],[1,0],[1,1],[0,1]].forEach((u,k)=>{d[o+k*9+3]=u[0];d[o+k*9+4]=u[1]});
 gl.bindBuffer(gl.ARRAY_BUFFER,skid.vb);gl.bufferSubData(gl.ARRAY_BUFFER,o*4,d,o,36);
 skidHead=(skidHead+1)%skid.max;skidCount=Math.min(skid.max,skidCount+1);skidLast.set(key,{x,z,a,nx,nz})},
puff(p,v,color,size,life,alpha){if(parts.length>=smoke.max)parts.shift();parts.push({p,v,color,size,life,t:0,alpha,seed:Math.random()})},
clear(){skidHead=skidCount=0;skidLast.clear();parts.length=0},
update(dt){for(let i=parts.length-1;i>=0;i--){const q=parts[i];q.t+=dt;if(q.t>q.life){parts.splice(i,1);continue}const k=Math.exp(-dt*1.6);q.v[0]*=k;q.v[2]*=k;q.v[1]=q.v[1]*k+dt*.5;for(let a=0;a<3;a++)q.p[a]+=q.v[a]*dt}}};

let curSky=null;
function frameUniforms(pr,F){const U=pr.U,S=curSky;gl.useProgram(pr.p);
for(const k in UNITS)if(U[k]!==undefined)gl.uniform1i(U[k],UNITS[k]);
const f=(n,v)=>{if(U[n]===undefined)return;v.length===3?gl.uniform3fv(U[n],v):gl.uniform1f(U[n],v)},s=(n,v)=>{if(U[n]!==undefined)gl.uniform1f(U[n],v)};
f('uSun',S.dir);f('uSunCol',S.sun);f('uSkyTop',S.top);f('uSkyHor',S.hor);f('uAmbSky',S.ambS);f('uAmbGnd',S.ambG);f('uCam',F.eye);
s('uFog',S.fog);s('uExp',S.exp);s('uCloud',S.cloud);s('uShadowOn',F.shadows?1:0);s('uTexel',1/Math.max(1,smSize));s('uTime',F.time);
if(U.uSM)gl.uniformMatrix4fv(U.uSM,false,F.SM);if(U.uVP)gl.uniformMatrix4fv(U.uVP,false,F.VP)}
const ID=M4.id();
const draw=(pr,mesh,model)=>{if(pr.U.uM)gl.uniformMatrix4fv(pr.U.uM,false,model||ID);gl.bindVertexArray(mesh.vao);gl.drawElements(gl.TRIANGLES,mesh.count,gl.UNSIGNED_INT,0)};
/* matrizes do carro: corpo (com rolagem e mergulho) e rodas */
function carMats(c){const base=M4.chain(M4.tr(c.x,0,-c.y),M4.ry(c.h));
const body=M4.chain(base,M4.tr(0,.42+c.heave,0),M4.rz(c.pitch),M4.rx(c.roll),M4.tr(0,-.42,0));
const wheels=[0,1,2,3].map(k=>{const front=k<2,left=k%2===0,pos=M4.tr(front?1.22:-1.33,.32,left?-.79:.79),yaw=M4.ry(front?c.steer:0);
 return{tyre:M4.chain(base,pos,yaw,M4.rz(-c.spin[k]),left?M4.ry(Math.PI):ID),cal:M4.chain(base,pos,yaw,left?M4.tr(0,0,-.02):M4.tr(0,0,.02),left?M4.sc(1,1,-1):ID)}});return{base,body,wheels}}
function drawCar(pr,c,m,opt={}){const U=pr.U,car=U.uPaint!==undefined;
if(car){gl.uniform3fv(U.uPaint,lin(c.paint));gl.uniform3fv(U.uStripe,lin(c.stripe||'#e9e4d4'));gl.uniform1f(U.uBrake,c.brake||0);gl.uniform1f(U.uClip,-100)}
if(opt.cockpit){gl.uniform1f(U.uClip,.8);draw(pr,M.body,m.body);gl.uniform1f(U.uClip,-100);draw(pr,M.interior,m.body);draw(pr,M.steering,M4.chain(m.body,M4.tr(.30,.825,-.36),M4.rz(-.33),M4.rx(Math.max(-2.4,Math.min(2.4,-c.steer*5)))));return}
if(!opt.noBody){draw(pr,M.body,m.body);draw(pr,M.cabin,m.body);const k=.45+(c.wing??5)*.075;draw(pr,M.wing,M4.chain(m.body,M4.tr(-2.04,1.14,0),M4.sc(k,1,1),M4.tr(2.04,-1.14,0)))}
for(const w of m.wheels){draw(pr,M.wheel,w.tyre);if(!opt.noCal)draw(pr,M.caliper,w.cal)}}

function render(F){
const S=SKIES[F.sky];const ce=Math.cos(S.el);curSky={...S,dir:[Math.cos(S.az)*ce,Math.sin(S.el),Math.sin(S.az)*ce]};
shadowSize(F.shadowRes);F.shadows=F.shadowRes>0;
const W=canvas.width,H=canvas.height,cam=F.cam,aspect=W/H;
const fwd=V3.norm(V3.sub(cam.at,cam.eye)),right=V3.norm(V3.cross(fwd,cam.up)),up=V3.cross(right,fwd);
const view=M4.view(cam.eye,fwd,cam.up),proj=M4.persp(cam.fov,aspect,.4,3200),lift=cam.lift||0;proj[9]=-lift;
F.eye=cam.eye;F.VP=M4.mul(proj,view);
/* matriz da luz, presa à grade de texels para as sombras não tremerem */
const R=F.shadowRes>1500?48:38,sd=curSky.dir,lf=V3.mul(sd,-1),lr=V3.norm(V3.cross(lf,[0,1,0])),lu=V3.cross(lr,lf);
let c=V3.add(F.focus,V3.mul(V3.norm([fwd[0],0,fwd[2]]),R*.55));{const tx=2*R/Math.max(1,smSize),a=V3.dot(c,lr),b=V3.dot(c,lu);c=V3.add(c,V3.add(V3.mul(lr,Math.round(a/tx)*tx-a),V3.mul(lu,Math.round(b/tx)*tx-b)))}
F.SM=M4.mul(M4.ortho(R,R,1,260),M4.view(V3.add(c,V3.mul(sd,130)),lf,[0,1,0]));
const mats=F.cars.map(carMats);
gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.depthMask(true);
if(F.shadows){gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,null);gl.bindFramebuffer(gl.FRAMEBUFFER,smFB);gl.viewport(0,0,smSize,smSize);gl.clear(gl.DEPTH_BUFFER_BIT);
 gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.6,3);const d=P.depth;gl.useProgram(d.p);gl.uniformMatrix4fv(d.U.uVP,false,F.SM);gl.uniform1i(d.U.uTree,6);gl.uniform1f(d.U.uAlpha,0);
 draw(d,M.props);F.cars.forEach((car,i)=>{if(!car.ghost)drawCar(d,car,mats[i],{noCal:true})});gl.uniform1f(d.U.uAlpha,1);draw(d,M.trees);gl.disable(gl.POLYGON_OFFSET_FILL)}
gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,smTex);
gl.viewport(0,0,W,H);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
const w=P.world;frameUniforms(w,F);gl.uniform1f(w.U.uLen,F.trackLen);gl.uniform1f(w.U.uLights,F.lights);gl.uniform1f(w.U.uGreen,F.green);
draw(w,M.props);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(-1,-2);draw(w,M.kerbs);gl.polygonOffset(0,0);draw(w,M.road);gl.polygonOffset(2,6);draw(w,M.ground);gl.disable(gl.POLYGON_OFFSET_FILL);
const cp=P.car;frameUniforms(cp,F);gl.uniform1f(cp.U.uGhost,0);
F.cars.forEach((car,i)=>{if(!car.ghost&&!(car.player&&cam.cockpit))drawCar(cp,car,mats[i])});
frameUniforms(P.tree,F);draw(P.tree,M.trees);
const sk=P.sky;frameUniforms(sk,F);gl.uniform3fv(sk.U.uFwd,fwd);gl.uniform3fv(sk.U.uRight,right);gl.uniform3fv(sk.U.uUp,up);gl.uniform2f(sk.U.uTan,Math.tan(cam.fov/2)*aspect,Math.tan(cam.fov/2));gl.uniform1f(sk.U.uLift,lift);gl.bindVertexArray(null);gl.drawArrays(gl.TRIANGLES,0,3);
/* efeitos translúcidos */
const x=P.fx;frameUniforms(x,F);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(-2,-6);
if(skidCount){gl.uniform1i(x.U.uMode,0);gl.bindVertexArray(skid.vao);gl.drawElements(gl.TRIANGLES,skidCount*6,gl.UNSIGNED_SHORT,0)}
let nb=0;for(const car of F.cars){if(car.ghost||nb>=blob.max)continue;const co=Math.cos(car.h),si=Math.sin(car.h),q=(a,b)=>[car.x+a*co-b*si,.02,-(car.y+a*si+b*co)];putQuad(blob,nb++,[q(-2.55,-1.22),q(2.55,-1.22),q(2.55,1.22),q(-2.55,1.22)],[0,0,0],F.shadows?.62:.78)}
gl.uniform1i(x.U.uMode,1);gl.bindVertexArray(blob.vao);gl.bindBuffer(gl.ARRAY_BUFFER,blob.vb);gl.bufferSubData(gl.ARRAY_BUFFER,0,blob.data,0,nb*36);gl.drawElements(gl.TRIANGLES,nb*6,gl.UNSIGNED_SHORT,0);gl.disable(gl.POLYGON_OFFSET_FILL);
if(parts.length){const sorted=parts.map(q=>[q,(q.p[0]-cam.eye[0])**2+(q.p[2]-cam.eye[2])**2]).sort((a,b)=>b[1]-a[1]);let n=0;for(const[q]of sorted){const k=q.t/q.life,r=q.size*(.45+k*1.9),a=q.alpha*Math.min(1,k*7)*(1-k);const rx=V3.mul(right,r),ry=V3.mul(up,r);
 putQuad(smoke,n++,[V3.sub(V3.sub(q.p,rx),ry),V3.sub(V3.add(q.p,rx),ry),V3.add(V3.add(q.p,rx),ry),V3.add(V3.sub(q.p,rx),ry)],q.color,a)}
 gl.uniform1i(x.U.uMode,2);gl.bindVertexArray(smoke.vao);gl.bindBuffer(gl.ARRAY_BUFFER,smoke.vb);gl.bufferSubData(gl.ARRAY_BUFFER,0,smoke.data,0,n*36);gl.drawElements(gl.TRIANGLES,n*6,gl.UNSIGNED_SHORT,0)}
F.cars.forEach((car,i)=>{if(!car.ghost)return;frameUniforms(cp,F);gl.uniform1f(cp.U.uGhost,1);drawCar(cp,car,mats[i],{noCal:true})});
gl.depthMask(true);gl.disable(gl.BLEND);
/* câmera do piloto: segunda passada com plano próximo curto */
if(cam.cockpit){const i=F.cars.findIndex(q=>q.player);if(i>=0){gl.clear(gl.DEPTH_BUFFER_BIT);const near=M4.persp(cam.fov,aspect,.05,30);near[9]=-lift;F.VP=M4.mul(near,view);frameUniforms(cp,F);gl.uniform1f(cp.U.uGhost,0);drawCar(cp,F.cars[i],mats[i],{cockpit:true})}}
gl.bindVertexArray(null)}
return{gl,render,buildWorld,fx}}
