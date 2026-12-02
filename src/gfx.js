/* ===== Base gráfica: matrizes, malhas, texturas procedurais e shaders ===== */
const V3={add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul:(a,s)=>[a[0]*s,a[1]*s,a[2]*s],dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm:a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]}};
const M4={
id:()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),
mul(a,b){const o=new Float32Array(16);for(let c=0;c<16;c+=4)for(let r=0;r<4;r++)o[c+r]=a[r]*b[c]+a[4+r]*b[c+1]+a[8+r]*b[c+2]+a[12+r]*b[c+3];return o},
chain(...m){return m.reduce((a,b)=>M4.mul(a,b))},
tr(x,y,z){const m=M4.id();m[12]=x;m[13]=y;m[14]=z;return m},
sc(x,y,z){const m=M4.id();m[0]=x;m[5]=y;m[10]=z;return m},
rx(a){const m=M4.id(),c=Math.cos(a),s=Math.sin(a);m[5]=c;m[6]=s;m[9]=-s;m[10]=c;return m},
ry(a){const m=M4.id(),c=Math.cos(a),s=Math.sin(a);m[0]=c;m[2]=-s;m[8]=s;m[10]=c;return m},
rz(a){const m=M4.id(),c=Math.cos(a),s=Math.sin(a);m[0]=c;m[1]=s;m[4]=-s;m[5]=c;return m},
persp(f,a,n,r){const t=1/Math.tan(f/2);return new Float32Array([t/a,0,0,0,0,t,0,0,0,0,(r+n)/(n-r),-1,0,0,2*r*n/(n-r),0])},
ortho(w,h,n,f){return new Float32Array([1/w,0,0,0,0,1/h,0,0,0,0,-2/(f-n),0,0,0,-(f+n)/(f-n),1])},
view(e,f,up){const s=V3.norm(V3.cross(f,up)),u=V3.cross(s,f);return new Float32Array([s[0],u[0],-f[0],0,s[1],u[1],-f[1],0,s[2],u[2],-f[2],0,-V3.dot(s,e),-V3.dot(u,e),V3.dot(f,e),1])}};

/* construtor de malhas: posição, normal, uv, cor (linear) e material */
function MB(){const v=[],ix=[];let n=0;const B={
v(p,nr,uv,c,m){v.push(p[0],p[1],p[2],nr[0],nr[1],nr[2],uv[0],uv[1],c[0],c[1],c[2],m);return n++},
tri(a,b,c){ix.push(a,b,c)},quad(a,b,c,d){ix.push(a,b,c,a,c,d)},
face(p,c,m,uv,nr){nr=nr||V3.norm(V3.cross(V3.sub(p[1],p[0]),V3.sub(p[p.length-1],p[0])));uv=uv||[[0,1],[1,1],[1,0],[0,0]];const id=p.map((q,i)=>B.v(q,nr,uv[i%uv.length],c,m));for(let i=2;i<id.length;i++)B.tri(id[0],id[i-1],id[i])},
/* caixa orientada: centro, três semi-eixos */
obox(o,a,b,d,c,m){const P=(i,j,k)=>[o[0]+a[0]*i+b[0]*j+d[0]*k,o[1]+a[1]*i+b[1]*j+d[1]*k,o[2]+a[2]*i+b[2]*j+d[2]*k];
for(const[axis,s]of[[0,1],[0,-1],[1,1],[1,-1],[2,1],[2,-1]]){const q=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,w])=>axis===0?P(s,u,w):axis===1?P(u,s,w):P(u,w,s));B.face(q,c,m,null,V3.norm(V3.mul(axis===0?a:axis===1?b:d,s)))}},
box(x,y,z,sx,sy,sz,c,m){B.obox([x,y,z],[sx/2,0,0],[0,sy/2,0],[0,0,sz/2],c,m)},
bar(p,q,r,c,m){const d=V3.sub(q,p),l=Math.hypot(...d),f=V3.mul(d,1/l);let s=V3.norm(V3.cross(f,Math.abs(f[1])>.9?[1,0,0]:[0,1,0]));const u=V3.cross(s,f);B.obox(V3.mul(V3.add(p,q),.5),V3.mul(d,.5),V3.mul(s,r),V3.mul(u,r),c,m)},
raw:()=>({v,ix}),
build(gl){const vao=gl.createVertexArray();gl.bindVertexArray(vao);const vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.STATIC_DRAW);
let o=0;[3,3,2,3,1].forEach((s,i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,s,gl.FLOAT,false,48,o);o+=s*4});
const ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(ix),gl.STATIC_DRAW);gl.bindVertexArray(null);return{vao,count:ix.length,buffers:[vb,ib]}}};return B}

const rng=seed=>()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
/* ruído de valor periódico */
function vnoise(seed){const r=rng(seed),P=new Float32Array(65536);for(let i=0;i<P.length;i++)P[i]=r();
return(x,y,per=256)=>{const xi=Math.floor(x),yi=Math.floor(y),fx=x-xi,fy=y-yi,m=v=>((v%per)+per)%per,at=(a,b)=>P[(m(b)&255)*256+(m(a)&255)],u=fx*fx*(3-2*fx),w=fy*fy*(3-2*fy);
return at(xi,yi)*(1-u)*(1-w)+at(xi+1,yi)*u*(1-w)+at(xi,yi+1)*(1-u)*w+at(xi+1,yi+1)*u*w}}
const fbm=(n,x,y,per,oct=4)=>{let s=0,a=.5,f=1;for(let i=0;i<oct;i++){s+=a*n(x*f,y*f,per*f);a*=.5;f*=2}return s/(1-Math.pow(.5,oct))};

