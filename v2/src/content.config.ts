import { defineCollection, z } from 'astro:content';
import { worksLoader } from './data/wixWorksLoader';

// Works = 作品データ。正本は Wix の CMS(コレクション「作品」)。WIX_CLIENT_ID を付けてビルドすると、そこで「公開」した作品を読む。
// 付けないと、これまでどおり src/content/works/ の .md を読む(1ファイル=1作品)。src/data/wixWorksLoader.ts。
//
// タグは2軸:
//   domain … 領域(何を作ったか)。複数可。
//   stance … 立場(依頼仕事か、自主制作か)。
// 説明も2種類:
//   summary … 短文(60〜80字)。一覧と詳細の冒頭に出る。
//   本文    … 長文(300〜400字)。課題・判断・やったこと・結果。
export const DOMAINS = {
  branding: 'Branding',
  graphic: 'Graphic',
  photography: 'Photography',
  movie: 'Movie',
  '3d': '3D',
  'uiux-web': 'UIUX・Web',
  sculpture: '立体',
} as const;

export const STANCES = {
  client: 'Client work',
  original: 'Original work',
} as const;

const domainKeys = Object.keys(DOMAINS) as [keyof typeof DOMAINS, ...(keyof typeof DOMAINS)[]];

const works = defineCollection({
  loader: worksLoader(),
  schema: z.object({
    title: z.string(),
    // 一覧や詳細の冒頭に出す短い説明。本人の言葉があるものだけ入れる。
    summary: z.string().default(''),
    client: z.string().optional(),
    role: z.array(z.string()).default([]),
    year: z.number().optional(),
    domain: z.array(z.enum(domainKeys)).min(1),
    stance: z.enum(['client', 'original']).default('client'),
    // 画像。public/img/wall/ の通し番号(001〜142)。先頭がカバーになる。
    images: z.array(z.number().int().min(1).max(142)).default([]),
    // 画像がないときの色。
    accent: z.string().default('#2a2927'),
    // 番号の無い画像(Wix の CMS にだけある画像)の URL。
    imageUrls: z.array(z.string()).default([]),
    // 外部の関連リンク(プレスリリース等)。詳細ページの末尾に出す。
    url: z.string().url().optional(),
    // 動画(YouTube など)。
    video: z.string().url().optional(),
    // トップに出すか。
    featured: z.boolean().default(true),
    // 表示順(小さいほど先頭)。
    order: z.number().default(999),
    // true の間は、タグや文面が未確認の仮データであることを示す。
    provisional: z.boolean().default(false),
    draft: z.boolean().default(false),
  }),
});

export const collections = { works };
