// SEO / LLMO の「事実の正本」。2026-12-04 作成。
//
// 検索エンジンと AI(ChatGPT・Gemini・Perplexity など)に渡す本人の情報は、すべてここから作る。
//   - 新サイト: Base.astro の JSON-LD、/llms.txt、/llms-full.txt、/sitemap.xml、/robots.txt
//   - いまの Wix: `node scripts/seo-wix-jsonld.mjs` で、Wix の各ページに貼る JSON-LD を書き出す
// 書いてよいのは、本人が公開している事実だけ(いまの Wix の Profile の文面が出典)。
// 推測・誇張・まだ公開していない実績は入れない。直すときは、ここ1か所を直す。

export const PROD_ORIGIN = 'https://www.soki-hayashi.com';

export const person = {
  nameJa: '林 宋其',
  nameEn: 'Soki Hayashi',
  // 検索でよく打たれる表記ゆれ。JSON-LD の alternateName と llms.txt に入れる。
  alternateNames: ['林宋其', 'はやし そうき', 'Hayashi Soki'],
  // 本人の言う肩書き。いまの Wix の Velo(src/pages/masterPage.js)の Person とそろえてある。
  jobTitle: ['デザイナー', 'クリエイティブディレクター'],
  jobTitleEn: 'Designer / Creative Director',
  // 何をする人か(1行)。メタディスクリプションの既定値と llms.txt の要約に使う。
  oneLineJa:
    '東京を拠点に、ブランディング、グラフィック、写真、映像、3D、UI/UX、立体までを一人で横断するデザイナー。',
  oneLineEn:
    'Tokyo-based designer working across branding, graphic design, photography, film, 3D, UI/UX and sculpture.',
  homeLocation: { locality: 'Tokyo', country: 'JP' },
  // 公開済みの事実(本人サイト・BLUE NOTE PLACE・PR TIMES の略歴)
  birthYear: '1998',
  birthPlace: '福岡県',
  email: 'soki.haya@gmail.com',
  education: [
    { name: '東京藝術大学 美術学部 デザイン科', nameEn: 'Tokyo University of the Arts, Department of Design', status: '卒業' },
    { name: '東京藝術大学大学院 美術研究科 デザイン専攻', nameEn: 'Tokyo University of the Arts, Graduate School of Fine Arts (Design)', status: '在籍' },
  ],
  // 主宰・所属
  affiliations: [
    { name: '赫赫', role: '共同代表', type: 'Organization', note: 'クリエイティブチーム。2026年1月始動、画家・真田将太朗と共同代表', url: 'https://www.kakukaku.net/' },
    { name: 'アートゥーン!/Artoone!', role: 'メンバー', note: 'YouTubeチャンネル。監督・撮影・編集', type: 'Organization', url: 'https://www.youtube.com/@ArtooneCH' },
  ],
  knowsAbout: [
    'ブランディング', 'ロゴデザイン', 'グラフィックデザイン', 'アートディレクション', '写真', '映像制作', 'ミュージックビデオ',
    'ドローン撮影', '3DCG', 'UI/UXデザイン', 'Webデザイン', 'パッケージデザイン', 'ブックデザイン', '立体造形', 'VJ',
    'Branding', 'Graphic design', 'Photography', 'Filmmaking', '3D', 'UI/UX design', 'Creative coding',
  ],
  // 本人のアカウント・本人のプロフィール頁。sameAs に入れる。
  sameAs: ['https://www.instagram.com/soki_hayashi/', 'https://x.com/woodwood_s', 'https://www.lancers.jp/profile/Soki_Hayashi'],
  // 受賞(2026-12-04 に主催者の記録で確認)。ニューホープ賞は本人の判断で、広く使われている「2023」に揃える(主催者の回は2022年度、受賞の報告は2023年3月)。
  awards: [
    {
      name: 'GOOD DESIGN NEW HOPE AWARD 2023 入選(主催者の表記は2022年度。e-lamp.、共同受賞)',
      nameEn: 'GOOD DESIGN NEW HOPE AWARD 2023, Honorable Mention (FY2022 edition; e-lamp., team)',
      year: '2023',
      source: 'https://newhope.g-mark.org/award/22NHA040011.html',
    },
    {
      name: '令和5年度 台東区長奨励賞(卒業制作「スマホ依存症向け、ちょっとした勇猛な選択肢」)',
      nameEn: 'Taito City Mayor\'s Encouragement Award, FY2023 (graduation work)',
      year: '2023',
      source: 'https://www.city.taito.lg.jp/virtualmuseum/incen/incen_04/incen0403/sumaho.html',
    },
  ],
  // 第三者が本人を紹介している頁(JSON-LD の subjectOf)
  subjectOf: [
    'https://www.kakukaku.net/member',
    'https://www.city.taito.lg.jp/virtualmuseum/incen/incen_04/incen0403/sumaho.html',
    'https://newhope.g-mark.org/award/22NHA040011.html',
    'https://ja.wikipedia.org/wiki/Artoone!',
  ],
};

