/* The base in 3D. Loaded only when the Base tab or a gym debrief asks for it. Models and light come from fob.bin and fob.webp, or fob2 for the islands. */
(() => {
const C = document.createElement('canvas'), ST = { n: 0, runs: 0, sign: 0, next: false, hour: 12, full: false }, CAM = { az: -.785, el: .60, d: 1, vaz: 0, tx: 0, ty: 0, sway: 1 };
let gl = null, D = null, DK = '', GK = '', JK = [], PR = {}, TX = {}, FB = {}, VA = {}, host = null, raf = 0, last = 0, T = 0, dirty = true, drop = {}, pick = 0, busy = null, drawn = 0, hi = 0;
const PARTS = 12, W = k => k === 13 ? 1 : k >= 1 && k <= PARTS ? (k <= ST.n ? ease(drop[k]) : 0) : k === 14 || k === 15 ? (ST.runs >= k - 13 ? 1 : 0) : k >= 16 ? (isle() ? ST.sign >> (k - 16) & 1 : (k === 16 ? ST.sign === 1 : ST.sign >= k - 15) ? 1 : 0) : 1, isle = () => !!(D && D.I.isle);
const ease = t => t === undefined || t >= 1 ? 1 : t <= 0 ? 0 : 1 - Math.pow(1 - t, 3);
const mix = (a, b, t) => a.map ? a.map((v, i) => v + (b[i] - v) * t) : a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ---- light by the clock: night, low sun, day ---- */
const SKY = {
  night: { sun: [.185, .31, .54], sk: [.036, .068, .126], gn: [.028, .050, .084], el: .62, nt: 1, ex: 1.25, hz: [.030, .085, .115], up: [.006, .016, .028] },
  low: { sun: [2.5, 1.18, .58], sk: [.23, .27, .43], gn: [.25, .22, .27], el: .17, nt: .62, ex: 1.0, hz: [.34, .215, .19], up: [.030, .052, .092] },
  day: { sun: [2.75, 2.42, 1.98], sk: [.34, .47, .66], gn: [.40, .43, .49], el: .40, nt: 0, ex: .86, hz: [.245, .33, .385], up: [.060, .105, .145] } };
function light(h){
  const K = [[0, 'night'], [5.8, 'night'], [7, 'low'], [8.6, 'day'], [15.2, 'day'], [16.8, 'low'], [18, 'night'], [24, 'night']]; let i = 0; while (i < K.length - 2 && h >= K[i + 1][0]) i++;
  const t = (h - K[i][0]) / (K[i + 1][0] - K[i][0]), s = t * t * (3 - 2 * t), a = SKY[K[i][1]], b = SKY[K[i + 1][1]], o = {}; Object.keys(a).forEach(k => { o[k] = mix(a[k], b[k], s); });
  const az = Math.PI + .36; o.dir = [Math.cos(az) * Math.cos(o.el), Math.sin(az) * Math.cos(o.el), Math.sin(o.el)]; return o;
}

/* ---- shaders ---- */
const LIT = `uniform vec3 uSun,uSunC,uSky,uGnd;uniform float uNt,uEx,uT;uniform highp sampler2DShadow uSh;uniform mat4 uSM;uniform vec4 uSp,uSd;
float shade(vec3 p,vec3 n){vec4 q=uSM*vec4(p+n*.035,1.);vec3 s=q.xyz*.5+.5;if(s.z>1.)return 1.;float a=0.;const float e=.00062;a+=texture(uSh,vec3(s.xy+vec2(-.4,-1.1)*e,s.z));a+=texture(uSh,vec3(s.xy+vec2(1.1,-.4)*e,s.z));a+=texture(uSh,vec3(s.xy+vec2(.4,1.1)*e,s.z));a+=texture(uSh,vec3(s.xy+vec2(-1.1,.4)*e,s.z));a+=texture(uSh,vec3(s.xy,s.z));return a*.2;}
vec3 beam(vec3 p,vec3 n){if(uSp.w<=0.)return vec3(0.);vec3 d=p-uSp.xyz;float L=length(d);d/=L;float c=smoothstep(.968,.986,dot(d,uSd.xyz));return vec3(1.,.93,.78)*c*uSp.w*max(0.,dot(n,-d)*.75+.25)*34./(6.+L*L);}
vec3 film(vec3 c){c*=uEx;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(.4545));}`;
const SRC = {
main: [`uniform mat4 uVP;uniform vec3 uOff;uniform float uT,uWt;uniform vec4 uL[32];uniform vec3 uLC[32];uniform vec4 uLD[32];uniform int uNL;uniform vec4 uFl;uniform vec3 uFd;uniform vec2 uFw;
in vec3 aP;in vec2 aK;in vec4 aN;in vec4 aC;out vec3 vP,vN,vC,vL;out float vA,vG;flat out int vS;
void main(){float sc=${'$'}S;vec3 p=aP*sc;int k=int(aK.x+.5)+256*int(aK.y+.5);vS=k&15;vec3 n=normalize(aN.xyz);vG=aN.w*4.097;vA=aC.w;vC=pow(aC.rgb,vec3(2.2));
if(vS==8){float w=aN.w;vec2 q=vec2(-uFd.y,uFd.x);p.xy+=q*w*uFw.x*(.17*sin(w*8.5-uT*4.6+p.z*1.3)+.05*sin(w*17.-uT*8.1));p.z-=uFw.y*(w*w*.13+.03*w*sin(uT*3.1+w*5.));vG=w;vC=vec3(w,(aP.z*sc-uFl.z)/uFl.w,0.);}
p+=uOff;vP=p;vN=n;vec3 l=vec3(0.);for(int i=0;i<uNL;i++){vec3 d=uL[i].xyz-p;float D=dot(d,d),R=uL[i].w*6.76;if(D>R)continue;float r=sqrt(D);d/=r;float a=uL[i].w*.20/(.16+D)*(1.-D/R)*clamp(dot(n,d)*.85+.15,0.,1.);if(uLD[i].w>-1.5)a*=pow(clamp((-dot(d,uLD[i].xyz)-uLD[i].w+.25)*2.,0.,1.),1.5);l+=uLC[i]*a;}
vL=l;gl_Position=uVP*vec4(p,1.);}`,
`${LIT}uniform vec3 uEye;uniform sampler2D uG,uM;uniform float uHi,uGh,uHf,uSn;uniform vec3 uHz;uniform vec4 uFl;in vec3 vP,vN,vC,vL;in float vA,vG;flat in int vS;out vec4 o;
float h1(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
vec3 jack(vec2 p){vec3 B=vec3(.006,.035,.16),W=vec3(.80),R=vec3(.58,.012,.03);float e=max(fwidth(p.x),fwidth(p.y))*.7+.01;float m=min(abs(p.x),abs(p.y));float d=(p.y-sign(p.x*p.y)*.5*p.x)*.8944;float q=d*sign(p.x);vec3 c=mix(W,B,smoothstep(3.-e,3.+e,abs(d)));c=mix(c,R,smoothstep(-e,e,q)*(1.-smoothstep(2.-e,2.+e,q)));c=mix(c,W,1.-smoothstep(5.-e,5.+e,m));return mix(c,R,1.-smoothstep(3.-e,3.+e,m));}
void main(){vec3 V=normalize(uEye-vP),N=normalize(vN);
if(uGh>0.){if(dot(N,V)<0.)N=-N;float f=pow(1.-max(0.,dot(N,V)),1.6);float s=.5+.5*sin(vP.z*34.-uT*3.);float pu=.72+.28*sin(uT*2.2);float a=clamp((.30+f*.62+s*.10)*pu*uGh,0.,.95);o=vec4(vec3(1.,.66,.13)*a*(.82+.35*f),a);return;}
vec3 c=vC,l=vL;float ao=vA,sn=0.,gl=vG;vec3 em=vec3(0.);
if(vS==11){vec2 u=vec2(vP.x/uHf+.5,.5-vP.y/uHf);vec2 w=vec2((u.x*1022.+1.)/3072.,u.y);c=pow(texture(uG,w).rgb,vec3(2.2));vec3 nm=texture(uG,w+vec2(1./3.,0.)).rgb;N=vec3(nm.xy*2.-1.,0.);N.xy*=1.15;N.z=sqrt(max(.05,1.-dot(N.xy,N.xy)));N=normalize(N);vec4 m=texture(uM,u);ao=m.a;l=m.rgb/(1.001-m.rgb)*(.55+.45*clamp(N.z*1.2-.2+.9*(N.x+N.y)*.0,0.,1.))*uNt;sn=1.;gl=0.;}
else{l*=uNt;if(dot(N,V)<0.&&(vS==2||vS==8))N=-N;}
if(vS==1)sn=1.;
if(vS==12){vec2 p=vP.xy;float t=uT,s=clamp(vG,0.,1.2);vec2 g=vec2(cos(p.x*2.3+p.y*1.1+t*.9)*.45+cos(p.x*5.1-p.y*3.3-t*1.5)*.3+cos(p.x*9.7+p.y*8.1+t*2.3)*.2,cos(p.y*2.9-p.x*.9+t*.8)*.45+cos(p.y*6.1+p.x*3.9+t*1.4)*.3+cos(p.y*11.3-p.x*7.7-t*2.1)*.2);N=normalize(vec3(g*.085*(1.-.5*min(s,1.)),1.));
float w=fract(s*1.9-t*.085+.13*sin(p.x*1.7+p.y*.6)+.06*sin(p.x*4.3+1.));float f=smoothstep(.74,.96,w)*(1.-smoothstep(.96,1.,w))*smoothstep(.22,.7,s)*(.55+.45*sin(p.x*2.9+t*.3+s*4.))+smoothstep(.80,.99,s+.05*sin(t*.8+p.x*1.3)+.03*sin(p.x*5.1))*.95;f*=.62+.38*h1(floor(p*30.+floor(t*1.5)*.37));
c=mix(vec3(.009,.040,.050),vec3(.050,.165,.150),min(s*s,1.));c=mix(c,vec3(.62,.69,.69),clamp(f,0.,1.));ao=1.;gl=0.;}
if(vS==3){vec2 g=abs(N.z)>.5?vP.xy:vec2(abs(N.x)>.5?vP.y:vP.x,vP.z);vec2 q=abs(fract(g/.118)-.5);float ln=smoothstep(.40,.5,max(q.x,q.y));float fw=fwidth(g.x)+fwidth(g.y);c*=1.-.34*ln*clamp(1.2-fw*9.,0.,1.);c*=.90+.18*h1(floor(vP.xy*1.05+.3));}
if(vS==2)c*=.94+.10*sin(vP.x*3.1+vP.z*5.)*sin(vP.y*2.7+1.);
if(vS==8){vec3 nn=normalize(cross(dFdx(vP),dFdy(vP)));if(dot(nn,V)<0.)nn=-nn;N=nn;c=jack(vec2((vC.x-.5)*60.,(vC.y-.5)*30.));ao=.95;}
vec3 warm=vec3(1.,.55,.20);
if(vS==4)em=warm*gl*mix(.012,1.05,uNt)+vec3(.0);if(vS==5)em=vec3(1.,.10,.05)*gl*.9;if(vS==6)em=vec3(.15,1.,.42)*gl*.6;if(vS==7)em=vec3(.13,.60,.72)*gl*mix(.8,.62,uNt);
if(vS==2)em=c*vec3(1.,.56,.22)*gl*uNt*.85;if(vS==0)em=c*gl*mix(.25,.9,uNt);if(vS==9)em=vec3(.85,.085,.045)*mix(.35,.55,uNt);
float nl=dot(N,uSun),sh=nl>-.3?shade(vP,N):0.;float df=mix(max(nl,0.),max((nl+.22)/1.22,0.),sn);vec3 sk=mix(uGnd,uSky,N.z*.5+.5);
vec3 r=c*(uSunC*df*sh+sk*ao+l+beam(vP,N)*ao);float fr=pow(1.-max(0.,dot(N,V)),4.);r+=sk*fr*ao*.22;
if(sn>0.){vec2 g=floor(vP.xy*34.+vP.z*9.);float k=h1(g);float tw=uSn*step(.985,k)*pow(max(0.,sin(k*900.+dot(V.xy,vec2(31.,17.))*3.)),8.);r+=uSunC*sh*tw*.55*max(nl,0.);}
if(vS==12){vec3 R=reflect(-V,N);float f5=.03+.97*pow(1.-max(0.,dot(N,V)),5.);r+=mix(uSky,uHz*2.,clamp(1.-R.z,0.,1.))*(.05+1.25*f5);r+=uSunC*sh*pow(max(dot(R,uSun),0.),70.)*.9;}
r+=em;r+=vec3(1.,.62,.18)*uHi*(.10+.9*fr);
o=vec4(film(r),1.);}`],
deep: [`uniform mat4 uVP;uniform vec3 uOff;in vec3 aP;void main(){gl_Position=uVP*vec4(aP*${'$'}S+uOff,1.);}`, `out vec4 o;void main(){o=vec4(1.);}`],
comp: [`out vec2 u;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);u=p;gl_Position=vec4(p*2.-1.,0.,1.);}`,
`uniform sampler2D uG;uniform float uW[13];uniform vec3 uTi[13];uniform float uK;in vec2 u;out vec4 o;void main(){float a=1.;vec3 l=vec3(0.);for(int i=0;i<13;i++){vec2 c=vec2(float(i&3),float(i>>2));vec2 q=(c+clamp(u,.004,.996))*.25;vec3 t=texture(uG,vec2(2./3.+q.x/3.,q.y)).rgb;a*=mix(1.,t.r,uW[i]);l+=uTi[i]*t.g*t.g*uK*uW[i];}l*=.80;o=vec4(l/(1.+l),a);}`],
sky: [`out vec2 u;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);u=p;gl_Position=vec4(p*2.-1.,.9999,1.);}`,
`uniform vec3 uHz,uUp;uniform float uNt,uT,uAz,uAs,uAu;in vec2 u;out vec4 o;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 p=(u-.5)*vec2(uAs,1.);float r=length(p*vec2(.8,1.)-vec2(0.,.04));vec3 c=mix(uHz,uUp,smoothstep(.10,.74,r));float nt=smoothstep(.55,1.,uNt);
if(nt>0.){float x=p.x*1.5+uAz*.9;float b=.34+.07*sin(x*2.1+uT*.05)+.05*n(vec2(x*2.,uT*.04));float y=u.y-.5-b+.16;float cu=n(vec2(x*16.+n(vec2(x*3.,uT*.07))*5.,uT*.10));float a=smoothstep(-.005,.03,y)*exp(-max(y,0.)*9.)*(.30+.9*cu*cu);a*=.55+.45*n(vec2(x*1.3-uT*.03,3.));c+=uAu*nt*a*mix(vec3(.05,.52,.34),vec3(.22,.20,.55),clamp(y*5.,0.,1.))*.62;vec2 g=vec2(x,p.y)*46.;vec2 f=fract(g)-.5,q=floor(g);float s=h(q);vec2 of=(vec2(h(q+7.),h(q+3.))-.5)*.7;float d=length(f-of);c+=nt*step(.90,s)*smoothstep(.10,.0,d)*(.35+.65*h(q+1.))*(.7+.3*sin(uT*1.7+s*90.))*smoothstep(.48,.8,u.y)*vec3(.72,.86,1.)*.8;}
c*=smoothstep(1.02,.42,length((u-.5)*vec2(1.55,1.45)))*.85+.15;c=pow(clamp(c,0.,1.),vec3(.4545));o=vec4(c+(h(u*913.)-.5)/255.,1.);}`],
puff: [`uniform mat4 uVP;uniform vec3 uR,uU;uniform vec4 uS[40];uniform vec4 uC[40];out vec2 q;out vec4 c;void main(){vec2 k=vec2(gl_VertexID==1||gl_VertexID==2||gl_VertexID==4?1.:-1.,gl_VertexID==2||gl_VertexID==4||gl_VertexID==5?1.:-1.);q=k;vec4 s=uS[gl_InstanceID];c=uC[gl_InstanceID];gl_Position=uVP*vec4(s.xyz+(uR*k.x+uU*k.y)*s.w,1.);}`,
`uniform float uAd;in vec2 q;in vec4 c;out vec4 o;void main(){float r=length(q);float a=uAd>.5?pow(max(0.,1.-r),2.4)+.55*pow(max(0.,1.-r*3.2),2.):smoothstep(1.,.15,r);o=uAd>.5?vec4(c.rgb*a*c.a,0.):vec4(c.rgb*a*c.a,a*c.a);}`],
snow: [`uniform mat4 uVP;uniform float uT,uPx,uRn;out float a;float h(float x){return fract(sin(x*78.233)*43758.5);}void main(){float i=float(gl_VertexID);float r=sqrt(h(i+.3))*10.8,t=h(i+1.7)*6.283;float H=8.5;float z=mod(h(i+2.9)*H-uT*(uRn>0.?8.+3.*h(i+5.):.42+.38*h(i+5.)),H);vec3 p=uRn>0.?vec3(r*cos(t)*.86+.10*z,r*sin(t)*.86+.05*z,z-.3):vec3(r*cos(t)+.35*sin(uT*.5+i)+.14*z,r*sin(t)+.35*cos(uT*.43+i*1.3),z+.05);gl_Position=uVP*vec4(p,1.);gl_PointSize=uPx*(uRn>0.?9.:.7+1.0*h(i+9.));a=smoothstep(0.,.5,z)*smoothstep(H,H-2.,z);}`,
`uniform vec3 uC;uniform float uRn;in float a;out vec4 o;void main(){vec2 q=gl_PointCoord-.5;float r=length(q)*2.;float k=uRn>0.?smoothstep(.05,.0,abs(q.x-q.y*.10))*(1.-abs(q.y)*2.)*a*.34*uRn:smoothstep(1.,.2,r)*a*.62;o=vec4(uC*k,k);}`],
cone: [`uniform mat4 uVP;uniform vec3 uA,uX,uY,uZ,uEye;uniform float uLn;out float v,f;void main(){float i=float(gl_VertexID>>1);float e=float(gl_VertexID&1);float t=i/28.*6.28318;vec3 r=uX*cos(t)+uY*sin(t);float w=mix(.10,uLn*.205,e);vec3 p=uA+uZ*uLn*e+r*w;vec3 n=normalize(r-uZ*.2);f=abs(dot(n,normalize(uEye-p)));v=e;gl_Position=uVP*vec4(p,1.);}`,
`uniform float uI;in float v,f;out vec4 o;void main(){o=vec4(vec3(1.,.90,.70)*uI*pow(1.-v,1.7)*pow(f,2.2),0.);}`]
};
function prog(k){
  const mk = (t, s) => { const h = gl.createShader(t); gl.shaderSource(h, '#version 300 es\nprecision highp float;precision highp int;\n' + s.replace(/\$S/g, D ? D.sc.toFixed(8) : '1.')); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(k + ': ' + gl.getShaderInfoLog(h)); return h; };
  const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, SRC[k][0])); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, SRC[k][1])); ['aP', 'aK', 'aN', 'aC'].forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(k + ': ' + gl.getProgramInfoLog(p));
  const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a.replace('[0]', '')] = gl.getUniformLocation(p, a); } return { p, u };
}

