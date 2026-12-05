// 作品データを Wix の CMS(コレクション「作品」= Projects)から読む Astro のローダー。2026-12-04。
//
// 方針(本人): 作品データの正本は Wix の CMS。Wix の管理画面で入力・公開したものが、ビルド時に新サイトへ入る。
// - 読むのは「公開」にした項目だけ(訪問者トークンで読むので、下書きは返ってこない)。
// - 環境変数 WIX_CLIENT_ID が無い時、または Wix に届かない時は、これまでの Markdown(src/content/works/)を使う。
// - 画像は、CMS の「新サイトの画像番号」(wallNumbers)があれば public/img/wall/ の番号に戻す(軽い webp を使うため)。
//   番号が無い画像は Wix の画像 URL のまま(imageUrls)。
//
// WIX_CLIENT_ID は秘密ではない(訪問者として読むだけの公開 ID)。Wix の「Headless 設定」のクライアント
// 「soki-hayashi.com 新サイト(ビルド時の読み込み)」の ID。
import type { Loader } from 'astro/loaders';
import { glob } from 'astro/loaders';
import { readFileSync } from 'node:fs';

const DOMAIN_KEYS: Record<string, string> = {
  Branding: 'branding',
  Graphic: 'graphic',
  Photography: 'photography',
  Movie: 'movie',
  '3D': '3d',
  'UIUX・Web': 'uiux-web',
  立体: 'sculpture',
};

const API = 'https://www.wixapis.com';

// wix:image://v1/<id>/<name>#... → https://static.wixstatic.com/media/<id>
export function wixImageUrl(uri: string): string {
  const m = /^wix:image:\/\/v1\/([^/#]+)/.exec(uri ?? '');
  return m ? `https://static.wixstatic.com/media/${m[1]}` : uri;
}

const stripHtml = (html: string) => html.replace(/<[^>]+>/g, '\n').replace(/\n{2,}/g, '\n\n').trim();

async function fetchPublishedWorks(clientId: string) {
  const tok = await fetch(`${API}/oauth2/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ clientId, grantType: 'anonymous' }),
  }).then((r) => r.json());
  if (!tok.access_token) throw new Error('visitor token failed');
  const items: any[] = [];
  for (let offset = 0; offset < 1000; offset += 100) {
    const r = await fetch(`${API}/wix-data/v2/items/query`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: tok.access_token },
      body: JSON.stringify({ dataCollectionId: 'Projects', query: { paging: { limit: 100, offset } } }),
    }).then((x) => x.json());
    const batch = r.dataItems ?? [];
    items.push(...batch);
    if (batch.length < 100) break;
  }
  return items.map((i) => i.data);
}

export function worksLoader(): Loader {
  const md = glob({ pattern: '**/*.md', base: './src/content/works' });
  return {
    name: 'wix-works',
    async load(ctx) {
      const clientId = process.env.WIX_CLIENT_ID;
      if (!clientId) {
        ctx.logger.info('WIX_CLIENT_ID なし: Markdown の作品データを使う');
        return md.load(ctx);
      }
      let rows: any[];
      try {
        // 確かめ用: WIX_WORKS_JSON に CMS と同じ形の JSON ファイルを渡すと、通信せずにそれを読む
        rows = process.env.WIX_WORKS_JSON
          ? JSON.parse(readFileSync(process.env.WIX_WORKS_JSON, 'utf8'))
          : await fetchPublishedWorks(clientId);
      } catch (e) {
        ctx.logger.warn(`Wix の CMS に届かない(${String(e)}): Markdown の作品データを使う`);
        return md.load(ctx);
      }
      if (!rows.length) {
        ctx.logger.warn('Wix の CMS に公開済みの作品が 0 件: Markdown の作品データを使う');
        return md.load(ctx);
      }
      ctx.store.clear();
      for (const d of rows) {
        const id = String(d.slug || d._id);
        const nums = String(d.wallNumbers ?? '')
          .split(',')
          .map((s: string) => parseInt(s, 10))
          .filter((n: number) => n >= 1 && n <= 142);
        const html = typeof d.body === 'string' ? d.body : '';
        let data;
        try {
          data = await ctx.parseData({
          id,
          data: {
            title: d.title,
            summary: d.summary ?? '',
            client: d.client || undefined,
            role: d.role ?? [],
            year: typeof d.year === 'number' ? d.year : undefined,
            domain: (d.domain ?? []).map((x: string) => DOMAIN_KEYS[x] ?? x),
            stance: d.stance === 'original' ? 'original' : 'client',
            images: nums,
            imageUrls: nums.length ? [] : (d.images ?? []).map((g: any) => wixImageUrl(g.src)),
            url: d.url || undefined,
            video: d.video || undefined,
            featured: !!d.featured,
            order: typeof d.order === 'number' ? d.order : 999,
            provisional: !!d.provisional,
            draft: false,
          },
        });
        } catch (e) {
          // 必須の項目(作品名・領域)が欠けている作品は飛ばす。サイト全体のビルドは止めない。
          ctx.logger.warn(`「${d.title}」は項目が足りないので出さない: ${String(e).split('\n')[0]}`);
          continue;
        }
        ctx.store.set({ id, data, body: stripHtml(html), rendered: { html } });
      }
      ctx.logger.info(`Wix の CMS から作品 ${rows.length} 件`);
    },
  };
}
