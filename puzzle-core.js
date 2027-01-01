/* puzzle-core.js — 진형 퍼즐 규칙 (화면과 무관, 같은 입력이면 늘 같은 결과) */
(function (root) {
'use strict';
const COLS = 6, ROWS = 5, EROWS = 5;
/* 난수 상태를 숫자 하나로 들고 다녀 되돌리기가 정확히 맞음 */
function rnd(s) { s.r = (s.r + 0x6D2B79F5) >>> 0; let t = s.r; t = Math.imul(t ^ (t >>> 15), 1 | t); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
function runs(b) {
  const out = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS;) { let e = c + 1; while (e < COLS && b[r][e] === b[r][c]) e++; if (e - c >= 3) out.push({ h: true, t: b[r][c], cells: Array.from({ length: e - c }, (_, k) => [r, c + k]) }); c = e; }
  for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS;) { let e = r + 1; while (e < ROWS && b[e][c] === b[r][c]) e++; if (e - r >= 3) out.push({ h: false, t: b[r][c], cells: Array.from({ length: e - r }, (_, k) => [r + k, c]) }); r = e; }
  return out;
}
const fill = (s) => Math.floor(rnd(s) * s.k);
/* level: [seed, 병종 수, "적 5줄x6칸(0 없음, 1~4 하트, a~c 얼음벽 1~3)", "얼린 칸 번호들", 이동 횟수, 가장 짧은 풀이 수, 지대 특징]
   지대 특징: { w: 줄 } 모래바람이 3수마다 그 줄을 오른쪽으로 한 칸 밈 · { f: [칸 번호] } 불. 한 수 동안 하나도 못 끄면 옆으로 번짐 */
function create(lv) {
  const s = { r: lv[0] >>> 0, k: lv[1], moves: lv[4], ice: lv[3].slice(), fire: ((lv[6] && lv[6].f) || []).slice(), wind: lv[6] && lv[6].w != null ? lv[6].w : -1, turn: 0, foes: [], board: [] };
  for (let i = 0; i < 30; i++) { const ch = lv[2][i]; if (ch === '0') continue; const wall = ch >= 'a'; const hp = wall ? ch.charCodeAt(0) - 96 : +ch; s.foes.push({ id: i, r: Math.floor(i / 6), c: i % 6, hp, max: hp, wall }); }
  for (let r = 0; r < ROWS; r++) { s.board.push([]); for (let c = 0; c < COLS; c++) { let t; do t = fill(s); while ((c >= 2 && s.board[r][c - 1] === t && s.board[r][c - 2] === t) || (r >= 2 && s.board[r - 1][c] === t && s.board[r - 2][c] === t)); s.board[r].push(t); } }
  for (let n = 0; n < 40 && !moves(s).length; n++) shuffle(s);
  return s;
}
const clone = (s) => ({ r: s.r, k: s.k, moves: s.moves, ice: s.ice.slice(), fire: s.fire.slice(), wind: s.wind, turn: s.turn, foes: s.foes.map((f) => ({ ...f })), board: s.board.map((x) => x.slice()) });
function swap(b, a, c) { const t = b[a[0]][a[1]]; b[a[0]][a[1]] = b[c[0]][c[1]]; b[c[0]][c[1]] = t; }
function moves(s) {
  const out = [], frozen = new Set([...s.ice, ...s.fire]);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) for (const [u, v] of [[r, c + 1], [r + 1, c]]) {
    if (u >= ROWS || v >= COLS || frozen.has(r * 6 + c) || frozen.has(u * 6 + v) || s.board[r][c] === s.board[u][v]) continue;
    swap(s.board, [r, c], [u, v]); if (runs(s.board).length) out.push([r, c, u, v]); swap(s.board, [r, c], [u, v]);
  }
  return out;
}
function shuffle(s) { const all = s.board.flat(); for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(rnd(s) * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; } s.board = s.board.map((row, r) => all.slice(r * 6, r * 6 + 6)); if (runs(s.board).length) shuffle(s); }
/* 한 열의 맨 앞(아래) 적부터 피해를 주고 남으면 뒤로 넘어감 */
function strike(s, col, dmg, t, hits) {
  const list = s.foes.filter((f) => f.c === col && f.hp > 0).sort((a, b) => b.r - a.r);
  for (const f of list) { if (dmg <= 0) break; const d = Math.min(f.hp, dmg); f.hp -= d; dmg -= d; hits.push({ id: f.id, col, d, t, left: f.hp }); }
}
/* 맞춤을 모두 풀고 빈자리를 채움. 연쇄 단계를 steps 에 쌓음 */
const near = (i, set) => set.some((g) => Math.abs(Math.floor(g / 6) - Math.floor(i / 6)) + Math.abs(g % 6 - i % 6) <= 1);
function resolve(s, steps) {
  for (let rs = runs(s.board), chain = 0; rs.length && chain < 20; chain++, rs = runs(s.board)) {
    const gone = new Set(), hits = [];
    rs.forEach((run) => { const n = run.cells.length; run.cells.forEach(([r, c]) => gone.add(r * 6 + c)); if (run.h) run.cells.forEach(([, c]) => strike(s, c, n - 2, run.t, hits)); else strike(s, run.cells[0][1], n - 1, run.t, hits); });
    const g = [...gone], thaw = s.ice.filter((i) => near(i, g)), out = s.fire.filter((i) => near(i, g));
    s.ice = s.ice.filter((i) => !thaw.includes(i)); s.fire = s.fire.filter((i) => !out.includes(i)); s.foes = s.foes.filter((f) => f.hp > 0);
    /* 빈자리는 뒤(아래) 병사가 앞으로 나오고, 맨 뒤에서 새 병사가 옴. 얼거나 불붙은 병사는 제자리 */
    const falls = [], stuck = (i) => s.ice.includes(i) || s.fire.includes(i);
    for (let c = 0; c < 6; c++) {
      const slots = [0, 1, 2, 3, 4].filter((r) => !stuck(r * 6 + c));
      const keep = slots.filter((r) => !gone.has(r * 6 + c)).map((r) => ({ from: r, t: s.board[r][c] }));
      slots.forEach((r, i) => { const k = keep[i]; const t = k ? k.t : fill(s); s.board[r][c] = t; const from = k ? k.from : ROWS + (i - keep.length); if (from !== r) falls.push({ r, c, from }); });
    }
    steps.push({ gone: g, hits, thaw, out, falls, board: s.board.map((x) => x.slice()) });
  }
}
/* 한 수. 맞춤이 없으면 null. 단계별 일어난 일을 돌려줌 */
function play(s, m) {
  const a = [m[0], m[1]], b = [m[2], m[3]], held = [...s.ice, ...s.fire];
  if (held.includes(a[0] * 6 + a[1]) || held.includes(b[0] * 6 + b[1]) || Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) !== 1) return null;
  swap(s.board, a, b); if (!runs(s.board).length) { swap(s.board, a, b); return null; }
  s.moves--; s.turn++; const steps = []; resolve(s, steps);
  if (s.fire.length && !steps.some((x) => x.out.length) && s.fire.length < 9) { /* 불이 번짐 */
    const spots = []; for (let i = 0; i < 30; i++) if (!s.fire.includes(i) && !s.ice.includes(i) && s.fire.some((g) => Math.abs(Math.floor(g / 6) - Math.floor(i / 6)) + Math.abs(g % 6 - i % 6) === 1)) spots.push(i);
    if (spots.length) { const i = spots[Math.floor(rnd(s) * spots.length)]; s.fire.push(i); steps.push({ spread: i }); }
  }
  if (s.wind >= 0 && s.turn % 3 === 0 && s.foes.some((f) => !f.wall)) { const row = s.board[s.wind]; row.unshift(row.pop()); steps.push({ wind: s.wind, board: s.board.map((x) => x.slice()) }); resolve(s, steps); }
  let mixed = false; for (let n = 0; n < 40 && !moves(s).length; n++) { shuffle(s); mixed = true; }
  if (!moves(s).length && s.fire.length) { s.fire = []; }
  return { steps, mixed };
}
const won = (s) => !s.foes.some((f) => !f.wall);
const left = (s) => s.foes.reduce((n, f) => n + (f.wall ? 0 : f.hp), 0);
root.PLCore = { COLS, ROWS, EROWS, create, clone, moves, play, won, left };
})(typeof window === 'undefined' ? globalThis : window);
