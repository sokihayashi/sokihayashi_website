// 試作の共通部品: リファレンス P1〜P9 を「指で描くと、その規則が字に起きる」形に移す頁(/lab/type-p1/ など)で使う。
// 画面(紙)・指・書体の読み込み・描き直しの段取りだけを持つ。それぞれの規則は typeP1.ts などに書く。
// 字は ?type=1 を付けた時だけ組む(仮の情報・仮の書体)。白黒だけ(灰は使う)。

export const PAPER = '#f4f1ea';
export const INK = '#000';
// 跡の残り方(ヒーローの帯が、古い所から巻き取られるのと同じ規則):
// 線で残る跡は、合計の長さが keepLen を超えると、描いているそばから古い端が巻き取られ、字が元に戻る。
// 形で残る跡(P3 の細線と墨、P6 の透明体、P9 の区画)は、KEEP 個を超えると古いものから消える。
export const KEEP = 3;
export const keepLen = (k: { W: number; H: number }) => 1.2 * (k.W + k.H);
// 古い端から、合計が budget に収まるまで削る。items は古い順。最後の keepLast 本(いま描いている線)は、短くなっても残す。
// 削った長さは cut に足す(波の位置を、削っても動かさないため)。変わったら true。点が 2 つ未満になった線は、呼んだ側が捨てる
export function reel(items: { pts: Pt[]; cut?: number }[], budget: number, keepLast = 0): boolean {
  let total = 0;
  for (const it of items) for (let i = 1; i < it.pts.length; i++) total += Math.hypot(it.pts[i].x - it.pts[i - 1].x, it.pts[i].y - it.pts[i - 1].y);
  let over = total - budget;
  if (over <= 0) return false;
  for (let n = 0; n < items.length && over > 0; n++) {
    const it = items[n], p = it.pts;
    const min = n >= items.length - keepLast ? 2 : 1; // 描いている線は、2点は残す
    while (over > 0 && p.length > min) {
      const d = Math.hypot(p[1].x - p[0].x, p[1].y - p[0].y);
      if (d <= over || p.length === 2 && min === 1) {
        p.shift();
        over -= d;
        it.cut = (it.cut ?? 0) + d;
      } else {
        const f = over / d;
        p[0] = { x: p[0].x + (p[1].x - p[0].x) * f, y: p[0].y + (p[1].y - p[0].y) * f, t: p[0].t + (p[1].t - p[0].t) * f };
        it.cut = (it.cut ?? 0) + over;
        over = 0;
      }
    }
  }
  return true;
}

export type Pt = { x: number; y: number; t: number };
export type FontSpec = { family: string; file: string; weight?: string; style?: string; vars?: string };
export type Layer = { cv: HTMLCanvasElement; c: CanvasRenderingContext2D };

export interface Kit {
  root: HTMLElement;
  ctx: CanvasRenderingContext2D;
  W: number;
  H: number;
  dpr: number;
  m: number; // 紙の余白
  showType: boolean;
  ready: boolean;
  tall: boolean;
  kick(): void;
  layer(): Layer;
  rnd(): number;
}

export interface Poster {
  fonts: FontSpec[];
  maxDpr?: number;
  layout(k: Kit): void;
  render(k: Kit, now: number): boolean; // true の間は、次のコマも描く
  down?(k: Kit, id: number, p: Pt): void;
  move?(k: Kit, id: number, pts: Pt[]): void;
  up?(k: Kit, id: number, p: Pt): void;
}

export function mulberry32(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// 場面ごとの語(ヒーローで、場面ごとに字を替える時に渡す)。足りない分は、頭に戻って使う
export const wd = (words: string[], i: number) => words[((i % words.length) + words.length) % words.length];
export const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// 字の幅に合わせて、書体の大きさを決める(1行がちょうど幅 w に収まる大きさ)
export function fitSize(c: CanvasRenderingContext2D, font: (px: number) => string, text: string, w: number): number {
  c.font = font(100);
  const mw = c.measureText(text).width;
  if (!(mw > 0)) return 100;
  // 大きさで字の幅が変わる書体(大きさに合わせて形が変わるもの)があるので、出た大きさで測り直す
  let px = (100 * w) / mw;
  c.font = font(px);
  const mw2 = c.measureText(text).width;
  if (mw2 > 0) px *= w / mw2;
  return px;
}

// 線を、ほぼ一定の間隔の点に置き直す(指の点は粗いので)
export function resample(pts: Pt[], ds: number): Pt[] {
  if (pts.length < 2) return pts.slice();
  const out: Pt[] = [pts[0]];
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    let ax = pts[i - 1].x, ay = pts[i - 1].y, at = pts[i - 1].t;
    const bx = pts[i].x, by = pts[i].y, bt = pts[i].t;
    let d = Math.hypot(bx - ax, by - ay);
    while (acc + d >= ds && d > 1e-6) {
      const f = (ds - acc) / d;
      ax += (bx - ax) * f;
      ay += (by - ay) * f;
      at += (bt - at) * f;
      out.push({ x: ax, y: ay, t: at });
      d = Math.hypot(bx - ax, by - ay);
      acc = 0;
    }
    acc += d;
  }
  const L = pts[pts.length - 1];
  const E = out[out.length - 1];
  if (Math.hypot(L.x - E.x, L.y - E.y) > ds * 0.3) out.push(L);
  return out;
}

