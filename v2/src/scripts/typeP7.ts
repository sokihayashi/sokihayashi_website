// 試作 P7: 斜めに組んだ語の上を、透明な液体が途切れながら渡る。/lab/type-p7/
// 指でなぞった所に、太さの変わる液体の筋と、離れた滴ができる。白地の上では液体はほとんど見えず、
// 黒い字画をまたぐ所でだけ、縁と厚みが急に見え、内側にその字画の断片が拡大されて映る。
// 字は ?type=1 の時だけ(仮の情報・仮の書体。Archivo、SIL OFL)。
import { INK, KEEP, PAPER, Wave, wd, clamp, fitSize, mulberry32, normals, polyPath, resample, type Kit, type Layer, type Poster, type Pt } from './typeKit';

const WORDS = ['soki', 'hayashi', 'design', 'video', 'vj', 'tokyo'];
const ANG = [-7, 5, -3, 8, -10, 4];
const GREY = '#8d8a84';

type Liq = { pts: Pt[]; seed: number; endDrops: number };
type Geo = { runs: { L: Pt[]; R: Pt[]; c: Pt[]; w: number[]; n: Float32Array; k0: number }[]; drops: { x: number; y: number; r: number }[] };

export function makeP7(words?: string[]): Poster {
  let T: Layer | null = null; // 字(墨)
  let G: Layer | null = null; // 灰の小組み
  let Lc: Layer | null = null; // 描き終えた液体
  let E: Layer | null = null; // 縁の作業用
  const liqs: Liq[] = [];
  const act = new Map<number, Liq>();

  function geo(q: Liq, k: Kit): Geo {
    const P = resample(q.pts, 4);
    const out: Geo = { runs: [], drops: [] };
    if (P.length < 2) {
      out.drops.push({ x: q.pts[0].x, y: q.pts[0].y, r: 7 });
      return out;
    }
    const N = normals(P, 2);
    const wv = new Wave(q.seed, 0.95);
    const rr = mulberry32(q.seed + 7);
    const s = Math.min(k.W, k.H);
    let cur: Geo['runs'][number] | null = null;
    for (let i = 0; i < P.length; i++) {
      const a = P[Math.max(0, i - 1)], b = P[i];
      const v = Math.hypot(b.x - a.x, b.y - a.y) / Math.max(4, b.t - a.t);
      const base = s * (0.075 - 0.045 * clamp((v - 0.2) / 1.2, 0, 1));
      const e = 0.78 + 0.4 * wv.at(i, 34);
      const w = e < 0.12 ? 0 : base * clamp(e, 0.2, 1.5);
      if (w > 0.6) {
        if (!cur) {
          cur = { L: [], R: [], c: [], w: [], n: N, k0: i };
          out.runs.push(cur);
        }
        const nx = N[i * 2], ny = N[i * 2 + 1];
        cur.L.push({ x: b.x + nx * w * 0.5, y: b.y + ny * w * 0.5, t: 0 });
        cur.R.push({ x: b.x - nx * w * 0.5, y: b.y - ny * w * 0.5, t: 0 });
        cur.c.push(b);
        cur.w.push(w);
      } else cur = null;
      if (rr() < 0.03) {
        const side = rr() < 0.5 ? -1 : 1, d = w * 0.5 + 4 + 14 * rr();
        out.drops.push({ x: b.x + N[i * 2] * d * side, y: b.y + N[i * 2 + 1] * d * side, r: 2.5 + s * 0.02 * rr() });
      }
    }
    const L = P[P.length - 1];
    for (let j = 0; j < q.endDrops; j++) out.drops.push({ x: L.x + (rr() - 0.5) * 40, y: L.y + (rr() - 0.5) * 40, r: 2.5 + s * 0.022 * rr() });
    return out;
  }
  function geoPath(c: CanvasRenderingContext2D, g: Geo) {
    c.beginPath();
    for (const r of g.runs) {
      if (r.c.length < 2) {
        c.moveTo(r.c[0].x + r.w[0] / 2, r.c[0].y);
        c.arc(r.c[0].x, r.c[0].y, r.w[0] / 2, 0, Math.PI * 2);
        continue;
      }
      polyPath(c, [...r.L, ...r.R.slice().reverse()], true);
      for (const j of [0, r.c.length - 1]) {
        c.moveTo(r.c[j].x + r.w[j] / 2, r.c[j].y);
        c.arc(r.c[j].x, r.c[j].y, r.w[j] / 2, 0, Math.PI * 2);
      }
    }
    for (const d of g.drops) {
      c.moveTo(d.x + d.r, d.y);
      c.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    }
  }

  function drawLiq(k: Kit, c: CanvasRenderingContext2D, q: Liq) {
    if (!T || !E) return;
    const { W, H } = k;
    const g = geo(q, k);
    // 1) 液体の内側は、元の字を覆う
    geoPath(c, g);
    c.fillStyle = PAPER;
    c.fill('nonzero');
    // 2) 内側に、字画をずらして映す。筋は細かい区切りごとに、筋と直角の向きへずらす(区切りどうしで写りがつながる)。滴は丸ごと拡大
    g.runs.forEach((r, ri) => {
      const sg = ri % 2 ? -1 : 1;
      for (let i = 0; i + 1 < r.c.length; i += 2) {
        const j = Math.min(r.c.length - 1, i + 3);
        const quad = [...r.L.slice(i, j + 1), ...r.R.slice(i, j + 1).reverse()];
        const mi = Math.min(r.c.length - 1, i + 1);
        const ci = r.c[mi], wi = r.w[mi], ni = (r.k0 + mi) * 2;
        c.save();
        c.beginPath();
        polyPath(c, quad, true);
        if (i === 0 || j === r.c.length - 1) {
          for (const e of [0, r.c.length - 1]) {
            c.moveTo(r.c[e].x + r.w[e] / 2, r.c[e].y);
            c.arc(r.c[e].x, r.c[e].y, r.w[e] / 2, 0, Math.PI * 2);
          }
        }
        c.clip('nonzero');
        c.translate(ci.x + r.n[ni] * wi * 0.42 * sg, ci.y + r.n[ni + 1] * wi * 0.42 * sg);
        c.scale(1.08, 1.08);
        c.translate(-ci.x, -ci.y);
        c.drawImage(T.cv, 0, 0, W, H);
        c.restore();
      }
    });
    for (const d of g.drops) {
      c.save();
      c.beginPath();
      c.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      c.clip();
      c.translate(d.x, d.y);
      c.scale(1.75, 1.75);
      c.translate(-d.x - d.r * 0.2, -d.y + d.r * 0.25);
      c.drawImage(T.cv, 0, 0, W, H);
      c.restore();
    }
    // 3) 縁: 白地の上では、ごく薄く
    c.save();
    geoPath(c, g);
    c.strokeStyle = 'rgba(0,0,0,0.16)';
    c.lineWidth = 0.8;
    c.stroke();
    c.restore();
    // 4) 縁: 黒い字画の上では、白い縁と厚み(内側のもう1本)が、はっきり見える
    const e = E.c;
    e.save();
    e.setTransform(1, 0, 0, 1, 0, 0);
    e.clearRect(0, 0, E.cv.width, E.cv.height);
    e.restore();
    e.strokeStyle = PAPER;
    e.lineJoin = 'round';
    e.lineWidth = 1.6;
    geoPath(e, g);
    e.stroke();
    e.lineWidth = 1.1;
    e.beginPath();
    for (const r of g.runs) {
      if (r.c.length < 3) continue;
      const hl = r.c.map((p, i) => ({ x: p.x + r.n[(r.k0 + i) * 2] * r.w[i] * 0.2, y: p.y + r.n[(r.k0 + i) * 2 + 1] * r.w[i] * 0.2, t: 0 }));
      polyPath(e, hl, false);
    }
    for (const d of g.drops) {
      e.moveTo(d.x + d.r * 0.55, d.y - d.r * 0.1);
      e.arc(d.x, d.y, d.r * 0.55, -0.2, -1.6, true);
    }
    e.stroke();
    e.globalCompositeOperation = 'destination-in';
    e.drawImage(T.cv, 0, 0, W, H);
    e.globalCompositeOperation = 'source-over';
    c.drawImage(E.cv, 0, 0, W, H);
  }

  return {
    maxDpr: 2,
    fonts: [{ family: 'KArchivo', file: 'archivo-latin-wght-normal.woff2', weight: '100 900' }],
    layout(k) {
      T = k.layer();
      G = k.layer();
      Lc = k.layer();
      E = k.layer();
      const { W, H, m } = k;
      if (k.showType) {
        const c = T.c;
        const fi = Math.max(9, Math.min(W, H) * 0.03);
        const top = m + fi * 4.2;
        const list = words
          ? k.tall
            ? [0, 1, 2, 3, 4, 5].map((i) => wd(words, i).toLowerCase())
            : [0, 1, 2].map((i) => `${wd(words, i * 2)} ${wd(words, i * 2 + 1)}`.toLowerCase())
          : k.tall
            ? WORDS
            : ['soki hayashi', 'design video', 'vj tokyo'];
        const each = (H - top - m * 2) / list.length;
        c.fillStyle = INK;
        list.forEach((t, i) => {
          let f = fitSize(c, (v) => `300 ${v}px KArchivo`, t, (W - 2 * m) * (k.tall ? 0.92 : 0.9));
          f = Math.min(f, each * (k.tall ? 1.15 : 0.92));
          c.font = `300 ${f}px KArchivo`;
          const w = c.measureText(t).width;
          const x = m + ((W - 2 * m - w) * ((i * 41) % 10)) / 10;
          const y = top + each * (i + 0.78);
          c.save();
          c.translate(x + w / 2, y - f * 0.35);
          c.rotate((ANG[i % ANG.length] * Math.PI) / 180);
          c.fillText(t, -w / 2, f * 0.35);
          c.restore();
        });
        // 灰の小組み(上と右下)
        const g = G.c;
        g.fillStyle = GREY;
        g.font = `400 ${fi}px KArchivo`;
        ['Soki Hayashi — design, video, vj', 'Tokyo 2026', 'soki-hayashi.com'].forEach((t, i) => g.fillText(t, m, m + fi * (i + 1) * 1.15));
        const fr = fi * 0.72;
        g.font = `400 ${fr}px KArchivo`;
        g.textAlign = 'right';
        ['Works', 'Design', 'Video', 'VJ / Live'].forEach((t, i) => g.fillText(t, W - m, m + fr * (i + 1) * 1.3));
        g.textAlign = 'start';
      }
      for (const q of liqs) drawLiq(k, Lc.c, q);
    },
    render(k) {
      if (!T || !G || !Lc) return false;
      const c = k.ctx, { W, H } = k;
      c.fillStyle = PAPER;
      c.fillRect(0, 0, W, H);
      c.drawImage(G.cv, 0, 0, W, H);
      c.drawImage(T.cv, 0, 0, W, H);
      c.drawImage(Lc.cv, 0, 0, W, H);
      for (const q of act.values()) drawLiq(k, c, q);
      return false;
    },
    down(k, id, p) {
      act.set(id, { pts: [p], seed: (k.rnd() * 1e9) | 0, endDrops: 0 });
    },
    move(_k, id, pts) {
      const q = act.get(id);
      if (q) q.pts.push(...pts);
    },
    up(k, id, p) {
      const q = act.get(id);
      if (!q) return;
      act.delete(id);
      q.pts.push(p);
      q.endDrops = 2 + Math.floor(k.rnd() * 3);
      liqs.push(q);
      if (Lc) {
        if (liqs.length > KEEP) {
          while (liqs.length > KEEP) liqs.shift();
          Lc.c.save();
          Lc.c.setTransform(1, 0, 0, 1, 0, 0);
          Lc.c.clearRect(0, 0, Lc.cv.width, Lc.cv.height);
          Lc.c.restore();
          for (const z of liqs) drawLiq(k, Lc.c, z);
        } else drawLiq(k, Lc.c, q);
      }
    },
  };
}
