// 試作 P4: 字と絵が、同じ細線を取り合う。一字の途中で、黒ベタと輪郭が切り替わる。/lab/type-p4/
// 指は細い線画を描く。描いた線が囲んだ内側では、字が輪郭だけになる(重ねて囲むと、また黒に戻る)。線は字の輪郭と同じ細さ。
// 押しただけの所は、小さな円の内側が輪郭になる。下段の大きな数字の黒い縦画が、離れて見た時の骨格になる。
// 字は ?type=1 の時だけ(仮の情報・仮の書体。Instrument Serif と Bodoni Moda、SIL OFL)。
import { INK, PAPER, fitSize, keepLen, polyPath, reel, wd, resample, type Kit, type Layer, type Poster, type Pt } from './typeKit';

type Row = { t: string; font: string; px: number; x: number; y: number; sx: number; sy: number };
type Path = { pts: Pt[]; tap: boolean };

export function makeP4(words?: string[]): Poster {
  let S: Layer | null = null; // 黒ベタの字
  let O: Layer | null = null; // 輪郭の字
  let T1: Layer | null = null;
  let T2: Layer | null = null;
  const paths: Path[] = [];
  const act = new Map<number, Path>();
  let lw = 1.1;
  let cap = 60;

  // 線の合計が決まった長さを超えたら、古い端から巻き取る(押しただけの円は、古くなったら丸ごと消える)
  function wind(k: Kit) {
    reel([...paths, ...act.values()], keepLen(k), act.size);
    for (let i = paths.length - 1; i >= 0; i--) if (paths[i].pts.length < 2) paths.splice(i, 1);
  }
  const circle = (p: Pt, r: number): Pt[] => {
    const out: Pt[] = [];
    for (let i = 0; i < 40; i++) out.push({ x: p.x + Math.cos((i / 40) * Math.PI * 2) * r, y: p.y + Math.sin((i / 40) * Math.PI * 2) * r, t: p.t });
    return out;
  };
  const regionOf = (q: Path) => (q.tap ? circle(q.pts[0], cap * 0.42) : resample(q.pts, 3));
  function regions(c: CanvasRenderingContext2D) {
    c.beginPath();
    for (const q of [...paths, ...act.values()]) {
      const r = regionOf(q);
      if (r.length >= 3) polyPath(c, r, true);
    }
  }

  return {
    maxDpr: 2.5,
    fonts: [
      { family: 'KInstr', file: 'instrument-serif-latin-400-normal.woff2' },
      { family: 'KBodoni', file: 'bodoni-moda-latin-wght-normal.woff2', weight: '400 900' },
    ],
    layout(k) {
      S = k.layer();
      O = k.layer();
      T1 = k.layer();
      T2 = k.layer();
      const { W, H, m } = k;
      const span = W - 2 * m;
      const rows: Row[] = [];
      lw = Math.max(0.9, Math.min(W, H) * 0.0028);
      cap = 40;
      if (k.showType) {
        const c = S.c;
        const small = Math.max(11, Math.min(W, H) * 0.045);
        rows.push({ t: 'SOKI HAYASHI', font: 'KInstr', px: small, x: m, y: m + small * 0.8, sx: 1, sy: 1 });
        const big = words ? [0, 1, 2, 3].map((i) => wd(words, i).toUpperCase()) : ['DESIGN', 'VIDEO', 'AT TOKYO', 'VJ LIVE'];
        const nums = '2026';
        // 下段の大きな数字(縦に伸ばす)が下の 3 割、行が残り
        const numH = H * (k.tall ? 0.3 : 0.36);
        let y = m + small * 1.6;
        const avail = H - m - numH - y;
        const each = avail / big.length;
        for (const t of big) {
          let px = fitSize(c, (v) => `400 ${v}px KInstr`, t, span);
          c.font = `400 ${px}px KInstr`;
          const a = c.measureText(t);
          const h = (a.actualBoundingBoxAscent || px * 0.7) + 2;
          if (h > each * 0.92) px *= (each * 0.92) / h;
          c.font = `400 ${px}px KInstr`;
          const asc = c.measureText(t).actualBoundingBoxAscent || px * 0.7;
          cap = Math.max(cap, asc);
          y += each;
          const w = c.measureText(t).width;
          rows.push({ t, font: 'KInstr', px, x: m + (span - w) * (rows.length % 2 ? 0 : 1), y: y - (each - asc) * 0.35, sx: 1, sy: 1 });
        }
        c.font = '400 100px KBodoni';
        const na = c.measureText(nums);
        const asc100 = na.actualBoundingBoxAscent || 70;
        const sy = 1.6;
        const px = numH / sy / (asc100 / 100);
        c.font = `400 ${px}px KBodoni`;
        const sx = span / c.measureText(nums).width;
        rows.push({ t: nums, font: 'KBodoni', px, x: m, y: H - m, sx, sy });
        for (const L of [S, O]) {
          const g = L.c;
          g.textBaseline = 'alphabetic';
          g.lineJoin = 'round';
          for (const r of rows) {
            g.save();
            g.translate(r.x, r.y);
            g.scale(r.sx, r.sy);
            g.font = `400 ${r.px}px ${r.font}`;
            if (L === S) {
              g.fillStyle = INK;
              g.fillText(r.t, 0, 0);
            } else {
              g.strokeStyle = INK;
              g.lineWidth = lw / Math.sqrt(r.sx * r.sy);
              g.strokeText(r.t, 0, 0);
            }
            g.restore();
          }
        }
      }
    },
    render(k) {
      if (!S || !O || !T1 || !T2) return false;
      const c = k.ctx, { W, H } = k;
      for (const L of [T1, T2]) {
        L.c.save();
        L.c.setTransform(1, 0, 0, 1, 0, 0);
        L.c.clearRect(0, 0, L.cv.width, L.cv.height);
        L.c.restore();
      }
      // 囲まれていない所は黒ベタ、囲まれた所(重ねて囲んだ回数が奇数)は輪郭
      T1.c.drawImage(S.cv, 0, 0, W, H);
      T1.c.globalCompositeOperation = 'destination-out';
      regions(T1.c);
      T1.c.fill('evenodd');
      T1.c.globalCompositeOperation = 'source-over';
      T2.c.drawImage(O.cv, 0, 0, W, H);
      T2.c.globalCompositeOperation = 'destination-in';
      regions(T2.c);
      T2.c.fill('evenodd');
      T2.c.globalCompositeOperation = 'source-over';
      c.fillStyle = PAPER;
      c.fillRect(0, 0, W, H);
      c.drawImage(T1.cv, 0, 0, W, H);
      c.drawImage(T2.cv, 0, 0, W, H);
      // 線画(字の輪郭と同じ細さ)
      c.strokeStyle = INK;
      c.lineWidth = lw;
      c.lineJoin = 'round';
      c.lineCap = 'round';
      c.beginPath();
      for (const q of [...paths, ...act.values()]) {
        if (q.tap) polyPath(c, regionOf(q), true);
        else polyPath(c, resample(q.pts, 2), false);
      }
      c.stroke();
      return false;
    },
    down(_k, id, p) {
      act.set(id, { pts: [p], tap: false });
    },
    move(k, id, pts) {
      const q = act.get(id);
      if (!q) return;
      q.pts.push(...pts);
      wind(k);
    },
    up(k, id, p) {
      const q = act.get(id);
      if (!q) return;
      act.delete(id);
      q.pts.push(p);
      const span = Math.max(...q.pts.map((a) => Math.hypot(a.x - q.pts[0].x, a.y - q.pts[0].y)));
      q.tap = span < 8;
      paths.push(q);
      wind(k);
    },
  };
}
