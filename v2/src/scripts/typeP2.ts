// 試作 P2: 極端に細長い字(輪郭)と、太い黒い字画が逆のリズムを作る。/lab/type-p2/
// 見出しは語ごとに縦長のかたまり(明朝を横に縮めた長体。輪郭だけ)。指は、太い黒い字画を描く(幅の広いペン先。向きで太さが変わる)。
// 黒い字画が字と重なる所では、字の輪郭が白い細線として残る(墨どうしは打ち消し合う)。小組みは空きに置く。
// 字は ?type=1 の時だけ(仮の情報・仮の書体。SIL OFL)。
import { INK, KEEP, PAPER, resample, type Kit, type Layer, type Poster, type Pt } from './typeKit';

type Word = { t: string; cx: number; cy: number; h: number; rot?: number };
const TALL: Word[] = [
  { t: 'SOKI', cx: 0.64, cy: 0.16, h: 0.25 },
  { t: 'HAYASHI', cx: 0.3, cy: 0.32, h: 0.24 },
  { t: 'DESIGN', cx: 0.6, cy: 0.47, h: 0.25 },
  { t: 'VIDEO', cx: 0.3, cy: 0.64, h: 0.22 },
  { t: 'VJ', cx: 0.8, cy: 0.69, h: 0.24 },
  { t: 'TOKYO', cx: 0.52, cy: 0.86, h: 0.21 },
];
const WIDE: Word[] = [
  { t: 'SOKI', cx: 0.1, cy: 0.33, h: 0.52 },
  { t: 'HAYASHI', cx: 0.27, cy: 0.62, h: 0.5 },
  { t: 'DESIGN', cx: 0.44, cy: 0.34, h: 0.52 },
  { t: 'VIDEO', cx: 0.6, cy: 0.64, h: 0.48 },
  { t: 'VJ', cx: 0.74, cy: 0.32, h: 0.5 },
  { t: 'TOKYO', cx: 0.88, cy: 0.62, h: 0.48 },
];
const SMALL = [
  ['Soki Hayashi', 'design / video / vj'],
  ['Tokyo', '2026'],
  ['soki-hayashi.com'],
];

type Stroke = { pts: Pt[]; ang: number; L: number };

