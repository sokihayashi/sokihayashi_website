// SEO の環境の判定(2026-12-04)。本番のドメインでビルドした時だけ、検索と AI に公開する。
export const base = import.meta.env.BASE_URL.replace(/\/$/, '');
export const isProd = (site: URL | undefined) => /(^|\.)soki-hayashi\.com$/.test(site?.hostname ?? '');
export const abs = (site: URL | undefined, p: string) => new URL(`${base}${p}`, site).href;
