# SEO / LLMO の仕組み(2026-12-04)

関連: `web-knowhow-from-syg.md`(syg.co.jp の改修で得たノウハウ。AI ごとの読み方・検証の手順・和文ラベルの字詰め)、和文ラベルの字詰めツール `v2/tools/jp-optical-kern.js`。

いまの Wix と、次の新サイト(v2、Astro + Cloudflare Pages)で同じ事実を使う。

## 正本は1か所

`v2/src/data/seo/facts.mjs`

- 名前・表記ゆれ・肩書き・学歴・所属・領域・SNS・主な仕事・旧 URL の転送表。
- 書いてよいのは、本人が公開している事実だけ(出典はいまの Wix の Profile)。
- 直したら `node v2/scripts/seo-gen.mjs` を実行する。`public/_redirects` と、このフォルダの `wix-jsonld-*.json` が作り直される。

## 新サイト(v2)で出るもの

| もの | 場所 | 中身 |
|---|---|---|
| 題・説明・OGP・canonical | `Base.astro` | ページごとの `title` / `description` / `kind` から |
| JSON-LD | `Base.astro` → `facts.mjs` の `pageGraph` | WebSite・Person・ProfessionalService を全ページに。About は ProfilePage、Works は CollectionPage + ItemList、作品は CreativeWork、パンくず |
| `/sitemap.xml` | `src/pages/sitemap.xml.ts` | トップ・Works・About・Contact・全作品。作品の画像も添える。/lab/ と 404 は入れない |
| `/robots.txt` | `src/pages/robots.txt.ts` | 検索と AI のクローラーをすべて受け入れる。/lab/ だけ除く。AI の学習を断る時は `AI_TRAINING = false` |
| `/llms.txt`・`/llms-full.txt` | `src/pages/llms*.txt.ts` | AI 向けの要約(llmstxt.org の形)。作品は .md から自動 |
| `/_redirects` | `public/_redirects`(生成物) | 旧 Wix の URL(/blank-1 など)→ 新しい URL へ 301 |
| noindex | `Base.astro` | 本番ドメイン以外でのビルド(GitHub Pages の確認用)と /lab/ は自動で noindex |
| 見えない h1 | `Base.astro` の `srH1` | 見出しの無いページ(Works・Contact・404)に読み上げ・検索用の h1 |

本番のビルド: `SITE_URL=https://www.soki-hayashi.com BASE_PATH=/ npm run build`
(この2つが無いと、確認用として全体が noindex になる)

### ヒーローの試作をトップに上げるとき

`/lab/` は自動で noindex。トップ(`/`)に移すときは、移した先の頁で `<Base kind="home">` を使う。

## いまの Wix で入れたもの / 本人が画面でやること

API で入れたもの(2026-12-04):
- 各ページの題・説明の見直し、JSON-LD(このフォルダの `wix-jsonld-*.json` と同じもの)。詳細は Claude のプロジェクトの記録 `claude/seo-llmo-2026-12-04.md`。

Wix の画面でしかできないもの(本人):
1. 画像の alt(プロフィール写真がファイル名のまま。トップの作品画像 約140枚が空)
2. ページの URL(/blank-1 → /works など)。Wix は変えると旧 URL から自動で転送する
3. 多言語(7言語)の扱い。翻訳が部分的なので、出さない言語は非公開に
4. メニューに Works を入れる

## 切り替えの日にやること

1. Cloudflare Pages に本番のビルド(上の2つの環境変数)を出す
2. ドメインを向ける
3. Google Search Console: 新しい `sitemap.xml` を送信。旧 URL が 301 で飛ぶか確認(/blank-1・/blank-2・/blank-3・/works/7つの…)
4. Bing Webmaster Tools に同じ sitemap(ChatGPT の検索は Bing の索引も使う)
5. リッチリザルト テスト(https://search.google.com/test/rich-results)で JSON-LD を確認
6. 各 AI に「林宋其は誰か」を聞いて、答えのずれを見る(数週間後)

## 定期的にやること

- 作品を足したら、.md に `summary`(本人の一文)と `client`・`year` を入れる。これが AI に引用される元になる
- 外のページ(取材記事、Artoone、赫赫、所属先の紹介)から公式サイトへリンクをもらう。名前で検索した時の強さは、ここで一番伸びる
