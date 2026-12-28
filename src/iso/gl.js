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
const VS = `attribute vec3 p;attribute vec4 n,c,e;varying vec3 vP,vN;varying vec4 vC,vE;varying vec3 vK;${PLACE}
void main(){vP=p;vN=n.xyz;vC=c;vE=e;vec3 q=look(p);vK=vec3(q.xy*vec2(.5,-.5)+.5,floor(n.w*127.+.5));gl_Position=vec4(q,1.);}`;
const FS = LIGHT + `uniform float uFade;varying vec3 vP,vN;varying vec4 vC,vE;varying vec3 vK;
void main(){vec3 N=normalize(vN),V=vec3(uRot.y*uRot.w,uRot.x*uRot.w,uRot.z);if(dot(N,V)<0.)N=-N;float px=1./uCam.w,k=vK.z;vec3 c=vC.rgb;
 float nl=dot(N,uSun),s=nl>0.?sunlit(vP+N*.02,.0035):0.;float hit=s*sm(.0,.14,nl)*(.60+.40*nl),tone=.20+.16*N.z+.70*hit;
 float gr=texture2D(uNz,vP.xy*.11+vP.z*.23).x;tone+=(gr-.5)*.13;
 // Edges and seams. They never get thinner than the glass can show.
 float w1=max(px*1.3,.013),w2=max(px*1.1,.016);
 if(k>.5&&k<1.5){float d=min(vE.x,vE.y);float a=1.-sm(w1*.6,w1*1.5,d);tone+=a*(.16+.40*hit);}
 else if((k>1.5&&k<2.5)||k>5.5){float a=1.-sm(w1*.5,w1*1.4,vE.y);tone+=a*(.05+.14*hit);float b=1.-sm(w2*.5,w2*1.3,min(vE.w-vE.y,k>5.5?9.:min(vE.x,vE.z-vE.x)));c*=1.-.46*b;float g=texture2D(uNz,vec2(vE.x*.13+vE.z,vE.y*1.9+c.r*7.)).y;c*=.93+.15*g;c*=1.-.20*sm(.63,.68,texture2D(uNz,vec2(vE.x*.35+c.g*9.,vE.y*3.1+c.r*17.)).z)*step(12.*px,.5);}
 else if(k>2.5&&k<3.5){float b=1.-sm(w2*.5,w2*1.4,min(min(vE.x,vE.z-vE.x),min(vE.y,vE.w-vE.y)));c*=1.-.5*b;}
 vec3 o=c*mix(cShade*.84,cLight*1.06,clamp(tone,0.,1.15))*uDay.x*(.66+.38*sm(.1,.75,tone));
 for(int i=0;i<8;i++){vec4 L=uLamp[i];if(L.w<=0.)continue;vec3 d=L.xyz-vP;float l=length(d),f=1.-sm(.05,1.,l/L.w);f*=f*(.45+.55*max(0.,dot(N,d/max(l,.05))));o+=c*uLampC[i]*f;}
 o=mix(o,c*1.05,vC.a);if(vP.z<uSea)o=mix(o,mix(cWater,cDeep,.6)*uDay.x*.8,min(.92,.35+(uSea-vP.z)*2.6));
 gl_FragColor=vec4(rim(o,vK.xy)*uFade,uFade);}`;
