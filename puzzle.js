/* puzzle.js — 진형 퍼즐 화면 (100판). 규칙은 puzzle-core.js, 판 자료는 puzzle-levels.js */
window.PLPuzzle = (function () {
'use strict';
/* 지대 특징: 협곡은 모래바람(3수마다 한 줄이 밀림), 얼음은 얼어붙은 병사, 용암은 번지는 불 */
const C = window.PLCore, LV = window.PLLevels, K = '#1c1410';
const $ = (id) => document.getElementById(id);
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/* 병사: 멜리스 대륙 전신 그림을 다듬은 soldiers.js */
const O = `stroke="${K}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"`;
const NAMES = ['보병', '기사', '궁수', '마도사', '광전사'], FXKIND = ['infantry', 'knight', 'archer', 'mage', 'berserk'];
const POSE = window.PLPoses || {}, DAILY = window.PLDailyLevels || [];
const SOLDIER = FXKIND.map((k, i) => `<img src="${window.PLSoldiers[k]}" alt="${NAMES[i]}" draggable="false">`);
const heart = `<svg viewBox="0 0 24 22"><path d="M12 20C3 14 1 10 1 6.5 1 3.5 3.4 1 6.4 1c2.4 0 4.4 1.4 5.6 3.4C13.2 2.400 15.200 1 17.600 1 20.600 1 23 3.500 23 6.500 23 10 21 14 12 20z" fill="#ff4d5a" stroke="${K}" stroke-width="2"/></svg>`;
const iceBlock = (hp, max) => `<svg viewBox="0 0 64 64"><path d="M6 14l10-9h36l6 9v38l-8 8H14l-8-8z" fill="#8fd8f0" ${O}/><path d="M12 15l7-5h28l5 6-6 5H17z" fill="#dff8ff"/><path d="M13 24v26l5 5V28z" fill="#c4effb"/>${hp < max ? `<path d="M34 6l-6 18 10 8-8 14 5 13M28 24l-14 6M38 32l18-4" fill="none" stroke="#fff" stroke-width="2.600"/>` : ''}</svg>`;
const crack = `<path d="M34 8l-6 17 10 8-8 13 5 12M28 25l-13 6M38 33l17-4" fill="none" stroke="${K}" stroke-width="2.6" stroke-linecap="round"/>`;
const WALLS = [
  (hp, max) => `<svg viewBox="0 0 64 64">${[8, 24, 40].map((x) => `<path d="M${x} 58V16l8-10 8 10v42z" fill="#a9713c" ${O}/><path d="M${x + 5} 20v30" stroke="#7d4f27" stroke-width="2.4"/>`).join('')}<path d="M4 26h56v8H4zM4 44h56v8H4z" fill="#8a5a2e" ${O}/>${hp < max ? crack : ''}</svg>`,
  (hp, max) => `<svg viewBox="0 0 64 64"><path d="M5 58L9 30 20 10l18-5 17 14 4 39z" fill="#c8683f" ${O}/><path d="M20 10l8 20 27-11M28 30L22 58M9 30l19 0" fill="none" stroke="#8c3a28" stroke-width="3"/><path d="M22 13l14-5 6 5-14 8z" fill="#e8946a"/>${hp < max ? crack : ''}</svg>`,
  iceBlock,
  (hp, max) => `<svg viewBox="0 0 64 64"><path d="M6 58L10 24 26 6l20 4 12 24v24z" fill="#3b3348" ${O}/><path d="M26 6l4 24 28 4M30 30L24 58M10 24l20 6" fill="none" stroke="#6d5f88" stroke-width="2.6"/><path d="M27 10l16 3-10 12z" fill="#8f80ae"/><path d="M14 52l8-10 8 9 9-12 10 13" fill="none" stroke="#ff8a2a" stroke-width="3"/>${hp < max ? crack.replace(K, '#ffb13d') : ''}</svg>`
];
const wallPic = (hp, max) => WALLS[THEMES.indexOf(themeOf(n))](hp, max);

const THEMES = [
  { name: '꽃 들판', act: 0, skin: 0, bgm: 'act1', ground: ['#a9c66a', '#8fb254'], patch: '#c2d884', tuft: '#5f8a34', deco: ['#b388e8', '#fff2a8', '#ffffff'], rock: '#9aa3a8' },
  { name: '붉은 협곡', act: 2, skin: 2, bgm: 'act3', ground: ['#e3a65c', '#cf8a45'], patch: '#f0bd74', tuft: '#a5642c', deco: ['#b5583a', '#f6d39a', '#8c3a28'], rock: '#b5583a' },
  { name: '얼음 지대', act: 3, skin: 3, bgm: 'act4', ground: ['#cfeaf4', '#a9d3e6'], patch: '#eefaff', tuft: '#6fa9c4', deco: ['#ffffff', '#9fdcf5', '#e6f7ff'], rock: '#8fbfd6' },
  { name: '용암 지대', act: 4, skin: 4, bgm: 'act5', ground: ['#5a4450', '#3c2c36'], patch: '#6d5360', tuft: '#8a6a70', deco: ['#ff8a2a', '#ffd24a', '#d9452a'], rock: '#2a2028' }
];
let daily = ''; /* 오늘의 퍼즐이면 날짜(YYMMDD) */
const themeOf = (n) => daily ? THEMES[level[6] ? (level[6].f ? 3 : 1) : level[3].length ? 2 : 0] : THEMES[Math.min(3, Math.floor((n - 1) / 25))];
function paintGround(cv, W, H, t, seed) {
  const dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = Math.max(1, W * dpr); cv.height = Math.max(1, H * dpr);
  const c = cv.getContext('2d'); c.scale(dpr, dpr); let s = seed * 9301 + 49297; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, t.ground[0]); g.addColorStop(1, t.ground[1]); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = t.patch; c.globalAlpha = 0.45; for (let i = 0; i < 16; i++) { c.beginPath(); c.ellipse(r() * W, r() * H, 20 + r() * 60, 10 + r() * 30, r() * 3, 0, 7); c.fill(); } c.globalAlpha = 1;
  c.lineCap = 'round'; c.strokeStyle = t.tuft; c.lineWidth = 1.6;
  for (let i = 0; i < W * H / 2600; i++) { const x = r() * W, y = r() * H; if (t.act === 3) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + 7 * r(), y - 5 * r()); c.stroke(); } else { c.beginPath(); c.moveTo(x, y); c.lineTo(x - 3, y - 6); c.moveTo(x, y); c.lineTo(x + 3, y - 6); c.stroke(); } }
  if (t.act === 4) { /* 땅의 갈라진 틈으로 비치는 용암 */
    for (let i = 0; i < 9; i++) { let x = r() < 0.5 ? r() * W * 0.14 : W - r() * W * 0.14, y = r() * H; const p = [[x, y]]; for (let k = 0; k < 4; k++) { x += (r() - 0.5) * 34; y += 10 + r() * 22; p.push([x, y]); } [[7, '#d9452a'], [3, '#ffb13d']].forEach(([w, col]) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); p.forEach(([a, b], k) => (k ? c.lineTo(a, b) : c.moveTo(a, b))); c.stroke(); }); }
  }
  for (let i = 0; i < 70; i++) { c.fillStyle = t.deco[i % 3]; c.beginPath(); c.arc(r() * W, r() * H, 1 + r() * 2.200, 0, 7); c.fill(); }
  /* 가장자리의 바위 */
  for (let i = 0; i < 14; i++) { const x = i % 2 ? r() * W * 0.04 : W - r() * W * 0.04, y = r() * H, z = 6 + r() * 10; c.fillStyle = t.rock; c.strokeStyle = K; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x - z, y); c.lineTo(x - z * 0.5, y - z * 0.8); c.lineTo(x + z * 0.4, y - z); c.lineTo(x + z, y); c.closePath(); c.fill(); c.stroke(); }
  c.fillStyle = 'rgba(30,18,12,.28)'; const line = H * (5.2 / 9.6); c.setLineDash([9, 9]); c.lineWidth = 3; c.strokeStyle = 'rgba(30,18,12,.4)'; c.beginPath(); c.moveTo(8, line); c.lineTo(W - 8, line); c.stroke(); c.setLineDash([]);
}

