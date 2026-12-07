// ヒーロー(morph.ts)の頂点シェーダーから、「最初の場面用」の小さい版を作る(軽量化 2026-11-30)。
// 全部入りの頂点シェーダーは とても大きく、最初の絵を出す前の準備(コンパイル)に時間がかかる。
// 最初の数秒に要るのは 帯(0)と 展開のはじめ(線)だけなので、その分だけのシェーダーで まず絵を出し、全部入りは その裏で準備する。
// 作り方: (0) コメントを抜く → (1) #ifdef / #ifndef / #else / #endif を、印(VS_FIRST など)が defs に「ある」かどうかで先に解く → (2) main から呼ばれない関数を取り除く。
// 残る関数の中身(式)は、全部入りと 1文字も変えない。
export function glslFirst(src: string, defs: string[] | null): string {
  // (0) コメントを抜く(コメントの中の { } ; で、下の切り分けが狂わないように)
  const plain = src.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((l) => l.replace(/\/\/.*$/, ''));
  // (1) 条件つきの行を解く(この頂点シェーダーの条件は #ifdef 名 / #ifndef 名 / #else / #endif だけ)
  const out: string[] = [];
  const st: boolean[] = []; // いま入っている条件の、それぞれが 生きているか
  for (const line of plain) {
    const m = defs ? /^\s*#\s*(ifdef|ifndef|else|endif)\b\s*(\w*)/.exec(line) : null; // defs = null: 条件の行は 解かずに そのまま残す(関数を除くだけ)
    if (!m || !defs) { if (!defs) { if (line.trim()) out.push(line); continue; } if (st.every((v) => v) && line.trim()) out.push(line); continue; }
    if (m[1] === 'ifdef') st.push(defs.includes(m[2]));
    else if (m[1] === 'ifndef') st.push(!defs.includes(m[2]));
    else if (m[1] === 'else') st[st.length - 1] = !st[st.length - 1];
    else st.pop();
  }
  const code = out.join('\n');
  // (2) いちばん外側の { } で、関数ごとに切る。関数の頭(型 名前(引数))は、直前の ; か } の後、# の行があれば その後から始まる
  type Fn = { name: string; a: number; b: number; body: string };
  const fns: Fn[] = [];
  let depth = 0, open = -1, last = 0;
  for (let i = 0; i < code.length; i++) {
    const ch = code[i];
    if (ch === '{') { if (depth === 0) open = i; depth++; }
    else if (ch === '}') {
      depth--;
      if (depth === 0) {
        const head = code.slice(last, open);
        const m = /(\w+)\s*\([^()]*\)\s*$/.exec(head);
        if (m && !/\bstruct\b/.test(head)) {
          let a = 0;
          for (const pm of head.matchAll(/^[ \t]*#.*$/gm)) a = pm.index! + pm[0].length; // # の行(#define など)は残す
          fns.push({ name: m[1], a: last + a, b: i + 1, body: code.slice(open, i + 1) });
        }
        last = i + 1;
      }
    } else if (ch === ';' && depth === 0) last = i + 1;
  }
  const byName = new Map<string, Fn[]>();
  for (const f of fns) { const l = byName.get(f.name); if (l) l.push(f); else byName.set(f.name, [f]); }
  const need = new Set<string>(['main']);
  const todo = ['main'];
  while (todo.length) {
    const n = todo.pop()!;
    for (const f of byName.get(n) ?? []) {
      for (const m of f.body.matchAll(/\b(\w+)\s*\(/g)) if (byName.has(m[1]) && !need.has(m[1])) { need.add(m[1]); todo.push(m[1]); }
    }
  }
  let res = '', at = 0;
  for (const f of fns) {
    if (need.has(f.name)) continue;
    res += code.slice(at, f.a);
    at = f.b;
  }
  return res + code.slice(at);
}

// 開発の流れ(既定のトップ)用の小さい版(軽量化 2026-12-07): 既定で使う表現は 帯(0)と 展開(48)だけ。
// stateOf の中の 他の番号(1〜47)への分かれ道を外し、どこからも呼ばれなくなった関数を取り除く。残る式は 全部入りと 1文字も変えない。
// 他の番号が要る時(作品を開いた時など)は、JS が 全部入りへ切り替える
export function glslDev(src: string): string {
  const head = 'O stateOf(int id){';
  const i = src.indexOf(head);
  if (i < 0 || src.indexOf(head, i + 1) >= 0) return src;
  let d = 0, j = i + head.length - 1;
  for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}' && --d === 0) break; }
  const body = '{\n  if (id == 0) return sBand();\n  return sDev();\n}';
  return glslFirst(src.slice(0, i) + 'O stateOf(int id)' + body + src.slice(j + 1), null);
}
