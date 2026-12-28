// The painting machine: a soft background worked out small, a small picture of all the light, and one stream of painted shapes over them.
// Everything is in metres, y down from the waterline, as in the game.
import { INK } from './hours.js';
import { makeClock } from './clock.js';

const HEAD = `precision highp float;
uniform float uT; uniform vec4 uCam; uniform vec2 uPx; uniform vec3 uC[8]; uniform vec4 uSw,uD,uSky,uSun,uMoon,uWind; uniform vec4 uSea,uRoom; uniform vec3 uHue; uniform sampler2D uTex,uLm,uNz,uFar;
varying vec2 vU,vW,vS; varying vec4 vM,vC,vE; varying vec3 vF;
#define cTop uC[0]
#define cLow uC[1]
#define cSun uC[2]
#define cFar uC[3]
#define cWater uC[4]
#define cDeep uC[5]
#define cLight uC[6]
#define cShade uC[7]
const vec3 INK=vec3(${INK.join(',')});
float sm(float a,float b,float x){return smoothstep(a,b,x);}
float wave(float x){return uSw.x*(sin((x+uSw.y)*.9+uT*1.25)*.6+sin((x+uSw.y)*1.7-uT*1.9)*.4);}
// Under water: how much of the day is left at a depth, and the colour of the water there.
float amb(float y){return exp(-max(y-1.5,0.)/uD.y)*uD.x;}
vec3 sea(vec2 p){float y=max(p.y,0.),a=amb(y);vec3 c=mix(cWater*1.25,cDeep,sm(0.,8.,y));c=mix(c,dot(c,vec3(.3,.5,.2))*uHue*1.25,.62*sm(0.,6.,y));c=mix(INK*1.05+cDeep*uHue*.17*uD.x,c,.10+.90*sqrt(a));float b=(y-uD.z)/7.;c+=cWater*uHue*exp(-b*b)*.34*(.45+.55*uD.x);return mix(c,INK,sm(uD.z+4.,uD.z+20.,y)*.9);}
`;
const VS = `attribute vec4 a,m; attribute vec4 c;
void main(){vU=a.zw;vW=a.xy;vM=m;vC=c;vS=(a.xy-uCam.xy)/uCam.zw;vE=vec4(0.);vF=vec3(0.);gl_Position=vec4(vS.x*2.-1.,1.-vS.y*2.,0.,1.);}`;
// For painted shapes, what the water does to them is worked out at their corners, not at every point: its colour, the light left, the surface over it and how much of it lies between.
const VSPR = `attribute vec4 a,m; attribute vec4 c;
void main(){vU=a.zw;vW=a.xy;vM=m;vC=c;vS=(a.xy-uCam.xy)/uCam.zw;float W=wave(a.x),am=amb(a.y);vE=vec4(sea(a.xy),am);vF=vec3(W,(1.-exp(-max(a.y-W,0.)*.10))*.62*am,uWind.w>0.?min(a.x-uSw.w,uWind.w-a.x):-9.);gl_Position=vec4(vS.x*2.-1.,1.-vS.y*2.,0.,1.);}`;
// uSky: horizon (share of the height), stars, rain, look in turns. uSun and uMoon: place in px, height, strength. uSea: travelled x, y, wind bearing, wind force.
const BG = `
vec3 sky(vec2 s){float hz=uSky.x,k=clamp(1.-s.y/hz,0.,1.);vec2 q=s*uPx,S=uSun.xy;float r=length((q-S)*vec2(.8,1.)),up=uSun.w;vec3 c=mix(cLow,cTop,pow(k,.62));c+=cSun*(exp(-r/58.)*.42+exp(-r/210.)*.24)*up;
 c+=cSun*exp(-length(q-uMoon.xy)/70.)*.20*uMoon.w;
 float u=uSky.w*10.+(s.x-.5)*uWind.z,v=(1.-k)*1.35*max(1.,uSky.x*uPx.y/(uPx.x*.86));vec2 w=vec2(u*.3+uT*.0010,v*.62);float d=texture2D(uNz,w*.6+.3).x;float n=texture2D(uNz,w+vec2(d*.10,d*.05)).x,n2=texture2D(uNz,w+vec2(d*.10-.02,d*.05-.05)).x;
 float cl=sm(.44,.74,n)*sm(1.,.72,k)*sm(0.,.22,k);vec3 lit=mix(cLow,cSun,.35+.4*exp(-r/190.)*up),dk=mix(cTop,cLow,.35);c=mix(c,mix(dk,lit,clamp((n-n2)*5.+.42+.4*exp(-r/150.)*up,0.,1.)),cl*.62);
 c=mix(c,mix(cFar,cLow,.35)*mix(1.,.8,uSky.z),uSky.z*.72);c=mix(c,mix(cLow,cFar,.35),sm(.17,0.,k)*.5);
 return c;}
// The sea above: at the horizon it holds the sky, and at the waterline it is already the water below it.
vec3 plain(vec2 s,float up){float hz=uSky.x,wl=uSw.z,k=clamp((s.y-hz)/max(wl-hz,.001),0.,1.);vec2 q=s*uPx;
 vec3 near=sea(vec2(0.)),far=mix(mix(cLow,cFar,.55),near,.30),c=mix(far,near*.80,sm(0.,.85,pow(k,.75)));
 float z=1./(k+.075),X=(s.x-.5)*uPx.x*.011*z;vec2 f=vec2(uWind.x,uWind.y);vec2 P=vec2(X*f.y+z*f.x,-X*f.x+z*f.y)+uSea.xy;vec2 wd=vec2(sin(uSea.z),cos(uSea.z));float al=dot(P,wd),ac=dot(P,vec2(wd.y,-wd.x));
 float n=texture2D(uNz,vec2(al*.055-uT*.022*uSea.w,ac*.17)).y,g=texture2D(uNz,vec2(al*.018-uT*.018*uSea.w,ac*.034)+.4).x;float fade=sm(.0,.12,k);
 c=mix(c,near*.46+INK*.2,sm(.50,.76,g)*.50*fade);c+=mix(cLow,cLight,.4)*sm(.58,.82,n)*(.06+.18*sm(.45,.75,g))*fade*uD.w*(1.-.5*k);
 float dx=(q.x-uSun.x)/(16.+70.*k),gl=texture2D(uNz,vec2(X*.05,z*.16-uT*.03)).z;c+=cSun*exp(-dx*dx)*sm(.50-.12*exp(-dx*dx),.70,gl)*uSun.w*(.80-.45*k);float mx=(q.x-uMoon.x)/(12.+50.*k);c+=cSun*exp(-mx*mx)*sm(.44,.66,gl)*uMoon.w*.55;
 // Light comes up through the last of it, where the water is thin.
 c=mix(c,near*1.04+cLight*.03*uD.w,exp(-up*3.4)*.75);
 return mix(c,mix(cFar,cLow,.35),uSky.z*.45*(1.-k));}
void main(){vec2 p=vW,s=vS;float W=wave(p.x);vec3 c;vec3 L=texture2D(uLm,vec2(s.x,1.-s.y)).rgb*2.;
 if(p.y<W){c=s.y<uSky.x?sky(s):plain(s,W-p.y);c+=L*(cLow*.35+.05);}
 else{c=sea(p);float d=p.y-W,a=amb(p.y);float sx=p.x+p.y*.24;float sh=texture2D(uNz,vec2(sx*.031+uT*.0016,.2+uT*.002)).x*texture2D(uNz,vec2(sx*.079-uT*.003,.7)).y;c+=mix(cLight,cWater,.45)*sm(.20,.46,sh)*sm(0.,2.6,d)*a*.36;
  // The drowned town, or the hills of the sea bed, far behind.
  float cx=uCam.x+uCam.z*.5;vec2 f1=vec2((p.x-cx*.66)/30.+uD.z*.13,(p.y-uD.z-1.5)/15.+1.),f2=vec2((p.x-cx*.42)/21.+.37,(p.y-uD.z-.5)/11.+1.);
  float r1=sm(-.03,.05,f1.y-.52-.62*(texture2D(uNz,vec2(f1.x*.5,.1)).x-.38)),r2=sm(-.03,.04,f2.y-.62-.7*(texture2D(uNz,vec2(f2.x*.5,.6)).x-.38));
  float t1=f1.y>0.?texture2D(uFar,vec2(f1.x,min(f1.y,.995))).g:0.,t2=f2.y>0.?texture2D(uFar,vec2(f2.x,min(f2.y,.995))).r:0.;r1=max(r1,t1*uMoon.z);r2=max(r2,t2*uMoon.z);vec3 fog=c;
  c=mix(c,fog*.70+INK*.05,r1);c=mix(c,fog*.44+INK*.25,r2);
  float mist=texture2D(uNz,vec2(p.x*.018+uT*.004,p.y*.034-uT*.003)).x;c+=fog*(mist-.45)*.55*sm(1.,6.,d);c+=L*(fog*.62+cWater*.07+.014)*(.6+.8*mist);
  c+=mix(cLow,cLight,.5)*exp(-d*2.6)*.10*uD.x;}
 gl_FragColor=vec4(c,1.);}`;
