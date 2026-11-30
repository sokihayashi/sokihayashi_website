// ヒーロー(/lab/morph-3d/)の ?type=mix だけが読み込む。字を「絵の上に重ねる紙」にせず、絵の粒の行き先・絵の式そのものにするための材料を作る。
//   t4:  4次元の輪の穴を通る1行の英文。塗りの点を、x の小さい順に(座標は 大文字の高さ = 1)
//   gk:  網の穴1つに1字。和文の字ごとの輪郭の点(座標は 升の中 −0.5〜0.5)
//   field: クラドニ・芽。画面に組んだ和文までの距離と、その向き(砂が集まる線の式に混ぜる)
// 文は本人のもの。句点まで そのまま(切らない・言い換えない)。書体は仮(/lab/type/SOURCES.md)。
// 画面には出さない canvas に描いて読むだけ。毎コマの仕事は無い。

export const TY_EN = 'EVERY OBJECT THE POSSIBILITY OF ANOTHER OBJECT '; // 末尾の空き1つ: 輪になって繰り返す
export const TY_CHL = 'ものの形を決めているのは、ものそれ自体ではないのかもしれない。';
export const TY_GK = '線を引くことで面が生まれ、面を重ねることで奥行きが生まれる。';
// クラドニの行の割り(組み。文の順は そのまま)。縦長 7行 / 横長 4行。字の大きさ = 行の幅 ÷ 字の数(ベタ組みで左右いっぱい)
const CHL_TALL = [3, 5, 5, 4, 4, 5, 5], CHL_WIDE = [6, 8, 8, 9];
export const GK_PER = 2048; // 網: 1字あたりの輪郭の点の数

type Spec = { family: string; file: string; weight: string; vars?: string };
const FONTS: Spec[] = [
  { family: 'KNotoJP', file: 'noto-serif-jp-subset-200-normal.woff2', weight: '200' },
  { family: 'KFrauncesD', file: 'fraunces-latin-full-normal.woff2', weight: '100 900', vars: '"opsz" 144, "SOFT" 0, "WONK" 0' },
];
const loadFonts = (base: string) => Promise.all(FONTS.map((s) => {
  const d: FontFaceDescriptors & { variationSettings?: string } = { weight: s.weight, style: 'normal' };
  if (s.vars) d.variationSettings = s.vars;
  return new FontFace(s.family, `url(${base}/lab/type/${s.file}) format('woff2')`, d).load().then((f) => { document.fonts.add(f); return true; });
}));

const rnd = (seed: number) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// 字画の向き(墨の濃さの勾配を まわり 5×5 で集めた、構造テンソルの主軸に直角な向き)。点を、字画に沿う短い線として刷るため。
// 返すのは 0〜1(= 角度 ÷ π。canvas の座標で、x 軸から y 軸(下)へ回る向き)
function strokeDir(im: Uint8ClampedArray, W: number, H: number) {
  const a = (x: number, y: number) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : im[(y * W + x) * 4 + 3]);
  const gx = new Float32Array(W * H), gy = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    gx[y * W + x] = a(x + 1, y - 1) + 2 * a(x + 1, y) + a(x + 1, y + 1) - a(x - 1, y - 1) - 2 * a(x - 1, y) - a(x - 1, y + 1);
    gy[y * W + x] = a(x - 1, y + 1) + 2 * a(x, y + 1) + a(x + 1, y + 1) - a(x - 1, y - 1) - 2 * a(x, y - 1) - a(x + 1, y - 1);
  }
  return (x: number, y: number) => {
    let xx = 0, yy = 0, xy = 0;
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const px = x + i, py = y + j; if (px < 0 || py < 0 || px >= W || py >= H) continue; const u = gx[py * W + px], v = gy[py * W + px]; xx += u * u; yy += v * v; xy += u * v; }
    const t = 0.5 * Math.atan2(2 * xy, xx - yy) + Math.PI / 2; // 主軸(字画を横切る向き)に直角
    if (Math.hypot(xx - yy, 2 * xy) < 0.55 * (xx + yy)) return 0; // 向きが定まらない所(字画の端・交わり・曲がり角): 0 = 点のまま
    return Math.min(0.996, Math.max(0.006, (((t / Math.PI) % 1) + 1) % 1));
  };
}
// 点の y と 字画の向きを、1つの数に詰める(絵は 1点 2数。読む絵を増やさないため): 整数部 = (y + 1) × 2048、小数部 = 向き(0〜1 = 0〜π)
const packY = (y: number, ang: number) => Math.floor((y + 1) * 2048) + (ang <= 0 ? 0.0005 : Math.min(0.996, Math.max(0.006, ang)));

export type TypeField = { data: Uint8Array; w: number; h: number; gap: number; dmax: number };
export type TypeForm = {
  t4: { pts: Float32Array; n: number; len: number; xs: Float32Array };
  gk: { pts: Float32Array; nc: number };
  field: (W: number, H: number) => TypeField;
};