// 屋号(サイト名)
export const studio = {
  name: 'Soki Hayashi Designworks',
  alternateName: 'Hayashi Design Works',
  areaServed: 'JP',
  // 依頼できること(いまの Wix の Q&A の範囲)
  services: ['ブランディング', 'ロゴデザイン', 'グラフィックデザイン', '写真撮影', 'ドローン撮影', '映像制作', 'ブックデザイン', 'パッケージデザイン', 'UI/UXデザイン', '3D', 'VJ'],
};

// 代表的な仕事(いまの Wix の Profile にある6件)。新サイトでは works の .md が優先。
export const highlights = [
  { title: '銀座レカン リブランディング', client: '銀座レカン', desc: 'ミシュラン一つ星レストランのリブランディング' },
  { title: "THE ARTS FUSION by L'écrin", client: 'JR上野駅', desc: 'ロゴと手描き看板' },
  { title: 'さだまさし展 会場立体作品', client: '日本橋三越本店', desc: '展覧会会場の立体作品' },
  { title: '詠種', client: '田辺酒造', desc: '125周年記念日本酒のブランディング。クラウドファンディング達成率1184%' },
  { title: '7つの絵画と隠されたヒミツ', client: '京都市京セラ美術館', desc: '展示内ゲームのメインビジュアルとUI設計' },
  { title: 'Sho-Time', client: '日本将棋連盟', desc: '将棋会館の移転記念グッズ' },
  { title: 'ORIS 広告写真', client: 'ORIS', desc: '時計ブランドの広告写真' },
];

// 旧 Wix の URL → 新サイトの URL(ドメインを切り替えた日から効かせる。Cloudflare の _redirects に出す)
export const legacyRedirects = [
  ['/blank', '/'],
  ['/blank-1', '/works/'],
  ['/blank-2', '/about/'],
  ['/blank-3', '/contact/'],
  ['/works/7つの絵画と隠されたヒミツ', '/works/seven-paintings/'],
  // Wix の多言語の版(/en など)は新サイトに無いので、各トップへ
  ['/en/*', '/'],
  ['/fr/*', '/'],
  ['/it/*', '/'],
  ['/ko/*', '/'],
  ['/ru/*', '/'],
  ['/zh/*', '/'],
];

// ---- 組み立て ----

const id = (origin, frag) => `${origin}/#${frag}`;

