// 試作 P8: 中央の余白に、固有の輪郭がある。/lab/type-p8/
// 紙の四辺から、ふくらんだ字が内へ張り出し、余白の輪郭のところで止まる(角では字が細かく詰まる)。細い字が余白の内周を回る。
// 指で囲むと、その形が新しい余白になる。四辺の字は、その輪郭まで伸び縮みし、細い字は新しい内周を回る。
// 字は ?type=1 の時だけ(仮の情報・仮の書体。Unbounded の輪郭と Archivo、SIL OFL)。太い字は塗らず、輪郭だけにする。
import { INK, PAPER, clamp, resample, smooth, wd, type Kit, type Poster, type Pt } from './typeKit';

const EDGES = { top: 'SOKIHAYASHI', right: 'DESIGNVIDEO', bottom: 'VJTOKYO', left: '2026SOKI' };
const RING = 'soki hayashi · design · video · vj · tokyo · 2026 · soki-hayashi.com · ';

type V = { x: number; y: number }[];

export function makeP8(words?: string[]): Poster {
  const ED = words ? { top: (wd(words, 0) + wd(words, 1)).toUpperCase(), right: (wd(words, 2) + wd(words, 3)).toUpperCase(), bottom: (wd(words, 4) + wd(words, 5)).toUpperCase(), left: (wd(words, 6) + wd(words, 0)).toUpperCase() } : EDGES;
  const RG = words ? words.join(' · ').toLowerCase() + ' · ' : RING;
  let voidP: V = [];
  const act = new Map<number, Pt[]>();

  function defaultVoid(k: Kit): V {
    const out: V = [];
    const cx = k.W / 2, cy = k.H / 2, rx = k.W * 0.3, ry = k.H * (k.tall ? 0.29 : 0.27);
    for (let i = 0; i < 160; i++) {
      const a = (i / 160) * Math.PI * 2;
      const r = 1 + 0.1 * Math.sin(2 * a + 0.7) + 0.08 * Math.sin(3 * a + 2.1) + 0.05 * Math.sin(5 * a + 0.3);
      out.push({ x: cx + Math.cos(a) * rx * r, y: cy + Math.sin(a) * ry * r });
    }
    return out;
  }
  // 点 (px,py) から向き (dx,dy) に進んで、余白の輪郭に最初に当たるまでの距離
  function ray(V: V, px: number, py: number, dx: number, dy: number): number {
    let best = Infinity;
    for (let i = 0; i < V.length; i++) {
      const a = V[i], b = V[(i + 1) % V.length];
      const ex = b.x - a.x, ey = b.y - a.y;
      const den = dx * ey - dy * ex;
      if (Math.abs(den) < 1e-9) continue;
      const t = ((a.x - px) * ey - (a.y - py) * ex) / den;
      const u = ((a.x - px) * dy - (a.y - py) * dx) / den;
      if (t > 0 && u >= 0 && u <= 1 && t < best) best = t;
    }
    return best;
  }

  function edgeGlyphs(k: Kit) {
    const c = k.ctx, { W, H, m } = k;
    const cell = Math.min(W, H) * 0.15;
    const maxExt = Math.min(W, H) * 0.34;
    const gap = 4;
    c.strokeStyle = INK;
    c.lineJoin = 'round';
    c.textBaseline = 'alphabetic';
    const side = (len: number) => {
      // 角に近いほど、字の升を小さくする(詰まる)
      const out: { u: number; w: number }[] = [];
      let u = 0;
      while (u < len - 4) {
        const dEdge = Math.min(u, len - u);
        const w = Math.min(cell * (0.55 + 0.45 * smooth(0, len * 0.3, dEdge)), len - u);
        out.push({ u: u + w / 2, w });
        u += w;
      }
      return out;
    };
    const ext = (ox: number, oy: number, nx: number, ny: number, w: number) => clamp(ray(voidP, ox, oy, nx, ny) - 7, w * 0.6, maxExt);
    // 字の箱: 原点から u の向きに幅 w(中央そろえ)、d の向きに長さ e。字の上が原点の側
    const draw = (ch: string, x0: number, y0: number, ux: number, uy: number, dx: number, dy: number, w: number, e: number) => {
      c.font = '800 100px KUnbounded';
      const mm = c.measureText(ch);
      const gw = mm.actualBoundingBoxLeft + mm.actualBoundingBoxRight || 60;
      const gh = mm.actualBoundingBoxAscent + mm.actualBoundingBoxDescent || 70;
      const sx = (w * 0.94) / gw, sy = e / gh;
      c.save();
      c.setTransform(ux * k.dpr, uy * k.dpr, dx * k.dpr, dy * k.dpr, x0 * k.dpr, y0 * k.dpr);
      c.translate(-w * 0.47 + mm.actualBoundingBoxLeft * sx, mm.actualBoundingBoxAscent * sy);
      c.scale(sx, sy);
      c.lineWidth = 1.1 / Math.sqrt(sx * sy);
      c.strokeText(ch, 0, 0);
      c.restore();
    };
    // 上と下の辺(正立)。角の字の長さを覚えて、左右の辺はその内側から始める
    const top = side(W - 2 * m), bot = side(W - 2 * m);
    let eTL = cell, eTR = cell, eBL = cell, eBR = cell;
    top.forEach((g, i) => {
      const ox = m + g.u, e = ext(ox, m, 0, 1, g.w);
      if (i === 0) eTL = e;
      if (i === top.length - 1) eTR = e;
      draw(ED.top[i % ED.top.length], ox, m, 1, 0, 0, 1, g.w, e);
    });
    bot.forEach((g, i) => {
      const ox = m + g.u, e = ext(ox, H - m, 0, -1, g.w);
      if (i === 0) eBL = e;
      if (i === bot.length - 1) eBR = e;
      draw(ED.bottom[i % ED.bottom.length], ox, H - m - e, 1, 0, 0, 1, g.w, e);
    });
    // 右の辺(上から下へ読む)と、左の辺(下から上へ読む)
    const r0 = m + eTR + gap, r1 = H - m - eBR - gap;
    side(Math.max(0, r1 - r0)).forEach((g, i) => {
      const oy = r0 + g.u;
      draw(ED.right[i % ED.right.length], W - m, oy, 0, 1, -1, 0, g.w, ext(W - m, oy, -1, 0, g.w));
    });
    const l0 = H - m - eBL - gap, l1 = m + eTL + gap;
    side(Math.max(0, l0 - l1)).forEach((g, i) => {
      const oy = l0 - g.u;
      draw(ED.left[i % ED.left.length], m, oy, 0, -1, 1, 0, g.w, ext(m, oy, 1, 0, g.w));
    });
  }

  function ring(k: Kit) {
    const c = k.ctx;
    // 向きをそろえる(画面の上で時計回り)。字の下側が、いつも余白の内側を向く
    let area = 0;
    for (let i = 0; i < voidP.length; i++) {
      const a = voidP[i], b = voidP[(i + 1) % voidP.length];
      area += a.x * b.y - b.x * a.y;
    }
    const VV = area > 0 ? voidP : [...voidP].reverse();
    const P = resample(VV.map((p) => ({ ...p, t: 0 })).concat([{ ...VV[0], t: 0 }]), 2);
    if (P.length < 8) return;
    const fs = Math.max(9, Math.min(k.W, k.H) * 0.03);
    c.font = `300 ${fs}px KArchivo`;
    c.fillStyle = INK;
    c.textBaseline = 'alphabetic';
    let s = 0, idx = 0, i = 0;
    const len = P.length * 2;
    while (i < P.length - 2) {
      const ch = RG[idx++ % RG.length];
      const w = c.measureText(ch).width;
      const a = P[i], b = P[Math.min(P.length - 1, i + 2)];
      const ang = Math.atan2(b.y - a.y, b.x - a.x);
      const nx = -Math.sin(ang), ny = Math.cos(ang);
      c.save();
      c.translate(a.x + nx * fs * 0.9, a.y + ny * fs * 0.9);
      c.rotate(ang);
      c.fillText(ch, 0, 0);
      c.restore();
      s += w;
      i = Math.round(s / 2);
      if (s > len) break;
    }
  }

  return {
    fonts: [
      { family: 'KUnbounded', file: 'unbounded-latin-wght-normal.woff2', weight: '200 900' },
      { family: 'KArchivo', file: 'archivo-latin-wght-normal.woff2', weight: '100 900' },
    ],
    layout(k) {
      voidP = defaultVoid(k);
    },
    render(k) {
      const c = k.ctx;
      c.fillStyle = PAPER;
      c.fillRect(0, 0, k.W, k.H);
      for (const a of act.values()) {
        const v = resample(a, 6);
        if (v.length >= 12) voidP = v.map((p) => ({ x: p.x, y: p.y }));
      }
      if (!k.showType) {
        c.strokeStyle = 'rgba(0,0,0,0.25)';
        c.lineWidth = 0.8;
        c.beginPath();
        voidP.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
        c.closePath();
        c.stroke();
        return false;
      }
      edgeGlyphs(k);
      ring(k);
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
      const v = resample(a, 6);
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (const q of v) {
        x0 = Math.min(x0, q.x);
        x1 = Math.max(x1, q.x);
        y0 = Math.min(y0, q.y);
        y1 = Math.max(y1, q.y);
      }
      // 小さすぎる形(押しただけ)は、余白を元に戻す
      if (v.length < 12 || Math.max(x1 - x0, y1 - y0) < 60) voidP = defaultVoid(k);
      else voidP = v.map((q) => ({ x: q.x, y: q.y }));
    },
  };
}