let H, n = 0, level = null, st = null, history = [], undos = 3, busy = false, over = true, token = 0, foeNodes = new Map(), cells = [], sel = null, cur = null, hintT = 0, hintMove = null;
const active = () => $('screen-puzzle').classList.contains('active');
const blocked = () => busy || over || !$('modal').classList.contains('hidden');
const prog = () => H.meta.pz;
const count = () => Object.keys(prog()).length, stars = () => Object.values(prog()).reduce((a, b) => a + b, 0);
const unlocked = () => Math.min(LV.length, Math.max(0, ...Object.keys(prog()).map(Number)) + 1);

/* 화면 좌표: 세로는 "칸 높이" 단위, 전체 9.6칸 */
const ey = (r) => r, sy = (r) => 5.2 + r * 0.88;
const pctX = (c) => (c * 100) / 6, pctY = (u) => (u / 9.6) * 100;
const put = (node, c, u) => { node.style.left = pctX(c) + '%'; node.style.top = pctY(u) + '%'; };
function center(c, u) { const f = $('pz-field').getBoundingClientRect(), o = $('pz-fx').getBoundingClientRect(); return { x: f.left - o.left + ((c + 0.5) * f.width) / 6, y: f.top - o.top + ((u + 0.5) * f.height) / 9.6 }; }
const foeSkin = (f) => { const key = ['goblin', 'wolf', 'knight', 'golem'][Math.min(3, f.max - 1)]; return H.SKINS[themeOf(n).skin][key]; };