export function personNode(origin = PROD_ORIGIN) {
  return {
    '@type': 'Person',
    '@id': id(origin, 'person'),
    name: person.nameJa,
    alternateName: [person.nameEn, ...person.alternateNames],
    jobTitle: person.jobTitle.join(' / '),
    description: person.oneLineJa,
    url: `${origin}/`,
    email: `mailto:${person.email}`,
    homeLocation: {
      '@type': 'Place',
      address: { '@type': 'PostalAddress', addressLocality: person.homeLocation.locality, addressCountry: person.homeLocation.country },
    },
    birthDate: person.birthYear,
    birthPlace: { '@type': 'Place', name: person.birthPlace },
    award: person.awards.map((a) => a.name),
    subjectOf: person.subjectOf.map((u) => ({ '@type': 'WebPage', url: u })),
    alumniOf: {
      '@type': 'CollegeOrUniversity',
      name: '東京藝術大学',
      alternateName: 'Tokyo University of the Arts',
      url: 'https://www.geidai.ac.jp/',
    },
    affiliation: person.affiliations.map((a) => ({ '@type': a.type, name: a.name, ...(a.url ? { url: a.url } : {}) })),
    knowsAbout: person.knowsAbout,
    sameAs: person.sameAs,
    worksFor: { '@id': id(origin, 'studio') },
  };
}

export function studioNode(origin = PROD_ORIGIN) {
  return {
    '@type': 'ProfessionalService',
    '@id': id(origin, 'studio'),
    name: studio.name,
    alternateName: studio.alternateName,
    url: `${origin}/`,
    logo: `${origin}/logo.svg`,
    image: `${origin}/og.jpg`,
    founder: { '@id': id(origin, 'person') },
    email: person.email,
    address: { '@type': 'PostalAddress', addressLocality: 'Tokyo', addressCountry: 'JP' },
    areaServed: studio.areaServed,
    knowsAbout: studio.services,
    sameAs: person.sameAs,
  };
}

export function websiteNode(origin = PROD_ORIGIN) {
  return {
    '@type': 'WebSite',
    '@id': id(origin, 'website'),
    url: `${origin}/`,
    name: studio.name,
    alternateName: [`${person.nameJa} | ${person.nameEn}`],
    inLanguage: 'ja',
    publisher: { '@id': id(origin, 'person') },
  };
}

// ページごとの JSON-LD。kind: 'home' | 'profile' | 'works' | 'work' | 'contact' | 'page'
export function pageGraph({ origin = PROD_ORIGIN, url, title, description, kind = 'page', crumbs = [], work, items = [] }) {
  const pageType = { home: 'WebPage', profile: 'ProfilePage', works: 'CollectionPage', work: 'WebPage', contact: 'ContactPage', page: 'WebPage' }[kind];
  const page = {
    '@type': pageType,
    '@id': `${url}#webpage`,
    url,
    name: title,
    ...(description ? { description } : {}),
    inLanguage: 'ja',
    isPartOf: { '@id': id(origin, 'website') },
    about: { '@id': id(origin, 'person') },
    ...(kind === 'profile' ? { mainEntity: { '@id': id(origin, 'person') } } : {}),
  };
  const graph = [websiteNode(origin), personNode(origin), studioNode(origin), page];

  if (crumbs.length) {
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: crumbs.map(([name, href], i) => ({ '@type': 'ListItem', position: i + 1, name, item: href })),
    });
    page.breadcrumb = { '@id': `${url}#breadcrumb` };
    graph[graph.length - 1]['@id'] = `${url}#breadcrumb`;
  }

  if (kind === 'work' && work) {
    const w = {
      '@type': 'CreativeWork',
      '@id': `${url}#work`,
      name: work.title,
      url,
      ...(work.summary ? { description: work.summary } : {}),
      creator: { '@id': id(origin, 'person') },
      ...(work.year ? { dateCreated: String(work.year) } : {}),
      ...(work.client ? { sourceOrganization: { '@type': 'Organization', name: work.client } } : {}),
      ...(work.image ? { image: work.image } : {}),
      ...(work.genre?.length ? { genre: work.genre } : {}),
    };
    graph.push(w);
    page.mainEntity = { '@id': `${url}#work` };
  }

  if (kind === 'works' && items.length) {
    graph.push({
      '@type': 'ItemList',
      '@id': `${url}#list`,
      itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, url: it.url, name: it.title })),
    });
    page.mainEntity = { '@id': `${url}#list` };
  }

  return { '@context': 'https://schema.org', '@graph': graph };
}
