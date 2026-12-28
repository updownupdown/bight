// The deck and the land as solid things: one light with real shadows, lamps, and the sea around them, all in the colours of the hour.
import { INK } from '../look/hours.js';
import { SIZE } from './mesh.js';
const HEAD = `precision highp float;
uniform vec3 uC[8];uniform vec4 uCam,uRot,uScr,uDay;uniform vec3 uSun,uHue;uniform mat3 uS;uniform vec4 uSm;uniform sampler2D uNz,uShade;uniform vec4 uLamp[8];uniform vec3 uLampC[8];uniform float uT,uSea;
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
`, LIGHT = `
float far1(vec2 q){vec4 d=texture2D(uShade,q);return dot(d,vec4(1.,1./255.,1./65025.,1./16581375.));}
/* 1 in the sun, 0 in shadow. Four looks, blended, so that the edge is clean but not stepped. */
float sunlit(vec3 P,float bias){vec3 q=uS*(P-uSm.xyz);vec2 u=q.xy/uSm.w*.5+.5;if(u.x<.002||u.y<.002||u.x>.998||u.y>.998)return 1.;float z=min(q.z/uSm.w*.5+.5,.999)-bias;vec2 g=u*1024.-.5,f=fract(g);g=(floor(g)+.5)/1024.;float k=1./1024.;float a=step(z,far1(g)),b=step(z,far1(g+vec2(k,0.))),c=step(z,far1(g+vec2(0.,k))),d=step(z,far1(g+vec2(k,k)));f=smoothstep(.15,.85,f);return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
/* The dark that closes in at the edges of the picture. */
vec3 rim(vec3 c,vec2 s){float g=sm(.42,.86,length((s-.5)*vec2(1.05,.98)))*uDay.w;return mix(c,INK*.7,g);}
`;
const PLACE = `vec3 look(vec3 P){vec3 d=P-uCam.xyz;vec2 g=vec2(uScr.x+(d.x*uRot.x-d.y*uRot.y)*uCam.w,uScr.y+((d.x*uRot.y+d.y*uRot.x)*uRot.z-d.z*uRot.w)*uCam.w);float n=(d.x*uRot.y+d.y*uRot.x)*uRot.w+d.z*uRot.z;return vec3(g.x/uScr.z*2.-1.,1.-g.y/uScr.w*2.,-n/60.);}
`;
const VS = `attribute vec3 p;attribute vec4 n,c,e;uniform vec3 uAt;varying vec3 vP,vN;varying vec4 vC,vE;varying vec3 vK;${PLACE}
void main(){vP=p+uAt;vN=n.xyz;vC=c;vE=e;vec3 q=look(vP);vK=vec3(q.xy*vec2(.5,-.5)+.5,floor(n.w*127.+.5));gl_Position=vec4(q,1.);}`;
const FS = LIGHT + `uniform float uFade;varying vec3 vP,vN;varying vec4 vC,vE;varying vec3 vK;
void main(){if(vK.z>6.5&&vP.z<uSea)discard;vec3 N=normalize(vN),V=vec3(uRot.y*uRot.w,uRot.x*uRot.w,uRot.z);if(dot(N,V)<0.)N=-N;float px=1./uCam.w,k=vK.z;vec3 c=vC.rgb;
 float nl=dot(N,uSun),s=nl>0.?sunlit(vP+N*.02,.0035):0.;float hit=s*sm(.0,.14,nl)*(.60+.40*nl),tone=.20+.16*N.z+.70*hit;
 float gr=texture2D(uNz,vP.xy*.11+vP.z*.23).x;tone+=(gr-.5)*.13;
 // Edges and seams. They never get thinner than the glass can show.
 float w1=max(px*1.3,.013),w2=max(px*1.1,.016);
 if(k>.5&&k<1.5){float d=min(vE.x,vE.y);float a=1.-sm(w1*.6,w1*1.5,d);tone+=a*(.16+.40*hit);}
 else if((k>1.5&&k<2.5)||(k>5.5&&k<6.5)){float a=1.-sm(w1*.5,w1*1.4,vE.y);tone+=a*(.05+.14*hit);float b=1.-sm(w2*.5,w2*1.3,min(vE.w-vE.y,k>5.5?9.:min(vE.x,vE.z-vE.x)));c*=1.-.46*b;float g=texture2D(uNz,vec2(vE.x*.13+vE.z,vE.y*1.9+c.r*7.)).y;c*=.93+.15*g;c*=1.-.20*sm(.63,.68,texture2D(uNz,vec2(vE.x*.35+c.g*9.,vE.y*3.1+c.r*17.)).z)*step(12.*px,.5);}
 else if(k>2.5&&k<3.5){float b=1.-sm(w2*.5,w2*1.4,min(min(vE.x,vE.z-vE.x),min(vE.y,vE.w-vE.y)));c*=1.-.5*b;}
 vec3 o=c*mix(cShade*.84,cLight*1.06,clamp(tone,0.,1.15))*uDay.x*(.66+.38*sm(.1,.75,tone));
 for(int i=0;i<8;i++){vec4 L=uLamp[i];if(L.w<=0.)continue;vec3 d=L.xyz-vP;float l=dot(d,d);if(l>L.w*L.w)continue;l=sqrt(l);float f=1.-sm(.05,1.,l/L.w);f*=f*(.45+.55*max(0.,dot(N,d/max(l,.05))));o+=c*uLampC[i]*f;}
 o=mix(o,c*1.05,vC.a);if(vP.z<uSea)o=mix(o,mix(cWater,cDeep,.6)*uDay.x*.8,min(.92,.35+(uSea-vP.z)*2.6));
 gl_FragColor=vec4(rim(o,vK.xy)*uFade,uFade);}`;
