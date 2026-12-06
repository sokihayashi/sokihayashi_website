// 試作 P9: 同じ情報が、ちがう倍率と向きで、区画ごとに繰り返し現れる。/lab/type-p9/
// 小さな版面(名前・会期・場所・アドレス)を一つ作り、格子の区画に並べる。指で区画をまたいでなぞると、
// なぞった範囲が一つの区画になり、同じ版面がちがう倍率で入る(縦長の区画では 90 度回す。切り取る位置は毎回ちがう)。
// 端では字の一部しか見えず、隣の区画では同じ語が読める。押しただけの区画は、その中だけ倍率が上がる。
// 字は ?type=1 の時だけ(仮の情報・仮の書体。Archivo と IBM Plex Mono、SIL OFL)。
import { INK, KEEP, PAPER, mulberry32, wd, type Kit, type Layer, type Poster, type Pt } from './typeKit';

type Block = { c0: number; r0: number; c1: number; r1: number; z: number; rot: number; u: number; v: number };
const UW = 100, UH = 140; // 版面の大きさ(版面の単位)

function info(c: CanvasRenderingContext2D, big: string) {
  c.fillStyle = INK;
  c.textBaseline = 'alphabetic';
  c.font = '300 13px KArchivo';
  c.fillText('SOKI HAYASHI', 0, 16);
  c.font = '300 8.4px KArchivo';
  c.fillText('design / video / vj', 0, 30);
  c.fillRect(0, 36, UW, 0.5);
  c.font = '300 7px TP5Mono';
  c.fillText('2026.11.30 —', 0, 49);
  c.fillText('2026.12.31', 0, 58);
  c.font = '200 21px KArchivo';
  const bw = c.measureText(big).width;
  if (bw > UW) c.font = `200 ${(21 * UW) / bw}px KArchivo`; // 長い語は、版面の幅に収める
  c.fillText(big, 0, 84);
  c.font = '300 6.4px TP5Mono';
  c.fillText('soki-hayashi.com', 0, 98);
  c.fillRect(0, 104, UW, 0.4);
  c.font = '300 4.6px KArchivo';
  ['works / exhibition / live', 'design: identity, ui, print', 'video: direction, camera, edit', 'vj: live visuals, tokyo'].forEach((t, i) => c.fillText(t, 0, 114 + i * 6.6));
}

