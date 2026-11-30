// 試作: P5(UMPRUM のポスター)の「字画の途中で、細い震える線に切り替わる」を、指でなぞる形に移したもの。
// /lab/type-p5/ だけで使う。ほかのページ(とくに /lab/morph/ と /lab/morph-sharp/)には触れていない。
// 字は ?type=1 を付けた時だけ組む(仮の情報。書体も仮で IBM Plex Mono Light)。付けない時は、波の線だけを描ける。
//
// 指が通った所に、縁が細かく震える閉じた輪郭ができる。その内側の字画は紙の色に抜け、輪郭と、中を走る細い波の線が残る。
// 速くなぞると細く切れる(縦になぞれば縦画が1本だけ欠ける)。ゆっくりなぞると太く裂ける(行に沿えば一語が長く裂ける)。
// 押したままにすると、星形の輪郭がその場で膨らむ。波の細かさと振れ幅は行ごとに違う(P5 で行ごとに波が違うのと同じ)。

import { keepLen, mountPoster, wd, type Kit, type Layer, type Poster } from './typeKit';

const PAPER = '#f4f1ea';
const INK = '#000';
const FAMILY = 'TP5Mono';
// 仮の情報。中身は本人が決める。縦長の画面と横長の画面で行の組み方だけ変える
const ROWS_TALL = ['SOKI', 'HAYASHI', 'design', 'video', 'vj', 'tokyo', '2026'];
const ROWS_WIDE = ['SOKI HAYASHI', 'design video', 'vj tokyo', '2026'];
const HOLD_MS = 240; // これより長く押してから動かすと、押した所の星形を残してから裂く

type Line = { p: Float32Array; closed: boolean };
type Shape = { fill: Float32Array; lines: Line[] };
type Row = { text: string; y: number; mid: number };
type Params = {
  ds: number;
  cap: number;
  lw: number;
  perE: number;
  ampE: number;
  perC: number;
  perB: number;
  r0: (v: number) => number;
  voice: (y: number) => { pm: number; am: number };
};

function mulberry32(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function gauss(rnd: () => number) {
  let u = 0;
  while (u === 0) u = rnd();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rnd());
}
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

// 音の波形に似た揺れ: 共振する雑音(2次の自己回帰)。周期は標本ごとに変えられる(行ごとの声)。
// sign = 1 の時は、まれに外向きだけの長い棘が出る(P5 の、細い三角に伸びる線)
class Wave {
  private v: number[] = [];
  private a = 0;
  private b = 0;
  private rnd: () => number;
  constructor(seed: number, private r: number, private spikeP: number, private sign: number) {
    this.rnd = mulberry32(seed);
  }
  at(k: number, per: (n: number) => number): number {
    const v = this.v;
    while (v.length <= k) {
      const n = v.length;
      const th = (2 * Math.PI) / Math.max(2.6, per(n));
      const r = this.r;
      const c = Math.cos(th);
      const x = 2 * r * c * this.a - r * r * this.b + gauss(this.rnd);
      this.b = this.a;
      this.a = x;
      const g0 = (1 + r * r) / ((1 - r * r) * ((1 + r * r) ** 2 - 4 * r * r * c * c));
      let y = x / Math.sqrt(g0);
      if (this.rnd() < this.spikeP) {
        const s = this.sign === 0 ? (this.rnd() < 0.5 ? -1 : 1) : this.sign;
        y += s * (2.4 + 3.4 * this.rnd());
      }
      v.push(y);
    }
    return v[k];
  }
}

