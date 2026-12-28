// The painting machine for a dive, seen from the side. It borrows the glass of the raft's view.
// Metres: x across, y towards you, z up from the surface. What lies nearer to you stands a little lower on the glass, so that the tops of things show.
//
// What never moves (the bed, a wreck, coral) is painted once, in squares of 8 by 8 metres, one square to a picture at most, before you get there.
// Of each square three things are kept: what the day makes of it, its bare colour with how much sun falls on it, and which way it faces.
// From those a picture adds what does move: the light the waves throw, your jar, and every lamp. What swims is drawn whole each time.
import { INK } from '../look/hours.js';
import { SIZE } from './mesh.js';
export const TILE = 8;
const HEAD = `precision highp float;
uniform vec3 uC[8],uHue,uSun,uLampC[10];uniform vec4 uV,uScr,uD,uSm,uLamp[10],uFear,uRoof[3];uniform mat3 uS;uniform float uT,uFloor;uniform sampler2D uNz,uShade;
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
/* What is left of the day at a depth, and the colour of the water there. */
float amb(float y){return exp(-max(y-1.5,0.)/uD.y)*uD.x;}
vec3 sea(vec2 p){float y=max(p.y,0.),a=amb(y);vec3 c=mix(cWater*1.25,cDeep,sm(0.,8.,y));c=mix(c,dot(c,vec3(.3,.5,.2))*uHue*1.25,.66*sm(0.,6.,y));c=mix(INK*1.05+cDeep*uHue*.17*uD.x,c,.08+.92*sqrt(a));float b=(y-uD.z)/7.;c+=cWater*uHue*exp(-b*b)*.30*(.45+.55*uD.x);return mix(c,INK,sm(uD.z+3.,uD.z+16.,y)*.95);}
float edge(vec2 s,float y){return sm(.34,.80,length((s-.5)*vec2(1.12,1.)))*.66*sm(-3.,1.5,y);}
/* The dark that closes in. k: how much of the point there is to darken. */
vec3 rim(vec3 c,vec2 s,vec2 p,float k){c=mix(c,INK*.5*k,edge(s,p.y));if(uFear.w>.01){float r=length(p-uFear.xy)/uFear.z,q=(sm(.42,1.2,r)*.80+sm(1.1,3.4,r)*.14)*(.55+.45*uFear.w)*min(1.,uFear.w*3.);c=mix(c,vec3(.036,.010,.024)*k,q);}return c;}
float threads(vec2 p){float a=texture2D(uNz,p*.085+vec2(uT*.012,uT*.007)).x,b=texture2D(uNz,p*.085*1.3-vec2(uT*.010,-uT*.009)+.37).x;return sm(.10,.0,abs(a-b));}
/* The light of every lamp on a face. */
vec3 lamps(vec3 P,vec3 N){vec3 o=vec3(0.);for(int i=0;i<8;i++){vec4 L=uLamp[i];if(L.w<=0.)continue;vec3 d=L.xyz-P;float l=length(d);if(l>L.w)continue;float f=min(.80,1.-sm(.04,1.,l/L.w));o+=uLampC[i]*f*f*(.30+.70*max(0.,dot(N,d/max(l,.05))));}return o;}
`;
// ---- what stands still
const VS = `attribute vec3 p;attribute vec4 n,c,e;varying vec3 vP,vN,vK;varying vec4 vC,vE;
void main(){vP=p;vN=n.xyz;vC=c;vE=e;vec2 g=uScr.xy+vec2(p.x-uV.x,uV.y-p.z+p.y*uV.w)*uV.z;vK=vec3(g/uScr.zw,floor(n.w*127.+.5));gl_Position=vec4(vK.x*2.-1.,1.-vK.y*2.,-(p.y+p.z*uV.w)/50.,1.);}`;
const BAKE = `varying vec3 vP,vN,vK;varying vec4 vC,vE;
float far1(vec2 q){return dot(texture2D(uShade,q),vec4(1.,1./255.,1./65025.,1./16581375.));}
float sunlit(vec3 P){vec3 q=uS*(P-uSm.xyz);vec2 u=q.xy/uSm.w*.5+.5;if(u.x<.002||u.y<.002||u.x>.998||u.y>.998)return 1.;float z=min(q.z/uSm.w*.5+.5,.999)-.004;vec2 g=u*1024.-.5,f=fract(g);g=(floor(g)+.5)/1024.;float k=1./1024.;float a=step(z,far1(g)),b=step(z,far1(g+vec2(k,0.))),c=step(z,far1(g+vec2(0.,k))),d=step(z,far1(g+vec2(k,k)));return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
void main(){vec3 N=normalize(vN);if(N.y+N.z*.35<0.)N=-N;
#ifdef WAY
 gl_FragColor=vec4(N.x*.5+.5,N.z*.5+.5,clamp((vP.y+8.)/10.,0.,1.),1.);
#else
 float y=max(-vP.z,0.),k=vK.z;vec3 c=vC.rgb;float nl=dot(N,uSun),s=nl>0.?sunlit(vP+N*.04):0.,hit=s*sm(.0,.16,nl)*(.55+.45*nl),gr=texture2D(uNz,vP.xz*.13+vP.y*.21).x,lit=0.;c*=.90+.22*gr;
 if(k>.5&&k<1.5)lit=1.-sm(.012,.034,min(vE.x,vE.y));else if((k>1.5&&k<2.5)||(k>5.5&&k<6.5)){lit=(1.-sm(.010,.028,vE.y))*.6;c*=1.-.50*(1.-sm(.008,.024,vE.w-vE.y));c*=.86+.26*texture2D(uNz,vec2(vE.x*.11+vE.z,vE.y*1.7+c.r*7.)).y;}else if(k>2.5&&k<3.5)c*=1.-.5*(1.-sm(.010,.028,min(min(vE.x,vE.z-vE.x),min(vE.y,vE.w-vE.y))));
#ifdef BARE
 gl_FragColor=vec4(c*(1.+lit*.35),hit);
#else
 float tone=.13+.13*N.z+.95*hit+lit*(.10+.24*hit),a=amb(y);vec3 day=mix(cShade*.80,cLight*1.06,clamp(tone,0.,1.25));day=mix(day,day*uHue*1.10,.60*sm(0.,9.,y));vec3 o=c*day*(a*1.40+.040);
 /* The farther back, the more water lies between. */
 float back=max(0.,-vP.y-.2);o=mix(o,sea(vec2(vP.x,y))*(1.-.12*back/7.),1.-exp(-back*.17-.05*sm(0.,4.,back)));o=mix(o,c*1.05,vC.a);gl_FragColor=vec4(o,1.);
#endif
#endif
}`;
const VSUN = `attribute vec3 p;varying float vZ;void main(){vec3 q=uS*(p-uSm.xyz)/uSm.w;vZ=q.z*.5+.5;gl_Position=vec4(q.xy,q.z,1.);}`;
const FSUN = `varying float vZ;void main(){vec4 e=fract(vZ*vec4(1.,255.,65025.,16581375.));gl_FragColor=e-e.yzww*vec4(1./255.,1./255.,1./255.,0.);}`;
const VTILE = `attribute vec2 p;uniform vec3 uAt;varying vec2 vU,vP,vK;void main(){vU=vec2(p.x*.5+.5,p.y*.5+.5);vP=vec2(uAt.x+vU.x*uAt.z,-uAt.y+(1.-vU.y)*uAt.z);vec2 g=uScr.xy+vec2(vP.x-uV.x,uV.y+vP.y)*uV.z;vK=g/uScr.zw;gl_Position=vec4(vK.x*2.-1.,1.-vK.y*2.,.999,1.);}`;
const LAY = `uniform sampler2D uA,uB,uN;varying vec2 vU,vP,vK;void main(){vec4 a=texture2D(uA,vU);if(a.a<.004)discard;vec3 o=a.rgb;vec4 b=texture2D(uB,vU);float y=vP.y;
 o+=b.rgb*cLight*uHue*(b.a*threads(vP*vec2(1.,.55))*exp(-max(y,0.)/7.)*amb(y)*1.7*sm(-.02,.05,y-wave(vP.x)));
#ifdef LAMPS
 vec4 n=texture2D(uN,vU);if(n.a>.5){vec3 N=vec3(n.x*2.-1.,0.,n.y*2.-1.);N.y=sqrt(max(0.,1.-dot(N.xz,N.xz)));float d=n.z*10.-8.;o+=b.rgb*lamps(vec3(vP.x,d,-vP.y+d*uV.w),N)*exp(-max(0.,-d-.2)*.17);}
#endif
 gl_FragColor=vec4(rim(o,vK,vP,a.a),a.a);}`;