/* ---- small matrices, column by column ---- */
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nrm = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
function look(e, t){ const z = nrm(sub(e, t)), x = nrm(crs([0, 0, 1], z)), y = crs(z, x); return { m: new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]), x, y, z }; }
const persp = (f, a, n, r) => { const t = 1 / Math.tan(f / 2); return new Float32Array([t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (r + n) / (n - r), -1, 0, 0, 2 * r * n / (n - r), 0]); };
const ortho = (s, n, r) => new Float32Array([1 / s, 0, 0, 0, 0, 1 / s, 0, 0, 0, 0, -2 / (r - n), 0, 0, 0, -(r + n) / (r - n), 1]);

/* ---- loading ---- */
async function load(f){
  if (D && DK === f.bin) return D; const key = f.bin;
  const [b, im] = await Promise.all([fetch(f.bin).then(r => { if (!r.ok) throw new Error('fob.bin ' + r.status); return r.arrayBuffer(); }), new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('fob.webp')); i.src = f.pic; })]);
  let u = new Uint8Array(b); if (u[0] === 0x1f && u[1] === 0x8b) u = new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const hl = new DataView(u.buffer, u.byteOffset).getUint32(0, true), I = JSON.parse(new TextDecoder().decode(u.subarray(4, 4 + hl))), n = I.v, m = I.i; let o = 4 + hl; const take = k => u.subarray(o, o += k);
  const buf = new ArrayBuffer(n * 16), i16 = new Int16Array(buf), b8 = new Uint8Array(buf);
  for (let k = 0; k < 3; k++) { const lo = take(n), h = take(n); let a = 0; for (let j = 0; j < n; j++) { a = (a + (lo[j] | h[j] << 8)) & 65535; i16[j * 8 + k] = a; } }
  for (let k = 6; k < 16; k++) { const s = take(n); for (let j = 0; j < n; j++) b8[j * 16 + k] = s[j]; }
  const ix = new Uint32Array(m), p0 = take(m), p1 = take(m), p2 = take(m); for (let j = 0, a = 0; j < m; j++) { a = (a + (p0[j] | p1[j] << 8 | p2[j] << 16)) & 16777215; ix[j] = a; }
  const box = {}; Object.entries(I.parts).forEach(([nm, [id, s, c]]) => { const lo = [9e9, 9e9, 9e9], h = [-9e9, -9e9, -9e9]; for (let j = s; j < s + c; j++) for (let k = 0; k < 3; k++) { const v = i16[ix[j] * 8 + k] / I.scale; if (v < lo[k]) lo[k] = v; if (v > h[k]) h[k] = v; } box[id] = { nm, s, c, lo, hi: h }; });
  DK = key; return D = { I, buf, ix, im, box, sc: 1 / I.scale };
}
function setup(){
  gl = C.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'low-power', preserveDrawingBuffer: false }); if (!gl) throw new Error('no webgl2');
  JK.forEach(f => f()); JK = []; GK = DK; const bufr = () => { const b = gl.createBuffer(); JK.push(() => gl.deleteBuffer(b)); return b; };
  ['main', 'deep', 'comp', 'sky', 'puff', 'snow', 'cone'].forEach(k => { const p = PR[k] = prog(k); JK.push(() => gl.deleteProgram(p.p)); });
  VA.m = gl.createVertexArray(); gl.bindVertexArray(VA.m); gl.bindBuffer(gl.ARRAY_BUFFER, bufr()); gl.bufferData(gl.ARRAY_BUFFER, D.buf, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bufr()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, D.ix, gl.STATIC_DRAW);
  [[0, 3, gl.SHORT, false, 0], [1, 2, gl.UNSIGNED_BYTE, false, 6], [2, 4, gl.BYTE, true, 8], [3, 4, gl.UNSIGNED_BYTE, true, 12]].forEach(a => { gl.enableVertexAttribArray(a[0]); gl.vertexAttribPointer(a[0], a[1], a[2], a[3], 16, a[4]); }); VA.e = gl.createVertexArray(); gl.bindVertexArray(null);
  const tx = () => { const t = gl.createTexture(); JK.push(() => gl.deleteTexture(t)); gl.bindTexture(gl.TEXTURE_2D, t); [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k[0], k[1])); return t; };
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); TX.g = tx(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, D.im);
  TX.m = tx(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 512, 512, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); FB.m = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, FB.m); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, TX.m, 0);
  TX.s = tx(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, 2048, 2048, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
  FB.s = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, FB.s); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, TX.s, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null); const fb = [FB.m, FB.s], va = [VA.m, VA.e]; JK.push(() => { fb.forEach(x => gl.deleteFramebuffer(x)); va.forEach(x => gl.deleteVertexArray(x)); }); dirty = true;
}
C.addEventListener('webglcontextlost', e => { e.preventDefault(); gl = null; JK = []; cancelAnimationFrame(raf); raf = 0; });
C.addEventListener('webglcontextrestored', () => { try { setup(); kick(); } catch (e) {} });