function fit() {
  if (!active()) return; const stage = $('pz-stage').getBoundingClientRect(); if (stage.width < 40 || stage.height < 40) return;
  const w = Math.floor(Math.min(stage.width - 8, ((stage.height - 8) / 9.6) * 6 / 0.94, 640)), h = Math.floor((w / 6) * 0.94 * 9.6);
  const f = $('pz-field'); f.style.width = w + 'px'; f.style.height = h + 'px'; f.style.setProperty('--c', w / 6 + 'px');
  paintGround($('pz-ground'), w, h, themeOf(n), n); H.FX.resize();
}

function drawFoe(f) {
  let node = foeNodes.get(f.id);
  if (!node) {
    node = el('div', 'pz-foe' + (f.wall ? ' wall' : '')); node.dataset.max = f.max; foeNodes.set(f.id, node); put(node, f.c, ey(f.r)); $('pz-units').append(node);
    node.innerHTML = f.wall ? '<div class="pic"></div>' : `<div class="hearts"></div><div class="pic"><img src="${H.ART.body[foeSkin(f)[0]]}" alt="${foeSkin(f)[1]}" draggable="false"></div>`;
    node.dataset.hp = '';
  }
  if (node.dataset.hp !== String(f.hp)) { node.dataset.hp = f.hp; if (f.wall) node.firstChild.innerHTML = wallPic(f.hp, f.max); else node.firstChild.innerHTML = heart.repeat(f.hp); }
}
function soldier(t, r, c) { const node = el('div', 'pz-man', SOLDIER[t]); node.dataset.k = FXKIND[t]; put(node, c, sy(r)); node.style.zIndex = 20 + r; $('pz-units').append(node); return node; }
function build() {
  $('pz-units').replaceChildren(); foeNodes = new Map(); st.foes.forEach(drawFoe);
  cells = st.board.map((row, r) => row.map((t, c) => soldier(t, r, c))); marks();
}
function marks() {
  cells.forEach((row, r) => row.forEach((node, c) => { const i = r * 6 + c; node.classList.toggle('ice', st.ice.includes(i)); node.classList.toggle('fire', st.fire.includes(i)); node.classList.toggle('sel', !!sel && sel[0] === r && sel[1] === c); node.classList.toggle('cur', !!cur && cur[0] === r && cur[1] === c); node.classList.toggle('hint', !!hintMove && ((hintMove[0] === r && hintMove[1] === c) || (hintMove[2] === r && hintMove[3] === c))); }));
}
function hud() {
  $('pz-num').textContent = daily ? '오늘' : n; $('pz-num').classList.toggle('day', !!daily); $('pz-moves').textContent = st.moves; $('pz-moves').parentNode.classList.toggle('low', st.moves <= 2);
  const foes = st.foes.filter((f) => !f.wall).length; $('pz-foes').textContent = foes;
  const w = $('pz-wind'); w.classList.toggle('hidden', st.wind < 0); if (st.wind >= 0) { const left = 3 - (st.turn % 3); w.style.top = pctY(sy(st.wind)) + '%'; w.classList.toggle('soon', left === 1); w.innerHTML = `<svg viewBox="0 0 30 20" aria-hidden="true"><path d="M2 6h18q5 0 5-3M2 11h24M2 16h16q5 0 5 3" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg><b>${left}</b>`; w.setAttribute('aria-label', `모래바람까지 ${left}수`); }
  $('pz-undo').disabled = !history.length || !undos || over; $('pz-undo').querySelector('small').textContent = undos;
}
function idle() { clearTimeout(hintT); const id = token; hintT = setTimeout(() => { if (id !== token || over) return; if (blocked()) return idle(); showHint(); }, 9000); }
function showHint() {
  if (over || busy) return; let best = null, score = -1;
  for (const m of C.moves(st)) { const s = C.clone(st), res = C.play(s, m); const v = res.steps.filter((x) => x.hits).reduce((a, x) => a + x.hits.reduce((b, h) => b + h.d, 0) + x.thaw.length * 0.5 + x.out.length * 0.8, 0); if (v > score) { score = v; best = m; } }
  hintMove = best; marks();
}

