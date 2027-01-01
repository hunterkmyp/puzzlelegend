// 멜리스 5개 지역의 풍경 그리기 + 전투 효과 입자
window.PLScene = (function () {
  const INK = "#1c1410";
  function rng(seed) { let t = seed >>> 0; return () => { t += 0x6D2B79F5; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; }
  const ACT = [
    { sky: ["#5aa9d6", "#a9d9e6", "#fbe6b8"], far: "#7fa3bd", mid: "#6f8f6a", ground: ["#8fb454", "#5f8a3c"], path: "#d8bd84", tuft: "#4c7431", sun: "#fff3c4" },
    { sky: ["#c9694a", "#eba65e", "#ffe0a0"], far: "#a8705f", mid: "#8a4a33", ground: ["#c98b3f", "#8c5226"], path: "#e0b878", tuft: "#7a3f1d", sun: "#fff0b0" },
    { sky: ["#8c3a34", "#d9713f", "#f8c26a"], far: "#a14c3a", mid: "#8a3527", ground: ["#c8693c", "#8a3a25"], path: "#e59a5e", tuft: "#6e2a1c", sun: "#ffdf90" },
    { sky: ["#1f5f86", "#58a9bd", "#cdeee0"], far: "#5d92a4", mid: "#3d7580", ground: ["#4f9c93", "#27616a"], path: "#c9d9b4", tuft: "#1f5158", sun: "#f3fff0" },
    { sky: ["#26233d", "#5a4a6e", "#b98a86"], far: "#4d4560", mid: "#37314a", ground: ["#6d6673", "#3d3848"], path: "#a29a9f", tuft: "#2b2636", sun: "#ffe2c4" }
  ];
  function ridge(c, w, y, amp, step, r, fill, lw) {
    c.beginPath(); c.moveTo(-10, y + amp); let x = -10; const pts = [];
    while (x < w + step) { pts.push([x, y - r() * amp]); x += step * (0.6 + r() * 0.8); }
    c.lineTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [d, e] = pts[i]; c.quadraticCurveTo(a, b, (a + d) / 2, (b + e) / 2); }
    c.lineTo(w + 20, y + 400); c.lineTo(-20, y + 400); c.closePath(); c.fillStyle = fill; c.fill();
    if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); }
  }
  function blob(c, x, y, R, col, hi, r, lw) { // 뭉게뭉게한 나뭇잎 덩어리
    const n = 9, pts = [];
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; pts.push([x + Math.cos(a) * R * (0.85 + r() * 0.2), y + Math.sin(a) * R * 0.72 * (0.85 + r() * 0.2), R * 0.42]); }
    c.fillStyle = INK; pts.forEach((p) => { c.beginPath(); c.arc(p[0], p[1], p[2] + lw, 0, 7); c.fill(); });
    c.fillStyle = col; pts.forEach((p) => { c.beginPath(); c.arc(p[0], p[1], p[2], 0, 7); c.fill(); }); c.beginPath(); c.ellipse(x, y, R, R * 0.72, 0, 0, 7); c.fill();
    c.fillStyle = hi; for (let i = 0; i < 6; i++) { const a = -Math.PI * (0.15 + r() * 0.75); c.beginPath(); c.arc(x + Math.cos(a) * R * 0.7, y + Math.sin(a) * R * 0.45, R * (0.13 + r() * 0.12), 0, 7); c.fill(); }
  }
  function tree(c, x, y, h, col, hi, r, bare) {
    const lw = Math.max(1, h * 0.018);
    c.fillStyle = "#6b4427"; c.strokeStyle = INK; c.lineWidth = lw * 1.4;
    c.beginPath(); c.moveTo(x - h * 0.07, y); c.quadraticCurveTo(x - h * 0.03, y - h * 0.3, x - h * 0.04, y - h * 0.55); c.lineTo(x + h * 0.04, y - h * 0.55); c.quadraticCurveTo(x + h * 0.03, y - h * 0.25, x + h * 0.09, y); c.closePath(); c.fill(); c.stroke();
    if (bare) { c.lineCap = "round"; [[-0.3, -0.9], [0.28, -0.95], [-0.16, -1.05], [0.12, -1.1], [0.36, -0.72], [-0.38, -0.7]].forEach(([a, b]) => { c.beginPath(); c.moveTo(x, y - h * 0.5); c.quadraticCurveTo(x + a * h * 0.3, y - h * 0.65, x + a * h, y + b * h); c.lineWidth = lw * 3.4; c.strokeStyle = INK; c.stroke(); c.lineWidth = lw * 1.5; c.strokeStyle = "#5b4a55"; c.stroke(); }); return; }
    blob(c, x - h * 0.2, y - h * 0.62, h * 0.22, col, hi, r, lw); blob(c, x + h * 0.2, y - h * 0.64, h * 0.22, col, hi, r, lw); blob(c, x, y - h * 0.8, h * 0.29, col, hi, r, lw);
  }
  function mesa(c, x, y, w, h, col, dark) {
    const p = new Path2D(); p.moveTo(x - w * 0.62, y); p.lineTo(x - w * 0.42, y - h * 0.86); p.lineTo(x - w * 0.3, y - h); p.lineTo(x + w * 0.34, y - h * 0.97); p.lineTo(x + w * 0.42, y - h * 0.7); p.lineTo(x + w * 0.62, y); p.closePath();
    c.fillStyle = col; c.fill(p); c.save(); c.clip(p); c.fillStyle = dark; c.beginPath(); c.moveTo(x + w * 0.12, y - h); c.lineTo(x + w, y - h); c.lineTo(x + w, y); c.lineTo(x + w * 0.2, y); c.closePath(); c.fill();
    c.strokeStyle = "rgba(28,20,16,.35)"; c.lineWidth = Math.max(1, h * 0.012); for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(x - w, y - h * i * 0.19); c.lineTo(x + w, y - h * (i * 0.19 + 0.02)); c.stroke(); } c.restore();
    c.lineWidth = Math.max(1.2, h * 0.018); c.strokeStyle = INK; c.stroke(p);
  }
  function spire(c, x, y, w, h, wall, dark, roof, ruined) {
    const lw = Math.max(1, h * 0.012); c.lineWidth = lw; c.strokeStyle = INK;
    c.fillStyle = wall; c.beginPath();
    if (ruined) { c.moveTo(x - w / 2, y); c.lineTo(x - w / 2, y - h * 0.8); c.lineTo(x - w * 0.25, y - h * 0.72); c.lineTo(x - w * 0.05, y - h * 0.9); c.lineTo(x + w * 0.2, y - h * 0.68); c.lineTo(x + w / 2, y - h * 0.78); c.lineTo(x + w / 2, y); } else c.rect(x - w / 2, y - h * 0.72, w, h * 0.72);
    c.closePath(); c.fill(); c.stroke(); c.fillStyle = dark; c.fillRect(x + w * 0.12, y - h * 0.62, w * 0.38 - lw, h * 0.62);
    if (!ruined) { c.fillStyle = roof; c.beginPath(); c.moveTo(x - w * 0.68, y - h * 0.7); c.lineTo(x, y - h * 1.06); c.lineTo(x + w * 0.68, y - h * 0.7); c.closePath(); c.fill(); c.stroke(); }
    c.fillStyle = "#ffd77a"; for (let i = 0; i < 2; i++) { c.beginPath(); c.ellipse(x - w * 0.16, y - h * (0.32 + i * 0.22), w * 0.08, h * 0.035, 0, 0, 7); c.fill(); }
  }
  // 전장·첫 화면에 쓰는 풍경. hz = 지평선 높이(0~1)
  function paint(cv, W, H, act, hz = 0.3) {
    const dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = Math.max(1, Math.round(W * dpr)); cv.height = Math.max(1, Math.round(H * dpr));
    const c = cv.getContext("2d"); c.scale(dpr, dpr); const A = ACT[act], r = rng(77 + act * 13), y0 = H * hz, u = Math.min(H, W * 1.1) / 400;
    let g = c.createLinearGradient(0, 0, 0, y0 * 1.15); g.addColorStop(0, A.sky[0]); g.addColorStop(0.55, A.sky[1]); g.addColorStop(1, A.sky[2]); c.fillStyle = g; c.fillRect(0, 0, W, H);
    // 구름 띠
    c.globalAlpha = 0.5; for (let i = 0; i < 7; i++) { const x = r() * W, y = y0 * (0.1 + r() * 0.6), w = W * (0.12 + r() * 0.2); c.fillStyle = act === 4 ? "#7a6788" : "#fffbe9"; for (let k = 0; k < 4; k++) { c.beginPath(); c.ellipse(x + (k - 1.5) * w * 0.3, y - (k % 2) * 6 * u, w * 0.3, 8 * u, 0, 0, 7); c.fill(); } } c.globalAlpha = 1;
    ridge(c, W, y0 * 0.94, 60 * u, 90 * u, r, A.far, 0);
    if (act === 0) { spire(c, W * 0.16, y0, 26 * u, 92 * u, "#dfe6e4", "#aebcc4", "#c0463a"); spire(c, W * 0.21, y0, 18 * u, 64 * u, "#dfe6e4", "#aebcc4", "#c0463a"); }
    if (act === 2) { mesa(c, W * 0.13, y0 + 8 * u, 110 * u, 95 * u, "#c8603a", "#97402a"); mesa(c, W * 0.86, y0 + 8 * u, 140 * u, 120 * u, "#c8603a", "#97402a"); mesa(c, W * 0.62, y0 + 6 * u, 60 * u, 48 * u, "#b9553a", "#8c3a28"); }
    if (act === 4) { [[0.5, 34, 104], [0.43, 22, 82], [0.57, 24, 86], [0.33, 30, 74], [0.68, 34, 82]].forEach(([x, w, h], i) => spire(c, W * x, y0 + 4 * u, w * u, h * u, "#5d5670", "#443e56", "#2f2a40", i > 2)); const cy = y0 - 56 * u; c.fillStyle = "#ffe9b8"; c.strokeStyle = INK; c.lineWidth = 2 * u; c.beginPath(); c.arc(W * 0.5, cy, 9 * u, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.moveTo(W * 0.5, cy); c.lineTo(W * 0.5, cy - 7 * u); c.moveTo(W * 0.5, cy); c.lineTo(W * 0.5 + 5 * u, cy + 3 * u); c.stroke(); }
    ridge(c, W, y0 + 6 * u, 26 * u, 60 * u, r, A.mid, act === 3 ? 0 : 1.6 * u);
    // 땅
    g = c.createLinearGradient(0, y0, 0, H); g.addColorStop(0, A.ground[0]); g.addColorStop(1, A.ground[1]); c.fillStyle = g; c.fillRect(0, y0, W, H - y0); c.strokeStyle = INK; c.lineWidth = 1.6 * u; c.beginPath(); c.moveTo(0, y0); c.lineTo(W, y0); c.stroke();
    if (act === 3) { // 거울 호수: 지평선의 물과 비친 빛
      const yb = y0 + (H - y0) * 0.2; g = c.createLinearGradient(0, y0, 0, yb); g.addColorStop(0, "#d6f5ea"); g.addColorStop(1, "#4fb0c0"); c.fillStyle = g; c.fillRect(0, y0, W, yb - y0);
      spire(c, W * 0.8, y0 + 2 * u, 26 * u, 100 * u, "#e9f4f0", "#a9cdd2", "#3b8fa8"); spire(c, W * 0.74, y0 + 2 * u, 18 * u, 66 * u, "#e9f4f0", "#a9cdd2", "#3b8fa8");
      c.strokeStyle = "rgba(255,255,255,.75)"; c.lineCap = "round"; for (let i = 0; i < 26; i++) { const x = r() * W, y = y0 + (yb - y0) * (0.1 + r() * 0.85), l = (8 + r() * 34) * u; c.lineWidth = (0.8 + r() * 1.2) * u; c.beginPath(); c.moveTo(x, y); c.lineTo(x + l, y); c.stroke(); }
      c.fillStyle = "#e4dfb6"; c.beginPath(); c.moveTo(0, yb + 6 * u); for (let x = 0; x <= W; x += 24) c.lineTo(x, yb + Math.sin(x * 0.03) * 5 * u); c.lineTo(W, yb + 14 * u); c.lineTo(0, yb + 14 * u); c.fill(); g = c.createLinearGradient(0, yb, 0, H); g.addColorStop(0, "#86b88f"); g.addColorStop(1, "#2f6f6c"); c.fillStyle = g; c.fillRect(0, yb + 9 * u, W, H);
    }
    // 적이 걸어오는 닳은 길
    const p0 = act === 3 ? 0.24 : 0; c.globalAlpha = 0.55; c.fillStyle = A.path; c.beginPath(); c.moveTo(W * 0.36, y0 + (H - y0) * p0); c.bezierCurveTo(W * 0.3, H * 0.6, W * 0.1, H * 0.75, W * 0.02, H); c.lineTo(W * 0.98, H); c.bezierCurveTo(W * 0.9, H * 0.75, W * 0.7, H * 0.6, W * 0.64, y0 + (H - y0) * p0); c.fill(); c.globalAlpha = 1;
    // 풀·돌·꽃: 가까울수록 크게
    const items = []; for (let i = 0; i < 150; i++) { const k = r(); items.push([r() * W, k]); } items.sort((a, b) => a[1] - b[1]);
    items.forEach(([x, k], i) => { const y = y0 + (H - y0) * (p0 + 0.03 + k * (0.97 - p0)), s = (2 + k * 8) * u;
      if (act === 0 && i % 3) { c.strokeStyle = A.tuft; c.lineWidth = s * 0.16; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - s); c.stroke(); c.fillStyle = i % 2 ? "#8a55c9" : "#c58cf0"; for (let q = 0; q < 4; q++) { c.beginPath(); c.arc(x + Math.cos(q * 1.57) * s * 0.28, y - s + Math.sin(q * 1.57) * s * 0.28, s * 0.27, 0, 7); c.fill(); } c.fillStyle = "#ffe066"; c.beginPath(); c.arc(x, y - s, s * 0.17, 0, 7); c.fill(); }
      else if (act === 1 && i % 3) { c.fillStyle = ["#d9552a", "#f0a030", "#a83a24"][i % 3]; c.save(); c.translate(x, y); c.rotate(r() * 6); c.beginPath(); c.ellipse(0, 0, s * 0.5, s * 0.24, 0, 0, 7); c.fill(); c.restore(); }
      else if ((act === 2 || act === 4) && i % 2) { c.fillStyle = act === 2 ? "#b5583a" : "#8b8492"; c.strokeStyle = INK; c.lineWidth = Math.max(0.6, s * 0.1); c.beginPath(); c.moveTo(x - s * 0.6, y); c.lineTo(x - s * 0.3, y - s * 0.5); c.lineTo(x + s * 0.3, y - s * 0.55); c.lineTo(x + s * 0.65, y); c.closePath(); c.fill(); c.stroke(); }
      else { c.strokeStyle = A.tuft; c.lineCap = "round"; c.lineWidth = Math.max(0.7, s * 0.15); [-0.4, 0, 0.4].forEach((a) => { c.beginPath(); c.moveTo(x, y); c.lineTo(x + a * s, y - s * 0.85); c.stroke(); }); }
    });
    // 양옆의 나무·바위
    const side = (x, y, h) => { if (act === 0) tree(c, x, y, h, "#7b4bb0", "#b88ae6", r); else if (act === 1) tree(c, x, y, h, "#d4622a", "#f7b04a", r); else if (act === 2) mesa(c, x, y, h * 0.7, h * 0.7, "#c8603a", "#8c3a28"); else if (act === 3) tree(c, x, y, h, "#2f8f86", "#86dcc0", r); else tree(c, x, y, h * 0.8, "", "", r, true); };
    side(W * 0.05, y0 + (H - y0) * 0.24, 105 * u); side(W * 0.97, y0 + (H - y0) * 0.3, 125 * u); if (W > H) { side(W * 0.13, y0 + (H - y0) * 0.1, 66 * u); side(W * 0.9, y0 + (H - y0) * 0.12, 72 * u); }
    g = c.createLinearGradient(0, H * 0.75, 0, H); g.addColorStop(0, "rgba(20,14,12,0)"); g.addColorStop(1, "rgba(20,14,12,.42)"); c.fillStyle = g; c.fillRect(0, H * 0.75, W, H * 0.25);
  }
  // 원정 지도용 양피지
  function parchment(cv, W, H, act) {
    const dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = Math.max(1, Math.round(W * dpr)); cv.height = Math.max(1, Math.round(H * dpr));
    const c = cv.getContext("2d"); c.scale(dpr, dpr); const r = rng(500 + act), base = ["#dccf9d", "#dfc08c", "#dbb086", "#c6cfae", "#bdb3ae"][act], ink = ["#5b7440", "#8a4a22", "#8a3a22", "#2c6468", "#453c50"][act];
    c.fillStyle = base; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 90; i++) { c.globalAlpha = 0.05; c.fillStyle = i % 2 ? "#6b4a1c" : "#fff8dc"; c.beginPath(); c.ellipse(r() * W, r() * H, 20 + r() * 90, 14 + r() * 50, r() * 3, 0, 7); c.fill(); }
    c.globalAlpha = 0.42; c.strokeStyle = ink; c.lineWidth = 1.6; c.lineJoin = c.lineCap = "round";
    const n = Math.round(W * H / 5200);
    for (let i = 0; i < n; i++) { const x = r() * W, y = r() * H, s = 9 + r() * 9; c.beginPath();
      if (act === 2 || (act === 0 && i % 4 === 0)) { c.moveTo(x - s, y); c.lineTo(x - s * 0.3, y - s * 1.1); c.lineTo(x + s * 0.2, y - s * 0.5); c.lineTo(x + s * 0.5, y - s * 0.9); c.lineTo(x + s * 1.1, y); c.moveTo(x - s * 0.3, y - s * 1.1); c.lineTo(x - s * 0.1, y - s * 0.3); }
      else if (act === 3) { for (let k = 0; k < 2; k++) { c.moveTo(x - s, y + k * 6); c.quadraticCurveTo(x - s * 0.5, y - 5 + k * 6, x, y + k * 6); c.quadraticCurveTo(x + s * 0.5, y + 5 + k * 6, x + s, y + k * 6); } }
      else if (act === 4) { c.rect(x - s * 0.4, y - s, s * 0.8, s); c.moveTo(x - s * 0.4, y - s); c.lineTo(x - s * 0.1, y - s * 1.3); c.lineTo(x + s * 0.4, y - s); }
      else { c.moveTo(x, y); c.lineTo(x, y - s * 0.5); c.moveTo(x + s * 0.5, y - s * 0.9); c.arc(x, y - s * 0.9, s * 0.5, 0, 7); }
      c.stroke(); }
    c.globalAlpha = 1; const g = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.hypot(W, H) * 0.56); g.addColorStop(0, "rgba(90,55,20,0)"); g.addColorStop(1, "rgba(72,42,16,.55)"); c.fillStyle = g; c.fillRect(0, 0, W, H);
  }
  return { paint, parchment, ACT };
})();

