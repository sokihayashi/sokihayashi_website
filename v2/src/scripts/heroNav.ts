// 試作(?nav=1): ヒーローのどの場面でも同じ操作で、いつでも他のページへ行ける層。
// - 指(PC はマウス)でなぞると、色のついた光の残像が走る(新しい所から 白青 → 水色 → 緑 → 橙 → 赤)。
// - WORKS / ABOUT / CONTACT の字が 画面の決まった位置に 見えないまま置いてある。光が近くを通ると、その所だけ 粒で字が浮く。
// - 浮いている字を押すと(指なら: 1回目で浮き、続けてもう1回で入る)、どの場面でも同じ出口: 絵が 1本の横線に吸い込まれ、次のページは その線から上下にひらく。
// - 上の帯のメニュー(Works / About / Contact)を押しても、同じ出口を通る。
// - 9 秒 触らないと、光が ひとりで ゆっくり漂って、字の在りかを ちらっと見せる(&idle=0 で止める)。
// 場面の動き・つなぎ・見え方には手を入れない(絵の上に重ねる層だけ)。既定(?nav なし)では読み込まれない。

const VS = `#version 300 es
in vec2 aP; void main(){ gl_Position = vec4(aP, 0.0, 1.0); }`;

const NP = 48;
const FS = `#version 300 es
precision highp float;
uniform vec2 uRes; uniform float uS; uniform vec2 uCss;
uniform vec4 uP[${NP}]; uniform float uSp[${NP}]; uniform int uN;
uniform sampler2D uMask; uniform sampler2D uMaskP; uniform sampler2D uSnap;
uniform vec3 uSty; // x = いまの場面の描き方 / y = 前の場面の描き方 / z = 前 → いまへの移り(0〜1)
uniform float uDark, uTime, uR;
uniform vec3 uExit; // x: 出口の途中か / y: 進み 0..1 / z: 線の高さ(CSS px、上が 0)
out vec4 o;
float hs(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 rampD(float k){ // 黒地: 光
  vec3 c0 = vec3(0.86, 0.93, 1.0), c1 = vec3(0.25, 0.85, 1.0), c2 = vec3(0.3, 1.0, 0.45), c3 = vec3(1.0, 0.58, 0.12), c4 = vec3(1.0, 0.16, 0.1);
  k = clamp(k, 0.0, 1.0) * 4.0;
  return k < 1.0 ? mix(c0, c1, k) : k < 2.0 ? mix(c1, c2, k - 1.0) : k < 3.0 ? mix(c2, c3, k - 2.0) : mix(c3, c4, k - 3.0);
}
vec3 rampL(float k){ // 白地: 透けるインク(藍 → 水色 → 緑 → 橙 → 朱)
  vec3 c0 = vec3(0.16, 0.18, 0.58), c1 = vec3(0.1, 0.62, 0.8), c2 = vec3(0.2, 0.68, 0.35), c3 = vec3(0.95, 0.5, 0.1), c4 = vec3(0.9, 0.24, 0.14);
  k = clamp(k, 0.0, 1.0) * 4.0;
  return k < 1.0 ? mix(c0, c1, k) : k < 2.0 ? mix(c1, c2, k - 1.0) : k < 3.0 ? mix(c2, c3, k - 2.0) : mix(c3, c4, k - 3.0);
}
// 場面ごとの 字の描き方。m = 字 / hl = 字のまわりの にじみ / L = 光
float wordOf(vec4 mk, int sty, vec2 q, float L){
  float m = mk.r, hl = mk.g;
  float d = clamp(m * L * 1.7 + hl * L * 0.22, 0.0, 1.0);
  float ed = clamp(fwidth(m) * 2.2, 0.0, 1.0); // 字の輪郭
  vec2 c2 = floor(q / 2.0);
  if (sty == 1) { // 砂: 粗い粒(升ごとに 位置のずれた 丸い粒)
    vec2 cc = floor(q / 3.5), f = fract(q / 3.5) - 0.5 - (vec2(hs(cc), hs(cc + 7.1)) - 0.5) * 0.5;
    return step(1.0 - min(1.0, d * 1.6), hs(cc * 1.3 + 2.0)) * smoothstep(0.48, 0.28, length(f)) * (0.75 + 0.25 * hs(cc + 3.3));
  }
  if (sty == 2) { // 焼けた紙: 縁だけ 明るく焼け、内は まだらに残る
    return ed * L * 1.6 * (0.7 + 0.3 * hs(c2 + floor(uTime * 14.0))) + m * L * 0.35 * step(0.55, hs(floor(q / 3.0) + floor(uTime * 3.0)));
  }
  if (sty == 3) { // 毛・筆: 短い筆致(向きは ゆっくり変わる流れ)
    vec2 cc = floor(q / 6.0), f = fract(q / 6.0) - 0.5;
    float a = (hs(floor(q / 40.0)) + hs(cc) * 0.25) * 3.1416 + sin(q.y * 0.02 + uTime * 0.3) * 0.6;
    vec2 dir = vec2(cos(a), sin(a));
    float along = dot(f, dir), across = dot(f, vec2(-dir.y, dir.x));
    float ln = smoothstep(0.09, 0.0, abs(across)) * smoothstep(0.5, 0.3, abs(along));
    return ln * step(1.0 - min(1.0, d * 1.8), hs(cc * 1.7 + 5.0)) * 1.3 + m * smoothstep(0.55, 0.95, L) * 0.12;
  }
  if (sty == 4) { // 線画(植物・機材): 輪郭の細い線だけ
    return smoothstep(0.15, 0.6, ed) * L * 1.4;
  }
  if (sty == 5) { // 網目(4次元の輪)/ 輪切り(管): 字の中に 格子の線
    float gx = abs(fract(q.x / 9.0) - 0.5) * 9.0, gy = abs(fract(q.y / 9.0) - 0.5) * 9.0;
    float g = max(step(3.9, gx), step(3.9, gy));
    return (g * m * L * 1.3 + ed * L * 0.8);
  }
  if (sty == 6) { // 星: まばらな光の点と 小さな十字の光
    vec2 cc = floor(q / 5.0), f = fract(q / 5.0) * 5.0 - (vec2(hs(cc), hs(cc + 9.7)) * 2.6 + 1.2);
    float on = step(1.0 - min(1.0, d * 1.5), hs(cc * 2.1 + 1.0));
    float r2 = dot(f, f);
    return on * (exp(-r2 / 0.9) * 1.6 + 0.5 * exp(-abs(f.x) * 1.2 - f.y * f.y * 5.0) + 0.5 * exp(-abs(f.y) * 1.2 - f.x * f.x * 5.0)) * (0.65 + 0.35 * hs(cc + floor(uTime * 6.0))) + m * smoothstep(0.55, 0.95, L) * 0.1;
  }
  if (sty == 7) { // 円の詰め合わせ(網): 大きさの違う 細い輪
    vec2 cc = floor(q / 7.0), f = fract(q / 7.0) * 7.0 - 3.5;
    float rr = 1.0 + hs(cc) * 2.2;
    return step(1.0 - min(1.0, d * 1.6), hs(cc * 1.9 + 4.0)) * smoothstep(0.9, 0.2, abs(length(f) - rr)) * 1.2 + ed * L * 0.5;
  }
  // 0: 細かい粒(しずく・クライン)
  float st = hs(c2 * 1.37 + 3.1), fl = hs(c2 + floor(uTime * 9.0) * 1.91);
  return step(1.0 - d, mix(st, fl, 0.45)) * (0.6 + 0.4 * st) + m * smoothstep(0.55, 0.95, L) * 0.22;
}
void main(){
  vec2 q = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uS; // CSS px、上が 0
  vec3 ground = uDark > 0.5 ? vec3(0.0) : vec3(0.94, 0.935, 0.92);
  vec3 lineC = uDark > 0.5 ? vec3(0.96) : vec3(0.05);
  if (uExit.x > 0.5) {
    float p = clamp(uExit.y, 0.0, 1.0);
    float pp = p * p * (3.0 - 2.0 * p);
    float s = mix(1.0, 0.0025, pow(pp, 0.8));
    float dy = q.y - uExit.z;
    vec3 acc = vec3(0.0);
    for (int j = 0; j < 6; j++) { // 吸い込まれる向きに のびる(動きの残像)
      float sj = s * (1.0 + 0.55 * pp * float(j) / 5.0);
      float sy = uExit.z + dy / sj;
      vec3 c = (sy < 0.0 || sy > uCss.y) ? ground : texture(uSnap, vec2(q.x / uCss.x, sy / uCss.y)).rgb;
      acc += c;
    }
    vec3 col = acc / 6.0;
    col = uDark > 0.5 ? min(col * mix(1.0, 2.4, pp), vec3(1.0)) : max(col - (1.0 - col) * 1.4 * pp, vec3(0.0));
    float ln = exp(-dy * dy / 1.1);
    vec3 fin = mix(ground, lineC, ln);
    col = mix(col, fin, smoothstep(0.72, 1.0, p));
    o = vec4(col, 1.0);
    return;
  }
  // 光の残像
  float best = 0.0, bk = 1.0, L = 0.0;
  for (int i = 0; i < ${NP}; i++) {
    if (i >= uN) break;
    vec4 b = uP[i];
    // 字を浮かせる光(点ごと)
    if ((i & 1) == 0 || i == uN - 1) { // 字を浮かせる光は 1つおきの点で足りる(半径が大きい)
      float fa = 1.0 - smoothstep(0.35, 1.6, b.z);
      vec2 db = q - b.xy;
      L = max(L, exp(-dot(db, db) / (uR * uR)) * fa * (b.w > 1.75 ? 0.75 : 1.0));
    }
    if (i == 0) continue;
    vec4 a = uP[i - 1];
    if (fract(b.w) > 0.25 || b.w > 1.75) continue; // 線の始まり / ひとりで漂う光は 残像を出さない
    vec2 ab = b.xy - a.xy; float l2 = max(dot(ab, ab), 1e-4);
    float h = clamp(dot(q - a.xy, ab) / l2, 0.0, 1.0);
    vec2 dd = q - (a.xy + ab * h);
    float age = mix(a.z, b.z, h), k = age / 0.95;
    if (k >= 1.0) continue;
    // 指の速さで 残像を変える(2026-12-06 本人「一定の線すぎる」): 速いほど 太く・明るく・長く残る。ゆっくりだと 細く淡い
    float sp = mix(uSp[i - 1], uSp[i], h);
    k = age / mix(0.45, 1.1, sp);
    if (k >= 1.0) continue;
    float r = mix(1.6, 26.0, pow(k, 0.7)) * (0.45 + 1.25 * sp) + 5.0 * sp;
    vec2 nn = normalize(vec2(-ab.y, ab.x));
    float c = dot(dd, nn) / r; // 幅の中の位置(−1〜1)
    float d2 = dot(dd, dd);
    // 長時間露光の光の筋: 幅の中に 動きに沿った細い筋(位置は 線ごとに決まる)。尾ほど 筋が ばらける
    float fib = 0.5 + 0.5 * hs(vec2(floor(c * mix(5.0, 11.0, k) + 40.0), float(i / 6)));
    fib = mix(1.0, fib, smoothstep(0.05, 0.5, k));
    float I = exp(-d2 / (r * r)) * pow(1.0 - k, 1.25) * mix(1.15, 0.6, k) * (0.3 + 0.95 * sp) * fib;
    if (I > best) { best = I; bk = clamp(k + abs(c) * 0.5, 0.0, 1.0); } // 幅の外ほど 先の色(帯が並ぶ)
  }
  vec2 cell = floor(q / 2.0);
  float gr = 0.82 + 0.36 * hs(cell + floor(uTime * 24.0));
  best = min(best * gr, 1.0);
  // 字: 光の当たった所だけ浮く。浮き方は その場面の描き方にそろえる(2026-12-06 本人「表現がそれぞれのシーンと同一に」)。書体も 場面ごとに替わる(uMask)
  float word = uSty.z < 1.0 ? mix(wordOf(texture(uMaskP, q / uCss), int(uSty.y + 0.5), q, L), wordOf(texture(uMask, q / uCss), int(uSty.x + 0.5), q, L), uSty.z)
                            : wordOf(texture(uMask, q / uCss), int(uSty.x + 0.5), q, L);
  word = min(word, 1.0);
  vec3 col;
  if (uDark > 0.5) col = rampD(bk) * best + vec3(word) * 0.95; // 重ね方: スクリーン
  else col = (vec3(1.0) - best * (vec3(1.0) - rampL(bk))) * (1.0 - word * 0.9); // 重ね方: 乗算
  o = vec4(col, 1.0);
}`;

