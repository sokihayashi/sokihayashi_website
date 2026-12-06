import{V as F,W as un,P as hn,S as bs,p as j,i as Ms,a as ks,C as Et,R as Ss,I as fn,c as E,f as ee,l as Mt,t as dn,M as kt,r as mn,G as vn,B as Se,b as As,O as pn,F as gn,o as Ae,v as xn,m as yn,w as wn,Q as Ts,x as zs,y as bn,z as Mn,s as kn,E as Sn,J as An,K as Tn}from"./three.module.DIYsmzfB.js";const Rs=40,se=1/Math.tan(Rs/2*Math.PI/180),pt=.8,ne=2.6,Te=.22,Bt=28*Math.PI/180,ut={x:Math.sin(Bt),y:-Math.cos(Bt)},oe=new F(-.35,.55,.76).normalize(),St=["red","camera01","mbp","television02","vr50","vintagevideocamera","a7m4","classiclaptop","genelec","filmstripprojector8mm","panton","plasticmonoblocchair01","eames"],Z=4e4,q=(g,W=0,A=1)=>g<W?W:g>A?A:g,$=(g,W,A)=>{const X=q((A-g)/(W-g));return X*X*(3-2*X)},gt=g=>g<.5?4*g*g*g:1-Math.pow(-2*g+2,3)/2,At=(g,W,A)=>g+(W-g)*A;function rt(g){let W=g>>>0;return()=>{W=W+1831565813>>>0;let A=W;return A=Math.imul(A^A>>>15,A|1),A^=A+Math.imul(A^A>>>7,A|61),((A^A>>>14)>>>0)/4294967296}}const ze=`
vec3 seeThrough(sampler2D s, vec2 uv, vec2 off) {
  return vec3(texture2D(s, uv + off).r, texture2D(s, uv + off * 1.22).g, texture2D(s, uv + off * 1.46).b);
}
`,ae=(g,W=!1)=>({xs:[],ys:[],ss:[],bs:[],len:0,w:g,crack:W,t0:0,dur:0,heal:1}),Fs=g=>Math.pow(Math.max(0,Math.sin(Math.PI*q(g))),.5);function zn(g,W){const A=g.querySelector("[data-canvas]"),X=g.querySelector("[data-edge]"),ht=document.querySelector("[data-land]"),re=g.dataset.base||"",xt=new URLSearchParams(location.search),b=new un({canvas:A,antialias:!0,powerPreference:"high-performance"}),H=Math.min(window.devicePixelRatio||1,2);b.setPixelRatio(H),b.setClearColor(0,1);let Q=g.clientWidth||innerWidth,J=g.clientHeight||innerHeight;b.setSize(Q,J,!1);const Re=Q/J,Ut=2*Re,Nt=2,ie=Ut*1.5+.3,le=Nt*1.35,B=new hn(Rs,Re,.01,60),it=new bs,It=new j(Q*H,J*H),Tt=new Ms(Math.round(Q*H*.75),Math.round(J*H*.75),{depthBuffer:!0});let p=0,ce=!1,Pe=!xt.has("noauto"),ue=performance.now();const tt=[...g.querySelectorAll("[data-pic]")].map(t=>{const e=new Image;return e.decoding="async",e.src=t.dataset.pic,{img:e,r:parseFloat(t.dataset.r||"1.5")}}),We=Promise.all(tt.map(t=>t.img.decode().catch(()=>{}))),Ce=new ks(new Uint8Array([0,0,0,0]),1,1);Ce.needsUpdate=!0;const yt=document.createElement("canvas");yt.width=1200,yt.height=Math.round(1200*le/ie);const he=new Et(yt);he.anisotropy=4;const De=(t=yt,e=he,o=7,s=150,n=120)=>{const r=t.getContext("2d"),i=t.width,l=t.height;r.clearRect(0,0,i,l);const a=rt(o),c=tt.filter(f=>f.img.naturalWidth>0).sort(()=>a()-.5);if(!c.length)return;const u=4;let v=0,h=0;for(;v<l;){const f=Math.round(s+a()*n);let d=-Math.round(a()*120);for(;d<i;){const m=c[h++%c.length],x=Math.round(f*Math.min(1.8,Math.max(.7,m.r)));Le(r,m.img,d,v,x-u,f-u),d+=x}v+=f}e.needsUpdate=!0},Le=(t,e,o,s,n,r)=>{const i=e.naturalWidth,l=e.naturalHeight;if(!i||!l)return;const a=Math.max(n/i,r/l),c=n/a,u=r/a;t.drawImage(e,(i-c)/2,(l-u)/2,c,u,o,s,n,r)},qt=document.createElement("canvas");qt.width=qt.height=256;{const t=qt.getContext("2d"),e=t.createImageData(256,256),o=rt(3);for(let s=0;s<256*256;s++){const n=70+o()*22;e.data[s*4]=n,e.data[s*4+1]=n*.96,e.data[s*4+2]=n*.9,e.data[s*4+3]=255}t.putImageData(e,0,0),t.globalAlpha=.12;for(let s=0;s<160;s++){t.strokeStyle=o()<.5?"#000":"#fff",t.beginPath();const n=o()*256,r=o()*256;t.moveTo(n,r),t.lineTo(n+(o()-.5)*40,r+(o()-.5)*10),t.stroke()}}const Vt=new Et(qt);Vt.wrapS=Vt.wrapT=Ss;const zt=new Uint8Array(256),fe=new ks(zt,64,1),Ws=()=>{const t=document.createElement("canvas");t.width=t.height=1;const e=t.getContext("2d",{willReadFrequently:!0});tt.forEach(n=>{if(!n.img.naturalWidth)return;e.drawImage(n.img,0,0,1,1);const r=e.getImageData(0,0,1,1).data;n.col=[r[0],r[1],r[2]]});const o=tt.filter(n=>n.col).map(n=>n.col),s=rt(11);for(let n=0;n<64;n++){const r=n%3===2,i=o.length?o[Math.floor(s()*o.length)]:[200,200,200],l=r?.12:1.15;zt[n*4]=Math.min(255,i[0]*l),zt[n*4+1]=Math.min(255,i[1]*l),zt[n*4+2]=Math.min(255,i[2]*l),zt[n*4+3]=255}fe.needsUpdate=!0},Cs=t=>{const e=tt[(t%tt.length+tt.length)%tt.length];return e.tex||(e.tex=new Tn(e.img),e.tex.wrapS=Ss,e.tex.needsUpdate=e.img.naturalWidth>0),e.tex},Ft=document.createElement("canvas"),Ge=new Et(Ft),Rt=document.createElement("canvas"),Ee=new Et(Rt),Ht=()=>{Ft.width=Math.round(Q*H),Ft.height=Math.round(J*H),Rt.width=Math.round(Q),Rt.height=Math.round(J);const t=Ft.getContext("2d"),e=Rt.getContext("2d");t.setTransform(H,0,0,H,0,0);const o=getComputedStyle(document.body).backgroundColor||"#000";t.fillStyle=o,t.fillRect(0,0,Q,J),e.fillStyle="#060606",e.fillRect(0,0,Q,J);const s=i=>i.bottom>0&&i.top<J&&i.right>0&&i.left<Q&&i.width>0&&i.height>0;ht.querySelectorAll("*").forEach(i=>{const l=i.getBoundingClientRect();if(!s(l))return;const a=getComputedStyle(i),c=parseFloat(a.borderTopLeftRadius)||0,u=a.backgroundColor;u&&u!=="transparent"&&!u.startsWith("rgba(0, 0, 0, 0)")&&(t.fillStyle=u,t.beginPath(),t.roundRect(l.left,l.top,l.width,l.height,c),t.fill());const v=parseFloat(a.borderTopWidth)||0;if(v>0&&a.borderTopStyle!=="none"&&(t.strokeStyle=a.borderTopColor,t.lineWidth=v,t.beginPath(),t.roundRect(l.left+v/2,l.top+v/2,l.width-v,l.height-v,c),t.stroke()),i instanceof HTMLImageElement&&i.naturalWidth){t.save(),t.beginPath();const h=i.parentElement.getBoundingClientRect(),f=parseFloat(getComputedStyle(i.parentElement).borderTopLeftRadius)||0;t.roundRect(h.left,h.top,h.width,h.height,f),t.clip(),Le(t,i,l.left,l.top,l.width,l.height),t.restore()}(i.classList.contains("thumb")||i.classList.contains("chip")||i.classList.contains("page-title"))&&(e.clearRect(l.left-1,l.top-1,l.width+2,1.5),e.clearRect(l.left-1,l.bottom-.5,l.width+2,1.5),e.clearRect(l.left-1,l.top-1,1.5,l.height+2),e.clearRect(l.right-.5,l.top-1,1.5,l.height+2))});const n=document.createTreeWalker(ht,NodeFilter.SHOW_TEXT),r=document.createRange();t.textBaseline="alphabetic";for(let i=n.nextNode();i;i=n.nextNode()){const l=i.textContent||"",a=i.parentElement;if(!l.trim()||a.closest("[hidden]"))continue;const c=getComputedStyle(a);if(c.visibility==="collapse")continue;const u=parseFloat(c.fontSize);t.font=`${c.fontStyle} ${c.fontWeight} ${c.fontSize} ${c.fontFamily}`,t.fillStyle=c.color;const v=c.textTransform==="uppercase";for(let h=0;h<l.length;h++){const f=l[h];if(/\s/.test(f))continue;r.setStart(i,h),r.setEnd(i,h+1);const d=r.getBoundingClientRect();if(!s(d))continue;const m=t.measureText(v?f.toUpperCase():f),x=m.fontBoundingBoxAscent??u*.8,M=m.fontBoundingBoxDescent??u*.2,w=d.top+(d.height-(x+M))/2+x;t.fillText(v?f.toUpperCase():f,d.left,w)}}Ge.needsUpdate=!0,Ee.needsUpdate=!0},Ds=(t,e)=>new Mt({uniforms:{uPx:{value:t},uSag:{value:e}},vertexShader:`
        attribute float aD; attribute float aHW;
        varying float vD; varying float vHW;
        void main(){ vD = aD; vHW = aHW; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,fragmentShader:`
        uniform float uPx; uniform float uSag;
        varying float vD; varying float vHW;
        void main(){
          float d = abs(vD);
          float r = clamp(0.5 + (vHW - d) / (3.0 * uPx), 0.0, 1.0);
          float g = clamp(1.0 - (d - vHW) / uSag, 0.0, 1.0);
          gl_FragColor = vec4(r, g, 0.0, 1.0);
        }`,blending:Mn,blendEquation:bn,blendSrc:zs,blendDst:zs,depthTest:!1,depthWrite:!1,side:Ae}),Be=`
    uniform sampler2D uMap; uniform sampler2D uMask; uniform sampler2D uStrata; uniform sampler2D uSnap; uniform sampler2D uScene;
    uniform vec3 uCamL; uniform vec2 uSize; uniform float uThick; uniform int uKind; uniform float uTime;
    uniform float uGlow; uniform float uRep; uniform float uAlpha; uniform vec2 uRes; uniform vec2 uAxis; uniform float uFront;
    uniform vec3 uLight;
    varying vec2 vUv; varying vec3 vL; varying vec3 vWN;
    ${ze}
    vec3 surf(vec2 uv){
      if (uKind == 1) {
        vec3 c = texture2D(uMap, uv * uRep).rgb;
        return c;
      }
      vec4 t = texture2D(uMap, uv);
      vec3 glow = vec3(0.86, 0.93, 1.0) * uGlow;
      return mix(glow, t.rgb, t.a);
    }
    vec3 wall(float k, vec2 uv){
      if (uKind == 0) {
        vec3 core = vec3(0.93, 0.92, 0.89);
        vec3 em = texture2D(uMap, uv).rgb * 0.85;
        vec3 c = k < 0.16 ? em : core;
        return c * (1.0 - 0.5 * k);
      }
      if (uKind == 1) return texture2D(uStrata, vec2(k * 0.98 + 0.01, 0.5)).rgb * (1.0 - 0.55 * k);
      if (uKind == 3) return vec3(0.75, 0.82, 0.9) * (1.0 - 0.3 * k);
      return vec3(0.8, 0.95, 1.0);
    }
  `,Ls=`
    uniform float uTime; uniform float uWave; uniform vec4 uPress[4];
    uniform float uPeel; uniform vec2 uPeelDir; uniform float uPeelR;
    uniform sampler2D uMask; uniform vec2 uSize; uniform float uLift;
    varying vec2 vUv; varying vec3 vL; varying vec3 vWN;
    // 面の高さ: いつも少し波打ち、押すとへこみ、離すと波紋が広がって揺れ戻る。
    float hgt(vec2 p){
      float h = uWave * (sin(p.x * 3.1 + uTime * 0.9) * sin(p.y * 2.3 - uTime * 0.7) * 0.6 + sin((p.x + p.y) * 5.0 - uTime * 1.6) * 0.25);
      // 切り口のまわりは、紙がめくれ上がって、風に揺れる
      vec4 mk = texture2D(uMask, p / uSize + 0.5);
      h += mk.g * (1.0 - step(0.5, mk.r)) * uLift * (0.75 + 0.25 * sin(uTime * 3.1 + p.x * 9.0 + p.y * 7.0));
      for (int i = 0; i < 4; i++) {
        vec4 q = uPress[i];
        if (q.z <= 0.0) continue;
        float r = length(p - q.xy);
        if (q.w < 0.0) {
          h -= q.z * exp(-r * r / 0.012);
        } else {
          float t = uTime - q.w;
          h -= q.z * exp(-r * r / 0.012) * exp(-t * 5.0) * cos(t * 16.0);
          float front = smoothstep(0.0, 0.08, t * 0.55 - r);
          h += q.z * 0.55 * sin(r * 42.0 - t * 11.0) * exp(-t * 1.3) * exp(-r * 1.4) * front;
        }
      }
      return h;
    }
    void main(){
      vUv = uv; vL = position;
      vec2 p = position.xy;
      float e = 0.004;
      float h = hgt(p);
      vec3 n = normalize(vec3(-(hgt(p + vec2(e, 0.0)) - hgt(p - vec2(e, 0.0))) / (2.0 * e), -(hgt(p + vec2(0.0, e)) - hgt(p - vec2(0.0, e))) / (2.0 * e), 1.0));
      vec3 q = vec3(p, h);
      // はがす: 折り目の線より先は、筒に巻きながら手前へ返る
      float s = dot(p, uPeelDir) - uPeel;
      if (s > 0.0) {
        float th = s / uPeelR;
        vec2 base = p - uPeelDir * s;
        if (th < 3.14159) {
          q = vec3(base + uPeelDir * uPeelR * sin(th), h + uPeelR * (1.0 - cos(th)));
          n = vec3(-uPeelDir * sin(th), cos(th));
        } else {
          q = vec3(base - uPeelDir * (s - 3.14159 * uPeelR), h + 2.0 * uPeelR + 0.002);
          n = vec3(0.0, 0.0, -1.0);
        }
      }
      vWN = normalize(mat3(modelMatrix) * n);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(q, 1.0);
    }`,Gs=`
    ${Be}
    void main(){
      // 床の表(裏返ったあと): 一覧の写し。
      if (uKind == 3 && !gl_FrontFacing) {
        vec2 p = (vUv - 0.5) * uSize;
        vec2 q = vec2(-p.x, p.y); // 28° の軸で裏返し、-56° ねじると、左右だけ入れ替わった位置に収まる
        vec3 c = texture2D(uSnap, q / uSize + 0.5).rgb;
        gl_FragColor = vec4(c * uFront, 1.0);
        return;
      }
      vec4 m = texture2D(uMask, vUv);
      vec3 V = normalize(uCamL - vL);
      vec2 per = (-V.xy / max(V.z, 0.08)) / uSize;
      float fw = max(fwidth(m.r), 1e-3);
      float aH = smoothstep(0.5 - fw, 0.5 + fw, m.r);
      vec3 nw = gl_FrontFacing ? vWN : -vWN;
      float lam = 0.62 + 0.38 * max(dot(nw, uLight), 0.0);
      // 裏(はがれて返った所): 紙は白、板は黒
      if (!gl_FrontFacing) {
        if (aH > 0.5) discard;
        vec3 bk = uKind == 0 ? vec3(0.9, 0.89, 0.86) : vec3(0.1);
        gl_FragColor = vec4(bk * lam, uAlpha);
        return;
      }
      vec3 top = surf(vUv) * lam;
      // 動く光が、紙の波に沿って滑る
      vec3 lm = normalize(vec3(cos(uTime * 0.35) * 0.6, sin(uTime * 0.27) * 0.6, 0.8));
      vec3 hh = normalize(lm + vec3(0.0, -0.2, 1.0));
      float shine = pow(max(dot(nw, hh), 0.0), uKind == 1 ? 18.0 : 70.0) * (uKind == 1 ? 0.06 : 0.28);
      top += shine * (1.0 - aH);
      top *= 1.0 - 0.18 * m.g * m.g;                      // 切れ目のまわりの陰
      top += smoothstep(0.2, 0.5, m.r) * (1.0 - aH) * 0.25; // 切り口の縁は光る
      if (uKind == 0) top *= 1.0 - 0.22 * length((vUv - vec2(0.35, 0.7)) * vec2(1.0, 0.6));
      vec4 under = vec4(0.0);
      if (aH > 0.0) {
        float hit = -1.0;
        for (int i = 1; i <= 12; i++) {
          float t = uThick * float(i) / 12.0;
          if (texture2D(uMask, vUv + per * t).r < 0.5) { hit = t; break; }
        }
        if (hit >= 0.0) under = vec4(wall(hit / uThick, vUv + per * hit), 1.0);
        else if (uKind == 3) under = vec4(vec3(0.85, 0.92, 1.0) * (0.6 + uGlow), 1.0); // 床の切れ目は光
      }
      float a = mix(1.0, under.a, aH);
      vec3 c = (top * (1.0 - aH) + under.rgb * under.a * aH) / max(a, 1e-3);
      if (a < 0.003) discard;
      gl_FragColor = vec4(c, a * uAlpha);
    }`,Es=`
    ${Be}
    void main(){
      vec4 m = texture2D(uMask, vUv);
      vec3 V = normalize(uCamL - vL);
      vec2 per = (-V.xy / max(V.z, 0.08)) / uSize;
      float fw = max(fwidth(m.r), 1e-3);
      float aH = smoothstep(0.5 - fw, 0.5 + fw, m.r);
      vec2 suv = gl_FragCoord.xy / uRes;
      // 縦溝のガラス(溝は 28° の向き)。溝の丸みで、下の線がずれて割れて見える。
      vec2 dp = vec2(cos(${Bt.toFixed(5)}), sin(${Bt.toFixed(5)}));
      float q = dot(vL.xy, dp) * 15.0;
      float f = fract(q) * 2.0 - 1.0;
      float slope = f / sqrt(max(1.0 - f * f, 0.04));
      vec2 off = dp * slope * 0.012 + vec2(0.0, 0.0);
      vec3 c = seeThrough(uScene, suv, off * (1.0 - aH));
      float sp = pow(max(0.0, 1.0 - abs(f + 0.55) * 4.0), 4.0) * 0.35;
      c = c * vec3(0.86, 0.93, 0.95) + sp + vec3(0.02, 0.03, 0.035);
      c *= 1.0 - 0.45 * m.g * m.g;
      if (aH > 0.0) {
        float hit = -1.0;
        for (int i = 1; i <= 10; i++) {
          float t = uThick * float(i) / 10.0;
          if (texture2D(uMask, vUv + per * t).r < 0.5) { hit = t; break; }
        }
        vec3 inner = seeThrough(uScene, suv, vec2(0.0));
        if (hit >= 0.0) {
          float k = hit / uThick;
          vec3 rb = 0.5 + 0.5 * cos(6.2831 * (k * 1.3 + vec3(0.0, 0.33, 0.67)));
          inner = mix(vec3(0.75, 0.95, 0.92), rb, 0.45) * (1.1 - 0.4 * k);
        }
        c = mix(c, inner, aH);
      }
      gl_FragColor = vec4(c, 1.0);
    }`;class de{kind;w;h;thick;group=new vn;mesh;mat;rt;mScene=new bs;mCam;mGeo=new Se;cuts=[];fills=[];presses=[];energy=0;wave0=0;tension=0;dirty=!0;gone=!1;cap=0;pos=new Float32Array(0);ad=new Float32Array(0);ahw=new Float32Array(0);idx=new Uint32Array(0);constructor(e,o,s,n,r,i,l){this.kind=e,this.w=s,this.h=n,this.thick=r;const a=e==="floor"?512:720,c=Math.round(a*n/s);this.rt=new Ms(a,c,{depthBuffer:!1,minFilter:As,magFilter:As});const u=s/a;this.mCam=new pn(-s/2,s/2,n/2,-n/2,-1,1);const v=new kt(this.mGeo,Ds(u,e==="board"?.06:e==="glass"?.02:.035));v.frustumCulled=!1,this.mScene.add(v),this.mat=new Mt({uniforms:{uMap:{value:i},uMask:{value:this.rt.texture},uStrata:{value:fe},uSnap:{value:Ge},uScene:{value:Tt.texture},uCamL:{value:new F},uSize:{value:new j(s,n)},uThick:{value:r},uKind:{value:e==="photo"?0:e==="board"?1:e==="glass"?2:3},uTime:{value:0},uGlow:{value:.4},uRep:{value:s/.6},uAlpha:{value:1},uRes:{value:It},uAxis:{value:new j(ut.x,ut.y)},uFront:{value:.6},uLight:{value:oe},uWave:{value:e==="photo"?.012:e==="board"?.007:e==="floor"?.006:0},uPress:{value:[0,1,2,3].map(()=>new xn)},uPeel:{value:99},uPeelDir:{value:new j(1,0)},uPeelR:{value:.11},uLift:{value:e==="photo"?.03:e==="floor"||e==="board"?.012:0}},vertexShader:Ls,fragmentShader:e==="glass"?Es:Gs,transparent:e!=="glass",side:e==="glass"?gn:Ae});const h=e==="glass"?1:110;this.mesh=new kt(new yn(s,n,h,Math.round(h*n/s)),this.mat),this.mesh.frustumCulled=!1,this.mesh.renderOrder=l,this.group.add(this.mesh),this.group.position.z=o,it.add(this.group)}get z(){return this.group.position.z}clear(){b.setRenderTarget(this.rt),b.setClearColor(0,0),b.clear(),b.setClearColor(0,1),b.setRenderTarget(null)}hw(e,o){if(e.crack){const l=e.len*q((p-e.t0)/e.dur);return e.ss[o]>l?-1:Math.max(.0012,e.w*q((l-e.ss[o])/.08))*e.heal}const s=e.len>1e-4?e.ss[o]/e.len:0,n=p-e.bs[o],r=this.kind==="board"?$(.08,.68,n):1-Math.exp(-n*5),i=Math.min(1,e.len/.45);return Math.max(.0011,e.w*Fs(s)*i*r)*e.heal}paint(){let e=0;for(const r of this.cuts)e+=r.xs.length*2;for(const r of this.fills)e+=r.length+2;(e>this.cap||!this.cap)&&(this.cap=Math.max(e,this.cap*2,2048),this.pos=new Float32Array(this.cap*3),this.ad=new Float32Array(this.cap),this.ahw=new Float32Array(this.cap),this.idx=new Uint32Array(this.cap*3),this.mGeo.setAttribute("position",new E(this.pos,3)),this.mGeo.setAttribute("aD",new E(this.ad,1)),this.mGeo.setAttribute("aHW",new E(this.ahw,1)),this.mGeo.setIndex(new E(this.idx,1)));const o=this.kind==="board"?.06:this.kind==="glass"?.02:.035;let s=0,n=0;for(const r of this.cuts){const i=r.xs.length;if(i<2)continue;const l=s;for(let a=0;a<i;a++){const c=Math.max(0,a-1),u=Math.min(i-1,a+1);let v=r.xs[u]-r.xs[c],h=r.ys[u]-r.ys[c];const f=Math.hypot(v,h)||1;v/=f,h/=f;let d=this.hw(r,a);const m=d>=0;m||(d=0);const x=m?d+o:0;for(let M=0;M<2;M++){const w=M?1:-1;this.pos[s*3]=r.xs[a]-h*x*w,this.pos[s*3+1]=r.ys[a]+v*x*w,this.pos[s*3+2]=0,this.ad[s]=x*w,this.ahw[s]=m?d:-1,s++}}for(let a=0;a<i-1;a++){const c=l+a*2;this.idx[n++]=c,this.idx[n++]=c+1,this.idx[n++]=c+3,this.idx[n++]=c,this.idx[n++]=c+3,this.idx[n++]=c+2}}for(const r of this.fills){if(r.length<3)continue;const i=s;for(const a of r)this.pos[s*3]=a.x,this.pos[s*3+1]=a.y,this.pos[s*3+2]=0,this.ad[s]=0,this.ahw[s]=1,s++;const l=wn.triangulateShape(r.map(a=>new j(a.x,a.y)),[]);for(const a of l)this.idx[n++]=i+a[0],this.idx[n++]=i+a[1],this.idx[n++]=i+a[2]}this.mGeo.attributes.position.needsUpdate=!0,this.mGeo.attributes.aD.needsUpdate=!0,this.mGeo.attributes.aHW.needsUpdate=!0,this.mGeo.index.needsUpdate=!0,this.mGeo.setDrawRange(0,n),b.setRenderTarget(this.rt),b.setClearColor(0,0),b.clear(),n&&b.render(this.mScene,this.mCam),b.setClearColor(0,1),b.setRenderTarget(null)}animating(){for(const e of this.cuts)if(e.crack&&p-e.t0<e.dur+.1||!e.crack&&e.bs.length&&p-e.bs[e.bs.length-1]<1.2||e.heal<1&&e.heal>0)return!0;return!1}update(){const e=this.mat.uniforms.uCamL.value;e.copy(B.position),this.mesh.worldToLocal(e),this.mat.uniforms.uTime.value=p,this.wave0||(this.wave0=this.mat.uniforms.uWave.value||1e-6),this.energy*=.965,this.mat.uniforms.uWave.value=this.wave0*(1+Math.min(this.energy,5));const o=this.mat.uniforms.uPress.value;this.presses=this.presses.filter(s=>s.tr<0||p-s.tr<3.5);for(let s=0;s<4;s++){const n=this.presses[this.presses.length-1-s];n?o[s].set(n.x,n.y,n.a,n.tr):o[s].set(0,0,0,0)}(this.dirty||this.animating())&&(this.paint(),this.dirty=!1)}dispose(){it.remove(this.group),this.rt.dispose(),this.mGeo.dispose(),this.mesh.geometry.dispose(),this.mat.dispose()}}const D=18,G=600;class Bs{geo=new Se;mesh;mat;aP=new Float32Array(G*D*3);aT=new Float32Array(G*D*2);aS=new Float32Array(G*D);aB=new Float32Array(G*D);n=0;constructor(e,o,s,n){const r=new Float32Array(G*D);for(let a=0;a<G;a++)for(let c=0;c<D;c++)r[a*D+c]=c/(D-1)-.5;const i=new Uint32Array((G-1)*(D-1)*6);let l=0;for(let a=0;a<G-1;a++)for(let c=0;c<D-1;c++){const u=a*D+c;i[l++]=u,i[l++]=u+D,i[l++]=u+1,i[l++]=u+1,i[l++]=u+D,i[l++]=u+D+1}this.geo.setAttribute("position",new E(this.aP,3)),this.geo.setAttribute("aT",new E(this.aT,2)),this.geo.setAttribute("aU",new E(r,1)),this.geo.setAttribute("aS",new E(this.aS,1)),this.geo.setAttribute("aB",new E(this.aB,1)),this.geo.setIndex(new E(i,1)),this.geo.setDrawRange(0,0),this.mat=new Mt({uniforms:{uTime:{value:0},uLen:{value:.001},uW:{value:o},uPhoto:{value:s},uBoard:{value:Vt},uRep:{value:n.mat.uniforms.uRep.value},uSize:{value:new j(n.w,n.h)},uLight:{value:oe}},vertexShader:`
          attribute vec2 aT; attribute float aU; attribute float aS; attribute float aB;
          uniform float uTime; uniform float uLen; uniform float uW; uniform vec2 uSize;
          varying vec3 vN; varying vec3 vW; varying vec2 vFlat; varying vec2 vPh; varying float vC;
          void main(){
            float u = clamp(aS / uLen, 0.0, 1.0);
            float lensv = pow(max(sin(3.14159 * u), 0.0), 0.5);
            float W = max(uW * lensv * min(1.0, uLen / 0.45), 1e-4);
            float c = smoothstep(0.08, 0.7, uTime - aB);
            c *= 1.0 - 0.07 * (0.5 + 0.5 * sin(uTime * 1.5 + aS * 7.0));
            float k = c * 6.2831853 / W * 0.985;
            float a = aU * W;
            vec2 N = vec2(-aT.y, aT.x);
            float x = k < 1e-3 ? a : sin(k * a) / k;
            float z = k < 1e-3 ? 0.0 : (1.0 - cos(k * a)) / k;
            z += 0.0015 - c * 0.35 * W / 6.2831853 * lensv;
            vec3 p = position + vec3(N * x, z);
            vec3 nt = vec3(-N * sin(k * a), cos(k * a));
            vN = normalize(mat3(modelMatrix) * nt);
            vec4 wp = modelMatrix * vec4(p, 1.0);
            vW = wp.xyz;
            vFlat = (position.xy + N * a) / uSize + 0.5;
            vPh = vec2(aS / (uW * 1.6), aU + 0.5);
            vC = c;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }`,fragmentShader:`
          uniform sampler2D uPhoto; uniform sampler2D uBoard; uniform float uRep; uniform vec3 uLight;
          varying vec3 vN; varying vec3 vW; varying vec2 vFlat; varying vec2 vPh; varying float vC;
          void main(){
            vec3 V = normalize(cameraPosition - vW);
            bool top = dot(vN, V) > 0.0;
            vec3 n = top ? vN : -vN;
            float lam = 0.62 + 0.38 * max(dot(n, uLight), 0.0);
            vec3 c;
            if (top) {
              c = texture2D(uBoard, vFlat * uRep).rgb * lam;
              c *= 1.0 - 0.45 * vC * (1.0 - max(n.z, 0.0));
            } else {
              c = texture2D(uPhoto, vPh).rgb * (0.45 + 0.65 * max(dot(n, uLight), 0.0));
              vec3 h = normalize(uLight + V);
              c += pow(max(dot(n, h), 0.0), 40.0) * 0.35;
            }
            gl_FragColor = vec4(c, 1.0);
          }`,side:Ae}),this.mesh=new kt(this.geo,this.mat),this.mesh.frustumCulled=!1,this.mesh.renderOrder=3,e.add(this.mesh)}push(e,o,s,n,r,i){if(this.n>=G)return;const l=this.n++;for(let a=0;a<D;a++){const c=l*D+a;this.aP[c*3]=e,this.aP[c*3+1]=o,this.aP[c*3+2]=0,this.aT[c*2]=r,this.aT[c*2+1]=i,this.aS[c]=s,this.aB[c]=n}if(l>0)for(let a=0;a<D;a++){const c=(l-1)*D+a,u=this.aT[c*2],v=this.aT[c*2+1],h=u+r,f=v+i,d=Math.hypot(h,f)||1;this.aT[c*2]=h/d,this.aT[c*2+1]=f/d}for(const a of["position","aT","aS","aB"])this.geo.attributes[a].needsUpdate=!0;this.geo.setDrawRange(0,Math.max(0,this.n-1)*(D-1)*6)}update(e){this.mat.uniforms.uTime.value=p,this.mat.uniforms.uLen.value=Math.max(e,.001)}}const U=14;class Us{geo=new Se;mesh;mat;aP=new Float32Array(G*U*3);aT=new Float32Array(G*U*2);aS=new Float32Array(G*U);aB=new Float32Array(G*U);n=0;constructor(e,o){const s=new Float32Array(G*U);for(let i=0;i<G;i++)for(let l=0;l<U;l++)s[i*U+l]=l/(U-1)*Math.PI*2;const n=new Uint32Array((G-1)*(U-1)*6);let r=0;for(let i=0;i<G-1;i++)for(let l=0;l<U-1;l++){const a=i*U+l;n[r++]=a,n[r++]=a+1,n[r++]=a+U,n[r++]=a+1,n[r++]=a+U+1,n[r++]=a+U}this.geo.setAttribute("position",new E(this.aP,3)),this.geo.setAttribute("aT",new E(this.aT,2)),this.geo.setAttribute("aA",new E(s,1)),this.geo.setAttribute("aS",new E(this.aS,1)),this.geo.setAttribute("aB",new E(this.aB,1)),this.geo.setIndex(new E(n,1)),this.geo.setDrawRange(0,0),this.mat=new Mt({uniforms:{uTime:{value:0},uLen:{value:.001},uR:{value:o},uScene:{value:Tt.texture},uRes:{value:It},uLight:{value:oe}},vertexShader:`
          attribute vec2 aT; attribute float aA; attribute float aS; attribute float aB;
          uniform float uTime; uniform float uLen; uniform float uR;
          varying vec3 vN; varying vec3 vW;
          void main(){
            float u = clamp(aS / uLen, 0.0, 1.0);
            float r = uR * pow(max(sin(3.14159 * u), 0.0), 0.35) * min(1.0, uLen / 0.3) * smoothstep(0.0, 0.25, uTime - aB);
            vec2 N = vec2(-aT.y, aT.x);
            vec3 nn = vec3(N * cos(aA), sin(aA));
            vec3 p = position + nn * r + vec3(0.0, 0.0, r * 0.85);
            vN = normalize(mat3(modelMatrix) * nn);
            vec4 wp = modelMatrix * vec4(p, 1.0);
            vW = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }`,fragmentShader:`
          uniform sampler2D uScene; uniform vec2 uRes; uniform vec3 uLight;
          varying vec3 vN; varying vec3 vW;
          ${ze}
          void main(){
            vec3 n = normalize(vN);
            vec3 V = normalize(cameraPosition - vW);
            float ndv = max(dot(n, V), 0.0);
            float fr = pow(1.0 - ndv, 3.0);
            vec2 suv = gl_FragCoord.xy / uRes;
            vec3 c = seeThrough(uScene, suv, -n.xy * 0.07);
            vec3 rb = 0.5 + 0.5 * cos(6.2831 * (ndv * 1.6 + vec3(0.0, 0.33, 0.67)));
            c = c * 0.9 + vec3(0.05, 0.06, 0.07) + fr * mix(vec3(1.0), rb, 0.75) * 1.3 + pow(1.0 - ndv, 8.0) * 0.6;
            vec3 h = normalize(uLight + V);
            c += pow(max(dot(n, h), 0.0), 70.0) * 0.9;
            gl_FragColor = vec4(c, 1.0);
          }`}),this.mesh=new kt(this.geo,this.mat),this.mesh.frustumCulled=!1,this.mesh.renderOrder=3,e.add(this.mesh)}push(e,o,s,n,r,i){if(this.n>=G)return;const l=this.n++;for(let a=0;a<U;a++){const c=l*U+a;this.aP[c*3]=e,this.aP[c*3+1]=o,this.aP[c*3+2]=0,this.aT[c*2]=r,this.aT[c*2+1]=i,this.aS[c]=s,this.aB[c]=n}for(const a of["position","aT","aS","aB"])this.geo.attributes[a].needsUpdate=!0;this.geo.setDrawRange(0,Math.max(0,this.n-1)*(U-1)*6)}update(e){this.mat.uniforms.uTime.value=p,this.mat.uniforms.uLen.value=Math.max(e,.001)}}const Ns=`
    uniform vec2 uCenter; uniform vec2 uSize;
    varying vec2 vUv; varying vec3 vWN; varying vec3 vW; varying float vZ; varying vec3 vON;
    void main(){
      vUv = (position.xy + uCenter) / uSize + 0.5;
      vON = normal; vZ = position.z;
      vWN = normalize(mat3(modelMatrix) * normal);
      vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }`,Is=`
    uniform sampler2D uMap; uniform sampler2D uStrata; uniform sampler2D uScene; uniform vec2 uRes;
    uniform int uKind; uniform float uRep; uniform float uThick; uniform float uGlow; uniform float uAlpha; uniform vec3 uLight;
    varying vec2 vUv; varying vec3 vWN; varying vec3 vW; varying float vZ; varying vec3 vON;
    ${ze}
    void main(){
      vec3 n = normalize(vWN);
      vec3 V = normalize(cameraPosition - vW);
      float lam = 0.55 + 0.45 * max(dot(n, uLight), 0.0);
      float k = clamp(0.5 - vZ / uThick, 0.0, 1.0);
      vec3 c;
      vec2 suv = gl_FragCoord.xy / uRes;
      if (uKind == 2) {
        float fr = pow(1.0 - abs(dot(n, V)), 2.0);
        c = seeThrough(uScene, suv, n.xy * 0.05) * vec3(0.85, 0.93, 0.95);
        vec3 rb = 0.5 + 0.5 * cos(6.2831 * (fr * 1.5 + vec3(0.0, 0.33, 0.67)));
        c += fr * rb * 0.3 + fr * 0.25;
        if (abs(vON.z) < 0.5) c = mix(vec3(0.78, 0.95, 0.93), rb, 0.28) * (1.05 - 0.4 * k);
        vec3 h = normalize(uLight + V);
        c += pow(max(dot(n, h), 0.0), 60.0) * 0.8;
      } else if (vON.z > 0.5) {
        if (uKind == 1) c = texture2D(uMap, vUv * uRep).rgb;
        else { vec4 t = texture2D(uMap, vUv); c = mix(vec3(0.86, 0.93, 1.0) * uGlow, t.rgb, t.a); }
        c *= lam;
      } else if (vON.z < -0.5) {
        c = (uKind == 0 ? vec3(0.9, 0.89, 0.86) : vec3(0.08)) * lam;
      } else {
        if (uKind == 0) c = (k < 0.16 ? texture2D(uMap, vUv).rgb * 0.85 : vec3(0.93, 0.92, 0.89)) * lam;
        else c = texture2D(uStrata, vec2(k * 0.98 + 0.01, 0.5)).rgb * lam;
      }
      gl_FragColor = vec4(c, uAlpha);
    }`;let et=[];const _t=(t,e,o,s,n,r,i,l,a=2.8)=>{const c=new Sn(e.map(d=>new j(d.x-o,d.y-s))),u=new An(c,{depth:t.thick,bevelEnabled:!1,curveSegments:1});u.translate(0,0,-t.thick/2);const v=t.kind==="board"?1:t.kind==="glass"?2:0,h=new Mt({uniforms:{uCenter:{value:new j(o,s)},uSize:{value:new j(t.w,t.h)},uMap:{value:t.mat.uniforms.uMap.value},uStrata:{value:fe},uScene:{value:Tt.texture},uRes:{value:It},uKind:{value:v},uRep:{value:t.mat.uniforms.uRep.value},uThick:{value:t.thick},uGlow:{value:t.mat.uniforms.uGlow.value},uAlpha:{value:1},uLight:{value:oe}},vertexShader:Ns,fragmentShader:Is,transparent:!0}),f=new kt(u,h);return f.position.set(o,s,t.z-t.thick/2),f.renderOrder=6,t.kind==="floor"&&f.layers.set(1),it.add(f),{mesh:f,mats:[h],vel:n,axis:r,spin:i,delay:l,t:0,z0:t.z,g:a}},qs=(t,e,o)=>{let s=!1;for(let n=0,r=o.length-1;n<o.length;r=n++)o[n].y>e!=o[r].y>e&&t<(o[r].x-o[n].x)*(e-o[n].y)/(o[r].y-o[n].y)+o[n].x&&(s=!s);return s},Vs=(t,e,o)=>{const n=t.w/112,r=Math.ceil(t.h/n),i=new Int32Array(112*r),l=(f,d,m)=>{const x=(f+t.w/2)/n,M=(d+t.h/2)/n,w=m/n+.5;for(let N=Math.floor(M-w);N<=Math.ceil(M+w);N++)for(let C=Math.floor(x-w);C<=Math.ceil(x+w);C++)C<0||N<0||C>=112||N>=r||(C+.5-x)**2+(N+.5-M)**2<=w*w&&(i[N*112+C]=-1)};for(const f of t.cuts)for(let d=0;d<f.xs.length-1;d++){const m=t.hw(f,d);if(m<0)break;const x=f.xs[d+1]-f.xs[d],M=f.ys[d+1]-f.ys[d],w=Math.hypot(x,M),N=Math.max(1,Math.ceil(w/(n*.35)));for(let C=0;C<=N;C++)l(f.xs[d]+x*C/N,f.ys[d]+M*C/N,Math.max(m,n*.55))}for(const f of t.fills)for(let d=0;d<r;d++)for(let m=0;m<112;m++)qs((m+.5)*n-t.w/2,(d+.5)*n-t.h/2,f)&&(i[d*112+m]=-1);let a=0;const c=[],u=[{n:0,sx:0,sy:0}];for(let f=0;f<112*r;f++)if(i[f]===0)for(a++,u.push({n:0,sx:0,sy:0}),i[f]=a,c.push(f);c.length;){const d=c.pop(),m=d%112,x=d/112|0;u[a].n++,u[a].sx+=m+.5,u[a].sy+=x+.5;const M=[m>0?d-1:-1,m<111?d+1:-1,x>0?d-112:-1,x<r-1?d+112:-1];for(const w of M)w>=0&&i[w]===0&&(i[w]=a,c.push(w))}const v=[],h=rt(Math.floor(p*1e3)+t.cuts.length);for(let f=1;f<=a;f++){if(u[f].n<6)continue;const d=new Map,m=(k,S)=>S*113+k,x=(k,S)=>{const I=d.get(k);I?I.push(S):d.set(k,[S])};for(let k=0;k<r;k++)for(let S=0;S<112;S++){if(i[k*112+S]!==f)continue;const I=(Y,_)=>Y>=0&&_>=0&&Y<112&&_<r&&i[_*112+Y]===f;I(S,k-1)||x(m(S,k),m(S+1,k)),I(S+1,k)||x(m(S+1,k),m(S+1,k+1)),I(S,k+1)||x(m(S+1,k+1),m(S,k+1)),I(S-1,k)||x(m(S,k+1),m(S,k))}let M=[];for(;d.size;){const k=d.keys().next().value,S=[k];let I=k;for(let Y=0;Y<2e5;Y++){const _=d.get(I);if(!_||!_.length)break;const ke=_.pop();if(_.length||d.delete(I),ke===k)break;S.push(ke),I=ke}S.length>M.length&&(M=S)}if(M.length<8)continue;let w=M.map(k=>({x:k%113*n-t.w/2,y:Math.floor(k/113)*n-t.h/2}));for(let k=0;k<2;k++){const S=[];for(let I=0;I<w.length;I++){const Y=w[I],_=w[(I+1)%w.length];S.push({x:Y.x*.75+_.x*.25,y:Y.y*.75+_.y*.25},{x:Y.x*.25+_.x*.75,y:Y.y*.25+_.y*.75})}w=S}const N=Math.max(1,Math.floor(w.length/260));w=w.filter((k,S)=>S%N===0);const C=u[f].sx/u[f].n*n-t.w/2,Gt=u[f].sy/u[f].n*n-t.h/2,xs=C-e.x,ys=Gt-e.y,Me=Math.hypot(xs,ys)||1,ws={x:C/(Math.hypot(C,Gt)+.3),y:Gt/(Math.hypot(C,Gt)+.3)};v.push(_t(t,w,C,Gt,new F((ut.x*(.7+h()*.5)+ws.x*.6)*o.speed,(ut.y*(.7+h()*.5)+ws.y*.6)*o.speed,-.2-h()*.3),new F(-ys/Me,xs/Me,(h()-.5)*.4).normalize(),(.9+h()*1.4)*o.spin*(h()<.5?-1:1),Math.min(.5,Me*.25)*(.6+h()*.4)))}return v};let lt=-2*pt-ne;const T=new de("floor",lt,Ut,Nt,.02,Ee,1);T.mesh.layers.set(1),T.mat.uniforms.uGlow.value=.35;const st=new fn;st.setAttribute("position",new E(new Float32Array(12),3)),st.setAttribute("corner",new E(new Float32Array([0,-1,1,-1,1,1,0,1]),2)),st.setIndex([0,1,2,0,2,3]);const Ue=new Float32Array(Z*3),Ne=new Float32Array(Z*3),Ie=new Float32Array(Z*3),qe=new Float32Array(Z*3),Ve=new ee(Ue,3),He=new ee(Ne,3),_e=new ee(Ie,3),je=new ee(qe,3);st.setAttribute("iA",Ve),st.setAttribute("iB",He),st.setAttribute("iA2",_e),st.setAttribute("iB2",je),st.instanceCount=0;const ft=new Mt({uniforms:{uM:{value:0},uRes:{value:It},uPx:{value:.65*H},uFlat:{value:0},uAlpha:{value:.6},uN:{value:Z}},vertexShader:`
      attribute vec2 corner; attribute vec3 iA; attribute vec3 iB; attribute vec3 iA2; attribute vec3 iB2;
      uniform float uM; uniform vec2 uRes; uniform float uPx; uniform float uFlat; uniform float uN;
      varying float vF;
      void main(){
        // 形の移し方: 今の機材は上から床に寝て図面になり(3D → 2D)、図面のまま次の機材の図面へ移り、下から立ち上がる(2D → 3D)。
        float lag = float(gl_InstanceID) / uN;
        float dn = smoothstep((1.0 - lag) * 0.4, (1.0 - lag) * 0.4 + 0.6, smoothstep(0.0, 0.42, uM));
        float xy = smoothstep(0.4, 0.6, uM);
        float up = smoothstep(lag * 0.4, lag * 0.4 + 0.6, smoothstep(0.58, 1.0, uM));
        // 図面どうしは、28° の線が床を掃くところで入れ替わる(線は飛ばない)
        float pr = dot((iA.xy + iB.xy) * 0.5, vec2(0.883, 0.469)) / 1.4 + 0.5;
        float sw = step(pr, mix(-0.05, 1.05, xy));
        vec3 a = sw < 0.5 ? vec3(iA.xy, iA.z * (1.0 - dn)) : vec3(iA2.xy, iA2.z * up);
        vec3 b = sw < 0.5 ? vec3(iB.xy, iB.z * (1.0 - dn)) : vec3(iB2.xy, iB2.z * up);
        a.z = max(a.z, 0.002); b.z = max(b.z, 0.002);
        a.z *= 1.0 - uFlat; b.z *= 1.0 - uFlat;
        vec4 ca = projectionMatrix * modelViewMatrix * vec4(a, 1.0);
        vec4 cb = projectionMatrix * modelViewMatrix * vec4(b, 1.0);
        vec2 sa = ca.xy / ca.w * uRes * 0.5;
        vec2 sb = cb.xy / cb.w * uRes * 0.5;
        vec2 d = sb - sa;
        float L = length(d);
        d = L > 1e-4 ? d / L : vec2(1.0, 0.0);
        vec2 nrm = vec2(-d.y, d.x);
        vec4 c = mix(ca, cb, corner.x);
        float near = clamp(1.6 / c.w, 0.6, 2.2);
        c.xy += nrm * corner.y * uPx * near * c.w / (uRes * 0.5);
        gl_Position = c;
        vF = near;
      }`,fragmentShader:`
      uniform float uAlpha; varying float vF;
      void main(){ gl_FragColor = vec4(vec3(0.92, 0.96, 1.0) * uAlpha * (0.55 + 0.45 * vF), 1.0); }`,transparent:!0,blending:dn,depthWrite:!1}),dt=new kt(st,ft);dt.frustumCulled=!1,dt.layers.set(1),dt.renderOrder=2,T.group.add(dt);const me=St.map(()=>null);let Pt=0,wt=0;const Ke=t=>fetch(`${re}/lab/obj/${St[t]}.edges.bin`).then(e=>e.arrayBuffer()).then(e=>{if(e.byteLength!==Z*12)return;const o=new Int16Array(e),s=new Float32Array(Z*6);let n=1/0,r=-1/0,i=0;for(let a=0;a<Z*2;a++){const c=o[a*3+1]*1.25/32e3;n=Math.min(n,c),r=Math.max(r,c),i=Math.max(i,Math.abs(o[a*3]*1.25/32e3),Math.abs(o[a*3+2]*1.25/32e3))}const l=Math.min(.62/i,1.25/(r-n));for(let a=0;a<Z*2;a++){const c=o[a*3]*1.25/32e3,u=o[a*3+1]*1.25/32e3,v=o[a*3+2]*1.25/32e3;s[a*3]=c*l,s[a*3+1]=-v*l,s[a*3+2]=(u-n)*l+.002}me[t]=s,(t===0||t===1)&&Oe()}).catch(()=>{}),Oe=()=>{const t=me[Pt%St.length],e=me[(Pt+1)%St.length]||t;if(!(!t||!e)){for(let o=0;o<Z;o++)Ue.set(t.subarray(o*6,o*6+3),o*3),Ne.set(t.subarray(o*6+3,o*6+6),o*3),Ie.set(e.subarray(o*6,o*6+3),o*3),qe.set(e.subarray(o*6+3,o*6+6),o*3);Ve.needsUpdate=He.needsUpdate=_e.needsUpdate=je.needsUpdate=!0,st.instanceCount=Z}};St.forEach((t,e)=>{e<4?Ke(e):setTimeout(()=>Ke(e),1500+e*120)});let nt=0,R=[];const Hs=t=>{if(t===0)return he;const e=document.createElement("canvas");e.width=yt.width,e.height=yt.height;const o=new Et(e);return o.anisotropy=4,De(e,o,7+t*13,t%2?260:110,t%2?200:90),o},mt=new F(0,0,lt+.32),$e=t=>{R.forEach(o=>o.dispose()),R=[...(nt%2===0?["photo","board"]:["board","photo"]).map((o,s)=>new de(o,t-s*pt,ie,le,o==="photo"?.014:.07,o==="photo"?Hs(nt):Vt,s===0?5:3)),new de("glass",t-2*pt,ie,le,.045,Ce,1)],R.forEach(o=>o.clear()),lt=t-2*pt-ne,T.group.position.z=lt,T.group.quaternion.identity(),T.cuts=[],T.fills=[],T.presses=[],T.tension=0,T.dirty=!0,T.mesh.visible=!0,mt.z=lt+.32,ft.uniforms.uFlat.value=0,ft.uniforms.uAlpha.value=.6};$e(0),T.clear();let y=0,P="cut",L="shatter",z=0;const _s=[2.2,2,1.9,2.6],jt=t=>document.documentElement.dataset.sec=t;jt("A");let ve=0;const Kt=new F,Wt=new F,Ot={x:0,y:0};let Xe=0;const Ye=t=>{const e=document.createElement("i");e.style.top=`${Xe*3}px`,e.style.background=t,X.appendChild(e),Xe++},ot=()=>y<=2?R[y]:y===3?T:null,Ct=new j,ct=new j,$t=(t,e)=>{ct.x=q(ct.x+t,-.16,.16),ct.y=q(ct.y+e,-.13,.13)};let Ze=0,pe=0;const Xt=(t,e,o,s=0,n=0)=>{o.set(s+Ct.x*.3,n+Ct.y*.3,t),e.set(s+Ct.x,n-Math.sin(Te)*se+Ct.y,t+Math.cos(Te)*se)},ge=(t,e,o,s)=>{const n=-Math.PI/2+Ze+Math.sin(p*.17)*.35;s.copy(mt),o.set(mt.x+e*Math.sin(t)*Math.cos(n),mt.y+e*Math.sin(t)*Math.sin(n),mt.z+e*Math.cos(t))},at=new F,K=new F,Yt=new F(0,1,0),Zt=new F(0,0,1),js=()=>{if(Ct.lerp(ct,.07),ct.multiplyScalar(.965),ct.x+=Math.sin(p*.31)*9e-4,ct.y+=Math.cos(p*.23)*7e-4,B.up.copy(Yt),y<=2){const t=R[y],e=y<2?R[y+1].z:t.z;if(P!=="fall")Xt(t.z,at,K);else if(t.kind==="glass"){const o=gt(q((z-.1)/1.8)),s=t.z+se-mt.z;ge(At(Te,.95,o),At(s,2.9,o),at,K),K.lerpVectors(Wt,mt,q(o*1.6)),B.up.copy(Yt).lerp(Zt,$(.2,.9,o)).normalize()}else if(L==="sink"){const o=gt(q((z-.35)/1.2)),s=$(.55,1,o);Xt(At(t.z,e,o),at,K,Ot.x*(1-s),Ot.y*(1-s)),B.position.z<t.z+.06&&(t.group.visible=!1)}else{const o=gt(q((z-(L==="peel"?.6:.25))/1));Xt(At(t.z,e,o),at,K)}}else if(y===3&&P==="fall"){const t=gt(q((z-.2)/1.6));Xt(R[0].z,at,K),at.lerpVectors(Kt,at,t),K.lerpVectors(Wt,K,t),B.up.copy(Zt).lerp(Yt,$(.1,.8,t)).normalize()}else if(y===3)Ze+=pe,pe*=.92,ge(.95,2.9,at,K),B.up.copy(Zt);else{const t=gt(q(z/1.7));ge(.95,2.9,Kt,Wt),at.lerpVectors(Kt,new F(0,0,lt+se),t),K.lerpVectors(Wt,new F(0,0,lt),t),B.up.copy(Zt).lerp(Yt,$(.1,.85,t)).normalize()}B.position.copy(at),B.lookAt(K)},Qe=new mn,Je=new j,Ks=(t,e,o)=>{Je.set(t/Q*2-1,-(e/J)*2+1),Qe.setFromCamera(Je,B);const s=new F,n=new kn(new F(0,0,1),-o);return Qe.ray.intersectPlane(n,s)?{x:s.x,y:s.y}:null},Os=rt(5),$s=()=>{const t=ot();if(!t||P!=="cut")return null;const e=t.kind==="photo"?.032:t.kind==="board"?.095:t.kind==="glass"?.007:.008,o=ae(e);return t.kind==="board"&&(o.strip=new Bs(t.group,.19,Cs(Math.floor(Os()*tt.length)),t)),t.kind==="glass"&&(o.rod=new Us(t.group,.036)),t.cuts.push(o),o},xe=(t,e)=>{const o=ot();if(!o||P!=="cut")return;const s=t.xs.length;if(s){const a=Math.hypot(e.x-t.xs[s-1],e.y-t.ys[s-1]);if(a<.008)return;if(a>.03){const c=Math.ceil(a/.02),u=t.xs[s-1],v=t.ys[s-1];for(let h=1;h<c;h++)xe(t,{x:u+(e.x-u)*h/c,y:v+(e.y-v)*h/c});if(P!=="cut")return}}const n=t.xs.length,r=n?Math.hypot(e.x-t.xs[n-1],e.y-t.ys[n-1]):0;if(n&&r<.004)return;t.len+=r,t.xs.push(e.x),t.ys.push(e.y),t.ss.push(t.len),t.bs.push(p);const i=n?(e.x-t.xs[n-1])/(r||1):1,l=n?(e.y-t.ys[n-1])/(r||1):0;t.strip?.push(e.x,e.y,t.len,p,i,l),t.rod?.push(e.x,e.y,t.len,p,i,l),o.tension+=r,o.dirty=!0,y===3&&(wt+=r*.9),Qt(o,e)},Qt=(t,e)=>{t.tension<_s[y]||P!=="cut"||(V&&(V=null),O=null,en(t,e))},ts=(t,e,o,s=22,n=0,r=Math.random)=>Array.from({length:s},(i,l)=>{const a=l/s*Math.PI*2,c=o*(1+(r()-.5)*n);return{x:t+Math.cos(a)*c,y:e+Math.sin(a)*c}}),Xs=(t,e,o=.004)=>{const s=ae(o),n=[...e,e[0]];let r=0;n.forEach((i,l)=>{l&&(r+=Math.hypot(i.x-n[l-1].x,i.y-n[l-1].y)),s.xs.push(i.x),s.ys.push(i.y),s.ss.push(r),s.bs.push(p)}),s.len=r,t.cuts.push(s)},es=(t,e,o,s,n,r,i,l)=>{for(let a=0;a<n;a++){const c=(a+l()*.7)/n*Math.PI*2,u=ae(t.kind==="glass"?.0025:.003,!0);let v=Math.cos(c),h=Math.sin(c),f=e+v*s,d=o+h*s;const m=r+l()*i;let x=0;for(;x<m;){u.xs.push(f),u.ys.push(d),u.ss.push(x),u.bs.push(p);const M=(l()-.5)*(t.kind==="glass"?.1:.6),w=v*Math.cos(M)-h*Math.sin(M),N=v*Math.sin(M)+h*Math.cos(M);v=w,h=N,f+=v*.012,d+=h*.012,x+=.012}u.len=x,u.t0=p,u.dur=.08+m*.9,t.cuts.push(u)}},ss=(t,e,o)=>{const s=rt(Math.floor(p*997)+1),n=(t.kind==="glass"?.018:t.kind==="board"?.04:.032)*o,r=ts(e.x,e.y,n,22,t.kind==="glass"?.5:.25,s);t.fills.push(r),Xs(t,r),es(t,e.x,e.y,n,t.kind==="glass"?8:5,t.kind==="glass"?.08*o:.02*o,t.kind==="glass"?.25*o:.06*o,s);const i=t.kind==="glass"?4:1;for(let l=0;l<i;l++){const a=i===1?r:ts(e.x+(s()-.5)*n,e.y+(s()-.5)*n,n*.45,5,.6,s),c=i===1?e:{x:a.reduce((u,v)=>u+v.x,0)/a.length,y:a.reduce((u,v)=>u+v.y,0)/a.length};et.push(_t(t,a,c.x,c.y,new F((s()-.5)*.5,(s()-.5)*.5,.9+.5*o+s()*.3),new F(s()-.5,s()-.5,0).normalize(),(5+s()*5)*(s()<.5?-1:1),0,4.2))}t.tension+=.28*o,t.energy=Math.min(6,t.energy+1.2*o),t.dirty=!0,$t((s()-.5)*.04*o,(s()-.5)*.04*o),Qt(t,e)},Ys=(t,e)=>{const o=[];for(let i=0;i<e.xs.length;i+=2)o.push({x:e.xs[i],y:e.ys[i]});if(o.length<6)return;const s=o.reduce((i,l)=>i+l.x,0)/o.length,n=o.reduce((i,l)=>i+l.y,0)/o.length;t.fills.push(o);const r=rt(Math.floor(p*991));et.push(_t(t,o,s,n,new F(0,0,1.25),new F(r()-.5,r()-.5,0).normalize(),3.2,.06,3.4)),t.tension+=e.len*.5,t.energy=Math.min(6,t.energy+2),t.dirty=!0,$t(0,-.05)},Zs=(t,e,o)=>{const s=e.xs.length;if(s<4)return;e.heal=1.7,t.dirty=!0;const n=[],r=[];for(let h=0;h<s;h++){const f=Math.max(0,h-1),d=Math.min(s-1,h+1);let m=e.xs[d]-e.xs[f],x=e.ys[d]-e.ys[f];const M=Math.hypot(m,x)||1;m/=M,x/=M;const w=e.w*Fs(e.ss[h]/e.len)*Math.min(1,e.len/.45)*1.6;n.push({x:e.xs[h]-x*w,y:e.ys[h]+m*w}),r.push({x:e.xs[h]+x*w,y:e.ys[h]-m*w})}const i=[...n,...r.reverse()],l=e.xs.reduce((h,f)=>h+f,0)/s,a=e.ys.reduce((h,f)=>h+f,0)/s,c=(e.xs[s-1]-e.xs[0])/(e.len||1),u=(e.ys[s-1]-e.ys[0])/(e.len||1),v=Math.min(1.6,o*.18);et.push(_t(t,i,l,a,new F(c*v,u*v,1.5),new F(c,u,0).normalize(),9,0,3)),t.energy=Math.min(6,t.energy+2.5),t.tension+=e.len*.4,$t(c*.06,u*.05)};let V=null;const ns=t=>{const e=ot();if(!e||P!=="cut")return;const o={x:t.x,y:t.y,a:.004,tr:-1};e.presses.push(o),V={t0:p,p0:t,moved:!1,cut:null,press:o,drag:null,lastP:t,lastT:p,lastRip:p}},os=t=>{const e=V;if(!e)return;const o=ot();if(!(!o||P!=="cut")&&(!e.moved&&Math.hypot(t.x-e.p0.x,t.y-e.p0.y)>.02&&(e.moved=!0,e.press.tr=p,e.press.a=Math.max(e.press.a,.01),e.cut=$s(),e.cut&&xe(e.cut,e.p0),e.drag={x:t.x,y:t.y,a:.016,tr:-1},o.presses.push(e.drag)),e.moved&&e.cut&&V===e)){xe(e.cut,t);const s=Math.max(1/120,p-e.lastT),n=Math.hypot(t.x-e.lastP.x,t.y-e.lastP.y)/s;if(o.energy=Math.min(6,o.energy+n*s*1.4),e.drag&&(e.drag.x=t.x,e.drag.y=t.y,e.drag.a=Math.min(.03,.01+n*.006)),p-e.lastRip>.22&&n>.3){if(o.presses.push({x:t.x,y:t.y,a:Math.min(.025,.008+n*.004),tr:p}),e.drag){const r=o.presses.indexOf(e.drag);r>=0&&o.presses.splice(r,1),o.presses.push(e.drag)}e.lastRip=p}e.lastP=t,e.lastT=p}},as=()=>{const t=V;if(V=null,!t)return;t.press.tr<0&&(t.press.tr=p),t.drag&&(t.drag.tr=p);const e=ot();if(!e||P!=="cut")return;const o=p-t.t0;if(!t.moved){o<.3?ss(e,t.p0,1):o>1.1?ss(e,t.p0,2.4):(e.tension+=.15,Qt(e,t.p0));return}const s=t.cut;if(!s||s.xs.length<2)return;const n=s.xs.length,r=Math.hypot(s.xs[0]-s.xs[n-1],s.ys[0]-s.ys[n-1]),i=s.len/Math.max(o,.05);s.len>.35&&r<Math.max(.09,s.len*.14)?Ys(e,s):i>2&&s.len>.18&&(e.kind==="photo"||e.kind==="floor")&&Zs(e,s,i),Qt(e,{x:s.xs[n-1],y:s.ys[n-1]})};let bt=!1,Dt=0,ye=0,vt=-10;const rs=t=>{const e=ot();if(!e)return null;const o=A.getBoundingClientRect();return Ks(t.clientX-o.left,t.clientY-o.top,e.z)},is=t=>{if(y>=4)return;bt=!0,vt=p,O=null,V&&(V.press.tr=p,V=null),Dt=t.clientX,ye=t.clientY,g.setPointerCapture?.(t.pointerId);const e=rs(t);e&&ns(e)},ls=t=>{if(bt&&$t((t.clientX-Dt)*7e-4,-(t.clientY-ye)*6e-4),ye=t.clientY,!bt){Dt=t.clientX;return}vt=p,y===3&&(pe+=(t.clientX-Dt)*4e-5),Dt=t.clientX;const e=rs(t);e&&os(e)},Jt=()=>{bt&&(bt=!1,vt=p,as())};g.addEventListener("pointerdown",is),g.addEventListener("pointermove",ls),g.addEventListener("pointerup",Jt),g.addEventListener("pointercancel",Jt);let O=null,te=0;const cs=["stroke","tap","loop","flick","taps","hold","stroke","flick","loop","scribble"],Qs=()=>{const t=rt(100+te*7+y*31+nt*101),e=cs[(te*3+y*2+nt*5+Math.floor(t()*3))%cs.length];te++;const o=y===3?.85:1,s=Ut/2*.85*o,n=Nt/2*.75*o,r=()=>({x:(t()*2-1)*s*.8,y:(t()*2-1)*n*.8});let i=[],l=.9,a=0;if(e==="stroke"||e==="scribble"){const c=t()<.5?-1:1,u={x:c*s*(.4+t()*.6),y:(t()*2-1)*n},v={x:-c*s*(.3+t()*.6),y:(t()*2-1)*n},h={x:u.x*.2+(t()-.5)*.6,y:u.y+(t()-.5)*1.2},f={x:v.x*.2+(t()-.5)*.6,y:v.y+(t()-.5)*1.2};for(let d=0;d<=60;d++){const m=d/60,x=1-m,M=e==="scribble"?Math.sin(d*1.7)*.06:0;i.push({x:x*x*x*u.x+3*x*x*m*h.x+3*x*m*m*f.x+m*m*m*v.x+M,y:x*x*x*u.y+3*x*x*m*h.y+3*x*m*m*f.y+m*m*m*v.y+M*.6})}l=e==="scribble"?1.2:.95}else if(e==="flick"){const c=r(),u=t()*Math.PI*2,v=.45+t()*.35;for(let h=0;h<=10;h++)i.push({x:c.x+Math.cos(u)*v*(h/10),y:c.y+Math.sin(u)*v*(h/10)});l=.13}else if(e==="loop"){const c=r(),u=.14+t()*.12,v=.8+t()*.5;for(let h=0;h<=40;h++){const f=h/40*Math.PI*2.04;i.push({x:c.x+Math.cos(f)*u*v,y:c.y+Math.sin(f)*u})}l=.85}else e==="hold"?(i=[r()],l=.05,a=1.25):(i=[r()],l=.05,a=.04);O={pts:i,t0:p,dur:l,hold:a,i:0,downed:!1},e==="taps"&&(Lt=3+Math.floor(t()*3))};let Lt=0;const Js=()=>{const t=O;if(!t)return;t.downed||(t.downed=!0,ns(t.pts[0]));const e=q((p-t.t0)/t.dur),o=Math.floor(e*(t.pts.length-1));for(;O===t&&t.i<=o;)os(t.pts[t.i++]);if(O===t&&p-t.t0>=t.dur+t.hold&&(as(),O=null,vt=p-(Lt>0?1.15:.85),Lt>0)){Lt--;const s=rt(te*13+Lt);O={pts:[{x:(s()*2-1)*Ut*.32,y:(s()*2-1)*Nt*.32}],t0:p+.12,dur:.05,hold:.04,i:0,downed:!1}}},tn=[["shatter","sink"],["shatter","peel"]],en=(t,e)=>{if(O=null,y===3)return nt>=1?on():(L="floor",we(t,e));if(t.kind==="glass")return L="shatter",we(t,e);let o=tn[nt%2][y]??"shatter";if(o==="peel"&&t.kind!=="photo"&&(o="sink"),L=o,o==="shatter")return we(t,e);Ot.x=e.x,Ot.y=e.y,hs()};let us={x:0,y:0};const we=(t,e)=>{P="crack",z=0,us=e;const o=rt(y*13+nt*7+3),s=[];for(const n of t.cuts)if(!(n.crack||n.len<.12))for(const r of[0,1]){const i=n.xs.length,l=r?i-1:0,a=r?Math.max(0,i-6):Math.min(i-1,5);let c=n.xs[l]-n.xs[a],u=n.ys[l]-n.ys[a];const v=Math.hypot(c,u)||1;c/=v,u/=v;const h=ae(t.kind==="glass"?.003:.0035,!0);let f=n.xs[l],d=n.ys[l],m=0;const x=t.kind==="glass"?0:.006;for(;Math.abs(f)<t.w/2+.05&&Math.abs(d)<t.h/2+.05&&m<6;){h.xs.push(f),h.ys.push(d),h.ss.push(m),h.bs.push(p);const M=(o()-.5)*(t.kind==="glass"?.05:.5),w=c*Math.cos(M)-u*Math.sin(M),N=c*Math.sin(M)+u*Math.cos(M);c=c*.8+w*.2,u=u*.8+N*.2;const C=Math.hypot(c,u);c/=C,u/=C,f+=c*.02+(o()-.5)*x,d+=u*.02+(o()-.5)*x,m+=.02}h.len=m,h.t0=p+o()*.08,h.dur=.32+m*.05,s.push(h)}s.length||es(t,e.x,e.y,.02,5,2,.5,o),t.cuts.push(...s),t.dirty=!0},hs=()=>{const t=ot();P="fall",z=0;const e=t.kind==="glass";if(Kt.copy(B.position),Wt.copy(K),(L==="shatter"||L==="floor")&&(et.push(...Vs(t,us,e?{speed:.6,spin:1.6}:{speed:1,spin:1.1})),t.mesh.visible=!1,L==="shatter"&&(t.group.userData.fall={t:0})),L==="peel"){const o=[[1,1],[-1,1],[1,-1],[-1,-1]][nt%4],s=new j(o[0]*t.w,o[1]*t.h).normalize();t.mat.uniforms.uPeelDir.value.copy(s),t.group.userData.peel={from:Math.abs(s.x)*t.w*.5+Math.abs(s.y)*t.h*.5},t.mat.uniforms.uPeel.value=t.group.userData.peel.from}L==="floor"&&(dt.visible=!1,nt++,$e(lt-pt)),ve=e?3:2,jt(e?"drop":"chorus"),Ye(t.kind==="photo"?"rgba(236,233,226,0.9)":t.kind==="board"?"rgba(150,140,130,0.9)":t.kind==="glass"?"rgba(170,230,240,0.9)":"rgba(220,235,255,0.9)")},sn=()=>L==="floor"||ot()?.kind==="glass"?1.9:L==="peel"?1.7:L==="sink"?1.6:1.3,nn=()=>{if(L==="floor")y=0,dt.visible=!0,T.mesh.visible=!0;else{const t=R[y];t.gone=!0,t.mesh.visible=!1,L!=="shatter"&&(t.group.visible=!1),y++}P="cut",z=0,vt=p-.6,jt(y===3?"C":y%2?"B":"A"),y===3&&Ht()},on=()=>{y=4,P="fall",z=0,jt("C"),Ht(),Ye("rgba(220,235,255,0.9)")},fs=new Ts,an=new F(0,0,1),rn=new F(ut.x,ut.y,0).normalize();let be=0,ds=!1;const ms=t=>{p+=t,z+=t,V&&!V.moved&&V.press.tr<0&&(V.press.a=Math.min(.055,.004+(p-V.t0)*.05)),Pe&&!bt&&!O&&P==="cut"&&y<=3&&p-vt>(p<2?1.1:1.25)&&Qs(),O&&p>=O.t0&&Js(),(y===3||y===2)&&(wt+=t*.07,wt>=1&&(wt=0,Pt=(Pt+1)%St.length,Oe()),ft.uniforms.uM.value=wt),dt.rotation.z+=t*.12,P==="crack"&&z>(ot()?.kind==="glass"?.42:.55)&&hs();for(const s of R){const n=s.group.userData.peel;if(!n||P!=="fall")continue;const r=gt(q(z/1.5));s.mat.uniforms.uPeel.value=At(n.from,-n.from-.6,r)}if(P==="fall"&&L==="sink"&&y<=2){const s=1+7*$(0,.7,z);for(const n of R[y].cuts)n.heal=s;R[y].dirty=!0}js(),it.updateMatrixWorld(),R.forEach((s,n)=>{!s.gone&&!s.group.userData.fall&&!(P==="fall"&&n===y&&L!=="peel"&&L!=="sink")&&(s.mesh.visible=n<=y+1||y===3),!s.gone&&s.mesh.visible&&s.update()}),T.update();for(const s of R)s.kind==="photo"&&(s.mat.uniforms.uGlow.value=.32+.12*Math.sin(p*1.4));T.mat.uniforms.uGlow.value=.3+.1*Math.sin(p*1.4);for(const s of R)for(const n of s.cuts)n.strip?.update(n.len),n.rod?.update(n.len);for(const s of R){const n=s.group.userData.fall;if(!n)continue;n.t+=t;const r=Math.max(0,n.t-.15);s.group.position.z=(s.group.userData.z0??(s.group.userData.z0=s.group.position.z))-1.3*r*r-.2*r,s.group.position.x=ut.x*r*.9,s.group.position.y=ut.y*r*.9,s.group.rotation.z=r*.25,n.t>3&&(s.group.visible=!1,delete s.group.userData.fall)}if(et=et.filter(s=>{s.t+=t;const n=s.t-s.delay;if(n<0)return!0;s.vel.z-=s.g*t,s.mesh.position.addScaledVector(s.vel,t),s.mesh.quaternion.premultiply(new Ts().setFromAxisAngle(s.axis,s.spin*t));const r=s.z0-s.mesh.position.z,l=s.mats[0].uniforms.uKind.value===2?1-$(ne*.75,ne*1.05,r):1-$(pt*.3,pt*.8,r);for(const a of s.mats)a.uniforms.uAlpha.value=q(l);return n>5||l<=0?(it.remove(s.mesh),s.mesh.geometry.dispose(),s.mats.forEach(a=>a.dispose()),!1):!0}),P==="fall"&&y<=3&&z>sn()&&nn(),y===4){const s=gt(q((z-.15)/1.5));fs.setFromAxisAngle(rn,Math.PI*s),T.group.quaternion.setFromAxisAngle(an,-2*Bt*s).multiply(fs),ft.uniforms.uFlat.value=$(0,.45,z),ft.uniforms.uAlpha.value=.6*(1-$(.3,.9,z));for(const n of T.cuts)n.heal=1-$(0,.7,z);T.fills=z>.4?[]:T.fills,T.dirty=!0,T.mat.uniforms.uFront.value=At(.55,1,$(1.2,1.9,z)),z>2&&!ds&&(ds=!0,y=5,ln())}const e=R.findIndex(s=>s.kind==="glass");(y<=2&&e>=0&&!R[e].gone&&y>=e-1||et.some(s=>s.mats[0].uniforms.uKind.value===2))&&(B.layers.set(1),b.setRenderTarget(Tt),b.clear(),b.render(it,B),b.setRenderTarget(null)),B.layers.set(0),(y>=3||y===2&&P==="fall")&&B.layers.enable(1),b.render(it,B),ve>0?(g.classList.add("is-flash"),ve--):g.classList.remove("is-flash")},vs=()=>{be=requestAnimationFrame(vs);const t=performance.now(),e=Math.min(.05,(t-ue)/1e3);ue=t,ce||ms(e)},ln=()=>{setTimeout(()=>{W(),g.classList.remove("is-live"),X.replaceChildren()},ce?0:60)};let ps=!1;const gs=()=>{ps||(ps=!0,De(),Ws(),tt.forEach(t=>t.tex&&(t.tex.needsUpdate=!0)),document.fonts?.ready.then(()=>Ht()),ue=performance.now(),be=requestAnimationFrame(vs))};We.then(gs);const cn=setTimeout(gs,2500);return window.__depth={freeze:t=>ce=t,auto:t=>Pe=t,step:(t=1,e=1/60)=>{for(let o=0;o<t;o++)ms(e)},jump:t=>{for(let e=0;e<t&&e<3;e++)R[e].gone=!0,R[e].mesh.visible=!1,R[e].group.visible=!1;y=t,P="cut",z=0,vt=p,t>=3&&Ht()},dbg:()=>({scene:it,floor:T,sheets:R,camera:B,pieces:et,snapCv:Ft,backCv:Rt,lineMat:ft}),state:()=>({stage:y,cycle:nt,phase:P,mode:L,phaseT:z,now:p,tension:ot()?.tension??0,pieces:et.length,objI:Pt,morph:wt}),ready:()=>We},()=>{cancelAnimationFrame(be),clearTimeout(cn),g.removeEventListener("pointerdown",is),g.removeEventListener("pointermove",ls),g.removeEventListener("pointerup",Jt),g.removeEventListener("pointercancel",Jt),R.forEach(t=>t.dispose()),T.dispose(),et.forEach(t=>it.remove(t.mesh)),Tt.dispose(),b.dispose(),delete document.documentElement.dataset.sec}}let Fe;const Ps=()=>{Fe?.(),Fe=void 0,document.documentElement.classList.remove("depth-on")},Fn=()=>{const g=document.querySelector("[data-list-filters]"),W=document.querySelector("[data-list]"),A=document.querySelector("[data-empty]");if(!g||!W||g.dataset.bound)return;g.dataset.bound="1";let X="all",ht="all";const re=()=>{let xt=0;W.querySelectorAll("li").forEach(b=>{const H=(X==="all"||(b.dataset.domain||"").split(" ").includes(X))&&(ht==="all"||b.dataset.stance===ht);b.hidden=!H,H&&xt++}),A&&(A.hidden=xt>0),g.querySelectorAll("[data-d]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.d===X))),g.querySelectorAll("[data-s]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.s===ht)))};g.addEventListener("click",xt=>{const b=xt.target.closest("button");b&&(b.dataset.d!==void 0&&(X=b.dataset.d),b.dataset.s!==void 0&&(ht=b.dataset.s),re())})};document.addEventListener("astro:page-load",()=>{Ps(),Fn();const g=document.querySelector("[data-depth-root]"),W=()=>document.documentElement.classList.remove("depth-pre","depth-on");if(!g||window.matchMedia("(prefers-reduced-motion: reduce)").matches||!document.createElement("canvas").getContext("webgl2"))return W();document.documentElement.classList.add("depth-on"),g.classList.add("is-live"),Fe=zn(g,W)});document.addEventListener("astro:before-swap",Ps);