/* ---- drawing ---- */
const list = f => Object.keys(D.box).map(Number).filter(f), lift = k => { const t = drop[k]; return t === undefined || t >= 1 ? 0 : 5 * Math.pow(1 - Math.min(1, t / .62), 2) + (t > .62 ? .16 * Math.sin((t - .62) / .38 * Math.PI) : 0); };
function part(k){ const b = D.box[k]; gl.drawElements(gl.TRIANGLES, b.c, gl.UNSIGNED_INT, b.s * 4); }
function camera(){
  const w = C.width, h = C.height, a = w / h, f = .42, az = CAM.az + (CAM.sway ? .10 * Math.sin(T * .22) : 0), el = CAM.el, fit = (isle() ? 9.3 : 11.3) / Math.min(1.0 * a * .92, 1.0) / Math.tan(f / 2) * .90, d = fit * CAM.d, t = [CAM.tx, CAM.ty, ST.full ? .3 : isle() ? .38 : .95];
  const e = [t[0] + Math.cos(az) * Math.cos(el) * d, t[1] + Math.sin(az) * Math.cos(el) * d, t[2] + Math.sin(el) * d], L = look(e, t); return { e, L, az, vp: mul(persp(f, a, d * .3, d * 2.2), L.m), d, f };
}
let CM = null;
function frame(){
  const L = light(ST.hour), on = list(k => W(k) > 0), gh = ST.next && ST.n < PARTS ? ST.n + 1 : 0, K = CM = camera(), flick = 1 + .10 * Math.sin(T * 9.1) + .07 * Math.sin(T * 23.7);
  const sv = look(L.dir.map(v => v * 30), [0, 0, 0]), SM = mul(ortho(12.4, 8, 52), sv.m), anim = list(k => k <= PARTS && drop[k] !== undefined && drop[k] < 1).length;
  gl.bindVertexArray(VA.m); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
  if (dirty || anim) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, FB.s); gl.viewport(0, 0, 2048, 2048); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.6, 3); gl.useProgram(PR.deep.p); gl.uniformMatrix4fv(PR.deep.u.uVP, false, SM);
    on.forEach(k => { if (k >= 16) return; gl.uniform3f(PR.deep.u.uOff, 0, 0, lift(k)); part(k); }); gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindFramebuffer(gl.FRAMEBUFFER, FB.m); gl.viewport(0, 0, 512, 512); gl.disable(gl.DEPTH_TEST); const c = PR.comp; gl.useProgram(c.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, TX.g); gl.uniform1i(c.u.uG, 0); gl.uniform1f(c.u.uK, D.I.lk);
    gl.uniform1fv(c.u.uW, [...Array(13)].map((_, i) => i ? W(i) * (lift(i) > .5 ? .25 : 1) : 1)); gl.uniform3fv(c.u.uTi, D.I.tint.map((t, i) => i ? t : [1, .50, .18]).flat()); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.DEPTH_TEST); dirty = false;
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, C.width, C.height); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  const sk = PR.sky; gl.useProgram(sk.p); gl.depthMask(false); gl.uniform3fv(sk.u.uHz, L.hz); gl.uniform3fv(sk.u.uUp, L.up); gl.uniform1f(sk.u.uNt, L.nt); gl.uniform1f(sk.u.uT, T); gl.uniform1f(sk.u.uAz, K.az); gl.uniform1f(sk.u.uAs, C.width / C.height); gl.uniform1f(sk.u.uAu, isle() ? 0 : 1); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true);
  // the searchlight sweeps the tree line once the tower is up
  const S = D.I.search, sa = Math.atan2(S[4], S[3]) + .85 * Math.sin(T * .19), sd = nrm([Math.cos(sa), Math.sin(sa), -.42 - .07 * Math.sin(T * .31)]), si = !isle() && W(4) && !lift(4) ? L.nt : 0;
  const m = PR.main, u = m.u; gl.useProgram(m.p); gl.uniformMatrix4fv(u.uVP, false, K.vp); gl.uniformMatrix4fv(u.uSM, false, SM); gl.uniform3fv(u.uSun, L.dir); gl.uniform3fv(u.uSunC, L.sun); gl.uniform3fv(u.uSky, L.sk); gl.uniform3fv(u.uGnd, L.gn); gl.uniform1f(u.uNt, L.nt); gl.uniform1f(u.uEx, L.ex); gl.uniform1f(u.uT, T); gl.uniform3fv(u.uEye, K.e);
  gl.uniform4f(u.uSp, S[0], S[1], S[2], si); gl.uniform4f(u.uSd, sd[0], sd[1], sd[2], 0); const F = D.I.flag; gl.uniform4f(u.uFl, F[0], F[1], F[2], F[4]); gl.uniform3f(u.uFd, Math.cos(F[5]), Math.sin(F[5]), 0); gl.uniform2f(u.uFw, isle() ? -.07 : 1, isle() ? 0 : 1); gl.uniform1f(u.uHf, D.I.half * 2); gl.uniform1f(u.uSn, isle() ? 0 : 1); gl.uniform3fv(u.uHz, L.hz);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, TX.g); gl.uniform1i(u.uG, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, TX.m); gl.uniform1i(u.uM, 1); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, TX.s); gl.uniform1i(u.uSh, 2);
  const live = l => l[13] === 1 ? (T % 2 < .9 ? 1 : .05) : l[13] === 2 ? .55 + .45 * Math.sin(T * 2.4 + l[1]) : l[13] === 3 ? flick : 1, LP = D.I.lamps.filter(l => W(l[0]) > 0 && !lift(l[0])), lit = L.nt > .02 ? LP.filter(l => !l[12]) : [], a = new Float32Array(128), b = new Float32Array(96), c = new Float32Array(128);
  lit.slice(0, 32).forEach((l, i) => { a.set([l[1], l[2], l[3], l[4] * (l[13] ? live(l) : l[6] < .5 && l[0] === 0 ? flick : 1)], i * 4); b.set([l[5], l[6], l[7]], i * 3); c.set([l[8], l[9], l[10], l[11]], i * 4); }); gl.uniform4fv(u.uL, a); gl.uniform3fv(u.uLC, b); gl.uniform4fv(u.uLD, c); gl.uniform1i(u.uNL, Math.min(32, lit.length)); gl.uniform1f(u.uGh, 0);
  on.forEach(k => { gl.uniform3f(u.uOff, 0, 0, lift(k)); gl.uniform1f(u.uHi, pick && pick === k ? .55 + .25 * Math.sin(T * 5) : drop[k] !== undefined && drop[k] < 2 ? clamp(2 - drop[k], 0, 1) * .6 : 0); part(k); });
  gl.uniform3f(u.uOff, 0, 0, 0); gl.uniform1f(u.uHi, 0);
  if (gh) { gl.colorMask(false, false, false, false); gl.useProgram(PR.deep.p); gl.uniformMatrix4fv(PR.deep.u.uVP, false, K.vp); gl.uniform3f(PR.deep.u.uOff, 0, 0, 0); part(gh); gl.colorMask(true, true, true, true); gl.useProgram(m.p); gl.uniform1f(u.uGh, pick === gh ? 1.7 : 1); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthFunc(gl.LEQUAL); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-1, -1); part(gh); gl.disable(gl.POLYGON_OFFSET_FILL); }
  // smoke, glows, the beam and the snow
  gl.bindVertexArray(VA.e); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
  const q = PR.puff; gl.useProgram(q.p); gl.uniformMatrix4fv(q.u.uVP, false, K.vp); gl.uniform3fv(q.u.uR, K.L.x); gl.uniform3fv(q.u.uU, K.L.y);
  const quads = (s, n, ad) => { if (!n) return; gl.uniform1f(q.u.uAd, ad); gl.uniform4fv(q.u.uS, s.a); gl.uniform4fv(q.u.uC, s.c); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, n); }, set = () => ({ a: new Float32Array(160), c: new Float32Array(160) });
  const sm = set(); let ns = 0; D.I.smoke.forEach((s, j) => { if (!(s[0] === 13 || W(s[0]) > 0) || lift(s[0])) return; for (let i = 0; i < 10; i++) { const l = (T * .13 + i / 10 + j * .37) % 1, g = Math.pow(l, 1.3); sm.a.set([s[1] + g * .95 + .07 * Math.sin(i * 2.1 + T * .5), s[2] + g * .42 + .06 * Math.cos(i * 1.7 + T * .4), s[3] + l * 1.25, .05 + .26 * l], ns * 4); const br = mix([.62, .66, .70], [.16, .19, .23], L.nt); sm.c.set([...br, .34 * (1 - l) * Math.min(1, l * 8)], ns * 4); ns++; } }); quads(sm, ns, 0);
  gl.blendFunc(gl.ONE, gl.ONE); const gw = set(); let ng = 0; LP.forEach(l => { if (ng > 39 || l[12]) return; const bl = isle() ? live(l) : l[0] === 2 ? (T % 2 < .9 ? 1 : .05) : l[0] === 0 ? flick : l[0] === 6 ? .55 + .45 * Math.sin(T * 2.4 + l[1]) : 1, pw = ((isle() ? l[0] === 7 || l[0] === 4 : l[0] === 2 || l[0] === 6 || l[0] === 8) ? Math.max(.5, L.nt) : L.nt) * bl; if (pw < .03) return; gw.a.set([l[1] + K.L.z[0] * .25, l[2] + K.L.z[1] * .25, l[3] + K.L.z[2] * .25, .16 + .17 * Math.sqrt(l[4])], ng * 4); gw.c.set([l[5], l[6], l[7], .42 * pw], ng * 4); ng++; }); quads(gw, ng, 1);
  if (si > .05) { const x = nrm(crs(sd, [0, 0, 1])), y = crs(x, sd), k = PR.cone; gl.useProgram(k.p); gl.uniformMatrix4fv(k.u.uVP, false, K.vp); gl.uniform3f(k.u.uA, S[0], S[1], S[2]); gl.uniform3fv(k.u.uX, x); gl.uniform3fv(k.u.uY, y); gl.uniform3fv(k.u.uZ, sd); gl.uniform3fv(k.u.uEye, K.e); gl.uniform1f(k.u.uLn, 6.6); gl.uniform1f(k.u.uI, .55 * si); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 58); }
  const wet = isle() ? ST.wet || 0 : 0; if (!isle() || wet) { gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); const f = PR.snow; gl.useProgram(f.p); gl.uniform1f(f.u.uRn, wet); gl.uniformMatrix4fv(f.u.uVP, false, K.vp); gl.uniform1f(f.u.uT, T); gl.uniform1f(f.u.uPx, C.width / 347 * 1.9 / Math.sqrt(CAM.d)); gl.uniform3fv(f.u.uC, mix([.95, .97, 1], [.50, .60, .74], L.nt)); gl.drawArrays(gl.POINTS, 0, wet ? 420 : 240); } gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null); drawn++;
}

