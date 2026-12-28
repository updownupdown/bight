// The painting machine for a dive in solid shapes, seen from the side. It borrows the glass of the raft's view, and its rough grain.
// Metres: x across, y towards you, z up from the surface. What lies nearer to you stands a little lower on the glass, so that the tops of things show.
import { INK } from '../look/hours.js';
import { SIZE } from './mesh.js';
const HEAD = `precision highp float;
uniform vec3 uC[8],uHue,uSun,uLampC[10];uniform vec4 uV,uScr,uD,uSm,uLamp[10],uFear;uniform mat3 uS;uniform float uT,uFloor;uniform sampler2D uNz,uShade;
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
float wave(float x){return .05*(sin(x*.9+uT*1.25)*.6+sin(x*1.7-uT*1.9)*.4);}
/* What is left of the day at a depth, and the colour of the water there: the same as in the painted dive. */
float amb(float y){return exp(-max(y-1.5,0.)/uD.y)*uD.x;}
vec3 sea(vec2 p){float y=max(p.y,0.),a=amb(y);vec3 c=mix(cWater*1.25,cDeep,sm(0.,8.,y));c=mix(c,dot(c,vec3(.3,.5,.2))*uHue*1.25,.62*sm(0.,6.,y));c=mix(INK*1.05+cDeep*uHue*.17*uD.x,c,.10+.90*sqrt(a));float b=(y-uD.z)/7.;c+=cWater*uHue*exp(-b*b)*.34*(.45+.55*uD.x);return mix(c,INK,sm(uD.z+4.,uD.z+20.,y)*.9);}
vec3 rim(vec3 c,vec2 s,vec2 p){float g=sm(.36,.80,length((s-.5)*vec2(1.12,1.)))*.62*sm(-3.,1.5,p.y);c=mix(c,INK*.5,g);if(uFear.w>.01){float r=length(p-uFear.xy)/uFear.z,q=(sm(.42,1.2,r)*.80+sm(1.1,3.4,r)*.14)*(.55+.45*uFear.w)*min(1.,uFear.w*3.);c=mix(c,vec3(.036,.010,.024),q);}return c;}
/* Light that the waves gather into moving threads. */
float threads(vec2 p){float a=texture2D(uNz,p*.085+vec2(uT*.012,uT*.007)).x,b=texture2D(uNz,p*.085*1.3-vec2(uT*.010,-uT*.009)+.37).x;return sm(.10,.0,abs(a-b));}
`;
const VS = `attribute vec3 p;attribute vec4 n,c,e;uniform vec4 uAt;varying vec3 vP,vN,vK;varying vec4 vC;
void main(){vP=p*uAt.w+uAt.xyz;float k=floor(n.w*127.+.5);if(k>7.5&&k<8.5){float h=e.y;vP.x+=(sin(uT*.9+p.x*.6+h*.9)*.11+sin(uT*1.7+p.x+h*1.7)*.03)*h;}vN=n.xyz;vC=c;vec2 g=uScr.xy+vec2(vP.x-uV.x,uV.y-vP.z+vP.y*uV.w)*uV.z;vK=vec3(g/uScr.zw,k);gl_Position=vec4(vK.x*2.-1.,1.-vK.y*2.,-(vP.y+vP.z*uV.w)/50.,1.);}`;
const FS = `uniform float uFade;varying vec3 vP,vN,vK;varying vec4 vC;
float far1(vec2 q){return dot(texture2D(uShade,q),vec4(1.,1./255.,1./65025.,1./16581375.));}
float sunlit(vec3 P){vec3 q=uS*(P-uSm.xyz);vec2 u=q.xy/uSm.w*.5+.5;if(u.x<.002||u.y<.002||u.x>.998||u.y>.998)return 1.;float z=min(q.z/uSm.w*.5+.5,.999)-.004;vec2 g=u*1024.-.5,f=fract(g);g=(floor(g)+.5)/1024.;float k=1./1024.;float a=step(z,far1(g)),b=step(z,far1(g+vec2(k,0.))),c=step(z,far1(g+vec2(0.,k))),d=step(z,far1(g+vec2(k,k)));return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
void main(){vec3 N=normalize(vN);if(N.y+N.z*.35<0.)N=-N;float y=-vP.z;vec3 c=vC.rgb;float wet=sm(-.02,.05,y-wave(vP.x));
 float nl=dot(N,uSun),s=nl>0.?sunlit(vP+N*.04):0.,hit=s*sm(.0,.16,nl)*(.55+.45*nl);
 float th=wet*threads(vP.xy+vec2(vP.z*.35,0.))*sm(-.1,.5,N.z)*exp(-y/7.);hit*=1.+1.7*th;float gr=texture2D(uNz,vP.xz*.13+vP.y*.21).x;
 float tone=.15+.13*N.z+.95*hit+(gr-.5)*.16,a=mix(uD.w*.72,amb(y)*1.10,wet);vec3 day=mix(cShade*.80,cLight*1.06,clamp(tone,0.,1.25));day=mix(day,day*uHue*1.10,wet*.55*sm(0.,9.,y));vec3 o=c*day*(a*1.35+.045);
 for(int i=0;i<7;i++){vec4 L=uLamp[i];if(L.w<=0.)continue;vec3 d=L.xyz-vP;float l=length(d);if(l>L.w)continue;float f=min(.80,1.-sm(.04,1.,l/L.w));o+=c*uLampC[i]*f*f*(.30+.70*max(0.,dot(N,d/max(l,.05))));}
 // The farther back, the more water lies between.
 float back=max(0.,-vP.y-.2);o=mix(o,sea(vec2(vP.x,y))*(1.-.12*back/7.),wet*(1.-exp(-back*.17-.05*sm(0.,4.,back))));
 o=mix(o,c*1.05,vC.a);gl_FragColor=vec4(rim(o,vK.xy,vec2(vP.x,y))*uFade,uFade);}`;
