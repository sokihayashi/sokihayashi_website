// 試作 P3: 丸い字、輪郭だけの細線、焦点の外れた墨のかたまり。/lab/type-p3/
// 指でなぞると、なぞった範囲いっぱいに、1字を引き伸ばした輪郭の細線が立つ(縦になぞれば縦に伸びて、行をまたぐ)。
// 押したままにすると、そこに、ぼけた墨のかたまりが育つ。細線は、白地では黒く、墨の中では白く見える(上下をつなぐ)。
// 字は ?type=1 の時だけ(仮の情報・仮の書体。Fraunces、SIL OFL)。
import { INK, KEEP, PAPER, blurBlob, wd, fitSize, mulberry32, type Kit, type Layer, type Poster, type Pt } from './typeKit';

const ROWS = ['soki', 'hayashi', 'design', 'video', 'vj'];
const INFO = ['SOKI HAYASHI', 'DESIGN / VIDEO / VJ', 'TOKYO', '2026', 'SOKI-HAYASHI.COM'];
const GLYPHS = 'sokihayashidesignvideovj';
const HOLD_MS = 220;

type Out = { ch: string; x0: number; y0: number; x1: number; y1: number };
type Blob = { x: number; y: number; r: number; seed: number };
type Act = { p0: Pt; p: Pt; ch: string; moved: boolean; blob: Blob | null };