/* ---- running it: only while it can be seen ---- */
const still = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
function seen(){ if (!host || !host.isConnected || document.hidden) return false; const r = host.getBoundingClientRect(); return r.width > 0 && r.bottom > 0 && r.top < innerHeight; }
function size(){ const r = host.getBoundingClientRect(), k = Math.min(window.devicePixelRatio || 1, 3) * (FOB3D.q || 1), w = Math.round(r.width * k), h = Math.round(r.height * k); if (w && h && (C.width !== w || C.height !== h)) { C.width = w; C.height = h; } }
function tick(now){
  raf = 0; if (!gl || !host) return; if (!host.isConnected) { host = null; return; }
  const dt = Math.min(.1, (now - last) / 1000 || 0), fast = P.size || Math.abs(CAM.vaz) > .02; if (!fast && now - last < 30) { raf = requestAnimationFrame(tick); return; }
  if (seen()) { last = now; if (!still()) T += dt; Object.keys(drop).forEach(k => { if (drop[k] < 2.2) { drop[k] += dt / .9; if (drop[k] >= 1) dirty = true; } }); if (!P.size) { CAM.az += CAM.vaz * dt; CAM.vaz *= Math.pow(.05, dt); } size(); frame(); tag(); if (FOB3D.onframe) FOB3D.onframe(now); }
  else last = now;
  raf = requestAnimationFrame(tick);
}
function kick(){ if (!raf && gl && host) { last = performance.now(); raf = requestAnimationFrame(tick); } }