const VSUN = `attribute vec3 p;uniform vec4 uAt;varying float vZ;void main(){vec3 q=uS*(p*uAt.w+uAt.xyz-uSm.xyz)/uSm.w;vZ=q.z*.5+.5;gl_Position=vec4(q.xy,q.z,1.);}`;
const FSUN = `varying float vZ;void main(){vec4 e=fract(vZ*vec4(1.,255.,65025.,16581375.));gl_FragColor=e-e.yzww*vec4(1./255.,1./255.,1./255.,0.);}`;
// Behind everything: sky over the water, water under it, light that falls in shafts, and far slopes.
const VBG = `attribute vec2 p;varying vec2 vS;void main(){vS=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,.9999,1.);}`;
const BG = `varying vec2 vS;void main(){vec2 q=vS*uScr.zw,p=vec2((q.x-uScr.x)/uV.z+uV.x,(q.y-uScr.y)/uV.z-uV.y);float W=wave(p.x);vec3 c;
 if(p.y<W){float k=clamp(-(p.y-W)/9.,0.,1.);c=mix(cLow,cTop,pow(k,.62));float cl=sm(.46,.74,texture2D(uNz,vec2(p.x*.020+uT*.001,p.y*.055)).x);c=mix(c,mix(cLow,cSun,.4),cl*.45);c=mix(c,mix(cFar,cLow,.4),exp(-k*9.)*.6);float hz=.9+uV.w*5.,v=(W-p.y)/hz;if(v<1.){float g=1./(1.06-v);vec3 e=mix(sea(vec2(0.))*.80,mix(mix(cLow,cFar,.5),sea(vec2(0.)),.3),pow(v,1.6));float n=texture2D(uNz,vec2(p.x*.05*g,g*.22-uT*.004)).y;e+=mix(cLow,cLight,.4)*sm(.55,.80,n)*.16*uD.w*(1.-v);c=mix(c,e,1.-sm(.96,1.,v));}}
 else{c=sea(p);float a=amb(p.y);
  for(int i=0;i<3;i++){float f=float(i),z=.30+.22*f,x=p.x*z+uV.x*(1.-z)*.0+f*31.;float r=uFloor*(.62+.13*f)-6.*texture2D(uNz,vec2(x*.021+uV.x*.004*(2.-f),f*.31)).x-1.4*texture2D(uNz,vec2(x*.11,f*.2)).y+4.;c=mix(c,mix(c,INK*1.1,.30+.10*f)*.96,sm(0.,.9-.2*f,p.y-r)*.62);}
  float u=p.x+p.y*.42,b=texture2D(uNz,vec2(u*.045+uT*.0022,.21)).x*texture2D(uNz,vec2(u*.11-uT*.003,.62)).x;c+=mix(cLight,cWater,.45)*sm(.20,.46,b)*exp(-p.y/8.)*uD.x*.72;
  c+=cLight*.30*exp(-(p.y-W)*2.2)*uD.w;}
 for(int i=0;i<10;i++){vec4 L=uLamp[i];if(L.w<=0.)continue;float r=length(p-vec2(L.x,-L.z))/L.w,k=1.-sm(0.,1.05,r);c+=uLampC[i]*k*k*(sea(p)*1.5+.045);}
 gl_FragColor=vec4(rim(c,vS,p),1.);}`;
