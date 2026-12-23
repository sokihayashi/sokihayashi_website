// @ts-nocheck
// 端子の百合 → 綿毛の球(/lab/seedhead/ の中身)。ページ単体でも、ヒーローの中でも使えるように 部品にしたもの(2026-12-23)。
// opt.gl を渡すと、その GL の上で 自分の面(色 + 奥行き)に描き、texture() で絵を返す(呼ぶ側が frame() を毎コマ呼ぶ)。渡さなければ canvas に じかに描いて 自分で回る。
// 試作(2026-12-22): 端子の綿毛。フォーンジャックが並んだ球に、端子が放射状に刺さった綿毛の球。
// 端子は ジャックの軸に沿ってまっすぐ抜け(先端が接点を越える所で一度引っかかる)、ほどけた撚り線の房を上にして 風に流れる。あとに 空のジャックの球が残る。
// 形と動きは Blender の試作(lily_gear_v8_seedhead.blend の build_seedhead.py)の式と寸法を そのまま移したもの。
// 描き方: 黒い面を先に描いて奥行きを書き、その上に線。線は 1本ずつの小さな四角(インスタンス)。端子ごとの位置と向きは 毎コマ JS で数えて、小さな表(114×2)で渡す。
// 指は力: 触れた所が押される。茎がしなって花ごと揺れ、花びらはたわんで戻り(強く払うと ちぎれる)、端子はなびいて戻る(強く払うと抜ける)。時間は指と関係なく進む。(下の1行は前の版の説明)
  // 指が進める(旧): 花びらは なぞった1枚が落ち、空いたジャックや輪の端子に触れると その1本が挿さりに行き、挿さった端子に触れると房が開き、開いた房に触れると抜けて飛ぶ。触れない間は 同じことが ゆっくり自動で進む(触れている間は 自動は 0.3倍)。
  // 百合から: 花の芯が ジャックの球(頂上の6本が雄しべ)。花びらが落ち、下の輪(端子が数珠つなぎになったケーブル)が巻き取られて、1本ずつ 渦の順にジャックへ挿さる。尾がほつれて房になり、綿毛の球になる。