const COPY = `void main(){vec3 c=texture2D(uTex,vec2(vS.x,1.-vS.y)).rgb;float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));gl_FragColor=vec4(c+(n-.5)*.011,1.);}`;
// vM: haze, shines by itself, where it stands (0 in the world, a half on the horizon, 1 in the sky).
const SPR = `void main(){vec4 t=texture2D(uTex,vU);float a=t.a*vC.a;if(a<.003){gl_FragColor=vec4(0.);return;}vec3 c=t.rgb/t.a*vC.rgb;vec3 L=texture2D(uLm,vec2(vS.x,1.-vS.y)).rgb*2.;float lum=dot(c,vec3(.35,.5,.15));vec3 o;
 if(vM.z>.25){o=c*mix(cShade,cLight,sm(.12,.72,lum))*uD.w;o+=c*L*(uWind.w>0.?.6*(1.-vM.x):.6);o=mix(o,mix(cFar,cLow,.42)*(vM.z>.75?1.15:1.),vM.x);}
 else if(vW.y<vF.x){float in1=1.;if(uWind.w>0.)in1-=.93*sm(uRoom.y,uRoom.y+.9,vW.y)*step(vW.y,uRoom.w)*step(uRoom.x,vW.x)*step(vW.x,uRoom.z);o=c*mix(cShade*.92,cLight*1.04,sm(.08,.62,lum))*uD.w*in1+c*L;o=mix(o,mix(cFar,cLow,.42),vM.x);}
 else{vec3 w=vE.rgb;vec3 tint=mix(cShade,cLight,sm(.1,.7,lum));o=c*(tint*(vE.a*1.12+.05+.11*sm(.55,.80,lum))+L*.98);o=mix(o,w,vF.y);o=mix(o,w*(1.-.25*vM.x)+L*w*1.2,vM.x);if(vF.z>-2.)o=mix(o,c*mix(cShade*.92,cLight*1.04,sm(.08,.62,lum))*uD.w+c*L,sm(-1.8,1.,vF.z));}
 o=mix(o,c,vM.y);gl_FragColor=vec4(o*a,a);}`;