// Light things and flat things that lie over the rest: glows, foam, rain, the shadows of fish. Edge kind 4 is a soft round, 5 a flat patch.
const FLAT = LIGHT + `varying vec3 vP,vN;varying vec4 vC,vE;varying vec3 vK;void main(){float a=vC.a;if(vK.z<4.5){float d=length(vE.xy/vE.zw*2.-1.);a*=pow(max(0.,1.-d),2.);gl_FragColor=vec4(vC.rgb*a,0.);return;}gl_FragColor=vec4(rim(vC.rgb,vK.xy)*a,a);}`;
const VSUN = `attribute vec3 p;varying float vZ;void main(){vec3 q=uS*(p-uSm.xyz)/uSm.w;vZ=q.z*.5+.5;gl_Position=vec4(q.xy,q.z,1.);}`;
const FSUN = `varying float vZ;void main(){vec4 e=fract(vZ*vec4(1.,255.,65025.,16581375.));gl_FragColor=e-e.yzww*vec4(1./255.,1./255.,1./255.,0.);}`;
// The sea. vW: metres, on the level of the water. uHull: how far it is to the raft, 0 to 1 over 3 m. uRun: how far you have sailed.
const VSEA = `attribute vec2 p;attribute vec2 w;varying vec2 vW,vS;void main(){vW=w;vS=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,.9999,1.);}`;
const SEA = LIGHT + `uniform sampler2D uHull;uniform vec4 uBox,uRun,uGround;varying vec2 vW,vS;
void main(){vec2 p=vW,q=p+uRun.xy;float N=uDay.y,R=uDay.z;vec2 wd=uRun.zw;float f=length(wd);vec2 u=wd/max(f,.001);
 float big=texture2D(uNz,q*.0125+uT*.0009).x,mid=texture2D(uNz,q*.041-uT*.0035*u).y;vec2 bend=vec2(mid,big)-.5;
 vec3 deep=mix(cDeep*vec3(.62,.86,1.05),INK,.22+.34*N),lift=mix(cWater,cDeep,.30)*mix(1.,.72,N);vec3 c=mix(deep,lift*1.10,sm(.28,.70,big+.35*(mid-.5))*.80);c=mix(c,dot(c,vec3(.3,.5,.2))*uHue*1.2,.42);
 // Shallow ground: the light comes back up from it.
 float gr=uGround.x*sm(.32,.70,texture2D(uNz,q*.021+.37).x+.2*(mid-.5));c=mix(c,mix(cWater*1.3,cLight*vec3(.46,.80,.70),.30)*uDay.x*(.9+.2*mid),gr*.7);
 // The raft's shadow lies in the water a little broken.
 float sh=sunlit(vec3(p+bend*.55,uSea),.004);c=mix(c,mix(deep,INK,.45),(1.-sh)*.62*(1.-N*.6)*(1.-R*.7));
 vec2 h=(p-uBox.xy)/uBox.zw;float d=h.x>0.&&h.y>0.&&h.x<1.&&h.y<1.?texture2D(uHull,h).r*3.:3.;c=mix(c,mix(deep,INK,.6),(1.-sm(0.,.75,d))*.55);
 // Crests: short strokes of light across the wind, bent and broken, each fading at its ends. Smaller ones between them.
 float al=dot(q,u),ac=dot(q,vec2(-u.y,u.x)),px=1./uCam.w,where=sm(.46,.70,texture2D(uNz,q*.023+.6-uT*.002).x+.16*(f-.8));
 float w1=al*.62+sin(ac*.23+al*.11)*1.1+sin(ac*.61+sin(al*.37)*1.3+uT*.10)*.42+sin(ac*1.31+al*.5)*.14-uT*.16*(.5+f),r1=floor(w1),h1=texture2D(uNz,vec2(ac*.060+r1*.37,r1*.173)).y,t1=max(.030,px*1.15*.62);float l1=(1.-sm(t1*.45,t1*1.25,abs(fract(w1)-.5)))*sm(.53,.63,h1);
 float w3=al*1.55+sin(ac*.41+al*.23+2.)*1.2+sin(ac*1.23+sin(al*.71)*1.2-uT*.13)*.40+sin(ac*2.9+al)*.12-uT*.30*(.4+f),r3=floor(w3),h3=texture2D(uNz,vec2(ac*.12+r3*.41,r3*.231+.4)).y,t3=max(.045,px*1.0*1.55);float l2=(1.-sm(t3*.4,t3*1.2,abs(fract(w3)-.5)))*sm(.55,.66,h3);
 vec3 bright=mix(cLow,cLight,.55)*mix(1.,.55,N)*uDay.x;c+=(bright-c*.6)*(l1*(.16+.44*where)+l2*(.05+.20*where))*(1.-.5*R);c+=cSun*l1*sm(.55,.80,texture2D(uNz,q*.017+.2).x)*.25*uDay.x;
 // Foam where the sea meets the wood: a thin line that breathes, and a paler one behind it.
 float br=.035*sin(uT*1.1+q.x*1.7+q.y*1.3),n3=texture2D(uNz,q*.16+uT*.01).x;float w=max(.022,1./uCam.w);float e1=(1.-sm(w,w*2.2,abs(d-.10-br-.10*(n3-.5))))*sm(.30,.44,n3+.16*f),e2=(1.-sm(w,w*2.,abs(d-.42-br*2.-.35*(n3-.5))))*sm(.44,.60,n3+.1*f);if(d<2.9)c=mix(c,bright*1.12,max(e1*.92,e2*.42));
 for(int i=0;i<8;i++){vec4 L=uLamp[i];if(L.w<=0.)continue;float r=length(vec3(p,uSea)-L.xyz)/(L.w*1.35),k=1.-sm(0.,1.,r);c+=uLampC[i]*k*k*(lift*.62+.035+.34*l2+.25*l1*where);}
 c=mix(c,mix(cFar,cDeep,.5)*uDay.x,R*.30);gl_FragColor=vec4(rim(c,vS),1.);}`;