// 点列の法線(前後 h 点の差から。曲がり角でも滑らか)
export function normals(p: Pt[], h = 3): Float32Array {
  const n = p.length;
  const N = new Float32Array(n * 2);
  for (let k = 0; k < n; k++) {
    const a = p[Math.max(0, k - h)], b = p[Math.min(n - 1, k + h)];
    let tx = b.x - a.x, ty = b.y - a.y;
    const l = Math.hypot(tx, ty) || 1;
    tx /= l;
    ty /= l;
    N[k * 2] = -ty;
    N[k * 2 + 1] = tx;
  }
  return N;
}

export function polyPath(c: CanvasRenderingContext2D, p: { x: number; y: number }[], close = true) {
  if (!p.length) return;
  c.moveTo(p[0].x, p[0].y);
  for (let i = 1; i < p.length; i++) c.lineTo(p[i].x, p[i].y);
  if (close) c.closePath();
}

// ぼかした墨のかたまり(影の仕組みで、どの端末でもぼける)
export function blurBlob(c: CanvasRenderingContext2D, dpr: number, draw: () => void, blur: number, color: string) {
  c.save();
  const off = 20000;
  c.shadowColor = color;
  c.shadowBlur = blur * dpr;
  c.shadowOffsetX = off * dpr;
  c.shadowOffsetY = 0;
  c.translate(-off, 0);
  c.fillStyle = color;
  draw();
  c.restore();
}

// 字の音の波形(P5 と同じ: 共振する雑音)。sign = 0 は上下どちらにも、まれに長い棘が出る
export class Wave {
  private v: number[] = [];
  private a = 0;
  private b = 0;
  private r0: () => number;
  constructor(seed: number, private r: number, private spikeP = 0, private sign = 0) {
    this.r0 = mulberry32(seed);
  }
  private g() {
    let u = 0;
    while (u === 0) u = this.r0();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * this.r0());
  }
  at(k: number, per: number): number {
    const v = this.v;
    while (v.length <= k) {
      const th = (2 * Math.PI) / Math.max(2.6, per);
      const r = this.r, c = Math.cos(th);
      const x = 2 * r * c * this.a - r * r * this.b + this.g();
      this.b = this.a;
      this.a = x;
      const g0 = (1 + r * r) / ((1 - r * r) * ((1 + r * r) ** 2 - 4 * r * r * c * c));
      let y = x / Math.sqrt(g0);
      if (this.spikeP && this.r0() < this.spikeP) y += (this.sign || (this.r0() < 0.5 ? -1 : 1)) * (2.4 + 3.4 * this.r0());
      v.push(y);
    }
    return v[k];
  }
}

const loaded = new Map<string, Promise<boolean>>();
function loadFonts(base: string, specs: FontSpec[]): Promise<void> {
  return Promise.all(
    specs.map((s) => {
      const key = `${s.family}|${s.file}|${s.style ?? ''}`;
      let p = loaded.get(key);
      if (!p) {
        const d: FontFaceDescriptors = { weight: s.weight ?? '400', style: s.style ?? 'normal' };
        if (s.vars) (d as FontFaceDescriptors & { variationSettings?: string }).variationSettings = s.vars;
        const f = new FontFace(s.family, `url(${base}/lab/type/${s.file}) format('woff2')`, d);
        p = f
          .load()
          .then((ff) => {
            document.fonts.add(ff);
            return true;
          })
          .catch(() => false);
        loaded.set(key, p);
      }
      return p;
    }),
  ).then(() => undefined);
}

// 紙1枚ぶんの層: 絵を描く canvas と、指の入り口と、描き直しの段取り。置き場所(頁か、ヒーローか)は持たない。
export interface PosterLayer {
  k: Kit;
  canvas: HTMLCanvasElement;
  resize(W: number, H: number, dpr: number): void;
  down(id: number, p: Pt): boolean;
  move(id: number, pts: Pt[]): void;
  up(id: number, p: Pt): void;
  tick(now: number): boolean; // 描き直したら true
  reset(): void; // 描いたものを消して、最初の版面に戻す(触れている指は、そこから描き続ける)
  touched(): boolean; // 最後に戻してから、指が触れたか
  swap(make: () => Poster): void; // 別の規則の紙に替える(書体は、先に読み込んであること)
  dispose(): void;
}