const LITE = `void main(){float d=length(vU);float f=1.-sm(.12,1.,d);gl_FragColor=vec4(vC.rgb*f*vC.a,0.);}`;
// Last of all: the bright skin of the water, the dark that closes in at the edges, and the darker one that comes when air runs out.
const OVER = `uniform vec4 uFear;void main(){float d=vW.y-wave(vW.x);float w=uCam.w/uPx.y;float e=(uWind.w>0.?1.-sm(uSw.w-.1,uSw.w+.1,vW.x)*(1.-sm(uWind.w-.1,uWind.w+.1,vW.x)):1.)*sm(1.8*w,.3*w,abs(d))*(.35+.9*texture2D(uNz,vec2(vW.x*.05-uT*.01,.3)).x);vec3 c=mix(cLow,cLight,.55)*mix(.45,1.,uD.w);vec4 o=vec4(c*e,e);vec2 v=(vS-.5)*vec2(1.12,1.);float g=sm(.36,.80,length(v))*.62*sm(-3.,1.5,vW.y);o=vec4(o.rgb*(1.-g)+INK*.5*g,o.a+(1.-o.a)*g);
 if(uFear.w>.01){float r=length(vW-uFear.xy)/uFear.z,q=(sm(.42,1.2,r)*.80+sm(1.1,3.4,r)*.14)*(.55+.45*uFear.w)*min(1.,uFear.w*3.);o=vec4(o.rgb*(1.-q)+vec3(.036,.010,.024)*q,o.a+(1.-o.a)*q);}gl_FragColor=o;}`;