/* 오늘의 퍼즐: 2027-01-01 부터 하루에 한 판씩, 366판을 돌아가며 */
const dayNo = (d) => Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2027, 0, 1)) / 864e5), dayOf = (d) => H.dayKey(d).slice(3);
const todayDone = () => H.meta.dp.last === dayOf(new Date());
const streak = () => { const y = new Date(); y.setDate(y.getDate() - 1); const d = H.meta.dp; return d.last === dayOf(new Date()) || d.last === dayOf(y) ? d.run : 0; };
function start(num) {
  const today = num === 'day'; if (today) { const d = new Date(); daily = daily && n === 0 && active() ? daily : dayOf(d); const q = daily, back = new Date(2000 + +q.slice(0, 2), +q.slice(2, 4) - 1, +q.slice(4)); level = DAILY[((dayNo(back) % DAILY.length) + DAILY.length) % DAILY.length]; n = 0; } else { daily = ''; n = num; level = LV[n - 1]; }
  H.warmArt(themeOf(n).act); st = C.create(level); history = []; undos = 3; busy = false; over = false; token++; sel = cur = hintMove = null;
  H.showScreen('puzzle'); H.A.startBGM(themeOf(n).bgm); $('pz-banner').replaceChildren(); build(); hud(); fit(); H.FX.clear(); idle();
  $('pz-place').textContent = themeOf(n).name;
  const firstIce = LV.findIndex((l) => l[3].length) + 1, tips = { 1: '이웃한 병사를 밀어 바꿔 셋을 이으면 그 열의 맨 앞 적을 칩니다. 하트가 모두 없어지면 쓰러집니다.', 3: '가로로 맞추면 맞춘 열마다 1씩, 세로로 맞추면 한 열에 2의 피해를 줍니다. 남은 피해는 뒤의 적에게 넘어갑니다.', 15: '울타리는 뒤의 적을 막습니다. 먼저 부숴야 합니다.', [firstIce]: '얼어붙은 병사는 움직일 수 없습니다. 바로 옆에서 맞추면 녹습니다.', 26: '모래바람이 붑니다. 세 번 움직일 때마다 표시된 줄의 병사들이 오른쪽으로 한 칸씩 밀립니다. 숫자는 바람까지 남은 수입니다.', 76: '불붙은 병사는 움직일 수 없습니다. 바로 옆에서 맞추면 꺼지지만, 한 수 동안 하나도 끄지 못하면 옆으로 번집니다.' };
  if (daily && !todayDone()) { const f = level[6] || {}; H.openModal({ title: '오늘의 퍼즐', desc: f.f ? tips[76] : f.w != null ? tips[26] : level[3].length ? tips[firstIce] : '하루에 한 판, 모두가 같은 판을 풉니다. 정해진 횟수 안에 적을 모두 쓰러뜨리세요.', actions: [{ label: '시작', cls: 'btn-gold' }] }); }
  else if (tips[n] && !prog()[n]) H.openModal({ title: `${n}번째 판`, desc: tips[n], actions: [{ label: '시작', cls: 'btn-gold' }] });
}

