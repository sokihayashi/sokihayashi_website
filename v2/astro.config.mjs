import { defineConfig } from 'astro/config';

// 公開先ごとに URL が変わるので、環境変数で切り替えられるようにしてある。
//
//   何も指定しない … GitHub Pages(確認用)
//     https://sokihayashi.github.io/sokihayashi_website/
//
//   Cloudflare Pages / 独自ドメイン … ビルド時に次の2つを指定する
//     SITE_URL=https://www.soki-hayashi.com
//     BASE_PATH=/
// 軽量化(2026-11-30): ヒーロー(src/scripts/morph.ts)のシェーダーの文字列から、コメント・字下げ・空行を ビルドの時に抜く。
// ソースのコメントは そのまま残る。シェーダーの中身(式)は 1文字も変わらない(行の区切りは残すので、#ifdef なども そのまま)。
// morph の束が 約3割 小さくなる。STRIP_GLSL=0 で止められる(シェーダーの誤りの行番号を ソースと合わせたい時)。
const stripGlsl = () => ({
  name: 'strip-glsl-comments',
  enforce: 'pre',
  transform(code, id) {
    if (process.env.STRIP_GLSL === '0' || !/\/src\/scripts\/morph\.ts$/.test(id.split('?')[0])) return null;
    const out = code.replace(/`#version 300 es[\s\S]*?`/g, (lit) =>
      lit
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .split('\n')
        .map((l) => l.replace(/\/\/.*$/, '').trim())
        .filter((l) => l)
        .join('\n'),
    );
    return { code: out, map: null };
  },
});

export default defineConfig({
  site: process.env.SITE_URL ?? 'https://sokihayashi.github.io',
  base: process.env.BASE_PATH ?? '/sokihayashi_website',
  vite: { plugins: [stripGlsl()] },
});
