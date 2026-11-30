// ヒーロー(/lab/morph-3d/)に、P1〜P9 の字の層をのせるための入り口。?type=p1〜p9 を付けた時だけ読み込まれる。
// 字の層は、画面に出さない紙(canvas)に描き、ヒーローがそれを絵として受け取る。指は、ヒーローの指をそのまま渡す。
import { createLayer, type Poster, type PosterLayer } from './typeKit';

const MAKERS: Record<number, () => Promise<() => Poster>> = {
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

export async function mountTypeHero(n: number, base: string): Promise<PosterLayer | null> {
  const get = MAKERS[n];
  if (!get) return null;
  const make = await get();
  return createLayer(document.createElement('canvas'), base, make, { showType: true });
}

export type { PosterLayer };