// ---------------------------------------------------------------- from above. y runs down the screen, so it is minus north.
// uP: each place's middle, size and kind (0 island, and a tenth more for each soil, 1 shallows, 2 wreck, 3 town, 9 none). uWm: the wind over the picture, as a small map.
const TOP = `uniform vec4 uP[8];uniform vec4 uQ,uWc;uniform sampler2D uWm;
float place(vec2 p,vec4 P,float n,float n2){vec2 q=(p-P.xy)/P.z;return 1.-length(q)+(n-.5)*1.5+(n2-.5)*.5;}
`;
const TOPBG = TOP + `void main(){vec2 p=vW,s=vS;float N=uSky.y;vec4 w=texture2D(uWm,(p-uWc.xy)/uWc.zw);vec2 wd=normalize(w.xy*2.-1.+vec2(.001,0.));float f=w.z*2.;
 float n=texture2D(uNz,p*.0043).y,n2=texture2D(uNz,p*.017+.3).y,big=texture2D(uNz,p*.0011+uT*.0004).x;
 vec3 deep=mix(cDeep*vec3(.62,.86,1.05),INK,.34+.30*N),mid=mix(cWater,cDeep,.42)*mix(1.,.72,N);vec3 c=mix(deep,mid,sm(.36,.66,big)*.62);
 // Where it blows hard the water goes dark and rough. Where it is calm it is smooth and pale.
 float cat=texture2D(uNz,p*.0095-uT*.011*wd).x,rough=sm(.82,1.35,f+(cat-.5)*.75);c=mix(c,mix(INK,deep,.32),rough*.62);c+=mix(cLow,cFar,.5)*.10*(1.-sm(.45,.82,f+(cat-.5)*.3))*uD.w;
 float gl=texture2D(uNz,mat2(.8,.6,-.6,.8)*p*vec2(.036,.060)+vec2(uT*.014,-uT*.009)).z*(.45+1.1*texture2D(uNz,mat2(.6,-.8,.8,.6)*p*.0061+uT*.002).x);c+=mix(cSun,cLight,.5)*sm(.60,.84,gl)*(.04+.17*rough)*uD.w*(1.-N*.5);
 vec3 L=texture2D(uLm,vec2(s.x,1.-s.y)).rgb*2.;c+=L*(mid*.7+.02);
 for(int i=0;i<8;i++){vec4 P=uP[i];if(P.w>8.||P.z<=0.)continue;vec2 q=(p-P.xy)/P.z;float r=length(q);if(r>2.3)continue;float h=place(p,P,n,n2);
  if(P.w<1.5){float isl=P.w<.5?1.:0.;h=mix(h-.42,h,isl);
   float sh=sm(-1.05,-.02,h);vec3 pale=mix(cWater*1.35,cLight*vec3(.50,.86,.74),.34*sh)*uD.w;c=mix(c,pale,sh*sh*mix(.95,.72,isl)*(1.-.35*rough));if(isl<.5)c+=vec3(.10,.37,.27)*sh*sh*N*(.42+.16*sin(uT*1.6+P.x))*(.35+1.3*sm(.35,.7,n2));
   float lap=texture2D(uNz,p*.045+uT*.01).x;c=mix(c,mix(cLow,cLight,.7)*uD.w,sm(.10,.0,abs(h+.05+.025*sin(uT*.8+p.x*.09)))*(.25+.75*sm(.4,.6,lap))*.8*isl);
   if(isl>.5&&h>-.012){float e=P.z*.055;vec2 o=vec2(-e,-e);float hh=place(p+o,P,texture2D(uNz,(p+o)*.0043).y,texture2D(uNz,(p+o)*.017+.3).y);float l0=h-hh;float l=sm(-.075,-.055,l0)*.34+sm(-.005,.012,l0)*.33+sm(.06,.08,l0)*.33;
    vec3 sand=vec3(.80,.68,.50),rock=vec3(.40,.38,.44),turf=vec3(.30,.38,.34);if(P.w>.05&&P.w<.15){sand=vec3(.36,.36,.42);turf=vec3(.44,.44,.51);rock=vec3(.56,.55,.60);}else if(P.w>.15&&P.w<.25){sand=vec3(.66,.42,.34);turf=vec3(.62,.35,.29);rock=vec3(.34,.38,.32);}else if(P.w>.25){turf=vec3(.86,.75,.56);rock=vec3(.70,.62,.46);}vec3 k=mix(sand,turf,sm(.10,.125,h+(n2-.5)*.16));k=mix(k,rock,sm(.52,.55,h+(n2-.5)*.4));k*=mix(cShade*.72,cLight*1.06,l)*uD.w;k+=k*L*1.4;c=mix(c,k,sm(-.012,.03,h));}}
  else{float b=sm(1.25,.2,r+(n-.5)*.6);c=mix(c,mix(cWater*1.1,cLow,.10)*uD.w,b*.46);c+=vec3(.20,.62,.40)*b*N*.16;}
 }
 gl_FragColor=vec4(c,1.);}`;