window.PLFX = (function () {
  const INK = "#1c1410"; let cv, c, W = 0, H = 0, dpr = 1, ps = [], shots = [], raf = 0, last = 0, act = -1, amb = [], calm = false;
  const COL = { infantry: ["#fff3d6", "#ffb45c"], knight: ["#ffffff", "#5aa2ff"], archer: ["#fff6dc", "#74e08a"], berserk: ["#ffd04a", "#ff5a30"], mage: ["#fff", "#b77dff"], healer: ["#fffbe0", "#5fe0a0"], enemy: ["#e2b8ff", "#7a2ec0"], ice: ["#fff", "#9fe4ff"], fire: ["#ffe28a", "#ff5a20"], bolt: ["#fffbd0", "#ffe24a"], wave: ["#eaffff", "#3fb4e8"], dark: ["#cfe8ff", "#3a5fc0"], gold: ["#fffbe0", "#ffc83a"] };
  function init(el) { cv = el; c = cv.getContext("2d"); resize(); calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches; }
  function resize() { if (!cv) return; const b = cv.getBoundingClientRect(); dpr = Math.min(2, window.devicePixelRatio || 1); W = b.width; H = b.height; cv.width = Math.max(1, W * dpr); cv.height = Math.max(1, H * dpr); }
  function setAct(a, box) { act = a; amb = []; const n = calm || a < 0 ? 0 : 16; for (let i = 0; i < n; i++) amb.push({ x: Math.random(), y: Math.random(), v: 0.03 + Math.random() * 0.05, s: 2 + Math.random() * 3, p: Math.random() * 6 }); field = box; if (n) go(); }
  let field = null;
  function go() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }
  function burst(x, y, kind, n = 12, pow = 1) {
    if (calm) n = Math.ceil(n / 3); if (ps.length > 420) n = Math.ceil(n / 4); const [a, b] = COL[kind] || COL.gold;
    for (let i = 0; i < n; i++) { const t = Math.random() * Math.PI * 2, v = (40 + Math.random() * 170) * pow; ps.push({ x, y, vx: Math.cos(t) * v, vy: Math.sin(t) * v - 40, g: 260, l: 0.32 + Math.random() * 0.35, t: 0, s: (1.6 + Math.random() * 3) * pow, c: i % 3 ? b : a }); } go();
  }
  function ring(x, y, kind, R = 60) { ps.push({ ring: 1, x, y, R, l: 0.38, t: 0, c: (COL[kind] || COL.gold)[1] }); go(); }
  function rise(x, y, kind, n = 10) { for (let i = 0; i < n; i++) ps.push({ x: x + (Math.random() - 0.5) * 50, y: y + (Math.random() - 0.5) * 20, vx: (Math.random() - 0.5) * 20, vy: -50 - Math.random() * 70, g: -20, l: 0.6 + Math.random() * 0.5, t: 0, s: 2 + Math.random() * 2.5, c: COL[kind][i % 2] }); go(); }
  function bolt(x0, y0, x1, y1, w = 3) { const pts = [[x0, y0]]; const n = 9; for (let i = 1; i < n; i++) pts.push([x0 + (x1 - x0) * i / n + (Math.random() - 0.5) * 34, y0 + (y1 - y0) * i / n]); pts.push([x1, y1]); ps.push({ bolt: pts, l: 0.24, t: 0, w }); go(); }
  // 판에서 적에게 날아가는 병종 문장
  function shoot(x0, y0, x1, y1, img, kind, size = 30, ms = 190, delay = 0, done) { shots.push({ x0, y0, x1, y1, img, kind, size, d: ms / 1000, t: -delay / 1000, done }); go(); }
  function clear() { ps = []; shots = []; }
  function loop(now) {
    raf = 0; const dt = Math.min(0.05, (now - last) / 1000); last = now; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    if (act >= 0 && field) { const b = field(); amb.forEach((p) => { p.p += dt * 2; const up = act === 2; p.y += (up ? -1 : 1) * p.v * dt * (act === 3 ? 0.4 : 1.6); p.x += Math.sin(p.p) * 0.02 * dt + (act === 4 ? 0.03 : 0.015) * dt; if (p.y > 1) p.y = 0; if (p.y < 0) p.y = 1; if (p.x > 1) p.x = 0; const x = b.x + p.x * b.w, y = b.y + p.y * b.h; c.globalAlpha = 0.75; c.fillStyle = ["#c58cf0", "#f08a30", "#ffb648", "#f2fff6", "#d6cfe0"][act]; c.beginPath(); if (act < 2) c.ellipse(x, y, p.s * 1.3, p.s * 0.6, p.p, 0, 7); else c.arc(x, y, p.s * 0.5, 0, 7); c.fill(); }); c.globalAlpha = 1; }
    shots = shots.filter((s) => { s.t += dt; if (s.t < 0) return true; const k = Math.min(1, s.t / s.d), e = k * k, x = s.x0 + (s.x1 - s.x0) * e, y = s.y0 + (s.y1 - s.y0) * e; ps.push({ x, y, vx: 0, vy: 0, g: 0, l: 0.2, t: 0, s: s.size * 0.24, c: COL[s.kind][1] });
      if (s.img && s.img.complete && s.img.naturalWidth) c.drawImage(s.img, x - s.size / 2, y - s.size / 2, s.size, s.size); else { const [a0, a1] = COL[s.kind], z = s.size; c.save(); c.translate(x, y); c.rotate(Math.atan2(s.y1 - s.y0, s.x1 - s.x0)); c.lineCap = "round";
        if (s.kind === "archer") { c.strokeStyle = INK; c.lineWidth = z * 0.17; c.beginPath(); c.moveTo(-z * 0.6, 0); c.lineTo(z * 0.5, 0); c.stroke(); c.strokeStyle = a1; c.lineWidth = z * 0.08; c.stroke(); c.fillStyle = "#fff"; c.strokeStyle = INK; c.lineWidth = z * 0.05; c.beginPath(); c.moveTo(z * 0.72, 0); c.lineTo(z * 0.38, -z * 0.17); c.lineTo(z * 0.38, z * 0.17); c.closePath(); c.fill(); c.stroke(); }
        else if (s.kind === "infantry" || s.kind === "knight" || s.kind === "berserk") { c.beginPath(); c.arc(-z * 0.3, 0, z * 0.72, -1.05, 1.05); c.quadraticCurveTo(z * 0.2, 0, -z * 0.3 + z * 0.72 * Math.cos(-1.05), z * 0.72 * Math.sin(-1.05)); c.closePath(); c.fillStyle = a0; c.fill(); c.strokeStyle = a1; c.lineWidth = z * 0.09; c.stroke(); }
        else { c.fillStyle = a1; c.beginPath(); c.arc(0, 0, z * 0.36, 0, 7); c.fill(); c.fillStyle = a0; c.beginPath(); c.arc(0, 0, z * 0.2, 0, 7); c.fill(); }
        c.restore(); }
      if (k >= 1) { if (s.done) s.done(); return false; } return true; });
    ps = ps.filter((p) => { p.t += dt; const k = p.t / p.l; if (k >= 1) return false; c.globalAlpha = 1 - k;
      if (p.ring) { c.strokeStyle = p.c; c.lineWidth = 6 * (1 - k); c.beginPath(); c.arc(p.x, p.y, p.R * (0.2 + 0.8 * Math.sqrt(k)), 0, 7); c.stroke(); }
      else if (p.bolt) { c.lineJoin = "round"; [["#ffe24a", p.w * 3], ["#ffffff", p.w]].forEach(([q, w]) => { c.strokeStyle = q; c.lineWidth = w; c.beginPath(); p.bolt.forEach((a, i) => (i ? c.lineTo(a[0], a[1]) : c.moveTo(a[0], a[1]))); c.stroke(); }); }
      else { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; c.fillStyle = p.c; c.beginPath(); c.arc(p.x, p.y, p.s * (1 - k * 0.6), 0, 7); c.fill(); } return true; });
    c.globalAlpha = 1; if (ps.length || shots.length || (act >= 0 && amb.length)) raf = requestAnimationFrame(loop);
  }
  return { init, resize, setAct, burst, ring, rise, bolt, shoot, clear };
})();
