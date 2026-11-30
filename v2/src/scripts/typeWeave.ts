// 字の層(ヒーローの ?type=mix): 大きく細い字を数字ぶんだけ置く紙。平らに重ねるのではなく、ヒーローの側で、絵と編み合わせて刷る
// (字が絵の手前を通る所と、奥を通る所がある。結び目の図と同じで、下を通る方が、上を通る方の手前で切れる)。本人が「ダメじゃない」とした 10c・11c の関係。
// 字は、本人の文そのもの(和文は随筆の一文、英文は本人の英文)。小さな情報や日付は置かない。
import { INK, PAPER, fitSize, type Poster } from './typeKit';

// text: 和文は本人の文そのまま(縦組み。右の行から左へ)。英文は「/」で行を分け、1行ずつ幅いっぱいに組む
export function makeWeave(text: string, jp: boolean): Poster {
  return {
    fonts: [
      { family: 'KNotoJP', file: 'noto-serif-jp-subset-200-normal.woff2', weight: '200' },
      { family: 'KCaslon', file: 'libre-caslon-display-latin-400-normal.woff2' },
    ],
    layout() {},
    render(k) {
      const c = k.ctx, { W, H } = k;
      c.fillStyle = PAPER;
      c.fillRect(0, 0, W, H);
      if (!k.showType || !text) return false;
      c.fillStyle = INK;
      if (jp) {
        // 縦組み: 行の数を変えてみて、字がいちばん大きくなる組み方を選ぶ
        const ch = [...text], n = ch.length;
        let cols = 1, size = 0;
        for (let q = 1; q <= 8; q++) {
          const s = Math.min((W * 0.94) / (q * 1.14), (H * 0.97) / Math.ceil(n / q));
          if (s > size) { size = s; cols = q; }
        }
        const rows = Math.ceil(n / cols), pitch = size * 1.14;
        const x0 = W / 2 + ((cols - 1) * pitch) / 2, y0 = (H - rows * size) / 2;
        c.font = `200 ${size}px KNotoJP, serif`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        ch.forEach((g, i) => {
          const col = Math.floor(i / rows), row = i - col * rows;
          const pun = g === '、' || g === '。'; // 縦組みの句読点は、升の右上
          c.fillText(g, x0 - col * pitch + (pun ? size * 0.6 : 0), y0 + (row + 0.5) * size - (pun ? size * 0.55 : 0));
        });
      } else {
        const lines = text.split('/');
        const sizes = lines.map((t) => Math.min(fitSize(c, (px) => `400 ${px}px KCaslon, serif`, t, W * 0.92), (H * 0.95) / lines.length / 0.9));
        const total = sizes.reduce((a, s) => a + s * 0.9, 0);
        let y = (H - total) / 2;
        c.textAlign = 'center';
        c.textBaseline = 'alphabetic';
        lines.forEach((t, i) => {
          c.font = `400 ${sizes[i]}px KCaslon, serif`;
          y += sizes[i] * 0.9;
          c.fillText(t, W / 2, y - sizes[i] * 0.12);
        });
      }
      c.textAlign = 'start';
      c.textBaseline = 'alphabetic';
      return false;
    },
  };
}