async function act(m) {
  if (blocked()) return; const before = C.clone(st), res = C.play(st, m), id = token;
  clearTimeout(hintT); hintMove = sel = null;
  const [a, b, c, d] = m;
  const swapNodes = () => { const x = cells[a][b], y = cells[c][d]; cells[a][b] = y; cells[c][d] = x; put(y, b, sy(a)); put(x, d, sy(c)); y.style.zIndex = 20 + a; x.style.zIndex = 20 + c; };
  if (!res) { busy = true; marks(); swapNodes(); H.A.swap(); await wait(150); if (id !== token) return; swapNodes(); H.A.invalid(); await wait(150); if (id !== token) return; busy = false; idle(); return; }
  busy = true; history.push(before); marks(); swapNodes(); H.A.swap(); hud(); await wait(160); if (id !== token) return;
  let chain = 0;
  for (let k = 0; k < res.steps.length; k++) {
    const step = res.steps[k];
    if (step.spread != null) { const p = center(step.spread % 6, sy(Math.floor(step.spread / 6))); H.FX.burst(p.x, p.y, 'fire', 20); H.A.react('boom'); cells[Math.floor(step.spread / 6)][step.spread % 6].classList.add('fire'); banner('불이 번졌습니다'); await wait(260); if (id !== token) return; continue; }
    if (step.wind != null) { /* 한 줄이 오른쪽으로 밀리고, 끝 병사는 왼쪽에서 다시 나타남 */
      H.A.step(); banner('모래바람'); const row = cells[step.wind], last = row.pop(); row.unshift(last); last.style.transition = 'none'; put(last, -1, sy(step.wind)); void last.offsetWidth; last.style.transition = ''; row.forEach((x, c) => put(x, c, sy(step.wind))); await wait(300); if (id !== token) return; continue;
    }
    const pose = (suf, cls) => step.gone.forEach((i) => { const node = cells[Math.floor(i / 6)][i % 6], p = POSE[node.dataset.k + suf]; if (p) { node.firstChild.src = p; node.classList.add('pose'); } node.classList.remove('wind', 'strike'); node.classList.add(cls); });
    pose('_w', 'wind'); await wait(100); if (id !== token) return; pose('_s', 'strike');
    step.gone.forEach((i) => cells[Math.floor(i / 6)][i % 6].classList.add('go'));
    if (step.hits.length) H.A.match(FXKIND[step.hits[0].t], Math.min(5, 3 + Math.floor(step.gone.length / 4)), k + 1);
    /* 공격이 날아감 */
    step.hits.forEach((h, j) => { const node = foeNodes.get(h.id); if (!node) return; const row = parseFloat(node.style.top) / 100 * 9.6, to = center(h.col, row), from = center(h.col, sy(0)); H.FX.shoot(from.x, from.y, to.x, to.y, null, FXKIND[h.t], 18, 190, j * 25, () => H.FX.burst(to.x, to.y, FXKIND[h.t], 10)); });
    step.thaw.forEach((i) => { const p = center(i % 6, sy(Math.floor(i / 6))); H.FX.burst(p.x, p.y, 'ice', 16); });
    if (step.thaw.length) H.A.iceBreak();
    step.out.forEach((i) => { const p = center(i % 6, sy(Math.floor(i / 6))); H.FX.burst(p.x, p.y, 'enemy', 14); });
    await wait(230); if (id !== token) return;
    let dmg = false;
    step.hits.forEach((h) => { const node = foeNodes.get(h.id); if (!node) return; dmg = true; node.dataset.hp = h.left; const box = node.firstChild; if (node.classList.contains('wall')) box.innerHTML = wallPic(h.left, +node.dataset.max); else box.innerHTML = heart.repeat(h.left); node.classList.remove('hit'); void node.offsetWidth; node.classList.add('hit'); if (h.left <= 0) { foeNodes.delete(h.id); node.classList.add('dead'); if (node.classList.contains('wall')) H.A.iceBreak(); else H.A.down(); setTimeout(() => node.remove(), 320); } });
    if (dmg) H.A.hit('melee', k > 0);
    chain++; if (chain > 1) banner(`${chain}연쇄`);
    /* 빈자리 채우기 */
    const moved = [];
    for (let col = 0; col < 6; col++) {
      const old = cells.map((row) => row[col]), falls = step.falls.filter((f) => f.c === col);
      step.gone.filter((i) => i % 6 === col).forEach((i) => old[Math.floor(i / 6)].remove());
      falls.forEach((f) => { const node = f.from < C.ROWS ? old[f.from] : soldier(step.board[f.r][col], f.from, col); cells[f.r][col] = node; moved.push([node, f.r, col]); });
    }
    void $('pz-units').offsetWidth; moved.forEach(([node, r, col]) => { put(node, col, sy(r)); node.style.zIndex = 20 + r; });
    step.thaw.forEach((i) => cells[Math.floor(i / 6)][i % 6].classList.remove('ice')); step.out.forEach((i) => cells[Math.floor(i / 6)][i % 6].classList.remove('fire'));
    await wait(220); if (id !== token) return;
  }
  if (res.mixed) { banner('맞출 곳이 없어 병사들이 자리를 바꿉니다'); cells.flat().forEach((x) => x.remove()); cells = st.board.map((row, r) => row.map((t, col) => soldier(t, r, col))); }
  marks(); busy = false; hud();
  if (C.won(st)) return win();
  if (st.moves <= 0) return lose();
  idle();
}
function banner(text) { const b = $('pz-banner'); const node = el('span', '', text); b.replaceChildren(node); setTimeout(() => node.remove(), 1200); }
function winDaily() {
  const par = level[5], got = st.moves >= level[4] - par - 1 ? 3 : st.moves >= 1 ? 2 : 1, d = H.meta.dp, first = d.last < daily; /* 시계를 되돌려도 지난 날 기록은 늘지 않음 */
  if (first) { const y = new Date(2000 + +daily.slice(0, 2), +daily.slice(2, 4) - 1, +daily.slice(4)); y.setDate(y.getDate() - 1); d.run = d.last === dayOf(y) ? d.run + 1 : 1; d.last = daily; d.top = Math.max(d.top, d.run); d.n++; d.star = got; H.meta.metaGold += 20; } else if (d.last === daily) d.star = Math.max(d.star, got); H.saveMeta();
  const id = token; setTimeout(() => { if (id !== token) return; H.A.win(); H.openModal({ title: '오늘의 퍼즐 성공', desc: `${d.run}일 연속, 가장 긴 연속 ${d.top}일${first ? '<br>보관 골드 +20' : ''}`, body: [starRow(got)], actions: [H.shareBtn({ act: themeOf(0).act, title: `오늘의 퍼즐 20${daily.slice(0, 2)}.${daily.slice(2, 4)}.${daily.slice(4)}`, big: `별 ${got}개`, rows: [`${level[4] - st.moves}번 만에 성공`, `${d.run}일 연속`], heroes: [] }), { label: '판 고르기', go: () => open() }, { label: '첫 화면', cls: 'btn-gold', go: () => leave(() => H.showScreen('title')) }] }); }, 450);
}
const starRow = (got) => el('div', 'pz-stars', [1, 2, 3].map((i) => `<i class="${i <= got ? 'on' : ''}">★</i>`).join(''));
function win() {
  over = true; clearTimeout(hintT); hud();
  if (daily) return winDaily();
  const par = level[5], got = st.moves >= level[4] - par - 1 ? 3 : st.moves >= 1 ? 2 : 1, first = !prog()[n];
  prog()[n] = Math.max(got, prog()[n] || 0); const gold = first ? 10 : 0; H.meta.metaGold += gold; H.saveMeta();
  const id = token; setTimeout(() => { if (id !== token) return; H.A.win(); H.openModal({ title: n === LV.length ? '100판을 모두 풀었습니다' : `${n}번째 판 성공`, desc: `남은 이동 ${st.moves}번${gold ? `, 보관 골드 +${gold}` : ''}`, body: [starRow(got)], actions: [{ label: '판 고르기', go: () => open(n) }, { label: '다시 하기', go: () => start(n) }, ...(n < LV.length ? [{ label: '다음 판', cls: 'btn-gold', go: () => start(n + 1) }] : [])] }); }, 450);
}
function lose() {
  over = true; clearTimeout(hintT); hud(); H.A.lose();
  H.openModal({ title: '이동을 다 썼습니다', desc: `남은 적 ${st.foes.filter((f) => !f.wall).length}. 세로로 맞추거나 연쇄를 노리면 적게 움직이고 끝낼 수 있습니다.`, actions: [{ label: '판 고르기', go: () => open(n) }, ...(undos && history.length ? [{ label: '한 수 되돌리기', go: undo }] : []), { label: '다시 하기', cls: 'btn-gold', go: () => start(daily ? 'day' : n) }] });
}
function undo() {
  if (busy || !undos || !history.length || (over && C.won(st))) return; undos--; st = history.pop(); over = false; token++; sel = hintMove = null; H.A.ui(); build(); hud(); idle();
}
function leave(go) { token++; over = true; busy = false; clearTimeout(hintT); go(); }
function pause() {
  if (!active() || !$('modal').classList.contains('hidden')) return;
  H.openModal({ title: '잠시 멈춤', x: () => {}, actions: [{ label: '첫 화면', go: () => leave(() => H.showScreen('title')) }, { label: '판 고르기', go: () => open(n) }, { label: '설정', go: () => H.openSettings(pause) }, { label: '계속', cls: 'btn-gold' }] });
}