const BLACK = `varying vec2 vU,vP,vK;void main(){gl_FragColor=vec4(rim(INK*.12,vK,vP,1.),1.);}`;
// ---- what moves. uTurn: how it lies. uForm: how wide and tall it stands now, how far its tail swings, and where in the swing it is.
const VLIVE = `attribute vec3 p;attribute vec4 n,c,e;uniform vec4 uAt,uForm;uniform vec2 uTurn;varying vec3 vP,vN,vK;varying vec4 vC,vE;
void main(){float k=floor(n.w*127.+.5);vec3 q=p,N=n.xyz;if(k>7.5&&k<8.5){float h=e.y;q.x+=(sin(uT*.9+(p.x+uAt.x)*.6+h*.9)*.11+sin(uT*1.7+p.x+uAt.x+h*1.7)*.03)*h;}
 if(uForm.z>0.){float w=max(0.,.22-p.x),s=sin(uForm.w+p.x*4.4);q.y+=s*uForm.z*w;q.z+=s*uForm.z*w*.16;N.x+=cos(uForm.w+p.x*4.4)*uForm.z*w*1.6*sign(N.y);}
 q*=vec3(uForm.x,abs(uForm.x),uForm.y);N.x*=sign(uForm.x);q.xz=vec2(q.x*uTurn.x-q.z*uTurn.y,q.x*uTurn.y+q.z*uTurn.x);N.xz=vec2(N.x*uTurn.x-N.z*uTurn.y,N.x*uTurn.y+N.z*uTurn.x);
 vP=q*uAt.w+uAt.xyz;vN=N;vC=c;vE=e;vec2 g=uScr.xy+vec2(vP.x-uV.x,uV.y-vP.z+vP.y*uV.w)*uV.z;vK=vec3(g/uScr.zw,k);gl_Position=vec4(vK.x*2.-1.,1.-vK.y*2.,-(vP.y+vP.z*uV.w)/50.,1.);}`;
