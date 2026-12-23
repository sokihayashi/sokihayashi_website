// 試作: 同じ物質が、姿を変え続ける。操作は、指一本(なぞる)だけ。
//
// 画面にあるのは、最初から最後まで同じ「小さな面」の集まり(約6万枚)。場面は切り替わらない。
// 面の並び方と、指の役割だけが変わっていく:
//   0 帯     … 指 = 筆。なぞった跡に並んで、平らな帯になる。帯の中に作品の写真が順に見える(写真は まっすぐ。帯が窓になる)
//   1 立体   … 指 = 光。帯が ねじれて奥行きを持ち、紙として光と艶が乗る。裏は紙の色。指を動かすと、奥行きが ずれて見える
//   2 粒子   … 指 = 渦。面が光の粒になり、なぞった線に沿って、撚り合わさりながら流れる(残像つき)。色は写真の色
//   3 作品   … 粒が集まり、1つの作品が奥行きを持った粒の像として立つ。視点が回り込む(写真は2層、平面の作品は紙)
//   → 0 帯   … 棒が、なぞった跡へ戻る
//
// 進めるのは時間ではなく、描いた長さ。手を止めると、その状態のまま漂う。
// 変わり目は、ペン先から帯の後ろへ向かって伝わる(1枚ずつ、決まった遅れで)。
// しばらく誰も触らないと、ペンがひとりでに描く(なので、放っておいても一周する)。
//
// 手札は 映像表現研究 から: 粒子列ロープ(輪になった記録で、尽きないように見せる / 撚りの見た目)、UzU(根元から順に、遅れて)、
// Ringwriter(1枚ごとの決まった しきい値)、網点(大きさで見せる)、Topographic(操作の音)。
//
// 確認用: window.__morph = { phase(v), auto(on), draw(pts), state }

import { makeSfx } from './sfx';
import { mountSeedhead } from './seedhead';
import { glslFirst, glslDev, glslSpState, glslSpDraw, glslSeg, segOf, SEGS } from './morphGlsl';
import type { Poster, PosterLayer } from './typeKit';
import type { TypeForm } from './typeForm';

import { procObj, OBJ_K, type Subj } from './objProc';
import {
  M, SEG, NV, NU, TILES, HOLD, RAMP, SPREAD, STATE_LEN, ACOLS, AROWS, CELL, NAMES,
  VS, FS, FLOOR_FS, FADE_VS, FADE_FS, POST_FS, MAXR_FS, MAXD_FS, KP_FS, K3_FS, K3P_FS, K4_FS, TYPE_FS, TYPE3_FS, TYPEP_FS, BKD_FS, BKI_FS, BK_FS, BKC_FS, BKT_FS, SP_VS, SP_FS, SP3_FS, MB4P_FS, MB4A_FS, MB4B_FS, MB5P_FS, MB5A_FS, MB5B_FS, MB6A_FS, MB6B_FS, MBR_FS, MBACC_FS, MBV_VS, MBV_FS, ST_FS,
} from './morphShaders';

export function mountMorph(root: HTMLElement) {
  const PERF_Q = new URLSearchParams(location.search).get('perf');
  const PERF = PERF_Q === '1' || PERF_Q === '2'; // 計測(?perf=1 の時だけ、隅に数字を出す。?perf=2 は 止まった所の記録も出す)
  // (?perf=2。2026-12-22 本人「定期的に止まります」)止まったコマで 何をしていたかを記録する: そのコマと 1つ前のコマで呼んだ 重い命令の回数(プログラム作り・絵の送り込み)と、付けた印(perfNote)
  const perfCnt: Record<string, number> = {}, perfNotes: string[] = [];
  const perfNote = (m: string) => { if (PERF_Q === '2') perfNotes.push(m); };
  const perfT0 = PERF ? performance.now() : 0;
  let perfT1 = 0;
  const cv = root.querySelector<HTMLCanvasElement>('[data-canvas]')!;
  const gl = cv.getContext('webgl2', { antialias: false, alpha: false, depth: false, powerPreference: 'high-performance' });
  if (!gl) return () => {};
  const works = [...root.querySelectorAll<HTMLAnchorElement>('a[data-work]')];
  const nW = Math.min(works.length, ACOLS * AROWS);
  if (!nW) return () => {};

  // ---------- GL
  const build = (vs: string, fs: string) => {
    const p = gl.createProgram()!;
    for (const [type, src] of [
      [gl.VERTEX_SHADER, vs],
      [gl.FRAGMENT_SHADER, fs],
    ] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error('morph shader', gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      console.error('morph link', gl.getProgramInfoLog(p));
      return null;
    }
    return p;
  };
  // 字を絵に組み込む版(試し ?type=mix)。この時だけ、頂点シェーダーに字の式を入れる(既定のシェーダーは 1文字も変わらない)。
  // 頂点シェーダーが読む絵は 16枚(字の距離の絵で 15 → 16)。足りない端末では 字を出さない(絵は既定のまま)
  if (PERF_Q === '2') {
    const g = gl as unknown as Record<string, (...a: unknown[]) => unknown>;
    for (const [n, k] of [['linkProgram', 'link'], ['texImage2D', 'tex'], ['texSubImage2D', 'sub'], ['texStorage2D', 'sto'], ['bufferData', 'buf'], ['getProgramParameter', 'ask'], ['readPixels', 'read']] as const) {
      const o = g[n].bind(gl); g[n] = (...a: unknown[]) => { perfCnt[k] = (perfCnt[k] ?? 0) + 1; return o(...a); };
    }
  }
  const TYPE_FORM = root.dataset.set === '3d' && new URLSearchParams(location.search).get('type') === 'mix' && (gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS) as number) >= 16;
  const VS_TY = TYPE_FORM ? VS.replace('precision highp int;\n', 'precision highp int;\n#define TY_FORM 1\n') : VS;
  // 網の別の版(試し ?end=3d。2026-12-01): 網の場面(72〜84秒)を、120胞体の骨組みを中から見る絵に差し替える。この時だけ、シェーダーに その式を入れる(既定のシェーダーは 前処理の後 1文字も変わらない)
  const END3Q = root.dataset.set === '3d' ? new URLSearchParams(location.search).get('end') : null;
  const END3D = END3Q === '3d' || END3Q === '3d1' || END3Q === '3d2', E3V = END3Q === '3d' ? 3 : END3Q === '3d2' ? 2 : 1; // ?end=3d = 第3版(筒の輪郭線。&hide=1 で 隠線の版)/ ?end=3d2 = 第2版(細い線と砂の粒)/ ?end=3d1 = 第1版(なめらかな ぼけ)
  // (試作 ?sp=3。2026-12-04)銀河の 動いている物の 動きのブラー。この時だけ、シェーダーに その式(MB3)を入れる(既定のシェーダーは 前処理の後 1文字も変わらない)
  const SP3 = root.dataset.set === '3d' && new URLSearchParams(location.search).get('sp') === '3';
  const VS_E3 = END3D ? VS_TY.replace('precision highp int;\n', 'precision highp int;\n#define END3D 1\n') : VS_TY;
  const FS_E3 = END3D ? FS.replace('precision highp float;\n', 'precision highp float;\n#define END3D 1\n') : FS;
  // (試作 ?mb=1。2026-12-05 本人「試作の表現自体はいいと思う。試しに他にも組み込んでみて」)?sp=3 の 動きのブラーを 全場面に。この時だけ、シェーダーに その式(MB4)を入れる(?sp=3 と一緒には使わない)
  // (試作 ?mb=2。2026-12-05 本人「色あるのかっこいいじゃん」)?mb=1 の続き: 網・焼けた紙・毛のクラドニ・管・銀河 だけに、色の順を参照どおりに。シェーダーの式(MB4)は ?mb=1 と同じ物を使う
  // ?nav=1(入口の試作)は、動きのブラー(?mb=3&mball=1)も一緒に入れる。&mb=0 で外す / &mb=… や &mball=… を書けば そちらが先
  const NAV1 = new URLSearchParams(location.search).get('nav') === '1';
  const SEED_TAIL = Number(new URLSearchParams(location.search).get('seedtail') ?? 2); // 2 = 露光(線そのものが 動いた所に光を残す) / 1 = 彗星の尾 / 0 = 前の版(ヒーローの残像 ?mb=3 に動きを渡す)
  let seedWNow = 0, seedVelHook: ((vw2: number, vh2: number, ex: number, Wd: number, lmaxCss: number) => void) | null = null;
  const SEED_T = (new URLSearchParams(location.search).get('seedt') ?? '32.2,2.54,1.0,2.2').split(',').map(Number); let seedDlNow = 0, seedPrev = 0;
  const SEED_MB = (new URLSearchParams(location.search).get('seedmb') ?? '0.17,2,0.25,0.15,0').split(',').map(Number);
  const SEED_K = parseFloat(new URLSearchParams(location.search).get('seedk') ?? '1') || 1, SEED_K2 = parseFloat(new URLSearchParams(location.search).get('seedk2') ?? '1') || 1;
  const SEED1 = new URLSearchParams(location.search).get('seed') === '1'; // 試し: 端子の百合 → 綿毛の球 を 27〜39.5秒に重ねる(既定は off)
  // (試作 ?st=1。2026-12-07 本人「やってみて」)速さの面を、ふつうの描画が書き残した 粒の位置から描く(粒の形の式を 1コマに 1回しか通さない)
  const ST = NAV1 && new URLSearchParams(location.search).get('st') === '1';
  const MBQ = new URLSearchParams(location.search).get('mb') ?? (NAV1 ? '3' : null);
  const MB = root.dataset.set === '3d' && !SP3 && (MBQ === '1' || MBQ === '2'), MB2 = MB && MBQ === '2';
  // (試作 ?mb=3。2026-12-05 本人 ?mb=2 に「新しい動画のやつなんか弱くなっちゃったな」)?mb=2 の場面・入り出・形を守る作りのまま、強さ・長さ・色の濃さを ?mb=1 以上に戻した版。
  // 重さ: ふつうの描画は 既定のシェーダー(MB4 なし)。入れる区間の中だけ MB4 入りのプログラムへ入れ替える(VS_MB。uniform は 札で付け替える)
  const MB3 = root.dataset.set === '3d' && !SP3 && MBQ === '3';
  // (試作 ?mb=3&mball=1・2。2026-12-05 本人「全体にかけるとどうなる？…なんか一部だけにかかっているようにも見えるんだよな」)?mb=3 の残像を 明るい所だけでなく 動いている形の全体に。
  // mball=1: 明るさのしきい と「いまの場所より明るい分だけ」を外し、残像の濃さを 形の明るさ(白地では墨の濃さ)に比例させる(頭打ちの曲線をやめて 直線)。速さのしきいも下げる(遅い物にも短く)。
  // mball=2: 中間(明るさのしきい th だけ半分。速さのしきいは ?mb=3 のまま)。色の順・形の画素を守る作り・区間は ?mb=3 と同じ
  const MBALLQ = new URLSearchParams(location.search).get('mball') ?? (NAV1 ? '1' : null);
  const MBALL = MB3 && (MBALLQ === '1' || MBALLQ === '2') ? (MBALLQ === '1' ? 1 : 2) : 0;
  const VS_FULL0 = SP3 ? VS_E3.replace('precision highp int;\n', 'precision highp int;\n#define MB3 1\n') : MB ? VS_E3.replace('precision highp int;\n', 'precision highp int;\n#define MB4 1\n') : VS_E3;
  const FS_FULL0 = SP3 ? FS_E3.replace('precision highp float;\n', 'precision highp float;\n#define MB3 1\n') : MB ? FS_E3.replace('precision highp float;\n', 'precision highp float;\n#define MB4 1\n') : FS_E3;
  const VS_MB = MB3 ? VS_E3.replace('precision highp int;\n', ST ? 'precision highp int;\n#define MB4 1\n#define MBST 1\n' : 'precision highp int;\n#define MB4 1\n') : '', FS_MB = MB3 ? (ST ? FS_E3.replace('precision highp float;\n', 'precision highp float;\n#define MB4 1\n#define MBST 1\n').replace('\nout vec4 o;', '\nlayout(location = 0) out vec4 o; layout(location = 1) out vec4 o1;') : FS_E3.replace('precision highp float;\n', 'precision highp float;\n#define MB4 1\n')) : ''; // ?mb=3: 区間の中だけ使う
  // ?nav=1(読み込みの速さ 2026-12-07 本人「読み込みが遅すぎる」): ブラーは ほぼ全編(1.3〜99.4秒)なので、ブラー無しの「全部入り」を別に作らず、はじめから ブラー入りを 全部入りにする。
  //   前は 全部入り → ブラー入り と 巨大なシェーダーを 2回 仕上げていた(iPhone は 待たずに聞けないので、どちらも 止まって待つ)。uMq = 0 の間は ブラー無しと同じ絵
  const MB_ONE = MB3 && NAV1 && !ST && new URLSearchParams(location.search).get('mbone') === '1'; // (2026-12-07 iPhone で 最初の絵まで 24秒・描画が止まった → 既定から外す)
  const VS_FULL = MB_ONE ? VS_MB : VS_FULL0, FS_FULL = MB_ONE ? FS_MB : FS_FULL0;
  if (new URLSearchParams(location.search).get('srcdump') === '1') (window as unknown as { __morphSrc: unknown }).__morphSrc = { VS_FULL0, FS_FULL0, VS_MB, FS_MB }; // 確かめ用(シェーダーの仕上げ時間を測る)
  // 軽量化(2026-11-30): 頂点シェーダーを 2本に分ける仕組み(展開の流れ = /lab/morph-3d/ だけ)。**既定では使わない(前のとおり 1本)。?vs=split の時だけ**。
  // 既定にしていない理由: (1) 最初の場面用で描いている間、検証環境で 35画素ほどが 1/255 だけ違った(式は同じだが、コンパイラーの丸めが 1本の時と そろわない)。
  // (2) 実機で 最初の絵が どれだけ早くなるか、入れ替えの時に どれだけ止まるかを、まだ測っていない。実機で ?perf=1 と ?perf=1&vs=split の 3行目(longest)を比べてから決める。
  // 全部入りの頂点シェーダーは とても大きく、最初の絵を出す前の準備に時間がかかる。最初の数秒に要るのは 帯(0)と 展開のはじめ(線。1.2秒まで)だけなので、
  // その分だけの小さい版(glslFirst が、全部入りから 要る関数だけを抜き出す。式は同じ)で まず絵を出し、全部入りは 絵が出た後に 裏で準備して、できたら入れ替える(vsStep)。
  // 全部入りが要る時(展開の 1.15秒から先、作品をひらく時)に まだなら、そこで できあがりを待つ(絵は同じ。待つ場所が 最初の絵の前から後へ移るだけ)。
  const vsQs = new URLSearchParams(location.search);
  const VS_SPLIT = root.dataset.set === '3d' && !(parseInt(vsQs.get('only') ?? '', 10) >= 0) && vsQs.get('flow') !== 'parts' && (vsQs.get('vs') === 'split' || vsQs.get('vs') === 'hold');
  // (軽量化 2026-12-07)既定のトップ: 使う表現は 帯(0)と 展開(48)だけなので、ほかの表現(1〜47)を外した版で ずっと描く(glslDev。式は同じ)。
  //   シェーダーが小さくなり、初めての準備が速く、描く時の負担も軽くなる見込み。作品を開くなど ほかの表現が要る時だけ、全部入りへ切り替える。&devp=0 で前のまま
  const VS_DEVM = !VS_SPLIT && root.dataset.set === '3d' && !(parseInt(vsQs.get('only') ?? '', 10) >= 0) && vsQs.get('flow') !== 'parts' && vsQs.get('vs') !== 'full' && vsQs.get('devp') !== '0' && !MB_ONE && !ST;
  // (軽量化 2026-12-22)区間ごとの小さい版(morphGlsl.ts の glslSeg): 既定のトップの頂点シェーダーを、展開の時刻の区間ごとに分ける。式は同じ。?seg=0 で前のまま(1本)
  const SEG = VS_DEVM && vsQs.get('seg') !== '0' && !END3D;
  const progFirst = VS_SPLIT ? build(glslFirst(VS_FULL0, TYPE_FORM ? ['VS_FIRST', 'TY_FORM'] : ['VS_FIRST']), FS_FULL0) : VS_DEVM ? build(glslDev(SEG ? glslSeg(VS_FULL0, 0) : VS_FULL0), FS_FULL0) : null;
  const VS_MB_USE = VS_DEVM && MB3 ? glslDev(VS_MB) : VS_MB; // ブラー入りも 同じく小さい版(ほかの表現が要る時は ブラーを切る)
  const prog0 = progFirst ?? build(VS_FULL, FS_FULL);
  const fade = build(FADE_VS, FADE_FS);
  const floor = build(FADE_VS, FLOOR_FS);
  const post = build(FADE_VS, new URLSearchParams(location.search).get('vig') === 'old' ? POST_FS.replace('VIG = vec4(0.10, 0.18, 0.05, 0.016)', 'VIG = vec4(0.45, 0.32, 0.14, 0.07)') : POST_FS)!; // ?vig=old: 周辺の落ちと明滅を 2026-12-23 より前の強さで
  if (PERF) perfT1 = performance.now();
  if (!prog0 || !fade || !floor) return () => {};
  let prog: WebGLProgram = prog0;
  gl.useProgram(floor);
  gl.uniform1i(gl.getUniformLocation(floor, 'uShadow'), 3);
  gl.useProgram(post);
  gl.uniform1i(gl.getUniformLocation(post, 'uImg'), 2);
  // 軽量化(2026-11-30): 仕上げの読み出しを飛ばすための小さな絵(MAXR_FS・MAXD_FS)。?maxskip=0 で使わない(前と同じ読み出し)。?postdbg=1 で、読み出しを行った所を色で見る
  const mxQs = new URLSearchParams(location.search);
  const mxR = mxQs.get('maxskip') === '0' ? null : build(FADE_VS, MAXR_FS), mxD = mxR ? build(FADE_VS, MAXD_FS) : null;
  const MAXSKIP = !!mxR && !!mxD, POSTDBG = mxQs.get('postdbg') === '1';
  const puMaxOn = gl.getUniformLocation(post, 'uMaxOn');
  gl.uniform1i(gl.getUniformLocation(post, 'uMax'), 24);
  const mxU = MAXSKIP ? { rSz: gl.getUniformLocation(mxR!, 'uSz'), dSz: gl.getUniformLocation(mxD!, 'uSz'), dDir: gl.getUniformLocation(mxD!, 'uDir') } : null;
  if (MAXSKIP) { gl.useProgram(mxR); gl.uniform1i(gl.getUniformLocation(mxR!, 'uImg'), 2); gl.useProgram(mxD); gl.uniform1i(gl.getUniformLocation(mxD!, 'uImg'), 24); gl.useProgram(post); }
  const mxTex = [gl.createTexture(), gl.createTexture()], mxFbo = [gl.createFramebuffer(), gl.createFramebuffer()];
  let mxW = 1, mxH = 1;
  const mxLast = [0, 0, 0, 0, 0, 0]; // 確認用: 直前のコマの 小さな絵を使ったか / 広げた升の数 / 外の輪郭・きらめき・にじみが働いたか / 光の分散の強さ
  // ---- ?blur=1 の試し(2026-12-03): 管 → 銀河 → 網 を、反転の代わりに レンズのピンぼけで つなぐ。銀河の中は、ぼけた光の塊と粗い粒で描く。
  // 縮めた絵(1/4 × 1/4)の上で ぼかし、元の大きさで鮮明な絵と混ぜた物を、仕上げ(POST_FS)と にじみの下見(MAXR_FS)に渡す。残像(keepTex)には入れない(ぼけが重なって溜まるため)。
  // 既定(フラグなし)では、プログラムも面も作らず、下の式は どれも通らない
  const BLUR = vsQs.get('blur') === '1' && root.dataset.set === '3d';
  // 2026-12-04(本人「ずっとブラーやボケがかかってると何かわからない」「移り変わりのところはいい」「Spotify のブラーは 物自体はボケずに 動きのブラーだけ」):
  //   ?blur=1 の既定を作り直した。つなぎのピンぼけは残し(管 → 銀河は 1.0秒に詰め、管の終わりは 明るい所だけが膨らむ ぼかしに。紙が白いうちに 黒い管を光に替え、紙を沈めると 光った管だけが残る)、銀河の中は くっきり(既定の銀河と同じ)+ 明るい所の動きの尾(形の下の層)。
  //   前の版(ぼけで描く銀河)は ?blur=1&gal=dof
  const BLUR_DOF = BLUR && vsQs.get('gal') === 'dof';
  const bkPI = BLUR ? build(FADE_VS, BKI_FS) : null, bkPD = BLUR ? build(FADE_VS, BKD_FS) : null, bkPB = BLUR ? build(FADE_VS, BK_FS) : null, bkPC = BLUR ? build(FADE_VS, BKC_FS) : null;
  const bkPT = BLUR && !BLUR_DOF ? build(FADE_VS, BKT_FS) : null;
  const BK = BLUR && bkPI && bkPD && bkPB && bkPC && (BLUR_DOF || bkPT) ? {
    uD: { sz: gl.getUniformLocation(bkPD, 'uSz') }, uI: { sz: gl.getUniformLocation(bkPI, 'uSz') },
    uB: { pt: gl.getUniformLocation(bkPB, 'uBkPt'), sz: gl.getUniformLocation(bkPB, 'uLoSz'), bk: gl.getUniformLocation(bkPB, 'uBk'), d: gl.getUniformLocation(bkPB, 'uBkD'), m: gl.getUniformLocation(bkPB, 'uBkM') },
    uC: { res: gl.getUniformLocation(bkPC, 'uRes'), bc: gl.getUniformLocation(bkPC, 'uBc'), d: gl.getUniformLocation(bkPC, 'uBkD'), w: gl.getUniformLocation(bkPC, 'uBkW'), tr: gl.getUniformLocation(bkPC, 'uTrP') },
    uT: bkPT ? { sz: gl.getUniformLocation(bkPT, 'uSz'), k: gl.getUniformLocation(bkPT, 'uTk'), m: gl.getUniformLocation(bkPT, 'uTm'), g: gl.getUniformLocation(bkPT, 'uTg') } : null,
    tex: [gl.createTexture(), gl.createTexture(), gl.createTexture(), gl.createTexture(), gl.createTexture(), gl.createTexture(), gl.createTexture()], // 縮めた絵(点の光の印つき)/ ボケ / 直前のボケ / 混ぜた絵(元の大きさ)/ 縮めた絵(離れた点だけ残す。ミップマップ付き)/ 動きの尾(2枚を交互に)
    fbo: [gl.createFramebuffer(), gl.createFramebuffer(), gl.createFramebuffer(), gl.createFramebuffer(), gl.createFramebuffer(), gl.createFramebuffer(), gl.createFramebuffer()],
    w: 0, h: 0, lw: 0, lh: 0, last: -1, holdOk: false, holdCut: 0, tIdx: 0, tLast: -1,
  } : null;
  if (BK) {
    gl.useProgram(bkPD); gl.uniform1i(gl.getUniformLocation(bkPD!, 'uImg'), 2);
    gl.useProgram(bkPI); gl.uniform1i(gl.getUniformLocation(bkPI!, 'uLo0'), 31);
    gl.useProgram(bkPB); gl.uniform1i(gl.getUniformLocation(bkPB!, 'uLo'), 27);
    gl.useProgram(bkPC); gl.uniform1i(gl.getUniformLocation(bkPC!, 'uImg'), 2); gl.uniform1i(gl.getUniformLocation(bkPC!, 'uBkT'), 28); gl.uniform1i(gl.getUniformLocation(bkPC!, 'uBkH'), 29); gl.uniform1i(gl.getUniformLocation(bkPC!, 'uTr'), 25);
    if (bkPT) { gl.useProgram(bkPT); gl.uniform1i(gl.getUniformLocation(bkPT, 'uLo0'), 31); gl.uniform1i(gl.getUniformLocation(bkPT, 'uTp'), 23); }
    gl.useProgram(post);
  }
  // 確認用(window.__morph.bk): R = ボケの いちばん大きい半径(画面の高さに対する割合)/ g = 銀河の中の半径(R に対する割合)/ K = 明るい所の重み / gain = 明るさの持ち上げ /
  //   top・bot・mid = 銀河の中の 縦の位置ごとの半径の倍率(上の円盤・下の円盤・真ん中の束)/ band = 真ん中とみなす幅 / keep = 銀河の真ん中で 鮮明な絵を残す割合 / ca = 色ずれ / gr = 粗い粒の強さ / pt = 点の光(星)を 玉に広げる強さ
  const BKP = { pt: 1.2, R: 0.05, g: 0.42, K: 24, gain: 1.15, top: 1.25, bot: 0.95, mid: 0.45, band: 0.1, keep: 0.45, ca: 0.006, gr: 1.0,
    // (2026-12-04)H・G = 管の終わりの「明るい所だけ膨らむ」ぼかしの 明るい所の強さ・戻す露出 / tau = 尾が薄れる時定数(秒)/ th0・th1 = 尾を引く明るさの下と上の端 / tk = 尾の強さ / tca = 尾の縁の色ずれ / tg = 尾の上の粗い粒 / m0・m1 = 形の明るさが m0 より下なら尾を全部、m1 より上なら見せない /
    //   dir = 尾の作り方(0 = 前のコマの残り(案 a)、1 = 渦の回る向きに沿って引きのばす(案 b、?tr=dir))/ L = 案 b の尾の長さ(秒)/ sp = 案 a で 前の尾を毎コマ広げる割合
    H: 10, G: 1.2, tau: 0.6, th0: 0.3, th1: 0.8, tk: 0.8, tca: 0.004, tg: 1.0, m0: 0.1, m1: 0.6, dir: vsQs.get('tr') === 'dir' ? 1 : 0, L: 0.5, sp: 0.08 };
  const puBokP = gl.getUniformLocation(post, 'uBokP');
  let bkT = -1;
  // ---- ?sp=1(虹)/ ?sp=2(明るさの段)の試し(2026-12-04。本人「まず1場面で、虹の帯をそのまま入れる版と、モノクロに置き換えた版を作って並べる」):
  // 銀河(62〜72秒)だけ、明るい塊(渦の腕に寄り集まった粒)が動いた跡に、彗星の形の光の尾を引く(参照: Spotify 2026 Wrapped)。
  // 形・動き・時間・つなぎは 既定のまま。仕上げの後に、形の暗い所にだけ 尾を足す(形そのものは ぼかさない・色を付けない)。既定では プログラムも面も作らない
  const SPQ = vsQs.get('sp');
  const SP = root.dataset.set === '3d' && (SPQ === '1' || SPQ === '2') ? (SPQ === '1' ? 1 : 2) : 0;
  const spProg = SP ? build(SP_VS, SP_FS) : null;
  const spU = spProg ? { sp: gl.getUniformLocation(spProg, 'uSp'), g: gl.getUniformLocation(spProg, 'uSpG') } : null;
  if (spProg) { gl.useProgram(spProg); gl.uniform1i(gl.getUniformLocation(spProg, 'uImg'), 2); gl.useProgram(post); }
  const spVao = spProg ? gl.createVertexArray() : null, spBuf = spProg ? gl.createBuffer() : null;
  if (spVao && spBuf) {
    gl.bindVertexArray(spVao); gl.bindBuffer(gl.ARRAY_BUFFER, spBuf);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 24, 8);
    gl.bindVertexArray(null);
  }
  // 確認用(window.__morph.sp): n = 候補の粒の数 / tau = 尾の長さ(いまの速さ × 秒)/ lmax = 尾の長さの上限(画面の高さに対する割合)/ hw = 頭の半幅(銀河の物差しに対する割合)/ ar = 長さ ÷ 半幅 の下限 / tp = 尾の先での細り(1 で尖る)/ gn = 粒の強さ /
  //   am0・am1 = 腕の濃さ(粒が寄り集まる度合い)が am0 より下なら尾を出さず、am1 で全部 / k = 強さ / m0・m1 = 形の明るさで尾を隠す下と上の端 / gr = 粒の大きさ(画素)/ r0・r1 = 尾を出す粒の半径の範囲 / M = 帯の節の数 / mx = 重ね方(1 = 明るいほうを取る: 形の白は そのまま残る / 0 = 足す)
  const SPP = { n: 40, tau: 3.0, lmax: 0.32, hw: 0.05, ar: 12, tp: 0.85, am0: 0.45, am1: 0.85, k: 1.0, m0: 0.35, m1: 0.8, gr: 1, gn: 0.06, r0: 0.3, r1: 1.0, M: 14, mx: 1, dbg: 0 };
  const spLast = { n: 0, on: 0, vis: 0, ax: [] as number[][], hd: [] as number[][] }; // ax・hd は確認用(hd は sp.dbg = 1 の時だけ: 候補の粒の頭の位置と腕の濃さ) // 直前のコマ: 引いた尾の数 / 強さ 0.3 を超え、頭が画面の中にある尾の数 / 場面の入りと出の度合い
  // ---- ?sp=3 の試作(2026-12-04。本人「背景情報などを参考にしてほしいわけではなく、モーションブラーをさんこうにしてほしい」):
  // 銀河(62〜72秒)の 動いている物(渦の腕の粒・星・束の線)そのものに、動きの向きへ伸びる ブラー(残像)を付ける。粒ごとに いまの位置と 少し前の位置を 同じ式で求め(頂点シェーダー MB3)、
  // その差(画面の上の動き)を 速さの面に書き、仕上がった絵(形の画素)を その速さに沿って なぞって重ねる(本物の動きのブラー。決まった型は描かない。SP3_FS)。新しい光ほど 芯 白青、古い光ほど 水色 → 緑 → 赤。
  // 形は 既定のまま描いた絵が上(形の明るい所では ブラーを隠す。形は ぼかさない・ずらさない)。既定では プログラムも面も作らない
  const sp3P = SP3 && gl.getExtension('EXT_color_buffer_float') ? build(FADE_VS, SP3_FS) : null; // 速さの面は 浮動小数(足して平均にする)。描けない端末では 出さない(既定の絵のまま)
  const sp3Tex = sp3P ? gl.createTexture() : null, sp3Fbo = sp3P ? gl.createFramebuffer() : null;
  const sp3U = sp3P ? { v: gl.getUniformLocation(sp3P, 'uV'), m: gl.getUniformLocation(sp3P, 'uM'), g: gl.getUniformLocation(sp3P, 'uG') } : null;
  if (sp3P) { gl.useProgram(sp3P); gl.uniform1i(gl.getUniformLocation(sp3P, 'uImg'), 2); gl.uniform1i(gl.getUniformLocation(sp3P, 'uVel'), 13); gl.useProgram(post); }
  // 確認用(window.__morph.sp3): sh = 残像が さかのぼる時間(実際の秒。展開の時刻の進む速さを掛けて 展開の秒にする)/ lmax = 残像の長さの上限(画面の高さの割合)/ W = 速さの面を 粒の道の外へ広げる幅(CSS px)/
  //   skip = 速さの面を書く粒を 間引く数 / N = なぞる回数 / spread = 古い光を 横へ広げる量(CSS px)/ th = しきい(弱い残像は出さない)/ K = 明るさ → 濃さ / s0・s1 = 残像を出しはじめる・出しきる 動きの長さ(CSS px。遅い物には出さない)/
  //   m0・m1 = 形の明るさで隠す端 / gn = 粒の強さ / gr = 粒の大きさ(画素)/ res = 速さの面の解像度(画面に対する割合)/ dbg = 1 で GL の誤りを sp3Last に書く
  const SP3P = { sh: 0.32, lmax: 0.12, W: 8, skip: 3, N: 14, spread: 8, th: 0.03, K: 8, s0: 6, s1: 24, m0: 0.3, m1: 0.75, gn: 0.06, gr: 1, res: 0.5, dbg: 0 };
  const sp3Last = { on: 0, dT: 0, w: 0, h: 0, ms: 0, err: 0, e0: 0 }; // 直前のコマ: 場面の入りと出の度合い / さかのぼった展開の秒 / 面の大きさ / JS の時間 / (dbg)GL の誤り
  let sp3W = 0, sp3H = 0, sp3Prog: WebGLProgram | null = null;
  let sp3L: { mb: WebGLUniformLocation | null, mb2: WebGLUniformLocation | null, mb3: WebGLUniformLocation | null } | null = null;
  // ---- ?mb=1 の試作(2026-12-05): ?sp=3 と同じ方式の 動きのブラーを 全場面に(粒は いま と 少し前 を 同じ式で求め、差を速さの面に書く)。直し2つ: 色ごとに別の長さで なぞる / なぞる元の絵を 先に ぼかす。
  // 浮動小数の面に描けない端末(EXT_color_buffer_float なし)では 何もしない(既定の絵のまま)。既定では プログラムも面も作らない
  const mbOk = (MB || MB3) && !!gl.getExtension('EXT_color_buffer_float');
  const MB23 = MB2 || MB3; // ?mb=2 と ?mb=3 で 同じ所(地の決め方 MB5P_FS・画面の写しを同じ大きさで・区間)
  const mbPP = mbOk ? build(FADE_VS, MB23 ? MB5P_FS : MB4P_FS) : null, mbPA = mbOk ? build(FADE_VS, MB3 ? (MBALL === 1 ? MB6A_FS.replace('precision highp float;\n', 'precision highp float;\n#define MBALL 1\n') : MB6A_FS) : MB2 ? MB5A_FS : MB4A_FS) : null, mbPB = mbOk ? build(FADE_VS, MB3 ? MB6B_FS : MB2 ? MB5B_FS : MB4B_FS) : null; // ?mb=2 は 地の決め方・なぞり方・重ね方が別のシェーダー(速さの面は同じ)
  const mbT = mbPA ? { vel: gl.createTexture(), bl: gl.createTexture(), tr: gl.createTexture(), pol: gl.createTexture(), scr: gl.createTexture() } : null;
  const mbF = mbPA ? { vel: gl.createFramebuffer(), bl: gl.createFramebuffer(), tr: gl.createFramebuffer(), pol: gl.createFramebuffer(), scr: gl.createFramebuffer() } : null;
  const mbUA = mbPA ? { v: gl.getUniformLocation(mbPA, 'uV'), l: gl.getUniformLocation(mbPA, 'uL'), d: gl.getUniformLocation(mbPA, 'uD'), g: gl.getUniformLocation(mbPA, 'uG'), c: gl.getUniformLocation(mbPA, 'uC'), f: gl.getUniformLocation(mbPA, 'uF') } : null;
  const mbUB = mbPB ? { m: gl.getUniformLocation(mbPB, 'uM'), p: gl.getUniformLocation(mbPB, 'uP'), kw: gl.getUniformLocation(mbPB, 'uKw'), b: gl.getUniformLocation(mbPB, 'uB'), a: gl.getUniformLocation(mbPB, 'uA'), bw: gl.getUniformLocation(mbPB, 'uBw'), aw: gl.getUniformLocation(mbPB, 'uAw') } : null;
  // 借りる番(10 = 仕上げの後の画面の写し / 11 = 速さの面 / 12 = ぼかした絵 / 14 = 残像の縮めた面 / 15 = 地の明るさ)。10〜15番は 機材の表の番なので、借りる前の物を覚えておき、描き終えたら 必ず元へ戻す
  if (mbPP && mbPA && mbPB) {
    gl.useProgram(mbPP); gl.uniform1i(gl.getUniformLocation(mbPP, 'uBl'), 12); if (MB23) gl.uniform1i(gl.getUniformLocation(mbPP, 'uScr'), 10);
    gl.useProgram(mbPA); gl.uniform1i(gl.getUniformLocation(mbPA, 'uBl'), 12); gl.uniform1i(gl.getUniformLocation(mbPA, 'uVel'), 11); gl.uniform1i(gl.getUniformLocation(mbPA, 'uPol'), 15);
    gl.useProgram(mbPB); gl.uniform1i(gl.getUniformLocation(mbPB, 'uImg'), 2); gl.uniform1i(gl.getUniformLocation(mbPB, 'uTr'), 14); gl.uniform1i(gl.getUniformLocation(mbPB, 'uPol'), 15); gl.uniform1i(gl.getUniformLocation(mbPB, 'uScr'), 10); gl.uniform1i(gl.getUniformLocation(mbPB, 'uBl'), 12);
    gl.useProgram(post);
  }
  // 確認用(window.__morph.mb): sh = さかのぼる時間(実際の秒)/ lmax = 動きの長さの上限(画面の高さの割合)/ jump = その何倍を超えたら 書かない(切り替わりで飛んだ粒)/ W = 道の外へ広げる幅(CSS px)/ rcap = 粒の大きさを道の幅に足す上限 /
  //   skip = 間引く数 / vres・tres = 速さの面・残像の面の解像度(画面に対する割合)/ N = なぞる回数 / L = 色ごとの なぞる長さ(芯 白青, 水色, 緑, 赤)/ D = 色ごとの ぼかしの段 /
  //   th = しきい / K = 濃さ / s0・s1 = 出しはじめる・出しきる 動きの長さ(CSS px)/ m0・m1 = 形の濃さで隠す端 / gn・gr = 粒 / kw = 地が白いと見なす 縁の明るさ / ink = 白地の色の付け方(0 = 色の付いた墨 / 1 = 光の残像の反転)
  const MBP = { sh: 0.32, lmax: 0.12, jump: 2.0, W: 6, rcap: 6, rlong: 40, skip: 3, vres: 0.25, tres: 0.5, N: 12, L: [0.3, 0.5, 0.72, 1.0], D: [0.6, 1.3, 2.0, 2.8], th: 0.03, K: 8, s0: 8, s1: 28, m0: 0.3, m1: 0.75, gn: 0.06, gr: 1, kw: 0.4, ink: 0, dbg: 0 };
  // ?mb=2 の数値(window.__morph.mb2): L・D = 色ごとの なぞる長さ・ぼかしの段 / N = なぞる回数 / K = 濃さ / fd・fp = 尾の先へ薄める量・形 / fe = 色ごとの長さの端を 消しはじめる割合 / A・Aw = 色の帯ごとの濃さ(赤・緑・水色。黒地・白地)/ W = 速さの面の 道の外へ広げる幅(CSS px)/ lmax = 動きの長さの上限(画面の高さの割合)/ gB・gW = 黒地・白地の 濃さの倍率 / th = しきい / s0・s1 = 出しはじめる・出しきる 動きの長さ(CSS px)/
  //   C = 色ごとの 強さの戻し / b0・b1 = 色の帯の切り替わりの端(黒地)/ bw = 同じ(白地)/ gn・gr = 粒 / ramp = 場面の入り・出で 量を上げ下げする秒 / win = 入れる区間(展開の秒)
  const MB2P = { L: [0.14, 0.3, 0.55, 1.0], D: [0.5, 1.0, 1.6, 2.2], C: [1.0, 1.2, 1.5, 2.0], N: 14, K: 8, fd: 0.7, fp: 1, fe: 0.1, th: 0.08, gB: 0.6, gW: 0.35, bw: [0.0, 1.0], lmax: 0.06, A: [0.6, 0.75, 0.9], Aw: [0.32, 0.55, 0.85], W: 14, s0: 5, s1: 20, b0: 0.0, b1: 1.0, gn: 0.06, gr: 1, ramp: 0.8,
    win: [[17.5, 27.5], [56.0, 84.0]] as number[][] }; // 焼けた紙 17.5〜21 + 毛のクラドニ 19.6〜27.5 / 管 56〜62 + 銀河 62〜72 + 網 72〜84
  // ?mb=3 の数値(window.__morph.mb3): N = なぞる回数 / Dn・Dw = 細い・太い ぼかしの段(mip)/ kap = いまの場所に 元から有る光を 引く割合 / beta = 新しい光を どれだけ優先して 年齢を決めるか /
  //   Cw = 太い方の強さ / ge = 横の縁 → 尾の色 の効き / ga = 年齢 → 尾の色 の効き / reach = 年齢を この長さ(割合)で 1 にする / K = 濃さ / fd・fp = 尾の先へ薄める量・形 / f0 = 尾の先を 消しはじめる年齢 / gam = 色の数の曲げ(大きいほど 芯 白青が長い)/ pc = 芯 白青の続く所(色の数)/ th = しきい / s0・s1 = 出しはじめる・出しきる 動き(CSS px)/
  //   W = 速さの面の 道の外へ広げる幅(CSS px)/ lmax = 動きの長さの上限(画面の高さの割合)/ gB・gW = 黒地・白地の 濃さの倍率 / cap = 白地の 墨の濃さの上限(紙の白を残す)/ uf = 尾の先の 明るさ(黒地)/ gn・gr = 粒 / ramp・win = ?mb=2 と同じ
  //   &mbs=2 = もう一段強い(gB・gW・cap・K・lmax を上げる)
  const MB3S = new URLSearchParams(location.search).get('mbs') === '2' ? 2 : 1;
  const MB3P = { N: 16, Dn: 0.6, Dw: 2.2, kap: 1.0, beta: 4, Cw: 0.9, ge: 1.0, ga: 1.0, reach: 0.9, gam: 1.0, pc: 0.3, f0: 0.8, K: 6, fd: 0.5, fp: 1, th: 0.04, s0: 5, s1: 18, W: 10, lmax: 0.12, gB: 1.0, gW: 0.85, cap: 0.78, uf: 0.6, gn: 0.06, gr: 1, ramp: 0.8, dbgc: 0,
    thw: 0, win: [[17.5, 27.5], [56.0, 84.0]] as number[][], lines: 0, jump: undefined as number | undefined, inst: 1, pre: 0, zt: 0, auto: 0, e0: 0.1, noCut: 0, scr: 0, acc: 0, tau: 0.17, light: 0 };
  // ?nav=1: 全場面にかける(本人 2026-12-06「一部しかブラーがついてない」)。&mbscn=5 で 前の5場面だけに戻す
  if (NAV1 && new URLSearchParams(location.search).get('mbscn') !== '5') MB3P.win = [[1.3, 99.4]];
  if (SEED1 && !NAV1) MB3P.win.push([26.9, 39.6]); // (試し ?seed=1&mb=3)端子の百合の区間にも 残像を掛ける
  // ?nav=1(2026-12-06 本人「3Dオブジェクトはブラーでてない。大きく動いたら大きくブラーが出るはず」): 長い線(機材・網・4次元の輪の線)も書く / 長さの上限を 画面の高さの 12% → 40% / 飛んだと見なすのは その 2.5倍から
  //   (カメラの露光と同じく、残像の長さ = 画面の上の速さ × 露光の秒。上限で切ると 速い物ほど 短く見える)。&mbx=0 で 前のまま
  const MB_SKIPS = new URLSearchParams(location.search).get('mbskip') === '1';
  const TAU_Q = parseFloat(new URLSearchParams(location.search).get('tau') ?? ''); // 残像が半分になるまでの秒 ×1.44(試し &tau=0.3 など)
  if (NAV1 && new URLSearchParams(location.search).get('mbx') !== '0') Object.assign(MB3P, { lines: 1, lmax: 0.4, jump: 6, inst: 8, pre: 1, zt: 1, auto: 1, e0: 0.045, noCut: 1, scr: 1, acc: new URLSearchParams(location.search).get('acc') === '1' ? 1 : 0, tau: TAU_Q > 0 ? TAU_Q : 0.17, light: 1 }); // acc(残像を ためて 薄める)は 2026-12-07 本人「長い状態で減衰では消えない。普通 短くなって消える」で 既定から外した // zt: 奥行きで隠す + 揺れの抑え // inst: 露光の 1/8 前と比べる(いまの速さ)。jump: その短い間に 画面の 0.3 以上 飛んだ粒は 生まれ直し と見なす
  if (MB3S === 2) Object.assign(MB3P, { gB: 1.5, gW: 1.2, cap: 0.88, K: 8, lmax: 0.16 });
  // mball=1: th = 0。濃さは いまの場所の光を引かない値(シェーダーの MBALL。色を決める年齢・縁は kap = 1 のまま引いた値 = ?mb=3 と同じ色の順)/ K = 形の明るさに対する 残像の濃さの割合(直線)/ s0・s1 = 遅い物にも出す
  //   thw = 白地だけの しきい(紙の地紋の薄い墨。0 にすると 紙全体が 薄く色づいて濁る: 20.5秒で 画面の 7割の画素が変わった)。黒地は しきい 0
  if (MBALL === 1) Object.assign(MB3P, { th: 0, thw: 0.03, K: MB3S === 2 ? 1.6 : 1.2, s0: 1, s1: 6 });
  if (MBALL === 2) Object.assign(MB3P, { th: MB3P.th * 0.5 });
  const mb3Env = (t: number) => { // ?mb=2 と同じ形(区間の外は 0)
    for (const [a, b] of MB3P.win) if (t > a && t < b) { const r = MB3P.ramp, u = Math.min(1, (t - a) / r, (b - t) / r); return u * u * (3 - 2 * u); }
    return 0;
  };
  const mb2Env = (t: number) => { // 入れる区間の中で、入り・出の ramp 秒で 0 → 1 → 0(区間の外は 0 = 何も描かない)
    for (const [a, b] of MB2P.win) if (t > a && t < b) { const r = MB2P.ramp, u = Math.min(1, (t - a) / r, (b - t) / r); return u * u * (3 - 2 * u); }
    return 0;
  };
  if (new URLSearchParams(location.search).get('mbw') === '1') MBP.ink = 1; // 確認用(?mb=1&mbw=1): 白地の残像を「光の残像の反転」で
  const MB_CUTS = [1.2, 36.0, 43.0, 54.0, 61.5, 72.0, 84.0]; // 絵を切り替える時刻(展開の秒)。この直後は さかのぼりを 切り替わりまでに縮める(前の場面の位置との差を 動きにしない)
  const mbLast = { on: 0, dT: 0, sc: 0, ms: 0, err: 0, w: 0, h: 0, vfast: 0, vmax: 0, tcov: 0, pol: 0, pol2: 0 }; // pol2 = (?mb=2)画面全体の明るさ // vfast・vmax・tcov・pol は dbg = 3 の時だけ(読み出すので遅い): 速さの面で s1 を超える画素の割合 / 速さの最大(CSS px)/ 残像が 0.05 を超える画素の割合 / 縁の明るさ
  let mbVW = 0, mbVH = 0, mbTW = 0, mbTH = 0, mbSW = 0, mbSH = 0, mbProg: WebGLProgram | null = null, mbWarm = false, mbWarmed = false;
  let mbZ: WebGLRenderbuffer | null = null;
  let mbPolN = 0, mbSw = -1, mbSwB: WebGLBuffer | null = null, mbSwS: WebGLSync | null = null; const mbSwBuf = new Uint8Array(4);
  let mbAccP: WebGLProgram | null = null, mbAccW = 0, mbAccH = 0, mbAccI = 0, mbAccAt = 0, mbAccLastT = -1;
  const mbAccT: (WebGLTexture | null)[] = [null, null], mbAccF: (WebGLFramebuffer | null)[] = [null, null];
  // ?nav=1 自動の露光(2026-12-06 本人「クラドニに毛が生える直前 めっちゃ荒ぶる」= 焼けた紙の大きな切れ端が 画面いっぱいに 速く飛び、画面中が 最大の長さの残像になっていた)。
  //   カメラの自動露出のように、画面全体の動きの量(動いている所の速さの平均 × 動いている所の割合)が 多すぎる時だけ、露光を短くする。
  //   一部が大きく動く(機材を回す・銀河)程度では 掛からない。量は 1コマ遅れで 待たずに読む(止まらない)
  let mbRP: WebGLProgram | null = null, mbRT: WebGLTexture | null = null, mbRF: WebGLFramebuffer | null = null, mbRB: WebGLBuffer | null = null, mbRS: WebGLSync | null = null;
  const mbRBuf = new Float32Array(4);
  let mbAuto = 1, mbE = 0;
  const mbCur = [0, 0, 0, 0, 0, 0, 0, 0], mbHist: number[][] = []; // 機材の移り・分解・回す角・傾き / 視点のずれ x・y / 傾き x・y
  const mbPast = (ago: number) => { const tt = now - ago; let b = mbHist[0]; if (!b) return [now, ...mbCur]; for (const hh of mbHist) { if (hh[0] > tt) break; b = hh; } return b; };
  let mbL: { q: WebGLUniformLocation | null, q2: WebGLUniformLocation | null, q3: WebGLUniformLocation | null, r: WebGLUniformLocation | null, c: WebGLUniformLocation | null, g: WebGLUniformLocation | null, o: WebGLUniformLocation | null, v: WebGLUniformLocation | null, q4: WebGLUniformLocation | null } | null = null;
  const pu = { beat: gl.getUniformLocation(post, 'uBeat'), dark: gl.getUniformLocation(post, 'uDark'), glare: gl.getUniformLocation(post, 'uGlare'), cine: gl.getUniformLocation(post, 'uCine'), sunG: gl.getUniformLocation(post, 'uSunG'), droste: gl.getUniformLocation(post, 'uDroste'), inv: gl.getUniformLocation(post, 'uInv'), boost: gl.getUniformLocation(post, 'uBoost'), dpr: gl.getUniformLocation(post, 'uDpr'), grade: gl.getUniformLocation(post, 'uGrade'), analog: gl.getUniformLocation(post, 'uAnalog'), time: gl.getUniformLocation(post, 'uTime'), res: gl.getUniformLocation(post, 'uRes'), lpn: gl.getUniformLocation(post, 'uLPn'), car: gl.getUniformLocation(post, 'uCar'), carL: gl.getUniformLocation(post, 'uCarL'), carW: gl.getUniformLocation(post, 'uCarW') };
  const fl = { view: gl.getUniformLocation(floor, 'uView'), light: gl.getUniformLocation(floor, 'uLight'), solid: gl.getUniformLocation(floor, 'uSolid') };
  gl.useProgram(fade);
  gl.uniform1i(gl.getUniformLocation(fade, 'uPrev'), 2);
  const uKeep = gl.getUniformLocation(fade, 'uKeep');
  gl.useProgram(prog);
  let dead = false;
  // 頂点シェーダーを 2本に分けた時: uniform の場所は プログラムごとに違うので、U() は「名前と、いまのプログラムでの場所と、最後に入れた値」を持つ札を返し、
  // gl.uniform…() は 札を受け取ったら いまのプログラムの場所へ入れる。入れ替えの時に、札を新しいプログラムの場所へ付け替えて、最後の値を入れ直す。
  // 分けない時(ほかの版、?vs=one)は、前のとおり 本物の場所を返し、gl.uniform…() にも 手を入れない
  type UH = { uh: true; n: string; l: WebGLUniformLocation | null; k: number; x: number; y: number; z: number; w: number; a: Float32List | null; g: string; r: unknown[] };
  const uhAll: UH[] = [], uhBy = new Map<string, UH>();
  const U = (n: string): WebGLUniformLocation | null => {
    if (!progFirst && !MB3) return gl.getUniformLocation(prog, n); // (?mb=3 も 札を使う: 区間の出入りで プログラムを入れ替えるため)
    let h = uhBy.get(n);
    if (!h) { h = { uh: true, n, l: gl.getUniformLocation(prog, n), k: 0, x: 0, y: 0, z: 0, w: 0, a: null, g: '', r: [] }; uhBy.set(n, h); uhAll.push(h); }
    return h as unknown as WebGLUniformLocation;
  };
  const uhOf = (l: WebGLUniformLocation | null) => (l && (l as unknown as UH).uh ? (l as unknown as UH) : null);
  const o1f = gl.uniform1f.bind(gl), o2f = gl.uniform2f.bind(gl), o3f = gl.uniform3f.bind(gl), o4f = gl.uniform4f.bind(gl), o1i = gl.uniform1i.bind(gl), o1fv = gl.uniform1fv.bind(gl), o4fv = gl.uniform4fv.bind(gl);
  const glAny = gl as unknown as Record<string, (...a: unknown[]) => void>;
  const uhRest: Record<string, (...a: unknown[]) => void> = {};
  if (progFirst || MB3) {
    gl.uniform1f = (l, x) => { const h = uhOf(l); if (h) { h.k = 1; h.x = x; o1f(h.l, x); } else o1f(l, x); };
    gl.uniform2f = (l, x, y) => { const h = uhOf(l); if (h) { h.k = 2; h.x = x; h.y = y; o2f(h.l, x, y); } else o2f(l, x, y); };
    gl.uniform3f = (l, x, y, z) => { const h = uhOf(l); if (h) { h.k = 3; h.x = x; h.y = y; h.z = z; o3f(h.l, x, y, z); } else o3f(l, x, y, z); };
    gl.uniform4f = (l, x, y, z, w) => { const h = uhOf(l); if (h) { h.k = 4; h.x = x; h.y = y; h.z = z; h.w = w; o4f(h.l, x, y, z, w); } else o4f(l, x, y, z, w); };
    gl.uniform1i = (l, x) => { const h = uhOf(l); if (h) { h.k = 5; h.x = x; o1i(h.l, x); } else o1i(l, x); };
    gl.uniform1fv = (l: WebGLUniformLocation | null, v: Float32List) => { const h = uhOf(l); if (h) { h.k = 6; h.a = v; o1fv(h.l, v); } else o1fv(l, v); };
    gl.uniform4fv = (l: WebGLUniformLocation | null, v: Float32List) => { const h = uhOf(l); if (h) { h.k = 7; h.a = v; o4fv(h.l, v); } else o4fv(l, v); };
    // いまは使っていない入れ方も、札を受け取れるようにしておく(後から足された時に 壊れないように)
    for (const name of ['uniform2i', 'uniform3i', 'uniform4i', 'uniform1ui', 'uniform2fv', 'uniform3fv', 'uniform1iv', 'uniformMatrix2fv', 'uniformMatrix3fv', 'uniformMatrix4fv']) {
      const of = glAny[name].bind(gl);
      uhRest[name] = of;
      glAny[name] = (l: unknown, ...r: unknown[]) => { const h = uhOf(l as WebGLUniformLocation | null); if (h) { h.k = 9; h.g = name; h.r = r; of(h.l, ...r); } else of(l, ...r); };
    }
  }
  const uhPlay = (h: UH) => {
    const l = h.l;
    if (h.k === 1) o1f(l, h.x); else if (h.k === 2) o2f(l, h.x, h.y); else if (h.k === 3) o3f(l, h.x, h.y, h.z); else if (h.k === 4) o4f(l, h.x, h.y, h.z, h.w);
    else if (h.k === 5) o1i(l, h.x); else if (h.k === 6) o1fv(l, h.a!); else if (h.k === 7) o4fv(l, h.a!); else if (h.k === 9) uhRest[h.g](l, ...h.r);
  };
  let vsFirstOn = !!progFirst, vsNext: WebGLProgram | null = null, vsDrawn = 0, vsWait = 0;
  const vsNextSh: WebGLShader[] = [];
  const vsPar = progFirst ? gl.getExtension('KHR_parallel_shader_compile') : null;
  const VS_HOLD = vsQs.get('vs') === 'hold';
  // tick から毎コマ呼ぶ。need = いますぐ 全部入りが要る(最初の場面用では描けない絵)
  const vsStep = (need: boolean) => {
    if (VS_DEVM && !need) return; // 小さい版で描ける間は、全部入りを作らない
    if (!vsNext) {
      if (!need && vsDrawn < 2) return; // 最初の絵を 2コマ描いてから、全部入りを作りはじめる
      const p = gl.createProgram()!;
      for (const [type, src] of [[gl.VERTEX_SHADER, VS_FULL], [gl.FRAGMENT_SHADER, FS_FULL]] as const) { const sh = gl.createShader(type)!; gl.shaderSource(sh, src); gl.compileShader(sh); gl.attachShader(p, sh); vsNextSh.push(sh); }
      gl.linkProgram(p); // 結果は まだ聞かない(聞くと、できあがるまで止まる)
      vsNext = p;
      if (!need) return;
    }
    // できたかどうかを 止まらずに聞ける端末では、できるまで 最初の場面用で描きつづける。聞けない端末では 30コマ待ってから
    if (!need && (VS_HOLD || (vsPar ? !gl.getProgramParameter(vsNext, vsPar.COMPLETION_STATUS_KHR) : ++vsWait < 30))) return; // ?vs=hold(確認用): 要る時まで 入れ替えない
    vsFirstOn = false;
    if (!gl.getProgramParameter(vsNext, gl.LINK_STATUS)) { // (まだなら、ここで できあがりを待つ)
      for (const sh of vsNextSh) if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.error('morph shader', gl.getShaderInfoLog(sh));
      console.error('morph link', gl.getProgramInfoLog(vsNext));
      return;
    }
    if (mb3In) { mb3Base = vsNext; return; } // ブラー入りで描いている時は、ブラーを切った時に 全部入りへ戻す
    prog = vsNext;
    gl.useProgram(prog);
    for (const h of uhAll) { h.l = gl.getUniformLocation(prog, h.n); uhPlay(h); }
  };
  // ?mb=3: 入れる区間の中だけ MB4 入りのプログラムで描く(速さの面を描くため)。外は 既定のプログラム(既定と同じ重さ・同じ画素)。
  // MB4 入りは 最初の絵を 3コマ描いた後に 作りはじめ(結果は聞かない = 止まらない)、はじめて要る時に できあがりを聞く
  let mb3Prog: WebGLProgram | null = null, mb3Base: WebGLProgram | null = null, mb3In = false, mb3Ok = 0, mb3Fr = 0, mb3Age = 0, mb3T0 = 0;
  const mb3Sh: WebGLShader[] = [];
  // 固まらないように(2026-12-06): できあがりを 止まらずに聞ける端末では、できるまで 入れない(その間は ブラーなし)。聞けない端末では 作りはじめて 90コマ待つ
  const mbPar = MB3 ? gl.getExtension('KHR_parallel_shader_compile') : null;
  const mb3Ready = () => !!mb3Prog && (MB_ONE || (mbPar ? !!gl.getProgramParameter(mb3Prog, mbPar.COMPLETION_STATUS_KHR) : performance.now() - mb3T0 > 7000)); // iPhone(Safari)は聞けない: 作りはじめて 7秒 待つ(前は 480コマ。iPhone の 15コマ/秒 では 30秒 かかっていた) // iPhone(Safari)は聞けない。大きなシェーダーの仕上がりを待って止まらないよう、約8秒 待つ
  const mb3Use = (on: boolean) => {
    if (!MB3 || !mbOk || (vsFirstOn && !VS_DEVM)) return;
    if (VS_DEVM && !devIdsNow()) on = false; // 小さい版のブラー入りは 帯と展開しか描けない
    if (mb3Prog) mb3Age++;
    if (on && !mb3In && mb3Ok === 0 && !mb3Ready() && !(MB3P.pre && mbWarm)) on = false;
    if (!mb3Prog && MB_ONE) { mb3Prog = prog; mb3Ok = gl.getProgramParameter(prog, gl.LINK_STATUS) ? 1 : -1; } // ?nav=1: 全部入りが もう ブラー入り
    if (!mb3Prog && (on || ++mb3Fr >= 3)) {
      const p = gl.createProgram()!;
      for (const [type, src] of [[gl.VERTEX_SHADER, VS_MB_USE], [gl.FRAGMENT_SHADER, FS_MB]] as const) { const sh = gl.createShader(type)!; gl.shaderSource(sh, src); gl.compileShader(sh); gl.attachShader(p, sh); mb3Sh.push(sh); }
      gl.linkProgram(p);
      mb3Prog = p; mb3T0 = performance.now();
    }
    if (on === mb3In || !mb3Prog || mb3Ok < 0) return;
    if (on && mb3Ok === 0) {
      if (!gl.getProgramParameter(mb3Prog, gl.LINK_STATUS)) {
        for (const sh of mb3Sh) if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.error('morph shader', gl.getShaderInfoLog(sh));
        console.error('morph link', gl.getProgramInfoLog(mb3Prog));
        mb3Ok = -1; return;
      }
      mb3Ok = 1;
    }
    if (on) { mb3Base = prog; prog = mb3Prog; } else { prog = mb3Base!; }
    mb3In = on;
    gl.useProgram(prog);
    for (const h of uhAll) { h.l = gl.getUniformLocation(prog, h.n); uhPlay(h); }
  };
  const u = {
    view: U('uView'), dp: U('uDp'), w: U('uW'), time: U('uTime'), phase: U('uPhase'), k: U('uK'), twK: U('uTwK'), zK: U('uZK'),
    pass: U('uPass'), asp: U('uAsp'), pitch: U('uPitch'), cols: U('uCols'), cells: U('uCells'), step: U('uStep'),
    focus: U('uFocus'), focusAsp: U('uFocusAsp'), from: U('uFrom'), to: U('uTo'), openW: U('uOpenW'), sharp: U('uSharp'), twLim: U('uTwLim'), map: U('uMap'), fold: U('uFold'), pen: U('uPen'), light: U('uLight'), cam: U('uCam'), tilt: U('uTilt'), part: U('uPart'), partT: U('uPartT'), dev: U('uDev'), chl: U('uChl'), chl2: U('uChl2'), rot4: U('uRot4'), bun: U('uBun'), penV: U('uPenV'), tr: U('uTr'), trA: U('uTrA'), fing: U('uFing'), km: U('uKm'), kf: U('uKf'), kl: U('uKl'), objOn: U('uObjOn'), sun: U('uSun'), print: U('uPrint'), slc: U('uSlc'), chlR: U('uChlR'), grassOld: U('uGrassOld'), joinOld: U('uJoinOld'), joinPrev: U('uJoinPrev'), shk: U('uShk'), fly: U('uFly'), lpF: U('uLpF'), chlFx: U('uChlFx'), objM: U('uObjM'), objM2: U('uObjM2'), objM3: U('uObjM3'), carOld: U('uCarOld'), carL: U('uCarL'), carV: U('uCarV'), carW: U('uCarW'), carS: U('uCarS'), carE: U('uCarE'), ring4: U('uRing4'), lab4: U('uLab4'), hint: U('uHint'), kOld: U('uKOld'), flat: U('uFlat'), sty: U('uSty'), sw: U('uSw'), nw: U('uNew'), old: U('uOld'), ret: U('uRet'),
  };
  gl.uniform1i(U('uPath'), 0);
  gl.uniform1i(U('uAtlas'), 1);
  gl.uniform1i(U('uShadow'), 3);
  gl.uniform1i(U('uDAtlas'), 8);
  gl.uniform1i(U('uBAtlas'), 9);
  // 立体(試し /lab/morph-3d/ だけ)。ほかの版では、1×1 の空のテクスチャを置くだけで、使わない。
  const three = root.dataset.set === '3d';
  const uo = { s: U('uObjS'), cell: U('uObjCell'), wrap: U('uWrap'), nwk: U('uNWk'), deep: U('uDeep') };
  const OW = three ? NU : 1, OH = three ? NV : 1;
  const objDim = [[OW, OH], [OW, OH], [96, 64], [OW, OH], [OW, OH], [OW, OH]];
  const objArr = objDim.map(([a, b]) => new Float32Array(a * b * 4));
  const objTex = ['uObjP', 'uObjN', 'uShell', 'uObjE0', 'uObjE1', 'uObjE2'].map((name, i) => {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE10 + i); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, objDim[i][0], objDim[i][1], 0, gl.RGBA, gl.FLOAT, objArr[i]);
    for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST);
    for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
    gl.uniform1i(U(name), 10 + i);
    return t;
  });
  // 機材(作り直し): 次の立体の面の点(入れ替えの間、いまの立体と同時に見せるため)。位置 xyz と、向き(2つの角度を1つの数に)
  const objBArr = new Float32Array(OW * OH * 4), objBTex = gl.createTexture();
  gl.activeTexture(gl.TEXTURE18); gl.bindTexture(gl.TEXTURE_2D, objBTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, OW, OH, 0, gl.RGBA, gl.FLOAT, objBArr);
  for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST);
  for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
  gl.uniform1i(U('uObjB'), 18);
  // 機材(線の磨き 2026-11-30): 稜線の序列(x = いまの立体, y = 次の立体)
  const objEAArr = new Float32Array(OW * OH * 4), objEATex = gl.createTexture();
  gl.activeTexture(gl.TEXTURE21); gl.bindTexture(gl.TEXTURE_2D, objEATex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, OW, OH, 0, gl.RGBA, gl.FLOAT, objEAArr);
  for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST);
  for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
  gl.uniform1i(U('uObjEA'), 21);
  const uLnL = U('uLn'), uLn2L = U('uLn2'), puCarO = gl.getUniformLocation(post, 'uCarO'), puCarT = gl.getUniformLocation(post, 'uCarT');
  const uGalOldL = U('uGalOld'), uGalVL = U('uGalV');
  const uRingOldL = U('uRingOld'), uCut4L = U('uCut4'), uCut4VL = U('uCut4V'), uCut4OL = U('uCut4O');
  // 線の版の切り替え: 既定 = 線の磨き(dObjLn)。?car=old = 磨く前の線の版(dObjOld)。?car=dither = 升目の版。磨いた版は 展開の流れ(morph-3d の既定)だけ
  const CAR_DIM = new URLSearchParams(location.search).get('car') === 'dim'; // 確認用: 機材の にじみ(25%)・きらめき(35%。白い地の拍では止める)を控えた版(2026-11-30 の線の磨きの時の見え方)
  const carQs = new URLSearchParams(location.search), CAR_LN = three && !(parseInt(carQs.get('only') ?? '', 10) >= 0) && carQs.get('flow') !== 'parts' && carQs.get('car') !== 'old' && carQs.get('car') !== 'dither';
  gl.activeTexture(gl.TEXTURE0);
  const subs: Subj[] = [];
  let objReady = false, objA = -1, objI = 0, objHalfW = 1, objHalfH = 1.25, objCell = 0.01, wrap = [-1.25, 1.25, 0.6, 0.42];
  // 表面: 帯に沿って、下から上へ(帯の先頭から順に、立体の下から貼りついていく)。
  const fillSurface = (sb: Subj, ap: Float32Array, an: Float32Array) => {
    const NPt = sb.p.length / 3, NT = NU * NV, mid = (sb.lo + sb.hi) / 2;
    for (let iu = 0; iu < NU; iu++) for (let iv = 0; iv < NV; iv++) {
      const j = sb.order[Math.min(NPt - 1, Math.floor(((iu * NV + iv) * NPt) / NT))], k = (iv * NU + iu) * 4;
      ap[k] = sb.p[j * 3]; ap[k + 1] = sb.p[j * 3 + 1] - mid; ap[k + 2] = sb.p[j * 3 + 2];
      an[k] = sb.n[j * 3]; an[k + 1] = sb.n[j * 3 + 1]; an[k + 2] = sb.n[j * 3 + 2]; an[k + 3] = sb.rk ? sb.rk[j] : 1; // 負 = 裏からも描く点
    }
  };
  // 稜線の線分(37・38): いまの立体の A・B と、次の立体の A・B を、3枚の RGBA に詰める。帯の面 1枚につき 1本。
  const fillEdges = (sb: Subj, nx: Subj) => {
    const ln = CAR_LN && !!sb.e2 && !!sb.ea; // 線の磨き: なめらかにした稜線と、その序列
    const E = ln ? sb.e2 : sb.e, F = (ln ? nx.e2 : nx.e) ?? E, NT = NU * NV; if (!E || !F) return;
    const eaA = ln ? sb.ea! : null, eaB = ln ? nx.ea ?? sb.ea! : null;
    const NE = E.length / 6, m0 = (sb.lo + sb.hi) / 2, m1 = (nx.lo + nx.hi) / 2, [e0, e1, e2] = [objArr[3], objArr[4], objArr[5]];
    for (let iu = 0; iu < NU; iu++) for (let iv = 0; iv < NV; iv++) {
      const j = Math.min(NE - 1, Math.floor(((iu * NV + iv) * NE) / NT)) * 6, k = (iv * NU + iu) * 4;
      e0[k] = E[j]; e0[k + 1] = E[j + 1] - m0; e0[k + 2] = E[j + 2]; e0[k + 3] = E[j + 3];
      e1[k] = E[j + 4] - m0; e1[k + 1] = E[j + 5]; e1[k + 2] = F[j]; e1[k + 3] = F[j + 1] - m1;
      e2[k] = F[j + 2]; e2[k + 1] = F[j + 3]; e2[k + 2] = F[j + 4] - m1; e2[k + 3] = F[j + 5];
      if (eaA && eaB) { objEAArr[k] = eaA[j / 6]; objEAArr[k + 1] = eaB[j / 6]; }
    }
  };
  const applySubject = (sb: Subj, nx: Subj = sb) => {
    const NPt = sb.p.length / 3, mid = (sb.lo + sb.hi) / 2;
    fillSurface(sb, objArr[0], objArr[1]);
    fillEdges(sb, nx);
    if (CAR_LN) { gl.activeTexture(gl.TEXTURE21); gl.bindTexture(gl.TEXTURE_2D, objEATex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, OW, OH, gl.RGBA, gl.FLOAT, objEAArr); }
    if (three) { // 機材(作り直し): 次の立体の面の点
      const NB = nx.p.length / 3, NT = NU * NV, mB = (nx.lo + nx.hi) / 2;
      for (let iu = 0; iu < NU; iu++) for (let iv = 0; iv < NV; iv++) {
        const j = nx.order[Math.min(NB - 1, Math.floor(((iu * NV + iv) * NB) / NT))], k = (iv * NU + iu) * 4;
        objBArr[k] = nx.p[j * 3]; objBArr[k + 1] = nx.p[j * 3 + 1] - mB; objBArr[k + 2] = nx.p[j * 3 + 2];
        const a1 = Math.acos(Math.max(-1, Math.min(1, nx.n[j * 3 + 1]))), a2 = Math.atan2(nx.n[j * 3 + 2], nx.n[j * 3]);
        objBArr[k + 3] = Math.floor((a1 / Math.PI) * 2047) * 4096 + Math.floor(((a2 + Math.PI) / (Math.PI * 2)) * 4095);
        if (CAR_LN) objBArr[k + 3] = ((nx.rk && nx.rk[j] < 0 ? 8 : 0) + Math.round(((Math.abs(nx.rk ? nx.rk[j] : 1) - 0.7) / 0.3) * 7)) * 1048576 + Math.round((a1 / Math.PI) * 1023) * 1024 + Math.round(((a2 + Math.PI) / (Math.PI * 2)) * 1023); // 線の磨き: 裏からも描くか(1ビット)+ 半径の割合(3ビット)+ 向き(10 + 10ビット)
      }
      gl.activeTexture(gl.TEXTURE18); gl.bindTexture(gl.TEXTURE_2D, objBTex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, OW, OH, gl.RGBA, gl.FLOAT, objBArr);
    }
    // 巻く: 立体の外形(高さ×角度ごとの いちばん外側)に、下から上へ らせん。
    const TH = 96, HH = 64, shell = new Float32Array(TH * HH), lo = sb.lo, hi = sb.hi;
    for (let i = 0; i < NPt; i++) { const x = sb.p[i * 3], y = sb.p[i * 3 + 1], z = sb.p[i * 3 + 2], a = Math.min(TH - 1, Math.floor(((Math.atan2(z, x) / (Math.PI * 2) + 1) % 1) * TH)), h = Math.min(HH - 1, Math.floor(((y - lo) / (hi - lo + 1e-6)) * HH)), r = Math.hypot(x, z); if (r > shell[h * TH + a]) shell[h * TH + a] = r; }
    for (let pass = 0; pass < 3; pass++) { const c = shell.slice(); for (let h = 0; h < HH; h++) for (let a = 0; a < TH; a++) { let sum = 0, n = 0, mx = 0; for (let dh = -1; dh <= 1; dh++) for (let da = -1; da <= 1; da++) { const v = c[Math.max(0, Math.min(HH - 1, h + dh)) * TH + ((a + da + TH) % TH)]; if (v > 0) { sum += v; n++; if (v > mx) mx = v; } } shell[h * TH + a] = n ? (c[h * TH + a] > 0 ? (sum / n) * 0.5 + mx * 0.5 : sum / n) : 0; } }
    let mean = 0, mn = 0; for (let i = 0; i < TH * HH; i++) { objArr[2][i * 4] = shell[i]; if (shell[i] > 0) { mean += shell[i]; mn++; } } mean /= Math.max(1, mn);
    objTex.forEach((t, i) => { gl.activeTexture(gl.TEXTURE10 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, objDim[i][0], objDim[i][1], gl.RGBA, gl.FLOAT, objArr[i]); });
    gl.activeTexture(gl.TEXTURE0);
    objHalfW = sb.hx * 0.92 + sb.hz * 0.39 + 0.1; // 揺れ(±0.4rad)のぶんだけ見込む。奥行きの長い立体(狐)が、小さくなりすぎていた objHalfH = (hi - lo) / 2 + 0.05;
    objCell = Math.sqrt(sb.area / NPt) * 0.95; // 面の半分の大きさ(立体の単位)
    wrap = [lo - mid, hi - mid, mean, 0.42];
  };
  // 立体の選別(2026-11-25〜26、本人:「僕に関係ありそうなもの」「実際にある機種に近いもの」「レトロ機材も混ぜていい」)。
  // 今の機材(Sketchfab の CC BY。作者の表示は About の下)と、古い機材(Poly Haven の CC0)を交互に並べる。出どころは /lab/obj/SOURCES.md。
  const OBJ_NAMES = ['red', 'megaphone', 'mbp', 'television02', 'vr50', 'vintagevideocamera', 'a7m4', 'classiclaptop', 'genelec', 'filmstripprojector8mm', 'panton', 'plasticmonoblocchair01', 'eames'];
  const objBase = `${root.dataset.base ?? ''}/lab/obj/`;
  // 4万点の標本(位置と向き、Int16)から、立体の情報を組む
  const getEdgesBuf = (name: string) => fetch(`${objBase}${name}.edges.bin`).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null);
  // 下ごしらえは 別の糸で(objWorker.ts)。糸が作れない・落ちた時は、ここで行う(前と同じ。その間は止まる)
  let objW: Worker | null | undefined, objWId = 0;
  const objWCb = new Map<number, (sb: Subj | null) => void>();
  const objWorker = () => {
    if (objW !== undefined) return objW;
    try {
      objW = new Worker(new URL('./objWorker.ts', import.meta.url), { type: 'module' });
      objW.onmessage = (ev) => { const cb = objWCb.get(ev.data.id); objWCb.delete(ev.data.id); cb?.((ev.data.sb as Subj) ?? null); };
      objW.onerror = () => { objW = null; const cbs = [...objWCb.values()]; objWCb.clear(); for (const cb of cbs) cb(null); };
    } catch { objW = null; }
    return objW;
  };
  const procAsync = (b: ArrayBuffer, eb: ArrayBuffer | null, idx: number) => new Promise<Subj>((res) => {
    const w = objWorker();
    if (!w) return res(procObj(b, eb, idx, CAR_LN));
    const id = ++objWId;
    objWCb.set(id, (sb) => res(sb ?? procObj(b, eb, idx, CAR_LN)));
    w.postMessage({ id, s: b, e: eb, idx, carLn: CAR_LN }); // 写して渡す(糸が落ちた時に ここで使い直せるように)
  });
  // 展開の流れ(morph-3d)では、立体を1周に1つしか使わない。最初は何も読まず、最初の絵が出てから1つ目だけを読み、
  // 見せたら次の周の1つを読む(読み込みが 約19MB → 最初は 約1MB。立体1つ = 標本 0.48MB + 稜線 0.48MB)。
  // 標本だけのファイル(.s.bin: 面積 Float32、点の数 Uint32、標本 Int16×6×4万)は、元の .bin から作った(網目は面積を出すためだけだった)。
  const qsObj = new URLSearchParams(location.search);
  const devLazy = three && !(parseInt(qsObj.get('only') ?? '', 10) >= 0) && qsObj.get('flow') !== 'parts'; // = devOn(後で決まる)と同じ条件
  const objAsked = new Set<number>();
  // 2026-12-08 試し ?gear=lp(本人「ワイヤーフレームやローポリと行き来する表現」): ビデオカメラ1台だけを、整えた稜線 → ローポリ(約5千本) → さらに粗く(約1.3千本) → ローポリ と張り替えて行き来させる。
  // 線は Blender で元の形(Poly Haven、CC0)から作り直したもの(vvc.*.edges.bin)。体の点(.s.bin)は いまのビデオカメラと同じ
  const GEAR_LP = qsObj.get('gear') === 'lp';
  const LP_VAR = ['c250', 'clean']; // 2026-12-11(本人「細かいのと粗いのの差が少ない」「指でインタラクティブに」): 粗い(約330本) と 整えた稜線 の2つだけ。指(マウス)の近くと、その通った跡だけ 細かくなる
  const devObjLoad = (idx: number) => {
    if (!devLazy || objAsked.has(idx) || dead) return;
    objAsked.add(idx);
    const name = idx >= 100 ? 'vintagevideocamera' : OBJ_NAMES[idx];
    Promise.all([fetch(`${objBase}${name}.s.bin`).then((r) => r.arrayBuffer()), idx >= 100 ? fetch(`${objBase}vvc.${LP_VAR[idx - 100]}.edges.bin`).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null) : getEdgesBuf(name)]).then(([b, eb]) => {
      if (dead) return;
      return procAsync(b, eb, idx).then((sb) => {
        if (dead) return;
        subs.push(sb); subs.sort((x, y) => x.idx - y.idx);
        if (!objReady) { applySubject(sb); objReady = true; } // 2つ目以降は、見せる時(周の33秒)に入れ替える
      });
    }).catch(() => { objAsked.delete(idx); }); // 届かなかったら、次の機会にもう一度
  };
  if (three && !devLazy) OBJ_NAMES.forEach((name, idx) => fetch(`${objBase}${name}.bin`).then((r) => r.arrayBuffer()).then((b) => {
    if (dead) return;
    const [nv, ni] = new Uint32Array(b, 0, 2), v = new Int16Array(b, 8, nv * 3), ix = new Uint16Array(b, 8 + nv * 6, ni);
    let off = 8 + nv * 6 + ni * 2; if ((nv * 6 + ni * 2) % 4) off += 2;
    const K = OBJ_K;
    let area = 0;
    for (let i = 0; i < ni; i += 3) { const a = ix[i] * 3, bb = ix[i + 1] * 3, c = ix[i + 2] * 3, ux = (v[bb] - v[a]) * K, uy = (v[bb + 1] - v[a + 1]) * K, uz = (v[bb + 2] - v[a + 2]) * K, wx = (v[c] - v[a]) * K, wy = (v[c + 1] - v[a + 1]) * K, wz = (v[c + 2] - v[a + 2]) * K; area += Math.hypot(uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx) * 0.5; }
    return getEdgesBuf(name).then((eb) => procObj(b, eb, idx, CAR_LN, off, area)).then((sb) => {
    if (dead) return;
    subs.push(sb);
    subs.sort((x, y) => x.idx - y.idx); // 届いた順ではなく、上の並び順で回す
    if (!objReady) { applySubject(sb); objReady = true; } else if (subs.length > 1) applySubject(subs[objI], subs[(objI + 1) % subs.length]);
    });
  }).catch(() => {})); // 届かなかった立体は、使わないだけ
  if (devLazy && GEAR_LP) { setTimeout(() => devObjLoad(100), 1500); setTimeout(() => devObjLoad(101), 3000); }
  else if (devLazy) setTimeout(() => devObjLoad(6), 1500); // 最初の絵が出てから、1つ目(カメラ α7 IV)を読む
  if (devLazy && !GEAR_LP) { setTimeout(() => devObjLoad(0), 9000); setTimeout(() => devObjLoad(1), 16000); } // 機材の場面で次々に移すため、2つ目・3つ目も(ずらして)読む
  // 筆文字「林」の点(Magnific で生成した書を、塗りの点 4.4万と輪郭の点 4096 にしたもの。0.19MB)。届くまでは、前の網(線どうしを結ぶ)
  const glyphTex = gl.createTexture(), uGlyphN = U('uGlyphN');
  let glyphN = [1, 1, 0.5655, 0];
  gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, glyphTex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  // 字を絵に組み込む版(?type=mix)では、同じ絵の 96行めから下に 字の点を継ぎ足す(読む絵の枚数を増やさない)。その分を はじめに確保しておく
  const TY_ROW0 = 96, TY_T4ROWS = 128, TY_GKROWS = 60, TY_ROWS = 288; // 「林」の点は 75行
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG32F, TYPE_FORM ? 1024 : 1, TYPE_FORM ? TY_ROWS : 1, 0, gl.RG, gl.FLOAT, new Float32Array(TYPE_FORM ? 1024 * TY_ROWS * 2 : 2));
  gl.activeTexture(gl.TEXTURE0);
  gl.uniform1i(U('uGlyph'), 4);
  let tyForm: TypeForm | null = null;
  // 確認用の数値(window.__morph.typ)。cap: 字高(立体の単位)/ frac: 字に回す粒の割合 / flow: 流れる速さ(字高 / 秒)/ gap: 行の間(軸に沿って。立体の単位)
  // tilt: 行ごとの 画面の中の傾き(rad。P7: 行ごとに違う)/ swing: 行ごとの 奥行きの振れ / pct: 行の下の面の高さの、何割の所に 行を置くか(大きいほど 字が手前に出て、隠れる所が減る)
  const TYP = { cap: 0.5, frac: 0.22, flow: 0.25, gap: 1.22, gapL: 1.12, zoff: 0.28, pct: 0.66, lift: 0, dot: 1, x0: -9, n: 0, err: '', seg: 0.026, chlW: 0, chlNow: 0, chlReach: 0.25, chlSuck: 0.3, chlWarp: 0.1, chlFing: 1, chlDot: 0.62, chlHold: 0, gkOn: 0, gkTm: 12, gkEdge: 0, gkEm: 2.0, gkGiant: 0.35, gkTilt: -0.3, gkSwing: 0.18, grOn: 0, grLow: 0.9, grLen: 14, tilt: [0.2, -0.1, 0.14, -0.18, 0.07], swing: [0, 0, 0, 0, 0], dz: [-9, -9, -9, -9, -9] as number[] };
  const tfU = TYPE_FORM ? { gk: U('uTyGk'), gk2: U('uTyGk2'), fld: U('uTyFld'), chl: U('uTyChl'), chl2: U('uTyChl2'), gr: U('uTyGr'), i: U('uTyI'), t4: U('uTy4'), t4a: U('uTy4A'), t4b: U('uTy4B'), t4s: U('uTy4S'), t4r: U('uTy4R') } : null;
  const ty4D = [0, 0, 0, 0, 0, 0]; let ty4Init = false; // 行ごとの奥行き(なめらかに追う)
  // クラドニ・芽の字: 距離の絵(頂点シェーダーの 16枚め。?type=mix の時だけ作る)と、字の重み(鳴り方が替わるたびに 前 ← 次 と送る)
  const tyFldTex = TYPE_FORM ? gl.createTexture() : null;
  let tyFldKey = '', tyFldGap = 13, tyFldMax = 52, tyWa = 0, tyWb = 0;
  if (tfU && tyFldTex) {
    gl.activeTexture(gl.TEXTURE22); gl.bindTexture(gl.TEXTURE_2D, tyFldTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 128, 128, 0]));
    for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR);
    for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(tfU.fld, 22);
  }
  const tyFldMake = (W: number, H: number) => {
    if (!tyForm || !tyFldTex) return;
    const f = tyForm.field(W, H);
    gl!.activeTexture(gl!.TEXTURE22); gl!.bindTexture(gl!.TEXTURE_2D, tyFldTex);
    gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, f.w, f.h, 0, gl!.RGBA, gl!.UNSIGNED_BYTE, f.data);
    gl!.activeTexture(gl!.TEXTURE0);
    tyFldGap = f.gap; tyFldMax = f.dmax; tyFldKey = `${W},${H}`;
  };
  let ty4C = 1, ty4Key = '';
  const tyLb = (xs: Float32Array, x: number) => { let lo = 0, hi = xs.length; while (lo < hi) { const m = (lo + hi) >> 1; if (xs[m] < x) lo = m + 1; else hi = m; } return lo; };
  if (TYPE_FORM) setTimeout(() => { if (!dead) import('./typeForm').then((m) => m.loadTypeForm(root.dataset.base ?? '')).then((F) => {
    if (dead) return;
    const a = new Float32Array(1024 * TY_T4ROWS * 2); a.set(F.t4.pts.subarray(0, Math.min(F.t4.pts.length, a.length)));
    const b = new Float32Array(1024 * TY_GKROWS * 2); b.set(F.gk.pts.subarray(0, Math.min(F.gk.pts.length, b.length)));
    gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, glyphTex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, TY_ROW0, 1024, TY_T4ROWS, gl.RG, gl.FLOAT, a);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, TY_ROW0 + TY_T4ROWS, 1024, TY_GKROWS, gl.RG, gl.FLOAT, b);
    gl.activeTexture(gl.TEXTURE0);
    tyForm = F; TYP.n = F.t4.n;
  }).catch((e) => { TYP.err = String(e); }); }, 1200); // 最初の絵が出てから
  if (devLazy) fetch(`${root.dataset.base ?? ''}/lab/glyph/hayashi.bin`).then((r) => r.arrayBuffer()).then((b) => {
    if (dead) return;
    const [nf, ne] = new Uint32Array(b, 0, 2), asp = new Float32Array(b, 8, 1)[0], n = nf + ne, q = new Int16Array(b, 12, n * 2), W = 1024, H = Math.ceil(n / W), f = new Float32Array(W * H * 2);
    for (let i = 0; i < n * 2; i++) f[i] = q[i] / 32767;
    gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, glyphTex);
    if (TYPE_FORM) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, W, Math.min(H, TY_ROW0), gl.RG, gl.FLOAT, f.subarray(0, W * Math.min(H, TY_ROW0) * 2)); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG32F, W, H, 0, gl.RG, gl.FLOAT, f);
    gl.activeTexture(gl.TEXTURE0);
    glyphN = [nf, ne, asp, 1];
  }).catch(() => {});
  // アポロニウスの網(72〜87秒)の輪の一覧。輪ごとに2画素(中心 x, y, 半径, 半分の太さ / 弧の始まり, 弧の角度, 受け持つ粒の始まり, 粒の数)。毎コマ作り直す
  const GK_W = 1024, GK_H = 16, gkBuf = new Float32Array(GK_W * GK_H * 4);
  const gaskTex = gl.createTexture(), uGaskN = U('uGaskN');
  gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, gaskTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, GK_W, GK_H, 0, gl.RGBA, gl.FLOAT, gkBuf);
  for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST);
  for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
  gl.activeTexture(gl.TEXTURE0);
  gl.uniform1i(U('uGask'), 6);
  // ---- 網の別の版(試し ?end=3d。2026-12-01 本人「今の4次元の表現が 2D 的で、行き着く先として弱い」「感覚的に 4次元を 3次元に落とし込んだ図形に」「描き方は被らないように」)。
  // 120胞体(正十二面体の小部屋 120個・600頂点・1200辺)を 3次元球面に置き、4次元で回して 立体射影で 3次元へ落とし、その中から見る。骨(辺)だけ・白地に黒・ピントのぼけ。
  // 手本は Jenn3d の「blurred」(/home/claude/panel/refs_4d/refs.txt の S1、案 B-1)。**?end=3d の時だけ** 表を作って読み込む(既定では 下の if の中は 何も走らない)。
  // 辺と頂点の表は、この場面の間 使われない 網の輪の表(gaskTex)に入れる(頂点シェーダーが読む絵は 増やさない)。
  // 数値(window.__morph.e3): D = 視点の位置(落とした先で 原点からの距離。原点に近いほど 小部屋が細かい)/ fk = 焦点距離(画面の短辺に対して)/ r = 骨の半径(rad)/ ap = 絞り(大きいほど ぼける)/
  //   flow・roll = 触らない時の 4次元の回り(rad/秒。奥から手前へ湧く向きと、画面の中の回り)/ zfA・zfB・zfT = 触らない時のピント(D に対する割合の 中心・振れ・周期 秒)/ zf > 0 で ピントを その深さに止める(確認用)/
  //   ox・oy = 絵の中心の ずれ(画面に対する割合)/ wmax = 骨+ぼけの 半分の幅の上限(短辺に対して)/ seed = はじめの向き / node = 頂点の丸(骨の半径の何倍か)/ dD = D の変わる速さ(1秒あたり。寄っていく)/
  //   sfar・sfarT = ピントより奥の ぼけの半径の上限(短辺に対して。触らない時・指を置いた時。奥の細かい網を 広く塗ると重い)/ pull = 置き続けた時に進む速さ(rad/秒)/ pick・tapK = 確認用の読み出し
  const E3P = { D: 2.2, fk: 0.75, r: 0.0095, ap: 0.03, sfar: 0.012, sfarT: 0.035, flow: 0.24, roll: 0.085, ox: 0.04, oy: -0.03, wmax: 0.24, seed: 1, node: 1, dD: -0.04, zfA: 0.72, zfB: 0.16, zfT: 9, zfPh: 0, pull: 0.55, zf: -9, pick: [0, 0, 0], tapK: [-1, -1, 0, 0] };
  const E3Q = { D: 3.0, fk: 0.68, ox: 0.16, oy: -0.14, off: 0.19, offA: 0.6, T: 1.8, acc: 0.35, rollK: 0.35, rollPh: 0.3, ph0: 0, r: 0.008, band: 1.0, nk0: 0.9, nk1: 1.4, w0: 0.45, wmin: 0.3, wmaxL: 0.9, wmax: 0.24, ap: 0.02, zfK: 1.0, fogA: 1.15, fogB: 1.75, ga: 0.7, gs0: 1.5, gs1: 7, gk: 0.6, dens: 2.0, tex: 0.04, smooth: 0, shA: 0, shB: 0, shC: 0, spill: 0, lt: 0, prof: 0, pmin: 0.3, lx: -0.621, ly: 0.701, lz: 0.351, kx: -0.66, ky: 0.72, kz: 0.1, cell: 3.2, rho: 0.9, gmin: 2.2, shZ0: 0.2, shZ1: 0.75, out: 0, wl: 0.5, nodeK: 0, ext: 0.75, joint: 1, zn: 0.3, wcap: 0.06, clip: 0, tfade: 0.22, fsm: 1, zcB: 0.1, znB: 0.12, wcapB: 9, fogAB: 1.15, bigC: 400, tfN: 0.1, hide: 0, ring: 0, ringW: 5, ringN: 3, grain: 0, gd: 0.5, steer: 1.4, boost: 1.6, path: 0, offP: 0.07, lkG: 1, deep: 0, tpA: 1.12, tpB: 1.25, tpC: 1.4, dpL: 0.6, dpA: 1.6, dpN: 0, stat: [0, 0, 0, 0, 0, 0] }; // 第2版の数値(説明は 下の「第2版」の所)
  let e3On = false; // この場面を描いているコマか(粒の重ね方を替える)
  let e3Hide = false; // 第3版の 隠線の版を描いているコマか(重ね方は ふつうのまま、奥行きの比べで隠す)
  let e3Frame: ((dtl: number, dt: number, tracking: boolean) => void) | null = null, e3Tap: ((x: number, y: number) => void) | null = null;
  if (END3D) {
    const ph = (1 + Math.sqrt(5)) / 2, s5 = Math.sqrt(5);
    const perms: number[][] = [];
    for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) for (let c = 0; c < 4; c++) for (let d = 0; d < 4; d++) if (new Set([a, b, c, d]).size === 4) perms.push([a, b, c, d]);
    const even = (p: number[]) => { let n = 0; for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) if (p[i] > p[j]) n++; return n % 2 === 0; };
    const gen = (base: number[], par: number, out: number[][], seen: Set<string>) => { // par: 0 = 全部の並べ替え / 1 = 偶 / 2 = 奇
      for (const p of perms) if (par === 0 || even(p) === (par === 1)) for (let m = 0; m < 16; m++) {
        const v = p.map((i) => ((m >> i) & 1 ? -base[i] : base[i])), k = v.map((x) => x.toFixed(5)).join(',');
        if (!seen.has(k)) { seen.add(k); out.push(v); }
      }
    };
    const V: number[][] = [], vs = new Set<string>();
    gen([0, 0, 2, 2], 0, V, vs); gen([1, 1, 1, s5], 0, V, vs); gen([1 / ph / ph, ph, ph, ph], 0, V, vs); gen([1 / ph, 1 / ph, 1 / ph, ph * ph], 0, V, vs);
    gen([0, 1 / ph / ph, 1, ph * ph], 1, V, vs); gen([0, 1 / ph, ph, s5], 1, V, vs); gen([1 / ph, 1, ph, 2], 1, V, vs);
    for (const v of V) for (let i = 0; i < 4; i++) v[i] /= Math.sqrt(8);
    const d4 = (a: ArrayLike<number>, b: ArrayLike<number>) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
    const CE = Math.cos(0.2709185204562205) - 1e-5, E: number[][] = [];
    for (let i = 0; i < V.length; i++) for (let j = i + 1; j < V.length; j++) if (d4(V[i], V[j]) > CE) E.push([i, j]);
    const C: number[][] = [], cs = new Set<string>(); // 小部屋の中心(600胞体の頂点。この向きの 120胞体では、96個は 奇の並べ替え)
    gen([1, 0, 0, 0], 0, C, cs); gen([0.5, 0.5, 0.5, 0.5], 0, C, cs); gen([ph / 2, 0.5, 1 / ph / 2, 0], 2, C, cs);
    if (V.length !== 600 || E.length !== 1200 || C.length !== 120) console.error('morph e3: 120-cell', V.length, E.length, C.length);
    const buf = new Float32Array(1024 * 16 * 4);
    E.forEach(([i, j], e) => { buf.set(V[i], e * 8); buf.set(V[j], e * 8 + 4); });
    V.forEach((v, i) => buf.set(v, (4096 + i) * 4));
    gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, gaskTex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 1024, 16, gl.RGBA, gl.FLOAT, buf);
    gl.activeTexture(gl.TEXTURE0);
    const uR = U('uE3R'), uC = U('uE3C'), uP = U('uE3P'), uQ = U('uE3Q');
    type M4 = Float64Array<ArrayBuffer>;
    const I4 = () => { const m = new Float64Array(16); m[0] = m[5] = m[10] = m[15] = 1; return m; };
    const mm = (a: M4, b: M4) => { const o = new Float64Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[i * 4 + k] * b[k * 4 + j]; o[i * 4 + j] = s; } return o; };
    const tr = (a: M4) => { const o = new Float64Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) o[i * 4 + j] = a[j * 4 + i]; return o; };
    const mv = (a: M4, v: ArrayLike<number>) => [0, 1, 2, 3].map((i) => a[i * 4] * v[0] + a[i * 4 + 1] * v[1] + a[i * 4 + 2] * v[2] + a[i * 4 + 3] * v[3]);
    const rotP = (u: number[], v: number[], ang: number) => { // u と v の張る面の中で、u を v の向きへ ang だけ回す
      const c = Math.cos(ang) - 1, sn = Math.sin(ang), m = I4();
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) m[i * 4 + j] += c * (u[i] * u[j] + v[i] * v[j]) + sn * (v[i] * u[j] - u[i] * v[j]);
      return m;
    };
    const orth = (m: M4) => { // 行を 直交に戻す(少しずつ掛け足していく回りが、ゆがまないように)
      for (let i = 0; i < 4; i++) {
        for (let k = 0; k < i; k++) { let d = 0; for (let j = 0; j < 4; j++) d += m[i * 4 + j] * m[k * 4 + j]; for (let j = 0; j < 4; j++) m[i * 4 + j] -= d * m[k * 4 + j]; }
        let n = 0; for (let j = 0; j < 4; j++) n += m[i * 4 + j] * m[i * 4 + j]; n = Math.sqrt(n) || 1; for (let j = 0; j < 4; j++) m[i * 4 + j] /= n;
      }
      return m;
    };
    const seedRot = (seed: number) => { let a = (seed * 2654435761) >>> 0; const rnd = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 - 0.5; }; const m = new Float64Array(16); for (let i = 0; i < 16; i++) m[i] = rnd(); return orth(m); };
    let seed = NaN, R0 = I4(), Ru = I4(), Rw = I4(), Ri = I4(), dP = 0, dOn = false, holdT = 0, f = 300, Dc = 2;
    let tap: { u: number[]; ang: number; t0: number; done: number } | null = null;
    const r32 = new Float32Array(16), RV = new Float64Array(2400), lod = new Float32Array(2048 * 4);
    const LW = [1, Math.sin(0.5 * 0.2709185204562205) / Math.sin(0.2709185204562205), 0]; // 弧の 始まり・真ん中・終わりでの、両端の重み
    const xc = () => { const n = Dc * Dc + 1; return [0, 0, (2 * Dc) / n, (Dc * Dc - 1) / n]; };
    const ray = (x: number, y: number) => { const d = [(x - (vw / 2 + E3P.ox * vw)) / f, -(y - (vh / 2 + E3P.oy * vh)) / f, -1], n = Math.hypot(d[0], d[1], d[2]); return [d[0] / n, d[1] / n, d[2] / n]; };
    const cellOf = (X: number[]) => { const m = mv(tr(Rw), X); let b = 0, bd = -2; for (let k = 0; k < 120; k++) { const d = d4(C[k], m); if (d > bd) { bd = d; b = k; } } return b; };
    const turn = (dl: M4) => { Ru = orth(mm(mm(mm(tr(Ri), dl), Ri), Ru)); Rw = mm(mm(Ri, Ru), R0); }; // いまの絵(世界)の中での回りを、指の分の回りに足す
    e3Tap = (x, y) => {
      // 指の下に見えている 隣の小部屋(視線を進めて、いまいる部屋の次に入る部屋)の中心を、視点へ運ぶ = その間の 五角形の窓をくぐる
      const d = ray(x, y), k0 = cellOf(xc());
      let s = 0, p = [0, 0, Dc];
      for (let i = 0; i < 160; i++) {
        const n = p[0] * p[0] + p[1] * p[1] + p[2] * p[2]; s += 0.03 * (1 + n) * 0.5; p = [d[0] * s, d[1] * s, Dc + d[2] * s];
        const n2 = p[0] * p[0] + p[1] * p[1] + p[2] * p[2], X = [(2 * p[0]) / (n2 + 1), (2 * p[1]) / (n2 + 1), (2 * p[2]) / (n2 + 1), (n2 - 1) / (n2 + 1)], k = cellOf(X);
        if (k !== k0) {
          const Xt = mv(Rw, C[k]), c = xc(), dt2 = Math.max(-1, Math.min(1, d4(Xt, c))), u = Xt.map((v, j) => v - dt2 * c[j]), un = Math.hypot(u[0], u[1], u[2], u[3]);
          if (un > 1e-6) tap = { u: u.map((v) => v / un), ang: Math.acos(dt2), t0: now, done: 0 };
          E3P.tapK = [k0, k, Math.acos(dt2), i];
          return;
        }
      }
    };
    e3Frame = (dtl, dt, tracking) => {
      if (E3P.seed !== seed) { seed = E3P.seed; R0 = seedRot(seed); }
      if (dtl < 72) { Ru = I4(); tap = null; dOn = false; holdT = 0; } // 周ごとに、指の分の回りを戻す
      const tau = Math.max(0, dtl - 72);
      Dc = E3P.D + E3P.dD * tau; f = E3P.fk * Math.min(vw, vh);
      Ri = mm(rotP([0, 0, 0, -1], [0, 0, 1, 0], E3P.flow * tau), rotP([1, 0, 0, 0], [0, 1, 0, 0], E3P.roll * tau)); // 奥(原点)から 視点へ湧く回りと、画面の中の回り。時刻だけで決まる
      Rw = mm(mm(Ri, Ru), R0);
      const c = xc(), live = dtl >= 72 && dtl < 84;
      // タップ: 0.9秒かけて、隣の部屋へ抜ける
      if (tap) { const k = Math.min(1, (now - tap.t0) / 0.9), e = k * k * (3 - 2 * k); turn(rotP(tap.u, c, tap.ang * (e - tap.done))); tap.done = e; if (k >= 1) tap = null; }
      // 置き続ける: 指の向きへ進む(指の下の小部屋が 膨らんで、視点を飲み込む)。0.25秒 置いてから、1秒かけて速くなる
      holdT = drawing && live ? holdT + dt : 0;
      if (holdT > 0.25 && !tap) {
        const d = ray(ptX, ptY), n = Dc * Dc + 1, cd = Dc * d[2], T = [(2 * d[0] * n) / (n * n), (2 * d[1] * n) / (n * n), (2 * d[2] * n - 4 * Dc * cd) / (n * n), (4 * cd) / (n * n)], tn = Math.hypot(T[0], T[1], T[2], T[3]);
        turn(rotP(T.map((v) => v / tn), c, E3P.pull * Math.min(1, (holdT - 0.25) / 1.0) * dt));
      }
      // ピント: 触らない時は 時刻で ゆっくり前後する。指・マウスを置くと、その下の骨の深さへ移る
      const dI = 1 / (Dc * (E3P.zfA + E3P.zfB * Math.sin((6.2831853 * tau) / E3P.zfT + E3P.zfPh)));
      if (tracking && live) {
        for (let i = 0; i < 600; i++) { const v = V[i]; for (let k = 0; k < 4; k++) RV[i * 4 + k] = Rw[k * 4] * v[0] + Rw[k * 4 + 1] * v[1] + Rw[k * 4 + 2] * v[2] + Rw[k * 4 + 3] * v[3]; }
        const cx = vw / 2 + E3P.ox * vw, cy = vh / 2 + E3P.oy * vh;
        // 指の下の骨: 骨を 12 の線分に割って、指から線分までの距離 − 骨の半分の太さ を比べる。指が 骨の上にある(0 以下)なら、その中で いちばん手前の骨。どの骨の上でもなければ、いちばん近い骨
        let best = 1e9, bz = 0, inZ = 1e9;
        for (let e = 0; e < 1200; e++) {
          const i = E[e][0] * 4, j = E[e][1] * 4;
          let px = 0, py = 0, pz = 0, pw = 0, ok = false;
          for (let q = 0; q <= 12; q++) {
            const t = q / 12, wa = Math.sin((1 - t) * 0.2709185204562205), wb = Math.sin(t * 0.2709185204562205);
            const X0 = wa * RV[i] + wb * RV[j], X1 = wa * RV[i + 1] + wb * RV[j + 1], X2 = wa * RV[i + 2] + wb * RV[j + 2], X3 = wa * RV[i + 3] + wb * RV[j + 3], nn = Math.hypot(X0, X1, X2, X3);
            const wq = 1 - X3 / nn, z = wq > 3e-3 ? Dc - X2 / nn / wq : -1;
            if (z < 0.08) { ok = false; continue; }
            const x = cx + (f * X0) / nn / wq / z, y = cy - (f * X1) / nn / wq / z, w = (f * E3P.r) / wq / z;
            if (ok) {
              const ex = x - px, ey = y - py, l2 = ex * ex + ey * ey, u = l2 > 1e-6 ? Math.max(0, Math.min(1, ((ptX - px) * ex + (ptY - py) * ey) / l2)) : 0;
              const sc = Math.hypot(px + ex * u - ptX, py + ey * u - ptY) - (pw + (w - pw) * u), zz = pz + (z - pz) * u;
              if (sc <= 0) { if (zz < inZ) { inZ = zz; best = sc; bz = zz; } } else if (inZ > 1e8 && sc < best) { best = sc; bz = zz; }
            }
            px = x; py = y; pz = z; pw = w; ok = true;
          }
        }
        if (!dOn) { dP = dI + (dP - dI) * fingOn; dOn = true; }
        if (best < 80) { dP += (1 / Math.max(0.3, Math.min(1.4 * Dc, bz)) - dP) * (1 - Math.exp(-dt / 0.16)); E3P.pick = [best, bz, 1 / dP]; } // 0.3 より手前には ピントを合わせない(レンズの最短の距離。すぐ目の前の骨は いつも ぼけている)。奥は 原点の少し先まで(その先の 大きな骨に合わせると、網の全部が ぼける)
      } else if (fingOn < 0.03) dOn = false;
      if (!dOn && fingOn < 0.03) dP = dI;
      const dd = E3P.zf > 0 ? 1 / E3P.zf : dI + (dP - dI) * Math.min(1, fingOn * 1.2);
      // 軽くする: 骨ごとに、画面での長さから 割る数を決めて 表に書く(長い 64 / 中 32 / 短い 16 / ごく短い 8。画面の外・視点の後ろは 0 = 出さない)。頂点シェーダーは 使わない小片の式を通さない
      {
        for (let i = 0; i < 600; i++) { const v = V[i]; for (let k = 0; k < 4; k++) RV[i * 4 + k] = Rw[k * 4] * v[0] + Rw[k * 4 + 1] * v[1] + Rw[k * 4 + 2] * v[2] + Rw[k * 4 + 3] * v[3]; }
        const cx = vw / 2 + E3P.ox * vw, cy = vh / 2 + E3P.oy * vh, wm = E3P.wmax * Math.min(vw, vh), sx = [0, 0, 0], sy = [0, 0, 0];
        for (let e = 0; e < 1200; e++) {
          const i = E[e][0] * 4, j = E[e][1] * 4;
          let near = false, far = false, mrg = 0;
          for (let q = 0; q < 3; q++) {
            const wa = LW[q], wb = LW[2 - q];
            const X0 = wa * RV[i] + wb * RV[j], X1 = wa * RV[i + 1] + wb * RV[j + 1], X2 = wa * RV[i + 2] + wb * RV[j + 2], X3 = wa * RV[i + 3] + wb * RV[j + 3];
            const wq = 1 - X3; if (wq < 4e-4) { far = true; break; }
            const z = Dc - X2 / wq; if (z < 0.2) { near = true; continue; }
            sx[q] = cx + (f * X0) / wq / z; sy[q] = cy - (f * X1) / wq / z;
            mrg = Math.max(mrg, Math.min(wm, (f * E3P.r) / wq / z + f * E3P.ap * Math.abs(1 / z - dd) + 1));
          }
          let st = 1;
          if (far) st = 0;
          else if (!near) {
            const len = Math.hypot(sx[1] - sx[0], sy[1] - sy[0]) + Math.hypot(sx[2] - sx[1], sy[2] - sy[1]); mrg += 0.15 * len; // 弧の ふくらみの分
            if (Math.max(sx[0], sx[1], sx[2]) < -mrg || Math.min(sx[0], sx[1], sx[2]) > vw + mrg || Math.max(sy[0], sy[1], sy[2]) < -mrg || Math.min(sy[0], sy[1], sy[2]) > vh + mrg) st = 0;
            else st = len > 140 ? 1 : len > 56 ? 2 : len > 20 ? 4 : 8;
          }
          lod[e * 4] = st;
        }
        gl!.activeTexture(gl!.TEXTURE6); gl!.bindTexture(gl!.TEXTURE_2D, gaskTex);
        gl!.texSubImage2D(gl!.TEXTURE_2D, 0, 0, 5, 1024, 2, gl!.RGBA, gl!.FLOAT, lod);
        gl!.activeTexture(gl!.TEXTURE0);
      }
      for (let i = 0; i < 16; i++) r32[i] = Rw[i];
      gl!.uniform4fv(uR, r32);
      gl!.uniform4f(uC, Dc, f, 1 / dd, E3P.ap);
      gl!.uniform4f(uP, E3P.r, E3P.ox * vw, E3P.oy * vh, E3P.wmax * Math.min(vw, vh));
      gl!.uniform4f(uQ, E3P.node, (E3P.sfar + (E3P.sfarT - E3P.sfar) * Math.min(1, fingOn * 1.2)) * Math.min(vw, vh), 0, 0);
    };
    // ---- 第2版(?end=3d。2026-12-01 本人「自己相似は もっと どんどん奥に入ってく感じあっていいな」「線の表現は、出し方は変わっていても 表現としては統一感あったほうが」)。第1版は ?end=3d1。
    // 奥へ進み続ける: 小部屋の中心を結ぶ大円(十二面体が 面どうしで 10個つながった輪の軸)に沿って、止まらずに進む。五角形の窓を 1部屋 T 秒で 次々にくぐる。
    //   進む(36°)のと同じだけ 軸のまわりに回す(rollK = 1)と、120胞体は 自分自身に重なり 1部屋ごとに 絵が ぴったり元に戻るが、回って見えるほうが勝つので 既定は 0.35(回りは控えめ。窓は 1部屋ごとに 36° ずれて現れる)。窓をくぐる所で 少し速くなる。
    //   視点は 第1版と同じ「落とした先の空間の、原点から D の所」。原点のまわりが いちばん小さく見える(入れ子の芯)。その向こう側(また大きくなる側)は 霧で消す。
    // 線の質: 細い線(太さをつぶす)と、砂の粒。ピントは 入れ子の芯に合わせ、手前の骨ほど 粒が散る。
    // 指・マウス: 置いた所へ 向きを変える(その下の物が 中央へ来る)。押し続けると 速く進む。タップ: その下の部屋へ 一気に抜ける。離すと、いちばん前にある部屋の中心へ 向きを直して 進み続ける。
    // 数値(window.__morph.e3): D・fk・ox・oy = 第1版と同じ / T = 1部屋を抜ける秒数 / acc = 窓の所の速さの山(0〜1)/ rollK = 進む角に対する 回る角 / r = 骨の半径 /
    //   wg・w0・wmin・wmaxL = 太さのつぶし方(指数・基準・最小・最大 px)/ ap = 絞り / zfK = ピントの深さ(芯までの距離に対して)/ fogA・fogB = 霧(同じく)/
    //   ga = 粒の半径 px / gs0・gs1 = 線が消える ぼけの半径 px / gk = 散る半径の倍率 / dens = 粒の濃さ / tex = ピントの合った骨に乗せる粒の割合 / smooth = 1 で なめらかな ぼけ(見比べ用)/
    //   steer = 向きを変える速さ / boost = 押し続けた時の速さの上乗せ(倍)/ stat = 確認用の読み出し
    if (E3V >= 2) {
      // 第3版(2026-12-01 本人「粒子じゃなくて 線のアウトラインも使えばいいんじゃない?」「3D の部分は 透けてていいんじゃないか?」): 動きと指の応答は 第2版のまま。描き方だけ替える。
      //   out = 1: 骨を 筒の輪郭(両側の縁の 2本の線)で描く / wl = 線の半分の幅 px / nodeK = 節の丸の半径 ÷ 骨の半径(0 = 丸なし。輪郭が交差する)/ hide = 1: 隠線(?end=3d&hide=1)/
      //   ring = 1: 手前の骨(半分の幅が ringW px より大きい)に 輪切りの輪を ringN 本 / grain = 1: ピントの外で 線がほどけて粒が散る(gd = 粒の数)。r は 骨の半径(輪郭が 2本に読める太さにした)
      //   nodeK = 1: 骨と同じ太さの丸で 継ぎ目を閉じる(透ける版の既定)/ joint = 1: 隠線の時の 継ぎ目の始末 / ext = 丸も始末も無い時に 骨を頂点の先へ伸ばす長さ(骨の半径の何倍か)/
      //   zn・wcap・fogA = 出さない骨の決まり(視点に近い・幅が画面の短辺の wcap 倍より太い・芯より奥)。骨は 1本まるごと 出すか出さないか。
      //   clip = 0(既定): 1コマで切り替わる / 1・2・3 = 見比べ用の消し方(&clip=a・b・c。下の 第4版の所)。tfade・tfN = 縮む秒数 / zcB・znB・wcapB・fogAB = b の境目 / bigC = c で縮める 大きさ(半分の幅 × 長さ px²)/ fsm = 1: 陰の段の直し(&grad=0 で 0)
      // 第4版(2026-12-01 本人「隠す版かなぁ?これの陰影に 粒子というか Particle 系の表現使うとか?」): ?end=3d = 隠す版 + 粒の陰影。透ける版は ?end=3d&hide=0。
      //   &shade=0 = 陰影なし(第3版の隠す版と同じ絵)。何も付けない時は SHADE_DEF。lt・prof・pmin・lx/ly/lz = 光の種類・陰の付け方・影の中の いちばん薄い所の濃さ・平行の光の向き / kx/ky/kz = 視線ごとに決まった光の向き(右・上・手前)
      //   shA・shB・shC = 丸み・奥行き(正 = 手前が濃い)・継ぎ目の効き / spill = 1: 粒が 輪郭の外へ こぼれる / cell = 粒の升 px / rho = 粒の半径 px / gmin = 粒を置く骨の 半分の幅の下限 px / shZ0・shZ1 = 奥行きの陰の 始まりと終わり(芯までの距離に対して)
      if (E3V === 3) {
        const qs3 = new URLSearchParams(location.search), hd = qs3.get('hide') !== '0', SHADE_DEF = 'e';
        // 陰の付け方(?end=3d&shade=…): e = 影の側の 輪郭の縁が濃い・光は 視線ごとに決まった向き(左上・真横寄り。採用)/ e0 = e の直す前(光が 視点の座標に固定)/ q = 境目が濃い粒・平行の光 / p = 境目が濃い粒・入れ子の芯に置いた点の光 / ab・a・b・c = 前の 全面の粒(見比べ用)/ 0 = 陰影なし
        // 値: [丸みの効き, 奥行きの効き, 継ぎ目の効き, 光(2 = 視線ごと / 1 = 点 / 0 = 平行), 付け方(0 全面 / 1 境目が濃い / 2 縁が濃い)]
        const pre: Record<string, number[]> = { p: [1, 0, 0, 1, 1], q: [1, 0, 0, 0, 1], e: [1, 0, 0, 2, 2], e0: [1, 0, 0, 0, 2], ab: [0.75, 0.45, 0, 0, 0], a: [1, 0, 0, 0, 0], b: [0, 0.8, 0, 0, 0], c: [0, 0, 1, 0, 0] };
        const k3 = (hd ? pre[qs3.get('shade') ?? SHADE_DEF] : null) ?? [0, 0, 0, 0, 0];
        // 動き(2026-12-02 連続コマで比べた。記録は /home/claude/panel/out_end3d_v6.txt): &clip=a = 切り替わる骨が 継ぎ目へ縮む・継ぎ目から伸びる(丸い頭)/ b = 出す・出さない の境目を 手前は 視点のすぐ前まで広げる / c = a を 大きい物と 手前の物だけ(手前は 0.1秒)/ 無し・0 = 1コマで切り替わる(2768280 のまま。既定)
        //   a・b・c は どれも 1コマの消え方より 目立つ破綻(手前の太い骨の 途中の丸い頭・宙の短い棒・画面を覆う太い帯)が出たので、既定にしていない。見比べ用。
        // 陰の段の直し(2026-12-02): &grad=0 = 直す前(継ぎ目の玉の中が 球の薄い陰のまま・縮みの度合いが 小片ごとに一定)
        E3Q.clip = ({ a: 1, b: 2, c: 3 } as Record<string, number>)[qs3.get('clip') ?? ''] ?? 0; E3Q.fsm = qs3.get('grad') === '0' ? 0 : 1;
        // 視点の道(2026-12-02 本人「カメラというか画面というかに ぶつかった柱が パッと消えちゃうから、ぶつからないようにした方がいいかも?」。記録は /home/claude/panel/out_end3d_v7.txt):
        //   &path=0 = 直す前(視点を 軸から off = 0.19 rad 横へ ずらしていた。五角形の窓の 内接円の半径 ≈ 0.19 rad と ほぼ同じなので、窓を抜けるたびに 縁の骨を かすめ、近い骨の決まり zn・wcap で 1コマで消していた)
        //   無し・1 = 部屋の中心と 窓(五角形)の中心を結ぶ 軸から offP だけ ずらした道を通る(縁の骨まで 0.12 rad 以上 空く)。骨は 視点に近づかないので、近い骨の決まり(zn・wcap)で 骨を消さない(手前で切れる所は 画面の外)。
        //   指・マウスは 向きだけを変え(置いた所の方を 見る。離すと 道の向きへ戻る)、押し続ける・タップは 道に沿って 速く・1部屋 進む。位置は 道の上のまま
        E3Q.path = qs3.get('path') === '0' ? 0 : 1;
        // 奥(2026-12-02 本人「v7では 今度は 奥が消えているね」。記録は /home/claude/panel/out_end3d_v8.txt): 道の版(path)の時だけ効く。&deep=0 = v7 のまま。
        //   (1) 芯の穴: 視点が 輪(10部屋)の軸の すぐそばを通るので、窓の列を まっすぐ覗く。立体射影と遠近の組み合わせでは、輪の上の窓の 見かけの大きさに 下限がある
        //       (芯の点 = 視点から 射影した空間で 距離 √(D²+1) の所。その先の窓は また大きくなるので、覗いた先は 半径 約 7.5 px の 何も無い穴 = 白)。輪は 10部屋で閉じているので、本当の骨で 奥を続けることはできない。
        //       代わりに、穴の中へ、穴のまわりの輪(半径 dpA×R〜dpA×R/dpL)の骨を 芯の点を中心に 縮めて入れ、それを 画素 1つ以下まで 繰り返す(入れ子の写し。1段で dpL 倍)。写しの骨は 縁の線 1本(陰影なし)
        //   (2) 霧の境目: 芯より奥の側の骨は、同じ視線の上で いちばん小さく見える所の 何倍に見えるか(シェーダーの e3Gr)が tpA を超えると 筒が細り(tpB で 線 1本)、線も tpB〜tpC で 細って消える。
        //       骨を 1本まるごと 出し入れしない(前は 奥行き z > 1.15 × √(D²+1) の骨を 1コマで消していた。z で切ると、無限遠の近くの 大きく見える骨が 混ざって 画面の中ほどで 1コマで消えた)
        E3Q.deep = E3Q.path && qs3.get('deep') !== '0' ? 1 : 0;
        Object.assign(E3Q, { out: 1, r: 0.014, wl: 0.5, nodeK: hd ? 0 : 1, hide: hd ? 1 : 0, wcap: hd ? 0.11 : 0.06, ring: 0, grain: 0, ga: 0.6, shA: k3[0], shB: k3[1], shC: k3[2], lt: k3[3], prof: k3[4] }); // wcap: 隠線の版は 手前の太い骨も 帯として読めるので 広めに出す。透ける版は 対に読める太さまで
      }

      const Q = E3Q, CA = 0.6283185307179586, uO = U('uE3O'), uS = U('uE3S'), uT = U('uE3T'), uU = U('uE3U'), uL = U('uE3L'), nrg = new Int32Array(1200), vfl = new Uint8Array(600), ncp = new Int32Array(1200), av = new Float32Array(1200), an = new Uint8Array(1200), rs = new Uint8Array(1200).fill(2), zq = [0, 0, 0], vc = new Uint8Array(600), vcP = new Uint8Array(600), wtm = new Float32Array(1200), jW = new Float32Array(600), jE = new Int32Array(600), jW2 = new Float32Array(600), jE2 = new Int32Array(600);
      let e3Last = -1e9;
      const uM = U('uE3M'), uW = U('uE3W'), uF = U('uE3F');
      const uK = U('uE3K'), uJ = U('uE3J'), srcE = new Uint8Array(1200), sxa = new Float32Array(10800), cpE: number[] = [];
      // 軸: 小部屋の中心 C[0] を 原点(南極)に、隣の中心を その手前(+z)に置く
      { const a = C[0]; let b: number[] = C[1], bd = -2; for (let k = 1; k < 120; k++) { const d = d4(a, C[k]); if (d < 0.9999 && d > bd) { bd = d; b = C[k]; } }
        const m = new Float64Array(16); const rows = [[0.31, 0.83, 0.22, 0.41], [0.17, -0.29, 0.91, 0.23], b, a.map((v) => -v)];
        // 行の順: w(−a), z(b), x, y の順に 直交させてから 並べ直す
        const t = new Float64Array(16); [rows[3], rows[2], rows[0], rows[1]].forEach((r, i) => { for (let j = 0; j < 4; j++) t[i * 4 + j] = r[j]; }); orth(t);
        for (let j = 0; j < 4; j++) { m[j] = t[8 + j]; m[4 + j] = t[12 + j]; m[8 + j] = t[4 + j]; m[12 + j] = t[j]; }
        R0 = m; }
      const blkT = new Float32Array(5120 * 4), einfo = new Float32Array(2048 * 4), nsg = new Int32Array(1200), ngr = new Float32Array(1200);
      let free = false, hold2 = 0, extra = 0, Ko = I4();
      const turn2 = (dl: M4) => { const A = mm(Ko, Ri); Ru = orth(mm(mm(mm(tr(A), dl), A), Ru)); Rw = mm(mm(A, Ru), R0); };
      let tap2: { T: number[]; v: number[]; ang: number; t0: number; done: number } | null = null;
      const tang = (d: number[]) => { const n = Dc * Dc + 1, cd = Dc * d[2], T = [(2 * d[0]) / n, (2 * d[1]) / n, (2 * d[2] * n - 4 * Dc * cd) / (n * n), (4 * cd) / (n * n)], tn = Math.hypot(T[0], T[1], T[2], T[3]); return T.map((v) => v / tn); };
      const ray2 = (x: number, y: number) => { const d = [(x - (vw / 2 + Q.ox * vw)) / f, -(y - (vh / 2 + Q.oy * vh)) / f, -1], n = Math.hypot(d[0], d[1], d[2]); return [d[0] / n, d[1] / n, d[2] / n]; };
      const toward = (T: number[], Tf: number[]) => { const c = Math.max(-1, Math.min(1, d4(T, Tf))), v = Tf.map((x, i) => x - c * T[i]), vn = Math.hypot(v[0], v[1], v[2], v[3]); return { ang: Math.acos(c), v: vn > 1e-9 ? v.map((x) => x / vn) : null }; };
      let lkx = 0, lky = 0, adv = 0, tapP: { x: number; y: number; t0: number; done: number } | null = null; // 道の版: 見る向き(画面の右・上へ rad)・道に沿って 余分に進んだ角
      const lean = (x: number, y: number) => { const d = ray2(x, y), h = Math.hypot(d[0], d[1]) || 1, a = Math.atan2(Math.hypot(d[0], d[1]), -d[2]) * Q.lkG; return [(d[0] / h) * a, (d[1] / h) * a]; }; // 画面の その点の方を 見る向き
      e3Tap = (x, y) => { if (Q.path) { const l = lean(x, y); tapP = { x: l[0], y: l[1], t0: now, done: 0 }; return; } const T = tang(ray2(x, y)), r = toward(T, tang([0, 0, -1])); tap2 = { T, v: r.v ?? T, ang: r.v ? r.ang : 0, t0: now, done: 0 }; free = true; };
      e3Frame = (dtl, dt, tracking) => {
        if (dtl < 72) { Ru = I4(); tap2 = null; free = false; hold2 = 0; extra = 0; lkx = lky = adv = 0; tapP = null; }
        const tau = Math.max(0, dtl - 72), live = dtl >= 72 && dtl < 84, PT = Q.path > 0;
        if (PT) { // 道の版の 指・マウス: 向きだけ(上限なしの回しではなく、置いた点の方へ 傾ける)。進むのは 道に沿って
          let tx = 0, ty = 0, rate = 1.6;
          if (tapP) { const k = Math.min(1, (now - tapP.t0) / 0.8), e = k * k * (3 - 2 * k); adv += CA * (e - tapP.done); tapP.done = e; tx = tapP.x; ty = tapP.y; rate = Q.steer; if (k >= 1) tapP = null; }
          else if (tracking && live) { const l = lean(ptX, ptY); tx = l[0]; ty = l[1]; rate = Q.steer; }
          const kk = 1 - Math.exp(-dt * rate); lkx += (tx - lkx) * kk; lky += (ty - lky) * kk;
          hold2 = drawing && live ? hold2 + dt : 0;
          extra += ((hold2 > 0.2 ? Q.boost : 0) - extra) * (1 - Math.exp(-dt / 0.35));
          adv += (CA / Q.T) * extra * dt;
        }
        Dc = Q.D; f = Q.fk * Math.min(vw, vh);
        const L0 = Math.hypot(Dc, 1), thc = 2 * Math.atan(Dc);
        const u = tau / Q.T, uc = (((thc - CA / 2) / CA) % 1 + 1) % 1;
        const phi = CA * (u + (Q.acc * Math.sin(6.2831853 * (u - uc))) / 6.2831853) + Q.ph0 + (PT ? adv : 0);
        Ri = mm(rotP([0, 0, 0, -1], [0, 0, 1, 0], phi), rotP([1, 0, 0, 0], [0, 1, 0, 0], Q.rollK * phi + Q.rollPh));
        const Tf = tang([0, 0, -1]), c = xc();
        Ko = rotP(c, tang([Math.cos(Q.offA), Math.sin(Q.offA), 0]), PT ? Q.offP : Q.off); // 視点を 軸から 横へ ずらす(軸の真上を進むと、左右対称の 花の図になる。ずらすと、窓の 片側の骨が すぐそばを通る)
        Rw = mm(mm(mm(Ko, Ri), Ru), R0);
        if (PT) { const a = Math.hypot(lkx, lky); if (a > 1e-6) Rw = mm(mm(mm(rotP(tang([lkx / a, lky / a, 0]), Tf, a), Ko), Ri), R0); } // 見る向き: 視点の位置(c)を 動かさない回り
        else if (tap2) { // タップ: 0.8秒で、その向きへ 向きを変えながら 1部屋ぶん 余分に進む
          const k = Math.min(1, (now - tap2.t0) / 0.8), e = k * k * (3 - 2 * k), de = e - tap2.done; tap2.done = e;
          if (tap2.ang > 1e-4) turn2(rotP(tap2.T, tap2.v, tap2.ang * de));
          turn2(rotP([0, 0, 0, -1], [0, 0, 1, 0], CA * de));
          if (k >= 1) tap2 = null;
        } else if (tracking && live) { // 指・マウスの向きへ 曲がる
          const r = toward(tang(ray2(ptX, ptY)), Tf);
          if (r.v && r.ang > 2e-3) { turn2(rotP(tang(ray2(ptX, ptY)), r.v, r.ang * (1 - Math.exp(-dt * Q.steer)))); free = true; }
        } else if (free) { // 離した後: いちばん前にある 部屋の中心へ 向きを直す(部屋の中心を 次々に通る道へ戻る)
          let bs = -2, bT: number[] | null = null;
          for (let k = 0; k < 120; k++) { const X = mv(Rw, C[k]), d = d4(X, c); if (d > 0.9435 || d < 0.5) continue; const T = X.map((v, i) => v - d * c[i]), tn = Math.hypot(T[0], T[1], T[2], T[3]), sc = d4(T, Tf) / tn; if (sc > bs) { bs = sc; bT = T.map((v) => v / tn); } }
          if (bT) { const r = toward(bT, Tf); if (r.v && r.ang > 1e-4) turn2(rotP(bT, r.v, r.ang * (1 - Math.exp(-dt * 1.6)))); }
        }
        if (!PT) hold2 = drawing && live ? hold2 + dt : 0; // 押し続ける: 速く進む
        if (!PT) extra += ((hold2 > 0.2 ? Q.boost : 0) - extra) * (1 - Math.exp(-dt / 0.35));
        if (!PT && extra > 1e-3) { turn2(rotP([0, 0, 0, -1], [0, 0, 1, 0], (CA / Q.T) * extra * dt)); free = true; }
        // 骨ごとの表: 線に使う枚数(画面での長さで 8〜64)と、砂の粒の数(墨の量 × ピントからの外れ)。16枚の組を 骨に配る
        const zf = Q.zfK * L0, fogA = Q.fogA * L0, fogB = Q.fogB * L0, mn = Math.min(vw, vh), wm = Q.wmax * mn;
        for (let i = 0; i < 600; i++) { const v = V[i]; for (let k = 0; k < 4; k++) RV[i * 4 + k] = Rw[k * 4] * v[0] + Rw[k * 4 + 1] * v[1] + Rw[k * 4 + 2] * v[2] + Rw[k * 4 + 3] * v[3]; }
        const cx = vw / 2 + Q.ox * vw, cy = vh / 2 + Q.oy * vh, sx = [0, 0, 0], sy = [0, 0, 0], ww = [0, 0, 0], sbb = [0, 0, 0];
        let segSum = 0, grSum = 0, nvis = 0;
        const cB = Q.out && Q.clip === 2, zc = cB ? Q.zcB : 0.2, znU = cB ? Q.znB : Q.zn, wcU = cB ? Q.wcapB : Q.wcap, fogU = cB ? Q.fogAB * L0 : fogA; // 出す・出さない の境目(clip = b・c は 別の値)
        const snap = dtl < 72 || dtl < e3Last - 1e-4 || dtl - e3Last > 0.25; e3Last = dtl; // 時刻が飛んだ時・入りの前は、伸び縮みを飛ばして そろえる
        vfl.fill(0); vcP.set(vc); vc.fill(0);
        if (Q.deep) srcE.fill(0);
        jW.fill(0); jE.fill(-1); jW2.fill(0); jE2.fill(-1);
        for (let e = 0; e < 1200; e++) {
          const i = E[e][0] * 4, j = E[e][1] * 4;
          let near = false, far = false, mrg = 0, zmin = 1e9, zmaxB = 0, nn = 0, smin = 1e9;
          zq[0] = zq[1] = zq[2] = 1e9;
          for (let q = 0; q < 3; q++) {
            const wa = LW[q], wb = LW[2 - q];
            const X0 = wa * RV[i] + wb * RV[j], X1 = wa * RV[i + 1] + wb * RV[j + 1], X2 = wa * RV[i + 2] + wb * RV[j + 2], X3 = wa * RV[i + 3] + wb * RV[j + 3];
            const wq = 1 - X3; if (wq < 4e-4) { far = true; break; }
            const z = Dc - X2 / wq; zq[q] = z; if (z < zc) { near = true; nn++; zmin = Math.min(zmin, 0.2); ww[q] = 0; sbb[q] = 0; continue; }
            zmin = Math.min(zmin, z); zmaxB = Math.max(zmaxB, z); if (Q.deep) { const sd = Math.hypot(X0 / wq, X1 / wq, X2 / wq - Dc), cz = z / sd; smin = Math.min(smin, sd <= L0 ? 1 : (1 + (X0 * X0 + X1 * X1 + X2 * X2) / (wq * wq)) / (2 * z) * cz / Math.max(L0 - Dc * cz, 1e-4)); } // 奥の見かけの倍率(シェーダーの e3Gr と同じ式)
            sx[q] = cx + (f * X0) / wq / z; sy[q] = cy - (f * X1) / wq / z;
            ww[q] = (f * Q.r) / wq / z; // 骨の本当の 半分の幅 px
            sbb[q] = Math.min(wm, f * Q.ap * Math.abs(1 / z - 1 / zf));
            mrg = Math.max(mrg, ww[q] * Math.max(1, Q.band) + sbb[q] * Math.max(1, Q.gk) + 4);
          }
          nsg[e] = 0; ngr[e] = 0; einfo[e * 4] = 0; einfo[e * 4 + 1] = 0; ncp[e] = 0;
          if (Q.out && Q.clip) {
            // 動きの直し(2026-12-02。本人が絵柄を承認した後に 連続コマで見た破綻): 骨を 1本まるごと 出す・出さない で決めているので、手前の太い骨と 芯より奥の骨が 1コマで ぱっと 現れ・消えた
            // (1コマで 画面の墨の 4割が消える所があった)。出す・出さない の決まりは そのまま(止めた絵は 前と同じ)。切り替わる時だけ、骨が 継ぎ目へ向かって 縮んで消える・継ぎ目から 伸びて現れる(tfade 秒)。
            // 縮む向き: 手前で消える骨は 遠いほうの継ぎ目へ / 奥から現れる骨は 近いほうの継ぎ目から。伸び縮みの先は、骨と同じ太さの 丸い頭で閉じる(縁の線を 宙で終わらせない)。2値のまま(薄くしない)。
            // 表(5120 + 骨の番号)に、出す区間を書く: (a0, a1, b0, b1)。まるごと出す骨は (0, 1, 2, −1)
            einfo[e * 4] = 0; einfo[e * 4 + 1] = 1; einfo[e * 4 + 2] = 2; einfo[e * 4 + 3] = -1;
            const wMax = Math.max(ww[0], ww[1], ww[2]);
            const rsn = far || zmin > fogB || zmaxB > fogU ? 2 : nn === 3 || near || zmin < znU || wMax > wcU * mn ? 1 : 0, tg = rsn ? 0 : 1;
            if (rsn) rs[e] = rsn;
            if (!tg) wtm[e] = 0;
            if (snap || Q.clip === 2) av[e] = tg; // b: 縮めない(1コマで切り替える)
            else if (Q.clip === 3 && av[e] !== tg && (av[e] === 0 || av[e] === 1) && rsn !== 1 && rs[e] === 2 && wMax * Math.min(Math.hypot(sx[2] - sx[0], sy[2] - sy[0]), vw + vh) < Q.bigC) av[e] = tg; // c: 奥の 小さい出入りは 1コマで、大きい物だけ 縮める
            else if (av[e] !== tg) {
              let go = true;
              if (av[e] === 0 || av[e] === 1) { // 切り替わりの始まりに、残す側の端を決める
                if (tg && rs[e] === 2) {
                  // 奥から現れる骨は、すでに骨が出ている継ぎ目から 伸ばす(どこにも つながっていない所から 伸ばすと、窓の中に 丸い粒が 浮いて見えた)。どちらの端も まだなら 待つ(0.4秒まで)
                  const c0 = vcP[E[e][0]] > 0, c1 = vcP[E[e][1]] > 0;
                  if (c0 || c1) an[e] = c0 && c1 ? (zq[0] <= zq[2] ? 0 : 1) : c0 ? 0 : 1;
                  else if ((wtm[e] += dt) < 0.4) go = false;
                  else an[e] = zq[0] <= zq[2] ? 0 : 1;
                } else an[e] = rs[e] === 1 ? (zq[0] >= zq[2] ? 0 : 1) : zq[0] <= zq[2] ? 0 : 1;
              }
              if (go) { const tf = Q.clip === 3 && rs[e] === 1 ? Q.tfN : Q.tfade; av[e] = tg ? Math.min(1, av[e] + dt / tf) : Math.max(0, av[e] - dt / tf); }
            }
            if (av[e] <= 0) continue;
            if (av[e] < 1) {
              const k = av[e] * av[e] * (3 - 2 * av[e]); // 出入りの緩急
              if (an[e] === 0) { einfo[e * 4 + 1] = k; vfl[E[e][0]] = 1; } else { einfo[e * 4] = 1 - k; vfl[E[e][1]] = 1; }
              const sgc = rs[e] === 1 ? 64 : 16;
              ncp[e] = 8; nrg[e] = 0; nsg[e] = sgc; segSum += sgc + 8; nvis++;
              continue;
            }
            vfl[E[e][0]] = 1; vfl[E[e][1]] = 1; vc[E[e][0]]++; vc[E[e][1]]++;
          } else {
          if (far || zmin > fogB || nn === 3) continue; // 3点とも 視点の後ろ・すぐ前の骨は 出さない
          if (Q.out) {
            // 第3版: 骨は 1本まるごと 出すか 出さないか(2026-12-01 本人「透けるやつは 結構な箇所で うまくつながってないな」: 骨の途中で切ると、縁の線が 宙で終わる・切れ端が浮く)。
            // 出さない骨: 視点に近すぎる(zn)・縁の 2本が 離れすぎて 対に読めない(半分の幅が wcap より大きい)・芯より奥(fogA。その先は また大きくなる側)。
            // 出す骨が 1本でも つながる頂点には 印を付け、そこに 節の丸を置く(となりの骨が出ない端も、丸で閉じる)
            if (PT ? (Q.deep ? smin > Q.tpC : zmaxB > fogA) : near || zmin < Q.zn || zmaxB > fogA || Math.max(ww[0], ww[1], ww[2]) > Q.wcap * mn) continue; // 道の版: 視点に近い骨も 出す(手前の切れ目は 画面の外。シェーダーの ZN で切る)
            vfl[E[e][0]] = 1; vfl[E[e][1]] = 1;
          }
          }
          let len = 300, wI = Math.max(ww[0], ww[1], ww[2]), sB = Math.max(sbb[0], sbb[1], sbb[2]), cw = 0;
          if (!near) {
            const l1 = Math.hypot(sx[1] - sx[0], sy[1] - sy[0]), l2 = Math.hypot(sx[2] - sx[1], sy[2] - sy[1]); len = l1 + l2; mrg += 0.15 * len;
            if (Math.max(sx[0], sx[1], sx[2]) < -mrg || Math.min(sx[0], sx[1], sx[2]) > vw + mrg || Math.max(sy[0], sy[1], sy[2]) < -mrg || Math.min(sy[0], sy[1], sy[2]) > vh + mrg) continue;
            wI = ww[1]; sB = sbb[1];
            const a1 = l1 * (ww[0] + ww[1] + 0.3), a2 = l2 * (ww[1] + ww[2] + 0.3), m = a1 / Math.max(1e-6, a1 + a2); // 墨の量の、手前半分の割合
            cw = Math.max(-0.95, Math.min(0.95, (0.5 - m) / Math.max(0.02, m * (1 - m))));
          }
          const sg = len > 140 ? 64 : len > 56 ? 32 : len > 20 ? 16 : 8;
          const bl = Math.min(1, Math.max(0, (sB - Q.gs0) / Math.max(0.01, Q.gs1 - Q.gs0))), fg = 1 - Math.min(1, Math.max(0, (zmin - fogA) / (fogB - fogA)));
          const gr = Q.ga * Math.min(2, Math.max(0.8, 0.8 + 0.3 * wI)), ll = Math.min(len, 1.5 * (vw + vh)), nk = Math.min(1, Math.max(0, (wI - Q.nk0) / Q.nk1)); // 細い奥の骨には 帯の粒を乗せない(粒は 手前の骨に回す)
          const g = Q.out ? (Q.grain ? Math.min(6000, Q.gd * ll * bl * fg) : 0) : Q.smooth ? 0 : Math.min(6000, ((Q.dens * ll * 2 * (wI * Q.band + 0.4) * nk) / (Math.PI * gr * gr) + Q.tex * ll * (0.3 + bl)) * fg);
          nrg[e] = Q.out && Q.ring && !near && wI > Q.ringW ? 8 * Q.ringN : 0;
          nsg[e] = sg; ngr[e] = g; einfo[e * 4] = 1; einfo[e * 4 + 1] = cw; segSum += sg + nrg[e]; grSum += g; nvis++;
          if (Q.deep) { srcE[e] = near ? 0 : 1; for (let q = 0; q < 3; q++) { sxa[e * 9 + q * 3] = sx[q]; sxa[e * 9 + q * 3 + 1] = sy[q]; sxa[e * 9 + q * 3 + 2] = ww[q]; } }
          if (Q.out && Q.fsm) for (let q = 0; q < 3; q += 2) { const v = E[e][q >> 1]; if (ww[q] > jW[v]) { jW2[v] = jW[v]; jE2[v] = jE[v]; jW[v] = ww[q]; jE[v] = e * 2 + (q >> 1); } else if (ww[q] > jW2[v]) { jW2[v] = ww[q]; jE2[v] = e * 2 + (q >> 1); } } // 頂点ごとに いちばん太い骨と その端(継ぎ目の玉の陰に使う)
        }
        if (Q.out) for (let v = 0; v < 600; v++) { einfo[(1200 + v) * 4] = vfl[v]; einfo[(1200 + v) * 4 + 1] = jE[v] < 0 ? 0 : (jE[v] >> 1) + 1; einfo[(1200 + v) * 4 + 2] = jE[v] & 1; einfo[(1200 + v) * 4 + 3] = jE2[v] < 0 ? 0 : ((jE2[v] >> 1) + 1) * (jE2[v] & 1 ? -1 : 1); }
        const nodeT = !Q.out ? [] : Q.nodeK >= 1 ? [0] : Q.hide && Q.joint ? [1, 2] : [], nodeB = 38 * nodeT.length; // 節の丸: 600個を 16個ずつの組で(隠線の時の 継ぎ目の始末は 2種類)
        // 奥(deep): 芯の点(輪の上で 見かけの大きさが いちばん小さい所)と、そこを囲む 何も無い穴の半径。穴の中へ、まわりの骨の 縮めた写しを 入れ子に入れる(上の「奥」の説明)
        let kCx = 0, kCy = 0, Rh = 0, nCL = 0; cpE.length = 0;
        if (Q.deep) {
          const A = mm(Rw, tr(mm(Ri, R0))), at = (th: number) => { const X = mv(A, [0, 0, Math.sin(th), -Math.cos(th)]), wq = 1 - X[3], z = Dc - X[2] / wq; return { X, wq, z, k: wq < 1e-3 || z < 0.3 ? -1 : wq * z }; };
          let bth = 0, bk = -1;
          for (let k = 0; k < 360; k++) { const r = at((k * Math.PI) / 180); if (r.k > bk) { bk = r.k; bth = (k * Math.PI) / 180; } }
          for (let st = Math.PI / 360; st > 1e-5; st /= 2) for (const th of [bth - st, bth + st]) { const r = at(th); if (r.k > bk) { bk = r.k; bth = th; } }
          const K = at(bth); kCx = cx + (f * K.X[0]) / K.wq / K.z; kCy = cy - (f * K.X[1]) / K.wq / K.z;
          const dl = (e: number) => { let m = 1e9; for (let q = 0; q < 2; q++) { const ax = sxa[e * 9 + q * 3], ay = sxa[e * 9 + q * 3 + 1], bx = sxa[e * 9 + q * 3 + 3], by = sxa[e * 9 + q * 3 + 4], vx = bx - ax, vy = by - ay, l2 = vx * vx + vy * vy, t = l2 > 1e-9 ? Math.max(0, Math.min(1, ((kCx - ax) * vx + (kCy - ay) * vy) / l2)) : 0; m = Math.min(m, Math.hypot(ax + vx * t - kCx, ay + vy * t - kCy) - Math.max(sxa[e * 9 + q * 3 + 2], sxa[e * 9 + q * 3 + 5])); } return m; };
          let rm = 1e9; for (let e = 0; e < 1200; e++) if (nsg[e] && srcE[e]) rm = Math.min(rm, dl(e));
          Rh = rm - 0.3;
          if (Rh > 1.5 && kCx > -Rh && kCy > -Rh && kCx < vw + Rh && kCy < vh + Rh) {
            for (let e = 0; e < 1200; e++) if (nsg[e] && srcE[e] && dl(e) < (Q.dpA * Rh) / Q.dpL + 1) cpE.push(e);
            for (let r = Rh; r > 0.35 && nCL < 12; r *= Q.dpL) nCL++;
          } else Rh = 0;
        }
        Q.dpN = cpE.length * nCL;
        const NB = 4864 - nodeB - cpE.length * nCL, room = NB * 16 - segSum - nvis * 16, gk = grSum > room ? Math.max(0, room) / grSum : 1;
        blkT.fill(0);
        let bi = 0, used = 0;
        for (let e = 0; e < 1200 && bi < NB; e++) {
          if (!nsg[e]) continue;
          const nb = Math.min(NB - bi, Math.ceil((nsg[e] + nrg[e] + ncp[e] + ngr[e] * gk) / 16)), nq = nb * 16; used += nq;
          for (let k = 0; k < nb; k++, bi++) { blkT[bi * 4] = e; blkT[bi * 4 + 1] = k; blkT[bi * 4 + 2] = Math.min(nsg[e], nq) + 1000 * nrg[e] + (ncp[e] ? 100000 : 0); blkT[bi * 4 + 3] = nq; }
        }
        for (const ty of nodeT) for (let k = 0; k < 38; k++, bi++) { blkT[bi * 4] = -1 - k * 16; blkT[bi * 4 + 1] = ty; blkT[bi * 4 + 3] = 16; }
        for (let lv = 1; lv <= nCL; lv++) for (const e of cpE) if (bi < 4864) { blkT[bi * 4] = e + 2048 * lv; blkT[bi * 4 + 1] = 0; blkT[bi * 4 + 2] = 8; blkT[bi * 4 + 3] = 16; bi++; } // 入れ子の写し(lv 段め): 骨 1本 = 8枚
        Q.stat = [nvis, segSum, Math.round(grSum), +gk.toFixed(3), bi, +phi.toFixed(3)];
        gl!.activeTexture(gl!.TEXTURE6); gl!.bindTexture(gl!.TEXTURE_2D, gaskTex);
        gl!.texSubImage2D(gl!.TEXTURE_2D, 0, 0, 5, 1024, 2, gl!.RGBA, gl!.FLOAT, einfo);
        gl!.texSubImage2D(gl!.TEXTURE_2D, 0, 0, 8, 1024, 5, gl!.RGBA, gl!.FLOAT, blkT);
        gl!.activeTexture(gl!.TEXTURE0);
        for (let i = 0; i < 16; i++) r32[i] = Rw[i];
        gl!.uniform4fv(uR, r32);
        gl!.uniform4f(uC, Dc, f, zf, Q.ap);
        gl!.uniform4f(uP, Q.r, Q.ox * vw, Q.oy * vh, wm);
        gl!.uniform4f(uQ, 0, 0, 0, 0);
        gl!.uniform4f(uM, Q.out ? 3 : 2, Q.ga, Q.gs0, Q.gs1);
        if (Q.out) gl!.uniform4f(uO, Q.wl, Q.nodeK >= 1 ? Q.nodeK : 0, Q.hide ? 1 : 0, Q.grain ? 1 : 0);
        e3Hide = !!Q.out && !!Q.hide;
        if (Q.out) { const on = Q.hide ? 1 : 0; gl!.uniform4f(uS, Q.shA * on, Q.shB * on, Q.shC * on, Q.spill); gl!.uniform4f(uT, Q.cell, Q.rho, Q.gmin, 0.2709185204562205 / Q.r); const lv3 = Q.lt > 1.5 ? [Q.kx, Q.ky, Q.kz] : [Q.lx, Q.ly, Q.lz], ln = Math.hypot(lv3[0], lv3[1], lv3[2]) || 1; gl!.uniform4f(uU, Q.lt, Q.prof, Q.pmin, Q.fsm); gl!.uniform4f(uL, lv3[0] / ln, lv3[1] / ln, lv3[2] / ln, 0); }
        if (Q.out) gl!.uniform4f(uW, 0.05, Q.nodeK >= 1 || (Q.hide && Q.joint) ? 0 : Q.ext, Q.shZ0 * L0, Q.shZ1 * L0); else gl!.uniform4f(uW, Q.band, Q.w0, Q.wmin, Q.wmaxL);
        gl!.uniform4f(uF, Q.out ? 1e4 : fogA, Q.out ? 1e5 : fogB, Q.smooth ? 1 : 0, Q.gk);
        if (Q.out) { gl!.uniform4f(uK, kCx, kCy, Q.dpL, Q.dpA); gl!.uniform4f(uJ, Rh, Q.deep ? Q.tpA : 0, Q.deep ? Q.tpB : 0, Q.deep ? Q.tpC : 0); }
      };
    }
  }
  // LP: 下の情報の面の枠線(線分の一覧)。送ると、粒がこの線に組み直る。
  const FR_W = 256, FR_H = 1, frBuf = new Float32Array(FR_W * FR_H * 4);
  const frmTex = gl.createTexture(), uFrmN = U('uFrmN');
  const WGX = 16, WGY = 10, wdD = new Float32Array(WGX * WGY * 2), wdV = new Float32Array(WGX * WGY * 2), wdBuf = new Float32Array(WGX * WGY * 4);
  let wdLive = false;
  gl.activeTexture(gl.TEXTURE16); gl.bindTexture(gl.TEXTURE_2D, frmTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, FR_W, FR_H + 1, 0, gl.RGBA, gl.FLOAT, new Float32Array(FR_W * (FR_H + 1) * 4)); // 2行目は、芽と植物の間の「風の場」(16×10 のます目)
  for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST);
  for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
  gl.activeTexture(gl.TEXTURE0);
  gl.uniform1i(U('uFrm'), 16);
  gl.uniform4f(uFrmN, 0, 0, 0, 0);
  // 2本の平行線(Re w = ±1)の間に、互いに接する円を詰める(デカルトの円定理。周期 2 の1区画ぶん、半径 0.0012 まで)。大きい順に並べる
  const gkCell: number[] = [];
  if (three) {
    type Cq = [number, number, number]; // 曲がり b, b × 中心(x, y)。直線は b = 0、(x, y) = 外向きの法線
    const tang = (b: number, x: number, y: number, cs: Cq[]) => cs.every(([bo, xo, yo]) => {
      const r = 1 / b, cx = x / b, cy = y / b;
      if (bo === 0) return Math.abs((xo < 0 ? cx + 1 : 1 - cx) - r) < 1e-7 * Math.max(1, r) + 1e-10;
      return Math.abs(Math.hypot(cx - xo / bo, cy - yo / bo) - (r + 1 / bo)) < 1e-7 * Math.max(1, r + 1 / bo);
    });
    const fill = (a: Cq, b: Cq, c: Cq, dep: number) => {
      const b4 = a[0] + b[0] + c[0] + 2 * Math.sqrt(Math.max(0, a[0] * b[0] + b[0] * c[0] + c[0] * a[0]));
      if (1 / b4 < 0.0012 || dep > 40) return;
      const sx = a[1] * b[1] - a[2] * b[2] + b[1] * c[1] - b[2] * c[2] + c[1] * a[1] - c[2] * a[2];
      const sy = a[1] * b[2] + a[2] * b[1] + b[1] * c[2] + b[2] * c[1] + c[1] * a[2] + c[2] * a[1];
      const rr = Math.hypot(sx, sy), qx = Math.sqrt(Math.max(0, (rr + sx) / 2)), qy = (sy < 0 ? -1 : 1) * Math.sqrt(Math.max(0, (rr - sx) / 2));
      for (const sg of [1, -1]) {
        const x = a[1] + b[1] + c[1] + 2 * sg * qx, y = a[2] + b[2] + c[2] + 2 * sg * qy;
        if (tang(b4, x, y, [a, b, c])) { const d: Cq = [b4, x, y]; gkCell.push(x / b4, y / b4, 1 / b4); fill(a, b, d, dep + 1); fill(b, c, d, dep + 1); fill(a, c, d, dep + 1); return; }
      }
    };
    gkCell.push(0, 0, 1);
    fill([0, -1, 0], [1, 0, 0], [1, 0, 2], 0); fill([0, 1, 0], [1, 0, 0], [1, 0, 2], 0);
    const idx = Array.from({ length: gkCell.length / 3 }, (_, i) => i).sort((i, j) => gkCell[j * 3 + 2] - gkCell[i * 3 + 2]);
    const cp = gkCell.slice(); idx.forEach((i, k) => { gkCell[k * 3] = cp[i * 3]; gkCell[k * 3 + 1] = cp[i * 3 + 1]; gkCell[k * 3 + 2] = cp[i * 3 + 2]; });
  }
  let gkTau = -0.6, gkTauV = 0.1333, gkKey = '', gkRes: [number, number] = [0, 0];
  const GASK_OLD = new URLSearchParams(location.search).get('gask') === 'old', GKLN_JS = Math.log(321.9968943799899);
  let gkPh = 0, gkD = 0, gkSpd = GKLN_JS / 7.0;
  // ---- 字の層(試し ?type=1 だけ)。網の場面(72〜84秒)で、細い長体の字の列を、網の円が切り抜く(TYPE_FS)。
  // 字は図形として扱う: 列ごとに原文の別の所から、語の途中で切り出す(文として続けて読ませない)。和訳は付けない。
  // 書体は Big Shoulders Display ExtraLight(SIL OFL 1.1。/lab/type/)。仮。書体と文は本人が決める
  // ?type=1: 止め絵 A のまま(行に語を組む)。?type=2: P5 の写し(字で面を作る。行間を詰め、1行は数字で語の空き無し、字間で両端までばらす)
  // ?type=3・4・5: 字を網の中に住まわせる(TYPE3_FS: 詰める・縁に流す・折る)
  const TYPE_MODE = three && !GASK_OLD ? ({ '1': 1, '2': 2, '3': 3, '4': 4, '5': 5 } as Record<string, number>)[new URLSearchParams(location.search).get('type') ?? ''] ?? 0 : 0;
  const TYPE_A = TYPE_MODE > 0;
  const TYPE_SRC = 'SSIBILITY OF ANOTHER OBJECT EVERY STRUCTURE THE POSSIBILITY OF ANOTHER ORDER WHAT WE PERCEIVE AS NECESSARY MAY BE NOTHING MORE THAN AN ARRANGEMENT ';
  let typeE = 0, typeOk = false, typeW = 0, typeH = 0;
  // 字の層(試し ?type=p1〜p9): P1〜P9 の紙。読み込みは、付けた時だけ
  const TYPE_Q = new URLSearchParams(location.search).get('type') ?? '';
  const TYPE_P = three ? (TYPE_Q === 'weave' ? 10 : Number(/^p([1-9])$/.exec(TYPE_Q)?.[1] ?? 0)) : 0; // 1〜9: その規則で通す / 10(weave。2026-11-30 までの ?type=mix): 場面ごとに規則と語を替え、できた絵に重ねて反転する。?type=mix は、重ねを使わない版(TYPE_FORM)になった
  let tpl: PosterLayer | null = null;
  let tplMix: ((scene: number) => () => Poster) | null = null, tplScene = -1, tplWeave = false;
  let tplOk = false, tplW = 0, tplH = 0, tplTop = 0, tplBot = 0, tplK = 0, tplSeg = -1, tplAb = 1, tplLaw = 0;
  // 表現の変わり目(展開の時刻。おおよそ): 林 / しずく / 砂とクラドニ / 焼けた紙 / 針 / 植物 / 機材 / 4次元 / 管 / 銀河 / 網 / クライン
  const TPL_CUTS = [4.6, 9.5, 17.5, 21.0, 27.5, 34.5, 42.8, 56.0, 62.0, 72.0, 84.0, 99.5]; // 2026-11-30: 機材は 42.8 まで続く(実機で、4次元の字が機材にかかっていた)。管は 56〜62
  // 吸収にかける秒(次の表現ごと。並びは uLaw と同じ: 線 / しずく / 砂 / 焼けた紙 / 針 / 植物 / 機材 / 4次元 / 管 / 銀河 / 網 / クライン)
  const TPL_DUR = [1.3, 1.8, 1.6, 2.0, 1.5, 1.9, 1.5, 1.8, 1.8, 2.2, 1.4, 2.0];
  const tplProg = TYPE_P ? build(FADE_VS, TYPEP_FS) : null;
  const tplTex = tplProg ? gl.createTexture() : null;
  const tplOld = tplProg ? gl.createTexture() : null;
  const tplU = tplProg ? { rect: gl.getUniformLocation(tplProg, 'uRect'), res: gl.getUniformLocation(tplProg, 'uRes'), k: gl.getUniformLocation(tplProg, 'uK'), ab: gl.getUniformLocation(tplProg, 'uAb'), law: gl.getUniformLocation(tplProg, 'uLaw'), weave: gl.getUniformLocation(tplProg, 'uWeave') } : null;
  if (tplProg && tplTex && tplOld) {
    for (const [unit, tex] of [[gl.TEXTURE17, tplTex], [gl.TEXTURE18, tplOld]] as [number, WebGLTexture][]) {
      gl.activeTexture(unit); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
      for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR);
      for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
    }
    gl.activeTexture(gl.TEXTURE0);
    gl.useProgram(tplProg);
    gl.uniform1i(gl.getUniformLocation(tplProg, 'uTypeTex'), 17); gl.uniform1i(gl.getUniformLocation(tplProg, 'uOld'), 18); gl.uniform1i(gl.getUniformLocation(tplProg, 'uFrame'), 2);
    gl.useProgram(prog);
    import('./typeHero').then((m) => m.mountTypeHero(TYPE_P, root.dataset.base ?? '')).then((L) => { if (dead) L?.layer.dispose(); else if (L) { tpl = L.layer; tplMix = L.scene; tplWeave = L.weave; } }).catch(() => {});
  }
  // 管に刷る字(?type=mix の時だけ中身を入れる。ふだんは空の絵をつないでおく: つながないと、別の絵を字として読んでしまう)
  const tubeTex = gl.createTexture();
  let tubeOk = false;
  gl.activeTexture(gl.TEXTURE20); gl.bindTexture(gl.TEXTURE_2D, tubeTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 1, 1, 0, gl.RED, gl.UNSIGNED_BYTE, new Uint8Array(1));
  for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.activeTexture(gl.TEXTURE0);
  gl.useProgram(prog); gl.uniform1i(U('uTubeTy'), 20);
  // 3本の管に、1本ずつ別の句(本人の英文。仮)。管に沿って繰り返す。字は細い明朝の大文字
  const tubeRender = () => {
    const TW = 4096, RH = 96, c = document.createElement('canvas');
    c.width = TW; c.height = RH * 3;
    const x = c.getContext('2d')!;
    x.fillStyle = '#000'; x.fillRect(0, 0, TW, RH * 3);
    x.fillStyle = '#fff'; x.strokeStyle = '#fff'; x.lineWidth = 3; x.lineJoin = 'round'; x.textBaseline = 'alphabetic'; // 細い横画が管の小片の継ぎ目で消えるので、少し太らせる
    const rows = ['EVERY OBJECT THE POSSIBILITY OF ANOTHER OBJECT ', 'EVERY STRUCTURE THE POSSIBILITY OF ANOTHER ORDER ', 'WHAT WE PERCEIVE AS NECESSARY MAY BE NOTHING MORE THAN AN ARRANGEMENT '];
    rows.forEach((t, r) => {
      x.font = '400 118px KCaslon, serif';
      const tr = 14, adv = (ch: string) => x.measureText(ch).width + tr;
      const w = [...t].reduce((a, ch) => a + adv(ch), 0);
      const reps = Math.max(1, Math.round((TW * TUBE_FIT) / w)), sx = TW / (reps * w);
      x.save(); x.translate(0, r * RH); x.scale(sx, 1);
      let px = 0;
      for (let k = 0; k < reps; k++) for (const ch of t) { if (ch !== ' ') { x.fillText(ch, px + tr / 2, RH * 0.92); x.strokeText(ch, px + tr / 2, RH * 0.92); } px += adv(ch); }
      x.restore();
    });
    gl!.activeTexture(gl!.TEXTURE20); gl!.bindTexture(gl!.TEXTURE_2D, tubeTex);
    gl!.pixelStorei(gl!.UNPACK_FLIP_Y_WEBGL, TUBE_FLIP);
    gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.R8, gl!.RED, gl!.UNSIGNED_BYTE, c);
    gl!.pixelStorei(gl!.UNPACK_FLIP_Y_WEBGL, false);
    gl!.activeTexture(gl!.TEXTURE0);
    tubeOk = true;
  };
  const TUBE_TYPE = false; // 2026-11-30 本人「ヒモは文字なくていいや」: 管に字は刷らない(仕組みは残してある)
  const TUBE_FIT = 2.0, TUBE_FLIP = false; // 字の横の詰め具合(大きいほど、管に沿って細長い字が多く並ぶ)と、上下の向き
  // 紙の置き場所: 上はヘッダーの下から、下は送りの帯の上まで(指が届く範囲と、字の範囲をそろえる)
  const tplPt = (e: PointerEvent, r: DOMRect) => ({ x: e.clientX - r.left, y: e.clientY - r.top - tplTop, t: e.timeStamp });
  const typeProg = TYPE_A ? build(FADE_VS, TYPE_MODE >= 3 ? TYPE3_FS : TYPE_FS) : null;
  const typeTex = typeProg ? gl.createTexture() : null;
  const tyU = typeProg ? { view: gl.getUniformLocation(typeProg, 'uView'), dpr: gl.getUniformLocation(typeProg, 'uDprT'), ty: gl.getUniformLocation(typeProg, 'uTy'), res: gl.getUniformLocation(typeProg, 'uRes') } : null;
  // 版 3〜5: 字の型(A〜Z を2通り)と原文の字の番号を、それぞれ1枚の絵にする(書体が読み込まれたら1度だけ)
  let typeAtl = false;
  const typeAtlas = () => {
    typeAtl = true;
    const CELL = 320, AW = 2560, AH = 2240;
    const c = document.createElement('canvas'); c.width = AW; c.height = AH;
    const x = c.getContext('2d');
    if (!x) return;
    x.fillStyle = '#000'; x.fillRect(0, 0, AW, AH); x.fillStyle = '#fff'; x.textBaseline = 'alphabetic';
    x.font = '200 100px SokiTypeA';
    const capR = x.measureText('H').actualBoundingBoxAscent / 100 || 0.81, fsA = (0.72 * CELL) / capR;
    x.font = `200 ${fsA.toFixed(2)}px SokiTypeA`;
    for (let i = 0; i < 26; i++) {
      const ch = String.fromCharCode(65 + i), m = x.measureText(ch);
      // 0〜25: そのまま(大文字の高さは升の 0.72、基線は升の 0.86、左右の中央)
      let cx = (i % 8) * CELL, cy = Math.floor(i / 8) * CELL;
      x.fillText(ch, cx + (CELL - m.width) / 2, cy + 0.86 * CELL);
      // 26〜51: 字の外枠を升いっぱい(余白 6%)に伸ばす
      const j = 26 + i, l = m.actualBoundingBoxLeft, r = m.actualBoundingBoxRight, a = m.actualBoundingBoxAscent, d = m.actualBoundingBoxDescent;
      cx = (j % 8) * CELL; cy = Math.floor(j / 8) * CELL;
      const mg = 0.06 * CELL, sx = (CELL - 2 * mg) / Math.max(1, l + r), sy = (CELL - 2 * mg) / Math.max(1, a + d);
      x.save(); x.setTransform(sx, 0, 0, sy, cx + mg + l * sx, cy + mg + a * sy); x.fillText(ch, 0, 0); x.restore();
    }
    const g = gl!;
    const atl = g.createTexture();
    g.activeTexture(g.TEXTURE18); g.bindTexture(g.TEXTURE_2D, atl);
    g.texImage2D(g.TEXTURE_2D, 0, g.R8, g.RED, g.UNSIGNED_BYTE, c);
    g.generateMipmap(g.TEXTURE_2D);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
    for (const p of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, p, g.CLAMP_TO_EDGE);
    const S2 = TYPE_SRC.replace(/ /g, ''), ids = new Uint8Array(S2.length);
    for (let k = 0; k < S2.length; k++) ids[k] = S2.charCodeAt(k) - 65;
    const txt = g.createTexture();
    g.activeTexture(g.TEXTURE19); g.bindTexture(g.TEXTURE_2D, txt);
    g.pixelStorei(g.UNPACK_ALIGNMENT, 1);
    g.texImage2D(g.TEXTURE_2D, 0, g.R8UI, S2.length, 1, 0, g.RED_INTEGER, g.UNSIGNED_BYTE, ids);
    g.pixelStorei(g.UNPACK_ALIGNMENT, 4);
    for (const p of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, p, g.NEAREST);
    g.activeTexture(g.TEXTURE0);
  };
  if (typeProg && typeTex) {
    if (TYPE_MODE >= 3) { gl.useProgram(typeProg); gl.uniform1i(gl.getUniformLocation(typeProg, 'uAtlas'), 18); gl.uniform1i(gl.getUniformLocation(typeProg, 'uTxt'), 19); gl.useProgram(prog); }
    gl.activeTexture(gl.TEXTURE17); gl.bindTexture(gl.TEXTURE_2D, typeTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 1, 1, 0, gl.RED, gl.UNSIGNED_BYTE, new Uint8Array(1));
    for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST);
    for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
    gl.activeTexture(gl.TEXTURE0);
    gl.useProgram(typeProg); gl.uniform1i(gl.getUniformLocation(typeProg, 'uTypeTex'), 17); gl.useProgram(prog);
    const ff = new FontFace('SokiTypeA', `url(${root.dataset.base ?? ''}/lab/type/big-shoulders-display-latin-200-normal.woff2)`, { weight: '200' });
    ff.load().then((f) => { document.fonts.add(f); typeOk = true; }).catch(() => {});
  }
  // 字の型を、画面と同じ大きさの画像に刷る(画面の大きさが変わった時だけ刷り直す)。黒地に白(赤 = 字の濃さ)
  const typeRender = () => {
    typeW = cv.width; typeH = cv.height;
    const dpr = cv.width / Math.max(1, vw), mv = Math.min(vw, vh);
    const c = document.createElement('canvas'); c.width = typeW; c.height = typeH;
    const x = c.getContext('2d');
    if (!x) return;
    x.fillStyle = '#000'; x.fillRect(0, 0, typeW, typeH);
    x.font = '200 100px SokiTypeA';
    const capR = x.measureText('H').actualBoundingBoxAscent / 100 || 0.81;
    const x0 = Math.max(6, 0.016 * vw), span = vw - 2 * x0;
    const advC = new Map<string, number>(), adv = (ch: string) => { let v = advC.get(ch); if (v === undefined) { v = x.measureText(ch).width / dpr; advC.set(ch, v); } return v; };
    const setFont = (fsCss: number) => { x.font = `200 ${(fsCss * dpr).toFixed(2)}px SokiTypeA`; advC.clear(); };
    x.fillStyle = '#fff'; x.textBaseline = 'alphabetic';
    if (TYPE_MODE === 2) {
      // P5 の写し: 字で面を作る。行間を大文字の高さの 0.18 に詰めて、見出しの下から下端の手前までを字で埋める。
      // 1行は数字だけ。語の空きは入れない(字は原文から空きを抜いた流れの、別の所から取る)。字間で両端までばらし、行ごとに字間を変える
      const S2 = TYPE_SRC.replace(/ /g, ''), L2 = S2.length, at2 = (k: number) => S2[((k % L2) + L2) % L2];
      const top2 = 96, availH = Math.max(120, vh - 64 - top2), lead = 0.18;
      const capT = Math.min(0.25 * vw, 0.18 * vh), N = Math.max(3, Math.round((availH + lead * capT) / ((1 + lead) * capT)));
      const cap2 = availH / (N + (N - 1) * lead);
      setFont(cap2 / capR);
      // 行ごとの字数(画面の縦横に関わらず同じ。横長の画面では字間が広がる)。どの行も字が離れる広さにする
      // (詰めると語として読める: 試しで STRUCTURE・ORDER が読めた)。字間が大文字の高さの 0.25 より狭くなる時は、字を減らす
      const COUNTS = [6, 4, 6, 5, 6, 4, 5, 3];
      // 4字以上の語が丸ごと入る行は、始めの位置を1字ずつずらして避ける(原文の語と、つなぎ目にできやすい語)
      const WORDS = [...new Set([...TYPE_SRC.split(' ').filter((v) => v.length >= 4), 'OTHER', 'EVER', 'VERY', 'THING', 'RANGE', 'THAT', 'HERE', 'WERE'])];
      const pick = (st: number, n0: number) => {
        let n = n0;
        for (; n > 2; n--) {
          let sum = 0;
          for (let k = 0; k < n; k++) sum += adv(at2(st + k));
          if ((span - sum) / (n - 1) >= 0.25 * cap2) break;
        }
        return n;
      };
      for (let i = 0; i < N; i++) {
        const n0 = COUNTS[i % COUNTS.length];
        let st = i === 0 ? 0 : Math.round(i * L2 * 0.618), best = pick(st, n0);
        for (let tries = 0; tries < 24; tries++) {
          let row = '';
          for (let k = 0; k < best; k++) row += at2(st + k);
          if (!WORDS.some((v) => row.includes(v))) break;
          st++; best = pick(st, n0);
        }
        let sA = 0;
        for (let k = 0; k < best; k++) sA += adv(at2(st + k));
        const g = (span - sA) / (best - 1), by = (top2 + i * cap2 * (1 + lead) + cap2) * dpr;
        let px = x0;
        for (let k = 0; k < best; k++) { const ch = at2(st + k); x.fillText(ch, px * dpr, by); px += adv(ch) + g; }
      }
    } else {
      // 止め絵 A の寸法(390 × 844 の画面で): 大文字の高さ 60、行の送り 116、1行目の上 107、左右の余白 6
      const capH = 0.154 * mv, fs = capH / capR, pitch = 1.93 * capH, top = Math.max(96, 0.127 * vh), trk = 0.062 * fs;
      setFont(fs);
      const L = TYPE_SRC.length, at = (k: number) => TYPE_SRC[((k % L) + L) % L];
      for (let i = 0; top + i * pitch + capH <= vh * 0.9; i++) {
        // 列ごとに、原文の別の所から(黄金比の間隔で)、語の途中で始める。1行目だけは原文の頭(もともと語の途中)
        let st = i === 0 ? 0 : Math.round(i * L * 0.618);
        if (i > 0) while (at(st) === ' ' || at(st - 1) === ' ') st++;
        // 幅が span に いちばん近くなる字数を選び(空白で終わらない)、字間で左右の余白に ぴったり合わせる
        let w = 0, best = 1, bestErr = 1e9;
        for (let n = 1; n < 400; n++) {
          w += adv(at(st + n - 1)) + (n > 1 ? trk : 0);
          if (at(st + n - 1) !== ' ' && Math.abs(w - span) < bestErr) { bestErr = Math.abs(w - span); best = n; }
          if (w > span * 1.2) break;
        }
        let sumA = 0;
        for (let k = 0; k < best; k++) sumA += adv(at(st + k));
        const tr = best > 1 ? (span - sumA) / (best - 1) : 0, by = (top + i * pitch + capH) * dpr;
        let px = x0;
        for (let k = 0; k < best; k++) { const ch = at(st + k); if (ch !== ' ') x.fillText(ch, px * dpr, by); px += adv(ch) + tr; }
      }
    }
    gl!.activeTexture(gl!.TEXTURE17); gl!.bindTexture(gl!.TEXTURE_2D, typeTex);
    gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.R8, gl!.RED, gl!.UNSIGNED_BYTE, c);
    gl!.activeTexture(gl!.TEXTURE0);
  };
  // 網を見る位置(z = 1/w の平面): 75〜84秒で、網の中ほどから、2つの大きな円の接点(0)へ寄る。前後は止める(粒の受け持ちを変えない)
  function gaskFrame(tv: number, ngr: number): [number, number] {
    const m = Math.min(vw, vh), u0 = Math.min(1, Math.max(0, (tv - 75) / 9)), u = u0 * u0 * (3 - 2 * u0);
    const S = m * 2.3 * Math.pow(6.2 / 2.3, u), zx = 0.18 + (0.01 - 0.18) * Math.pow(u, 0.7), zy = -0.18 + (-0.045 + 0.18) * Math.pow(u, 0.7); // 寄る速さは一定の比(指数)で
    const ro = 0.4887 + (vw > vh ? Math.PI / 2 : 0), rc = Math.cos(ro), rs = Math.sin(ro), X0 = vw * 0.5, Y0 = vh * 0.5; // 28°(サイトの斜めの軸)。横長の画面では、すき間が長い辺に沿うよう 90° 回す
    const Rb = 0.5 * Math.hypot(vw, vh) + 40, cap = 0.1 * m;
    const out: number[] = []; // X, Y, R
    const put = (cx: number, cy: number, r: number) => {
      const dx = cx - zx, dy = cy - zy, X = X0 + S * (rc * dx - rs * dy), Y = Y0 - S * (rs * dx + rc * dy), R = r * S;
      if (R < 0.35 || R > 2e6) return;
      out.push(X, Y, R);
    };
    put(0.5, 0, 0.5); put(-0.5, 0, 0.5);
    const n = gkCell.length / 3;
    for (let k = -70; k <= 70; k++) {
      const oy = 2 * k + gkTau, aw = Math.abs(oy);
      if (aw > 3) { // 遠い区画は、まとめて見えるか確かめる
        const z0y = -1 / oy, dx = -zx, dy = z0y - zy, X = X0 + S * (rc * dx - rs * dy), Y = Y0 - S * (rs * dx + rc * dy), rho = S * 1.6 / (aw * aw - 2);
        if (X + rho < -40 || X - rho > vw + 40 || Y + rho < -40 || Y - rho > vh + 40) continue;
      }
      for (let i = 0; i < n; i++) {
        const cx = gkCell[i * 3], cy = gkCell[i * 3 + 1] + oy, r = gkCell[i * 3 + 2];
        if (aw > 4 && r * S / ((aw - 1.5) * (aw - 1.5)) < 0.3) break;
        const d = cx * cx + cy * cy - r * r;
        if (Math.abs(d) < 1e-12) continue;
        put(cx / d, -cy / d, r / Math.abs(d));
      }
    }
    // 大きい輪から順に(輪の数・粒の数が足りないときは、小さな輪から落とす)
    const ord = Array.from({ length: out.length / 3 }, (_, j) => j).sort((i, j) => out[j * 3 + 2] - out[i * 3 + 2]);
    // 受け持つ粒(2026-11-28 点描): 縁の点(太い輪は内と外の2本、細い輪は1本)を先に配り、残りを帯の中に面積で配る。
    // 小さすぎる輪は1粒の点。縁の点の数は B.w の万の位に詰める(B.w = 縁の点 × 10000 + 全部の点)。
    type Rg = { X: number; Y: number; R: number; hw: number; a0: number; da: number; dot: boolean; eL: number; ar: number };
    const rg: Rg[] = [];
    for (let q = 0; q < ord.length && rg.length < GK_W * GK_H / 2; q++) {
      const j = ord[q], X = out[j * 3], Y = out[j * 3 + 1], R = out[j * 3 + 2], d = Math.hypot(X - X0, Y - Y0);
      let a0 = 0, da = Math.PI * 2;
      if (d + R > Rb) {
        if (d >= R + Rb || R >= d + Rb) continue;
        const al = Math.acos(Math.max(-1, Math.min(1, (R * R + d * d - Rb * Rb) / (2 * R * d))));
        a0 = Math.atan2(Y0 - Y, X0 - X) - al; da = 2 * al;
      }
      const hw = 0.5 * Math.min(0.06 * R, cap), dot = R < 1.3, thick = hw > 1.2;
      rg.push({ X, Y, R, hw, a0, da, dot, eL: dot ? 0 : R * da * (thick ? 2 : 1), ar: thick ? R * da * 2 * hw : 0 });
    }
    let nDot = 0, sumE = 0, sumA = 0;
    for (const g of rg) { if (g.dot) nDot++; sumE += g.eL; sumA += g.ar; }
    const es = Math.max(1.25, sumE / Math.max(1, 0.62 * (ngr - nDot))); // 縁の点の間隔(px)。粒の6割までを縁に
    let nEdge = 0;
    const eNs = rg.map((g) => (g.dot ? 0 : Math.max(4, Math.ceil(g.eL / es))));
    for (const v of eNs) nEdge += v;
    const rho = sumA > 0 ? Math.min(0.16, Math.max(0, ngr - nDot - nEdge) / sumA) : 0; // 帯の中の点の密度(1px² あたり)
    let nr = 0, tot = 0;
    for (let q = 0; q < rg.length; q++) {
      const g = rg[q], eN = eNs[q];
      const cnt = g.dot ? 1 : eN + Math.floor(g.ar * rho);
      if (tot + cnt > ngr) break;
      const o = nr * 8;
      gkBuf[o] = g.X; gkBuf[o + 1] = g.Y; gkBuf[o + 2] = g.dot ? g.R : g.R - g.hw; gkBuf[o + 3] = g.hw; // 帯は円の内側に描く(外へ はみ出すと、接点の すき間の小さな円を隠す)
      gkBuf[o + 4] = g.a0; gkBuf[o + 5] = g.dot ? 0 : g.da; gkBuf[o + 6] = tot; gkBuf[o + 7] = eN * 10000 + cnt;
      tot += cnt; nr++;
    }
    const rows = Math.max(1, Math.ceil((nr * 2) / GK_W));
    gl!.activeTexture(gl!.TEXTURE6); gl!.bindTexture(gl!.TEXTURE_2D, gaskTex);
    gl!.texSubImage2D(gl!.TEXTURE_2D, 0, 0, 0, GK_W, rows, gl!.RGBA, gl!.FLOAT, gkBuf.subarray(0, rows * GK_W * 4));
    gl!.activeTexture(gl!.TEXTURE0);
    return [nr, tot];
  }
  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.depthFunc(gl.LEQUAL);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 1);

  // なぞった跡(輪): 3行。 0: x, y, 向き / 1: (空き), 生まれた時刻, 有効 / 2: 写真の中心, 写真の幅, 作品の番号
  const path = new Float32Array(M * 4 * 5); // 3行目・4行目は、立体の紙の折り目(試し)
  const pathTex = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, pathTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, M, 5, 0, gl.RGBA, gl.FLOAT, path);
  for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST);
  for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);

  // 作品の写真を1枚にまとめたもの。届くまでは、暗い灰色。
  const atlas = gl.createTexture();
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, atlas);
  const blank = new Uint8Array(ACOLS * CELL * AROWS * CELL * 4).fill(30);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, ACOLS * CELL, AROWS * CELL, 0, gl.RGBA, gl.UNSIGNED_BYTE, blank);
  for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR);
  for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
  const asp = new Float32Array(30).fill(1);
  // 立つ作品の奥行きと背景(必要になった作品だけ読む)。
  const stand: ({ dep: WebGLTexture; bg: WebGLTexture } | null)[] = [];
  const standLoading = new Set<number>();
  const one = gl.createTexture()!;
  gl.activeTexture(gl.TEXTURE5);
  gl.bindTexture(gl.TEXTURE_2D, one);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([128, 128, 0, 255]));
  function loadStand(k: number) {
    if (stand[k] || standLoading.has(k)) return;
    const a = works[k];
    if (!a?.dataset.depth) return;
    standLoading.add(k);
    const d = new Image();
    const b = new Image();
    let n = 0;
    const done = () => {
      if (++n < 2 || dead) return;
      const mk = (im: HTMLImageElement) => {
        const t = gl!.createTexture()!;
        gl!.activeTexture(gl!.TEXTURE7);
        gl!.bindTexture(gl!.TEXTURE_2D, t);
        gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, im);
        gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.LINEAR);
        gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MAG_FILTER, gl!.LINEAR);
        gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE);
        gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE);
        return t;
      };
      stand[k] = { dep: mk(d), bg: mk(b) };
      standLoading.delete(k);
    };
    d.onload = b.onload = done;
    d.onerror = b.onerror = () => standLoading.delete(k);
    d.src = a.dataset.depth || '';
    b.src = a.dataset.bg || '';
  }
  // 網点に向く写真かどうか(色が鮮やかで、明暗の幅があるほど高い)。
  const score = new Float32Array(30);
  const tiny = document.createElement('canvas');
  tiny.width = tiny.height = 16;
  const tinyCtx = tiny.getContext('2d', { willReadFrequently: true })!;
  const vivid = (im: HTMLImageElement) => {
    tinyCtx.drawImage(im, 0, 0, 16, 16);
    const d = tinyCtx.getImageData(0, 0, 16, 16).data;
    let sat = 0;
    let m = 0;
    let m2 = 0;
    for (let i = 0; i < d.length; i += 4) {
      const mx = Math.max(d[i], d[i + 1], d[i + 2]) / 255;
      const mn = Math.min(d[i], d[i + 1], d[i + 2]) / 255;
      sat += mx - mn;
      m += mx;
      m2 += mx * mx;
    }
    const n = d.length / 4;
    return sat / n + 1.5 * Math.sqrt(Math.max(0, m2 / n - (m / n) ** 2));
  };
  // 作品ごとの奥行きを1枚にまとめたもの(浮き彫りに使う)。
  const datlas = gl.createTexture();
  gl.activeTexture(gl.TEXTURE8);
  gl.bindTexture(gl.TEXTURE_2D, datlas);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, ACOLS * CELL, AROWS * CELL, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(ACOLS * CELL * AROWS * CELL * 4));
  for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR);
  for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
  // 被写体を抜いて補った背景(全画面の3D写真で、被写体の後ろに見える層)。
  const batlas = gl.createTexture();
  gl.activeTexture(gl.TEXTURE9);
  gl.bindTexture(gl.TEXTURE_2D, batlas);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, ACOLS * CELL, AROWS * CELL, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(ACOLS * CELL * AROWS * CELL * 4));
  for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR);
  for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
  const cellCv = document.createElement('canvas');
  cellCv.width = cellCv.height = CELL;
  const cellCtx = cellCv.getContext('2d')!;
  // 軽量化(2026-11-30): 展開の流れ(/lab/morph-3d/ の既定)では、最初の絵までに要るのは 帯に出る はじめの作品の写真だけ(作品は 0 番から順に帯に出る。展開が始まるまでに出るのは 6つほど)。
  // はじめの 10枚の写真と その奥行き(帯の写真の浮き彫りに使う)だけ すぐ取りに行き、残りの写真・奥行きと 背景(展開では使わない。作品をひらけないので)は、はじめの分が届いて 絵が出た後に、1つずつ順に取りに行く。
  // ほかの版(/lab/morph/、/lab/morph-sharp/、?only=、?flow=parts)と ?img=all では、前のとおり 全部を すぐ取りに行く
  const imgQs = new URLSearchParams(location.search);
  const IMG_LATER = root.dataset.set === '3d' && !(parseInt(imgQs.get('only') ?? '', 10) >= 0) && imgQs.get('flow') !== 'parts' && imgQs.get('img') !== 'all';
  const IMG_FIRST = 10;
  const imgLaterA: (() => void)[] = [], imgLaterB: (() => void)[] = [];
  let imgFirstLeft = IMG_LATER ? Math.min(nW, IMG_FIRST) : 0;
  works.slice(0, nW).forEach((a, k) => {
    const im = new Image();
    im.decoding = 'async';
    if (IMG_LATER && k < IMG_FIRST) im.onerror = () => { imgFirstLeft--; };
    im.onload = () => {
      if (IMG_LATER && k < IMG_FIRST) imgFirstLeft--;
      if (dead) return;
      asp[k] = im.naturalWidth / im.naturalHeight;
      score[k] = vivid(im);
      cellCtx.drawImage(im, 0, 0, CELL, CELL); // 升目いっぱいに引き伸ばして持つ(見せるときに、もとの比率へ戻す)
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, atlas);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, (k % ACOLS) * CELL, Math.floor(k / ACOLS) * CELL, gl.RGBA, gl.UNSIGNED_BYTE, cellCv);
      gl.useProgram(prog);
      gl.uniform1fv(u.asp, asp);
    };
    if (IMG_LATER && k >= IMG_FIRST) imgLaterA.push(() => { im.src = a.dataset.src || ''; });
    else im.src = a.dataset.src || '';
    // 奥行き(平面の作品は、平らのまま)。part: 0 = 奥行きと背景(前のとおり)/ 1 = 奥行きだけ / 2 = 背景だけ
    const depthGo = (part: number) => {
    if (a.dataset.depth && a.dataset.flat === undefined) {
      if (part !== 2) {
      const dm = new Image();
      if (part === 1) dm.onerror = () => { imgFirstLeft--; };
      dm.onload = () => {
        if (part === 1) imgFirstLeft--;
        if (dead) return;
        const c2 = document.createElement('canvas');
        c2.width = c2.height = CELL;
        const x2 = c2.getContext('2d')!;
        x2.filter = 'blur(2px)';
        x2.drawImage(dm, 0, 0, CELL, CELL);
        gl.activeTexture(gl.TEXTURE8);
        gl.bindTexture(gl.TEXTURE_2D, datlas);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, (k % ACOLS) * CELL, Math.floor(k / ACOLS) * CELL, gl.RGBA, gl.UNSIGNED_BYTE, c2);
      };
      if (part === 1) imgFirstLeft++;
      dm.src = a.dataset.depth;
      }
      if (part !== 1 && a.dataset.bg) {
        const bm = new Image();
        bm.onload = () => {
          if (dead) return;
          const c3 = document.createElement('canvas');
          c3.width = c3.height = CELL;
          c3.getContext('2d')!.drawImage(bm, 0, 0, CELL, CELL);
          gl.activeTexture(gl.TEXTURE9);
          gl.bindTexture(gl.TEXTURE_2D, batlas);
          gl.texSubImage2D(gl.TEXTURE_2D, 0, (k % ACOLS) * CELL, Math.floor(k / ACOLS) * CELL, gl.RGBA, gl.UNSIGNED_BYTE, c3);
        };
        bm.src = a.dataset.bg;
      }
    }
    };
    // 帯の写真は、奥行きを使って 浮き彫りに照らされる。はじめの 10枚は 奥行きも すぐ読む(背景は 作品をひらいた時だけ使うので 後で)
    if (!IMG_LATER) depthGo(0);
    else if (k < IMG_FIRST) { depthGo(1); imgLaterB.push(() => depthGo(2)); }
    else imgLaterB.push(() => depthGo(0));
  });
  // 後回しにした分を、1つずつ順に(70ms おき)取りに行く。始めるのは tick から(はじめの 10枚が届き、粒を 2コマ描いた後)
  let imgLaterOn = false, imgDrawn = 0;
  const imgLaterGo = () => {
    imgLaterOn = true;
    const q = [...imgLaterA, ...imgLaterB];
    imgLaterA.length = imgLaterB.length = 0;
    let i = 0;
    const next = () => { if (dead || i >= q.length) return; q[i++](); setTimeout(next, 70); };
    next();
  };
  gl.uniform1fv(u.asp, asp);

  // 描く先: いったん別の面に描いてから、画面へ写す(残像を残すため。ふちを なめらかにするため)。
  const drawFbo = gl.createFramebuffer();
  const drawCol = gl.createRenderbuffer();
  const drawDep = gl.createRenderbuffer();
  const keepFbo = gl.createFramebuffer();
  const keepTex = gl.createTexture();
  // (軽さ 2026-12-07)にじみ消し(MSAA)が無い時は、粒を 残像用の絵(keepTex)へ じかに描き、毎コマの 画面いっぱいの写し(blit)を省く。
  //   前のコマを薄く敷く時(trail)だけは、同じ絵を読みながら書けないので、これまでどおり 別の面に描いて写す。&direct=0 で前のまま
  let tgtSamples = -1, drawDirect = false;
  const DIRECT_OK = new URLSearchParams(location.search).get('direct') !== '0';
  const INV_OK = new URLSearchParams(location.search).get('inv') !== '0';
  const setDirect = (on: boolean) => {
    if (on === drawDirect) return;
    drawDirect = on;
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, drawFbo);
    if (on) gl!.framebufferTexture2D(gl!.FRAMEBUFFER, gl!.COLOR_ATTACHMENT0, gl!.TEXTURE_2D, keepTex, 0);
    else gl!.framebufferRenderbuffer(gl!.FRAMEBUFFER, gl!.COLOR_ATTACHMENT0, gl!.RENDERBUFFER, drawCol);
  };
  function targets(w: number, h: number, samples: number) {
    tgtSamples = samples; drawDirect = false;
    gl!.bindRenderbuffer(gl!.RENDERBUFFER, drawCol);
    gl!.renderbufferStorageMultisample(gl!.RENDERBUFFER, samples, gl!.RGBA8, w, h);
    gl!.bindRenderbuffer(gl!.RENDERBUFFER, drawDep);
    gl!.renderbufferStorageMultisample(gl!.RENDERBUFFER, samples, gl!.DEPTH_COMPONENT24, w, h);
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, drawFbo);
    gl!.framebufferRenderbuffer(gl!.FRAMEBUFFER, gl!.COLOR_ATTACHMENT0, gl!.RENDERBUFFER, drawCol);
    gl!.framebufferRenderbuffer(gl!.FRAMEBUFFER, gl!.DEPTH_ATTACHMENT, gl!.RENDERBUFFER, drawDep);
    gl!.activeTexture(gl!.TEXTURE2);
    gl!.bindTexture(gl!.TEXTURE_2D, keepTex);
    gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA8, w, h, 0, gl!.RGBA, gl!.UNSIGNED_BYTE, null);
    for (const p of [gl!.TEXTURE_MIN_FILTER, gl!.TEXTURE_MAG_FILTER]) gl!.texParameteri(gl!.TEXTURE_2D, p, gl!.NEAREST);
    for (const p of [gl!.TEXTURE_WRAP_S, gl!.TEXTURE_WRAP_T]) gl!.texParameteri(gl!.TEXTURE_2D, p, gl!.CLAMP_TO_EDGE);
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, keepFbo);
    gl!.framebufferTexture2D(gl!.FRAMEBUFFER, gl!.COLOR_ATTACHMENT0, gl!.TEXTURE_2D, keepTex, 0);
    gl!.clear(gl!.COLOR_BUFFER_BIT);
    // 軽量化: まわりの明るさの上限・下限の小さな絵(8画素の升ごと)。2枚を行き来して広げる
    mxW = Math.ceil(w / 8); mxH = Math.ceil(h / 8);
    gl!.activeTexture(gl!.TEXTURE24);
    for (let i = 0; i < 2; i++) {
      gl!.bindTexture(gl!.TEXTURE_2D, mxTex[i]);
      gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA8, mxW, mxH, 0, gl!.RGBA, gl!.UNSIGNED_BYTE, null);
      for (const p of [gl!.TEXTURE_MIN_FILTER, gl!.TEXTURE_MAG_FILTER]) gl!.texParameteri(gl!.TEXTURE_2D, p, gl!.NEAREST);
      for (const p of [gl!.TEXTURE_WRAP_S, gl!.TEXTURE_WRAP_T]) gl!.texParameteri(gl!.TEXTURE_2D, p, gl!.CLAMP_TO_EDGE);
      gl!.bindFramebuffer(gl!.FRAMEBUFFER, mxFbo[i]);
      gl!.framebufferTexture2D(gl!.FRAMEBUFFER, gl!.COLOR_ATTACHMENT0, gl!.TEXTURE_2D, mxTex[i], 0);
    }
    gl!.activeTexture(gl!.TEXTURE2);
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, keepFbo);
  }

  // ?blur=1(2026-12-03 の版。いまは ?blur=1&gal=dof): 時刻(展開の秒)ごとの ぼけ方。D = 半径(BKP.R に対する割合)/ pw = 銀河の奥行きの割り振り / a = 混ぜる度合い / hd = 直前のボケ / gr = 粗い粒 / k1・k2 = 反転の版を ほどく度合い(紙を沈める・光を灯す)
  // 管 → 銀河(61.5秒で絵が切り替わる): 60.9秒から 0.5秒で ピンぼけ(はじめが速い)。紙の白が沈み、管の光が玉に広がる。切り替わってから 0.8秒で 銀河のピントが合う(銀河の中のぼけまで)
  // 銀河 → 網(72.0秒で切り替わる): 71.6秒から 0.4秒で 銀河の光が いちばんぼけ、切り替わってから 0.8秒で 網の線にピントが合う(72.8秒で 既定と同じ絵)
  const bkE = (x: number) => { const v = Math.min(1, Math.max(0, x)); return v * v * (3 - 2 * v); };
  // (2026-12-04 ?blur=1 の既定)管 → 銀河: 61.0秒から 0.5秒で ピンぼけ。白い紙の間は 画面の白が膨らみ(黒い管は細る)、61.06〜61.26秒で 黒かった管が 白い光に替わり、61.22〜61.44秒で 紙が沈んで、膨らんで光る管だけが残る。
  //   61.5秒で 銀河へ。直前のボケが 0.2秒残り、0.5秒で 銀河にピントが合う(62.0秒で くっきり。つなぎ全体 1.0秒)。銀河の中は くっきり+動きの尾。尾は 61.5〜62.0秒で出て、71.6〜72.0秒で消える。
  //   銀河 → 網: 71.6秒から 0.4秒で くっきりの銀河が ぼける。72.0秒から先は 前の版と同じ式(切り替わりのコマで 直前のボケを取っておく所だけ 1コマ早めた)
  const bkAtN = (t0: number) => {
    const t = t0 + 1e-3; // 時刻の値は 61.49999… のように 境目の手前に出ることがあり、絵は もう銀河なのに 管の式が掛かった(前の版と同じ扱いの ?gal=dof には入れない)
    const r = { D: 0, pw: 0, a: 0, hd: 0, gr: 0, k1: 0, k2: 0, on: false, km: 0, pol: 0, tl: 0 };
    if (t >= 61.0 && t < 61.5) { const u = (t - 61.0) / 0.5; r.D = 1 - (1 - u) * (1 - u); r.a = bkE(u / 0.3); r.gr = bkE(u); r.km = 1; r.k2 = bkE((t - 61.06) / 0.14); r.pol = bkE((t - 61.12) / 0.14); r.k1 = bkE((t - 61.22) / 0.22); } // 光(黒かった管)を先に灯し(白い紙の中で白く)、そのあと紙を沈める: 灰色の一面を通らない
    else if (t >= 61.5 && t < 62.0) { const u = (t - 61.5) / 0.5; r.D = 1 - bkE(u); r.a = 1 - bkE((u - 0.25) / 0.75); r.hd = 1 - bkE(u / 0.4); r.gr = 1 - bkE(u); r.k1 = r.k2 = 1; r.tl = bkE(u); }
    else if (t >= 62.0 && t < 71.6) { r.tl = 1; r.k1 = r.k2 = 1; }
    else if (t >= 71.6 && t < 72.0) { const u = (t - 71.6) / 0.4; r.D = u; r.a = bkE(u); r.gr = bkE(u); r.k1 = r.k2 = 1; r.tl = 1 - bkE(u); } // くっきりの銀河から ぼかすので、0.4秒かけて ゆっくり(はじめに速くすると 1コマで明るさが 0.3 跳んだ)
    else if (t >= 72.0 && t < 72.8) { const u = (t - 72.0) / 0.8; r.D = 1 - bkE(u); r.a = 1 - bkE((u - 0.6) / 0.4); r.hd = 1 - bkE(u / 0.3); r.gr = 1 - bkE(u); r.k1 = 1 - bkE((t - 72.04) / 0.4); r.k2 = 1 - bkE((t - 72.1) / 0.4); }
    r.on = r.a > 0 || r.tl > 0;
    return r;
  };
  const bkAt = (t: number) => {
    const r = { D: 0, pw: 0, a: 0, hd: 0, gr: 0, k1: 0, k2: 0, on: false, km: 0, pol: 0, tl: 0 };
    if (t >= 60.9 && t < 61.5) { const u = Math.min(1, (t - 60.9) / 0.5); r.D = 1 - (1 - u) * (1 - u); r.a = bkE(u / 0.3); r.gr = bkE(u); r.k1 = bkE((t - 61.08) / 0.32); r.k2 = bkE((t - 61.16) / 0.34); }
    else if (t >= 61.5 && t < 62.3) { const u = (t - 61.5) / 0.8; r.D = 1 + (BKP.g - 1) * bkE(u); r.pw = bkE(u); r.a = 1; r.hd = 1 - bkE(u / 0.3); r.gr = 1; r.k1 = r.k2 = 1; }
    else if (t >= 62.3 && t < 71.6) { r.D = BKP.g; r.pw = 1; r.a = 1; r.gr = 1; r.k1 = r.k2 = 1; }
    else if (t >= 71.6 && t < 72.0) { const u = (t - 71.6) / 0.4; r.D = BKP.g + (1 - BKP.g) * bkE(u); r.pw = 1 - bkE(u); r.a = 1; r.gr = 1; r.k1 = r.k2 = 1; }
    else if (t >= 72.0 && t < 72.8) { const u = (t - 72.0) / 0.8; r.D = 1 - bkE(u); r.a = 1 - bkE((u - 0.6) / 0.4); r.hd = 1 - bkE(u / 0.3); r.gr = 1 - bkE(u); r.k1 = 1 - bkE((t - 72.04) / 0.4); r.k2 = 1 - bkE((t - 72.1) / 0.4); }
    r.on = r.a > 0;
    return r;
  };
  const bkTex = (i: number, w: number, h: number, lin: boolean, mip: boolean) => {
    gl!.bindTexture(gl!.TEXTURE_2D, BK!.tex[i]);
    gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA8, w, h, 0, gl!.RGBA, gl!.UNSIGNED_BYTE, null);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, mip ? gl!.LINEAR_MIPMAP_LINEAR : lin ? gl!.LINEAR : gl!.NEAREST);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MAG_FILTER, lin ? gl!.LINEAR : gl!.NEAREST);
    for (const p of [gl!.TEXTURE_WRAP_S, gl!.TEXTURE_WRAP_T]) gl!.texParameteri(gl!.TEXTURE_2D, p, gl!.CLAMP_TO_EDGE);
    if (mip) gl!.generateMipmap(gl!.TEXTURE_2D);
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, BK!.fbo[i]);
    gl!.framebufferTexture2D(gl!.FRAMEBUFFER, gl!.COLOR_ATTACHMENT0, gl!.TEXTURE_2D, BK!.tex[i], 0);
  };
  const bkLast = { D: 0, a: 0, hd: 0, tl: 0 };
  // 描いた面(keepTex, 単位 2)から、混ぜた絵(BK.tex[3])を作る。効かせない時刻は false を返し、仕上げは これまでどおり keepTex を読む
  const bokeh = (t: number, fdt: number): boolean => {
    const B = BK!, r = t >= 0 ? (BLUR_DOF ? bkAt(t) : bkAtN(t)) : null;
    const last = B.last; B.last = t;
    if (!r || !r.on) { gl!.useProgram(post); gl!.uniform4f(puBokP, 0, 0, 0, 0); return false; }
    const W = cv.width, H = cv.height, lw = Math.max(1, Math.ceil(W / 4)), lh = Math.max(1, Math.ceil(H / 4));
    if (B.w !== W || B.h !== H) {
      B.w = W; B.h = H; B.lw = lw; B.lh = lh; B.holdOk = false;
      gl!.activeTexture(gl!.TEXTURE31); bkTex(0, lw, lh, false, false);
      gl!.activeTexture(gl!.TEXTURE27); bkTex(4, lw, lh, true, true);
      gl!.activeTexture(gl!.TEXTURE28); bkTex(1, lw, lh, true, false);
      gl!.activeTexture(gl!.TEXTURE29); bkTex(2, lw, lh, true, false);
      gl!.activeTexture(gl!.TEXTURE30); bkTex(3, W, H, false, false);
      if (B.uT) { gl!.activeTexture(gl!.TEXTURE23); bkTex(5, lw, lh, true, false); bkTex(6, lw, lh, true, false); B.tLast = -1; }
      gl!.bindTexture(gl!.TEXTURE_2D, null);
    }
    // 切り替わりのコマ: 直前のコマのボケを取っておき、次の場面のボケへ溶かす(時刻を飛ばした時は 取っておかない)
    const eps = BLUR_DOF ? 0 : 1e-3; // ?blur=1 の既定: 境目の手前の値(61.49999…)でも、切り替わりのコマとして直前のボケを取っておく(前の版では 1コマ遅れ、切り替わりのコマが暗く沈んだ)
    for (const cut of [61.5, 72.0]) if (last >= cut - 0.3 && last < cut - eps && t >= cut - eps) {
      gl!.bindFramebuffer(gl!.READ_FRAMEBUFFER, B.fbo[1]); gl!.bindFramebuffer(gl!.DRAW_FRAMEBUFFER, B.fbo[2]);
      gl!.blitFramebuffer(0, 0, lw, lh, 0, 0, lw, lh, gl!.COLOR_BUFFER_BIT, gl!.NEAREST);
      B.holdOk = true; B.holdCut = cut;
    }
    if (B.holdOk && (t < B.holdCut - eps || t > B.holdCut + 0.6)) B.holdOk = false;
    const hd = B.holdOk ? r.hd : 0;
    // 1) 縮める
    gl!.activeTexture(gl!.TEXTURE2); gl!.bindTexture(gl!.TEXTURE_2D, keepTex);
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, B.fbo[0]); gl!.viewport(0, 0, lw, lh);
    gl!.useProgram(bkPD); gl!.uniform2i(B.uD.sz, W, H);
    gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
    gl!.activeTexture(gl!.TEXTURE31); gl!.bindTexture(gl!.TEXTURE_2D, B.tex[0]);
    const blurOn = BLUR_DOF || r.a > 0 || hd > 0;
    if (blurOn) {
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, B.fbo[4]);
    gl!.useProgram(bkPI); gl!.uniform2i(B.uI.sz, lw, lh);
    gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
    gl!.activeTexture(gl!.TEXTURE27); gl!.bindTexture(gl!.TEXTURE_2D, B.tex[4]); gl!.generateMipmap(gl!.TEXTURE_2D);
    // 2) ぼかす
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, B.fbo[1]);
    gl!.useProgram(bkPB); gl!.uniform2f(B.uB.sz, lw, lh);
    gl!.uniform4f(B.uB.bk, BKP.R * lh * r.D, BKP.K, BKP.gain, r.pw);
    gl!.uniform4f(B.uB.d, BKP.top, BKP.bot, BKP.mid, BKP.band);
    gl!.uniform1f(B.uB.pt, BKP.pt);
    gl!.uniform4f(B.uB.m, r.km, r.pol, BKP.H, BKP.G);
    gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
    }
    // 2.5) 動きの尾(?blur=1 の既定だけ): 縮めた絵の明るい所を、前のコマの尾と比べて 明るいほうを残す。時刻が飛んだ時・尾を出さない時刻の後は 前の尾を捨てる
    let trK = 0;
    if (B.uT && r.tl > 0) {
      const fresh = B.tLast < 0 || t < B.tLast || t - B.tLast > 0.3;
      const src = B.tIdx, dst = 1 - B.tIdx;
      gl!.activeTexture(gl!.TEXTURE23); gl!.bindTexture(gl!.TEXTURE_2D, B.tex[5 + src]);
      gl!.bindFramebuffer(gl!.FRAMEBUFFER, B.fbo[5 + dst]);
      gl!.useProgram(bkPT); gl!.uniform2i(B.uT.sz, lw, lh);
      gl!.uniform4f(B.uT.k, Math.exp(-Math.max(0, Math.min(fdt, 0.1)) / BKP.tau), BKP.th0, BKP.th1, fresh ? 1 : 0);
      if (BKP.dir) { // 案 b: 銀河(既定の粒の版 dBalance)の置き方を、こちらでも同じ式で求める(指の傾きは入れない)
        const tb = Math.max(t - 52, 0), sc = lw / Math.max(1, vw), rate = fresh ? 1 : Math.max(0, Math.min(4, (t - B.tLast) / Math.max(1e-3, fdt)));
        gl!.uniform4f(B.uT.m, 1, 0.26 * Math.sin(tb * 0.13), 0.11 * Math.sin(tb * 0.09 + 1.0), BKP.L * rate);
        gl!.uniform4f(B.uT.g, vw * 0.5 * sc, vh * 0.5 * sc, Math.min(vw, vh * 0.462) * 0.95 * sc, lh);
      } else gl!.uniform4f(B.uT.m, 0, BKP.sp, 0, 0);
      gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
      B.tIdx = dst; B.tLast = t;
      gl!.activeTexture(gl!.TEXTURE25); gl!.bindTexture(gl!.TEXTURE_2D, B.tex[5 + dst]);
      trK = BKP.tk * r.tl;
    } else if (B.uT) B.tLast = -1;
    // 3) 元の大きさで混ぜる
    gl!.activeTexture(gl!.TEXTURE28); gl!.bindTexture(gl!.TEXTURE_2D, B.tex[1]);
    gl!.activeTexture(gl!.TEXTURE29); gl!.bindTexture(gl!.TEXTURE_2D, B.tex[2]);
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, B.fbo[3]); gl!.viewport(0, 0, W, H);
    gl!.useProgram(bkPC); gl!.uniform2f(B.uC.res, W, H);
    gl!.uniform4f(B.uC.bc, r.a, hd, BKP.ca * r.D, BKP.keep);
    gl!.uniform4f(B.uC.d, BKP.top, BKP.bot, BKP.mid, BKP.band); gl!.uniform1f(B.uC.w, r.pw);
    gl!.uniform4f(B.uC.tr, trK, BKP.tca, BKP.m0, BKP.m1);
    gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, null);
    gl!.useProgram(post);
    gl!.uniform4f(puBokP, 1, r.k1, r.k2, r.gr > 0 ? r.gr * BKP.gr : trK > 0 ? -BKP.tg * r.tl : 0);
    bkLast.D = r.D; bkLast.a = r.a; bkLast.hd = hd; bkLast.tl = r.tl;
    return true;
  };

  // 影の地図(光から見た近さ)。立体のときだけ描く。
  const SHADOW = 1024;
  const shTex = gl.createTexture();
  gl.activeTexture(gl.TEXTURE3);
  gl.bindTexture(gl.TEXTURE_2D, shTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, SHADOW, SHADOW, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
  for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST);
  for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
  const shFbo = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, shFbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shTex, 0);
  gl.drawBuffers([gl.NONE]);
  gl.readBuffer(gl.NONE);
  gl.clearDepth(1);
  gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  // ---------- 大きさ
  let vw = 0;
  let vh = 0;
  let W = 100; // 帯の幅
  let dp = 6; // 跡と跡の間
  let Lmax = 4000; // 帯の長さ(これを超えると、古い所から巻き取られる)
  let pitch = 8;
  // ---- 画質を端末に合わせて落とす仕組み(軽量化 2026-11-30。**既定では働かない**: 絵の細かさが変わるので、本人が決めるまで ?q=auto の時だけ)。
  // 段: 0 = そのまま / 1 = 画素比の上限 1.5 / 2 = 1.25 / 3 = 1.0(描く面の画素数が 約 56% / 39% / 25% になる。粒の数や にじみは変えない)。?q=1〜3 で段を固定して見比べられる。?q=full は 既定と同じ
  // ?q=auto: 1.5秒ごとに、22ms を超えたコマの割合を見る。3割を超える区間が 2回 続いたら 1段 下げる。下げても割合が ほとんど減らなければ(低電力モードの 30コマ上限 など)、元の段に戻して それ以上 触らない。上げ戻しは しない。
  // 250ms を超えて止まった所(シェーダーの準備・読み込み・裏のタブ)と、開いてから 3秒は 数えない
  const Q_CAP = [Infinity, 1.5, 1.25, 1.0];
  const qQ = new URLSearchParams(location.search).get('q') ?? '', Q_AUTO = qQ === 'auto'; // (2026-12-07 ?nav=1 で既定にしたが、iPhone では 画素の細かさが途中で半分に落ち、色・ブラーの質・残像の消え方が変わって見えたので 戻した)
  let qLv = qQ === '1' ? 1 : qQ === '2' ? 2 : qQ === '3' ? 3 : 0;
  let qLast = 0, qT0 = 0, qN = 0, qOver = 0, qBad = 0, qJust = false, qFracAt = 0, qLock = false;
  const qStep = (t: number) => {
    const d = t - qLast;
    qLast = t;
    if (d > 250 || document.hidden) { qT0 = t; qN = qOver = 0; return; }
    qN++;
    if (d > 22) qOver++;
    if (t - qT0 < 1500) return;
    const frac = qOver / Math.max(1, qN);
    qT0 = t; qN = qOver = 0;
    if (t - t0 < 3000) return;
    if (qJust) {
      qJust = false;
      if (frac > qFracAt * 0.8) { qLv--; qLock = true; size(false); lpLayout(); return; }
    }
    if (frac > 0.3) {
      if (++qBad >= 2 && qLv < 3) { qBad = 0; qFracAt = frac; qLv++; qJust = true; size(false); lpLayout(); }
    } else qBad = 0;
  };
  function size(force: boolean) {
    const w = root.clientWidth;
    const h = root.clientHeight;
    const reset = force || w !== vw || Math.abs(h - vh) > 120;
    vw = w;
    vh = h;
    const dpr0 = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(6.6e6 / (w * h)));
    const dpr = Math.min(dpr0, Q_CAP[qLv]); // 画質の段(?q=auto か ?q=1〜3 の時だけ下がる。既定は 段 0 で dpr0 のまま)
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
    // 画素が粗い画面だけ、ふちを なめらかにする(細かい画面では要らないし、重い)。
    targets(cv.width, cv.height, dpr0 < 1.5 ? Math.min(4, gl!.getParameter(gl!.MAX_SAMPLES) as number) : 0); // ふちの なめらか化は、画質の段で下げる前の画素比で決める(下げた時に 重い なめらか化が入らないように)
    gl!.useProgram(prog);
    gl!.uniform2f(u.view, vw, vh);
    if (!reset) return;
    W = Math.max(64, Math.min(132, Math.min(vw, vh) * 0.2));
    Lmax = Math.max(2600, Math.min(7000, 2.4 * (vw + vh)));
    dp = Lmax / M;
    // 網点の格子: 1色あたりの面の数で、画面を ちょうど埋める。
    pitch = Math.max(5, Math.sqrt((vw * vh) / (TILES / 3)));
    let cols = 0;
    let rows = 0;
    let cells = 0;
    for (;;) {
      cols = Math.ceil(vw / pitch) + 1;
      rows = Math.ceil(vh / pitch) + 1;
      cells = cols * rows;
      if (cells <= TILES / 3) break;
      pitch *= 1.01;
    }
    // 格子の升目へ、面を まんべんなく配るための歩幅(升目の数と互いに素)。
    let step = Math.max(3, Math.round(cells * 0.618));
    const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
    while (gcd(step, cells) !== 1) step++;
    gl!.uniform1f(u.dp, dp);
    gl!.uniform1f(u.w, W);
    gl!.uniform1f(u.twK, (2 * Math.PI * Math.max(1, Math.round(Lmax / (W * 7)))) / M);
    gl!.uniform1f(u.zK, (2 * Math.PI * Math.max(1, Math.round(Lmax / (W * 11)))) / M);
    gl!.uniform1f(u.pitch, pitch);
    gl!.uniform1f(u.cols, cols);
    gl!.uniform1f(u.cells, cells);
    gl!.uniform1f(u.step, step);
    // 大きさが変わったら、描いた帯は消える(跡の間隔が変わるので)。
    path.fill(0);
    K = 0;
    segK = 0;
    stroke = false;
    lightX = vw / 2;
    lightY = vh / 2;
  }

  // ---------- なぞった跡を書く
  let K = 0; // これまでに書いた跡の数
  let segK = 0; // いまの作品が始まった所
  let workN = 0;
  let curWork = 0;
  let bx0 = 0;
  let by0 = 0;
  let bx1 = 0;
  let by1 = 0;
  let stroke = false; // ひと筆の途中
  let first = false;
  let lx = 0; // 最後に跡を書いた位置
  let ly = 0;
  let tx = 1; // なめらかにした向き
  let ty = 0;
  let phase = 0;
  let now = 0;
  function begin(x: number, y: number) {
    // ひと筆ごとに、作品の境目から始める(残りの跡は、使わずに飛ばす)。
    // 2026-11-29(本人「林のシーン、左上の角に線が集まってる」): 飛ばした跡の位置が (0, 0) のままで、そこを読んだ網の線が 画面の左上の角へ集まっていた。
    // 飛ばす跡には、前のひと筆の点を、終わりから逆にたどって写す(網の線は、描いた線の上の点に結ぶ。描く帯には出ない)。
    const kEnd = K - 1;
    let sk = 0;
    while (K % SEG) {
      const j = K % M, src = kEnd - sk;
      if (src >= 0 && K - src < M) { path[j * 4] = path[(src % M) * 4]; path[j * 4 + 1] = path[(src % M) * 4 + 1]; }
      else { path[j * 4] = x; path[j * 4 + 1] = y; }
      path[(M + j) * 4 + 3] = 0;
      K++; sk++;
    }
    lx = x;
    ly = y;
    stroke = true;
    first = true;
  }
  function slot(x: number, y: number) {
    const j = K % M;
    if (K % SEG === 0) {
      segK = K;
      curWork = workN++ % nW;
      bx0 = by0 = 1e9;
      bx1 = by1 = -1e9;
    }
    path[j * 4] = x;
    path[j * 4 + 1] = y;
    path[j * 4 + 2] = tx;
    path[j * 4 + 3] = ty;
    path[(M + j) * 4 + 2] = now;
    path[(M + j) * 4 + 3] = 1;
    // この作品の写真は、帯のこの区間を ちょうど覆う大きさで、まっすぐに置く。
    const pad = W * 0.62;
    bx0 = Math.min(bx0, x - pad);
    by0 = Math.min(by0, y - pad);
    bx1 = Math.max(bx1, x + pad);
    by1 = Math.max(by1, y + pad);
    const a = asp[curWork];
    const dw = Math.max(bx1 - bx0, (by1 - by0) * a);
    for (let k = segK; k <= K; k++) {
      const o = (2 * M + (k % M)) * 4;
      path[o] = (bx0 + bx1) / 2;
      path[o + 1] = (by0 + by1) / 2;
      path[o + 2] = dw;
      path[o + 3] = curWork;
    }
    K++;
    if (!auto) advance(dp * (three ? 1.6 : 0.6)); // 立体の版: 指を大きく動かすほど、はっきり先へ進む
  }
  function lineTo(x: number, y: number) {
    if (!stroke) return;
    let dx = x - lx;
    let dy = y - ly;
    let d = Math.hypot(dx, dy);
    while (d >= dp) {
      const ux = dx / d;
      const uy = dy / d;
      if (first) {
        tx = ux;
        ty = uy;
        first = false;
      } else {
        // 向きは、少し ならす(幅の向きが、手の震えで暴れないように)。位置は ならさない。
        const mx = tx * 0.72 + ux * 0.28;
        const my = ty * 0.72 + uy * 0.28;
        const ml = Math.hypot(mx, my) || 1;
        tx = mx / ml;
        ty = my / ml;
      }
      lx += ux * dp;
      ly += uy * dp;
      slot(lx, ly);
      dx = x - lx;
      dy = y - ly;
      d = Math.hypot(dx, dy);
    }
  }

  // ---------- 状態を進める(描いた長さで)
  let focus = 0;
  const shown = new Set<number>();
  let lastState = 0;
  let trail = 0; // 残像の強さ(粒子のとき 1)
  let solid = 0; // 立体の強さ(床と影を出す)
  const sstep = (a: number, b: number, v: number) => {
    const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  function advance(len: number) {
    const n = Math.max(0, Math.floor(phase));
    seqAt(n + 1);
    phase += len / (Lmax * STATE_LEN * lenOf[n]);
    hold4();
    onPhase();
  }
  // 表現の並び: 毎回ランダム(直前の2つは避ける)。最初は帯から。
  // 0 帯 / 1 立体の紙 / 2 光の粒 / 3 浮き彫り / 4 リソグラフ / 5 フィルム / 6 刺繍 / 7 ピクセル / 8 点群 / 9 グリッチ
  const KINDS = 31;
  const ANALOG = [1, 0.85, 0, 0.5, 1, 1, 1, 0, 0, 0, 0.4, 0.7, 0.1, 0.3, 0.9, 0, 0.8, 0.1, 0, 0.8, 0.5, 0.7, 0.4, 0.6, 0.8, 0.5, 0.6, 0.6, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.3, 0.3, 0.2, 0.8, 0.6, 0.2, 0.4, 0.3, 0.6, 0.7, 0.6, 0.7]; // アナログらしさ(29 粒 と 30 割れる は、色の割れを掛けない)(画面全体の質感に使う)
  // 見た目が似ているものは入れない(技術が違っても、見た目が近ければ同じ)。表面だけの違い、写真が並ぶだけの札、帯と見分けのつかない変形(垂れる・流れ・波紋・立体写真)、点の重複(画素の落下・奥行きの点)、白い線の重複(糸)、紙の立体の重複(筒)も外した: 3 浮き彫り / 4 リソグラフ / 5 フィルム / 6 刺繍 / 7 ピクセル / 8 点群 / 9 グリッチ
  const ACTIVE = [0, 1, 2, 12, 13, 14, 15, 16, 19, 22, 23, 24, 25, 27];
  // 系統: 近い表現が続かないように、直前2つと同じ系統は選ばない。
  const FAM: Record<number, string> = {
    0: 'band', 14: 'fold', 1: 'ribbon', 23: 'ribbon', 2: 'lines', 13: 'scatter', 22: 'scatter', 15: 'bars', 24: 'pile', 27: 'big',
    12: 'pixel', 16: 'fringe', 19: 'drip', 25: 'liquid',
    8: 'lines', 18: 'wire', 20: 'flow', 17: 'points', 29: 'grain', 30: 'scatter', 21: 'tube',
    31: 'iri', 32: 'stick', 33: 'wrap', 34: 'glass', 35: 'glassline', 36: 'glassclear', 37: 'line3d', 38: 'morph3d', 39: 'mapline', 40: 'echo', 41: 'clifford', 42: 'hopf', 43: 'cone', 44: 'tess', 45: 'city', 46: 'twister', 47: 'spawn', 48: 'dev',
  };
  // 曲のように組む: 区間(イントロ / Aメロ / Bメロ / サビ / ドロップ / Cメロ)ごとに、使う表現・長さ・つなぎ方を変える。
  // 長さは「描く長さ」の倍率。ドロップは短く刻み、Cメロは長く伸ばす。区間の中では1つの表現が画面を占める。
  type Sec = { n: [number, number]; len: number; pool: number[]; sty: number[] };
  // 入れ替えた並び(data-set="sharp"。2026-11-23): 29表現を1つずつ見て、締まっているものに絞った。
  //   残す: 0 帯 / 1 立体の紙 / 17 奥行きの点 / 14 蛇腹 / 19 垂れる
  //   戻す: 8 点群の線 / 18 線だけの帯 / 20 流れに乗る
  //   入れ替え: 2 光の粒 → 29 粒、22 割れる → 30 割れる
  //   外す: 12 画素の落下 / 13 塵 / 15 棒の街 / 16 房 / 23 ばね / 24 積もる / 25 波紋 / 27 一枚を大きく(全面に写真を敷かない)
  //   本人の評価のあとで外した: 18 線だけの帯(写真の色を落として線にしている)/ 30 割れる(写真が分かれているだけ。割れる瞬間が無い)
  //   決まり: 写真が持っている色は落とさない(色を付け替える表現は、一段弱い)。8 は青緑をやめて、写真の色の点にした。
  const sharp = root.dataset.set === 'sharp' || three; // 立体の版も、帯そのものは「入れ替えた並び」と同じ
  // 立体の紙のねじりの強さ。塩梅を実機で探れるように、URL の ?tw=0.9 のように指定できる(既定 1.15。本人: 強めか、かなり強め)。
  const twLim = Math.max(0.2, Math.min(1.6, parseFloat(new URLSearchParams(location.search).get('tw') ?? '') || 1.15));
  // 既定は「帯に沿って貼る」(本人: よくて自然)。?map=window で、以前の「窓」。
  const mapStrip = new URLSearchParams(location.search).get('map') !== 'window';
  // 立体の紙: 急な折り返しで紙を折る(試し)。?fold=1 のときだけ。
  const foldOn = new URLSearchParams(location.search).get('fold') === '1';
  const flatDbg = new URLSearchParams(location.search).get('flat') === '1'; // 確かめ用: ねじれなし
  const SECS: Record<string, Sec> = sharp
    ? {
        intro: { n: [1, 1], len: 1.4, pool: [0], sty: [0] },
        // つなぎ方 4: いまある帯は変えず、描いた先から次の表現が出てくる(本人の案。ドロップの一撃だけは、帯ごと切り替える)。
        // 「描いた先から」(4)は、いったん外した: 帯の上に、変わりかけの状態が残り続け、切れ目や半端な絵が増えた(本人: 悪化)。仕組みは残してある。
        // 21 筒(3Dの管)を戻した。元の並びにも入っておらず、落ちていた。
        A: { n: [1, 2], len: 0.95, pool: [0, 1, 14, 21], sty: [0, 1, 3] },
        B: { n: [2, 3], len: 0.5, pool: [8, 29, 20, 17], sty: [1, 3, 2] },
        chorus: { n: [1, 2], len: 1.2, pool: [1, 17, 29, 21], sty: [3, 0] },
        drop: { n: [5, 8], len: 0.2, pool: [29, 8, 20, 19, 17, 14, 21], sty: [2] },
        P: { n: [1, 1], len: 3.2, pool: [28], sty: [1] },
        C: { n: [1, 1], len: 1.6, pool: [19, 20, 29], sty: [1] },
      }
    : {
        intro: { n: [1, 1], len: 1.4, pool: [0], sty: [0] },
        A: { n: [1, 2], len: 0.95, pool: [0, 14, 1, 23], sty: [0, 1, 3] },
        B: { n: [2, 3], len: 0.5, pool: [12, 15, 16, 2, 24], sty: [1, 3, 2] },
        chorus: { n: [1, 2], len: 1.2, pool: [27, 25, 22, 1], sty: [3, 0] },
        drop: { n: [5, 8], len: 0.2, pool: [13, 22, 12, 24, 19, 2, 15, 27, 25, 14], sty: [2] },
        P: { n: [1, 1], len: 3.2, pool: [28], sty: [1] },
        C: { n: [1, 1], len: 1.6, pool: [19, 16, 25], sty: [1] },
      };
  let onlyOn = false;
  let devOn = false; // 展開の流れ(48)。three で、?only も ?flow=parts もないとき
  if (three) {
    // 立体の表現を、当初の並びに足す(31 虹の立体 / 32 貼り込んだ立体 / 33 立体に巻く)。?only=31 のように指定すると、帯とその表現だけを行き来する(確かめ用)。
    SECS.A.pool.push(33, 31, 37); SECS.B.pool.push(32, 31, 38); // 37 線の立体 / 38 線の立体が次の立体へ移る(2026-11-26、本人:「モーフィング的に変わる、アウトライン表示、込みで広く」)
 // 本人(2026-11-25):「この表現(ガラス)は、帯に落とし込む系ではないと思う」→ 帯の線から作るガラス(35・36)は、並びから外した(?only=35 / 36 では見られる)。
    SECS.chorus.pool.push(31, 32, 33, 38); SECS.C.pool.push(32, 33, 37); // ドロップ(0.4秒の ぶつ切り)には入れない
    // 帯から育つ展開(2026-11-27): 39 写像の線(Ayumu Nagamatsu の図形から)/ 40 増える帯 → 空間
    // 次元が1つずつ増える(本人 2026-11-27:「2Dで描くという原初の動作から、次元が増えて3次元になり、コンテンツは1次元増えて4次元のような展開」):
    //   前半(イントロ・Aメロ・Bメロ)は平面の帯 → サビで帯が増えて奥行きになる(40)→ Cメロのあとに4次元(39、4つめの軸は作品)。
    // パートをはっきり分ける(本人 2026-11-27:「もっとはっきりパートを分けて欲しい」)。パートの中では、その次元の表現だけを使う。
    //   2D: 平らな帯の表現だけ(奥行きは画面の作りで切ってある)/ 3D: 帯が増えて起き上がる所から入る / 4D: 光の線だけ
    SECS.A2D = { n: [1, 2], len: 0.95, pool: [0, 29, 20, 19], sty: [0, 1, 3] };
    SECS.B2D = { n: [2, 3], len: 0.5, pool: [8, 29, 20, 19, 0], sty: [1, 3, 2] };
    SECS.drop2D = { n: [5, 8], len: 0.2, pool: [29, 20, 19, 8, 0], sty: [2] };
    SECS.up = { n: [1, 1], len: 2.6, pool: [40], sty: [0] };
    SECS.chorus.pool = [1, 17, 21, 31, 32, 33, 38, 40];
    SECS.B3 = { n: [2, 3], len: 0.6, pool: [1, 17, 21, 31, 37, 40], sty: [1, 3] };
    SECS.drop3 = { n: [5, 7], len: 0.25, pool: [17, 21, 1, 14, 31], sty: [2] };
    SECS.D4 = { n: [1, 1], len: 3.4, pool: [39], sty: [0] };
    const only = parseInt(new URLSearchParams(location.search).get('only') ?? '', 10);
    if (only >= 0) { onlyOn = true; for (const k of Object.keys(SECS)) if (k !== 'intro' && k !== 'P') SECS[k].pool = [only, 0]; }
    devOn = !onlyOn && new URLSearchParams(location.search).get('flow') !== 'parts';
  }
  // ハイパーポップのMVやライブ演出の速さ: ドロップを多めに、プロフィール(P)も曲の中に置く。
  // 入れ替えた並びでは、プロフィールを曲の中に置かない(見ることと読むことを混ぜない。プロフィールは About のページへ)。
  const FORM = sharp
    ? three
      ? ['intro', 'A2D', 'B2D', 'drop2D', 'A2D', 'B2D', 'up', 'chorus', 'B3', 'drop3', 'chorus', 'D4']
      : ['intro', 'A', 'B', 'drop', 'chorus', 'B', 'drop', 'A', 'B', 'chorus', 'drop', 'C', 'drop', 'chorus']
    : ['intro', 'A', 'B', 'drop', 'chorus', 'P', 'B', 'drop', 'A', 'B', 'chorus', 'drop', 'C', 'drop', 'chorus', 'P'];
  const BEAT = 1.9; // 長さ1の区間が、触らずに進む秒数
  const LOOP = 1; // 2周目以降は Aメロから
  let formI = 0;
  const seq: number[] = [];
  const secOf: string[] = [];
  const lenOf: number[] = [];
  const styOf: number[] = [];
  const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
  // 立体の版: パートごとに、そのパートの表現を「1回ずつ」並べる(本人 2026-11-27:「1表現が複数回出てきてしまってる？」)。
  //   2D: 帯から入り、平らな表現を1回ずつ / 3D: 4本の帯が起き上がって入り、立体の表現を1回ずつ(ガラスは、立体の紙と筒の間)/ 4D: 光の線
  // 周を重ねるたびに、パートの中の順番を入れ替える。
  let partI = 0;
  // これまで作った表現を、次元ごとに全部使う(本人 2026-11-27:「何回もリファレンスを投げて表現を増やしてきた。使える表現が5つってなんだ？」)。
  // 外したのは、本人が外すと言ったものだけ: 4 リソ・5 フィルム・6 刺繍(写真の色を変える/見た目だけの違い)、18 線だけの帯(色を落とす)、
  //   30 割れる(写真が分かれているだけ)、27 全画面(平面の四角)、28 プロフィール(About へ)、35・36 帯の線から作るガラス(帯に落とし込む系ではない)。
  // 2D: 平らな帯の上で起きる表現 / 3D: 面が立ち、奥行きで見せる表現(帯が4本に増えて起き上がる 40 から入る。ガラス 34 と立体は別に入れる)
  // 分け方は技術ではなく見え方(本人 2026-11-27:「3Dの技術を使っているかより、実際に3Dに見えるか平面に見えるかで分類」)。
  // 画面で1つずつ見て、平らに見えるもの / 立体に見えるもの に分けた。
  // 似すぎている表現は外す(本人 2026-11-27:「あまりにも似すぎてる表現は落とそう。重なった写真と、写真が連なるやつとか」)。
  // 外したもの(?only=N では見られる): 10 札の蛇・11 置いていく写真(写真の札が並ぶ。互いに同じ)、3 浮き彫り・26 立体写真(帯とほぼ同じに見える)、
  // 12 画素の落下(7 ピクセルと同じ)、17 奥行きの点(8 の縞のねじれと同じ)、24 積もる(25 波紋と同じ波)、31 虹の立体・37 線の立体(32・38 と同じ形)。
  const P2D = [2, 7, 9, 13, 14, 16, 19, 22, 29, 47];
  const P3D = [8, 15, 20, 23, 25, 45, 46];
  // 表現ごとの長さ(1 = BEAT 秒)。その表現が見えて読めるまでにかかる時間で決めた。
  const LEN: Record<number, number> = {
    0: 1.0, 2: 1.2, 3: 1.2, 7: 0.8, 9: 0.7, 10: 1.2, 11: 1.0, 12: 0.9, 13: 1.1, 14: 1.0, 16: 1.2, 19: 1.3, 22: 1.1, 26: 1.1, 29: 0.8,
    40: 2.6, 1: 1.4, 8: 1.6, 15: 1.1, 17: 1.3, 20: 1.3, 21: 1.4, 23: 1.4, 24: 1.4, 25: 1.3, 34: 4.4, 31: 1.8, 32: 1.8, 33: 1.8, 37: 1.8, 38: 2.4,
    39: 2.6, 41: 3.6, 42: 3.0, 43: 3.4, 44: 3.4, 45: 2.4, 46: 4.2, 47: 3.0,
  };
  const shuffle = <T,>(a: T[]) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const push1 = (c: number, sec: string, len: number, sty: number) => { seq.push(c); secOf.push(sec); lenOf.push(len * (0.92 + Math.random() * 0.16)); styOf.push(sty); };
  const growParts = () => {
    const P = partI % 3;
    partI++;
    if (P === 0) {
      push1(0, 'A2D', partI === 1 ? 1.4 : 1.0, 0);
      for (const c of shuffle(P2D)) push1(c, 'A2D', LEN[c] ?? 1, pick([0, 1, 3]));
    } else if (P === 1) {
      push1(40, 'up', LEN[40], 0);
      const others = shuffle([...P3D, ...(objReady ? [32, 33, 38] : [])]);
      const core = Math.random() < 0.5 ? [1, 34, 21] : [21, 34, 1];
      const at = Math.floor(Math.random() * (others.length + 1));
      const list = [...others.slice(0, at), ...core, ...others.slice(at)];
      for (const c of list) push1(c, 'B3', LEN[c] ?? 1.2, c === 34 ? 1 : pick([1, 3]));
    } else {
      // 4D: 写真の帯にこだわらない(本人 2026-11-27:「不必要でもっと違う表現があったら、写真入りの帯を途中から捨ててもいい」)
      for (const c of shuffle([39, 41, 42, 43, 44])) push1(c, 'D4', LEN[c] ?? 3, c === 39 ? 0 : 1);
    }
  };
  // 展開の流れ(48): 最初の1カットだけ帯。そこから先は、止まらずに展開していく(本人 2026-11-27:「最初の1カットからどんどん展開されていければ、
  // 僕の画像や帯は使わなくていい。もっと自由にやってみて」)。これまでのパートごとの並びは ?flow=parts で見られる。
  const growDev = () => {
    if (!seq.length) push1(0, 'intro', 2.2, 0);
    push1(48, 'DEV', 1e5, 0);
  };
  const grow = () => {
    if (devOn) return growDev();
    if (three && !onlyOn) return growParts();
    const name = FORM[formI];
    formI = formI + 1 < FORM.length ? formI + 1 : LOOP;
    const S0 = SECS[name];
    const S = !three || objReady ? S0 : { ...S0, pool: S0.pool.filter((c) => c < 31 || c >= 39) }; // 立体のデータが届くまでは、立体の表現を選ばない
    const cnt = S.n[0] + Math.floor(Math.random() * (S.n[1] - S.n[0] + 1));
    // ガラスの立体(34)は、サビに組み込む(本人 2026-11-25:「いいじゃん 組み込もう」)。
    // サビの頭は 必ず「帯 → ガラスの立体」。帯から変形して現れるように、直前に 短く帯を置く。ガラスは長く見せる(形が1〜2回 変わるくらい)。
    if (three && name === 'chorus' && !onlyOn) {
      for (const [c, len, sty] of [[0, 0.55, 0], [34, 4.4, 1]]) { seq.push(c); secOf.push(name); lenOf.push(len * (0.92 + Math.random() * 0.16)); styOf.push(sty); }
    }
    for (let i = 0; i < cnt; i++) {
      const a = seq.length ? seq[seq.length - 1] : -1;
      const b = seq.length > 1 ? seq[seq.length - 2] : -1;
      let c = pick(S.pool);
      if (three && a === 34) c = pick([1, 21]); // ガラスの次は、帯の仲間(立体の紙か筒)へ変形して戻る。粒へは行かない
      let guard = 0;
      // 直前と同じ表現・同じ系統は避ける(区間の候補が少ないときは、同じ表現だけ避ける)。
      while (!(three && a === 34) && S.pool.length > 1 && (c === a || (guard < 60 && (FAM[c] === FAM[a] || c === b))) && guard++ < 200) c = pick(S.pool);
      seq.push(c);
      secOf.push(name);
      lenOf.push(S.len * (0.85 + Math.random() * 0.3) * (c >= 31 ? 1.7 : 1)); // 立体の表現は、長めに見せる
      styOf.push(pick(S.sty));
    }
  };
  const seqAt = (n: number) => {
    while (seq.length <= n) grow();
    return seq[n];
  };
  const styAt = (n: number) => {
    seqAt(n);
    return styOf[n];
  };
  let secHook: (name: string, cut: boolean) => void = () => {};
  let frameW = 0; // 曲の中で、プロフィールの額になっている強さ
  let lastSec = '';
  let sFrom = 0;
  const devIdsNow = () => { const op = openX > 0.001 || ovX > 0.001, vf = op ? -1 : sFrom, vt = op ? -1 : sTo; return (vf === 0 || vf === 48) && (vt === 0 || vt === 48); };
  let sTo = 0;
  // パート: 2D(描く)→ 3D(帯が増えて奥行きになる)→ 4D(作品の軸を足して、4次元で回す)。立体の版だけ。それ以外の版は、ずっと 2D のまま(奥行きは今までどおり)。
  const PART: Record<string, number> = three ? { intro: 0, A2D: 0, B2D: 0, drop2D: 0, up: 1, chorus: 1, B3: 1, drop3: 1, D4: 2 } : {};
  // 展開(48)の時刻: 46.5秒で、線の所(1.2秒)へ戻って続く。パートは、その時刻で決まる(2D 紙 → 3D 床と塔 → 4D 光 → 2D 紙)。
  const DEV_END = 103.5, DEV_LOOP = 1.2;
  let devT = 0;
  let devHold = false;
  const devLoop = (t: number): [number, number] => (t <= DEV_END ? [t, 0] : [DEV_LOOP + ((t - DEV_LOOP) % (DEV_END - DEV_LOOP)), 1 + Math.floor((t - DEV_LOOP) / (DEV_END - DEV_LOOP))]);
  const devPart = (t: number) => (t < 17.5 ? 0 : t < 39.5 ? 1 : (t >= 42.8 && t < 54.0) || (t >= 56.0 && t < 61.5) || (t >= 72.0 && t < 84.0) ? 0 : t < 103.3 ? 2 : 0); // 管の間(56〜61.5)は、刷りの仕上げ(光をにじませない)。2026-11-29: 4次元のトーラス(42.8〜54)も同じ(白い面が にじんで、白い面の黒い格子が消えた)
  const devCanDraw = () => !devOn || devT <= 0 || devLoop(devT)[0] < 7.5; // 描けるのは、紙が始まってから しずくの間まで
  // 紙の鳴り方(クラドニ図形)。触らなければ、2.6秒ごとに次の鳴り方へ。触っている間は、指の所から輪が広がる(シェーダー側)。
  const CHL = [[1, 4, 1], [2, 5, -1], [3, 7, 1], [2, 3, 1], [4, 7, -1], [1, 6, 1], [3, 5, -1], [5, 8, 1], [2, 7, 1], [3, 4, -1]];
  let chlA = CHL[0], chlB = CHL[0], chlX = 1, chlI = 0, chlAt = 0, chlR = 0, chlW = 0;
  const TUNE = CHL.slice().sort((a, b) => a[0] + a[1] - (b[0] + b[1])); // 調律の並び: 粗い模様 → 細かい模様
  let tuneOn = false, tuneMu = 0;
  // 2026-11-30 本人: 升目(配列ディザ)の版は「使えない」(線をやめる意味ではなく、線を磨く案を探していた)。既定は、作り直しの前の線の版(稜線の粒)に戻す。
  // 升目の版は消さずに ?car=dither の時だけ出す(その時だけ: 回る量 4割、入れ替え 1.5秒・斜めの帯、グレアなし、帯ごとの半回転)。?car=old は既定と同じ
  const CAR_OLD = new URLSearchParams(location.search).get('car') !== 'dither';
  const GRASS_OLD = new URLSearchParams(location.search).get('grass') === 'old'; // 確認用: 芽(毛)の場面を、作り直しの前の見え方で見る
  const JOIN_PREV = !GRASS_OLD && new URLSearchParams(location.search).get('join') === 'prev'; // 確認用: 毛 → 植物のつなぎを、2026-12-01 の直しの前(大きな渦で株の根へ運ぶ)で見る
  const JOIN_OLD = GRASS_OLD || new URLSearchParams(location.search).get('join') === 'old'; // 確認用: 毛 → 植物のつなぎを、作り直しの前(粒が まっすぐ飛んで入れ替わる)で見る
  const FLAT = new URLSearchParams(location.search).get('flat') === '1'; // 確認用
  let tyWant = 0; // 字(?type=mix): いまの時刻で、字を砂に入れるか(毎コマ 決める)
  const chlTo = (m: number[]) => {
    if (m[0] === chlB[0] && m[1] === chlB[1] && m[2] === chlB[2]) return;
    chlA = chlB; chlB = m; chlX = 0; boost = Math.max(boost, 0.16);
    tyWa = tyWb; tyWb = tyWant;
  };
  // 4次元の回り: なぞると回り、離すと慣性で回り続けて、もとの速さに戻る
  const rot4 = [0, 0.4, 0], rv4 = [0.3, 0.19, 0.08];
  // 線の束: 横に払うと ねじれ(惰性あり)、縦に払うと上の円の大きさ。触りはじめは、いまの形から始める
  const bun = [0, 1, 0.6, 0];
  let bunTwV = 0, knobWas = false;
  // 指の通った跡(0.04秒ごとに10点。位置・速さ・時刻)
  const TRN = 10, trX = new Float32Array(TRN * 4), trT = new Float64Array(TRN).fill(-99), trA = new Float32Array(TRN).fill(99), trO = new Float32Array(TRN * 4);
  let trI = 0, trLast = 0, trPX = 0, trPY = 0, fingX = 0, fingY = 0, fingOn = 0, sunX = -1, sunY = -1, prX = 0, prY = 0, prT = 0, glareK = 0;
  let penVX = 0, penVY = 0, penV = 0, lastPX = 0, lastPY = 0, sndV = 0;
  // なぞりの音の種類(1 ペン / 2 墨 / 3 板 / 4 焼けた紙 / 5 毛 / 6 植物 / 7 機材 / 8 4次元 / 9 管 / 10 銀河 / 11 網 / 12 クライン)。2026-11-30: 17.5秒より後の場面にも音(以前は 0 = なし)。境目は、絵が切り替わる時刻(sfx.ts は、種類が1つ進んだ瞬間に、その場面の出来事の音を1回鳴らす)
  const sndKind = (d: number) => (d < 2.2 || d >= 99 ? 1 : d < 9.5 ? 2 : d < 17.5 ? 3 : d < 19.8 ? 4 : d < 27.5 ? 5 : d < 36 || (!objReady && d < 42.5) ? 6 : d < 43 ? 7 : d < 54 ? 8 : d < 61.5 ? 9 : d < 72 ? 10 : d < 84 ? 11 : 12);
  // 場面の変わり目(反転と明るさの山)
  // 場面の変わり目の反転は、次元の境目の3回だけ(2026-11-28 本人「反映して」。3つの AI: 同じ強さの反転が多すぎる)。以前: [17.5, 34.5, 39.5, 60, 72, 84, 96]
  const DEV_CUTS = [17.5, 39.5, 72];
  // 1周の配分(同じ日): 長く同じに見える区間だけ、時刻を速く進める(場面の中身・順番は そのまま)。約103.5秒 → 約85秒。
  // [始まり, 終わり, 速さ]。出入りの0.6秒で、速さを なめらかに変える。?long=1 で、もとの配分。
  const CHL_LONG = new URLSearchParams(location.search).get('chl') === 'long'; // 砂だけのクラドニを 前の長さ(約7秒)で。2026-12-23 本人「通常クラドニのところながいかもね」→ 既定は約4秒(砂の跳ねる速さは変えず、止まって待つ時間を削る)
  const DEV_SPEED: [number, number, number][] = new URLSearchParams(location.search).get('long') === '1' ? [] : [[11.5, 17.0, CHL_LONG ? 1.25 : 4.0], [21.5, 26.5, GRASS_OLD ? 2.5 : 1.8], [36.6, 39.4, 0.25], [39.8, 42.0, 2.0], [63.5, 71.5, 2.0], [87.5, 98.5, 2.5]];
  // 2026-11-30: 毛の場面(21.5〜26.5秒)の早送りを 2.5倍 → 1.8倍に(作り直した毛は、生える前線・伸び・毛並みの波を見せる時間が要る。以前の芽は絵が変わらないので 2.5倍で飛ばしていた。?grass=old では 2.5倍のまま)
  const devSpeed = (t: number) => {
    for (const [a, b, k] of DEV_SPEED) if (t >= a && t < b) return 1 + (k - 1) * Math.min(1, (t - a) / 0.6, (b - t) / 0.6);
    return 1;
  };
  // ---- クライン群(4次元の先)。複素数は [実部, 虚部]
  type Cx = [number, number];
  const cA = (a: Cx, b: Cx): Cx => [a[0] + b[0], a[1] + b[1]];
  const cS = (a: Cx, b: Cx): Cx => [a[0] - b[0], a[1] - b[1]];
  const cM = (a: Cx, b: Cx): Cx => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
  const cD = (a: Cx, b: Cx): Cx => { const d = b[0] * b[0] + b[1] * b[1] || 1e-12; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
  const cQ = (a: Cx): Cx => { const r = Math.hypot(a[0], a[1]); return [Math.sqrt(Math.max(0, (r + a[0]) / 2)), (a[1] < 0 ? -1 : 1) * Math.sqrt(Math.max(0, (r - a[0]) / 2))]; };
  const cK = (k: number, a: Cx): Cx => [a[0] * k, a[1] * k];
  // おばあちゃんのレシピ(Mumford, Series, Wright『Indra's Pearls』): 2つのトレース ta, tb から、生成元 a, b を作る
  const grandma = (ta: Cx, tb: Cx) => {
    const I: Cx = [0, 1];
    const tt = cM(ta, tb);
    const disc = cQ(cS(cM(tt, tt), cK(4, cA(cM(ta, ta), cM(tb, tb)))));
    const tab = cK(0.5, cS(tt, disc));
    const z0 = cD(cM(cS(tab, [2, 0]), tb), cA(cS(cM(tb, tab), cK(2, ta)), cK(2, cM(I, tab))));
    const a00 = cK(0.5, ta);
    const a01 = cD(cA(cS(cM(ta, tab), cK(2, tb)), [0, 4]), cM(cA(cK(2, tab), [4, 0]), z0));
    const a10 = cD(cM(cS(cS(cM(ta, tab), cK(2, tb)), [0, 4]), z0), cS(cK(2, tab), [4, 0]));
    const b00 = cK(0.5, cS(tb, [0, 2])), b01 = cK(0.5, tb), b11 = cK(0.5, cA(tb, [0, 2]));
    const a = [a00, a01, a10, a00], b = [b00, b01, b01, b11];
    const inv = (m: Cx[]) => [m[3], cK(-1, m[1]), cK(-1, m[2]), m[0]];
    return [a, b, inv(a), inv(b)];
  };
  // 形の道のり: アポロニウスの網(2, 2)→ ねじれた網 → 首飾り → 非対称の渦 → 流れの形(ここで止めて、終わらない流れにする)
  const KLEIN_OLD = new URLSearchParams(location.search).get('klein') === 'sphere'; // 確認用: 以前の球(面の流線と極限集合)
  // 平面(72〜84秒)はアポロニウスの網そのもの。以前は、球になりながら 網(2, 2)から流れの形へ変えた。
  // 2026-11-29: 潜る絵は、形が途中で変わると 粒の写しが跳ぶので、切った瞬間から流れの形のまま(以前の球では、前の道のり)
  const KPATH: [number, Cx, Cx][] = KLEIN_OLD ? [[84, [2, 0], [2, 0]], [86.5, [1.87, 0.1], [1.87, -0.1]]] : [[84, [1.87, 0.1], [1.87, -0.1]]];
  const kmArr = new Float32Array(32);
  let kOff: Cx = [0, 0], kFlowS = 0, kFlowV = 0.16;
  // 2026-11-30 クライン(模様の版。?klein=tile): 画素ごとに群のタイルを求めて白黒に塗る(KP_FS)。既定(?klein=old も同じ)は 粒で潜る版、?klein=sphere で球
  const TUBE_OLD = new URLSearchParams(location.search).get('tube') === 'old'; // 確認用: 管の 指への反応を 以前のまま(指の跡で粒が押される)
  const uTubeFL = U('uTubeF');
  let tbTw = 0, tbLo = 0;
  // 2026-12-01(4次元の輪 → 管のつなぎの直し): 管は いつも 管の頭(管の上の位置 0)から伸びていた。頭の位置は 4次元の向き(時間と指で変わる)しだいで、
  // 輪と関係のない所(1周めは 右の辺)に出て、輪が消えた後の 約0.5秒、画面の大半が空の黒になり、管が辺から運び込まれるように入った。
  // 切り替わりのコマで、輪が最後に見えていた所(画面の上の重心)に いちばん近い 管の芯の位置を求め、そこから伸ばす(伸びる速さ・向き・伸びきった後の絵は そのまま)
  let tbU0 = 0;
  const tubeStart = (tPrev: number): number => {
    const port = vw < vh, ms = Math.min(vw, vh);
    let gx = vw / 2, gy = vh / 2;
    if (!RING_OLD && !RING4 && !LAB4) {
      // 輪の重心: シェーダーの d4DCut と同じ切り口(cutW・cutA・cutB・cutC は 前のコマ = 輪の最後のコマの値)と 同じ見る向き。切り口の空間を粗い格子で調べ、物の中の点を平均する
      const rot = (v: number[], a: number, i: number, j: number) => { const c = Math.cos(a), sn = Math.sin(a), vi = v[i], vj = v[j]; v[i] = c * vi - sn * vj; v[j] = sn * vi + c * vj; };
      const E = [0, 1, 2, 3].map((k) => { const v = [0, 0, 0, 0]; v[k] = 1; rot(v, cutC, 2, 3); rot(v, cutB, 1, 3); rot(v, cutA, 0, 3); return v; });
      const O4 = E[3].map((x) => x * cutW);
      const vp4 = port ? RGP.pitchP : RGP.pitchL, vy4 = RGP.yaw, rl4 = port ? RGP.rollP : RGP.rollL, cr = Math.cos(rl4), sr = Math.sin(rl4);
      const xv = [Math.cos(vy4), 0, Math.sin(vy4)], yv = [Math.sin(vy4) * Math.sin(vp4), Math.cos(vp4), -Math.cos(vy4) * Math.sin(vp4)];
      const sx = [0, 1, 2].map((i) => cr * xv[i] - sr * yv[i]), sy = [0, 1, 2].map((i) => sr * xv[i] + cr * yv[i]);
      const c01 = (x: number) => Math.min(1, Math.max(0, x)), eo = c01((tPrev - 53.2) / 0.8), eOut = eo * eo * (3 - 2 * eo), ex = port ? RGP.exP : RGP.exL;
      const Sg = ms * (port ? RGP.kP : RGP.kL) * (1 - (1 - RGP.exK) * eOut);
      let n = 0, ax = 0, ay = 0;
      for (let a = -2.6; a <= 2.61; a += 0.26) for (let b = -2.6; b <= 2.61; b += 0.26) for (let c = -2.6; c <= 2.61; c += 0.26) {
        const x = [0, 1, 2, 3].map((i) => O4[i] + a * E[0][i] + b * E[1][i] + c * E[2][i]);
        if (Math.hypot(Math.hypot(x[0], x[1]) - 1, Math.hypot(x[2], x[3]) - 1) < 0.42) { ax += a * sx[0] + b * sx[1] + c * sx[2]; ay += a * sy[0] + b * sy[1] + c * sy[2]; n++; }
      }
      const ox = ((port ? RGP.oxP : RGP.oxL) + (ex[0] - 0.5) * eOut) * vw, oy = ((port ? RGP.oyP : RGP.oyL) + (ex[1] - 0.5) * eOut) * vh;
      gx = vw / 2 + ox + (n ? (ax / n) * Sg : 0); gy = vh / 2 + oy - (n ? (ay / n) * Sg : 0);
    }
    // 管の芯(シェーダーの dKnotP(dKnot4(u)) と同じ式)の、画面の上で いちばん近い所
    const S4 = ms * 0.42, ra = 0.3 * Math.sin(rot4[0] * 0.8), rb = rot4[1], rg = rot4[2], N = 720;
    let best = 1e18, bu = 0;
    for (let i = 0; i < N; i++) {
      const u = (i / N) * 2 * Math.PI;
      let x = Math.cos(2 * u) * 0.70710678, y = Math.sin(2 * u) * 0.70710678, z = Math.cos(3 * u) * 0.70710678, w = Math.sin(3 * u) * 0.70710678;
      { const x1 = x * Math.cos(ra) - w * Math.sin(ra), w1 = x * Math.sin(ra) + w * Math.cos(ra); x = x1; w = w1; }
      { const z1 = z * Math.cos(rb) - w * Math.sin(rb), w1 = z * Math.sin(rb) + w * Math.cos(rb); z = z1; w = w1; }
      { const x1 = x * Math.cos(rg) - y * Math.sin(rg), y1 = x * Math.sin(rg) + y * Math.cos(rg); x = x1; y = y1; }
      const dn = Math.max(1 - w, 0.004); let px = x / dn, py = y / dn, pz = z / dn;
      const sq = Math.sqrt(Math.sqrt(1 + Math.pow(Math.hypot(px, py, pz) / 2.8, 4))); px /= sq; py /= sq; pz /= sq;
      const zz = Math.min(600, Math.max(-900, pz * S4 * 0.8)), pk = 1500 / (1500 - zz);
      const dx = px * S4 * pk + vw / 2 - gx, dy = py * S4 * pk + vh / 2 - gy, d = dx * dx + dy * dy;
      if (d < best) { best = d; bu = i / N; }
    }
    return bu;
  };
  const GASK_PREV = new URLSearchParams(location.search).get('gask') === 'prev'; // 確認用: 網の 指への反応を 2026-11-30 の入れ替えの前に(指の跡で輪が曲がる)。?gask=old は それより前の 流れ込む網
  const uGkFL = U('uGkF');
  let gkCrk = 0, gkTapS: [number, number, number, number] | null = null;
  // 2026-11-30 夜(本人「戻してください」): 銀河の既定を、線だけの版の前(粒の版。指への反応・視点の傾き・束の光の巡り・管 → 銀河の切り替え直後の振る舞い も前のとおり)に戻した。
  // 線だけの版は ?gal=line の時だけ。?gal=old は 既定と同じ
  const GAL_OLD = new URLSearchParams(location.search).get('gal') !== 'line';
  // 確認用(window.__morph.glp): 銀河(線の版)の置き方。roll = 画面の中での傾き(rad)、k = 大きさ、ox・oy = ずれ(画面に対する割合)。P = 縦長、L = 横長
  const GLP = { rollP: -0.42, kP: 1.12, oxP: 0.03, oyP: -0.04, rollL: -1.22, kL: 0.5, oxL: 0.02, oyL: 0.0 };
  const KLEIN_Q = new URLSearchParams(location.search).get('klein');
  // 2026-11-30 夜(本人「クラインの絵柄を大きく変えることを指示したつもりはない」「クラインのグレアや滲みを消すのも特に指示してなくて」): 既定を、模様の版の前(粒で潜る版。グレア・にじみ・虹のにじみ・周辺の落ち・終わり方・なぞって潜る速さ も前のとおり)に戻した。
  // 白黒の模様の版は ?klein=tile の時だけ。?klein=old は 既定と同じ。?klein=sphere は そのまま
  // 2026-12-01 立体の試作(?klein=3d): 模様の版と同じ群・同じ時刻の道のり・同じ指の働きで、円板をドームに立ち上げる(K3_FS)。
  // 浮動小数の表へ描けない端末(EXT_color_buffer_float なし)では、模様の版のまま。陰の描き方は &k3s=0(粒)/ 1(縁)/ 2(筋)
  const K3D = three && KLEIN_Q === '3d' && !!gl.getExtension('EXT_color_buffer_float');
  const K4 = three && (KLEIN_Q === 'qj' || KLEIN_Q === 'ap') ? (KLEIN_Q === 'qj' ? 1 : 2) : 0; // 候補 B(四元数のジュリア集合の断面)/ C(アポロニウスの球の詰め込み)
  const kpProg = three && (KLEIN_Q === 'tile' || KLEIN_Q === '3d' || K4) ? build(FADE_VS, K4 ? K4_FS : K3D ? K3_FS : KP_FS) : null;
  const k4U = K4 && kpProg ? Object.fromEntries(['uS', 'uQ', 'uKZ', 'uCo', 'uCf', 'uCr', 'uCu', 'uL', 'uCam', 'uR', 'uR2'].map((n) => [n, gl.getUniformLocation(kpProg, n)])) : null;
  // 2026-12-02 案(本人「Bが第一候補で、もう少しルールが見やすいといいね」「Cは塊の構造体の周りをカメラが回ってるだけなの勿体無いな」)。&qr= で選ぶ。0 = 前の版(e377d29)
  //   同じ日の追加(本人「3秒で決まりを言えるかだと単純になりすぎる…今のもかっこよくはある」): 前の版の複雑さ・密度は保ち、決まりの手がかりを1つだけ足す案を 1・2 にした。
  //   B(?klein=qj): 1 刃(前の版の形のまま、平らな前線が一定の拍で形を通り抜け、通った側から 切る位置 w が次の値へ替わる)/ 2 拍子(前の版のまま、w を 一定の拍で 段々に進める)
  //     3 入れ子(作り直し: 同じ形の中に 同じ向き・同じ比率の 同じ形が2つ。外の段から順に開く)/ 4 板の流れ(試作: 刃が形を輪切りにし、板が流れていく)/ 5 分裂(試作: 1つの塊が 拍ごとに2つへ割れる)。4・5 は 情報量が落ちたので 不採用、比べ用に残す
  //   C(?klein=ap): 1 組み上がる(カメラは回らず、ゆっくり寄るだけ。大きい球から順に現れて 隙間を埋める)
  // 2026-12-02 夕(本人「刃っていうのは正直よくわからない」「どう頑張っても理解させることはできないと思う。より見たことない動きになっていれば何でもいいな」):
  //   決まりを見せる狙いは捨て、前の版(&qr=0)の見え方のまま 動きだけを替える案を &qm= で選ぶ。0 = 前の版(動きも前のまま)/ 1 = 4次元の回転 / 2 = 縞だけが流れる / 3 = 生まれて消える。
  //   ?klein=qj の既定は KQM_DEF。&qm を付けずに &qr を付けた時は、前の案(&qr)のまま
  const KQM_DEF = 2; // 2026-12-02: 止め絵が前の版に いちばん近く強いまま、縞が形と無関係に流れる 2 を既定に(1 は 動きは新しいが 終盤の止め絵が単純な面になる。3 は 暗く欠けた絵が多い)
  const qsK = new URLSearchParams(location.search), QMP = qsK.get('qm');
  const KQM = K4 === 1 && (QMP !== null || qsK.get('qr') === null) ? Math.max(0, Math.min(3, Math.floor(Number(QMP ?? KQM_DEF)) || 0)) : -1;
  const KQR = K4 && KQM < 0 ? Math.max(0, Math.min(K4 === 1 ? 5 : 1, Math.floor(Number(qsK.get('qr') ?? 1) || 0))) : 0;
  // 確認用(window.__morph.k5): 案の数値。Co・tg = 視点と見る先、up = 上の向き、L = 光(画面の 右・上・奥 の割合)、fk = 焦点距離(画面の高さに対して)。時刻は 場面に入ってからの 実際の秒(早送りの区間を戻した秒)
  const KQI = K4 === 1 ? [0, 5, 4, 2, 1, 3][KQR] : KQR; // シェーダーの中の番号(uR.x)
  const K5 = {
    bt: { T: 0.9, e: 0.28 }, // 拍子: 拍の長さ(実際の秒)と、1拍のうち w が動く割合
    bb: { T: 1.6, n: [0.3, -0.5, 0.8], r: 1.7 }, // 刃: 前線が形を通り抜ける周期(実際の秒)、前線の向き、通り抜ける幅(±r)
    b1: { Co: [-0.4, -2.5, 0.7], tg: [-1.0, 0, 0], up: [1, 0, 0.4], L: [0.2, 0.6, -0.75], fk: 1.0, F0: 2.2, v: 0.4, D: 0.16, th: 0.05, x0: -1.25, Ft: 5.0, w: 0.0, tmax: 14 },
    b2: { D: [1.9, -3.8, 1.4], L: [-0.75, 0.35, -0.3], fk: 1.0, o0: 0.6, v: 0.38, lag: 1.6, DL: 0.16, th: 0.18, tR: 0.035, tmax: 14 },
    b3: { Co: [1.9, -2.9, 1.5], tg: [0, 0, 0], L: [-0.75, 0.35, -0.3], fk: 1.0, t0: 0.5, T: 1.0, s: 1.0, r: 0.42, sh: 0, str: 16, tmax: 20 },
    c1: { Co: [0.4283, 0.8422, -0.2101], tg: [1.0301, 0.7314, 0.2255], L: [-0.8, 0.45, -0.4], fk: 0.55, a: 3.0, v: 1.1, push: 0.03, f0: 6.0, f1: 2.5 },
    // &qm=: az = 視点の向き(前の版の視点の道のりのうち、回り込みだけを止める)。時刻は 実際の秒 rt
    m1: { az: 0.6, azv: 0.03, av: [0.2, 0.35, 0.25] }, // 4次元の回転: xw・yw・zw の面の 回る速さ(rad/実際の秒)。断面の w0 は 前の版の w の道のり(回る前 = 前の版と同じ断面)
    m2: { az: 0.6, azv: 0.03, wa: -0.55, wv: 0.05, sv: -4, c0: [0, 0, 1.6], cA: [1.2, 1.2, 0.6], cw: [0.7, 0.5, 0.9] }, // 縞だけが流れる: 形の w(はじめ・速さ)、縞の流れる速さ(本/実際の秒)、縞の中心の道のり
    m3: { az: 0.6, azv: 0.03, wc: -0.45, A: 1.2, k: 0.4, fs: 1.6, f: [1.1, -1.35, 0.95], p0: [1.65, -0.025, 5.425] }, // 生まれて消える: w の場の 中心・振れ幅・歩幅・波の細かさ・波の速さ(rad/実際の秒)・はじめの位相(1.5秒ぶん先から始める。0 からだと はじめの2秒が 縁だけの暗い絵になった)
  };
  const k4R = new Float32Array(10);
  // 場面に入ってからの 実際の秒(1周の配分の早送り devSpeed を戻す)。案の拍は これで刻む(早送りの区間でも 拍の間隔が変わらない)
  const kRt = (d: number) => { let r = 0; for (let x = 84; x < d; x += 0.02) r += Math.min(0.02, d - x) / devSpeed(x + Math.min(0.01, (d - x) / 2)); return r; };
  // 確認用(window.__morph.k4): mode = 描き方(0 明暗の境 / 1 等高の筋。&k4s=)
  const K4P = { mode: Number(new URLSearchParams(location.search).get('k4s') ?? (KLEIN_Q === 'qj' ? 1 : 0)) ? 1 : 0, wa: -0.55, wb: 0.5, s: 1.16 }; // 既定の描き方: B は 等高の筋、C は 明暗の境
  const k4V = new Float32Array(32);
  const KLEIN_PAT = !!kpProg;
  const K3N = [2048, 96];
  const k3pProg = K3D && kpProg ? build(FADE_VS, K3P_FS) : null;
  const k3Tex = k3pProg ? gl.createTexture() : null, k3Fbo = k3pProg ? gl.createFramebuffer() : null;
  if (k3pProg) {
    gl.bindTexture(gl.TEXTURE_2D, k3Tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, K3N[0], K3N[1], 0, gl.RGBA, gl.FLOAT, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, k3Fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, k3Tex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindTexture(gl.TEXTURE_2D, null);
  }
  const k3pU = k3pProg ? { a: gl.getUniformLocation(k3pProg, 'uKA'), c: gl.getUniformLocation(k3pProg, 'uKC'), n: gl.getUniformLocation(k3pProg, 'uN') } : null;
  const k3U = K3D && kpProg ? Object.fromEntries(['uP', 'uN', 'uKA', 'uKC', 'uKB', 'uKZ', 'uCo', 'uCf', 'uCr', 'uCu', 'uL', 'uCam'].map((n) => [n, gl.getUniformLocation(kpProg, n)])) : null;
  // 確認用(window.__morph.k3): el = 見下ろす角度(rad)、D = 視点の遠さ(w の平面の単位)、fk = 焦点距離(画面の高さに対して)、spiral = 1 で 螺旋の変換に沿って回る、dens = 地面の帯の粒の濃さ
  const K3P = { mode: Math.max(0, Math.min(2, Number(new URLSearchParams(location.search).get('k3s') ?? 2) || 0)), el: 0.82, D: 4.2, fk: 1.0, spiral: 1, dens: 0.08, lx: -0.85, ly: 0.15, lz: 0.5 };
  const k3V = new Float32Array(24);
  const kpU = kpProg ? { a: gl.getUniformLocation(kpProg, 'uKA'), b: gl.getUniformLocation(kpProg, 'uKB'), c: gl.getUniformLocation(kpProg, 'uKC'), d: gl.getUniformLocation(kpProg, 'uKD'), e: gl.getUniformLocation(kpProg, 'uKE') } : null;
  const puKPat = gl.getUniformLocation(post, 'uKPat');
  // 確認用(window.__morph.kpp): −8 より大きい値を入れると、その値で止める。rim = 円板の縁の線(CSS px)、zoom = 寄る速さ(1秒あたりの対数)、R0 = w = 1 の円の半径(画面の短辺に対して)
  const KPP = { ta: -9, tb: -9, zr: -9, za: -9, band: -99, cap: -99, cx: -9, cy: -9, rim: 1.1, zoom: 0.16, rot: 0.05, R0: 0.32 };
  // 触らない間の道のり(秒, ねじれ tb, 境からの離れ): 太い帯と大きな円板 → 中くらい → 腕の多い きつい渦 → 境に近い 込み入った形
  const KPK: [number, number, number][] = [[84, 0.09, 0.07], [88.5, 0.06, 0.04], [92.5, 0.03, 0.05], [96.5, 0.05, 0.026], [99.5, 0.06, 0.03]];
  const kpV = new Float32Array(20);
  let kpOn = 0, kpInit = 0, kpLt = Math.log(0.09), kpOff = 0.07, kpCx = 0.33, kpCy = 0.6, kpTapX = -1, kpTapY = -1, kpFlip = 0;
  let lastDevT = 0, inv = 0, boost = 0, droste = 0, cine = 0, glareV = 0, darkV = 0, beatK = -1, beatPh = 0, beatQ = 0;
  // 拍の並び(秒): 長い拍は静か(余白)、短い拍に版の重ねを差し込む。12秒で一巡
  const BEATS = [2.4, 1.2, 1.2, 2.4, 0.6, 0.6, 1.2, 2.4];
  // 短い拍の割り付けの型の順(同じ型が続かないように): 1 島の反転 / 2 主題だけ点 / 3 地は輪郭・主題は細線 / 4 1ビットと主題のまわりの網点 / 5 輪郭と島の市松 / 6 ずれた写し
  const TPL = [1, 5, 3, 2, 6, 4, 3, 1, 2, 5, 6, 4];
  // 場面ごとの版(本人 2026-11-28「全ての表現に同様のグラフィックの処理をしているのが気になる。もっとそれぞれに合う表現を」)
  //   線・しずく: 墨の刷り(島の反転・1ビット) / クラドニ: 砂は網点、節は輪郭と縦線 / 印画紙・植物: 写真の現象(ソラリゼーション・ネガ)
  //   焼き付け・機材: 走査線 / 4次元: 面の上の版だけ(画面の版は休む) / 線の束: 縦線と重ねたモアレ / クライン群: ずれた写しと反転 / 球: 版なし(光だけ) / 紙に戻る: 1ビット
  // 先頭が その場面の「ふだんの版」(長い拍も、この刷り方で見せる。本人「まだグラフィック化できてないな」)、残りが短い拍に差し込む版。0 は版なし
  // 2026-11-28 本人「中途半端なベタ塗りのスレッショルドとか、モザイクっぽい2D表現とか弱いかな」: 1ビットの刷り(7)と、網点の格子(2)・画素の段の輪郭(3)を、展開の流れから外した(版の中身は残してある)。
  //   以前: しずく・砂 [7, 1] / クラドニ [2, 3] / 芽・植物 [7, 8, 9] / 紙に戻る [7, 1]
  //   機材 [10, 9] → [0, 9](走査線は、稜線で描いた機材を ざらつかせて読めなくした)
  const PLATE_FAM = (d: number): number[] => (d < 4.8 ? [0] : d < 9.5 ? [0] : d < 17.5 ? [0, 9] : d < 34.4 ? [0, 8, 9] : d < 42.5 ? [0, 9] : d < 56.5 ? [0] : d < 61.5 ? [9] : d < 72 ? [0] : d < 84 ? [9] : d < 99 ? [0] : [0]); // 管の間(55.5〜61.5)は反転: 白い紙に、黒い管と白い管
  // その時刻の拍の版(下の毎コマの計算と同じ式)と、次の拍の境の時刻。反転のカットを 拍の版と そろえるのに使う
  const plateAt = (d: number): [number, number] => {
    const tb = d - 1.2; if (tb < 0) return [0, 1.2];
    const cyc = Math.floor(tb / 12); let r = tb - cyc * 12, i = 0, acc = 0;
    while (i < BEATS.length - 1 && r >= BEATS[i]) { r -= BEATS[i]; acc += BEATS[i]; i++; }
    let nq = 0; for (let j = 0; j < i; j++) if (BEATS[j] < 2.4) nq++;
    const fam = PLATE_FAM(d), alts = fam.slice(1);
    return [BEATS[i] >= 2.4 || !alts.length ? fam[0] : alts[(cyc * 5 + nq) % alts.length], 1.2 + cyc * 12 + acc + BEATS[i]];
  };
  let invHoldA = 0, invHoldB = -1; // 反転のカットを 次の拍まで保つ間(展開の時刻。B < 0 = 保っていない)
  let devObjN = 0;
  const RING4 = new URLSearchParams(location.search).get('ring4') === '1'; // 確認用: 4次元を以前のホップの輪で見る
  // 4次元の輪の作り直し(2026-11-30)。?ring=old で以前の版。k: 大きさ(画面の短い辺に対する 1単位の px。縦長 / 横長。以前は 0.21)。pitch: 見下ろす角。roll: 画面の中での傾き。yaw: 横を向く角。
  // wMax: 切る位置が行き来する幅(1.42 で物の外)。spd: 行き来の速さ(rad/秒)。tilt: 切る向きが傾いていく速さ(rad/秒)。outR・outW: 外の輪郭(機材と同じ仕組み)。halo: 光のにじみを控える度合い。exP・exL・exK: 出で遠ざかる先(縦長 / 横長)と、その時の大きさの割合
  const RING_OLD = new URLSearchParams(location.search).get('ring') === 'old';
  // 2026-11-30 夜(本人「四次元の輪を大きくしたり…を指示したつもりはない」): 既定の構図(大きさ・位置・傾き)と にじみを、作り直しの前(d4DTiger: 大きさ 0.21・見下ろす角 0.5・画面の中央・入りと出で大きさも位置も変えない・外の輪郭なし・にじみは控えない)に戻した。
  // 残したもの: 指への反応の入れ替え(指の位置 = 切る位置と傾き、タップで 90度、触らない時は ひとりでに進む)と、白い面のすき間を埋めた直し(d4DCut の面の四角・白黒の境の線)。
  // 寄せた構図の版(外の輪郭・にじみを控える・入りと出の動き つき)は ?ring=big(?ring=new も同じ)。?ring=old は 作り直しの前の版 まるごと
  const RING_BIG = ['big', 'new'].includes(new URLSearchParams(location.search).get('ring') ?? '');
  const RGP = { kP: 0.5, kL: 0.4, pitchP: 0.75, pitchL: 0.5, rollP: 0, rollL: 0, yaw: -0.35, oxP: 0, oyP: 0, oxL: 0, oyL: 0, wMax: 1.2, spd: 0.5, tilt: 0.085, outRP: 5, outRL: 7, outW: 0.17, halo: 0.4, exP: [0.45, 0.56], exL: [0.6, 0.72], exK: 0.3, inK: 0.28, w: -9, a: -9 }; // w・a: 確認用(-9 でなければ、切る位置・向きを その値に止める)
  if (!RING_BIG) Object.assign(RGP, { kP: 0.21, kL: 0.21, pitchP: 0.5, pitchL: 0.5, rollP: 0, rollL: 0, oxP: 0, oyP: 0, oxL: 0, oyL: 0, halo: 0, exP: [0.5, 0.5], exL: [0.5, 0.5], exK: 1, inK: 0 }); // 既定: 作り直しの前の構図(inK: 入りで小さく始める割合。exK・exP・exL: 出で遠ざかる大きさと先)
  let cutPh = 0, cutW = 1.2, cutA = 0, cutB = 0, cutBT = 0, cutC = 0, ringPost = 0;
  const LAB4 = new URLSearchParams(location.search).get('lab4') === '1'; // 確認用: 4次元を 2026-11-28 の迷路で見る
  const HINT = new URLSearchParams(location.search).get('hint') === '1'; // 試し: 1周の終わりだけ、送りの帯に墨の上向きの印を書く
  const DEV_OBJ_ORDER = GEAR_LP ? [100, 101] : [6, 0, 1, 3, 4, 5, 7, 8, 9, 10, 11, 12]; // α7 IV から、並びの順に。MacBook(2)は外した(本人 2026-11-28「3Dオブジェクトの PC よくわからないかもね」)
  // 機材の場面(34.5〜39.6秒): 届いている立体を、並びの順に次々と移す(A の稜線 → B の稜線)。
  // なぞる = 回す(惰性) / タップ = 次へ / 長押し = 分解図。触っている間は、展開の時計を止める(遊べるように)
  let carA: Subj | null = null, carB: Subj | null = null, carM = 0, carMorph = false, carLast = 0, carSwapAt = -9, carQ = 0, carLastD = -99, objDrawD = -99; // …D: 展開の時刻で(2026-12-07 本人「機材が二周しちゃってない」= 重い端末では 展開の時刻が ゆっくり進むのに、入れ替えの間を 実時間で数えていたので、1周の機材の間に 何台も 替わっていた)
  let objYaw = 0.55, objYawV = 0, objPit = 0, objEx = 0, objDrawT = -99; // 自転はしない(本人「回るだけは弱い」)。斜め前から見る
  const baseOf = (sb: Subj) => sb.lo - (sb.lo + sb.hi) / 2;
  const sizeOf = (sb: Subj) => Math.min((vw * (vw < vh ? 0.42 : 0.3)) / (sb.hx * 0.92 + sb.hz * 0.39 + 0.1), (vh * 0.3) / ((sb.hi - sb.lo) / 2 + 0.05)); // 画面に読める大きさ(横・縦とも 6割ほどに収める。回したときの遠近と、分解図の開きの分を残す)
  // 機材(作り直し 2026-11-30)の置き方と光。k: 画面を覆う大きさに対する倍率(縦長 / 横長)。roll: 画面の中での傾き。zk: 奥行きの縮尺(遠近の強さ)。
  // H: 灯りの高さ(画面の短い辺に対して)。R: 灯りの届く半径(長い辺に対して)。amb: 地の明るさ。gain: 光の強さ。cell: 升の大きさ(CSS px)。splat: 面の点の大きさの倍率。pit: 見下ろす角。spd: 灯りが ひとりでに巡る速さ
  const CARP = { kP: 0.5, kL: 1.0, rollP: -0.3, rollL: -0.14, oxP: 0, oyP: 0, oxL: 0, oyL: 0, zk: 0.25, H: 0.55, R: 1.1, amb: 0.3, gain: 1.5, cellP: 3, cellL: 5, splat: 0.8, line: 0, dev: -1, bgR: 0.3, bgK: 0.62, pit: 0.24, spd: 0.8 };
  const carRoll = () => (vw < vh ? CARP.rollP : CARP.rollL);
  const carSize = (sb: Subj) => { // 画面を覆う大きさ(収めるのではなく、はみ出させて四辺で切る)
    const hw = sb.hx * Math.cos(0.55) + sb.hz * Math.sin(0.55), hh = (sb.hi - sb.lo) / 2, r = Math.abs(carRoll());
    const HW = hw * Math.cos(r) + hh * Math.sin(r), HH = hw * Math.sin(r) + hh * Math.cos(r);
    return Math.max(vw / (2 * HW), vh / (2 * HH)) * (vw < vh ? CARP.kP : CARP.kL);
  };
  const carCell = (sb: Subj) => Math.sqrt(sb.area / (sb.p.length / 3)) * 0.95; // 面の点1つが受け持つ広さの、半分の辺(立体の単位)
  const carNext = (sb: Subj) => {
    const k = DEV_OBJ_ORDER.indexOf(sb.idx);
    for (let i = 1; i < DEV_OBJ_ORDER.length; i++) { const x = subs.find((q) => q.idx === DEV_OBJ_ORDER[(k + i) % DEV_OBJ_ORDER.length]); if (x) return x; }
    return sb;
  };
  const carSet = (a: Subj) => { carA = a; carB = carNext(a); applySubject(carA, carB); carM = 0; carMorph = false; carLast = now; carLastD = bkT; carSwapAt = now - 9; objYaw = 0.55; objYawV = 0; objPit = 0; mbHist.length = 0; }; // 機材が替わった時は 角度が跳ぶので、ブラーの さかのぼりを捨てる
  let lnPost = 0; // 機材(線の磨き): 仕上げで外の輪郭を出すか
  let carOn = false, carLX = 0, carLY = 0, carWX = 0, carWY = 0, carWR = -1, carDev = 1, carCd = 6;
  let carOX = -1, carOY = -1; // 移る波の起点(画面の座標)。タップした所。ひとりでに移るときは、機材の真ん中
  // 機材(線の磨き 2026-11-30)の置き方と線。k: 以前の大きさ(画面に収める)に対する倍率(縦長 / 横長)。roll: 画面の中での傾き(rad。縦長は 縦から 28度、横長は 横から 28度 = 画面の対角に沿わせて、辺で切る)。ox・oy: ずらす量(画面の幅・高さに対して)。
  // zk: 奥行きの縮尺。w: 折れ目の線の半分の太さ(px。縦長 / 横長)。fine: しわの線の太さの倍率。splat: 体の板の半径(点の間隔に対して)。
  // outRP・outRL: 外の輪郭を決める円の半径(px。縦長 / 横長)。outW: 輪郭の半分の幅(円の中の割合の単位)。glare: きらめきの倍率。fr: 指のまわりで細部が現れる半径(画面の短い辺に対して)。dur: 入れ替えの秒
  const CLP = { kP: 2.4, kL: 1.9, rollP: -1.08, rollL: -0.49, oxP: 0, oyP: 0, oxL: 0, oyL: 0, zk: 0.5, wP: 0.95, wL: 1.25, fine: 1, splat: 1.05, outRP: 5, outRL: 7, outW: 0.17, glare: 0.35, fr: 0.2, dur: 2.4, draw: -1 }; // draw: 確認用(0 以上で、描き上がりの度合いを止めて見る)
  // 2026-11-30 夜(本人「戻してください」): 機材の既定の構図(大きさ・位置・傾き・辺で切ること)を、線の磨きの前に戻した(寄せない: 大きさ 1 倍・傾けない・奥行きの縮尺 1)。
  // 残したもの: 線の序列(輪郭 太い / 折れ目 中 / しわ 細い、破片を隠す、がたつきを均す)、白い地での黒い線、入れ替えを線の引き直しにしたこと、指の近くで しわが出ること、にじみ・きらめき。
  // 寄せた構図は ?car=big。?car=old は 線の磨きの前の版 まるごと
  if (new URLSearchParams(location.search).get('car') !== 'big') Object.assign(CLP, { kP: 1, kL: 1, rollP: 0, rollL: 0, oxP: 0, oyP: 0, oxL: 0, oyL: 0, zk: 1 });
  const lnSize = (sb: Subj) => sizeOf(sb) * (vw < vh ? CLP.kP : CLP.kL);
  const lnOn = () => CAR_LN && !!carA && !!carA.e2;
  const carGo = (ox = -1, oy = -1) => {
    if (carMorph) { carQ = 1; return; }
    if (!carA || !carB || carB === carA) return;
    carMorph = true; carM = 0; carOX = ox; carOY = oy;
  };
  // 画面のきまりを当てる要素(上の帯の文字・ロゴと、音のボタン)と、ファインダー(四隅の括弧・ピントの枠・録画の赤い点。字は使わない)
  let ruleInk = false, ruleMirror = false;
  const ruleEls: HTMLElement[] = [];
  const finderEl = document.createElement('div');
  finderEl.setAttribute('aria-hidden', 'true');
  finderEl.style.cssText = 'position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .5s;z-index:3';
  const br = (pos: string) => { const d = document.createElement('div'); d.style.cssText = `position:absolute;width:26px;height:26px;${pos}`; finderEl.appendChild(d); };
  br('left:7%;top:13%;border-left:1px solid #fff;border-top:1px solid #fff'); br('right:7%;top:13%;border-right:1px solid #fff;border-top:1px solid #fff');
  br('left:7%;bottom:11%;border-left:1px solid #fff;border-bottom:1px solid #fff'); br('right:7%;bottom:11%;border-right:1px solid #fff;border-bottom:1px solid #fff');
  const focusEl = document.createElement('div'); focusEl.style.cssText = 'position:absolute;width:68px;height:68px;border:1px solid rgba(255,255,255,.85);transition:left .12s,top .12s'; finderEl.appendChild(focusEl);
  const recEl = document.createElement('div'); recEl.style.cssText = 'position:absolute;left:calc(7% + 36px);top:calc(13% + 8px);width:9px;height:9px;border-radius:50%;background:#e0262a'; finderEl.appendChild(recEl);
  let curPart = three ? 0 : 1;
  const grade = three ? [1, 0, 0] : [0, 0, 0]; // パートごとのグレーディング(移り変わりは、ゆっくり混ぜる)
  let gDt = 0.016;
  let partAt = 0;
  let numEl: HTMLElement | null = null;
  if (three && new URLSearchParams(location.search).get('num')) {
    numEl = document.createElement('div');
    numEl.style.cssText = 'position:fixed;left:12px;top:calc(env(safe-area-inset-top, 0px) + 12px);z-index:9999;font:600 28px/1 ui-monospace,Menlo,monospace;color:#fff;background:rgba(0,0,0,.6);padding:6px 10px;pointer-events:none';
    document.body.appendChild(numEl);
  }
  let analog = 1;
  /**
   * 立体の紙のねじれ角を、跡ごとに決める(入れ替えた並び)。
   *
   * 大きくねじるが、ねじりの速さは「幅 × 速さ ≤ twLim」に収める(既定 1.15)。
   * 同じ向きに回り続ける分と、行って戻る波を重ねる。回るのが止まって平らに寝る所と、上限いっぱいで返る所が、帯に沿って並ぶ。
   *
   * 経緯: この形(8226944)を、本人は「帯に沿って貼るはよくて自然」「ねじれが大きい方が見栄えはいい」と見た。
   * そのあと「急な折り返しと、1点に絞られる所が破綻に見える」と言われ、形の決まりごと変えた2つの版は、どちらも退けられた:
   *  ・曲がる所で紙を立たせる(a462de8)→「グチャグチャ」「あまり紙っぽくはない」(真上から見ると、立った紙は刃物のように尖る)
   *  ・幅を保って机に這わせる(a8f5808)→「悪化した」(ねじれが消えて、平らな帯に戻った。裏の白ばかりが見える)
   * なので、土台はこの形に固定する。破綻は、形の決まりを替えずに、その場所だけを直す。
   */
  const phi = new Float32Array(M);
  function bankPaper() {
    const n = Math.min(K, M);
    if (n < 2) return;
    const lim = (twLim * dp) / W; // ねじりの速さの上限(跡1つあたりの角度)
    const at = (i: number) => (((K - n + i) % M) + M) % M; // 古い順の i 番目が、輪のどこにあるか
    for (let i = 0; i < n; i++) {
      const u = K - n + i; // 描きはじめからの通し番号(輪を回っても途切れない)
      phi[i] = u * lim * 0.45 + now * 0.3 + 1.3 * Math.sin(u * lim * 0.25 + now * 0.21 + 0.7) + 0.5 * Math.sin(u * lim * 0.4 - now * 0.13 + 2.1);
      // 折り目の試し: 紙全体を同じ向きに回し続けない(折り目は平らに留まるので、回し続けると ねじれが巻き上がる)。行って戻る揺れにする。
      if (foldOn) phi[i] += 0.7 * Math.sin(now * 0.33) - now * 0.3;
      if (flatDbg) phi[i] = 0;
    }
    if (foldOn) foldPaper(n, at);
    for (let i = 0; i < n; i++) path[(M + at(i)) * 4] = phi[i];
  }
  /**
   * 折り目(試し。?fold=1): 急な折り返しを見つけて、そこで紙を折る。
   *
   * ・角: 跡の3つ前から3つ先までで、向きが 51° 以上変わる所(曲がりの半径が、幅の半分より小さい。ここでは、帯の内側が裏返って重なる)。
   * ・腕: 角の前後を、角から少し離れた所の向きで、まっすぐな2本の腕にする(離れるにつれて、描いた線に戻す)。
   * ・折り目: 2本の腕の向きを2等分する線。直角なら 45° の斜め、真後ろへの折り返しなら 帯に直角。
   * ・折り目から先は、ねじれ角の数え方が鏡写しになる(θ → π − θ)。平らな所なら、裏が上になる。
   */
  const smooth = (x: number) => { const v = Math.max(0, Math.min(1, x)); return v * v * (3 - 2 * v); };
  const fpx = new Float32Array(M), fpy = new Float32Array(M), ftau = new Float32Array(M);
  const frun = new Int32Array(M), fown = new Int32Array(M);
  const born = new Map<number, number>();
  function foldPaper(n: number, at: (i: number) => number) {
    let r = 0;
    for (let i = 0; i < n; i++) {
      const j = at(i);
      fpx[i] = path[j * 4]; fpy[i] = path[j * 4 + 1];
      const alive = path[(M + j) * 4 + 3] > 0.5;
      if (i > 0 && (!alive || Math.hypot(fpx[i] - fpx[i - 1], fpy[i] - fpy[i - 1]) > dp * 1.6)) r++;
      frun[i] = alive ? r : -1 - i;
      if (!alive) r++;
      fown[i] = -1;
      // 既定: 芯は描いた線のまま、折り目なし。
      path[(3 * M + j) * 4] = fpx[i]; path[(3 * M + j) * 4 + 1] = fpy[i];
      path[(3 * M + j) * 4 + 2] = path[j * 4 + 2]; path[(3 * M + j) * 4 + 3] = path[j * 4 + 3];
      path[(4 * M + j) * 4 + 3] = 1e6;
      path[(M + j) * 4 + 1] = 0;
    }
    // 角を探す。
    const cand: number[] = [];
    for (let i = 3; i < n - 4; i++) {
      ftau[i] = 0;
      if (frun[i - 3] < 0 || frun[i - 3] !== frun[i + 4]) continue;
      const ax = fpx[i] - fpx[i - 3], ay = fpy[i] - fpy[i - 3], bx = fpx[i + 3] - fpx[i], by = fpy[i + 3] - fpy[i];
      ftau[i] = Math.atan2(Math.abs(ax * by - ay * bx), ax * bx + ay * by);
      if (ftau[i] >= 0.9) cand.push(i);
    }
    cand.sort((a, b) => ftau[b] - ftau[a]);
    const SEP = Math.max(4, Math.round((0.6 * W) / dp));
    const cs: number[] = [];
    for (const c of cand) if (cs.every((a) => Math.abs(a - c) >= SEP)) cs.push(c);
    cs.sort((a, b) => a - b);
    const H = Math.max(3, Math.round((0.6 * W) / dp));
    const G = 2;
    const base = K - n;
    for (const k of born.keys()) if (k < base) born.delete(k);
    type Fold = { i: number; g: number; lo: number; hi: number; r1: number; k: number };
    const folds: Fold[] = [];
    for (let c = 0; c < cs.length; c++) {
      const ic = cs[c];
      // 腕を取れる範囲: 同じ筆の中で、となりの角との中ほどまで。
      let lo = ic, hi = ic;
      while (lo > 0 && frun[lo - 1] === frun[ic]) lo--;
      while (hi < n - 1 && frun[hi + 1] === frun[ic]) hi++;
      if (c > 0 && cs[c - 1] >= lo) lo = Math.ceil((cs[c - 1] + ic) / 2);
      if (c + 1 < cs.length && cs[c + 1] <= hi) hi = Math.floor((cs[c + 1] + ic) / 2);
      const a0 = Math.max(lo, ic - G - H), a1 = ic - G, b0 = ic + G, b1 = Math.min(hi, ic + G + H);
      if (a1 - a0 < 2 || b1 - b0 < 2) continue;
      let d1x = fpx[a1] - fpx[a0], d1y = fpy[a1] - fpy[a0], d2x = fpx[b1] - fpx[b0], d2y = fpy[b1] - fpy[b0];
      const l1 = Math.hypot(d1x, d1y) || 1, l2 = Math.hypot(d2x, d2y) || 1;
      d1x /= l1; d1y /= l1; d2x /= l2; d2y /= l2;
      const al = Math.acos(Math.max(-1, Math.min(1, d1x * d2x + d1y * d2y)));
      if (al < 0.8) continue;
      let cx = d1x + d2x, cy = d1y + d2y;
      const cl = Math.hypot(cx, cy);
      if (cl < 0.08) { cx = -d1y; cy = d1x; } else { cx /= cl; cy /= cl; }
      let qx = -cy, qy = cx;
      if (qx * (d2x - d1x) + qy * (d2y - d1y) < 0) { qx = -qx; qy = -qy; }
      const psi = Math.atan2(qy, qx);
      const key = base + ic;
      if (!born.has(key)) born.set(key, now);
      const g = smooth((now - born.get(key)!) / 0.3);
      const R1 = Math.max(0.45 * W, Math.min(1.3 * W, (0.5 * W) / Math.tan(al / 2) + 0.25 * W));
      const R2 = R1 + 0.7 * W;
      const px0 = (fpx[ic] + fpx[ic + 1]) / 2, py0 = (fpy[ic] + fpy[ic + 1]) / 2; // 角は、跡と跡の中ほどに置く
      for (let i = lo; i <= hi; i++) {
        const sI = (i - ic - 0.5) * dp;
        const room = (i <= ic ? ic - lo : hi - ic) * dp; // この側で、腕に使える長さ
        const r2 = Math.min(R2, room), r1 = Math.min(R1, r2 * 0.6);
        if (Math.abs(sI) > r2) continue;
        const j = at(i);
        const wt = (1 - smooth((Math.abs(sI) - r1) / Math.max(1e-3, r2 - r1))) * g;
        const dx = i <= ic ? d1x : d2x, dy = i <= ic ? d1y : d2y;
        const o3 = (3 * M + j) * 4;
        path[o3] = fpx[i] + (px0 + sI * dx - fpx[i]) * wt;
        path[o3 + 1] = fpy[i] + (py0 + sI * dy - fpy[i]) * wt;
        let tx2 = path[j * 4 + 2] + (dx - path[j * 4 + 2]) * wt, ty2 = path[j * 4 + 3] + (dy - path[j * 4 + 3]) * wt;
        const tl = Math.hypot(tx2, ty2) || 1;
        path[o3 + 2] = tx2 / tl; path[o3 + 3] = ty2 / tl;
        const o4 = (4 * M + j) * 4;
        path[o4] = px0; path[o4 + 1] = py0; path[o4 + 2] = psi + 100 * Math.round((0.5 / Math.sin(al / 2)) * 50); path[o4 + 3] = sI;
        path[(M + j) * 4 + 1] = wt; // 折り目の効き: 角のまわりで 1、腕の先へ向かって 0
      }
      const uc = base + ic, limc = (twLim * dp) / W;
      const spatial = uc * limc * 0.45 + 1.3 * Math.sin(uc * limc * 0.25 + 0.7) + 0.5 * Math.sin(uc * limc * 0.4 + 2.1);
      folds.push({ i: ic, g, lo, hi, r1: R1, k: Math.round(spatial / Math.PI) });
    }
    // 折り目のまわりは、平らに寝かせる(折り目は、平らな紙でこそ はっきり見える。ねじれは、折り目から離れた所に残す)。
    // 寝かせる向き(表が上か、裏が上か)は、場所だけで決める。時間で入れ替わらない。
    // 折り目から離れるほど、ねじれてよい角度が広がる(広がり方は、ねじりの速さの上限)。折り目のすぐ隣で、急にねじれない。
    {
      const lim = (twLim * dp) / W;
      // 近い折り目どうしは、同じ向きに寝かせる(間で半回転する余地がない)。
      for (let c = 1; c < folds.length; c++) {
        const a = folds[c - 1], b = folds[c];
        if (frun[a.i] === frun[b.i] && (b.i - a.i) * dp < a.r1 + b.r1 + (Math.PI * W) / twLim) b.k = a.k;
      }
      for (const f of folds) {
        const tgt = f.k * Math.PI;
        const flat = f.r1 / dp;
        for (let i = 0; i < n; i++) {
          if (frun[i] !== frun[f.i]) continue;
          const dev = lim * Math.max(0, Math.abs(i - f.i - 0.5) - flat) + (1 - f.g) * 12;
          if (dev > 14) continue;
          phi[i] = Math.max(tgt - dev, Math.min(tgt + dev, phi[i]));
        }
      }
    }
    // 折り目から先は、ねじれ角を鏡写しにする(その筆の終わりまで)。
    for (const f of folds) {
      const m = Math.round((2 * phi[f.i] - Math.PI) / (2 * Math.PI));
      for (let i = f.i + 1; i < n && frun[i] === frun[f.i]; i++) phi[i] += f.g * (Math.PI - 2 * phi[i] + 2 * Math.PI * m);
    }
  }
  // つなぎ方 4(描いた先から)の帳面: どの切り替わりの途中か、いつ切り替わったか、そのとき跡をいくつ書いていたか。
  let swN = -1;
  let swAt = 1e9;
  let swK = 0;
  // 継ぎ目のあと、新しくこれだけ描くと、前の表現の帯は巻き取られきる(跡の数)。切り替わるたびに決める。
  // 短すぎると、前の帯が一気に消えて、画面の帯が短くなりすぎる(本人の収録で確認)。前の帯の長さの半分にする。
  let RET = 110;
  /** 前の表現の帯が残っているうちは、次へ進まない(残したまま進むと、残りが一度に次の表現へ変わってしまう)。 */
  const hold4 = () => {
    if (swN >= 0 && K - swK < RET + RAMP) phase = Math.min(phase, swN + 0.999);
  };
  function onPhase() {
    const A = Math.max(0, Math.floor(phase));
    const f = phase - A;
    const x = Math.max(0, (f - HOLD) / (1 - HOLD));
    if (swN >= 0 && A !== swN) {
      // 切り替わり終わり: 前の表現の帯(もう巻き取られて見えない)を、しまう。
      // 継ぎ目(次の表現になりきる前の跡)も、いっしょにしまう。
      for (let k = Math.max(0, K - M); k < Math.min(K, swK + RAMP); k++) path[(M + (k % M)) * 4 + 3] = 0;
      swN = -1;
      swAt = 1e9;
    }
    if (swN < 0 && x > 0 && styAt(A) === 4) {
      swN = A;
      swAt = now;
      swK = K;
      RET = Math.max(110, Math.min(M / 2, 0.5 * Math.min(K, M)));
    }
    sFrom = seqAt(A);
    sTo = seqAt(A + 1);
    // 確認用(?num=1): いま出ている表現の番号を左上に出す。短くて言葉にできない表現を、番号で指せるように。
    if (numEl) { const t = sFrom === sTo ? `${sFrom}` : `${sFrom} → ${sTo}`; if (numEl.textContent !== t) numEl.textContent = t; }
    // 立体は、帯から立体の表現に入るたびに替える。
    // (区間が替わった瞬間で、まだ立体が見えていないとき。順番に回す: 同じ立体が続かない。?only=31 でも替わる。)
    if (three && objReady && A !== objA) { objA = A; if (sFrom < 31 && sTo >= 31) { objI = (objI + 1) % subs.length; applySubject(subs[objI], subs[(objI + 1) % subs.length]); } }
    const wOf = (id: number) => (sFrom === id ? 1 - x : 0) + (sTo === id ? x : 0);
    trail = Math.max(sstep(0.15, 0.75, wOf(2)), sstep(0.3, 0.9, wOf(8)) * 0.8);
    solid = sstep(0.25, 1, wOf(1));
    frameW = wOf(28);
    // 入れ替えた並びでは、画面全体の仕上げを1つに揃える(色の割れと走査線は掛けない。細かい点が、色の雑音になるため)。
    analog = sharp ? 0.85 : ANALOG[sFrom] * (1 - x) + ANALOG[sTo] * x;
    const st = x > 0.5 ? sTo : sFrom;
    const si = x > 0.5 ? A + 1 : A;
    const sec = secOf[si] || 'A';
    const part = sec === 'DEV' ? devPart(devLoop(devT)[0]) : PART[sec] ?? (three ? 1 : 0);
    if (part !== curPart) { curPart = part; partAt = now; }
    if (st !== lastState || sec !== lastSec) {
      const cut = st !== lastState;
      lastState = st;
      lastSec = sec;
      if (cut) sfx.pon(ANALOG[st]);
      secHook(sec, cut);
    }
    if (!devOn) sfx.climb(f); // 展開の間は、なぞりの音だけにする(進みの階段の音は鳴らさない)
  }

  // ---------- 画面の文字(仮): 左下に いまの状態、網点のときは作品名。右下に音。
  const sfx = makeSfx();
  const mk = (tag: string, css: string) => {
    const e = document.createElement(tag);
    e.style.cssText = css;
    return e;
  };
  const FRAME = 'position:absolute;z-index:3;box-sizing:border-box;border:1px solid var(--fg);background:#000;color:var(--fg);font:inherit;';
  const BOTTOM = 'bottom:calc(1.1rem + env(safe-area-inset-bottom));';
  const ind = mk('p', `position:absolute;z-index:3;left:var(--pad);${BOTTOM}margin:0;font-size:.66rem;letter-spacing:.08em;color:var(--fg);pointer-events:none;font-variant-numeric:tabular-nums;white-space:pre;`);
  ind.textContent = `1/4  ${NAMES[0]}`;
  const label = mk('a', `${FRAME}left:var(--pad);bottom:calc(2.9rem + env(safe-area-inset-bottom));display:none;max-width:min(calc(100vw - var(--pad)*2),26rem);padding:.6rem .75rem .65rem;text-decoration:none;`) as HTMLAnchorElement;
  const lbT = mk('span', 'display:block;font-size:.9rem;line-height:1.4;');
  const lbM = mk('span', 'display:block;margin-top:.2rem;font-size:.66rem;letter-spacing:.06em;color:var(--muted);');
  lbM.textContent = '開く';
  label.style.transition = 'opacity .2s';
  label.append(lbT, lbM);
  const snd = mk('button', `${FRAME}right:var(--pad);${BOTTOM}padding:.5rem .7rem;font-size:.66rem;letter-spacing:.08em;cursor:pointer;border-radius:0;`) as HTMLButtonElement;
  snd.type = 'button';
  const sndText = () => {
    snd.textContent = sfx.on ? '音あり' : '音なし';
    snd.setAttribute('aria-pressed', String(sfx.on));
  };
  sndText();
  snd.addEventListener('click', () => {
    sfx.set(!sfx.on);
    sndText();
    if (sfx.on) sfx.click();
  });
  ind.style.display = 'none'; // 状態の名前は出さない(講評で、デモっぽいと指摘)
  label.style.display = 'none';
  // ---------- プロフィール: 開くと、帯が画面のふちに回り込んで額になり、中に文字が入る。
  const base = (root.dataset.base || '').replace(/\/$/, '');
  const pf = mk('button', `${FRAME}right:calc(var(--pad) + 6.6rem);${BOTTOM}padding:.5rem .7rem;font-size:.66rem;letter-spacing:.08em;cursor:pointer;border-radius:0;`) as HTMLButtonElement;
  pf.type = 'button';
  pf.textContent = 'プロフィール';
  pf.setAttribute('aria-expanded', 'false');
  const panel = mk('section', 'position:absolute;z-index:2;left:calc(14px + 34px + 1.2rem);right:calc(14px + 34px + 1.2rem);top:calc(64px + 34px + 1rem);bottom:calc(14px + 34px + 1rem);overflow:auto;color:var(--fg);opacity:0;pointer-events:none;transition:opacity .35s;display:flex;flex-direction:column;justify-content:center;gap:1.1rem;');
  panel.dataset.panel = '';
  panel.setAttribute('aria-hidden', 'true');
  panel.innerHTML = `
    <h2 style="margin:0;font-size:clamp(1.6rem,7vw,2.6rem);font-weight:500;line-height:1.1">林 宋其<br><span style="font-size:.42em;letter-spacing:.08em;font-weight:400">Soki Hayashi</span></h2>
    <p style="margin:0;font-size:.8rem;line-height:1.7;color:var(--muted)">デザイナー / クリエイティブディレクター / 映像作家 / VJ<br>東京</p>
    <p style="margin:0;font-size:1rem;line-height:1.9;max-width:34em">世界観を作ります。<br>店やブランドに必要なのは、説明しきることではなく、想像させる入口を持つこと。小さなビジュアルの中に、その先の世界を予感させる。</p>
    <p style="margin:0;display:flex;gap:1.2rem;font-size:.8rem;letter-spacing:.06em"><a href="${base}/works/">作品一覧</a><a href="${base}/about/">プロフィール</a><a href="${base}/contact/">お問い合わせ</a></p>`;
  // ---------- 画面そのものも曲に合わせて動く: 文字の層、窓になる画面、ドロップの反転とナビの崩れ。
  const typeL = mk('div', 'position:absolute;inset:0;z-index:1;pointer-events:none;overflow:hidden;color:#fff;mix-blend-mode:difference;');
  typeL.dataset.type = '';
  typeL.setAttribute('aria-hidden', 'true');
  const big = document.createElement('div');
  big.className = 'mt-big';
  big.innerHTML = 'SOKI<br>HAYASHI';
  // 名前を大きく出すのはやめた(本人判断)。文字・図形は、名前ではなく画面の素材として使う方向で作り直す。
  big.style.display = 'none';
  typeL.append(big);
  root.append(typeL);
  const navA = [...document.querySelectorAll<HTMLElement>('.site-bar .mainnav a, .site-bar .logo')];
  if (three) { const bar = document.querySelector<HTMLElement>('.site-bar'); if (bar) ruleEls.push(bar); ruleEls.push(snd); root.appendChild(finderEl); }
  if (three) {
    // 機能の層: メニューと音のボタンは、最初から差の合成で、どの絵の上でも読める。音のボタンは枠を外す
    for (const el of ruleEls) el.style.mixBlendMode = 'difference';
    ruleInk = true;
    snd.style.border = '0';
    snd.style.background = 'transparent';
    snd.style.paddingRight = '0';
    snd.style.transition = 'opacity .3s';
  }
  const html = document.documentElement;
  const rnd = (a: number, b: number) => a + Math.random() * (b - a);
  secHook = (name, cut) => {
    if (panelOpen) return;
    html.dataset.sec = name;
    if (name === 'drop') {
      // 入れ替えた版では、ドロップの飾り(画面の明滅・色替え・拡大、大きな文字、メニューの散り)を出さない。
      // 本人: MV は「表現が切り替わるテンポと、表現の振れ幅」の話。画面の中の位置関係を崩すことではない。/lab/morph/ には残してある。
      if (cut && !sharp) {
        const fx = pick(['is-flash', 'is-hue', 'is-punch', 'is-flash', 'is-mono']);
        root.classList.add(fx);
        setTimeout(() => root.classList.remove(fx), fx === 'is-punch' ? 160 : 90);
        big.style.opacity = Math.random() < 0.35 ? '1' : '0';
        big.style.transform = `translate(${rnd(-30, 10)}vw, ${rnd(-20, 30)}vh) scale(${rnd(0.7, 1.6)}) rotate(${pick([0, 0, 90, -90])}deg)`;
        // 入れ替えた版では、上のメニューの文字とロゴを動かさない(本人: 位置が変わるのは微妙)。/lab/morph/ には残してある。
        for (const el of navA) el.style.transform = `translate(${rnd(-40, 40)}px, ${rnd(-10, 60)}px) rotate(${rnd(-25, 25)}deg)`;
      }
    } else {
      big.style.opacity = '';
      big.style.transform = '';
      for (const el of navA) el.style.transform = '';
    }
  };
  let panelOpen = false;
  let ovX = 0;
  let ovFrom = 0;
  const setPanel = (on: boolean) => {
    if (on === panelOpen) return;
    panelOpen = on;
    if (on) ovFrom = Math.max(0, (phase - Math.floor(phase) - HOLD) / (1 - HOLD)) > 0.5 ? sTo : sFrom;
    if (on) {
      html.dataset.sec = 'panel';
      big.style.transform = '';
      for (const el of navA) el.style.transform = '';
    } else secHook(lastSec, false);
    pf.textContent = on ? '閉じる' : 'プロフィール';
    pf.setAttribute('aria-expanded', String(on));
    panel.setAttribute('aria-hidden', String(!on));
    panel.style.pointerEvents = on ? 'auto' : 'none';
    if (on) { auto = false; drawing = false; }
  };
  pf.addEventListener('click', () => setPanel(!panelOpen));
  if (sharp) pf.style.display = 'none'; // プロフィールへは、上の About から行く

  // ---------- 押すとひらく(入れ替えた並びだけ): 帯の上の作品を押すと、その作品がひらく。もう一度押すと、作品のページへ。
  let openOn = false;
  let openWk = 0;
  let openX = 0;
  let openFrom = 0;
  let openAt = 0;
  const openBox = () => {
    const a = Math.max(asp[openWk] || 1, 0.2);
    const bw = vw * 0.86;
    const bh = vh * 0.72;
    const w = bw / a <= bh ? bw : bh * a;
    const h = bw / a <= bh ? bw / a : bh;
    return { x: (vw - w) / 2, y: (vh - h) / 2, w, h };
  };
  const setOpen = (w: number) => {
    const on = w >= 0;
    if (on) {
      if (!openOn) openFrom = Math.max(0, (phase - Math.floor(phase) - HOLD) / (1 - HOLD)) > 0.5 ? sTo : sFrom;
      openWk = w;
      openAt = now;
      lbT.textContent = works[w]?.textContent?.trim() || '';
      label.href = works[w]?.href || `${base}/works/`;
      auto = false;
      drawing = false;
      stroke = false;
    }
    openOn = on;
  };
  // 押した所に、いちばん近い帯の作品。帯から離れていれば -1。
  const workAt = (x: number, y: number) => {
    let best = -1;
    let bd = 1e9;
    for (let j = 0; j < M; j++) {
      if (path[(M + j) * 4 + 3] < 0.5) continue;
      const d = Math.hypot(path[j * 4] - x, path[j * 4 + 1] - y);
      if (d < bd) {
        bd = d;
        best = j;
      }
    }
    return best >= 0 && bd < W * 1.1 ? Math.round(path[(2 * M + best) * 4 + 3]) : -1;
  };
  addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(-1); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') setPanel(false); });
  root.append(ind, label, snd, pf, panel);
  // 音のボタンの幅に合わせて、プロフィールのボタンを左に並べる。
  const placePf = () => { pf.style.right = `calc(var(--pad) + ${snd.offsetWidth}px + 0.5rem)`; };
  placePf();
  snd.addEventListener('click', placePf);

  // ---------- 入力(指一本)
  let drawing = false;
  let ptX = 0; // 指(カーソル)の位置
  let ptY = 0;
  let penX = 0; // ペン(指を、ごくわずかに遅れて追う)
  let penY = 0;
  let over = 0; // カーソルが画面の中にある
  let ptrMouse = false;
  let idle = 0.25; // ひとりでに描きはじめるまでの秒
  let auto = false;
  let autoOn = true;
  let tau = Math.random() * 20;
  let swingX = 0;
  let swingY = 0;
  let lightX = 0; // 光と視点(指を、ゆっくり追う)
  let lightY = 0;
  // ?sp=1 / ?sp=2: 銀河の光の尾を組む。粒の置き方は シェーダーの dBalance(銀河の既定 = 粒の版)の 円盤の粒と同じ式(指で押し分ける分 wk は入れない)
  const spHsh = (v: number) => { let n = v >>> 0; n = ((n << 13) ^ n) >>> 0; const k = (Math.imul(Math.imul(n, n), 15731) + 789221) >>> 0; n = (Math.imul(n, k) + 1376312589) >>> 0; return (n & 0x7fffffff) / 2147483647; };
  const spSs = (a: number, b: number, x: number) => { const v = Math.min(1, Math.max(0, (x - a) / (b - a))); return v * v * (3 - 2 * v); };
  const spCand: number[] = [];
  if (SP) for (let i = 0; spCand.length < 400 && i < 4000; i++) { const gI = 4 * (1000 + 37 * i) + 2, ra = 1.65 * (0.03 + 0.97 * Math.pow(spHsh(gI * 5 + 7), 0.62)); if (ra >= 0.2 && ra <= 1.6) spCand.push(gI); }
  const spPos = (gI: number, tt: number, tx: number, ty: number, kx: number, out: number[]) => { // 返す: [x, y(CSS px、下向き), 奥行き z, 腕の濃さ am, 角速度 om, 明るさの遠近 dm, 見えるか]
    const tb = Math.max(tt - 52, 0), idx = gI >> 2, top = idx % 2 === 0, D = 1.9, R = 1.65;
    const A1 = spHsh(gI * 2 + 101), A2 = spHsh(gI * 5 + 7);
    const ra = R * (0.03 + 0.97 * Math.pow(A2, 0.62)), om = 0.46 / (0.26 + ra) + 0.07, ph = (top ? 0 : 1.3) + bun[0] * 0.8;
    let th = A1 * 6.2831853 + tb * om + ph;
    const ta = tb * 0.11 + ph + Math.log(ra / 0.22 + 0.06) * 3.1;
    th -= 0.25 * Math.sin(2 * (th - ta)) * spSs(0.1, 0.5, ra);
    const am = Math.pow(0.5 + 0.5 * Math.cos(2 * (th - ta)), 5) * spSs(0.08, 0.45, ra);
    const th2 = (spHsh(gI * 29 + 7) - 0.5) * (0.03 + 0.16 * Math.exp(-ra / 0.3));
    const yaw = 0.26 * Math.sin(tb * 0.13) + tx * 0.16, pit = 0.11 * Math.sin(tb * 0.09 + 1.0) - ty * 0.08;
    let qx = Math.cos(th) * ra * kx, qy = (top ? 1 : -1) + th2, qz = Math.sin(th) * ra; // (D を引いた後)
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pit), sp = Math.sin(pit);
    const x1 = cy * qx + sy * qz, z1 = -sy * qx + cy * qz; qx = x1; qz = z1;
    const y2 = cp * qy - sp * qz, z2 = sp * qy + cp * qz; qy = y2; qz = z2 + D;
    const Sc = Math.min(vw, vh * 0.462) * 0.95, zz = Math.max(qz, 0.12);
    out[0] = vw * 0.5 + qx * Sc / zz; out[1] = vh * 0.5 - qy * Sc / zz; out[2] = zz; out[3] = am; out[4] = om;
    out[5] = Math.min(1, Math.max(0.3, Math.pow(D / (D + Math.sin(th) * ra), 1.3))); out[6] = qz >= 0.12 ? 1 : 0;
  };
  const spNu = (i: number) => i * i * 0.45 + i * 0.55; // 帯の節の置き方: 太い側を細かく(開き方を なめらかに)
  const spW = (u: number) => (0.7 + 0.3 * spSs(0.0, 0.22, u)) * (1 - SPP.tp * u); // 帯の半幅: 太い側は少し すぼめて開き(切り口を四角くしない)、尾の先へ細る
  let spData = new Float32Array(0);
  const spDraw = (t: number) => { // t = 展開の時刻(62〜72秒が銀河)
    spLast.n = 0; spLast.on = 0; spLast.vis = 0; spLast.hd = [];
    if (!spProg || !spU || !spVao || t < 62.0 || t >= 72.0) return;
    const env = spSs(62.0, 62.5, t) * (1 - spSs(71.5, 71.95, t));
    if (env <= 0) return;
    const tt = t - 8, tx = Math.max(-1, Math.min(1, ((lightX - vw / 2) / vw) * 2.2)), ty = Math.max(-1, Math.min(1, ((lightY - vh / 2) / vh) * 2.2));
    const kx = Math.max(1, vw / vh / 0.462), Sc = Math.min(vw, vh * 0.462) * 0.95, M = SPP.M;
    const nC = SPP.n, need = nC * (M + 1) * 6 * 6;
    if (spData.length < need) spData = new Float32Array(need);
    const P = new Array(M).fill(0).map(() => [0, 0, 0, 0, 0, 0, 0]);
    let o = 0, nS = 0, nV = 0;
    const put = (x: number, y: number, a: number, v: number, u: number, w: number) => { spData[o++] = x / vw * 2 - 1; spData[o++] = 1 - y / vh * 2; spData[o++] = a; spData[o++] = v; spData[o++] = u; spData[o++] = w; };
    for (let i = 0, nA = 0; i < spCand.length && nA < nC; i++) {
      const gI = spCand[i], ra = 1.65 * (0.03 + 0.97 * Math.pow(spHsh(gI * 5 + 7), 0.62));
      if (ra < SPP.r0 || ra > SPP.r1) continue; // 尾を出す粒は 半径 r0〜r1 の n 個(候補の並びの はじめから)
      nA++;
      spPos(gI, tt, tx, ty, kx, P[0]);
      if (SPP.dbg) spLast.hd.push([Math.round(P[0][0] * 10) / 10, Math.round(P[0][1] * 10) / 10, Math.round(P[0][3] * 1000) / 1000, P[0][6]]);
      const w = spSs(SPP.am0, SPP.am1, P[0][3]) * P[0][5] * env * SPP.k;
      if (w < 0.01 || !P[0][6]) continue;
      // 尾は まっすぐ: いまの速さ(0.04秒前の位置との差)の向きへ、速さ × tau の長さ(画面の高さの lmax 倍まで)。参照の筋は ほぼ直線
      spPos(gI, tt - 0.04, tx, ty, kx, P[1]);
      if (!P[1][6]) continue;
      let vx = (P[0][0] - P[1][0]) / 0.04, vy = (P[0][1] - P[1][1]) / 0.04;
      const sp = Math.hypot(vx, vy), L = Math.min(sp * SPP.tau, SPP.lmax * vh);
      if (sp < 1e-3 || L < 2) continue;
      vx /= sp; vy /= sp;
      const h0 = Math.min(SPP.hw * Sc / P[0][2], L / SPP.ar); // 長さ:幅 を ar 以上に(参照の筋は 10:1 以上)
      for (let k = 1; k < M; k++) { const f = L * spNu(k / (M - 1)); P[k][0] = P[0][0] - vx * f; P[k][1] = P[0][1] - vy * f; }

      const nrm = (k: number) => { const a = P[Math.max(0, k - 1)], b = P[Math.min(M - 1, k + 1)]; let dx = a[0] - b[0], dy = a[1] - b[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; return [-dy, dx, dx, dy]; };
      // 帯: 太い側(いまの位置)から 尾の先へ 細る。丸い頭は付けない(参照は 細長い光の束)
      let na = nrm(0);
      for (let k = 0; k < M - 1; k++) {
        const nb = nrm(k + 1), ua = spNu(k / (M - 1)), ub = spNu((k + 1) / (M - 1)), ha = h0 * spW(ua), hb = h0 * spW(ub);
        const a = P[k], b = P[k + 1];
        put(a[0] + na[0] * ha, a[1] + na[1] * ha, 0, 1, ua, w); put(a[0] - na[0] * ha, a[1] - na[1] * ha, 0, -1, ua, w); put(b[0] + nb[0] * hb, b[1] + nb[1] * hb, 0, 1, ub, w);
        put(a[0] - na[0] * ha, a[1] - na[1] * ha, 0, -1, ua, w); put(b[0] + nb[0] * hb, b[1] + nb[1] * hb, 0, 1, ub, w); put(b[0] - nb[0] * hb, b[1] - nb[1] * hb, 0, -1, ub, w);
        na = nb;
      }
      nS++; if (w > 0.3 && P[0][0] > 0 && P[0][0] < vw && P[0][1] > 0 && P[0][1] < vh) nV++;
    }
    spLast.n = nS; spLast.on = env; spLast.vis = nV;
    { // 確認用: 軸の3つの点(上の円盤の中心・真ん中・下の円盤の中心)を 同じ式で画面へ写した位置(撮った絵の白い点と比べて、置き方の式が合っているかを見る)
      const tb = Math.max(tt - 52, 0), yaw = 0.26 * Math.sin(tb * 0.13) + tx * 0.16, pit = 0.11 * Math.sin(tb * 0.09 + 1.0) - ty * 0.08;
      spLast.ax = [1, 0, -1].map((yv) => { const qy = Math.cos(pit) * yv, qz = Math.sin(pit) * yv + 1.9; return [Math.round(vw * 0.5), Math.round(vh * 0.5 - qy * Sc / qz)]; });
    }
    if (!nS) return;
    gl!.useProgram(spProg);
    gl!.uniform4f(spU.sp, SP, SPP.m0, SPP.m1, t);
    gl!.uniform2f(spU.g, SPP.gr, SPP.gn);
    gl!.activeTexture(gl!.TEXTURE2); gl!.bindTexture(gl!.TEXTURE_2D, keepTex);
    gl!.bindVertexArray(spVao); gl!.bindBuffer(gl!.ARRAY_BUFFER, spBuf);
    gl!.bufferData(gl!.ARRAY_BUFFER, spData.subarray(0, o), gl!.DYNAMIC_DRAW);
    gl!.enable(gl!.BLEND); gl!.blendFunc(gl!.ONE, gl!.ONE); if (SPP.mx) gl!.blendEquation(gl!.MAX);
    gl!.drawArrays(gl!.TRIANGLES, 0, o / 6);
    gl!.blendEquation(gl!.FUNC_ADD); gl!.blendFunc(gl!.ONE, gl!.ONE_MINUS_SRC_ALPHA); gl!.disable(gl!.BLEND);
    gl!.bindVertexArray(null); gl!.bindBuffer(gl!.ARRAY_BUFFER, quad);
    gl!.useProgram(post);
  };
  const sp3Draw = (t: number) => { // t = 展開の時刻(62〜72秒が銀河)。仕上げの後に呼ぶ(画面には 既定の絵が もう描いてある)
    sp3Last.on = 0; sp3Last.ms = 0;
    if (!sp3P || !sp3U || !sp3Tex || !sp3Fbo || t < 62.0 || t >= 72.0) return;
    const env = spSs(62.0, 62.5, t) * (1 - spSs(71.5, 71.95, t));
    if (env <= 0) return;
    const t0 = performance.now();
    const w = Math.max(1, Math.round(cv.width * SP3P.res)), h = Math.max(1, Math.round(cv.height * SP3P.res));
    if (w !== sp3W || h !== sp3H) {
      sp3W = w; sp3H = h;
      gl!.activeTexture(gl!.TEXTURE13); const pv = gl!.getParameter(gl!.TEXTURE_BINDING_2D); gl!.bindTexture(gl!.TEXTURE_2D, sp3Tex);
      gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA16F, w, h, 0, gl!.RGBA, gl!.HALF_FLOAT, null);
      for (const p of [gl!.TEXTURE_MIN_FILTER, gl!.TEXTURE_MAG_FILTER]) gl!.texParameteri(gl!.TEXTURE_2D, p, gl!.LINEAR); // 動き × 重み と 重み を 一緒に補うので、割れば なめらかな平均になる
      for (const p of [gl!.TEXTURE_WRAP_S, gl!.TEXTURE_WRAP_T]) gl!.texParameteri(gl!.TEXTURE_2D, p, gl!.CLAMP_TO_EDGE);
      gl!.bindFramebuffer(gl!.FRAMEBUFFER, sp3Fbo);
      gl!.framebufferTexture2D(gl!.FRAMEBUFFER, gl!.COLOR_ATTACHMENT0, gl!.TEXTURE_2D, sp3Tex, 0);
      gl!.bindTexture(gl!.TEXTURE_2D, pv); // 13番は 機材の表(uObjE0)の番。借りたら すぐ元へ戻す(置いたままだと、描く先と 読む絵が同じ物になって描画が拒否され、クラインの場面も 黒くなった)
      gl!.activeTexture(gl!.TEXTURE2);
    }
    if (sp3Prog !== prog) { sp3Prog = prog; sp3L = { mb: gl!.getUniformLocation(prog, 'uMb'), mb2: gl!.getUniformLocation(prog, 'uMb2'), mb3: gl!.getUniformLocation(prog, 'uMb3') }; }
    if (!sp3L || !sp3L.mb) return;
    if (SP3P.dbg) sp3Last.e0 = gl!.getError(); // 確認用: 前から残っていた誤り(この後の err と分けるため)
    const dT = SP3P.sh * devSpeed(t); // 展開の時刻で さかのぼる長さ(実際の秒 × その時の 時刻の進む速さ)
    // 1) 速さの面(半分の解像度): 粒ごとに、画面の上の動きを、通った道を覆う面に書く(同じプログラム・同じ粒。MB3 の枝を通す)
    const vmax = SP3P.lmax * vh;
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, sp3Fbo);
    gl!.viewport(0, 0, w, h);
    gl!.clearColor(0, 0, 0, 0); gl!.clear(gl!.COLOR_BUFFER_BIT); gl!.clearColor(0, 0, 0, 1);
    gl!.disable(gl!.DEPTH_TEST); gl!.enable(gl!.BLEND); gl!.blendEquation(gl!.FUNC_ADD); gl!.blendFunc(gl!.ONE, gl!.ONE);
    gl!.useProgram(prog);
    gl!.bindVertexArray(null); gl!.bindBuffer(gl!.ARRAY_BUFFER, quad);
    gl!.uniform4f(sp3L.mb, 1, dT, SP3P.W, 0);
    gl!.uniform4f(sp3L.mb2, 0, 0, SP3P.skip, 0);
    gl!.uniform4f(sp3L.mb3, 0, 0, vmax, 0);
    gl!.drawArraysInstanced(gl!.TRIANGLE_STRIP, 0, 4, TILES - 4096); // 紙の升目(最後の 4096)は 通さない
    gl!.uniform4f(sp3L.mb, 0, 0, 0, 0); // 次のコマの ふつうの描画は 枝を通らない
    if (SP3P.dbg) sp3Last.err = gl!.getError();
    // 2) 画面へ: 仕上げの前の絵(形の画素)を 速さに沿って なぞり、新しい光ほど 芯 白青、古いほど 水色 → 緑 → 赤 の色で、形の暗い所にだけ、明るいほうを取って重ねる
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, null);
    gl!.viewport(0, 0, cv.width, cv.height);
    gl!.useProgram(sp3P);
    gl!.activeTexture(gl!.TEXTURE13); const pv13 = gl!.getParameter(gl!.TEXTURE_BINDING_2D); gl!.bindTexture(gl!.TEXTURE_2D, sp3Tex); // 13番を 重ねる間だけ借りる
    gl!.activeTexture(gl!.TEXTURE2); gl!.bindTexture(gl!.TEXTURE_2D, keepTex);
    gl!.uniform4f(sp3U.v, SP3P.th, cv.width / Math.max(1, vw), SP3P.N, SP3P.spread);
    gl!.uniform4f(sp3U.m, SP3P.m0, SP3P.m1, SP3P.gn, t);
    gl!.uniform4f(sp3U.g, SP3P.K * env, SP3P.gr, SP3P.s0, SP3P.s1); // 場面の入りと出で 薄める
    gl!.enable(gl!.BLEND);
    gl!.blendFunc(gl!.ONE, gl!.ONE); gl!.blendEquation(gl!.MAX);
    gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
    gl!.blendEquation(gl!.FUNC_ADD); gl!.blendFunc(gl!.ONE, gl!.ONE_MINUS_SRC_ALPHA); gl!.disable(gl!.BLEND);
    gl!.activeTexture(gl!.TEXTURE13); gl!.bindTexture(gl!.TEXTURE_2D, pv13); gl!.activeTexture(gl!.TEXTURE2);
    gl!.useProgram(post);
    sp3Last.on = env; sp3Last.dT = dT; sp3Last.w = w; sp3Last.h = h; sp3Last.ms = performance.now() - t0;
  };
  // ---- ?sp(粒ごとに 1回だけ式を通す。2026-12-07)----
  // 監査(Opus・Fable)で: 粒の形の式を 四隅で 4回 通していた。既定の展開では 角は 一次で効くので、1粒 = 1点 で 中心・角の向き 2本・色・形 を表に書き、
  // 描く回は それを読んで 角を組み立てる(Metal では transform feedback が 60ms/コマ と遅いので、浮動小数の表に書く)。&sp=1 で入れる(確かめ中)。__morph.sp で切り替え
  const SP_Q = new URLSearchParams(location.search).get('sp');
  const SP_NG = TILES - 4096, SP_H = Math.ceil(SP_NG / 1024);
  let spOnFlag = SP_Q !== '0' && VS_DEVM; // 2026-12-07 本人OK: 既定で入れる(?sp=0 で前のまま)
  const spWant = () => spOnFlag;
  let spSt: WebGLProgram | null = null, spDr: WebGLProgram | null = null, spFb: WebGLFramebuffer | null = null, spTx: WebGLTexture[] = [], spBad = false;
  const spLocS: (WebGLUniformLocation | null | undefined)[] = [], spLocD: (WebGLUniformLocation | null | undefined)[] = [];
  let spUH = -1, spSamp: (WebGLUniformLocation | null)[] = [];
  const spPrep = (): boolean => {
    if (spBad) return false;
    if (spSt) return true;
    const ss = glslSpState(VS_FULL0), ds = glslSpDraw(VS_FULL0, SP_NG);
    if (!ss || !ds) { spBad = true; return false; }
    spSt = build(SEG ? glslSpState(glslSeg(VS_FULL0, 0)) : ss, ST_FS); spDr = build(ds, FS_FULL0);
    if (!spSt || !spDr) { console.error('sp: build failed'); spBad = true; return false; }
    if (SEG) { sgSt[0] = spSt; sgLocS[0] = spLocS; }
    if (!gl.getExtension('EXT_color_buffer_float')) { spBad = true; return false; } // 浮動小数の表へ描くのに要る
    gl.activeTexture(gl.TEXTURE28);
    for (let i = 0; i < 4; i++) {
      const t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texStorage2D(gl.TEXTURE_2D, 1, i < 3 ? gl.RGBA32F : gl.RGBA32UI, 1024, SP_H);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      spTx.push(t);
    }
    gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE2);
    spFb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, spFb);
    spTx.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0));
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, drawFbo);
    if (!ok) { console.error('sp: fbo incomplete'); spBad = true; return false; }
    spSamp = ['uSt0', 'uSt1', 'uSt2', 'uSt3'].map((n) => gl.getUniformLocation(spDr!, n));
    gl.useProgram(spDr); spSamp.forEach((l, i) => o1i(l, 28 + i)); gl.useProgram(prog);
    return true;
  };
  // いまのプログラム(prog)に入れた値を、そのまま 別のプログラムへ入れ直す(札が 値を覚えている)
  const spReplay = (p: WebGLProgram, locs: (WebGLUniformLocation | null | undefined)[]) => {
    for (let i = 0; i < uhAll.length; i++) {
      const h = uhAll[i]; if (h.k === 0) continue;
      let l = locs[i]; if (l === undefined) { l = gl.getUniformLocation(p, h.n); locs[i] = l; }
      if (!l) continue;
      const keep = h.l; h.l = l; uhPlay(h); h.l = keep;
    }
  };
  // (?seg)区間ごとの「書く回」と、表を使えない時(送りの途中など)の「じかに描く回」。要る時に作る。次の区間の分は、前の区間の間に 1粒だけ通して 準備を済ませる(segWarm)
  const sgSt: (WebGLProgram | null)[] = [], sgLocS: (WebGLUniformLocation | null | undefined)[][] = [];
  const sgDv: (WebGLProgram | null)[] = [], sgLocD: (WebGLUniformLocation | null | undefined)[][] = [];
  const sgWarmed: boolean[] = [true];
  let sgK = 0, sgSince = -1;
  const sgStGet = (k: number): WebGLProgram | null => {
    if (sgSt[k] === undefined) { perfNote('st' + k); sgSt[k] = build(glslSpState(glslSeg(VS_FULL0, k)), ST_FS); sgLocS[k] = []; if (!sgSt[k]) console.error('seg: state build failed', k); }
    return sgSt[k];
  };
  const sgDvGet = (k: number): WebGLProgram | null => {
    if (k === 0) return progFirst;
    if (sgDv[k] === undefined) { perfNote('dv' + k); sgDv[k] = build(glslDev(glslSeg(VS_FULL0, k)), FS_FULL0); sgLocD[k] = []; if (!sgDv[k]) console.error('seg: draw build failed', k); }
    return sgDv[k];
  };
  const spState = (warmK = -1) => {
    const sk = warmK >= 0 ? warmK : SEG ? sgK : -1;
    const sp = sk >= 0 ? sgStGet(sk) ?? spSt : spSt, sl = sk >= 0 && sgSt[sk] ? sgLocS[sk] : spLocS;
    gl.useProgram(sp); spReplay(sp!, sl);
    if (spUH < 0) spUH = 0; o1f(gl.getUniformLocation(sp!, 'uStH'), SP_H);
    gl.bindFramebuffer(gl.FRAMEBUFFER, spFb); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1, gl.COLOR_ATTACHMENT2, gl.COLOR_ATTACHMENT3]);
    gl.viewport(0, 0, 1024, SP_H);
    const dt0 = gl.isEnabled(gl.DEPTH_TEST), bl0 = gl.isEnabled(gl.BLEND);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    gl.disableVertexAttribArray(0); gl.vertexAttrib2f(0, 0, 0);
    gl.drawArrays(gl.POINTS, 0, warmK >= 0 ? 1 : SP_NG); // 準備の回は 1粒だけ(その粒は、すぐ後の 本番の回が 書き直す)
    gl.enableVertexAttribArray(0);
    if (dt0) gl.enable(gl.DEPTH_TEST); if (bl0) gl.enable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, drawFbo); gl.viewport(0, 0, cv.width, cv.height);
    gl.useProgram(prog);
  };
  const spDrawP = () => {
    gl.useProgram(spDr); spReplay(spDr!, spLocD);
    for (let i = 0; i < 4; i++) { gl.activeTexture(gl.TEXTURE28 + i); gl.bindTexture(gl.TEXTURE_2D, spTx[i]); }
    gl.activeTexture(gl.TEXTURE2);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, TILES);
    gl.useProgram(prog);
  };
  // ---- ?st=1 ----
  // (試作 2026-12-07)ふつうの描画の後に、同じプログラムを「1角 = 1画素」の点として もう1度だけ通し、粒の角ごとの 画面の位置を 表(浮動小数の絵)に書き残す。
  // 速さの面は いまと 前のコマの表の差から描く(粒の形の式を 2〜3回 通していたのを 1回に。奥行きだけの回も 表から描く)。
  // (はじめは 描画のついでに書き残す方式(transform feedback)にしたが、Mac・iPhone の描き方(Metal)では それが 1コマ 60ms と とても遅かった)
  const ST_NF = 6, ST_W = 1024, ST_H = Math.ceil((TILES - 4096) * 4 / ST_W);
  type StSet = { t0: WebGLTexture; t1: WebGLTexture; fb: WebGLFramebuffer; t: number };
  let stSets: StSet[] | null = null, stFar: { t0: WebGLTexture; fb: WebGLFramebuffer; t: number }[] = [], stProg: WebGLProgram | null = null;
  let stCur = 0, stOk = false, stPrevOk = false, stFarN = 0, stFarI = 0, stFarLast = 0;
  const stL: Record<string, WebGLUniformLocation | null> = {};
  const stUse = (t: number) => t >= 0 && !(t >= 42.8 && t < 56); // 4次元の輪は 前のまま(切る面の動きを 残像から外すため、同じ式を 少し前で通す必要がある)
  const stTex = () => {
    gl!.activeTexture(gl!.TEXTURE12); const pv = gl!.getParameter(gl!.TEXTURE_BINDING_2D);
    const tx = gl!.createTexture()!; gl!.bindTexture(gl!.TEXTURE_2D, tx); gl!.texStorage2D(gl!.TEXTURE_2D, 1, gl!.RGBA32F, ST_W, ST_H);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.NEAREST); gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MAG_FILTER, gl!.NEAREST);
    gl!.bindTexture(gl!.TEXTURE_2D, pv); gl!.activeTexture(gl!.TEXTURE2); return tx;
  };
  const stInit = () => {
    stSets = [0, 1].map(() => { const t0 = stTex(), t1 = stTex(), fb = gl!.createFramebuffer()!; gl!.bindFramebuffer(gl!.FRAMEBUFFER, fb); gl!.framebufferTexture2D(gl!.FRAMEBUFFER, gl!.COLOR_ATTACHMENT0, gl!.TEXTURE_2D, t0, 0); gl!.framebufferTexture2D(gl!.FRAMEBUFFER, gl!.COLOR_ATTACHMENT1, gl!.TEXTURE_2D, t1, 0); return { t0, t1, fb, t: 0 }; });
  };
  // ふつうの描画の後に呼ぶ(同じプログラム・同じ値のまま)。描いていた面は 呼んだ後に 戻す
  const stCapture = (fbBack: WebGLFramebuffer | null) => {
    if (!mbL || mbProg !== prog) { mbProg = prog; mbL = { q: gl!.getUniformLocation(prog, 'uMq'), q2: gl!.getUniformLocation(prog, 'uMq2'), q3: gl!.getUniformLocation(prog, 'uMq3'), r: gl!.getUniformLocation(prog, 'uMqR'), c: gl!.getUniformLocation(prog, 'uMqC'), g: gl!.getUniformLocation(prog, 'uMqG'), o: gl!.getUniformLocation(prog, 'uMqO'), v: gl!.getUniformLocation(prog, 'uMqV'), q4: gl!.getUniformLocation(prog, 'uMq4') }; }
    if (!mbL.q) return;
    if (!stSets) stInit();
    const nx = 1 - stCur, set = stSets![nx];
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, set.fb); gl!.drawBuffers([gl!.COLOR_ATTACHMENT0, gl!.COLOR_ATTACHMENT1]);
    gl!.viewport(0, 0, ST_W, ST_H);
    const dt = gl!.isEnabled(gl!.DEPTH_TEST), bl = gl!.isEnabled(gl!.BLEND);
    gl!.disable(gl!.DEPTH_TEST); gl!.disable(gl!.BLEND);
    gl!.clearBufferfv(gl!.COLOR, 0, [0, 0, 0, 0]); gl!.clearBufferfv(gl!.COLOR, 1, [0, 0, 0, 0]);
    gl!.uniform4f(mbL.q, 3, ST_H, 0, 0); gl!.uniform4f(mbL.q2!, 0, 0, MBP.skip, 1);
    gl!.drawArraysInstanced(gl!.POINTS, 0, 4, TILES - 4096);
    gl!.uniform4f(mbL.q, 0, 0, 0, 0);
    if (dt) gl!.enable(gl!.DEPTH_TEST); if (bl) gl!.enable(gl!.BLEND);
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, fbBack); gl!.viewport(0, 0, cv.width, cv.height);
    const now = performance.now() / 1000;
    stPrevOk = stOk && now - stSets![stCur].t < 0.1; // 前のコマも 書き残してあり、間が空いていない
    set.t = now; stCur = nx; stOk = true;
    // 揺れの抑え用(しずく〜植物): 露光ぶん前まで 中心を何コマかおきに取っておく
    if (bkT >= 4.6 && bkT < 34.5 && now - stFarLast >= MBP.sh / ST_NF) {
      if (stFar.length < ST_NF) { const t0 = stTex(), fb = gl!.createFramebuffer()!; gl!.bindFramebuffer(gl!.FRAMEBUFFER, fb); gl!.framebufferTexture2D(gl!.FRAMEBUFFER, gl!.COLOR_ATTACHMENT0, gl!.TEXTURE_2D, t0, 0); stFar.push({ t0, fb, t: 0 }); }
      const f = stFar[stFarI % stFar.length]; stFarI++; stFarN = Math.min(stFar.length, stFarN + 1);
      gl!.bindFramebuffer(gl!.READ_FRAMEBUFFER, set.fb); gl!.readBuffer(gl!.COLOR_ATTACHMENT0); gl!.bindFramebuffer(gl!.DRAW_FRAMEBUFFER, f.fb);
      gl!.blitFramebuffer(0, 0, ST_W, ST_H, 0, 0, ST_W, ST_H, gl!.COLOR_BUFFER_BIT, gl!.NEAREST);
      gl!.bindFramebuffer(gl!.FRAMEBUFFER, fbBack);
      f.t = now; stFarLast = now;
    }
  };
  // 速さの面(と 奥行き)を 書き残した位置から描く。描けたら true(描けない時は 前の描き方へ)
  const stVel = (t: number, zOn: boolean, jOn: boolean, vh: number): boolean => {
    if (!ST || !stOk || !stPrevOk || !stUse(t)) return false;
    if (!stProg) { stProg = build(MBV_VS, MBV_FS); if (!stProg) return false; for (const n of ['uView', 'uMq', 'uMq2', 'uMq3', 'uMq4', 'uC0', 'uC1', 'uP0', 'uP1', 'uF0']) stL[n] = gl!.getUniformLocation(stProg, n); }
    const cur = stSets![stCur], pre = stSets![1 - stCur], now = cur.t, dtr = Math.max(1 / 240, now - pre.t);
    let far: { t0: WebGLTexture; t: number } | null = null;
    if (jOn && stFarN > 0) { let best = 1e9; for (const f of stFar.slice(0, stFarN)) { const e = Math.abs(now - f.t - MBP.sh); if (now - f.t > 0.02 && e < best) { best = e; far = f; } } }
    gl!.useProgram(stProg);
    const units = [gl!.TEXTURE10, gl!.TEXTURE11, gl!.TEXTURE12, gl!.TEXTURE14, gl!.TEXTURE15], texs = [cur.t0, cur.t1, pre.t0, pre.t1, far ? far.t0 : cur.t0], names = ['uC0', 'uC1', 'uP0', 'uP1', 'uF0'];
    const pv = units.map((un, i) => { gl!.activeTexture(un); const b = gl!.getParameter(gl!.TEXTURE_BINDING_2D); gl!.bindTexture(gl!.TEXTURE_2D, texs[i]); gl!.uniform1i(stL[names[i]]!, un - gl!.TEXTURE0); return b; });
    const auto = MB3P.auto ? mbAuto : 1;
    gl!.uniform2f(stL.uView!, vw, vh);
    gl!.uniform4f(stL.uMq2!, MB3P.W, MB3P.lmax * vh, MBP.skip, 0);
    gl!.uniform4f(stL.uMq3!, MBP.rcap, MB3P.jump ?? MBP.jump, MBP.rlong, MB3P.lines ? 1 : 0);
    gl!.uniform4f(stL.uMq4!, 0, far ? 1 : 0, MB3P.zt ? 1 : 0, far ? MBP.sh / Math.max(0.02, now - far.t) * auto : 0);
    const n = (TILES - 4096) * 6; // 紙の升目(最後の 4096)は 通さない
    if (zOn) {
      gl!.clear(gl!.DEPTH_BUFFER_BIT); gl!.enable(gl!.DEPTH_TEST); gl!.depthFunc(gl!.LESS); gl!.depthMask(true); gl!.colorMask(false, false, false, false);
      gl!.uniform4f(stL.uMq!, 2, 0, 0, 0); gl!.drawArrays(gl!.TRIANGLES, 0, n);
      gl!.colorMask(true, true, true, true); gl!.depthMask(false); gl!.depthFunc(gl!.LEQUAL);
    }
    gl!.uniform4f(stL.uMq!, 1, MBP.sh / dtr * auto, 0, 0);
    gl!.drawArrays(gl!.TRIANGLES, 0, n);
    if (zOn) { gl!.disable(gl!.DEPTH_TEST); gl!.depthMask(true); }
    units.forEach((un, i) => { gl!.activeTexture(un); gl!.bindTexture(gl!.TEXTURE_2D, pv[i]); });
    gl!.activeTexture(gl!.TEXTURE2);
    gl!.useProgram(prog);
    return true;
  };
  const mbTex = (tex: WebGLTexture | null, fbo: WebGLFramebuffer | null, w: number, h: number, fl: boolean, mip: boolean) => {
    gl!.activeTexture(gl!.TEXTURE12); const pv = gl!.getParameter(gl!.TEXTURE_BINDING_2D); gl!.bindTexture(gl!.TEXTURE_2D, tex);
    if (fl) gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA16F, w, h, 0, gl!.RGBA, gl!.HALF_FLOAT, null);
    else gl!.texStorage2D(gl!.TEXTURE_2D, mip ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1, gl!.RGBA8, w, h);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, mip ? gl!.LINEAR_MIPMAP_LINEAR : gl!.LINEAR); gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MAG_FILTER, gl!.LINEAR);
    for (const p of [gl!.TEXTURE_WRAP_S, gl!.TEXTURE_WRAP_T]) gl!.texParameteri(gl!.TEXTURE_2D, p, gl!.CLAMP_TO_EDGE);
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, fbo);
    gl!.framebufferTexture2D(gl!.FRAMEBUFFER, gl!.COLOR_ATTACHMENT0, gl!.TEXTURE_2D, tex, 0);
    gl!.bindTexture(gl!.TEXTURE_2D, pv); gl!.activeTexture(gl!.TEXTURE2); // 12番は 機材の表(uShell)の番。元へ戻す
  };
  const mbDraw = (t: number, invNow: number) => { // t = 展開の時刻。仕上げの後に呼ぶ(画面には 既定の絵が もう描いてある)
    mbLast.on = 0; mbLast.ms = 0;
    if (!mbPP || !mbPA || !mbPB || !mbT || !mbF || !mbUA || !mbUB) return;
    let cut = -1; for (const c of MB_CUTS) if (t >= c) cut = c;
    const dT = MBP.sh * devSpeed(t), dTe = cut < 0 ? dT : Math.min(dT, t - cut);
    if (!mbWarm && (t < 1.2 || dTe < dT * 0.2)) return; // 切り替わりの直後(さかのぼれる長さが短すぎる)と、帯の間は 出さない(準備の1コマは 通す: 見えない濃さ)
    // ?nav=1(軽さ 2026-12-07): 速さを書く粒の間引きを 場面の密度で変える。粒が画面を埋める場面ほど 少なくて足りる(速さの面は 幅を持たせて塗るので すき間が出ない)。
    //   Mac の実測: 銀河で 4つに1つ → 16に1つ で 約4ms 軽く、見た目は 並べて見ても 変わらない。線・機材(粒が まばら)は 4つに1つのまま
    if (MB3P.light && MB_SKIPS) MBP.skip = t >= 62 && t < 72 ? 16 : t >= 9.5 && t < 34.5 ? 8 : 4; // (2026-12-07 本人「異なる形のブラー」「ブラーの質が悪い」→ 既定から外し、&mbskip=1 の時だけ)
    const env2 = MB2 ? mb2Env(t) : MB3 ? (mb3In ? Math.max(mb3Env(t), mbWarm ? 1e-4 : 0) : 0) : 1; // ?mb=2: 入れる場面の外は 何もしない(既定と画素まで同じ)。入り・出は なめらかに
    if (env2 <= 0) return;
    // ?nav=1: 露光を ごく短くしている間(場面の移りで 画面中が飛んでいる時)は、残像の濃さも 薄める(短い筋でも 画面中を覆うと 色の霧になった)
    const envA = MB3P.auto ? Math.min(1, Math.max(0, (mbAuto - 0.1) / 0.3)) : 1;
    const cutK = MB23 ? Math.min(1, (dTe / dT - 0.2) / 0.5) : 1; // ?mb=2: 切り替わりの直後は さかのぼれる長さに合わせて 量を上げる(急に入らない)
    const t0 = performance.now();
    if (MBP.dbg) gl!.getError();
    // 面を用意する(大きさが変わった時だけ)
    const vw2 = Math.max(1, Math.round(cv.width * MBP.vres)), vh2 = Math.max(1, Math.round(cv.height * MBP.vres));
    const tw = Math.max(1, Math.round(cv.width * MBP.tres)), th = Math.max(1, Math.round(cv.height * MBP.tres));
    if (vw2 !== mbVW || vh2 !== mbVH) { mbVW = vw2; mbVH = vh2; mbTex(mbT.vel, mbF.vel, vw2, vh2, true, false); if (MB3P.zt) { mbZ = mbZ ?? gl!.createRenderbuffer(); gl!.bindRenderbuffer(gl!.RENDERBUFFER, mbZ); gl!.renderbufferStorage(gl!.RENDERBUFFER, gl!.DEPTH_COMPONENT16, vw2, vh2); gl!.bindFramebuffer(gl!.FRAMEBUFFER, mbF.vel); gl!.framebufferRenderbuffer(gl!.FRAMEBUFFER, gl!.DEPTH_ATTACHMENT, gl!.RENDERBUFFER, mbZ); } }
    if (tw !== mbTW || th !== mbTH || (MB23 && (cv.width !== mbSW || cv.height !== mbSH))) {
      mbSW = cv.width; mbSH = cv.height;
      mbTW = tw; mbTH = th;
      for (const k of ['bl', 'tr', 'pol', 'scr'] as const) { gl!.deleteTexture(mbT[k]); mbT[k] = gl!.createTexture(); }
      mbTex(mbT.bl, mbF.bl, tw, th, false, true); mbTex(mbT.tr, mbF.tr, tw, th, false, false); mbTex(mbT.pol, mbF.pol, 1, 1, false, false); mbTex(mbT.scr, mbF.scr, MB23 ? cv.width : tw, MB23 ? cv.height : th, false, false); // ?mb=2: 画面の写しは 同じ大きさ(形の画素を 画素ごとに守るため)
    }
    const mbU = [gl!.TEXTURE10, gl!.TEXTURE11, gl!.TEXTURE12, gl!.TEXTURE14, gl!.TEXTURE15], mbPv = mbU.map((u) => { gl!.activeTexture(u); return gl!.getParameter(gl!.TEXTURE_BINDING_2D) as WebGLTexture | null; }); // 借りる前の物
    gl!.activeTexture(gl!.TEXTURE2);
    if (mbProg !== prog) { mbProg = prog; mbL = { q: gl!.getUniformLocation(prog, 'uMq'), q2: gl!.getUniformLocation(prog, 'uMq2'), q3: gl!.getUniformLocation(prog, 'uMq3'), r: gl!.getUniformLocation(prog, 'uMqR'), c: gl!.getUniformLocation(prog, 'uMqC'), g: gl!.getUniformLocation(prog, 'uMqG'), o: gl!.getUniformLocation(prog, 'uMqO'), v: gl!.getUniformLocation(prog, 'uMqV'), q4: gl!.getUniformLocation(prog, 'uMq4') }; }
    if (!mbL || !mbL.q) return;
    // (速さの面を描く間は、11〜15番に 機材の表が付いたまま: 描く先の面は どの番にも付けない)
    // 1) 速さの面: 粒ごとに 少し前(t − dTe)と いまの位置の差を、通った道を覆う面に書く(同じプログラム・同じ粒。MB4 の枝を通す)
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, mbF.vel);
    gl!.viewport(0, 0, vw2, vh2);
    gl!.clearColor(0, 0, 0, 0); gl!.clear(gl!.COLOR_BUFFER_BIT); gl!.clearColor(0, 0, 0, 1);
    gl!.disable(gl!.DEPTH_TEST); gl!.enable(gl!.BLEND); gl!.blendEquation(gl!.FUNC_ADD); gl!.blendFunc(gl!.ONE, gl!.ONE);
    gl!.useProgram(prog);
    gl!.bindVertexArray(null); gl!.bindBuffer(gl!.ARRAY_BUFFER, quad);
    // ?nav=1: 「いまの速さ × 露光」で長さを出す(カメラと同じ)。少し前の形は 露光の 1/K だけ前で求め、差を K 倍する。
    //   露光の全部さかのぼって結ぶと、速く回る物では 弧ではなく 弦(まっすぐ横切る線)になり、上限を超えて消え、残像が切れて見えた(2026-12-06 本人)
    const IK = MB3 ? MB3P.inst : 1;
    gl!.uniform4f(mbL.q, 1, dTe / IK, MBP.sh * dTe / dT / IK, 1);
    gl!.uniform4f(mbL.q2, MB3 ? MB3P.W : MB2 ? MB2P.W : MBP.W, (MB3 ? MB3P.lmax : MB2 ? MB2P.lmax : MBP.lmax) * vh, MBP.skip, dT / dTe * IK * (MB3P.auto ? mbAuto : 1)); // ?nav=1: 自動の露光を掛ける // ?mb=2: 道の外へ広げる幅を広く(面の縁を やわらかく)
    gl!.uniform4f(mbL.q3, MBP.rcap, MB3P.jump ?? MBP.jump, MBP.rlong, MB3P.lines ? 1 : 0); // w = 長い線も 線ごと書く(?nav=1)
    { const shR = MBP.sh * dTe / dT / IK, pb = mbPast(shR); // JS で動かしている値の 少し前との差(機材の回り・視点)
      gl!.uniform4f(mbL.o, pb[1] - mbCur[0], pb[2] - mbCur[1], pb[3] - mbCur[2], pb[4] - mbCur[3]);
      gl!.uniform4f(mbL.v, pb[5] - mbCur[4], pb[6] - mbCur[5], pb[7] - mbCur[6], pb[8] - mbCur[7]); }
    { // JS が 毎コマ 積み重ねて動かしている値の、少し前との差(その速さ × さかのぼる秒)。管・クライン = 4次元の回り / 4次元の輪 = 切る面 / 網 = 潜る深さ / クライン = 流れの深さ
      const shR = MBP.sh * dTe / dT / IK, nf = 1 - fingOn, tl4 = Math.max(0, t - 43.0);
      gl!.uniform4f(mbL.r, -rv4[0] * shR, -rv4[1] * shR, -rv4[2] * shR, t >= 84 ? -kFlowV * shR : 0);
      const c4 = t >= 43.0 && t < 54.0 && !MB3P.noCut; // ?nav=1: 輪を切る面の動きは 残像にしない(切り口の点が 面の上を滑るだけで、物は動いていない。2026-12-06 本人「4次元ドーナツのブラーが荒ぶってる」= 輪のまわりに 放射状の長い筋)
      gl!.uniform4f(mbL.c, c4 && RGP.w <= -8 ? RGP.wMax * (Math.cos(cutPh - RGP.spd * shR * nf) - Math.cos(cutPh)) * nf : 0, c4 && RGP.a <= -8 ? -RGP.tilt * Math.min(dTe / IK, tl4) * nf : 0, 0, c4 ? -0.05 * Math.min(dTe / IK, tl4) : 0);
      const ez = Math.min(1, Math.max(0, (t - 73.5) / 2.5)), gD = t >= 72 && t < 84 && !GASK_OLD ? -gkSpd * ez * ez * (3 - 2 * ez) * shR / GKLN_JS : 0;
      gl!.uniform4f(mbL.g, 0, gD, gD, 0);
    }
    // 軽さ(2026-12-06): 奥行きで隠すのは 立体の場面(機材〜銀河 34.5〜72秒)だけ、揺れの抑えは 平らな場面(しずく〜植物 4.6〜34.5秒)だけ
    const zOn = MB3P.zt && ((t >= 34.5 && t < 72) || mbWarm), jOn = MB3P.zt && (t >= 4.6 || mbWarm); // 2026-12-07: 道のりで抑えるのを 全場面に(前は しずく〜植物だけ)
    gl!.uniform4f(mbL.q4, IK, jOn ? 1 : 0, MB3P.zt ? 1 : 0, 0); // y = 揺れの抑え / z = 線に沿って滑る分を除く
    if (SEED1 && seedWNow >= 0.99) { /* (試し ?seed=1)もとの粒は 描いていないので、速さも書かない */ } else
    if (stVel(t, !!zOn, !!jOn, vh)) { /* ?st=1: 書き残した位置から描いた */ } else {
    if (zOn) { // ?nav=1: 手前の物が 奥の物の速さを隠す。まず いまの粒の奥行きだけを書き、速さの面は それより奥なら書かない
      gl!.clear(gl!.DEPTH_BUFFER_BIT); gl!.enable(gl!.DEPTH_TEST); gl!.depthFunc(gl!.LESS); gl!.depthMask(true); gl!.colorMask(false, false, false, false);
      gl!.uniform4f(mbL.q, 2, 0, 0, 0);
      gl!.drawArraysInstanced(gl!.TRIANGLE_STRIP, 0, 4, TILES - 4096);
      gl!.colorMask(true, true, true, true); gl!.depthMask(false); gl!.depthFunc(gl!.LEQUAL);
    }
    gl!.uniform4f(mbL.q, 1, dTe / IK, MBP.sh * dTe / dT / IK, jOn ? 2 : 1); // w = 2: 露光の全部 前の形も求める(揺れだけの粒の 長さを抑える)
    gl!.drawArraysInstanced(gl!.TRIANGLE_STRIP, 0, 4, TILES - 4096); // 紙の升目(最後の 4096)は 通さない
    if (zOn) { gl!.disable(gl!.DEPTH_TEST); gl!.depthMask(true); }
    }
    if (SEED1 && seedVelHook) seedVelHook(vw2, vh2, MBP.sh * (MB3P.auto ? mbAuto : 1), MB3 ? MB3P.W : MBP.W, (MB3 ? MB3P.lmax : MBP.lmax) * cv.clientHeight);
    gl!.uniform4f(mbL.q, 0, 0, 0, 0); // 次のコマの ふつうの描画は 1回だけ通る
    if (MB3P.auto) { // 画面全体の動きの量を 1画素へまとめ、待たずに読む(前に頼んだ分が届いていれば受け取る)
      if (!mbRP) {
        mbRP = build(FADE_VS, MBR_FS); mbRT = gl!.createTexture(); mbRF = gl!.createFramebuffer(); mbRB = gl!.createBuffer();
        gl!.activeTexture(gl!.TEXTURE12); const pv = gl!.getParameter(gl!.TEXTURE_BINDING_2D); gl!.bindTexture(gl!.TEXTURE_2D, mbRT);
        gl!.texStorage2D(gl!.TEXTURE_2D, 1, gl!.RGBA32F, 1, 1); gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.NEAREST); gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MAG_FILTER, gl!.NEAREST);
        gl!.bindFramebuffer(gl!.FRAMEBUFFER, mbRF); gl!.framebufferTexture2D(gl!.FRAMEBUFFER, gl!.COLOR_ATTACHMENT0, gl!.TEXTURE_2D, mbRT, 0);
        gl!.bindTexture(gl!.TEXTURE_2D, pv); gl!.activeTexture(gl!.TEXTURE2);
        gl!.bindBuffer(gl!.PIXEL_PACK_BUFFER, mbRB); gl!.bufferData(gl!.PIXEL_PACK_BUFFER, 16, gl!.STREAM_READ); gl!.bindBuffer(gl!.PIXEL_PACK_BUFFER, null);
      }
      if (mbRS && gl!.clientWaitSync(mbRS, 0, 0) !== gl!.TIMEOUT_EXPIRED) {
        gl!.deleteSync(mbRS); mbRS = null;
        gl!.bindBuffer(gl!.PIXEL_PACK_BUFFER, mbRB); gl!.getBufferSubData(gl!.PIXEL_PACK_BUFFER, 0, mbRBuf); gl!.bindBuffer(gl!.PIXEL_PACK_BUFFER, null);
        mbE = mbRBuf[0] * mbRBuf[1] / Math.max(1, vh); // 動きの量(画面の高さに対する割合)
      }
      if (!mbRS) {
        gl!.disable(gl!.BLEND); gl!.bindFramebuffer(gl!.FRAMEBUFFER, mbRF); gl!.viewport(0, 0, 1, 1);
        gl!.useProgram(mbRP); gl!.activeTexture(gl!.TEXTURE12); const pv = gl!.getParameter(gl!.TEXTURE_BINDING_2D); gl!.bindTexture(gl!.TEXTURE_2D, mbT.vel);
        gl!.uniform1i(gl!.getUniformLocation(mbRP!, 'uVel'), 12);
        gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
        gl!.bindBuffer(gl!.PIXEL_PACK_BUFFER, mbRB); gl!.readPixels(0, 0, 1, 1, gl!.RGBA, gl!.FLOAT, 0); gl!.bindBuffer(gl!.PIXEL_PACK_BUFFER, null);
        mbRS = gl!.fenceSync(gl!.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl!.bindTexture(gl!.TEXTURE_2D, pv); gl!.activeTexture(gl!.TEXTURE2);
        gl!.useProgram(prog); gl!.enable(gl!.BLEND);
        gl!.bindFramebuffer(gl!.FRAMEBUFFER, mbF.vel); gl!.viewport(0, 0, vw2, vh2); // 元の状態へ
      }
      // 量が しきい(画面の高さの E0)を超えた分だけ 露光を短くする(超えた量の2乗で効かせる)。縮める時は速く、戻す時はゆっくり
      // 2026-12-06 本人「定期的に荒ぶる」: 場面の移り(粒が画面いっぱいに 次の形へ飛ぶ)ごとに 残像が画面を覆っていた(1〜2・3.5〜4.5・7.5〜9・19.5〜20.5・28・34.5〜35.5・37.5〜41(機材の入れ替え)・73.5秒)。
      //   しきいを下げ(画面の高さの 6%)、短くする下限を 0.25 → 0.08 に。指で触っている間(機材を回す など)は 掛けない(自分で大きく動かした物は 大きく残す)
      const kT = mbE > MB3P.e0 && !drawing ? Math.max(0.08, (MB3P.e0 / mbE) ** 2) : 1;
      mbAuto += (kT - mbAuto) * (kT < mbAuto ? (MB3P.acc ? 0.18 : 0.35) : 0.05); // ?nav=1: 縮める速さも ゆるめる(露出が ばたつかないように)
    }
    // 2) なぞる元の絵: 仕上げの前の絵を 半分に縮め、段々に ぼかす(細い筋の束ではなく、幅のある なめらかな帯にするため)
    gl!.disable(gl!.BLEND);
    // ?nav=1: なぞる元は 仕上げた後の画面(仕上げで 消える・暗くなる物は 残像も出さない。2026-12-06 本人「花がちらつく」= 植物の暗い拍で 見えない花の 暗い影だけが 残像として ちらついていた)
    gl!.bindFramebuffer(gl!.READ_FRAMEBUFFER, MB3P.scr ? null : keepFbo); gl!.bindFramebuffer(gl!.DRAW_FRAMEBUFFER, mbF.bl);
    gl!.blitFramebuffer(0, 0, cv.width, cv.height, 0, 0, tw, th, gl!.COLOR_BUFFER_BIT, gl!.LINEAR);
    gl!.activeTexture(gl!.TEXTURE12); gl!.bindTexture(gl!.TEXTURE_2D, mbT.bl); gl!.generateMipmap(gl!.TEXTURE_2D);
    gl!.activeTexture(gl!.TEXTURE11); gl!.bindTexture(gl!.TEXTURE_2D, mbT.vel);
    if (MB23) { // ?mb=2: 仕上げの後の画面を 同じ大きさで写す(地の白黒を 画面全体で決める / 形の画素を 画素ごとに守る)
      gl!.bindFramebuffer(gl!.READ_FRAMEBUFFER, null); gl!.bindFramebuffer(gl!.DRAW_FRAMEBUFFER, mbF.scr);
      gl!.blitFramebuffer(0, 0, cv.width, cv.height, 0, 0, cv.width, cv.height, gl!.COLOR_BUFFER_BIT, gl!.NEAREST);
      gl!.activeTexture(gl!.TEXTURE10); gl!.bindTexture(gl!.TEXTURE_2D, mbT.scr);
    }
    // 3) 地の明るさ(1画素)
    // ?nav=1(軽さ 2026-12-07): 地の明るさは ゆっくりしか変わらないので 4コマに1度(この1画素は 画面全体を読むので 重い。Mac で 約1.3ms)
    if (!MB3P.light || mbPolN++ % 4 === 0) {
      gl!.bindFramebuffer(gl!.FRAMEBUFFER, mbF.pol); gl!.viewport(0, 0, 1, 1); gl!.useProgram(mbPP); gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
      if (MB3P.light && MB3) { // ?nav=1(軽さ 2026-12-07): 地が白か黒かを 待たずに読む(1〜2コマ遅れて届く)。分かれば 画面へ重ねる回を 2回 → 1回にできる
        if (!mbSwB) { mbSwB = gl!.createBuffer(); gl!.bindBuffer(gl!.PIXEL_PACK_BUFFER, mbSwB); gl!.bufferData(gl!.PIXEL_PACK_BUFFER, 4, gl!.STREAM_READ); gl!.bindBuffer(gl!.PIXEL_PACK_BUFFER, null); }
        if (mbSwS && gl!.clientWaitSync(mbSwS, 0, 0) !== gl!.TIMEOUT_EXPIRED) { gl!.deleteSync(mbSwS); mbSwS = null; gl!.bindBuffer(gl!.PIXEL_PACK_BUFFER, mbSwB); gl!.getBufferSubData(gl!.PIXEL_PACK_BUFFER, 0, mbSwBuf); gl!.bindBuffer(gl!.PIXEL_PACK_BUFFER, null); mbSw = mbSwBuf[1] >= 128 ? 1 : 0; }
        if (!mbSwS) { gl!.bindBuffer(gl!.PIXEL_PACK_BUFFER, mbSwB); gl!.readPixels(0, 0, 1, 1, gl!.RGBA, gl!.UNSIGNED_BYTE, 0); gl!.bindBuffer(gl!.PIXEL_PACK_BUFFER, null); mbSwS = gl!.fenceSync(gl!.SYNC_GPU_COMMANDS_COMPLETE, 0); }
      }
    }
    gl!.activeTexture(gl!.TEXTURE15); gl!.bindTexture(gl!.TEXTURE_2D, mbT.pol);
    // 4) 残像(縮めた面)
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, mbF.tr); gl!.viewport(0, 0, tw, th);
    gl!.useProgram(mbPA);
    if (MB3) { // ?mb=3: 色を 1つの数(0 = 芯 白青 … 1 = 尾の先 赤)で なめらかに決める(MB6A_FS)
      gl!.uniform4f(mbUA.v, MBALL === 1 ? MB3P.thw : MB3P.th, tw / Math.max(1, vw), MB3P.N, t); // mball=1: シェーダーは 白地だけ この値を しきいに使う
      gl!.uniform4f(mbUA.l, MB3P.Dn, MB3P.Dw, MB3P.kap, MB3P.beta);
      gl!.uniform4f(mbUA.d, MB3P.Cw, MB3P.ge, MB3P.ga, MB3P.dbgc > 1 ? 1 : 0);
      gl!.uniform4f(mbUA.g, MB3P.K, MB3P.fd, MB3P.s0, MB3P.s1);
      gl!.uniform4f(mbUA.f, MB3P.fp, MB3P.reach, MB3P.gam, MB3P.f0);
    } else if (MB2) {
      gl!.uniform4f(mbUA.v, MB2P.th, tw / Math.max(1, vw), MB2P.N, t);
      gl!.uniform4f(mbUA.l, MB2P.L[0], MB2P.L[1], MB2P.L[2], MB2P.L[3]);
      gl!.uniform4f(mbUA.d, MB2P.D[0], MB2P.D[1], MB2P.D[2], MB2P.D[3]);
      gl!.uniform4f(mbUA.g, MB2P.K, MB2P.fd, MB2P.s0, MB2P.s1);
      gl!.uniform4f(mbUA.c, MB2P.C[0], MB2P.C[1], MB2P.C[2], MB2P.C[3]); gl!.uniform4f(mbUA.f, MB2P.fp, MB2P.fe, 0, 0);
    } else {
    gl!.uniform4f(mbUA.v, MBP.th, tw / Math.max(1, vw), MBP.N, t);
    gl!.uniform4f(mbUA.l, MBP.L[0], MBP.L[1], MBP.L[2], MBP.L[3]);
    gl!.uniform4f(mbUA.d, MBP.D[0], MBP.D[1], MBP.D[2], MBP.D[3]);
    gl!.uniform4f(mbUA.g, MBP.K, MBP.kw, MBP.s0, MBP.s1);
    }
    gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
    // 4b) ?nav=1 残像の減衰(2026-12-06 本人「ブラーの減衰の概念が弱いのかも」「移り変わりで荒ぶる」): 残像は コマごとに作り直さず、前のコマまでの残像を
    //   時間で薄めながら(半分になるまで 約 0.12秒)残し、いまの残像と 明るいほうを取る。自動露出で 濃さが急に変わっても、ぱっと消えたり出たりしない
    let trSrc = mbT.tr;
    if (MB3P.acc) {
      if (!mbAccP) { mbAccP = build(FADE_VS, MBACC_FS); for (let i = 0; i < 2; i++) { mbAccT[i] = gl!.createTexture(); mbAccF[i] = gl!.createFramebuffer(); } }
      if (mbAccW !== tw || mbAccH !== th) {
        mbAccW = tw; mbAccH = th;
        gl!.activeTexture(gl!.TEXTURE12); const pv = gl!.getParameter(gl!.TEXTURE_BINDING_2D);
        for (let i = 0; i < 2; i++) {
          gl!.bindTexture(gl!.TEXTURE_2D, mbAccT[i]); gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA16F, tw, th, 0, gl!.RGBA, gl!.HALF_FLOAT, null); // 8bit だと 薄れていく尾で 色の数(r/a)が 段になって 色が変わって見えた
          gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.LINEAR); gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MAG_FILTER, gl!.LINEAR);
          gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE); gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE);
          gl!.bindFramebuffer(gl!.FRAMEBUFFER, mbAccF[i]); gl!.framebufferTexture2D(gl!.FRAMEBUFFER, gl!.COLOR_ATTACHMENT0, gl!.TEXTURE_2D, mbAccT[i], 0);
          gl!.clearColor(0, 0, 0, 0); gl!.clear(gl!.COLOR_BUFFER_BIT);
        }
        gl!.bindTexture(gl!.TEXTURE_2D, pv); gl!.activeTexture(gl!.TEXTURE2);
      }
      const nowA = performance.now() / 1000, dtA = Math.min(0.1, Math.max(0, nowA - mbAccAt)); mbAccAt = nowA;
      const cutNow = t < mbAccLastT - 0.05 || t - mbAccLastT > 0.5 || dTe < dT * 0.6; mbAccLastT = t; // 場面の切れ目・時間を飛ばした時は ためた残像を捨てる
      const dec = cutNow ? 0 : Math.exp(-dtA / MB3P.tau);
      const src = mbAccI, dst = 1 - mbAccI; mbAccI = dst;
      gl!.bindFramebuffer(gl!.FRAMEBUFFER, mbAccF[dst]); gl!.viewport(0, 0, tw, th);
      gl!.useProgram(mbAccP);
      gl!.activeTexture(gl!.TEXTURE12); const pv2 = gl!.getParameter(gl!.TEXTURE_BINDING_2D); gl!.bindTexture(gl!.TEXTURE_2D, mbT.tr);
      gl!.activeTexture(gl!.TEXTURE13); const pv3 = gl!.getParameter(gl!.TEXTURE_BINDING_2D); gl!.bindTexture(gl!.TEXTURE_2D, mbAccT[src]);
      gl!.uniform1i(gl!.getUniformLocation(mbAccP!, 'uNew'), 12); gl!.uniform1i(gl!.getUniformLocation(mbAccP!, 'uOld'), 13);
      gl!.uniform2f(gl!.getUniformLocation(mbAccP!, 'uK'), dec, envA);
      gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
      gl!.bindTexture(gl!.TEXTURE_2D, pv3); gl!.activeTexture(gl!.TEXTURE12); gl!.bindTexture(gl!.TEXTURE_2D, pv2); gl!.activeTexture(gl!.TEXTURE2);
      trSrc = mbAccT[dst]!;
    }
    // 5) 画面へ: 黒地の回(明るいほうを取る)と 白地の回(暗いほうを取る)。地の白黒は シェーダーが 仕上げの前の絵の縁の明るさ(1画素の面)と、画素ごとに 仕上げの後の画面と比べた反転から決め、合わない回は 何も変えない色を出す
    if (!MB23 && !(MB3P.light && MB3P.scr)) {
    gl!.bindFramebuffer(gl!.READ_FRAMEBUFFER, null); gl!.bindFramebuffer(gl!.DRAW_FRAMEBUFFER, mbF.scr); // 仕上げの後の画面を 縮めて写す(画素ごとの 地の白黒を決めるため)
    gl!.blitFramebuffer(0, 0, cv.width, cv.height, 0, 0, tw, th, gl!.COLOR_BUFFER_BIT, gl!.LINEAR);
    }
    gl!.activeTexture(gl!.TEXTURE10); gl!.bindTexture(gl!.TEXTURE_2D, MB3P.light && MB3P.scr ? mbT.bl : mbT.scr); // ?nav=1: なぞる元が もう 仕上げの後の画面を同じ大きさで写した物なので、それを使う(同じ写しを 2度 取らない)
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, null); gl!.viewport(0, 0, cv.width, cv.height);
    gl!.activeTexture(gl!.TEXTURE14); gl!.bindTexture(gl!.TEXTURE_2D, trSrc);
    gl!.activeTexture(gl!.TEXTURE2); gl!.bindTexture(gl!.TEXTURE_2D, keepTex);
    gl!.useProgram(mbPB);
    if (MB3) { // ?mb=3: 黒地 = 明るいほうを取る(光)/ 白地 = 掛け合わせる(透ける色の墨。濃さの上限 cap で 紙の白を残す)
      gl!.uniform4f(mbUB.m, env2 * cutK * (MB3P.acc ? 1 : envA), 0, MB3P.gn, t); // ?nav=1: 自動露出の濃さは ためる時に掛けた
      gl!.uniform4f(mbUB.b, MB3P.pc, 0, MB3P.gB, MB3P.gW); gl!.uniform4f(mbUB.a, 0, MB3P.cap, MB3P.uf, MB3P.dbgc);
      gl!.enable(gl!.BLEND); gl!.blendFunc(gl!.ONE, gl!.ONE);
      // ?nav=1: 地の白黒が 分かっていれば、合う回だけ描く(合わない回は 画面全体に 何も変えない色を書くだけで、画面の大きさぶん重い)
      if (mbSw !== 1) { gl!.blendEquation(gl!.MAX); gl!.uniform4f(mbUB.p, 0, 0, 0, MB3P.gr); gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4); }
      if (mbSw !== 0) { gl!.blendEquation(gl!.FUNC_ADD); gl!.blendFunc(gl!.DST_COLOR, gl!.ZERO); gl!.uniform4f(mbUB.p, 0, 1, 0, MB3P.gr); gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4); }
    } else if (MB2) { // ?mb=2: 黒地 = 明るいほうを取る / 白地 = 掛け合わせる(色の付いた墨。紙の明るさを保ったまま 色が乗る)
      gl!.uniform4f(mbUB.m, env2 * cutK, 0, MB2P.gn, t);
      gl!.uniform4f(mbUB.b, MB2P.b0, MB2P.b1, MB2P.gB, MB2P.gW); gl!.uniform4f(mbUB.a, MB2P.A[0], MB2P.A[1], MB2P.A[2], 0); gl!.uniform4f(mbUB.bw, MB2P.bw[0], MB2P.bw[1], 0, 0); gl!.uniform4f(mbUB.aw, MB2P.Aw[0], MB2P.Aw[1], MB2P.Aw[2], 0);
      gl!.enable(gl!.BLEND); gl!.blendFunc(gl!.ONE, gl!.ONE);
      gl!.blendEquation(gl!.MAX); gl!.uniform4f(mbUB.p, 0, 0, 0, MB2P.gr); gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
      gl!.blendEquation(gl!.FUNC_ADD); gl!.blendFunc(gl!.DST_COLOR, gl!.ZERO); gl!.uniform4f(mbUB.p, 0, 1, 0, MB2P.gr); gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
    } else {
    gl!.uniform4f(mbUB.m, MBP.m0, MBP.m1, MBP.gn, t);
    gl!.uniform1f(mbUB.kw, MBP.kw);
    gl!.enable(gl!.BLEND); gl!.blendFunc(gl!.ONE, gl!.ONE);
    gl!.blendEquation(gl!.MAX); gl!.uniform4f(mbUB.p, invNow, 0, MBP.ink, MBP.gr); gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
    gl!.blendEquation(gl!.MIN); gl!.uniform4f(mbUB.p, invNow, 1, MBP.ink, MBP.gr); gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
    }
    gl!.blendEquation(gl!.FUNC_ADD); gl!.blendFunc(gl!.ONE, gl!.ONE_MINUS_SRC_ALPHA); gl!.disable(gl!.BLEND);
    mbU.forEach((u, i) => { gl!.activeTexture(u); gl!.bindTexture(gl!.TEXTURE_2D, mbPv[i]); }); // 借りた番を 元へ戻す(機材の表)
    gl!.activeTexture(gl!.TEXTURE2);
    gl!.useProgram(post);
    if (MBP.dbg) mbLast.err = gl!.getError();
    if (MBP.dbg === 3) { // 確かめ用: 面を読み出して 数える
      const vb = new Float32Array(vw2 * vh2 * 4); gl!.bindFramebuffer(gl!.FRAMEBUFFER, mbF.vel); gl!.readPixels(0, 0, vw2, vh2, gl!.RGBA, gl!.FLOAT, vb);
      let nf = 0, vm = 0; for (let i = 0; i < vw2 * vh2; i++) { const b = vb[i * 4 + 2]; if (b < 1e-3) continue; const sp = Math.hypot(vb[i * 4], vb[i * 4 + 1]) / b; if (b > 0.3 && sp > vm) vm = sp; if (sp > MBP.s1) nf++; }
      const tb = new Uint8Array(tw * th * 4); gl!.bindFramebuffer(gl!.FRAMEBUFFER, mbF.tr); gl!.readPixels(0, 0, tw, th, gl!.RGBA, gl!.UNSIGNED_BYTE, tb);
      let nt = 0; for (let i = 0; i < tw * th; i++) if (tb[i * 4 + 3] > 13) nt++;
      const pb = new Uint8Array(4); gl!.bindFramebuffer(gl!.FRAMEBUFFER, mbF.pol); gl!.readPixels(0, 0, 1, 1, gl!.RGBA, gl!.UNSIGNED_BYTE, pb);
      gl!.bindFramebuffer(gl!.FRAMEBUFFER, null);
      mbLast.vfast = nf / (vw2 * vh2); mbLast.vmax = vm; mbLast.tcov = nt / (tw * th); mbLast.pol = pb[0] / 255; mbLast.pol2 = pb[1] / 255;
    }
    mbLast.on = MB23 ? env2 * cutK : 1; mbLast.dT = dTe; mbLast.sc = dT / dTe; mbLast.w = tw; mbLast.h = th; mbLast.ms = performance.now() - t0;
  };
  const isUI = (t: EventTarget | null) => t instanceof Element && !!t.closest('a,button,[data-panel]');
  let downX = 0;
  let downY = 0;
  let downT = 0;
  let strayed = 0; // 押してから、指がどれだけ動いたか
  let waitMove = false;
  // パソコン(マウス): 押さずに動かすだけで描く(2026-11-30 本人「マウスの動きをメインにしちゃっていいよ」。以前は、押したまま動かす時だけ描いた)。
  // 動かし始めた所が線の始まり。0.4秒止めるか、外へ出ると、その線は終わる。押す(クリック)は、今まで通りタップとして働く
  let hov = false, hovT = 0, hovId = -1, hovX = 0, hovY = 0;
  const hovEnd = () => {
    if (!hov) return;
    hov = false;
    if (drawing) { drawing = false; stroke = false; idle = 0.9; }
    tpl?.up(hovId, { x: hovX, y: hovY - tplTop, t: performance.now() });
  };
  // 押した瞬間(タップ・クリック。2026-11-28 本人「歪むだけなの残念。クリックやタップも使ってもっと動かせそう」):
  // 押した所と時刻を4つまで覚え、芽の衝撃の輪・植物(しなり・綿毛)・銀河の光が使う。クラドニの間は「板を叩く」: 押した所で次の鳴り方が決まり、砂が跳ねる
  const shk = new Float32Array(16);
  // 2026-12-07(本人「押す動作はプラスアルファ。ずっと動かしっぱなしが前提」): 植物の間、指(マウス)を動かし続けると綿毛が飛ぶ。飛んで生え戻る(6秒)ごとに、また飛ぶ
  const lpTr: number[][] = [], lpBuf = new Float32Array(24); let lpLastT = -9;
  let flyX = 0, flyY = 0, flyT = -99, flyAcc = 0, flyPX = 0, flyPY = 0;
  let shkI = 0, chlHopT = -9, chlHopA = 0, chlSeed = 0, chlHold = 0, chlStepAt = 0;
  const tapFx = (x: number, y: number) => {
    const o = (shkI++ % 4) * 4;
    shk[o] = x; shk[o + 1] = y; shk[o + 2] = now; shk[o + 3] = 1;
    const dl = devLoop(devT)[0];
    if (dl >= 9.5 && dl < 17.5) {
      const n = 1 + Math.min(4, Math.floor((x / Math.max(1, vw)) * 5)); // 横の位置で n、縦の位置で m(右・下ほど 細かい模様)
      const m = Math.min(8, n + 1 + Math.min(4, Math.floor((y / Math.max(1, vh)) * 5)));
      chlTo([n, m, chlB[2] > 0 ? -1 : 1]);
      chlHopT = now; chlHopA = 1; chlSeed = (chlSeed + 1) % 997; chlAt = now; chlStepAt = now;
    }
  };
  function onDown(e: PointerEvent) {
    hovEnd(); // マウスで描いている途中に押したら、線を終えて、ふつうの押す操作へ
    if (isUI(e.target) || (e.pointerType === 'mouse' && e.button !== 0)) return;
    if (three && e.pointerType === 'touch' && (e.clientX < 20 || e.clientX > window.innerWidth - 20)) return; // 画面の左右の端(戻る操作)は描かない
    if (e.pointerType === 'touch' && inNav(e.clientY)) return; // 下端の帯は送り(描かない)
    if (panelOpen) { setPanel(false); return; }
    const r = root.getBoundingClientRect();
    ptX = penX = e.clientX - r.left;
    ptY = penY = e.clientY - r.top;
    lastPX = ptX; lastPY = ptY; // 押した瞬間に指が「飛んだ」分を、速さに数えない(以前は、押すたびにクラドニの紙が勢いよく回った)
    if (openOn) {
      // ひらいている作品を押すと、作品のページへ。外を押すと、閉じる。
      const b = openBox();
      if (ptX >= b.x && ptX <= b.x + b.w && ptY >= b.y && ptY <= b.y + b.h) label.click();
      else setOpen(-1);
      e.preventDefault();
      return;
    }
    downX = ptX;
    downY = ptY;
    downT = now;
    strayed = 0;
    drawing = true;
    auto = false;
    over = 1;
    // 入れ替えた並びでは、指が動いてから描きはじめる(押しただけでは、跡を使わない)。
    if (sharp) {
      stroke = false;
      waitMove = true;
    } else if (devCanDraw()) begin(penX, penY);
    if (devOn) tapFx(ptX, ptY);
    if (devOn) sfx.tap(sndKind(devLoop(devT)[0]), ptX / Math.max(1, vw), chlB, ptY / Math.max(1, vh)); // 展開の間: その場面の物を叩く・弾く音(紙・板・焼けた紙・毛 … クライン)
    else sfx.pluck(K / SEG);
    try {
      root.setPointerCapture(e.pointerId);
    } catch {}
    e.preventDefault();
    tpl?.down(e.pointerId, tplPt(e, r)); // 字の層(?type=p1〜p9): 同じ指が、字にも作用する
  }
  function onMove(e: PointerEvent) {
    const r = root.getBoundingClientRect();
    ptX = e.clientX - r.left;
    ptY = e.clientY - r.top;
    if (e.pointerType === 'mouse' && e.buttons === 0) {
      if (!drawing && !hov && !isUI(e.target) && !panelOpen && !openOn) {
        hov = true; hovId = e.pointerId;
        penX = ptX; penY = ptY; lastPX = ptX; lastPY = ptY;
        downX = ptX; downY = ptY; downT = now; strayed = 9; // 9: 押しただけ(タップ・長押し)とは数えない
        drawing = true; auto = false; over = 1; waitMove = false;
        if (devCanDraw()) begin(penX, penY);
        tpl?.down(e.pointerId, tplPt(e, r));
      }
      if (hov) { hovT = now; hovX = ptX; hovY = ptY; }
    }
    if (tpl) { const cl = (e.getCoalescedEvents && e.getCoalescedEvents()) || []; tpl.move(e.pointerId, (cl.length ? cl : [e]).map((q) => tplPt(q, r))); }
    if (e.pointerType === 'mouse') over = 1;
    ptrMouse = e.pointerType === 'mouse';
    if (drawing) strayed = Math.max(strayed, Math.hypot(ptX - downX, ptY - downY));
    if (drawing && waitMove && strayed >= 8) {
      waitMove = false;
      if (devCanDraw()) begin(downX, downY);
    }
  }
  function onUp(e?: PointerEvent) {
    if (tpl && e) tpl.up(e.pointerId, tplPt(e, root.getBoundingClientRect()));
    if (!drawing) return;
    drawing = false;
    // 機材の場面: 押してすぐ離した(タップ)なら、次の機材へ(長押しは分解図、なぞるは回す。押した瞬間に替えると、長押しでも替わってしまう)
    if (devOn && e?.type === 'pointerup' && strayed < 8 && now - downT < 0.35) { const dl = devLoop(devT)[0]; if (dl >= 34.5 && dl < 39.6 && !GEAR_LP) carGo(ptX, ptY); if (dl >= 43.0 && dl < 54.0) cutBT += Math.PI / 2; if (!GASK_OLD && !GASK_PREV && dl >= 72 && dl < 83.6) gkTapS = [ptX, ptY, gkD, now]; if (KLEIN_PAT && dl >= 84 && dl < 99.5) { kpTapX = ptX / Math.max(1, vw); kpTapY = ptY / Math.max(1, vh); kpFlip = 1 - kpFlip; } } // 4次元の輪: タップで、切る向きが 90度 跳ぶ
    if (e3Tap && devOn && e?.type === 'pointerup' && strayed < 8 && now - downT < 0.35) { const dl = devLoop(devT)[0]; if (dl >= 72 && dl < 84) e3Tap(ptX, ptY); } // 網の別の版(?end=3d): タップで、指の下の窓をくぐって 隣の部屋へ
    stroke = false;
    idle = 0.9;
    // 描かずに押しただけなら、そこの作品をひらく。
    if (sharp && strayed < 8 && now - downT < 0.45 && !(three && (sFrom >= 31 || sTo >= 31))) { // 立体が出ている間は、見えていない帯の作品を ひらかない
      const w = workAt(downX, downY);
      if (w >= 0) setOpen(w);
    }
  }
  function onLeave(e: PointerEvent) {
    if (e.pointerType === 'mouse') hovEnd();
    if (e.pointerType === 'mouse' && !drawing) over = 0;
  }
  root.addEventListener('pointerdown', onDown);
  root.addEventListener('pointermove', onMove);
  root.addEventListener('pointerup', onUp);
  root.addEventListener('pointercancel', onUp);
  root.addEventListener('pointerleave', onLeave);

  // ---------- LP(トップの立体の版だけ): ページを縦に送ると、いまの絵の粒が、下の情報の面の枠線に組み直る。
  // 送りはブラウザのふつうの送りのまま(慣性も奪わない)。送る指の跡は、線として描く(スクロールしようとした指を最初の一筆に)。
  // 送りきったら絵を止め(電池と熱)、上へ戻すと、枠がほどけて同じ秒から続く。
  const lpSec = three ? document.querySelector<HTMLElement>('[data-lp]') : null;
  const lpGap = lpSec ? document.querySelector<HTMLElement>('[data-lp-gap]') : null;
  let lpZ = 1, lpNs = 0, lpP = -1, lpOff = 0, lpCovered = false, lpIn = false;
  // 2026-11-29 本人「中途半端に下にやると枠と混ざっちゃうの微妙。どうにか操作分ける方法ないか」:
  // 粒の進みを、送りの位置から切り離した。少し下へ送ると(送りの間の 16%)、自動で情報の面まで進み、粒は 0.85秒で枠に組み上がる。
  // 上へ戻すと(送りの間の 84% より上)、自動でヒーローへ戻る。途中で止まった状態は残らない。進む間は、描くのを止める。
  // 送るのはブラウザのなめらかな送り(iPhone の慣性の送りと取り合わない)。送っている間(着くまで、または 1.4秒)は、行き先を決め直さない
  let lpMode = -1, lpHome = -1, lpA = 0, lpTouch = false, lpPend = -1, lpSy = -1, lpSyT = 0; // lpHome: 最後に着いた所(0 = ヒーロー、1 = 情報の面)
  let lpLock: { to: number; until: number } | null = null;
  const lpGo = (to: number) => {
    lpLock = { to, until: performance.now() + 1600 }; // 送り終わるまで(指が触れている間も)、行き先を決め直さない
    if (lpTouch) { lpPend = to; return; } // 指が触れている間は、離してから送る(指と取り合わない)
    const sy0 = window.scrollY;
    if ((to > 0 && sy0 >= to - 1) || (to === 0 && sy0 <= 1)) return; // もう着いている(強く払って、情報の面の先まで進んだときは、戻さない)
    const ln = (window as any).__lenis;
    if (ln) ln.scrollTo(to, { duration: 0.8 }); // ふつうのページの なめらかな送り(Lenis)が動いているときは、それで送る(取り合わない)
    else window.scrollTo({ top: to, behavior: 'smooth' });
  };
  const lpLayout = () => {
    if (!lpSec || !lpGap) return;
    lpZ = Math.max(1, lpGap.offsetHeight);
    const sy = window.scrollY;
    const segs: number[][] = [];
    for (const c of lpSec.querySelectorAll<HTMLElement>('[data-frame]')) {
      if (!c.offsetWidth || !c.offsetHeight) continue;
      const r = c.getBoundingClientRect();
      const top = r.top + sy - lpZ; // 送りきった時の、画面の上からの位置
      if (top > vh) continue;
      const L = r.left - 0.5, R = r.right + 0.5, T = top - 0.5, Bt = top + r.height + 0.5, B = Math.min(Bt, vh + 4);
      segs.push([L, T, R, T], [R, T, R, B], [L, B, L, T]);
      if (Bt <= vh + 4) segs.push([R, Bt, L, Bt]);
    }
    lpNs = Math.min(segs.length, (FR_W * FR_H) / 2);
    const lens = segs.slice(0, lpNs).map(([a, b, c, d]) => Math.max(1, Math.hypot(c - a, d - b)));
    const sum = lens.reduce((a, b) => a + b, 0) || 1;
    let start = 0;
    const NP = TILES - 4096; // 紙の升目(最後の 4096 枚)は線にしない
    for (let i = 0; i < lpNs; i++) {
      const cnt = i === lpNs - 1 ? NP - start : Math.floor((NP * lens[i]) / sum);
      frBuf.set(segs[i], i * 8);
      frBuf[i * 8 + 4] = start; frBuf[i * 8 + 5] = Math.max(1, cnt); frBuf[i * 8 + 6] = 0; frBuf[i * 8 + 7] = 0;
      start += cnt;
    }
    gl!.activeTexture(gl!.TEXTURE16); gl!.bindTexture(gl!.TEXTURE_2D, frmTex);
    gl!.texSubImage2D(gl!.TEXTURE_2D, 0, 0, 0, FR_W, FR_H, gl!.RGBA, gl!.FLOAT, frBuf);
    gl!.activeTexture(gl!.TEXTURE0);
    lpP = -1; // 次のコマで、進みを入れ直す
  };
  // 指: 縦に送る指は、ブラウザが送りを始めると pointercancel になる。その先は touchmove で跡を拾い続ける。
  let tId = -1;
  const onTS = (e: TouchEvent) => {
    const t = e.changedTouches[0];
    if (t && navId < 0 && inNav(t.clientY)) { navId = t.identifier; navOn = true; navY0 = navLY = navPY = t.clientY; navLT = navPT = e.timeStamp; navS0 = window.scrollY; lpLock = null; lpPend = -1; return; } // 下端の帯: 送り(描かない)
    if (!t || isUI(e.target) || t.clientX < 20 || t.clientX > window.innerWidth - 20) return; // 画面の左右の端(戻る操作)は描かない
    tId = t.identifier;
  };
  const onTM = (e: TouchEvent) => {
    if (navId >= 0) {
      for (const x of Array.from(e.touches)) if (x.identifier === navId) { navPY = navLY; navPT = navLT; navLY = x.clientY; navLT = e.timeStamp; window.scrollTo(0, Math.max(0, Math.min(lpZ, navS0 + (navY0 - x.clientY)))); }
      return;
    }
    if (tId < 0) return;
    let t: Touch | null = null;
    for (const x of Array.from(e.touches)) if (x.identifier === tId) t = x;
    if (!t) return;
    if (lpMode === 1) return; // 情報の面へ進む間は、描かない
    const r = root.getBoundingClientRect();
    ptX = t.clientX - r.left;
    ptY = t.clientY - r.top;
    if (!drawing) {
      drawing = true; auto = false; over = 1; waitMove = false; stroke = false;
      penX = ptX; penY = ptY; downX = ptX; downY = ptY; downT = now; strayed = 9; lastPX = ptX; lastPY = ptY;
    }
  };
  const onTE = (e: TouchEvent) => {
    if (navId >= 0) {
      for (const x of Array.from(e.changedTouches)) if (x.identifier === navId) {
        navId = -1; navOn = false;
        const vy = (x.clientY - navPY) / Math.max(1, e.timeStamp - navPT); // 離す直前の速さ(px/ms)
        const go = window.scrollY > lpZ * 0.2 || (vy < -0.5 && window.scrollY > lpZ * 0.08); // 2割を越えたか、ある程度 引いて上へ払った(わずかな動きでは送らない)
        lpMode = go ? 1 : 0; lpGo(go ? lpZ : 0);
      }
      return;
    }
    if (tId < 0) return;
    for (const x of Array.from(e.changedTouches)) if (x.identifier === tId) { tId = -1; onUp(); }
  };
  // 2026-11-29(3つの AI の監査がそろって「上へ素早く払う」は不可。潜る指と取り合い、速さの境目は見えない): 送りは、指を置いた場所で分ける。
  // 画面の下端の帯(下 8%、56px 以上)に置いた指だけが送り: ページが指について上がり(粒も枠へ組み上がっていく)、離した所で決まる(2割を越えたか、上へ払ったら情報の面へ。
  // 足りなければ戻る)。帯の外に置いた指は、どの向きに動かしても描く・潜るだけ。印も矢印も置かない。以前の「素早く払う」は ?nav=flick
  const NAV_FLICK = new URLSearchParams(location.search).get('nav') === 'flick';
  const navZone = () => Math.max(56, window.innerHeight * 0.08);
  let navId = -1, navY0 = 0, navS0 = 0, navOn = false, navLY = 0, navLT = 0, navPY = 0, navPT = 0;
  const inNav = (y: number) => !NAV_FLICK && lpSec !== null && lpMode === 0 && y > window.innerHeight - navZone();
  // 2026-11-29 本人「まだ下にやると works に意図せず移ってしまう」: ヒーローの上では、指はページを送らない(touch-action: none。描くだけ)。
  // 情報の面へ進むのは、上へ素早く払ったときだけ(縦に 90px 以上・横の 2.2倍以上・0.32秒以内、または 離す直前の速さが 0.8px/ms 以上)。ゆっくりの線は、どの向きでも描くだけ
  let flX = 0, flY = 0, flT = 0, flId = -1, flLX = 0, flLY = 0, flLT = 0, flPX = 0, flPY = 0, flPT = 0;
  // 時刻は、出来事の起きた時刻(e.timeStamp)で測る(描画が重くて、処理が遅れても、払った速さを取り違えない)
  const onFS = (e: TouchEvent) => { const q = e.changedTouches[0]; if (!q || flId >= 0) return; flId = q.identifier; flX = flLX = flPX = q.clientX; flY = flLY = flPY = q.clientY; flT = flLT = flPT = e.timeStamp; };
  const onFM = (e: TouchEvent) => { for (const q of Array.from(e.touches)) if (q.identifier === flId) { flPX = flLX; flPY = flLY; flPT = flLT; flLX = q.clientX; flLY = q.clientY; flLT = e.timeStamp; } };
  const onFE = (e: TouchEvent) => {
    for (const q of Array.from(e.changedTouches)) {
      if (q.identifier !== flId) continue;
      flId = -1;
      const tn = e.timeStamp, dx = q.clientX - flX, dy = q.clientY - flY, dur = tn - flT;
      const vy = (q.clientY - flPY) / Math.max(1, tn - flPT); // 離す直前の縦の速さ(px/ms)
      if (NAV_FLICK && lpMode === 0 && dy < -90 && Math.abs(dy) > 2.2 * Math.abs(dx) && (dur < 320 || vy < -0.8)) { lpMode = 1; if (drawing) onUp(); lpGo(lpZ); }
    }
  };
  // 指が画面のどこかに触れている間(情報の面の上でも)は、自動の送りをしない。指で つかんだら、自動の送りは止める
  const onWTS = () => { lpTouch = true; lpLock = null; };
  const onWTE = (e: TouchEvent) => { if (e.touches.length === 0) lpTouch = false; }; // 離したあと、慣性の送りが止まってから送る(下の 毎コマ)
  if (lpSec) {
    window.addEventListener('touchstart', onWTS, { passive: true });
    window.addEventListener('touchend', onWTE, { passive: true });
    window.addEventListener('touchcancel', onWTE, { passive: true });
    root.addEventListener('touchstart', onTS, { passive: true });
    root.addEventListener('touchstart', onFS, { passive: true });
    root.addEventListener('touchmove', onFM, { passive: true });
    root.addEventListener('touchend', onFE, { passive: true });
    root.addEventListener('touchmove', onTM, { passive: true });
    root.addEventListener('touchend', onTE, { passive: true });
    root.addEventListener('touchcancel', onTE, { passive: true });
  }
  // 別のページから「戻る」で来たときに、離れた時の秒から続けるのは やめた: 最初の帯(線のもと)が描かれないまま途中から始まり、
  // 帯の場面のあとで秒が跳ぶうえ、結末で描き直す線が空になる。戻ったときは、送りの位置だけ元に戻る(ブラウザの決まり)。

  const onResize = () => { size(false); lpLayout(); };
  window.addEventListener('resize', onResize);
  const onLoadLP = () => lpLayout();
  if (lpSec) {
    window.addEventListener('load', onLoadLP);
    document.fonts?.ready.then(() => { if (!dead) lpLayout(); }).catch(() => {});
  }

  // ひとりでに描くペンの通り道(なめらかに、画面の中を さまよう)。
  const autoAt = (t: number) => [
    vw * (0.5 + 0.34 * Math.sin(0.9 * t + 1.0) + 0.1 * Math.sin(2.3 * t)),
    vh * (0.52 + 0.27 * Math.sin(1.3 * t) + 0.1 * Math.cos(3.1 * t + 0.5)),
  ];

  // ---------- 毎コマ
  let frozen = false; // 確認用: 曲を止める
  let raf = 0;
  let last = performance.now();
  const t0 = last;
  // ---- 計測(?perf=1 の時だけ。既定では 何も作らず、何も計算しない)。実機(iPhone)で、隅の数字を読むため。
  // 1行目: 1コマの間隔の平均と最悪(直近2秒)・22ms を超えたコマの割合・JS の時間 / 2行目: 場面と展開の秒・描く面の大きさ・画素比・画質の段 / 3行目: 開いてから最初の絵まで
  const perfHud = PERF ? (() => {
    const el = document.createElement('div');
    el.style.cssText = 'position:fixed;left:6px;top:calc(env(safe-area-inset-top,0px) + 58px);z-index:99999;pointer-events:none;font:10px/1.35 ui-monospace,Menlo,monospace;color:#fff;background:rgba(0,0,0,.62);padding:3px 5px;white-space:pre;border-radius:2px';
    document.body.appendChild(el);
    const iv: number[] = [], at: number[] = [], js: number[] = [];
    const SC: [number, string][] = [[2, '線'], [4.6, '林'], [9.5, 'しずく'], [17.5, '砂・クラドニ'], [19.6, '焼けた紙'], [27.5, '芽'], [34.5, '植物'], [42.8, '機材'], [56, '4次元の輪'], [62, '管'], [72, '銀河'], [84, '網'], [99.5, 'クライン'], [1e9, '線へ戻る']];
    let prev = 0, shown = 0, n = 0, first = '', stall = 0, stallAt = 0, lastTags = '';
    const stalls: string[] = [];
    return {
      el,
      frame(t: number, jsMs: number) {
        n++;
        if (n === 1) first = `mount ${perfT0.toFixed(0)}ms / build ${(perfT1 - perfT0).toFixed(0)} / 1st frame ${(performance.now() - perfT1).toFixed(0)}`;
        if (PERF_Q === '2') {
          let tags = ''; for (const k in perfCnt) { if (perfCnt[k]) tags += ` ${k}${perfCnt[k]}`; perfCnt[k] = 0; }
          if (perfNotes.length) { tags += ' [' + perfNotes.join(',') + ']'; perfNotes.length = 0; }
          if (prev && n > 3 && (t - prev > 120 || jsMs > 80)) { const d = devOn ? devLoop(devT)[0] : -1; stalls.push(`${d.toFixed(1)}s ${(t - prev).toFixed(0)}ms js${jsMs.toFixed(0)} |${lastTags}|${tags}`); if (stalls.length > 14) stalls.shift(); }
          lastTags = tags;
        }
        if (prev) { iv.push(t - prev); at.push(t); js.push(jsMs); if (t - prev > stall) { stall = t - prev; stallAt = t; } } // いちばん長く止まった所(最初の絵のシェーダーの準備、機材の読み込み など)
        prev = t;
        while (at.length && at[0] < t - 2000) { at.shift(); iv.shift(); js.shift(); }
        if (t - shown < 500 || !iv.length) return;
        shown = t;
        let sum = 0, mx = 0, over = 0, jsum = 0;
        for (let i = 0; i < iv.length; i++) { sum += iv[i]; if (iv[i] > mx) mx = iv[i]; if (iv[i] > 22) over++; jsum += js[i]; }
        const avg = sum / iv.length, dl = devOn ? devLoop(devT)[0] : -1;
        let sc = devOn ? '' : 'band';
        if (devOn) for (const [e, name] of SC) if (dl < e) { sc = name; break; }
        el.textContent = `${avg.toFixed(1)}ms avg  ${mx.toFixed(0)} max  ${(1000 / avg).toFixed(0)}fps  >22ms ${Math.round((over / iv.length) * 100)}%  js ${(jsum / iv.length).toFixed(1)}\n${sc} ${dl >= 0 ? dl.toFixed(1) + 's' : ''}  ${cv.width}x${cv.height} @${(cv.width / Math.max(1, vw)).toFixed(2)} (dpr ${(window.devicePixelRatio || 1).toFixed(2)})${Q_AUTO || qLv ? ` q${qLv}${qLock ? ' lock' : Q_AUTO ? ' auto' : ''}` : ''}${progFirst ? (vsFirstOn ? ' vs:first' : ' vs:full') : ''}\n${first} / longest ${stall.toFixed(0)}ms @${(stallAt / 1000).toFixed(1)}s`;
        if (PERF_Q === '2') { el.style.whiteSpace = 'pre-wrap'; el.style.maxWidth = '92vw'; el.textContent += '\n' + stalls.join('\n'); (window as unknown as Record<string, unknown>).__stalls = stalls; }
      },
    };
  })() : null;
  // ---- (試し ?seed=1)端子の百合 → 綿毛の球 を ヒーローに重ねる ----
  let seedApi: any = null, seedIn = false, seedQP: WebGLProgram | null = null, seedQU: any = null, seedVao: WebGLVertexArrayObject | null = null, seedSeen = 0;
  const seedInWin = () => SEED1 && devOn && devLoop(devT)[0] >= 27 && devLoop(devT)[0] < 39.5;
  const seedXY = (e: PointerEvent): [number, number] => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  if (SEED1) {
    root.addEventListener('pointerdown', (e) => { if (seedApi && seedInWin() && e.isPrimary) { const [x, y] = seedXY(e); seedApi.down(x, y); } });
    root.addEventListener('pointermove', (e) => { if (seedApi && seedInWin() && e.isPrimary) { const [x, y] = seedXY(e); seedApi.move(x, y); } });
    const upS = (e: PointerEvent) => { if (seedApi && e.pointerType !== 'mouse') seedApi.up(); };
    root.addEventListener('pointerup', upS); root.addEventListener('pointercancel', upS);
  }
  const seedSave = () => { const g = gl!;   // この GL の状態を 覚えておいて、描いたあとに戻す(ヒーローは 既定の頂点配列・決まった番のテクスチャに頼っている)
    const sv = { prog: g.getParameter(g.CURRENT_PROGRAM), vao: g.getParameter(g.VERTEX_ARRAY_BINDING), ab: g.getParameter(g.ARRAY_BUFFER_BINDING), fb: g.getParameter(g.DRAW_FRAMEBUFFER_BINDING), rfb: g.getParameter(g.READ_FRAMEBUFFER_BINDING), rb: g.getParameter(g.RENDERBUFFER_BINDING), vp: g.getParameter(g.VIEWPORT), at: g.getParameter(g.ACTIVE_TEXTURE),
      blend: g.isEnabled(g.BLEND), depth: g.isEnabled(g.DEPTH_TEST), pof: g.isEnabled(g.POLYGON_OFFSET_FILL), dm: g.getParameter(g.DEPTH_WRITEMASK), df: g.getParameter(g.DEPTH_FUNC), cc: g.getParameter(g.COLOR_CLEAR_VALUE),
      be: g.getParameter(g.BLEND_EQUATION_RGB), bs: g.getParameter(g.BLEND_SRC_RGB), bd: g.getParameter(g.BLEND_DST_RGB), bsa: g.getParameter(g.BLEND_SRC_ALPHA), bda: g.getParameter(g.BLEND_DST_ALPHA), fy: g.getParameter(g.UNPACK_FLIP_Y_WEBGL), pm: g.getParameter(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL), t0: null as any, t1: null as any };
    g.activeTexture(g.TEXTURE0); sv.t0 = g.getParameter(g.TEXTURE_BINDING_2D); g.activeTexture(g.TEXTURE1); sv.t1 = g.getParameter(g.TEXTURE_BINDING_2D); g.activeTexture(g.TEXTURE0);
    g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); return sv; };
  const seedRestore = (sv: any) => { const g = gl!;
    g.bindVertexArray(sv.vao); g.bindBuffer(g.ARRAY_BUFFER, sv.ab); g.useProgram(sv.prog);
    g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, sv.t1); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, sv.t0); g.activeTexture(sv.at);
    g.bindFramebuffer(g.DRAW_FRAMEBUFFER, sv.fb); g.bindFramebuffer(g.READ_FRAMEBUFFER, sv.rfb); g.bindRenderbuffer(g.RENDERBUFFER, sv.rb); g.viewport(sv.vp[0], sv.vp[1], sv.vp[2], sv.vp[3]);
    sv.blend ? g.enable(g.BLEND) : g.disable(g.BLEND); sv.depth ? g.enable(g.DEPTH_TEST) : g.disable(g.DEPTH_TEST); sv.pof ? g.enable(g.POLYGON_OFFSET_FILL) : g.disable(g.POLYGON_OFFSET_FILL);
    g.depthMask(sv.dm); g.depthFunc(sv.df); g.clearColor(sv.cc[0], sv.cc[1], sv.cc[2], sv.cc[3]); g.blendEquation(sv.be); g.blendFuncSeparate(sv.bs, sv.bd, sv.bsa, sv.bda);
    g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, sv.fy); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, sv.pm); };
  // 残像(?mb=3)の 速さの面へ、この場面の 動いている物の動きを足す。ヒーローの残像の式(仕上げの前の絵を 速さに沿って なぞる)が、粒と同じに この場面にも掛かる
  seedVelHook = (vw2: number, vh2: number, ex: number, Wd: number, lmaxCss: number) => {
    if (!seedApi || seedWNow <= 0 || SEED_TAIL) return;
    const g = gl!, sv = seedSave();
    g.disable(g.DEPTH_TEST); g.enable(g.BLEND); g.blendEquation(g.FUNC_ADD); g.blendFunc(g.ONE, g.ONE);
    seedApi.velocity(vw2, vh2, vw2 / Math.max(1, cv.clientWidth), ex * SEED_MB[0], SEED_MB[1], lmaxCss * SEED_MB[2], SEED_MB[3], SEED_MB[4] ?? 0); // ?seedmb=露光の倍率,広げる幅(CSS px),長さの上限の倍率,重み,芯だけ(1)か形ぜんぶ(0)
    seedRestore(sv);
  };
  const seedDraw = (w: number) => {
    seedWNow = w;
    if (w <= 0) { seedIn = false; return; }
    const g = gl!;
    const sv = seedSave(); g.activeTexture(g.TEXTURE0);
    if (!seedApi) {
      seedApi = mountSeedhead(cv, null, { gl: g, speed: 1.7, trail: 0, tail: SEED_TAIL, zoom: 1.3, loop: false });
      const mk = (ty: number, src: string) => { const o = g.createShader(ty)!; g.shaderSource(o, src); g.compileShader(o); return o; };
      seedQP = g.createProgram()!; g.attachShader(seedQP, mk(g.VERTEX_SHADER, `#version 300 es
out vec2 v; void main() { vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); v = p; gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`)); g.attachShader(seedQP, mk(g.FRAGMENT_SHADER, `#version 300 es
precision highp float; in vec2 v; uniform sampler2D uT; uniform float uK; out vec4 o; void main() { o = vec4(texture(uT, v).rgb * uK, 1.0); }`)); g.linkProgram(seedQP);
      seedQU = { uT: g.getUniformLocation(seedQP, 'uT'), uK: g.getUniformLocation(seedQP, 'uK') }; seedVao = g.createVertexArray();
    }
    if (!seedIn) { seedIn = true; seedApi.reset(SEED_T[3] ?? 2.2); seedSeen++; seedPrev = seedDlNow; }
    seedApi.setSize(cv.width, cv.height, cv.width / Math.max(1, cv.clientWidth));
    seedApi.setSpeed(seedDlNow < SEED_T[0] ? SEED_T[1] : SEED_T[2]); // 綿毛の球が開くまでは速く、飛ぶところは実時間に近く(?seedt=切り替えの秒,前の速さ,後の速さ,はじめに省く秒)
    seedApi.frame(Math.max(0, Math.min(0.25, seedDlNow - seedPrev))); seedPrev = seedDlNow; // ヒーローの時刻で進める(コマが落ちても 場面の進みは ずれない)
    // 仕上げの前の面へ 足す(明るいほうを取る)
    g.bindFramebuffer(g.FRAMEBUFFER, drawFbo); g.viewport(0, 0, cv.width, cv.height); g.disable(g.DEPTH_TEST); g.depthMask(false); g.enable(g.BLEND); g.blendEquation(g.MAX); g.blendFunc(g.ONE, g.ONE);
    g.useProgram(seedQP); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, seedApi.texture()); g.uniform1i(seedQU.uT, 0); g.uniform1f(seedQU.uK, w * SEED_K * (devLoop(devT)[0] >= 34.4 ? SEED_K2 : 1)); // 34.4秒から先(焼き付けの版)は 線が太って潰れるので 明るさを落とす(?seedk2=)
    g.bindVertexArray(seedVao); g.drawArrays(g.TRIANGLES, 0, 3);
    seedRestore(sv);
  };
  const tickR: (t: number) => void = perfHud ? (t) => { const a = performance.now(); tick(t); perfHud.frame(t, performance.now() - a); } : tick;
  let shDirty = false; // 影の地図に、前のコマの影が残っているか
  function tick(t: number) {
    raf = requestAnimationFrame(tickR);
    if (Q_AUTO && !qLock) qStep(t);
    const dt = Math.min(0.05, Math.max(0.001, (t - last) / 1000));
    gDt = dt;
    if (hov && now - hovT > 0.4) hovEnd();
    last = t;
    now = (t - t0) / 1000;
    // LP: 送りの進み。送りきったら絵を止める(上へ戻すと、同じ秒から続く)
    if (lpSec) {
      const sy = window.scrollY;
      if (Math.abs(sy - lpSy) > 0.5) { lpSy = sy; lpSyT = t; }
      if (lpPend >= 0 && !lpTouch && t - lpSyT > 120) { const to = lpPend; lpPend = -1; lpGo(to); } // 指を離して、慣性が止まってから(iPhone の慣性と取り合わない)
      if (lpLock && lpPend >= 0) lpLock.until = Math.max(lpLock.until, t + 400); // 送りを待っている間は、決め直さない
      if (lpLock && (Math.abs(sy - lpLock.to) < 2 || t > lpLock.until)) lpLock = null;
      if (lpHome < 0) { lpHome = sy > lpZ * 0.5 ? 1 : 0; lpMode = lpHome; lpA = lpMode; }
      if (sy <= 1) lpHome = 0; else if (sy >= lpZ - 1) lpHome = 1;
      if (!lpLock && !navOn) { // 行き先: ヒーローから少し下へ(16%)で情報の面へ、情報の面から少し上へ(16%)でヒーローへ。指を戻せば取り消せる(少しの遊び)
        const want = lpHome === 0 ? (sy > lpZ * (lpMode === 1 ? 0.12 : 0.16) ? 1 : 0) : (sy < lpZ * (lpMode === 0 ? 0.88 : 0.84) ? 0 : 1);
        if (want !== lpMode) { lpMode = want; if (want === 1 && drawing) onUp(); lpGo(want ? lpZ : 0); }
      }
      if (navOn) lpA = Math.min(1, Math.max(0, sy / lpZ)); // 下端の帯から引いている間は、粒も指について枠へ組み上がる
      else lpA = Math.min(1, Math.max(0, lpA + ((lpMode === 1 ? 1 : -1) * dt) / 0.85));
      const p = lpA * lpA * (3 - 2 * lpA);
      lpOff = Math.max(0, lpZ - sy);
      if (p !== lpP) {
        lpP = p;
        lpSec.style.setProperty('--lp', p.toFixed(4));
        const inn = p > 0.97;
        if (inn !== lpIn) { lpIn = inn; lpSec.classList.toggle('is-in', inn); }
        const sh = p > 0.2; // 音のボタンは、ヒーローの間だけ
        snd.style.opacity = sh ? '0' : '';
        snd.style.pointerEvents = sh ? 'none' : '';
      }
      const cov = sy >= lpZ - 0.5 && lpA >= 1; // 粒が枠に組み上がりきってから、絵を止める
      if (cov !== lpCovered) { lpCovered = cov; root.classList.toggle('lp-covered', cov); }
      if (lpCovered) return;
    }
    // 曲は時間でも進む(触らなくても動き続ける)。描くと、さらに速く進む。
    if (!panelOpen && !openOn && !frozen) {
      const n = Math.max(0, Math.floor(phase));
      seqAt(n + 1);
      phase += (dt / (BEAT * lenOf[n])) * (drawing && !three ? 0.6 : 1);
      hold4();
      onPhase();
    }
    // 展開の時刻は、帯から展開へ移りはじめた所(帯の区間の後半)から数える。それまでは帯を描いている(ひとりでに描くのも、ここまで)。
    if (devOn && (sFrom === 48 || (sTo === 48 && phase - Math.floor(phase) > HOLD)) && !frozen && !devHold && !panelOpen && !openOn) devT += dt * devSpeed(devLoop(devT)[0]) * (drawing && devLoop(devT)[0] >= 37.5 && devLoop(devT)[0] < 39.3 ? 0 : 1); // 指で機材を回す間は 展開を止める。止め始めを 35.5 → 37.5 秒へ(2026-12-07 本人「スワイプし続けると綿毛が飛んでいかない」= 綿毛が機材へ飛ぶ途中(34.5〜37.5)で 時計が止まり、空中で止まっていた)
    if (drawing) {
      const k = 1 - Math.exp(-dt / 0.03);
      penX += (ptX - penX) * k;
      penY += (ptY - penY) * k;
      // 展開の途中(3D・4D)では、指は描かない。粒を よけさせ、見る向きを変える。
      if (devCanDraw()) {
        if (!stroke && !waitMove) begin(penX, penY);
        lineTo(penX, penY);
      } else stroke = false;
    } else if (autoOn && !panelOpen && !openOn && (!devOn || devT <= 0)) {
      idle -= dt;
      if (idle <= 0) {
        if (!auto) {
          auto = true;
          [penX, penY] = autoAt(tau);
          begin(penX, penY);
        }
        const [ax, ay] = autoAt(tau);
        const [bx, by] = autoAt(tau + 0.01);
        tau += (430 * dt * 0.01) / Math.max(1, Math.hypot(bx - ax, by - ay));
        [penX, penY] = autoAt(tau);
        lineTo(penX, penY);
      }
    }
    // 指のある所(なければペン、それもなければ そのまま)。
    const held = drawing || auto;
    const fx = held ? penX : ptX;
    const fy = held ? penY : ptY;
    const fon = held ? 1 : over;
    if (fon) {
      const k = 1 - Math.exp(-dt / 0.22);
      lightX += (fx - lightX) * k;
      lightY += (fy - lightY) * k;
    }

    gl!.useProgram(prog);
    gl!.activeTexture(gl!.TEXTURE0);
    gl!.bindTexture(gl!.TEXTURE_2D, pathTex);
    if (sharp) bankPaper();
    gl!.texSubImage2D(gl!.TEXTURE_2D, 0, 0, 0, M, foldOn ? 5 : 3, gl!.RGBA, gl!.FLOAT, path);
    gl!.uniform1f(u.time, now);
    gl!.uniform1f(u.part, curPart);
    gl!.uniform1f(u.partT, now - partAt);
    // プロフィールの額: 開くとき・閉じるときの動き
    ovX += ((panelOpen ? 1 : 0) - ovX) * (1 - Math.exp(-dt / 0.28));
    if (Math.abs(ovX - (panelOpen ? 1 : 0)) < 0.002) ovX = panelOpen ? 1 : 0;
    const pv = Math.max(0, (ovX - 0.55) / 0.45, (frameW - 0.6) / 0.4);
    panel.style.opacity = String(pv);
    panel.classList.toggle('is-shown', pv > 0.5);
    // ひらいた作品: ひらくとき・閉じるときの動き。しばらく触られなければ、閉じる。
    if (openOn && now - openAt > 9) setOpen(-1);
    openX += ((openOn ? 1 : 0) - openX) * (1 - Math.exp(-dt / 0.2));
    if (Math.abs(openX - (openOn ? 1 : 0)) < 0.002) openX = openOn ? 1 : 0;
    const opOn = openX > 0.001;
    const showLb = openOn && openX > 0.8;
    if (sharp) {
      label.style.display = opOn ? 'block' : 'none';
      label.style.opacity = showLb ? '1' : '0';
      label.style.pointerEvents = showLb ? 'auto' : 'none';
    }
    gl!.uniform1f(u.openW, opOn ? openWk : -1);
    gl!.uniform1f(u.sharp, sharp ? 1 : 0);
    gl!.uniform1f(uo.s, Math.min((vw * 0.46) / objHalfW, (vh * 0.32) / objHalfH)); gl!.uniform1f(uo.cell, objCell); gl!.uniform4f(uo.wrap, wrap[0], wrap[1], wrap[2], wrap[3]); gl!.uniform1f(uo.nwk, nW); gl!.uniform1f(uo.deep, three ? 1 : 0);
    gl!.uniform1f(u.twLim, twLim);
    gl!.uniform1f(u.map, mapStrip ? 1 : 0);
    gl!.uniform1f(u.fold, foldOn && sharp ? 1 : 0);
    const ovOn = ovX > 0.001 || opOn;
    if (opOn) {
      ovFrom = openFrom;
      ovX = Math.max(ovX, 0);
    }
    gl!.uniform1f(u.phase, opOn ? HOLD + openX * (1 - HOLD) : ovX > 0.001 ? HOLD + ovX * (1 - HOLD) : phase);
    gl!.uniform1f(u.k, Math.max(1, K));
    gl!.uniform1f(u.focus, focus);
    gl!.uniform1f(u.focusAsp, asp[focus]);
    gl!.uniform1f(u.from, opOn ? openFrom : ovOn ? ovFrom : sFrom);
    gl!.uniform1f(u.to, opOn ? 27 : ovOn ? 28 : sTo);
    if (vsFirstOn) { // 軽量化: 最初の場面用の頂点シェーダーで描ける絵か(帯 0 と、展開 48 の 1.15秒まで)。描けなければ、ここで 全部入りへ入れ替える
      const vf = opOn ? openFrom : ovOn ? ovFrom : sFrom, vt = opOn ? 27 : ovOn ? 28 : sTo;
      vsStep((vf !== 0 && vf !== 48) || (vt !== 0 && vt !== 48) || (!VS_DEVM && (vf === 48 || vt === 48) && devLoop(devT)[0] >= 1.15) || vsQs.get('vs') === 'full');
    }
    gl!.uniform1f(u.sty, ovOn ? 1 : styAt(Math.max(0, Math.floor(phase))));
    gl!.uniform1f(u.sw, swAt);
    // 切り替わりの途中でなければ、「切り替わったあとの跡」は無い(すべて前の表現)。
    const nw4 = swN >= 0 ? K - swK : -1e6;
    gl!.uniform1f(u.nw, nw4);
    gl!.uniform1f(u.old, Math.max(1, Math.min(K, M) - Math.max(0, nw4)));
    gl!.uniform1f(u.ret, swN >= 0 ? Math.max(0, Math.min(1, (K - swK - RAMP) / RET)) : 0);
    gl!.uniform3f(u.pen, fx, fy, devOn && (sTo === 48 || sFrom === 48) ? (drawing ? 1 : ptrMouse ? over : 0) : fon);
    {
      const [dtl, dn] = devLoop(devT);
      gl!.uniform2f(u.dev, dtl, dn);
      bkT = devOn ? dtl : -1;
      // 慣らし(2026-12-06): はじめて ブラーで描く時の 準備(GPU が その描き方を用意する、約1秒の止まり)を、区間に入る前の 動きの少ない所(線・林の 1.35〜16秒)で 1コマだけ済ませる。区間が 1.3秒から始まる時は 不要
      // ?nav=1(2026-12-06 iPhone で 1.3秒で止まった): ブラー用の描き方の準備(大きなシェーダーの仕上げ。iPhone では数秒〜)を、最初のコマを出す前に まとめて済ませる。
      //   動いている最中に止まるより、出だしが少し遅れる方がよい。準備が終わるまで 最初の絵は出ない
      mbWarm = MB3 && !mbWarmed && devOn && (MB3P.pre && mbPar ? true : dtl > 1.35 && mb3Ready()); // (2026-12-07)待たずに聞けない端末(iPhone)は 最初の絵の前に 仕上げを待たない(読み込みが 遅すぎた)。仕上がった頃に ブラーが入る
      if (MB3) mb3Use(devOn && (mb3Env(dtl) > 0 || mbWarm)); // ?mb=3: 区間の中だけ MB4 入りのプログラムへ(外は 既定のプログラム)
      if (mbWarm && mb3In) mbWarmed = true;
      // 指の速さ
      const ddx = ptX - lastPX, ddy = ptY - lastPY; lastPX = ptX; lastPY = ptY;
      penVX = drawing ? ddx : 0; penVY = drawing ? ddy : 0;
      penV += (Math.min(1, Math.hypot(penVX, penVY) / (dt * 2400)) - penV) * (1 - Math.exp(-dt / 0.15));
      gl!.uniform1f(u.penV, penV);
      // なぞりの音(紙の間): 線はペンのこすれ、しずくは墨、クラドニは指が弓
      if (devOn) {
        const spd = Math.hypot(penVX, penVY) / Math.max(dt, 1e-3);
        sndV += (Math.min(1, spd / 1800) - sndV) * (1 - Math.exp(-dt / 0.045));
        sfx.rub(sndKind(dtl), drawing, sndV, ptX / Math.max(1, vw), spd > 1 ? penVY / Math.hypot(penVX, penVY) : 0, chlB, [carMorph ? 1 : 0, gkD, kFlowS, rot4[0], rot4[1], rot4[2], ptY / Math.max(1, vh)]); // 末尾の配列: 場面の状態(機材の入れ替わり・網の深さ・クラインの深さ・4次元の向き・指の縦)。ひとりでに起きる出来事の音に使う
      }
      // 字(?type=mix)の試し。**既定では出さない(TYP.chlW = 0。クラドニと芽は 字なし)**。2026-11-30 に 4通り作って見て、どれも外れた:
      //   式に 字からの距離の輪を混ぜる → 字が 輪に囲まれた丸い袋文字に / 砂の一部を字へ → 節の線が 字を まっすぐ横切るだけ(砂で書いた字)/
      //   節の線を 字画へ吸い寄せる → 線が ひび割れのように折れ、合格した図形が壊れた / 字画のそばだけ式を差し替える → 節の線が 字画の手前で切れるだけで、曲がって つながらない。
      //   芽は、毛の生えない黒い区画に 毛の切れ端で書いた落書きになった。記録: /home/claude/panel/out_type.md。確認用に window.__morph.typ.chlW = 1(と grOn = 1)で出せる。
      // クラドニの文は 10.6秒の鳴り方の替わり目に、砂が跳ねて入る(滑らせない)。そのあとは 鳴り方が替わっても 字は残り、芽の場面まで続く
      if (tfU) {
        tyWant = devOn && tyForm && tyFldKey && dtl >= 10.3 && dtl < 27.5 ? TYP.chlW : 0;
        if (TYP.chlW > 0 && tyForm && devOn && dtl >= 8.5 && dtl < 27.5 && tyFldKey !== `${vw},${vh}`) tyFldMake(vw, vh);
        if (!devOn || dtl < 9.5 || dtl >= 27.5) { tyWa = 0; tyWb = 0; }
        else if (tyWant > 0 && tyWb !== tyWant && dtl >= 10.6 && chlX >= 1 && !tuneOn) { chlI = (chlI + 1) % CHL.length; chlTo(CHL[chlI]); chlAt = now; }
        if (TYP.chlNow) { tyWa = tyWant; tyWb = tyWant; } // 確認用: 跳ねて入るのを待たずに、字を入れた絵を見る
        gl!.uniform4f(tfU.chl, tyWa, tyWb, Math.min(tyFldGap * TYP.chlReach, 11), tyFldMax);
        gl!.uniform4f(tfU.chl2, Math.min(tyFldGap * TYP.chlSuck, 4.5), TYP.chlWarp, TYP.chlFing, TYP.chlDot);
        gl!.uniform4f(tfU.gr, TYP.grLow, TYP.grLen * Math.max(vw, vh) * 1.3 / 1100, TYP.grOn, 0);
        if (TYP.chlHold && chlX >= 1) chlAt = now; // 確認用: 鳴り方を替えずに、落ち着いた絵を見る
      }
      // 紙の鳴り方
      if (devOn && dtl >= 9.5 && dtl < 17.0) {
        if (drawing) chlAt = now; // 触っている間は、鳴り方を変えない(指の輪が主役)
        else if (now - chlAt > (CHL_LONG ? 3.4 : 1.9) && chlX >= 1 && (CHL_LONG || dtl < 14.5)) {
          chlI = (chlI + 1) % CHL.length;
          chlTo(CHL[chlI]);
          chlAt = now;
        }
      }
      chlX = Math.min(1, chlX + dt / 1.7); // 2026-11-30: 0.9秒 → 1.7秒(粒ごとに時差をつけて跳ねさせるので、長くした)
      // 鳴る紙の向きは、画面にそろえる(本人 2026-11-28「斜め28°にこだわる必要はもう全くない」。以前は長辺から28°)。
      // 2026-11-28 本人「図形が中心を軸にぐるぐる回るだけは微妙」: なぞって紙を回すのをやめ、なぞる = 鳴り方の調律にした。
      // なぞった量だけ、模様が隣の(一段 細かい/粗い)模様へ連続して移り、砂が流れて集まり直す。離すと、いちばん近い模様へ落ち着く
      chlR = 0; chlW = 0;
      const tuning = devOn && drawing && strayed >= 8 && dtl >= 9.5 && dtl < 17.5;
      if (tuning) {
        if (!tuneOn) { tuneOn = true; const i = TUNE.findIndex((m) => m[0] === chlB[0] && m[1] === chlB[1]); tuneMu = i >= 0 ? i : Math.min(TUNE.length - 1, Math.max(0, TUNE.findIndex((m) => m[0] + m[1] >= chlB[0] + chlB[1]))); }
        tuneMu = Math.max(0, Math.min(TUNE.length - 1.001, tuneMu + (penVX - penVY * 0.5) / Math.max(120, vw * 0.16)));
        const i0 = Math.floor(tuneMu);
        chlA = TUNE[i0]; chlB = TUNE[Math.min(TUNE.length - 1, i0 + 1)]; chlX = tuneMu - i0; chlAt = now;
      } else if (tuneOn) {
        const tgt = Math.round(tuneMu);
        tuneMu += (tgt - tuneMu) * (1 - Math.exp(-dt / 0.16));
        if (Math.abs(tgt - tuneMu) < 0.01) { tuneOn = false; chlA = chlB = TUNE[tgt]; chlX = 1; chlAt = now; }
        else { const i0 = Math.min(TUNE.length - 2, Math.floor(tuneMu)); chlA = TUNE[i0]; chlB = TUNE[i0 + 1]; chlX = tuneMu - i0; }
      }
      gl!.uniform1f(u.chlR, chlR);
      gl!.uniform1f(u.grassOld, GRASS_OLD ? 1 : 0);
      gl!.uniform1f(u.joinOld, JOIN_OLD ? 1 : 0);
      gl!.uniform1f(u.joinPrev, JOIN_PREV ? 1 : 0);
      gl!.uniform1f(u.flat, FLAT ? 1 : 0);
      gl!.uniform4f(u.chl, chlA[0], chlA[1], chlB[0], chlB[1]);
      gl!.uniform3f(u.chl2, chlA[2], chlB[2], chlX); // 移り具合は、そのまま渡す(粒ごとの時差は、シェーダーでつける)
      // 叩いた跳ね(0.5秒の放物線)と、押し続けた強さ(鳴らし続ける: 砂が躍る)。押し続けると 1.2秒ごとに、一段 細かい鳴り方へ上がる
      const hT = now - chlHopT, hop = hT >= 0 && hT < 0.5 ? chlHopA * 4 * (hT / 0.5) * (1 - hT / 0.5) : 0;
      const ringing = devOn && drawing && strayed < 8 && dtl >= 9.5 && dtl < 17.5 && now - downT > 0.3;
      chlHold += ((ringing ? 1 : 0) - chlHold) * (1 - Math.exp(-dt / (ringing ? 0.6 : 0.3)));
      if (ringing && now - chlStepAt > 1.2 && chlX >= 1) {
        const sum = chlB[0] + chlB[1];
        const up = CHL.filter((m) => m[0] + m[1] > sum).sort((p, q) => p[0] + p[1] - (q[0] + q[1]))[0] ?? CHL[0];
        chlTo([up[0], up[1], chlB[2] > 0 ? -1 : 1]);
        chlHopT = now; chlHopA = 0.45; chlSeed = (chlSeed + 1) % 997; chlStepAt = now;
      }
      gl!.uniform4f(u.chlFx, hop, chlSeed, chlHold, 0);
      gl!.uniform4fv(u.shk, shk);
      {
        const flyOn = devOn && (drawing || hov) && dtl >= 27.5 && dtl < 36.0;
        const mv = Math.hypot(ptX - flyPX, ptY - flyPY); flyPX = ptX; flyPY = ptY;
        flyAcc = flyOn ? flyAcc * Math.exp(-dt / 0.6) + Math.min(mv, 120) : 0;
        const lastTap = Math.max(shk[2] * shk[3], shk[6] * shk[7], shk[10] * shk[11], shk[14] * shk[15]);
        if (flyOn && flyAcc > 0.18 * Math.min(vw, vh) && now - flyT > 6.0 && now - lastTap > 6.0) { flyT = now; flyX = ptX; flyY = ptY; flyAcc = 0; }
        gl!.uniform4f(u.fly, flyX, flyY, flyT, flyT > -9 ? 1 : 0);
      }
      // 4次元の回り(4次元の間と、花びらの間は、なぞると回る)
      const spin = devOn && drawing && ((dtl >= 39.6 && dtl < 60) || (dtl >= 84 && dtl < 99)); // 機材の場面(〜39.6)では、なぞると機材が回る
      if (spin) { rv4[0] += penVX * 0.02; rv4[1] += penVY * 0.02; }
      const base4 = [0.3, 0.19, 0.08];
      for (let i = 0; i < 3; i++) { rv4[i] += (base4[i] - rv4[i]) * (1 - Math.exp(-dt / 1.6)); rv4[i] = Math.max(-6, Math.min(6, rv4[i])); rot4[i] += rv4[i] * dt; }
      gl!.uniform3f(u.rot4, rot4[0], rot4[1], rot4[2]);
      // 線の束のつまみ
      const knob = devOn && drawing && dtl >= 60 && dtl < 72;
      if (knob && !knobWas) { const tb = Math.max(0, dtl - 60); bun[1] = Math.cos(tb * 0.31) * 1.1; bun[2] = 0.35 + 0.45 * Math.sin(tb * 0.23 + 0.8); }
      knobWas = knob;
      if (knob) {
        bunTwV += ((penVX * 0.012) / Math.max(dt, 1e-3) - bunTwV) * (1 - Math.exp(-dt / 0.06));
        bun[1] = Math.max(-1.4, Math.min(1.4, bun[1] - penVY * 0.006));
      } else bunTwV *= Math.exp(-dt / 0.9);
      bun[0] += bunTwV * dt;
      bun[3] += ((knob ? 1 : 0) - bun[3]) * (1 - Math.exp(-dt / (knob ? 0.2 : 1.2)));
      gl!.uniform4f(u.bun, bun[0], bun[1], bun[2], bun[3]);
      gl!.uniform4f(uGlyphN, glyphN[0], glyphN[1], glyphN[2], devOn ? glyphN[3] : 0);
      // 指の通った跡
      const tracking = drawing || (ptrMouse && over > 0);
      if (tracking && now - trLast >= 0.04) {
        const dts = trLast > 0 ? Math.max(0.016, now - trLast) : 0;
        const vx = dts > 0 ? (ptX - trPX) / dts : 0, vy = dts > 0 ? (ptY - trPY) / dts : 0;
        trX[trI * 4] = ptX; trX[trI * 4 + 1] = ptY;
        trX[trI * 4 + 2] = Math.max(-3000, Math.min(3000, vx)); trX[trI * 4 + 3] = Math.max(-3000, Math.min(3000, vy));
        trT[trI] = now; trI = (trI + 1) % TRN;
        trLast = now; trPX = ptX; trPY = ptY;
      }
      if (!tracking) trLast = 0;
      // 新しい順に並べて渡す(跡を線でつないで、なぞった所そのものを絵に残すため)
      for (let k = 0; k < TRN; k++) { const j = (trI - 1 - k + TRN * 2) % TRN; trA[k] = now - trT[j]; for (let c = 0; c < 4; c++) trO[k * 4 + c] = trX[j * 4 + c]; }
      gl!.uniform4fv(u.tr, trO);
      gl!.uniform1fv(u.trA, trA);
      // 風の場(芽と植物の間): ますごとの ばね。指(マウスは押さずに動かすだけでも)の速さが、近いますに力として入る
      const windOn = devOn && dtl >= 17.5 && dtl < 35;
      if (windOn || wdLive) {
        if (windOn) {
          const act = tracking, iv = 1 / Math.max(dt, 1e-3);
          const fvx = act ? Math.max(-3000, Math.min(3000, ddx * iv)) : 0, fvy = act ? Math.max(-3000, Math.min(3000, ddy * iv)) : 0;
          const K = 101, C = 3.4, G = 0.03, rr = Math.max(vw, vh) * 0.085, n = Math.min(4, Math.ceil(Math.min(dt, 0.05) / 0.009)), h = Math.min(dt, 0.05) / n;
          for (let j = 0; j < WGY; j++) for (let i = 0; i < WGX; i++) {
            const k = (j * WGX + i) * 2;
            let fx2 = 0, fy2 = 0;
            if (act) {
              const qx = ((i + 0.5) / WGX) * vw - ptX, qy = ((j + 0.5) / WGY) * vh - ptY, q = (qx * qx + qy * qy) / (2 * rr * rr);
              if (q < 9) { const w = Math.exp(-q) * G; fx2 = fvx * w; fy2 = fvy * w; }
            }
            for (let st = 0; st < n; st++) {
              wdV[k] += (-K * wdD[k] - C * wdV[k] + fx2) * h; wdV[k + 1] += (-K * wdD[k + 1] - C * wdV[k + 1] + fy2) * h;
              wdD[k] += wdV[k] * h; wdD[k + 1] += wdV[k + 1] * h;
            }
            wdBuf[k * 2] = wdD[k]; wdBuf[k * 2 + 1] = wdD[k + 1];
          }
        } else { wdD.fill(0); wdV.fill(0); wdBuf.fill(0); }
        wdLive = windOn;
        gl!.activeTexture(gl!.TEXTURE16); gl!.bindTexture(gl!.TEXTURE_2D, frmTex);
        gl!.texSubImage2D(gl!.TEXTURE_2D, 0, 0, 1, WGX * WGY, 1, gl!.RGBA, gl!.FLOAT, wdBuf);
        gl!.activeTexture(gl!.TEXTURE0);
      }
      if (tracking) { fingX = ptX; fingY = ptY; }
      fingOn += ((tracking ? 1 : 0) - fingOn) * (1 - Math.exp(-dt / (tracking ? 0.15 : 0.7)));
      gl!.uniform3f(u.fing, fingX, fingY, devOn ? fingOn : 0);
      // ?gear=lp: 細かくなる所 = 指(マウス)の今の位置と、通った跡(6点。古いほど弱い)。触っていない間は、機材のまわりを ひとりでに めぐる
      if (GEAR_LP) {
        const rad = 0.17 * Math.min(vw, vh);
        let px = ptX, py = ptY;
        if (!tracking && now - lpLastT > 1.2) { px = vw * 0.5 + rad * 1.1 * Math.cos(now * 0.6); py = vh * 0.5 + rad * 1.4 * Math.sin(now * 0.83); }
        if (tracking) lpLastT = now;
        const last = lpTr[lpTr.length - 1];
        if (!last || Math.hypot(px - last[0], py - last[1]) > rad * 0.35 || now - last[2] > 0.25) { lpTr.push([px, py, now]); if (lpTr.length > 6) lpTr.shift(); }
        else { last[0] = px; last[1] = py; last[2] = now; }
        for (let i = 0; i < 6; i++) { const q = lpTr[i]; if (q) lpBuf.set([q[0], q[1], Math.exp(-(now - q[2]) / 0.9), rad], i * 4); else lpBuf.set([0, 0, 0, rad], i * 4); }
        gl!.uniform4fv(u.lpF, lpBuf);
      }
      // 太陽: 触っている間は指の所。離すと、ゆっくり空をめぐる(芽と植物が向きを追い、影がまわる)
      {
        const sa = now * 0.19;
        const tx = tracking ? ptX : vw * (0.5 + 0.36 * Math.cos(sa)), ty = tracking ? ptY : vh * (0.58 + 0.22 * Math.sin(sa));
        if (sunX < 0) { sunX = tx; sunY = ty; }
        const sk = 1 - Math.exp(-dt / (tracking ? 0.1 : 1.6));
        sunX += (tx - sunX) * sk; sunY += (ty - sunY) * sk;
        gl!.uniform3f(u.sun, sunX, sunY, devOn ? fingOn : 0);
        if (!devOn || dtl < 34.4) { prX = sunX; prY = sunY; prT = now; } // 綿毛が飛ぶ瞬間に止まる
        gl!.uniform3f(u.print, prX, prY, prT);
        // 触っている間は、光の分散の中心が指へ移る(紙が倒れてから、機材が組み上がるまで)
        glareK += ((devOn && tracking && dtl >= 17.5 && dtl < 39.5 ? 1 : 0) - glareK) * (1 - Math.exp(-dt / 0.18));
      }
      // クライン群: 時刻で形の道のりをたどり、指で ta を曲げる(離すと、ゆっくり戻る)
      if (devOn && dtl >= 71) {
        let ta: Cx = KPATH[0][1], tb: Cx = KPATH[0][2];
        for (let i = 0; i < KPATH.length - 1; i++) {
          if (dtl >= KPATH[i][0] && dtl < KPATH[i + 1][0]) {
            let uu = (dtl - KPATH[i][0]) / (KPATH[i + 1][0] - KPATH[i][0]); uu = uu * uu * (3 - 2 * uu);
            ta = cA(KPATH[i][1], cK(uu, cS(KPATH[i + 1][1], KPATH[i][1])));
            tb = cA(KPATH[i][2], cK(uu, cS(KPATH[i + 1][2], KPATH[i][2])));
          }
        }
        if (dtl >= KPATH[KPATH.length - 1][0]) { ta = KPATH[KPATH.length - 1][1]; tb = KPATH[KPATH.length - 1][2]; }
        const bend = false && drawing && dtl >= 75 && dtl < 84; // 平面はアポロニウスの網(円の輪)になったので、群は曲げない
        if (bend) kOff = [Math.max(-0.35, Math.min(0.35, kOff[0] + penVX * 0.0028)), Math.max(-0.35, Math.min(0.35, kOff[1] - penVY * 0.0028))];
        else kOff = cK(Math.exp(-dt / 1.1), kOff);
        if (dtl < 86.5) ta = cA(ta, kOff);
        const gens = grandma(ta, tb);
        for (let g = 0; g < 4; g++) for (let e = 0; e < 4; e++) { kmArr[g * 8 + e * 2] = gens[g][e][0]; kmArr[g * 8 + e * 2 + 1] = gens[g][e][1]; }
        gl!.uniform4fv(u.km, kmArr);
        // 生成元 a の不動点と倍率(流れの形でだけ使う)
        const [A0, B0, C0, D0] = gens[0];
        const dq = cQ(cA(cM(cS(A0, D0), cS(A0, D0)), cK(4, cM(B0, C0))));
        const p1 = cD(cA(cS(A0, D0), dq), cK(2, C0)), p2 = cD(cS(cS(A0, D0), dq), cK(2, C0));
        const m1 = cD([1, 0], cM(cA(cM(C0, p1), D0), cA(cM(C0, p1), D0))), m2 = cD([1, 0], cM(cA(cM(C0, p2), D0), cA(cM(C0, p2), D0)));
        const at1 = Math.hypot(m1[0], m1[1]) < 1;
        const pp = at1 ? p1 : p2, qq = at1 ? p2 : p1, lm = at1 ? m1 : m2;
        gl!.uniform4f(u.kf, pp[0], pp[1], qq[0], qq[1]);
        // 流れ: 縦に払うと速さが変わる(上へ払うと速く潜り、下へ払うと逆に湧き出す)。2026-11-29: 潜る絵は、切った 84秒から潜りはじめ、深さは積み重ねる(0〜1 で回さない)
        const k0 = KLEIN_OLD ? 87 : 84, kv0 = KLEIN_OLD ? 0.16 : 0.32;
        if (dtl >= k0) {
          // 2026-11-29 本人「操作可能範囲がよくわからない」: 払うと速さだけが変わる(間接)のをやめ、指に合わせて潜る/戻るようにした(画面の高さ分なぞると 3倍)。離すと惰性で、いつもの速さへ
          const Lr = Math.max(0.02, -Math.log(Math.max(1e-6, Math.hypot(lm[0], lm[1]))));
          if (drawing && !KLEIN_OLD) { const v = Math.max(-6, Math.min(6, ((-penVY / Math.max(dt, 1e-3)) * (Math.log(3) / vh)) / Lr)); kFlowV += (v - kFlowV) * (1 - Math.exp(-dt / 0.05)); }
          else if (drawing) kFlowV = Math.max(-1.2, Math.min(1.6, kFlowV - penVY * 0.004));
          else kFlowV += (kv0 + (KLEIN_OLD ? 0.5 : 0.7) * Math.min(1, Math.max(0, (dtl - 95) / 3)) - kFlowV) * (1 - Math.exp(-dt / (KLEIN_OLD ? 1.5 : 1.2))); // 終わりの3秒は、吸い込まれる流れが速まる
          kFlowS += kFlowV * dt;
          if (KLEIN_OLD) { kFlowS %= 1; if (kFlowS < 0) kFlowS += 1; }
        } else { kFlowS = 0; kFlowV = kv0; }
        gl!.uniform3f(u.kl, Math.log(Math.max(1e-6, Math.hypot(lm[0], lm[1]))), Math.atan2(lm[1], lm[0]), kFlowS);
      }
      // アポロニウスの網(72〜87秒)。2026-11-28 から: 無限へ潜りつづける(縦に払うと、潜る速さが変わる。逆にも)。以前の流れ込む網は ?gask=old
      if (devOn && three && !GASK_OLD && dtl >= 71 && dtl < 88) {
        const base = GKLN_JS / 7.0; // 7秒で λ 倍(≈ 322倍)
        // 指で縦に なぞると、指に合わせて潜る/戻る(画面の高さ分なぞると 3倍)。離すと、その速さから ゆっくり いつもの速さへ(惰性)。
        // 以前は、払うと速さだけが変わった(どこを どう触ると何が起きるのか分かりにくい)
        if (drawing && dtl >= 75 && dtl < 84) { const v = Math.max(-3, Math.min(3, (-penVY / Math.max(dt, 1e-3)) * (Math.log(3) / vh))); gkSpd += (v - gkSpd) * (1 - Math.exp(-dt / 0.05)); }
        else gkSpd += (base - gkSpd) * (1 - Math.exp(-dt / 1.2));
        const ease = Math.min(1, Math.max(0, (dtl - 73.5) / 2.5)), gkE = ease * ease * (3 - 2 * ease); // 潜りはじめは ゆっくり(以前は 74秒で いきなり全速)
        if (dtl < 72) gkD = 0;
        gkD += (gkSpd * gkE * dt) / GKLN_JS;
        gkPh = gkD % 1; if (gkPh < 0) gkPh += 1;
        gl!.uniform4f(uGaskN, -1, gkD, gkPh, gkSpd * gkE);
        // 割れる円: 指・マウスを置いている間、下の円が 1秒に 1.5段ずつ 割れていく(3段まで)。離すと 0.35秒で閉じる。タップした円は 2段まで割れ、網と一緒に 手前へ流れてくる(4秒ほど)
        {
          const live = dtl >= 72 && dtl < 83.6 && !TYPE_MODE && !tyForm;
          if (live && fingOn > 0.5) gkCrk = Math.min(3, gkCrk + dt * 1.5); else gkCrk *= Math.exp(-dt / 0.35);
          let tl = 0, tx = -1e4, ty = -1e4;
          if (gkTapS && live) {
            const age = now - gkTapS[3], g = Math.exp(GKLN_JS * (gkD - gkTapS[2]));
            tx = vw / 2 + (gkTapS[0] - vw / 2) * g; ty = vh / 2 + (gkTapS[1] - vh / 2) * g;
            tl = Math.min(2.2, age * 5) * (1 - sstep(3, 4.2, age));
            if (age > 4.2 || age < 0) gkTapS = null;
          } else gkTapS = null;
          gl!.uniform4f(uGkFL, GASK_PREV ? -1 : live ? gkCrk : 0, GASK_PREV ? 0 : tl, tx, ty);
        }
        // 字(?type=mix): 穴1つに1字。出は 82.8秒から 字が縁へ戻り、円だけの網になってから切る
        if (tfU) {
          if (tyForm && TYP.gkOn) {
            const c01 = (x: number) => Math.min(1, Math.max(0, x)), e = c01((dtl - 82.8) / 1.1);
            gl!.uniform4f(tfU.i, TY_ROW0 * 1024, (TY_ROW0 + TY_T4ROWS) * 1024, 0, 0);
            gl!.uniform4f(tfU.gk, 1, tyForm.gk.nc, TYP.gkTm, Math.max(TYP.gkEdge, e * e * (3 - 2 * e)));
            gl!.uniform4f(tfU.gk2, TYP.gkEm, TYP.gkGiant, TYP.gkTilt, TYP.gkSwing);
          } else gl!.uniform4f(tfU.gk, 0, 1, 1, 1);
        }
        typeE = TYPE_A ? sstep(72.3, 73.8, dtl) * (1 - sstep(82.6, 83.8, dtl)) : 0; // 字の層(?type=1・2)の出入り
      } else if (devOn && three && dtl >= 71 && dtl < 88) {
        typeE = 0;
        if (dtl >= 75 && dtl < 84) {
          if (drawing) gkTauV = Math.max(-0.6, Math.min(0.9, gkTauV - penVY * 0.0025));
          else gkTauV += (0.1333 - gkTauV) * (1 - Math.exp(-dt / 1.5));
          gkTau = Math.max(-0.92, Math.min(0.92, gkTau + gkTauV * dt));
        } else if (dtl < 75) { gkTau = -0.6; gkTauV = 0.1333; }
        const tv = Math.min(84, Math.max(75, dtl)), key = `${tv.toFixed(4)},${gkTau.toFixed(5)},${vw},${vh}`;
        if (key !== gkKey) { gkKey = key; gkRes = gaskFrame(tv, TILES - 4096); }
        gl!.uniform4f(uGaskN, gkRes[0], gkRes[1], 0, 0);
      } else { gkKey = ''; gl!.uniform4f(uGaskN, 0, 0, 0, 0); typeE = 0; }
      if (e3Frame && devOn && dtl >= 71 && dtl < 84.5) e3Frame(dtl, dt, tracking); // 網の別の版(?end=3d)
      e3On = !!e3Frame && devOn && dtl >= 72 && dtl < 84;
      // 機材の立体: 周ごとに替える(最初はカメラ α7 IV)。組み上がる少し前に入れ替える
      if (devOn && objReady && lastDevT < 33 && dtl >= 33 && subs.length) {
        // 決まった順(α7 IV から)に1つずつ。次の立体がまだ届いていなければ、いまの立体のまま(届いた周から替わる)
        const want = GEAR_LP ? 100 : DEV_OBJ_ORDER[devObjN % DEV_OBJ_ORDER.length], sb = subs.find((x) => x.idx === want);
        if (sb) { carSet(sb); devObjN++; } else if (subs.length) carSet(subs.find((x) => x.idx === carA?.idx) ?? subs[0]);
        for (let i = 0; i < 3; i++) devObjLoad(DEV_OBJ_ORDER[(devObjN + i) % DEV_OBJ_ORDER.length]); // この周で移す分と、次の周の分を、いまのうちに読む
      }
      gl!.uniform1f(u.objOn, devOn && objReady ? 1 : 0);
      gl!.uniform1f(u.ring4, RING4 ? 1 : 0);
      gl!.uniform1f(u.kOld, KLEIN_OLD ? 1 : KLEIN_PAT ? 2 : 0);
      { // 管: 指・マウスの横の位置 = よりの位相(左右の端で ±半回り)、縦の位置 = よりの ゆるさ(上で ゆるみ、下で締まる)。離すと もとの縄へ戻る
        const on = !TUBE_OLD && devOn && dtl >= 54 && dtl < 61.6 ? fingOn : 0, kt = 1 - Math.exp(-dt / 0.18);
        tbTw += ((fingX / Math.max(1, vw) - 0.5) * 2 * Math.PI * on - tbTw) * kt; tbLo += ((0.5 - fingY / Math.max(1, vh)) * 0.95 * on - tbLo) * kt;
        if (devOn && Math.fround(lastDevT) < 54.0 && Math.fround(dtl) >= 54.0) tbU0 = tubeStart(lastDevT); // 輪 → 管の切り替わりのコマで、管が伸びはじめる所を決める(輪が最後に見えていた所の近く)。シェーダーは時刻を単精度で受け取るので、同じ丸めで比べる(54.0 の ごく手前のコマで、シェーダーだけ先に管へ切り替わることがある)
        gl!.uniform4f(uTubeFL, tbTw, Math.exp(tbLo), TUBE_OLD ? 1 : 0, tbU0);
      }
      { const port = vw < vh; gl!.uniform1f(uGalOldL, GAL_OLD ? 1 : 0); gl!.uniform4f(uGalVL, port ? GLP.rollP : GLP.rollL, port ? Math.min(vw, vh * 0.462) * 0.95 * GLP.kP : vw * GLP.kL, (port ? GLP.oxP : GLP.oxL) * vw, (port ? GLP.oyP : GLP.oyL) * vh); }
      // クライン(模様の版): 群の生成元 t = ta + i·tb と、渦の中心・寄り・帯の深さ。触らない間は 時刻だけで決まる(止めても同じ絵)。
      // 指・マウスがある間は、その位置が t(横 = ねじれ、縦 = 境への近さ。上ほど太く単純、下ほど込み入る)。タップ = 渦の中心が そこへ移り、帯の白黒が入れ替わる
      kpOn = KLEIN_PAT && devOn && dtl >= 84 && dtl < 99.5 ? 1 : 0;
      if (!kpOn) kpInit = 0;
      if (kpOn) {
        const tau = dtl - 84, port = vw < vh, dpv = cv.width / Math.max(1, vw);
        const sm = (x: number) => { const c = Math.min(1, Math.max(0, x)); return c * c * (3 - 2 * c); };
        let ki = 0; while (ki < KPK.length - 2 && dtl >= KPK[ki + 1][0]) ki++;
        const uu = sm((dtl - KPK[ki][0]) / (KPK[ki + 1][0] - KPK[ki][0]));
        const ltA = Math.log(KPK[ki][1]) + (Math.log(KPK[ki + 1][1]) - Math.log(KPK[ki][1])) * uu, ofA = KPK[ki][2] + (KPK[ki + 1][2] - KPK[ki][2]) * uu;
        const fu = Math.min(1, Math.max(0, fingX / Math.max(1, vw))), fv = Math.min(1, Math.max(0, fingY / Math.max(1, vh)));
        const ltF = Math.log(0.02) + (Math.log(0.13) - Math.log(0.02)) * fu, ofF = 0.09 + (0.018 + 0.0004 / Math.exp(ltF) - 0.09) * fv;
        const ltT = ltA + (ltF - ltA) * fingOn, ofT = ofA + (ofF - ofA) * fingOn;
        const ca = sm(tau / 15.5), cxA = port ? 0.33 + 0.31 * ca : 0.36 + 0.26 * ca, cyA = port ? 0.6 - 0.2 * ca : 0.56 - 0.12 * ca;
        const cxT = kpTapX >= 0 ? kpTapX : cxA, cyT = kpTapX >= 0 ? kpTapY : cyA;
        if (!kpInit) { kpInit = 1; kpLt = ltT; kpOff = ofT; kpCx = cxA; kpCy = cyA; kpTapX = -1; kpFlip = 0; }
        const kq = 1 - Math.exp(-dt / 0.12), kc = 1 - Math.exp(-dt / 0.3);
        kpLt += (ltT - kpLt) * kq; kpOff += (ofT - kpOff) * kq;
        kpCx += (cxT - kpCx) * kc; kpCy += (cyT - kpCy) * kc;
        const tb = KPP.tb > -8 ? KPP.tb : Math.exp(kpLt), ta = KPP.ta > -8 ? KPP.ta : Math.min(1.994, 2 - 0.52 * Math.pow(tb, 0.51) + kpOff);
        // a(z) = i·t + 1/z の不動点 z = (i·t ± √(4 − t²))/2 と、そこでの倍率 λ = −1/z²
        const T: Cx = [ta, tb], sq = cQ(cS([4, 0], cM(T, T))), iT: Cx = [-tb, ta];
        const z1 = cK(0.5, cA(iT, sq)), z2 = cK(0.5, cS(iT, sq));
        const m1 = cD([-1, 0], cM(z1, z1)), m2 = cD([-1, 0], cM(z2, z2));
        const at1 = Math.hypot(m1[0], m1[1]) < 1, pp = at1 ? z1 : z2, qq = at1 ? z2 : z1, lmK = at1 ? m1 : m2;
        const Lr = Math.min(-0.01, Math.log(Math.max(1e-6, Math.hypot(lmK[0], lmK[1])))), La = Math.atan2(lmK[1], lmK[0]);
        const zr = KPP.zr > -8 ? KPP.zr : -(KPP.zoom * tau + 0.35 * Math.pow(Math.max(0, tau - 12.5), 2)); // 終わりの3秒は、寄るのが速まる(渦の目へ吸い込まれる)
        const za = KPP.za > -8 ? KPP.za : KPP.rot * tau;
        // 2.6秒までは 円板だけ。そのあと 帯が 外から内へ 段々に現れる。終わり(97.4秒〜)は、帯が 渦の目から外へ 段々に黒へ戻り、円板は 縁の黒が太って 小さいものから消える
        // (はじめは 白で埋めて紙の白へつないだ。紙は 99.55秒から 黒 → 砂嵐 → 白 と現像されるので、白 → 黒 → 白 の明滅になった。黒で終える)
        const band = KPP.band > -90 ? KPP.band : tau < 2.6 ? -60 : tau < 13.6 ? Math.min(40, -9 + (tau - 2.6) * 12) : 27 - (tau - 13.6) * 26;
        const cap = KPP.cap > -90 ? KPP.cap : 15 + 40 * Math.max(0, tau - 13.6);
        const rim = KPP.rim * dpv * Math.exp(3.6 * Math.max(0, tau - 13.9));
        kpV.set([ta, tb, zr, za, (KPP.cx > -8 ? KPP.cx : kpCx) * vw * dpv, (1 - (KPP.cy > -8 ? KPP.cy : kpCy)) * vh * dpv, band, cap, pp[0], pp[1], qq[0], qq[1], Lr, La, rim, kpFlip, Math.min(vw, vh) * KPP.R0 * dpv, 1, 0, 0]);
        if (K4) {
          // 指: 模様の版と同じく、ねじれ(横)と境への近さ(縦)の 時刻の道のりからの ずれ を、形の揺れにする(離すと戻る)
          const dx = kpLt - ltA, dy = (kpOff - ofA) * 12, end = Math.min(1, Math.max(0, (tau - 13.9) / 1.3));
          const e = Math.exp(zr), port = vw < vh;
          let Co: number[], F: number[], L: number[];
          const u01 = sm(tau / 15.5);
          if (K4 === 1) {
            // B: 切る位置 w を 時刻でゆっくり動かす(形が割れ・つながる)。視点は少しずつ寄りながら 斜め上から ゆっくり回り込む
            const az = 0.6 + 0.12 * tau, el = 0.55 - 0.15 * u01, D = (port ? 3.1 : 2.7) * Math.pow(e, 0.3);
            Co = [D * Math.cos(el) * Math.cos(az), D * Math.cos(el) * Math.sin(az), D * Math.sin(el)];
            F = Co.map((x) => -x / D);
            k4V.set([K4P.wa + (K4P.wb - K4P.wa) * u01, 0, 0, end, -0.291 + 0.25 * dx, -0.399 + 0.25 * dy, 0.339, 0.437], 0);
          } else {
            // C: 構造の中を 抜けていく(視点と見る先が 別々の周期で巡る。y が上の式を z が上へ入れ替え)。寄る速さが速まると 進みも速まる
            const tt = 3 + tau * 0.55 - zr * 1.2;
            Co = [2.8 * Math.cos(0.1 + 0.33 * tt), 2.8 * Math.cos(0.5 + 0.35 * tt), 0.4 + 0.3 * Math.cos(0.37 * tt)];
            const ta3 = [1.9 * Math.cos(1.2 + 0.41 * tt), 1.9 * Math.cos(2.0 + 0.38 * tt), 0.4 + 0.1 * Math.cos(0.27 * tt)];
            F = [ta3[0] - Co[0], ta3[1] - Co[1], ta3[2] - Co[2]];
            const fl = Math.hypot(F[0], F[1], F[2]); F = F.map((x) => x / fl);
            k4V.set([K4P.s + 0.08 * dx + 0.06 * dy, 0, 0, end, 0, 0, 0, 0], 0);
          }
          const Rv0 = [F[1], -F[0], 0], rl = Math.hypot(Rv0[0], Rv0[1]) || 1, Rv = [Rv0[0] / rl, Rv0[1] / rl, 0];
          const Uv = [Rv[1] * F[2] - Rv[2] * F[1], Rv[2] * F[0] - Rv[0] * F[2], Rv[0] * F[1] - Rv[1] * F[0]];
          L = [0, 1, 2].map((i) => K4 === 1 ? -0.75 * Rv[i] + 0.35 * Uv[i] - 0.3 * F[i] : -0.8 * Rv[i] + 0.45 * Uv[i] - 0.4 * F[i]); const ll = Math.hypot(L[0], L[1], L[2]); // C は 視点の側から(閉じた空間なので、横からの光は ほぼ全部 影になる)
          k4V.set([...Co, ...F, ...Rv, ...Uv, L[0] / ll, L[1] / ll, L[2] / ll, vh * dpv * (K4 === 1 ? 1.0 : 0.55), Math.floor(dtl * 24), kpV[4], kpV[5]], 8);
          k4R.fill(0);
          if (KQM > 0) {
            // &qm: 視点は 前の版の道のり(寄り・見下ろす角)のまま、回り込みだけを止める。動きは 形の側で作る
            const rt = kRt(dtl), M = KQM === 1 ? K5.m1 : KQM === 2 ? K5.m2 : K5.m3;
            const az = M.az + M.azv * rt, el = 0.55 - 0.15 * u01, D = (port ? 3.1 : 2.7) * Math.pow(e, 0.3);
            const C2 = [D * Math.cos(el) * Math.cos(az), D * Math.cos(el) * Math.sin(az), D * Math.sin(el)], F2 = C2.map((x) => -x / D);
            const R0 = [F2[1], -F2[0], 0], r0 = Math.hypot(R0[0], R0[1]) || 1, R2 = [R0[0] / r0, R0[1] / r0, 0];
            const U2 = [R2[1] * F2[2] - R2[2] * F2[1], R2[2] * F2[0] - R2[0] * F2[2], R2[0] * F2[1] - R2[1] * F2[0]];
            const L2 = [0, 1, 2].map((i) => -0.75 * R2[i] + 0.35 * U2[i] - 0.3 * F2[i]), l2 = Math.hypot(L2[0], L2[1], L2[2]);
            k4V.set([...C2, ...F2, ...R2, ...U2, L2[0] / l2, L2[1] / l2, L2[2] / l2], 8);
            if (KQM === 1) {
              const P = K5.m1; k4R.set([6, P.av[0] * rt, P.av[1] * rt, P.av[2] * rt, k4V[0], 0, 0, 0]);
            } else if (KQM === 2) {
              const P = K5.m2; k4V[0] = P.wa + P.wv * rt;
              k4R.set([7, P.sv * rt, 0, 0, ...[0, 1, 2].map((i) => P.c0[i] + P.cA[i] * Math.sin(P.cw[i] * rt + i * 1.7)), 1]);
            } else {
              const P = K5.m3; k4V[0] = P.wc;
              k4R.set([8, ...[0, 1, 2].map((i) => P.p0[i] + P.f[i] * rt), P.A, P.k, P.fs, 0]);
            }
          } else if (KQR) {
            // 案: 拍は 実際の秒 rt で刻む。拍子・刃(前の版に手がかりを1つ)/ 入れ子・板の流れ・分裂・C の組み上がり(視点は回さない)
            const rt = kRt(dtl), nv = (v: number[]) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return v.map((x) => x / l); };
            const cr = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
            let C0: number[] = [], T0: number[] = [], up = [0, 0, 1], LC: number[] = [], fk = 1;
            const rtE = kRt(99.5), wAt = (r: number) => K4P.wa + (K4P.wb - K4P.wa) * sm(Math.min(1, r / rtE));
            if (KQI === 4) {
              // 拍子: 前の版と同じ道のりの w を、拍ごとに 素早く進めて止める(視点・描き方は 前の版のまま)
              const P = K5.bt, k = Math.floor(rt / P.T), f = rt / P.T - k;
              k4V[0] = wAt((k + sm(f / P.e)) * P.T); k4R.set([4, 0, 0, 0, 0, 0, 0, 0]);
            } else if (KQI === 5) {
              // 刃: 1周期ごとに 前線が形を一方から通り抜け、通った側の w が 次の値になる
              const P = K5.bb, k = Math.floor(rt / P.T), f = rt / P.T - k, nn = Math.hypot(P.n[0], P.n[1], P.n[2]);
              k4R.set([5, -P.r + 2 * P.r * f, wAt(k * P.T), wAt((k + 1) * P.T), P.n[0] / nn, P.n[1] / nn, P.n[2] / nn, 0]);
            } else if (K4 === 1 && KQI === 1) {
              const P = K5.b1; C0 = P.Co; T0 = P.tg; up = P.up; LC = P.L; fk = P.fk;
              k4R.set([1, P.F0 + P.v * rt, P.D, P.th, P.x0, 2 * Math.abs(P.x0) / P.Ft, P.w + 0.3 * dx, P.tmax]);
            } else if (K4 === 1 && KQI === 2) {
              // 開いた段に合わせて、2つめの子の不動点(x* = c2 / (1 − r))へ 1段ずつ寄る
              const P = K5.b2, o = P.o0 + P.v * rt, z = Math.pow(0.36, Math.max(0, o - P.lag)), xs = [0.45 / 0.64, 0.2 / 0.64, 0.05 / 0.64];
              T0 = xs.map((x) => x * (1 - z)); C0 = T0.map((x, i) => x + P.D[i] * z); LC = P.L; fk = P.fk;
              k4R.set([2, o, 0, 0, P.DL * (1 + 0.35 * dx), P.th, P.tR, P.tmax]);
            } else if (K4 === 1) {
              const P = K5.b3; C0 = P.Co; T0 = P.tg; LC = P.L; fk = P.fk;
              k4R.set([3, Math.min(7, Math.max(0, (rt - P.t0) / P.T)), P.sh, 0, P.s, P.r * (1 + 0.15 * dx), P.str * (1 + 0.4 * dy), P.tmax]);
            } else {
              const P = K5.c1; LC = P.L; fk = P.fk;
              const F0 = nv(P.tg.map((x, i) => x - P.Co[i])); C0 = P.Co.map((x, i) => x + F0[i] * P.push * rt); T0 = P.tg;
              k4R.set([1, P.a + P.v * rt, P.f0, P.f1, 0, 0, 0, 0]);
            }
            if (KQI < 4) { // 拍子・刃は 前の版の視点のまま。ほかは 下の視点で置き換える
              const Fz = nv(T0.map((x, i) => x - C0[i])), Rz = nv(cr(Fz, up)), Uz = cr(Rz, Fz), Lz = nv([0, 1, 2].map((i) => LC[0] * Rz[i] + LC[1] * Uz[i] + LC[2] * Fz[i]));
              k4V.set([...C0, ...Fz, ...Rz, ...Uz, ...Lz, vh * dpv * fk, Math.floor(dtl * 24), vw * dpv * 0.5, vh * dpv * 0.5], 8);
            }
          }
        }
        if (K3D) {
          // 立体の試作: 視点は 渦の中心(地面の原点 = 吸い込む不動点)を斜め上から見下ろし、寄った分 e^zr だけ 原点へ近づく。
          // 回りは 時刻の道のりの群の λ に合わせる(|λ| 倍 寄ると arg λ 回る = 螺旋の変換そのもの。寄りきると同じ絵に戻る)。指で群が変わっても 回りは跳ばない
          const tbA = Math.exp(ltA), taA = Math.min(1.994, 2 - 0.52 * Math.pow(tbA, 0.51) + ofA);
          const TA: Cx = [taA, tbA], sqA = cQ(cS([4, 0], cM(TA, TA))), iTA: Cx = [-tbA, taA];
          const a1 = cK(0.5, cA(iTA, sqA)), a2 = cK(0.5, cS(iTA, sqA)), n1 = cD([-1, 0], cM(a1, a1)), n2 = cD([-1, 0], cM(a2, a2));
          const lmA = Math.hypot(n1[0], n1[1]) < 1 ? n1 : n2, LrA = Math.min(-0.01, Math.log(Math.hypot(lmA[0], lmA[1]))), LaA = Math.atan2(lmA[1], lmA[0]);
          const e = Math.exp(zr), az = 2.2 + (K3P.spiral ? (zr * LaA) / LrA : za), ce = Math.cos(K3P.el), se = Math.sin(K3P.el);
          const Co = [e * K3P.D * ce * Math.cos(az), e * K3P.D * ce * Math.sin(az), e * K3P.D * se];
          const F = [-ce * Math.cos(az), -ce * Math.sin(az), -se], Rv0 = [F[1], -F[0], 0], rl = Math.hypot(Rv0[0], Rv0[1]) || 1, Rv = [Rv0[0] / rl, Rv0[1] / rl, 0];
          const Uv = [Rv[1] * F[2] - Rv[2] * F[1], Rv[2] * F[0] - Rv[0] * F[2], Rv[0] * F[1] - Rv[1] * F[0]];
          const Fh = [-Math.cos(az), -Math.sin(az), 0], L = [0, 1, 2].map((i) => K3P.lx * Rv[i] + K3P.ly * Fh[i] + (i === 2 ? K3P.lz : 0)), ll = Math.hypot(L[0], L[1], L[2]);
          const rimEnd = 4 * Math.max(0, rim - KPP.rim * dpv); // 近いドームは 模様の版の円板より画面で大きいので、4倍の速さで縮める(99.2秒で 模様の版と同じく 黒)
          k3V.set([...Co, ...F, ...Rv, ...Uv, L[0] / ll, L[1] / ll, L[2] / ll, K3P.fk * vh * dpv, rimEnd, Math.floor(dtl * 24), 0, 0, 0, 0, 0, 0]);
        }
      }
      gl!.uniform1f(u.lab4, LAB4 ? 1 : 0);
      // 4次元の輪(切り口): 切る面の位置と向き。触らない間は ひとりでに進む。指・マウスがある間は、その位置が 切る位置(横)と傾き(縦)
      {
        const port = vw < vh;
        if (lastDevT < 43.0 && dtl >= 43.0) { cutPh = 0; cutBT = 0; cutB = 0; }
        const tl4 = Math.max(0, dtl - 43.0);
        if (dtl >= 43.0 && dtl < 54.0) cutPh += dt * RGP.spd * (1 - fingOn);
        const wAuto = RGP.wMax * Math.cos(cutPh), aAuto = 0.12 + RGP.tilt * tl4;
        const wF = (0.5 - fingX / Math.max(1, vw)) * 2.6, aF = 0.5 + (fingY / Math.max(1, vh) - 0.5) * 1.5;
        cutW = RGP.w > -8 ? RGP.w : wAuto + (wF - wAuto) * fingOn;
        cutA = RGP.a > -8 ? RGP.a : aAuto + (aF - aAuto) * fingOn;
        cutB += (cutBT - cutB) * (1 - Math.exp(-dt / 0.11));
        cutC = 0.05 * tl4;
        gl!.uniform1f(uRingOldL, RING_OLD ? 1 : 0);
        gl!.uniform4f(uCut4L, cutW, cutA, cutB, cutC);
        // つなぎ目: 入り(43.0〜43.6秒)は 7割の大きさから寄る。出(53.2〜54.0秒)は、次の管が生えはじめる所(exP・exL。画面に対する位置)へ 小さく遠ざかる(以前は 画面いっぱいの輪から、離れた所の小さな結び目へ切れた)
        const sm = (x: number) => { const c = Math.min(1, Math.max(0, x)); return c * c * (3 - 2 * c); };
        const eIn = 1 - sm((dtl - 43.0) / 0.6), eOut = sm((dtl - 53.2) / 0.8), ex = port ? RGP.exP : RGP.exL;
        gl!.uniform4f(uCut4VL, Math.min(vw, vh) * (port ? RGP.kP : RGP.kL) * (1 - RGP.inK * eIn * eIn) * (1 - (1 - RGP.exK) * eOut), port ? RGP.pitchP : RGP.pitchL, port ? RGP.rollP : RGP.rollL, RGP.yaw);
        gl!.uniform4f(uCut4OL, ((port ? RGP.oxP : RGP.oxL) + (ex[0] - 0.5) * eOut) * vw, ((port ? RGP.oyP : RGP.oyL) + (ex[1] - 0.5) * eOut) * vh, 0, 0);
        ringPost = !RING_OLD && !RING4 && !LAB4 && dtl >= 43.0 && dtl < 54.0 ? 1 : 0;
        // 字(?type=mix): 輪の穴を通る字の列。入りは 真ん中から外へ 1.5秒で伸び、出は 点線になって消える(次の管は字なし)
        if (tfU) {
          const F = tyForm, on = !!F && devOn && ringPost > 0;
          if (!on) ty4Init = false;
          if (F && on) {
            const T = F.t4, Sg4 = Math.min(vw, vh) * (port ? RGP.kP : RGP.kL), half = vw / 2 / Sg4 + 1.0, hc = half / TYP.cap, key = `${hc.toFixed(3)}`;
            if (key !== ty4Key) { ty4Key = key; ty4C = 1; for (let q = 0; q < 240; q++) { const xa = (q / 240) * T.len, ia = tyLb(T.xs, xa), xe = xa + 2 * hc, ib = xe < T.len ? tyLb(T.xs, xe) : T.n + tyLb(T.xs, xe - T.len); ty4C = Math.max(ty4C, ib - ia); } ty4C = Math.min(T.n, ty4C + 8); }
            // 切り口の座標(シェーダーの d4DCut と同じ式)。E[k] = 切り口の k 番めの軸(4次元)、O4 = 切り口の原点
            const rot = (v: number[], a: number, i: number, j: number) => { const c = Math.cos(a), sn = Math.sin(a), vi = v[i], vj = v[j]; v[i] = c * vi - sn * vj; v[j] = sn * vi + c * vj; };
            const E = [0, 1, 2, 3].map((k) => { const v = [0, 0, 0, 0]; v[k] = 1; rot(v, cutC, 2, 3); rot(v, cutB, 1, 3); rot(v, cutA, 0, 3); return v; });
            const O4 = E[3].map((x) => x * cutW);
            const F4 = (p: number[]) => { const x = [0, 1, 2, 3].map((i) => O4[i] + p[0] * E[0][i] + p[1] * E[1][i] + p[2] * E[2][i]); return Math.hypot(Math.hypot(x[0], x[1]) - 1, Math.hypot(x[2], x[3]) - 1) - 0.42; };
            const dot3 = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
            const ra = [E[0][0], E[1][0], E[2][0]], rb = [E[0][1], E[1][1], E[2][1]], a11 = dot3(ra, ra), a12 = dot3(ra, rb), a22 = dot3(rb, rb), det = Math.max(a11 * a22 - a12 * a12, 1e-3);
            let ax = [ra[1] * rb[2] - ra[2] * rb[1], ra[2] * rb[0] - ra[0] * rb[2], ra[0] * rb[1] - ra[1] * rb[0]]; const al = Math.hypot(ax[0], ax[1], ax[2]) || 1; ax = ax.map((x) => x / al);
            const k1 = (-a22 * O4[0] + a12 * O4[1]) / det, k2 = (a12 * O4[0] - a11 * O4[1]) / det, p0 = [0, 1, 2].map((i) => k1 * ra[i] + k2 * rb[i]); // 軸の上の、切り口の原点に いちばん近い点
            const vp4 = port ? RGP.pitchP : RGP.pitchL, vy4 = RGP.yaw, rl4 = port ? RGP.rollP : RGP.rollL, cr = Math.cos(rl4), sr = Math.sin(rl4);
            const xv = [Math.cos(vy4), 0, Math.sin(vy4)], yv = [Math.sin(vy4) * Math.sin(vp4), Math.cos(vp4), -Math.cos(vy4) * Math.sin(vp4)], zv = [-Math.sin(vy4) * Math.cos(vp4), Math.sin(vp4), Math.cos(vy4) * Math.cos(vp4)];
            const sx = [0, 1, 2].map((i) => cr * xv[i] - sr * yv[i]), sy = [0, 1, 2].map((i) => sr * xv[i] + cr * yv[i]);
            if (dot3(ax, zv) < 0) ax = ax.map((x) => -x);
            // 輪(1つ または 2つ)の真ん中: 軸の上で、2つめの円の中心に いちばん近い所
            const X0 = [2, 3].map((i) => O4[i] + p0[0] * E[0][i] + p0[1] * E[1][i] + p0[2] * E[2][i]), Xd = [2, 3].map((i) => ax[0] * E[0][i] + ax[1] * E[1][i] + ax[2] * E[2][i]);
            const zm = -(X0[0] * Xd[0] + X0[1] * Xd[1]) / Math.max(Xd[0] * Xd[0] + Xd[1] * Xd[1], 1e-3);
            const xb = TYP.x0 > -8 ? TYP.x0 : tl4 * TYP.flow, nl = Math.min(6, TYP.tilt.length, port ? 5 : 4), la = new Float32Array(24), lb = new Float32Array(24);
            const adv = Math.min(vw / (TYP.cap * Sg4), 2 * hc) * 0.92, rev = sm((dtl - 43.0) / 1.6), kS = 1 - Math.exp(-dt / 0.45);
            for (let q = 0; q < nl; q++) {
              const zq = zm + TYP.zoff + (q - (nl - 1) / 2) * -(port ? TYP.gap : TYP.gapL), th = TYP.tilt[q], an = [0, 1, 2].map((i) => p0[i] + ax[i] * zq), dv = [0, 1, 2].map((i) => Math.cos(th) * sx[i] + Math.sin(th) * sy[i]);
              // 行の下にある輪の面の高さ(見る向きに沿って測る)。9か所で測り、高さの順に並べて pct の所に行を置く: それより高い面は 字を隠し、低い面の上では 字が浮く
              const hs: number[] = [], span = vw / 2 / Sg4;
              for (let j = 0; j < 9; j++) {
                const sj = ((j - 4) / 4) * span, pt = [0, 1, 2].map((i) => an[i] + dv[i] * sj + zv[i] * 5);
                let tau = 0, hit = false;
                for (let it = 0; it < 28; it++) { const f = F4([pt[0] - zv[0] * tau, pt[1] - zv[1] * tau, pt[2] - zv[2] * tau]); if (f < 0.012) { hit = true; break; } tau += f; if (tau > 10) break; }
                hs.push(hit ? 5 - tau : -99);
              }
              // 面に当たった所だけで数える(横長の画面では、行の両端が 輪の外の地に出る。地も数えると 行が奥へ下がり、字が輪の後ろの背景になった)
              const hh = hs.filter((v) => v > -50).sort((a, b) => a - b);
              let tg = hh.length ? hh[Math.min(hh.length - 1, Math.max(0, Math.round(TYP.pct * (hh.length - 1))))] : 0.4;
              tg += TYP.lift; if (TYP.dz[q] > -8) tg = TYP.dz[q];
              ty4D[q] = ty4Init ? ty4D[q] + (tg - ty4D[q]) * kS : tg;
              const x0 = (((xb + q * adv) % T.len) + T.len) % T.len;
              la.set([an[0] + zv[0] * ty4D[q], an[1] + zv[1] * ty4D[q], an[2] + zv[2] * ty4D[q], th], q * 4);
              lb.set([tyLb(T.xs, x0), x0, TYP.swing[q] ?? 0, hc * Math.min(1, Math.max(0, rev * 1.6 - (q / nl) * 0.6))], q * 4);
            }
            ty4Init = true;
            gl!.uniform4f(tfU.i, TY_ROW0 * 1024, (TY_ROW0 + TY_T4ROWS) * 1024, 0, 0);
            gl!.uniform4f(tfU.t4, 1, TYP.cap, nl, TYP.frac);
            gl!.uniform4fv(tfU.t4a, la); gl!.uniform4fv(tfU.t4b, lb);
            gl!.uniform4f(tfU.t4s, ty4C, T.n, hc, T.len);
            gl!.uniform4f(tfU.t4r, 0, 1 - sm((dtl - 52.7) / 1.0), TYP.dot, TYP.seg);
          } else gl!.uniform4f(tfU.t4, 0, 1, 0, 0);
        }
      }
      gl!.uniform3f(u.hint, HINT && lpSec ? 1 : 0, window.innerHeight, Math.max(56, window.innerHeight * 0.08)); // 見えている画面の下端(ヒーローは画面の上端に固定。iPhone の下のバーの分を除く)と、送りの帯の高さ
      // 機材の場面: 移り・回す・分解図
      if (devOn) {
        if (dtl < 33) { carMorph = false; carM = 0; carQ = 0; }
        if (carMorph) {
          carM = Math.min(1, carM + dt / (lnOn() ? CLP.dur : CAR_OLD ? 2.4 : 1.5)); // 2026-11-29: 粒が かたまりごとに飛んで組み直るのが見えるように、1.5 → 2.4秒
          if (carM >= 1 && carB) {
            carA = carB; carB = carNext(carA); applySubject(carA, carB);
            carM = 0; carMorph = false; carSwapAt = now; carLast = now; carLastD = dtl;
            devObjN = DEV_OBJ_ORDER.indexOf(carA.idx) + 1; // 次の周は、続きの機材から
            if (carQ) { carQ = 0; carGo(); }
          }
        } else if (!GEAR_LP && !drawing && dtl >= 36.4 && dtl < 39.0 && dtl - objDrawD > 2.6 && dtl - carLastD > 1.6) carGo();
        if (lastDevT < 36.0 && dtl >= 36.0) { objDrawT = now; carLast = now; objDrawD = dtl; carLastD = dtl; } // 切った瞬間から、稜線を引きはじめる
        const inCar = dtl >= 34.5 && dtl < 39.6;
        const turning = inCar && drawing && strayed >= 8, pressing = inCar && drawing && strayed < 8 && now - downT > 0.35;
        if (turning) {
          const tk = CAR_OLD ? 1 : 0.4; // 作り直した版では、回りを控えめに(指は まず光源。大きく回ると、陰影が走るのが読めない)
          objYawV += ((penVX * 0.006 * tk) / Math.max(dt, 1e-3) - objYawV) * (1 - Math.exp(-dt / 0.06));
          objPit = Math.max(-0.55, Math.min(0.55, objPit + penVY * 0.004 * tk));
        } else {
          objYawV *= Math.exp(-dt / 0.9); // 離すと、惰性で少し回って止まる(ひとりでには回らない)
          objPit *= Math.exp(-dt / 2.2);
        }
        objYaw += objYawV * dt;
        objEx += ((pressing ? 1 : 0) - objEx) * (1 - Math.exp(-dt / (pressing ? 0.28 : 0.45)));
        if (!inCar && dtl >= 39.6) objEx *= Math.exp(-dt / 0.2);
        const sA = carMorph ? 1 - Math.min(1, carM / 0.25) : Math.min(1, (now - carSwapAt) / 0.5);
        const carLp = !!lpSec && lpP > 0; // LP へ送る間は、以前の描き方(シェーダーも同じ条件で切り替える)。大きさ・角度も以前のものに
        gl!.uniform4f(u.objM, carM, objEx, objYaw, objPit + (CAR_OLD || carLp ? 0 : CARP.pit));
        mbCur[0] = carM; mbCur[1] = objEx; mbCur[2] = objYaw; mbCur[3] = objPit + (CAR_OLD || carLp ? 0 : CARP.pit);
        const drawP = CLP.draw >= 0 ? CLP.draw : dtl < 36.0 ? 0 : Math.min(1, Math.max(0, (now - objDrawT) / 2.2)); // 描き上がり(0..1)
        gl!.uniform4f(u.objM2, sA, carA ? baseOf(carA) : wrap[0], carB ? baseOf(carB) : wrap[0], dtl >= 39.6 ? 1 : drawP);
        const lnNow = lnOn();
        const szf = lnNow ? lnSize : CAR_OLD || carLp ? sizeOf : carSize;
        const wvX = carOX >= 0 ? carOX : lnNow ? -0.3 * vw : vw * 0.5, wvY = carOY >= 0 ? carOY : lnNow ? -0.1 * vh : vh * 0.5; // 入れ替えの波の起点。線の磨き: ひとりでに移る時は 画面の左上の外(波の縁が 斜めの線になって渡る)
        gl!.uniform4f(u.objM3, carA ? szf(carA) : 300, carB ? szf(carB) : 300, wvX, wvY);
        // 機材(作り直し): 置き方・光源・入れ替えの帯
        gl!.uniform1f(u.carOld, CAR_OLD ? 1 : 0);
        gl!.uniform4f(uLnL, lnNow ? 1 : 0, vw < vh ? CLP.wP : CLP.wL, CLP.fr * Math.min(vw, vh) + 40, Math.max(Math.hypot(wvX, wvY), Math.hypot(vw - wvX, wvY), Math.hypot(wvX, vh - wvY), Math.hypot(vw - wvX, vh - wvY)));
        if (lnNow) {
          const s0 = (sb: Subj | null) => (sb ? Math.sqrt(sb.area / (sb.p.length / 3)) * CLP.splat : 0.02);
          gl!.uniform4f(uLn2L, s0(carA), s0(carB), CLP.zk, CLP.fine);
          gl!.uniform4f(u.carV, vw < vh ? CLP.rollP : CLP.rollL, (vw < vh ? CLP.oxP : CLP.oxL) * vw, (vw < vh ? CLP.oyP : CLP.oyL) * vh, 0);
        }
        lnPost = lnNow && objReady && dtl >= 36.0 && dtl < 43.0 ? 1 : 0;
        carOn = !CAR_OLD && objReady && !!carA && dtl >= 36.0 && dtl < 43.0 && !carLp;
        carCd = Math.max(2, Math.floor((vw < vh ? CARP.cellP : CARP.cellL) * (cv.width / Math.max(1, vw)) + 0.5)); // 升は実画素の整数倍(ずれると升の列にモアレが出る)
        if (!CAR_OLD) {
          const port = vw < vh;
          gl!.uniform4f(u.carV, carRoll(), port ? CARP.oxP * vw : CARP.oxL * vw, port ? CARP.oyP * vh : CARP.oyL * vh, (carA ? carSize(carA) : 300) * CARP.zk);
          // 灯り: 触っている間は指(マウス)の所。離すと、機材のまわりを ひとりでに巡る(1秒に12回だけ動く。升の白黒が、コマ送りで組み替わる)
          const la = (Math.floor(now * 12) / 12) * CARP.spd + 2.2;
          const ax = vw * (0.5 + (port ? 0.42 : 0.36) * Math.cos(la)), ay = vh * (0.5 + (port ? 0.14 : 0.2) * Math.sin(la)); // 機材の上を、横長の輪で巡る(機材から離れると、機材が暗く沈むだけになる)
          carLX = ax + (sunX - ax) * fingOn; carLY = ay + (sunY - ay) * fingOn;
          gl!.uniform4f(u.carL, carLX, carLY, CARP.H * Math.min(vw, vh), CARP.R * Math.max(vw, vh));
          gl!.uniform4f(u.carE, port ? CARP.cellP : CARP.cellL, CARP.line, 0, 0);
          gl!.uniform4f(u.carS, carA ? carCell(carA) * CARP.splat : 0.01, carB ? carCell(carB) * CARP.splat : 0.01, CARP.amb, CARP.gain);
          // 入れ替えの帯: 起点(タップした所。ひとりでに移るときは画面の真ん中)を通る斜めの帯が、画面の端まで開く
          const wx = carOX >= 0 ? carOX : vw * 0.5, wy = carOY >= 0 ? carOY : vh * 0.5;
          let rMax = 0; for (const [cx, cy] of [[0, 0], [vw, 0], [0, vh], [vw, vh]]) rMax = Math.max(rMax, Math.abs((cx - wx) * 0.4695 + (cy - wy) * 0.8829));
          const we = carM * carM * (3 - 2 * carM);
          carWR = carMorph ? we * (rMax + 24) : -1;
          gl!.uniform4f(u.carW, wx, wy, carWR, 1 / carCd);
          carWX = wx; carWY = wy;
          carDev = CARP.dev >= 0 ? CARP.dev : dtl < 36.0 ? 0 : Math.min(1, Math.max(0, (now - objDrawT) / 0.8)); // CARP.dev は確認用(現れ具合を止めて見る)
        }
      }
      // 画面のきまり: 紙の間は、上の文字が墨で刷られる / 立体の間は、画面がカメラのファインダーになる /
      // 4次元で半回転した後は、画面の文字も鏡になる / 無限の流れの間は、画面が自分自身を中に含む
      if (devOn) {
        const paperRule = true; // メニューは、いつも差の合成で読める(機能の層。2026-11-28 本人「反映して」。以前は紙の間だけ: dtl < 17.5 || dtl >= 99.5)
        const finder = false && dtl >= 34.5 && dtl < 42.5; // ファインダーの枠は隠す(2026-11-28: 3つの AI がそろって、物を真ん中に置いて見せる「ビューワー」に見せる原因と指摘。参照に無い計測のグラフィック)
        const mirror = false && dtl >= 41 && dtl < 100.5; // 鏡文字は止めた(3つの AI がそろって反対。2026-11-28 本人「反映して」)
        if (paperRule !== ruleInk) { ruleInk = paperRule; for (const el of ruleEls) el.style.mixBlendMode = paperRule ? 'difference' : ''; }
        if (mirror !== ruleMirror) { ruleMirror = mirror; for (const el of ruleEls) { el.style.transition = 'transform .7s cubic-bezier(.7,0,.3,1)'; el.style.transform = mirror ? 'scaleX(-1)' : ''; } }
        finderEl.style.opacity = finder ? '1' : '0';
        if (finder) { focusEl.style.left = `${(drawing ? ptX : vw * 0.5) - 34}px`; focusEl.style.top = `${(drawing ? ptY : vh * 0.52) - 34}px`; recEl.style.opacity = Math.floor(now * 1.6) % 2 ? '1' : '0.15'; }
        droste += ((KLEIN_OLD && dtl >= 87 && dtl < 95.5 ? 1 : 0) - droste) * (1 - Math.exp(-dt / 0.7)); // 2026-11-29: 画面の入れ子は隠した(潜る絵そのものが無限。入れ子を重ねると、また層に見える)
        if (dtl >= 97.5 || dtl < 80) droste = 0; // 紙が戻る前に消す(紙の白が入れ子になって、白い四角が出ていた)
      } else droste = 0;
      // 場面の変わり目
      let cutAt = -1;
      if (devOn && dtl > lastDevT) for (const cT of DEV_CUTS) if (lastDevT < cT && dtl >= cT) { inv = 2; boost = 1.5; cutAt = cT; } // π のような、焼き切れる白のカット
      { const ct = devOn ? Math.min(1, Math.max(0, (dtl - 0.2) / 1.2)) : 0; cine = Math.max(devOn ? cine : 0, ct); } // 帯の写真が墨になるのと一緒に、白黒の映画になる
      {
        const tb = dtl - 1.2;
        if (!devOn || tb < 0) { beatK = -1; beatPh = 0; beatQ = 0; }
        else {
          const cyc = Math.floor(tb / 12); let r = tb - cyc * 12, i = 0;
          while (i < BEATS.length - 1 && r >= BEATS[i]) { r -= BEATS[i]; i++; }
          beatK = cyc * BEATS.length + i; beatPh = r;
          let nq = 0; for (let j = 0; j < i; j++) if (BEATS[j] < 2.4) nq++;
          const fam = devOn ? PLATE_FAM(dtl) : [0, ...TPL];
          const alts = fam.slice(1);
          beatQ = BEATS[i] >= 2.4 || !alts.length ? fam[0] : alts[(cyc * 5 + nq) % alts.length];
        }
        // 4次元の切り口: 版は、画面に出ない軸(w)で立体の面の上に決まる。拍ごとに両側の版が入れ替わる。
        // その間、後からかける版(画面の区画)は休む(同じ拍を、立体の上の入れ替えが受け持つ)
        {
          const k4 = devOn ? Math.min(1, Math.max(0, (dtl - 44.5) / 2.5)) * Math.min(1, Math.max(0, (55.5 - dtl) / 2.0)) : 0;
          const ph = Math.max(0, dtl - 44.5);
          gl!.uniform4f(u.slc, 0.16 * Math.sin(ph * 0.55), 0.5 + ph * 0.21, beatK >= 0 ? beatK % 2 : 0, k4);
          if (k4 > 0.5) beatQ = 0;
        }
        // 2026-12-01(1〜3コマの明滅の直し): 反転のカット(inv の 2コマ)と 拍の版(ネガ = 9)が 数コマ ずれて重なる所を そろえる。カットの時刻・拍の時刻・明るさの山は そのまま
        //   72.0秒: 切った先(網)は はじめから ネガの版。その上に 反転の 2コマを重ねると 打ち消し合い、銀河 → 黒い地 2コマ → 白い地 と、黒いコマが挟まった。ネガの版へ切る時は 反転を重ねない
        //   39.5秒: 反転の 2コマ(白)の後、39.6秒の拍で ネガの版(白)になるまでの間(毎秒30コマで 1コマ、60コマで 4コマ)だけ 黒へ戻った(白・白・黒・白)。0.15秒 以内に ネガの版の拍が来る時は、その拍が来るまで 反転を保つ
        //   17.5秒: 前も後も暗い版の間の 白い 2コマ(設計どおりの閃光)。どちらにも当たらないので、これまでのまま
        if (cutAt >= 0) {
          if (beatQ === 9) inv = 0;
          else { const nb = plateAt(cutAt)[1]; if (nb - cutAt <= 0.15 && plateAt(nb + 1e-4)[0] === 9) { invHoldA = cutAt; invHoldB = nb + 0.1; } }
        }
        if (invHoldB > 0 && (!devOn || beatQ === 9 || dtl < invHoldA || dtl >= invHoldB)) invHoldB = -1;
        darkV = devOn && dtl >= 19.0 && dtl < 99.5 ? 1 : 0;
        glareV += ((devOn && dtl >= 19.5 && dtl < 99.0 && !(dtl >= 54.5 && dtl < 61.5) && !(dtl >= 71.0 && dtl < 84.5) && !(KLEIN_PAT && dtl >= 84.0) ? 1 : 0) - glareV) * (1 - Math.exp(-dt / 0.6)); // 管の間は、きらめきを止める(白い面がすべて光ってしまう)
      }
      lastDevT = dtl;
    }
    gl!.uniform3f(u.light, lightX, lightY, W * 2.6);
    gl!.uniform2f(u.cam, (lightX - vw / 2) * 0.2, (lightY - vh / 2) * 0.2);
    gl!.uniform2f(u.tilt, Math.max(-1, Math.min(1, ((lightX - vw / 2) / vw) * 2.2)), Math.max(-1, Math.min(1, ((lightY - vh / 2) / vh) * 2.2)));
    if (mbOk) { // 動きのブラー: JS で動かしている値(機材の回り・視点)の 少し前を引けるように、コマごとに残す
      mbCur[4] = (lightX - vw / 2) * 0.2; mbCur[5] = (lightY - vh / 2) * 0.2; mbCur[6] = Math.max(-1, Math.min(1, ((lightX - vw / 2) / vw) * 2.2)); mbCur[7] = Math.max(-1, Math.min(1, ((lightY - vh / 2) / vh) * 2.2));
      mbHist.push([now, ...mbCur]); while (mbHist.length > 2 && now - mbHist[0][0] > 2) mbHist.shift();
    }

    // 0) 影の地図(立体が少しでもあるとき)
    const shadowOn = K > 0 && (sFrom === 1 || sTo === 1);
    // 軽量化(2026-11-30): 影の地図(1024×1024)を毎コマ消していたのを、「影を描くコマ」と「前のコマに描いた影が残っているコマ」だけにする。
    // 展開の流れでは 影を描かない(立体の紙 1 の時だけ)ので、毎コマの用意と消去が無くなる。地図の中身は、読まれる時には 前と同じ(空か、そのコマの影)
    if (shadowOn || shDirty) {
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, shFbo);
    gl!.viewport(0, 0, SHADOW, SHADOW);
    gl!.enable(gl!.DEPTH_TEST);
    gl!.disable(gl!.BLEND);
    gl!.clear(gl!.DEPTH_BUFFER_BIT);
    shDirty = shadowOn;
    }
    if (shadowOn) {
      // 描いている地図を、同時に読めるようにしておくと、描画そのものが拒否される。描く間だけ外す。
      gl!.activeTexture(gl!.TEXTURE3);
      gl!.bindTexture(gl!.TEXTURE_2D, null);
      gl!.uniform1f(u.pass, 1);
      gl!.drawArraysInstanced(gl!.TRIANGLE_STRIP, 0, 4, TILES);
      gl!.bindTexture(gl!.TEXTURE_2D, shTex);
    }
    gl!.uniform1f(u.pass, 0);

    // 1) 前のコマを薄くして敷く(粒子のときだけ残る)
    const lpN = lpSec && lpP > 0 ? Math.min(1, lpP / 0.08) : 0; // 送り始めたら、版・反転・残像を外して、そのままの絵へ(混ぜると灰色の濁りになるので、ほぼ一瞬で切り替える)
    const keep = trail * Math.pow(0.9, dt * 60) * (1 - lpN);
    setDirect(DIRECT_OK && tgtSamples === 0 && keep <= 0.01);
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, drawFbo);
    gl!.viewport(0, 0, cv.width, cv.height);
    gl!.disable(gl!.DEPTH_TEST);
    gl!.disable(gl!.BLEND);
    if (drawDirect) { gl!.activeTexture(gl!.TEXTURE2); gl!.bindTexture(gl!.TEXTURE_2D, null); } // 描いている絵を 同時に読める所に置かない
    if (keep > 0.01) {
      gl!.useProgram(fade);
      gl!.uniform1f(uKeep, keep);
      gl!.depthMask(false);
      gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
      gl!.depthMask(true);
      gl!.clear(gl!.DEPTH_BUFFER_BIT);
      gl!.useProgram(prog);
    } else {
      gl!.clear(gl!.COLOR_BUFFER_BIT | gl!.DEPTH_BUFFER_BIT);
      if (solid > 0.01) {
        // 床: 指の光と、帯の影
        gl!.useProgram(floor);
        gl!.uniform2f(fl.view, vw, vh);
        gl!.uniform3f(fl.light, lightX, lightY, W * 2.6);
        // 入れ替えた並びでは、床の明るさを抑える(紙になったとたんに、黒い地が急に明るくなるため)。影は、うっすら残る。
        gl!.uniform1f(fl.solid, sharp ? solid * 0.3 : solid);
        gl!.depthMask(false);
        gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
        gl!.depthMask(true);
        gl!.useProgram(prog);
      }
    }
    // 1.5) 字の層(試し ?type=1〜5): 網の円が切り抜く字(1・2)、網の中に住む字(3〜5)。粒より先に刷る(粒の点が上に乗る)
    if (typeProg && tyU && typeOk && devOn && typeE > 0.001) {
      if (TYPE_MODE >= 3) { if (!typeAtl) typeAtlas(); } else if (typeW !== cv.width || typeH !== cv.height) typeRender();
      gl!.useProgram(typeProg);
      gl!.uniform2f(tyU.view, vw, vh);
      gl!.uniform2f(tyU.res, cv.width, cv.height);
      gl!.uniform1f(tyU.dpr, cv.width / Math.max(1, vw));
      gl!.uniform4f(tyU.ty, gkPh, typeE, TYPE_MODE, 0);
      gl!.enable(gl!.BLEND);
      gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
      gl!.disable(gl!.BLEND);
      gl!.useProgram(prog);
    }
    // 1.6) クライン(模様の版): 画面いっぱいの白黒の模様を、粒より先に刷る(84〜99.5秒)
    if (kpOn && kpProg && k4U) {
      gl!.useProgram(kpProg);
      gl!.uniform4f(k4U.uS, k4V[0], k4V[1], k4V[2], k4V[3]); gl!.uniform4f(k4U.uQ, k4V[4], k4V[5], k4V[6], k4V[7]);
      gl!.uniform4f(k4U.uKZ, K4, K4P.mode, k4V[24], 0);
      gl!.uniform3f(k4U.uCo, k4V[8], k4V[9], k4V[10]); gl!.uniform3f(k4U.uCf, k4V[11], k4V[12], k4V[13]); gl!.uniform3f(k4U.uCr, k4V[14], k4V[15], k4V[16]); gl!.uniform3f(k4U.uCu, k4V[17], k4V[18], k4V[19]);
      gl!.uniform3f(k4U.uL, k4V[20], k4V[21], k4V[22]); gl!.uniform4f(k4U.uCam, k4V[23], k4V[25], k4V[26], kpFlip);
      gl!.uniform4f(k4U.uR, k4R[0], k4R[1], k4R[2], k4R[3]); gl!.uniform4f(k4U.uR2, k4R[4], k4R[5], k4R[6], k4R[7]);
      gl!.depthMask(false);
      gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
      gl!.depthMask(true);
      gl!.useProgram(prog);
    } else if (kpOn && kpProg && k3pProg && k3pU && k3U) {
      // 立体の試作: 1) 群の円板の表(1周期分)を描く 2) 画面いっぱいに、視線とドームの交わりを解く
      gl!.bindFramebuffer(gl!.FRAMEBUFFER, k3Fbo);
      gl!.viewport(0, 0, K3N[0], K3N[1]);
      gl!.useProgram(k3pProg);
      gl!.uniform4f(k3pU.a, kpV[0], kpV[1], kpV[12], kpV[13]); gl!.uniform4f(k3pU.c, kpV[8], kpV[9], kpV[10], kpV[11]); gl!.uniform2f(k3pU.n, K3N[0], K3N[1]);
      gl!.depthMask(false);
      gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
      gl!.bindFramebuffer(gl!.FRAMEBUFFER, drawFbo);
      gl!.viewport(0, 0, cv.width, cv.height);
      gl!.useProgram(kpProg);
      gl!.activeTexture(gl!.TEXTURE26); gl!.bindTexture(gl!.TEXTURE_2D, k3Tex);
      gl!.uniform1i(k3U.uP, 26); gl!.uniform2f(k3U.uN, K3N[0], K3N[1]);
      gl!.uniform4f(k3U.uKA, kpV[0], kpV[1], kpV[12], kpV[13]); gl!.uniform4f(k3U.uKC, kpV[8], kpV[9], kpV[10], kpV[11]);
      gl!.uniform4f(k3U.uKB, kpV[6], kpV[7], kpV[15], k3V[16]); gl!.uniform4f(k3U.uKZ, kpV[2], K3P.mode, k3V[17], 1);
      gl!.uniform3f(k3U.uCo, k3V[0], k3V[1], k3V[2]); gl!.uniform3f(k3U.uCf, k3V[3], k3V[4], k3V[5]); gl!.uniform3f(k3U.uCr, k3V[6], k3V[7], k3V[8]); gl!.uniform3f(k3U.uCu, k3V[9], k3V[10], k3V[11]);
      gl!.uniform3f(k3U.uL, k3V[12], k3V[13], k3V[14]); gl!.uniform4f(k3U.uCam, k3V[15], kpV[4], kpV[5], K3P.dens);
      gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
      gl!.depthMask(true);
      gl!.bindTexture(gl!.TEXTURE_2D, null); gl!.activeTexture(gl!.TEXTURE2);
      gl!.useProgram(prog);
    } else if (kpOn && kpProg && kpU) {
      gl!.useProgram(kpProg);
      gl!.uniform4f(kpU.a, kpV[0], kpV[1], kpV[2], kpV[3]); gl!.uniform4f(kpU.b, kpV[4], kpV[5], kpV[6], kpV[7]); gl!.uniform4f(kpU.c, kpV[8], kpV[9], kpV[10], kpV[11]);
      gl!.uniform4f(kpU.d, kpV[12], kpV[13], kpV[14], kpV[15]); gl!.uniform4f(kpU.e, kpV[16], kpV[17], kpV[18], kpV[19]);
      gl!.depthMask(false);
      gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
      gl!.depthMask(true);
      gl!.useProgram(prog);
    }
    // 2) 面を描く
    gl!.uniform4f(uFrmN, lpSec ? lpNs : 0, TILES - 4096, lpSec && lpP > 0 ? lpP : 0, lpOff);
    // (?sp。2026-12-07)粒ごとの式を 1回だけ通す: 既定の展開(48)の 1.2秒から先だけ。描く回は 表を読んで 角を組み立てる(絵は同じ)
    const spNow = K > 0 && spWant() && !(lpSec && lpP > 0) && !mb3In && !e3On && !shadowOn && sFrom === 48 && sTo === 48 && devOn && devLoop(devT)[0] >= 1.25 && prog === progFirst && spPrep();
    const sgT = SEG && devOn ? devLoop(devT)[0] : 0;
    if (SEG && devOn) { const k = segOf(sgT); if (k !== sgK) { sgK = k; sgSince = performance.now(); } }
    if (spNow && sgSince < 0) sgSince = performance.now(); // はじめの区間は、表を使いはじめた時から数える
    if (spNow && SEG && !sgWarmed[(sgK + 1) % SEGS.length] && performance.now() - sgSince > 1500) { const nk = (sgK + 1) % SEGS.length; sgWarmed[nk] = true; perfNote('warm' + nk); spState(nk); } // 次の区間の準備(止まるなら ここ)
    if (spNow) spState();
    const sgDraw = !spNow && SEG && sgK > 0 && prog === progFirst && sFrom === 48 && sTo === 48 && devOn && !shadowOn ? sgDvGet(sgK) : null;
    // (試し ?seed=1。2026-12-23)端子の百合 → 綿毛の球(seedhead.ts)を、植物〜綿毛の区間(27〜39.5秒)に 重ねる。その間、もとの粒は描かない(入りと出の 0.5秒だけ 重なる)。
    //   既定(?seed なし)では 何もしない。絵は 仕上げの前の面に足すので、フィルムの見え方・版・にじみは ほかの場面と同じに掛かる。
    const seedDl = SEED1 && devOn ? devLoop(devT)[0] : -1;
    const seedW = seedDl >= 27 && seedDl < 39.5 ? Math.max(0, Math.min(1, (seedDl - 27) / 0.5, (39.5 - seedDl) / 0.4)) : 0;
    if (K > 0 && seedW < 0.99) {
      gl!.enable(gl!.DEPTH_TEST);
      gl!.enable(gl!.BLEND);
      if (e3On && !e3Hide) gl!.blendEquation(gl!.MAX); // 網の別の版(?end=3d)の間だけ: 重なった骨は 濃いほうを取る(既定では e3On は いつも false)
      if (spNow) spDrawP(); else if (sgDraw) { gl!.useProgram(sgDraw); spReplay(sgDraw, sgLocD[sgK]); gl!.drawArraysInstanced(gl!.TRIANGLE_STRIP, 0, 4, TILES); gl!.useProgram(prog); } else
      gl!.drawArraysInstanced(gl!.TRIANGLE_STRIP, 0, 4, TILES);
      if (ST && prog === mb3Prog && stUse(bkT)) stCapture(drawFbo); else stOk = false;
      if (e3On) gl!.blendEquation(gl!.FUNC_ADD);
      if (vsFirstOn) vsDrawn++;
      if (IMG_LATER && !imgLaterOn && ++imgDrawn >= 2 && (imgFirstLeft <= 0 || imgDrawn > 240)) imgLaterGo(); // 軽量化: 後回しにした画像を、ここから取りに行く(はじめの 10枚が届かなくても、240コマ後には始める)
    }
    if (SEED1) { seedDlNow = seedDl; seedDraw(seedW); }
    // 奥行きは このコマの中でしか使わない: 書き出さなくてよいと伝える(タイル式の GPU で 画面ぶんの書き出しが省ける)
    if (INV_OK) { gl!.bindFramebuffer(gl!.FRAMEBUFFER, drawFbo); gl!.invalidateFramebuffer(gl!.FRAMEBUFFER, [gl!.DEPTH_ATTACHMENT]); } // &inv=0 で外す(Safari の Metal で invalidate が画面のちらつきを起こした報告がある: WebKit bug 280799。2024年に修正)
    // 3) 残像用に取っておき、画面へ写す(じかに描いた時は もう 残像用の絵に入っている)
    if (!drawDirect) {
    gl!.bindFramebuffer(gl!.READ_FRAMEBUFFER, drawFbo);
    gl!.bindFramebuffer(gl!.DRAW_FRAMEBUFFER, keepFbo);
    gl!.blitFramebuffer(0, 0, cv.width, cv.height, 0, 0, cv.width, cv.height, gl!.COLOR_BUFFER_BIT, gl!.NEAREST);
    }
    // 4) 画面へ: アナログの表現では紙と粒子の質感、デジタルの表現では走査線と色の割れ。
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, null);
    gl!.viewport(0, 0, cv.width, cv.height);
    gl!.disable(gl!.DEPTH_TEST);
    gl!.disable(gl!.BLEND);
    const bkOn = BK ? bokeh(bkT, gDt) : false;
    gl!.useProgram(post);
    gl!.activeTexture(gl!.TEXTURE2);
    gl!.bindTexture(gl!.TEXTURE_2D, bkOn ? BK!.tex[3] : keepTex);
    if (three) { const tg = [curPart === 0 ? 1 : 0, curPart === 1 ? 1 : 0, curPart === 2 ? 1 : 0]; for (let i = 0; i < 3; i++) { grade[i] += (tg[i] - grade[i]) * Math.min(1, gDt * 1.4); if (tg[i] === 0 && grade[i] < 1e-5) grade[i] = 0; } } // 軽量化: 消えていく調子は、10万分の1 を切ったら 0 にする(0 になれば、仕上げが にじみの読み出しを飛ばせる。2周目からの紙の場面に効く。差は 画素の値で 1/255 未満)
    gl!.uniform3f(pu.grade, grade[0], grade[1], grade[2]);
    gl!.uniform1f(pu.dpr, cv.width / Math.max(1, vw));
    gl!.uniform1f(pu.analog, analog);
    gl!.uniform1f(pu.droste, droste);
    gl!.uniform1f(pu.cine, cine);
    gl!.uniform3f(pu.beat, beatK, beatPh, beatQ);
    gl!.uniform1f(pu.dark, darkV);
    gl!.uniform1f(puKPat, kpOn ? 1 : 0); // クライン(模様の版): 光のにじみと きらめきを止める(白い面がすべて光り、境が ぼける)
    { const dpv = cv.width / Math.max(1, vw); if (devOn && ringPost && RING_BIG && !lnPost) { const tk = 1; gl!.uniform4f(puCarO, 1 - lpN, (vw < vh ? RGP.outRP : RGP.outRL) * dpv * tk, RGP.outW, RGP.halo); } else gl!.uniform4f(puCarO, devOn ? lnPost * (1 - lpN) : 0, (vw < vh ? CLP.outRP : CLP.outRL) * dpv, CLP.outW, CAR_DIM ? 0.75 : 0); if (TYPE_FORM) gl!.uniform1f(puCarT, devOn && ringPost && RING_BIG && !lnPost ? 1 : 0); }
    gl!.uniform1f(pu.glare, carOn ? 0 : lnPost && CAR_DIM ? glareV * (beatQ === 9 ? 0 : CLP.glare) : glareV); // 2026-11-30 夜(本人「ノイズ混じりグレア表現は全体的なトンマナに近い」): 機材の にじみ・きらめきは、線の磨きの前の強さに戻した。控えた版は ?car=dim // 線の磨き: きらめきは控えめに。白い地の拍(反転の版)では止める(反転の後から白が足されて、黒い線が灰色に薄まっていた) // 機材(作り直し)の間は、きらめきを足さない(白黒の2値のまま)
    { const dpv = cv.width / Math.max(1, vw); gl!.uniform4f(pu.car, carOn ? 1 : 0, carCd, carDev, 0); gl!.uniform4f(pu.carL, carLX * dpv, (vh - carLY) * dpv, CARP.bgR * Math.max(vw, vh) * dpv, CARP.bgK); gl!.uniform4f(pu.carW, carWX * dpv, (vh - carWY) * dpv, carWR * dpv, carOn && carWR >= 0 ? 1 : 0); }
    { const dpv = cv.width / Math.max(1, vw); gl!.uniform3f(pu.sunG, sunX * dpv, (vh - sunY) * dpv, glareK); }
    const invU = (inv > 0 || invHoldB > 0) && lpN <= 0 ? 1 : 0; // 仕上げが いま絵を反転しているか(?mb=1 の 地の白黒にも使う)
    gl!.uniform1f(pu.inv, invU);
    gl!.uniform1f(pu.lpn, lpN * lpN * (3 - 2 * lpN));
    if (inv > 0) inv--;
    gl!.uniform1f(pu.boost, bkOn && bkT >= 72.0 ? 0 : boost * (1 - lpN)); // ?blur=1: 銀河 → 網は ピント送りで つなぐ。明るさの山を掛けると、ぼけた光の塊が 1コマ 白く飛んだ(山の値そのものは 既定と同じに減らす。73秒から先の絵を 既定と同じにするため)
    boost *= Math.exp(-gDt / (cine > 0.5 ? 0.11 : 0.25));
    gl!.uniform1f(pu.time, now);
    gl!.uniform2f(pu.res, cv.width, cv.height);
    // 軽量化: にじみ・きらめき・外の輪郭の どれかが働く時だけ、まわりの明るさの上限・下限の小さな絵を作る(紙の場面では作らない)。
    // 下の式は、上で uCarO・uGlare・uGrade・uKPat に入れた値と同じ条件。広げる半径は、3つの読み出しが届く いちばん遠い所 + 2画素
    {
      const dpv = cv.width / Math.max(1, vw);
      const mCar = devOn ? (ringPost && RING_BIG && !lnPost ? 1 - lpN : lnPost * (1 - lpN)) : 0;
      const mGl = carOn ? 0 : lnPost && CAR_DIM ? glareV * (beatQ === 9 ? 0 : CLP.glare) : glareV;
      const mBl = grade[0] + grade[1] + grade[2] > 0.001 && grade[1] + grade[2] > 0 && !kpOn;
      const mK = Math.ceil((Math.max(cv.height * 0.016, 12.6 * Math.max(dpv, 1), Math.max(RGP.outRP, RGP.outRL, CLP.outRP, CLP.outRL) * dpv) + 2) / 8);
      const mOn = MAXSKIP && mK <= 8 && (mCar > 0.001 || mGl > 0.001 || mBl);
      if (mOn && mxU) {
        gl!.useProgram(mxR);
        gl!.bindFramebuffer(gl!.FRAMEBUFFER, mxFbo[0]);
        gl!.viewport(0, 0, mxW, mxH);
        gl!.uniform2i(mxU.rSz, cv.width, cv.height);
        gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
        gl!.useProgram(mxD);
        gl!.uniform2i(mxU.dSz, mxW, mxH);
        gl!.activeTexture(gl!.TEXTURE24);
        gl!.bindFramebuffer(gl!.FRAMEBUFFER, mxFbo[1]);
        gl!.bindTexture(gl!.TEXTURE_2D, mxTex[0]);
        gl!.uniform3i(mxU.dDir, 1, 0, mK);
        gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
        gl!.bindFramebuffer(gl!.FRAMEBUFFER, mxFbo[0]);
        gl!.bindTexture(gl!.TEXTURE_2D, mxTex[1]);
        gl!.uniform3i(mxU.dDir, 0, 1, mK);
        gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
        gl!.bindTexture(gl!.TEXTURE_2D, mxTex[0]);
        gl!.activeTexture(gl!.TEXTURE2);
        gl!.bindFramebuffer(gl!.FRAMEBUFFER, null);
        gl!.viewport(0, 0, cv.width, cv.height);
        gl!.useProgram(post);
      }
      gl!.uniform2f(puMaxOn, mOn ? 1 : 0, POSTDBG ? 1 : 0);
      mxLast[0] = mOn ? 1 : 0; mxLast[1] = mK; mxLast[2] = mCar; mxLast[3] = mGl; mxLast[4] = mBl ? 1 : 0; mxLast[5] = (0.75 * grade[1] + 0.7 * grade[2]) * (kpOn ? 0.3 : 1);
    }
    gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
    if (bkOn) { gl!.activeTexture(gl!.TEXTURE2); gl!.bindTexture(gl!.TEXTURE_2D, keepTex); } // 次のコマの残像は、ぼかす前の絵から
    if (SP && devOn) spDraw(bkT); // ?sp=1 / ?sp=2: 銀河の光の尾(既定では通らない)
    if (SP3 && devOn) sp3Draw(bkT); // ?sp=3: 銀河の 動いている物の 動きのブラー(既定では通らない)
    if (mbOk && devOn) mbDraw(bkT, invU); // ?mb=1: 全場面の 動きのブラー(既定では通らない)
    if (SEED1 && SEED_TAIL && seedApi && seedWNow > 0 && lpN < 1) { // (試し ?seed=1)端子の 光の尾: 仕上げ(白黒のフィルム)の後に重ねる。色が残る
      const sv = seedSave(); gl!.bindFramebuffer(gl!.FRAMEBUFFER, null); gl!.viewport(0, 0, cv.width, cv.height); seedApi.tailDraw(seedWNow * (1 - lpN), invU > 0); seedRestore(sv);
    }
    // 4.5) 字の層(試し ?type=p1〜p9): 紙の墨の分だけ、できあがった画面を反転する。残像には入れない(字が字の残像を打ち消してしまう)
    if (tplProg && tplU && tpl) {
      if (tplW !== vw || tplH !== vh) {
        tplW = vw; tplH = vh;
        const bar = document.querySelector<HTMLElement>('.site-bar');
        const rr = root.getBoundingClientRect();
        tplTop = bar && getComputedStyle(bar).display !== 'none' ? Math.max(0, Math.min(vh * 0.2, bar.getBoundingClientRect().bottom - rr.top)) : 0;
        tplBot = lpSec && !NAV_FLICK ? navZone() : 0;
        tpl.resize(vw, Math.max(1, vh - tplTop - tplBot), Math.min(window.devicePixelRatio || 1, 2));
      }
      if (TUBE_TYPE && tplMix && !tubeOk && tpl.k.ready) tubeRender(); // 書体が届いたら、管の字を刷る
      const tplUp = (unit: number, tex: WebGLTexture | null) => {
        gl!.activeTexture(unit); gl!.bindTexture(gl!.TEXTURE_2D, tex);
        gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, tpl!.canvas);
        gl!.activeTexture(gl!.TEXTURE2);
      };
      if (devOn) {
        // 表現の変わり目: いまの紙(跡つき)を取っておき、紙を最初の版面に戻す。跡は、次の絵に吸収される(シェーダー)
        const dl = devLoop(devT)[0];
        let seg = 0;
        for (const c of TPL_CUTS) if (dl >= c) seg++;
        seg %= TPL_CUTS.length; // 最後の区間(線へ戻った所)は、最初の区間と同じ表現
        if (tplMix) {
          // 混ぜる版: 場面ごとに、紙(規則と語)を替える。前の場面の字と跡は、まるごと、次の表現の法則で変形して吸収される
          if (tplScene !== seg) {
            if (tplScene >= 0 && tplOk) {
              tpl.tick(performance.now());
              tplUp(gl!.TEXTURE18, tplOld);
              tplAb = 0.0001;
              tplLaw = seg;
            }
            tpl.swap(tplMix(seg));
            tplScene = seg;
          }
        } else if (tplSeg >= 0 && seg !== tplSeg && tplOk && tpl.touched()) {
          tpl.tick(performance.now());
          tplUp(gl!.TEXTURE18, tplOld);
          tpl.reset();
          tplAb = 0.0001;
          tplLaw = seg; // 次の表現の法則で、跡を変形する
        }
        tplSeg = seg;
      }
      if (tpl.tick(performance.now())) { tplUp(gl!.TEXTURE17, tplTex); tplOk = true; }
      if (tplAb < 1) tplAb = Math.min(1, tplAb + gDt / TPL_DUR[tplLaw]);
      tplK += ((lpN > 0 ? 0 : 1) - tplK) * Math.min(1, gDt * (lpN > 0 ? 12 : 2.5)); // 情報の面へ送る間は、字を引く
      if (tplOk && tplK > 0.004) {
        const dpv = cv.width / Math.max(1, vw);
        gl!.useProgram(tplProg);
        gl!.uniform4f(tplU.rect, 0, tplTop * dpv, cv.width, Math.max(1, (vh - tplTop - tplBot) * dpv));
        gl!.uniform2f(tplU.res, cv.width, cv.height);
        gl!.uniform1f(tplU.k, tplK);
        gl!.uniform3f(tplU.ab, tplAb, darkV, dpv);
        gl!.uniform1i(tplU.law, tplLaw);
        gl!.uniform1f(tplU.weave, tplWeave ? 1 : 0);
        gl!.enable(gl!.BLEND);
        gl!.blendFunc(gl!.ONE_MINUS_DST_COLOR, gl!.ONE_MINUS_SRC_COLOR);
        gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
        gl!.blendFunc(gl!.ONE, gl!.ONE_MINUS_SRC_ALPHA);
        gl!.disable(gl!.BLEND);
      }
    }
    gl!.useProgram(prog);
    // 描いた直後の画面を渡す(ページの移り変わりが、この画面を粒にするため)。
    if (shotFns.length) {
      const fs = shotFns;
      shotFns = [];
      for (const f of fs) f(cv);
    }
  }
  let shotFns: ((c: HTMLCanvasElement) => void)[] = []; // 頼んだ物すべてに渡す(ページの移り変わりと ?nav=1 の層が 同時に頼んでも 取りこぼさない)
  (window as unknown as Record<string, unknown>).__morphShot = (fn: (c: HTMLCanvasElement) => void) => {
    if (!shotFns.includes(fn)) shotFns.push(fn);
  };
  cv.addEventListener('webglcontextlost', () => { (window as unknown as Record<string, unknown>).__morphLost = performance.now(); });
  size(true);
  lpLayout();
  raf = requestAnimationFrame(tickR);

  (window as unknown as Record<string, unknown>).__morph = {
    sfx, // 確認用: 音(?sfxrec で録れる)
    e3: E3V >= 2 ? E3Q : E3P, // 確認用: 網の別の版(?end=3d = 第3版 / ?end=3d2 = 第2版 / ?end=3d1 = 第1版)の数値
    sp3: SP3P, sp3Last, // 確認用(?sp=3): 動きのブラーの数値と、直前のコマの値
    sp1: (v?: boolean) => { if (v !== undefined) spOnFlag = v && VS_DEVM; return [spOnFlag, spBad, !!spSt]; }, // 確認用(?sp): 粒ごとに1回だけ式を通すのを 入れる/外す
    mb: MBP, mb2: MB2P, mb3: MB3P, mbLast, mbAutoV: () => [mbAuto, mbE, mbRBuf[0], mbRBuf[1]], // 確認用(?mb=1): 全場面の 動きのブラーの数値と、直前のコマの値
    sp: SPP, spLast, // 確認用(?sp=1 / ?sp=2): 光の尾の数値と、直前のコマの尾の数
    bk: BKP, bkLast, // 確認用(?blur=1): ボケの数値と、直前のコマの ぼけ具合
    rot4, rv4, // 確認用: 4次元の向き(管が投影の極を通る所を、撮って確かめる)
    // 確認用: この先の並び(表現・区間・長さ)
    plan(n = 40) { seqAt(n); return seq.slice(0, n).map((c, i) => `${secOf[i]}:${c}:${lenOf[i].toFixed(2)}`); },
    // 確認用: 表現の並びを指定する
    seq(list: number[], sec = 'A', len = 1, sty = -1) {
      seq.length = secOf.length = lenOf.length = styOf.length = 0;
      seq.push(...list);
      for (let i = 0; i < list.length; i++) {
        secOf.push(sec);
        lenOf.push(len);
        styOf.push(sty >= 0 ? sty : i % 4);
      }
      onPhase();
    },
    phase(v: number) {
      phase = v;
      onPhase();
    },
    // 確認用: 曲を止める(変わり目の途中を、止めて見るため)
    freeze(on: boolean) {
      frozen = on;
    },
    // 確認用: 展開(48)の時刻を指定する。hold = true で、その時刻に止める
    dev(t: number, hold = true) {
      devT = t;
      devHold = hold;
    },
    get devT() { return devLoop(devT); },
    get dbg() { return { post: mxLast.slice(), chlB, chlX, drawing, chlHold, chlR, carM, carA: carA?.idx ?? -1, carB: carB?.idx ?? -1, objEx, drawT: now - objDrawT, tune: tuneMu, subs: subs.map((x) => x.idx) }; }, // 確認用
    auto(on: boolean) {
      autoOn = on;
      if (!on) {
        auto = false;
        stroke = drawing;
      }
    },
    // 確認用: 点の並びを、ひと筆として一気に描く。
    draw(pts: number[][]) {
      begin(pts[0][0], pts[0][1]);
      for (const [x, y] of pts) lineTo(x, y);
      stroke = false;
    },
    // 確認用: 筆を離さずに、続きを描く。
    more(pts: number[][]) {
      stroke = true;
      for (const [x, y] of pts) lineTo(x, y);
      stroke = false;
    },
    focus(n: number) {
      focus = n;
    },
    glp: GLP, // 確認用: 銀河(線の版)の置き方
    kpp: KPP, // 確認用: クライン(模様の版)の数値
    k4: K4P, // 確認用: クライン(候補 B・C)
    k5: K5, // 確認用: クライン(候補 B・C の 2026-12-02 の案)
    k3: K3P, // 確認用: クライン(立体の試作 ?klein=3d)の数値
    rgp: RGP, // 確認用: 4次元の輪(切り口)の数値
    typ: TYP, // 確認用: 字(?type=mix)の数値
    clp: CLP, // 確認用: 機材(線の磨き)の置き方と線の数値
    carp: CARP, // 確認用: 機材(作り直し)の置き方と光の数値
    get state() {
      return { phase, K, focus, trail, solid, sFrom, sTo, analog, seq: seq.slice(0, 12), openOn, openX, openWk, now };
    },
  };

  return () => {
    dead = true;
    tpl?.dispose();
    cancelAnimationFrame(raf);
    if (lpSec) {
      root.removeEventListener('touchstart', onTS);
      root.removeEventListener('touchstart', onFS);
      root.removeEventListener('touchmove', onFM);
      root.removeEventListener('touchend', onFE);
      window.removeEventListener('touchstart', onWTS);
      window.removeEventListener('touchend', onWTE);
      window.removeEventListener('touchcancel', onWTE);
      root.removeEventListener('touchmove', onTM);
      root.removeEventListener('touchend', onTE);
      root.removeEventListener('touchcancel', onTE);
      window.removeEventListener('load', onLoadLP);
      root.classList.remove('lp-covered');
    }
    for (const el of ruleEls) { el.style.mixBlendMode = ''; el.style.transform = ''; el.style.transition = ''; } // 画面のきまりを、ほかのページへ持ち越さない(上の帯は、ページをまたいで残る)
    finderEl.remove();
    root.removeEventListener('pointerdown', onDown);
    objW?.terminate();
    root.removeEventListener('pointermove', onMove);
    root.removeEventListener('pointerup', onUp);
    root.removeEventListener('pointercancel', onUp);
    root.removeEventListener('pointerleave', onLeave);
    window.removeEventListener('resize', onResize);
    ind.remove();
    label.remove();
    typeL.remove();
    delete document.documentElement.dataset.sec;
    for (const el of navA) el.style.transform = '';
    snd.remove();
    sfx.dispose();
    perfHud?.el.remove();
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
}
