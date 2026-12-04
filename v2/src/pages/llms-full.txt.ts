import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { abs } from '../lib/seo-env';
import { DOMAINS } from '../content.config';
import { person } from '../data/seo/facts.mjs';

// llms-full.txt: 作品ごとの本文まで入れた版(AI が引用しやすいように、作品ごとに見出しを立てる)。
export const GET: APIRoute = async ({ site }) => {
  const works = (await getCollection('works', ({ data }) => !data.draft)).sort((a, b) => a.data.order - b.data.order);
  const blocks = works.map((w) => {
    const d = w.data;
    return [
      `## ${d.title}`,
      `URL: ${abs(site, `/works/${w.id}/`)}`,
      d.client ? `Client: ${d.client}` : '',
      d.year ? `Year: ${d.year}` : '',
      d.role.length ? `Role: ${d.role.join(' / ')}` : '',
      `Domain: ${d.domain.map((k) => DOMAINS[k]).join(' / ')}`,
      `Creator: ${person.nameJa} (${person.nameEn})`,
      d.summary ?? '',
      (w.body ?? '').trim(),
    ]
      .filter(Boolean)
      .join('\n');
  });
  const head = (await (await import('./llms.txt.ts')).GET({ site } as any)).text();
  return new Response(`${await head}\n---\n\n# 作品の詳細 / Work details\n\n${blocks.join('\n\n')}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