// 1行の英文の塗りの点。CH = 大文字の高さ(描く時の画素)。墨の画素1つに点1つ(画素の中で少しずらす)。多すぎれば間引く
function buildT4(maxPts: number) {
  const CH = 120, c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true })!;
  const font = (px: number) => `100 ${px}px KFrauncesD, serif`;
  x.font = font(200);
  const capR = x.measureText('H').actualBoundingBoxAscent / 200, px = CH / capR, tr = px * 0.012;
  x.font = font(px);
  const chars = [...TY_EN], pos: number[] = [];
  for (let i = 0; i <= chars.length; i++) pos.push(x.measureText(TY_EN.slice(0, i)).width + i * tr);
  const Wc = Math.ceil(pos[chars.length]), top = Math.ceil(CH * 0.3), Hc = Math.ceil(CH * 1.62);
  c.width = Wc; c.height = Hc;
  x.font = font(px); x.fillStyle = '#000'; x.textBaseline = 'alphabetic';
  chars.forEach((ch, i) => { if (ch !== ' ') x.fillText(ch, pos[i] + tr / 2, top + CH); });
  const im = x.getImageData(0, 0, Wc, Hc).data;
  let cnt = 0;
  for (let i = 3; i < im.length; i += 4) if (im[i] > 60) cnt++;
  const keep = Math.min(1, maxPts / Math.max(1, cnt)), r = rnd(7), out: number[] = [], sd = strokeDir(im, Wc, Hc);
  for (let px0 = 0; px0 < Wc; px0++) for (let py = 0; py < Hc; py++) {
    if (im[(py * Wc + px0) * 4 + 3] <= 60 || r() > keep) continue;
    out.push((px0 + 0.5 + (r() - 0.5) * 0.8) / CH, packY((top + CH - (py + 0.5 + (r() - 0.5) * 0.8)) / CH, ((v) => (v <= 0 ? 0 : 1 - v))(sd(px0, py)))); // y: 0 = 字の下端(ベースライン), 1 = 大文字の上端。向きは y を上向きに直して入れる
  }
  const n = Math.min(maxPts, out.length / 2), pts = new Float32Array(n * 2), xs = new Float32Array(n);
  // x の小さい順(列ごとに拾ったので、ほぼ並んでいる。ずらした分だけ入れ替わるのを、並べ直す)
  const idx = Array.from({ length: n }, (_, i) => i).sort((a, b) => out[a * 2] - out[b * 2]);
  idx.forEach((j, i) => { pts[i * 2] = out[j * 2]; pts[i * 2 + 1] = out[j * 2 + 1]; xs[i] = out[j * 2]; });
  return { pts, n, len: Wc / CH, xs };
}

// 和文の字ごとの輪郭の点(墨の画素のうち、隣に墨でない画素があるもの)
function buildGk() {
  const chars = [...TY_GK], S = 320, F = 256, c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true })!;
  c.width = S; c.height = S;
  const pts = new Float32Array(chars.length * GK_PER * 2), r = rnd(11);
  chars.forEach((ch, ci) => {
    x.clearRect(0, 0, S, S);
    x.font = `200 ${F}px KNotoJP, serif`; x.fillStyle = '#000'; x.textBaseline = 'alphabetic'; x.textAlign = 'center';
    x.fillText(ch, S / 2, S / 2 + F * 0.38); // 仮想ボディ(全角の升)の中心を、升の中心に
    const im = x.getImageData(0, 0, S, S).data, on = (px: number, py: number) => px >= 0 && py >= 0 && px < S && py < S && im[(py * S + px) * 4 + 3] > 100;
    const ed: number[] = [], sd = strokeDir(im, S, S);
    for (let py = 0; py < S; py++) for (let px = 0; px < S; px++) if (on(px, py) && !(on(px - 1, py) && on(px + 1, py) && on(px, py - 1) && on(px, py + 1))) ed.push(px, py);
    const m = ed.length / 2;
    for (let i = 0; i < GK_PER; i++) {
      const j = m ? Math.min(m - 1, Math.floor(((i + r()) / GK_PER) * m)) : 0, o = (ci * GK_PER + i) * 2;
      pts[o] = m ? (ed[j * 2] + 0.5 + (r() - 0.5) * 0.9 - S / 2) / F : 0;
      pts[o + 1] = m ? packY((ed[j * 2 + 1] + 0.5 + (r() - 0.5) * 0.9 - S / 2) / F, sd(ed[j * 2], ed[j * 2 + 1])) : packY(0, 0); // y は下向き(画面と同じ)。向きも canvas のまま
    }
  });
  return { pts, nc: chars.length };
}