const Tex={
canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c},
make(gl,src,{srgb=true,repeat=true,aniso=true,clampT=false}={}){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,srgb?gl.SRGB8_ALPHA8:gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,src);gl.generateMipmap(gl.TEXTURE_2D);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,repeat&&!clampT?gl.REPEAT:gl.CLAMP_TO_EDGE);
const e=gl.getExtension('EXT_texture_filter_anisotropic');if(e&&aniso)gl.texParameterf(gl.TEXTURE_2D,e.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(e.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));return t},
pixels(w,h,fn){const d=new ImageData(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const c=fn(x,y),i=(y*w+x)*4;d.data[i]=c[0];d.data[i+1]=c[1];d.data[i+2]=c[2];d.data[i+3]=c.length>3?c[3]:255}return d},
noise(){const a=vnoise(11),b=vnoise(23),c=vnoise(37),d=vnoise(51);return Tex.pixels(256,256,(x,y)=>[fbm(a,x/32,y/32,8,5)*255,fbm(b,x/16,y/16,16,4)*255,fbm(c,x/25.6,y/25.6,10,4)*255,fbm(d,x/4,y/4,64,3)*255])},
asphalt(){const a=vnoise(3),r=rng(9);return Tex.pixels(512,512,(x,y)=>{let v=84+(r()-.5)*18+(fbm(a,x/64,y/64,8,3)-.5)*22;const k=r();if(k>.978)v+=24;else if(k<.025)v-=16;return[v*.98,v,v*1.04]})},
grass(){const a=vnoise(5),b=vnoise(6),r=rng(4);return Tex.pixels(512,512,(x,y)=>{const p=fbm(a,x/51.2,y/51.2,10,3),q=b(x/(512/170),y/(512/73),170),k=(r()-.5)*28;return[62+p*46+q*18+k,98+p*44+q*30+k,30+p*14+q*8+k*.5]})},
gravel(){const a=vnoise(15),r=rng(8);return Tex.pixels(256,256,(x,y)=>{const p=a(x/(256/85),y/(256/85),85),k=(r()-.5)*40;return[150+p*60+k,128+p*54+k,94+p*44+k]})},
crowd(){const c=Tex.canvas(512,256),g=c.getContext('2d'),r=rng(21);g.fillStyle='#2b2f36';g.fillRect(0,0,512,256);
for(let row=0;row<16;row++){g.fillStyle='#454b55';g.fillRect(0,row*16+13,512,3);for(let x=3;x<512;x+=7){if(r()<.18)continue;const h=r()*360;g.fillStyle=`hsl(${h} ${14+r()*38}% ${24+r()*34}%)`;g.fillRect(x+r()*2-1,row*16+5+r()*2,5,9);g.fillStyle=`hsl(25 ${25+r()*25}% ${26+r()*36}%)`;g.beginPath();g.arc(x+2.5,row*16+4+r()*2,2.4,0,7);g.fill()}}
for(let x=0;x<512;x+=128){g.fillStyle='#6a6e74';g.fillRect(x,0,11,256);g.fillStyle='#3a3e44';for(let y=0;y<256;y+=8)g.fillRect(x,y+6,11,2)}return c},
/* faixas publicitárias (marcas inventadas) e placas de frenagem */
atlas(){const c=Tex.canvas(1024,512),g=c.getContext('2d');
const A=[['PQP ZÉ','#0e0f12','#f5f6f8','#e0121d'],['SERRA VERDE','#14532d','#fff','#ffd23f'],['PNEUS IPÊ','#ffd23f','#17120a','#17120a'],['VOO VERDE DRONES','#f4f6ee','#14532d','#6aa84f'],['TURBO CAIPIRA','#b4181f','#fff','#fff'],['ÓLEO JABUTI','#103a6e','#fff','#4fc3f7'],['FREIOS TATU','#222','#ffb100','#ffb100'],['CAFÉ DOS BOXES','#4a2c17','#f6e7cf','#d99a4e'],
['VOLTA RÁPIDA FM','#6b1d6e','#fff','#ff8fd8'],['ECU MINEIRA','#05343a','#6ff2e0','#6ff2e0']];
A.forEach((a,i)=>{const x=(i%2)*512,y=(i>>1)*64;g.fillStyle=a[1];g.fillRect(x,y,512,64);g.fillStyle=a[3];g.beginPath();g.moveTo(x+18,y+52);g.lineTo(x+40,y+12);g.lineTo(x+62,y+12);g.lineTo(x+40,y+52);g.fill();g.fillStyle=a[2];g.font='italic 900 40px system-ui,Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(a[0],x+280,y+34,420)});
['150','100','50'].forEach((t,i)=>{const x=i*128,y=384;g.fillStyle='#f2f2ee';g.fillRect(x,y,128,96);g.strokeStyle='#111';g.lineWidth=7;g.strokeRect(x+5,y+5,118,86);g.fillStyle='#111';g.font='900 58px system-ui,Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(t,x+64,y+52)});return c},
cell:i=>[(i%2)*.5+.002,(i>>1)*.125+.004,(i%2)*.5+.498,(i>>1)*.125+.121],
board:i=>[i*.125,.75,i*.125+.125,.9375],
trees(){const c=Tex.canvas(768,512),g=c.getContext('2d'),r=rng(33);
const blob=(x,y,rx,ry,h,s,l)=>{g.fillStyle=`hsl(${h} ${s}% ${l}%)`;g.beginPath();g.ellipse(x,y,rx,ry,r()*3,0,7);g.fill()};
g.fillStyle='#3b2a1a';g.fillRect(120,400,16,112);g.fillRect(374,330,22,182);
for(let i=0;i<1500;i++){const t=r(),y=30+t*430,w=12+t*108*(.75+.25*Math.sin(t*38)),x=128+(r()*2-1)*w,lit=18+r()*13+(x<128?8:-3)-t*6;blob(x,y,5+r()*9,3+r()*5,100+r()*28,38+r()*18,lit)}
for(let i=0;i<1700;i++){const a=r()*6.283,q=Math.sqrt(r()),cx=384+Math.cos(a)*q*112,cy=200+Math.sin(a)*q*165,lit=20+r()*14+((384-cx)+(200-cy))*.055;blob(cx,cy,5+r()*11,4+r()*8,78+r()*40,40+r()*20,Math.max(9,lit))}
/* palmeira: tronco anelado e folhas caídas */
const T=t=>[640+Math.sin(t*1.9)*16-8*t,512-t*372];
for(let i=0;i<60;i++){const t=i/60,[x,y]=T(t),w=17-t*7;g.fillStyle=`hsl(30 ${18+r()*10}% ${i%2?22:31}%)`;g.fillRect(x-w/2,y-7,w,8)}
const[cx,cy]=T(1);for(let k=0;k<13;k++){const a=-3.14*(k/12)*1.16+.25,L=88+r()*34,dx=Math.cos(a)*L,dy=Math.sin(a)*L*.8,droop=48+r()*46;
 for(let i=1;i<34;i++){const t=i/34,x=cx+dx*t,y=cy+dy*t+droop*t*t,tx=dx,ty=dy+2*droop*t,l=Math.hypot(tx,ty),nx=-ty/l,ny=tx/l,len=(1-t*.75)*30+4,lit=17+r()*15+(k>2&&k<10?6:0);
  g.strokeStyle=`hsl(${92+r()*30} ${42+r()*20}% ${lit}%)`;g.lineWidth=3.6;for(const q of[1,-1]){g.beginPath();g.moveTo(x,y);g.lineTo(x+(nx*q*.8+tx/l*.55)*len,y+(ny*q*.8+ty/l*.55)*len+len*.3);g.stroke()}}}
for(let i=0;i<9;i++)blob(cx+(r()-.5)*22,cy+4+r()*14,6,6,35,45,22);
const d=g.getImageData(0,0,768,512),p=d.data;for(let i=0;i<p.length;i+=4)if(p[i+3]<250){if(p[i+3]<8){p[i]=48;p[i+1]=70;p[i+2]=28}}return d}
};

const GLSL_HEAD=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DShadow;
`;
/* ACES ajustado (Stephen Hill): matrizes de entrada/saída + RRT/ODT; exposição 2.05 casa o brilho do ACES anterior */
const TONEFN=`
vec3 tone(vec3 c){const mat3 mi=mat3(0.59719,0.07600,0.02840,0.35458,0.90834,0.13383,0.04823,0.01566,0.83777),mo=mat3(1.60475,-0.10208,-0.00327,-0.53108,1.10813,-0.07276,-0.07367,-0.00605,1.07602);
c=mi*(max(c,vec3(0.0))*2.05);vec3 a=c*(c+0.0245786)-0.000090537,b=c*(0.983729*c+0.4329510)+0.238081;return clamp(mo*(a/b),0.0,1.0);}
`;
const GLSL_COMMON=TONEFN+`
uniform vec3 uSun,uSunCol,uSkyTop,uSkyHor,uAmbSky,uAmbGnd,uCam;
uniform float uFog,uExp,uCloud,uShadowOn,uFarOn,uTexel,uTime,uHDR,uWet;uniform vec2 uFogX;
uniform sampler2D uNoise;uniform sampler2DShadow uShadow,uShadow2;uniform mat4 uSM,uSM2;
/* ---- noite: mapa de luz dos postes e faróis dos carros ---- */
uniform float uNight;uniform sampler2D uLamp;uniform vec4 uLampT,uHeadP[6];uniform vec3 uHeadF[6];uniform int uHeadN;
const vec3 LAMP=vec3(2.05,1.84,1.5);
float lampAt(vec3 wp){if(uNight<0.5)return 0.0;return textureLod(uLamp,(wp.xz-uLampT.xy)*uLampT.zw,0.0).r;}
vec3 headlights(vec3 wp,vec3 n){vec3 c=vec3(0.0);if(uNight<0.5)return c;
for(int i=0;i<6;i++){if(i>=uHeadN)break;vec3 v=wp-uHeadP[i].xyz,f=uHeadF[i];float a=dot(v,f);if(a<=0.0||a>85.0)continue;
vec3 side=v-f*a;float lat=length(side.xz),spread=1.1+a*0.24,k=exp(-lat*lat/(spread*spread))*smoothstep(0.0,2.5,a)*(1.0-smoothstep(45.0,85.0,a))*(a/(a+2.2))/(1.0+a*a*0.0016);
k*=1.0-smoothstep(0.15,1.5+a*0.03,v.y-f.y*a);float face=clamp(dot(n,-normalize(v))*0.8+0.34,0.0,1.0);c+=vec3(1.0,0.94,0.83)*k*face*uHeadP[i].w;}
return c;}
vec3 nightLight(vec3 wp,vec3 n){return headlights(wp,n)+LAMP*lampAt(wp)*(0.4+0.6*clamp(n.y,0.0,1.0));}
vec3 skyBase(vec3 d){float h=max(d.y,0.0);vec3 c=mix(uSkyHor,uSkyTop,pow(h,0.5));float s=max(dot(d,uSun),0.0);c+=uSunCol*(pow(s,5.0)*0.09+pow(s,60.0)*0.22)*(1.0-uCloud*0.85);return c;}
uniform sampler2D uSky;uniform vec3 uSkyMul;uniform float uSkyOn,uSkyRot;
/* metade de cima de um panorama HDR: t = c/(1+c) */
vec3 skyPhoto(vec3 d,float lod){vec2 q=vec2(atan(d.z,d.x)*0.15915494+uSkyRot,clamp(1.0-asin(clamp(d.y,0.0,1.0))*0.63661977,0.003,0.997));vec3 t=min(textureLod(uSky,q,lod).rgb,vec3(0.985));return t/(1.0-t)*uSkyMul;}
vec3 skyView(vec3 d,float lod){return uSkyOn>0.5?skyPhoto(d,lod):skyBase(d);}
/* neblina: cor do horizonte + in-scattering do sol (Henyey-Greenstein, g=0.7), extinção que cai com a altura */
float hgPhase(float c){const float g=0.7;return (1.0-g*g)/(12.566*pow(1.0+g*g-2.0*g*c,1.5));}
vec3 fogColor(vec3 v){vec3 h=normalize(vec3(v.x,length(v.xz)*0.04,v.z));return skyBase(h)+uSunCol*(hgPhase(dot(h,uSun))*uFogX.x*(1.0-uCloud*0.8));}
vec3 applyFog(vec3 c,vec3 wp){vec3 v=wp-uCam;float d=length(v);float hm=0.5*(uCam.y+wp.y);float f=1.0-exp(-max(d-70.0,0.0)*uFog*(0.4+0.6*exp(-max(hm,0.0)*uFogX.y)));return mix(c,fogColor(v),f);}
vec3 finish(vec3 c){c*=uExp;if(uHDR>0.5)return c;return pow(tone(c),vec3(0.4545));}
/* ---- PBR: GGX, visibilidade Smith (altura correlacionada), Fresnel-Schlick e EnvBRDF analítico (Karis) ---- */
float D_GGX(float nh,float a2){float d=nh*nh*(a2-1.0)+1.0;return a2/(3.14159265*d*d+1e-6);}
float V_Smith(float nl,float nv,float a2){float gv=nl*sqrt(nv*nv*(1.0-a2)+a2),gl=nv*sqrt(nl*nl*(1.0-a2)+a2);return 0.5/(gv+gl+1e-4);}
vec2 envAB(float rough,float nv){vec4 c0=vec4(-1.0,-0.0275,-0.572,0.022),c1=vec4(1.0,0.0425,1.04,-0.04);vec4 r=rough*c0+c1;float a004=min(r.x*r.x,exp2(-9.28*nv))*r.x+r.y;return vec2(-1.04,1.04)*a004+r.zw;}
/* sol como luz direcional: o piso de rugosidade imita o tamanho angular do disco solar */
vec3 sunSpec(vec3 n,vec3 V,float rough,vec3 f0,float sh){float nv=max(dot(n,V),1e-3),nl=max(dot(n,uSun),0.0);vec3 H=normalize(V+uSun);float nh=max(dot(n,H),0.0),vh=max(dot(V,H),0.0),a=max(rough,0.1);a*=a;float a2=a*a;
vec3 F=f0+(1.0-f0)*pow(1.0-vh,5.0);return min(uSunCol*(sh*(1.0-uCloud*0.6)*nl*3.14159265*D_GGX(nh,a2)*V_Smith(nl,nv,a2))*F,vec3(24.0));}
float shadowFar(vec3 wp){if(uFarOn<0.5)return 1.0;vec3 p=(uSM2*vec4(wp,1.0)).xyz*0.5+0.5;if(p.x<0.0||p.x>1.0||p.y<0.0||p.y>1.0||p.z>1.0)return 1.0;float t=0.00035;
float s=textureLod(uShadow2,p+vec3(-t,-t,0.0),0.0)+textureLod(uShadow2,p+vec3(t,t,0.0),0.0);vec2 e=abs(p.xy-0.5)*2.0;return mix(s*0.5,1.0,smoothstep(0.85,1.0,max(e.x,e.y)));}
float shadowAt(vec3 wp){if(uShadowOn<0.5)return 1.0;vec4 q=uSM*vec4(wp,1.0);vec3 p=q.xyz*0.5+0.5;vec2 e=abs(p.xy-0.5)*2.0;float edge=max(e.x,e.y);
if(edge>=1.0||p.z>1.0)return shadowFar(wp);float t=uTexel*0.8;
float s=textureLod(uShadow,p+vec3(-t,-t*0.4,0.0),0.0)+textureLod(uShadow,p+vec3(t*0.4,-t,0.0),0.0)+textureLod(uShadow,p+vec3(t,t*0.4,0.0),0.0)+textureLod(uShadow,p+vec3(-t*0.4,t,0.0),0.0);
if(edge<0.82)return s*0.25;return mix(s*0.25,shadowFar(wp),smoothstep(0.82,1.0,edge));}
`;
const VS_MESH=GLSL_HEAD+`
layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec2 aUV;layout(location=3)in vec3 aC;layout(location=4)in float aM;
uniform mat4 uVP,uM;out vec3 vP,vN,vC,vL,vLN;out vec2 vUV;flat out float vM;
void main(){vec4 w=uM*vec4(aP,1.0);vP=w.xyz;vN=mat3(uM)*aN;vL=aP;vLN=aN;vC=aC;vUV=aUV;vM=aM;gl_Position=uVP*w;}`;
const FS_WORLD=GLSL_HEAD+GLSL_COMMON+`
in vec3 vP,vN,vC;in vec2 vUV;flat in float vM;out vec4 o;
uniform sampler2D uAsph,uGrass,uGravel,uAtlas,uCrowd,uAsphN,uGrassN,uConc;uniform float uLen,uHW,uLights,uGreen,uPhoto;uniform vec3 uDrag;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){int m=int(vM+0.5);vec3 n=normalize(vN),alb=vC,extra=vec3(0.0);float f0=0.0,rough=0.9,ao=1.0;
vec3 px=dFdx(vP),py=dFdy(vP);vec2 gx=px.xz,gy=py.xz,ux=dFdx(vUV),uy=dFdy(vUV),uw=abs(ux)+abs(uy);
/* grão de concreto (média 1) projetado no plano mais voltado para a face */
float grain=1.0;if(uPhoto>0.5&&(m==0||m==5)){vec3 a=abs(vN);vec2 q=vP.xy,qx=px.xy,qy=py.xy;if(a.y>a.x&&a.y>a.z){q=vP.xz;qx=px.xz;qy=py.xz;}else if(a.x>a.z){q=vP.zy;qx=px.zy;qy=py.zy;}grain=0.45+1.1*textureGrad(uConc,q*0.42,qx*0.42,qy*0.42).r;}
#define WT(s,k) textureGrad(s,vP.xz*(k),gx*(k),gy*(k))
#define WO(s,k,q) textureGrad(s,vP.xz*(k)+(q),gx*(k),gy*(k))
if(m==1){vec4 nz=WT(uNoise,0.0042),nf=WT(uNoise,0.031);vec3 at=WT(uAsph,uPhoto>0.5?0.25:0.21).rgb;alb=at*vC*(0.82+0.24*nz.g+0.14*nf.r);float d=vUV.x,s=vUV.y,w=max(uw.x,0.004),e1=uHW-0.44,e0=uHW-0.18;
 float line=smoothstep(-w,w,abs(d)-e1)*smoothstep(-w,w,e0-abs(d));alb=mix(alb,vec3(0.72)*(0.8+2.3*at.g),line);
 bool drag=uDrag.x>0.5;vec3 paint=vec3(0.72)*(0.8+2.3*at.g);f0=0.04;rough=mix(0.86,0.6,line);
 if(!drag){if(s<1.4&&abs(d)<e1){float k=mod(floor(s/0.7)+floor((d+uHW+0.1)/0.7),2.0);alb=mix(vec3(0.02),vec3(0.75),k);}
  float back=uLen-s;if(back>5.0&&back<69.0){float k=mod(back-5.0,8.0),side=mod(floor((back-5.0)/8.0),2.0)*2.0-1.0,g=min(2.6,uHW*0.42);if((k<0.16&&abs(d-side*g)<1.15)||(k<1.0&&abs(abs(d-side*g)-1.1)<0.07))alb=vec3(0.7);}}
 /* grão do asfalto */
 float far=smoothstep(10.0,42.0,length(uCam-vP));
 if(uPhoto>0.5){vec3 t=WT(uAsphN,0.25).rgb;vec2 q=(t.rg*2.0-1.0)*(1.0-line*0.6)*mix(1.0,0.45,far);n=normalize(n+vec3(q.x,0.0,-q.y));f0=0.03+0.035*(1.0-t.b);rough=mix(0.9-0.12*(1.0-t.b),0.6,line);}
 else if(far<1.0){float h0=WT(uNoise,0.37).a,hx=WO(uNoise,0.37,vec2(0.006,0.0)).a,hz=WO(uNoise,0.37,vec2(0.0,0.006)).a;n=normalize(n+vec3(h0-hx,0.0,h0-hz)*0.6*(1.0-far)*(1.0-line*0.7));}
 /* estrada de arrancada: linha central, borracha acumulada, área de burnout, linhas de chegada */
 if(drag){float sg=s>uLen-90.0?s-uLen:s,ws=max(uw.y,0.004),wd=max(uw.x,0.004),ad=abs(d),inside=smoothstep(-wd,wd,uHW-0.2-ad),lane=uHW*0.5,dl=abs(ad-lane),ctr=smoothstep(-wd,wd,0.1-ad)*smoothstep(-ws,ws,sg+80.0)*smoothstep(-ws,ws,uDrag.z+60.0-sg);
  float nr=0.7+0.3*WT(uNoise,0.09).g,sp=smoothstep(-40.0,-25.0,sg)*(1.0-smoothstep(60.0,200.0,sg)),inl=smoothstep(0.6,0.9,ad)*smoothstep(0.6,0.9,uHW-ad);
  float whl=exp(-pow((dl-0.8)/0.3,2.0))*(0.7+0.3*WT(uNoise,0.6).r),rub=inl*(0.1+0.3*sp*(0.5+0.5*nr)+0.5*sp*whl*nr);
  float bo=smoothstep(-47.0,-43.0,sg)*(1.0-smoothstep(-14.0,-10.0,sg))*inl,bst=0.6+0.4*WT(uNoise,0.55).b;
  alb*=1.0-0.68*clamp(rub,0.0,1.0);alb*=1.0-0.42*bo*bst;rough=mix(rough,0.5,clamp(rub*0.8,0.0,1.0));rough=mix(rough,0.22,bo*0.8);f0=mix(f0,0.05,clamp(rub+bo,0.0,1.0));
  float st=smoothstep(-ws,ws,0.15-abs(sg))*inside;
  float mk=smoothstep(-ws,ws,0.07-abs(sg-18.288))*inside*0.32;
  alb=mix(alb,paint,max(max(ctr,st),mk));
  for(int i=0;i<2;i++){float fz=i==0?uDrag.y:uDrag.z;if(fz<1.0)continue;float ln=smoothstep(-ws,ws,0.14-abs(sg-fz-0.14))*inside;
   float ck=mod(floor((fz-sg)/0.3)+floor((d+uHW)/0.3),2.0),cb=smoothstep(-ws,ws,0.6-(fz-sg))*smoothstep(-ws,ws,(fz-sg))*inside;
   alb=mix(alb,mix(vec3(0.03),paint,ck),cb);alb=mix(alb,paint,ln);f0=mix(f0,0.045,max(ln,cb));rough=mix(rough,0.6,max(ln,cb));}}}
else if(m==2){vec4 nz=WT(uNoise,0.0042);
 if(uPhoto>0.5){alb=WT(uGrass,0.19).rgb*vC*1.12*(0.8+0.4*WT(uNoise,0.019).g)*(0.8+0.4*nz.r);vec2 q=WT(uGrassN,0.19).rg*2.0-1.0;n=normalize(n+vec3(q.x,0.0,-q.y)*0.9);}
 else alb=WT(uGrass,0.13).rgb*vC*(0.55+WT(uGrass,0.021).g*2.6)*(0.8+0.4*nz.r);float st=smoothstep(0.42,0.58,abs(fract((vP.x+vP.z*0.35)*0.05)-0.5)*2.0);alb*=0.93+0.14*st;alb=mix(alb,alb*vec3(1.5,1.12,0.62),smoothstep(0.52,0.78,nz.b)*0.65);alb*=1.0-0.25*uWet;}
else if(m==3){float k=step(0.5,fract(vUV.y/3.2));alb=mix(vec3(0.48,0.018,0.012),vec3(0.72),k)*(0.55+WT(uAsph,0.21).r*4.5);f0=0.05;rough=0.6;}
else if(m==4){alb=WT(uGravel,0.3).rgb*vC*(0.8+0.4*WT(uNoise,0.031).g)*(1.0-0.4*uWet);}
else if(m==5){float r=0.72+0.28*cos(vUV.y*30.0);alb=vC*r*grain*(0.85+0.3*WT(uNoise,0.031).r);f0=0.04;rough=0.9;ao=mix(1.0,0.55+0.45*smoothstep(0.0,3.0,vP.y),1.0-abs(n.y));}
else if(m==0){alb*=grain;ao=mix(1.0,0.6+0.4*smoothstep(0.0,3.0,vP.y),1.0-abs(n.y));}
else if(m==6){alb=textureGrad(uAtlas,vUV,ux,uy).rgb*vC;extra=alb*(0.1+0.5*uNight);}
else if(m==7){alb=textureGrad(uCrowd,vUV,ux,uy).rgb;extra=alb*(0.06+0.16*uNight);
 /* flashes da torcida */
 if(uNight>0.5){vec2 q=vUV*vec2(90.0,34.0),k=floor(q);float h=hash(k+floor(uTime*7.0+hash(k)*7.0));if(h>0.9987)extra+=vec3(9.0,9.5,11.0)*smoothstep(0.45,0.1,length(fract(q)-0.5));}}
else if(m==12){if(uNight>0.5){o=vec4(finish(applyFog(vec3(10.0,8.9,6.8),vP)),1.0);return;}f0=0.05;rough=0.4;}
else if(m==8){o=vec4(finish(vC*2.4),1.0);return;}
else if(m==9){vec3 V=normalize(uCam-vP),R=reflect(-V,n);extra=skyView(normalize(vec3(R.x,abs(R.y),R.z)),1.5)*(0.16+0.5*pow(1.0-abs(dot(n,V)),3.0));alb=vC;f0=0.06;rough=0.25;}
else if(m==10){vec3 c=vUV.x<uLights?vec3(5.0,0.08,0.04):(uGreen>0.5?vec3(0.08,3.5,0.3):vec3(0.03,0.004,0.004));o=vec4(finish(c),1.0);return;}
else if(m==11){vec2 q=vUV/vec2(3.2,3.1),f=fract(q),fw=uw/vec2(3.2,3.1)+0.001;
 float win=smoothstep(0.17-fw.x,0.17+fw.x,f.x)*smoothstep(-fw.x,fw.x,0.85-f.x)*smoothstep(0.28-fw.y,0.28+fw.y,f.y)*smoothstep(-fw.y,fw.y,0.82-f.y)*step(1.0,q.y);
 win=mix(win,0.34,clamp(max(fw.x,fw.y)*2.2-0.5,0.0,1.0));vec3 V=normalize(uCam-vP),R=reflect(-V,n);
 alb=mix(vC*(0.9+0.2*step(0.5,hash(floor(q)))),vec3(0.012,0.02,0.03),win);ao=0.6+0.4*smoothstep(0.0,4.0,vP.y);extra=skyView(normalize(vec3(R.x,abs(R.y),R.z)),2.5)*win*(0.1+0.28*step(0.72,hash(floor(q)+3.0)));
 if(uNight>0.5){float lit=step(0.58,hash(floor(q)+11.0));vec3 warm=mix(vec3(1.0,0.66,0.3),vec3(0.72,0.84,1.0),step(0.8,hash(floor(q)+5.0)));extra+=warm*win*lit*(0.35+0.75*hash(floor(q)+19.0));}}
if(uWet>0.0&&(m==1||m==3)){
 float p=WT(uNoise,0.011).b+WT(uNoise,0.047).g*0.3-0.12,pud=smoothstep(0.55,0.67,p);
 vec2 rp=vP.xz*1.6,cell=floor(rp);float hh=hash(cell),ph=fract(uTime*1.3+hh);vec2 dc=rp-cell-0.5-(vec2(hh,hash(cell+5.0))-0.5)*0.5;float r=length(dc)+0.001,ring=sin((r-ph*0.55)*40.0)*smoothstep(0.09,0.0,abs(r-ph*0.55))*(1.0-ph);
 vec3 nw=normalize(mix(n,vec3(vN.x,vN.y,vN.z),pud*0.9));nw=normalize(nw+vec3(dc.x,0.0,dc.y)/r*ring*0.22*pud*(1.0-smoothstep(10.0,30.0,length(uCam-vP))));
 alb*=1.0-uWet*(0.45+0.2*pud);n=nw;f0=mix(f0,0.04,uWet);rough=mix(rough,mix(0.4,0.06,pud),uWet);}
float ndl=max(dot(n,uSun),0.0),sh=shadowAt(vP+normalize(vN)*0.05);
vec3 amb=mix(uAmbGnd,uAmbSky,clamp(n.y*0.5+0.5,0.0,1.0))*ao,c=alb*(amb+uSunCol*ndl*sh+nightLight(vP,n)*(m==2?0.55:1.0));
if(f0>0.0){vec3 V=normalize(uCam-vP),R=reflect(-V,n);vec2 ab=envAB(rough,max(dot(n,V),1e-3));vec3 F0=vec3(f0);
 c+=sunSpec(n,V,rough,F0,sh);
 /* reflexo do céu: fraco, só aparece em superfícies lisas ou em ângulo rasante */
 c+=skyView(normalize(vec3(R.x,abs(R.y),R.z)),rough*6.0)*(F0*ab.x+ab.y)*ao;}
o=vec4(finish(applyFog(c+extra,vP)),1.0);}`;
const FS_TREE=GLSL_HEAD+GLSL_COMMON+`
in vec3 vP,vN,vC;in vec2 vUV;flat in float vM;out vec4 o;uniform sampler2D uTree;
void main(){vec4 t=texture(uTree,vUV);float d=length(vP-uCam);if(t.a<(d>140.0?0.28:0.46))discard;
float up=1.0-vUV.y;vec3 V=normalize(vP-uCam);float back=pow(max(dot(V,uSun),0.0),4.0);
vec3 c=t.rgb*vC*(mix(uAmbGnd,uAmbSky,0.65)*(0.55+0.65*up)+uSunCol*(0.34+0.34*up+back*0.9)*(0.55+0.45*shadowAt(vP+uSun*1.6))+LAMP*lampAt(vP)*(0.25+0.5*up));
o=vec4(finish(applyFog(c,vP)),1.0);}`;
const FS_CAR=GLSL_HEAD+GLSL_COMMON+`
in vec3 vP,vN,vC,vL,vLN;in vec2 vUV;flat in float vM;out vec4 o;
uniform vec3 uPaint,uStripe;uniform float uBrake,uGhost,uClip;uniform vec4 uLiv;uniform vec2 uStripeZ;
/* ambiente: céu, serra, mata e asfalto (o sol é tratado à parte, como luz direta GGX) */
vec3 env(vec3 R,float lod){vec3 sky=min(skyView(normalize(vec3(R.x,max(R.y,0.0),R.z)),lod),vec3(7.0));float az=atan(R.z,R.x)/6.28318;
float ridge=0.035+0.13*textureLod(uNoise,vec2(az*4.0,0.31),0.0).g;vec3 trees=mix(vec3(0.018,0.036,0.012),uSkyHor*0.22,0.3);
vec3 road=mix(vec3(0.06,0.062,0.066)*(uAmbSky+uSunCol*0.5),uSkyHor*0.16,uWet);
vec3 c=mix(trees,sky,smoothstep(ridge-0.015,ridge+0.015,R.y));return mix(road,c,smoothstep(-0.07,0.015,R.y));}
float hash3(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
void main(){if(vL.x<uClip)discard;int m=int(vM+0.5);vec3 V=normalize(uCam-vP),n=normalize(vN);if(dot(n,V)<-0.15)n=-n;vec3 R=reflect(-V,n);
float ndv=max(dot(n,V),1e-3),ndl=max(dot(n,uSun),0.0),sh=shadowAt(vP+n*0.07),F=0.04+0.96*pow(1.0-ndv,5.0);
if(uGhost>0.5){o=vec4(finish(vec3(0.35,0.75,1.1)*(0.35+F*1.6)),1.0)*(0.16+0.4*F);return;}
vec3 amb=mix(uAmbGnd,uAmbSky,clamp(n.y*0.5+0.5,0.0,1.0)),night=headlights(vP,n)*0.2+LAMP*lampAt(vP)*(0.3+0.45*clamp(n.y,0.0,1.0)),light=amb+uSunCol*ndl*sh+night,c;
/* reflexo dos postes na lataria e nos vidros */
vec3 lampR=LAMP*lampAt(vP)*(pow(max(R.y,0.0),14.0)*0.55+pow(max(R.y,0.0),160.0)*2.5);
if(m==0){vec3 base=uPaint;float az=abs(vL.z),w=fwidth(vL.z)+0.001,wy=fwidth(vL.y)+0.001;
 float st=smoothstep(-w,w,az-uStripeZ.x)*smoothstep(-w,w,uStripeZ.y-az)*step(uLiv.x,vL.y);st=max(st,smoothstep(-wy,wy,vL.y-uLiv.y)*smoothstep(-wy,wy,uLiv.z-vL.y)*step(uLiv.w,az));
 base=mix(base,uStripe,st);float ao=0.5+0.5*smoothstep(0.12,0.55,vL.y);
 float pale=1.0-0.24*smoothstep(0.2,0.8,dot(base,vec3(0.333)));
 /* flocos metálicos: células finas com normal sorteada, só no lóbulo especular da base; somem com a distância */
 float cp=(fwidth(vL.x)+fwidth(vL.y)+fwidth(vL.z))*120.0,fa=1.0-smoothstep(0.3,1.0,cp);vec3 fc=floor(vL*120.0);float h1=hash3(fc),h2=hash3(fc+17.3),h3=hash3(fc+41.7);
 vec3 nf=normalize(n+(vec3(h1,h2,h3)-0.5)*0.95*fa);float nvf=max(dot(nf,V),1e-3);
 float fk=0.4*mix(0.5,step(0.4,h1)*(0.6+0.8*h3),fa),rb=mix(0.5,0.3,fa);
 vec3 f0b=mix(vec3(0.045),mix(base,vec3(0.95),0.3),fk);
 vec2 abC=envAB(0.07,ndv),abB=envAB(rb,nvf);float fcc=0.04*abC.x+abC.y;
 vec3 Ecc=env(R,1.0),Eb=env(reflect(-V,nf),3.2);
 vec3 baseL=base*light*1.08*pale*ao+Eb*(f0b*abB.x+abB.y)*ao+sunSpec(nf,V,rb,f0b,sh);
 /* verniz: segundo lóbulo F0=0.04, atenua a base por (1-Fcc) */
 vec3 cc=Ecc*fcc*ao+sunSpec(n,V,0.13,vec3(0.04),sh)+lampR*(0.1+fcc)*ao;
 c=baseL*(1.0-fcc)+cc;}
else if(m==1){vec2 ab=envAB(0.04,ndv);c=vec3(0.006,0.009,0.012)*(1.0+light*0.5)+env(R,0.6)*(0.04*ab.x+ab.y)*1.15+sunSpec(n,V,0.1,vec3(0.05),sh)+lampR*(0.1+F);}
else if(m==2){vec2 ab=envAB(0.85,ndv);c=vec3(0.016)*light+env(R,5.0)*(0.04*ab.x+ab.y)*0.6+sunSpec(n,V,0.8,vec3(0.04),sh)*0.5;}
else if(m==3){vec3 b=vec3(0.011);bool au=vUV.x>0.5;if(au)b=vec3(0.62,0.42,0.015);float r=au?0.32:0.5;vec3 f0=au?clamp(b*1.4+0.03,0.0,1.0):vec3(0.04);vec2 ab=envAB(r,ndv);
 c=(au?b*light*0.25:b*light)+env(R,r*5.0)*(f0*ab.x+ab.y)+sunSpec(n,V,r,f0,sh);}
else if(m==4){vec3 f0=clamp(vC*1.15+0.04,0.04,0.97);vec2 ab=envAB(0.14,ndv);c=vC*light*0.06+env(R,1.4)*(f0*ab.x+ab.y)+sunSpec(n,V,0.14,f0,sh)+lampR*f0*0.5;}
else if(m==5){vec2 ab=envAB(0.06,ndv);vec3 refl=env(R,0.8)*(0.04*ab.x+ab.y)+sunSpec(n,V,0.1,vec3(0.04),sh);
 c=uNight>0.5?(vL.x>0.0?vec3(8.0,7.4,6.2):refl+vec3(0.1,0.105,0.11)):vec3(0.75,0.82,0.9)*(0.35+0.2*ndv)+refl;}
else if(m==6){vec2 ab=envAB(0.06,ndv);c=vec3(0.28,0.006,0.004)*(1.0+uNight*2.6+uBrake*(11.0-uNight*3.0))+env(R,1.0)*(0.04*ab.x+ab.y)*0.8+sunSpec(n,V,0.12,vec3(0.04),sh);}
else if(m==7){vec2 ab=envAB(0.55,ndv);c=vec3(0.09,0.085,0.08)*light+env(R,3.5)*(0.04*ab.x+ab.y)+sunSpec(n,V,0.55,vec3(0.04),sh);}
else if(m==8){vec2 ab=envAB(0.1,ndv);c=vec3(0.5,0.016,0.008)*light+env(R,1.2)*(0.04*ab.x+ab.y)+sunSpec(n,V,0.13,vec3(0.04),sh);}
else if(m==9){c=vC*(amb*1.3+uSunCol*ndl*sh*0.55+night*0.2)+env(R,3.0)*F*0.025;if(uNight>0.5){c+=vC*0.12;if(max(vC.g,vC.r)>0.25)c=vC*1.1;}}
else{vec2 ab=envAB(0.5,ndv);c=vC*light+env(R,3.0)*(0.04*ab.x+ab.y)*0.7+sunSpec(n,V,0.5,vec3(0.04),sh)*0.5;}
o=vec4(finish(applyFog(c,vP)),1.0);}`;
const VS_SKY=GLSL_HEAD+`out vec2 vN;void main(){vec2 p=vec2(gl_VertexID==1?3.0:-1.0,gl_VertexID==2?3.0:-1.0);vN=p;gl_Position=vec4(p,1.0,1.0);}`;
const FS_SKY=GLSL_HEAD+GLSL_COMMON+`
in vec2 vN;out vec4 o;uniform vec3 uFwd,uRight,uUp;uniform vec2 uTan;uniform float uLift;
void main(){vec3 d=normalize(uFwd+uRight*vN.x*uTan.x+uUp*(vN.y-uLift)*uTan.y);vec3 c=skyBase(d);float sd=dot(d,uSun);
if(uNight>0.5){c+=vec3(0.075,0.04,0.018)*exp(-max(d.y,0.0)*13.0);
 vec3 q=d*190.0,k=floor(q);float h=fract(sin(dot(k,vec3(12.9898,78.233,37.719)))*43758.5453);
 if(h>0.988&&d.y>0.02)c+=vec3(0.82,0.88,1.0)*smoothstep(0.42,0.06,length(fract(q)-0.5))*(h-0.988)*190.0*(0.75+0.25*sin(uTime*3.0+h*900.0))*smoothstep(0.02,0.2,d.y);
 float disc=smoothstep(0.99975,0.99981,sd),cr=textureLod(uNoise,(d.xz-uSun.xz)*9.0,0.0).g;c=mix(c,vec3(2.3,2.35,2.45)*(0.55+0.75*cr),disc);
 c+=vec3(0.35,0.42,0.6)*(pow(max(sd,0.0),900.0)*0.22+pow(max(sd,0.0),60.0)*0.035);}
else if(uSkyOn>0.5)c=mix(skyPhoto(d,0.0),fogColor(d),0.6*(1.0-smoothstep(0.0,0.14,d.y)));
else{c+=uSunCol*smoothstep(0.99935,0.99965,sd)*14.0*max(0.0,1.0-uCloud*1.05);
if(d.y>0.0){vec2 p=d.xz/(d.y+0.14)*0.13+vec2(uTime*0.0016,uTime*0.0006);
 #define NZ(q) (textureLod(uNoise,(q),0.0).r*0.6+textureLod(uNoise,(q)*2.9,0.0).g*0.27+textureLod(uNoise,(q)*3.7,0.0).a*0.13)
 float n=NZ(p),n2=NZ(p+uSun.xz*0.018);float cov=smoothstep(0.53-uCloud*0.27,0.76-uCloud*0.2,n)*smoothstep(0.015,0.2,d.y);
 float lit=clamp(0.55+(n-n2)*4.5,0.0,1.0);vec3 cc=mix(uSkyHor*0.55+uAmbSky*0.35,uSunCol*0.75+uSkyHor*0.6,lit);cc+=uSunCol*pow(max(sd,0.0),10.0)*(1.0-n)*0.9;cc=mix(cc,mix(uSkyTop,uSkyHor,0.7)*(0.75+0.5*lit),uCloud*0.75);
 c=mix(c,cc,cov*0.94);}}
float az=atan(d.z,d.x)/6.28318;vec3 fc=fogColor(d);
float r1=0.028+0.13*pow(textureLod(uNoise,vec2(az*3.0,0.13),0.0).r,1.6)+0.012*textureLod(uNoise,vec2(az*17.0,0.52),0.0).g;
float r2=0.012+0.075*pow(textureLod(uNoise,vec2(az*5.0,0.71),0.0).r,1.4)+0.006*textureLod(uNoise,vec2(az*60.0,0.9),0.0).a;
float aa=fwidth(d.y)*1.2+0.0006;
vec3 m1=mix(vec3(0.045,0.085,0.14)*(uAmbSky*1.8+0.25),fc,0.46+0.35*(1.0-smoothstep(0.0,r1,d.y)));
vec3 m2=mix(vec3(0.028,0.062,0.036)*(uAmbSky*2.0+uSunCol*0.25),fc,0.34+0.5*(1.0-smoothstep(0.0,r2,d.y)));
c=mix(c,m1,1.0-smoothstep(r1-aa,r1+aa,d.y));c=mix(c,m2,1.0-smoothstep(r2-aa,r2+aa,d.y));
/* luzes de casas nas serras */
if(uNight>0.5&&d.y>0.004&&d.y<max(r1,r2)*0.8){vec2 q=vec2(az*1400.0,d.y*420.0),k=floor(q);float h=fract(sin(dot(k,vec2(41.3,289.1)))*43758.5453),town=textureLod(uNoise,vec2(az*9.0,0.37),0.0).b;
 if(h>0.965&&town>0.5)c+=vec3(1.0,0.62,0.26)*smoothstep(0.45,0.1,length(fract(q)-0.5))*(h-0.965)*34.0;}
if(d.y<0.0)c=fc;
o=vec4(finish(c),1.0);}`;
const VS_DEPTH=GLSL_HEAD+`layout(location=0)in vec3 aP;layout(location=2)in vec2 aUV;uniform mat4 uVP,uM;out vec2 vUV;void main(){vUV=aUV;gl_Position=uVP*uM*vec4(aP,1.0);}`;
const FS_DEPTH=GLSL_HEAD+`in vec2 vUV;uniform sampler2D uTree;uniform float uAlpha;out vec4 o;void main(){if(uAlpha>0.5&&texture(uTree,vUV).a<0.4)discard;o=vec4(1.0);}`;
const VS_FX=GLSL_HEAD+`layout(location=0)in vec3 aP;layout(location=1)in vec2 aUV;layout(location=2)in vec4 aC;uniform mat4 uVP;out vec2 vUV;out vec4 vC;out vec3 vP;void main(){vUV=aUV;vC=aC;vP=aP;gl_Position=uVP*vec4(aP,1.0);}`;
const FS_FX=GLSL_HEAD+GLSL_COMMON+`in vec2 vUV;in vec4 vC;in vec3 vP;uniform int uMode;out vec4 o;
void main(){float a=vC.a;vec3 c=vec3(0.0);
if(uMode==0){a*=smoothstep(0.0,0.28,vUV.x)*smoothstep(0.0,0.28,1.0-vUV.x)*(0.75+0.5*textureLod(uNoise,vP.xz*0.7,0.0).a);c=vec3(0.012);}
else if(uMode==1){vec2 q=abs(vUV*2.0-1.0);float d=length(max(q-vec2(0.42,0.3),0.0)/vec2(0.58,0.7));a*=1.0-smoothstep(0.0,1.0,d);c=vec3(0.0);}
else if(uMode==3){vec2 q=vUV*2.0-1.0;float r=clamp(1.0-length(q),0.0,1.0),k=r*r*r+pow(r,10.0)*1.5+smoothstep(0.09,0.0,abs(q.y))*r*r*0.25;o=vec4(finish(vC.rgb*vC.a*k),0.0);return;}
else{vec2 q=vUV*2.0-1.0;float n=texture(uNoise,vUV*0.45+vC.rg*3.0+vP.xz*0.02).g;a*=clamp(1.0-length(q)*(0.75+0.75*n),0.0,1.0);c=finish(applyFog(vC.rgb*(uAmbSky+uSunCol*0.55+LAMP*lampAt(vP)*0.7+headlights(vP,vec3(0.0,1.0,0.0))*0.5),vP));}
a=clamp(a,0.0,1.0);o=vec4(c*a,a);}`;
/* ---------- pós-processamento ---------- */
const VS_QUAD=GLSL_HEAD+`out vec2 vUV;void main(){vec2 p=vec2(gl_VertexID==1?3.0:-1.0,gl_VertexID==2?3.0:-1.0);vUV=p*0.5+0.5;gl_Position=vec4(p,0.0,1.0);}`;
const FS_DOWN=GLSL_HEAD+`in vec2 vUV;out vec4 o;uniform sampler2D uSrc;uniform vec2 uStep;uniform float uFirst;
vec3 get(vec2 d){vec3 c=texture(uSrc,vUV+d*uStep).rgb;if(uFirst>0.5){c=min(c,vec3(18.0));float l=max(c.r,max(c.g,c.b));c*=smoothstep(0.95,2.6,l);}return c;}
void main(){o=vec4(get(vec2(0.0))*0.25+(get(vec2(-1.0,-1.0))+get(vec2(1.0,-1.0))+get(vec2(-1.0,1.0))+get(vec2(1.0,1.0)))*0.1875,1.0);}`;
const FS_UP=GLSL_HEAD+`in vec2 vUV;out vec4 o;uniform sampler2D uSrc;uniform vec2 uStep;
vec3 get(float x,float y){return texture(uSrc,vUV+vec2(x,y)*uStep).rgb;}
void main(){vec3 c=get(0.0,0.0)*4.0+(get(-1.0,0.0)+get(1.0,0.0)+get(0.0,-1.0)+get(0.0,1.0))*2.0+get(-1.0,-1.0)+get(1.0,-1.0)+get(-1.0,1.0)+get(1.0,1.0);o=vec4(c/16.0,1.0);}`;
const FS_COMP=GLSL_HEAD+TONEFN+`in vec2 vUV;out vec4 o;uniform sampler2D uSrc,uBloom;uniform float uBlur,uGlow,uSharp,uSat,uCon,uFlare;uniform vec2 uHole,uSunUV;uniform vec3 uTint;
vec3 cmp(vec3 x){return x/(1.0+x);}vec3 uncmp(vec3 x){return x/max(1.0-x,0.004);}
/* fantasma de lente: disco com borda mais clara, na reta sol-centro */
vec3 ghost(vec2 q,vec2 sq,float k,float rad,vec3 col){float d=length(q+sq*k)/rad;return col*(1.0-smoothstep(0.7,1.0,d))*(0.3+0.7*smoothstep(0.15,0.85,d));}
void main(){ivec2 sz=textureSize(uSrc,0);vec2 ts=1.0/vec2(sz);vec3 c=texture(uSrc,vUV).rgb;
/* nitidez CAS (5 amostras), feita no espaço comprimido c/(1+c) */
if(uSharp>0.001){vec3 e=cmp(c),a=cmp(texture(uSrc,vUV+vec2(0.0,-ts.y)).rgb),b=cmp(texture(uSrc,vUV+vec2(0.0,ts.y)).rgb),d=cmp(texture(uSrc,vUV+vec2(-ts.x,0.0)).rgb),f=cmp(texture(uSrc,vUV+vec2(ts.x,0.0)).rgb);
 vec3 mn=min(min(min(a,b),min(d,f)),e),mx=max(max(max(a,b),max(d,f)),e),amp=sqrt(clamp(min(mn,1.0-mx)/max(mx,vec3(0.001)),0.0,1.0)),w=-amp/mix(8.0,5.0,uSharp);
 c=uncmp(clamp((e+(a+b+d+f)*w)/(1.0+4.0*w),0.0,0.995));}
/* desfoque radial: cresce para as bordas e poupa o carro (ou o painel) */
if(uBlur>0.001){float m=smoothstep(0.17,0.58,length((vUV-vec2(0.5,uHole.x))*vec2(1.2,1.0)))*smoothstep(uHole.y-0.07,uHole.y+0.07,vUV.y);
 if(m>0.01){vec2 st=(vUV-vec2(0.5,0.54))*uBlur*m;float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715))))-0.5;for(int i=1;i<7;i++)c+=texture(uSrc,vUV-st*(float(i)+j)/6.0).rgb;c/=7.0;}}
c+=texture(uBloom,vUV).rgb*uGlow;
/* brilho e reflexos do sol na lente (só no gráfico Alto): a visibilidade vem do brilho do mip do bloom sob o sol */
if(uFlare>0.001){vec3 sb=texture(uBloom,uSunUV).rgb;float vis=smoothstep(0.35,2.0,max(sb.r,max(sb.g,sb.b)))*smoothstep(-0.02,0.08,uSunUV.x)*smoothstep(-0.02,0.08,1.0-uSunUV.x)*smoothstep(-0.02,0.08,uSunUV.y)*smoothstep(-0.02,0.08,1.0-uSunUV.y);
 if(vis>0.001){vec2 asp=vec2(float(sz.x)/float(sz.y),1.0),q=(vUV-0.5)*asp,sq=(uSunUV-0.5)*asp,dq=q-sq;float r=length(dq),edge=smoothstep(0.1,0.7,length(sq));
  vec3 fl=vec3(1.0,0.84,0.62)*(exp(-r*8.0)*0.5+exp(-r*2.4)*0.09)+vec3(1.0,0.9,0.75)*exp(-abs(dq.y)*70.0-abs(dq.x)*1.7)*0.2;
  fl+=(ghost(q,sq,0.55,0.07,vec3(0.5,0.9,0.6))+ghost(q,sq,1.0,0.16,vec3(0.45,0.55,1.0))*0.6+ghost(q,sq,1.7,0.1,vec3(1.0,0.65,0.35))*0.8)*(0.04+0.12*edge);
  c+=fl*vis*uFlare;}}
c=tone(c);c=pow(c,vec3(0.4545));
/* gradação por céu: saturação, contraste em S suave e tinta/temperatura */
c=mix(vec3(dot(c,vec3(0.299,0.587,0.114))),c,uSat);c=mix(c,c*c*(3.0-2.0*c),uCon)*uTint;
vec2 q=vUV-0.5;c*=1.0-0.38*pow(dot(q,q)*2.0,1.6);
float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715))));o=vec4(c+(n-0.5)/255.0,1.0);}`;
const FS_RAIN=GLSL_HEAD+`in vec2 vUV;out vec4 o;uniform float uTime,uSpeed,uAspect,uHDR;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float drops(vec2 p,float spd){p.y+=uTime*spd;vec2 c=floor(p),f=fract(p);float r=h(c);if(r<0.6)return 0.0;float x=0.2+0.6*h(c+7.0);return smoothstep(0.07,0.0,abs(f.x-x))*smoothstep(0.0,0.35,f.y)*smoothstep(1.0,0.6,f.y)*(r-0.6)*2.5;}
void main(){vec2 q=(vUV-vec2(0.5,0.54))*vec2(uAspect,1.0);float k=clamp(uSpeed/42.0,0.0,1.0);
vec2 f=vec2(q.x+q.y*0.14,q.y);float fall=drops(f*vec2(30.0,3.4),8.0)+drops(f*vec2(55.0,6.0)+3.1,13.0)*0.7;
float r=length(q)+0.001,a=atan(q.y,q.x)/6.28318+0.5;float rad=(drops(vec2(a*80.0,-log(r)*2.6),7.0)+drops(vec2(a*140.0+0.5,-log(r)*4.0),10.0)*0.7)*smoothstep(0.08,0.5,r);
float al=clamp(mix(fall,rad,k*0.85),0.0,1.0)*0.34;vec3 col=vec3(0.74,0.8,0.88);if(uHDR>0.5)col*=col*0.8;o=vec4(col*al,al);}`;
