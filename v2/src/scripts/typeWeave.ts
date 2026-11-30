// 字の層(ヒーローの ?type=mix): 大きく細い字を数字ぶんだけ置く紙。平らに重ねるのではなく、ヒーローの側で、絵と編み合わせて刷る
// (字が絵の手前を通る所と、奥を通る所がある。結び目の図と同じで、下を通る方が、上を通る方の手前で切れる)。本人が「ダメじゃない」とした 10c・11c の関係。
// 字は、本人の文から抜き出した断片(和文)か、英文の1語。縦に、左右へ振りながら置く。小さな情報や日付は置かない。
import { INK, PAPER, type Poster } from './typeKit';

export function makeWeave(glyphs: string[], jp: boolean): Poster {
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
      if (!k.showType) return false;
      const n = glyphs.length;
      const cell = k.tall ? H / n : W / n; // 縦長では縦に、横長では横に並べる
      const size = Math.min(cell * (jp ? 0.98 : 1.18), (k.tall ? W : H) * 0.62);
      c.font = jp ? `200 ${size}px KNotoJP, serif` : `400 ${size}px KCaslon, serif`;
      c.fillStyle = INK;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      glyphs.forEach((g, i) => {
        const along = cell * (i + 0.5), across = (k.tall ? W : H) * (0.5 + (i % 2 ? 0.17 : -0.17) * (n > 1 ? 1 : 0));
        c.fillText(g, k.tall ? across : along, k.tall ? along : across);
      });
      c.textAlign = 'start';
      c.textBaseline = 'alphabetic';
      return false;
    },
  };
}
