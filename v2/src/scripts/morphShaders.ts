// ヒーロー(morph.ts)のシェーダーの文字列と、シェーダーと共有する数(リファクタ 2026-11-30: morph.ts から そのまま移した。中身は 1文字も変えていない)。
// 使うのは morph.ts だけ。ビルドの時に、コメント・字下げ・空行が抜かれる(astro.config.mjs の stripGlsl)。
// 場面の関数(dLine, dGlyph, dDrop, dChl, dGrass, dPlant, dObj…, d4D…, dTubes, dGal…, dGask…, dK…)は VS の中。仕上げは POST_FS。

export const M = 640; // なぞった跡を覚えておく数(輪になっていて、古いものから上書きする)
export const SEG = 32; // 作品1つぶんの長さ(跡の数)
export const NV = 64; // 帯の幅方向の枚数
export const NU = M * 2; // 帯の長さ方向の枚数
export const TILES = NU * NV;
export const HOLD = 0.5; // 1つの状態のうち、変わらずにいる割合
export const RAMP = 64; // つなぎ方 4(描いた先から)で、前の表現から次の表現へ変わっていく継ぎ目の長さ(跡の数)
export const SPREAD = 1.5; // 変わり目が、帯の後ろへ伝わるのにかかる長さ
export const STATE_LEN = 0.62; // 1つの状態ぶんの、描く長さ(帯の長さに対する割合)
export const ACOLS = 6;
export const AROWS = 5;
export const CELL = 400;
export const NAMES = ['Band', 'Solid', 'Particle', 'Work'];

export const VS = `#version 300 es
precision highp float;
precision highp int;
#ifdef STATE
const vec2 aQ = vec2(0.0); // (?sp: 粒ごとの式を 1回だけ通す回) 角は 0。角の向き 2本は gStU / gStV に別に求める
flat out vec4 vSt0; flat out vec4 vSt1; flat out vec4 vSt2; flat out uvec4 vSt3;
uniform float uStH;
vec3 gStU = vec3(0.0), gStV = vec3(0.0);
#else
layout(location=0) in vec2 aQ;
#endif
uniform sampler2D uPath;
uniform sampler2D uAtlas;
uniform highp sampler2D uShadow;
uniform vec2 uView;
uniform float uDp, uW, uTime, uPhase, uK, uTwK, uZK, uPass;
uniform float uFrom, uTo; // いま変わっている途中の、2つの表現の番号
uniform float uSty;       // つなぎ方: 0 ふくらんで入れ替わる / 1 古い所から順に / 2 一瞬で切り替わる / 3 指から外へ / 4 描いた先から
uniform float uSw, uNew, uOld, uRet; // 4 のとき: 切り替わった時刻、そのあと描いた跡の数、それより前の跡の数、古い帯の巻き取り(0..1)
uniform float uAsp[30];
uniform float uFocus, uFocusAsp;
uniform float uOpenW;      // 押してひらいた作品の番号(なければ -1)
uniform float uSharp;      // 入れ替えた並び(1)。つなぎ方と質感を、こちらだけ変える
// 立体(試し /lab/morph-3d/ だけ): 帯の面ひとつひとつの、立体の上での行き先(位置・向き)。
uniform highp sampler2D uObjP; uniform highp sampler2D uObjN; uniform highp sampler2D uShell; uniform highp sampler2D uObjE0; uniform highp sampler2D uObjE1; uniform highp sampler2D uObjE2; // 稜線の線分: いまの立体の A・B と、次の立体の A・B を 12 個の数に詰めた(37・38)
 // uShell: 立体の外形(角度×高さごとの、いちばん外側の半径)
uniform float uObjS, uObjCell, uNWk, uDeep; uniform vec4 uWrap; // uWrap: 立体の下端, 上端, 平均の半径, 巻くときの帯の幅(立体の単位)
uniform float uTwLim;      // 立体の紙: ねじりの強さの上限(幅 × ねじりの速さ)
uniform float uMap;        // 立体の紙: 写真の貼り方。0 = 窓(画面にまっすぐ)/ 1 = 帯に沿って貼る
uniform float uFold;       // 立体の紙: 急な折り返しで、紙を折る(試し。?fold=1)
uniform sampler2D uDAtlas; // 作品ごとの奥行きを1枚にまとめたもの
uniform vec3 uPen;   // 指(ペン)の位置と、あるかどうか
uniform vec3 uLight; // 光の位置(立体のとき)
uniform vec2 uCam;   // 視点の ずれ
uniform vec2 uTilt;  // 指の位置から決まる傾き(-1..1)
uniform vec2 uDev;           // 48 展開: その中の時刻(秒)と、何周目か
uniform vec4 uChl; uniform vec3 uChl2; // 48: 紙の鳴り方(前の n, m / 次の n, m)と(前の符号, 次の符号, 移り具合)
uniform vec3 uRot4;          // 48: 4次元の回り(なぞると回り、慣性で回り続ける)
uniform vec4 uBun;           // 48: 線の束のつまみ(k, 上の円の大きさ, 高さ, 指で触っている度合い)
#ifdef TY_FORM
uniform highp sampler2D uGlyph; // 字の点も読む(1行の英文の x は 0〜40。精度を明示する)
#else
uniform sampler2D uGlyph;    // 48: 筆文字「林」の点(塗りの点 NF 個のあとに、輪郭の点 NE 個)。生成した書を点にしたもの
#endif
uniform vec4 uGlyphN;        // (NF, NE, 縦横比 = 幅/高さ, 届いたか)
uniform float uPenV;         // 48: 指の速さ
uniform vec4 uTr[10]; uniform float uTrA[10]; // 48: 指の通った跡(位置と速さ、何秒前か)。跡に沿って、粒が流される
uniform vec3 uFing;          // 48: 指の位置と、触っている度合い(なめらかに出入りする)
uniform vec4 uShk[4];        // 48: タップ(押してすぐ離した)の画面の位置(xy)、時刻(z: uTime と同じ秒)、強さ(w)。古いものから入れ替わる
uniform vec4 uLpF[6];         // 2026-12-11 ?gear=lp: 機材の線が細かくなる所(xy 画面の位置、z 強さ、w 半径)。w = 0 なら使わない
uniform vec4 uFly;           // 2026-12-07: 動かし続けて綿毛を飛ばした所(xy)と時刻(z: uTime と同じ秒)。w = 1 で有効
uniform vec4 uChlFx;         // 48: クラドニを叩いた跳ね(0..1)、叩いた回数、鳴らし続けた強さ(0..1)
uniform vec4 uObjM;          // 48: 機材の移り(A → B, 0..1)、分解(0..1)、回す角(横)、傾き(縦)
uniform vec4 uObjM2;         // 48: 面の点の濃さ(0..1)、A の下端、B の下端(立体の単位。どちらも 真ん中からの高さ)
uniform float uRing4;        // 1 で、4次元を以前のホップの輪に戻す(確認用 ?ring4=1)
uniform float uLab4;          // 1 = 2026-11-28 の4次元の迷路(?lab4=1)
uniform vec3 uHint;          // 送りの印(?hint=1): (出すか, 見えている画面の下端の y, 送りの帯の高さ)
uniform vec4 uObjM3;         // 48: A・B を画面に置く大きさ(px / 立体の単位)
uniform vec4 uKm[8];         // 48: クライン群の4つの生成元(a, b, A, B)。2行ずつ、複素数の行列
uniform vec4 uKf;            // 48: 生成元 a の吸い込む不動点(xy)と、湧き出す不動点(zw)
uniform vec3 uKl;            // 48: a の倍率の対数(大きさ, 角度)と、流れの位相(潜った深さ。2026-11-29 から 0〜1 で回らず、積み重なる)
uniform float uKOld;         // 1 = 以前の球(?klein=sphere)/ 0 = 粒で潜る版(既定。?klein=old も同じ)/ 2 = 模様の版(?klein=tile。粒は描かず KP_FS が描く)
uniform highp sampler2D uGask; // 48: アポロニウスの網の輪(毎コマ JS が作る)。輪ごとに2画素: (中心 x, y, 半径, 半分の太さ) と (弧の始まり, 弧の長さ(角度), 受け持つ粒の始まり, 粒の数)
uniform vec4 uGaskN;         // (輪の数, 粒の総数, -, -)
uniform vec4 uGkF;           // 網(割れる円 2026-11-30): 指の下の円が割れている段の数(0〜3。−1 = 以前の反応 ?gask=prev)/ タップした円の段の数 / タップした所の いまの画面の位置(x, y)
uniform highp sampler2D uFrm; // LP: 情報の面の枠線。線分ごとに2画素: (x0, y0, x1, y1) と (受け持つ粒の始まり, 粒の数, -, -)。座標は送りきった時の画面
uniform vec4 uFrmN;           // LP: (線分の数, 粒の総数, 送りの進み 0..1, まだ送っていない分の縦のずれ px)
uniform float uObjOn;        // 48: 機材の立体のデータが届いているか
uniform vec3 uPrint;         // 48: 綿毛が飛ぶ瞬間の太陽の位置と時刻(影が紙に焼きつく)
uniform vec3 uSun;           // 48: 太陽の位置(画面の座標。触っている間は指、離すと空をめぐる)と、指で動かしている度合い
uniform float uFlat;         // 確認用(?flat=1): 立体の間も真上から、寄って見る(グラフィックとしての見え方の比較)
uniform float uCarOld;       // 1 = 機材の場面を、2026-11-30 の作り直しの前の見え方(稜線の粒)で描く。既定。0 は升目の版(?car=dither)
uniform highp sampler2D uObjB; // 機材(作り直し): 次の立体の面の点(xyz)と、向き(2つの角度を1つの数に詰めたもの)
uniform vec4 uCarL;          // 機材(作り直し): 光源(画面の座標 x, y / 面からの高さ px / 光が届く半径 px)
uniform vec4 uCarV;          // 機材(作り直し): 置き方(画面の中での傾き rad / 横のずれ px / 縦のずれ px / 奥行きの縮尺 px)
uniform vec4 uCarW;          // 機材(作り直し): 入れ替えの帯(起点 x, y / 帯の半分の幅 px / 升1つの実画素の逆数)
float gCarLow = 0.0;         // 機材(作り直し): この粒を、画面の左下の小さな絵(升1つ = 1画素)に描くか
uniform vec4 uCarE;          // 機材(作り直し): 升の大きさ(CSS px)/ 稜線を描くか / - / -
uniform vec4 uCarS;          // 機材(作り直し): 面の点の半分の大きさ(いま, 次。立体の単位 × 縮尺で px)/ 地の明るさ / 光の強さ
uniform highp sampler2D uObjEA; // 機材(線の磨き 2026-11-30): 稜線の序列(x = いまの立体, y = 次の立体。0.5 以上 = 折れ目・部品の境 / 0.12〜0.5 = スキャンのしわ / それ未満 = 孤立した破片)
uniform vec4 uLn;            // 機材(線の磨き): 効かせるか / 線の太さの基準(px)/ 指のまわりで細部が現れる半径(px)/ 入れ替えの波が届く距離(px)
uniform float uRingOld;      // 1 = 4次元の輪を、2026-11-30 の作り直しの前の見え方(d4DTiger)で(?ring=old)
uniform vec4 uCut4;          // 4次元の輪(切り口): 切る面の位置(4つめの軸の向きへ)/ 切る向き(x–w の面の角)/ 切る向き(y–w の面の角)/ 切る向き(z–w の面の角)
uniform vec4 uCut4V;         // 4次元の輪(切り口): 大きさ(px / 単位)/ 見下ろす角 / 画面の中での傾き / 横を向く角
uniform vec4 uTubeF;         // 管(2026-11-30): 指の位置で 縄の よりが変わる。巻きの位相の ずれ(rad)/ 巻きの半径の倍率(ゆるむ・締まる)/ 1 = 以前の反応(?tube=old。指の跡で粒が押される)/ 管が伸びはじめる所(管の上の位置 0〜1。2026-12-01: 輪のあった所に いちばん近い所)
uniform float uGalOld;       // 1 = 銀河を、2026-11-30 の作り直しの前の見え方(粒の もや)で(既定。?gal=old も同じ)/ 0 = 線だけの版(?gal=line)
uniform vec4 uGalV;          // 銀河(線の版): 画面の中での傾き rad / 大きさ px / 横のずれ px / 縦のずれ px
uniform vec4 uCut4O;         // 4次元の輪(切り口): 画面の中の ずれ(px。x, y)/ - / -
uniform vec4 uLn2;           // 機材(線の磨き): 面の点の半径(いま, 次。立体の単位)/ 奥行きの縮尺 / しわの線の太さの倍率
uniform float uJoinOld;      // 確認用(?join=old): 毛 → 植物のつなぎを、2026-11-30 の作り直しの前(粒が まっすぐ飛ぶ)に戻す
uniform float uJoinPrev;     // 確認用(?join=prev): 毛 → 植物のつなぎを、2026-12-01 の直しの前(大きな渦で株の根へ運ぶ)に戻す
#ifdef MB3
uniform vec4 uMb;            // (試作 ?sp=3)動きのブラーの面を描く時だけ x = 1 / y = 赤の層が さかのぼる時間(展開の秒)/ z = 赤の層の半幅(CSS px)/ w = 強さ(場面の入りと出を掛けた値)
uniform vec4 uMb2;           // (試作 ?sp=3)x・y = ブラーを出しはじめる長さ・出しきる長さ(赤の層の半幅に対する倍)/ z = 1 粒ずつ間引く数 / w = 束の線の重み
uniform vec4 uMb3;           // (試作 ?sp=3)x = 粒の光の量が これより少ない粒は 引かない(暗い粒の残像で 画面が埋まらないように。重さも)/ y = 光の量に掛ける べき / z = 残像の長さの上限(CSS px)/ w = 上限を超えた粒を 弱める下限
#endif
uniform float uGrassOld;     // 確認用(?grass=old): 芽の場面を、2026-11-30 の作り直しの前の見え方に戻す
uniform float uChlR;         // 48: 鳴る紙(クラドニ)の向き。2026-11-28 から 0(画面にそろえる。本人「斜め28°にこだわる必要はもう全くない」)。以前は 28° で、なぞると回った
uniform vec4 uSlc;           // 48: 4次元の切り口(切る位置, 切る向き, 拍で版を入れ替える, 効き)。版は、画面に出ない軸(w)で決まる
uniform float uPart, uPartT; // いまのパート(0 = 2D / 1 = 3D / 2 = 4D)と、そのパートに入ってからの秒数
#ifdef TY_FORM
// ---- 字を絵に組み込む(試し ?type=mix だけ。この印が無い既定のシェーダーには、下の式は1行も入らない)。材料は typeForm.ts が作る
uniform vec4 uTyI;   // uGlyph に継ぎ足した字の点の始まり(番号): (4次元の1行の英文, 網の和文の字ごとの輪郭, -, -)
uniform vec4 uTy4;   // 4次元: (出すか, 大文字の高さ(立体の単位), 行の数, 字に回す粒の割合)
uniform vec4 uTy4A[6]; // 4次元: 行ごとに (行の真ん中の点 xyz(切り口の座標。JS が、輪の軸の上に置き、輪の面に半分沈む奥行きにする), 画面の中の傾き rad)
uniform vec4 uTy4B[6]; // 4次元: 行ごとに (窓の始まりの点, 窓の始まり(字高の何倍か。流れる), 奥行きの振れ rad, 見えている半分の長さ(入りで真ん中から伸びる))
uniform vec4 uTy4S;  // 4次元: (窓に入る点の数, 点の総数, 窓の半分の長さ(字高の何倍か), 文の全長)
uniform highp sampler2D uTyFld; // クラドニ・芽: 画面に組んだ和文までの距離の絵(R = 距離 ÷ DMAX、GB = 距離が増える向き、A = 墨)
uniform vec4 uTyChl;  // クラドニ・芽: (前の鳴り方での字の重み, 次の鳴り方での字の重み, 字へ行く砂の範囲(墨からの距離 px), DMAX px)
uniform vec4 uTyChl2; // クラドニ・芽: (字画のそばで式を差し替える幅 b(px), 字の砂が 節の線へ引かれる度合い(0 = 字のまま / 1 = ほぼ節の線), 指で字がほどける強さ, 字へ行った砂の粒の大きさの倍率)
uniform vec4 uTyGk;   // 網: (出すか, 字の数, 1周あたりの段の数, 縁に残す粒の割合 0..1)
uniform vec4 uTyGk2;  // 網: (字の升の大きさ ÷ 穴の半径, 画面より大きい穴で 縁に残す割合, 字の傾き rad, 段ごとの傾きの振れ rad)
uniform vec4 uTyGr;   // 芽: (下の行ほど 字へ行く根を減らす度合い, 字の根の毛の長さ px, 出すか(既定は出さない。確認用 window.__morph.typ.grOn = 1), -)
uniform vec4 uTy4R;  // 4次元: (-, 残す割合(出で点線になって消える), 線の太さの倍率, 字画に沿う線の半分の長さ(字高に対する割合))
#endif
#ifdef END3D
// 網の別の版(?end=3d。2026-12-01 本人「終盤が 2D 的で弱い」「感覚的に 4次元を 3次元に落とし込んだ図形に」): 120胞体の骨組みを 中から見る。ピントのぼけ。
// **既定では この #ifdef の中は 1文字も使われない**(JS が ?end=3d の時だけ #define END3D を入れる。TY_FORM と同じやり方)。
// 頂点シェーダーが読む絵は 増やしていない: 辺と頂点の表は、この場面の間 使っていない uGask(網の輪の表)に入れてある
uniform vec4 uE3R[4]; // 4次元の回り(4×4 の行列の 行ごと)
uniform vec4 uE3C;    // (視点の位置 D(立体射影した空間で、原点からの距離), 焦点距離 px, ピントの合う深さ, 絞りの半径)
uniform vec4 uE3P;    // (骨の半径(3次元球面の上の角度 rad), 絵の中心の ずれ x, y(px), 骨+ぼけの 半分の幅の上限 px)
uniform vec4 uE3Q;    // (頂点の丸の半径 ÷ 骨の半径(0 = 丸を出さない), ピントより奥の ぼけの半径の上限 px(奥の細かい網を 広く塗りすぎない), -, -)
float gE3 = 0.0;      // この粒が この版の骨か(main で 奥行きを そろえる)
// 第2版(?end=3d。第1版は ?end=3d1): 奥へ進み続ける + 線の質を ほかの場面に そろえる(細い線と、砂の粒)。uE3M.x < 1.5 の時は 第1版の式のまま
uniform vec4 uE3M;    // (版 1 / 2, 粒の半径 px, 線が消えはじめる ぼけの半径 px, 線が消えきる ぼけの半径 px)
uniform vec4 uE3W;    // (砂の帯の幅 ÷ 骨の本当の幅, 線の半分の幅の基準 px, 最小, 最大)。線の幅 = 基準 × √(本当の幅 ÷ 基準) を 最小〜最大に収める(線は いつも細い。太さは 砂の帯で出す)
uniform vec4 uE3F;    // (霧の始まる奥行き, 霧で消えきる奥行き, 1 = なめらかな ぼけ(見比べ用)/ 0 = 粒が散る ぼけ, 粒の散る半径の倍率)
// 第3版(?end=3d。第2版は ?end=3d2): 骨 = 筒の輪郭(両側の縁の 2本の硬い細い線)。中は塗らない。uE3M.x > 2.5 の時だけ
uniform vec4 uE3O;    // (線の半分の幅 px, 節の丸の半径 ÷ 骨の半径(1 以上の時。1 = 骨と同じ太さの丸で 継ぎ目を閉じる)。0 = 丸を置かない, 1 = 隠線(骨の中を 地の色で抜いて 奥の線を隠す)/ 0 = 透ける, 1 = ピントの外で 線がほどけて粒が散る)
float gE3z = 0.0;     // この粒の奥行き(隠線の時だけ使う。ほかは 0 = どの骨も同じ奥行き)
// 第4版(2026-12-01 本人「隠す版かなぁ?これの陰影に 粒子というか Particle 系の表現使うとか?」): 隠す版の筒に、粒(点描)で陰影を付ける。粒は 画素シェーダーが 筒の上の座標から出す(枚数は増やさない)
uniform vec4 uE3S;    // (筒の丸みの陰の効き, 奥行きの効き(正 = 手前が濃い / 負 = 奥が濃い), 継ぎ目の近くの効き, 1 = 粒が 輪郭の外へ こぼれる)。全部 0 = 陰影なし(第3版の隠す版と同じ絵)
uniform vec4 uE3T;    // (粒の升の大きさ px, 粒の半径 px, 粒を置く骨の 半分の幅の下限 px, 骨の長さ(骨の半径の何倍か))
uniform vec4 uE3U;    // 光と陰の付け方: (2 = 視線ごとに決まった向きの光(uE3L = 右・上・手前の成分)/ 1 = 入れ子の芯に置いた点の光 / 0 = 視点の座標で決まった向きの平行の光(uE3L), 0 = 前の全面の粒 / 1 = 影の側だけ・明暗の境目が いちばん濃い / 2 = 影の側だけ・輪郭の縁が いちばん濃い, 影の中の いちばん薄い所の濃さ, 1 = 陰の段の直し(継ぎ目の玉の中を 骨が通り抜ける・縮みの度合いを 端ごとに))
uniform vec4 uE3L;    // 平行の光の来る向き(視点の座標。x 右・y 上・z 手前)
// 奥(2026-12-02。?end=3d の道の版。&deep=0 で 使わない = uE3J.w が 0): uE3K = (芯の点 x, y px, 写しの縮み, 写す輪の内側の半径 ÷ 穴の半径 A)/ uE3J = (穴の半径 px, 筒が細りはじめる 見かけの倍率, 線 1本になる倍率, 線が消える倍率)(倍率 = e3Gr。芯より奥の側で、同じ視線の上の いちばん小さい見かけの 何倍か)
uniform vec4 uE3K;
uniform vec4 uE3J;
#endif
out vec2 vQ; out vec2 vUV; out vec2 vCell; out vec2 vShape; out vec2 vRib;
out vec4 vMix;  // x: 丸さ / y: 不透明さ(1 = ふつうに重なる, 0 = 光として足す) / z: 線を引くか / w: 表(+) か 裏(-)
out vec4 vLit;  // x: 明るさ / y: 艶 / z: 写真の色を使う割合 / w: 糸の膨らみ
out vec4 vAlt;  // rgb: 写真を使わないときの色
out vec3 vTint; // 写真に掛ける色
out vec3 vLine; // 線の色
out float vPar;  // 立体写真の強さ
out vec2 vScr;   // 画面での位置(px)
out float vTrans; // 紙の裏から光が当たっている度合い
out vec4 vGl;     // xyz: 面の向き / w: ガラスとして塗る割合(ガラスの帯)
out float vClear; // 透明なガラスの割合
out vec3 vTy;      // 管に刷る字(試し ?type=mix): 管に沿う位置(0〜1)・管を巻く角・何本めの管か(負 = 刷らない)
#ifdef MB4
// (試作 ?mb=1。2026-12-05 本人「試作の表現自体はいいと思う。試しに他にも組み込んでみて」)全場面の 動きのブラー。?sp=3(銀河だけ)と同じ方式: 粒ごとに いま(t)と 少し前(t − dt)の位置を 同じ式で求め、差を 速さの面に書く
uniform vec4 uMq;   // x = 1 で 速さの面を描く / y = さかのぼる 展開の秒 / z = さかのぼる 実際の秒(uTime で動く物の分)/ w = 1 で 少し前の形も求める
uniform vec4 uMq2;  // x = 道の外へ広げる幅(CSS px)/ y = 動きの長さの上限(CSS px)/ z = 間引く数 / w = 動きに掛ける倍率(切り替わりの直後に さかのぼりを縮めた分を 戻す)
uniform vec4 uMq3;  // x = 粒の大きさを 道の幅に足す上限(CSS px)/ y = 上限の何倍を超えたら 書かないか(場面の切り替わりで 飛んだ粒)/ z = これより長い線(中心から端まで CSS px)は書かない / w = -
uniform vec4 uMqR;  // 少し前の値との差(JS が 毎コマ 積み重ねて動かしている値): xyz = 4次元の回り(uRot4)/ w = クラインの流れの深さ(uKl.z)
uniform vec4 uMqC;  // 少し前の値との差: 4次元の輪の 切る面(uCut4)
uniform vec4 uMqG;  // 少し前の値との差: 網の潜る深さ(uGaskN の y・z)
float gMbS = 0.0, gMbR = 0.0, gMbK = 0.0; // 少し前の形を求める間だけ、時刻と JS の値を ずらす(既定のシェーダーには この行も 下の6行も入らない)
#define uDev (uDev + vec2(gMbS, 0.0))
#define uTime (uTime + gMbR)
#define uRot4 (uRot4 + gMbK * uMqR.xyz)
#define uKl (uKl + vec3(0.0, 0.0, gMbK * uMqR.w))
#define uCut4 (uCut4 + gMbK * uMqC)
#define uGaskN (uGaskN + gMbK * uMqG)
uniform vec4 uMq4;  // x = 露光の全部と 短い方の比(K。?nav=1)/ y = 1 で 露光の全部の形も求め、揺れだけの粒の残像を抑える
uniform vec4 uMqO;  // 少し前の値との差: 機材の移り・分解・回す角・傾き(uObjM)
uniform vec4 uMqV;  // 少し前の値との差: 視点のずれ(uCam)・傾き(uTilt)
#define uObjM (uObjM + gMbK * uMqO)
#define uCam (uCam + gMbK * uMqV.xy)
#define uTilt (uTilt + gMbK * uMqV.zw)
#endif
const float Mf = ${M}.0;
const int Mi = ${M};
const int NVi = ${NV};
const float HOLD = ${HOLD};
const float RAMP = ${RAMP.toFixed(1)}; // つなぎ方 4 の継ぎ目の長さ(跡の数)
const float SP = ${SPREAD};
const float SEGf = ${SEG}.0;
const vec3 PAPER = vec3(0.957, 0.945, 0.918);
const vec2 AT = vec2(${ACOLS}.0, ${AROWS}.0);
float hsh(uint n){ n = (n << 13U) ^ n; n = n * (n * n * 15731U + 789221U) + 1376312589U; return float(n & 0x7fffffffU) / 2147483647.0; }
float hs2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec3 photo(float work, vec2 uv){
  vec2 c = vec2(mod(work, AT.x), floor(work / AT.x));
  return textureLod(uAtlas, (c + clamp(uv, vec2(0.004), vec2(0.996))) / AT, 0.0).rgb;
}
// 光から見て、床のどこに落ちるか(影の地図の位置)と、光からの近さ。
vec3 toShadow(vec3 p){
  float h = uLight.z;
  float z = min(p.z, h * 0.85);
  vec2 g = uLight.xy + (p.xy - uLight.xy) * h / (h - z);
  return vec3((g - uView * 0.5) / (uView * 2.0), 0.5 - z / (8.0 * uW));
}
float shadowAt(vec3 p){
  vec3 m = toShadow(p);
  vec2 uv = m.xy + 0.5;
  float s = 0.0;
  const float E = 1.4 / 1024.0;
  s += step(textureLod(uShadow, uv + vec2(E, 0.0), 0.0).r + 0.014, m.z);
  s += step(textureLod(uShadow, uv + vec2(-E, 0.0), 0.0).r + 0.014, m.z);
  s += step(textureLod(uShadow, uv + vec2(0.0, E), 0.0).r + 0.014, m.z);
  s += step(textureLod(uShadow, uv + vec2(0.0, -E), 0.0).r + 0.014, m.z);
  if (uSharp > 0.5) {
    // 入れ替えた並び: 影のふちを ぼかす(外側にもう一回り、8か所)。紙に落ちる影が、角ばった灰色の四角に見えていた。
    const float F = 5.0 / 1024.0;
    for (int k = 0; k < 8; k++) {
      float a = float(k) * 0.7854 + 0.39;
      s += step(textureLod(uShadow, uv + vec2(cos(a), sin(a)) * F, 0.0).r + 0.014, m.z);
    }
    return s / 12.0;
  }
  return s * 0.25;
}

// ---- 1枚の面について、どの表現でも使う値(main で決める)
int gI, gIu, gIv, gJ;
float gFr, gV, gTq, gVc, gUc, gAge, gHd, h1, h2, h3;
vec2 gP, gT, gN, gPq, gTq2, gNq;
vec4 gR1, gR2;
vec3 gX0, gC0;   // 帯の四隅と中心
vec2 gUVp;       // 帯の中心での、写真の位置
vec2 gUVb;       // 帯の四隅での、写真の位置
vec2 gUVs;       // 同じく、写真を帯に沿って貼る場合の位置
float gPhiQ;     // 立体の紙の傾き(この頂点の位置での値。跡と跡の間は なめらかにつなぐ)
float gPhiN;     // 同じく、となりの跡での値
int gJn;         // となりの跡
float gOk;       // となりの跡と つながっているか
float gFold;     // この面が、折り目の近くにあるか(立体の紙の試し)
float gYq;       // 折り目の効き(この頂点の位置での値)
float gFlen;     // その折り目の長さの半分
vec4 gF4;        // その折り目: 角の位置、折り目に直角な向き(角度)、角からの道のり

// ---- 表現の出力
struct O {
  float trans;  // 紙の裏から光が当たっている度合い(透けて見える刷りの濃さに使う)
  vec3 corner;  // 四隅のうち、この頂点
  vec3 centre;  // 面の中心
  vec3 col;     // 写真を使わないときの色
  float tex;    // 写真の色を使う割合
  vec3 tint;    // 写真に掛ける色
  vec2 shape;   // 丸や棒の大きさ(丸さ 1 のとき)
  float round;  // 丸さ
  float alpha;  // 1 = ふつうに重なる / 0 = 光として足す
  float lit;    // 明るさ
  float gloss;  // 艶
  float face;   // 表(+)か裏(-)
  float line;   // 帯のふちと作品の境目に線を引くか
  vec3 lineCol; // 線の色
  float ridge;  // 糸の膨らみ
  vec2 uv;      // 写真のどこを見せるか
  float work;   // どの作品の写真か
  float gate;   // 出てくる・消える大きさ(負なら、帯のふつうの決まりに従う)
  float par;    // 写真の奥行きで、平面の写真を立体に見せる強さ
  vec3 nrm;     // 面の向き(ガラスの帯だけが使う。画面の座標で)
  float glass;  // ガラスとして塗る割合(ガラスの帯だけ 1)
  float clear;  // 透明なガラス(中に写真が屈折して見える)の割合
};
O base(){
  O o;
  o.trans = 0.0;
  o.corner = gX0; o.centre = gC0; o.col = vec3(0.0); o.tex = 1.0; o.tint = vec3(1.0);
  o.shape = vec2(1.0); o.round = 0.0; o.alpha = 1.0; o.lit = 1.0; o.gloss = 0.0; o.face = 1.0;
  o.line = 0.0; o.lineCol = PAPER; o.ridge = 0.0;
  o.uv = gUVb; o.work = gR2.w; o.gate = -1.0; o.par = 0.0;
  o.nrm = vec3(0.0, 0.0, 1.0); o.glass = 0.0; o.clear = 0.0;
  return o;
}
// ---- LP: 縦に送ると、いまの絵の粒が、そのまま下の情報の面の枠線に組み直る(戻せば、もとの絵へ戻る)。
// 上の枠から先に組み上がる。粒ごとに出発を少しずらし、まっすぐではなく少し弧を描いて飛ぶ。
const vec3 LPC = vec3(0.69, 0.68, 0.661); // 枠線の色(紙色 72% を黒に重ねた色。下の HTML の線と同じ)
vec4 frT(int j){ return texelFetch(uFrm, ivec2(j % 256, j / 256), 0); }
float dTapAge(out vec2 at){ // いちばん新しいタップの何秒前か(なければ 99)
  float ag = 99.0; at = uView * 0.5;
  for (int i = 0; i < 4; i++) { float a = uTime - uShk[i].z; if (uShk[i].w > 0.0 && a >= 0.0 && a < ag) { ag = a; at = uShk[i].xy; } }
  return ag;
}
// 風の場(草と植物の間): JS が 画面を 16×10 のます目に分け、ますごとの「ばね」を動かして、枠線の画像の2行目に入れる。画面の位置で引く(ますの間は なめらかに)
vec2 dWind(vec2 s){
  vec2 g = clamp(s / uView * vec2(16.0, 10.0) - 0.5, vec2(0.0), vec2(15.0, 9.0));
  ivec2 i0 = ivec2(floor(g)), i1 = min(i0 + 1, ivec2(15, 9)); vec2 f = g - vec2(i0);
  vec2 a = texelFetch(uFrm, ivec2(i0.y * 16 + i0.x, 1), 0).xy, b = texelFetch(uFrm, ivec2(i0.y * 16 + i1.x, 1), 0).xy;
  vec2 c = texelFetch(uFrm, ivec2(i1.y * 16 + i0.x, 1), 0).xy, d = texelFetch(uFrm, ivec2(i1.y * 16 + i1.x, 1), 0).xy;
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
O lpMix(O o){
  int ns = int(uFrmN.x), tot = int(uFrmN.y);
  if (ns < 1 || tot < 1) return o;
  if (gI >= ${NU} * NVi - 4096) {
    // 紙の升目(白い紙・砂嵐の地): 飛ばさずに、その場で黒へ溶ける(升目のまま飛ぶと、白黒の市松になって散らかった)
    float f = smoothstep(0.0, 0.25, uFrmN.z);
    o.col *= 1.0 - f; o.tex *= 1.0 - f; o.tint *= 1.0 - f; o.lit *= 1.0 - f; o.alpha = 0.0;
    if (f > 0.02) o.trans = 0.0;
    if (f >= 1.0) o.corner = o.centre;
    return o;
  }
  int k = gI % tot;
  int lo = 0, hi = ns - 1;
  for (int it = 0; it < 9; it++) { if (lo >= hi) break; int mid = (lo + hi + 1) / 2; if (int(frT(mid * 2 + 1).x + 0.5) <= k) lo = mid; else hi = mid - 1; }
  vec4 S = frT(lo * 2), C = frT(lo * 2 + 1);
  float cnt = max(C.y, 1.0);
  float u = (float(k) - C.x + 0.5) / cnt;
  vec2 dv = S.zw - S.xy; float L = length(dv); vec2 dir = L > 1e-3 ? dv / L : vec2(1.0, 0.0);
  vec2 fy = vec2(0.0, uFrmN.w);
  vec2 tp = S.xy + dv * u + fy;
  float hr = hsh(uint(gI) * 13U + 5U);
  float d0 = 0.5 * clamp((tp.y - fy.y - 60.0) / max(uView.y - 60.0, 1.0), 0.0, 1.0) + 0.12 * hr;
  float x = clamp((uFrmN.z - d0) / 0.36, 0.0, 1.0);
  float e = x * x * (3.0 - 2.0 * x);
  // 送り始めの一瞬で、絵の全部が その場で細かい粒に砕ける。帯の切れ端(角丸の棒)や板のまま飛ばない(網 → 球と同じ決まり)
  float cr = smoothstep(0.0, 0.1, uFrmN.z);
  vec3 dust = vec3(aQ * 0.75, 0.0);
  vec3 off0 = mix(o.corner - o.centre, dust, cr);
  o.shape = mix(o.shape, vec2(0.75), cr); o.round = mix(o.round, 0.0, cr);
  if (e <= 0.0) { o.corner = o.centre + off0; return o; }
  vec3 cs = o.centre, ct = vec3(tp, 0.0);
  vec2 dm = ct.xy - cs.xy; float dl = length(dm);
  vec2 pr = dl > 1e-3 ? vec2(-dm.y, dm.x) / dl : vec2(0.0);
  vec3 cm = mix(cs, ct, 0.5) + vec3(pr * (hsh(uint(gI) * 7U + 11U) - 0.5) * 0.45 * dl, 0.0);
  float ie = 1.0 - e;
  vec3 c = ie * ie * cs + 2.0 * ie * e * cm + e * e * ct;
  float hl = max(0.9, L / cnt * 0.8);
  vec3 kt = vec3(dir * hl * aQ.x + vec2(-dir.y, dir.x) * 0.5 * aQ.y, 0.0);
  float es = smoothstep(0.0, 0.3, e); // 飛び立つとすぐに細い線の粒になる(紙の大きな升目のまま飛ばない)
  o.corner = c + mix(off0, kt, es);
  o.centre = c;
  o.col = mix(o.col, LPC, e);
  o.tex = mix(o.tex, 0.0, e); o.tint = mix(o.tint, vec3(1.0), e);
  o.shape = mix(o.shape, vec2(hl, 0.5), es); o.round = mix(o.round, 0.0, es);
  o.lit = mix(o.lit, 1.0, e); o.gloss = mix(o.gloss, 0.0, e); o.par = mix(o.par, 0.0, e);
  o.glass = mix(o.glass, 0.0, e); o.clear = mix(o.clear, 0.0, e); o.line = mix(o.line, 0.0, e); o.ridge = mix(o.ridge, 0.0, e);
  o.face = 1.0; o.trans = mix(o.trans, 0.0, step(0.02, e)); o.lineCol = LPC;
  if (e > 0.5) { o.alpha = 1.0; o.gate = 1.0; }
  return o;
}
// 向きのある細長い面(線・糸・札)
O ori(vec3 c, vec2 d, float L, float W, vec3 col){
  O o = base();
  vec2 e = vec2(-d.y, d.x);
  o.centre = c; o.corner = c + vec3(d * L * aQ.x + e * W * aQ.y, 0.0);
  o.col = col; o.tex = 0.0; o.shape = vec2(L, W);
  return o;
}
vec3 litBy(vec3 p, vec3 n){
  vec3 Ld = uLight - p; float dl2 = dot(Ld, Ld); vec3 L = Ld * inversesqrt(dl2);
  float R = max(uView.x, uView.y) * 0.55; float att = 1.0 / (1.0 + dl2 / (R * R));
  return vec3(max(dot(n, L), 0.0) * att, pow(max(dot(n, normalize(L + vec3(0.0, 0.0, 1.0))), 0.0), 30.0) * att, 0.0);
}
// 面の中心から、画面に正対した四角(または丸・棒)を作る。
O dotAt(vec3 c, vec2 hsz, vec3 col, float round, float alpha){
  O o = base();
  o.centre = c; o.corner = c + vec3(aQ * hsz, 0.0); o.col = col; o.tex = 0.0;
  o.shape = hsz; o.round = round; o.alpha = alpha;
  return o;
}

// 0 帯(アナログ): 平らな紙の帯。帯が窓になって、作品の写真が見える。
O sBand(){
  O o = base();
  o.line = 1.0;
  o.par = 1.0; // 帯のままでも、写真の中は立体に見える
  return o;
}
// 1 立体(アナログ): 床から浮いて、ねじれて波うつ紙。指の光を受けて、影を落とす。
// 紙の傾き(入れ替えた並び)は、跡ごとに先に計算して渡してある(下の bankPaper)。ここでは、それを読むだけ。
// 以前の版(元の並び)は、帯に沿って一定の割合でねじる。
float paperTw(float u, float phi){
  return uSharp < 0.5 ? u * uTwK + uTime * 0.4 : phi;
}
// 紙の高さ。入れ替えた並びでは、波を1つの周期にしない。床(高さ 0)より下には沈まない:
// 低い所では、平らな紙が床すれすれに寝る。立った所は、そのぶん持ち上がって、下のふちが床に乗る。
// (机に這うテープにした版は、本人「悪化した」。ねじれて浮く形に戻した。)
float paperZ(float u, float th){
  float zph = u * uZK - uTime * 0.6;
  if (uSharp < 0.5) return uW * (0.6 + 0.45 * sin(zph));
  return uW * (0.78 + 0.45 * sin(zph) + 0.28 * sin(zph * 0.37 + 1.7)) + 0.46 * uW * abs(sin(th));
}
// 折り目(試し): 急な折り返しでは、紙を折る。
// 紙は、自分の面の中では曲がれない。帯の向きを その場で変えるには、斜めに折って、裏を上にして進むしかない。
// 作り方: 折り目の線を通る、床に垂直な鏡を立てる。鏡の向こうへ はみ出した面は、鏡に映した位置へ移す。
// 鏡に映した形は、もとの形と寸法が同じなので、紙は伸びも縮みもしない(ねじれていても、そのまま成り立つ)。
// 面は1枚ごとに「映す・映さない」を決め、折り目の線で切りそろえる(線をまたぐ面は、となりと重ねて すき間を埋める)。
vec3 foldPt(vec3 X, vec2 cp, float g, float on, bool mirror, bool top, out float slope){
  float q = dot(X.xy - gF4.xy, cp);
  float q2 = max(mirror ? -q : q, 0.0);
  X.xy += (q2 - q) * cp * g * on;
  // 折って重なった側(上になる側)は、折り目から少し浮く。折り目は、鋭い筋ではなく、小さな丸みになる。
  slope = 0.0;
  if (top) {
    float t = q2 / (0.22 * uW);
    float off = 1.0 - smoothstep(0.9 * uW, 1.8 * uW, q2);
    X.z += 0.18 * uW * smoothstep(0.0, 1.0, t) * off * g;
    slope = 0.18 * g * off * 6.0 * t * (1.0 - min(t, 1.0)) / 0.22;
  }
  return X;
}
O sSolid(){
  O o = base();
  vec2 cP = gPq; vec2 cN = gNq; vec2 cT = gTq2;
  vec2 mP = gP; vec2 mT = gT;
  float thq = gPhiQ;
  bool own = false;
  if (gFold > 0.5) {
    // 紙の芯: 折り目のまわりでは、折る前後の腕を まっすぐにしたもの(3行目)。
    vec4 c0 = texelFetch(uPath, ivec2(gJ, 3), 0);
    mP = c0.xy; mT = c0.zw;
    own = gF4.w > 0.0;
    vec4 Fn = texelFetch(uPath, ivec2(gJn, 4), 0);
    bool across = Fn.w < 1e5 && distance(Fn.xy, gF4.xy) < 0.01 && (Fn.w > 0.0) != own;
    if (gOk > 0.5 && !across) {
      vec4 cn = texelFetch(uPath, ivec2(gJn, 3), 0);
      cP = mix(c0.xy, cn.xy, abs(gTq)); cT = normalize(mix(c0.zw, cn.zw, abs(gTq)) + vec2(1e-5, 0.0));
    } else {
      // となりが折り目の向こう側: 混ぜずに、自分の腕を まっすぐ延ばす(折り目の先は、あとで鏡に映る)。
      cP = c0.xy + c0.zw * gTq * uDp; cT = c0.zw;
      int jo = gTq < 0.0 ? (gJ + 1 == Mi ? 0 : gJ + 1) : (gJ == 0 ? Mi - 1 : gJ - 1);
      vec4 o1 = texelFetch(uPath, ivec2(jo, 1), 0);
      float d = o1.w > 0.5 ? (gTq < 0.0 ? o1.x - gR1.x : gR1.x - o1.x) : 0.0;
      thq = gR1.x + clamp(d, -0.3, 0.3) * gTq;
    }
    cN = vec2(-cT.y, cT.x);
  }
  float th = paperTw(gUc, thq);
  float cs = cos(th); float sn = sin(th);
  float zph = gUc * uZK - uTime * 0.6;
  float zc = paperZ(gUc, th);
  o.corner = vec3(cP + cN * gVc * uW * cs, zc + gVc * uW * sn);
  float thc = paperTw(float(gJ) + gFr, gR1.x);
  vec2 mN = vec2(-mT.y, mT.x);
  o.centre = vec3(mP + mT * (gFr - 0.5) * uDp + mN * gV * uW * cos(thc), paperZ(float(gJ) + gFr, thc) + gV * uW * sin(thc));
  vec3 nrm = normalize(vec3(-cN * sn, cs) - vec3(cT, 0.0) * ((cos(zph) * 0.45 + uSharp * 0.28 * 0.37 * cos(zph * 0.37 + 1.7)) * uW * uZK / uDp) * cs);
  if (gFold > 0.5) {
    vec2 cp = vec2(cos(gF4.z), sin(gF4.z));
    // 折り目は、帯を横切る長さしかない。線の延長の向こうにある面は、折り目とは関係がない(帯が、別の所で線をまたいだだけ)。
    float on = step(abs(dot(o.centre.xy - gF4.xy, vec2(-cp.y, cp.x))), gFlen * 1.15);
    bool mirror = on > 0.5 && dot(o.centre.xy - gF4.xy, cp) < 0.0;
    bool top = own != mirror;
    float slope; float s2;
    o.corner = foldPt(o.corner, cp, gYq, on, mirror, top, slope);
    o.centre = foldPt(o.centre, cp, gR1.y, on, mirror, top, s2);
    if (mirror && gR1.y > 0.5) { nrm.xy -= 2.0 * dot(nrm.xy, cp) * cp; nrm = -nrm; }
    nrm = normalize(nrm - vec3(cp * slope * sign(nrm.z + 1e-4), 0.0));
  }
  o.face = nrm.z;
  vec3 nn = o.face < 0.0 ? -nrm : nrm;
  vec3 Ld = uLight - o.corner;
  float dl2 = dot(Ld, Ld);
  vec3 L = Ld * inversesqrt(dl2);
  float R = max(uView.x, uView.y) * 0.55;
  float att = 1.0 / (1.0 + dl2 / (R * R));
  float sh = uPass < 0.5 ? shadowAt(o.corner) : 0.0;
  float dif = max(dot(nn, L), 0.0);
  float spc = pow(max(dot(nn, normalize(L + vec3(0.0, 0.0, 1.0))), 0.0), 36.0);
  float rim = pow(1.0 - abs(nn.z), 3.0);
  o.lit = 0.09 + (1.45 * dif * att + 0.1 * rim) * (1.0 - 0.82 * sh);
  // 入れ替えた並びでは、影の側を真っ黒に落とさない(上を向いた面ほど、空の明るさを受ける)。
  o.gloss = 0.4 * spc * att * (1.0 - sh);
  if (uSharp > 0.5 && uMap > 0.5) o.uv = gUVs;
  if (uSharp > 0.5) {
    // 紙として照らす(入れ替えた並び)。
    // ・光は、面の向きが少し外れても回り込む(紙は表面で光が散るので、陰の境目がやわらかい)。
    // ・光が裏から当たっている面は、紙を透けてきた光で、ほの明るい。
    // ・つやは、ほとんど無い(樹脂の板のような、鋭い照り返しを出さない)。
    float wrap = max((dot(nn, L) + 0.3) / 1.3, 0.0);
    float back = max(dot(-nn, L), 0.0);
    // 光の配分(2回目)。1回目は、指の光だけが頼りで、全体が暗く、指から遠い所と陰が黒く沈み、写真の色がくすんでいた。
    // ・部屋の明るさ(どこにも届く光)を大きく取る。こちらを向いた面は、それだけで写真の色が出る。
    // ・指の光は、その上に乗る「向きと近さ」の差。遠くでも消えきらない。
    // ・影は、黒く塗りつぶさない(紙は まわりの光を拾う)。
    float room = 0.52 + 0.12 * (nn.z * 0.5 + 0.5);
    float near = 0.4 + 0.6 * att;
    o.lit = room + (0.6 * wrap * near + 0.05 * rim) * (1.0 - 0.6 * sh) - 0.12 * sh + 0.3 * back * near;
    o.trans = smoothstep(0.05, 0.6, back) * near;
    o.gloss = 0.06 * pow(max(dot(nn, normalize(L + vec3(0.0, 0.0, 1.0))), 0.0), 7.0) * att * (1.0 - sh);
  }
  o.line = 1.0;
  return o;
}
// 2 粒子(デジタル): 描いた線に沿って流れる、撚った光の束。
O sParticle(){
  float sj = float(gJ) + gFr;
  float sr = mod(sj + uTime * mix(6.0, 24.0, h2), Mf);
  int ja = int(floor(sr)); int jb = ja + 1 == Mi ? 0 : ja + 1;
  float ff = sr - floor(sr);
  vec4 a0 = texelFetch(uPath, ivec2(ja, 0), 0);
  vec4 a1 = texelFetch(uPath, ivec2(ja, 1), 0);
  vec4 a2 = texelFetch(uPath, ivec2(ja, 2), 0);
  vec4 b0 = texelFetch(uPath, ivec2(jb, 0), 0);
  float bw = texelFetch(uPath, ivec2(jb, 1), 0).w;
  float contig = a1.w * bw * step(distance(a0.xy, b0.xy), uDp * 1.6);
  vec2 Pp = mix(a0.xy, b0.xy, ff * contig);
  vec2 Tp = normalize(mix(a0.zw, b0.zw, ff * contig) + vec2(1e-5, 0.0));
  vec2 Np = vec2(-Tp.y, Tp.x);
  float ageA = mod(uK - 1.0 - float(ja), Mf);
  float alive = a1.w * smoothstep(Mf, Mf - 22.0, ageA) * smoothstep(0.0, 0.2, uTime - a1.z);
  float sid = floor(float(gIv) / 4.0);
  float stray = h1 < 0.1 ? 1.0 : 0.0;
  float amp = mix(mix(0.22, 1.0, fract(sid * 0.618)), 0.4 + 2.2 * h3, stray) + (h3 - 0.5) * 0.07;
  float ang = sr * mix(mix(0.17, 0.33, fract(sid * 0.37)), 0.1 + 0.4 * h2, stray) + sid * 0.5236 + h2 * 6.283 * stray + uTime * 0.45;
  vec2 pl = Pp + Np * (uW * 0.5 * amp * sin(ang));
  vec3 c = vec3(pl, uW * 0.5 * amp * cos(ang));
  vec2 dpn = uPen.xy - c.xy; float dln = length(dpn) + 1.0;
  float sw = uPen.z * exp(-dln * dln / (uW * uW * 3.0));
  c.xy += (vec2(-dpn.y, dpn.x) * 0.9 + dpn * 0.35) / dln * uW * 0.8 * sw;
  float r = mix(0.8, 1.9, h2 * h2) * (1.0 + sw);
  float aspA = uAsp[int(a2.w)];
  vec3 pc = photo(a2.w, 0.5 + (pl - a2.xy) / vec2(a2.z, a2.z / aspA));
  pc = (pc * 0.9 + 0.05) * mix(0.1, 0.24, h1) * alive;
  O o = dotAt(c, vec2(r), pc, 1.0, 0.0); o.gate = 1.0;
  return o;
}
// 3 浮き彫り(アナログとデジタルの間): 帯の表面が、写真の奥行きの分だけ盛り上がり、指の光を受ける。
O sRelief(){
  O o = base();
  vec2 cell = vec2(mod(gR2.w, AT.x), floor(gR2.w / AT.x));
  float asp = uAsp[int(gR2.w)];
  vec2 uv = clamp(0.5 + (gX0.xy - gR2.xy) / vec2(gR2.z, gR2.z / asp), vec2(0.004), vec2(0.996));
  float e = 0.012;
  float d = textureLod(uDAtlas, (cell + uv) / AT, 0.0).r;
  float dx = textureLod(uDAtlas, (cell + clamp(uv + vec2(e, 0.0), 0.004, 0.996)) / AT, 0.0).r - d;
  float dy = textureLod(uDAtlas, (cell + clamp(uv + vec2(0.0, e), 0.004, 0.996)) / AT, 0.0).r - d;
  float H = uW * 0.9;
  float lift = uW * 0.12 + d * H;
  o.corner.z = lift; o.centre.z = uW * 0.12 + textureLod(uDAtlas, (cell + clamp(gUVp, 0.004, 0.996)) / AT, 0.0).r * H;
  vec3 n = normalize(vec3(-dx * H / (e * gR2.z), -dy * H / (e * gR2.z / asp), 1.0));
  vec3 Ld = uLight - o.corner;
  float dl2 = dot(Ld, Ld);
  vec3 L = Ld * inversesqrt(dl2);
  float R = max(uView.x, uView.y) * 0.55;
  float att = 1.0 / (1.0 + dl2 / (R * R));
  o.lit = 0.18 + 1.35 * max(dot(n, L), 0.0) * att;
  o.gloss = 0.25 * pow(max(dot(n, normalize(L + vec3(0.0, 0.0, 1.0))), 0.0), 30.0) * att;
  o.line = 1.0;
  return o;
}
// 4 リソグラフ(アナログ): 紙の帯に、蛍光ピンクと青の2色の網点が、少しずれて刷られる。
O sRiso(){
  float cell = uW / float(NVi) * 3.2;
  int k = (gIu % 3) * 3 + (gIv % 3);
  if (k != 1 && k != 5) {
    O o = base();
    o.tex = 0.0; o.col = vec3(0.95, 0.925, 0.87) * (0.97 + 0.05 * h1); o.corner.z -= 1.0; o.centre.z -= 1.0;
    return o;
  }
  vec3 pc = photo(gR2.w, gUVp);
  bool pink = k == 1;
  float amt = pink ? 1.0 - pc.g * 0.9 : 1.0 - pc.r * 0.85;
  vec2 mis = pink ? vec2(2.2, 1.2) : vec2(-1.6, -2.0);
  vec3 ink = pink ? vec3(1.0, 0.28, 0.6) : vec3(0.0, 0.45, 0.78);
  vec3 c = gC0 + vec3(mis, pink ? 0.6 : 0.4);
  return dotAt(c, vec2(cell * 0.62 * sqrt(clamp(amt, 0.0, 1.0)) + 0.2), ink * (0.94 + 0.06 * h2), 1.0, 1.0);
}
// 5 フィルム(アナログ): 帯が35mmフィルムになる。ふちに送り穴、作品ごとにコマの境目。少し揺れる。
O sFilm(){
  O o = base();
  vec2 weave = gN * sin(uTime * 13.0 + floor(uTime * 6.0)) * 0.8;
  o.corner.xy += weave; o.centre.xy += weave;
  float av = abs(gVc);
  if (av > 0.34) {
    float m = mod(gUc, 4.0);
    bool hole = av > 0.38 && av < 0.47 && m > 1.1 && m < 2.9;
    o.tex = 0.0;
    o.col = hole ? vec3(0.0) : vec3(0.23, 0.11, 0.04) * (0.9 + 0.2 * h1);
  } else {
    o.tint = vec3(1.08, 0.97, 0.82);
    o.lit = 0.92;
  }
  o.line = 1.0; o.lineCol = vec3(0.05, 0.03, 0.02);
  return o;
}
// 6 刺繍(アナログ): 帯が、斜めに渡した糸の目になる。糸は写真の色。
O sStitch(){
  if ((gIu % 2) == 1 || (gIv % 2) == 1) return dotAt(gC0, vec2(0.0), vec3(0.0), 0.0, 1.0);
  float side = (gIv / 2) % 2 == 0 ? 1.0 : -1.0;
  float a = 0.62 * side;
  vec2 d = gT * cos(a) + gN * sin(a);
  vec2 e = vec2(-d.y, d.x);
  float L = uDp * 1.15; float Wd = uW / float(NVi) * 1.25;
  vec3 pc = photo(gR2.w, gUVp);
  pc = mix(pc, vec3(dot(pc, vec3(0.3, 0.59, 0.11))), 0.15) * (0.85 + 0.25 * h1);
  O o = dotAt(gC0 + vec3(0.0, 0.0, 1.0 + h2), vec2(L, Wd), pc, 1.0, 1.0);
  o.corner = o.centre + vec3(d * L * aQ.x + e * Wd * aQ.y, 0.0);
  o.ridge = 1.0;
  return o;
}
// 7 ピクセル(デジタル): 帯が、粗い升目に揃い、色の段数が減る。
O sPixel(){
  float g = uW / 4.5;
  vec2 cc = (floor(gC0.xy / g) + 0.5) * g;
  vec3 pc = photo(gR2.w, gUVp);
  pc = floor(pc * 4.0 + 0.5) / 4.0;
  float lift = hs2(floor(gC0.xy / g) + floor(uTime * 2.0)) > 0.93 ? g * 0.35 : 0.0;
  return dotAt(vec3(cc + vec2(0.0, -lift), lift * 0.5), vec2(g * 0.46), pc, 0.0, 1.0);
}
// 8 点群(デジタル): 立体の帯の形が、点の群れとして測られる。走査の光が通る。
O sScan(){
  float thc = (float(gJ) + gFr) * uTwK + uTime * 0.4;
  vec3 c = vec3(gP + gT * (gFr - 0.5) * uDp + gN * gV * uW * cos(thc), uW * (0.6 + 0.45 * sin((float(gJ) + gFr) * uZK - uTime * 0.6)) + gV * uW * sin(thc));
  float sweep = mod(uTime * 0.45, 1.6) - 0.3;
  float pos = dot(c.xy / uView, normalize(vec2(1.0, 0.35)));
  float band = exp(-pow((pos - sweep) * 18.0, 2.0));
  vec3 pc = photo(gR2.w, gUVp);
  float l = dot(pc, vec3(0.3, 0.59, 0.11));
  // 色は付け替えない(以前は青緑)。写真の色のまま、点の列になる。走査の光が通る所だけ白く光る。
  vec3 col = mix(pc * 1.05 + 0.02, vec3(1.0), band * 0.85);
  bool on = (gIu % 2) == 0;
  return dotAt(c, vec2(on ? 0.8 + band * 0.8 : 0.0), col, 1.0, 1.0);
}
// 9 グリッチ(デジタル): 帯の塊が、ずれる・色が割れる・止まる。
O sGlitch(){
  O o = base();
  float tq8 = floor(uTime * 9.0);
  vec2 blk = vec2(floor(gUc / 7.0), floor((gVc + 0.5) * 5.0));
  float r = hs2(blk + tq8 * 0.37);
  if (r > 0.72) {
    vec2 sh = gT * (r - 0.72) * uW * 4.0 * (hs2(blk + 3.1) > 0.5 ? 1.0 : -1.0);
    o.corner.xy += sh; o.centre.xy += sh;
  }
  float r2 = hs2(blk * 1.7 + tq8 * 0.11);
  if (r2 > 0.86) o.tint = r2 > 0.93 ? vec3(1.6, 0.15, 0.25) : vec3(0.1, 1.2, 1.4);
  if (r2 < 0.05) { o.tex = 0.0; o.col = vec3(hs2(blk) > 0.5 ? 0.95 : 0.0); }
  return o;
}

// ---- ここから、実例を帯に落とし込んだ表現(第1弾)
// 写真を1枚ずつの札にして、軌跡に並べる。upright: 正立して重なる / それ以外: 軌跡の向きに沿う。
O card(float K, float S, float upright, float zw){
  float k = floor(float(gIu) / K);
  int jc = int(k * K * 0.5) % Mi;
  vec4 c0 = texelFetch(uPath, ivec2(jc, 0), 0);
  vec4 c1 = texelFetch(uPath, ivec2(jc, 1), 0);
  vec4 c2 = texelFetch(uPath, ivec2(jc, 2), 0);
  if (c1.w < 0.5) { c0.xy = uPen.xy; c0.zw = vec2(1.0, 0.0); }
  float hk = fract(sin(k * 12.9898 + 4.1) * 43758.5453);
  float ra = (hk - 0.5) * 0.5;
  vec2 d = mix(normalize(c0.zw + vec2(1e-5, 0.0)), vec2(cos(ra), sin(ra)), upright);
  d = normalize(d);
  vec2 e = vec2(-d.y, d.x);
  float asp = uAsp[int(c2.w)];
  vec2 sz = asp > 1.0 ? vec2(S, S / asp) : vec2(S * asp, S);
  float u = (float(gIu) - k * K + 0.5 + aQ.x * 0.5) / K;
  float v = gVc + 0.5;
  float uc = (float(gIu) - k * K + 0.5) / K;
  float vc = gV + 0.5;
  float ageC = mod(uK - 1.0 - float(jc), Mf);
  float z = zw * sin(k * 0.7 - uTime * 2.2) + 2.0 * (1.0 - ageC / Mf);
  O o = base();
  o.corner = vec3(c0.xy + d * (u - 0.5) * sz.x + e * (v - 0.5) * sz.y, z);
  o.centre = vec3(c0.xy + d * (uc - 0.5) * sz.x + e * (vc - 0.5) * sz.y, z);
  o.uv = vec2(u, v); o.work = c2.w;
  o.gate = c1.w * smoothstep(0.0, 0.25, uTime - c1.z) * smoothstep(Mf, Mf - 30.0, ageC);
  return o;
}
// 10 札の蛇: 写真が1枚ずつの札になって、軌跡の向きに並び、波うつ。
O sSnake(){ return card(40.0, 20.0 * uDp * 0.82, 0.0, uW * 0.35); }
// 11 置いていく写真: 通った所に、写真が少し傾いて重なりながら置かれていく。
O sStamp(){ return card(28.0, 14.0 * uDp * 2.1, 1.0, 0.0); }
// 12 画素の落下: 古い所から、写真が大きな画素の箱に割れて、回りながら落ちる。
O sVoxel(){
  // 画素の雨: 写真が升目に揃った四角い画素になり、列ごとに順に、まっすぐ落ちて、下に積み上がる。回らない、デジタルの落ち方。
  if ((gIu % 3) != 0 || (gIv % 6) != 0) return dotAt(gC0, vec2(0.0), vec3(0.0), 0.0, 1.0);
  float g = uW / float(NVi) * 6.0;
  vec2 cell = floor(gC0.xy / g);
  vec2 snap = (cell + 0.5) * g;
  float delay = fract(cell.x * 0.137) * 0.35;
  float t = clamp((gHd - 0.18 - delay) / 0.4, 0.0, 1.0);
  float stackH = floor(fract(sin(cell.x * 12.7) * 4375.5) * 7.0 + 1.0) - floor(h1 * 3.0);
  float land = uView.y - g * (0.5 + max(stackH, 0.0));
  float y = mix(snap.y, max(snap.y, land), t * t);
  vec3 pc = photo(gR2.w, gUVp);
  pc = floor(pc * 6.0 + 0.5) / 6.0;
  return dotAt(vec3(snap.x, y, 0.0), vec2(g * 0.47), pc, 0.0, 1.0);
}
// 13 塵になる: 先は帯のまま。古い所から、細かな塵になって、舞い上がって消える。
O sDust(){
  float t = clamp((gHd - 0.25) / 0.6, 0.0, 1.0);
  if (t <= 0.0) { O o = base(); o.line = 1.0; return o; }
  vec2 sw = vec2(sin(gC0.y * 0.02 + uTime * 1.3 + h1 * 6.0), cos(gC0.x * 0.02 + uTime * 1.1 + h2 * 6.0));
  vec3 c = gC0 + vec3(sw * uW * 1.2 * t + vec2((h2 - 0.2) * uW * 2.5, -uW * 5.0 * (0.4 + h3)) * t * t, uW * t * h1 * 2.0);
  vec3 pc = photo(gR2.w, gUVp);
  pc = mix(pc, vec3(1.0, 0.62, 0.3) * 1.4, smoothstep(0.0, 0.25, t) * (1.0 - smoothstep(0.25, 0.6, t)) * 0.7);
  float r = mix(uW / float(NVi) * 0.9, 0.6, t) * (0.6 + 0.8 * h2);
  return dotAt(c, vec2(r), pc * (1.0 - t * 0.6), 1.0, 1.0);
}
// 14 蛇腹: 帯が、等間隔に山と谷に折られる。指の光で、山の面と谷の面の明るさが違う。
O sFold(){
  O o = base();
  float P = 7.0;
  float ph = fract(gUc / P);
  float tri = 1.0 - abs(ph * 2.0 - 1.0);
  float A = uW * 0.55 * (0.6 + 0.4 * sin(uTime * 0.8 + gUc * 0.02));
  o.corner.z = tri * A;
  float phc = fract((float(gJ) + gFr) / P);
  o.centre.z = (1.0 - abs(phc * 2.0 - 1.0)) * A;
  float sl = (ph < 0.5 ? 1.0 : -1.0) * 2.0 * A / (P * uDp);
  vec3 n = normalize(vec3(-gTq2 * sl, 1.0));
  vec3 l = litBy(o.corner, n);
  o.lit = 0.15 + 1.4 * l.x; o.gloss = 0.3 * l.y;
  o.line = 1.0;
  return o;
}
// 15 棒の街: 写真の明るさが、そのまま縦の棒の高さになる。
O sBars(){
  if ((gIu % 2) != 0 || (gIv % 4) != 0) return dotAt(gC0, vec2(0.0), vec3(0.0), 0.0, 1.0);
  vec3 pc = photo(gR2.w, gUVp);
  float l = dot(pc, vec3(0.3, 0.59, 0.11));
  float len = uW * (0.1 + 0.85 * l * l) * (0.85 + 0.3 * sin(uTime * 3.0 + gUc * 0.3));
  vec3 c = gC0 + vec3(0.0, -len, 0.0);
  O o = ori(c, vec2(0.0, 1.0), len, uDp * 0.42, pc * 1.1);
  return o;
}
// 16 糸に分かれる: 帯が、細い糸の束にほどけ、1本ずつ別々に揺れる。
O sThreads(){
  // 房になってほどける: 帯の縦糸がほどけ、帯から下へ垂れ下がる房になって、揺れる。
  if ((gIu % 4) != 0) return dotAt(gC0, vec2(0.0), vec3(0.0), 0.0, 1.0);
  float len = uW * (0.6 + 3.2 * smoothstep(0.05, 0.7, gHd)) * (0.7 + 0.6 * h2);
  float s = clamp(gV + 0.5, 0.0, 1.0);
  vec2 top = gP + gN * (-0.5) * uW;
  float sway = sin(uTime * 1.7 + float(gIu) * 0.05) * uW * 0.5 * s * s;
  vec2 c = top + vec2(sway, len * s);
  vec3 pc = photo(gR2.w, gUVp);
  O o = ori(vec3(c, 0.0), vec2(0.0, 1.0), len / float(NVi) * 0.6, uDp * 0.7, pc * 1.05);
  return o;
}
// 17 奥行きの点: 写真の奥行きの分だけ、点が浮いた立体の点群になる。視点が少し回る。
O sDepth(){
  if ((gIu % 2) != 0 || (gIv % 2) != 0) return dotAt(gC0, vec2(0.0), vec3(0.0), 0.0, 1.0);
  vec2 cell = vec2(mod(gR2.w, AT.x), floor(gR2.w / AT.x));
  float dd = textureLod(uDAtlas, (cell + clamp(gUVp, 0.004, 0.996)) / AT, 0.0).r;
  float ang = sin(uTime * 0.5) * 0.5;
  float z = dd * uW * 2.4;
  vec3 c = gC0 + vec3(sin(ang) * z * 0.9, -z * 0.35, z);
  vec3 pc = photo(gR2.w, gUVp);
  return dotAt(c, vec2(uW / float(NVi) * 1.5 * (0.7 + dd)), pc * (0.95 + 0.4 * dd), 1.0, 1.0);
}
// 18 透けて見える: ふだんは線だけの帯。指の近くと先だけ、写真が見える。
O sReveal(){
  O o = base();
  float dpen = distance(gX0.xy, uPen.xy);
  float rv = max(uPen.z * (1.0 - smoothstep(uW * 1.6, uW * 3.2, dpen)), 1.0 - smoothstep(0.04, 0.12, gHd));
  vec3 pc = photo(gR2.w, gUVb);
  float l = dot(pc, vec3(0.3, 0.59, 0.11));
  float ln = step(0.82, fract(gUc * 0.5)) + step(0.86, fract((gVc + 0.5) * 8.0));
  o.tex = rv;
  o.col = mix(vec3(0.02), vec3(0.5, 0.9, 1.0) * (0.25 + l), clamp(ln, 0.0, 1.0));
  o.line = 1.0; o.lineCol = vec3(0.5, 0.9, 1.0);
  o.corner.z += rv * uW * 0.25; o.centre.z += rv * uW * 0.25;
  return o;
}
// 19 垂れる: 帯が、列ごとに違う長さで、下へ垂れていく。
O sDrip(){
  // 溶けて垂れる: 列ごとに違う長さで、床まで垂れる。先ほど細く、写真は縦に引き伸ばされる。
  O o = base();
  float col = floor(gUc / 3.0);
  float hc = fract(sin(col * 91.7 + 3.3) * 43758.5453);
  float tip = uView.y - gX0.y;
  float amt = pow(hc, 1.6) * smoothstep(0.0, 0.45, gHd) * max(tip, 0.0) * 0.95 * (0.8 + 0.2 * sin(uTime * 1.3 + col));
  float s = clamp(gVc + 0.5, 0.0, 1.0), sc = clamp(gV + 0.5, 0.0, 1.0);
  float pull = s * s, pullc = sc * sc;
  float colX = (floor(gUc / 3.0) + 0.5) * 3.0;
  float thin = 1.0 - 0.75 * pull * min(amt / uW, 1.0);
  vec2 axisP = gPq + gTq2 * 0.0;
  o.corner.xy = vec2(mix(gX0.x, gX0.x, 1.0), gX0.y + amt * pull);
  o.corner.xy += gTq2 * (gUc - colX) * uDp * 0.5 * (thin - 1.0);
  o.centre.y += amt * pullc;
  o.uv = vec2(gUVb.x, gUVb.y - (gUVb.y - 0.5) * 0.7 * pull * min(amt / uW, 1.0));
  o.gloss = 0.35 * pull * min(amt / uW, 1.0);
  o.lit = 1.0 - 0.25 * pull * min(amt / uW, 1.0);
  o.line = 0.0;
  return o;
}
// 20 流れに乗る: 古い所ほど、見えない流れに運ばれて、渦を巻く。
O sFlow(){
  O o = base();
  vec2 p = gX0.xy; vec2 pc = gC0.xy;
  float amt = pow(gHd, 1.3) * uW * 1.1;
  for (int i = 0; i < 4; i++) {
    float a = sin(p.x * 0.006 + uTime * 0.2) * 2.0 + cos(p.y * 0.007 - uTime * 0.15) * 2.0;
    p += vec2(cos(a), sin(a)) * amt;
    float b = sin(pc.x * 0.006 + uTime * 0.2) * 2.0 + cos(pc.y * 0.007 - uTime * 0.15) * 2.0;
    pc += vec2(cos(b), sin(b)) * amt;
  }
  o.corner.xy = p; o.centre.xy = pc;
  return o;
}
// 21 筒: 帯が、軌跡を芯にした筒に巻かれ、ゆっくり回る。
// 立体の版(uDeep = 1)だけ: 筒に奥行きを持たせる(監査 2026-11-25: 筒の芯が、画面の面に 貼りついたままだった)。
// ペン先は 指の下(画面の面)のまま。そこから古い方へ、筒は 手前に弧を描いて浮き、奥へ遠ざかっていく。交わる所は、上と下に分かれる。
float tubeZ(float u){
  float age = mod(uK - 0.5 - u, Mf);
  return uDeep * (uW * 1.6 * (1.0 - cos(age * 0.045)) * smoothstep(0.0, 24.0, age) - 900.0 * smoothstep(30.0, 430.0, age));
}
O sTube(){
  O o = base();
  float R = uW * 0.42;
  float a = gVc * 6.2832 * 0.98 + uTime * 0.7 + gUc * 0.01;
  float ac = gV * 6.2832 * 0.98 + uTime * 0.7 + (float(gJ) + gFr) * 0.01;
  o.corner = vec3(gPq + gNq * cos(a) * R, R * 1.4 + sin(a) * R + tubeZ(gUc));
  o.centre = vec3(gP + gT * (gFr - 0.5) * uDp + gN * cos(ac) * R, R * 1.4 + sin(ac) * R + tubeZ(float(gJ) + gFr));
  vec3 n = vec3(gNq * cos(a), sin(a));
  o.face = n.z;
  vec3 l = litBy(o.corner, o.face < 0.0 ? -n : n);
  o.lit = 0.12 + 1.5 * l.x; o.gloss = 0.35 * l.y;
  o.uv = vec2(gUVb.x, fract((a - uTime * 0.7) / 6.2832 + 0.5));
  return o;
}
// 22 割れる: 帯が大きな破片に割れ、指から遠ざかるように、回りながら飛び散る。古い所ほど遠くへ。
O sShatter(){
  O o = base();
  float bu = floor(float(gIu) / 10.0), bv = floor(float(gIv) / 16.0);
  float hb = fract(sin(bu * 37.1 + bv * 91.7) * 43758.5453), hb2 = fract(hb * 13.7 + 0.3);
  int jb = int(bu * 5.0 + 2.0) % Mi;
  vec4 b0 = texelFetch(uPath, ivec2(jb, 0), 0);
  vec2 bn = vec2(-b0.w, b0.z);
  vec3 bc = vec3(b0.xy + bn * ((bv * 16.0 + 8.0) / float(NVi) - 0.5) * uW, 0.0);
  vec2 away = normalize(bc.xy - uPen.xy + vec2(0.001));
  float t = smoothstep(0.2, 0.9, gHd) + uPen.z * (1.0 - smoothstep(0.0, uW * 3.0, distance(bc.xy, uPen.xy))) * 0.6;
  float ang = t * (hb - 0.5) * 5.0, tilt = t * (hb2 - 0.5) * 3.0;
  mat3 R = mat3(cos(ang), sin(ang), 0.0, -sin(ang), cos(ang), 0.0, 0.0, 0.0, 1.0) * mat3(1.0, 0.0, 0.0, 0.0, cos(tilt), sin(tilt), 0.0, -sin(tilt), cos(tilt));
  vec3 off = vec3(away * t * uW * (1.5 + 3.0 * hb), t * uW * 2.0 * hb2);
  o.corner = bc + R * (gX0 - bc) + off;
  o.centre = bc + R * (gC0 - bc) + off;
  vec3 n = R * vec3(0.0, 0.0, 1.0);
  o.face = n.z;
  vec3 l = litBy(o.corner, n.z < 0.0 ? -n : n);
  o.lit = mix(1.0, 0.25 + 1.3 * l.x, smoothstep(0.0, 0.2, t)); o.gloss = 0.3 * l.y * t;
  o.line = 1.0;
  return o;
}
// 23 ばね: 帯が細くなり、軌跡を芯にした ばねに巻かれる。
O sCoil(){
  O o = base();
  float R = uW * 0.55;
  float a = gUc * 0.45 - uTime * 2.0;
  float ac = (float(gJ) + gFr) * 0.45 - uTime * 2.0;
  float wd = uW * 0.22;
  o.corner = vec3(gPq + gNq * cos(a) * R + gTq2 * gVc * wd, R * 1.2 + sin(a) * R);
  o.centre = vec3(gP + gT * (gFr - 0.5) * uDp + gN * cos(ac) * R + gT * gV * wd, R * 1.2 + sin(ac) * R);
  vec3 n = vec3(gNq * cos(a), sin(a));
  o.face = 1.0;
  vec3 l = litBy(o.corner, n);
  o.lit = 0.15 + 1.45 * l.x; o.gloss = 0.4 * l.y;
  return o;
}
// 24 積もる: 古い所から下へ落ち、横の位置はそのままに、地層のように積み重なる。
O sPile(){
  O o = base();
  float t = smoothstep(0.08, 0.35, gHd);
  float floorY = uView.y * 0.94;
  float layer = (1.0 - gHd) * uView.y * 0.42;
  float y = floorY - layer + gVc * uW * 0.22 + sin(gX0.x * 0.01 + gHd * 30.0) * uW * 0.15;
  float yc = floorY - layer + gV * uW * 0.22 + sin(gC0.x * 0.01 + gHd * 30.0) * uW * 0.15;
  o.corner.y = mix(gX0.y, y, t); o.centre.y = mix(gC0.y, yc, t);
  o.line = 1.0;
  return o;
}
// 25 波紋: 帯の面に、指を中心にした波紋が広がる。光で、波の山と谷が見える。
O sRipple(){
  // 液体の面: 指(なければ描いている先)を中心に、帯の面いっぱいに波紋が走る。強い照り返しで、水銀のように見せる。
  O o = base();
  vec2 head = texelFetch(uPath, ivec2(int(mod(uK - 1.0, Mf)), 0), 0).xy;
  vec2 c = mix(head, uPen.xy, uPen.z);
  float d = distance(gX0.xy, c) + 1.0;
  float k = 0.032, sp = 4.2;
  float A = uW * 0.85 * exp(-d / (uW * 9.0));
  float ph = d * k - uTime * sp;
  o.corner.z = sin(ph) * A + A;
  float dc = distance(gC0.xy, c) + 1.0;
  o.centre.z = sin(dc * k - uTime * sp) * uW * 0.85 * exp(-dc / (uW * 9.0)) + A;
  vec2 g = (gX0.xy - c) / d * cos(ph) * A * k;
  vec3 n = normalize(vec3(-g, 1.0));
  vec3 l = litBy(o.corner, n);
  o.tint = vec3(0.62, 0.66, 0.72);
  o.lit = 0.08 + 1.7 * l.x; o.gloss = 1.3 * l.y + 0.25 * pow(1.0 - n.z, 2.0);
  o.par = 0.0;
  return o;
}
// 26 立体写真: 帯のまま、写真の中の奥行きで、平面の写真が立体に見える。指の位置で、のぞき込む向きが変わる。
O sPhoto3D(){
  O o = base();
  o.par = 1.0;
  o.line = 1.0;
  return o;
}
// 27 一枚を大きく: 帯がほどけて、いま描いている作品が画面いっぱいの立体写真になる。指で傾く。
O sBig(){
  O o = base();
  // 押してひらいた作品。なければ、いちばん新しく描いた所の作品
  float wk = uOpenW > -0.5 ? uOpenW : texelFetch(uPath, ivec2(int(mod(uK - 1.0, Mf)), 2), 0).w;
  float asp = max(uAsp[int(wk)], 0.2);
  vec2 box = uView * vec2(0.86, 0.72);
  vec2 sz = box.x / asp <= box.y ? vec2(box.x, box.x / asp) : vec2(box.y * asp, box.y);
  float u = (float(gIu) + 0.5 + aQ.x * 0.5) / float(${NU});
  float uc = (float(gIu) + 0.5) / float(${NU});
  float v = gVc + 0.5, vc = gV + 0.5;
  float rx = uTilt.y * 0.42, ry = -uTilt.x * 0.55;
  mat3 R = mat3(cos(ry), 0.0, -sin(ry), 0.0, 1.0, 0.0, sin(ry), 0.0, cos(ry)) * mat3(1.0, 0.0, 0.0, 0.0, cos(rx), sin(rx), 0.0, -sin(rx), cos(rx));
  vec3 C = vec3(uView * 0.5, uW * 0.6);
  o.corner = C + R * vec3((u - 0.5) * sz.x, (v - 0.5) * sz.y, 0.0);
  o.centre = C + R * vec3((uc - 0.5) * sz.x, (vc - 0.5) * sz.y, 0.0);
  o.uv = vec2(u, v); o.work = wk; o.gate = 1.0; o.par = 1.4;
  vec3 n = R * vec3(0.0, 0.0, 1.0);
  vec3 l = litBy(o.corner, n);
  o.lit = 0.75 + 0.45 * l.x; o.gloss = 0.12 * l.y;
  return o;
}
// 28 額縁(プロフィールを開いたとき): 帯が画面のふちに回り込んで、細い額になる。中に文字が入る。
O sFrame(){
  O o = base();
  float m = 14.0, top = 64.0;
  vec2 a = vec2(m, top), b = uView - vec2(m, m);
  vec2 sz = b - a;
  float per = 2.0 * (sz.x + sz.y);
  float bw = min(uW * 0.38, 34.0);
  float s = mod((float(gIu) + 0.5 + aQ.x * 0.5) / float(${NU}) * per + uTime * 18.0, per);
  float sc = mod((float(gIu) + 0.5) / float(${NU}) * per + uTime * 18.0, per);
  vec2 P, T, Pc;
  if (s < sz.x) { P = a + vec2(s, 0.0); T = vec2(1.0, 0.0); }
  else if (s < sz.x + sz.y) { P = vec2(b.x, a.y + s - sz.x); T = vec2(0.0, 1.0); }
  else if (s < 2.0 * sz.x + sz.y) { P = vec2(b.x - (s - sz.x - sz.y), b.y); T = vec2(-1.0, 0.0); }
  else { P = vec2(a.x, b.y - (s - 2.0 * sz.x - sz.y)); T = vec2(0.0, -1.0); }
  if (sc < sz.x) Pc = a + vec2(sc, 0.0);
  else if (sc < sz.x + sz.y) Pc = vec2(b.x, a.y + sc - sz.x);
  else if (sc < 2.0 * sz.x + sz.y) Pc = vec2(b.x - (sc - sz.x - sz.y), b.y);
  else Pc = vec2(a.x, b.y - (sc - 2.0 * sz.x - sz.y));
  vec2 N = vec2(-T.y, T.x);
  o.corner = vec3(P + N * gVc * bw, 0.0);
  o.centre = vec3(Pc + N * gV * bw, 0.0);
  float seg = per / 14.0;
  float wkf = floor(s / seg);
  o.work = mod(wkf * 7.0, 27.0);
  o.uv = vec2(fract(s / seg), gVc + 0.5);
  o.gate = 1.0; o.line = 1.0; o.par = 0.6;
  return o;
}
// 29 粒(デジタル。2 光の粒 の入れ替え): 帯が、細かい四角い粒になる。光として足さない(白く飛ばさない)。
//   速く引いた所は細い筋、ゆっくり引いた所は帯の幅(写真が粒で読める)。描いた直後は、まわりから粒が飛び込む。
//   古い所ほど、見えない流れに運ばれて ほどけ、霧になる。色は、最後まで写真の色。
O sGrain(){
  if (((gIu + gIv) % 2) != 0) return dotAt(gC0, vec2(0.0), vec3(0.0), 0.0, 1.0); // 市松に間引く(規則正しい網点になる)
  int jn2 = gJ + 1 == Mi ? 0 : gJ + 1;
  int jp2 = gJ == 0 ? Mi - 1 : gJ - 1;
  vec4 n1 = texelFetch(uPath, ivec2(jn2, 1), 0);
  vec4 p1 = texelFetch(uPath, ivec2(jp2, 1), 0);
  // 跡は等しい間隔で記録されるので、となりの跡との時間の差が、そこを引いた速さになる。
  float dtj = (n1.w > 0.5 && n1.z > gR1.z) ? n1.z - gR1.z : ((p1.w > 0.5 && gR1.z > p1.z) ? gR1.z - p1.z : 0.05);
  float speed = uDp / max(dtj, 0.004);
  float wide = 1.0 - smoothstep(260.0, 1100.0, speed);
  float tAge = uTime - gR1.z;
  float lat = gV * mix(0.07, 1.0, wide);
  // 帯の幅のときは、網点の並びを崩さない。細い筋のときだけ、少し散らす。
  vec2 p = gP + gT * (gFr - 0.5 + (h2 - 0.5) * 0.6 * (1.0 - wide)) * uDp + gN * (lat + (h3 - 0.5) * 0.02 * (1.0 - wide)) * uW;
  float inn = 1.0 - smoothstep(0.0, 0.32, tAge);
  float a0 = h2 * 6.2832;
  p += vec2(cos(a0), sin(a0)) * uW * (0.6 + 1.8 * h3) * inn * inn;
  float loose = smoothstep(0.10, 0.75, gHd);
  float amt = loose * loose * uW * (0.25 + 0.9 * h3);
  for (int i = 0; i < 5; i++) {
    float a = sin(p.x * 0.0058 + uTime * 0.17) * 2.1 + cos(p.y * 0.0066 - uTime * 0.13) * 2.1;
    p += vec2(cos(a), sin(a)) * amt;
  }
  vec3 pc = photo(gR2.w, gUVp);
  // 写真の色は落とさない。細い筋でも、ほどけて霧になっても、その場所の写真の色のまま。
  vec3 col = (pc * mix(1.22, 1.08, wide) + 0.03) * mix(1.0, 0.82, loose);
  float r = mix(mix(0.85, uW / float(NVi) * 0.72, wide), 0.7, loose);
  float alive = gR1.w * smoothstep(Mf, Mf - 22.0, gAge);
  O o = dotAt(vec3(p, 0.0), vec2(r * alive), col, 0.0, 1.0);
  o.gate = 1.0;
  return o;
}
// 30 割れる(22 の作り直し): 帯が、幅いっぱいの大きな破片に割れて、その場で ずれる。
//   飛び散らない・回りながら落ちない。切り口は帯の切れ目と同じく、まっすぐ。ペン先の近くは、まだ割れていない。少し古くなった所で、一気に割れる。
O sShards(){
  O o = base();
  float Ls = 26.0;
  float bu = floor((float(gIu) + 7.0 * sin(float(gIu) * 0.045)) / Ls); // 切り口は まっすぐ(帯の切れ目と同じ)。長さは不ぞろい
  float hb = fract(sin(bu * 37.1 + 1.7) * 43758.5453), hb2 = fract(hb * 13.7 + 0.3), hb3 = fract(hb * 7.3 + 0.61);
  int jb = int(mod((bu + 0.5) * Ls * 0.5, Mf));
  vec4 b0 = texelFetch(uPath, ivec2(jb, 0), 0);
  vec3 bc = vec3(b0.xy, 0.0);
  vec2 bn = vec2(-b0.w, b0.z);
  float ageB = mod(uK - 1.0 - float(jb), Mf) / Mf;
  float t = smoothstep(0.030 + 0.02 * hb3, 0.036 + 0.02 * hb3, ageB);
  float ang = t * (hb3 - 0.5) * 0.8;
  mat2 R = mat2(cos(ang), sin(ang), -sin(ang), cos(ang));
  vec2 off = (bn * (hb - 0.5) * 0.95 + b0.zw * (hb2 - 0.5) * 0.5) * uW * t;
  o.corner = vec3(bc.xy + R * (gX0.xy - bc.xy) + off, 0.0);
  o.centre = vec3(bc.xy + R * (gC0.xy - bc.xy) + off, 0.0);
  o.line = 1.0;
  return o;
}
// ---- 立体(試し /lab/morph-3d/ だけ)。帯そのもの(太さ・表現・描いた長さで進む仕組み)は変えていない。帯の面が、そのまま立体へ移る。
vec3 gOp, gOn, gOt, gOb, gOl, gOln;
float oh(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float gMorph = 0.0;
void objFrame(highp sampler2D tp, highp sampler2D tn){
  vec3 p = texelFetch(tp, ivec2(gIu, gIv), 0).xyz, n = texelFetch(tn, ivec2(gIu, gIv), 0).xyz;
  gOl = p; gOln = n;
  // 立体は回さない。ゆっくり揺れるだけ(光のほうが巡る)。
  float a = 0.4 * sin(uTime * 0.23), c = cos(a), s = sin(a);
  p = vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z); n = vec3(c * n.x + s * n.z, n.y, -s * n.x + c * n.z);
  gOn = normalize(vec3(n.x, -n.y, n.z) + vec3(0.0, 0.0, 1e-5));
  gOp = vec3(uView * 0.5 + vec2(p.x, -p.y) * uObjS, p.z * uObjS);
  gOt = normalize(cross(vec3(0.0, 1.0, 0.0), gOn) + vec3(1e-4, 0.0, 0.0)); gOb = cross(gOn, gOt);
}
// 光は、指(監査 2026-11-25: 立体が指に まったく反応していなかった。光が時計で回っていた)。指が無いときは、自動のペン先が光になる。
vec3 objLight(vec3 at){ return normalize(vec3(uLight.xy - at.xy, uLight.z + 0.22 * max(uView.x, uView.y) - at.z) + vec3(sin(uTime * 0.9), 0.4 * sin(uTime * 0.53), 0.0) * 30.0); }
// 帯の いちばん新しい所(ペン先から出たばかり)は、帯のまま見える。そこから、立体へ流れ込む(描いた線が、立体の材料になる)。
O feed(O o){
  float tc = gR1.w * (1.0 - smoothstep(40.0, 150.0, gAge - (gFr - 0.5)));
  float tq = gR1.w * (1.0 - smoothstep(40.0, 150.0, gAge - gTq));
  if (max(tc, tq) <= 0.001) return o;
  O b = sBand();
  b.corner = mix(o.corner, b.corner, tq); b.centre = mix(o.centre, b.centre, tc);
  if (tc < 0.5) { b.col = o.col; b.tex = o.tex; b.uv = o.uv; b.work = o.work; b.tint = o.tint; b.lit = o.lit; b.gloss = o.gloss; b.par = o.par; b.line = o.line; b.gate = o.gate; b.round = o.round; b.face = o.face; b.trans = o.trans; b.ridge = o.ridge; b.alpha = o.alpha; b.shape = o.shape; b.lineCol = o.lineCol; b.nrm = o.nrm; b.glass = o.glass; b.clear = o.clear; }
  return b;
}
O objQuad(){
  O o = base();
  // 向こうを向いた面は出さない(裏の面が すき間から見えて、形が読めなくなっていた)。
  float h = uObjCell * uObjS * 1.05 * smoothstep(-0.12, 0.05, gOn.z);
  // 指のまわりの面は、押されて浮き、返る。
  vec2 dd = gOp.xy - uPen.xy; float push = uPen.z * exp(-dot(dd, dd) / (uW * uW * 2.2)) * step(0.0, gOn.z);
  float fl = push * 3.1416;
  vec3 c = gOp + gOn * push * uW * 0.8, b2 = gOb * cos(fl) + gOn * sin(fl);
  o.centre = c; o.corner = c + (gOt * aQ.x + b2 * aQ.y) * h * (1.0 + push * 0.8);
  o.gate = 1.0; o.line = 0.0;
  return o;
}
// 31 虹の立体: 面の向きと光の向きで、溝の虹が出る。
O sObjIri(){
  objFrame(uObjP, uObjN); O o = objQuad();
  vec3 L = objLight(gOp), H = normalize(L + vec3(0.0, 0.0, 1.0));
  float band = pow(max(0.0, 1.0 - abs(dot(gOn, H) - 0.75) * 2.2), 2.0);
  // 虹の色は ゆっくり変える(細かく変えると 面ごとの色の粒になって、形が消える)。形は、光の当たり方(陰)で読ませる。
  float lam = 0.22 + 0.78 * pow(max(dot(gOn, L) * 0.6 + 0.4, 0.0), 1.6);
  vec3 ir = (0.5 + 0.5 * cos(6.2832 * (dot(gOt, H) * 1.2 + gOn.y * 0.35 + uTime * 0.08 + vec3(0.0, 0.33, 0.67)))) * (0.45 + 0.8 * band) * (0.5 + 0.7 * pow(1.0 - abs(gOn.z), 1.5)) * lam + pow(max(dot(gOn, H), 0.0), 40.0) * 0.7 + 0.02;
  o.col = ir; o.tex = 0.0;
  return feed(o);
}
// 32 貼り込んだ立体: 作品の写真を、四角(白フチ)・丸・ちぎり・斜めに抜いて、向きも大きさも ばらばらに、3層重ねて貼る。
O sObjStick(){
  objFrame(uObjP, uObjN); O o = objQuad();
  vec3 p = gOl, n = gOln, an = abs(n);
  vec3 tl = normalize(cross(vec3(0.0, 1.0, 0.0), n) + vec3(1e-4, 0.0, 0.0)), bl = cross(n, tl);
  vec3 pc = p + (tl * aQ.x - bl * aQ.y) * uObjCell;
  vec2 uv, uvc; float ax;
  if (an.x > an.y && an.x > an.z) { uv = vec2(-p.z * sign(n.x), p.y); uvc = vec2(-pc.z * sign(n.x), pc.y); ax = 0.0; }
  else if (an.y > an.z) { uv = p.xz; uvc = pc.xz; ax = 1.0; }
  else { uv = vec2(p.x * sign(n.z), p.y); uvc = vec2(pc.x * sign(n.z), pc.y); ax = 2.0; }
  float lam = 0.62 + 0.45 * max(dot(gOn, objLight(gOp)), 0.0);
  o.tex = 0.0; o.col = vec3(0.07);
  bool hit = false;
  for (int L = 2; L >= 0; L--) {
    float fl = float(L), sc = 1.05 + fl * 0.7;
    vec2 off = vec2(fl * 3.7, ax * 5.3 + fl * 1.9), q = uv * sc + off, qc = uvc * sc + off, g = floor(q);
    for (int j = 1; j >= -1; j--) for (int i = 1; i >= -1; i--) {
      if (hit) continue;
      vec2 c = g + vec2(float(i), float(j));
      vec3 sd = vec3(c, fl * 13.0 + ax * 29.0);
      float r0 = oh(sd), r1 = oh(sd + 1.3), r2 = oh(sd + 2.9), r3 = oh(sd + 4.1), r5 = oh(sd + 8.3), r6 = oh(sd + 9.9);
      vec2 ctr = c + 0.5 + (vec2(r0, r1) - 0.5) * 0.7;
      float a = (r2 - 0.5) * 1.6, cs = cos(a), sn = sin(a);
      vec2 d = q - ctr; d = vec2(cs * d.x - sn * d.y, sn * d.x + cs * d.y);
      vec2 dc = qc - ctr; dc = vec2(cs * dc.x - sn * dc.y, sn * dc.x + cs * dc.y);
      float wk = min(floor(r6 * uNWk), uNWk - 1.0), asp = max(uAsp[int(wk)], 0.3);
      float hw = 0.34 + 0.3 * r3, hh = hw / asp; if (hh > 0.6) { hh = 0.6; hw = hh * asp; }
      float kind = floor(r5 * 4.0), sdf, edge = 0.035;
      if (kind < 0.5) sdf = max(abs(d.x) - hw, abs(d.y) - hh);
      else if (kind < 1.5) sdf = length(d) - min(hw, hh) * 1.15;
      else if (kind < 2.5) { sdf = max(abs(d.x) - hw, abs(d.y) - hh) + (oh(vec3(floor(d * 14.0), r0 * 50.0)) - 0.5) * 0.09; edge = 0.0; }
      else { d.x -= d.y * 0.53; dc.x -= dc.y * 0.53; sdf = max(abs(d.x) - hw, abs(d.y) - hh); }
      if (sdf < 0.0) {
        hit = true;
        if (sdf > -edge) o.col = vec3(0.96) * lam;
        else { o.tex = 1.0; o.work = wk; o.uv = vec2(dc.x / hw, -dc.y / hh) * 0.5 + 0.5; o.tint = vec3(lam); }
      }
    }
  }
  return feed(o);
}
// 37 線の立体: 立体を、稜線(面の折れ目と縁)の線だけで描く。写真は使わない。
// 部品の細かい機材(カメラ・計算機・切替機)は、写真を貼ると塊に見えた(2026-11-26)。線なら、製図のように形が読める。
// 帯の面の半分(偶数の列)が稜線、残りの半分が 輪郭(面の向きが画面と直角になる所。なめらかな椅子は稜線が少ないので)。
vec3 objRot(vec3 p);
vec3 objProj(vec3 p){ p = objRot(p); return vec3(uView * 0.5 + vec2(p.x, -p.y) * uObjS, p.z * uObjS); }
O objEdge(float m){
  O o = base();
  vec4 e0 = texelFetch(uObjE0, ivec2(gIu, gIv), 0), e1 = texelFetch(uObjE1, ivec2(gIu, gIv), 0), e2 = texelFetch(uObjE2, ivec2(gIu, gIv), 0);
  vec3 a = e0.xyz, b = vec3(e0.w, e1.xy);
  if (m > 0.0) {
    // 次の立体の稜線へ。並び(下から上)どうしで対応させ、下から順に移る。途中は 外へ ふくらむ。
    vec3 a2 = vec3(e1.zw, e2.x), b2 = e2.yzw;
    float lag = float(gIu) / (Mf * 2.0), mm = smoothstep(lag * 0.45, lag * 0.45 + 0.55, m);
    vec3 mid = mix((a + b) * 0.5, (a2 + b2) * 0.5, mm); vec3 out_ = normalize(vec3(mid.x, 0.0, mid.z) + vec3(1e-4, 0.0, 0.0)) * sin(mm * 3.1416) * 0.3;
    a = mix(a, a2, mm) + out_; b = mix(b, b2, mm) + out_;
  }
  vec3 pa = objProj(a), pb = objProj(b);
  vec2 d = pb.xy - pa.xy; float dl = length(d); vec2 t = dl > 1e-4 ? d / dl : vec2(1.0, 0.0), nr = vec2(-t.y, t.x);
  vec2 c2 = (pa.xy + pb.xy) * 0.5, dd = c2 - uPen.xy; float near = uPen.z * exp(-dot(dd, dd) / (uW * uW * 3.0));
  float wd = 0.5 * max(1.0, uView.x / 390.0) * (1.0 + near * 1.8);
  vec3 c = (pa + pb) * 0.5;
  o.centre = c; o.corner = c + vec3(t * aQ.x * (dl * 0.5 + wd) + nr * aQ.y * wd, 0.0);
  o.gate = 1.0; o.col = vec3(0.92) + vec3(near * 0.4); o.tex = 0.0; o.line = 0.0;
  return o;
}
O objSil(float fade){
  O o = base();
  vec2 ns = gOn.xy; float nl = length(ns); ns = nl > 1e-4 ? ns / nl : vec2(1.0, 0.0);
  vec2 ts = vec2(-ns.y, ns.x);
  float sil = (1.0 - smoothstep(0.04, 0.14, abs(gOn.z))) * (gOn.z < 0.0 ? 0.3 : 1.0) * fade;
  float wd = 0.5 * max(1.0, uView.x / 390.0), len = uObjCell * uObjS * 1.7;
  o.centre = gOp; o.corner = gOp + vec3(ts * aQ.x * len + ns * aQ.y * wd, 0.0);
  o.gate = sil > 0.05 ? 1.0 : 0.0; o.col = vec3(0.92) * (0.5 + 0.5 * sil); o.tex = 0.0; o.line = 0.0;
  return o;
}
O sObjLine(){
  if ((gIv % 2) == 0) return feed(objEdge(0.0));
  objFrame(uObjP, uObjN); return feed(objSil(1.0));
}
// 38 線の立体が、次の立体へ形を移す。描くほど進み、端まで行くと戻る(いまの立体 ↔ 次の立体)。
O sObjMorph(){
  float t = fract(uK / 300.0 + uTime * 0.08), m = smoothstep(0.1, 0.9, 1.0 - abs(t * 2.0 - 1.0));
  if ((gIv % 2) == 0) return feed(objEdge(m));
  objFrame(uObjP, uObjN); return feed(objSil(1.0 - smoothstep(0.0, 0.25, m)));
}
// 33 立体に巻く: 帯は帯のまま(絵も、出方も、太さの比も)、立体の外形に、下から上へ らせんに巻きつく。
// 巻く長さは、描いた長さのぶんだけ。描くほど巻きが増えて、立体の形が現れる。
float shellR(float th, float y){
  float fa = fract(th / 6.2832) * 96.0, fh = clamp((y - uWrap.x) / (uWrap.y - uWrap.x) * 64.0 - 0.5, 0.0, 62.999);
  int a0 = int(fa) % 96, a1 = (a0 + 1) % 96, hA = int(fh), hB = hA + 1; float ga = fract(fa), gh = fract(fh);
  return max(0.06, mix(mix(texelFetch(uShell, ivec2(a0, hA), 0).r, texelFetch(uShell, ivec2(a1, hA), 0).r, ga), mix(texelFetch(uShell, ivec2(a0, hB), 0).r, texelFetch(uShell, ivec2(a1, hB), 0).r, ga), gh)) + 0.02;
}
vec3 objRot(vec3 p){ float a = 0.4 * sin(uTime * 0.23), c = cos(a), s = sin(a); return vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z); }
vec3 wrapAt(float u, float v, out vec3 n){
  float cnt = min(uK, Mf);
  float turns = max(0.35, cnt * uDp / uW * uWrap.w / (6.2832 * uWrap.z));
  float th = -u * turns * 6.2832, y = uWrap.x + uWrap.w * 0.5 + u * (uWrap.y - uWrap.x - uWrap.w) + v * uWrap.w;
  n = vec3(cos(th), 0.0, sin(th));
  float r = shellR(th, y);
  vec3 p = objRot(vec3(r * n.x, y, r * n.z)); n = objRot(n);
  return vec3(uView * 0.5 + vec2(p.x, -p.y) * uObjS, p.z * uObjS);
}
O sObjWrap(){
  O o = sBand();
  float cnt = min(uK, Mf);
  vec3 n, nq;
  o.centre = wrapAt(clamp((cnt - gAge - 0.5 + (gFr - 0.5)) / cnt, 0.0, 1.0), gV, n);
  o.corner = wrapAt(clamp((cnt - gAge - 0.5 + gTq) / cnt, 0.0, 1.0), gVc, nq);
  o.tint *= 0.62 + 0.45 * max(dot(normalize(vec3(n.x, -n.y, n.z)), objLight(o.centre)), 0.0);
  return feed(o);
}
// ---- ガラス(立体の版だけ)。本人(2026-11-25、最初の版に):「上手く使えていないな。案を出して欲しい」→ 3案に「全部やってみて」。
//   35 A ガラスの線: 描いた線が、その場でガラスになる(球に巻かない)。ゆっくり描いた所は太い塊、速く描いた所は細い光の線。
//   34 B 巻き取られる: 帯が中心に巻き取られ、巻き方そのものが変わり続ける(球 → 輪 → らせんの皿 → 結び目)。描いた長さで次の形へ。指に引かれて、ほどける。
//   36 C 封じたガラス: 黒くしない。厚いガラスの中に 作品が屈折して見え、ふちにだけ 虹。指の下は、レンズのように膨らむ。
// 面は ひと続きなので、画素ごとに なめらかに塗れる。
float bornAt(int j){ j = ((j % Mi) + Mi) % Mi; vec4 r = texelFetch(uPath, ivec2(j, 1), 0); return r.w > 0.5 ? r.z : -1.0; }
// その場所を引いた遅さ(0 = 速い、1 = ゆっくり)。跡は等しい間隔で記録されるので、となりとの時間の差が速さになる。
// となり同士の差だけで測ると、1コマの中で まとめて記録された点は「速い」、コマをまたいだ点は「遅い」になり、太さが1点おきに入れ替わって ギザギザになる
// (本人の iPhone の画面で判明、2026-11-25)。前後6点ぶんの時間で ならす。
float slowAt(int j){
  float c = bornAt(j), a = bornAt(j - 6), b = bornAt(j + 6), n = 12.0;
  if (b < 0.0 || b < c) { b = c; n -= 6.0; }
  if (a < 0.0 || a > c) { a = c; n -= 6.0; }
  float dt = (n > 0.0 && b > a) ? (b - a) / n : 0.03;
  return 1.0 - smoothstep(220.0, 1000.0, uDp / max(dt, 0.004));
}
float slowQ(float t){ return mix(slowAt(gJ), slowAt(gJ + (t > 0.0 ? 1 : -1)), abs(t)); }
// 35 A ガラスの線。
O sGlassLine(){
  O o = base();
  float wq = slowQ(gTq), wc = slowQ(gFr - 0.5);
  float hq = uW * mix(0.07, 0.5, wq), tq = uW * mix(0.07, 0.3, wq), hc = uW * mix(0.07, 0.5, wc), tc = uW * mix(0.07, 0.3, wc);
  float a = gVc * 6.2832, ac = gV * 6.2832;
  o.corner = vec3(gPq + gNq * cos(a) * hq, tq * 1.2 + sin(a) * tq + tubeZ(gUc));
  o.centre = vec3(gP + gT * (gFr - 0.5) * uDp + gN * cos(ac) * hc, tc * 1.2 + sin(ac) * tc + tubeZ(float(gJ) + gFr));
  o.nrm = normalize(vec3(gNq * cos(a) / hq, sin(a) / tq));
  o.glass = 1.0; o.tex = 0.0; o.line = 0.0; o.face = 1.0;
  return o;
}
// 36 C 封じたガラス: 帯の上に、かまぼこ形の厚いガラスが載る(上の面だけ。写真は 帯のときと同じ場所に見える)。
O sGlassClear(){
  O o = base();
  float hw = uW * 0.5, ht = uW * 0.34;
  float a = (gVc + 0.5) * 3.14159, ac = (gV + 0.5) * 3.14159;
  o.corner = vec3(gPq - gNq * cos(a) * hw, sin(a) * ht);
  o.centre = vec3(gP + gT * (gFr - 0.5) * uDp - gN * cos(ac) * hw, sin(ac) * ht);
  o.nrm = normalize(vec3(-gNq * cos(a) / hw, sin(a) / ht + 0.02));
  o.glass = 1.0; o.clear = 1.0; o.tex = 1.0; o.line = 0.0; o.face = 1.0;
  return o;
}
// 34 B 巻き取られる。芯の線(形ごと)を決め、その上に 断面が楕円の帯を載せる。
vec3 formC(float k, float u, float turns, out vec3 N){
  float lon = u * turns * 6.2832;
  if (k < 0.5) { float lat = mix(-1.25, 1.25, u); N = vec3(cos(lat) * cos(lon), sin(lat), cos(lat) * sin(lon)); return N; }                                   // 球
  if (k < 1.5) { float th = u * 6.2832; N = vec3(cos(lon) * cos(th), sin(lon), cos(lon) * sin(th)); return vec3(0.7 * cos(th), 0.0, 0.7 * sin(th)) + N * 0.36; } // 輪(輪に巻きつく)
  if (k < 2.5) { float y = mix(-0.92, 0.92, u); N = vec3(0.0, 1.0, 0.0); return vec3(cos(lon), 0.0, sin(lon)) * (0.12 + 0.88 * sqrt(max(0.0, 1.0 - y * y))) + vec3(0.0, y, 0.0); } // らせんの皿
  float t = u * 6.2832; N = vec3(cos(3.0 * t) * cos(2.0 * t), sin(3.0 * t), cos(3.0 * t) * sin(2.0 * t)); return vec3(0.62 * cos(2.0 * t), 0.0, 0.62 * sin(2.0 * t)) + N * 0.3;   // 結び目
}
vec3 formMix(float u, float turns, out vec3 N){
  // 描いた長さで、次の形へ進む(触らなくても、自動のペン先が描くので進む)。
  float ph = uK / 300.0 + uTime * 0.015, k0 = mod(floor(ph), 4.0), k1 = mod(k0 + 1.0, 4.0), w = smoothstep(0.5, 1.0, fract(ph));
  vec3 n0, n1; vec3 c0 = formC(k0, u, turns, n0);
  if (w <= 0.0) { N = n0; return c0; }   // 形が移っている間だけ、次の形も計算する(軽くするため)
  vec3 c1 = formC(k1, u, turns, n1);
  N = mix(n0, n1, w);
  return mix(c0, c1, w);
}
vec3 glassRot(vec3 p){
  float a = uTime * 0.25, c = cos(a), s = sin(a); p = vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z);
  float t = 0.45, ct = cos(t), st = sin(t); return vec3(p.x, ct * p.y - st * p.z, st * p.y + ct * p.z);
}
vec3 glassAt(float u, float v, out vec3 n){
  float cnt = min(uK, Mf);
  float R = 0.36 * min(uView.x, uView.y);
  float turns = clamp(cnt * uDp / (6.2832 * R * 0.72), 1.5, 9.0);
  float breathe = 0.5 + 0.5 * sin(uTime * 0.33);
  float hw = uW * mix(0.2, 0.55, breathe), ht = uW * mix(0.1, 0.2, breathe);
  vec3 N, Na;
  vec3 C = formMix(u, turns, N);
  vec3 T = normalize(formMix(u + 0.004, turns, Na) - C + vec3(1e-6, 0.0, 0.0));
  vec3 B = normalize(cross(N, T) + vec3(0.0, 1e-5, 0.0)); N = cross(T, B);
  float a = v * 6.2832, ca = cos(a), sa = sin(a);
  vec3 p = glassRot(C * R + B * ca * hw + N * sa * ht);
  vec3 nn = glassRot(normalize(B * ca / hw + N * sa / ht));
  n = vec3(nn.x, -nn.y, nn.z);
  vec3 sp = vec3(uView * 0.5 + vec2(p.x, -p.y), p.z);
  // 指に引かれる(テープを引き出すように、近い所が指へ伸びる)。
  vec2 d = uPen.xy - sp.xy; sp.xy += d * uPen.z * 0.6 * exp(-dot(d, d) / (uW * uW * 5.0));
  return sp;
}
O sGlass(){
  // 本人(2026-11-25):「この表現は帯に落とし込む系ではない」「帯から変形とかがいいな」
  // → ガラスの場面では、帯の全部が ひとつの立体に変形する(ペン先に線を残さない。描いた線の形や幅に縛られない)。
  //   帯 → 立体 の移りは、ほかの表現と同じく、帯の先頭から順に ほどけて形へ渡る。描いた長さで、次の形へ進む。指は、光と、引く力。
  O o = base();
  float cnt = min(uK, Mf);
  vec3 nq;
  // 面は ひと続きなので、四隅の位置だけ決めれば足りる(中心は計算しない。軽くするため)。まだ描かれていない所は、1点に畳む。
  o.corner = gR1.w > 0.5 ? glassAt(clamp((cnt - gAge - 0.5 + gTq) / cnt, 0.0, 1.0), gVc, nq) : vec3(uView * 0.5, 0.0);
  o.centre = o.corner;
  o.nrm = gR1.w > 0.5 ? nq : vec3(0.0, 0.0, 1.0); o.glass = 1.0; o.tex = 0.0; o.line = 0.0; o.face = 1.0; o.gate = gR1.w > 0.5 ? 1.0 : 0.0;
  return o;
}
// ---- 帯から育つ展開(2026-11-27。本人:「ベースは帯。案は帯の展開を発展させるために足している」)
// 見る向きを少し回す(帯の中に奥行きがあったと分かる)。指の位置で傾き、ゆっくり回り続ける。
vec3 viewRot(vec3 p, vec2 c, float amt){
  amt *= step(0.5, uPart);
  p.xy -= c;
  float ay = (uTilt.x * 0.8 + sin(uTime * 0.23) * 0.55) * amt, ax = (0.42 - uTilt.y * 0.6) * amt;
  p = vec3(p.x * cos(ay) + p.z * sin(ay), p.y, -p.x * sin(ay) + p.z * cos(ay));
  p = vec3(p.x, p.y * cos(ax) - p.z * sin(ax), p.y * sin(ax) + p.z * cos(ax));
  p.xy += c;
  return p;
}
// 39 写像の線 → 4次元: 帯と、帯を「4つめの軸」へずらした写しを、同じ場所どうし細い光の線で結ぶ。
// 立方体とその写しを頂点どうしで結ぶと、4次元の立方体(超立方体)になる。それと同じ作りを、描いた帯でやる。
// 4つめの軸には、作品を並べる(作品ごとに、4つめの軸の上の位置が違う)。=「描く(2D)→ 奥行き(3D)→ 中身の次元(4D)」の最後の段。
// 4次元の中で回すと、作品どうしが すり抜け、裏返り、形が内と外を入れ替える(3次元には無い動き)。それを3次元へ、さらに画面へ投影する。
// (Ayumu Nagamatsu「円と、座標変換した円の写像の頂点同士を結ぶ、という図形」2016 から。規則は1つ。変わるのは回り方だけ)
// 線の色は、その場所の写真の色(色は落とさない)。光として足すので、重なった所が光る。
vec3 proj4(vec4 p, float D4){ return p.xyz * (D4 / (D4 - p.w)); }
vec4 rot4(vec4 p, float a, float b, float g){
  // xw 面・zw 面・xy 面で回す
  p = vec4(p.x * cos(a) - p.w * sin(a), p.y, p.z, p.x * sin(a) + p.w * cos(a));
  p = vec4(p.x, p.y, p.z * cos(b) - p.w * sin(b), p.z * sin(b) + p.w * cos(b));
  p = vec4(p.x * cos(g) - p.y * sin(g), p.x * sin(g) + p.y * cos(g), p.z, p.w);
  return p;
}
O sMapLine(){
  // 線は間引く(幅方向8本に1本、長さ方向2枚に1枚)。全部引くと、重なって白く飛ぶ。
  if ((gIv % 8) != 3 || (gIu % 2) != 0) return dotAt(gC0, vec2(0.0), vec3(0.0), 0.0, 0.0);
  vec2 c = uView * 0.5;
  float S = max(uView.x, uView.y) * 0.5;
  float t = uTime * 0.28 + uK * 0.002;
  float nwk = uNWk > 0.5 ? uNWk : 27.0;
  float wk = (gR2.w / max(nwk - 1.0, 1.0)) - 0.5; // 作品の、4つめの軸の上の位置
  vec2 xy = (gC0.xy - c) / S;
  vec4 p0 = vec4(xy, -0.22, wk * 0.9 - 0.35);
  vec4 p1 = vec4(xy * 0.62, 0.22, wk * 0.9 + 0.35);
  float a = t * 0.9 + uTilt.x * 1.2, b = t * 0.63 + 0.7 - uTilt.y * 1.0, g = t * 0.21;
  vec3 A3 = proj4(rot4(p0, a, b, g), 2.4);
  vec3 B3 = proj4(rot4(p1, a, b, g), 2.4);
  vec3 A = viewRot(vec3(c + A3.xy * S, A3.z * S), c, 0.6);
  vec3 B = viewRot(vec3(c + B3.xy * S, B3.z * S), c, 0.6);
  vec3 P = mix(A, B, aQ.x * 0.5 + 0.5);
  vec2 d = B.xy - A.xy; float L = length(d); d = L > 1e-3 ? d / L : vec2(1.0, 0.0);
  O o = base();
  o.centre = (A + B) * 0.5;
  o.corner = P + vec3(vec2(-d.y, d.x) * 0.55 * aQ.y, 0.0);
  o.col = (photo(gR2.w, gUVp) * 0.2 + 0.012) * smoothstep(0.0, 1.8, uPartT); // 4D のパートの入り: 暗闇から線が現れる
  o.tex = 0.0; o.alpha = 0.0; o.shape = vec2(L * 0.5, 0.55);
  return o;
}
// 40 増える帯 → 空間: 帯が、時間差のついた何本かの帯に分かれる(それぞれ別の作品)。
// 分かれた帯の間は、はじめは平面の上の すき間。それが奥行きになり、視点が回って、帯の束が立体だったと分かる。
O sEcho(){
  const int K = 4;
  int k = gIv / (NVi / K);
  float lv = (float(gIv - k * (NVi / K)) + 0.5 + aQ.y * 0.5) / float(NVi / K) - 0.5;
  float kc = float(k) - float(K - 1) * 0.5;
  int lag = k * 5;
  int jk = gJ - lag; jk = jk < 0 ? jk + Mi : jk;
  int jk2 = jk + 1 == Mi ? 0 : jk + 1;
  vec4 r = texelFetch(uPath, ivec2(jk, 0), 0);
  vec4 r2 = texelFetch(uPath, ivec2(jk2, 0), 0);
  float okk = texelFetch(uPath, ivec2(jk, 1), 0).w;
  if (okk < 0.5) { r = vec4(gP, gT); r2 = r; }
  float fu = gFr + aQ.x * 0.25;
  vec2 Pp = mix(r.xy, r2.xy, clamp(fu, 0.0, 1.0) * step(distance(r.xy, r2.xy), uDp * 1.6));
  vec2 Tp = normalize(mix(r.zw, r2.zw, fu) + vec2(1e-5, 0.0));
  vec2 Np = vec2(-Tp.y, Tp.x);
  float breathe = 0.5 + 0.5 * sin(uTime * 0.31);
  // 3D のパートの入り: 平らに並んだ4本が、ゆっくり奥行きへ起き上がる。そのあとは呼吸する。
  float deep = smoothstep(0.3, 2.6, uPartT) * mix(0.55, 1.0, breathe) * step(0.5, uPart);
  vec2 c = uView * 0.5;
  vec3 X = vec3(Pp + Np * (lv * uW * 0.34 + kc * uW * mix(0.42, 0.75, breathe)), 0.0);
  X.z = kc * uW * 3.2 * deep - gHd * uW * 26.0 * deep;
  X = viewRot(X, c, deep);
  O o = base();
  o.corner = X;
  o.centre = viewRot(vec3(Pp + Np * kc * uW * mix(0.42, 0.75, breathe), kc * uW * 3.2 * deep - gHd * uW * 26.0 * deep), c, deep);
  float nwk = uNWk > 0.5 ? uNWk : 27.0;
  o.work = mod(gR2.w + float(k) * 7.0, nwk);
  o.uv = vec2(gUVs.x, lv + 0.5);
  o.line = 1.0;
  o.lit = 1.0 - 0.25 * deep * gHd;
  return o;
}

// 41 4次元のドーナツ(クリフォードトーラス): 帯の面を、4次元の球の上の平らなドーナツへ移す。
// 4次元で回して、立体射影で3次元へ落とすと、ドーナツが内と外を入れ替えながら裏返り続ける(3次元の物には無い動き)。
// 面には作品の写真を貼る(長さ方向に作品が並ぶ)。面の四隅を、それぞれの位置で計算するので、すき間なく1枚の面になる。
vec4 clifford(float u, float v){ return vec4(cos(u), sin(u), cos(v), sin(v)) * 0.70710678; }
vec3 stereo(vec4 p){ return p.xyz / max(1.0 - p.w, 0.22); }
O sClifford(){
  vec2 c = uView * 0.5;
  float S = min(uView.x, uView.y) * 0.5;
  float t = uTime * 0.22 + uK * 0.002;
  float a = t + uTilt.x * 1.1, b = t * 0.71 + 0.6 - uTilt.y * 0.9, g = t * 0.13;
  float uC = (float(gIu) + 0.5 + aQ.x * 0.5) / float(${NU}) * 6.2831853;
  float vC = (float(gIv) + 0.5 + aQ.y * 0.5) / float(NVi) * 6.2831853;
  float uM = (float(gIu) + 0.5) / float(${NU}) * 6.2831853;
  float vM = (float(gIv) + 0.5) / float(NVi) * 6.2831853;
  // 立体射影だと、極に近づいた所が画面いっぱいに膨らむ。ドーナツは遠近の射影(視点を4つめの軸の 1.7 に置く)で落とす。
  vec3 P = proj4(rot4(clifford(uC, vC), a, b, g), 1.7);
  vec3 M = proj4(rot4(clifford(uM, vM), a, b, g), 1.7);
  O o = base();
  o.corner = viewRot(vec3(c + P.xy * S, P.z * S), c, 0.35);
  o.centre = viewRot(vec3(c + M.xy * S, M.z * S), c, 0.35);
  float nwk = uNWk > 0.5 ? uNWk : 27.0;
  float fu = uC / 6.2831853 * nwk;
  o.work = mod(floor((uM / 6.2831853) * nwk), nwk);
  o.uv = vec2(fu - floor((uM / 6.2831853) * nwk), vC / 6.2831853);
  // 遠い所(射影で小さくなる所)ほど暗く
  o.lit = clamp(0.55 + 0.45 * (1.0 - length(M) / 4.0), 0.35, 1.1);
  o.gate = 1.0; // 描いた跡の長さに関わらず、面の全部を出す(この形は、跡ではなく4次元の式で決まる)
  return o;
}
// 42 ホップ・ファイブレーション: 4次元の球を、互いにくぐり合う円(ファイバー)の束としてほどく。
// 円の1本1本は、2次元の球の上の1点に対応する(ここでは緯度4段 × 経度16、計64本。帯の幅の64枚が、そのまま64本の円になる)。
// 4次元で回すと、円の束が流れて、入れ子のドーナツが ほどけたり締まったりする。線は光として足し、色は作品の写真から取る。
vec4 hopf(vec3 n, float t){
  float k = inversesqrt(max(2.0 * (1.0 + n.z), 1e-4));
  return k * vec4((1.0 + n.z) * cos(t), n.x * sin(t) - n.y * cos(t), n.x * cos(t) + n.y * sin(t), (1.0 + n.z) * sin(t));
}
O sHopf(){
  vec2 c = uView * 0.5;
  float S = min(uView.x, uView.y) * 0.16;
  float tm = uTime * 0.2 + uK * 0.002;
  float a = tm + uTilt.x * 1.1, b = tm * 0.67 + 0.4 - uTilt.y * 0.9, g = tm * 0.11;
  int ring = gIv / 16, lon = gIv - ring * 16;
  float lat = mix(-0.75, 0.95, (float(ring) + 0.5) / 4.0) + sin(uTime * 0.17 + float(ring)) * 0.08;
  float ph = (float(lon) + 0.5) / 16.0 * 6.2831853 + float(ring) * 0.4;
  vec3 n = vec3(cos(lat) * cos(ph), cos(lat) * sin(ph), sin(lat));
  float t0 = float(gIu) / float(${NU}) * 6.2831853;
  float t1 = float(gIu + 1) / float(${NU}) * 6.2831853;
  vec4 h0 = rot4(hopf(n, t0).yzwx, a, b, g), h1 = rot4(hopf(n, t1).yzwx, a, b, g);
  vec3 A3 = stereo(h0), B3 = stereo(h1);
  vec3 A = viewRot(vec3(c + A3.xy * S, A3.z * S), c, 0.35);
  vec3 B = viewRot(vec3(c + B3.xy * S, B3.z * S), c, 0.35);
  vec3 P = mix(A, B, aQ.x * 0.5 + 0.5);
  vec2 d = B.xy - A.xy; float L = length(d); d = L > 1e-3 ? d / L : vec2(1.0, 0.0);
  O o = base();
  o.centre = (A + B) * 0.5;
  o.corner = P + vec3(vec2(-d.y, d.x) * 0.6 * aQ.y, 0.0);
  float nwk = uNWk > 0.5 ? uNWk : 27.0;
  vec3 pc = photo(mod(float(gIv) * 5.0, nwk), vec2(t0 / 6.2831853, (float(ring) + 0.5) / 4.0));
  o.col = (pc * 0.55 + 0.03) * smoothstep(0.0, 1.8, uPartT);
  o.tex = 0.0; o.alpha = 0.0; o.shape = vec2(L * 0.5, 0.6);
  o.gate = 1.0;
  return o;
}

// 43 光の円錐(時空の光円錐): 描いた跡の点を「いつ・どこで起きた出来事」とみなし、そこから広がる光を、時間を奥行きにして描く。
// 時間を1つの軸にすると、広がる円は円錐になる(相対論の時空図と同じ作り)。点は描いた順に生まれ続け、円錐は育ちながら薄れて消える。
// 柔らかい光の円錐(zach lieberman)を元にした。色は、その点の作品の写真から取る。
O sCone(){
  const int NC = 40, NR = 32;
  int k = gIu / NR, ir = gIu - k * NR;
  float cnt = min(uK, Mf);
  float an = (float(k) + 0.5) / float(NC);
  int j = int(mod(uK - 1.0 - floor(an * max(cnt - 1.0, 0.0)), Mf));
  vec4 r0 = texelFetch(uPath, ivec2(j, 0), 0);
  float ok = texelFetch(uPath, ivec2(j, 1), 0).w;
  float wk = texelFetch(uPath, ivec2(j, 2), 0).w;
  if (ok < 0.5 || cnt < 2.0) return dotAt(gC0, vec2(0.0), vec3(0.0), 0.0, 0.0);
  float S = min(uView.x, uView.y);
  // 円錐の育ち(0 = 生まれた瞬間、1 = 消える)。描いた順に、ずれて生まれる。
  float g = fract(uTime * 0.07 + an * 1.0 + h1 * 0.0);
  float R = S * 0.62 * g, H = S * 0.9 * g;
  vec2 c = uView * 0.5;
  float rho = (float(ir) + 0.5 + aQ.x * 0.5) / float(NR);
  float rhoC = (float(ir) + 0.5) / float(NR);
  float ph = (float(gIv) + 0.5 + aQ.y * 0.5) / float(NVi) * 6.2831853;
  float phC = (float(gIv) + 0.5) / float(NVi) * 6.2831853;
  // 頂点(出来事)は奥(過去)、縁(いま)は手前の面
  vec3 P = vec3(r0.xy + vec2(cos(ph), sin(ph)) * R * rho, -H * (1.0 - rho));
  vec3 M = vec3(r0.xy + vec2(cos(phC), sin(phC)) * R * rhoC, -H * (1.0 - rhoC));
  float amt = 0.9;
  O o = base();
  o.corner = viewRot(P, c, amt);
  o.centre = viewRot(M, c, amt);
  vec3 pc = photo(wk, vec2(phC / 6.2831853, rhoC));
  // 柔らかさ: 縁ほど明るく、育つほど薄れる。頂点のまわりは淡く。
  float soft = smoothstep(0.0, 0.12, g) * pow(1.0 - g, 1.6) * (0.25 + 0.75 * rhoC * rhoC);
  o.col = (pc * 0.3 + 0.01) * soft * smoothstep(0.0, 1.8, uPartT);
  o.tex = 0.0; o.alpha = 0.0;
  o.gate = 1.0;
  return o;
}
// 44 4次元の立方体(超立方体): 24枚の正方形の面に、作品の写真を細かい升目で貼る。
// 4次元で回すと、内側の立方体が外へ裏返って出てくる。升目の すき間から、奥の面が透けて見える。
O sTess(){
  const int G = 58;
  int f = gI / (G * G), q = gI - f * G * G;
  if (f >= 24) return dotAt(gC0, vec2(0.0), vec3(0.0), 0.0, 0.0);
  int iu = q / G, iv = q - iu * G;
  int pr = f / 4, sg = f - pr * 4;
  // 自由に動く2軸(6通り)と、固定する2軸の符号(4通り)
  ivec2 ax = pr == 0 ? ivec2(0, 1) : pr == 1 ? ivec2(0, 2) : pr == 2 ? ivec2(0, 3) : pr == 3 ? ivec2(1, 2) : pr == 4 ? ivec2(1, 3) : ivec2(2, 3);
  ivec2 fx = pr == 0 ? ivec2(2, 3) : pr == 1 ? ivec2(1, 3) : pr == 2 ? ivec2(1, 2) : pr == 3 ? ivec2(0, 3) : pr == 4 ? ivec2(0, 2) : ivec2(0, 1);
  float shrink = 0.78;
  float s0 = ((float(iu) + 0.5) / float(G)) * 2.0 - 1.0, t0 = ((float(iv) + 0.5) / float(G)) * 2.0 - 1.0;
  float sv = s0 + aQ.x * shrink / float(G), tv = t0 + aQ.y * shrink / float(G);
  vec4 pv = vec4(0.0), pm = vec4(0.0);
  pv[ax.x] = sv; pv[ax.y] = tv; pm[ax.x] = s0; pm[ax.y] = t0;
  float fa = (sg & 1) == 1 ? 1.0 : -1.0, fb = (sg & 2) == 2 ? 1.0 : -1.0;
  pv[fx.x] = fa; pv[fx.y] = fb; pm[fx.x] = fa; pm[fx.y] = fb;
  pv *= 0.5; pm *= 0.5;
  float tm = uTime * 0.24 + uK * 0.002;
  // 4次元の回し(xw 面)を速めにして、内側の立方体が外へ出てくるのが数秒で見えるようにする
  float a = tm * 1.7 + uTilt.x * 1.1, b = tm * 0.69 + 0.5 - uTilt.y * 0.9, g = tm * 0.17;
  vec3 P = proj4(rot4(pv, a, b, g), 2.2);
  vec3 M = proj4(rot4(pm, a, b, g), 2.2);
  vec2 c = uView * 0.5;
  float S = min(uView.x, uView.y) * 0.4;
  O o = base();
  o.corner = viewRot(vec3(c + P.xy * S, P.z * S), c, 0.45);
  o.centre = viewRot(vec3(c + M.xy * S, M.z * S), c, 0.45);
  float nwk = uNWk > 0.5 ? uNWk : 27.0;
  o.work = mod(float(f) * 5.0 + 3.0, nwk);
  o.uv = vec2(s0 * 0.5 + 0.5, t0 * 0.5 + 0.5);
  o.lit = clamp(0.5 + 0.5 * (1.0 - length(M) / 3.0), 0.4, 1.1);
  o.gate = 1.0;
  return o;
}

// 45 箱の街(帯ではない): 画面いっぱいの床に、写真を升目に分けた箱が立ち並ぶ。箱の高さは写真の明るさ。
// 本人(2026-11-27):「入りが帯なのは固定。そこから先は全部違ってもいい」。指で押した所は、箱が沈んで波が広がる。
O sCity(){
  const int GX = 40, GY = 86, NB = GX * GY;
  int b = gI / 5, f = gI - b * 5;
  if (b >= NB) return dotAt(gC0, vec2(0.0), vec3(0.0), 0.0, 1.0);
  int by = b / GX, bx = b - by * GX;
  vec2 cell = uView / vec2(float(GX), float(GY));
  vec2 cen = (vec2(float(bx), float(by)) + 0.5) * cell;
  float nwk = uNWk > 0.5 ? uNWk : 27.0;
  float wk = mod(floor(uK / 120.0), nwk);
  vec2 uvC = cen / uView;
  // 写真は縦長の画面に合わせて、真ん中を切り出す
  vec3 pc = photo(wk, uvC);
  float l = dot(pc, vec3(0.2126, 0.7152, 0.0722));
  float H = min(uView.x, uView.y) * 0.18; // 高すぎると写真が読めない(0.32 で確認)
  float dpen = distance(cen, uPen.xy);
  float press = uPen.z * exp(-dpen * dpen / (uW * uW * 30.0));
  float wave = sin(dpen * 0.045 - uTime * 3.0) * uPen.z * exp(-dpen / (uW * 14.0)) * 0.25;
  float h = H * (0.06 + 0.94 * pow(l, 1.4)) * (1.0 - 0.8 * press + wave) * smoothstep(0.0, 1.6, uPartT);
  vec2 hs = cell * 0.5 * 0.86;
  vec3 P, M; float lit;
  if (f == 0) { P = vec3(cen + aQ * hs, h); M = vec3(cen, h); lit = 1.0; }
  else {
    // 横の面: f = 1..4 は、右・左・下・上
    vec2 nd = f == 1 ? vec2(1.0, 0.0) : f == 2 ? vec2(-1.0, 0.0) : f == 3 ? vec2(0.0, 1.0) : vec2(0.0, -1.0);
    vec2 td = vec2(-nd.y, nd.x);
    vec2 e = cen + nd * hs;
    P = vec3(e + td * hs * aQ.x, (aQ.y * 0.5 + 0.5) * h);
    M = vec3(e, h * 0.5);
    lit = f == 1 ? 0.62 : f == 2 ? 0.42 : f == 3 ? 0.78 : 0.5;
  }
  vec2 c = uView * 0.5;
  O o = base();
  o.corner = viewRot(P, c, 1.0);
  o.centre = viewRot(M, c, 1.0);
  o.work = wk;
  o.uv = f == 0 ? (P.xy / uView) : uvC;
  o.lit = lit * (0.85 + 0.25 * smoothstep(0.0, H, h));
  o.gate = 1.0;
  return o;
}

// 46 粒の竜巻(帯ではない): 傾いた床の上に、粒の円盤が並ぶ。粒が渦を巻いて立ち上がり、ふくらんだ塔になり、また円盤に崩れる。
// 塔の中には、粒どうしを結ぶ細い線が走る。床には、塔の影が伸びる。
// 元: Dan (@_nadiaru_) の TouchDesigner のパーティクル(2026-11-27)。本人:「クールでカッコよくて圧倒的な驚きがあれば、作品はあまり見えなくていい」。
const int TK = 9;
vec2 towerXZ(int k, float S){
  int gx = k % 3, gz = k / 3;
  vec2 j = vec2(hsh(uint(k) * 31U + 5U), hsh(uint(k) * 17U + 11U)) - 0.5;
  return (vec2(float(gx), float(gz)) - 1.0) * S * 0.62 + j * S * 0.16;
}
float towerH(int k, float Hb){ return Hb * (0.62 + 0.38 * hsh(uint(k) * 13U + 3U)); }
float riseOf(int k){
  float ph = fract(uTime / 8.0 + hsh(uint(k) * 7U + 1U) * 0.12);
  return smoothstep(0.06, 0.42, ph) * (1.0 - smoothstep(0.72, 0.97, ph));
}
vec3 grainW(int i, float S, float R, float Hb, out float tt, out float lift, out float side){
  int k = i % TK;
  float a1 = hsh(uint(i) * 2U + 101U), a2 = hsh(uint(i) * 5U + 7U), a3 = hsh(uint(i) * 11U + 3U);
  vec2 cp = towerXZ(k, S);
  float th = a1 * 6.2831853;
  // 床の円盤(真ん中に穴のあるドーナツ)
  float rd = R * (0.3 + 0.7 * sqrt(a2));
  vec3 pd = vec3(cp.x + cos(th) * rd, a3 * 3.0, cp.y + sin(th) * rd);
  // 塔: 高さ t、ふくらみが段になって重なる。上ほど速く回る
  tt = a2;
  float Hk = towerH(k, Hb);
  float y = tt * Hk;
  float ang = th + uTime * (0.5 + 1.1 * tt) + float(k);
  float rt = R * 0.5 * (0.72 + 0.34 * sin(y * 0.055 + float(k) * 1.7)) * (0.8 + 0.4 * a3);
  vec3 pt = vec3(cp.x + cos(ang) * rt, y, cp.y + sin(ang) * rt);
  float rise = riseOf(k);
  lift = smoothstep(tt * 0.45, tt * 0.45 + 0.55, rise);
  // 立ち上がる途中は、渦の外へ少し ふくらむ
  vec3 p = mix(pd, pt, lift);
  float mid = lift * (1.0 - lift) * 4.0;
  p.xz += vec2(cos(ang + 1.3), sin(ang + 1.3)) * R * 0.25 * mid;
  side = cos(ang - 2.4); // 光の来る向きとの角度(塔の側面の明暗)
  return p;
}
vec3 camW(vec3 p, vec2 c, float Y0){
  float ya = 0.55 + sin(uTime * 0.07) * 0.35 + uTilt.x * 0.9;
  float pi = 0.62 - uTilt.y * 0.35;
  float x1 = p.x * cos(ya) + p.z * sin(ya), z1 = -p.x * sin(ya) + p.z * cos(ya);
  float y2 = p.y * cos(pi) - z1 * sin(pi), z2 = p.y * sin(pi) + z1 * cos(pi);
  return vec3(c.x + x1, c.y + Y0 - y2, z2);
}
O sTwister(){
  const int NF = 64;
  int NG = ${NU} * NVi - NF * NF;
  vec2 c = uView * 0.5;
  float S = uView.x * 0.82, R = S * 0.2, Hb = uView.y * 0.42, Y0 = uView.y * 0.12;
  float appear = smoothstep(0.0, 1.0, uPartT);
  vec3 gray = vec3(0.80, 0.81, 0.84);
  if (gI >= NG) {
    // 床: 傾いた灰色の板。塔の影が、光と反対へ伸びる
    int q = gI - NG; int fz = q / NF, fx = q - fz * NF;
    vec2 cell = vec2(float(fx), float(fz)) / float(NF) - 0.5;
    vec2 cc = (vec2(float(fx), float(fz)) + 0.5) / float(NF) - 0.5;
    vec3 P = vec3((cell + (aQ * 0.5 + 0.5) / float(NF)) * S * 2.0, 0.0).xzy;
    vec3 M = vec3(cc * S * 2.0, 0.0).xzy;
    float sh = 0.0;
    vec2 Ld = normalize(vec2(0.75, 0.55));
    for (int k = 0; k < TK; k++) {
      vec2 b0 = towerXZ(k, S);
      float L = towerH(k, Hb) * 1.1 * riseOf(k) + R * 0.2;
      vec2 b1 = b0 + Ld * L;
      vec2 pa = M.xz - b0, ba = b1 - b0;
      float hh = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-3), 0.0, 1.0);
      float d = length(pa - ba * hh);
      sh = max(sh, (1.0 - smoothstep(R * 0.25, R * 0.75, d)) * (0.35 + 0.65 * riseOf(k)));
    }
    O o = base();
    o.corner = camW(P, c, Y0); o.centre = camW(M, c, Y0);
    o.col = vec3(0.30, 0.31, 0.34) * (1.0 - 0.72 * sh) * appear; o.tex = 0.0;
    o.gate = 1.0;
    return o;
  }
  float tt, lift, side;
  vec3 w = grainW(gI, S, R, Hb, tt, lift, side);
  vec3 sp = camW(w, c, Y0);
  float lit = mix(0.85, 0.42 + 0.6 * max(side, 0.0), lift) * (0.9 + 0.2 * h2);
  vec3 col = gray * lit * appear;
  // 粒どうしを結ぶ細い線(塔になっている間だけ)。12粒に1本
  if ((gI % 12) == 5 && lift > 0.3) {
    int j = gI + TK * (37 + int(h3 * 40.0));
    if (j < NG) {
      float t2, l2, s2;
      vec3 w2 = grainW(j, S, R, Hb, t2, l2, s2);
      vec3 sp2 = camW(w2, c, Y0);
      vec2 d = sp2.xy - sp.xy; float Ld = length(d);
      if (Ld > 2.0 && Ld < uView.x * 0.22) {
        O o = ori((sp + sp2) * 0.5, d / Ld, Ld * 0.5, 0.35, gray * 0.16 * lift * appear);
        o.alpha = 0.0; o.gate = 1.0;
        return o;
      }
    }
  }
  O o = dotAt(sp, vec2(1.55), col, 1.0, 1.0);
  o.gate = 1.0;
  return o;
}

// 47 生まれる形(帯ではない、2D): 紙の白の上に、黒い塊が生まれ、ふくらみ、くっつき、分かれ、消える。
// 塊のふちは縦の筋になってにじみ、ところどころ粗い升目に崩れる(1ビットの刷り)。塊は、描いた線の上から生まれる。
// 元: Soy Nando「Spontaneous Generation」(2026-11-27)。
O sSpawn(){
  const int GX = 160, GY = 512;
  int gy = gI / GX, gx = gI - gy * GX;
  vec2 cell = uView / vec2(float(GX), float(GY));
  vec2 p = (vec2(float(gx), float(gy)) + 0.5) * cell;
  float tq = floor(uTime * 12.0) / 12.0; // 12コマ/秒で進む(刷りもののコマ送り)
  float cnt = min(uK, Mf);
  float f = 0.0;
  for (int b = 0; b < 8; b++) {
    float hb = hsh(uint(b) * 977U + 13U), hc = hsh(uint(b) * 331U + 7U);
    float an = (float(b / 2) + 0.5) / 4.0;
    int j = int(mod(uK - 1.0 - floor(an * max(cnt - 1.0, 0.0)), Mf));
    vec4 r0 = texelFetch(uPath, ivec2(j, 0), 0);
    bool ok = texelFetch(uPath, ivec2(j, 1), 0).w > 0.5 && cnt > 2.0;
    vec2 base = ok ? r0.xy : uView * vec2(0.25 + 0.5 * hb, 0.2 + 0.6 * hc);
    // 2つずつ組: 同じ所から生まれて、離れたり くっついたりする
    float sgn = (b % 2 == 0) ? 1.0 : -1.0;
    float life = fract(tq / 7.0 + hb);
    float grow = smoothstep(0.0, 0.25, life) * (1.0 - smoothstep(0.8, 1.0, life));
    vec2 drift = vec2(sin(tq * (0.3 + hb * 0.4) + hc * 6.0), cos(tq * (0.25 + hc * 0.35) + hb * 6.0)) * uView.x * 0.12;
    vec2 split = vec2(cos(hb * 6.28), sin(hb * 6.28)) * sgn * uView.x * 0.07 * (0.5 + 0.5 * sin(tq * 0.6 + hc * 5.0));
    vec2 c = base + drift + split;
    float R = uView.x * (0.07 + 0.07 * hc) * grow;
    vec2 d = (p - c) * vec2(1.0, 1.15);
    f += R * R / (dot(d, d) + 1.0);
  }
  float colH = hsh(uint(gx) * 2654U + uint(tq * 12.0) * 7U);          // 列ごとのゆらぎ(縦の筋)
  float run = hsh(uint(gx) * 131U + uint(gy / 6) * 977U + uint(tq * 12.0));  // 縦に長い ひと続き
  float ink = 0.0;
  if (f > 1.0) {
    ink = 1.0;
    // 塊の中の、ふちに沿った白い輪(縦の筋で描く)
    float ring = abs(fract(f * 1.6) - 0.5);
    if (f < 2.6 && ring < 0.08 && colH > 0.35) ink = 0.0;
  } else if (f > 0.42) {
    // にじみ: 縦の筋。塊に近いほど濃い
    float k = (f - 0.42) / 0.58;
    ink = run < k * k * 0.95 ? 1.0 : 0.0;
  }
  // 粗い升目に崩れる所(1ビットの欠け)
  ivec2 blk = ivec2(gx / 5, gy / 8);
  float bh = hsh(uint(blk.x) * 7919U + uint(blk.y) * 104729U + uint(tq * 4.0) * 31U);
  if (f > 0.3 && f < 1.4 && bh < 0.05) ink = 1.0 - ink;
  vec3 paper = vec3(0.925, 0.918, 0.895), black = vec3(0.06, 0.06, 0.065);
  O o = dotAt(vec3(p, 0.0), cell * 0.5 + 0.05, mix(paper, black, ink), 0.0, 1.0);
  o.gate = 1.0;
  return o;
}

// ================================================================
// 48 展開(本人 2026-11-27:「最初の1カットからどんどん展開されていければ、僕の画像や帯は使わなくていい。もっと自由に」
//   続けて「今までのリファレンスでもやってみてほしい。受ける感覚や技術が同じなら、見た目は改善していいし混ぜてもいい。完コピする必要は全然ない」
//   「指の動きで何ができるかも改良していいよ」)
// 描いた帯(最初の1カット)から、止まらずに展開していく1本の流れ。表現を並べ替えるのではなく、同じ粒が形を変え続ける。
//   帯 → 墨の線 → しずく(Soy Nando)→ 砂になって紙に広がる → 紙が鳴って、砂が節の線に集まる(クラドニ図形。Dan の模様)
//   → 紙が傾いて床になる → 砂が鉄の針になり、磁石が 1→2→4→8 と増えて針が立つ(aidoga_lab「RINGING METAL」)
//   → 針が渦の塔に集まる(Dan)→ 塔の粒が、機材の立体(カメラなど。周ごとに替わる)に組み上がる(本人「3Dオブジェクトが消えてる。わかりやすいから組み込みたい」)
//   → その立体が、4次元の向きへ半回転して、鏡に映した形になって戻ってくる(3次元の物を、4次元で回すと裏返る)
//   → 立体の粒が空へ上がり、4次元のドーナツ → 入れ子 → くぐり合う円の束
//   → 円が、2つの円を結ぶ線の束になる(Ayumu Nagamatsu)
//   → 4次元の先(本人「4次元から先をもっと拡張して、理解の外に出るくらい見たことないものに」): 次元が整数でなくなる。
//     線の束が、円の中に無限に円が詰まった図(アポロニウスの網)に凝る → クライン群の極限集合(フラクタル。次元はおよそ1.3〜1.8)へ形を変え続ける
//     → それが球に巻きつき、片方の極から湧いて、渦を巻きながらもう片方の極へ吸い込まれ続ける(自分と同じ形へ戻るので、終わりが無い)
//     → 吸い込まれる極へ飛び込む → 線が描き直され、砂嵐から紙が戻る(「ま」)→ また しずくへ …
//   (光の花びら(zach lieberman)は、本人「これよくわからない」で外した)
// 指(本人「指を動かすと進むだけで、動きと連動していないものも多い」を受けて、どれも指の動きそのものに ついてくるようにした):
//   墨・しずく・砂・針・塔は、指の通った跡に沿って流される(跡は少し残って、ゆっくり消える)。紙の砂は、指の所から広がる輪に集まり、指を動かすと輪ごとついてくる。
//   針は、指が磁石。4次元は、払った向きに回り、惰性で回り続ける。線の束は、横に払うと ねじれ(惰性あり)、縦に払うと上の円が広がる・すぼまる。
// 時刻は uDev.x(秒)。周が回ると、線の所(1.2秒)から続く。
const int DK = 9;
const vec3 D_INK = vec3(0.05, 0.05, 0.055);
const vec3 D_PAPER = vec3(0.925, 0.918, 0.895);
const vec3 D_GRAY = vec3(0.80, 0.81, 0.84);
const vec3 D_EXPO = vec3(0.075, 0.074, 0.078); // 印画紙: 光の当たった所は黒く焼ける(白黒のフォトグラム)
const vec3 D_SHADE = vec3(0.62, 0.62, 0.64);    // 影: 光の届かなかった所は、焼けずに白っぽく残る
const float D_PI = 3.14159265;
float dsm(float a, float b, float t){ return smoothstep(a, b, t); }
vec2 dPath(float age){ // 描いた線の点(age = 何点前か)。2026-11-28: まだ書かれていない所を読まない(線を描きはじめた直後などに、画面の左上の角 (0, 0) を読んで、網の線が角へ集まった)
  float n = min(uK, Mf);
  if (n < 1.0) return uView * 0.5;
  int j = int(mod(uK - 1.0 - clamp(age, 0.0, n - 1.0), Mf));
  return texelFetch(uPath, ivec2(j, 0), 0).xy;
}
float dCnt(){ return max(min(uK, Mf), 2.0); }
// 描いた線の点を「何点前か」ではなく 決まった番号で選ぶ(2026-12-23 本人「林の文字のところも動かすと線が切断されたりしちゃう」)。
// 前は 描き足すたびに 全部の線の結び先が1つずつずれていた。いまは その点が描き直された時だけ替わり、そこへ 線が伸び直す。xy = 点 / z = その点が描かれた時刻
vec3 dPathFix(uint sd){
  for (int k = 0; k < 6; k++) {
    int j = int(hsh(sd + uint(k) * 97U) * Mf);
    if (float(j) >= uK) continue;
    vec4 q = texelFetch(uPath, ivec2(j, 1), 0);
    if (q.w > 0.5) return vec3(texelFetch(uPath, ivec2(j, 0), 0).xy, q.z);
  }
  return vec3(dPath(0.0), -9.0);
}
float dvEnd = 0.0; // 1 = 指の押しを 線の両端それぞれに もう掛けた(真ん中では掛けない)

// しずくの中心(= 磁石の位置 = 塔の位置): 描いた線を9つに分けた、それぞれの真ん中。紙の上でだけ、12コマ/秒で ふらふら動く
vec2 dDropC(int k, float tq, float kt){
  vec2 c = dPath((float(k) + 0.5) / float(DK) * (dCnt() - 1.0));
  c += vec2(sin(tq * 0.7 + float(k) * 1.3), cos(tq * 0.55 + float(k) * 2.1)) * uView.x * 0.02 * (1.0 - kt);
  return c;
}
float dDropR(int k){
  float hk = hsh(uint(k) * 53U + 5U);
  return clamp(sqrt(dCnt() * uDp * 16.0 / (float(DK) * 3.14159)), 22.0, uView.x * 0.12) * (0.75 + 0.55 * hk);
}
float dTowerH(int k){ return uView.y * (0.3 + 0.22 * hsh(uint(k) * 13U + 3U)); }
// 見る位置: kt = 0 で真上から(紙そのもの)、1 で斜め上から(床)。紙の座標(画面の座標)が、そのまま床の座標になる。
float dvCamP = 1.2;
float dvTiltK = 1.0; // 指を追う視点の傾き(見る角度・回り込み)の効き。縦長の画面の植物の場面では弱める(sDev で決める)
float dPit(float kt){ return mix(1.5707963, dvCamP - uTilt.y * 0.15 * dvTiltK, kt); } // 紙を「板」にしない: 紙は画面からはみ出したまま。奥は闇に溶かす
float dYaw(float kt){ return kt * (0.16 + 0.1 * sin(uTime * 0.06) + uTilt.x * 0.5 * dvTiltK); }
float dvCamY = 0.0; // 見る位置を上下に動かす量(画面の画素)。縦長の画面の植物の場面だけ、床ごと絵を下へ(sDev で決める)
vec3 dCam(vec3 p, float kt){
  vec2 c = uView * 0.5;
  float pit = dPit(kt), yaw = dYaw(kt);
  float zm = mix(1.0, uFlat > 0.5 ? 1.45 : 0.94, kt);
  float Y0 = mix(0.0, uView.y * 0.03, kt) + dvCamY * kt;
  float x1 = p.x * cos(yaw) + p.z * sin(yaw), z1 = -p.x * sin(yaw) + p.z * cos(yaw);
  float y2 = p.y * cos(pit) - z1 * sin(pit), z2 = p.y * sin(pit) + z1 * cos(pit);
  return vec3(c.x + x1 * zm, c.y + Y0 - y2 * zm, z2 * zm);
}
// 画面の点(指)が、床のどこに当たるか(遠近は無視した逆算)
vec2 dFloorAt(vec2 s, float kt){
  vec2 c = uView * 0.5;
  float pit = dPit(kt), yaw = dYaw(kt);
  float zm = mix(1.0, uFlat > 0.5 ? 1.45 : 0.94, kt), Y0 = mix(0.0, uView.y * 0.03, kt) + dvCamY * kt;
  float x1 = (s.x - c.x) / zm, y2 = -(s.y - c.y - Y0) / zm;
  float z1 = -y2 / max(sin(pit), 0.2);
  return vec2(x1 * cos(yaw) - z1 * sin(yaw), x1 * sin(yaw) + z1 * cos(yaw));
}
struct DP { vec3 c; vec3 e; vec2 hs; float seg; float rnd; vec3 col; float a; };
DP dDot(vec3 c, vec2 hs, float rnd, vec3 col){ DP d; d.c = c; d.e = c; d.hs = hs; d.seg = 0.0; d.rnd = rnd; d.col = col; d.a = 1.0; return d; }
DP dSeg(vec3 a, vec3 b, float w, vec3 col, float al){ DP d; d.c = a; d.e = b; d.hs = vec2(0.0, w); d.seg = 1.0; d.rnd = 0.0; d.col = col; d.a = al; return d; }
vec3 dCorner(DP d){
  if (d.seg < 0.5) return d.c + vec3(aQ * d.hs, 0.0);
  vec3 m = (d.c + d.e) * 0.5; vec2 dv = d.e.xy - d.c.xy; float L = length(dv); vec2 u = L > 1e-3 ? dv / L : vec2(1.0, 0.0);
  return m + vec3(u * L * 0.5 * aQ.x + vec2(-u.y, u.x) * d.hs.y * aQ.y, (d.e.z - d.c.z) * 0.5 * aQ.x);
}
vec3 dCentre(DP d){ return (d.c + d.e) * 0.5; }
// dCorner の、角を 引数 q で渡す版(粒ごとに1回だけ式を通す時に、角の向き 2本 を求める。式は dCorner と同じ)
vec3 dCornerQ(DP d, vec2 q){
  if (d.seg < 0.5) return d.c + vec3(q * d.hs, 0.0);
  vec3 m = (d.c + d.e) * 0.5; vec2 dv = d.e.xy - d.c.xy; float L = length(dv); vec2 u = L > 1e-3 ? dv / L : vec2(1.0, 0.0);
  return m + vec3(u * L * 0.5 * q.x + vec2(-u.y, u.x) * d.hs.y * q.y, (d.e.z - d.c.z) * 0.5 * q.x);
}
vec2 dShape(DP d){ return d.seg < 0.5 ? d.hs : vec2(max(length(d.e.xy - d.c.xy) * 0.5, 0.3), d.hs.y); }
// 指の通った跡に沿って流す: 跡の各点の速さを、近さと新しさで重みづけして足す(指が止まると、ゆっくり元に戻る)
vec2 dWake(vec2 p, float r){
  vec2 d = vec2(0.0); float ws = 0.0;
  for (int i = 0; i < 10; i++) {
    float age = uTrA[i];
    if (age > 1.6) continue;
    vec2 q = p - uTr[i].xy;
    float w = exp(-dot(q, q) / (2.0 * r * r)) * exp(-age / 0.5);
    d += uTr[i].zw * w; ws += w;
  }
  return ws > 1e-4 ? d / ws * min(ws, 1.0) * 0.085 : vec2(0.0);
}
// 画面の上の位置(遠近を掛けた後)。指の跡は画面の座標なので、跡と比べるときは、ここで比べる
vec2 dScr(vec3 p){
  float zz = p.z * smoothstep(0.0, 1.4, uPart > 0.5 ? uPartT + float(uPart > 1.5) * 9.0 : 0.0);
  vec2 ctr = uView * 0.5;
  return ctr + uCam + (p.xy - ctr - uCam) * 1500.0 / (1500.0 - zz);
}
// なぞった跡(新しい順の10点を線でつなぐ)。なぞった所ほど 1 に近く、離すと0.6秒ほどで消える
float dTrace(vec2 s, float r){
  float r2 = 2.0 * r * r;
  float m = 0.0;
  for (int i = 0; i < 9; i++) {
    float a0 = uTrA[i], a1 = uTrA[i + 1];
    if (a0 > 1.6 || a1 > 1.6 || abs(a1 - a0) > 0.25) continue;
    vec2 p0 = uTr[i].xy, e = uTr[i + 1].xy - p0;
    float h = clamp(dot(s - p0, e) / max(dot(e, e), 1e-3), 0.0, 1.0);
    vec2 q = s - (p0 + e * h);
    m = max(m, exp(-dot(q, q) / r2) * exp(-mix(a0, a1, h) / 0.6));
  }
  if (uTrA[0] < 1.6) { vec2 q = s - uTr[0].xy; m = max(m, exp(-dot(q, q) / r2) * exp(-uTrA[0] / 0.6)); } // 押しただけ・止めている指
  return m;
}
// この面(粒)の持ちもの
float dvA1, dvA2, dvA3, dvTh, dvRk, dvTt, dvHy;
// 見る角度の道のり: 芽は斜め上から → 植物が伸びる間は低く(闇の中の野) → 綿毛が飛ぶと真上へ(焼きついた日光写真を見せる)
float dCamPath(float t){ return uFlat > 0.5 && t < 42.5 ? 1.5707963 : t < 42.5 ? 1.2 - 0.44 * dsm(27.0, 30.5, t) + 0.6 * dsm(34.3, 36.6, t) : 1.2; } int dvK; vec2 dvCk; vec2 dvLine; bool dvValid; float dvS;
DP dLine(){
  vec2 c = uView * 0.5;
  float rh = fract(sin(floor(gV * 24.0) * 12.9898 + 4.1) * 43758.5453);
  bool dry = abs(gV) > 0.5 && rh > 0.45 && sin(dvS * 9.0 + rh * 6.2831853) > 0.2; // 筆のかすれ: 縁の近くの何本かの筋が、ところどころ切れる
  return dDot(dCam(vec3(dvLine.x - c.x, 5.0, dvLine.y - c.y), 0.0), vec2(dvValid && !dry ? 1.35 : 0.0), 0.0, D_INK);
}
// 描いた線に、直線の網をかける(本人の参照: 書の線の点どうしを、まっすぐ結ぶ網)。
// 結ぶ相手は、描いた線を画面の縦の中心で折り返した線の、逆の端から数えた点(糸かけ。直線の重なりから、曲線の包絡が浮かぶ)。
// 「線と、写した線の点どうしを結ぶ」は、後の 線の束(円と、写した円)と同じ規則。冒頭で、その文法を先に見せる。
bool dvWeb;
float dvTu; // 管の上での位置(0〜1)。管が輪に沿って伸びる順番に使う
vec3 dvTy = vec3(0.0, 0.0, -1.0); // 管に刷る字: この面の、管の上での位置(管の面の小片だけが入れる)
// ---- 筆文字「林」と、輪郭の点どうしを結ぶ直線の網(REF 11: 書の筆画と、その輪郭の点を結ぶ網)
// 描いた線が、そのまま筆文字に組み変わり、輪郭の点どうしを まっすぐ結ぶ網が伸びる。網の一部は、指で描いた線にも結ぶ。
vec2 dGlyphPt(int i){ vec2 p = texelFetch(uGlyph, ivec2(i % 1024, i / 1024), 0).xy; float h = uView.y * 0.97; return uView * 0.5 + (p - 0.5) * vec2(h * uGlyphN.z, h); }
// 網の線: 指の押しを、両端それぞれの場所で掛ける(同じ点に結ばれた線は、同じだけ動く = 離れない)。押しの広さ・強さは この場面の値(60px・0.6)
DP dSegW(vec3 a, vec3 b, float w){ a.xy += dWake(dScr(a), 60.0) * 0.6; b.xy += dWake(dScr(b), 60.0) * 0.6; return dSeg(a, b, w, D_INK, 1.0); }
DP dGlyph(float t){
  vec2 c = uView * 0.5;
  int NF = int(uGlyphN.x), NE = int(uGlyphN.y);
  if (dvA1 >= 0.065) { vec2 p = dGlyphPt(gI % NF); return dDot(dCam(vec3(p.x - c.x, 5.0, p.y - c.y), 0.0), vec2(1.3), 0.0, D_INK); } // 筆画の塗り
  // 網は約5千本(多いと、網が真っ黒な塊になった。参照は、線が数えられる所と、重なって灰色になる所がある)
  float h = hsh(uint(gI) * 7U + 5U), h2 = hsh(uint(gI) * 13U + 9U), h3 = hsh(uint(gI) * 17U + 3U);
  vec2 a = dGlyphPt(NF + int(h2 * float(NE)) % NE), e;
  if (h < 0.5) e = dGlyphPt(NF + int(h3 * float(NE)) % NE);    // 輪郭の点どうし(遠くまで)
  else if (h < 0.85) { // 近く: 6つ選んだうち いちばん近い輪郭の点(扇が筆画のまわりに寄る)
    float bd = 1e9;
    for (int j = 0; j < 6; j++) { vec2 q = dGlyphPt(NF + int(hsh(uint(gI) * 31U + uint(j) * 7U + 11U) * float(NE)) % NE); float d = dot(q - a, q - a); if (d > 4.0 && d < bd) { bd = d; e = q; } }
    if (bd > 1e8) e = a;
  }
  float gn = 1.0;
  if (h >= 0.85) { vec3 q = dPathFix(uint(gI) * 17U + 3U); e = q.xy; gn = dsm(0.0, 0.35, uTime - q.z); } // 描いた線にも結ぶ。描き足した所へは、字から 線が伸びて届く
  float g = dsm(1.6 + h * 0.9, 2.3 + h * 0.9, t) * gn;        // 1本ずつ、輪郭から伸びて結ぶ
  vec2 m = mix(a, e, g); dvEnd = 1.0;
  return dSegW(dCam(vec3(a.x - c.x, 5.0, a.y - c.y), 0.0), dCam(vec3(m.x - c.x, 5.0, m.y - c.y), 0.0), 0.16);
}
vec2 dAnchor(int k){ // 画面のふちの近くの7点(左右非対称)。網の外形は、描いた線ではなく、この多角形が決める(四隅に、大きさの違う白い三角が残る)
  vec2 a = k == 0 ? vec2(0.04, 0.07) : k == 1 ? vec2(0.52, 0.012) : k == 2 ? vec2(0.965, 0.13) : k == 3 ? vec2(0.988, 0.6) : k == 4 ? vec2(0.76, 0.978) : k == 5 ? vec2(0.2, 0.948) : vec2(0.015, 0.46);
  return a * uView;
}
DP dWeb(float t){
  vec2 c = uView * 0.5;
  float cnt = dCnt();
  float h = hsh(uint(gI) * 7U + 5U), h2 = hsh(uint(gI) * 13U + 9U);
  vec2 a = dPath(floor(dvA2 * (cnt - 1.0))), e;
  if (h < 0.56) e = dPath(floor(h2 * (cnt - 1.0)));                                            // 線の中どうし(中・長距離)
  else if (h < 0.76) e = dAnchor(min(6, int(h2 * 7.0)));                                        // 線から、ふちの点へ(扇)
  else if (h < 0.96) e = dPath(floor(clamp(dvA2 + (h2 - 0.5) * 0.16, 0.0, 1.0) * (cnt - 1.0)));  // 近く(筆画に沿う細かい網)
  else { a = dAnchor(min(6, int(h2 * 7.0))); e = dAnchor(min(6, int(fract(h2 * 7.0 + 0.37) * 7.0))); } // ふちの点どうし
  float g = dsm(1.1 + h * 0.9, 1.7 + h * 0.9, t); // 1本ずつ、線から伸びて結ぶ
  vec2 m = mix(a, e, g); dvEnd = 1.0;
  return dSegW(dCam(vec3(a.x - c.x, 5.0, a.y - c.y), 0.0), dCam(vec3(m.x - c.x, 5.0, m.y - c.y), 0.0), 0.17);
}
// しずく(1ビットの刷り): ふちは縦の筋ににじむ。3つに1つのしずくには、目のような白い輪
DP dDrop(float kt){
  vec2 c = uView * 0.5;
  float tq = floor(uTime * 12.0) / 12.0;
  bool halo = dvA3 < 0.16;
  float br = 1.0 + 0.07 * sin(tq * 2.1 + float(dvK) * 1.9);
  float rd = halo ? dvRk * br * (1.0 + 0.4 * dvA2) : dvRk * br * sqrt(dvA2);
  vec2 p = dvCk + vec2(cos(dvTh), sin(dvTh)) * rd;
  vec2 hs = vec2(1.35);
  if (halo) { hs = vec2(0.55, 1.5 + 4.5 * dvA1); p.y += (hsh(uint(gI) * 7U + uint(tq * 12.0)) - 0.5) * 4.0; }
  vec3 col = (dvK % 3 == 0 && !halo && dvA2 > 0.33 && dvA2 < 0.43) ? D_PAPER : D_INK;
  return dDot(dCam(vec3(p.x - c.x, 5.0, p.y - c.y), kt), hs, 0.0, col);
}
// ---- 太陽(指)と、印画紙。紙は光で黒く焼け、光の届かなかった所(砂・影)は白く残る
vec3 dSunAt(vec2 s, float kt){ vec2 f = dFloorAt(s, kt); return vec3(f.x, uView.y * 2.0, f.y); }
vec3 dSunP(float kt){ return dSunAt(uSun.xy + vec2(0.0, dvCamY * kt * (1.0 - uSun.z)), kt); } // 見る位置を動かしても、触っていない間の太陽の巡り(床の上の位置)は これまでのまま。触っている間は指の下
// カメラの方向(床の座標で)
vec3 dCamDir(float kt){ float pit = dPit(kt), yaw = dYaw(kt); return vec3(-sin(yaw) * cos(pit), sin(pit), cos(yaw) * cos(pit)); }
float dExpo(vec2 fp, float t){
  if (t >= 42.5) return 0.0;
  vec2 sf = dFloorAt(uSun.xy, 1.0);
  float de = clamp(length(fp - sf) / length(uView), 0.0, 1.0);
  return dsm(17.4 + de * 0.15, 18.4 + de * 0.15, t); // 紙が焼ける。2026-11-28(監査: 焼ける前線が、紙の升目(1辺 約40px)の四角い段になって見えた)→ ほぼ一様に焼く。以前: 太陽の真下から外へ 1.8秒かけて
}
// 光のほうから、床へ影を投げる
vec3 dCast(vec3 P, vec3 L){ float dy = max(L.y - P.y, L.y * 0.12); vec3 S = L + (P - L) * (L.y / dy); S.y = 0.6; return S; }
// ---- 砂と、鳴る紙(クラドニ図形)
// 板の上の砂は、板が鳴ると「揺れない所(節)」へ集まる。節は f = 0 の線。f の形は、鳴り方(n, m)で決まる。
// 砂の1粒は、もとの場所から、いちばん近い節の線へ移る(ニュートン法で f = 0 へ寄せる)。
vec2 dSandUV(){
  vec2 uv = vec2(hsh(uint(gI) * 13U + 17U), hsh(uint(gI) * 19U + 5U));
  uv.y += 0.012 * sin(uv.x * 18.0 + uv.y * 6.0); // 眠っている砂丘(わずかな濃淡)
  return uv;
}
// 板の座標 ⇔ 画面の点。板は画面より大きく、縁を見せない(模様の式は周期的に続く)。斜めに置いて、指で回す(本人「クラドニ図形を斜めにした場合、四角にする必要があるのか」)
// 2026-11-29 本人「クラドニが画面のサイズに限定されてるの微妙」: 板を、画面より大きな正方形にした(以前は画面の 9割 × 8.4割の長方形で、図形が画面の形に収まっていた)。
// 板の中心は画面の中心から少しずらす(図形の一部を切り取って見ている)。画面に見える範囲が狭くなる分、鳴り方の数を 2倍にした(板の縁は見えないので、整数でなくてよい。1.3倍では線が3本ほどしか入らなかった)
const float CHL_K = 2.0;
vec2 dPlateC(){ return uView * vec2(0.58, 0.46); }
float dPlateL(){ return max(uView.x, uView.y) * 1.3; }
vec2 dPlate(vec2 uv){ vec2 q = (uv - 0.5) * dPlateL(); float co = cos(uChlR), si = sin(uChlR); return dPlateC() + vec2(co * q.x - si * q.y, si * q.x + co * q.y); }
vec2 dPlateUV(vec2 s){ vec2 d = s - dPlateC(); float co = cos(uChlR), si = sin(uChlR); return vec2(co * d.x + si * d.y, -si * d.x + co * d.y) / dPlateL() + 0.5; }
vec2 dSandScr(){ return uView * 0.5 + (dSandUV() - 0.5) * uView * 1.08; } // 砂は画面いっぱい(少しはみ出す)
float chlF(vec2 uv, float n, float m, float sg){ n *= CHL_K; m *= CHL_K; return cos(n * D_PI * uv.x) * cos(m * D_PI * uv.y) + sg * cos(m * D_PI * uv.x) * cos(n * D_PI * uv.y); }
vec2 chlG(vec2 uv, float n, float m, float sg){
  float a = n * CHL_K * D_PI, b = m * CHL_K * D_PI;
  return vec2(-a * sin(a * uv.x) * cos(b * uv.y) - sg * b * sin(b * uv.x) * cos(a * uv.y),
              -b * cos(a * uv.x) * sin(b * uv.y) - sg * a * cos(b * uv.x) * sin(a * uv.y));
}
// 指で鳴らす: 指の所から同心円の波が板に広がり、砂はその輪(節)にも集まる。指を動かすと、輪ごと砂がついてくる。速く動かすと輪が細かくなる。
float chlRing(vec2 uv, out vec2 g){
  vec2 asp = vec2(0.9 * uView.x, 0.84 * uView.y) / (0.84 * uView.y);
  vec2 fu = dPlateUV(uFing.xy);
  vec2 d = (uv - fu) * asp; float r = length(d) + 1e-4;
  float k = 26.0 + 40.0 * uPenV;
  g = -k * sin(k * r) * d * asp / r;
  return cos(k * r);
}
#ifdef TY_FORM
// ---- 字(?type=mix): 砂の一部が、節の線ではなく 字へ集まる(P4: 行を左右いっぱいに組んだ大きい字。線だけの絵が 字を貫いて全面に走り、絵の区画ごとに 字の塗りと抜きが入れ替わる)。
// 字専用の粒は無い。字の墨から uTyChl.z px の内で眠っていた砂だけが 字へ行き、ほかの砂は もとのクラドニの線へ行く(節の線の図形は そのまま残り、砂が減る分だけ細くなる)。
// 字の刷り方は、クラドニの区画(板が上へ揺れる側 / 下へ揺れる側)で入れ替わる: 上へ揺れる側では 砂が墨の上に乗り(細い1本の線)、下へ揺れる側では 墨から少し離れた両側に乗る(中抜きの字)。
// 節の線が その境。鳴り方が替わると 区画が入れ替わり、字の砂は 墨 ⇔ 輪郭 へ跳ねて移る。
// (はじめは 式そのものに 字からの距離を混ぜた。字のまわりの式が正に持ち上がり、字の塊の中から 節の線が消えて「砂で書いた字」だけになった。輪を重ねると ふくらんだ太い字になった)
float dvTyW = 0.0;  // chlProj を呼ぶ側が入れる(dChl: 前の鳴り方・次の鳴り方それぞれの字の重み / dGrass: 次の鳴り方の重み)
float dvTyOn = 0.0; // chlProj が返す: この砂が 字へ行ったか
float dvTyHol = 0.0; // 1 = どの区画でも中抜き(芽: 毛の根は 墨の両側の輪郭に並ぶ)
vec3 tyFld(vec2 uv){ // 板の uv → (字の墨までの距離 px, 板の uv での勾配)
  vec4 T = textureLod(uTyFld, dPlate(uv) / uView, 0.0);
  vec2 n = T.gb * 2.0 - 1.0; float co = cos(uChlR), si = sin(uChlR);
  return vec3(T.r * uTyChl.w, vec2(co * n.x + si * n.y, -si * n.x + co * n.y) * dPlateL());
}
float tyWk(vec2 uv){ // その場所で、字へ行く砂の割合
  vec2 fq = dPlate(uv) - uFing.xy;
  float w = dvTyW * (1.0 - uTyChl2.z * uFing.z * exp(-dot(fq, fq) / (2.0 * 110.0 * 110.0))); // 指の所は、字がほどけて 砂が節へ流れる
  return clamp(w * (1.0 - 0.8 * uChlFx.z), 0.0, 1.0);                                        // 鳴らし続ける(長押し)と、全体がほどける
}
#endif
vec2 chlProj(vec2 uv, float n, float m, float sg, float ring){
#ifdef TY_FORM
  dvTyOn = 0.0;
  if (dvTyW > 0.001) {
    vec3 T = tyFld(uv);
    float wk = tyWk(uv), PL = dPlateL(), L2 = PL * PL;
    if (T.x < uTyChl.z && hsh(uint(gI) * 131U + 7U) < wk) {
      // 字画のすぐそばで眠っていた砂は、字画そのものへ(細い1本の砂の線。字を囲む輪・中抜きは やめた: 丸い袋文字に見えた)
      for (int i = 0; i < 3; i++) { uv -= T.x * T.yz / L2; T = tyFld(uv); }
      // 字の砂も、節の線へ わずかに引かれる(字は 板の揺れの形に沿って 少し歪む)
      { float gr = CHL_K * D_PI * max(abs(n), abs(m)), f = chlF(uv, n, m, sg); vec2 g = chlG(uv, n, m, sg); uv -= uTyChl2.y * f * g / (dot(g, g) + 0.15 * gr * gr); }
      dvTyOn = 1.0;
      return uv;
    }
    // ほかの砂は 節の線へ行く。ただし 字画のすぐそば(幅 b)では、式を「字画で 0、離れると正」に差し替える:
    // 板が上へ揺れる側では 0 になるのは字画だけ(細い1本)。下へ揺れる側では、字画の縁(b ほど離れた所)にも 0 の線ができ、節の線は そこへ なめらかに曲がって つながる
    // (節の線は 字画を横切らず、字画の縁を回って 向こうへ続く)。(2回めの試し。1回めは、距離を読み替えて 線を字画へ吸い寄せた。線が ひび割れのように折れ、砂が散った)
    float b = uTyChl2.x, kk = 1.5707963 / b;
    for (int i = 0; i < 5; i++) {
      float f = chlF(uv, n, m, sg); vec2 g = chlG(uv, n, m, sg);
      float ph = min(kk * T.x, 1.5707963), w = wk * (1.0 - smoothstep(0.6 * b, 1.8 * b, T.x));
      f = mix(f, 2.0 * sin(ph), w); g = mix(g, 2.0 * kk * cos(ph) * T.yz, w);
      vec2 st = f * g / (dot(g, g) + 1e-3);
      float lim = mix(0.08, 0.7 * b / PL, w);
      float L = length(st); if (L > lim) st *= lim / L;
      uv -= st; T = tyFld(uv);
    }
    return uv;
  }
#endif
  for (int i = 0; i < 5; i++) {
    float f = chlF(uv, n, m, sg); vec2 g = chlG(uv, n, m, sg);
    if (ring > 0.001) { vec2 gr; float fr = chlRing(uv, gr); f = mix(f, fr, ring); g = mix(g, gr, ring); }
    vec2 st = f * g / (dot(g, g) + 1e-3);
    float L = length(st); if (L > 0.08) st *= 0.08 / L;
    uv -= st;
  }
  return uv; // 板の外へも模様が続く(縁で止めない)
}
DP dSand(){
  vec2 c = uView * 0.5; vec2 p = dSandScr();
  return dDot(dCam(vec3(p.x - c.x, 5.0, p.y - c.y), 0.0), vec2(0.62), 0.0, D_INK); // 眠った砂は、灰色の ざらつき(大きいと黒い板になった)
}
DP dChl(float t, float kt){
  vec2 c = uView * 0.5;
  vec2 uv0 = dPlateUV(dSandScr());
  float ring = 0.0; // 指の所から輪が広がるのは やめた(本人 2026-11-28: 歪むだけ)。叩く(タップ)・鳴らし続ける(長押し)に替えた。以前: uFing.z * 0.85 * (1.0 - kt)
#ifdef TY_FORM
  dvTyW = uTyChl.x;
  vec2 ua = chlProj(uv0, uChl.x, uChl.y, uChl2.x, ring); float tyA = dvTyOn;
  dvTyW = uTyChl.y;
  vec2 ub = chlProj(uv0, uChl.z, uChl.w, uChl2.y, ring); float tyB = dvTyOn;
  dvTyW = 0.0;
#else
  vec2 ua = chlProj(uv0, uChl.x, uChl.y, uChl2.x, ring);
  vec2 ub = chlProj(uv0, uChl.z, uChl.w, uChl2.y, ring);
#endif
  float x = uChl2.z;
  // 2026-11-30 本人「動きの質自体が弱い」: 以前は、全部の砂が同じ調子で、前の線から次の線へ まっすぐ滑っていた(形の入れ替えに見えた)。
  // 砂の動きに直した: 新しい鳴り方で大きく揺れる所(腹)にいる粒ほど、先に、強く弾かれる。節の近くの粒は、ほとんど動かない。
  // 粒は3〜5回、向きを変えながら跳ねて進み、跳ねは小さくなり、節の線に着くと止まる(行き過ぎない)。線は、端から少しずつ濃くなる
  float amp = clamp(abs(chlF(ua, uChl.z, uChl.w, uChl2.y)) * 0.5, 0.0, 1.0);
  float hg = hsh(uint(gI) * 29U + 3U);
  float t0 = (1.0 - amp) * 0.22 + hg * 0.10;
  float pp = clamp((x - t0) / (0.5 + 0.18 * hg), 0.0, 1.0);
  float ee = 1.0 - pow(1.0 - pp, 3.0);
  float nh = 3.0 + floor(hg * 3.0), hp = pp * nh, hi = floor(hp), hf = hp - hi;
  float arc = 4.0 * hf * (1.0 - hf) * (1.0 - pp) * step(0.001, pp) * step(pp, 0.999);
  vec2 hd2 = vec2(hsh(uint(gI) * 37U + uint(hi) * 101U + 1U), hsh(uint(gI) * 41U + uint(hi) * 131U + 7U)) - 0.5;
  vec2 uv = mix(ua, ub, ee) + hd2 * arc * amp * 0.035;
  float lift = arc * amp * 46.0; // 跳ねた粒は、紙から浮く
  float wait = amp * (1.0 - step(0.001, pp)) * step(0.0005, x); // 弾かれる前の粒は、その場で細かく震える
  // 鳴り方が変わる間と、指で押している間は、砂が跳ねる
  float tq = floor(uTime * 30.0);
  vec2 jr = vec2(hsh(uint(gI) * 3U + uint(tq) * 7U), hsh(uint(gI) * 5U + uint(tq) * 11U)) - 0.5;
  uv += jr * 0.55 * (0.0018 + 0.022 * wait + (0.004 + uPenV * 0.02) * uPen.z * (1.0 - kt) + 0.026 * uChlFx.z * (1.0 - kt)); // 0.55: 板が大きくなった分(画素での揺れを、以前と同じくらいに)
  // 叩くと、砂が粒ごとに違う向きへ跳ね上がり、新しい鳴り方の線へ落ちて集まり直す
  vec2 hd = vec2(hsh(uint(gI) * 17U + uint(uChlFx.y) * 31U), hsh(uint(gI) * 23U + uint(uChlFx.y) * 37U)) - 0.5;
  uv += hd * uChlFx.x * 0.17 * 0.55 * (1.0 - kt);
  vec2 p = dPlate(uv);
#ifdef TY_FORM
  float tySz = mix(1.0, uTyChl2.w, mix(tyA, tyB, ee)); // 字へ行った砂は、細かい粒に
  return dDot(dCam(vec3(p.x - c.x, 5.0 + lift * (1.0 - kt) + 40.0 * uChlFx.x * hsh(uint(gI) * 7U + uint(uChlFx.y)), p.y - c.y), kt), vec2(tySz * 1.05 * (1.0 + 0.5 * uChlFx.x) * (1.0 + 0.3 * arc * amp)), 0.0, mix(D_INK, D_PAPER * (0.8 + 0.2 * dvA1), dExpo(p - c, t))); // 紙が焼けると、砂の図形は白く抜ける(ネガ)
#else
  return dDot(dCam(vec3(p.x - c.x, 5.0 + lift * (1.0 - kt) + 40.0 * uChlFx.x * hsh(uint(gI) * 7U + uint(uChlFx.y)), p.y - c.y), kt), vec2(1.05 * (1.0 + 0.5 * uChlFx.x) * (1.0 + 0.3 * arc * amp)), 0.0, mix(D_INK, D_PAPER * (0.8 + 0.2 * dvA1), dExpo(p - c, t))); // 紙が焼けると、砂の図形は白く抜ける(ネガ)
#endif
}
// ---- 鉄の針と磁石(aidoga_lab「RINGING METAL」: 眠った粉が、力の線に沿って立つ)
// 磁石は しずくの真ん中(のちに塔が立つ所)の上。時間とともに 1 → 2 → 4 → 8 本。指も磁石(いちばん強い)。
DP dNeedle(float t, float kt){
  vec2 c = uView * 0.5;
  vec2 uv = chlProj(dPlateUV(dSandScr()), uChl.z, uChl.w, uChl2.y, 0.0);
  vec2 p = dPlate(uv);
  vec3 base = vec3(p.x - c.x, 2.0, p.y - c.y);
  vec2 g = chlG(uv, uChl.z, uChl.w, uChl2.y);
  vec2 tg = normalize(vec2(-g.y, g.x) + vec2(1e-5, 0.0));
  vec3 flatD = vec3(tg.x, 0.0, tg.y);
  vec3 B = vec3(0.0);
  for (int j = 0; j < 8; j++) {
    float tj = 21.0 + (j == 0 ? 0.0 : j < 2 ? 1.5 : j < 4 ? 3.0 : 4.5);
    float sj = dsm(tj, tj + 0.6, t) * (1.0 - dsm(27.0, 28.5, t));
    if (sj <= 0.0) continue;
    vec2 mc = dDropC(j, 0.0, 1.0) - c;
    vec3 d = base - vec3(mc.x, 70.0, mc.y); float r = max(length(d), 12.0);
    B += (j % 2 == 0 ? 1.0 : -1.0) * sj * d / (r * r * r);
  }
  if (uPen.z > 0.0) {
    vec2 ff = dFloorAt(uPen.xy, kt);
    vec3 d = base - vec3(ff.x, 55.0, ff.y); float r = max(length(d), 12.0);
    B += 2.2 * uPen.z * d / (r * r * r);
  }
  float bm = length(B) * 1.0e4;
  float stand = smoothstep(0.12, 1.3, bm);
  vec3 dir = bm > 1e-6 ? normalize(mix(flatD, B / length(B), stand)) : flatD;
  if (dir.y < 0.0) dir = -dir; // 針は向きを持たない。立つときは上へ
  float L = 4.0 + 12.0 * stand;
  vec3 ctr = base + dir * stand * dvA3 * 64.0;
  vec3 a = dCam(ctr - dir * L * 0.5, kt), b = dCam(ctr + dir * L * 0.5, kt);
  float lit = 0.45 + 0.55 * abs(dot(dir, normalize(vec3(-0.5, 0.8, 0.3))));
  return dSeg(a, b, 0.6, D_GRAY * lit * (0.85 + 0.3 * dvA1), 1.0);
}
// ---- 塔(Dan): 段にふくらんだ渦。上ほど速く回る。指でなぞると、なぞった向きへ しなる(上ほど大きく)
float dTowerAng(float t){ return dvTh + max(t - 27.0, 0.0) * (0.5 + 1.1 * dvTt); }
DP dTower(float t, float kt){
  vec2 c = uView * 0.5;
  float H = dTowerH(dvK);
  float y = dvTt * H;
  float ang = dTowerAng(t);
  float rt = dvRk * 1.25 * (0.72 + 0.34 * sin(y * 0.05 + float(dvK) * 1.7)) * (0.8 + 0.4 * dvA3);
  vec3 w = vec3(dvCk.x - c.x + cos(ang) * rt, y, dvCk.y - c.y + sin(ang) * rt);
  vec3 col = D_GRAY * (0.42 + 0.6 * max(cos(ang - 2.4), 0.0)) * (0.9 + 0.2 * dvA1);
  return dDot(dCam(w, kt), vec2(1.5), 1.0, col);
}
// ---- 芽(針の場面の置きかえ): 図形の線の上の砂が、芽になって立つ。向く先は磁石ではなく光(指)。
// 1本の芽は4つの粒(4つの節)。根もとは暗く、先ほど光る。しずくの所から順に(1 → 2 → 4 → 9)、背の高い株が育つ。指の下は、よく伸びる。
DP dGrassOld(float t, float kt){
  vec2 c = uView * 0.5;
  int bid = gI / 4; int j = gI - bid * 4;
  vec2 buv = vec2(hsh(uint(bid) * 13U + 17U), hsh(uint(bid) * 19U + 5U));
  vec2 jit = (vec2(hsh(uint(bid) * 23U + 1U), hsh(uint(bid) * 31U + 9U)) - 0.5) * 7.0;
  vec2 R = dPlate(chlProj(dPlateUV(c + (buv - 0.5) * uView * 1.08), uChl.z, uChl.w, uChl2.y, 0.0)) - c + jit;
  float hb = hsh(uint(bid) * 7U + 3U);
  float gr = dsm(19.6 + hb * 1.4, 21.8 + hb * 1.4, t);
  float boost = 0.0;
  for (int k = 0; k < DK; k++) {
    float tk = 21.0 + (k == 0 ? 0.0 : k < 2 ? 1.5 : k < 4 ? 3.0 : 4.5);
    float sk = dsm(tk, tk + 1.4, t);
    if (sk <= 0.0) continue;
    vec2 dd = R - (dDropC(k, 0.0, 1.0) - c);
    boost = max(boost, sk * exp(-dot(dd, dd) / (2.0 * 64.0 * 64.0)));
  }
  vec3 L = dSunP(kt);
  vec2 dL = L.xz - R;
  float fb = uSun.z * exp(-dot(dL, dL) / (2.0 * 95.0 * 95.0));
  float tall = step(0.66, hb);
  float H = (mix(3.0 + 5.0 * hb, 22.0 + 60.0 * (hb - 0.66), tall) + 78.0 * boost + 56.0 * fb) * gr;
  vec2 lean = dL / L.y * 1.7;
  float ll = length(lean); if (ll > 1.1) lean *= 1.1 / ll;
  lean += vec2(sin(uTime * 1.3 + R.x * 0.02 + R.y * 0.013), cos(uTime * 1.1 + R.y * 0.017)) * 0.16; // 風
  lean += dWind(dScr(dCam(vec3(R.x, 0.0, R.y), kt))) * vec2(1.0, 1.3); // なぞると(マウスは触れずに動かすだけでも)、手で撫でたように倒れ、ばねで行き過ぎながら戻る(画面ごと歪ませない)
  // タップの衝撃(2026-11-28 本人: 歪むだけが残念、タップでも動かしたい): 押した所から輪が広がる。輪が通ると芽が外へ倒れ、行き過ぎて揺れ戻る
  float shf = 0.0;
  for (int i = 0; i < 4; i++) {
    float ag = uTime - uShk[i].z;
    if (uShk[i].w <= 0.0 || ag < 0.0 || ag > 3.2) continue;
    vec2 S = dFloorAt(uShk[i].xy, kt);
    vec2 dv = R - S; float dd = length(dv);
    float ta = ag - dd / 560.0;
    if (ta < 0.0) continue;
    float A = uShk[i].w * exp(-ta * 2.1) * exp(-dd / 1100.0);
    lean += (dd > 1e-3 ? dv / dd : vec2(0.0)) * A * 2.3 * cos(ta * 10.0); // 2026-11-29: 衝撃の輪で芽が倒れる量 1.5 → 2.3(応答が小さいとの監査)
    H *= 1.0 + 0.35 * A * max(cos(ta * 10.0), 0.0);
    shf += A * exp(-ta * 7.0); // 輪が通る所の芽が、ひととき光る(輪そのものが見える)
  }
  float sq = 0.3 * min(length(lean), 1.0);
  float u0 = float(j) * 0.25, u1 = u0 + 0.25;
  vec3 a = vec3(R.x + lean.x * H * u0 * u0, H * u0 * (1.0 - sq * u0), R.y + lean.y * H * u0 * u0);
  vec3 b = vec3(R.x + lean.x * H * u1 * u1, H * u1 * (1.0 - sq * u1), R.y + lean.y * H * u1 * u1);
  vec3 col = mix(D_EXPO * 2.2, D_PAPER, pow(u1, 0.8)) * (0.85 + 0.3 * dvA1) * (1.0 + 1.4 * min(shf, 1.0)); // 根もとは黒に沈み、先だけ白く光る
  return dSeg(dCam(a, kt), dCam(b, kt), 0.5 - 0.28 * u0, col, 1.0);
}
// ---- 毛(2026-11-30 作り直し。本人「クラドニはこれでいいけど、毛が生えるクラドニ弱いね」)。以前の芽は dGrassOld(URL に ?grass=old で戻せる)
// 以前の弱さ: 毛が数px と短く、どれも同じ向きで、節の線が「少し毛羽立った太い線」にしか見えなかった。伸び方も全部が同じ調子で、21〜27秒の間 絵がほとんど変わらなかった。
// 作り直し: 毛は、節の線を根もとにして、板が上へ揺れる側(f > 0)へ、揺れの勾配(節 → 腹)に沿って寝て伸びる。線に沿う向きへ斜めに梳かれるので、腹のまわりで渦(つむじ)を巻く。
//   反対側(f < 0)は短い下毛だけ。線の片側は くっきり残り、図形は「毛の面」と「黒い面」の入れ替わりとして読める(クラドニの符号の市松)。
//   毛は3種: 短い下毛(灰色)、中の毛、長い上毛(白。2本ぶんの粒 8節で1本)。根もとは白い芯として残る。長さは模様の細かさ(鳴り方)に合わせる。
// 動き: 生える前線が、画面の左下の外から弧になって渡る。1本ずつ、巻いた先をほどきながら勢いよく出て、行き過ぎて戻り(ばね)、そのあと ゆっくり伸び続ける。長い毛ほど遅い。
//   生えたあとは、波が毛並みを渡る(穂波: 速く倒れ、ゆっくり巻きながら戻る)。なぞると、なぞった向きへ梳かれて暗く沈む。タップは衝撃の輪(以前と同じ)。
// ---- 毛 → 植物のつなぎ(2026-11-30 本人「毛のクラドニから花うまく繋がってないかも？ 別の場所から花が生えて前を何かが横切る」)
// 以前: 粒ごとに ばらばらの時刻に、毛の位置から株の中の位置へ まっすぐ飛んだ(毛の位置と株は無関係なので、粒が画面を横切った。株は毛と関係のない所から生えた)。
// いま: 毛は、いちばん近い株の根を中心に、つむじ(渦)に梳かれて巻き込まれ、渦の中心へ消える。その中心から茎が立つ。
//   粒の受け持ちの入れ替え(巻き込まれた株 → 自分の株)は、渦の中心で大きさが 0 の間に済ませる(見えない)。粒は自分の株の根から出て、育つ株の中の位置へ上がる。
//   株から遠い毛(画面の外・奥の帯)は、その場で根もとへ引っ込む。
// 株の根(床の座標)。dPlant の中の置き方と同じ値(縦長の lp の表を変えたら、ここも合わせる)
int dPlantN(){ return uView.y > uView.x * 1.3 ? 7 : DK; }
vec2 dPlantRoot(int k){
  if (uView.y > uView.x * 1.3) {
    vec2 lp = k == 0 ? vec2(-0.04, 0.2) : k == 1 ? vec2(-0.36, 0.3) : k == 2 ? vec2(0.5, -0.1) : k == 3 ? vec2(0.18, -0.1) : k == 4 ? vec2(-0.41, 0.05) : k == 5 ? vec2(0.33, 0.12) : vec2(-0.06, -0.26);
    return lp * uView;
  }
  float por = clamp(uView.y / uView.x - 1.0, 0.0, 1.0);
  vec2 spr = vec2(((float(k) + 0.5) / float(DK) - 0.5) * uView.x * mix(1.04, 1.75, por) + (hsh(uint(k) * 61U + 9U) - 0.5) * uView.x * 0.05, (hsh(uint(k) * 53U + 3U) - 0.5) * uView.y * mix(0.6, 0.75, por));
  return mix(dDropC(k, 0.0, 1.0) - uView * 0.5, spr, 0.82);
}
float dvWhS = 0.0, dvWhTe = 99.0; // つむじ: 巻き込まれ具合(1 で中心に消えた)と、自分の株の根から出はじめる時刻
vec3 dvPlantR = vec3(0.0);        // dPlant が決めた、この粒の株の根(床の座標)
const float WH_T0 = 26.9, WH_D = 1.15, WH_A = 2.3;
// 1点を、渦の中心 N のまわりで巻き込む。遠い点ほど遅れて動きだす(内側が先に回るので、毛が渦の腕に梳かれる)
vec3 dWhorl(vec3 P, vec2 N, float Rc, float sgn, float hj, float t, out float s, out float te){
  vec2 v = P.xz - N; float r0 = length(v);
  float Ts = WH_T0 + 0.95 * pow(min(r0 / Rc, 1.3), 0.8) + 0.25 * hj;
  float g = clamp((t - Ts) / WH_D, 0.0, 1.0);
  s = g * g; te = Ts + WH_D;
  float a = sgn * WH_A * (0.45 * g + 0.55 * s) * (0.75 + 0.5 * hj);
  float co = cos(a), si = sin(a);
  vec2 w = vec2(co * v.x - si * v.y, si * v.x + co * v.y) * (1.0 - s);
  return vec3(N.x + w.x, P.y * (1.0 - s), N.y + w.y);
}
// ---- 毛 → 植物のつなぎ、直し 2(2026-12-01 本人「花の部分はまだ無駄な横切りもある」)。以前の版(上の dWhorl で、短い辺の 0.42倍 までの毛を株の根へ運ぶ)は ?join=prev
// 横切りの正体は 3つ: (1) 縦長で、見る位置を下げる動き(dvCamY。27.0〜29.5秒に 画面の高さの 3割)が 毛にも掛かり、毛の全体が下へ滑った。(2) 渦が遠い毛(画面で 200px 先)まで株の根へ運んだ。
//   (3) 運ぶ時間が長く、白い地への反転(28.8秒)の後も 房が宙に残った。
// いま: 毛は、27.0秒の見る位置のまま動かさない(毛の間、見る位置を止める)。植物は、はじめから 落ち着く先の見る位置で、その場に立つ。
//   株の根(画面の上の位置)から 短い辺の 1割 以内に根がある毛だけ、その株の根へ小さく巻き込む(茎が見えはじめる頃に巻き終わる。遅くとも 28.8秒 = 白い地への反転の前)。
//   それより遠い毛は どこへも運ばない: 自分の根もとへ、伸びた道を戻って引っ込む(生えた時の逆)。まず どこでも 毛が節の線へ戻り、その線が 株から遠い所から先に消えて、28.6秒までに終わる。
//   粒は、毛が消えた時から 自分の株の根を出て、育つ株の中の位置へ上がる(29.25秒までに全部。その後は dPlant だけ)。
//   27.6秒で毛の描かれ方が 1コマで替わるのは、拍の版(ソラリゼーション。morph.ts の BEATS / PLATE_FAM)の切り替え。ここでは触っていない。
const float JN_T0 = 27.0, JN_D = 0.5, JN_A = 2.1;
const float JG_E = 0.9; // 茎の伸びる時計を 先へ進める量(秒。dPlant の gs)
float dvJnY = 0.0, dvJnP = 1.2; // つなぎの間の、植物の側の見る位置(sDev で決める)
// 株の根のすぐ近くの毛を、根へ小さく巻き込む(画面の上で。内側が先に回る)
vec3 dWhorlN(vec3 C, vec3 Nc, float Rn, float T0, float sgn, float hj, float t, out float s, out float te){
  vec2 v = C.xy - Nc.xy; float r0 = length(v);
  float Ts = T0 + 0.33 * pow(min(r0 / Rn, 1.3), 0.8) + 0.04 * hj;
  float g = clamp((t - Ts) / JN_D, 0.0, 1.0);
  s = g * g; te = Ts + JN_D;
  float a = sgn * JN_A * (0.45 * g + 0.55 * s) * (0.75 + 0.5 * hj);
  float co = cos(a), si = sin(a);
  vec2 w = vec2(co * v.x - si * v.y, si * v.x + co * v.y) * (1.0 - s);
  return vec3(Nc.xy + w, mix(C.z, Nc.z, s));
}
DP dGrass(float t, float kt){
  if (uGrassOld > 0.5) return dGrassOld(t, kt);
  vec2 c = uView * 0.5;
  int bid = gI / 4; int j = gI - bid * 4; int nseg = 4;
  { int hid = bid / 2; if (hsh(uint(hid) * 61U + 13U) < 0.17) { j += (bid - hid * 2) * 4; bid = hid + 1000003; nseg = 8; } } // 長い上毛は、2本ぶんの粒(8節)をつないで1本にする(4節では、長い毛が折れ線に見えた)
  bool lng = nseg == 8; float fn = float(nseg);
  float n = uChl.z, m = uChl.w, sg = uChl2.y, PL = dPlateL();
  vec2 buv = vec2(hsh(uint(bid) * 13U + 17U), hsh(uint(bid) * 19U + 5U));
  float h1 = hsh(uint(bid) * 7U + 3U), h2 = hsh(uint(bid) * 29U + 11U), h3 = hsh(uint(bid) * 43U + 5U), h4 = hsh(uint(bid) * 53U + 23U);
#ifdef TY_FORM
  // 字(?type=mix)の試し(既定では出さない: uTyGr.z = 0。2026-11-30 に作って見たが、字は 毛の生えない黒い区画に 毛の切れ端で書いた落書きになり、毛の絵は字に何も応えなかった = 絵に字を足しただけ)。
  // クラドニの文が、そのまま毛の根になる(P3: 同じ組みが、上は線のまま読め、下は黒い塊に沈む)。字の根の毛は短い(字が毛で埋まらない)。
  // 画面の下へ行くほど 字へ行く根を減らし、長い毛のクラドニに 字が沈む
  dvTyW = uTyGr.z * uTyChl.y * (1.0 - uTyGr.x * smoothstep(0.45, 0.92, 0.5 + (buv.y - 0.5) * 1.08));
  dvTyHol = 1.0;
  vec2 uv = chlProj(dPlateUV(c + (buv - 0.5) * uView * 1.08), n, m, sg, 0.0);
  float tyR = dvTyOn; dvTyW = 0.0; dvTyHol = 0.0;
  vec2 tyE = vec2(1.0, 0.0);
  if (tyR > 0.5) { vec2 nn = tyFld(uv).yz; nn /= length(nn) + 1e-4; tyE = vec2(-nn.y, nn.x) * (h2 < 0.5 ? 1.0 : -1.0); } // 字の根の毛は、字画に沿って寝る(輪郭の線になる)
#else
  vec2 uv = chlProj(dPlateUV(c + (buv - 0.5) * uView * 1.08), n, m, sg, 0.0);
#endif
  float gref = CHL_K * D_PI * max(abs(n), abs(m));
  float Lc = PL / (CHL_K * max(max(abs(n), abs(m)), 1.0)); // 模様の細かさ(節から腹までの およその距離)。毛の長さは これに合わせる
  float side = lng || h2 < 0.84 ? 1.0 : -1.0; // 毛は、板が上へ揺れる側(f > 0)に生える。反対側は、短い下毛だけ(線の片側は くっきり残る → 図形が、毛の面と 黒い面の 入れ替わりとして読める)
#ifdef TY_FORM
  if (tyR < 0.5)
#endif
  { vec2 g0 = chlG(uv, n, m, sg); uv += side * g0 / (length(g0) + 1e-4) * h4 * 2.0 / PL; } // 根は、線の芯の幅(約4px)の中
  vec2 R = dPlate(uv) - c;
  vec2 Rs = dScr(dCam(vec3(R.x, 0.0, R.y), kt));
  float cls = lng ? 2.0 : side < 0.0 || h1 < 0.5 ? 0.0 : 1.0;
  float hr = fract(h1 * 7.31 + h3);
  float len = min(Lc * (cls < 0.5 ? 0.06 + 0.08 * hr : cls < 1.5 ? 0.16 + 0.34 * hr : 0.5 + 0.6 * hr * hr), 150.0 * PL / 1100.0);
#ifdef TY_FORM
  if (tyR > 0.5) len = min(len, uTyGr.y * (0.5 + hr));
#endif
  // 生える順: 左下の画面の外から、弧の前線が渡る
  float fr = length(R - (vec2(-0.15, 1.1) * uView - c)) / (length(uView) * 1.2);
  float T0 = 20.0 + fr * 3.2 + h3 * 0.45;
  float dur = cls < 0.5 ? 0.55 : cls < 1.5 ? 1.1 + 0.6 * hr : 2.0 + 1.6 * hr;
  float p = max(t - T0, 0.0) / dur;
  float gr = 1.0 - exp(-4.2 * p) * cos(5.5 * p); // 勢いよく出て、1割ほど行き過ぎて戻る
  gr *= cls < 0.5 ? 1.0 : 0.5 + 0.5 * dsm(T0 + 0.8, T0 + 3.2 + 1.6 * hr, t); // 中の毛・上毛は、まず半分の長さまで一気に出て、そのあと ゆっくり伸び続ける(場面の終わりまで 絵が変わり続ける)
  float curl = exp(-3.0 * p) * smoothstep(0.0, 0.06, p); // 伸びはじめは先が巻いていて、ほどける
  // なぞった所は、毛が なぞった向きへ梳かれて寝る。逆毛を立てた跡のように、そこだけ暗く沈む(毛並みに線が描けて、0.6秒ほどで戻る)。白く光らせない(毛が重なって白い塊になった)
  float tr = dTrace(Rs, 30.0);
  vec2 cmb = dWake(Rs, 44.0); cmb = cmb / (length(cmb) + 14.0) * 2.4;
  // タップの衝撃の輪(以前と同じ): 輪が通ると外へ倒れ、行き過ぎて揺れ戻る。輪の所が ひととき光る
  vec2 shv = vec2(0.0); float shf = 0.0, shH = 1.0;
  for (int i = 0; i < 4; i++) {
    float ag = uTime - uShk[i].z;
    if (uShk[i].w <= 0.0 || ag < 0.0 || ag > 3.2) continue;
    vec2 S = dFloorAt(uShk[i].xy, kt);
    vec2 dv = R - S; float dd = length(dv);
    float ta = ag - dd / 560.0;
    if (ta < 0.0) continue;
    float A = uShk[i].w * exp(-ta * 2.1) * exp(-dd / 1100.0);
    shv += (dd > 1e-3 ? dv / dd : vec2(0.0)) * A * 2.3 * cos(ta * 10.0);
    shH *= 1.0 + 0.35 * A * max(cos(ta * 10.0), 0.0);
    shf += A * exp(-ta * 7.0);
  }
  vec2 W = dWind(Rs) * vec2(1.0, 1.3) + shv + cmb; // 指の風(ばね)。手で撫でたように倒れ、行き過ぎながら戻る
  float co = cos(uChlR), si = sin(uChlR);
  vec2 Wuv = vec2(co * W.x + si * W.y, -si * W.x + co * W.y);
  // 毛並みを渡る波(何周めかで数える)。速く倒れて(周期の 28%)、ゆっくり巻きながら戻る
  float sc = PL / 1100.0;
  float warp = 0.9 * sin(dot(R, vec2(0.006, 0.011)) / sc + 1.3) + 0.6 * sin(dot(R, vec2(-0.013, 0.004)) / sc);
  float ph = dot(R, vec2(0.82, -0.57)) / (150.0 * sc) - uTime * 0.8 + warp * 0.35 + h3 * 0.06;
  float s = fract(ph), pw = 0.28;
  float stroke = s < pw ? smoothstep(0.0, 1.0, s / pw) : 1.0 - smoothstep(0.0, 1.0, (s - pw) / (1.0 - pw));
  float rec = s < pw ? 0.0 : sin(D_PI * (s - pw) / (1.0 - pw));
  float amp = 0.2 + 0.15 * cls;
  float th = 0.85 + amp * (2.0 * stroke - 1.0) + (h4 - 0.5) * 0.14 + 0.25 * sin(dot(R, vec2(0.004, -0.003)) / sc + uTime * 0.21);
  float bend = 0.10 + 0.22 * rec * (0.5 + 0.25 * cls) + 0.5 * curl;
  // つなぎ(直し 2): 株の根に近い毛か、遠い毛かを、画面の上の距離で決める
  bool jNear = false; vec3 jNc = vec3(0.0); float jLen = 1.0, jW = 1.0, jS = 0.0, jTe = 99.0, jT0 = 0.0, jSgn = 1.0, jHj = 0.0, jRn = 1.0;
  if (uJoinOld < 0.5 && uJoinPrev < 0.5 && t > JN_T0) {
    int nk = dPlantN(), bi = 0; float best = 1e9;
    // 株の根の、画面の上の位置(植物の側の見る位置で。dCam の式を 床の点(高さ 0)について開いたもの。dCam を変えたら ここも合わせる)
    float p0 = dvCamP; dvCamP = dvJnP; float pj = dPit(kt), yj = dYaw(kt); dvCamP = p0;
    float zj = mix(1.0, uFlat > 0.5 ? 1.45 : 0.94, kt), Yj = mix(0.0, uView.y * 0.03, kt) + dvJnY * kt, cyw = cos(yj), syw = sin(yj), cpt = cos(pj), spt = sin(pj);
    for (int i = 0; i < DK; i++) {
      if (i >= nk) break;
      vec2 q = dPlantRoot(i); float z1 = -q.x * syw + q.y * cyw;
      vec3 qc = vec3(c.x + (q.x * cyw + q.y * syw) * zj, c.y + Yj + z1 * spt * zj, z1 * cpt * zj);
      float d = distance(dScr(qc), Rs); if (d < best) { best = d; jNc = qc; bi = i; }
    }
    jHj = hsh(uint(bid) * 71U + 29U);
    float ms = min(uView.x, uView.y);
    jRn = ms * 0.1;
    if (best < jRn * (0.8 + 0.2 * jHj)) {
      // 近い毛: 株が伸びはじめる時刻(dPlant の gs の始まり)に合わせて巻き込む。巻かれる前に 6割の長さへ縮む(長い毛の先が 大きく掃かない)
      jNear = true; jSgn = bi - (bi / 2) * 2 == 0 ? 1.0 : -1.0;
      jT0 = clamp(27.3 + hsh(uint(bi) * 29U + 11U) * 0.9 + 0.1, JN_T0, 27.85);
      jLen = 1.0 - 0.4 * dsm(jT0 - 0.35, jT0 + 0.3, t);
    } else {
      // 遠い毛: その場で、伸びた道を戻って根もとへ引っ込み、細って消える。株から遠い所から先に
      float dn = clamp((best - jRn) / (ms * mix(0.5, 0.9, clamp(uView.y / uView.x - 1.0, 0.0, 1.0)) - jRn), 0.0, 1.0);
      // 2段: まず どこでも、毛が節の線へ引っ込む(毛並みが、もとのクラドニの細い線に戻る)。次に、その線が 株から遠い所から先に消える
      float T1 = JN_T0 + 0.35 * hsh(uint(bid) * 37U + 3U), s1 = dsm(T1, T1 + 0.55, t);
      float Ts = 27.4 + 0.6 * (1.0 - dn) + 0.2 * jHj, sr = dsm(Ts, Ts + 0.4, t);
      jLen = (1.0 - 0.82 * s1) * (1.0 - sr); jW = 1.0 - sr * sr * sr; jS = sr; jTe = Ts + 0.4;
    }
  }
  float cur = max(len * gr * shH * (1.0 + 0.15 * tr), 2.4) * jLen; // 生える前は、線の上の白い種(砂の線が そのまま残る)
  float lift = (0.2 + 0.25 * h4 + 0.3 * tr) * cur;
  float segL = cur / fn / PL;
  vec2 q = uv, dp = vec2(0.0); float go = 1.0; vec3 Pa = vec3(R.x, 0.0, R.y), Pb = Pa;
  for (int k = 0; k <= j; k++) {
    vec2 g = chlG(q, n, m, sg); float gl = length(g);
    vec2 e = side * g / (gl + 1e-4), tau = vec2(-g.y, g.x) / (gl + 1e-4);
    float a = min(th + float(k) * bend * 4.0 / fn, 1.32);
#ifdef TY_FORM
    if (tyR > 0.5) { e = tyE; tau = vec2(-e.y, e.x); a = (h4 - 0.5) * 0.5 + float(k) * 0.1; gl = gref; }
#endif
    if (k > 0) go *= smoothstep(-0.45, -0.05, dot(dp, e)); // 尾根(隣の線から来た毛と出会う所)を越えたら、そこで止まる(越えて折れ曲がらない)
    vec2 d = e * cos(a) + tau * sin(a) + Wuv * (0.3 + 1.2 * float(k) / fn);
    d /= max(length(d), 1e-3);
    float v = 0.35 + 0.65 * smoothstep(0.03, 0.3, gl / gref); // 腹の近く(勾配が小さい所)では進みが鈍る
    q += d * segL * v * max(go, 0.03); dp = d;
    float u = float(k + 1) / fn;
    vec2 P = dPlate(q) - c;
    Pa = Pb; Pb = vec3(P.x, lift * u * (1.5 - 0.75 * u) / 0.75, P.y);
  }
  float u0 = float(j) / fn, u1 = u0 + 1.0 / fn;
  // 植物へ飛び立つ粒は、飛ぶ前に節が縮む(長い節のまま飛ぶと、途中が針金の もつれに見えた。以前の短い芽と同じく、点になって飛ぶ)
  float whW = 1.0; dvWhS = 0.0; dvWhTe = 99.0;
  if (uJoinOld > 0.5) { float sh = 1.0 - 0.8 * dsm(27.0 + dvA2 * 2.3 - 0.2, 27.0 + dvA2 * 2.3 + 0.3, t); vec3 mid = (Pa + Pb) * 0.5; Pa = mid + (Pa - mid) * sh; Pb = mid + (Pb - mid) * sh; }
  else if (uJoinPrev > 0.5 && t > WH_T0) {
    // (?join=prev)つむじ: 毛の根に いちばん近い株の根へ(毛1本の節は、同じ株へ。途中で ちぎれない)
    int nk = dPlantN(), bi = 0; float best = 1e9; vec2 N = vec2(0.0);
    for (int i = 0; i < DK; i++) { if (i >= nk) break; vec2 q = dPlantRoot(i); float d = distance(q, R); if (d < best) { best = d; N = q; bi = i; } }
    float hj = hsh(uint(bid) * 71U + 29U);
    float Rc = min(uView.x, uView.y) * 0.42;
    if (best < Rc * (0.8 + 0.4 * hj)) {
      float sgn = bi - (bi / 2) * 2 == 0 ? 1.0 : -1.0, sa, ta, sb, tb;
      Pa = dWhorl(Pa, N, Rc, sgn, hj, t, sa, ta); Pb = dWhorl(Pb, N, Rc, sgn, hj, t, sb, tb);
      dvWhS = sb; dvWhTe = tb; whW = 1.0 - sb * sb * sb;
    } else {
      // 株から遠い毛は、その場で根もとへ引っ込む
      float Ts = WH_T0 + 0.9 * hj, sr = dsm(Ts, Ts + 0.7, t); vec3 R3 = vec3(R.x, 0.0, R.y);
      Pa = mix(Pa, R3, sr); Pb = mix(Pb, R3, sr);
      dvWhS = sr; dvWhTe = max(Ts + 0.7, 27.5 + dvA2 * 1.8); whW = 1.0 - sr;
    }
  }
  float hb = cls < 0.5 ? 0.34 + 0.3 * hr : cls < 1.5 ? 0.55 + 0.4 * h4 : 0.95 + 0.25 * h4;
  float sprout = smoothstep(0.0, 0.12, p);
  vec3 seed = D_PAPER * (0.8 + 0.2 * dvA1);
  vec3 col = D_PAPER * mix(1.0, hb * 0.8, smoothstep(0.0, 0.6, u1)) * (1.0 + 0.9 * exp(-2.5 * p) * u1) * (1.0 - 0.5 * tr * smoothstep(0.0, 0.3, u1)); // 根もとは白い芯。先へ向かって、毛の種類ごとの灰色へ
  col = mix(seed, col, sprout) * (1.0 + 1.4 * min(shf, 1.0));
  vec3 Ca = dCam(Pa, kt), Cb = dCam(Pb, kt);
  if (jNear) { float sa, ta; Ca = dWhorlN(Ca, jNc, jRn, jT0, jSgn, jHj, t, sa, ta); Cb = dWhorlN(Cb, jNc, jRn, jT0, jSgn, jHj, t, jS, jTe); jW = 1.0 - jS * jS * jS; }
  if (uJoinOld < 0.5 && uJoinPrev < 0.5 && t > JN_T0) { dvWhS = jS; dvWhTe = jTe; whW = jW; }
  float w = mix(0.8, (0.42 + 0.09 * cls) * (1.0 - 0.6 * u0), sprout) * whW;
  return dSeg(Ca, Cb, w, col, 1.0);
}
// ---- 植物(塔の場面の置きかえ): 9つのしずくから伸びる。茎は光(指)のほうへ弧を描いて曲がる。
// 葉は黄金角(137.5°)ずつ回って9枚。てっぺんの花は種の渦(ヴォーゲルの式: r = √i, θ = i × 137.5° → フィボナッチの螺旋)。
// 花は指のほうを向く。影は、指(太陽)から放射状に床へ伸びる。日光写真なので、影は白い。
vec3 dStemP(vec3 R, vec2 lv, float H, float Phi, float s){
  float ph = Phi * s;
  float x = H / Phi * (1.0 - cos(ph)), y = H / Phi * sin(ph);
  return R + vec3(lv.x * x, y, lv.y * x);
}
// 縦長の画面(2026-11-29 本人「草とか花をもうちょっとスマホに最適化」): 葉の大きさは株の高さに比例するので、縦長では葉が画面の幅の半分を越えて重なり、白い塊になっていた。
// dvLs = 葉(しだの小葉・穂の葉・綿毛の葉)を株の高さに対して小さくする比。地面を下端へ下げるのは、見る位置(dvCamY)で
float dvLs = 1.0;
// しだの小葉: 茎の節から、茎と「見る向き」の両方に垂直な向きへ出す(茎がこちらを向いても、羽の形がつぶれない)。先へ向かって斜めに、少し垂れる
vec3 dFrond(vec3 R, vec2 lv, float H, float Phi, float gs, float sn, float u, float side, float age, vec3 V){
  float lg = dsm(sn * 0.8, sn * 0.8 + 0.25, gs);
  vec3 nd = dStemP(R, lv, H, Phi, sn);
  vec3 T = vec3(lv.x * sin(Phi * sn), cos(Phi * sn), lv.y * sin(Phi * sn));
  vec3 pp = cross(T, V); pp = dot(pp, pp) > 1e-4 ? normalize(pp) : vec3(1.0, 0.0, 0.0);
  float Ll = H * 0.2 * dvLs * (1.0 - sn * 0.75) * lg;
  return nd + pp * side * Ll * u * (1.0 - 0.15 * u) + T * Ll * 0.35 * u - vec3(0.0, Ll * (0.15 + 0.25 * age) * u * u, 0.0);
}
DP dPlant(float t, float kt){
  vec2 c = uView * 0.5;
  int k = dvK;
  // 2026-11-29 本人「花がスマホサイズと相性悪いのか?」: 縦長の画面では、9株を横に散らすと1株ずつが細く小さく、画面の外にも逃げていた。
  // 縦長では 4株にする(しずく 9つの粒を 4株に寄せるので、1株の線が2〜3倍 密になる)。手前の左に しだ、真ん中に背の高い綿毛、右に穂、奥に小さな綿毛
  bool por4 = uView.y > uView.x * 1.3;
  if (por4) k = dvK % 7; // 2026-11-29 本人「花ちょっと数足りなくない？」: 4株 → 7株(綿毛の頭 2つ → 5つ)。主役としだは しずく2つぶんの粒、ほかは1つぶん
  float hk = hsh(uint(k) * 29U + 11U);
  // 2026-11-28(本人: こじんまり・密集しすぎ・背丈や種類も・個々の動かし方): 株を画面の横いっぱいに散らし、背丈をばらばらに(画面の上へ はみ出す株も)、
  // 種類を3つに(0 綿毛 / 1 穂 / 2 しだ)。株ごとに揺れ方が違い、指の跡が通ると しなって揺れ戻り、押すと綿毛が飛ぶ。
  int ty = k == 4 ? 0 : int(hsh(uint(k) * 41U + 7U) * 2.999);
  float por = clamp(uView.y / uView.x - 1.0, 0.0, 1.0); // 縦長の画面(iPhone)では、横に並べると また密集するので、左右の外にも置き(見える株を減らし)、奥へも広げる
  vec2 spr = vec2(((float(k) + 0.5) / float(DK) - 0.5) * uView.x * mix(1.04, 1.75, por) + (hsh(uint(k) * 61U + 9U) - 0.5) * uView.x * 0.05, (hsh(uint(k) * 53U + 3U) - 0.5) * uView.y * mix(0.6, 0.75, por));
  vec3 R = vec3(mix(dvCk.x - c.x, spr.x, 0.82), 0.0, mix(dvCk.y - c.y, spr.y, 0.82));
  float H = uView.y * mix(0.26, 1.08, pow(hsh(uint(k) * 13U + 3U), 0.85)) * (ty == 1 ? 1.12 : ty == 2 ? 0.78 : 1.0);
  float hsc = 1.0, psc = 1.0; dvLs = 1.0;
  if (por4) {
    ty = k == 1 ? 2 : k == 2 ? 1 : 0;
    // 2026-11-29 v2: 地面を画面の下端へ下げ(手前の株は下端から生える)、主役の綿毛の頭は上から3割ほど(見出しにかからない)、葉は小さく(重なって白い塊にしない)。
    // v3(同日): 綿毛を5つに。頭の大きさを 大(主役)・中(左・右)・小(奥の2つ)に分け、高さをずらして画面に散らす(横一列に並べない)。
    // lp = (横, 奥行き)。奥行きの + は手前(画面の下)。hh = 背丈(画面の高さ比。遠近で上ほど大きく伸びる)。ls = 葉の大きさ。hs = 綿毛の頭の大きさ
    vec2 lp; float hh, ls, hs;
    if (k == 0) { lp = vec2(-0.04, 0.2); hh = 0.84; ls = 0.45; hs = 0.55; }        // 主役の綿毛: 手前の真ん中。頭は上から3割
    else if (k == 1) { lp = vec2(-0.36, 0.3); hh = 0.62; ls = 0.62; hs = 1.0; }    // しだ: 左の手前。左と下の縁で切れる
    else if (k == 2) { lp = vec2(0.5, -0.1); hh = 0.62; ls = 0.38; hs = 1.0; }     // 穂: 右の奥。主役の頭の横、右の縁にかかる
    else if (k == 3) { lp = vec2(0.18, -0.1); hh = 0.3; ls = 0.5; hs = 0.8; }      // 小さな綿毛: 奥、低い
    else if (k == 4) { lp = vec2(-0.41, 0.05); hh = 0.67; ls = 0.45; hs = 0.6; }   // 中の綿毛: 左。左の縁にかかる
    else if (k == 5) { lp = vec2(0.33, 0.12); hh = 0.51; ls = 0.45; hs = 0.7; }    // 中の綿毛: 右の手前、低め
    else { lp = vec2(-0.06, -0.26); hh = 0.34; ls = 0.5; hs = 0.8; }              // 小さな綿毛: いちばん奥
    R = vec3(lp.x * uView.x, 0.0, lp.y * uView.y);
    H = uView.y * hh; dvLs = ls; hsc = hs; psc = 0.6;
  }
  dvPlantR = R;
  // 影の粒: 綿毛が飛ぶ瞬間(34.4秒)の形と太陽で止まり、紙に焼きついて残る(日光写真)。紙が落ちると一緒に落ちる
  bool shd = dvA3 < 0.38;
  bool burn = shd && t > 34.4;
  float fall = dsm(39.5, 42.5, t);
  float tm = burn ? uPrint.z : uTime;
  if (burn) t = 34.4;
  // 2026-12-01(毛 → 花の空白の直し): 毛が早く消えるようになって、28.3〜29.1秒に 茎が まだ芽のままの ほぼ空の画面ができた。伸びる時計だけを JG_E 秒 先へ進めておき、30.5秒までに もとの時計へ戻す
  // (毛が引っ込む 27.0〜28.6秒と、茎が立つのが重なる。伸び方の式・株の位置・30.5秒から先の絵は そのまま。?join=prev と ?join=old は もとの時計)
  float tg = uJoinOld < 0.5 && uJoinPrev < 0.5 ? t + JG_E * (1.0 - dsm(28.0, 30.5, t)) : t;
  float gs = dsm(27.3 + hk * 0.9, 30.6 + hk * 0.9, tg); // 早回しで伸びる
  vec3 L = burn ? dSunAt(uPrint.xy + vec2(0.0, dvCamY * kt), kt) : dSunP(kt); // 焼きつく影の太陽は、見る位置を動かしても床の上で動かない
  vec2 dL = L.xz - R.xz; if (por4) dL.y *= 0.5; // 縦長: 光へ向かう曲がりは 横を主に(奥・手前へ倒れると、背丈が大きく伸び縮みして頭が見出しにかかった)
  float dlen = length(dL);
  vec2 lv = dlen > 1e-3 ? dL / dlen : vec2(1.0, 0.0);
  float Phi = max(2.2 * atan(dlen, L.y) * (1.0 + 0.25 * uSun.z) * (por4 ? mix(0.6, 1.0, uSun.z) : 1.0) * (ty == 2 ? 0.6 : 1.0) + (ty == 2 ? 0.45 : 0.0), 0.02); // 縦長: 触っていない間の太陽への傾きは 6割(株が増えたので、頭どうしが ぶつからないよう)。触ると指へ しっかり向く
  // 株ごとの揺れ(速さ・向きが株ごとに違う)と、指の跡の風(跡が近くを通ると しなり、跡が古くなるにつれて揺れ戻りながら収まる)
  vec3 top0 = dStemP(R, lv, H, Phi, 1.0);
  vec2 sMid = dScr(dCam(dStemP(R, lv, H, Phi, 0.6), kt)), sTop = dScr(dCam(top0, kt));
  vec2 bend = lv * Phi;
  float hs = H / uView.y;
  bend += vec2(sin(tm * (0.8 + 0.9 * hk) + float(k) * 2.1), cos(tm * (0.6 + 0.7 * hk) + float(k) * 1.3) * 0.5) * (0.05 + 0.07 * hs);
  if (!burn) { vec2 w = dWind(sMid); bend += vec2(w.x, w.y * 0.7) * (0.75 + 0.6 * hs); } // 指の風(ばね): 背の高い株ほど大きく しなる
  // タップ: 押した株は大きく しなって揺れ戻り、綿毛の株は綿毛が飛ぶ(5秒ほどで元に戻る)
  float burst = t > 34.4 && !burn ? (t - 34.4) * 1.3 : -1.0; // 切る前に、綿毛が飛んでいく
  for (int i = 0; i < 4; i++) {
    float ag = uTime - uShk[i].z;
    if (burn || uShk[i].w <= 0.0 || ag < 0.0 || ag > 6.0) continue;
    vec2 q = sTop - uShk[i].xy, q2 = sMid - uShk[i].xy;
    float dq = min(length(q), length(q2));
    if (length(q) < 0.42 * max(uView.x, uView.y)) burst = burst < 0.0 ? ag : min(burst, ag); // 綿毛の近くを押すと(2026-11-29 3つの AI の監査: 頭の小さな当たりは見つからない。画面のどこを押しても、近い綿毛が飛ぶ)
    vec2 aw = q2 / max(length(q2), 1.0);
    bend += vec2(aw.x, aw.y * 0.6) * 0.9 * exp(-ag * 2.3) * cos(ag * 9.0) * exp(-dq / 420.0);
  }
  if (!burn && uFly.w > 0.5) { // 動かし続けると飛ぶ(押すのは足し算)
    float ag = uTime - uFly.z;
    if (ag >= 0.0 && ag <= 6.0 && length(sTop - uFly.xy) < 0.42 * max(uView.x, uView.y)) burst = burst < 0.0 ? ag : min(burst, ag);
  }
  float bl = length(bend);
  Phi = max(bl, 0.02); lv = bl > 1e-4 ? bend / bl : lv;
  Phi = min(Phi, ty == 2 ? 2.6 : 2.2);
  vec3 tip = dStemP(R, lv, H, Phi, gs);
  vec3 top = dStemP(R, lv, H, Phi, 1.0);
  vec3 tanT = vec3(lv.x * sin(Phi), cos(Phi), lv.y * sin(Phi));
  float r = shd ? dvA3 / 0.38 : (dvA3 - 0.38) / 0.62;
  float e1 = hsh(uint(gI) * 3U + 1U), e2 = hsh(uint(gI) * 7U + 13U), e3 = hsh(uint(gI) * 17U + 5U);
  vec3 P; float sz = 1.0; vec3 col = D_PAPER; vec3 flyV = vec3(0.0);
  if (r < 0.13) {
    // 茎(穂は細く、しだは少し太い)
    float s = e1 * gs;
    float ang = e2 * 6.2831853;
    float rad = (ty == 1 ? 1.5 : ty == 2 ? 3.0 : 2.6) * (1.0 - 0.55 * s);
    P = dStemP(R, lv, H, Phi, s) + vec3(cos(ang) * rad, 0.0, sin(ang) * rad);
    col = D_PAPER * (0.62 + 0.38 * max(cos(ang - 2.2), 0.0));
    sz = 1.05;
  } else if (r < 0.62) {
    float age = dsm(32.0 + hk * 0.6, 34.2, t); // 実を結ぶと、葉は垂れる
    if (ty == 1) {
      // 穂: 根もとから、細長い葉が5枚、立ち上がってから垂れる
      float n = floor((r - 0.13) / 0.49 * 5.0);
      float lg = dsm(0.1 + n * 0.08, 0.5 + n * 0.08, gs);
      float th = n * 2.39996 + float(k) * 1.7;
      vec2 dO = normalize(vec2(cos(th), sin(th)) + lv * 0.3);
      float Lb = H * (0.42 + 0.1 * n / 4.0) * dvLs * lg;
      float sw = 0.06 * sin(tm * (1.4 + 0.3 * n) + n + float(k));
      vec3 q = R + vec3(dO.x + sw, 0.0, dO.y) * Lb * e1 * (0.55 + 0.25 * age) + vec3(0.0, Lb * e1 * (1.05 - (0.95 + 0.4 * age) * e1), 0.0);
      q += vec3(-dO.y, 0.0, dO.x) * (e2 - 0.5) * 3.0 * (1.0 - e1);
      P = q; col = D_PAPER * (0.7 + 0.25 * e1); sz = 0.85;
    } else if (ty == 2) {
      // しだ: 茎の両側に、小葉が対になって並ぶ(先ほど短い)。羽の形
      float sn = 0.08 + 0.84 * (floor(e1 * 24.0) + 0.5) / 24.0; // 小葉は1枚ずつの線(面で塗らない)
      P = dFrond(R, lv, H, Phi, gs, sn, e2, e3 < 0.5 ? -1.0 : 1.0, age, dCamDir(kt));
      if (uJoinOld < 0.5) P = mix(tip, P, dsm(sn * 0.8, sn * 0.8 + 0.25, gs)); // 2026-11-30: 小葉は、茎の先が節に届いてから その節に開く(以前は、まだ伸びていない茎の上に、長さ0の小葉の点が先に並んでいた)
      col = D_PAPER * (0.62 + 0.33 * (1.0 - e2)); sz = 0.8;
    } else {
      // 綿毛: 葉は黄金角で9枚。縁は細い線、中に筋、面は まばらな点(植物図鑑の版画の描き方)。節を茎の先が通り過ぎてから開く
      float n = floor((r - 0.13) / 0.49 * 9.0);
      float sn = 0.14 + 0.72 * n / 8.0;
      float lg = dsm(sn, sn + 0.2, gs);
      vec3 nd = dStemP(R, lv, H, Phi, sn);
      float th = n * 2.39996 + float(k) * 1.3;
      vec2 dO = normalize(vec2(cos(th), sin(th)) + lv * 0.45);
      float Lf = H * (0.3 - 0.15 * sn) * dvLs * lg;
      float al = 0.55 - 0.7 * age + 0.1 * sin(tm * 1.6 + n * 1.3 + float(k));
      float v = e2 < 0.46 ? (e3 < 0.5 ? -1.0 : 1.0) : (e2 < 0.68 ? 0.0 : e3 * 2.0 - 1.0);
      float wv = Lf * 0.21 * pow(sin(3.14159 * e1), 0.8);
      vec3 q = nd + vec3(dO.x, 0.0, dO.y) * Lf * e1 * cos(al) + vec3(0.0, Lf * (e1 * sin(al) - (0.6 + 0.3 * age) * e1 * e1), 0.0) + vec3(-dO.y, 0.0, dO.x) * wv * v;
      P = mix(tip, q, lg);
      col = D_PAPER * (abs(v) > 0.99 ? 0.95 : (e2 < 0.68 ? 0.82 : 0.55));
      sz = abs(v) > 0.99 ? 1.0 : 0.85;
    }
  } else {
    float open = dsm(0.86, 1.0, gs);
    if (ty == 1) {
      // 穂: てっぺんから、細い穂が10本、しなった向きへ垂れる(風で なびく)
      float j = floor((r - 0.62) / 0.38 * 10.0);
      float a = j * 2.39996 + float(k);
      float Lp = H * (0.2 + 0.08 * hsh(uint(k) * 7U + uint(j))) * psc * open;
      vec3 sd = vec3(cos(a), 0.0, sin(a)) * 0.35 + vec3(lv.x, 0.0, lv.y) * 0.8;
      float u = e1;
      vec3 q = top + sd * Lp * u + tanT * Lp * 0.35 * u - vec3(0.0, Lp * 0.75 * u * u, 0.0);
      q += vec3(sin(tm * 2.2 + j + u * 3.0), 0.0, cos(tm * 1.7 + j)) * 4.0 * u;
      P = mix(tip, q, open); col = D_PAPER * (0.75 + 0.25 * u); sz = 0.8 + 0.3 * (1.0 - u);
    } else if (ty == 2) {
      float e4 = hsh(uint(gI) * 37U + 21U);
      if (e4 > 0.3) { // 先のほうの小葉(上ほど小さい)
        float age = dsm(32.0 + hk * 0.6, 34.2, t);
        float sn2 = 0.6 + 0.38 * (floor(e1 * 12.0) + 0.5) / 12.0;
        P = dFrond(R, lv, H, Phi, gs, sn2, e2, e3 < 0.5 ? -1.0 : 1.0, age, dCamDir(kt));
        if (uJoinOld < 0.5) P = mix(tip, P, dsm(sn2 * 0.8, sn2 * 0.8 + 0.25, gs));
        col = D_PAPER * (0.62 + 0.33 * (1.0 - e2)); sz = 0.8;
      } else { // 先は渦巻き(ぜんまい)。見る向きに垂直な面で巻き、伸びるにつれて ほどける
        float u = e1;
        float coil = mix(3.6, 1.2, open);
        float ang = u * coil * 6.2831853 * 0.5;
        float rad = H * 0.06 * dvLs * exp(-u * 2.0) * (0.6 + 0.4 * open);
        vec3 V = dCamDir(kt), pp = cross(tanT, V); pp = dot(pp, pp) > 1e-4 ? normalize(pp) : vec3(1.0, 0.0, 0.0);
        P = top + (pp * cos(ang) + tanT * sin(ang)) * rad + (pp * 0.5 - vec3(0.0, 0.3, 0.0)) * H * 0.04 * dvLs * u;
        if (uJoinOld < 0.5) P = tip + (P - top) * max(open, 0.3); // 2026-11-30: ぜんまいは、伸びる茎の先に乗って上がる(以前は、茎より先に 3割の高さに浮いていた)
        else P = mix(tip, P, max(open, 0.3));
        col = D_PAPER * 0.85; sz = 0.95;
      }
    } else {
      // 綿毛: 種の渦(回り続ける)。実を結ぶと、渦の種がそのまま球に並び直し、綿毛の球になる(球の上の黄金角の並び)
      vec3 nh = normalize(mix(normalize(L - top), dCamDir(kt), 0.45)); // 光のほうを向く。ただし、こちらからも渦が見えるように
      vec3 ax = abs(nh.y) < 0.95 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
      vec3 b1 = normalize(cross(nh, ax)), b2 = cross(nh, b1);
      float Rh = H * 0.1 * hsc * open;
      float i = floor((r - 0.62) / 0.38 * 233.0);
      float f = (i + 0.5) / 233.0;
      float a = i * 2.39996 + tm * 0.12;
      vec3 qd = top + (b1 * cos(a) + b2 * sin(a)) * Rh * sqrt(f) + nh * Rh * 0.12 * (1.0 - sqrt(f));
      float zz = 1.0 - 2.0 * f, rr = sqrt(max(1.0 - zz * zz, 0.0));
      vec3 dir = (b1 * cos(a) + b2 * sin(a)) * rr + nh * zz;
      float Rs = H * 0.13 * hsc;
      float uu = e2 < 0.45 ? 1.0 : 0.18 + 0.82 * e3;         // 綿毛の先(房)と、種から伸びる細い軸
      vec3 tuft = e2 < 0.45 ? (b1 * (e3 - 0.5) + b2 * (e1 - 0.5)) * Rs * 0.16 : vec3(0.0);
      vec3 qs = top + nh * Rs * 0.25 + dir * Rs * uu + tuft;
      float sd = dsm(32.0 + hk * 0.6, 33.5 + hk * 0.6, t);
      vec3 q = mix(qd, qs, sd);
      sz = mix(0.75 + 0.55 * sqrt(f), e2 < 0.45 ? 0.85 : 0.6, sd);
      col = D_PAPER * mix(0.7 + 0.3 * sqrt(f), e2 < 0.45 ? 1.0 : 0.7, sd);
      P = mix(tip, q, open);
      // 押すと、綿毛が飛ぶ: 粒ごとに少し遅れて、外へ、上へ、風下へ。4秒ほどで見えなくなり、6秒で元に戻る
      if (burst >= 0.0 && !shd) {
        if (burst < 4.6) {
          float tf = max(burst - e1 * 0.35, 0.0);
          vec3 fly = dir * (70.0 + 50.0 * e3) * tf + vec3(110.0 + 70.0 * e3, 150.0 + 90.0 * e2, (e1 - 0.5) * 120.0) * tf * (0.5 + 0.25 * tf);
          fly += vec3(sin(tm * 2.3 + e2 * 6.28), 0.0, cos(tm * 1.9 + e3 * 6.28)) * 18.0 * min(tf, 1.0);
          P += fly;
          // 2026-12-07(QA: 飛んで4.6秒ほどで 灰色の斜めの帯 → 画面が一色): 手前へ飛んだ粒が カメラの面に近づき、遠近で 画面より大きな板に広がっていた。近づく前に消す
          float zf = 1.0 - smoothstep(650.0, 1050.0, dCam(P, kt).z);
          col *= (1.0 - smoothstep(2.6, 4.2, tf)) * zf;
          sz *= mix(1.0, 0.6, smoothstep(0.0, 3.0, tf));
          vec3 vel = dir * (70.0 + 50.0 * e3) + vec3(110.0 + 70.0 * e3, 150.0 + 90.0 * e2, (e1 - 0.5) * 120.0) * (0.5 + 0.5 * tf); // 飛ぶ向き
          flyV = vel * 0.045 * smoothstep(0.0, 0.3, tf); // 点の雲に見えないよう、飛ぶ綿毛は流れの向きの短い画にする
          if (zf < 0.01) { P = top; sz = 0.0; flyV = vec3(0.0); }
        } else { float rg = smoothstep(4.6, 6.0, burst); P = mix(top, P, rg); col *= rg; } // 新しい綿毛が、芯から ふくらんで戻る
      }
    }
  }
  dvHy = clamp(P.y / H, 0.0, 1.0);
  if (shd) { dvHy = 0.0; vec3 S = dCast(P, L); S.y -= fall * uView.y * 1.5; return dDot(dCam(S, kt), vec2(burn ? 1.8 : 1.05), 1.0, (burn ? D_PAPER * 0.93 : D_SHADE) * (1.0 - fall)); } // 焼きついた影は、紙の白
  if (dot(flyV, flyV) > 1.0) return dSeg(dCam(P - flyV, kt), dCam(P, kt), 0.45 * sz, col, 1.0);
  return dDot(dCam(P, kt), vec2(sz), 1.0, col);
}
// ---- 4次元: 塔の輪の1本1本が、4次元の球の上の円(ホップ・ファイバー)になる。
// はじめは全部が赤道の上(= クリフォードトーラス)。45秒から、高さごとに緯度が分かれて、入れ子 → くぐり合う円の束。
// 回し方は uRot4(なぞると回り、慣性で回り続ける)
DP d4DRing(float t){ // (2026-11-28 まで: ホップの輪。?ring4=1 で見られる)
  vec2 c = uView * mix(vec2(0.5), vec2(0.44, 0.47), dsm(35.2, 39.6, t)); // 中心(投影の穴)は、少し左へ
  int lvl = min(6, int(dvTt * 7.0));
  float sp = dsm(45.0, 48.0, t);
  float lat = mix(0.0, mix(-0.85, 0.9, float(lvl) / 6.0), sp);
  float lon = mix(6.2831853 * float(dvK * 7 + lvl) / 63.0, 6.2831853 * float(dvK) / 9.0 + float(lvl) * 0.45, sp);
  vec3 nb = vec3(cos(lat) * cos(lon), cos(lat) * sin(lon), sin(lat));
  float ang = dTowerAng(t);
  float S4 = mix(min(uView.x, uView.y) * 0.17, max(uView.x, uView.y) * 0.22, dsm(35.2, 39.6, t)); // 空へ上がった輪が、画面より大きく寄る(縁が四辺から はみ出す。2026-11-28: 小さな円盤が中央に浮いていた)
  vec4 H = rot4(hopf(nb, ang).yzwx, uRot4.x, uRot4.y, uRot4.z);
  vec3 P = stereo(H);
  vec3 Q = stereo(rot4(hopf(nb, ang + 0.06).yzwx, uRot4.x, uRot4.y, uRot4.z));
  vec3 tint = mix(vec3(1.0, 0.88, 0.76), vec3(0.74, 0.86, 1.0), float(lvl) / 6.0);
  vec3 Pw = vec3(c + P.xy * S4, clamp(P.z * S4, -1400.0, 1000.0));
  DP ln = dSeg(Pw, vec3(c + Q.xy * S4, clamp(Q.z * S4, -1400.0, 1000.0)), 0.45, tint * 0.055, 0.0);
  // なぞった所: 光の線が明るく太くなる。版のある間は、そこだけ版が入れ替わる(刷りを引っかいたように、通った跡が残り、0.6秒ほどで戻る)
  float trc = dTrace(dScr(Pw), 36.0);
  ln.col *= 1.0 + 2.2 * trc; ln.hs.y *= 1.0 + 0.8 * trc;
  if (uSlc.w < 0.01) return ln;
  // 版は、画面に出ない軸(4つめの w)で決まる。後からかける版ではなく、立体の面そのものの描き方。
  // w を一定にした切り口(= 3次元の断面)は、太い光の線。その片側は線のまま、反対側は 面に沿った点の格子(格子は面に貼りつき、4次元で回すと一緒に歪む)。
  // 拍ごとに、両側の版が入れ替わる。なぞって4次元で回すと、立体が切り口を くぐり、境目が面の上を すべる。
  float sl = H.w * cos(uSlc.y) + H.x * sin(uSlc.y) - uSlc.x;
  float cut = 1.0 - smoothstep(0.018, 0.04, abs(sl));
  if (cut > 0.5) { ln.hs.y = mix(0.45, mix(1.0, 0.6, sp), uSlc.w); ln.col *= mix(1.0, mix(5.5, 2.0, sp), uSlc.w); return ln; } // 輪がほどけた後は、切り口を控える(短い光の筋が散って、花火に見えた)
  bool dots = ((sl < 0.0) != (uSlc.z > 0.5)) != (trc > 0.3 + 0.3 * dvA2);
  if (!dots || uSlc.w < 0.05 + 0.9 * dvA1) return ln; // 入り・抜けは、粒ごとに少しずつ版が替わる(一度に切り替えない)
  float dq = 6.2831853 / 64.0, aq = (floor(ang / dq) + 0.5) * dq;
  vec3 R = stereo(rot4(hopf(nb, aq).yzwx, uRot4.x, uRot4.y, uRot4.z));
  DP d = dDot(vec3(c + R.xy * S4, clamp(R.z * S4, -1400.0, 1000.0)), vec2(1.5 * (1.0 + 0.5 * trc)), 1.0, tint * 0.02 * (1.0 + 1.5 * trc));
  d.a = 0.0; // 光として足す(線と同じ)
  return d;
}
// ---- 4次元(2026-11-28 本人「4次元表現をもっと理解の外にあるような状態にしたい」):
// 4次元の迷路(4次元のジャイロイド sin x cos y + sin y cos z + sin z cos w + sin w cos x = 0)を、3次元の面で切った切り口。
// 粒は、自分の「家」(画面より大きな箱の中の点)から、いちばん近い切り口の面へ吸いつく(ニュートン法)。
// 切る面は 4つめの軸の向きへ進みつづけ、4次元で回る(なぞると、4つめの軸を含む面での回りが速まる)。
// 切り口の壁は、つながり・分かれ・裏返りつづけて、同じ形には戻らない。押すと、4つめの軸の向きに ゆれる。
// 面の刷り方は、管の場面の決まり(白と黒の平らな面 + 面に沿う線、重なりは不透明)。白黒と線は、画面に出ない4つめの軸で決まる。
float g4(vec4 X){ return sin(X.x) * cos(X.y) + sin(X.y) * cos(X.z) + sin(X.z) * cos(X.w) + sin(X.w) * cos(X.x); }
vec4 g4g(vec4 X){ return vec4(cos(X.x) * cos(X.y) - sin(X.w) * sin(X.x), -sin(X.x) * sin(X.y) + cos(X.y) * cos(X.z), -sin(X.y) * sin(X.z) + cos(X.z) * cos(X.w), -sin(X.z) * sin(X.w) + cos(X.w) * cos(X.x)); }
mat4 r4(float a, int i, int j){ mat4 m = mat4(1.0); float c = cos(a), s = sin(a); m[i][i] = c; m[j][j] = c; m[i][j] = s; m[j][i] = -s; return m; }
DP d4DLab(float t){
  vec2 c = uView * 0.5;
  float tl = max(t - 34.5, 0.0);
  mat4 Rm = r4(uRot4.x * 0.6 + tl * 0.05, 0, 3) * r4(uRot4.y * 0.6, 1, 3) * r4(uRot4.z * 0.8 + tl * 0.03, 2, 3) * r4(tl * 0.04, 0, 1);
  vec2 tapS; float tag = dTapAge(tapS);
  float w0 = tl * 0.33 + (tag < 4.0 ? 1.3 * exp(-tag * 2.2) * sin(tag * 7.0) : 0.0);
  vec4 e1 = Rm * vec4(1.0, 0.0, 0.0, 0.0), e2 = Rm * vec4(0.0, 1.0, 0.0, 0.0), e3 = Rm * vec4(0.0, 0.0, 1.0, 0.0), e4 = Rm * vec4(0.0, 0.0, 0.0, 1.0);
  vec4 O = e4 * w0 + vec4(0.6, 1.1, 0.3, 0.0);
  const float A = 2.2; // 画面に入る迷路の量(以前 2.98)。壁を大きく、少なくして、面を隙間なく塗れるようにした(面が多いと粒が足りず、すき間が点に見えた)
  float asp = uView.x / uView.y;
  vec3 p = (vec3(hsh(uint(gI) * 3U + 1U), hsh(uint(gI) * 7U + 5U), hsh(uint(gI) * 11U + 9U)) - 0.5) * 2.0 * vec3(A * max(asp, 1.0), A * max(1.0 / asp, 1.0), A * 0.95);
  // 家の箱は、見せる奥行きより手前まで広げる(箱の縁の近くの面には粒が集まらず、手前の面に穴があいて、奥の面が点になって見えた)。手前に来すぎた粒は出さない
  // 2026-11-28(監査: 等高線が点の帯・点の散らばりに見えた): 粒の3割を「線の粒」にする。線の粒は、面と、見えない座標の等しい面(h = 一定)の両方へ吸いつき、
  // 2つの面の交わり(= 等高線)の上に並ぶ。等高線の向きに短い線を引くので、線は途切れない。残りの7割で面を塗る。
  bool isLine = dvA1 < 0.3;
  bool fam1 = hsh(uint(gI) * 53U + 7U) < 0.55;
  vec4 gh = fam1 ? vec4(0.0, 0.0, 0.0, 0.95) : vec4(0.8, 0.0, -0.8, 0.0); // 見えない座標 h = gh · X(w、または x − z)
  vec3 g2 = vec3(dot(gh, e1), dot(gh, e2), dot(gh, e3));
  float lv = floor(dot(gh, O + p.x * e1 + p.y * e2 + p.z * e3) + 0.5);
  for (int k = 0; k < 8; k++) {
    vec4 X = O + p.x * e1 + p.y * e2 + p.z * e3;
    vec4 G = g4g(X);
    vec3 gr = vec3(dot(G, e1), dot(G, e2), dot(G, e3));
    vec3 st;
    if (isLine) { // 2つの拘束(面の上・等高線の高さ)を同時に満たす、いちばん短い一歩
      float f1 = g4(X), f2 = dot(gh, X) - lv;
      float a11 = dot(gr, gr), a12 = dot(gr, g2), a22 = dot(g2, g2), det = a11 * a22 - a12 * a12;
      if (det < 1e-5) { st = f1 * gr / max(a11, 0.08); }
      else { float l1 = (a22 * f1 - a12 * f2) / det, l2 = (-a12 * f1 + a11 * f2) / det; st = l1 * gr + l2 * g2; }
    } else st = g4(X) * gr / max(dot(gr, gr), 0.08);
    float L = length(st); if (L > 0.7) st *= 0.7 / L;
    p -= st;
  }
  vec4 X = O + p.x * e1 + p.y * e2 + p.z * e3;
  vec4 G = g4g(X);
  vec3 gr3 = vec3(dot(G, e1), dot(G, e2), dot(G, e3));
  vec3 n = normalize(gr3 + 1e-5);
  bool lost = abs(g4(X)) / max(length(gr3), 0.25) > 0.05 || p.z > A * 0.5 || p.z < -A * 0.62; // 面に届かなかった粒(宙に浮いた点)と、手前・奥に寄りすぎた粒(箱の縁の面は粒がまばらで、点の散らばりに見えた)は 出さない
  if (isLine) lost = lost || abs(dot(gh, X) - lv) / max(length(g2), 0.05) > 0.05 || dot(g2, g2) < 0.01;
  float gw = dot(G, e4);
  float Sg = min(uView.x, uView.y) / (2.0 * A) * 1.25;
  vec3 P = vec3(c + vec2(p.x, -p.y) * Sg, p.z * Sg);
  // 管の場面の決まり(本人 2026-11-28「このシーンのルールめっちゃかっこいい」)で刷る: 平らな白と黒の面 + 面に沿う線。重なりは不透明。
  // 面の白黒は、面が見えない4つめの軸のほうへ傾くかどうか(gw の符号)。面の線は、見えない座標の等高線(格子として面に出る)。
  float trc = dTrace(dScr(P), 50.0);
  bool wht = (gw > 0.0) != (trc > 0.35 + 0.2 * dvA2); // なぞった所は、白黒が入れ替わる
  if (isLine) {
    vec3 tg = cross(gr3, g2); tg = dot(tg, tg) > 1e-8 ? normalize(tg) : vec3(1.0, 0.0, 0.0);
    vec3 tq = vec3(tg.x, -tg.y, tg.z) * 3.6;
    return dSeg(P - tq + vec3(0.0, 0.0, 2.0), P + tq + vec3(0.0, 0.0, 2.0), lost ? 0.0 : 1.0, wht ? D_INK : D_PAPER, 1.0);
  }
  float qs = 4.3 * max(1.0, 600.0 / min(uView.x, uView.y) * 0.62); // 面は隙間なく(隙間から奥の面が点になって見えた)
  return dDot(P, vec2(lost ? 0.0 : qs * (wht ? 1.0 : 1.25)), 0.0, wht ? D_PAPER : D_INK); // 四角(丸い点は敷きつめられず、すき間が光る点になった)。黒い面は大きめの四角で敷く(黒い面のすき間から、奥の白い面が点になって見えた)
}
// ---- 4次元のトーラス(4次元の中の「2つの円の積」のまわりを太らせた形。3次元の面 F = 0)の、3次元の切り口(2026-11-29 本人「ここのシーンよくわかんない」)
// 空間を埋める迷路をやめ、画面に収まる1つの物にした。切る3次元の面を4次元で回すと、2つの輪 → 並んだ輪 → 鎖のように絡んだ輪 …と、
// 3次元では ちぎらないと出来ない組み変わりが、形を保ったまま続けて起こる。刷りは管の場面の決まり(白黒の平らな面 + 面に沿う格子の線、重なりは不透明)。
// 面の白黒 = 面が、見えない4つめの軸のほうへ傾くかどうか。格子の線 = 2つの円の向き(θ1 = 一定 / θ2 = 一定 の面との交わり)。
// F は4次元の距離(2つの円の積から測った距離 − 太さ)なので、ニュートン法が素直に面へ届く。
const float T4R1 = 1.0, T4R2 = 1.0, T4r = 0.42;
float t4F(vec4 X, out vec4 G){
  float rho = length(X.xy), sig = length(X.zw);
  float a = rho - T4R1, b = sig - T4R2, d = max(length(vec2(a, b)), 1e-5);
  G = vec4(X.xy / max(rho, 1e-4) * a, X.zw / max(sig, 1e-4) * b) / d;
  return d - T4r;
}
DP d4DTiger(float t){
  // 2026-11-29 本人「まだもうちょいルールしっかりしたい」: 決まりを3つに絞った。
  //  1. 白と黒 = 4次元の物に塗った2色(2つめの円の、こちら側か向こう側か: cos θ2 の符号)。以前の「面が4つめの軸へ傾くかどうか」は、
  //     切り口の向きによっては どこも 0 になり、粒ごとに白黒がばらついて、白い面に黒い点が散った。
  //  2. 線 = 管の格子(輪に沿う θ1 = 一定 24本 と、管を巻く α = 一定 16本)。面と反対の色。以前の θ2 = 一定 の線は、切り口によっては面いっぱいに散った。
  //  3. 輪郭 = 面の縁(横から見える所)を、線の色で なぞる。重なりは不透明。
  vec2 c = uView * 0.5;
  float tl = max(t - 34.5, 0.0);
  mat4 Rm = r4(uRot4.x * 0.6 + 0.4 + tl * 0.2, 0, 3) * r4(uRot4.y * 0.6 + 0.35 * sin(tl * 0.21), 1, 3) * r4(uRot4.z * 0.8 + tl * 0.08, 2, 3) * r4(tl * 0.05, 0, 1);
  vec2 tapS; float tag = dTapAge(tapS);
  float w0 = 0.22 * sin(tl * 0.27) + (tag < 4.0 ? 1.3 * exp(-tag * 2.0) * sin(tag * 7.0) : 0.0); // タップすると、切る面が4つめの軸の向きに揺れる(2026-11-29: 応答が小さく見えないとの監査 → 0.8 → 1.3)
  vec4 e1 = Rm * vec4(1.0, 0.0, 0.0, 0.0), e2 = Rm * vec4(0.0, 1.0, 0.0, 0.0), e3 = Rm * vec4(0.0, 0.0, 1.0, 0.0), e4 = Rm * vec4(0.0, 0.0, 0.0, 1.0);
  vec4 O = e4 * w0;
  float u1 = hsh(uint(gI) * 3U + 1U), u2 = hsh(uint(gI) * 7U + 5U), u3 = hsh(uint(gI) * 11U + 9U);
  float cz = 1.0 - 2.0 * u2, sz = sqrt(max(0.0, 1.0 - cz * cz)), ph = 6.2831853 * u3;
  vec3 p = vec3(sz * cos(ph), sz * sin(ph), cz) * 2.0 * pow(u1, 0.333);
  bool isLine = dvA1 < 0.34;
  bool famT = hsh(uint(gI) * 53U + 7U) < 0.55; // θ1 の線(輪に沿う) / α の線(管を巻く)
  float ca = famT ? 3.14159265 * floor(hsh(uint(gI) * 61U + 3U) * 12.0) / 12.0 : 3.14159265 * floor(hsh(uint(gI) * 61U + 3U) * 8.0) / 8.0;
  vec4 G;
  for (int k = 0; k < 9; k++) {
    vec4 X = O + p.x * e1 + p.y * e2 + p.z * e3;
    float f1 = t4F(X, G);
    vec3 gr = vec3(dot(G, e1), dot(G, e2), dot(G, e3));
    vec3 st;
    if (isLine) { // 2つの拘束(面の上・格子の線の上)を同時に満たす、いちばん短い一歩
      float rho = max(length(X.xy), 1e-4), sig = max(length(X.zw), 1e-4);
      float f2; vec4 g4;
      if (famT) { vec4 gh = vec4(-sin(ca), cos(ca), 0.0, 0.0); f2 = dot(gh, X); g4 = gh; }
      else { f2 = (sig - T4R2) * cos(ca) - (rho - T4R1) * sin(ca); g4 = vec4(-sin(ca) * X.xy / rho, cos(ca) * X.zw / sig); }
      vec3 g2 = vec3(dot(g4, e1), dot(g4, e2), dot(g4, e3));
      float a11 = dot(gr, gr), a12 = dot(gr, g2), a22 = dot(g2, g2), det = a11 * a22 - a12 * a12;
      if (det < 1e-5) st = f1 * gr / max(a11, 0.08);
      else { float l1 = (a22 * f1 - a12 * f2) / det, l2 = (-a12 * f1 + a11 * f2) / det; st = l1 * gr + l2 * g2; }
    } else st = f1 * gr / max(dot(gr, gr), 0.08);
    float L = length(st); if (L > 0.6) st *= 0.6 / L;
    p -= st;
  }
  vec4 X = O + p.x * e1 + p.y * e2 + p.z * e3;
  float f = t4F(X, G);
  vec3 gr3 = vec3(dot(G, e1), dot(G, e2), dot(G, e3));
  bool lost = abs(f) / max(length(gr3), 0.2) > 0.02;
  float rho = max(length(X.xy), 1e-4), sig = max(length(X.zw), 1e-4);
  vec3 g2L = vec3(0.0);
  if (isLine) {
    vec4 g4 = famT ? vec4(-sin(ca), cos(ca), 0.0, 0.0) : vec4(-sin(ca) * X.xy / rho, cos(ca) * X.zw / sig);
    float f2 = famT ? dot(g4, X) : (sig - T4R2) * cos(ca) - (rho - T4R1) * sin(ca);
    g2L = vec3(dot(g4, e1), dot(g4, e2), dot(g4, e3));
    lost = lost || abs(f2) / max(length(g2L), 0.05) > 0.02 || dot(g2L, g2L) < 0.01;
  }
  // 見る向き: 少し上から、斜めに(2つの輪が重なって1本の線に見えないように)
  float vp = 0.5, vy = -0.35;
  vec3 q = vec3(p.x * cos(vy) + p.z * sin(vy), p.y, -p.x * sin(vy) + p.z * cos(vy));
  q = vec3(q.x, q.y * cos(vp) - q.z * sin(vp), q.y * sin(vp) + q.z * cos(vp));
  vec3 n3 = normalize(gr3 + 1e-5);
  vec3 nv = vec3(n3.x * cos(vy) + n3.z * sin(vy), n3.y, -n3.x * sin(vy) + n3.z * cos(vy));
  nv = vec3(nv.x, nv.y * cos(vp) - nv.z * sin(vp), nv.y * sin(vp) + nv.z * cos(vp));
  float Sg = min(uView.x, uView.y) * 0.21;
  vec3 P = vec3(c + vec2(q.x, -q.y) * Sg, q.z * Sg);
  float trc = dTrace(dScr(P), 50.0);
  bool wht = (X.z > 0.0) != (trc > 0.35 + 0.2 * dvA2); // 白黒 = 2つめの円の こちら側 / 向こう側(なぞった所は入れ替わる)
  vec3 fillC = wht ? D_PAPER : D_INK, lineC = wht ? D_INK : D_PAPER;
  if (isLine) {
    vec3 tg = cross(n3, g2L); tg = dot(tg, tg) > 1e-8 ? normalize(tg) : vec3(1.0, 0.0, 0.0);
    vec3 tv = vec3(tg.x * cos(vy) + tg.z * sin(vy), tg.y, -tg.x * sin(vy) + tg.z * cos(vy));
    tv = vec3(tv.x, tv.y * cos(vp) - tv.z * sin(vp), tv.y * sin(vp) + tv.z * cos(vp));
    vec3 tq = vec3(tv.x, -tv.y, tv.z) * 3.2;
    return dSeg(P - tq + vec3(0.0, 0.0, 3.0), P + tq + vec3(0.0, 0.0, 3.0), lost ? 0.0 : 0.8, lineC, 1.0);
  }
  // 面の縁(横から見える所): 縁に沿う短い線で なぞる(四角の段々の縁にしない)
  if (abs(nv.z) < 0.2) {
    vec3 rt = normalize(cross(nv, vec3(0.0, 0.0, 1.0)) + vec3(1e-5, 0.0, 0.0));
    vec3 rq = vec3(rt.x, -rt.y, 0.0) * 3.0;
    return dSeg(P - rq + vec3(0.0, 0.0, 2.0), P + rq + vec3(0.0, 0.0, 2.0), lost ? 0.0 : 0.85, lineC, 1.0);
  }
  float qs = 0.022 * Sg; // 面は隙間なく(1粒の受け持つ面積の 2倍ほどを覆う)
  return dDot(P, vec2(lost ? 0.0 : qs * (wht ? 1.0 : 1.2)), 0.0, fillC);
}
// ---- 4次元の輪の作り直し(2026-11-30 本人「4次元以降がただ歪むだけっていうのが多いのでこれも入れ替え必要」。止め絵の採点: 真ん中で形が変わるだけ・四辺に触れない・白い面に すき間)。
// 以前の版は d4DTiger(?ring=old)。物(4次元のトーラス)と刷りの決まり(白黒 = 2つめの円の こちら側 / 向こう側、線 = 管の格子)は同じ。変えたのは:
//   切り方 = JS が決める(uCut4)。指・マウスの位置が、切る面の位置(横)と傾き(縦)になる。動かすと、輪が太り・2つに分かれ・つながり・かご形になる(回す・歪ませる のをやめた)。
//            タップ = 切る向きが 90度 跳ぶ。触らない間は、切る位置が ひとりでに行き来し、切る向きが ゆっくり傾いていく。
//   構図 = 管の場面のように寄る(uCut4V.x。以前の 2倍ほど)。輪が辺で切れ、穴が見える。
//   面 = 四角を大きくして すき間をなくす。格子の線・縁の線は、寄った分だけ長く。外の輪郭と穴の縁は、仕上げ(carOut)が太い白でなぞる。
#ifdef TY_FORM
// 字の点: xy = 位置、z = 字画の向き(rad)。y と向きは 1つの数に詰めてある(typeForm.ts の packY)
vec3 tyPt(int i){ vec2 v = texelFetch(uGlyph, ivec2(i % 1024, i / 1024), 0).xy; float fy = floor(v.y); return vec3(v.x, fy / 2048.0 - 1.0, (v.y - fy) * 3.14159265); }
// ---- 字(?type=mix): 輪に半分沈む字の行。P7 の「行ごとに傾きの違う大きい字の行に、塊が数珠のように通る」を、本当の奥行きで(本人が「ダメじゃない」とした 10c の関係)。
// 4次元の物(t4F)は、面 { x = y = 0 } のまわりの回転で変わらない。その面は 物に触れず、いま見えている切り口との交わりは 直線(= 輪の軸)で、輪の穴を いつも通る。
// 字の行は、その軸に 等間隔に串ざしにする(輪と同じ串)。行は こちらを向いた細い大きい字で、行ごとに傾きが違う。
// 行の奥行きは、その行の下にある輪の面の「6割の高さ」(JS が毎コマ測る): 面の低い所では 字が面の手前に浮き、高い所では 字が面の奥へ沈んで隠れる。
// 字の粒は 輪と同じ空間にあり、奥行きの判定で 面に切られる(重ねた紙ではない)。白い面の前では黒、黒い面・地の前では白。
// (はじめは 字を軸そのものに沿わせた。斜めに寝た字が 62°傾いて、字として見えなかった。次に 穴の中心の奥行きに置いた。面の奥になり、穴の中にしか見えなかった)
DP d4DType(float t){
  vec2 c = uView * 0.5 + uCut4O.xy;
  mat4 Rm = r4(uCut4.y, 0, 3) * r4(uCut4.z, 1, 3) * r4(uCut4.w, 2, 3);
  vec4 e1 = Rm * vec4(1.0, 0.0, 0.0, 0.0), e2 = Rm * vec4(0.0, 1.0, 0.0, 0.0), e3 = Rm * vec4(0.0, 0.0, 1.0, 0.0), e4 = Rm * vec4(0.0, 0.0, 0.0, 1.0);
  vec4 O = e4 * uCut4.x;
  float vp = uCut4V.y, vy = uCut4V.w, cr = cos(uCut4V.z), sr = sin(uCut4V.z);
  vec3 xv = vec3(cos(vy), 0.0, sin(vy)), yv = vec3(sin(vy) * sin(vp), cos(vp), -cos(vy) * sin(vp)), zv = vec3(-sin(vy) * cos(vp), sin(vp), cos(vy) * cos(vp)); // 画面の右・上・手前(切り口の座標で)
  vec3 sx = cr * xv - sr * yv, sy = sr * xv + cr * yv;
  int nl = max(int(uTy4.z), 1), li = min(int(hsh(uint(gI) * 73U + 1U) * float(nl)), nl - 1);
  vec4 la = uTy4A[li], lb = uTy4B[li];
  vec3 dir = cos(lb.z) * (cos(la.w) * sx + sin(la.w) * sy) + sin(lb.z) * zv, up = -sin(la.w) * sx + cos(la.w) * sy;
  // 窓: 文は行に沿って流れる。粒は、窓の中の決まった点を受け持ち、その点が窓を出たら 入ってくる側の点へ移る(流れても、字の点は ちらつかない)
  int C = max(int(uTy4S.x), 1), N = max(int(uTy4S.y), 1), i0 = int(lb.x);
  int r = int(hsh(uint(gI) * 79U + 3U) * float(C));
  int ii = (i0 + (r - i0 % C + C) % C) % N;
  vec3 g = tyPt(int(uTyI.x) + ii);
  float Ls = uTy4S.w, hw = uTy4S.z, sw = mod(g.x - lb.y, Ls), s = sw - hw, H = uTy4.y;
  vec3 p = la.xyz + dir * s * H + up * (g.y - 0.5) * H;
  // 色: 奥へたどって 面に当たれば、その面の逆の色(白い面の前では黒)。当たらなければ 白(地は黒)
  float tau = 0.0; bool hit = false; vec4 Xh = vec4(0.0), Gh;
  for (int k = 0; k < 12; k++) {
    vec3 ph = p - zv * tau; Xh = O + ph.x * e1 + ph.y * e2 + ph.z * e3;
    float fh = t4F(Xh, Gh);
    if (fh < 0.015) { hit = true; break; }
    tau += fh; if (tau > 7.0) break;
  }
  vec3 col = hit && Xh.z > 0.0 ? D_INK : D_PAPER;
  // 隠れるか: 手前へたどって 面に当たれば、この粒は 面の奥(出さない)。面は 四角い粒の集まりなので、粒どうしの奥行きの判定に任せると、
  // 字が面に沈む境が ぎざぎざに ほつれた。境は 式で決め、見える粒は 面の粒より わずかに手前へ出す
  float tf = 0.0; bool front = true;
  for (int k = 0; k < 16; k++) {
    vec3 ph = p + zv * tf; vec4 Xf = O + ph.x * e1 + ph.y * e2 + ph.z * e3;
    float ff = t4F(Xf, Gh);
    if (ff < 0.02) { front = false; break; }
    tf += ff; if (tf > 6.0) break;
  }
  float Sg = uCut4V.x;
  vec3 P = vec3(c + vec2(dot(p, sx), -dot(p, sy)) * Sg, dot(p, zv) * Sg);
  { // 画面の上の位置は変えずに、奥行きだけ 0.2 手前へ(遠近の分を戻す)
    float kk = smoothstep(0.0, 1.4, uPart > 0.5 ? uPartT + float(uPart > 1.5) * 9.0 : 0.0), z1 = P.z + 0.2 * Sg; vec2 cc = uView * 0.5 + uCam;
    P = vec3(cc + (P.xy - cc) * (1500.0 - z1 * kk) / (1500.0 - P.z * kk), z1);
  }
  float keep = (front ? 1.0 : 0.0) * uTy4R.y * (dTrace(dScr(P), 50.0) > 0.35 ? 0.35 : 1.0); // なぞった所と、消えかけの行は 点線
  bool show = sw <= 2.0 * hw && abs(s) <= lb.w && hsh(uint(gI) * 89U + 5U) < keep;
  // 点ではなく、字画に沿う短い線で刷る(点では 字画の縁が ざらついて、細い字に見えなかった)。向きの定まらない所(字画の端・交わり)は 点のまま
  vec3 tg3 = dir * cos(g.z) + up * sin(g.z);
  vec3 tq = vec3(dot(tg3, sx), -dot(tg3, sy), dot(tg3, zv)) * (g.z < 0.004 ? 0.15 : 1.0) * uTy4R.w * H * Sg;
  return dSeg(P - tq, P + tq, show ? uTy4R.z * max(0.8, 0.0042 * Sg) : 0.0, hit ? col : D_PAPER.bgr, 1.0); // 地の上の字: 白の 赤と青を入れ替えた色(仕上げの carOutT が、輪の体と見分ける)
}
#endif
DP d4DCut(float t){
#ifdef TY_FORM
  if (uTy4.x > 0.5 && hsh(uint(gI) * 83U + 29U) < uTy4.w) return d4DType(t);
#endif
  vec2 c = uView * 0.5 + uCut4O.xy;
  mat4 Rm = r4(uCut4.y, 0, 3) * r4(uCut4.z, 1, 3) * r4(uCut4.w, 2, 3);
  vec4 e1 = Rm * vec4(1.0, 0.0, 0.0, 0.0), e2 = Rm * vec4(0.0, 1.0, 0.0, 0.0), e3 = Rm * vec4(0.0, 0.0, 1.0, 0.0), e4 = Rm * vec4(0.0, 0.0, 0.0, 1.0);
  vec4 O = e4 * uCut4.x;
  float u1 = hsh(uint(gI) * 3U + 1U), u2 = hsh(uint(gI) * 7U + 5U), u3 = hsh(uint(gI) * 11U + 9U);
  float cz = 1.0 - 2.0 * u2, sz = sqrt(max(0.0, 1.0 - cz * cz)), ph = 6.2831853 * u3;
  vec3 p = vec3(sz * cos(ph), sz * sin(ph), cz) * 2.0 * pow(u1, 0.333);
  bool isLine = dvA1 < 0.34;
  bool famT = hsh(uint(gI) * 53U + 7U) < 0.55;
  bool famS = hsh(uint(gI) * 71U + 13U) < 0.09; // 白と黒の境(2つめの円の こちら側 / 向こう側 の境 = X.z = 0)をなぞる線。面の四角の段々が、境に出ていた
  float ca = famT ? 3.14159265 * floor(hsh(uint(gI) * 61U + 3U) * 12.0) / 12.0 : 3.14159265 * floor(hsh(uint(gI) * 61U + 3U) * 8.0) / 8.0;
  vec4 G;
  for (int k = 0; k < 9; k++) {
    vec4 X = O + p.x * e1 + p.y * e2 + p.z * e3;
    float f1 = t4F(X, G);
    vec3 gr = vec3(dot(G, e1), dot(G, e2), dot(G, e3));
    vec3 st;
    if (isLine) {
      float rho = max(length(X.xy), 1e-4), sig = max(length(X.zw), 1e-4);
      float f2; vec4 g4;
      if (famS) { f2 = X.z; g4 = vec4(0.0, 0.0, 1.0, 0.0); }
      else if (famT) { vec4 gh = vec4(-sin(ca), cos(ca), 0.0, 0.0); f2 = dot(gh, X); g4 = gh; }
      else { f2 = (sig - T4R2) * cos(ca) - (rho - T4R1) * sin(ca); g4 = vec4(-sin(ca) * X.xy / rho, cos(ca) * X.zw / sig); }
      vec3 g2 = vec3(dot(g4, e1), dot(g4, e2), dot(g4, e3));
      float a11 = dot(gr, gr), a12 = dot(gr, g2), a22 = dot(g2, g2), det = a11 * a22 - a12 * a12;
      if (det < 1e-5) st = f1 * gr / max(a11, 0.08);
      else { float l1 = (a22 * f1 - a12 * f2) / det, l2 = (-a12 * f1 + a11 * f2) / det; st = l1 * gr + l2 * g2; }
    } else st = f1 * gr / max(dot(gr, gr), 0.08);
    float L = length(st); if (L > 0.6) st *= 0.6 / L;
    p -= st;
  }
  vec4 X = O + p.x * e1 + p.y * e2 + p.z * e3;
  float f = t4F(X, G);
  vec3 gr3 = vec3(dot(G, e1), dot(G, e2), dot(G, e3));
  bool lost = abs(f) / max(length(gr3), 0.2) > 0.02;
  float rho = max(length(X.xy), 1e-4), sig = max(length(X.zw), 1e-4);
  vec3 g2L = vec3(0.0);
  if (isLine) {
    vec4 g4 = famS ? vec4(0.0, 0.0, 1.0, 0.0) : famT ? vec4(-sin(ca), cos(ca), 0.0, 0.0) : vec4(-sin(ca) * X.xy / rho, cos(ca) * X.zw / sig);
    float f2 = famS ? X.z : famT ? dot(g4, X) : (sig - T4R2) * cos(ca) - (rho - T4R1) * sin(ca);
    g2L = vec3(dot(g4, e1), dot(g4, e2), dot(g4, e3));
    lost = lost || abs(f2) / max(length(g2L), 0.05) > 0.02 || dot(g2L, g2L) < 0.01;
  }
  // 見る向き: 斜め上から(穴が見える)。そのあと 画面の中で傾ける
  float vp = uCut4V.y, vy = uCut4V.w, cr = cos(uCut4V.z), sr = sin(uCut4V.z);
  vec3 q = vec3(p.x * cos(vy) + p.z * sin(vy), p.y, -p.x * sin(vy) + p.z * cos(vy));
  q = vec3(q.x, q.y * cos(vp) - q.z * sin(vp), q.y * sin(vp) + q.z * cos(vp));
  q.xy = vec2(q.x * cr - q.y * sr, q.x * sr + q.y * cr);
  vec3 n3 = normalize(gr3 + 1e-5);
  vec3 nv = vec3(n3.x * cos(vy) + n3.z * sin(vy), n3.y, -n3.x * sin(vy) + n3.z * cos(vy));
  nv = vec3(nv.x, nv.y * cos(vp) - nv.z * sin(vp), nv.y * sin(vp) + nv.z * cos(vp));
  nv.xy = vec2(nv.x * cr - nv.y * sr, nv.x * sr + nv.y * cr);
  float Sg = uCut4V.x;
  vec3 P = vec3(c + vec2(q.x, -q.y) * Sg, q.z * Sg);
  bool wht = X.z > 0.0; // 白黒 = 2つめの円の こちら側 / 向こう側
  vec3 fillC = wht ? D_PAPER : D_INK, lineC = wht ? D_INK : D_PAPER;
  float lw = max(0.85, 0.0062 * Sg);
  if (isLine) {
    vec3 tg = cross(n3, g2L); tg = dot(tg, tg) > 1e-8 ? normalize(tg) : vec3(1.0, 0.0, 0.0);
    vec3 tv = vec3(tg.x * cos(vy) + tg.z * sin(vy), tg.y, -tg.x * sin(vy) + tg.z * cos(vy));
    tv = vec3(tv.x, tv.y * cos(vp) - tv.z * sin(vp), tv.y * sin(vp) + tv.z * cos(vp));
    tv.xy = vec2(tv.x * cr - tv.y * sr, tv.x * sr + tv.y * cr);
    vec3 tq = vec3(tv.x, -tv.y, tv.z) * 0.04 * Sg;
    if (famS) return dSeg(P - tq + vec3(0.0, 0.0, 0.045 * Sg), P + tq + vec3(0.0, 0.0, 0.045 * Sg), lost ? 0.0 : lw * 1.5, D_PAPER, 1.0);
    return dSeg(P - tq + vec3(0.0, 0.0, 0.035 * Sg), P + tq + vec3(0.0, 0.0, 0.035 * Sg), lost ? 0.0 : lw, lineC, 1.0);
  }
  if (abs(nv.z) < 0.2) { // 面の縁(横から見える所): 縁に沿う短い線
    vec3 rt = normalize(cross(nv, vec3(0.0, 0.0, 1.0)) + vec3(1e-5, 0.0, 0.0));
    vec3 rq = vec3(rt.x, -rt.y, 0.0) * 0.037 * Sg;
    return dSeg(P - rq + vec3(0.0, 0.0, 0.024 * Sg), P + rq + vec3(0.0, 0.0, 0.024 * Sg), lost ? 0.0 : lw * 1.1, lineC, 1.0);
  }
  float qs = 0.033 * Sg * mix(0.4, 1.0, smoothstep(0.0, 0.07, abs(X.z))); // 面は すき間なく(以前は 0.022。白い面に黒い欠けが散った)。白と黒の境の近くは小さく(境の段々を小さく)
#ifdef TY_FORM
  if (uTy4.x > 0.5) qs *= 1.0 + 0.6 * uTy4.w; // 字に回した粒の分、面の四角を少し大きく(面に すき間を作らない)
#endif
  return dDot(P, vec2(lost ? 0.0 : qs * (wht ? 1.0 : 1.15)), 0.0, fillC);
}
DP d4D(float t){ if (uRing4 > 0.5) return d4DRing(t); if (uLab4 > 0.5) return d4DLab(t); if (uRingOld < 0.5) return d4DCut(t); return d4DTiger(t); } // (構造体の三項演算子は使えない)
// ---- 4次元の輪を、管として描く(本人の参照: 格子の線を引いた管の結び目。黒い管に白い格子、白い管に黒い格子、模様の入った管)。
// 7本のホップの輪は、どの2本も1回ずつ くぐり合う。管の面は不透明で、手前の管が奥の管を隠す。なぞって4次元で回すと、結び目が組み変わる。
// 1本の管 = 面の小片 200×24 + 輪の線 48本 + 縦の線 8本。
vec3 dTubeC(int i, float u, float S4){
  float la = asin(-0.86 + 1.72 * float(i) / 6.0), lo = float(i) * 2.3999632;
  vec3 nb = vec3(cos(la) * cos(lo), cos(la) * sin(lo), sin(la));
  vec3 P = stereo(rot4(hopf(nb, u).yzwx, uRot4.x, uRot4.y, uRot4.z));
  return vec3(P.xy * S4, clamp(P.z * S4 * 0.8, -900.0, 600.0));
}
vec3 dTubeX(int i, float u, float v, float r, float S4){
  vec3 C = dTubeC(i, u, S4);
  vec3 T = normalize(dTubeC(i, u + 0.01, S4) - dTubeC(i, u - 0.01, S4) + vec3(1e-5));
  vec3 Ar = abs(T.z) < 0.9 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0);
  vec3 N = normalize(cross(T, Ar)), B = cross(T, N);
  return C + r * (cos(v) * N + sin(v) * B);
}
DP dTubesHopf(float t){ // (使っていない: 7本のホップの輪をそのまま管にした版)
  vec2 c = uView * 0.5;
  vec3 c3 = vec3(c, 0.0), eye = vec3(c + uCam, 1500.0);
  float S4 = min(uView.x, uView.y) * 0.40; // 結び目の全体を見せない。寄って、管で画面を四辺まで割る(REF 9)
  int i = gI % 7, k = gI / 7;
  float r = S4 * 0.16;
  const float TAU = 6.2831853;
  bool blk = i == 1 || i == 4 || i == 6, pat = i == 3; // 版で反転したあとに: 黒い管(白い格子)3本 / 白い管(黒い格子)3本 / 白に有機的な波線の管1本
  vec3 fill = blk ? D_PAPER : D_INK, ln = blk ? D_INK : D_PAPER; // 反転する前の色で描く
  dvTu = 0.0;
  const int NUu = 170, NVv = 24;
  if (k < 2 * NUu * NVv) { // 面の帯(前半)と、輪郭の殻(後半: 少し太い管の、裏を向いた帯だけ)
    bool shell = k >= NUu * NVv;
    int q = shell ? k - NUu * NVv : k, iu = q / NVv, iv = q - iu * NVv;
    float du = TAU / float(NUu), u = du * (float(iu) + 0.5), v = TAU * (float(iv) + 0.5) / float(NVv);
    dvTu = u / TAU;
    float rr = shell ? r + 1.2 : r;
    vec3 C = dTubeC(i, u, S4), Xw = c3 + dTubeX(i, u, v, rr, S4);
    vec3 Pa = c3 + dTubeX(i, u - du * 0.62, v, rr, S4), Pb = c3 + dTubeX(i, u + du * 0.62, v, rr, S4);
    float hw = 0.2 * rr;
    float trc = dTrace(dScr(Xw), 70.0);
    bool sw = trc > 0.35 + 0.2 * dvA2; // なぞった所だけ、白黒が入れ替わる(刷りを引っかいた跡。0.6秒ほどで戻る)
    if (shell) { bool back = dot(Xw - c3 - C, eye - Xw) < 0.0; return dSeg(Pa, Pb, back ? hw : 0.0, sw ? fill : ln, 1.0); }
    return dSeg(Pa, Pb, hw, sw ? ln : fill, 1.0);
  }
  int k2 = k - 2 * NUu * NVv;
  vec3 a, b;
  if (pat) { // 波打つ線 18本(REF 9 の、格子でない有機的な模様の管)
    if (k2 >= 18 * 150) return dDot(c3 + dTubeC(i, 0.0, S4), vec2(0.0), 0.0, fill);
    int l = k2 / 150, w = k2 - l * 150;
    float u0 = TAU * float(w) / 150.0, u1 = TAU * float(w + 1) / 150.0, vb = TAU * (float(l) + 0.5) / 18.0;
    dvTu = float(w) / 150.0;
    a = dTubeX(i, u0, vb + 0.28 * sin(u0 * 9.0 + float(l) * 1.7), r, S4); b = dTubeX(i, u1, vb + 0.28 * sin(u1 * 9.0 + float(l) * 1.7), r, S4);
  } else if (k2 < 56 * 24) { // 輪の線 56本
    int j = k2 / 24, w = k2 - j * 24;
    float u = TAU * (float(j) + 0.25) / 56.0; dvTu = u / TAU;
    a = dTubeX(i, u, TAU * float(w) / 24.0, r, S4); b = dTubeX(i, u, TAU * float(w + 1) / 24.0, r, S4);
  } else if (k2 < 56 * 24 + 10 * 140) { // 縦の線 10本
    int q = k2 - 56 * 24, l = q / 140, w = q - l * 140;
    float v = TAU * (float(l) + 0.5) / 10.0; dvTu = float(w) / 140.0;
    a = dTubeX(i, TAU * float(w) / 140.0, v, r, S4); b = dTubeX(i, TAU * float(w + 1) / 140.0, v, r, S4);
  } else return dDot(c3 + dTubeC(i, 0.0, S4), vec2(0.0), 0.0, fill);
  a += c3; b += c3;
  a += normalize(eye - a) * 6.0; b += normalize(eye - b) * 6.0; // 面より少し手前へ(裏側の線は、管の太さの分だけ奥なので隠れる)
  float trc = dTrace(dScr(a), 70.0);
  return dSeg(a, b, 0.42, trc > 0.35 + 0.2 * dvA2 ? fill : ln, 1.0);
}
// ---- 規則で巻いた管(REF 9 は、結び目を芯にして、3本の管を等間隔の らせんで巻いた「縄」に見える)。
// 芯は、4次元の球面のクリフォード・トーラスの上の (2,3) トーラス結び目(= 三つ葉結び)。4次元で回してから立体に写すので、
// なぞるたびに結び目の形が変わる。芯のまわりに、3本の管を 120° ずつずらして、芯に沿って9回巻く。
// 巻く向きの基準は、トーラスの面の法線(4次元の向きから決まるので、ねじれが飛ばない)。
// 管の描き方は3通り: 黒に白い格子 / 白に黒い格子(升目) / 白に波打つ線。
vec4 dKnot4(float u){ return vec4(cos(2.0 * u), sin(2.0 * u), cos(3.0 * u), sin(3.0 * u)) * 0.70710678; }
// 2026-11-29 本人「このシーン一瞬段差ある」: 4次元の回りで結び目が投影の極(w = 1)の近くを通ると、投影の分母の下限(0.22)で
// 管が折れ曲がり(段差)、画面を横切る太い直線になっていた。分母の下限をやめ、遠くへ行く所だけを なめらかに縮める(画面の中は ほぼそのまま)
// xw 面の回り(極の側へ傾ける回り)は ±0.3 rad に収める(結び目の w が 0.88 を越えない。極を通ると、画面を横切る直線の管になった)。
// zw・xy の回りは、結び目の2つの円の位相をずらすだけなので、いくら回しても極へは行かない
vec3 dKnotP(vec4 h, float S4){
  vec4 q = rot4(h, 0.3 * sin(uRot4.x * 0.8), uRot4.y, uRot4.z);
  vec3 P = q.xyz / max(1.0 - q.w, 0.004);
  float L = length(P), R = 2.8;
  P /= sqrt(sqrt(1.0 + pow(L / R, 4.0)));
  return vec3(P.xy * S4, clamp(P.z * S4 * 0.8, -900.0, 600.0));
}
vec3 dStrandX(int k, float u, float v, float r, float S4){
  vec4 h = dKnot4(u);
  vec4 n4 = vec4(cos(2.0 * u), sin(2.0 * u), -cos(3.0 * u), -sin(3.0 * u)) * 0.70710678; // トーラスの面の法線(4次元)
  vec3 C = dKnotP(h, S4), C1 = dKnotP(dKnot4(u + 0.01), S4), C0 = dKnotP(dKnot4(u - 0.01), S4);
  vec3 T = normalize(C1 - C0 + vec3(1e-5));
  vec3 Nn = dKnotP(normalize(h + n4 * 0.05), S4) - C;
  vec3 N = normalize(Nn - dot(Nn, T) * T + vec3(1e-6)), B = cross(T, N);
  float Rw = S4 * 0.24 * uTubeF.y, ph = 6.0 * u + 2.0943951 * float(k) + uTubeF.x; // 芯のまわりに 6 回巻く(ゆるく。管どうしの間に白い隙間が残る)。2026-11-30: 指の横の位置で 3本が芯のまわりを回り(よりが送られ、上下の重なりが入れ替わる)、縦の位置で よりが ゆるむ・締まる
  vec3 S = C + Rw * (cos(ph) * N + sin(ph) * B);
  // 管の断面: 管の向き(巻いた線の接線)に垂直な円
  float ph1 = 6.0 * (u + 0.01) + 2.0943951 * float(k) + uTubeF.x;
  vec3 C2 = dKnotP(dKnot4(u + 0.01), S4);
  vec3 S1 = C2 + Rw * (cos(ph1) * N + sin(ph1) * B);
  vec3 Ts = normalize(S1 - S + vec3(1e-5));
  vec3 Rad = normalize(S - C), Bs = normalize(cross(Ts, Rad)), Ns = cross(Bs, Ts);
  return S + r * (cos(v) * Ns + sin(v) * Bs);
}
DP dTubes(float t){
  vec2 c = uView * 0.5;
  vec3 c3 = vec3(c, 0.0), eye = vec3(c + uCam, 1500.0);
  float S4 = min(uView.x, uView.y) * 0.42;
  int i = gI % 3, k = gI / 3;
  float r = S4 * 0.24 * 0.5;
  const float TAU = 6.2831853;
  bool blk = i == 0, pat = i == 2; // 版で反転したあとに: 黒に白い格子 / 白に黒い升目 / 白に波打つ線
  vec3 fill = blk ? D_PAPER : D_INK, ln = blk ? D_INK : D_PAPER; // 反転する前の色で描く
  dvTu = 0.0;
  const int NUu = 420, NVv = 20;
  if (k < 2 * NUu * NVv) { // 面の帯(前半)と、輪郭の殻(後半: 少し太い管の、裏を向いた帯だけ)
    bool shell = k >= NUu * NVv;
    int q = shell ? k - NUu * NVv : k, iu = q / NVv, iv = q - iu * NVv;
    float du = TAU / float(NUu), u = du * (float(iu) + 0.5), v = TAU * (float(iv) + 0.5) / float(NVv);
    dvTu = u / TAU;
    float rr = shell ? r + 1.2 : r;
    vec3 Xw = c3 + dStrandX(i, u, v, rr, S4), Ax = c3 + dStrandX(i, u, v, 0.0, S4);
    vec3 Pa = c3 + dStrandX(i, u - du * 0.62, v, rr, S4), Pb = c3 + dStrandX(i, u + du * 0.62, v, rr, S4);
    float hw = 0.2 * rr;
    float trc = dTrace(dScr(Xw), 70.0);
    bool sw = trc > 0.35 + 0.2 * dvA2; // なぞった所だけ、白黒が入れ替わる
    if (shell) { bool back = dot(Xw - Ax, eye - Xw) < 0.0; return dSeg(Pa, Pb, back ? hw : 0.0, sw ? fill : ln, 1.0); }
    { // 字を刷る向き: 小片の四角は画面の上で作るので、その「横」が、管を巻く向きと逆になることがある。逆なら裏返して刷る
      vec3 Xv = c3 + dStrandX(i, u, v + 0.12, rr, S4);
      vec2 dd = Pb.xy - Pa.xy;
      dvTy = vec3(u / TAU, v, float(i) * 2.0 + (dot(vec2(-dd.y, dd.x), Xv.xy - Xw.xy) < 0.0 ? 1.0 : 0.0));
    }
    return dSeg(Pa, Pb, hw, sw ? ln : fill, 1.0);
  }
  int k2 = k - 2 * NUu * NVv;
  vec3 a, b;
  if (pat) { // 波打つ線 16本
    if (k2 >= 16 * 360) return dDot(c3 + dKnotP(dKnot4(0.0), S4), vec2(0.0), 0.0, fill);
    int l = k2 / 360, w = k2 - l * 360;
    float u0 = TAU * float(w) / 360.0, u1 = TAU * float(w + 1) / 360.0, vb = TAU * (float(l) + 0.5) / 16.0;
    dvTu = float(w) / 360.0;
    a = dStrandX(i, u0, vb + 0.3 * sin(u0 * 40.0 + float(l) * 1.7), r, S4); b = dStrandX(i, u1, vb + 0.3 * sin(u1 * 40.0 + float(l) * 1.7), r, S4);
  } else if (k2 < 220 * 20) { // 輪の線 220本
    int j = k2 / 20, w = k2 - j * 20;
    float u = TAU * (float(j) + 0.25) / 220.0; dvTu = u / TAU;
    a = dStrandX(i, u, TAU * float(w) / 20.0, r, S4); b = dStrandX(i, u, TAU * float(w + 1) / 20.0, r, S4);
  } else if (k2 < 220 * 20 + 10 * 300) { // 縦の線 10本
    int q = k2 - 220 * 20, l = q / 300, w = q - l * 300;
    float v = TAU * (float(l) + 0.5) / 10.0; dvTu = float(w) / 300.0;
    a = dStrandX(i, TAU * float(w) / 300.0, v, r, S4); b = dStrandX(i, TAU * float(w + 1) / 300.0, v, r, S4);
  } else return dDot(c3 + dKnotP(dKnot4(0.0), S4), vec2(0.0), 0.0, fill);
  a += c3; b += c3;
  a += normalize(eye - a) * 5.0; b += normalize(eye - b) * 5.0; // 面より少し手前へ
  float trc = dTrace(dScr(a), 70.0);
  return dSeg(a, b, 0.42, trc > 0.35 + 0.2 * dvA2 ? fill : ln, 1.0);
}
// ---- 線の束(Ayumu Nagamatsu「円と、座標変換した円の写像の頂点同士を結ぶ」)
// 下の円の点 θ と、上の円の点 kθ + δ を、まっすぐ結ぶ。k・上の円の大きさ・高さ を回すだけで、星・球・扇・錐・ウニになる。
// 横に払うと上の円が回って束が ねじれ(惰性で回り続ける)、縦に払うと上の円が広がる・すぼまる(裏返ると砂時計やウニ)
vec3 dRotV(vec3 p){
  float ax = 1.0 + 0.3 * sin(uRot4.y * 0.5), ay = uRot4.x * 0.5 + uBun.x * 0.35; // 払った向きへ、束ごと回る(ねじれだけでは、形によって動きが見えにくかった)
  p = vec3(p.x, p.y * cos(ax) - p.z * sin(ax), p.y * sin(ax) + p.z * cos(ax));
  return vec3(p.x * cos(ay) + p.z * sin(ay), p.y, -p.x * sin(ay) + p.z * cos(ay));
}
DP dBundle(float t){
  vec2 c = uView * 0.5;
  if (gI % 4 != 0) return dSeg(vec3(c, 0.0), vec3(c, 0.0), 0.0, vec3(0.0), 0.0); // 4本に1本だけ引く(全部だと重なって白い板になった。重さも)
  float S = min(uView.x, uView.y) * 0.36;
  float tb = max(t - 52.0, 0.0);
  float kk = 1.0 + 4.0 * (0.5 - 0.5 * cos(tb * 0.42));
  float sc = mix(cos(tb * 0.31) * 1.1, uBun.y, uBun.w);
  float h = mix(0.35 + 0.45 * sin(tb * 0.23 + 0.8), uBun.z, uBun.w);
  float m0 = floor(kk), fm = smoothstep(0.0, 1.0, fract(kk));
  float th = dvTh, dl = tb * 0.35 + uBun.x; // uBun.x: 横に払った分の ねじれ
  vec3 A = vec3(cos(th), sin(th), -h);
  vec3 B0 = vec3(cos(m0 * th + dl) * sc, sin(m0 * th + dl) * sc, h);
  vec3 B1 = vec3(cos((m0 + 1.0) * th + dl) * sc, sin((m0 + 1.0) * th + dl) * sc, h);
  A = dRotV(A); vec3 B = dRotV(mix(B0, B1, fm));
  vec3 Aw = vec3(c + A.xy * S, A.z * S), Bw = vec3(c + B.xy * S, B.z * S);
  float trc = max(dTrace(dScr(Aw), 44.0), max(dTrace(dScr(Bw), 44.0), dTrace(dScr((Aw + Bw) * 0.5), 44.0))); // なぞった所を通る線が光る
  return dSeg(Aw, Bw, 0.4 * (1.0 + 0.8 * trc), vec3(0.84, 0.82, 1.0) * 0.011 * (1.0 + 3.0 * trc), 0.0);
}
// ---- 線の束を、REF 13(Balance)の構図に置く。
// 上下2枚の円盤(短い流れの筋の渦)を、目の高さから見上げ・見下ろす。円盤の奥のふちは、遠近で筋が詰まって白い帯になり、
// その間が黒い切れ目になる。切れ目に、線の束(円と、写した円の点を結ぶ = 一葉双曲面など)。縦の軸と3つの点が、中心を貫く。
// 手前の筋は、画面の上下左右の外まで続く(四辺にはみ出す)。横に払うと、渦と束が一緒にねじれる。
vec2 dBalP(vec3 P, out float ok){ // 目は原点。+Z を見る。画面の y は下向き
  vec2 c = uView * 0.5;
  ok = step(0.12, P.z);
  return c + vec2(P.x, -P.y) * min(uView.x, uView.y * 0.462) * 0.95 / max(P.z, 0.12); // 横長の画面でも、縦の割り付け(上の渦・切れ目・下の渦)を保つ
}
// 2026-11-28(本人「もっと宇宙感」「動きも弱い?」): 上と下の円盤を、腕を持つ渦の銀河に。粒は内側ほど速く回り(差動回転)、
// 腕は ゆっくり回る密度の波なので、粒は腕を通るとき、寄り集まって光る。まわりに奥行きのある星。視点は ゆっくり回り込む。
// 押すと(どこでも): 光が束を ひと巡りし、円盤の芯から光の輪が広がる。なぞる つまみ(ねじれ・上の円の大きさ)は そのまま。
float dvBalYaw = 0.0, dvBalPit = 0.0;
vec2 dBalQ(vec3 P, out float ok){ // 束の真ん中(0, 0, D)を中心に、世界を回す(= 視点が回り込む)
  vec3 q = P - vec3(0.0, 0.0, 1.9);
  float cy = cos(dvBalYaw), sy = sin(dvBalYaw), cp = cos(dvBalPit), sp = sin(dvBalPit);
  q = vec3(cy * q.x + sy * q.z, q.y, -sy * q.x + cy * q.z);
  q = vec3(q.x, cp * q.y - sp * q.z, sp * q.y + cp * q.z);
  return dBalP(q + vec3(0.0, 0.0, 1.9), ok);
}
DP dBalance(float t){
  float tb = max(t - 52.0, 0.0);
  int role = gI % 4, idx = gI / 4;
  const float D = 1.9, R = 1.65;
  float o1, o2;
  dvBalYaw = 0.26 * sin(tb * 0.13) + uTilt.x * 0.16;
  dvBalPit = 0.11 * sin(tb * 0.09 + 1.0) - uTilt.y * 0.08;
  vec2 tapS; float tag = dTapAge(tapS);
  float pulse = tag < 7.0 ? exp(-tag * 0.65) : 0.0;
  float Sc = min(uView.x, uView.y * 0.462) * 0.95;
  if (role == 0) { // 線の束(縦の軸のまわり。円と、k 倍に写した円の点を結ぶ)
    float kk = 1.0 + 4.0 * (0.5 - 0.5 * cos(tb * 0.42));
    float sc = mix(cos(tb * 0.31) * 1.1, uBun.y, uBun.w);
    float h = mix(0.35 + 0.45 * sin(tb * 0.23 + 0.8), uBun.z, uBun.w);
    float m0 = floor(kk), fm = smoothstep(0.0, 1.0, fract(kk));
    float th = dvTh, dl = tb * 0.35 + uBun.x, rho = 0.55;
    vec2 bq = mix(vec2(cos(m0 * th + dl), sin(m0 * th + dl)), vec2(cos((m0 + 1.0) * th + dl), sin((m0 + 1.0) * th + dl)), fm) * sc * rho;
    vec2 a = dBalQ(vec3(cos(th) * rho, -h * 1.25, D + sin(th) * rho), o1), b = dBalQ(vec3(bq.x, h * 1.25, D + bq.y), o2);
    float trc = max(dTrace(a, 44.0), max(dTrace(b, 44.0), dTrace((a + b) * 0.5, 44.0))); // なぞった所を通る線が光る
    // 押すと、光が束を ひと巡りする(押した所に近い線から)
    float th0 = -acos(clamp((tapS.x - uView.x * 0.5) / (rho * Sc / D), -1.0, 1.0));
    float pz = pulse * pow(0.5 + 0.5 * cos(th - th0 - tag * 4.6), 18.0);
    return dSeg(vec3(a, 0.0), vec3(b, 0.0), 0.26 * (1.0 + 0.8 * trc + 0.9 * pz) * o1 * o2, vec3(0.84, 0.82, 1.0) * 0.0055 * (1.0 + 4.0 * trc + 14.0 * pz), 0.0); // 束は幽霊のように淡く(白い塊にしない)
  }
  if (role == 1 && idx < 900) { // 縦の軸と、3つの点(上の円盤の中心・真ん中・下の円盤の中心)
    if (idx < 780) {
      float s = float(idx) / 780.0;
      vec2 a = dBalQ(vec3(0.0, mix(1.32, -1.32, s), D), o1), b = dBalQ(vec3(0.0, mix(1.32, -1.32, s + 1.0 / 780.0), D), o2);
      return dSeg(vec3(a, 0.0), vec3(b, 0.0), 0.55, vec3(0.45) * (1.0 + 2.0 * pulse * exp(-abs(s - 0.5 - (fract(tag * 0.8) - 0.5)) * 9.0)), 0.0);
    }
    int nd = (idx - 780) / 40;
    vec2 p = dBalQ(vec3(0.0, nd == 0 ? 1.0 : nd == 1 ? 0.0 : -1.0, D), o1);
    DP d = dDot(vec3(p, 0.0), vec2(mix(1.0, nd == 1 ? 2.2 : 4.2, float(idx - 780 - nd * 40) / 40.0) * (1.0 + 0.8 * pulse)), 1.0, vec3(0.08) * (1.0 + 6.0 * pulse));
    d.a = 0.0; return d;
  }
  if (role == 1 && idx < 6600) { // 星: 奥行きのある空(奥ほど広く散る)。ひとつずつ違う速さで瞬く
    float h1 = hsh(uint(idx) * 7U + 3U), h2 = hsh(uint(idx) * 11U + 5U), h3 = hsh(uint(idx) * 13U + 9U), h4 = hsh(uint(idx) * 17U + 1U);
    float z = h3 < 0.08 ? mix(0.8, 1.3, h3 / 0.08) : mix(2.4, 13.0, pow((h3 - 0.08) / 0.92, 0.8));
    vec3 P = vec3((h1 - 0.5) * uView.x / Sc * z * 1.35, (h2 - 0.5) * uView.y / Sc * z * 1.35, z);
    vec2 p = dBalQ(P, o1);
    float tw = 0.3 + 0.7 * pow(0.5 + 0.5 * sin(uTime * (0.7 + 2.6 * h4) + h1 * 40.0), 3.0);
    float br = mix(0.35, 1.0, h4 * h4) * tw * smoothstep(13.0, 6.0, z) * o1;
    DP d = dDot(vec3(p, 0.0), vec2((0.6 + 0.9 * pow(h4, 6.0)) * (z < 1.3 ? 1.6 : 1.0)), 1.0, vec3(0.86, 0.87, 0.92) * br * 0.95);
    d.a = 0.0; return d;
  }
  // 円盤: 2本の腕を持つ渦の銀河(上と下)。内側ほど速く回る
  bool top = (idx % 2) == 0;
  float ra = R * (0.03 + 0.97 * pow(dvA2, 0.62)); // 芯ほど濃く
  float om = 0.46 / (0.26 + ra) + 0.07;           // 角速度(内側ほど速い)
  float ph = (top ? 0.0 : 1.3) + uBun.x * 0.8;
  float th = dvTh + tb * om + ph;
  float ta = tb * 0.11 + ph + log(ra / 0.22 + 0.06) * 3.1; // 腕(対数螺旋)の向き。腕そのものは ゆっくり回る
  th -= 0.25 * sin(2.0 * (th - ta)) * smoothstep(0.1, 0.5, ra);  // 腕の所で、粒が寄り集まる(密度の波)
  float am = pow(0.5 + 0.5 * cos(2.0 * (th - ta)), 5.0) * smoothstep(0.08, 0.45, ra);
  float dth = om * 0.15 + 0.004;
  float yy = top ? 1.0 : -1.0, kx = max(1.0, uView.x / uView.y / 0.462); // 横長の画面では、渦を横に伸ばして左右の辺まで届かせる
  float th2 = (hsh(uint(gI) * 29U + 7U) - 0.5) * (0.03 + 0.16 * exp(-ra / 0.3)); // 芯は ふくらむ
  vec2 a = dBalQ(vec3(cos(th) * ra * kx, yy + th2, D + sin(th) * ra), o1), b = dBalQ(vec3(cos(th - dth) * ra * kx, yy + th2, D + sin(th - dth) * ra), o2);
  float trc = dTrace(a, 60.0);
  float core = exp(-ra / 0.2);
  float rw = tag * 1.25;
  float fl = pulse * (4.0 * exp(-(ra - rw) * (ra - rw) / 0.05) + 2.5 * core * exp(-tag * 2.2)); // 押すと、芯から光の輪が広がる(2026-11-29: 光の柱に呑まれて見えなかった → 強く・太く)
  float br = ((0.02 + 0.03 * dvA1) + am * (0.085 + 0.06 * dvA1) + core * 0.1) * clamp(pow(D / (D + sin(th) * ra), 1.3), 0.3, 1.0); // 遠い側は粒が重なって白い帯になるので、遠いほど暗く
  return dSeg(vec3(a, 0.0), vec3(b, 0.0), (0.3 + 0.2 * dvA1 + 0.15 * am) * o1 * o2, vec3(br * (1.0 + 2.5 * trc + fl)), 0.0);
}
// ---- 銀河(線の版 2026-11-30。本人「4次元以降がただ歪むだけ」「粒子の表現が多い」。採点: 半透明の灰色の重なり・左右対称・指は回るだけ)
// 粒の もや をやめ、線だけで描く。円盤 = 入れ子の楕円の輪 48本(1本は 426 の粒が つながった1本の線)。輪は 外へ行くほど 向きが少しずつ回っていて、
// 輪が寄り合う所が 渦の腕になる(銀河の腕の成り立ちの図: 楕円軌道の向きが ずれて 密度の波ができる)。腕は 粒の濃さではなく、線の込み方で読める。
// 輪には 切れ目があり、つながって 円盤を横切る黒い筋になる。内側の輪ほど速く流れ、筋が巻き込まれていく(差動回転)。巻きは 場面のあいだ きつくなり続ける(ゆるい棒 → きつい渦)。
// 線の束は 96本の はっきりした線(以前は 2万本の淡い線の重なり = 灰色の もや。重さの大半も これだった)。星は そのまま。
// 構図: 全体を 画面の中で傾け(uGalV.x)、上下の対称と 真ん中の縦の軸を崩す。
// 指・マウス = 重い物: 輪の中心が 外の輪ほど 指のほうへ引かれ(円盤が片寄り、腕が ほどけて 指の側に巻き直る)、巻きが きつくなり、輪が細長くなる。視点は回さない。
// タップ: 芯から 輪を1本ずつ太らせる波が 外へ走る。横に払う つまみ(束のねじれ)は そのまま。
vec2 dGalQ(vec3 P, out float ok){
  vec3 q = P - vec3(0.0, 0.0, 1.9);
  float cy = cos(dvBalYaw), sy = sin(dvBalYaw), cp = cos(dvBalPit), sp = sin(dvBalPit);
  q = vec3(cy * q.x + sy * q.z, q.y, -sy * q.x + cy * q.z);
  q = vec3(q.x, cp * q.y - sp * q.z, sp * q.y + cp * q.z);
  q.z += 1.9;
  ok = step(0.12, q.z);
  vec2 s = vec2(q.x, -q.y) * uGalV.y / max(q.z, 0.12);
  float cr = cos(uGalV.x), sr = sin(uGalV.x);
  return uView * 0.5 + uGalV.zw + vec2(cr * s.x - sr * s.y, sr * s.x + cr * s.y);
}
DP dGalaxy(float t){
  float tb = max(t - 52.0, 0.0);
  int role = gI % 4, idx = gI / 4;
  const float D = 1.9, R = 1.65;
  float o1, o2;
  dvBalYaw = 0.2 * sin(tb * 0.13);
  dvBalPit = 0.09 * sin(tb * 0.09 + 1.0);
  vec2 tapS; float tag = dTapAge(tapS);
  float pulse = tag < 7.0 ? exp(-tag * 0.65) : 0.0;
  float Sc = uGalV.y;
  DP hid = dDot(vec3(-4000.0, -4000.0, 0.0), vec2(0.0), 1.0, vec3(0.0)); hid.a = 0.0;
  if (role == 0) { // 線の束: 96本(円と、k 倍に写した円の点を結ぶ)
    if (idx >= 96) return hid;
    float kk = 1.0 + 4.0 * (0.5 - 0.5 * cos(tb * 0.42));
    float sc = mix(cos(tb * 0.31) * 1.1, uBun.y, uBun.w);
    float h = mix(0.35 + 0.45 * sin(tb * 0.23 + 0.8), uBun.z, uBun.w);
    float m0 = floor(kk), fm = smoothstep(0.0, 1.0, fract(kk));
    float th = 6.2831853 * (float(idx) + 0.5) / 96.0, dl = tb * 0.35 + uBun.x, rho = 0.55;
    vec2 bq = mix(vec2(cos(m0 * th + dl), sin(m0 * th + dl)), vec2(cos((m0 + 1.0) * th + dl), sin((m0 + 1.0) * th + dl)), fm) * sc * rho;
    vec2 a = dGalQ(vec3(cos(th) * rho, -h * 1.25, D + sin(th) * rho), o1), b = dGalQ(vec3(bq.x, h * 1.25, D + bq.y), o2);
    float trc = max(dTrace(a, 44.0), max(dTrace(b, 44.0), dTrace((a + b) * 0.5, 44.0)));
    float pz = pulse * pow(0.5 + 0.5 * cos(th - tag * 4.6), 18.0);
    return dSeg(vec3(a, 0.0), vec3(b, 0.0), 0.36 * (1.0 + 0.6 * trc + 0.9 * pz) * o1 * o2, vec3(0.9, 0.89, 0.87) * 0.62 * (1.0 + 0.6 * trc + 0.6 * pz), 0.0);
  }
  if (role == 1 && idx < 900) { // 軸と、3つの点
    if (idx < 780) {
      if (idx >= 60) return hid; // 軸は 60 の粒で1本の線に
      float s = float(idx) / 60.0;
      vec2 a = dGalQ(vec3(0.0, mix(1.32, -1.32, s), D), o1), b = dGalQ(vec3(0.0, mix(1.32, -1.32, s + 1.0 / 60.0), D), o2);
      return dSeg(vec3(a, 0.0), vec3(b, 0.0), 0.5, vec3(0.6) * (1.0 + 1.0 * pulse * exp(-abs(s - 0.5 - (fract(tag * 0.8) - 0.5)) * 9.0)), 0.0);
    }
    int nd = (idx - 780) / 40;
    if ((idx - 780) % 40 > 0) return hid;
    vec2 p = dGalQ(vec3(0.0, nd == 0 ? 1.0 : nd == 1 ? 0.0 : -1.0, D), o1);
    DP d = dDot(vec3(p, 0.0), vec2((nd == 1 ? 1.6 : 2.6) * (1.0 + 0.8 * pulse)), 1.0, vec3(0.92));
    d.a = 0.0; return d;
  }
  if (role == 1 && idx < 6600) { // 星
    float h1 = hsh(uint(idx) * 7U + 3U), h2 = hsh(uint(idx) * 11U + 5U), h3 = hsh(uint(idx) * 13U + 9U), h4 = hsh(uint(idx) * 17U + 1U);
    float z = h3 < 0.08 ? mix(0.8, 1.3, h3 / 0.08) : mix(2.4, 13.0, pow((h3 - 0.08) / 0.92, 0.8));
    float ext = length(uView) / Sc * z * 0.75;
    vec3 P = vec3((h1 - 0.5) * 2.0 * ext, (h2 - 0.5) * 2.0 * ext, z);
    vec2 p = dGalQ(P, o1);
    float tw = 0.3 + 0.7 * pow(0.5 + 0.5 * sin(uTime * (0.7 + 2.6 * h4) + h1 * 40.0), 3.0);
    float br = mix(0.35, 1.0, h4 * h4) * tw * smoothstep(13.0, 6.0, z) * o1;
    DP d = dDot(vec3(p, 0.0), vec2((0.6 + 0.9 * pow(h4, 6.0)) * (z < 1.3 ? 1.6 : 1.0)), 1.0, vec3(0.86, 0.87, 0.92) * br * 0.95);
    d.a = 0.0; return d;
  }
  if (role == 1) return hid;
  // 円盤: 入れ子の楕円の輪(上 = role 2、下 = role 3)
  bool top = role == 2;
  const int NR = 48; const float CNT = 426.0;
  int j = idx % NR; float sl = float(idx / NR);
  if (sl >= CNT) return hid;
  float u = (float(j) + 0.5) / float(NR);
  float a = R * (0.05 + 1.1 * u);
  vec2 F = (uFing.xy - uView * 0.5 - uGalV.zw) / (0.5 * min(uView.x, uView.y));
  { float cr = cos(uGalV.x), sr = sin(uGalV.x); F = vec2(cr * F.x + sr * F.y, -sr * F.x + cr * F.y); }
  float fl = min(length(F), 1.5), on = uFing.z;
  F *= fl / max(length(F), 1e-4);
  float tw = 1.0 + 0.22 * max(tb - 1.5, 0.0) + on * 1.1 * fl; // 巻きの きつさ(場面のあいだ 増え続ける。指が遠いほど きつく)
  float q = 0.74 - 0.14 * on * min(fl, 1.0);
  float wv = pulse * exp(-(a - tag * 1.25) * (a - tag * 1.25) / 0.02); // タップ: 芯から外へ走る波
  float ph = tw * log(a / 0.25) + tb * 0.16 + (top ? 0.0 : 1.3);
  float E0 = 6.2831853 * sl / CNT, E1 = E0 + 6.2831853 / CNT * 1.06;
  float aa = a * (1.0 + 0.05 * wv);
  vec2 cj = on * 0.62 * pow(u, 1.5) * R * vec2(F.x, top ? F.y : -F.y); // 指のほうへ、外の輪ほど引かれる
  float cph = cos(ph), sph = sin(ph);
  vec2 e0 = vec2(aa * cos(E0), aa * q * sin(E0)), e1 = vec2(aa * cos(E1), aa * q * sin(E1));
  vec2 p0 = vec2(e0.x * cph - e0.y * sph, e0.x * sph + e0.y * cph) + cj, p1 = vec2(e1.x * cph - e1.y * sph, e1.x * sph + e1.y * cph) + cj;
  float yy = top ? 1.0 : -1.0;
  vec2 sa = dGalQ(vec3(p0.x, yy, D + p0.y), o1), sb = dGalQ(vec3(p1.x, yy, D + p1.y), o2);
  float gp = fract(sl / CNT * 2.0 + tb * 0.1 / (0.3 + a) + 0.5 * u);
  float gap = step(0.035, gp); // 輪の切れ目: 輪ごとの切れ目が つながって、円盤を横切る2本の黒い筋になる。内側の輪ほど速く流れるので、筋は 巻き込まれていく(差動回転が見える)
  float zz = D + p0.y;
  float trc = dTrace(sa, 50.0);
  float wd = ((j % 8) == 0 ? 0.8 : 0.46) * clamp(1.6 / max(zz, 0.3), 0.75, 2.0) * (1.0 + 2.2 * wv + 0.6 * trc) * clamp(Sc / 420.0, 1.0, 1.6); // 大きく置く画面(パソコン)では、線も太く(画素比 1 で 線が 1画素に満たず 灰色に沈んだ)
  float dm = clamp(pow(D / max(zz, 0.3), 1.2), 0.3, 1.0); // 奥は線が詰まって白い帯になる。白く飛びすぎないよう、遠いほど少し暗く
  return dSeg(vec3(sa, 0.0), vec3(sb, 0.0), wd * gap * o1 * o2, vec3(0.93, 0.92, 0.9) * dm * (1.0 + 0.5 * trc), 0.0);
}
DP dGal(float t){ if (uGalOld > 0.5) return dBalance(t); return dGalaxy(t); }
// ---- 4次元の先: クライン群の極限集合(Indra's Pearls の「おばあちゃんのレシピ」で作る2つの生成元 a, b と、その逆 A, B)
// 粒の1つ1つが、自分だけの でたらめな語(a b A b B …)を持ち、それを順に当てていくと、極限集合の上に落ちる。
// 生成元(= 形)がなめらかに変わると、同じ語の粒は、なめらかに動く(形が溶けるように変わる)。
vec2 cmul(vec2 a, vec2 b){ return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }
vec2 cdiv(vec2 a, vec2 b){ float d = dot(b, b) + 1e-12; return vec2(a.x * b.x + a.y * b.y, a.y * b.x - a.x * b.y) / d; }
vec2 kMob(int g, vec2 z){ vec4 r0 = uKm[g * 2], r1 = uKm[g * 2 + 1]; return cdiv(cmul(r0.xy, z) + r0.zw, cmul(r1.xy, z) + r1.zw); }
vec2 kPoint(){
  uint h = uint(gI) * 2654435761U + 7U;
  int prev = int((h >> 8) % 4U);
  vec2 z = vec2(0.0);
  for (int k = 0; k < 24; k++) {
    h = h * 1664525U + 1013904223U;
    int nx = (prev + 3 + int((h >> 16) % 3U)) % 4; // 直前の逆は選ばない
    z = kMob(nx, z); prev = nx;
    if (dot(z, z) > 1e8) z = normalize(z) * 1e4;
  }
  // 吸い込む不動点のまわりにも粒を置く(a を何回か当てる)。流れで拡大されても、どの大きさにも粒がある
  h = h * 1664525U + 1013904223U;
  int na = int((h >> 12) % 9U);
  for (int k = 0; k < 8; k++) if (k < na) z = kMob(0, z);
  return z;
}
// 終わらない流れ: 生成元 a の2つの不動点 p, q を 0 と ∞ に送る座標 w = (z − p)/(z − q) では、a は w → λw(拡大と回転)。
// その λ を少しずつ(位相 s)かけると、極限集合は自分自身へ流れ込み、s が 1 で ぴったり元の形に戻る。
vec2 kFlow(vec2 z, float s){
  vec2 p = uKf.xy, q = uKf.zw;
  vec2 w = cdiv(z - p, z - q);
  float lr = -s * uKl.x, la = -s * uKl.y;
  w = cmul(w, exp(lr) * vec2(cos(la), sin(la)));
  return cdiv(p - cmul(q, w), vec2(1.0, 0.0) - w);
}
vec3 kSphere(vec2 z){ vec2 Z = z / 1.6; float n2 = dot(Z, Z); return vec3(2.0 * Z.x, 2.0 * Z.y, n2 - 1.0) / (n2 + 1.0); }
DP dKPlane(float t){
  vec2 c = uView * 0.5;
  vec2 z = kPoint();
  float Sk = min(uView.x, uView.y) * 0.3;
  vec2 p = c + vec2(z.x, -z.y) * Sk;
  // 指の所が、虫めがねのように ふくらむ(無限の入れ子を、触った所だけ大きく見せる)。離すと しぼむ
  vec2 fq = p - uFing.xy;
  float lens = uFing.z * exp(-dot(fq, fq) / (2.0 * 150.0 * 150.0));
  p = uFing.xy + fq * (1.0 + 1.6 * lens);
  float trc = max(dTrace(dScr(vec3(p, 0.0)), 70.0), lens); // 虫めがねの中も、明るく大きく
  DP d = dDot(vec3(p, 0.0), vec2(0.9 * (1.0 + 1.4 * trc)), 1.0, vec3(0.92, 0.94, 1.0) * 0.08 * (1.0 + 3.5 * trc));
  d.a = 0.0;
  return d;
}
DP dKSphereOld(float t){ // (使っていない: 画面の中央に浮かぶ小さな球だった版)
  vec2 c = uView * 0.5;
  vec2 z = kFlow(kPoint(), uKl.z);
  vec3 P = kSphere(z);
  float rx = 0.5 + uRot4.y * 0.6, ry = uRot4.x * 0.5;
  P = vec3(P.x, P.y * cos(rx) - P.z * sin(rx), P.y * sin(rx) + P.z * cos(rx));
  P = vec3(P.x * cos(ry) + P.z * sin(ry), P.y, -P.x * sin(ry) + P.z * cos(ry));
  float Ss = min(uView.x, uView.y) * 0.42;
  // 88秒から、吸い込まれる方へ飛び込む
  float dv = dsm(88.0, 91.0, t), zd = mix(1.0, 7.0, dv * dv);
  float front = 0.5 + 0.5 * P.z;
  vec3 col = mix(vec3(0.55, 0.65, 1.0) * 0.05, vec3(1.0, 0.96, 0.9) * 0.16, front) * mix(1.0, 0.6, dv);
  vec3 Pk = vec3(c + P.xy * Ss * zd, clamp(P.z * Ss * zd + dv * 600.0, -1400.0, 1100.0));
  float trc = dTrace(dScr(Pk), 60.0);
  DP d = dDot(Pk, vec2(mix(0.8, 1.2, front) * (1.0 + 1.0 * trc)), 1.0, col * (1.0 + 2.2 * trc));
  d.a = 0.0;
  return d;
}
// 球(84〜99秒。参照 REF 3 の点の膜): 画面より大きな球の、手前の半球だけ。縁(ふち)が画面を斜めに横切り、上は闇。
// 球の面には一様な点(面の明暗は点の密度で: 縁ほど点が重なって明るい)。その上を、クライン群の極限集合の点が、吸い込む点へ流れつづける。
// 2026-11-28 本人「点々感ちょっと微妙」「回るだけは弱い」「無限の図形なら、無限に近づくような表現」:
// 球の面も、極限集合も、点ではなく「流れの向きの短い画」で描く。流れ(ロクソドローム)は、吸い込む点へ渦を巻いて入っていく。
// 面の粒は、それぞれ一生(2秒)のあいだ流れに乗って進み、生まれ直す(面が渦の流れそのものになる)。球は自転しない(なぞると回る)。
// 場面のあいだ、吸い込む点へ向かって寄りつづける(終わりに近いほど速く)。
// ---- 4次元の先: クライン群の極限集合へ、終わりなく潜る(2026-11-29 本人「このシーン、レイヤーなだけで、あんまり無限とか4次元になってないのでは」)
// 球の面の流線(層)をやめ、極限集合だけを丸い点で描く。生成元 a の2つの不動点 p(吸い込む)と q を 0 と ∞ に送る座標 w = (z − p)/(z − q) では、
// a は w → λw(縮めて回す)で、極限集合は λ 倍しても元と同じ。だから画面を 1/λ 倍ずつ拡大して回しつづけると、同じ形が渦を巻きながら内から湧きつづける(つなぎ目なし)。
// 粒は自分の語の点 w を λ の整数乗で写して、生まれた時に決めた半径に置く(生まれ直すまで同じ点。画面が拡大するので、渦に沿って外へ流れる)。
// 生まれ直しは、時間ではなく潜った深さで数える(止めれば止まり、逆に払えば逆に流れる)
DP dKDive(float t){
  vec2 C = uView * 0.5;
  float Rm = length(uView) * 0.5, R0 = min(uView.x, uView.y) * 0.32;
  vec2 zk = kPoint(), w = cdiv(zk - uKf.xy, zk - uKf.zw);
  float Lr = max(-uKl.x, 0.02), La = -uKl.y; // 1/λ = e^{Lr + i La}(1つ潜ると、この倍率と回転)
  float S = uKl.z;
  float mL = 1.15, hz = hsh(uint(gI) * 17U + 3U);
  float cyc = S * mL + hz, k = floor(cyc), a = fract(cyc);
#ifdef MB4
  if (gMbK > 0.0) { k = floor((uKl.z - gMbK * uMqR.w) * mL + hz); a = cyc - k; } // 網と同じ: 少し前の形は いまの一生のまま求める
#endif
  float Sb = (k - hz) / mL;
  float rt = Rm * pow(max(hsh(uint(gI) * 7U + uint(k + 4096.0) * 131U), 1e-3), 0.7); // 生まれた時の、画面の上の半径
  float lw = log(max(length(w), 1e-30));
  float n = ceil((lw + Lr * Sb + log(R0 / rt)) / Lr); // w · λ^n が、生まれた時に半径 rt(より少し内)に来る n
  float e = S - n, lrad = lw + Lr * e, ang = atan(w.y, w.x) + La * e + uRot4.x * 0.35;
  float r = exp(lrad) * R0;
  vec2 P = C + r * vec2(cos(ang), -sin(ang));
  float fade = smoothstep(0.0, 0.14, a) * (1.0 - smoothstep(0.86, 1.0, a));
  bool off = r > Rm + 30.0 || r < 0.3;
  float trc = dTrace(dScr(vec3(P, 0.0)), 70.0);
  float dep = smoothstep(0.0, 0.3 * Rm, r); // 中心ほど深い(小さく、暗く)
  vec3 col = mix(vec3(0.62, 0.7, 1.0), vec3(1.0, 0.95, 0.86), dep) * (0.2 + 0.3 * dep) * (1.0 + 1.6 * trc) * dsm(76.0, 76.35, t); // 重なって白い塊にならないよう暗めに(形の中の穴が見えるように)。2026-11-29: 立ち上がりを 1.2 → 0.35秒(84秒が真っ黒、との監査)
  float ds = mix(0.45, 0.9, dep) * fade * (off ? 0.0 : 1.0);
  DP d = dDot(vec3(P, 0.0), vec2(ds), 1.0, col);
  d.a = 0.0;
  return d;
}
DP dKSphere(float t){
  if (uKOld > 1.5) { // 2026-11-30 模様の版(KP_FS が画素ごとに描く)。粒は描かない。線へ戻る時(99秒〜)だけ、線の上の自分の場所で ふくらむ(飛ばない)
    if (t < 90.9) { DP z0 = dDot(vec3(-4000.0, -4000.0, 0.0), vec2(0.0), 1.0, vec3(0.0)); z0.a = 0.0; return z0; }
    DP ln = dLine(); ln.hs = vec2(0.0); ln.col = vec3(0.0); ln.a = 0.0; return ln;
  }
  if (uKOld < 0.5) return dKDive(t);
  float Rs = max(uView.x, uView.y) * 0.75;
  vec2 C = uView * vec2(0.95, 1.0); // 球の中心は右下の外。縁が、左から右上へ画面を斜めに横切る
  bool surf = dvA1 < 0.5;
  vec2 z; float fade = 1.0;
  if (surf) { // 面の粒: 球の上に一様に生まれ、流れに乗って吸い込む点へ進む
    float life = 2.0, cyc = uTime / life + hsh(uint(gI) * 17U + 3U), k = floor(cyc), a = fract(cyc);
    float y = 1.0 - 2.0 * hsh(uint(gI) * 7U + uint(k) * 101U), rr = sqrt(max(1.0 - y * y, 0.0)), ph = 6.2831853 * hsh(uint(gI) * 11U + uint(k) * 59U);
    vec3 S = vec3(rr * cos(ph), rr * sin(ph), y);
    z = 1.6 * S.xy / max(1.0 - S.z, 1e-3);
    z = kFlow(z, a * 0.35);
    fade = smoothstep(0.0, 0.15, a) * (1.0 - smoothstep(0.8, 1.0, a));
  } else z = kFlow(kPoint(), uKl.z);
  vec3 P = kSphere(z), P1 = kSphere(kFlow(z, 0.025)); // 流れの向きに、少し先の点
  // 向き: 吸い込む点(生成元 a の不動点)が、見えている面の左上に来るように回す。なぞると、吸い込む点を軸に回る(ひとりでには回らない)
  vec3 Ps = kSphere(uKf.xy), T = normalize(vec3(-0.42, 0.48, 0.77));
  vec3 ax = cross(Ps, T); float sa = length(ax), ca = dot(Ps, T);
  if (sa > 1e-4) { ax /= sa; P = P * ca + cross(ax, P) * sa + ax * dot(ax, P) * (1.0 - ca); P1 = P1 * ca + cross(ax, P1) * sa + ax * dot(ax, P1) * (1.0 - ca); }
  float sp = uRot4.x * 0.35;
  P = P * cos(sp) + cross(T, P) * sin(sp) + T * dot(T, P) * (1.0 - cos(sp));
  P1 = P1 * cos(sp) + cross(T, P1) * sin(sp) + T * dot(T, P1) * (1.0 - cos(sp));
  float zd = exp(0.12 * max(t - 79.0, 0.0) + 0.25 * dsm(88.0, 91.0, t)); // 吸い込む点へ、寄りつづける
  vec2 sk = C + T.xy * vec2(1.0, -1.0) * Rs;
  vec2 xy = sk + (C + vec2(P.x, -P.y) * Rs - sk) * zd, xy1 = sk + (C + vec2(P1.x, -P1.y) * Rs - sk) * zd;
  vec3 Pk = vec3(xy, P.z * Rs * 0.5), Pk1 = vec3(xy1, P1.z * Rs * 0.5);
  float front = P.z;
  float vis = smoothstep(-0.05, 0.1, front) * fade; // 奥の半球は見せない
  float trc = dTrace(dScr(Pk), 70.0);
  float lit = max(dot(P, normalize(vec3(-0.5, 0.55, 0.67))), 0.0);
  vec2 dv = Pk1.xy - Pk.xy; float L = length(dv);
  vec2 dir = L > 1e-4 ? dv / L : vec2(1.0, 0.0);
  float hl = surf ? clamp(L * 2.2, 1.0, 15.0) : clamp(L * 0.5, 0.6, 3.5); // 面は長めの流線(点々に見えないよう)
  vec3 col; float wd;
  if (surf) { col = vec3(0.93, 0.89, 0.8) * (0.14 + 0.75 * lit * lit) * vis * (1.0 + 0.8 * trc); wd = 0.5 + 0.35 * lit; }
  else { col = mix(vec3(0.7, 0.76, 1.0) * 0.3, vec3(1.0, 0.95, 0.86) * 0.6, max(front, 0.0)) * 0.55 * vis * (1.0 + 1.2 * trc) * mix(0.3, 1.0, dsm(77.6, 79.2, t)); wd = mix(0.45, 0.7, max(front, 0.0)); } // 重なって白い塊に飽和しないよう、明るさを抑えた
  DP d = dSeg(vec3(Pk.xy - dir * hl, Pk.z), vec3(Pk.xy + dir * hl, Pk.z), wd * step(0.01, vis), col, 0.0);
  return d;
}
// ---- 4次元の先(2): アポロニウスの網を、円の輪で描く(72〜87秒。REF 12 の強さ: 画面から はみ出す巨大な弧、太い帯から細い線、粒の4段階)。
// 2本の平行線の間に、互いに接する円を詰めた並び(周期 2)を、w → 1/w で写すと、アポロニウスの網になる。並びを縦に ずらすと、網の円が、2つの大きな円の接点へ流れ込みつづける(終わらない)。
// 輪の太さは、半径に比例(大きな円ほど太い帯。小さな円は細い線、さらに小さな円は粒)。輪の一覧は毎コマ JS が作り、粒は自分の番号で、どの輪の、どの小片かを引く。
vec4 gkT(int j){ return texelFetch(uGask, ivec2(j % 1024, j / 1024), 0); }
float gkRank = 0.0; // この粒の輪の大きさの順(0 = いちばん大きい輪 … 1 = 粒)
// ---- 無限へ潜る網(2026-11-28 本人「無限の図形なら、無限に近づくような表現が必要」「最小単位が単純な円や四角なのは良くない」)。
// アポロニウスの網(帯 |Re w| ≤ 1 に並べた形)を、自分自身へ写す変換 h(双対の円 (1, 1) と (−1, 5) での反転の合成。倍率 λ ≈ 322)の
// 不動点 p へ、終わりなく寄りつづける。ζ = (w − p)/(w − q) では h は ζ → λζ(ただの拡大)なので、λ 倍まで寄ると絵はぴったり元に戻る(つなぎ目なし)。
// 粒は、画面の上の自分の場所から、その場所を含む円(穴)の縁へ移り、縁に沿った短い弧の画になる(点にしない)。大きな円ほど、縁の内側に太い帯を、同心の画で刷る。
// 自分の場所は、寄る速さと同じ速さで外へ流れる(= 網の上の同じ所に留まる)。2.4秒ごとに生まれ直す。
const vec2 GKP = vec2(-0.894427191, 4.788854382), GKQ = vec2(0.894427191, 1.211145618);
const float GKLN = 5.774542;
vec2 gcm(vec2 a, vec2 b){ return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }
vec2 gcd(vec2 a, vec2 b){ return vec2(a.x * b.x + a.y * b.y, a.y * b.x - a.x * b.y) / max(dot(b, b), 1e-30); }
vec2 gcj(vec2 a){ return vec2(a.x, -a.y); }
void gkPush(vec2 na, vec2 nb, vec2 nc, vec2 nd, bool e, inout vec4 M0, inout vec4 M1, inout bool f){ // いまの写像を、N で後ろから包む
  vec2 a = M0.xy, b = M0.zw, c = M1.xy, d = M1.zw;
  if (e) { a = gcj(a); b = gcj(b); c = gcj(c); d = gcj(d); }
  M0 = vec4(gcm(na, a) + gcm(nb, c), gcm(na, b) + gcm(nb, d));
  M1 = vec4(gcm(nc, a) + gcm(nd, c), gcm(nc, b) + gcm(nd, d));
  f = f != e;
}
vec2 gkInv(vec4 M0, vec4 M1, bool f, vec2 u){ vec2 z = gcd(gcm(M1.zw, u) - M0.zw, M0.xy - gcm(M1.xy, u)); return f ? gcj(z) : z; }
vec2 gkScr(vec2 w, float Z, vec2 ro){ vec2 zt = gcm(gcd(w - GKP, w - GKQ), ro) * Z; return uView * 0.5 + vec2(zt.x, -zt.y); }
vec2 gkW(vec2 s, float Z, vec2 ro){ vec2 zt = gcd(vec2(s.x - uView.x * 0.5, uView.y * 0.5 - s.y) / Z, ro); return gcd(GKP - gcm(zt, GKQ), vec2(1.0, 0.0) - zt); }
// 1つの場所を折りたたみ、その場所を含む穴の縁(画面の上の点・縁の向き・円の大きさ・内への尺度)を返す
// 2026-11-30(本人「4次元以降がただ歪むだけ」): 指の跡で輪が曲がるのをやめ、**指の下の円(穴)が割れる**。
// 穴に行き着いた時、指(またはタップした所)が同じ穴の中にあれば、穴の縁で もう一度 鏡に写して(円なら反転、直線なら折り返し)折りたたみを続ける。
// 穴の中に、網の写しが生まれる(空いていた白い円の中に、次の段の円が詰まる)。置いたままにすると、指の下の 写しの中の穴が さらに割れる(3段まで)。
// 粒の 7割が 中の円へ移り、3割は もとの縁に残る(もとの円も見える)。段の数は なめらかに増え、粒ごとに ずれて移る(hA)。
float gkHole(vec2 s, float Z, vec2 ro, float hA, out vec2 nf, out vec2 nrm, out vec2 S0, out vec2 tg, out float Ln, out vec4 M0, out vec4 M1, out bool f){
  vec2 w = gkW(s, Z, ro);
  float lf = max(uGkF.x, 0.0), lt = max(uGkF.y, 0.0), lv = 0.0;
  vec2 wf = gkW(uFing.xy, Z, ro), wt = gkW(uGkF.zw, Z, ro);
  M0 = vec4(1.0, 0.0, 0.0, 0.0); M1 = vec4(0.0, 0.0, 1.0, 0.0); f = false; int kind = 2;
  for (int i = 0; i < 38; i++) { // 折りたたむ(帯の繰り返し・左右と上下の鏡・双対の円の反転)。行き先は、円 |w| = 1 の内(穴)か、帯の外(直線の縁)
    if (abs(w.x) > 1.0) {
      float sg = w.x < 0.0 ? -1.0 : 1.0;
      bool cf = lf - lv > 0.0 && wf.x * sg > 1.0, ct = lt - lv > 0.0 && wt.x * sg > 1.0;
      float hl = fract(hA * (3.7 + 5.3 * lv));
      if ((cf || ct) && hl < 0.7 * clamp(max(cf ? lf : 0.0, ct ? lt : 0.0) - lv, 0.0, 1.0)) { // 割れる: 直線の縁で折り返して、続ける
        w.x = 2.0 * sg - w.x; wf.x = 2.0 * sg - wf.x; wt.x = 2.0 * sg - wt.x;
        gkPush(vec2(-1.0, 0.0), vec2(2.0 * sg, 0.0), vec2(0.0), vec2(1.0, 0.0), true, M0, M1, f);
        if (!cf) lf = 0.0; if (!ct) lt = 0.0; lv += 1.0; continue;
      }
      kind = 1; break;
    }
    float n = floor((w.y + 1.0) * 0.5);
    if (n != 0.0) { w.y -= 2.0 * n; wf.y -= 2.0 * n; wt.y -= 2.0 * n; gkPush(vec2(1.0, 0.0), vec2(0.0, -2.0 * n), vec2(0.0), vec2(1.0, 0.0), false, M0, M1, f); }
    if (w.x < 0.0) { w.x = -w.x; wf.x = -wf.x; wt.x = -wt.x; gkPush(vec2(-1.0, 0.0), vec2(0.0), vec2(0.0), vec2(1.0, 0.0), true, M0, M1, f); }
    if (w.y < 0.0) { w.y = -w.y; wf.y = -wf.y; wt.y = -wt.y; gkPush(vec2(1.0, 0.0), vec2(0.0), vec2(0.0), vec2(1.0, 0.0), true, M0, M1, f); }
    vec2 dv = w - vec2(1.0); float r2 = dot(dv, dv);
    if (r2 < 1.0) {
      w = vec2(1.0) + dv / r2;
      vec2 df = wf - vec2(1.0), dt2 = wt - vec2(1.0); wf = vec2(1.0) + df / max(dot(df, df), 1e-12); wt = vec2(1.0) + dt2 / max(dot(dt2, dt2), 1e-12);
      gkPush(vec2(1.0, 1.0), vec2(-1.0, 0.0), vec2(1.0, 0.0), vec2(-1.0, 1.0), true, M0, M1, f); continue;
    }
    {
      bool cf = lf - lv > 0.0 && dot(wf, wf) < 1.0, ct = lt - lv > 0.0 && dot(wt, wt) < 1.0;
      float hl = fract(hA * (3.7 + 5.3 * lv));
      if ((cf || ct) && hl < 0.7 * clamp(max(cf ? lf : 0.0, ct ? lt : 0.0) - lv, 0.0, 1.0)) { // 割れる: 円の縁で反転して、続ける
        w = w / max(dot(w, w), 1e-12); wf = wf / max(dot(wf, wf), 1e-12); wt = wt / max(dot(wt, wt), 1e-12);
        gkPush(vec2(0.0), vec2(1.0, 0.0), vec2(1.0, 0.0), vec2(0.0), true, M0, M1, f);
        if (!cf) lf = 0.0; if (!ct) lt = 0.0; lv += 1.0; continue;
      }
    }
    kind = 0; break;
  }
  if (kind == 2) { nf = w; nrm = vec2(1.0, 0.0); S0 = s; tg = vec2(1.0, 0.0); Ln = 1.0; return -1.0; }
  float th = atan(w.y, w.x), sg = w.x < 0.0 ? -1.0 : 1.0;
  nf = kind == 0 ? vec2(cos(th), sin(th)) : vec2(sg, w.y);
  nrm = kind == 0 ? -nf : vec2(sg, 0.0); // 穴の内へ向く
  vec2 qa = kind == 0 ? vec2(cos(th - 0.3), sin(th - 0.3)) : nf - vec2(0.0, 0.5), qb = kind == 0 ? vec2(cos(th + 0.3), sin(th + 0.3)) : nf + vec2(0.0, 0.5);
  S0 = gkScr(gkInv(M0, M1, f, nf), Z, ro);
  vec2 Sa = gkScr(gkInv(M0, M1, f, qa), Z, ro), Sb = gkScr(gkInv(M0, M1, f, qb), Z, ro);
  float la = length(Sa - S0), lb = length(Sb - S0), lc = length(Sb - Sa);
  float ar = abs((Sa.x - S0.x) * (Sb.y - S0.y) - (Sa.y - S0.y) * (Sb.x - S0.x));
  tg = Sb - Sa; tg = dot(tg, tg) > 1e-8 ? normalize(tg) : vec2(1.0, 0.0);
  Ln = length(gkScr(gkInv(M0, M1, f, nf + nrm * 0.01), Z, ro) - S0) / 0.01;
  return ar > 1e-6 ? la * lb * lc / (2.0 * ar) : 1e5;
}
DP dGaskDive(float t){
  float Z = min(uView.x, uView.y) / 0.62 * exp(GKLN * uGaskN.z);
  float ang = uView.x > uView.y ? 1.5708 : 0.0; // 28°の傾きは やめた(本人 2026-11-28)。横長の画面では、網の すき間が長い辺に沿うよう 90°
  vec2 ro = vec2(cos(ang), sin(ang));
  // 2026-11-29 本人「拡大する時、急に動きが変わる」: 粒の一生を時間で数え、生まれた所からの広がりを「いまの速さ × 年齢」で出していたので、
  // 速さが変わった瞬間(潜りはじめ・指で払った時)に、全部の粒が網の上で いっせいに ずれた。一生を潜った深さで数え、広がりは潜った分そのもの(網に貼りついて動く)
  float hz = hsh(uint(gI) * 13U + 5U), mG = 2.9;
  float cyc = uGaskN.y * mG + hz, k = floor(cyc), a = fract(cyc);
#ifdef MB4
  // 動きのブラーで 少し前の形を求める時は、粒の一生(段 k)を いまの物に そろえる。一生が替わる時に 粒は別の場所へ生まれ直すので、
  // 替わる前の場所と結ぶと、でたらめな向きの長い残像になっていた(2026-12-06 本人「自己相似のブラーが妙な動き」)
  if (gMbK > 0.0) { k = floor((uGaskN.y - gMbK * uMqG.y) * mG + hz); a = cyc - k; }
#endif
  float grow = exp(GKLN * (uGaskN.y - (k - hz) / mG));
  // 置く場所を選ぶ: 画面に一様に置くと、粒の大半が大きな円(穴)に入って帯ばかり濃くなり、小さな円が欠けた。
  // 生まれた時の円の大きさが大きいほど、別の場所に置き直す(3回まで)。生まれた時で決めるので、一生のあいだ同じ場所に留まる(ちらつかない)
  vec2 nf, nrm, S0, tg; float Ln, Rs = -1.0; vec4 M0, M1; bool f;
  for (int tr = 0; tr < 3; tr++) {
    vec2 sb = (vec2(hsh(uint(gI) * 7U + uint(k) * 131U + uint(tr) * 977U), hsh(uint(gI) * 11U + uint(k) * 197U + uint(tr) * 613U)) * 1.1 - 0.05) * uView;
    vec2 s = uView * 0.5 + (sb - uView * 0.5) * grow;
    Rs = gkHole(s, Z, ro, hsh(uint(gI) * 53U + uint(k) * 3U), nf, nrm, S0, tg, Ln, M0, M1, f);
    float Rb = Rs / grow; // 生まれた時の大きさ
    if (Rs > 0.0 && hsh(uint(gI) * 23U + uint(k) * 31U + uint(tr) * 7U) < min(1.0, 28.0 / max(Rb, 1.0))) break;
  }
#ifdef TY_FORM
  // ---- 字(?type=mix)の試し。**既定では出さない(TYP.gkOn = 0。網は字なし)**。2026-11-30 に 2通り作って見た: 網の すき間に 細い かなが 数個 置かれるだけで、
  // J04 の「触れ合うまで詰めた字の塊」にならず(中くらいの穴が 画面に 7つほどしか無い)、円を字に置き換えただけに見えた。画面より大きい穴の字は 点の雲になった。確認用に window.__morph.typ.gkOn = 1。
  // 穴1つに1字。円の縁へ行っていた粒が、その穴の字の字画へ行く(J04: 大きさの違う明朝の字を、傾けて、触れ合うまで詰める)。
  // 円の詰め合わせが、そのまま字の詰め合わせになる(字のための粒は足していない)。どの字かは 穴の大きさの段で決まる: 大きい穴ほど 文の前の字。
  // 段は「大きさ ÷ 潜った深さ」で数えるので、潜っても 穴の字は替わらず、文の先の字が 奥から育ってくる。13px より小さい穴は円のまま。画面より大きい穴は、細い円弧と、画面を横切る巨大な細い字画
  if (uTyGk.x > 0.5 && Rs > 13.0 && Rs < 5.0 * max(uView.x, uView.y)) {
    vec2 Sin = gkScr(gkInv(M0, M1, f, nf + nrm * 0.01), Z, ro);
    vec2 Cs = S0 + normalize(Sin - S0 + 1e-6) * Rs; // 穴の中心(画面)
    float tier = floor(uTyGk.z * (log(Rs / 100.0) / GKLN - uGaskN.y));
    int ci = int(mod(-tier, uTyGk.y));
    bool giant = Rs > 0.55 * min(uView.x, uView.y);
    vec2 fq = Cs - uFing.xy;
    float fk = uFing.z * exp(-dot(fq, fq) / (2.0 * 140.0 * 140.0)); // 指の近くの穴は、字が縁へ ほどけて 円に戻る
    if (hsh(uint(gI) * 37U + uint(k) * 3U) > max(giant ? uTyGk2.y : uTyGk.w, fk)) {
      vec3 g = tyPt(int(uTyI.y) + ci * ${2048} + int(hsh(uint(gI) * 41U + uint(k) * 5U) * ${2048}.0));
      float em = uTyGk2.x * Rs;
      vec2 gp = g.xy + (vec2(hsh(uint(gI) * 43U + uint(k) * 11U), hsh(uint(gI) * 47U + uint(k) * 13U)) - 0.5) * min(0.007, 1.2 / em); // 少し散らす(大きい字の字画が 点の格子にならない)
      float an = uTyGk2.z + (mod(tier, 3.0) - 1.0) * uTyGk2.w, co = cos(an), si = sin(an);
      vec2 Pt = Cs + em * vec2(co * gp.x - si * gp.y, si * gp.x + co * gp.y);
      float fadeT = smoothstep(0.0, 0.12, a) * (1.0 - smoothstep(0.85, 1.0, a));
      gkRank = clamp(1.0 - log(max(Rs, 1.0)) / log(500.0), 0.0, 1.0);
      bool offT = Pt.x < -20.0 || Pt.y < -20.0 || Pt.x > uView.x + 20.0 || Pt.y > uView.y + 20.0;
      return dDot(vec3(offT ? uView * 0.5 : Pt, 0.0), vec2(offT ? 0.0 : clamp(0.62 + Rs * 0.006, 0.62, 1.2) * fadeT), 1.0, D_PAPER);
    }
  }
#endif
  float band = min(0.03 * Rs, 0.022 * min(uView.x, uView.y)) * step(2.5, Rs);
  float u = pow(hsh(uint(gI) * 29U + uint(k) * 7U), 2.4); // 縁ほど濃く(点の輪が立つように、縁へ寄せた)
  vec2 P = gkScr(gkInv(M0, M1, f, nf + nrm * (band * u / max(Ln, 1e-3))), Z, ro);
  float fade = smoothstep(0.0, 0.12, a) * (1.0 - smoothstep(0.85, 1.0, a));
  gkRank = clamp(1.0 - log(max(Rs, 1.0)) / log(500.0), 0.0, 1.0);
  bool off = Rs < 1.5 || P.x < -40.0 || P.y < -40.0 || P.x > uView.x + 40.0 || P.y > uView.y + 40.0; // 画素より小さな円(縁が点の塵になる)は出さない
  if (off) { DP d = dDot(vec3(uView * 0.5, 0.0), vec2(0.0), 0.0, D_PAPER); return d; }
  // 2026-11-29 本人「自己相似のシーンの最小単位が長方形っぽいのやめたい、効いてない。別に粒子でもいい」: 縁に沿う短い線分をやめ、丸い粒にした。
  // 大きな円ほど粒も少し大きく(近くにある)、小さな円は細かい粒(遠く・奥へ続く)
  float ds = clamp(0.5 + Rs * 0.004, 0.5, 1.25) * fade;
  return dDot(vec3(P, 0.0), vec2(ds), 1.0, D_PAPER);
}
DP dGask(float t){
  if (uGaskN.x < -0.5) return dGaskDive(t); // 無限へ潜る網(?gask=old で以前の網)
  int nr = int(uGaskN.x), tot = int(uGaskN.y);
  if (nr < 1 || tot < 1) { DP d = dDot(vec3(uView * 0.5, 0.0), vec2(0.0), 1.0, D_PAPER); return d; }
  int k = gI % tot;
  gkRank = float(k) / float(tot);
  int lo = 0, hi = nr - 1;
  for (int it = 0; it < 16; it++) { if (lo >= hi) break; int mid = (lo + hi + 1) / 2; if (int(gkT(mid * 2 + 1).z + 0.5) <= k) lo = mid; else hi = mid - 1; }
  vec4 A = gkT(lo * 2), B = gkT(lo * 2 + 1);
  vec2 c = A.xy; float r = A.z, hw = abs(A.w);
  vec3 col = A.w < 0.0 ? vec3(0.34) : D_PAPER; // 刷りの反転(白い紙)の前の色: 白 = 墨。負の太さ = 奥の灰色の網
  float z = A.w < 0.0 ? -60.0 : 0.0;
  // 2026-11-28: 角丸の小片(カプセル)をやめ、点で描く(本人「角丸長方形の単位が微妙。粒子とか」)。
  // 縁の点を密に並べて円の形を立て、帯の中は面積に比例して点を散らす(点描・銅版画の網目)。
  float sg = float(k) - B.z;
  float eN = floor(B.w / 10000.0 + 1e-3);
  vec2 p; float ds = 0.72;
  if (B.y == 0.0) { p = c; ds = max(hw, 0.6); }
  else {
    float u1 = hsh(uint(gI) * 3U + 1U), u2 = hsh(uint(gI) * 5U + 2U);
    bool thick = hw > 1.2;
    float ang, rad;
    if (sg < eN) {
      float side = thick ? mod(sg, 2.0) : 0.0;
      float idx = thick ? floor(sg * 0.5) : sg;
      float nE = thick ? ceil(eN * 0.5) : eN;
      ang = B.x + B.y * (idx + 0.5 + (u1 - 0.5) * 0.5) / nE;
      rad = (thick ? (side < 0.5 ? r - hw + 0.4 : r + hw - 0.4) : r) + (u2 - 0.5) * 0.5;
    } else {
      ang = B.x + B.y * u1;
      float ri = max(r - hw, 0.0), ro = r + hw;
      float ub = 0.5 + 0.5 * sign(u2 - 0.5) * pow(abs(2.0 * u2 - 1.0), 0.55); // 帯の縁ほど点を多く(管のような陰影)
      rad = sqrt(mix(ri * ri, ro * ro, ub));
    }
    p = c + rad * vec2(cos(ang), sin(ang));
  }
  // 指の所は、虫めがねのように ふくらむ(無限の入れ子を、触った所だけ大きく見せる)
  vec2 f0 = p - uFing.xy;
  p = uFing.xy + f0 * (1.0 + 1.6 * uFing.z * exp(-dot(f0, f0) / (2.0 * 150.0 * 150.0)));
  float trc = dTrace(p, 60.0);
  DP d = dDot(vec3(p, z), vec2(ds * (1.0 + 0.8 * trc)), 1.0, col);
  return d;
}
// ---- 機材の立体: 粒が床から順に組み上がる。指でなぞると回る。39.5秒から、4次元の向き(xw 面)へ半回転して、鏡の形で戻ってくる。
// 立体の面の点は、帯の面と同じ数だけ用意されている。紙の升目に使っている面の分も含めて、粒に割り当て直す(上の端が欠けないように)。
// 機材の場面(2026-11-28 本人「3Dオブジェクトの場面が上手く使えてない。集めた3D同士をモーフィングしつつ、もっと効果的な使い方や操作方法を」):
// 機材は 稜線(輪郭の線)で描く(面の点だけでは、細かい機材が塊に見えた)。粒の多くは 稜線の小片を受け持ち、A の稜線から B の稜線へ、
// 上の段から順に、渦を巻いて ほどけ、組み直る。残りの粒は面の点(うすく。入れ替わる間は消える)。
// なぞる = 回す(惰性で回り続ける)/ タップ = 次の機材へ / 長押し = 分解図(高さの層に分かれて、ねじれながら開く。離すと組み戻る)
vec3 dObjT(vec3 p, float hn, float th4, out float pr){
  float ex = uObjM.y;
  float L = floor(clamp(hn, 0.0, 0.999) * 7.0) - 3.0; // 分解図: 7つの層
  float tw = L * 0.16 * ex;
  p = vec3(p.x * cos(tw) + p.z * sin(tw), p.y + L * 0.14 * ex, -p.x * sin(tw) + p.z * cos(tw));
  p.xz *= 1.0 + 0.08 * ex * abs(L);
  float ya = uObjM.z, pi = uObjM.w;
  p = vec3(p.x * cos(ya) + p.z * sin(ya), p.y, -p.x * sin(ya) + p.z * cos(ya));
  p = vec3(p.x, p.y * cos(pi) - p.z * sin(pi), p.y * sin(pi) + p.z * cos(pi));
  // 4次元の半回転: (x, w) の面で回す。w は はじめ 0。投影は 4次元の遠近(視点を w = 2.6 に置く)
  float cx = cos(th4), sx = sin(th4);
  float w4 = p.x * sx; p.x = p.x * cx;
  pr = 2.6 / (2.6 - w4);
  return p;
}
vec3 dObjR(vec3 n, float hn){ // 向き(法線)は、回すだけ(分解の ずらしは掛けない)
  float tw = (floor(clamp(hn, 0.0, 0.999) * 7.0) - 3.0) * 0.16 * uObjM.y, ya = uObjM.z, pi = uObjM.w;
  n = vec3(n.x * cos(tw) + n.z * sin(tw), n.y, -n.x * sin(tw) + n.z * cos(tw));
  n = vec3(n.x * cos(ya) + n.z * sin(ya), n.y, -n.x * sin(ya) + n.z * cos(ya));
  return vec3(n.x, n.y * cos(pi) - n.z * sin(pi), n.y * sin(pi) + n.z * cos(pi));
}
vec3 dObjS(vec3 p, float pr, float sc){ // 立体の単位 → 画面。機材は床から離し、機材を見るための別の目で、画面の真ん中に読める大きさで置く(以前は床の上で、上から見下ろして大きすぎ、何か分からなかった)
  float k = 6.0 / (6.0 - p.z) * pr;
  return vec3(uView * 0.5 + vec2(p.x, -p.y) * sc * k, p.z * sc);
}
vec3 dObjMv(vec3 a, vec3 b, float e, float hs){ // A の点 → B の点。途中は、縦の軸のまわりに渦を巻き、少し外へふくらむ
  vec3 q = mix(a, b, e);
  float s = sin(3.14159 * e), sw = s * (1.1 + 0.9 * hs) * (hs > 0.5 ? 1.0 : -1.0);
  q = vec3(q.x * cos(sw) + q.z * sin(sw), q.y + s * 0.08, -q.x * sin(sw) + q.z * cos(sw));
  q.xz *= 1.0 + 0.35 * s;
  return q;
}
DP dObjOld(float t, float kt, float th4){
  int NG = ${NU} * NVi - 4096;
  int j = int(float(gI) * float(${NU} * NVi) / float(NG)); int ju = j / NVi, jv = j - ju * NVi;
  vec4 E0 = texelFetch(uObjE0, ivec2(ju, jv), 0), E1 = texelFetch(uObjE1, ivec2(ju, jv), 0), E2 = texelFetch(uObjE2, ivec2(ju, jv), 0);
  vec3 a0 = E0.xyz, a1 = vec3(E0.w, E1.x, E1.y), b0 = vec3(E1.z, E1.w, E2.x), b1 = vec3(E2.y, E2.z, E2.w);
  float hs = hsh(uint(gI) * 41U + 3U);
  float span = max(uWrap.y - uWrap.x, 0.2);
  float pr0, pr1;
  if (dvA1 < 0.26) { // 面の点: 墨の黒で、少し大きく、不透明に。機材の体になって、奥の稜線を隠す(管の場面の決まり: 重なりは不透明)。入れ替わる間は縮んで消え(透けて見える)、新しい機材で また体になる
    vec3 p = texelFetch(uObjP, ivec2(ju, jv), 0).xyz;
    float hn = clamp((p.y - uWrap.x) / span, 0.0, 1.0);
    p = dObjT(p, hn, th4, pr0);
    float key = 0.85 * float(j) / float(${NU} * NVi) + 0.1 * hs;
    return dDot(dObjS(p, pr0, uObjM3.x), vec2(2.5 * uObjM2.x * step(key + 0.05, uObjM2.w)), 1.0, D_INK); // 黒い体は、稜線が引かれた所から
  }
  // 2026-11-29 本人「上から雑なトランジションのように変わる。せっかく粒子使ってるのに上手く機能してない」:
  // 上から消して下から引くのを やめた。粒の番号が同じ A の稜線と B の稜線は、それぞれの立体の箱の同じあたりにある(ヒルベルト曲線の順)。
  // 移るとき、稜線は縮んで丸い粒になり、立体の軸のまわりを少し巡りながら、近いところへ飛んで、B の稜線に伸びて組み直る。粒ごとに少しずつずれて、全体が いっしょに動く。
  float spA = max(-2.0 * uObjM2.y, 0.2), spB = max(-2.0 * uObjM2.z, 0.2);
  vec3 ma = (a0 + a1) * 0.5, mb = (b0 + b1) * 0.5;
  // 飛ぶ順番: 起点(タップした所。ひとりでに移るときは機材の真ん中)から広がる波。全部が同時に飛ぶと途中が白い雲の塊に、
  // 番号の順(ヒルベルト曲線)では 4つの かたまりに見えた。波の縁は、ゆるい ゆらぎで ぎざぎざにする(輪が きれいな円にならないように)
  float pr9; vec3 sA9 = dObjS(dObjT(ma, clamp((ma.y - uObjM2.y) / spA, 0.0, 1.0), th4, pr9), pr9, uObjM3.x);
  float wd = length(sA9.xy - uObjM3.zw) / max(uView.x, uView.y);
  float nz = 0.5 + 0.25 * sin(ma.x * 7.1 + ma.y * 3.3) + 0.25 * sin(ma.z * 6.3 - ma.y * 5.7 + 1.3);
  float st = 0.55 * smoothstep(0.0, 0.62, wd) + 0.1 * nz + 0.05 * hsh(uint(gI) * 29U + 7U); // 最大 0.7(+ 飛ぶ間 0.3 = 1)
  float m = clamp((uObjM.x - st) / 0.3, 0.0, 1.0);
  m = m * m * (3.0 - 2.0 * m);
  float fl = sin(3.14159265 * m);                                              // 飛んでいる間 1(両端で 0)
  float sh = 1.0 - smoothstep(0.0, 0.3, m) * (1.0 - smoothstep(0.7, 1.0, m)); // 稜線の長さ(飛ぶ間は 粒)
  vec3 c = mix(ma, mb, m);
  float ang = 1.25 * fl, ca = cos(ang), sa = sin(ang);
  c.xz = mat2(ca, -sa, sa, ca) * c.xz * (1.0 + 0.28 * fl);                    // 軸のまわりを巡り、少し ふくらむ
  c.y += 0.06 * fl * (hs - 0.5) * (spA + spB);
  vec3 hd = mix(a1 - a0, b1 - b0, m) * 0.5 * sh;
  float base = mix(uObjM2.y, uObjM2.z, m), sp = mix(spA, spB, m);
  float hn = clamp((c.y - base) / sp, 0.0, 1.0);
  vec3 p0 = dObjT(c - hd, hn, th4, pr0), p1 = dObjT(c + hd, hn, th4, pr1);
  float sc = mix(uObjM3.x, uObjM3.y, m);
  float fr = smoothstep(-0.55, 0.45, (p0.z + p1.z) * 0.5); // 奥の稜線は淡く・細く(隠れ線のように)。手前の稜線だけが白く立つ
  vec3 cl = D_PAPER * (0.78 + 0.22 * dvA1) * mix(0.22, 1.0, fr);
  vec3 s0 = dObjS(p0, pr0, sc) + vec3(0.0, 0.0, 4.0), s1 = dObjS(p1, pr1, sc) + vec3(0.0, 0.0, 4.0); // 稜線は、体の面より少し手前へ
  // 描き上がり(2026-11-28 本人「回るだけは弱い」): 稜線は、下の段から順に、1本ずつ引かれる(引く途中の線は、先が伸びていく)。並びがヒルベルト曲線の順になったので、高さで決める
  float key = 0.85 * clamp((ma.y - uObjM2.y) / spA, 0.0, 1.0) + 0.1 * hs;
  float dk = max(clamp((uObjM2.w - key) / 0.06, 0.0, 1.0), step(0.001, m));
  if (sh < 0.12) return dDot((s0 + s1) * 0.5, vec2(mix(0.7, 0.85, fl)), 1.0, cl * (0.45 + 0.3 * fr)); // 飛ぶ粒は丸く、小さく、少し暗く(重なって白く飽和しないように)
  s1 = mix(s0, s1, dk);
  return dSeg(s0, s1, mix(mix(0.35, 0.6, fr), 0.85, 1.0 - sh) * step(0.001, dk), cl * (1.0 + 1.2 * (1.0 - dk) * step(0.001, dk)), 1.0);
}
// ---- 機材の作り直し(2026-11-30)。以前の見え方(稜線の粒)は dObjOld(同じ日に既定へ戻した。この升目の版は ?car=dither の時だけ)。
// 本人「3Dのやつスキャンだからっていうのも相まって線が荒れてるのよ。それを表現に見せる工夫が欲しい」「粒子表現が多いからパターンとして」
// 「示唆していないから動かさなくても強さがある必要がある」。総点検: 黒の中央に高さ2割の物が浮くだけで、絵が画面の端に触れない。
// 作り: 粒は すべて「面の点」になり、機材の面を すき間なく敷く(不透明の四角。奥行きで重なる)。粒の色は絵の色ではなく、
//   赤 = その面の明るさ(指 = 光源。面の向きと、光源からの近さ)/ 緑 = 機材である印 / 青 = 0
// 仕上げのシェーダー(POST_FS の carV)が、これを 画面に固定した升の模様(配列ディザ)の白黒に置きかえる。升は動かず、陰影の段だけが動く。
// 描く場所: 仕上げは升の中心でしか絵を読まないので、機材は 升1つを1画素にした小さな絵として、描く面の左下の隅に描く(gCarLow。main の最後で縮める)。
//   面の点を画面の大きさで敷くと、重なりが多すぎて重かった(検証の環境で 1コマ 数秒)。小さな絵なら、描く画素は 升の数だけで済む。
// 置き方: 3〜4倍に寄り、画面の中で傾けて、四辺で切る(uCarV)。
// 入れ替え(タップ・ひとりでに): 粒を散らさない。斜めの帯が開いて、帯の中だけ次の機材になる(偶数の粒 = いまの機材、奇数の粒 = 次の機材)。
// 4次元の半回転(39.5〜): 立体まるごとではなく、高さの帯ごとに、上から順に裏返る(まるごと裏返すと、途中の絵が 縦の線1本になった)。
vec3 dObjS2(vec3 p, float pr, float sc){
  float k = 6.0 / (6.0 - p.z) * pr;
  float cr = cos(uCarV.x), sr = sin(uCarV.x);
  vec2 q = vec2(p.x * cr - p.y * sr, p.x * sr + p.y * cr);
  return vec3(uView * 0.5 + uCarV.yz + vec2(q.x, -q.y) * sc * k, p.z * uCarV.w);
}
vec2 dCarFin(vec3 s){ // 画面での位置(main の投影と同じ式)。入れ替えの帯の内か外かを、画面の上で決めるため
  float zz = s.z * smoothstep(0.0, 1.4, uPart > 0.5 ? uPartT + float(uPart > 1.5) * 9.0 : 0.0);
  vec2 ctr = uView * 0.5;
  return ctr + uCam + (s.xy - ctr - uCam) * 1500.0 / (1500.0 - zz);
}
DP dObjPat(float t, float kt, float th4){
  int NG = ${NU} * NVi - 4096;
  int j = int(float(gI) * float(${NU} * NVi) / float(NG)); int ju = j / NVi, jv = j - ju * NVi;
  // 粒の受け持ち(番号を4で割った余り): 0・1 = いまの機材 / 2・3 = 入れ替えの間だけ 次の機材(ふだんは いまの機材)。みな 面の点。
  // 稜線を引く設定(uCarE.y。試したが、スキャンの荒れが 升の乱れになって機材が読めなくなったので、ふだんは引かない)では、1 と 3 が稜線を受け持つ
  int cls = gI & 3;
  bool mor = uObjM.x > 0.0;
  bool isB = mor && cls >= 2;
  bool isE = uCarE.y > 0.5 && (cls & 1) == 1;
  float base = isB ? uObjM2.z : uObjM2.y, sc = isB ? uObjM3.y : uObjM3.x;
  float span = max(-2.0 * base, 0.2);
  vec3 p; vec3 n = vec3(0.0, 0.0, 1.0); vec3 hd = vec3(0.0);
  if (isE) {
    vec4 E0 = texelFetch(uObjE0, ivec2(ju, jv), 0), E1 = texelFetch(uObjE1, ivec2(ju, jv), 0), E2 = texelFetch(uObjE2, ivec2(ju, jv), 0);
    vec3 e0 = isB ? vec3(E1.z, E1.w, E2.x) : E0.xyz, e1 = isB ? vec3(E2.y, E2.z, E2.w) : vec3(E0.w, E1.x, E1.y);
    p = (e0 + e1) * 0.5; hd = (e1 - e0) * 0.5;
  } else if (isB) {
    vec4 Bq = texelFetch(uObjB, ivec2(ju, jv), 0);
    p = Bq.xyz;
    float a1 = floor(Bq.w / 4096.0), a2 = Bq.w - a1 * 4096.0;
    a1 = a1 / 2047.0 * 3.14159265; a2 = a2 / 4095.0 * 6.2831853 - 3.14159265;
    n = vec3(sin(a1) * cos(a2), cos(a1), sin(a1) * sin(a2));
  } else { p = texelFetch(uObjP, ivec2(ju, jv), 0).xyz; n = texelFetch(uObjN, ivec2(ju, jv), 0).xyz; }
  float hn = clamp((p.y - base) / span, 0.0, 1.0);
  // 4次元の半回転: 高さを 9つの帯に分け、上の帯から順に裏返す
  float e4 = th4 / 3.14159265;
  float si = floor(hn * 8.999) / 9.0;
  float s4 = clamp((e4 - (8.0 / 9.0 - si) * 0.62) / 0.38, 0.0, 1.0);
  float th = 3.14159265 * s4 * s4 * (3.0 - 2.0 * s4);
  float pr;
  vec3 q = dObjT(p, hn, th, pr);
  vec3 s = dObjS2(q, pr, sc);
  vec2 fin = dCarFin(s);
  float vis = 1.0;
  if (mor) { float d = abs(dot(fin - uCarW.xy, vec2(0.4695, 0.8829))); if (isB ? d > uCarW.z : d < uCarW.z) vis = 0.0; }
  if (fin.x < -60.0 || fin.y < -60.0 || fin.x > uView.x + 60.0 || fin.y > uView.y + 60.0) vis = 0.0; // 画面の外は描かない
  gCarLow = 1.0;
  float zb = clamp(0.5 + q.z * 0.35, 0.02, 0.98); // 青 = 奥行き(手前ほど大きい)。仕上げが、重なりの境に黒い線を入れる
  if (isE) {
    // 稜線(スキャンの荒れた線): 升1つの太さの線として、小さな絵に引く。升に量子化されるので、荒れは 線のがたつきではなく 升の段になる。
    // 緑 = 0.6 が稜線の印。仕上げが、明るい面の上では黒い線、暗い面の上では白い線にする
    float pr0, pr1;
    vec3 q0 = dObjT(p - hd * 1.25, hn, th, pr0), q1 = dObjT(p + hd * 1.25, hn, th, pr1);
    vec3 s0 = dObjS2(q0, pr0, sc) + vec3(0.0, 0.0, 0.03 * uCarV.w), s1 = dObjS2(q1, pr1, sc) + vec3(0.0, 0.0, 0.03 * uCarV.w);
    return dSeg(s0, s1, 0.55 * uCarE.x * vis * uCarE.y, vec3(0.0, 0.6, zb), 1.0);
  }
  // 面の向き(画面の座標で。y は下向き)
  vec3 nn = dObjR(n, hn); nn.x *= cos(th);
  float cr = cos(uCarV.x), sr = sin(uCarV.x);
  nn = normalize(vec3(nn.x * cr - nn.y * sr, -(nn.x * sr + nn.y * cr), nn.z) + vec3(0.0, 0.0, 1e-4));
  if (nn.z < -0.25) vis = 0.0; // 向こうを向いた面は描かない(手前の面のすき間から、裏が見えないように)
  if (nn.z < 0.0) nn = -nn;
  // 光源は、機材の手前に浮いた1つの灯り(指)。面が灯りを向くほど、灯りに近いほど明るい
  vec3 Lp = vec3(uCarL.xy - fin, uCarL.z - q.z * sc);
  vec3 L = normalize(Lp);
  float dif = max(dot(nn, L), 0.0);
  float at = 1.0 / (1.0 + dot(Lp.xy, Lp.xy) / (uCarL.w * uCarL.w));
  float sky = 0.5 - 0.5 * nn.y; // 上を向いた面は、灯りが遠くても少し明るい(面ごとに段が分かれる)
  float lum = clamp(uCarS.z * (0.35 + 1.3 * sky * sky) + (1.0 - uCarS.z) * dif * at * uCarS.w, 0.0, 1.0);
  float k = 6.0 / (6.0 - q.z) * pr;
  return dDot(s, vec2((isB ? uCarS.y : uCarS.x) * (mor && uCarE.y > 0.5 ? 1.4 : 1.0) * sc * k * vis), 0.0, vec3(lum, 1.0, zb));
}
// ---- 機材の線の磨き(2026-11-30 本人「3Dのやつスキャンだからっていうのも相まって線が荒れてるのよ。それを表現に見せる工夫が欲しい」
// 「ラインから変えろということではなく、ラインをブラッシュアップする案を探してた」)。以前の線の版は dObjOld(?car=old)。
// 線に序列をつける(製図の線の強弱):
//   外の輪郭 = 仕上げのシェーダー(POST_FS の carOut)が、黒い体と地の境を太い白でなぞる(いちばん太い。閉じた線)
//   折れ目・部品の境 = 中くらいの線(稜線のうち、面の向きが折れている所・なめらかに続く長い線。読み込み時に JS が見分ける: refineSubj)
//   スキャンのしわ = 細い線(曲がりくねった短い線)。孤立した破片は ふだん出さない
// 稜線の折れ線は、読み込み時に なめらかにしてある(がたつきを取る)。稜線 1本につき粒 1つ(以前は粒の割り当てが乱数で、稜線の 1割ほどが欠けて線が途切れた)。
// 残りの粒は面の点 = 面に沿った黒い板。奥の線を隠し、仕上げで外の輪郭の元になる。
// 奥の線は灰色に沈めず、細くするだけ(白黒のまま)。入れ替えは粒を飛ばさない: 波が通ると、いまの線が たぐられて消え、次の線が引かれる。体も波で入れ替わる。
// 4次元の半回転は、高さの帯ごとに ずらす(立体まるごとだと、途中が縦の線 1本になった)。指・マウスの近くでは、しわ・破片の線まで全部 太く現れる。
vec3 dObjS3(vec3 p, float pr, float sc){
  float k = 6.0 / (6.0 - p.z) * pr;
  float cr = cos(uCarV.x), sr = sin(uCarV.x);
  vec2 q = vec2(p.x * cr - p.y * sr, p.x * sr + p.y * cr);
  return vec3(uView * 0.5 + uCarV.yz + vec2(q.x, -q.y) * sc * k, p.z * sc * uLn2.z);
}
float lnTh(float hn, float th4){
  float e4 = th4 / 3.14159265;
  float si = floor(clamp(hn, 0.0, 1.0) * 8.999) / 9.0;
  float s4 = clamp((e4 - (8.0 / 9.0 - si) * 0.62) / 0.38, 0.0, 1.0);
  return 3.14159265 * s4 * s4 * (3.0 - 2.0 * s4);
}
float lnWave(vec2 s){ return 0.6 * clamp(length(s - uObjM3.zw) / uLn.w, 0.0, 1.0); } // 入れ替えの波が、その点に届く時(0〜0.6)
DP dObjLn(float t, float kt, float th4){
  int NT = ${NU} * NVi, NG = NT - 4096;
  int j = int(float(gI) * float(NT) / float(NG)); int ju = j / NVi, jv = j - ju * NVi;
  int jp = int(float(max(gI - 1, 0)) * float(NT) / float(NG));
  bool isE = gI == 0 || (uint(j) * 40000U) / uint(NT) != (uint(jp) * 40000U) / uint(NT); // 稜線(4万本)1本につき、先頭の粒 1つ
  float spA = max(-2.0 * uObjM2.y, 0.2), spB = max(-2.0 * uObjM2.z, 0.2);
  float mor = uObjM.x;
  float cr = cos(uCarV.x), sr = sin(uCarV.x);
  if (!isE) { // 面の点
    vec3 p = texelFetch(uObjP, ivec2(ju, jv), 0).xyz; vec4 Nq = texelFetch(uObjN, ivec2(ju, jv), 0);
    vec3 n = Nq.xyz; float rk = abs(Nq.w); bool two = Nq.w < 0.0; // two: 裏からも描く点
    float base = uObjM2.y, sp = spA, sc = uObjM3.x, R = uLn2.x;
    if (mor > 0.0) {
      float hA = clamp((p.y - base) / sp, 0.0, 1.0), prA; vec3 sA = dObjS3(dObjT(p, hA, lnTh(hA, th4), prA), prA, sc);
      vec4 Bq = texelFetch(uObjB, ivec2(ju, jv), 0);
      float hB = clamp((Bq.y - uObjM2.z) / spB, 0.0, 1.0), prB; vec3 sB = dObjS3(dObjT(Bq.xyz, hB, lnTh(hB, th4), prB), prB, uObjM3.y);
      // 入れ替えの間、面の点を 2組に分ける: 奇数の組は すぐ いまの体を離れ、波が通った所から 次の体になる。偶数の組は 波が来るまで いまの体に残る。
      // (粒ごとに「次の位置を波が通ったら移る」だけだと、波より先で いまの体が まばらに抜け、泡のような輪郭が出た。)半分ずつになる分、板を大きくする
      bool odd = (j & 1) == 1;
      R *= 1.42;
      if (mor > lnWave(sB.xy) + 0.1 && (odd || mor > lnWave(sA.xy) + 0.1)) {
        float rq = floor(Bq.w / 1048576.0), rem = Bq.w - rq * 1048576.0, a1 = floor(rem / 1024.0), a2 = rem - a1 * 1024.0;
        a1 = a1 / 1023.0 * 3.14159265; a2 = a2 / 1023.0 * 6.2831853 - 3.14159265;
        n = vec3(sin(a1) * cos(a2), cos(a1), sin(a1) * sin(a2)); two = rq >= 8.0; rk = 0.7 + 0.3 * (rq - (two ? 8.0 : 0.0)) / 7.0;
        p = Bq.xyz; base = uObjM2.z; sp = spB; sc = uObjM3.y; R = uLn2.y * 1.42;
      } else if (odd || mor > lnWave(sA.xy) + 0.1) return dDot(sA, vec2(0.0), 1.0, D_INK);
    }
    float hn = clamp((p.y - base) / sp, 0.0, 1.0), th = lnTh(hn, th4), pr;
    vec3 q = dObjT(p, hn, th, pr);
    vec3 s = dObjS3(q, pr, sc);
    vec3 nn = dObjR(n, hn);
    // (裏を向いた面を省く案は やめた: スキャンの面に穴があり、そこから奥の面の裏が見える所で、体に穴があいた。two = 向きが内を向いた点の印は、いまは使っていない)
    float c4 = cos(th);
    nn = normalize(vec3(nn.x * (c4 < 0.0 ? -1.0 : 1.0), nn.y * abs(c4), nn.z * abs(c4)) + vec3(1e-4, 0.0, 0.0)); // 半回転で つぶれた面の向き
    vec2 g = vec2(nn.x * cr - nn.y * sr, -(nn.x * sr + nn.y * cr)); float gn = length(g);
    vec2 td = gn > 1e-3 ? vec2(-g.y, g.x) / gn : vec2(1.0, 0.0);
    float Rp = R * max(rk, 0.3) * sc * 6.0 / (6.0 - q.z) * pr;
    return dSeg(s - vec3(td * Rp, 0.0), s + vec3(td * Rp, 0.0), max(Rp * abs(nn.z), 0.55), D_INK, 1.0); // 面に沿った板(横から見える所では、輪郭に沿う細い板になり、外へ はみ出さない)
  }
  vec4 E0 = texelFetch(uObjE0, ivec2(ju, jv), 0), E1 = texelFetch(uObjE1, ivec2(ju, jv), 0), E2 = texelFetch(uObjE2, ivec2(ju, jv), 0);
  vec3 e0 = E0.xyz, e1 = vec3(E0.w, E1.x, E1.y);
  vec2 EA = texelFetch(uObjEA, ivec2(ju, jv), 0).xy;
  float hs = hsh(uint(gI) * 41U + 3U);
  float at = EA.x, base = uObjM2.y, sp = spA, sc = uObjM3.x, R = uLn2.x, len = 1.0;
  bool lpM = uLpF[0].w > 0.5; // ?gear=lp: A = 粗い線、B = 細かい線。指の近くだけ B
  if (mor > 0.0 || lpM) {
    vec3 b0 = vec3(E1.z, E1.w, E2.x), b1 = vec3(E2.y, E2.z, E2.w), ma = (e0 + e1) * 0.5, mb = (b0 + b1) * 0.5;
    float hA = clamp((ma.y - base) / sp, 0.0, 1.0), prA; vec3 sA = dObjS3(dObjT(ma, hA, lnTh(hA, th4), prA), prA, sc);
    float hB = clamp((mb.y - uObjM2.z) / spB, 0.0, 1.0), prB; vec3 sB = dObjS3(dObjT(mb, hB, lnTh(hB, th4), prB), prB, uObjM3.y);
    float tA = lnWave(sA.xy) + 0.05 * hs;
    float mA = clamp((mor - tA) / 0.15, 0.0, 1.0);                                              // いまの線は、波が来るまで そのまま。波が通ると たぐられて消える
    float mB = clamp((mor - max(tA + 0.15, lnWave(sB.xy) + 0.15 + 0.05 * hs)) / 0.12, 0.0, 1.0); // 次の線は、波が通った後に引かれる(いまの線を離れてから)
    if (lpM) {
      float fA = 0.0, fB = 0.0;
      for (int i = 0; i < 6; i++) { vec2 dA = sA.xy - uLpF[i].xy, dB = sB.xy - uLpF[i].xy; float r2 = 2.0 * uLpF[i].w * uLpF[i].w; fA = max(fA, uLpF[i].z * exp(-dot(dA, dA) / r2)); fB = max(fB, uLpF[i].z * exp(-dot(dB, dB) / r2)); }
      mA = smoothstep(0.3, 0.5, fA + 0.06 * hs);  // 粗い線は、指が近づくと たぐられて消え
      mB = smoothstep(0.45, 0.65, fB + 0.06 * hs); // 細かい線が、その中に引かれる
    }
    if (mB > 0.0) { e0 = b0; e1 = b1; at = EA.y; base = uObjM2.z; sp = spB; sc = uObjM3.y; R = uLn2.y; len = mB; }
    else len = 1.0 - mA;
  }
  vec3 md = (e0 + e1) * 0.5;
  float hn = clamp((md.y - base) / sp, 0.0, 1.0), th = lnTh(hn, th4), pr0, pr1;
  vec3 p0 = dObjT(e0, hn, th, pr0), p1 = dObjT(e1, hn, th, pr1);
  // 描き上がり: 骨組み(折れ目)が先に、下から引かれる。描き込み(しわ)は後から
  float key = at >= 0.5 ? 0.24 * hn + 0.05 * hs : 0.22 + 0.5 * hn + 0.14 * hs;
  float dk = mor > 0.0 ? 1.0 : clamp((uObjM2.w - key) / 0.07, 0.0, 1.0);
  len *= dk;
  float zb = 1.1 * R * sc * uLn2.z + 1.5; // 線は、体の板より少し手前へ
  vec3 s0 = dObjS3(p0, pr0, sc) + vec3(0.0, 0.0, zb), s1 = dObjS3(p1, pr1, sc) + vec3(0.0, 0.0, zb);
  vec2 fd = (s0.xy + s1.xy) * 0.5 - uFing.xy;
  float fg = uFing.z * exp(-dot(fd, fd) / (2.0 * uLn.z * uLn.z)); // 指・マウスの近く: 細部(しわ・破片)まで現れる
  float wz = mix(0.62, 1.0, smoothstep(-0.7, 0.5, (p0.z + p1.z) * 0.5)); // 奥の線は細く(灰色にはしない)
  float w;
  if (at >= 0.5) w = uLn.y * mix(0.42, 1.12, (at - 0.5) * 2.0) * wz; // 込み合う所の折れ目は細い(JS が序列を 0.5 のほうへ下げてある)
  else if (at >= 0.12) w = uLn.y * mix(mix(0.2, 0.36, (at - 0.12) / 0.38) * uLn2.w, 0.8, fg) * mix(1.0, wz, 0.5);
  else w = uLn.y * 0.7 * smoothstep(0.25, 0.6, fg);
  if (len < 0.002 || w < 0.04) return dSeg(s0, s0, 0.0, D_PAPER, 1.0);
  vec2 dv = s1.xy - s0.xy; float dl = max(length(dv), 1e-3);
  vec3 ex = vec3(dv / dl * min(w * 0.6, 1.2), 0.0); // 継ぎ目が欠けないよう、両端を少し延ばす
  s1 = mix(s0, s1, len);
  return dSeg(s0 - ex, s1 + ex * step(0.999, len), w, D_PAPER * (1.0 + 0.5 * (1.0 - dk) * step(0.001, dk)), 1.0);
}
DP dObj(float t, float kt, float th4){
  if (uLn.x > 0.5) return dObjLn(t, kt, th4);
  if (uCarOld > 0.5 || uFrmN.z > 0.0) return dObjOld(t, kt, th4); // LP へ送る間は、粒が枠線へ組み直るので、以前の描き方(画面の大きさ・絵の色)で
  return dObjPat(t, kt, th4);
}
// 指で押すと、その場所の粒が よける(墨が分かれる、塔の粒が割れる、光の線が曲がる)。指が磁石・つまみになる場面では、よけさせない
O dPush(O o, float k){
  vec2 d = o.centre.xy - uPen.xy; float L = length(d);
  float f = uPen.z * k * 46.0 * exp(-L * L / 4900.0);
  vec2 v = L > 1e-3 ? d / L * f : vec2(0.0);
  o.corner.xy += v; o.centre.xy += v;
  return o;
}
// 紙(= 床)。4096枚の升目。描いた線から、砂嵐が広がり、砂嵐が紙に落ち着く(グループ展「ま」・Oboro の雲のしきい値)
O dPaper(float t, float first, int NG){
  vec2 c = uView * 0.5;
  if (first > 0.5 && t < 0.25) { O o = base(); o.corner = mix(gX0, gC0, dsm(0.0, 0.25, t)); return o; }
  int qi = gI - NG; int fz = qi / 64, fx = qi - fz * 64;
  float kS = t < 42.5 ? dsm(17.5, 20.0, t) : 0.0;
  float SQ = max(uView.x, uView.y) * mix(1.12, 2.1, kS); // 傾けても、紙の縁が画面に入らない大きさ
  vec2 cc = ((vec2(float(fx), float(fz)) + 0.5) / 64.0 - 0.5) * SQ;
  vec2 cv = ((vec2(float(fx), float(fz)) + 0.5 + aQ * 0.52) / 64.0 - 0.5) * SQ;
  float cnt = dCnt();
  float maxD = length(uView);
  float fr1 = first > 0.5 ? (t - 0.25) * 2.2 - 0.25 : 9.0; // 砂嵐は、画面全体に一度に出て、一様に落ち着く(2026-11-28 監査: 線から升目ごとに広がる前線が、四角い段に見えた。以前: − dl / (maxD × 0.5))
  float fr2 = (t - 99.6) * 2.2 - 0.25; // 2026-11-29: 終わりに紙が戻るときも、線からの前線をやめて一様に(升目の段に見えた)。以前: (t − 99.6) × 1.4 − dl / (maxD × 0.5)
  float fall = dsm(39.5, 42.5, t);
  // 2026-12-01(99.5秒の真っ黒のコマの直し): 終わりに紙が戻る時、黒い升目を 99.5秒に敷くと、光として足しているクラインの粒が その下に隠れ(不透明な面は 光の粒より手前)、
  // 現像が目に見えはじめる 99.7秒ごろまで、何も無い真っ黒のコマが 3〜5コマ 挟まった。升目は、現像が見えはじめる PB_T 秒に敷く(それまでは クラインが そのまま見えている)。現像の進み方(99.55〜100.3秒)・砂嵐・紙の白は そのまま
  const float PB_T = 99.7;
  float fr = t < 42.5 ? fr1 : (t < PB_T ? -1.0 : fr2);
  // 2026-11-29 本人「急に四角で、帯と繋がりよくないかも」: 升目が、ある瞬間に画面いっぱいに現れていた(砂嵐の白黒がいきなり全面に出る)。
  // 升目は黒い地のまま先に敷いておき、印画紙が現像されるように、画面全体が一様に 黒 → 砂嵐 → 紙 へ明るくなる
  float dvp = first > 0.5 && t < 42.5 ? smoothstep(0.3, 1.05, t) : t >= 99.5 ? smoothstep(99.55, 100.3, t) : 1.0;
  if (first > 0.5 && t < 42.5) fr = max(fr, 0.0);
  if (t >= PB_T) fr = max(fr, 0.0);
  float vis = step(0.0, fr);
  float cl = hsh(uint(qi) * 131U + 7U) * 0.45 + 0.35 * (0.5 + 0.5 * sin(cc.x * 0.013 + cc.y * 0.009 + 1.3) * sin(cc.y * 0.017 - cc.x * 0.006));
  float settle = smoothstep(0.0, 1.0, fr * 1.6 - 0.5); // 2026-11-28: 雲の形の しきい値(3段の島)は浮いて見えたので、線からの距離だけで一様に落ち着く。以前: fr * 1.6 - cl * 1.6
  vec3 paper = D_PAPER; // 砂嵐は、升目ごとの白黒ではなく、画素ごとの細かい粒(FS)。升目は、落ち着くまでの度合いだけを持つ(2026-11-28: 粗いモザイクに見えた)
  float kc = t < 42.5 ? dsm(17.5, 20.0, t) : 0.0;
  float y = t < 42.5 ? -fall * uView.y * 1.5 - 3.0 * first : 0.0; // 最初の周は 3px 奥へ(まだ黒い紙の升目が、帯の写真や線の前に出ないように)
  // 焼けた印画紙の黒: わずかな むら
  // 2026-12-01(17.9秒の ます目の斑の直し): 焼け具合を、升目の中心ではなく この頂点(升目の隅)で測る。升目ごとに 1つの値だと、焼ける前線が 升目の段(1辺 約15〜27px)になり、
  // ソラリゼーションの版(17.5〜18.0秒。中間の明るさを白く持ち上げる)で、階段状の灰色の四角い斑として見えた。隅で測ると 升目の中で なめらかに つながる。焼ける速さ・むら・色は そのまま(焼ける前・焼けた後は 同じ絵)
  float ex = dExpo(cv, t);
  // 焼けている間(〜18.6秒)は、焼けた黒の むら も 隅で測り、升目ごとの乱数の むら(±3%)は入れない: 焼け具合の傾きが ごく ゆるいので、升目ごとの 0.1% の差でも、ソラリゼーションの境が 升目 1つぶん ずれて 段になる。
  // 18.6秒から先(紙が焼けきった後)は これまでどおり升目ごと(切り替わる時の差は 画素の値で 1/255 未満)
  bool brn = t < 18.6; vec2 cb = brn ? cv : cc;
  float bru = 0.5 + 0.5 * sin((cb.x * 0.8 + cb.y * 0.35) * 0.02 + sin(cb.y * 0.013 + cb.x * 0.004) * 2.2);
  vec3 cy = D_EXPO * (0.9 + 0.2 * bru + 0.06 * ((brn ? 0.5 : cl) - 0.5));
  vec2 sfl = dFloorAt(uSun.xy, kc); vec2 dsf = cc - sfl;
  cy += vec3(0.1, 0.098, 0.095) * uSun.z * exp(-dot(dsf, dsf) / (2.0 * 150.0 * 150.0)); // 指(太陽)の下の、光だまり
  vec3 Pc = dCam(vec3(cc.x, y, cc.y), kc);
  vec3 Pv = dCam(vec3(cv.x, y, cv.y), kc);
  float gone = t < (uCarOld < 0.5 && uObjOn > 0.5 ? 43.0 : 42.5) ? dsm(35.75, 36.0, t) : 0.0; // 機材の場面(36秒〜)では床を消す。暗い中で、正方形の紙の縁が四角い光に見えた(本人 2026-11-28)
  vis *= 1.0 - step(0.999, gone);
  O o = base();
  o.centre = Pc; o.corner = Pc + (Pv - Pc) * vis;
  o.col = mix(paper, cy, ex) * (1.0 - fall * step(t, 42.5)) * (1.0 - gone) * dvp;
  o.col *= mix(1.0, smoothstep(-520.0, -60.0, t < 18.6 ? Pv.z : Pc.z), kc); // 奥の紙は闇に溶ける(縁を見せない)。焼けている間(〜18.6秒)は 隅で測る(升目ごとの値だと、上の ます目の斑と同じ段が 奥の升目に残った)。焼けた後は これまでどおり升目ごと
  o.tex = 0.0; o.gate = 1.0; o.round = 0.0; o.shape = vec2(1.0);
  o.trans = -1.0 - (1.0 - settle) * (1.0 - ex) * vis * dvp; // 負 = 砂嵐の印(紙の質感 pw は、この場面では使わない)。現像の度合い dvp で、砂嵐も黒から立ち上がる
  return o;
}
#ifdef END3D
// ---- 網の別の版(?end=3d): 120胞体(正十二面体の小部屋 120個。600頂点・1200辺)を 3次元球面に置き、4次元で回し、立体射影で 3次元へ落として、その中から見る。
// 手本: Jenn3d の「blurred」(F. Obermeyer)。白地に 黒い骨だけ。近い骨は太く、遠い骨は細い。ピントの合う深さは 1枚だけで、外れた骨は 幅が広がって薄くなる。
// 粒 1200 × 64 = 76,800 枚が、辺の円弧を 64 に割った台形(となりと 角を共有するので、つなぎ目に すき間も重なりも出ない)。続く 600 枚が 頂点の丸。
// 骨の太さ: 立体射影は 角度を保つので、3次元球面で半径 r の骨は、落とした先で r ÷ (1 − w)。画面では それを 奥行き z で割る。
// ぼけ: 薄いレンズの式。錯乱円の半径 = 焦点距離 × 絞り × |1/z − 1/ピント|。骨の幅 w と ぼけ s から、台形の半分の幅 w + s と、芯の割合 f = w ÷ (w + s) を出し、
// 丸さ(vMix.x)に 3 + 0.98 f(頂点の丸は 4 + 0.98 f)として入れて FS へ渡す。FS が 幅の向きに なめらかな山を作る。
// 重ね方: この場面の間だけ、JS が 粒の重ね方を「濃いほうを取る」(gl.MAX)にする。半透明の ぼけた骨が 頂点や 折り重なりで 重なっても、黒い点・濃い継ぎ目にならない(ふつうの重ね方では、頂点が 分子模型の玉に見えた)。
// 奥行きは どの骨も同じにそろえる(奥行きの比べで、ぼけの裾が 後から描く骨を消さないように)。
const float E3OM = 0.2709185204562205; // 辺の長さ(3次元球面の上の角度。15.52°)
vec4 e3R(vec4 v){ return vec4(dot(uE3R[0], v), dot(uE3R[1], v), dot(uE3R[2], v), dot(uE3R[3], v)); }
// 弧の上の 1点: 画面の位置 S、奥行き z、1 − w(小さいほど 投影の極に近い = 遠い)、画面での向き dS(長さ = 弧の変数 1 あたりの px × z² ÷ 焦点距離 × 定数)
void e3Pt(vec4 a, vec4 b, float t, out vec2 S, out float z, out float wq, out vec2 dS){
  vec4 X = e3R(normalize(a * sin((1.0 - t) * E3OM) + b * sin(t * E3OM)));
  vec4 dX = e3R(b * cos(t * E3OM) - a * cos((1.0 - t) * E3OM));
  wq = 1.0 - X.w; float iw = 1.0 / max(wq, 1e-5);
  vec3 p = X.xyz * iw; z = uE3C.x - p.z;
  vec2 q = vec2(p.x, -p.y);
  S = uView * 0.5 + uE3P.yz + uE3C.y * q / max(z, 1e-4);
  vec3 dp = dX.xyz * iw + X.xyz * dX.w * iw * iw;
  dS = vec2(dp.x, -dp.y) * z + q * dp.z;
}
O e3Cell(){
  O o = base();
  o.tex = 0.0; o.gate = 1.0; o.col = vec3(0.0); o.alpha = 1.0; o.shape = vec2(0.0); o.round = 3.0;
  o.centre = vec3(uView * 0.5, 0.0); o.corner = o.centre;
  gE3 = 1.0;
  float F = uE3C.y;
  const float ZN = 0.05;
  if (gI < 76800) {
    int e = gI / 64, sg = gI - e * 64;
    // 軽くする: 画面で短い骨は、64 に割らず 32・16・8 に割る(JS が 毎コマ、骨ごとの刻み 1・2・4・8 を表に書く。0 = 画面の外・視点の後ろで、出さない)。使わない小片は ここで戻る(式を通さない)
    int stp = int(gkT(5120 + e).x + 0.5);
    if (stp < 1 || sg - (sg / stp) * stp != 0) return o;
    vec4 a = gkT(e * 2), b = gkT(e * 2 + 1);
    float t0 = float(sg) / 64.0, t1 = float(sg + stp) / 64.0;
    vec2 S0, S1, d0, d1; float z0, z1, q0, q1;
    e3Pt(a, b, t0, S0, z0, q0, d0); e3Pt(a, b, t1, S1, z1, q1, d1);
    if (min(q0, q1) < 4e-4) return o;       // 投影の極の そば(無限に遠い)は 出さない
    if (min(z0, z1) < ZN) return o;         // 視点の後ろ・すぐ前は 出さない(下で 手前ほど薄くしてあるので、切れ目は見えない)
    bool hi = aQ.x > 0.0;
    vec2 S = hi ? S1 : S0, dS = hi ? d1 : d0; float z = hi ? z1 : z0, wq = hi ? q1 : q0, t = hi ? t1 : t0;
    float w = F * uE3P.x / wq / z;
    float s = F * uE3C.w * abs(1.0 / z - 1.0 / uE3C.z); if (z > uE3C.z) s = min(s, uE3Q.y); s += 0.55;
    float f = w / (w + s), W = min(w + s, uE3P.w);
    float g = smoothstep(ZN, ZN * 6.0, z) * smoothstep(5e-4, 3e-3, wq);
    float L0 = length(d0), L1 = length(d1), L = hi ? L1 : L0;
    vec2 T0 = L0 > 1e-9 ? d0 / L0 : vec2(1.0, 0.0), T1 = L1 > 1e-9 ? d1 / L1 : vec2(1.0, 0.0), T = hi ? T1 : T0;
    // 曲がりの きつい所(遠くの小さな弧、こちらを向いた骨)で、幅が 曲がりの半径を超えると、台形が 内側で折り重なって 黒い星形の点になった。内側の幅は 曲がりの半径までにする
    float cr = T0.x * T1.y - T0.y * T1.x, dt = dot(T0, T1);
    if (dt < 0.0) return o;
    float Rc = length(S1 - S0) / max(abs(atan(cr, dt)), 1e-5);
    float Wv = aQ.y * cr > 0.0 ? min(W, 0.95 * Rc) : W;
    o.corner = vec3(S + vec2(-T.y, T.x) * Wv * aQ.y, 0.0); o.round = 3.0 + 0.98 * f;
    o.centre = vec3(S, 0.0); o.shape = vec2(W);
    o.col = D_PAPER * g; o.alpha = g;
  } else if (gI < 77400 && uE3Q.x > 0.0) { // 頂点の丸(uE3Q.x = 丸の半径 ÷ 骨の半径。0 で出さない)
    vec4 X = e3R(gkT(4096 + gI - 76800));
    float wq = 1.0 - X.w; if (wq < 4e-4) return o;
    vec3 p = X.xyz / wq; float z = uE3C.x - p.z; if (z < ZN) return o;
    vec2 S = uView * 0.5 + uE3P.yz + F * vec2(p.x, -p.y) / z;
    float w = F * uE3P.x / wq / z * uE3Q.x, s = F * uE3C.w * abs(1.0 / z - 1.0 / uE3C.z); if (z > uE3C.z) s = min(s, uE3Q.y); s += 0.55; float W = min(w + s, uE3P.w);
    if (S.x < -W || S.y < -W || S.x > uView.x + W || S.y > uView.y + W) return o;
    float f = w / (w + s);
    float g = smoothstep(ZN, ZN * 6.0, z) * smoothstep(5e-4, 3e-3, wq); // 頂点の丸: 4本の骨の 四角い端を、骨と同じ太さ・同じ ぼけの丸で つなぐ(重なりは 濃いほうを取るので、玉には ならない)
    o.corner = vec3(S + aQ * W, 0.0); o.round = 4.0 + 0.98 * f;
    o.centre = vec3(S, 0.0); o.shape = vec2(W);
    o.col = D_PAPER * g; o.alpha = g;
  }
  return o;
}
// ---- 第2版(2026-12-01 本人「自己相似は もっと どんどん奥に入ってく感じ」「線の表現は、出し方は変わっていても 表現としては統一感あったほうが」)。
// 粒の割り当て: 16枚ずつの組(4864組)を、JS が 毎コマ 骨に配る(表 8192〜: 骨の番号, その骨の何組めか, 線に使う枚数, その骨の全部の枚数)。
// 骨ごとに、はじめの nseg 枚が 線(円弧を割った台形。第1版と同じ作り)、残りが 砂の粒。粒は 骨の上の決まった所に貼りついていて、ピントから外れるほど 骨のまわりへ散る
// (ぼけ = 砂が散る。クラドニの砂・いまの網の円と 同じ丸い粒)。線は、ぼけの半径が uE3M.z〜w の間で消えていき、粒だけが残る。ピントの合った骨にも 粒が少し乗る(縁の ざらつき)。
float e3W(float wt, out float al){ // 太さをつぶす。画素より細い線は、幅を保って 薄くする(なめらかな ぼけ の時だけ薄くする)
  float wr = uE3W.y * sqrt(max(wt, 1e-4) / uE3W.y);
  al = clamp(wr / uE3W.z, 0.3, 1.0);
  return clamp(wr, uE3W.z, uE3W.w);
}
O e3Cell2(){
  O o = base();
  o.tex = 0.0; o.gate = 1.0; o.col = vec3(0.0); o.alpha = 1.0; o.shape = vec2(0.0); o.round = 3.0;
  o.centre = vec3(uView * 0.5, 0.0); o.corner = o.centre;
  gE3 = 1.0;
  float F = uE3C.y;
  const float ZN = 0.12;
  int blk = gI / 16;
  if (blk >= 4864) return o;
  vec4 B = gkT(8192 + blk);
  int nq = int(B.w + 0.5); if (nq < 1) return o;
  int e = int(B.x + 0.5), q = int(B.y + 0.5) * 16 + (gI - blk * 16), nseg = int(B.z + 0.5);
  if (q >= nq) return o;
  vec4 a = gkT(e * 2), b = gkT(e * 2 + 1);
  bool smo = uE3F.z > 0.5;
  if (q < nseg) {
    float t0 = float(q) / float(nseg), t1 = float(q + 1) / float(nseg);
    vec2 S0, S1, d0, d1; float z0, z1, q0, q1;
    e3Pt(a, b, t0, S0, z0, q0, d0); e3Pt(a, b, t1, S1, z1, q1, d1);
    if (min(q0, q1) < 4e-4 || min(z0, z1) < (smo ? ZN : 0.32)) return o; // 視点のすぐ前を横切る骨は、線を出さない(硬い線のまま出すと、画面を横切る まっすぐな細い線になる)。砂の粒だけ残る
    bool hi = aQ.x > 0.0;
    vec2 S = hi ? S1 : S0; float z = hi ? z1 : z0, wq = hi ? q1 : q0;
    float al; float w = e3W(F * uE3P.x / wq / z, al);
    float sb = F * uE3C.w * abs(1.0 / z - 1.0 / uE3C.z);
    float g = smoothstep(ZN, ZN * 2.5, z) * smoothstep(5e-4, 3e-3, wq);
    float s = 0.2; // 縁は硬く(ほかの場面の線と同じ: 墨か地かの 2値。ぼかさない)
    if (smo) { s = 0.55 + min(sb, uE3P.w); g *= al * (1.0 - smoothstep(uE3F.x, uE3F.y, z)); }
    else {
      // 2値のまま 消す: ピントから外れた線は、小片が 抜けていって ほどける(薄くしない)。霧の中の線は、細くなってから 切れる
      float zm = 0.5 * (z0 + z1), fg = smoothstep(uE3F.x, uE3F.y, zm);
      float brk = smoothstep(uE3M.z, uE3M.w, F * uE3C.w * abs(1.0 / zm - 1.0 / uE3C.z));
      // 本当の太さが 線の太さを大きく超える骨(手前の骨・視点の後ろへ回り込む骨)も、線は抜けて 砂の帯だけになる(細い線のまま残すと、画面を横切る まっすぐな線になる)
      brk = max(brk, smoothstep(4.0, 9.0, F * uE3P.x / min(q0, q1) / min(z0, z1)));
      if (fg > 0.98 || hsh(uint(e) * 131U + uint(q) * 17U + 3U) < brk) return o;
      w *= 1.0 - 0.5 * smoothstep(uE3F.x, uE3F.y, z);
    }
    if (g < 0.004) return o;
    float f = w / (w + s), W = w + s;
    float L0 = length(d0), L1 = length(d1);
    vec2 T0 = L0 > 1e-9 ? d0 / L0 : vec2(1.0, 0.0), T1 = L1 > 1e-9 ? d1 / L1 : vec2(1.0, 0.0), T = hi ? T1 : T0;
    float cr = T0.x * T1.y - T0.y * T1.x, dt = dot(T0, T1);
    if (dt < 0.0) return o;
    float Rc = length(S1 - S0) / max(abs(atan(cr, dt)), 1e-5);
    float Wv = aQ.y * cr > 0.0 ? min(W, 0.95 * Rc) : W;
    o.corner = vec3(S + vec2(-T.y, T.x) * Wv * aQ.y, 0.0); o.round = 3.0 + 0.98 * f;
    o.centre = vec3(S, 0.0); o.shape = vec2(W);
    o.col = D_PAPER * g; o.alpha = g;
  } else {
    int gi = q - nseg, ng = nq - nseg;
    uint hb = uint(e) * 7919U + uint(gi) * 31U;
    float u = (float(gi) + hsh(hb + 1U)) / float(ng), c = gkT(5120 + e).y;
    vec2 S, dS; float z, wq;
    e3Pt(a, b, u + c * u * (1.0 - u), S, z, wq, dS); // c: 画面で長い側(手前の端)へ 粒を寄せる(骨に沿って、画面の長さあたり 同じ数になるように)
    if (wq < 4e-4 || z < ZN) return o;
    float wt = F * uE3P.x / wq / z;
    float sb = F * uE3C.w * abs(1.0 / z - 1.0 / uE3C.z);
    float g = smoothstep(ZN, ZN * 2.5, z) * smoothstep(5e-4, 3e-3, wq);
    if (g < 0.004 || hsh(hb + 6U) < smoothstep(uE3F.x, uE3F.y, z)) return o; // 霧の中では、粒が 間引かれて消える(薄くしない)
    float L = length(dS); vec2 T = L > 1e-9 ? dS / L : vec2(1.0, 0.0);
    float r1 = hsh(hb + 2U), r2 = hsh(hb + 3U) * 6.2831853, r3 = hsh(hb + 4U), r4 = hsh(hb + 5U);
    // 粒の置き場: 骨の本当の太さの帯の中(手前の骨は、太い線ではなく 砂の帯になる)+ ピントから外れた分だけ まわりへ散る(芯に濃く、外へ まばらに)
    vec2 P = S + vec2(-T.y, T.x) * (wt * uE3W.x + 0.4) * (2.0 * r3 - 1.0) + vec2(cos(r2), sin(r2)) * min(sb * uE3F.w, uE3P.w) * pow(r1, 0.75);
    float ga = uE3M.y * clamp(0.8 + 0.3 * wt, 0.8, 2.0) * (0.8 + 0.4 * r4); // 手前の骨ほど 粒も大きい(いまの網の円と同じ)
    if (P.x < -3.0 || P.y < -3.0 || P.x > uView.x + 3.0 || P.y > uView.y + 3.0) return o;
    o.corner = vec3(P + aQ * ga, 0.0); o.centre = vec3(P, 0.0); o.shape = vec2(ga); o.round = 1.0;
    o.col = D_PAPER * g; o.alpha = g;
  }
  return o;
}
// ---- 第3版(2026-12-01 本人「粒子じゃなくて 線のアウトラインも使えばいいんじゃない?」「3D の部分は 透けてていいんじゃないか?」)。
// 骨 = 筒。台形 1枚が、筒の幅いっぱい(本当の半分の幅 wt + 線)を覆い、FS が 両側の縁だけを 線として出す(縁から内側は 捨てる = 透ける。隠線の時は 地の色で埋める)。
// 手前の骨は 2本の縁が大きく離れ、奥の骨は 2本が寄って 1本の細い線になる(wt が 線の半分の幅より小さくなると、中が無くなる)。線の太さは どこでも同じ(霧の中だけ細る)。
// 節: 丸を置く時は、骨を 節の球の手前で止め、球の輪郭(丸)を 1枚で出す。置かない時は、骨の輪郭が 頂点まで伸びて 交差する。
// 隠線: 骨ごとに 奥行きを書き、奥行きの比べで 手前の骨の中が 奥の線を消す(重ね方は ふつう。透ける時は 第2版と同じ「濃いほうを取る」)。
void e3P3(vec4 a, vec4 b, float t, out vec3 p, out vec3 dp, out float wq){
  vec4 X = e3R(normalize(a * sin((1.0 - t) * E3OM) + b * sin(t * E3OM)));
  vec4 dX = e3R(b * cos(t * E3OM) - a * cos((1.0 - t) * E3OM));
  wq = 1.0 - X.w; float iw = 1.0 / max(wq, 1e-5);
  p = X.xyz * iw; dp = dX.xyz * iw + X.xyz * dX.w * iw * iw;
}
vec2 e3S(vec3 p){ return uView * 0.5 + uE3P.yz + uE3C.y * vec2(p.x, -p.y) / max(uE3C.x - p.z, 1e-4); }
float e3Z(float z){ return -0.9 + 0.8 * z / (z + 1.5); }
// 奥(deep): 芯より奥の側で、その点が 見かけの いちばん小さくなる所(同じ視線の上で 視点から √(D²+1) の所)の 何倍に見えているか。手前の側(視点から √(D²+1) より近い)は 1
//   見かけの大きさ g = (1 + |p|²) ÷ (2 × 奥行き)、同じ視線の上の いちばん小さい g = (√(D²+1) − D cos) ÷ cos(cos = 奥行き ÷ 視点からの距離)
float e3Gr(vec3 p){ float D = uE3C.x, L = sqrt(D * D + 1.0), z = D - p.z, sd = length(p - vec3(0.0, 0.0, D)); if (sd <= L || z <= 1e-4) return 1.0; float c = z / sd; return (1.0 + dot(p, p)) / (2.0 * z) * c / max(L - D * c, 1e-4); }
float gJt, gJf;
// 継ぎ目の玉の陰に使う 骨の端の値(2026-12-02): 骨 de の 端 tj での、画面の上の 骨の向きに直角な向き(xy)・半分の幅 px(z)・光と 筒の横の向きの内積(w)。
//   gJt = 光と 筒の手前の向きの内積 / gJf = 骨に沿う 1 単位が 画面で何 px か ÷ 半分の幅(縮んで見える度合い)。筒の小片と 同じ式
bool e3JT(int de, float tj, out vec4 g){
  float D = uE3C.x, F = uE3C.y, hj = 2e-3; vec4 ja = gkT(de * 2), jb = gkT(de * 2 + 1); vec3 pj, dj, pm, pp2, dd; float qj, qd;
  e3P3(ja, jb, tj, pj, dj, qj); e3P3(ja, jb, tj - hj, pm, dd, qd); e3P3(ja, jb, tj + hj, pp2, dd, qd);
  float zj = D - pj.z; g = vec4(0.0); gJt = 0.0; gJf = 0.0;
  if (qj < 4e-4 || zj < uE3W.x) return false;
  vec2 dS = e3S(pp2) - e3S(pm); float lS = length(dS);
  vec2 Tj = lS > 1e-9 ? dS / lS : vec2(1.0, 0.0), Nj = vec2(-Tj.y, Tj.x);
  float wtj = F * uE3P.x / qj / zj;
  vec3 ax = normalize(dj), dv = normalize(pj - vec3(0.0, 0.0, D)), cx = cross(ax, dv), u3 = cx / max(length(cx), 1e-5), v3 = cross(ax, u3);
  if (dot(v3, dv) > 0.0) v3 = -v3;
  if (dot(vec2(u3.x, -u3.y), Nj) < 0.0) u3 = -u3;
  vec3 fz3 = -dv, rx3 = normalize(cross(vec3(0.0, 1.0, 0.0), fz3)), uy3 = cross(fz3, rx3);
  vec3 LT = uE3U.x > 1.5 ? normalize(uE3L.x * rx3 + uE3L.y * uy3 + uE3L.z * fz3) : uE3U.x > 0.5 ? normalize(-pj) : uE3L.xyz;
  g = vec4(Nj, wtj, dot(u3, LT)); gJt = dot(v3, LT); gJf = lS / (2.0 * hj) * uE3P.x / E3OM / max(wtj, 1e-3);
  return true;
}
O e3Cell3(){
  O o = base();
  o.tex = 0.0; o.gate = 1.0; o.col = vec3(0.0); o.alpha = 1.0; o.shape = vec2(0.0); o.round = 3.0;
  o.centre = vec3(uView * 0.5, 0.0); o.corner = o.centre;
  gE3 = 1.0;
  float F = uE3C.y, D = uE3C.x;
  float ZN = uE3W.x; // 念のための手前の限り(第3版では uE3W.x)。どの骨を出すかは JS が 骨 1本ごとに決めている(途中では切らない)
  bool hide = uE3O.z > 0.5;
  int blk = gI / 16;
  if (blk >= 4864) return o;
  vec4 B = gkT(8192 + blk);
  int nq = int(B.w + 0.5); if (nq < 1) return o;
  if (B.x < -0.5) { // 節の丸
    int vi = int(-B.x - 0.5) + (gI - blk * 16); if (vi >= 600 || gkT(6320 + vi).x < 0.5) return o; // 出す骨が つながっていない頂点には 置かない(JS が 毎コマ 印を書く)
    vec4 X = e3R(gkT(4096 + vi));
    float wq = 1.0 - X.w; if (wq < 4e-4) return o;
    vec3 p = X.xyz / wq; float z = D - p.z; if (z < ZN) return o;
    float fg = smoothstep(uE3F.x, uE3F.y, z); if (fg > 0.98) return o;
    vec2 S = e3S(p);
    // B.y: 0 = 節の丸(骨より大きい玉の輪郭)/ 1・2 = 隠線の時の 継ぎ目の始末(玉は 骨と同じ半径)。
    //   1 = 骨より少し奥に置く 輪郭つきの丸: 骨の中で隠れ、骨と骨の間の 外側の角だけに 弧が残る(曲がり角の丸み)。 2 = 骨より少し手前に置く 地の色だけの丸: 継ぎ目の中に残る 骨の端の線を消す
    float ty = B.y, rr = uE3P.x / wq, R = F * rr * (ty > 0.5 ? 1.0 : uE3O.y) / z, wl = uE3O.x * (1.0 - 0.5 * fg), H = R + wl + 0.5;
    if (uE3J.w > 0.0) { float sdv = e3Gr(p); if (sdv > uE3J.z) return o; R *= 1.0 - smoothstep(uE3J.y, uE3J.z, sdv); H = R + wl + 0.5; } // 奥(deep): 骨と同じだけ 継ぎ目の玉も細らせる(線 1本になった先には 置かない)
    if (S.x < -H || S.y < -H || S.x > uView.x + H || S.y > uView.y + H) return o;
    o.centre = vec3(S, 0.0); o.col = D_PAPER;
    if (ty > 1.5) { H = R - wl; if (H < 0.4) return o; o.shape = vec2(H, H); o.round = 9.0; gE3z = e3Z(z - 1.5 * rr); vec3 LL = uE3U.x > 1.5 ? uE3L.xyz : uE3U.x > 0.5 ? normalize(-p) : uE3L.xyz; o.uv = vec2(0.0, 2000.0 + float(vi)); o.tint = vec3(H, LL.xy); o.lineCol = vec3(clamp((z - uE3W.z) / max(uE3W.w - uE3W.z, 1e-4), 0.0, 1.0), LL.z, 0.0);
      // 継ぎ目の玉の中を、いちばん太い骨が 通り抜けて見えるように(2026-12-02 本人「このグラデーションなしで切り替わってるのって正常?」): 玉は 骨の線を隠すため 骨より手前に置いた 平らな円で、
      //   その中は 球として陰を付けていた。手前へ伸びる太い骨では、円の中だけ 球の薄い陰になり、骨の濃い陰が 円の縁で 段になって切れた。
      //   JS が 頂点ごとに いちばん太い骨(と その端)を書く。その骨の帯の中は、骨と同じ式で陰を付ける(帯の外 = 曲がり角の外側は 球のまま)
      vec4 J = gkT(6320 + vi); int de = int(J.y + 0.5) - 1, de2 = int(abs(J.w) + 0.5) - 1;
      vec4 g1, g2;
      if (uE3U.w > 0.5 && uE3U.y > 0.5 && de >= 0 && e3JT(de, J.z, g1)) {
        o.nrm = vec3(g1.x, g1.y, g1.z); o.glass = g1.w; o.trans = gJt; o.par = 1e-3 + gJf; o.clear = (float(de) + 1.0) * (J.z > 0.5 ? -1.0 : 1.0);
        if (de2 >= 0 && e3JT(de2, J.w < 0.0 ? 1.0 : 0.0, g2)) { o.lit = atan(g2.y, g2.x); o.gloss = g2.z * (J.w < 0.0 ? -1.0 : 1.0); o.tex = g2.w; o.ridge = gJt; o.lineCol.z = gJf; }
      }
    } // 継ぎ目の玉にも 同じ粒の陰(uv・tint・lineCol は 陰影の時だけ 画素シェーダーが読む)
    else if (ty > 0.5) { if (R < 2.0 * wl) return o; o.shape = vec2(H, R - wl); o.round = 8.0; gE3z = e3Z(z + 1.5 * rr); }
    else { if (R < 2.0 * wl) return o; o.shape = vec2(H, R - wl); o.round = hide ? 8.0 : 6.0; gE3z = hide ? e3Z(z - 1.5 * rr) : 0.0; }
    o.corner = vec3(S + aQ * H, 0.0);
    return o;
  }
  int ex = int(B.x + 0.5), lv = ex / 2048, e = ex - lv * 2048, q = int(B.y + 0.5) * 16 + (gI - blk * 16); // lv > 0: 芯の穴に入れる 入れ子の写し(lv 段め)
  int nz = int(B.z + 0.5), ncap = nz / 100000 * 8; nz -= (nz / 100000) * 100000; // ncap: 途中で切る骨の、切り口の丸い頭の枚数(切り口 4つまで × 2枚)
  int nrq = nz / 1000, nseg = nz - nrq * 1000;
  if (q >= nq) return o;
  vec4 a = gkT(e * 2), b = gkT(e * 2 + 1);
  float tc = uE3O.y > 0.999 ? uE3P.x * sqrt(max(uE3O.y * uE3O.y - 1.0, 0.0)) / E3OM : -uE3W.y * uE3P.x / E3OM; // 節の丸がある時は 丸の縁で 骨を止める(丸が 骨と同じ半径なら 頂点で止まり、縁の線は 丸に接して終わる)。無い時は 頂点の少し先まで伸ばせる(uE3W.y)
  if (q < nseg) {
    float t0 = tc + (1.0 - 2.0 * tc) * float(q) / float(nseg), t1 = tc + (1.0 - 2.0 * tc) * float(q + 1) / float(nseg);
    if (ncap > 0) { // 途中で切る骨(JS が 出す区間を 2つまで 書く): この小片を 出す区間で切りつめる。どちらにも入らなければ 出さない
      vec4 iv = gkT(5120 + e);
      float u0 = max(t0, iv.x), u1 = min(t1, iv.y);
      if (u1 - u0 < 1e-5) { u0 = max(t0, iv.z); u1 = min(t1, iv.w); }
      if (u1 - u0 < 1e-5) return o;
      t0 = u0; t1 = u1;
    }
    vec3 p0, p1, e0, e1; float q0, q1;
    e3P3(a, b, t0, p0, e0, q0); e3P3(a, b, t1, p1, e1, q1);
    float z0 = D - p0.z, z1 = D - p1.z;
    if (min(q0, q1) < 4e-4 || min(z0, z1) < ZN) return o;
    float zm = 0.5 * (z0 + z1), fgm = smoothstep(uE3F.x, uE3F.y, zm);
    if (fgm > 0.98) return o;
    float sd0 = e3Gr(p0), sd1 = e3Gr(p1);
    if (uE3J.w > 0.0 && min(sd0, sd1) > uE3J.w) return o; // 奥(deep): 線が消えきった先の小片は 出さない
    if (uE3O.w > 0.5 && hsh(uint(e) * 131U + uint(q) * 17U + 3U) < smoothstep(uE3M.z, uE3M.w, F * uE3C.w * abs(1.0 / zm - 1.0 / uE3C.z))) return o; // ピントの外で ほどける(比べる用)
    bool hi = aQ.x > 0.0;
    vec2 S0 = e3S(p0), S1 = e3S(p1);
    vec2 d0 = vec2(e0.x, -e0.y) * z0 + vec2(p0.x, -p0.y) * e0.z, d1 = vec2(e1.x, -e1.y) * z1 + vec2(p1.x, -p1.y) * e1.z;
    float kc = 1.0;
    if (lv > 0) { // 入れ子の写し: 芯の点のまわりの 輪(半径 A×R〜A×R/縮み)を、芯の点を中心に 縮み^lv ÷ A 倍にして 穴の中へ(lv 段めは 半径 R×縮み^lv〜R×縮み^(lv−1))。小片の真ん中で決める
      float rs = length(0.5 * (S0 + S1) - uE3K.xy); if (rs < uE3J.x * uE3K.w || rs > uE3J.x * uE3K.w / uE3K.z) return o; // 写すのは 半径 A×R 〜 A×R/縮み の輪の中の小片だけ
      kc = pow(uE3K.z, float(lv)) / uE3K.w; S0 = uE3K.xy + (S0 - uE3K.xy) * kc; S1 = uE3K.xy + (S1 - uE3K.xy) * kc;
    }
    float L0 = length(d0), L1 = length(d1);
    vec2 T0 = L0 > 1e-9 ? d0 / L0 : vec2(1.0, 0.0), T1 = L1 > 1e-9 ? d1 / L1 : vec2(1.0, 0.0), T = hi ? T1 : T0;
    float cr = T0.x * T1.y - T0.y * T1.x, dt = dot(T0, T1);
    if (dt < 0.0) return o;
    vec2 S = hi ? S1 : S0; float z = hi ? z1 : z0, wq = hi ? q1 : q0;
    float wt = F * uE3P.x / wq / z, wl = uE3O.x * (1.0 - 0.5 * smoothstep(uE3F.x, uE3F.y, z));
    if (uE3J.w > 0.0) { float sd = hi ? sd1 : sd0; wt *= kc * (1.0 - smoothstep(uE3J.y, uE3J.z, sd)); wl *= max(1.0 - smoothstep(uE3J.z, uE3J.w, sd), 0.04); } // 奥(deep): 芯より奥は 筒が細って 線 1本に、線も細って消える。写しは 縮めた幅(線 1本)
    float H = (wt < wl ? wl + wt * wt / wl : wt + wl) + 0.5; // 2本の縁が寄って 1本になった奥の骨は、線 1本ぶんの太さへ(太さの段は 2つ: 縁の線と、2本が重なった線)
    if (hide && uE3S.x + abs(uE3S.y) + uE3S.z > 0.0) {
      // 陰影(第4版): 画素シェーダーへ、筒の上の座標(骨に沿う位置 = 骨の半径の何倍か・骨の番号)、半分の幅、光の向きと 筒の 横・手前の向きの内積、奥行きを渡す。光は 左上の手前から 1つ
      vec3 pp = hi ? p1 : p0, ax = normalize(hi ? e1 : e0), dv = normalize(pp - vec3(0.0, 0.0, D)), cx = cross(ax, dv);
      vec3 u3 = cx / max(length(cx), 1e-5), v3 = cross(ax, u3);
      if (dot(v3, dv) > 0.0) v3 = -v3;
      if (dot(vec2(u3.x, -u3.y), vec2(-T.y, T.x)) < 0.0) u3 = -u3;
      o.uv = vec2((hi ? t1 : t0) * E3OM / uE3P.x, float(e));
      // 光の来る向き。2 = 視線ごとに決まった向き(2026-12-01 本人「光の位置関係の問題で 右半分に影がないの 妙」): 視点が 骨組みの中にあって 画角が広いので、空間に固定した 左からの光では、
      //   画面の右側の骨は 光の当たる側を こちらへ向け、影の側が 裏へ回って見えなかった。光の向きを「その骨を見る視線」に対して決める(右・上・手前の成分)と、画面のどこの骨でも 同じ側(右下)に 影が見える。
      //   1 = 入れ子の芯(落とした先の空間の原点)に置いた点の光 / 0 = 視点の座標で決まった向きの 平行の光
      vec3 fz3 = -dv, rx3 = normalize(cross(vec3(0.0, 1.0, 0.0), fz3)), uy3 = cross(fz3, rx3);
      vec3 LL = uE3U.x > 1.5 ? normalize(uE3L.x * rx3 + uE3L.y * uy3 + uE3L.z * fz3) : uE3U.x > 0.5 ? normalize(-pp) : uE3L.xyz;
      o.tint = vec3(wt, dot(u3, LL), dot(v3, LL));
      // 筒が こちらを向いて 縮んで見える度合い(骨に沿う 1 単位が 画面で何 px か ÷ 半分の幅)を、小片の端ごとに 求めて渡す(2026-12-02)。
      //   前は 画素シェーダーが 小片ごとの 画面の微分から出していて、小片(三角形)ごとに 一定の値になり、手前へ伸びる太い骨の上で 影の粒が 段になって 急に濃くなった
      float tt5 = hi ? t1 : t0, hh5 = 2e-3; vec3 pa5, pb5, da5; float qa5;
      e3P3(a, b, tt5 - hh5, pa5, da5, qa5); e3P3(a, b, tt5 + hh5, pb5, da5, qa5);
      float fsV = length(e3S(pb5) - e3S(pa5)) / (2.0 * hh5) * uE3P.x / E3OM / max(wt, 1e-3);
      o.lineCol = vec3(clamp((z - uE3W.z) / max(uE3W.w - uE3W.z, 1e-4), 0.0, 1.0), H - 0.5, fsV);
      if (uE3S.w > 0.5 && wt > uE3T.z) H += 0.5 * wt; // こぼす時は、台形を 骨の半径の半分だけ 外へ広げる
    }
    float Rc = length(S1 - S0) / max(abs(atan(cr, dt)), 1e-5);
    float Hv = aQ.y * cr > 0.0 ? min(H, 0.95 * Rc) : H;
    o.corner = vec3(S + vec2(-T.y, T.x) * Hv * aQ.y, 0.0); o.centre = vec3(S, 0.0);
    o.shape = vec2(H, wt - wl); o.round = hide ? 7.0 : 5.0;
    o.col = D_PAPER; gE3z = hide ? e3Z(z + 3.0 * float(lv)) : 0.0; // 写しは 本当の骨より 奥に置く
  } else if (q < nseg + nrq) { // 筒の輪切りの輪(手前の骨だけ。見える側の半分)
    int ri = (q - nseg) / 8, sg = (q - nseg) - ri * 8;
    vec3 p, dp; float wq;
    e3P3(a, b, tc + (1.0 - 2.0 * tc) * (float(ri) + 0.5) / float(nrq / 8), p, dp, wq);
    if (wq < 4e-4 || D - p.z < ZN * 2.0) return o;
    vec3 A = normalize(dp), dv = normalize(p - vec3(0.0, 0.0, D)), u3 = normalize(cross(A, dv)), v3 = cross(A, u3);
    if (dot(v3, dv) > 0.0) v3 = -v3;
    float rho = uE3P.x / wq, th0 = 3.14159265 * float(sg) / 8.0, th1 = 3.14159265 * float(sg + 1) / 8.0;
    vec3 P0 = p + rho * (cos(th0) * u3 + sin(th0) * v3), P1 = p + rho * (cos(th1) * u3 + sin(th1) * v3);
    vec2 S0 = e3S(P0), S1 = e3S(P1), dd = S1 - S0; float L = length(dd); vec2 T = L > 1e-6 ? dd / L : vec2(1.0, 0.0);
    bool hi = aQ.x > 0.0;
    float H = uE3O.x + 0.5;
    o.corner = vec3((hi ? S1 + T * 0.3 : S0 - T * 0.3) + vec2(-T.y, T.x) * H * aQ.y, 0.0); o.centre = vec3(hi ? S1 : S0, 0.0);
    o.shape = vec2(H, -1.0); o.round = 5.0;
    o.col = D_PAPER; gE3z = hide ? e3Z(D - (hi ? P1.z : P0.z)) - 0.003 : 0.0;
  } else if (q < nseg + nrq + ncap) { // 切り口の丸い頭(継ぎ目の始末と同じ 2枚: 輪郭つきの丸を 少し奥に、地の色の丸を 少し手前に)
    int c = q - nseg - nrq, sl = c / 2;
    vec4 iv = gkT(5120 + e);
    float tcut = sl == 0 ? iv.x : sl == 1 ? iv.y : sl == 2 ? iv.z : iv.w;
    bool okc = sl < 2 ? iv.y > iv.x : iv.w > iv.z;
    if (!okc || tcut < 1e-4 || tcut > 0.9999) return o; // 骨の端(頂点)には 置かない(継ぎ目が 受け持つ)
    vec3 p, dp; float wq;
    e3P3(a, b, tcut, p, dp, wq);
    float z = D - p.z; if (wq < 4e-4 || z < ZN) return o;
    vec2 S = e3S(p);
    float rr = uE3P.x / wq, R = F * rr / z, wl = uE3O.x, H = R + wl + 0.5;
    if (S.x < -H || S.y < -H || S.x > uView.x + H || S.y > uView.y + H) return o;
    o.centre = vec3(S, 0.0); o.col = D_PAPER;
    bool front = c - sl * 2 == 1;
    if (!hide) { if (front || R < 2.0 * wl) return o; o.shape = vec2(H, R - wl); o.round = 6.0; gE3z = 0.0; }
    else if (front) { H = R - wl; if (H < 0.4) return o; o.shape = vec2(H, H); o.round = 9.0; gE3z = e3Z(z - 1.5 * rr); vec3 LL = uE3U.x > 1.5 ? uE3L.xyz : uE3U.x > 0.5 ? normalize(-p) : uE3L.xyz; o.uv = vec2(0.0, 3000.0 + float(e * 4 + sl)); o.tint = vec3(H, LL.xy); o.lineCol = vec3(clamp((z - uE3W.z) / max(uE3W.w - uE3W.z, 1e-4), 0.0, 1.0), LL.z, 0.0); }
    else { if (R < 2.0 * wl) return o; o.shape = vec2(H, R - wl); o.round = 8.0; gE3z = e3Z(z + 1.5 * rr); }
    o.corner = vec3(S + aQ * H, 0.0);
  } else { // ピントの外で 縁から散る粒(比べる用)
    if (uE3O.w < 0.5) return o; // 粒を使わない時、組の余りの枚数が 粒になって 宙に点が出ていた
    int gi = q - nseg - nrq, ng = nq - nseg - nrq;
    uint hb = uint(e) * 7919U + uint(gi) * 31U;
    vec3 p, dp; float wq;
    e3P3(a, b, (float(gi) + hsh(hb + 1U)) / float(ng), p, dp, wq);
    float z = D - p.z;
    if (wq < 4e-4 || z < ZN || hsh(hb + 6U) < smoothstep(uE3F.x, uE3F.y, z)) return o;
    vec2 S = e3S(p), dS = vec2(dp.x, -dp.y) * z + vec2(p.x, -p.y) * dp.z; float L = length(dS); vec2 T = L > 1e-9 ? dS / L : vec2(1.0, 0.0);
    float wt = F * uE3P.x / wq / z, sb = F * uE3C.w * abs(1.0 / z - 1.0 / uE3C.z);
    float r1 = hsh(hb + 2U), r2 = hsh(hb + 3U) * 6.2831853, r3 = hsh(hb + 4U), r4 = hsh(hb + 5U);
    vec2 P = S + vec2(-T.y, T.x) * wt * (r3 < 0.5 ? -1.0 : 1.0) + vec2(cos(r2), sin(r2)) * min(sb * uE3F.w, uE3P.w) * pow(r1, 0.75);
    float ga = uE3M.y * (0.8 + 0.4 * r4);
    if (P.x < -3.0 || P.y < -3.0 || P.x > uView.x + 3.0 || P.y > uView.y + 3.0) return o;
    o.corner = vec3(P + aQ * ga, 0.0); o.centre = vec3(P, 0.0); o.shape = vec2(ga); o.round = 1.0;
    o.col = D_PAPER; gE3z = hide ? e3Z(z) : 0.0;
  }
  return o;
}
#endif
O sDev(){
  float t = uDev.x;
  // 34.5〜42.5秒に、機材の立体の場面を差し込んだ。その先は、差し込む前の時刻(tt = t − 8)で動く。
  float tt = t < 42.5 ? t : t - 8.0;
  float first = 1.0 - step(0.5, uDev.y);
  int NG = ${NU} * NVi - 4096;
  dvCamP = dCamPath(t);
  float camYf = 0.0; // 植物の場面で 見る位置が落ち着く先(縦長だけ。下の dvCamY の、27.0〜29.5秒の移りを除いた値)
  // 2026-11-29: 縦長の画面では、指を追う回り込み(±0.5 rad)で 奥と手前の株が画面の幅ほども動き、頭が見出しにかかった。植物の間だけ 4割に弱める
  if (uView.y > uView.x * 1.3 && uFlat < 0.5) {
    dvTiltK = 1.0 - 0.6 * dsm(26.0, 28.5, t) * (1.0 - dsm(34.4, 36.4, t));
    camYf = uView.y * 0.3 * (1.0 - dsm(34.4, 36.0, t));
    dvCamY = uView.y * 0.3 * dsm(27.0, 29.5, t) * (1.0 - dsm(34.4, 36.0, t)); // 2026-11-29: 縦長では、植物が伸びる間 見る位置を上げて地面を下端へ(下の3割が空いていた)。綿毛が飛んで真上から見るまでに戻す
  }
  if (gI >= NG) return dPaper(t, first, NG);
  float cnt = dCnt();
  dvValid = gR1.w > 0.5 && gAge < cnt;
  float q = dvValid ? gAge / cnt : h1;
  dvK = min(DK - 1, int(q * float(DK)));
  dvA1 = hsh(uint(gI) * 2U + 101U); dvA2 = hsh(uint(gI) * 5U + 7U); dvA3 = hsh(uint(gI) * 11U + 3U);
  dvTh = dvA1 * 6.2831853; dvTt = dvA2;
  float kt = dsm(17.5, 20.0, t);
  dvCk = dDropC(dvK, floor(uTime * 12.0) / 12.0, kt);
  dvRk = dDropR(dvK);
  dvS = dvValid ? gAge / cnt : 0.5;
  float dvW = 0.3 + 3.3 * pow(sin(3.14159 * dvS), 0.6) * (0.72 + 0.28 * sin(dvS * 11.0 + 1.3)); // 筆の太さ: 端は細く、途中で太さが揺れる(最も太い所で約37px。REF 11 の筆画)
  dvLine = gP + gT * (gFr - 0.5) * uDp + gN * gV * 5.2 * dvW;
  if (t < 1.2) {
    // 帯 → 墨の線: 帯の面のまま細くなり、写真が墨になる
    float b01 = dsm(0.0, 1.2, t);
    DP L = dLine();
    O o = base();
    o.corner = mix(gX0, dCorner(L), b01); o.centre = mix(gC0, L.c, b01);
    o.tex = 1.0 - dsm(0.0, 0.5, t); o.col = D_INK; o.shape = L.hs; o.round = 0.0;
    float sc0 = gR1.w * smoothstep(0.0, 0.16, uTime - gR1.z) * smoothstep(Mf, Mf - 22.0, gAge);
    o.gate = mix(sc0, dvValid ? 1.0 : 0.0, b01);
    return dPush(o, 1.0);
  }
#ifdef VS_FIRST
  return base(); // 最初の場面用の頂点シェーダー(軽量化 2026-11-30): 1.2秒から先の場面は入れない。その前に、全部入りのシェーダーへ切り替わる(JS の vsSwitch)
#else
#ifdef END3D
  if (tt >= 64.0 && tt < 76.0) { if (uE3M.x > 2.5) return e3Cell3(); if (uE3M.x > 1.5) return e3Cell2(); return e3Cell(); } // 網の場面(72.0〜84.0秒)を、120胞体の骨組みに差し替える(?end=3d の時だけ。切りで入って 切りで出る)
#endif
  DP A, B; float b = 0.0; float push = 0.35; float wk = 1.0; float wr = 60.0; dvHy = 0.0;
  dvWeb = dvA1 < 0.35; // 粒の35%が網の直線(約2.7万本)
  if (uGlyphN.w > 0.5 && t < 5.0) { // 描いた線 → 筆文字「林」(1.2〜2.1秒)→ 輪郭を結ぶ網(〜3.6秒)→ しずくへ
    if (t < 2.1) { A = dLine(); B = dGlyph(t); b = dsm(1.2 + dvA2 * 0.5, 1.6 + dvA2 * 0.5, t); }
    else if (t < 3.6) { A = dGlyph(t); B = A; }
    else { A = dGlyph(t); B = dDrop(0.0); b = dsm(3.6 + dvA2 * 0.8, 4.3 + dvA2 * 0.6, t); }
    push = 0.0; wk = 0.6;
  }
  else if (dvWeb && t < 5.0) { A = dWeb(t); if (t < 3.6) B = A; else B = dDrop(0.0); b = dsm(3.6 + dvA2 * 0.8, 4.3 + dvA2 * 0.6, t); push = 0.0; wk = 0.6; } // 網は、少し遅れて しずくへ縮む
  else if (t < 2.2) { A = dLine(); B = A; }
  else if (t < 4.2) { A = dLine(); B = dDrop(0.0); b = dsm(2.2 + dvA2 * 0.7, 3.5 + dvA2 * 0.7, t); }
  else if (t < 7.5) { A = dDrop(0.0); B = A; }
  else if (t < 9.5) { A = dDrop(0.0); B = dSand(); b = dsm(7.5 + dvA3 * 0.6, 8.9 + dvA3 * 0.6, t); } // しずくが崩れて、砂が紙いっぱいに眠る
  else if (t < 11.0) { A = dSand(); B = dChl(t, 0.0); b = dsm(9.5, 11.0, t); push = 0.0; wk = 0.5; } // 紙が鳴りはじめる
  else if (t < 17.5) { A = dChl(t, 0.0); B = A; push = 0.0; wk = 0.2; } // 2026-11-28: 指で歪ませるのを弱めた(以前 0.5)。叩く・鳴らし続ける・回すが主役
  else if (t < 21.0) { A = dChl(t, kt); B = dGrass(t, kt); b = dsm(19.5 + dvA2 * 0.9, 20.1 + dvA2 * 0.9, t); push = 0.0; wk = 0.6; } // 粒ごとに少しずつ(全部が同時に飛ぶと、暗い途中の粒だけの空の画面になった) // 紙が傾いて青く焼け、白く抜けた砂が芽になる
  else if (t < 27.0) { A = dGrass(t, kt); B = A; push = 0.0; wk = 0.12; } // 2026-11-28: 歪ませる押しは弱く(以前 0.5)。芽は風の場(ばね)と、タップの衝撃の輪で動く
  else if (t < 30.5 && uJoinOld < 0.5 && uJoinPrev > 0.5) { // (?join=prev)2026-11-30: 毛は つむじに巻き込まれて渦の中心へ消え、粒は自分の株の根から出る(dGrass の終わりの説明)
    A = dGrass(t, kt); float ws = dvWhS, te = dvWhTe; B = dPlant(t, kt);
    if (ws > 0.999) A = dDot(dCam(dvPlantR, kt), vec2(0.0), 1.0, B.col);
    b = dsm(te, te + 0.45, t); push = 0.0; wk = 0.8;
  }
  else if (t < 30.5 && uJoinOld < 0.5) { // 2026-12-01(直し 2。dGrass の前の説明): 毛は 27.0秒の見る位置のまま その場で引っ込み、植物は 落ち着く先の見る位置で その場に立つ
    float cy0 = dvCamY, cp0 = dvCamP;
    dvJnY = camYf; dvJnP = cp0;
    if (t < 29.3) { // 毛は 28.8秒までに消え、粒は 29.25秒までに 自分の株へ入り終える。その後は 植物だけを計算する
      dvCamY = 0.0; dvCamP = uFlat > 0.5 ? 1.5707963 : 1.2; // 毛の側: 見る位置を止める(下げない・寝かせない)
      A = dGrass(t, kt); float ws = dvWhS, te = dvWhTe;
      dvCamY = dvJnY; dvCamP = cp0;                          // 植物の側: 下げ終わった位置(見る角度は これまでどおり 30.5秒まで寝ていく)
      B = dPlant(t, kt);
      if (ws > 0.999) A = dDot(dCam(dvPlantR, kt), vec2(0.0), 1.0, B.col);
      b = dsm(te, te + 0.45, t);
    } else { dvCamY = dvJnY; B = dPlant(t, kt); A = B; b = 1.0; }
    dvCamY = cy0;
    push = 0.0; wk = 0.8;
  }
  else if (t < 30.5) { A = dGrass(t, kt); B = dPlant(t, kt); b = dsm(27.0 + dvA2 * 2.3, 28.1 + dvA2 * 2.3, t); push = 0.0; wk = 0.8; } // 1粒の移りは短く、粒ごとにずらす(途中の暗い粒ばかりの画面にしない)
  else if (t < 34.5 || (uObjOn < 0.5 && t < 42.5)) { A = dPlant(t, kt); B = A; push = 0.0; wk = 0.1 + 0.3 * dvHy * dvHy; wr = 100.0; } // 2026-11-28: 茎は風の場で しなる(以前 0.3 + 1.2·dvHy²) // 上ほど、なぞった向きへ しなる(花の頭が ちぎれないよう、広く効かせる)
  else if (t < 36.0) { A = dPlant(t, kt); B = A; push = 0.0; wk = 0.0; } // 焼きついた影(フォトグラム)と、綿毛が飛んでいくのを見せる
  // 2026-11-28 本人「無理に繋がないほうがいい」: 植物 → 機材は切る(以前は、影が立ち上がって機材に組み上がった。もやの塊に見えた)。機材は稜線が引かれて描き上がる
  else if (t < 39.5) { A = dObj(t, kt, 0.0); B = A; push = 0.0; wk = 0.0; }
  else if (t < 42.5) { A = dObj(t, kt, 3.14159 * dsm(39.5, 42.3, t)); B = A; push = 0.0; wk = 0.0; } // 4次元の向きへ半回転 → 鏡の形
  else if (tt < 39.0) { if (uObjOn > 0.5) A = dObj(t, kt, 3.14159); else if (dvA3 < 0.38) A = dPlant(t, kt); else A = dPlant(tt, kt); B = d4D(tt); b = step(35.0, tt); push = 0.0; wk = 0.0; } // 2026-11-28: 鏡になった機材を ひと息見せて、4次元の迷路へ切る(以前は、粒が飛んで移った)
  else if (tt < 46.0) { A = d4D(tt); B = A; push = 0.0; wk = 0.6; wr = 80.0; }
  else if (tt < 49.0) { // 2026-11-28(監査: 迷路の粒が管へ飛ぶ途中が、点の散らばりに見えた): 迷路から管へは切り、管は 何もない所から 伸びていく(まだ伸びていない所の粒は出さない)
    A = dTubes(tt); B = A; float gr = dsm(45.5, 48.4, tt) * 1.15;
    if (gr < fract(dvTu - uTubeF.w)) { A.hs = vec2(0.0); B.hs = vec2(0.0); } // 2026-12-01: 伸びはじめる所(uTubeF.w)から順に出す(以前は いつも管の頭 = 0 から)
    push = 0.0; wk = 0.5 * uTubeF.z; wr = 80.0; // 2026-11-30: 指の跡で粒が押される(歪む)のは やめた(?tube=old で以前のまま)
  }
  else if (tt < 52.0) { A = dTubes(tt); B = A; push = 0.0; wk = 0.5 * uTubeF.z; wr = 80.0; }
  else if (tt < 55.0) { A = dTubes(tt); B = dGal(tt); b = step(53.5, tt); push = 0.0; wk = 0.6 * b * uGalOld; wr = 90.0; } // 2026-11-28 本人「縄から宇宙につながる所が無理やり」: 管 → 銀河は、拍で切る(刷りの反転が戻る 61.5秒と同時)
  else if (tt < 64.0) { A = dGal(tt); B = A; push = 0.0; wk = 0.7 * uGalOld; wr = 100.0; }
  else if (tt < 64.0) { A = dGal(tt); B = A; push = 0.0; wk = 0.7 * uGalOld; wr = 100.0; }
  else if (tt < 67.0) { // 2026-11-28(監査: 束の線が円へ飛ぶ途中が、乱れた線の交差に見えた): 銀河 → 網は、刷りの反転(72秒)で切る。網は、大きな円から先に、その場に現れる(飛ばない)
    A = dGask(tt); B = A; float rk = sqrt(gkRank);
    if (tt < 63.85 + rk * 1.5 + dvA2 * 0.15) { A.hs = vec2(0.0); B.hs = vec2(0.0); } // 2026-11-29: 大きな円は切った瞬間から出す(72秒が真っ白、との監査)。以前 64 + rk·2.2
    push = 0.0; wk = 0.0; wr = 130.0;
  }
  else if (tt < 76.0) { A = dGask(tt); B = A; push = 0.0; wk = uGkF.x < -0.5 || uGaskN.x > -0.5 ? 0.35 : 0.0; wr = 150.0; } // 2026-11-30: 指の跡で輪が曲がるのは やめた(指の下の円が割れる。gkHole)。?gask=prev と ?gask=old では 以前のまま ゆるく曲がる
  else if (tt < 79.0) { A = dGask(tt); B = dKSphere(tt); b = step(76.0, tt); push = 0.0; wk = 0.9 * b; wr = 140.0; } // 2026-11-28(監査: 網の帯と球の流れが重なって乱れた): 網 → 球は、刷りが黒へ戻る 84秒で切る
  else if (tt < 91.0) { A = dKSphere(tt); B = A; push = 0.0; wk = 0.8; wr = 130.0; }
  else { A = dKSphere(tt); B = dLine(); b = dsm(91.0 + q * 1.8, 93.5 + q * 1.8, tt); push = 0.35 * b; wk = 0.8 * (1.0 - b) + b; } // 描いた順に、線が描き直される(描き直された墨の線は、はじめと同じく指で押し分けられる)
  if (b > 0.5) gCarLow = 0.0; // 機材から次の絵へ切った後は、ふつうに描く
  O o = base();
  bool crumble = tt >= 76.0 && tt < 79.0; // 網 → 球: まず帯がその場で点に砕け、それから飛ぶ(飛ぶ途中で白い棒にしない)
  float bp = crumble ? smoothstep(0.25, 1.0, b) : b, bs = crumble ? min(1.0, b * 4.0) : b;
  vec3 cA = dCentre(A), cB = dCentre(B);
  // 2026-11-30(つなぎ目の点検): クラドニ → 毛(19.5〜21秒)。砂の粒が、砂の位置から毛の根(別の場所の線の上)へ飛ぶ間、黒い面いちめんに暗い粒の霞がかかっていた。
  // 粒は飛ばさない: 砂は その場で小さくなって消え、毛の種は 線の上の自分の根で ふくらむ(どちらも節の線の上なので、線は そのまま残る)。以前の飛び方は ?join=old
  bool sink = uJoinOld < 0.5 && t >= 17.5 && t < 21.0;
  float sk = sink ? abs(1.0 - 2.0 * b) : 1.0;
  if (sink) bp = step(0.5, b);
  o.centre = mix(cA, cB, bp);
  o.corner = o.centre + mix(dCorner(A) - cA, dCorner(B) - cB, bs) * sk;
#ifdef STATE
  gStU = mix(dCornerQ(A, vec2(1.0, 0.0)) - cA, dCornerQ(B, vec2(1.0, 0.0)) - cB, bs) * sk;
  gStV = mix(dCornerQ(A, vec2(0.0, 1.0)) - cA, dCornerQ(B, vec2(0.0, 1.0)) - cB, bs) * sk;
#endif
  if (t >= 34.5 && t < 37.5 && dvA3 >= 0.38) { vec2 dr = vec2(60.0 + 70.0 * dvA1, -(50.0 + 80.0 * dvA3)) * sin(3.14159 * b); o.corner.xy += dr; o.centre.xy += dr; } // 綿毛が風に乗って、機材の形へ
  // 重なる(不透明)⇔ 光として足す、が入れ替わる所では、明るさを いったん落としてから入れ替える
  if (A.a != B.a) o.col = b < 0.5 ? A.col * (1.0 - b * 1.6) : B.col * (0.2 + 1.6 * (b - 0.5));
  else o.col = mix(A.col, B.col, b);
  if ((t >= 19.5 && t < 21.0) || (t >= 27.0 && t < 30.5 && uJoinOld > 0.5)) o.col *= 1.0 - 0.55 * sin(3.14159 * b); // 移る途中の粒は暗く(白い雲にしない)。粒ごとにずらしたので、暗くするのは控えめに(反転の版でも線が残る)
  o.alpha = b < 0.5 ? A.a : B.a;
  o.tex = 0.0;
  o.shape = mix(dShape(A), dShape(B), bs);
  o.round = mix(A.rnd, B.rnd, b);
  o.gate = 1.0;
  // 送りの印(?hint=1。2026-11-29 本人「たまに矢印出してもいいけど、最後まで見てほしい」): 1周の終わり(線が描き直されて紙に戻った後、101〜103.5秒)だけ、
  // 描き直された線から粒(1%弱)が抜けて、送りの帯(画面の下端)に墨の短い上向きの印を書く。下から上へ書かれ、少し上へ息をして、周の始まりの前に線へ戻る
  if (uHint.x > 0.5 && tt >= 92.9 && hsh(uint(gI) * 89U + 17U) < 0.006) {
    float u = hsh(uint(gI) * 97U + 5U), sd = hsh(uint(gI) * 101U + 11U) - 0.5;
    vec2 hc = vec2(uView.x * 0.5, uHint.y - uHint.z * 0.5 - 4.0 * (0.5 - 0.5 * cos(uTime * 3.2)));
    vec2 hp; vec2 hn;
    if (u < 0.5) { float k = u / 0.5; hp = hc + vec2(0.0, mix(16.0, -16.0, k)); hn = vec2(1.0, 0.0); }      // 軸: 下から上へ
    else if (u < 0.75) { float k = (u - 0.5) / 0.25; hp = hc + mix(vec2(0.0, -16.0), vec2(-12.0, -4.0), k); hn = normalize(vec2(-12.0, -12.0)); } // 左の払い
    else { float k = (u - 0.75) / 0.25; hp = hc + mix(vec2(0.0, -16.0), vec2(12.0, -4.0), k); hn = normalize(vec2(12.0, -12.0)); }           // 右の払い
    hp += hn * sd * 3.2; // 筆の太さ
    vec2 cc = uView * 0.5;
    DP ar = dDot(dCam(vec3(hp.x - cc.x, 6.0, hp.y - cc.y), 0.0), vec2(1.3), 0.0, D_INK);
    float ha = smoothstep(0.0, 0.35, tt - (93.0 + u * 0.8)) * (1.0 - smoothstep(95.0, 95.4, tt));
    vec3 c2 = dCentre(ar), oc = o.corner - o.centre, ac = dCorner(ar) - c2;
    o.centre = mix(o.centre, c2, ha);
    o.corner = o.centre + mix(oc, ac, ha);
#ifdef STATE
    gStU = mix(gStU, dCornerQ(ar, vec2(1.0, 0.0)) - c2, ha); gStV = mix(gStV, dCornerQ(ar, vec2(0.0, 1.0)) - c2, ha);
#endif
    o.col = mix(o.col, ar.col, ha);
    o.shape = mix(o.shape, dShape(ar), ha);
    o.round = mix(o.round, ar.rnd, ha);
  }
  vec2 wd = wk > 0.0 ? dWake(dScr(o.centre), wr) * wk : vec2(0.0);
  if (dvEnd > 0.5) wd *= b; // 網の線は 両端で掛けてある。しずくへ移った分だけ ここで掛ける
  o.corner.xy += wd; o.centre.xy += wd;
  return dPush(o, push);
#endif
}

#if defined(MB3) && !defined(VS_FIRST)
// (試作 ?sp=3。2026-12-04 本人「モーションブラーをさんこうにしてほしい」「固定の形のパーツのコピペのような見た目」→ 型を押す作りをやめた)
// 速さの面を作る: 粒ごとに、いまの位置(t)と 少し前の位置(t − uMb.y)を 同じ式で求め、その差(画面の上の動き)を、粒の通った道(いまの位置から 後ろへ)を覆う面に書く。
// 色も形も ここでは描かない。残像そのものは SP3_FS が、仕上がった絵(形の画素)を この速さに沿って なぞって作る(残像の形は 動いている物の形から できる)
void mbMain(){
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  vAlt = vec4(0.0); vRib = vec2(0.0); vShape = vec2(1.0);
  if (uMb2.z > 1.5 && hsh(uint(gI) * 37U + 11U) * uMb2.z >= 1.0) return; // 粒を 間引く(速さの面は なめらかなので、すべての粒は要らない)
  float t = uDev.x, tt = t < 42.5 ? t : t - 8.0;
  dvA1 = hsh(uint(gI) * 2U + 101U); dvA2 = hsh(uint(gI) * 5U + 7U); dvA3 = hsh(uint(gI) * 11U + 3U);
  dvTh = dvA1 * 6.2831853; dvTt = dvA2;
  DP A, P;
  for (int k = 0; k < 2; k++) { // いま(k = 0)と 少し前(k = 1)。場面の式を 1回だけ書き出す(2回 書くと シェーダーが大きくなり、検証環境で クラインの場面が描かれなくなった)
    DP X = dGal(k == 0 ? tt : tt - uMb.y);
    if (k == 0) { A = X; if ((A.seg > 0.5 ? A.hs.y : A.hs.x) <= 0.0) return; } else P = X;
  }
  if (length(A.e.xy - A.c.xy) > 24.0) return; // 長い線(束)は書かない(線の上で 動きが場所ごとに大きく違い、1つの速さで代表できない。束は 形が組み変わる動きで、流れる動きではない)
  float f = 0.5;
  vec2 h = mix(A.c.xy, A.e.xy, f), p = mix(P.c.xy, P.e.xy, f);
  vec2 wd = dWake(h, 100.0) * 0.7 * uGalOld; h += wd; p += wd; // 指で押し分けた分(いまのコマの形と同じ所)
  vec2 v = h - p; float L = length(v), W = uMb.z;
  if (L > uMb3.z) { v *= uMb3.z / L; L = uMb3.z; } // 長さの上限(カメラに近く 画面の端を速く横切る粒で、画面が残像で埋まらないように)
  vec2 fw = L > 1e-3 ? v / L : vec2(1.0, 0.0), nr = vec2(-fw.y, fw.x);
  float s = mix(-W, L + W, aQ.x * 0.5 + 0.5), d = aQ.y * W; // 粒の いまの位置の少し前 から 通った道の端の少し後 まで
  vec2 q = h - fw * s + nr * d;
  vAlt = vec4(1.0, v, 0.0); vRib = vec2(s, d); vShape = vec2(L, W);
  gl_Position = vec4(q.x / uView.x * 2.0 - 1.0, 1.0 - q.y / uView.y * 2.0, 0.0, 1.0);
}
#endif
O stateOf(int id){
  if (id == 0) return sBand();
#ifdef VS_FIRST
  return sDev(); // 最初の場面用: 帯(0)と 展開(48)のはじめだけ。ほかの番号が要る時は、その前に 全部入りへ切り替わる
#else
  if (id == 1) return sSolid();
  if (id == 2) return sParticle();
  if (id == 3) return sRelief();
  if (id == 4) return sRiso();
  if (id == 5) return sFilm();
  if (id == 6) return sStitch();
  if (id == 7) return sPixel();
  if (id == 8) return sScan();
  if (id == 9) return sGlitch();
  if (id == 10) return sSnake();
  if (id == 11) return sStamp();
  if (id == 12) return sVoxel();
  if (id == 13) return sDust();
  if (id == 14) return sFold();
  if (id == 15) return sBars();
  if (id == 16) return sThreads();
  if (id == 17) return sDepth();
  if (id == 18) return sReveal();
  if (id == 19) return sDrip();
  if (id == 20) return sFlow();
  if (id == 21) return sTube();
  if (id == 22) return sShatter();
  if (id == 23) return sCoil();
  if (id == 24) return sPile();
  if (id == 25) return sRipple();
  if (id == 26) return sPhoto3D();
  if (id == 27) return sBig();
  if (id == 29) return sGrain();
  if (id == 30) return sShards();
  if (id == 31) return sObjIri();
  if (id == 32) return sObjStick();
  if (id == 33) return sObjWrap();
  if (id == 34) return sGlass();
  if (id == 35) return sGlassLine();
  if (id == 36) return sGlassClear();
  if (id == 37) return sObjLine();
  if (id == 38) return sObjMorph();
  if (id == 39) return sMapLine();
  if (id == 40) return sEcho();
  if (id == 41) return sClifford();
  if (id == 42) return sHopf();
  if (id == 43) return sCone();
  if (id == 44) return sTess();
  if (id == 45) return sCity();
  if (id == 46) return sTwister();
  if (id == 47) return sSpawn();
  if (id == 48) return sDev();
  return sFrame();
#endif
}

#ifdef MB4
vec2 mbProj(vec3 wp, float zk){ const float F = 1500.0; vec2 ctr = uView * 0.5; return ctr + uCam + (wp.xy - ctr - uCam) * F / (F - wp.z * zk); }
// (?mb=1)速さの面: 粒の いまの中心(h)と 少し前の中心(p)の差を、粒の通った道(いまの位置から 後ろへ)を覆う面に書く。色も形も ここでは描かない(?sp=3 の mbMain と同じ形の面)
void mbVel(O A, O P, O F, float sc, bool skip){
  float zMain = gl_Position.z / gl_Position.w; // いまの粒の奥行き(ふつうの描画と同じ)。速さの面は 手前の物が 奥の物を隠す(2026-12-06 本人「動きと違う方向にブラー」= 輪の裏側の動きが 透けていた)
  if (uMq.x > 1.5) { vAlt = vec4(1.0, 0.0, 0.0, 0.0); vRib = vec2(0.5, 0.0); vShape = vec2(1.0); if (skip) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } // 奥行きだけ書く回: いまの粒の形のまま(間引いた粒は 書かない)
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  vAlt = vec4(0.0); vRib = vec2(0.0); vShape = vec2(1.0);
  if (skip || sc < 0.02 || max(A.shape.x, A.shape.y) < 1e-3 || max(P.shape.x, P.shape.y) < 1e-3) return; // 見えていない粒・いま現れた粒は 書かない
  float zk = smoothstep(0.0, 1.4, uPart > 0.5 ? uPartT + float(uPart > 1.5) * 9.0 : 0.0);
  vec2 h = mbProj(A.centre, zk);
  gMbK = 1.0; vec2 p = mbProj(P.centre, zk), pc = mbProj(P.corner, zk); gMbK = 0.0; // 少し前の形は 少し前の視点で 画面へ(指で動く視点・機材の回りも 動きに入れる)
  // 揺れているだけの粒(砂のクラドニの線など): 少し前との差を 何倍にもすると、その場の揺れが 長い残像になった(2026-12-06 本人「動いていないのにブラー」)。
  // 露光の全部 前の位置まで 実際に どれだけ動いたか(fl)で、長さを抑える(揺れは 行って戻るので 小さい。まっすぐ・回る動きは そのまま)
  bool fOk = uMq4.y > 0.5 && max(F.shape.x, F.shape.y) > 1e-3;
  gMbK = uMq4.x; vec2 pf = mbProj(F.centre, zk), pcf = mbProj(F.corner, zk); gMbK = 0.0;
  float r0 = length(mbProj(A.corner, zk) - h) * sc;
  if (r0 > uMq3.z) {
    if (uMq3.w < 0.5) return; // 長い線は書かない(?sp=3 と同じ。1本の線の上で 動きが場所ごとに大きく違い、1つの速さで代表できない)
    // (2026-12-06 本人「3Dオブジェクトはブラーでてない」)長い線も書く: 線の この端の いまの位置と 少し前の位置を結んで、線が通った面を覆う(端ごとに 速さが違ってよい = 回る線)
    vec2 en = h + (mbProj(A.corner, zk) - h) * sc, ep = p + (pc - p) * sc;
    vec2 ve = (en - ep) * uMq2.w; float Le = length(ve);
    if (fOk) { float lf = (length(en - ep) + length(ep - (pf + (pcf - pf) * sc))) * uMq2.w / uMq4.x * 1.3; if (Le > lf) { ve *= lf / max(Le, 1e-4); Le = lf; } } // 実際に通った道のり(いま→少し前→露光の始め)より 長くしない
    if (fOk) { vec2 c = (en - (pf + (pcf - pf) * sc)) * uMq2.w / uMq4.x; float Lc = length(c); if (Lc > Le) { ve = c; Le = Lc; } } // 止まりかけは 露光の間に動いた分を残す(縮んで消える)
    if (uMq4.z > 0.5) { vec2 ax = en - h; float la = length(ax); if (la > 1e-3) { ax /= la; ve -= dot(ve, ax) * ax; Le = length(ve); } } // 線が 線に沿って滑る分は 目に見えない(線は止まって見える)ので 残像にしない
    if (Le < 0.5 || Le > uMq2.y * uMq3.y) return;
    if (Le > uMq2.y) { ve *= uMq2.y / Le; Le = uMq2.y; }
    vec2 q = aQ.y < 0.0 ? en + ve / Le * uMq2.x : en - ve - ve / Le * uMq2.x;
    vAlt = vec4(1.0, ve, 0.0); vRib = vec2(0.5, 0.0); vShape = vec2(1.0, 1.0);
    gl_Position = vec4(q.x / uView.x * 2.0 - 1.0, 1.0 - q.y / uView.y * 2.0, zMain, 1.0);
    return;
  }
  float r = min(r0, uMq3.x); // 粒の大きさ
  vec2 v = (h - p) * uMq2.w; float L = length(v);
  // (2026-12-07 本人「速い速度で動かすと、軌跡ではないところにブラーが出る」)いまの速さを 露光の長さぶん まっすぐ後ろへ伸ばすと、急に動き出した粒・曲がる粒では
  //   粒が 実際には いなかった所まで 残像が伸びる。実際に通った道のり(いま→少し前→露光の始め)より 長くしない。全場面で
  if (fOk) { float lf = (length(h - p) + length(p - pf)) * uMq2.w / uMq4.x * 1.3; if (L > lf) { v *= lf / max(L, 1e-4); L = lf; } }
  // (2026-12-07 本人「普通 短くなって減衰して消えないか」)止まりかけた粒は、いまの速さでは 残像が ぱっと消える。露光の間に 実際に動いた分(露光の始め → いま)は 残す。
  //   止まると 露光の始めが 追いついてくるので、残像は 後ろから 縮んで消える(本物のカメラと同じ)
  if (fOk) { vec2 c = (h - pf) * uMq2.w / uMq4.x; float Lc = length(c); if (Lc > L) { v = c; L = Lc; } }
  // 細長い粒(線の切れ端): 線に沿って滑る分は 目に見えない(2026-12-06 本人「出方として変」= 4次元の輪の網目が 切る面の動きで 線に沿って流れ、網目に沿った長い筋と ぼやけた面になっていた)。線に直角の分だけ残す
  if (uMq4.z > 0.5 && A.shape.x > 2.5 * A.shape.y) { vec2 ax = mbProj(A.corner, zk) - h; ax -= vec2(0.0); float la = length(ax); if (la > 1e-3) { ax /= la; v -= dot(v, ax) * ax; L = length(v); } }
  if (L < 0.5 || L > uMq2.y * uMq3.y) return; // 止まっている粒 / 場面の切り替わりで 飛んだ粒
  if (L > uMq2.y) { v *= uMq2.y / L; L = uMq2.y; }
  float W = uMq2.x + r;
  vec2 fw = v / L, nr = vec2(-fw.y, fw.x);
  float s = mix(-W, L + W, aQ.x * 0.5 + 0.5), d = aQ.y * W;
  vec2 q = h - fw * s + nr * d;
  vAlt = vec4(1.0, v, 0.0); vRib = vec2(s, d); vShape = vec2(L, W);
  gl_Position = vec4(q.x / uView.x * 2.0 - 1.0, 1.0 - q.y / uView.y * 2.0, zMain, 1.0);
}
#endif
void main(){
#ifdef STATE
  gI = gl_VertexID;
#else
  gI = gl_InstanceID;
#endif
#ifdef MB4
  // (軽さ 2026-12-07)速さの面・奥行きだけの回で 間引く粒は、何も求めずに ここで終える(前は 形の式の残りを全部通してから捨てていた。Mac で 1回あたり 約2ms)
  if (uMq.x > 0.5 && ((uMq2.z > 1.5 && hsh(uint(gI) * 37U + 11U) * uMq2.z * (uMq.x > 1.5 ? 0.5 : 1.0) >= 1.0) || gI >= ${NU} * NVi - 4096)) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vAlt = vec4(0.0); vRib = vec2(0.0); vShape = vec2(1.0); return;
  }
#endif
  gIu = gI / NVi; gIv = gI - gIu * NVi;
  gJ = gIu / 2; gFr = float(gIu - gJ * 2) * 0.5 + 0.25;
  gV = (float(gIv) + 0.5) / float(NVi) - 0.5;
  vec4 r0 = texelFetch(uPath, ivec2(gJ, 0), 0);
  gR1 = texelFetch(uPath, ivec2(gJ, 1), 0);
  gR2 = texelFetch(uPath, ivec2(gJ, 2), 0);
  gAge = mod(uK - 1.0 - float(gJ), Mf);
  gHd = gAge / Mf;
  h1 = hsh(uint(gI)); h2 = hsh(uint(gI) + 7919U); h3 = hsh(uint(gI) * 3U + 17U);
  gP = r0.xy; gT = r0.zw;

  // まだ描かれていない面は、ペン先に しまってある。
  if (gR1.w < 0.5) { gP = uPen.xy; gT = vec2(1.0, 0.0); }
  gN = vec2(-gT.y, gT.x);

  // この1枚が、いま どの表現と どの表現の間にいるか。
  float f = fract(uPhase);
  float x = clamp((f - HOLD) / (1.0 - HOLD), 0.0, 1.0);
  int sty = int(uSty + 0.5);
  float w;
  float keep = 1.0;
  if (sty == 1) w = smoothstep(gHd * 0.6, gHd * 0.6 + 0.4, x);
  else if (sty == 2) w = smoothstep(0.47, 0.53, x);
  else if (sty == 3) { float dd = distance(gP, uPen.xy) / max(uView.x, uView.y); w = smoothstep(dd * 0.75, dd * 0.75 + 0.3, x); }
  else if (sty == 4) {
    // 描いた先から: いまある帯は、前の表現のまま変えない。切り替わったあとに描いた分だけが、次の表現で出てくる。
    // 古い帯は、新しく描いた分だけ、いちばん古い所から巻き取られる。
    // 継ぎ目: 切り替わった所で ぶつ切りにしない。切り替わってから RAMP の跡ぶんは、前の表現から次の表現へ、帯に沿って少しずつ変わる。
    float idx = uNew - gAge; // 切り替わってから何番目の跡か(負なら、切り替わる前の跡)
    // 変わり具合は、面ごとではなく、面の四隅ごとに決める(となりの面と同じ値になるので、段々にならず、絵もずれない)。
    w = smoothstep(0.0, RAMP, idx + (gFr - 0.5) + aQ.x * 0.25);
    if (idx < RAMP) {
      // 前の帯と継ぎ目は、新しく描いた分だけ、いちばん古い所から巻き取られる。
      float rank = clamp((RAMP - idx) / max(1.0, uOld + RAMP), 0.0, 1.0); // 0 = 次の表現になりきる所、1 = いちばん古い
      float e = 1.0 - uRet * 1.1;
      keep = 1.0 - smoothstep(e, e + 0.1, rank);
    }
  }
  else {
    // 入れ替えた並びでは、面ごとの ばらつきを ほとんど無くす(変わり目が、帯の上を1本の線として走る)。
    float jit = mix(0.28, 0.03, uSharp);
    w = clamp(x * (1.0 + SP) - SP * ((1.0 - jit) * gHd + jit * h1), 0.0, 1.0); w = w * w * (3.0 - 2.0 * w);
  }
  float bulgeK = sty == 0 ? 1.0 : (sty == 3 ? 0.5 : (sty == 1 ? 0.25 : 0.0)); // 4 は 0(散らさない)
  // ガラスの立体(34)との行き来は、「変形」にする: 変わり具合を 面ごとではなく 四隅ごとに決め、帯に沿って なめらかに進める。
  // 面が ばらばらにならず、帯が ひと続きのまま 曲がって、立体になる(本人 2026-11-25:「帯から変形とかがいいな」)。
  // 2026-11-29(本人「急に四角で帯と繋がりよくない」の本当の原因): 帯 → 展開の移りで、紙の升目(最後の 4096)も帯の形と混ぜていたので、
  // 帯の形と升目の間の大きさの灰色の升目が画面いっぱいに並び、モザイクに見えた。紙の升目は混ぜずに、はじめから升目のまま(黒)で敷き、展開の時刻で一様に現像する
  if (int(uTo + 0.5) == 48 && int(uFrom + 0.5) != 48 && gI >= ${NU} * NVi - 4096) { w = 1.0; bulgeK = 0.0; keep = 1.0; }
  if (uDeep > 0.5 && (int(uFrom + 0.5) == 34 || int(uTo + 0.5) == 34) && sty != 2) {
    float hc = clamp((gAge - (gFr - 0.5) - aQ.x * 0.25) / max(1.0, min(uK, Mf)), 0.0, 1.0); // 0 = ペン先、1 = いちばん古い所
    w = smoothstep(hc * 0.55, hc * 0.55 + 0.45, x);
    bulgeK = 0.0; keep = 1.0;
  }

  // 帯の面: 四隅を、それぞれの位置での芯から作る(となりの面と、ぴったり つながる)。
  // 折り目(試し): 折り目の線をまたぐあたりの面は、2倍に広げて となりと重ねる(線で切りそろえたときの すき間を埋める)。
  float E = 1.0;
  gFold = 0.0; gF4 = vec4(0.0, 0.0, 0.0, 1e6);
  if (uFold > 0.5 && uSharp > 0.5 && gR1.w > 0.5 && gR1.y > 0.0 && (int(uFrom + 0.5) == 1 || int(uTo + 0.5) == 1)) {
    gF4 = texelFetch(uPath, ivec2(gJ, 4), 0);
    if (gF4.w < 1e5) {
      gFold = 1.0;
      vec4 c0 = texelFetch(uPath, ivec2(gJ, 3), 0);
      // 折り目の向き(角度)と長さは、1つの数に詰めてある。
      float lq = floor(gF4.z / 100.0 + 0.5);
      gF4.z -= 100.0 * lq; gFlen = lq / 50.0 * uW;
      vec2 ctr = c0.xy + c0.zw * (gFr - 0.5) * uDp + vec2(-c0.w, c0.z) * gV * uW * cos(gR1.x);
      if (abs(dot(ctr - gF4.xy, vec2(cos(gF4.z), sin(gF4.z)))) < 0.1 * uW) E = 2.0;
    }
  }
  gTq = (gFr - 0.5) + aQ.x * 0.25 * E;
  gVc = gV + aQ.y * (0.5 / float(NVi)) * E;
  int jn = gTq < 0.0 ? (gJ == 0 ? Mi - 1 : gJ - 1) : (gJ + 1 == Mi ? 0 : gJ + 1);
  vec4 q0 = texelFetch(uPath, ivec2(jn, 0), 0);
  float seam = gTq < 0.0 ? step(Mf - 1.5, gAge) : step(gAge, 0.5);
  vec4 q1 = texelFetch(uPath, ivec2(jn, 1), 0);
  float ok = gR1.w * q1.w * step(distance(q0.xy, gP), uDp * 1.6) * (1.0 - seam);
  gPhiQ = ok > 0.5 ? mix(gR1.x, q1.x, abs(gTq)) : gR1.x;
  gPhiN = q1.x; gJn = jn; gOk = ok;
  gYq = ok > 0.5 ? mix(gR1.y, q1.y, abs(gTq)) : gR1.y;
  if (ok > 0.5) {
    if (gTq < 0.0) { gPq = mix(q0.xy, gP, gTq + 1.0); gTq2 = mix(q0.zw, gT, gTq + 1.0); }
    else { gPq = mix(gP, q0.xy, gTq); gTq2 = mix(gT, q0.zw, gTq); }
  } else { gPq = gP + gT * gTq * uDp; gTq2 = gT; }
  gTq2 = normalize(gTq2 + vec2(1e-5, 0.0));
  gNq = vec2(-gTq2.y, gTq2.x);
  gUc = float(gJ) + 0.5 + gTq;
  gX0 = vec3(gPq + gNq * gVc * uW, 0.0);
  gC0 = vec3(gP + gT * (gFr - 0.5) * uDp + gN * gV * uW, 0.0);
  float asp = uAsp[int(gR2.w)];
  gUVp = 0.5 + (gC0.xy - gR2.xy) / vec2(gR2.z, gR2.z / asp);
  gUVb = 0.5 + (gX0.xy - gR2.xy) / vec2(gR2.z, gR2.z / asp);
  // 帯に沿って貼る位置(立体の紙の確認用、?map=strip)。写真の横を帯の長さ方向に、縦を幅方向に合わせ、作品1つぶんの長さに1枚を収める。
  // (gUVb は「窓」: 写真は画面に対してまっすぐ置いてあり、帯はそれを帯の形に切り抜いている。)
  {
    float sm = mod(float(gJ), SEGf);
    vec2 q = vec2((sm + 0.5 + gTq) / SEGf - 0.5, gVc);
    int j0 = gJ - int(sm);
    if (texelFetch(uPath, ivec2(j0 < 0 ? j0 + Mi : j0, 0), 0).z < 0.0) q = -q; // 左向きに描いた作品は、逆さにならないよう半回転
    float A = SEGf * uDp / uW; // 作品1つぶんの帯の、長さ ÷ 幅
    gUVs = 0.5 + q * (A > asp ? vec2(1.0, asp / A) : vec2(A / asp, 1.0)); // ゆがめず、はみ出す分は裁つ
  }

  int idA = int(uFrom + 0.5); int idB = int(uTo + 0.5);
#ifdef MB4
  // (?mb=1)速さの面を描く時は、少し前(k = 1)と いま(k = 0)の 2回、同じ式を通す(式は 1か所だけ書く。2か所に書くと シェーダーが倍になる)。ふつうの描画は 1回だけ(既定と同じ)
  bool mbSkip = uMq.x > 0.5 && ((uMq2.z > 1.5 && hsh(uint(gI) * 37U + 11U) * uMq2.z * (uMq.x > 1.5 ? 0.5 : 1.0) >= 1.0) || gI >= ${NU} * NVi - 4096); // 奥行きだけ書く回(x = 2)は 半分だけ間引く(軽さ)
  O A = base(), Ap = A, Af = A;
  // k = 2: 露光の全部 前(?nav=1。揺れているだけの粒を見分ける)/ k = 1: 少し前 / k = 0: いま
  for (int k = mbSkip ? -1 : int(uMq.w + 0.5); k >= 0; k--) {
    float km = k == 2 ? uMq4.x : float(k);
    gMbS = -uMq.y * km; gMbR = -uMq.z * km; gMbK = km; gCarLow = 0.0;
    A = stateOf(idA);
    if (k == 2) Af = A; else if (k == 1) Ap = A;
  }
  gMbS = 0.0; gMbR = 0.0; gMbK = 0.0;
#ifdef MBST
  if (uMq.x > 2.5 && mbSkip) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } // ?st=1: 速さの面でも 奥行きでも使わない粒は 書き残さない
#endif
#else
  O A = stateOf(idA);
#endif
  O B = A;
  if (w > 0.0) B = stateOf(idB);
  if (w >= 1.0) A = B;
#ifdef STATE
  // 粒ごとの答えを 1粒 = 1画素 で書く(中心・角の向き 2本・丸さ・重ね方・色・形・機材の小さな絵か・管の字)。角は 中心 + U*角.x + V*角.y で戻る(この流れでは 角について一次)
  vSt0 = vec4(A.centre, A.round); vSt1 = vec4(gStU, A.alpha); vSt2 = vec4(gStV, dvTy.z);
  vSt3 = uvec4(packHalf2x16(A.col.rg), packHalf2x16(vec2(A.col.b, gCarLow)), packHalf2x16(A.shape), packHalf2x16(dvTy.xy));
  gl_Position = vec4((float(gI % 1024) + 0.5) / 512.0 - 1.0, (float(gI / 1024) + 0.5) / uStH * 2.0 - 1.0, 0.0, 1.0);
  gl_PointSize = 1.0;
  return;
#endif
  // LP: 送っている間だけ、枠線へ組み直す(トップの立体の版だけが uFrmN を入れる)
  if (uFrmN.z > 0.0) { A = lpMix(A); if (w > 0.0 && w < 1.0) B = lpMix(B); else B = A; }

  // 変わる途中は、まっすぐ飛ばずに、少し ふくらんで動く。
  float arc = sin(3.14159 * w);
  vec3 bulge = vec3((vec2(h2, h3) - 0.5) * uW * 1.1, (h1 - 0.5) * uW * 1.4) * arc * bulgeK;
  // 入れ替えた並びでは、面を ばらばらに散らさない。帯が ひと続きのまま、少し浮いて うねる。
  if (uSharp > 0.5) bulge = vec3(gNq * sin(gUc * 0.19 + uTime * 1.6) * uW * 0.16, uW * 0.42) * arc * bulgeK;
  vec3 corner = mix(A.corner, B.corner, w);
  vec3 cc = mix(A.centre, B.centre, w);
  // 出てくるところ(ペン先)と、巻き取られるところ(いちばん古い所)。帯に乗る表現だけ。
  float sc0 = gR1.w * smoothstep(0.0, 0.16, uTime - gR1.z) * smoothstep(Mf, Mf - 22.0, gAge);
  float sc = mix(A.gate < 0.0 ? sc0 : A.gate, B.gate < 0.0 ? sc0 : B.gate, w) * keep;
  vec3 wp = cc + (corner - cc) * sc + bulge;

  float solidW = float(idA == 1) * (1.0 - w) + float(idB == 1) * w;
  float alpha = mix(A.alpha, B.alpha, w);
  if (uPass > 0.5) {
    // 影の地図: 光から見た近さだけを書く。立体の紙だけが影を落とす。
    vec3 m = toShadow(wp);
    vQ = aQ; vTy = vec3(0.0, 0.0, -1.0); vShape = vec2(1.0); vMix = vec4(0.0, 1.0, 0.0, 1.0); vLit = vec4(1.0, 0.0, 0.0, 0.0); vAlt = vec4(0.0);
    vUV = vec2(0.5); vCell = vec2(0.0); vRib = vec2(10.0, 0.0); vTint = vec3(1.0); vLine = PAPER; vPar = 0.0; vScr = vec2(0.0); vTrans = 0.0; vGl = vec4(0.0, 0.0, 1.0, 0.0); vClear = 0.0;
    gl_Position = solidW < 0.5 || sc < 0.02 ? vec4(2.0, 2.0, 2.0, 1.0) : vec4(m.xy * 2.0, m.z * 2.0 - 1.0, 1.0);
    return;
  }
  const float F = 1500.0;
  vec2 ctr = uView * 0.5;
  // 2D のパートでは、奥行きを使わない(どの表現も紙の上の絵になる)。3D に入ると、奥行きが効き始める。
  float zz = wp.z * smoothstep(0.0, 1.4, uPart > 0.5 ? uPartT + float(uPart > 1.5) * 9.0 : 0.0);
  vec2 sp = ctr + uCam + (wp.xy - ctr - uCam) * F / (F - zz);
  vScr = sp;
  float depth = clamp(-(wp.z + (1.0 - gHd) * 3.0) / 1600.0, -0.99, 0.99);
  gl_Position = vec4(sp.x / uView.x * 2.0 - 1.0, 1.0 - sp.y / uView.y * 2.0, mix(0.6, depth, alpha), 1.0);
  if (gCarLow > 0.5) gl_Position.xy = (gl_Position.xy + 1.0) * uCarW.w - 1.0; // 機材(作り直し): 升1つ = 1画素の小さな絵として、左下の隅へ
#ifdef END3D
  if (gE3 > 0.5) gl_Position.z = gE3z; // 骨は どれも同じ奥行きに置く(半透明の ぼけが、後から描く骨を 奥行きの比べで消さないように。色は どれも同じ墨なので、重ねる順は絵を変えない)
#endif

  // 写真の色: 帯の上で、その場所に見えていた写真。
  vec2 fp = mix(A.corner.xy, B.corner.xy, w);
  vUV = mix(A.uv, B.uv, w);
  float wk = w < 0.5 ? A.work : B.work;
  vCell = vec2(mod(wk, AT.x), floor(wk / AT.x));
  vQ = aQ;
  vTy = dvTy;
  vShape = mix(A.shape, B.shape, w) * sc;
  vMix = vec4(mix(A.round, B.round, w), alpha, mix(A.line, B.line, w), mix(A.face, B.face, w));
  vLit = vec4(mix(A.lit, B.lit, w), mix(A.gloss, B.gloss, w), mix(A.tex, B.tex, w), mix(A.ridge, B.ridge, w));
  vAlt = vec4(mix(A.col, B.col, w), solidW); // a: 立体の紙である割合
  vTrans = mix(A.trans, B.trans, w);
  vTint = mix(A.tint, B.tint, w);
  vPar = mix(A.par, B.par, w);
  vLine = mix(A.lineCol, B.lineCol, w);
  vRib = vec2((mod(float(gJ), SEGf) + 0.5 + gTq) * uDp, gVc * uW);
  vGl = vec4(mix(A.nrm, B.nrm, w), mix(A.glass, B.glass, w));
  vClear = mix(A.clear, B.clear, w);
#if defined(MB3) && !defined(VS_FIRST)
  if (uMb.x > 0.5) mbMain(); // (?sp=3)動きのブラーの面を描く時は、ここで 位置と受け渡しの値を 上書きする(main の頭で return すると、検証環境で クラインの場面が描かれなくなった)
#endif
#ifdef MB4
  if (uMq.x > 0.5 && uMq.x < 2.5) mbVel(A, Ap, Af, sc, mbSkip); // (?mb=1)速さの面を描く時は、最後に 位置と受け渡しの値を 上書きする
#endif
#ifdef MBST
  // (試作 ?st=1。2026-12-07 本人「やってみて」)粒の 角ごとの 画面の上の位置を、1角 = 1画素として 表に書き残す(速さの面は これを読むだけにして、粒の形の式を もう一度 通さない)
  if (uMq.x > 2.5) {
    vec3 c3 = cc + bulge; vec2 hc = ctr + uCam + (c3.xy - ctr - uCam) * F / (F - c3.z * smoothstep(0.0, 1.4, uPart > 0.5 ? uPartT + float(uPart > 1.5) * 9.0 : 0.0));
    vec2 shp = mix(A.shape, B.shape, w);
    int ix = gI * 4 + gl_VertexID;
    vAlt = vec4(hc, sp); vLit = vec4(gl_Position.z, sc, max(shp.x, shp.y), shp.x > 2.5 * shp.y ? 1.0 : 0.0);
    gl_Position = vec4((float(ix % 1024) + 0.5) / 512.0 - 1.0, (float(ix / 1024) + 0.5) / uMq.y * 2.0 - 1.0, 0.0, 1.0);
    gl_PointSize = 1.0;
  }
#endif
}`;

export const FS = `#version 300 es
precision highp float;
uniform sampler2D uAtlas;
uniform float uW;
uniform float uSharp;
in vec2 vQ; in vec2 vUV; in vec2 vCell; in vec2 vShape; in vec2 vRib;
in vec4 vMix; in vec4 vLit; in vec4 vAlt; in vec3 vTint; in vec3 vLine; in float vPar; in vec2 vScr; in float vTrans;
in vec4 vGl; in float vClear;
in vec3 vTy; uniform sampler2D uTubeTy; // 管に刷る字(試し ?type=mix)。ふだんは空の絵
uniform float uTime; uniform vec2 uView;
uniform sampler2D uDAtlas;
uniform sampler2D uBAtlas; // 被写体を抜いて補った背景
uniform vec3 uLight;
uniform vec2 uTilt;
out vec4 o;
const vec3 PAPER = vec3(0.957, 0.945, 0.918);
float ph21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float pnoise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(ph21(i), ph21(i + vec2(1.0, 0.0)), f.x), mix(ph21(i + vec2(0.0, 1.0)), ph21(i + vec2(1.0, 1.0)), f.x), f.y);
}
#ifdef END3D
uniform vec4 uE3S; // 陰影(第4版): (筒の丸みの陰の効き, 奥行きの効き(正 = 手前が濃い / 負 = 奥が濃い), 継ぎ目の近くの効き, 1 = 粒が 輪郭の外へ こぼれる)
uniform vec4 uE3T; // (粒の升の大きさ px, 粒の半径 px, 粒を置く骨の 半分の幅の下限 px, 骨の長さ(骨の半径の何倍か))
uniform vec4 uE3U; // (光の種類, 陰の付け方 0 = 前の全面の粒 / 1 = 影の側だけ・明暗の境目が濃い / 2 = 影の側だけ・輪郭の縁が濃い, 影の中の いちばん薄い所の濃さ, 1 = 陰の段の直し(継ぎ目の玉の中を 骨が通り抜ける・縮みの度合いを 端ごとに))
float e3H(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
// 筒に貼りついた粒: 筒の上の座標(骨の半径を 1 とした、骨に沿う長さ と 筒を巻く角度)を 升に切り、升ごとに 粒 1つ(濃さ p の割合で 置く)。墨か地かの 2値。暗さは 粒の数で出す。
// 骨が近づいて太くなると、升を 半分に切った 次の段の粒が 1つずつ 現れ、前の段の粒が 1つずつ 消える(画面の上の 粒の大きさと 数が、近くても遠くても ほぼ同じ)。粒の大きさは px で決める
float e3Dots(vec2 uvt, float wt, float id, float p, float k5, float rs){
  float lvl = log2(max(wt, 1e-3) / uE3T.x), k = floor(lvl), fr = lvl - k, acc = 0.0;
  for (int i = 0; i < 4; i++) { // 2段 × 半升ずらした 2組(1組だけだと 粒が 升目の列に そろって、網点に見えた)
    float kk = k + float(i / 2), sc = exp2(kk), of = float(i - (i / 2) * 2) * 0.5;
    vec2 g = uvt * sc + of * vec2(1.0, 0.618), ci = floor(g);
    vec3 hp = vec3(ci, id * 3.0 + kk * 0.37 + of * 1.3);
    float pr = i < 2 ? p * (1.0 - fr) : p * (pow(4.0, fr) - (1.0 - fr)) * 0.25;
    if (e3H(hp) < pr) {
      float cell = wt / sc, rr = uE3T.y * (0.8 + 0.4 * e3H(hp + 11.3)) * rs; // rs: 濃い所では 粒を太らせて つなげる(升からは はみ出さないので、いちばん濃い所は ほぼ べた)
      vec2 c = 0.5 + (vec2(e3H(hp + 3.1), e3H(hp + 7.7)) - 0.5) * clamp(1.0 - 2.0 * rr / cell, 0.0, 1.0);
      acc = max(acc, clamp((rr - length(g - ci - c) * cell) * k5 + 0.5, 0.0, 1.0));
    }
  }
  return acc;
}
#endif
#ifdef MB3
uniform vec4 uMb;  // (試作 ?sp=3)x = 1 で 速さの面を描く
#endif
#ifdef MB4
uniform vec4 uMq;  // (試作 ?mb=1)x = 1 で 速さの面を描く
#endif
void main(){
#ifdef MBST
  if (uMq.x > 2.5) { o = vAlt; o1 = vLit; return; } // ?st=1: 書き残す
#endif
#ifdef MB4
  if (uMq.x > 0.5) { // 速さの面(?sp=3 と同じ): 動き(px)× 重み と 重み を 足す。重みは 道の縁・端へ なめらかに 0
    float W = vShape.y, L = vShape.x, s = vRib.x, d = vRib.y;
    float a = 1.0 - clamp(abs(d) / W, 0.0, 1.0), b = clamp(min(s + W, L + W - s) / W, 0.0, 1.0);
    float wt = a * a * (3.0 - 2.0 * a) * b * b * (3.0 - 2.0 * b);
    o = vec4(vAlt.yz * wt, wt, length(vAlt.yz) * wt); // a: 速さの大きさ × 重み(画面全体の動きの量を測る。?nav=1 の 自動の露光)
    return;
  }
#endif
#ifdef MB3
  if (uMb.x > 0.5) { // 速さの面: 画面の上の動き(px)× 重み と 重み を 足していく(重なった粒の動きは 平均になる)。重みは 道の縁・端へ なめらかに 0(面の境を 硬くしない)
    float W = vShape.y, L = vShape.x, s = vRib.x, d = vRib.y;
    float a = 1.0 - clamp(abs(d) / W, 0.0, 1.0), b = clamp(min(s + W, L + W - s) / W, 0.0, 1.0);
    float wt = a * a * (3.0 - 2.0 * a) * b * b * (3.0 - 2.0 * b);
    o = vec4(vAlt.yz * wt, wt, 0.0);
    return;
  }
#endif
#ifdef END3D
  // 網の別の版(?end=3d)の骨: 丸さ 3〜3.98 = ぼけた棒(幅の向きに なめらかな山)、4〜4.98 = ぼけた丸。小数 ÷ 0.98 = 芯の割合 f(芯の幅 ÷ 芯+ぼけ)。
  // 山の形: 芯(幅の 2f−1 まで)は平ら、その外は 放物線で 縁の 0 へ落ちる。頂は min(1, 2.2f)。f が小さい(ピントから遠い)ほど 低く広い山になる(墨の量を保つ濃さ 1.5f より 少し濃くしてある: 手本の、ぼけても黒い棒)。
  // 色は 墨 1色で、写真も光も使わないので、下の式(写真・紙の繊維・線・ガラス)は通さずに ここで出す(ぼけた骨は 広く塗るので、1画素の計算を軽くする。出る色は 下を通した時と同じ)
  // 第3版の骨: 丸さ 5 = 筒(両側の縁だけが線)/ 6 = 節の丸(輪郭だけ)/ 7・8 = 同じ物の 隠線の版(中を 地の色で埋める)。vShape = (台形の半分の幅 px, 線の内側の縁までの距離 px)。縁は硬い(1画素で切り替わる)
  if (vMix.x > 4.5) {
    bool nd3 = (vMix.x > 5.5 && vMix.x < 6.5) || vMix.x > 7.5;
    float d5 = (nd3 ? length(vQ) : abs(vQ.y)) * vShape.x, k5 = 1.0 / max(fwidth(d5), 1e-4);
    bool sh3 = vMix.x > 6.5 && uE3S.x + abs(uE3S.y) + uE3S.z > 0.0; // 陰影(第4版。隠す版だけ)
    float dr5 = vQ.y * vShape.x / max(vTint.x, 1e-3), dn5 = clamp(dr5, -1.0, 1.0), rn5 = min(length(vQ), 1.0);
    float lam5 = vMix.x > 8.5 ? dot(vec3(vQ.x, -vQ.y, sqrt(1.0 - rn5 * rn5)), vec3(vTint.yz, vLine.y)) : dn5 * vTint.y + sqrt(1.0 - dn5 * dn5) * vTint.z, kl5 = 1.0 / max(fwidth(lam5), 1e-5); // 面の向き・光の向き(筒は 横切る位置から、継ぎ目の玉は 球として)
    float fs5 = clamp(1.0 / max(length(vec2(dFdx(vUV.x), dFdy(vUV.x))) * vTint.x * k5, 1e-4), 0.0, 1.0);
    if (uE3U.w > 0.5 && vMix.x > 6.5 && vMix.x < 7.5) fs5 = clamp(vLine.z / k5, 0.0, 1.0); // 隠す版の筒: 端ごとに求めた値を 骨に沿って なめらかに(上の 小片ごとの値は 段になった) // 筒が こちらを向いて 縮んで見える度合い(1 = 真横)。縮んだ所で 粒が詰まりすぎないよう、粒の数を これに合わせて減らす
    float oe5 = vShape.x - 0.5;
    if (sh3 && vMix.x < 7.5) oe5 = vLine.y; // こぼす時は 台形が 線の外まで広いので、線の外の縁を 別に受け取る
    float cl = clamp((d5 - vShape.y) * k5 + 0.5, 0.0, 1.0) * clamp((oe5 - d5) * k5 + 0.5, 0.0, 1.0);
    float al = vMix.x > 6.5 ? max(cl, clamp((vShape.y - d5) * k5 + 0.5, 0.0, 1.0)) : cl;
    if (vMix.x > 8.5) { cl = 0.0; al = clamp((vShape.x - d5) * k5 + 0.5, 0.0, 1.0); } // 9 = 地の色だけの丸
    if (sh3 && (vMix.x < 7.5 || vMix.x > 8.5) && vTint.x > uE3T.z) {
      bool tb = vMix.x < 7.5; // 筒か、継ぎ目の玉か
      float p3, gr3, ov = tb ? abs(dr5) - 1.0 : -1.0, gm3 = smoothstep(uE3T.z, 2.0 * uE3T.z, vTint.x), id3 = floor(vUV.y + 0.5);
      vec2 uvt = tb ? vec2(vUV.x, asin(dn5) + sign(dr5) * max(ov, 0.0)) : vQ * 1.3;
      float wtD = vTint.x; // 粒の升の大きさを決める 半分の幅
      bool jt = !tb && vMix.x > 8.5 && uE3U.w > 0.5 && uE3U.y > 0.5 && vPar > 0.0;
      float lamJ = 0.0, densJ = 0.0, wJ = 0.0; vec2 uvJ = vec2(0.0);
      if (jt) { // 継ぎ目の玉の中を 通り抜ける いちばん太い骨(上の 頂点シェーダーの説明)。骨の帯の中で、骨の本体の側ほど 骨の陰に、頂点の向こう側へ 球の陰へ なだらかに移る
        vec2 pq = vQ * vShape.x, Tj = vec2(vGl.y, -vGl.x); float drj = dot(pq, vGl.xy) / max(vGl.z, 1e-3), dnj = clamp(drj, -1.0, 1.0), fsJ = vPar - 1e-3;
        float into = dot(pq, Tj) * (vClear < 0.0 ? -1.0 : 1.0) / max(vGl.z, 1e-3); // 骨の本体へ向かう向きの 距離(骨の半分の幅を 1)
        wJ = (1.0 - smoothstep(0.9, 1.0, abs(drj))) * smoothstep(-0.6, 0.6, into);
        lamJ = dnj * vGl.w + sqrt(1.0 - dnj * dnj) * vTrans;
        float m3J = vTrans < 0.0 ? length(vec2(vGl.w, vTrans)) : abs(vGl.w), t3J = clamp(-lamJ / max(m3J, 0.05), 0.0, 1.0);
        densJ = (uE3U.y < 1.5 ? mix(1.0, uE3U.z, smoothstep(0.14, 0.6, t3J)) : mix(uE3U.z, 1.0, pow(t3J, 1.5))) * (uE3U.y < 1.5 ? fsJ * smoothstep(0.25, 0.6, fsJ) : smoothstep(0.08, 0.3, clamp(fsJ / k5, 0.0, 1.0))) * smoothstep(uE3T.z, 2.0 * uE3T.z, vGl.z);
        uvJ = vec2((vClear < 0.0 ? uE3T.w : 0.0) + dot(pq, Tj) / max(fsJ * vGl.z, 0.05 * vGl.z), asin(dnj)); // 骨の 筒の上の座標の 続き(骨の粒と 同じ並び)
        if (abs(vLit.y) > 0.0) { // 2本めに太い骨(玉の中で 骨の本体の向きに 応じて 1本めと 分ける。どちらを 1本めに選ぶかが コマごとに 入れ替わっても 玉の陰が 跳ねないように)
          vec2 N2 = vec2(cos(vLit.x), sin(vLit.x)), T2 = vec2(N2.y, -N2.x); float w2 = abs(vLit.y), dr2 = dot(pq, N2) / max(w2, 1e-3), dn2 = clamp(dr2, -1.0, 1.0);
          float in2 = dot(pq, T2) * (vLit.y < 0.0 ? -1.0 : 1.0) / max(w2, 1e-3), wB = (1.0 - smoothstep(0.9, 1.0, abs(dr2))) * smoothstep(-0.6, 0.6, in2);
          float lamB = dn2 * vLit.z + sqrt(1.0 - dn2 * dn2) * vLit.w, m3B = vLit.w < 0.0 ? length(vLit.zw) : abs(vLit.z), t3B = clamp(-lamB / max(m3B, 0.05), 0.0, 1.0);
          float densB = (uE3U.y < 1.5 ? mix(1.0, uE3U.z, smoothstep(0.14, 0.6, t3B)) : mix(uE3U.z, 1.0, pow(t3B, 1.5))) * (uE3U.y < 1.5 ? vLine.z * smoothstep(0.25, 0.6, vLine.z) : smoothstep(0.08, 0.3, clamp(vLine.z / k5, 0.0, 1.0))) * smoothstep(uE3T.z, 2.0 * uE3T.z, w2);
          // 両方の帯の中は、骨の本体へ 深く入っている側を 重く(なだらかに)
          float sA = wJ * smoothstep(-0.6, 0.6, into - in2), sB = wB * smoothstep(-0.6, 0.6, in2 - into), sS = sA + sB;
          if (sS > 1e-4) { densJ = (sA * densJ + sB * densB) / sS; lamJ = (sA * lamJ + sB * lamB) / sS; if (sB > sA) uvJ = vec2(1e4, 0.0); }
          wJ = max(wJ, wB);
        }
        if (wJ <= 0.0) jt = false;
      }
      if (uE3U.y > 0.5) {
        // 2026-12-01 本人「いま出てる粒子は 陰影っぽくないな。全面にありすぎる。光源の位置決めて 影側だけに置くとか(稜線部分強めにしたり)」:
        // 粒は 影の側だけ。光の当たる側は 粒なし(地のまま)。明暗の境目は 硬い線で切る。濃さは 境目が いちばん濃く(ほぼ べた)、影の奥(輪郭の側)へ向かって 抜ける(デッサンの円筒の陰)。
        float m3 = tb ? (vTint.z < 0.0 ? length(vTint.yz) : abs(vTint.y)) : (vLine.y < 0.0 ? 1.0 : length(vTint.yz));
        float t3 = clamp(-lam5 / max(m3, 0.05), 0.0, 1.0);
        float dens = uE3U.y < 1.5 ? mix(1.0, uE3U.z, smoothstep(0.14, 0.6, t3)) : mix(uE3U.z, 1.0, pow(t3, 1.5)); // 1 = 境目から 影の深さの 1割強までは べた、6割で いちばん薄い所へ落ちて、その先(輪郭の側)は 薄いまま(反射光の分)/ 2 = 輪郭の縁が いちばん濃い(見比べ用)
        if (tb) dens *= uE3U.y < 1.5 ? fs5 * smoothstep(0.25, 0.6, fs5) : smoothstep(0.08, 0.3, fs5); // こちらを向いて 縮んだ筒: 粒の版は 数を減らす。縁が濃い版は ほぼ真正面を向いた筒だけ外す(手前へ伸びる太い骨にも 影を残す)
        if (tb && uE3U.y < 1.5) dens *= 1.0 - smoothstep(0.93, 0.97, abs(dr5)); // 輪郭の すぐ内側には 置かない(粒が 細い筋に つぶれる)
        dens *= gm3 * step(ov, 0.0);
        if (jt) { dens = mix(dens, densJ, wJ); lam5 = mix(lam5, lamJ, wJ); kl5 = 1.0 / max(fwidth(lam5), 1e-5); if (wJ > 0.5 && uvJ.x < 9e3) { uvt = uvJ; wtD = vGl.z; id3 = abs(vClear) - 1.0; } }
        gr3 = e3Dots(uvt, wtD, id3, min(1.0, dens * 1.5), k5, 1.0 + 1.3 * smoothstep(0.55, 1.0, dens)) * clamp(-lam5 * kl5 + 0.5, 0.0, 1.0);
      } else { // 前の全面の粒(shade=ab / a / b / c。見比べ用に残す)
        float sa = 1.0 - smoothstep(-0.4, 0.25, lam5), sb = abs(uE3S.y) * (uE3S.y > 0.0 ? 1.0 - vLine.x : vLine.x);
        if (tb) {
          p3 = uE3S.x * sa + sb + uE3S.z * (1.0 - smoothstep(0.3, 3.5, min(vUV.x, uE3T.w - vUV.x)));
          p3 *= fs5 * smoothstep(0.25, 0.6, fs5); // こちらを向いて 大きく縮んだ筒には 置かない(粒が 細い筋に つぶれて、別の描き方(線の陰)に見えた)
          if (ov <= 0.0) p3 *= 1.0 - smoothstep(0.93, 0.97, abs(dr5)); // 輪郭の すぐ内側も 同じ理由で 置かない
          else p3 *= uE3S.w * pow(max(1.0 - ov / 0.5, 0.0), 2.0); // 輪郭の外(こぼす時だけ)
        } else p3 = uE3S.x * sa + sb + uE3S.z;
        gr3 = e3Dots(uvt, vTint.x, id3, clamp(p3, 0.0, 1.0) * gm3, k5, 1.0);
      }
      if (!tb) gr3 *= al; // 継ぎ目の玉: 丸の外には出さない(四角い台の隅に 黒い角が出ていた)
      cl = max(cl, gr3); al = max(al, gr3);
    }
    if (al <= 0.002) discard;
    o = vec4(vAlt.rgb * cl, al);
    return;
  }
  if (vMix.x > 2.5) {
    bool nd = vMix.x >= 4.0;
    float f3 = clamp((vMix.x - (nd ? 4.0 : 3.0)) / 0.98, 0.0, 1.0);
    float lo3 = max(2.0 * f3 - 1.0, 0.0);
    float x3 = clamp((1.0 - (nd ? length(vQ) : abs(vQ.y))) / (1.0 - lo3 + 1e-4), 0.0, 1.0);
    float c3 = min(1.0, 2.2 * f3) * x3 * (2.0 - x3);
    if (c3 <= 0.002) discard;
    o = vec4(vAlt.rgb * c3, vMix.y * c3);
    return;
  }
#endif
  // 形: 四角から、丸や棒へ。丸や棒の ふちは、なめらかに。
  vec2 p = vQ * vShape;
  float r = min(vShape.x, vShape.y);
  vec2 q = max(abs(p) - (vShape - r), 0.0);
  float aa = clamp(r - length(q) + 0.5, 0.0, 1.0);
  float cov = mix(1.0, aa, min(vMix.x, 1.0));
  if (vMix.x > 1.5) { if (aa < 0.5) discard; cov = 1.0; } // 丸さ 2 = ふちを ぼかさない不透明の丸(管の面)。ぼかしたふちが奥行きを書き、後から描く隣の粒の上に白い弧(硬貨のふち)を残した
  if (cov <= 0.002) discard;
  vec2 uv = clamp(vUV, vec2(0.004), vec2(0.996));
  float shade = 1.0;
  vec3 layC = vec3(-1.0);
  if (vPar > 0.01) {
    // 写真を立体に見せる。(1) のぞき込む向きの分だけ、奥行きをたどってずらす。
    // (2) 奥行きから面の向きを出し、指を光にして照らす。(3) 光の方へたどって、自分の影を落とす。
    // 奥行きが平らな作品(ロゴ・ポスター)は、明るさを高さにして、浮き彫りとして照らす。
    vec2 AT2 = vec2(${ACOLS}.0, ${AROWS}.0);
    float flatW = step(texture(uDAtlas, (vCell + vec2(0.5)) / AT2).r + texture(uDAtlas, (vCell + vec2(0.25, 0.7)) / AT2).r + texture(uDAtlas, (vCell + vec2(0.75, 0.3)) / AT2).r, 0.01);
    #define HGT(q) mix(texture(uDAtlas, (vCell + clamp(q, 0.004, 0.996)) / AT2).r, dot(texture(uAtlas, (vCell + clamp(q, 0.004, 0.996)) / AT2).rgb, vec3(0.3, 0.59, 0.11)) * 0.25, flatW)
    vec2 dir = uTilt * 0.08 * vPar * (1.0 - flatW * 0.6);
    const int NS = 12;
    float lay = 1.0 / float(NS);
    float cur = 1.0;
    vec2 q = uv + dir * 0.5;
    float hgt = HGT(q);
    for (int i = 0; i < NS; i++) {
      if (hgt >= cur) break;
      cur -= lay; q -= dir * lay;
      hgt = HGT(q);
    }
    uv = clamp(q, vec2(0.004), vec2(0.996));
    float e = 0.006;
    float hx = HGT(uv + vec2(e, 0.0)) - HGT(uv - vec2(e, 0.0));
    float hy = HGT(uv + vec2(0.0, e)) - HGT(uv - vec2(0.0, e));
    float S = mix(14.0, 22.0, flatW);
    vec3 nrm = normalize(vec3(-hx * S, -hy * S, 1.0));
    vec3 L = normalize(vec3(uLight.xy - vScr, 150.0));
    float dif = max(dot(nrm, L), 0.0);
    float spc = pow(max(dot(nrm, normalize(L + vec3(0.0, 0.0, 1.0))), 0.0), 40.0);
    // 自分の影: 光の方へ数歩たどって、手前に高い所があれば影。
    float sh = 0.0;
    vec2 ld = normalize(L.xy + vec2(1e-4)) * 0.012;
    float h0 = HGT(uv);
    for (int i = 1; i <= 8; i++) {
      float hi = HGT(uv + ld * float(i));
      sh = max(sh, clamp((hi - h0 - float(i) * 0.012) * 10.0, 0.0, 1.0));
    }
    float lit = 0.28 + 1.15 * dif - 0.5 * sh + 0.55 * spc;
    shade = mix(1.0, lit, clamp(vPar, 0.0, 1.0));
    // 全画面の写真(par>1.2): 被写体と背景を別の層にして、のぞき込む向きで逆に動かす(3D写真)。
    // 被写体がずれた跡には、補った背景が見える。被写体は背景に影を落とす。
    if (vPar > 1.2 && flatW < 0.5) {
      vec2 uv0 = clamp(vUV, 0.004, 0.996);
      vec2 sh = uTilt * 0.07;
      vec2 fq = clamp(uv0 - sh, 0.004, 0.996);
      float m = smoothstep(0.3, 0.7, texture(uDAtlas, (vCell + fq) / AT2).b);
      vec2 bq = clamp(uv0 + sh * 0.4, 0.004, 0.996);
      vec4 bg = texture(uBAtlas, (vCell + bq) / AT2);
      vec3 fgc = texture(uAtlas, (vCell + fq) / AT2).rgb;
      vec3 bgc = bg.a > 0.5 ? bg.rgb : texture(uAtlas, (vCell + bq) / AT2).rgb;
      float ms = smoothstep(0.3, 0.7, texture(uDAtlas, (vCell + clamp(uv0 - sh * 1.6 + normalize(vScr - uLight.xy + 1e-4) * 0.025, 0.004, 0.996)) / AT2).b);
      bgc *= 0.78 - 0.4 * ms;
      layC = mix(bgc, fgc * (0.9 + 0.35 * dif + 0.3 * spc), m);
    }
    #undef HGT
  }
  // 軽量化(2026-11-30): 写真を使わない粒(vLit.z = 0。展開の粒は ぜんぶ そう)は、写真を読まない。tc は 下で 0 を掛けて混ぜられるだけなので、結果は同じ。
  // 銀河の粒の版は 1コマに 1000万画素を超えて塗るので、1画素ごとの この読み出しと 下の繊維の計算が 重かった。
  // (分岐の中なので textureLod にした。この絵に ミップは無く、拡大も縮小も線形なので、texture と同じ値)
  vec3 tc = vec3(0.0);
  if (layC.x >= 0.0) tc = layC * vTint;
  else if (vLit.z != 0.0) tc = textureLod(uAtlas, (vCell + uv) / vec2(${ACOLS}.0, ${AROWS}.0), 0.0).rgb * vTint * shade;
  // 立体の紙(入れ替えた並び)の質感。pw = 紙である割合。
  float pw = vAlt.a * uSharp;
  // 繊維: 帯の向きに少し長い むら と、細かい ざらつき。紙の上の場所で決まる(画面には貼りつかない)。
  // 軽量化: 紙でない粒(pw = 0)では、繊維は 0 を掛けて使われるだけなので、計算しない(sin を 8回)
  float fib = 0.5;
  if (pw != 0.0) fib = pnoise(vRib * vec2(0.3, 1.5)) * 0.6 + pnoise(vRib * 2.4) * 0.4;
  // 紙の裏。入れ替えた並びでは、表の写真が透ける(薄い紙の裏から見た刷り。真っ白な穴にしない。写真の色を残す)。
  // 透け方は、繊維の薄い所と厚い所で むら がある。
  // 紙では、透けは光の現象として出す: 手前から照らされた裏は、ほぼ白い紙(刷りは うっすら)。
  // 裏から光が当たっている所だけ、刷りが光に透けて、はっきり浮かぶ(陰影と、透けた絵が、同じ濃さで混ざって見分けにくかった)。
  float thru = mix(0.4, 0.1 + 0.68 * vTrans, pw) + 0.16 * (fib - 0.5) * pw;
  if (vMix.w < 0.0) tc = mix(PAPER, mix(PAPER * 0.97, tc, thru), uSharp);
  vec3 col = mix(vAlt.rgb, tc, vLit.z);
  if (vTrans < -1.001) { // 紙が生まれる前の砂嵐: 画素ごとの細かい白黒(1.3 CSS px)。コマごとに変わる
    vec2 gq = floor(vScr / 1.3);
    float sn = fract(sin(dot(gq + floor(uTime * 24.0) * vec2(17.0, 59.0), vec2(12.9898, 78.233))) * 43758.5453);
    col = mix(col, vec3(step(0.5, sn) * 0.85 + 0.05), clamp(-vTrans - 1.0, 0.0, 1.0));
  }
  col *= 1.0 + pw * 0.08 * (fib - 0.5);
  // 帯のふちと、作品の境目の線。紙では引かない(刷った紙に、黒い縁取りは無い)。
  float line = max(step(uW * 0.5 - 1.3, abs(vRib.y)), step(vRib.x, 1.3));
  col = mix(col, vLine, line * step(0.98, vMix.z) * (1.0 - pw));
  // 紙の切り口: 厚みのぶん、ふちが細く明るい。
  col = mix(col, PAPER * 1.05, step(uW * 0.5 - 1.6, abs(vRib.y)) * pw * 0.8);
  // 光(立体のとき)。明るい所は、白く飛ばさずに丸める。
  vec3 lc = col * vLit.x + vLit.y;
  col = mix(lc, (1.0 - exp(-1.25 * lc)) * 1.22, step(0.001, vLit.y + abs(vLit.x - 1.0)) * 0.0 + clamp(abs(vLit.x - 1.0) * 4.0, 0.0, 1.0));
  // 糸の膨らみ
  col *= mix(1.0, 0.62 + 0.5 * (1.0 - vQ.y * vQ.y), vLit.w);
  // ガラスの帯(立体の版の 34 だけ。ほかでは vGl.w = 0 で、ここは通らない)。
  if (vGl.w > 0.001) {
    vec3 n = normalize(vGl.xyz); if (n.z < 0.0) n = -n;
    vec3 L = normalize(vec3(uLight.xy - vScr, uLight.z + 0.25 * max(uView.x, uView.y)));
    float fr = pow(1.0 - n.z, 2.5);
    vec3 r = reflect(vec3(0.0, 0.0, -1.0), n);
    // 映り込み: 帯状の光。指(光)の向きで動く。色ごとに少しずらして、屈折の にじみを作る。
    float sAx = dot(r.xy, normalize(L.xy + vec2(1e-3, 0.0))) * 1.4 + r.y * 0.8 + uTime * 0.07;
    float sBx = (r.x - r.y) * 0.9 + n.x * 0.6 - uTime * 0.05;
    // 細く明るい光の筋。色ごとに ずらす量を大きめにして、筋のふちに 虹の にじみを出す(芯は白い)。
    // 波長を7つに分けて足す(3色だけだと、赤・緑・青の縞に割れる)。
    vec3 str = vec3(0.0);
    for (int c = 0; c < 7; c++) {
      float t = float(c) / 6.0, k = 1.0 + (t - 0.5) * 0.3;
      float v = 1.7 * pow(0.5 + 0.5 * sin(sAx * 6.0 * k + 1.3), 14.0) + 1.1 * pow(0.5 + 0.5 * sin(sAx * 15.0 * k - 0.7), 22.0) + 0.9 * pow(0.5 + 0.5 * sin(sBx * 5.0 * k + 2.1), 12.0);
      str += v * max(vec3(0.0), 1.0 - abs(vec3(t - 1.0, t - 0.5, t)) * 2.2);
    }
    str /= vec3(1.9, 2.8, 1.9);
    vec3 film = 0.5 + 0.5 * cos(6.2832 * (fr * 1.3 + dot(n.xy, L.xy) * 0.7 + uTime * 0.05 + vec3(0.0, 0.33, 0.67)));
    float spc = pow(max(dot(n, normalize(L + vec3(0.0, 0.0, 1.0))), 0.0), 120.0);
    // 地は黒いガラス。筋・ふちの光・光源の映り込みだけが光る。
    vec3 g = str * (0.3 + 1.2 * fr) * mix(vec3(1.0), film, 0.35) + film * 0.1 * fr + vec3(1.0) * (pow(fr, 2.4) * 1.6 + spc * 1.6) + col * 0.05 * (1.0 - fr);
    if (vClear > 0.001) {
      // 透明なガラス: 中の写真が、面の向きのぶん ずれて見える(屈折)。色ごとに ずれが違うので、ふちにだけ虹が出る。指の下は、膨らんで大きく見える。
      vec2 fd = (vScr - uLight.xy) / (uW * 2.0); float lens = exp(-dot(fd, fd));
      vec2 bs = (uv - 0.5) * (1.0 - 0.28 * lens), off = vec2(n.x, -n.y) * 0.13;
      vec3 ph = vec3(0.0);
      for (int c = 0; c < 3; c++) ph[c] = texture(uAtlas, (vCell + clamp(0.5 + bs + off * (0.7 + 0.3 * float(c)), 0.004, 0.996)) / vec2(${ACOLS}.0, ${AROWS}.0))[c];
      vec3 gc = ph * vTint * (1.0 - 0.3 * fr) + film * pow(fr, 1.4) * 0.6 + str * 0.2 * fr + vec3(1.0) * (pow(fr, 3.0) * 0.9 + spc * 1.3);
      g = mix(g, gc, vClear);
    }
    col = mix(col, g, vGl.w);
  }
  // 不透明さ 1 = ふつうに重なる / 0 = 光として足す。
  if (vTy.z > -0.5) {
    // 管に刷る字(本人が「ダメじゃない」とした 11a: 字が帯になって管に巻きつく)。管の面の白黒を、字の所だけ入れ替える。字の帯は、管のまわりに3本(どの向きから見ても、1本は手前に来る)
    float sid = floor(vTy.z * 0.5 + 0.01), fl = vTy.z - sid * 2.0 > 0.5 ? -1.0 : 1.0;
    float tu = vTy.x + vQ.x * 0.62 / 420.0, tv = fract((vTy.y + fl * vQ.y * 0.2) / 6.2831853 * 3.0);
    float ink = texture(uTubeTy, vec2(tu, (sid + clamp(tv, 0.02, 0.98)) / 3.0)).r;
    col = mix(col, vec3(0.975, 0.968, 0.95) - col, ink);
  }
  o = vec4(col * cov, vMix.y * cov);
}`;

// 床: 立体のとき、指の光が床を照らし、帯の影が落ちる。
export const FLOOR_FS = `#version 300 es
precision highp float;
uniform highp sampler2D uShadow;
uniform vec2 uView;
uniform vec3 uLight;
uniform float uSolid;
in vec2 vUv;
out vec4 o;
void main(){
  vec2 p = vec2(vUv.x, 1.0 - vUv.y) * uView;
  vec2 uv = (p - uView * 0.5) / (uView * 2.0) + 0.5;
  float s = 0.0;
  for (int k = 0; k < 16; k++) {
    float a = float(k) * 2.39996;
    float r = sqrt((float(k) + 0.5) / 16.0) * 3.2 / 1024.0;
    s += step(texture(uShadow, uv + vec2(cos(a), sin(a)) * r).r + 0.006, 0.5);
  }
  s /= 16.0;
  vec2 d = p - uLight.xy;
  float d2 = dot(d, d) + uLight.z * uLight.z;
  float R = max(uView.x, uView.y) * 0.55;
  float e = (1.0 / (1.0 + d2 / (R * R))) * (uLight.z * inversesqrt(d2));
  // 少しだけ粒を足して、なだらかな明るさが縞にならないようにする。
  float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  vec3 c = vec3(0.150, 0.146, 0.140) * e * (1.0 - 0.86 * s) * uSolid + n * 0.006 * uSolid;
  o = vec4(max(c, 0.0), 1.0);
}`;

// 残像: 前のコマを少し暗くして、下に敷く。
export const FADE_VS = `#version 300 es
layout(location=0) in vec2 aQ;
out vec2 vUv;
void main(){ vUv = aQ * 0.5 + 0.5; gl_Position = vec4(aQ, 0.0, 1.0); }`;
export const FADE_FS = `#version 300 es
precision highp float;
uniform sampler2D uPrev;
uniform float uKeep;
in vec2 vUv;
out vec4 o;
void main(){ o = vec4(max(texture(uPrev, vUv).rgb * uKeep - 0.006, 0.0), 1.0); }`;

// 画面全体の質感。アナログ(1)では紙の粒子・周辺の落ち・わずかな暖かさ、デジタル(0)では走査線と色の割れ。
export const POST_FS = `#version 300 es
precision highp float;
uniform sampler2D uImg;
uniform float uAnalog, uTime;
uniform vec2 uRes;
uniform float uInv, uBoost; // 場面の変わり目の反転と、明るさの山
uniform vec3 uSunG;          // 光源(指)の位置(画面の画素)と、触っている度合い。光の分散の中心になる
uniform float uDroste;       // 画面のきまり(無限): 画面が、自分自身を中に含む(入れ子が渦を巻いて奥へ続く)
uniform float uDpr;   // 画面の1画素(CSS)あたりの実画素。粒の大きさを、画面の細かさに関わらず揃える
uniform vec3 uGrade; // パートごとのグレーディングの効き(2D 刷り / 3D 35mm / 4D 光)。立体の版だけ。
uniform vec3 uBeat;  // 48: 拍(何拍目か、拍に入ってからの秒、割り付けの型。0 は静かな拍)。拍ごとに、画面の割り付けと版の重ね方が変わる
uniform float uDark;  // 48: いまの絵の地が黒か(立体・4次元)、白か(紙)
uniform float uGlare; // 48: いちばん明るい所の、星形のきらめき(紙の白が出ている間は 0)
// 周辺の落ち(1回目 / 仕上げの黒地 / 仕上げの白い紙)と、コマごとの明滅の幅。2026-12-23 本人「ビネットぽいのがかかってるときちらつきすごくて、そこまでビネットかけなくてもいいかな」
// 前は 0.45, 0.32, 0.14, 0.07(?vig=old)。白い紙で 四隅が中央の半分以下に落ち、白で頭打ちの中央は動かず、暗い周辺だけが 明滅して見えた
const vec4 VIG = vec4(0.10, 0.18, 0.05, 0.016);
uniform float uCine; // 48: 映画の見え方(本人の言葉: グレインの入ったモーショングラフィック的なシネマ表現、A24 の π のような)。最初の1カットの写真の色は残す
uniform vec4 uCar;   // 機材(作り直し): 効かせるか / 升1つの実画素(整数)/ 現れ具合 0..1 / -
uniform vec4 uCarL;  // 機材(作り直し): 灯り(x, y。実画素・下が原点 / 背景に届く半径(実画素)/ 背景の明るさ)
uniform vec4 uCarW;  // 機材(作り直し): 入れ替えの帯(起点 x, y。実画素・下が原点 / 帯の半分の幅(実画素)/ 出すか)
uniform float uKPat; // クライン(模様の版): 光のにじみを止める度合い(白と黒の硬い境を ぼかさない)
uniform float uLPn;  // LP: 送っている間は、版や反転をかけず、そのままの絵へ寄せる(枠線を、下の HTML の線と同じ色で見せる)
uniform vec4 uBokP;  // ?blur=1(管 → 銀河 → 網 のピンぼけ)だけ: x = 効かせるか / y = 反転の版で 紙の白を沈める度合い / z = 光(版の前の明るい所)を灯す度合い / w = 粗い粒の強さ。既定は 0 で、下の式は通らない
// 軽量化(2026-11-30): まわりの明るさの上限・下限を 8画素の升ごとに持つ小さな絵。にじみ・きらめき・外の輪郭は、まわりに しきい値を超える画素が無ければ 結果が 0 と決まっているので、読み出しを飛ばす(結果は同じ)
uniform sampler2D uMax; // r: まわりの明るさ(輝度)の上限 / g: まわりの明るさ(rgb の平均)の上限 / b: 同じく下限。上限は切り上げ、下限は切り捨ててある
uniform vec2 uMaxOn;    // x: 使うか(0 なら 飛ばさない)/ y: 確認用(?postdbg=1): 読み出しを行った所を色で出す(赤 = にじみ, 緑 = きらめき, 青 = 外の輪郭)
in vec2 vUv;
out vec4 o;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
// フィルムの粒: 画素ごとの白いノイズではなく、なめらかに つながった塊(値ノイズを2段)。
float hu(ivec2 q, int f){ uint x = uint(q.x) * 1597334677U ^ uint(q.y) * 3812015801U ^ uint(f) * 2654435769U; x ^= x >> 15; x *= 2246822519U; x ^= x >> 13; x *= 3266489917U; x ^= x >> 16; return float(x) / 4294967295.0; }
float vn(vec2 p, int f){
  vec2 i = floor(p), u = fract(p); u = u * u * (3.0 - 2.0 * u);
  ivec2 q = ivec2(i);
  return mix(mix(hu(q, f), hu(q + ivec2(1, 0), f), u.x), mix(hu(q + ivec2(0, 1), f), hu(q + ivec2(1, 1), f), u.x), u.y);
}
float grain(vec2 p, int f){ return ((vn(p, f) - 0.5) * 0.68 + (vn(p * 2.07 + 13.1, f + 7) - 0.5) * 0.32) * 2.6; }
// 粒の出方は明るさで変わる: 中間調でいちばん見え、深い黒と飛んだ白では消える(ネガの濃度の性質)。
// ---- 版の重ね(グラフィックの文法)。同じ絵を、いくつかの刷り方で同時に見せる(参考: 本人が集めた静止画のグラフィック)
float toneL(vec3 s){ float Y = dot(s, vec3(0.2126, 0.7152, 0.0722)); float Yc = max(Y - 0.006, 0.0); return clamp(Yc < 0.5 ? Yc * 0.96 : 0.48 + (Yc - 0.5) * 1.55, 0.0, 1.0); }
float toneAt(vec2 u){ return toneL(texture(uImg, u).rgb); }
float hk(float k, int s){ return hu(ivec2(int(k) * 7 + s, int(k) * 13 + s * 3), 4242 + s); }
float hot(vec2 u, float th){ return smoothstep(th, th + 0.08, dot(texture(uImg, u).rgb, vec3(0.2126, 0.7152, 0.0722))); }
// 刷り方: 1 反転 / 2 1ビット(縁がざらつく) / 3 画素の段のある輪郭線 / 4 縦の細線で埋める / 5 点の格子(LED・網点) / 6 市松(抜けたデータ)
vec3 gfxT(int tr, vec3 m, float Yc, vec2 cq, float dark, float alt){
  vec3 INK = vec3(0.03), PAP = vec3(0.94, 0.935, 0.92);
  if (tr == 1) return vec3(1.0) - m;
  if (tr == 2) { float th = 0.42 + (vn(cq * 0.9, 5) - 0.5) * 0.18; return Yc > th ? PAP : INK; }
  if (tr == 3) {
    float B = 3.0;
    vec2 g = (floor(cq / B) + 0.5) * B;
    vec2 ug = g * uDpr / uRes;
    float q0 = floor(toneAt(ug) * 3.0 + 0.5), qx = floor(toneAt(ug + vec2(B * uDpr / uRes.x, 0.0)) * 3.0 + 0.5), qy = floor(toneAt(ug + vec2(0.0, B * uDpr / uRes.y)) * 3.0 + 0.5);
    vec2 f = fract(cq / B);
    bool ln = (q0 != qx && f.x > 0.6) || (q0 != qy && f.y > 0.6);
    return alt > 0.5 ? (ln ? INK : PAP) : (ln ? PAP : INK);
  }
  if (tr == 4) {
    float line = step(fract(cq.x / 2.6), 0.34);
    bool subj = dark > 0.5 ? Yc > 0.42 : Yc < 0.42;
    return dark > 0.5 ? (subj ? mix(PAP, INK, line) : INK) : (subj ? mix(INK, PAP * 0.92, line) : PAP);
  }
  if (tr == 5) {
    float B = 6.0;
    vec2 g = (floor(cq / B) + 0.5) * B;
    float Lc = toneAt(g * uDpr / uRes);
    float r = B * 0.5 * sqrt(dark > 0.5 ? Lc : 1.0 - Lc) * 0.98;
    bool on = length(cq - g) < r;
    return dark > 0.5 ? (on ? PAP : INK) : (on ? INK : PAP);
  }
  if (tr == 6) { vec2 g = floor(cq / 7.0); return mod(g.x + g.y, 2.0) < 1.0 ? vec3(0.78) : vec3(0.93); }
  if (tr == 8) { // ソラリゼーション(印画紙の反転現象): 明るい所ほど反転し、明暗の境に細い白い線(マッキー線)が立つ
    float th = 0.5, s = Yc < th ? Yc / th : (1.0 - Yc) / (1.0 - th);
    float e1 = toneAt((cq + vec2(1.6, 0.0)) * uDpr / uRes), e2 = toneAt((cq + vec2(0.0, 1.6)) * uDpr / uRes);
    bool edge = (Yc > th) != (e1 > th) || (Yc > th) != (e2 > th);
    return edge ? PAP : vec3(0.02 + 0.86 * s * s);
  }
  if (tr == 9) { // 走査線(カメラ = 空間を線の像にする): 横線の太さが、その段の明るさで変わる
    float P = 4.0, row = (floor(cq.y / P) + 0.5) * P;
    float Lc = toneAt(vec2(cq.x, row) * uDpr / uRes);
    float w = dark > 0.5 ? Lc : 1.0 - Lc;
    bool on = abs(fract(cq.y / P) - 0.5) < w * 0.5;
    return dark > 0.5 ? (on ? PAP : INK) : (on ? INK : PAP);
  }
  if (tr == 7) { // ずれた写し: 主題の灰色の写しを、少しずらして地に置く(版ずれ)
    vec2 off = vec2(16.0, -7.0) * (alt > 0.5 ? 1.0 : -1.0);
    float e = toneAt((cq + off) * uDpr / uRes);
    bool es = dark > 0.5 ? e > 0.42 : e < 0.42, ms = dark > 0.5 ? Yc > 0.42 : Yc < 0.42;
    return (!ms && es) ? (dark > 0.5 ? vec3(0.4) : vec3(0.6)) : m;
  }
  return m;
}
// 割り付け: 拍ごとに型を選ぶ。静かな拍は、何もしない(余白)。
// 四角い区画はやめた(本人: 四角にしたり範囲を制限する必要のないものは、もっと広げる)。境は、雲のような島の形か、主題そのものの形。
float isle(vec2 cq, float k){ return vn(cq * 0.0062 + vec2(k * 3.17, uBeat.y * 0.1), 900) * 0.72 + vn(cq * 0.019 + vec2(1.7, k * 1.3), 901) * 0.28; }
float nearSubj(vec2 cq, float dark){
  float m = 0.0;
  for (int i = 0; i < 4; i++) { float a = float(i) * 1.5708 + 0.4; vec2 o = vec2(cos(a), sin(a)) * 9.0; float t = toneAt((cq + o) * uDpr / uRes); m = max(m, dark > 0.5 ? t : 1.0 - t); }
  return smoothstep(0.25, 0.5, m);
}
int gfxPick(vec2 cq, vec2 S, float Yc, out float rule, out float alt){
  rule = 0.0; alt = 0.0;
  int tpl = int(uBeat.z + 0.5);
  if (uBeat.x < 0.0 || tpl == 0) return 0;
  float k = uBeat.x;
  float h2 = hk(k, 2);
  alt = step(0.5, hk(k, 4));
  float subj = uDark > 0.5 ? step(0.42, Yc) : step(Yc, 0.42); // この画素が主題か
  if (tpl == 1) { // 島の反転: 雲のような島の中だけ白黒が入れ替わる。島の縁に細い線
    float v = isle(cq, k), th = 0.5 + 0.06 * (h2 - 0.5);
    rule = 1.0 - smoothstep(0.0, fwidth(v) * 1.1, abs(v - th));
    return v > th ? 1 : 0;
  }
  if (tpl == 2) return subj > 0.5 ? 5 : 0;                        // 主題だけを点の格子で刷る(地はそのまま)
  if (tpl == 3) return subj > 0.5 ? 4 : 3;                        // 地は輪郭線、主題は縦の細線
  if (tpl == 4) return nearSubj(cq, uDark) > 0.5 ? 5 : 2;         // 全体を1ビットに、主題のまわりだけ網点
  if (tpl == 5) { float v = isle(cq, k + 7.0); return (v > 0.6 && subj < 0.5) ? 6 : 3; } // 輪郭線の地に、島の形の市松
  if (tpl == 6) return 7;                                          // ずれた写し(版ずれ)
  if (tpl == 7) return 2;                                          // 全体を1ビット(墨の刷り)
  if (tpl == 8) return 8;                                          // ソラリゼーション(印画紙)
  if (tpl == 9) return 1;                                          // 全体の反転(ネガ)
  if (tpl == 10) return 9;                                         // 走査線(カメラ)
  if (tpl == 11) return subj > 0.5 ? 4 : 0;                        // 主題だけ縦の細線(線の束と重なってモアレ)
  return 0;
}
// ---- 機材(作り直し 2026-11-30): 画面に固定した升の模様で、面の陰影を出す(参考: 本人が挙げた loackme_ の作品。粒の群れではなく模様)。
// 升は画面に貼りついて動かない。下の絵(赤 = 面の明るさ、緑 − 青 = 機材である印)が、升の白黒を切り替える。半透明なしの2値。
// 明るさは 6段に切ってから 4×4 の配列と比べる(段: まばらな点 / 2升おきの点 / 市松 / 白地に黒い点 / 白地にまばらな黒い点 / 白べた)。段の境が、面の上の等高線になる。
// スキャンの面の荒れは、升より細かいので、模様の乱れとして出る(線の荒れではなく)。
const float B4[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);
float carV(vec2 fc, float paper){ // paper: 刷りの反転の拍(白い紙)。白黒を裏返すのではなく、壁が明るくなる(地は白に近い段、機材と影は そのまま)。裏返すと、機材の暗い面が地と同じ模様になって、機材が消えた
  float cd = uCar.y; // 升1つの実画素(整数)。機材の絵は、升1つ = 1画素で、描く面の左下の隅にある
  ivec2 g = ivec2(floor(fc / cd));
  vec2 pc = (vec2(g) + 0.5) * cd;
  vec4 s0 = texelFetch(uImg, g, 0);
  float m0 = step(0.5, s0.g), ln0 = m0 * step(s0.g, 0.8); // 機材か / 稜線か
  // まわりの升: 明るさは、同じ面(奥行きが近い)どうしで ならす。手前の面がすぐ隣にある升は、黒い線にする(重なりの境。輪郭線は引かず、黒い すき間で切る)
  float sf0 = m0 * (1.0 - ln0);
  float acc = s0.r * sf0 * 2.0, wt = sf0 * 2.0, nb = 0.0, edge = 0.0, th = 0.014, acA = 0.0, wtA = 0.0;
  vec2 db = vec2(0.0), dm = vec2(0.0);
  for (int i = 0; i < 4; i++) {
    ivec2 d = i == 0 ? ivec2(1, 0) : i == 1 ? ivec2(-1, 0) : i == 2 ? ivec2(0, 1) : ivec2(0, -1);
    vec4 s = texelFetch(uImg, max(g + d, ivec2(0)), 0);
    float m = step(0.5, s.g), sf = m * step(0.8, s.g), dz = s.b - s0.b;
    float same = sf * step(abs(dz), th);
    acc += s.r * same; wt += same; nb += m; acA += s.r * sf; wtA += sf;
    if (i == 0 || i == 2) { db.x = dz; dm.x = sf; }
    else { // 向かい合う2つの升と比べる。一様な傾きの面(片方が手前、もう片方が同じだけ奥)は、境ではない
      float a = db.x * dm.x, c = dz * sf;
      if (max(a, c) > th && (a + c > th || dm.x * sf < 0.5)) edge = 1.0;
    }
  }
  float lum = ln0 > 0.5 ? acA / max(wtA, 1e-3) : acc / max(wt, 1e-3);
  if (nb > 2.5 && m0 < 0.5) { m0 = 1.0; edge = 0.0; lum = acA / max(wtA, 1e-3); } // 面の点のすき間(まわりが機材)は埋める
  if (ln0 > 0.5) edge = 0.0;
  // 現れ方: 粒が集まるのではなく、しきい値が斜めに下がってくる(黒 → まばらな点 → 市松 → 形)
  float d01 = (dot(pc / uRes, vec2(0.47, -0.88)) + 0.88) / 1.35;
  float devS = max(0.0, (1.0 - uCar.z) * 1.6 - (1.0 - d01) * 0.9);
  float dens;
  if (m0 < 0.5) {
    // 地: 灯りに照らされた壁。灯りのまわりに、模様の段の輪ができる(市松 → 2升おきの点 → まばらな点 → 黒)。白べたにはしない(白べたは機材の面だけ)
    vec2 dl = pc - uCarL.xy;
    float bl = max(uCarL.w / (1.0 + dot(dl, dl) / (uCarL.z * uCarL.z)) - devS, paper > 0.5 ? 0.02 : 0.0);
    // 機材の影: 壁の この升から灯りへ向かう途中に機材があれば、黒
    vec2 tl = (uCarL.xy - pc) / cd;
    for (int k = 1; k <= 4; k++) { ivec2 qq = g + ivec2(floor(tl * (0.042 * float(k)) + 0.5)); if (texelFetch(uImg, max(qq, ivec2(0)), 0).g > 0.5) bl = 0.0; }
    if (nb > 0.5) bl = 0.0; // 機材のきわは、黒い すき間で切る
    { float tf = smoothstep(40.0, 110.0, (uRes.y - pc.y) / uDpr); if (paper < 0.5) bl *= tf; else if (bl > 0.0) bl = mix(1.0, bl, tf); } // 白い紙の拍では、上端は白べた // 画面の上端(メニューの字の下)は、地の模様を出さない(字が読めなくなる)
    dens = bl < 0.1 ? 0.0 : bl < 0.26 ? 2.0 : bl < 0.46 ? 4.0 : 8.0;
    if (paper > 0.5 && bl > 0.0) dens = dens < 1.0 ? 12.0 : dens < 3.0 ? 14.0 : 16.0; // 白い紙の拍: 灯りの近くは白べた、離れると 白地に黒い点。影と きわ(bl = 0)は黒のまま
  } else {
    lum -= devS;
    dens = lum <= 0.0 ? 0.0 : lum < 0.16 ? 2.0 : lum < 0.32 ? 4.0 : lum < 0.5 ? 8.0 : lum < 0.68 ? 12.0 : lum < 0.84 ? 14.0 : 16.0;
    if (edge > 0.5) dens = 0.0;
  }
  ivec2 ip = g & 3;
  float v = B4[ip.x + ip.y * 4] < dens ? 1.0 : 0.0;
  if (ln0 > 0.5 && devS < 0.3) v = dens >= 8.0 ? 0.0 : 1.0; // 稜線: 明るい面の上では黒、暗い面の上では白
  if (uCarW.w > 0.5) { float d = abs(dot(pc - uCarW.xy, vec2(0.4695, -0.8829))); if (abs(d - uCarW.z) < cd) v = 1.0; } // 入れ替えの帯の縁: 升1つぶんの白い段々の線
  return v;
}
// ---- 機材(線の磨き 2026-11-30): 外の輪郭。黒い体(墨の色。地の黒より わずかに明るい)と地の境を、太い白でなぞる。
// まわりの円(半径 uCarO.y)の中で「地でない」画素の割合を数え、割合が半分の所(= 境)を中心に、幅 uCarO.z の帯を白にする。
// 割合で見るので、体の板の ふちの でこぼこ・体の中の小さな穴・細い線の にじみ では線が乱れない(境が 円の大きさで ならされる)。
// (はじめは 8方向に体があるかを見て塗った。板の ふちの段々が そのまま輪郭の がたつきになった)
uniform vec4 uCarO; // 出す度合い / 円の半径(実画素)/ 帯の半分の幅(割合の単位。0.5 で円いっぱい)/ 光のにじみを控える度合い。4次元の輪の作り直しでも使う
float lnLum(vec2 p){ return dot(texture(uImg, p / uRes).rgb, vec3(0.3333)); }
uniform float uCarT; // 字(?type=mix)の 4次元の輪の間だけ 1。既定は 0 で、carOut は 下の もとの式のまま
// 字(?type=mix): 輪の外の輪郭を数える時、地の上の白い字を「輪の体」に数えない。地の上の字は、白の 赤と青を入れ替えた色(見分けのつかない差)で刷ってあり、それで見分ける
// (数えると、地の上の細い白い字が 輪郭の白で縁どられて、太く けば立った。円を大きくして避けると、輪の輪郭のほうが荒れた。光として足して刷ると、字が まだらになった)
float lnB(vec2 p){ vec3 c = texture(uImg, p / uRes).rgb; float l = dot(c, vec3(0.3333)), d = c.b - c.r; return l > 0.022 && !(l > 0.08 && d > 0.012 * l && d < 0.055 * l) ? 1.0 : 0.0; }
float carOutT(vec2 fc){
  float f = lnB(fc) * 1.5;
  for (int i = 0; i < 8; i++) {
    float a = float(i) * 0.7853982;
    f += lnB(fc + vec2(cos(a + 0.2), sin(a + 0.2)) * uCarO.y) * 1.6;
    f += lnB(fc + vec2(cos(a + 0.6), sin(a + 0.6)) * uCarO.y * 0.72);
    f += lnB(fc + vec2(cos(a + 0.05), sin(a + 0.05)) * uCarO.y * 0.4) * 0.6;
  }
  f /= 1.5 + 8.0 * 3.2;
  return 1.0 - smoothstep(uCarO.z, uCarO.z + 0.1, abs(f - 0.5));
}
float carOut(vec2 fc){
  if (uCarT > 0.5) return carOutT(fc);
  const float TH = 0.022;
  float f = step(TH, lnLum(fc)) * 1.5;
  for (int i = 0; i < 8; i++) {
    float a = float(i) * 0.7853982;
    f += step(TH, lnLum(fc + vec2(cos(a + 0.2), sin(a + 0.2)) * uCarO.y)) * 1.6;
    f += step(TH, lnLum(fc + vec2(cos(a + 0.6), sin(a + 0.6)) * uCarO.y * 0.72));
    f += step(TH, lnLum(fc + vec2(cos(a + 0.05), sin(a + 0.05)) * uCarO.y * 0.4)) * 0.6;
  }
  f /= 1.5 + 8.0 * 3.2;
  return 1.0 - smoothstep(uCarO.z, uCarO.z + 0.1, abs(f - 0.5));
}
float grainAmt(float l, float shadow){ return smoothstep(0.0, 0.18, l + shadow) * (1.0 - smoothstep(0.7, 1.0, l)) * (0.55 + 0.45 * (1.0 - abs(l * 2.0 - 0.9))); }
void main(){
  float an = uAnalog; float dg = 1.0 - an;
  vec2 px = 1.0 / uRes;
  float g2 = uGrade.x, g3 = uGrade.y, g4 = uGrade.z;
  // 3D(35mm): フィルムのゲートの揺れ。1画素に満たない、ゆっくりした縦横の揺れ。
  vec2 uv = vUv + vec2(sin(uTime * 1.7) * 0.35, sin(uTime * 2.3 + 1.0) * 0.55 + sin(uTime * 13.0) * 0.12) * px * max(g3, uCine * 1.4);
  vec3 c = texture(uImg, uv).rgb;
  // 光の分散(3D・4D): 白い光のふちが、わずかに虹に分かれる(レンズのフレアではなく、光そのものの分散)。
  // 光源(触っている間は指、ふだんは画面の中央)から外へ、赤は外側・青は内側にずれる。中心ほど弱く、遠いほど強い。
  float dk = (0.75 * uGrade.y + 0.7 * uGrade.z) * (1.0 - 0.7 * uKPat); // クライン(模様の版): 細かい帯が 色の縞に見えるので、虹のにじみは 3割に
  if (dk > 0.001) {
    vec2 lc = mix(uRes * 0.5, uSunG.xy, clamp(uSunG.z, 0.0, 1.0));
    vec2 dv = gl_FragCoord.xy - lc;
    float dl = length(dv);
    vec2 off = dv / max(dl, 1.0) * (0.45 + 1.9 * dl / uRes.y) * max(uDpr, 1.0) * dk / uRes;
    c.r = texture(uImg, uv - off).r;
    c.b = texture(uImg, uv + off).b;
  }
  // デジタル: 色が少し割れ、細い走査線が入る
  float sh = dg * 1.2;
  c.r = mix(c.r, texture(uImg, vUv + vec2(px.x * sh, 0.0)).r, dg);
  c.b = mix(c.b, texture(uImg, vUv - vec2(px.x * sh, 0.0)).b, dg);
  c *= 1.0 - dg * 0.07 * (0.5 + 0.5 * sin(gl_FragCoord.y * 3.14159 * 0.5));
  vec3 mxv = uMaxOn.x > 0.5 ? texelFetch(uMax, ivec2(gl_FragCoord.xy) / 8, 0).rgb : vec3(1.0, 1.0, 0.0);
  vec3 dbgV = vec3(0.0);
  // 外の輪郭は、まわりの円が ぜんぶ地(平均 < 0.022)か ぜんぶ体(≥ 0.022)なら 0(c は 0 以上なので max(c, 0) = c)。その時は 25回の読み出しを飛ばす
  if (uCarO.x > 0.001 && mxv.g >= 0.02 && (uCarT > 0.5 || mxv.b <= 0.0245)) { dbgV.b = 1.0; c = max(c, vec3(0.925, 0.918, 0.895) * carOut(gl_FragCoord.xy) * uCarO.x); } // 機材(線の磨き): 外の輪郭(このあとの刷りの反転・粒は、ほかの線と同じに掛かる)
  // アナログ: 粒子、周辺の落ち、黒の浮き、わずかな暖かさ
  float n = h(floor(gl_FragCoord.xy / 1.5) + fract(uTime * 7.0) * 91.0) - 0.5;
  c += n * 0.05 * an * (1.0 - clamp(uGrade.x + uGrade.y + uGrade.z, 0.0, 1.0)); // 立体の版では、下のパートごとの粒に置き換える
  vec2 q = vUv - 0.5;
  c *= mix(1.0, 1.0 - VIG.x * dot(q, q) * 2.0, an);
  c = mix(c, c * vec3(1.03, 1.0, 0.93) + 0.012, an);

  // ---- パートごとのグレーディング(A24 の作品の、色の応答・粒子・ハレーション・ゲートの揺れ を参考に)
  // 写真の色相は変えない。変えるのは、明暗の応答・光のにじみ・粒の質感だけ。
  if (g2 + g3 + g4 > 0.001) {
    float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
    // 光のにじみ: 明るい所のまわりを、黄金角で12点拾う
    float th = mix(0.6, 0.22, g4);
    float R = uRes.y * mix(0.010, 0.016, g4);
    vec3 bl = vec3(0.0), blr = vec3(0.0), wr = vec3(0.0);
    // 軽量化: にじみ(bl・blr)は c3・c4 にしか足されず、g3・g4 が掛かる。g3 = g4 = 0 の時(紙の場面)、掛ける数が 0 の時(クラインの模様)、まわりに しきい値 th を超える画素が無い時は、12回の読み出しを飛ばす(どれも 結果は 0 で同じ)
    bool blOn = g3 + g4 > 0.0 && 1.0 - uCarO.w * uCarO.x != 0.0 && 1.0 - uKPat != 0.0 && mxv.r >= th - 0.002;
    if (blOn) dbgV.r = 1.0;
    if (blOn) for (int i = 0; i < 12; i++) {
      float a = float(i) * 2.39996 + uTime * 0.0;
      float r = (float(i) + 1.0) / 12.0 * R;
      vec3 s = texture(uImg, uv + vec2(cos(a), sin(a)) * r * px).rgb;
      float sl = dot(s, vec3(0.2126, 0.7152, 0.0722));
      vec3 e = s * smoothstep(th, th + 0.25, sl);
      bl += e;
      // 虹のにじみ: 近い光は青く、遠い光は赤くにじむ(光の輪が、虹の順に分かれる)
      vec3 sp = clamp(abs(fract((1.0 - float(i) / 11.0) * 0.66 + vec3(0.0, 2.0 / 3.0, 1.0 / 3.0)) * 6.0 - 3.0) - 1.0, 0.0, 1.0);
      blr += dot(e, vec3(0.3333)) * sp; wr += sp;
    }
    bl /= 12.0; blr /= max(wr, vec3(1e-3));
    bl *= 1.0 - uCarO.w * uCarO.x; blr *= 1.0 - uCarO.w * uCarO.x; bl *= 1.0 - uKPat; blr *= 1.0 - uKPat; // 機材(線の磨き): 線が太く多いので、にじみを控える(重なって白い塊になった)
    // にじみは、明るい所の「外側」にだけ出す(明るい所そのものの色、つまり写真の色は変えない)
    bl *= 1.0 - smoothstep(th - 0.1, th + 0.2, lum);
    // 2D(刷り): 黒が紙の上の墨のように少し浮き、ハイライトは紙の白で止まる。彩度をわずかに落とす。
    vec3 c2 = mix(c, vec3(lum), 0.07);
    c2 = 0.03 + c2 * 0.93;
    c2 = c2 / (1.0 + 0.12 * c2) * 1.1;
    // 3D(35mm): 肩と足のあるフィルムの応答、中間調をわずかに暖かく、赤いハレーション、粗めの粒子
    vec3 c3 = c * 0.72 + c * c * (3.0 - 2.0 * c) * 0.28;
    c3 = c3 / (1.0 + 0.18 * max(c3 - 0.6, 0.0));
    float mid = smoothstep(0.15, 0.45, lum) * (1.0 - smoothstep(0.55, 0.9, lum));
    c3 *= mix(vec3(1.0), vec3(1.035, 1.0, 0.965), mid);
    c3 += mix(bl, blr, 0.65) * 0.55; // にじみは、少し虹がかる(本人: グレアや虹っぽい光のにじみの色はあっていい)
    // 4D(光): 黒は沈めきる。光の線は、にじんで空気に溶ける。
    vec3 c4 = max(c - 0.012, 0.0) * 1.03;
    c4 += mix(bl * vec3(0.85, 0.9, 1.0), blr, 0.3) * 0.78;
    c = c * (1.0 - g2 - g3 - g4) + c2 * g2 + c3 * g3 + c4 * g4;

    // ---- 粒(グレイン)。パートごとに、粒の大きさ・動き方・色の混ざり方を変える。
    // 軽量化: 映画の見え方が 1 の間(展開の 1.4秒から先)は、この粒は 0 を掛けて足されるだけなので、計算しない
    if (uCine < 1.0) {
    vec2 cp = gl_FragCoord.xy / max(uDpr, 1.0); // CSS の画素で
    int fr = int(floor(uTime * 24.0));          // フィルムは毎秒24コマ。粒も24回だけ入れ替わる(60回だとデジタルのノイズに見える)
    float lc = dot(c, vec3(0.2126, 0.7152, 0.0722));
    vec3 gr = vec3(0.0);
    // 2D 刷り: 紙の目。動かない、細かい粒(刷った紙は、時間で粒が変わらない)
    if (g2 > 0.001) gr += vec3(grain(cp / 1.05, 3)) * 0.072 * (0.55 + 0.45 * grainAmt(lc, 0.08)) * smoothstep(0.02, 0.12, lc) * g2; // 紙の白にも目が残る(白で消えるのはフィルムの性質。紙は違う)
    // 3D 35mm: 細かめの粒が毎コマ入れ替わる。色の層ごとに、粒が少しずれる(カラーネガの3層)
    if (g3 > 0.001) {
      float m = grain(cp / 1.5, fr);
      vec3 ch = vec3(grain(cp / 1.5 + 31.7, fr + 101), grain(cp / 1.5 + 57.3, fr + 211), grain(cp / 1.5 + 83.9, fr + 307));
      gr += (vec3(m) * 0.78 + ch * 0.22) * 0.062 * grainAmt(lc, 0.03) * g3;
    }
    // 4D 16mm: 粗い粒。暗い所にも少し残り、闇そのものが ざらつく(夜の場面の増感した粒)
    if (g4 > 0.001) {
      float m = grain(cp / 2.7, fr);
      float cg = grain(cp / 2.7 + 41.3, fr + 409);
      gr += (vec3(m) + vec3(cg, -cg * 0.4, -cg * 0.6) * 0.18) * (0.075 * grainAmt(lc, 0.0) + 0.011) * g4;
    }
    c += gr * (1.0 - uCine);
    }
  }
  // 画面のきまり(無限): 画面の中心に、画面そのものを 小さく・回して 何重にも重ねる。光は足し合わせる(黒地なので、奥へ続く入れ子に見える)
  if (uDroste > 0.001) {
    float asp = uRes.x / uRes.y;
    vec2 cu = (vUv - 0.5) * vec2(asp, 1.0);
    vec3 acc = vec3(0.0);
    for (int k = 1; k <= 6; k++) {
      float sc = pow(2.1, float(k));
      float an = float(k) * 0.42 + uTime * 0.07;
      vec2 qv = mat2(cos(an), sin(an), -sin(an), cos(an)) * (cu * sc);
      vec2 su = qv / vec2(asp, 1.0) + 0.5;
      if (su.x > 0.0 && su.x < 1.0 && su.y > 0.0 && su.y < 1.0) acc += texture(uImg, su).rgb * pow(0.78, float(k));
    }
    c += acc * uDroste;
  }
  // ---- 映画の見え方(π: 増感した白黒の反転フィルム)。白は飛ばし、黒は沈める。粗い粒、コマごとの明滅、いびつな周辺の落ち、ときどき ごみ
  if (uCine > 0.001) {
    int fq = int(floor(uTime * 24.0));
    vec2 cq = gl_FragCoord.xy / max(uDpr, 1.0);
    float Y = dot(c, vec3(0.2126, 0.7152, 0.0722));
    vec3 ch = c - vec3(Y);
    // 調子: 暗い側はほぼそのまま(細い光の線を消さない)、明るい側は急に飛ぶ
    float Yc = max(Y - 0.006, 0.0);
    Yc = Yc < 0.5 ? Yc * 0.96 : 0.48 + (Yc - 0.5) * 1.55;
    Yc *= 1.0 + (hu(ivec2(7, 3), fq) - 0.5) * VIG.w; // コマごとの明滅
    vec3 m = vec3(clamp(Yc, 0.0, 1.0)) + ch * 0.3 * smoothstep(0.15, 0.6, Y); // 色は、光のふちにだけ少し残す
    int trP = 0;
    { float rule, alt; vec3 m0 = m; int tr = gfxPick(cq, uRes / max(uDpr, 1.0), clamp(Yc, 0.0, 1.0), rule, alt); trP = tr; if (tr > 0) m = gfxT(tr, m, clamp(Yc, 0.0, 1.0), cq, uDark, alt);
      if (uBokP.x > 0.5 && tr == 1) m = max((vec3(1.0) - m0) * (1.0 - uBokP.y), m0 * uBokP.z); m = mix(m, vec3(dot(m, vec3(0.3333)) > 0.5 ? 0.03 : 0.94), clamp(rule, 0.0, 1.0)); } // ?blur=1: ぼけている間に、反転の版(白い紙)から そのままの版(黒い地)へ。紙の白が先に沈み、ぼけた光が後から灯る(1コマで反転させない)
    if (uCar.x > 0.5) { float cvv = carV(gl_FragCoord.xy, trP == 1 ? 1.0 : 0.0); m = mix(vec3(0.03), vec3(0.94, 0.935, 0.92), cvv); } // 機材(作り直し): 升の模様の2値。刷りの反転(白い紙)では白黒を入れ替える
    vec2 qv = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
    m *= 1.0 - (1.0 - uCar.x) * (1.0 - 0.6 * uKPat) * (trP == 1 ? VIG.z : VIG.y) * smoothstep(0.22, 0.9, length(qv * vec2(1.2, 0.92) + vec2(0.0, 0.03))); // 周辺の落ちは控えめに(参照は平らな刷り。紙が灰色に濁って見えた) // 反転の版(白い紙)では、周辺の落ちを弱く(白い紙が、灰色に濁って見えた)
    // 粒: 16mm の反転フィルム。粗く、白にもはっきり出る。黒にも少し
    // (本人「グレインが粗い」: 粒の大きさを約半分に、強さを約6割に。細かい方は画面の画素の大きさ)
    float gq = grain(cq / 1.15, fq + 900) * 0.7 + grain(gl_FragCoord.xy / 1.3, fq + 1700) * 0.35;
    float lm = dot(m, vec3(0.3333));
    m += gq * (0.011 + 0.074 * smoothstep(0.02, 0.35, lm) * (1.0 - 0.4 * smoothstep(0.85, 1.0, lm))) * (1.0 - 0.45 * uCar.x);
    if (uBokP.x > 0.5 && uBokP.w < 0.0) { float ta = 1.0 - texelFetch(uImg, ivec2(gl_FragCoord.xy), 0).a; float gb = grain(cq / 1.9, fq + 2300) * 0.75 + grain(cq / 3.1, fq + 2900) * 0.4; m += gb * (-uBokP.w) * 0.16 * smoothstep(0.0, 0.5, ta); } // ?blur=1(2026-12-04): 動きの尾の上にだけ、地より粗い粒
    if (uBokP.x > 0.5 && uBokP.w > 0.0) { float gb = grain(cq / 1.9, fq + 2300) * 0.75 + grain(cq / 3.1, fq + 2900) * 0.4; m += gb * uBokP.w * (0.012 + 0.15 * smoothstep(0.03, 0.55, lm) * (1.0 - 0.5 * smoothstep(0.9, 1.0, lm))); } // ?blur=1: ぼけた光の上の粗い粒(地の粒より粗く、明るい所ほど見える)
    // ごみ: コマごとに、ときどき小さな点
    vec2 cell = floor(cq / 48.0);
    float hh = hu(ivec2(cell), fq + 333);
    if (hh < 0.004) {
      vec2 sp = (cell + vec2(hu(ivec2(cell) + 11, fq), hu(ivec2(cell) + 29, fq))) * 48.0;
      m = mix(m, vec3(hh < 0.0022 ? 0.95 : 0.0), (1.0 - smoothstep(0.6, 1.7, length(cq - sp))) * 0.8);
    }
    c = mix(c, m, uCine);
  }
  // グレア: いちばん明るい所(重なって飽和した光、照らされた面)にだけ、十字の細いきらめき(本人が見せた、クロームのきらめき)
  if (uGlare > 0.001 && mxv.r >= mix(0.94, 0.8, uGrade.z) - 0.002) { // 軽量化: まわりに しきい値を超える画素が無ければ、きらめきは 0。24回の読み出しを飛ばす
    dbgV.g = 1.0;
    float gs = 0.0, hth = mix(0.94, 0.8, uGrade.z); // 4次元(光の線)では、重なった所がきらめく
    for (int k = 1; k <= 6; k++) {
      float d = float(k) * 2.1 * max(uDpr, 1.0);
      float w = 1.0 - float(k) / 7.0;
      vec2 ox = vec2(d * px.x, 0.0), oy = vec2(0.0, d * px.y);
      gs += w * w * (hot(uv + ox, hth) + hot(uv - ox, hth) + hot(uv + oy, hth) + hot(uv - oy, hth));
    }
    c += vec3(0.95, 0.97, 1.0) * gs * 0.16 * uGlare;
  }
  // 場面の変わり目: 明るさの山(Marterium「Swirl」: 形が変わる所で光が強くなる)と、色を反転した1コマ(mnowakdesign)
  c *= 1.0 + uBoost;
  c = mix(c, vec3(1.0) - c, uInv);
  if (uLPn > 0.0) c = mix(c, texture(uImg, vUv).rgb, uLPn);
  o = vec4(max(c, 0.0), 1.0);
  if (uMaxOn.y > 0.5) o = vec4(dbgV, 1.0);
}`;

// 軽量化(2026-11-30): 仕上げの読み出しを飛ばすための、まわりの明るさの上限・下限の絵を作る(8画素の升ごと)
// 1) 升の中の 64画素の 上限・下限 → 2) 横に広げる → 3) 縦に広げる(にじみ・きらめき・外の輪郭が読みに行く半径ぶん)
export const MAXR_FS = `#version 300 es
precision highp float;
uniform sampler2D uImg;
uniform ivec2 uSz; // もとの絵の大きさ
out vec4 o;
void main(){
  ivec2 b = ivec2(gl_FragCoord.xy) * 8;
  float ml = 0.0, mm = 0.0, mn = 1.0;
  for (int y = 0; y < 8; y++) for (int x = 0; x < 8; x++) {
    vec3 c = texelFetch(uImg, min(b + ivec2(x, y), uSz - 1), 0).rgb;
    ml = max(ml, dot(c, vec3(0.2126, 0.7152, 0.0722)));
    float m = dot(c, vec3(0.3333)); mm = max(mm, m); mn = min(mn, m);
  }
  // 8ビットに入れる時、上限は 1段 切り上げ、下限は 1段 切り捨てる(丸めで「超えていない」と見誤らないように)
  o = vec4(min(1.0, (floor(ml * 255.0) + 1.0) / 255.0), min(1.0, (floor(mm * 255.0) + 1.0) / 255.0), max(0.0, (ceil(mn * 255.0) - 1.0) / 255.0), 1.0);
}`;
export const MAXD_FS = `#version 300 es
precision highp float;
uniform sampler2D uImg;
uniform ivec2 uSz;  // 小さな絵の大きさ
uniform ivec3 uDir; // 広げる向き(x, y)と、広げる升の数
out vec4 o;
void main(){
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec3 m = vec3(0.0, 0.0, 1.0);
  for (int i = -8; i <= 8; i++) {
    if (abs(i) > uDir.z) continue;
    vec3 s = texelFetch(uImg, clamp(p + uDir.xy * i, ivec2(0), uSz - 1), 0).rgb;
    m.rg = max(m.rg, s.rg); m.b = min(m.b, s.b);
  }
  o = vec4(m, 1.0);
}`;

// ---- クライン(模様の版 2026-11-30。本人「4次元以降がただ歪むだけ」「動かさなくても強さがある必要」。採点: ぼやけている・15秒ほぼ同じ絵・四辺に触れない)
// 粒で極限集合を打つのをやめ、画素ごとに「その点が群のどのタイルにあるか」を求めて、白か黒かに決める(半透明なし)。
// 群: マスキットの切片の群(生成元 a(z) = i·t + 1/z と b(z) = z + 2。t = ta + i·tb)。引き戻し方は Jos Leys の速い手順:
//   帯(0 ≤ y ≤ ta)の中へ b で戻す → 分け目の線より上なら 180度 回す → a を当てる、を繰り返す。帯の外へ出たら「円板」、2つの点を行き来しはじめたら「円板の外の地」。
// 絵: 円板 = 白い面(縁に細い黒)。地 = 引き戻した回数の偶奇で 白黒の帯(極限集合へ向かって、帯が限りなく細かくなる)。
// 潜る: a の吸い込む不動点 p を画面の渦の中心に置く(w = (z − p)/(z − q) で a は w → λw)。λ 倍しても同じ絵なので、寄りつづけても終わらない(k = 何回 λ で戻したか)。
// 指・マウス: 位置が t(群の生成元そのもの)になる。横 = ねじれ tb(渦の腕の数・巻きの きつさ)、縦 = 境(群が壊れる所)への近さ(円板が角を生やし、渦の中に渦が生える)。
// 深さ(n + k − 寄った分)で 帯を出す範囲・白く埋める範囲を決める(帯が段々に現れ、終わりは 白が渦の目と極限集合から広がって 紙の白へ)。
export const KP_FS = `#version 300 es
precision highp float;
uniform vec4 uKA; // (ta, tb, 寄った分(対数), 回した分(rad))
uniform vec4 uKB; // (渦の中心 x, y(実画素。下が原点), 帯を出す深さ, 白く埋める深さ)
uniform vec4 uKC; // 生成元 a の不動点: 吸い込む p(xy)と 湧き出す q(zw)
uniform vec4 uKD; // (log|λ|, arg λ, 円板の縁の黒い線の幅(実画素), 帯の白黒の入れ替え 0/1)
uniform vec4 uKE; // (w = 1 の円の半径(実画素), 白の明るさ, -, -)
out vec4 o;
vec2 cmul(vec2 a, vec2 b){ return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }
vec2 cdiv(vec2 a, vec2 b){ return vec2(a.x * b.x + a.y * b.y, a.y * b.x - a.x * b.y) / max(dot(b, b), 1e-20); }
void main(){
  float ta = uKA.x, tb = uKA.y, Lr = uKD.x, La = uKD.y;
  vec2 d = gl_FragCoord.xy - uKB.xy; float r = max(length(d), 1e-3);
  float lw = log(r / uKE.x) + uKA.z, an = atan(d.y, d.x) + uKA.w;
  float k = floor(lw / Lr); lw -= k * Lr; an -= k * La;
  float mw = exp(lw);
  vec2 w = mw * vec2(cos(an), sin(an)), om = vec2(1.0, 0.0) - w;
  vec2 z = cdiv(uKC.xy - cmul(uKC.zw, w), om);
  float dz = length(uKC.xy - uKC.zw) / max(dot(om, om), 1e-12) * mw / r; // 画面の1画素が、z の平面で どれだけの長さか
  float n = 0.0; int fl = 0;
  if (z.y < 0.0 || z.y > ta) fl = 1;
  else {
    vec2 lz = z + 1.0, llz = z - 1.0;
    float sl = tb / ta, kk = 7.2 - (1.95 - ta) * 15.0, kq = (2.0 * ta - 1.95) / 4.0;
    for (int i = 0; i < 36; i++) {
      z.x += sl * z.y; z.x = mod(z.x + 1.0, 2.0) - 1.0; z.x -= sl * z.y;
      float sx = z.x + tb * 0.5;
      if (z.y >= ta * 0.5 + kq * sign(sx) * (1.0 - exp(-kk * abs(sx)))) z = vec2(-tb, ta) - z;
      float ir = 1.0 / max(dot(z, z), 1e-20);
      z = vec2(-tb + z.x * ir, ta - z.y * ir); dz *= ir; n += 1.0;
      if (z.y < 0.0 || z.y > ta) { fl = 1; break; }
      vec2 dd = z - llz; if (dot(dd, dd) < 1e-6) { fl = 2; break; }
      llz = lz; lz = z;
    }
  }
  float Dr = n + k - uKA.z / Lr; // 画面の上での深さ(渦の目と極限集合へ向かって増える。時間では変わらない)
  float v = 1.0;
  if (fl == 1) { float dep = z.y < 0.0 ? -z.y : z.y - ta; v = smoothstep(uKD.z - 0.7, uKD.z + 0.7, dep / max(dz, 1e-20)); } // 円板: 白。縁から uKD.z 画素までは黒(円板と白い帯を分ける線。終わりは この線が太って、小さな円板から消える)
  else if (fl == 2) { float par = mod(n + k + uKD.w, 2.0); v = Dr > uKB.w ? 1.0 : Dr <= uKB.z ? par : 0.0; }
  else v = Dr > uKB.w ? 1.0 : 0.0;
  o = vec4(vec3(0.985, 0.98, 0.962) * uKE.y * v, 1.0);
}`;

// ---- 字の層(試し ?type=1 だけ。2026-11-29 本人「マグニフィックとかの生成で止め絵を作って採用できるものを実装してみたら？」)
// 止め絵 A(アポロニウスの網に、細い長体の字の列)の写し。字は画面に固定し、網だけが潜って動く。
// 字が出るのは、画面の幅に近い大きな円の中だけ(円の縁の点の帯から少し離す)。それより小さな円の中では消える。
// 円が育つにつれ、円の中に字が満ちてくる(縁からの距離で決めるので、字は円の形に切り抜かれる)。
// 円の形は、粒の網(dGaskDive)と同じ式で、画素ごとに求める(下の関数は VS の同じ名前の関数の写し)。
export const TYPE_FS = `#version 300 es
precision highp float;
uniform sampler2D uTypeTex; // 字の型(画面と同じ大きさ。赤 = 字の濃さ)
uniform vec2 uView;         // 画面の大きさ(CSS の画素)
uniform float uDprT;        // CSS の1画素あたりの実画素
uniform vec4 uTy;           // (網の潜りの位相, 出入り 0〜1, -, -)
out vec4 o;
const vec3 D_PAPER = vec3(0.925, 0.918, 0.895); // 刷りの反転(白い紙)の前の色: 白 = 墨
const vec2 GKP = vec2(-0.894427191, 4.788854382), GKQ = vec2(0.894427191, 1.211145618);
const float GKLN = 5.774542;
vec2 gcm(vec2 a, vec2 b){ return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }
vec2 gcd(vec2 a, vec2 b){ return vec2(a.x * b.x + a.y * b.y, a.y * b.x - a.x * b.y) / max(dot(b, b), 1e-30); }
vec2 gcj(vec2 a){ return vec2(a.x, -a.y); }
void gkPush(vec2 na, vec2 nb, vec2 nc, vec2 nd, bool e, inout vec4 M0, inout vec4 M1, inout bool f){
  vec2 a = M0.xy, b = M0.zw, c = M1.xy, d = M1.zw;
  if (e) { a = gcj(a); b = gcj(b); c = gcj(c); d = gcj(d); }
  M0 = vec4(gcm(na, a) + gcm(nb, c), gcm(na, b) + gcm(nb, d));
  M1 = vec4(gcm(nc, a) + gcm(nd, c), gcm(nc, b) + gcm(nd, d));
  f = f != e;
}
vec2 gkInv(vec4 M0, vec4 M1, bool f, vec2 u){ vec2 z = gcd(gcm(M1.zw, u) - M0.zw, M0.xy - gcm(M1.xy, u)); return f ? gcj(z) : z; }
vec2 gkScr(vec2 w, float Z, vec2 ro){ vec2 zt = gcm(gcd(w - GKP, w - GKQ), ro) * Z; return uView * 0.5 + vec2(zt.x, -zt.y); }
vec2 gkW(vec2 s, float Z, vec2 ro){ vec2 zt = gcd(vec2(s.x - uView.x * 0.5, uView.y * 0.5 - s.y) / Z, ro); return gcd(GKP - gcm(zt, GKQ), vec2(1.0, 0.0) - zt); }
// 画面の1点を含む穴(円)の、画面の上の中心 C と半径を返す(ほぼ直線の縁なら 1e6 を返し、縁までの距離を dL に入れる)
float gkHoleC(vec2 s, float Z, vec2 ro, out vec2 C, out float dL){
  vec2 w = gkW(s, Z, ro);
  vec4 M0 = vec4(1.0, 0.0, 0.0, 0.0), M1 = vec4(0.0, 0.0, 1.0, 0.0); bool f = false; int kind = 2;
  C = vec2(0.0); dL = 0.0;
  for (int i = 0; i < 30; i++) {
    if (abs(w.x) > 1.0) { kind = 1; break; }
    float n = floor((w.y + 1.0) * 0.5);
    if (n != 0.0) { w.y -= 2.0 * n; gkPush(vec2(1.0, 0.0), vec2(0.0, -2.0 * n), vec2(0.0), vec2(1.0, 0.0), false, M0, M1, f); }
    if (w.x < 0.0) { w.x = -w.x; gkPush(vec2(-1.0, 0.0), vec2(0.0), vec2(0.0), vec2(1.0, 0.0), true, M0, M1, f); }
    if (w.y < 0.0) { w.y = -w.y; gkPush(vec2(1.0, 0.0), vec2(0.0), vec2(0.0), vec2(1.0, 0.0), true, M0, M1, f); }
    vec2 dv = w - vec2(1.0); float r2 = dot(dv, dv);
    if (r2 < 1.0) { w = vec2(1.0) + dv / r2; gkPush(vec2(1.0, 1.0), vec2(-1.0, 0.0), vec2(1.0, 0.0), vec2(-1.0, 1.0), true, M0, M1, f); continue; }
    kind = 0; break;
  }
  if (kind == 2) return -1.0;
  float th = atan(w.y, w.x), sg = w.x < 0.0 ? -1.0 : 1.0;
  vec2 nf = kind == 0 ? vec2(cos(th), sin(th)) : vec2(sg, w.y);
  vec2 qa = kind == 0 ? vec2(cos(th - 0.3), sin(th - 0.3)) : nf - vec2(0.0, 0.5), qb = kind == 0 ? vec2(cos(th + 0.3), sin(th + 0.3)) : nf + vec2(0.0, 0.5);
  vec2 S0 = gkScr(gkInv(M0, M1, f, nf), Z, ro), Sa = gkScr(gkInv(M0, M1, f, qa), Z, ro), Sb = gkScr(gkInv(M0, M1, f, qb), Z, ro);
  vec2 b = Sa - S0, c = Sb - S0;
  float d = 2.0 * (b.x * c.y - b.y * c.x), bb = dot(b, b), cc = dot(c, c);
  if (abs(d) < 1e-6 * (bb + cc)) { vec2 t = Sb - Sa; dL = abs(dot(s - S0, normalize(vec2(-t.y, t.x)))); return 1e6; }
  C = S0 + vec2(c.y * bb - b.y * cc, b.x * cc - c.x * bb) / d;
  return length(C - S0);
}
void main(){
  ivec2 ts = textureSize(uTypeTex, 0), ip = ivec2(gl_FragCoord.xy);
  float a = texelFetch(uTypeTex, ivec2(ip.x, ts.y - 1 - ip.y), 0).r;
  if (a < 0.003) discard;
  vec2 s = vec2(gl_FragCoord.x, float(ts.y) - gl_FragCoord.y) / uDprT; // CSS の画素(上が 0)
  float mv = min(uView.x, uView.y);
  float Z = mv / 0.62 * exp(GKLN * uTy.x);
  float ang = uView.x > uView.y ? 1.5708 : 0.0;
  vec2 ro = vec2(cos(ang), sin(ang));
  vec2 C; float dL;
  float R = gkHoleC(s, Z, ro, C, dL);
  if (R < 0.0) discard;
  float dE = R > 9e5 ? dL : R - length(s - C); // 円の縁から内へ測った距離
  float band = min(0.03 * R, 0.022 * mv) * step(2.5, R); // 粒の網の、縁の点の帯の幅(dGaskDive と同じ)
  // 字を出す所: 縁の帯 + 5画素より内。円が画面の幅の 0.9 倍より小さい間は、その足りない分だけ縁から下げる(円が育つと、字が満ちる)。
  // 出入りの間は、さらに半径に比例して下げる(字は、円の奥から縁へ向かって現れ、奥へ引いて消える)
  float m = band + 5.0 + max(0.0, 0.9 * mv - R) + (1.0 - uTy.y) * min(R, 1.5 * max(uView.x, uView.y));
  float aa = 0.7 / uDprT;
  a *= smoothstep(m - aa, m + aa, dE);
  if (a < 0.003) discard;
  o = vec4(D_PAPER * a, a);
}`;

// ---- 字の層の版 3〜5(試し ?type=3・4・5。2026-11-29 本人「背景に文字があるだけで絡んでもないし変形もしてなければグラフィック要素になってない」)
// 字を網の中に住まわせる。字は円と一緒に動き、円の大きさで育つ。どの版も、字の型(A〜Z)を1枚の絵にして引く。
// 3 詰める: 円ひとつに字ひとつ。四角く伸ばした字を、円いっぱいに膨らませる。字の頭は画面の中心から外へ。
// 4 縁に流す: 円の内側の縁に沿って、字の列を一周させる。字の頭は縁へ。字の高さは半径の 0.24。
// 5 折る: 網を作る折り返し(鏡映と反転)で、字の面も折る。どの円にも、鏡に映った同じ字の紋様が歪んで入る。
// 大きく拡大された字は、太さに関わらず細い輪郭線にする(大きいが細い)。小さい字は塗る。
export const TYPE3_FS = `#version 300 es
precision highp float;
precision highp usampler2D;
uniform sampler2D uAtlas;   // 字の型: 320 画素の升 8 列 × 7 行。0〜25 = A〜Z そのまま、26〜51 = A〜Z を升いっぱいに伸ばしたもの
uniform usampler2D uTxt;    // 原文(空きを抜いた流れ)の字の番号 0〜25
uniform vec2 uView;         // 画面の大きさ(CSS の画素)
uniform vec2 uRes;          // 画面の大きさ(実画素)
uniform float uDprT;        // CSS の1画素あたりの実画素
uniform vec4 uTy;           // (網の潜りの位相, 出入り 0〜1, 版 3〜5, -)
out vec4 o;
const vec3 D_PAPER = vec3(0.925, 0.918, 0.895); // 刷りの反転(白い紙)の前の色: 白 = 墨
const vec2 GKP = vec2(-0.894427191, 4.788854382), GKQ = vec2(0.894427191, 1.211145618);
const float GKLN = 5.774542;
vec2 gcm(vec2 a, vec2 b){ return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }
vec2 gcd(vec2 a, vec2 b){ return vec2(a.x * b.x + a.y * b.y, a.y * b.x - a.x * b.y) / max(dot(b, b), 1e-30); }
vec2 gcj(vec2 a){ return vec2(a.x, -a.y); }
void gkPush(vec2 na, vec2 nb, vec2 nc, vec2 nd, bool e, inout vec4 M0, inout vec4 M1, inout bool f){
  vec2 a = M0.xy, b = M0.zw, c = M1.xy, d = M1.zw;
  if (e) { a = gcj(a); b = gcj(b); c = gcj(c); d = gcj(d); }
  M0 = vec4(gcm(na, a) + gcm(nb, c), gcm(na, b) + gcm(nb, d));
  M1 = vec4(gcm(nc, a) + gcm(nd, c), gcm(nc, b) + gcm(nd, d));
  f = f != e;
}
vec2 gkInv(vec4 M0, vec4 M1, bool f, vec2 u){ vec2 z = gcd(gcm(M1.zw, u) - M0.zw, M0.xy - gcm(M1.xy, u)); return f ? gcj(z) : z; }
vec2 gkScr(vec2 w, float Z, vec2 ro){ vec2 zt = gcm(gcd(w - GKP, w - GKQ), ro) * Z; return uView * 0.5 + vec2(zt.x, -zt.y); }
vec2 gkW(vec2 s, float Z, vec2 ro){ vec2 zt = gcd(vec2(s.x - uView.x * 0.5, uView.y * 0.5 - s.y) / Z, ro); return gcd(GKP - gcm(zt, GKQ), vec2(1.0, 0.0) - zt); }
const float CELL = 320.0;
const vec2 ATL = vec2(2560.0, 2240.0);
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
int txt(int k){ int L = textureSize(uTxt, 0).x; return int(texelFetch(uTxt, ivec2(((k % L) + L) % L, 0), 0).r); }
vec2 cellBase(int idx){ return vec2(float(idx % 8), float(idx / 8)) * CELL; }
void main(){
  vec2 s = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uDprT; // CSS の画素(上が 0)
  float mv = min(uView.x, uView.y), e = uTy.y;
  int mode = int(uTy.z + 0.5);
  float Z = mv / 0.62 * exp(GKLN * uTy.x);
  float angV = uView.x > uView.y ? 1.5708 : 0.0;
  vec2 ro = vec2(cos(angV), sin(angV));
  // 網と同じ折りたたみ(gkHole の写し)
  vec2 w = gkW(s, Z, ro);
  vec4 M0 = vec4(1.0, 0.0, 0.0, 0.0), M1 = vec4(0.0, 0.0, 1.0, 0.0); bool f = false; int kind = 2;
  for (int i = 0; i < 30; i++) {
    if (abs(w.x) > 1.0) { kind = 1; break; }
    float n = floor((w.y + 1.0) * 0.5);
    if (n != 0.0) { w.y -= 2.0 * n; gkPush(vec2(1.0, 0.0), vec2(0.0, -2.0 * n), vec2(0.0), vec2(1.0, 0.0), false, M0, M1, f); }
    if (w.x < 0.0) { w.x = -w.x; gkPush(vec2(-1.0, 0.0), vec2(0.0), vec2(0.0), vec2(1.0, 0.0), true, M0, M1, f); }
    if (w.y < 0.0) { w.y = -w.y; gkPush(vec2(1.0, 0.0), vec2(0.0), vec2(0.0), vec2(1.0, 0.0), true, M0, M1, f); }
    vec2 dv = w - vec2(1.0); float r2 = dot(dv, dv);
    if (r2 < 1.0) { w = vec2(1.0) + dv / r2; gkPush(vec2(1.0, 1.0), vec2(-1.0, 0.0), vec2(1.0, 0.0), vec2(-1.0, 1.0), true, M0, M1, f); continue; }
    kind = 0; break;
  }
  // この画素を含む穴(円)の、画面の上の中心 C と半径 R
  float th = atan(w.y, w.x), sg = w.x < 0.0 ? -1.0 : 1.0;
  vec2 nf = kind == 0 ? vec2(cos(th), sin(th)) : vec2(sg, w.y);
  vec2 qa = kind == 0 ? vec2(cos(th - 0.3), sin(th - 0.3)) : nf - vec2(0.0, 0.5), qb = kind == 0 ? vec2(cos(th + 0.3), sin(th + 0.3)) : nf + vec2(0.0, 0.5);
  vec2 S0 = gkScr(gkInv(M0, M1, f, nf), Z, ro), Sa = gkScr(gkInv(M0, M1, f, qa), Z, ro), Sb = gkScr(gkInv(M0, M1, f, qb), Z, ro);
  vec2 b = Sa - S0, c = Sb - S0;
  float dd = 2.0 * (b.x * c.y - b.y * c.x), bb = dot(b, b), cc = dot(c, c);
  bool ok = kind != 2 && abs(dd) > 1e-6 * (bb + cc);
  vec2 C = ok ? S0 + vec2(c.y * bb - b.y * cc, b.x * cc - c.x * bb) / dd : s;
  float R = ok ? length(C - S0) : 1.0;
  float band = min(0.03 * R, 0.022 * mv) * step(2.5, R); // 粒の網の、縁の点の帯の幅(dGaskDive と同じ)
  vec2 q = (s - C) / R;
  float rq = length(q);
  vec2 ctr = uView * 0.5;
  int off = int(h21(floor((C - ctr) / R * 8.0 + 0.5)) * 997.0); // 円ごとの番号(潜っても変わらない: 拡大は画面の中心が軸)
  vec2 cont = vec2(0.0), uv = vec2(0.0);
  int idx = 0;
  float sizePx = 0.0, vis = 0.0, stroke = 8.0, minPx = 8.0;
  if (mode == 3) {
    vec2 up = C - ctr;
    up = dot(up, up) > 1e-6 * R * R ? normalize(up) : vec2(0.0, -1.0);
    vec2 rt = vec2(-up.y, up.x);
    vec2 lq = vec2(dot(q, rt), dot(q, up));
    float mx = max(max(abs(lq.x), abs(lq.y)), 1e-6);
    vec2 p = lq * (rq / mx); // 円の中の点を、四角の中の点へ(四角い字を円に膨らませる)
    uv = vec2(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5);
    cont = uv;
    idx = 26 + txt(off);
    sizePx = 2.0 * R; stroke = 24.0; minPx = 14.0;
    vis = (ok && R < 9e5) ? step(rq, 1.0 - (band + 4.0) / R) : 0.0;
  } else if (mode == 4) {
    float hH = 0.24, r0 = 1.0 - (band + 4.0) / R, rm = r0 - hH * 0.5;
    float N = max(6.0, floor(6.2831853 * rm / (hH * 0.62)));
    float u2 = (atan(q.y, q.x) / 6.2831853 + 0.5) * N;
    float k2 = floor(u2);
    uv = vec2(u2 - k2, (r0 - rq) / hH);
    cont = vec2(u2, uv.y);
    idx = txt(off + int(k2));
    sizePx = hH * R;
    vis = (ok && R < 9e5) ? step(0.0, uv.y) * step(uv.y, 1.0) : 0.0;
  } else {
    vec2 wf = kind == 0 ? w : vec2(abs(w.x) - 1.0, abs(mod(w.y + 1.0, 2.0) - 1.0));
    vec2 g3 = wf * 3.0, c3 = floor(g3);
    uv = vec2(g3.x - c3.x, 1.0 - (g3.y - c3.y));
    cont = vec2(g3.x, -g3.y);
    idx = txt(int(h21(c3 + 7.0) * 997.0));
    vec2 S1 = gkScr(gkInv(M0, M1, f, w + vec2(1e-3, 0.0)), Z, ro), Sw = gkScr(gkInv(M0, M1, f, w), Z, ro);
    sizePx = length(S1 - Sw) / 1e-3 / 3.0;
    vis = kind == 2 ? 0.0 : 1.0;
  }
  // 出入り: 大きな字から現れ、小さな字へ広がる(引く時はその逆)
  float thr = minPx / max(e * e, 1e-4);
  vis *= smoothstep(thr, thr * 1.6, sizePx);
  // 字の型を引く(升の境で段がつかないよう、連続な座標から傾きを取る)
  vec2 at = (cellBase(idx) + clamp(uv, 0.0, 1.0) * CELL) / ATL;
  vec2 gx = dFdx(cont) * CELL / ATL, gy = dFdy(cont) * CELL / ATL;
  float a = textureGrad(uAtlas, at, gx, gy).r;
  float mag = 1.0 / max(max(length(gx * ATL), length(gy * ATL)), 1e-4); // 型の1画素が、画面で何画素になるか
  vec2 ga = vec2(dFdx(a), dFdy(a));
  float dEdge = (a - 0.5) / max(length(ga), 1e-4);
  float line = 1.0 - smoothstep(0.55, 1.45, abs(dEdge));
  float k = smoothstep(3.5, 6.0, stroke * mag); // 画面での線の太さが 6 画素を超えたら、輪郭線に替える
  float al = mix(a, line, k) * vis;
  if (al < 0.003) discard;
  o = vec4(D_PAPER * al, al);
}`;

// 字の層(試し ?type=p1〜p9): リファレンス P1〜P9 の規則で組んだ紙(別の canvas に描いた絵)を、ヒーローの絵に重ねる。
// 紙の墨の濃さの分だけ、下の絵を反転する(黒い地では白い字、白い紙では黒い字。字と絵が重なる所では、絵が字を抜く)。
// 表現の変わり目(uAb.x が 0 → 1): 前の表現の間に指が描いた跡(uOld にあって、いまの紙に無い墨)が、
// 次の表現の法則で変形して、次の絵に吸収される(2026-11-30 本人の案。法則は変わり目ごとに専用: uLaw)。跡が抜いていた字画は、元に戻る。
export const TYPEP_FS = `#version 300 es
precision highp float;
uniform sampler2D uTypeTex; // いまの紙
uniform sampler2D uOld;     // 変わり目の直前の紙(跡つき)
uniform sampler2D uFrame;   // ヒーローの絵(仕上げの前)
uniform vec4 uRect; // 紙の置き場所(画面の画素。左・上・幅・高さ。上が原点)
uniform vec2 uRes;
uniform float uK;
uniform vec3 uAb; // 吸収の進み(0〜1。範囲の外 = なし)、地が黒か、画素の倍率
uniform float uWeave; // 1 = 字を、絵と編み合わせて刷る(?type=mix)
uniform int uLaw; // 次の表現: 0 線 / 1 しずく / 2 砂 / 3 焼けた紙 / 4 針 / 5 植物 / 6 機材 / 7 4次元 / 8 管 / 9 銀河 / 10 網 / 11 クライン
out vec4 o;
float ink(sampler2D t, vec2 uv){
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return 0.0;
  return clamp(1.0 - dot(texture(t, uv).rgb, vec3(0.2126, 0.7152, 0.0722)) / 0.945, 0.0, 1.0);
}
float hsh(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hsh(i), hsh(i + vec2(1.0, 0.0)), f.x), mix(hsh(i + vec2(0.0, 1.0)), hsh(i + vec2(1.0, 1.0)), f.x), f.y); }
// 跡の墨(画面の画素の位置で)
float tr(vec2 s){ vec2 u = (s - uRect.xy) / uRect.zw; return max(ink(uOld, u) - ink(uTypeTex, u), 0.0); }
// 絵の「形」の濃さ: 黒い地なら明るい所、白い紙なら暗い所
float matter(vec2 fc){
  float y = dot(texture(uFrame, clamp(fc / uRes, 0.0, 1.0)).rgb, vec3(0.2126, 0.7152, 0.0722));
  return uAb.y > 0.5 ? y : 1.0 - y;
}
// 形がある方(上が原点の向き): まわり(近くと遠く、8方向)の形の濃さの重心
vec2 toForm(float d){
  vec2 g = vec2(0.0);
  for (int i = 0; i < 8; i++) {
    float an = float(i) * 0.7853982;
    vec2 dir = vec2(cos(an), sin(an));
    g += dir * (matter(gl_FragCoord.xy + dir * 26.0 * d) + 0.7 * matter(gl_FragCoord.xy + dir * 70.0 * d));
  }
  g.y = -g.y;
  float l = length(g);
  return l > 0.04 ? g / l : vec2(0.0);
}
vec2 rot(vec2 v, float a){ float c = cos(a), s = sin(a); return vec2(c * v.x - s * v.y, s * v.x + c * v.y); }
void main(){
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 uv = (p - uRect.xy) / uRect.zw;
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) discard;
  float aB = ink(uTypeTex, uv);
  if (uWeave > 0.5 && aB + ink(uTypeTex, uv + vec2(5.0 * uAb.z) / uRect.zw) + ink(uTypeTex, uv - vec2(5.0 * uAb.z) / uRect.zw) > 0.0) {
    // 編み合わせ(結び目の図の描き方): 画面を なだらかな まだらに分け、片方では字が絵の手前を通り(字のまわりで、絵の線が切れる)、
    // もう片方では字が絵の奥を通る(絵の線のまわりで、字が切れる)。同じ1本の字画が、絵の上と下を交互に通る
    float d = uAb.z, S0 = min(uRect.z, uRect.w);
    float side = smoothstep(0.47, 0.53, vn(p / (0.21 * S0) + 3.7)); // 1 = 字が奥
    float m0 = matter(gl_FragCoord.xy), mD = m0, iD = aB;
    for (int i = 0; i < 8; i++) {
      float an = float(i) * 0.7853982;
      vec2 o2 = vec2(cos(an), sin(an));
      mD = max(mD, matter(gl_FragCoord.xy + o2 * 3.0 * d));
      iD = max(iD, ink(uTypeTex, uv + vec2(o2.x, -o2.y) * 3.5 * d / uRect.zw));
    }
    float front = max(aB, (iD - aB) * smoothstep(0.3, 0.55, m0));  // 字と、字のふちで消える絵
    float back = aB * (1.0 - smoothstep(0.25, 0.5, mD));            // 絵と、絵のふちで消える字
    aB = mix(front, back, side);
  }
  float a = aB;
  if (uAb.x > 0.0 && uAb.x < 1.0) {
    float t = uAb.x, d = uAb.z;
    float tt = t * t * (3.0 - 2.0 * t);
    vec2 C = uRect.xy + 0.5 * uRect.zw;
    float S = min(uRect.z, uRect.w);
    vec2 cell = floor(p / (2.0 * d));
    float h = hsh(cell), h2 = hsh(cell + 17.0);
    float end = 1.0 - smoothstep(0.8, 1.0, t);
    float e = 0.0;
    if (uLaw == 1) {
      // しずく: 線が墨としてにじみ、玉になって沈む
      float r = (1.5 + 13.0 * tt) * d, b = tr(p - vec2(0.0, 10.0 * tt * d));
      for (int i = 0; i < 8; i++) { float an = float(i) * 0.7853982 + h * 0.8; b += tr(p - vec2(0.0, 10.0 * tt * d) + vec2(cos(an), sin(an)) * r * (0.55 + 0.45 * hsh(cell + float(i)))); }
      b /= 9.0;
      e = smoothstep(0.1 + 0.75 * t * t, 0.16 + 0.8 * t * t, b + 0.06 * (vn(p / (9.0 * d)) - 0.5)) * end;
    } else if (uLaw == 2) {
      // 砂とクラドニ: 線が砂粒に崩れ、模様の線へ集まる
      vec2 gn = toForm(d);
      e = tr(p - gn * tt * (16.0 + 120.0 * h) * d + (vec2(h, h2) - 0.5) * 6.0 * tt * d);
      e *= step(t * 1.15, h2 + 0.15 * (1.0 - t)) * end * (1.0 - clamp(matter(gl_FragCoord.xy), 0.0, 1.0) * smoothstep(0.3, 0.9, t));
    } else if (uLaw == 3) {
      // 焼けた紙: 線が、むらのある火に端から焼かれ、灰の点が上がる
      float n = 0.7 * vn(p / (42.0 * d)) + 0.3 * vn(p / (11.0 * d));
      float bt = 0.04 + 0.62 * n; // この画素が焼ける時刻
      if (t < bt) {
        float near = smoothstep(bt - 0.07, bt, t); // 焼ける直前は、焦げて太る
        e = tr(p);
        if (near > 0.0) for (int i = 0; i < 4; i++) { float an = float(i) * 1.5707963; e = max(e, near * tr(p + vec2(cos(an), sin(an)) * 1.8 * d)); }
      } else {
        float u = t - bt;
        e = tr(p + vec2(sin(p.y * 0.07 / d + h * 6.283) * 5.0 * u * 8.0, 150.0 * u) * d) * step(0.78, h2) * (1.0 - smoothstep(0.08, 0.36, u));
      }
      e *= end;
    } else if (uLaw == 4) {
      // 針: 線が、場ごとに向きのそろった短い針に砕ける
      float an = 6.283 * vn(p / (120.0 * d)) + 0.5;
      vec2 dir = vec2(cos(an), sin(an)), nr = vec2(-dir.y, dir.x);
      float st = 3.0 * tt * d;
      for (int i = -4; i <= 4; i++) e = max(e, tr(p + dir * float(i) * st) * (1.0 - 0.1 * abs(float(i))));
      float lane = hsh(vec2(floor(dot(p, nr) / (1.6 * d)), floor(dot(p, dir) / (26.0 * d))));
      e *= step(0.75 * tt, lane) * (1.0 - smoothstep(0.55, 1.0, t) * step(lane, 0.9)) * end;
    } else if (uLaw == 5) {
      // 植物: 線が、上へ茎のように伸びて、根もとから消える
      float col = hsh(vec2(floor(p.x / (2.0 * d)), 3.0));
      float len = tt * 9.0 * d * (0.4 + 0.9 * col);
      for (int i = 0; i < 8; i++) {
        float k = float(i);
        e = max(e, tr(p + vec2(sin(k * 0.8 + p.x * 0.03 / d) * k * 0.7 * tt * d, k * len)) * (1.0 - smoothstep(0.35, 1.0, t) * (1.0 - k / 8.0) * 1.4));
      }
      e *= step(0.5 * tt, col + 0.2) * end;
    } else if (uLaw == 6) {
      // 機材: 線が、水平と垂直の製図の線に折れる(升目の線へ寄る)
      float g = 16.0 * d, kq = 1.0 - 0.93 * tt;
      vec2 f = (fract(p / g + 0.5) - 0.5) * g; // いちばん近い升目の線からの ずれ
      vec2 sv = p + vec2(f.x / kq - f.x, 0.0), sh = p + vec2(0.0, f.y / kq - f.y);
      vec2 fv = (fract(sv / g + 0.5) - 0.5) * g, fh = (fract(sh / g + 0.5) - 0.5) * g;
      float ev = abs(f.x / kq) <= 0.5 * g && abs(fv.x) <= abs(fv.y) ? tr(sv) : 0.0;
      float eh = abs(f.y / kq) <= 0.5 * g && abs(fh.y) < abs(fh.x) ? tr(sh) : 0.0;
      e = max(ev, eh) * (1.0 - smoothstep(0.7, 1.0, t)) * end;
    } else if (uLaw == 7 || uLaw == 8) {
      // 4次元: 線が渦に巻かれて、輪の面へ寄る。管: 線が、半径ごとに逆向きにねじれて、結び目へ吸われる
      vec2 q = p - C;
      float r = length(q);
      float ang = uLaw == 7 ? 1.7 * tt * exp(-r / (0.45 * S)) : 1.3 * tt * sin(r / (46.0 * d)) * exp(-r / (0.8 * S));
      vec2 gn = toForm(d);
      e = tr(C + rot(q, -ang) - gn * tt * (10.0 + 90.0 * h) * d);
      e *= step(t * 1.2, h2 + 0.3 * (1.0 - t)) * end * (1.0 - clamp(matter(gl_FragCoord.xy), 0.0, 1.0) * smoothstep(0.35, 0.9, t));
    } else if (uLaw == 9) {
      // 銀河: 線が、内ほど速く回って渦の腕に流れ、星の点になる
      vec2 q = p - C;
      float r = length(q);
      float ang = tt * 2.6 * (70.0 * d) / (r + 50.0 * d);
      e = tr(C + rot(q, -ang) * (1.0 + 0.25 * tt));
      float star = hsh(floor(p / (1.5 * d)));
      e *= mix(1.0, step(0.86, star) * 1.6, smoothstep(0.15, 0.7, t)) * end;
    } else if (uLaw == 10) {
      // 網: 線が、奥の一点へ縮んで落ちる
      vec2 q = p - C;
      float kq = 1.0 - 0.985 * tt;
      e = tr(C + rot(q, 0.9 * tt) / kq) * (1.0 - smoothstep(0.75, 1.0, t)) * end;
    } else if (uLaw == 11) {
      // クライン: 線が、半分・その半分の写しに増えて、群れになる
      float lv = tt * 3.0, l0 = floor(lv), fr = lv - l0;
      vec2 q = (p - uRect.xy) / uRect.zw;
      for (int i = 0; i < 2; i++) {
        float n = exp2(l0 + float(i));
        vec2 ti = floor(q * n), tq = fract(q * n);
        if (mod(ti.x, 2.0) > 0.5) tq.x = 1.0 - tq.x; // 隣の写しは鏡像
        if (mod(ti.y, 2.0) > 0.5) tq.y = 1.0 - tq.y;
        e += tr(uRect.xy + tq * uRect.zw) * (i == 0 ? 1.0 - fr : fr);
      }
      e *= mix(1.0, step(0.45 * t, h2), smoothstep(0.5, 1.0, t)) * end;
    } else {
      // 線(最初へ戻る所): すべてが、斜め28度の一本の線に畳まれる
      vec2 u = vec2(cos(0.4887), -sin(0.4887)), nr = vec2(-u.y, u.x);
      float dd = dot(p - C, nr), kq = 1.0 - 0.985 * tt;
      float sdist = dd / kq;
      e = abs(sdist) < 0.75 * length(uRect.zw) ? tr(p + nr * (sdist - dd)) : 0.0;
      e = min(1.0, e * (1.0 + 2.0 * tt)) * (1.0 - smoothstep(0.85, 1.0, t)) * end;
    }
    float c = max(aB - ink(uOld, uv), 0.0); // 跡が抜いていた字画
    a = clamp(aB - c * (1.0 - smoothstep(0.05, 0.7, t)) + e, 0.0, 1.0);
  }
  o = vec4(vec3(a * uK), 1.0);
}`;

// ---- クライン(立体の試作 ?klein=3d。2026-12-01 本人「結局自己相似が2Dで弱いな」→ 螺旋状の場面)
// 模様の版(KP_FS)と同じ群・同じ円板を、3次元の双曲空間(上半空間)の境界の上に立つ半球(ドーム)として立ち上げる。
// 円板どうしは重ならないので、ドームの集まりは「高さの場」: 地面の点 u の上の高さ = その点を含む円板 (c, R) の √(R² − |u − c|²)。
// 生成元 a は w の平面で w → λw。上半空間では (w, h) → (λw, |λ|h) の相似なので、ドームの群れも λ 倍で元に戻る。
// 1) K3P_FS: 1周期分(|w| ∈ (|λ|, 1])の対数極座標の表に、各点を含む円板の中心と半径(w の平面)を求めて書く(毎コマ。群の形は時刻と指で変わる)。
//    円板 = 引き戻しの合成 M(w の平面 → 帯)で、帯の外の半平面を戻した円。中心は M(∞) の鏡像を M⁻¹ で戻した点(円の中心は ∞ の鏡像)。
// 2) K3_FS: 画素ごとに視線を地面へ下ろし、視線の真下の点を歩いて、そこを含む円板のドームと視線の交わりを解く(円板の中なら 出口まで一気に進む)。
//    ドームに当たらなければ地面。地面は 模様の版と同じ引き戻しで、円板(小さすぎて歩きで拾えなかった物)は白、帯は 粒の白。
export const K3P_FS = `#version 300 es
precision highp float;
uniform vec4 uKA; // (ta, tb, log|λ|, arg λ)
uniform vec4 uKC; // 吸い込む不動点 p(xy)、湧き出す不動点 q(zw)
uniform vec2 uN;  // 表の大きさ(角度, 対数半径)
out vec4 o;
vec2 cmul(vec2 a, vec2 b){ return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }
vec2 cdiv(vec2 a, vec2 b){ return vec2(a.x * b.x + a.y * b.y, a.y * b.x - a.x * b.y) / max(dot(b, b), 1e-30); }
void main(){
  float ta = uKA.x, tb = uKA.y, Lr = uKA.z;
  float th = 6.2831853 * gl_FragCoord.x / uN.x, l = Lr * gl_FragCoord.y / uN.y;
  vec2 w = exp(l) * vec2(cos(th), sin(th));
  vec2 it = vec2(-tb, ta);
  // M: w → z。はじめは z = (p − q w)/(1 − w)
  vec2 A = -uKC.zw, B = uKC.xy, C = vec2(-1.0, 0.0), D = vec2(1.0, 0.0);
  vec2 z = cdiv(cmul(A, w) + B, cmul(C, w) + D);
  int fl = 0;
  if (z.y < 0.0 || z.y > ta) fl = 1;
  else {
    vec2 lz = z + 1.0, llz = z - 1.0;
    float sl = tb / ta, kk = 7.2 - (1.95 - ta) * 15.0, kq = (2.0 * ta - 1.95) / 4.0;
    for (int i = 0; i < 40; i++) {
      float x0 = z.x;
      z.x += sl * z.y; z.x = mod(z.x + 1.0, 2.0) - 1.0; z.x -= sl * z.y;
      float dl = 2.0 * floor((z.x - x0) * 0.5 + 0.5); z.x = x0 + dl;
      A += dl * C; B += dl * D;
      float sx = z.x + tb * 0.5;
      if (z.y >= ta * 0.5 + kq * sign(sx) * (1.0 - exp(-kk * abs(sx)))) { z = it - z; A = -A + cmul(it, C); B = -B + cmul(it, D); }
      z = it + cdiv(vec2(1.0, 0.0), z);
      vec2 A2 = cmul(it, A) + C, B2 = cmul(it, B) + D; C = A; D = B; A = A2; B = B2;
      float s = max(max(length(A), length(B)), max(length(C), length(D))); A /= s; B /= s; C /= s; D /= s;
      if (z.y < 0.0 || z.y > ta) { fl = 1; break; }
      vec2 dd = z - llz; if (dot(dd, dd) < 1e-6) { fl = 2; break; }
      llz = lz; lz = z;
    }
  }
  if (fl != 1) { o = vec4(0.0, 0.0, 0.0, float(fl) * 2.0); return; }
  bool lo = z.y < 0.0;
  vec2 zi = cdiv(A, C); // M(∞)
  vec2 zr = lo ? vec2(zi.x, -zi.y) : vec2(zi.x, 2.0 * ta - zi.y);
  vec2 cw = cdiv(cmul(D, zr) - B, A - cmul(C, zr));
  vec2 zl = vec2(z.x, lo ? 0.0 : ta);
  vec2 pw = cdiv(cmul(D, zl) - B, A - cmul(C, zl));
  float R = length(pw - cw);
  // 念のため: この点が本当に円の中か(数値の崩れで外れた時は、円板なし)
  o = length(w - cw) < R * 1.02 + 1e-4 && R < 4.0 ? vec4(cw, R, 1.0) : vec4(0.0, 0.0, 0.0, 3.0);
}`;
export const K3_FS = `#version 300 es
precision highp float;
uniform highp sampler2D uP; // K3P_FS の表
uniform vec2 uN;
uniform vec4 uKA; // (ta, tb, log|λ|, arg λ)
uniform vec4 uKC; // p, q
uniform vec4 uKB; // (帯を出す深さ, 白く埋める深さ, 帯の白黒の入れ替え, 縁の黒(実画素。終わりにドームを縮める))
uniform vec4 uKZ; // (寄った分(対数), 陰の描き方 0 粒 / 1 縁 / 2 筋, コマの番号, 白の明るさ)
uniform vec3 uCo, uCf, uCr, uCu, uL; // 視点、前・右・上、光の向き(地面の x, y と 上 z)
uniform vec4 uCam; // (焦点距離(実画素), 渦の中心 x, y(実画素。下が原点), 地面の帯の粒の濃さ)
out vec4 o;
vec2 cmul(vec2 a, vec2 b){ return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }
vec2 cdiv(vec2 a, vec2 b){ return vec2(a.x * b.x + a.y * b.y, a.y * b.x - a.x * b.y) / max(dot(b, b), 1e-30); }
float hs(vec2 p, float f){ vec3 q = fract(vec3(p.xyx) * 0.1031 + f * 0.0137); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
// 地面の点 u を含む円板(地面の座標)。無ければ false
bool disk(vec2 u, out vec2 c, out float R){
  float Lr = uKA.z, La = uKA.w;
  float l = log(max(length(u), 1e-30)), k = floor(l / Lr), lr = l - k * Lr;
  float th = mod(atan(u.y, u.x) - k * La, 6.2831853);
  ivec2 ip = ivec2(clamp(int(th / 6.2831853 * uN.x), 0, int(uN.x) - 1), clamp(int(lr / Lr * uN.y), 0, int(uN.y) - 1));
  vec4 t = texelFetch(uP, ip, 0);
  if (t.w < 0.5 || t.w > 1.5) return false;
  float s = exp(k * Lr), a = k * La;
  c = s * cmul(t.xy, vec2(cos(a), sin(a))); R = s * t.z;
  return dot(u - c, u - c) < R * R;
}
void main(){
  float ta = uKA.x, tb = uKA.y, Lr = uKA.z, La = uKA.w, f = uCam.x;
  vec3 ro = uCo, rd = normalize(uCf * f + uCr * (gl_FragCoord.x - uCam.y) + uCu * (gl_FragCoord.y - uCam.z));
  float fr = uKZ.z, W = uKZ.w;
  if (rd.z > -1e-4) { o = vec4(0.0, 0.0, 0.0, 1.0); return; }
  float tg = -ro.z / rd.z, hxy = length(rd.xy), t = 0.0;
  bool hit = false; vec2 hc = vec2(0.0); float hR = 0.0, th = 0.0;
  for (int i = 0; i < 72; i++) {
    if (t >= tg) break;
    vec3 X = ro + t * rd;
    vec2 c; float R;
    if (disk(X.xy, c, R)) {
      float Re = R - uKB.w * length(vec3(c, 0.0) - ro) / f; // 終わり: 縁の黒が太るぶん、ドームが縮む(小さい物から消える)
      if (Re > 0.0) {
        vec3 oc = ro - vec3(c, 0.0);
        float b = dot(oc, rd), h = b * b - (dot(oc, oc) - Re * Re);
        if (h > 0.0) { float t0 = -b - sqrt(h); if (t0 > 0.0 && t0 < tg) { hit = true; hc = c; hR = Re; th = t0; break; } }
      }
      vec2 q = X.xy - c; float a2 = hxy * hxy, b2 = dot(q, rd.xy), c2 = dot(q, q) - R * R;
      t += max((-b2 + sqrt(max(b2 * b2 - a2 * c2, 0.0))) / max(a2, 1e-12), 0.0) + 1e-4 * length(X.xy) / max(hxy, 1e-3);
      continue;
    }
    t += max(0.4 * X.z / (hxy + abs(rd.z)), 0.003 * length(X.xy) / max(hxy, 1e-3));
  }
  float v = 0.0;
  if (hit) {
    vec3 P = ro + th * rd, N = (P - vec3(hc, 0.0)) / hR;
    float ndl = dot(N, uL), ndv = -dot(N, rd);
    int md = int(uKZ.y + 0.5);
    float fw = max(fwidth(ndv), 1e-4);
    float sil = smoothstep(1.2 * fw, 2.2 * fw, ndv); // 輪郭(重なりの境)の細い黒
    if (md == 0) { // 粒: 光の当たり方を 白の粒の濃さに
      float lit = clamp(ndl * 1.15 + 0.08, 0.0, 1.0);
      v = step(hs(gl_FragCoord.xy, fr), lit * lit * (3.0 - 2.0 * lit));
    } else if (md == 1) { // 縁: 面は白のまま。陰の側ほど 輪郭の黒が太る
      float wd = 0.05 + 0.85 * smoothstep(0.45, -0.35, ndl);
      v = step(wd, ndv);
    } else { // 筋: 緯線(同じ高さの輪)。陰の側ほど 筋が太る
      float phi = asin(clamp(P.z / hR, 0.0, 1.0)) / 1.5707963 * 11.0;
      float g = fract(phi), gw = fwidth(phi);
      float wd = 0.06 + 0.86 * pow(clamp(0.5 - 0.5 * ndl, 0.0, 1.0), 1.3);
      float ln = min(g, 1.0 - g);
      float on = gw < 0.45 ? step(wd * 0.5, ln) : 1.0 - wd; // 筋が細かすぎる所は、濃さを粒で
      v = gw < 0.45 ? on : step(hs(gl_FragCoord.xy, fr), on);
    }
    v *= sil;
  } else {
    // 地面: 模様の版と同じ引き戻し
    vec2 u = (ro + tg * rd).xy;
    float l = log(max(length(u), 1e-30)), k = floor(l / Lr), lr = l - k * Lr, an = atan(u.y, u.x) - k * La;
    vec2 w = exp(lr) * vec2(cos(an), sin(an)), om = vec2(1.0, 0.0) - w;
    vec2 z = cdiv(uKC.xy - cmul(uKC.zw, w), om);
    float n = 0.0; int fl = 0;
    if (z.y < 0.0 || z.y > ta) fl = 1;
    else {
      vec2 lz = z + 1.0, llz = z - 1.0;
      float sl = tb / ta, kk = 7.2 - (1.95 - ta) * 15.0, kq = (2.0 * ta - 1.95) / 4.0;
      for (int i = 0; i < 36; i++) {
        z.x += sl * z.y; z.x = mod(z.x + 1.0, 2.0) - 1.0; z.x -= sl * z.y;
        float sx = z.x + tb * 0.5;
        if (z.y >= ta * 0.5 + kq * sign(sx) * (1.0 - exp(-kk * abs(sx)))) z = vec2(-tb, ta) - z;
        float ir = 1.0 / max(dot(z, z), 1e-20);
        z = vec2(-tb + z.x * ir, ta - z.y * ir); n += 1.0;
        if (z.y < 0.0 || z.y > ta) { fl = 1; break; }
        vec2 dd = z - llz; if (dot(dd, dd) < 1e-6) { fl = 2; break; }
        llz = lz; lz = z;
      }
    }
    float Dr = n + k - uKZ.x / Lr;
    float dens = uCam.w;
    if (fl == 1) v = uKB.w > 0.5 ? 0.0 : 1.0; // 小さすぎて ドームを拾えなかった円板: 白い点(終わりは 消す)
    else if (fl == 2 && Dr <= uKB.x) v = mod(n + k + uKB.z, 2.0) >= 1.0 ? step(hs(gl_FragCoord.xy, fr + 7.0), dens) : 0.0;
  }
  o = vec4(vec3(0.985, 0.98, 0.962) * W * v, 1.0);
}`;

// ---- クライン(候補 B ?klein=qj・C ?klein=ap。2026-12-01 本人「4次元立方体を標本図のようにならない…、超球面や立体のフラクタル、…別のフラクタルの立体でも」)
// B: 四元数のジュリア集合 q → q² + c(4次元)を、4つ目の座標 = uS.x の 3次元で切った断面。切る位置が時刻で動くと、形が 割れ・つながり・裏返る。
// C: 球の反転と折り返しを重ねた アポロニウスの球の詰め込み(球の隙間に球。空間に周期的に続くので、寄って進んでも 同じ構造が続く)。
// どちらも 距離の見積もりで歩くレイマーチ。描き方は 2値: 0 = 明暗の境で切る(陰は黒、境だけ粒)/ 1 = 等高の筋(陰の側ほど太る)。
export const K4_FS = `#version 300 es
precision highp float;
uniform vec4 uS;  // (切る位置 w(B)/ 折りの強さ s(C), 形の揺れ x, y, 終わりの消え 0〜1)
uniform vec4 uQ;  // B: c(四元数)
uniform vec4 uKZ; // (種類 1 = B / 2 = C, 描き方, コマの番号, -)
uniform vec3 uCo, uCf, uCr, uCu, uL;
uniform vec4 uCam; // (焦点距離(実画素), 中心 x, y(実画素), 筋の入れ替え 0/1)
uniform vec4 uR;  // 2026-12-02 案: (案の番号 0 = 前の版, a, b, c)
uniform vec4 uR2; // 案ごとの数値
out vec4 o;
float hs(vec2 p, float f){ vec3 q = fract(vec3(p.xyx) * 0.1031 + f * 0.0137); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec4 qsq(vec4 a){ return vec4(a.x * a.x - dot(a.yzw, a.yzw), 2.0 * a.x * a.yzw); }
float deQ4(vec4 z){
  vec4 c = uQ; float md2 = 1.0, mz2 = dot(z, z);
  for (int i = 0; i < 10; i++) { md2 *= 4.0 * mz2; z = qsq(z) + c; mz2 = dot(z, z); if (mz2 > 16.0) break; }
  return 0.25 * sqrt(mz2 / md2) * log(mz2);
}
float deQ(vec3 p){
  vec4 z = vec4(p, uS.x), c = uQ; float md2 = 1.0, mz2 = dot(z, z);
  for (int i = 0; i < 10; i++) { md2 *= 4.0 * mz2; z = qsq(z) + c; mz2 = dot(z, z); if (mz2 > 16.0) break; }
  return 0.25 * sqrt(mz2 / md2) * log(mz2);
}
float aSc; // C: 当たった面の 縮みの度合い(大きい = 小さい球)
float deA(vec3 p){
  float sc = 1.0, s = uS.x;
  for (int i = 0; i < 8; i++) { p = -1.0 + 2.0 * fract(0.5 * p + 0.5); float r2 = dot(p, p); float k = s / r2; p *= k; sc *= k; }
  aSc = sc;
  return 0.25 * abs(p.y) / sc;
}
// 案 刃: 前の版の形のまま、切る位置 w だけが 平らな前線(向き uR2.xyz、位置 uR.y)を境に 新しい値 uR.w へ替わる。前線の通った側から順に 形が割れ・育つ
float deQw(vec3 p){
  float s = dot(p, uR2.xyz) - uR.y, w = mix(uR.z, uR.w, smoothstep(0.06, -0.06, s));
  vec4 z = vec4(p, w), c = uQ; float md2 = 1.0, mz2 = dot(z, z);
  for (int i = 0; i < 10; i++) { md2 *= 4.0 * mz2; z = qsq(z) + c; mz2 = dot(z, z); if (mz2 > 16.0) break; }
  return 0.25 * sqrt(mz2 / md2) * log(mz2);
}
// 2026-12-02 動きの案(&qm=1〜3。本人「より見たことない動きになっていれば何でもいい」)。形・縞・密度は前の版のまま、動きだけを替える
//   6 = 4次元の回転: 断面を取る向きそのものを、4つ目の軸を含む面(xw・yw・zw。角は uR.yzw)で回す。w0 = uR2.x
//   7 = 縞だけが流れる: 形は uS.x でゆっくり。縞の向き uR2.xyz・位置 uR.y は 形と無関係に動く
//   8 = 生まれて消える: 切る位置 w が 場所ごとに違う(3つの波の和。位相 uR.yzw、振れ幅 uR2.x)。w が形の外へ出た所は 何も無い。波が通ると 粒が現れ・つながり・裏返り・割れて消える
mat4 gR;
float wField(vec3 p){
  p *= uR2.z;
  return uS.x + uR2.x * (sin(dot(p, vec3(1.9, 0.7, -1.1)) + uR.y) + sin(dot(p, vec3(-0.8, 2.1, 0.9)) + uR.z) + sin(dot(p, vec3(0.6, -1.2, 2.0)) + uR.w)) / 3.0;
}
float deM(vec3 p){
  vec4 z = uR.x < 6.5 ? gR * vec4(p, uR2.x) : vec4(p, uR.x < 7.5 ? uS.x : wField(p)), c = uQ; float md2 = 1.0, mz2 = dot(z, z);
  for (int i = 0; i < 10; i++) { md2 *= 4.0 * mz2; z = qsq(z) + c; mz2 = dot(z, z); if (mz2 > 16.0) break; }
  return 0.25 * sqrt(mz2 / md2) * log(mz2);
}
float smn(float a, float b, float k){ float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }
// 案1 切る面: x の向きに 一定の間隔 uR.z で並ぶ板。板 j は 刃(x = 0)を 通った時に切られ、そのまま −x へ流れる。板 j の切り口は 4次元の形を (x_j, y, z, 一定) で切った物(x_j は 板の番号で進む = 刃が形を順に輪切りにしていく)
float deB1(vec3 p){
  float F = uR.y, D = uR.z, th = uR.w;
  float j0 = floor((p.x + F) / D + 0.5), jl = floor(F / D), d = 1e9;
  for (int k = -1; k <= 1; k++) {
    float j = min(j0 + float(k), jl); if (j < 0.0) continue;
    float sx = j * D - F, ds = abs(p.x - sx) - th * 0.5 * (j < jl ? 1.0 : clamp((F - jl * D) / (D * 0.5), 0.0, 1.0));
    float dq = deQ4(vec4(uR2.x + uR2.y * j * D, p.y, p.z, uR2.z));
    d = min(d, max(ds, dq));
  }
  return d;
}
// 案2 入れ子: 同じ形の塊(blob)の中に、同じ向き・同じ比率 r の 同じ形が2つ。外の段から順に 塊 → 輪の籠 へ開いて 中を見せる
float blob(vec3 q){ return smn(smn(length(q) - 1.0, length(q - vec3(0.78, 0.42, 0.12)) - 0.5, 0.35), length(q - vec3(-0.3, -0.82, 0.28)) - 0.42, 0.3); }
const vec3 NC1 = vec3(-0.42, -0.12, -0.05), NC2 = vec3(0.45, 0.2, 0.05);
const float NR = 0.36;
float nLev; // 当たった段
float deB2(vec3 p){
  vec3 q = p; float sc = 1.0, d = 1e9, DL = uR2.x;
  for (int k = 0; k < 7; k++) {
    float op = clamp(uR.y - float(k), 0.0, 1.0);
    float th = mix(DL * 1.02, DL * uR2.y, op), tR = mix(4.0, uR2.z, op);
    float bl = blob(q), sh = max(bl, -bl - tR), pl = (abs(fract(q.y / DL) - 0.5) * DL - th * 0.5);
    float dk = max(sh, pl) * sc;
    if (dk < d) { d = dk; nLev = float(k); }
    if (op <= 0.0) break;
    vec3 cc = dot(q - 0.5 * (NC1 + NC2), NC2 - NC1) < 0.0 ? NC1 : NC2;
    q = (q - cc) / NR; sc *= NR;
  }
  return d;
}
// 案3 分裂: 1つの塊が 拍ごとに x → y → z の順に2つへ割れる。数 = 2^n
float cellAx(float x, float N, float u, float s, out float o2){
  // N 個(割れる途中なら、対の中心の間隔 s(1+u)、対の中の ずれ ±s·u/2)
  float S = s * (1.0 + u), i = clamp(floor(x / S + N * 0.5), 0.0, N - 1.0);
  float l = x - (i - (N - 1.0) * 0.5) * S; o2 = s * u * 0.5; return l;
}
float cellSh(vec3 l){ if (uR.z > 0.5) { float k = 1.15 / uR2.y; return deQ(l * k) / k; } return length(l * vec3(1.0, 1.0, 1.08)) - uR2.y; }
float deB3(vec3 p){
  float n = uR.y, s = uR2.x; int a = int(mod(floor(n), 3.0));
  float fn = floor(n), u = smoothstep(0.0, 0.62, n - fn);
  vec3 N = vec3(exp2(floor((fn + 2.0) / 3.0)), exp2(floor((fn + 1.0) / 3.0)), exp2(floor(fn / 3.0)));
  vec3 U = vec3(a == 0 ? u : 0.0, a == 1 ? u : 0.0, a == 2 ? u : 0.0);
  float ox, oy, oz;
  vec3 l = vec3(cellAx(p.x, N.x, U.x, s, ox), cellAx(p.y, N.y, U.y, s, oy), cellAx(p.z, N.z, U.z, s, oz));
  vec3 o3 = vec3(ox, oy, oz);
  float k = uR2.y * 0.9 * (1.0 - u) + 0.02;
  return smn(cellSh(l - o3), cellSh(l + o3), k);
}
float de(vec3 p){
  if (uKZ.x < 1.5) { if (uR.x < 0.5 || (uR.x > 3.5 && uR.x < 4.5)) return deQ(p); if (uR.x > 5.5) return deM(p); if (uR.x > 4.5) return deQw(p); if (uR.x < 1.5) return deB1(p); if (uR.x < 2.5) return deB2(p); return deB3(p); }
  return deA(p);
}
void main(){
  if (uKZ.x < 1.5 && uR.x > 5.5 && uR.x < 6.5) { // 4次元の回転: xw → yw → zw の順に重ねる
    float c1 = cos(uR.y), s1 = sin(uR.y), c2 = cos(uR.z), s2 = sin(uR.z), c3 = cos(uR.w), s3 = sin(uR.w);
    mat4 A = mat4(c1, 0, 0, s1,  0, 1, 0, 0,  0, 0, 1, 0,  -s1, 0, 0, c1);
    mat4 B = mat4(1, 0, 0, 0,  0, c2, 0, s2,  0, 0, 1, 0,  0, -s2, 0, c2);
    mat4 C = mat4(1, 0, 0, 0,  0, 1, 0, 0,  0, 0, c3, s3,  0, 0, -s3, c3);
    gR = C * B * A;
  }
  vec3 ro = uCo, rd = normalize(uCf * uCam.x + uCr * (gl_FragCoord.x - uCam.y) + uCu * (gl_FragCoord.y - uCam.z));
  float fr = uKZ.z, t = 0.0, px = 1.0 / uCam.x, tmax = uKZ.x < 1.5 ? 6.0 : 4.0; bool hit = false;
  bool bOld = uKZ.x < 1.5 && (uR.x < 0.5 || uR.x > 3.5); // B の 前の版と、前の版に手がかりを1つ足した案(拍子 4 / 刃 5)
  if (bOld) { // B: 半径 1.6 の球の外は飛ばす
    float b = dot(ro, rd), h = b * b - dot(ro, ro) + 2.56; if (h < 0.0) { o = vec4(0.0, 0.0, 0.0, 1.0); return; }
    t = max(0.0, -b - sqrt(h)); tmax = -b + sqrt(h);
  }
  if (uKZ.x < 1.5 && uR.x > 0.5 && !bOld) tmax = uR2.w;
  int NS = uR.x > 0.5 && !bOld ? 140 : 96;
  for (int i = 0; i < 140; i++) {
    if (i >= NS) break;
    float d = de(ro + t * rd);
    if (d < max(px * t * 0.7, 1e-5)) {
      // C の案1(組み上がる): 縮みの度合いが 閾 uR.y より大きい面(小さい球)は まだ無い = 素通り。閾の近くは 粒で現れる
      if (uKZ.x < 1.5 || uR.x < 0.5 || hs(gl_FragCoord.xy, fr + 5.0) < smoothstep(uR.y, uR.y - 1.2, log2(aSc))) { hit = true; break; }
      d = max(d, px * t * 2.0 + 0.002);
    }
    t += d * (uR.x > 1.5 && uKZ.x < 1.5 && uR.x < 3.5 ? 0.8 : uR.x > 7.5 && uKZ.x < 1.5 ? uR2.y : uR.x > 4.5 && uR.x < 5.5 && uKZ.x < 1.5 ? 0.85 : 1.0); if (t > tmax) break;
  }
  float v = 0.0;
  if (hit) {
    vec3 P = ro + t * rd; float e = max(px * t, 1e-5);
    vec3 N = normalize(vec3(de(P + vec3(e, 0, 0)) - de(P - vec3(e, 0, 0)), de(P + vec3(0, e, 0)) - de(P - vec3(0, e, 0)), de(P + vec3(0, 0, e)) - de(P - vec3(0, 0, e))));
    float ndl = dot(N, uL);
    float sh = 1.0, ts = 4.0 * e;
    for (int i = 0; i < 24; i++) { if (uKZ.x > 1.5 || (uR.x > 0.5 && !bOld)) break; float d = de(P + N * 2.0 * e + uL * ts); if (d < 0.5 * e) { sh = 0.0; break; } ts += max(d, 2.0 * e); if (ts > 1.5) break; }
    float lit = clamp(ndl, 0.0, 1.0) * sh;
    if (uKZ.x < 1.5 && uR.x > 0.5 && uR.x < 2.5) { // 案1・案2: 板(輪)そのものが縞。面は 明暗の境で切る
      v = step(hs(gl_FragCoord.xy, fr), smoothstep(0.08, 0.2, lit));
    } else if (uKZ.y < 0.5) { // 明暗の境で切る(境の近くだけ 粒)
      v = step(hs(gl_FragCoord.xy, fr), smoothstep(0.12, 0.22, lit));
    } else { // 等高の筋: 高さ(B)/ 奥行き(C)の等しい線。陰の側ほど 太る
      float hgt = (uKZ.x < 1.5 ? (uR.x > 2.5 && uR.x < 3.5 ? dot(P, normalize(vec3(0.55, 0.25, 0.8))) : P.z) : dot(P - ro, uCf)) * (uKZ.x < 1.5 ? (uR.x > 2.5 && uR.x < 3.5 ? uR2.z : 26.0) : 60.0);
      if (uKZ.x < 1.5 && uR.x > 6.5 && uR.x < 7.5) hgt = (uR2.w > 0.5 ? length(P - uR2.xyz) : dot(P, uR2.xyz)) * 26.0 + uR.y; // 縞だけが流れる(uR2.w = 1: 縞は 動く点 uR2.xyz を中心にした 球の殻)
      float g = fract(hgt + uCam.w * 0.5), gw = fwidth(hgt), ln = min(g, 1.0 - g);
      float wd = 0.07 + 0.86 * (1.0 - smoothstep(0.0, 0.6, lit));
      v = gw < 0.45 ? step(wd * 0.5, ln) : step(hs(gl_FragCoord.xy, fr), 1.0 - wd);
    }
    if (uKZ.x > 1.5) v *= step(hs(gl_FragCoord.xy, fr + 3.0), uR.x > 0.5 ? smoothstep(uR.z, uR.w, t) : smoothstep(3.2, 1.4, t)); // C: 手前は白のまま、奥だけ 粒で闇へ(案1 は 闇へ溶ける距離を uR.z → uR.w に)
  }
  v *= step(uS.w, hs(gl_FragCoord.xy, fr + 11.0) * 0.999); // 終わり: 粒で黒へ
  o = vec4(vec3(0.985, 0.98, 0.962) * v, 1.0);
}`;


// ---- ?blur=1 の試し(2026-12-03。本人が見せた画面録画の「ピンぼけで色の塊に溶ける」「粒子感」から手法だけ借りる): レンズのボケ。
// 1) 縮めて写す(4×4 画素を1つに。細い光の線が消えないよう、平均と最大の間の明るさ)→ 2) 縮めた絵の上で、円の中を拾って ぼかす(明るい所ほど重く拾う = 明るい所が膨らむ。円の縁を少し重く = 玉の縁がにじむ)→ 3) 元の大きさで 鮮明な絵と混ぜる。
// ぼかすのは 縮めた絵(1/16 の画素数)なので、重さは小さい。ボケは モノクロ(色は 混ぜる時の わずかな色ずれ = 虹のにじみ だけ)
export const BKD_FS = `#version 300 es
precision highp float;
uniform sampler2D uImg;
uniform ivec2 uSz;
out vec4 o;
void main(){
  ivec2 b = ivec2(gl_FragCoord.xy) * 4;
  float s = 0.0, mx = 0.0, mn = 1.0;
  for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) {
    float l = dot(texelFetch(uImg, min(b + ivec2(x, y), uSz - 1), 0).rgb, vec3(0.2126, 0.7152, 0.0722));
    s += l; mx = max(mx, l); mn = min(mn, l);
  }
  s /= 16.0;
  o = vec4(mix(s, mx, 0.55), mx * max(0.0, 1.0 - s / max(mx, 1e-3)) * smoothstep(0.25, 0.7, mx), mix(s, mn, 0.55), 1.0); // b(2026-12-04): 平均と最小の間(白い紙の版で、白い所を ぼかす時に使う。暗い細い線が 広がらないように) // g: 点の光(星のように まわりより ずっと明るい小さな所)。広い明るい面では 0
}`;
// 点の光だけを残す: 8つ隣のどれにも 点の光の候補が無い所(星のように離れた点)。線(隣にも候補が続く)は 玉にしない(線が玉の帯になって白く飽和した)
export const BKI_FS = `#version 300 es
precision highp float;
uniform sampler2D uLo0;
uniform ivec2 uSz;
out vec4 o;
void main(){
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec4 c = texelFetch(uLo0, p, 0);
  float nb = 0.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) if (x != 0 || y != 0) nb = max(nb, texelFetch(uLo0, clamp(p + ivec2(x, y), ivec2(0), uSz - 1), 0).g);
  o = vec4(c.r, c.g * (1.0 - smoothstep(0.08, 0.3, nb)), c.b, 1.0);
}`;
export const BK_FS = `#version 300 es
precision highp float;
uniform sampler2D uLo; // 縮めた絵(ミップマップ付き)
uniform vec2 uLoSz;
uniform vec4 uBk;  // ボケの半径(縮めた絵の画素)/ 明るい所の重み / 明るさの持ち上げ / 奥行きの割り振りを使う度合い
uniform float uBkPt; // 点の光を 玉に広げる強さ(点の明るさを 玉の面積に配る。星が 縁のある光の玉になる)
uniform vec4 uBkD; // 奥行きの割り振り(縦の位置で半径を変える): 上の端の倍率 / 下の端の倍率 / 真ん中の倍率 / 真ん中の幅
uniform vec4 uBkM; // (2026-12-04 管の終わり)x = 明るい所だけ膨らむ ぼかし(1)か 前の ぼかし(0)/ y = 地の向き(0 = 白い紙の版: 画面の白を膨らませる、1 = 黒い地: 版の前の光を膨らませる)/ z = 明るい所の強さ H / w = 戻す時の露出 G
out vec4 o;
float bkE(float x){ return x * x * (1.0 + uBkM.z * x * x * x * x * x * x); } // 光の量(白ほど ずっと強い。灰色は弱いので、混ぜても膨らまない)
float bkTm(float y){ return 1.0 - exp(-y * uBkM.w); }
float prof(float y){ float e = smoothstep(uBkD.w, 0.42, abs(y - 0.5)); return mix(1.0, mix(uBkD.z, y > 0.5 ? uBkD.x : uBkD.y, e), uBk.w); }
void main(){
  vec2 uv = gl_FragCoord.xy / uLoSz;
  float r = uBk.x * prof(uv.y);
  if (uBkM.x > 0.5) { // 明るい所だけが膨らんで光る(暗い所は広がらない): 光の量に直して円の中を平均し、露出で戻す。白い紙の版では 画面の白(版の前の暗い所)を、黒い地では 光を膨らませる
    float lodM = max(0.0, log2(max(r, 1.0) * 0.28)), jm = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853;
    float aA = 0.0, aB = 0.0, wm = 0.0;
    int nm = r < 0.75 ? 1 : 48;
    for (int i = 0; i < 48; i++) {
      if (i >= nm) break;
      float fi = float(i) + 0.5, rho = nm == 1 ? 0.0 : sqrt(fi / 48.0), a = fi * 2.3999632 + jm;
      vec3 v = textureLod(uLo, uv + vec2(cos(a), sin(a)) * rho * r / uLoSz, lodM).rgb;
      float rim = 1.0 + 0.6 * smoothstep(0.75, 1.0, rho);
      aA += bkE(1.0 - v.b) * rim; aB += bkE(v.r) * rim; wm += rim;
    }
    o = vec4(vec3(mix(1.0 - bkTm(aA / wm), bkTm(aB / wm), uBkM.y)), 1.0);
    return;
  }
  if (r < 0.75) { o = vec4(vec3(texture(uLo, uv).r * uBk.z), 1.0); return; }
  float lodP = max(0.0, log2(r * 0.2)), accP = 0.0;
  float lod = max(0.0, log2(r * 0.28));
  float jit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853;
  float acc = 0.0, ws = 0.0;
  for (int i = 0; i < 48; i++) {
    float fi = float(i) + 0.5, rho = sqrt(fi / 48.0), a = fi * 2.3999632 + jit;
    vec2 q = uv + vec2(cos(a), sin(a)) * rho * r / uLoSz;
    float v = textureLod(uLo, q, lod).r, rim = 1.0 + 0.9 * smoothstep(0.72, 1.0, rho);
    float w = (1.0 + uBk.y * v * v * v * v) * rim;
    acc += v * w; ws += w;
    accP += textureLod(uLo, q, lodP).g * rim;
  }
  float pt = accP / 48.0 * uBkPt * 12.0 * r; // 玉の明るさは 半径に反比例(面積に配ると 大きな玉ほど暗く消えるので、半径の1乗で戻す)
  float bs = acc / ws * uBk.z;
  pt = min(pt, 0.7) * (1.0 - smoothstep(0.08, 0.4, bs)); // 玉は 暗い所(地)にだけ。明るい塊の上に足すと 白く飽和した
  o = vec4(vec3(bs + pt), 1.0);
}`;
export const BKC_FS = `#version 300 es
precision highp float;
uniform sampler2D uImg; // 鮮明な絵(描いた面)
uniform sampler2D uBkT; // いまのボケ
uniform sampler2D uBkH; // 切り替わりの直前のボケ(場面が切り替わる間、次の場面のボケへ溶かす)
uniform vec2 uRes;
uniform vec4 uBc;  // 混ぜる度合い / 直前のボケの割合 / 色ずれ / 真ん中で鮮明な絵を残す割合
uniform vec4 uBkD;
uniform float uBkW; // 奥行きの割り振りを使う度合い
uniform sampler2D uTr; // (2026-12-04)動きの尾: r = 明るい所の残り(前のコマから少しずつ薄れる)/ g = いまのコマの明るい所
uniform vec4 uTrP;     // 尾の強さ(0 なら 足さない)/ 尾の縁の色ずれ / 形の明るさが この下なら 尾を全部見せる / この上なら 尾を見せない(尾は形の下の層)
out vec4 o;
void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  vec3 s = texelFetch(uImg, ivec2(gl_FragCoord.xy), 0).rgb;
  float ta = 0.0; vec3 tr = vec3(0.0);
  if (uTrP.x > 0.0) { // 尾は 形の後ろ(下の層): 形の明るい所には足さない。縁にだけ わずかな色ずれ(虹のにじみ)
    vec2 cd = (uv - 0.5) * uTrP.y;
    vec2 t0 = texture(uTr, uv + cd).rg, t1 = texture(uTr, uv).rg, t2 = texture(uTr, uv - cd).rg;
    tr = max(vec3(t0.x - t0.y, t1.x - t1.y, t2.x - t2.y), 0.0) * uTrP.x * (1.0 - smoothstep(uTrP.z, uTrP.w, dot(s, vec3(0.3333))));
    ta = clamp(dot(tr, vec3(0.3333)) * 3.0, 0.0, 1.0);
  }
  vec2 ca = (uv - 0.5) * uBc.z;
  vec3 b = vec3(texture(uBkT, uv + ca).r, texture(uBkT, uv).r, texture(uBkT, uv - ca).r);
  if (uBc.y > 0.0) b = mix(b, vec3(texture(uBkH, uv + ca).r, texture(uBkH, uv).r, texture(uBkH, uv - ca).r), uBc.y);
  float e = smoothstep(uBkD.w, 0.42, abs(uv.y - 0.5));
  float a = uBc.x * (1.0 - uBc.w * uBkW * (1.0 - e));
  o = vec4(mix(s, b, a) + tr, 1.0 - ta); // a: 尾の印(仕上げで、尾の上にだけ粗い粒を乗せる)
}`;
// (2026-12-04)動きの尾: 縮めた絵の明るい所を、前のコマの尾(少し広げて薄めた物)と比べて 明るいほうを残す。止まっている所は いまの絵と同じなので 尾にならない(合わせる時に いまの明るい所を引く)
export const BKT_FS = `#version 300 es
precision highp float;
uniform sampler2D uLo0; // 縮めた絵(r = 平均と最大の間)
uniform sampler2D uTp;  // 前のコマの尾
uniform ivec2 uSz;
uniform vec4 uTk;       // 残す割合(このコマの分)/ 明るい所とみなす下の端 / 上の端 / 前の尾を捨てるか
uniform vec4 uTm;       // (案 b)x = 渦の回る向きに沿って ぼかすか / y・z = 視点の振り(yaw・pitch)/ w = 尾の長さ(秒 × 時刻の進む速さ)。案 a では y = 前の尾を広げる割合
uniform vec4 uTg;       // (案 b)銀河の中心(縮めた絵の画素。y は上から)/ 画面の大きさの物差し Sc / 縮めた絵の高さ
out vec4 o;
vec3 tRf(vec3 q){ float cy = cos(uTm.y), sy = sin(uTm.y), cp = cos(uTm.z), sp = sin(uTm.z); q = vec3(cy * q.x + sy * q.z, q.y, -sy * q.x + cy * q.z); return vec3(q.x, cp * q.y - sp * q.z, sp * q.y + cp * q.z); }
vec3 tRi(vec3 q){ float cy = cos(uTm.y), sy = sin(uTm.y), cp = cos(uTm.z), sp = sin(uTm.z); q = vec3(q.x, cp * q.y + sp * q.z, -sp * q.y + cp * q.z); return vec3(cy * q.x - sy * q.z, q.y, sy * q.x + cy * q.z); }
float tH(float v){ return smoothstep(uTk.y, uTk.z, v) * v; }
void main(){
  ivec2 p = ivec2(gl_FragCoord.xy);
  float v = texelFetch(uLo0, p, 0).r;
  float h = tH(v);
  if (uTm.x > 0.5) { // 案 b: 画素ごとに、上か下の円盤の面に戻して 回る向き(内側ほど速い)を求め、その後ろへ 明るい所を引きのばす(前のコマは使わない)
    vec2 sp = vec2(gl_FragCoord.x, uTg.w - gl_FragCoord.y);
    vec3 d = vec3((sp.x - uTg.x) / uTg.z, -(sp.y - uTg.y) / uTg.z, 1.0);
    float yy = sp.y < uTg.y ? 1.0 : -1.0;
    vec3 rd = tRi(d), re = tRi(vec3(0.0, 0.0, 1.9));
    float lam = (yy + re.y) / rd.y;
    vec3 q = lam * rd - re;
    float ra = length(q.xz), T = h;
    if (lam > 0.0 && ra < 2.4) {
      vec3 V = lam * d, Vv = tRf((0.46 / (0.26 + ra) + 0.07) * vec3(-q.z, 0.0, q.x));
      vec2 sv = uTg.z * vec2(Vv.x * V.z - V.x * Vv.z, -(Vv.y * V.z - V.y * Vv.z)) / (V.z * V.z);
      vec2 gv = vec2(sv.x, -sv.y) * uTm.w;
      for (int k = 1; k < 16; k++) { float f = float(k) / 15.0; T = max(T, tH(texture(uLo0, (gl_FragCoord.xy - gv * f) / vec2(uSz)).r) * exp(-2.5 * f)); }
    }
    o = vec4(T, h, 0.0, 1.0);
    return;
  }
  vec2 uv = gl_FragCoord.xy / vec2(uSz), px = 1.0 / vec2(uSz);
  float tp = mix(texture(uTp, uv).r, (texture(uTp, uv + vec2(px.x, 0.0)).r + texture(uTp, uv - vec2(px.x, 0.0)).r + texture(uTp, uv + vec2(0.0, px.y)).r + texture(uTp, uv - vec2(0.0, px.y)).r) * 0.25, uTm.y); // 前の尾を 少し広げる割合(0 なら 広げない: 尾が 動いた向きの筋のまま残る)
  o = vec4(max(max(tp * uTk.x - 0.004, 0.0) * (1.0 - uTk.w), h), h, 0.0, 1.0);
}`;
// (2026-12-04 試作 ?sp=1 / ?sp=2)銀河の光の尾(参照: Spotify 2026 Wrapped の光の筋)。形(銀河)の後ろに、明るい塊が動いた跡を 彗星の形の帯で引く。
// 帯は JS が 粒の通った道(展開の時刻で さかのぼった位置)から組む。a = 頭の丸みの 前への距離(半幅を 1)/ v = 帯を横切る位置(-1〜1)/ u = 頭 0 → 尾の先 1 / w = 強さ
export const SP_VS = `#version 300 es
layout(location = 0) in vec2 aP;
layout(location = 1) in vec4 aA;
out vec4 vA;
void main(){ vA = aA; gl_Position = vec4(aP, 0.0, 1.0); }`;
export const SP_FS = `#version 300 es
precision highp float;
uniform sampler2D uImg; // 仕上げの前の絵(形)。形の明るい所では 尾を見せない(尾は 形の後ろの層)
uniform vec4 uSp;       // x = 1 虹 / 2 明るさの段、y・z = 形の明るさが y より下なら尾を全部、z より上なら見せない、w = 粒の時刻
uniform vec2 uSpG;      // 粒の大きさ(画素)/ 粒の強さ
in vec4 vA;
out vec4 o;
float spH(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
vec3 spRain(float x){ // 芯から外へ: 白青(細い)→ 水色 → 緑 → 橙・赤(広い にじみ)。参照の 尾を横切る線で測った色。水色・緑・赤を ほぼ同じ幅に
  vec3 c0 = vec3(0.88, 0.96, 1.0), c1 = vec3(152.0, 224.0, 255.0) / 255.0, c2 = vec3(57.0, 174.0, 190.0) / 255.0, c3 = vec3(72.0, 180.0, 112.0) / 255.0, c4 = vec3(154.0, 94.0, 81.0) / 255.0;
  if (x < 0.10) return mix(c0, c1, smoothstep(0.0, 0.10, x));
  if (x < 0.30) return mix(c1, c2, smoothstep(0.10, 0.26, x));
  if (x < 0.48) return mix(c2, c3, smoothstep(0.30, 0.40, x));
  return mix(c3, c4, smoothstep(0.48, 0.60, x));
}
float spMono(float x){ // 同じ段の幅で、明るさだけ: 白 → 明るい灰 → 中の灰 → 暗い灰(にじみ)
  if (x < 0.10) return mix(1.0, 0.86, smoothstep(0.0, 0.10, x));
  if (x < 0.30) return mix(0.86, 0.66, smoothstep(0.10, 0.26, x));
  if (x < 0.48) return mix(0.66, 0.46, smoothstep(0.30, 0.40, x));
  return mix(0.46, 0.28, smoothstep(0.48, 0.60, x));
}
void main(){
  float s = abs(vA.y);
  if (s >= 1.0) discard;
  float u = clamp(vA.z, 0.0, 1.0);
  float x = min(1.0, s + 0.45 * pow(u, 1.2)); // 尾の先ほど 芯が細り、外の帯(赤)だけが残る
  float A = pow(1.0 - u, 0.9) * smoothstep(0.0, 0.2, u) * vA.w; // 太い側も 切り口を作らず やわらかく開く。細い側は 地へ消える
  A *= 1.0 - smoothstep(0.62, 1.0, x); // 外の橙・赤は 幅の広い にじみとして 地(黒)へ溶ける(輪郭の線にしない)
  vec3 c = uSp.x > 1.5 ? vec3(spMono(x)) : spRain(x);
  vec3 g = texelFetch(uImg, ivec2(gl_FragCoord.xy), 0).rgb;
  float m = 1.0 - smoothstep(uSp.y, uSp.z, dot(g, vec3(0.299, 0.587, 0.114)));
  float n = spH(floor(gl_FragCoord.xy / uSpG.x) + floor(uSp.w * 24.0) * vec2(17.0, 31.0));
  o = vec4(c * A * m * (1.0 + uSpG.y * (2.0 * n - 1.0)), 1.0);
}`;
// (2026-12-04 試作 ?sp=3)本物の 動きのブラー: 仕上げの前の絵(uImg = 形の画素)を、画素ごとの速さ(uVel)に沿って なぞって重ねる。決まった型は描かない(残像の形は 動いている物の形そのもの)。
// 速さの向きの先(物が いま居る所)を 時間 τ = 0〜1 でさかのぼってなぞり、明るさの重み付きで「どれだけ前の光か」(age)を求める。新しい光ほど 芯 白青、古いほど 水色 → 緑 → 赤 → 地。
// 古い光ほど 横にも広く なぞる(赤は 長く広く薄く、白青は 短く細い)。どこにも 硬い縁は できない(重みが 連続)。形(いまのコマ)は 既定の絵が上(形の明るい所では 隠す)。重ね方は 明るいほうを取る
export const SP3_FS = `#version 300 es
precision highp float;
uniform sampler2D uImg;
uniform sampler2D uVel;
uniform vec4 uV;   // x = しきい(残像の光が これより弱い所は 出さない)/ y = CSS px → 画素 / z = なぞる回数 / w = 横に広げる量(古い光ほど。CSS px)
uniform vec4 uM;   // x・y = 形の明るさで ブラーを隠す 下と上の端 / z = 粒の強さ / w = 時刻
uniform vec4 uG;   // x = 全体の明るさ / y = 粒の大きさ(画素)/ z・w = 速さで出しはじめる・出しきる 長さ(CSS px)
in vec2 vUv;
out vec4 o;
float h2(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
vec3 ramp(float x){ // 0 = いちばん古い光(地へ溶ける)… 1 = いちばん新しい光(芯)。参照の残像を横切って・長さ方向に 測った色
  const vec3 c1 = vec3(158.0, 76.0, 70.0) / 255.0, c2 = vec3(142.0, 121.0, 91.0) / 255.0, c3 = vec3(56.0, 190.0, 120.0) / 255.0, c4 = vec3(40.0, 182.0, 165.0) / 255.0,
             c5 = vec3(61.0, 171.0, 205.0) / 255.0, c6 = vec3(129.0, 208.0, 247.0) / 255.0, c7 = vec3(200.0, 242.0, 255.0) / 255.0;
  if (x < 0.30) return mix(c1 * 0.55, c1, x / 0.30);
  if (x < 0.42) return mix(c1, c2, smoothstep(0.30, 0.42, x));
  if (x < 0.54) return mix(c2, c3, smoothstep(0.36, 0.54, x));
  if (x < 0.64) return mix(c3, c4, smoothstep(0.54, 0.64, x));
  if (x < 0.73) return mix(c4, c5, smoothstep(0.64, 0.73, x));
  if (x < 0.84) return mix(c5, c6, smoothstep(0.73, 0.84, x));
  return mix(c6, c7, smoothstep(0.84, 0.97, x));
}
float lum(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
void main(){
  vec4 V = texture(uVel, vUv);                        // 足した 動き × 重み / 重み(なめらかに 補って読む)
  if (V.b < 1e-3) { o = vec4(0.0, 0.0, 0.0, 1.0); return; }
  vec2 v = V.rg / V.b;                                // この画素の 画面の上の動き(CSS px。少し前 → いま)。重なった粒の平均
  float sp = length(v);
  float on = smoothstep(uG.z, uG.w, sp) * smoothstep(0.0, 0.6, V.b); // 遅い所・速さの面の縁では 薄く(硬い境を作らない)
  if (on <= 0.0) { o = vec4(0.0, 0.0, 0.0, 1.0); return; }
  vec2 isz = vec2(textureSize(uImg, 0)), pc = gl_FragCoord.xy;
  vec2 vp = vec2(v.x, -v.y) * uV.y, nr = normalize(vec2(-vp.y, vp.x) + 1e-6); // 画素の向き(画面の y は 上向き)
  float N = uV.z, sw = 0.0, sl = 0.0, sa = 0.0, sl3 = 0.0;
  float jt = h2(pc + uM.w * 13.0);                      // なぞる位置を 画素ごとに少しずらす(段々にしない)
  for (int k = 0; k < 24; k++) {
    if (float(k) >= N) break;
    float tau = (float(k) + jt) / N;                     // 0 = いま … 1 = いちばん古い
    float side = (h2(pc + float(k) * 7.31) - 0.5) * 2.0 * uV.w * uV.y * tau * tau; // 古い光ほど 横へ広く
    vec2 q = pc + vp * tau + nr * side;                 // この画素に いま届いている光は、tau だけ前に ここを通り、いまは vp·tau 先に居る
    float l = lum(texelFetch(uImg, ivec2(clamp(q, vec2(0.0), isz - 1.0)), 0).rgb);
    vec4 Vq = texture(uVel, q / isz);                   // なぞった先の物も 同じ向きに動いているか(止まっている物・別の向きの物の光は 残像にしない)
    float sim = Vq.b > 1e-3 ? smoothstep(0.6, 0.9, dot(Vq.rg / Vq.b, v) / max(sp * sp, 1e-4)) * smoothstep(0.0, 0.5, Vq.b) : 0.0;
    l *= sim;
    float w = 1.0 - 0.6 * tau;                          // 古い光ほど 薄く
    float l3 = l * l * l;                               // 明るい物ほど 強く効く(一様に薄く光る所では 色が平らにならない)
    sw += w; sl += l * w; sa += l3 * w * tau; sl3 += l3 * w;
  }
  vec3 g = texelFetch(uImg, ivec2(pc), 0).rgb;
  float I = max(sl / max(sw, 1e-4) - lum(g) - uM.y * 0.0, 0.0); // 残像の光のうち、いま この画素に 元から有る光を 超える分だけ(一様な所には 出ない)
  float age = sa / max(sl3, 1e-6);
  vec3 c = ramp(1.0 - age) * (1.0 - exp(-max(I - uV.x, 0.0) * uG.x)) * on; // uV.x = しきい: 弱い残像は出さない(円盤じゅうに 薄い色の もや を掛けない)
  float m = 1.0 - smoothstep(uM.x, uM.y, lum(g));
  float n = h2(floor(pc / uG.y) + floor(uM.w * 24.0) * vec2(17.0, 31.0));
  o = vec4(c * m * (1.0 + uM.z * (2.0 * n - 1.0)), 1.0);
}`;
// (2026-12-05 試作 ?mb=1)全場面の 本物の動きのブラー(?sp=3 の方式を 全場面に。直し2つ: 色ごとに別の長さで なぞる / なぞる元の絵を 先に ぼかす)。
// 0) MB4P_FS(1画素): 仕上げの前の絵の 縁の明るさの平均(地が白いか黒いか。場面ごとの表を持たない: 反転の拍でも 絵そのものから決まる)
// 1) MB4A_FS(縮めた面): 仕上げの前の絵を 半分に縮めて 段々に ぼかした物(uBl。mip)を、画素ごとの速さ(uVel)に沿って なぞる。
//    色ごとに なぞる長さと ぼかしの段が違う: 芯 白青 = 短く 細く / 水色 = 中 / 緑 = 中 / 赤 = 長く 広く(薄い)。尾の先は 赤だけが届く。
//    出す物: r・g・b = 芯・水色・緑が どれだけ届いているか(赤に対して)/ a = 残像の濃さ。地が白い時は「墨の量」(1 − 明るさ)を なぞる。
// 2) MB4B_FS(画面の解像度): 縮めた面を なめらかに広げて 色を付け、形の濃い所では隠して重ねる。黒地 = 明るいほうを取る / 白地 = 暗いほうを取る(2回に分けて描く)。形は 既定のまま(ずらさない)
export const MB4P_FS = `#version 300 es
precision highp float;
uniform sampler2D uBl;
out vec4 o;
float lum(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
void main(){
  float s = 0.0;
  for (int i = 0; i < 16; i++) {
    float u = (float(i) + 0.5) / 16.0;
    s += lum(textureLod(uBl, vec2(u, 0.03), 3.0).rgb) + lum(textureLod(uBl, vec2(u, 0.97), 3.0).rgb) + lum(textureLod(uBl, vec2(0.03, u), 3.0).rgb) + lum(textureLod(uBl, vec2(0.97, u), 3.0).rgb);
  }
  o = vec4(s / 64.0, 0.0, 0.0, 1.0);
}`;
export const MB4A_FS = `#version 300 es
precision highp float;
uniform sampler2D uBl;
uniform sampler2D uVel;
uniform sampler2D uPol;
uniform vec4 uV;   // x = しきい / y = CSS px → 縮めた面の画素 / z = なぞる回数 / w = 時刻
uniform vec4 uL;   // 色ごとの なぞる長さ(動きに対する割合): 芯, 水色, 緑, 赤
uniform vec4 uD;   // 色ごとの ぼかしの段(mip): 芯, 水色, 緑, 赤
uniform vec4 uG;   // x = 濃さ / y = 地が白いと見なす 縁の明るさ / z・w = 出しはじめる・出しきる 動きの長さ(CSS px)
in vec2 vUv;
out vec4 o;
float kw;
float h2(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float sig(vec3 c){ float l = dot(c, vec3(0.299, 0.587, 0.114)); return kw > 0.5 ? clamp(1.0 - l / 0.92, 0.0, 1.0) : l; }
void main(){
  vec4 V = texture(uVel, vUv);
  if (V.b < 1e-3) { o = vec4(0.0); return; }
  vec2 v = V.rg / V.b; float sp = length(v);
  float on = smoothstep(uG.z, uG.w, sp) * smoothstep(0.0, 0.6, V.b);
  if (on <= 0.0) { o = vec4(0.0); return; }
  kw = step(uG.y, texelFetch(uPol, ivec2(0), 0).r);
  vec2 isz = vec2(textureSize(uBl, 0));
  vec2 du = vec2(v.x, -v.y) * uV.y / isz;            // なぞる向き(物が いま居る向き)。uv の上で、動き1回分
  float N = uV.z, jt = h2(gl_FragCoord.xy + uV.w * 13.0);
  vec4 sm = vec4(0.0), sw = vec4(0.0), rm = vec4(0.0);
  vec4 h0 = vec4(0.0);
  h0.x = sig(textureLod(uBl, vUv, uD.x).rgb); h0.y = sig(textureLod(uBl, vUv, uD.y).rgb); h0.z = sig(textureLod(uBl, vUv, uD.z).rgb); h0.w = sig(textureLod(uBl, vUv, uD.w).rgb);
  for (int k = 0; k < 20; k++) {
    if (float(k) >= N) break;
    float tau = (float(k) + jt) / N;                   // 0 = いま … 1 = いちばん古い
    vec4 wb = 1.0 - smoothstep(uL * 0.7, uL, vec4(tau)); // 色ごとの 届く長さ(端は なめらかに)
    sw += wb;
    vec2 q = vUv + du * tau;
    vec4 Vq = texture(uVel, q);
    float sim = Vq.b > 1e-3 ? smoothstep(0.6, 0.9, dot(Vq.rg / Vq.b, v) / max(sp * sp, 1e-4)) * smoothstep(0.0, 0.5, Vq.b) : 0.0; // 同じ向きに動いている物の光だけ
    if (sim <= 0.0) continue;
    vec4 sg = vec4(0.0);
    sg.w = sig(textureLod(uBl, q, uD.w).rgb);
    if (wb.z > 0.0) sg.z = sig(textureLod(uBl, q, uD.z).rgb);
    if (wb.y > 0.0) sg.y = sig(textureLod(uBl, q, uD.y).rgb);
    if (wb.x > 0.0) sg.x = sig(textureLod(uBl, q, uD.x).rgb);
    sm += sg * wb * sim;
    rm = max(rm, max(sg - h0, 0.0) * wb);              // 色ごとの 届く範囲に 光(墨)が有るか(いちばん強い所)
  }
  vec4 I = max(sm / max(sw, vec4(1e-4)) - h0.x, 0.0);  // いま この場所に 元から有る分を 超える分だけ
  vec3 hw = smoothstep(vec3(0.2), vec3(0.7), rm.xyz / max(rm.w, 1e-4)); // 芯・水色・緑が 赤に対して どれだけ届いているか(尾の先・外の縁は 赤だけ。物の近く・芯の上ほど 白青)
  float E = max(max(I.x, I.y), max(I.z, I.w));        // 新しい光ほど 濃い(短い色ほど 量が詰まる)
  o = vec4(hw, (1.0 - exp(-max(E - uV.x, 0.0) * uG.x)) * on);
}`;
export const MB4B_FS = `#version 300 es
precision highp float;
uniform sampler2D uImg;
uniform sampler2D uTr;
uniform sampler2D uPol;
uniform vec4 uM;   // x・y = 形の濃さで 隠す 下と上の端 / z = 粒の強さ / w = 時刻
uniform vec4 uP;   // x = -(使わない)/ y = 0 = 黒地の回(明るいほうを取る)・1 = 白地の回(暗いほうを取る)/ z = 白地の色の付け方(0 = 色の付いた墨 / 1 = 光の残像を反転)/ w = 粒の大きさ(画素)
uniform float uKw; // 地が白いと見なす 縁の明るさ
uniform sampler2D uScr; // 仕上げの後の画面(縮めた写し)。仕上げは 拍ごとに 画面の一部・全部を反転するので、画面の地の白黒は 画素ごとに 仕上げの前の絵と比べて決める
uniform sampler2D uBl;  // 仕上げの前の絵(縮めた物)
in vec2 vUv;
out vec4 o;
float h2(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
void main(){
  float neu = uP.y > 0.5 ? 1.0 : 0.0;
  vec4 T = texture(uTr, vUv);
  float kw = step(uKw, texelFetch(uPol, ivec2(0), 0).r);
  float S = dot(texture(uScr, vUv).rgb, vec3(0.299, 0.587, 0.114)), K = dot(textureLod(uBl, vUv, 0.0).rgb, vec3(0.299, 0.587, 0.114));
  float iv = abs(S - K) > 0.6 && abs(S - (1.0 - K)) < 0.3 ? 1.0 : 0.0; // この画素は 仕上げで反転されているか(はっきり反転している所だけ。にじみで明るい所を 反転と見ない)
  float sw = abs(kw - iv);                             // 画面の地が白いか(この画素で)
  if (T.a < 0.5 / 255.0 || abs(sw - uP.y) > 0.5) { o = vec4(vec3(neu), 1.0); return; }
  float l = dot(texelFetch(uImg, ivec2(gl_FragCoord.xy), 0).rgb, vec3(0.299, 0.587, 0.114));
  float s = kw > 0.5 ? clamp(1.0 - l / 0.92, 0.0, 1.0) : l;
  float m = 1.0 - smoothstep(uM.x, uM.y, s);          // 形の濃い所では 隠す(形は 既定の絵のまま)
  float n = 1.0 + uM.z * (2.0 * h2(floor(gl_FragCoord.xy / uP.w) + floor(uM.w * 24.0) * vec2(17.0, 31.0)) - 1.0);
  float a = clamp(T.a * m * n, 0.0, 1.0);
  if (sw > 0.5 && uP.z < 0.5) { // 白地: 色の付いた墨(芯 = 青黒い墨 → 青緑 → 緑 → 尾の先・外の縁 = 赤)
    vec3 c = vec3(190.0, 62.0, 52.0) / 255.0;
    c = mix(c, vec3(28.0, 128.0, 78.0) / 255.0, T.b);
    c = mix(c, vec3(0.0, 112.0, 138.0) / 255.0, T.g);
    c = mix(c, vec3(22.0, 28.0, 52.0) / 255.0, T.r);
    o = vec4(mix(vec3(1.0), c, a), 1.0);
    return;
  }
  // 光の残像(参照の色): 尾の先・外の縁 = 赤 → 緑 → 水色 → 芯 白青
  vec3 c = vec3(158.0, 76.0, 70.0) / 255.0;
  c = mix(c, vec3(56.0, 190.0, 120.0) / 255.0, T.b);
  c = mix(c, vec3(40.0, 182.0, 165.0) / 255.0, T.g);
  c = mix(c, vec3(61.0, 171.0, 205.0) / 255.0, T.r * 0.6);
  c = mix(c, vec3(205.0, 243.0, 255.0) / 255.0, smoothstep(0.5, 1.0, T.r));
  vec3 L = c * a;
  o = vec4(sw > 0.5 ? vec3(1.0) - L : L, 1.0);         // 白地の別の付け方(z = 1): 光の残像を そのまま反転
}`;
// (2026-12-05 試作 ?mb=2)?mb=1 の続き。入れる場面を 網・焼けた紙・毛のクラドニ・管・銀河 に絞り、色の順を 参照(streak_zoom)どおりに直し、色を はっきりさせた版。
// 0) MB5P_FS(1画素): r = 仕上げの前の絵 全体の明るさの平均(なぞる信号の 白黒を決める)/ g = 仕上げの後の画面 全体の明るさの平均(重ね方の 白黒を決める)。
//    ?mb=1 は 縁の平均と 画素ごとの反転の見分けで決めていて、見誤った画素で 形が明るく/暗くなった。?mb=2 は 画面全体で 1つに決め、形の画素は 下の 2) で 画面の画素そのものを見て 守る
// 1) MB5A_FS(縮めた面): 色ごとに 別の長さで なぞり、色ごとに「その長さの中に 光(墨)が有るか」の いちばん強い所を取る(平均でなく)。
//    短い色が届く所は 長い色も必ず届く(重ねて数える)ので、色は 物のすぐ後ろ = 芯 白青 → 水色 → 緑 → 尾の先・外の縁 = 橙・赤 の順にしかならない(逆にならない)。
//    出す物: r = 芯の割合 / g = 芯+水色の割合 / b = 芯+水色+緑の割合(どれも いちばん長い色に対して。r ≤ g ≤ b)/ a = 残像の濃さ
// 2) MB5B_FS(画面の解像度): 色を付けて重ねる。黒地 = 明るいほうを取る / 白地 = 暗いほうを取る(色の付いた墨)。
//    形を守る: 黒地では 画面の画素が 0.3 以上(形)なら 何も変えない、白地では 0.5 以下(形)なら 何も変えない(画面の画素そのものを見る。0 の所は 出す色が 何も変えない色になる)
export const MB5P_FS = `#version 300 es
precision highp float;
uniform sampler2D uBl;
uniform sampler2D uScr;
out vec4 o;
float lum(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
void main(){
  float a = 0.0, b = 0.0;
  for (int i = 0; i < 24; i++) for (int j = 0; j < 24; j++) {
    vec2 u = (vec2(float(i), float(j)) + 0.5) / 24.0;
    a += lum(textureLod(uBl, u, 2.0).rgb);
    b += lum(texture(uScr, u).rgb);
  }
  o = vec4(a / 576.0, b / 576.0, 0.0, 1.0);
}`;
// (?nav=1)画面全体の 動きの量: 速さの面を 32×32 か所で読み、動いている所の 速さの平均(r)と、動いている所の割合(g)を 1画素に書く
export const MBR_FS = `#version 300 es
precision highp float;
uniform sampler2D uVel;
out vec4 o;
void main(){
  ivec2 sz = textureSize(uVel, 0);
  float sw = 0.0, ss = 0.0, sc = 0.0;
  for (int j = 0; j < 32; j++) for (int i = 0; i < 32; i++) {
    vec4 V = texelFetch(uVel, ivec2((vec2(i, j) + 0.5) / 32.0 * vec2(sz)), 0);
    if (V.b > 1e-3) { sw += V.b; ss += V.a; sc += 1.0; }
  }
  o = vec4(sw > 1e-3 ? ss / sw : 0.0, sc / 1024.0, 0.0, 1.0);
}`;
// (?nav=1)残像の減衰: いまの残像と、前のコマまでに たまった残像(少しずつ薄れる)の 明るいほうを取る。急に出たり消えたりせず、尾が 時間で 消えていく
export const MBACC_FS = `#version 300 es
precision highp float;
uniform sampler2D uNew, uOld;
uniform vec2 uK; // x = 前の残像に掛ける 減衰 / y = いまの残像の濃さ
in vec2 vUv;
out vec4 o;
// (2026-12-07 本人「色が変わった」「異なる形のブラー」)残像は (色の数, 年齢, 縁) に 濃さ a を掛けて 入っている。前は 4つを別々に 明るいほうを取っていたので、
//   ある画素で 色の数は 前の残像・濃さは いまの残像 のように 混ざり、色と形が 崩れていた。いまは 濃いほうの残像を 丸ごと取る(境は なめらかに)
void main(){
  vec4 a = texture(uOld, vUv) * uK.x, b = texture(uNew, vUv) * uK.y;
  float w = smoothstep(-0.01, 0.01, b.a - a.a);
  o = mix(a, b, w);
}`;
export const MB5A_FS = `#version 300 es
precision highp float;
uniform sampler2D uBl;
uniform sampler2D uVel;
uniform sampler2D uPol;
uniform vec4 uV;   // x = しきい / y = CSS px → 縮めた面の画素 / z = なぞる回数 / w = 時刻
uniform vec4 uL;   // 色ごとの なぞる長さ(動きに対する割合): 芯, 水色, 緑, 赤
uniform vec4 uD;   // 色ごとの ぼかしの段(mip): 芯, 水色, 緑, 赤
uniform vec4 uG;   // x = 濃さ / y = 尾の先へ 薄める量 / z・w = 出しはじめる・出しきる 動きの長さ(CSS px)
uniform vec4 uF;   // x = 尾の先へ薄める形(1 = まっすぐ / 2 = 終わりの方で急に)/ y = 色ごとの長さの端を 消しはじめる所(長さに対する割合)
uniform vec4 uC;   // 色ごとの 強さの戻し(ぼかしの段が深いほど 小さな物の光は薄まるので、その分を戻す): 芯, 水色, 緑, 赤
in vec2 vUv;
out vec4 o;
float kw;
float h2(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float sig(vec3 c){ float l = dot(c, vec3(0.299, 0.587, 0.114)); return kw > 0.5 ? clamp(1.0 - l / 0.92, 0.0, 1.0) : l; }
void main(){
  vec4 V = texture(uVel, vUv);
  if (V.b < 1e-3) { o = vec4(0.0); return; }
  vec2 v = V.rg / V.b; float sp = length(v);
  float on = smoothstep(uG.z, uG.w, sp) * smoothstep(0.0, 0.6, V.b);
  if (on <= 0.0) { o = vec4(0.0); return; }
  kw = step(0.5, texelFetch(uPol, ivec2(0), 0).r);
  vec2 isz = vec2(textureSize(uBl, 0));
  vec2 du = vec2(v.x, -v.y) * uV.y / isz;            // なぞる向き(物が いま居る向き)。uv の上で、動き1回分
  float N = uV.z, jt = h2(gl_FragCoord.xy + uV.w * 13.0);
  vec4 h0 = vec4(sig(textureLod(uBl, vUv, uD.x).rgb), sig(textureLod(uBl, vUv, uD.y).rgb), sig(textureLod(uBl, vUv, uD.z).rgb), sig(textureLod(uBl, vUv, uD.w).rgb));
  vec4 pk = vec4(0.0);
  for (int k = 0; k < 24; k++) {
    if (float(k) >= N) break;
    float tau = (float(k) + jt) / N;                   // 0 = いま … 1 = いちばん古い
    vec4 wb = 1.0 - smoothstep(uL * uF.y, uL, vec4(tau)); // 色ごとの 届く長さ(端は なめらかに。uF.y = 消えはじめる所の割合)
    vec2 q = vUv + du * tau;
    vec4 Vq = texture(uVel, q);
    float sim = Vq.b > 1e-3 ? smoothstep(0.6, 0.9, dot(Vq.rg / Vq.b, v) / max(sp * sp, 1e-4)) * smoothstep(0.0, 0.5, Vq.b) : 0.0; // 同じ向きに動いている物の光だけ
    if (sim <= 0.0) continue;
    vec4 sg = vec4(0.0);
    sg.w = sig(textureLod(uBl, q, uD.w).rgb);
    if (wb.z > 0.0) sg.z = sig(textureLod(uBl, q, uD.z).rgb);
    if (wb.y > 0.0) sg.y = sig(textureLod(uBl, q, uD.y).rgb);
    if (wb.x > 0.0) sg.x = sig(textureLod(uBl, q, uD.x).rgb);
    pk = max(pk, max(sg - h0, 0.0) * wb * uC * (sim * (1.0 - uG.y * pow(tau, uF.x)))); // 色ごとに、届く範囲の いちばん強い光(いま この場所に 元から有る分を 超える分)。古い光ほど 薄い
  }
  float A = max(max(pk.x, pk.y), max(pk.z, pk.w));
  if (A <= 1e-4) { o = vec4(0.0); return; }
  float c1 = max(pk.x, pk.y);
  o = vec4(vec3(pk.x, c1, max(c1, pk.z)) / A, (1.0 - exp(-max(A - uV.x, 0.0) * uG.x)) * 0.25 * on); // 濃さ: 弱い物の残像は 弱く、強い物は ゆるく頭打ち。面には 1/4 で入れ、重ねる時に 地ごとの強さを掛ける(8bit の面で 頭打ちにしない)
}`;
export const MB5B_FS = `#version 300 es
precision highp float;
uniform sampler2D uTr;
uniform sampler2D uPol;
uniform sampler2D uScr; // 仕上げの後の画面(同じ大きさの写し)
uniform vec4 uM;   // x = 場面の入り・出の度合い / y = - / z = 粒の強さ / w = 時刻
uniform vec4 uP;   // y = 0 = 黒地の回(明るいほうを取る)・1 = 白地の回(暗いほうを取る)/ w = 粒の大きさ(画素)
uniform vec4 uB;   // x・y = 色の帯の切り替わりの 下と上の端 / z・w = 濃さの倍率(黒地・白地)
uniform vec4 uBw;  // 白地の 色の帯の切り替わりの 下と上の端(白地は 芯の墨を広く、色は 縁に細く)
uniform vec4 uAw;  // 同じ(白地。墨の芯を主に、色は縁に薄く)
uniform vec4 uA;   // 色の帯ごとの 濃さ(x = 赤 / y = 緑 / z = 水色。芯は 1)。古い光ほど 薄い(濃さが頭打ちになる 明るい物でも、尾の先へ 薄まる)
in vec2 vUv;
out vec4 o;
float h2(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float lum(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
void main(){
  float neu = uP.y > 0.5 ? 1.0 : 0.0;
  vec4 T = texture(uTr, vUv);
  float sw = step(0.5, texelFetch(uPol, ivec2(0), 0).g); // 画面の地が白いか(画面全体で 1つ)
  if (T.a < 0.5 / 255.0 || abs(sw - uP.y) > 0.5) { o = vec4(vec3(neu), 1.0); return; }
  float S = lum(texelFetch(uScr, ivec2(gl_FragCoord.xy), 0).rgb);
  float m = sw > 0.5 ? smoothstep(0.78, 0.88, S) : 1.0 - smoothstep(0.18, 0.3, S); // 形の画素(黒地で 0.3 以上 / 白地で 0.78 以下 = 形の縁の にじみも含む)は 何も変えない(白地で 縁のにじみに墨が乗ると 網の粒が太って見えた)
  float n = 1.0 + uM.z * (2.0 * h2(floor(gl_FragCoord.xy / uP.w) + floor(uM.w * 24.0) * vec2(17.0, 31.0)) - 1.0);
  float a = clamp(T.a * 4.0 * (sw > 0.5 ? uB.w : uB.z) * m * n * uM.x, 0.0, 1.0);
  vec2 bb = sw > 0.5 ? uBw.xy : uB.xy;
  float kg = smoothstep(bb.x, bb.y, T.b), kc = smoothstep(bb.x, bb.y, T.g), kb = smoothstep(bb.x, bb.y, T.r);
  vec3 ag = sw > 0.5 ? uAw.xyz : uA.xyz;
  a *= mix(mix(mix(ag.x, ag.y, kg), ag.z, kc), 1.0, kb);
  if (sw > 0.5) { // 白地: 色の付いた墨。芯 = 藍 → 青緑 → 緑 → 尾の先・外の縁 = 朱(灰色に寄せない)
    vec3 c = vec3(204.0, 44.0, 28.0) / 255.0;
    c = mix(c, vec3(0.0, 136.0, 64.0) / 255.0, kg);
    c = mix(c, vec3(0.0, 112.0, 168.0) / 255.0, kc);
    c = mix(c, vec3(20.0, 24.0, 78.0) / 255.0, kb);
    o = vec4(mix(vec3(1.0), c, a), 1.0);
    return;
  }
  // 黒地: 光の残像。尾の先・外の縁 = 橙・赤 → 緑 → 水色 → 芯 白青
  vec3 c = vec3(222.0, 86.0, 56.0) / 255.0;
  c = mix(c, vec3(62.0, 200.0, 108.0) / 255.0, kg);
  c = mix(c, vec3(40.0, 186.0, 212.0) / 255.0, kc);
  c = mix(c, vec3(180.0, 234.0, 255.0) / 255.0, kb);
  o = vec4(c * a, 1.0);
}`;
// (2026-12-05 試作 ?mb=3)?mb=2 の続き。本人「新しい動画のやつなんか弱くなっちゃったな」(?mb=1 には「色あるのかっこいいじゃん」)。場面・入り出・形の画素を守る作りは ?mb=2 のまま、強さ・長さ・色を ?mb=1 以上に。
// 1) MB6A_FS(縮めた面): 速さに沿って なぞり、色を 1つの数 u(0 = 芯 白青 … 1 = 尾の先・外の縁 赤)で決める。色の帯を 別々に数えない(境の縞を作らない)。
//    u = 年齢(いちばん新しい光が どれだけ前か。新しい光を優先した重み付きの平均)と 横の縁らしさ(細いぼかしには無く 太いぼかしにだけ有る光)の 合わせ。どちらも なめらかに変わる。
//    出す物: r = u × 濃さ / g = 年齢 × 濃さ / b = 縁 × 濃さ / a = 濃さ(広げる時に 濃さで割り戻す: 残像の外の 0 と混ざって 縁が芯の色にならないように)
// 2) MB6B_FS(画面の解像度): u を 参照の色の並び(白青 → 水色 → 緑 → 橙 → 赤)に なめらかに当てて重ねる。黒地 = 光(明るいほうを取る)/ 白地 = 透ける色の墨(掛け合わせ。濃さに上限)。形の画素は ?mb=2 と同じく 何も変えない
export const MB6A_FS = `#version 300 es
precision highp float;
uniform sampler2D uBl;
uniform sampler2D uVel;
uniform sampler2D uPol;
uniform vec4 uV;   // x = しきい / y = CSS px → 縮めた面の画素 / z = なぞる回数 / w = 時刻
uniform vec4 uL;   // x・y = 細い・太い ぼかしの段(mip)/ z = いまの場所に 元から有る光を 引く割合 / w = 新しい光を 優先する強さ
uniform vec4 uD;   // x = 太い方の強さ / y = 縁 → 尾の色 の効き / z = 年齢 → 尾の色 の効き
uniform vec4 uG;   // x = 濃さ / y = 尾の先へ 薄める量 / z・w = 出しはじめる・出しきる 動きの長さ(CSS px)
uniform vec4 uF;   // x = 尾の先へ薄める形 / y = 年齢を この長さで 1 にする / z = 色の数 u の曲げ(1 より大きいと 芯 白青の所が長い)/ w = 尾の先を 消しはじめる年齢(そこから 1 で 0。濃さの頭打ちの後に掛けるので 尾の端が硬くならない)
in vec2 vUv;
out vec4 o;
float kw;
float h2(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float sig(vec3 c){ float l = dot(c, vec3(0.299, 0.587, 0.114)); return kw > 0.5 ? clamp(1.0 - l / 0.92, 0.0, 1.0) : l; }
void main(){
  vec4 V = texture(uVel, vUv);
  if (V.b < 1e-3) { o = vec4(0.0); return; }
  vec2 v = V.rg / V.b; float sp = length(v);
  float on = smoothstep(uG.z, uG.w, sp) * smoothstep(0.0, 0.6, V.b);
  if (on <= 0.0) { o = vec4(0.0); return; }
  kw = step(0.5, texelFetch(uPol, ivec2(0), 0).r);
  vec2 isz = vec2(textureSize(uBl, 0));
  vec2 du = vec2(v.x, -v.y) * uV.y / isz;            // なぞる向き(物が いま居る向き)。uv の上で、動き1回分
  float N = uV.z, jt = h2(gl_FragCoord.xy + uV.w * 13.0);
  float hn = sig(textureLod(uBl, vUv, uL.x).rgb) * uL.z, hw = sig(textureLod(uBl, vUv, uL.y).rgb) * uL.z;
  float Pn = 0.0, Pw = 0.0, sN = 0.0, sD = 0.0, tN = 0.0;
#ifdef MBALL
  float Qa = 0.0; // ?mb=3&mball=1: 残像の濃さは 形の明るさ そのもの(いまの場所の光を引かない)。色(年齢・縁)は ?mb=3 と同じく 引いた値で決める
#endif
  vec2 q = vUv + du * (jt / N), dq = du / N, vp = v; // 速さの向きを 1歩ずつ たどる(回る物では 弧に沿って なぞる。まっすぐ動く物では ?mb=2 と同じ まっすぐ)
  for (int k = 0; k < 24; k++) {
    if (float(k) >= N) break;
    float tau = (float(k) + jt) / N;                   // 0 = いま … 1 = いちばん古い
    vec4 Vq = texture(uVel, q);
    vec2 vl = Vq.b > 1e-3 ? Vq.rg / Vq.b : vp;
    float sim = Vq.b > 1e-3 ? smoothstep(0.5, 0.85, dot(vl, vp) / max(dot(vp, vp), 1e-4)) * smoothstep(0.0, 0.5, Vq.b) : 0.0; // 続いて 同じ向きに動いている物の光だけ
    vec2 qs = q;
    if (sim > 0.0) { vp = vl; dq = vec2(vl.x, -vl.y) * uV.y / isz / N; }
    q += dq;
    if (sim <= 0.0) continue;
    float f = sim * (1.0 - uG.y * pow(tau, uF.x)); // 古い光ほど 薄く
    float pn = max(sig(textureLod(uBl, qs, uL.x).rgb) - hn, 0.0) * f;
    float pw = max(sig(textureLod(uBl, qs, uL.y).rgb) - hw, 0.0) * f * uD.x;
#ifdef MBALL
    Qa = max(Qa, max(sig(textureLod(uBl, qs, uL.x).rgb), sig(textureLod(uBl, qs, uL.y).rgb) * uD.x) * f);
#endif
    if (pn > Pn) tN = tau;
    Pn = max(Pn, pn); Pw = max(Pw, pw);
    float e = max(pn, pw) * exp(-uL.w * tau);          // 新しい光ほど 重く(いちばん新しい光の 年齢に寄せる)
    sN += e * tau; sD += e;
  }
#ifdef MBALL
  float A = Qa;
#else
  float A = max(Pn, Pw);
#endif
  if (A <= 1e-4) { o = vec4(0.0); return; }
  float ag0 = sN / max(sD, 1e-5), age = clamp(ag0 / uF.y, 0.0, 1.0);
#ifdef MBALL
  float edge = max(Pn, Pw) > 1e-4 ? clamp(1.0 - Pn / max(Pw, 1e-4), 0.0, 1.0) : 0.0;
#else
  float edge = clamp(1.0 - Pn / max(Pw, 1e-4), 0.0, 1.0);
#endif
  float u = pow(clamp(1.0 - (1.0 - age * uD.z) * (1.0 - edge * uD.y), 0.0, 1.0), uF.z);
#ifdef MBALL
  float a = clamp(max(A - step(0.5, texelFetch(uPol, ivec2(0), 0).g) * uV.x, 0.0) * uG.x, 0.0, 1.0) * (1.0 - smoothstep(uF.w, 1.0, ag0)) * 0.5 * on; // ?mb=3&mball=1: 濃さを 形の明るさ(白地では墨の濃さ)に比例させる(頭打ちの曲線にしない = 明るい所だけが目立たない)。しきいは 黒地 0 / 白地(仕上げの後の画面で決める地)は 地紋の薄い光(3% ほど)だけを除く uV.x
#else
  float a = (1.0 - exp(-max(A - uV.x, 0.0) * uG.x)) * (1.0 - smoothstep(uF.w, 1.0, ag0)) * 0.5 * on; // 尾の先は 年齢で なめらかに 0 へ。面には 1/2 で入れ、重ねる時に 地ごとの強さを掛ける
#endif
  o = vec4(vec3(u, age, uD.w > 0.5 ? tN : edge) * a, a);
}`;
export const MB6B_FS = `#version 300 es
precision highp float;
uniform sampler2D uTr;
uniform sampler2D uPol;
uniform sampler2D uScr; // 仕上げの後の画面(同じ大きさの写し)
uniform vec4 uM;   // x = 場面の入り・出の度合い / z = 粒の強さ / w = 時刻
uniform vec4 uP;   // y = 0 = 黒地の回(明るいほうを取る)・1 = 白地の回(掛け合わせ)/ w = 粒の大きさ(画素)
uniform vec4 uB;   // x = 芯 白青の続く所(色の数 u がこれより小さい所は ほぼ芯。そこから 1 まで なめらかに 水色 → 緑 → 橙 → 赤)/ z・w = 濃さの倍率(黒地・白地)
uniform vec4 uA;   // y = 白地の 墨の濃さの上限(紙の白を残す)/ z = 尾の先の明るさ(黒地。芯 = 1)
in vec2 vUv;
out vec4 o;
float h2(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float lum(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
vec3 ramp5(float u, vec3 c0, vec3 c1, vec3 c2, vec3 c3, vec3 c4){ // 5つの色を 等しい間で 直線につなぐ(段を作らない)
  float x = clamp(u, 0.0, 1.0) * 4.0;
  return x < 1.0 ? mix(c0, c1, x) : x < 2.0 ? mix(c1, c2, x - 1.0) : x < 3.0 ? mix(c2, c3, x - 2.0) : mix(c3, c4, x - 3.0);
}
void main(){
  float neu = uP.y > 0.5 ? 1.0 : 0.0;
  vec4 T = texture(uTr, vUv);
  float sw = step(0.5, texelFetch(uPol, ivec2(0), 0).g); // 画面の地が白いか(画面全体で 1つ)
  if (T.a < 0.5 / 255.0 || abs(sw - uP.y) > 0.5) { o = vec4(vec3(neu), 1.0); return; }
  float S = lum(texelFetch(uScr, ivec2(gl_FragCoord.xy), 0).rgb);
  float m = sw > 0.5 ? smoothstep(0.78, 0.88, S) : 1.0 - smoothstep(0.18, 0.3, S); // 形の画素(黒地で 0.3 以上 / 白地で 0.78 以下)は 何も変えない
  float n = 1.0 + uM.z * (2.0 * h2(floor(gl_FragCoord.xy / uP.w) + floor(uM.w * 24.0) * vec2(17.0, 31.0)) - 1.0);
  float u = clamp((T.r / T.a - uB.x) / (1.0 - uB.x), 0.0, 1.0); // 直線で(両端に 平たい所を作らない)
  float a = clamp(T.a * 2.0 * (sw > 0.5 ? uB.w : uB.z) * m * n * uM.x, 0.0, 1.0);
  if (uA.w > 0.5) { o = uP.y > 0.5 ? vec4(1.0) : vec4(vec3(u, T.g / T.a, T.b / T.a) * step(0.02, T.a), 1.0); return; } // 確かめ用(dbgc = 1): r = 色の数 / g = 年齢 / b = 縁
  if (sw > 0.5) { // 白地: 透ける色の墨。芯 = 藍 → 水色 → 緑 → 橙 → 尾の先・外の縁 = 朱
    vec3 c = ramp5(u, vec3(28.0, 64.0, 156.0) / 255.0, vec3(0.0, 150.0, 196.0) / 255.0, vec3(24.0, 166.0, 96.0) / 255.0, vec3(242.0, 130.0, 40.0) / 255.0, vec3(222.0, 50.0, 40.0) / 255.0);
    o = vec4(mix(vec3(1.0), c, a * uA.y), 1.0);
    return;
  }
  // 黒地: 光の残像(参照 streak_zoom の並び): 芯 白青 → 水色 → 緑 → 橙 → 尾の先・外の縁 = 赤。尾の先ほど 暗い
  vec3 c = ramp5(u, vec3(176.0, 234.0, 255.0) / 255.0, vec3(52.0, 182.0, 214.0) / 255.0, vec3(66.0, 198.0, 112.0) / 255.0, vec3(226.0, 126.0, 66.0) / 255.0, vec3(212.0, 56.0, 48.0) / 255.0);
  o = vec4(c * a * mix(1.0, uA.z, u), 1.0);
}`;

// (試作 ?st=1。2026-12-07)速さの面を、ふつうの描画が書き残した 粒の位置(いまのコマ と 前のコマ)から描く。粒の形の式は 通さない(軽さ)。
// 書き方は MB4 の mbVel と同じ(長い線は 端ごと / 線に沿って滑る分は除く / 揺れだけの粒は 露光の全部 前の位置で 長さを抑える / 手前が 奥を隠す)
export const MBV_VS = `#version 300 es
precision highp float;
precision highp int;
uniform highp sampler2D uC0, uC1, uP0, uP1, uF0; // いま(位置 / 奥行きなど)・前のコマ・露光ぶん前
uniform vec2 uView;
uniform vec4 uMq;  // x = 1 速さ / 2 奥行きだけ, y = 前のコマとの差に掛ける倍率(露光 ÷ コマの間 × 自動の露光), z = -, w = -
uniform vec4 uMq2; // MB4 と同じ: x = 幅, y = 長さの上限, z = 間引く数
uniform vec4 uMq3; // MB4 と同じ
uniform vec4 uMq4; // y = 1 で 揺れの抑え, z = 1 で 線に沿う分を除く, w = 露光の全部 前の位置との差に掛ける倍率
out vec4 vV; out vec4 vR; // v.xy / s, d, L, W
float hsh(uint n){ n = (n << 13U) ^ n; n = n * (n * n * 15731U + 789221U) + 1376312589U; return float(n & 0x7fffffffU) / 2147483647.0; }
const vec2 Q6[6] = vec2[6](vec2(-1.0, -1.0), vec2(1.0, -1.0), vec2(-1.0, 1.0), vec2(-1.0, 1.0), vec2(1.0, -1.0), vec2(1.0, 1.0));
vec4 clip(vec2 q, float z){ return vec4(q.x / uView.x * 2.0 - 1.0, 1.0 - q.y / uView.y * 2.0, z, 1.0); }
void main(){
  int inst = gl_VertexID / 6, c6 = gl_VertexID - inst * 6; vec2 aQ = Q6[c6];
  int ix = inst * 4 + (aQ.x > 0.0 ? 1 : 0) + (aQ.y > 0.0 ? 2 : 0); ivec2 tc = ivec2(ix % 1024, ix / 1024);
  vec4 c0 = texelFetch(uC0, tc, 0), aB = texelFetch(uC1, tc, 0), p0 = texelFetch(uP0, tc, 0), pB = texelFetch(uP1, tc, 0);
  vec2 aH = c0.xy, aS = c0.zw, pH = p0.xy, pS = p0.zw, fH = texelFetch(uF0, tc, 0).xy;
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vV = vec4(0.0); vR = vec4(0.0, 0.0, 1.0, 1.0);
  float sk = uMq2.z > 1.5 ? hsh(uint(inst) * 37U + 11U) * uMq2.z : 0.0;
  if (aB.y < 0.02 || aB.z < 1e-3) return;
  if (uMq.x > 1.5) { if (sk * 0.5 >= 1.0) return; gl_Position = clip(aS, aB.x); return; } // 奥行きだけ: いまの粒の形のまま
  if (sk >= 1.0 || pB.z < 1e-3 || pB.y < 0.02) return; // 間引いた粒 / 前のコマに 見えていなかった粒
  vec2 h = aH;
  bool fOk = uMq4.y > 0.5;
  float r0 = length(aS - h);
  if (r0 > uMq3.z) {
    if (uMq3.w < 0.5) return;
    vec2 en = aS, ve = (en - pS) * uMq.y; float Le = length(ve);
    if (fOk) { float lf = length(h - fH) * uMq4.w * 1.6; if (Le > lf) { ve *= lf / max(Le, 1e-4); Le = lf; } }
    if (uMq4.z > 0.5) { vec2 ax = en - h; float la = length(ax); if (la > 1e-3) { ax /= la; ve -= dot(ve, ax) * ax; Le = length(ve); } }
    if (Le < 0.5 || Le > uMq2.y * uMq3.y) return;
    if (Le > uMq2.y) { ve *= uMq2.y / Le; Le = uMq2.y; }
    vec2 q = aQ.y < 0.0 ? en + ve / Le * uMq2.x : en - ve - ve / Le * uMq2.x;
    vV = vec4(ve, 0.0, 0.0); vR = vec4(0.5, 0.0, 1.0, 1.0);
    gl_Position = clip(q, aB.x);
    return;
  }
  float r = min(r0, uMq3.x);
  vec2 v = (h - pH) * uMq.y; float L = length(v);
  if (fOk) { float lf = length(h - fH) * uMq4.w * 1.6; if (L > lf) { v *= lf / max(L, 1e-4); L = lf; } }
  if (uMq4.z > 0.5 && aB.w > 0.5) { vec2 ax = aS - h; float la = length(ax); if (la > 1e-3) { ax /= la; v -= dot(v, ax) * ax; L = length(v); } }
  if (L < 0.5 || L > uMq2.y * uMq3.y) return;
  if (L > uMq2.y) { v *= uMq2.y / L; L = uMq2.y; }
  float W = uMq2.x + r;
  vec2 fw = v / L, nr = vec2(-fw.y, fw.x);
  float s = mix(-W, L + W, aQ.x * 0.5 + 0.5), d = aQ.y * W;
  vV = vec4(v, 0.0, 0.0); vR = vec4(s, d, L, W);
  gl_Position = clip(h - fw * s + nr * d, aB.x);
}`;
export const MBV_FS = `#version 300 es
precision highp float;
in vec4 vV; in vec4 vR; out vec4 o;
void main(){
  float W = vR.w, L = vR.z, s = vR.x, d = vR.y;
  float a = 1.0 - clamp(abs(d) / W, 0.0, 1.0), b = clamp(min(s + W, L + W - s) / W, 0.0, 1.0);
  float wt = a * a * (3.0 - 2.0 * a) * b * b * (3.0 - 2.0 * b);
  o = vec4(vV.xy * wt, wt, length(vV.xy) * wt);
}`;

// (?sp。2026-12-07)粒ごとの答えを書く回の 画素の色(4枚へ)
export const ST_FS = `#version 300 es
precision highp float;
precision highp int;
flat in vec4 vSt0; flat in vec4 vSt1; flat in vec4 vSt2; flat in uvec4 vSt3;
layout(location = 0) out vec4 o0; layout(location = 1) out vec4 o1; layout(location = 2) out vec4 o2; layout(location = 3) out uvec4 o3;
void main(){ o0 = vSt0; o1 = vSt1; o2 = vSt2; o3 = vSt3; }`;
