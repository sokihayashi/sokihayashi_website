import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { abs } from '../lib/seo-env';
import { DOMAINS } from '../content.config';
import { person, studio, highlights } from '../data/seo/facts.mjs';

// llms.txt(https://llmstxt.org/ の形)。AI が「林 宋其とは誰か」を1枚で読める要約。
// 中身は facts.mjs と works の .md から作る。説明文の無い作品は、名前と領域だけ。
export const GET: APIRoute = async ({ site }) => {
  const works = (await getCollection('works', ({ data }) => !data.draft)).sort((a, b) => a.data.order - b.data.order);
  const line = (w: (typeof works)[number]) => {
    const d = w.data;
    const meta = [d.client, d.year, d.domain.map((k) => DOMAINS[k]).join(' / ')].filter(Boolean).join(' · ');
    return `- [${d.title}](${abs(site, `/works/${w.id}/`)}): ${d.summary ? `${d.summary} ` : ''}(${meta})`;
  };
  const text = `# ${person.nameJa} (${person.nameEn}) — ${studio.name}

> ${person.oneLineJa} ${person.oneLineEn}

## 人物 / Person
- 名前: ${person.nameJa}(${person.nameEn})。表記ゆれ: ${person.alternateNames.join('、')}
- 肩書き: ${person.jobTitle.join(' / ')}(${person.jobTitleEn})
- 生まれ: ${person.birthYear}年、${person.birthPlace}
- 拠点: 東京
- 学歴: ${person.education.map((e) => `${e.name} ${e.status}`).join('、')}
- 受賞: ${person.awards.map((a) => a.name).join('、')}
- 主宰・所属: ${person.affiliations.map((a) => `${a.name}(${a.note ?? a.role})`).join('、')}
- 領域: ${person.knowsAbout.slice(0, 15).join('、')}
- 依頼できること: ${studio.services.join('、')}
- 連絡: ${person.email} / ${abs(site, '/contact/')}
- SNS: ${person.sameAs.join(' , ')}

## 主な仕事 / Selected work
${highlights.map((h) => `- ${h.title} — ${h.client}: ${h.desc}`).join('\n')}

## ページ / Pages
- [Works](${abs(site, '/works/')}): 制作実績の一覧
- [About](${abs(site, '/about/')}): プロフィール
- [Contact](${abs(site, '/contact/')}): お問い合わせ

## 作品 / Works
${works.map(line).join('\n')}
`;
  return new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