const LIVE = `varying vec3 vP,vN,vK;varying vec4 vC,vE;void main(){vec3 N=normalize(vN);if(N.y+N.z*.35<0.)N=-N;float y=-vP.z;vec3 c=vC.rgb;float wet=sm(-.02,.05,y-wave(vP.x)),s=1.;for(int i=0;i<3;i++){vec4 r=uRoof[i];if(vP.x>r.x&&vP.x<r.z&&y>r.y&&y<r.w)s=.12;}
 float nl=dot(N,uSun),hit=s*sm(.0,.16,nl)*(.55+.45*nl),k=vK.z,lit=0.;hit*=1.+1.2*wet*threads(vec2(vP.x,y*.55))*sm(-.1,.5,N.z)*exp(-max(y,0.)/7.);if(k>.5&&k<1.5)lit=1.-sm(.012,.034,min(vE.x,vE.y));else if(k>1.5&&k<2.5)c*=1.-.45*(1.-sm(.008,.024,vE.w-vE.y));
 float tone=.17+.13*N.z+.92*hit+lit*(.10+.2*hit),a=mix(uD.w*.72,amb(y)*1.15,wet);vec3 day=mix(cShade*.80,cLight*1.06,clamp(tone,0.,1.25));day=mix(day,day*uHue*1.10,wet*.55*sm(0.,9.,y));vec3 o=c*day*(a*1.16+.060)+c*min(lamps(vP,N),vec3(.95));o=mix(o,.70+(o-.70)*.30,step(.70,o));
 float back=max(0.,-vP.y-.2);o=mix(o,sea(vec2(vP.x,y))*(1.-.12*back/7.),wet*(1.-exp(-back*.22)));o=mix(o,c*1.05,vC.a);gl_FragColor=vec4(rim(o,vK.xy,vec2(vP.x,y),1.),1.);}`;