// 指でなぞった帯。指の点を滑らかな曲線でつなぎ、一定の間隔の標本に置き直す
class Band {
  private rx: number[] = [];
  private ry: number[] = [];
  private rr: number[] = [];
  private xs: number[] = [];
  private ys: number[] = [];
  private rs: number[] = [];
  private st = { acc: 0, cr: 0, px: 0, py: 0 };
  private done = 0;
  private head = 0; // 巻き取った標本の数(古い端から)
  private v = 0.45;
  private lt = 0;
  private wT: Wave;
  private wB: Wave;
  private wC: Wave;
  private wE: Wave;
  private wS: Wave;
  private wV: Wave;
  constructor(private P: Params, seed: number, x: number, y: number, t: number) {
    this.wT = new Wave(seed + 11, 0.84, 0.006, 1);
    this.wB = new Wave(seed + 23, 0.84, 0.006, 1);
    this.wC = new Wave(seed + 37, 0.9, 0.012, 0);
    this.wE = new Wave(seed + 41, 0.8, 0.02, 1);
    this.wS = new Wave(seed + 53, 0.8, 0.02, 1);
    this.wV = new Wave(seed + 67, 0.97, 0, 0); // 音の大小(ゆっくり変わる包絡)
    this.lt = t;
    this.rx.push(x);
    this.ry.push(y);
    this.rr.push(P.r0(this.v));
    this.st = { acc: 0, cr: P.r0(this.v), px: x, py: y };
    this.xs.push(x);
    this.ys.push(y);
    this.rs.push(this.st.cr);
  }
  add(x: number, y: number, t: number) {
    const n = this.rx.length;
    const d = Math.hypot(x - this.rx[n - 1], y - this.ry[n - 1]);
    if (d < 0.75) return;
    const dt = Math.max(4, t - this.lt);
    this.lt = t;
    this.v += (d / dt - this.v) * 0.35;
    this.rx.push(x);
    this.ry.push(y);
    this.rr.push(this.P.r0(this.v));
    while (this.done + 2 < this.rx.length) {
      this.seg(this.done, this.st, this.xs, this.ys, this.rs);
      this.done++;
    }
  }
  // 区間 i(点 i → 点 i+1)を Catmull-Rom で辿り、ds ごとに標本を出す
  private seg(i: number, st: { acc: number; cr: number; px: number; py: number }, xs: number[], ys: number[], rs: number[]) {
    const n = this.rx.length;
    const i0 = Math.max(0, i - 1);
    const i3 = Math.min(n - 1, i + 2);
    const x0 = this.rx[i0], y0 = this.ry[i0];
    const x1 = this.rx[i], y1 = this.ry[i];
    const x2 = this.rx[i + 1], y2 = this.ry[i + 1];
    const x3 = this.rx[i3], y3 = this.ry[i3];
    const L = Math.hypot(x2 - x1, y2 - y1);
    const S = Math.max(2, Math.ceil(L / 0.8));
    const ds = this.P.ds;
    let qx = st.px, qy = st.py;
    for (let s = 1; s <= S; s++) {
      const t = s / S;
      const t2 = t * t, t3 = t2 * t;
      const nx = 0.5 * (2 * x1 + (-x0 + x2) * t + (2 * x0 - 5 * x1 + 4 * x2 - x3) * t2 + (-x0 + 3 * x1 - 3 * x2 + x3) * t3);
      const ny = 0.5 * (2 * y1 + (-y0 + y2) * t + (2 * y0 - 5 * y1 + 4 * y2 - y3) * t2 + (-y0 + 3 * y1 - 3 * y2 + y3) * t3);
      let dl = Math.hypot(nx - qx, ny - qy);
      const target = this.rr[i] + (this.rr[i + 1] - this.rr[i]) * t;
      while (dl > 1e-6 && st.acc + dl >= ds) {
        const f = (ds - st.acc) / dl;
        qx += (nx - qx) * f;
        qy += (ny - qy) * f;
        dl -= ds - st.acc;
        st.acc = 0;
        st.cr += (target - st.cr) * 0.06;
        xs.push(qx);
        ys.push(qy);
        rs.push(st.cr);
      }
      st.acc += dl;
      qx = nx;
      qy = ny;
    }
    st.px = qx;
    st.py = qy;
  }
  finish() {
    while (this.done + 1 < this.rx.length) {
      this.seg(this.done, this.st, this.xs, this.ys, this.rs);
      this.done++;
    }
  }
  // 残っている長さ(標本は ds ごと)
  len(): number {
    return (this.xs.length - this.head) * this.P.ds;
  }
  // 古い端から、長さ d だけ巻き取る(少なくとも min だけは残す)。巻き取れた長さを返す
  trim(d: number, min = 0): number {
    const n = Math.max(0, Math.min(Math.round(d / this.P.ds), this.xs.length - this.head - Math.ceil(min / this.P.ds)));
    this.head += n;
    return n * this.P.ds;
  }
  shape(): Shape {
    // 巻き取った所を除き、確定した標本に、まだ確定していない末尾を足して形を作る
    const X = this.xs.slice(this.head), Y = this.ys.slice(this.head), R = this.rs.slice(this.head);
    if (this.done + 1 < this.rx.length) {
      const st = { ...this.st };
      for (let i = this.done; i + 1 < this.rx.length; i++) this.seg(i, st, X, Y, R);
    }
    return this.geom(X, Y, R, this.head);
  }
  // k0: 巻き取った標本の数。波は標本の通し番号で引くので、巻き取っても残りの形は動かない
  private geom(X: number[], Y: number[], R: number[], k0: number): Shape {
    const P = this.P;
    const n = X.length;
    if (n < 2) return { fill: new Float32Array(0), lines: [] };
    const NX = new Float32Array(n), NY = new Float32Array(n);
    const h = 4;
    for (let k = 0; k < n; k++) {
      const a = Math.max(0, k - h), b = Math.min(n - 1, k + h);
      let tx = X[b] - X[a], ty = Y[b] - Y[a];
      let l = Math.hypot(tx, ty);
      if (l < 1e-6) {
        tx = 1;
        ty = 0;
        l = 1;
      }
      NX[k] = -ty / l;
      NY[k] = tx / l;
    }
    const pmAt = (k: number) => P.voice(Y[Math.max(0, Math.min(k - k0, n - 1))]).pm;
    const perE = (k: number) => (P.perE * pmAt(k)) / P.ds;
    const perC = (k: number) => (P.perC * pmAt(k)) / P.ds;
    const offT = new Float32Array(n), offB = new Float32Array(n), A = new Float32Array(n), V = new Float32Array(n);
    const perV = () => (P.cap * 2.2) / P.ds;
    for (let k = 0; k < n; k++) {
      const vc = P.voice(Y[k]);
      V[k] = clamp(Math.exp(0.55 * this.wV.at(k + k0, perV)), 0.3, 2.4);
      const rk = R[k] * clamp(0.35 + 0.65 * V[k], 0.4, 1.5); // 静かな所では帯も細る
      A[k] = (P.ampE + 0.25 * R[k]) * vc.am * V[k];
      offT[k] = rk + A[k] * Math.max(0.04, 0.72 + 0.48 * this.wT.at(k + k0, perE));
      offB[k] = rk + A[k] * Math.max(0.04, 0.72 + 0.48 * this.wB.at(k + k0, perE));
    }
    const pts: number[] = [];
    for (let k = 0; k < n; k++) pts.push(X[k] + NX[k] * offT[k], Y[k] + NY[k] * offT[k]);
    // 終わりの丸み(棘つき)
    const cap = (cx: number, cy: number, nx: number, ny: number, ra: number, rb: number, ae: number, w: Wave, back: boolean) => {
      const tx = ny, ty = -nx; // 進む向き
      const m = Math.max(6, Math.ceil((Math.PI * (ra + rb) * 0.5) / P.ds));
      for (let j = 1; j < m; j++) {
        const f = j / m;
        const ph = f * Math.PI;
        const rad = Math.max(0.3, ra + (rb - ra) * f + ae * 0.55 * w.at(j, () => (P.perE * 1.2) / P.ds));
        const sx = back ? -1 : 1;
        const dx = sx * (nx * Math.cos(ph) + tx * Math.sin(ph));
        const dy = sx * (ny * Math.cos(ph) + ty * Math.sin(ph));
        pts.push(cx + dx * rad, cy + dy * rad);
      }
    };
    const e = n - 1;
    cap(X[e], Y[e], NX[e], NY[e], offT[e], offB[e], A[e], this.wE, false);
    for (let k = n - 1; k >= 0; k--) pts.push(X[k] - NX[k] * offB[k], Y[k] - NY[k] * offB[k]);
    cap(X[0], Y[0], NX[0], NY[0], offB[0], offT[0], A[0], this.wS, true);
    // 中を走る細い波(切れた画線の口から続く線)。帯の両端では中心に戻る
    const tr: number[] = [];
    const len = n * P.ds;
    for (let k = 0; k < n; k++) {
      const s = k * P.ds;
      const env = smooth(0, 10, s) * smooth(0, 10, len - s);
      const amp = (R[k] * clamp(0.35 + 0.65 * V[k], 0.4, 1.5) + 0.55 * A[k]) * 0.92 * env * clamp((V[k] - 0.35) / 1.0, 0.08, 1);
      const w = clamp(this.wC.at(k + k0, perC), -1.7, 1.7) / 1.7;
      tr.push(X[k] + NX[k] * amp * w, Y[k] + NY[k] * amp * w);
    }
    const fill = new Float32Array(pts);
    return { fill, lines: [{ p: fill, closed: true }, { p: new Float32Array(tr), closed: false }] };
  }
}

