import{W as ia,L as sa,S as dt,P as la,D as ca,A as ua,T as va,a as ma,C as pa,N as Nt,R as Gt,b as Me,B as q,M as X,V as ue,c as $t,d as Ue,e as qt,I as It,f as Qe,g as Ot,h as Ht,i as ht,j as fa,k as da,H as ha,O as Xt,l as gt,m as Yt,G as Y,n as Zt,o as Jt,p as Se,q as ga,r as xa,s as wa,t as ya,u as ba}from"./three.module.DIYsmzfB.js";import{S as Aa,m as Ma,M as Sa}from"./BufferGeometryUtils.CgCssDXt.js";const Qt=100,Pa=16,d=4e4,U="vec3(0.957, 0.945, 0.914)",ea=["antiquecamera","boombox","fox","corset","sheenchair","glassvaseflowers"],Fa=`
float h31(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(mix(h31(i), h31(i+vec3(1,0,0)), f.x), mix(h31(i+vec3(0,1,0)), h31(i+vec3(1,1,0)), f.x), f.y),
             mix(mix(h31(i+vec3(0,0,1)), h31(i+vec3(1,0,1)), f.x), mix(h31(i+vec3(0,1,1)), h31(i+vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec3 p){ return n3(p) * 0.6 + n3(p * 2.03 + 7.1) * 0.3 + n3(p * 4.1 + 3.3) * 0.1; }
vec3 flow(vec3 p, float t){ return vec3(n3(p + vec3(0.0, t, 9.1)) - n3(p + vec3(5.2, -t, 0.0)), n3(p + vec3(t, 3.3, 0.0)) - n3(p + vec3(0.0, 8.7, t)), n3(p + vec3(1.7, 0.0, -t)) - n3(p + vec3(-t, 4.4, 2.2))); }
vec2 cover(vec2 uv, float pa, float ta){ return pa > ta ? vec2(uv.x, (uv.y - 0.5) * ta / pa + 0.5) : vec2((uv.x - 0.5) * pa / ta + 0.5, uv.y); }
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
// 指のまわりだけ 1 になる(d は指からの距離)。
float near(float d, float r){ return uTouchK * exp(-d * d / (r * r)); }
`,za=`vec3 touchL(){ return (inverse(modelMatrix) * vec4(uTouch, 1.0)).xyz; }
`;function Ca(R){const aa=R.querySelector("[data-canvas]"),wt=R.querySelector("[data-label]"),et=R.dataset.base??"",yt=JSON.parse(R.dataset.photos??"[]"),bt=new URLSearchParams(location.search),At=bt.get("auto")!=="0";let ve=!1;const F=new ia({canvas:aa,antialias:!0,alpha:!1});F.outputColorSpace=sa,F.setClearColor(0,1);const oe=new dt,I=new la(35,1,.1,100),Mt=new ca(16777215,2.6);Mt.position.set(2,3,4),oe.add(Mt,new ua(16777215,.25));const A={uTime:{value:0},uBeat:{value:0},uPulse:{value:0},uBar:{value:0},uRes:{value:new Se(1,1)},uPtr:{value:new Se(0,0)},uTouch:{value:new ue},uTouchK:{value:0},tA:{value:null},tB:{value:null},tAtlas:{value:null},uAspA:{value:.8},uAspB:{value:.8},uAsp:{value:1},uMeanA:{value:.5},uAtlasN:{value:1}},St=`uniform float uTime, uBeat, uPulse, uBar, uAspA, uAspB, uAsp, uMeanA, uTouchK, uAtlasN; uniform vec2 uRes, uPtr; uniform vec3 uTouch; uniform sampler2D tA, tB, tAtlas;
${Fa}`,y=(e,t,o={},a={})=>new gt({uniforms:{...A,...o},vertexShader:St+za+e,fragmentShader:St+t,...a}),tt={blending:ya,depthWrite:!1,depthTest:!1,transparent:!0},Z={side:Jt},me="varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",g=(e,t=3)=>new $t(e,t),pe=e=>{const t=Math.max(0,Math.min(1,e));return t*t*(3-2*t)},Pe=new Float32Array(d).map(()=>Math.random()),u=[],oa=new va,_=[],Le=new ma(new Uint8Array([40,40,40,255]),1,1);Le.needsUpdate=!0,A.tA.value=Le,A.tB.value=Le,A.tAtlas.value=Le;let at=0;const Pt=()=>{if(!_.length)return;const e=_.length,t=(at%e+e)%e,o=_[t],a=_[(t+1)%e];A.tA.value=o,A.tB.value=a,A.uAspA.value=o.image.width/o.image.height,A.uAspB.value=a.image.width/a.image.height,A.uMeanA.value=o.userData.mean??.5},J=384,Fe=256,ze=document.createElement("canvas"),fe=new pa(ze);fe.colorSpace=Nt,fe.wrapS=Gt,fe.minFilter=Me,fe.generateMipmaps=!1;const ot=Math.max(1,Math.min(12,yt.length));ze.width=J*ot,ze.height=Fe;const na=()=>{const e=ze.getContext("2d");_.forEach((t,o)=>{const a=t.image,n=a.width/a.height,s=J/Fe,r=n>s?a.height*s:a.width,i=n>s?a.height:a.width/s;e.drawImage(a,(a.width-r)/2,(a.height-i)/2,r,i,o*J,0,J,Fe)});for(let t=_.length;t<ot;t++)e.drawImage(ze,t%_.length*J,0,J,Fe,t*J,0,J,Fe);fe.needsUpdate=!0,A.tAtlas.value=fe,A.uAtlasN.value=ot};yt.slice(0,12).forEach(e=>oa.load(e,t=>{if(!ve){t.colorSpace=Nt,t.minFilter=Me,t.generateMipmaps=!1;try{const o=document.createElement("canvas");o.width=o.height=16;const a=o.getContext("2d");a.drawImage(t.image,0,0,16,16);const n=a.getImageData(0,0,16,16).data;let s=0;for(let r=0;r<n.length;r+=4)s+=(n[r]*.299+n[r+1]*.587+n[r+2]*.114)/255;t.userData.mean=s/256}catch{t.userData.mean=.5}_.push(t),_.length<=2&&Pt(),na(),u.forEach(o=>o.fill?.())}}));const O=.3;let Be=[];for(let e=0;e<=500;e++){const t=e/500*Math.PI*2*.94+.2;Be.push([.82*Math.sin(5*t+.6),1.12*Math.sin(4*t)])}const L=500,B=new Float32Array(L),E=new Float32Array(L),Ee=new Float32Array(L),De=new Float32Array(L);let Ce=1;function nt(e){const t=[0];for(let a=1;a<e.length;a++)t.push(t[a-1]+Math.hypot(e[a][0]-e[a-1][0],e[a][1]-e[a-1][1]));Ce=Math.max(.2,t[t.length-1]);let o=0;for(let a=0;a<L;a++){const n=a/(L-1)*Ce;for(;o<e.length-2&&t[o+1]<n;)o++;const s=(n-t[o])/Math.max(1e-6,t[o+1]-t[o]);B[a]=e[o][0]+(e[o+1][0]-e[o][0])*s,E[a]=e[o][1]+(e[o+1][1]-e[o][1])*s}for(let a=0;a<3;a++){let n=B[0],s=E[0];for(let r=1;r<L-1;r++){const i=(n+B[r]*2+B[r+1])/4,l=(s+E[r]*2+E[r+1])/4;n=B[r],s=E[r],B[r]=i,E[r]=l}}for(let a=0;a<L;a++){const n=Math.max(0,a-2),s=Math.min(L-1,a+2),r=B[s]-B[n],i=E[s]-E[n],l=Math.hypot(r,i)||1;Ee[a]=-i/l,De[a]=r/l}}const rt=(e,t)=>{const o=Math.max(0,Math.min(1,e))*(L-1),a=Math.min(L-2,Math.floor(o)),n=o-a;return t[0]=B[a]+(B[a+1]-B[a])*n,t[1]=E[a]+(E[a+1]-E[a])*n,t[2]=Ee[a]+(Ee[a+1]-Ee[a])*n,t[3]=De[a]+(De[a+1]-De[a])*n,t};nt(Be);const j=[];let ne=0;const We=400,re=8,de=new q,Q={name:"帯",geo:de,p:new Float32Array(d*3),n:new Float32Array(d*3)};function Ft(e,t,o,a){rt(e,a);const n=.28*Math.sin(e*9+1)+.14*Math.sin(e*23),s=1.1*Math.sin(e*12+.5)+.5*Math.sin(e*31),r=Math.cos(s),i=Math.sin(s);o[0]=a[0]+a[2]*t*O*1.25*r,o[1]=a[1]+a[3]*t*O*1.25*r,o[2]=n+t*O*1.25*i,o[3]=-a[2]*i,o[4]=-a[3]*i,o[5]=r}function zt(){const e=new Float32Array((We+1)*(re+1)*3),t=[],o=[0,0,0,0,0,0],a=[0,0,0,0];for(let n=0;n<=We;n++)for(let s=0;s<=re;s++)Ft(n/We,s/re-.5,o,a),e.set([o[0],o[1],o[2]],(n*(re+1)+s)*3);for(let n=0;n<We;n++)for(let s=0;s<re;s++){const r=n*(re+1)+s,i=r+re+1;t.push(r,i,r+1,r+1,i,i+1)}de.setAttribute("position",g(e)),de.setIndex(t),de.computeVertexNormals(),de.computeBoundingSphere();for(let n=0;n<d;n++)Ft(Math.random(),Math.random()-.5,o,a),Q.p.set([o[0],o[1],o[2]],n*3),Q.n.set([o[3],o[4],o[5]],n*3)}zt(),j.push(Q);const ie=()=>{const e=j[ne];u.forEach(t=>t.subj?.(e))},ra=e=>{const t=j.map((o,a)=>a).filter(o=>(!e||j[o].geo)&&o!==ne);t.length&&(ne=t[Math.floor(Math.random()*t.length)]),ie()};fetch(`${et}/lab/deck/pendant.stl`).then(e=>e.arrayBuffer()).then(e=>{if(ve)return;let t=new Aa().parse(e);t.deleteAttribute("normal"),t=Ma(t,1e-4),t.rotateX(-Math.PI/2),t.center(),t.computeBoundingBox();const o=2.4/(t.boundingBox.max.y-t.boundingBox.min.y);t.scale(o,o,o),t.computeVertexNormals();const a={name:"ペンダント",geo:t,p:new Float32Array(d*3),n:new Float32Array(d*3)},n=new Sa(new X(t)).build(),s=new ue,r=new ue;for(let i=0;i<d;i++)n.sample(s,r),a.p.set([s.x,s.y,s.z],i*3),a.n.set([r.x,r.y,r.z],i*3);j.push(a),ne===0&&ie()}),fetch(`${et}/lab/deck/puck.bin`).then(e=>e.arrayBuffer()).then(e=>{if(ve)return;const t=new Int16Array(e),o={name:"像",geo:null,p:new Float32Array(d*3),n:new Float32Array(d*3)};for(let a=0;a<d;a++)for(let n=0;n<3;n++)o.p[a*3+n]=t[a*6+n]/32e3*2.4,o.n[a*3+n]=t[a*6+3+n]/32e3;j.push(o),ne===0&&ie()}),ea.forEach(e=>fetch(`${et}/lab/deck/${e}.bin`).then(t=>t.arrayBuffer()).then(t=>{if(ve)return;const[o,a]=new Uint32Array(t,0,2),n=new Int16Array(t,8,o*3),s=new Uint16Array(t,8+o*6,a);let r=8+o*6+a*2;(o*6+a*2)%4&&(r+=2);const i=new Int16Array(t,r,d*6),l=new Float32Array(o*3);for(let m=0;m<o*3;m++)l[m]=n[m]/32e3*1.25;const v=new q;v.setAttribute("position",g(l)),v.setIndex(new $t(new Uint16Array(s),1)),v.computeVertexNormals(),v.computeBoundingSphere();const c={name:e,geo:v,p:new Float32Array(d*3),n:new Float32Array(d*3)};for(let m=0;m<d;m++)for(let x=0;x<3;x++)c.p[m*3+x]=i[m*6+x]/32e3*1.25,c.n[m*3+x]=i[m*6+3+x]/32e3;j.push(c),ne===0&&ie()}));const se=(e,t)=>{const o=new X(de,e);return o.frustumCulled=!1,t.add(o),a=>{a.geo&&(o.geometry=a.geo)}},ke="varying vec3 vN, vP, vW, vV, vT; void main(){ vP = position; vT = touchL(); vN = normalize(normalMatrix * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 mv = viewMatrix * w; vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",Te="varying vec3 vN, vP, vW, vV, vT;",it=(e,t="position")=>o=>{e.setAttribute(t,g(o.p)),e.setAttribute("aN",g(o.n))};{const a=new q,n=new Float32Array(10507*3),s=new Float32Array(10507*3),r=new Float32Array(10507*2),i=[];for(let f=0;f<=1500;f++)for(let h=0;h<=6;h++)r.set([f/1500,h/6-.5],(f*7+h)*2);for(let f=0;f<1500;f++)for(let h=0;h<6;h++){const w=f*7+h,G=w+6+1;i.push(w,G,w+1,w+1,G,G+1)}a.setAttribute("position",g(n)),a.setAttribute("aWrap",g(s)),a.setAttribute("aSV",g(r,2)),a.setIndex(i);const l=96,v=64,c=new Float32Array(l*v);let m=Q;const x=y(`
      attribute vec3 aWrap; attribute vec2 aSV; uniform float uW, uRot, uRep; varying vec2 vUv; varying vec3 vW; varying float vK;
      void main(){
        // 巻き付きは、帯の端から順に進む。
        float w = smoothstep(0.0, 1.0, clamp(uW * 1.8 - 0.8 * aSV.x, 0.0, 1.0));
        vec3 b = aWrap; b.xz = rot(uRot) * b.xz;
        vec3 p = mix(position, b, w);
        p.z += sin(w * 3.1416) * (0.5 + 0.4 * sin(aSV.x * 40.0));          // 移る途中は、手前に浮く
        p += vec3(0.0, 0.0, 0.05) * uPulse * sin(aSV.x * 60.0 + uTime * 4.0) * (1.0 - w);
        float nf = near(distance(p, uTouch), 0.45); p.z += nf * 0.35;       // 指のまわりが、持ち上がる
        vUv = vec2(aSV.x * uRep, aSV.y + 0.5); vK = w;
        vec4 wp = modelMatrix * vec4(p, 1.0); vW = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,`varying vec2 vUv; varying vec3 vW; varying float vK;
      void main(){
        vec3 n = normalize(cross(dFdx(vW), dFdy(vW)));
        float lit = 0.55 + 0.45 * abs(dot(n, normalize(vec3(0.3, 0.5, 0.8))));
        vec3 c = texture2D(tAtlas, vec2(vUv.x / uAtlasN, vUv.y)).rgb;
        gl_FragColor = vec4(c * mix(1.0, lit, vK), 1.0);
      }`,{uW:{value:0},uRot:{value:0},uRep:{value:20}},Z),N=new X(a,x);N.frustumCulled=!1;const K=[0,0,0,0],Ze=()=>{for(let f=0;f<=1500;f++){rt(f/1500,K);for(let h=0;h<=6;h++){const w=(h/6-.5)*O;n.set([K[0]+K[2]*w,K[1]+K[3]*w,f/1500*.2],(f*7+h)*3)}}a.attributes.position.needsUpdate=!0,x.uniforms.uRep.value=Ce/(O*1.5)},te=()=>{c.fill(0);const f=m!==Q?m:j.find(p=>p!==Q)??m;let h=1e9,w=-1e9;for(let p=0;p<d;p++){const b=f.p[p*3+1];b<h&&(h=b),b>w&&(w=b)}for(let p=0;p<d;p++){const b=f.p[p*3],S=f.p[p*3+1],P=f.p[p*3+2],M=Math.min(l-1,Math.floor((Math.atan2(P,b)/(Math.PI*2)+1)%1*l)),T=Math.min(v-1,Math.floor((S-h)/(w-h+1e-6)*v)),k=Math.hypot(b,P);k>c[T*l+M]&&(c[T*l+M]=k)}for(let p=0;p<3;p++){const b=c.slice();for(let S=0;S<v;S++)for(let P=0;P<l;P++){let M=0,T=0,k=0;for(let Ae=-1;Ae<=1;Ae++)for(let ae=-1;ae<=1;ae++){const ce=b[Math.max(0,Math.min(v-1,S+Ae))*l+(P+ae+l)%l];ce>0&&(M+=ce,T++,ce>k&&(k=ce))}c[S*l+P]=T?b[S*l+P]>0?M/T*.5+k*.5:M/T:0}}const G=(p,b)=>{const S=(p/(Math.PI*2)%1+1)%1*l,P=Math.max(0,Math.min(v-1.001,(b-h)/(w-h+1e-6)*v-.5)),M=Math.floor(S)%l,T=(M+1)%l,k=Math.floor(P),Ae=Math.min(v-1,k+1),ae=S-Math.floor(S),ce=P-k;return Math.max(.06,(c[k*l+M]*(1-ae)+c[k*l+T]*ae)*(1-ce)+(c[Ae*l+M]*(1-ae)+c[Ae*l+T]*ae)*ce)+.02};let $=0;for(let p=0;p<200;p++)$+=G(p*.7,h+p%20/19*(w-h));$/=200;const Je=Math.max(2,Math.min(14,Ce/(Math.PI*2*$)));for(let p=0;p<=1500;p++){const b=p/1500,S=b*Je*Math.PI*2,P=h+.04+b*(w-h-.08);for(let M=0;M<=6;M++){const T=P+(M/6-.5)*O,k=G(S,T);s.set([k*Math.cos(S),T,k*Math.sin(S)],(p*7+M)*3)}}a.attributes.aWrap.needsUpdate=!0};Ze(),te(),u.push({id:"W1",name:"帯が、立体を巻く(なぞると、その線が帯になる)",obj:N,draw:!0,subj:f=>{m=f,te()},fill:()=>{Ze(),te()},update:f=>{const h=pe((f.bar-3)/4)*(1-pe((f.bar-13)/3));x.uniforms.uW.value=h,x.uniforms.uRot.value=f.t*.5},cam:f=>D(f,0,0,5.2,!0)})}const Ct=e=>{const t=new q,o=new Float32Array(d*3),a=new Float32Array(d*2),n=()=>{const i=[0,0,0,0];for(let l=0;l<d;l++)if(e){const v=l/d,c=Pe[l*7%d]-.5;rt(v,i),o.set([i[0]+i[2]*c*O,i[1]+i[3]*c*O,0],l*3),a.set([v*Ce/(O*1.5),c+.5],l*2)}else{const v=l%200/199,c=Math.floor(l/200)/199;o.set([(v-.5)*1.9,(c-.5)*2.375,0],l*3),a.set([v,c],l*2)}t.setAttribute("position",g(o)),t.setAttribute("aUv",g(a,2))};n(),t.setAttribute("aR",g(Pe,1)),t.setAttribute("aB",g(new Float32Array(d*3)));const s=y(`
      attribute vec3 aB; attribute vec2 aUv; attribute float aR; uniform float uK, uRot; varying vec3 vC;
      void main(){
        float w = smoothstep(0.0, 1.0, clamp(uK * 1.6 - 0.6 * aR, 0.0, 1.0));
        vec3 b = aB; b.xz = rot(uRot) * b.xz;
        vec3 p = mix(position, b, w);
        p += flow(p * 1.3 + aR * 9.0, uTime * 0.3) * sin(w * 3.1416) * 0.9;
        vec3 d = p - uTouch; p += normalize(d + 1e-4) * near(length(d), 0.5) * 0.45;   // 指から逃げる
        vC = ${e?"texture2D(tAtlas, vec2(aUv.x / uAtlasN, aUv.y)).rgb":"texture2D(tA, cover(aUv, 0.8, uAspA)).rgb"};
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = uRes.y * ${e?"0.0085":"0.0105"} / -mv.z * (1.0 + 0.5 * uPulse);
        gl_Position = projectionMatrix * mv;
      }`,"varying vec3 vC; void main(){ if (length(gl_PointCoord - 0.5) > 0.5) discard; gl_FragColor = vec4(vC, 1.0); }",{uK:{value:0},uRot:{value:0}}),r=new Ue(t,s);r.frustumCulled=!1,u.push({id:e?"W2":"A1",name:e?"帯が点になって、立体に集まる":"写真が点になって、立体に集まる",obj:r,draw:e,subj:i=>t.setAttribute("aB",g(i===Q?(j.find(l=>l!==Q)??i).p:i.p)),fill:e?n:void 0,update:i=>{s.uniforms.uK.value=pe((i.bar-2.5)/3)*(1-pe((i.bar-12.5)/3)),s.uniforms.uRot.value=i.t*.5},cam:i=>D(i,0,.03,5.3,e)})};Ct(!0),Ct(!1);{const e=new q;e.setAttribute("position",g(new Float32Array(d*3))),e.setAttribute("aR",g(Pe,1));const t=y(`
      attribute vec3 aN; attribute float aR; varying float vL;
      void main(){
        vec3 tl = touchL();
        float amp = 0.04 + 0.75 * uPulse * uPulse + 0.25 * (0.5 + 0.5 * sin(uBeat * 0.785)) + near(distance(position, tl), 0.6) * 0.9;
        vec3 p = position;
        for (int i = 0; i < 3; i++) p += flow(p * 1.6 + aR, uTime * 0.25 + float(i)) * amp * 0.5;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vL = 0.25 + 0.75 * smoothstep(-6.4, -4.2, mv.z);
        gl_PointSize = uRes.y * 0.017 / -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,`varying float vL; void main(){ float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard; gl_FragColor = vec4(${U} * vL * 0.55, 1.0); }`,{},tt),o=new Ue(e,t);o.frustumCulled=!1,u.push({id:"A2",name:"流れに乗せる",obj:o,subj:it(e),update:a=>{o.rotation.y=a.t*.3}})}{const e=new q,t=new Float32Array(d*3);for(let n=0;n<d;n++){const s=1-2*(n+.5)/d,r=Math.sqrt(1-s*s),i=n*2.39996;t.set([Math.cos(i)*r,s,Math.sin(i)*r],n*3)}e.setAttribute("position",g(t)),e.setAttribute("aR",g(Pe,1));const o=y(`
      attribute float aR; varying vec3 vC;
      vec3 c0, c1, c2, c3;
      float smin(float a, float b, float k){ float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }
      float sdf(vec3 p){
        float d = smin(smin(length(p - c0) - 0.78, length(p - c1) - 0.62, 0.45), length(p - c2) - 0.54, 0.45);
        d = smin(d, length(p - c3) - 0.3 * uTouchK, 0.55);   // 指の所に玉が1つ生まれ、塊が そこへ伸びる
        return d + (fbm(p * 2.4 + uTime * 0.2) - 0.5) * 0.3;
      }
      vec3 grad(vec3 p){ vec2 e = vec2(0.02, 0.0); return normalize(vec3(sdf(p + e.xyy) - sdf(p - e.xyy), sdf(p + e.yxy) - sdf(p - e.yxy), sdf(p + e.yyx) - sdf(p - e.yyx))); }
      void main(){
        float sp = 0.15 + 0.85 * (0.5 - 0.5 * cos(uBeat * 0.3927)); // 8拍で 離れて、戻る
        c0 = vec3(sin(uTime * 0.5), cos(uTime * 0.4), 0.0) * 0.75 * sp;
        c1 = vec3(-sin(uTime * 0.45 + 1.0), 0.3, cos(uTime * 0.5)) * 0.8 * sp;
        c2 = vec3(0.2, -cos(uTime * 0.35), -sin(uTime * 0.55 + 2.0)) * 0.8 * sp;
        c3 = touchL();
        float pick = fract(aR * 3.0); vec3 c = aR < 0.4 ? c0 : (aR < 0.68 ? c1 : (aR < 0.9 || uTouchK < 0.3 ? c2 : c3));
        vec3 p = c + position * 0.5;
        for (int i = 0; i < 5; i++) p -= grad(p) * sdf(p);
        vec3 n = grad(p);
        p += n * 0.03 * uPulse;
        float two = step(0.52, fbm(p * 1.7 + vec3(0.0, uTime * 0.12, 0.0)));
        float lit = 0.3 + 0.9 * pow(max(dot(normalize(normalMatrix * n), normalize(vec3(0.5, 0.8, 0.6))) * 0.6 + 0.4, 0.0), 1.4);
        vC = mix(vec3(0.16), ${U}, two) * lit;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = uRes.y * 0.05 / -mv.z * (0.7 + 0.6 * pick);
        gl_Position = projectionMatrix * mv;
      }`,"varying vec3 vC; void main(){ vec2 q = gl_PointCoord - 0.5; float d = length(q); if (d > 0.5) discard; gl_FragColor = vec4(vC * (1.0 - d * 1.1 + 0.25 * (0.5 - q.y)), 1.0); }"),a=new Ue(e,o);a.frustumCulled=!1,u.push({id:"A3",name:"形に吸い寄せる(粒の塊が分かれて、くっつく)",obj:a,cam:n=>D(n,n.t*.2,.2,5.6)})}{const a=new qt(.019375,14),n=new It;n.index=a.index,n.setAttribute("position",a.getAttribute("position"));const s=new Float32Array(6144*2),r=new Float32Array(6144*2);for(let c=0;c<96;c++)for(let m=0;m<64;m++){const x=c*64+m,N=(m+(c&1)*.5-64/2)*.03125,K=(c-96/2)*.03125*.87;s.set([N,K],x*2),r.set([(m+.5)/64,(c+.5)/96],x*2)}n.setAttribute("aOff",new Qe(s,2)),n.setAttribute("aUv",new Qe(r,2)),n.instanceCount=6144;const i=y(`
      attribute vec2 aOff, aUv; uniform vec2 uOrg; uniform float uProg; varying vec3 vC;
      void main(){
        float w = clamp(uProg * 3.4 - length(aOff - uOrg) * 1.1 - h31(vec3(aOff * 40.0, 1.0)) * 0.25, 0.0, 1.0);
        float a = 3.1416 * w + 0.35 * sin(uTime * 1.3 + aOff.x * 6.0 + aOff.y * 4.0) * (0.25 + uPulse * 0.5);
        a += 3.1416 * near(distance(vec3(aOff, 0.0), touchL()), 0.3);   // 指でなでた所が返る
        vec3 p = position; p.yz = rot(a) * p.yz;
        float face = cos(a);
        vec3 ca = texture2D(tA, cover(aUv, 0.766, uAspA)).rgb, cb = texture2D(tB, cover(aUv, 0.766, uAspB)).rgb;
        float spec = pow(max(0.0, sin(a) * 0.9 + 0.1), 12.0);
        vC = mix(cb, ca, step(0.0, face)) * (0.35 + 0.65 * abs(face)) + spec * 0.9;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p + vec3(aOff, 0.0), 1.0);
      }`,"varying vec3 vC; void main(){ gl_FragColor = vec4(vC, 1.0); }",{uOrg:{value:new Se},uProg:{value:0}},Z),l=new X(n,i);l.frustumCulled=!1;let v=-1;u.push({id:"B1",name:"スパンコール(円盤が返って、絵が替わる)",obj:l,update:c=>{const m=c.bar/8,x=Math.floor(m);x!==v&&(v=x,i.uniforms.uOrg.value.set((Math.random()-.5)*1.6,(Math.random()-.5)*2.2));const N=Math.min(1,(m-x)*1.6);i.uniforms.uProg.value=x&1?1-N:N},cam:c=>D(c,Math.sin(c.t*.3)*.22,Math.cos(c.t*.23)*.1,5,!0)})}{const e=new q,t=3e4,o=new Float32Array(t*6),a=new Float32Array(t*6),n=new Float32Array(t*2);for(let i=0;i<t*2;i++)n[i]=i&1;e.setAttribute("position",g(o)),e.setAttribute("aN",g(a)),e.setAttribute("aTip",g(n,1));const s=y(`
      attribute vec3 aN; attribute float aTip; varying float vL;
      void main(){
        float wv = fbm(position * 1.4 + vec3(0.0, -uTime * 0.35, 0.0));
        float nf = near(distance(position, touchL()), 0.55);
        float len = (0.015 + 0.26 * smoothstep(0.4, 0.75, wv) + 0.3 * nf) * (1.0 + 0.8 * uPulse);
        vec3 p = position + (aN + flow(position * 2.0, uTime * 0.4) * 0.8) * len * aTip;
        vL = mix(0.05, 0.25 + 0.75 * max(smoothstep(0.4, 0.75, wv), nf), aTip);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`,`varying float vL; void main(){ gl_FragColor = vec4(${U} * vL, 1.0); }`),r=new Ot(e,s);r.frustumCulled=!1,u.push({id:"B1b",name:"表面に毛を生やす",obj:r,subj:i=>{for(let l=0;l<t;l++)for(let v=0;v<2;v++)o.set(i.p.subarray(l*3,l*3+3),(l*2+v)*3),a.set(i.n.subarray(l*3,l*3+3),(l*2+v)*3);e.attributes.position.needsUpdate=!0,e.attributes.aN.needsUpdate=!0},update:i=>{r.rotation.y=i.t*.25}})}{const o=.03166666666666666,a=new It,n=new Ht(o*.92,o*.92,1);a.index=n.index,a.setAttribute("position",n.getAttribute("position")),a.setAttribute("normal",n.getAttribute("normal"));const s=new Float32Array(4500*2),r=new Float32Array(4500*2);for(let c=0;c<75;c++)for(let m=0;m<60;m++){const x=c*60+m;s.set([(m+.5-60/2)*o,(c+.5-75/2)*o],x*2),r.set([(m+.5)/60,(c+.5)/75],x*2)}a.setAttribute("aOff",new Qe(s,2)),a.setAttribute("aUv",new Qe(r,2)),a.instanceCount=4500;const i=y(`
      attribute vec2 aOff, aUv; uniform float uH; varying vec3 vC;
      void main(){
        vec2 u0 = cover(aUv, 0.8, uAspA); vec3 c = texture2D(tA, u0).rgb;
        // 高さは、まわりも含めて ならした明るさで決める(1画素ごとの ばらつきで、針の山にならないように)。
        vec3 sm = (c + texture2D(tA, u0 + vec2(0.02, 0.0)).rgb + texture2D(tA, u0 - vec2(0.02, 0.0)).rgb + texture2D(tA, u0 + vec2(0.0, 0.02)).rgb + texture2D(tA, u0 - vec2(0.0, 0.02)).rgb) * 0.2;
        float lum = dot(sm, vec3(0.299, 0.587, 0.114));
        // 白地の写真では、暗い所(図柄)を高くする。暗い写真では、明るい所を高くする。
        float rel = uMeanA > 0.55 ? 1.0 - lum : lum;
        float nf = near(distance(vec3(aOff, 0.0), touchL()), 0.35);   // 指の下が、盛り上がる
        float h = 0.004 + rel * uH * (1.0 + 0.25 * uPulse) + nf * 0.45;
        vec3 p = position; p.z = (p.z + 0.5) * h;
        float lit = normal.z > 0.5 ? 1.0 : (0.35 + 0.25 * normal.x + 0.2 * normal.y);
        vC = c * lit;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p + vec3(aOff, 0.0), 1.0);
      }`,"varying vec3 vC; void main(){ gl_FragColor = vec4(vC, 1.0); }",{uH:{value:0}}),l=new X(a,i);l.frustumCulled=!1;const v=c=>pe((c.bar-2.5)/3)*(1-pe((c.bar-12.5)/3));u.push({id:"B2",name:"画像を、箱の高さにする",obj:l,update:c=>{i.uniforms.uH.value=.5*v(c)},cam:c=>{const m=v(c);D(c,.75*m*Math.sin(c.t*.4+1),-.75*m,5.4)}})}{const t={type:ha,format:da,minFilter:Me,magFilter:Me,wrapS:Gt,wrapT:fa,depthBuffer:!1};let o=new ht(256,256,t),a=new ht(256,256,t);const n=new dt,s=new Xt(-1,1,1,-1,0,1),r=new gt({uniforms:{tS:{value:null},uSeed:{value:new ue(0,0,0)},uF:{value:.037},uK:{value:.06},uInit:{value:1}},vertexShader:me,fragmentShader:`
        varying vec2 vUv; uniform sampler2D tS; uniform vec3 uSeed; uniform float uF, uK, uInit;
        void main(){
          if (uInit > 0.5) { gl_FragColor = vec4(1.0, 0.0, 0.0, 1.0); return; }
          vec2 e = vec2(1.0 / 256.0, 0.0);
          vec2 c = texture2D(tS, vUv).rg;
          vec2 lap = (texture2D(tS, vUv + e.xy).rg + texture2D(tS, vUv - e.xy).rg + texture2D(tS, vUv + e.yx).rg + texture2D(tS, vUv - e.yx).rg) * 0.2
                   + (texture2D(tS, vUv + e.xx).rg + texture2D(tS, vUv - e.xx).rg + texture2D(tS, vUv + vec2(e.x, -e.x)).rg + texture2D(tS, vUv + vec2(-e.x, e.x)).rg) * 0.05 - c;
          float r = c.r * c.g * c.g;
          vec2 n = c + vec2(1.0 * lap.r - r + uF * (1.0 - c.r), 0.5 * lap.g + r - (uF + uK) * c.g);
          vec2 d = vUv - uSeed.xy; d.x -= floor(d.x + 0.5);
          if (uSeed.z > 0.5 && length(d) < 0.03) n.g = 0.9;
          gl_FragColor = vec4(clamp(n, 0.0, 1.0), 0.0, 1.0);
        }`});n.add(new X(new Yt(2,2),r));const i={value:o.texture},l=y(ke,`${Te} uniform sampler2D tR;
      void main(){
        vec2 uv = vec2(atan(vP.z, vP.x) / 6.2832 + 0.5, vP.y / 2.4 + 0.5);
        float v = texture2D(tR, uv).g;
        float lit = 0.3 + 0.7 * pow(max(dot(normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0), normalize(vec3(0.4, 0.6, 0.7))), 0.0), 0.9);
        gl_FragColor = vec4(mix(vec3(0.11), ${U}, smoothstep(0.16, 0.26, v)) * lit, 1.0);
      }`,{tR:i},Z),v=new Y,c=se(l,v),m=new X(new qt(.62,64),y("varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",`varying vec2 vUv; uniform sampler2D tR; void main(){ vec2 q = vUv - 0.5; float v = texture2D(tR, vUv).g;
        vec2 g = fract(gl_FragCoord.xy / (uRes.y / 180.0)) - 0.5; float dot_ = step(length(g), 0.12 + 0.36 * smoothstep(0.1, 0.32, v)); gl_FragColor = vec4(${U} * dot_ * smoothstep(0.5, 0.42, length(q)), 1.0); }`,{tR:i}));let x=!0,N=-1,K=9;const Ze=new ba,te=new ue,f=w=>(G,$)=>{const Je=Math.floor($.beat);let p=-1,b=-1;$.touchK>.3&&(w?(p=$.touch.x/(.62*2.4*2)+.5,b=$.touch.y/(.62*2.4*2)+.5):(te.copy($.touch).applyMatrix4(Ze.copy(v.matrixWorld).invert()),p=Math.atan2(te.z,te.x)/(Math.PI*2)+.5,b=te.y/2.4+.5));for(let P=0;P<16;P++){r.uniforms.tS.value=o.texture,r.uniforms.uInit.value=x?1:0;const M=P===8&&p>=0&&p<=1&&b>0&&b<1;r.uniforms.uSeed.value.set(M?p:Math.random(),M?b:.1+Math.random()*.8,P<3&&Je!==N||K>0||M?1:0),G.setRenderTarget(a),G.render(n,s),[o,a]=[a,o],!x&&K>0&&K--,x=!1}N=Je;const S=Math.floor($.beat/16)&1;r.uniforms.uF.value=S?.029:.037,r.uniforms.uK.value=S?.057:.06,G.setRenderTarget(null),i.value=o.texture};u.push({id:"C1",name:"表面で模様を育てる(反応拡散)",obj:v,needsGeo:!0,subj:c,pre:f(!1),update:w=>{v.rotation.y=w.t*.3},cam:w=>D(w,0,.12,5.2)});const h=new Y;h.add(m),m.scale.setScalar(2.4),u.push({id:"R7",name:"点の濃淡で、育つ模様を見せる",obj:h,pre:f(!0),cam:w=>D(w,0,0,5.2,!0)})}{const e=new Y,t=y(ke,`${Te} uniform float uP;
      void main(){
        float n = fbm(vP * 1.6) - near(distance(vP, vT), 0.5) * 0.45;   // 指のまわりから、先に削れる
        if (n < uP) discard;
        float edge = 1.0 - smoothstep(0.0, 0.045, n - uP);
        float lit = 0.12 + 0.88 * pow(max(dot(normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0), normalize(vec3(0.4, 0.6, 0.7))), 0.0), 1.0);
        gl_FragColor = vec4(${U} * (lit * 0.75 + edge * 1.6), 1.0);
      }`,{uP:{value:0}},Z),o=se(t,e),a=new q;a.setAttribute("position",g(new Float32Array(d*3))),a.setAttribute("aN",g(new Float32Array(d*3))),a.setAttribute("aR",g(Pe,1));const n=y(`attribute vec3 aN; attribute float aR; uniform float uP; varying float vA;
      void main(){
        float n = fbm(position * 1.6) - near(distance(position, touchL()), 0.5) * 0.45, k = max(0.0, uP - n);
        vec3 p = position + aN * k * 0.9 + vec3(0.0, k * k * 5.0, 0.0) + flow(position * 2.0 + aR, uTime * 0.3) * k * 1.4;
        vA = step(0.001, k) * (1.0 - smoothstep(0.0, 0.42, k));
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = uRes.y * 0.018 / -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,`varying float vA; void main(){ if (vA < 0.01 || length(gl_PointCoord - 0.5) > 0.5) discard; gl_FragColor = vec4(${U} * vA * 0.8, 1.0); }`,{uP:t.uniforms.uP},tt),s=new Ue(a,n);s.frustumCulled=!1,e.add(s);const r=it(a);u.push({id:"C2",name:"溶かす・削る",obj:e,needsGeo:!0,subj:i=>{o(i),r(i)},update:i=>{t.uniforms.uP.value=.2+.62*(.5-.5*Math.cos(i.bar*.3927)),e.rotation.y=i.t*.25}})}{const t=new Float32Array(120),o=Array.from({length:40},()=>[Math.random(),Math.random(),Math.random(),Math.random()]),a=y(me,`
      varying vec2 vUv; uniform vec3 uB[40];
      float f(vec2 p){ float s = 0.0; for (int i = 0; i < 40; i++){ vec2 d = p - uB[i].xy; float q = uB[i].z * uB[i].z / (dot(d, d) + 1e-4); s += q * q; } return s; }
      void main(){
        vec2 p = (vUv - 0.5) * vec2(uAsp, 1.0) * 2.0;
        float v = f(p), e = 0.012;
        vec2 g = vec2(f(p + vec2(e, 0.0)) - v, f(p + vec2(0.0, e)) - v) / e;
        float in_ = smoothstep(0.92, 1.08, v);
        float h = clamp((v - 1.0) * 0.35, 0.0, 1.0); // しずくの厚み
        vec2 n = -g / (length(g) + 1e-3) * (1.0 - h) * in_;
        vec2 uv = cover(vUv, uAsp, uAspA);
        vec3 bg = texture2D(tA, uv).rgb * 0.5;
        vec3 inside = texture2D(tA, uv - n * 0.045).rgb * 1.15;
        float sh = smoothstep(0.55, 1.0, f(p + vec2(0.035, 0.05))) * (1.0 - in_); // 落ちる影
        float spec = pow(max(dot(normalize(vec3(n * 1.4, 0.6)), normalize(vec3(-0.5, 0.6, 0.62))), 0.0), 26.0) * in_;
        float rim = smoothstep(0.35, 1.0, length(n)) * in_;
        gl_FragColor = vec4(mix(bg * (1.0 - 0.45 * sh), inside * (1.0 - 0.3 * rim), in_) + spec * 0.9, 1.0);
      }`,{uB:{value:t}});u.push({id:"D1",name:"水滴(くっつく形が、下の写真を屈折させる)",post:a,noScene:!0,update:n=>{for(let s=0;s<40;s++){const r=o[s],i=n.t*(.12+r[2]*.2)+r[3]*6.28;t[s*3]=(r[0]-.5)*2*n.asp+Math.sin(i)*.16,t[s*3+1]=(r[1]-.5)*2+Math.cos(i*1.3)*.16,t[s*3+2]=(.05+.12*r[2]*r[2])*(1+.14*n.pulse)}t[0]=n.ptr.x*n.asp,t[1]=n.ptr.y,t[2]=.06+.16*n.touchK}})}{const e=y(me,`
      varying vec2 vUv;
      float smin(float a, float b, float k){ float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }
      float shape(vec3 p, float s){
        float a = length(vec2(length(p.xz) - 0.75, p.y)) - 0.3;                                  // 輪
        vec3 q = abs(p) - vec3(0.55); float b = length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - 0.12; // 箱
        vec3 t = p; t.xz = rot(p.y * 2.2) * t.xz; float c = length(vec2(length(t.xy) - 0.6, t.z)) - 0.22;        // ねじれた輪
        s = mod(s, 3.0); float k = smoothstep(0.0, 1.0, fract(s));
        return s < 1.0 ? mix(a, b, k) : (s < 2.0 ? mix(b, c, k) : mix(c, a, k));
      }
      float map(vec3 p){
        vec3 o = mix(vec3(sin(uTime * 0.9), cos(uTime * 0.7), sin(uTime * 0.5)) * 1.05, vec3(uPtr.x * uAsp, uPtr.y, 0.0) * 1.5 / min(uAsp * 1.7, 1.0), uTouchK); // 玉は、指についてくる
        float ball = length(p - o) - 0.26;
        p.xz = rot(uTime * 0.3) * p.xz; p.xy = rot(0.4) * p.xy;
        return smin(shape(p, uBeat / 8.0), ball, 0.5) - 0.05 * uPulse;
      }
      void main(){
        vec2 p = (vUv - 0.5) * vec2(uAsp, 1.0) * 2.0;
        vec3 ro = vec3(0.0, 0.0, 4.2 / min(uAsp * 1.7, 1.0)), rd = normalize(vec3(p * 0.62, -1.0));
        float t = 0.0, d = 1.0;
        for (int i = 0; i < 64; i++){ d = map(ro + rd * t); if (d < 0.002 || t > 14.0) break; t += d * 0.9; }
        vec3 col = vec3(0.0);
        if (d < 0.01) {
          vec3 q = ro + rd * t; vec2 e = vec2(0.004, 0.0);
          vec3 n = normalize(vec3(map(q + e.xyy) - map(q - e.xyy), map(q + e.yxy) - map(q - e.yxy), map(q + e.yyx) - map(q - e.yyx)));
          float lit = pow(max(dot(n, normalize(vec3(0.5, 0.7, 0.5))), 0.0), 1.1), rim = pow(1.0 - max(dot(n, -rd), 0.0), 3.0);
          col = ${U} * (0.06 + 0.8 * lit + 0.5 * rim);
        }
        gl_FragColor = vec4(col, 1.0);
      }`);u.push({id:"D2",name:"形から形へ溶け移る",post:e,noScene:!0})}{const e=new Y,t=se(new Zt({color:16777215,roughness:.55,metalness:0,side:Jt}),e),o=y(me,`
      varying vec2 vUv; uniform sampler2D tScene; uniform float uCell;
      float bayer(vec2 p){ vec2 a = floor(mod(p, 4.0)); float i = a.x + a.y * 4.0;
        float m[16]; m[0]=0.;m[1]=8.;m[2]=2.;m[3]=10.;m[4]=12.;m[5]=4.;m[6]=14.;m[7]=6.;m[8]=3.;m[9]=11.;m[10]=1.;m[11]=9.;m[12]=15.;m[13]=7.;m[14]=13.;m[15]=5.;
        float v = 0.0; for (int k = 0; k < 16; k++) if (float(k) == i) v = m[k]; return (v + 0.5) / 16.0; }
      void main(){
        // 指のまわりだけ、点が細かくなる(元の絵が のぞく)。
        float cell = max(1.0, floor(uCell * (1.0 - 0.75 * near(distance((vUv - 0.5) * vec2(uAsp, 1.0) * 2.0, uPtr * vec2(uAsp, 1.0)), 0.45))));
        vec2 px = floor(gl_FragCoord.xy / cell);
        float l = dot(texture2D(tScene, (px + 0.5) * cell / uRes).rgb, vec3(0.299, 0.587, 0.114));
        gl_FragColor = vec4(${U} * step(bayer(px), l * 1.15), 1.0);
      }`,{tScene:{value:null},uCell:{value:4}});u.push({id:"E1",name:"網点・ディザ",obj:e,post:o,needsGeo:!0,subj:t,update:a=>{e.rotation.y=a.t*.5,o.uniforms.uCell.value=[3,5,8,5][Math.floor(a.bar/4)%4]*F.getPixelRatio()}})}{const e=new Y,t=se(y(ke,`${Te}
      float ln(float c, float sp){ float f = abs(fract(c / sp) - 0.5) * sp; return 1.0 - smoothstep(0.5, 1.4, f); }
      void main(){
        vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);
        // 光は、指のある方から来る(触っていないときは、8拍で1周)。
        vec3 L = normalize(mix(vec3(cos(uBeat * 0.3927), 0.6, 0.6), vec3(uPtr * 1.6, 0.7), uTouchK));
        float Ld = dot(n, L);
        vec2 f = gl_FragCoord.xy / (uRes.y / 900.0);
        float h = 0.0;
        h = max(h, ln(f.x + f.y, 9.0) * step(Ld, 0.75));
        h = max(h, ln(f.x - f.y, 9.0) * step(Ld, 0.35));
        h = max(h, ln(f.x + f.y + 4.5, 9.0) * step(Ld, 0.0));
        float rim = 1.0 - smoothstep(0.18, 0.32, abs(dot(n, normalize(vV))));
        gl_FragColor = vec4(${U} * max(h * 0.85, rim), 1.0);
      }`,{},Z),e);u.push({id:"E2",name:"線画(輪郭と、斜線の陰)",obj:e,needsGeo:!0,subj:t,update:o=>{e.rotation.y=o.t*.35}})}{const e=new q;e.setAttribute("position",g(new Float32Array(d*3))),e.setAttribute("aUv",g(new Float32Array(d*2).map((s,r)=>r&1?Math.floor((r>>1)/200)/199:(r>>1)%200/199),2));const t=y("attribute vec2 aUv; varying vec3 vC; void main(){ vC = texture2D(tA, cover(aUv, 0.8, uAspA)).rgb; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = uRes.y * 0.011 / -mv.z; gl_Position = projectionMatrix * mv; }","varying vec3 vC; void main(){ if (length(gl_PointCoord - 0.5) > 0.5) discard; gl_FragColor = vec4(vC * 1.2, 1.0); }"),o=new Ue(e,t);o.frustumCulled=!1;const a=y(me,`
      varying vec2 vUv; uniform sampler2D tScene, tPrev; uniform vec2 uVel;
      void main(){
        // 拍の頭で、前の絵を 四角い塊ごとに ずらして引きずる(動きの向きは塊ごと)。指を動かすと、その向きにも引きずる。
        vec2 blk = floor(vUv * vec2(18.0 * uAsp, 18.0));
        vec2 mv = (vec2(h31(vec3(blk, floor(uBeat))), h31(vec3(blk, floor(uBeat) + 7.0))) - 0.5) * 0.05 * uPulse;
        mv += (vUv - 0.5) * 0.006 + uVel * (0.4 + 0.6 * h31(vec3(blk, 3.0)));
        vec3 prev = texture2D(tPrev, vUv - mv).rgb;
        vec3 now = texture2D(tScene, vUv).rgb;
        float keep = mix(0.9, 0.985, max(uPulse, min(1.0, length(uVel) * 60.0)));
        gl_FragColor = vec4(max(now * (1.0 - 0.75 * uPulse), prev * keep), 1.0);
      }`,{tScene:{value:null},tPrev:{value:null},uVel:{value:new Se}}),n=new Se;u.push({id:"E3",name:"残像・引きずり(データモッシュ)",obj:o,post:a,feedback:!0,subj:it(e),update:s=>{o.rotation.y=s.t*.9,o.rotation.x=Math.sin(s.t*.5)*.4,a.uniforms.uVel.value.set((s.ptr.x-n.x)*.5,(s.ptr.y-n.y)*.5).multiplyScalar(s.touchK),n.copy(s.ptr)}})}{const e=new Y,t=se(y(`varying vec3 vN, vV;
      void main(){
        // 高さごとに、違う時刻の動きを使う。動いているものを、細い横の隙間から少しずつ写したときの形になる。指を左右に動かすと、ずれの幅が変わる。
        float lag = 0.5 + 1.6 * mix(0.5 + 0.5 * sin(uBeat * 0.3927), uPtr.x * 0.5 + 0.5, uTouchK);
        float a = (uTime - (position.y + 1.2) * lag) * 1.6 + uPulse * 0.6 * sin(position.y * 5.0);
        vec3 p = position; p.xz = rot(a) * p.xz; p.x += 0.42 * sin(a * 1.1); p.z += 0.3 * cos(a * 0.8);
        vec3 n = normal; n.xz = rot(a) * n.xz;
        vN = normalize(normalMatrix * n); vec4 mv = modelViewMatrix * vec4(p, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv;
      }`,`varying vec3 vN, vV; void main(){ vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);
        float lit = 0.08 + 0.8 * pow(max(dot(n, normalize(vec3(0.5, 0.6, 0.6))), 0.0), 1.2) + 0.5 * pow(1.0 - abs(dot(n, normalize(vV))), 3.0);
        gl_FragColor = vec4(${U} * lit, 1.0); }`,{},Z),e);u.push({id:"E4",name:"時間をずらす(スリットスキャン)",obj:e,needsGeo:!0,subj:t})}{const e=new Y,t=se(y(ke,`${Te}
      vec3 spec(float x){ return 0.5 + 0.5 * cos(6.2832 * (x + vec3(0.0, 0.33, 0.67))); }
      void main(){
        vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0), v = normalize(vV);
        vec3 L = normalize(mix(vec3(sin(uBeat * 0.3927) * 1.2, 0.7, 0.8), vec3(uPtr * 1.8, 0.8), uTouchK)); // 光は、指についてくる
        vec3 T = normalize(cross(vec3(0.0, 1.0, 0.0), n) + 1e-4); // 軸のまわりの向き(溝の向き)
        float d = dot(T, normalize(L + v));
        float band = pow(max(0.0, 1.0 - abs(dot(n, normalize(L + v)) - 0.75) * 2.2), 2.0);
        vec3 col = spec(d * 2.4 + uTime * 0.05) * (0.25 + 0.75 * band) * (0.35 + 0.65 * pow(1.0 - abs(dot(n, v)), 1.5));
        col += vec3(1.0) * pow(max(dot(n, normalize(L + v)), 0.0), 60.0) * 0.8 + 0.02;
        gl_FragColor = vec4(col * (1.0 + 0.35 * uPulse), 1.0);
      }`,{},Z),e);u.push({id:"E5",name:"素材と光(溝の虹)",obj:e,needsGeo:!0,subj:t,update:o=>{e.rotation.y=o.t*.4,e.rotation.z=Math.sin(o.t*.3)*.25}})}{const e=new Y,t=se(y(ke,`${Te}
      void main(){
        vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0), v = normalize(vV);
        vec3 lp = vec3(uPtr.x * 2.2 * uAsp, uPtr.y * 2.2, -1.6 + 0.4 * uPulse); // 光は、形の後ろにある
        vec3 l = normalize((viewMatrix * vec4(lp, 1.0)).xyz - (viewMatrix * vec4(vW, 1.0)).xyz);
        float dist = length(lp - vW);
        float back = pow(max(dot(-v, l), 0.0), 2.0) * pow(1.0 - abs(dot(n, v)), 2.2) * 5.0;
        float wrap = pow(max(dot(n, l) * 0.5 + 0.5, 0.0), 3.0) * 0.5;
        float g = (h31(vec3(gl_FragCoord.xy, uTime * 60.0)) - 0.5) * 0.09;
        gl_FragColor = vec4(vec3((back + wrap) / (0.5 + dist * dist * 0.22) + 0.012 + g), 1.0);
      }`,{},Z),e);u.push({id:"R5",name:"逆光(光が指を追う)",obj:e,needsGeo:!0,subj:t,update:o=>{e.rotation.y=o.t*.15},cam:o=>D(o,0,.1,4.6,!0)})}{const e=new Y,t=[],o=new Zt({color:1710618,roughness:.4});u.push({id:"R6",name:"作品が板になって、空間に積まれる",obj:e,update:a=>t.forEach((n,s)=>{const r=.42+.3*a.touchK*(a.ptr.y*.5+.5);n.rotation.x=1.15+.22*Math.sin(a.t*.4+s),n.rotation.z=.5*s+a.t*(.05+.02*(s%3)),n.position.y=(s-(t.length-1)/2)*r+.06*Math.sin(a.t*.7+s*2)+(s%2?1:-1)*.1*a.pulse}),cam:a=>D(a,a.t*.12,.35+.25*Math.sin(a.t*.2),5.6),fill:()=>{for(;t.length<Math.min(_.length,9);){const a=_[t.length],n=a.image.width/a.image.height,s=n>1?1.5:1.5*n,r=n>1?1.5/n:1.5,i=new ga({map:a}),l=new X(new Ht(s,r,.07),[o,o,o,o,i,i]);t.push(l),e.add(l)}}})}{const o=new q,a=new Float32Array(260*180*2*2);let n=0;for(let i=0;i<260;i++)for(let l=0;l<180;l++)for(let v=0;v<2;v++)a[n++]=i/260,a[n++]=(l+v)/180;o.setAttribute("position",g(new Float32Array(260*180*2*3))),o.setAttribute("aKS",g(a,2));const s=y(`attribute vec2 aKS; varying float vL;
      void main(){
        float k = aKS.x, s = aKS.y * 6.2832, t = uTime * 0.12;
        // となりの線と、少しずつ違う輪。重なって面に見える。指の位置で、輪の重なり方が変わる。
        float a1 = 1.0 + 2.0 * sin(k * 1.1 + t + uPtr.x * uTouchK * 1.5), a2 = 2.0 + sin(k * 0.7 - t * 1.3 + uPtr.y * uTouchK * 1.5), a3 = 3.0;
        vec3 p = vec3(sin(s + k * 2.4 + t) * (0.7 + 0.5 * sin(k * 3.1416 * a1 * 0.5)),
                      sin(s * 2.0 + k * 1.3 * a2) * 0.9 * cos(k * 3.1416),
                      cos(s * a3 * 0.3333 + k * 4.0 - t) * (0.5 + 0.6 * k));
        p *= 1.0 + 0.12 * uPulse * sin(k * 20.0);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vL = 0.2 + 0.8 * smoothstep(-6.6, -4.0, mv.z);
        gl_Position = projectionMatrix * mv;
      }`,`varying float vL; void main(){ gl_FragColor = vec4(${U} * vL * 0.2, 1.0); }`,{},tt),r=new Ot(o,s);r.frustumCulled=!1,u.push({id:"R8",name:"細い線の束が、立体を成す",obj:r,update:i=>{r.rotation.y=i.t*.2,r.rotation.x=.3},cam:i=>D(i,0,.1,5.6)})}let Ke=0,Ve=0,Ne=0,Ge=0;function D(e,t,o,a,n=!1){const s=e.asp<.8?1+(.8-e.asp)*.9:1,r=t+(n?0:Ke),i=Math.max(-1.4,Math.min(1.4,o+(n?0:Ve)));e.cam.position.set(Math.sin(r)*Math.cos(i)*a*s,Math.sin(i)*a*s,Math.cos(r)*Math.cos(i)*a*s),e.cam.lookAt(0,0,0)}const $e=new dt,st=new Xt(-1,1,1,-1,0,1),qe=new X(new Yt(2,2));qe.frustumCulled=!1,$e.add(qe);const kt=new gt({uniforms:{t:{value:null}},vertexShader:me,fragmentShader:"varying vec2 vUv; uniform sampler2D t; void main(){ gl_FragColor = texture2D(t, vUv); }"});let Ie,Re,he;const lt=(e,t)=>new ht(e,t,{minFilter:Me,magFilter:Me});let W=1,V=1;function ct(){W=R.clientWidth,V=R.clientHeight;const e=Math.min(window.devicePixelRatio||1,2);F.setPixelRatio(e),F.setSize(W,V,!1),I.aspect=W/V,I.updateProjectionMatrix(),A.uRes.value.set(W*e,V*e),A.uAsp.value=W/V,[Ie,Re,he].forEach(t=>t?.dispose()),Ie=lt(W*e,V*e),Re=lt(W*e,V*e),he=lt(W*e,V*e)}let H=-1,le=0,ge=0,C=0,Tt=performance.now(),ut=null;const xe=new Se(.3,.3);let we=0,Oe=-10,ye=!1,be=!1,_e=!1,Rt=0,_t=0,vt=0,mt=0,jt=0,ee=[];const z={t:0,dt:0,beat:0,pulse:0,bar:0,cam:I,asp:1,ptr:xe,touch:new ue,touchK:0};let pt=[];const ft=[];function He(e,t=!1){const o=(e%u.length+u.length)%u.length;H>=0&&u[H].obj&&oe.remove(u[H].obj),H=o,le=Math.floor(C+1e-6),Ke=Ve=Ne=Ge=0,u[o].obj&&oe.add(u[o].obj),t||ra(!!u[o].needsGeo),wt&&(wt.textContent=`${String(o+1).padStart(2,"0")} / ${u.length}  ${u[o].id}  ${u[o].name}`),history.replaceState(null,"",`?c=${o+1}${At?"":"&auto=0"}`)}function Xe(){pt.length||(pt=u.map((e,t)=>t).filter(e=>e!==H).sort(()=>Math.random()-.5)),ft.push(H),He(pt.pop())}const Ut=()=>{ft.length&&He(ft.pop())},je=new xa,Lt=new wa,Bt=new ue;function Et(e){if(ve)return;const t=Math.max(0,Math.min(.05,(e-Tt)/1e3));Tt=e,ut===null&&(ge+=t,C+=t*Qt/60);let o=u[H];At&&ut===null&&!be&&C-le>=Pa&&(Xe(),o=u[H]),z.t=ge,z.dt=t,z.beat=C,z.bar=C-le,z.pulse=Math.exp(-(C-Math.floor(C))*4.5),z.asp=W/V;const a=ge-Oe<.25||ye;we+=((a?1:0)-we)*Math.min(1,t*(a?10:1.6)),z.touchK=we,Ke+=Ne,Ve+=Ge,Ne*=.92,Ge*=.92,ye||(Ke*=1-Math.min(1,t*.6),Ve*=1-Math.min(1,t*.6)),o.cam?o.cam(z):D(z,0,.12,5.2),I.updateMatrixWorld(),I.getWorldDirection(Bt),Lt.setFromNormalAndCoplanarPoint(Bt,oe.position),je.setFromCamera(xe,I),je.ray.intersectPlane(Lt,z.touch),A.uTime.value=ge,A.uBeat.value=C,A.uPulse.value=z.pulse,A.uBar.value=z.bar,A.uPtr.value.copy(xe),A.uTouch.value.copy(z.touch),A.uTouchK.value=we;const n=Math.floor(C/16);n!==at&&(at=n,Pt()),o.update?.(z),oe.updateMatrixWorld(),o.pre?.(F,z),o.post?(o.noScene||(F.setRenderTarget(Ie),F.render(oe,I),o.post.uniforms.tScene&&(o.post.uniforms.tScene.value=Ie.texture)),qe.material=o.post,o.feedback?(o.post.uniforms.tPrev.value=Re.texture,F.setRenderTarget(he),F.render($e,st),kt.uniforms.t.value=he.texture,qe.material=kt,F.setRenderTarget(null),F.render($e,st),[Re,he]=[he,Re]):(F.setRenderTarget(null),F.render($e,st))):(F.setRenderTarget(null),F.render(oe,I)),requestAnimationFrame(Et)}const Dt=e=>{const t=R.getBoundingClientRect();xe.set((e.clientX-t.left)/W*2-1,-((e.clientY-t.top)/V*2-1)),Oe=ge},Wt=e=>{e.target.closest("a,button")||(ye=!0,_e=!1,be=!1,Rt=vt=e.clientX,_t=mt=e.clientY,jt=performance.now(),Dt(e))},Kt=e=>{if(Dt(e),!!ye){if(!_e&&Math.hypot(e.clientX-Rt,e.clientY-_t)>10&&(_e=!0,u[H].draw&&(be=!0,ee=[],le=Math.floor(C))),be){je.setFromCamera(xe,I);const t=je.ray.origin,o=je.ray.direction,a=-t.z/(o.z||-1e-6),n=t.x+o.x*a,s=t.y+o.y*a,r=ee[ee.length-1];(!r||Math.hypot(n-r[0],s-r[1])>.03)&&(ee.push([n,s]),ee.length>3&&(nt(ee),u.forEach(i=>i.draw&&i.fill?.()),le=Math.floor(C)))}else _e&&(Ne=-(e.clientX-vt)*.006,Ge=(e.clientY-mt)*.006);vt=e.clientX,mt=e.clientY}},Ye=e=>{ye&&(ye=!1,be?(be=!1,ee.length>3&&(Be=ee,nt(Be),zt(),u.forEach(t=>t.draw&&t.fill?.()),ie(),le=Math.floor(C)-2)):!_e&&performance.now()-jt<500&&(e.clientX<W*.2?Ut():Xe()))},Vt=e=>{(e.key==="ArrowRight"||e.key===" ")&&Xe(),e.key==="ArrowLeft"&&Ut()};return R.addEventListener("pointerdown",Wt),window.addEventListener("pointermove",Kt),window.addEventListener("pointerup",Ye),window.addEventListener("pointercancel",Ye),window.addEventListener("keydown",Vt),window.addEventListener("resize",ct),ct(),He((parseInt(bt.get("c")??"1",10)||1)-1,!0),ie(),requestAnimationFrame(Et),window.__deck={go:e=>He(e,!0),next:Xe,at(e){ut=e,e!==null&&(C=le+e,ge=C*60/Qt)},subject(e){const t=j.findIndex(o=>o.name===e);return t>=0&&(ne=t,ie()),t},touch(e,t=0){e===null?(Oe=-10,we=0):(xe.set(e,t),Oe=1e9,we=1)},get n(){return u.length},get ids(){return u.map(e=>e.id)},get subjects(){return j.map(e=>e.name)},get ready(){return j.length>=3+ea.length&&_.length>=2}},()=>{ve=!0,R.removeEventListener("pointerdown",Wt),window.removeEventListener("pointermove",Kt),window.removeEventListener("pointerup",Ye),window.removeEventListener("pointercancel",Ye),window.removeEventListener("keydown",Vt),window.removeEventListener("resize",ct),F.dispose()}}let xt;const ta=()=>{xt?.(),xt=void 0,document.documentElement.classList.remove("deck-on")};document.addEventListener("astro:page-load",()=>{ta();const R=document.querySelector("[data-deck-root]");R&&document.createElement("canvas").getContext("webgl2")&&(document.documentElement.classList.add("deck-on"),xt=Ca(R))});document.addEventListener("astro:before-swap",ta);
