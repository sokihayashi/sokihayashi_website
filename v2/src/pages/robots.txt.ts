import type { APIRoute } from 'astro';
import { abs, isProd } from '../lib/seo-env';

// 方針: 検索エンジンも AI の検索・学習のクローラーも、すべて受け入れる(LLMO)。試作(/lab/)だけ除く。
// AI に学習させたくない時は、下の AI_TRAINING を false にする(検索・引用用のクローラーは残る)。
const AI_TRAINING = true;
const aiSearch = ['OAI-SearchBot', 'ChatGPT-User', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Perplexity-User'];
const aiTraining = ['GPTBot', 'ClaudeBot', 'Google-Extended', 'Applebot-Extended', 'CCBot', 'meta-externalagent'];

export const GET: APIRoute = ({ site }) => {
  if (!isProd(site)) {
    return new Response('# 確認用の公開先。検索に出さない。\nUser-agent: *\nDisallow: /\n', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }
  const lines = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /lab/',
    '',
    '# AI search / answer engines',
    ...aiSearch.flatMap((ua) => [`User-agent: ${ua}`, 'Allow: /', 'Disallow: /lab/', '']),
    '# AI training',
    ...aiTraining.flatMap((ua) => [`User-agent: ${ua}`, AI_TRAINING ? 'Allow: /' : 'Disallow: /', ...(AI_TRAINING ? ['Disallow: /lab/'] : []), '']),
    `Sitemap: ${abs(site, '/sitemap.xml')}`,
    '',
  ];
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
