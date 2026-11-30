// 操作の音(Web Audio)。
//
// 音の文法は、映像表現研究の「Topographic(等高線の地形)」のレシピ(RCP-20261107-003)から借りている:
//   - 触れると、短い「ポン」(高さで音程が上がる)
//   - つかむと、キースイッチのような短い雑音
//   - 引くと、引いた量に応じて半音ずつ上がる階段の音
//   - 全体は、音量を抑えてから、やわらかく頭を丸める(大きな音で割れないように)
// 数字は出発点として借りたもので、このサイトの音として決めたものではない(仮)。
//
// 音は、利用者が「音を出す」を押すまで鳴らさない(ブラウザの決まりでもある)。
//
// なぞりの音(展開の紙の間。2026-11-28 試作): 録音した素材は使わず、その場で作る(素材の権利の心配がない)。
//   - ペン(線・描き直し): 紙をこする音。雑音を帯域で絞り、なぞる速さで大きく・明るくなる。止めると消える。左右は指の位置
//   - 墨(しずく): 同じこすれを、暗く湿った音に
//   - 紙が鳴る(クラドニ図形): 指は弓。なぞる速さで板を擦って鳴らす。音程は いまの節の形(n, m)で決まる。離すと鳴り残って消える
//   - 押した瞬間: 紙は軽く叩いた音、板は指で弾いた音
//
// 後半の場面の音(2026-11-30。本人「音もまだだしね」)。文法は上と同じ: なぞる速さで大きく明るく / 左右は指 / 離すと余韻 / 素材ファイルなし。
// rub() と tap() の kind 4〜12(morph.ts の sndKind が、展開の時刻から決める):
//   4 焼けた紙 = ぱちぱち(はぜる粒を並べた雑音。速いほど密で明るい)。切った直後は、ひとりでに燃え残る
//   5 毛(芽・針)= 梳く やわらかい息の雑音 + 速い時だけ 針の細かい粒
//   6 植物 = 茎のきしみ(低い のこぎり波を、木の共鳴2つに通す。速いほど きしみが詰まる)+ 葉ずれ
//   7 機材 = 金属の細い擦れ(鋭い共鳴2つ)+ なぞった距離ごとの小さな刻み(ダイヤルの歯)。入れ替わりは、歯車の刻み → 掛け金
//   8 4次元 = ガラスの縁を擦る澄んだ音(整数倍でない倍音4つ)。倍音の混ざり方が、4次元の向き(rot4)で入れ替わる
//   9 管 = 太いゴムの低い唸り(のこぎり波2つ + 共鳴つきの低域。速いほど口が開く)
//  10 銀河 = まばらな高い粒(その場で1つずつ鳴らす。常駐の音はない)
//  11 網 = 張った糸を弾く(なぞった距離ごとに1本。高さは円の曲率 2, 3, 6, 11, 14, 15, 18, 23 の整数倍 = 小さい円ほど高い)。1段潜るたびに太い糸
//  12 クライン = 下がり続けて聞こえる息(雑音を、1オクターブおきの細い帯4つに通し、潜った深さで下げて回す)。1周ごとに、落ちる「こと」
// 場面が替わった瞬間(kind が1つ進んだ時)に、その場面の出来事の音を1回(下の enter)。旋律・和音の進行は作らない(どれも、1つの物の鳴り)。
// 重さ: 常駐の音は、鳴らす時に作り、鳴りやんだら止めて捨てる(触っていない間は、発振器も雑音も回っていない。ペンと板も同じにした)。
//       同時に鳴る短い音は 10 まで(なぞりの粒・糸は 7〜8 まで)。「音なし」にすると、鳴っている音を消して、音の処理そのものを止める。
//       rub() が 1.2秒 呼ばれなければ(展開の外へ出た・別のタブへ移った)、常駐の音を消して捨てる(鳴りっぱなしにしない)。