// 押したままの所に膨らむ星形。縁は、同じ乱数から作った倍音の重ね合わせ(大きくなると模様が滑らかに移る)
class Burst {
  private amp = new Float32Array(600);
  private ph = new Float32Array(600);
  private ph2 = new Float32Array(600);
  private spikes: { a: number; l: number }[] = [];
  constructor(seed: number, public x: number, public y: number) {
    const rnd = mulberry32(seed);
    for (let h = 0; h < 600; h++) {
      this.amp[h] = Math.sqrt(-2 * Math.log(1 - rnd() * 0.999)); // レイリー分布
      this.ph[h] = rnd() * Math.PI * 2;
      this.ph2[h] = rnd() * Math.PI * 2;
    }
    const ns = 2 + Math.floor(rnd() * 4);
    for (let i = 0; i < ns; i++) this.spikes.push({ a: rnd() * Math.PI * 2, l: 0.35 + 0.6 * rnd() });
  }
  private ring(P: Params, R: number, phs: Float32Array, rough: number, withSpikes: boolean): Float32Array {
    const vc = P.voice(this.y);
    const N = clamp(Math.ceil((2 * Math.PI * R * 1.2) / P.ds), 48, 2400);
    const h0 = Math.max(3, (2 * Math.PI * R) / (P.perB * vc.pm));
    const ha = Math.max(2, Math.floor(0.45 * h0)), hb = Math.min(599, Math.ceil(1.8 * h0));
    const hs: number[] = [], ws: number[] = [];
    let ss = 0;
    for (let h = ha; h <= hb; h++) {
      const w = Math.exp(-(((h - h0) / (0.42 * h0)) ** 2)) * this.amp[h];
      if (w < 0.02) continue;
      hs.push(h);
      ws.push(w);
      ss += (w * w) / 2;
    }
    const sc = (rough * vc.am) / Math.sqrt(Math.max(ss, 1e-6));
    const out = new Float32Array(N * 2);
    const sk = new Float32Array(N);
    if (withSpikes) for (const s of this.spikes) sk[Math.floor((s.a / (Math.PI * 2)) * N) % N] = s.l;
    for (let k = 0; k < N; k++) {
      const th = (k / N) * Math.PI * 2;
      let v = 0;
      for (let j = 0; j < hs.length; j++) v += ws[j] * Math.sin(hs[j] * th + phs[hs[j]]);
      let low = 0;
      for (let h = 2; h <= 5; h++) low += 0.035 * this.amp[h] * Math.sin(h * th + phs[h]);
      const r = R * Math.max(0.15, 1 + sc * v + low + sk[k] * 0.8);
      out[k * 2] = this.x + Math.cos(th) * r;
      out[k * 2 + 1] = this.y + Math.sin(th) * r;
    }
    return out;
  }
  shape(P: Params, R: number): Shape {
    const outer = this.ring(P, R, this.ph, 0.17, true);
    const lines: Line[] = [{ p: outer, closed: true }];
    if (R > 0.4 * P.cap) lines.push({ p: this.ring(P, R * 0.56, this.ph2, 0.2, false), closed: true });
    return { fill: outer, lines };
  }
}