const TSPR = `void main(){vec4 t=texture2D(uTex,vU);float a=t.a*vC.a;if(a<.003){gl_FragColor=vec4(0.);return;}vec3 c=t.rgb/t.a*vC.rgb,L=texture2D(uLm,vec2(vS.x,1.-vS.y)).rgb*2.;float lum=dot(c,vec3(.35,.5,.15));vec3 o=c*mix(cShade*.9,cLight*1.05,sm(.08,.62,lum))*uD.w+c*L*1.3;
 o=mix(o,mix(cWater,cDeep,.35)*mix(1.,.6,uSky.y),vM.x);o=mix(o,c,vM.y);gl_FragColor=vec4(o*a,a);}`;
// uQ: the raft, how far you make things out, and how far there is anything to see.
const TOPOVER = TOP + `void main(){vec2 p=vW;float n=texture2D(uNz,p*.0036+vec2(uT*.003,0.)).x,n2=texture2D(uNz,p*.011-uT*.002).y;float d=length(p-uQ.xy)+(n-.5)*uQ.z*.75+(n2-.5)*uQ.z*.22;float v=sm(uQ.z*.52,uQ.w*.80,d);
 vec3 fog=mix(INK,mix(cDeep,cFar,.38),.42*(1.-.55*uSky.y)+.2*uSky.z);fog+=mix(cFar,cLow,.3)*(sm(.40,.75,n)*.14+sm(.5,.8,n2)*.05)*(1.-.7*uSky.y)*sm(1.,.55,v)*2.;
 float big=texture2D(uNz,p*.00085+vec2(0.,uT*.0006)).x;fog=mix(fog*.42+INK*.3,fog*1.05,sm(.34,.68,big));float a=v*.985;vec2 e=(vS-.5)*vec2(1.12,1.);float g=sm(.40,.85,length(e))*.45;vec4 o=vec4(fog*a,a);o=vec4(o.rgb*(1.-g)+INK*.6*g,o.a+(1.-o.a)*g);gl_FragColor=o;}`;