export function makeP2(): Poster {
  let A: Layer | null = null; // 字(輪郭と小組み)
  let B: Layer | null = null; // 描き終えた黒い字画
  let T: Layer | null = null; // 毎コマの合成
  const strokes: Stroke[] = [];
  const act = new Map<number, Stroke>();

  // 幅の広いペン先で引いた形: 点ごとに、決まった向きのペン先の両端を結ぶ
  function nib(c: CanvasRenderingContext2D, s: Stroke) {
    const p = resample(s.pts, 3);
    if (p.length < 2) return;
    const hx = (Math.cos(s.ang) * s.L) / 2, hy = (Math.sin(s.ang) * s.L) / 2;
    c.beginPath();
    for (let i = 1; i < p.length; i++) {
      // 区間ごとの四角形(ペン先が掃いた面)。一つの道にまとめて塗る
      // 向きをそろえる(逆向きの四角形が重なると、打ち消して穴があく)
      const a = p[i - 1], b = p[i];
      const sg = (b.x - a.x) * hy - (b.y - a.y) * hx >= 0 ? 1 : -1;
      c.moveTo(a.x + hx * sg, a.y + hy * sg);
      c.lineTo(b.x + hx * sg, b.y + hy * sg);
      c.lineTo(b.x - hx * sg, b.y - hy * sg);
      c.lineTo(a.x - hx * sg, a.y - hy * sg);
      c.closePath();
    }
    c.fill('nonzero');
  }

  return {
    maxDpr: 2.5,
    fonts: [
      { family: 'KBodoni', file: 'bodoni-moda-latin-wght-normal.woff2', weight: '400 900' },
      { family: 'KInstr', file: 'instrument-serif-latin-400-normal.woff2' },
    ],
    layout(k) {
      A = k.layer();
      B = k.layer();
      T = k.layer();
      const c = A.c;
      const { W, H } = k;
      if (k.showType) {
        c.strokeStyle = INK;
        c.lineJoin = 'round';
        c.textBaseline = 'alphabetic';
        for (const w of k.tall ? TALL : WIDE) {
          const capH = w.h * H;
          c.font = `400 100px KBodoni`;
          const cap100 = c.measureText('H').actualBoundingBoxAscent || 70;
          const px = (100 * capH) / cap100;
          c.font = `400 ${px.toFixed(1)}px KBodoni`;
          const nat = c.measureText(w.t).width;
          const want = Math.min(W * 0.86, w.t.length * capH * (k.tall ? 0.2 : 0.17));
          const sx = want / nat;
          c.save();
          c.translate(w.cx * W - want / 2, w.cy * H + capH / 2);
          c.scale(sx, 1);
          c.lineWidth = Math.max(0.8, capH * 0.005) / Math.sqrt(sx);
          c.strokeText(w.t, 0, 0);
          c.restore();
        }
        // 小組み: 空きに置く(位置は画面の縦横で決め打ち)
        const fs = Math.max(11, Math.min(W, H) * 0.038);
        c.fillStyle = INK;
        c.font = `400 ${fs}px KInstr`;
        const spots = k.tall
          ? [
              [0.06, 0.08],
              [0.66, 0.36],
              [0.07, 0.8],
            ]
          : [
              [0.03, 0.08],
              [0.53, 0.9],
              [0.8, 0.1],
            ];
        SMALL.forEach((lines, i) => lines.forEach((ln, j) => c.fillText(ln, spots[i][0] * W, spots[i][1] * H + j * fs * 1.1)));
      }
      B.c.fillStyle = INK;
      for (const s of strokes) nib(B.c, s);
    },
    render(k) {
      if (!A || !B || !T) return false;
      const c = k.ctx, t = T.c, { W, H } = k;
      t.save();
      t.setTransform(1, 0, 0, 1, 0, 0);
      t.clearRect(0, 0, T.cv.width, T.cv.height);
      t.restore();
      t.drawImage(B.cv, 0, 0, W, H);
      t.fillStyle = INK;
      for (const s of act.values()) nib(t, s);
      // 墨どうしは打ち消し合う: 黒い字画の中では、字の輪郭が白く残る
      t.globalCompositeOperation = 'xor';
      t.drawImage(A.cv, 0, 0, W, H);
      t.globalCompositeOperation = 'source-over';
      c.fillStyle = PAPER;
      c.fillRect(0, 0, W, H);
      c.drawImage(T.cv, 0, 0, W, H);
      return false;
    },
    down(k, id, p) {
      const L = Math.min(k.W, k.H) * (0.14 + 0.08 * k.rnd());
      const ang = (-(28 + 22 * k.rnd()) * Math.PI) / 180;
      act.set(id, { pts: [p], ang, L });
    },
    move(_k, id, pts) {
      const s = act.get(id);
      if (s) s.pts.push(...pts);
    },
    up(_k, id, p) {
      const s = act.get(id);
      if (!s) return;
      act.delete(id);
      s.pts.push(p);
      if (s.pts.length < 3) s.pts.push({ x: p.x + 0.5, y: p.y + 0.5, t: p.t });
      strokes.push(s);
      if (B) {
        B.c.fillStyle = INK;
        if (strokes.length > KEEP) {
          while (strokes.length > KEEP) strokes.shift();
          B.c.save();
          B.c.setTransform(1, 0, 0, 1, 0, 0);
          B.c.clearRect(0, 0, B.cv.width, B.cv.height);
          B.c.restore();
          for (const q of strokes) nib(B.c, q);
        } else nib(B.c, s);
      }
    },
  };
}