type Pt = { x: number; y: number; t: number; w: number; sp: number };

export function mountNav(root: HTMLElement): () => void {
  const base = (root.dataset.base ?? '').replace(/\/$/, '');
  const qs = new URLSearchParams(location.search);
  const IDLE = qs.get('idle') !== '0';
  const WORDS = [
    { label: 'WORKS', href: `${base}/works/` },
    { label: 'ABOUT', href: `${base}/about/` },
    { label: 'CONTACT', href: `${base}/contact/` },
  ];
  const cv = document.createElement('canvas');
  cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:2;pointer-events:none;mix-blend-mode:screen;';
  root.appendChild(cv);
  const gl = cv.getContext('webgl2', { antialias: false, alpha: false, depth: false, premultipliedAlpha: false, preserveDrawingBuffer: true }); // 光の届く範囲だけ描くので、外は前のコマのまま残す
  if (!gl) { cv.remove(); return () => {}; }
  const sh = (t: number, s: string) => { const x = gl.createShader(t)!; gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.warn('[nav]', gl.getShaderInfoLog(x)); return x; };
  const pr = gl.createProgram()!;
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
  gl.bindAttribLocation(pr, 0, 'aP'); gl.linkProgram(pr); gl.useProgram(pr);
  const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const U = (n: string) => gl.getUniformLocation(pr, n);
  const u = { sp: U('uSp'), res: U('uRes'), s: U('uS'), css: U('uCss'), p: U('uP'), n: U('uN'), mask: U('uMask'), maskP: U('uMaskP'), sty: U('uSty'), snap: U('uSnap'), dark: U('uDark'), time: U('uTime'), r: U('uR'), exit: U('uExit') };
  const tex = () => { const t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255])); return t; };
  const maskT = tex(), snapT = tex();
  gl.uniform1i(u.mask, 0); gl.uniform1i(u.snap, 1); gl.uniform1i(u.maskP, 2);

  // 場面ごとの 字の浮き方。[はじまりの秒, 描き方]。0 細かい粒 / 1 砂 / 2 焼けた縁 / 3 筆致・毛 / 4 輪郭の線 / 5 網目 / 6 星 / 7 円の詰め合わせ
  const SCN: [number, number][] = [[0, 3], [4.6, 0], [9.5, 1], [17.5, 2], [19.6, 3], [27.5, 4], [34.5, 4], [42.8, 5], [56, 5], [62, 6], [72, 7], [84, 0]];
  let curScn = 0, prvScn = 0, scnAt = -9;
  const scnOf = (t: number) => { let i = 0; for (let j = 0; j < SCN.length; j++) if (t >= SCN[j][0]) i = j; return i; };
  // 書体: 1文字ごとに 違う書体で、しかも 次々に入れ替わる(2026-12-06 本人)。本人の手持ちの書体 26種を、Mac の中で 1文字ずつ画像にした物(書体のファイルはサイトに置かない)
  type Letters = { cw: number; ch: number; letters: string; fonts: { font: string; w: number[] }[] };
  const atlas: { ok: boolean; meta: Letters; img: HTMLImageElement | null; tint: Record<string, HTMLCanvasElement> } = { ok: false, meta: { cw: 0, ch: 0, letters: '', fonts: [] }, img: null, tint: {} };
  // 書き出した字は 白で、字の外は 透けている。色(赤 = 字 / 緑 = にじみ)を付けた写しを作って描く
  const atlasImg = (fill: string) => {
    if (atlas.tint[fill]) return atlas.tint[fill];
    const im = atlas.img!, t = document.createElement('canvas'); t.width = im.width; t.height = im.height;
    const x = t.getContext('2d')!; x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = fill; x.fillRect(0, 0, t.width, t.height); // 字の形(透け)のまま 色だけ替える
    atlas.tint[fill] = t; return t;
  };
  // 字ごとの いまの書体と、次に替わる時刻
  const slots = WORDS.map((w) => [...w.label].map(() => ({ f: Math.floor(Math.random() * 26), next: 0 })));
  let maskDirty = true, maskAt = 0;
  const tickFonts = (now: number) => {
    if (!atlas.ok) return;
    const nf = atlas.meta.fonts.length;
    for (const sl of slots) for (const c of sl) if (now >= c.next) { let f = c.f; while (f === c.f && nf > 1) f = Math.floor(Math.random() * nf); c.f = f; c.next = now + 0.25 + Math.random() * 0.9; maskDirty = true; }
  };
  Promise.all([fetch(`${base}/lab/nav/navletters.json`).then((r) => r.json()), new Promise<HTMLImageElement>((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = `${base}/lab/nav/navletters.png`; })])
    .then(([m, im]) => { atlas.meta = m as Letters; atlas.img = im; atlas.ok = true; layout(); }).catch(() => { /* 画像が無ければ 画面の書体のまま */ });
  // 字の在りか(CSS px)と、字の型(r: 字 / g: 字のまわりの にじみ)
  let W = 1, H = 1, S = 1, R = 120;
  let boxes: { x0: number; y0: number; x1: number; y1: number }[] = [];
  const mc = document.createElement('canvas');
  let lastDk = -1;
  const layout = () => {
    const r = root.getBoundingClientRect();
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    S = 0.5; // 軽さのため 半分の細かさで描いて引きのばす(粒は 2 CSS px の升 = この面の 1画素)
    // 大きさが変わった時だけ 面を作り直す(同じ大きさでも 作り直すと 中身が消える。字の書体が替わるたびに ここを通る)
    const cw0 = Math.round(W * S), ch0 = Math.round(H * S);
    if (cv.width !== cw0 || cv.height !== ch0) { cv.width = cw0; cv.height = ch0; lastDk = -1; }
    R = Math.max(70, Math.min(180, Math.min(W, H) * 0.22));
    const k = 0.5;
    if (mc.width !== Math.round(W * k) || mc.height !== Math.round(H * k)) { mc.width = Math.round(W * k); mc.height = Math.round(H * k); }
    const c = mc.getContext('2d')!;
    c.setTransform(k, 0, 0, k, 0, 0); c.globalCompositeOperation = 'source-over'; c.shadowBlur = 0;
    c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    const fam = getComputedStyle(document.body).fontFamily || 'sans-serif';
    let f = Math.max(40, Math.min(200, Math.min(W, H) * (W > H ? 0.095 : 0.16))); // 横長(PC)は 小さめ(2026-12-06 本人「PCだと Works とかの文字 デカいかも」)
    const pos: [number, number, CanvasTextAlign][] = [[0.08, 0.3, 'left'], [0.92, 0.55, 'right'], [0.08, 0.79, 'left']];
    c.font = `700 ${f}px ${fam}`;
    // 1文字ぶんの幅: その字の 26書体の平均(書体が替わっても 字の並びは動かない)
    const lw = (ch: string, h: number) => { if (!atlas.ok) return c.measureText(ch).width; const li = atlas.meta.letters.indexOf(ch); let a = 0; for (const fo of atlas.meta.fonts) a += fo.w[li]; return a / atlas.meta.fonts.length / atlas.meta.ch * h * 1.08 + h * 0.06; };
    const hh = f * 0.82, HC = hh * 1.45; // HC: 書き出した1文字の升の高さ(升は 字より上下に余白がある)
    const wordW = (i: number) => [...WORDS[i].label].reduce((a, ch) => a + lw(ch, HC), 0);
    const wMax = Math.max(...WORDS.map((_, i) => wordW(i)));
    const k2 = wMax > W * 0.84 ? (W * 0.84) / wMax : 1;
    boxes = WORDS.map((_, i) => {
      const [px, py, al] = pos[i], ww = wordW(i) * k2, x = px * W, y = py * H, x0 = al === 'left' ? x : x - ww;
      return { x0, y0: y - hh * k2 / 2, x1: x0 + ww, y1: y + hh * k2 / 2 };
    });
    const draw = (fill: string) => WORDS.forEach((w, i) => {
      const b = boxes[i], h = HC * k2, yc = (b.y0 + b.y1) / 2; let x = b.x0;
      [...w.label].forEach((ch, j) => {
        const cw = lw(ch, HC) * k2;
        if (atlas.ok) {
          const m = atlas.meta, li = m.letters.indexOf(ch), sw = m.cw / m.ch * h;
          c.drawImage(atlasImg(fill), slots[i][j].f * m.cw, li * m.ch, m.cw, m.ch, x + cw / 2 - sw / 2, yc - h / 2, sw, h);
        } else { c.fillStyle = fill; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(ch, x, (b.y0 + b.y1) / 2); }
        x += cw;
      });
    });
    // にじみ(g): 影だけを置く(字は画面の外へ)
    c.save(); c.shadowColor = '#0f0'; c.shadowBlur = 28 * k; c.shadowOffsetX = 10000 * k; c.translate(-10000, 0); draw('#0f0'); c.restore();
    c.globalCompositeOperation = 'lighter'; draw('#f00'); c.globalCompositeOperation = 'source-over';
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, maskT);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mc);
  };
  layout();
  const ro = new ResizeObserver(() => layout()); ro.observe(root);

  // 地が黒か白か: 下の絵の 16点を、待たずに読む(読み出しを GPU に頼んでおき、終わった分だけ 次の回に受け取る。
  // 絵を丸ごと写して読むと iPhone で止まるため、それはしない)
  type ShotHook = (fn: (c: HTMLCanvasElement) => void) => void;
  const hook = (window as unknown as { __morphShot?: ShotHook }).__morphShot;
  let dark = 1, darkT = 1, fr = 0, lumV = -1, nS = 0;
  let pbo: WebGLBuffer | null = null, fence: WebGLSync | null = null, eg: WebGL2RenderingContext | null = null;
  const rb = new Uint8Array(64);
  const sample = (c: HTMLCanvasElement) => {
    nS++; const g = eg ?? (c.getContext('webgl2') as WebGL2RenderingContext | null);
    if (!g) return;
    eg = g;
    if (!pbo) { pbo = g.createBuffer(); g.bindBuffer(g.PIXEL_PACK_BUFFER, pbo); g.bufferData(g.PIXEL_PACK_BUFFER, 64, g.STREAM_READ); g.bindBuffer(g.PIXEL_PACK_BUFFER, null); }
    if (fence) {
      if (g.clientWaitSync(fence, 0, 0) === g.TIMEOUT_EXPIRED) return; // まだ終わっていない: 待たない
      g.deleteSync(fence); fence = null;
      g.bindBuffer(g.PIXEL_PACK_BUFFER, pbo); g.getBufferSubData(g.PIXEL_PACK_BUFFER, 0, rb); g.bindBuffer(g.PIXEL_PACK_BUFFER, null);
      let s = 0; for (let i = 0; i < 64; i += 4) s += rb[i] * 0.2126 + rb[i + 1] * 0.7152 + rb[i + 2] * 0.0722;
      lumV = s / 16 / 255; darkT = lumV < 0.5 ? 1 : 0;
    }
    const prev = g.getParameter(g.READ_FRAMEBUFFER_BINDING) as WebGLFramebuffer | null;
    g.bindFramebuffer(g.READ_FRAMEBUFFER, null); g.bindBuffer(g.PIXEL_PACK_BUFFER, pbo);
    for (let i = 0; i < 16; i++) g.readPixels(Math.floor(((i % 4) + 0.5) * c.width / 4), Math.floor((Math.floor(i / 4) + 0.5) * c.height / 4), 1, 1, g.RGBA, g.UNSIGNED_BYTE, i * 4);
    g.bindBuffer(g.PIXEL_PACK_BUFFER, null); g.bindFramebuffer(g.READ_FRAMEBUFFER, prev);
    fence = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0);
  };

  // 光の点(古い → 新しい)
  const pts: Pt[] = [];
  let lastIn = -1e9, lastPt = 0;
  let tFix: number | null = null; // 確認用(__nav): 時刻を止める
  const now = () => tFix ?? performance.now() / 1000;
  const push = (x: number, y: number, ghost: boolean, start: boolean) => {
    const t = now(), l = pts[pts.length - 1];
    if (!start && l && Math.hypot(l.x - x, l.y - y) < 2 && t - l.t < 0.05) return;
    const gap = !l || t - l.t > 0.25;
    // 速さ(0〜1): 1秒に 画面の短い辺の 2.5倍で 1。なめらかに
    const raw = !l || start || gap ? 0 : Math.min(1, Math.hypot(x - l.x, y - l.y) / Math.max(1e-3, t - l.t) / (Math.min(W, H) * 2.5));
    const sp = l && !start && !gap ? l.sp + (raw - l.sp) * 0.45 : raw;
    pts.push({ x, y, t, w: (ghost ? 2 : 1) + (start || gap ? 0.5 : 0), sp });
    if (pts.length > NP) pts.shift();
  };
  const loc = (e: { clientX: number; clientY: number }) => { const r = root.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] as const; };
  const onUI = (t: EventTarget | null) => t instanceof Element && !!t.closest('button, a, input, .site-bar, [data-lp]');
  const inHero = () => window.scrollY < H * 0.5;

  // 字が いま光っているか(押す前に浮いていた字だけ 入口になる)
  const litAt = [-1e9, -1e9, -1e9];
  const lit = (i: number, t: number) => {
    const b = boxes[i]; let v = 0;
    for (const p of pts) {
      const fa = 1 - Math.min(1, Math.max(0, (t - p.t - 0.35) / 1.25));
      const dx = Math.max(b.x0 - p.x, 0, p.x - b.x1), dy = Math.max(b.y0 - p.y, 0, p.y - b.y1);
      v = Math.max(v, Math.exp(-(dx * dx + dy * dy) / (R * R)) * fa * (p.w >= 1.75 ? 0.75 : 1));
    }
    return v;
  };
  const hit = (x: number, y: number) => boxes.findIndex((b) => x > b.x0 - 14 && x < b.x1 + 14 && y > b.y0 - 14 && y < b.y1 + 14);

  let down: { x: number; y: number; t: number; lit: boolean[]; id: number } | null = null;
  let touching = false;
  const onDown = (e: PointerEvent) => {
    if (exiting || !inHero() || onUI(e.target)) return;
    const [x, y] = loc(e), t = now();
    down = { x, y, t, lit: boxes.map((_, i) => t - litAt[i] < 1.2), id: e.pointerId };
    touching = e.pointerType !== 'mouse';
    lastIn = t; push(x, y, false, true);
  };
  const onMove = (e: PointerEvent) => {
    if (exiting || !inHero()) return;
    if (e.pointerType !== 'mouse' && !touching) return;
    const [x, y] = loc(e); lastIn = now();
    const cl = (e.getCoalescedEvents && e.getCoalescedEvents()) || [];
    if (cl.length > 1) for (const q of cl) { const [a, b] = loc(q); push(a, b, false, false); }
    else push(x, y, false, false);
  };
  const onUp = (e: PointerEvent) => {
    touching = false;
    const d = down; down = null;
    if (!d || d.id !== e.pointerId || exiting) return;
    const [x, y] = loc(e), t = now();
    if (Math.hypot(x - d.x, y - d.y) > 10 || t - d.t > 0.45) return;
    const i = hit(x, y);
    if (i >= 0 && (d.lit[i] || e.pointerType === 'mouse' && t - litAt[i] < 0.3)) exit(WORDS[i].href);
  };
  const onTouchMove = (e: TouchEvent) => { // 縦に送り始めて pointercancel になった後も 跡を拾う
    if (exiting || !inHero()) return;
    const tt = e.touches[0]; if (!tt) return;
    const [x, y] = loc(tt); lastIn = now(); push(x, y, false, false);
  };
  // 上の帯のメニューも、同じ出口を通す
  const onClick = (e: MouseEvent) => {
    const a = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('.site-bar a') : null;
    if (!a || exiting || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault(); e.stopImmediatePropagation();
    exit(a.href);
  };
  window.addEventListener('pointerdown', onDown, { capture: true, passive: true });
  window.addEventListener('pointermove', onMove, { capture: true, passive: true });
  window.addEventListener('pointerup', onUp, { capture: true, passive: true });
  window.addEventListener('pointercancel', onUp, { capture: true, passive: true });
  window.addEventListener('touchmove', onTouchMove, { capture: true, passive: true });
  window.addEventListener('click', onClick, { capture: true });

  // 出口: 絵を1枚とって、1本の横線へ吸い込む → 線のまま次のページへ
  let exiting = false, exitT = 0, exitY = 0, snapOk = false, hold = false;
  const EXIT = 0.95, HOLD = 0.22;
  let target = '';
  const exit = (href: string) => {
    if (exiting) return;
    exiting = true; target = href; exitT = now() + 0.02; exitY = H * 0.5;
    const take = (c: HTMLCanvasElement) => {
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, snapT);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
      snapOk = true;
    };
    if (hook) hook(take); else snapOk = true;
    cv.style.mixBlendMode = 'normal';
    const bar = document.querySelector<HTMLElement>('.site-bar');
    if (bar) { bar.style.transition = 'opacity .3s'; bar.style.opacity = '0'; }
  };

  // ひとりで漂う光: 触らずに 9 秒たつと、6 秒 漂って 7 秒 休む
  const ghost = (t: number) => {
    if (!IDLE || exiting || !inHero()) return;
    const idle = t - Math.max(lastIn, t0);
    if (idle < 9) return;
    const ph = (idle - 9) % 13;
    if (ph > 6) return;
    const g = t * 0.55;
    const x = W * (0.5 + 0.4 * Math.sin(g * 0.71 + 0.6) * Math.cos(g * 0.23));
    const y = H * (0.52 + 0.34 * Math.sin(g * 0.53 + 1.9));
    if (t - lastPt > 1 / 30) { push(x, y, true, ph < 0.05); lastPt = t; }
  };

  // 確かめ用(?nav=1 の間だけ): 止まり・エラー・GPU の喪失を 画面の左下に出す(何も起きなければ 出さない。&diag=1 で 常に)
  const diag = document.createElement('div');
  diag.style.cssText = 'position:fixed;left:8px;bottom:calc(env(safe-area-inset-bottom,0px) + 40px);z-index:2147483001;font:10px/1.4 ui-monospace,Menlo,monospace;color:#fff;background:rgba(0,0,0,.72);padding:4px 6px;white-space:pre;pointer-events:none;max-width:90vw;overflow:hidden;display:none';
  document.body.appendChild(diag);
  const dg = { err: [] as string[], lost: '', stalls: [] as string[], always: qs.get('diag') === '1', lastF: 0 };
  const devT = () => { const m = (window as unknown as { __morph?: { devT?: number[] } }).__morph; return m?.devT ? m.devT[0] : -1; };
  const onErr = (e: ErrorEvent) => { dg.err.push(String(e.message).slice(0, 90)); };
  const onRej = (e: PromiseRejectionEvent) => { dg.err.push('rej ' + String(e.reason).slice(0, 86)); };
  window.addEventListener('error', onErr); window.addEventListener('unhandledrejection', onRej);
  const engCv = root.querySelector('canvas[data-canvas]');
  const onLost = () => { dg.lost = `GPU喪失(本体) @${devT().toFixed(1)}s`; };
  engCv?.addEventListener('webglcontextlost', onLost);
  cv.addEventListener('webglcontextlost', () => { dg.lost += ` GPU喪失(入口の層) @${devT().toFixed(1)}s`; });
  const showDiag = () => {
    const lines = [...(dg.lost ? [dg.lost] : []), ...dg.stalls.slice(-4), ...dg.err.slice(-3)];
    if (dg.always) lines.unshift(`t ${devT().toFixed(1)}s  ${(navigator.userAgent.match(/(iPhone|Mac|Android)[^;)]*/)?.[0] ?? '')}`);
    diag.style.display = lines.length ? 'block' : 'none';
    diag.textContent = lines.join('\n');
  };
  const pa = new Float32Array(NP * 4), spa = new Float32Array(NP);
  const t0 = now();
  let raf = 0, shown = true, prevBox = [0, 0, 0, 0];
  const frame = () => {
    raf = requestAnimationFrame(frame);
    const t = now();
    { const pn = performance.now(); if (dg.lastF && pn - dg.lastF > 700 && document.visibilityState === 'visible') dg.stalls.push(`止まり ${((pn - dg.lastF) / 1000).toFixed(1)}秒 @${devT().toFixed(1)}s`); dg.lastF = pn; if (fr % 15 === 0 || dg.always) showDiag(); }
    if (hook && !exiting && fr++ % 3 === 0) hook(sample);
    dark = darkT;
    ghost(t);
    while (pts.length && t - pts[0].t > 1.7) pts.shift();
    for (let i = 0; i < boxes.length; i++) if (lit(i, t) > 0.32) litAt[i] = t;
    const dk = dark > 0.5 ? 1 : 0;
    if (!exiting) cv.style.mixBlendMode = dk ? 'screen' : 'multiply';
    // 何も無い間は 層ごと消す(重ねる層が画面にあるだけで、合成の手間が毎コマかかるため。iPhone で重い)
    const vis = exiting || pts.length > 0;
    if (vis !== shown) { cv.style.visibility = vis ? 'visible' : 'hidden'; shown = vis; if (vis) lastDk = -1; }
    if (!vis) return;
    gl.viewport(0, 0, cv.width, cv.height);
    // 光の届く範囲だけ描く(外は前のコマの地の色のまま。地の色は 重ね方が変わった時と 出口では 全面を描き直す)
    if (!exiting && dk === lastDk && pts.length) {
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (const p of pts) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
      const m = R * 1.6 + 30, bx0 = Math.max(0, Math.floor((x0 - m) * S)), bx1 = Math.min(cv.width, Math.ceil((x1 + m) * S));
      const by0 = Math.max(0, Math.floor((H - y1 - m) * S)), by1 = Math.min(cv.height, Math.ceil((H - y0 + m) * S));
      const sx0 = Math.min(bx0, prevBox[0]), sy0 = Math.min(by0, prevBox[1]), sx1 = Math.max(bx1, prevBox[2]), sy1 = Math.max(by1, prevBox[3]); // 前のコマの範囲も消す
      prevBox = [bx0, by0, bx1, by1];
      gl.enable(gl.SCISSOR_TEST); gl.scissor(sx0, sy0, Math.max(0, sx1 - sx0), Math.max(0, sy1 - sy0));
    } else { gl.disable(gl.SCISSOR_TEST); prevBox = [0, 0, cv.width, cv.height]; }
    lastDk = dk;
    for (let i = 0; i < NP; i++) {
      const p = pts[i];
      pa.set(p ? [p.x, p.y, t - p.t, p.w] : [0, 0, 99, 0], i * 4);
      spa[i] = p ? p.sp : 0;
    }
    gl.uniform1fv(u.sp, spa);
    gl.uniform2f(u.res, cv.width, cv.height); gl.uniform1f(u.s, S); gl.uniform2f(u.css, W, H);
    gl.uniform4fv(u.p, pa); gl.uniform1i(u.n, pts.length);
    gl.uniform1f(u.dark, dk); gl.uniform1f(u.time, t - t0); gl.uniform1f(u.r, R);
    { // 場面が替わったら、書体と描き方を 0.7秒で移す(前の字の型は 2番に残す)
      const m = (window as unknown as { __morph?: { devT?: number[] } }).__morph, si = scnOf(m?.devT ? m.devT[0] : 0);
      if (si !== curScn) { prvScn = curScn; curScn = si; scnAt = performance.now() / 1000; }
      const mx = Math.min(1, (performance.now() / 1000 - scnAt) / 0.7);
      gl.uniform3f(u.sty, SCN[curScn][1], SCN[prvScn][1], mx * mx * (3 - 2 * mx));
      const pn = performance.now() / 1000;
      tickFonts(pn);
      if (maskDirty && pn - maskAt > 0.1) { maskDirty = false; maskAt = pn; layout(); } // 字の型の描き直しは 1秒に10回まで
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, maskT); // 描き方の移りは 同じ字の型で
    }
    const ep = exiting && snapOk ? Math.max(0, (t - exitT) / EXIT) : 0;
    gl.uniform3f(u.exit, exiting && snapOk ? 1 : 0, ep, exitY);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, maskT);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, snapT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (exiting && snapOk && !hold && t - exitT > EXIT + HOLD && target) {
      try { sessionStorage.setItem('heroNavLine', JSON.stringify({ y: exitY / H, dark: dk })); } catch { /* 保存できなくても移る */ }
      const go = target; target = '';
      location.assign(go);
    }
  };
  raf = requestAnimationFrame(frame);
  // 戻る操作で このページに帰ってきた時(bfcache)は、出口の途中のまま止まっているので 元に戻す
  const onShow = (e: PageTransitionEvent) => {
    if (!e.persisted) return;
    exiting = false; snapOk = false; cv.style.mixBlendMode = 'screen';
    const bar = document.querySelector<HTMLElement>('.site-bar'); if (bar) bar.style.opacity = '';
  };
  window.addEventListener('pageshow', onShow);
  // 確認用: 光の点を置く / 時刻を止める / 出口の途中で止める
  (window as unknown as Record<string, unknown>).__nav = {
    inject: (a: number[][]) => { tFix = tFix ?? performance.now() / 1000; pts.length = 0; for (const [x, y, age, w, sp] of a) pts.push({ x: x * W, y: y * H, t: tFix - age, w, sp: sp ?? 0.6 }); },
    freeze: (on: boolean) => { tFix = on ? performance.now() / 1000 : null; },
    exitAt: (p: number) => { if (!exiting) { hold = true; exit(`${base}/works/`); } tFix = performance.now() / 1000; exitT = tFix - p * EXIT; },
    state: () => ({ dark, lumV, nS, fence: !!fence, n: pts.length, boxes, W, H }),
  };

  return () => {
    cancelAnimationFrame(raf); ro.disconnect();
    window.removeEventListener('pointerdown', onDown, { capture: true });
    window.removeEventListener('pointermove', onMove, { capture: true });
    window.removeEventListener('pointerup', onUp, { capture: true });
    window.removeEventListener('pointercancel', onUp, { capture: true });
    window.removeEventListener('touchmove', onTouchMove, { capture: true });
    window.removeEventListener('click', onClick, { capture: true });
    window.removeEventListener('pageshow', onShow);
    window.removeEventListener('error', onErr); window.removeEventListener('unhandledrejection', onRej); engCv?.removeEventListener('webglcontextlost', onLost); diag.remove();
    cv.remove();
  };
}
