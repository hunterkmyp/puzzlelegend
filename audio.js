// 소리 엔진: 악기를 미리 만들어 두고 악보를 연주하는 배경음악 + 표본과 합성음을 겹친 효과음
window.PLAudio = (function () {
  const VOL_KEY = "pl_melis_audio_v1";
  let ctx = null, master, bgmBus, duckBus, sfxBus, revIn, sfxRev;
  let muted = false, bgmVol = 0.55, sfxVol = 0.8;
  try {
    const s = JSON.parse(localStorage.getItem(VOL_KEY) || "{}");
    if (typeof s.muted === "boolean") muted = s.muted;
    if (typeof s.bgmVol === "number") bgmVol = Math.min(1, Math.max(0, s.bgmVol));
    if (typeof s.sfxVol === "number") sfxVol = Math.min(1, Math.max(0, s.sfxVol));
  } catch {}
  function save() { try { localStorage.setItem(VOL_KEY, JSON.stringify({ muted, bgmVol, sfxVol })); } catch {} }

  // ===== 악보 =====
  const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function midi(n) {
    const m = /^([A-G])([#b]?)(-?\d)$/.exec(n);
    return NOTE[m[1]] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0) + (Number(m[3]) + 1) * 12;
  }
  // 화음 이름 → 근음(0~11)과 구성음 간격
  function chord(name) {
    const m = /^([A-G])([#b]?)(m|5|)$/.exec(name);
    const root = (NOTE[m[1]] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0) + 12) % 12;
    return { root, iv: m[3] === "m" ? [0, 3, 7] : m[3] === "5" ? [0, 7, 12] : [0, 4, 7] };
  }
  const T = (bpm, chords, notes, o) => Object.assign({ bpm, chords: chords.split(" ").map(chord), notes }, o);

  // 모든 곡은 16마디. 제목 곡의 첫 네 음(레-라-레-미)이 멜리스 주제이고 보스 곡에서 빠르게 돌아옵니다.
  const TRACKS = {
    title: T(84, "Dm Bb F C Dm Bb Gm A Bb C Dm F Gm Bb A Dm",
      "D5:2 A4:1 D5:1|F5:2 E5:1 D5:1|C5:3 A4:1|G4:2 C5:1 E5:1|D5:2 A4:1 D5:1|F5:2 G5:1 F5:1|G5:2 F5:1 D5:1|E5:3 C#5:1|F5:1.5 G5:.5 F5:1 D5:1|E5:1.5 F5:.5 E5:1 C5:1|D5:1 F5:1 A5:2|C6:1 A5:1 F5:2|Bb5:2 A5:1 G5:1|F5:1.5 E5:.5 F5:1 D5:1|E5:2 C#5:1 E5:1|D5:4",
      { lead: ["horn", "flute"], comp: "harp", pad: "strings", bass: "long", drum: "slow", scale: "D5 F5 G5 A5 C6 D6 F6 G6 A6 C7" }),
    map: T(100, "Dm C G Dm F C Gm A Dm C G Dm Bb F Gm A",
      "A4:1 D5:1 E5:1 F5:1|E5:2 C5:2|D5:1 B4:1 G4:1 B4:1|A4:4|F5:1 E5:1 F5:1 A5:1|G5:2 E5:2|F5:1 D5:1 Bb4:1 D5:1|C#5:2 E5:2|r:4|r:4|r:4|r:4|D5:1 F5:1 Bb5:1 A5:1|A5:2 F5:2|G5:1 F5:1 D5:1 G5:1|E5:3 r:1",
      { lead: ["flute", "pluck"], comp: "walk", pad: "choir", bass: "soft", drum: "walk", scale: "D5 F5 G5 A5 C6 D6 F6 G6 A6 C7" }),
    act1: T(124, "F C Dm Bb F C Bb C Dm Am Bb F Gm C F F",
      "C5:.5 F5:.5 A5:1 G5:.5 F5:.5 A5:1|G5:.5 E5:.5 C5:1 D5:.5 E5:.5 G5:1|F5:.5 D5:.5 A4:1 D5:.5 F5:.5 A5:1|Bb5:1 A5:.5 G5:.5 F5:1 D5:1|C5:.5 F5:.5 A5:1 C6:1 A5:1|G5:.5 A5:.5 G5:.5 E5:.5 C5:2|D5:.5 F5:.5 Bb5:1 A5:.5 G5:.5 F5:1|G5:2 E5:1 C5:1|A5:1.5 F5:.5 D5:1 F5:1|E5:1.5 C5:.5 A4:1 C5:1|D5:.5 F5:.5 Bb5:1 A5:1 G5:1|A5:1 F5:1 C5:2|G5:.5 A5:.5 Bb5:1 A5:.5 G5:.5 D5:1|E5:.5 G5:.5 C6:1 Bb5:.5 G5:.5 E5:1|F5:1 A5:.5 G5:.5 F5:1 C5:1|F5:3 r:1",
      { lead: ["flute", "horn"], comp: "strum", pad: "strings", bass: "bounce", drum: "march", scale: "F5 G5 A5 C6 D6 F6 G6 A6 C7 D7" }),
    act2: T(116, "Am G F E Am G F G C G Am Em F Dm E Am",
      "A4:.5 C5:.5 E5:1 D5:.5 C5:.5 E5:1|D5:.5 B4:.5 G4:1 B4:.5 D5:.5 G5:1|F5:.5 E5:.5 C5:1 A4:.5 C5:.5 F5:1|E5:2 G#4:1 B4:1|A4:.5 C5:.5 E5:1 A5:1 G5:.5 E5:.5|D5:.5 E5:.5 G5:1 D5:.5 B4:.5 G4:1|A4:.5 C5:.5 F5:1 E5:.5 D5:.5 C5:1|D5:2 B4:1 G4:1|E5:1.5 G5:.5 E5:1 C5:1|D5:1.5 G5:.5 D5:1 B4:1|C5:.5 D5:.5 E5:1 A5:1 E5:1|G5:1 E5:1 B4:2|F5:.5 G5:.5 A5:1 G5:.5 F5:.5 C5:1|D5:.5 E5:.5 F5:1 E5:.5 D5:.5 A4:1|B4:.5 C5:.5 D5:1 E5:1 G#5:1|A5:3 r:1",
      { lead: ["pluck", "flute"], comp: "strum", pad: "strings", bass: "bounce", drum: "frame", scale: "A4 C5 D5 E5 G5 A5 C6 D6 E6 G6" }),
    act3: T(130, "E5 F E5 Dm E5 F G F Am G F E5 F G E5 E5",
      "E4:1 B4:1 A4:.5 G4:.5 F4:1|A4:1 C5:1 B4:.5 A4:.5 F4:1|E4:1 B4:1 D5:.5 C5:.5 B4:1|A4:1.5 F4:.5 D4:2|E4:1 B4:1 E5:1 D5:.5 C5:.5|C5:1 A4:1 F4:1 A4:1|B4:1.5 C5:.5 D5:1 B4:1|C5:2 A4:2|E5:2 D5:.5 C5:.5 A4:1|D5:2 C5:.5 B4:.5 G4:1|C5:2 B4:.5 A4:.5 F4:1|B4:3 r:1|F4:.5 A4:.5 C5:1 F5:1 E5:1|G4:.5 B4:.5 D5:1 G5:1 F5:1|E5:1 D5:.5 C5:.5 B4:1 F4:1|E4:3 r:1",
      { lead: ["horn", "pluck"], comp: "pulse", pad: "choir", bass: "drive", drum: "taiko", scale: "E5 G5 A5 B5 D6 E6 G6 A6 B6 D7" }),
    act4: T(112, "Bm G D A Bm G Em A G A D Bm Em G A A",
      "F#5:1.5 E5:.5 D5:1 B4:1|D5:1.5 E5:.5 G5:2|F#5:1 A5:1 F#5:1 D5:1|E5:3 C#5:1|D5:1 F#5:1 B5:2|A5:1.5 G5:.5 D5:2|G5:1 F#5:1 E5:1 B4:1|C#5:2 A4:1 C#5:1|D5:.5 G5:.5 B5:1 A5:.5 G5:.5 D5:1|E5:.5 A5:.5 C#6:1 B5:.5 A5:.5 E5:1|F#5:1 A5:1 D6:2|C#6:1 B5:1 F#5:2|G5:1.5 F#5:.5 E5:1 G5:1|B5:1.5 A5:.5 G5:1 D5:1|E5:2 A5:1 G5:1|E5:2 C#5:2",
      { lead: ["bell", "flute"], comp: "harp8", pad: "choir", bass: "soft", drum: "water", scale: "B4 D5 E5 F#5 A5 B5 D6 E6 F#6 A6" }),
    act5: T(134, "Cm Ab Fm G Cm Ab Bb G Ab Bb Cm Eb Fm Ab G G",
      "C5:1.5 D5:.5 Eb5:1 G5:1|Ab5:1.5 G5:.5 Eb5:1 C5:1|F5:1.5 Eb5:.5 C5:1 Ab4:1|B4:2 D5:1 G4:1|C5:1 Eb5:1 G5:1 C6:1|Bb5:1 Ab5:1 Eb5:2|D5:1 F5:1 Bb5:1 Ab5:1|G5:3 F5:1|Eb5:1 C5:.5 Eb5:.5 Ab5:2|F5:1 D5:.5 F5:.5 Bb5:2|G5:1 Eb5:.5 G5:.5 C6:2|Bb5:1 G5:1 Eb5:2|C6:1.5 Ab5:.5 F5:1 Ab5:1|C6:1.5 Bb5:.5 Ab5:1 Eb5:1|D5:1 F5:1 G5:1 B5:1|G5:3 r:1",
      { lead: ["strings", "horn"], comp: "ostinato", pad: "choir", bass: "drive", drum: "march", scale: "C5 Eb5 F5 G5 Bb5 C6 Eb6 F6 G6 Bb6" }),
    boss: T(146, "Dm Dm Bb A Dm F Gm A Bb C Dm A Gm Bb A A",
      "D5:1 A4:.5 D5:.5 F5:1 E5:.5 D5:.5|A5:2 F5:1 D5:1|Bb5:1.5 A5:.5 F5:1 D5:1|C#5:1 E5:1 A5:2|D5:1 A4:.5 D5:.5 F5:1 A5:1|C6:1.5 A5:.5 F5:1 C5:1|D6:1 Bb5:1 G5:1 Bb5:1|A5:3 G5:1|F5:.5 G5:.5 F5:.5 D5:.5 Bb4:1 D5:1|G5:.5 A5:.5 G5:.5 E5:.5 C5:1 E5:1|A5:.5 Bb5:.5 A5:.5 F5:.5 D5:1 F5:1|E5:1 C#5:1 A4:2|Bb5:1 G5:.5 A5:.5 Bb5:1 D6:1|F5:1 D5:.5 F5:.5 Bb5:2|A5:1 G5:.5 F5:.5 E5:1 C#5:1|A4:2 E5:1 A5:1",
      { lead: ["horn", "strings"], comp: "ostinato", pad: "choir", bass: "drive", drum: "war", scale: "D5 F5 G5 A5 C6 D6 F6 G6 A6 C7" })
  };
  Object.values(TRACKS).forEach((t) => {
    t.bars = t.notes.split("|").map((b) => {
      let p = 0;
      return b.trim().split(/\s+/).map((x) => {
        const [n, d] = x.split(":"); const e = { p, d: Number(d), m: n === "r" ? null : midi(n) }; p += e.d; return e;
      });
    });
    t.scaleHz = t.scale.split(" ").map((n) => 440 * Math.pow(2, (midi(n) - 69) / 12));
  });

  // 16분음표 16칸. X 세게 / x 약하게
  const DRUMS = {
    slow:  { taiko: "X.......x.......", cym: "................", shaker: "................" },
    walk:  { frame: "X.....x.x.....x.", shaker: "..x...x...x...x." },
    march: { taiko: "X.......X.......", snare: "x..xX.x.x..xX.xx", shaker: "x.x.x.x.x.x.x.x." },
    frame: { frame: "X..x..x.X..x..x.", shaker: "x.xxx.xxx.xxx.xx", taiko: "X...............", stick: "....x.......x..." },
    taiko: { taiko: "X..X..x.X..x..X.", stick: "..x.x..x..x.x.xx", shaker: "x...x...x...x..." },
    water: { frame: "X.....x...x.....", shaker: "x.x.x.x.x.x.x.x.", taiko: "X..............." },
    war:   { taiko: "X..x..X.X..x..XX", snare: "....X..x....X.xx", shaker: "x.xxx.xxx.xxx.xx", stick: "..x...x...x...x." }
  };

  // ===== 악기 만들기 =====
  const SR = 24000, bank = {};
  function buf(sec, fill, rate = SR) {
    const n = Math.floor(sec * rate), b = ctx.createBuffer(1, n, rate), d = b.getChannelData(0);
    fill(d, n, rate);
    let pk = 0; for (let i = 0; i < n; i++) { const a = Math.abs(d[i]); if (a > pk) pk = a; }
    if (pk > 0) for (let i = 0; i < n; i++) d[i] /= pk;
    const f = Math.min(n, Math.floor(rate * 0.03)); for (let i = 0; i < f; i++) d[n - 1 - i] *= i / f;
    return b;
  }
  const rnd = () => Math.random() * 2 - 1;
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  function additive(d, n, r, f, parts, vib, breath) {
    const tau = Math.PI * 2;
    parts.forEach(([mul, amp, det]) => {
      if (f * mul > r * 0.45) return;
      let ph = Math.random() * tau; const w = tau * f * mul * (1 + (det || 0)) / r;
      for (let i = 0; i < n; i++) {
        const t = i / r;
        ph += w * (1 + (vib ? Math.sin(tau * vib[0] * t) * vib[1] * Math.min(1, t * 2.2) : 0));
        d[i] += Math.sin(ph) * amp;
      }
    });
    if (breath) { let lp = 0, lp2 = 0; for (let i = 0; i < n; i++) { lp += (rnd() - lp) * 0.35; lp2 += (lp - lp2) * 0.1; d[i] += (lp - lp2) * breath; } }
  }
  function karplus(d, n, r, f, bright, damp) {
    const N = Math.max(2, Math.round(r / f)), line = new Float32Array(N); let lp = 0;
    for (let i = 0; i < N; i++) { lp += (rnd() - lp) * bright; line[i] = lp; }
    // 뜯는 위치에 따른 울림
    const pp = Math.floor(N * 0.18), src = line.slice(); for (let i = 0; i < N; i++) line[i] = src[i] - 0.7 * src[(i + pp) % N];
    let k = 0; for (let i = 0; i < n; i++) { const a = line[k], b = line[(k + 1) % N]; d[i] = a; line[k] = (a * 0.5 + b * 0.5) * damp; k = (k + 1) % N; }
  }
  const saw = (cut) => { const p = []; for (let h = 1; h <= 14; h++) p.push([h, (1 / h) * Math.exp(-h / cut), 0]); return p; };
  const spread = (parts, dets) => dets.flatMap((x) => parts.map(([m, a]) => [m, a, x]));
  const INST = {
    pluck:   { roots: [45, 52, 59, 66, 73, 80], sec: 1.5, make: (d, n, r, m) => karplus(d, n, r, hz(m), 0.62, 0.9965) },
    harp:    { roots: [50, 58, 66, 74, 82], sec: 2.0, make: (d, n, r, m) => karplus(d, n, r, hz(m), 0.3, 0.9985) },
    bass:    { roots: [31, 38, 45], sec: 1.6, make: (d, n, r, m) => { karplus(d, n, r, hz(m), 0.16, 0.9975); const w = Math.PI * 2 * hz(m) / r; for (let i = 0; i < n; i++) d[i] += Math.sin(w * i) * 0.5 * Math.exp(-i / r / 0.5); } },
    flute:   { roots: [67, 74, 81], sec: 3, hold: 1, att: 0.05, make: (d, n, r, m) => additive(d, n, r, hz(m), [[1, 1], [2, 0.32], [3, 0.14], [4, 0.04]], [5.2, 0.005], 0.16) },
    horn:    { roots: [57, 64, 71, 78], sec: 3, hold: 1, att: 0.07, make: (d, n, r, m) => additive(d, n, r, hz(m), [[1, 1], [2, 0.75], [3, 0.55], [4, 0.32], [5, 0.2], [6, 0.12], [7, 0.06]], [4.6, 0.003], 0.02) },
    strings: { roots: [50, 58, 66, 74, 81], sec: 3.2, hold: 1, att: 0.12, make: (d, n, r, m) => additive(d, n, r, hz(m), spread(saw(5).slice(0, 9), [-0.0045, 0.0005, 0.005]), [5.6, 0.003], 0) },
    choir:   { roots: [50, 59, 68], sec: 3.2, hold: 1, att: 0.3, make: (d, n, r, m) => { const f = hz(m), p = []; for (let h = 1; h < 12; h++) { const x = f * h; p.push([h, (Math.exp(-(((x - 520) / 260) ** 2)) + 0.55 * Math.exp(-(((x - 1000) / 220) ** 2)) + 0.1 / h)]); } additive(d, n, r, f, spread(p, [-0.004, 0.0035]), [4.9, 0.0045], 0.03); } },
    bell:    { roots: [67, 75, 83], sec: 2.4, make: (d, n, r, m) => { const f = hz(m), w = Math.PI * 2 / r; [[1, 1, 1.1], [2, 0.5, 0.8], [2.76, 0.35, 0.5], [5.4, 0.18, 0.2]].forEach(([k, a, t]) => { if (f * k < r * 0.45) for (let i = 0; i < n; i++) d[i] += Math.sin(w * f * k * i) * a * Math.exp(-i / r / t); }); } }
  };
  const HITS = {
    taiko: [0.9, (d, n, r) => { let ph = 0, lp = 0; for (let i = 0; i < n; i++) { const t = i / r; ph += Math.PI * 2 * (58 + 70 * Math.exp(-t * 26)) / r; lp += (rnd() - lp) * 0.12; d[i] = Math.sin(ph) * Math.exp(-t * 5.5) + lp * 1.6 * Math.exp(-t * 40); } }],
    frame: [0.5, (d, n, r) => { let ph = 0, lp = 0; for (let i = 0; i < n; i++) { const t = i / r; ph += Math.PI * 2 * (118 + 60 * Math.exp(-t * 40)) / r; lp += (rnd() - lp) * 0.3; d[i] = Math.sin(ph) * Math.exp(-t * 11) + lp * 0.9 * Math.exp(-t * 48); } }],
    snare: [0.28, (d, n, r) => { let lp = 0; for (let i = 0; i < n; i++) { const t = i / r, w = rnd(); lp += (w - lp) * 0.2; d[i] = (w - lp) * Math.exp(-t * 19) + Math.sin(Math.PI * 2 * 185 * t) * 0.55 * Math.exp(-t * 30); } }],
    shaker: [0.12, (d, n, r) => { let lp = 0; for (let i = 0; i < n; i++) { const t = i / r, w = rnd(); lp += (w - lp) * 0.55; d[i] = (w - lp) * Math.min(1, t * 140) * Math.exp(-t * 45); } }],
    stick: [0.12, (d, n, r) => { for (let i = 0; i < n; i++) { const t = i / r; d[i] = (Math.sin(Math.PI * 2 * 1150 * t) + 0.5 * Math.sin(Math.PI * 2 * 1730 * t)) * Math.exp(-t * 70); } }],
    cym: [2.2, (d, n, r) => { let lp = 0; for (let i = 0; i < n; i++) { const t = i / r, w = rnd(); lp += (w - lp) * 0.6; d[i] = (w - lp) * (Math.exp(-t * 2.2) + Math.exp(-t * 25) * 0.6); } }],
    noise: [1, (d, n) => { for (let i = 0; i < n; i++) d[i] = rnd(); }]
  };
  function voiceBuf(inst, m) {
    const I = INST[inst]; let best = 0;
    I.roots.forEach((r, i) => { if (Math.abs(r - m) < Math.abs(I.roots[best] - m)) best = i; });
    const k = inst + best;
    if (!bank[k]) bank[k] = buf(I.sec, (d, n, r) => I.make(d, n, r, I.roots[best]));
    // 줄 길이를 정수로 맞추며 생긴 음정 오차를 보정
    let real = hz(I.roots[best]);
    if (inst === "pluck" || inst === "harp" || inst === "bass") real = SR / (Math.max(2, Math.round(SR / real)) + 0.5);
    return [bank[k], hz(m) / real];
  }
  function hitBuf(k) { return bank["h_" + k] || (bank["h_" + k] = buf(HITS[k][0], HITS[k][1])); }

  // ===== 연결 =====
  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      build(new AC({ latencyHint: "interactive" }));
    }
    if (ctx.state === "running") stuck = 0;
    else if (!hidden) { if (!stuck) stuck = Date.now(); ctx.resume().then(() => { stuck = 0; }).catch(() => {}); }
    return ctx;
  }
  // 전화 등으로 끊긴 소리 장치가 2.5초 넘게 안 깨어나면 손댈 때 새로 만든다 (본 프로그램 창 안은 소리 끄기와 헷갈리므로 제외)
  let stuck = 0;
  function wake() {
    if (!ctx || hidden || ctx.state === "running" || !stuck || Date.now() - stuck < 2500 || window.__tltSound) return ensure();
    const old = ctx; ctx = null; song = null; stuck = 0; try { old.close().catch(() => {}); } catch {}
    return ensure();
  }
  let hidden = false;
  const G = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
  function build(c) {
    ctx = c;
    master = ctx.createDynamicsCompressor();
    master.threshold.value = -10; master.ratio.value = 5; master.attack.value = 0.004; master.release.value = 0.18; master.knee.value = 8;
    const out = G(0.9, ctx.destination); master.connect(out);
    duckBus = G(1, master); 
    // 폰 스피커에서도 가락이 또렷하도록 저음은 조금 줄이고 높은 소리는 조금 올림
    const lo = ctx.createBiquadFilter(), hi = ctx.createBiquadFilter(); lo.type = "lowshelf"; lo.frequency.value = 170; lo.gain.value = -4.5; hi.type = "highshelf"; hi.frequency.value = 2200; hi.gain.value = 4;
    lo.connect(hi); hi.connect(duckBus); bgmBus = G(0, lo); sfxBus = G(0, master);
    const ir = ctx.createBuffer(2, Math.floor(ctx.sampleRate * 1.7), ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let lp = 0; for (let i = 0; i < d.length; i++) { const t = i / d.length; lp += (rnd() - lp) * (0.55 - 0.4 * t); d[i] = lp * Math.pow(1 - t, 2.6); } }
    const conv = ctx.createConvolver(); conv.buffer = ir; revIn = G(1, conv); conv.connect(G(0.42, bgmBus));
    const conv2 = ctx.createConvolver(); conv2.buffer = ir; sfxRev = G(1, conv2); conv2.connect(G(0.32, sfxBus));
    applyVol();
  }
  function applyVol() {
    if (!ctx) return;
    const t = ctx.currentTime;
    bgmBus.gain.setTargetAtTime(muted ? 0 : bgmVol * bgmVol * 1.5, t, 0.04);
    sfxBus.gain.setTargetAtTime(muted ? 0 : sfxVol * sfxVol * 1.25, t, 0.02);
  }

  // ===== 연주 =====
  let song = null, timer = null, wanted = null, heat = 0;
  function play(s, inst, m, t, dur, vol, pan, wet) {
    const [b, rate] = voiceBuf(inst, m), I = INST[inst];
    const src = ctx.createBufferSource(); src.buffer = b; src.playbackRate.value = rate;
    const g = ctx.createGain(); src.connect(g);
    const len = b.duration / rate;
    if (I.hold) {
      const a = Math.min(I.att, dur * 0.4), rel = Math.min(0.25, dur * 0.5);
      const end = Math.min(dur, len - rel - 0.02);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a);
      g.gain.setValueAtTime(vol * 0.92, t + Math.max(a, end - 0.02)); g.gain.linearRampToValueAtTime(0, t + end + rel);
      src.start(t); src.stop(t + end + rel + 0.02);
    } else {
      const end = Math.min(len, Math.max(dur * 1.6, 0.35));
      g.gain.setValueAtTime(vol, t); g.gain.setTargetAtTime(0, t + end * 0.7, 0.09);
      src.start(t); src.stop(t + end + 0.3);
    }
    let node = g;
    if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); node = p; }
    node.connect(s.out); if (wet) { const w = ctx.createGain(); w.gain.value = wet; node.connect(w); w.connect(s.wet); }
  }
  function drum(s, k, t, vol) {
    const src = ctx.createBufferSource(); src.buffer = hitBuf(k); src.playbackRate.value = 0.97 + Math.random() * 0.06;
    const g = ctx.createGain(); g.gain.value = vol; src.connect(g); g.connect(s.out);
    if (k === "taiko" || k === "snare" || k === "cym") { const w = ctx.createGain(); w.gain.value = 0.3; g.connect(w); w.connect(s.wet); }
    src.start(t);
  }
  const VOL = { pluck: 0.34, harp: 0.3, bass: 0.33, flute: 0.22, horn: 0.2, strings: 0.17, choir: 0.12, bell: 0.2 };
  const DV = { taiko: 0.31, frame: 0.3, snare: 0.13, shaker: 0.05, stick: 0.07, cym: 0.12 };

  function scheduleBar(s) {
    const tr = s.tr, bar = s.bar % 16, pass = Math.floor(s.bar / 16), beat = 60 / tr.bpm, t0 = s.next, six = beat / 4;
    const ch = tr.chords[bar], hum = () => (Math.random() - 0.5) * 0.008;
    // 근음을 기준 음역 바로 위에 두고 화음을 위로 쌓기
    const root = (low) => low + (((ch.root - low) % 12) + 12) % 12;
    const deg = (low, i) => root(low) + ch.iv[i % 3] + 12 * Math.floor(i / 3);
    // 세 번째 바퀴 앞부분은 가락 없이 쉬어 가기 (보스 곡 제외)
    const rest = pass % 3 === 2 && bar < 8 && tr !== TRACKS.boss;
    const first = s.bar === 0;

    // 가락
    if (!rest) tr.bars[bar].forEach((e) => {
      if (e.m == null) return;
      const inst = tr.lead[pass % tr.lead.length], t = t0 + e.p * beat;
      play(s, inst, e.m, t + Math.abs(hum()), e.d * beat * 0.96, VOL[inst] * (e.p === 0 ? 1.08 : 0.95), 0.08, 0.5);
      // 두 번째 바퀴부터 화음 가락을 얹어 두텁게
      if (pass % 3 === 1 && e.d >= 1) {
        let h = null; for (let i = 8; i >= 0; i--) { const m = deg(50, i); if (m < e.m - 2) { h = m; break; } }
        const hi = tr.lead[(pass + 1) % tr.lead.length];
        if (h) play(s, hi, h, t, e.d * beat * 0.9, VOL[hi] * 0.42, -0.35, 0.5);
      }
    });
    // 깔리는 화음
    if (tr.pad) [0, 1, 2].forEach((i) => play(s, tr.pad, deg(52, i), t0, beat * 4, VOL[tr.pad] * (rest ? 0.8 : 0.55), (i - 1) * 0.5, 0.6));

    // 반주
    const pk = (i, st, v, inst = "pluck", low = 50) => play(s, inst, deg(low, i), t0 + st * six + Math.abs(hum()), six * 2, VOL[inst] * v, -0.28, 0.25);
    if (tr.comp === "harp") [0, 1, 2, 3, 4, 3, 2, 1].forEach((i, k) => pk(i, k * 2, k === 0 ? 0.8 : 0.55, "harp"));
    else if (tr.comp === "harp8") [0, 2, 3, 4, 5, 4, 3, 2, 0, 2, 4, 5, 6, 5, 4, 2].forEach((i, k) => pk(i, k, k % 4 === 0 ? 0.62 : 0.4, "harp"));
    else if (tr.comp === "walk") [0, 2, 1, 2, 3, 2, 1, 2].forEach((i, k) => pk(i, k * 2, k % 4 === 0 ? 0.85 : 0.55));
    else if (tr.comp === "strum") [0, 3, 4, 6, 8, 11, 12, 14].forEach((st) => { const v = st % 4 === 0 ? 0.55 : 0.36; [0, 1, 2, 3].forEach((i) => play(s, "pluck", deg(50, i), t0 + st * six + i * 0.009, six * 1.6, VOL.pluck * v * 0.62, -0.3, 0.2)); });
    else if (tr.comp === "pulse") [0, 3, 6, 8, 11, 14].forEach((st) => [0, 1].forEach((i) => pk(i, st, 0.62, "pluck", 40)));
    else if (tr.comp === "ostinato") [0, 0, 1, 0, 2, 0, 1, 0, 0, 0, 1, 0, 2, 0, 3, 1].forEach((i, k) => pk(i, k, k % 4 === 0 ? 0.7 : 0.42, "pluck", 50));

    // 저음
    const bs = (i, st, d, v) => play(s, "bass", deg(33, 0) + (i === 1 ? 7 : i === 2 ? 12 : 0), t0 + st * six, d * six, VOL.bass * v, 0, 0.05);
    ({ long: () => { bs(0, 0, 14, 0.9); bs(1, 12, 4, 0.5); }, soft: () => { bs(0, 0, 8, 0.9); bs(1, 8, 6, 0.65); }, bounce: () => { bs(0, 0, 4, 1); bs(1, 6, 2, 0.6); bs(0, 8, 4, 0.9); bs(1, 12, 3, 0.65); }, drive: () => { for (let k = 0; k < 8; k++) bs(k === 7 ? 1 : k === 3 ? 2 : 0, k * 2, 2, k % 2 ? 0.62 : 0.95); } })[tr.bass]();

    // 타악: 전투가 급해질수록(heat) 겹이 늘어남
    const D = DRUMS[tr.drum];
    Object.keys(D).forEach((k) => {
      if (rest && (k === "snare" || k === "stick")) return;
      const boost = k === "snare" || k === "stick" ? 0.75 + heat * 0.7 : 1;
      for (let i = 0; i < 16; i++) { const c = D[k][i]; if (c !== ".") drum(s, k, t0 + i * six + Math.abs(hum()) * 0.5, DV[k] * (c === "X" ? 1 : 0.55) * boost); }
    });
    if (heat > 0.6) [0, 1.5, 4, 5.5, 8, 9.5, 12, 13.5].forEach((i, n) => drum(s, "taiko", t0 + i * six, 0.2 * (n % 2 ? 0.6 : 1)));
    if (tr.drum !== "walk" && tr.drum !== "slow") {
      if (bar === 0 && !first) drum(s, "cym", t0, DV.cym);
      if (bar === 15 || bar === 7) [12, 13, 14, 15].forEach((i, n) => drum(s, "taiko", t0 + i * six, 0.16 + n * 0.05));
    }
    s.next += beat * 4; s.bar++;
  }
  function pump() {
    if (!ctx || ctx.state !== "running" || !song) return;
    if (song.next < ctx.currentTime - 0.3) song.next = ctx.currentTime + 0.08;
    while (song.next < ctx.currentTime + 0.35) scheduleBar(song);
  }
  function start(name) {
    if (!ctx || !TRACKS[name]) return;
    if (song && song.name === name) return;
    const t = ctx.currentTime;
    if (song) { const o = song; o.out.gain.setTargetAtTime(0, t, 0.22); o.wet.gain.setTargetAtTime(0, t, 0.3); setTimeout(() => { o.out.disconnect(); o.wet.disconnect(); }, 2600); }
    const out = ctx.createGain(); out.gain.value = 1; out.connect(bgmBus);
    const wet = ctx.createGain(); wet.gain.value = 1; wet.connect(revIn);
    song = { name, tr: TRACKS[name], out, wet, bar: 0, next: t + (song ? 0.35 : 0.12) };
    if (!timer) timer = setInterval(pump, 70);
  }
  function duck(v, sec) {
    if (!ctx) return; const t = ctx.currentTime, g = duckBus.gain;
    g.cancelScheduledValues(t); g.setTargetAtTime(v, t, 0.03); g.setTargetAtTime(1, t + sec, 0.35);
  }
  document.addEventListener("visibilitychange", () => {
    hidden = document.hidden; if (!ctx) return;
    stuck = 0; if (hidden) ctx.suspend().catch(() => {}); else ctx.resume().catch(() => {});
  });

  // ===== 효과음 =====
  const smp = {}; // 효과음 자료(sfx.js)는 첫 화면이 뜬 뒤에 받음
  addEventListener("load", () => setTimeout(() => { const n = document.createElement("script"); n.src = "sfx.js"; document.body.append(n); }, 300));
  function sample(k) {
    if (smp[k]) return smp[k];
    const raw = window.PLSfxData; if (!raw || !raw[k]) return null;
    // 16비트 모노 WAV 를 직접 풀기 (디코딩을 기다리지 않아 첫 소리도 늦지 않음)
    const bin = atob(raw[k]), n = bin.length, u = new Uint8Array(n); for (let i = 0; i < n; i++) u[i] = bin.charCodeAt(i);
    const v = new DataView(u.buffer); let p = 12, rate = 24000;
    while (p + 8 < n) {
      const id = bin.substr(p, 4), sz = Math.min(v.getUint32(p + 4, true), n - p - 8);
      if (id === "fmt ") rate = v.getUint32(p + 12, true);
      if (id === "data") { const c = sz >> 1, b = ctx.createBuffer(1, c, rate), d = b.getChannelData(0); for (let i = 0; i < c; i++) d[i] = v.getInt16(p + 8 + i * 2, true) / 32768; return (smp[k] = b); }
      p += 8 + sz + (sz & 1);
    }
    return null;
  }
  const last = {};
  // 같은 소리가 한꺼번에 여러 번 겹쳐 찢어지지 않도록 막음
  function gate(k, ms) { const n = performance.now(); if (last[k] && n - last[k] < ms) return false; last[k] = n; return true; }
  function on() { return !muted && sfxVol > 0.001 && ensure(); }
  function S(k, vol = 0.5, rate = 1, delay = 0, wet = 0) {
    const b = sample(k); if (!b) return;
    const src = ctx.createBufferSource(); src.buffer = b; src.playbackRate.value = rate * (0.96 + Math.random() * 0.08);
    const g = ctx.createGain(); g.gain.value = vol; src.connect(g); g.connect(sfxBus);
    if (wet) { const w = ctx.createGain(); w.gain.value = wet; g.connect(w); w.connect(sfxRev); }
    src.start(ctx.currentTime + delay);
  }
  function O(f, dur, type, vol, o = {}) {
    const t = ctx.currentTime + (o.delay || 0), osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(f, t); if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(30, o.to), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + (o.att || 0.004)); g.gain.exponentialRampToValueAtTime(0.0006, t + dur);
    osc.connect(g); g.connect(sfxBus); if (o.wet) { const w = ctx.createGain(); w.gain.value = o.wet; g.connect(w); w.connect(sfxRev); }
    osc.start(t); osc.stop(t + dur + 0.02);
  }
  function N(dur, f0, f1, vol, o = {}) { // 바람·쓸림 소리
    const t = ctx.currentTime + (o.delay || 0), s = ctx.createBufferSource(); s.buffer = hitBuf("noise"); s.loop = true;
    const f = ctx.createBiquadFilter(); f.type = o.type || "bandpass"; f.Q.value = o.q || 1.2; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * (o.peak || 0.25)); g.gain.exponentialRampToValueAtTime(0.0006, t + dur);
    s.connect(f); f.connect(g); g.connect(sfxBus); if (o.wet) { const w = ctx.createGain(); w.gain.value = o.wet; g.connect(w); w.connect(sfxRev); }
    s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }
  function I(inst, m, vol, delay, dur = 0.5) { // 악기로 내는 짧은 울림
    const [b, rate] = voiceBuf(inst, m), t = ctx.currentTime + (delay || 0), s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = b; s.playbackRate.value = rate; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.012); g.gain.setTargetAtTime(0, t + dur * 0.6, dur * 0.22);
    s.connect(g); g.connect(sfxBus); const w = ctx.createGain(); w.gain.value = 0.5; g.connect(w); w.connect(sfxRev); s.start(t); s.stop(t + Math.min(dur * 2.2, b.duration / rate));
  }
  const hzm = (f) => 69 + 12 * Math.log2(f / 440);
  const scale = () => (song ? song.tr : TRACKS.title).scaleHz;
  const D = (k, vol, rate = 1, delay = 0) => { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = hitBuf(k); s.playbackRate.value = rate; g.gain.value = vol; s.connect(g); g.connect(sfxBus); s.start(ctx.currentTime + delay); };

  const api = {
    tracks: Object.keys(TRACKS),
    unlock() { if (wake() && wanted) start(wanted); },
    startBGM(name) { wanted = name; if (ctx) start(name); },
    stopBGM() { wanted = null; if (song) { song.out.gain.setTargetAtTime(0, ctx.currentTime, 0.2); song = null; } },
    setHeat(v) { heat = Math.max(0, Math.min(1, v)); },
    toggleMute() { muted = !muted; save(); applyVol(); return muted; },
    isMuted: () => muted,
    setBgmVol(v) { bgmVol = Math.max(0, Math.min(1, v)); save(); applyVol(); },
    setSfxVol(v) { sfxVol = Math.max(0, Math.min(1, v)); save(); applyVol(); },
    getBgmVol: () => bgmVol, getSfxVol: () => sfxVol,

    ui() { if (on()) S("click", 0.3, 1.15); },
    open() { if (on()) S("bookOpen", 0.55); },
    close() { if (on()) S("bookClose", 0.5); },
    page() { if (on()) S("page", 0.5); },
    coin() { if (on()) S("coin", 0.55); },
    buy() { if (on()) { S("coin", 0.5); S("metalM", 0.35, 1.1, 0.12, 0.3); } },
    select() { if (on()) { S("wood", 0.28, 1.7); O(scale()[2], 0.09, "sine", 0.05); } },
    swap() { if (on()) { S("wood", 0.6, 1.35); N(0.11, 700, 1900, 0.07); } },
    invalid() { if (on()) { S("soft", 0.5, 0.9); O(150, 0.13, "triangle", 0.12, { to: 105 }); } },
    land() { if (on() && gate("land", 60)) S("step", 0.42, 1.25); },
    // 병종마다 다른 출격 소리 + 연쇄할수록 지금 곡의 음계를 따라 올라가는 종소리
    match(type, len, combo) {
      if (!on()) return;
      const sc = scale(), i = Math.min(sc.length - 1, combo - 1), big = len >= 5 ? 1 : 0;
      I("bell", hzm(sc[i]), 0.24, 0, 0.45);
      if (len >= 4) { I("bell", hzm(sc[Math.min(sc.length - 1, i + 2)]), 0.22, 0.07, 0.6); D("taiko", 0.4); }
      if (big) { I("bell", hzm(sc[Math.min(sc.length - 1, i + 4)]), 0.24, 0.14, 0.9); }
      if (!gate("m_" + type, 90)) return;
      if (type === "infantry") { S("draw", 0.42, 1.1); S("slice", 0.4, 1, 0.09); }
      else if (type === "knight") { S("plate", 0.42, 0.95); N(0.24, 260, 900, 0.16, { delay: 0.03 }); }
      else if (type === "archer") { O(215, 0.16, "triangle", 0.2, { to: 150 }); O(430, 0.07, "sawtooth", 0.05, { to: 300 }); [0.02, 0.06, 0.1].forEach((d) => N(0.17, 3200, 1300, 0.12, { delay: d, q: 3 })); }
      else if (type === "berserk") { N(0.24, 380, 1500, 0.24, { peak: 0.6 }); S("chop", 0.5, 0.85, 0.12); }
      else if (type === "mage") { S("glassL", 0.3, 0.8, 0, 0.6); O(320, 0.28, "sine", 0.13, { to: 1350, wet: 0.6 }); }
      else if (type === "healer") { [0, 2, 4].forEach((k, n) => I("harp", hzm(sc[k]), 0.3, n * 0.06, 0.7)); }
    },
    hit(kind, heavy) {
      if (!on() || !gate("hit_" + kind, 45)) return;
      if (kind === "magic") { S("glassH", heavy ? 0.85 : 0.6, 0.9, 0, 0.4); N(0.2, 2600, 300, 0.2); }
      else if (kind === "ranged") { S("wood", 0.6, 0.95); S("soft", 0.35, 1.2); }
      else { S(heavy ? "punchH" : "punchM", 0.55); S("metalM", heavy ? 0.34 : 0.2, 0.9 + Math.random() * 0.2); }
    },
    armor() { if (on() && gate("armor", 90)) S("metalH", 0.8, 1.2, 0, 0.3); },
    down() { if (on() && gate("down", 70)) { N(0.42, 900, 160, 0.22, { delay: 0.05 }); O(170, 0.36, "triangle", 0.2, { to: 52, delay: 0.04 }); S("coin", 0.13, 1.35, 0.16); } },
    react(k) {
      if (!on() || !gate("react", 80)) return;
      if (k === "shock") { for (let i = 0; i < 4; i++) N(0.07, 5200, 1500, 0.32, { delay: i * 0.045, type: "highpass" }); O(1200, 0.24, "sawtooth", 0.08, { to: 90 }); }
      else { D("taiko", 0.6, 0.8); N(0.6, 1700, 90, 0.5, { type: "lowpass", peak: 0.04, wet: 0.4 }); }
    },
    freeze() { if (on()) { [0, 0.05, 0.1].forEach((d, i) => S("glassL", 0.32, 1.3 + i * 0.25, d, 0.6)); O(1900, 0.5, "sine", 0.06, { to: 900, wet: 0.7 }); } },
    iceBreak() { if (on() && gate("ice", 90)) S("glassH", 0.9, 1.2, 0, 0.4); },
    heal() { if (on() && gate("heal", 120)) { const sc = scale(); [0, 1, 3, 5].forEach((k, n) => I("bell", hzm(sc[k]), 0.15, n * 0.07, 0.8)); } },
    energyFull() { if (on()) { const sc = scale(); [2, 4, 6].forEach((k, n) => I("harp", hzm(sc[k]), 0.34, n * 0.05, 0.9)); I("horn", hzm(sc[0]) - 12, 0.12, 0, 0.6); } },
    ult() { if (on()) { duck(0.45, 0.7); N(0.42, 220, 2600, 0.24, { peak: 0.85 }); D("taiko", 0.75, 0.85, 0.3); D("cym", 0.3, 1, 0.3); const sc = scale(); [0, 2, 4].forEach((k) => I("horn", hzm(sc[k]) - 12, 0.17, 0.3, 0.9)); } },
    skill(kind) {
      if (!on()) return;
      duck(0.35, 0.95);
      const sc = scale();
      N(0.3, 300, 3000, 0.2, { peak: 0.9 });
      [0, 2, 4].forEach((k) => I("horn", hzm(sc[k]) - 12, 0.18, 0.24, 1.1));
      ({
        charge() { D("taiko", 0.7, 1, 0.24); [0.26, 0.36, 0.46].forEach((d) => S("plate", 0.4, 0.9, d, 0.3)); },
        heal() { [0, 1, 2, 3, 4, 5, 6].forEach((k, n) => I("bell", hzm(sc[k]), 0.16, 0.22 + n * 0.06, 1)); I("choir", hzm(sc[0]) - 12, 0.25, 0.2, 1.3); },
        bolt() { for (let i = 0; i < 7; i++) N(0.09, 5600, 1100, 0.34, { delay: 0.24 + i * 0.05, type: "highpass" }); D("taiko", 0.8, 0.75, 0.27); O(1500, 0.5, "sawtooth", 0.09, { to: 60, delay: 0.24 }); },
        arrows() { for (let i = 0; i < 10; i++) N(0.2, 3600, 1100, 0.13, { delay: 0.16 + i * 0.04, q: 3 }); for (let i = 0; i < 6; i++) S("wood", 0.24, 1.1, 0.36 + i * 0.05); },
        wave() { N(1.1, 240, 1500, 0.5, { type: "lowpass", peak: 0.45, wet: 0.4 }); N(0.8, 2600, 700, 0.12, { delay: 0.4 }); },
        fire() { D("taiko", 0.8, 0.7, 0.26); N(0.95, 1900, 110, 0.6, { delay: 0.24, type: "lowpass", peak: 0.06 }); S("mining", 0.4, 0.8, 0.26); },
        cleave() { [0.22, 0.36, 0.5].forEach((d) => { N(0.18, 420, 1700, 0.26, { delay: d, peak: 0.6 }); S("chop", 0.6, 0.8, d + 0.08); S("punchH", 0.5, 0.9, d + 0.08); }); },
        drain() { O(520, 0.95, "sine", 0.2, { to: 70, delay: 0.2, wet: 0.7 }); I("choir", hzm(sc[0]) - 24, 0.4, 0.2, 1.2); S("slice2", 0.5, 0.75, 0.26, 0.5); },
        decree() { S("bell", 0.45, 0.8, 0.22, 0.6); [4, 5, 7].forEach((k, n) => I("horn", hzm(sc[k]) - 12, 0.2, 0.26 + n * 0.12, 0.7)); D("taiko", 0.6, 1, 0.26); },
        bomb() { [0.24, 0.38, 0.52].forEach((d) => { D("taiko", 0.65, 0.7 + Math.random() * 0.2, d); N(0.45, 1600, 100, 0.42, { delay: d, type: "lowpass", peak: 0.05 }); }); }
      })[kind]?.();
    },
    hurt() { if (on()) { D("taiko", 0.7, 0.8); S("mining", 0.55, 0.7); S("wood", 0.4, 0.6, 0.03); O(105, 0.35, "sawtooth", 0.09, { to: 48 }); } },
    shot() { if (on()) { O(640, 0.24, "sine", 0.1, { to: 240, wet: 0.5 }); S("mining", 0.3, 1.1, 0.16); } },
    wave() { if (on()) { const sc = scale(); I("horn", hzm(sc[0]) - 12, 0.24, 0, 0.4); I("horn", hzm(sc[3]) - 12, 0.26, 0.24, 0.8); D("taiko", 0.45, 1, 0.24); } },
    boss() { if (on()) { duck(0.25, 1.3); O(78, 1.5, "sawtooth", 0.2, { to: 38, att: 0.1, wet: 0.7 }); O(83, 1.4, "sawtooth", 0.14, { to: 41, att: 0.1 }); N(1.3, 340, 130, 0.45, { type: "lowpass", peak: 0.2, wet: 0.5 }); [0, 0.45, 0.9].forEach((d) => D("taiko", 0.7, 0.7, d)); } },
    step() { if (on()) S("latch", 0.4); },
    win() {
      if (!on()) return; duck(0.12, 2.3);
      const r = Math.round(hzm(scale()[0])) - 12; // 지금 곡의 으뜸음에서 밝은 화음으로
      [[0, 0], [4, 0.14], [7, 0.28], [12, 0.44]].forEach(([k, d]) => I("horn", r + k, 0.3, d, d > 0.4 ? 1.5 : 0.35));
      [[4, 0.44], [7, 0.44]].forEach(([k, d]) => I("horn", r + k, 0.2, d, 1.5));
      [0, 4, 7, 12, 16, 19, 24].forEach((k, n) => I("bell", r + 12 + k, 0.13, 0.5 + n * 0.055, 1));
      D("taiko", 0.6, 1, 0); D("taiko", 0.8, 0.9, 0.44); D("cym", 0.35, 1, 0.44);
    },
    lose() {
      if (!on()) return; duck(0.1, 2.6);
      const r = Math.round(hzm(scale()[0])) - 12;
      [[12, 0], [10, 0.32], [8, 0.64], [7, 0.96], [0, 1.4]].forEach(([k, d]) => I("horn", r + k - 5, 0.26, d, d > 1.3 ? 1.6 : 0.5));
      I("choir", r - 12, 0.4, 1.4, 1.4); D("taiko", 0.7, 0.7, 0); D("taiko", 0.8, 0.6, 1.4);
    },
    // 시험용: 곡을 소리 없이 미리 그려 크기를 잴 때 씀
    async _render(name, bars, sr = 32000) {
      const keep = [ctx, master, bgmBus, duckBus, sfxBus, revIn, sfxRev, song], kb = Object.assign({}, bank);
      const len = bars * 240 / TRACKS[name].bpm + 1;
      build(new OfflineAudioContext(2, Math.floor(len * sr), sr)); bgmBus.gain.cancelScheduledValues(0); bgmBus.gain.value = bgmVol * bgmVol * 1.5; song = null;
      const out = ctx.createGain(); out.connect(bgmBus); const wet = ctx.createGain(); wet.connect(revIn);
      const s = { name, tr: TRACKS[name], out, wet, bar: 0, next: 0.05 }; for (let i = 0; i < bars; i++) scheduleBar(s);
      const r = await ctx.startRendering();
      [ctx, master, bgmBus, duckBus, sfxBus, revIn, sfxRev, song] = keep; return r;
    },
    async _renderSfx(name, args = [], sec = 2.5) {
      const keep = [ctx, master, bgmBus, duckBus, sfxBus, revIn, sfxRev, song], o = new OfflineAudioContext(2, sec * 32000, 32000);
      build(o); sfxBus.gain.cancelScheduledValues(0); sfxBus.gain.value = sfxVol * sfxVol * 1.25; o.resume = () => Promise.resolve();
      Object.keys(last).forEach((k) => delete last[k]); api[name](...args);
      const r = await o.startRendering(); [ctx, master, bgmBus, duckBus, sfxBus, revIn, sfxRev, song] = keep; return r;
    }
  };
  // 첫 전투에서 끊기지 않도록 악기를 조금씩 미리 만들어 둠
  api.warm = function () {
    if (!ctx) return; const jobs = [];
    Object.keys(INST).forEach((k) => INST[k].roots.forEach((r) => jobs.push(() => voiceBuf(k, r))));
    Object.keys(HITS).forEach((k) => jobs.push(() => hitBuf(k))); Object.keys(window.PLSfxData || {}).forEach((k) => jobs.push(() => sample(k)));
    (function next() { const j = jobs.shift(); if (j) { j(); setTimeout(next, 12); } })();
  };
  return api;
})();
