import{m as Fe}from"./sfx.CkqvkYbP.js";const ze=window.matchMedia("(pointer: coarse)").matches;let P=ze?36100:260*260;const T=28,Ie=`#version 300 es
precision highp float;
precision highp int;
layout(location=0) in vec2 aQ;
uniform sampler2D uImg;   // いまの作品
uniform sampler2D uPrev;  // ひとつ前の作品(漂っている粒の色を、なめらかに切り替えるため)
uniform sampler2D uDepth; // r: 奥行き / g: 背景の奥行き(被写体の所を埋めたもの) / b: 被写体の切り抜き
uniform sampler2D uBg;    // 背景(被写体の所を埋めたもの)
uniform vec2 uView;
uniform vec2 uGrid;       // 1層ぶんの格子の数(横, 縦)
uniform vec4 uRect;       // 作品を置く所(中心x, 中心y, 幅, 高さ)
uniform float uT, uForm, uBurst, uTens, uColMix, uZoom, uDepthAmt, uFlat;
uniform vec2 uRot;        // 視点の回り込み(横, 縦)
uniform vec2 uStyle;      // 組み上がり方, ほどけ方
uniform vec4 uTrail[${T}]; // なぞった跡(x, y, 動きx, 動きy)
uniform float uTrailW[${T}];
out vec3 vCol;
out vec2 vQ;
out float vRest;
float hsh(uint n){ n = (n << 13U) ^ n; n = n * (n * n * 15731U + 789221U) + 1376312589U; return float(n & 0x7fffffffU) / 2147483647.0; }
void main(){
  int gw = int(uGrid.x); int gh = int(uGrid.y);
  int per = gw * gh;
  int i = gl_InstanceID;
  int layer = i / per;            // 0: 背景(平面の作品では、作品そのもの) / 1: 被写体
  int j = i - layer * per;
  int gx = j - (j / gw) * gw; int gy = j / gw;
  vec2 uv = (vec2(float(gx), float(gy)) + 0.5) / uGrid;
  vec4 dm = textureLod(uDepth, uv, 0.0);
  bool fg = layer == 1;
  // 平面の作品は1層だけ。空間の作品の被写体の層は、切り抜きの中だけ。
  if (fg && (uFlat > 0.5 || dm.b < 0.5)) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float h1 = hsh(uint(i)); float h2 = hsh(uint(i) + 7919U); float h3 = hsh(uint(i) * 3U + 17U);
  vec3 col = fg || uFlat > 0.5 ? textureLod(uImg, uv, 0.0).rgb : textureLod(uBg, uv, 0.0).rgb;
  vec3 pcol = textureLod(uPrev, uv, 0.0).rgb;
  float W = uRect.z; float H = uRect.w;
  vec3 rest; float d; float shade = 1.0;
  if (uFlat > 0.5) {
    // 平面の作品: 紙の帯として、ゆるく波打つ(奥行きは足さない)。
    float ph = uv.x * 3.4 + uT * 0.35;
    float z = sin(ph) * W * 0.16 + (uv.y - 0.5) * sin(ph * 0.5 + 1.3) * W * 0.12;
    float slope = cos(ph) * 0.16 * 3.4;
    rest = vec3(uRect.x + (uv.x - 0.5) * W, uRect.y + (uv.y - 0.5) * H, z);
    shade = 0.8 + 0.2 * (1.0 - abs(slope)) + 0.08 * slope;
    d = 0.5 + z / W;
  } else {
    d = fg ? dm.r : dm.g;
    rest = vec3(uRect.x + (uv.x - 0.5) * W, uRect.y + (uv.y - 0.5) * H, (d - 0.45) * uDepthAmt + (fg ? uDepthAmt * 0.06 : -uDepthAmt * 0.04));
    shade = 0.74 + 0.36 * d;
  }

  // ほどけた粒は、画面を大きく巡る1本の帯になって流れる。帯の上には、作品の像が長く引き伸ばされて乗る。
  float R = min(max(uView.x, uView.y) * 0.62, min(uView.x, uView.y) * 1.25);
  float sl = fract(uv.x * 0.34 + float(layer) * 0.5 + uT * 0.03 + (h3 - 0.5) * 0.004);
  float an = sl * 6.2832;
  vec3 c0 = vec3(cos(an) * 0.62 + 0.16 * sin(2.0 * an + uT * 0.21), 0.30 * sin(1.5 * an + uT * 0.17), sin(an) * 0.55) * R;
  float an2 = an + 0.01;
  vec3 c1 = vec3(cos(an2) * 0.62 + 0.16 * sin(2.0 * an2 + uT * 0.21), 0.30 * sin(1.5 * an2 + uT * 0.17), sin(an2) * 0.55) * R;
  vec3 tg = normalize(c1 - c0);
  vec3 nb = normalize(cross(tg, vec3(0.0, 1.0, 0.0)) + vec3(0.0, 0.0, 1e-4));
  vec3 bn = cross(nb, tg);
  float tw = an * 2.0 + uT * 0.35;
  float wv = (uv.y - 0.5) * R * 0.3;
  vec3 cloud = c0 + (nb * cos(tw) + bn * sin(tw)) * wv + (vec3(h3, h1, h2) - 0.5) * R * 0.006;
  float ribShade = 0.7 + 0.3 * abs(cos(tw));   // 帯のねじれで、明るさが変わる
  cloud.xy += uView * 0.5;

  // 組み上がり方: 0 手前から / 1 左から掃く / 2 中心から / 3 下から積む
  float fd = uStyle.x < 0.5 ? 1.0 - d : uStyle.x < 1.5 ? uv.x : uStyle.x < 2.5 ? length(uv - 0.5) * 1.4 : 1.0 - uv.y;
  // ほどけ方: 0 外から / 1 上の行から剥がれる / 2 奥から / 3 右から掃く
  float bd = uStyle.y < 0.5 ? 1.0 - length(uv - 0.5) * 1.4 : uStyle.y < 1.5 ? uv.y : uStyle.y < 2.5 ? d : 1.0 - uv.x;
  if (fg) { fd *= 0.6; bd = bd * 0.6 + 0.4; }   // 被写体は先に立ち、最後にほどける
  const float S = 0.85;
  float fl = clamp(uForm * (1.0 + S) - S * (0.8 * fd + 0.2 * h1), 0.0, 1.0);
  float bl = clamp(uBurst * (1.0 + S) - S * (0.8 * bd + 0.2 * h2), 0.0, 1.0);
  fl = 1.0 - pow(1.0 - fl, 3.0);
  bl = bl * bl * (3.0 - 2.0 * bl);
  float a = fl * (1.0 - bl);

  // 溜め: 震えて、少し縮む。
  vec3 p = rest;
  p.xy += (vec2(sin(uT * 47.0 + h1 * 40.0), cos(uT * 53.0 + h2 * 40.0)) * 1.8 + (uRect.xy - p.xy) * 0.035) * uTens;
  p.z += uTens * uDepthAmt * 0.25 * (h3 - 0.3);

  // なぞった所: 指の向きに押し流され、浮き上がる。時間とともに戻る。
  vec3 disp = vec3(0.0);
  float rad = W * 0.09 + 26.0;
  for (int k = 0; k < ${T}; k++) {
    float w = uTrailW[k];
    if (w <= 0.001) continue;
    vec2 dd = rest.xy - uTrail[k].xy;
    float g = exp(-dot(dd, dd) / (rad * rad)) * w;
    disp.xy += uTrail[k].zw * g * 0.55 + normalize(dd + 0.001) * g * 6.0;
    disp.z += g * uDepthAmt * 0.9;
  }
  float dl = length(disp.xy);
  disp.xy *= min(1.0, W * 0.35 / max(dl, 1e-3));
  disp.z = min(disp.z, uDepthAmt * 0.8);
  p += disp * (0.6 + 0.8 * h3);

  // 帯から作品へ(と、その逆)。途中は少し ふくらんで飛ぶ。
  float arc = sin(3.14159 * a);
  vec3 bulge = vec3(h1 - 0.5, h2 - 0.5, h3 - 0.2) * vec3(W, H, uDepthAmt * 6.0) * 0.35 * arc;
  vec3 pos = mix(cloud, p, a) + bulge * (1.0 - a);

  // 視点: 作品の中心のまわりに回り込み、寄る。
  vec3 c = vec3(uView * 0.5, 0.0);
  vec3 q = pos - c;
  float cy = cos(uRot.x); float sy = sin(uRot.x);
  q = vec3(cy * q.x + sy * q.z, q.y, -sy * q.x + cy * q.z);
  float cx = cos(uRot.y); float sx = sin(uRot.y);
  q = vec3(q.x, cx * q.y - sx * q.z, sx * q.y + cx * q.z);
  q *= uZoom;
  const float F = 1600.0;
  float s = F / max(F - q.z, 60.0);
  vec2 sp = c.xy + q.xy * s;

  // 大きさ: 立っている時は、となりと重なって1枚に見える。帯の上では、少し隙間のある網点になる。
  float spacing = W / uGrid.x;
  float ribSize = R * 0.3 / uGrid.y * 0.75;
  float size = mix(ribSize * mix(0.8, 1.15, h2), spacing * 0.8, a) * s * uZoom;
  size *= 1.0 + min(length(disp.xy) / (rad * 3.0), 0.5);
  vec2 corner = sp + aQ * size;
  gl_Position = vec4(corner.x / uView.x * 2.0 - 1.0, 1.0 - corner.y / uView.y * 2.0, clamp(-q.z / 4000.0, -0.99, 0.99), 1.0);

  vec3 cc = mix(pcol, col, uColMix);
  vCol = mix(cc * ribShade * (h1 > 0.985 ? 1.6 : 1.0), col * shade, a);
  vQ = aQ;
  vRest = a;
}`,Pe=`#version 300 es
precision highp float;
in vec3 vCol; in vec2 vQ; in float vRest;
out vec4 o;
void main(){
  float r2 = dot(vQ, vQ);
  if (r2 > 1.0) discard;
  // 立っている時は、ほとんど平ら(写真として見せる)。帯の上では、丸い網点に見えるよう ふちを落とす。
  float edge = mix(1.0 - 0.55 * r2, 1.0 - 0.12 * r2, vRest);
  o = vec4(vCol * edge, 1.0);
}`;function Be(r){const _=r.querySelector("[data-canvas]"),e=_.getContext("webgl2",{antialias:!0,alpha:!1,powerPreference:"high-performance"});if(!e)return()=>{};const u=[...r.querySelectorAll("a[data-work]")].map(t=>({title:t.textContent?.trim()||"",href:t.href,src:t.dataset.src||"",depth:t.dataset.depth||"",bg:t.dataset.bg||"",flat:t.dataset.flat!==void 0,aspect:1,ready:!1}));if(!u.length)return()=>{};const y=e.createProgram();for(const[t,n]of[[e.VERTEX_SHADER,Ie],[e.FRAGMENT_SHADER,Pe]]){const o=e.createShader(t);e.shaderSource(o,n),e.compileShader(o),e.getShaderParameter(o,e.COMPILE_STATUS)||console.error("splat shader",e.getShaderInfoLog(o)),e.attachShader(y,o)}if(e.linkProgram(y),!e.getProgramParameter(y,e.LINK_STATUS))return console.error("splat link",e.getProgramInfoLog(y)),()=>{};e.useProgram(y);const a=t=>e.getUniformLocation(y,t),d={view:a("uView"),grid:a("uGrid"),rect:a("uRect"),t:a("uT"),form:a("uForm"),burst:a("uBurst"),tens:a("uTens"),colMix:a("uColMix"),flat:a("uFlat"),zoom:a("uZoom"),depthAmt:a("uDepthAmt"),rot:a("uRot"),style:a("uStyle"),trail:a("uTrail"),trailW:a("uTrailW")};e.uniform1i(a("uImg"),0),e.uniform1i(a("uPrev"),1),e.uniform1i(a("uDepth"),2),e.uniform1i(a("uBg"),4);const Re=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,Re),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0),e.enable(e.DEPTH_TEST),e.depthFunc(e.LEQUAL),e.clearColor(0,0,0,1);const B=(t,n)=>{const o=e.createTexture();e.bindTexture(e.TEXTURE_2D,o),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,t);const s=n?e.LINEAR:e.NEAREST;return e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,s),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,s),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),o},C=B(new ImageData(new Uint8ClampedArray([12,12,12,255]),1,1),!1);let se=!1;const q=new Set;function b(t){const n=u[t];if(n.ready||q.has(t))return;q.add(t);const o=new Image,s=new Image,l=new Image;o.decoding=s.decoding=l.decoding="async";let m=0;const x=()=>{++m<3||se||(e.activeTexture(e.TEXTURE3),n.img=B(o,!0),n.dep=B(s,!0),n.bgt=B(l,!0),n.aspect=o.naturalWidth/o.naturalHeight,n.ready=!0,q.delete(t))};o.onload=s.onload=l.onload=x,o.onerror=s.onerror=l.onerror=()=>q.delete(t),o.src=n.src,s.src=n.depth,l.src=n.bg}let v=0,g=0;function Y(){v=r.clientWidth,g=r.clientHeight;const t=Math.min(window.devicePixelRatio||1,2,Math.sqrt(66e5/(v*g)));_.width=Math.round(v*t),_.height=Math.round(g*t),e.viewport(0,0,_.width,_.height)}let f=0,$=-1,c="form",i=0,S=4.5,D=[0,0],E=0,U=1,j=1,L=1;const p={form:1.7,tens:.45,burst:1.5,gap:.45},Z=t=>t[Math.floor(Math.random()*t.length)];function w(t){c=t,i=0,t==="form"&&(D=[Z([0,1,2,3]),Z([0,1,2,3])],S=Z([3.2,4.6,6.8]),L=Math.random()<.5?-1:1,K(!1),h.pon(.2+.6*Math.random())),t==="hold"&&K(!0),t==="tens"&&K(!1),t==="burst"&&h.pluck(Math.floor(Math.random()*10)),t==="gap"&&($=f,f=(f+1)%u.length,U=0,b((f+1)%u.length))}const h=Fe(),X=(t,n)=>{const o=document.createElement(t);return o.style.cssText=n,o},le="position:absolute;z-index:3;box-sizing:border-box;border:1px solid var(--fg);background:#000;color:var(--fg);font:inherit;",ce="bottom:calc(1.1rem + env(safe-area-inset-bottom));",R=X("a",`${le}left:var(--pad);${ce}max-width:min(calc(100vw - var(--pad)*2 - 7rem),26rem);padding:.6rem .75rem .65rem;text-decoration:none;opacity:0;transition:opacity .4s;pointer-events:none;`),ue=X("span","display:block;font-size:.9rem;line-height:1.4;"),fe=X("span","display:block;margin-top:.2rem;font-size:.66rem;letter-spacing:.06em;color:var(--muted);");fe.textContent="Open",R.append(ue,fe);const M=X("button",`${le}right:var(--pad);${ce}padding:.5rem .7rem;font-size:.66rem;letter-spacing:.08em;cursor:pointer;border-radius:0;`);M.type="button";const de=()=>{M.textContent=h.on?"Sound on":"Sound off",M.setAttribute("aria-pressed",String(h.on))};de(),M.addEventListener("click",()=>{h.set(!h.on),de(),h.on&&h.click()}),r.append(R,M);function K(t){t&&(ue.textContent=u[f].title,R.href=u[f].href),R.style.opacity=t?"1":"0",R.style.pointerEvents=t?"auto":"none"}const F=new Float32Array(T*4),me=new Float32Array(T),J=new Float32Array(T).fill(99);let Me=0,ee=!1,W=0,k=0,te=0,he=.5,pe=.5;const Ae=t=>t instanceof Element&&!!t.closest("a,button");function ve(t,n,o,s){const l=Me++%T;F[l*4]=t,F[l*4+1]=n;const m=Math.hypot(o,s),x=Math.min(m,2400)/(m||1);F[l*4+2]=o*x*.06,F[l*4+3]=s*x*.06,J[l]=0,E+=Math.min(m,2400)*12e-5}function ge(t){if(Ae(t.target)||t.pointerType==="mouse"&&t.button!==0)return;const n=r.getBoundingClientRect();ee=!0,W=t.clientX-n.left,k=t.clientY-n.top,te=performance.now();try{r.setPointerCapture(t.pointerId)}catch{}t.preventDefault()}function xe(t){const n=r.getBoundingClientRect(),o=t.clientX-n.left,s=t.clientY-n.top;if(he=o/v,pe=s/g,!ee)return;const l=performance.now(),m=Math.max(8,l-te)/1e3;Math.hypot(o-W,s-k)<6||(ve(o,s,(o-W)/m,(s-k)/m),h.climb(Math.min(1,E)),W=o,k=s,te=l)}function G(){ee=!1}r.addEventListener("pointerdown",ge),r.addEventListener("pointermove",xe),r.addEventListener("pointerup",G),r.addEventListener("pointercancel",G),window.addEventListener("resize",Y);let ne=0,oe=performance.now();const _e=oe;let Te=0,H=0,re=0,ae=0;const V=t=>t*t*(3-2*t);function ye(t){ne=requestAnimationFrame(ye);const n=Math.min(.05,Math.max(.001,(t-oe)/1e3));oe=t;const o=(t-_e)/1e3;if(!u[f].ready&&(b(f),c==="form"&&i===0)){e.clear(e.COLOR_BUFFER_BIT|e.DEPTH_BUFFER_BIT);return}i+=n,E=Math.max(0,E-n*.18);let l=1,m=0,x=0;c==="form"?(l=Math.min(1,i/p.form),i>=p.form&&w("hold")):c==="hold"?(i>=S||E>1.2&&i>1.2)&&u[(f+1)%u.length].ready&&(E=0,w("tens")):c==="tens"?(x=V(Math.min(1,i/p.tens)),i>=p.tens&&w("burst")):c==="burst"?(m=Math.min(1,i/p.burst),i>=p.burst&&w("gap")):(l=0,i>=p.gap&&u[f].ready&&w("form")),(c==="gap"||c==="form")&&(U=Math.min(1,U+n/.9));const Se=(c==="hold"?L*(-.42+.84*V(Math.min(1,i/S))):c==="tens"?L*.42:c==="form"?-L*.42*(1-V(Math.min(1,i/p.form)))-L*.42*V(Math.min(1,i/p.form))*0:0)+.06*Math.sin(o*.13)+(he-.5)*.3,De=.12*Math.sin(o*.11+1)+(pe-.5)*.2;re+=(Se-re)*(1-Math.exp(-n/.6)),ae+=(De-ae)*(1-Math.exp(-n/.6));const Ue=c==="hold"?1+.05*Math.min(1,i/S):c==="tens"?1.06:c==="burst"?.94:1;j+=(Ue-j)*(1-Math.exp(-n/(c==="burst"?.25:1.2)));for(let I=0;I<T;I++)J[I]+=n,me[I]=Math.max(0,1-J[I]/1.3)**2;const A=u[f],O=A.aspect,Le=v*(v>g?.7:.86),Ee=g*.7;let N=Le,z=N/O;z>Ee&&(z=Ee,N=z*O);const Q=Math.max(8,Math.round(Math.sqrt(P*O))),we=Math.min(Math.floor(P/Q),Math.round(Q/O));e.useProgram(y),e.uniform2f(d.view,v,g),e.uniform2f(d.grid,Q,we),e.uniform4f(d.rect,v/2,g/2,N,z),e.uniform1f(d.t,o),e.uniform1f(d.form,l),e.uniform1f(d.burst,m),e.uniform1f(d.tens,x),e.uniform1f(d.colMix,U),e.uniform1f(d.flat,A.flat?1:0),e.uniform1f(d.zoom,j),e.uniform1f(d.depthAmt,Math.min(N,z)*.6),e.uniform2f(d.rot,re,ae),e.uniform2f(d.style,D[0],D[1]),e.uniform4fv(d.trail,F),e.uniform1fv(d.trailW,me),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,A.img||C),e.activeTexture(e.TEXTURE1),e.bindTexture(e.TEXTURE_2D,$>=0&&u[$].img||A.img||C),e.activeTexture(e.TEXTURE2),e.bindTexture(e.TEXTURE_2D,A.dep||C),e.activeTexture(e.TEXTURE4),e.bindTexture(e.TEXTURE_2D,A.bgt||C),e.clear(e.COLOR_BUFFER_BIT|e.DEPTH_BUFFER_BIT),e.drawArraysInstanced(e.TRIANGLE_STRIP,0,4,Q*we*2),o>1.5&&o<4.5?(Te+=n,H++):o>=4.5&&H>0&&(Te/H>.026&&!window.__splatKeep&&(P=Math.round(P*.55)),H=-1e9)}return Y(),b(0),b(1),w("form"),ne=requestAnimationFrame(ye),window.__splat={at(t,n,o){c=t,i=n,o&&(D=o),t==="hold"&&(S=999),(t==="gap"||t==="form")&&(U=1)},goId(t){const n=u.findIndex(o=>o.src.includes(t));n>=0&&(f=n,b(n))},go(t){f=t%u.length,b(f),w("form")},draw(t){for(let n=1;n<t.length;n++)ve(t[n][0],t[n][1],(t[n][0]-t[n-1][0])*60,(t[n][1]-t[n-1][1])*60)},get state(){return{cur:f,phase:c,pt:i,style:D,energy:E,N:P,flat:u[f].flat,ready:u.map(t=>t.ready).filter(Boolean).length}}},()=>{se=!0,cancelAnimationFrame(ne),r.removeEventListener("pointerdown",ge),r.removeEventListener("pointermove",xe),r.removeEventListener("pointerup",G),r.removeEventListener("pointercancel",G),window.removeEventListener("resize",Y),R.remove(),M.remove(),h.dispose(),e.getExtension("WEBGL_lose_context")?.loseContext()}}let ie;const be=()=>{ie?.(),ie=void 0,document.documentElement.classList.remove("splat-on")};document.addEventListener("astro:page-load",()=>{be();const r=document.querySelector("[data-splat-root]");!r||window.matchMedia("(prefers-reduced-motion: reduce)").matches||document.createElement("canvas").getContext("webgl2")&&(document.documentElement.classList.add("splat-on"),r.classList.add("is-live"),ie=Be(r))});document.addEventListener("astro:before-swap",be);