export function makeP3(words?: string[]): Poster {
  const RW = words ? [0, 1, 2, 3, 4].map((i) => wd(words, i).toLowerCase()) : ROWS;
  const GL = words ? RW.join('') : GLYPHS;
  let L: Layer | null = null; // 字(塗り)
  let M: Layer | null = null; // 描き終えた墨のかたまり(ぼかし済み)
  let T: Layer | null = null;
  const outs: Out[] = [];
  const blobs: Blob[] = [];
  const order: number[] = []; // 描いた順(0 = 細線、1 = 墨)。古いものから消す
  const trim = () => {
    while (order.length > KEEP) (order.shift() === 0 ? outs : blobs).shift();
  };
  const act = new Map<number, Act>();
  let gi = 0;
  let cap = 60;

  function blobDraw(c: CanvasRenderingContext2D, k: Kit, b: Blob) {
    const r = mulberry32(b.seed);
    blurBlob(
      c,
      k.dpr,
      () => {
        c.beginPath();
        // いびつな形(大きさのちがう丸を、ずらして重ねる)。字が太ってぼけたような、横に長いかたまり
        for (let i = 0; i < 9; i++) {
          const a = r() * Math.PI * 2, d = b.r * (0.25 + 0.75 * r());
          const rr = b.r * (0.22 + 0.42 * r());
          const x = b.x + Math.cos(a) * d * 1.35, y = b.y + Math.sin(a) * d * 0.7;
          c.moveTo(x + rr, y);
          c.arc(x, y, rr, 0, Math.PI * 2);
        }
        c.fill();
      },
      b.r * 0.32,
      INK,
    );
  }
  function redrawM(k: Kit) {
    if (!M) return;
    M.c.save();
    M.c.setTransform(1, 0, 0, 1, 0, 0);
    M.c.clearRect(0, 0, M.cv.width, M.cv.height);
    M.c.restore();
    for (const b of blobs) blobDraw(M.c, k, b);
  }
  // 1字を、箱いっぱいに引き伸ばした輪郭
  function outline(c: CanvasRenderingContext2D, o: Out) {
    const w = Math.max(Math.abs(o.x1 - o.x0), cap * 0.42), h = Math.max(Math.abs(o.y1 - o.y0), cap * 0.6);
    const cx = (o.x0 + o.x1) / 2, top = Math.min(o.y0, o.y1);
    c.font = `300 100px KFraunces`;
    const m = c.measureText(o.ch);
    const gw = m.actualBoundingBoxLeft + m.actualBoundingBoxRight || 50;
    const gh = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent || 70;
    const sx = w / gw, sy = h / gh;
    c.save();
    c.translate(cx - w / 2 + m.actualBoundingBoxLeft * sx, top + m.actualBoundingBoxAscent * sy);
    c.scale(sx, sy);
    c.lineWidth = 1.1 / Math.sqrt(sx * sy);
    c.strokeStyle = INK;
    c.strokeText(o.ch, 0, 0);
    c.restore();
  }

  return {
    maxDpr: 2.5,
    fonts: [
      { family: 'KFraunces', file: 'fraunces-latin-full-normal.woff2', weight: '100 900', vars: "'SOFT' 100, 'WONK' 0" },
      { family: 'KArchivo', file: 'archivo-latin-wght-normal.woff2', weight: '100 900' },
    ],
    layout(k) {
      L = k.layer();
      M = k.layer();
      T = k.layer();
      const { W, H, m } = k;
      const c = L.c;
      if (k.showType) {
        // 上の小さな情報の列
        const fi = Math.max(8.5, Math.min(W, H) * 0.024);
        c.fillStyle = INK;
        c.font = `500 ${fi}px KArchivo`;
        const cols = k.tall ? 3 : 5;
        INFO.forEach((t, i) => c.fillText(t, m + (i % cols) * ((W - 2 * m) / cols), m + fi + Math.floor(i / cols) * fi * 1.25));
        // 丸い字の行(行間を詰める)
        const longest = RW.reduce((a, b) => (b.length > a.length ? b : a));
        let fs = fitSize(c, (px) => `350 ${px}px KFraunces`, longest, (W - 2 * m) * 0.98);
        const top = m + fi * 3.4;
        fs = Math.min(fs, ((H * (k.tall ? 0.62 : 0.9)) - top) / (RW.length * 0.86));
        c.font = `350 ${fs}px KFraunces`;
        cap = c.measureText('h').actualBoundingBoxAscent || fs * 0.7;
        RW.forEach((t, i) => c.fillText(t, m, top + cap + i * fs * 0.86));
      }
      for (const b of blobs) blobDraw(M.c, k, b);
    },
    render(k, now) {
      if (!L || !M || !T) return false;
      const c = k.ctx, t = T.c, { W, H } = k;
      let busy = false;
      t.save();
      t.setTransform(1, 0, 0, 1, 0, 0);
      t.clearRect(0, 0, T.cv.width, T.cv.height);
      t.restore();
      t.drawImage(L.cv, 0, 0, W, H);
      t.drawImage(M.cv, 0, 0, W, H);
      for (const a of act.values()) {
        if (!a.moved && now - a.p0.t > HOLD_MS) {
          const r = cap * (0.5 + 3.2 * (1 - Math.exp(-(now - a.p0.t - HOLD_MS) / 1400)));
          a.blob = { x: a.p0.x, y: a.p0.y, r, seed: a.blob?.seed ?? ((k.rnd() * 1e9) | 0) };
          blobDraw(t, k, a.blob);
          busy = true;
        } else if (!a.moved) busy = true;
      }
      // 細線は、白地では黒、墨の中では白(墨どうしは打ち消し合う)
      t.globalCompositeOperation = 'xor';
      for (const o of outs) outline(t, o);
      for (const a of act.values()) if (a.moved) outline(t, { ch: a.ch, x0: a.p0.x, y0: a.p0.y, x1: a.p.x, y1: a.p.y });
      t.globalCompositeOperation = 'source-over';
      c.fillStyle = PAPER;
      c.fillRect(0, 0, W, H);
      c.drawImage(T.cv, 0, 0, W, H);
      return busy;
    },
    down(k, id, p) {
      act.set(id, { p0: p, p, ch: GL[gi++ % GL.length], moved: false, blob: null });
    },
    move(k, id, pts) {
      const a = act.get(id);
      if (!a) return;
      a.p = pts[pts.length - 1];
      if (!a.moved && Math.hypot(a.p.x - a.p0.x, a.p.y - a.p0.y) > 10) {
        a.moved = true;
        if (a.blob) {
          blobs.push(a.blob); // 押してから動かした時は、育った墨を残す
          order.push(1);
          trim();
          redrawM(k);
        }
        a.blob = null;
      }
    },
    up(k, id, p) {
      const a = act.get(id);
      if (!a) return;
      act.delete(id);
      a.p = p;
      if (a.moved) {
        outs.push({ ch: a.ch, x0: a.p0.x, y0: a.p0.y, x1: p.x, y1: p.y });
        order.push(0);
      } else {
        const b = a.blob ?? { x: p.x, y: p.y, r: cap * 0.5, seed: (k.rnd() * 1e9) | 0 };
        blobs.push(b);
        order.push(1);
      }
      trim();
      redrawM(k);
    },
  };
}