/* ---- hands: drag to turn, tap a part for its name, pinch in full screen ---- */
const P = new Map(); let down = null, pinch = 0;
C.style.cssText = 'display:block;width:100%;height:100%;touch-action:pan-y;outline:none'; C.setAttribute('role', 'img');
C.addEventListener('pointerdown', e => { try { C.setPointerCapture(e.pointerId); } catch (x) {} P.set(e.pointerId, [e.clientX, e.clientY]); down = P.size === 1 ? [e.clientX, e.clientY, performance.now()] : null; pinch = 0; CAM.vaz = 0; kick(); });
C.addEventListener('pointermove', e => { const a = P.get(e.pointerId); if (!a) return; const dx = e.clientX - a[0], dy = e.clientY - a[1]; P.set(e.pointerId, [e.clientX, e.clientY]);
  if (P.size === 1) { const k = -dx * .0075; CAM.az += k; CAM.vaz = CAM.vaz * .6 + k * 60 * .4; if (ST.full) CAM.el = clamp(CAM.el + dy * .005, .22, 1.35); if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 8) { down = null; if (CAM.sway) { CAM.az += .10 * Math.sin(T * .22); CAM.sway = 0; } if (FOB3D.onturn) FOB3D.onturn(); } }
  else if (P.size === 2 && ST.full) { const [p, q] = [...P.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (pinch) CAM.d = clamp(CAM.d * pinch / d, .32, 1.15); pinch = d; } });