export function makeP9(words?: string[]): Poster {
  const BIG = words ? wd(words, 0).toUpperCase() : 'TOKYO';
  let G: Layer | null = null; // 格子の小さな版面
  let cols = 4, rows = 8, cw = 0, ch = 0, ox = 0, oy = 0;
  const blocks: Block[] = []; // 指で作った区画(古いものから消える)
  const presets: Block[] = []; // はじめから置いてある区画
  const act = new Map<number, { a: [number, number]; b: [number, number]; blk: Block; t0: number }>();

  const cellAt = (x: number, y: number): [number, number] => [
    Math.max(0, Math.min(cols - 1, Math.floor((x - ox) / cw))),
    Math.max(0, Math.min(rows - 1, Math.floor((y - oy) / ch))),
  ];
  function drawBlock(k: Kit, c: CanvasRenderingContext2D, b: Block) {
    const x = ox + Math.min(b.c0, b.c1) * cw, y = oy + Math.min(b.r0, b.r1) * ch;
    const w = (Math.abs(b.c1 - b.c0) + 1) * cw, h = (Math.abs(b.r1 - b.r0) + 1) * ch;
    c.save();
    c.beginPath();
    c.rect(x, y, w, h);
    c.clip();
    c.fillStyle = PAPER;
    c.fillRect(x, y, w, h);
    if (k.showType) {
      // 区画の短い辺に版面の幅を合わせた倍率 × z。版面の (u, v) の所を、区画の中心に置く
      const rot = b.rot;
      const side = rot % 2 ? h : w;
      const s = (side / UW) * b.z * 0.92;
      c.translate(x + w / 2, y + h / 2);
      c.rotate((rot * Math.PI) / 2);
      c.scale(s, s);
      c.translate(-b.u * UW, -b.v * UH);
      info(c, BIG);
    }
    c.restore();
    c.strokeStyle = 'rgba(0,0,0,0.55)';
    c.lineWidth = 0.6;
    c.strokeRect(x + 0.3, y + 0.3, w - 0.6, h - 0.6);
  }

  return {
    maxDpr: 3,
    fonts: [
      { family: 'KArchivo', file: 'archivo-latin-wght-normal.woff2', weight: '100 900' },
      { family: 'TP5Mono', file: 'ibm-plex-mono-latin-300-normal.woff2', weight: '300' },
    ],
    layout(k) {
      const { W, H, m } = k;
      cols = k.tall ? 4 : 8;
      rows = k.tall ? 8 : 4;
      cw = (W - 2 * m) / cols;
      ch = (H - 2 * m) / rows;
      ox = m;
      oy = m;
      G = k.layer();
      const r = mulberry32(17);
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < cols; i++) {
          // 格子の区画: どれも同じ版面を、区画に収まる大きさで(ときどき 90 度回す)
          const rot = r() < 0.25 ? 1 : 0;
          const fit = rot ? Math.min(ch / UW, cw / UH) : Math.min(cw / UW, ch / UH);
          drawBlock(k, G.c, { c0: i, r0: j, c1: i, r1: j, z: (fit * UW) / ((rot ? ch : cw) * 0.92), rot, u: 0.5, v: 0.5 });
        }
      if (!presets.length) {
        // はじめから、大きく切り取った区画を3つ置く(P9 のように、読む距離が飛ぶ所を作る)
        presets.push({ c0: 0, r0: 1, c1: Math.min(cols - 1, 2), r1: 2, z: 3.2, rot: 0, u: 0.32, v: 0.58 });
        presets.push({ c0: cols - 1, r0: Math.floor(rows * 0.45), c1: cols - 1, r1: Math.min(rows - 1, Math.floor(rows * 0.45) + 3), z: 2.4, rot: 1, u: 0.4, v: 0.12 });
        presets.push({ c0: 0, r0: rows - 2, c1: Math.min(cols - 1, 1), r1: rows - 1, z: 6, rot: 0, u: 0.18, v: 0.6 });
      }
    },
    render(k) {
      if (!G) return false;
      const c = k.ctx;
      c.fillStyle = PAPER;
      c.fillRect(0, 0, k.W, k.H);
      c.drawImage(G.cv, 0, 0, k.W, k.H);
      for (const b of presets) drawBlock(k, c, b);
      for (const b of blocks) drawBlock(k, c, b);
      for (const a of act.values()) drawBlock(k, c, a.blk);
      return false;
    },
    down(k, id, p) {
      const a = cellAt(p.x, p.y);
      const z = [1.8, 3, 5, 9][Math.floor(k.rnd() * 4)];
      act.set(id, { a, b: a, t0: p.t, blk: { c0: a[0], r0: a[1], c1: a[0], r1: a[1], z, rot: 0, u: 0.1 + 0.8 * k.rnd(), v: 0.08 + 0.85 * k.rnd() } });
    },
    move(_k, id, pts: Pt[]) {
      const s = act.get(id);
      if (!s) return;
      const p = pts[pts.length - 1];
      s.b = cellAt(p.x, p.y);
      const blk = s.blk;
      blk.c1 = s.b[0];
      blk.r1 = s.b[1];
      const w = (Math.abs(blk.c1 - blk.c0) + 1) * cw, h = (Math.abs(blk.r1 - blk.r0) + 1) * ch;
      blk.rot = h > w * 1.5 ? 1 : 0;
    },
    up(_k, id) {
      const s = act.get(id);
      if (!s) return;
      act.delete(id);
      blocks.push(s.blk);
      while (blocks.length > KEEP) blocks.shift();
    },
  };
}
