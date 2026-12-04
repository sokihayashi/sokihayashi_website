import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { abs } from '../lib/seo-env';
import { wallSrc } from '../data/wall';

// 試作(/lab/)と 404 は入れない。作品の頁には先頭の画像を添える(画像検索向け)。
export const GET: APIRoute = async ({ site }) => {
  const works = (await getCollection('works', ({ data }) => !data.draft)).sort((a, b) => a.data.order - b.data.order);
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const urls: { loc: string; img?: { src: string; title: string }[] }[] = [
    { loc: abs(site, '/') },
    { loc: abs(site, '/works/') },
    { loc: abs(site, '/about/') },
    { loc: abs(site, '/contact/') },
    ...works.map((w) => ({
      loc: abs(site, `/works/${w.id}/`),
      img: w.data.images.slice(0, 5).map((n) => ({ src: new URL(wallSrc(n, 1500), site).href, title: w.data.title })),
    })),
  ];
  const body = urls
    .map(
      (u) =>
        `  <url><loc>${esc(u.loc)}</loc>${(u.img ?? [])
          .map((i) => `<image:image><image:loc>${esc(i.src)}</image:loc><image:title>${esc(i.title)}</image:title></image:image>`)
          .join('')}</url>`,
    )
    .join('\n');
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${body}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml; charset=utf-8' } },
  );
};
