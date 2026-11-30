// 試作 P1: 一語の中で、1字ずつ書体が替わる(行の幅と基線は保つ)。/lab/type-p1/
// 指が字の上を通るたびに、その字だけが別の書体に描き替わる。同じ字をもう一度通ると、次の書体へ。
// 四隅は平明な字、上下の組は階段状の輪郭の字(Silkscreen を輪郭で)、中央は三段の階段に組んだ輪郭の明朝(Libre Caslon)。
// 字は ?type=1 の時だけ(仮の情報・仮の書体。どれも SIL OFL)。
import { INK, PAPER, capital, fitSize, wd, type Kit, type Poster, type Pt } from './typeKit';

const KEEP_HITS = 8; // 替わったまま残る字の数(これより古い字から、元の書体に戻る)

type Face = { family: string; weight: number; style?: string; scale: number; mode: 'stroke' | 'fill' };
const SILK: Face = { family: 'KSilk', weight: 400, scale: 1, mode: 'stroke' };
const CASLON: Face = { family: 'KCaslon', weight: 400, scale: 1, mode: 'stroke' };
const PLAIN: Face = { family: 'KArchivo', weight: 400, scale: 1, mode: 'fill' };
// 替わる先の書体(筆記体・イタリック・多重線・プリズム・等幅の装飾・階段)
const SWAPS: Face[] = [
  { family: 'KPinyon', weight: 400, scale: 1.3, mode: 'stroke' },
  { family: 'KBodoni', weight: 500, style: 'italic', scale: 1.02, mode: 'stroke' },
  { family: 'KMonoton', weight: 400, scale: 0.86, mode: 'fill' },
  { family: 'KTilt', weight: 400, scale: 0.98, mode: 'fill' },
  { family: 'KMajor', weight: 400, scale: 1, mode: 'stroke' },
  { family: 'KInstr', weight: 400, style: 'italic', scale: 1.12, mode: 'stroke' },
  SILK,
  { family: 'KCaslon', weight: 400, scale: 1.05, mode: 'stroke' },
];
const font = (f: Face, px: number) => `${f.style ?? 'normal'} ${f.weight} ${px.toFixed(2)}px ${f.family}`;

type Cell = { ch: string; x: number; y: number; w: number; size: number; asc: number; desc: number; base: Face; face: Face; k: number };

