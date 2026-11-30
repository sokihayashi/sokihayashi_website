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
import { glslFirst } from './morphGlsl';
import type { Poster, PosterLayer } from './typeKit';
import type { TypeForm } from './typeForm';

const M = 640; // なぞった跡を覚えておく数(輪になっていて、古いものから上書きする)
const SEG = 32; // 作品1つぶんの長さ(跡の数)
const NV = 64; // 帯の幅方向の枚数
const NU = M * 2; // 帯の長さ方向の枚数
const TILES = NU * NV;
const HOLD = 0.5; // 1つの状態のうち、変わらずにいる割合
const RAMP = 64; // つなぎ方 4(描いた先から)で、前の表現から次の表現へ変わっていく継ぎ目の長さ(跡の数)
const SPREAD = 1.5; // 変わり目が、帯の後ろへ伝わるのにかかる長さ
const STATE_LEN = 0.62; // 1つの状態ぶんの、描く長さ(帯の長さに対する割合)
const ACOLS = 6;
const AROWS = 5;
const CELL = 400;
const NAMES = ['Band', 'Solid', 'Particle', 'Work'];

const VS = `#version 300 es
precision highp float;
precision highp int;
layout(location=0) in vec2 aQ;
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
uniform vec4 uTubeF;         // 管(2026-11-30): 指の位置で 縄の よりが変わる。巻きの位相の ずれ(rad)/ 巻きの半径の倍率(ゆるむ・締まる)/ 1 = 以前の反応(?tube=old。指の跡で粒が押される)/ -
uniform float uGalOld;       // 1 = 銀河を、2026-11-30 の作り直しの前の見え方(粒の もや)で(既定。?gal=old も同じ)/ 0 = 線だけの版(?gal=line)
uniform vec4 uGalV;          // 銀河(線の版): 画面の中での傾き rad / 大きさ px / 横のずれ px / 縦のずれ px
uniform vec4 uCut4O;         // 4次元の輪(切り口): 画面の中の ずれ(px。x, y)/ - / -
uniform vec4 uLn2;           // 機材(線の磨き): 面の点の半径(いま, 次。立体の単位)/ 奥行きの縮尺 / しわの線の太さの倍率
uniform float uJoinOld;      // 確認用(?join=old): 毛 → 植物のつなぎを、2026-11-30 の作り直しの前(粒が まっすぐ飛ぶ)に戻す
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
  else e = dPath(floor(h3 * (dCnt() - 1.0)));                   // 描いた線にも結ぶ
  float g = dsm(1.6 + h * 0.9, 2.3 + h * 0.9, t);             // 1本ずつ、輪郭から伸びて結ぶ
  vec2 m = mix(a, e, g);
  return dSeg(dCam(vec3(a.x - c.x, 5.0, a.y - c.y), 0.0), dCam(vec3(m.x - c.x, 5.0, m.y - c.y), 0.0), 0.16, D_INK, 1.0);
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
  vec2 m = mix(a, e, g);
  return dSeg(dCam(vec3(a.x - c.x, 5.0, a.y - c.y), 0.0), dCam(vec3(m.x - c.x, 5.0, m.y - c.y), 0.0), 0.17, D_INK, 1.0);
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
  float cur = max(len * gr * shH * (1.0 + 0.15 * tr), 2.4); // 生える前は、線の上の白い種(砂の線が そのまま残る)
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
  else if (t > WH_T0) {
    // つむじ: 毛の根に いちばん近い株の根へ(毛1本の節は、同じ株へ。途中で ちぎれない)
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
  float w = mix(0.8, (0.42 + 0.09 * cls) * (1.0 - 0.6 * u0), sprout) * whW;
  return dSeg(dCam(Pa, kt), dCam(Pb, kt), w, col, 1.0);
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
  float gs = dsm(27.3 + hk * 0.9, 30.6 + hk * 0.9, t); // 早回しで伸びる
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
          col *= 1.0 - smoothstep(2.6, 4.2, tf);
          sz *= mix(1.0, 0.6, smoothstep(0.0, 3.0, tf));
          vec3 vel = dir * (70.0 + 50.0 * e3) + vec3(110.0 + 70.0 * e3, 150.0 + 90.0 * e2, (e1 - 0.5) * 120.0) * (0.5 + 0.5 * tf); // 飛ぶ向き
          flyV = vel * 0.045 * smoothstep(0.0, 0.3, tf); // 点の雲に見えないよう、飛ぶ綿毛は流れの向きの短い画にする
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
  float cyc = S * mL + hz, k = floor(cyc), a = fract(cyc), Sb = (k - hz) / mL;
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
  if (mor > 0.0) {
    vec3 b0 = vec3(E1.z, E1.w, E2.x), b1 = vec3(E2.y, E2.z, E2.w), ma = (e0 + e1) * 0.5, mb = (b0 + b1) * 0.5;
    float hA = clamp((ma.y - base) / sp, 0.0, 1.0), prA; vec3 sA = dObjS3(dObjT(ma, hA, lnTh(hA, th4), prA), prA, sc);
    float hB = clamp((mb.y - uObjM2.z) / spB, 0.0, 1.0), prB; vec3 sB = dObjS3(dObjT(mb, hB, lnTh(hB, th4), prB), prB, uObjM3.y);
    float tA = lnWave(sA.xy) + 0.05 * hs;
    float mA = clamp((mor - tA) / 0.15, 0.0, 1.0);                                              // いまの線は、波が来るまで そのまま。波が通ると たぐられて消える
    float mB = clamp((mor - max(tA + 0.15, lnWave(sB.xy) + 0.15 + 0.05 * hs)) / 0.12, 0.0, 1.0); // 次の線は、波が通った後に引かれる(いまの線を離れてから)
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
  float fr = t < 42.5 ? fr1 : (t < 99.5 ? -1.0 : fr2);
  // 2026-11-29 本人「急に四角で、帯と繋がりよくないかも」: 升目が、ある瞬間に画面いっぱいに現れていた(砂嵐の白黒がいきなり全面に出る)。
  // 升目は黒い地のまま先に敷いておき、印画紙が現像されるように、画面全体が一様に 黒 → 砂嵐 → 紙 へ明るくなる
  float dvp = first > 0.5 && t < 42.5 ? smoothstep(0.3, 1.05, t) : t >= 99.5 ? smoothstep(99.55, 100.3, t) : 1.0;
  if (first > 0.5 && t < 42.5) fr = max(fr, 0.0);
  if (t >= 99.5) fr = max(fr, 0.0);
  float vis = step(0.0, fr);
  float cl = hsh(uint(qi) * 131U + 7U) * 0.45 + 0.35 * (0.5 + 0.5 * sin(cc.x * 0.013 + cc.y * 0.009 + 1.3) * sin(cc.y * 0.017 - cc.x * 0.006));
  float settle = smoothstep(0.0, 1.0, fr * 1.6 - 0.5); // 2026-11-28: 雲の形の しきい値(3段の島)は浮いて見えたので、線からの距離だけで一様に落ち着く。以前: fr * 1.6 - cl * 1.6
  vec3 paper = D_PAPER; // 砂嵐は、升目ごとの白黒ではなく、画素ごとの細かい粒(FS)。升目は、落ち着くまでの度合いだけを持つ(2026-11-28: 粗いモザイクに見えた)
  float kc = t < 42.5 ? dsm(17.5, 20.0, t) : 0.0;
  float y = t < 42.5 ? -fall * uView.y * 1.5 - 3.0 * first : 0.0; // 最初の周は 3px 奥へ(まだ黒い紙の升目が、帯の写真や線の前に出ないように)
  // 焼けた印画紙の黒: わずかな むら
  float ex = dExpo(cc, t);
  float bru = 0.5 + 0.5 * sin((cc.x * 0.8 + cc.y * 0.35) * 0.02 + sin(cc.y * 0.013 + cc.x * 0.004) * 2.2);
  vec3 cy = D_EXPO * (0.9 + 0.2 * bru + 0.06 * (cl - 0.5));
  vec2 sfl = dFloorAt(uSun.xy, kc); vec2 dsf = cc - sfl;
  cy += vec3(0.1, 0.098, 0.095) * uSun.z * exp(-dot(dsf, dsf) / (2.0 * 150.0 * 150.0)); // 指(太陽)の下の、光だまり
  vec3 Pc = dCam(vec3(cc.x, y, cc.y), kc);
  vec3 Pv = dCam(vec3(cv.x, y, cv.y), kc);
  float gone = t < (uCarOld < 0.5 && uObjOn > 0.5 ? 43.0 : 42.5) ? dsm(35.75, 36.0, t) : 0.0; // 機材の場面(36秒〜)では床を消す。暗い中で、正方形の紙の縁が四角い光に見えた(本人 2026-11-28)
  vis *= 1.0 - step(0.999, gone);
  O o = base();
  o.centre = Pc; o.corner = Pc + (Pv - Pc) * vis;
  o.col = mix(paper, cy, ex) * (1.0 - fall * step(t, 42.5)) * (1.0 - gone) * dvp;
  o.col *= mix(1.0, smoothstep(-520.0, -60.0, Pc.z), kc); // 奥の紙は闇に溶ける(縁を見せない)
  o.tex = 0.0; o.gate = 1.0; o.round = 0.0; o.shape = vec2(1.0);
  o.trans = -1.0 - (1.0 - settle) * (1.0 - ex) * vis * dvp; // 負 = 砂嵐の印(紙の質感 pw は、この場面では使わない)。現像の度合い dvp で、砂嵐も黒から立ち上がる
  return o;
}
O sDev(){
  float t = uDev.x;
  // 34.5〜42.5秒に、機材の立体の場面を差し込んだ。その先は、差し込む前の時刻(tt = t − 8)で動く。
  float tt = t < 42.5 ? t : t - 8.0;
  float first = 1.0 - step(0.5, uDev.y);
  int NG = ${NU} * NVi - 4096;
  dvCamP = dCamPath(t);
  // 2026-11-29: 縦長の画面では、指を追う回り込み(±0.5 rad)で 奥と手前の株が画面の幅ほども動き、頭が見出しにかかった。植物の間だけ 4割に弱める
  if (uView.y > uView.x * 1.3 && uFlat < 0.5) {
    dvTiltK = 1.0 - 0.6 * dsm(26.0, 28.5, t) * (1.0 - dsm(34.4, 36.4, t));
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
  else if (t < 30.5 && uJoinOld < 0.5) { // 2026-11-30: 毛は つむじに巻き込まれて渦の中心へ消え、粒は自分の株の根から出る(dGrass の終わりの説明)
    A = dGrass(t, kt); float ws = dvWhS, te = dvWhTe; B = dPlant(t, kt);
    if (ws > 0.999) A = dDot(dCam(dvPlantR, kt), vec2(0.0), 1.0, B.col);
    b = dsm(te, te + 0.45, t); push = 0.0; wk = 0.8;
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
    if (gr < dvTu) { A.hs = vec2(0.0); B.hs = vec2(0.0); }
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
    o.col = mix(o.col, ar.col, ha);
    o.shape = mix(o.shape, dShape(ar), ha);
    o.round = mix(o.round, ar.rnd, ha);
  }
  vec2 wd = wk > 0.0 ? dWake(dScr(o.centre), wr) * wk : vec2(0.0);
  o.corner.xy += wd; o.centre.xy += wd;
  return dPush(o, push);
#endif
}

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

void main(){
  gI = gl_InstanceID;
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
  O A = stateOf(idA);
  O B = A;
  if (w > 0.0) B = stateOf(idB);
  if (w >= 1.0) A = B;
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
}`;