// ---- behind everything: water, light that falls in shafts, far slopes; and the sky over it, which is worked out only where there is any.
const VBG = `attribute vec2 p;varying vec2 vS;void main(){vS=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,.9999,1.);}`, AT = `vec2 q=vS*uScr.zw,p=vec2((q.x-uScr.x)/uV.z+uV.x,(q.y-uScr.y)/uV.z-uV.y);`;
const WATER = `varying vec2 vS;void main(){${AT}float W=wave(p.x);p.y=max(p.y,W);vec3 c=sea(p);
  for(int i=0;i<3;i++){float f=float(i),z=.30+.22*f,x=p.x*z+f*31.;float r=uFloor*(.62+.13*f)-6.*texture2D(uNz,vec2(x*.021,f*.31)).x-1.4*texture2D(uNz,vec2(x*.11,f*.2)).y+4.;float t=texture2D(uNz,vec2(x*.34,f*.13)).x;r-=sm(.56,.80,t)*(2.2+2.*f)*sm(3.,9.,r);c=mix(c,mix(c,INK*1.1,.26+.12*f)*.95,sm(0.,1.1-.25*f,p.y-r)*.66);}
  float u=p.x+p.y*.42,b=texture2D(uNz,vec2(u*.052+uT*.0022,.21)).x*texture2D(uNz,vec2(u*.15-uT*.003,.62)).x;c+=mix(cLight,cWater,.55)*uHue*sm(.20,.48,b)*exp(-p.y/8.5)*uD.x*.44;c+=cLight*.30*exp(-(p.y-W)*2.2)*uD.w;
 for(int i=0;i<10;i++){vec4 L=uLamp[i];if(L.w<=0.)continue;float r=length(p-vec2(L.x,-L.z))/L.w,k=1.-sm(0.,1.05,r);c+=uLampC[i]*k*k*(sea(p)*1.5+.045);}
 gl_FragColor=vec4(c,1.);}`;
const COPY = `uniform sampler2D uBack;varying vec2 vS;void main(){${AT}vec3 c;float W=wave(p.x);
 if(p.y<W){float k=clamp(-(p.y-W)/9.,0.,1.);c=mix(cLow,cTop,pow(k,.62));float cl=sm(.46,.74,texture2D(uNz,vec2(p.x*.020+uT*.001,p.y*.055)).x);c=mix(c,mix(cLow,cSun,.4),cl*.45);c=mix(c,mix(cFar,cLow,.4),exp(-k*9.)*.6);float hz=.9+uV.w*5.,v=(W-p.y)/hz;if(v<1.){float g=1./(1.06-v);vec3 e=mix(sea(vec2(0.))*.80,mix(mix(cLow,cFar,.5),sea(vec2(0.)),.3),pow(v,1.6));float n=texture2D(uNz,vec2(p.x*.05*g,g*.22-uT*.004)).y;e+=mix(cLow,cLight,.4)*sm(.55,.80,n)*.16*uD.w*(1.-v);c=mix(c,e,1.-sm(.96,1.,v));}}
 else c=texture2D(uBack,vec2(vS.x,1.-vS.y)).rgb;gl_FragColor=vec4(rim(c,vS,p,1.),1.);}`;
