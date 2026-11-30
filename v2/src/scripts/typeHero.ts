// ヒーロー(/lab/morph-3d/)に、P1〜P9 の字の層をのせるための入り口。?type=p1〜p9 か ?type=mix を付けた時だけ読み込まれる。
// 字の層は、画面に出さない紙(canvas)に描き、ヒーローがそれを絵として受け取る。指は、ヒーローの指をそのまま渡す。
import { createLayer, type FontSpec, type Poster, type PosterLayer } from './typeKit';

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

// ?type=mix: 場面(表現)ごとに、その絵に合う規則と、別の語を使う(2026-11-30 本人「ページごとのグラフィックに合わせるつもりだった」「文字も共通じゃない」)。
// 並びは、ヒーローの表現の順: 線・林 / しずく / 砂・クラドニ / 焼けた紙 / 針 / 植物 / 機材 / 4次元 / 管 / 銀河 / 網 / クライン
//   線・林 P4(指の線と字が同じ細線を取り合う) / しずく P7(透明な液体) / 砂・クラドニ P5(音の波形) / 焼けた紙 P3(ぼけた墨 = 焦げ)
//   針 P1(1字ずつ別の形) / 植物 P8(有機的な余白の輪郭) / 機材 P9(同じ情報をちがう倍率で) / 4次元 P6(透明体 = 二つ目の窓)
//   管 P2(太い黒い帯) / 銀河 P1(星ごとにちがう字) / 網 P8(円の内周を回る字) / クライン P9(自己相似の倍率)
// 0 = 平らな紙は出さない。管は、字を管そのものに刷る(本人が「ダメじゃない」とした 11a。morph.ts の uTubeTy)
export const MIX = [4, 7, 5, 3, 1, 8, 9, 6, 0, 1, 8, 9];
// 語は仮: 本人の英文(EVERY OBJECT THE POSSIBILITY OF ANOTHER OBJECT …)から、短い語を除いて順に並べたもの。場面ごとに、3語ずつずらして使う
const WORDS = ['EVERY', 'STRUCTURE', 'POSSIBILITY', 'ANOTHER', 'ORDER', 'WHAT', 'PERCEIVE', 'NECESSARY', 'NOTHING', 'MORE', 'THAN', 'ARRANGEMENT', 'OBJECT'];
const wordsFor = (scene: number) => WORDS.map((_, i) => WORDS[(i + scene * 3) % WORDS.length]);

export type TypeHero = { layer: PosterLayer; scene: ((scene: number) => () => Poster) | null };

export async function mountTypeHero(n: number, base: string): Promise<TypeHero | null> {
  if (n === 10) {
    // 混ぜる版: 9つの規則をすべて読み込み、書体も先にそろえておく(場面が替わった瞬間に組めるように)
    const mk: Record<number, Maker> = {};
    await Promise.all(Object.keys(MAKERS).map(async (key) => { mk[+key] = await MAKERS[+key](); }));
    const fonts: FontSpec[] = [];
    for (const key of Object.keys(mk)) fonts.push(...mk[+key]().fonts);
    const blank: Maker = () => ({ fonts: [], layout() {}, render(k) { k.ctx.fillStyle = '#f4f1ea'; k.ctx.fillRect(0, 0, k.W, k.H); return false; } });
  mk[0] = blank;
  const scene = (s: number) => () => mk[MIX[((s % MIX.length) + MIX.length) % MIX.length]](wordsFor(s));
    return { layer: createLayer(document.createElement('canvas'), base, scene(0), { showType: true, fonts }), scene };
  }
  const get = MAKERS[n];
  if (!get) return null;
  const make = await get();
  return { layer: createLayer(document.createElement('canvas'), base, () => make(), { showType: true }), scene: null };
}

export type { PosterLayer };