const up = e => { P.delete(e.pointerId); pinch = 0; if (e.type === 'pointerup' && down && performance.now() - down[2] < 500) { const r = C.getBoundingClientRect(), k = hit(e.clientX - r.left, e.clientY - r.top, r); pick = k === pick ? 0 : k; if (FOB3D.onpick) FOB3D.onpick(pick); } down = null; };
C.addEventListener('pointerup', up); C.addEventListener('pointercancel', up);
function hit(x, y, r){                                            // which part is under the finger
  if (!CM) return 0; const nx = x / r.width * 2 - 1, ny = 1 - y / r.height * 2, t = Math.tan(CM.f / 2), a = C.width / C.height, L = CM.L, d = nrm([0, 1, 2].map(i => -L.z[i] + L.x[i] * nx * t * a + L.y[i] * ny * t)); let best = 0, bt = 1e9;
  list(k => k >= 1 && k <= 13 && (k !== 11 || isle()) && (W(k) > 0 || (ST.next && k === ST.n + 1))).forEach(k => { const b = D.box[k], pad = .12; let t0 = 0, t1 = 1e9; for (let i = 0; i < 3; i++) { const p = (b.lo[i] - pad - CM.e[i]) / d[i], q = (b.hi[i] + pad - CM.e[i]) / d[i]; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)); } if (t0 <= t1) { const s = t0 + (b.hi[0] - b.lo[0]) * (b.hi[1] - b.lo[1]) * .12; if (s < bt) { bt = s; best = k; } } }); return best;
}
function spot(k){ const b = D.box[k]; if (!b || !CM) return null; const p = [(b.lo[0] + b.hi[0]) / 2, (b.lo[1] + b.hi[1]) / 2, k === 11 && !isle() ? 2.6 : b.hi[2] + .1], v = CM.vp, w = v[3] * p[0] + v[7] * p[1] + v[11] * p[2] + v[15]; return [(v[0] * p[0] + v[4] * p[1] + v[8] * p[2] + v[12]) / w * .5 + .5, .5 - (v[1] * p[0] + v[5] * p[1] + v[9] * p[2] + v[13]) / w * .5]; }
function tag(){ const el = host && host.querySelector('.fobtag'); if (!el) return; const s = pick && spot(pick); if (!s) { el.style.opacity = 0; return; } const w = host.clientWidth, h = host.clientHeight, ew = el.offsetWidth, x = clamp(s[0] * w, ew / 2 + 6, w - ew / 2 - 6), y = clamp(s[1] * h, el.offsetHeight + 8, h - 8); el.style.opacity = 1; el.style.transform = `translate(${(x - ew / 2).toFixed(1)}px,${(y - el.offsetHeight - 4).toFixed(1)}px)`; }