export function createLayer(canvas: HTMLCanvasElement, base: string, make: () => Poster, opts: { showType: boolean; onKick?: () => void; fonts?: FontSpec[] }): PosterLayer {
  const ctx = canvas.getContext('2d')!;
  let poster = make();
  const rr = mulberry32((Math.random() * 1e9) | 0);
  let alive = true;
  let dirty = true;
  const kick = () => {
    dirty = true;
    opts.onKick?.();
  };
  const k: Kit = {
    root: canvas,
    ctx,
    W: 1,
    H: 1,
    dpr: 1,
    m: 12,
    showType: opts.showType,
    ready: false,
    tall: true,
    kick,
    layer: () => {
      const cv = document.createElement('canvas');
      cv.width = Math.round(k.W * k.dpr);
      cv.height = Math.round(k.H * k.dpr);
      const c = cv.getContext('2d')!;
      c.setTransform(k.dpr, 0, 0, k.dpr, 0, 0);
      return { cv, c };
    },
    rnd: rr,
  };
  const live = new Map<number, Pt>(); // 触れている指と、その最後の位置
  let touched = false;
  loadFonts(base, [...poster.fonts, ...(opts.fonts ?? [])]).then(() => {
    if (!alive) return;
    k.ready = true;
    poster.layout(k);
    kick();
  });
  return {
    k,
    canvas,
    resize(W, H, dpr) {
      k.W = Math.max(1, W);
      k.H = Math.max(1, H);
      k.dpr = Math.min(dpr, poster.maxDpr ?? 3);
      k.m = Math.round(Math.min(k.W, k.H) * 0.036);
      k.tall = k.H > k.W * 1.15;
      canvas.width = Math.round(k.W * k.dpr);
      canvas.height = Math.round(k.H * k.dpr);
      if (k.ready) poster.layout(k);
      kick();
    },
    down(id, p) {
      if (!k.ready || live.size >= 2) return false;
      live.set(id, p);
      touched = true;
      poster.down?.(k, id, p);
      kick();
      return true;
    },
    move(id, pts) {
      if (!live.has(id)) return;
      if (pts.length) live.set(id, pts[pts.length - 1]);
      poster.move?.(k, id, pts);
      kick();
    },
    up(id, p) {
      if (!live.has(id)) return;
      live.delete(id);
      poster.up?.(k, id, p);
      kick();
    },
    tick(now) {
      if (!dirty || !k.ready) return false;
      dirty = false;
      ctx.setTransform(k.dpr, 0, 0, k.dpr, 0, 0);
      if (poster.render(k, now)) kick();
      return true;
    },
    reset() {
      poster = make();
      touched = live.size > 0;
      if (k.ready) {
        poster.layout(k);
        for (const [id, p] of live) poster.down?.(k, id, p);
      }
      kick();
    },
    touched: () => touched,
    swap(mk) {
      make = mk;
      this.reset();
    },
    dispose() {
      alive = false;
    },
  };
}

// 頁に置く(/lab/type-p1/ など): 根の要素いっぱいの紙に描き、指は canvas が受ける
export function mountPoster(root: HTMLElement, poster: Poster): () => void {
  const canvas = root.querySelector<HTMLCanvasElement>('[data-canvas]')!;
  let raf = 0;
  let alive = true;
  const L = createLayer(canvas, root.dataset.base ?? '', () => poster, {
    showType: new URLSearchParams(location.search).get('type') === '1',
    onKick: () => {
      if (!raf && alive) raf = requestAnimationFrame(frame);
    },
  });
  function frame(now: number) {
    raf = 0;
    L.tick(now);
  }
  const resize = () => L.resize(root.clientWidth, root.clientHeight, window.devicePixelRatio || 1);
  const pos = (e: PointerEvent): Pt => {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top, t: e.timeStamp };
  };
  const onDown = (e: PointerEvent) => {
    if (!L.down(e.pointerId, pos(e))) return;
    e.preventDefault();
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {}
  };
  const onMove = (e: PointerEvent) => {
    const list = (e.getCoalescedEvents && e.getCoalescedEvents()) || [];
    L.move(e.pointerId, (list.length ? list : [e]).map(pos));
  };
  const onUp = (e: PointerEvent) => L.up(e.pointerId, pos(e));
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);
  const ro = new ResizeObserver(() => resize());
  ro.observe(root);
  resize();
  (window as unknown as { __tk: unknown }).__tk = { k: L.k, poster };
  return () => {
    alive = false;
    L.dispose();
    cancelAnimationFrame(raf);
    ro.disconnect();
    canvas.removeEventListener('pointerdown', onDown);
    canvas.removeEventListener('pointermove', onMove);
    canvas.removeEventListener('pointerup', onUp);
    canvas.removeEventListener('pointercancel', onUp);
  };
}