// Light things and flat things that lie over the rest: glows, foam, rain, the shadows of fish. Edge kind 4 is a soft round, 5 a flat patch.
const FLAT = LIGHT + `varying vec3 vP,vN;varying vec4 vC,vE;varying vec3 vK;void main(){float a=vC.a;if(vK.z<4.5){float d=length(vE.xy/vE.zw*2.-1.);a*=pow(max(0.,1.-d),2.);gl_FragColor=vec4(vC.rgb*a,0.);return;}gl_FragColor=vec4(rim(vC.rgb,vK.xy)*a,a);}`;
const VSUN = `attribute vec3 p;uniform vec3 uAt;varying float vZ;void main(){vec3 q=uS*(p+uAt-uSm.xyz)/uSm.w;vZ=q.z*.5+.5;gl_Position=vec4(q.xy,q.z,1.);}`;
const FSUN = `varying float vZ;void main(){vec4 e=fract(vZ*vec4(1.,255.,65025.,16581375.));gl_FragColor=e-e.yzww*vec4(1./255.,1./255.,1./255.,0.);}`;
// The sea. vW: metres, on the level of the water. uHull: how far it is to the raft, 0 to 1 over 3 m. uRun: how far you have sailed.
const VSEA = `attribute vec2 p;attribute vec2 w;varying vec2 vW,vS;void main(){vW=w;vS=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,.9999,1.);}`;
const SEA = LIGHT + `uniform sampler2D uHull,uLand;uniform vec4 uBox,uRun,uGround,uCoast;varying vec2 vW,vS;
float hs(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453);}
float crest(vec2 g,vec2 z,float run,float w,float px,float rare,float o){g.y-=mod(uT*run,z.y*64.);vec2 k=g/z;k.x+=hs(vec2(floor(k.y),o))*5.;vec2 id=floor(k),c=fract(k)-.5;float h=hs(id+o),e=uT*(.075+.05*h)+h*17.,a=sin(3.1416*fract(e)),j=hs(id+floor(e)*.37+o);if(j<rare)return 0.;
 float l=.25+.11*h,s=(c.x-(h-.5)*.24)/l,t=1.-s*s;if(t<=0.)return 0.;float y=(c.y-(j-.75)*.5)*z.y+s*s*(.10+.14*j)*z.y*.5+s*(h-.5)*.35,W=max(w*(.6+.6*j)*t*a,px*.7);return sm(px*1.2,-px*.4,y-W*.35)*sm(-W*2.3,0.,y)*a*sm(0.,.5,t);}
void main(){vec2 p=vW,q=p+uRun.xy;float N=uDay.y,R=uDay.z;vec2 wd=uRun.zw;float f=length(wd);vec2 u=wd/max(f,.001);
 float big=texture2D(uNz,q*.0125+uT*.0009).x,mid=texture2D(uNz,q*.041-uT*.0035*u).y;vec2 bend=vec2(mid,big)-.5;
 vec3 deep=mix(cDeep*vec3(.62,.86,1.05),INK,.22+.34*N),lift=mix(cWater,cDeep,.30)*mix(1.,.72,N);vec3 c=mix(deep,lift*1.10,sm(.28,.70,big+.35*(mid-.5))*.80);c=mix(c,dot(c,vec3(.3,.5,.2))*uHue*1.2,.42);
 // Shallow ground: the light comes back up from it.
 float gr=uGround.x*sm(.32,.70,texture2D(uNz,q*.021+.37).x+.2*(mid-.5));c=mix(c,mix(cWater*1.3,cLight*vec3(.46,.80,.70),.30)*uDay.x*(.9+.2*mid),gr*.7);
 // Beside land the bottom comes up: pale, then sand under a hand of water.
 vec2 lh=(p-uCoast.xy)/uCoast.zw;float ld=uCoast.z>0.&&lh.x>0.&&lh.y>0.&&lh.x<1.&&lh.y<1.?texture2D(uLand,lh).r*6.:9.;ld+=(mid-.5)*.5;float near=1.-sm(.2,4.8,ld);c=mix(c,mix(cWater*1.35,cLight*vec3(.50,.80,.68),.42)*uDay.x*(.92+.16*mid),near*.62);c=mix(c,cLight*vec3(.80,.74,.56)*uDay.x,(1.-sm(.0,1.0,ld))*.42);
 // The raft's shadow lies in the water a little broken.
 float sh=sunlit(vec3(p+bend*.55,uSea),.004);c=mix(c,mix(deep,INK,.45),(1.-sh)*.62*(1.-N*.6)*(1.-R*.7));
 vec2 h=(p-uBox.xy)/uBox.zw;float d=h.x>0.&&h.y>0.&&h.x<1.&&h.y<1.?texture2D(uHull,h).r*3.:3.;c=mix(c,mix(deep,INK,.6),(1.-sm(0.,.75,d))*.55);
 // Crests: short crescents that rise, run a little with the wind and sink again. Sharp in front, soft behind, thin at the ends.
 float al=dot(q,u)+bend.x*1.1,ac=dot(q,vec2(-u.y,u.x))+bend.y*.8,px=1./uCam.w,where=sm(.40,.66,big+.25*(mid-.5)+.14*(f-.8));
 float sw=sin(al*.95+mid*5.-uT*.55);c*=1.+(.035+.03*f)*sw;
 float l1=crest(vec2(ac,al),vec2(4.6,2.7),.34*(.5+f),.095,px,.66-.16*f,3.),l2=crest(vec2(ac+1.7,al+.9),vec2(2.3,1.45),.26*(.5+f),.048,px,.78-.12*f,11.);
 l2*=1.-.75*sm(.020,.055,px);l1*=1.-.35*sm(.03,.07,px);
 vec3 bright=mix(cLow,cLight,.55)*mix(1.,.55,N)*uDay.x;c+=(bright-c*.6)*(l1*(.10+.18*where)+l2*(.05+.09*where))*(1.-.5*R);c+=cSun*l1*where*.10*uDay.x;
 // Foam where the sea meets the wood: a thin line that breathes, and a paler one behind it.
 float br=.035*sin(uT*1.1+q.x*1.7+q.y*1.3),n3=texture2D(uNz,q*.16+uT*.01).x;float w=max(.022,1./uCam.w);float e1=(1.-sm(w,w*2.2,abs(d-.10-br-.10*(n3-.5))))*sm(.30,.44,n3+.16*f),e2=(1.-sm(w,w*2.,abs(d-.42-br*2.-.35*(n3-.5))))*sm(.44,.60,n3+.1*f);if(d<2.9)c=mix(c,bright*1.12,max(e1*.92,e2*.42));
 if(ld<3.){float in1=.34+.26*sin(uT*.55+big*9.),in2=in1+.75+.2*sin(uT*.4+mid*6.);float z1=(1.-sm(w*.8,w*3.2,abs(ld-in1)))*sm(.25,.5,n3+.2),z2=(1.-sm(w*.6,w*2.4,abs(ld-in2)))*sm(.42,.6,n3+.1);c=mix(c,bright*1.12,max(max(z1*.85,z2*.40),(1.-sm(.0,in1,ld))*.16));}
 for(int i=0;i<8;i++){vec4 L=uLamp[i];if(L.w<=0.)continue;float r=length(vec3(p,uSea)-L.xyz)/(L.w*1.35),k=1.-sm(0.,1.,r);c+=uLampC[i]*k*k*(lift*.62+.035+.34*l2+.25*l1*where);}
 c=mix(c,mix(cFar,cDeep,.5)*uDay.x,R*.30);gl_FragColor=vec4(rim(c,vS),1.);}`;

