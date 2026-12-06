// SEO の書き出し(2026-12-04)。facts.mjs から次を作る。
//   public/_redirects                … 旧 Wix の URL → 新サイト(Cloudflare Pages が読む。ドメイン切り替え後に効く)
//   ../docs/seo/wix-jsonld-*.json    … いまの Wix の各ページに貼る JSON-LD(Wix の SEO 設定の「構造化データ」)
// 使い方: node scripts/seo-gen.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { legacyRedirects, pageGraph, PROD_ORIGIN } from '../src/data/seo/facts.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const enc = (p) => p.split('/').map((s) => (s === '*' ? s : encodeURIComponent(s))).join('/');

const redirects = [
  '# 旧 Wix の URL → 新サイト(scripts/seo-gen.mjs が facts.mjs から作る。手で直さない)',
  ...legacyRedirects.map(([from, to]) => `${enc(from)} ${to} 301`),
  '',
].join('\n');
fs.writeFileSync(path.join(here, '../public/_redirects'), redirects);

const outDir = path.join(here, '../../docs/seo');
fs.mkdirSync(outDir, { recursive: true });
const O = PROD_ORIGIN;
const wix = {
  home: pageGraph({ url: `${O}/`, title: 'Soki Hayashi Designworks', kind: 'home' }),
  works: pageGraph({ url: `${O}/blank-1`, title: 'Works', kind: 'page', crumbs: [['Home', `${O}/`], ['Works', `${O}/blank-1`]] }),
  profile: pageGraph({ url: `${O}/blank-2`, title: 'Profile', kind: 'profile', crumbs: [['Home', `${O}/`], ['Profile', `${O}/blank-2`]] }),
  contact: pageGraph({ url: `${O}/blank-3`, title: 'Contact', kind: 'contact', crumbs: [['Home', `${O}/`], ['Contact', `${O}/blank-3`]] }),
};
// Wix の版は、新サイトにしか無いもの(logo.svg / og.jpg)を外す
for (const g of Object.values(wix)) {
  for (const n of g['@graph']) if (n['@type'] === 'ProfessionalService') { delete n.logo; delete n.image; }
}
for (const [k, v] of Object.entries(wix)) fs.writeFileSync(path.join(outDir, `wix-jsonld-${k}.json`), JSON.stringify(v, null, 2) + '\n');
console.log('wrote public/_redirects and docs/seo/wix-jsonld-*.json');