const FS = `#version 300 es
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
void main(){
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
const FLOOR_FS = `#version 300 es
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
const FADE_VS = `#version 300 es
layout(location=0) in vec2 aQ;
out vec2 vUv;
void main(){ vUv = aQ * 0.5 + 0.5; gl_Position = vec4(aQ, 0.0, 1.0); }`;
const FADE_FS = `#version 300 es
precision highp float;
uniform sampler2D uPrev;
uniform float uKeep;
in vec2 vUv;
out vec4 o;
void main(){ o = vec4(max(texture(uPrev, vUv).rgb * uKeep - 0.006, 0.0), 1.0); }`;

// 画面全体の質感。アナログ(1)では紙の粒子・周辺の落ち・わずかな暖かさ、デジタル(0)では走査線と色の割れ。
const POST_FS = `#version 300 es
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
uniform float uCine; // 48: 映画の見え方(本人の言葉: グレインの入ったモーショングラフィック的なシネマ表現、A24 の π のような)。最初の1カットの写真の色は残す
uniform vec4 uCar;   // 機材(作り直し): 効かせるか / 升1つの実画素(整数)/ 現れ具合 0..1 / -
uniform vec4 uCarL;  // 機材(作り直し): 灯り(x, y。実画素・下が原点 / 背景に届く半径(実画素)/ 背景の明るさ)
uniform vec4 uCarW;  // 機材(作り直し): 入れ替えの帯(起点 x, y。実画素・下が原点 / 帯の半分の幅(実画素)/ 出すか)
uniform float uKPat; // クライン(模様の版): 光のにじみを止める度合い(白と黒の硬い境を ぼかさない)
uniform float uLPn;  // LP: 送っている間は、版や反転をかけず、そのままの絵へ寄せる(枠線を、下の HTML の線と同じ色で見せる)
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
  c *= mix(1.0, 1.0 - 0.45 * dot(q, q) * 2.0, an);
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
    Yc *= 1.0 + (hu(ivec2(7, 3), fq) - 0.5) * 0.07; // コマごとの明滅
    vec3 m = vec3(clamp(Yc, 0.0, 1.0)) + ch * 0.3 * smoothstep(0.15, 0.6, Y); // 色は、光のふちにだけ少し残す
    int trP = 0;
    { float rule, alt; int tr = gfxPick(cq, uRes / max(uDpr, 1.0), clamp(Yc, 0.0, 1.0), rule, alt); trP = tr; if (tr > 0) m = gfxT(tr, m, clamp(Yc, 0.0, 1.0), cq, uDark, alt); m = mix(m, vec3(dot(m, vec3(0.3333)) > 0.5 ? 0.03 : 0.94), clamp(rule, 0.0, 1.0)); }
    if (uCar.x > 0.5) { float cvv = carV(gl_FragCoord.xy, trP == 1 ? 1.0 : 0.0); m = mix(vec3(0.03), vec3(0.94, 0.935, 0.92), cvv); } // 機材(作り直し): 升の模様の2値。刷りの反転(白い紙)では白黒を入れ替える
    vec2 qv = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
    m *= 1.0 - (1.0 - uCar.x) * (1.0 - 0.6 * uKPat) * (trP == 1 ? 0.14 : 0.32) * smoothstep(0.22, 0.9, length(qv * vec2(1.2, 0.92) + vec2(0.0, 0.03))); // 周辺の落ちは控えめに(参照は平らな刷り。紙が灰色に濁って見えた) // 反転の版(白い紙)では、周辺の落ちを弱く(白い紙が、灰色に濁って見えた)
    // 粒: 16mm の反転フィルム。粗く、白にもはっきり出る。黒にも少し
    // (本人「グレインが粗い」: 粒の大きさを約半分に、強さを約6割に。細かい方は画面の画素の大きさ)
    float gq = grain(cq / 1.15, fq + 900) * 0.7 + grain(gl_FragCoord.xy / 1.3, fq + 1700) * 0.35;
    float lm = dot(m, vec3(0.3333));
    m += gq * (0.011 + 0.074 * smoothstep(0.02, 0.35, lm) * (1.0 - 0.4 * smoothstep(0.85, 1.0, lm))) * (1.0 - 0.45 * uCar.x);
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
const MAXR_FS = `#version 300 es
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
const MAXD_FS = `#version 300 es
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
const KP_FS = `#version 300 es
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
const TYPE_FS = `#version 300 es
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
const TYPE3_FS = `#version 300 es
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
const TYPEP_FS = `#version 300 es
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

export function mountMorph(root: HTMLElement) {
  const PERF = new URLSearchParams(location.search).get('perf') === '1'; // 計測(?perf=1 の時だけ、隅に数字を出す)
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
  const TYPE_FORM = root.dataset.set === '3d' && new URLSearchParams(location.search).get('type') === 'mix' && (gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS) as number) >= 16;
  const VS_FULL = TYPE_FORM ? VS.replace('precision highp int;\n', 'precision highp int;\n#define TY_FORM 1\n') : VS;
  // 軽量化(2026-11-30): 頂点シェーダーを 2本に分ける仕組み(展開の流れ = /lab/morph-3d/ だけ)。**既定では使わない(前のとおり 1本)。?vs=split の時だけ**。
  // 既定にしていない理由: (1) 最初の場面用で描いている間、検証環境で 35画素ほどが 1/255 だけ違った(式は同じだが、コンパイラーの丸めが 1本の時と そろわない)。
  // (2) 実機で 最初の絵が どれだけ早くなるか、入れ替えの時に どれだけ止まるかを、まだ測っていない。実機で ?perf=1 と ?perf=1&vs=split の 3行目(longest)を比べてから決める。
  // 全部入りの頂点シェーダーは とても大きく、最初の絵を出す前の準備に時間がかかる。最初の数秒に要るのは 帯(0)と 展開のはじめ(線。1.2秒まで)だけなので、
  // その分だけの小さい版(glslFirst が、全部入りから 要る関数だけを抜き出す。式は同じ)で まず絵を出し、全部入りは 絵が出た後に 裏で準備して、できたら入れ替える(vsStep)。
  // 全部入りが要る時(展開の 1.15秒から先、作品をひらく時)に まだなら、そこで できあがりを待つ(絵は同じ。待つ場所が 最初の絵の前から後へ移るだけ)。
  const vsQs = new URLSearchParams(location.search);
  const VS_SPLIT = root.dataset.set === '3d' && !(parseInt(vsQs.get('only') ?? '', 10) >= 0) && vsQs.get('flow') !== 'parts' && (vsQs.get('vs') === 'split' || vsQs.get('vs') === 'hold');
  const progFirst = VS_SPLIT ? build(glslFirst(VS_FULL, TYPE_FORM ? ['VS_FIRST', 'TY_FORM'] : ['VS_FIRST']), FS) : null;
  const prog0 = progFirst ?? build(VS_FULL, FS);
  const fade = build(FADE_VS, FADE_FS);
  const floor = build(FADE_VS, FLOOR_FS);
  const post = build(FADE_VS, POST_FS)!;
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
    if (!progFirst) return gl.getUniformLocation(prog, n);
    let h = uhBy.get(n);
    if (!h) { h = { uh: true, n, l: gl.getUniformLocation(prog, n), k: 0, x: 0, y: 0, z: 0, w: 0, a: null, g: '', r: [] }; uhBy.set(n, h); uhAll.push(h); }
    return h as unknown as WebGLUniformLocation;
  };
  const uhOf = (l: WebGLUniformLocation | null) => (l && (l as unknown as UH).uh ? (l as unknown as UH) : null);
  const o1f = gl.uniform1f.bind(gl), o2f = gl.uniform2f.bind(gl), o3f = gl.uniform3f.bind(gl), o4f = gl.uniform4f.bind(gl), o1i = gl.uniform1i.bind(gl), o1fv = gl.uniform1fv.bind(gl), o4fv = gl.uniform4fv.bind(gl);
  const glAny = gl as unknown as Record<string, (...a: unknown[]) => void>;
  const uhRest: Record<string, (...a: unknown[]) => void> = {};
  if (progFirst) {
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
    if (!vsNext) {
      if (!need && vsDrawn < 2) return; // 最初の絵を 2コマ描いてから、全部入りを作りはじめる
      const p = gl.createProgram()!;
      for (const [type, src] of [[gl.VERTEX_SHADER, VS_FULL], [gl.FRAGMENT_SHADER, FS]] as const) { const sh = gl.createShader(type)!; gl.shaderSource(sh, src); gl.compileShader(sh); gl.attachShader(p, sh); vsNextSh.push(sh); }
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
    prog = vsNext;
    gl.useProgram(prog);
    for (const h of uhAll) { h.l = gl.getUniformLocation(prog, h.n); uhPlay(h); }
  };
  const u = {
    view: U('uView'), dp: U('uDp'), w: U('uW'), time: U('uTime'), phase: U('uPhase'), k: U('uK'), twK: U('uTwK'), zK: U('uZK'),
    pass: U('uPass'), asp: U('uAsp'), pitch: U('uPitch'), cols: U('uCols'), cells: U('uCells'), step: U('uStep'),
    focus: U('uFocus'), focusAsp: U('uFocusAsp'), from: U('uFrom'), to: U('uTo'), openW: U('uOpenW'), sharp: U('uSharp'), twLim: U('uTwLim'), map: U('uMap'), fold: U('uFold'), pen: U('uPen'), light: U('uLight'), cam: U('uCam'), tilt: U('uTilt'), part: U('uPart'), partT: U('uPartT'), dev: U('uDev'), chl: U('uChl'), chl2: U('uChl2'), rot4: U('uRot4'), bun: U('uBun'), penV: U('uPenV'), tr: U('uTr'), trA: U('uTrA'), fing: U('uFing'), km: U('uKm'), kf: U('uKf'), kl: U('uKl'), objOn: U('uObjOn'), sun: U('uSun'), print: U('uPrint'), slc: U('uSlc'), chlR: U('uChlR'), grassOld: U('uGrassOld'), joinOld: U('uJoinOld'), shk: U('uShk'), chlFx: U('uChlFx'), objM: U('uObjM'), objM2: U('uObjM2'), objM3: U('uObjM3'), carOld: U('uCarOld'), carL: U('uCarL'), carV: U('uCarV'), carW: U('uCarW'), carS: U('uCarS'), carE: U('uCarE'), ring4: U('uRing4'), lab4: U('uLab4'), hint: U('uHint'), kOld: U('uKOld'), flat: U('uFlat'), sty: U('uSty'), sw: U('uSw'), nw: U('uNew'), old: U('uOld'), ret: U('uRet'),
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
  type Subj = { p: Float32Array; n: Float32Array; order: Uint32Array; area: number; hx: number; hz: number; lo: number; hi: number; idx: number; e?: Float32Array; e2?: Float32Array; ea?: Float32Array; rk?: Float32Array }; // e2・ea・rk: 線の磨き(なめらかにした稜線 / 稜線の序列 / 面の点の半径の割合)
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
  const OBJ_NAMES = ['red', 'camera01', 'mbp', 'television02', 'vr50', 'vintagevideocamera', 'a7m4', 'classiclaptop', 'genelec', 'filmstripprojector8mm', 'panton', 'plasticmonoblocchair01', 'eames'];
  const objBase = `${root.dataset.base ?? ''}/lab/obj/`, OBJ_NPT = 40000, OBJ_K = 1.25 / 32000;
  // 4万点の標本(位置と向き、Int16)から、立体の情報を組む
  const mkSubj = (d: Int16Array, area: number, idx: number): Subj => {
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
  const sortEdges = (sb: Subj, ef: Float32Array, perm?: Uint32Array) => { // perm: 並べ直した後の i 番目が、元の何番目か(線の磨きが、序列を同じ順に並べるため)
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
  const refineSubj = (sb: Subj, ei: Int16Array) => {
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
  const getEdges = (sb: Subj, name: string) => fetch(`${objBase}${name}.edges.bin`).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null).then((eb) => {
    if (eb && eb.byteLength === OBJ_NPT * 12) { const ei = new Int16Array(eb), ef = new Float32Array(ei.length); for (let i = 0; i < ei.length; i++) ef[i] = ei[i] * OBJ_K; sb.e = sortEdges(sb, ef); if (CAR_LN) refineSubj(sb, ei); }
    return sb;
  });
  // 展開の流れ(morph-3d)では、立体を1周に1つしか使わない。最初は何も読まず、最初の絵が出てから1つ目だけを読み、
  // 見せたら次の周の1つを読む(読み込みが 約19MB → 最初は 約1MB。立体1つ = 標本 0.48MB + 稜線 0.48MB)。
  // 標本だけのファイル(.s.bin: 面積 Float32、点の数 Uint32、標本 Int16×6×4万)は、元の .bin から作った(網目は面積を出すためだけだった)。
  const qsObj = new URLSearchParams(location.search);
  const devLazy = three && !(parseInt(qsObj.get('only') ?? '', 10) >= 0) && qsObj.get('flow') !== 'parts'; // = devOn(後で決まる)と同じ条件
  const objAsked = new Set<number>();
  const devObjLoad = (idx: number) => {
    if (!devLazy || objAsked.has(idx) || dead) return;
    objAsked.add(idx);
    const name = OBJ_NAMES[idx];
    fetch(`${objBase}${name}.s.bin`).then((r) => r.arrayBuffer()).then((b) => {
      if (dead) return;
      const area = new Float32Array(b, 0, 1)[0];
      return getEdges(mkSubj(new Int16Array(b, 8, OBJ_NPT * 6), area, idx), name).then((sb) => {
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
    return getEdges(mkSubj(new Int16Array(b, off, OBJ_NPT * 6), area, idx), name).then((sb) => {
    if (dead) return;
    subs.push(sb);
    subs.sort((x, y) => x.idx - y.idx); // 届いた順ではなく、上の並び順で回す
    if (!objReady) { applySubject(sb); objReady = true; } else if (subs.length > 1) applySubject(subs[objI], subs[(objI + 1) % subs.length]);
    });
  }).catch(() => {})); // 届かなかった立体は、使わないだけ
  if (devLazy) setTimeout(() => devObjLoad(6), 1500); // 最初の絵が出てから、1つ目(カメラ α7 IV)を読む
  if (devLazy) { setTimeout(() => devObjLoad(0), 9000); setTimeout(() => devObjLoad(1), 16000); } // 機材の場面で次々に移すため、2つ目・3つ目も(ずらして)読む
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
  function targets(w: number, h: number, samples: number) {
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
  const qQ = new URLSearchParams(location.search).get('q') ?? '', Q_AUTO = qQ === 'auto';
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
  const DEV_SPEED: [number, number, number][] = new URLSearchParams(location.search).get('long') === '1' ? [] : [[11.5, 17.0, 1.25], [21.5, 26.5, GRASS_OLD ? 2.5 : 1.8], [36.6, 39.4, 0.25], [39.8, 42.0, 2.0], [63.5, 71.5, 2.0], [87.5, 98.5, 2.5]];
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
  const kpProg = three && KLEIN_Q === 'tile' ? build(FADE_VS, KP_FS) : null;
  const KLEIN_PAT = !!kpProg;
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
  const DEV_OBJ_ORDER = [6, 0, 1, 3, 4, 5, 7, 8, 9, 10, 11, 12]; // α7 IV から、並びの順に。MacBook(2)は外した(本人 2026-11-28「3Dオブジェクトの PC よくわからないかもね」)
  // 機材の場面(34.5〜39.6秒): 届いている立体を、並びの順に次々と移す(A の稜線 → B の稜線)。
  // なぞる = 回す(惰性) / タップ = 次へ / 長押し = 分解図。触っている間は、展開の時計を止める(遊べるように)
  let carA: Subj | null = null, carB: Subj | null = null, carM = 0, carMorph = false, carLast = 0, carSwapAt = -9, carQ = 0;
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
  const carSet = (a: Subj) => { carA = a; carB = carNext(a); applySubject(carA, carB); carM = 0; carMorph = false; carLast = now; carSwapAt = now - 9; objYaw = 0.55; objYawV = 0; objPit = 0; };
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
    if (devOn && e?.type === 'pointerup' && strayed < 8 && now - downT < 0.35) { const dl = devLoop(devT)[0]; if (dl >= 34.5 && dl < 39.6) carGo(ptX, ptY); if (dl >= 43.0 && dl < 54.0) cutBT += Math.PI / 2; if (!GASK_OLD && !GASK_PREV && dl >= 72 && dl < 83.6) gkTapS = [ptX, ptY, gkD, now]; if (KLEIN_PAT && dl >= 84 && dl < 99.5) { kpTapX = ptX / Math.max(1, vw); kpTapY = ptY / Math.max(1, vh); kpFlip = 1 - kpFlip; } } // 4次元の輪: タップで、切る向きが 90度 跳ぶ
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
    let prev = 0, shown = 0, n = 0, first = '', stall = 0, stallAt = 0;
    return {
      el,
      frame(t: number, jsMs: number) {
        n++;
        if (n === 1) first = `mount ${perfT0.toFixed(0)}ms / build ${(perfT1 - perfT0).toFixed(0)} / 1st frame ${(performance.now() - perfT1).toFixed(0)}`;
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
      },
    };
  })() : null;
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
    if (devOn && (sFrom === 48 || (sTo === 48 && phase - Math.floor(phase) > HOLD)) && !frozen && !devHold && !panelOpen && !openOn) devT += dt * devSpeed(devLoop(devT)[0]) * (drawing && devLoop(devT)[0] >= 35.5 && devLoop(devT)[0] < 39.3 ? 0 : 1);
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
      vsStep((vf !== 0 && vf !== 48) || (vt !== 0 && vt !== 48) || ((vf === 48 || vt === 48) && devLoop(devT)[0] >= 1.15) || vsQs.get('vs') === 'full');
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
        else if (now - chlAt > 3.4 && chlX >= 1) {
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
      // 機材の立体: 周ごとに替える(最初はカメラ α7 IV)。組み上がる少し前に入れ替える
      if (devOn && objReady && lastDevT < 33 && dtl >= 33 && subs.length) {
        // 決まった順(α7 IV から)に1つずつ。次の立体がまだ届いていなければ、いまの立体のまま(届いた周から替わる)
        const want = DEV_OBJ_ORDER[devObjN % DEV_OBJ_ORDER.length], sb = subs.find((x) => x.idx === want);
        if (sb) { carSet(sb); devObjN++; } else if (subs.length) carSet(subs.find((x) => x.idx === carA?.idx) ?? subs[0]);
        for (let i = 0; i < 3; i++) devObjLoad(DEV_OBJ_ORDER[(devObjN + i) % DEV_OBJ_ORDER.length]); // この周で移す分と、次の周の分を、いまのうちに読む
      }
      gl!.uniform1f(u.objOn, devOn && objReady ? 1 : 0);
      gl!.uniform1f(u.ring4, RING4 ? 1 : 0);
      gl!.uniform1f(u.kOld, KLEIN_OLD ? 1 : KLEIN_PAT ? 2 : 0);
      { // 管: 指・マウスの横の位置 = よりの位相(左右の端で ±半回り)、縦の位置 = よりの ゆるさ(上で ゆるみ、下で締まる)。離すと もとの縄へ戻る
        const on = !TUBE_OLD && devOn && dtl >= 54 && dtl < 61.6 ? fingOn : 0, kt = 1 - Math.exp(-dt / 0.18);
        tbTw += ((fingX / Math.max(1, vw) - 0.5) * 2 * Math.PI * on - tbTw) * kt; tbLo += ((0.5 - fingY / Math.max(1, vh)) * 0.95 * on - tbLo) * kt;
        gl!.uniform4f(uTubeFL, tbTw, Math.exp(tbLo), TUBE_OLD ? 1 : 0, 0);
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
            carM = 0; carMorph = false; carSwapAt = now; carLast = now;
            devObjN = DEV_OBJ_ORDER.indexOf(carA.idx) + 1; // 次の周は、続きの機材から
            if (carQ) { carQ = 0; carGo(); }
          }
        } else if (!drawing && dtl >= 36.4 && dtl < 39.0 && now - objDrawT > 2.6 && now - carLast > 1.6) carGo();
        if (lastDevT < 36.0 && dtl >= 36.0) { objDrawT = now; carLast = now; } // 切った瞬間から、稜線を引きはじめる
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
      if (devOn && dtl > lastDevT) for (const cT of DEV_CUTS) if (lastDevT < cT && dtl >= cT) { inv = 2; boost = 1.5; } // π のような、焼き切れる白のカット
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
        darkV = devOn && dtl >= 19.0 && dtl < 99.5 ? 1 : 0;
        glareV += ((devOn && dtl >= 19.5 && dtl < 99.0 && !(dtl >= 54.5 && dtl < 61.5) && !(dtl >= 71.0 && dtl < 84.5) && !(KLEIN_PAT && dtl >= 84.0) ? 1 : 0) - glareV) * (1 - Math.exp(-dt / 0.6)); // 管の間は、きらめきを止める(白い面がすべて光ってしまう)
      }
      lastDevT = dtl;
    }
    gl!.uniform3f(u.light, lightX, lightY, W * 2.6);
    gl!.uniform2f(u.cam, (lightX - vw / 2) * 0.2, (lightY - vh / 2) * 0.2);
    gl!.uniform2f(u.tilt, Math.max(-1, Math.min(1, ((lightX - vw / 2) / vw) * 2.2)), Math.max(-1, Math.min(1, ((lightY - vh / 2) / vh) * 2.2)));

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
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, drawFbo);
    gl!.viewport(0, 0, cv.width, cv.height);
    gl!.disable(gl!.DEPTH_TEST);
    gl!.disable(gl!.BLEND);
    const lpN = lpSec && lpP > 0 ? Math.min(1, lpP / 0.08) : 0; // 送り始めたら、版・反転・残像を外して、そのままの絵へ(混ぜると灰色の濁りになるので、ほぼ一瞬で切り替える)
    const keep = trail * Math.pow(0.9, dt * 60) * (1 - lpN);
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
    if (kpOn && kpProg && kpU) {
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
    if (K > 0) {
      gl!.enable(gl!.DEPTH_TEST);
      gl!.enable(gl!.BLEND);
      gl!.drawArraysInstanced(gl!.TRIANGLE_STRIP, 0, 4, TILES);
      if (vsFirstOn) vsDrawn++;
      if (IMG_LATER && !imgLaterOn && ++imgDrawn >= 2 && (imgFirstLeft <= 0 || imgDrawn > 240)) imgLaterGo(); // 軽量化: 後回しにした画像を、ここから取りに行く(はじめの 10枚が届かなくても、240コマ後には始める)
    }
    // 3) 残像用に取っておき、画面へ写す
    gl!.bindFramebuffer(gl!.READ_FRAMEBUFFER, drawFbo);
    gl!.bindFramebuffer(gl!.DRAW_FRAMEBUFFER, keepFbo);
    gl!.blitFramebuffer(0, 0, cv.width, cv.height, 0, 0, cv.width, cv.height, gl!.COLOR_BUFFER_BIT, gl!.NEAREST);
    // 4) 画面へ: アナログの表現では紙と粒子の質感、デジタルの表現では走査線と色の割れ。
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, null);
    gl!.viewport(0, 0, cv.width, cv.height);
    gl!.disable(gl!.DEPTH_TEST);
    gl!.disable(gl!.BLEND);
    gl!.useProgram(post);
    gl!.activeTexture(gl!.TEXTURE2);
    gl!.bindTexture(gl!.TEXTURE_2D, keepTex);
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
    gl!.uniform1f(pu.inv, inv > 0 && lpN <= 0 ? 1 : 0);
    gl!.uniform1f(pu.lpn, lpN * lpN * (3 - 2 * lpN));
    if (inv > 0) inv--;
    gl!.uniform1f(pu.boost, boost * (1 - lpN));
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
    if (shotFn) {
      const f = shotFn;
      shotFn = null;
      f(cv);
    }
  }
  let shotFn: ((c: HTMLCanvasElement) => void) | null = null;
  (window as unknown as Record<string, unknown>).__morphShot = (fn: (c: HTMLCanvasElement) => void) => {
    shotFn = fn;
  };
  size(true);
  lpLayout();
  raf = requestAnimationFrame(tickR);

  (window as unknown as Record<string, unknown>).__morph = {
    sfx, // 確認用: 音(?sfxrec で録れる)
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