/* 판 고르기 */
function open(focus) {
  const top = unlocked(), at = focus || (active() && n ? n : top);
  const show = (tab, keep) => {
    const tabs = el('div', 'slots pz-tabs'); THEMES.forEach((t, i) => { const b = el('button', 'slot' + (i === tab ? ' sel' : ''), `${t.name}<small>${i * 25 + 1}~${i * 25 + 25}</small>`); b.onclick = () => { H.A.select(); show(i, true); }; tabs.append(b); });
    const grid = el('div', 'pz-grid'); for (let i = tab * 25 + 1; i <= tab * 25 + 25; i++) { const s = prog()[i], ok = i <= top || s; const b = el('button', 'pz-lv' + (ok ? '' : ' lock') + (i === top && !s ? ' next' : ''), ok ? `<b>${i}</b><span>${s ? '★'.repeat(s) : ''}</span>` : H.I.ui('lock')); b.setAttribute('aria-label', ok ? `${i}번째 판` : `${i}번째 판, 잠김`); b.onclick = () => { if (!ok) return H.A.invalid(); H.closeModal(); start(i); }; grid.append(b); }
    const dd = H.meta.dp, done = todayDone(), day = el('button', 'pz-day' + (done ? ' done' : ''), `<b>오늘의 퍼즐</b><span>${done ? `오늘은 풀었습니다 ${'★'.repeat(dd.star)}` : '하루에 한 판, 골드 20'}</span><em>${streak() ? `${streak()}일 연속` : ''}</em>`); day.onclick = () => { H.A.ui(); H.closeModal(); daily = ''; start('day'); };
    const rankBtn = document.createElement('button'); rankBtn.className = 'btn btn-stone'; rankBtn.textContent = '별 순위 보기'; rankBtn.onclick = () => leave(() => { H.closeModal(); H.showScreen('title'); H.openRank('pz'); });
    H.openModal({ keep, title: '전술 퍼즐', desc: `${count()} / ${LV.length} 풀이, 별 ${stars()}개. 정해진 횟수 안에 적을 모두 쓰러뜨리세요.`, body: [day, tabs, grid, rankBtn], wide: true, x: () => leave(() => H.showScreen('title')) });
  };
  token++; over = true; busy = false; clearTimeout(hintT); show(Math.floor((at - 1) / 25), false);
}

