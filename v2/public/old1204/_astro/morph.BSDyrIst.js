const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["_astro/typeHero.DkW-kqf7.js","_astro/preload-helper.BsSpKSSG.js","_astro/typeKit.BDTX0zOu.js"])))=>i.map(i=>d[i]);
import{_ as Pu}from"./preload-helper.BsSpKSSG.js";import{m as iv}from"./sfx.CkqvkYbP.js";function lv(l0,Wa){const ir=l0.replace(/\/\*[\s\S]*?\*\//g,"").split(`
`).map(Z0=>Z0.replace(/\/\/.*$/,"")),Ka=[],s0=[];for(const Z0 of ir){const lt=/^\s*#\s*(ifdef|ifndef|else|endif)\b\s*(\w*)/.exec(Z0);if(!lt){s0.every(to=>to)&&Z0.trim()&&Ka.push(Z0);continue}lt[1]==="ifdef"?s0.push(Wa.includes(lt[2])):lt[1]==="ifndef"?s0.push(!Wa.includes(lt[2])):lt[1]==="else"?s0[s0.length-1]=!s0[s0.length-1]:s0.pop()}const t=Ka.join(`
`),No=[];let $e=0,zt=-1,fe=0;for(let Z0=0;Z0<t.length;Z0++){const lt=t[Z0];if(lt==="{")$e===0&&(zt=Z0),$e++;else if(lt==="}"){if($e--,$e===0){const to=t.slice(fe,zt),Eo=/(\w+)\s*\([^()]*\)\s*$/.exec(to);if(Eo&&!/\bstruct\b/.test(to)){let jc=0;for(const jo of to.matchAll(/^[ \t]*#.*$/gm))jc=jo.index+jo[0].length;No.push({name:Eo[1],a:fe+jc,b:Z0+1,body:t.slice(zt,Z0+1)})}fe=Z0+1}}else lt===";"&&$e===0&&(fe=Z0+1)}const pa=new Map;for(const Z0 of No){const lt=pa.get(Z0.name);lt?lt.push(Z0):pa.set(Z0.name,[Z0])}const wo=new Set(["main"]),xa=["main"];for(;xa.length;){const Z0=xa.pop();for(const lt of pa.get(Z0)??[])for(const to of lt.body.matchAll(/\b(\w+)\s*\(/g))pa.has(to[1])&&!wo.has(to[1])&&(wo.add(to[1]),xa.push(to[1]))}let Ha="",ga=0;for(const Z0 of No)wo.has(Z0.name)||(Ha+=t.slice(ga,Z0.a),ga=Z0.b);return Ha+t.slice(ga)}const w0=640,Ii=32,Ze=64,tt=w0*2,Ga=tt*Ze,Je=.5,Vi=64,sv=1.5,fv=.62,$t=6,uo=5,it=400,uv=["Band","Solid","Particle","Work"],Mu=`#version 300 es
precision highp float;
precision highp int;
layout(location=0) in vec2 aQ;
uniform sampler2D uPath;
uniform sampler2D uAtlas;
uniform highp sampler2D uShadow;
uniform vec2 uView;
uniform float uDp, uW, uTime, uPhase, uK, uTwK, uZK, uPass;
uniform float uFrom, uTo;
uniform float uSty;
uniform float uSw, uNew, uOld, uRet;
uniform float uAsp[30];
uniform float uFocus, uFocusAsp;
uniform float uOpenW;
uniform float uSharp;
uniform highp sampler2D uObjP; uniform highp sampler2D uObjN; uniform highp sampler2D uShell; uniform highp sampler2D uObjE0; uniform highp sampler2D uObjE1; uniform highp sampler2D uObjE2;
uniform float uObjS, uObjCell, uNWk, uDeep; uniform vec4 uWrap;
uniform float uTwLim;
uniform float uMap;
uniform float uFold;
uniform sampler2D uDAtlas;
uniform vec3 uPen;
uniform vec3 uLight;
uniform vec2 uCam;
uniform vec2 uTilt;
uniform vec2 uDev;
uniform vec4 uChl; uniform vec3 uChl2;
uniform vec3 uRot4;
uniform vec4 uBun;
#ifdef TY_FORM
uniform highp sampler2D uGlyph;
#else
uniform sampler2D uGlyph;
#endif
uniform vec4 uGlyphN;
uniform float uPenV;
uniform vec4 uTr[10]; uniform float uTrA[10];
uniform vec3 uFing;
uniform vec4 uShk[4];
uniform vec4 uChlFx;
uniform vec4 uObjM;
uniform vec4 uObjM2;
uniform float uRing4;
uniform float uLab4;
uniform vec3 uHint;
uniform vec4 uObjM3;
uniform vec4 uKm[8];
uniform vec4 uKf;
uniform vec3 uKl;
uniform float uKOld;
uniform highp sampler2D uGask;
uniform vec4 uGaskN;
uniform vec4 uGkF;
uniform highp sampler2D uFrm;
uniform vec4 uFrmN;
uniform float uObjOn;
uniform vec3 uPrint;
uniform vec3 uSun;
uniform float uFlat;
uniform float uCarOld;
uniform highp sampler2D uObjB;
uniform vec4 uCarL;
uniform vec4 uCarV;
uniform vec4 uCarW;
float gCarLow = 0.0;
uniform vec4 uCarE;
uniform vec4 uCarS;
uniform highp sampler2D uObjEA;
uniform vec4 uLn;
uniform float uRingOld;
uniform vec4 uCut4;
uniform vec4 uCut4V;
uniform vec4 uTubeF;
uniform float uGalOld;
uniform vec4 uGalV;
uniform vec4 uCut4O;
uniform vec4 uLn2;
uniform float uJoinOld;
uniform float uJoinPrev;
uniform float uGrassOld;
uniform float uChlR;
uniform vec4 uSlc;
uniform float uPart, uPartT;
#ifdef TY_FORM
uniform vec4 uTyI;
uniform vec4 uTy4;
uniform vec4 uTy4A[6];
uniform vec4 uTy4B[6];
uniform vec4 uTy4S;
uniform highp sampler2D uTyFld;
uniform vec4 uTyChl;
uniform vec4 uTyChl2;
uniform vec4 uTyGk;
uniform vec4 uTyGk2;
uniform vec4 uTyGr;
uniform vec4 uTy4R;
#endif
#ifdef END3D
uniform vec4 uE3R[4];
uniform vec4 uE3C;
uniform vec4 uE3P;
uniform vec4 uE3Q;
float gE3 = 0.0;
uniform vec4 uE3M;
uniform vec4 uE3W;
uniform vec4 uE3F;
uniform vec4 uE3O;
float gE3z = 0.0;
uniform vec4 uE3S;
uniform vec4 uE3T;
uniform vec4 uE3U;
uniform vec4 uE3L;
uniform vec4 uE3K;
uniform vec4 uE3J;
#endif
out vec2 vQ; out vec2 vUV; out vec2 vCell; out vec2 vShape; out vec2 vRib;
out vec4 vMix;
out vec4 vLit;
out vec4 vAlt;
out vec3 vTint;
out vec3 vLine;
out float vPar;
out vec2 vScr;
out float vTrans;
out vec4 vGl;
out float vClear;
out vec3 vTy;
const float Mf = ${w0}.0;
const int Mi = ${w0};
const int NVi = ${Ze};
const float HOLD = ${Je};
const float RAMP = ${Vi.toFixed(1)};
const float SP = ${sv};
const float SEGf = ${Ii}.0;
const vec3 PAPER = vec3(0.957, 0.945, 0.918);
const vec2 AT = vec2(${$t}.0, ${uo}.0);
float hsh(uint n){ n = (n << 13U) ^ n; n = n * (n * n * 15731U + 789221U) + 1376312589U; return float(n & 0x7fffffffU) / 2147483647.0; }
float hs2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec3 photo(float work, vec2 uv){
vec2 c = vec2(mod(work, AT.x), floor(work / AT.x));
return textureLod(uAtlas, (c + clamp(uv, vec2(0.004), vec2(0.996))) / AT, 0.0).rgb;
}
vec3 toShadow(vec3 p){
float h = uLight.z;
float z = min(p.z, h * 0.85);
vec2 g = uLight.xy + (p.xy - uLight.xy) * h / (h - z);
return vec3((g - uView * 0.5) / (uView * 2.0), 0.5 - z / (8.0 * uW));
}
float shadowAt(vec3 p){
vec3 m = toShadow(p);
vec2 uv = m.xy + 0.5;
float s = 0.0;
const float E = 1.4 / 1024.0;
s += step(textureLod(uShadow, uv + vec2(E, 0.0), 0.0).r + 0.014, m.z);
s += step(textureLod(uShadow, uv + vec2(-E, 0.0), 0.0).r + 0.014, m.z);
s += step(textureLod(uShadow, uv + vec2(0.0, E), 0.0).r + 0.014, m.z);
s += step(textureLod(uShadow, uv + vec2(0.0, -E), 0.0).r + 0.014, m.z);
if (uSharp > 0.5) {
const float F = 5.0 / 1024.0;
for (int k = 0; k < 8; k++) {
float a = float(k) * 0.7854 + 0.39;
s += step(textureLod(uShadow, uv + vec2(cos(a), sin(a)) * F, 0.0).r + 0.014, m.z);
}
return s / 12.0;
}
return s * 0.25;
}
int gI, gIu, gIv, gJ;
float gFr, gV, gTq, gVc, gUc, gAge, gHd, h1, h2, h3;
vec2 gP, gT, gN, gPq, gTq2, gNq;
vec4 gR1, gR2;
vec3 gX0, gC0;
vec2 gUVp;
vec2 gUVb;
vec2 gUVs;
float gPhiQ;
float gPhiN;
int gJn;
float gOk;
float gFold;
float gYq;
float gFlen;
vec4 gF4;
struct O {
float trans;
vec3 corner;
vec3 centre;
vec3 col;
float tex;
vec3 tint;
vec2 shape;
float round;
float alpha;
float lit;
float gloss;
float face;
float line;
vec3 lineCol;
float ridge;
vec2 uv;
float work;
float gate;
float par;
vec3 nrm;
float glass;
float clear;
};
O base(){
O o;
o.trans = 0.0;
o.corner = gX0; o.centre = gC0; o.col = vec3(0.0); o.tex = 1.0; o.tint = vec3(1.0);
o.shape = vec2(1.0); o.round = 0.0; o.alpha = 1.0; o.lit = 1.0; o.gloss = 0.0; o.face = 1.0;
o.line = 0.0; o.lineCol = PAPER; o.ridge = 0.0;
o.uv = gUVb; o.work = gR2.w; o.gate = -1.0; o.par = 0.0;
o.nrm = vec3(0.0, 0.0, 1.0); o.glass = 0.0; o.clear = 0.0;
return o;
}
const vec3 LPC = vec3(0.69, 0.68, 0.661);
vec4 frT(int j){ return texelFetch(uFrm, ivec2(j % 256, j / 256), 0); }
float dTapAge(out vec2 at){
float ag = 99.0; at = uView * 0.5;
for (int i = 0; i < 4; i++) { float a = uTime - uShk[i].z; if (uShk[i].w > 0.0 && a >= 0.0 && a < ag) { ag = a; at = uShk[i].xy; } }
return ag;
}
vec2 dWind(vec2 s){
vec2 g = clamp(s / uView * vec2(16.0, 10.0) - 0.5, vec2(0.0), vec2(15.0, 9.0));
ivec2 i0 = ivec2(floor(g)), i1 = min(i0 + 1, ivec2(15, 9)); vec2 f = g - vec2(i0);
vec2 a = texelFetch(uFrm, ivec2(i0.y * 16 + i0.x, 1), 0).xy, b = texelFetch(uFrm, ivec2(i0.y * 16 + i1.x, 1), 0).xy;
vec2 c = texelFetch(uFrm, ivec2(i1.y * 16 + i0.x, 1), 0).xy, d = texelFetch(uFrm, ivec2(i1.y * 16 + i1.x, 1), 0).xy;
return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
O lpMix(O o){
int ns = int(uFrmN.x), tot = int(uFrmN.y);
if (ns < 1 || tot < 1) return o;
if (gI >= ${tt} * NVi - 4096) {
float f = smoothstep(0.0, 0.25, uFrmN.z);
o.col *= 1.0 - f; o.tex *= 1.0 - f; o.tint *= 1.0 - f; o.lit *= 1.0 - f; o.alpha = 0.0;
if (f > 0.02) o.trans = 0.0;
if (f >= 1.0) o.corner = o.centre;
return o;
}
int k = gI % tot;
int lo = 0, hi = ns - 1;
for (int it = 0; it < 9; it++) { if (lo >= hi) break; int mid = (lo + hi + 1) / 2; if (int(frT(mid * 2 + 1).x + 0.5) <= k) lo = mid; else hi = mid - 1; }
vec4 S = frT(lo * 2), C = frT(lo * 2 + 1);
float cnt = max(C.y, 1.0);
float u = (float(k) - C.x + 0.5) / cnt;
vec2 dv = S.zw - S.xy; float L = length(dv); vec2 dir = L > 1e-3 ? dv / L : vec2(1.0, 0.0);
vec2 fy = vec2(0.0, uFrmN.w);
vec2 tp = S.xy + dv * u + fy;
float hr = hsh(uint(gI) * 13U + 5U);
float d0 = 0.5 * clamp((tp.y - fy.y - 60.0) / max(uView.y - 60.0, 1.0), 0.0, 1.0) + 0.12 * hr;
float x = clamp((uFrmN.z - d0) / 0.36, 0.0, 1.0);
float e = x * x * (3.0 - 2.0 * x);
float cr = smoothstep(0.0, 0.1, uFrmN.z);
vec3 dust = vec3(aQ * 0.75, 0.0);
vec3 off0 = mix(o.corner - o.centre, dust, cr);
o.shape = mix(o.shape, vec2(0.75), cr); o.round = mix(o.round, 0.0, cr);
if (e <= 0.0) { o.corner = o.centre + off0; return o; }
vec3 cs = o.centre, ct = vec3(tp, 0.0);
vec2 dm = ct.xy - cs.xy; float dl = length(dm);
vec2 pr = dl > 1e-3 ? vec2(-dm.y, dm.x) / dl : vec2(0.0);
vec3 cm = mix(cs, ct, 0.5) + vec3(pr * (hsh(uint(gI) * 7U + 11U) - 0.5) * 0.45 * dl, 0.0);
float ie = 1.0 - e;
vec3 c = ie * ie * cs + 2.0 * ie * e * cm + e * e * ct;
float hl = max(0.9, L / cnt * 0.8);
vec3 kt = vec3(dir * hl * aQ.x + vec2(-dir.y, dir.x) * 0.5 * aQ.y, 0.0);
float es = smoothstep(0.0, 0.3, e);
o.corner = c + mix(off0, kt, es);
o.centre = c;
o.col = mix(o.col, LPC, e);
o.tex = mix(o.tex, 0.0, e); o.tint = mix(o.tint, vec3(1.0), e);
o.shape = mix(o.shape, vec2(hl, 0.5), es); o.round = mix(o.round, 0.0, es);
o.lit = mix(o.lit, 1.0, e); o.gloss = mix(o.gloss, 0.0, e); o.par = mix(o.par, 0.0, e);
o.glass = mix(o.glass, 0.0, e); o.clear = mix(o.clear, 0.0, e); o.line = mix(o.line, 0.0, e); o.ridge = mix(o.ridge, 0.0, e);
o.face = 1.0; o.trans = mix(o.trans, 0.0, step(0.02, e)); o.lineCol = LPC;
if (e > 0.5) { o.alpha = 1.0; o.gate = 1.0; }
return o;
}
O ori(vec3 c, vec2 d, float L, float W, vec3 col){
O o = base();
vec2 e = vec2(-d.y, d.x);
o.centre = c; o.corner = c + vec3(d * L * aQ.x + e * W * aQ.y, 0.0);
o.col = col; o.tex = 0.0; o.shape = vec2(L, W);
return o;
}
vec3 litBy(vec3 p, vec3 n){
vec3 Ld = uLight - p; float dl2 = dot(Ld, Ld); vec3 L = Ld * inversesqrt(dl2);
float R = max(uView.x, uView.y) * 0.55; float att = 1.0 / (1.0 + dl2 / (R * R));
return vec3(max(dot(n, L), 0.0) * att, pow(max(dot(n, normalize(L + vec3(0.0, 0.0, 1.0))), 0.0), 30.0) * att, 0.0);
}
O dotAt(vec3 c, vec2 hsz, vec3 col, float round, float alpha){
O o = base();
o.centre = c; o.corner = c + vec3(aQ * hsz, 0.0); o.col = col; o.tex = 0.0;
o.shape = hsz; o.round = round; o.alpha = alpha;
return o;
}
O sBand(){
O o = base();
o.line = 1.0;
o.par = 1.0;
return o;
}
float paperTw(float u, float phi){
return uSharp < 0.5 ? u * uTwK + uTime * 0.4 : phi;
}
float paperZ(float u, float th){
float zph = u * uZK - uTime * 0.6;
if (uSharp < 0.5) return uW * (0.6 + 0.45 * sin(zph));
return uW * (0.78 + 0.45 * sin(zph) + 0.28 * sin(zph * 0.37 + 1.7)) + 0.46 * uW * abs(sin(th));
}
vec3 foldPt(vec3 X, vec2 cp, float g, float on, bool mirror, bool top, out float slope){
float q = dot(X.xy - gF4.xy, cp);
float q2 = max(mirror ? -q : q, 0.0);
X.xy += (q2 - q) * cp * g * on;
slope = 0.0;
if (top) {
float t = q2 / (0.22 * uW);
float off = 1.0 - smoothstep(0.9 * uW, 1.8 * uW, q2);
X.z += 0.18 * uW * smoothstep(0.0, 1.0, t) * off * g;
slope = 0.18 * g * off * 6.0 * t * (1.0 - min(t, 1.0)) / 0.22;
}
return X;
}
O sSolid(){
O o = base();
vec2 cP = gPq; vec2 cN = gNq; vec2 cT = gTq2;
vec2 mP = gP; vec2 mT = gT;
float thq = gPhiQ;
bool own = false;
if (gFold > 0.5) {
vec4 c0 = texelFetch(uPath, ivec2(gJ, 3), 0);
mP = c0.xy; mT = c0.zw;
own = gF4.w > 0.0;
vec4 Fn = texelFetch(uPath, ivec2(gJn, 4), 0);
bool across = Fn.w < 1e5 && distance(Fn.xy, gF4.xy) < 0.01 && (Fn.w > 0.0) != own;
if (gOk > 0.5 && !across) {
vec4 cn = texelFetch(uPath, ivec2(gJn, 3), 0);
cP = mix(c0.xy, cn.xy, abs(gTq)); cT = normalize(mix(c0.zw, cn.zw, abs(gTq)) + vec2(1e-5, 0.0));
} else {
cP = c0.xy + c0.zw * gTq * uDp; cT = c0.zw;
int jo = gTq < 0.0 ? (gJ + 1 == Mi ? 0 : gJ + 1) : (gJ == 0 ? Mi - 1 : gJ - 1);
vec4 o1 = texelFetch(uPath, ivec2(jo, 1), 0);
float d = o1.w > 0.5 ? (gTq < 0.0 ? o1.x - gR1.x : gR1.x - o1.x) : 0.0;
thq = gR1.x + clamp(d, -0.3, 0.3) * gTq;
}
cN = vec2(-cT.y, cT.x);
}
float th = paperTw(gUc, thq);
float cs = cos(th); float sn = sin(th);
float zph = gUc * uZK - uTime * 0.6;
float zc = paperZ(gUc, th);
o.corner = vec3(cP + cN * gVc * uW * cs, zc + gVc * uW * sn);
float thc = paperTw(float(gJ) + gFr, gR1.x);
vec2 mN = vec2(-mT.y, mT.x);
o.centre = vec3(mP + mT * (gFr - 0.5) * uDp + mN * gV * uW * cos(thc), paperZ(float(gJ) + gFr, thc) + gV * uW * sin(thc));
vec3 nrm = normalize(vec3(-cN * sn, cs) - vec3(cT, 0.0) * ((cos(zph) * 0.45 + uSharp * 0.28 * 0.37 * cos(zph * 0.37 + 1.7)) * uW * uZK / uDp) * cs);
if (gFold > 0.5) {
vec2 cp = vec2(cos(gF4.z), sin(gF4.z));
float on = step(abs(dot(o.centre.xy - gF4.xy, vec2(-cp.y, cp.x))), gFlen * 1.15);
bool mirror = on > 0.5 && dot(o.centre.xy - gF4.xy, cp) < 0.0;
bool top = own != mirror;
float slope; float s2;
o.corner = foldPt(o.corner, cp, gYq, on, mirror, top, slope);
o.centre = foldPt(o.centre, cp, gR1.y, on, mirror, top, s2);
if (mirror && gR1.y > 0.5) { nrm.xy -= 2.0 * dot(nrm.xy, cp) * cp; nrm = -nrm; }
nrm = normalize(nrm - vec3(cp * slope * sign(nrm.z + 1e-4), 0.0));
}
o.face = nrm.z;
vec3 nn = o.face < 0.0 ? -nrm : nrm;
vec3 Ld = uLight - o.corner;
float dl2 = dot(Ld, Ld);
vec3 L = Ld * inversesqrt(dl2);
float R = max(uView.x, uView.y) * 0.55;
float att = 1.0 / (1.0 + dl2 / (R * R));
float sh = uPass < 0.5 ? shadowAt(o.corner) : 0.0;
float dif = max(dot(nn, L), 0.0);
float spc = pow(max(dot(nn, normalize(L + vec3(0.0, 0.0, 1.0))), 0.0), 36.0);
float rim = pow(1.0 - abs(nn.z), 3.0);
o.lit = 0.09 + (1.45 * dif * att + 0.1 * rim) * (1.0 - 0.82 * sh);
o.gloss = 0.4 * spc * att * (1.0 - sh);
if (uSharp > 0.5 && uMap > 0.5) o.uv = gUVs;
if (uSharp > 0.5) {
float wrap = max((dot(nn, L) + 0.3) / 1.3, 0.0);
float back = max(dot(-nn, L), 0.0);
float room = 0.52 + 0.12 * (nn.z * 0.5 + 0.5);
float near = 0.4 + 0.6 * att;
o.lit = room + (0.6 * wrap * near + 0.05 * rim) * (1.0 - 0.6 * sh) - 0.12 * sh + 0.3 * back * near;
o.trans = smoothstep(0.05, 0.6, back) * near;
o.gloss = 0.06 * pow(max(dot(nn, normalize(L + vec3(0.0, 0.0, 1.0))), 0.0), 7.0) * att * (1.0 - sh);
}
o.line = 1.0;
return o;
}
O sParticle(){
float sj = float(gJ) + gFr;
float sr = mod(sj + uTime * mix(6.0, 24.0, h2), Mf);
int ja = int(floor(sr)); int jb = ja + 1 == Mi ? 0 : ja + 1;
float ff = sr - floor(sr);
vec4 a0 = texelFetch(uPath, ivec2(ja, 0), 0);
vec4 a1 = texelFetch(uPath, ivec2(ja, 1), 0);
vec4 a2 = texelFetch(uPath, ivec2(ja, 2), 0);
vec4 b0 = texelFetch(uPath, ivec2(jb, 0), 0);
float bw = texelFetch(uPath, ivec2(jb, 1), 0).w;
float contig = a1.w * bw * step(distance(a0.xy, b0.xy), uDp * 1.6);
vec2 Pp = mix(a0.xy, b0.xy, ff * contig);
vec2 Tp = normalize(mix(a0.zw, b0.zw, ff * contig) + vec2(1e-5, 0.0));
vec2 Np = vec2(-Tp.y, Tp.x);
float ageA = mod(uK - 1.0 - float(ja), Mf);
float alive = a1.w * smoothstep(Mf, Mf - 22.0, ageA) * smoothstep(0.0, 0.2, uTime - a1.z);
float sid = floor(float(gIv) / 4.0);
float stray = h1 < 0.1 ? 1.0 : 0.0;
float amp = mix(mix(0.22, 1.0, fract(sid * 0.618)), 0.4 + 2.2 * h3, stray) + (h3 - 0.5) * 0.07;
float ang = sr * mix(mix(0.17, 0.33, fract(sid * 0.37)), 0.1 + 0.4 * h2, stray) + sid * 0.5236 + h2 * 6.283 * stray + uTime * 0.45;
vec2 pl = Pp + Np * (uW * 0.5 * amp * sin(ang));
vec3 c = vec3(pl, uW * 0.5 * amp * cos(ang));
vec2 dpn = uPen.xy - c.xy; float dln = length(dpn) + 1.0;
float sw = uPen.z * exp(-dln * dln / (uW * uW * 3.0));
c.xy += (vec2(-dpn.y, dpn.x) * 0.9 + dpn * 0.35) / dln * uW * 0.8 * sw;
float r = mix(0.8, 1.9, h2 * h2) * (1.0 + sw);
float aspA = uAsp[int(a2.w)];
vec3 pc = photo(a2.w, 0.5 + (pl - a2.xy) / vec2(a2.z, a2.z / aspA));
pc = (pc * 0.9 + 0.05) * mix(0.1, 0.24, h1) * alive;
O o = dotAt(c, vec2(r), pc, 1.0, 0.0); o.gate = 1.0;
return o;
}
O sRelief(){
O o = base();
vec2 cell = vec2(mod(gR2.w, AT.x), floor(gR2.w / AT.x));
float asp = uAsp[int(gR2.w)];
vec2 uv = clamp(0.5 + (gX0.xy - gR2.xy) / vec2(gR2.z, gR2.z / asp), vec2(0.004), vec2(0.996));
float e = 0.012;
float d = textureLod(uDAtlas, (cell + uv) / AT, 0.0).r;
float dx = textureLod(uDAtlas, (cell + clamp(uv + vec2(e, 0.0), 0.004, 0.996)) / AT, 0.0).r - d;
float dy = textureLod(uDAtlas, (cell + clamp(uv + vec2(0.0, e), 0.004, 0.996)) / AT, 0.0).r - d;
float H = uW * 0.9;
float lift = uW * 0.12 + d * H;
o.corner.z = lift; o.centre.z = uW * 0.12 + textureLod(uDAtlas, (cell + clamp(gUVp, 0.004, 0.996)) / AT, 0.0).r * H;
vec3 n = normalize(vec3(-dx * H / (e * gR2.z), -dy * H / (e * gR2.z / asp), 1.0));
vec3 Ld = uLight - o.corner;
float dl2 = dot(Ld, Ld);
vec3 L = Ld * inversesqrt(dl2);
float R = max(uView.x, uView.y) * 0.55;
float att = 1.0 / (1.0 + dl2 / (R * R));
o.lit = 0.18 + 1.35 * max(dot(n, L), 0.0) * att;
o.gloss = 0.25 * pow(max(dot(n, normalize(L + vec3(0.0, 0.0, 1.0))), 0.0), 30.0) * att;
o.line = 1.0;
return o;
}
O sRiso(){
float cell = uW / float(NVi) * 3.2;
int k = (gIu % 3) * 3 + (gIv % 3);
if (k != 1 && k != 5) {
O o = base();
o.tex = 0.0; o.col = vec3(0.95, 0.925, 0.87) * (0.97 + 0.05 * h1); o.corner.z -= 1.0; o.centre.z -= 1.0;
return o;
}
vec3 pc = photo(gR2.w, gUVp);
bool pink = k == 1;
float amt = pink ? 1.0 - pc.g * 0.9 : 1.0 - pc.r * 0.85;
vec2 mis = pink ? vec2(2.2, 1.2) : vec2(-1.6, -2.0);
vec3 ink = pink ? vec3(1.0, 0.28, 0.6) : vec3(0.0, 0.45, 0.78);
vec3 c = gC0 + vec3(mis, pink ? 0.6 : 0.4);
return dotAt(c, vec2(cell * 0.62 * sqrt(clamp(amt, 0.0, 1.0)) + 0.2), ink * (0.94 + 0.06 * h2), 1.0, 1.0);
}
O sFilm(){
O o = base();
vec2 weave = gN * sin(uTime * 13.0 + floor(uTime * 6.0)) * 0.8;
o.corner.xy += weave; o.centre.xy += weave;
float av = abs(gVc);
if (av > 0.34) {
float m = mod(gUc, 4.0);
bool hole = av > 0.38 && av < 0.47 && m > 1.1 && m < 2.9;
o.tex = 0.0;
o.col = hole ? vec3(0.0) : vec3(0.23, 0.11, 0.04) * (0.9 + 0.2 * h1);
} else {
o.tint = vec3(1.08, 0.97, 0.82);
o.lit = 0.92;
}
o.line = 1.0; o.lineCol = vec3(0.05, 0.03, 0.02);
return o;
}
O sStitch(){
if ((gIu % 2) == 1 || (gIv % 2) == 1) return dotAt(gC0, vec2(0.0), vec3(0.0), 0.0, 1.0);
float side = (gIv / 2) % 2 == 0 ? 1.0 : -1.0;
float a = 0.62 * side;
vec2 d = gT * cos(a) + gN * sin(a);
vec2 e = vec2(-d.y, d.x);
float L = uDp * 1.15; float Wd = uW / float(NVi) * 1.25;
vec3 pc = photo(gR2.w, gUVp);
pc = mix(pc, vec3(dot(pc, vec3(0.3, 0.59, 0.11))), 0.15) * (0.85 + 0.25 * h1);
O o = dotAt(gC0 + vec3(0.0, 0.0, 1.0 + h2), vec2(L, Wd), pc, 1.0, 1.0);
o.corner = o.centre + vec3(d * L * aQ.x + e * Wd * aQ.y, 0.0);
o.ridge = 1.0;
return o;
}
O sPixel(){
float g = uW / 4.5;
vec2 cc = (floor(gC0.xy / g) + 0.5) * g;
vec3 pc = photo(gR2.w, gUVp);
pc = floor(pc * 4.0 + 0.5) / 4.0;
float lift = hs2(floor(gC0.xy / g) + floor(uTime * 2.0)) > 0.93 ? g * 0.35 : 0.0;
return dotAt(vec3(cc + vec2(0.0, -lift), lift * 0.5), vec2(g * 0.46), pc, 0.0, 1.0);
}
O sScan(){
float thc = (float(gJ) + gFr) * uTwK + uTime * 0.4;
vec3 c = vec3(gP + gT * (gFr - 0.5) * uDp + gN * gV * uW * cos(thc), uW * (0.6 + 0.45 * sin((float(gJ) + gFr) * uZK - uTime * 0.6)) + gV * uW * sin(thc));
float sweep = mod(uTime * 0.45, 1.6) - 0.3;
float pos = dot(c.xy / uView, normalize(vec2(1.0, 0.35)));
float band = exp(-pow((pos - sweep) * 18.0, 2.0));
vec3 pc = photo(gR2.w, gUVp);
float l = dot(pc, vec3(0.3, 0.59, 0.11));
vec3 col = mix(pc * 1.05 + 0.02, vec3(1.0), band * 0.85);
bool on = (gIu % 2) == 0;
return dotAt(c, vec2(on ? 0.8 + band * 0.8 : 0.0), col, 1.0, 1.0);
}
O sGlitch(){
O o = base();
float tq8 = floor(uTime * 9.0);
vec2 blk = vec2(floor(gUc / 7.0), floor((gVc + 0.5) * 5.0));
float r = hs2(blk + tq8 * 0.37);
if (r > 0.72) {
vec2 sh = gT * (r - 0.72) * uW * 4.0 * (hs2(blk + 3.1) > 0.5 ? 1.0 : -1.0);
o.corner.xy += sh; o.centre.xy += sh;
}
float r2 = hs2(blk * 1.7 + tq8 * 0.11);
if (r2 > 0.86) o.tint = r2 > 0.93 ? vec3(1.6, 0.15, 0.25) : vec3(0.1, 1.2, 1.4);
if (r2 < 0.05) { o.tex = 0.0; o.col = vec3(hs2(blk) > 0.5 ? 0.95 : 0.0); }
return o;
}
O card(float K, float S, float upright, float zw){
float k = floor(float(gIu) / K);
int jc = int(k * K * 0.5) % Mi;
vec4 c0 = texelFetch(uPath, ivec2(jc, 0), 0);
vec4 c1 = texelFetch(uPath, ivec2(jc, 1), 0);
vec4 c2 = texelFetch(uPath, ivec2(jc, 2), 0);
if (c1.w < 0.5) { c0.xy = uPen.xy; c0.zw = vec2(1.0, 0.0); }
float hk = fract(sin(k * 12.9898 + 4.1) * 43758.5453);
float ra = (hk - 0.5) * 0.5;
vec2 d = mix(normalize(c0.zw + vec2(1e-5, 0.0)), vec2(cos(ra), sin(ra)), upright);
d = normalize(d);
vec2 e = vec2(-d.y, d.x);
float asp = uAsp[int(c2.w)];
vec2 sz = asp > 1.0 ? vec2(S, S / asp) : vec2(S * asp, S);
float u = (float(gIu) - k * K + 0.5 + aQ.x * 0.5) / K;
float v = gVc + 0.5;
float uc = (float(gIu) - k * K + 0.5) / K;
float vc = gV + 0.5;
float ageC = mod(uK - 1.0 - float(jc), Mf);
float z = zw * sin(k * 0.7 - uTime * 2.2) + 2.0 * (1.0 - ageC / Mf);
O o = base();
o.corner = vec3(c0.xy + d * (u - 0.5) * sz.x + e * (v - 0.5) * sz.y, z);
o.centre = vec3(c0.xy + d * (uc - 0.5) * sz.x + e * (vc - 0.5) * sz.y, z);
o.uv = vec2(u, v); o.work = c2.w;
o.gate = c1.w * smoothstep(0.0, 0.25, uTime - c1.z) * smoothstep(Mf, Mf - 30.0, ageC);
return o;
}
O sSnake(){ return card(40.0, 20.0 * uDp * 0.82, 0.0, uW * 0.35); }
O sStamp(){ return card(28.0, 14.0 * uDp * 2.1, 1.0, 0.0); }
O sVoxel(){
if ((gIu % 3) != 0 || (gIv % 6) != 0) return dotAt(gC0, vec2(0.0), vec3(0.0), 0.0, 1.0);
float g = uW / float(NVi) * 6.0;
vec2 cell = floor(gC0.xy / g);
vec2 snap = (cell + 0.5) * g;
float delay = fract(cell.x * 0.137) * 0.35;
float t = clamp((gHd - 0.18 - delay) / 0.4, 0.0, 1.0);
float stackH = floor(fract(sin(cell.x * 12.7) * 4375.5) * 7.0 + 1.0) - floor(h1 * 3.0);
float land = uView.y - g * (0.5 + max(stackH, 0.0));
float y = mix(snap.y, max(snap.y, land), t * t);
vec3 pc = photo(gR2.w, gUVp);
pc = floor(pc * 6.0 + 0.5) / 6.0;
return dotAt(vec3(snap.x, y, 0.0), vec2(g * 0.47), pc, 0.0, 1.0);
}
O sDust(){
float t = clamp((gHd - 0.25) / 0.6, 0.0, 1.0);
if (t <= 0.0) { O o = base(); o.line = 1.0; return o; }
vec2 sw = vec2(sin(gC0.y * 0.02 + uTime * 1.3 + h1 * 6.0), cos(gC0.x * 0.02 + uTime * 1.1 + h2 * 6.0));
vec3 c = gC0 + vec3(sw * uW * 1.2 * t + vec2((h2 - 0.2) * uW * 2.5, -uW * 5.0 * (0.4 + h3)) * t * t, uW * t * h1 * 2.0);
vec3 pc = photo(gR2.w, gUVp);
pc = mix(pc, vec3(1.0, 0.62, 0.3) * 1.4, smoothstep(0.0, 0.25, t) * (1.0 - smoothstep(0.25, 0.6, t)) * 0.7);
float r = mix(uW / float(NVi) * 0.9, 0.6, t) * (0.6 + 0.8 * h2);
return dotAt(c, vec2(r), pc * (1.0 - t * 0.6), 1.0, 1.0);
}
O sFold(){
O o = base();
float P = 7.0;
float ph = fract(gUc / P);
float tri = 1.0 - abs(ph * 2.0 - 1.0);
float A = uW * 0.55 * (0.6 + 0.4 * sin(uTime * 0.8 + gUc * 0.02));
o.corner.z = tri * A;
float phc = fract((float(gJ) + gFr) / P);
o.centre.z = (1.0 - abs(phc * 2.0 - 1.0)) * A;
float sl = (ph < 0.5 ? 1.0 : -1.0) * 2.0 * A / (P * uDp);
vec3 n = normalize(vec3(-gTq2 * sl, 1.0));
vec3 l = litBy(o.corner, n);
o.lit = 0.15 + 1.4 * l.x; o.gloss = 0.3 * l.y;
o.line = 1.0;
return o;
}
O sBars(){
if ((gIu % 2) != 0 || (gIv % 4) != 0) return dotAt(gC0, vec2(0.0), vec3(0.0), 0.0, 1.0);
vec3 pc = photo(gR2.w, gUVp);
float l = dot(pc, vec3(0.3, 0.59, 0.11));
float len = uW * (0.1 + 0.85 * l * l) * (0.85 + 0.3 * sin(uTime * 3.0 + gUc * 0.3));
vec3 c = gC0 + vec3(0.0, -len, 0.0);
O o = ori(c, vec2(0.0, 1.0), len, uDp * 0.42, pc * 1.1);
return o;
}
O sThreads(){
if ((gIu % 4) != 0) return dotAt(gC0, vec2(0.0), vec3(0.0), 0.0, 1.0);
float len = uW * (0.6 + 3.2 * smoothstep(0.05, 0.7, gHd)) * (0.7 + 0.6 * h2);
float s = clamp(gV + 0.5, 0.0, 1.0);
vec2 top = gP + gN * (-0.5) * uW;
float sway = sin(uTime * 1.7 + float(gIu) * 0.05) * uW * 0.5 * s * s;
vec2 c = top + vec2(sway, len * s);
vec3 pc = photo(gR2.w, gUVp);
O o = ori(vec3(c, 0.0), vec2(0.0, 1.0), len / float(NVi) * 0.6, uDp * 0.7, pc * 1.05);
return o;
}
O sDepth(){
if ((gIu % 2) != 0 || (gIv % 2) != 0) return dotAt(gC0, vec2(0.0), vec3(0.0), 0.0, 1.0);
vec2 cell = vec2(mod(gR2.w, AT.x), floor(gR2.w / AT.x));
float dd = textureLod(uDAtlas, (cell + clamp(gUVp, 0.004, 0.996)) / AT, 0.0).r;
float ang = sin(uTime * 0.5) * 0.5;
float z = dd * uW * 2.4;
vec3 c = gC0 + vec3(sin(ang) * z * 0.9, -z * 0.35, z);
vec3 pc = photo(gR2.w, gUVp);
return dotAt(c, vec2(uW / float(NVi) * 1.5 * (0.7 + dd)), pc * (0.95 + 0.4 * dd), 1.0, 1.0);
}
O sReveal(){
O o = base();
float dpen = distance(gX0.xy, uPen.xy);
float rv = max(uPen.z * (1.0 - smoothstep(uW * 1.6, uW * 3.2, dpen)), 1.0 - smoothstep(0.04, 0.12, gHd));
vec3 pc = photo(gR2.w, gUVb);
float l = dot(pc, vec3(0.3, 0.59, 0.11));
float ln = step(0.82, fract(gUc * 0.5)) + step(0.86, fract((gVc + 0.5) * 8.0));
o.tex = rv;
o.col = mix(vec3(0.02), vec3(0.5, 0.9, 1.0) * (0.25 + l), clamp(ln, 0.0, 1.0));
o.line = 1.0; o.lineCol = vec3(0.5, 0.9, 1.0);
o.corner.z += rv * uW * 0.25; o.centre.z += rv * uW * 0.25;
return o;
}
O sDrip(){
O o = base();
float col = floor(gUc / 3.0);
float hc = fract(sin(col * 91.7 + 3.3) * 43758.5453);
float tip = uView.y - gX0.y;
float amt = pow(hc, 1.6) * smoothstep(0.0, 0.45, gHd) * max(tip, 0.0) * 0.95 * (0.8 + 0.2 * sin(uTime * 1.3 + col));
float s = clamp(gVc + 0.5, 0.0, 1.0), sc = clamp(gV + 0.5, 0.0, 1.0);
float pull = s * s, pullc = sc * sc;
float colX = (floor(gUc / 3.0) + 0.5) * 3.0;
float thin = 1.0 - 0.75 * pull * min(amt / uW, 1.0);
vec2 axisP = gPq + gTq2 * 0.0;
o.corner.xy = vec2(mix(gX0.x, gX0.x, 1.0), gX0.y + amt * pull);
o.corner.xy += gTq2 * (gUc - colX) * uDp * 0.5 * (thin - 1.0);
o.centre.y += amt * pullc;
o.uv = vec2(gUVb.x, gUVb.y - (gUVb.y - 0.5) * 0.7 * pull * min(amt / uW, 1.0));
o.gloss = 0.35 * pull * min(amt / uW, 1.0);
o.lit = 1.0 - 0.25 * pull * min(amt / uW, 1.0);
o.line = 0.0;
return o;
}
O sFlow(){
O o = base();
vec2 p = gX0.xy; vec2 pc = gC0.xy;
float amt = pow(gHd, 1.3) * uW * 1.1;
for (int i = 0; i < 4; i++) {
float a = sin(p.x * 0.006 + uTime * 0.2) * 2.0 + cos(p.y * 0.007 - uTime * 0.15) * 2.0;
p += vec2(cos(a), sin(a)) * amt;
float b = sin(pc.x * 0.006 + uTime * 0.2) * 2.0 + cos(pc.y * 0.007 - uTime * 0.15) * 2.0;
pc += vec2(cos(b), sin(b)) * amt;
}
o.corner.xy = p; o.centre.xy = pc;
return o;
}
float tubeZ(float u){
float age = mod(uK - 0.5 - u, Mf);
return uDeep * (uW * 1.6 * (1.0 - cos(age * 0.045)) * smoothstep(0.0, 24.0, age) - 900.0 * smoothstep(30.0, 430.0, age));
}
O sTube(){
O o = base();
float R = uW * 0.42;
float a = gVc * 6.2832 * 0.98 + uTime * 0.7 + gUc * 0.01;
float ac = gV * 6.2832 * 0.98 + uTime * 0.7 + (float(gJ) + gFr) * 0.01;
o.corner = vec3(gPq + gNq * cos(a) * R, R * 1.4 + sin(a) * R + tubeZ(gUc));
o.centre = vec3(gP + gT * (gFr - 0.5) * uDp + gN * cos(ac) * R, R * 1.4 + sin(ac) * R + tubeZ(float(gJ) + gFr));
vec3 n = vec3(gNq * cos(a), sin(a));
o.face = n.z;
vec3 l = litBy(o.corner, o.face < 0.0 ? -n : n);
o.lit = 0.12 + 1.5 * l.x; o.gloss = 0.35 * l.y;
o.uv = vec2(gUVb.x, fract((a - uTime * 0.7) / 6.2832 + 0.5));
return o;
}
O sShatter(){
O o = base();
float bu = floor(float(gIu) / 10.0), bv = floor(float(gIv) / 16.0);
float hb = fract(sin(bu * 37.1 + bv * 91.7) * 43758.5453), hb2 = fract(hb * 13.7 + 0.3);
int jb = int(bu * 5.0 + 2.0) % Mi;
vec4 b0 = texelFetch(uPath, ivec2(jb, 0), 0);
vec2 bn = vec2(-b0.w, b0.z);
vec3 bc = vec3(b0.xy + bn * ((bv * 16.0 + 8.0) / float(NVi) - 0.5) * uW, 0.0);
vec2 away = normalize(bc.xy - uPen.xy + vec2(0.001));
float t = smoothstep(0.2, 0.9, gHd) + uPen.z * (1.0 - smoothstep(0.0, uW * 3.0, distance(bc.xy, uPen.xy))) * 0.6;
float ang = t * (hb - 0.5) * 5.0, tilt = t * (hb2 - 0.5) * 3.0;
mat3 R = mat3(cos(ang), sin(ang), 0.0, -sin(ang), cos(ang), 0.0, 0.0, 0.0, 1.0) * mat3(1.0, 0.0, 0.0, 0.0, cos(tilt), sin(tilt), 0.0, -sin(tilt), cos(tilt));
vec3 off = vec3(away * t * uW * (1.5 + 3.0 * hb), t * uW * 2.0 * hb2);
o.corner = bc + R * (gX0 - bc) + off;
o.centre = bc + R * (gC0 - bc) + off;
vec3 n = R * vec3(0.0, 0.0, 1.0);
o.face = n.z;
vec3 l = litBy(o.corner, n.z < 0.0 ? -n : n);
o.lit = mix(1.0, 0.25 + 1.3 * l.x, smoothstep(0.0, 0.2, t)); o.gloss = 0.3 * l.y * t;
o.line = 1.0;
return o;
}
O sCoil(){
O o = base();
float R = uW * 0.55;
float a = gUc * 0.45 - uTime * 2.0;
float ac = (float(gJ) + gFr) * 0.45 - uTime * 2.0;
float wd = uW * 0.22;
o.corner = vec3(gPq + gNq * cos(a) * R + gTq2 * gVc * wd, R * 1.2 + sin(a) * R);
o.centre = vec3(gP + gT * (gFr - 0.5) * uDp + gN * cos(ac) * R + gT * gV * wd, R * 1.2 + sin(ac) * R);
vec3 n = vec3(gNq * cos(a), sin(a));
o.face = 1.0;
vec3 l = litBy(o.corner, n);
o.lit = 0.15 + 1.45 * l.x; o.gloss = 0.4 * l.y;
return o;
}
O sPile(){
O o = base();
float t = smoothstep(0.08, 0.35, gHd);
float floorY = uView.y * 0.94;
float layer = (1.0 - gHd) * uView.y * 0.42;
float y = floorY - layer + gVc * uW * 0.22 + sin(gX0.x * 0.01 + gHd * 30.0) * uW * 0.15;
float yc = floorY - layer + gV * uW * 0.22 + sin(gC0.x * 0.01 + gHd * 30.0) * uW * 0.15;
o.corner.y = mix(gX0.y, y, t); o.centre.y = mix(gC0.y, yc, t);
o.line = 1.0;
return o;
}
O sRipple(){
O o = base();
vec2 head = texelFetch(uPath, ivec2(int(mod(uK - 1.0, Mf)), 0), 0).xy;
vec2 c = mix(head, uPen.xy, uPen.z);
float d = distance(gX0.xy, c) + 1.0;
float k = 0.032, sp = 4.2;
float A = uW * 0.85 * exp(-d / (uW * 9.0));
float ph = d * k - uTime * sp;
o.corner.z = sin(ph) * A + A;
float dc = distance(gC0.xy, c) + 1.0;
o.centre.z = sin(dc * k - uTime * sp) * uW * 0.85 * exp(-dc / (uW * 9.0)) + A;
vec2 g = (gX0.xy - c) / d * cos(ph) * A * k;
vec3 n = normalize(vec3(-g, 1.0));
vec3 l = litBy(o.corner, n);
o.tint = vec3(0.62, 0.66, 0.72);
o.lit = 0.08 + 1.7 * l.x; o.gloss = 1.3 * l.y + 0.25 * pow(1.0 - n.z, 2.0);
o.par = 0.0;
return o;
}
O sPhoto3D(){
O o = base();
o.par = 1.0;
o.line = 1.0;
return o;
}
O sBig(){
O o = base();
float wk = uOpenW > -0.5 ? uOpenW : texelFetch(uPath, ivec2(int(mod(uK - 1.0, Mf)), 2), 0).w;
float asp = max(uAsp[int(wk)], 0.2);
vec2 box = uView * vec2(0.86, 0.72);
vec2 sz = box.x / asp <= box.y ? vec2(box.x, box.x / asp) : vec2(box.y * asp, box.y);
float u = (float(gIu) + 0.5 + aQ.x * 0.5) / float(${tt});
float uc = (float(gIu) + 0.5) / float(${tt});
float v = gVc + 0.5, vc = gV + 0.5;
float rx = uTilt.y * 0.42, ry = -uTilt.x * 0.55;
mat3 R = mat3(cos(ry), 0.0, -sin(ry), 0.0, 1.0, 0.0, sin(ry), 0.0, cos(ry)) * mat3(1.0, 0.0, 0.0, 0.0, cos(rx), sin(rx), 0.0, -sin(rx), cos(rx));
vec3 C = vec3(uView * 0.5, uW * 0.6);
o.corner = C + R * vec3((u - 0.5) * sz.x, (v - 0.5) * sz.y, 0.0);
o.centre = C + R * vec3((uc - 0.5) * sz.x, (vc - 0.5) * sz.y, 0.0);
o.uv = vec2(u, v); o.work = wk; o.gate = 1.0; o.par = 1.4;
vec3 n = R * vec3(0.0, 0.0, 1.0);
vec3 l = litBy(o.corner, n);
o.lit = 0.75 + 0.45 * l.x; o.gloss = 0.12 * l.y;
return o;
}
O sFrame(){
O o = base();
float m = 14.0, top = 64.0;
vec2 a = vec2(m, top), b = uView - vec2(m, m);
vec2 sz = b - a;
float per = 2.0 * (sz.x + sz.y);
float bw = min(uW * 0.38, 34.0);
float s = mod((float(gIu) + 0.5 + aQ.x * 0.5) / float(${tt}) * per + uTime * 18.0, per);
float sc = mod((float(gIu) + 0.5) / float(${tt}) * per + uTime * 18.0, per);
vec2 P, T, Pc;
if (s < sz.x) { P = a + vec2(s, 0.0); T = vec2(1.0, 0.0); }
else if (s < sz.x + sz.y) { P = vec2(b.x, a.y + s - sz.x); T = vec2(0.0, 1.0); }
else if (s < 2.0 * sz.x + sz.y) { P = vec2(b.x - (s - sz.x - sz.y), b.y); T = vec2(-1.0, 0.0); }
else { P = vec2(a.x, b.y - (s - 2.0 * sz.x - sz.y)); T = vec2(0.0, -1.0); }
if (sc < sz.x) Pc = a + vec2(sc, 0.0);
else if (sc < sz.x + sz.y) Pc = vec2(b.x, a.y + sc - sz.x);
else if (sc < 2.0 * sz.x + sz.y) Pc = vec2(b.x - (sc - sz.x - sz.y), b.y);
else Pc = vec2(a.x, b.y - (sc - 2.0 * sz.x - sz.y));
vec2 N = vec2(-T.y, T.x);
o.corner = vec3(P + N * gVc * bw, 0.0);
o.centre = vec3(Pc + N * gV * bw, 0.0);
float seg = per / 14.0;
float wkf = floor(s / seg);
o.work = mod(wkf * 7.0, 27.0);
o.uv = vec2(fract(s / seg), gVc + 0.5);
o.gate = 1.0; o.line = 1.0; o.par = 0.6;
return o;
}
O sGrain(){
if (((gIu + gIv) % 2) != 0) return dotAt(gC0, vec2(0.0), vec3(0.0), 0.0, 1.0);
int jn2 = gJ + 1 == Mi ? 0 : gJ + 1;
int jp2 = gJ == 0 ? Mi - 1 : gJ - 1;
vec4 n1 = texelFetch(uPath, ivec2(jn2, 1), 0);
vec4 p1 = texelFetch(uPath, ivec2(jp2, 1), 0);
float dtj = (n1.w > 0.5 && n1.z > gR1.z) ? n1.z - gR1.z : ((p1.w > 0.5 && gR1.z > p1.z) ? gR1.z - p1.z : 0.05);
float speed = uDp / max(dtj, 0.004);
float wide = 1.0 - smoothstep(260.0, 1100.0, speed);
float tAge = uTime - gR1.z;
float lat = gV * mix(0.07, 1.0, wide);
vec2 p = gP + gT * (gFr - 0.5 + (h2 - 0.5) * 0.6 * (1.0 - wide)) * uDp + gN * (lat + (h3 - 0.5) * 0.02 * (1.0 - wide)) * uW;
float inn = 1.0 - smoothstep(0.0, 0.32, tAge);
float a0 = h2 * 6.2832;
p += vec2(cos(a0), sin(a0)) * uW * (0.6 + 1.8 * h3) * inn * inn;
float loose = smoothstep(0.10, 0.75, gHd);
float amt = loose * loose * uW * (0.25 + 0.9 * h3);
for (int i = 0; i < 5; i++) {
float a = sin(p.x * 0.0058 + uTime * 0.17) * 2.1 + cos(p.y * 0.0066 - uTime * 0.13) * 2.1;
p += vec2(cos(a), sin(a)) * amt;
}
vec3 pc = photo(gR2.w, gUVp);
vec3 col = (pc * mix(1.22, 1.08, wide) + 0.03) * mix(1.0, 0.82, loose);
float r = mix(mix(0.85, uW / float(NVi) * 0.72, wide), 0.7, loose);
float alive = gR1.w * smoothstep(Mf, Mf - 22.0, gAge);
O o = dotAt(vec3(p, 0.0), vec2(r * alive), col, 0.0, 1.0);
o.gate = 1.0;
return o;
}
O sShards(){
O o = base();
float Ls = 26.0;
float bu = floor((float(gIu) + 7.0 * sin(float(gIu) * 0.045)) / Ls);
float hb = fract(sin(bu * 37.1 + 1.7) * 43758.5453), hb2 = fract(hb * 13.7 + 0.3), hb3 = fract(hb * 7.3 + 0.61);
int jb = int(mod((bu + 0.5) * Ls * 0.5, Mf));
vec4 b0 = texelFetch(uPath, ivec2(jb, 0), 0);
vec3 bc = vec3(b0.xy, 0.0);
vec2 bn = vec2(-b0.w, b0.z);
float ageB = mod(uK - 1.0 - float(jb), Mf) / Mf;
float t = smoothstep(0.030 + 0.02 * hb3, 0.036 + 0.02 * hb3, ageB);
float ang = t * (hb3 - 0.5) * 0.8;
mat2 R = mat2(cos(ang), sin(ang), -sin(ang), cos(ang));
vec2 off = (bn * (hb - 0.5) * 0.95 + b0.zw * (hb2 - 0.5) * 0.5) * uW * t;
o.corner = vec3(bc.xy + R * (gX0.xy - bc.xy) + off, 0.0);
o.centre = vec3(bc.xy + R * (gC0.xy - bc.xy) + off, 0.0);
o.line = 1.0;
return o;
}
vec3 gOp, gOn, gOt, gOb, gOl, gOln;
float oh(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float gMorph = 0.0;
void objFrame(highp sampler2D tp, highp sampler2D tn){
vec3 p = texelFetch(tp, ivec2(gIu, gIv), 0).xyz, n = texelFetch(tn, ivec2(gIu, gIv), 0).xyz;
gOl = p; gOln = n;
float a = 0.4 * sin(uTime * 0.23), c = cos(a), s = sin(a);
p = vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z); n = vec3(c * n.x + s * n.z, n.y, -s * n.x + c * n.z);
gOn = normalize(vec3(n.x, -n.y, n.z) + vec3(0.0, 0.0, 1e-5));
gOp = vec3(uView * 0.5 + vec2(p.x, -p.y) * uObjS, p.z * uObjS);
gOt = normalize(cross(vec3(0.0, 1.0, 0.0), gOn) + vec3(1e-4, 0.0, 0.0)); gOb = cross(gOn, gOt);
}
vec3 objLight(vec3 at){ return normalize(vec3(uLight.xy - at.xy, uLight.z + 0.22 * max(uView.x, uView.y) - at.z) + vec3(sin(uTime * 0.9), 0.4 * sin(uTime * 0.53), 0.0) * 30.0); }
O feed(O o){
float tc = gR1.w * (1.0 - smoothstep(40.0, 150.0, gAge - (gFr - 0.5)));
float tq = gR1.w * (1.0 - smoothstep(40.0, 150.0, gAge - gTq));
if (max(tc, tq) <= 0.001) return o;
O b = sBand();
b.corner = mix(o.corner, b.corner, tq); b.centre = mix(o.centre, b.centre, tc);
if (tc < 0.5) { b.col = o.col; b.tex = o.tex; b.uv = o.uv; b.work = o.work; b.tint = o.tint; b.lit = o.lit; b.gloss = o.gloss; b.par = o.par; b.line = o.line; b.gate = o.gate; b.round = o.round; b.face = o.face; b.trans = o.trans; b.ridge = o.ridge; b.alpha = o.alpha; b.shape = o.shape; b.lineCol = o.lineCol; b.nrm = o.nrm; b.glass = o.glass; b.clear = o.clear; }
return b;
}
O objQuad(){
O o = base();
float h = uObjCell * uObjS * 1.05 * smoothstep(-0.12, 0.05, gOn.z);
vec2 dd = gOp.xy - uPen.xy; float push = uPen.z * exp(-dot(dd, dd) / (uW * uW * 2.2)) * step(0.0, gOn.z);
float fl = push * 3.1416;
vec3 c = gOp + gOn * push * uW * 0.8, b2 = gOb * cos(fl) + gOn * sin(fl);
o.centre = c; o.corner = c + (gOt * aQ.x + b2 * aQ.y) * h * (1.0 + push * 0.8);
o.gate = 1.0; o.line = 0.0;
return o;
}
O sObjIri(){
objFrame(uObjP, uObjN); O o = objQuad();
vec3 L = objLight(gOp), H = normalize(L + vec3(0.0, 0.0, 1.0));
float band = pow(max(0.0, 1.0 - abs(dot(gOn, H) - 0.75) * 2.2), 2.0);
float lam = 0.22 + 0.78 * pow(max(dot(gOn, L) * 0.6 + 0.4, 0.0), 1.6);
vec3 ir = (0.5 + 0.5 * cos(6.2832 * (dot(gOt, H) * 1.2 + gOn.y * 0.35 + uTime * 0.08 + vec3(0.0, 0.33, 0.67)))) * (0.45 + 0.8 * band) * (0.5 + 0.7 * pow(1.0 - abs(gOn.z), 1.5)) * lam + pow(max(dot(gOn, H), 0.0), 40.0) * 0.7 + 0.02;
o.col = ir; o.tex = 0.0;
return feed(o);
}
O sObjStick(){
objFrame(uObjP, uObjN); O o = objQuad();
vec3 p = gOl, n = gOln, an = abs(n);
vec3 tl = normalize(cross(vec3(0.0, 1.0, 0.0), n) + vec3(1e-4, 0.0, 0.0)), bl = cross(n, tl);
vec3 pc = p + (tl * aQ.x - bl * aQ.y) * uObjCell;
vec2 uv, uvc; float ax;
if (an.x > an.y && an.x > an.z) { uv = vec2(-p.z * sign(n.x), p.y); uvc = vec2(-pc.z * sign(n.x), pc.y); ax = 0.0; }
else if (an.y > an.z) { uv = p.xz; uvc = pc.xz; ax = 1.0; }
else { uv = vec2(p.x * sign(n.z), p.y); uvc = vec2(pc.x * sign(n.z), pc.y); ax = 2.0; }
float lam = 0.62 + 0.45 * max(dot(gOn, objLight(gOp)), 0.0);
o.tex = 0.0; o.col = vec3(0.07);
bool hit = false;
for (int L = 2; L >= 0; L--) {
float fl = float(L), sc = 1.05 + fl * 0.7;
vec2 off = vec2(fl * 3.7, ax * 5.3 + fl * 1.9), q = uv * sc + off, qc = uvc * sc + off, g = floor(q);
for (int j = 1; j >= -1; j--) for (int i = 1; i >= -1; i--) {
if (hit) continue;
vec2 c = g + vec2(float(i), float(j));
vec3 sd = vec3(c, fl * 13.0 + ax * 29.0);
float r0 = oh(sd), r1 = oh(sd + 1.3), r2 = oh(sd + 2.9), r3 = oh(sd + 4.1), r5 = oh(sd + 8.3), r6 = oh(sd + 9.9);
vec2 ctr = c + 0.5 + (vec2(r0, r1) - 0.5) * 0.7;
float a = (r2 - 0.5) * 1.6, cs = cos(a), sn = sin(a);
vec2 d = q - ctr; d = vec2(cs * d.x - sn * d.y, sn * d.x + cs * d.y);
vec2 dc = qc - ctr; dc = vec2(cs * dc.x - sn * dc.y, sn * dc.x + cs * dc.y);
float wk = min(floor(r6 * uNWk), uNWk - 1.0), asp = max(uAsp[int(wk)], 0.3);
float hw = 0.34 + 0.3 * r3, hh = hw / asp; if (hh > 0.6) { hh = 0.6; hw = hh * asp; }
float kind = floor(r5 * 4.0), sdf, edge = 0.035;
if (kind < 0.5) sdf = max(abs(d.x) - hw, abs(d.y) - hh);
else if (kind < 1.5) sdf = length(d) - min(hw, hh) * 1.15;
else if (kind < 2.5) { sdf = max(abs(d.x) - hw, abs(d.y) - hh) + (oh(vec3(floor(d * 14.0), r0 * 50.0)) - 0.5) * 0.09; edge = 0.0; }
else { d.x -= d.y * 0.53; dc.x -= dc.y * 0.53; sdf = max(abs(d.x) - hw, abs(d.y) - hh); }
if (sdf < 0.0) {
hit = true;
if (sdf > -edge) o.col = vec3(0.96) * lam;
else { o.tex = 1.0; o.work = wk; o.uv = vec2(dc.x / hw, -dc.y / hh) * 0.5 + 0.5; o.tint = vec3(lam); }
}
}
}
return feed(o);
}
vec3 objRot(vec3 p);
vec3 objProj(vec3 p){ p = objRot(p); return vec3(uView * 0.5 + vec2(p.x, -p.y) * uObjS, p.z * uObjS); }
O objEdge(float m){
O o = base();
vec4 e0 = texelFetch(uObjE0, ivec2(gIu, gIv), 0), e1 = texelFetch(uObjE1, ivec2(gIu, gIv), 0), e2 = texelFetch(uObjE2, ivec2(gIu, gIv), 0);
vec3 a = e0.xyz, b = vec3(e0.w, e1.xy);
if (m > 0.0) {
vec3 a2 = vec3(e1.zw, e2.x), b2 = e2.yzw;
float lag = float(gIu) / (Mf * 2.0), mm = smoothstep(lag * 0.45, lag * 0.45 + 0.55, m);
vec3 mid = mix((a + b) * 0.5, (a2 + b2) * 0.5, mm); vec3 out_ = normalize(vec3(mid.x, 0.0, mid.z) + vec3(1e-4, 0.0, 0.0)) * sin(mm * 3.1416) * 0.3;
a = mix(a, a2, mm) + out_; b = mix(b, b2, mm) + out_;
}
vec3 pa = objProj(a), pb = objProj(b);
vec2 d = pb.xy - pa.xy; float dl = length(d); vec2 t = dl > 1e-4 ? d / dl : vec2(1.0, 0.0), nr = vec2(-t.y, t.x);
vec2 c2 = (pa.xy + pb.xy) * 0.5, dd = c2 - uPen.xy; float near = uPen.z * exp(-dot(dd, dd) / (uW * uW * 3.0));
float wd = 0.5 * max(1.0, uView.x / 390.0) * (1.0 + near * 1.8);
vec3 c = (pa + pb) * 0.5;
o.centre = c; o.corner = c + vec3(t * aQ.x * (dl * 0.5 + wd) + nr * aQ.y * wd, 0.0);
o.gate = 1.0; o.col = vec3(0.92) + vec3(near * 0.4); o.tex = 0.0; o.line = 0.0;
return o;
}
O objSil(float fade){
O o = base();
vec2 ns = gOn.xy; float nl = length(ns); ns = nl > 1e-4 ? ns / nl : vec2(1.0, 0.0);
vec2 ts = vec2(-ns.y, ns.x);
float sil = (1.0 - smoothstep(0.04, 0.14, abs(gOn.z))) * (gOn.z < 0.0 ? 0.3 : 1.0) * fade;
float wd = 0.5 * max(1.0, uView.x / 390.0), len = uObjCell * uObjS * 1.7;
o.centre = gOp; o.corner = gOp + vec3(ts * aQ.x * len + ns * aQ.y * wd, 0.0);
o.gate = sil > 0.05 ? 1.0 : 0.0; o.col = vec3(0.92) * (0.5 + 0.5 * sil); o.tex = 0.0; o.line = 0.0;
return o;
}
O sObjLine(){
if ((gIv % 2) == 0) return feed(objEdge(0.0));
objFrame(uObjP, uObjN); return feed(objSil(1.0));
}
O sObjMorph(){
float t = fract(uK / 300.0 + uTime * 0.08), m = smoothstep(0.1, 0.9, 1.0 - abs(t * 2.0 - 1.0));
if ((gIv % 2) == 0) return feed(objEdge(m));
objFrame(uObjP, uObjN); return feed(objSil(1.0 - smoothstep(0.0, 0.25, m)));
}
float shellR(float th, float y){
float fa = fract(th / 6.2832) * 96.0, fh = clamp((y - uWrap.x) / (uWrap.y - uWrap.x) * 64.0 - 0.5, 0.0, 62.999);
int a0 = int(fa) % 96, a1 = (a0 + 1) % 96, hA = int(fh), hB = hA + 1; float ga = fract(fa), gh = fract(fh);
return max(0.06, mix(mix(texelFetch(uShell, ivec2(a0, hA), 0).r, texelFetch(uShell, ivec2(a1, hA), 0).r, ga), mix(texelFetch(uShell, ivec2(a0, hB), 0).r, texelFetch(uShell, ivec2(a1, hB), 0).r, ga), gh)) + 0.02;
}
vec3 objRot(vec3 p){ float a = 0.4 * sin(uTime * 0.23), c = cos(a), s = sin(a); return vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z); }
vec3 wrapAt(float u, float v, out vec3 n){
float cnt = min(uK, Mf);
float turns = max(0.35, cnt * uDp / uW * uWrap.w / (6.2832 * uWrap.z));
float th = -u * turns * 6.2832, y = uWrap.x + uWrap.w * 0.5 + u * (uWrap.y - uWrap.x - uWrap.w) + v * uWrap.w;
n = vec3(cos(th), 0.0, sin(th));
float r = shellR(th, y);
vec3 p = objRot(vec3(r * n.x, y, r * n.z)); n = objRot(n);
return vec3(uView * 0.5 + vec2(p.x, -p.y) * uObjS, p.z * uObjS);
}
O sObjWrap(){
O o = sBand();
float cnt = min(uK, Mf);
vec3 n, nq;
o.centre = wrapAt(clamp((cnt - gAge - 0.5 + (gFr - 0.5)) / cnt, 0.0, 1.0), gV, n);
o.corner = wrapAt(clamp((cnt - gAge - 0.5 + gTq) / cnt, 0.0, 1.0), gVc, nq);
o.tint *= 0.62 + 0.45 * max(dot(normalize(vec3(n.x, -n.y, n.z)), objLight(o.centre)), 0.0);
return feed(o);
}
float bornAt(int j){ j = ((j % Mi) + Mi) % Mi; vec4 r = texelFetch(uPath, ivec2(j, 1), 0); return r.w > 0.5 ? r.z : -1.0; }
float slowAt(int j){
float c = bornAt(j), a = bornAt(j - 6), b = bornAt(j + 6), n = 12.0;
if (b < 0.0 || b < c) { b = c; n -= 6.0; }
if (a < 0.0 || a > c) { a = c; n -= 6.0; }
float dt = (n > 0.0 && b > a) ? (b - a) / n : 0.03;
return 1.0 - smoothstep(220.0, 1000.0, uDp / max(dt, 0.004));
}
float slowQ(float t){ return mix(slowAt(gJ), slowAt(gJ + (t > 0.0 ? 1 : -1)), abs(t)); }
O sGlassLine(){
O o = base();
float wq = slowQ(gTq), wc = slowQ(gFr - 0.5);
float hq = uW * mix(0.07, 0.5, wq), tq = uW * mix(0.07, 0.3, wq), hc = uW * mix(0.07, 0.5, wc), tc = uW * mix(0.07, 0.3, wc);
float a = gVc * 6.2832, ac = gV * 6.2832;
o.corner = vec3(gPq + gNq * cos(a) * hq, tq * 1.2 + sin(a) * tq + tubeZ(gUc));
o.centre = vec3(gP + gT * (gFr - 0.5) * uDp + gN * cos(ac) * hc, tc * 1.2 + sin(ac) * tc + tubeZ(float(gJ) + gFr));
o.nrm = normalize(vec3(gNq * cos(a) / hq, sin(a) / tq));
o.glass = 1.0; o.tex = 0.0; o.line = 0.0; o.face = 1.0;
return o;
}
O sGlassClear(){
O o = base();
float hw = uW * 0.5, ht = uW * 0.34;
float a = (gVc + 0.5) * 3.14159, ac = (gV + 0.5) * 3.14159;
o.corner = vec3(gPq - gNq * cos(a) * hw, sin(a) * ht);
o.centre = vec3(gP + gT * (gFr - 0.5) * uDp - gN * cos(ac) * hw, sin(ac) * ht);
o.nrm = normalize(vec3(-gNq * cos(a) / hw, sin(a) / ht + 0.02));
o.glass = 1.0; o.clear = 1.0; o.tex = 1.0; o.line = 0.0; o.face = 1.0;
return o;
}
vec3 formC(float k, float u, float turns, out vec3 N){
float lon = u * turns * 6.2832;
if (k < 0.5) { float lat = mix(-1.25, 1.25, u); N = vec3(cos(lat) * cos(lon), sin(lat), cos(lat) * sin(lon)); return N; }
if (k < 1.5) { float th = u * 6.2832; N = vec3(cos(lon) * cos(th), sin(lon), cos(lon) * sin(th)); return vec3(0.7 * cos(th), 0.0, 0.7 * sin(th)) + N * 0.36; }
if (k < 2.5) { float y = mix(-0.92, 0.92, u); N = vec3(0.0, 1.0, 0.0); return vec3(cos(lon), 0.0, sin(lon)) * (0.12 + 0.88 * sqrt(max(0.0, 1.0 - y * y))) + vec3(0.0, y, 0.0); }
float t = u * 6.2832; N = vec3(cos(3.0 * t) * cos(2.0 * t), sin(3.0 * t), cos(3.0 * t) * sin(2.0 * t)); return vec3(0.62 * cos(2.0 * t), 0.0, 0.62 * sin(2.0 * t)) + N * 0.3;
}
vec3 formMix(float u, float turns, out vec3 N){
float ph = uK / 300.0 + uTime * 0.015, k0 = mod(floor(ph), 4.0), k1 = mod(k0 + 1.0, 4.0), w = smoothstep(0.5, 1.0, fract(ph));
vec3 n0, n1; vec3 c0 = formC(k0, u, turns, n0);
if (w <= 0.0) { N = n0; return c0; }
vec3 c1 = formC(k1, u, turns, n1);
N = mix(n0, n1, w);
return mix(c0, c1, w);
}
vec3 glassRot(vec3 p){
float a = uTime * 0.25, c = cos(a), s = sin(a); p = vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z);
float t = 0.45, ct = cos(t), st = sin(t); return vec3(p.x, ct * p.y - st * p.z, st * p.y + ct * p.z);
}
vec3 glassAt(float u, float v, out vec3 n){
float cnt = min(uK, Mf);
float R = 0.36 * min(uView.x, uView.y);
float turns = clamp(cnt * uDp / (6.2832 * R * 0.72), 1.5, 9.0);
float breathe = 0.5 + 0.5 * sin(uTime * 0.33);
float hw = uW * mix(0.2, 0.55, breathe), ht = uW * mix(0.1, 0.2, breathe);
vec3 N, Na;
vec3 C = formMix(u, turns, N);
vec3 T = normalize(formMix(u + 0.004, turns, Na) - C + vec3(1e-6, 0.0, 0.0));
vec3 B = normalize(cross(N, T) + vec3(0.0, 1e-5, 0.0)); N = cross(T, B);
float a = v * 6.2832, ca = cos(a), sa = sin(a);
vec3 p = glassRot(C * R + B * ca * hw + N * sa * ht);
vec3 nn = glassRot(normalize(B * ca / hw + N * sa / ht));
n = vec3(nn.x, -nn.y, nn.z);
vec3 sp = vec3(uView * 0.5 + vec2(p.x, -p.y), p.z);
vec2 d = uPen.xy - sp.xy; sp.xy += d * uPen.z * 0.6 * exp(-dot(d, d) / (uW * uW * 5.0));
return sp;
}
O sGlass(){
O o = base();
float cnt = min(uK, Mf);
vec3 nq;
o.corner = gR1.w > 0.5 ? glassAt(clamp((cnt - gAge - 0.5 + gTq) / cnt, 0.0, 1.0), gVc, nq) : vec3(uView * 0.5, 0.0);
o.centre = o.corner;
o.nrm = gR1.w > 0.5 ? nq : vec3(0.0, 0.0, 1.0); o.glass = 1.0; o.tex = 0.0; o.line = 0.0; o.face = 1.0; o.gate = gR1.w > 0.5 ? 1.0 : 0.0;
return o;
}
vec3 viewRot(vec3 p, vec2 c, float amt){
amt *= step(0.5, uPart);
p.xy -= c;
float ay = (uTilt.x * 0.8 + sin(uTime * 0.23) * 0.55) * amt, ax = (0.42 - uTilt.y * 0.6) * amt;
p = vec3(p.x * cos(ay) + p.z * sin(ay), p.y, -p.x * sin(ay) + p.z * cos(ay));
p = vec3(p.x, p.y * cos(ax) - p.z * sin(ax), p.y * sin(ax) + p.z * cos(ax));
p.xy += c;
return p;
}
vec3 proj4(vec4 p, float D4){ return p.xyz * (D4 / (D4 - p.w)); }
vec4 rot4(vec4 p, float a, float b, float g){
p = vec4(p.x * cos(a) - p.w * sin(a), p.y, p.z, p.x * sin(a) + p.w * cos(a));
p = vec4(p.x, p.y, p.z * cos(b) - p.w * sin(b), p.z * sin(b) + p.w * cos(b));
p = vec4(p.x * cos(g) - p.y * sin(g), p.x * sin(g) + p.y * cos(g), p.z, p.w);
return p;
}
O sMapLine(){
if ((gIv % 8) != 3 || (gIu % 2) != 0) return dotAt(gC0, vec2(0.0), vec3(0.0), 0.0, 0.0);
vec2 c = uView * 0.5;
float S = max(uView.x, uView.y) * 0.5;
float t = uTime * 0.28 + uK * 0.002;
float nwk = uNWk > 0.5 ? uNWk : 27.0;
float wk = (gR2.w / max(nwk - 1.0, 1.0)) - 0.5;
vec2 xy = (gC0.xy - c) / S;
vec4 p0 = vec4(xy, -0.22, wk * 0.9 - 0.35);
vec4 p1 = vec4(xy * 0.62, 0.22, wk * 0.9 + 0.35);
float a = t * 0.9 + uTilt.x * 1.2, b = t * 0.63 + 0.7 - uTilt.y * 1.0, g = t * 0.21;
vec3 A3 = proj4(rot4(p0, a, b, g), 2.4);
vec3 B3 = proj4(rot4(p1, a, b, g), 2.4);
vec3 A = viewRot(vec3(c + A3.xy * S, A3.z * S), c, 0.6);
vec3 B = viewRot(vec3(c + B3.xy * S, B3.z * S), c, 0.6);
vec3 P = mix(A, B, aQ.x * 0.5 + 0.5);
vec2 d = B.xy - A.xy; float L = length(d); d = L > 1e-3 ? d / L : vec2(1.0, 0.0);
O o = base();
o.centre = (A + B) * 0.5;
o.corner = P + vec3(vec2(-d.y, d.x) * 0.55 * aQ.y, 0.0);
o.col = (photo(gR2.w, gUVp) * 0.2 + 0.012) * smoothstep(0.0, 1.8, uPartT);
o.tex = 0.0; o.alpha = 0.0; o.shape = vec2(L * 0.5, 0.55);
return o;
}
O sEcho(){
const int K = 4;
int k = gIv / (NVi / K);
float lv = (float(gIv - k * (NVi / K)) + 0.5 + aQ.y * 0.5) / float(NVi / K) - 0.5;
float kc = float(k) - float(K - 1) * 0.5;
int lag = k * 5;
int jk = gJ - lag; jk = jk < 0 ? jk + Mi : jk;
int jk2 = jk + 1 == Mi ? 0 : jk + 1;
vec4 r = texelFetch(uPath, ivec2(jk, 0), 0);
vec4 r2 = texelFetch(uPath, ivec2(jk2, 0), 0);
float okk = texelFetch(uPath, ivec2(jk, 1), 0).w;
if (okk < 0.5) { r = vec4(gP, gT); r2 = r; }
float fu = gFr + aQ.x * 0.25;
vec2 Pp = mix(r.xy, r2.xy, clamp(fu, 0.0, 1.0) * step(distance(r.xy, r2.xy), uDp * 1.6));
vec2 Tp = normalize(mix(r.zw, r2.zw, fu) + vec2(1e-5, 0.0));
vec2 Np = vec2(-Tp.y, Tp.x);
float breathe = 0.5 + 0.5 * sin(uTime * 0.31);
float deep = smoothstep(0.3, 2.6, uPartT) * mix(0.55, 1.0, breathe) * step(0.5, uPart);
vec2 c = uView * 0.5;
vec3 X = vec3(Pp + Np * (lv * uW * 0.34 + kc * uW * mix(0.42, 0.75, breathe)), 0.0);
X.z = kc * uW * 3.2 * deep - gHd * uW * 26.0 * deep;
X = viewRot(X, c, deep);
O o = base();
o.corner = X;
o.centre = viewRot(vec3(Pp + Np * kc * uW * mix(0.42, 0.75, breathe), kc * uW * 3.2 * deep - gHd * uW * 26.0 * deep), c, deep);
float nwk = uNWk > 0.5 ? uNWk : 27.0;
o.work = mod(gR2.w + float(k) * 7.0, nwk);
o.uv = vec2(gUVs.x, lv + 0.5);
o.line = 1.0;
o.lit = 1.0 - 0.25 * deep * gHd;
return o;
}
vec4 clifford(float u, float v){ return vec4(cos(u), sin(u), cos(v), sin(v)) * 0.70710678; }
vec3 stereo(vec4 p){ return p.xyz / max(1.0 - p.w, 0.22); }
O sClifford(){
vec2 c = uView * 0.5;
float S = min(uView.x, uView.y) * 0.5;
float t = uTime * 0.22 + uK * 0.002;
float a = t + uTilt.x * 1.1, b = t * 0.71 + 0.6 - uTilt.y * 0.9, g = t * 0.13;
float uC = (float(gIu) + 0.5 + aQ.x * 0.5) / float(${tt}) * 6.2831853;
float vC = (float(gIv) + 0.5 + aQ.y * 0.5) / float(NVi) * 6.2831853;
float uM = (float(gIu) + 0.5) / float(${tt}) * 6.2831853;
float vM = (float(gIv) + 0.5) / float(NVi) * 6.2831853;
vec3 P = proj4(rot4(clifford(uC, vC), a, b, g), 1.7);
vec3 M = proj4(rot4(clifford(uM, vM), a, b, g), 1.7);
O o = base();
o.corner = viewRot(vec3(c + P.xy * S, P.z * S), c, 0.35);
o.centre = viewRot(vec3(c + M.xy * S, M.z * S), c, 0.35);
float nwk = uNWk > 0.5 ? uNWk : 27.0;
float fu = uC / 6.2831853 * nwk;
o.work = mod(floor((uM / 6.2831853) * nwk), nwk);
o.uv = vec2(fu - floor((uM / 6.2831853) * nwk), vC / 6.2831853);
o.lit = clamp(0.55 + 0.45 * (1.0 - length(M) / 4.0), 0.35, 1.1);
o.gate = 1.0;
return o;
}
vec4 hopf(vec3 n, float t){
float k = inversesqrt(max(2.0 * (1.0 + n.z), 1e-4));
return k * vec4((1.0 + n.z) * cos(t), n.x * sin(t) - n.y * cos(t), n.x * cos(t) + n.y * sin(t), (1.0 + n.z) * sin(t));
}
O sHopf(){
vec2 c = uView * 0.5;
float S = min(uView.x, uView.y) * 0.16;
float tm = uTime * 0.2 + uK * 0.002;
float a = tm + uTilt.x * 1.1, b = tm * 0.67 + 0.4 - uTilt.y * 0.9, g = tm * 0.11;
int ring = gIv / 16, lon = gIv - ring * 16;
float lat = mix(-0.75, 0.95, (float(ring) + 0.5) / 4.0) + sin(uTime * 0.17 + float(ring)) * 0.08;
float ph = (float(lon) + 0.5) / 16.0 * 6.2831853 + float(ring) * 0.4;
vec3 n = vec3(cos(lat) * cos(ph), cos(lat) * sin(ph), sin(lat));
float t0 = float(gIu) / float(${tt}) * 6.2831853;
float t1 = float(gIu + 1) / float(${tt}) * 6.2831853;
vec4 h0 = rot4(hopf(n, t0).yzwx, a, b, g), h1 = rot4(hopf(n, t1).yzwx, a, b, g);
vec3 A3 = stereo(h0), B3 = stereo(h1);
vec3 A = viewRot(vec3(c + A3.xy * S, A3.z * S), c, 0.35);
vec3 B = viewRot(vec3(c + B3.xy * S, B3.z * S), c, 0.35);
vec3 P = mix(A, B, aQ.x * 0.5 + 0.5);
vec2 d = B.xy - A.xy; float L = length(d); d = L > 1e-3 ? d / L : vec2(1.0, 0.0);
O o = base();
o.centre = (A + B) * 0.5;
o.corner = P + vec3(vec2(-d.y, d.x) * 0.6 * aQ.y, 0.0);
float nwk = uNWk > 0.5 ? uNWk : 27.0;
vec3 pc = photo(mod(float(gIv) * 5.0, nwk), vec2(t0 / 6.2831853, (float(ring) + 0.5) / 4.0));
o.col = (pc * 0.55 + 0.03) * smoothstep(0.0, 1.8, uPartT);
o.tex = 0.0; o.alpha = 0.0; o.shape = vec2(L * 0.5, 0.6);
o.gate = 1.0;
return o;
}
O sCone(){
const int NC = 40, NR = 32;
int k = gIu / NR, ir = gIu - k * NR;
float cnt = min(uK, Mf);
float an = (float(k) + 0.5) / float(NC);
int j = int(mod(uK - 1.0 - floor(an * max(cnt - 1.0, 0.0)), Mf));
vec4 r0 = texelFetch(uPath, ivec2(j, 0), 0);
float ok = texelFetch(uPath, ivec2(j, 1), 0).w;
float wk = texelFetch(uPath, ivec2(j, 2), 0).w;
if (ok < 0.5 || cnt < 2.0) return dotAt(gC0, vec2(0.0), vec3(0.0), 0.0, 0.0);
float S = min(uView.x, uView.y);
float g = fract(uTime * 0.07 + an * 1.0 + h1 * 0.0);
float R = S * 0.62 * g, H = S * 0.9 * g;
vec2 c = uView * 0.5;
float rho = (float(ir) + 0.5 + aQ.x * 0.5) / float(NR);
float rhoC = (float(ir) + 0.5) / float(NR);
float ph = (float(gIv) + 0.5 + aQ.y * 0.5) / float(NVi) * 6.2831853;
float phC = (float(gIv) + 0.5) / float(NVi) * 6.2831853;
vec3 P = vec3(r0.xy + vec2(cos(ph), sin(ph)) * R * rho, -H * (1.0 - rho));
vec3 M = vec3(r0.xy + vec2(cos(phC), sin(phC)) * R * rhoC, -H * (1.0 - rhoC));
float amt = 0.9;
O o = base();
o.corner = viewRot(P, c, amt);
o.centre = viewRot(M, c, amt);
vec3 pc = photo(wk, vec2(phC / 6.2831853, rhoC));
float soft = smoothstep(0.0, 0.12, g) * pow(1.0 - g, 1.6) * (0.25 + 0.75 * rhoC * rhoC);
o.col = (pc * 0.3 + 0.01) * soft * smoothstep(0.0, 1.8, uPartT);
o.tex = 0.0; o.alpha = 0.0;
o.gate = 1.0;
return o;
}
O sTess(){
const int G = 58;
int f = gI / (G * G), q = gI - f * G * G;
if (f >= 24) return dotAt(gC0, vec2(0.0), vec3(0.0), 0.0, 0.0);
int iu = q / G, iv = q - iu * G;
int pr = f / 4, sg = f - pr * 4;
ivec2 ax = pr == 0 ? ivec2(0, 1) : pr == 1 ? ivec2(0, 2) : pr == 2 ? ivec2(0, 3) : pr == 3 ? ivec2(1, 2) : pr == 4 ? ivec2(1, 3) : ivec2(2, 3);
ivec2 fx = pr == 0 ? ivec2(2, 3) : pr == 1 ? ivec2(1, 3) : pr == 2 ? ivec2(1, 2) : pr == 3 ? ivec2(0, 3) : pr == 4 ? ivec2(0, 2) : ivec2(0, 1);
float shrink = 0.78;
float s0 = ((float(iu) + 0.5) / float(G)) * 2.0 - 1.0, t0 = ((float(iv) + 0.5) / float(G)) * 2.0 - 1.0;
float sv = s0 + aQ.x * shrink / float(G), tv = t0 + aQ.y * shrink / float(G);
vec4 pv = vec4(0.0), pm = vec4(0.0);
pv[ax.x] = sv; pv[ax.y] = tv; pm[ax.x] = s0; pm[ax.y] = t0;
float fa = (sg & 1) == 1 ? 1.0 : -1.0, fb = (sg & 2) == 2 ? 1.0 : -1.0;
pv[fx.x] = fa; pv[fx.y] = fb; pm[fx.x] = fa; pm[fx.y] = fb;
pv *= 0.5; pm *= 0.5;
float tm = uTime * 0.24 + uK * 0.002;
float a = tm * 1.7 + uTilt.x * 1.1, b = tm * 0.69 + 0.5 - uTilt.y * 0.9, g = tm * 0.17;
vec3 P = proj4(rot4(pv, a, b, g), 2.2);
vec3 M = proj4(rot4(pm, a, b, g), 2.2);
vec2 c = uView * 0.5;
float S = min(uView.x, uView.y) * 0.4;
O o = base();
o.corner = viewRot(vec3(c + P.xy * S, P.z * S), c, 0.45);
o.centre = viewRot(vec3(c + M.xy * S, M.z * S), c, 0.45);
float nwk = uNWk > 0.5 ? uNWk : 27.0;
o.work = mod(float(f) * 5.0 + 3.0, nwk);
o.uv = vec2(s0 * 0.5 + 0.5, t0 * 0.5 + 0.5);
o.lit = clamp(0.5 + 0.5 * (1.0 - length(M) / 3.0), 0.4, 1.1);
o.gate = 1.0;
return o;
}
O sCity(){
const int GX = 40, GY = 86, NB = GX * GY;
int b = gI / 5, f = gI - b * 5;
if (b >= NB) return dotAt(gC0, vec2(0.0), vec3(0.0), 0.0, 1.0);
int by = b / GX, bx = b - by * GX;
vec2 cell = uView / vec2(float(GX), float(GY));
vec2 cen = (vec2(float(bx), float(by)) + 0.5) * cell;
float nwk = uNWk > 0.5 ? uNWk : 27.0;
float wk = mod(floor(uK / 120.0), nwk);
vec2 uvC = cen / uView;
vec3 pc = photo(wk, uvC);
float l = dot(pc, vec3(0.2126, 0.7152, 0.0722));
float H = min(uView.x, uView.y) * 0.18;
float dpen = distance(cen, uPen.xy);
float press = uPen.z * exp(-dpen * dpen / (uW * uW * 30.0));
float wave = sin(dpen * 0.045 - uTime * 3.0) * uPen.z * exp(-dpen / (uW * 14.0)) * 0.25;
float h = H * (0.06 + 0.94 * pow(l, 1.4)) * (1.0 - 0.8 * press + wave) * smoothstep(0.0, 1.6, uPartT);
vec2 hs = cell * 0.5 * 0.86;
vec3 P, M; float lit;
if (f == 0) { P = vec3(cen + aQ * hs, h); M = vec3(cen, h); lit = 1.0; }
else {
vec2 nd = f == 1 ? vec2(1.0, 0.0) : f == 2 ? vec2(-1.0, 0.0) : f == 3 ? vec2(0.0, 1.0) : vec2(0.0, -1.0);
vec2 td = vec2(-nd.y, nd.x);
vec2 e = cen + nd * hs;
P = vec3(e + td * hs * aQ.x, (aQ.y * 0.5 + 0.5) * h);
M = vec3(e, h * 0.5);
lit = f == 1 ? 0.62 : f == 2 ? 0.42 : f == 3 ? 0.78 : 0.5;
}
vec2 c = uView * 0.5;
O o = base();
o.corner = viewRot(P, c, 1.0);
o.centre = viewRot(M, c, 1.0);
o.work = wk;
o.uv = f == 0 ? (P.xy / uView) : uvC;
o.lit = lit * (0.85 + 0.25 * smoothstep(0.0, H, h));
o.gate = 1.0;
return o;
}
const int TK = 9;
vec2 towerXZ(int k, float S){
int gx = k % 3, gz = k / 3;
vec2 j = vec2(hsh(uint(k) * 31U + 5U), hsh(uint(k) * 17U + 11U)) - 0.5;
return (vec2(float(gx), float(gz)) - 1.0) * S * 0.62 + j * S * 0.16;
}
float towerH(int k, float Hb){ return Hb * (0.62 + 0.38 * hsh(uint(k) * 13U + 3U)); }
float riseOf(int k){
float ph = fract(uTime / 8.0 + hsh(uint(k) * 7U + 1U) * 0.12);
return smoothstep(0.06, 0.42, ph) * (1.0 - smoothstep(0.72, 0.97, ph));
}
vec3 grainW(int i, float S, float R, float Hb, out float tt, out float lift, out float side){
int k = i % TK;
float a1 = hsh(uint(i) * 2U + 101U), a2 = hsh(uint(i) * 5U + 7U), a3 = hsh(uint(i) * 11U + 3U);
vec2 cp = towerXZ(k, S);
float th = a1 * 6.2831853;
float rd = R * (0.3 + 0.7 * sqrt(a2));
vec3 pd = vec3(cp.x + cos(th) * rd, a3 * 3.0, cp.y + sin(th) * rd);
tt = a2;
float Hk = towerH(k, Hb);
float y = tt * Hk;
float ang = th + uTime * (0.5 + 1.1 * tt) + float(k);
float rt = R * 0.5 * (0.72 + 0.34 * sin(y * 0.055 + float(k) * 1.7)) * (0.8 + 0.4 * a3);
vec3 pt = vec3(cp.x + cos(ang) * rt, y, cp.y + sin(ang) * rt);
float rise = riseOf(k);
lift = smoothstep(tt * 0.45, tt * 0.45 + 0.55, rise);
vec3 p = mix(pd, pt, lift);
float mid = lift * (1.0 - lift) * 4.0;
p.xz += vec2(cos(ang + 1.3), sin(ang + 1.3)) * R * 0.25 * mid;
side = cos(ang - 2.4);
return p;
}
vec3 camW(vec3 p, vec2 c, float Y0){
float ya = 0.55 + sin(uTime * 0.07) * 0.35 + uTilt.x * 0.9;
float pi = 0.62 - uTilt.y * 0.35;
float x1 = p.x * cos(ya) + p.z * sin(ya), z1 = -p.x * sin(ya) + p.z * cos(ya);
float y2 = p.y * cos(pi) - z1 * sin(pi), z2 = p.y * sin(pi) + z1 * cos(pi);
return vec3(c.x + x1, c.y + Y0 - y2, z2);
}
O sTwister(){
const int NF = 64;
int NG = ${tt} * NVi - NF * NF;
vec2 c = uView * 0.5;
float S = uView.x * 0.82, R = S * 0.2, Hb = uView.y * 0.42, Y0 = uView.y * 0.12;
float appear = smoothstep(0.0, 1.0, uPartT);
vec3 gray = vec3(0.80, 0.81, 0.84);
if (gI >= NG) {
int q = gI - NG; int fz = q / NF, fx = q - fz * NF;
vec2 cell = vec2(float(fx), float(fz)) / float(NF) - 0.5;
vec2 cc = (vec2(float(fx), float(fz)) + 0.5) / float(NF) - 0.5;
vec3 P = vec3((cell + (aQ * 0.5 + 0.5) / float(NF)) * S * 2.0, 0.0).xzy;
vec3 M = vec3(cc * S * 2.0, 0.0).xzy;
float sh = 0.0;
vec2 Ld = normalize(vec2(0.75, 0.55));
for (int k = 0; k < TK; k++) {
vec2 b0 = towerXZ(k, S);
float L = towerH(k, Hb) * 1.1 * riseOf(k) + R * 0.2;
vec2 b1 = b0 + Ld * L;
vec2 pa = M.xz - b0, ba = b1 - b0;
float hh = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-3), 0.0, 1.0);
float d = length(pa - ba * hh);
sh = max(sh, (1.0 - smoothstep(R * 0.25, R * 0.75, d)) * (0.35 + 0.65 * riseOf(k)));
}
O o = base();
o.corner = camW(P, c, Y0); o.centre = camW(M, c, Y0);
o.col = vec3(0.30, 0.31, 0.34) * (1.0 - 0.72 * sh) * appear; o.tex = 0.0;
o.gate = 1.0;
return o;
}
float tt, lift, side;
vec3 w = grainW(gI, S, R, Hb, tt, lift, side);
vec3 sp = camW(w, c, Y0);
float lit = mix(0.85, 0.42 + 0.6 * max(side, 0.0), lift) * (0.9 + 0.2 * h2);
vec3 col = gray * lit * appear;
if ((gI % 12) == 5 && lift > 0.3) {
int j = gI + TK * (37 + int(h3 * 40.0));
if (j < NG) {
float t2, l2, s2;
vec3 w2 = grainW(j, S, R, Hb, t2, l2, s2);
vec3 sp2 = camW(w2, c, Y0);
vec2 d = sp2.xy - sp.xy; float Ld = length(d);
if (Ld > 2.0 && Ld < uView.x * 0.22) {
O o = ori((sp + sp2) * 0.5, d / Ld, Ld * 0.5, 0.35, gray * 0.16 * lift * appear);
o.alpha = 0.0; o.gate = 1.0;
return o;
}
}
}
O o = dotAt(sp, vec2(1.55), col, 1.0, 1.0);
o.gate = 1.0;
return o;
}
O sSpawn(){
const int GX = 160, GY = 512;
int gy = gI / GX, gx = gI - gy * GX;
vec2 cell = uView / vec2(float(GX), float(GY));
vec2 p = (vec2(float(gx), float(gy)) + 0.5) * cell;
float tq = floor(uTime * 12.0) / 12.0;
float cnt = min(uK, Mf);
float f = 0.0;
for (int b = 0; b < 8; b++) {
float hb = hsh(uint(b) * 977U + 13U), hc = hsh(uint(b) * 331U + 7U);
float an = (float(b / 2) + 0.5) / 4.0;
int j = int(mod(uK - 1.0 - floor(an * max(cnt - 1.0, 0.0)), Mf));
vec4 r0 = texelFetch(uPath, ivec2(j, 0), 0);
bool ok = texelFetch(uPath, ivec2(j, 1), 0).w > 0.5 && cnt > 2.0;
vec2 base = ok ? r0.xy : uView * vec2(0.25 + 0.5 * hb, 0.2 + 0.6 * hc);
float sgn = (b % 2 == 0) ? 1.0 : -1.0;
float life = fract(tq / 7.0 + hb);
float grow = smoothstep(0.0, 0.25, life) * (1.0 - smoothstep(0.8, 1.0, life));
vec2 drift = vec2(sin(tq * (0.3 + hb * 0.4) + hc * 6.0), cos(tq * (0.25 + hc * 0.35) + hb * 6.0)) * uView.x * 0.12;
vec2 split = vec2(cos(hb * 6.28), sin(hb * 6.28)) * sgn * uView.x * 0.07 * (0.5 + 0.5 * sin(tq * 0.6 + hc * 5.0));
vec2 c = base + drift + split;
float R = uView.x * (0.07 + 0.07 * hc) * grow;
vec2 d = (p - c) * vec2(1.0, 1.15);
f += R * R / (dot(d, d) + 1.0);
}
float colH = hsh(uint(gx) * 2654U + uint(tq * 12.0) * 7U);
float run = hsh(uint(gx) * 131U + uint(gy / 6) * 977U + uint(tq * 12.0));
float ink = 0.0;
if (f > 1.0) {
ink = 1.0;
float ring = abs(fract(f * 1.6) - 0.5);
if (f < 2.6 && ring < 0.08 && colH > 0.35) ink = 0.0;
} else if (f > 0.42) {
float k = (f - 0.42) / 0.58;
ink = run < k * k * 0.95 ? 1.0 : 0.0;
}
ivec2 blk = ivec2(gx / 5, gy / 8);
float bh = hsh(uint(blk.x) * 7919U + uint(blk.y) * 104729U + uint(tq * 4.0) * 31U);
if (f > 0.3 && f < 1.4 && bh < 0.05) ink = 1.0 - ink;
vec3 paper = vec3(0.925, 0.918, 0.895), black = vec3(0.06, 0.06, 0.065);
O o = dotAt(vec3(p, 0.0), cell * 0.5 + 0.05, mix(paper, black, ink), 0.0, 1.0);
o.gate = 1.0;
return o;
}
const int DK = 9;
const vec3 D_INK = vec3(0.05, 0.05, 0.055);
const vec3 D_PAPER = vec3(0.925, 0.918, 0.895);
const vec3 D_GRAY = vec3(0.80, 0.81, 0.84);
const vec3 D_EXPO = vec3(0.075, 0.074, 0.078);
const vec3 D_SHADE = vec3(0.62, 0.62, 0.64);
const float D_PI = 3.14159265;
float dsm(float a, float b, float t){ return smoothstep(a, b, t); }
vec2 dPath(float age){
float n = min(uK, Mf);
if (n < 1.0) return uView * 0.5;
int j = int(mod(uK - 1.0 - clamp(age, 0.0, n - 1.0), Mf));
return texelFetch(uPath, ivec2(j, 0), 0).xy;
}
float dCnt(){ return max(min(uK, Mf), 2.0); }
vec2 dDropC(int k, float tq, float kt){
vec2 c = dPath((float(k) + 0.5) / float(DK) * (dCnt() - 1.0));
c += vec2(sin(tq * 0.7 + float(k) * 1.3), cos(tq * 0.55 + float(k) * 2.1)) * uView.x * 0.02 * (1.0 - kt);
return c;
}
float dDropR(int k){
float hk = hsh(uint(k) * 53U + 5U);
return clamp(sqrt(dCnt() * uDp * 16.0 / (float(DK) * 3.14159)), 22.0, uView.x * 0.12) * (0.75 + 0.55 * hk);
}
float dTowerH(int k){ return uView.y * (0.3 + 0.22 * hsh(uint(k) * 13U + 3U)); }
float dvCamP = 1.2;
float dvTiltK = 1.0;
float dPit(float kt){ return mix(1.5707963, dvCamP - uTilt.y * 0.15 * dvTiltK, kt); }
float dYaw(float kt){ return kt * (0.16 + 0.1 * sin(uTime * 0.06) + uTilt.x * 0.5 * dvTiltK); }
float dvCamY = 0.0;
vec3 dCam(vec3 p, float kt){
vec2 c = uView * 0.5;
float pit = dPit(kt), yaw = dYaw(kt);
float zm = mix(1.0, uFlat > 0.5 ? 1.45 : 0.94, kt);
float Y0 = mix(0.0, uView.y * 0.03, kt) + dvCamY * kt;
float x1 = p.x * cos(yaw) + p.z * sin(yaw), z1 = -p.x * sin(yaw) + p.z * cos(yaw);
float y2 = p.y * cos(pit) - z1 * sin(pit), z2 = p.y * sin(pit) + z1 * cos(pit);
return vec3(c.x + x1 * zm, c.y + Y0 - y2 * zm, z2 * zm);
}
vec2 dFloorAt(vec2 s, float kt){
vec2 c = uView * 0.5;
float pit = dPit(kt), yaw = dYaw(kt);
float zm = mix(1.0, uFlat > 0.5 ? 1.45 : 0.94, kt), Y0 = mix(0.0, uView.y * 0.03, kt) + dvCamY * kt;
float x1 = (s.x - c.x) / zm, y2 = -(s.y - c.y - Y0) / zm;
float z1 = -y2 / max(sin(pit), 0.2);
return vec2(x1 * cos(yaw) - z1 * sin(yaw), x1 * sin(yaw) + z1 * cos(yaw));
}
struct DP { vec3 c; vec3 e; vec2 hs; float seg; float rnd; vec3 col; float a; };
DP dDot(vec3 c, vec2 hs, float rnd, vec3 col){ DP d; d.c = c; d.e = c; d.hs = hs; d.seg = 0.0; d.rnd = rnd; d.col = col; d.a = 1.0; return d; }
DP dSeg(vec3 a, vec3 b, float w, vec3 col, float al){ DP d; d.c = a; d.e = b; d.hs = vec2(0.0, w); d.seg = 1.0; d.rnd = 0.0; d.col = col; d.a = al; return d; }
vec3 dCorner(DP d){
if (d.seg < 0.5) return d.c + vec3(aQ * d.hs, 0.0);
vec3 m = (d.c + d.e) * 0.5; vec2 dv = d.e.xy - d.c.xy; float L = length(dv); vec2 u = L > 1e-3 ? dv / L : vec2(1.0, 0.0);
return m + vec3(u * L * 0.5 * aQ.x + vec2(-u.y, u.x) * d.hs.y * aQ.y, (d.e.z - d.c.z) * 0.5 * aQ.x);
}
vec3 dCentre(DP d){ return (d.c + d.e) * 0.5; }
vec2 dShape(DP d){ return d.seg < 0.5 ? d.hs : vec2(max(length(d.e.xy - d.c.xy) * 0.5, 0.3), d.hs.y); }
vec2 dWake(vec2 p, float r){
vec2 d = vec2(0.0); float ws = 0.0;
for (int i = 0; i < 10; i++) {
float age = uTrA[i];
if (age > 1.6) continue;
vec2 q = p - uTr[i].xy;
float w = exp(-dot(q, q) / (2.0 * r * r)) * exp(-age / 0.5);
d += uTr[i].zw * w; ws += w;
}
return ws > 1e-4 ? d / ws * min(ws, 1.0) * 0.085 : vec2(0.0);
}
vec2 dScr(vec3 p){
float zz = p.z * smoothstep(0.0, 1.4, uPart > 0.5 ? uPartT + float(uPart > 1.5) * 9.0 : 0.0);
vec2 ctr = uView * 0.5;
return ctr + uCam + (p.xy - ctr - uCam) * 1500.0 / (1500.0 - zz);
}
float dTrace(vec2 s, float r){
float r2 = 2.0 * r * r;
float m = 0.0;
for (int i = 0; i < 9; i++) {
float a0 = uTrA[i], a1 = uTrA[i + 1];
if (a0 > 1.6 || a1 > 1.6 || abs(a1 - a0) > 0.25) continue;
vec2 p0 = uTr[i].xy, e = uTr[i + 1].xy - p0;
float h = clamp(dot(s - p0, e) / max(dot(e, e), 1e-3), 0.0, 1.0);
vec2 q = s - (p0 + e * h);
m = max(m, exp(-dot(q, q) / r2) * exp(-mix(a0, a1, h) / 0.6));
}
if (uTrA[0] < 1.6) { vec2 q = s - uTr[0].xy; m = max(m, exp(-dot(q, q) / r2) * exp(-uTrA[0] / 0.6)); }
return m;
}
float dvA1, dvA2, dvA3, dvTh, dvRk, dvTt, dvHy;
float dCamPath(float t){ return uFlat > 0.5 && t < 42.5 ? 1.5707963 : t < 42.5 ? 1.2 - 0.44 * dsm(27.0, 30.5, t) + 0.6 * dsm(34.3, 36.6, t) : 1.2; } int dvK; vec2 dvCk; vec2 dvLine; bool dvValid; float dvS;
DP dLine(){
vec2 c = uView * 0.5;
float rh = fract(sin(floor(gV * 24.0) * 12.9898 + 4.1) * 43758.5453);
bool dry = abs(gV) > 0.5 && rh > 0.45 && sin(dvS * 9.0 + rh * 6.2831853) > 0.2;
return dDot(dCam(vec3(dvLine.x - c.x, 5.0, dvLine.y - c.y), 0.0), vec2(dvValid && !dry ? 1.35 : 0.0), 0.0, D_INK);
}
bool dvWeb;
float dvTu;
vec3 dvTy = vec3(0.0, 0.0, -1.0);
vec2 dGlyphPt(int i){ vec2 p = texelFetch(uGlyph, ivec2(i % 1024, i / 1024), 0).xy; float h = uView.y * 0.97; return uView * 0.5 + (p - 0.5) * vec2(h * uGlyphN.z, h); }
DP dGlyph(float t){
vec2 c = uView * 0.5;
int NF = int(uGlyphN.x), NE = int(uGlyphN.y);
if (dvA1 >= 0.065) { vec2 p = dGlyphPt(gI % NF); return dDot(dCam(vec3(p.x - c.x, 5.0, p.y - c.y), 0.0), vec2(1.3), 0.0, D_INK); }
float h = hsh(uint(gI) * 7U + 5U), h2 = hsh(uint(gI) * 13U + 9U), h3 = hsh(uint(gI) * 17U + 3U);
vec2 a = dGlyphPt(NF + int(h2 * float(NE)) % NE), e;
if (h < 0.5) e = dGlyphPt(NF + int(h3 * float(NE)) % NE);
else if (h < 0.85) {
float bd = 1e9;
for (int j = 0; j < 6; j++) { vec2 q = dGlyphPt(NF + int(hsh(uint(gI) * 31U + uint(j) * 7U + 11U) * float(NE)) % NE); float d = dot(q - a, q - a); if (d > 4.0 && d < bd) { bd = d; e = q; } }
if (bd > 1e8) e = a;
}
else e = dPath(floor(h3 * (dCnt() - 1.0)));
float g = dsm(1.6 + h * 0.9, 2.3 + h * 0.9, t);
vec2 m = mix(a, e, g);
return dSeg(dCam(vec3(a.x - c.x, 5.0, a.y - c.y), 0.0), dCam(vec3(m.x - c.x, 5.0, m.y - c.y), 0.0), 0.16, D_INK, 1.0);
}
vec2 dAnchor(int k){
vec2 a = k == 0 ? vec2(0.04, 0.07) : k == 1 ? vec2(0.52, 0.012) : k == 2 ? vec2(0.965, 0.13) : k == 3 ? vec2(0.988, 0.6) : k == 4 ? vec2(0.76, 0.978) : k == 5 ? vec2(0.2, 0.948) : vec2(0.015, 0.46);
return a * uView;
}
DP dWeb(float t){
vec2 c = uView * 0.5;
float cnt = dCnt();
float h = hsh(uint(gI) * 7U + 5U), h2 = hsh(uint(gI) * 13U + 9U);
vec2 a = dPath(floor(dvA2 * (cnt - 1.0))), e;
if (h < 0.56) e = dPath(floor(h2 * (cnt - 1.0)));
else if (h < 0.76) e = dAnchor(min(6, int(h2 * 7.0)));
else if (h < 0.96) e = dPath(floor(clamp(dvA2 + (h2 - 0.5) * 0.16, 0.0, 1.0) * (cnt - 1.0)));
else { a = dAnchor(min(6, int(h2 * 7.0))); e = dAnchor(min(6, int(fract(h2 * 7.0 + 0.37) * 7.0))); }
float g = dsm(1.1 + h * 0.9, 1.7 + h * 0.9, t);
vec2 m = mix(a, e, g);
return dSeg(dCam(vec3(a.x - c.x, 5.0, a.y - c.y), 0.0), dCam(vec3(m.x - c.x, 5.0, m.y - c.y), 0.0), 0.17, D_INK, 1.0);
}
DP dDrop(float kt){
vec2 c = uView * 0.5;
float tq = floor(uTime * 12.0) / 12.0;
bool halo = dvA3 < 0.16;
float br = 1.0 + 0.07 * sin(tq * 2.1 + float(dvK) * 1.9);
float rd = halo ? dvRk * br * (1.0 + 0.4 * dvA2) : dvRk * br * sqrt(dvA2);
vec2 p = dvCk + vec2(cos(dvTh), sin(dvTh)) * rd;
vec2 hs = vec2(1.35);
if (halo) { hs = vec2(0.55, 1.5 + 4.5 * dvA1); p.y += (hsh(uint(gI) * 7U + uint(tq * 12.0)) - 0.5) * 4.0; }
vec3 col = (dvK % 3 == 0 && !halo && dvA2 > 0.33 && dvA2 < 0.43) ? D_PAPER : D_INK;
return dDot(dCam(vec3(p.x - c.x, 5.0, p.y - c.y), kt), hs, 0.0, col);
}
vec3 dSunAt(vec2 s, float kt){ vec2 f = dFloorAt(s, kt); return vec3(f.x, uView.y * 2.0, f.y); }
vec3 dSunP(float kt){ return dSunAt(uSun.xy + vec2(0.0, dvCamY * kt * (1.0 - uSun.z)), kt); }
vec3 dCamDir(float kt){ float pit = dPit(kt), yaw = dYaw(kt); return vec3(-sin(yaw) * cos(pit), sin(pit), cos(yaw) * cos(pit)); }
float dExpo(vec2 fp, float t){
if (t >= 42.5) return 0.0;
vec2 sf = dFloorAt(uSun.xy, 1.0);
float de = clamp(length(fp - sf) / length(uView), 0.0, 1.0);
return dsm(17.4 + de * 0.15, 18.4 + de * 0.15, t);
}
vec3 dCast(vec3 P, vec3 L){ float dy = max(L.y - P.y, L.y * 0.12); vec3 S = L + (P - L) * (L.y / dy); S.y = 0.6; return S; }
vec2 dSandUV(){
vec2 uv = vec2(hsh(uint(gI) * 13U + 17U), hsh(uint(gI) * 19U + 5U));
uv.y += 0.012 * sin(uv.x * 18.0 + uv.y * 6.0);
return uv;
}
const float CHL_K = 2.0;
vec2 dPlateC(){ return uView * vec2(0.58, 0.46); }
float dPlateL(){ return max(uView.x, uView.y) * 1.3; }
vec2 dPlate(vec2 uv){ vec2 q = (uv - 0.5) * dPlateL(); float co = cos(uChlR), si = sin(uChlR); return dPlateC() + vec2(co * q.x - si * q.y, si * q.x + co * q.y); }
vec2 dPlateUV(vec2 s){ vec2 d = s - dPlateC(); float co = cos(uChlR), si = sin(uChlR); return vec2(co * d.x + si * d.y, -si * d.x + co * d.y) / dPlateL() + 0.5; }
vec2 dSandScr(){ return uView * 0.5 + (dSandUV() - 0.5) * uView * 1.08; }
float chlF(vec2 uv, float n, float m, float sg){ n *= CHL_K; m *= CHL_K; return cos(n * D_PI * uv.x) * cos(m * D_PI * uv.y) + sg * cos(m * D_PI * uv.x) * cos(n * D_PI * uv.y); }
vec2 chlG(vec2 uv, float n, float m, float sg){
float a = n * CHL_K * D_PI, b = m * CHL_K * D_PI;
return vec2(-a * sin(a * uv.x) * cos(b * uv.y) - sg * b * sin(b * uv.x) * cos(a * uv.y),
-b * cos(a * uv.x) * sin(b * uv.y) - sg * a * cos(b * uv.x) * sin(a * uv.y));
}
float chlRing(vec2 uv, out vec2 g){
vec2 asp = vec2(0.9 * uView.x, 0.84 * uView.y) / (0.84 * uView.y);
vec2 fu = dPlateUV(uFing.xy);
vec2 d = (uv - fu) * asp; float r = length(d) + 1e-4;
float k = 26.0 + 40.0 * uPenV;
g = -k * sin(k * r) * d * asp / r;
return cos(k * r);
}
#ifdef TY_FORM
float dvTyW = 0.0;
float dvTyOn = 0.0;
float dvTyHol = 0.0;
vec3 tyFld(vec2 uv){
vec4 T = textureLod(uTyFld, dPlate(uv) / uView, 0.0);
vec2 n = T.gb * 2.0 - 1.0; float co = cos(uChlR), si = sin(uChlR);
return vec3(T.r * uTyChl.w, vec2(co * n.x + si * n.y, -si * n.x + co * n.y) * dPlateL());
}
float tyWk(vec2 uv){
vec2 fq = dPlate(uv) - uFing.xy;
float w = dvTyW * (1.0 - uTyChl2.z * uFing.z * exp(-dot(fq, fq) / (2.0 * 110.0 * 110.0)));
return clamp(w * (1.0 - 0.8 * uChlFx.z), 0.0, 1.0);
}
#endif
vec2 chlProj(vec2 uv, float n, float m, float sg, float ring){
#ifdef TY_FORM
dvTyOn = 0.0;
if (dvTyW > 0.001) {
vec3 T = tyFld(uv);
float wk = tyWk(uv), PL = dPlateL(), L2 = PL * PL;
if (T.x < uTyChl.z && hsh(uint(gI) * 131U + 7U) < wk) {
for (int i = 0; i < 3; i++) { uv -= T.x * T.yz / L2; T = tyFld(uv); }
{ float gr = CHL_K * D_PI * max(abs(n), abs(m)), f = chlF(uv, n, m, sg); vec2 g = chlG(uv, n, m, sg); uv -= uTyChl2.y * f * g / (dot(g, g) + 0.15 * gr * gr); }
dvTyOn = 1.0;
return uv;
}
float b = uTyChl2.x, kk = 1.5707963 / b;
for (int i = 0; i < 5; i++) {
float f = chlF(uv, n, m, sg); vec2 g = chlG(uv, n, m, sg);
float ph = min(kk * T.x, 1.5707963), w = wk * (1.0 - smoothstep(0.6 * b, 1.8 * b, T.x));
f = mix(f, 2.0 * sin(ph), w); g = mix(g, 2.0 * kk * cos(ph) * T.yz, w);
vec2 st = f * g / (dot(g, g) + 1e-3);
float lim = mix(0.08, 0.7 * b / PL, w);
float L = length(st); if (L > lim) st *= lim / L;
uv -= st; T = tyFld(uv);
}
return uv;
}
#endif
for (int i = 0; i < 5; i++) {
float f = chlF(uv, n, m, sg); vec2 g = chlG(uv, n, m, sg);
if (ring > 0.001) { vec2 gr; float fr = chlRing(uv, gr); f = mix(f, fr, ring); g = mix(g, gr, ring); }
vec2 st = f * g / (dot(g, g) + 1e-3);
float L = length(st); if (L > 0.08) st *= 0.08 / L;
uv -= st;
}
return uv;
}
DP dSand(){
vec2 c = uView * 0.5; vec2 p = dSandScr();
return dDot(dCam(vec3(p.x - c.x, 5.0, p.y - c.y), 0.0), vec2(0.62), 0.0, D_INK);
}
DP dChl(float t, float kt){
vec2 c = uView * 0.5;
vec2 uv0 = dPlateUV(dSandScr());
float ring = 0.0;
#ifdef TY_FORM
dvTyW = uTyChl.x;
vec2 ua = chlProj(uv0, uChl.x, uChl.y, uChl2.x, ring); float tyA = dvTyOn;
dvTyW = uTyChl.y;
vec2 ub = chlProj(uv0, uChl.z, uChl.w, uChl2.y, ring); float tyB = dvTyOn;
dvTyW = 0.0;
#else
vec2 ua = chlProj(uv0, uChl.x, uChl.y, uChl2.x, ring);
vec2 ub = chlProj(uv0, uChl.z, uChl.w, uChl2.y, ring);
#endif
float x = uChl2.z;
float amp = clamp(abs(chlF(ua, uChl.z, uChl.w, uChl2.y)) * 0.5, 0.0, 1.0);
float hg = hsh(uint(gI) * 29U + 3U);
float t0 = (1.0 - amp) * 0.22 + hg * 0.10;
float pp = clamp((x - t0) / (0.5 + 0.18 * hg), 0.0, 1.0);
float ee = 1.0 - pow(1.0 - pp, 3.0);
float nh = 3.0 + floor(hg * 3.0), hp = pp * nh, hi = floor(hp), hf = hp - hi;
float arc = 4.0 * hf * (1.0 - hf) * (1.0 - pp) * step(0.001, pp) * step(pp, 0.999);
vec2 hd2 = vec2(hsh(uint(gI) * 37U + uint(hi) * 101U + 1U), hsh(uint(gI) * 41U + uint(hi) * 131U + 7U)) - 0.5;
vec2 uv = mix(ua, ub, ee) + hd2 * arc * amp * 0.035;
float lift = arc * amp * 46.0;
float wait = amp * (1.0 - step(0.001, pp)) * step(0.0005, x);
float tq = floor(uTime * 30.0);
vec2 jr = vec2(hsh(uint(gI) * 3U + uint(tq) * 7U), hsh(uint(gI) * 5U + uint(tq) * 11U)) - 0.5;
uv += jr * 0.55 * (0.0018 + 0.022 * wait + (0.004 + uPenV * 0.02) * uPen.z * (1.0 - kt) + 0.026 * uChlFx.z * (1.0 - kt));
vec2 hd = vec2(hsh(uint(gI) * 17U + uint(uChlFx.y) * 31U), hsh(uint(gI) * 23U + uint(uChlFx.y) * 37U)) - 0.5;
uv += hd * uChlFx.x * 0.17 * 0.55 * (1.0 - kt);
vec2 p = dPlate(uv);
#ifdef TY_FORM
float tySz = mix(1.0, uTyChl2.w, mix(tyA, tyB, ee));
return dDot(dCam(vec3(p.x - c.x, 5.0 + lift * (1.0 - kt) + 40.0 * uChlFx.x * hsh(uint(gI) * 7U + uint(uChlFx.y)), p.y - c.y), kt), vec2(tySz * 1.05 * (1.0 + 0.5 * uChlFx.x) * (1.0 + 0.3 * arc * amp)), 0.0, mix(D_INK, D_PAPER * (0.8 + 0.2 * dvA1), dExpo(p - c, t)));
#else
return dDot(dCam(vec3(p.x - c.x, 5.0 + lift * (1.0 - kt) + 40.0 * uChlFx.x * hsh(uint(gI) * 7U + uint(uChlFx.y)), p.y - c.y), kt), vec2(1.05 * (1.0 + 0.5 * uChlFx.x) * (1.0 + 0.3 * arc * amp)), 0.0, mix(D_INK, D_PAPER * (0.8 + 0.2 * dvA1), dExpo(p - c, t)));
#endif
}
DP dNeedle(float t, float kt){
vec2 c = uView * 0.5;
vec2 uv = chlProj(dPlateUV(dSandScr()), uChl.z, uChl.w, uChl2.y, 0.0);
vec2 p = dPlate(uv);
vec3 base = vec3(p.x - c.x, 2.0, p.y - c.y);
vec2 g = chlG(uv, uChl.z, uChl.w, uChl2.y);
vec2 tg = normalize(vec2(-g.y, g.x) + vec2(1e-5, 0.0));
vec3 flatD = vec3(tg.x, 0.0, tg.y);
vec3 B = vec3(0.0);
for (int j = 0; j < 8; j++) {
float tj = 21.0 + (j == 0 ? 0.0 : j < 2 ? 1.5 : j < 4 ? 3.0 : 4.5);
float sj = dsm(tj, tj + 0.6, t) * (1.0 - dsm(27.0, 28.5, t));
if (sj <= 0.0) continue;
vec2 mc = dDropC(j, 0.0, 1.0) - c;
vec3 d = base - vec3(mc.x, 70.0, mc.y); float r = max(length(d), 12.0);
B += (j % 2 == 0 ? 1.0 : -1.0) * sj * d / (r * r * r);
}
if (uPen.z > 0.0) {
vec2 ff = dFloorAt(uPen.xy, kt);
vec3 d = base - vec3(ff.x, 55.0, ff.y); float r = max(length(d), 12.0);
B += 2.2 * uPen.z * d / (r * r * r);
}
float bm = length(B) * 1.0e4;
float stand = smoothstep(0.12, 1.3, bm);
vec3 dir = bm > 1e-6 ? normalize(mix(flatD, B / length(B), stand)) : flatD;
if (dir.y < 0.0) dir = -dir;
float L = 4.0 + 12.0 * stand;
vec3 ctr = base + dir * stand * dvA3 * 64.0;
vec3 a = dCam(ctr - dir * L * 0.5, kt), b = dCam(ctr + dir * L * 0.5, kt);
float lit = 0.45 + 0.55 * abs(dot(dir, normalize(vec3(-0.5, 0.8, 0.3))));
return dSeg(a, b, 0.6, D_GRAY * lit * (0.85 + 0.3 * dvA1), 1.0);
}
float dTowerAng(float t){ return dvTh + max(t - 27.0, 0.0) * (0.5 + 1.1 * dvTt); }
DP dTower(float t, float kt){
vec2 c = uView * 0.5;
float H = dTowerH(dvK);
float y = dvTt * H;
float ang = dTowerAng(t);
float rt = dvRk * 1.25 * (0.72 + 0.34 * sin(y * 0.05 + float(dvK) * 1.7)) * (0.8 + 0.4 * dvA3);
vec3 w = vec3(dvCk.x - c.x + cos(ang) * rt, y, dvCk.y - c.y + sin(ang) * rt);
vec3 col = D_GRAY * (0.42 + 0.6 * max(cos(ang - 2.4), 0.0)) * (0.9 + 0.2 * dvA1);
return dDot(dCam(w, kt), vec2(1.5), 1.0, col);
}
DP dGrassOld(float t, float kt){
vec2 c = uView * 0.5;
int bid = gI / 4; int j = gI - bid * 4;
vec2 buv = vec2(hsh(uint(bid) * 13U + 17U), hsh(uint(bid) * 19U + 5U));
vec2 jit = (vec2(hsh(uint(bid) * 23U + 1U), hsh(uint(bid) * 31U + 9U)) - 0.5) * 7.0;
vec2 R = dPlate(chlProj(dPlateUV(c + (buv - 0.5) * uView * 1.08), uChl.z, uChl.w, uChl2.y, 0.0)) - c + jit;
float hb = hsh(uint(bid) * 7U + 3U);
float gr = dsm(19.6 + hb * 1.4, 21.8 + hb * 1.4, t);
float boost = 0.0;
for (int k = 0; k < DK; k++) {
float tk = 21.0 + (k == 0 ? 0.0 : k < 2 ? 1.5 : k < 4 ? 3.0 : 4.5);
float sk = dsm(tk, tk + 1.4, t);
if (sk <= 0.0) continue;
vec2 dd = R - (dDropC(k, 0.0, 1.0) - c);
boost = max(boost, sk * exp(-dot(dd, dd) / (2.0 * 64.0 * 64.0)));
}
vec3 L = dSunP(kt);
vec2 dL = L.xz - R;
float fb = uSun.z * exp(-dot(dL, dL) / (2.0 * 95.0 * 95.0));
float tall = step(0.66, hb);
float H = (mix(3.0 + 5.0 * hb, 22.0 + 60.0 * (hb - 0.66), tall) + 78.0 * boost + 56.0 * fb) * gr;
vec2 lean = dL / L.y * 1.7;
float ll = length(lean); if (ll > 1.1) lean *= 1.1 / ll;
lean += vec2(sin(uTime * 1.3 + R.x * 0.02 + R.y * 0.013), cos(uTime * 1.1 + R.y * 0.017)) * 0.16;
lean += dWind(dScr(dCam(vec3(R.x, 0.0, R.y), kt))) * vec2(1.0, 1.3);
float shf = 0.0;
for (int i = 0; i < 4; i++) {
float ag = uTime - uShk[i].z;
if (uShk[i].w <= 0.0 || ag < 0.0 || ag > 3.2) continue;
vec2 S = dFloorAt(uShk[i].xy, kt);
vec2 dv = R - S; float dd = length(dv);
float ta = ag - dd / 560.0;
if (ta < 0.0) continue;
float A = uShk[i].w * exp(-ta * 2.1) * exp(-dd / 1100.0);
lean += (dd > 1e-3 ? dv / dd : vec2(0.0)) * A * 2.3 * cos(ta * 10.0);
H *= 1.0 + 0.35 * A * max(cos(ta * 10.0), 0.0);
shf += A * exp(-ta * 7.0);
}
float sq = 0.3 * min(length(lean), 1.0);
float u0 = float(j) * 0.25, u1 = u0 + 0.25;
vec3 a = vec3(R.x + lean.x * H * u0 * u0, H * u0 * (1.0 - sq * u0), R.y + lean.y * H * u0 * u0);
vec3 b = vec3(R.x + lean.x * H * u1 * u1, H * u1 * (1.0 - sq * u1), R.y + lean.y * H * u1 * u1);
vec3 col = mix(D_EXPO * 2.2, D_PAPER, pow(u1, 0.8)) * (0.85 + 0.3 * dvA1) * (1.0 + 1.4 * min(shf, 1.0));
return dSeg(dCam(a, kt), dCam(b, kt), 0.5 - 0.28 * u0, col, 1.0);
}
int dPlantN(){ return uView.y > uView.x * 1.3 ? 7 : DK; }
vec2 dPlantRoot(int k){
if (uView.y > uView.x * 1.3) {
vec2 lp = k == 0 ? vec2(-0.04, 0.2) : k == 1 ? vec2(-0.36, 0.3) : k == 2 ? vec2(0.5, -0.1) : k == 3 ? vec2(0.18, -0.1) : k == 4 ? vec2(-0.41, 0.05) : k == 5 ? vec2(0.33, 0.12) : vec2(-0.06, -0.26);
return lp * uView;
}
float por = clamp(uView.y / uView.x - 1.0, 0.0, 1.0);
vec2 spr = vec2(((float(k) + 0.5) / float(DK) - 0.5) * uView.x * mix(1.04, 1.75, por) + (hsh(uint(k) * 61U + 9U) - 0.5) * uView.x * 0.05, (hsh(uint(k) * 53U + 3U) - 0.5) * uView.y * mix(0.6, 0.75, por));
return mix(dDropC(k, 0.0, 1.0) - uView * 0.5, spr, 0.82);
}
float dvWhS = 0.0, dvWhTe = 99.0;
vec3 dvPlantR = vec3(0.0);
const float WH_T0 = 26.9, WH_D = 1.15, WH_A = 2.3;
vec3 dWhorl(vec3 P, vec2 N, float Rc, float sgn, float hj, float t, out float s, out float te){
vec2 v = P.xz - N; float r0 = length(v);
float Ts = WH_T0 + 0.95 * pow(min(r0 / Rc, 1.3), 0.8) + 0.25 * hj;
float g = clamp((t - Ts) / WH_D, 0.0, 1.0);
s = g * g; te = Ts + WH_D;
float a = sgn * WH_A * (0.45 * g + 0.55 * s) * (0.75 + 0.5 * hj);
float co = cos(a), si = sin(a);
vec2 w = vec2(co * v.x - si * v.y, si * v.x + co * v.y) * (1.0 - s);
return vec3(N.x + w.x, P.y * (1.0 - s), N.y + w.y);
}
const float JN_T0 = 27.0, JN_D = 0.5, JN_A = 2.1;
const float JG_E = 0.9;
float dvJnY = 0.0, dvJnP = 1.2;
vec3 dWhorlN(vec3 C, vec3 Nc, float Rn, float T0, float sgn, float hj, float t, out float s, out float te){
vec2 v = C.xy - Nc.xy; float r0 = length(v);
float Ts = T0 + 0.33 * pow(min(r0 / Rn, 1.3), 0.8) + 0.04 * hj;
float g = clamp((t - Ts) / JN_D, 0.0, 1.0);
s = g * g; te = Ts + JN_D;
float a = sgn * JN_A * (0.45 * g + 0.55 * s) * (0.75 + 0.5 * hj);
float co = cos(a), si = sin(a);
vec2 w = vec2(co * v.x - si * v.y, si * v.x + co * v.y) * (1.0 - s);
return vec3(Nc.xy + w, mix(C.z, Nc.z, s));
}
DP dGrass(float t, float kt){
if (uGrassOld > 0.5) return dGrassOld(t, kt);
vec2 c = uView * 0.5;
int bid = gI / 4; int j = gI - bid * 4; int nseg = 4;
{ int hid = bid / 2; if (hsh(uint(hid) * 61U + 13U) < 0.17) { j += (bid - hid * 2) * 4; bid = hid + 1000003; nseg = 8; } }
bool lng = nseg == 8; float fn = float(nseg);
float n = uChl.z, m = uChl.w, sg = uChl2.y, PL = dPlateL();
vec2 buv = vec2(hsh(uint(bid) * 13U + 17U), hsh(uint(bid) * 19U + 5U));
float h1 = hsh(uint(bid) * 7U + 3U), h2 = hsh(uint(bid) * 29U + 11U), h3 = hsh(uint(bid) * 43U + 5U), h4 = hsh(uint(bid) * 53U + 23U);
#ifdef TY_FORM
dvTyW = uTyGr.z * uTyChl.y * (1.0 - uTyGr.x * smoothstep(0.45, 0.92, 0.5 + (buv.y - 0.5) * 1.08));
dvTyHol = 1.0;
vec2 uv = chlProj(dPlateUV(c + (buv - 0.5) * uView * 1.08), n, m, sg, 0.0);
float tyR = dvTyOn; dvTyW = 0.0; dvTyHol = 0.0;
vec2 tyE = vec2(1.0, 0.0);
if (tyR > 0.5) { vec2 nn = tyFld(uv).yz; nn /= length(nn) + 1e-4; tyE = vec2(-nn.y, nn.x) * (h2 < 0.5 ? 1.0 : -1.0); }
#else
vec2 uv = chlProj(dPlateUV(c + (buv - 0.5) * uView * 1.08), n, m, sg, 0.0);
#endif
float gref = CHL_K * D_PI * max(abs(n), abs(m));
float Lc = PL / (CHL_K * max(max(abs(n), abs(m)), 1.0));
float side = lng || h2 < 0.84 ? 1.0 : -1.0;
#ifdef TY_FORM
if (tyR < 0.5)
#endif
{ vec2 g0 = chlG(uv, n, m, sg); uv += side * g0 / (length(g0) + 1e-4) * h4 * 2.0 / PL; }
vec2 R = dPlate(uv) - c;
vec2 Rs = dScr(dCam(vec3(R.x, 0.0, R.y), kt));
float cls = lng ? 2.0 : side < 0.0 || h1 < 0.5 ? 0.0 : 1.0;
float hr = fract(h1 * 7.31 + h3);
float len = min(Lc * (cls < 0.5 ? 0.06 + 0.08 * hr : cls < 1.5 ? 0.16 + 0.34 * hr : 0.5 + 0.6 * hr * hr), 150.0 * PL / 1100.0);
#ifdef TY_FORM
if (tyR > 0.5) len = min(len, uTyGr.y * (0.5 + hr));
#endif
float fr = length(R - (vec2(-0.15, 1.1) * uView - c)) / (length(uView) * 1.2);
float T0 = 20.0 + fr * 3.2 + h3 * 0.45;
float dur = cls < 0.5 ? 0.55 : cls < 1.5 ? 1.1 + 0.6 * hr : 2.0 + 1.6 * hr;
float p = max(t - T0, 0.0) / dur;
float gr = 1.0 - exp(-4.2 * p) * cos(5.5 * p);
gr *= cls < 0.5 ? 1.0 : 0.5 + 0.5 * dsm(T0 + 0.8, T0 + 3.2 + 1.6 * hr, t);
float curl = exp(-3.0 * p) * smoothstep(0.0, 0.06, p);
float tr = dTrace(Rs, 30.0);
vec2 cmb = dWake(Rs, 44.0); cmb = cmb / (length(cmb) + 14.0) * 2.4;
vec2 shv = vec2(0.0); float shf = 0.0, shH = 1.0;
for (int i = 0; i < 4; i++) {
float ag = uTime - uShk[i].z;
if (uShk[i].w <= 0.0 || ag < 0.0 || ag > 3.2) continue;
vec2 S = dFloorAt(uShk[i].xy, kt);
vec2 dv = R - S; float dd = length(dv);
float ta = ag - dd / 560.0;
if (ta < 0.0) continue;
float A = uShk[i].w * exp(-ta * 2.1) * exp(-dd / 1100.0);
shv += (dd > 1e-3 ? dv / dd : vec2(0.0)) * A * 2.3 * cos(ta * 10.0);
shH *= 1.0 + 0.35 * A * max(cos(ta * 10.0), 0.0);
shf += A * exp(-ta * 7.0);
}
vec2 W = dWind(Rs) * vec2(1.0, 1.3) + shv + cmb;
float co = cos(uChlR), si = sin(uChlR);
vec2 Wuv = vec2(co * W.x + si * W.y, -si * W.x + co * W.y);
float sc = PL / 1100.0;
float warp = 0.9 * sin(dot(R, vec2(0.006, 0.011)) / sc + 1.3) + 0.6 * sin(dot(R, vec2(-0.013, 0.004)) / sc);
float ph = dot(R, vec2(0.82, -0.57)) / (150.0 * sc) - uTime * 0.8 + warp * 0.35 + h3 * 0.06;
float s = fract(ph), pw = 0.28;
float stroke = s < pw ? smoothstep(0.0, 1.0, s / pw) : 1.0 - smoothstep(0.0, 1.0, (s - pw) / (1.0 - pw));
float rec = s < pw ? 0.0 : sin(D_PI * (s - pw) / (1.0 - pw));
float amp = 0.2 + 0.15 * cls;
float th = 0.85 + amp * (2.0 * stroke - 1.0) + (h4 - 0.5) * 0.14 + 0.25 * sin(dot(R, vec2(0.004, -0.003)) / sc + uTime * 0.21);
float bend = 0.10 + 0.22 * rec * (0.5 + 0.25 * cls) + 0.5 * curl;
bool jNear = false; vec3 jNc = vec3(0.0); float jLen = 1.0, jW = 1.0, jS = 0.0, jTe = 99.0, jT0 = 0.0, jSgn = 1.0, jHj = 0.0, jRn = 1.0;
if (uJoinOld < 0.5 && uJoinPrev < 0.5 && t > JN_T0) {
int nk = dPlantN(), bi = 0; float best = 1e9;
float p0 = dvCamP; dvCamP = dvJnP; float pj = dPit(kt), yj = dYaw(kt); dvCamP = p0;
float zj = mix(1.0, uFlat > 0.5 ? 1.45 : 0.94, kt), Yj = mix(0.0, uView.y * 0.03, kt) + dvJnY * kt, cyw = cos(yj), syw = sin(yj), cpt = cos(pj), spt = sin(pj);
for (int i = 0; i < DK; i++) {
if (i >= nk) break;
vec2 q = dPlantRoot(i); float z1 = -q.x * syw + q.y * cyw;
vec3 qc = vec3(c.x + (q.x * cyw + q.y * syw) * zj, c.y + Yj + z1 * spt * zj, z1 * cpt * zj);
float d = distance(dScr(qc), Rs); if (d < best) { best = d; jNc = qc; bi = i; }
}
jHj = hsh(uint(bid) * 71U + 29U);
float ms = min(uView.x, uView.y);
jRn = ms * 0.1;
if (best < jRn * (0.8 + 0.2 * jHj)) {
jNear = true; jSgn = bi - (bi / 2) * 2 == 0 ? 1.0 : -1.0;
jT0 = clamp(27.3 + hsh(uint(bi) * 29U + 11U) * 0.9 + 0.1, JN_T0, 27.85);
jLen = 1.0 - 0.4 * dsm(jT0 - 0.35, jT0 + 0.3, t);
} else {
float dn = clamp((best - jRn) / (ms * mix(0.5, 0.9, clamp(uView.y / uView.x - 1.0, 0.0, 1.0)) - jRn), 0.0, 1.0);
float T1 = JN_T0 + 0.35 * hsh(uint(bid) * 37U + 3U), s1 = dsm(T1, T1 + 0.55, t);
float Ts = 27.4 + 0.6 * (1.0 - dn) + 0.2 * jHj, sr = dsm(Ts, Ts + 0.4, t);
jLen = (1.0 - 0.82 * s1) * (1.0 - sr); jW = 1.0 - sr * sr * sr; jS = sr; jTe = Ts + 0.4;
}
}
float cur = max(len * gr * shH * (1.0 + 0.15 * tr), 2.4) * jLen;
float lift = (0.2 + 0.25 * h4 + 0.3 * tr) * cur;
float segL = cur / fn / PL;
vec2 q = uv, dp = vec2(0.0); float go = 1.0; vec3 Pa = vec3(R.x, 0.0, R.y), Pb = Pa;
for (int k = 0; k <= j; k++) {
vec2 g = chlG(q, n, m, sg); float gl = length(g);
vec2 e = side * g / (gl + 1e-4), tau = vec2(-g.y, g.x) / (gl + 1e-4);
float a = min(th + float(k) * bend * 4.0 / fn, 1.32);
#ifdef TY_FORM
if (tyR > 0.5) { e = tyE; tau = vec2(-e.y, e.x); a = (h4 - 0.5) * 0.5 + float(k) * 0.1; gl = gref; }
#endif
if (k > 0) go *= smoothstep(-0.45, -0.05, dot(dp, e));
vec2 d = e * cos(a) + tau * sin(a) + Wuv * (0.3 + 1.2 * float(k) / fn);
d /= max(length(d), 1e-3);
float v = 0.35 + 0.65 * smoothstep(0.03, 0.3, gl / gref);
q += d * segL * v * max(go, 0.03); dp = d;
float u = float(k + 1) / fn;
vec2 P = dPlate(q) - c;
Pa = Pb; Pb = vec3(P.x, lift * u * (1.5 - 0.75 * u) / 0.75, P.y);
}
float u0 = float(j) / fn, u1 = u0 + 1.0 / fn;
float whW = 1.0; dvWhS = 0.0; dvWhTe = 99.0;
if (uJoinOld > 0.5) { float sh = 1.0 - 0.8 * dsm(27.0 + dvA2 * 2.3 - 0.2, 27.0 + dvA2 * 2.3 + 0.3, t); vec3 mid = (Pa + Pb) * 0.5; Pa = mid + (Pa - mid) * sh; Pb = mid + (Pb - mid) * sh; }
else if (uJoinPrev > 0.5 && t > WH_T0) {
int nk = dPlantN(), bi = 0; float best = 1e9; vec2 N = vec2(0.0);
for (int i = 0; i < DK; i++) { if (i >= nk) break; vec2 q = dPlantRoot(i); float d = distance(q, R); if (d < best) { best = d; N = q; bi = i; } }
float hj = hsh(uint(bid) * 71U + 29U);
float Rc = min(uView.x, uView.y) * 0.42;
if (best < Rc * (0.8 + 0.4 * hj)) {
float sgn = bi - (bi / 2) * 2 == 0 ? 1.0 : -1.0, sa, ta, sb, tb;
Pa = dWhorl(Pa, N, Rc, sgn, hj, t, sa, ta); Pb = dWhorl(Pb, N, Rc, sgn, hj, t, sb, tb);
dvWhS = sb; dvWhTe = tb; whW = 1.0 - sb * sb * sb;
} else {
float Ts = WH_T0 + 0.9 * hj, sr = dsm(Ts, Ts + 0.7, t); vec3 R3 = vec3(R.x, 0.0, R.y);
Pa = mix(Pa, R3, sr); Pb = mix(Pb, R3, sr);
dvWhS = sr; dvWhTe = max(Ts + 0.7, 27.5 + dvA2 * 1.8); whW = 1.0 - sr;
}
}
float hb = cls < 0.5 ? 0.34 + 0.3 * hr : cls < 1.5 ? 0.55 + 0.4 * h4 : 0.95 + 0.25 * h4;
float sprout = smoothstep(0.0, 0.12, p);
vec3 seed = D_PAPER * (0.8 + 0.2 * dvA1);
vec3 col = D_PAPER * mix(1.0, hb * 0.8, smoothstep(0.0, 0.6, u1)) * (1.0 + 0.9 * exp(-2.5 * p) * u1) * (1.0 - 0.5 * tr * smoothstep(0.0, 0.3, u1));
col = mix(seed, col, sprout) * (1.0 + 1.4 * min(shf, 1.0));
vec3 Ca = dCam(Pa, kt), Cb = dCam(Pb, kt);
if (jNear) { float sa, ta; Ca = dWhorlN(Ca, jNc, jRn, jT0, jSgn, jHj, t, sa, ta); Cb = dWhorlN(Cb, jNc, jRn, jT0, jSgn, jHj, t, jS, jTe); jW = 1.0 - jS * jS * jS; }
if (uJoinOld < 0.5 && uJoinPrev < 0.5 && t > JN_T0) { dvWhS = jS; dvWhTe = jTe; whW = jW; }
float w = mix(0.8, (0.42 + 0.09 * cls) * (1.0 - 0.6 * u0), sprout) * whW;
return dSeg(Ca, Cb, w, col, 1.0);
}
vec3 dStemP(vec3 R, vec2 lv, float H, float Phi, float s){
float ph = Phi * s;
float x = H / Phi * (1.0 - cos(ph)), y = H / Phi * sin(ph);
return R + vec3(lv.x * x, y, lv.y * x);
}
float dvLs = 1.0;
vec3 dFrond(vec3 R, vec2 lv, float H, float Phi, float gs, float sn, float u, float side, float age, vec3 V){
float lg = dsm(sn * 0.8, sn * 0.8 + 0.25, gs);
vec3 nd = dStemP(R, lv, H, Phi, sn);
vec3 T = vec3(lv.x * sin(Phi * sn), cos(Phi * sn), lv.y * sin(Phi * sn));
vec3 pp = cross(T, V); pp = dot(pp, pp) > 1e-4 ? normalize(pp) : vec3(1.0, 0.0, 0.0);
float Ll = H * 0.2 * dvLs * (1.0 - sn * 0.75) * lg;
return nd + pp * side * Ll * u * (1.0 - 0.15 * u) + T * Ll * 0.35 * u - vec3(0.0, Ll * (0.15 + 0.25 * age) * u * u, 0.0);
}
DP dPlant(float t, float kt){
vec2 c = uView * 0.5;
int k = dvK;
bool por4 = uView.y > uView.x * 1.3;
if (por4) k = dvK % 7;
float hk = hsh(uint(k) * 29U + 11U);
int ty = k == 4 ? 0 : int(hsh(uint(k) * 41U + 7U) * 2.999);
float por = clamp(uView.y / uView.x - 1.0, 0.0, 1.0);
vec2 spr = vec2(((float(k) + 0.5) / float(DK) - 0.5) * uView.x * mix(1.04, 1.75, por) + (hsh(uint(k) * 61U + 9U) - 0.5) * uView.x * 0.05, (hsh(uint(k) * 53U + 3U) - 0.5) * uView.y * mix(0.6, 0.75, por));
vec3 R = vec3(mix(dvCk.x - c.x, spr.x, 0.82), 0.0, mix(dvCk.y - c.y, spr.y, 0.82));
float H = uView.y * mix(0.26, 1.08, pow(hsh(uint(k) * 13U + 3U), 0.85)) * (ty == 1 ? 1.12 : ty == 2 ? 0.78 : 1.0);
float hsc = 1.0, psc = 1.0; dvLs = 1.0;
if (por4) {
ty = k == 1 ? 2 : k == 2 ? 1 : 0;
vec2 lp; float hh, ls, hs;
if (k == 0) { lp = vec2(-0.04, 0.2); hh = 0.84; ls = 0.45; hs = 0.55; }
else if (k == 1) { lp = vec2(-0.36, 0.3); hh = 0.62; ls = 0.62; hs = 1.0; }
else if (k == 2) { lp = vec2(0.5, -0.1); hh = 0.62; ls = 0.38; hs = 1.0; }
else if (k == 3) { lp = vec2(0.18, -0.1); hh = 0.3; ls = 0.5; hs = 0.8; }
else if (k == 4) { lp = vec2(-0.41, 0.05); hh = 0.67; ls = 0.45; hs = 0.6; }
else if (k == 5) { lp = vec2(0.33, 0.12); hh = 0.51; ls = 0.45; hs = 0.7; }
else { lp = vec2(-0.06, -0.26); hh = 0.34; ls = 0.5; hs = 0.8; }
R = vec3(lp.x * uView.x, 0.0, lp.y * uView.y);
H = uView.y * hh; dvLs = ls; hsc = hs; psc = 0.6;
}
dvPlantR = R;
bool shd = dvA3 < 0.38;
bool burn = shd && t > 34.4;
float fall = dsm(39.5, 42.5, t);
float tm = burn ? uPrint.z : uTime;
if (burn) t = 34.4;
float tg = uJoinOld < 0.5 && uJoinPrev < 0.5 ? t + JG_E * (1.0 - dsm(28.0, 30.5, t)) : t;
float gs = dsm(27.3 + hk * 0.9, 30.6 + hk * 0.9, tg);
vec3 L = burn ? dSunAt(uPrint.xy + vec2(0.0, dvCamY * kt), kt) : dSunP(kt);
vec2 dL = L.xz - R.xz; if (por4) dL.y *= 0.5;
float dlen = length(dL);
vec2 lv = dlen > 1e-3 ? dL / dlen : vec2(1.0, 0.0);
float Phi = max(2.2 * atan(dlen, L.y) * (1.0 + 0.25 * uSun.z) * (por4 ? mix(0.6, 1.0, uSun.z) : 1.0) * (ty == 2 ? 0.6 : 1.0) + (ty == 2 ? 0.45 : 0.0), 0.02);
vec3 top0 = dStemP(R, lv, H, Phi, 1.0);
vec2 sMid = dScr(dCam(dStemP(R, lv, H, Phi, 0.6), kt)), sTop = dScr(dCam(top0, kt));
vec2 bend = lv * Phi;
float hs = H / uView.y;
bend += vec2(sin(tm * (0.8 + 0.9 * hk) + float(k) * 2.1), cos(tm * (0.6 + 0.7 * hk) + float(k) * 1.3) * 0.5) * (0.05 + 0.07 * hs);
if (!burn) { vec2 w = dWind(sMid); bend += vec2(w.x, w.y * 0.7) * (0.75 + 0.6 * hs); }
float burst = t > 34.4 && !burn ? (t - 34.4) * 1.3 : -1.0;
for (int i = 0; i < 4; i++) {
float ag = uTime - uShk[i].z;
if (burn || uShk[i].w <= 0.0 || ag < 0.0 || ag > 6.0) continue;
vec2 q = sTop - uShk[i].xy, q2 = sMid - uShk[i].xy;
float dq = min(length(q), length(q2));
if (length(q) < 0.42 * max(uView.x, uView.y)) burst = burst < 0.0 ? ag : min(burst, ag);
vec2 aw = q2 / max(length(q2), 1.0);
bend += vec2(aw.x, aw.y * 0.6) * 0.9 * exp(-ag * 2.3) * cos(ag * 9.0) * exp(-dq / 420.0);
}
float bl = length(bend);
Phi = max(bl, 0.02); lv = bl > 1e-4 ? bend / bl : lv;
Phi = min(Phi, ty == 2 ? 2.6 : 2.2);
vec3 tip = dStemP(R, lv, H, Phi, gs);
vec3 top = dStemP(R, lv, H, Phi, 1.0);
vec3 tanT = vec3(lv.x * sin(Phi), cos(Phi), lv.y * sin(Phi));
float r = shd ? dvA3 / 0.38 : (dvA3 - 0.38) / 0.62;
float e1 = hsh(uint(gI) * 3U + 1U), e2 = hsh(uint(gI) * 7U + 13U), e3 = hsh(uint(gI) * 17U + 5U);
vec3 P; float sz = 1.0; vec3 col = D_PAPER; vec3 flyV = vec3(0.0);
if (r < 0.13) {
float s = e1 * gs;
float ang = e2 * 6.2831853;
float rad = (ty == 1 ? 1.5 : ty == 2 ? 3.0 : 2.6) * (1.0 - 0.55 * s);
P = dStemP(R, lv, H, Phi, s) + vec3(cos(ang) * rad, 0.0, sin(ang) * rad);
col = D_PAPER * (0.62 + 0.38 * max(cos(ang - 2.2), 0.0));
sz = 1.05;
} else if (r < 0.62) {
float age = dsm(32.0 + hk * 0.6, 34.2, t);
if (ty == 1) {
float n = floor((r - 0.13) / 0.49 * 5.0);
float lg = dsm(0.1 + n * 0.08, 0.5 + n * 0.08, gs);
float th = n * 2.39996 + float(k) * 1.7;
vec2 dO = normalize(vec2(cos(th), sin(th)) + lv * 0.3);
float Lb = H * (0.42 + 0.1 * n / 4.0) * dvLs * lg;
float sw = 0.06 * sin(tm * (1.4 + 0.3 * n) + n + float(k));
vec3 q = R + vec3(dO.x + sw, 0.0, dO.y) * Lb * e1 * (0.55 + 0.25 * age) + vec3(0.0, Lb * e1 * (1.05 - (0.95 + 0.4 * age) * e1), 0.0);
q += vec3(-dO.y, 0.0, dO.x) * (e2 - 0.5) * 3.0 * (1.0 - e1);
P = q; col = D_PAPER * (0.7 + 0.25 * e1); sz = 0.85;
} else if (ty == 2) {
float sn = 0.08 + 0.84 * (floor(e1 * 24.0) + 0.5) / 24.0;
P = dFrond(R, lv, H, Phi, gs, sn, e2, e3 < 0.5 ? -1.0 : 1.0, age, dCamDir(kt));
if (uJoinOld < 0.5) P = mix(tip, P, dsm(sn * 0.8, sn * 0.8 + 0.25, gs));
col = D_PAPER * (0.62 + 0.33 * (1.0 - e2)); sz = 0.8;
} else {
float n = floor((r - 0.13) / 0.49 * 9.0);
float sn = 0.14 + 0.72 * n / 8.0;
float lg = dsm(sn, sn + 0.2, gs);
vec3 nd = dStemP(R, lv, H, Phi, sn);
float th = n * 2.39996 + float(k) * 1.3;
vec2 dO = normalize(vec2(cos(th), sin(th)) + lv * 0.45);
float Lf = H * (0.3 - 0.15 * sn) * dvLs * lg;
float al = 0.55 - 0.7 * age + 0.1 * sin(tm * 1.6 + n * 1.3 + float(k));
float v = e2 < 0.46 ? (e3 < 0.5 ? -1.0 : 1.0) : (e2 < 0.68 ? 0.0 : e3 * 2.0 - 1.0);
float wv = Lf * 0.21 * pow(sin(3.14159 * e1), 0.8);
vec3 q = nd + vec3(dO.x, 0.0, dO.y) * Lf * e1 * cos(al) + vec3(0.0, Lf * (e1 * sin(al) - (0.6 + 0.3 * age) * e1 * e1), 0.0) + vec3(-dO.y, 0.0, dO.x) * wv * v;
P = mix(tip, q, lg);
col = D_PAPER * (abs(v) > 0.99 ? 0.95 : (e2 < 0.68 ? 0.82 : 0.55));
sz = abs(v) > 0.99 ? 1.0 : 0.85;
}
} else {
float open = dsm(0.86, 1.0, gs);
if (ty == 1) {
float j = floor((r - 0.62) / 0.38 * 10.0);
float a = j * 2.39996 + float(k);
float Lp = H * (0.2 + 0.08 * hsh(uint(k) * 7U + uint(j))) * psc * open;
vec3 sd = vec3(cos(a), 0.0, sin(a)) * 0.35 + vec3(lv.x, 0.0, lv.y) * 0.8;
float u = e1;
vec3 q = top + sd * Lp * u + tanT * Lp * 0.35 * u - vec3(0.0, Lp * 0.75 * u * u, 0.0);
q += vec3(sin(tm * 2.2 + j + u * 3.0), 0.0, cos(tm * 1.7 + j)) * 4.0 * u;
P = mix(tip, q, open); col = D_PAPER * (0.75 + 0.25 * u); sz = 0.8 + 0.3 * (1.0 - u);
} else if (ty == 2) {
float e4 = hsh(uint(gI) * 37U + 21U);
if (e4 > 0.3) {
float age = dsm(32.0 + hk * 0.6, 34.2, t);
float sn2 = 0.6 + 0.38 * (floor(e1 * 12.0) + 0.5) / 12.0;
P = dFrond(R, lv, H, Phi, gs, sn2, e2, e3 < 0.5 ? -1.0 : 1.0, age, dCamDir(kt));
if (uJoinOld < 0.5) P = mix(tip, P, dsm(sn2 * 0.8, sn2 * 0.8 + 0.25, gs));
col = D_PAPER * (0.62 + 0.33 * (1.0 - e2)); sz = 0.8;
} else {
float u = e1;
float coil = mix(3.6, 1.2, open);
float ang = u * coil * 6.2831853 * 0.5;
float rad = H * 0.06 * dvLs * exp(-u * 2.0) * (0.6 + 0.4 * open);
vec3 V = dCamDir(kt), pp = cross(tanT, V); pp = dot(pp, pp) > 1e-4 ? normalize(pp) : vec3(1.0, 0.0, 0.0);
P = top + (pp * cos(ang) + tanT * sin(ang)) * rad + (pp * 0.5 - vec3(0.0, 0.3, 0.0)) * H * 0.04 * dvLs * u;
if (uJoinOld < 0.5) P = tip + (P - top) * max(open, 0.3);
else P = mix(tip, P, max(open, 0.3));
col = D_PAPER * 0.85; sz = 0.95;
}
} else {
vec3 nh = normalize(mix(normalize(L - top), dCamDir(kt), 0.45));
vec3 ax = abs(nh.y) < 0.95 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
vec3 b1 = normalize(cross(nh, ax)), b2 = cross(nh, b1);
float Rh = H * 0.1 * hsc * open;
float i = floor((r - 0.62) / 0.38 * 233.0);
float f = (i + 0.5) / 233.0;
float a = i * 2.39996 + tm * 0.12;
vec3 qd = top + (b1 * cos(a) + b2 * sin(a)) * Rh * sqrt(f) + nh * Rh * 0.12 * (1.0 - sqrt(f));
float zz = 1.0 - 2.0 * f, rr = sqrt(max(1.0 - zz * zz, 0.0));
vec3 dir = (b1 * cos(a) + b2 * sin(a)) * rr + nh * zz;
float Rs = H * 0.13 * hsc;
float uu = e2 < 0.45 ? 1.0 : 0.18 + 0.82 * e3;
vec3 tuft = e2 < 0.45 ? (b1 * (e3 - 0.5) + b2 * (e1 - 0.5)) * Rs * 0.16 : vec3(0.0);
vec3 qs = top + nh * Rs * 0.25 + dir * Rs * uu + tuft;
float sd = dsm(32.0 + hk * 0.6, 33.5 + hk * 0.6, t);
vec3 q = mix(qd, qs, sd);
sz = mix(0.75 + 0.55 * sqrt(f), e2 < 0.45 ? 0.85 : 0.6, sd);
col = D_PAPER * mix(0.7 + 0.3 * sqrt(f), e2 < 0.45 ? 1.0 : 0.7, sd);
P = mix(tip, q, open);
if (burst >= 0.0 && !shd) {
if (burst < 4.6) {
float tf = max(burst - e1 * 0.35, 0.0);
vec3 fly = dir * (70.0 + 50.0 * e3) * tf + vec3(110.0 + 70.0 * e3, 150.0 + 90.0 * e2, (e1 - 0.5) * 120.0) * tf * (0.5 + 0.25 * tf);
fly += vec3(sin(tm * 2.3 + e2 * 6.28), 0.0, cos(tm * 1.9 + e3 * 6.28)) * 18.0 * min(tf, 1.0);
P += fly;
col *= 1.0 - smoothstep(2.6, 4.2, tf);
sz *= mix(1.0, 0.6, smoothstep(0.0, 3.0, tf));
vec3 vel = dir * (70.0 + 50.0 * e3) + vec3(110.0 + 70.0 * e3, 150.0 + 90.0 * e2, (e1 - 0.5) * 120.0) * (0.5 + 0.5 * tf);
flyV = vel * 0.045 * smoothstep(0.0, 0.3, tf);
} else { float rg = smoothstep(4.6, 6.0, burst); P = mix(top, P, rg); col *= rg; }
}
}
}
dvHy = clamp(P.y / H, 0.0, 1.0);
if (shd) { dvHy = 0.0; vec3 S = dCast(P, L); S.y -= fall * uView.y * 1.5; return dDot(dCam(S, kt), vec2(burn ? 1.8 : 1.05), 1.0, (burn ? D_PAPER * 0.93 : D_SHADE) * (1.0 - fall)); }
if (dot(flyV, flyV) > 1.0) return dSeg(dCam(P - flyV, kt), dCam(P, kt), 0.45 * sz, col, 1.0);
return dDot(dCam(P, kt), vec2(sz), 1.0, col);
}
DP d4DRing(float t){
vec2 c = uView * mix(vec2(0.5), vec2(0.44, 0.47), dsm(35.2, 39.6, t));
int lvl = min(6, int(dvTt * 7.0));
float sp = dsm(45.0, 48.0, t);
float lat = mix(0.0, mix(-0.85, 0.9, float(lvl) / 6.0), sp);
float lon = mix(6.2831853 * float(dvK * 7 + lvl) / 63.0, 6.2831853 * float(dvK) / 9.0 + float(lvl) * 0.45, sp);
vec3 nb = vec3(cos(lat) * cos(lon), cos(lat) * sin(lon), sin(lat));
float ang = dTowerAng(t);
float S4 = mix(min(uView.x, uView.y) * 0.17, max(uView.x, uView.y) * 0.22, dsm(35.2, 39.6, t));
vec4 H = rot4(hopf(nb, ang).yzwx, uRot4.x, uRot4.y, uRot4.z);
vec3 P = stereo(H);
vec3 Q = stereo(rot4(hopf(nb, ang + 0.06).yzwx, uRot4.x, uRot4.y, uRot4.z));
vec3 tint = mix(vec3(1.0, 0.88, 0.76), vec3(0.74, 0.86, 1.0), float(lvl) / 6.0);
vec3 Pw = vec3(c + P.xy * S4, clamp(P.z * S4, -1400.0, 1000.0));
DP ln = dSeg(Pw, vec3(c + Q.xy * S4, clamp(Q.z * S4, -1400.0, 1000.0)), 0.45, tint * 0.055, 0.0);
float trc = dTrace(dScr(Pw), 36.0);
ln.col *= 1.0 + 2.2 * trc; ln.hs.y *= 1.0 + 0.8 * trc;
if (uSlc.w < 0.01) return ln;
float sl = H.w * cos(uSlc.y) + H.x * sin(uSlc.y) - uSlc.x;
float cut = 1.0 - smoothstep(0.018, 0.04, abs(sl));
if (cut > 0.5) { ln.hs.y = mix(0.45, mix(1.0, 0.6, sp), uSlc.w); ln.col *= mix(1.0, mix(5.5, 2.0, sp), uSlc.w); return ln; }
bool dots = ((sl < 0.0) != (uSlc.z > 0.5)) != (trc > 0.3 + 0.3 * dvA2);
if (!dots || uSlc.w < 0.05 + 0.9 * dvA1) return ln;
float dq = 6.2831853 / 64.0, aq = (floor(ang / dq) + 0.5) * dq;
vec3 R = stereo(rot4(hopf(nb, aq).yzwx, uRot4.x, uRot4.y, uRot4.z));
DP d = dDot(vec3(c + R.xy * S4, clamp(R.z * S4, -1400.0, 1000.0)), vec2(1.5 * (1.0 + 0.5 * trc)), 1.0, tint * 0.02 * (1.0 + 1.5 * trc));
d.a = 0.0;
return d;
}
float g4(vec4 X){ return sin(X.x) * cos(X.y) + sin(X.y) * cos(X.z) + sin(X.z) * cos(X.w) + sin(X.w) * cos(X.x); }
vec4 g4g(vec4 X){ return vec4(cos(X.x) * cos(X.y) - sin(X.w) * sin(X.x), -sin(X.x) * sin(X.y) + cos(X.y) * cos(X.z), -sin(X.y) * sin(X.z) + cos(X.z) * cos(X.w), -sin(X.z) * sin(X.w) + cos(X.w) * cos(X.x)); }
mat4 r4(float a, int i, int j){ mat4 m = mat4(1.0); float c = cos(a), s = sin(a); m[i][i] = c; m[j][j] = c; m[i][j] = s; m[j][i] = -s; return m; }
DP d4DLab(float t){
vec2 c = uView * 0.5;
float tl = max(t - 34.5, 0.0);
mat4 Rm = r4(uRot4.x * 0.6 + tl * 0.05, 0, 3) * r4(uRot4.y * 0.6, 1, 3) * r4(uRot4.z * 0.8 + tl * 0.03, 2, 3) * r4(tl * 0.04, 0, 1);
vec2 tapS; float tag = dTapAge(tapS);
float w0 = tl * 0.33 + (tag < 4.0 ? 1.3 * exp(-tag * 2.2) * sin(tag * 7.0) : 0.0);
vec4 e1 = Rm * vec4(1.0, 0.0, 0.0, 0.0), e2 = Rm * vec4(0.0, 1.0, 0.0, 0.0), e3 = Rm * vec4(0.0, 0.0, 1.0, 0.0), e4 = Rm * vec4(0.0, 0.0, 0.0, 1.0);
vec4 O = e4 * w0 + vec4(0.6, 1.1, 0.3, 0.0);
const float A = 2.2;
float asp = uView.x / uView.y;
vec3 p = (vec3(hsh(uint(gI) * 3U + 1U), hsh(uint(gI) * 7U + 5U), hsh(uint(gI) * 11U + 9U)) - 0.5) * 2.0 * vec3(A * max(asp, 1.0), A * max(1.0 / asp, 1.0), A * 0.95);
bool isLine = dvA1 < 0.3;
bool fam1 = hsh(uint(gI) * 53U + 7U) < 0.55;
vec4 gh = fam1 ? vec4(0.0, 0.0, 0.0, 0.95) : vec4(0.8, 0.0, -0.8, 0.0);
vec3 g2 = vec3(dot(gh, e1), dot(gh, e2), dot(gh, e3));
float lv = floor(dot(gh, O + p.x * e1 + p.y * e2 + p.z * e3) + 0.5);
for (int k = 0; k < 8; k++) {
vec4 X = O + p.x * e1 + p.y * e2 + p.z * e3;
vec4 G = g4g(X);
vec3 gr = vec3(dot(G, e1), dot(G, e2), dot(G, e3));
vec3 st;
if (isLine) {
float f1 = g4(X), f2 = dot(gh, X) - lv;
float a11 = dot(gr, gr), a12 = dot(gr, g2), a22 = dot(g2, g2), det = a11 * a22 - a12 * a12;
if (det < 1e-5) { st = f1 * gr / max(a11, 0.08); }
else { float l1 = (a22 * f1 - a12 * f2) / det, l2 = (-a12 * f1 + a11 * f2) / det; st = l1 * gr + l2 * g2; }
} else st = g4(X) * gr / max(dot(gr, gr), 0.08);
float L = length(st); if (L > 0.7) st *= 0.7 / L;
p -= st;
}
vec4 X = O + p.x * e1 + p.y * e2 + p.z * e3;
vec4 G = g4g(X);
vec3 gr3 = vec3(dot(G, e1), dot(G, e2), dot(G, e3));
vec3 n = normalize(gr3 + 1e-5);
bool lost = abs(g4(X)) / max(length(gr3), 0.25) > 0.05 || p.z > A * 0.5 || p.z < -A * 0.62;
if (isLine) lost = lost || abs(dot(gh, X) - lv) / max(length(g2), 0.05) > 0.05 || dot(g2, g2) < 0.01;
float gw = dot(G, e4);
float Sg = min(uView.x, uView.y) / (2.0 * A) * 1.25;
vec3 P = vec3(c + vec2(p.x, -p.y) * Sg, p.z * Sg);
float trc = dTrace(dScr(P), 50.0);
bool wht = (gw > 0.0) != (trc > 0.35 + 0.2 * dvA2);
if (isLine) {
vec3 tg = cross(gr3, g2); tg = dot(tg, tg) > 1e-8 ? normalize(tg) : vec3(1.0, 0.0, 0.0);
vec3 tq = vec3(tg.x, -tg.y, tg.z) * 3.6;
return dSeg(P - tq + vec3(0.0, 0.0, 2.0), P + tq + vec3(0.0, 0.0, 2.0), lost ? 0.0 : 1.0, wht ? D_INK : D_PAPER, 1.0);
}
float qs = 4.3 * max(1.0, 600.0 / min(uView.x, uView.y) * 0.62);
return dDot(P, vec2(lost ? 0.0 : qs * (wht ? 1.0 : 1.25)), 0.0, wht ? D_PAPER : D_INK);
}
const float T4R1 = 1.0, T4R2 = 1.0, T4r = 0.42;
float t4F(vec4 X, out vec4 G){
float rho = length(X.xy), sig = length(X.zw);
float a = rho - T4R1, b = sig - T4R2, d = max(length(vec2(a, b)), 1e-5);
G = vec4(X.xy / max(rho, 1e-4) * a, X.zw / max(sig, 1e-4) * b) / d;
return d - T4r;
}
DP d4DTiger(float t){
vec2 c = uView * 0.5;
float tl = max(t - 34.5, 0.0);
mat4 Rm = r4(uRot4.x * 0.6 + 0.4 + tl * 0.2, 0, 3) * r4(uRot4.y * 0.6 + 0.35 * sin(tl * 0.21), 1, 3) * r4(uRot4.z * 0.8 + tl * 0.08, 2, 3) * r4(tl * 0.05, 0, 1);
vec2 tapS; float tag = dTapAge(tapS);
float w0 = 0.22 * sin(tl * 0.27) + (tag < 4.0 ? 1.3 * exp(-tag * 2.0) * sin(tag * 7.0) : 0.0);
vec4 e1 = Rm * vec4(1.0, 0.0, 0.0, 0.0), e2 = Rm * vec4(0.0, 1.0, 0.0, 0.0), e3 = Rm * vec4(0.0, 0.0, 1.0, 0.0), e4 = Rm * vec4(0.0, 0.0, 0.0, 1.0);
vec4 O = e4 * w0;
float u1 = hsh(uint(gI) * 3U + 1U), u2 = hsh(uint(gI) * 7U + 5U), u3 = hsh(uint(gI) * 11U + 9U);
float cz = 1.0 - 2.0 * u2, sz = sqrt(max(0.0, 1.0 - cz * cz)), ph = 6.2831853 * u3;
vec3 p = vec3(sz * cos(ph), sz * sin(ph), cz) * 2.0 * pow(u1, 0.333);
bool isLine = dvA1 < 0.34;
bool famT = hsh(uint(gI) * 53U + 7U) < 0.55;
float ca = famT ? 3.14159265 * floor(hsh(uint(gI) * 61U + 3U) * 12.0) / 12.0 : 3.14159265 * floor(hsh(uint(gI) * 61U + 3U) * 8.0) / 8.0;
vec4 G;
for (int k = 0; k < 9; k++) {
vec4 X = O + p.x * e1 + p.y * e2 + p.z * e3;
float f1 = t4F(X, G);
vec3 gr = vec3(dot(G, e1), dot(G, e2), dot(G, e3));
vec3 st;
if (isLine) {
float rho = max(length(X.xy), 1e-4), sig = max(length(X.zw), 1e-4);
float f2; vec4 g4;
if (famT) { vec4 gh = vec4(-sin(ca), cos(ca), 0.0, 0.0); f2 = dot(gh, X); g4 = gh; }
else { f2 = (sig - T4R2) * cos(ca) - (rho - T4R1) * sin(ca); g4 = vec4(-sin(ca) * X.xy / rho, cos(ca) * X.zw / sig); }
vec3 g2 = vec3(dot(g4, e1), dot(g4, e2), dot(g4, e3));
float a11 = dot(gr, gr), a12 = dot(gr, g2), a22 = dot(g2, g2), det = a11 * a22 - a12 * a12;
if (det < 1e-5) st = f1 * gr / max(a11, 0.08);
else { float l1 = (a22 * f1 - a12 * f2) / det, l2 = (-a12 * f1 + a11 * f2) / det; st = l1 * gr + l2 * g2; }
} else st = f1 * gr / max(dot(gr, gr), 0.08);
float L = length(st); if (L > 0.6) st *= 0.6 / L;
p -= st;
}
vec4 X = O + p.x * e1 + p.y * e2 + p.z * e3;
float f = t4F(X, G);
vec3 gr3 = vec3(dot(G, e1), dot(G, e2), dot(G, e3));
bool lost = abs(f) / max(length(gr3), 0.2) > 0.02;
float rho = max(length(X.xy), 1e-4), sig = max(length(X.zw), 1e-4);
vec3 g2L = vec3(0.0);
if (isLine) {
vec4 g4 = famT ? vec4(-sin(ca), cos(ca), 0.0, 0.0) : vec4(-sin(ca) * X.xy / rho, cos(ca) * X.zw / sig);
float f2 = famT ? dot(g4, X) : (sig - T4R2) * cos(ca) - (rho - T4R1) * sin(ca);
g2L = vec3(dot(g4, e1), dot(g4, e2), dot(g4, e3));
lost = lost || abs(f2) / max(length(g2L), 0.05) > 0.02 || dot(g2L, g2L) < 0.01;
}
float vp = 0.5, vy = -0.35;
vec3 q = vec3(p.x * cos(vy) + p.z * sin(vy), p.y, -p.x * sin(vy) + p.z * cos(vy));
q = vec3(q.x, q.y * cos(vp) - q.z * sin(vp), q.y * sin(vp) + q.z * cos(vp));
vec3 n3 = normalize(gr3 + 1e-5);
vec3 nv = vec3(n3.x * cos(vy) + n3.z * sin(vy), n3.y, -n3.x * sin(vy) + n3.z * cos(vy));
nv = vec3(nv.x, nv.y * cos(vp) - nv.z * sin(vp), nv.y * sin(vp) + nv.z * cos(vp));
float Sg = min(uView.x, uView.y) * 0.21;
vec3 P = vec3(c + vec2(q.x, -q.y) * Sg, q.z * Sg);
float trc = dTrace(dScr(P), 50.0);
bool wht = (X.z > 0.0) != (trc > 0.35 + 0.2 * dvA2);
vec3 fillC = wht ? D_PAPER : D_INK, lineC = wht ? D_INK : D_PAPER;
if (isLine) {
vec3 tg = cross(n3, g2L); tg = dot(tg, tg) > 1e-8 ? normalize(tg) : vec3(1.0, 0.0, 0.0);
vec3 tv = vec3(tg.x * cos(vy) + tg.z * sin(vy), tg.y, -tg.x * sin(vy) + tg.z * cos(vy));
tv = vec3(tv.x, tv.y * cos(vp) - tv.z * sin(vp), tv.y * sin(vp) + tv.z * cos(vp));
vec3 tq = vec3(tv.x, -tv.y, tv.z) * 3.2;
return dSeg(P - tq + vec3(0.0, 0.0, 3.0), P + tq + vec3(0.0, 0.0, 3.0), lost ? 0.0 : 0.8, lineC, 1.0);
}
if (abs(nv.z) < 0.2) {
vec3 rt = normalize(cross(nv, vec3(0.0, 0.0, 1.0)) + vec3(1e-5, 0.0, 0.0));
vec3 rq = vec3(rt.x, -rt.y, 0.0) * 3.0;
return dSeg(P - rq + vec3(0.0, 0.0, 2.0), P + rq + vec3(0.0, 0.0, 2.0), lost ? 0.0 : 0.85, lineC, 1.0);
}
float qs = 0.022 * Sg;
return dDot(P, vec2(lost ? 0.0 : qs * (wht ? 1.0 : 1.2)), 0.0, fillC);
}
#ifdef TY_FORM
vec3 tyPt(int i){ vec2 v = texelFetch(uGlyph, ivec2(i % 1024, i / 1024), 0).xy; float fy = floor(v.y); return vec3(v.x, fy / 2048.0 - 1.0, (v.y - fy) * 3.14159265); }
DP d4DType(float t){
vec2 c = uView * 0.5 + uCut4O.xy;
mat4 Rm = r4(uCut4.y, 0, 3) * r4(uCut4.z, 1, 3) * r4(uCut4.w, 2, 3);
vec4 e1 = Rm * vec4(1.0, 0.0, 0.0, 0.0), e2 = Rm * vec4(0.0, 1.0, 0.0, 0.0), e3 = Rm * vec4(0.0, 0.0, 1.0, 0.0), e4 = Rm * vec4(0.0, 0.0, 0.0, 1.0);
vec4 O = e4 * uCut4.x;
float vp = uCut4V.y, vy = uCut4V.w, cr = cos(uCut4V.z), sr = sin(uCut4V.z);
vec3 xv = vec3(cos(vy), 0.0, sin(vy)), yv = vec3(sin(vy) * sin(vp), cos(vp), -cos(vy) * sin(vp)), zv = vec3(-sin(vy) * cos(vp), sin(vp), cos(vy) * cos(vp));
vec3 sx = cr * xv - sr * yv, sy = sr * xv + cr * yv;
int nl = max(int(uTy4.z), 1), li = min(int(hsh(uint(gI) * 73U + 1U) * float(nl)), nl - 1);
vec4 la = uTy4A[li], lb = uTy4B[li];
vec3 dir = cos(lb.z) * (cos(la.w) * sx + sin(la.w) * sy) + sin(lb.z) * zv, up = -sin(la.w) * sx + cos(la.w) * sy;
int C = max(int(uTy4S.x), 1), N = max(int(uTy4S.y), 1), i0 = int(lb.x);
int r = int(hsh(uint(gI) * 79U + 3U) * float(C));
int ii = (i0 + (r - i0 % C + C) % C) % N;
vec3 g = tyPt(int(uTyI.x) + ii);
float Ls = uTy4S.w, hw = uTy4S.z, sw = mod(g.x - lb.y, Ls), s = sw - hw, H = uTy4.y;
vec3 p = la.xyz + dir * s * H + up * (g.y - 0.5) * H;
float tau = 0.0; bool hit = false; vec4 Xh = vec4(0.0), Gh;
for (int k = 0; k < 12; k++) {
vec3 ph = p - zv * tau; Xh = O + ph.x * e1 + ph.y * e2 + ph.z * e3;
float fh = t4F(Xh, Gh);
if (fh < 0.015) { hit = true; break; }
tau += fh; if (tau > 7.0) break;
}
vec3 col = hit && Xh.z > 0.0 ? D_INK : D_PAPER;
float tf = 0.0; bool front = true;
for (int k = 0; k < 16; k++) {
vec3 ph = p + zv * tf; vec4 Xf = O + ph.x * e1 + ph.y * e2 + ph.z * e3;
float ff = t4F(Xf, Gh);
if (ff < 0.02) { front = false; break; }
tf += ff; if (tf > 6.0) break;
}
float Sg = uCut4V.x;
vec3 P = vec3(c + vec2(dot(p, sx), -dot(p, sy)) * Sg, dot(p, zv) * Sg);
{
float kk = smoothstep(0.0, 1.4, uPart > 0.5 ? uPartT + float(uPart > 1.5) * 9.0 : 0.0), z1 = P.z + 0.2 * Sg; vec2 cc = uView * 0.5 + uCam;
P = vec3(cc + (P.xy - cc) * (1500.0 - z1 * kk) / (1500.0 - P.z * kk), z1);
}
float keep = (front ? 1.0 : 0.0) * uTy4R.y * (dTrace(dScr(P), 50.0) > 0.35 ? 0.35 : 1.0);
bool show = sw <= 2.0 * hw && abs(s) <= lb.w && hsh(uint(gI) * 89U + 5U) < keep;
vec3 tg3 = dir * cos(g.z) + up * sin(g.z);
vec3 tq = vec3(dot(tg3, sx), -dot(tg3, sy), dot(tg3, zv)) * (g.z < 0.004 ? 0.15 : 1.0) * uTy4R.w * H * Sg;
return dSeg(P - tq, P + tq, show ? uTy4R.z * max(0.8, 0.0042 * Sg) : 0.0, hit ? col : D_PAPER.bgr, 1.0);
}
#endif
DP d4DCut(float t){
#ifdef TY_FORM
if (uTy4.x > 0.5 && hsh(uint(gI) * 83U + 29U) < uTy4.w) return d4DType(t);
#endif
vec2 c = uView * 0.5 + uCut4O.xy;
mat4 Rm = r4(uCut4.y, 0, 3) * r4(uCut4.z, 1, 3) * r4(uCut4.w, 2, 3);
vec4 e1 = Rm * vec4(1.0, 0.0, 0.0, 0.0), e2 = Rm * vec4(0.0, 1.0, 0.0, 0.0), e3 = Rm * vec4(0.0, 0.0, 1.0, 0.0), e4 = Rm * vec4(0.0, 0.0, 0.0, 1.0);
vec4 O = e4 * uCut4.x;
float u1 = hsh(uint(gI) * 3U + 1U), u2 = hsh(uint(gI) * 7U + 5U), u3 = hsh(uint(gI) * 11U + 9U);
float cz = 1.0 - 2.0 * u2, sz = sqrt(max(0.0, 1.0 - cz * cz)), ph = 6.2831853 * u3;
vec3 p = vec3(sz * cos(ph), sz * sin(ph), cz) * 2.0 * pow(u1, 0.333);
bool isLine = dvA1 < 0.34;
bool famT = hsh(uint(gI) * 53U + 7U) < 0.55;
bool famS = hsh(uint(gI) * 71U + 13U) < 0.09;
float ca = famT ? 3.14159265 * floor(hsh(uint(gI) * 61U + 3U) * 12.0) / 12.0 : 3.14159265 * floor(hsh(uint(gI) * 61U + 3U) * 8.0) / 8.0;
vec4 G;
for (int k = 0; k < 9; k++) {
vec4 X = O + p.x * e1 + p.y * e2 + p.z * e3;
float f1 = t4F(X, G);
vec3 gr = vec3(dot(G, e1), dot(G, e2), dot(G, e3));
vec3 st;
if (isLine) {
float rho = max(length(X.xy), 1e-4), sig = max(length(X.zw), 1e-4);
float f2; vec4 g4;
if (famS) { f2 = X.z; g4 = vec4(0.0, 0.0, 1.0, 0.0); }
else if (famT) { vec4 gh = vec4(-sin(ca), cos(ca), 0.0, 0.0); f2 = dot(gh, X); g4 = gh; }
else { f2 = (sig - T4R2) * cos(ca) - (rho - T4R1) * sin(ca); g4 = vec4(-sin(ca) * X.xy / rho, cos(ca) * X.zw / sig); }
vec3 g2 = vec3(dot(g4, e1), dot(g4, e2), dot(g4, e3));
float a11 = dot(gr, gr), a12 = dot(gr, g2), a22 = dot(g2, g2), det = a11 * a22 - a12 * a12;
if (det < 1e-5) st = f1 * gr / max(a11, 0.08);
else { float l1 = (a22 * f1 - a12 * f2) / det, l2 = (-a12 * f1 + a11 * f2) / det; st = l1 * gr + l2 * g2; }
} else st = f1 * gr / max(dot(gr, gr), 0.08);
float L = length(st); if (L > 0.6) st *= 0.6 / L;
p -= st;
}
vec4 X = O + p.x * e1 + p.y * e2 + p.z * e3;
float f = t4F(X, G);
vec3 gr3 = vec3(dot(G, e1), dot(G, e2), dot(G, e3));
bool lost = abs(f) / max(length(gr3), 0.2) > 0.02;
float rho = max(length(X.xy), 1e-4), sig = max(length(X.zw), 1e-4);
vec3 g2L = vec3(0.0);
if (isLine) {
vec4 g4 = famS ? vec4(0.0, 0.0, 1.0, 0.0) : famT ? vec4(-sin(ca), cos(ca), 0.0, 0.0) : vec4(-sin(ca) * X.xy / rho, cos(ca) * X.zw / sig);
float f2 = famS ? X.z : famT ? dot(g4, X) : (sig - T4R2) * cos(ca) - (rho - T4R1) * sin(ca);
g2L = vec3(dot(g4, e1), dot(g4, e2), dot(g4, e3));
lost = lost || abs(f2) / max(length(g2L), 0.05) > 0.02 || dot(g2L, g2L) < 0.01;
}
float vp = uCut4V.y, vy = uCut4V.w, cr = cos(uCut4V.z), sr = sin(uCut4V.z);
vec3 q = vec3(p.x * cos(vy) + p.z * sin(vy), p.y, -p.x * sin(vy) + p.z * cos(vy));
q = vec3(q.x, q.y * cos(vp) - q.z * sin(vp), q.y * sin(vp) + q.z * cos(vp));
q.xy = vec2(q.x * cr - q.y * sr, q.x * sr + q.y * cr);
vec3 n3 = normalize(gr3 + 1e-5);
vec3 nv = vec3(n3.x * cos(vy) + n3.z * sin(vy), n3.y, -n3.x * sin(vy) + n3.z * cos(vy));
nv = vec3(nv.x, nv.y * cos(vp) - nv.z * sin(vp), nv.y * sin(vp) + nv.z * cos(vp));
nv.xy = vec2(nv.x * cr - nv.y * sr, nv.x * sr + nv.y * cr);
float Sg = uCut4V.x;
vec3 P = vec3(c + vec2(q.x, -q.y) * Sg, q.z * Sg);
bool wht = X.z > 0.0;
vec3 fillC = wht ? D_PAPER : D_INK, lineC = wht ? D_INK : D_PAPER;
float lw = max(0.85, 0.0062 * Sg);
if (isLine) {
vec3 tg = cross(n3, g2L); tg = dot(tg, tg) > 1e-8 ? normalize(tg) : vec3(1.0, 0.0, 0.0);
vec3 tv = vec3(tg.x * cos(vy) + tg.z * sin(vy), tg.y, -tg.x * sin(vy) + tg.z * cos(vy));
tv = vec3(tv.x, tv.y * cos(vp) - tv.z * sin(vp), tv.y * sin(vp) + tv.z * cos(vp));
tv.xy = vec2(tv.x * cr - tv.y * sr, tv.x * sr + tv.y * cr);
vec3 tq = vec3(tv.x, -tv.y, tv.z) * 0.04 * Sg;
if (famS) return dSeg(P - tq + vec3(0.0, 0.0, 0.045 * Sg), P + tq + vec3(0.0, 0.0, 0.045 * Sg), lost ? 0.0 : lw * 1.5, D_PAPER, 1.0);
return dSeg(P - tq + vec3(0.0, 0.0, 0.035 * Sg), P + tq + vec3(0.0, 0.0, 0.035 * Sg), lost ? 0.0 : lw, lineC, 1.0);
}
if (abs(nv.z) < 0.2) {
vec3 rt = normalize(cross(nv, vec3(0.0, 0.0, 1.0)) + vec3(1e-5, 0.0, 0.0));
vec3 rq = vec3(rt.x, -rt.y, 0.0) * 0.037 * Sg;
return dSeg(P - rq + vec3(0.0, 0.0, 0.024 * Sg), P + rq + vec3(0.0, 0.0, 0.024 * Sg), lost ? 0.0 : lw * 1.1, lineC, 1.0);
}
float qs = 0.033 * Sg * mix(0.4, 1.0, smoothstep(0.0, 0.07, abs(X.z)));
#ifdef TY_FORM
if (uTy4.x > 0.5) qs *= 1.0 + 0.6 * uTy4.w;
#endif
return dDot(P, vec2(lost ? 0.0 : qs * (wht ? 1.0 : 1.15)), 0.0, fillC);
}
DP d4D(float t){ if (uRing4 > 0.5) return d4DRing(t); if (uLab4 > 0.5) return d4DLab(t); if (uRingOld < 0.5) return d4DCut(t); return d4DTiger(t); }
vec3 dTubeC(int i, float u, float S4){
float la = asin(-0.86 + 1.72 * float(i) / 6.0), lo = float(i) * 2.3999632;
vec3 nb = vec3(cos(la) * cos(lo), cos(la) * sin(lo), sin(la));
vec3 P = stereo(rot4(hopf(nb, u).yzwx, uRot4.x, uRot4.y, uRot4.z));
return vec3(P.xy * S4, clamp(P.z * S4 * 0.8, -900.0, 600.0));
}
vec3 dTubeX(int i, float u, float v, float r, float S4){
vec3 C = dTubeC(i, u, S4);
vec3 T = normalize(dTubeC(i, u + 0.01, S4) - dTubeC(i, u - 0.01, S4) + vec3(1e-5));
vec3 Ar = abs(T.z) < 0.9 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0);
vec3 N = normalize(cross(T, Ar)), B = cross(T, N);
return C + r * (cos(v) * N + sin(v) * B);
}
DP dTubesHopf(float t){
vec2 c = uView * 0.5;
vec3 c3 = vec3(c, 0.0), eye = vec3(c + uCam, 1500.0);
float S4 = min(uView.x, uView.y) * 0.40;
int i = gI % 7, k = gI / 7;
float r = S4 * 0.16;
const float TAU = 6.2831853;
bool blk = i == 1 || i == 4 || i == 6, pat = i == 3;
vec3 fill = blk ? D_PAPER : D_INK, ln = blk ? D_INK : D_PAPER;
dvTu = 0.0;
const int NUu = 170, NVv = 24;
if (k < 2 * NUu * NVv) {
bool shell = k >= NUu * NVv;
int q = shell ? k - NUu * NVv : k, iu = q / NVv, iv = q - iu * NVv;
float du = TAU / float(NUu), u = du * (float(iu) + 0.5), v = TAU * (float(iv) + 0.5) / float(NVv);
dvTu = u / TAU;
float rr = shell ? r + 1.2 : r;
vec3 C = dTubeC(i, u, S4), Xw = c3 + dTubeX(i, u, v, rr, S4);
vec3 Pa = c3 + dTubeX(i, u - du * 0.62, v, rr, S4), Pb = c3 + dTubeX(i, u + du * 0.62, v, rr, S4);
float hw = 0.2 * rr;
float trc = dTrace(dScr(Xw), 70.0);
bool sw = trc > 0.35 + 0.2 * dvA2;
if (shell) { bool back = dot(Xw - c3 - C, eye - Xw) < 0.0; return dSeg(Pa, Pb, back ? hw : 0.0, sw ? fill : ln, 1.0); }
return dSeg(Pa, Pb, hw, sw ? ln : fill, 1.0);
}
int k2 = k - 2 * NUu * NVv;
vec3 a, b;
if (pat) {
if (k2 >= 18 * 150) return dDot(c3 + dTubeC(i, 0.0, S4), vec2(0.0), 0.0, fill);
int l = k2 / 150, w = k2 - l * 150;
float u0 = TAU * float(w) / 150.0, u1 = TAU * float(w + 1) / 150.0, vb = TAU * (float(l) + 0.5) / 18.0;
dvTu = float(w) / 150.0;
a = dTubeX(i, u0, vb + 0.28 * sin(u0 * 9.0 + float(l) * 1.7), r, S4); b = dTubeX(i, u1, vb + 0.28 * sin(u1 * 9.0 + float(l) * 1.7), r, S4);
} else if (k2 < 56 * 24) {
int j = k2 / 24, w = k2 - j * 24;
float u = TAU * (float(j) + 0.25) / 56.0; dvTu = u / TAU;
a = dTubeX(i, u, TAU * float(w) / 24.0, r, S4); b = dTubeX(i, u, TAU * float(w + 1) / 24.0, r, S4);
} else if (k2 < 56 * 24 + 10 * 140) {
int q = k2 - 56 * 24, l = q / 140, w = q - l * 140;
float v = TAU * (float(l) + 0.5) / 10.0; dvTu = float(w) / 140.0;
a = dTubeX(i, TAU * float(w) / 140.0, v, r, S4); b = dTubeX(i, TAU * float(w + 1) / 140.0, v, r, S4);
} else return dDot(c3 + dTubeC(i, 0.0, S4), vec2(0.0), 0.0, fill);
a += c3; b += c3;
a += normalize(eye - a) * 6.0; b += normalize(eye - b) * 6.0;
float trc = dTrace(dScr(a), 70.0);
return dSeg(a, b, 0.42, trc > 0.35 + 0.2 * dvA2 ? fill : ln, 1.0);
}
vec4 dKnot4(float u){ return vec4(cos(2.0 * u), sin(2.0 * u), cos(3.0 * u), sin(3.0 * u)) * 0.70710678; }
vec3 dKnotP(vec4 h, float S4){
vec4 q = rot4(h, 0.3 * sin(uRot4.x * 0.8), uRot4.y, uRot4.z);
vec3 P = q.xyz / max(1.0 - q.w, 0.004);
float L = length(P), R = 2.8;
P /= sqrt(sqrt(1.0 + pow(L / R, 4.0)));
return vec3(P.xy * S4, clamp(P.z * S4 * 0.8, -900.0, 600.0));
}
vec3 dStrandX(int k, float u, float v, float r, float S4){
vec4 h = dKnot4(u);
vec4 n4 = vec4(cos(2.0 * u), sin(2.0 * u), -cos(3.0 * u), -sin(3.0 * u)) * 0.70710678;
vec3 C = dKnotP(h, S4), C1 = dKnotP(dKnot4(u + 0.01), S4), C0 = dKnotP(dKnot4(u - 0.01), S4);
vec3 T = normalize(C1 - C0 + vec3(1e-5));
vec3 Nn = dKnotP(normalize(h + n4 * 0.05), S4) - C;
vec3 N = normalize(Nn - dot(Nn, T) * T + vec3(1e-6)), B = cross(T, N);
float Rw = S4 * 0.24 * uTubeF.y, ph = 6.0 * u + 2.0943951 * float(k) + uTubeF.x;
vec3 S = C + Rw * (cos(ph) * N + sin(ph) * B);
float ph1 = 6.0 * (u + 0.01) + 2.0943951 * float(k) + uTubeF.x;
vec3 C2 = dKnotP(dKnot4(u + 0.01), S4);
vec3 S1 = C2 + Rw * (cos(ph1) * N + sin(ph1) * B);
vec3 Ts = normalize(S1 - S + vec3(1e-5));
vec3 Rad = normalize(S - C), Bs = normalize(cross(Ts, Rad)), Ns = cross(Bs, Ts);
return S + r * (cos(v) * Ns + sin(v) * Bs);
}
DP dTubes(float t){
vec2 c = uView * 0.5;
vec3 c3 = vec3(c, 0.0), eye = vec3(c + uCam, 1500.0);
float S4 = min(uView.x, uView.y) * 0.42;
int i = gI % 3, k = gI / 3;
float r = S4 * 0.24 * 0.5;
const float TAU = 6.2831853;
bool blk = i == 0, pat = i == 2;
vec3 fill = blk ? D_PAPER : D_INK, ln = blk ? D_INK : D_PAPER;
dvTu = 0.0;
const int NUu = 420, NVv = 20;
if (k < 2 * NUu * NVv) {
bool shell = k >= NUu * NVv;
int q = shell ? k - NUu * NVv : k, iu = q / NVv, iv = q - iu * NVv;
float du = TAU / float(NUu), u = du * (float(iu) + 0.5), v = TAU * (float(iv) + 0.5) / float(NVv);
dvTu = u / TAU;
float rr = shell ? r + 1.2 : r;
vec3 Xw = c3 + dStrandX(i, u, v, rr, S4), Ax = c3 + dStrandX(i, u, v, 0.0, S4);
vec3 Pa = c3 + dStrandX(i, u - du * 0.62, v, rr, S4), Pb = c3 + dStrandX(i, u + du * 0.62, v, rr, S4);
float hw = 0.2 * rr;
float trc = dTrace(dScr(Xw), 70.0);
bool sw = trc > 0.35 + 0.2 * dvA2;
if (shell) { bool back = dot(Xw - Ax, eye - Xw) < 0.0; return dSeg(Pa, Pb, back ? hw : 0.0, sw ? fill : ln, 1.0); }
{
vec3 Xv = c3 + dStrandX(i, u, v + 0.12, rr, S4);
vec2 dd = Pb.xy - Pa.xy;
dvTy = vec3(u / TAU, v, float(i) * 2.0 + (dot(vec2(-dd.y, dd.x), Xv.xy - Xw.xy) < 0.0 ? 1.0 : 0.0));
}
return dSeg(Pa, Pb, hw, sw ? ln : fill, 1.0);
}
int k2 = k - 2 * NUu * NVv;
vec3 a, b;
if (pat) {
if (k2 >= 16 * 360) return dDot(c3 + dKnotP(dKnot4(0.0), S4), vec2(0.0), 0.0, fill);
int l = k2 / 360, w = k2 - l * 360;
float u0 = TAU * float(w) / 360.0, u1 = TAU * float(w + 1) / 360.0, vb = TAU * (float(l) + 0.5) / 16.0;
dvTu = float(w) / 360.0;
a = dStrandX(i, u0, vb + 0.3 * sin(u0 * 40.0 + float(l) * 1.7), r, S4); b = dStrandX(i, u1, vb + 0.3 * sin(u1 * 40.0 + float(l) * 1.7), r, S4);
} else if (k2 < 220 * 20) {
int j = k2 / 20, w = k2 - j * 20;
float u = TAU * (float(j) + 0.25) / 220.0; dvTu = u / TAU;
a = dStrandX(i, u, TAU * float(w) / 20.0, r, S4); b = dStrandX(i, u, TAU * float(w + 1) / 20.0, r, S4);
} else if (k2 < 220 * 20 + 10 * 300) {
int q = k2 - 220 * 20, l = q / 300, w = q - l * 300;
float v = TAU * (float(l) + 0.5) / 10.0; dvTu = float(w) / 300.0;
a = dStrandX(i, TAU * float(w) / 300.0, v, r, S4); b = dStrandX(i, TAU * float(w + 1) / 300.0, v, r, S4);
} else return dDot(c3 + dKnotP(dKnot4(0.0), S4), vec2(0.0), 0.0, fill);
a += c3; b += c3;
a += normalize(eye - a) * 5.0; b += normalize(eye - b) * 5.0;
float trc = dTrace(dScr(a), 70.0);
return dSeg(a, b, 0.42, trc > 0.35 + 0.2 * dvA2 ? fill : ln, 1.0);
}
vec3 dRotV(vec3 p){
float ax = 1.0 + 0.3 * sin(uRot4.y * 0.5), ay = uRot4.x * 0.5 + uBun.x * 0.35;
p = vec3(p.x, p.y * cos(ax) - p.z * sin(ax), p.y * sin(ax) + p.z * cos(ax));
return vec3(p.x * cos(ay) + p.z * sin(ay), p.y, -p.x * sin(ay) + p.z * cos(ay));
}
DP dBundle(float t){
vec2 c = uView * 0.5;
if (gI % 4 != 0) return dSeg(vec3(c, 0.0), vec3(c, 0.0), 0.0, vec3(0.0), 0.0);
float S = min(uView.x, uView.y) * 0.36;
float tb = max(t - 52.0, 0.0);
float kk = 1.0 + 4.0 * (0.5 - 0.5 * cos(tb * 0.42));
float sc = mix(cos(tb * 0.31) * 1.1, uBun.y, uBun.w);
float h = mix(0.35 + 0.45 * sin(tb * 0.23 + 0.8), uBun.z, uBun.w);
float m0 = floor(kk), fm = smoothstep(0.0, 1.0, fract(kk));
float th = dvTh, dl = tb * 0.35 + uBun.x;
vec3 A = vec3(cos(th), sin(th), -h);
vec3 B0 = vec3(cos(m0 * th + dl) * sc, sin(m0 * th + dl) * sc, h);
vec3 B1 = vec3(cos((m0 + 1.0) * th + dl) * sc, sin((m0 + 1.0) * th + dl) * sc, h);
A = dRotV(A); vec3 B = dRotV(mix(B0, B1, fm));
vec3 Aw = vec3(c + A.xy * S, A.z * S), Bw = vec3(c + B.xy * S, B.z * S);
float trc = max(dTrace(dScr(Aw), 44.0), max(dTrace(dScr(Bw), 44.0), dTrace(dScr((Aw + Bw) * 0.5), 44.0)));
return dSeg(Aw, Bw, 0.4 * (1.0 + 0.8 * trc), vec3(0.84, 0.82, 1.0) * 0.011 * (1.0 + 3.0 * trc), 0.0);
}
vec2 dBalP(vec3 P, out float ok){
vec2 c = uView * 0.5;
ok = step(0.12, P.z);
return c + vec2(P.x, -P.y) * min(uView.x, uView.y * 0.462) * 0.95 / max(P.z, 0.12);
}
float dvBalYaw = 0.0, dvBalPit = 0.0;
vec2 dBalQ(vec3 P, out float ok){
vec3 q = P - vec3(0.0, 0.0, 1.9);
float cy = cos(dvBalYaw), sy = sin(dvBalYaw), cp = cos(dvBalPit), sp = sin(dvBalPit);
q = vec3(cy * q.x + sy * q.z, q.y, -sy * q.x + cy * q.z);
q = vec3(q.x, cp * q.y - sp * q.z, sp * q.y + cp * q.z);
return dBalP(q + vec3(0.0, 0.0, 1.9), ok);
}
DP dBalance(float t){
float tb = max(t - 52.0, 0.0);
int role = gI % 4, idx = gI / 4;
const float D = 1.9, R = 1.65;
float o1, o2;
dvBalYaw = 0.26 * sin(tb * 0.13) + uTilt.x * 0.16;
dvBalPit = 0.11 * sin(tb * 0.09 + 1.0) - uTilt.y * 0.08;
vec2 tapS; float tag = dTapAge(tapS);
float pulse = tag < 7.0 ? exp(-tag * 0.65) : 0.0;
float Sc = min(uView.x, uView.y * 0.462) * 0.95;
if (role == 0) {
float kk = 1.0 + 4.0 * (0.5 - 0.5 * cos(tb * 0.42));
float sc = mix(cos(tb * 0.31) * 1.1, uBun.y, uBun.w);
float h = mix(0.35 + 0.45 * sin(tb * 0.23 + 0.8), uBun.z, uBun.w);
float m0 = floor(kk), fm = smoothstep(0.0, 1.0, fract(kk));
float th = dvTh, dl = tb * 0.35 + uBun.x, rho = 0.55;
vec2 bq = mix(vec2(cos(m0 * th + dl), sin(m0 * th + dl)), vec2(cos((m0 + 1.0) * th + dl), sin((m0 + 1.0) * th + dl)), fm) * sc * rho;
vec2 a = dBalQ(vec3(cos(th) * rho, -h * 1.25, D + sin(th) * rho), o1), b = dBalQ(vec3(bq.x, h * 1.25, D + bq.y), o2);
float trc = max(dTrace(a, 44.0), max(dTrace(b, 44.0), dTrace((a + b) * 0.5, 44.0)));
float th0 = -acos(clamp((tapS.x - uView.x * 0.5) / (rho * Sc / D), -1.0, 1.0));
float pz = pulse * pow(0.5 + 0.5 * cos(th - th0 - tag * 4.6), 18.0);
return dSeg(vec3(a, 0.0), vec3(b, 0.0), 0.26 * (1.0 + 0.8 * trc + 0.9 * pz) * o1 * o2, vec3(0.84, 0.82, 1.0) * 0.0055 * (1.0 + 4.0 * trc + 14.0 * pz), 0.0);
}
if (role == 1 && idx < 900) {
if (idx < 780) {
float s = float(idx) / 780.0;
vec2 a = dBalQ(vec3(0.0, mix(1.32, -1.32, s), D), o1), b = dBalQ(vec3(0.0, mix(1.32, -1.32, s + 1.0 / 780.0), D), o2);
return dSeg(vec3(a, 0.0), vec3(b, 0.0), 0.55, vec3(0.45) * (1.0 + 2.0 * pulse * exp(-abs(s - 0.5 - (fract(tag * 0.8) - 0.5)) * 9.0)), 0.0);
}
int nd = (idx - 780) / 40;
vec2 p = dBalQ(vec3(0.0, nd == 0 ? 1.0 : nd == 1 ? 0.0 : -1.0, D), o1);
DP d = dDot(vec3(p, 0.0), vec2(mix(1.0, nd == 1 ? 2.2 : 4.2, float(idx - 780 - nd * 40) / 40.0) * (1.0 + 0.8 * pulse)), 1.0, vec3(0.08) * (1.0 + 6.0 * pulse));
d.a = 0.0; return d;
}
if (role == 1 && idx < 6600) {
float h1 = hsh(uint(idx) * 7U + 3U), h2 = hsh(uint(idx) * 11U + 5U), h3 = hsh(uint(idx) * 13U + 9U), h4 = hsh(uint(idx) * 17U + 1U);
float z = h3 < 0.08 ? mix(0.8, 1.3, h3 / 0.08) : mix(2.4, 13.0, pow((h3 - 0.08) / 0.92, 0.8));
vec3 P = vec3((h1 - 0.5) * uView.x / Sc * z * 1.35, (h2 - 0.5) * uView.y / Sc * z * 1.35, z);
vec2 p = dBalQ(P, o1);
float tw = 0.3 + 0.7 * pow(0.5 + 0.5 * sin(uTime * (0.7 + 2.6 * h4) + h1 * 40.0), 3.0);
float br = mix(0.35, 1.0, h4 * h4) * tw * smoothstep(13.0, 6.0, z) * o1;
DP d = dDot(vec3(p, 0.0), vec2((0.6 + 0.9 * pow(h4, 6.0)) * (z < 1.3 ? 1.6 : 1.0)), 1.0, vec3(0.86, 0.87, 0.92) * br * 0.95);
d.a = 0.0; return d;
}
bool top = (idx % 2) == 0;
float ra = R * (0.03 + 0.97 * pow(dvA2, 0.62));
float om = 0.46 / (0.26 + ra) + 0.07;
float ph = (top ? 0.0 : 1.3) + uBun.x * 0.8;
float th = dvTh + tb * om + ph;
float ta = tb * 0.11 + ph + log(ra / 0.22 + 0.06) * 3.1;
th -= 0.25 * sin(2.0 * (th - ta)) * smoothstep(0.1, 0.5, ra);
float am = pow(0.5 + 0.5 * cos(2.0 * (th - ta)), 5.0) * smoothstep(0.08, 0.45, ra);
float dth = om * 0.15 + 0.004;
float yy = top ? 1.0 : -1.0, kx = max(1.0, uView.x / uView.y / 0.462);
float th2 = (hsh(uint(gI) * 29U + 7U) - 0.5) * (0.03 + 0.16 * exp(-ra / 0.3));
vec2 a = dBalQ(vec3(cos(th) * ra * kx, yy + th2, D + sin(th) * ra), o1), b = dBalQ(vec3(cos(th - dth) * ra * kx, yy + th2, D + sin(th - dth) * ra), o2);
float trc = dTrace(a, 60.0);
float core = exp(-ra / 0.2);
float rw = tag * 1.25;
float fl = pulse * (4.0 * exp(-(ra - rw) * (ra - rw) / 0.05) + 2.5 * core * exp(-tag * 2.2));
float br = ((0.02 + 0.03 * dvA1) + am * (0.085 + 0.06 * dvA1) + core * 0.1) * clamp(pow(D / (D + sin(th) * ra), 1.3), 0.3, 1.0);
return dSeg(vec3(a, 0.0), vec3(b, 0.0), (0.3 + 0.2 * dvA1 + 0.15 * am) * o1 * o2, vec3(br * (1.0 + 2.5 * trc + fl)), 0.0);
}
vec2 dGalQ(vec3 P, out float ok){
vec3 q = P - vec3(0.0, 0.0, 1.9);
float cy = cos(dvBalYaw), sy = sin(dvBalYaw), cp = cos(dvBalPit), sp = sin(dvBalPit);
q = vec3(cy * q.x + sy * q.z, q.y, -sy * q.x + cy * q.z);
q = vec3(q.x, cp * q.y - sp * q.z, sp * q.y + cp * q.z);
q.z += 1.9;
ok = step(0.12, q.z);
vec2 s = vec2(q.x, -q.y) * uGalV.y / max(q.z, 0.12);
float cr = cos(uGalV.x), sr = sin(uGalV.x);
return uView * 0.5 + uGalV.zw + vec2(cr * s.x - sr * s.y, sr * s.x + cr * s.y);
}
DP dGalaxy(float t){
float tb = max(t - 52.0, 0.0);
int role = gI % 4, idx = gI / 4;
const float D = 1.9, R = 1.65;
float o1, o2;
dvBalYaw = 0.2 * sin(tb * 0.13);
dvBalPit = 0.09 * sin(tb * 0.09 + 1.0);
vec2 tapS; float tag = dTapAge(tapS);
float pulse = tag < 7.0 ? exp(-tag * 0.65) : 0.0;
float Sc = uGalV.y;
DP hid = dDot(vec3(-4000.0, -4000.0, 0.0), vec2(0.0), 1.0, vec3(0.0)); hid.a = 0.0;
if (role == 0) {
if (idx >= 96) return hid;
float kk = 1.0 + 4.0 * (0.5 - 0.5 * cos(tb * 0.42));
float sc = mix(cos(tb * 0.31) * 1.1, uBun.y, uBun.w);
float h = mix(0.35 + 0.45 * sin(tb * 0.23 + 0.8), uBun.z, uBun.w);
float m0 = floor(kk), fm = smoothstep(0.0, 1.0, fract(kk));
float th = 6.2831853 * (float(idx) + 0.5) / 96.0, dl = tb * 0.35 + uBun.x, rho = 0.55;
vec2 bq = mix(vec2(cos(m0 * th + dl), sin(m0 * th + dl)), vec2(cos((m0 + 1.0) * th + dl), sin((m0 + 1.0) * th + dl)), fm) * sc * rho;
vec2 a = dGalQ(vec3(cos(th) * rho, -h * 1.25, D + sin(th) * rho), o1), b = dGalQ(vec3(bq.x, h * 1.25, D + bq.y), o2);
float trc = max(dTrace(a, 44.0), max(dTrace(b, 44.0), dTrace((a + b) * 0.5, 44.0)));
float pz = pulse * pow(0.5 + 0.5 * cos(th - tag * 4.6), 18.0);
return dSeg(vec3(a, 0.0), vec3(b, 0.0), 0.36 * (1.0 + 0.6 * trc + 0.9 * pz) * o1 * o2, vec3(0.9, 0.89, 0.87) * 0.62 * (1.0 + 0.6 * trc + 0.6 * pz), 0.0);
}
if (role == 1 && idx < 900) {
if (idx < 780) {
if (idx >= 60) return hid;
float s = float(idx) / 60.0;
vec2 a = dGalQ(vec3(0.0, mix(1.32, -1.32, s), D), o1), b = dGalQ(vec3(0.0, mix(1.32, -1.32, s + 1.0 / 60.0), D), o2);
return dSeg(vec3(a, 0.0), vec3(b, 0.0), 0.5, vec3(0.6) * (1.0 + 1.0 * pulse * exp(-abs(s - 0.5 - (fract(tag * 0.8) - 0.5)) * 9.0)), 0.0);
}
int nd = (idx - 780) / 40;
if ((idx - 780) % 40 > 0) return hid;
vec2 p = dGalQ(vec3(0.0, nd == 0 ? 1.0 : nd == 1 ? 0.0 : -1.0, D), o1);
DP d = dDot(vec3(p, 0.0), vec2((nd == 1 ? 1.6 : 2.6) * (1.0 + 0.8 * pulse)), 1.0, vec3(0.92));
d.a = 0.0; return d;
}
if (role == 1 && idx < 6600) {
float h1 = hsh(uint(idx) * 7U + 3U), h2 = hsh(uint(idx) * 11U + 5U), h3 = hsh(uint(idx) * 13U + 9U), h4 = hsh(uint(idx) * 17U + 1U);
float z = h3 < 0.08 ? mix(0.8, 1.3, h3 / 0.08) : mix(2.4, 13.0, pow((h3 - 0.08) / 0.92, 0.8));
float ext = length(uView) / Sc * z * 0.75;
vec3 P = vec3((h1 - 0.5) * 2.0 * ext, (h2 - 0.5) * 2.0 * ext, z);
vec2 p = dGalQ(P, o1);
float tw = 0.3 + 0.7 * pow(0.5 + 0.5 * sin(uTime * (0.7 + 2.6 * h4) + h1 * 40.0), 3.0);
float br = mix(0.35, 1.0, h4 * h4) * tw * smoothstep(13.0, 6.0, z) * o1;
DP d = dDot(vec3(p, 0.0), vec2((0.6 + 0.9 * pow(h4, 6.0)) * (z < 1.3 ? 1.6 : 1.0)), 1.0, vec3(0.86, 0.87, 0.92) * br * 0.95);
d.a = 0.0; return d;
}
if (role == 1) return hid;
bool top = role == 2;
const int NR = 48; const float CNT = 426.0;
int j = idx % NR; float sl = float(idx / NR);
if (sl >= CNT) return hid;
float u = (float(j) + 0.5) / float(NR);
float a = R * (0.05 + 1.1 * u);
vec2 F = (uFing.xy - uView * 0.5 - uGalV.zw) / (0.5 * min(uView.x, uView.y));
{ float cr = cos(uGalV.x), sr = sin(uGalV.x); F = vec2(cr * F.x + sr * F.y, -sr * F.x + cr * F.y); }
float fl = min(length(F), 1.5), on = uFing.z;
F *= fl / max(length(F), 1e-4);
float tw = 1.0 + 0.22 * max(tb - 1.5, 0.0) + on * 1.1 * fl;
float q = 0.74 - 0.14 * on * min(fl, 1.0);
float wv = pulse * exp(-(a - tag * 1.25) * (a - tag * 1.25) / 0.02);
float ph = tw * log(a / 0.25) + tb * 0.16 + (top ? 0.0 : 1.3);
float E0 = 6.2831853 * sl / CNT, E1 = E0 + 6.2831853 / CNT * 1.06;
float aa = a * (1.0 + 0.05 * wv);
vec2 cj = on * 0.62 * pow(u, 1.5) * R * vec2(F.x, top ? F.y : -F.y);
float cph = cos(ph), sph = sin(ph);
vec2 e0 = vec2(aa * cos(E0), aa * q * sin(E0)), e1 = vec2(aa * cos(E1), aa * q * sin(E1));
vec2 p0 = vec2(e0.x * cph - e0.y * sph, e0.x * sph + e0.y * cph) + cj, p1 = vec2(e1.x * cph - e1.y * sph, e1.x * sph + e1.y * cph) + cj;
float yy = top ? 1.0 : -1.0;
vec2 sa = dGalQ(vec3(p0.x, yy, D + p0.y), o1), sb = dGalQ(vec3(p1.x, yy, D + p1.y), o2);
float gp = fract(sl / CNT * 2.0 + tb * 0.1 / (0.3 + a) + 0.5 * u);
float gap = step(0.035, gp);
float zz = D + p0.y;
float trc = dTrace(sa, 50.0);
float wd = ((j % 8) == 0 ? 0.8 : 0.46) * clamp(1.6 / max(zz, 0.3), 0.75, 2.0) * (1.0 + 2.2 * wv + 0.6 * trc) * clamp(Sc / 420.0, 1.0, 1.6);
float dm = clamp(pow(D / max(zz, 0.3), 1.2), 0.3, 1.0);
return dSeg(vec3(sa, 0.0), vec3(sb, 0.0), wd * gap * o1 * o2, vec3(0.93, 0.92, 0.9) * dm * (1.0 + 0.5 * trc), 0.0);
}
DP dGal(float t){ if (uGalOld > 0.5) return dBalance(t); return dGalaxy(t); }
vec2 cmul(vec2 a, vec2 b){ return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }
vec2 cdiv(vec2 a, vec2 b){ float d = dot(b, b) + 1e-12; return vec2(a.x * b.x + a.y * b.y, a.y * b.x - a.x * b.y) / d; }
vec2 kMob(int g, vec2 z){ vec4 r0 = uKm[g * 2], r1 = uKm[g * 2 + 1]; return cdiv(cmul(r0.xy, z) + r0.zw, cmul(r1.xy, z) + r1.zw); }
vec2 kPoint(){
uint h = uint(gI) * 2654435761U + 7U;
int prev = int((h >> 8) % 4U);
vec2 z = vec2(0.0);
for (int k = 0; k < 24; k++) {
h = h * 1664525U + 1013904223U;
int nx = (prev + 3 + int((h >> 16) % 3U)) % 4;
z = kMob(nx, z); prev = nx;
if (dot(z, z) > 1e8) z = normalize(z) * 1e4;
}
h = h * 1664525U + 1013904223U;
int na = int((h >> 12) % 9U);
for (int k = 0; k < 8; k++) if (k < na) z = kMob(0, z);
return z;
}
vec2 kFlow(vec2 z, float s){
vec2 p = uKf.xy, q = uKf.zw;
vec2 w = cdiv(z - p, z - q);
float lr = -s * uKl.x, la = -s * uKl.y;
w = cmul(w, exp(lr) * vec2(cos(la), sin(la)));
return cdiv(p - cmul(q, w), vec2(1.0, 0.0) - w);
}
vec3 kSphere(vec2 z){ vec2 Z = z / 1.6; float n2 = dot(Z, Z); return vec3(2.0 * Z.x, 2.0 * Z.y, n2 - 1.0) / (n2 + 1.0); }
DP dKPlane(float t){
vec2 c = uView * 0.5;
vec2 z = kPoint();
float Sk = min(uView.x, uView.y) * 0.3;
vec2 p = c + vec2(z.x, -z.y) * Sk;
vec2 fq = p - uFing.xy;
float lens = uFing.z * exp(-dot(fq, fq) / (2.0 * 150.0 * 150.0));
p = uFing.xy + fq * (1.0 + 1.6 * lens);
float trc = max(dTrace(dScr(vec3(p, 0.0)), 70.0), lens);
DP d = dDot(vec3(p, 0.0), vec2(0.9 * (1.0 + 1.4 * trc)), 1.0, vec3(0.92, 0.94, 1.0) * 0.08 * (1.0 + 3.5 * trc));
d.a = 0.0;
return d;
}
DP dKSphereOld(float t){
vec2 c = uView * 0.5;
vec2 z = kFlow(kPoint(), uKl.z);
vec3 P = kSphere(z);
float rx = 0.5 + uRot4.y * 0.6, ry = uRot4.x * 0.5;
P = vec3(P.x, P.y * cos(rx) - P.z * sin(rx), P.y * sin(rx) + P.z * cos(rx));
P = vec3(P.x * cos(ry) + P.z * sin(ry), P.y, -P.x * sin(ry) + P.z * cos(ry));
float Ss = min(uView.x, uView.y) * 0.42;
float dv = dsm(88.0, 91.0, t), zd = mix(1.0, 7.0, dv * dv);
float front = 0.5 + 0.5 * P.z;
vec3 col = mix(vec3(0.55, 0.65, 1.0) * 0.05, vec3(1.0, 0.96, 0.9) * 0.16, front) * mix(1.0, 0.6, dv);
vec3 Pk = vec3(c + P.xy * Ss * zd, clamp(P.z * Ss * zd + dv * 600.0, -1400.0, 1100.0));
float trc = dTrace(dScr(Pk), 60.0);
DP d = dDot(Pk, vec2(mix(0.8, 1.2, front) * (1.0 + 1.0 * trc)), 1.0, col * (1.0 + 2.2 * trc));
d.a = 0.0;
return d;
}
DP dKDive(float t){
vec2 C = uView * 0.5;
float Rm = length(uView) * 0.5, R0 = min(uView.x, uView.y) * 0.32;
vec2 zk = kPoint(), w = cdiv(zk - uKf.xy, zk - uKf.zw);
float Lr = max(-uKl.x, 0.02), La = -uKl.y;
float S = uKl.z;
float mL = 1.15, hz = hsh(uint(gI) * 17U + 3U);
float cyc = S * mL + hz, k = floor(cyc), a = fract(cyc), Sb = (k - hz) / mL;
float rt = Rm * pow(max(hsh(uint(gI) * 7U + uint(k + 4096.0) * 131U), 1e-3), 0.7);
float lw = log(max(length(w), 1e-30));
float n = ceil((lw + Lr * Sb + log(R0 / rt)) / Lr);
float e = S - n, lrad = lw + Lr * e, ang = atan(w.y, w.x) + La * e + uRot4.x * 0.35;
float r = exp(lrad) * R0;
vec2 P = C + r * vec2(cos(ang), -sin(ang));
float fade = smoothstep(0.0, 0.14, a) * (1.0 - smoothstep(0.86, 1.0, a));
bool off = r > Rm + 30.0 || r < 0.3;
float trc = dTrace(dScr(vec3(P, 0.0)), 70.0);
float dep = smoothstep(0.0, 0.3 * Rm, r);
vec3 col = mix(vec3(0.62, 0.7, 1.0), vec3(1.0, 0.95, 0.86), dep) * (0.2 + 0.3 * dep) * (1.0 + 1.6 * trc) * dsm(76.0, 76.35, t);
float ds = mix(0.45, 0.9, dep) * fade * (off ? 0.0 : 1.0);
DP d = dDot(vec3(P, 0.0), vec2(ds), 1.0, col);
d.a = 0.0;
return d;
}
DP dKSphere(float t){
if (uKOld > 1.5) {
if (t < 90.9) { DP z0 = dDot(vec3(-4000.0, -4000.0, 0.0), vec2(0.0), 1.0, vec3(0.0)); z0.a = 0.0; return z0; }
DP ln = dLine(); ln.hs = vec2(0.0); ln.col = vec3(0.0); ln.a = 0.0; return ln;
}
if (uKOld < 0.5) return dKDive(t);
float Rs = max(uView.x, uView.y) * 0.75;
vec2 C = uView * vec2(0.95, 1.0);
bool surf = dvA1 < 0.5;
vec2 z; float fade = 1.0;
if (surf) {
float life = 2.0, cyc = uTime / life + hsh(uint(gI) * 17U + 3U), k = floor(cyc), a = fract(cyc);
float y = 1.0 - 2.0 * hsh(uint(gI) * 7U + uint(k) * 101U), rr = sqrt(max(1.0 - y * y, 0.0)), ph = 6.2831853 * hsh(uint(gI) * 11U + uint(k) * 59U);
vec3 S = vec3(rr * cos(ph), rr * sin(ph), y);
z = 1.6 * S.xy / max(1.0 - S.z, 1e-3);
z = kFlow(z, a * 0.35);
fade = smoothstep(0.0, 0.15, a) * (1.0 - smoothstep(0.8, 1.0, a));
} else z = kFlow(kPoint(), uKl.z);
vec3 P = kSphere(z), P1 = kSphere(kFlow(z, 0.025));
vec3 Ps = kSphere(uKf.xy), T = normalize(vec3(-0.42, 0.48, 0.77));
vec3 ax = cross(Ps, T); float sa = length(ax), ca = dot(Ps, T);
if (sa > 1e-4) { ax /= sa; P = P * ca + cross(ax, P) * sa + ax * dot(ax, P) * (1.0 - ca); P1 = P1 * ca + cross(ax, P1) * sa + ax * dot(ax, P1) * (1.0 - ca); }
float sp = uRot4.x * 0.35;
P = P * cos(sp) + cross(T, P) * sin(sp) + T * dot(T, P) * (1.0 - cos(sp));
P1 = P1 * cos(sp) + cross(T, P1) * sin(sp) + T * dot(T, P1) * (1.0 - cos(sp));
float zd = exp(0.12 * max(t - 79.0, 0.0) + 0.25 * dsm(88.0, 91.0, t));
vec2 sk = C + T.xy * vec2(1.0, -1.0) * Rs;
vec2 xy = sk + (C + vec2(P.x, -P.y) * Rs - sk) * zd, xy1 = sk + (C + vec2(P1.x, -P1.y) * Rs - sk) * zd;
vec3 Pk = vec3(xy, P.z * Rs * 0.5), Pk1 = vec3(xy1, P1.z * Rs * 0.5);
float front = P.z;
float vis = smoothstep(-0.05, 0.1, front) * fade;
float trc = dTrace(dScr(Pk), 70.0);
float lit = max(dot(P, normalize(vec3(-0.5, 0.55, 0.67))), 0.0);
vec2 dv = Pk1.xy - Pk.xy; float L = length(dv);
vec2 dir = L > 1e-4 ? dv / L : vec2(1.0, 0.0);
float hl = surf ? clamp(L * 2.2, 1.0, 15.0) : clamp(L * 0.5, 0.6, 3.5);
vec3 col; float wd;
if (surf) { col = vec3(0.93, 0.89, 0.8) * (0.14 + 0.75 * lit * lit) * vis * (1.0 + 0.8 * trc); wd = 0.5 + 0.35 * lit; }
else { col = mix(vec3(0.7, 0.76, 1.0) * 0.3, vec3(1.0, 0.95, 0.86) * 0.6, max(front, 0.0)) * 0.55 * vis * (1.0 + 1.2 * trc) * mix(0.3, 1.0, dsm(77.6, 79.2, t)); wd = mix(0.45, 0.7, max(front, 0.0)); }
DP d = dSeg(vec3(Pk.xy - dir * hl, Pk.z), vec3(Pk.xy + dir * hl, Pk.z), wd * step(0.01, vis), col, 0.0);
return d;
}
vec4 gkT(int j){ return texelFetch(uGask, ivec2(j % 1024, j / 1024), 0); }
float gkRank = 0.0;
const vec2 GKP = vec2(-0.894427191, 4.788854382), GKQ = vec2(0.894427191, 1.211145618);
const float GKLN = 5.774542;
vec2 gcm(vec2 a, vec2 b){ return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }
vec2 gcd(vec2 a, vec2 b){ return vec2(a.x * b.x + a.y * b.y, a.y * b.x - a.x * b.y) / max(dot(b, b), 1e-30); }
vec2 gcj(vec2 a){ return vec2(a.x, -a.y); }
void gkPush(vec2 na, vec2 nb, vec2 nc, vec2 nd, bool e, inout vec4 M0, inout vec4 M1, inout bool f){
vec2 a = M0.xy, b = M0.zw, c = M1.xy, d = M1.zw;
if (e) { a = gcj(a); b = gcj(b); c = gcj(c); d = gcj(d); }
M0 = vec4(gcm(na, a) + gcm(nb, c), gcm(na, b) + gcm(nb, d));
M1 = vec4(gcm(nc, a) + gcm(nd, c), gcm(nc, b) + gcm(nd, d));
f = f != e;
}
vec2 gkInv(vec4 M0, vec4 M1, bool f, vec2 u){ vec2 z = gcd(gcm(M1.zw, u) - M0.zw, M0.xy - gcm(M1.xy, u)); return f ? gcj(z) : z; }
vec2 gkScr(vec2 w, float Z, vec2 ro){ vec2 zt = gcm(gcd(w - GKP, w - GKQ), ro) * Z; return uView * 0.5 + vec2(zt.x, -zt.y); }
vec2 gkW(vec2 s, float Z, vec2 ro){ vec2 zt = gcd(vec2(s.x - uView.x * 0.5, uView.y * 0.5 - s.y) / Z, ro); return gcd(GKP - gcm(zt, GKQ), vec2(1.0, 0.0) - zt); }
float gkHole(vec2 s, float Z, vec2 ro, float hA, out vec2 nf, out vec2 nrm, out vec2 S0, out vec2 tg, out float Ln, out vec4 M0, out vec4 M1, out bool f){
vec2 w = gkW(s, Z, ro);
float lf = max(uGkF.x, 0.0), lt = max(uGkF.y, 0.0), lv = 0.0;
vec2 wf = gkW(uFing.xy, Z, ro), wt = gkW(uGkF.zw, Z, ro);
M0 = vec4(1.0, 0.0, 0.0, 0.0); M1 = vec4(0.0, 0.0, 1.0, 0.0); f = false; int kind = 2;
for (int i = 0; i < 38; i++) {
if (abs(w.x) > 1.0) {
float sg = w.x < 0.0 ? -1.0 : 1.0;
bool cf = lf - lv > 0.0 && wf.x * sg > 1.0, ct = lt - lv > 0.0 && wt.x * sg > 1.0;
float hl = fract(hA * (3.7 + 5.3 * lv));
if ((cf || ct) && hl < 0.7 * clamp(max(cf ? lf : 0.0, ct ? lt : 0.0) - lv, 0.0, 1.0)) {
w.x = 2.0 * sg - w.x; wf.x = 2.0 * sg - wf.x; wt.x = 2.0 * sg - wt.x;
gkPush(vec2(-1.0, 0.0), vec2(2.0 * sg, 0.0), vec2(0.0), vec2(1.0, 0.0), true, M0, M1, f);
if (!cf) lf = 0.0; if (!ct) lt = 0.0; lv += 1.0; continue;
}
kind = 1; break;
}
float n = floor((w.y + 1.0) * 0.5);
if (n != 0.0) { w.y -= 2.0 * n; wf.y -= 2.0 * n; wt.y -= 2.0 * n; gkPush(vec2(1.0, 0.0), vec2(0.0, -2.0 * n), vec2(0.0), vec2(1.0, 0.0), false, M0, M1, f); }
if (w.x < 0.0) { w.x = -w.x; wf.x = -wf.x; wt.x = -wt.x; gkPush(vec2(-1.0, 0.0), vec2(0.0), vec2(0.0), vec2(1.0, 0.0), true, M0, M1, f); }
if (w.y < 0.0) { w.y = -w.y; wf.y = -wf.y; wt.y = -wt.y; gkPush(vec2(1.0, 0.0), vec2(0.0), vec2(0.0), vec2(1.0, 0.0), true, M0, M1, f); }
vec2 dv = w - vec2(1.0); float r2 = dot(dv, dv);
if (r2 < 1.0) {
w = vec2(1.0) + dv / r2;
vec2 df = wf - vec2(1.0), dt2 = wt - vec2(1.0); wf = vec2(1.0) + df / max(dot(df, df), 1e-12); wt = vec2(1.0) + dt2 / max(dot(dt2, dt2), 1e-12);
gkPush(vec2(1.0, 1.0), vec2(-1.0, 0.0), vec2(1.0, 0.0), vec2(-1.0, 1.0), true, M0, M1, f); continue;
}
{
bool cf = lf - lv > 0.0 && dot(wf, wf) < 1.0, ct = lt - lv > 0.0 && dot(wt, wt) < 1.0;
float hl = fract(hA * (3.7 + 5.3 * lv));
if ((cf || ct) && hl < 0.7 * clamp(max(cf ? lf : 0.0, ct ? lt : 0.0) - lv, 0.0, 1.0)) {
w = w / max(dot(w, w), 1e-12); wf = wf / max(dot(wf, wf), 1e-12); wt = wt / max(dot(wt, wt), 1e-12);
gkPush(vec2(0.0), vec2(1.0, 0.0), vec2(1.0, 0.0), vec2(0.0), true, M0, M1, f);
if (!cf) lf = 0.0; if (!ct) lt = 0.0; lv += 1.0; continue;
}
}
kind = 0; break;
}
if (kind == 2) { nf = w; nrm = vec2(1.0, 0.0); S0 = s; tg = vec2(1.0, 0.0); Ln = 1.0; return -1.0; }
float th = atan(w.y, w.x), sg = w.x < 0.0 ? -1.0 : 1.0;
nf = kind == 0 ? vec2(cos(th), sin(th)) : vec2(sg, w.y);
nrm = kind == 0 ? -nf : vec2(sg, 0.0);
vec2 qa = kind == 0 ? vec2(cos(th - 0.3), sin(th - 0.3)) : nf - vec2(0.0, 0.5), qb = kind == 0 ? vec2(cos(th + 0.3), sin(th + 0.3)) : nf + vec2(0.0, 0.5);
S0 = gkScr(gkInv(M0, M1, f, nf), Z, ro);
vec2 Sa = gkScr(gkInv(M0, M1, f, qa), Z, ro), Sb = gkScr(gkInv(M0, M1, f, qb), Z, ro);
float la = length(Sa - S0), lb = length(Sb - S0), lc = length(Sb - Sa);
float ar = abs((Sa.x - S0.x) * (Sb.y - S0.y) - (Sa.y - S0.y) * (Sb.x - S0.x));
tg = Sb - Sa; tg = dot(tg, tg) > 1e-8 ? normalize(tg) : vec2(1.0, 0.0);
Ln = length(gkScr(gkInv(M0, M1, f, nf + nrm * 0.01), Z, ro) - S0) / 0.01;
return ar > 1e-6 ? la * lb * lc / (2.0 * ar) : 1e5;
}
DP dGaskDive(float t){
float Z = min(uView.x, uView.y) / 0.62 * exp(GKLN * uGaskN.z);
float ang = uView.x > uView.y ? 1.5708 : 0.0;
vec2 ro = vec2(cos(ang), sin(ang));
float hz = hsh(uint(gI) * 13U + 5U), mG = 2.9;
float cyc = uGaskN.y * mG + hz, k = floor(cyc), a = fract(cyc);
float grow = exp(GKLN * (uGaskN.y - (k - hz) / mG));
vec2 nf, nrm, S0, tg; float Ln, Rs = -1.0; vec4 M0, M1; bool f;
for (int tr = 0; tr < 3; tr++) {
vec2 sb = (vec2(hsh(uint(gI) * 7U + uint(k) * 131U + uint(tr) * 977U), hsh(uint(gI) * 11U + uint(k) * 197U + uint(tr) * 613U)) * 1.1 - 0.05) * uView;
vec2 s = uView * 0.5 + (sb - uView * 0.5) * grow;
Rs = gkHole(s, Z, ro, hsh(uint(gI) * 53U + uint(k) * 3U), nf, nrm, S0, tg, Ln, M0, M1, f);
float Rb = Rs / grow;
if (Rs > 0.0 && hsh(uint(gI) * 23U + uint(k) * 31U + uint(tr) * 7U) < min(1.0, 28.0 / max(Rb, 1.0))) break;
}
#ifdef TY_FORM
if (uTyGk.x > 0.5 && Rs > 13.0 && Rs < 5.0 * max(uView.x, uView.y)) {
vec2 Sin = gkScr(gkInv(M0, M1, f, nf + nrm * 0.01), Z, ro);
vec2 Cs = S0 + normalize(Sin - S0 + 1e-6) * Rs;
float tier = floor(uTyGk.z * (log(Rs / 100.0) / GKLN - uGaskN.y));
int ci = int(mod(-tier, uTyGk.y));
bool giant = Rs > 0.55 * min(uView.x, uView.y);
vec2 fq = Cs - uFing.xy;
float fk = uFing.z * exp(-dot(fq, fq) / (2.0 * 140.0 * 140.0));
if (hsh(uint(gI) * 37U + uint(k) * 3U) > max(giant ? uTyGk2.y : uTyGk.w, fk)) {
vec3 g = tyPt(int(uTyI.y) + ci * 2048 + int(hsh(uint(gI) * 41U + uint(k) * 5U) * 2048.0));
float em = uTyGk2.x * Rs;
vec2 gp = g.xy + (vec2(hsh(uint(gI) * 43U + uint(k) * 11U), hsh(uint(gI) * 47U + uint(k) * 13U)) - 0.5) * min(0.007, 1.2 / em);
float an = uTyGk2.z + (mod(tier, 3.0) - 1.0) * uTyGk2.w, co = cos(an), si = sin(an);
vec2 Pt = Cs + em * vec2(co * gp.x - si * gp.y, si * gp.x + co * gp.y);
float fadeT = smoothstep(0.0, 0.12, a) * (1.0 - smoothstep(0.85, 1.0, a));
gkRank = clamp(1.0 - log(max(Rs, 1.0)) / log(500.0), 0.0, 1.0);
bool offT = Pt.x < -20.0 || Pt.y < -20.0 || Pt.x > uView.x + 20.0 || Pt.y > uView.y + 20.0;
return dDot(vec3(offT ? uView * 0.5 : Pt, 0.0), vec2(offT ? 0.0 : clamp(0.62 + Rs * 0.006, 0.62, 1.2) * fadeT), 1.0, D_PAPER);
}
}
#endif
float band = min(0.03 * Rs, 0.022 * min(uView.x, uView.y)) * step(2.5, Rs);
float u = pow(hsh(uint(gI) * 29U + uint(k) * 7U), 2.4);
vec2 P = gkScr(gkInv(M0, M1, f, nf + nrm * (band * u / max(Ln, 1e-3))), Z, ro);
float fade = smoothstep(0.0, 0.12, a) * (1.0 - smoothstep(0.85, 1.0, a));
gkRank = clamp(1.0 - log(max(Rs, 1.0)) / log(500.0), 0.0, 1.0);
bool off = Rs < 1.5 || P.x < -40.0 || P.y < -40.0 || P.x > uView.x + 40.0 || P.y > uView.y + 40.0;
if (off) { DP d = dDot(vec3(uView * 0.5, 0.0), vec2(0.0), 0.0, D_PAPER); return d; }
float ds = clamp(0.5 + Rs * 0.004, 0.5, 1.25) * fade;
return dDot(vec3(P, 0.0), vec2(ds), 1.0, D_PAPER);
}
DP dGask(float t){
if (uGaskN.x < -0.5) return dGaskDive(t);
int nr = int(uGaskN.x), tot = int(uGaskN.y);
if (nr < 1 || tot < 1) { DP d = dDot(vec3(uView * 0.5, 0.0), vec2(0.0), 1.0, D_PAPER); return d; }
int k = gI % tot;
gkRank = float(k) / float(tot);
int lo = 0, hi = nr - 1;
for (int it = 0; it < 16; it++) { if (lo >= hi) break; int mid = (lo + hi + 1) / 2; if (int(gkT(mid * 2 + 1).z + 0.5) <= k) lo = mid; else hi = mid - 1; }
vec4 A = gkT(lo * 2), B = gkT(lo * 2 + 1);
vec2 c = A.xy; float r = A.z, hw = abs(A.w);
vec3 col = A.w < 0.0 ? vec3(0.34) : D_PAPER;
float z = A.w < 0.0 ? -60.0 : 0.0;
float sg = float(k) - B.z;
float eN = floor(B.w / 10000.0 + 1e-3);
vec2 p; float ds = 0.72;
if (B.y == 0.0) { p = c; ds = max(hw, 0.6); }
else {
float u1 = hsh(uint(gI) * 3U + 1U), u2 = hsh(uint(gI) * 5U + 2U);
bool thick = hw > 1.2;
float ang, rad;
if (sg < eN) {
float side = thick ? mod(sg, 2.0) : 0.0;
float idx = thick ? floor(sg * 0.5) : sg;
float nE = thick ? ceil(eN * 0.5) : eN;
ang = B.x + B.y * (idx + 0.5 + (u1 - 0.5) * 0.5) / nE;
rad = (thick ? (side < 0.5 ? r - hw + 0.4 : r + hw - 0.4) : r) + (u2 - 0.5) * 0.5;
} else {
ang = B.x + B.y * u1;
float ri = max(r - hw, 0.0), ro = r + hw;
float ub = 0.5 + 0.5 * sign(u2 - 0.5) * pow(abs(2.0 * u2 - 1.0), 0.55);
rad = sqrt(mix(ri * ri, ro * ro, ub));
}
p = c + rad * vec2(cos(ang), sin(ang));
}
vec2 f0 = p - uFing.xy;
p = uFing.xy + f0 * (1.0 + 1.6 * uFing.z * exp(-dot(f0, f0) / (2.0 * 150.0 * 150.0)));
float trc = dTrace(p, 60.0);
DP d = dDot(vec3(p, z), vec2(ds * (1.0 + 0.8 * trc)), 1.0, col);
return d;
}
vec3 dObjT(vec3 p, float hn, float th4, out float pr){
float ex = uObjM.y;
float L = floor(clamp(hn, 0.0, 0.999) * 7.0) - 3.0;
float tw = L * 0.16 * ex;
p = vec3(p.x * cos(tw) + p.z * sin(tw), p.y + L * 0.14 * ex, -p.x * sin(tw) + p.z * cos(tw));
p.xz *= 1.0 + 0.08 * ex * abs(L);
float ya = uObjM.z, pi = uObjM.w;
p = vec3(p.x * cos(ya) + p.z * sin(ya), p.y, -p.x * sin(ya) + p.z * cos(ya));
p = vec3(p.x, p.y * cos(pi) - p.z * sin(pi), p.y * sin(pi) + p.z * cos(pi));
float cx = cos(th4), sx = sin(th4);
float w4 = p.x * sx; p.x = p.x * cx;
pr = 2.6 / (2.6 - w4);
return p;
}
vec3 dObjR(vec3 n, float hn){
float tw = (floor(clamp(hn, 0.0, 0.999) * 7.0) - 3.0) * 0.16 * uObjM.y, ya = uObjM.z, pi = uObjM.w;
n = vec3(n.x * cos(tw) + n.z * sin(tw), n.y, -n.x * sin(tw) + n.z * cos(tw));
n = vec3(n.x * cos(ya) + n.z * sin(ya), n.y, -n.x * sin(ya) + n.z * cos(ya));
return vec3(n.x, n.y * cos(pi) - n.z * sin(pi), n.y * sin(pi) + n.z * cos(pi));
}
vec3 dObjS(vec3 p, float pr, float sc){
float k = 6.0 / (6.0 - p.z) * pr;
return vec3(uView * 0.5 + vec2(p.x, -p.y) * sc * k, p.z * sc);
}
vec3 dObjMv(vec3 a, vec3 b, float e, float hs){
vec3 q = mix(a, b, e);
float s = sin(3.14159 * e), sw = s * (1.1 + 0.9 * hs) * (hs > 0.5 ? 1.0 : -1.0);
q = vec3(q.x * cos(sw) + q.z * sin(sw), q.y + s * 0.08, -q.x * sin(sw) + q.z * cos(sw));
q.xz *= 1.0 + 0.35 * s;
return q;
}
DP dObjOld(float t, float kt, float th4){
int NG = ${tt} * NVi - 4096;
int j = int(float(gI) * float(${tt} * NVi) / float(NG)); int ju = j / NVi, jv = j - ju * NVi;
vec4 E0 = texelFetch(uObjE0, ivec2(ju, jv), 0), E1 = texelFetch(uObjE1, ivec2(ju, jv), 0), E2 = texelFetch(uObjE2, ivec2(ju, jv), 0);
vec3 a0 = E0.xyz, a1 = vec3(E0.w, E1.x, E1.y), b0 = vec3(E1.z, E1.w, E2.x), b1 = vec3(E2.y, E2.z, E2.w);
float hs = hsh(uint(gI) * 41U + 3U);
float span = max(uWrap.y - uWrap.x, 0.2);
float pr0, pr1;
if (dvA1 < 0.26) {
vec3 p = texelFetch(uObjP, ivec2(ju, jv), 0).xyz;
float hn = clamp((p.y - uWrap.x) / span, 0.0, 1.0);
p = dObjT(p, hn, th4, pr0);
float key = 0.85 * float(j) / float(${tt} * NVi) + 0.1 * hs;
return dDot(dObjS(p, pr0, uObjM3.x), vec2(2.5 * uObjM2.x * step(key + 0.05, uObjM2.w)), 1.0, D_INK);
}
float spA = max(-2.0 * uObjM2.y, 0.2), spB = max(-2.0 * uObjM2.z, 0.2);
vec3 ma = (a0 + a1) * 0.5, mb = (b0 + b1) * 0.5;
float pr9; vec3 sA9 = dObjS(dObjT(ma, clamp((ma.y - uObjM2.y) / spA, 0.0, 1.0), th4, pr9), pr9, uObjM3.x);
float wd = length(sA9.xy - uObjM3.zw) / max(uView.x, uView.y);
float nz = 0.5 + 0.25 * sin(ma.x * 7.1 + ma.y * 3.3) + 0.25 * sin(ma.z * 6.3 - ma.y * 5.7 + 1.3);
float st = 0.55 * smoothstep(0.0, 0.62, wd) + 0.1 * nz + 0.05 * hsh(uint(gI) * 29U + 7U);
float m = clamp((uObjM.x - st) / 0.3, 0.0, 1.0);
m = m * m * (3.0 - 2.0 * m);
float fl = sin(3.14159265 * m);
float sh = 1.0 - smoothstep(0.0, 0.3, m) * (1.0 - smoothstep(0.7, 1.0, m));
vec3 c = mix(ma, mb, m);
float ang = 1.25 * fl, ca = cos(ang), sa = sin(ang);
c.xz = mat2(ca, -sa, sa, ca) * c.xz * (1.0 + 0.28 * fl);
c.y += 0.06 * fl * (hs - 0.5) * (spA + spB);
vec3 hd = mix(a1 - a0, b1 - b0, m) * 0.5 * sh;
float base = mix(uObjM2.y, uObjM2.z, m), sp = mix(spA, spB, m);
float hn = clamp((c.y - base) / sp, 0.0, 1.0);
vec3 p0 = dObjT(c - hd, hn, th4, pr0), p1 = dObjT(c + hd, hn, th4, pr1);
float sc = mix(uObjM3.x, uObjM3.y, m);
float fr = smoothstep(-0.55, 0.45, (p0.z + p1.z) * 0.5);
vec3 cl = D_PAPER * (0.78 + 0.22 * dvA1) * mix(0.22, 1.0, fr);
vec3 s0 = dObjS(p0, pr0, sc) + vec3(0.0, 0.0, 4.0), s1 = dObjS(p1, pr1, sc) + vec3(0.0, 0.0, 4.0);
float key = 0.85 * clamp((ma.y - uObjM2.y) / spA, 0.0, 1.0) + 0.1 * hs;
float dk = max(clamp((uObjM2.w - key) / 0.06, 0.0, 1.0), step(0.001, m));
if (sh < 0.12) return dDot((s0 + s1) * 0.5, vec2(mix(0.7, 0.85, fl)), 1.0, cl * (0.45 + 0.3 * fr));
s1 = mix(s0, s1, dk);
return dSeg(s0, s1, mix(mix(0.35, 0.6, fr), 0.85, 1.0 - sh) * step(0.001, dk), cl * (1.0 + 1.2 * (1.0 - dk) * step(0.001, dk)), 1.0);
}
vec3 dObjS2(vec3 p, float pr, float sc){
float k = 6.0 / (6.0 - p.z) * pr;
float cr = cos(uCarV.x), sr = sin(uCarV.x);
vec2 q = vec2(p.x * cr - p.y * sr, p.x * sr + p.y * cr);
return vec3(uView * 0.5 + uCarV.yz + vec2(q.x, -q.y) * sc * k, p.z * uCarV.w);
}
vec2 dCarFin(vec3 s){
float zz = s.z * smoothstep(0.0, 1.4, uPart > 0.5 ? uPartT + float(uPart > 1.5) * 9.0 : 0.0);
vec2 ctr = uView * 0.5;
return ctr + uCam + (s.xy - ctr - uCam) * 1500.0 / (1500.0 - zz);
}
DP dObjPat(float t, float kt, float th4){
int NG = ${tt} * NVi - 4096;
int j = int(float(gI) * float(${tt} * NVi) / float(NG)); int ju = j / NVi, jv = j - ju * NVi;
int cls = gI & 3;
bool mor = uObjM.x > 0.0;
bool isB = mor && cls >= 2;
bool isE = uCarE.y > 0.5 && (cls & 1) == 1;
float base = isB ? uObjM2.z : uObjM2.y, sc = isB ? uObjM3.y : uObjM3.x;
float span = max(-2.0 * base, 0.2);
vec3 p; vec3 n = vec3(0.0, 0.0, 1.0); vec3 hd = vec3(0.0);
if (isE) {
vec4 E0 = texelFetch(uObjE0, ivec2(ju, jv), 0), E1 = texelFetch(uObjE1, ivec2(ju, jv), 0), E2 = texelFetch(uObjE2, ivec2(ju, jv), 0);
vec3 e0 = isB ? vec3(E1.z, E1.w, E2.x) : E0.xyz, e1 = isB ? vec3(E2.y, E2.z, E2.w) : vec3(E0.w, E1.x, E1.y);
p = (e0 + e1) * 0.5; hd = (e1 - e0) * 0.5;
} else if (isB) {
vec4 Bq = texelFetch(uObjB, ivec2(ju, jv), 0);
p = Bq.xyz;
float a1 = floor(Bq.w / 4096.0), a2 = Bq.w - a1 * 4096.0;
a1 = a1 / 2047.0 * 3.14159265; a2 = a2 / 4095.0 * 6.2831853 - 3.14159265;
n = vec3(sin(a1) * cos(a2), cos(a1), sin(a1) * sin(a2));
} else { p = texelFetch(uObjP, ivec2(ju, jv), 0).xyz; n = texelFetch(uObjN, ivec2(ju, jv), 0).xyz; }
float hn = clamp((p.y - base) / span, 0.0, 1.0);
float e4 = th4 / 3.14159265;
float si = floor(hn * 8.999) / 9.0;
float s4 = clamp((e4 - (8.0 / 9.0 - si) * 0.62) / 0.38, 0.0, 1.0);
float th = 3.14159265 * s4 * s4 * (3.0 - 2.0 * s4);
float pr;
vec3 q = dObjT(p, hn, th, pr);
vec3 s = dObjS2(q, pr, sc);
vec2 fin = dCarFin(s);
float vis = 1.0;
if (mor) { float d = abs(dot(fin - uCarW.xy, vec2(0.4695, 0.8829))); if (isB ? d > uCarW.z : d < uCarW.z) vis = 0.0; }
if (fin.x < -60.0 || fin.y < -60.0 || fin.x > uView.x + 60.0 || fin.y > uView.y + 60.0) vis = 0.0;
gCarLow = 1.0;
float zb = clamp(0.5 + q.z * 0.35, 0.02, 0.98);
if (isE) {
float pr0, pr1;
vec3 q0 = dObjT(p - hd * 1.25, hn, th, pr0), q1 = dObjT(p + hd * 1.25, hn, th, pr1);
vec3 s0 = dObjS2(q0, pr0, sc) + vec3(0.0, 0.0, 0.03 * uCarV.w), s1 = dObjS2(q1, pr1, sc) + vec3(0.0, 0.0, 0.03 * uCarV.w);
return dSeg(s0, s1, 0.55 * uCarE.x * vis * uCarE.y, vec3(0.0, 0.6, zb), 1.0);
}
vec3 nn = dObjR(n, hn); nn.x *= cos(th);
float cr = cos(uCarV.x), sr = sin(uCarV.x);
nn = normalize(vec3(nn.x * cr - nn.y * sr, -(nn.x * sr + nn.y * cr), nn.z) + vec3(0.0, 0.0, 1e-4));
if (nn.z < -0.25) vis = 0.0;
if (nn.z < 0.0) nn = -nn;
vec3 Lp = vec3(uCarL.xy - fin, uCarL.z - q.z * sc);
vec3 L = normalize(Lp);
float dif = max(dot(nn, L), 0.0);
float at = 1.0 / (1.0 + dot(Lp.xy, Lp.xy) / (uCarL.w * uCarL.w));
float sky = 0.5 - 0.5 * nn.y;
float lum = clamp(uCarS.z * (0.35 + 1.3 * sky * sky) + (1.0 - uCarS.z) * dif * at * uCarS.w, 0.0, 1.0);
float k = 6.0 / (6.0 - q.z) * pr;
return dDot(s, vec2((isB ? uCarS.y : uCarS.x) * (mor && uCarE.y > 0.5 ? 1.4 : 1.0) * sc * k * vis), 0.0, vec3(lum, 1.0, zb));
}
vec3 dObjS3(vec3 p, float pr, float sc){
float k = 6.0 / (6.0 - p.z) * pr;
float cr = cos(uCarV.x), sr = sin(uCarV.x);
vec2 q = vec2(p.x * cr - p.y * sr, p.x * sr + p.y * cr);
return vec3(uView * 0.5 + uCarV.yz + vec2(q.x, -q.y) * sc * k, p.z * sc * uLn2.z);
}
float lnTh(float hn, float th4){
float e4 = th4 / 3.14159265;
float si = floor(clamp(hn, 0.0, 1.0) * 8.999) / 9.0;
float s4 = clamp((e4 - (8.0 / 9.0 - si) * 0.62) / 0.38, 0.0, 1.0);
return 3.14159265 * s4 * s4 * (3.0 - 2.0 * s4);
}
float lnWave(vec2 s){ return 0.6 * clamp(length(s - uObjM3.zw) / uLn.w, 0.0, 1.0); }
DP dObjLn(float t, float kt, float th4){
int NT = ${tt} * NVi, NG = NT - 4096;
int j = int(float(gI) * float(NT) / float(NG)); int ju = j / NVi, jv = j - ju * NVi;
int jp = int(float(max(gI - 1, 0)) * float(NT) / float(NG));
bool isE = gI == 0 || (uint(j) * 40000U) / uint(NT) != (uint(jp) * 40000U) / uint(NT);
float spA = max(-2.0 * uObjM2.y, 0.2), spB = max(-2.0 * uObjM2.z, 0.2);
float mor = uObjM.x;
float cr = cos(uCarV.x), sr = sin(uCarV.x);
if (!isE) {
vec3 p = texelFetch(uObjP, ivec2(ju, jv), 0).xyz; vec4 Nq = texelFetch(uObjN, ivec2(ju, jv), 0);
vec3 n = Nq.xyz; float rk = abs(Nq.w); bool two = Nq.w < 0.0;
float base = uObjM2.y, sp = spA, sc = uObjM3.x, R = uLn2.x;
if (mor > 0.0) {
float hA = clamp((p.y - base) / sp, 0.0, 1.0), prA; vec3 sA = dObjS3(dObjT(p, hA, lnTh(hA, th4), prA), prA, sc);
vec4 Bq = texelFetch(uObjB, ivec2(ju, jv), 0);
float hB = clamp((Bq.y - uObjM2.z) / spB, 0.0, 1.0), prB; vec3 sB = dObjS3(dObjT(Bq.xyz, hB, lnTh(hB, th4), prB), prB, uObjM3.y);
bool odd = (j & 1) == 1;
R *= 1.42;
if (mor > lnWave(sB.xy) + 0.1 && (odd || mor > lnWave(sA.xy) + 0.1)) {
float rq = floor(Bq.w / 1048576.0), rem = Bq.w - rq * 1048576.0, a1 = floor(rem / 1024.0), a2 = rem - a1 * 1024.0;
a1 = a1 / 1023.0 * 3.14159265; a2 = a2 / 1023.0 * 6.2831853 - 3.14159265;
n = vec3(sin(a1) * cos(a2), cos(a1), sin(a1) * sin(a2)); two = rq >= 8.0; rk = 0.7 + 0.3 * (rq - (two ? 8.0 : 0.0)) / 7.0;
p = Bq.xyz; base = uObjM2.z; sp = spB; sc = uObjM3.y; R = uLn2.y * 1.42;
} else if (odd || mor > lnWave(sA.xy) + 0.1) return dDot(sA, vec2(0.0), 1.0, D_INK);
}
float hn = clamp((p.y - base) / sp, 0.0, 1.0), th = lnTh(hn, th4), pr;
vec3 q = dObjT(p, hn, th, pr);
vec3 s = dObjS3(q, pr, sc);
vec3 nn = dObjR(n, hn);
float c4 = cos(th);
nn = normalize(vec3(nn.x * (c4 < 0.0 ? -1.0 : 1.0), nn.y * abs(c4), nn.z * abs(c4)) + vec3(1e-4, 0.0, 0.0));
vec2 g = vec2(nn.x * cr - nn.y * sr, -(nn.x * sr + nn.y * cr)); float gn = length(g);
vec2 td = gn > 1e-3 ? vec2(-g.y, g.x) / gn : vec2(1.0, 0.0);
float Rp = R * max(rk, 0.3) * sc * 6.0 / (6.0 - q.z) * pr;
return dSeg(s - vec3(td * Rp, 0.0), s + vec3(td * Rp, 0.0), max(Rp * abs(nn.z), 0.55), D_INK, 1.0);
}
vec4 E0 = texelFetch(uObjE0, ivec2(ju, jv), 0), E1 = texelFetch(uObjE1, ivec2(ju, jv), 0), E2 = texelFetch(uObjE2, ivec2(ju, jv), 0);
vec3 e0 = E0.xyz, e1 = vec3(E0.w, E1.x, E1.y);
vec2 EA = texelFetch(uObjEA, ivec2(ju, jv), 0).xy;
float hs = hsh(uint(gI) * 41U + 3U);
float at = EA.x, base = uObjM2.y, sp = spA, sc = uObjM3.x, R = uLn2.x, len = 1.0;
if (mor > 0.0) {
vec3 b0 = vec3(E1.z, E1.w, E2.x), b1 = vec3(E2.y, E2.z, E2.w), ma = (e0 + e1) * 0.5, mb = (b0 + b1) * 0.5;
float hA = clamp((ma.y - base) / sp, 0.0, 1.0), prA; vec3 sA = dObjS3(dObjT(ma, hA, lnTh(hA, th4), prA), prA, sc);
float hB = clamp((mb.y - uObjM2.z) / spB, 0.0, 1.0), prB; vec3 sB = dObjS3(dObjT(mb, hB, lnTh(hB, th4), prB), prB, uObjM3.y);
float tA = lnWave(sA.xy) + 0.05 * hs;
float mA = clamp((mor - tA) / 0.15, 0.0, 1.0);
float mB = clamp((mor - max(tA + 0.15, lnWave(sB.xy) + 0.15 + 0.05 * hs)) / 0.12, 0.0, 1.0);
if (mB > 0.0) { e0 = b0; e1 = b1; at = EA.y; base = uObjM2.z; sp = spB; sc = uObjM3.y; R = uLn2.y; len = mB; }
else len = 1.0 - mA;
}
vec3 md = (e0 + e1) * 0.5;
float hn = clamp((md.y - base) / sp, 0.0, 1.0), th = lnTh(hn, th4), pr0, pr1;
vec3 p0 = dObjT(e0, hn, th, pr0), p1 = dObjT(e1, hn, th, pr1);
float key = at >= 0.5 ? 0.24 * hn + 0.05 * hs : 0.22 + 0.5 * hn + 0.14 * hs;
float dk = mor > 0.0 ? 1.0 : clamp((uObjM2.w - key) / 0.07, 0.0, 1.0);
len *= dk;
float zb = 1.1 * R * sc * uLn2.z + 1.5;
vec3 s0 = dObjS3(p0, pr0, sc) + vec3(0.0, 0.0, zb), s1 = dObjS3(p1, pr1, sc) + vec3(0.0, 0.0, zb);
vec2 fd = (s0.xy + s1.xy) * 0.5 - uFing.xy;
float fg = uFing.z * exp(-dot(fd, fd) / (2.0 * uLn.z * uLn.z));
float wz = mix(0.62, 1.0, smoothstep(-0.7, 0.5, (p0.z + p1.z) * 0.5));
float w;
if (at >= 0.5) w = uLn.y * mix(0.42, 1.12, (at - 0.5) * 2.0) * wz;
else if (at >= 0.12) w = uLn.y * mix(mix(0.2, 0.36, (at - 0.12) / 0.38) * uLn2.w, 0.8, fg) * mix(1.0, wz, 0.5);
else w = uLn.y * 0.7 * smoothstep(0.25, 0.6, fg);
if (len < 0.002 || w < 0.04) return dSeg(s0, s0, 0.0, D_PAPER, 1.0);
vec2 dv = s1.xy - s0.xy; float dl = max(length(dv), 1e-3);
vec3 ex = vec3(dv / dl * min(w * 0.6, 1.2), 0.0);
s1 = mix(s0, s1, len);
return dSeg(s0 - ex, s1 + ex * step(0.999, len), w, D_PAPER * (1.0 + 0.5 * (1.0 - dk) * step(0.001, dk)), 1.0);
}
DP dObj(float t, float kt, float th4){
if (uLn.x > 0.5) return dObjLn(t, kt, th4);
if (uCarOld > 0.5 || uFrmN.z > 0.0) return dObjOld(t, kt, th4);
return dObjPat(t, kt, th4);
}
O dPush(O o, float k){
vec2 d = o.centre.xy - uPen.xy; float L = length(d);
float f = uPen.z * k * 46.0 * exp(-L * L / 4900.0);
vec2 v = L > 1e-3 ? d / L * f : vec2(0.0);
o.corner.xy += v; o.centre.xy += v;
return o;
}
O dPaper(float t, float first, int NG){
vec2 c = uView * 0.5;
if (first > 0.5 && t < 0.25) { O o = base(); o.corner = mix(gX0, gC0, dsm(0.0, 0.25, t)); return o; }
int qi = gI - NG; int fz = qi / 64, fx = qi - fz * 64;
float kS = t < 42.5 ? dsm(17.5, 20.0, t) : 0.0;
float SQ = max(uView.x, uView.y) * mix(1.12, 2.1, kS);
vec2 cc = ((vec2(float(fx), float(fz)) + 0.5) / 64.0 - 0.5) * SQ;
vec2 cv = ((vec2(float(fx), float(fz)) + 0.5 + aQ * 0.52) / 64.0 - 0.5) * SQ;
float cnt = dCnt();
float maxD = length(uView);
float fr1 = first > 0.5 ? (t - 0.25) * 2.2 - 0.25 : 9.0;
float fr2 = (t - 99.6) * 2.2 - 0.25;
float fall = dsm(39.5, 42.5, t);
const float PB_T = 99.7;
float fr = t < 42.5 ? fr1 : (t < PB_T ? -1.0 : fr2);
float dvp = first > 0.5 && t < 42.5 ? smoothstep(0.3, 1.05, t) : t >= 99.5 ? smoothstep(99.55, 100.3, t) : 1.0;
if (first > 0.5 && t < 42.5) fr = max(fr, 0.0);
if (t >= PB_T) fr = max(fr, 0.0);
float vis = step(0.0, fr);
float cl = hsh(uint(qi) * 131U + 7U) * 0.45 + 0.35 * (0.5 + 0.5 * sin(cc.x * 0.013 + cc.y * 0.009 + 1.3) * sin(cc.y * 0.017 - cc.x * 0.006));
float settle = smoothstep(0.0, 1.0, fr * 1.6 - 0.5);
vec3 paper = D_PAPER;
float kc = t < 42.5 ? dsm(17.5, 20.0, t) : 0.0;
float y = t < 42.5 ? -fall * uView.y * 1.5 - 3.0 * first : 0.0;
float ex = dExpo(cv, t);
bool brn = t < 18.6; vec2 cb = brn ? cv : cc;
float bru = 0.5 + 0.5 * sin((cb.x * 0.8 + cb.y * 0.35) * 0.02 + sin(cb.y * 0.013 + cb.x * 0.004) * 2.2);
vec3 cy = D_EXPO * (0.9 + 0.2 * bru + 0.06 * ((brn ? 0.5 : cl) - 0.5));
vec2 sfl = dFloorAt(uSun.xy, kc); vec2 dsf = cc - sfl;
cy += vec3(0.1, 0.098, 0.095) * uSun.z * exp(-dot(dsf, dsf) / (2.0 * 150.0 * 150.0));
vec3 Pc = dCam(vec3(cc.x, y, cc.y), kc);
vec3 Pv = dCam(vec3(cv.x, y, cv.y), kc);
float gone = t < (uCarOld < 0.5 && uObjOn > 0.5 ? 43.0 : 42.5) ? dsm(35.75, 36.0, t) : 0.0;
vis *= 1.0 - step(0.999, gone);
O o = base();
o.centre = Pc; o.corner = Pc + (Pv - Pc) * vis;
o.col = mix(paper, cy, ex) * (1.0 - fall * step(t, 42.5)) * (1.0 - gone) * dvp;
o.col *= mix(1.0, smoothstep(-520.0, -60.0, t < 18.6 ? Pv.z : Pc.z), kc);
o.tex = 0.0; o.gate = 1.0; o.round = 0.0; o.shape = vec2(1.0);
o.trans = -1.0 - (1.0 - settle) * (1.0 - ex) * vis * dvp;
return o;
}
#ifdef END3D
const float E3OM = 0.2709185204562205;
vec4 e3R(vec4 v){ return vec4(dot(uE3R[0], v), dot(uE3R[1], v), dot(uE3R[2], v), dot(uE3R[3], v)); }
void e3Pt(vec4 a, vec4 b, float t, out vec2 S, out float z, out float wq, out vec2 dS){
vec4 X = e3R(normalize(a * sin((1.0 - t) * E3OM) + b * sin(t * E3OM)));
vec4 dX = e3R(b * cos(t * E3OM) - a * cos((1.0 - t) * E3OM));
wq = 1.0 - X.w; float iw = 1.0 / max(wq, 1e-5);
vec3 p = X.xyz * iw; z = uE3C.x - p.z;
vec2 q = vec2(p.x, -p.y);
S = uView * 0.5 + uE3P.yz + uE3C.y * q / max(z, 1e-4);
vec3 dp = dX.xyz * iw + X.xyz * dX.w * iw * iw;
dS = vec2(dp.x, -dp.y) * z + q * dp.z;
}
O e3Cell(){
O o = base();
o.tex = 0.0; o.gate = 1.0; o.col = vec3(0.0); o.alpha = 1.0; o.shape = vec2(0.0); o.round = 3.0;
o.centre = vec3(uView * 0.5, 0.0); o.corner = o.centre;
gE3 = 1.0;
float F = uE3C.y;
const float ZN = 0.05;
if (gI < 76800) {
int e = gI / 64, sg = gI - e * 64;
int stp = int(gkT(5120 + e).x + 0.5);
if (stp < 1 || sg - (sg / stp) * stp != 0) return o;
vec4 a = gkT(e * 2), b = gkT(e * 2 + 1);
float t0 = float(sg) / 64.0, t1 = float(sg + stp) / 64.0;
vec2 S0, S1, d0, d1; float z0, z1, q0, q1;
e3Pt(a, b, t0, S0, z0, q0, d0); e3Pt(a, b, t1, S1, z1, q1, d1);
if (min(q0, q1) < 4e-4) return o;
if (min(z0, z1) < ZN) return o;
bool hi = aQ.x > 0.0;
vec2 S = hi ? S1 : S0, dS = hi ? d1 : d0; float z = hi ? z1 : z0, wq = hi ? q1 : q0, t = hi ? t1 : t0;
float w = F * uE3P.x / wq / z;
float s = F * uE3C.w * abs(1.0 / z - 1.0 / uE3C.z); if (z > uE3C.z) s = min(s, uE3Q.y); s += 0.55;
float f = w / (w + s), W = min(w + s, uE3P.w);
float g = smoothstep(ZN, ZN * 6.0, z) * smoothstep(5e-4, 3e-3, wq);
float L0 = length(d0), L1 = length(d1), L = hi ? L1 : L0;
vec2 T0 = L0 > 1e-9 ? d0 / L0 : vec2(1.0, 0.0), T1 = L1 > 1e-9 ? d1 / L1 : vec2(1.0, 0.0), T = hi ? T1 : T0;
float cr = T0.x * T1.y - T0.y * T1.x, dt = dot(T0, T1);
if (dt < 0.0) return o;
float Rc = length(S1 - S0) / max(abs(atan(cr, dt)), 1e-5);
float Wv = aQ.y * cr > 0.0 ? min(W, 0.95 * Rc) : W;
o.corner = vec3(S + vec2(-T.y, T.x) * Wv * aQ.y, 0.0); o.round = 3.0 + 0.98 * f;
o.centre = vec3(S, 0.0); o.shape = vec2(W);
o.col = D_PAPER * g; o.alpha = g;
} else if (gI < 77400 && uE3Q.x > 0.0) {
vec4 X = e3R(gkT(4096 + gI - 76800));
float wq = 1.0 - X.w; if (wq < 4e-4) return o;
vec3 p = X.xyz / wq; float z = uE3C.x - p.z; if (z < ZN) return o;
vec2 S = uView * 0.5 + uE3P.yz + F * vec2(p.x, -p.y) / z;
float w = F * uE3P.x / wq / z * uE3Q.x, s = F * uE3C.w * abs(1.0 / z - 1.0 / uE3C.z); if (z > uE3C.z) s = min(s, uE3Q.y); s += 0.55; float W = min(w + s, uE3P.w);
if (S.x < -W || S.y < -W || S.x > uView.x + W || S.y > uView.y + W) return o;
float f = w / (w + s);
float g = smoothstep(ZN, ZN * 6.0, z) * smoothstep(5e-4, 3e-3, wq);
o.corner = vec3(S + aQ * W, 0.0); o.round = 4.0 + 0.98 * f;
o.centre = vec3(S, 0.0); o.shape = vec2(W);
o.col = D_PAPER * g; o.alpha = g;
}
return o;
}
float e3W(float wt, out float al){
float wr = uE3W.y * sqrt(max(wt, 1e-4) / uE3W.y);
al = clamp(wr / uE3W.z, 0.3, 1.0);
return clamp(wr, uE3W.z, uE3W.w);
}
O e3Cell2(){
O o = base();
o.tex = 0.0; o.gate = 1.0; o.col = vec3(0.0); o.alpha = 1.0; o.shape = vec2(0.0); o.round = 3.0;
o.centre = vec3(uView * 0.5, 0.0); o.corner = o.centre;
gE3 = 1.0;
float F = uE3C.y;
const float ZN = 0.12;
int blk = gI / 16;
if (blk >= 4864) return o;
vec4 B = gkT(8192 + blk);
int nq = int(B.w + 0.5); if (nq < 1) return o;
int e = int(B.x + 0.5), q = int(B.y + 0.5) * 16 + (gI - blk * 16), nseg = int(B.z + 0.5);
if (q >= nq) return o;
vec4 a = gkT(e * 2), b = gkT(e * 2 + 1);
bool smo = uE3F.z > 0.5;
if (q < nseg) {
float t0 = float(q) / float(nseg), t1 = float(q + 1) / float(nseg);
vec2 S0, S1, d0, d1; float z0, z1, q0, q1;
e3Pt(a, b, t0, S0, z0, q0, d0); e3Pt(a, b, t1, S1, z1, q1, d1);
if (min(q0, q1) < 4e-4 || min(z0, z1) < (smo ? ZN : 0.32)) return o;
bool hi = aQ.x > 0.0;
vec2 S = hi ? S1 : S0; float z = hi ? z1 : z0, wq = hi ? q1 : q0;
float al; float w = e3W(F * uE3P.x / wq / z, al);
float sb = F * uE3C.w * abs(1.0 / z - 1.0 / uE3C.z);
float g = smoothstep(ZN, ZN * 2.5, z) * smoothstep(5e-4, 3e-3, wq);
float s = 0.2;
if (smo) { s = 0.55 + min(sb, uE3P.w); g *= al * (1.0 - smoothstep(uE3F.x, uE3F.y, z)); }
else {
float zm = 0.5 * (z0 + z1), fg = smoothstep(uE3F.x, uE3F.y, zm);
float brk = smoothstep(uE3M.z, uE3M.w, F * uE3C.w * abs(1.0 / zm - 1.0 / uE3C.z));
brk = max(brk, smoothstep(4.0, 9.0, F * uE3P.x / min(q0, q1) / min(z0, z1)));
if (fg > 0.98 || hsh(uint(e) * 131U + uint(q) * 17U + 3U) < brk) return o;
w *= 1.0 - 0.5 * smoothstep(uE3F.x, uE3F.y, z);
}
if (g < 0.004) return o;
float f = w / (w + s), W = w + s;
float L0 = length(d0), L1 = length(d1);
vec2 T0 = L0 > 1e-9 ? d0 / L0 : vec2(1.0, 0.0), T1 = L1 > 1e-9 ? d1 / L1 : vec2(1.0, 0.0), T = hi ? T1 : T0;
float cr = T0.x * T1.y - T0.y * T1.x, dt = dot(T0, T1);
if (dt < 0.0) return o;
float Rc = length(S1 - S0) / max(abs(atan(cr, dt)), 1e-5);
float Wv = aQ.y * cr > 0.0 ? min(W, 0.95 * Rc) : W;
o.corner = vec3(S + vec2(-T.y, T.x) * Wv * aQ.y, 0.0); o.round = 3.0 + 0.98 * f;
o.centre = vec3(S, 0.0); o.shape = vec2(W);
o.col = D_PAPER * g; o.alpha = g;
} else {
int gi = q - nseg, ng = nq - nseg;
uint hb = uint(e) * 7919U + uint(gi) * 31U;
float u = (float(gi) + hsh(hb + 1U)) / float(ng), c = gkT(5120 + e).y;
vec2 S, dS; float z, wq;
e3Pt(a, b, u + c * u * (1.0 - u), S, z, wq, dS);
if (wq < 4e-4 || z < ZN) return o;
float wt = F * uE3P.x / wq / z;
float sb = F * uE3C.w * abs(1.0 / z - 1.0 / uE3C.z);
float g = smoothstep(ZN, ZN * 2.5, z) * smoothstep(5e-4, 3e-3, wq);
if (g < 0.004 || hsh(hb + 6U) < smoothstep(uE3F.x, uE3F.y, z)) return o;
float L = length(dS); vec2 T = L > 1e-9 ? dS / L : vec2(1.0, 0.0);
float r1 = hsh(hb + 2U), r2 = hsh(hb + 3U) * 6.2831853, r3 = hsh(hb + 4U), r4 = hsh(hb + 5U);
vec2 P = S + vec2(-T.y, T.x) * (wt * uE3W.x + 0.4) * (2.0 * r3 - 1.0) + vec2(cos(r2), sin(r2)) * min(sb * uE3F.w, uE3P.w) * pow(r1, 0.75);
float ga = uE3M.y * clamp(0.8 + 0.3 * wt, 0.8, 2.0) * (0.8 + 0.4 * r4);
if (P.x < -3.0 || P.y < -3.0 || P.x > uView.x + 3.0 || P.y > uView.y + 3.0) return o;
o.corner = vec3(P + aQ * ga, 0.0); o.centre = vec3(P, 0.0); o.shape = vec2(ga); o.round = 1.0;
o.col = D_PAPER * g; o.alpha = g;
}
return o;
}
void e3P3(vec4 a, vec4 b, float t, out vec3 p, out vec3 dp, out float wq){
vec4 X = e3R(normalize(a * sin((1.0 - t) * E3OM) + b * sin(t * E3OM)));
vec4 dX = e3R(b * cos(t * E3OM) - a * cos((1.0 - t) * E3OM));
wq = 1.0 - X.w; float iw = 1.0 / max(wq, 1e-5);
p = X.xyz * iw; dp = dX.xyz * iw + X.xyz * dX.w * iw * iw;
}
vec2 e3S(vec3 p){ return uView * 0.5 + uE3P.yz + uE3C.y * vec2(p.x, -p.y) / max(uE3C.x - p.z, 1e-4); }
float e3Z(float z){ return -0.9 + 0.8 * z / (z + 1.5); }
float e3Gr(vec3 p){ float D = uE3C.x, L = sqrt(D * D + 1.0), z = D - p.z, sd = length(p - vec3(0.0, 0.0, D)); if (sd <= L || z <= 1e-4) return 1.0; float c = z / sd; return (1.0 + dot(p, p)) / (2.0 * z) * c / max(L - D * c, 1e-4); }
float gJt, gJf;
bool e3JT(int de, float tj, out vec4 g){
float D = uE3C.x, F = uE3C.y, hj = 2e-3; vec4 ja = gkT(de * 2), jb = gkT(de * 2 + 1); vec3 pj, dj, pm, pp2, dd; float qj, qd;
e3P3(ja, jb, tj, pj, dj, qj); e3P3(ja, jb, tj - hj, pm, dd, qd); e3P3(ja, jb, tj + hj, pp2, dd, qd);
float zj = D - pj.z; g = vec4(0.0); gJt = 0.0; gJf = 0.0;
if (qj < 4e-4 || zj < uE3W.x) return false;
vec2 dS = e3S(pp2) - e3S(pm); float lS = length(dS);
vec2 Tj = lS > 1e-9 ? dS / lS : vec2(1.0, 0.0), Nj = vec2(-Tj.y, Tj.x);
float wtj = F * uE3P.x / qj / zj;
vec3 ax = normalize(dj), dv = normalize(pj - vec3(0.0, 0.0, D)), cx = cross(ax, dv), u3 = cx / max(length(cx), 1e-5), v3 = cross(ax, u3);
if (dot(v3, dv) > 0.0) v3 = -v3;
if (dot(vec2(u3.x, -u3.y), Nj) < 0.0) u3 = -u3;
vec3 fz3 = -dv, rx3 = normalize(cross(vec3(0.0, 1.0, 0.0), fz3)), uy3 = cross(fz3, rx3);
vec3 LT = uE3U.x > 1.5 ? normalize(uE3L.x * rx3 + uE3L.y * uy3 + uE3L.z * fz3) : uE3U.x > 0.5 ? normalize(-pj) : uE3L.xyz;
g = vec4(Nj, wtj, dot(u3, LT)); gJt = dot(v3, LT); gJf = lS / (2.0 * hj) * uE3P.x / E3OM / max(wtj, 1e-3);
return true;
}
O e3Cell3(){
O o = base();
o.tex = 0.0; o.gate = 1.0; o.col = vec3(0.0); o.alpha = 1.0; o.shape = vec2(0.0); o.round = 3.0;
o.centre = vec3(uView * 0.5, 0.0); o.corner = o.centre;
gE3 = 1.0;
float F = uE3C.y, D = uE3C.x;
float ZN = uE3W.x;
bool hide = uE3O.z > 0.5;
int blk = gI / 16;
if (blk >= 4864) return o;
vec4 B = gkT(8192 + blk);
int nq = int(B.w + 0.5); if (nq < 1) return o;
if (B.x < -0.5) {
int vi = int(-B.x - 0.5) + (gI - blk * 16); if (vi >= 600 || gkT(6320 + vi).x < 0.5) return o;
vec4 X = e3R(gkT(4096 + vi));
float wq = 1.0 - X.w; if (wq < 4e-4) return o;
vec3 p = X.xyz / wq; float z = D - p.z; if (z < ZN) return o;
float fg = smoothstep(uE3F.x, uE3F.y, z); if (fg > 0.98) return o;
vec2 S = e3S(p);
float ty = B.y, rr = uE3P.x / wq, R = F * rr * (ty > 0.5 ? 1.0 : uE3O.y) / z, wl = uE3O.x * (1.0 - 0.5 * fg), H = R + wl + 0.5;
if (uE3J.w > 0.0) { float sdv = e3Gr(p); if (sdv > uE3J.z) return o; R *= 1.0 - smoothstep(uE3J.y, uE3J.z, sdv); H = R + wl + 0.5; }
if (S.x < -H || S.y < -H || S.x > uView.x + H || S.y > uView.y + H) return o;
o.centre = vec3(S, 0.0); o.col = D_PAPER;
if (ty > 1.5) { H = R - wl; if (H < 0.4) return o; o.shape = vec2(H, H); o.round = 9.0; gE3z = e3Z(z - 1.5 * rr); vec3 LL = uE3U.x > 1.5 ? uE3L.xyz : uE3U.x > 0.5 ? normalize(-p) : uE3L.xyz; o.uv = vec2(0.0, 2000.0 + float(vi)); o.tint = vec3(H, LL.xy); o.lineCol = vec3(clamp((z - uE3W.z) / max(uE3W.w - uE3W.z, 1e-4), 0.0, 1.0), LL.z, 0.0);
vec4 J = gkT(6320 + vi); int de = int(J.y + 0.5) - 1, de2 = int(abs(J.w) + 0.5) - 1;
vec4 g1, g2;
if (uE3U.w > 0.5 && uE3U.y > 0.5 && de >= 0 && e3JT(de, J.z, g1)) {
o.nrm = vec3(g1.x, g1.y, g1.z); o.glass = g1.w; o.trans = gJt; o.par = 1e-3 + gJf; o.clear = (float(de) + 1.0) * (J.z > 0.5 ? -1.0 : 1.0);
if (de2 >= 0 && e3JT(de2, J.w < 0.0 ? 1.0 : 0.0, g2)) { o.lit = atan(g2.y, g2.x); o.gloss = g2.z * (J.w < 0.0 ? -1.0 : 1.0); o.tex = g2.w; o.ridge = gJt; o.lineCol.z = gJf; }
}
}
else if (ty > 0.5) { if (R < 2.0 * wl) return o; o.shape = vec2(H, R - wl); o.round = 8.0; gE3z = e3Z(z + 1.5 * rr); }
else { if (R < 2.0 * wl) return o; o.shape = vec2(H, R - wl); o.round = hide ? 8.0 : 6.0; gE3z = hide ? e3Z(z - 1.5 * rr) : 0.0; }
o.corner = vec3(S + aQ * H, 0.0);
return o;
}
int ex = int(B.x + 0.5), lv = ex / 2048, e = ex - lv * 2048, q = int(B.y + 0.5) * 16 + (gI - blk * 16);
int nz = int(B.z + 0.5), ncap = nz / 100000 * 8; nz -= (nz / 100000) * 100000;
int nrq = nz / 1000, nseg = nz - nrq * 1000;
if (q >= nq) return o;
vec4 a = gkT(e * 2), b = gkT(e * 2 + 1);
float tc = uE3O.y > 0.999 ? uE3P.x * sqrt(max(uE3O.y * uE3O.y - 1.0, 0.0)) / E3OM : -uE3W.y * uE3P.x / E3OM;
if (q < nseg) {
float t0 = tc + (1.0 - 2.0 * tc) * float(q) / float(nseg), t1 = tc + (1.0 - 2.0 * tc) * float(q + 1) / float(nseg);
if (ncap > 0) {
vec4 iv = gkT(5120 + e);
float u0 = max(t0, iv.x), u1 = min(t1, iv.y);
if (u1 - u0 < 1e-5) { u0 = max(t0, iv.z); u1 = min(t1, iv.w); }
if (u1 - u0 < 1e-5) return o;
t0 = u0; t1 = u1;
}
vec3 p0, p1, e0, e1; float q0, q1;
e3P3(a, b, t0, p0, e0, q0); e3P3(a, b, t1, p1, e1, q1);
float z0 = D - p0.z, z1 = D - p1.z;
if (min(q0, q1) < 4e-4 || min(z0, z1) < ZN) return o;
float zm = 0.5 * (z0 + z1), fgm = smoothstep(uE3F.x, uE3F.y, zm);
if (fgm > 0.98) return o;
float sd0 = e3Gr(p0), sd1 = e3Gr(p1);
if (uE3J.w > 0.0 && min(sd0, sd1) > uE3J.w) return o;
if (uE3O.w > 0.5 && hsh(uint(e) * 131U + uint(q) * 17U + 3U) < smoothstep(uE3M.z, uE3M.w, F * uE3C.w * abs(1.0 / zm - 1.0 / uE3C.z))) return o;
bool hi = aQ.x > 0.0;
vec2 S0 = e3S(p0), S1 = e3S(p1);
vec2 d0 = vec2(e0.x, -e0.y) * z0 + vec2(p0.x, -p0.y) * e0.z, d1 = vec2(e1.x, -e1.y) * z1 + vec2(p1.x, -p1.y) * e1.z;
float kc = 1.0;
if (lv > 0) {
float rs = length(0.5 * (S0 + S1) - uE3K.xy); if (rs < uE3J.x * uE3K.w || rs > uE3J.x * uE3K.w / uE3K.z) return o;
kc = pow(uE3K.z, float(lv)) / uE3K.w; S0 = uE3K.xy + (S0 - uE3K.xy) * kc; S1 = uE3K.xy + (S1 - uE3K.xy) * kc;
}
float L0 = length(d0), L1 = length(d1);
vec2 T0 = L0 > 1e-9 ? d0 / L0 : vec2(1.0, 0.0), T1 = L1 > 1e-9 ? d1 / L1 : vec2(1.0, 0.0), T = hi ? T1 : T0;
float cr = T0.x * T1.y - T0.y * T1.x, dt = dot(T0, T1);
if (dt < 0.0) return o;
vec2 S = hi ? S1 : S0; float z = hi ? z1 : z0, wq = hi ? q1 : q0;
float wt = F * uE3P.x / wq / z, wl = uE3O.x * (1.0 - 0.5 * smoothstep(uE3F.x, uE3F.y, z));
if (uE3J.w > 0.0) { float sd = hi ? sd1 : sd0; wt *= kc * (1.0 - smoothstep(uE3J.y, uE3J.z, sd)); wl *= max(1.0 - smoothstep(uE3J.z, uE3J.w, sd), 0.04); }
float H = (wt < wl ? wl + wt * wt / wl : wt + wl) + 0.5;
if (hide && uE3S.x + abs(uE3S.y) + uE3S.z > 0.0) {
vec3 pp = hi ? p1 : p0, ax = normalize(hi ? e1 : e0), dv = normalize(pp - vec3(0.0, 0.0, D)), cx = cross(ax, dv);
vec3 u3 = cx / max(length(cx), 1e-5), v3 = cross(ax, u3);
if (dot(v3, dv) > 0.0) v3 = -v3;
if (dot(vec2(u3.x, -u3.y), vec2(-T.y, T.x)) < 0.0) u3 = -u3;
o.uv = vec2((hi ? t1 : t0) * E3OM / uE3P.x, float(e));
vec3 fz3 = -dv, rx3 = normalize(cross(vec3(0.0, 1.0, 0.0), fz3)), uy3 = cross(fz3, rx3);
vec3 LL = uE3U.x > 1.5 ? normalize(uE3L.x * rx3 + uE3L.y * uy3 + uE3L.z * fz3) : uE3U.x > 0.5 ? normalize(-pp) : uE3L.xyz;
o.tint = vec3(wt, dot(u3, LL), dot(v3, LL));
float tt5 = hi ? t1 : t0, hh5 = 2e-3; vec3 pa5, pb5, da5; float qa5;
e3P3(a, b, tt5 - hh5, pa5, da5, qa5); e3P3(a, b, tt5 + hh5, pb5, da5, qa5);
float fsV = length(e3S(pb5) - e3S(pa5)) / (2.0 * hh5) * uE3P.x / E3OM / max(wt, 1e-3);
o.lineCol = vec3(clamp((z - uE3W.z) / max(uE3W.w - uE3W.z, 1e-4), 0.0, 1.0), H - 0.5, fsV);
if (uE3S.w > 0.5 && wt > uE3T.z) H += 0.5 * wt;
}
float Rc = length(S1 - S0) / max(abs(atan(cr, dt)), 1e-5);
float Hv = aQ.y * cr > 0.0 ? min(H, 0.95 * Rc) : H;
o.corner = vec3(S + vec2(-T.y, T.x) * Hv * aQ.y, 0.0); o.centre = vec3(S, 0.0);
o.shape = vec2(H, wt - wl); o.round = hide ? 7.0 : 5.0;
o.col = D_PAPER; gE3z = hide ? e3Z(z + 3.0 * float(lv)) : 0.0;
} else if (q < nseg + nrq) {
int ri = (q - nseg) / 8, sg = (q - nseg) - ri * 8;
vec3 p, dp; float wq;
e3P3(a, b, tc + (1.0 - 2.0 * tc) * (float(ri) + 0.5) / float(nrq / 8), p, dp, wq);
if (wq < 4e-4 || D - p.z < ZN * 2.0) return o;
vec3 A = normalize(dp), dv = normalize(p - vec3(0.0, 0.0, D)), u3 = normalize(cross(A, dv)), v3 = cross(A, u3);
if (dot(v3, dv) > 0.0) v3 = -v3;
float rho = uE3P.x / wq, th0 = 3.14159265 * float(sg) / 8.0, th1 = 3.14159265 * float(sg + 1) / 8.0;
vec3 P0 = p + rho * (cos(th0) * u3 + sin(th0) * v3), P1 = p + rho * (cos(th1) * u3 + sin(th1) * v3);
vec2 S0 = e3S(P0), S1 = e3S(P1), dd = S1 - S0; float L = length(dd); vec2 T = L > 1e-6 ? dd / L : vec2(1.0, 0.0);
bool hi = aQ.x > 0.0;
float H = uE3O.x + 0.5;
o.corner = vec3((hi ? S1 + T * 0.3 : S0 - T * 0.3) + vec2(-T.y, T.x) * H * aQ.y, 0.0); o.centre = vec3(hi ? S1 : S0, 0.0);
o.shape = vec2(H, -1.0); o.round = 5.0;
o.col = D_PAPER; gE3z = hide ? e3Z(D - (hi ? P1.z : P0.z)) - 0.003 : 0.0;
} else if (q < nseg + nrq + ncap) {
int c = q - nseg - nrq, sl = c / 2;
vec4 iv = gkT(5120 + e);
float tcut = sl == 0 ? iv.x : sl == 1 ? iv.y : sl == 2 ? iv.z : iv.w;
bool okc = sl < 2 ? iv.y > iv.x : iv.w > iv.z;
if (!okc || tcut < 1e-4 || tcut > 0.9999) return o;
vec3 p, dp; float wq;
e3P3(a, b, tcut, p, dp, wq);
float z = D - p.z; if (wq < 4e-4 || z < ZN) return o;
vec2 S = e3S(p);
float rr = uE3P.x / wq, R = F * rr / z, wl = uE3O.x, H = R + wl + 0.5;
if (S.x < -H || S.y < -H || S.x > uView.x + H || S.y > uView.y + H) return o;
o.centre = vec3(S, 0.0); o.col = D_PAPER;
bool front = c - sl * 2 == 1;
if (!hide) { if (front || R < 2.0 * wl) return o; o.shape = vec2(H, R - wl); o.round = 6.0; gE3z = 0.0; }
else if (front) { H = R - wl; if (H < 0.4) return o; o.shape = vec2(H, H); o.round = 9.0; gE3z = e3Z(z - 1.5 * rr); vec3 LL = uE3U.x > 1.5 ? uE3L.xyz : uE3U.x > 0.5 ? normalize(-p) : uE3L.xyz; o.uv = vec2(0.0, 3000.0 + float(e * 4 + sl)); o.tint = vec3(H, LL.xy); o.lineCol = vec3(clamp((z - uE3W.z) / max(uE3W.w - uE3W.z, 1e-4), 0.0, 1.0), LL.z, 0.0); }
else { if (R < 2.0 * wl) return o; o.shape = vec2(H, R - wl); o.round = 8.0; gE3z = e3Z(z + 1.5 * rr); }
o.corner = vec3(S + aQ * H, 0.0);
} else {
if (uE3O.w < 0.5) return o;
int gi = q - nseg - nrq, ng = nq - nseg - nrq;
uint hb = uint(e) * 7919U + uint(gi) * 31U;
vec3 p, dp; float wq;
e3P3(a, b, (float(gi) + hsh(hb + 1U)) / float(ng), p, dp, wq);
float z = D - p.z;
if (wq < 4e-4 || z < ZN || hsh(hb + 6U) < smoothstep(uE3F.x, uE3F.y, z)) return o;
vec2 S = e3S(p), dS = vec2(dp.x, -dp.y) * z + vec2(p.x, -p.y) * dp.z; float L = length(dS); vec2 T = L > 1e-9 ? dS / L : vec2(1.0, 0.0);
float wt = F * uE3P.x / wq / z, sb = F * uE3C.w * abs(1.0 / z - 1.0 / uE3C.z);
float r1 = hsh(hb + 2U), r2 = hsh(hb + 3U) * 6.2831853, r3 = hsh(hb + 4U), r4 = hsh(hb + 5U);
vec2 P = S + vec2(-T.y, T.x) * wt * (r3 < 0.5 ? -1.0 : 1.0) + vec2(cos(r2), sin(r2)) * min(sb * uE3F.w, uE3P.w) * pow(r1, 0.75);
float ga = uE3M.y * (0.8 + 0.4 * r4);
if (P.x < -3.0 || P.y < -3.0 || P.x > uView.x + 3.0 || P.y > uView.y + 3.0) return o;
o.corner = vec3(P + aQ * ga, 0.0); o.centre = vec3(P, 0.0); o.shape = vec2(ga); o.round = 1.0;
o.col = D_PAPER; gE3z = hide ? e3Z(z) : 0.0;
}
return o;
}
#endif
O sDev(){
float t = uDev.x;
float tt = t < 42.5 ? t : t - 8.0;
float first = 1.0 - step(0.5, uDev.y);
int NG = ${tt} * NVi - 4096;
dvCamP = dCamPath(t);
float camYf = 0.0;
if (uView.y > uView.x * 1.3 && uFlat < 0.5) {
dvTiltK = 1.0 - 0.6 * dsm(26.0, 28.5, t) * (1.0 - dsm(34.4, 36.4, t));
camYf = uView.y * 0.3 * (1.0 - dsm(34.4, 36.0, t));
dvCamY = uView.y * 0.3 * dsm(27.0, 29.5, t) * (1.0 - dsm(34.4, 36.0, t));
}
if (gI >= NG) return dPaper(t, first, NG);
float cnt = dCnt();
dvValid = gR1.w > 0.5 && gAge < cnt;
float q = dvValid ? gAge / cnt : h1;
dvK = min(DK - 1, int(q * float(DK)));
dvA1 = hsh(uint(gI) * 2U + 101U); dvA2 = hsh(uint(gI) * 5U + 7U); dvA3 = hsh(uint(gI) * 11U + 3U);
dvTh = dvA1 * 6.2831853; dvTt = dvA2;
float kt = dsm(17.5, 20.0, t);
dvCk = dDropC(dvK, floor(uTime * 12.0) / 12.0, kt);
dvRk = dDropR(dvK);
dvS = dvValid ? gAge / cnt : 0.5;
float dvW = 0.3 + 3.3 * pow(sin(3.14159 * dvS), 0.6) * (0.72 + 0.28 * sin(dvS * 11.0 + 1.3));
dvLine = gP + gT * (gFr - 0.5) * uDp + gN * gV * 5.2 * dvW;
if (t < 1.2) {
float b01 = dsm(0.0, 1.2, t);
DP L = dLine();
O o = base();
o.corner = mix(gX0, dCorner(L), b01); o.centre = mix(gC0, L.c, b01);
o.tex = 1.0 - dsm(0.0, 0.5, t); o.col = D_INK; o.shape = L.hs; o.round = 0.0;
float sc0 = gR1.w * smoothstep(0.0, 0.16, uTime - gR1.z) * smoothstep(Mf, Mf - 22.0, gAge);
o.gate = mix(sc0, dvValid ? 1.0 : 0.0, b01);
return dPush(o, 1.0);
}
#ifdef VS_FIRST
return base();
#else
#ifdef END3D
if (tt >= 64.0 && tt < 76.0) { if (uE3M.x > 2.5) return e3Cell3(); if (uE3M.x > 1.5) return e3Cell2(); return e3Cell(); }
#endif
DP A, B; float b = 0.0; float push = 0.35; float wk = 1.0; float wr = 60.0; dvHy = 0.0;
dvWeb = dvA1 < 0.35;
if (uGlyphN.w > 0.5 && t < 5.0) {
if (t < 2.1) { A = dLine(); B = dGlyph(t); b = dsm(1.2 + dvA2 * 0.5, 1.6 + dvA2 * 0.5, t); }
else if (t < 3.6) { A = dGlyph(t); B = A; }
else { A = dGlyph(t); B = dDrop(0.0); b = dsm(3.6 + dvA2 * 0.8, 4.3 + dvA2 * 0.6, t); }
push = 0.0; wk = 0.6;
}
else if (dvWeb && t < 5.0) { A = dWeb(t); if (t < 3.6) B = A; else B = dDrop(0.0); b = dsm(3.6 + dvA2 * 0.8, 4.3 + dvA2 * 0.6, t); push = 0.0; wk = 0.6; }
else if (t < 2.2) { A = dLine(); B = A; }
else if (t < 4.2) { A = dLine(); B = dDrop(0.0); b = dsm(2.2 + dvA2 * 0.7, 3.5 + dvA2 * 0.7, t); }
else if (t < 7.5) { A = dDrop(0.0); B = A; }
else if (t < 9.5) { A = dDrop(0.0); B = dSand(); b = dsm(7.5 + dvA3 * 0.6, 8.9 + dvA3 * 0.6, t); }
else if (t < 11.0) { A = dSand(); B = dChl(t, 0.0); b = dsm(9.5, 11.0, t); push = 0.0; wk = 0.5; }
else if (t < 17.5) { A = dChl(t, 0.0); B = A; push = 0.0; wk = 0.2; }
else if (t < 21.0) { A = dChl(t, kt); B = dGrass(t, kt); b = dsm(19.5 + dvA2 * 0.9, 20.1 + dvA2 * 0.9, t); push = 0.0; wk = 0.6; }
else if (t < 27.0) { A = dGrass(t, kt); B = A; push = 0.0; wk = 0.12; }
else if (t < 30.5 && uJoinOld < 0.5 && uJoinPrev > 0.5) {
A = dGrass(t, kt); float ws = dvWhS, te = dvWhTe; B = dPlant(t, kt);
if (ws > 0.999) A = dDot(dCam(dvPlantR, kt), vec2(0.0), 1.0, B.col);
b = dsm(te, te + 0.45, t); push = 0.0; wk = 0.8;
}
else if (t < 30.5 && uJoinOld < 0.5) {
float cy0 = dvCamY, cp0 = dvCamP;
dvJnY = camYf; dvJnP = cp0;
if (t < 29.3) {
dvCamY = 0.0; dvCamP = uFlat > 0.5 ? 1.5707963 : 1.2;
A = dGrass(t, kt); float ws = dvWhS, te = dvWhTe;
dvCamY = dvJnY; dvCamP = cp0;
B = dPlant(t, kt);
if (ws > 0.999) A = dDot(dCam(dvPlantR, kt), vec2(0.0), 1.0, B.col);
b = dsm(te, te + 0.45, t);
} else { dvCamY = dvJnY; B = dPlant(t, kt); A = B; b = 1.0; }
dvCamY = cy0;
push = 0.0; wk = 0.8;
}
else if (t < 30.5) { A = dGrass(t, kt); B = dPlant(t, kt); b = dsm(27.0 + dvA2 * 2.3, 28.1 + dvA2 * 2.3, t); push = 0.0; wk = 0.8; }
else if (t < 34.5 || (uObjOn < 0.5 && t < 42.5)) { A = dPlant(t, kt); B = A; push = 0.0; wk = 0.1 + 0.3 * dvHy * dvHy; wr = 100.0; }
else if (t < 36.0) { A = dPlant(t, kt); B = A; push = 0.0; wk = 0.0; }
else if (t < 39.5) { A = dObj(t, kt, 0.0); B = A; push = 0.0; wk = 0.0; }
else if (t < 42.5) { A = dObj(t, kt, 3.14159 * dsm(39.5, 42.3, t)); B = A; push = 0.0; wk = 0.0; }
else if (tt < 39.0) { if (uObjOn > 0.5) A = dObj(t, kt, 3.14159); else if (dvA3 < 0.38) A = dPlant(t, kt); else A = dPlant(tt, kt); B = d4D(tt); b = step(35.0, tt); push = 0.0; wk = 0.0; }
else if (tt < 46.0) { A = d4D(tt); B = A; push = 0.0; wk = 0.6; wr = 80.0; }
else if (tt < 49.0) {
A = dTubes(tt); B = A; float gr = dsm(45.5, 48.4, tt) * 1.15;
if (gr < fract(dvTu - uTubeF.w)) { A.hs = vec2(0.0); B.hs = vec2(0.0); }
push = 0.0; wk = 0.5 * uTubeF.z; wr = 80.0;
}
else if (tt < 52.0) { A = dTubes(tt); B = A; push = 0.0; wk = 0.5 * uTubeF.z; wr = 80.0; }
else if (tt < 55.0) { A = dTubes(tt); B = dGal(tt); b = step(53.5, tt); push = 0.0; wk = 0.6 * b * uGalOld; wr = 90.0; }
else if (tt < 64.0) { A = dGal(tt); B = A; push = 0.0; wk = 0.7 * uGalOld; wr = 100.0; }
else if (tt < 64.0) { A = dGal(tt); B = A; push = 0.0; wk = 0.7 * uGalOld; wr = 100.0; }
else if (tt < 67.0) {
A = dGask(tt); B = A; float rk = sqrt(gkRank);
if (tt < 63.85 + rk * 1.5 + dvA2 * 0.15) { A.hs = vec2(0.0); B.hs = vec2(0.0); }
push = 0.0; wk = 0.0; wr = 130.0;
}
else if (tt < 76.0) { A = dGask(tt); B = A; push = 0.0; wk = uGkF.x < -0.5 || uGaskN.x > -0.5 ? 0.35 : 0.0; wr = 150.0; }
else if (tt < 79.0) { A = dGask(tt); B = dKSphere(tt); b = step(76.0, tt); push = 0.0; wk = 0.9 * b; wr = 140.0; }
else if (tt < 91.0) { A = dKSphere(tt); B = A; push = 0.0; wk = 0.8; wr = 130.0; }
else { A = dKSphere(tt); B = dLine(); b = dsm(91.0 + q * 1.8, 93.5 + q * 1.8, tt); push = 0.35 * b; wk = 0.8 * (1.0 - b) + b; }
if (b > 0.5) gCarLow = 0.0;
O o = base();
bool crumble = tt >= 76.0 && tt < 79.0;
float bp = crumble ? smoothstep(0.25, 1.0, b) : b, bs = crumble ? min(1.0, b * 4.0) : b;
vec3 cA = dCentre(A), cB = dCentre(B);
bool sink = uJoinOld < 0.5 && t >= 17.5 && t < 21.0;
float sk = sink ? abs(1.0 - 2.0 * b) : 1.0;
if (sink) bp = step(0.5, b);
o.centre = mix(cA, cB, bp);
o.corner = o.centre + mix(dCorner(A) - cA, dCorner(B) - cB, bs) * sk;
if (t >= 34.5 && t < 37.5 && dvA3 >= 0.38) { vec2 dr = vec2(60.0 + 70.0 * dvA1, -(50.0 + 80.0 * dvA3)) * sin(3.14159 * b); o.corner.xy += dr; o.centre.xy += dr; }
if (A.a != B.a) o.col = b < 0.5 ? A.col * (1.0 - b * 1.6) : B.col * (0.2 + 1.6 * (b - 0.5));
else o.col = mix(A.col, B.col, b);
if ((t >= 19.5 && t < 21.0) || (t >= 27.0 && t < 30.5 && uJoinOld > 0.5)) o.col *= 1.0 - 0.55 * sin(3.14159 * b);
o.alpha = b < 0.5 ? A.a : B.a;
o.tex = 0.0;
o.shape = mix(dShape(A), dShape(B), bs);
o.round = mix(A.rnd, B.rnd, b);
o.gate = 1.0;
if (uHint.x > 0.5 && tt >= 92.9 && hsh(uint(gI) * 89U + 17U) < 0.006) {
float u = hsh(uint(gI) * 97U + 5U), sd = hsh(uint(gI) * 101U + 11U) - 0.5;
vec2 hc = vec2(uView.x * 0.5, uHint.y - uHint.z * 0.5 - 4.0 * (0.5 - 0.5 * cos(uTime * 3.2)));
vec2 hp; vec2 hn;
if (u < 0.5) { float k = u / 0.5; hp = hc + vec2(0.0, mix(16.0, -16.0, k)); hn = vec2(1.0, 0.0); }
else if (u < 0.75) { float k = (u - 0.5) / 0.25; hp = hc + mix(vec2(0.0, -16.0), vec2(-12.0, -4.0), k); hn = normalize(vec2(-12.0, -12.0)); }
else { float k = (u - 0.75) / 0.25; hp = hc + mix(vec2(0.0, -16.0), vec2(12.0, -4.0), k); hn = normalize(vec2(12.0, -12.0)); }
hp += hn * sd * 3.2;
vec2 cc = uView * 0.5;
DP ar = dDot(dCam(vec3(hp.x - cc.x, 6.0, hp.y - cc.y), 0.0), vec2(1.3), 0.0, D_INK);
float ha = smoothstep(0.0, 0.35, tt - (93.0 + u * 0.8)) * (1.0 - smoothstep(95.0, 95.4, tt));
vec3 c2 = dCentre(ar), oc = o.corner - o.centre, ac = dCorner(ar) - c2;
o.centre = mix(o.centre, c2, ha);
o.corner = o.centre + mix(oc, ac, ha);
o.col = mix(o.col, ar.col, ha);
o.shape = mix(o.shape, dShape(ar), ha);
o.round = mix(o.round, ar.rnd, ha);
}
vec2 wd = wk > 0.0 ? dWake(dScr(o.centre), wr) * wk : vec2(0.0);
o.corner.xy += wd; o.centre.xy += wd;
return dPush(o, push);
#endif
}
O stateOf(int id){
if (id == 0) return sBand();
#ifdef VS_FIRST
return sDev();
#else
if (id == 1) return sSolid();
if (id == 2) return sParticle();
if (id == 3) return sRelief();
if (id == 4) return sRiso();
if (id == 5) return sFilm();
if (id == 6) return sStitch();
if (id == 7) return sPixel();
if (id == 8) return sScan();
if (id == 9) return sGlitch();
if (id == 10) return sSnake();
if (id == 11) return sStamp();
if (id == 12) return sVoxel();
if (id == 13) return sDust();
if (id == 14) return sFold();
if (id == 15) return sBars();
if (id == 16) return sThreads();
if (id == 17) return sDepth();
if (id == 18) return sReveal();
if (id == 19) return sDrip();
if (id == 20) return sFlow();
if (id == 21) return sTube();
if (id == 22) return sShatter();
if (id == 23) return sCoil();
if (id == 24) return sPile();
if (id == 25) return sRipple();
if (id == 26) return sPhoto3D();
if (id == 27) return sBig();
if (id == 29) return sGrain();
if (id == 30) return sShards();
if (id == 31) return sObjIri();
if (id == 32) return sObjStick();
if (id == 33) return sObjWrap();
if (id == 34) return sGlass();
if (id == 35) return sGlassLine();
if (id == 36) return sGlassClear();
if (id == 37) return sObjLine();
if (id == 38) return sObjMorph();
if (id == 39) return sMapLine();
if (id == 40) return sEcho();
if (id == 41) return sClifford();
if (id == 42) return sHopf();
if (id == 43) return sCone();
if (id == 44) return sTess();
if (id == 45) return sCity();
if (id == 46) return sTwister();
if (id == 47) return sSpawn();
if (id == 48) return sDev();
return sFrame();
#endif
}
void main(){
gI = gl_InstanceID;
gIu = gI / NVi; gIv = gI - gIu * NVi;
gJ = gIu / 2; gFr = float(gIu - gJ * 2) * 0.5 + 0.25;
gV = (float(gIv) + 0.5) / float(NVi) - 0.5;
vec4 r0 = texelFetch(uPath, ivec2(gJ, 0), 0);
gR1 = texelFetch(uPath, ivec2(gJ, 1), 0);
gR2 = texelFetch(uPath, ivec2(gJ, 2), 0);
gAge = mod(uK - 1.0 - float(gJ), Mf);
gHd = gAge / Mf;
h1 = hsh(uint(gI)); h2 = hsh(uint(gI) + 7919U); h3 = hsh(uint(gI) * 3U + 17U);
gP = r0.xy; gT = r0.zw;
if (gR1.w < 0.5) { gP = uPen.xy; gT = vec2(1.0, 0.0); }
gN = vec2(-gT.y, gT.x);
float f = fract(uPhase);
float x = clamp((f - HOLD) / (1.0 - HOLD), 0.0, 1.0);
int sty = int(uSty + 0.5);
float w;
float keep = 1.0;
if (sty == 1) w = smoothstep(gHd * 0.6, gHd * 0.6 + 0.4, x);
else if (sty == 2) w = smoothstep(0.47, 0.53, x);
else if (sty == 3) { float dd = distance(gP, uPen.xy) / max(uView.x, uView.y); w = smoothstep(dd * 0.75, dd * 0.75 + 0.3, x); }
else if (sty == 4) {
float idx = uNew - gAge;
w = smoothstep(0.0, RAMP, idx + (gFr - 0.5) + aQ.x * 0.25);
if (idx < RAMP) {
float rank = clamp((RAMP - idx) / max(1.0, uOld + RAMP), 0.0, 1.0);
float e = 1.0 - uRet * 1.1;
keep = 1.0 - smoothstep(e, e + 0.1, rank);
}
}
else {
float jit = mix(0.28, 0.03, uSharp);
w = clamp(x * (1.0 + SP) - SP * ((1.0 - jit) * gHd + jit * h1), 0.0, 1.0); w = w * w * (3.0 - 2.0 * w);
}
float bulgeK = sty == 0 ? 1.0 : (sty == 3 ? 0.5 : (sty == 1 ? 0.25 : 0.0));
if (int(uTo + 0.5) == 48 && int(uFrom + 0.5) != 48 && gI >= ${tt} * NVi - 4096) { w = 1.0; bulgeK = 0.0; keep = 1.0; }
if (uDeep > 0.5 && (int(uFrom + 0.5) == 34 || int(uTo + 0.5) == 34) && sty != 2) {
float hc = clamp((gAge - (gFr - 0.5) - aQ.x * 0.25) / max(1.0, min(uK, Mf)), 0.0, 1.0);
w = smoothstep(hc * 0.55, hc * 0.55 + 0.45, x);
bulgeK = 0.0; keep = 1.0;
}
float E = 1.0;
gFold = 0.0; gF4 = vec4(0.0, 0.0, 0.0, 1e6);
if (uFold > 0.5 && uSharp > 0.5 && gR1.w > 0.5 && gR1.y > 0.0 && (int(uFrom + 0.5) == 1 || int(uTo + 0.5) == 1)) {
gF4 = texelFetch(uPath, ivec2(gJ, 4), 0);
if (gF4.w < 1e5) {
gFold = 1.0;
vec4 c0 = texelFetch(uPath, ivec2(gJ, 3), 0);
float lq = floor(gF4.z / 100.0 + 0.5);
gF4.z -= 100.0 * lq; gFlen = lq / 50.0 * uW;
vec2 ctr = c0.xy + c0.zw * (gFr - 0.5) * uDp + vec2(-c0.w, c0.z) * gV * uW * cos(gR1.x);
if (abs(dot(ctr - gF4.xy, vec2(cos(gF4.z), sin(gF4.z)))) < 0.1 * uW) E = 2.0;
}
}
gTq = (gFr - 0.5) + aQ.x * 0.25 * E;
gVc = gV + aQ.y * (0.5 / float(NVi)) * E;
int jn = gTq < 0.0 ? (gJ == 0 ? Mi - 1 : gJ - 1) : (gJ + 1 == Mi ? 0 : gJ + 1);
vec4 q0 = texelFetch(uPath, ivec2(jn, 0), 0);
float seam = gTq < 0.0 ? step(Mf - 1.5, gAge) : step(gAge, 0.5);
vec4 q1 = texelFetch(uPath, ivec2(jn, 1), 0);
float ok = gR1.w * q1.w * step(distance(q0.xy, gP), uDp * 1.6) * (1.0 - seam);
gPhiQ = ok > 0.5 ? mix(gR1.x, q1.x, abs(gTq)) : gR1.x;
gPhiN = q1.x; gJn = jn; gOk = ok;
gYq = ok > 0.5 ? mix(gR1.y, q1.y, abs(gTq)) : gR1.y;
if (ok > 0.5) {
if (gTq < 0.0) { gPq = mix(q0.xy, gP, gTq + 1.0); gTq2 = mix(q0.zw, gT, gTq + 1.0); }
else { gPq = mix(gP, q0.xy, gTq); gTq2 = mix(gT, q0.zw, gTq); }
} else { gPq = gP + gT * gTq * uDp; gTq2 = gT; }
gTq2 = normalize(gTq2 + vec2(1e-5, 0.0));
gNq = vec2(-gTq2.y, gTq2.x);
gUc = float(gJ) + 0.5 + gTq;
gX0 = vec3(gPq + gNq * gVc * uW, 0.0);
gC0 = vec3(gP + gT * (gFr - 0.5) * uDp + gN * gV * uW, 0.0);
float asp = uAsp[int(gR2.w)];
gUVp = 0.5 + (gC0.xy - gR2.xy) / vec2(gR2.z, gR2.z / asp);
gUVb = 0.5 + (gX0.xy - gR2.xy) / vec2(gR2.z, gR2.z / asp);
{
float sm = mod(float(gJ), SEGf);
vec2 q = vec2((sm + 0.5 + gTq) / SEGf - 0.5, gVc);
int j0 = gJ - int(sm);
if (texelFetch(uPath, ivec2(j0 < 0 ? j0 + Mi : j0, 0), 0).z < 0.0) q = -q;
float A = SEGf * uDp / uW;
gUVs = 0.5 + q * (A > asp ? vec2(1.0, asp / A) : vec2(A / asp, 1.0));
}
int idA = int(uFrom + 0.5); int idB = int(uTo + 0.5);
O A = stateOf(idA);
O B = A;
if (w > 0.0) B = stateOf(idB);
if (w >= 1.0) A = B;
if (uFrmN.z > 0.0) { A = lpMix(A); if (w > 0.0 && w < 1.0) B = lpMix(B); else B = A; }
float arc = sin(3.14159 * w);
vec3 bulge = vec3((vec2(h2, h3) - 0.5) * uW * 1.1, (h1 - 0.5) * uW * 1.4) * arc * bulgeK;
if (uSharp > 0.5) bulge = vec3(gNq * sin(gUc * 0.19 + uTime * 1.6) * uW * 0.16, uW * 0.42) * arc * bulgeK;
vec3 corner = mix(A.corner, B.corner, w);
vec3 cc = mix(A.centre, B.centre, w);
float sc0 = gR1.w * smoothstep(0.0, 0.16, uTime - gR1.z) * smoothstep(Mf, Mf - 22.0, gAge);
float sc = mix(A.gate < 0.0 ? sc0 : A.gate, B.gate < 0.0 ? sc0 : B.gate, w) * keep;
vec3 wp = cc + (corner - cc) * sc + bulge;
float solidW = float(idA == 1) * (1.0 - w) + float(idB == 1) * w;
float alpha = mix(A.alpha, B.alpha, w);
if (uPass > 0.5) {
vec3 m = toShadow(wp);
vQ = aQ; vTy = vec3(0.0, 0.0, -1.0); vShape = vec2(1.0); vMix = vec4(0.0, 1.0, 0.0, 1.0); vLit = vec4(1.0, 0.0, 0.0, 0.0); vAlt = vec4(0.0);
vUV = vec2(0.5); vCell = vec2(0.0); vRib = vec2(10.0, 0.0); vTint = vec3(1.0); vLine = PAPER; vPar = 0.0; vScr = vec2(0.0); vTrans = 0.0; vGl = vec4(0.0, 0.0, 1.0, 0.0); vClear = 0.0;
gl_Position = solidW < 0.5 || sc < 0.02 ? vec4(2.0, 2.0, 2.0, 1.0) : vec4(m.xy * 2.0, m.z * 2.0 - 1.0, 1.0);
return;
}
const float F = 1500.0;
vec2 ctr = uView * 0.5;
float zz = wp.z * smoothstep(0.0, 1.4, uPart > 0.5 ? uPartT + float(uPart > 1.5) * 9.0 : 0.0);
vec2 sp = ctr + uCam + (wp.xy - ctr - uCam) * F / (F - zz);
vScr = sp;
float depth = clamp(-(wp.z + (1.0 - gHd) * 3.0) / 1600.0, -0.99, 0.99);
gl_Position = vec4(sp.x / uView.x * 2.0 - 1.0, 1.0 - sp.y / uView.y * 2.0, mix(0.6, depth, alpha), 1.0);
if (gCarLow > 0.5) gl_Position.xy = (gl_Position.xy + 1.0) * uCarW.w - 1.0;
#ifdef END3D
if (gE3 > 0.5) gl_Position.z = gE3z;
#endif
vec2 fp = mix(A.corner.xy, B.corner.xy, w);
vUV = mix(A.uv, B.uv, w);
float wk = w < 0.5 ? A.work : B.work;
vCell = vec2(mod(wk, AT.x), floor(wk / AT.x));
vQ = aQ;
vTy = dvTy;
vShape = mix(A.shape, B.shape, w) * sc;
vMix = vec4(mix(A.round, B.round, w), alpha, mix(A.line, B.line, w), mix(A.face, B.face, w));
vLit = vec4(mix(A.lit, B.lit, w), mix(A.gloss, B.gloss, w), mix(A.tex, B.tex, w), mix(A.ridge, B.ridge, w));
vAlt = vec4(mix(A.col, B.col, w), solidW);
vTrans = mix(A.trans, B.trans, w);
vTint = mix(A.tint, B.tint, w);
vPar = mix(A.par, B.par, w);
vLine = mix(A.lineCol, B.lineCol, w);
vRib = vec2((mod(float(gJ), SEGf) + 0.5 + gTq) * uDp, gVc * uW);
vGl = vec4(mix(A.nrm, B.nrm, w), mix(A.glass, B.glass, w));
vClear = mix(A.clear, B.clear, w);
}`,Au=`#version 300 es
precision highp float;
uniform sampler2D uAtlas;
uniform float uW;
uniform float uSharp;
in vec2 vQ; in vec2 vUV; in vec2 vCell; in vec2 vShape; in vec2 vRib;
in vec4 vMix; in vec4 vLit; in vec4 vAlt; in vec3 vTint; in vec3 vLine; in float vPar; in vec2 vScr; in float vTrans;
in vec4 vGl; in float vClear;
in vec3 vTy; uniform sampler2D uTubeTy;
uniform float uTime; uniform vec2 uView;
uniform sampler2D uDAtlas;
uniform sampler2D uBAtlas;
uniform vec3 uLight;
uniform vec2 uTilt;
out vec4 o;
const vec3 PAPER = vec3(0.957, 0.945, 0.918);
float ph21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float pnoise(vec2 p){
vec2 i = floor(p), f = fract(p);
f = f * f * (3.0 - 2.0 * f);
return mix(mix(ph21(i), ph21(i + vec2(1.0, 0.0)), f.x), mix(ph21(i + vec2(0.0, 1.0)), ph21(i + vec2(1.0, 1.0)), f.x), f.y);
}
#ifdef END3D
uniform vec4 uE3S;
uniform vec4 uE3T;
uniform vec4 uE3U;
float e3H(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
float e3Dots(vec2 uvt, float wt, float id, float p, float k5, float rs){
float lvl = log2(max(wt, 1e-3) / uE3T.x), k = floor(lvl), fr = lvl - k, acc = 0.0;
for (int i = 0; i < 4; i++) {
float kk = k + float(i / 2), sc = exp2(kk), of = float(i - (i / 2) * 2) * 0.5;
vec2 g = uvt * sc + of * vec2(1.0, 0.618), ci = floor(g);
vec3 hp = vec3(ci, id * 3.0 + kk * 0.37 + of * 1.3);
float pr = i < 2 ? p * (1.0 - fr) : p * (pow(4.0, fr) - (1.0 - fr)) * 0.25;
if (e3H(hp) < pr) {
float cell = wt / sc, rr = uE3T.y * (0.8 + 0.4 * e3H(hp + 11.3)) * rs;
vec2 c = 0.5 + (vec2(e3H(hp + 3.1), e3H(hp + 7.7)) - 0.5) * clamp(1.0 - 2.0 * rr / cell, 0.0, 1.0);
acc = max(acc, clamp((rr - length(g - ci - c) * cell) * k5 + 0.5, 0.0, 1.0));
}
}
return acc;
}
#endif
void main(){
#ifdef END3D
if (vMix.x > 4.5) {
bool nd3 = (vMix.x > 5.5 && vMix.x < 6.5) || vMix.x > 7.5;
float d5 = (nd3 ? length(vQ) : abs(vQ.y)) * vShape.x, k5 = 1.0 / max(fwidth(d5), 1e-4);
bool sh3 = vMix.x > 6.5 && uE3S.x + abs(uE3S.y) + uE3S.z > 0.0;
float dr5 = vQ.y * vShape.x / max(vTint.x, 1e-3), dn5 = clamp(dr5, -1.0, 1.0), rn5 = min(length(vQ), 1.0);
float lam5 = vMix.x > 8.5 ? dot(vec3(vQ.x, -vQ.y, sqrt(1.0 - rn5 * rn5)), vec3(vTint.yz, vLine.y)) : dn5 * vTint.y + sqrt(1.0 - dn5 * dn5) * vTint.z, kl5 = 1.0 / max(fwidth(lam5), 1e-5);
float fs5 = clamp(1.0 / max(length(vec2(dFdx(vUV.x), dFdy(vUV.x))) * vTint.x * k5, 1e-4), 0.0, 1.0);
if (uE3U.w > 0.5 && vMix.x > 6.5 && vMix.x < 7.5) fs5 = clamp(vLine.z / k5, 0.0, 1.0);
float oe5 = vShape.x - 0.5;
if (sh3 && vMix.x < 7.5) oe5 = vLine.y;
float cl = clamp((d5 - vShape.y) * k5 + 0.5, 0.0, 1.0) * clamp((oe5 - d5) * k5 + 0.5, 0.0, 1.0);
float al = vMix.x > 6.5 ? max(cl, clamp((vShape.y - d5) * k5 + 0.5, 0.0, 1.0)) : cl;
if (vMix.x > 8.5) { cl = 0.0; al = clamp((vShape.x - d5) * k5 + 0.5, 0.0, 1.0); }
if (sh3 && (vMix.x < 7.5 || vMix.x > 8.5) && vTint.x > uE3T.z) {
bool tb = vMix.x < 7.5;
float p3, gr3, ov = tb ? abs(dr5) - 1.0 : -1.0, gm3 = smoothstep(uE3T.z, 2.0 * uE3T.z, vTint.x), id3 = floor(vUV.y + 0.5);
vec2 uvt = tb ? vec2(vUV.x, asin(dn5) + sign(dr5) * max(ov, 0.0)) : vQ * 1.3;
float wtD = vTint.x;
bool jt = !tb && vMix.x > 8.5 && uE3U.w > 0.5 && uE3U.y > 0.5 && vPar > 0.0;
float lamJ = 0.0, densJ = 0.0, wJ = 0.0; vec2 uvJ = vec2(0.0);
if (jt) {
vec2 pq = vQ * vShape.x, Tj = vec2(vGl.y, -vGl.x); float drj = dot(pq, vGl.xy) / max(vGl.z, 1e-3), dnj = clamp(drj, -1.0, 1.0), fsJ = vPar - 1e-3;
float into = dot(pq, Tj) * (vClear < 0.0 ? -1.0 : 1.0) / max(vGl.z, 1e-3);
wJ = (1.0 - smoothstep(0.9, 1.0, abs(drj))) * smoothstep(-0.6, 0.6, into);
lamJ = dnj * vGl.w + sqrt(1.0 - dnj * dnj) * vTrans;
float m3J = vTrans < 0.0 ? length(vec2(vGl.w, vTrans)) : abs(vGl.w), t3J = clamp(-lamJ / max(m3J, 0.05), 0.0, 1.0);
densJ = (uE3U.y < 1.5 ? mix(1.0, uE3U.z, smoothstep(0.14, 0.6, t3J)) : mix(uE3U.z, 1.0, pow(t3J, 1.5))) * (uE3U.y < 1.5 ? fsJ * smoothstep(0.25, 0.6, fsJ) : smoothstep(0.08, 0.3, clamp(fsJ / k5, 0.0, 1.0))) * smoothstep(uE3T.z, 2.0 * uE3T.z, vGl.z);
uvJ = vec2((vClear < 0.0 ? uE3T.w : 0.0) + dot(pq, Tj) / max(fsJ * vGl.z, 0.05 * vGl.z), asin(dnj));
if (abs(vLit.y) > 0.0) {
vec2 N2 = vec2(cos(vLit.x), sin(vLit.x)), T2 = vec2(N2.y, -N2.x); float w2 = abs(vLit.y), dr2 = dot(pq, N2) / max(w2, 1e-3), dn2 = clamp(dr2, -1.0, 1.0);
float in2 = dot(pq, T2) * (vLit.y < 0.0 ? -1.0 : 1.0) / max(w2, 1e-3), wB = (1.0 - smoothstep(0.9, 1.0, abs(dr2))) * smoothstep(-0.6, 0.6, in2);
float lamB = dn2 * vLit.z + sqrt(1.0 - dn2 * dn2) * vLit.w, m3B = vLit.w < 0.0 ? length(vLit.zw) : abs(vLit.z), t3B = clamp(-lamB / max(m3B, 0.05), 0.0, 1.0);
float densB = (uE3U.y < 1.5 ? mix(1.0, uE3U.z, smoothstep(0.14, 0.6, t3B)) : mix(uE3U.z, 1.0, pow(t3B, 1.5))) * (uE3U.y < 1.5 ? vLine.z * smoothstep(0.25, 0.6, vLine.z) : smoothstep(0.08, 0.3, clamp(vLine.z / k5, 0.0, 1.0))) * smoothstep(uE3T.z, 2.0 * uE3T.z, w2);
float sA = wJ * smoothstep(-0.6, 0.6, into - in2), sB = wB * smoothstep(-0.6, 0.6, in2 - into), sS = sA + sB;
if (sS > 1e-4) { densJ = (sA * densJ + sB * densB) / sS; lamJ = (sA * lamJ + sB * lamB) / sS; if (sB > sA) uvJ = vec2(1e4, 0.0); }
wJ = max(wJ, wB);
}
if (wJ <= 0.0) jt = false;
}
if (uE3U.y > 0.5) {
float m3 = tb ? (vTint.z < 0.0 ? length(vTint.yz) : abs(vTint.y)) : (vLine.y < 0.0 ? 1.0 : length(vTint.yz));
float t3 = clamp(-lam5 / max(m3, 0.05), 0.0, 1.0);
float dens = uE3U.y < 1.5 ? mix(1.0, uE3U.z, smoothstep(0.14, 0.6, t3)) : mix(uE3U.z, 1.0, pow(t3, 1.5));
if (tb) dens *= uE3U.y < 1.5 ? fs5 * smoothstep(0.25, 0.6, fs5) : smoothstep(0.08, 0.3, fs5);
if (tb && uE3U.y < 1.5) dens *= 1.0 - smoothstep(0.93, 0.97, abs(dr5));
dens *= gm3 * step(ov, 0.0);
if (jt) { dens = mix(dens, densJ, wJ); lam5 = mix(lam5, lamJ, wJ); kl5 = 1.0 / max(fwidth(lam5), 1e-5); if (wJ > 0.5 && uvJ.x < 9e3) { uvt = uvJ; wtD = vGl.z; id3 = abs(vClear) - 1.0; } }
gr3 = e3Dots(uvt, wtD, id3, min(1.0, dens * 1.5), k5, 1.0 + 1.3 * smoothstep(0.55, 1.0, dens)) * clamp(-lam5 * kl5 + 0.5, 0.0, 1.0);
} else {
float sa = 1.0 - smoothstep(-0.4, 0.25, lam5), sb = abs(uE3S.y) * (uE3S.y > 0.0 ? 1.0 - vLine.x : vLine.x);
if (tb) {
p3 = uE3S.x * sa + sb + uE3S.z * (1.0 - smoothstep(0.3, 3.5, min(vUV.x, uE3T.w - vUV.x)));
p3 *= fs5 * smoothstep(0.25, 0.6, fs5);
if (ov <= 0.0) p3 *= 1.0 - smoothstep(0.93, 0.97, abs(dr5));
else p3 *= uE3S.w * pow(max(1.0 - ov / 0.5, 0.0), 2.0);
} else p3 = uE3S.x * sa + sb + uE3S.z;
gr3 = e3Dots(uvt, vTint.x, id3, clamp(p3, 0.0, 1.0) * gm3, k5, 1.0);
}
if (!tb) gr3 *= al;
cl = max(cl, gr3); al = max(al, gr3);
}
if (al <= 0.002) discard;
o = vec4(vAlt.rgb * cl, al);
return;
}
if (vMix.x > 2.5) {
bool nd = vMix.x >= 4.0;
float f3 = clamp((vMix.x - (nd ? 4.0 : 3.0)) / 0.98, 0.0, 1.0);
float lo3 = max(2.0 * f3 - 1.0, 0.0);
float x3 = clamp((1.0 - (nd ? length(vQ) : abs(vQ.y))) / (1.0 - lo3 + 1e-4), 0.0, 1.0);
float c3 = min(1.0, 2.2 * f3) * x3 * (2.0 - x3);
if (c3 <= 0.002) discard;
o = vec4(vAlt.rgb * c3, vMix.y * c3);
return;
}
#endif
vec2 p = vQ * vShape;
float r = min(vShape.x, vShape.y);
vec2 q = max(abs(p) - (vShape - r), 0.0);
float aa = clamp(r - length(q) + 0.5, 0.0, 1.0);
float cov = mix(1.0, aa, min(vMix.x, 1.0));
if (vMix.x > 1.5) { if (aa < 0.5) discard; cov = 1.0; }
if (cov <= 0.002) discard;
vec2 uv = clamp(vUV, vec2(0.004), vec2(0.996));
float shade = 1.0;
vec3 layC = vec3(-1.0);
if (vPar > 0.01) {
vec2 AT2 = vec2(${$t}.0, ${uo}.0);
float flatW = step(texture(uDAtlas, (vCell + vec2(0.5)) / AT2).r + texture(uDAtlas, (vCell + vec2(0.25, 0.7)) / AT2).r + texture(uDAtlas, (vCell + vec2(0.75, 0.3)) / AT2).r, 0.01);
#define HGT(q) mix(texture(uDAtlas, (vCell + clamp(q, 0.004, 0.996)) / AT2).r, dot(texture(uAtlas, (vCell + clamp(q, 0.004, 0.996)) / AT2).rgb, vec3(0.3, 0.59, 0.11)) * 0.25, flatW)
vec2 dir = uTilt * 0.08 * vPar * (1.0 - flatW * 0.6);
const int NS = 12;
float lay = 1.0 / float(NS);
float cur = 1.0;
vec2 q = uv + dir * 0.5;
float hgt = HGT(q);
for (int i = 0; i < NS; i++) {
if (hgt >= cur) break;
cur -= lay; q -= dir * lay;
hgt = HGT(q);
}
uv = clamp(q, vec2(0.004), vec2(0.996));
float e = 0.006;
float hx = HGT(uv + vec2(e, 0.0)) - HGT(uv - vec2(e, 0.0));
float hy = HGT(uv + vec2(0.0, e)) - HGT(uv - vec2(0.0, e));
float S = mix(14.0, 22.0, flatW);
vec3 nrm = normalize(vec3(-hx * S, -hy * S, 1.0));
vec3 L = normalize(vec3(uLight.xy - vScr, 150.0));
float dif = max(dot(nrm, L), 0.0);
float spc = pow(max(dot(nrm, normalize(L + vec3(0.0, 0.0, 1.0))), 0.0), 40.0);
float sh = 0.0;
vec2 ld = normalize(L.xy + vec2(1e-4)) * 0.012;
float h0 = HGT(uv);
for (int i = 1; i <= 8; i++) {
float hi = HGT(uv + ld * float(i));
sh = max(sh, clamp((hi - h0 - float(i) * 0.012) * 10.0, 0.0, 1.0));
}
float lit = 0.28 + 1.15 * dif - 0.5 * sh + 0.55 * spc;
shade = mix(1.0, lit, clamp(vPar, 0.0, 1.0));
if (vPar > 1.2 && flatW < 0.5) {
vec2 uv0 = clamp(vUV, 0.004, 0.996);
vec2 sh = uTilt * 0.07;
vec2 fq = clamp(uv0 - sh, 0.004, 0.996);
float m = smoothstep(0.3, 0.7, texture(uDAtlas, (vCell + fq) / AT2).b);
vec2 bq = clamp(uv0 + sh * 0.4, 0.004, 0.996);
vec4 bg = texture(uBAtlas, (vCell + bq) / AT2);
vec3 fgc = texture(uAtlas, (vCell + fq) / AT2).rgb;
vec3 bgc = bg.a > 0.5 ? bg.rgb : texture(uAtlas, (vCell + bq) / AT2).rgb;
float ms = smoothstep(0.3, 0.7, texture(uDAtlas, (vCell + clamp(uv0 - sh * 1.6 + normalize(vScr - uLight.xy + 1e-4) * 0.025, 0.004, 0.996)) / AT2).b);
bgc *= 0.78 - 0.4 * ms;
layC = mix(bgc, fgc * (0.9 + 0.35 * dif + 0.3 * spc), m);
}
#undef HGT
}
vec3 tc = vec3(0.0);
if (layC.x >= 0.0) tc = layC * vTint;
else if (vLit.z != 0.0) tc = textureLod(uAtlas, (vCell + uv) / vec2(${$t}.0, ${uo}.0), 0.0).rgb * vTint * shade;
float pw = vAlt.a * uSharp;
float fib = 0.5;
if (pw != 0.0) fib = pnoise(vRib * vec2(0.3, 1.5)) * 0.6 + pnoise(vRib * 2.4) * 0.4;
float thru = mix(0.4, 0.1 + 0.68 * vTrans, pw) + 0.16 * (fib - 0.5) * pw;
if (vMix.w < 0.0) tc = mix(PAPER, mix(PAPER * 0.97, tc, thru), uSharp);
vec3 col = mix(vAlt.rgb, tc, vLit.z);
if (vTrans < -1.001) {
vec2 gq = floor(vScr / 1.3);
float sn = fract(sin(dot(gq + floor(uTime * 24.0) * vec2(17.0, 59.0), vec2(12.9898, 78.233))) * 43758.5453);
col = mix(col, vec3(step(0.5, sn) * 0.85 + 0.05), clamp(-vTrans - 1.0, 0.0, 1.0));
}
col *= 1.0 + pw * 0.08 * (fib - 0.5);
float line = max(step(uW * 0.5 - 1.3, abs(vRib.y)), step(vRib.x, 1.3));
col = mix(col, vLine, line * step(0.98, vMix.z) * (1.0 - pw));
col = mix(col, PAPER * 1.05, step(uW * 0.5 - 1.6, abs(vRib.y)) * pw * 0.8);
vec3 lc = col * vLit.x + vLit.y;
col = mix(lc, (1.0 - exp(-1.25 * lc)) * 1.22, step(0.001, vLit.y + abs(vLit.x - 1.0)) * 0.0 + clamp(abs(vLit.x - 1.0) * 4.0, 0.0, 1.0));
col *= mix(1.0, 0.62 + 0.5 * (1.0 - vQ.y * vQ.y), vLit.w);
if (vGl.w > 0.001) {
vec3 n = normalize(vGl.xyz); if (n.z < 0.0) n = -n;
vec3 L = normalize(vec3(uLight.xy - vScr, uLight.z + 0.25 * max(uView.x, uView.y)));
float fr = pow(1.0 - n.z, 2.5);
vec3 r = reflect(vec3(0.0, 0.0, -1.0), n);
float sAx = dot(r.xy, normalize(L.xy + vec2(1e-3, 0.0))) * 1.4 + r.y * 0.8 + uTime * 0.07;
float sBx = (r.x - r.y) * 0.9 + n.x * 0.6 - uTime * 0.05;
vec3 str = vec3(0.0);
for (int c = 0; c < 7; c++) {
float t = float(c) / 6.0, k = 1.0 + (t - 0.5) * 0.3;
float v = 1.7 * pow(0.5 + 0.5 * sin(sAx * 6.0 * k + 1.3), 14.0) + 1.1 * pow(0.5 + 0.5 * sin(sAx * 15.0 * k - 0.7), 22.0) + 0.9 * pow(0.5 + 0.5 * sin(sBx * 5.0 * k + 2.1), 12.0);
str += v * max(vec3(0.0), 1.0 - abs(vec3(t - 1.0, t - 0.5, t)) * 2.2);
}
str /= vec3(1.9, 2.8, 1.9);
vec3 film = 0.5 + 0.5 * cos(6.2832 * (fr * 1.3 + dot(n.xy, L.xy) * 0.7 + uTime * 0.05 + vec3(0.0, 0.33, 0.67)));
float spc = pow(max(dot(n, normalize(L + vec3(0.0, 0.0, 1.0))), 0.0), 120.0);
vec3 g = str * (0.3 + 1.2 * fr) * mix(vec3(1.0), film, 0.35) + film * 0.1 * fr + vec3(1.0) * (pow(fr, 2.4) * 1.6 + spc * 1.6) + col * 0.05 * (1.0 - fr);
if (vClear > 0.001) {
vec2 fd = (vScr - uLight.xy) / (uW * 2.0); float lens = exp(-dot(fd, fd));
vec2 bs = (uv - 0.5) * (1.0 - 0.28 * lens), off = vec2(n.x, -n.y) * 0.13;
vec3 ph = vec3(0.0);
for (int c = 0; c < 3; c++) ph[c] = texture(uAtlas, (vCell + clamp(0.5 + bs + off * (0.7 + 0.3 * float(c)), 0.004, 0.996)) / vec2(${$t}.0, ${uo}.0))[c];
vec3 gc = ph * vTint * (1.0 - 0.3 * fr) + film * pow(fr, 1.4) * 0.6 + str * 0.2 * fr + vec3(1.0) * (pow(fr, 3.0) * 0.9 + spc * 1.3);
g = mix(g, gc, vClear);
}
col = mix(col, g, vGl.w);
}
if (vTy.z > -0.5) {
float sid = floor(vTy.z * 0.5 + 0.01), fl = vTy.z - sid * 2.0 > 0.5 ? -1.0 : 1.0;
float tu = vTy.x + vQ.x * 0.62 / 420.0, tv = fract((vTy.y + fl * vQ.y * 0.2) / 6.2831853 * 3.0);
float ink = texture(uTubeTy, vec2(tu, (sid + clamp(tv, 0.02, 0.98)) / 3.0)).r;
col = mix(col, vec3(0.975, 0.968, 0.95) - col, ink);
}
o = vec4(col * cov, vMix.y * cov);
}`,vv=`#version 300 es
precision highp float;
uniform highp sampler2D uShadow;
uniform vec2 uView;
uniform vec3 uLight;
uniform float uSolid;
in vec2 vUv;
out vec4 o;
void main(){
vec2 p = vec2(vUv.x, 1.0 - vUv.y) * uView;
vec2 uv = (p - uView * 0.5) / (uView * 2.0) + 0.5;
float s = 0.0;
for (int k = 0; k < 16; k++) {
float a = float(k) * 2.39996;
float r = sqrt((float(k) + 0.5) / 16.0) * 3.2 / 1024.0;
s += step(texture(uShadow, uv + vec2(cos(a), sin(a)) * r).r + 0.006, 0.5);
}
s /= 16.0;
vec2 d = p - uLight.xy;
float d2 = dot(d, d) + uLight.z * uLight.z;
float R = max(uView.x, uView.y) * 0.55;
float e = (1.0 / (1.0 + d2 / (R * R))) * (uLight.z * inversesqrt(d2));
float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
vec3 c = vec3(0.150, 0.146, 0.140) * e * (1.0 - 0.86 * s) * uSolid + n * 0.006 * uSolid;
o = vec4(max(c, 0.0), 1.0);
}`,Ae=`#version 300 es
layout(location=0) in vec2 aQ;
out vec2 vUv;
void main(){ vUv = aQ * 0.5 + 0.5; gl_Position = vec4(aQ, 0.0, 1.0); }`,hv=`#version 300 es
precision highp float;
uniform sampler2D uPrev;
uniform float uKeep;
in vec2 vUv;
out vec4 o;
void main(){ o = vec4(max(texture(uPrev, vUv).rgb * uKeep - 0.006, 0.0), 1.0); }`,mv=`#version 300 es
precision highp float;
uniform sampler2D uImg;
uniform float uAnalog, uTime;
uniform vec2 uRes;
uniform float uInv, uBoost;
uniform vec3 uSunG;
uniform float uDroste;
uniform float uDpr;
uniform vec3 uGrade;
uniform vec3 uBeat;
uniform float uDark;
uniform float uGlare;
uniform float uCine;
uniform vec4 uCar;
uniform vec4 uCarL;
uniform vec4 uCarW;
uniform float uKPat;
uniform float uLPn;
uniform vec4 uBokP;
uniform sampler2D uMax;
uniform vec2 uMaxOn;
in vec2 vUv;
out vec4 o;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float hu(ivec2 q, int f){ uint x = uint(q.x) * 1597334677U ^ uint(q.y) * 3812015801U ^ uint(f) * 2654435769U; x ^= x >> 15; x *= 2246822519U; x ^= x >> 13; x *= 3266489917U; x ^= x >> 16; return float(x) / 4294967295.0; }
float vn(vec2 p, int f){
vec2 i = floor(p), u = fract(p); u = u * u * (3.0 - 2.0 * u);
ivec2 q = ivec2(i);
return mix(mix(hu(q, f), hu(q + ivec2(1, 0), f), u.x), mix(hu(q + ivec2(0, 1), f), hu(q + ivec2(1, 1), f), u.x), u.y);
}
float grain(vec2 p, int f){ return ((vn(p, f) - 0.5) * 0.68 + (vn(p * 2.07 + 13.1, f + 7) - 0.5) * 0.32) * 2.6; }
float toneL(vec3 s){ float Y = dot(s, vec3(0.2126, 0.7152, 0.0722)); float Yc = max(Y - 0.006, 0.0); return clamp(Yc < 0.5 ? Yc * 0.96 : 0.48 + (Yc - 0.5) * 1.55, 0.0, 1.0); }
float toneAt(vec2 u){ return toneL(texture(uImg, u).rgb); }
float hk(float k, int s){ return hu(ivec2(int(k) * 7 + s, int(k) * 13 + s * 3), 4242 + s); }
float hot(vec2 u, float th){ return smoothstep(th, th + 0.08, dot(texture(uImg, u).rgb, vec3(0.2126, 0.7152, 0.0722))); }
vec3 gfxT(int tr, vec3 m, float Yc, vec2 cq, float dark, float alt){
vec3 INK = vec3(0.03), PAP = vec3(0.94, 0.935, 0.92);
if (tr == 1) return vec3(1.0) - m;
if (tr == 2) { float th = 0.42 + (vn(cq * 0.9, 5) - 0.5) * 0.18; return Yc > th ? PAP : INK; }
if (tr == 3) {
float B = 3.0;
vec2 g = (floor(cq / B) + 0.5) * B;
vec2 ug = g * uDpr / uRes;
float q0 = floor(toneAt(ug) * 3.0 + 0.5), qx = floor(toneAt(ug + vec2(B * uDpr / uRes.x, 0.0)) * 3.0 + 0.5), qy = floor(toneAt(ug + vec2(0.0, B * uDpr / uRes.y)) * 3.0 + 0.5);
vec2 f = fract(cq / B);
bool ln = (q0 != qx && f.x > 0.6) || (q0 != qy && f.y > 0.6);
return alt > 0.5 ? (ln ? INK : PAP) : (ln ? PAP : INK);
}
if (tr == 4) {
float line = step(fract(cq.x / 2.6), 0.34);
bool subj = dark > 0.5 ? Yc > 0.42 : Yc < 0.42;
return dark > 0.5 ? (subj ? mix(PAP, INK, line) : INK) : (subj ? mix(INK, PAP * 0.92, line) : PAP);
}
if (tr == 5) {
float B = 6.0;
vec2 g = (floor(cq / B) + 0.5) * B;
float Lc = toneAt(g * uDpr / uRes);
float r = B * 0.5 * sqrt(dark > 0.5 ? Lc : 1.0 - Lc) * 0.98;
bool on = length(cq - g) < r;
return dark > 0.5 ? (on ? PAP : INK) : (on ? INK : PAP);
}
if (tr == 6) { vec2 g = floor(cq / 7.0); return mod(g.x + g.y, 2.0) < 1.0 ? vec3(0.78) : vec3(0.93); }
if (tr == 8) {
float th = 0.5, s = Yc < th ? Yc / th : (1.0 - Yc) / (1.0 - th);
float e1 = toneAt((cq + vec2(1.6, 0.0)) * uDpr / uRes), e2 = toneAt((cq + vec2(0.0, 1.6)) * uDpr / uRes);
bool edge = (Yc > th) != (e1 > th) || (Yc > th) != (e2 > th);
return edge ? PAP : vec3(0.02 + 0.86 * s * s);
}
if (tr == 9) {
float P = 4.0, row = (floor(cq.y / P) + 0.5) * P;
float Lc = toneAt(vec2(cq.x, row) * uDpr / uRes);
float w = dark > 0.5 ? Lc : 1.0 - Lc;
bool on = abs(fract(cq.y / P) - 0.5) < w * 0.5;
return dark > 0.5 ? (on ? PAP : INK) : (on ? INK : PAP);
}
if (tr == 7) {
vec2 off = vec2(16.0, -7.0) * (alt > 0.5 ? 1.0 : -1.0);
float e = toneAt((cq + off) * uDpr / uRes);
bool es = dark > 0.5 ? e > 0.42 : e < 0.42, ms = dark > 0.5 ? Yc > 0.42 : Yc < 0.42;
return (!ms && es) ? (dark > 0.5 ? vec3(0.4) : vec3(0.6)) : m;
}
return m;
}
float isle(vec2 cq, float k){ return vn(cq * 0.0062 + vec2(k * 3.17, uBeat.y * 0.1), 900) * 0.72 + vn(cq * 0.019 + vec2(1.7, k * 1.3), 901) * 0.28; }
float nearSubj(vec2 cq, float dark){
float m = 0.0;
for (int i = 0; i < 4; i++) { float a = float(i) * 1.5708 + 0.4; vec2 o = vec2(cos(a), sin(a)) * 9.0; float t = toneAt((cq + o) * uDpr / uRes); m = max(m, dark > 0.5 ? t : 1.0 - t); }
return smoothstep(0.25, 0.5, m);
}
int gfxPick(vec2 cq, vec2 S, float Yc, out float rule, out float alt){
rule = 0.0; alt = 0.0;
int tpl = int(uBeat.z + 0.5);
if (uBeat.x < 0.0 || tpl == 0) return 0;
float k = uBeat.x;
float h2 = hk(k, 2);
alt = step(0.5, hk(k, 4));
float subj = uDark > 0.5 ? step(0.42, Yc) : step(Yc, 0.42);
if (tpl == 1) {
float v = isle(cq, k), th = 0.5 + 0.06 * (h2 - 0.5);
rule = 1.0 - smoothstep(0.0, fwidth(v) * 1.1, abs(v - th));
return v > th ? 1 : 0;
}
if (tpl == 2) return subj > 0.5 ? 5 : 0;
if (tpl == 3) return subj > 0.5 ? 4 : 3;
if (tpl == 4) return nearSubj(cq, uDark) > 0.5 ? 5 : 2;
if (tpl == 5) { float v = isle(cq, k + 7.0); return (v > 0.6 && subj < 0.5) ? 6 : 3; }
if (tpl == 6) return 7;
if (tpl == 7) return 2;
if (tpl == 8) return 8;
if (tpl == 9) return 1;
if (tpl == 10) return 9;
if (tpl == 11) return subj > 0.5 ? 4 : 0;
return 0;
}
const float B4[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);
float carV(vec2 fc, float paper){
float cd = uCar.y;
ivec2 g = ivec2(floor(fc / cd));
vec2 pc = (vec2(g) + 0.5) * cd;
vec4 s0 = texelFetch(uImg, g, 0);
float m0 = step(0.5, s0.g), ln0 = m0 * step(s0.g, 0.8);
float sf0 = m0 * (1.0 - ln0);
float acc = s0.r * sf0 * 2.0, wt = sf0 * 2.0, nb = 0.0, edge = 0.0, th = 0.014, acA = 0.0, wtA = 0.0;
vec2 db = vec2(0.0), dm = vec2(0.0);
for (int i = 0; i < 4; i++) {
ivec2 d = i == 0 ? ivec2(1, 0) : i == 1 ? ivec2(-1, 0) : i == 2 ? ivec2(0, 1) : ivec2(0, -1);
vec4 s = texelFetch(uImg, max(g + d, ivec2(0)), 0);
float m = step(0.5, s.g), sf = m * step(0.8, s.g), dz = s.b - s0.b;
float same = sf * step(abs(dz), th);
acc += s.r * same; wt += same; nb += m; acA += s.r * sf; wtA += sf;
if (i == 0 || i == 2) { db.x = dz; dm.x = sf; }
else {
float a = db.x * dm.x, c = dz * sf;
if (max(a, c) > th && (a + c > th || dm.x * sf < 0.5)) edge = 1.0;
}
}
float lum = ln0 > 0.5 ? acA / max(wtA, 1e-3) : acc / max(wt, 1e-3);
if (nb > 2.5 && m0 < 0.5) { m0 = 1.0; edge = 0.0; lum = acA / max(wtA, 1e-3); }
if (ln0 > 0.5) edge = 0.0;
float d01 = (dot(pc / uRes, vec2(0.47, -0.88)) + 0.88) / 1.35;
float devS = max(0.0, (1.0 - uCar.z) * 1.6 - (1.0 - d01) * 0.9);
float dens;
if (m0 < 0.5) {
vec2 dl = pc - uCarL.xy;
float bl = max(uCarL.w / (1.0 + dot(dl, dl) / (uCarL.z * uCarL.z)) - devS, paper > 0.5 ? 0.02 : 0.0);
vec2 tl = (uCarL.xy - pc) / cd;
for (int k = 1; k <= 4; k++) { ivec2 qq = g + ivec2(floor(tl * (0.042 * float(k)) + 0.5)); if (texelFetch(uImg, max(qq, ivec2(0)), 0).g > 0.5) bl = 0.0; }
if (nb > 0.5) bl = 0.0;
{ float tf = smoothstep(40.0, 110.0, (uRes.y - pc.y) / uDpr); if (paper < 0.5) bl *= tf; else if (bl > 0.0) bl = mix(1.0, bl, tf); }
dens = bl < 0.1 ? 0.0 : bl < 0.26 ? 2.0 : bl < 0.46 ? 4.0 : 8.0;
if (paper > 0.5 && bl > 0.0) dens = dens < 1.0 ? 12.0 : dens < 3.0 ? 14.0 : 16.0;
} else {
lum -= devS;
dens = lum <= 0.0 ? 0.0 : lum < 0.16 ? 2.0 : lum < 0.32 ? 4.0 : lum < 0.5 ? 8.0 : lum < 0.68 ? 12.0 : lum < 0.84 ? 14.0 : 16.0;
if (edge > 0.5) dens = 0.0;
}
ivec2 ip = g & 3;
float v = B4[ip.x + ip.y * 4] < dens ? 1.0 : 0.0;
if (ln0 > 0.5 && devS < 0.3) v = dens >= 8.0 ? 0.0 : 1.0;
if (uCarW.w > 0.5) { float d = abs(dot(pc - uCarW.xy, vec2(0.4695, -0.8829))); if (abs(d - uCarW.z) < cd) v = 1.0; }
return v;
}
uniform vec4 uCarO;
float lnLum(vec2 p){ return dot(texture(uImg, p / uRes).rgb, vec3(0.3333)); }
uniform float uCarT;
float lnB(vec2 p){ vec3 c = texture(uImg, p / uRes).rgb; float l = dot(c, vec3(0.3333)), d = c.b - c.r; return l > 0.022 && !(l > 0.08 && d > 0.012 * l && d < 0.055 * l) ? 1.0 : 0.0; }
float carOutT(vec2 fc){
float f = lnB(fc) * 1.5;
for (int i = 0; i < 8; i++) {
float a = float(i) * 0.7853982;
f += lnB(fc + vec2(cos(a + 0.2), sin(a + 0.2)) * uCarO.y) * 1.6;
f += lnB(fc + vec2(cos(a + 0.6), sin(a + 0.6)) * uCarO.y * 0.72);
f += lnB(fc + vec2(cos(a + 0.05), sin(a + 0.05)) * uCarO.y * 0.4) * 0.6;
}
f /= 1.5 + 8.0 * 3.2;
return 1.0 - smoothstep(uCarO.z, uCarO.z + 0.1, abs(f - 0.5));
}
float carOut(vec2 fc){
if (uCarT > 0.5) return carOutT(fc);
const float TH = 0.022;
float f = step(TH, lnLum(fc)) * 1.5;
for (int i = 0; i < 8; i++) {
float a = float(i) * 0.7853982;
f += step(TH, lnLum(fc + vec2(cos(a + 0.2), sin(a + 0.2)) * uCarO.y)) * 1.6;
f += step(TH, lnLum(fc + vec2(cos(a + 0.6), sin(a + 0.6)) * uCarO.y * 0.72));
f += step(TH, lnLum(fc + vec2(cos(a + 0.05), sin(a + 0.05)) * uCarO.y * 0.4)) * 0.6;
}
f /= 1.5 + 8.0 * 3.2;
return 1.0 - smoothstep(uCarO.z, uCarO.z + 0.1, abs(f - 0.5));
}
float grainAmt(float l, float shadow){ return smoothstep(0.0, 0.18, l + shadow) * (1.0 - smoothstep(0.7, 1.0, l)) * (0.55 + 0.45 * (1.0 - abs(l * 2.0 - 0.9))); }
void main(){
float an = uAnalog; float dg = 1.0 - an;
vec2 px = 1.0 / uRes;
float g2 = uGrade.x, g3 = uGrade.y, g4 = uGrade.z;
vec2 uv = vUv + vec2(sin(uTime * 1.7) * 0.35, sin(uTime * 2.3 + 1.0) * 0.55 + sin(uTime * 13.0) * 0.12) * px * max(g3, uCine * 1.4);
vec3 c = texture(uImg, uv).rgb;
float dk = (0.75 * uGrade.y + 0.7 * uGrade.z) * (1.0 - 0.7 * uKPat);
if (dk > 0.001) {
vec2 lc = mix(uRes * 0.5, uSunG.xy, clamp(uSunG.z, 0.0, 1.0));
vec2 dv = gl_FragCoord.xy - lc;
float dl = length(dv);
vec2 off = dv / max(dl, 1.0) * (0.45 + 1.9 * dl / uRes.y) * max(uDpr, 1.0) * dk / uRes;
c.r = texture(uImg, uv - off).r;
c.b = texture(uImg, uv + off).b;
}
float sh = dg * 1.2;
c.r = mix(c.r, texture(uImg, vUv + vec2(px.x * sh, 0.0)).r, dg);
c.b = mix(c.b, texture(uImg, vUv - vec2(px.x * sh, 0.0)).b, dg);
c *= 1.0 - dg * 0.07 * (0.5 + 0.5 * sin(gl_FragCoord.y * 3.14159 * 0.5));
vec3 mxv = uMaxOn.x > 0.5 ? texelFetch(uMax, ivec2(gl_FragCoord.xy) / 8, 0).rgb : vec3(1.0, 1.0, 0.0);
vec3 dbgV = vec3(0.0);
if (uCarO.x > 0.001 && mxv.g >= 0.02 && (uCarT > 0.5 || mxv.b <= 0.0245)) { dbgV.b = 1.0; c = max(c, vec3(0.925, 0.918, 0.895) * carOut(gl_FragCoord.xy) * uCarO.x); }
float n = h(floor(gl_FragCoord.xy / 1.5) + fract(uTime * 7.0) * 91.0) - 0.5;
c += n * 0.05 * an * (1.0 - clamp(uGrade.x + uGrade.y + uGrade.z, 0.0, 1.0));
vec2 q = vUv - 0.5;
c *= mix(1.0, 1.0 - 0.45 * dot(q, q) * 2.0, an);
c = mix(c, c * vec3(1.03, 1.0, 0.93) + 0.012, an);
if (g2 + g3 + g4 > 0.001) {
float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
float th = mix(0.6, 0.22, g4);
float R = uRes.y * mix(0.010, 0.016, g4);
vec3 bl = vec3(0.0), blr = vec3(0.0), wr = vec3(0.0);
bool blOn = g3 + g4 > 0.0 && 1.0 - uCarO.w * uCarO.x != 0.0 && 1.0 - uKPat != 0.0 && mxv.r >= th - 0.002;
if (blOn) dbgV.r = 1.0;
if (blOn) for (int i = 0; i < 12; i++) {
float a = float(i) * 2.39996 + uTime * 0.0;
float r = (float(i) + 1.0) / 12.0 * R;
vec3 s = texture(uImg, uv + vec2(cos(a), sin(a)) * r * px).rgb;
float sl = dot(s, vec3(0.2126, 0.7152, 0.0722));
vec3 e = s * smoothstep(th, th + 0.25, sl);
bl += e;
vec3 sp = clamp(abs(fract((1.0 - float(i) / 11.0) * 0.66 + vec3(0.0, 2.0 / 3.0, 1.0 / 3.0)) * 6.0 - 3.0) - 1.0, 0.0, 1.0);
blr += dot(e, vec3(0.3333)) * sp; wr += sp;
}
bl /= 12.0; blr /= max(wr, vec3(1e-3));
bl *= 1.0 - uCarO.w * uCarO.x; blr *= 1.0 - uCarO.w * uCarO.x; bl *= 1.0 - uKPat; blr *= 1.0 - uKPat;
bl *= 1.0 - smoothstep(th - 0.1, th + 0.2, lum);
vec3 c2 = mix(c, vec3(lum), 0.07);
c2 = 0.03 + c2 * 0.93;
c2 = c2 / (1.0 + 0.12 * c2) * 1.1;
vec3 c3 = c * 0.72 + c * c * (3.0 - 2.0 * c) * 0.28;
c3 = c3 / (1.0 + 0.18 * max(c3 - 0.6, 0.0));
float mid = smoothstep(0.15, 0.45, lum) * (1.0 - smoothstep(0.55, 0.9, lum));
c3 *= mix(vec3(1.0), vec3(1.035, 1.0, 0.965), mid);
c3 += mix(bl, blr, 0.65) * 0.55;
vec3 c4 = max(c - 0.012, 0.0) * 1.03;
c4 += mix(bl * vec3(0.85, 0.9, 1.0), blr, 0.3) * 0.78;
c = c * (1.0 - g2 - g3 - g4) + c2 * g2 + c3 * g3 + c4 * g4;
if (uCine < 1.0) {
vec2 cp = gl_FragCoord.xy / max(uDpr, 1.0);
int fr = int(floor(uTime * 24.0));
float lc = dot(c, vec3(0.2126, 0.7152, 0.0722));
vec3 gr = vec3(0.0);
if (g2 > 0.001) gr += vec3(grain(cp / 1.05, 3)) * 0.072 * (0.55 + 0.45 * grainAmt(lc, 0.08)) * smoothstep(0.02, 0.12, lc) * g2;
if (g3 > 0.001) {
float m = grain(cp / 1.5, fr);
vec3 ch = vec3(grain(cp / 1.5 + 31.7, fr + 101), grain(cp / 1.5 + 57.3, fr + 211), grain(cp / 1.5 + 83.9, fr + 307));
gr += (vec3(m) * 0.78 + ch * 0.22) * 0.062 * grainAmt(lc, 0.03) * g3;
}
if (g4 > 0.001) {
float m = grain(cp / 2.7, fr);
float cg = grain(cp / 2.7 + 41.3, fr + 409);
gr += (vec3(m) + vec3(cg, -cg * 0.4, -cg * 0.6) * 0.18) * (0.075 * grainAmt(lc, 0.0) + 0.011) * g4;
}
c += gr * (1.0 - uCine);
}
}
if (uDroste > 0.001) {
float asp = uRes.x / uRes.y;
vec2 cu = (vUv - 0.5) * vec2(asp, 1.0);
vec3 acc = vec3(0.0);
for (int k = 1; k <= 6; k++) {
float sc = pow(2.1, float(k));
float an = float(k) * 0.42 + uTime * 0.07;
vec2 qv = mat2(cos(an), sin(an), -sin(an), cos(an)) * (cu * sc);
vec2 su = qv / vec2(asp, 1.0) + 0.5;
if (su.x > 0.0 && su.x < 1.0 && su.y > 0.0 && su.y < 1.0) acc += texture(uImg, su).rgb * pow(0.78, float(k));
}
c += acc * uDroste;
}
if (uCine > 0.001) {
int fq = int(floor(uTime * 24.0));
vec2 cq = gl_FragCoord.xy / max(uDpr, 1.0);
float Y = dot(c, vec3(0.2126, 0.7152, 0.0722));
vec3 ch = c - vec3(Y);
float Yc = max(Y - 0.006, 0.0);
Yc = Yc < 0.5 ? Yc * 0.96 : 0.48 + (Yc - 0.5) * 1.55;
Yc *= 1.0 + (hu(ivec2(7, 3), fq) - 0.5) * 0.07;
vec3 m = vec3(clamp(Yc, 0.0, 1.0)) + ch * 0.3 * smoothstep(0.15, 0.6, Y);
int trP = 0;
{ float rule, alt; vec3 m0 = m; int tr = gfxPick(cq, uRes / max(uDpr, 1.0), clamp(Yc, 0.0, 1.0), rule, alt); trP = tr; if (tr > 0) m = gfxT(tr, m, clamp(Yc, 0.0, 1.0), cq, uDark, alt);
if (uBokP.x > 0.5 && tr == 1) m = max((vec3(1.0) - m0) * (1.0 - uBokP.y), m0 * uBokP.z); m = mix(m, vec3(dot(m, vec3(0.3333)) > 0.5 ? 0.03 : 0.94), clamp(rule, 0.0, 1.0)); }
if (uCar.x > 0.5) { float cvv = carV(gl_FragCoord.xy, trP == 1 ? 1.0 : 0.0); m = mix(vec3(0.03), vec3(0.94, 0.935, 0.92), cvv); }
vec2 qv = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
m *= 1.0 - (1.0 - uCar.x) * (1.0 - 0.6 * uKPat) * (trP == 1 ? 0.14 : 0.32) * smoothstep(0.22, 0.9, length(qv * vec2(1.2, 0.92) + vec2(0.0, 0.03)));
float gq = grain(cq / 1.15, fq + 900) * 0.7 + grain(gl_FragCoord.xy / 1.3, fq + 1700) * 0.35;
float lm = dot(m, vec3(0.3333));
m += gq * (0.011 + 0.074 * smoothstep(0.02, 0.35, lm) * (1.0 - 0.4 * smoothstep(0.85, 1.0, lm))) * (1.0 - 0.45 * uCar.x);
if (uBokP.x > 0.5 && uBokP.w < 0.0) { float ta = 1.0 - texelFetch(uImg, ivec2(gl_FragCoord.xy), 0).a; float gb = grain(cq / 1.9, fq + 2300) * 0.75 + grain(cq / 3.1, fq + 2900) * 0.4; m += gb * (-uBokP.w) * 0.16 * smoothstep(0.0, 0.5, ta); }
if (uBokP.x > 0.5 && uBokP.w > 0.0) { float gb = grain(cq / 1.9, fq + 2300) * 0.75 + grain(cq / 3.1, fq + 2900) * 0.4; m += gb * uBokP.w * (0.012 + 0.15 * smoothstep(0.03, 0.55, lm) * (1.0 - 0.5 * smoothstep(0.9, 1.0, lm))); }
vec2 cell = floor(cq / 48.0);
float hh = hu(ivec2(cell), fq + 333);
if (hh < 0.004) {
vec2 sp = (cell + vec2(hu(ivec2(cell) + 11, fq), hu(ivec2(cell) + 29, fq))) * 48.0;
m = mix(m, vec3(hh < 0.0022 ? 0.95 : 0.0), (1.0 - smoothstep(0.6, 1.7, length(cq - sp))) * 0.8);
}
c = mix(c, m, uCine);
}
if (uGlare > 0.001 && mxv.r >= mix(0.94, 0.8, uGrade.z) - 0.002) {
dbgV.g = 1.0;
float gs = 0.0, hth = mix(0.94, 0.8, uGrade.z);
for (int k = 1; k <= 6; k++) {
float d = float(k) * 2.1 * max(uDpr, 1.0);
float w = 1.0 - float(k) / 7.0;
vec2 ox = vec2(d * px.x, 0.0), oy = vec2(0.0, d * px.y);
gs += w * w * (hot(uv + ox, hth) + hot(uv - ox, hth) + hot(uv + oy, hth) + hot(uv - oy, hth));
}
c += vec3(0.95, 0.97, 1.0) * gs * 0.16 * uGlare;
}
c *= 1.0 + uBoost;
c = mix(c, vec3(1.0) - c, uInv);
if (uLPn > 0.0) c = mix(c, texture(uImg, vUv).rgb, uLPn);
o = vec4(max(c, 0.0), 1.0);
if (uMaxOn.y > 0.5) o = vec4(dbgV, 1.0);
}`,dv=`#version 300 es
precision highp float;
uniform sampler2D uImg;
uniform ivec2 uSz;
out vec4 o;
void main(){
ivec2 b = ivec2(gl_FragCoord.xy) * 8;
float ml = 0.0, mm = 0.0, mn = 1.0;
for (int y = 0; y < 8; y++) for (int x = 0; x < 8; x++) {
vec3 c = texelFetch(uImg, min(b + ivec2(x, y), uSz - 1), 0).rgb;
ml = max(ml, dot(c, vec3(0.2126, 0.7152, 0.0722)));
float m = dot(c, vec3(0.3333)); mm = max(mm, m); mn = min(mn, m);
}
o = vec4(min(1.0, (floor(ml * 255.0) + 1.0) / 255.0), min(1.0, (floor(mm * 255.0) + 1.0) / 255.0), max(0.0, (ceil(mn * 255.0) - 1.0) / 255.0), 1.0);
}`,pv=`#version 300 es
precision highp float;
uniform sampler2D uImg;
uniform ivec2 uSz;
uniform ivec3 uDir;
out vec4 o;
void main(){
ivec2 p = ivec2(gl_FragCoord.xy);
vec3 m = vec3(0.0, 0.0, 1.0);
for (int i = -8; i <= 8; i++) {
if (abs(i) > uDir.z) continue;
vec3 s = texelFetch(uImg, clamp(p + uDir.xy * i, ivec2(0), uSz - 1), 0).rgb;
m.rg = max(m.rg, s.rg); m.b = min(m.b, s.b);
}
o = vec4(m, 1.0);
}`,xv=`#version 300 es
precision highp float;
uniform vec4 uKA;
uniform vec4 uKB;
uniform vec4 uKC;
uniform vec4 uKD;
uniform vec4 uKE;
out vec4 o;
vec2 cmul(vec2 a, vec2 b){ return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }
vec2 cdiv(vec2 a, vec2 b){ return vec2(a.x * b.x + a.y * b.y, a.y * b.x - a.x * b.y) / max(dot(b, b), 1e-20); }
void main(){
float ta = uKA.x, tb = uKA.y, Lr = uKD.x, La = uKD.y;
vec2 d = gl_FragCoord.xy - uKB.xy; float r = max(length(d), 1e-3);
float lw = log(r / uKE.x) + uKA.z, an = atan(d.y, d.x) + uKA.w;
float k = floor(lw / Lr); lw -= k * Lr; an -= k * La;
float mw = exp(lw);
vec2 w = mw * vec2(cos(an), sin(an)), om = vec2(1.0, 0.0) - w;
vec2 z = cdiv(uKC.xy - cmul(uKC.zw, w), om);
float dz = length(uKC.xy - uKC.zw) / max(dot(om, om), 1e-12) * mw / r;
float n = 0.0; int fl = 0;
if (z.y < 0.0 || z.y > ta) fl = 1;
else {
vec2 lz = z + 1.0, llz = z - 1.0;
float sl = tb / ta, kk = 7.2 - (1.95 - ta) * 15.0, kq = (2.0 * ta - 1.95) / 4.0;
for (int i = 0; i < 36; i++) {
z.x += sl * z.y; z.x = mod(z.x + 1.0, 2.0) - 1.0; z.x -= sl * z.y;
float sx = z.x + tb * 0.5;
if (z.y >= ta * 0.5 + kq * sign(sx) * (1.0 - exp(-kk * abs(sx)))) z = vec2(-tb, ta) - z;
float ir = 1.0 / max(dot(z, z), 1e-20);
z = vec2(-tb + z.x * ir, ta - z.y * ir); dz *= ir; n += 1.0;
if (z.y < 0.0 || z.y > ta) { fl = 1; break; }
vec2 dd = z - llz; if (dot(dd, dd) < 1e-6) { fl = 2; break; }
llz = lz; lz = z;
}
}
float Dr = n + k - uKA.z / Lr;
float v = 1.0;
if (fl == 1) { float dep = z.y < 0.0 ? -z.y : z.y - ta; v = smoothstep(uKD.z - 0.7, uKD.z + 0.7, dep / max(dz, 1e-20)); }
else if (fl == 2) { float par = mod(n + k + uKD.w, 2.0); v = Dr > uKB.w ? 1.0 : Dr <= uKB.z ? par : 0.0; }
else v = Dr > uKB.w ? 1.0 : 0.0;
o = vec4(vec3(0.985, 0.98, 0.962) * uKE.y * v, 1.0);
}`,gv=`#version 300 es
precision highp float;
uniform sampler2D uTypeTex;
uniform vec2 uView;
uniform float uDprT;
uniform vec4 uTy;
out vec4 o;
const vec3 D_PAPER = vec3(0.925, 0.918, 0.895);
const vec2 GKP = vec2(-0.894427191, 4.788854382), GKQ = vec2(0.894427191, 1.211145618);
const float GKLN = 5.774542;
vec2 gcm(vec2 a, vec2 b){ return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }
vec2 gcd(vec2 a, vec2 b){ return vec2(a.x * b.x + a.y * b.y, a.y * b.x - a.x * b.y) / max(dot(b, b), 1e-30); }
vec2 gcj(vec2 a){ return vec2(a.x, -a.y); }
void gkPush(vec2 na, vec2 nb, vec2 nc, vec2 nd, bool e, inout vec4 M0, inout vec4 M1, inout bool f){
vec2 a = M0.xy, b = M0.zw, c = M1.xy, d = M1.zw;
if (e) { a = gcj(a); b = gcj(b); c = gcj(c); d = gcj(d); }
M0 = vec4(gcm(na, a) + gcm(nb, c), gcm(na, b) + gcm(nb, d));
M1 = vec4(gcm(nc, a) + gcm(nd, c), gcm(nc, b) + gcm(nd, d));
f = f != e;
}
vec2 gkInv(vec4 M0, vec4 M1, bool f, vec2 u){ vec2 z = gcd(gcm(M1.zw, u) - M0.zw, M0.xy - gcm(M1.xy, u)); return f ? gcj(z) : z; }
vec2 gkScr(vec2 w, float Z, vec2 ro){ vec2 zt = gcm(gcd(w - GKP, w - GKQ), ro) * Z; return uView * 0.5 + vec2(zt.x, -zt.y); }
vec2 gkW(vec2 s, float Z, vec2 ro){ vec2 zt = gcd(vec2(s.x - uView.x * 0.5, uView.y * 0.5 - s.y) / Z, ro); return gcd(GKP - gcm(zt, GKQ), vec2(1.0, 0.0) - zt); }
float gkHoleC(vec2 s, float Z, vec2 ro, out vec2 C, out float dL){
vec2 w = gkW(s, Z, ro);
vec4 M0 = vec4(1.0, 0.0, 0.0, 0.0), M1 = vec4(0.0, 0.0, 1.0, 0.0); bool f = false; int kind = 2;
C = vec2(0.0); dL = 0.0;
for (int i = 0; i < 30; i++) {
if (abs(w.x) > 1.0) { kind = 1; break; }
float n = floor((w.y + 1.0) * 0.5);
if (n != 0.0) { w.y -= 2.0 * n; gkPush(vec2(1.0, 0.0), vec2(0.0, -2.0 * n), vec2(0.0), vec2(1.0, 0.0), false, M0, M1, f); }
if (w.x < 0.0) { w.x = -w.x; gkPush(vec2(-1.0, 0.0), vec2(0.0), vec2(0.0), vec2(1.0, 0.0), true, M0, M1, f); }
if (w.y < 0.0) { w.y = -w.y; gkPush(vec2(1.0, 0.0), vec2(0.0), vec2(0.0), vec2(1.0, 0.0), true, M0, M1, f); }
vec2 dv = w - vec2(1.0); float r2 = dot(dv, dv);
if (r2 < 1.0) { w = vec2(1.0) + dv / r2; gkPush(vec2(1.0, 1.0), vec2(-1.0, 0.0), vec2(1.0, 0.0), vec2(-1.0, 1.0), true, M0, M1, f); continue; }
kind = 0; break;
}
if (kind == 2) return -1.0;
float th = atan(w.y, w.x), sg = w.x < 0.0 ? -1.0 : 1.0;
vec2 nf = kind == 0 ? vec2(cos(th), sin(th)) : vec2(sg, w.y);
vec2 qa = kind == 0 ? vec2(cos(th - 0.3), sin(th - 0.3)) : nf - vec2(0.0, 0.5), qb = kind == 0 ? vec2(cos(th + 0.3), sin(th + 0.3)) : nf + vec2(0.0, 0.5);
vec2 S0 = gkScr(gkInv(M0, M1, f, nf), Z, ro), Sa = gkScr(gkInv(M0, M1, f, qa), Z, ro), Sb = gkScr(gkInv(M0, M1, f, qb), Z, ro);
vec2 b = Sa - S0, c = Sb - S0;
float d = 2.0 * (b.x * c.y - b.y * c.x), bb = dot(b, b), cc = dot(c, c);
if (abs(d) < 1e-6 * (bb + cc)) { vec2 t = Sb - Sa; dL = abs(dot(s - S0, normalize(vec2(-t.y, t.x)))); return 1e6; }
C = S0 + vec2(c.y * bb - b.y * cc, b.x * cc - c.x * bb) / d;
return length(C - S0);
}
void main(){
ivec2 ts = textureSize(uTypeTex, 0), ip = ivec2(gl_FragCoord.xy);
float a = texelFetch(uTypeTex, ivec2(ip.x, ts.y - 1 - ip.y), 0).r;
if (a < 0.003) discard;
vec2 s = vec2(gl_FragCoord.x, float(ts.y) - gl_FragCoord.y) / uDprT;
float mv = min(uView.x, uView.y);
float Z = mv / 0.62 * exp(GKLN * uTy.x);
float ang = uView.x > uView.y ? 1.5708 : 0.0;
vec2 ro = vec2(cos(ang), sin(ang));
vec2 C; float dL;
float R = gkHoleC(s, Z, ro, C, dL);
if (R < 0.0) discard;
float dE = R > 9e5 ? dL : R - length(s - C);
float band = min(0.03 * R, 0.022 * mv) * step(2.5, R);
float m = band + 5.0 + max(0.0, 0.9 * mv - R) + (1.0 - uTy.y) * min(R, 1.5 * max(uView.x, uView.y));
float aa = 0.7 / uDprT;
a *= smoothstep(m - aa, m + aa, dE);
if (a < 0.003) discard;
o = vec4(D_PAPER * a, a);
}`,yv=`#version 300 es
precision highp float;
precision highp usampler2D;
uniform sampler2D uAtlas;
uniform usampler2D uTxt;
uniform vec2 uView;
uniform vec2 uRes;
uniform float uDprT;
uniform vec4 uTy;
out vec4 o;
const vec3 D_PAPER = vec3(0.925, 0.918, 0.895);
const vec2 GKP = vec2(-0.894427191, 4.788854382), GKQ = vec2(0.894427191, 1.211145618);
const float GKLN = 5.774542;
vec2 gcm(vec2 a, vec2 b){ return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }
vec2 gcd(vec2 a, vec2 b){ return vec2(a.x * b.x + a.y * b.y, a.y * b.x - a.x * b.y) / max(dot(b, b), 1e-30); }
vec2 gcj(vec2 a){ return vec2(a.x, -a.y); }
void gkPush(vec2 na, vec2 nb, vec2 nc, vec2 nd, bool e, inout vec4 M0, inout vec4 M1, inout bool f){
vec2 a = M0.xy, b = M0.zw, c = M1.xy, d = M1.zw;
if (e) { a = gcj(a); b = gcj(b); c = gcj(c); d = gcj(d); }
M0 = vec4(gcm(na, a) + gcm(nb, c), gcm(na, b) + gcm(nb, d));
M1 = vec4(gcm(nc, a) + gcm(nd, c), gcm(nc, b) + gcm(nd, d));
f = f != e;
}
vec2 gkInv(vec4 M0, vec4 M1, bool f, vec2 u){ vec2 z = gcd(gcm(M1.zw, u) - M0.zw, M0.xy - gcm(M1.xy, u)); return f ? gcj(z) : z; }
vec2 gkScr(vec2 w, float Z, vec2 ro){ vec2 zt = gcm(gcd(w - GKP, w - GKQ), ro) * Z; return uView * 0.5 + vec2(zt.x, -zt.y); }
vec2 gkW(vec2 s, float Z, vec2 ro){ vec2 zt = gcd(vec2(s.x - uView.x * 0.5, uView.y * 0.5 - s.y) / Z, ro); return gcd(GKP - gcm(zt, GKQ), vec2(1.0, 0.0) - zt); }
const float CELL = 320.0;
const vec2 ATL = vec2(2560.0, 2240.0);
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
int txt(int k){ int L = textureSize(uTxt, 0).x; return int(texelFetch(uTxt, ivec2(((k % L) + L) % L, 0), 0).r); }
vec2 cellBase(int idx){ return vec2(float(idx % 8), float(idx / 8)) * CELL; }
void main(){
vec2 s = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uDprT;
float mv = min(uView.x, uView.y), e = uTy.y;
int mode = int(uTy.z + 0.5);
float Z = mv / 0.62 * exp(GKLN * uTy.x);
float angV = uView.x > uView.y ? 1.5708 : 0.0;
vec2 ro = vec2(cos(angV), sin(angV));
vec2 w = gkW(s, Z, ro);
vec4 M0 = vec4(1.0, 0.0, 0.0, 0.0), M1 = vec4(0.0, 0.0, 1.0, 0.0); bool f = false; int kind = 2;
for (int i = 0; i < 30; i++) {
if (abs(w.x) > 1.0) { kind = 1; break; }
float n = floor((w.y + 1.0) * 0.5);
if (n != 0.0) { w.y -= 2.0 * n; gkPush(vec2(1.0, 0.0), vec2(0.0, -2.0 * n), vec2(0.0), vec2(1.0, 0.0), false, M0, M1, f); }
if (w.x < 0.0) { w.x = -w.x; gkPush(vec2(-1.0, 0.0), vec2(0.0), vec2(0.0), vec2(1.0, 0.0), true, M0, M1, f); }
if (w.y < 0.0) { w.y = -w.y; gkPush(vec2(1.0, 0.0), vec2(0.0), vec2(0.0), vec2(1.0, 0.0), true, M0, M1, f); }
vec2 dv = w - vec2(1.0); float r2 = dot(dv, dv);
if (r2 < 1.0) { w = vec2(1.0) + dv / r2; gkPush(vec2(1.0, 1.0), vec2(-1.0, 0.0), vec2(1.0, 0.0), vec2(-1.0, 1.0), true, M0, M1, f); continue; }
kind = 0; break;
}
float th = atan(w.y, w.x), sg = w.x < 0.0 ? -1.0 : 1.0;
vec2 nf = kind == 0 ? vec2(cos(th), sin(th)) : vec2(sg, w.y);
vec2 qa = kind == 0 ? vec2(cos(th - 0.3), sin(th - 0.3)) : nf - vec2(0.0, 0.5), qb = kind == 0 ? vec2(cos(th + 0.3), sin(th + 0.3)) : nf + vec2(0.0, 0.5);
vec2 S0 = gkScr(gkInv(M0, M1, f, nf), Z, ro), Sa = gkScr(gkInv(M0, M1, f, qa), Z, ro), Sb = gkScr(gkInv(M0, M1, f, qb), Z, ro);
vec2 b = Sa - S0, c = Sb - S0;
float dd = 2.0 * (b.x * c.y - b.y * c.x), bb = dot(b, b), cc = dot(c, c);
bool ok = kind != 2 && abs(dd) > 1e-6 * (bb + cc);
vec2 C = ok ? S0 + vec2(c.y * bb - b.y * cc, b.x * cc - c.x * bb) / dd : s;
float R = ok ? length(C - S0) : 1.0;
float band = min(0.03 * R, 0.022 * mv) * step(2.5, R);
vec2 q = (s - C) / R;
float rq = length(q);
vec2 ctr = uView * 0.5;
int off = int(h21(floor((C - ctr) / R * 8.0 + 0.5)) * 997.0);
vec2 cont = vec2(0.0), uv = vec2(0.0);
int idx = 0;
float sizePx = 0.0, vis = 0.0, stroke = 8.0, minPx = 8.0;
if (mode == 3) {
vec2 up = C - ctr;
up = dot(up, up) > 1e-6 * R * R ? normalize(up) : vec2(0.0, -1.0);
vec2 rt = vec2(-up.y, up.x);
vec2 lq = vec2(dot(q, rt), dot(q, up));
float mx = max(max(abs(lq.x), abs(lq.y)), 1e-6);
vec2 p = lq * (rq / mx);
uv = vec2(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5);
cont = uv;
idx = 26 + txt(off);
sizePx = 2.0 * R; stroke = 24.0; minPx = 14.0;
vis = (ok && R < 9e5) ? step(rq, 1.0 - (band + 4.0) / R) : 0.0;
} else if (mode == 4) {
float hH = 0.24, r0 = 1.0 - (band + 4.0) / R, rm = r0 - hH * 0.5;
float N = max(6.0, floor(6.2831853 * rm / (hH * 0.62)));
float u2 = (atan(q.y, q.x) / 6.2831853 + 0.5) * N;
float k2 = floor(u2);
uv = vec2(u2 - k2, (r0 - rq) / hH);
cont = vec2(u2, uv.y);
idx = txt(off + int(k2));
sizePx = hH * R;
vis = (ok && R < 9e5) ? step(0.0, uv.y) * step(uv.y, 1.0) : 0.0;
} else {
vec2 wf = kind == 0 ? w : vec2(abs(w.x) - 1.0, abs(mod(w.y + 1.0, 2.0) - 1.0));
vec2 g3 = wf * 3.0, c3 = floor(g3);
uv = vec2(g3.x - c3.x, 1.0 - (g3.y - c3.y));
cont = vec2(g3.x, -g3.y);
idx = txt(int(h21(c3 + 7.0) * 997.0));
vec2 S1 = gkScr(gkInv(M0, M1, f, w + vec2(1e-3, 0.0)), Z, ro), Sw = gkScr(gkInv(M0, M1, f, w), Z, ro);
sizePx = length(S1 - Sw) / 1e-3 / 3.0;
vis = kind == 2 ? 0.0 : 1.0;
}
float thr = minPx / max(e * e, 1e-4);
vis *= smoothstep(thr, thr * 1.6, sizePx);
vec2 at = (cellBase(idx) + clamp(uv, 0.0, 1.0) * CELL) / ATL;
vec2 gx = dFdx(cont) * CELL / ATL, gy = dFdy(cont) * CELL / ATL;
float a = textureGrad(uAtlas, at, gx, gy).r;
float mag = 1.0 / max(max(length(gx * ATL), length(gy * ATL)), 1e-4);
vec2 ga = vec2(dFdx(a), dFdy(a));
float dEdge = (a - 0.5) / max(length(ga), 1e-4);
float line = 1.0 - smoothstep(0.55, 1.45, abs(dEdge));
float k = smoothstep(3.5, 6.0, stroke * mag);
float al = mix(a, line, k) * vis;
if (al < 0.003) discard;
o = vec4(D_PAPER * al, al);
}`,Tv=`#version 300 es
precision highp float;
uniform sampler2D uTypeTex;
uniform sampler2D uOld;
uniform sampler2D uFrame;
uniform vec4 uRect;
uniform vec2 uRes;
uniform float uK;
uniform vec3 uAb;
uniform float uWeave;
uniform int uLaw;
out vec4 o;
float ink(sampler2D t, vec2 uv){
if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return 0.0;
return clamp(1.0 - dot(texture(t, uv).rgb, vec3(0.2126, 0.7152, 0.0722)) / 0.945, 0.0, 1.0);
}
float hsh(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hsh(i), hsh(i + vec2(1.0, 0.0)), f.x), mix(hsh(i + vec2(0.0, 1.0)), hsh(i + vec2(1.0, 1.0)), f.x), f.y); }
float tr(vec2 s){ vec2 u = (s - uRect.xy) / uRect.zw; return max(ink(uOld, u) - ink(uTypeTex, u), 0.0); }
float matter(vec2 fc){
float y = dot(texture(uFrame, clamp(fc / uRes, 0.0, 1.0)).rgb, vec3(0.2126, 0.7152, 0.0722));
return uAb.y > 0.5 ? y : 1.0 - y;
}
vec2 toForm(float d){
vec2 g = vec2(0.0);
for (int i = 0; i < 8; i++) {
float an = float(i) * 0.7853982;
vec2 dir = vec2(cos(an), sin(an));
g += dir * (matter(gl_FragCoord.xy + dir * 26.0 * d) + 0.7 * matter(gl_FragCoord.xy + dir * 70.0 * d));
}
g.y = -g.y;
float l = length(g);
return l > 0.04 ? g / l : vec2(0.0);
}
vec2 rot(vec2 v, float a){ float c = cos(a), s = sin(a); return vec2(c * v.x - s * v.y, s * v.x + c * v.y); }
void main(){
vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
vec2 uv = (p - uRect.xy) / uRect.zw;
if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) discard;
float aB = ink(uTypeTex, uv);
if (uWeave > 0.5 && aB + ink(uTypeTex, uv + vec2(5.0 * uAb.z) / uRect.zw) + ink(uTypeTex, uv - vec2(5.0 * uAb.z) / uRect.zw) > 0.0) {
float d = uAb.z, S0 = min(uRect.z, uRect.w);
float side = smoothstep(0.47, 0.53, vn(p / (0.21 * S0) + 3.7));
float m0 = matter(gl_FragCoord.xy), mD = m0, iD = aB;
for (int i = 0; i < 8; i++) {
float an = float(i) * 0.7853982;
vec2 o2 = vec2(cos(an), sin(an));
mD = max(mD, matter(gl_FragCoord.xy + o2 * 3.0 * d));
iD = max(iD, ink(uTypeTex, uv + vec2(o2.x, -o2.y) * 3.5 * d / uRect.zw));
}
float front = max(aB, (iD - aB) * smoothstep(0.3, 0.55, m0));
float back = aB * (1.0 - smoothstep(0.25, 0.5, mD));
aB = mix(front, back, side);
}
float a = aB;
if (uAb.x > 0.0 && uAb.x < 1.0) {
float t = uAb.x, d = uAb.z;
float tt = t * t * (3.0 - 2.0 * t);
vec2 C = uRect.xy + 0.5 * uRect.zw;
float S = min(uRect.z, uRect.w);
vec2 cell = floor(p / (2.0 * d));
float h = hsh(cell), h2 = hsh(cell + 17.0);
float end = 1.0 - smoothstep(0.8, 1.0, t);
float e = 0.0;
if (uLaw == 1) {
float r = (1.5 + 13.0 * tt) * d, b = tr(p - vec2(0.0, 10.0 * tt * d));
for (int i = 0; i < 8; i++) { float an = float(i) * 0.7853982 + h * 0.8; b += tr(p - vec2(0.0, 10.0 * tt * d) + vec2(cos(an), sin(an)) * r * (0.55 + 0.45 * hsh(cell + float(i)))); }
b /= 9.0;
e = smoothstep(0.1 + 0.75 * t * t, 0.16 + 0.8 * t * t, b + 0.06 * (vn(p / (9.0 * d)) - 0.5)) * end;
} else if (uLaw == 2) {
vec2 gn = toForm(d);
e = tr(p - gn * tt * (16.0 + 120.0 * h) * d + (vec2(h, h2) - 0.5) * 6.0 * tt * d);
e *= step(t * 1.15, h2 + 0.15 * (1.0 - t)) * end * (1.0 - clamp(matter(gl_FragCoord.xy), 0.0, 1.0) * smoothstep(0.3, 0.9, t));
} else if (uLaw == 3) {
float n = 0.7 * vn(p / (42.0 * d)) + 0.3 * vn(p / (11.0 * d));
float bt = 0.04 + 0.62 * n;
if (t < bt) {
float near = smoothstep(bt - 0.07, bt, t);
e = tr(p);
if (near > 0.0) for (int i = 0; i < 4; i++) { float an = float(i) * 1.5707963; e = max(e, near * tr(p + vec2(cos(an), sin(an)) * 1.8 * d)); }
} else {
float u = t - bt;
e = tr(p + vec2(sin(p.y * 0.07 / d + h * 6.283) * 5.0 * u * 8.0, 150.0 * u) * d) * step(0.78, h2) * (1.0 - smoothstep(0.08, 0.36, u));
}
e *= end;
} else if (uLaw == 4) {
float an = 6.283 * vn(p / (120.0 * d)) + 0.5;
vec2 dir = vec2(cos(an), sin(an)), nr = vec2(-dir.y, dir.x);
float st = 3.0 * tt * d;
for (int i = -4; i <= 4; i++) e = max(e, tr(p + dir * float(i) * st) * (1.0 - 0.1 * abs(float(i))));
float lane = hsh(vec2(floor(dot(p, nr) / (1.6 * d)), floor(dot(p, dir) / (26.0 * d))));
e *= step(0.75 * tt, lane) * (1.0 - smoothstep(0.55, 1.0, t) * step(lane, 0.9)) * end;
} else if (uLaw == 5) {
float col = hsh(vec2(floor(p.x / (2.0 * d)), 3.0));
float len = tt * 9.0 * d * (0.4 + 0.9 * col);
for (int i = 0; i < 8; i++) {
float k = float(i);
e = max(e, tr(p + vec2(sin(k * 0.8 + p.x * 0.03 / d) * k * 0.7 * tt * d, k * len)) * (1.0 - smoothstep(0.35, 1.0, t) * (1.0 - k / 8.0) * 1.4));
}
e *= step(0.5 * tt, col + 0.2) * end;
} else if (uLaw == 6) {
float g = 16.0 * d, kq = 1.0 - 0.93 * tt;
vec2 f = (fract(p / g + 0.5) - 0.5) * g;
vec2 sv = p + vec2(f.x / kq - f.x, 0.0), sh = p + vec2(0.0, f.y / kq - f.y);
vec2 fv = (fract(sv / g + 0.5) - 0.5) * g, fh = (fract(sh / g + 0.5) - 0.5) * g;
float ev = abs(f.x / kq) <= 0.5 * g && abs(fv.x) <= abs(fv.y) ? tr(sv) : 0.0;
float eh = abs(f.y / kq) <= 0.5 * g && abs(fh.y) < abs(fh.x) ? tr(sh) : 0.0;
e = max(ev, eh) * (1.0 - smoothstep(0.7, 1.0, t)) * end;
} else if (uLaw == 7 || uLaw == 8) {
vec2 q = p - C;
float r = length(q);
float ang = uLaw == 7 ? 1.7 * tt * exp(-r / (0.45 * S)) : 1.3 * tt * sin(r / (46.0 * d)) * exp(-r / (0.8 * S));
vec2 gn = toForm(d);
e = tr(C + rot(q, -ang) - gn * tt * (10.0 + 90.0 * h) * d);
e *= step(t * 1.2, h2 + 0.3 * (1.0 - t)) * end * (1.0 - clamp(matter(gl_FragCoord.xy), 0.0, 1.0) * smoothstep(0.35, 0.9, t));
} else if (uLaw == 9) {
vec2 q = p - C;
float r = length(q);
float ang = tt * 2.6 * (70.0 * d) / (r + 50.0 * d);
e = tr(C + rot(q, -ang) * (1.0 + 0.25 * tt));
float star = hsh(floor(p / (1.5 * d)));
e *= mix(1.0, step(0.86, star) * 1.6, smoothstep(0.15, 0.7, t)) * end;
} else if (uLaw == 10) {
vec2 q = p - C;
float kq = 1.0 - 0.985 * tt;
e = tr(C + rot(q, 0.9 * tt) / kq) * (1.0 - smoothstep(0.75, 1.0, t)) * end;
} else if (uLaw == 11) {
float lv = tt * 3.0, l0 = floor(lv), fr = lv - l0;
vec2 q = (p - uRect.xy) / uRect.zw;
for (int i = 0; i < 2; i++) {
float n = exp2(l0 + float(i));
vec2 ti = floor(q * n), tq = fract(q * n);
if (mod(ti.x, 2.0) > 0.5) tq.x = 1.0 - tq.x;
if (mod(ti.y, 2.0) > 0.5) tq.y = 1.0 - tq.y;
e += tr(uRect.xy + tq * uRect.zw) * (i == 0 ? 1.0 - fr : fr);
}
e *= mix(1.0, step(0.45 * t, h2), smoothstep(0.5, 1.0, t)) * end;
} else {
vec2 u = vec2(cos(0.4887), -sin(0.4887)), nr = vec2(-u.y, u.x);
float dd = dot(p - C, nr), kq = 1.0 - 0.985 * tt;
float sdist = dd / kq;
e = abs(sdist) < 0.75 * length(uRect.zw) ? tr(p + nr * (sdist - dd)) : 0.0;
e = min(1.0, e * (1.0 + 2.0 * tt)) * (1.0 - smoothstep(0.85, 1.0, t)) * end;
}
float c = max(aB - ink(uOld, uv), 0.0);
a = clamp(aB - c * (1.0 - smoothstep(0.05, 0.7, t)) + e, 0.0, 1.0);
}
o = vec4(vec3(a * uK), 1.0);
}`,bv=`#version 300 es
precision highp float;
uniform vec4 uKA;
uniform vec4 uKC;
uniform vec2 uN;
out vec4 o;
vec2 cmul(vec2 a, vec2 b){ return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }
vec2 cdiv(vec2 a, vec2 b){ return vec2(a.x * b.x + a.y * b.y, a.y * b.x - a.x * b.y) / max(dot(b, b), 1e-30); }
void main(){
float ta = uKA.x, tb = uKA.y, Lr = uKA.z;
float th = 6.2831853 * gl_FragCoord.x / uN.x, l = Lr * gl_FragCoord.y / uN.y;
vec2 w = exp(l) * vec2(cos(th), sin(th));
vec2 it = vec2(-tb, ta);
vec2 A = -uKC.zw, B = uKC.xy, C = vec2(-1.0, 0.0), D = vec2(1.0, 0.0);
vec2 z = cdiv(cmul(A, w) + B, cmul(C, w) + D);
int fl = 0;
if (z.y < 0.0 || z.y > ta) fl = 1;
else {
vec2 lz = z + 1.0, llz = z - 1.0;
float sl = tb / ta, kk = 7.2 - (1.95 - ta) * 15.0, kq = (2.0 * ta - 1.95) / 4.0;
for (int i = 0; i < 40; i++) {
float x0 = z.x;
z.x += sl * z.y; z.x = mod(z.x + 1.0, 2.0) - 1.0; z.x -= sl * z.y;
float dl = 2.0 * floor((z.x - x0) * 0.5 + 0.5); z.x = x0 + dl;
A += dl * C; B += dl * D;
float sx = z.x + tb * 0.5;
if (z.y >= ta * 0.5 + kq * sign(sx) * (1.0 - exp(-kk * abs(sx)))) { z = it - z; A = -A + cmul(it, C); B = -B + cmul(it, D); }
z = it + cdiv(vec2(1.0, 0.0), z);
vec2 A2 = cmul(it, A) + C, B2 = cmul(it, B) + D; C = A; D = B; A = A2; B = B2;
float s = max(max(length(A), length(B)), max(length(C), length(D))); A /= s; B /= s; C /= s; D /= s;
if (z.y < 0.0 || z.y > ta) { fl = 1; break; }
vec2 dd = z - llz; if (dot(dd, dd) < 1e-6) { fl = 2; break; }
llz = lz; lz = z;
}
}
if (fl != 1) { o = vec4(0.0, 0.0, 0.0, float(fl) * 2.0); return; }
bool lo = z.y < 0.0;
vec2 zi = cdiv(A, C);
vec2 zr = lo ? vec2(zi.x, -zi.y) : vec2(zi.x, 2.0 * ta - zi.y);
vec2 cw = cdiv(cmul(D, zr) - B, A - cmul(C, zr));
vec2 zl = vec2(z.x, lo ? 0.0 : ta);
vec2 pw = cdiv(cmul(D, zl) - B, A - cmul(C, zl));
float R = length(pw - cw);
o = length(w - cw) < R * 1.02 + 1e-4 && R < 4.0 ? vec4(cw, R, 1.0) : vec4(0.0, 0.0, 0.0, 3.0);
}`,wv=`#version 300 es
precision highp float;
uniform highp sampler2D uP;
uniform vec2 uN;
uniform vec4 uKA;
uniform vec4 uKC;
uniform vec4 uKB;
uniform vec4 uKZ;
uniform vec3 uCo, uCf, uCr, uCu, uL;
uniform vec4 uCam;
out vec4 o;
vec2 cmul(vec2 a, vec2 b){ return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }
vec2 cdiv(vec2 a, vec2 b){ return vec2(a.x * b.x + a.y * b.y, a.y * b.x - a.x * b.y) / max(dot(b, b), 1e-30); }
float hs(vec2 p, float f){ vec3 q = fract(vec3(p.xyx) * 0.1031 + f * 0.0137); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
bool disk(vec2 u, out vec2 c, out float R){
float Lr = uKA.z, La = uKA.w;
float l = log(max(length(u), 1e-30)), k = floor(l / Lr), lr = l - k * Lr;
float th = mod(atan(u.y, u.x) - k * La, 6.2831853);
ivec2 ip = ivec2(clamp(int(th / 6.2831853 * uN.x), 0, int(uN.x) - 1), clamp(int(lr / Lr * uN.y), 0, int(uN.y) - 1));
vec4 t = texelFetch(uP, ip, 0);
if (t.w < 0.5 || t.w > 1.5) return false;
float s = exp(k * Lr), a = k * La;
c = s * cmul(t.xy, vec2(cos(a), sin(a))); R = s * t.z;
return dot(u - c, u - c) < R * R;
}
void main(){
float ta = uKA.x, tb = uKA.y, Lr = uKA.z, La = uKA.w, f = uCam.x;
vec3 ro = uCo, rd = normalize(uCf * f + uCr * (gl_FragCoord.x - uCam.y) + uCu * (gl_FragCoord.y - uCam.z));
float fr = uKZ.z, W = uKZ.w;
if (rd.z > -1e-4) { o = vec4(0.0, 0.0, 0.0, 1.0); return; }
float tg = -ro.z / rd.z, hxy = length(rd.xy), t = 0.0;
bool hit = false; vec2 hc = vec2(0.0); float hR = 0.0, th = 0.0;
for (int i = 0; i < 72; i++) {
if (t >= tg) break;
vec3 X = ro + t * rd;
vec2 c; float R;
if (disk(X.xy, c, R)) {
float Re = R - uKB.w * length(vec3(c, 0.0) - ro) / f;
if (Re > 0.0) {
vec3 oc = ro - vec3(c, 0.0);
float b = dot(oc, rd), h = b * b - (dot(oc, oc) - Re * Re);
if (h > 0.0) { float t0 = -b - sqrt(h); if (t0 > 0.0 && t0 < tg) { hit = true; hc = c; hR = Re; th = t0; break; } }
}
vec2 q = X.xy - c; float a2 = hxy * hxy, b2 = dot(q, rd.xy), c2 = dot(q, q) - R * R;
t += max((-b2 + sqrt(max(b2 * b2 - a2 * c2, 0.0))) / max(a2, 1e-12), 0.0) + 1e-4 * length(X.xy) / max(hxy, 1e-3);
continue;
}
t += max(0.4 * X.z / (hxy + abs(rd.z)), 0.003 * length(X.xy) / max(hxy, 1e-3));
}
float v = 0.0;
if (hit) {
vec3 P = ro + th * rd, N = (P - vec3(hc, 0.0)) / hR;
float ndl = dot(N, uL), ndv = -dot(N, rd);
int md = int(uKZ.y + 0.5);
float fw = max(fwidth(ndv), 1e-4);
float sil = smoothstep(1.2 * fw, 2.2 * fw, ndv);
if (md == 0) {
float lit = clamp(ndl * 1.15 + 0.08, 0.0, 1.0);
v = step(hs(gl_FragCoord.xy, fr), lit * lit * (3.0 - 2.0 * lit));
} else if (md == 1) {
float wd = 0.05 + 0.85 * smoothstep(0.45, -0.35, ndl);
v = step(wd, ndv);
} else {
float phi = asin(clamp(P.z / hR, 0.0, 1.0)) / 1.5707963 * 11.0;
float g = fract(phi), gw = fwidth(phi);
float wd = 0.06 + 0.86 * pow(clamp(0.5 - 0.5 * ndl, 0.0, 1.0), 1.3);
float ln = min(g, 1.0 - g);
float on = gw < 0.45 ? step(wd * 0.5, ln) : 1.0 - wd;
v = gw < 0.45 ? on : step(hs(gl_FragCoord.xy, fr), on);
}
v *= sil;
} else {
vec2 u = (ro + tg * rd).xy;
float l = log(max(length(u), 1e-30)), k = floor(l / Lr), lr = l - k * Lr, an = atan(u.y, u.x) - k * La;
vec2 w = exp(lr) * vec2(cos(an), sin(an)), om = vec2(1.0, 0.0) - w;
vec2 z = cdiv(uKC.xy - cmul(uKC.zw, w), om);
float n = 0.0; int fl = 0;
if (z.y < 0.0 || z.y > ta) fl = 1;
else {
vec2 lz = z + 1.0, llz = z - 1.0;
float sl = tb / ta, kk = 7.2 - (1.95 - ta) * 15.0, kq = (2.0 * ta - 1.95) / 4.0;
for (int i = 0; i < 36; i++) {
z.x += sl * z.y; z.x = mod(z.x + 1.0, 2.0) - 1.0; z.x -= sl * z.y;
float sx = z.x + tb * 0.5;
if (z.y >= ta * 0.5 + kq * sign(sx) * (1.0 - exp(-kk * abs(sx)))) z = vec2(-tb, ta) - z;
float ir = 1.0 / max(dot(z, z), 1e-20);
z = vec2(-tb + z.x * ir, ta - z.y * ir); n += 1.0;
if (z.y < 0.0 || z.y > ta) { fl = 1; break; }
vec2 dd = z - llz; if (dot(dd, dd) < 1e-6) { fl = 2; break; }
llz = lz; lz = z;
}
}
float Dr = n + k - uKZ.x / Lr;
float dens = uCam.w;
if (fl == 1) v = uKB.w > 0.5 ? 0.0 : 1.0;
else if (fl == 2 && Dr <= uKB.x) v = mod(n + k + uKB.z, 2.0) >= 1.0 ? step(hs(gl_FragCoord.xy, fr + 7.0), dens) : 0.0;
}
o = vec4(vec3(0.985, 0.98, 0.962) * W * v, 1.0);
}`,Ev=`#version 300 es
precision highp float;
uniform vec4 uS;
uniform vec4 uQ;
uniform vec4 uKZ;
uniform vec3 uCo, uCf, uCr, uCu, uL;
uniform vec4 uCam;
uniform vec4 uR;
uniform vec4 uR2;
out vec4 o;
float hs(vec2 p, float f){ vec3 q = fract(vec3(p.xyx) * 0.1031 + f * 0.0137); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec4 qsq(vec4 a){ return vec4(a.x * a.x - dot(a.yzw, a.yzw), 2.0 * a.x * a.yzw); }
float deQ4(vec4 z){
vec4 c = uQ; float md2 = 1.0, mz2 = dot(z, z);
for (int i = 0; i < 10; i++) { md2 *= 4.0 * mz2; z = qsq(z) + c; mz2 = dot(z, z); if (mz2 > 16.0) break; }
return 0.25 * sqrt(mz2 / md2) * log(mz2);
}
float deQ(vec3 p){
vec4 z = vec4(p, uS.x), c = uQ; float md2 = 1.0, mz2 = dot(z, z);
for (int i = 0; i < 10; i++) { md2 *= 4.0 * mz2; z = qsq(z) + c; mz2 = dot(z, z); if (mz2 > 16.0) break; }
return 0.25 * sqrt(mz2 / md2) * log(mz2);
}
float aSc;
float deA(vec3 p){
float sc = 1.0, s = uS.x;
for (int i = 0; i < 8; i++) { p = -1.0 + 2.0 * fract(0.5 * p + 0.5); float r2 = dot(p, p); float k = s / r2; p *= k; sc *= k; }
aSc = sc;
return 0.25 * abs(p.y) / sc;
}
float deQw(vec3 p){
float s = dot(p, uR2.xyz) - uR.y, w = mix(uR.z, uR.w, smoothstep(0.06, -0.06, s));
vec4 z = vec4(p, w), c = uQ; float md2 = 1.0, mz2 = dot(z, z);
for (int i = 0; i < 10; i++) { md2 *= 4.0 * mz2; z = qsq(z) + c; mz2 = dot(z, z); if (mz2 > 16.0) break; }
return 0.25 * sqrt(mz2 / md2) * log(mz2);
}
mat4 gR;
float wField(vec3 p){
p *= uR2.z;
return uS.x + uR2.x * (sin(dot(p, vec3(1.9, 0.7, -1.1)) + uR.y) + sin(dot(p, vec3(-0.8, 2.1, 0.9)) + uR.z) + sin(dot(p, vec3(0.6, -1.2, 2.0)) + uR.w)) / 3.0;
}
float deM(vec3 p){
vec4 z = uR.x < 6.5 ? gR * vec4(p, uR2.x) : vec4(p, uR.x < 7.5 ? uS.x : wField(p)), c = uQ; float md2 = 1.0, mz2 = dot(z, z);
for (int i = 0; i < 10; i++) { md2 *= 4.0 * mz2; z = qsq(z) + c; mz2 = dot(z, z); if (mz2 > 16.0) break; }
return 0.25 * sqrt(mz2 / md2) * log(mz2);
}
float smn(float a, float b, float k){ float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }
float deB1(vec3 p){
float F = uR.y, D = uR.z, th = uR.w;
float j0 = floor((p.x + F) / D + 0.5), jl = floor(F / D), d = 1e9;
for (int k = -1; k <= 1; k++) {
float j = min(j0 + float(k), jl); if (j < 0.0) continue;
float sx = j * D - F, ds = abs(p.x - sx) - th * 0.5 * (j < jl ? 1.0 : clamp((F - jl * D) / (D * 0.5), 0.0, 1.0));
float dq = deQ4(vec4(uR2.x + uR2.y * j * D, p.y, p.z, uR2.z));
d = min(d, max(ds, dq));
}
return d;
}
float blob(vec3 q){ return smn(smn(length(q) - 1.0, length(q - vec3(0.78, 0.42, 0.12)) - 0.5, 0.35), length(q - vec3(-0.3, -0.82, 0.28)) - 0.42, 0.3); }
const vec3 NC1 = vec3(-0.42, -0.12, -0.05), NC2 = vec3(0.45, 0.2, 0.05);
const float NR = 0.36;
float nLev;
float deB2(vec3 p){
vec3 q = p; float sc = 1.0, d = 1e9, DL = uR2.x;
for (int k = 0; k < 7; k++) {
float op = clamp(uR.y - float(k), 0.0, 1.0);
float th = mix(DL * 1.02, DL * uR2.y, op), tR = mix(4.0, uR2.z, op);
float bl = blob(q), sh = max(bl, -bl - tR), pl = (abs(fract(q.y / DL) - 0.5) * DL - th * 0.5);
float dk = max(sh, pl) * sc;
if (dk < d) { d = dk; nLev = float(k); }
if (op <= 0.0) break;
vec3 cc = dot(q - 0.5 * (NC1 + NC2), NC2 - NC1) < 0.0 ? NC1 : NC2;
q = (q - cc) / NR; sc *= NR;
}
return d;
}
float cellAx(float x, float N, float u, float s, out float o2){
float S = s * (1.0 + u), i = clamp(floor(x / S + N * 0.5), 0.0, N - 1.0);
float l = x - (i - (N - 1.0) * 0.5) * S; o2 = s * u * 0.5; return l;
}
float cellSh(vec3 l){ if (uR.z > 0.5) { float k = 1.15 / uR2.y; return deQ(l * k) / k; } return length(l * vec3(1.0, 1.0, 1.08)) - uR2.y; }
float deB3(vec3 p){
float n = uR.y, s = uR2.x; int a = int(mod(floor(n), 3.0));
float fn = floor(n), u = smoothstep(0.0, 0.62, n - fn);
vec3 N = vec3(exp2(floor((fn + 2.0) / 3.0)), exp2(floor((fn + 1.0) / 3.0)), exp2(floor(fn / 3.0)));
vec3 U = vec3(a == 0 ? u : 0.0, a == 1 ? u : 0.0, a == 2 ? u : 0.0);
float ox, oy, oz;
vec3 l = vec3(cellAx(p.x, N.x, U.x, s, ox), cellAx(p.y, N.y, U.y, s, oy), cellAx(p.z, N.z, U.z, s, oz));
vec3 o3 = vec3(ox, oy, oz);
float k = uR2.y * 0.9 * (1.0 - u) + 0.02;
return smn(cellSh(l - o3), cellSh(l + o3), k);
}
float de(vec3 p){
if (uKZ.x < 1.5) { if (uR.x < 0.5 || (uR.x > 3.5 && uR.x < 4.5)) return deQ(p); if (uR.x > 5.5) return deM(p); if (uR.x > 4.5) return deQw(p); if (uR.x < 1.5) return deB1(p); if (uR.x < 2.5) return deB2(p); return deB3(p); }
return deA(p);
}
void main(){
if (uKZ.x < 1.5 && uR.x > 5.5 && uR.x < 6.5) {
float c1 = cos(uR.y), s1 = sin(uR.y), c2 = cos(uR.z), s2 = sin(uR.z), c3 = cos(uR.w), s3 = sin(uR.w);
mat4 A = mat4(c1, 0, 0, s1,  0, 1, 0, 0,  0, 0, 1, 0,  -s1, 0, 0, c1);
mat4 B = mat4(1, 0, 0, 0,  0, c2, 0, s2,  0, 0, 1, 0,  0, -s2, 0, c2);
mat4 C = mat4(1, 0, 0, 0,  0, 1, 0, 0,  0, 0, c3, s3,  0, 0, -s3, c3);
gR = C * B * A;
}
vec3 ro = uCo, rd = normalize(uCf * uCam.x + uCr * (gl_FragCoord.x - uCam.y) + uCu * (gl_FragCoord.y - uCam.z));
float fr = uKZ.z, t = 0.0, px = 1.0 / uCam.x, tmax = uKZ.x < 1.5 ? 6.0 : 4.0; bool hit = false;
bool bOld = uKZ.x < 1.5 && (uR.x < 0.5 || uR.x > 3.5);
if (bOld) {
float b = dot(ro, rd), h = b * b - dot(ro, ro) + 2.56; if (h < 0.0) { o = vec4(0.0, 0.0, 0.0, 1.0); return; }
t = max(0.0, -b - sqrt(h)); tmax = -b + sqrt(h);
}
if (uKZ.x < 1.5 && uR.x > 0.5 && !bOld) tmax = uR2.w;
int NS = uR.x > 0.5 && !bOld ? 140 : 96;
for (int i = 0; i < 140; i++) {
if (i >= NS) break;
float d = de(ro + t * rd);
if (d < max(px * t * 0.7, 1e-5)) {
if (uKZ.x < 1.5 || uR.x < 0.5 || hs(gl_FragCoord.xy, fr + 5.0) < smoothstep(uR.y, uR.y - 1.2, log2(aSc))) { hit = true; break; }
d = max(d, px * t * 2.0 + 0.002);
}
t += d * (uR.x > 1.5 && uKZ.x < 1.5 && uR.x < 3.5 ? 0.8 : uR.x > 7.5 && uKZ.x < 1.5 ? uR2.y : uR.x > 4.5 && uR.x < 5.5 && uKZ.x < 1.5 ? 0.85 : 1.0); if (t > tmax) break;
}
float v = 0.0;
if (hit) {
vec3 P = ro + t * rd; float e = max(px * t, 1e-5);
vec3 N = normalize(vec3(de(P + vec3(e, 0, 0)) - de(P - vec3(e, 0, 0)), de(P + vec3(0, e, 0)) - de(P - vec3(0, e, 0)), de(P + vec3(0, 0, e)) - de(P - vec3(0, 0, e))));
float ndl = dot(N, uL);
float sh = 1.0, ts = 4.0 * e;
for (int i = 0; i < 24; i++) { if (uKZ.x > 1.5 || (uR.x > 0.5 && !bOld)) break; float d = de(P + N * 2.0 * e + uL * ts); if (d < 0.5 * e) { sh = 0.0; break; } ts += max(d, 2.0 * e); if (ts > 1.5) break; }
float lit = clamp(ndl, 0.0, 1.0) * sh;
if (uKZ.x < 1.5 && uR.x > 0.5 && uR.x < 2.5) {
v = step(hs(gl_FragCoord.xy, fr), smoothstep(0.08, 0.2, lit));
} else if (uKZ.y < 0.5) {
v = step(hs(gl_FragCoord.xy, fr), smoothstep(0.12, 0.22, lit));
} else {
float hgt = (uKZ.x < 1.5 ? (uR.x > 2.5 && uR.x < 3.5 ? dot(P, normalize(vec3(0.55, 0.25, 0.8))) : P.z) : dot(P - ro, uCf)) * (uKZ.x < 1.5 ? (uR.x > 2.5 && uR.x < 3.5 ? uR2.z : 26.0) : 60.0);
if (uKZ.x < 1.5 && uR.x > 6.5 && uR.x < 7.5) hgt = (uR2.w > 0.5 ? length(P - uR2.xyz) : dot(P, uR2.xyz)) * 26.0 + uR.y;
float g = fract(hgt + uCam.w * 0.5), gw = fwidth(hgt), ln = min(g, 1.0 - g);
float wd = 0.07 + 0.86 * (1.0 - smoothstep(0.0, 0.6, lit));
v = gw < 0.45 ? step(wd * 0.5, ln) : step(hs(gl_FragCoord.xy, fr), 1.0 - wd);
}
if (uKZ.x > 1.5) v *= step(hs(gl_FragCoord.xy, fr + 3.0), uR.x > 0.5 ? smoothstep(uR.z, uR.w, t) : smoothstep(3.2, 1.4, t));
}
v *= step(uS.w, hs(gl_FragCoord.xy, fr + 11.0) * 0.999);
o = vec4(vec3(0.985, 0.98, 0.962) * v, 1.0);
}`,Rv=`#version 300 es
precision highp float;
uniform sampler2D uImg;
uniform ivec2 uSz;
out vec4 o;
void main(){
ivec2 b = ivec2(gl_FragCoord.xy) * 4;
float s = 0.0, mx = 0.0, mn = 1.0;
for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) {
float l = dot(texelFetch(uImg, min(b + ivec2(x, y), uSz - 1), 0).rgb, vec3(0.2126, 0.7152, 0.0722));
s += l; mx = max(mx, l); mn = min(mn, l);
}
s /= 16.0;
o = vec4(mix(s, mx, 0.55), mx * max(0.0, 1.0 - s / max(mx, 1e-3)) * smoothstep(0.25, 0.7, mx), mix(s, mn, 0.55), 1.0);
}`,kv=`#version 300 es
precision highp float;
uniform sampler2D uLo0;
uniform ivec2 uSz;
out vec4 o;
void main(){
ivec2 p = ivec2(gl_FragCoord.xy);
vec4 c = texelFetch(uLo0, p, 0);
float nb = 0.0;
for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) if (x != 0 || y != 0) nb = max(nb, texelFetch(uLo0, clamp(p + ivec2(x, y), ivec2(0), uSz - 1), 0).g);
o = vec4(c.r, c.g * (1.0 - smoothstep(0.08, 0.3, nb)), c.b, 1.0);
}`,zv=`#version 300 es
precision highp float;
uniform sampler2D uLo;
uniform vec2 uLoSz;
uniform vec4 uBk;
uniform float uBkPt;
uniform vec4 uBkD;
uniform vec4 uBkM;
out vec4 o;
float bkE(float x){ return x * x * (1.0 + uBkM.z * x * x * x * x * x * x); }
float bkTm(float y){ return 1.0 - exp(-y * uBkM.w); }
float prof(float y){ float e = smoothstep(uBkD.w, 0.42, abs(y - 0.5)); return mix(1.0, mix(uBkD.z, y > 0.5 ? uBkD.x : uBkD.y, e), uBk.w); }
void main(){
vec2 uv = gl_FragCoord.xy / uLoSz;
float r = uBk.x * prof(uv.y);
if (uBkM.x > 0.5) {
float lodM = max(0.0, log2(max(r, 1.0) * 0.28)), jm = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853;
float aA = 0.0, aB = 0.0, wm = 0.0;
int nm = r < 0.75 ? 1 : 48;
for (int i = 0; i < 48; i++) {
if (i >= nm) break;
float fi = float(i) + 0.5, rho = nm == 1 ? 0.0 : sqrt(fi / 48.0), a = fi * 2.3999632 + jm;
vec3 v = textureLod(uLo, uv + vec2(cos(a), sin(a)) * rho * r / uLoSz, lodM).rgb;
float rim = 1.0 + 0.6 * smoothstep(0.75, 1.0, rho);
aA += bkE(1.0 - v.b) * rim; aB += bkE(v.r) * rim; wm += rim;
}
o = vec4(vec3(mix(1.0 - bkTm(aA / wm), bkTm(aB / wm), uBkM.y)), 1.0);
return;
}
if (r < 0.75) { o = vec4(vec3(texture(uLo, uv).r * uBk.z), 1.0); return; }
float lodP = max(0.0, log2(r * 0.2)), accP = 0.0;
float lod = max(0.0, log2(r * 0.28));
float jit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853;
float acc = 0.0, ws = 0.0;
for (int i = 0; i < 48; i++) {
float fi = float(i) + 0.5, rho = sqrt(fi / 48.0), a = fi * 2.3999632 + jit;
vec2 q = uv + vec2(cos(a), sin(a)) * rho * r / uLoSz;
float v = textureLod(uLo, q, lod).r, rim = 1.0 + 0.9 * smoothstep(0.72, 1.0, rho);
float w = (1.0 + uBk.y * v * v * v * v) * rim;
acc += v * w; ws += w;
accP += textureLod(uLo, q, lodP).g * rim;
}
float pt = accP / 48.0 * uBkPt * 12.0 * r;
float bs = acc / ws * uBk.z;
pt = min(pt, 0.7) * (1.0 - smoothstep(0.08, 0.4, bs));
o = vec4(vec3(bs + pt), 1.0);
}`,Pv=`#version 300 es
precision highp float;
uniform sampler2D uImg;
uniform sampler2D uBkT;
uniform sampler2D uBkH;
uniform vec2 uRes;
uniform vec4 uBc;
uniform vec4 uBkD;
uniform float uBkW;
uniform sampler2D uTr;
uniform vec4 uTrP;
out vec4 o;
void main(){
vec2 uv = gl_FragCoord.xy / uRes;
vec3 s = texelFetch(uImg, ivec2(gl_FragCoord.xy), 0).rgb;
float ta = 0.0; vec3 tr = vec3(0.0);
if (uTrP.x > 0.0) {
vec2 cd = (uv - 0.5) * uTrP.y;
vec2 t0 = texture(uTr, uv + cd).rg, t1 = texture(uTr, uv).rg, t2 = texture(uTr, uv - cd).rg;
tr = max(vec3(t0.x - t0.y, t1.x - t1.y, t2.x - t2.y), 0.0) * uTrP.x * (1.0 - smoothstep(uTrP.z, uTrP.w, dot(s, vec3(0.3333))));
ta = clamp(dot(tr, vec3(0.3333)) * 3.0, 0.0, 1.0);
}
vec2 ca = (uv - 0.5) * uBc.z;
vec3 b = vec3(texture(uBkT, uv + ca).r, texture(uBkT, uv).r, texture(uBkT, uv - ca).r);
if (uBc.y > 0.0) b = mix(b, vec3(texture(uBkH, uv + ca).r, texture(uBkH, uv).r, texture(uBkH, uv - ca).r), uBc.y);
float e = smoothstep(uBkD.w, 0.42, abs(uv.y - 0.5));
float a = uBc.x * (1.0 - uBc.w * uBkW * (1.0 - e));
o = vec4(mix(s, b, a) + tr, 1.0 - ta);
}`,Mv=`#version 300 es
precision highp float;
uniform sampler2D uLo0;
uniform sampler2D uTp;
uniform ivec2 uSz;
uniform vec4 uTk;
uniform vec4 uTm;
uniform vec4 uTg;
out vec4 o;
vec3 tRf(vec3 q){ float cy = cos(uTm.y), sy = sin(uTm.y), cp = cos(uTm.z), sp = sin(uTm.z); q = vec3(cy * q.x + sy * q.z, q.y, -sy * q.x + cy * q.z); return vec3(q.x, cp * q.y - sp * q.z, sp * q.y + cp * q.z); }
vec3 tRi(vec3 q){ float cy = cos(uTm.y), sy = sin(uTm.y), cp = cos(uTm.z), sp = sin(uTm.z); q = vec3(q.x, cp * q.y + sp * q.z, -sp * q.y + cp * q.z); return vec3(cy * q.x - sy * q.z, q.y, sy * q.x + cy * q.z); }
float tH(float v){ return smoothstep(uTk.y, uTk.z, v) * v; }
void main(){
ivec2 p = ivec2(gl_FragCoord.xy);
float v = texelFetch(uLo0, p, 0).r;
float h = tH(v);
if (uTm.x > 0.5) {
vec2 sp = vec2(gl_FragCoord.x, uTg.w - gl_FragCoord.y);
vec3 d = vec3((sp.x - uTg.x) / uTg.z, -(sp.y - uTg.y) / uTg.z, 1.0);
float yy = sp.y < uTg.y ? 1.0 : -1.0;
vec3 rd = tRi(d), re = tRi(vec3(0.0, 0.0, 1.9));
float lam = (yy + re.y) / rd.y;
vec3 q = lam * rd - re;
float ra = length(q.xz), T = h;
if (lam > 0.0 && ra < 2.4) {
vec3 V = lam * d, Vv = tRf((0.46 / (0.26 + ra) + 0.07) * vec3(-q.z, 0.0, q.x));
vec2 sv = uTg.z * vec2(Vv.x * V.z - V.x * Vv.z, -(Vv.y * V.z - V.y * Vv.z)) / (V.z * V.z);
vec2 gv = vec2(sv.x, -sv.y) * uTm.w;
for (int k = 1; k < 16; k++) { float f = float(k) / 15.0; T = max(T, tH(texture(uLo0, (gl_FragCoord.xy - gv * f) / vec2(uSz)).r) * exp(-2.5 * f)); }
}
o = vec4(T, h, 0.0, 1.0);
return;
}
vec2 uv = gl_FragCoord.xy / vec2(uSz), px = 1.0 / vec2(uSz);
float tp = mix(texture(uTp, uv).r, (texture(uTp, uv + vec2(px.x, 0.0)).r + texture(uTp, uv - vec2(px.x, 0.0)).r + texture(uTp, uv + vec2(0.0, px.y)).r + texture(uTp, uv - vec2(0.0, px.y)).r) * 0.25, uTm.y);
o = vec4(max(max(tp * uTk.x - 0.004, 0.0) * (1.0 - uTk.w), h), h, 0.0, 1.0);
}`,Av=`#version 300 es
layout(location = 0) in vec2 aP;
layout(location = 1) in vec4 aA;
out vec4 vA;
void main(){ vA = aA; gl_Position = vec4(aP, 0.0, 1.0); }`,Lv=`#version 300 es
precision highp float;
uniform sampler2D uImg;
uniform vec4 uSp;
uniform vec2 uSpG;
in vec4 vA;
out vec4 o;
float spH(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
vec3 spRain(float x){
vec3 c0 = vec3(0.88, 0.96, 1.0), c1 = vec3(152.0, 224.0, 255.0) / 255.0, c2 = vec3(57.0, 174.0, 190.0) / 255.0, c3 = vec3(72.0, 180.0, 112.0) / 255.0, c4 = vec3(154.0, 94.0, 81.0) / 255.0;
if (x < 0.10) return mix(c0, c1, smoothstep(0.0, 0.10, x));
if (x < 0.30) return mix(c1, c2, smoothstep(0.10, 0.26, x));
if (x < 0.48) return mix(c2, c3, smoothstep(0.30, 0.40, x));
return mix(c3, c4, smoothstep(0.48, 0.60, x));
}
float spMono(float x){
if (x < 0.10) return mix(1.0, 0.86, smoothstep(0.0, 0.10, x));
if (x < 0.30) return mix(0.86, 0.66, smoothstep(0.10, 0.26, x));
if (x < 0.48) return mix(0.66, 0.46, smoothstep(0.30, 0.40, x));
return mix(0.46, 0.28, smoothstep(0.48, 0.60, x));
}
void main(){
float s = abs(vA.y);
if (s >= 1.0) discard;
float u = clamp(vA.z, 0.0, 1.0);
float x = min(1.0, s + 0.45 * pow(u, 1.2));
float A = pow(1.0 - u, 0.9) * smoothstep(0.0, 0.2, u) * vA.w;
A *= 1.0 - smoothstep(0.62, 1.0, x);
vec3 c = uSp.x > 1.5 ? vec3(spMono(x)) : spRain(x);
vec3 g = texelFetch(uImg, ivec2(gl_FragCoord.xy), 0).rgb;
float m = 1.0 - smoothstep(uSp.y, uSp.z, dot(g, vec3(0.299, 0.587, 0.114)));
float n = spH(floor(gl_FragCoord.xy / uSpG.x) + floor(uSp.w * 24.0) * vec2(17.0, 31.0));
o = vec4(c * A * m * (1.0 + uSpG.y * (2.0 * n - 1.0)), 1.0);
}`;function Fv(l0){const Wa=new URLSearchParams(location.search).get("perf")==="1",ir=Wa?performance.now():0;let Ka=0;const s0=l0.querySelector("[data-canvas]"),t=s0.getContext("webgl2",{antialias:!1,alpha:!1,depth:!1,powerPreference:"high-performance"});if(!t)return()=>{};const No=[...l0.querySelectorAll("a[data-work]")],$e=Math.min(No.length,$t*uo);if(!$e)return()=>{};const zt=(e,o)=>{const a=t.createProgram();for(const[c,r]of[[t.VERTEX_SHADER,e],[t.FRAGMENT_SHADER,o]]){const l=t.createShader(c);t.shaderSource(l,r),t.compileShader(l),t.getShaderParameter(l,t.COMPILE_STATUS)||console.error("morph shader",t.getShaderInfoLog(l)),t.attachShader(a,l)}return t.linkProgram(a),t.getProgramParameter(a,t.LINK_STATUS)?a:(console.error("morph link",t.getProgramInfoLog(a)),null)},fe=l0.dataset.set==="3d"&&new URLSearchParams(location.search).get("type")==="mix"&&t.getParameter(t.MAX_VERTEX_TEXTURE_IMAGE_UNITS)>=16,pa=fe?Mu.replace(`precision highp int;
`,`precision highp int;
#define TY_FORM 1
`):Mu,wo=l0.dataset.set==="3d"?new URLSearchParams(location.search).get("end"):null,xa=wo==="3d"||wo==="3d1"||wo==="3d2",Ha=wo==="3d"?3:wo==="3d2"?2:1,ga=xa?pa.replace(`precision highp int;
`,`precision highp int;
#define END3D 1
`):pa,Z0=xa?Au.replace(`precision highp float;
`,`precision highp float;
#define END3D 1
`):Au,lt=new URLSearchParams(location.search),Eo=l0.dataset.set==="3d"&&!(parseInt(lt.get("only")??"",10)>=0)&&lt.get("flow")!=="parts"&&(lt.get("vs")==="split"||lt.get("vs")==="hold")?zt(lv(ga,fe?["VS_FIRST","TY_FORM"]:["VS_FIRST"]),Z0):null,jc=Eo??zt(ga,Z0),jo=zt(Ae,hv),ya=zt(Ae,vv),X0=zt(Ae,mv);if(Wa&&(Ka=performance.now()),!jc||!jo||!ya)return()=>{};let Lt=jc;t.useProgram(ya),t.uniform1i(t.getUniformLocation(ya,"uShadow"),3),t.useProgram(X0),t.uniform1i(t.getUniformLocation(X0,"uImg"),2);const Ys=new URLSearchParams(location.search),Ya=Ys.get("maxskip")==="0"?null:zt(Ae,dv),Qa=Ya?zt(Ae,pv):null,Xi=!!Ya&&!!Qa,Lu=Ys.get("postdbg")==="1",Su=t.getUniformLocation(X0,"uMaxOn");t.uniform1i(t.getUniformLocation(X0,"uMax"),24);const Ic=Xi?{rSz:t.getUniformLocation(Ya,"uSz"),dSz:t.getUniformLocation(Qa,"uSz"),dDir:t.getUniformLocation(Qa,"uDir")}:null;Xi&&(t.useProgram(Ya),t.uniform1i(t.getUniformLocation(Ya,"uImg"),2),t.useProgram(Qa),t.uniform1i(t.getUniformLocation(Qa,"uImg"),24),t.useProgram(X0));const Vc=[t.createTexture(),t.createTexture()],lr=[t.createFramebuffer(),t.createFramebuffer()];let sr=1,fr=1;const Ta=[0,0,0,0,0,0],ba=lt.get("blur")==="1"&&l0.dataset.set==="3d",Xc=ba&&lt.get("gal")==="dof",Gc=ba?zt(Ae,kv):null,Wc=ba?zt(Ae,Rv):null,Ro=ba?zt(Ae,zv):null,je=ba?zt(Ae,Pv):null,eo=ba&&!Xc?zt(Ae,Mv):null,wa=ba&&Gc&&Wc&&Ro&&je&&(Xc||eo)?{uD:{sz:t.getUniformLocation(Wc,"uSz")},uI:{sz:t.getUniformLocation(Gc,"uSz")},uB:{pt:t.getUniformLocation(Ro,"uBkPt"),sz:t.getUniformLocation(Ro,"uLoSz"),bk:t.getUniformLocation(Ro,"uBk"),d:t.getUniformLocation(Ro,"uBkD"),m:t.getUniformLocation(Ro,"uBkM")},uC:{res:t.getUniformLocation(je,"uRes"),bc:t.getUniformLocation(je,"uBc"),d:t.getUniformLocation(je,"uBkD"),w:t.getUniformLocation(je,"uBkW"),tr:t.getUniformLocation(je,"uTrP")},uT:eo?{sz:t.getUniformLocation(eo,"uSz"),k:t.getUniformLocation(eo,"uTk"),m:t.getUniformLocation(eo,"uTm"),g:t.getUniformLocation(eo,"uTg")}:null,tex:[t.createTexture(),t.createTexture(),t.createTexture(),t.createTexture(),t.createTexture(),t.createTexture(),t.createTexture()],fbo:[t.createFramebuffer(),t.createFramebuffer(),t.createFramebuffer(),t.createFramebuffer(),t.createFramebuffer(),t.createFramebuffer(),t.createFramebuffer()],w:0,h:0,lw:0,lh:0,last:-1,holdOk:!1,holdCut:0,tIdx:0,tLast:-1}:null;wa&&(t.useProgram(Wc),t.uniform1i(t.getUniformLocation(Wc,"uImg"),2),t.useProgram(Gc),t.uniform1i(t.getUniformLocation(Gc,"uLo0"),31),t.useProgram(Ro),t.uniform1i(t.getUniformLocation(Ro,"uLo"),27),t.useProgram(je),t.uniform1i(t.getUniformLocation(je,"uImg"),2),t.uniform1i(t.getUniformLocation(je,"uBkT"),28),t.uniform1i(t.getUniformLocation(je,"uBkH"),29),t.uniform1i(t.getUniformLocation(je,"uTr"),25),eo&&(t.useProgram(eo),t.uniform1i(t.getUniformLocation(eo,"uLo0"),31),t.uniform1i(t.getUniformLocation(eo,"uTp"),23)),t.useProgram(X0));const G0={pt:1.2,R:.05,g:.42,K:24,gain:1.15,top:1.25,bot:.95,mid:.45,band:.1,keep:.45,ca:.006,gr:1,H:10,G:1.2,tau:.6,th0:.3,th1:.8,tk:.8,tca:.004,tg:1,m0:.1,m1:.6,dir:lt.get("tr")==="dir"?1:0,L:.5,sp:.08},Qs=t.getUniformLocation(X0,"uBokP");let ur=-1;const Gi=lt.get("sp"),vr=l0.dataset.set==="3d"&&(Gi==="1"||Gi==="2")?Gi==="1"?1:2:0,vo=vr?zt(Av,Lv):null,Wi=vo?{sp:t.getUniformLocation(vo,"uSp"),g:t.getUniformLocation(vo,"uSpG")}:null;vo&&(t.useProgram(vo),t.uniform1i(t.getUniformLocation(vo,"uImg"),2),t.useProgram(X0));const hr=vo?t.createVertexArray():null,Ki=vo?t.createBuffer():null;hr&&Ki&&(t.bindVertexArray(hr),t.bindBuffer(t.ARRAY_BUFFER,Ki),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,2,t.FLOAT,!1,24,0),t.enableVertexAttribArray(1),t.vertexAttribPointer(1,4,t.FLOAT,!1,24,8),t.bindVertexArray(null));const Ft={n:40,tau:3,lmax:.32,hw:.05,ar:12,tp:.85,am0:.45,am1:.85,k:1,m0:.35,m1:.8,gr:1,gn:.06,r0:.3,r1:1,M:14,mx:1,dbg:0},ho={n:0,on:0,vis:0,ax:[],hd:[]},Yt={beat:t.getUniformLocation(X0,"uBeat"),dark:t.getUniformLocation(X0,"uDark"),glare:t.getUniformLocation(X0,"uGlare"),cine:t.getUniformLocation(X0,"uCine"),sunG:t.getUniformLocation(X0,"uSunG"),droste:t.getUniformLocation(X0,"uDroste"),inv:t.getUniformLocation(X0,"uInv"),boost:t.getUniformLocation(X0,"uBoost"),dpr:t.getUniformLocation(X0,"uDpr"),grade:t.getUniformLocation(X0,"uGrade"),analog:t.getUniformLocation(X0,"uAnalog"),time:t.getUniformLocation(X0,"uTime"),res:t.getUniformLocation(X0,"uRes"),lpn:t.getUniformLocation(X0,"uLPn"),car:t.getUniformLocation(X0,"uCar"),carL:t.getUniformLocation(X0,"uCarL"),carW:t.getUniformLocation(X0,"uCarW")},Hi={view:t.getUniformLocation(ya,"uView"),light:t.getUniformLocation(ya,"uLight"),solid:t.getUniformLocation(ya,"uSolid")};t.useProgram(jo),t.uniform1i(t.getUniformLocation(jo,"uPrev"),2);const Uu=t.getUniformLocation(jo,"uKeep");t.useProgram(Lt);let ue=!1;const Js=[],Zs=new Map,R=e=>{if(!Eo)return t.getUniformLocation(Lt,e);let o=Zs.get(e);return o||(o={uh:!0,n:e,l:t.getUniformLocation(Lt,e),k:0,x:0,y:0,z:0,w:0,a:null,g:"",r:[]},Zs.set(e,o),Js.push(o)),o},Io=e=>e&&e.uh?e:null,Yi=t.uniform1f.bind(t),Qi=t.uniform2f.bind(t),Ji=t.uniform3f.bind(t),Zi=t.uniform4f.bind(t),$i=t.uniform1i.bind(t),tl=t.uniform1fv.bind(t),el=t.uniform4fv.bind(t),$s=t,tf={};if(Eo){t.uniform1f=(e,o)=>{const a=Io(e);a?(a.k=1,a.x=o,Yi(a.l,o)):Yi(e,o)},t.uniform2f=(e,o,a)=>{const c=Io(e);c?(c.k=2,c.x=o,c.y=a,Qi(c.l,o,a)):Qi(e,o,a)},t.uniform3f=(e,o,a,c)=>{const r=Io(e);r?(r.k=3,r.x=o,r.y=a,r.z=c,Ji(r.l,o,a,c)):Ji(e,o,a,c)},t.uniform4f=(e,o,a,c,r)=>{const l=Io(e);l?(l.k=4,l.x=o,l.y=a,l.z=c,l.w=r,Zi(l.l,o,a,c,r)):Zi(e,o,a,c,r)},t.uniform1i=(e,o)=>{const a=Io(e);a?(a.k=5,a.x=o,$i(a.l,o)):$i(e,o)},t.uniform1fv=(e,o)=>{const a=Io(e);a?(a.k=6,a.a=o,tl(a.l,o)):tl(e,o)},t.uniform4fv=(e,o)=>{const a=Io(e);a?(a.k=7,a.a=o,el(a.l,o)):el(e,o)};for(const e of["uniform2i","uniform3i","uniform4i","uniform1ui","uniform2fv","uniform3fv","uniform1iv","uniformMatrix2fv","uniformMatrix3fv","uniformMatrix4fv"]){const o=$s[e].bind(t);tf[e]=o,$s[e]=(a,...c)=>{const r=Io(a);r?(r.k=9,r.g=e,r.r=c,o(r.l,...c)):o(a,...c)}}}const Du=e=>{const o=e.l;e.k===1?Yi(o,e.x):e.k===2?Qi(o,e.x,e.y):e.k===3?Ji(o,e.x,e.y,e.z):e.k===4?Zi(o,e.x,e.y,e.z,e.w):e.k===5?$i(o,e.x):e.k===6?tl(o,e.a):e.k===7?el(o,e.a):e.k===9&&tf[e.g](o,...e.r)};let mr=!!Eo,Ja=null,ef=0,Fu=0;const of=[],af=Eo?t.getExtension("KHR_parallel_shader_compile"):null,Cu=lt.get("vs")==="hold",qu=e=>{if(!Ja){if(!e&&ef<2)return;const o=t.createProgram();for(const[a,c]of[[t.VERTEX_SHADER,ga],[t.FRAGMENT_SHADER,Z0]]){const r=t.createShader(a);t.shaderSource(r,c),t.compileShader(r),t.attachShader(o,r),of.push(r)}if(t.linkProgram(o),Ja=o,!e)return}if(!(!e&&(Cu||(af?!t.getProgramParameter(Ja,af.COMPLETION_STATUS_KHR):++Fu<30)))){if(mr=!1,!t.getProgramParameter(Ja,t.LINK_STATUS)){for(const o of of)t.getShaderParameter(o,t.COMPILE_STATUS)||console.error("morph shader",t.getShaderInfoLog(o));console.error("morph link",t.getProgramInfoLog(Ja));return}Lt=Ja,t.useProgram(Lt);for(const o of Js)o.l=t.getUniformLocation(Lt,o.n),Du(o)}},W={view:R("uView"),dp:R("uDp"),w:R("uW"),time:R("uTime"),phase:R("uPhase"),k:R("uK"),twK:R("uTwK"),zK:R("uZK"),pass:R("uPass"),asp:R("uAsp"),pitch:R("uPitch"),cols:R("uCols"),cells:R("uCells"),step:R("uStep"),focus:R("uFocus"),focusAsp:R("uFocusAsp"),from:R("uFrom"),to:R("uTo"),openW:R("uOpenW"),sharp:R("uSharp"),twLim:R("uTwLim"),map:R("uMap"),fold:R("uFold"),pen:R("uPen"),light:R("uLight"),cam:R("uCam"),tilt:R("uTilt"),part:R("uPart"),partT:R("uPartT"),dev:R("uDev"),chl:R("uChl"),chl2:R("uChl2"),rot4:R("uRot4"),bun:R("uBun"),penV:R("uPenV"),tr:R("uTr"),trA:R("uTrA"),fing:R("uFing"),km:R("uKm"),kf:R("uKf"),kl:R("uKl"),objOn:R("uObjOn"),sun:R("uSun"),print:R("uPrint"),slc:R("uSlc"),chlR:R("uChlR"),grassOld:R("uGrassOld"),joinOld:R("uJoinOld"),joinPrev:R("uJoinPrev"),shk:R("uShk"),chlFx:R("uChlFx"),objM:R("uObjM"),objM2:R("uObjM2"),objM3:R("uObjM3"),carOld:R("uCarOld"),carL:R("uCarL"),carV:R("uCarV"),carW:R("uCarW"),carS:R("uCarS"),carE:R("uCarE"),ring4:R("uRing4"),lab4:R("uLab4"),hint:R("uHint"),kOld:R("uKOld"),flat:R("uFlat"),sty:R("uSty"),sw:R("uSw"),nw:R("uNew"),old:R("uOld"),ret:R("uRet")};t.uniform1i(R("uPath"),0),t.uniform1i(R("uAtlas"),1),t.uniform1i(R("uShadow"),3),t.uniform1i(R("uDAtlas"),8),t.uniform1i(R("uBAtlas"),9);const q0=l0.dataset.set==="3d",Kc={s:R("uObjS"),cell:R("uObjCell"),wrap:R("uWrap"),nwk:R("uNWk"),deep:R("uDeep")},oo=q0?tt:1,ao=q0?Ze:1,Hc=[[oo,ao],[oo,ao],[96,64],[oo,ao],[oo,ao],[oo,ao]],Vo=Hc.map(([e,o])=>new Float32Array(e*o*4)),_u=["uObjP","uObjN","uShell","uObjE0","uObjE1","uObjE2"].map((e,o)=>{const a=t.createTexture();t.activeTexture(t.TEXTURE10+o),t.bindTexture(t.TEXTURE_2D,a),t.texImage2D(t.TEXTURE_2D,0,t.RGBA32F,Hc[o][0],Hc[o][1],0,t.RGBA,t.FLOAT,Vo[o]);for(const c of[t.TEXTURE_MIN_FILTER,t.TEXTURE_MAG_FILTER])t.texParameteri(t.TEXTURE_2D,c,t.NEAREST);for(const c of[t.TEXTURE_WRAP_S,t.TEXTURE_WRAP_T])t.texParameteri(t.TEXTURE_2D,c,t.CLAMP_TO_EDGE);return t.uniform1i(R(e),10+o),a}),Ea=new Float32Array(oo*ao*4),cf=t.createTexture();t.activeTexture(t.TEXTURE18),t.bindTexture(t.TEXTURE_2D,cf),t.texImage2D(t.TEXTURE_2D,0,t.RGBA32F,oo,ao,0,t.RGBA,t.FLOAT,Ea);for(const e of[t.TEXTURE_MIN_FILTER,t.TEXTURE_MAG_FILTER])t.texParameteri(t.TEXTURE_2D,e,t.NEAREST);for(const e of[t.TEXTURE_WRAP_S,t.TEXTURE_WRAP_T])t.texParameteri(t.TEXTURE_2D,e,t.CLAMP_TO_EDGE);t.uniform1i(R("uObjB"),18);const dr=new Float32Array(oo*ao*4),nf=t.createTexture();t.activeTexture(t.TEXTURE21),t.bindTexture(t.TEXTURE_2D,nf),t.texImage2D(t.TEXTURE_2D,0,t.RGBA32F,oo,ao,0,t.RGBA,t.FLOAT,dr);for(const e of[t.TEXTURE_MIN_FILTER,t.TEXTURE_MAG_FILTER])t.texParameteri(t.TEXTURE_2D,e,t.NEAREST);for(const e of[t.TEXTURE_WRAP_S,t.TEXTURE_WRAP_T])t.texParameteri(t.TEXTURE_2D,e,t.CLAMP_TO_EDGE);t.uniform1i(R("uObjEA"),21);const Ou=R("uLn"),Bu=R("uLn2"),rf=t.getUniformLocation(X0,"uCarO"),Nu=t.getUniformLocation(X0,"uCarT"),ju=R("uGalOld"),Iu=R("uGalV"),Vu=R("uRingOld"),Xu=R("uCut4"),Gu=R("uCut4V"),Wu=R("uCut4O"),ol=new URLSearchParams(location.search).get("car")==="dim",pr=new URLSearchParams(location.search),Yc=q0&&!(parseInt(pr.get("only")??"",10)>=0)&&pr.get("flow")!=="parts"&&pr.get("car")!=="old"&&pr.get("car")!=="dither";t.activeTexture(t.TEXTURE0);const Ct=[];let Ie=!1,lf=-1,Za=0,sf=1,Ku=1.25,ff=.01,Ra=[-1.25,1.25,.6,.42];const Hu=(e,o,a)=>{const c=e.p.length/3,r=tt*Ze,l=(e.lo+e.hi)/2;for(let v=0;v<tt;v++)for(let s=0;s<Ze;s++){const x=e.order[Math.min(c-1,Math.floor((v*Ze+s)*c/r))],w=(s*tt+v)*4;o[w]=e.p[x*3],o[w+1]=e.p[x*3+1]-l,o[w+2]=e.p[x*3+2],a[w]=e.n[x*3],a[w+1]=e.n[x*3+1],a[w+2]=e.n[x*3+2],a[w+3]=e.rk?e.rk[x]:1}},Yu=(e,o)=>{const a=Yc&&!!e.e2&&!!e.ea,c=a?e.e2:e.e,r=(a?o.e2:o.e)??c,l=tt*Ze;if(!c||!r)return;const v=a?e.ea:null,s=a?o.ea??e.ea:null,x=c.length/6,w=(e.lo+e.hi)/2,h=(o.lo+o.hi)/2,[u,m,z]=[Vo[3],Vo[4],Vo[5]];for(let C=0;C<tt;C++)for(let n=0;n<Ze;n++){const p=Math.min(x-1,Math.floor((C*Ze+n)*x/l))*6,b=(n*tt+C)*4;u[b]=c[p],u[b+1]=c[p+1]-w,u[b+2]=c[p+2],u[b+3]=c[p+3],m[b]=c[p+4]-w,m[b+1]=c[p+5],m[b+2]=r[p],m[b+3]=r[p+1]-h,z[b]=r[p+2],z[b+1]=r[p+3],z[b+2]=r[p+4]-h,z[b+3]=r[p+5],v&&s&&(dr[b]=v[p/6],dr[b+1]=s[p/6])}},$a=(e,o=e)=>{const a=e.p.length/3,c=(e.lo+e.hi)/2;if(Hu(e,Vo[0],Vo[1]),Yu(e,o),Yc&&(t.activeTexture(t.TEXTURE21),t.bindTexture(t.TEXTURE_2D,nf),t.texSubImage2D(t.TEXTURE_2D,0,0,0,oo,ao,t.RGBA,t.FLOAT,dr)),q0){const u=o.p.length/3,m=tt*Ze,z=(o.lo+o.hi)/2;for(let C=0;C<tt;C++)for(let n=0;n<Ze;n++){const p=o.order[Math.min(u-1,Math.floor((C*Ze+n)*u/m))],b=(n*tt+C)*4;Ea[b]=o.p[p*3],Ea[b+1]=o.p[p*3+1]-z,Ea[b+2]=o.p[p*3+2];const A=Math.acos(Math.max(-1,Math.min(1,o.n[p*3+1]))),X=Math.atan2(o.n[p*3+2],o.n[p*3]);Ea[b+3]=Math.floor(A/Math.PI*2047)*4096+Math.floor((X+Math.PI)/(Math.PI*2)*4095),Yc&&(Ea[b+3]=((o.rk&&o.rk[p]<0?8:0)+Math.round((Math.abs(o.rk?o.rk[p]:1)-.7)/.3*7))*1048576+Math.round(A/Math.PI*1023)*1024+Math.round((X+Math.PI)/(Math.PI*2)*1023))}t.activeTexture(t.TEXTURE18),t.bindTexture(t.TEXTURE_2D,cf),t.texSubImage2D(t.TEXTURE_2D,0,0,0,oo,ao,t.RGBA,t.FLOAT,Ea)}const r=96,l=64,v=new Float32Array(r*l),s=e.lo,x=e.hi;for(let u=0;u<a;u++){const m=e.p[u*3],z=e.p[u*3+1],C=e.p[u*3+2],n=Math.min(r-1,Math.floor((Math.atan2(C,m)/(Math.PI*2)+1)%1*r)),p=Math.min(l-1,Math.floor((z-s)/(x-s+1e-6)*l)),b=Math.hypot(m,C);b>v[p*r+n]&&(v[p*r+n]=b)}for(let u=0;u<3;u++){const m=v.slice();for(let z=0;z<l;z++)for(let C=0;C<r;C++){let n=0,p=0,b=0;for(let A=-1;A<=1;A++)for(let X=-1;X<=1;X++){const G=m[Math.max(0,Math.min(l-1,z+A))*r+(C+X+r)%r];G>0&&(n+=G,p++,G>b&&(b=G))}v[z*r+C]=p?m[z*r+C]>0?n/p*.5+b*.5:n/p:0}}let w=0,h=0;for(let u=0;u<r*l;u++)Vo[2][u*4]=v[u],v[u]>0&&(w+=v[u],h++);w/=Math.max(1,h),_u.forEach((u,m)=>{t.activeTexture(t.TEXTURE10+m),t.bindTexture(t.TEXTURE_2D,u),t.texSubImage2D(t.TEXTURE_2D,0,0,0,Hc[m][0],Hc[m][1],t.RGBA,t.FLOAT,Vo[m])}),t.activeTexture(t.TEXTURE0),sf=e.hx*.92+e.hz*.39+.1,ff=Math.sqrt(e.area/a)*.95,Ra=[s-c,x-c,w,.42]},uf=["red","camera01","mbp","television02","vr50","vintagevideocamera","a7m4","classiclaptop","genelec","filmstripprojector8mm","panton","plasticmonoblocchair01","eames"],al=`${l0.dataset.base??""}/lab/obj/`,xr=4e4,gr=1.25/32e3,vf=(e,o,a)=>{const c=xr,r=gr,l={p:new Float32Array(c*3),n:new Float32Array(c*3),order:new Uint32Array(c),area:o,hx:0,hz:0,lo:1e9,hi:-1e9,idx:a},v=new Float32Array(c);for(let s=0;s<c;s++){for(let w=0;w<3;w++)l.p[s*3+w]=e[s*6+w]*r,l.n[s*3+w]=e[s*6+3+w]/32e3;const x=l.p[s*3+1];l.lo=Math.min(l.lo,x),l.hi=Math.max(l.hi,x),l.hx=Math.max(l.hx,Math.abs(l.p[s*3])),l.hz=Math.max(l.hz,Math.abs(l.p[s*3+2])),l.order[s]=s,v[s]=x+Math.atan2(l.p[s*3+2],l.p[s*3])*.03}return l.order.sort((s,x)=>v[s]-v[x]),l},hf=(e,o,a)=>{const c=o.length/6,r=40,l=25,v=new Float32Array(c),s=new Float32Array(c),x=new Float32Array(c);for(let m=0;m<c;m++){const z=m*6;v[m]=(o[z]+o[z+3])*.5,s[m]=(o[z+1]+o[z+4])*.5,x[m]=(o[z+2]+o[z+5])*.5}const w=Array.from({length:c},(m,z)=>z);w.sort((m,z)=>s[m]-s[z]);const h=new Float32Array(o.length);let u=0;for(let m=0;m<r;m++){const z=Math.floor(m*c/r),C=Math.floor((m+1)*c/r),n=w.slice(z,C).sort((p,b)=>Math.atan2(x[p],v[p])-Math.atan2(x[b],v[b]));for(let p=0;p<l;p++){const b=Math.floor(p*n.length/l),A=Math.floor((p+1)*n.length/l),X=n.slice(b,A).sort((G,v0)=>Math.hypot(v[G],x[G])-Math.hypot(v[v0],x[v0]));for(const G of X)a&&(a[u]=G),h.set(o.subarray(G*6,G*6+6),u++*6)}}return h},Qu=(e,o)=>{const a=o.length/6,c=gr,r=e.p.length/3,l=new Map,v=new Int32Array(a),s=new Int32Array(a),x=[],w=f=>{const V=(o[f]+32768)*4294967296+(o[f+1]+32768)*65536+(o[f+2]+32768);let O=l.get(V);return O===void 0&&(O=x.length/3,l.set(V,O),x.push(o[f]*c,o[f+1]*c,o[f+2]*c)),O};for(let f=0;f<a;f++)v[f]=w(f*6),s[f]=w(f*6+3);const h=x.length/3,u=new Float32Array(x),m=new Uint16Array(h),z=new Int32Array(h),C=new Float32Array(a);for(let f=0;f<h;f++)z[f]=f;const n=f=>{for(;z[f]!==f;)z[f]=z[z[f]],f=z[f];return f},p=new Float32Array(h),b=new Float32Array(h),A=new Float32Array(h);for(let f=0;f<a;f++){const V=v[f],O=s[f],M=u[O*3]-u[V*3],t0=u[O*3+1]-u[V*3+1],c0=u[O*3+2]-u[V*3+2],u0=Math.hypot(M,t0,c0),h0=u0>1e-9?1/u0:0;C[f]=u0,m[V]++,m[O]++,p[V]+=M*h0,b[V]+=t0*h0,A[V]+=c0*h0,p[O]-=M*h0,b[O]-=t0*h0,A[O]-=c0*h0;const B=n(V),e0=n(O);B!==e0&&(z[B]=e0)}const X=new Float32Array(h);for(let f=0;f<a;f++)X[n(v[f])]+=C[f];const G=new Float32Array(h);for(let f=0;f<h;f++)G[f]=m[f]===2?Math.hypot(p[f],b[f],A[f])/2:m[f]>=3?.7:0;const v0=Math.sqrt(e.area/r),a0=2*v0,E0=Math.max(4,Math.min(96,Math.floor(2.6/a0))),T0=2.6/E0,d0=f=>Math.min(E0-1,Math.max(0,Math.floor((f+1.3)/T0))),K=(f,V,O,M)=>{const t0=new Int32Array(E0*E0*E0+1),c0=new Int32Array(f);for(let B=0;B<f;B++)c0[B]=d0(V(B))+E0*(d0(O(B))+E0*d0(M(B))),t0[c0[B]+1]++;for(let B=0;B<E0*E0*E0;B++)t0[B+1]+=t0[B];const u0=new Int32Array(f),h0=t0.slice();for(let B=0;B<f;B++)u0[h0[c0[B]]++]=B;return{st:t0,it:u0}},H=(f,V,O,M,t0)=>{const c0=d0(V),u0=d0(O),h0=d0(M);for(let B=-1;B<=1;B++){const e0=h0+B;if(!(e0<0||e0>=E0))for(let p0=-1;p0<=1;p0++){const W0=u0+p0;if(!(W0<0||W0>=E0))for(let $0=-1;$0<=1;$0++){const K0=c0+$0;if(K0<0||K0>=E0)continue;const ot=K0+E0*(W0+E0*e0);for(let N0=f.st[ot];N0<f.st[ot+1];N0++)t0(f.it[N0])}}}},J=e.p,d=e.n,P=K(r,f=>J[f*3],f=>J[f*3+1],f=>J[f*3+2]),k=new Float32Array(a),S=new Float32Array(a);for(let f=0;f<a;f++){const V=v[f]*3,O=s[f]*3,M=(u[V]+u[O])*.5,t0=(u[V+1]+u[O+1])*.5,c0=(u[V+2]+u[O+2])*.5;let u0=0,h0=0,B=0,e0=0;H(P,M,t0,c0,p0=>{const W0=J[p0*3]-M,$0=J[p0*3+1]-t0,K0=J[p0*3+2]-c0;W0*W0+$0*$0+K0*K0<a0*a0&&(u0+=d[p0*3],h0+=d[p0*3+1],B+=d[p0*3+2],e0++)}),S[f]=e0>=3?1-Math.hypot(u0,h0,B)/e0:.15,k[f]=(G[v[f]]+G[s[f]])*.5}const U=new Float32Array(h),L=(f,V)=>{for(let O=0;O<V;O++){U.fill(0);for(let M=0;M<a;M++)U[v[M]]+=f[M],U[s[M]]+=f[M];for(let M=0;M<a;M++)f[M]=.5*f[M]+.25*(U[v[M]]/m[v[M]]+U[s[M]]/m[s[M]])}};L(k,8),L(S,4);const I=new Float32Array(a);for(let f=0;f<a;f++){const V=X[n(v[f])],O=S[f]*2-k[f]*1.2+Math.min(V,1)*.25;I[f]=V<.05?.05:O>.2?.76+Math.min(.24,(O-.2)*.3):.12+.37*Math.min(1,Math.max(0,(O+.5)/.7))}const q=new Float32Array(h*3);for(let f=0;f<3;f++){q.fill(0);for(let V=0;V<a;V++){const O=v[V]*3,M=s[V]*3;q[O]+=u[M],q[O+1]+=u[M+1],q[O+2]+=u[M+2],q[M]+=u[O],q[M+1]+=u[O+1],q[M+2]+=u[O+2]}for(let V=0;V<h;V++)if(m[V]===2)for(let O=0;O<3;O++)u[V*3+O]=u[V*3+O]*.5+q[V*3+O]*.25}const $=new Float32Array(a*6);for(let f=0;f<a;f++)$.set(u.subarray(v[f]*3,v[f]*3+3),f*6),$.set(u.subarray(s[f]*3,s[f]*3+3),f*6+3);const b0=new Uint32Array(a);e.e2=hf(e,$,b0);const f0=[];for(let f=0;f<a;f++)I[f]>=.5&&f0.push(f);const i0=f=>($[f0[f]*6]+$[f0[f]*6+3])*.5,k0=f=>($[f0[f]*6+1]+$[f0[f]*6+4])*.5,ht=f=>($[f0[f]*6+2]+$[f0[f]*6+5])*.5,i=K(f0.length,i0,k0,ht),D=1.2*v0;{let f=0;for(let M=0;M<a;M++)f+=C[M];const V=2*a0/Math.max(f/a,1e-4),O=new Float32Array(f0.length);for(let M=0;M<f0.length;M++){const t0=i0(M),c0=k0(M),u0=ht(M);let h0=0;H(i,t0,c0,u0,B=>{const e0=i0(B)-t0,p0=k0(B)-c0,W0=ht(B)-u0;e0*e0+p0*p0+W0*W0<a0*a0&&h0++}),O[M]=h0/V}for(let M=0;M<f0.length;M++)O[M]>2.2&&(I[f0[M]]=.5+(I[f0[M]]-.5)*Math.max(.12,2.2/O[M]))}e.ea=new Float32Array(a);for(let f=0;f<a;f++)e.ea[f]=I[b0[f]];e.rk=new Float32Array(r);let N=0,j=0,F=0;for(let f=0;f<r;f++)N+=J[f*3],j+=J[f*3+1],F+=J[f*3+2];N/=r,j/=r,F/=r;for(let f=0;f<r;f++){const V=J[f*3],O=J[f*3+1],M=J[f*3+2];let t0=D*D;H(i,V,O,M,B=>{const e0=i0(B)-V,p0=k0(B)-O,W0=ht(B)-M,$0=e0*e0+p0*p0+W0*W0;$0<t0&&(t0=$0)}),e.rk[f]=Math.min(1,Math.max(.7,Math.sqrt(t0)/D));const c0=V-N,u0=O-j,h0=M-F;d[f*3]*c0+d[f*3+1]*u0+d[f*3+2]*h0<.05*Math.hypot(c0,u0,h0)&&(e.rk[f]=-e.rk[f])}},mf=(e,o)=>fetch(`${al}${o}.edges.bin`).then(a=>a.ok?a.arrayBuffer():null).catch(()=>null).then(a=>{if(a&&a.byteLength===xr*12){const c=new Int16Array(a),r=new Float32Array(c.length);for(let l=0;l<c.length;l++)r[l]=c[l]*gr;e.e=hf(e,r),Yc&&Qu(e,c)}return e}),df=new URLSearchParams(location.search),Qc=q0&&!(parseInt(df.get("only")??"",10)>=0)&&df.get("flow")!=="parts",cl=new Set,yr=e=>{if(!Qc||cl.has(e)||ue)return;cl.add(e);const o=uf[e];fetch(`${al}${o}.s.bin`).then(a=>a.arrayBuffer()).then(a=>{if(ue)return;const c=new Float32Array(a,0,1)[0];return mf(vf(new Int16Array(a,8,xr*6),c,e),o).then(r=>{ue||(Ct.push(r),Ct.sort((l,v)=>l.idx-v.idx),Ie||($a(r),Ie=!0))})}).catch(()=>{cl.delete(e)})};q0&&!Qc&&uf.forEach((e,o)=>fetch(`${al}${e}.bin`).then(a=>a.arrayBuffer()).then(a=>{if(ue)return;const[c,r]=new Uint32Array(a,0,2),l=new Int16Array(a,8,c*3),v=new Uint16Array(a,8+c*6,r);let s=8+c*6+r*2;(c*6+r*2)%4&&(s+=2);const x=gr;let w=0;for(let h=0;h<r;h+=3){const u=v[h]*3,m=v[h+1]*3,z=v[h+2]*3,C=(l[m]-l[u])*x,n=(l[m+1]-l[u+1])*x,p=(l[m+2]-l[u+2])*x,b=(l[z]-l[u])*x,A=(l[z+1]-l[u+1])*x,X=(l[z+2]-l[u+2])*x;w+=Math.hypot(n*X-p*A,p*b-C*X,C*A-n*b)*.5}return mf(vf(new Int16Array(a,s,xr*6),w,o),e).then(h=>{ue||(Ct.push(h),Ct.sort((u,m)=>u.idx-m.idx),Ie?Ct.length>1&&$a(Ct[Za],Ct[(Za+1)%Ct.length]):($a(h),Ie=!0))})}).catch(()=>{})),Qc&&setTimeout(()=>yr(6),1500),Qc&&(setTimeout(()=>yr(0),9e3),setTimeout(()=>yr(1),16e3));const nl=t.createTexture(),Ju=R("uGlyphN");let Jc=[1,1,.5655,0];t.activeTexture(t.TEXTURE4),t.bindTexture(t.TEXTURE_2D,nl),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.NEAREST),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.NEAREST);const Xo=96,Zc=128,pf=60,xf=288;t.texImage2D(t.TEXTURE_2D,0,t.RG32F,fe?1024:1,fe?xf:1,0,t.RG,t.FLOAT,new Float32Array(fe?1024*xf*2:2)),t.activeTexture(t.TEXTURE0),t.uniform1i(R("uGlyph"),4);let ko=null;const L0={cap:.5,frac:.22,flow:.25,gap:1.22,gapL:1.12,zoff:.28,pct:.66,lift:0,dot:1,x0:-9,n:0,err:"",seg:.026,chlW:0,chlNow:0,chlReach:.25,chlSuck:.3,chlWarp:.1,chlFing:1,chlDot:.62,chlHold:0,gkOn:0,gkTm:12,gkEdge:0,gkEm:2,gkGiant:.35,gkTilt:-.3,gkSwing:.18,grOn:0,grLow:.9,grLen:14,tilt:[.2,-.1,.14,-.18,.07],swing:[0,0,0,0,0],dz:[-9,-9,-9,-9,-9]},qt=fe?{gk:R("uTyGk"),gk2:R("uTyGk2"),fld:R("uTyFld"),chl:R("uTyChl"),chl2:R("uTyChl2"),gr:R("uTyGr"),i:R("uTyI"),t4:R("uTy4"),t4a:R("uTy4A"),t4b:R("uTy4B"),t4s:R("uTy4S"),t4r:R("uTy4R")}:null,tc=[0,0,0,0,0,0];let rl=!1;const Tr=fe?t.createTexture():null;let il="",ll=13,gf=52,br=0,ec=0;if(qt&&Tr){t.activeTexture(t.TEXTURE22),t.bindTexture(t.TEXTURE_2D,Tr),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,1,1,0,t.RGBA,t.UNSIGNED_BYTE,new Uint8Array([255,128,128,0]));for(const e of[t.TEXTURE_MIN_FILTER,t.TEXTURE_MAG_FILTER])t.texParameteri(t.TEXTURE_2D,e,t.LINEAR);for(const e of[t.TEXTURE_WRAP_S,t.TEXTURE_WRAP_T])t.texParameteri(t.TEXTURE_2D,e,t.CLAMP_TO_EDGE);t.activeTexture(t.TEXTURE0),t.uniform1i(qt.fld,22)}const Zu=(e,o)=>{if(!ko||!Tr)return;const a=ko.field(e,o);t.activeTexture(t.TEXTURE22),t.bindTexture(t.TEXTURE_2D,Tr),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,a.w,a.h,0,t.RGBA,t.UNSIGNED_BYTE,a.data),t.activeTexture(t.TEXTURE0),ll=a.gap,gf=a.dmax,il=`${e},${o}`};let oc=1,yf="";const wr=(e,o)=>{let a=0,c=e.length;for(;a<c;){const r=a+c>>1;e[r]<o?a=r+1:c=r}return a};fe&&setTimeout(()=>{ue||Pu(()=>import("./typeForm.B9FCvT0V.js"),[]).then(e=>e.loadTypeForm(l0.dataset.base??"")).then(e=>{if(ue)return;const o=new Float32Array(1024*Zc*2);o.set(e.t4.pts.subarray(0,Math.min(e.t4.pts.length,o.length)));const a=new Float32Array(1024*pf*2);a.set(e.gk.pts.subarray(0,Math.min(e.gk.pts.length,a.length))),t.activeTexture(t.TEXTURE4),t.bindTexture(t.TEXTURE_2D,nl),t.texSubImage2D(t.TEXTURE_2D,0,0,Xo,1024,Zc,t.RG,t.FLOAT,o),t.texSubImage2D(t.TEXTURE_2D,0,0,Xo+Zc,1024,pf,t.RG,t.FLOAT,a),t.activeTexture(t.TEXTURE0),ko=e,L0.n=e.t4.n}).catch(e=>{L0.err=String(e)})},1200),Qc&&fetch(`${l0.dataset.base??""}/lab/glyph/hayashi.bin`).then(e=>e.arrayBuffer()).then(e=>{if(ue)return;const[o,a]=new Uint32Array(e,0,2),c=new Float32Array(e,8,1)[0],r=o+a,l=new Int16Array(e,12,r*2),v=1024,s=Math.ceil(r/v),x=new Float32Array(v*s*2);for(let w=0;w<r*2;w++)x[w]=l[w]/32767;t.activeTexture(t.TEXTURE4),t.bindTexture(t.TEXTURE_2D,nl),fe?t.texSubImage2D(t.TEXTURE_2D,0,0,0,v,Math.min(s,Xo),t.RG,t.FLOAT,x.subarray(0,v*Math.min(s,Xo)*2)):t.texImage2D(t.TEXTURE_2D,0,t.RG32F,v,s,0,t.RG,t.FLOAT,x),t.activeTexture(t.TEXTURE0),Jc=[o,a,c,1]}).catch(()=>{});const ac=1024,sl=16,mo=new Float32Array(ac*sl*4),$c=t.createTexture(),fl=R("uGaskN");t.activeTexture(t.TEXTURE6),t.bindTexture(t.TEXTURE_2D,$c),t.texImage2D(t.TEXTURE_2D,0,t.RGBA32F,ac,sl,0,t.RGBA,t.FLOAT,mo);for(const e of[t.TEXTURE_MIN_FILTER,t.TEXTURE_MAG_FILTER])t.texParameteri(t.TEXTURE_2D,e,t.NEAREST);for(const e of[t.TEXTURE_WRAP_S,t.TEXTURE_WRAP_T])t.texParameteri(t.TEXTURE_2D,e,t.CLAMP_TO_EDGE);t.activeTexture(t.TEXTURE0),t.uniform1i(R("uGask"),6);const _0={D:2.2,fk:.75,r:.0095,ap:.03,sfar:.012,sfarT:.035,flow:.24,roll:.085,ox:.04,oy:-.03,wmax:.24,seed:1,node:1,dD:-.04,zfA:.72,zfB:.16,zfT:9,zfPh:0,pull:.55,zf:-9,pick:[0,0,0],tapK:[-1,-1,0,0]},Go={D:3,fk:.68,ox:.16,oy:-.14,off:.19,offA:.6,T:1.8,acc:.35,rollK:.35,rollPh:.3,ph0:0,r:.008,band:1,nk0:.9,nk1:1.4,w0:.45,wmin:.3,wmaxL:.9,wmax:.24,ap:.02,zfK:1,fogA:1.15,fogB:1.75,ga:.7,gs0:1.5,gs1:7,gk:.6,dens:2,tex:.04,smooth:0,shA:0,shB:0,shC:0,spill:0,lt:0,prof:0,pmin:.3,lx:-.621,ly:.701,lz:.351,kx:-.66,ky:.72,kz:.1,cell:3.2,rho:.9,gmin:2.2,shZ0:.2,shZ1:.75,out:0,wl:.5,nodeK:0,ext:.75,joint:1,zn:.3,wcap:.06,clip:0,tfade:.22,fsm:1,zcB:.1,znB:.12,wcapB:9,fogAB:1.15,bigC:400,tfN:.1,hide:0,ring:0,ringW:5,ringN:3,grain:0,gd:.5,steer:1.4,boost:1.6,path:0,offP:.07,lkG:1,deep:0,tpA:1.12,tpB:1.25,tpC:1.4,dpL:.6,dpA:1.6,dpN:0,stat:[0,0,0,0,0,0]};let ul=!1,Tf=!1,tn=null,Er=null;if(xa){const e=(1+Math.sqrt(5))/2,o=Math.sqrt(5),a=[];for(let i=0;i<4;i++)for(let D=0;D<4;D++)for(let N=0;N<4;N++)for(let j=0;j<4;j++)new Set([i,D,N,j]).size===4&&a.push([i,D,N,j]);const c=i=>{let D=0;for(let N=0;N<4;N++)for(let j=N+1;j<4;j++)i[N]>i[j]&&D++;return D%2===0},r=(i,D,N,j)=>{for(const F of a)if(D===0||c(F)===(D===1))for(let f=0;f<16;f++){const V=F.map(M=>f>>M&1?-i[M]:i[M]),O=V.map(M=>M.toFixed(5)).join(",");j.has(O)||(j.add(O),N.push(V))}},l=[],v=new Set;r([0,0,2,2],0,l,v),r([1,1,1,o],0,l,v),r([1/e/e,e,e,e],0,l,v),r([1/e,1/e,1/e,e*e],0,l,v),r([0,1/e/e,1,e*e],1,l,v),r([0,1/e,e,o],1,l,v),r([1/e,1,e,2],1,l,v);for(const i of l)for(let D=0;D<4;D++)i[D]/=Math.sqrt(8);const s=(i,D)=>i[0]*D[0]+i[1]*D[1]+i[2]*D[2]+i[3]*D[3],x=Math.cos(.2709185204562205)-1e-5,w=[];for(let i=0;i<l.length;i++)for(let D=i+1;D<l.length;D++)s(l[i],l[D])>x&&w.push([i,D]);const h=[],u=new Set;r([1,0,0,0],0,h,u),r([.5,.5,.5,.5],0,h,u),r([e/2,.5,1/e/2,0],2,h,u),(l.length!==600||w.length!==1200||h.length!==120)&&console.error("morph e3: 120-cell",l.length,w.length,h.length);const m=new Float32Array(1024*16*4);w.forEach(([i,D],N)=>{m.set(l[i],N*8),m.set(l[D],N*8+4)}),l.forEach((i,D)=>m.set(i,(4096+D)*4)),t.activeTexture(t.TEXTURE6),t.bindTexture(t.TEXTURE_2D,$c),t.texSubImage2D(t.TEXTURE_2D,0,0,0,1024,16,t.RGBA,t.FLOAT,m),t.activeTexture(t.TEXTURE0);const z=R("uE3R"),C=R("uE3C"),n=R("uE3P"),p=R("uE3Q"),b=()=>{const i=new Float64Array(16);return i[0]=i[5]=i[10]=i[15]=1,i},A=(i,D)=>{const N=new Float64Array(16);for(let j=0;j<4;j++)for(let F=0;F<4;F++){let f=0;for(let V=0;V<4;V++)f+=i[j*4+V]*D[V*4+F];N[j*4+F]=f}return N},X=i=>{const D=new Float64Array(16);for(let N=0;N<4;N++)for(let j=0;j<4;j++)D[N*4+j]=i[j*4+N];return D},G=(i,D)=>[0,1,2,3].map(N=>i[N*4]*D[0]+i[N*4+1]*D[1]+i[N*4+2]*D[2]+i[N*4+3]*D[3]),v0=(i,D,N)=>{const j=Math.cos(N)-1,F=Math.sin(N),f=b();for(let V=0;V<4;V++)for(let O=0;O<4;O++)f[V*4+O]+=j*(i[V]*i[O]+D[V]*D[O])+F*(D[V]*i[O]-i[V]*D[O]);return f},a0=i=>{for(let D=0;D<4;D++){for(let j=0;j<D;j++){let F=0;for(let f=0;f<4;f++)F+=i[D*4+f]*i[j*4+f];for(let f=0;f<4;f++)i[D*4+f]-=F*i[j*4+f]}let N=0;for(let j=0;j<4;j++)N+=i[D*4+j]*i[D*4+j];N=Math.sqrt(N)||1;for(let j=0;j<4;j++)i[D*4+j]/=N}return i},E0=i=>{let D=i*2654435761>>>0;const N=()=>{D=D+1831565813>>>0;let F=D;return F=Math.imul(F^F>>>15,F|1),F^=F+Math.imul(F^F>>>7,F|61),((F^F>>>14)>>>0)/4294967296-.5},j=new Float64Array(16);for(let F=0;F<16;F++)j[F]=N();return a0(j)};let T0=NaN,d0=b(),K=b(),H=b(),J=b(),d=0,P=!1,k=0,S=300,U=2,L=null;const I=new Float32Array(16),q=new Float64Array(2400),$=new Float32Array(2048*4),b0=[1,Math.sin(.5*.2709185204562205)/Math.sin(.2709185204562205),0],f0=()=>{const i=U*U+1;return[0,0,2*U/i,(U*U-1)/i]},i0=(i,D)=>{const N=[(i-(g/2+_0.ox*g))/S,-(D-(y/2+_0.oy*y))/S,-1],j=Math.hypot(N[0],N[1],N[2]);return[N[0]/j,N[1]/j,N[2]/j]},k0=i=>{const D=G(X(H),i);let N=0,j=-2;for(let F=0;F<120;F++){const f=s(h[F],D);f>j&&(j=f,N=F)}return N},ht=i=>{K=a0(A(A(A(X(J),i),J),K)),H=A(A(J,K),d0)};if(Er=(i,D)=>{const N=i0(i,D),j=k0(f0());let F=0,f=[0,0,U];for(let V=0;V<160;V++){const O=f[0]*f[0]+f[1]*f[1]+f[2]*f[2];F+=.03*(1+O)*.5,f=[N[0]*F,N[1]*F,U+N[2]*F];const M=f[0]*f[0]+f[1]*f[1]+f[2]*f[2],t0=[2*f[0]/(M+1),2*f[1]/(M+1),2*f[2]/(M+1),(M-1)/(M+1)],c0=k0(t0);if(c0!==j){const u0=G(H,h[c0]),h0=f0(),B=Math.max(-1,Math.min(1,s(u0,h0))),e0=u0.map((W0,$0)=>W0-B*h0[$0]),p0=Math.hypot(e0[0],e0[1],e0[2],e0[3]);p0>1e-6&&(L={u:e0.map(W0=>W0/p0),ang:Math.acos(B),t0:Q,done:0}),_0.tapK=[j,c0,Math.acos(B),V];return}}},tn=(i,D,N)=>{_0.seed!==T0&&(T0=_0.seed,d0=E0(T0)),i<72&&(K=b(),L=null,P=!1,k=0);const j=Math.max(0,i-72);U=_0.D+_0.dD*j,S=_0.fk*Math.min(g,y),J=A(v0([0,0,0,-1],[0,0,1,0],_0.flow*j),v0([1,0,0,0],[0,1,0,0],_0.roll*j)),H=A(A(J,K),d0);const F=f0(),f=i>=72&&i<84;if(L){const M=Math.min(1,(Q-L.t0)/.9),t0=M*M*(3-2*M);ht(v0(L.u,F,L.ang*(t0-L.done))),L.done=t0,M>=1&&(L=null)}if(k=A0&&f?k+D:0,k>.25&&!L){const M=i0(D0,F0),t0=U*U+1,c0=U*M[2],u0=[2*M[0]*t0/(t0*t0),2*M[1]*t0/(t0*t0),(2*M[2]*t0-4*U*c0)/(t0*t0),4*c0/(t0*t0)],h0=Math.hypot(u0[0],u0[1],u0[2],u0[3]);ht(v0(u0.map(B=>B/h0),F,_0.pull*Math.min(1,(k-.25)/1)*D))}const V=1/(U*(_0.zfA+_0.zfB*Math.sin(6.2831853*j/_0.zfT+_0.zfPh)));if(N&&f){for(let B=0;B<600;B++){const e0=l[B];for(let p0=0;p0<4;p0++)q[B*4+p0]=H[p0*4]*e0[0]+H[p0*4+1]*e0[1]+H[p0*4+2]*e0[2]+H[p0*4+3]*e0[3]}const M=g/2+_0.ox*g,t0=y/2+_0.oy*y;let c0=1e9,u0=0,h0=1e9;for(let B=0;B<1200;B++){const e0=w[B][0]*4,p0=w[B][1]*4;let W0=0,$0=0,K0=0,ot=0,N0=!1;for(let Jt=0;Jt<=12;Jt++){const Wt=Jt/12,pe=Math.sin((1-Wt)*.2709185204562205),Ne=Math.sin(Wt*.2709185204562205),so=pe*q[e0]+Ne*q[p0],Zt=pe*q[e0+1]+Ne*q[p0+1],nt=pe*q[e0+2]+Ne*q[p0+2],Q0=pe*q[e0+3]+Ne*q[p0+3],Bt=Math.hypot(so,Zt,nt,Q0),Y0=1-Q0/Bt,J0=Y0>.003?U-nt/Bt/Y0:-1;if(J0<.08){N0=!1;continue}const pt=M+S*so/Bt/Y0/J0,H0=t0-S*Zt/Bt/Y0/J0,gt=S*_0.r/Y0/J0;if(N0){const Pt=pt-W0,mt=H0-$0,ke=Pt*Pt+mt*mt,xt=ke>1e-6?Math.max(0,Math.min(1,((D0-W0)*Pt+(F0-$0)*mt)/ke)):0,_=Math.hypot(W0+Pt*xt-D0,$0+mt*xt-F0)-(ot+(gt-ot)*xt),z0=K0+(J0-K0)*xt;_<=0?z0<h0&&(h0=z0,c0=_,u0=z0):h0>1e8&&_<c0&&(c0=_,u0=z0)}W0=pt,$0=H0,K0=J0,ot=gt,N0=!0}}P||(d=V+(d-V)*Vt,P=!0),c0<80&&(d+=(1/Math.max(.3,Math.min(1.4*U,u0))-d)*(1-Math.exp(-D/.16)),_0.pick=[c0,u0,1/d])}else Vt<.03&&(P=!1);!P&&Vt<.03&&(d=V);const O=_0.zf>0?1/_0.zf:V+(d-V)*Math.min(1,Vt*1.2);{for(let B=0;B<600;B++){const e0=l[B];for(let p0=0;p0<4;p0++)q[B*4+p0]=H[p0*4]*e0[0]+H[p0*4+1]*e0[1]+H[p0*4+2]*e0[2]+H[p0*4+3]*e0[3]}const M=g/2+_0.ox*g,t0=y/2+_0.oy*y,c0=_0.wmax*Math.min(g,y),u0=[0,0,0],h0=[0,0,0];for(let B=0;B<1200;B++){const e0=w[B][0]*4,p0=w[B][1]*4;let W0=!1,$0=!1,K0=0;for(let N0=0;N0<3;N0++){const Jt=b0[N0],Wt=b0[2-N0],pe=Jt*q[e0]+Wt*q[p0],Ne=Jt*q[e0+1]+Wt*q[p0+1],so=Jt*q[e0+2]+Wt*q[p0+2],nt=1-(Jt*q[e0+3]+Wt*q[p0+3]);if(nt<4e-4){$0=!0;break}const Q0=U-so/nt;if(Q0<.2){W0=!0;continue}u0[N0]=M+S*pe/nt/Q0,h0[N0]=t0-S*Ne/nt/Q0,K0=Math.max(K0,Math.min(c0,S*_0.r/nt/Q0+S*_0.ap*Math.abs(1/Q0-O)+1))}let ot=1;if($0)ot=0;else if(!W0){const N0=Math.hypot(u0[1]-u0[0],h0[1]-h0[0])+Math.hypot(u0[2]-u0[1],h0[2]-h0[1]);K0+=.15*N0,Math.max(u0[0],u0[1],u0[2])<-K0||Math.min(u0[0],u0[1],u0[2])>g+K0||Math.max(h0[0],h0[1],h0[2])<-K0||Math.min(h0[0],h0[1],h0[2])>y+K0?ot=0:ot=N0>140?1:N0>56?2:N0>20?4:8}$[B*4]=ot}t.activeTexture(t.TEXTURE6),t.bindTexture(t.TEXTURE_2D,$c),t.texSubImage2D(t.TEXTURE_2D,0,0,5,1024,2,t.RGBA,t.FLOAT,$),t.activeTexture(t.TEXTURE0)}for(let M=0;M<16;M++)I[M]=H[M];t.uniform4fv(z,I),t.uniform4f(C,U,S,1/O,_0.ap),t.uniform4f(n,_0.r,_0.ox*g,_0.oy*y,_0.wmax*Math.min(g,y)),t.uniform4f(p,_0.node,(_0.sfar+(_0.sfarT-_0.sfar)*Math.min(1,Vt*1.2))*Math.min(g,y),0,0)},Ha>=2){if(Ha===3){const g0=new URLSearchParams(location.search),o0=g0.get("hide")!=="0",Z=(o0?{p:[1,0,0,1,1],q:[1,0,0,0,1],e:[1,0,0,2,2],e0:[1,0,0,0,2],ab:[.75,.45,0,0,0],a:[1,0,0,0,0],b:[0,.8,0,0,0],c:[0,0,1,0,0]}[g0.get("shade")??"e"]:null)??[0,0,0,0,0];Go.clip={a:1,b:2,c:3}[g0.get("clip")??""]??0,Go.fsm=g0.get("grad")==="0"?0:1,Go.path=g0.get("path")==="0"?0:1,Go.deep=Go.path&&g0.get("deep")!=="0"?1:0,Object.assign(Go,{out:1,r:.014,wl:.5,nodeK:o0?0:1,hide:o0?1:0,wcap:o0?.11:.06,ring:0,grain:0,ga:.6,shA:Z[0],shB:Z[1],shC:Z[2],lt:Z[3],prof:Z[4]})}const i=Go,D=.6283185307179586,N=R("uE3O"),j=R("uE3S"),F=R("uE3T"),f=R("uE3U"),V=R("uE3L"),O=new Int32Array(1200),M=new Uint8Array(600),t0=new Int32Array(1200),c0=new Float32Array(1200),u0=new Uint8Array(1200),h0=new Uint8Array(1200).fill(2),B=[0,0,0],e0=new Uint8Array(600),p0=new Uint8Array(600),W0=new Float32Array(1200),$0=new Float32Array(600),K0=new Int32Array(600),ot=new Float32Array(600),N0=new Int32Array(600);let Jt=-1e9;const Wt=R("uE3M"),pe=R("uE3W"),Ne=R("uE3F"),so=R("uE3K"),Zt=R("uE3J"),nt=new Uint8Array(1200),Q0=new Float32Array(10800),Bt=[];{const g0=h[0];let o0=h[1],m0=-2;for(let Y=1;Y<120;Y++){const at=s(g0,h[Y]);at<.9999&&at>m0&&(m0=at,o0=h[Y])}const E=new Float64Array(16),Z=[[.31,.83,.22,.41],[.17,-.29,.91,.23],o0,g0.map(Y=>-Y)],R0=new Float64Array(16);[Z[3],Z[2],Z[0],Z[1]].forEach((Y,at)=>{for(let fo=0;fo<4;fo++)R0[at*4+fo]=Y[fo]}),a0(R0);for(let Y=0;Y<4;Y++)E[Y]=R0[8+Y],E[4+Y]=R0[12+Y],E[8+Y]=R0[4+Y],E[12+Y]=R0[Y];d0=E}const Y0=new Float32Array(5120*4),J0=new Float32Array(2048*4),pt=new Int32Array(1200),H0=new Float32Array(1200);let gt=!1,Pt=0,mt=0,ke=b();const xt=g0=>{const o0=A(ke,J);K=a0(A(A(A(X(o0),g0),o0),K)),H=A(A(o0,K),d0)};let _=null;const z0=g0=>{const o0=U*U+1,m0=U*g0[2],E=[2*g0[0]/o0,2*g0[1]/o0,(2*g0[2]*o0-4*U*m0)/(o0*o0),4*m0/(o0*o0)],Z=Math.hypot(E[0],E[1],E[2],E[3]);return E.map(R0=>R0/Z)},r0=(g0,o0)=>{const m0=[(g0-(g/2+i.ox*g))/S,-(o0-(y/2+i.oy*y))/S,-1],E=Math.hypot(m0[0],m0[1],m0[2]);return[m0[0]/E,m0[1]/E,m0[2]/E]},V0=(g0,o0)=>{const m0=Math.max(-1,Math.min(1,s(g0,o0))),E=o0.map((R0,Y)=>R0-m0*g0[Y]),Z=Math.hypot(E[0],E[1],E[2],E[3]);return{ang:Math.acos(m0),v:Z>1e-9?E.map(R0=>R0/Z):null}};let rt=0,B0=0,ft=0,ut=null;const j0=(g0,o0)=>{const m0=r0(g0,o0),E=Math.hypot(m0[0],m0[1])||1,Z=Math.atan2(Math.hypot(m0[0],m0[1]),-m0[2])*i.lkG;return[m0[0]/E*Z,m0[1]/E*Z]};Er=(g0,o0)=>{if(i.path){const Z=j0(g0,o0);ut={x:Z[0],y:Z[1],t0:Q,done:0};return}const m0=z0(r0(g0,o0)),E=V0(m0,z0([0,0,-1]));_={T:m0,v:E.v??m0,ang:E.v?E.ang:0,t0:Q,done:0},gt=!0},tn=(g0,o0,m0)=>{g0<72&&(K=b(),_=null,gt=!1,Pt=0,mt=0,rt=B0=ft=0,ut=null);const E=Math.max(0,g0-72),Z=g0>=72&&g0<84,R0=i.path>0;if(R0){let T=0,S0=0,U0=1.6;if(ut){const Rt=Math.min(1,(Q-ut.t0)/.8),Dt=Rt*Rt*(3-2*Rt);ft+=D*(Dt-ut.done),ut.done=Dt,T=ut.x,S0=ut.y,U0=i.steer,Rt>=1&&(ut=null)}else if(m0&&Z){const Rt=j0(D0,F0);T=Rt[0],S0=Rt[1],U0=i.steer}const Mt=1-Math.exp(-o0*U0);rt+=(T-rt)*Mt,B0+=(S0-B0)*Mt,Pt=A0&&Z?Pt+o0:0,mt+=((Pt>.2?i.boost:0)-mt)*(1-Math.exp(-o0/.35)),ft+=D/i.T*mt*o0}U=i.D,S=i.fk*Math.min(g,y);const Y=Math.hypot(U,1),at=2*Math.atan(U),fo=E/i.T,$2=((at-D/2)/D%1+1)%1,Xs=D*(fo+i.acc*Math.sin(6.2831853*(fo-$2))/6.2831853)+i.ph0+(R0?ft:0);J=A(v0([0,0,0,-1],[0,0,1,0],Xs),v0([1,0,0,0],[0,1,0,0],i.rollK*Xs+i.rollPh));const Fi=z0([0,0,-1]),Gs=f0();if(ke=v0(Gs,z0([Math.cos(i.offA),Math.sin(i.offA),0]),R0?i.offP:i.off),H=A(A(A(ke,J),K),d0),R0){const T=Math.hypot(rt,B0);T>1e-6&&(H=A(A(A(v0(z0([rt/T,B0/T,0]),Fi,T),ke),J),d0))}else if(_){const T=Math.min(1,(Q-_.t0)/.8),S0=T*T*(3-2*T),U0=S0-_.done;_.done=S0,_.ang>1e-4&&xt(v0(_.T,_.v,_.ang*U0)),xt(v0([0,0,0,-1],[0,0,1,0],D*U0)),T>=1&&(_=null)}else if(m0&&Z){const T=V0(z0(r0(D0,F0)),Fi);T.v&&T.ang>.002&&(xt(v0(z0(r0(D0,F0)),T.v,T.ang*(1-Math.exp(-o0*i.steer)))),gt=!0)}else if(gt){let T=-2,S0=null;for(let U0=0;U0<120;U0++){const Mt=G(H,h[U0]),Rt=s(Mt,Gs);if(Rt>.9435||Rt<.5)continue;const Dt=Mt.map((At,kt)=>At-Rt*Gs[kt]),se=Math.hypot(Dt[0],Dt[1],Dt[2],Dt[3]),M0=s(Dt,Fi)/se;M0>T&&(T=M0,S0=Dt.map(At=>At/se))}if(S0){const U0=V0(S0,Fi);U0.v&&U0.ang>1e-4&&xt(v0(S0,U0.v,U0.ang*(1-Math.exp(-o0*1.6))))}}R0||(Pt=A0&&Z?Pt+o0:0),R0||(mt+=((Pt>.2?i.boost:0)-mt)*(1-Math.exp(-o0/.35))),!R0&&mt>.001&&(xt(v0([0,0,0,-1],[0,0,1,0],D/i.T*mt*o0)),gt=!0);const xu=i.zfK*Y,Oc=i.fogA*Y,Ci=i.fogB*Y,Ws=Math.min(g,y),gu=i.wmax*Ws;for(let T=0;T<600;T++){const S0=l[T];for(let U0=0;U0<4;U0++)q[T*4+U0]=H[U0*4]*S0[0]+H[U0*4+1]*S0[1]+H[U0*4+2]*S0[2]+H[U0*4+3]*S0[3]}const yu=g/2+i.ox*g,Tu=y/2+i.oy*y,ze=[0,0,0],Pe=[0,0,0],Et=[0,0,0],ja=[0,0,0];let qi=0,_i=0,Oi=0;const Bi=i.out&&i.clip===2,tv=Bi?i.zcB:.2,ev=Bi?i.znB:i.zn,ov=Bi?i.wcapB:i.wcap,av=Bi?i.fogAB*Y:Oc,cv=g0<72||g0<Jt-1e-4||g0-Jt>.25;Jt=g0,M.fill(0),p0.set(e0),e0.fill(0),i.deep&&nt.fill(0),$0.fill(0),K0.fill(-1),ot.fill(0),N0.fill(-1);for(let T=0;T<1200;T++){const S0=w[T][0]*4,U0=w[T][1]*4;let Mt=!1,Rt=!1,Dt=0,se=1e9,M0=0,At=0,kt=1e9;B[0]=B[1]=B[2]=1e9;for(let C0=0;C0<3;C0++){const yt=b0[C0],xe=b0[2-C0],Qe=yt*q[S0]+xe*q[U0],Ht=yt*q[S0+1]+xe*q[U0+1],Xa=yt*q[S0+2]+xe*q[U0+2],To=1-(yt*q[S0+3]+xe*q[U0+3]);if(To<4e-4){Rt=!0;break}const bo=U-Xa/To;if(B[C0]=bo,bo<tv){Mt=!0,At++,se=Math.min(se,.2),Et[C0]=0,ja[C0]=0;continue}if(se=Math.min(se,bo),M0=Math.max(M0,bo),i.deep){const ku=Math.hypot(Qe/To,Ht/To,Xa/To-U),zu=bo/ku;kt=Math.min(kt,ku<=Y?1:(1+(Qe*Qe+Ht*Ht+Xa*Xa)/(To*To))/(2*bo)*zu/Math.max(Y-U*zu,1e-4))}ze[C0]=yu+S*Qe/To/bo,Pe[C0]=Tu-S*Ht/To/bo,Et[C0]=S*i.r/To/bo,ja[C0]=Math.min(gu,S*i.ap*Math.abs(1/bo-1/xu)),Dt=Math.max(Dt,Et[C0]*Math.max(1,i.band)+ja[C0]*Math.max(1,i.gk)+4)}if(pt[T]=0,H0[T]=0,J0[T*4]=0,J0[T*4+1]=0,t0[T]=0,i.out&&i.clip){J0[T*4]=0,J0[T*4+1]=1,J0[T*4+2]=2,J0[T*4+3]=-1;const C0=Math.max(Et[0],Et[1],Et[2]),yt=Rt||se>Ci||M0>av?2:At===3||Mt||se<ev||C0>ov*Ws?1:0,xe=yt?0:1;if(yt&&(h0[T]=yt),xe||(W0[T]=0),cv||i.clip===2)c0[T]=xe;else if(i.clip===3&&c0[T]!==xe&&(c0[T]===0||c0[T]===1)&&yt!==1&&h0[T]===2&&C0*Math.min(Math.hypot(ze[2]-ze[0],Pe[2]-Pe[0]),g+y)<i.bigC)c0[T]=xe;else if(c0[T]!==xe){let Qe=!0;if(c0[T]===0||c0[T]===1)if(xe&&h0[T]===2){const Ht=p0[w[T][0]]>0,Xa=p0[w[T][1]]>0;Ht||Xa?u0[T]=Ht&&Xa?B[0]<=B[2]?0:1:Ht?0:1:(W0[T]+=o0)<.4?Qe=!1:u0[T]=B[0]<=B[2]?0:1}else u0[T]=h0[T]===1?B[0]>=B[2]?0:1:B[0]<=B[2]?0:1;if(Qe){const Ht=i.clip===3&&h0[T]===1?i.tfN:i.tfade;c0[T]=xe?Math.min(1,c0[T]+o0/Ht):Math.max(0,c0[T]-o0/Ht)}}if(c0[T]<=0)continue;if(c0[T]<1){const Qe=c0[T]*c0[T]*(3-2*c0[T]);u0[T]===0?(J0[T*4+1]=Qe,M[w[T][0]]=1):(J0[T*4]=1-Qe,M[w[T][1]]=1);const Ht=h0[T]===1?64:16;t0[T]=8,O[T]=0,pt[T]=Ht,qi+=Ht+8,Oi++;continue}M[w[T][0]]=1,M[w[T][1]]=1,e0[w[T][0]]++,e0[w[T][1]]++}else{if(Rt||se>Ci||At===3)continue;if(i.out){if(R0?i.deep?kt>i.tpC:M0>Oc:Mt||se<i.zn||M0>Oc||Math.max(Et[0],Et[1],Et[2])>i.wcap*Ws)continue;M[w[T][0]]=1,M[w[T][1]]=1}}let Me=300,Bo=Math.max(Et[0],Et[1],Et[2]),Ni=Math.max(ja[0],ja[1],ja[2]),ji=0;if(!Mt){const C0=Math.hypot(ze[1]-ze[0],Pe[1]-Pe[0]),yt=Math.hypot(ze[2]-ze[1],Pe[2]-Pe[1]);if(Me=C0+yt,Dt+=.15*Me,Math.max(ze[0],ze[1],ze[2])<-Dt||Math.min(ze[0],ze[1],ze[2])>g+Dt||Math.max(Pe[0],Pe[1],Pe[2])<-Dt||Math.min(Pe[0],Pe[1],Pe[2])>y+Dt)continue;Bo=Et[1],Ni=ja[1];const xe=C0*(Et[0]+Et[1]+.3),Qe=yt*(Et[1]+Et[2]+.3),Ht=xe/Math.max(1e-6,xe+Qe);ji=Math.max(-.95,Math.min(.95,(.5-Ht)/Math.max(.02,Ht*(1-Ht))))}const Ia=Me>140?64:Me>56?32:Me>20?16:8,Va=Math.min(1,Math.max(0,(Ni-i.gs0)/Math.max(.01,i.gs1-i.gs0))),nr=1-Math.min(1,Math.max(0,(se-Oc)/(Ci-Oc))),rr=i.ga*Math.min(2,Math.max(.8,.8+.3*Bo)),Hs=Math.min(Me,1.5*(g+y)),rv=Math.min(1,Math.max(0,(Bo-i.nk0)/i.nk1)),Ru=i.out?i.grain?Math.min(6e3,i.gd*Hs*Va*nr):0:i.smooth?0:Math.min(6e3,(i.dens*Hs*2*(Bo*i.band+.4)*rv/(Math.PI*rr*rr)+i.tex*Hs*(.3+Va))*nr);if(O[T]=i.out&&i.ring&&!Mt&&Bo>i.ringW?8*i.ringN:0,pt[T]=Ia,H0[T]=Ru,J0[T*4]=1,J0[T*4+1]=ji,qi+=Ia+O[T],_i+=Ru,Oi++,i.deep){nt[T]=Mt?0:1;for(let C0=0;C0<3;C0++)Q0[T*9+C0*3]=ze[C0],Q0[T*9+C0*3+1]=Pe[C0],Q0[T*9+C0*3+2]=Et[C0]}if(i.out&&i.fsm)for(let C0=0;C0<3;C0+=2){const yt=w[T][C0>>1];Et[C0]>$0[yt]?(ot[yt]=$0[yt],N0[yt]=K0[yt],$0[yt]=Et[C0],K0[yt]=T*2+(C0>>1)):Et[C0]>ot[yt]&&(ot[yt]=Et[C0],N0[yt]=T*2+(C0>>1))}}if(i.out)for(let T=0;T<600;T++)J0[(1200+T)*4]=M[T],J0[(1200+T)*4+1]=K0[T]<0?0:(K0[T]>>1)+1,J0[(1200+T)*4+2]=K0[T]&1,J0[(1200+T)*4+3]=N0[T]<0?0:((N0[T]>>1)+1)*(N0[T]&1?-1:1);const bu=i.out?i.nodeK>=1?[0]:i.hide&&i.joint?[1,2]:[]:[],nv=38*bu.length;let Bc=0,Nc=0,yo=0,cr=0;if(Bt.length=0,i.deep){const T=A(H,X(A(J,d0))),S0=M0=>{const At=G(T,[0,0,Math.sin(M0),-Math.cos(M0)]),kt=1-At[3],Me=U-At[2]/kt;return{X:At,wq:kt,z:Me,k:kt<.001||Me<.3?-1:kt*Me}};let U0=0,Mt=-1;for(let M0=0;M0<360;M0++){const At=S0(M0*Math.PI/180);At.k>Mt&&(Mt=At.k,U0=M0*Math.PI/180)}for(let M0=Math.PI/360;M0>1e-5;M0/=2)for(const At of[U0-M0,U0+M0]){const kt=S0(At);kt.k>Mt&&(Mt=kt.k,U0=At)}const Rt=S0(U0);Bc=yu+S*Rt.X[0]/Rt.wq/Rt.z,Nc=Tu-S*Rt.X[1]/Rt.wq/Rt.z;const Dt=M0=>{let At=1e9;for(let kt=0;kt<2;kt++){const Me=Q0[M0*9+kt*3],Bo=Q0[M0*9+kt*3+1],Ni=Q0[M0*9+kt*3+3],ji=Q0[M0*9+kt*3+4],Ia=Ni-Me,Va=ji-Bo,nr=Ia*Ia+Va*Va,rr=nr>1e-9?Math.max(0,Math.min(1,((Bc-Me)*Ia+(Nc-Bo)*Va)/nr)):0;At=Math.min(At,Math.hypot(Me+Ia*rr-Bc,Bo+Va*rr-Nc)-Math.max(Q0[M0*9+kt*3+2],Q0[M0*9+kt*3+5]))}return At};let se=1e9;for(let M0=0;M0<1200;M0++)pt[M0]&&nt[M0]&&(se=Math.min(se,Dt(M0)));if(yo=se-.3,yo>1.5&&Bc>-yo&&Nc>-yo&&Bc<g+yo&&Nc<y+yo){for(let M0=0;M0<1200;M0++)pt[M0]&&nt[M0]&&Dt(M0)<i.dpA*yo/i.dpL+1&&Bt.push(M0);for(let M0=yo;M0>.35&&cr<12;M0*=i.dpL)cr++}else yo=0}i.dpN=Bt.length*cr;const Ks=4864-nv-Bt.length*cr,wu=Ks*16-qi-Oi*16,Eu=_i>wu?Math.max(0,wu)/_i:1;Y0.fill(0);let Kt=0;for(let T=0;T<1200&&Kt<Ks;T++){if(!pt[T])continue;const S0=Math.min(Ks-Kt,Math.ceil((pt[T]+O[T]+t0[T]+H0[T]*Eu)/16)),U0=S0*16;for(let Mt=0;Mt<S0;Mt++,Kt++)Y0[Kt*4]=T,Y0[Kt*4+1]=Mt,Y0[Kt*4+2]=Math.min(pt[T],U0)+1e3*O[T]+(t0[T]?1e5:0),Y0[Kt*4+3]=U0}for(const T of bu)for(let S0=0;S0<38;S0++,Kt++)Y0[Kt*4]=-1-S0*16,Y0[Kt*4+1]=T,Y0[Kt*4+3]=16;for(let T=1;T<=cr;T++)for(const S0 of Bt)Kt<4864&&(Y0[Kt*4]=S0+2048*T,Y0[Kt*4+1]=0,Y0[Kt*4+2]=8,Y0[Kt*4+3]=16,Kt++);i.stat=[Oi,qi,Math.round(_i),+Eu.toFixed(3),Kt,+Xs.toFixed(3)],t.activeTexture(t.TEXTURE6),t.bindTexture(t.TEXTURE_2D,$c),t.texSubImage2D(t.TEXTURE_2D,0,0,5,1024,2,t.RGBA,t.FLOAT,J0),t.texSubImage2D(t.TEXTURE_2D,0,0,8,1024,5,t.RGBA,t.FLOAT,Y0),t.activeTexture(t.TEXTURE0);for(let T=0;T<16;T++)I[T]=H[T];if(t.uniform4fv(z,I),t.uniform4f(C,U,S,xu,i.ap),t.uniform4f(n,i.r,i.ox*g,i.oy*y,gu),t.uniform4f(p,0,0,0,0),t.uniform4f(Wt,i.out?3:2,i.ga,i.gs0,i.gs1),i.out&&t.uniform4f(N,i.wl,i.nodeK>=1?i.nodeK:0,i.hide?1:0,i.grain?1:0),Tf=!!i.out&&!!i.hide,i.out){const T=i.hide?1:0;t.uniform4f(j,i.shA*T,i.shB*T,i.shC*T,i.spill),t.uniform4f(F,i.cell,i.rho,i.gmin,.2709185204562205/i.r);const S0=i.lt>1.5?[i.kx,i.ky,i.kz]:[i.lx,i.ly,i.lz],U0=Math.hypot(S0[0],S0[1],S0[2])||1;t.uniform4f(f,i.lt,i.prof,i.pmin,i.fsm),t.uniform4f(V,S0[0]/U0,S0[1]/U0,S0[2]/U0,0)}i.out?t.uniform4f(pe,.05,i.nodeK>=1||i.hide&&i.joint?0:i.ext,i.shZ0*Y,i.shZ1*Y):t.uniform4f(pe,i.band,i.w0,i.wmin,i.wmaxL),t.uniform4f(Ne,i.out?1e4:Oc,i.out?1e5:Ci,i.smooth?1:0,i.gk),i.out&&(t.uniform4f(so,Bc,Nc,i.dpL,i.dpA),t.uniform4f(Zt,yo,i.deep?i.tpA:0,i.deep?i.tpB:0,i.deep?i.tpC:0))}}}const en=256,on=1,cc=new Float32Array(en*on*4),vl=t.createTexture(),bf=R("uFrmN"),ka=16,nc=10,za=new Float32Array(ka*nc*2),Pa=new Float32Array(ka*nc*2),Rr=new Float32Array(ka*nc*4);let wf=!1;t.activeTexture(t.TEXTURE16),t.bindTexture(t.TEXTURE_2D,vl),t.texImage2D(t.TEXTURE_2D,0,t.RGBA32F,en,on+1,0,t.RGBA,t.FLOAT,new Float32Array(en*(on+1)*4));for(const e of[t.TEXTURE_MIN_FILTER,t.TEXTURE_MAG_FILTER])t.texParameteri(t.TEXTURE_2D,e,t.NEAREST);for(const e of[t.TEXTURE_WRAP_S,t.TEXTURE_WRAP_T])t.texParameteri(t.TEXTURE_2D,e,t.CLAMP_TO_EDGE);t.activeTexture(t.TEXTURE0),t.uniform1i(R("uFrm"),16),t.uniform4f(bf,0,0,0,0);const Le=[];if(q0){const e=(r,l,v,s)=>s.every(([x,w,h])=>{const u=1/r,m=l/r,z=v/r;return x===0?Math.abs((w<0?m+1:1-m)-u)<1e-7*Math.max(1,u)+1e-10:Math.abs(Math.hypot(m-w/x,z-h/x)-(u+1/x))<1e-7*Math.max(1,u+1/x)}),o=(r,l,v,s)=>{const x=r[0]+l[0]+v[0]+2*Math.sqrt(Math.max(0,r[0]*l[0]+l[0]*v[0]+v[0]*r[0]));if(1/x<.0012||s>40)return;const w=r[1]*l[1]-r[2]*l[2]+l[1]*v[1]-l[2]*v[2]+v[1]*r[1]-v[2]*r[2],h=r[1]*l[2]+r[2]*l[1]+l[1]*v[2]+l[2]*v[1]+v[1]*r[2]+v[2]*r[1],u=Math.hypot(w,h),m=Math.sqrt(Math.max(0,(u+w)/2)),z=(h<0?-1:1)*Math.sqrt(Math.max(0,(u-w)/2));for(const C of[1,-1]){const n=r[1]+l[1]+v[1]+2*C*m,p=r[2]+l[2]+v[2]+2*C*z;if(e(x,n,p,[r,l,v])){const b=[x,n,p];Le.push(n/x,p/x,1/x),o(r,l,b,s+1),o(l,v,b,s+1),o(r,v,b,s+1);return}}};Le.push(0,0,1),o([0,-1,0],[1,0,0],[1,0,2],0),o([0,1,0],[1,0,0],[1,0,2],0);const a=Array.from({length:Le.length/3},(r,l)=>l).sort((r,l)=>Le[l*3+2]-Le[r*3+2]),c=Le.slice();a.forEach((r,l)=>{Le[l*3]=c[r*3],Le[l*3+1]=c[r*3+1],Le[l*3+2]=c[r*3+2]})}let an=-.6,rc=.1333,hl="",ml=[0,0];const dl=new URLSearchParams(location.search).get("gask")==="old",kr=Math.log(321.9968943799899);let cn=0,Ma=0,ic=kr/7;const Aa=q0&&!dl?{1:1,2:2,3:3,4:4,5:5}[new URLSearchParams(location.search).get("type")??""]??0:0,Ef=Aa>0,nn="SSIBILITY OF ANOTHER OBJECT EVERY STRUCTURE THE POSSIBILITY OF ANOTHER ORDER WHAT WE PERCEIVE AS NECESSARY MAY BE NOTHING MORE THAN AN ARRANGEMENT ";let rn=0,Rf=!1,zr=0,Pr=0;const kf=new URLSearchParams(location.search).get("type")??"",zf=q0?kf==="weave"?10:Number(/^p([1-9])$/.exec(kf)?.[1]??0):0;let Nt=null,pl=null,xl=-1,Pf=!1,Mr=!1,Mf=0,Af=0,lc=0,gl=0,Ar=0,yl=-1,sc=1,Lr=0;const Lf=[4.6,9.5,17.5,21,27.5,34.5,42.8,56,62,72,84,99.5],$u=[1.3,1.8,1.6,2,1.5,1.9,1.5,1.8,1.8,2.2,1.4,2],te=zf?zt(Ae,Tv):null,Tl=te?t.createTexture():null,Sr=te?t.createTexture():null,La=te?{rect:t.getUniformLocation(te,"uRect"),res:t.getUniformLocation(te,"uRes"),k:t.getUniformLocation(te,"uK"),ab:t.getUniformLocation(te,"uAb"),law:t.getUniformLocation(te,"uLaw"),weave:t.getUniformLocation(te,"uWeave")}:null;if(te&&Tl&&Sr){for(const[e,o]of[[t.TEXTURE17,Tl],[t.TEXTURE18,Sr]]){t.activeTexture(e),t.bindTexture(t.TEXTURE_2D,o),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,1,1,0,t.RGBA,t.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));for(const a of[t.TEXTURE_MIN_FILTER,t.TEXTURE_MAG_FILTER])t.texParameteri(t.TEXTURE_2D,a,t.LINEAR);for(const a of[t.TEXTURE_WRAP_S,t.TEXTURE_WRAP_T])t.texParameteri(t.TEXTURE_2D,a,t.CLAMP_TO_EDGE)}t.activeTexture(t.TEXTURE0),t.useProgram(te),t.uniform1i(t.getUniformLocation(te,"uTypeTex"),17),t.uniform1i(t.getUniformLocation(te,"uOld"),18),t.uniform1i(t.getUniformLocation(te,"uFrame"),2),t.useProgram(Lt),Pu(()=>import("./typeHero.DkW-kqf7.js"),__vite__mapDeps([0,1,2])).then(e=>e.mountTypeHero(zf,l0.dataset.base??"")).then(e=>{ue?e?.layer.dispose():e&&(Nt=e.layer,pl=e.scene,Pf=e.weave)}).catch(()=>{})}const t2=t.createTexture();t.activeTexture(t.TEXTURE20),t.bindTexture(t.TEXTURE_2D,t2),t.texImage2D(t.TEXTURE_2D,0,t.R8,1,1,0,t.RED,t.UNSIGNED_BYTE,new Uint8Array(1));for(const e of[t.TEXTURE_MIN_FILTER,t.TEXTURE_MAG_FILTER])t.texParameteri(t.TEXTURE_2D,e,t.LINEAR);t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.REPEAT),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),t.activeTexture(t.TEXTURE0),t.useProgram(Lt),t.uniform1i(R("uTubeTy"),20);const Ur=(e,o)=>({x:e.clientX-o.left,y:e.clientY-o.top-lc,t:e.timeStamp}),ge=Ef?zt(Ae,Aa>=3?yv:gv):null,bl=ge?t.createTexture():null,ln=ge?{view:t.getUniformLocation(ge,"uView"),dpr:t.getUniformLocation(ge,"uDprT"),ty:t.getUniformLocation(ge,"uTy"),res:t.getUniformLocation(ge,"uRes")}:null;let Sf=!1;const e2=()=>{Sf=!0;const e=320,o=2560,a=2240,c=document.createElement("canvas");c.width=o,c.height=a;const r=c.getContext("2d");if(!r)return;r.fillStyle="#000",r.fillRect(0,0,o,a),r.fillStyle="#fff",r.textBaseline="alphabetic",r.font="200 100px SokiTypeA";const l=r.measureText("H").actualBoundingBoxAscent/100||.81,v=.72*e/l;r.font=`200 ${v.toFixed(2)}px SokiTypeA`;for(let m=0;m<26;m++){const z=String.fromCharCode(65+m),C=r.measureText(z);let n=m%8*e,p=Math.floor(m/8)*e;r.fillText(z,n+(e-C.width)/2,p+.86*e);const b=26+m,A=C.actualBoundingBoxLeft,X=C.actualBoundingBoxRight,G=C.actualBoundingBoxAscent,v0=C.actualBoundingBoxDescent;n=b%8*e,p=Math.floor(b/8)*e;const a0=.06*e,E0=(e-2*a0)/Math.max(1,A+X),T0=(e-2*a0)/Math.max(1,G+v0);r.save(),r.setTransform(E0,0,0,T0,n+a0+A*E0,p+a0+G*T0),r.fillText(z,0,0),r.restore()}const s=t,x=s.createTexture();s.activeTexture(s.TEXTURE18),s.bindTexture(s.TEXTURE_2D,x),s.texImage2D(s.TEXTURE_2D,0,s.R8,s.RED,s.UNSIGNED_BYTE,c),s.generateMipmap(s.TEXTURE_2D),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_MIN_FILTER,s.LINEAR_MIPMAP_LINEAR),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_MAG_FILTER,s.LINEAR);for(const m of[s.TEXTURE_WRAP_S,s.TEXTURE_WRAP_T])s.texParameteri(s.TEXTURE_2D,m,s.CLAMP_TO_EDGE);const w=nn.replace(/ /g,""),h=new Uint8Array(w.length);for(let m=0;m<w.length;m++)h[m]=w.charCodeAt(m)-65;const u=s.createTexture();s.activeTexture(s.TEXTURE19),s.bindTexture(s.TEXTURE_2D,u),s.pixelStorei(s.UNPACK_ALIGNMENT,1),s.texImage2D(s.TEXTURE_2D,0,s.R8UI,w.length,1,0,s.RED_INTEGER,s.UNSIGNED_BYTE,h),s.pixelStorei(s.UNPACK_ALIGNMENT,4);for(const m of[s.TEXTURE_MIN_FILTER,s.TEXTURE_MAG_FILTER])s.texParameteri(s.TEXTURE_2D,m,s.NEAREST);s.activeTexture(s.TEXTURE0)};if(ge&&bl){Aa>=3&&(t.useProgram(ge),t.uniform1i(t.getUniformLocation(ge,"uAtlas"),18),t.uniform1i(t.getUniformLocation(ge,"uTxt"),19),t.useProgram(Lt)),t.activeTexture(t.TEXTURE17),t.bindTexture(t.TEXTURE_2D,bl),t.texImage2D(t.TEXTURE_2D,0,t.R8,1,1,0,t.RED,t.UNSIGNED_BYTE,new Uint8Array(1));for(const o of[t.TEXTURE_MIN_FILTER,t.TEXTURE_MAG_FILTER])t.texParameteri(t.TEXTURE_2D,o,t.NEAREST);for(const o of[t.TEXTURE_WRAP_S,t.TEXTURE_WRAP_T])t.texParameteri(t.TEXTURE_2D,o,t.CLAMP_TO_EDGE);t.activeTexture(t.TEXTURE0),t.useProgram(ge),t.uniform1i(t.getUniformLocation(ge,"uTypeTex"),17),t.useProgram(Lt),new FontFace("SokiTypeA",`url(${l0.dataset.base??""}/lab/type/big-shoulders-display-latin-200-normal.woff2)`,{weight:"200"}).load().then(o=>{document.fonts.add(o),Rf=!0}).catch(()=>{})}const o2=()=>{zr=s0.width,Pr=s0.height;const e=s0.width/Math.max(1,g),o=Math.min(g,y),a=document.createElement("canvas");a.width=zr,a.height=Pr;const c=a.getContext("2d");if(!c)return;c.fillStyle="#000",c.fillRect(0,0,zr,Pr),c.font="200 100px SokiTypeA";const r=c.measureText("H").actualBoundingBoxAscent/100||.81,l=Math.max(6,.016*g),v=g-2*l,s=new Map,x=h=>{let u=s.get(h);return u===void 0&&(u=c.measureText(h).width/e,s.set(h,u)),u},w=h=>{c.font=`200 ${(h*e).toFixed(2)}px SokiTypeA`,s.clear()};if(c.fillStyle="#fff",c.textBaseline="alphabetic",Aa===2){const h=nn.replace(/ /g,""),u=h.length,m=a0=>h[(a0%u+u)%u],z=96,C=Math.max(120,y-64-z),n=.18,p=Math.min(.25*g,.18*y),b=Math.max(3,Math.round((C+n*p)/((1+n)*p))),A=C/(b+(b-1)*n);w(A/r);const X=[6,4,6,5,6,4,5,3],G=[...new Set([...nn.split(" ").filter(a0=>a0.length>=4),"OTHER","EVER","VERY","THING","RANGE","THAT","HERE","WERE"])],v0=(a0,E0)=>{let T0=E0;for(;T0>2;T0--){let d0=0;for(let K=0;K<T0;K++)d0+=x(m(a0+K));if((v-d0)/(T0-1)>=.25*A)break}return T0};for(let a0=0;a0<b;a0++){const E0=X[a0%X.length];let T0=a0===0?0:Math.round(a0*u*.618),d0=v0(T0,E0);for(let P=0;P<24;P++){let k="";for(let S=0;S<d0;S++)k+=m(T0+S);if(!G.some(S=>k.includes(S)))break;T0++,d0=v0(T0,E0)}let K=0;for(let P=0;P<d0;P++)K+=x(m(T0+P));const H=(v-K)/(d0-1),J=(z+a0*A*(1+n)+A)*e;let d=l;for(let P=0;P<d0;P++){const k=m(T0+P);c.fillText(k,d*e,J),d+=x(k)+H}}}else{const h=.154*o,u=h/r,m=1.93*h,z=Math.max(96,.127*y),C=.062*u;w(u);const n=nn.length,p=b=>nn[(b%n+n)%n];for(let b=0;z+b*m+h<=y*.9;b++){let A=b===0?0:Math.round(b*n*.618);if(b>0)for(;p(A)===" "||p(A-1)===" ";)A++;let X=0,G=1,v0=1e9;for(let K=1;K<400&&(X+=x(p(A+K-1))+(K>1?C:0),p(A+K-1)!==" "&&Math.abs(X-v)<v0&&(v0=Math.abs(X-v),G=K),!(X>v*1.2));K++);let a0=0;for(let K=0;K<G;K++)a0+=x(p(A+K));const E0=G>1?(v-a0)/(G-1):0,T0=(z+b*m+h)*e;let d0=l;for(let K=0;K<G;K++){const H=p(A+K);H!==" "&&c.fillText(H,d0*e,T0),d0+=x(H)+E0}}}t.activeTexture(t.TEXTURE17),t.bindTexture(t.TEXTURE_2D,bl),t.texImage2D(t.TEXTURE_2D,0,t.R8,t.RED,t.UNSIGNED_BYTE,a),t.activeTexture(t.TEXTURE0)};function a2(e,o){const a=Math.min(g,y),c=Math.min(1,Math.max(0,(e-75)/9)),r=c*c*(3-2*c),l=a*2.3*Math.pow(6.2/2.3,r),v=.18+(.01-.18)*Math.pow(r,.7),s=-.18+(-.045+.18)*Math.pow(r,.7),x=.4887+(g>y?Math.PI/2:0),w=Math.cos(x),h=Math.sin(x),u=g*.5,m=y*.5,z=.5*Math.hypot(g,y)+40,C=.1*a,n=[],p=(P,k,S)=>{const U=P-v,L=k-s,I=u+l*(w*U-h*L),q=m-l*(h*U+w*L),$=S*l;$<.35||$>2e6||n.push(I,q,$)};p(.5,0,.5),p(-.5,0,.5);const b=Le.length/3;for(let P=-70;P<=70;P++){const k=2*P+an,S=Math.abs(k);if(S>3){const U=-1/k,L=-v,I=U-s,q=u+l*(w*L-h*I),$=m-l*(h*L+w*I),b0=l*1.6/(S*S-2);if(q+b0<-40||q-b0>g+40||$+b0<-40||$-b0>y+40)continue}for(let U=0;U<b;U++){const L=Le[U*3],I=Le[U*3+1]+k,q=Le[U*3+2];if(S>4&&q*l/((S-1.5)*(S-1.5))<.3)break;const $=L*L+I*I-q*q;Math.abs($)<1e-12||p(L/$,-I/$,q/Math.abs($))}}const A=Array.from({length:n.length/3},(P,k)=>k).sort((P,k)=>n[k*3+2]-n[P*3+2]),X=[];for(let P=0;P<A.length&&X.length<ac*sl/2;P++){const k=A[P],S=n[k*3],U=n[k*3+1],L=n[k*3+2],I=Math.hypot(S-u,U-m);let q=0,$=Math.PI*2;if(I+L>z){if(I>=L+z||L>=I+z)continue;const k0=Math.acos(Math.max(-1,Math.min(1,(L*L+I*I-z*z)/(2*L*I))));q=Math.atan2(m-U,u-S)-k0,$=2*k0}const b0=.5*Math.min(.06*L,C),f0=L<1.3,i0=b0>1.2;X.push({X:S,Y:U,R:L,hw:b0,a0:q,da:$,dot:f0,eL:f0?0:L*$*(i0?2:1),ar:i0?L*$*2*b0:0})}let G=0,v0=0,a0=0;for(const P of X)P.dot&&G++,v0+=P.eL,a0+=P.ar;const E0=Math.max(1.25,v0/Math.max(1,.62*(o-G)));let T0=0;const d0=X.map(P=>P.dot?0:Math.max(4,Math.ceil(P.eL/E0)));for(const P of d0)T0+=P;const K=a0>0?Math.min(.16,Math.max(0,o-G-T0)/a0):0;let H=0,J=0;for(let P=0;P<X.length;P++){const k=X[P],S=d0[P],U=k.dot?1:S+Math.floor(k.ar*K);if(J+U>o)break;const L=H*8;mo[L]=k.X,mo[L+1]=k.Y,mo[L+2]=k.dot?k.R:k.R-k.hw,mo[L+3]=k.hw,mo[L+4]=k.a0,mo[L+5]=k.dot?0:k.da,mo[L+6]=J,mo[L+7]=S*1e4+U,J+=U,H++}const d=Math.max(1,Math.ceil(H*2/ac));return t.activeTexture(t.TEXTURE6),t.bindTexture(t.TEXTURE_2D,$c),t.texSubImage2D(t.TEXTURE_2D,0,0,0,ac,d,t.RGBA,t.FLOAT,mo.subarray(0,d*ac*4)),t.activeTexture(t.TEXTURE0),[H,J]}const Uf=t.createBuffer();t.bindBuffer(t.ARRAY_BUFFER,Uf),t.bufferData(t.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),t.STATIC_DRAW),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,2,t.FLOAT,!1,0,0),t.depthFunc(t.LEQUAL),t.blendFunc(t.ONE,t.ONE_MINUS_SRC_ALPHA),t.clearColor(0,0,0,1);const y0=new Float32Array(w0*4*5),Df=t.createTexture();t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_2D,Df),t.texImage2D(t.TEXTURE_2D,0,t.RGBA32F,w0,5,0,t.RGBA,t.FLOAT,y0);for(const e of[t.TEXTURE_MIN_FILTER,t.TEXTURE_MAG_FILTER])t.texParameteri(t.TEXTURE_2D,e,t.NEAREST);for(const e of[t.TEXTURE_WRAP_S,t.TEXTURE_WRAP_T])t.texParameteri(t.TEXTURE_2D,e,t.CLAMP_TO_EDGE);const Ff=t.createTexture();t.activeTexture(t.TEXTURE1),t.bindTexture(t.TEXTURE_2D,Ff);const c2=new Uint8Array($t*it*uo*it*4).fill(30);t.texImage2D(t.TEXTURE_2D,0,t.RGBA,$t*it,uo*it,0,t.RGBA,t.UNSIGNED_BYTE,c2);for(const e of[t.TEXTURE_MIN_FILTER,t.TEXTURE_MAG_FILTER])t.texParameteri(t.TEXTURE_2D,e,t.LINEAR);for(const e of[t.TEXTURE_WRAP_S,t.TEXTURE_WRAP_T])t.texParameteri(t.TEXTURE_2D,e,t.CLAMP_TO_EDGE);const fc=new Float32Array(30).fill(1),n2=t.createTexture();t.activeTexture(t.TEXTURE5),t.bindTexture(t.TEXTURE_2D,n2),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,1,1,0,t.RGBA,t.UNSIGNED_BYTE,new Uint8Array([128,128,0,255]));const r2=new Float32Array(30),wl=document.createElement("canvas");wl.width=wl.height=16;const Cf=wl.getContext("2d",{willReadFrequently:!0}),i2=e=>{Cf.drawImage(e,0,0,16,16);const o=Cf.getImageData(0,0,16,16).data;let a=0,c=0,r=0;for(let v=0;v<o.length;v+=4){const s=Math.max(o[v],o[v+1],o[v+2])/255,x=Math.min(o[v],o[v+1],o[v+2])/255;a+=s-x,c+=s,r+=s*s}const l=o.length/4;return a/l+1.5*Math.sqrt(Math.max(0,r/l-(c/l)**2))},qf=t.createTexture();t.activeTexture(t.TEXTURE8),t.bindTexture(t.TEXTURE_2D,qf),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,$t*it,uo*it,0,t.RGBA,t.UNSIGNED_BYTE,new Uint8Array($t*it*uo*it*4));for(const e of[t.TEXTURE_MIN_FILTER,t.TEXTURE_MAG_FILTER])t.texParameteri(t.TEXTURE_2D,e,t.LINEAR);for(const e of[t.TEXTURE_WRAP_S,t.TEXTURE_WRAP_T])t.texParameteri(t.TEXTURE_2D,e,t.CLAMP_TO_EDGE);const _f=t.createTexture();t.activeTexture(t.TEXTURE9),t.bindTexture(t.TEXTURE_2D,_f),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,$t*it,uo*it,0,t.RGBA,t.UNSIGNED_BYTE,new Uint8Array($t*it*uo*it*4));for(const e of[t.TEXTURE_MIN_FILTER,t.TEXTURE_MAG_FILTER])t.texParameteri(t.TEXTURE_2D,e,t.LINEAR);for(const e of[t.TEXTURE_WRAP_S,t.TEXTURE_WRAP_T])t.texParameteri(t.TEXTURE_2D,e,t.CLAMP_TO_EDGE);const Dr=document.createElement("canvas");Dr.width=Dr.height=it;const l2=Dr.getContext("2d"),El=new URLSearchParams(location.search),uc=l0.dataset.set==="3d"&&!(parseInt(El.get("only")??"",10)>=0)&&El.get("flow")!=="parts"&&El.get("img")!=="all",sn=10,Rl=[],Fr=[];let vc=uc?Math.min($e,sn):0;No.slice(0,$e).forEach((e,o)=>{const a=new Image;a.decoding="async",uc&&o<sn&&(a.onerror=()=>{vc--}),a.onload=()=>{uc&&o<sn&&vc--,!ue&&(fc[o]=a.naturalWidth/a.naturalHeight,r2[o]=i2(a),l2.drawImage(a,0,0,it,it),t.activeTexture(t.TEXTURE1),t.bindTexture(t.TEXTURE_2D,Ff),t.texSubImage2D(t.TEXTURE_2D,0,o%$t*it,Math.floor(o/$t)*it,t.RGBA,t.UNSIGNED_BYTE,Dr),t.useProgram(Lt),t.uniform1fv(W.asp,fc))},uc&&o>=sn?Rl.push(()=>{a.src=e.dataset.src||""}):a.src=e.dataset.src||"";const c=r=>{if(e.dataset.depth&&e.dataset.flat===void 0){if(r!==2){const l=new Image;r===1&&(l.onerror=()=>{vc--}),l.onload=()=>{if(r===1&&vc--,ue)return;const v=document.createElement("canvas");v.width=v.height=it;const s=v.getContext("2d");s.filter="blur(2px)",s.drawImage(l,0,0,it,it),t.activeTexture(t.TEXTURE8),t.bindTexture(t.TEXTURE_2D,qf),t.texSubImage2D(t.TEXTURE_2D,0,o%$t*it,Math.floor(o/$t)*it,t.RGBA,t.UNSIGNED_BYTE,v)},r===1&&vc++,l.src=e.dataset.depth}if(r!==1&&e.dataset.bg){const l=new Image;l.onload=()=>{if(ue)return;const v=document.createElement("canvas");v.width=v.height=it,v.getContext("2d").drawImage(l,0,0,it,it),t.activeTexture(t.TEXTURE9),t.bindTexture(t.TEXTURE_2D,_f),t.texSubImage2D(t.TEXTURE_2D,0,o%$t*it,Math.floor(o/$t)*it,t.RGBA,t.UNSIGNED_BYTE,v)},l.src=e.dataset.bg}}};uc?o<sn?(c(1),Fr.push(()=>c(2))):Fr.push(()=>c(0)):c(0)});let Of=!1,Bf=0;const s2=()=>{Of=!0;const e=[...Rl,...Fr];Rl.length=Fr.length=0;let o=0;const a=()=>{ue||o>=e.length||(e[o++](),setTimeout(a,70))};a()};t.uniform1fv(W.asp,fc);const Cr=t.createFramebuffer(),Nf=t.createRenderbuffer(),jf=t.createRenderbuffer(),kl=t.createFramebuffer(),hc=t.createTexture();function f2(e,o,a){t.bindRenderbuffer(t.RENDERBUFFER,Nf),t.renderbufferStorageMultisample(t.RENDERBUFFER,a,t.RGBA8,e,o),t.bindRenderbuffer(t.RENDERBUFFER,jf),t.renderbufferStorageMultisample(t.RENDERBUFFER,a,t.DEPTH_COMPONENT24,e,o),t.bindFramebuffer(t.FRAMEBUFFER,Cr),t.framebufferRenderbuffer(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.RENDERBUFFER,Nf),t.framebufferRenderbuffer(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.RENDERBUFFER,jf),t.activeTexture(t.TEXTURE2),t.bindTexture(t.TEXTURE_2D,hc),t.texImage2D(t.TEXTURE_2D,0,t.RGBA8,e,o,0,t.RGBA,t.UNSIGNED_BYTE,null);for(const c of[t.TEXTURE_MIN_FILTER,t.TEXTURE_MAG_FILTER])t.texParameteri(t.TEXTURE_2D,c,t.NEAREST);for(const c of[t.TEXTURE_WRAP_S,t.TEXTURE_WRAP_T])t.texParameteri(t.TEXTURE_2D,c,t.CLAMP_TO_EDGE);t.bindFramebuffer(t.FRAMEBUFFER,kl),t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,hc,0),t.clear(t.COLOR_BUFFER_BIT),sr=Math.ceil(e/8),fr=Math.ceil(o/8),t.activeTexture(t.TEXTURE24);for(let c=0;c<2;c++){t.bindTexture(t.TEXTURE_2D,Vc[c]),t.texImage2D(t.TEXTURE_2D,0,t.RGBA8,sr,fr,0,t.RGBA,t.UNSIGNED_BYTE,null);for(const r of[t.TEXTURE_MIN_FILTER,t.TEXTURE_MAG_FILTER])t.texParameteri(t.TEXTURE_2D,r,t.NEAREST);for(const r of[t.TEXTURE_WRAP_S,t.TEXTURE_WRAP_T])t.texParameteri(t.TEXTURE_2D,r,t.CLAMP_TO_EDGE);t.bindFramebuffer(t.FRAMEBUFFER,lr[c]),t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,Vc[c],0)}t.activeTexture(t.TEXTURE2),t.bindFramebuffer(t.FRAMEBUFFER,kl)}const I0=e=>{const o=Math.min(1,Math.max(0,e));return o*o*(3-2*o)},u2=e=>{const o=e+.001,a={D:0,pw:0,a:0,hd:0,gr:0,k1:0,k2:0,on:!1,km:0,pol:0,tl:0};if(o>=61&&o<61.5){const c=(o-61)/.5;a.D=1-(1-c)*(1-c),a.a=I0(c/.3),a.gr=I0(c),a.km=1,a.k2=I0((o-61.06)/.14),a.pol=I0((o-61.12)/.14),a.k1=I0((o-61.22)/.22)}else if(o>=61.5&&o<62){const c=(o-61.5)/.5;a.D=1-I0(c),a.a=1-I0((c-.25)/.75),a.hd=1-I0(c/.4),a.gr=1-I0(c),a.k1=a.k2=1,a.tl=I0(c)}else if(o>=62&&o<71.6)a.tl=1,a.k1=a.k2=1;else if(o>=71.6&&o<72){const c=(o-71.6)/.4;a.D=c,a.a=I0(c),a.gr=I0(c),a.k1=a.k2=1,a.tl=1-I0(c)}else if(o>=72&&o<72.8){const c=(o-72)/.8;a.D=1-I0(c),a.a=1-I0((c-.6)/.4),a.hd=1-I0(c/.3),a.gr=1-I0(c),a.k1=1-I0((o-72.04)/.4),a.k2=1-I0((o-72.1)/.4)}return a.on=a.a>0||a.tl>0,a},v2=e=>{const o={D:0,pw:0,a:0,hd:0,gr:0,k1:0,k2:0,on:!1,km:0,pol:0,tl:0};if(e>=60.9&&e<61.5){const a=Math.min(1,(e-60.9)/.5);o.D=1-(1-a)*(1-a),o.a=I0(a/.3),o.gr=I0(a),o.k1=I0((e-61.08)/.32),o.k2=I0((e-61.16)/.34)}else if(e>=61.5&&e<62.3){const a=(e-61.5)/.8;o.D=1+(G0.g-1)*I0(a),o.pw=I0(a),o.a=1,o.hd=1-I0(a/.3),o.gr=1,o.k1=o.k2=1}else if(e>=62.3&&e<71.6)o.D=G0.g,o.pw=1,o.a=1,o.gr=1,o.k1=o.k2=1;else if(e>=71.6&&e<72){const a=(e-71.6)/.4;o.D=G0.g+(1-G0.g)*I0(a),o.pw=1-I0(a),o.a=1,o.gr=1,o.k1=o.k2=1}else if(e>=72&&e<72.8){const a=(e-72)/.8;o.D=1-I0(a),o.a=1-I0((a-.6)/.4),o.hd=1-I0(a/.3),o.gr=1-I0(a),o.k1=1-I0((e-72.04)/.4),o.k2=1-I0((e-72.1)/.4)}return o.on=o.a>0,o},Sa=(e,o,a,c,r)=>{t.bindTexture(t.TEXTURE_2D,wa.tex[e]),t.texImage2D(t.TEXTURE_2D,0,t.RGBA8,o,a,0,t.RGBA,t.UNSIGNED_BYTE,null),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,r?t.LINEAR_MIPMAP_LINEAR:c?t.LINEAR:t.NEAREST),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,c?t.LINEAR:t.NEAREST);for(const l of[t.TEXTURE_WRAP_S,t.TEXTURE_WRAP_T])t.texParameteri(t.TEXTURE_2D,l,t.CLAMP_TO_EDGE);r&&t.generateMipmap(t.TEXTURE_2D),t.bindFramebuffer(t.FRAMEBUFFER,wa.fbo[e]),t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,wa.tex[e],0)},fn={D:0,a:0,hd:0,tl:0},h2=(e,o)=>{const a=wa,c=e>=0?Xc?v2(e):u2(e):null,r=a.last;if(a.last=e,!c||!c.on)return t.useProgram(X0),t.uniform4f(Qs,0,0,0,0),!1;const l=s0.width,v=s0.height,s=Math.max(1,Math.ceil(l/4)),x=Math.max(1,Math.ceil(v/4));(a.w!==l||a.h!==v)&&(a.w=l,a.h=v,a.lw=s,a.lh=x,a.holdOk=!1,t.activeTexture(t.TEXTURE31),Sa(0,s,x,!1,!1),t.activeTexture(t.TEXTURE27),Sa(4,s,x,!0,!0),t.activeTexture(t.TEXTURE28),Sa(1,s,x,!0,!1),t.activeTexture(t.TEXTURE29),Sa(2,s,x,!0,!1),t.activeTexture(t.TEXTURE30),Sa(3,l,v,!1,!1),a.uT&&(t.activeTexture(t.TEXTURE23),Sa(5,s,x,!0,!1),Sa(6,s,x,!0,!1),a.tLast=-1),t.bindTexture(t.TEXTURE_2D,null));const w=Xc?0:.001;for(const z of[61.5,72])r>=z-.3&&r<z-w&&e>=z-w&&(t.bindFramebuffer(t.READ_FRAMEBUFFER,a.fbo[1]),t.bindFramebuffer(t.DRAW_FRAMEBUFFER,a.fbo[2]),t.blitFramebuffer(0,0,s,x,0,0,s,x,t.COLOR_BUFFER_BIT,t.NEAREST),a.holdOk=!0,a.holdCut=z);a.holdOk&&(e<a.holdCut-w||e>a.holdCut+.6)&&(a.holdOk=!1);const h=a.holdOk?c.hd:0;t.activeTexture(t.TEXTURE2),t.bindTexture(t.TEXTURE_2D,hc),t.bindFramebuffer(t.FRAMEBUFFER,a.fbo[0]),t.viewport(0,0,s,x),t.useProgram(Wc),t.uniform2i(a.uD.sz,l,v),t.drawArrays(t.TRIANGLE_STRIP,0,4),t.activeTexture(t.TEXTURE31),t.bindTexture(t.TEXTURE_2D,a.tex[0]),(Xc||c.a>0||h>0)&&(t.bindFramebuffer(t.FRAMEBUFFER,a.fbo[4]),t.useProgram(Gc),t.uniform2i(a.uI.sz,s,x),t.drawArrays(t.TRIANGLE_STRIP,0,4),t.activeTexture(t.TEXTURE27),t.bindTexture(t.TEXTURE_2D,a.tex[4]),t.generateMipmap(t.TEXTURE_2D),t.bindFramebuffer(t.FRAMEBUFFER,a.fbo[1]),t.useProgram(Ro),t.uniform2f(a.uB.sz,s,x),t.uniform4f(a.uB.bk,G0.R*x*c.D,G0.K,G0.gain,c.pw),t.uniform4f(a.uB.d,G0.top,G0.bot,G0.mid,G0.band),t.uniform1f(a.uB.pt,G0.pt),t.uniform4f(a.uB.m,c.km,c.pol,G0.H,G0.G),t.drawArrays(t.TRIANGLE_STRIP,0,4));let m=0;if(a.uT&&c.tl>0){const z=a.tLast<0||e<a.tLast||e-a.tLast>.3,C=a.tIdx,n=1-a.tIdx;if(t.activeTexture(t.TEXTURE23),t.bindTexture(t.TEXTURE_2D,a.tex[5+C]),t.bindFramebuffer(t.FRAMEBUFFER,a.fbo[5+n]),t.useProgram(eo),t.uniform2i(a.uT.sz,s,x),t.uniform4f(a.uT.k,Math.exp(-Math.max(0,Math.min(o,.1))/G0.tau),G0.th0,G0.th1,z?1:0),G0.dir){const p=Math.max(e-52,0),b=s/Math.max(1,g),A=z?1:Math.max(0,Math.min(4,(e-a.tLast)/Math.max(.001,o)));t.uniform4f(a.uT.m,1,.26*Math.sin(p*.13),.11*Math.sin(p*.09+1),G0.L*A),t.uniform4f(a.uT.g,g*.5*b,y*.5*b,Math.min(g,y*.462)*.95*b,x)}else t.uniform4f(a.uT.m,0,G0.sp,0,0);t.drawArrays(t.TRIANGLE_STRIP,0,4),a.tIdx=n,a.tLast=e,t.activeTexture(t.TEXTURE25),t.bindTexture(t.TEXTURE_2D,a.tex[5+n]),m=G0.tk*c.tl}else a.uT&&(a.tLast=-1);return t.activeTexture(t.TEXTURE28),t.bindTexture(t.TEXTURE_2D,a.tex[1]),t.activeTexture(t.TEXTURE29),t.bindTexture(t.TEXTURE_2D,a.tex[2]),t.bindFramebuffer(t.FRAMEBUFFER,a.fbo[3]),t.viewport(0,0,l,v),t.useProgram(je),t.uniform2f(a.uC.res,l,v),t.uniform4f(a.uC.bc,c.a,h,G0.ca*c.D,G0.keep),t.uniform4f(a.uC.d,G0.top,G0.bot,G0.mid,G0.band),t.uniform1f(a.uC.w,c.pw),t.uniform4f(a.uC.tr,m,G0.tca,G0.m0,G0.m1),t.drawArrays(t.TRIANGLE_STRIP,0,4),t.bindFramebuffer(t.FRAMEBUFFER,null),t.useProgram(X0),t.uniform4f(Qs,1,c.k1,c.k2,c.gr>0?c.gr*G0.gr:m>0?-G0.tg*c.tl:0),fn.D=c.D,fn.a=c.a,fn.hd=h,fn.tl=c.tl,!0},qr=1024,zl=t.createTexture();t.activeTexture(t.TEXTURE3),t.bindTexture(t.TEXTURE_2D,zl),t.texImage2D(t.TEXTURE_2D,0,t.DEPTH_COMPONENT24,qr,qr,0,t.DEPTH_COMPONENT,t.UNSIGNED_INT,null);for(const e of[t.TEXTURE_MIN_FILTER,t.TEXTURE_MAG_FILTER])t.texParameteri(t.TEXTURE_2D,e,t.NEAREST);for(const e of[t.TEXTURE_WRAP_S,t.TEXTURE_WRAP_T])t.texParameteri(t.TEXTURE_2D,e,t.CLAMP_TO_EDGE);const If=t.createFramebuffer();t.bindFramebuffer(t.FRAMEBUFFER,If),t.framebufferTexture2D(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.TEXTURE_2D,zl,0),t.drawBuffers([t.NONE]),t.readBuffer(t.NONE),t.clearDepth(1),t.clear(t.DEPTH_BUFFER_BIT),t.bindFramebuffer(t.FRAMEBUFFER,null);let g=0,y=0,_t=100,ee=6,un=4e3,vn=8;const m2=[1/0,1.5,1.25,1],_r=new URLSearchParams(location.search).get("q")??"",Pl=_r==="auto";let mc=_r==="1"?1:_r==="2"?2:_r==="3"?3:0,Vf=0,Ml=0,Or=0,Br=0,Al=0,Ll=!1,Xf=0,Sl=!1;const d2=e=>{const o=e-Vf;if(Vf=e,o>250||document.hidden){Ml=e,Or=Br=0;return}if(Or++,o>22&&Br++,e-Ml<1500)return;const a=Br/Math.max(1,Or);if(Ml=e,Or=Br=0,!(e-hu<3e3)){if(Ll&&(Ll=!1,a>Xf*.8)){mc--,Sl=!0,Nr(!1),qc();return}a>.3?++Al>=2&&mc<3&&(Al=0,Xf=a,mc++,Ll=!0,Nr(!1),qc()):Al=0}};function Nr(e){const o=l0.clientWidth,a=l0.clientHeight,c=e||o!==g||Math.abs(a-y)>120;g=o,y=a;const r=Math.min(window.devicePixelRatio||1,2,Math.sqrt(66e5/(o*a))),l=Math.min(r,m2[mc]);if(s0.width=Math.round(o*l),s0.height=Math.round(a*l),f2(s0.width,s0.height,r<1.5?Math.min(4,t.getParameter(t.MAX_SAMPLES)):0),t.useProgram(Lt),t.uniform2f(W.view,g,y),!c)return;_t=Math.max(64,Math.min(132,Math.min(g,y)*.2)),un=Math.max(2600,Math.min(7e3,2.4*(g+y))),ee=un/w0,vn=Math.max(5,Math.sqrt(g*y/(Ga/3)));let v=0,s=0,x=0;for(;v=Math.ceil(g/vn)+1,s=Math.ceil(y/vn)+1,x=v*s,!(x<=Ga/3);)vn*=1.01;let w=Math.max(3,Math.round(x*.618));const h=(u,m)=>m?h(m,u%m):u;for(;h(w,x)!==1;)w++;t.uniform1f(W.dp,ee),t.uniform1f(W.w,_t),t.uniform1f(W.twK,2*Math.PI*Math.max(1,Math.round(un/(_t*7)))/w0),t.uniform1f(W.zK,2*Math.PI*Math.max(1,Math.round(un/(_t*11)))/w0),t.uniform1f(W.pitch,vn),t.uniform1f(W.cols,v),t.uniform1f(W.cells,x),t.uniform1f(W.step,w),y0.fill(0),et=0,Ul=0,ye=!1,ua=g/2,va=y/2}let et=0,Ul=0,p2=0,Dl=0,hn=0,mn=0,dn=0,pn=0,ye=!1,Fl=!1,xn=0,gn=0,jr=1,Ir=0,jt=0,Q=0;function dc(e,o){const a=et-1;let c=0;for(;et%Ii;){const r=et%w0,l=a-c;l>=0&&et-l<w0?(y0[r*4]=y0[l%w0*4],y0[r*4+1]=y0[l%w0*4+1]):(y0[r*4]=e,y0[r*4+1]=o),y0[(w0+r)*4+3]=0,et++,c++}xn=e,gn=o,ye=!0,Fl=!0}function x2(e,o){const a=et%w0;et%Ii===0&&(Ul=et,Dl=p2++%$e,hn=mn=1e9,dn=pn=-1e9),y0[a*4]=e,y0[a*4+1]=o,y0[a*4+2]=jr,y0[a*4+3]=Ir,y0[(w0+a)*4+2]=Q,y0[(w0+a)*4+3]=1;const c=_t*.62;hn=Math.min(hn,e-c),mn=Math.min(mn,o-c),dn=Math.max(dn,e+c),pn=Math.max(pn,o+c);const r=fc[Dl],l=Math.max(dn-hn,(pn-mn)*r);for(let v=Ul;v<=et;v++){const s=(2*w0+v%w0)*4;y0[s]=(hn+dn)/2,y0[s+1]=(mn+pn)/2,y0[s+2]=l,y0[s+3]=Dl}et++,go||g2(ee*(q0?1.6:.6))}function Vr(e,o){if(!ye)return;let a=e-xn,c=o-gn,r=Math.hypot(a,c);for(;r>=ee;){const l=a/r,v=c/r;if(Fl)jr=l,Ir=v,Fl=!1;else{const s=jr*.72+l*.28,x=Ir*.72+v*.28,w=Math.hypot(s,x)||1;jr=s/w,Ir=x/w}xn+=l*ee,gn+=v*ee,x2(xn,gn),a=e-xn,c=o-gn,r=Math.hypot(a,c)}}let Xr=0,Cl=0,ql=0,yn=0;const pc=(e,o,a)=>{const c=Math.max(0,Math.min(1,(a-e)/(o-e)));return c*c*(3-2*c)};function g2(e){const o=Math.max(0,Math.floor(jt));gc(o+1),jt+=e/(un*fv*Wo[o]),L1(),pi()}const _l=[1,.85,0,.5,1,1,1,0,0,0,.4,.7,.1,.3,.9,0,.8,.1,0,.8,.5,.7,.4,.6,.8,.5,.6,.6,.8,.8,.8,.8,.8,.8,.8,.8,.8,.3,.3,.2,.8,.6,.2,.4,.3,.6,.7,.6,.7],Gf={0:"band",14:"fold",1:"ribbon",23:"ribbon",2:"lines",13:"scatter",22:"scatter",15:"bars",24:"pile",27:"big",12:"pixel",16:"fringe",19:"drip",25:"liquid",8:"lines",18:"wire",20:"flow",17:"points",29:"grain",30:"scatter",21:"tube",31:"iri",32:"stick",33:"wrap",34:"glass",35:"glassline",36:"glassclear",37:"line3d",38:"morph3d",39:"mapline",40:"echo",41:"clifford",42:"hopf",43:"cone",44:"tess",45:"city",46:"twister",47:"spawn",48:"dev"},Ve=l0.dataset.set==="sharp"||q0,Tn=Math.max(.2,Math.min(1.6,parseFloat(new URLSearchParams(location.search).get("tw")??"")||1.15)),y2=new URLSearchParams(location.search).get("map")!=="window",Gr=new URLSearchParams(location.search).get("fold")==="1",T2=new URLSearchParams(location.search).get("flat")==="1",ve=Ve?{intro:{n:[1,1],len:1.4,pool:[0],sty:[0]},A:{n:[1,2],len:.95,pool:[0,1,14,21],sty:[0,1,3]},B:{n:[2,3],len:.5,pool:[8,29,20,17],sty:[1,3,2]},chorus:{n:[1,2],len:1.2,pool:[1,17,29,21],sty:[3,0]},drop:{n:[5,8],len:.2,pool:[29,8,20,19,17,14,21],sty:[2]},P:{n:[1,1],len:3.2,pool:[28],sty:[1]},C:{n:[1,1],len:1.6,pool:[19,20,29],sty:[1]}}:{intro:{n:[1,1],len:1.4,pool:[0],sty:[0]},A:{n:[1,2],len:.95,pool:[0,14,1,23],sty:[0,1,3]},B:{n:[2,3],len:.5,pool:[12,15,16,2,24],sty:[1,3,2]},chorus:{n:[1,2],len:1.2,pool:[27,25,22,1],sty:[3,0]},drop:{n:[5,8],len:.2,pool:[13,22,12,24,19,2,15,27,25,14],sty:[2]},P:{n:[1,1],len:3.2,pool:[28],sty:[1]},C:{n:[1,1],len:1.6,pool:[19,16,25],sty:[1]}};let Wr=!1,n0=!1;if(q0){ve.A.pool.push(33,31,37),ve.B.pool.push(32,31,38),ve.chorus.pool.push(31,32,33,38),ve.C.pool.push(32,33,37),ve.A2D={n:[1,2],len:.95,pool:[0,29,20,19],sty:[0,1,3]},ve.B2D={n:[2,3],len:.5,pool:[8,29,20,19,0],sty:[1,3,2]},ve.drop2D={n:[5,8],len:.2,pool:[29,20,19,8,0],sty:[2]},ve.up={n:[1,1],len:2.6,pool:[40],sty:[0]},ve.chorus.pool=[1,17,21,31,32,33,38,40],ve.B3={n:[2,3],len:.6,pool:[1,17,21,31,37,40],sty:[1,3]},ve.drop3={n:[5,7],len:.25,pool:[17,21,1,14,31],sty:[2]},ve.D4={n:[1,1],len:3.4,pool:[39],sty:[0]};const e=parseInt(new URLSearchParams(location.search).get("only")??"",10);if(e>=0){Wr=!0;for(const o of Object.keys(ve))o!=="intro"&&o!=="P"&&(ve[o].pool=[e,0])}n0=!Wr&&new URLSearchParams(location.search).get("flow")!=="parts"}const Wf=Ve?q0?["intro","A2D","B2D","drop2D","A2D","B2D","up","chorus","B3","drop3","chorus","D4"]:["intro","A","B","drop","chorus","B","drop","A","B","chorus","drop","C","drop","chorus"]:["intro","A","B","drop","chorus","P","B","drop","A","B","chorus","drop","C","drop","chorus","P"],b2=1.9,w2=1;let Kr=0;const oe=[],Ua=[],Wo=[],xc=[],Ko=e=>e[Math.floor(Math.random()*e.length)];let Ol=0;const E2=[2,7,9,13,14,16,19,22,29,47],R2=[8,15,20,23,25,45,46],Hr={0:1,2:1.2,3:1.2,7:.8,9:.7,10:1.2,11:1,12:.9,13:1.1,14:1,16:1.2,19:1.3,22:1.1,26:1.1,29:.8,40:2.6,1:1.4,8:1.6,15:1.1,17:1.3,20:1.3,21:1.4,23:1.4,24:1.4,25:1.3,34:4.4,31:1.8,32:1.8,33:1.8,37:1.8,38:2.4,39:2.6,41:3.6,42:3,43:3.4,44:3.4,45:2.4,46:4.2,47:3},Bl=e=>{const o=e.slice();for(let a=o.length-1;a>0;a--){const c=Math.floor(Math.random()*(a+1));[o[a],o[c]]=[o[c],o[a]]}return o},Da=(e,o,a,c)=>{oe.push(e),Ua.push(o),Wo.push(a*(.92+Math.random()*.16)),xc.push(c)},k2=()=>{const e=Ol%3;if(Ol++,e===0){Da(0,"A2D",Ol===1?1.4:1,0);for(const o of Bl(E2))Da(o,"A2D",Hr[o]??1,Ko([0,1,3]))}else if(e===1){Da(40,"up",Hr[40],0);const o=Bl([...R2,...Ie?[32,33,38]:[]]),a=Math.random()<.5?[1,34,21]:[21,34,1],c=Math.floor(Math.random()*(o.length+1)),r=[...o.slice(0,c),...a,...o.slice(c)];for(const l of r)Da(l,"B3",Hr[l]??1.2,l===34?1:Ko([1,3]))}else for(const o of Bl([39,41,42,43,44]))Da(o,"D4",Hr[o]??3,o===39?0:1)},z2=()=>{oe.length||Da(0,"intro",2.2,0),Da(48,"DEV",1e5,0)},P2=()=>{if(n0)return z2();if(q0&&!Wr)return k2();const e=Wf[Kr];Kr=Kr+1<Wf.length?Kr+1:w2;const o=ve[e],a=!q0||Ie?o:{...o,pool:o.pool.filter(r=>r<31||r>=39)},c=a.n[0]+Math.floor(Math.random()*(a.n[1]-a.n[0]+1));if(q0&&e==="chorus"&&!Wr)for(const[r,l,v]of[[0,.55,0],[34,4.4,1]])oe.push(r),Ua.push(e),Wo.push(l*(.92+Math.random()*.16)),xc.push(v);for(let r=0;r<c;r++){const l=oe.length?oe[oe.length-1]:-1,v=oe.length>1?oe[oe.length-2]:-1;let s=Ko(a.pool);q0&&l===34&&(s=Ko([1,21]));let x=0;for(;!(q0&&l===34)&&a.pool.length>1&&(s===l||x<60&&(Gf[s]===Gf[l]||s===v))&&x++<200;)s=Ko(a.pool);oe.push(s),Ua.push(e),Wo.push(a.len*(.85+Math.random()*.3)*(s>=31?1.7:1)),xc.push(Ko(a.sty))}},gc=e=>{for(;oe.length<=e;)P2();return oe[e]},Kf=e=>(gc(e),xc[e]);let Nl=()=>{},Hf=0,jl="",Qt=0,ae=0;const M2=q0?{intro:0,A2D:0,B2D:0,drop2D:0,up:1,chorus:1,B3:1,drop3:1,D4:2}:{},Il=103.5,bn=1.2;let It=0,Yf=!1;const Te=e=>e<=Il?[e,0]:[bn+(e-bn)%(Il-bn),1+Math.floor((e-bn)/(Il-bn))],A2=e=>e<17.5?0:e<39.5?1:e>=42.8&&e<54||e>=56&&e<61.5||e>=72&&e<84?0:e<103.3?2:0,Yr=()=>!n0||It<=0||Te(It)[0]<7.5,zo=[[1,4,1],[2,5,-1],[3,7,1],[2,3,1],[4,7,-1],[1,6,1],[3,5,-1],[5,8,1],[2,7,1],[3,4,-1]];let Fa=zo[0],Tt=zo[0],Xe=1,yc=0,Ho=0,Vl=0;const co=zo.slice().sort((e,o)=>e[0]+e[1]-(o[0]+o[1]));let wn=!1,Ge=0;const Ca=new URLSearchParams(location.search).get("car")!=="dither",Qr=new URLSearchParams(location.search).get("grass")==="old",L2=!Qr&&new URLSearchParams(location.search).get("join")==="prev",S2=Qr||new URLSearchParams(location.search).get("join")==="old",U2=new URLSearchParams(location.search).get("flat")==="1";let Tc=0;const Jr=e=>{e[0]===Tt[0]&&e[1]===Tt[1]&&e[2]===Tt[2]||(Fa=Tt,Tt=e,Xe=0,Cn=Math.max(Cn,.16),br=ec,ec=Tc)},no=[0,.4,0],Yo=[.3,.19,.08],We=[0,1,.6,0];let Zr=0,Qf=!1;const Qo=10,En=new Float32Array(Qo*4),Jf=new Float64Array(Qo).fill(-99),Zf=new Float32Array(Qo).fill(99),$f=new Float32Array(Qo*4);let Jo=0,Rn=0,t1=0,e1=0,kn=0,zn=0,Vt=0,Zo=-1,qa=-1,o1=0,a1=0,c1=0,Xl=0,$o=0,Se=0,Gl=0,Pn=0,Mn=0,Wl=0;const n1=e=>e<2.2||e>=99?1:e<9.5?2:e<17.5?3:e<19.8?4:e<27.5?5:e<36||!Ie&&e<42.5?6:e<43?7:e<54?8:e<61.5?9:e<72?10:e<84?11:12,D2=[17.5,39.5,72],F2=new URLSearchParams(location.search).get("long")==="1"?[]:[[11.5,17,1.25],[21.5,26.5,Qr?2.5:1.8],[36.6,39.4,.25],[39.8,42,2],[63.5,71.5,2],[87.5,98.5,2.5]],r1=e=>{for(const[o,a,c]of F2)if(e>=o&&e<a)return 1+(c-1)*Math.min(1,(e-o)/.6,(a-e)/.6);return 1},ce=(e,o)=>[e[0]+o[0],e[1]+o[1]],St=(e,o)=>[e[0]-o[0],e[1]-o[1]],vt=(e,o)=>[e[0]*o[0]-e[1]*o[1],e[0]*o[1]+e[1]*o[0]],ro=(e,o)=>{const a=o[0]*o[0]+o[1]*o[1]||1e-12;return[(e[0]*o[0]+e[1]*o[1])/a,(e[1]*o[0]-e[0]*o[1])/a]},$r=e=>{const o=Math.hypot(e[0],e[1]);return[Math.sqrt(Math.max(0,(o+e[0])/2)),(e[1]<0?-1:1)*Math.sqrt(Math.max(0,(o-e[0])/2))]},dt=(e,o)=>[o[0]*e,o[1]*e],C2=(e,o)=>{const a=[0,1],c=vt(e,o),r=$r(St(vt(c,c),dt(4,ce(vt(e,e),vt(o,o))))),l=dt(.5,St(c,r)),v=ro(vt(St(l,[2,0]),o),ce(St(vt(o,l),dt(2,e)),dt(2,vt(a,l)))),s=dt(.5,e),x=ro(ce(St(vt(e,l),dt(2,o)),[0,4]),vt(ce(dt(2,l),[4,0]),v)),w=ro(vt(St(St(vt(e,l),dt(2,o)),[0,4]),v),St(dt(2,l),[4,0])),h=dt(.5,St(o,[0,2])),u=dt(.5,o),m=dt(.5,ce(o,[0,2])),z=[s,x,w,s],C=[h,u,u,m],n=p=>[p[3],dt(-1,p[1]),dt(-1,p[2]),p[0]];return[z,C,n(z),n(C)]},Po=new URLSearchParams(location.search).get("klein")==="sphere",Ut=Po?[[84,[2,0],[2,0]],[86.5,[1.87,.1],[1.87,-.1]]]:[[84,[1.87,.1],[1.87,-.1]]],Kl=new Float32Array(32);let Hl=[0,0],_a=0,ta=.16;const i1=new URLSearchParams(location.search).get("tube")==="old",q2=R("uTubeF");let Yl=0,Ql=0,l1=0;const _2=e=>{const o=g<y,a=Math.min(g,y);let c=g/2,r=y/2;if(!rs&&!ns&&!ss){const m=(L,I,q,$)=>{const b0=Math.cos(I),f0=Math.sin(I),i0=L[q],k0=L[$];L[q]=b0*i0-f0*k0,L[$]=f0*i0+b0*k0},z=[0,1,2,3].map(L=>{const I=[0,0,0,0];return I[L]=1,m(I,ui,2,3),m(I,Rc,1,3),m(I,fi,0,3),I}),C=z[3].map(L=>L*si),n=o?x0.pitchP:x0.pitchL,p=x0.yaw,b=o?x0.rollP:x0.rollL,A=Math.cos(b),X=Math.sin(b),G=[Math.cos(p),0,Math.sin(p)],v0=[Math.sin(p)*Math.sin(n),Math.cos(n),-Math.cos(p)*Math.sin(n)],a0=[0,1,2].map(L=>A*G[L]-X*v0[L]),E0=[0,1,2].map(L=>X*G[L]+A*v0[L]),T0=L=>Math.min(1,Math.max(0,L)),d0=T0((e-53.2)/.8),K=d0*d0*(3-2*d0),H=o?x0.exP:x0.exL,J=a*(o?x0.kP:x0.kL)*(1-(1-x0.exK)*K);let d=0,P=0,k=0;for(let L=-2.6;L<=2.61;L+=.26)for(let I=-2.6;I<=2.61;I+=.26)for(let q=-2.6;q<=2.61;q+=.26){const $=[0,1,2,3].map(b0=>C[b0]+L*z[0][b0]+I*z[1][b0]+q*z[2][b0]);Math.hypot(Math.hypot($[0],$[1])-1,Math.hypot($[2],$[3])-1)<.42&&(P+=L*a0[0]+I*a0[1]+q*a0[2],k+=L*E0[0]+I*E0[1]+q*E0[2],d++)}const S=((o?x0.oxP:x0.oxL)+(H[0]-.5)*K)*g,U=((o?x0.oyP:x0.oyL)+(H[1]-.5)*K)*y;c=g/2+S+(d?P/d*J:0),r=y/2+U-(d?k/d*J:0)}const l=a*.42,v=.3*Math.sin(no[0]*.8),s=no[1],x=no[2],w=720;let h=1e18,u=0;for(let m=0;m<w;m++){const z=m/w*2*Math.PI;let C=Math.cos(2*z)*.70710678,n=Math.sin(2*z)*.70710678,p=Math.cos(3*z)*.70710678,b=Math.sin(3*z)*.70710678;{const J=C*Math.cos(v)-b*Math.sin(v),d=C*Math.sin(v)+b*Math.cos(v);C=J,b=d}{const J=p*Math.cos(s)-b*Math.sin(s),d=p*Math.sin(s)+b*Math.cos(s);p=J,b=d}{const J=C*Math.cos(x)-n*Math.sin(x),d=C*Math.sin(x)+n*Math.cos(x);C=J,n=d}const A=Math.max(1-b,.004);let X=C/A,G=n/A,v0=p/A;const a0=Math.sqrt(Math.sqrt(1+Math.pow(Math.hypot(X,G,v0)/2.8,4)));X/=a0,G/=a0,v0/=a0;const E0=Math.min(600,Math.max(-900,v0*l*.8)),T0=1500/(1500-E0),d0=X*l*T0+g/2-c,K=G*l*T0+y/2-r,H=d0*d0+K*K;H<h&&(h=H,u=m/w)}return u},Jl=new URLSearchParams(location.search).get("gask")==="prev",O2=R("uGkF");let ti=0,ea=null;const B2=new URLSearchParams(location.search).get("gal")!=="line",Mo={rollP:-.42,kP:1.12,oxP:.03,oyP:-.04,rollL:-1.22,kL:.5,oxL:.02,oyL:0},Oa=new URLSearchParams(location.search).get("klein"),ei=q0&&Oa==="3d"&&!!t.getExtension("EXT_color_buffer_float"),he=q0&&(Oa==="qj"||Oa==="ap")?Oa==="qj"?1:2:0,Xt=q0&&(Oa==="tile"||Oa==="3d"||he)?zt(Ae,he?Ev:ei?wv:xv):null,Ke=he&&Xt?Object.fromEntries(["uS","uQ","uKZ","uCo","uCf","uCr","uCu","uL","uCam","uR","uR2"].map(e=>[e,t.getUniformLocation(Xt,e)])):null,N2=2,Zl=new URLSearchParams(location.search),s1=Zl.get("qm"),bc=he===1&&(s1!==null||Zl.get("qr")===null)?Math.max(0,Math.min(3,Math.floor(Number(s1??N2))||0)):-1,$l=he&&bc<0?Math.max(0,Math.min(he===1?5:1,Math.floor(Number(Zl.get("qr")??1)||0))):0,An=he===1?[0,5,4,2,1,3][$l]:$l,Ue={bt:{T:.9,e:.28},bb:{T:1.6,n:[.3,-.5,.8],r:1.7},b1:{Co:[-.4,-2.5,.7],tg:[-1,0,0],up:[1,0,.4],L:[.2,.6,-.75],fk:1,F0:2.2,v:.4,D:.16,th:.05,x0:-1.25,Ft:5,w:0,tmax:14},b2:{D:[1.9,-3.8,1.4],L:[-.75,.35,-.3],fk:1,o0:.6,v:.38,lag:1.6,DL:.16,th:.18,tR:.035,tmax:14},b3:{Co:[1.9,-2.9,1.5],tg:[0,0,0],L:[-.75,.35,-.3],fk:1,t0:.5,T:1,s:1,r:.42,sh:0,str:16,tmax:20},c1:{Co:[.4283,.8422,-.2101],tg:[1.0301,.7314,.2255],L:[-.8,.45,-.4],fk:.55,a:3,v:1.1,push:.03,f0:6,f1:2.5},m1:{az:.6,azv:.03,av:[.2,.35,.25]},m2:{az:.6,azv:.03,wa:-.55,wv:.05,sv:-4,c0:[0,0,1.6],cA:[1.2,1.2,.6],cw:[.7,.5,.9]},m3:{az:.6,azv:.03,wc:-.45,A:1.2,k:.4,fs:1.6,f:[1.1,-1.35,.95],p0:[1.65,-.025,5.425]}},Gt=new Float32Array(10),ts=e=>{let o=0;for(let a=84;a<e;a+=.02)o+=Math.min(.02,e-a)/r1(a+Math.min(.01,(e-a)/2));return o},Ao={mode:Number(new URLSearchParams(location.search).get("k4s")??(Oa==="qj"?1:0))?1:0,wa:-.55,wb:.5,s:1.16},O0=new Float32Array(32),oi=!!Xt,oa=[2048,96],Lo=ei&&Xt?zt(Ae,bv):null,es=Lo?t.createTexture():null,f1=Lo?t.createFramebuffer():null;if(Lo){t.bindTexture(t.TEXTURE_2D,es),t.texImage2D(t.TEXTURE_2D,0,t.RGBA32F,oa[0],oa[1],0,t.RGBA,t.FLOAT,null);for(const[e,o]of[[t.TEXTURE_MIN_FILTER,t.NEAREST],[t.TEXTURE_MAG_FILTER,t.NEAREST],[t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE],[t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE]])t.texParameteri(t.TEXTURE_2D,e,o);t.bindFramebuffer(t.FRAMEBUFFER,f1),t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,es,0),t.bindFramebuffer(t.FRAMEBUFFER,null),t.bindTexture(t.TEXTURE_2D,null)}const ai=Lo?{a:t.getUniformLocation(Lo,"uKA"),c:t.getUniformLocation(Lo,"uKC"),n:t.getUniformLocation(Lo,"uN")}:null,De=ei&&Xt?Object.fromEntries(["uP","uN","uKA","uKC","uKB","uKZ","uCo","uCf","uCr","uCu","uL","uCam"].map(e=>[e,t.getUniformLocation(Xt,e)])):null,Fe={mode:Math.max(0,Math.min(2,Number(new URLSearchParams(location.search).get("k3s")??2)||0)),el:.82,D:4.2,fk:1,spiral:1,dens:.08,lx:-.85,ly:.15,lz:.5},Ot=new Float32Array(24),wc=Xt?{a:t.getUniformLocation(Xt,"uKA"),b:t.getUniformLocation(Xt,"uKB"),c:t.getUniformLocation(Xt,"uKC"),d:t.getUniformLocation(Xt,"uKD"),e:t.getUniformLocation(Xt,"uKE")}:null,j2=t.getUniformLocation(X0,"uKPat"),bt={ta:-9,tb:-9,zr:-9,za:-9,band:-99,cap:-99,cx:-9,cy:-9,rim:1.1,zoom:.16,rot:.05,R0:.32},io=[[84,.09,.07],[88.5,.06,.04],[92.5,.03,.05],[96.5,.05,.026],[99.5,.06,.03]],P0=new Float32Array(20);let So=0,os=0,Ln=Math.log(.09),Sn=.07,ci=.33,ni=.6,Un=-1,u1=-1,Dn=0,aa=0,Fn=0,Cn=0,qn=0,ri=0,Ec=0,as=0,_n=-1,cs=0,ca=0;const Ce=[2.4,1.2,1.2,2.4,.6,.6,1.2,2.4],I2=[1,5,3,2,6,4,3,1,2,5,6,4],v1=e=>e<4.8?[0]:e<9.5?[0]:e<17.5?[0,9]:e<34.4?[0,8,9]:e<42.5?[0,9]:e<56.5?[0]:e<61.5?[9]:e<72?[0]:e<84?[9]:e<99?[0]:[0],h1=e=>{const o=e-1.2;if(o<0)return[0,1.2];const a=Math.floor(o/12);let c=o-a*12,r=0,l=0;for(;r<Ce.length-1&&c>=Ce[r];)c-=Ce[r],l+=Ce[r],r++;let v=0;for(let w=0;w<r;w++)Ce[w]<2.4&&v++;const s=v1(e),x=s.slice(1);return[Ce[r]>=2.4||!x.length?s[0]:x[(a*5+v)%x.length],1.2+a*12+l+Ce[r]]};let m1=0,On=-1,ii=0;const ns=new URLSearchParams(location.search).get("ring4")==="1",rs=new URLSearchParams(location.search).get("ring")==="old",li=["big","new"].includes(new URLSearchParams(location.search).get("ring")??""),x0={kP:.5,kL:.4,pitchP:.75,pitchL:.5,rollP:0,rollL:0,yaw:-.35,oxP:0,oyP:0,oxL:0,oyL:0,wMax:1.2,spd:.5,tilt:.085,outRP:5,outRL:7,outW:.17,halo:.4,exP:[.45,.56],exL:[.6,.72],exK:.3,inK:.28,w:-9,a:-9};li||Object.assign(x0,{kP:.21,kL:.21,pitchP:.5,pitchL:.5,rollP:0,rollL:0,oxP:0,oyP:0,oxL:0,oyL:0,halo:0,exP:[.5,.5],exL:[.5,.5],exK:1,inK:0});let is=0,si=1.2,fi=0,Rc=0,ls=0,ui=0,Bn=0;const ss=new URLSearchParams(location.search).get("lab4")==="1",V2=new URLSearchParams(location.search).get("hint")==="1",Uo=[6,0,1,3,4,5,7,8,9,10,11,12];let wt=null,ne=null,qe=0,Do=!1,vi=0,fs=-9,hi=0,us=.55,Nn=0,jn=0,In=0,Vn=-99;const d1=e=>e.lo-(e.lo+e.hi)/2,p1=e=>Math.min(g*(g<y?.42:.3)/(e.hx*.92+e.hz*.39+.1),y*.3/((e.hi-e.lo)/2+.05)),ct={kP:.5,kL:1,rollP:-.3,rollL:-.14,oxP:0,oyP:0,oxL:0,oyL:0,zk:.25,H:.55,R:1.1,amb:.3,gain:1.5,cellP:3,cellL:5,splat:.8,line:0,dev:-1,bgR:.3,bgK:.62,pit:.24,spd:.8},x1=()=>g<y?ct.rollP:ct.rollL,g1=e=>{const o=e.hx*Math.cos(.55)+e.hz*Math.sin(.55),a=(e.hi-e.lo)/2,c=Math.abs(x1()),r=o*Math.cos(c)+a*Math.sin(c),l=o*Math.sin(c)+a*Math.cos(c);return Math.max(g/(2*r),y/(2*l))*(g<y?ct.kP:ct.kL)},y1=e=>Math.sqrt(e.area/(e.p.length/3))*.95,T1=e=>{const o=Uo.indexOf(e.idx);for(let a=1;a<Uo.length;a++){const c=Ct.find(r=>r.idx===Uo[(o+a)%Uo.length]);if(c)return c}return e},b1=e=>{wt=e,ne=T1(e),$a(wt,ne),qe=0,Do=!1,vi=Q,fs=Q-9,us=.55,Nn=0,jn=0};let na=0,Xn=!1,vs=0,hs=0,w1=0,E1=0,mi=-1,R1=1,ms=6,Gn=-1,Wn=-1;const st={kP:2.4,kL:1.9,rollP:-1.08,rollL:-.49,oxP:0,oyP:0,oxL:0,oyL:0,zk:.5,wP:.95,wL:1.25,fine:1,splat:1.05,outRP:5,outRL:7,outW:.17,glare:.35,fr:.2,dur:2.4,draw:-1};new URLSearchParams(location.search).get("car")!=="big"&&Object.assign(st,{kP:1,kL:1,rollP:0,rollL:0,oxP:0,oyP:0,oxL:0,oyL:0,zk:1});const X2=e=>p1(e)*(g<y?st.kP:st.kL),k1=()=>Yc&&!!wt&&!!wt.e2,ds=(e=-1,o=-1)=>{if(Do){hi=1;return}!wt||!ne||ne===wt||(Do=!0,qe=0,Gn=e,Wn=o)};let ps=!1;const Kn=[],ra=document.createElement("div");ra.setAttribute("aria-hidden","true"),ra.style.cssText="position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .5s;z-index:3";const di=e=>{const o=document.createElement("div");o.style.cssText=`position:absolute;width:26px;height:26px;${e}`,ra.appendChild(o)};di("left:7%;top:13%;border-left:1px solid #fff;border-top:1px solid #fff"),di("right:7%;top:13%;border-right:1px solid #fff;border-top:1px solid #fff"),di("left:7%;bottom:11%;border-left:1px solid #fff;border-bottom:1px solid #fff"),di("right:7%;bottom:11%;border-right:1px solid #fff;border-bottom:1px solid #fff");const z1=document.createElement("div");z1.style.cssText="position:absolute;width:68px;height:68px;border:1px solid rgba(255,255,255,.85);transition:left .12s,top .12s",ra.appendChild(z1);const P1=document.createElement("div");P1.style.cssText="position:absolute;left:calc(7% + 36px);top:calc(13% + 8px);width:9px;height:9px;border-radius:50%;background:#e0262a",ra.appendChild(P1);let kc=q0?0:1;const be=q0?[1,0,0]:[0,0,0];let zc=.016,M1=0,Pc=null;q0&&new URLSearchParams(location.search).get("num")&&(Pc=document.createElement("div"),Pc.style.cssText="position:fixed;left:12px;top:calc(env(safe-area-inset-top, 0px) + 12px);z-index:9999;font:600 28px/1 ui-monospace,Menlo,monospace;color:#fff;background:rgba(0,0,0,.6);padding:6px 10px;pointer-events:none",document.body.appendChild(Pc));let xs=1;const Fo=new Float32Array(w0);function G2(){const e=Math.min(et,w0);if(e<2)return;const o=Tn*ee/_t,a=c=>((et-e+c)%w0+w0)%w0;for(let c=0;c<e;c++){const r=et-e+c;Fo[c]=r*o*.45+Q*.3+1.3*Math.sin(r*o*.25+Q*.21+.7)+.5*Math.sin(r*o*.4-Q*.13+2.1),Gr&&(Fo[c]+=.7*Math.sin(Q*.33)-Q*.3),T2&&(Fo[c]=0)}Gr&&K2(e,a);for(let c=0;c<e;c++)y0[(w0+a(c))*4]=Fo[c]}const A1=e=>{const o=Math.max(0,Math.min(1,e));return o*o*(3-2*o)},re=new Float32Array(w0),ie=new Float32Array(w0),Hn=new Float32Array(w0),we=new Int32Array(w0),W2=new Int32Array(w0),Yn=new Map;function K2(e,o){let a=0;for(let h=0;h<e;h++){const u=o(h);re[h]=y0[u*4],ie[h]=y0[u*4+1];const m=y0[(w0+u)*4+3]>.5;h>0&&(!m||Math.hypot(re[h]-re[h-1],ie[h]-ie[h-1])>ee*1.6)&&a++,we[h]=m?a:-1-h,m||a++,W2[h]=-1,y0[(3*w0+u)*4]=re[h],y0[(3*w0+u)*4+1]=ie[h],y0[(3*w0+u)*4+2]=y0[u*4+2],y0[(3*w0+u)*4+3]=y0[u*4+3],y0[(4*w0+u)*4+3]=1e6,y0[(w0+u)*4+1]=0}const c=[];for(let h=3;h<e-4;h++){if(Hn[h]=0,we[h-3]<0||we[h-3]!==we[h+4])continue;const u=re[h]-re[h-3],m=ie[h]-ie[h-3],z=re[h+3]-re[h],C=ie[h+3]-ie[h];Hn[h]=Math.atan2(Math.abs(u*C-m*z),u*z+m*C),Hn[h]>=.9&&c.push(h)}c.sort((h,u)=>Hn[u]-Hn[h]);const r=Math.max(4,Math.round(.6*_t/ee)),l=[];for(const h of c)l.every(u=>Math.abs(u-h)>=r)&&l.push(h);l.sort((h,u)=>h-u);const v=Math.max(3,Math.round(.6*_t/ee)),s=2,x=et-e;for(const h of Yn.keys())h<x&&Yn.delete(h);const w=[];for(let h=0;h<l.length;h++){const u=l[h];let m=u,z=u;for(;m>0&&we[m-1]===we[u];)m--;for(;z<e-1&&we[z+1]===we[u];)z++;h>0&&l[h-1]>=m&&(m=Math.ceil((l[h-1]+u)/2)),h+1<l.length&&l[h+1]<=z&&(z=Math.floor((l[h+1]+u)/2));const C=Math.max(m,u-s-v),n=u-s,p=u+s,b=Math.min(z,u+s+v);if(n-C<2||b-p<2)continue;let A=re[n]-re[C],X=ie[n]-ie[C],G=re[b]-re[p],v0=ie[b]-ie[p];const a0=Math.hypot(A,X)||1,E0=Math.hypot(G,v0)||1;A/=a0,X/=a0,G/=E0,v0/=E0;const T0=Math.acos(Math.max(-1,Math.min(1,A*G+X*v0)));if(T0<.8)continue;let d0=A+G,K=X+v0;const H=Math.hypot(d0,K);H<.08?(d0=-X,K=A):(d0/=H,K/=H);let J=-K,d=d0;J*(G-A)+d*(v0-X)<0&&(J=-J,d=-d);const P=Math.atan2(d,J),k=x+u;Yn.has(k)||Yn.set(k,Q);const S=A1((Q-Yn.get(k))/.3),U=Math.max(.45*_t,Math.min(1.3*_t,.5*_t/Math.tan(T0/2)+.25*_t)),L=U+.7*_t,I=(re[u]+re[u+1])/2,q=(ie[u]+ie[u+1])/2;for(let i0=m;i0<=z;i0++){const k0=(i0-u-.5)*ee,ht=(i0<=u?u-m:z-u)*ee,i=Math.min(L,ht),D=Math.min(U,i*.6);if(Math.abs(k0)>i)continue;const N=o(i0),j=(1-A1((Math.abs(k0)-D)/Math.max(.001,i-D)))*S,F=i0<=u?A:G,f=i0<=u?X:v0,V=(3*w0+N)*4;y0[V]=re[i0]+(I+k0*F-re[i0])*j,y0[V+1]=ie[i0]+(q+k0*f-ie[i0])*j;let O=y0[N*4+2]+(F-y0[N*4+2])*j,M=y0[N*4+3]+(f-y0[N*4+3])*j;const t0=Math.hypot(O,M)||1;y0[V+2]=O/t0,y0[V+3]=M/t0;const c0=(4*w0+N)*4;y0[c0]=I,y0[c0+1]=q,y0[c0+2]=P+100*Math.round(.5/Math.sin(T0/2)*50),y0[c0+3]=k0,y0[(w0+N)*4+1]=j}const $=x+u,b0=Tn*ee/_t,f0=$*b0*.45+1.3*Math.sin($*b0*.25+.7)+.5*Math.sin($*b0*.4+2.1);w.push({i:u,g:S,lo:m,hi:z,r1:U,k:Math.round(f0/Math.PI)})}{const h=Tn*ee/_t;for(let u=1;u<w.length;u++){const m=w[u-1],z=w[u];we[m.i]===we[z.i]&&(z.i-m.i)*ee<m.r1+z.r1+Math.PI*_t/Tn&&(z.k=m.k)}for(const u of w){const m=u.k*Math.PI,z=u.r1/ee;for(let C=0;C<e;C++){if(we[C]!==we[u.i])continue;const n=h*Math.max(0,Math.abs(C-u.i-.5)-z)+(1-u.g)*12;n>14||(Fo[C]=Math.max(m-n,Math.min(m+n,Fo[C])))}}}for(const h of w){const u=Math.round((2*Fo[h.i]-Math.PI)/(2*Math.PI));for(let m=h.i+1;m<e&&we[m]===we[h.i];m++)Fo[m]+=h.g*(Math.PI-2*Fo[m]+2*Math.PI*u)}}let Co=-1,gs=1e9,Qn=0,ys=110;const L1=()=>{Co>=0&&et-Qn<ys+Vi&&(jt=Math.min(jt,Co+.999))};function pi(){const e=Math.max(0,Math.floor(jt)),o=jt-e,a=Math.max(0,(o-Je)/(1-Je));if(Co>=0&&e!==Co){for(let x=Math.max(0,et-w0);x<Math.min(et,Qn+Vi);x++)y0[(w0+x%w0)*4+3]=0;Co=-1,gs=1e9}if(Co<0&&a>0&&Kf(e)===4&&(Co=e,gs=Q,Qn=et,ys=Math.max(110,Math.min(w0/2,.5*Math.min(et,w0)))),Qt=gc(e),ae=gc(e+1),Pc){const x=Qt===ae?`${Qt}`:`${Qt} → ${ae}`;Pc.textContent!==x&&(Pc.textContent=x)}q0&&Ie&&e!==lf&&(lf=e,Qt<31&&ae>=31&&(Za=(Za+1)%Ct.length,$a(Ct[Za],Ct[(Za+1)%Ct.length])));const c=x=>(Qt===x?1-a:0)+(ae===x?a:0);ql=Math.max(pc(.15,.75,c(2)),pc(.3,.9,c(8))*.8),yn=pc(.25,1,c(1)),Hf=c(28),xs=Ve?.85:_l[Qt]*(1-a)+_l[ae]*a;const r=a>.5?ae:Qt,l=a>.5?e+1:e,v=Ua[l]||"A",s=v==="DEV"?A2(Te(It)[0]):M2[v]??(q0?1:0);if(s!==kc&&(kc=s,M1=Q),r!==Cl||v!==jl){const x=r!==Cl;Cl=r,jl=v,x&&_e.pon(_l[r]),Nl(v,x)}n0||_e.climb(o)}const _e=iv(),ia=(e,o)=>{const a=document.createElement(e);return a.style.cssText=o,a},Ts="position:absolute;z-index:3;box-sizing:border-box;border:1px solid var(--fg);background:#000;color:var(--fg);font:inherit;",bs="bottom:calc(1.1rem + env(safe-area-inset-bottom));",xi=ia("p",`position:absolute;z-index:3;left:var(--pad);${bs}margin:0;font-size:.66rem;letter-spacing:.08em;color:var(--fg);pointer-events:none;font-variant-numeric:tabular-nums;white-space:pre;`);xi.textContent=`1/4  ${uv[0]}`;const po=ia("a",`${Ts}left:var(--pad);bottom:calc(2.9rem + env(safe-area-inset-bottom));display:none;max-width:min(calc(100vw - var(--pad)*2),26rem);padding:.6rem .75rem .65rem;text-decoration:none;`),S1=ia("span","display:block;font-size:.9rem;line-height:1.4;"),U1=ia("span","display:block;margin-top:.2rem;font-size:.66rem;letter-spacing:.06em;color:var(--muted);");U1.textContent="開く",po.style.transition="opacity .2s",po.append(S1,U1);const me=ia("button",`${Ts}right:var(--pad);${bs}padding:.5rem .7rem;font-size:.66rem;letter-spacing:.08em;cursor:pointer;border-radius:0;`);me.type="button";const D1=()=>{me.textContent=_e.on?"音あり":"音なし",me.setAttribute("aria-pressed",String(_e.on))};D1(),me.addEventListener("click",()=>{_e.set(!_e.on),D1(),_e.on&&_e.click()}),xi.style.display="none",po.style.display="none";const gi=(l0.dataset.base||"").replace(/\/$/,""),qo=ia("button",`${Ts}right:calc(var(--pad) + 6.6rem);${bs}padding:.5rem .7rem;font-size:.66rem;letter-spacing:.08em;cursor:pointer;border-radius:0;`);qo.type="button",qo.textContent="プロフィール",qo.setAttribute("aria-expanded","false");const la=ia("section","position:absolute;z-index:2;left:calc(14px + 34px + 1.2rem);right:calc(14px + 34px + 1.2rem);top:calc(64px + 34px + 1rem);bottom:calc(14px + 34px + 1rem);overflow:auto;color:var(--fg);opacity:0;pointer-events:none;transition:opacity .35s;display:flex;flex-direction:column;justify-content:center;gap:1.1rem;");la.dataset.panel="",la.setAttribute("aria-hidden","true"),la.innerHTML=`
    <h2 style="margin:0;font-size:clamp(1.6rem,7vw,2.6rem);font-weight:500;line-height:1.1">林 宋其<br><span style="font-size:.42em;letter-spacing:.08em;font-weight:400">Soki Hayashi</span></h2>
    <p style="margin:0;font-size:.8rem;line-height:1.7;color:var(--muted)">デザイナー / クリエイティブディレクター / 映像作家 / VJ<br>東京</p>
    <p style="margin:0;font-size:1rem;line-height:1.9;max-width:34em">世界観を作ります。<br>店やブランドに必要なのは、説明しきることではなく、想像させる入口を持つこと。小さなビジュアルの中に、その先の世界を予感させる。</p>
    <p style="margin:0;display:flex;gap:1.2rem;font-size:.8rem;letter-spacing:.06em"><a href="${gi}/works/">作品一覧</a><a href="${gi}/about/">プロフィール</a><a href="${gi}/contact/">お問い合わせ</a></p>`;const Jn=ia("div","position:absolute;inset:0;z-index:1;pointer-events:none;overflow:hidden;color:#fff;mix-blend-mode:difference;");Jn.dataset.type="",Jn.setAttribute("aria-hidden","true");const _o=document.createElement("div");_o.className="mt-big",_o.innerHTML="SOKI<br>HAYASHI",_o.style.display="none",Jn.append(_o),l0.append(Jn);const yi=[...document.querySelectorAll(".site-bar .mainnav a, .site-bar .logo")];if(q0){const e=document.querySelector(".site-bar");e&&Kn.push(e),Kn.push(me),l0.appendChild(ra)}if(q0){for(const e of Kn)e.style.mixBlendMode="difference";ps=!0,me.style.border="0",me.style.background="transparent",me.style.paddingRight="0",me.style.transition="opacity .3s"}const F1=document.documentElement,Mc=(e,o)=>e+Math.random()*(o-e);Nl=(e,o)=>{if(!He)if(F1.dataset.sec=e,e==="drop"){if(o&&!Ve){const a=Ko(["is-flash","is-hue","is-punch","is-flash","is-mono"]);l0.classList.add(a),setTimeout(()=>l0.classList.remove(a),a==="is-punch"?160:90),_o.style.opacity=Math.random()<.35?"1":"0",_o.style.transform=`translate(${Mc(-30,10)}vw, ${Mc(-20,30)}vh) scale(${Mc(.7,1.6)}) rotate(${Ko([0,0,90,-90])}deg)`;for(const c of yi)c.style.transform=`translate(${Mc(-40,40)}px, ${Mc(-10,60)}px) rotate(${Mc(-25,25)}deg)`}}else{_o.style.opacity="",_o.style.transform="";for(const a of yi)a.style.transform=""}};let He=!1,xo=0,Ti=0;const ws=e=>{if(e!==He){if(He=e,e&&(Ti=Math.max(0,(jt-Math.floor(jt)-Je)/(1-Je))>.5?ae:Qt),e){F1.dataset.sec="panel",_o.style.transform="";for(const o of yi)o.style.transform=""}else Nl(jl,!1);qo.textContent=e?"閉じる":"プロフィール",qo.setAttribute("aria-expanded",String(e)),la.setAttribute("aria-hidden",String(!e)),la.style.pointerEvents=e?"auto":"none",e&&(go=!1,A0=!1)}};qo.addEventListener("click",()=>ws(!He)),Ve&&(qo.style.display="none");let Oe=!1,bi=0,sa=0,wi=0,C1=0;const H2=()=>{const e=Math.max(fc[bi]||1,.2),o=g*.86,a=y*.72,c=o/e<=a?o:a*e,r=o/e<=a?o/e:a;return{x:(g-c)/2,y:(y-r)/2,w:c,h:r}},Ei=e=>{const o=e>=0;o&&(Oe||(wi=Math.max(0,(jt-Math.floor(jt)-Je)/(1-Je))>.5?ae:Qt),bi=e,C1=Q,S1.textContent=No[e]?.textContent?.trim()||"",po.href=No[e]?.href||`${gi}/works/`,go=!1,A0=!1,ye=!1),Oe=o},Y2=(e,o)=>{let a=-1,c=1e9;for(let r=0;r<w0;r++){if(y0[(w0+r)*4+3]<.5)continue;const l=Math.hypot(y0[r*4]-e,y0[r*4+1]-o);l<c&&(c=l,a=r)}return a>=0&&c<_t*1.1?Math.round(y0[(2*w0+a)*4+3]):-1};addEventListener("keydown",e=>{e.key==="Escape"&&Ei(-1)}),addEventListener("keydown",e=>{e.key==="Escape"&&ws(!1)}),l0.append(xi,po,me,qo,la);const q1=()=>{qo.style.right=`calc(var(--pad) + ${me.offsetWidth}px + 0.5rem)`};q1(),me.addEventListener("click",q1);let A0=!1,D0=0,F0=0,Ee=0,Re=0,fa=0,Es=!1,Ri=.25,go=!1,_1=!0,Zn=Math.random()*20,ua=0,va=0;const $n=e=>{let o=e>>>0;o=(o<<13^o)>>>0;const a=Math.imul(Math.imul(o,o),15731)+789221>>>0;return o=Math.imul(o,a)+1376312589>>>0,(o&2147483647)/2147483647},Ac=(e,o,a)=>{const c=Math.min(1,Math.max(0,(a-e)/(o-e)));return c*c*(3-2*c)},ki=[];if(vr)for(let e=0;ki.length<400&&e<4e3;e++){const o=4*(1e3+37*e)+2,a=1.65*(.03+.97*Math.pow($n(o*5+7),.62));a>=.2&&a<=1.6&&ki.push(o)}const O1=(e,o,a,c,r,l)=>{const v=Math.max(o-52,0),s=e>>2,x=s%2===0,w=1.9,h=1.65,u=$n(e*2+101),m=$n(e*5+7),z=h*(.03+.97*Math.pow(m,.62)),C=.46/(.26+z)+.07,n=(x?0:1.3)+We[0]*.8;let p=u*6.2831853+v*C+n;const b=v*.11+n+Math.log(z/.22+.06)*3.1;p-=.25*Math.sin(2*(p-b))*Ac(.1,.5,z);const A=Math.pow(.5+.5*Math.cos(2*(p-b)),5)*Ac(.08,.45,z),X=($n(e*29+7)-.5)*(.03+.16*Math.exp(-z/.3)),G=.26*Math.sin(v*.13)+a*.16,v0=.11*Math.sin(v*.09+1)-c*.08;let a0=Math.cos(p)*z*r,E0=(x?1:-1)+X,T0=Math.sin(p)*z;const d0=Math.cos(G),K=Math.sin(G),H=Math.cos(v0),J=Math.sin(v0),d=d0*a0+K*T0,P=-K*a0+d0*T0;a0=d,T0=P;const k=H*E0-J*T0,S=J*E0+H*T0;E0=k,T0=S+w;const U=Math.min(g,y*.462)*.95,L=Math.max(T0,.12);l[0]=g*.5+a0*U/L,l[1]=y*.5-E0*U/L,l[2]=L,l[3]=A,l[4]=C,l[5]=Math.min(1,Math.max(.3,Math.pow(w/(w+Math.sin(p)*z),1.3))),l[6]=T0>=.12?1:0},Rs=e=>e*e*.45+e*.55,B1=e=>(.7+.3*Ac(0,.22,e))*(1-Ft.tp*e);let Oo=new Float32Array(0);const Q2=e=>{if(ho.n=0,ho.on=0,ho.vis=0,ho.hd=[],!vo||!Wi||!hr||e<62||e>=72)return;const o=Ac(62,62.5,e)*(1-Ac(71.5,71.95,e));if(o<=0)return;const a=e-8,c=Math.max(-1,Math.min(1,(ua-g/2)/g*2.2)),r=Math.max(-1,Math.min(1,(va-y/2)/y*2.2)),l=Math.max(1,g/y/.462),v=Math.min(g,y*.462)*.95,s=Ft.M,x=Ft.n,w=x*(s+1)*6*6;Oo.length<w&&(Oo=new Float32Array(w));const h=new Array(s).fill(0).map(()=>[0,0,0,0,0,0,0]);let u=0,m=0,z=0;const C=(n,p,b,A,X,G)=>{Oo[u++]=n/g*2-1,Oo[u++]=1-p/y*2,Oo[u++]=b,Oo[u++]=A,Oo[u++]=X,Oo[u++]=G};for(let n=0,p=0;n<ki.length&&p<x;n++){const b=ki[n],A=1.65*(.03+.97*Math.pow($n(b*5+7),.62));if(A<Ft.r0||A>Ft.r1)continue;p++,O1(b,a,c,r,l,h[0]),Ft.dbg&&ho.hd.push([Math.round(h[0][0]*10)/10,Math.round(h[0][1]*10)/10,Math.round(h[0][3]*1e3)/1e3,h[0][6]]);const X=Ac(Ft.am0,Ft.am1,h[0][3])*h[0][5]*o*Ft.k;if(X<.01||!h[0][6]||(O1(b,a-.04,c,r,l,h[1]),!h[1][6]))continue;let G=(h[0][0]-h[1][0])/.04,v0=(h[0][1]-h[1][1])/.04;const a0=Math.hypot(G,v0),E0=Math.min(a0*Ft.tau,Ft.lmax*y);if(a0<.001||E0<2)continue;G/=a0,v0/=a0;const T0=Math.min(Ft.hw*v/h[0][2],E0/Ft.ar);for(let H=1;H<s;H++){const J=E0*Rs(H/(s-1));h[H][0]=h[0][0]-G*J,h[H][1]=h[0][1]-v0*J}const d0=H=>{const J=h[Math.max(0,H-1)],d=h[Math.min(s-1,H+1)];let P=J[0]-d[0],k=J[1]-d[1];const S=Math.hypot(P,k)||1;return P/=S,k/=S,[-k,P,P,k]};let K=d0(0);for(let H=0;H<s-1;H++){const J=d0(H+1),d=Rs(H/(s-1)),P=Rs((H+1)/(s-1)),k=T0*B1(d),S=T0*B1(P),U=h[H],L=h[H+1];C(U[0]+K[0]*k,U[1]+K[1]*k,0,1,d,X),C(U[0]-K[0]*k,U[1]-K[1]*k,0,-1,d,X),C(L[0]+J[0]*S,L[1]+J[1]*S,0,1,P,X),C(U[0]-K[0]*k,U[1]-K[1]*k,0,-1,d,X),C(L[0]+J[0]*S,L[1]+J[1]*S,0,1,P,X),C(L[0]-J[0]*S,L[1]-J[1]*S,0,-1,P,X),K=J}m++,X>.3&&h[0][0]>0&&h[0][0]<g&&h[0][1]>0&&h[0][1]<y&&z++}ho.n=m,ho.on=o,ho.vis=z;{const n=Math.max(a-52,0),p=.11*Math.sin(n*.09+1)-r*.08;ho.ax=[1,0,-1].map(b=>{const A=Math.cos(p)*b,X=Math.sin(p)*b+1.9;return[Math.round(g*.5),Math.round(y*.5-A*v/X)]})}m&&(t.useProgram(vo),t.uniform4f(Wi.sp,vr,Ft.m0,Ft.m1,e),t.uniform2f(Wi.g,Ft.gr,Ft.gn),t.activeTexture(t.TEXTURE2),t.bindTexture(t.TEXTURE_2D,hc),t.bindVertexArray(hr),t.bindBuffer(t.ARRAY_BUFFER,Ki),t.bufferData(t.ARRAY_BUFFER,Oo.subarray(0,u),t.DYNAMIC_DRAW),t.enable(t.BLEND),t.blendFunc(t.ONE,t.ONE),Ft.mx&&t.blendEquation(t.MAX),t.drawArrays(t.TRIANGLES,0,u/6),t.blendEquation(t.FUNC_ADD),t.blendFunc(t.ONE,t.ONE_MINUS_SRC_ALPHA),t.disable(t.BLEND),t.bindVertexArray(null),t.bindBuffer(t.ARRAY_BUFFER,Uf),t.useProgram(X0))},ks=e=>e instanceof Element&&!!e.closest("a,button,[data-panel]");let Lc=0,Sc=0,ha=0,Be=0,Uc=!1,Dc=!1,N1=0,j1=-1,I1=0,V1=0;const zs=()=>{Dc&&(Dc=!1,A0&&(A0=!1,ye=!1,Ri=.9),Nt?.up(j1,{x:I1,y:V1-lc,t:performance.now()}))},tr=new Float32Array(16);let J2=0,Ps=-9,Ms=0,er=0,zi=0,As=0;const Z2=(e,o)=>{const a=J2++%4*4;tr[a]=e,tr[a+1]=o,tr[a+2]=Q,tr[a+3]=1;const c=Te(It)[0];if(c>=9.5&&c<17.5){const r=1+Math.min(4,Math.floor(e/Math.max(1,g)*5)),l=Math.min(8,r+1+Math.min(4,Math.floor(o/Math.max(1,y)*5)));Jr([r,l,Tt[2]>0?-1:1]),Ps=Q,Ms=1,er=(er+1)%997,Ho=Q,As=Q}};function X1(e){if(zs(),ks(e.target)||e.pointerType==="mouse"&&e.button!==0||q0&&e.pointerType==="touch"&&(e.clientX<20||e.clientX>window.innerWidth-20)||e.pointerType==="touch"&&au(e.clientY))return;if(He){ws(!1);return}const o=l0.getBoundingClientRect();if(D0=Ee=e.clientX-o.left,F0=Re=e.clientY-o.top,Pn=D0,Mn=F0,Oe){const a=H2();D0>=a.x&&D0<=a.x+a.w&&F0>=a.y&&F0<=a.y+a.h?po.click():Ei(-1),e.preventDefault();return}Lc=D0,Sc=F0,ha=Q,Be=0,A0=!0,go=!1,fa=1,Ve?(ye=!1,Uc=!0):Yr()&&dc(Ee,Re),n0&&Z2(D0,F0),n0?_e.tap(n1(Te(It)[0]),D0/Math.max(1,g),Tt,F0/Math.max(1,y)):_e.pluck(et/Ii);try{l0.setPointerCapture(e.pointerId)}catch{}e.preventDefault(),Nt?.down(e.pointerId,Ur(e,o))}function G1(e){const o=l0.getBoundingClientRect();if(D0=e.clientX-o.left,F0=e.clientY-o.top,e.pointerType==="mouse"&&e.buttons===0&&(!A0&&!Dc&&!ks(e.target)&&!He&&!Oe&&(Dc=!0,j1=e.pointerId,Ee=D0,Re=F0,Pn=D0,Mn=F0,Lc=D0,Sc=F0,ha=Q,Be=9,A0=!0,go=!1,fa=1,Uc=!1,Yr()&&dc(Ee,Re),Nt?.down(e.pointerId,Ur(e,o))),Dc&&(N1=Q,I1=D0,V1=F0)),Nt){const a=e.getCoalescedEvents&&e.getCoalescedEvents()||[];Nt.move(e.pointerId,(a.length?a:[e]).map(c=>Ur(c,o)))}e.pointerType==="mouse"&&(fa=1),Es=e.pointerType==="mouse",A0&&(Be=Math.max(Be,Math.hypot(D0-Lc,F0-Sc))),A0&&Uc&&Be>=8&&(Uc=!1,Yr()&&dc(Lc,Sc))}function Ba(e){if(Nt&&e&&Nt.up(e.pointerId,Ur(e,l0.getBoundingClientRect())),!!A0){if(A0=!1,n0&&e?.type==="pointerup"&&Be<8&&Q-ha<.35){const o=Te(It)[0];o>=34.5&&o<39.6&&ds(D0,F0),o>=43&&o<54&&(ls+=Math.PI/2),!dl&&!Jl&&o>=72&&o<83.6&&(ea=[D0,F0,Ma,Q]),oi&&o>=84&&o<99.5&&(Un=D0/Math.max(1,g),u1=F0/Math.max(1,y),Dn=1-Dn)}if(Er&&n0&&e?.type==="pointerup"&&Be<8&&Q-ha<.35){const o=Te(It)[0];o>=72&&o<84&&Er(D0,F0)}if(ye=!1,Ri=.9,Ve&&Be<8&&Q-ha<.45&&!(q0&&(Qt>=31||ae>=31))){const o=Y2(Lc,Sc);o>=0&&Ei(o)}}}function W1(e){e.pointerType==="mouse"&&zs(),e.pointerType==="mouse"&&!A0&&(fa=0)}l0.addEventListener("pointerdown",X1),l0.addEventListener("pointermove",G1),l0.addEventListener("pointerup",Ba),l0.addEventListener("pointercancel",Ba),l0.addEventListener("pointerleave",W1);const le=q0?document.querySelector("[data-lp]"):null,K1=le?document.querySelector("[data-lp-gap]"):null;let de=1,or=0,ma=-1,H1=0,Ls=!1,Y1=!1,Ye=-1,Fc=-1,da=0,Pi=!1,Cc=-1,Q1=-1,J1=0,lo=null;const Mi=e=>{if(lo={to:e,until:performance.now()+1600},Pi){Cc=e;return}const o=window.scrollY;if(e>0&&o>=e-1||e===0&&o<=1)return;const a=window.__lenis;a?a.scrollTo(e,{duration:.8}):window.scrollTo({top:e,behavior:"smooth"})},qc=()=>{if(!le||!K1)return;de=Math.max(1,K1.offsetHeight);const e=window.scrollY,o=[];for(const v of le.querySelectorAll("[data-frame]")){if(!v.offsetWidth||!v.offsetHeight)continue;const s=v.getBoundingClientRect(),x=s.top+e-de;if(x>y)continue;const w=s.left-.5,h=s.right+.5,u=x-.5,m=x+s.height+.5,z=Math.min(m,y+4);o.push([w,u,h,u],[h,u,h,z],[w,z,w,u]),m<=y+4&&o.push([h,m,w,m])}or=Math.min(o.length,en*on/2);const a=o.slice(0,or).map(([v,s,x,w])=>Math.max(1,Math.hypot(x-v,w-s))),c=a.reduce((v,s)=>v+s,0)||1;let r=0;const l=Ga-4096;for(let v=0;v<or;v++){const s=v===or-1?l-r:Math.floor(l*a[v]/c);cc.set(o[v],v*8),cc[v*8+4]=r,cc[v*8+5]=Math.max(1,s),cc[v*8+6]=0,cc[v*8+7]=0,r+=s}t.activeTexture(t.TEXTURE16),t.bindTexture(t.TEXTURE_2D,vl),t.texSubImage2D(t.TEXTURE_2D,0,0,0,en,on,t.RGBA,t.FLOAT,cc),t.activeTexture(t.TEXTURE0),ma=-1};let _c=-1;const Z1=e=>{const o=e.changedTouches[0];if(o&&Na<0&&au(o.clientY)){Na=o.identifier,Li=!0,eu=Us=Fs=o.clientY,Ds=Cs=e.timeStamp,ou=window.scrollY,lo=null,Cc=-1;return}!o||ks(e.target)||o.clientX<20||o.clientX>window.innerWidth-20||(_c=o.identifier)},$1=e=>{if(Na>=0){for(const c of Array.from(e.touches))c.identifier===Na&&(Fs=Us,Cs=Ds,Us=c.clientY,Ds=e.timeStamp,window.scrollTo(0,Math.max(0,Math.min(de,ou+(eu-c.clientY)))));return}if(_c<0)return;let o=null;for(const c of Array.from(e.touches))c.identifier===_c&&(o=c);if(!o||Ye===1)return;const a=l0.getBoundingClientRect();D0=o.clientX-a.left,F0=o.clientY-a.top,A0||(A0=!0,go=!1,fa=1,Uc=!1,ye=!1,Ee=D0,Re=F0,Lc=D0,Sc=F0,ha=Q,Be=9,Pn=D0,Mn=F0)},Ai=e=>{if(Na>=0){for(const o of Array.from(e.changedTouches))if(o.identifier===Na){Na=-1,Li=!1;const a=(o.clientY-Fs)/Math.max(1,e.timeStamp-Cs),c=window.scrollY>de*.2||a<-.5&&window.scrollY>de*.08;Ye=c?1:0,Mi(c?de:0)}return}if(!(_c<0))for(const o of Array.from(e.changedTouches))o.identifier===_c&&(_c=-1,Ba())},Ss=new URLSearchParams(location.search).get("nav")==="flick",tu=()=>Math.max(56,window.innerHeight*.08);let Na=-1,eu=0,ou=0,Li=!1,Us=0,Ds=0,Fs=0,Cs=0;const au=e=>!Ss&&le!==null&&Ye===0&&e>window.innerHeight-tu();let cu=0,nu=0,ru=0,ar=-1,qs=0,_s=0,Os=0,Bs=0;const iu=e=>{const o=e.changedTouches[0];!o||ar>=0||(ar=o.identifier,cu=o.clientX,nu=qs=Os=o.clientY,ru=_s=Bs=e.timeStamp)},lu=e=>{for(const o of Array.from(e.touches))o.identifier===ar&&(Os=qs,Bs=_s,o.clientX,qs=o.clientY,_s=e.timeStamp)},su=e=>{for(const o of Array.from(e.changedTouches)){if(o.identifier!==ar)continue;ar=-1;const a=e.timeStamp,c=o.clientX-cu,r=o.clientY-nu,l=a-ru,v=(o.clientY-Os)/Math.max(1,a-Bs);Ss&&Ye===0&&r<-90&&Math.abs(r)>2.2*Math.abs(c)&&(l<320||v<-.8)&&(Ye=1,A0&&Ba(),Mi(de))}},fu=()=>{Pi=!0,lo=null},Si=e=>{e.touches.length===0&&(Pi=!1)};le&&(window.addEventListener("touchstart",fu,{passive:!0}),window.addEventListener("touchend",Si,{passive:!0}),window.addEventListener("touchcancel",Si,{passive:!0}),l0.addEventListener("touchstart",Z1,{passive:!0}),l0.addEventListener("touchstart",iu,{passive:!0}),l0.addEventListener("touchmove",lu,{passive:!0}),l0.addEventListener("touchend",su,{passive:!0}),l0.addEventListener("touchmove",$1,{passive:!0}),l0.addEventListener("touchend",Ai,{passive:!0}),l0.addEventListener("touchcancel",Ai,{passive:!0}));const uu=()=>{Nr(!1),qc()};window.addEventListener("resize",uu);const vu=()=>qc();le&&(window.addEventListener("load",vu),document.fonts?.ready.then(()=>{ue||qc()}).catch(()=>{}));const Ui=e=>[g*(.5+.34*Math.sin(.9*e+1)+.1*Math.sin(2.3*e)),y*(.52+.27*Math.sin(1.3*e)+.1*Math.cos(3.1*e+.5))];let Ns=!1,js=0,Is=performance.now();const hu=Is,Vs=Wa?(()=>{const e=document.createElement("div");e.style.cssText="position:fixed;left:6px;top:calc(env(safe-area-inset-top,0px) + 58px);z-index:99999;pointer-events:none;font:10px/1.35 ui-monospace,Menlo,monospace;color:#fff;background:rgba(0,0,0,.62);padding:3px 5px;white-space:pre;border-radius:2px",document.body.appendChild(e);const o=[],a=[],c=[],r=[[2,"線"],[4.6,"林"],[9.5,"しずく"],[17.5,"砂・クラドニ"],[19.6,"焼けた紙"],[27.5,"芽"],[34.5,"植物"],[42.8,"機材"],[56,"4次元の輪"],[62,"管"],[72,"銀河"],[84,"網"],[99.5,"クライン"],[1e9,"線へ戻る"]];let l=0,v=0,s=0,x="",w=0,h=0;return{el:e,frame(u,m){for(s++,s===1&&(x=`mount ${ir.toFixed(0)}ms / build ${(Ka-ir).toFixed(0)} / 1st frame ${(performance.now()-Ka).toFixed(0)}`),l&&(o.push(u-l),a.push(u),c.push(m),u-l>w&&(w=u-l,h=u)),l=u;a.length&&a[0]<u-2e3;)a.shift(),o.shift(),c.shift();if(u-v<500||!o.length)return;v=u;let z=0,C=0,n=0,p=0;for(let G=0;G<o.length;G++)z+=o[G],o[G]>C&&(C=o[G]),o[G]>22&&n++,p+=c[G];const b=z/o.length,A=n0?Te(It)[0]:-1;let X=n0?"":"band";if(n0){for(const[G,v0]of r)if(A<G){X=v0;break}}e.textContent=`${b.toFixed(1)}ms avg  ${C.toFixed(0)} max  ${(1e3/b).toFixed(0)}fps  >22ms ${Math.round(n/o.length*100)}%  js ${(p/o.length).toFixed(1)}
${X} ${A>=0?A.toFixed(1)+"s":""}  ${s0.width}x${s0.height} @${(s0.width/Math.max(1,g)).toFixed(2)} (dpr ${(window.devicePixelRatio||1).toFixed(2)})${Pl||mc?` q${mc}${Sl?" lock":Pl?" auto":""}`:""}${Eo?mr?" vs:first":" vs:full":""}
${x} / longest ${w.toFixed(0)}ms @${(h/1e3).toFixed(1)}s`}}})():null,mu=Vs?e=>{const o=performance.now();pu(e),Vs.frame(e,performance.now()-o)}:pu;let du=!1;function pu(e){js=requestAnimationFrame(mu),Pl&&!Sl&&d2(e);const o=Math.min(.05,Math.max(.001,(e-Is)/1e3));if(zc=o,Dc&&Q-N1>.4&&zs(),Is=e,Q=(e-hu)/1e3,le){const n=window.scrollY;if(Math.abs(n-Q1)>.5&&(Q1=n,J1=e),Cc>=0&&!Pi&&e-J1>120){const A=Cc;Cc=-1,Mi(A)}if(lo&&Cc>=0&&(lo.until=Math.max(lo.until,e+400)),lo&&(Math.abs(n-lo.to)<2||e>lo.until)&&(lo=null),Fc<0&&(Fc=n>de*.5?1:0,Ye=Fc,da=Ye),n<=1?Fc=0:n>=de-1&&(Fc=1),!lo&&!Li){const A=Fc===0?n>de*(Ye===1?.12:.16)?1:0:n<de*(Ye===0?.88:.84)?0:1;A!==Ye&&(Ye=A,A===1&&A0&&Ba(),Mi(A?de:0))}Li?da=Math.min(1,Math.max(0,n/de)):da=Math.min(1,Math.max(0,da+(Ye===1?1:-1)*o/.85));const p=da*da*(3-2*da);if(H1=Math.max(0,de-n),p!==ma){ma=p,le.style.setProperty("--lp",p.toFixed(4));const A=p>.97;A!==Y1&&(Y1=A,le.classList.toggle("is-in",A));const X=p>.2;me.style.opacity=X?"0":"",me.style.pointerEvents=X?"none":""}const b=n>=de-.5&&da>=1;if(b!==Ls&&(Ls=b,l0.classList.toggle("lp-covered",b)),Ls)return}if(!He&&!Oe&&!Ns){const n=Math.max(0,Math.floor(jt));gc(n+1),jt+=o/(b2*Wo[n])*(A0&&!q0?.6:1),L1(),pi()}if(n0&&(Qt===48||ae===48&&jt-Math.floor(jt)>Je)&&!Ns&&!Yf&&!He&&!Oe&&(It+=o*r1(Te(It)[0])*(A0&&Te(It)[0]>=35.5&&Te(It)[0]<39.3?0:1)),A0){const n=1-Math.exp(-o/.03);Ee+=(D0-Ee)*n,Re+=(F0-Re)*n,Yr()?(!ye&&!Uc&&dc(Ee,Re),Vr(Ee,Re)):ye=!1}else if(_1&&!He&&!Oe&&(!n0||It<=0)&&(Ri-=o,Ri<=0)){go||(go=!0,[Ee,Re]=Ui(Zn),dc(Ee,Re));const[n,p]=Ui(Zn),[b,A]=Ui(Zn+.01);Zn+=430*o*.01/Math.max(1,Math.hypot(b-n,A-p)),[Ee,Re]=Ui(Zn),Vr(Ee,Re)}const a=A0||go,c=a?Ee:D0,r=a?Re:F0,l=a?1:fa;if(l){const n=1-Math.exp(-o/.22);ua+=(c-ua)*n,va+=(r-va)*n}t.useProgram(Lt),t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_2D,Df),Ve&&G2(),t.texSubImage2D(t.TEXTURE_2D,0,0,0,w0,Gr?5:3,t.RGBA,t.FLOAT,y0),t.uniform1f(W.time,Q),t.uniform1f(W.part,kc),t.uniform1f(W.partT,Q-M1),xo+=((He?1:0)-xo)*(1-Math.exp(-o/.28)),Math.abs(xo-(He?1:0))<.002&&(xo=He?1:0);const v=Math.max(0,(xo-.55)/.45,(Hf-.6)/.4);la.style.opacity=String(v),la.classList.toggle("is-shown",v>.5),Oe&&Q-C1>9&&Ei(-1),sa+=((Oe?1:0)-sa)*(1-Math.exp(-o/.2)),Math.abs(sa-(Oe?1:0))<.002&&(sa=Oe?1:0);const s=sa>.001,x=Oe&&sa>.8;Ve&&(po.style.display=s?"block":"none",po.style.opacity=x?"1":"0",po.style.pointerEvents=x?"auto":"none"),t.uniform1f(W.openW,s?bi:-1),t.uniform1f(W.sharp,Ve?1:0),t.uniform1f(Kc.s,Math.min(g*.46/sf,y*.32/Ku)),t.uniform1f(Kc.cell,ff),t.uniform4f(Kc.wrap,Ra[0],Ra[1],Ra[2],Ra[3]),t.uniform1f(Kc.nwk,$e),t.uniform1f(Kc.deep,q0?1:0),t.uniform1f(W.twLim,Tn),t.uniform1f(W.map,y2?1:0),t.uniform1f(W.fold,Gr&&Ve?1:0);const w=xo>.001||s;if(s&&(Ti=wi,xo=Math.max(xo,0)),t.uniform1f(W.phase,s?Je+sa*(1-Je):xo>.001?Je+xo*(1-Je):jt),t.uniform1f(W.k,Math.max(1,et)),t.uniform1f(W.focus,Xr),t.uniform1f(W.focusAsp,fc[Xr]),t.uniform1f(W.from,s?wi:w?Ti:Qt),t.uniform1f(W.to,s?27:w?28:ae),mr){const n=s?wi:w?Ti:Qt,p=s?27:w?28:ae;qu(n!==0&&n!==48||p!==0&&p!==48||(n===48||p===48)&&Te(It)[0]>=1.15||lt.get("vs")==="full")}t.uniform1f(W.sty,w?1:Kf(Math.max(0,Math.floor(jt)))),t.uniform1f(W.sw,gs);const h=Co>=0?et-Qn:-1e6;t.uniform1f(W.nw,h),t.uniform1f(W.old,Math.max(1,Math.min(et,w0)-Math.max(0,h))),t.uniform1f(W.ret,Co>=0?Math.max(0,Math.min(1,(et-Qn-Vi)/ys)):0),t.uniform3f(W.pen,c,r,n0&&(ae===48||Qt===48)?A0?1:Es?fa:0:l);{const[n,p]=Te(It);t.uniform2f(W.dev,n,p),ur=n0?n:-1;const b=D0-Pn,A=F0-Mn;if(Pn=D0,Mn=F0,$o=A0?b:0,Se=A0?A:0,Gl+=(Math.min(1,Math.hypot($o,Se)/(o*2400))-Gl)*(1-Math.exp(-o/.15)),t.uniform1f(W.penV,Gl),n0){const d=Math.hypot($o,Se)/Math.max(o,.001);Wl+=(Math.min(1,d/1800)-Wl)*(1-Math.exp(-o/.045)),_e.rub(n1(n),A0,Wl,D0/Math.max(1,g),d>1?Se/Math.hypot($o,Se):0,Tt,[Do?1:0,Ma,_a,no[0],no[1],no[2],F0/Math.max(1,y)])}if(qt&&(Tc=n0&&ko&&il&&n>=10.3&&n<27.5?L0.chlW:0,L0.chlW>0&&ko&&n0&&n>=8.5&&n<27.5&&il!==`${g},${y}`&&Zu(g,y),!n0||n<9.5||n>=27.5?(br=0,ec=0):Tc>0&&ec!==Tc&&n>=10.6&&Xe>=1&&!wn&&(yc=(yc+1)%zo.length,Jr(zo[yc]),Ho=Q),L0.chlNow&&(br=Tc,ec=Tc),t.uniform4f(qt.chl,br,ec,Math.min(ll*L0.chlReach,11),gf),t.uniform4f(qt.chl2,Math.min(ll*L0.chlSuck,4.5),L0.chlWarp,L0.chlFing,L0.chlDot),t.uniform4f(qt.gr,L0.grLow,L0.grLen*Math.max(g,y)*1.3/1100,L0.grOn,0),L0.chlHold&&Xe>=1&&(Ho=Q)),n0&&n>=9.5&&n<17&&(A0?Ho=Q:Q-Ho>3.4&&Xe>=1&&(yc=(yc+1)%zo.length,Jr(zo[yc]),Ho=Q)),Xe=Math.min(1,Xe+o/1.7),Vl=0,n0&&A0&&Be>=8&&n>=9.5&&n<17.5){if(!wn){wn=!0;const P=co.findIndex(k=>k[0]===Tt[0]&&k[1]===Tt[1]);Ge=P>=0?P:Math.min(co.length-1,Math.max(0,co.findIndex(k=>k[0]+k[1]>=Tt[0]+Tt[1])))}Ge=Math.max(0,Math.min(co.length-1.001,Ge+($o-Se*.5)/Math.max(120,g*.16)));const d=Math.floor(Ge);Fa=co[d],Tt=co[Math.min(co.length-1,d+1)],Xe=Ge-d,Ho=Q}else if(wn){const d=Math.round(Ge);if(Ge+=(d-Ge)*(1-Math.exp(-o/.16)),Math.abs(d-Ge)<.01)wn=!1,Fa=Tt=co[d],Xe=1,Ho=Q;else{const P=Math.min(co.length-2,Math.floor(Ge));Fa=co[P],Tt=co[P+1],Xe=Ge-P}}t.uniform1f(W.chlR,Vl),t.uniform1f(W.grassOld,Qr?1:0),t.uniform1f(W.joinOld,S2?1:0),t.uniform1f(W.joinPrev,L2?1:0),t.uniform1f(W.flat,U2?1:0),t.uniform4f(W.chl,Fa[0],Fa[1],Tt[0],Tt[1]),t.uniform3f(W.chl2,Fa[2],Tt[2],Xe);const G=Q-Ps,v0=G>=0&&G<.5?Ms*4*(G/.5)*(1-G/.5):0,a0=n0&&A0&&Be<8&&n>=9.5&&n<17.5&&Q-ha>.3;if(zi+=((a0?1:0)-zi)*(1-Math.exp(-o/(a0?.6:.3))),a0&&Q-As>1.2&&Xe>=1){const d=Tt[0]+Tt[1],P=zo.filter(k=>k[0]+k[1]>d).sort((k,S)=>k[0]+k[1]-(S[0]+S[1]))[0]??zo[0];Jr([P[0],P[1],Tt[2]>0?-1:1]),Ps=Q,Ms=.45,er=(er+1)%997,As=Q}t.uniform4f(W.chlFx,v0,er,zi,0),t.uniform4fv(W.shk,tr),n0&&A0&&(n>=39.6&&n<60||n>=84&&n<99)&&(Yo[0]+=$o*.02,Yo[1]+=Se*.02);const T0=[.3,.19,.08];for(let d=0;d<3;d++)Yo[d]+=(T0[d]-Yo[d])*(1-Math.exp(-o/1.6)),Yo[d]=Math.max(-6,Math.min(6,Yo[d])),no[d]+=Yo[d]*o;t.uniform3f(W.rot4,no[0],no[1],no[2]);const d0=n0&&A0&&n>=60&&n<72;if(d0&&!Qf){const d=Math.max(0,n-60);We[1]=Math.cos(d*.31)*1.1,We[2]=.35+.45*Math.sin(d*.23+.8)}Qf=d0,d0?(Zr+=($o*.012/Math.max(o,.001)-Zr)*(1-Math.exp(-o/.06)),We[1]=Math.max(-1.4,Math.min(1.4,We[1]-Se*.006))):Zr*=Math.exp(-o/.9),We[0]+=Zr*o,We[3]+=((d0?1:0)-We[3])*(1-Math.exp(-o/(d0?.2:1.2))),t.uniform4f(W.bun,We[0],We[1],We[2],We[3]),t.uniform4f(Ju,Jc[0],Jc[1],Jc[2],n0?Jc[3]:0);const K=A0||Es&&fa>0;if(K&&Q-Rn>=.04){const d=Rn>0?Math.max(.016,Q-Rn):0,P=d>0?(D0-t1)/d:0,k=d>0?(F0-e1)/d:0;En[Jo*4]=D0,En[Jo*4+1]=F0,En[Jo*4+2]=Math.max(-3e3,Math.min(3e3,P)),En[Jo*4+3]=Math.max(-3e3,Math.min(3e3,k)),Jf[Jo]=Q,Jo=(Jo+1)%Qo,Rn=Q,t1=D0,e1=F0}K||(Rn=0);for(let d=0;d<Qo;d++){const P=(Jo-1-d+Qo*2)%Qo;Zf[d]=Q-Jf[P];for(let k=0;k<4;k++)$f[d*4+k]=En[P*4+k]}t.uniform4fv(W.tr,$f),t.uniform1fv(W.trA,Zf);const H=n0&&n>=17.5&&n<35;if(H||wf){if(H){const d=K,P=1/Math.max(o,.001),k=d?Math.max(-3e3,Math.min(3e3,b*P)):0,S=d?Math.max(-3e3,Math.min(3e3,A*P)):0,U=3.4,L=.03,I=Math.max(g,y)*.085,q=Math.min(4,Math.ceil(Math.min(o,.05)/.009)),$=Math.min(o,.05)/q;for(let b0=0;b0<nc;b0++)for(let f0=0;f0<ka;f0++){const i0=(b0*ka+f0)*2;let k0=0,ht=0;if(d){const i=(f0+.5)/ka*g-D0,D=(b0+.5)/nc*y-F0,N=(i*i+D*D)/(2*I*I);if(N<9){const j=Math.exp(-N)*L;k0=k*j,ht=S*j}}for(let i=0;i<q;i++)Pa[i0]+=(-101*za[i0]-U*Pa[i0]+k0)*$,Pa[i0+1]+=(-101*za[i0+1]-U*Pa[i0+1]+ht)*$,za[i0]+=Pa[i0]*$,za[i0+1]+=Pa[i0+1]*$;Rr[i0*2]=za[i0],Rr[i0*2+1]=za[i0+1]}}else za.fill(0),Pa.fill(0),Rr.fill(0);wf=H,t.activeTexture(t.TEXTURE16),t.bindTexture(t.TEXTURE_2D,vl),t.texSubImage2D(t.TEXTURE_2D,0,0,1,ka*nc,1,t.RGBA,t.FLOAT,Rr),t.activeTexture(t.TEXTURE0)}K&&(kn=D0,zn=F0),Vt+=((K?1:0)-Vt)*(1-Math.exp(-o/(K?.15:.7))),t.uniform3f(W.fing,kn,zn,n0?Vt:0);{const d=Q*.19,P=K?D0:g*(.5+.36*Math.cos(d)),k=K?F0:y*(.58+.22*Math.sin(d));Zo<0&&(Zo=P,qa=k);const S=1-Math.exp(-o/(K?.1:1.6));Zo+=(P-Zo)*S,qa+=(k-qa)*S,t.uniform3f(W.sun,Zo,qa,n0?Vt:0),(!n0||n<34.4)&&(o1=Zo,a1=qa,c1=Q),t.uniform3f(W.print,o1,a1,c1),Xl+=((n0&&K&&n>=17.5&&n<39.5?1:0)-Xl)*(1-Math.exp(-o/.18))}if(n0&&n>=71){let d=Ut[0][1],P=Ut[0][2];for(let F=0;F<Ut.length-1;F++)if(n>=Ut[F][0]&&n<Ut[F+1][0]){let f=(n-Ut[F][0])/(Ut[F+1][0]-Ut[F][0]);f=f*f*(3-2*f),d=ce(Ut[F][1],dt(f,St(Ut[F+1][1],Ut[F][1]))),P=ce(Ut[F][2],dt(f,St(Ut[F+1][2],Ut[F][2])))}n>=Ut[Ut.length-1][0]&&(d=Ut[Ut.length-1][1],P=Ut[Ut.length-1][2]),Hl=dt(Math.exp(-o/1.1),Hl),n<86.5&&(d=ce(d,Hl));const k=C2(d,P);for(let F=0;F<4;F++)for(let f=0;f<4;f++)Kl[F*8+f*2]=k[F][f][0],Kl[F*8+f*2+1]=k[F][f][1];t.uniform4fv(W.km,Kl);const[S,U,L,I]=k[0],q=$r(ce(vt(St(S,I),St(S,I)),dt(4,vt(U,L)))),$=ro(ce(St(S,I),q),dt(2,L)),b0=ro(St(St(S,I),q),dt(2,L)),f0=ro([1,0],vt(ce(vt(L,$),I),ce(vt(L,$),I))),i0=ro([1,0],vt(ce(vt(L,b0),I),ce(vt(L,b0),I))),k0=Math.hypot(f0[0],f0[1])<1,ht=k0?$:b0,i=k0?b0:$,D=k0?f0:i0;t.uniform4f(W.kf,ht[0],ht[1],i[0],i[1]);const N=Po?87:84,j=Po?.16:.32;if(n>=N){const F=Math.max(.02,-Math.log(Math.max(1e-6,Math.hypot(D[0],D[1]))));if(A0&&!Po){const f=Math.max(-6,Math.min(6,-Se/Math.max(o,.001)*(Math.log(3)/y)/F));ta+=(f-ta)*(1-Math.exp(-o/.05))}else A0?ta=Math.max(-1.2,Math.min(1.6,ta-Se*.004)):ta+=(j+(Po?.5:.7)*Math.min(1,Math.max(0,(n-95)/3))-ta)*(1-Math.exp(-o/(Po?1.5:1.2)));_a+=ta*o,Po&&(_a%=1,_a<0&&(_a+=1))}else _a=0,ta=j;t.uniform3f(W.kl,Math.log(Math.max(1e-6,Math.hypot(D[0],D[1]))),Math.atan2(D[1],D[0]),_a)}if(n0&&q0&&!dl&&n>=71&&n<88){const d=kr/7;if(A0&&n>=75&&n<84){const S=Math.max(-3,Math.min(3,-Se/Math.max(o,.001)*(Math.log(3)/y)));ic+=(S-ic)*(1-Math.exp(-o/.05))}else ic+=(d-ic)*(1-Math.exp(-o/1.2));const P=Math.min(1,Math.max(0,(n-73.5)/2.5)),k=P*P*(3-2*P);n<72&&(Ma=0),Ma+=ic*k*o/kr,cn=Ma%1,cn<0&&(cn+=1),t.uniform4f(fl,-1,Ma,cn,ic*k);{const S=n>=72&&n<83.6&&!Aa&&!ko;S&&Vt>.5?ti=Math.min(3,ti+o*1.5):ti*=Math.exp(-o/.35);let U=0,L=-1e4,I=-1e4;if(ea&&S){const q=Q-ea[3],$=Math.exp(kr*(Ma-ea[2]));L=g/2+(ea[0]-g/2)*$,I=y/2+(ea[1]-y/2)*$,U=Math.min(2.2,q*5)*(1-pc(3,4.2,q)),(q>4.2||q<0)&&(ea=null)}else ea=null;t.uniform4f(O2,Jl?-1:S?ti:0,Jl?0:U,L,I)}if(qt)if(ko&&L0.gkOn){const S=L=>Math.min(1,Math.max(0,L)),U=S((n-82.8)/1.1);t.uniform4f(qt.i,Xo*1024,(Xo+Zc)*1024,0,0),t.uniform4f(qt.gk,1,ko.gk.nc,L0.gkTm,Math.max(L0.gkEdge,U*U*(3-2*U))),t.uniform4f(qt.gk2,L0.gkEm,L0.gkGiant,L0.gkTilt,L0.gkSwing)}else t.uniform4f(qt.gk,0,1,1,1);rn=Ef?pc(72.3,73.8,n)*(1-pc(82.6,83.8,n)):0}else if(n0&&q0&&n>=71&&n<88){rn=0,n>=75&&n<84?(A0?rc=Math.max(-.6,Math.min(.9,rc-Se*.0025)):rc+=(.1333-rc)*(1-Math.exp(-o/1.5)),an=Math.max(-.92,Math.min(.92,an+rc*o))):n<75&&(an=-.6,rc=.1333);const d=Math.min(84,Math.max(75,n)),P=`${d.toFixed(4)},${an.toFixed(5)},${g},${y}`;P!==hl&&(hl=P,ml=a2(d,Ga-4096)),t.uniform4f(fl,ml[0],ml[1],0,0)}else hl="",t.uniform4f(fl,0,0,0,0),rn=0;if(tn&&n0&&n>=71&&n<84.5&&tn(n,o,K),ul=!!tn&&n0&&n>=72&&n<84,n0&&Ie&&aa<33&&n>=33&&Ct.length){const d=Uo[ii%Uo.length],P=Ct.find(k=>k.idx===d);P?(b1(P),ii++):Ct.length&&b1(Ct.find(k=>k.idx===wt?.idx)??Ct[0]);for(let k=0;k<3;k++)yr(Uo[(ii+k)%Uo.length])}t.uniform1f(W.objOn,n0&&Ie?1:0),t.uniform1f(W.ring4,ns?1:0),t.uniform1f(W.kOld,Po?1:oi?2:0);{const d=!i1&&n0&&n>=54&&n<61.6?Vt:0,P=1-Math.exp(-o/.18);Yl+=((kn/Math.max(1,g)-.5)*2*Math.PI*d-Yl)*P,Ql+=((.5-zn/Math.max(1,y))*.95*d-Ql)*P,n0&&Math.fround(aa)<54&&Math.fround(n)>=54&&(l1=_2(aa)),t.uniform4f(q2,Yl,Math.exp(Ql),i1?1:0,l1)}{const d=g<y;t.uniform1f(ju,B2?1:0),t.uniform4f(Iu,d?Mo.rollP:Mo.rollL,d?Math.min(g,y*.462)*.95*Mo.kP:g*Mo.kL,(d?Mo.oxP:Mo.oxL)*g,(d?Mo.oyP:Mo.oyL)*y)}if(So=oi&&n0&&n>=84&&n<99.5?1:0,So||(os=0),So){const d=n-84,P=g<y,k=s0.width/Math.max(1,g),S=nt=>{const Q0=Math.min(1,Math.max(0,nt));return Q0*Q0*(3-2*Q0)};let U=0;for(;U<io.length-2&&n>=io[U+1][0];)U++;const L=S((n-io[U][0])/(io[U+1][0]-io[U][0])),I=Math.log(io[U][1])+(Math.log(io[U+1][1])-Math.log(io[U][1]))*L,q=io[U][2]+(io[U+1][2]-io[U][2])*L,$=Math.min(1,Math.max(0,kn/Math.max(1,g))),b0=Math.min(1,Math.max(0,zn/Math.max(1,y))),f0=Math.log(.02)+(Math.log(.13)-Math.log(.02))*$,i0=.09+(.018+4e-4/Math.exp(f0)-.09)*b0,k0=I+(f0-I)*Vt,ht=q+(i0-q)*Vt,i=S(d/15.5),D=P?.33+.31*i:.36+.26*i,N=P?.6-.2*i:.56-.12*i,j=Un>=0?Un:D,F=Un>=0?u1:N;os||(os=1,Ln=k0,Sn=ht,ci=D,ni=N,Un=-1,Dn=0);const f=1-Math.exp(-o/.12),V=1-Math.exp(-o/.3);Ln+=(k0-Ln)*f,Sn+=(ht-Sn)*f,ci+=(j-ci)*V,ni+=(F-ni)*V;const O=bt.tb>-8?bt.tb:Math.exp(Ln),M=bt.ta>-8?bt.ta:Math.min(1.994,2-.52*Math.pow(O,.51)+Sn),t0=[M,O],c0=$r(St([4,0],vt(t0,t0))),u0=[-O,M],h0=dt(.5,ce(u0,c0)),B=dt(.5,St(u0,c0)),e0=ro([-1,0],vt(h0,h0)),p0=ro([-1,0],vt(B,B)),W0=Math.hypot(e0[0],e0[1])<1,$0=W0?h0:B,K0=W0?B:h0,ot=W0?e0:p0,N0=Math.min(-.01,Math.log(Math.max(1e-6,Math.hypot(ot[0],ot[1])))),Jt=Math.atan2(ot[1],ot[0]),Wt=bt.zr>-8?bt.zr:-(bt.zoom*d+.35*Math.pow(Math.max(0,d-12.5),2)),pe=bt.za>-8?bt.za:bt.rot*d,Ne=bt.band>-90?bt.band:d<2.6?-60:d<13.6?Math.min(40,-9+(d-2.6)*12):27-(d-13.6)*26,so=bt.cap>-90?bt.cap:15+40*Math.max(0,d-13.6),Zt=bt.rim*k*Math.exp(3.6*Math.max(0,d-13.9));if(P0.set([M,O,Wt,pe,(bt.cx>-8?bt.cx:ci)*g*k,(1-(bt.cy>-8?bt.cy:ni))*y*k,Ne,so,$0[0],$0[1],K0[0],K0[1],N0,Jt,Zt,Dn,Math.min(g,y)*bt.R0*k,1,0,0]),he){const nt=Ln-I,Q0=(Sn-q)*12,Bt=Math.min(1,Math.max(0,(d-13.9)/1.3)),Y0=Math.exp(Wt),J0=g<y;let pt,H0,gt;const Pt=S(d/15.5);if(he===1){const r0=.6+.12*d,V0=.55-.15*Pt,rt=(J0?3.1:2.7)*Math.pow(Y0,.3);pt=[rt*Math.cos(V0)*Math.cos(r0),rt*Math.cos(V0)*Math.sin(r0),rt*Math.sin(V0)],H0=pt.map(B0=>-B0/rt),O0.set([Ao.wa+(Ao.wb-Ao.wa)*Pt,0,0,Bt,-.291+.25*nt,-.399+.25*Q0,.339,.437],0)}else{const r0=3+d*.55-Wt*1.2;pt=[2.8*Math.cos(.1+.33*r0),2.8*Math.cos(.5+.35*r0),.4+.3*Math.cos(.37*r0)];const V0=[1.9*Math.cos(1.2+.41*r0),1.9*Math.cos(2+.38*r0),.4+.1*Math.cos(.27*r0)];H0=[V0[0]-pt[0],V0[1]-pt[1],V0[2]-pt[2]];const rt=Math.hypot(H0[0],H0[1],H0[2]);H0=H0.map(B0=>B0/rt),O0.set([Ao.s+.08*nt+.06*Q0,0,0,Bt,0,0,0,0],0)}const mt=[H0[1],-H0[0],0],ke=Math.hypot(mt[0],mt[1])||1,xt=[mt[0]/ke,mt[1]/ke,0],_=[xt[1]*H0[2]-xt[2]*H0[1],xt[2]*H0[0]-xt[0]*H0[2],xt[0]*H0[1]-xt[1]*H0[0]];gt=[0,1,2].map(r0=>he===1?-.75*xt[r0]+.35*_[r0]-.3*H0[r0]:-.8*xt[r0]+.45*_[r0]-.4*H0[r0]);const z0=Math.hypot(gt[0],gt[1],gt[2]);if(O0.set([...pt,...H0,...xt,..._,gt[0]/z0,gt[1]/z0,gt[2]/z0,y*k*(he===1?1:.55),Math.floor(n*24),P0[4],P0[5]],8),Gt.fill(0),bc>0){const r0=ts(n),V0=bc===1?Ue.m1:bc===2?Ue.m2:Ue.m3,rt=V0.az+V0.azv*r0,B0=.55-.15*Pt,ft=(J0?3.1:2.7)*Math.pow(Y0,.3),ut=[ft*Math.cos(B0)*Math.cos(rt),ft*Math.cos(B0)*Math.sin(rt),ft*Math.sin(B0)],j0=ut.map(Y=>-Y/ft),g0=[j0[1],-j0[0],0],o0=Math.hypot(g0[0],g0[1])||1,m0=[g0[0]/o0,g0[1]/o0,0],E=[m0[1]*j0[2]-m0[2]*j0[1],m0[2]*j0[0]-m0[0]*j0[2],m0[0]*j0[1]-m0[1]*j0[0]],Z=[0,1,2].map(Y=>-.75*m0[Y]+.35*E[Y]-.3*j0[Y]),R0=Math.hypot(Z[0],Z[1],Z[2]);if(O0.set([...ut,...j0,...m0,...E,Z[0]/R0,Z[1]/R0,Z[2]/R0],8),bc===1){const Y=Ue.m1;Gt.set([6,Y.av[0]*r0,Y.av[1]*r0,Y.av[2]*r0,O0[0],0,0,0])}else if(bc===2){const Y=Ue.m2;O0[0]=Y.wa+Y.wv*r0,Gt.set([7,Y.sv*r0,0,0,...[0,1,2].map(at=>Y.c0[at]+Y.cA[at]*Math.sin(Y.cw[at]*r0+at*1.7)),1])}else{const Y=Ue.m3;O0[0]=Y.wc,Gt.set([8,...[0,1,2].map(at=>Y.p0[at]+Y.f[at]*r0),Y.A,Y.k,Y.fs,0])}}else if($l){const r0=ts(n),V0=E=>{const Z=Math.hypot(E[0],E[1],E[2])||1;return E.map(R0=>R0/Z)},rt=(E,Z)=>[E[1]*Z[2]-E[2]*Z[1],E[2]*Z[0]-E[0]*Z[2],E[0]*Z[1]-E[1]*Z[0]];let B0=[],ft=[],ut=[0,0,1],j0=[],g0=1;const o0=ts(99.5),m0=E=>Ao.wa+(Ao.wb-Ao.wa)*S(Math.min(1,E/o0));if(An===4){const E=Ue.bt,Z=Math.floor(r0/E.T),R0=r0/E.T-Z;O0[0]=m0((Z+S(R0/E.e))*E.T),Gt.set([4,0,0,0,0,0,0,0])}else if(An===5){const E=Ue.bb,Z=Math.floor(r0/E.T),R0=r0/E.T-Z,Y=Math.hypot(E.n[0],E.n[1],E.n[2]);Gt.set([5,-E.r+2*E.r*R0,m0(Z*E.T),m0((Z+1)*E.T),E.n[0]/Y,E.n[1]/Y,E.n[2]/Y,0])}else if(he===1&&An===1){const E=Ue.b1;B0=E.Co,ft=E.tg,ut=E.up,j0=E.L,g0=E.fk,Gt.set([1,E.F0+E.v*r0,E.D,E.th,E.x0,2*Math.abs(E.x0)/E.Ft,E.w+.3*nt,E.tmax])}else if(he===1&&An===2){const E=Ue.b2,Z=E.o0+E.v*r0,R0=Math.pow(.36,Math.max(0,Z-E.lag));ft=[.45/.64,.2/.64,.05/.64].map(at=>at*(1-R0)),B0=ft.map((at,fo)=>at+E.D[fo]*R0),j0=E.L,g0=E.fk,Gt.set([2,Z,0,0,E.DL*(1+.35*nt),E.th,E.tR,E.tmax])}else if(he===1){const E=Ue.b3;B0=E.Co,ft=E.tg,j0=E.L,g0=E.fk,Gt.set([3,Math.min(7,Math.max(0,(r0-E.t0)/E.T)),E.sh,0,E.s,E.r*(1+.15*nt),E.str*(1+.4*Q0),E.tmax])}else{const E=Ue.c1;j0=E.L,g0=E.fk;const Z=V0(E.tg.map((R0,Y)=>R0-E.Co[Y]));B0=E.Co.map((R0,Y)=>R0+Z[Y]*E.push*r0),ft=E.tg,Gt.set([1,E.a+E.v*r0,E.f0,E.f1,0,0,0,0])}if(An<4){const E=V0(ft.map((at,fo)=>at-B0[fo])),Z=V0(rt(E,ut)),R0=rt(Z,E),Y=V0([0,1,2].map(at=>j0[0]*Z[at]+j0[1]*R0[at]+j0[2]*E[at]));O0.set([...B0,...E,...Z,...R0,...Y,y*k*g0,Math.floor(n*24),g*k*.5,y*k*.5],8)}}}if(ei){const nt=Math.exp(I),Q0=Math.min(1.994,2-.52*Math.pow(nt,.51)+q),Bt=[Q0,nt],Y0=$r(St([4,0],vt(Bt,Bt))),J0=[-nt,Q0],pt=dt(.5,ce(J0,Y0)),H0=dt(.5,St(J0,Y0)),gt=ro([-1,0],vt(pt,pt)),Pt=ro([-1,0],vt(H0,H0)),mt=Math.hypot(gt[0],gt[1])<1?gt:Pt,ke=Math.min(-.01,Math.log(Math.hypot(mt[0],mt[1]))),xt=Math.atan2(mt[1],mt[0]),_=Math.exp(Wt),z0=2.2+(Fe.spiral?Wt*xt/ke:pe),r0=Math.cos(Fe.el),V0=Math.sin(Fe.el),rt=[_*Fe.D*r0*Math.cos(z0),_*Fe.D*r0*Math.sin(z0),_*Fe.D*V0],B0=[-r0*Math.cos(z0),-r0*Math.sin(z0),-V0],ft=[B0[1],-B0[0],0],ut=Math.hypot(ft[0],ft[1])||1,j0=[ft[0]/ut,ft[1]/ut,0],g0=[j0[1]*B0[2]-j0[2]*B0[1],j0[2]*B0[0]-j0[0]*B0[2],j0[0]*B0[1]-j0[1]*B0[0]],o0=[-Math.cos(z0),-Math.sin(z0),0],m0=[0,1,2].map(R0=>Fe.lx*j0[R0]+Fe.ly*o0[R0]+(R0===2?Fe.lz:0)),E=Math.hypot(m0[0],m0[1],m0[2]),Z=4*Math.max(0,Zt-bt.rim*k);Ot.set([...rt,...B0,...j0,...g0,m0[0]/E,m0[1]/E,m0[2]/E,Fe.fk*y*k,Z,Math.floor(n*24),0,0,0,0,0,0])}}t.uniform1f(W.lab4,ss?1:0);{const d=g<y;aa<43&&n>=43&&(is=0,ls=0,Rc=0);const P=Math.max(0,n-43);n>=43&&n<54&&(is+=o*x0.spd*(1-Vt));const k=x0.wMax*Math.cos(is),S=.12+x0.tilt*P,U=(.5-kn/Math.max(1,g))*2.6,L=.5+(zn/Math.max(1,y)-.5)*1.5;si=x0.w>-8?x0.w:k+(U-k)*Vt,fi=x0.a>-8?x0.a:S+(L-S)*Vt,Rc+=(ls-Rc)*(1-Math.exp(-o/.11)),ui=.05*P,t.uniform1f(Vu,rs?1:0),t.uniform4f(Xu,si,fi,Rc,ui);const I=f0=>{const i0=Math.min(1,Math.max(0,f0));return i0*i0*(3-2*i0)},q=1-I((n-43)/.6),$=I((n-53.2)/.8),b0=d?x0.exP:x0.exL;if(t.uniform4f(Gu,Math.min(g,y)*(d?x0.kP:x0.kL)*(1-x0.inK*q*q)*(1-(1-x0.exK)*$),d?x0.pitchP:x0.pitchL,d?x0.rollP:x0.rollL,x0.yaw),t.uniform4f(Wu,((d?x0.oxP:x0.oxL)+(b0[0]-.5)*$)*g,((d?x0.oyP:x0.oyL)+(b0[1]-.5)*$)*y,0,0),Bn=!rs&&!ns&&!ss&&n>=43&&n<54?1:0,qt){const f0=ko,i0=!!f0&&n0&&Bn>0;if(i0||(rl=!1),f0&&i0){const k0=f0.t4,ht=Math.min(g,y)*(d?x0.kP:x0.kL),i=g/2/ht+1,D=i/L0.cap,N=`${D.toFixed(3)}`;if(N!==yf){yf=N,oc=1;for(let _=0;_<240;_++){const z0=_/240*k0.len,r0=wr(k0.xs,z0),V0=z0+2*D,rt=V0<k0.len?wr(k0.xs,V0):k0.n+wr(k0.xs,V0-k0.len);oc=Math.max(oc,rt-r0)}oc=Math.min(k0.n,oc+8)}const j=(_,z0,r0,V0)=>{const rt=Math.cos(z0),B0=Math.sin(z0),ft=_[r0],ut=_[V0];_[r0]=rt*ft-B0*ut,_[V0]=B0*ft+rt*ut},F=[0,1,2,3].map(_=>{const z0=[0,0,0,0];return z0[_]=1,j(z0,ui,2,3),j(z0,Rc,1,3),j(z0,fi,0,3),z0}),f=F[3].map(_=>_*si),V=_=>{const z0=[0,1,2,3].map(r0=>f[r0]+_[0]*F[0][r0]+_[1]*F[1][r0]+_[2]*F[2][r0]);return Math.hypot(Math.hypot(z0[0],z0[1])-1,Math.hypot(z0[2],z0[3])-1)-.42},O=(_,z0)=>_[0]*z0[0]+_[1]*z0[1]+_[2]*z0[2],M=[F[0][0],F[1][0],F[2][0]],t0=[F[0][1],F[1][1],F[2][1]],c0=O(M,M),u0=O(M,t0),h0=O(t0,t0),B=Math.max(c0*h0-u0*u0,.001);let e0=[M[1]*t0[2]-M[2]*t0[1],M[2]*t0[0]-M[0]*t0[2],M[0]*t0[1]-M[1]*t0[0]];const p0=Math.hypot(e0[0],e0[1],e0[2])||1;e0=e0.map(_=>_/p0);const W0=(-h0*f[0]+u0*f[1])/B,$0=(u0*f[0]-c0*f[1])/B,K0=[0,1,2].map(_=>W0*M[_]+$0*t0[_]),ot=d?x0.pitchP:x0.pitchL,N0=x0.yaw,Jt=d?x0.rollP:x0.rollL,Wt=Math.cos(Jt),pe=Math.sin(Jt),Ne=[Math.cos(N0),0,Math.sin(N0)],so=[Math.sin(N0)*Math.sin(ot),Math.cos(ot),-Math.cos(N0)*Math.sin(ot)],Zt=[-Math.sin(N0)*Math.cos(ot),Math.sin(ot),Math.cos(N0)*Math.cos(ot)],nt=[0,1,2].map(_=>Wt*Ne[_]-pe*so[_]),Q0=[0,1,2].map(_=>pe*Ne[_]+Wt*so[_]);O(e0,Zt)<0&&(e0=e0.map(_=>-_));const Bt=[2,3].map(_=>f[_]+K0[0]*F[0][_]+K0[1]*F[1][_]+K0[2]*F[2][_]),Y0=[2,3].map(_=>e0[0]*F[0][_]+e0[1]*F[1][_]+e0[2]*F[2][_]),J0=-(Bt[0]*Y0[0]+Bt[1]*Y0[1])/Math.max(Y0[0]*Y0[0]+Y0[1]*Y0[1],.001),pt=L0.x0>-8?L0.x0:P*L0.flow,H0=Math.min(6,L0.tilt.length,d?5:4),gt=new Float32Array(24),Pt=new Float32Array(24),mt=Math.min(g/(L0.cap*ht),2*D)*.92,ke=I((n-43)/1.6),xt=1-Math.exp(-o/.45);for(let _=0;_<H0;_++){const z0=J0+L0.zoff+(_-(H0-1)/2)*-(d?L0.gap:L0.gapL),r0=L0.tilt[_],V0=[0,1,2].map(o0=>K0[o0]+e0[o0]*z0),rt=[0,1,2].map(o0=>Math.cos(r0)*nt[o0]+Math.sin(r0)*Q0[o0]),B0=[],ft=g/2/ht;for(let o0=0;o0<9;o0++){const m0=(o0-4)/4*ft,E=[0,1,2].map(Y=>V0[Y]+rt[Y]*m0+Zt[Y]*5);let Z=0,R0=!1;for(let Y=0;Y<28;Y++){const at=V([E[0]-Zt[0]*Z,E[1]-Zt[1]*Z,E[2]-Zt[2]*Z]);if(at<.012){R0=!0;break}if(Z+=at,Z>10)break}B0.push(R0?5-Z:-99)}const ut=B0.filter(o0=>o0>-50).sort((o0,m0)=>o0-m0);let j0=ut.length?ut[Math.min(ut.length-1,Math.max(0,Math.round(L0.pct*(ut.length-1))))]:.4;j0+=L0.lift,L0.dz[_]>-8&&(j0=L0.dz[_]),tc[_]=rl?tc[_]+(j0-tc[_])*xt:j0;const g0=((pt+_*mt)%k0.len+k0.len)%k0.len;gt.set([V0[0]+Zt[0]*tc[_],V0[1]+Zt[1]*tc[_],V0[2]+Zt[2]*tc[_],r0],_*4),Pt.set([wr(k0.xs,g0),g0,L0.swing[_]??0,D*Math.min(1,Math.max(0,ke*1.6-_/H0*.6))],_*4)}rl=!0,t.uniform4f(qt.i,Xo*1024,(Xo+Zc)*1024,0,0),t.uniform4f(qt.t4,1,L0.cap,H0,L0.frac),t.uniform4fv(qt.t4a,gt),t.uniform4fv(qt.t4b,Pt),t.uniform4f(qt.t4s,oc,k0.n,D,k0.len),t.uniform4f(qt.t4r,0,1-I((n-52.7)/1),L0.dot,L0.seg)}else t.uniform4f(qt.t4,0,1,0,0)}}if(t.uniform3f(W.hint,V2&&le?1:0,window.innerHeight,Math.max(56,window.innerHeight*.08)),n0){n<33&&(Do=!1,qe=0,hi=0),Do?(qe=Math.min(1,qe+o/(k1()?st.dur:Ca?2.4:1.5)),qe>=1&&ne&&(wt=ne,ne=T1(wt),$a(wt,ne),qe=0,Do=!1,fs=Q,vi=Q,ii=Uo.indexOf(wt.idx)+1,hi&&(hi=0,ds()))):!A0&&n>=36.4&&n<39&&Q-Vn>2.6&&Q-vi>1.6&&ds(),aa<36&&n>=36&&(Vn=Q,vi=Q);const d=n>=34.5&&n<39.6,P=d&&A0&&Be>=8,k=d&&A0&&Be<8&&Q-ha>.35;if(P){const f0=Ca?1:.4;Nn+=($o*.006*f0/Math.max(o,.001)-Nn)*(1-Math.exp(-o/.06)),jn=Math.max(-.55,Math.min(.55,jn+Se*.004*f0))}else Nn*=Math.exp(-o/.9),jn*=Math.exp(-o/2.2);us+=Nn*o,In+=((k?1:0)-In)*(1-Math.exp(-o/(k?.28:.45))),!d&&n>=39.6&&(In*=Math.exp(-o/.2));const S=Do?1-Math.min(1,qe/.25):Math.min(1,(Q-fs)/.5),U=!!le&&ma>0;t.uniform4f(W.objM,qe,In,us,jn+(Ca||U?0:ct.pit));const L=st.draw>=0?st.draw:n<36?0:Math.min(1,Math.max(0,(Q-Vn)/2.2));t.uniform4f(W.objM2,S,wt?d1(wt):Ra[0],ne?d1(ne):Ra[0],n>=39.6?1:L);const I=k1(),q=I?X2:Ca||U?p1:g1,$=Gn>=0?Gn:I?-.3*g:g*.5,b0=Wn>=0?Wn:I?-.1*y:y*.5;if(t.uniform4f(W.objM3,wt?q(wt):300,ne?q(ne):300,$,b0),t.uniform1f(W.carOld,Ca?1:0),t.uniform4f(Ou,I?1:0,g<y?st.wP:st.wL,st.fr*Math.min(g,y)+40,Math.max(Math.hypot($,b0),Math.hypot(g-$,b0),Math.hypot($,y-b0),Math.hypot(g-$,y-b0))),I){const f0=i0=>i0?Math.sqrt(i0.area/(i0.p.length/3))*st.splat:.02;t.uniform4f(Bu,f0(wt),f0(ne),st.zk,st.fine),t.uniform4f(W.carV,g<y?st.rollP:st.rollL,(g<y?st.oxP:st.oxL)*g,(g<y?st.oyP:st.oyL)*y,0)}if(na=I&&Ie&&n>=36&&n<43?1:0,Xn=!Ca&&Ie&&!!wt&&n>=36&&n<43&&!U,ms=Math.max(2,Math.floor((g<y?ct.cellP:ct.cellL)*(s0.width/Math.max(1,g))+.5)),!Ca){const f0=g<y;t.uniform4f(W.carV,x1(),f0?ct.oxP*g:ct.oxL*g,f0?ct.oyP*y:ct.oyL*y,(wt?g1(wt):300)*ct.zk);const i0=Math.floor(Q*12)/12*ct.spd+2.2,k0=g*(.5+(f0?.42:.36)*Math.cos(i0)),ht=y*(.5+(f0?.14:.2)*Math.sin(i0));vs=k0+(Zo-k0)*Vt,hs=ht+(qa-ht)*Vt,t.uniform4f(W.carL,vs,hs,ct.H*Math.min(g,y),ct.R*Math.max(g,y)),t.uniform4f(W.carE,f0?ct.cellP:ct.cellL,ct.line,0,0),t.uniform4f(W.carS,wt?y1(wt)*ct.splat:.01,ne?y1(ne)*ct.splat:.01,ct.amb,ct.gain);const i=Gn>=0?Gn:g*.5,D=Wn>=0?Wn:y*.5;let N=0;for(const[F,f]of[[0,0],[g,0],[0,y],[g,y]])N=Math.max(N,Math.abs((F-i)*.4695+(f-D)*.8829));const j=qe*qe*(3-2*qe);mi=Do?j*(N+24):-1,t.uniform4f(W.carW,i,D,mi,1/ms),w1=i,E1=D,R1=ct.dev>=0?ct.dev:n<36?0:Math.min(1,Math.max(0,(Q-Vn)/.8))}}if(n0){if(ps!==!0){ps=!0;for(const P of Kn)P.style.mixBlendMode="difference"}ra.style.opacity="0",qn+=((Po&&n>=87&&n<95.5?1:0)-qn)*(1-Math.exp(-o/.7)),(n>=97.5||n<80)&&(qn=0)}else qn=0;let J=-1;if(n0&&n>aa)for(const d of D2)aa<d&&n>=d&&(Fn=2,Cn=1.5,J=d);{const d=n0?Math.min(1,Math.max(0,(n-.2)/1.2)):0;ri=Math.max(n0?ri:0,d)}{const d=n-1.2;if(!n0||d<0)_n=-1,cs=0,ca=0;else{const P=Math.floor(d/12);let k=d-P*12,S=0;for(;S<Ce.length-1&&k>=Ce[S];)k-=Ce[S],S++;_n=P*Ce.length+S,cs=k;let U=0;for(let q=0;q<S;q++)Ce[q]<2.4&&U++;const L=n0?v1(n):[0,...I2],I=L.slice(1);ca=Ce[S]>=2.4||!I.length?L[0]:I[(P*5+U)%I.length]}{const P=n0?Math.min(1,Math.max(0,(n-44.5)/2.5))*Math.min(1,Math.max(0,(55.5-n)/2)):0,k=Math.max(0,n-44.5);t.uniform4f(W.slc,.16*Math.sin(k*.55),.5+k*.21,_n>=0?_n%2:0,P),P>.5&&(ca=0)}if(J>=0)if(ca===9)Fn=0;else{const P=h1(J)[1];P-J<=.15&&h1(P+1e-4)[0]===9&&(m1=J,On=P+.1)}On>0&&(!n0||ca===9||n<m1||n>=On)&&(On=-1),as=n0&&n>=19&&n<99.5?1:0,Ec+=((n0&&n>=19.5&&n<99&&!(n>=54.5&&n<61.5)&&!(n>=71&&n<84.5)&&!(oi&&n>=84)?1:0)-Ec)*(1-Math.exp(-o/.6))}aa=n}t.uniform3f(W.light,ua,va,_t*2.6),t.uniform2f(W.cam,(ua-g/2)*.2,(va-y/2)*.2),t.uniform2f(W.tilt,Math.max(-1,Math.min(1,(ua-g/2)/g*2.2)),Math.max(-1,Math.min(1,(va-y/2)/y*2.2)));const u=et>0&&(Qt===1||ae===1);(u||du)&&(t.bindFramebuffer(t.FRAMEBUFFER,If),t.viewport(0,0,qr,qr),t.enable(t.DEPTH_TEST),t.disable(t.BLEND),t.clear(t.DEPTH_BUFFER_BIT),du=u),u&&(t.activeTexture(t.TEXTURE3),t.bindTexture(t.TEXTURE_2D,null),t.uniform1f(W.pass,1),t.drawArraysInstanced(t.TRIANGLE_STRIP,0,4,Ga),t.bindTexture(t.TEXTURE_2D,zl)),t.uniform1f(W.pass,0),t.bindFramebuffer(t.FRAMEBUFFER,Cr),t.viewport(0,0,s0.width,s0.height),t.disable(t.DEPTH_TEST),t.disable(t.BLEND);const m=le&&ma>0?Math.min(1,ma/.08):0,z=ql*Math.pow(.9,o*60)*(1-m);z>.01?(t.useProgram(jo),t.uniform1f(Uu,z),t.depthMask(!1),t.drawArrays(t.TRIANGLE_STRIP,0,4),t.depthMask(!0),t.clear(t.DEPTH_BUFFER_BIT),t.useProgram(Lt)):(t.clear(t.COLOR_BUFFER_BIT|t.DEPTH_BUFFER_BIT),yn>.01&&(t.useProgram(ya),t.uniform2f(Hi.view,g,y),t.uniform3f(Hi.light,ua,va,_t*2.6),t.uniform1f(Hi.solid,Ve?yn*.3:yn),t.depthMask(!1),t.drawArrays(t.TRIANGLE_STRIP,0,4),t.depthMask(!0),t.useProgram(Lt))),ge&&ln&&Rf&&n0&&rn>.001&&(Aa>=3?Sf||e2():(zr!==s0.width||Pr!==s0.height)&&o2(),t.useProgram(ge),t.uniform2f(ln.view,g,y),t.uniform2f(ln.res,s0.width,s0.height),t.uniform1f(ln.dpr,s0.width/Math.max(1,g)),t.uniform4f(ln.ty,cn,rn,Aa,0),t.enable(t.BLEND),t.drawArrays(t.TRIANGLE_STRIP,0,4),t.disable(t.BLEND),t.useProgram(Lt)),So&&Xt&&Ke?(t.useProgram(Xt),t.uniform4f(Ke.uS,O0[0],O0[1],O0[2],O0[3]),t.uniform4f(Ke.uQ,O0[4],O0[5],O0[6],O0[7]),t.uniform4f(Ke.uKZ,he,Ao.mode,O0[24],0),t.uniform3f(Ke.uCo,O0[8],O0[9],O0[10]),t.uniform3f(Ke.uCf,O0[11],O0[12],O0[13]),t.uniform3f(Ke.uCr,O0[14],O0[15],O0[16]),t.uniform3f(Ke.uCu,O0[17],O0[18],O0[19]),t.uniform3f(Ke.uL,O0[20],O0[21],O0[22]),t.uniform4f(Ke.uCam,O0[23],O0[25],O0[26],Dn),t.uniform4f(Ke.uR,Gt[0],Gt[1],Gt[2],Gt[3]),t.uniform4f(Ke.uR2,Gt[4],Gt[5],Gt[6],Gt[7]),t.depthMask(!1),t.drawArrays(t.TRIANGLE_STRIP,0,4),t.depthMask(!0),t.useProgram(Lt)):So&&Xt&&Lo&&ai&&De?(t.bindFramebuffer(t.FRAMEBUFFER,f1),t.viewport(0,0,oa[0],oa[1]),t.useProgram(Lo),t.uniform4f(ai.a,P0[0],P0[1],P0[12],P0[13]),t.uniform4f(ai.c,P0[8],P0[9],P0[10],P0[11]),t.uniform2f(ai.n,oa[0],oa[1]),t.depthMask(!1),t.drawArrays(t.TRIANGLE_STRIP,0,4),t.bindFramebuffer(t.FRAMEBUFFER,Cr),t.viewport(0,0,s0.width,s0.height),t.useProgram(Xt),t.activeTexture(t.TEXTURE26),t.bindTexture(t.TEXTURE_2D,es),t.uniform1i(De.uP,26),t.uniform2f(De.uN,oa[0],oa[1]),t.uniform4f(De.uKA,P0[0],P0[1],P0[12],P0[13]),t.uniform4f(De.uKC,P0[8],P0[9],P0[10],P0[11]),t.uniform4f(De.uKB,P0[6],P0[7],P0[15],Ot[16]),t.uniform4f(De.uKZ,P0[2],Fe.mode,Ot[17],1),t.uniform3f(De.uCo,Ot[0],Ot[1],Ot[2]),t.uniform3f(De.uCf,Ot[3],Ot[4],Ot[5]),t.uniform3f(De.uCr,Ot[6],Ot[7],Ot[8]),t.uniform3f(De.uCu,Ot[9],Ot[10],Ot[11]),t.uniform3f(De.uL,Ot[12],Ot[13],Ot[14]),t.uniform4f(De.uCam,Ot[15],P0[4],P0[5],Fe.dens),t.drawArrays(t.TRIANGLE_STRIP,0,4),t.depthMask(!0),t.bindTexture(t.TEXTURE_2D,null),t.activeTexture(t.TEXTURE2),t.useProgram(Lt)):So&&Xt&&wc&&(t.useProgram(Xt),t.uniform4f(wc.a,P0[0],P0[1],P0[2],P0[3]),t.uniform4f(wc.b,P0[4],P0[5],P0[6],P0[7]),t.uniform4f(wc.c,P0[8],P0[9],P0[10],P0[11]),t.uniform4f(wc.d,P0[12],P0[13],P0[14],P0[15]),t.uniform4f(wc.e,P0[16],P0[17],P0[18],P0[19]),t.depthMask(!1),t.drawArrays(t.TRIANGLE_STRIP,0,4),t.depthMask(!0),t.useProgram(Lt)),t.uniform4f(bf,le?or:0,Ga-4096,le&&ma>0?ma:0,H1),et>0&&(t.enable(t.DEPTH_TEST),t.enable(t.BLEND),ul&&!Tf&&t.blendEquation(t.MAX),t.drawArraysInstanced(t.TRIANGLE_STRIP,0,4,Ga),ul&&t.blendEquation(t.FUNC_ADD),mr&&ef++,uc&&!Of&&++Bf>=2&&(vc<=0||Bf>240)&&s2()),t.bindFramebuffer(t.READ_FRAMEBUFFER,Cr),t.bindFramebuffer(t.DRAW_FRAMEBUFFER,kl),t.blitFramebuffer(0,0,s0.width,s0.height,0,0,s0.width,s0.height,t.COLOR_BUFFER_BIT,t.NEAREST),t.bindFramebuffer(t.FRAMEBUFFER,null),t.viewport(0,0,s0.width,s0.height),t.disable(t.DEPTH_TEST),t.disable(t.BLEND);const C=wa?h2(ur,zc):!1;if(t.useProgram(X0),t.activeTexture(t.TEXTURE2),t.bindTexture(t.TEXTURE_2D,C?wa.tex[3]:hc),q0){const n=[kc===0?1:0,kc===1?1:0,kc===2?1:0];for(let p=0;p<3;p++)be[p]+=(n[p]-be[p])*Math.min(1,zc*1.4),n[p]===0&&be[p]<1e-5&&(be[p]=0)}t.uniform3f(Yt.grade,be[0],be[1],be[2]),t.uniform1f(Yt.dpr,s0.width/Math.max(1,g)),t.uniform1f(Yt.analog,xs),t.uniform1f(Yt.droste,qn),t.uniform1f(Yt.cine,ri),t.uniform3f(Yt.beat,_n,cs,ca),t.uniform1f(Yt.dark,as),t.uniform1f(j2,So?1:0);{const n=s0.width/Math.max(1,g);n0&&Bn&&li&&!na?t.uniform4f(rf,1-m,(g<y?x0.outRP:x0.outRL)*n*1,x0.outW,x0.halo):t.uniform4f(rf,n0?na*(1-m):0,(g<y?st.outRP:st.outRL)*n,st.outW,ol?.75:0),fe&&t.uniform1f(Nu,n0&&Bn&&li&&!na?1:0)}t.uniform1f(Yt.glare,Xn?0:na&&ol?Ec*(ca===9?0:st.glare):Ec);{const n=s0.width/Math.max(1,g);t.uniform4f(Yt.car,Xn?1:0,ms,R1,0),t.uniform4f(Yt.carL,vs*n,(y-hs)*n,ct.bgR*Math.max(g,y)*n,ct.bgK),t.uniform4f(Yt.carW,w1*n,(y-E1)*n,mi*n,Xn&&mi>=0?1:0)}{const n=s0.width/Math.max(1,g);t.uniform3f(Yt.sunG,Zo*n,(y-qa)*n,Xl)}t.uniform1f(Yt.inv,(Fn>0||On>0)&&m<=0?1:0),t.uniform1f(Yt.lpn,m*m*(3-2*m)),Fn>0&&Fn--,t.uniform1f(Yt.boost,C&&ur>=72?0:Cn*(1-m)),Cn*=Math.exp(-zc/(ri>.5?.11:.25)),t.uniform1f(Yt.time,Q),t.uniform2f(Yt.res,s0.width,s0.height);{const n=s0.width/Math.max(1,g),p=n0?Bn&&li&&!na?1-m:na*(1-m):0,b=Xn?0:na&&ol?Ec*(ca===9?0:st.glare):Ec,A=be[0]+be[1]+be[2]>.001&&be[1]+be[2]>0&&!So,X=Math.ceil((Math.max(s0.height*.016,12.6*Math.max(n,1),Math.max(x0.outRP,x0.outRL,st.outRP,st.outRL)*n)+2)/8),G=Xi&&X<=8&&(p>.001||b>.001||A);G&&Ic&&(t.useProgram(Ya),t.bindFramebuffer(t.FRAMEBUFFER,lr[0]),t.viewport(0,0,sr,fr),t.uniform2i(Ic.rSz,s0.width,s0.height),t.drawArrays(t.TRIANGLE_STRIP,0,4),t.useProgram(Qa),t.uniform2i(Ic.dSz,sr,fr),t.activeTexture(t.TEXTURE24),t.bindFramebuffer(t.FRAMEBUFFER,lr[1]),t.bindTexture(t.TEXTURE_2D,Vc[0]),t.uniform3i(Ic.dDir,1,0,X),t.drawArrays(t.TRIANGLE_STRIP,0,4),t.bindFramebuffer(t.FRAMEBUFFER,lr[0]),t.bindTexture(t.TEXTURE_2D,Vc[1]),t.uniform3i(Ic.dDir,0,1,X),t.drawArrays(t.TRIANGLE_STRIP,0,4),t.bindTexture(t.TEXTURE_2D,Vc[0]),t.activeTexture(t.TEXTURE2),t.bindFramebuffer(t.FRAMEBUFFER,null),t.viewport(0,0,s0.width,s0.height),t.useProgram(X0)),t.uniform2f(Su,G?1:0,Lu?1:0),Ta[0]=G?1:0,Ta[1]=X,Ta[2]=p,Ta[3]=b,Ta[4]=A?1:0,Ta[5]=(.75*be[1]+.7*be[2])*(So?.3:1)}if(t.drawArrays(t.TRIANGLE_STRIP,0,4),C&&(t.activeTexture(t.TEXTURE2),t.bindTexture(t.TEXTURE_2D,hc)),vr&&n0&&Q2(ur),te&&La&&Nt){if(Mf!==g||Af!==y){Mf=g,Af=y;const p=document.querySelector(".site-bar"),b=l0.getBoundingClientRect();lc=p&&getComputedStyle(p).display!=="none"?Math.max(0,Math.min(y*.2,p.getBoundingClientRect().bottom-b.top)):0,gl=le&&!Ss?tu():0,Nt.resize(g,Math.max(1,y-lc-gl),Math.min(window.devicePixelRatio||1,2))}const n=(p,b)=>{t.activeTexture(p),t.bindTexture(t.TEXTURE_2D,b),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,Nt.canvas),t.activeTexture(t.TEXTURE2)};if(n0){const p=Te(It)[0];let b=0;for(const A of Lf)p>=A&&b++;b%=Lf.length,pl?xl!==b&&(xl>=0&&Mr&&(Nt.tick(performance.now()),n(t.TEXTURE18,Sr),sc=1e-4,Lr=b),Nt.swap(pl(b)),xl=b):yl>=0&&b!==yl&&Mr&&Nt.touched()&&(Nt.tick(performance.now()),n(t.TEXTURE18,Sr),Nt.reset(),sc=1e-4,Lr=b),yl=b}if(Nt.tick(performance.now())&&(n(t.TEXTURE17,Tl),Mr=!0),sc<1&&(sc=Math.min(1,sc+zc/$u[Lr])),Ar+=((m>0?0:1)-Ar)*Math.min(1,zc*(m>0?12:2.5)),Mr&&Ar>.004){const p=s0.width/Math.max(1,g);t.useProgram(te),t.uniform4f(La.rect,0,lc*p,s0.width,Math.max(1,(y-lc-gl)*p)),t.uniform2f(La.res,s0.width,s0.height),t.uniform1f(La.k,Ar),t.uniform3f(La.ab,sc,as,p),t.uniform1i(La.law,Lr),t.uniform1f(La.weave,Pf?1:0),t.enable(t.BLEND),t.blendFunc(t.ONE_MINUS_DST_COLOR,t.ONE_MINUS_SRC_COLOR),t.drawArrays(t.TRIANGLE_STRIP,0,4),t.blendFunc(t.ONE,t.ONE_MINUS_SRC_ALPHA),t.disable(t.BLEND)}}if(t.useProgram(Lt),Di){const n=Di;Di=null,n(s0)}}let Di=null;return window.__morphShot=e=>{Di=e},Nr(!0),qc(),js=requestAnimationFrame(mu),window.__morph={sfx:_e,e3:Ha>=2?Go:_0,sp:Ft,spLast:ho,bk:G0,bkLast:fn,rot4:no,rv4:Yo,plan(e=40){return gc(e),oe.slice(0,e).map((o,a)=>`${Ua[a]}:${o}:${Wo[a].toFixed(2)}`)},seq(e,o="A",a=1,c=-1){oe.length=Ua.length=Wo.length=xc.length=0,oe.push(...e);for(let r=0;r<e.length;r++)Ua.push(o),Wo.push(a),xc.push(c>=0?c:r%4);pi()},phase(e){jt=e,pi()},freeze(e){Ns=e},dev(e,o=!0){It=e,Yf=o},get devT(){return Te(It)},get dbg(){return{post:Ta.slice(),chlB:Tt,chlX:Xe,drawing:A0,chlHold:zi,chlR:Vl,carM:qe,carA:wt?.idx??-1,carB:ne?.idx??-1,objEx:In,drawT:Q-Vn,tune:Ge,subs:Ct.map(e=>e.idx)}},auto(e){_1=e,e||(go=!1,ye=A0)},draw(e){dc(e[0][0],e[0][1]);for(const[o,a]of e)Vr(o,a);ye=!1},more(e){ye=!0;for(const[o,a]of e)Vr(o,a);ye=!1},focus(e){Xr=e},glp:Mo,kpp:bt,k4:Ao,k5:Ue,k3:Fe,rgp:x0,typ:L0,clp:st,carp:ct,get state(){return{phase:jt,K:et,focus:Xr,trail:ql,solid:yn,sFrom:Qt,sTo:ae,analog:xs,seq:oe.slice(0,12),openOn:Oe,openX:sa,openWk:bi,now:Q}}},()=>{ue=!0,Nt?.dispose(),cancelAnimationFrame(js),le&&(l0.removeEventListener("touchstart",Z1),l0.removeEventListener("touchstart",iu),l0.removeEventListener("touchmove",lu),l0.removeEventListener("touchend",su),window.removeEventListener("touchstart",fu),window.removeEventListener("touchend",Si),window.removeEventListener("touchcancel",Si),l0.removeEventListener("touchmove",$1),l0.removeEventListener("touchend",Ai),l0.removeEventListener("touchcancel",Ai),window.removeEventListener("load",vu),l0.classList.remove("lp-covered"));for(const e of Kn)e.style.mixBlendMode="",e.style.transform="",e.style.transition="";ra.remove(),l0.removeEventListener("pointerdown",X1),l0.removeEventListener("pointermove",G1),l0.removeEventListener("pointerup",Ba),l0.removeEventListener("pointercancel",Ba),l0.removeEventListener("pointerleave",W1),window.removeEventListener("resize",uu),xi.remove(),po.remove(),Jn.remove(),delete document.documentElement.dataset.sec;for(const e of yi)e.style.transform="";me.remove(),_e.dispose(),Vs?.el.remove(),t.getExtension("WEBGL_lose_context")?.loseContext()}}export{Fv as m};
