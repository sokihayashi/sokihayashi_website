// 試作 P6: 大きな透明体が、紙面を読む二つ目の窓になる。/lab/type-p6/
// 上半分は白地に黒の明朝、下半分は黒地に白の幅広のゴシック。指で囲んだ形が透明体になり、その内側だけ、下の版面(字と白黒の境)がずれて見える。
// 縁では、ずれがもっと強くなる。囲んだ線が自分と交わると、交わりの内側は元の版面のまま(穴)。透明体は3つまで残る。
// 字は ?type=1 の時だけ(仮の情報・仮の書体。Bodoni Moda・Unbounded・Archivo、SIL OFL)。
import { INK, KEEP, PAPER, capital, fitSize, polyPath, wd, resample, type Kit, type Layer, type Poster, type Pt } from './typeKit';

type Lens = { poly: Pt[]; cx: number; cy: number; s: number; dx: number; dy: number };

export function makeP6(words?: string[]): Poster {
  let B: Layer | null = null; // 元の版面
  let C: Layer | null = null; // 元の版面 + 残っている透明体
  let R: Layer | null = null; // 縁の帯の作業用
  const lenses: Lens[] = [];
  const act = new Map<number, Pt[]>();

  function makeLens(k: Kit, pts: Pt[]): Lens | null {
    const poly = resample(pts, 4);
    if (poly.length < 6) return null;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, sx = 0, sy = 0;
    for (const p of poly) {
      x0 = Math.min(x0, p.x);
      y0 = Math.min(y0, p.y);
      x1 = Math.max(x1, p.x);
      y1 = Math.max(y1, p.y);
      sx += p.x;
      sy += p.y;
    }
    const bw = x1 - x0, bh = y1 - y0;
    if (Math.max(bw, bh) < 30) return null;
    const cx = sx / poly.length, cy = sy / poly.length;
    // 細長い向きと直角に、版面をずらす(屈折)
    const big = Math.max(bw, bh);
    const dx = bh > bw ? big * 0.07 : big * 0.02, dy = bh > bw ? -big * 0.015 : big * 0.07;
    return { poly, cx, cy, s: 1.16 + 0.1 * Math.min(1, big / Math.min(k.W, k.H)), dx, dy };
  }

  function drawLens(k: Kit, c: CanvasRenderingContext2D, L: Lens) {
    if (!B || !R) return;
    const { W, H } = k;
    c.save();
    c.beginPath();
    polyPath(c, L.poly, true);
    c.clip('evenodd');
    c.translate(L.cx + L.dx, L.cy + L.dy);
    c.scale(L.s, L.s);
    c.translate(-L.cx, -L.cy);
    c.drawImage(B.cv, 0, 0, W, H);
    c.restore();
    // 縁の帯: もっと強く、逆へずらす
    const r = R.c, e = Math.max(6, Math.min(16, Math.min(W, H) * 0.03));
    r.save();
    r.setTransform(1, 0, 0, 1, 0, 0);
    r.clearRect(0, 0, R.cv.width, R.cv.height);
    r.restore();
    r.save();
    r.translate(L.cx - L.dx * 1.8, L.cy - L.dy * 1.8);
    r.scale(L.s * 1.28, L.s * 1.28);
    r.translate(-L.cx, -L.cy);
    r.drawImage(B.cv, 0, 0, W, H);
    r.restore();
    r.globalCompositeOperation = 'destination-in';
    r.lineWidth = e * 2;
    r.lineJoin = 'round';
    r.beginPath();
    polyPath(r, L.poly, true);
    r.stroke();
    r.beginPath();
    polyPath(r, L.poly, true);
    r.fill('evenodd');
    r.globalCompositeOperation = 'source-over';
    c.drawImage(R.cv, 0, 0, W, H);
    // ガラスの縁: 白地では黒、黒地では白
    c.save();
    c.globalCompositeOperation = 'difference';
    c.strokeStyle = '#fff';
    c.lineWidth = 1;
    c.lineJoin = 'round';
    c.beginPath();
    polyPath(c, L.poly, true);
    c.stroke();
    c.restore();
  }

  function rebuildC(k: Kit) {
    if (!B || !C) return;
    C.c.save();
    C.c.setTransform(1, 0, 0, 1, 0, 0);
    C.c.clearRect(0, 0, C.cv.width, C.cv.height);
    C.c.restore();
    C.c.drawImage(B.cv, 0, 0, k.W, k.H);
    for (const L of lenses) drawLens(k, C.c, L);
  }

  return {
    maxDpr: 2,
    fonts: [
      { family: 'KBodoni', file: 'bodoni-moda-latin-wght-normal.woff2', weight: '400 900' },
      { family: 'KUnbounded', file: 'unbounded-latin-wght-normal.woff2', weight: '200 900' },
      { family: 'KArchivo', file: 'archivo-latin-wght-normal.woff2', weight: '100 900' },
    ],
    layout(k) {
      B = k.layer();
      C = k.layer();
      R = k.layer();
      const { W, H, m } = k;
      const c = B.c, span = W - 2 * m;
      const split = Math.round(H * 0.5);
      c.fillStyle = PAPER;
      c.fillRect(0, 0, W, split);
      c.fillStyle = INK;
      c.fillRect(0, split, W, H - split);
      if (k.showType) {
        c.textBaseline = 'alphabetic';
        // 上: 白地に黒の明朝(2行。左と右に寄せる)
        const t1 = words ? capital(wd(words, 0)) : 'Soki', t2 = words ? capital(wd(words, 1)) : 'Hayashi';
        const t12 = t1.length > t2.length ? t1 : t2;
        const f1 = Math.min(fitSize(c, (v) => `400 ${v}px KBodoni`, t12, span * 0.98), split * 0.3);
        c.fillStyle = INK;
        c.font = `400 ${f1}px KBodoni`;
        c.fillText(t1, m, m + f1 * 0.78);
        c.fillText(t2, W - m - c.measureText(t2).width, m + f1 * 1.62);
        // 小組み(右の段)
        const fs = Math.max(9, Math.min(W, H) * 0.026);
        c.font = `500 ${fs}px KArchivo`;
        const info = ['Soki Hayashi', 'design / video / vj', 'Tokyo', '2026', 'soki-hayashi.com'];
        info.forEach((t, i) => c.fillText(t, W * 0.52, m + f1 * 1.95 + fs * 1.4 + i * fs * 1.25));
        // 境目の上に、名前(明朝)
        const f2 = Math.min(fitSize(c, (v) => `400 ${v}px KBodoni`, 'SOKI HAYASHI', span), split * 0.16);
        c.font = `400 ${f2}px KBodoni`;
        c.fillText('SOKI HAYASHI', m, split - f2 * 0.12);
        // 下: 黒地に白の幅広のゴシック(左右に振る)
        const rows = words ? [2, 3, 4, 5, 6].map((i) => wd(words, i).toUpperCase()) : ['DESIGN', 'VIDEO', 'VJ', 'TOKYO', '2026'];
        const each = (H - split - m) / rows.length;
        c.fillStyle = PAPER;
        rows.forEach((t, i) => {
          let f = fitSize(c, (v) => `300 ${v}px KUnbounded`, t, span * (0.55 + 0.4 * ((i * 37) % 10) / 10));
          f = Math.min(f, each * 1.05);
          c.font = `300 ${f}px KUnbounded`;
          const w = c.measureText(t).width;
          c.fillText(t, i % 2 ? W - m - w : m, split + each * (i + 1) - each * 0.16);
        });
      }
      rebuildC(k);
    },
    render(k) {
      if (!C) return false;
      const c = k.ctx;
      c.drawImage(C.cv, 0, 0, k.W, k.H);
      for (const pts of act.values()) {
        const L = makeLens(k, pts);
        if (L) drawLens(k, c, L);
      }
      return false;
    },
    down(_k, id, p) {
      act.set(id, [p]);
    },
    move(_k, id, pts) {
      const a = act.get(id);
      if (a) a.push(...pts);
    },
    up(k, id, p) {
      const a = act.get(id);
      if (!a) return;
      act.delete(id);
      a.push(p);
      const L = makeLens(k, a);
      if (!L) return;
      lenses.push(L);
      while (lenses.length > KEEP) lenses.shift();
      rebuildC(k);
    },
  };
}