function tracePath(c: CanvasRenderingContext2D, p: Float32Array, closed: boolean) {
  if (p.length < 4) return;
  c.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
  if (closed) c.closePath();
}

export function makeP5(words?: string[]): Poster {
  const TALL = words ? [0, 1, 2, 3, 4, 5, 6].map((i) => (i < 2 ? wd(words, i).toUpperCase() : wd(words, i).toLowerCase())) : ROWS_TALL;
  const WIDE = words ? [0, 1, 2, 3].map((i) => `${wd(words, i * 2)} ${wd(words, i * 2 + 1)}`.toLowerCase()) : ROWS_WIDE;
  let T: Layer | null = null; // 字(組んだまま。跡は、毎回この上に重ねる)
  let W = 0, H = 0;
  let rows: Row[] = [];
  let fs = 0, adv = 0, margin = 0;
  // 残っている跡(古い順)。帯は古い端から巻き取られ、星形は丸ごと消える
  type Item = { band: Band | null; shape: Shape; len: number };
  const items: Item[] = [];
  let P: Params = makeParams(60);
  let seedN = (Math.floor(Math.random() * 1e6) | 1) >>> 0;

  function makeParams(cap: number): Params {
    const voices: { pm: number; am: number }[] = [];
    const voiceOf = (i: number) => {
      while (voices.length <= i) {
        const r = mulberry32(9137 + voices.length * 7919);
        r();
        voices.push({ pm: 0.62 + 0.95 * r(), am: 0.68 + 0.7 * r() });
      }
      return voices[i];
    };
    return {
      ds: 1,
      cap,
      lw: Math.max(0.6, cap * 0.013),
      perE: cap * 0.085,
      ampE: cap * 0.09,
      perC: cap * 0.13,
      perB: cap * 0.21,
      r0: (v: number) => {
        const u = Math.pow(clamp((v - 0.25) / 1.6, 0, 1), 0.8);
        return cap * (0.22 + (0.04 - 0.22) * u);
      },
      voice: (y: number) => {
        if (!rows.length) return voiceOf(0);
        if (y <= rows[0].mid) return voiceOf(0);
        const L = rows.length - 1;
        if (y >= rows[L].mid) return voiceOf(L);
        let i = 0;
        while (i < L && rows[i + 1].mid < y) i++;
        const t = smooth(rows[i].mid, rows[i + 1].mid, y);
        const a = voiceOf(i), b = voiceOf(i + 1);
        return { pm: a.pm + (b.pm - a.pm) * t, am: a.am + (b.am - a.am) * t };
      },
    };
  }

  function layoutRows(c: CanvasRenderingContext2D) {
    const list = H > W * 1.15 ? TALL : WIDE;
    margin = Math.round(Math.min(W, H) * 0.036);
    c.font = `300 100px ${FAMILY}, monospace`;
    const mAdv = c.measureText('0').width / 100;
    const mCap = c.measureText('H').actualBoundingBoxAscent / 100 || 0.7;
    const mAsc = c.measureText('bdfhklSOKI').actualBoundingBoxAscent / 100 || 0.78;
    const mDesc = c.measureText('gjpqy').actualBoundingBoxDescent / 100 || 0.25;
    const L = Math.max(...list.map((r) => r.length));
    fs = (W - 2 * margin) / (L * mAdv);
    const lastDesc = /[gjpqy]/.test(list[list.length - 1]);
    const need = (f: number) => list.length * (mAsc + mDesc) * f * 1.08;
    if (need(fs) > H - 2 * margin) fs = (H - 2 * margin) / (list.length * (mAsc + mDesc) * 1.08);
    adv = mAdv * fs;
    const asc = mAsc * fs, desc = mDesc * fs, cap = mCap * fs;
    const y1 = margin + asc;
    const yn = H - margin - (lastDesc ? desc : 0);
    const pitch = list.length > 1 ? (yn - y1) / (list.length - 1) : 0;
    rows = list.map((text, i) => ({ text, y: y1 + i * pitch, mid: y1 + i * pitch - cap * 0.5 }));
    P = makeParams(cap);
  }

  function drawType(k: Kit) {
    if (!T || !k.showType) return;
    const c = T.c;
    c.font = `300 ${fs}px ${FAMILY}, monospace`;
    c.textBaseline = 'alphabetic';
    c.fillStyle = INK;
    for (const r of rows) {
      const n = r.text.length;
      const step = n > 1 ? (W - 2 * margin - adv) / (n - 1) : 0;
      for (let j = 0; j < n; j++) {
        const ch = r.text[j];
        if (ch !== ' ') c.fillText(ch, margin + j * step, r.y);
      }
    }
  }

  function strokeShape(c: CanvasRenderingContext2D, s: Shape) {
    c.strokeStyle = INK;
    c.lineWidth = P.lw;
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.beginPath();
    for (const l of s.lines) tracePath(c, l.p, l.closed);
    c.stroke();
  }

  type Ptr = { x0: number; y0: number; t0: number; seed: number; burst: Burst; band: Band | null };
  const ptrs = new Map<number, Ptr>();
  const burstR = (ms: number) => P.cap * (0.14 + 1.36 * (1 - Math.exp(-ms / 1200)));
  const addBurst = (p: Ptr, ms: number) => {
    const R = burstR(ms);
    items.push({ band: null, shape: p.burst.shape(P, R), len: 4 * R });
  };
  // 跡の合計が決まった長さを超えたら、古い端から巻き取る(描いている線も、それだけで超えたら、後ろから消えていく)
  function reelIn() {
    let total = 0;
    for (const it of items) total += it.len;
    for (const p of ptrs.values()) if (p.band) total += p.band.len();
    let over = total - keepLen({ W, H });
    while (over > 0 && items.length) {
      const it = items[0];
      if (!it.band || it.len <= over + 12) {
        over -= it.len;
        items.shift();
      } else {
        const d = it.band.trim(over);
        it.len -= d;
        it.shape = it.band.shape();
        over = 0;
      }
    }
    for (const p of ptrs.values()) if (p.band && over > 0) over -= p.band.trim(over, 12);
  }

  return {
    fonts: [{ family: FAMILY, file: 'ibm-plex-mono-latin-300-normal.woff2', weight: '300' }],
    layout(k) {
      W = k.W;
      H = k.H;
      T = k.layer();
      layoutRows(T.c);
      drawType(k);
    },
    render(k, now) {
      if (!T) return false;
      const c = k.ctx;
      const shapes: Shape[] = items.map((it) => it.shape);
      let growing = false;
      for (const p of ptrs.values()) {
        if (p.band) shapes.push(p.band.shape());
        else if (now - p.t0 > 110) {
          shapes.push(p.burst.shape(P, burstR(now - p.t0)));
          growing = true;
        } else growing = true;
      }
      c.fillStyle = PAPER;
      c.fillRect(0, 0, W, H);
      c.drawImage(T.cv, 0, 0, W, H);
      if (shapes.length) {
        // 跡の内側は、字画が抜ける。そのあと、すべての輪郭と波の線を引く
        c.fillStyle = PAPER;
        c.beginPath();
        for (const s of shapes) tracePath(c, s.fill, true);
        c.fill('nonzero');
        for (const s of shapes) strokeShape(c, s);
      }
      return growing;
    },
    down(_k, id, p) {
      seedN = (seedN + 104729) >>> 0;
      ptrs.set(id, { x0: p.x, y0: p.y, t0: p.t, seed: seedN, burst: new Burst(seedN, p.x, p.y), band: null });
    },
    move(_k, id, pts) {
      const p = ptrs.get(id);
      if (!p) return;
      for (const q of pts) {
        if (!p.band) {
          if (Math.hypot(q.x - p.x0, q.y - p.y0) > 7) {
            if (q.t - p.t0 > HOLD_MS) addBurst(p, q.t - p.t0);
            p.band = new Band(P, p.seed, p.x0, p.y0, p.t0);
            p.band.add(q.x, q.y, q.t);
          }
        } else p.band.add(q.x, q.y, q.t);
      }
      reelIn();
    },
    up(_k, id, q) {
      const p = ptrs.get(id);
      if (!p) return;
      ptrs.delete(id);
      if (p.band) {
        p.band.add(q.x, q.y, q.t);
        p.band.finish();
        items.push({ band: p.band, shape: p.band.shape(), len: p.band.len() });
      } else addBurst(p, q.t - p.t0);
      reelIn();
    },
  };
}

export function mountTypeP5(root: HTMLElement): () => void {
  return mountPoster(root, makeP5());
}
