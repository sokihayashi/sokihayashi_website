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

// ---- 粒ごとに 1回だけ式を通す(?sp。2026-12-07) ----
// 書く回: 既定の流れの小さい版に STATE を立てる(1粒 = 1点。答えを 4枚の表へ)
export function glslSpState(src: string): string {
  return glslDev(src.replace('precision highp int;\n', 'precision highp int;\n#define STATE 1\n'));
}
// 描く回: stateOf を「表を読んで 角を組み立てる」に差し替える(紙の升目だけは 今までどおり 角ごとに式を通す)。
// main の残り(射影・受け渡し)は 1文字も変えない
export function glslSpDraw(src: string, ng: number): string {
  const head = 'O stateOf(int id){';
  const i = src.indexOf(head);
  const dv = src.indexOf('O sDev(){');
  if (i < 0 || dv < 0) return '';
  const pl = 'if (gI >= NG) return dPaper(t, first, NG);';
  const pe = src.indexOf(pl, dv);
  if (pe < 0) return '';
  const paperHead = src.slice(dv + 'O sDev(){'.length, pe + pl.length);
  let d = 0, j = i + head.length - 1;
  for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}' && --d === 0) break; }
  const body = `{
  if (gI >= ${ng}) {${paperHead}
  }
  ivec2 tc = ivec2(gI % 1024, gI / 1024);
  vec4 s0 = texelFetch(uSt0, tc, 0), s1 = texelFetch(uSt1, tc, 0), s2 = texelFetch(uSt2, tc, 0); uvec4 s3 = texelFetch(uSt3, tc, 0);
  O o = base();
  o.centre = s0.xyz; o.round = s0.w; o.corner = s0.xyz + s1.xyz * aQ.x + s2.xyz * aQ.y; o.alpha = s1.w;
  vec2 c0 = unpackHalf2x16(s3.x), c1 = unpackHalf2x16(s3.y);
  o.col = vec3(c0, c1.x); gCarLow = c1.y; o.shape = unpackHalf2x16(s3.z); dvTy = vec3(unpackHalf2x16(s3.w), s2.w);
  o.tex = 0.0; o.gate = 1.0;
  return o;
}`;
  const out = src.slice(0, i) + 'O stateOf(int id)' + body + src.slice(j + 1);
  return glslFirst(out.replace('precision highp int;\n', 'precision highp int;\nuniform highp sampler2D uSt0, uSt1, uSt2; uniform highp usampler2D uSt3;\n'), null);
}

// ---- 区間ごとの小さい版(?seg。2026-12-22) ----
// 実測(M4 Max): 既定の頂点シェーダー(13場面入り)は、初めて描く時の準備で 約4.8秒 止まる。最初の区間だけなら 約0.45秒。
// 展開(sDev)の中の 場面の分かれ道は 時刻の鎖なので、その区間の時刻では 通らない場面の呼び出しを 空の答え(dSegNo)に置き換え、
// どこからも呼ばれなくなった場面の関数を 外す(外すのは glslFirst)。通る式は 全部入りと 1文字も変えない。
// 区間の表(展開の時刻 t。to = その区間の終わり)。鎖(morphShaders.ts の sDev)の区切りと そろえること
const SEG_FN = ['dGlyph', 'dWeb', 'dDrop', 'dSand', 'dChl', 'dGrass', 'dPlant', 'dObj', 'd4D', 'dTubes', 'dGal', 'dGask', 'dKSphere'];
export const SEGS: { to: number; keep: string[] }[] = [
  { to: 9.5, keep: ['dGlyph', 'dWeb', 'dDrop', 'dSand'] },  // 線・林・網・しずく → 砂
  { to: 17.5, keep: ['dSand', 'dChl'] },                    // 砂 → クラドニ
  { to: 36.0, keep: ['dChl', 'dGrass', 'dPlant'] },         // 焼けた紙・毛・植物
  { to: 54.0, keep: ['dPlant', 'dObj', 'd4D'] },            // 機材・4次元
  { to: 72.0, keep: ['dTubes', 'dGal'] },                   // 管・銀河
  { to: 87.0, keep: ['dGask', 'dKSphere'] },                // 網 → クライン
  { to: 1e9, keep: ['dKSphere'] },                          // クライン → 線へ戻る
];
export const segOf = (t: number): number => { for (let k = 0; k < SEGS.length; k++) if (t < SEGS[k].to) return k; return SEGS.length - 1; };
export function glslSeg(src: string, k: number): string {
  const head = 'O sDev(){';
  const i = src.indexOf(head);
  if (i < 0 || src.indexOf(head, i + 1) >= 0 || !SEGS[k]) return src;
  let d = 0, j = i + head.length - 1;
  for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}' && --d === 0) break; }
  let body = src.slice(i, j + 1);
  for (const n of SEG_FN) if (!SEGS[k].keep.includes(n)) body = body.replace(new RegExp('\\b' + n + '\\((?:[^()]|\\([^()]*\\))*\\)', 'g'), 'dSegNo()');
  return src.slice(0, i) + 'DP dSegNo(){ return dDot(vec3(0.0), vec2(0.0), 0.0, vec3(0.0)); }\n' + body + src.slice(j + 1);
}