// For fishing: a wide sky with sun, moon, stars and slow clouds, and the open sea in front of it, down to where the water is cut open.
const VISTA = `uniform sampler2D uBack;uniform vec4 uSunAt,uMoonAt,uSky;varying vec2 vS;
float cl(vec2 q){return texture2D(uNz,q).x*.74+texture2D(uNz,q*2.3+.31).y*.21+texture2D(uNz,q*4.6+.7).x*.05;}
vec3 sky(vec2 q,float k,float r){float n=uMoonAt.w;vec3 c=mix(cLow,cTop,pow(k,.66));c=mix(c,mix(cFar,cLow,.55),exp(-k*7.)*.45);vec2 d=(q-uSunAt.xy)/uSky.x;float l=length(d*vec2(.8,1.));c+=cSun*(exp(-l*3.2)*.30+exp(-l*12.)*.28)*uSunAt.z;d=(q-uMoonAt.xy)/uSky.x;l=length(d);c+=vec3(.60,.70,.74)*(exp(-l*5.)*.16+exp(-l*22.)*.22)*uMoonAt.z;
 if(n>.02){vec2 g=q/(uSunAt.w*7.),i=floor(g),f=fract(g)-.5;float h=fract(sin(dot(i,vec2(127.1,311.7)))*43758.5),e=fract(h*91.7);vec2 o=(vec2(e,fract(h*37.3))-.5)*.6;c+=vec3(.86,.92,.88)*step(.955,h)*(1.-sm(.02,.10+.10*e,length(f-o)))*n*sm(.02,.3,k)*(.55+.45*sin(uT*(1.+2.*e)+h*40.));}
 float a=uSunAt.w,R=length(q-uSunAt.xy)/(23.*a);c=mix(c,min(cSun*1.10,vec3(1.)),(1.-sm(.95,1.04,R))*uSunAt.z);vec2 m=(q-uMoonAt.xy)/(17.*a);float M=1.-sm(.93,1.05,length(m)),cr=1.-sm(.90,1.10,length(m-vec2(.42,-.22)));c=mix(c,vec3(.93,.95,.86),clamp(M-cr*.86*M,0.,1.)*uMoonAt.z);
 /* Clouds: a few large banks, lit on the side of the sun, flat below. */
 vec2 L=normalize(vec2(uSunAt.x>0.?uSunAt.x:uMoonAt.x,uSunAt.x>0.?uSunAt.y:uMoonAt.y)-q+.01);for(int i=0;i<2;i++){float f=float(i),z=mix(.00034,.00060,f)/a;vec2 u=vec2(q.x*z+uSky.w*(1.6+f)+uT*(.0011+.0006*f)*(.4+uSky.z),q.y*z*2.1+f*.43);float D=cl(u)-.10*sm(.55,1.,k)-.16*(1.-sm(.02,.22,k))+.16*r,e=cl(u+L*vec2(.016,-.0)+vec2(0.,L.y*.030)),w=sm(.505,.60,D);float s=clamp(.5+(D-e)*7.,0.,1.);vec3 dark=mix(mix(cFar,cLow,.55),cShade,.30+.25*r),lit=mix(cLow,cLight*mix(.98,.42,n),.72);c=mix(c,mix(dark,lit,s*(1.-.6*r)),w*mix(.62,.86,f)*(1.-.25*n));}
 return c;}
void main(){${AT}vec3 c;float W=wave(p.x),wy=uScr.y+W*uV.z;
 if(q.y<wy){float hz=uSky.x,r=uSky.y;if(q.y<hz)c=sky(q,clamp((hz-q.y)/hz,0.,1.),r);else{
  /* The open sea: calm far off, with swells that come closer, and the sky in it. */
  float v=clamp((q.y-hz)/(wy-hz),0.,1.),g=1./(v*.92+.08);vec2 u=vec2((q.x-uScr.z*.5)/uV.z*.10*g,g*.55);float a=texture2D(uNz,u*vec2(.22,.60)+vec2(uT*.006,uT*.020)).x,b=texture2D(uNz,u*vec2(.55,1.7)-vec2(uT*.010,-uT*.030)).y,h=a*.62+b*.38;
  vec3 near=mix(sea(vec2(0.))*.92,cWater,.35),far=mix(mix(cFar,cLow,.45),near,.25);c=mix(far,near,pow(v,.55));vec3 up=sky(vec2(q.x,hz*.55),.45,r);c=mix(c,up,sm(.50,.72,h)*.34*(1.-.45*v));c*=1.-.20*sm(.52,.34,h)*sm(.05,.5,v);
  float sx=abs(q.x-uSunAt.x)/uScr.z,wd=.035+.10*v;float gl=sm(.60-.20*exp(-sx*sx/(wd*wd)),.72,b*.7+a*.3)*exp(-sx*sx/(wd*wd*2.2));c+=cSun*gl*.85*uSunAt.z*(1.-r);sx=abs(q.x-uMoonAt.x)/uScr.z;gl=sm(.42,.70,b*.7+a*.3)*exp(-sx*sx/(wd*wd*1.6));c+=vec3(.70,.78,.76)*gl*.5*uMoonAt.z;
  c=mix(mix(cLow,cFar,.35),c,sm(0.,.10,v)*.65+.35);c=mix(c,sea(vec2(0.))*1.05,sm(.86,1.,v)*.55);}
 }else c=texture2D(uBack,vec2(vS.x,1.-vS.y)).rgb;gl_FragColor=vec4(mix(rim(c,vS,p,1.),c,q.y<wy?.55:0.),1.);}`;