export function makeIsoGL(canvas, noise) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: true, depth: true, stencil: false, preserveDrawingBuffer: false }); if (!gl) return null;
  const prog = (vs, fs, names) => { const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, HEAD + s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }, p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); names.forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const at = {}; return { p, u: n => (n in at ? at[n] : (at[n] = gl.getUniformLocation(p, n))) }; };
  const SOLID = ['p', 'n', 'c', 'e'], P = { solid: prog(VS, FS, SOLID), flat: prog(VS, FLAT, SOLID), sun: prog(VSUN, FSUN, SOLID), sea: prog(VSEA, SEA, ['p', 'w']) };
  const tex = (wrap, mip) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip || gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); return t; };
  gl.activeTexture(gl.TEXTURE0); const nz = tex(gl.REPEAT, gl.LINEAR_MIPMAP_LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, noise); gl.generateMipmap(gl.TEXTURE_2D);
  const hull = tex(gl.CLAMP_TO_EDGE), shade = tex(gl.CLAMP_TO_EDGE, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1024, 1024, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); const fb = gl.createFramebuffer(), rb = gl.createRenderbuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, shade, 0); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, 1024, 1024); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
  const seaB = gl.createBuffer(), own = new Map();
  const load = (m, still) => { let o = own.get(m); if (!o) { o = { b: gl.createBuffer(), n: 0, size: 0 }; own.set(m, o); } if (still && o.n === m.n && !m.fresh) return o; m.fresh = false; gl.bindBuffer(gl.ARRAY_BUFFER, o.b); const d = m.bytes(); if (d.length > o.size || still) { o.size = still ? d.length : Math.ceil(d.length * 1.4); gl.bufferData(gl.ARRAY_BUFFER, o.size, still ? gl.STATIC_DRAW : gl.DYNAMIC_DRAW); } gl.bufferSubData(gl.ARRAY_BUFFER, 0, d); o.n = m.n; return o; };
  const bind = o => { gl.bindBuffer(gl.ARRAY_BUFFER, o.b); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, SIZE, 0); gl.vertexAttribPointer(1, 4, gl.BYTE, true, SIZE, 12); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, SIZE, 16); gl.vertexAttribPointer(3, 4, gl.FLOAT, false, SIZE, 20); for (let i = 0; i < 4; i++) gl.enableVertexAttribArray(i); };
  const E = {
    gl, corners: 0, free: m => { const o = own.get(m); if (o) { gl.deleteBuffer(o.b); own.delete(m); } },
    hull(size, bytes) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, hull); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, size, size, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, bytes); },
    /** S: { w, h, cam, u, solids: [{ m, still, fade, from, n }], flats: m, land }. */
    draw(S) {
      const { cam: k, u: U } = S, d = S.w / S.W, seen = new Set(); E.corners = 0; const list = S.solids.map(q => ({ ...q, o: load(q.m, q.still) })), flats = S.flats?.n ? load(S.flats) : null;
      const on = p => { gl.useProgram(p.p); if (seen.has(p)) return p; seen.add(p); const f = p.u; gl.uniform3fv(f('uC[0]'), U.C); gl.uniform4f(f('uCam'), k.x, k.y, k.z, k.s * d); gl.uniform4f(f('uRot'), k.co, k.si, k.st, k.ct); gl.uniform4f(f('uScr'), k.cx * d, k.cy * d, S.w, S.h); gl.uniform4f(f('uDay'), ...U.day); gl.uniform3f(f('uSun'), ...U.sun); gl.uniform3f(f('uHue'), ...U.hue); gl.uniformMatrix3fv(f('uS'), false, U.S); gl.uniform4f(f('uSm'), ...U.sm); gl.uniform4fv(f('uLamp[0]'), U.lamps); gl.uniform3fv(f('uLampC[0]'), U.lampC); gl.uniform1f(f('uT'), U.t); gl.uniform1f(f('uSea'), U.sea); gl.uniform4f(f('uBox'), ...U.box); gl.uniform4f(f('uRun'), ...U.run); gl.uniform4f(f('uGround'), ...U.ground); gl.uniform1i(f('uNz'), 0); gl.uniform1i(f('uShade'), 1); gl.uniform1i(f('uHull'), 2); return p; };
      const part = q => { bind(q.o); const n = q.count ?? q.o.n; if (n) gl.drawArrays(gl.TRIANGLES, q.from || 0, n); E.corners += n; };
      gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.colorMask(true, true, true, true);
      // What the sun sees.
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, null); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, 1024, 1024); gl.clearColor(1, 1, 1, 1); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); on(P.sun); for (const q of list) if (!q.noshade) part(q);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, S.w, S.h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, hull); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, shade); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, nz);
      on(P.solid); gl.uniform1f(P.solid.u('uFade'), 1); for (const q of list) if (!(q.fade < 1)) part(q);
      // The sea goes in after the raft, so that nothing under the raft is worked out twice.
      on(P.sea); { const c = [[-1, 1, 0, 0], [1, 1, S.W, 0], [-1, -1, 0, S.H], [1, -1, S.W, S.H]].flatMap(([x, y, a, b]) => [x, y, ...k.floorAt(a, b, U.sea)]); gl.bindBuffer(gl.ARRAY_BUFFER, seaB); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(c), gl.DYNAMIC_DRAW); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 16, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 16, 8); gl.disableVertexAttribArray(2); gl.disableVertexAttribArray(3); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); if (flats && S.under) { gl.depthMask(false); on(P.flat); part({ o: flats, from: 0, count: S.under }); gl.depthMask(true); }
      // What is thin because you are behind it: first how near it is, then its colour, so that it shows one layer only.
      for (const q of list) if (q.fade < 1) { on(P.solid); gl.colorMask(false, false, false, false); part(q); gl.colorMask(true, true, true, true); gl.uniform1f(P.solid.u('uFade'), q.fade); part(q); }
      if (flats && flats.n > (S.under || 0)) { gl.depthMask(false); on(P.flat); part({ o: flats, from: S.under || 0, count: flats.n - (S.under || 0) }); } gl.depthMask(true);
    },
  };
  return E;
}
