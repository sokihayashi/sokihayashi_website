// jp-optical-kern.js — 和文の見出し・ラベル用「光学的な字間」を計算して、1文字ずつ margin を付けた HTML を出す
// 方式：HT Letterspacer（huertatipografica/HTLetterspacer）の考え方を全角ボディ用に移植
//   各文字の左右それぞれで「字面の端から depth までの白の面積」を測り（開口部は45°で閉じる）、
//   全文字の白面積が area になるよう余白を決める。約物（！？、。）は punct 倍の面積をとる。
// 使い方：node jp-optical-kern.js "在庫あります！" [--family "Noto Sans JP"] [--weight 900] [--area .12] [--depth .15] [--punct 1]
// 前提：npm i playwright（Chromium同梱）。フォントは Google Fonts から読み込む。
// 出どころ：syg.co.jp の改修(2026-12)。docs/seo/web-knowhow-from-syg.md の 3-3。
const { chromium } = require('playwright');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const TEXTS = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--')));
const FAMILY = opt('family', 'Noto Sans JP'), WEIGHT = +opt('weight', 900);
const AREA = +opt('area', .12), DEPTH = +opt('depth', .15), PUNCT = +opt('punct', 1);
const PUNCTS = new Set([...'！？、。・：；!?']);
const E = 400; // 1em = 400px で測る
(async () => {
  const all = [...new Set(TEXTS.join(''))].join('');
  const b = await chromium.launch(); const p = await b.newPage();
  const css = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(FAMILY).replace(/%20/g, '+')}:wght@${WEIGHT}&text=${encodeURIComponent(all)}&display=block`;
  await p.setContent(`<link rel=stylesheet href="${css}"><span style="font:${WEIGHT} 20px '${FAMILY}'">${all}</span>`);
  await p.waitForLoadState('networkidle'); await p.evaluate(() => document.fonts.ready);
  const P = await p.evaluate(({ all, E, FAMILY, WEIGHT }) => {
    const c = document.createElement('canvas'); c.width = 2 * E; c.height = E * 1.4;
    const x = c.getContext('2d', { willReadFrequently: true }); const o = {};
    for (const ch of all) {
      x.clearRect(0, 0, c.width, c.height); x.font = `${WEIGHT} ${E}px "${FAMILY}"`; x.fillStyle = '#000';
      const top = Math.round(.2 * E), base = top + Math.round(.88 * E); x.fillText(ch, E / 2, base);
      const d = x.getImageData(0, 0, c.width, c.height).data, L = [], R = [];
      for (let y = top; y < top + E; y++) { let l = -1, r = -1;
        for (let i = 0; i < c.width; i++) if (d[(y * c.width + i) * 4 + 3] > 110) { if (l < 0) l = i; r = i; }
        L.push(l < 0 ? null : (l - E / 2) / E); R.push(r < 0 ? null : (r + 1 - E / 2) / E); }
      o[ch] = { L, R };
    }
    return o;
  }, { all, E, FAMILY, WEIGHT });
  await b.close();
  const N = E, z0 = Math.round(N * .08), z1 = Math.round(N * .92), st = 1 / N;
  const side = (ch, left) => {
    const v = (left ? P[ch].L : P[ch].R).map(q => q === null ? null : (left ? q : 1 - q)).slice(z0, z1);
    const ext = Math.min(...v.filter(q => q !== null));
    const m = v.map(q => q === null ? ext + DEPTH : Math.min(q, ext + DEPTH));
    for (let i = 0; i < m.length - 1; i++) if (m[i + 1] - m[i] > st) m[i + 1] = m[i] + st;   // 45°で閉じる
    for (let i = m.length - 2; i >= 0; i--) if (m[i] - m[i + 1] > st) m[i] = m[i + 1] + st;
    const H = (z1 - z0) / N, area = m.reduce((s, q) => s + (q - ext), 0) / N;
    const A = (PUNCTS.has(ch) ? PUNCT : 1) * AREA;
    return { ext, sb: (A * H - area) / H };
  };
  const f = n => (Math.abs(n) < .0005 ? '0' : n.toFixed(3).replace(/^(-?)0\./, '$1.') + 'em');
  for (const t of TEXTS) {
    const a = [...t]; let h = '';
    a.forEach((ch, i) => {
      let ml = 0, mr;
      if (i === 0) ml = -side(ch, true).ext;
      if (i < a.length - 1) { const r = side(ch, false), l = side(a[i + 1], true); mr = -r.ext - l.ext + r.sb + l.sb; }
      else mr = -side(ch, false).ext;
      h += `<i style="margin:0 ${f(mr)} 0 ${f(ml)}">${ch}</i>`;
    });
    console.log(`<span class="kern" aria-label="${t}">${h}</span>`);
  }
})();
