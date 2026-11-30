import { defineConfig } from 'astro/config';

// 公開先ごとに URL が変わるので、環境変数で切り替えられるようにしてある。
//
//   何も指定しない … GitHub Pages(確認用)
//     https://sokihayashi.github.io/sokihayashi_website/
//
//   Cloudflare Pages / 独自ドメイン … ビルド時に次の2つを指定する
//     SITE_URL=https://www.soki-hayashi.com
//     BASE_PATH=/
// 軽量化(2026-11-30): ヒーロー(src/scripts/morphShaders.ts。もとは morph.ts)のシェーダーの文字列から、コメント・字下げ・空行を ビルドの時に抜く。
// ソースのコメントは そのまま残る。シェーダーの中身(式)は 1文字も変わらない(行の区切りは残すので、#ifdef なども そのまま)。
// morph の束が 約3割 小さくなる。STRIP_GLSL=0 で止められる(シェーダーの誤りの行番号を ソースと合わせたい時)。
const stripGlsl = () => ({
  name: 'strip-glsl-comments',
  enforce: 'pre',
  transform(code, id) {
    if (process.env.STRIP_GLSL === '0' || !/\/src\/scripts\/morph(Shaders)?\.ts$/.test(id.split('?')[0])) return null;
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

// 軽量化(2026-11-30): ヒーローの試作の頁(/lab/morph-3d/)の HTML の head に、ヒーローの JS(morph.*.js)の modulepreload を入れる。
// 前は、入口の小さい JS を読んでから はじめて morph.*.js を取りに行っていた(往復 1回ぶん 遅い)。ビルドの後で、できた HTML を書き足すだけ。
const preloadHero = () => ({
  name: 'preload-hero-module',
  hooks: {
    'astro:build:done': async ({ dir }) => {
      const fs = await import('node:fs');
      const path = await import('node:path');
      const { fileURLToPath } = await import('node:url');
      const root = fileURLToPath(dir);
      for (const page of ['lab/morph-3d/index.html']) {
        const f = path.join(root, page);
        if (!fs.existsSync(f)) continue;
        let html = fs.readFileSync(f, 'utf8');
        const adds = new Set();
        for (const m of html.matchAll(/<script type="module" src="([^"]*\/_astro\/)([^"]+\.js)"/g)) {
          const js = fs.readFileSync(path.join(root, '_astro', m[2]), 'utf8');
          for (const im of js.matchAll(/(?:from|import)\s*"\.\/(morph\.[^"]+\.js)"/g)) adds.add(m[1] + im[1]);
        }
        if (!adds.size || html.includes('rel="modulepreload"')) continue;
        html = html.replace('</head>', [...adds].map((h) => `<link rel="modulepreload" href="${h}">`).join('') + '</head>');
        fs.writeFileSync(f, html);
      }
    },
  },
});

export default defineConfig({
  site: process.env.SITE_URL ?? 'https://sokihayashi.github.io',
  base: process.env.BASE_PATH ?? '/sokihayashi_website',
  vite: { plugins: [stripGlsl()] },
  integrations: [preloadHero()],
});