export function makeGL(canvas, newCanvas, { sheet, noise, far }) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false }); if (!gl) return null;
  const prog = (src, vs = VS) => { const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }, p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, HEAD + vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, HEAD + src)); ['a', 'm', 'c'].forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const at = {}; return { p, u: n => (n in at ? at[n] : (at[n] = gl.getUniformLocation(p, n === 'uC' || n === 'uP' ? n + '[0]' : n))) }; };
  const P = { bg: prog(BG), copy: prog(COPY), spr: prog(SPR, VSPR), lite: prog(LITE), over: prog(OVER) }; let T2 = null;
  const set = (t, wrap, mip) => { gl.texParameteri(t, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(t, gl.TEXTURE_WRAP_T, wrap); gl.texParameteri(t, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(t, gl.TEXTURE_MAG_FILTER, gl.LINEAR); };
  const tex = (cv, wrap = gl.CLAMP_TO_EDGE, mip = false) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); if (mip) gl.generateMipmap(gl.TEXTURE_2D); set(gl.TEXTURE_2D, wrap, mip); return t; };
  const T = { sheet: tex(sheet.canvas, gl.CLAMP_TO_EDGE, true), noise: tex(noise, gl.REPEAT, true), far: tex(far, gl.REPEAT) }; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T.far); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const target = () => ({ t: gl.createTexture(), f: gl.createFramebuffer(), w: 0, h: 0 }), size = (o, w, h) => { if (o.w === w && o.h === h) return; o.w = w; o.h = h; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, o.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); set(gl.TEXTURE_2D, gl.CLAMP_TO_EDGE); gl.bindFramebuffer(gl.FRAMEBUFFER, o.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, o.t, 0); };
  const back = target(), light = target(); let big = 0;
  // One growing buffer of corners: x y u v, haze shine place rim, colour.
  const MAX = 24000, data = new ArrayBuffer(MAX * 24), F = new Float32Array(data), B = new Uint8ClampedArray(data), vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, MAX * 24, gl.DYNAMIC_DRAW);
  const ix = new Uint16Array(MAX / 4 * 6); for (let i = 0, j = 0; i < MAX; i += 4) { ix[j++] = i; ix[j++] = i + 1; ix[j++] = i + 2; ix[j++] = i + 2; ix[j++] = i + 1; ix[j++] = i + 3; } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
  gl.enable(gl.BLEND); for (let i = 0; i < 3; i++) gl.enableVertexAttribArray(i);
  let n = 0, runs = [], last = null, S = null;
  const corner = (x, y, u, v, M, C) => { const i = n * 6, b = n * 24; F[i] = x; F[i + 1] = y; F[i + 2] = u; F[i + 3] = v; B[b + 16] = M[0]; B[b + 17] = M[1]; B[b + 18] = M[2]; B[b + 19] = M[3]; B[b + 20] = C[0]; B[b + 21] = C[1]; B[b + 22] = C[2]; B[b + 23] = C[3]; n++; };
  const E = {
    gl, T, tex, count: 0, free: t => gl.deleteTexture(t),
    /** Starts a picture. S holds everything the shaders need to know about this moment. */
    begin(state) { S = E.state = state; n = 0; runs = []; last = null; },
    /** What follows is drawn with this program and picture, until the next call. */
    use(kind, t) { const k = kind + (t ? t.id || (t.id = ++E.count) : 0); if (last?.k === k) return; if (last) last.n = n - last.at; last = { k, kind, t, at: n, n: 0 }; runs.push(last); },
    quad(p, u0, v0, u1, v1, M, C) { if (n > MAX - 600) return; corner(p[0], p[1], u0, v0, M, C); corner(p[2], p[3], u1, v0, M, C); corner(p[4], p[5], u0, v1, M, C); corner(p[6], p[7], u1, v1, M, C); },
    /** The same, cut into nx by ny, for shapes so big that the water changes across them. */
    quads(p, u0, v0, u1, v1, M, C, nx, ny) { const at = (u, v, k) => (p[k] * (1 - u) + p[2 + k] * u) * (1 - v) + (p[4 + k] * (1 - u) + p[6 + k] * u) * v, o = [0, 0, 0, 0, 0, 0, 0, 0]; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = i / nx, b = (i + 1) / nx, c = j / ny, d = (j + 1) / ny; o[0] = at(a, c, 0); o[1] = at(a, c, 1); o[2] = at(b, c, 0); o[3] = at(b, c, 1); o[4] = at(a, d, 0); o[5] = at(a, d, 1); o[6] = at(b, d, 0); o[7] = at(b, d, 1); E.quad(o, u0 + (u1 - u0) * a, v0 + (v1 - v0) * c, u0 + (u1 - u0) * b, v0 + (v1 - v0) * d, M, C); } },
    /** The view from above needs three more programs. They are made the first time it opens. */
    fromAbove() { if (!T2) { T2 = { bg: prog(TOPBG), spr: prog(TSPR), over: prog(TOPOVER) }; T.wind = gl.createTexture(); } return T.wind; },
    windMap(w, h, bytes) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T.wind); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, bytes); set(gl.TEXTURE_2D, gl.CLAMP_TO_EDGE); },
    end(w, h) { const q = E.clock?.start(); E.finish(w, h); if (q) E.clock.stop(); },
    finish(w, h) {
      if (last) last.n = n - last.at; const bw = Math.max(2, Math.round(w * S.soft)), bh = Math.max(2, Math.round(h * S.soft)); size(back, bw, bh); size(light, Math.max(2, Math.ceil(w / 14)), Math.max(2, Math.ceil(h / 14)));
      gl.bindBuffer(gl.ARRAY_BUFFER, vb); const full = n; { const M = [0, 0, 0, 0], C = [255, 255, 255, 255], [x, y, W, H] = S.cam; corner(x, y, 0, 0, M, C); corner(x + W, y, 1, 0, M, C); corner(x, y + H, 0, 1, M, C); corner(x + W, y + H, 1, 1, M, C);
        // The dark at the edges and the skin of the water, only on the parts of the picture that have any.
        if (!S.top) { const nx = 8, ny = 16, all = S.u.uFear[3] > 0.01, sw = S.u.uSw[0] * 1.05 + 3 * H / S.u.uPx[1], q = v => { const a = (Math.abs(v[0] - 0.5) + 0.5 / nx) * 1.12, b = Math.abs(v[1] - 0.5) + 0.5 / ny; return Math.hypot(a, b) > 0.36; }; for (let j = 0; j < ny; j++) { const y0 = y + H * j / ny, y1 = y + H * (j + 1) / ny; let from = -1; for (let i = 0; i <= nx; i++) { const need = i < nx && (all || (y0 < sw && y1 > -sw) || (y1 > -3 && q([(i + 0.5) / nx, (j + 0.5) / ny]))); if (need && from < 0) from = i; if (!need && from >= 0) { const x0 = x + W * from / nx, x1 = x + W * i / nx; corner(x0, y0, 0, 0, M, C); corner(x1, y0, 0, 0, M, C); corner(x0, y1, 0, 0, M, C); corner(x1, y1, 0, 0, M, C); from = -1; } } } } }
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Uint8Array(data, 0, n * 24)); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
      const seen = new Set(), on = (kind, t0) => { const p = (S.top && T2[kind]) || P[kind]; gl.useProgram(p.p); if (!seen.has(kind)) { seen.add(kind); const u = p.u; for (const [k, v] of Object.entries(S.top || S.u.uRoom ? S.u : { ...S.u, uRoom: [0, 0, 0, 0] })) { const l = u(k); if (l == null) continue; if (v.length === undefined) gl.uniform1f(l, v); else if (v.length === 2) gl.uniform2f(l, ...v); else if (v.length === 3) gl.uniform3f(l, ...v); else if (v.length === 4) gl.uniform4f(l, ...v); else if (v.length === 32) gl.uniform4fv(l, v); else gl.uniform3fv(l, v); } gl.uniform4f(u('uCam'), ...S.cam); for (const [i, k] of ['uTex', 'uLm', 'uNz', S.top ? 'uWm' : 'uFar'].entries()) if (u(k)) gl.uniform1i(u(k), i); } gl.activeTexture(gl.TEXTURE0); if (t0) gl.bindTexture(gl.TEXTURE_2D, t0); };
      const draw = (at, m) => { for (let q = 0; q < m; q += 16000) { const from = at + q, k = Math.min(16000, m - q); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 24, from * 24); gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, 24, from * 24 + 16); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 24, from * 24 + 20); gl.drawElements(gl.TRIANGLES, k / 4 * 6, gl.UNSIGNED_SHORT, 0); } };
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, T.noise); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, S.top ? T.wind : T.far); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, light.f); gl.viewport(0, 0, light.w, light.h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.blendFunc(gl.ONE, gl.ONE); on('lite'); for (const r of runs) if (r.kind === 'lite') draw(r.at, r.n);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, light.t); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.bindFramebuffer(gl.FRAMEBUFFER, back.f); gl.viewport(0, 0, bw, bh); on('bg', T.noise); draw(full, 4);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); on('copy', back.t); draw(full, 4);
      for (const r of runs) if (r.kind !== 'lite' && r.n) { on(r.kind, r.t); draw(r.at, r.n); } if (!S.top) { on('over'); draw(full + 4, n - full - 4); } E.used = n;
    },
  };
  E.clock = makeClock(gl); return E;
}