// 1次元の距離変換(Felzenszwalb & Huttenlocher)。f は2乗の距離
function edt1(f: Float64Array, n: number, d: Float64Array, v: Int32Array, z: Float64Array) {
  let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20;
  for (let q = 1; q < n; q++) {
    let s = 0;
    for (;;) { const p = v[k]; s = (f[q] + q * q - (f[p] + p * p)) / (2 * q - 2 * p); if (s <= z[k] && k > 0) k--; else break; }
    k++; v[k] = q; z[k] = s; z[k + 1] = 1e20;
  }
  k = 0;
  for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; const p = v[k]; d[q] = (q - p) * (q - p) + f[p]; }
}

// 画面に組んだ和文までの距離の絵。R = 距離 ÷ dmax、G・B = 距離が増える向き(画面の座標。y は下向き)× 0.5 + 0.5、A = 墨か
function buildField(W: number, H: number): TypeField {
  const k = Math.min(1, 1024 / Math.max(W, H)), w = Math.max(2, Math.round(W * k)), h = Math.max(2, Math.round(H * k));
  const tall = H > W * 1.15, rows = tall ? CHL_TALL : CHL_WIDE, chars = [...TY_CHL];
  const top = (tall ? 0.105 : 0.085) * H, bot = (tall ? 0.045 : 0.04) * H, avail = H - top - bot;
  let lw = 0.96 * W;
  const sizes = () => rows.map((n) => lw / n);
  const gapOf = (sz: number[]) => Math.min(...sz) * 0.06;
  let sz = sizes(), tot = sz.reduce((a, b) => a + b, 0) + gapOf(sz) * (rows.length - 1);
  if (tot > avail * 0.97) { lw *= (avail * 0.97) / tot; sz = sizes(); tot = sz.reduce((a, b) => a + b, 0) + gapOf(sz) * (rows.length - 1); }
  const minS = Math.min(...sz), gap = minS * 0.17, dmax = gap * 4;
  // 2倍で描いて「2×2 のどれかが墨なら墨」で縮める(細い横画が 1画素を切るため)
  const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true })!;
  c.width = w * 2; c.height = h * 2;
  x.scale(2 * k, 2 * k); x.fillStyle = '#000'; x.textBaseline = 'alphabetic'; x.textAlign = 'center';
  let y = top + (avail - tot) / 2, ci = 0;
  rows.forEach((n, ri) => {
    const s = sz[ri], x0 = (W - lw) / 2;
    x.font = `200 ${s}px KNotoJP, serif`;
    for (let i = 0; i < n; i++) x.fillText(chars[ci++] ?? '', x0 + (i + 0.5) * s, y + s * 0.88);
    y += s + gapOf(sz);
  });
  const im = x.getImageData(0, 0, w * 2, h * 2).data, ink = new Uint8Array(w * h);
  for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
    const o = (py * 2 * w * 2 + px * 2) * 4 + 3;
    ink[py * w + px] = im[o] > 110 || im[o + 4] > 110 || im[o + w * 8] > 110 || im[o + w * 8 + 4] > 110 ? 1 : 0;
  }
  const N = Math.max(w, h), f = new Float64Array(N), d = new Float64Array(N), v = new Int32Array(N), z = new Float64Array(N + 1), D = new Float32Array(w * h);
  for (let px = 0; px < w; px++) { for (let py = 0; py < h; py++) f[py] = ink[py * w + px] ? 0 : 1e12; edt1(f, h, d, v, z); for (let py = 0; py < h; py++) D[py * w + px] = d[py]; }
  for (let py = 0; py < h; py++) { for (let px = 0; px < w; px++) f[px] = D[py * w + px]; edt1(f, w, d, v, z); for (let px = 0; px < w; px++) D[py * w + px] = Math.sqrt(d[px]) / k; } // CSS px
  const data = new Uint8Array(w * h * 4), at = (px: number, py: number) => D[Math.min(h - 1, Math.max(0, py)) * w + Math.min(w - 1, Math.max(0, px))];
  for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
    let gx = 0, gy = 0;
    for (let j = -1; j <= 1; j++) { gx += at(px + 2, py + j) - at(px - 2, py + j); gy += at(px + j, py + 2) - at(px + j, py - 2); }
    const L = Math.hypot(gx, gy) || 1, o = (py * w + px) * 4;
    data[o] = Math.round(255 * Math.min(1, D[py * w + px] / dmax));
    data[o + 1] = Math.round(127.5 + 127.5 * (gx / L)); data[o + 2] = Math.round(127.5 + 127.5 * (gy / L)); data[o + 3] = ink[py * w + px] ? 255 : 0;
  }
  return { data, w, h, gap, dmax };
}

export async function loadTypeForm(base: string): Promise<TypeForm> {
  await loadFonts(base);
  return { t4: buildT4(1024 * 128), gk: buildGk(), field: buildField };
}