// 指: 触れた所の端子が その場で抜ける。なぞった向きが 風向きになる。触らなければ、数本が先に抜け、そのあと風上から順に抜ける。 ?perf=1 で 隅に数字。
export function mountSeedhead(cv, hud, opt = {}) {
  const T0 = performance.now();
  const EXT = !!opt.gl, PERF = !!opt.perf, TRAIL = opt.trail ?? 0, TAIL = opt.tail ?? 0, ZOOM = opt.zoom ?? 1, LOOP = opt.loop ?? true;
  let SPEED = opt.speed ?? 1;
  const gl = opt.gl || cv.getContext('webgl2', { antialias: false, alpha: false, depth: true, powerPreference: 'high-performance' });
  if (!gl) return null;
  let W = 1, H = 1, A = 1, DPR = 1;
  const size = () => { if (EXT) return; DPR = Math.min(window.devicePixelRatio || 1, 2); W = Math.round(cv.clientWidth * DPR); H = Math.round(cv.clientHeight * DPR); cv.width = W; cv.height = H; A = W / H; };
  const setSize = (w, h, dpr) => { W = w; H = h; DPR = dpr; A = W / H; };
  size(); if (!EXT) addEventListener('resize', size);

  // ---- 小さなベクトルの道具 ----
  const v3 = (x, y, z) => [x, y, z], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const nrm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  let rs = 77; const rnd = () => { rs |= 0; rs = rs + 0x6D2B79F5 | 0; let t = Math.imul(rs ^ rs >>> 15, 1 | rs); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const U = (a, b) => a + (b - a) * rnd();

  // ---- 寸法(メートル)。端子: 全長92mm・胴14.5mm・軸6.35mm。ジャック: 3/8インチのねじ、1/4インチの穴。 ----
  const mm = 0.001, CB = [0, 0, 0.036], RSPH = 0.050, SEAT = 0.0545 + 0.0615, UP = [0, 0, 1];
  const PROF = [[0, 3.4], [2, 4.4], [21.5, 6.9], [21.5, 7.25], [27, 7.25], [27, 6.8], [28.5, 6.8], [28.5, 7.25], [52, 7.25], [59.5, 4.6], [61.5, 4.3], [61.5, 3.175], [84.3, 3.175], [85.5, 3.175], [87.6, 2.0], [89.6, 2.9], [92, 1.0]];
  const RINGS = [[0, 3.4], [21.5, 7.25], [27, 7.25], [28.5, 7.25], [52, 7.25], [61.5, 4.3], [85.5, 3.175]];
  const WD0 = nrm([0.74, -0.42, 0.30]);

  // ---- カメラ(動かさない) ----
  const CAM = [0.46, -0.76, 0.56], TGT = [0.03, -0.02, 0.045];
  const FW = nrm(sub(TGT, CAM)), RT = nrm(cross(FW, UP)), UPV = cross(RT, FW);
  const VP = new Float32Array(16);
  const setVP = () => {
    const tx = (A >= 1 ? 0.45 : 0.29) / ZOOM, ty = tx / A, n = 0.02, f = 20;
    const V = [RT[0], UPV[0], -FW[0], 0, RT[1], UPV[1], -FW[1], 0, RT[2], UPV[2], -FW[2], 0, -dot(RT, CAM), -dot(UPV, CAM), dot(FW, CAM), 1];
    const P = [1 / tx, 0, 0, 0, 0, 1 / ty, 0, 0, 0, 0, -(f + n) / (f - n), -1, 0, 0, -2 * f * n / (f - n), 0];
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += P[k * 4 + r] * V[c * 4 + k]; VP[c * 4 + r] = s; }
  };
  const project = (p) => { const x = VP[0] * p[0] + VP[4] * p[1] + VP[8] * p[2] + VP[12], y = VP[1] * p[0] + VP[5] * p[1] + VP[9] * p[2] + VP[13], w = VP[3] * p[0] + VP[7] * p[1] + VP[11] * p[2] + VP[15]; return [(x / w * 0.5 + 0.5) * W, (0.5 - y / w * 0.5) * H, w]; };

  // ---- 種(端子)の並びと、1本ごとの性格 ----
  let SEEDS = [];
  const sow = () => {
    SEEDS = []; const N = 140, ga = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < N; i++) {
      const z = 1 - 2 * (i + 0.5) / N, rr = Math.sqrt(1 - z * z), u = [rr * Math.cos(ga * i), rr * Math.sin(ga * i), z];
      if (z < -0.93) continue;
      const x = (dot(u, WD0) + 1) / 2, strag = rnd() < 0.09;
      SEEDS.push({ u, th: Math.acos(z), ph: Math.atan2(u[1], u[0]), t0: 2.3 + 1.4 * x + U(0, 0.18) + (strag ? 1.3 : 0), tp: U(0.38, 0.62), sp: U(0.55, 1.45), tau: U(0.35, 0.8), f: [0, 0, 0, 0, 0, 0].map(() => U(0, 6.283)),
        w: nrm(add(add(WD0, mul(nrm(cross(WD0, UP)), U(-0.30, 0.30))), mul(UP, U(-0.16, 0.26)))), st: U(0.038, 0.052), gone: false });
    }
    // 輪郭の上にある数本は 先に、ゆっくり抜ける(黒い地に向かって出るので、抜ける動きが読める)
    const limb = SEEDS.filter((s) => Math.abs(dot(s.u, FW)) < 0.22).sort((p, q) => Math.atan2(dot(p.u, UPV), dot(p.u, RT)) - Math.atan2(dot(q.u, UPV), dot(q.u, RT)));
    [0.05, 0.30, 0.52, 0.70, 0.88].forEach((q, k) => { const s = limb[Math.floor(limb.length * q) % limb.length]; if (s) { s.t0 = [0.55, 0.85, 1.0, 1.2, 1.3][k]; s.tp = 0.75; } });
  };
  // ---- 輪: 端子が数珠つなぎになった1本のケーブル。球の下から渦を描いて出て、花の下で 23周ほど巻いている ----
  const sm = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  const PIECE = 0.137, TT = 0.80, TI = 0.26, TW0 = -9.3, TW = 6.6, TH0 = 2.75, PH0 = -1.9, RING = 0.120, ZR = CB[2] - 0.115;
  const PT = [], PL = [0];
  { let prev = null, w = 0; const z0 = CB[2] + (RSPH + 0.030) * Math.cos(TH0), r0 = (RSPH + 0.030) * Math.sin(TH0);
    while (PL[PL.length - 1] < 150 * PIECE) {
      const e = sm(w / 6.2832), turn = w / 6.2832, al = 2.32 * turn, dl = 0.012 + 0.012 * ((turn * 0.618) % 1);
      const rho = r0 + (RING - r0) * e + (w > 6.2832 ? dl * Math.cos(al) * sm((w - 6.2832) / 3) : 0), z = z0 + (ZR - z0) * e + (w > 6.2832 ? 0.6 * dl * Math.sin(al) * sm((w - 6.2832) / 3) : 0);
      const p = [rho * Math.cos(PH0 + w), rho * Math.sin(PH0 + w), z]; if (prev) PL.push(PL[PL.length - 1] + Math.hypot(p[0] - prev[0], p[1] - prev[1], p[2] - prev[2])); PT.push(p); prev = p; w += 0.012;
    } }
  const pathAt = (sg) => { sg = Math.max(0, sg); let lo = 0, hi = PL.length - 1; if (sg >= PL[hi]) return PT[hi]; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (PL[m] <= sg) lo = m; else hi = m; } return lerp3(PT[lo], PT[hi], (sg - PL[lo]) / (PL[hi] - PL[lo] || 1)); };
  let NQ = 1;
  const plan = () => { let q = 0; SEEDS.forEach((sd, i) => { sd.q = i < 6 ? -1 : q++; }); NQ = q; SEEDS.forEach((sd) => { sd.aL = 6.0 + TW * (sd.q / NQ) ** (1 / 1.8); sd.tl = sd.q < 0 ? -1e9 : Infinity; sd.aO = 13.4 + 0.9 * (1 - sd.u[2]) / 2; sd.to = Infinity; sd.a0 = 15.0 + sd.t0; sd.t0 = Infinity; sd.h0 = [0, 0, 0]; sd.fl = false; sd.ft = -9; }); };
  sow(); plan();
  const NS = SEEDS.length;

  // 1本の、時刻 t での 位置・向き・房の開き(Blender の試作と同じ式)
  const SIDE0 = nrm(cross(WD0, UP));
  let WRAP = 1, PULL = 0, TA = 0; const HD = [0, 0, 0], HV = [0, 0, 0], HA = [0, 0, 0]; let LN = null;
  const P0 = [0, 0, -0.014], TILT = 3.2;                                   // 茎の先(球の下)と、傾きの強さ(rad/m)
  const wz = (z) => { const w = Math.min(1, Math.max(0, (z + 1.30) / 1.286)); return w * w * (3 - w) * 0.5; };   // 根元(画面の下の外)で固定した片持ちのたわみ
  // 花に付いている点を、茎の先の動きに合わせて 動かす(ずれ + 茎の先まわりの傾き)。dir が真なら 向きだけ回す
  const carry = (p, dir) => { const m = Math.hypot(HD[0], HD[1]); if (m < 1e-6) return p.slice(); const ax = [-HD[1] / m, HD[0] / m, 0];
    const g = dir ? 1 : Math.min(1, Math.max(0, (p[2] + 0.05) / 0.036)), th = TILT * m * (dir ? 1 : g), v = dir ? p : sub(p, P0), c = Math.cos(th), sn = Math.sin(th), cr = cross(ax, v), dt_ = dot(ax, v);
    const r = [v[0] * c + cr[0] * sn + ax[0] * dt_ * (1 - c), v[1] * c + cr[1] * sn + ax[1] * dt_ * (1 - c), v[2] * c + cr[2] * sn + ax[2] * dt_ * (1 - c)];
    return dir ? r : add(add(P0, r), mul(HD, wz(p[2]))); };
  const wrapJS = (th, ph) => { const s = Math.max(WRAP, 0.02), R = RSPH / s, t2 = th * s, n = [Math.sin(t2) * Math.cos(ph), Math.sin(t2) * Math.sin(ph), Math.cos(t2)]; return [add([CB[0], CB[1], CB[2] + RSPH - R - (1 - s) * 2 * RSPH], mul(n, R)), n]; };
  const pose = (sd, t, out, o) => {
    const u = sd.u, f = sd.f; let s = t - sd.t0, pos, dn, op = 0.20 + 0.52 * sm((t - sd.to) / 1.2), fray = 1;
    const [an, nn] = wrapJS(sd.th, sd.ph); out[NS * 8 + o] = an[0]; out[NS * 8 + o + 1] = an[1]; out[NS * 8 + o + 2] = an[2]; out[NS * 12 + o] = nn[0]; out[NS * 12 + o + 1] = nn[1]; out[NS * 12 + o + 2] = nn[2];
    const qi = sd.q;
    if (qi < 0) fray = Math.min(1, Math.max(0, (t - sd.to + 1.0) / 1.2));
    else if (t < sd.tl + TT + TI + 1.3) fray = Math.min(1, Math.max(0, (t - sd.tl - TT - TI) / 1.2));
    if (qi >= 0 && t < sd.tl) {                 // まだ輪の中。数珠つなぎのまま、根元へ たぐり寄せられる
      const sg = qi * PIECE - PULL, tip = pathAt(sg), rear = pathAt(sg + 0.092), l = [LN[o * 3 / 4], LN[o * 3 / 4 + 1], LN[o * 3 / 4 + 2]]; pos = add(rear, mul(l, 0.05)); dn = nrm(add(sub(tip, rear), mul(l, 0.05)));
    } else if (qi >= 0 && t < sd.tl + TT) {     // 球の表面すれすれを 自分のジャックまで登り、向きを変えて 口の前に立つ
      // いた場所から、球のまわりを回り込んで 自分のジャックの前へ。向きを変えて 口の前に立つ
      const ta = (t - sd.tl) / TT, p0 = sd.p0, d0 = sd.d0, c0 = sub(add(p0, mul(d0, 0.092)), CB), r0 = Math.hypot(c0[0], c0[1], c0[2]), n0 = mul(c0, 1 / r0), r1 = RSPH + 0.030;
      const tipAt = (x) => { const e = sm(Math.min(1, Math.max(0, x / 0.65))), d = nrm(add(lerp3(n0, nn, e), mul(UP, -0.9 * Math.sin(Math.PI * e) * Math.max(0, -dot(n0, nn))))); return add(CB, mul(d, r0 + (r1 - r0) * e + 0.03 * Math.sin(Math.PI * e))); };
      const x0 = Math.min(ta, 0.65), tp0 = tipAt(x0), dT = nrm(lerp3(d0, nrm(sub(tipAt(x0 + 0.01), tipAt(x0 - 0.01))), sm(ta / 0.2))), pT = sub(tp0, mul(dT, 0.092));
      const e = sm((ta - 0.65) / 0.35), pS = add(an, mul(nn, SEAT - RSPH + 0.032));
      dn = nrm(lerp3(dT, mul(nn, -1), e)); pos = add(add(lerp3(pT, pS, e), mul(nn, 0.045 * Math.sin(Math.PI * e))), mul([LN[o * 3 / 4], LN[o * 3 / 4 + 1], LN[o * 3 / 4 + 2]], 0.07 * (1 - e)));
    } else if (qi >= 0 && t < sd.tl + TT + TI) { // 挿さる。先端が接点に当たって一度止まり、押し込まれる
      const x = (t - sd.tl - TT) / TI, pr = x < 0.45 ? 0.235 * (x / 0.45) : x < 0.6 ? 0.235 : 0.235 + 0.765 * ((x - 0.6) / 0.4) ** 0.6;
      pos = add(an, mul(nn, SEAT - RSPH + 0.032 * (1 - pr))); dn = mul(nn, -1);
    } else
    if (s <= 0) {            // 刺さっている。風が強まると 球が震える
      const g = Math.min(1, Math.max(0, (TA - 15.0) / 0.9)) ** 2, q = 0.05 * g * Math.sin(11 * t + 5 * dot(u, WD0) + f[0]) + 0.03 * g * Math.sin(17 * t + f[1]);
      const sway = 0.03 * (1 - g) * Math.sin(1.7 * t + 3 * sd.ph + f[2]);
      const uu = nrm(add(add(nn, [LN[o * 3 / 4], LN[o * 3 / 4 + 1], LN[o * 3 / 4 + 2]]), add(mul(WD0, q + sway), mul(SIDE0, q * 0.5)))); pos = add(an, mul(uu, SEAT - RSPH)); dn = mul(uu, -1);
    } else if (s <= sd.tp) { // 抜ける。軸に沿ってまっすぐ滑り、先端が接点を越える所で引っかかり、残りが一気に抜ける
      const x = s / sd.tp, ax = x < 0.80 ? 0.0245 * Math.min(1, x / 0.62) ** 0.7 : 0.0245 + 0.0075 * ((x - 0.80) / 0.20) ** 2;
      const rock = 0.030 * Math.sin(26 * s + f[0]) * (1 - x), uu = nrm(add(add(u, [LN[o * 3 / 4], LN[o * 3 / 4 + 1], LN[o * 3 / 4 + 2]]), add(mul(SIDE0, rock), mul(UP, rock * 0.6))));
      pos = add(CB, mul(u, SEAT + ax)); dn = mul(uu, -1);
    } else {                 // 離れた。外向きの勢いを少し残して、風で速さに乗り、あとは流れる。少し沈み、ふらつく
      s -= sd.tp; const tau = sd.tau, d = 0.34 * sd.sp * (s - tau * (1 - Math.exp(-s / tau))), wob = Math.min(1, s / 0.8), side = nrm(cross(sd.w, UP));
      const p0 = add(CB, mul(u, SEAT + 0.032 + 0.030 * (1 - Math.exp(-s / 0.25))));
      pos = add(add(add(p0, mul(sd.w, d)), mul(UP, -0.018 * s + 0.020 * wob * Math.sin(1.9 * s + f[2]) + 0.008 * wob * Math.sin(4.3 * s + f[3]))), mul(side, 0.024 * wob * Math.sin(1.3 * s + f[4]) + 0.007 * wob * Math.sin(3.7 * s + f[5])));
      const a = 1 - Math.exp(-s / 0.55), hang = nrm(add([0.55 * Math.sin(2.1 * s + f[0]) + 0.5 * Math.sin(f[2]), 0.55 * Math.cos(1.7 * s + f[1]) + 0.5 * Math.sin(f[3]), -1], mul(sd.w, -0.35)));
      dn = nrm(lerp3(mul(u, -1), hang, a)); op = 0.72 + 0.28 * Math.min(1, s / 0.5); if (sd.fl) pos = add(pos, [LN[o * 3 / 4], LN[o * 3 / 4 + 1], LN[o * 3 / 4 + 2]]);
    }
    sd.dr = dn;
    { const fly = t > sd.t0 + sd.tp; if (fly) { pos = add(pos, sd.h0); dn = nrm(lerp3(dn, carry(dn, true), Math.exp(-s / 0.4))); } else { const q = carry(pos, false); sd.h0 = sub(q, pos); pos = q; if (!(qi >= 0 && t < sd.tl)) dn = carry(dn, true); }
      const a2 = carry(an, false), n2 = carry(nn, true); out[NS * 8 + o] = a2[0]; out[NS * 8 + o + 1] = a2[1]; out[NS * 8 + o + 2] = a2[2]; out[NS * 12 + o] = n2[0]; out[NS * 12 + o + 1] = n2[1]; out[NS * 12 + o + 2] = n2[2]; }   // 茎のしなり: 花に付いている間は 一緒に揺れる
    out[NS * 12 + o + 3] = ((qi >= 0 && t >= sd.tl && t < sd.tl + TT + TI) || t > sd.t0) ? 1 : 0;      // 動いている印(軌跡に描く)
    out[o] = pos[0]; out[o + 1] = pos[1]; out[o + 2] = pos[2]; out[o + 3] = sd.st * (sd.q < 0 ? 0.45 + 0.55 * sm((t - sd.to) / 1.0) : sm((t - sd.tl) / TT));
    out[NS * 4 + o] = dn[0]; out[NS * 4 + o + 1] = dn[1]; out[NS * 4 + o + 2] = dn[2]; out[NS * 4 + o + 3] = op; out[NS * 8 + o + 3] = fray;
    return pos;
  };

  // ---- シェーダー ----
  const COMMON = `#version 300 es
precision highp float; precision highp sampler2D;
uniform sampler2D uS; uniform mat4 uVP; uniform vec3 uCam, uR, uU; uniform float uWrap; uniform mat4 uT[6]; uniform vec3 uH, uHC; uniform float uTail;
const vec3 CB = vec3(0.0, 0.0, 0.036); const float RSPH = 0.050;
// 丸屋根 → 球: 子午線の長さを保ったまま 曲がりを強める(uWrap 1 で球)
vec3 wrapP(float th, float ph, out vec3 n) { float s = max(uWrap, 0.02), R = RSPH / s, t2 = th * s; n = vec3(sin(t2) * cos(ph), sin(t2) * sin(ph), cos(t2)); return CB + uHC + vec3(0.0, 0.0, RSPH - R - (1.0 - s) * 2.0 * RSPH) + R * n; }
vec3 bend(vec3 p) { float w = clamp((p.z + 1.30) / 1.286, 0.0, 1.0); return p + uH * (w * w * (3.0 - w) * 0.5); }
void seedFrame(int si, out vec3 pos, out vec3 ax, out vec3 e1, out vec3 e2, out float st, out float op) {
  vec4 s0 = texelFetch(uS, ivec2(si, 0), 0), s1 = texelFetch(uS, ivec2(si, 1), 0);
  pos = s0.xyz; st = s0.w; ax = normalize(s1.xyz); op = s1.w;
  vec3 ref = abs(ax.z) < 0.9 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0); e1 = normalize(cross(ax, ref)); e2 = cross(ax, e1);
}`;
  const VS_LINE = COMMON + `
layout(location=0) in vec2 q; layout(location=1) in vec3 a; layout(location=2) in vec3 b; layout(location=3) in vec4 m;
uniform vec2 uRes; uniform float uPx, uTr; uniform float uPm[6]; uniform vec3 uF0, uF1; uniform sampler2D uVl; uniform vec4 uVq; uniform int uNS; uniform float uVw, uVc;   // uVq: x = 露光(秒) / y = CSS px → この面の画素 / z = 道の外へ広げる幅(CSS px) / w = 動きの長さの上限(CSS px)
out float vE; out float vW; out float vB;
vec3 P(vec3 c, float e) {
  int md = int(m.x + 0.5);
  if (md == 3) return bend(c);
  if (md == 13) return mix(uF0, uF1, c.x);
  if (md == 9) return m.w > uTail ? vec3(0.0, 0.0, -50.0) : bend(c);
  if (md == 8) return (uT[int(m.y + 0.5)] * vec4(c, 1.0)).xyz;
  if (md == 5) return uWrap > 0.985 ? CB + uHC + c.y * (cos(c.x) * uR + sin(c.x) * uU) : vec3(0.0, 0.0, -50.0);
  if (md == 7) { vec3 n; return wrapP(3.14159, c.x, n); }
  if (md == 6) { vec3 an = texelFetch(uS, ivec2(int(m.y + 0.5), 2), 0).xyz, nn = normalize(texelFetch(uS, ivec2(int(m.y + 0.5), 3), 0).xyz); vec3 rf = abs(nn.z) < 0.9 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0); vec3 f1 = normalize(cross(nn, rf)), f2 = cross(nn, f1); return an + f1 * c.x + f2 * c.y + nn * c.z; }
  vec3 pos, ax, e1, e2; float st, op; seedFrame(int(m.y + 0.5), pos, ax, e1, e2, st, op);
  if (md == 0) return pos + e1 * c.x + e2 * c.y + ax * c.z;
  float fr = texelFetch(uS, ivec2(int(m.y + 0.5), 2), 0).w;                  // ほつれ 0..1: 外皮が退く → 編組が開く → 芯線が分かれる → 撚り線がほどける
  float zs = st * (1.0 - 0.45 * smoothstep(0.0, 0.25, fr));                  // 外皮の切り口(端子の尻から)
  if (md == 1) { float z = c.x < 0.0 ? c.x * zs : c.x; vec3 p = pos + ax * z; vec3 n = normalize(cross(ax, uCam - p)); return p + n * (c.y * c.z); }
  if (md == 10) return pos + e1 * c.x + e2 * c.y - ax * zs;                  // 切り口の輪
  float gs = smoothstep(0.2, 0.6, fr);
  if (md == 12) { float z = mix(zs, st, c.y); return pos - ax * z + e1 * c.x * (0.0011 + 0.0040 * gs * c.y * c.y); }   // 芯線2本(被覆つき)
  float core = floor(c.x / 100.0 + 0.5), az = c.x - 100.0 * core, uu = m.w + e * 0.25; vec3 rad = cos(az) * e1 + sin(az) * e2;
  if (core < 0.5) { float g = smoothstep(0.0, 0.35, fr), th = c.y * g, rr = c.z * uu * g; return pos - ax * zs + rad * 0.0033 + rr * (sin(th) * rad - cos(th) * ax); }   // ほぐれた編組
  float sg = core < 1.5 ? 1.0 : -1.0, g = smoothstep(0.5, 1.0, fr), th = c.y * op * pow(uu, 0.8), rr = c.z * uu * g;
  return pos - ax * st + e1 * sg * (0.0011 + 0.0040 * gs) + rr * (sin(th) * rad - cos(th) * ax + e1 * sg * 0.22);       // 芯線の先で ほどけた撚り線
}
void main() {
  int md0 = int(m.x + 0.5); bool ok = md0 != 13;                               // 軌跡の回: 動いている物(挿さりに行く・抜ける・飛ぶ端子、落ちる花びら、指の筋)だけを描く
  bool core = abs(m.z - 0.123) < 0.0005;                                       // 速さの面にだけ書く芯の線
  if (uTr > 1.5) ok = uVc > 0.5 ? core : (!core && (md0 == 0 || md0 == 1 || md0 == 2 || md0 == 8 || md0 == 10 || md0 == 12)); else if (core) ok = false;   // 速さの面: 物の形ぜんぶ(既定。ヒーローの粒と同じ考え) / 芯だけ
  else if (uTr > 0.5) { ok = md0 == 13; if (md0 == 1 || md0 == 2 || md0 == 12) ok = texelFetch(uS, ivec2(int(m.y + 0.5), 3), 0).w > 0.5; else if (md0 == 8) ok = uPm[int(m.y + 0.5)] > 0.5; }
  if (!ok) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vE = 0.0; vW = 0.0; vB = 0.0; return; }
  vec4 ca = uVP * vec4(P(a, 0.0), 1.0), cb = uVP * vec4(P(b, 1.0), 1.0);
  if (ca.w < 0.03 || cb.w < 0.03 || ca.w > 30.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vE = 0.0; vW = 0.0; vB = 0.0; return; }
  if (uTr > 1.5) {                                                             // 速さの面(ヒーローの残像の入力): 露光の間に この線が通った所(少し前の位置 〜 いまの位置)を覆い、動き(CSS px)と重み 1 を足す
    vec4 vl = texelFetch(uVl, ivec2(md0 == 8 ? uNS + int(m.y + 0.5) : int(m.y + 0.5), 0), 0);
    vec2 mv = vl.xy * uVq.x; float ml = length(mv); if (ml > 1e-3) { float m2 = uVq.w * tanh(ml / uVq.w); mv *= m2 / ml; ml = m2; }   // 長さは速さに比例(速い物ほど長い)。上限へは なめらかに寄る
    if (vl.w < 0.5 || ml < 0.5) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vE = 0.0; vW = 0.0; vB = 0.0; return; }
    vec2 sa2 = ca.xy / ca.w * uRes * 0.5, sb2 = cb.xy / cb.w * uRes * 0.5, dd = sb2 - sa2; float LL = length(dd); dd = LL > 1e-4 ? dd / LL : vec2(1.0, 0.0);
    vec2 vp = vec2(mv.x, -mv.y) * uVq.y, vn = vp / max(length(vp), 1e-4), pn = vec2(-vn.y, vn.x); float Wp = uVq.z * uVq.y, e = q.x * 2.0 - 1.0;
    float sd = dot(pn, dd) * e; vec2 base = mix(sa2, sb2, q.x) + dd * (e * Wp) + pn * (Wp * (abs(sd) > 0.05 ? sign(sd) : e));
    vec2 p2 = q.y > 0.0 ? base + vn * Wp : base - vp - vn * Wp;
    gl_Position = vec4(p2 / (uRes * 0.5), 0.0, 1.0); vE = mv.x; vW = mv.y; vB = uVw; return;
  }
  vec2 sa = ca.xy / ca.w * uRes * 0.5, sb = cb.xy / cb.w * uRes * 0.5, d = sb - sa; float L = length(d); d = L > 1e-4 ? d / L : vec2(1.0, 0.0);
  float w = m.z * uPx * 0.5 + 1.0; vec4 c = mix(ca, cb, q.x);
  vec2 off = vec2(-d.y, d.x) * (q.y * w) + d * ((q.x * 2.0 - 1.0) * 0.5);
  c.xy += off / (uRes * 0.5) * c.w;
  gl_Position = c; vE = q.y * w; vW = m.z * uPx * 0.5;
  vB = mix(0.95, 0.42, smoothstep(-0.13, 0.17, c.w - length(CB + uHC - uCam)));
}`;
  const FS_LINE = `#version 300 es
precision highp float; in float vE; in float vW; in float vB; uniform float uTr; out vec4 o;
void main() {
  if (uTr > 1.5) { o = vec4(vE * vB, vW * vB, vB, 1.0); return; }
  float al = clamp(vW + 0.5 - abs(vE), 0.0, 1.0); o = uTr > 0.5 ? vec4(vec3(vB * al * 0.85), 1.0) : vec4(vec3(vB), al); }`;
  const VS_FILL = COMMON + `
layout(location=0) in vec3 v; layout(location=1) in float seed; uniform int uMode;
void main() {
  vec3 p = v;
  if (uMode == 9 && texelFetch(uS, ivec2(int(seed + 0.5), 3), 0).w < 0.5) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  if (uMode == 0 || uMode == 9) { vec3 pos, ax, e1, e2; float st, op; seedFrame(int(seed + 0.5), pos, ax, e1, e2, st, op); p = pos + e1 * (v.y * cos(v.z)) + e2 * (v.y * sin(v.z)) + ax * v.x; }
  if (uMode == 4) { vec3 n; p = wrapP(v.x, v.y, n) - n * 0.0004; }
  if (uMode == 8) p = (uT[int(seed + 0.5)] * vec4(v, 1.0)).xyz;
  gl_Position = uVP * vec4(p, 1.0);
}`;
  const FS_FILL = `#version 300 es
precision highp float; out vec4 o; void main() { o = vec4(0.0196, 0.0196, 0.0235, 1.0); }`;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
  const prog = (vs, fs) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(p)); return p; };
  const pL = prog(VS_LINE, FS_LINE), pF = prog(VS_FILL, FS_FILL);
  const Ul = {}, Uf = {};
  for (const n of ['uS', 'uVP', 'uCam', 'uR', 'uU', 'uRes', 'uPx', 'uWrap', 'uT', 'uH', 'uHC', 'uTail', 'uTr', 'uPm', 'uF0', 'uF1', 'uVl', 'uVq', 'uNS', 'uVw', 'uVc']) Ul[n] = gl.getUniformLocation(pL, n);
  for (const n of ['uS', 'uVP', 'uCam', 'uR', 'uU', 'uMode', 'uWrap', 'uT', 'uH', 'uHC']) Uf[n] = gl.getUniformLocation(pF, n);
  const tShader = performance.now() - T0;

  // ---- 線の束(インスタンス)。1本 = a(3) b(3) m(4: 種類・端子の番号・太さ・房の位置) ----
  const seg = []; const S = (a, b, md, si, w, e) => seg.push(a[0], a[1], a[2], b[0], b[1], b[2], md, si, w, e || 0);
  let rt = 9; const r2 = () => { rt = (rt * 16807) % 2147483647; return rt / 2147483647; };
  for (let si = 0; si < NS; si++) {
    S([0, 0, 0.050], [0, 0, 0.042], 0, si, 0.123);                                // 速さの面に書く芯(端子の軸)。ふつうの絵には出さない
    for (const side of [-1, 1]) {
      for (let k = 0; k < PROF.length - 1; k++) S([PROF[k][0] * mm, PROF[k][1] * mm, side], [PROF[k + 1][0] * mm, PROF[k + 1][1] * mm, side], 1, si, 1.5);
      S([0, 3.325 * mm, side], [-1, 3.325 * mm, side], 1, si, 1.5);                 // 切れ端のケーブルの外皮(径 6.65mm)
    }
    for (const [z, r] of RINGS) for (let k = 0; k < 14; k++) { const a0 = k / 14 * 6.2832, a1 = (k + 1) / 14 * 6.2832; S([r * mm * Math.cos(a0), r * mm * Math.sin(a0), z * mm], [r * mm * Math.cos(a1), r * mm * Math.sin(a1), z * mm], 0, si, 0.8); }
    for (let k = 0; k < 8; k++) { const a0 = k / 8 * 6.2832, a1 = (k + 1) / 8 * 6.2832, r = 3.325 * mm; S([r * Math.cos(a0), r * Math.sin(a0), 0], [r * Math.cos(a1), r * Math.sin(a1), 0], 10, si, 1.0); }   // 外皮の切り口
    for (let j = 0; j < 6; j++) { const az = (j / 6 * 6.2832 + r2()) % 6.2832, spread = (50 + 35 * r2()) * Math.PI / 180, Ln = 0.006 + 0.004 * r2(); for (let k = 0; k < 2; k++) S([az, spread, Ln], [az, spread, Ln], 2, si, 0.6, k * 0.5); }   // ほぐれた編組(短い)
    for (const sg of [1, -1]) { const cx = sg * 1.1 * mm, r = 1.05 * mm;               // 切り口の断面: 芯線2本の被覆の円と、中の導体の点。空の管に見えないように
      for (let k = 0; k < 6; k++) { const a0 = k / 6 * 6.2832, a1 = (k + 1) / 6 * 6.2832; S([cx + r * Math.cos(a0), r * Math.sin(a0), 0], [cx + r * Math.cos(a1), r * Math.sin(a1), 0], 10, si, 0.9); }
      S([cx - 0.00015, 0, 0], [cx + 0.00015, 0, 0], 10, si, 2.6); }
    for (const sg of [1, -1]) for (let k = 0; k < 3; k++) S([sg, k / 3, 0], [sg, (k + 1) / 3, 0], 12, si, 2.4);                     // 芯線2本(被覆の径 2.1mm)
    for (const core of [1, 2]) for (let j = 0; j < 9; j++) { const az = (2.399963 * j + core) % 6.2832, spread = (30 + 38 * r2()) * Math.PI / 180, Ln = 0.028 + 0.014 * r2(); for (let k = 0; k < 4; k++) S([az + 100 * core, spread, Ln], [az + 100 * core, spread, Ln], 2, si, 0.6, k * 0.25); }   // 撚り線(芯線ごとに。実物は26本、ここは9本)
  }
  const frameAt = (u) => { const ref = Math.abs(u[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], e1 = nrm(cross(u, ref)), e2 = cross(u, e1); return [e1, e2]; };
  for (const sd of SEEDS) {                                                       // ジャック: ワッシャー・六角ナット・ねじの筒・穴
    const rot = sd.f[0], si = SEEDS.indexOf(sd);
    for (const [r, h, n, w] of [[7.2, 0.8, 18, 0.7], [7.33, 3.2, 6, 0.9], [4.76, 4.6, 14, 0.7], [3.175, 4.6, 12, 0.7]]) {
      const hz = h * mm - 0.0006;
      for (let k = 0; k < n; k++) { const a0 = rot + k / n * 6.2832, a1 = rot + (k + 1) / n * 6.2832; S([r * mm * Math.cos(a0), r * mm * Math.sin(a0), hz], [r * mm * Math.cos(a1), r * mm * Math.sin(a1), hz], 6, si, w); }
    }
  }
  for (let k = 0; k < 72; k++) S([k / 72 * 6.2832, RSPH * 1.004, 0], [(k + 1) / 72 * 6.2832, RSPH * 1.004, 0], 5, 0, 1.5);   // 球の輪郭(球になってから)
  for (let k = 0; k < 72; k++) S([k / 72 * 6.2832, 0, 0], [(k + 1) / 72 * 6.2832, 0, 0], 7, 0, 1.5);                              // 丸屋根の縁
  { const sc = [[0, 0, -RSPH + 0.004], [0.004, -0.002, -0.12], [0.02, -0.01, -0.26], [0.03, -0.012, -0.45]].map((p) => add(CB, p));   // 茎(太いケーブル)
    const bz = (t) => { const a = lerp3(sc[0], sc[1], t), b = lerp3(sc[1], sc[2], t), c = lerp3(sc[2], sc[3], t); return lerp3(lerp3(a, b, t), lerp3(b, c, t), t); };
    for (const side of [-1, 1]) { for (let k = 0; k < 16; k++) S(add(bz(k / 16), mul(RT, side * 0.008)), add(bz((k + 1) / 16), mul(RT, side * 0.008)), 3, 0, 1.5);
      const e0 = bz(1), dv = nrm(sub(bz(1), bz(0.96))); for (let k = 0; k < 6; k++) S(add(add(e0, mul(dv, k * 0.5)), mul(RT, side * 0.008)), add(add(e0, mul(dv, (k + 1) * 0.5)), mul(RT, side * 0.008)), 3, 0, 1.5); } }   // 画面の下の外まで続く
  // ---- 花びら6枚(7本の帯)。芯の球の下半分に付き、外へ反り返る ----
  const tv = [], ti = [], TEP = []; let rs7 = 7; const R01 = () => { rs7 = (rs7 * 16807) % 2147483647; return rs7 / 2147483647; };
  for (let k = 0; k < 6; k++) {
    const ph = k * Math.PI / 3 + 0.26, inner = k % 2, L = inner ? 0.185 : 0.205, Wm = inner ? 0.036 : 0.029, rh = [Math.cos(ph), Math.sin(ph), 0], th = [-Math.sin(ph), Math.cos(ph), 0], NA = 24, NC = 14;
    const O = add(CB, add(mul(rh, RSPH * Math.sin(2.05)), [0, 0, RSPH * Math.cos(2.05)])); TEP.push({ O, th, pts: [] }); let c = O.slice(); const base = tv.length / 4, grid = [];
    for (let i = 0; i <= NA; i++) {
      const a = i / NA, psi = 0.22 + (inner ? 0.12 : 0) + 2.25 * a ** 1.7, tg = add(mul(rh, Math.sin(psi)), [0, 0, Math.cos(psi)]), nu = add(mul(rh, Math.cos(psi)), [0, 0, -Math.sin(psi)]);
      if (i) c = add(c, mul(tg, L / NA)); const w = Wm * Math.max(a < 0.3 ? 0.30 : 0, Math.sin(Math.PI * a ** 0.7) ** 0.85); const row = [];
      for (let j = 0; j <= NC; j++) { const cc = j / NC * 2 - 1, p = add(add(c, mul(th, cc * w)), mul(nu, -0.42 * w * cc * cc + 0.004 * Math.sin(9 * a + j) * (inner ? 1 : 0.3))); row.push(p); tv.push(p[0], p[1], p[2], k); }
      grid.push(row); if (i >= 6 && i % 4 === 2) TEP[k].pts.push(row[NC / 2]);
    }
    for (let i = 0; i < NA; i++) for (let j = 0; j < NC; j++) { const A0 = base + i * (NC + 1) + j, B0 = A0 + 1, C0 = A0 + NC + 1, D0 = C0 + 1; ti.push(A0, C0, B0, B0, C0, D0); }
    for (let j = 0; j <= NC; j += 2) for (let i = 0; i < NA; i++) S(grid[i][j], grid[i + 1][j], 8, k, j === 0 || j === NC ? 1.5 : 0.8);
    S(grid[12][NC / 2], grid[13][NC / 2], 8, k, 0.123);                         // 速さの面に書く芯(中央の脈)。ふつうの絵には出さない
    const dot_ = (q, w) => S(q, add(q, [0, 0, 0.0006]), 8, k, w);
    for (let i = 3; i <= NA - 3; i++) dot_(lerp3(grid[i][NC / 2], grid[i + 1][NC / 2], 0.5), 3.0);                       // 中央の脈に 鋲の列
    for (let n = 0; n < 26; n++) { const i = 2 + Math.floor(R01() * 9), j = 1 + Math.floor(R01() * (NC - 2)); if (j === NC / 2) continue; dot_(lerp3(grid[i][j], grid[i + 1][j + 1], R01()), 1.6 + 1.2 * R01()); }   // 喉もとの斑点
  }
  for (let i = 0; i + 8 < PT.length; i += 8) { if (PL[i] > 135 * PIECE) break; seg.push(PT[i][0], PT[i][1], PT[i][2], PT[i + 8][0], PT[i + 8][1], PT[i + 8][2], 9, 0, 2.0, PL[i + 8]); }   // 輪のケーブル(端子は この上に並ぶ節)
  S([0, 0, 0], [1, 0, 0], 13, 0, 1.6);                                          // 指の筋(軌跡の回だけ)
  const NSEG = seg.length / 10;
  const vaoL = gl.createVertexArray(); gl.bindVertexArray(vaoL);
  const bq = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bq); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, -1, 1, -1, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const bs = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bs); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(seg), gl.STATIC_DRAW);
  [[1, 3, 0], [2, 3, 12], [3, 4, 24]].forEach(([l, n, off]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 40, off); gl.vertexAttribDivisor(l, 1); });

  // ---- 黒い面(奥行きを書いて、うしろの線を隠す): 端子(インスタンス)と球 ----
  const SEGN = 12, pv = [], pi = [];
  PROF.forEach(([z, r]) => { for (let k = 0; k < SEGN; k++) pv.push(z * mm, r * mm, k / SEGN * 6.2832); });
  for (let i = 0; i < PROF.length - 1; i++) for (let k = 0; k < SEGN; k++) { const a = i * SEGN + k, b = i * SEGN + (k + 1) % SEGN, c = a + SEGN, d = b + SEGN; pi.push(a, b, d, a, d, c); }
  const c0 = pv.length / 3; pv.push(0, 0, 0); for (let k = 0; k < SEGN; k++) pi.push(c0, (k + 1) % SEGN, k);
  const vaoP = gl.createVertexArray(); gl.bindVertexArray(vaoP);
  const bp = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bp); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pv), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  const bi = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bi); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(Array.from({ length: NS }, (_, i) => i)), gl.STATIC_DRAW); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(1, 1);
  const be = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, be); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(pi), gl.STATIC_DRAW);
  const sv = [], sidx = [], NU = 32, NV = 18;
  for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { const th = j / NV * Math.PI, ph = i / NU * 6.2832; sv.push(th, ph, 0); }
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i, b = a + 1, c = a + NU + 1, d = c + 1; sidx.push(a, c, b, b, c, d); }
  const vaoS = gl.createVertexArray(); gl.bindVertexArray(vaoS);
  const bsv = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bsv); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(sv), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  const bse = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bse); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(sidx), gl.STATIC_DRAW);
  const vaoT = gl.createVertexArray(); gl.bindVertexArray(vaoT);
  const btv = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, btv); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(tv), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 16, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 16, 12);
  const bte = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bte); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ti), gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  const TM = new Float32Array(96), TFt = [0, 0, 0, 0, 0, 0].map(() => -9);
  const tAt = (k, w) => { const m = k * 16; return [TM[m] * w[0] + TM[m + 4] * w[1] + TM[m + 8] * w[2] + TM[m + 12], TM[m + 1] * w[0] + TM[m + 5] * w[1] + TM[m + 9] * w[2] + TM[m + 13], TM[m + 2] * w[0] + TM[m + 6] * w[1] + TM[m + 10] * w[2] + TM[m + 14]]; };   // 花びらの上の点の、いまの位置
  const TA_ = [0, 0, 0, 0, 0, 0], TV = [0, 0, 0, 0, 0, 0], TD = [null, null, null, null, null, null];   // たわみ角 / 角速度 / ちぎれた後の記録
  const tepals = (t) => {                       // 花びら: 付け根でたわむ。ちぎれたら、回りながら ひらひら落ちる
    for (let k = 0; k < 6; k++) {
      const { O, th } = TEP[k], rh = [th[1], -th[0], 0], D = TD[k]; let b = TA_[k] + TILT * dot(HD, rh), d = sub(carry(O, false), O), sc = 1;
      if (D) { const u = t - D.t; b = D.a + Math.max(-1.5, Math.min(2.2, D.w * 0.35 + 0.9)) * Math.min(u, 2.4) + 0.45 * Math.sin(2.3 * u + k) * Math.min(1, u);
        d = add(D.h, add(add(mul(rh, 0.09 * u + 0.05 * Math.sin(1.7 * u + k)), mul(th, 0.05 * Math.sin(2.1 * u + 2 * k) * Math.min(1, u))), [0, 0, -(0.05 * u + 0.11 * u * u)])); if (u > 5) sc = 0; }
      const c = Math.cos(b), s_ = Math.sin(b), x = th[0], y = th[1];
      const R = [c + x * x * (1 - c), x * y * (1 - c), -y * s_, x * y * (1 - c), c + y * y * (1 - c), x * s_, y * s_, -x * s_, c];   // 軸 th(水平)まわりの回転(列ごと)
      const tr = [O[0] - (R[0] * O[0] + R[3] * O[1] + R[6] * O[2]) + d[0], O[1] - (R[1] * O[0] + R[4] * O[1] + R[7] * O[2]) + d[1], O[2] - (R[2] * O[0] + R[5] * O[1] + R[8] * O[2]) + d[2]];
      TM.set([R[0] * sc, R[1] * sc, R[2] * sc, 0, R[3] * sc, R[4] * sc, R[5] * sc, 0, R[6] * sc, R[7] * sc, R[8] * sc, 0, tr[0] * sc, tr[1] * sc, tr[2] * sc - (1 - sc) * 50, 1], k * 16);
    }
  };

  // ---- 端子ごとの表(幅 = 本数、高さ 2: 位置と柄の長さ / 向きと房の開き) ----
  const sdata = new Float32Array(NS * 16), tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, NS, 4, 0, gl.RGBA, gl.FLOAT, sdata);

  // ---- 指: 触れた所の端子が抜ける。なぞった向きが風向き ----
  let px = -1e4, py = -1e4, pdx = 0, pdy = 0, pOn = false, lastTouch = -1e9, wind = WD0.slice(), pT = 0, poke = 0, kx = 0, ky = 0;
  const onMove = (e) => { if (!e.isPrimary) return; const x = e.clientX * DPR, y = e.clientY * DPR, now = performance.now(), de = Math.min(100, Math.max(4, now - pT)); if (pOn) { const k = 1 - Math.exp(-de / 40), sc = 16.7 / de; pdx += ((x - px) * sc - pdx) * k; pdy += ((y - py) * sc - pdy) * k; } px = x; py = y; pT = now; pOn = true; lastTouch = now; };   // 速さは 時刻から(px / 60分の1秒)。イベントの頻度に よらない
  if (!EXT) cv.addEventListener('pointerdown', (e) => { pOn = false; pdx = pdy = 0; onMove(e); poke = 1; kx = px; ky = py; }); if (!EXT) cv.addEventListener('pointercancel', () => { pOn = false; px = py = -1e4; }); if (!EXT) cv.addEventListener('pointermove', onMove);
  if (!EXT) cv.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') { pOn = false; px = py = -1e4; } }); if (!EXT) cv.addEventListener('pointerleave', () => { pOn = false; px = py = -1e4; });

  // ---- 描く ----
  let t = 0, last = performance.now(), first = 0, frames = 0, fpsT = performance.now(), fps = 0, flying = 0, tGone = -1, byFinger = 0;
  LN = new Float32Array(NS * 3); const LV = new Float32Array(NS * 3);
  const reset = () => { hist.fill(0); pcOk.fill(0); sow(); plan(); HD.fill(0); HV.fill(0); HA.fill(0); pdx = pdy = 0; wind = WD0.slice(); t = 0; TA = 0; PULL = 0; tGone = -1; byFinger = 0; LN.fill(0); LV.fill(0); for (let k = 0; k < 6; k++) { TA_[k] = 0; TV[k] = 0; TD[k] = null; } };
  window.__seed = { n: NS, segs: NSEG, reset, state: () => ({ t, TA, byFinger, H: HD.slice(), pet: TA_.slice() }) };
  const proxAt = (w, r, x, y) => { const q = project(w); if (q[2] <= 0) return 0; const d2 = ((q[0] - x) ** 2 + (q[1] - y) ** 2) / (r * r); return d2 < 1 ? (1 - d2) ** 2 : 0; }, prox = (w, r) => proxAt(w, r, px, py);
  const pQ = prog(`#version 300 es
out vec2 v; void main() { vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); v = p; gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`, `#version 300 es
precision highp float; in vec2 v; uniform sampler2D uT; uniform float uK, uSub; out vec4 o; void main() { o = vec4(max(texture(uT, v).rgb * uK - uSub, 0.0), 1.0); }`), Uq = { uT: gl.getUniformLocation(pQ, 'uT'), uK: gl.getUniformLocation(pQ, 'uK'), uSub: gl.getUniformLocation(pQ, 'uSub') }, vaoQ = gl.createVertexArray();
  const mkT = () => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return x; };
  const trT = [mkT(), mkT()], trF = [gl.createFramebuffer(), gl.createFramebuffer()], outT = mkT(), outF = gl.createFramebuffer(), outD = gl.createRenderbuffer(); gl.bindTexture(gl.TEXTURE_2D, tex);
  // ---- 光の尾(Spotify Wrapped の参照。ヒーローの残像と同じ色の並び): 動いている物の うしろに、通った道に沿って伸びる 細い光の筋。
  //      先へ行くほど細く・薄く。幅の方向に 色が並ぶ(芯 白に近い青 → 水色 → 緑 → 橙・赤 → 地)。物そのものは ぼかさない(尾は別の層で、物の下に敷く)。
  const TM_ = 22, NT = NS + 6, hist = new Float32Array(NT * (TM_ + 2) * 4), hTex = gl.createTexture(); let hAcc = 0;
  gl.bindTexture(gl.TEXTURE_2D, hTex); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, NT, TM_ + 2, 0, gl.RGBA, gl.FLOAT, hist); gl.bindTexture(gl.TEXTURE_2D, tex);
  // 光の尾(2026-12-23、参照 = Spotify 2026 Wrapped の Time Machine の画面。録画をコマで見て、色を画素で測った):
  //   彗星の形。頭は丸く太く、通った道の古いほうへ 尖って消える。1つの「明るさの場」を先に作り、それを 色の表に通す(等高線のように 色が入れ子になる)。
  //   だから 縁も 尾の先も 同じ外側の色(赤)になり、芯は頭に寄る。物はぼかさない。
  const pT_ = prog(`#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform sampler2D uHs; uniform mat4 uVP; uniform vec2 uRes; uniform float uPS, uFr; uniform int uNT, uM;
flat out vec4 vS; flat out vec4 vI; out vec2 vP;
vec2 scr(vec4 c) { return (c.xy / c.w * 0.5 + 0.5) * uRes; }
void main() {
  int i = gl_InstanceID % uNT, k = gl_InstanceID / uNT;
  vec4 h0 = texelFetch(uHs, ivec2(i, k), 0), h1 = texelFetch(uHs, ivec2(i, k + 1), 0), inf = texelFetch(uHs, ivec2(i, uM + 1), 0);   // inf: 道の長さ(齢) / 濃さ / 太さ(m)
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vS = vec4(0.0); vI = vec4(0.0); vP = vec2(0.0);
  if (max(h0.w, h1.w) < 0.5 || inf.y < 0.01) return;
  vec4 c0 = uVP * vec4(h0.xyz, 1.0), c1 = uVP * vec4(h1.xyz, 1.0); if (c0.w < 0.05 || c1.w < 0.05) return;
  float a0 = k == 0 ? 0.0 : float(k - 1) + uFr, a1 = float(k) + uFr, R = inf.z * uPS / c0.w;
  vec2 s0 = scr(c0), s1 = scr(c1), d = s1 - s0; float l = length(d); d = l > 1e-3 ? d / l : vec2(1.0, 0.0);
  vec2 q = vec2(float(gl_VertexID >> 1), float(gl_VertexID & 1) * 2.0 - 1.0);
  vP = mix(s0, s1, q.x) + d * (q.x * 2.0 - 1.0) * R + vec2(-d.y, d.x) * q.y * R;
  vS = vec4(s0, s1); vI = vec4(clamp(a0 / inf.x, 0.0, 1.0), clamp(a1 / inf.x, 0.0, 1.0), R, inf.y);
  gl_Position = vec4(vP / uRes * 2.0 - 1.0, 0.0, 1.0);
}`, `#version 300 es
precision highp float; flat in vec4 vS; flat in vec4 vI; in vec2 vP; out vec4 o;
void main() {
  vec2 e = vS.zw - vS.xy; float h = clamp(dot(vP - vS.xy, e) / max(dot(e, e), 1e-4), 0.0, 1.0), u = mix(vI.x, vI.y, h);
  float r = vI.z * pow(max(1.0 - u, 0.0), 0.85), d = length(vP - mix(vS.xy, vS.zw, h)) / max(r, 1e-3);
  float bell = max(0.0, 1.0 - pow(d, 2.4));   // 箱に近い断面: 頭の縁の 緑と赤は 細い。赤は 尾の先に出る
  o = vec4(bell * pow(max(1.0 - u, 0.0), 0.95) * (0.45 + 0.55 * vI.w), 0.0, 0.0, 1.0);
}`), Ut: any = {}, vaoTl = gl.createVertexArray();
  for (const n of ['uHs', 'uVP', 'uRes', 'uPS', 'uFr', 'uNT', 'uM']) Ut[n] = gl.getUniformLocation(pT_, n);
  const pC_ = prog(`#version 300 es
out vec2 v; void main() { vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); v = p; gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`, `#version 300 es
precision highp float; in vec2 v; uniform sampler2D uT; uniform vec2 uK; out vec4 o;   // uK: 濃さ / 地が白いか
vec3 C[9] = vec3[9](vec3(0.0), vec3(168., 72., 70.), vec3(134., 122., 82.), vec3(28., 210., 112.), vec3(34., 172., 166.), vec3(42., 140., 214.), vec3(100., 192., 238.), vec3(178., 243., 255.), vec3(160., 184., 250.));   // 赤い地の画面で測った値(外 → 芯)
float S[9] = float[9](0.0, 0.13, 0.24, 0.34, 0.46, 0.56, 0.66, 0.80, 1.0);   // 色の切り替わる明るさ
void main() {
  vec2 px = 1.0 / vec2(textureSize(uT, 0)); float f = texture(uT, v).r * 0.4;
  f += (texture(uT, v + px * vec2(1.2, 0.4)).r + texture(uT, v + px * vec2(-1.2, -0.4)).r + texture(uT, v + px * vec2(-0.4, 1.2)).r + texture(uT, v + px * vec2(0.4, -1.2)).r) * 0.15;
  f = clamp((f - 0.03) / 0.97, 0.0, 1.0); int k = 0; for (int i = 1; i < 8; i++) if (f >= S[i]) k = i;
  float x = float(k); vec3 c = mix(C[k], C[k + 1], clamp((f - S[k]) / (S[k + 1] - S[k]), 0.0, 1.0)) / 255.0;
  if (uK.y > 0.5) { float a = smoothstep(0.02, 0.16, f) * uK.x; o = vec4(mix(vec3(1.0), mix(C[1] / 255.0, c, smoothstep(0.12, 0.2, f)), a), 1.0); } else o = vec4(c * uK.x, 1.0);
}`), Uc: any = { uT: gl.getUniformLocation(pC_, 'uT'), uK: gl.getUniformLocation(pC_, 'uK') };
  const fT = gl.createTexture(), fF = gl.createFramebuffer(); let fW = 0, fH = 0;
  gl.bindTexture(gl.TEXTURE_2D, fT); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); gl.bindTexture(gl.TEXTURE_2D, tex);
  const TPICK = new Uint8Array(NT).fill(1, NS); {                                // 尾を引く端子: 向きが互いに離れたものだけ(隣同士だと くっついて 板になる)
    const dv = SEEDS.map((q) => wrapJS(q.th, q.ph)[1]), got = [Math.floor(NS * 0.37)], n = Math.round(opt.tailCount ?? 17);
    while (got.length < n) { let b = -1, bd = -1; for (let i = 0; i < NS; i++) { let m = 9; for (const k of got) m = Math.min(m, Math.hypot(dv[i][0] - dv[k][0], dv[i][1] - dv[k][1], dv[i][2] - dv[k][2])); if (m > bd) { bd = m; b = i; } } got.push(b); }
    for (const k of got) TPICK[k] = 1; }
  const HSTEP = opt.tailStep ?? 0.046;                                          // 道を取る間隔(秒)。22点で 約0.8秒ぶん
  const histStep = (dt0) => {                                                    // 動きの1歩ごとに 道を取る(コマが粗くても 道は なめらか)
    const RW = NT * 4; hAcc += dt0; if (hAcc >= HSTEP) { hAcc = Math.min(hAcc - HSTEP, HSTEP * 0.99); hist.copyWithin(RW, 0, RW * TM_); }
    for (let i = 0; i < NS; i++) { const o = i * 4; for (let a = 0; a < 3; a++) hist[o + a] = sdata[o + a] + sdata[NS * 4 + o + a] * 0.046; hist[o + 3] = sdata[NS * 12 + o + 3]; }
    for (let k = 0; k < 6; k++) { const o = (NS + k) * 4, q = tAt(k, TEP[k].pts[2]); hist[o] = q[0]; hist[o + 1] = q[1]; hist[o + 2] = q[2]; hist[o + 3] = TD[k] && t - TD[k].t < 5 ? 1 : 0; }
  };
  const hs = new Float32Array(hist.length);                                      // なめらかにした道(描く用)
  const tailField = () => {                                                      // 明るさの場(半分の解像度)
    const RW = NT * 4, fr = Math.min(1, hAcc / HSTEP);
    for (let i = 0; i < NT; i++) { let last_ = 0, len = 0; const o = i * 4, h2 = Math.abs((Math.sin(i * 311.7 + 1.3) * 24634.6345) % 1), pick = TPICK[i], R = i < NS ? 0.0095 + 0.0085 * h2 : 0.018;   // 全部が引くと 1枚の青い面になる。参照は 少数の太い彗星と 間の黒
      for (let n = 0; n <= TM_; n++) if (hist[n * RW + o + 3] > 0.5) last_ = Math.min(TM_, n + 1);
      for (let n = 0; n < last_; n++) { const a = n * RW + o, b = a + RW; len += Math.hypot(hist[a] - hist[b], hist[a + 1] - hist[b + 1], hist[a + 2] - hist[b + 2]); }
      for (let n = 0; n <= TM_; n++) for (let a = 0; a < 4; a++) hs[n * RW + o + a] = hist[n * RW + o + a];
      for (let q = 0; q < 3; q++) for (let a = 0; a < 3; a++) { let pv = hs[o + a]; for (let n = 1; n < last_; n++) { const c = hs[n * RW + o + a]; hs[n * RW + o + a] = pv * 0.3 + c * 0.4 + hs[(n + 1) * RW + o + a] * 0.3; pv = c; } }
      const e = last_ * RW + o, str = len > 1e-5 ? Math.hypot(hist[o] - hist[e], hist[o + 1] - hist[e + 1], hist[o + 2] - hist[e + 2]) / len : 0;   // まっすぐさ。行って戻る揺れは 尾にしない(団子になる)
      const z = (TM_ + 1) * RW + o; hist[z] = Math.max(1, last_ - 1 + fr); hist[z + 1] = last_ && pick ? sm((len / R - 1.2) / 4.0) * sm((str - (i < NS && t < SEEDS[i].t0 ? 0.42 : 0.68)) / 0.25) * (0.62 + 0.38 * Math.abs((h2 * 7.31) % 1)) : 0; hist[z + 2] = R; hs[z] = hist[z]; if (hist[z + 1] < 0.12) hist[z + 1] = 0; hs[z + 1] = hist[z + 1]; hs[z + 2] = R * Math.min(1, 0.25 + hist[z + 1] * 1.25); }   // 弱い尾は 薄いシミでなく 細い尾に
    const w = Math.max(2, W >> 1), h = Math.max(2, H >> 1);
    if (w !== fW || h !== fH) { fW = w; fH = h; gl.bindTexture(gl.TEXTURE_2D, fT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, fF); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, fT, 0); gl.bindTexture(gl.TEXTURE_2D, tex); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, fF); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(pT_); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, hTex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, NT, TM_ + 2, gl.RGBA, gl.FLOAT, hs); gl.uniform1i(Ut.uHs, 1); gl.activeTexture(gl.TEXTURE0);
    gl.uniformMatrix4fv(Ut.uVP, false, VP); gl.uniform2f(Ut.uRes, w, h); gl.uniform1f(Ut.uPS, h * 0.5 / (((A >= 1 ? 0.45 : 0.29) / ZOOM) / A)); gl.uniform1f(Ut.uFr, fr); gl.uniform1i(Ut.uNT, NT); gl.uniform1i(Ut.uM, TM_);
    gl.bindVertexArray(vaoTl); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, NT * TM_); gl.blendEquation(gl.FUNC_ADD);
  };
  // ---- 写しが伸びる残像(2026-12-23、本人「物の写しが伸びる でちゃんと作ってみて」) ----
  //   物の過去の姿勢を SK 歩ぶん覚え、輪郭の線を「ある歩の姿勢 → 次の歩の姿勢」の間で 面として掃く。写しを並べるのではなく 連続なので、間が空かない。
  //   古い所ほど 写しを縮める(先が細る)。明るさの場に書き、少しにじませてから 同じ色の表に通す。物の体は 黒く抜く(物はくっきり)。
  const SK = 20, SSTEP = opt.stretchStep ?? 0.034, STRETCH = (opt.tail ?? 0) >= 2, pH = new Float32Array(NT * 4 * (SK + 1) * 4), pTex = gl.createTexture(), gTex = gl.createTexture(), oTex = gl.createTexture(), oL = new Float32Array(NT * 2 * 4); let sAcc = 0;
  // 掃く線。端ごとに明るさを持つ: 芯 1 → 縁 0.2(形の内側で 色が入れ子になる)。房は 毛先の点だけ(1本ずつ 細い筋を引く)
  const G = []; const GS = (a, b, md, w0, w1, e0 = 0, e1 = 0) => G.push(a[0], a[1], a[2], md, b[0], b[1], b[2], w0, e0, e1, w1, 0);
  { const Z0 = PROF[0][0], Z1 = PROF[PROF.length - 1][0], ew = (z) => { const x = Math.abs((z - Z0) / (Z1 - Z0) * 2 - 1); return 1 - 0.45 * x ** 4; }, wt = (z, c) => (1 - 0.58 * Math.abs(c) ** 2) * ew(z);
    for (const c of [-1, -0.5, 0, 0.5, 1]) for (let k = 0; k < PROF.length - 1; k++) { const [z0, r0] = PROF[k], [z1, r1] = PROF[k + 1]; GS([z0 * mm, r0 * mm, c], [z1 * mm, r1 * mm, c], 1, wt(z0, c), wt(z1, c)); }
    for (let k = 0; k < PROF.length; k++) { const [z, r] = PROF[k]; for (const [c0, c1] of [[-1, -0.5], [-0.5, 0], [0, 0.5], [0.5, 1]]) GS([z * mm, r * mm, c0], [z * mm, r * mm, c1], 1, wt(z, c0), wt(z, c1)); } }
  GS([0, 0, 0], [-1, 0, 0], 1, 0.45, 0.35);
  for (const core of [1, 2]) for (let j = 0; j < 9; j++) { const az = (2.399963 * j + core) % 6.2832, sp = (30 + 38 * ((j * 0.618) % 1)) * Math.PI / 180, Ln = 0.028 + 0.014 * ((j * 0.37) % 1), w = 1.45 + 0.5 * ((j * 0.71) % 1); GS([az + 100 * core, sp, Ln], [az + 100 * core, sp, Ln], 2, w, w, 1, 1); }
  const NGS = G.length / 12, TC = [];
  for (let k = 0; k < 6; k++) { const at = (i, j) => { const m = (k * 25 * 15 + i * 15 + j) * 4; return [tv[m], tv[m + 1], tv[m + 2]]; }, wt = (i, j) => (1 - 0.62 * Math.abs(j / 7 - 1) ** 2) * (1 - 0.5 * Math.abs(i / 12 - 1) ** 4);
    for (const j of [0, 4, 7, 10, 14]) for (let i = 0; i < 24; i += 3) GS(at(i, j), at(i + 3, j), 8, wt(i, j), wt(i + 3, j));
    for (let i = 0; i <= 24; i += 3) for (const [a, b] of [[0, 4], [4, 7], [7, 10], [10, 14]]) GS(at(i, a), at(i, b), 8, wt(i, a), wt(i, b)); TC.push(at(14, 7)); }
  const NGP = (G.length / 12 - NGS) / 6;
  for (const [x, w, h, d] of [[pTex, NT, 4 * (SK + 1), pH], [gTex, 3, G.length / 12, new Float32Array(G)], [oTex, NT, 2, oL]]) { gl.bindTexture(gl.TEXTURE_2D, x); for (const e of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, e, gl.NEAREST); for (const e of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, e, gl.CLAMP_TO_EDGE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, w, h, 0, gl.RGBA, gl.FLOAT, d); }
  gl.bindTexture(gl.TEXTURE_2D, tex);
  const pW = STRETCH ? prog(`#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform sampler2D uP, uG, uO; uniform mat4 uVP; uniform vec3 uCam; uniform vec2 uRes; uniform float uFr, uW, uTp; uniform int uK, uG0, uNG, uO0, uPet;
out float vF;
vec3 at(int ob, int k, float s, vec3 cen, vec4 g0, vec4 g1, vec4 g2, bool end) {
  vec3 c = end ? g1.xyz : g0.xyz; int md = int(g0.w + 0.5), r = k * 4;
  vec4 p0 = texelFetch(uP, ivec2(ob, r), 0), p1 = texelFetch(uP, ivec2(ob, r + 1), 0), p2 = texelFetch(uP, ivec2(ob, r + 2), 0), p3 = texelFetch(uP, ivec2(ob, r + 3), 0);
  if (md == 8) return (mat4(vec4(p0.xyz, 0.0), vec4(p1.xyz, 0.0), vec4(p2.xyz, 0.0), vec4(p3.xyz, 1.0)) * vec4(mix(cen, c, s), 1.0)).xyz;
  vec3 pos = p0.xyz, ax = normalize(p1.xyz), rf = abs(ax.z) < 0.9 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0), e1 = normalize(cross(ax, rf)), e2 = cross(ax, e1), p; float st = p0.w, op = p1.w, fr = p2.w, zs = st * (1.0 - 0.45 * smoothstep(0.0, 0.25, fr)), gs = smoothstep(0.2, 0.6, fr);
  if (md == 0) p = pos + e1 * c.x + e2 * c.y + ax * c.z;
  else if (md == 1) { float z = c.x < 0.0 ? c.x * zs : c.x; p = pos + ax * z; p += normalize(cross(ax, uCam - p)) * (c.y * c.z); }
  else if (md == 12) p = pos - ax * mix(zs, st, c.y) + e1 * c.x * (0.0011 + 0.0040 * gs * c.y * c.y);
  else { float core = floor(c.x / 100.0 + 0.5), az = c.x - 100.0 * core, uu = end ? g2.y : g2.x, sg = core < 1.5 ? 1.0 : -1.0, g = smoothstep(0.5, 1.0, fr), th = c.y * op * pow(max(uu, 1e-4), 0.8), rr = c.z * uu * g; vec3 rad = cos(az) * e1 + sin(az) * e2; p = pos - ax * st + e1 * sg * (0.0011 + 0.0040 * gs) + rr * (sin(th) * rad - cos(th) * ax + e1 * sg * 0.22); }
  return mix(pos + ax * 0.012, p, s);
}
void main() {
  int io = gl_InstanceID / uK, k = gl_InstanceID % uK, li = gl_VertexID / 6, cn = gl_VertexID % 6; gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vF = 0.0;
  vec4 ob = texelFetch(uO, ivec2(uO0 + io, 0), 0), ce = texelFetch(uO, ivec2(uO0 + io, 1), 0); int oi = int(ob.x + 0.5);
  if (texelFetch(uP, ivec2(oi, k * 4 + 3), 0).w < 0.5 || dot(texelFetch(uP, ivec2(oi, k * 4 + 5), 0).xyz, vec3(1.0)) == 0.0) return;
  int gi = uG0 + li + (uPet == 1 ? int(ce.w + 0.5) * uNG : 0); vec4 g0 = texelFetch(uG, ivec2(0, gi), 0), g1 = texelFetch(uG, ivec2(1, gi), 0), g2 = texelFetch(uG, ivec2(2, gi), 0);
  float Ls = (float(uK) - 1.0) * ob.y, u0 = (k == 0 ? 0.0 : float(k - 1) + uFr) / Ls, u1 = (float(k) + uFr) / Ls, s0 = mix(1.0, uTp, u0), s1 = mix(1.0, uTp, min(u1, 1.0)); if (u0 >= 1.0) return; u1 = min(u1, 1.0);   // 遅い物・大勢の時は 暗くするのではなく 短くする
  vec4 q0 = uVP * vec4(at(oi, k, s0, ce.xyz, g0, g1, g2, false), 1.0), q1 = uVP * vec4(at(oi, k, s0, ce.xyz, g0, g1, g2, true), 1.0), q2 = uVP * vec4(at(oi, k + 1, s1, ce.xyz, g0, g1, g2, false), 1.0), q3 = uVP * vec4(at(oi, k + 1, s1, ce.xyz, g0, g1, g2, true), 1.0);
  if (min(min(q0.w, q1.w), min(q2.w, q3.w)) < 0.05) return;
  vec2 h = uRes * 0.5, a0 = q0.xy / q0.w * h, b0 = q1.xy / q1.w * h, a1 = q2.xy / q2.w * h, b1 = q3.xy / q3.w * h, d = b0 - a0 + b1 - a1; float L = length(d); d = L > 1e-3 ? d / L : vec2(1.0, 0.0);
  vec2 n = vec2(-d.y, d.x), mv = a1 + b1 - a0 - b0; if (L <= 1e-3 && length(mv) > 1e-3) { n = normalize(mv); d = vec2(-n.y, n.x); } if (dot(n, mv) < 0.0) n = -n;                      // 線の幅ぶんの厚み(線の向きに動いても 消えない)
  float wd = int(g0.w + 0.5) == 2 ? uW * 0.6 : uW; int c = cn == 0 ? 0 : (cn == 1 || cn == 3) ? 1 : (cn == 2 || cn == 5) ? 2 : 3;
  vec2 p = c == 0 ? a0 - n * wd - d * wd : c == 1 ? b0 - n * wd + d * wd : c == 2 ? a1 + n * wd - d * wd : b1 + n * wd + d * wd;
  vF = pow(1.0 - (c < 2 ? u0 : u1), 0.75) * ob.z * ((c == 0 || c == 2) ? g1.w : g2.z); gl_Position = vec4(p / h, 0.0, 1.0);
}`, `#version 300 es
precision highp float; in float vF; out vec4 o; void main() { o = vec4(vF, 0.0, 0.0, 1.0); }`) : null, Uw: any = {};
  const pB = STRETCH ? prog(`#version 300 es
out vec2 v; void main() { vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); v = p; gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`, `#version 300 es
precision highp float; in vec2 v; uniform sampler2D uT; uniform vec2 uD; out vec4 o; void main() { float s = texture(uT, v).r * 0.227; s += (texture(uT, v + uD * 1.385).r + texture(uT, v - uD * 1.385).r) * 0.316 + (texture(uT, v + uD * 3.231).r + texture(uT, v - uD * 3.231).r) * 0.0703; o = vec4(s, 0.0, 0.0, 1.0); }`) : null, Ub: any = {};
  if (STRETCH) { for (const n of ['uP', 'uG', 'uO', 'uVP', 'uCam', 'uRes', 'uFr', 'uW', 'uTp', 'uK', 'uG0', 'uNG', 'uO0', 'uPet']) Uw[n] = gl.getUniformLocation(pW, n); for (const n of ['uT', 'uD']) Ub[n] = gl.getUniformLocation(pB, n); }
  const bT = gl.createTexture(), bF = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, bT); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); gl.bindTexture(gl.TEXTURE_2D, tex);
  const poseStep = (dt0) => {                                                    // 姿勢を覚える(動きの1歩ごと)。1歩 = NT × 4 段
    const RW = NT * 16; sAcc += dt0; if (sAcc >= SSTEP) { sAcc = Math.min(sAcc - SSTEP, SSTEP * 0.99); pH.copyWithin(RW, 0, RW * SK); }
    for (let r = 0; r < 4; r++) { pH.set(sdata.subarray(NS * 4 * r, NS * 4 * (r + 1)), NT * 4 * r); if (r === 3) for (let i = 0; i < NS; i++) if (t > SEEDS[i].t0 && t < SEEDS[i].t0 + SEEDS[i].tp) pH[(NT * 3 + i) * 4 + 3] = 0; for (let k = 0; k < 6; k++) { const o = (NT * r + NS + k) * 4; for (let a = 0; a < 3; a++) pH[o + a] = TM[k * 16 + r * 4 + a]; pH[o + 3] = r === 3 && TD[k] && t - TD[k].t < 5 ? 1 : 0; } }
  };
  const stretchField = () => {
    const RW = NT * 16, w = Math.max(2, W >> 1), h = Math.max(2, H >> 1); let n0 = 0, n1 = 0;
    const amp = (i, pt) => { let len = 0, a = pt(0); for (let k = 0; k < SK; k++) { if (pH[k * RW + (NT * 3 + i) * 4 + 3] < 0.5) break; const b = pt(k + 1); len += Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); a = b; } return sm((len - 0.03) / 0.12); };   // 動いた長さが短い物には 出さない
    for (let i = 0; i < NS; i++) if (sdata[NS * 12 + i * 4 + 3] > 0.5 && !(t > SEEDS[i].t0 && t < SEEDS[i].t0 + SEEDS[i].tp)) { const m = amp(i, (k) => { const o = k * RW + i * 4; return [pH[o] , pH[o + 1], pH[o + 2]]; }); if (m > 0.03) { oL[n0 * 4] = i; oL[n0 * 4 + 1] = m; oL[n0 * 4 + 2] = 0.8 + 0.2 * Math.abs((Math.sin(i * 311.7 + 1.3) * 24634.6345) % 1); n0++; } }
    for (let i = 0; i < 6; i++) if (TD[i] && t - TD[i].t < 5) { const c = TC[i], m = amp(NS + i, (k) => { const q = (r, a) => pH[k * RW + (NT * r + NS + i) * 4 + a]; return [0, 1, 2].map((a) => q(0, a) * c[0] + q(1, a) * c[1] + q(2, a) * c[2] + q(3, a)); }); if (m > 0.03) { const o = (n0 + n1) * 4; oL[o] = NS + i; oL[o + 1] = m; oL[o + 2] = 1; oL.set([c[0], c[1], c[2], i], NT * 4 + o); n1++; } }
    { const c = Math.min(1, Math.sqrt((opt.stretchMany ?? 22) / Math.max(1, n0))); for (let i = 0; i < n0; i++) oL[i * 4 + 1] *= c * (0.7 + 0.3 * Math.abs((Math.sin(oL[i * 4] * 91.3) * 9634.63) % 1)); }   // 大勢が一斉に動く時は 1本を短く(間の黒を残す)
    if (w !== fW || h !== fH) { fW = w; fH = h; for (const [T_, F_] of [[fT, fF], [bT, bF]]) { gl.bindTexture(gl.TEXTURE_2D, T_); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, F_); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, T_, 0); } gl.bindTexture(gl.TEXTURE_2D, tex); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, fF); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.depthMask(false); if (!(n0 + n1)) return;
    gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(pW);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, gTex); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, oTex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, NT, 2, gl.RGBA, gl.FLOAT, oL); gl.uniform1i(Uw.uO, 0); gl.uniform1i(Uw.uG, 1);
    gl.activeTexture(gl.TEXTURE2); const t2 = gl.getParameter(gl.TEXTURE_BINDING_2D); gl.bindTexture(gl.TEXTURE_2D, pTex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, NT, 4 * (SK + 1), gl.RGBA, gl.FLOAT, pH); gl.uniform1i(Uw.uP, 2);
    gl.uniformMatrix4fv(Uw.uVP, false, VP); gl.uniform3fv(Uw.uCam, CAM); gl.uniform2f(Uw.uRes, w, h); gl.uniform1f(Uw.uFr, Math.min(1, sAcc / SSTEP)); gl.uniform1f(Uw.uW, 0.8 * h / 400); gl.uniform1f(Uw.uTp, opt.stretchTaper ?? 0.35); gl.uniform1i(Uw.uK, SK);
    gl.bindVertexArray(vaoTl); gl.uniform1i(Uw.uO0, 0); gl.uniform1i(Uw.uG0, 0); gl.uniform1i(Uw.uNG, NGS); gl.uniform1i(Uw.uPet, 0); if (n0) gl.drawArraysInstanced(gl.TRIANGLES, 0, NGS * 6, n0 * SK);
    gl.uniform1i(Uw.uO0, n0); gl.uniform1i(Uw.uG0, NGS); gl.uniform1i(Uw.uNG, NGP); gl.uniform1i(Uw.uPet, 1); if (n1) gl.drawArraysInstanced(gl.TRIANGLES, 0, NGP * 6, n1 * SK);
    gl.bindTexture(gl.TEXTURE_2D, t2); gl.blendEquation(gl.FUNC_ADD); gl.disable(gl.BLEND);
    gl.useProgram(pB); gl.uniform1i(Ub.uT, 1); gl.activeTexture(gl.TEXTURE1); const bl = (opt.stretchBlur ?? 1.0) * h / 400;
    gl.bindFramebuffer(gl.FRAMEBUFFER, bF); gl.bindTexture(gl.TEXTURE_2D, fT); gl.uniform2f(Ub.uD, bl / w, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, fF); gl.bindTexture(gl.TEXTURE_2D, bT); gl.uniform2f(Ub.uD, 0, bl / h); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.useProgram(pF); gl.uniformMatrix4fv(Uf.uVP, false, VP); gl.uniform1i(Uf.uS, 0); gl.uniformMatrix4fv(Uf.uT, false, TM); gl.uniform1i(Uf.uMode, 9); gl.bindVertexArray(vaoP); gl.drawElementsInstanced(gl.TRIANGLES, pi.length, gl.UNSIGNED_SHORT, 0, NS);   // 動いている端子の体は 黒く抜く
    gl.uniform3fv(Uf.uCam, CAM); gl.uniform3fv(Uf.uR, RT); gl.uniform3fv(Uf.uU, UPV); gl.uniform1f(Uf.uWrap, WRAP); gl.uniform3fv(Uf.uH, HD); gl.uniform3fv(Uf.uHC, HC);
    gl.uniform1i(Uf.uMode, 8); gl.bindVertexArray(vaoT); gl.drawElements(gl.TRIANGLES, ti.length, gl.UNSIGNED_SHORT, 0); gl.uniform1i(Uf.uMode, 4); gl.bindVertexArray(vaoS); gl.drawElements(gl.TRIANGLES, sidx.length, gl.UNSIGNED_SHORT, 0);   // 球と花びらの体も(残像は その奥)
  };
  const tailDraw = (k, white) => {                                               // 色の表を通して、いまの描き先へ重ねる(黒地 = 明るいほう / 白地 = 暗いほう)
    gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendEquation(white ? gl.MIN : gl.MAX); gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(pC_); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, fT); gl.uniform1i(Uc.uT, 1); gl.activeTexture(gl.TEXTURE0); gl.uniform2f(Uc.uK, k, white ? 1 : 0);
    gl.bindVertexArray(vaoTl); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.blendEquation(gl.FUNC_ADD);
  };
  const vel = new Float32Array(NT * 4), pcs = new Float32Array(NT * 2), pcOk = new Uint8Array(NT), vTex = gl.createTexture(); let velDirty = false;
  gl.bindTexture(gl.TEXTURE_2D, vTex); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, NT, 1, 0, gl.RGBA, gl.FLOAT, vel); gl.bindTexture(gl.TEXTURE_2D, tex);
  // 速さの面を書く(呼ぶ側が 描く先・大きさ・足し算の合成を 用意しておく)。w・h = 面の大きさ / k = CSS px → 面の画素 / ex = 露光(秒) / W = 道の外へ広げる幅(CSS px) / lmax = 長さの上限(CSS px)
  const velocity = (w, h, k, ex, Wd, lmax, wt = 1, coreOnly = 0) => {
    gl.useProgram(pL); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, vTex); if (velDirty) { gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, NT, 1, gl.RGBA, gl.FLOAT, vel); velDirty = false; }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniformMatrix4fv(Ul.uVP, false, VP); gl.uniform3fv(Ul.uCam, CAM); gl.uniform3fv(Ul.uR, RT); gl.uniform3fv(Ul.uU, UPV); gl.uniform1i(Ul.uS, 0); gl.uniform1i(Ul.uVl, 1); gl.uniform1i(Ul.uNS, NS);
    gl.uniform2f(Ul.uRes, w, h); gl.uniform1f(Ul.uPx, 1); gl.uniform1f(Ul.uWrap, WRAP); gl.uniformMatrix4fv(Ul.uT, false, TM); gl.uniform3fv(Ul.uH, HD); gl.uniform3fv(Ul.uHC, sub(carry(CB, false), CB)); gl.uniform1f(Ul.uTail, NQ * PIECE - PULL - 0.03);
    gl.uniform1f(Ul.uTr, 2); gl.uniform4f(Ul.uVq, ex, k, Wd, lmax); gl.uniform1f(Ul.uVw, wt); gl.uniform1f(Ul.uVc, coreOnly);
    gl.bindVertexArray(vaoL); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, NSEG); gl.bindVertexArray(null); gl.uniform1f(Ul.uTr, 0);
  };
  let trW = 0, trH = 0, trI = 0, outW = 0, outH = 0, F0 = [0, 0, -50], F1 = [0, 0, -50], fOn = false;
  let onG = false, HC = [0, 0, 0], left = 0;
  const sim = (dt0, now) => {                                                    // 1歩ぶんの動き(描かない)
    const fr = 60 * dt0 * SPEED, dt = dt0 * SPEED; t += dt; TA += dt;
    setVP();
    // 指の速さ(画面の px/コマ)を 奥行きのない世界の向きに直す。動かさなければ すぐ消える
    pdx *= Math.exp(-dt * 9); pdy *= Math.exp(-dt * 9);
    const UQ = Math.min(W, H) / 800, sp = Math.hypot(pdx, pdy) / DPR, on = pOn && sp > 0.3, cmp = sp > 1e-3 ? 2.6 * sp ** 0.6 / (sp * DPR) : 0, fv = add(mul(RT, pdx * cmp), mul(UPV, -pdy * cmp)); onG = on;
    // 茎: 花の頭を ばねで支える。指の近くを通ると押され、離すと揺れ戻る。そよ風で 止まりはしない
    const away = (w, r) => { const q = project(w); if (q[2] <= 0) return null; const dx = q[0] - kx, dy = q[1] - ky, d = Math.hypot(dx, dy); if (d > r) return null; const g = (1 - d / r) ** 2 / Math.max(d, 8 * UQ); return add(mul(RT, dx * g), mul(UPV, -dy * g)); };   // つついた点から 外向き
    if (poke) { const a = away(add(CB, HD), 260 * UQ); if (a) { HV[0] += a[0] * 0.42; HV[1] += a[1] * 0.42; } }
    { const g = on ? Math.max(prox(add(CB, HD), 230 * UQ), 0.7 * prox(add(add(CB, mul(HD, 0.5)), [0, 0, -0.2]), 150 * UQ)) : 0;
      const hm = Math.hypot(HD[0], HD[1]);
      const br = [0.16 * Math.sin(0.9 * t) + 0.09 * Math.sin(2.3 * t + 1), 0.12 * Math.sin(1.3 * t + 2), 0];
      for (let a = 0; a < 3; a++) { const acc = -26 * HD[a] * (1 + (hm / (A < 1 ? 0.05 : 0.075)) ** 2) - 1.5 * HV[a] + br[a] + fv[a] * g * 0.65; HA[a] = acc; HV[a] += acc * dt; HD[a] += HV[a] * dt; }
      HD[2] = 0; const m = Math.hypot(HD[0], HD[1]); const cap = A < 1 ? 0.085 : 0.14; if (m > cap) { HD[0] *= cap / m; HD[1] *= cap / m; } }
    // 花びら: たわみのばね。指で押した向き(外・下が正)に曲がり、花が揺れると遅れてついてくる。大きく曲がると ちぎれる。時間が来ると ゆるんで落ちる
    for (let k = 0; k < 6; k++) if (!TD[k]) {
      const { th, pts } = TEP[k], rh = [th[1], -th[0], 0], due = 3.2 + 0.7 * [0, 3, 1, 4, 2, 5][k], loose = sm((TA - due + 1.2) / 1.2);
      let push = 0; if (on) { let g = 0; for (const w of pts) g = Math.max(g, prox(tAt(k, w), 84 * UQ)); if (g > 0.05) TFt[k] = t; push = g * (dot(fv, rh) * 0.6 - fv[2] * 0.9) * 0.16 * fr; }
      const w0 = 11 * (1 - 0.55 * loose), acc = -w0 * w0 * (TA_[k] - 0.38 * loose) - 2 * 0.13 * w0 * TV[k] - 2.5 * dot(HA, rh) + 6 * loose * Math.sin(23 * t + k);
      if (poke) { let g = 0; for (const w of pts) g = Math.max(g, proxAt(tAt(k, w), 90 * UQ, kx, ky)); TV[k] += 5.5 * g; if (g > 0.05) TFt[k] = t; }
      TV[k] += acc * dt + push; TA_[k] += TV[k] * dt; if (TA_[k] < -0.5) { TA_[k] = -0.5; TV[k] = Math.max(0, TV[k]); }
      if (TA_[k] > 0.95 && t - TFt[k] > 0.6) { TA_[k] = 0.95; TV[k] = Math.min(0, TV[k]); }     // 指が触れていない花びらは 揺れだけでは ちぎれない
      if (TA_[k] > 1.05 || TA > due) { TD[k] = { t, a: TA_[k] + TILT * dot(HD, rh), w: TV[k], h: sub(carry(TEP[k].O, false), TEP[k].O) }; if (TA <= due) byFinger++; }
    }
    tepals(t); HC = sub(carry(CB, false), CB);
    if (on && sp > 1.5) wind = nrm(lerp3(wind, nrm(add(add(mul(RT, pdx), mul(UPV, -pdy)), mul(FW, -0.25 * sp * DPR))), 0.2));
    flying = 0; left = 0; let minQ = NQ;
    for (let i = 0; i < NS; i++) {
      const sd = SEEDS[i], o = i * 4, j = i * 3, p = pose(sd, t, sdata, o), dn = [sdata[NS * 4 + o], sdata[NS * 4 + o + 1], sdata[NS * 4 + o + 2]];
      if (t > sd.t0 + sd.tp) {                                                      // 飛んでいる: 指の起こす風で 流される(空気の抵抗で 収まる)
        flying++; if (!sd.fl) { sd.fl = true; for (let a = 0; a < 3; a++) { LV[j + a] = LN[j + a] * 0.35; LN[j + a] = 0; } }
        const g = on ? prox(p, 90 * UQ) : 0, dr = Math.exp(-dt * 1.3);
        for (let a = 0; a < 3; a++) { LV[j + a] = LV[j + a] * dr + fv[a] * g * 0.011 * fr; LN[j + a] += LV[j + a] * dt; }
        continue; }
      if (t > sd.t0) continue;
      left++;
      const inRing = sd.tl === Infinity, seated = t > sd.tl + TT + TI;
      // なびき: 指が通ると その向きへ倒れ、ばねで戻る。花が揺れると 遅れてついてくる
      {
        const g = on ? prox(add(p, mul(dn, seated ? -0.06 : 0.046)), (seated ? 84 : 60) * UQ) : 0, wl = seated ? 14 : 9; if (g > 0.05) sd.ft = t;
        for (let a = 0; a < 3; a++) { LV[j + a] += (-wl * wl * LN[j + a] - 2 * 0.2 * wl * LV[j + a] - (seated ? 1.4 : 1.0) * HA[a]) * dt + fv[a] * g * 0.19 * fr; LN[j + a] += LV[j + a] * dt; }
      }
      if (poke) { const a = away(add(p, mul(dn, inRing ? 0.046 : -0.06)), 90 * UQ); if (a) { for (let c = 0; c < 3; c++) LV[j + c] += a[c] * 4.2; sd.ft = t; } }
      const nd = -(LN[j] * dn[0] + LN[j + 1] * dn[1] + LN[j + 2] * dn[2]), lean = Math.hypot(LN[j] + nd * dn[0], LN[j + 1] + nd * dn[1], LN[j + 2] + nd * dn[2]);   // 軸に直交する ぶんだけ
      if (inRing) { if (TA > sd.aL) { sd.tl = t; sd.p0 = sub(p, sd.h0); sd.d0 = sd.dr; } else if (sd.q < minQ) minQ = sd.q; }
      else if (seated && sd.to === Infinity) { if (t > sd.tl + TT + TI + 0.4 && TA > sd.aO) sd.to = t; }
      else if (seated && lean > 0.42 && t - sd.ft < 0.5 && t > sd.to + 1.2) {                          // 強く払われた端子は、倒れた向きへ抜けて飛ぶ
        sd.t0 = t; sd.tp = 0.30 + 0.25 * ((i * 13) % 7) / 7; sd.w = nrm(add(add(wind, mul(sd.w, 0.35)), mul([LN[j], LN[j + 1], LN[j + 2]], 1.5))); byFinger++; }
      else if (seated && sd.to < Infinity && TA > sd.a0) sd.t0 = t;
    }
    poke = 0;
    PULL += (PIECE * minQ - PULL) * (1 - Math.exp(-dt * 2.5));                      // 輪は、先頭が抜けたぶんだけ 根元へ たぐり寄せられる
    if (left === 0) { if (tGone < 0) tGone = t; if (LOOP && t - tGone > 7 && now - lastTouch > 2500) reset(); }       // 全部飛んだら、また百合から(いまは切り替え)
    if (STRETCH) poseStep(dt); else if (TAIL) histStep(dt0);
  };
  const draw = (dtExt) => {                                                      // ヒーローの中では、ヒーローの時刻の進み(秒)を受け取る。動きは 小さな歩みに分けて進める(コマが粗くても ばねが暴れない)
    const now = performance.now(); let dt0 = EXT && typeof dtExt === 'number' ? dtExt : Math.min(0.05, (now - last) / 1000); last = now; dt0 = Math.max(0, Math.min(0.25, dt0));
    { const n = Math.max(1, Math.ceil(dt0 * SPEED / 0.035)); for (let k = 0; k < n; k++) sim(dt0 / n, now); }
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, NS, 4, gl.RGBA, gl.FLOAT, sdata);
    const PM = TD.map((d) => (d ? 1 : 0));
    { // 物ごとの 画面の上の速さ(CSS px / 秒)と「動いている」印。ヒーローの残像(速さの面)へ渡す
      const put = (n, w, mv) => { const q = project(w), o = n * 4, x = q[0] / DPR, y = q[1] / DPR, okp = pcOk[n] && q[2] > 0 && dt0 > 1e-4;
        vel[o] = okp ? (x - pcs[n * 2]) / dt0 : 0; vel[o + 1] = okp ? (y - pcs[n * 2 + 1]) / dt0 : 0; vel[o + 3] = mv; pcs[n * 2] = x; pcs[n * 2 + 1] = y; pcOk[n] = q[2] > 0 ? 1 : 0; };
      for (let i = 0; i < NS; i++) { const o = i * 4; put(i, [sdata[o] + sdata[NS * 4 + o] * 0.046, sdata[o + 1] + sdata[NS * 4 + o + 1] * 0.046, sdata[o + 2] + sdata[NS * 4 + o + 2] * 0.046], sdata[NS * 12 + o + 3]); }
      for (let k = 0; k < 6; k++) put(NS + k, tAt(k, TEP[k].pts[2]), TD[k] && t - TD[k].t < 5 ? 1 : 0);
      velDirty = true; }
    if (STRETCH) stretchField(); else if (TAIL) tailField();
    const setL = (w, h, px, tr) => { gl.useProgram(pL); gl.uniformMatrix4fv(Ul.uVP, false, VP); gl.uniform3fv(Ul.uCam, CAM); gl.uniform3fv(Ul.uR, RT); gl.uniform3fv(Ul.uU, UPV); gl.uniform1i(Ul.uS, 0);
      gl.uniform2f(Ul.uRes, w, h); gl.uniform1f(Ul.uPx, px); gl.uniform1f(Ul.uWrap, WRAP); gl.uniformMatrix4fv(Ul.uT, false, TM); gl.uniform3fv(Ul.uH, HD); gl.uniform3fv(Ul.uHC, HC); gl.uniform1f(Ul.uTail, NQ * PIECE - PULL - 0.03);
      gl.uniform1f(Ul.uTr, tr); gl.uniform1i(Ul.uVl, 1); gl.uniform1i(Ul.uNS, NS); gl.uniform1fv(Ul.uPm, PM); gl.uniform3fv(Ul.uF0, F0); gl.uniform3fv(Ul.uF1, F1); };
    // 指の筋: 花の頭を通る面の上で、前のコマの指の位置から いまの位置まで
    { const unp = (x, y) => { const tx = (A >= 1 ? 0.45 : 0.29) / ZOOM, ty = tx / A, d = add(add(FW, mul(RT, (x / W * 2 - 1) * tx)), mul(UPV, (1 - y / H * 2) * ty)); return add(CAM, mul(d, dot(sub(add(CB, HD), CAM), FW))); };
      if (onG) { const c = unp(px, py); F0 = fOn ? F1 : c; F1 = c; fOn = true; } else { fOn = false; F0 = F1 = [0, 0, -50]; } }
    if (TRAIL) {                                                                   // 軌跡: 前のコマまでの軌跡を薄めて敷き、動いている物だけを 重ねて焼く(半分の解像度)
      const tw = Math.max(2, W >> 1), th = Math.max(2, H >> 1);
      if (tw !== trW || th !== trH) { trW = tw; trH = th; for (let i = 0; i < 2; i++) { gl.bindTexture(gl.TEXTURE_2D, trT[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, tw, th, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, trF[i]); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, trT[i], 0); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); } gl.bindTexture(gl.TEXTURE_2D, tex); }
      const src = trI, dst = 1 - trI; trI = dst;
      gl.bindFramebuffer(gl.FRAMEBUFFER, trF[dst]); gl.viewport(0, 0, tw, th); gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.disable(gl.BLEND);
      gl.useProgram(pQ); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, trT[src]); gl.uniform1i(Uq.uT, 1); gl.uniform1f(Uq.uK, Math.pow(0.5, dt0 / 0.40)); gl.uniform1f(Uq.uSub, 1.2 / 255);
      gl.bindVertexArray(vaoQ); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.activeTexture(gl.TEXTURE0);
      gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); gl.blendFunc(gl.ONE, gl.ONE);
      setL(tw, th, DPR * 0.5, 1); gl.bindVertexArray(vaoL); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, NSEG);
      gl.blendEquation(gl.FUNC_ADD); gl.disable(gl.BLEND);
    }
    if (EXT && (outW !== W || outH !== H)) { outW = W; outH = H; gl.bindTexture(gl.TEXTURE_2D, outT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindRenderbuffer(gl.RENDERBUFFER, outD); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, W, H);
      gl.bindFramebuffer(gl.FRAMEBUFFER, outF); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, outT, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, outD); gl.bindTexture(gl.TEXTURE_2D, tex); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, EXT ? outF : null);
    gl.viewport(0, 0, W, H); gl.clearColor(EXT ? 0 : 0.0196, EXT ? 0 : 0.0196, EXT ? 0 : 0.0235, 1); gl.clearDepth(1); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (TRAIL) { gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(pQ); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, trT[trI]); gl.uniform1i(Uq.uT, 1); gl.uniform1f(Uq.uK, 0.62); gl.uniform1f(Uq.uSub, 0); gl.bindVertexArray(vaoQ); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.activeTexture(gl.TEXTURE0); }
    if (TAIL && !EXT) { tailDraw(1, false); gl.viewport(0, 0, W, H); }
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2.0);
    gl.useProgram(pF); gl.uniformMatrix4fv(Uf.uVP, false, VP); gl.uniform3fv(Uf.uCam, CAM); gl.uniform3fv(Uf.uR, RT); gl.uniform3fv(Uf.uU, UPV); gl.uniform1i(Uf.uS, 0); gl.uniform1f(Uf.uWrap, WRAP); gl.uniformMatrix4fv(Uf.uT, false, TM); gl.uniform3fv(Uf.uH, HD); gl.uniform3fv(Uf.uHC, HC);
    gl.uniform1i(Uf.uMode, 0); gl.bindVertexArray(vaoP); gl.drawElementsInstanced(gl.TRIANGLES, pi.length, gl.UNSIGNED_SHORT, 0, NS);
    gl.uniform1i(Uf.uMode, 8); gl.bindVertexArray(vaoT); gl.drawElements(gl.TRIANGLES, ti.length, gl.UNSIGNED_SHORT, 0);
    gl.uniform1i(Uf.uMode, 4); gl.bindVertexArray(vaoS); gl.drawElements(gl.TRIANGLES, sidx.length, gl.UNSIGNED_SHORT, 0);
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    setL(W, H, DPR, 0); gl.bindVertexArray(vaoL); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, NSEG);
    gl.bindVertexArray(null);
    if (EXT) { gl.disable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(null); }
    if (!first) first = performance.now() - T0;
    frames++; if (now - fpsT > 500) { fps = frames * 1000 / (now - fpsT); frames = 0; fpsT = now; if (PERF && hud) { hud.style.display = 'block'; hud.textContent = `fps ${fps.toFixed(0)}  t ${t.toFixed(1)}  揺れ ${(Math.hypot(HD[0], HD[1]) * 1000).toFixed(0)}mm  指 ${byFinger}\n端子 ${NS}  線 ${NSEG}\n飛行中 ${flying}  残り ${left}\nシェーダー ${tShader.toFixed(0)}ms  最初の絵 ${first.toFixed(0)}ms`; } }
    if (!EXT) requestAnimationFrame(draw);
  };
  if (!EXT) requestAnimationFrame(draw);
  const resetAt = (skip = 0) => { reset(); const sp0 = SPEED; SPEED = 1; for (let u = 0; u < skip; u += 0.035) sim(0.035, performance.now()); SPEED = sp0; };   // skip 秒ぶん 先へ進めた所から始める(ヒーローの中で、はじめの静止を省く)
  return { frame: draw, setSize, reset: resetAt, velocity, tailDraw, setSpeed: (x) => { SPEED = x; }, texture: () => outT, state: () => ({ t, TA, byFinger, flying }),
    down: (x, y) => { pOn = false; pdx = pdy = 0; onMove({ clientX: x, clientY: y, isPrimary: true }); poke = 1; kx = px; ky = py; }, move: (x, y) => onMove({ clientX: x, clientY: y, isPrimary: true }), up: () => { pOn = false; px = py = -1e4; } };
}