const COPY = `uniform sampler2D uBack;varying vec2 vS;void main(){gl_FragColor=vec4(texture2D(uBack,vec2(vS.x,1.-vS.y)).rgb,1.);}`;
// Glows, and the skin of the water.
const FLAT = `varying vec3 vP,vN,vK;varying vec4 vC;varying vec4 vE;void main(){float a=vC.a;if(vK.z<4.5){float d=length(vE.xy/vE.zw*2.-1.);a*=pow(max(0.,1.-d),2.);gl_FragColor=vec4(vC.rgb*a,0.);}else gl_FragColor=vec4(rim(vC.rgb,vK.xy,vec2(vP.x,-vP.z))*a,a);}`;

/** iso: the machine of the raft's view, for its glass and its buffers. */
export function makeDeepGL(gl, noise) {
  const NAMES = ['p', 'n', 'c', 'e'], prog = (vs, fs, names = NAMES) => { const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, HEAD + s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }, p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); names.forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const at = {}; return { p, u: n => (n in at ? at[n] : (at[n] = gl.getUniformLocation(p, n))) }; };
  const P = { solid: prog(VS, FS), sun: prog(VSUN, FSUN), bg: prog(VBG, BG, ['p']), copy: prog(VBG, COPY, ['p']), flat: prog(VS.replace('varying vec4 vC;', 'varying vec4 vC,vE;').replace('vC=c;', 'vC=c;vE=e;'), FLAT) };
  const tex = (wrap, min) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, min === gl.NEAREST ? gl.NEAREST : gl.LINEAR); return t; };
  const nz = tex(gl.REPEAT, gl.LINEAR_MIPMAP_LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, noise); gl.generateMipmap(gl.TEXTURE_2D);
  const shade = tex(gl.CLAMP_TO_EDGE, gl.NEAREST); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1024, 1024, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); const fb = gl.createFramebuffer(), rb = gl.createRenderbuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, shade, 0); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, 1024, 1024); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindRenderbuffer(gl.RENDERBUFFER, null);
  const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, 1, 1, 1, -1, -1, 1, -1]), gl.STATIC_DRAW); const back = tex(gl.CLAMP_TO_EDGE, gl.LINEAR), bb = gl.createFramebuffer(); let bw = 0, bh = 0; const own = new Map(), HERE = [0, 0, 0, 1]; let beat = 0, cast = null;
  const load = (m, still) => { let o = own.get(m); if (!o) own.set(m, o = { b: gl.createBuffer(), n: -1, size: 0 }); if (still && o.n === m.n && !m.fresh) return o; m.fresh = false; const d = m.bytes(); gl.bindBuffer(gl.ARRAY_BUFFER, o.b); if (d.length > o.size) { o.size = still ? d.length : Math.ceil(d.length * 1.4); gl.bufferData(gl.ARRAY_BUFFER, o.size, still ? gl.STATIC_DRAW : gl.DYNAMIC_DRAW); } gl.bufferSubData(gl.ARRAY_BUFFER, 0, d); o.n = m.n; return o; };
  const bind = o => { gl.bindBuffer(gl.ARRAY_BUFFER, o.b); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, SIZE, 0); gl.vertexAttribPointer(1, 4, gl.BYTE, true, SIZE, 12); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, SIZE, 16); gl.vertexAttribPointer(3, 4, gl.FLOAT, false, SIZE, 20); for (let i = 0; i < 4; i++) gl.enableVertexAttribArray(i); };
  const E = {
    corners: 0, free: m => { const o = own.get(m); if (o) { gl.deleteBuffer(o.b); own.delete(m); } },
    /** S: { w, h, u, solids: [{ m, still, at: [x, y, z, size], fade, noshade, x0, x1 }], flats, plain }. x0 and x1: what it fills across, to leave out what can't be seen. */
    draw(S) {
      const U = S.u, seen = new Set(), v = U.uV, half = [v[0] - U.uScr[0] / v[2] - 1, v[0] + (S.w - U.uScr[0]) / v[2] + 1], all = S.solids.filter(q => q.m.n && !(q.x1 < half[0] || q.x0 > half[1])).map(q => ({ ...q, o: load(q.m, q.still) })), flats = S.flats?.n ? load(S.flats) : null; E.corners = 0;
      const on = p => { gl.useProgram(p.p); if (seen.has(p)) return p; seen.add(p); for (const [k, q] of Object.entries(U)) { const l = p.u(k === 'uC' || k === 'uLampC' || k === 'uLamp' ? k + '[0]' : k); if (l == null) continue; if (k === 'uS') gl.uniformMatrix3fv(l, false, q); else if (typeof q === 'number') gl.uniform1f(l, q); else if (k === 'uC' || k === 'uLampC') gl.uniform3fv(l, q); else if (k === 'uLamp' || q.length === 4) gl.uniform4fv(l, q); else gl.uniform3fv(l, q); } gl.uniform1i(p.u('uNz'), 0); gl.uniform1i(p.u('uShade'), 1); return p; };
      const part = (q, p) => { bind(q.o); gl.uniform4fv(p.u('uAt'), q.at || HERE); gl.drawArrays(gl.TRIANGLES, 0, q.o.n); E.corners += q.o.n; };
      gl.disable(gl.BLEND); gl.disable(gl.STENCIL_TEST); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.colorMask(true, true, true, true); gl.clearDepth(1); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, null);
      const fill = p => { on(p); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0); gl.enableVertexAttribArray(0); for (let i = 1; i < 4; i++) gl.disableVertexAttribArray(i); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
      // The water behind is soft, so it is worked out on a third of the points each way. Close to the surface it needs all of them.
      const sharp = -U.uV[1] - U.uScr[1] / v[2] < 0.3, a = Math.ceil(S.w / 3), b = Math.ceil(S.h / 3); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, nz);
      if (!sharp) { if (a !== bw || b !== bh) { bw = a; bh = b; gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, back); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, a, b, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, bb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, back, 0); } gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, null); gl.bindFramebuffer(gl.FRAMEBUFFER, bb); gl.viewport(0, 0, a, b); gl.disable(gl.DEPTH_TEST); fill(P.bg); gl.enable(gl.DEPTH_TEST); gl.bindTexture(gl.TEXTURE_2D, back); }
      if (U.uD[0] > 0.02 && !(beat++ % 2 && cast && cast[0] === U.uSm[0] && cast[2] === U.uSm[2])) { cast = U.uSm; gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, 1024, 1024); gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); on(P.sun); for (const q of all) if (!q.noshade) part(q, P.sun); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, S.w, S.h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, shade); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, nz);
      on(P.solid); gl.uniform1f(P.solid.u('uFade'), 1); for (const q of all) if (!(q.fade < 1)) part(q, P.solid);
      // The water behind, only where nothing stands before it.
      if (sharp) fill(P.bg); else { gl.useProgram(P.copy.p); gl.uniform1i(P.copy.u('uBack'), 2); fill(P.copy); }
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); for (const q of all) if (q.fade < 1) { on(P.solid); gl.uniform1f(P.solid.u('uFade'), q.fade); part(q, P.solid); }
      if (flats) { gl.depthMask(false); on(P.flat); part({ o: flats }, P.flat); gl.depthMask(true); } gl.disable(gl.BLEND);
    },
  };
  return E;
}