const FOB3D = window.FOB3D = {
  // puts the base into el; o: n parts built, fresh ones dropping in, runs this week, sign left by the visitor, next: show the next part as a hologram
  async show(el, o, files){
    Object.assign(ST, { full: false }, o); host = el; if (ST.hour === undefined || o.hour === undefined) { const d = new Date(); ST.hour = d.getHours() + d.getMinutes() / 60; }
    drop = {}; for (let i = 0; i < (o.fresh || 0); i++) drop[ST.n - i] = -.5 - (o.fresh - 1 - i) * .5; pick = 0; if (!o.keep) Object.assign(CAM, { az: -.785, el: .60, d: 1, vaz: 0, tx: 0, ty: 0, sway: still() ? 0 : 1 });
    if (!busy) busy = load(files).catch(e => { busy = null; throw e; }); await busy; if (host !== el) return false; if (D && DK !== files.bin) { busy = load(files).catch(e => { busy = null; throw e; }); await busy; if (host !== el) return false; } if (!gl || GK !== DK) setup(); el.insertBefore(C, el.firstChild); dirty = true; size(); frame(); last = performance.now(); kick(); return true;
  },
  set(o){ Object.assign(ST, o); dirty = true; kick(); },
  full(on){ ST.full = on; C.style.touchAction = on ? 'none' : 'pan-y'; CAM.d = on ? .72 : 1; CAM.el = on ? .66 : .60; P.clear(); size(); kick(); }, pick(k){ pick = k; kick(); }, face(k){ const b = D && D.box[k]; if (!b) return; pick = k; CAM.sway = 0; kick(); }, cam: CAM, state: ST, canvas: C, light, get drawn(){ return drawn; }, get T(){ return T; }, set T(v){ T = v; }, redraw(){ if (gl && host) { size(); frame(); tag(); } }, stop(){ cancelAnimationFrame(raf); raf = 0; host = null; }
};
})();