const VCOPY = `attribute vec2 p;varying vec2 vS;void main(){vS=p*.5+.5;gl_Position=vec4(p,.9999,1.);}`, COPY = `uniform sampler2D uSeaT;varying vec2 vS;void main(){gl_FragColor=vec4(texture2D(uSeaT,vS).rgb,1.);}`;
/** The sea is worked out on fewer points than the rest: it is soft by nature, and it is most of the picture. */
export const COARSE = 0.55;

export function makeIsoGL(canvas, noise) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: true, depth: true, stencil: false, preserveDrawingBuffer: false }); if (!gl) return null;
  const prog = (vs, fs, names) => { const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, HEAD + s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }, p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); names.forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const at = {}; return { p, u: n => (n in at ? at[n] : (at[n] = gl.getUniformLocation(p, n))) }; };
  const SOLID = ['p', 'n', 'c', 'e'], P = { solid: prog(VS, FS, SOLID), flat: prog(VS, FLAT, SOLID), sun: prog(VSUN, FSUN, SOLID), sea: prog(VSEA, SEA, ['p', 'w']), copy: prog(VCOPY, COPY, ['p']) };
  const tex = (wrap, mip) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip || gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); return t; };
  gl.activeTexture(gl.TEXTURE0); const nz = tex(gl.REPEAT, gl.LINEAR_MIPMAP_LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, noise); gl.generateMipmap(gl.TEXTURE_2D);
  const hull = tex(gl.CLAMP_TO_EDGE), coast = tex(gl.CLAMP_TO_EDGE), shade = tex(gl.CLAMP_TO_EDGE, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1024, 1024, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); const fb = gl.createFramebuffer(), rb = gl.createRenderbuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, shade, 0); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, 1024, 1024); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
  const wash = tex(gl.CLAMP_TO_EDGE), wb = gl.createFramebuffer(); let ww = 0, wh = 0, turn = 0; gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  const ZERO = [0, 0, 0], seaB = gl.createBuffer(), own = new Map();
  const load = (m, still) => { let o = own.get(m); if (!o) { o = { b: gl.createBuffer(), n: 0, size: 0 }; own.set(m, o); } if (still && o.n === m.n && !m.fresh) return o; m.fresh = false; gl.bindBuffer(gl.ARRAY_BUFFER, o.b); const d = m.bytes(); if (d.length > o.size || still) { o.size = still ? d.length : Math.ceil(d.length * 1.4); gl.bufferData(gl.ARRAY_BUFFER, o.size, still ? gl.STATIC_DRAW : gl.DYNAMIC_DRAW); } gl.bufferSubData(gl.ARRAY_BUFFER, 0, d); o.n = m.n; return o; };
  const bind = o => { gl.bindBuffer(gl.ARRAY_BUFFER, o.b); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, SIZE, 0); gl.vertexAttribPointer(1, 4, gl.BYTE, true, SIZE, 12); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, SIZE, 16); gl.vertexAttribPointer(3, 4, gl.FLOAT, false, SIZE, 20); for (let i = 0; i < 4; i++) gl.enableVertexAttribArray(i); };
  const E = {
    gl, corners: 0, free: m => { const o = own.get(m); if (o) { gl.deleteBuffer(o.b); own.delete(m); } },
    hull(size, bytes) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, hull); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, size, size, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, bytes); },
    coast(size, bytes) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, coast); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, size, size, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, bytes); },
    /** S: { w, h, cam, u, solids: [{ m, still, fade, from, n }], flats: m, land }. */
    draw(S) {
      const { cam: k, u: U } = S, d = S.w / S.W, seen = new Set(); E.corners = 0; const list = S.solids.map(q => ({ ...q, o: load(q.m, q.still) })), flats = S.flats?.n ? load(S.flats) : null;
      const on = p => { gl.useProgram(p.p); if (seen.has(p)) return p; seen.add(p); const f = p.u; gl.uniform3fv(f('uC[0]'), U.C); gl.uniform4f(f('uCam'), k.x, k.y, k.z, k.s * d); gl.uniform4f(f('uRot'), k.co, k.si, k.st, k.ct); gl.uniform4f(f('uScr'), k.cx * d, k.cy * d, S.w, S.h); gl.uniform4f(f('uDay'), ...U.day); gl.uniform3f(f('uSun'), ...U.sun); gl.uniform3f(f('uHue'), ...U.hue); gl.uniformMatrix3fv(f('uS'), false, U.S); gl.uniform4f(f('uSm'), ...U.sm); gl.uniform4fv(f('uLamp[0]'), U.lamps); gl.uniform3fv(f('uLampC[0]'), U.lampC); gl.uniform1f(f('uT'), U.t); gl.uniform1f(f('uSea'), U.sea); gl.uniform4f(f('uBox'), ...U.box); gl.uniform4f(f('uRun'), ...U.run); gl.uniform4f(f('uGround'), ...U.ground); gl.uniform1i(f('uNz'), 0); gl.uniform1i(f('uShade'), 1); gl.uniform1i(f('uHull'), 2); gl.uniform1i(f('uLand'), 3); gl.uniform4f(f('uCoast'), ...(U.coast || [0, 0, 0, 0])); return p; };
      const glasses = () => { gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, coast); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, hull); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, shade); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, nz); }, corners = c => { gl.bindBuffer(gl.ARRAY_BUFFER, seaB); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(c), gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 16, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 16, 8); gl.disableVertexAttribArray(2); gl.disableVertexAttribArray(3); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
      const part = (q, p) => { bind(q.o); const a = q.at || ZERO; if (p.moved !== a) { p.moved = a; gl.uniform3f(p.u('uAt'), ...a); } const n = q.count ?? q.o.n; if (n) gl.drawArrays(gl.TRIANGLES, q.from || 0, n); E.corners += n; };
      gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.colorMask(true, true, true, true);
      // What the sun sees. Every other picture is enough: nothing on deck is that fast.
      if (turn++ % 2 === 0) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, null); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, 1024, 1024); gl.clearColor(1, 1, 1, 1); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); on(P.sun); for (const q of list) if (!q.noshade) part(q, P.sun); }
      // The sea, small, on a glass of its own.
      { const a = Math.max(2, Math.round(S.w * COARSE)), b = Math.max(2, Math.round(S.h * COARSE)); gl.activeTexture(gl.TEXTURE4); if (a !== ww || b !== wh) { ww = a; wh = b; gl.bindTexture(gl.TEXTURE_2D, wash); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, a, b, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, wb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, wash, 0); } gl.bindTexture(gl.TEXTURE_2D, null); glasses(); gl.bindFramebuffer(gl.FRAMEBUFFER, wb); gl.viewport(0, 0, a, b); gl.disable(gl.DEPTH_TEST); on(P.sea); gl.uniform4f(P.sea.u('uCam'), k.x, k.y, k.z, k.s * d * COARSE); corners([[-1, 1, 0, 0], [1, 1, S.W, 0], [-1, -1, 0, S.H], [1, -1, S.W, S.H]].flatMap(([x, y, a, b]) => [x, y, ...k.floorAt(a, b, U.sea)])); gl.enable(gl.DEPTH_TEST); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, S.w, S.h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); glasses();
      on(P.solid); gl.uniform1f(P.solid.u('uFade'), 1); for (const q of list) if (!(q.fade < 1)) part(q, P.solid);
      // It goes in after the raft, so that nothing under the raft is painted twice.
      gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, wash); gl.useProgram(P.copy.p); gl.uniform1i(P.copy.u('uSeaT'), 4); corners([-1, 1, 0, 0, 1, 1, 0, 0, -1, -1, 0, 0, 1, -1, 0, 0]);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); if (flats && S.under) { gl.depthMask(false); on(P.flat); part({ o: flats, from: 0, count: S.under }, P.flat); gl.depthMask(true); }
      // What is thin because you are behind it: first how near it is, then its colour, so that it shows one layer only.
      for (const q of list) if (q.fade < 1) { on(P.solid); gl.colorMask(false, false, false, false); part(q, P.solid); gl.colorMask(true, true, true, true); gl.uniform1f(P.solid.u('uFade'), q.fade); part(q, P.solid); }
      if (flats && flats.n > (S.under || 0)) { gl.depthMask(false); on(P.flat); part({ o: flats, from: S.under || 0, count: flats.n - (S.under || 0) }, P.flat); } gl.depthMask(true);
    },
  };
  return E;
}