/* 손가락·마우스·자판 */
let drag = null;
function cellAt(ev) { const f = $('pz-field').getBoundingClientRect(), c = Math.floor(((ev.clientX - f.left) / f.width) * 6), u = ((ev.clientY - f.top) / f.height) * 9.6, r = Math.floor((u - 5.2) / 0.88); return c >= 0 && c < 6 && r >= 0 && r < C.ROWS ? [r, c] : null; }
function init(hooks) {
  H = hooks; const f = $('pz-field');
  $('pz-pause').innerHTML = H.I.ui('pause'); $('pz-retry').innerHTML = H.I.ui('retry'); $('pz-undo').innerHTML = `<span aria-hidden="true">↶</span><small></small>`;
  $('pz-pause').onclick = pause; $('pz-retry').onclick = () => { if (!busy) { H.A.ui(); start(daily ? 'day' : n); } }; $('pz-undo').onclick = undo;
  f.addEventListener('pointerdown', (ev) => { if (!ev.isPrimary || blocked()) return; const p = cellAt(ev); if (!p) return; cur = null; if (st.fire.includes(p[0] * 6 + p[1])) { H.A.invalid(); banner('불붙었습니다. 옆에서 맞추면 꺼집니다'); return; } if (st.ice.includes(p[0] * 6 + p[1])) { H.A.invalid(); banner('얼어붙었습니다. 옆에서 맞추면 녹습니다'); return; } try { f.setPointerCapture(ev.pointerId); } catch {} drag = { p, x: ev.clientX, y: ev.clientY }; });
  f.addEventListener('pointermove', (ev) => { if (!drag || !ev.isPrimary || blocked()) return; const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y; if (Math.hypot(dx, dy) < (f.clientWidth / 6) * 0.32) return; const [r, c] = drag.p; drag = null; let u = r, v = c; if (Math.abs(dx) > Math.abs(dy)) v += Math.sign(dx); else u += Math.sign(dy); if (u >= 0 && u < C.ROWS && v >= 0 && v < 6) act([r, c, u, v]); });
  f.addEventListener('pointerup', () => { const d = drag; drag = null; if (!d || blocked()) return; const [r, c] = d.p; if (sel && Math.abs(sel[0] - r) + Math.abs(sel[1] - c) === 1) return act([sel[0], sel[1], r, c]); sel = sel && sel[0] === r && sel[1] === c ? null : [r, c]; H.A.select(); marks(); });
  f.addEventListener('pointercancel', () => { drag = null; });
  addEventListener('keydown', (ev) => {
    if (!active() || ev.ctrlKey || ev.metaKey || ev.altKey || !$('modal').classList.contains('hidden')) return;
    const k = ev.key, D = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[k];
    if (k === 'Escape' || k.toLowerCase() === 'p') { ev.preventDefault(); return pause(); }
    if (k.toLowerCase() === 'z') return undo();
    if (D) { ev.preventDefault(); if (blocked()) return; const p = cur || [2, 2], u = cur ? p[0] + D[0] : p[0], v = cur ? p[1] + D[1] : p[1]; if (u < 0 || u >= C.ROWS || v < 0 || v > 5) return; cur = [u, v]; if (sel) { const s = sel; sel = null; return act([s[0], s[1], u, v]); } marks(); }
    else if ((k === ' ' || k === 'Enter') && cur && !blocked()) { ev.preventDefault(); sel = sel ? null : cur.slice(); marks(); }
  });
}
return { init, open, start, fit, count, stars, todayDone, total: LV.length, act, showHint, get state() { return st; }, get busy() { return busy; }, get over() { return over; } };
})();