export function makeSfx() {
  let ctx: AudioContext | null = null;
  let out: AudioNode | null = null;
  let noise: AudioBuffer | null = null;
  let on = false;
  let lastStep = 0;
  let noise2: AudioBuffer | null = null; // 2秒の雑音(こすれの音を くり返しに聞こえにくくする)
  let mon: MediaStreamAudioDestinationNode | null = null; // 確認用の録音口
  type Pen = { bp: BiquadFilterNode; lp: BiquadFilterNode; g: GainNode; pan: StereoPannerNode | null; src: AudioBufferSourceNode; idle: number };
  type Plate = { osc: OscillatorNode[]; g: GainNode; hiss: GainNode; hbp: BiquadFilterNode; pan: StereoPannerNode | null; f0: number; src: AudioBufferSourceNode | null; idle: number };
  let pen: Pen | null = null;
  let plate: Plate | null = null;
  const RATIO = [1, 1.506, 2.0, 2.63, 3.17], AMP = [1, 0.5, 0.32, 0.22, 0.13]; // 板の鳴り(整数倍でない倍音)
  // ---- 後半の場面(kind 4〜12)
  type Ex = number[] | undefined; // morph.ts から渡す場面の状態: [機材が入れ替わり中(0/1), 網の深さ gkD, クラインの深さ kFlowS, rot4 の3つ, 指の縦(0〜1)]
  type Vox = { kind: number; g: GainNode; pan: StereoPannerNode | null; src: AudioScheduledSourceNode[]; tail: number; idle: number; upd: (act: boolean, v: number, vy: number, t: number, ex: Ex) => void };
  let vox: Vox | null = null; // いま鳴っている場面の音(常駐は1つだけ)
  let crackle: AudioBuffer | null = null; // はぜる粒を並べた雑音(焼けた紙・針)
  let busy = 0; // いま鳴っている短い音の数
  let lastKind = -1, lastRubT = -9, wasDown = false, lastX = 0.5, lastY = 0.5, trav = 0, lastPluck = -9, lastEx: Ex;
  let auK = 0, auT0 = 0, auDur = 0, auFn: ((u: number) => number) | null = null; // ひとりでに鳴る分(場面が替わった直後の、決まった長さの山。0〜1 の「なぞる速さ」として足す)
  let pCar = 0, pGk = 0, pKf = 0;
  let wd = 0; // 見張りのタイマー(常駐の音が生きている間だけ動く)
  const GLASS = [1, 2.83, 5.42, 8.77], GAMP = [1, 0.55, 0.3, 0.14], GF0 = 494; // ガラスの縁の鳴り(薄い殻の たわみの次数 2〜5 の比)
  const CURV = [2, 3, 6, 11, 14, 15, 18, 23], NET_F = 82.41; // アポロニウスの網の円の曲率(整数)。糸の高さ = 82.41Hz × 曲率

  function init() {
    if (ctx) return;
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx = new AC({ latencyHint: 'interactive' });
    const master = ctx.createGain();
    master.gain.value = 0.42;
    // やわらかく頭を丸める: 0.7 までは そのまま、そこから先は ゆるやかに。
    const shaper = ctx.createWaveShaper();
    const curve = new Float32Array(2048);
    for (let i = 0; i < curve.length; i++) {
      const x = (i / (curve.length - 1)) * 2 - 1;
      const a = Math.abs(x);
      curve[i] = Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.3 * Math.tanh((a - 0.7) / 0.3));
    }
    shaper.curve = curve;
    shaper.oversample = '2x';
    master.connect(shaper);
    shaper.connect(ctx.destination);
    out = master;
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    noise2 = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d2 = noise2.getChannelData(0);
    for (let i = 0; i < d2.length; i++) d2[i] = Math.random() * 2 - 1;
    // 確認用(?sfxrec): 出ている音を録れるように
    if (location.search.includes('sfxrec') && 'createMediaStreamDestination' in ctx) { mon = ctx.createMediaStreamDestination(); shaper.connect(mon); }
  }
  const mkPan = () => (ctx && 'createStereoPanner' in ctx ? ctx.createStereoPanner() : null);
  const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
  const panOf = (x: number) => Math.max(-0.8, Math.min(0.8, (x - 0.5) * 1.4));
  function loopNoise(buf: AudioBuffer | null = noise2): AudioBufferSourceNode | null {
    if (!ctx || !buf) return null;
    const s = ctx.createBufferSource();
    s.buffer = buf;
    s.loop = true;
    s.start(ctx.currentTime, Math.random() * 1.9);
    return s;
  }
  // はぜる粒: 2秒に130個。大きさは ばらばら(小さいものが多く、たまに大きい)。1粒は 0.4〜3ミリ秒で消える雑音。下に 薄い「じー」(焦げる音)
  function getCrackle(): AudioBuffer | null {
    if (crackle || !ctx) return crackle;
    const sr = ctx.sampleRate, n = sr * 2;
    crackle = ctx.createBuffer(1, n, sr);
    const d = crackle.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * 0.1;
    for (let k = 0; k < 130; k++) {
      const at = Math.floor(Math.random() * (n - sr * 0.02)), a = 0.2 + 0.45 * Math.pow(Math.random(), 1.8), tau = sr * (0.0004 + 0.0026 * Math.random()), len = Math.floor(tau * 6);
      for (let i = 0; i < len; i++) d[at + i] += (Math.random() * 2 - 1) * a * Math.exp(-i / tau);
    }
    return crackle;
  }
  // 常駐の音を、短く消して(0.05秒)、止めて捨てる
  function dropPen(t: number) {
    if (!pen) return;
    const p = pen; pen = null;
    p.g.gain.setTargetAtTime(0, t, 0.05);
    p.src.onended = () => { try { p.src.disconnect(); (p.pan ?? p.g).disconnect(); } catch { /* */ } };
    try { p.src.stop(t + 0.4); } catch { /* */ }
  }
  function dropPlate(t: number) {
    if (!plate) return;
    const p = plate; plate = null;
    p.g.gain.setTargetAtTime(0, t, 0.05); p.hiss.gain.setTargetAtTime(0, t, 0.05);
    p.osc[0].onended = () => { try { p.osc.forEach((o) => o.disconnect()); p.src?.disconnect(); if (p.pan) p.pan.disconnect(); else { p.g.disconnect(); p.hiss.disconnect(); } } catch { /* */ } };
    try { p.osc.forEach((o) => o.stop(t + 0.4)); p.src?.stop(t + 0.4); } catch { /* */ }
  }
  function hush(t: number) {
    if (vox) { retire(vox, t); vox = null; }
    dropPen(t); dropPlate(t);
    auK = 0;
  }
  // 見張り: rub() が呼ばれなくなったら(展開の外へ出た・別のタブへ移った など)、鳴りっぱなしにしない。常駐の音がある間だけ、0.3秒おきに見る
  function watch() {
    if (wd) return;
    wd = window.setInterval(() => {
      if (!ctx || (!vox && !pen && !plate)) { clearInterval(wd); wd = 0; return; }
      if (ctx.currentTime - lastRubT > 1.2) hush(ctx.currentTime);
    }, 300);
  }
  function ensurePen() {
    if (pen || !ctx || !out) return;
    const src = loopNoise();
    if (!src) return;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 180;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1200; bp.Q.value = 0.8;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 9000;
    const g = ctx.createGain(); g.gain.value = 0;
    const pan = mkPan();
    src.connect(hp); hp.connect(bp); bp.connect(lp); lp.connect(g);
    if (pan) { g.connect(pan); pan.connect(out); } else g.connect(out);
    pen = { bp, lp, g, pan, src, idle: ctx.currentTime };
    watch();
  }
  function ensurePlate(f0: number) {
    if (plate || !ctx || !out) return;
    const g = ctx.createGain(); g.gain.value = 0;
    const pan = mkPan();
    const osc = RATIO.map((r, i) => {
      const o = ctx!.createOscillator();
      o.type = i === 0 ? 'triangle' : 'sine';
      o.frequency.value = f0 * r;
      const a = ctx!.createGain(); a.gain.value = AMP[i] * 0.5;
      o.connect(a); a.connect(g);
      o.start();
      return o;
    });
    // 板の上で砂が跳ねる音(高い所の細かい雑音)
    const src = loopNoise();
    const hbp = ctx.createBiquadFilter(); hbp.type = 'bandpass'; hbp.frequency.value = 5200; hbp.Q.value = 1.1;
    const hiss = ctx.createGain(); hiss.gain.value = 0;
    if (src) { src.connect(hbp); hbp.connect(hiss); }
    if (pan) { g.connect(pan); hiss.connect(pan); pan.connect(out); } else { g.connect(out); hiss.connect(out); }
    plate = { osc, g, hiss, hbp, pan, f0, src, idle: ctx.currentTime };
    watch();
  }
  // 節の形(n, m)から、板の高さ。D の短調の5音に寄せる(音楽として濁らないように)
  function plateF(n: number, m: number) {
    const semi = 12 * Math.log2(Math.sqrt(n * n + m * m) / Math.sqrt(13));
    const scale = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24];
    let best = 0;
    for (const s of scale) if (Math.abs(s - semi) < Math.abs(best - semi)) best = s;
    return 146.83 * Math.pow(2, best / 12);
  }
  // 音量の山: すぐ立ち上がって、dec 秒で消える。
  function env(g: GainNode, peak: number, dec: number, t: number) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dec);
  }
  function tone(type: OscillatorType, f: number, peak: number, dec: number, lp = 0) {
    if (!ctx || !out) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = f;
    const g = ctx.createGain();
    env(g, peak, dec, t);
    if (lp) {
      const f1 = ctx.createBiquadFilter();
      f1.type = 'lowpass';
      f1.frequency.value = lp;
      o.connect(f1);
      f1.connect(g);
    } else o.connect(g);
    g.connect(out);
    o.start(t);
    o.stop(t + dec + 0.03);
  }

  // ---- 後半の場面: 短い音の部品
  // 鳴り終わった短い音を数から外し、つないだ線を外す
  function oneShot(s: AudioScheduledSourceNode, last: AudioNode) {
    busy++;
    s.onended = () => { busy--; try { last.disconnect(); } catch { /* すでに外れている */ } };
  }
  function toOut(g: AudioNode, pan: number | undefined): AudioNode {
    if (!ctx || !out) return g;
    const p = pan !== undefined ? mkPan() : null;
    if (p) { p.pan.value = Math.max(-0.9, Math.min(0.9, pan!)); g.connect(p); p.connect(out); return p; }
    g.connect(out);
    return g;
  }
  // 雑音の短い音。f → f1 へ帯を動かせる。atk があれば、ゆっくり立ち上がる。at は、いまから何秒後か
  function burst(o: { type?: BiquadFilterType; f: number; f1?: number; q?: number; peak: number; dec: number; atk?: number; at?: number; pan?: number }) {
    if (!ctx || !out || !noise2 || busy >= 10) return;
    const t = ctx.currentTime + (o.at || 0), atk = o.atk || 0;
    const s = ctx.createBufferSource(); s.buffer = noise2;
    const fl = ctx.createBiquadFilter(); fl.type = o.type || 'bandpass'; fl.Q.value = o.q ?? 1;
    fl.frequency.setValueAtTime(o.f, t);
    if (o.f1) fl.frequency.exponentialRampToValueAtTime(o.f1, t + atk + o.dec);
    const g = ctx.createGain();
    if (atk) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(o.peak, t + atk); g.gain.exponentialRampToValueAtTime(0.0001, t + atk + o.dec); } else env(g, o.peak, o.dec, t);
    s.connect(fl); fl.connect(g);
    oneShot(s, toOut(g, o.pan));
    s.start(t, Math.random(), atk + o.dec + 0.03);
  }
  // 発振器の短い音。f → f1 へ高さを動かせる
  function ping(type: OscillatorType, f: number, peak: number, dec: number, at = 0, pan?: number, f1 = 0) {
    if (!ctx || !out || busy >= 10) return;
    const t = ctx.currentTime + at;
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dec);
    const g = ctx.createGain();
    env(g, peak, dec, t);
    o.connect(g);
    oneShot(o, toOut(g, pan));
    o.start(t); o.stop(t + dec + 0.03);
  }
  // ガラスの倍音の混ざり方: 4次元の向き(3つの角)から。向きが回ると、鳴る倍音が入れ替わる
  function glassW(ex: Ex, t: number): number[] {
    const a = ex ? ex[3] : t * 0.3, b = ex ? ex[4] : 0.4 + t * 0.19, c = ex ? ex[5] : t * 0.08;
    const w = (x: number) => 0.12 + 0.88 * Math.pow(0.5 + 0.5 * Math.cos(x), 1.5);
    return [w(a), w(b + 1.3), w(a - b + 2.6), w(a + b + c + 4.1)];
  }
  // 網の糸: 曲率 c の円の糸を弾く(大きい円 = 低く長い、小さい円 = 高く短い)。bright で、弾く強さ(倍音)
  function strum(ci: number, peak: number, bright: number, pan: number | undefined, at = 0, damp = 1) {
    const c = CURV[Math.max(0, Math.min(CURV.length - 1, ci))], f = NET_F * c, dec = (0.08 + 0.42 / Math.sqrt(c)) * damp;
    ping('triangle', f, peak, dec, at, pan);
    if (bright > 0.25 && busy < 6) ping('sine', f * 3.01, peak * 0.7 * bright, dec * 0.45, at, pan); // 強く弾くと、倍音が立つ
    burst({ type: 'bandpass', f: Math.min(7000, f * 4 * (1 + bright)), q: 1.2, peak: peak * (0.4 + 1.6 * bright), dec: 0.012, at, pan });
  }
  // 指の位置 → その辺りの円(同じ所は、同じ高さ)。大きい円が多い
  function netAt(x: number, y: number, salt: number) {
    let h = (Math.floor(x * 7) * 73856093) ^ (Math.floor(y * 13) * 19349663) ^ (salt * 83492791);
    h = (h >>> 0) % 997;
    return Math.floor(Math.pow(h / 997, 1.5) * CURV.length);
  }
  // 落ちる「こと」(クライン)。up で、上がる(逆に湧き出す時)
  function knock(peak: number, pan: number | undefined, up = false) {
    burst({ type: 'bandpass', f: up ? 420 : 880, f1: up ? 880 : 400, q: 7, peak: peak * 6, dec: 0.085, pan });
    burst({ type: 'lowpass', f: 1400, q: 0.7, peak: peak * 0.5, dec: 0.014, pan });
  }
  // 機材の小さな刻み(歯)
  const tick = (peak: number, pan: number | undefined, at = 0, f = 4300) => burst({ type: 'bandpass', f, q: 3.5, peak, dec: 0.011, at, pan });

  // ---- 後半の場面: 常駐の音(触っている間と、ひとりでに鳴る山の間だけ生きている)
  function retire(v: Vox, t: number) {
    v.g.gain.setTargetAtTime(0, t, 0.05); // ぶつ切りにしない(0.05秒で消える)
    for (const s of v.src) { s.onended = () => { try { s.disconnect(); } catch { /* */ } }; try { s.stop(t + 0.4); } catch { /* */ } }
    const last = v.pan ?? v.g;
    setTimeout(() => { try { last.disconnect(); } catch { /* */ } }, 700);
  }
  function mkVox(kind: number, t: number): Vox | null {
    if (!ctx || !out) return null;
    const c = ctx;
    const g = c.createGain(); g.gain.value = 0;
    const pan = mkPan();
    if (pan) { g.connect(pan); pan.connect(out); } else g.connect(out);
    const src: AudioScheduledSourceNode[] = [];
    const nz = (buf: AudioBuffer | null = noise2) => { const s = loopNoise(buf)!; src.push(s); return s; };
    const osc = (type: OscillatorType, f: number) => { const o = c.createOscillator(); o.type = type; o.frequency.value = f; o.start(); src.push(o); return o; };
    const bq = (type: BiquadFilterType, f: number, q = 0.7) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
    const gn = (v: number) => { const x = c.createGain(); x.gain.value = v; return x; };
    let upd: Vox['upd'];
    let tail = 0.6; // 離してから、止めて捨てるまで(余韻の長さに合わせる)
    if (kind === 4) {
      // 焼けた紙: はぜる粒。速いほど、粒が詰まって明るい(回す速さと帯で)
      const s = nz(getCrackle()), hp = bq('highpass', 700), bp = bq('bandpass', 2400, 0.7);
      s.connect(hp); hp.connect(bp); bp.connect(g);
      upd = (act, v, vy, tt) => {
        const grit = 0.75 + 0.5 * Math.random();
        g.gain.setTargetAtTime(act ? (0.06 + 1.4 * Math.pow(v, 1.1)) * grit : 0, tt, act ? 0.02 : 0.12);
        bp.frequency.setTargetAtTime((1500 + 3800 * v) * (1 - 0.15 * vy), tt, 0.03);
        s.playbackRate.setTargetAtTime(0.7 + 0.8 * v, tt, 0.05);
      };
    } else if (kind === 5) {
      // 毛: 梳く。息のような広い雑音(ペンより高く、角がない)。速い時だけ、針の粒が混ざる
      const s = nz(), hp = bq('highpass', 1200), bp = bq('bandpass', 2600, 0.45), lp = bq('lowpass', 7500);
      const s2 = nz(getCrackle()), b2 = bq('bandpass', 5600, 2), g2 = gn(0);
      s.connect(hp); hp.connect(bp); bp.connect(lp); lp.connect(g);
      s2.playbackRate.value = 1.5; s2.connect(b2); b2.connect(g2); g2.connect(g);
      upd = (act, v, vy, tt) => {
        const vv = Math.pow(v, 1.1), grit = 0.86 + 0.28 * Math.random();
        g.gain.setTargetAtTime(act ? (0.012 + 0.23 * vv) * grit : 0, tt, act ? 0.05 : 0.14);
        bp.frequency.setTargetAtTime((2000 + 3200 * vv) * (1 - 0.15 * vy), tt, 0.05);
        lp.frequency.setTargetAtTime(4200 + 5000 * vv, tt, 0.05);
        g2.gain.setTargetAtTime(1.6 * v * v, tt, 0.05);
      };
    } else if (kind === 6) {
      // 植物: 茎のきしみ。のこぎり波の1周ごとの角が、木の共鳴を叩く(速いほど詰まる)。葉ずれを薄く
      const o = osc('sawtooth', 16), b1 = bq('bandpass', 640, 7), b2 = bq('bandpass', 1500, 6), g2 = gn(0.5);
      const s = nz(), b3 = bq('bandpass', 2600, 0.6), g3 = gn(0);
      o.connect(b1); o.connect(b2); b1.connect(g); b2.connect(g2); g2.connect(g);
      s.connect(b3); b3.connect(g3); g3.connect(g);
      upd = (act, v, vy, tt) => {
        const jit = 0.82 + 0.36 * Math.random(); // きしみは、等間隔にならない
        o.frequency.setTargetAtTime((14 + 62 * v) * jit, tt, 0.03);
        b1.frequency.setTargetAtTime(640 * (1 + 0.45 * v) * (1 - 0.1 * vy), tt, 0.05);
        b2.frequency.setTargetAtTime(1500 * (1 + 0.5 * v), tt, 0.05);
        g3.gain.setTargetAtTime(0.5 * v, tt, 0.05);
        g.gain.setTargetAtTime(act ? 0.04 + 0.6 * Math.pow(v, 0.75) : 0, tt, act ? 0.03 : 0.12);
      };
      tail = 0.7;
    } else if (kind === 7) {
      // 機材: 金属の細い擦れ。雑音を、鋭い共鳴2つ(と、ごく薄い高域)に通す
      const s = nz(), b1 = bq('bandpass', 3300, 16), b2 = bq('bandpass', 5100, 20), g2 = gn(0.7), hp = bq('highpass', 7000), g3 = gn(0.05);
      s.connect(b1); s.connect(b2); s.connect(hp); b1.connect(g); b2.connect(g2); g2.connect(g); hp.connect(g3); g3.connect(g);
      upd = (act, v, vy, tt) => {
        const grit = 0.7 + 0.6 * Math.random();
        g.gain.setTargetAtTime(act ? (0.02 + 0.85 * Math.pow(v, 1.15)) * grit : 0, tt, act ? 0.018 : 0.07);
        b1.frequency.setTargetAtTime(2900 * (1 + 0.3 * v) * (1 - 0.1 * vy), tt, 0.04);
        b2.frequency.setTargetAtTime(4500 * (1 + 0.32 * v), tt, 0.04);
        g3.gain.setTargetAtTime(0.02 + 0.05 * v, tt, 0.05);
      };
      tail = 0.5;
    } else if (kind === 8) {
      // 4次元: ガラスの縁を擦る。倍音4つの混ざり方が、4次元の向きで入れ替わる。離すと、鳴り残って消える
      const pg = GLASS.map((r, i) => { const o = osc('sine', GF0 * r), a = gn(0); o.connect(a); a.connect(g); return a; });
      const s = nz(), b = bq('bandpass', 6200, 1.2), gh = gn(0);
      s.connect(b); b.connect(gh); gh.connect(g);
      upd = (act, v, _vy, tt, ex) => {
        const w = glassW(ex, tt);
        pg.forEach((a, i) => a.gain.setTargetAtTime(GAMP[i] * w[i] * 0.5 * (1 + 0.8 * i * v), tt, 0.09)); // 速いほど、上の倍音が強い
        gh.gain.setTargetAtTime(0.1 * v, tt, 0.04);
        g.gain.setTargetAtTime(act ? 0.02 + 0.27 * v : 0, tt, act ? 0.07 : 0.75);
      };
      tail = 5;
    } else if (kind === 9) {
      // 管: 太いゴムの低い唸り。のこぎり波2つ(わずかに ずらす)を、共鳴つきの低域に通す。速いほど口が開き、わずかに張る
      const o1 = osc('sawtooth', 73), o2 = osc('sawtooth', 73.6), lp = bq('lowpass', 380, 3), hp = bq('highpass', 170); // 170Hz より下は絞る(携帯のスピーカーでは鳴らず、ヘッドホンでだけ重くなるので)
      const s = nz(), b = bq('bandpass', 430, 2), gs = gn(0);
      o1.connect(lp); o2.connect(lp); lp.connect(hp); hp.connect(g);
      s.connect(b); b.connect(gs); gs.connect(g);
      upd = (act, v, vy, tt) => {
        const f = 73 * (1 + 0.1 * v - 0.04 * vy) * (0.985 + 0.03 * Math.random()), grit = 0.82 + 0.36 * Math.random();
        o1.frequency.setTargetAtTime(f, tt, 0.04); o2.frequency.setTargetAtTime(f * 1.008, tt, 0.04);
        lp.frequency.setTargetAtTime(380 + 1300 * Math.pow(v, 1.2), tt, 0.05);
        gs.gain.setTargetAtTime(0.5 * v, tt, 0.05);
        g.gain.setTargetAtTime(act ? (0.012 + 0.15 * Math.pow(v, 1.2)) * grit : 0, tt, act ? 0.04 : 0.22);
      };
      tail = 1.4;
    } else {
      // クライン: 下がり続けて聞こえる息。細い帯4つ(1オクターブおき)を、潜った深さで下げて回す。端の帯は聞こえないので、切れ目が分からない
      const s = nz(), N = 4, F0 = 190;
      const bs = Array.from({ length: N }, () => { const b = bq('bandpass', 400, 24), a = gn(0); s.connect(b); b.connect(a); a.connect(g); return { b, a, q: -1 }; });
      upd = (act, v, _vy, tt, ex) => {
        const p = ex ? ex[2] : tt * 0.32; // 1周 潜るごとに、1オクターブ下がる
        bs.forEach((o, i) => {
          const q = ((((i - p) % N) + N) % N), f = F0 * Math.pow(2, q);
          if (o.q < 0 || Math.abs(q - o.q) > 1) o.b.frequency.setValueAtTime(f, tt); // 端(聞こえない所)で、反対の端へ飛ぶ
          else o.b.frequency.setTargetAtTime(f, tt, 0.03);
          o.q = q;
          o.a.gain.setTargetAtTime(Math.pow(Math.sin((Math.PI * q) / N), 2) * Math.pow(2, 1.3 * v * (q - 2)), tt, 0.03); // 速いほど、上の帯が強い(明るい)
        });
        g.gain.setTargetAtTime(act ? 0.3 + 1.9 * Math.pow(v, 1.1) : 0, tt, act ? 0.05 : 0.4);
      };
      tail = 2.6;
    }
    watch();
    return { kind, g, pan, src, tail, idle: t, upd };
  }
  // 場面に入った瞬間の、出来事の音(kind が1つ進んだ時に1回)
  function enter(kind: number, pn: number, t: number) {
    const au = (dur: number, fn: (u: number) => number) => { auK = kind; auT0 = t; auDur = dur; auFn = fn; };
    if (kind === 4) {
      // 紙が焼き切れる: 低い「ぼっ」と、燃え残りの ぱちぱち(2.4秒で消える)
      burst({ type: 'lowpass', f: 2600, f1: 320, q: 0.8, peak: 0.26, dec: 0.55 });
      au(2.4, (u) => 0.5 * Math.exp(-u * 3.2) * (1 - u));
    } else if (kind === 5) au(1.8, (u) => 0.16 * Math.sin(Math.PI * u)); // 毛が生えてくる: 薄い衣ずれが ふくらんで消える
    else if (kind === 6) au(2.2, (u) => 0.3 * Math.abs(Math.sin(Math.PI * 2 * u)) * (1 - u)); // 茎が立つ: きしみが2つ
    else if (kind === 7) au(2.2, (u) => 0.26 * Math.pow(Math.abs(Math.sin(Math.PI * 3 * u)), 0.7) * (1 - 0.5 * u)); // 稜線が引かれる: 金属を引っかく線が3本
    else if (kind === 8) GLASS.forEach((r, i) => ping('sine', GF0 * r, 0.05 * GAMP[i], 1.3 - i * 0.28)); // ガラスが1つ鳴る
    else if (kind === 9) {
      // 管が伸びる: ゴムが引き伸ばされる(低い音が、せり上がって張る)
      if (!ctx || !out || busy >= 10) return;
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(50, t); o.frequency.exponentialRampToValueAtTime(73, t + 1.5);
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 4; lp.frequency.setValueAtTime(300, t); lp.frequency.exponentialRampToValueAtTime(900, t + 1.5);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.085, t + 1.2); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.0);
      o.connect(lp); lp.connect(g); oneShot(o, toOut(g, undefined));
      o.start(t); o.stop(t + 2.05);
    } else if (kind === 10) {
      for (let i = 0; i < 8; i++) ping('sine', 2400 * Math.pow(2, 1.7 * Math.random()), 0.04 + 0.045 * Math.random(), 0.04 + 0.08 * Math.random(), 0.05 + 1.3 * Math.pow(i / 8, 1.4) + 0.05 * Math.random(), (Math.random() - 0.5) * 1.4); // 粒が散る
    } else if (kind === 11) {
      // 網が現れる(大きな円から): 糸が3本、短く
      strum(0, 0.1, 0.2, -0.3, 0.02, 0.6); strum(1, 0.08, 0.2, 0.3, 0.45, 0.6); strum(2, 0.06, 0.2, 0, 0.78, 0.6);
    } else if (kind === 12) knock(0.16, pn);
  }
  // ひとりでに起きる出来事(morph.ts から渡された状態の変わり目で鳴らす)
  function events(kind: number, ex: number[], pn: number, fresh: boolean) {
    const car = ex[0] > 0.5 ? 1 : 0, gk = ex[1], kf = ex[2];
    if (fresh && kind === 7 && car !== pCar) {
      if (car) for (let i = 0; i < 8; i++) tick(0.2 - i * 0.012, pn * 0.5, 0.03 + 0.062 * Math.pow(i, 1.22), 3900 + 130 * i); // 機材が入れ替わる: 歯車の刻みが、間を広げながら8つ
      else { tick(0.34, 0, 0, 2900); burst({ type: 'bandpass', f: 1300, q: 5, peak: 0.36, dec: 0.03 }); } // 組み上がった: 掛け金
    }
    if (fresh && kind === 11 && Math.abs(gk - pGk) < 0.3) {
      const a = Math.floor(gk * 3), b = Math.floor(pGk * 3); // 1段 = 深さの 1/3(ひとりでには、約2.3秒に1回)
      if (a > b) strum(0, 0.11, 0.3, 0, 0, 1.15); else if (a < b) strum(2, 0.09, 0.3, 0, 0, 1.0); // 潜る: いちばん太い糸。戻る: 少し高い糸
    }
    if (fresh && kind === 12 && Math.abs(kf - pKf) < 0.6 && Math.floor(kf) !== Math.floor(pKf)) knock(0.14, pn, kf < pKf); // 1周(入れ子が1つ重なる)ごとに
    pCar = car; pGk = gk; pKf = kf;
  }

  return {
    get on() {
      return on;
    },
    // 音を出す / 止める。出すときは、押した操作の中で呼ぶ。
    set(v: boolean) {
      on = v;
      if (v) {
        init();
        ctx?.resume();
      } else if (ctx) {
        // 止める: 鳴っている常駐の音を消し、少しして 音の処理そのものを止める(「音なし」の間は、何も回さない)
        hush(ctx.currentTime);
        lastKind = -1;
        const c = ctx;
        setTimeout(() => { if (!on && ctx === c) c.suspend().catch(() => { /* */ }); }, 500);
      }
    },
    // 触れた: 短い「ポン」。level(0〜1)が高いほど、最大で半音4つぶん高い。
    pon(level: number) {
      if (!on) return;
      const f = 392 * Math.pow(2, (4 * Math.max(0, Math.min(1, level))) / 12);
      tone(Math.random() < 0.5 ? 'sine' : 'triangle', f, 0.16, 0.16);
      tone('sine', f * 2, 0.03, 0.08);
    },
    // はじいた: テープごとに決まった音程(5音の並び)。
    pluck(col: number) {
      if (!on) return;
      const semi = [0, 2, 4, 7, 9][((col % 5) + 5) % 5] + 12 * Math.floor(col / 5);
      const f = 196 * Math.pow(2, semi / 12);
      tone('triangle', f, 0.2, 0.34);
      tone('sine', f * 2.01, 0.05, 0.18);
    },
    // つかんだ: キースイッチのような短い雑音。
    click() {
      if (!on || !ctx || !out || !noise) return;
      const t = ctx.currentTime;
      const s = ctx.createBufferSource();
      s.buffer = noise;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 2300;
      bp.Q.value = 1.3;
      const g = ctx.createGain();
      env(g, 0.22, 0.035, t);
      s.connect(bp);
      bp.connect(g);
      g.connect(out);
      s.start(t, Math.random() * 0.5, 0.06);
    },
    // 引いた量(0〜1)。半音の段が変わったときだけ、階段の音を1つ鳴らす。
    climb(value: number) {
      if (!on) return;
      const step = Math.round(Math.max(0, Math.min(1, value)) * 24);
      if (step === lastStep) return;
      lastStep = step;
      if (!step) return;
      const f = 82 * Math.pow(2, step / 12);
      tone('square', f, 0.05, 0.07, Math.max(260, f * 3.2));
      tone('sine', f, 0.07, 0.09);
    },
    // なぞりの音: 毎フレーム呼ぶ。kind: 0 なし / 1 ペン / 2 墨 / 3 板 / 4〜12 後半の場面(冒頭の説明)。down: 指が触れている。v: なぞる速さ(0〜1)。x: 指の左右(0〜1)。vy: 縦の向き(-1 上〜1 下)。nm: 板の節の形
    // ex(省いてよい): 場面の状態 [機材が入れ替わり中(0/1), 網の深さ, クラインの深さ, rot4[0], rot4[1], rot4[2], 指の縦(0〜1)]。省くと、ひとりでに起きる出来事の音が鳴らない(なぞり・押した音は鳴る)
    rub(kind: number, down: boolean, v: number, x: number, vy: number, nm: number[], ex?: number[]) {
      if (!on || !ctx) return;
      const t = ctx.currentTime;
      const pn = Math.max(-0.8, Math.min(0.8, (x - 0.5) * 1.4));
      if (((kind === 1 || kind === 2) && down) || pen) {
        ensurePen();
        if (pen) {
          const live = (kind === 1 || kind === 2) && down;
          const wet = kind === 2;
          const vv = Math.pow(Math.max(0, Math.min(1, v)), 1.15);
          const grit = 0.72 + 0.56 * Math.random(); // 紙の目: 毎フレーム ばらつく
          const gain = live ? (wet ? 0.03 + 0.34 * vv : 0.02 + 0.3 * vv) * grit : 0;
          pen.g.gain.setTargetAtTime(gain, t, live ? 0.018 : 0.07);
          const up = 1 - 0.15 * Math.max(-1, Math.min(1, vy)); // 上へ払うと、少し明るい
          pen.bp.frequency.setTargetAtTime((wet ? 260 + 1100 * vv : 700 + 3800 * vv) * up, t, 0.03);
          pen.bp.Q.setTargetAtTime(wet ? 1.4 : 0.8, t, 0.05);
          pen.lp.frequency.setTargetAtTime(wet ? 2200 : 9000, t, 0.05);
          if (pen.pan) pen.pan.pan.setTargetAtTime(pn, t, 0.03);
          // 鳴りやんで 1.5秒たったら、止めて捨てる(次に触った時に作り直す)
          if (live) pen.idle = t;
          else if (t - pen.idle > 1.5) dropPen(t);
        }
      }
      if ((kind === 3 && down) || plate) {
        const f0 = plateF(nm[0] || 2, nm[1] || 3);
        ensurePlate(f0);
        if (plate) {
          const live = kind === 3 && down;
          const vv = Math.max(0, Math.min(1, v));
          if (Math.abs(plate.f0 - f0) > 0.5) { plate.f0 = f0; plate.osc.forEach((o, i) => o.frequency.setTargetAtTime(f0 * RATIO[i], t, 0.12)); }
          plate.g.gain.setTargetAtTime(live ? 0.015 + 0.2 * vv : 0, t, live ? 0.06 : 0.9); // 離すと、鳴り残って消える
          plate.hiss.gain.setTargetAtTime(live ? 0.07 * vv : 0, t, live ? 0.03 : 0.15);
          if (plate.pan) plate.pan.pan.setTargetAtTime(pn, t, 0.05);
          // 余韻が消えきったら(離して 7秒)、止めて捨てる
          if (live) plate.idle = t;
          else if (t - plate.idle > 7) dropPlate(t);
        }
      }
      // ---- 後半の場面(kind 4〜12)
      const fresh = t - lastRubT < 1.5; // 続けて呼ばれている(音を入れた直後・別のタブから戻ってきた直後は、出来事の音を鳴らさない。場面の切り替えで1コマ詰まっても鳴るよう、1.5秒まで許す)
      const k2 = kind >= 4 && kind <= 12 ? kind : 0;
      if (vox && vox.kind !== k2) { retire(vox, t); vox = null; } // 場面が替わったら、前の場面の音は 短く消える
      if (kind !== lastKind) {
        if (auK && auK !== kind) auK = 0;
        if (fresh && kind === lastKind + 1 && k2) enter(kind, pn, t);
        lastKind = kind;
      }
      if (ex) events(kind, ex, pn, fresh);
      const y = ex && ex.length > 6 ? ex[6] : lastY;
      const vv = clamp01(v), cvy = Math.max(-1, Math.min(1, vy));
      const auV = auK === k2 && k2 && auFn && t < auT0 + auDur ? auFn((t - auT0) / auDur) : 0; // ひとりでに鳴る分
      if (k2 && k2 !== 10 && k2 !== 11) {
        const act = down || auV > 0.003;
        if (!vox && act) vox = mkVox(k2, t);
        if (vox) {
          vox.upd(act, Math.max(down ? vv : 0, auV), cvy, t, ex);
          if (vox.pan) vox.pan.pan.setTargetAtTime(down ? pn : 0, t, 0.04);
          if (act) vox.idle = t;
          else if (t - vox.idle > vox.tail) { retire(vox, t); vox = null; } // 鳴りやんだら、止めて捨てる
        }
      }
      // なぞった距離(画面の幅を1として)で鳴らすもの
      const dtc = Math.min(0.1, Math.max(0, t - lastRubT));
      if (down && wasDown) trav += Math.hypot(x - lastX, (y - lastY) * 2); else trav = 0;
      if (down && k2 === 7 && trav > 0.07) { trav = 0; tick(0.07 + 0.16 * vv, pn, 0, 3600 + 1800 * vv); } // 機材: ダイヤルの歯
      if (down && k2 === 11 && trav > 0.06 && t - lastPluck > 0.085 && busy < 8) {
        // 網: 糸を1本 弾く。その場所の円の大きさで高さ。速いほど強く、短く(重ならないように)
        trav = 0; lastPluck = t;
        strum(netAt(x, y, Math.floor((ex ? ex[1] : 0) * 3)), 0.07 + 0.26 * vv, vv, pn, 0, 1 - 0.45 * vv);
      }
      if (down && k2 === 10) {
        // 銀河: まばらな高い粒。速いほど、数が増えて高い
        const n = Math.floor((2.5 + 30 * vv) * dtc + Math.random());
        for (let i = 0; i < n && busy < 7; i++) ping('sine', Math.min(9500, 1900 * Math.pow(2, 1.0 * vv + 1.5 * Math.random())), (0.11 + 0.32 * Math.random()) * (0.3 + 0.7 * vv), 0.03 + 0.08 * Math.random(), dtc * Math.random(), pn + (Math.random() - 0.5) * 0.8);
      }
      wasDown = down; lastX = x; lastY = y; lastRubT = t; lastEx = ex;
    },
    // 押した瞬間: 紙(1・2)は軽く叩いた音、板(3)は指で弾いた音。4〜12 は、その場面の物を 軽く叩く・弾く音。y(省いてよい): 指の縦(0〜1)
    tap(kind: number, x: number, nm: number[], y?: number) {
      if (!on || !ctx || !out || !noise) return;
      const t = ctx.currentTime;
      if (kind === 3) {
        const f0 = plateF(nm[0] || 2, nm[1] || 3);
        RATIO.forEach((r, i) => tone(i === 0 ? 'triangle' : 'sine', f0 * r, 0.09 * AMP[i], 1.1 - i * 0.15));
        return;
      }
      if (kind >= 4) {
        const pn = panOf(x), yy = y ?? lastY;
        if (kind === 4) { burst({ type: 'highpass', f: 1800, peak: 0.14, dec: 0.014, pan: pn }); burst({ type: 'lowpass', f: 900, peak: 0.16, dec: 0.03, at: 0.036, pan: pn }); } // 焦げた紙が ぱちっと割れる
        else if (kind === 5) { burst({ type: 'lowpass', f: 480, peak: 0.8, dec: 0.07, pan: pn }); burst({ type: 'bandpass', f: 3000, q: 0.5, peak: 0.07, dec: 0.45, atk: 0.1, pan: pn }); } // 毛を ぽふっと押す → 波が広がる衣ずれ
        else if (kind === 6) { ping('sine', 392, 0.16, 0.07, 0, pn, 330); ping('sine', 941, 0.065, 0.04, 0, pn); burst({ type: 'lowpass', f: 1200, peak: 0.18, dec: 0.012, pan: pn }); } // 茎を こつっと弾く
        else if (kind === 7) { tick(0.5, pn, 0, 3200); tick(0.36, pn, 0.055, 2600); ping('sine', 2700, 0.035, 0.03, 0, pn); } // シャッターのような2つの刻み
        else if (kind === 8) { const w = glassW(lastEx, t); GLASS.forEach((r, i) => ping('sine', GF0 * r, 0.11 * GAMP[i] * (0.3 + 0.7 * w[i]), 1.0 - i * 0.2, 0, pn)); burst({ type: 'highpass', f: 5000, peak: 0.08, dec: 0.006, pan: pn }); } // ガラスを爪で
        else if (kind === 9) {
          // 太いゴムを弾く: 低い のこぎり波。口が すぐ閉じる
          if (busy >= 10) return;
          const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(78, t); o.frequency.exponentialRampToValueAtTime(72, t + 0.3);
          const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 3; lp.frequency.setValueAtTime(1500, t); lp.frequency.exponentialRampToValueAtTime(240, t + 0.22);
          const g = ctx.createGain(); env(g, 0.18, 0.5, t);
          o.connect(lp); lp.connect(g); oneShot(o, toOut(g, pn));
          o.start(t); o.stop(t + 0.55);
        } else if (kind === 10) { for (let i = 0; i < 6; i++) ping('sine', 2200 * Math.pow(2, 1.8 * Math.random()), 0.16 - 0.018 * i, 0.04 + 0.07 * Math.random(), i ? 0.03 + 0.3 * Math.pow(i / 6, 1.3) : 0, pn + (Math.random() - 0.5) * 0.7); } // 塵を はじく: 粒が6つ、ばらけて
        else if (kind === 11) { lastPluck = t; strum(netAt(x, yy, Math.floor((lastEx ? lastEx[1] : 0) * 3)), 0.17, 0.6, pn); } // その場所の円の糸
        else if (kind === 12) knock(0.3, pn);
        lastX = x; lastY = yy;
        return;
      }
      if (kind !== 1 && kind !== 2) return;
      const s = ctx.createBufferSource();
      s.buffer = noise;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = kind === 2 ? 700 : 1500;
      const g = ctx.createGain();
      env(g, 0.2, 0.05, t);
      const pan = mkPan();
      s.connect(lp); lp.connect(g);
      if (pan) { pan.pan.value = Math.max(-0.8, Math.min(0.8, (x - 0.5) * 1.4)); g.connect(pan); pan.connect(out); } else g.connect(out);
      s.start(t, Math.random() * 0.5, 0.08);
    },
    // 確認用(?sfxrec): 出ている音の流れ
    monitor() {
      return mon ? mon.stream : null;
    },
    // 確認用: いま生きている常駐の音(pen / plate / 後半の場面の kind)、鳴っている短い音の数、音の処理が動いているか
    dbg() {
      return { pen: !!pen, plate: !!plate, vox: vox ? vox.kind : 0, busy, state: ctx ? ctx.state : 'none' };
    },
    dispose() {
      if (wd) { clearInterval(wd); wd = 0; }
      ctx?.close();
      ctx = null;
      pen = null;
      plate = null;
      vox = null;
      on = false;
    },
  };
}