// Soft as it is, all that is worked out on half the points each way.
const BLIT = `uniform sampler2D uBack;varying vec2 vS;void main(){gl_FragColor=vec4(texture2D(uBack,vec2(vS.x,1.-vS.y)).rgb,1.);}`;
// Glows, and the skin of the water.
const FLAT = `varying vec3 vP,vN,vK;varying vec4 vC,vE;void main(){float a=vC.a;if(vK.z<4.5){float d=length(vE.xy/vE.zw*2.-1.);a*=pow(max(0.,1.-d),2.);gl_FragColor=vec4(vC.rgb*a,0.);}else gl_FragColor=vec4(rim(vC.rgb,vK.xy,vec2(vP.x,-vP.z),1.)*a,a);}`;

/** gl: the machine of the raft's view, for its glass. */
export function makeDeepGL(gl, noise) {
  const NAMES = ['p', 'n', 'c', 'e'], prog = (vs, fs, names = NAMES, def = '') => { const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, def + HEAD + s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }, p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); names.forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const at = {}; return { p, u: n => (n in at ? at[n] : (at[n] = gl.getUniformLocation(p, n))) }; };
  const P = { sun: prog(VSUN, FSUN), day: prog(VS, BAKE), bare: prog(VS, BAKE, NAMES, '#define BARE\n'), way: prog(VS, BAKE, NAMES, '#define WAY\n'), tile: prog(VTILE, LAY, ['p']), tileLit: prog(VTILE, LAY, ['p'], '#define LAMPS\n'), black: prog(VTILE, BLACK, ['p']), live: prog(VLIVE, LIVE), water: prog(VBG, WATER, ['p']), copy: prog(VBG, COPY, ['p']), flat: prog(VLIVE, FLAT) };
  const tex = (wrap, min) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, min === gl.NEAREST ? gl.NEAREST : gl.LINEAR); return t; };
  const room = (t, w, h) => { gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); }, use = (i, t) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); };
  const nz = tex(gl.REPEAT, gl.LINEAR_MIPMAP_LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, noise); gl.generateMipmap(gl.TEXTURE_2D);
  const CLAMP = gl.CLAMP_TO_EDGE, shade = tex(CLAMP, gl.NEAREST); room(shade, 1024, 1024); const target = () => ({ f: gl.createFramebuffer(), r: gl.createRenderbuffer(), n: 0 }), FS1 = target(), FA = target(), FB = target(), FW = gl.createFramebuffer(), back = tex(CLAMP, gl.LINEAR); let bw = 0, bh = 0, half = null, HF = null, hw = 0, hh = 0;
  /** Draws into a picture instead of on the glass. */
  const into = (F, t, n) => { gl.bindFramebuffer(gl.FRAMEBUFFER, F.f); if (F.n !== n) { F.n = n; gl.bindRenderbuffer(gl.RENDERBUFFER, F.r); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, n, n); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, F.r); } gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.viewport(0, 0, n, n); };
  const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, 1, 1, 1, -1, -1, 1, -1]), gl.STATIC_DRAW); const own = new Map();
  const load = (m, still) => { let o = own.get(m); if (!o) own.set(m, o = { b: gl.createBuffer(), n: -1, size: 0 }); if (still && o.n === m.n && !m.fresh) return o; m.fresh = false; const d = m.bytes(); gl.bindBuffer(gl.ARRAY_BUFFER, o.b); if (d.length > o.size) { o.size = still ? d.length : Math.ceil(d.length * 1.4); gl.bufferData(gl.ARRAY_BUFFER, o.size, still ? gl.STATIC_DRAW : gl.DYNAMIC_DRAW); } gl.bufferSubData(gl.ARRAY_BUFFER, 0, d); o.n = m.n; return o; };
  const bind = o => { gl.bindBuffer(gl.ARRAY_BUFFER, o.b); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, SIZE, 0); gl.vertexAttribPointer(1, 4, gl.BYTE, true, SIZE, 12); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, SIZE, 16); gl.vertexAttribPointer(3, 4, gl.FLOAT, false, SIZE, 20); for (let i = 0; i < 4; i++) gl.enableVertexAttribArray(i); }, flat4 = () => { gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0); gl.enableVertexAttribArray(0); for (let i = 1; i < 4; i++) gl.disableVertexAttribArray(i); };
  const LISTS = { uC: 3, uLampC: 3, uLamp: 4, uRoof: 4 };
  const E = {
    corners: 0, tiles: new Map(), spare: [], painted: 0, free: m => { const o = own.get(m); if (o) { gl.deleteBuffer(o.b); own.delete(m); } }, forget() { for (const q of E.tiles.values()) if (q.A) E.spare.push(q); E.tiles.clear(); },
    /** Tells a program all it asks for, once a picture. */
    tell(p, U) { gl.useProgram(p.p); if (p.seen === U) return p; p.seen = U; for (const k in U) { const q = U[k], n = LISTS[k], l = p.u(n ? k + '[0]' : k); if (l == null) continue; if (k === 'uS') gl.uniformMatrix3fv(l, false, q); else if (typeof q === 'number') gl.uniform1f(l, q); else if (n === 4 || (!n && q.length === 4)) gl.uniform4fv(l, q); else gl.uniform3fv(l, q); } for (const [k, i] of [['uNz', 0], ['uShade', 1], ['uBack', 2], ['uA', 3], ['uB', 4], ['uN', 5]]) if (p.u(k)) gl.uniform1i(p.u(k), i); return p; },
    /** Paints one square of what stands still. solids: [{ m, x0, x1 }]. sun: { dir, axes }. */
    bake(i, j, solids, U, sun, px, now) {
      const x = i * TILE, z = -j * TILE, key = `${i},${j}`, n = Math.min(1024, Math.ceil(px * TILE * 1.7 / 64) * 64), half = n >> 1, old = E.tiles.get(key); let q = old?.A ? old : E.spare.pop(); if (q && q.n !== n) { for (const t of [q.A, q.B, q.N]) gl.deleteTexture(t); q = null; } if (!q) { q = { n, A: tex(CLAMP, gl.LINEAR), B: tex(CLAMP, gl.LINEAR), N: tex(CLAMP, gl.NEAREST) }; room(q.A, n, n); room(q.B, half, half); room(q.N, half, half); } Object.assign(q, { i, j, x, z, now, used: now }); E.tiles.set(key, q);
      const R = TILE * 0.72 + 2.6, V = { ...U, uSun: sun.dir, uS: sun.axes, uSm: [x + TILE / 2, -1.5, z - TILE / 2, R] }, list = solids.filter(s => s.m.n && s.x1 > x - 5 && s.x0 < x + TILE + 5).map(s => load(s.m, true)), part = (o, p) => { bind(o); gl.drawArrays(gl.TRIANGLES, 0, o.n); };
      gl.disable(gl.BLEND); gl.disable(gl.STENCIL_TEST); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.colorMask(true, true, true, true); gl.clearDepth(1); use(1, null); use(0, nz); into(FS1, shade, 1024); gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); const s = E.tell(P.sun, V); for (const o of list) part(o, s);
      use(1, shade); for (const i of [3, 4, 5, 7]) use(i, null); gl.clearColor(0, 0, 0, 0); for (const [p, F, t, k] of [[P.day, FA, q.A, n], [P.bare, FB, q.B, half], [P.way, FB, q.N, half]]) { into(F, t, k); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); E.tell(p, V); gl.uniform4f(p.u('uV'), x, z, k / TILE, U.uV[3]); gl.uniform4f(p.u('uScr'), 0, 0, k, k); p.seen = null; for (const o of list) part(o, p); }
      E.painted++; gl.bindFramebuffer(gl.FRAMEBUFFER, null); return q;
    },
    /** S: { w, h, u, live: [{ m, still, at, turn, form }], tiles: [{ i, j, black }], flats }. */
    draw(S) {
      const U = S.u, v = U.uV; E.corners = 0; gl.disable(gl.BLEND); gl.disable(gl.STENCIL_TEST); gl.disable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.colorMask(true, true, true, true); gl.clearDepth(1); use(0, nz); use(1, shade);
      // The water behind is soft, so it is worked out on a third of the points each way.
      const a = Math.ceil(S.w / 3), b = Math.ceil(S.h / 3); use(2, null); if (a !== bw || b !== bh) { bw = a; bh = b; room(back, a, b); gl.bindFramebuffer(gl.FRAMEBUFFER, FW); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, back, 0); use(7, null); } flat4(); gl.bindFramebuffer(gl.FRAMEBUFFER, FW); gl.viewport(0, 0, a, b); E.tell(P.water, U); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (S.vista) { const c = Math.ceil(S.w / 2), d = Math.ceil(S.h / 2); if (!half) { half = tex(CLAMP, gl.LINEAR); HF = gl.createFramebuffer(); } if (c !== hw || d !== hh) { hw = c; hh = d; room(half, c, d); gl.bindFramebuffer(gl.FRAMEBUFFER, HF); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, half, 0); use(7, null); } gl.bindFramebuffer(gl.FRAMEBUFFER, HF); gl.viewport(0, 0, c, d); use(2, back); E.tell(P.vista ||= prog(VBG, VISTA, ['p']), U); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, S.w, S.h); gl.clear(gl.DEPTH_BUFFER_BIT); use(2, S.vista ? half : back); E.tell(S.vista ? (P.blit ||= prog(VBG, BLIT, ['p'])) : P.copy, U); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      for (const t of S.tiles) {
        const q = E.tiles.get(`${t.i},${t.j}`); if (!t.black && !q?.A) continue; let p = P.black; const x = t.i * TILE, z = -t.j * TILE; if (!t.black) { q.used = S.now; let lit = false; for (let i = 0; i < 8 && !lit; i++) { const L = U.uLamp, r = L[i * 4 + 3]; if (r > 0) lit = Math.hypot(Math.max(x - L[i * 4], 0, L[i * 4] - x - TILE), Math.max(L[i * 4 + 2] - z, 0, z - TILE - L[i * 4 + 2])) < r; } p = lit ? P.tileLit : P.tile; use(3, q.A); use(4, q.B); use(5, q.N); }
        E.tell(p, U); gl.uniform3f(p.u('uAt'), x, z, TILE); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); E.corners += 6;
      }
      gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); const p = E.tell(P.live, U), part = (q, p) => { const o = load(q.m, q.still); bind(o); gl.uniform4fv(p.u('uAt'), q.at || [0, 0, 0, 1]); gl.uniform2fv(p.u('uTurn'), q.turn || [1, 0]); gl.uniform4fv(p.u('uForm'), q.form || [1, 1, 0, 0]); gl.drawArrays(gl.TRIANGLES, 0, o.n); E.corners += o.n; };
      for (const q of S.live) if (q.m.n) part(q, p); if (S.flats?.n) { gl.enable(gl.BLEND); gl.depthMask(false); part({ m: S.flats }, E.tell(P.flat, U)); gl.depthMask(true); gl.disable(gl.BLEND); }
    },
  };
  return E;
}
