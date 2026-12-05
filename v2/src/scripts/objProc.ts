// 機材の立体(スキャン)の下ごしらえ。本体(morph.ts)と、別の糸(objWorker.ts)の両方から使う。
// 2026-12-06: 4万点の並べ替えと 稜線の磨きが 本体の糸で 1.7〜2.5秒(Mac)かかり、その間 絵が止まっていた(9秒・16秒)。別の糸で行う。
export type Subj = { p: Float32Array; n: Float32Array; order: Uint32Array; area: number; hx: number; hz: number; lo: number; hi: number; idx: number; e?: Float32Array; e2?: Float32Array; ea?: Float32Array; rk?: Float32Array }; // e2・ea・rk: 線の磨き(なめらかにした稜線 / 稜線の序列 / 面の点の半径の割合)
export const OBJ_NPT = 40000, OBJ_K = 1.25 / 32000;
export const mkSubj = (d: Int16Array, area: number, idx: number): Subj => {
  const NPt = OBJ_NPT, K = OBJ_K;
  const sb: Subj = { p: new Float32Array(NPt * 3), n: new Float32Array(NPt * 3), order: new Uint32Array(NPt), area, hx: 0, hz: 0, lo: 1e9, hi: -1e9, idx };
  const key = new Float32Array(NPt);
  for (let i = 0; i < NPt; i++) { for (let k = 0; k < 3; k++) { sb.p[i * 3 + k] = d[i * 6 + k] * K; sb.n[i * 3 + k] = d[i * 6 + 3 + k] / 32000; } const y = sb.p[i * 3 + 1]; sb.lo = Math.min(sb.lo, y); sb.hi = Math.max(sb.hi, y); sb.hx = Math.max(sb.hx, Math.abs(sb.p[i * 3])); sb.hz = Math.max(sb.hz, Math.abs(sb.p[i * 3 + 2])); sb.order[i] = i; key[i] = y + Math.atan2(sb.p[i * 3 + 2], sb.p[i * 3]) * 0.03; }
  sb.order.sort((a, bb) => key[a] - key[bb]);
  return sb;
};
// 2026-11-29 本人「3Dの遷移やっぱり違和感ある、なんで1/4づつなんだ」: ヒルベルト曲線の順に飛ばすと、曲線の大きな曲がり目で画面が 4つの かたまりに分かれて見えた。
// 稜線の並びは「高さ → 軸のまわりの向き → 軸からの遠さ」の分位にした(どの機材も同じ並べ方)。粒の番号が同じ稜線どうしは、
// 上は上、正面は正面、外側は外側にある(高さ 40段 × 向き 25区 × 遠さの順)。飛ぶ順番は番号ではなく、波で決める(シェーダー)。
export const sortEdges = (sb: Subj, ef: Float32Array, perm?: Uint32Array) => { // perm: 並べ直した後の i 番目が、元の何番目か(線の磨きが、序列を同じ順に並べるため)
  const NE = ef.length / 6, NB = 40, NA = 25;
  const mx = new Float32Array(NE), my = new Float32Array(NE), mz = new Float32Array(NE);
  for (let i = 0; i < NE; i++) { const o = i * 6; mx[i] = (ef[o] + ef[o + 3]) * 0.5; my[i] = (ef[o + 1] + ef[o + 4]) * 0.5; mz[i] = (ef[o + 2] + ef[o + 5]) * 0.5; }
  const ix = Array.from({ length: NE }, (_, i) => i);
  ix.sort((a, b) => my[a] - my[b]);
  const out = new Float32Array(ef.length);
  let w = 0;
  for (let bnd = 0; bnd < NB; bnd++) {
    const b0 = Math.floor((bnd * NE) / NB), b1 = Math.floor(((bnd + 1) * NE) / NB);
    const band = ix.slice(b0, b1).sort((a, b) => Math.atan2(mz[a], mx[a]) - Math.atan2(mz[b], mx[b]));
    for (let k = 0; k < NA; k++) {
      const c0 = Math.floor((k * band.length) / NA), c1 = Math.floor(((k + 1) * band.length) / NA);
      const cell = band.slice(c0, c1).sort((a, b) => Math.hypot(mx[a], mz[a]) - Math.hypot(mx[b], mz[b]));
      for (const e of cell) { if (perm) perm[w] = e; out.set(ef.subarray(e * 6, e * 6 + 6), (w++) * 6); }
    }
  }
  return out;
};
// ---- 機材の線の磨き(2026-11-30 本人「スキャンだから線が荒れてる。それを表現に見せる工夫が欲しい」): 稜線に序列をつけ、がたつきを取る。
// データには 折れ角も 輪郭かどうかも 入っていない(端点が2つあるだけ)。いまある値から見分ける:
//   つながり = 端点が同じ稜線は ひと続き(スキャンの立体で 5千本ほどの鎖になる)。短く孤立した鎖は 破片
//   荒れ = 鎖の節での折れ(しわは 曲がりくねり、枝分かれが多い。作られた折れ目・部品の境は まっすぐか なめらかな弧)
//   折れ = まわりの面の点の向きのばらつき(面が折れている所の稜線は、向きが割れる)
// 点数 = 折れ × 2 − 荒れ × 1.2 + 鎖の長さ(1 まで)× 0.25。0.2 より上 = 折れ目・部品の境(ea 0.76〜1。込み合う所は 0.5 のほうへ下げる)、下 = しわ(0.12〜0.5)、鎖が 0.05 より短い = 破片(0.05)。
// そのあと、2本の稜線をつなぐ節を 両隣の真ん中へ寄せる(3回)= 線の がたつきを取る。面の点には、いちばん近い折れ目までの距離(rk)を持たせる(体の板が 折れ目の外へ はみ出さないように)。
export const refineSubj = (sb: Subj, ei: Int16Array) => {
  const NE = ei.length / 6, K = OBJ_K, NPt = sb.p.length / 3;
  const node = new Map<number, number>(), ia = new Int32Array(NE), ib = new Int32Array(NE), vx: number[] = [];
  const nid = (o: number) => { const key = (ei[o] + 32768) * 4294967296 + (ei[o + 1] + 32768) * 65536 + (ei[o + 2] + 32768); let v = node.get(key); if (v === undefined) { v = vx.length / 3; node.set(key, v); vx.push(ei[o] * K, ei[o + 1] * K, ei[o + 2] * K); } return v; };
  for (let i = 0; i < NE; i++) { ia[i] = nid(i * 6); ib[i] = nid(i * 6 + 3); }
  const NN = vx.length / 3, V = new Float32Array(vx), deg = new Uint16Array(NN), par = new Int32Array(NN), L = new Float32Array(NE);
  for (let i = 0; i < NN; i++) par[i] = i;
  const find = (x: number) => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
  const ox = new Float32Array(NN), oy = new Float32Array(NN), oz = new Float32Array(NN);
  for (let i = 0; i < NE; i++) {
    const a = ia[i], b = ib[i], dx = V[b * 3] - V[a * 3], dy = V[b * 3 + 1] - V[a * 3 + 1], dz = V[b * 3 + 2] - V[a * 3 + 2], l = Math.hypot(dx, dy, dz), q = l > 1e-9 ? 1 / l : 0;
    L[i] = l; deg[a]++; deg[b]++;
    ox[a] += dx * q; oy[a] += dy * q; oz[a] += dz * q; ox[b] -= dx * q; oy[b] -= dy * q; oz[b] -= dz * q;
    const ra = find(a), rb = find(b); if (ra !== rb) par[ra] = rb;
  }
  const clen = new Float32Array(NN); for (let i = 0; i < NE; i++) clen[find(ia[i])] += L[i];
  const turn = new Float32Array(NN); for (let v = 0; v < NN; v++) turn[v] = deg[v] === 2 ? Math.hypot(ox[v], oy[v], oz[v]) / 2 : deg[v] >= 3 ? 0.7 : 0;
  // 升目(数え上げ)に点を入れて、近くの点を引く
  const s0 = Math.sqrt(sb.area / NPt), rr = 2.0 * s0, G = Math.max(4, Math.min(96, Math.floor(2.6 / rr))), cs = 2.6 / G;
  const ci = (x: number) => Math.min(G - 1, Math.max(0, Math.floor((x + 1.3) / cs)));
  const mkGrid = (n: number, x: (i: number) => number, y: (i: number) => number, z: (i: number) => number) => {
    const st = new Int32Array(G * G * G + 1), cc = new Int32Array(n);
    for (let i = 0; i < n; i++) { cc[i] = ci(x(i)) + G * (ci(y(i)) + G * ci(z(i))); st[cc[i] + 1]++; }
    for (let c = 0; c < G * G * G; c++) st[c + 1] += st[c];
    const it = new Int32Array(n), fl = st.slice();
    for (let i = 0; i < n; i++) it[fl[cc[i]]++] = i;
    return { st, it };
  };
  const near = (g: { st: Int32Array; it: Int32Array }, x: number, y: number, z: number, f: (i: number) => void) => {
    const cx = ci(x), cy = ci(y), cz = ci(z);
    for (let dz = -1; dz <= 1; dz++) { const zz = cz + dz; if (zz < 0 || zz >= G) continue; for (let dy = -1; dy <= 1; dy++) { const yy = cy + dy; if (yy < 0 || yy >= G) continue; for (let dx = -1; dx <= 1; dx++) { const xx = cx + dx; if (xx < 0 || xx >= G) continue; const c = xx + G * (yy + G * zz); for (let k = g.st[c]; k < g.st[c + 1]; k++) f(g.it[k]); } } }
  };
  const P = sb.p, Nn = sb.n;
  const gP = mkGrid(NPt, (i) => P[i * 3], (i) => P[i * 3 + 1], (i) => P[i * 3 + 2]);
  const rough = new Float32Array(NE), spread = new Float32Array(NE);
  for (let i = 0; i < NE; i++) {
    const a = ia[i] * 3, b = ib[i] * 3, mx = (V[a] + V[b]) * 0.5, my = (V[a + 1] + V[b + 1]) * 0.5, mz = (V[a + 2] + V[b + 2]) * 0.5;
    let sx = 0, sy = 0, sz = 0, n = 0;
    near(gP, mx, my, mz, (k) => { const dx = P[k * 3] - mx, dy = P[k * 3 + 1] - my, dz = P[k * 3 + 2] - mz; if (dx * dx + dy * dy + dz * dz < rr * rr) { sx += Nn[k * 3]; sy += Nn[k * 3 + 1]; sz += Nn[k * 3 + 2]; n++; } });
    spread[i] = n >= 3 ? 1 - Math.hypot(sx, sy, sz) / n : 0.15;
    rough[i] = (turn[ia[i]] + turn[ib[i]]) * 0.5;
  }
  const ns = new Float32Array(NN);
  const diffuse = (x: Float32Array, times: number) => { for (let t = 0; t < times; t++) { ns.fill(0); for (let i = 0; i < NE; i++) { ns[ia[i]] += x[i]; ns[ib[i]] += x[i]; } for (let i = 0; i < NE; i++) x[i] = 0.5 * x[i] + 0.25 * (ns[ia[i]] / deg[ia[i]] + ns[ib[i]] / deg[ib[i]]); } };
  diffuse(rough, 8); diffuse(spread, 4);
  const ea = new Float32Array(NE);
  for (let i = 0; i < NE; i++) {
    const cl = clen[find(ia[i])], sc = spread[i] * 2.0 - rough[i] * 1.2 + Math.min(cl, 1) * 0.25;
    ea[i] = cl < 0.05 ? 0.05 : sc > 0.2 ? 0.76 + Math.min(0.24, (sc - 0.2) * 0.3) : 0.12 + 0.37 * Math.min(1, Math.max(0, (sc + 0.5) / 0.7));
  }
  // なめらかに
  const ax = new Float32Array(NN * 3);
  for (let t = 0; t < 3; t++) {
    ax.fill(0);
    for (let i = 0; i < NE; i++) { const a = ia[i] * 3, b = ib[i] * 3; ax[a] += V[b]; ax[a + 1] += V[b + 1]; ax[a + 2] += V[b + 2]; ax[b] += V[a]; ax[b + 1] += V[a + 1]; ax[b + 2] += V[a + 2]; }
    for (let v = 0; v < NN; v++) if (deg[v] === 2) for (let k = 0; k < 3; k++) V[v * 3 + k] = V[v * 3 + k] * 0.5 + ax[v * 3 + k] * 0.25;
  }
  const ef = new Float32Array(NE * 6);
  for (let i = 0; i < NE; i++) { ef.set(V.subarray(ia[i] * 3, ia[i] * 3 + 3), i * 6); ef.set(V.subarray(ib[i] * 3, ib[i] * 3 + 3), i * 6 + 3); }
  const perm = new Uint32Array(NE);
  sb.e2 = sortEdges(sb, ef, perm);
  // 面の点: いちばん近い折れ目(序列 0.5 以上の稜線の真ん中)までの距離 ÷ 板の半径の目安。0.7〜1
  const hard: number[] = []; for (let i = 0; i < NE; i++) if (ea[i] >= 0.5) hard.push(i);
  const hx = (k: number) => (ef[hard[k] * 6] + ef[hard[k] * 6 + 3]) * 0.5, hy = (k: number) => (ef[hard[k] * 6 + 1] + ef[hard[k] * 6 + 4]) * 0.5, hz = (k: number) => (ef[hard[k] * 6 + 2] + ef[hard[k] * 6 + 5]) * 0.5;
  const gH = mkGrid(hard.length, hx, hy, hz), Rref = 1.2 * s0;
  // 折れ目が込み合う所(レンズの輪が何重にも並ぶ所など)は、線を細くする(同じ太さで並ぶと、白い塊になった)。1本の線が通るだけなら 円の中に 2·rr ÷ 稜線の長さ 本
  { let ls = 0; for (let i = 0; i < NE; i++) ls += L[i]; const one = (2 * rr) / Math.max(ls / NE, 1e-4);
    const dn = new Float32Array(hard.length);
    for (let k = 0; k < hard.length; k++) { const x = hx(k), y = hy(k), z = hz(k); let c = 0; near(gH, x, y, z, (q) => { const dx = hx(q) - x, dy = hy(q) - y, dz = hz(q) - z; if (dx * dx + dy * dy + dz * dz < rr * rr) c++; }); dn[k] = c / one; }
    for (let k = 0; k < hard.length; k++) if (dn[k] > 2.2) ea[hard[k]] = 0.5 + (ea[hard[k]] - 0.5) * Math.max(0.12, 2.2 / dn[k]); }
  sb.ea = new Float32Array(NE); for (let i = 0; i < NE; i++) sb.ea[i] = ea[perm[i]];
  sb.rk = new Float32Array(NPt);
  let gcx = 0, gcy = 0, gcz = 0; for (let i = 0; i < NPt; i++) { gcx += P[i * 3]; gcy += P[i * 3 + 1]; gcz += P[i * 3 + 2]; } gcx /= NPt; gcy /= NPt; gcz /= NPt;
  for (let i = 0; i < NPt; i++) {
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; let m = Rref * Rref;
    near(gH, x, y, z, (k) => { const dx = hx(k) - x, dy = hy(k) - y, dz = hz(k) - z, d = dx * dx + dy * dy + dz * dz; if (d < m) m = d; });
    sb.rk[i] = Math.min(1, Math.max(0.7, Math.sqrt(m) / Rref)); // (下限 0.45 では、折れ目が込み合う所の体が すき間だらけになり、外の輪郭の白い斑点が出た)
    // 向きが内を向いている点(スキャンで裏返った面・くぼみの内側)は、裏からも描く印(負)。外を向いた面だけ、裏を向いたら描かない
    const ux = x - gcx, uy = y - gcy, uz = z - gcz;
    if (Nn[i * 3] * ux + Nn[i * 3 + 1] * uy + Nn[i * 3 + 2] * uz < 0.05 * Math.hypot(ux, uy, uz)) sb.rk[i] = -sb.rk[i];
  }
};
// .s.bin(面積 Float32、点の数 Uint32、標本 Int16×6×4万)と .edges.bin(稜線 Int16×6×4万。無ければ null)から、立体を1つ作る
export const procObj = (sBuf: ArrayBuffer, eBuf: ArrayBuffer | null, idx: number, carLn: boolean, off = 8, area?: number): Subj => {
  const sb = mkSubj(new Int16Array(sBuf, off, OBJ_NPT * 6), area ?? new Float32Array(sBuf, 0, 1)[0], idx);
  if (eBuf && eBuf.byteLength === OBJ_NPT * 12) { const ei = new Int16Array(eBuf), ef = new Float32Array(ei.length); for (let i = 0; i < ei.length; i++) ef[i] = ei[i] * OBJ_K; sb.e = sortEdges(sb, ef); if (carLn) refineSubj(sb, ei); }
  return sb;
};