export function makeP1(words?: string[]): Poster {
  let cells: Cell[] = [];
  const last = new Map<number, { x: number; y: number; cell: number }>();
  const hits: number[] = []; // 替えた字(古い順)

  function addRow(k: Kit, text: string, face: Face, size: number, x: number, y: number, align: 'l' | 'r' | 'c', track = 0) {
    const c = k.ctx;
    c.font = font(face, size);
    const ws = [...text].map((ch) => c.measureText(ch).width + track);
    const tw = ws.reduce((a, b) => a + b, 0) - track;
    let cx = align === 'l' ? x : align === 'r' ? x - tw : x - tw / 2;
    const m = c.measureText('Hg');
    const asc = m.actualBoundingBoxAscent || size * 0.75, desc = m.actualBoundingBoxDescent || size * 0.2;
    [...text].forEach((ch, i) => {
      cells.push({ ch, x: cx, y, w: ws[i] - track, size, asc, desc, base: face, face, k: -1 });
      cx += ws[i];
    });
  }

  return {
    fonts: [
      { family: 'KArchivo', file: 'archivo-latin-wght-normal.woff2', weight: '100 900' },
      { family: 'KSilk', file: 'silkscreen-latin-400-normal.woff2' },
      { family: 'KCaslon', file: 'libre-caslon-display-latin-400-normal.woff2' },
      { family: 'KPinyon', file: 'pinyon-script-latin-400-normal.woff2' },
      { family: 'KBodoni', file: 'bodoni-moda-latin-wght-italic.woff2', weight: '400 900', style: 'italic' },
      { family: 'KMonoton', file: 'monoton-latin-400-normal.woff2' },
      { family: 'KTilt', file: 'tilt-prism-latin-full-normal.woff2' },
      { family: 'KMajor', file: 'major-mono-display-latin-400-normal.woff2' },
      { family: 'KInstr', file: 'instrument-serif-latin-400-italic.woff2', style: 'italic' },
    ],
    layout(k) {
      cells = [];
      hits.length = 0;
      const { W, H, m } = k;
      const c = k.ctx;
      const span = W - 2 * m;
      // 四隅(平明な字)
      const cs = Math.min(W, H) * 0.068;
      addRow(k, 'Soki', PLAIN, cs, m, m + cs * 0.78, 'l');
      addRow(k, 'Hayashi', PLAIN, cs, W - m, m + cs * 0.78, 'r');
      addRow(k, '2026', PLAIN, cs, m, H - m - cs * 0.22, 'l');
      addRow(k, 'Tokyo', PLAIN, cs, W - m, H - m - cs * 0.22, 'r');
      // 上下の組(階段状の輪郭)。どの行も同じ大きさで、いちばん長い行が幅に収まる
      const TOP = words ? [wd(words, 0).toUpperCase(), wd(words, 1).toUpperCase()] : ['DESIGN/', 'VIDEO'];
      const BOT = words ? [wd(words, 5).toUpperCase(), wd(words, 6).toUpperCase()] : ['VJ/LIVE', 'VISUAL'];
      const longest = [...TOP, ...BOT].reduce((a, b) => (b.length > a.length ? b : a));
      const fb = Math.min(fitSize(c, (px) => font(SILK, px), longest, span * 0.98), H * (k.tall ? 0.085 : 0.12));
      const lb = fb * 1.02;
      const topY = m + cs * 1.9 + fb * 0.8;
      TOP.forEach((t, i) => addRow(k, t, SILK, fb, W / 2, topY + i * lb, 'c'));
      const botY = H - m - cs * 1.6 - (BOT.length - 1) * lb - fb * 0.12;
      BOT.forEach((t, i) => addRow(k, t, SILK, fb, W / 2, botY + i * lb, 'c'));
      // 中央の三段(輪郭の明朝。右下へ階段)
      const MID = words ? [capital(wd(words, 2)), capital(wd(words, 3)), capital(wd(words, 4))] : ['Soki', 'Hayashi', 'Works'];
      const midLong = MID.reduce((a, b) => (b.length > a.length ? b : a));
      const top2 = topY + lb * (TOP.length - 1) + fb * 0.5, bot2 = botY - fb * 1.1;
      const fc = Math.min(fitSize(c, (px) => font(CASLON, px), midLong, span * 0.62), (bot2 - top2) / 3.3);
      const step = (span * 0.34) / 2;
      const y0 = (top2 + bot2) / 2 - fc * 0.95 + fc * 0.36;
      MID.forEach((t, i) => addRow(k, t, CASLON, fc, m + span * 0.08 + i * step, y0 + i * fc * 0.95, 'l'));
    },
    render(k) {
      const c = k.ctx;
      c.fillStyle = PAPER;
      c.fillRect(0, 0, k.W, k.H);
      if (!k.showType) return false;
      c.textBaseline = 'alphabetic';
      c.textAlign = 'center';
      c.lineJoin = 'round';
      for (const e of cells) {
        if (e.ch === ' ') continue;
        const f = e.face;
        const px = e.size * f.scale;
        c.font = font(f, px);
        const gw = c.measureText(e.ch).width || 1;
        const sx = Math.max(0.45, Math.min(1.7, e.w / gw)); // 行の幅を保つ(字の升に合わせて横だけ伸縮)
        c.save();
        c.translate(e.x + e.w / 2, e.y);
        c.scale(sx, 1);
        if (f.mode === 'stroke') {
          c.strokeStyle = INK;
          c.lineWidth = Math.max(0.7, e.size * 0.012) / Math.sqrt(sx);
          c.strokeText(e.ch, 0, 0);
        } else {
          c.fillStyle = INK;
          c.fillText(e.ch, 0, 0);
        }
        c.restore();
      }
      c.textAlign = 'start';
      return false;
    },
    down(k, id, p) {
      last.set(id, { x: p.x, y: p.y, cell: -1 });
      this.move!(k, id, [p]);
    },
    move(k, id, pts) {
      const s = last.get(id);
      if (!s) return;
      for (const p of pts) {
        const d = Math.hypot(p.x - s.x, p.y - s.y);
        const n = Math.max(1, Math.ceil(d / 3));
        for (let i = 1; i <= n; i++) {
          const x = s.x + ((p.x - s.x) * i) / n, y = s.y + ((p.y - s.y) * i) / n;
          let hit = -1;
          for (let j = 0; j < cells.length; j++) {
            const e = cells[j];
            if (x >= e.x && x <= e.x + e.w && y >= e.y - e.asc && y <= e.y + e.desc) {
              hit = j;
              break;
            }
          }
          if (hit !== s.cell) {
            s.cell = hit;
            if (hit >= 0) {
              const e = cells[hit];
              e.k = e.k < 0 ? Math.floor(k.rnd() * SWAPS.length) : (e.k + 1) % SWAPS.length;
              e.face = SWAPS[e.k];
              hits.push(hit);
              while (hits.length > KEEP_HITS) {
                const j = hits.shift()!;
                if (cells[j] && !hits.includes(j)) {
                  cells[j].face = cells[j].base;
                  cells[j].k = -1;
                }
              }
            }
          }
        }
        s.x = p.x;
        s.y = p.y;
      }
    },
    up(_k, id) {
      last.delete(id);
    },
  };
}

export type { Pt };
