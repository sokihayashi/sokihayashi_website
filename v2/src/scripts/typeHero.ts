// ヒーロー(/lab/morph-3d/)に、P1〜P9 の字の層をのせるための入り口。?type=p1〜p9 か ?type=weave を付けた時だけ読み込まれる。
// (2026-11-30: ここの「混ぜる版」は ?type=mix から ?type=weave へ名前を移した。?type=mix は、紙を重ねない版 = typeForm.ts + morph.ts の TYPE_FORM)
// 字の層は、画面に出さない紙(canvas)に描き、ヒーローがそれを絵として受け取る。指は、ヒーローの指をそのまま渡す。
import { createLayer, type Poster, type PosterLayer } from './typeKit';

type Maker = (words?: string[]) => Poster;
const MAKERS: Record<number, () => Promise<Maker>> = {
  1: () => import('./typeP1').then((m) => m.makeP1),
  2: () => import('./typeP2').then((m) => m.makeP2),
  3: () => import('./typeP3').then((m) => m.makeP3),
  4: () => import('./typeP4').then((m) => m.makeP4),
  5: () => import('./typeP5').then((m) => m.makeP5),
  6: () => import('./typeP6').then((m) => m.makeP6),
  7: () => import('./typeP7').then((m) => m.makeP7),
  8: () => import('./typeP8').then((m) => m.makeP8),
  9: () => import('./typeP9').then((m) => m.makeP9),
};

// ?type=weave(以前の ?type=mix): 場面(表現)ごとに、字の入れ方を替える。並びは、ヒーローの表現の順:
// 線・林 / しずく / 砂・クラドニ / 焼けた紙 / 針 / 植物 / 機材 / 4次元 / 管 / 銀河 / 網 / クライン
// 2026-11-30 本人「結局背景にあるだけっていうのが多い」「和文とも混ぜてほしいし、文字がないものも作って欲しい」:
//   平らに重ねる紙(P1〜P9)をやめ、字は「絵と編み合わせる大きく細い字」(typeWeave)か、「管に刷る字」(morph.ts)か、「なし」だけにした。
//   null = 字なし。管は、字を管そのものに刷るので、紙は出さない。和文は、本人の随筆の一文をそのまま(2026-11-30 本人「使う文章もあなたに渡してあるはずです」: 3〜5字に切った断片をやめた)。英文は、本人の英文
const SCENES: ({ g: string; jp: boolean } | null)[] = [
  null, // 線・林: 絵が、もう筆文字「林」を描いている
  null, // 和文は外した(2026-11-30 本人「新しく出してくれた和文は全て没」: 絡みがない・リファレンスを参考にできていない・指定した語や文でない)
  null, // 和文は外した(2026-11-30 本人「新しく出してくれた和文は全て没」: 絡みがない・リファレンスを参考にできていない・指定した語や文でない)
  null, // 和文は外した(2026-11-30 本人「新しく出してくれた和文は全て没」: 絡みがない・リファレンスを参考にできていない・指定した語や文でない)
  null, // 針
  null, // 和文は外した(2026-11-30 本人「新しく出してくれた和文は全て没」: 絡みがない・リファレンスを参考にできていない・指定した語や文でない)
  null, // 機材(スキャンの荒れをどう見せるかが決まってから)
  { g: 'EVERY/STRUCTURE/THE POSSIBILITY/OF ANOTHER/ORDER', jp: false },
  null, // 管(管に刷る)
  null, // 銀河
  null, // 和文は外した(2026-11-30 本人「新しく出してくれた和文は全て没」: 絡みがない・リファレンスを参考にできていない・指定した語や文でない)
  null, // 和文は外した(2026-11-30 本人「新しく出してくれた和文は全て没」: 絡みがない・リファレンスを参考にできていない・指定した語や文でない)
];

export type TypeHero = { layer: PosterLayer; scene: ((scene: number) => () => Poster) | null; weave: boolean };

export async function mountTypeHero(n: number, base: string): Promise<TypeHero | null> {
  if (n === 10) {
    const { makeWeave } = await import('./typeWeave');
    const blank = (): Poster => ({ fonts: [], layout() {}, render(k) { k.ctx.fillStyle = '#f4f1ea'; k.ctx.fillRect(0, 0, k.W, k.H); return false; } });
    const scene = (s: number) => () => {
      const e = SCENES[((s % SCENES.length) + SCENES.length) % SCENES.length];
      return e ? makeWeave(e.g, e.jp) : blank();
    };
    return { layer: createLayer(document.createElement('canvas'), base, scene(0), { showType: true, fonts: makeWeave('', true).fonts }), scene, weave: true };
  }
  const get = MAKERS[n];
  if (!get) return null;
  const make = await get();
  return { layer: createLayer(document.createElement('canvas'), base, () => make(), { showType: true }), scene: null, weave: false };
}

export type { PosterLayer };
