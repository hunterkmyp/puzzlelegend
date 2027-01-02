// 퍼즐 레전드: 멜리스의 방패선 — 게임 본체
(function () {
  "use strict";
  const ROWS = 6, COLS = 6;
  const DEFENSE_Y = 78; // 적이 성벽에 닿는 위치
  const WARN_Y = 56;    // 위험 표시 시작
  const RANGED_Y = 30;  // 원거리 적이 멈춰 쏘는 위치
  const TICK = 220;
  // 장별 난이도: 적의 체력과 걸음 속도에 곱하는 값
  const LEVEL = [{ hp: 1.1, speed: 1.35 }, { hp: 1.35, speed: 1.6 }, { hp: 1.6, speed: 1.8 }, { hp: 1.8, speed: 1.95 }, { hp: 2, speed: 2.1 }];

  // 난이도: 적의 체력 · 걸음 · 공격에 곱하는 값. tag 는 순위판 이름 뒤에 붙는 글자
  const DIFF = { e: { name: "쉬움", hp: 0.8, speed: 0.85, dmg: 0.8, tag: "E" }, n: { name: "보통", hp: 1, speed: 1, dmg: 1, tag: "" }, h: { name: "어려움", hp: 1.25, speed: 1.12, dmg: 1.2, tag: "H" } };

  const Puzzle = window.PLPuzzle, Rank = window.PLRank, Story = window.PLStory, POSE = window.PLPoses || {};
  const { UNIT_TYPES, UNITS, ACTS, SKINS, HEROES, ENEMIES, WAVE_MODULES, RELICS } = window.PLData;
  const A = window.PLAudio, I = window.PLIcons, FX = window.PLFX, Scene = window.PLScene, ART = window.PLArt;
  const SAVE_KEY = "pl_melis_meta_v1", RUN_KEY = "pl_melis_run_v1", TUT_KEY = "pl_tut_done";
  const SHORT_TO_UNIT = { I: "infantry", K: "knight", A: "archer", B: "berserk", M: "mage", H: "healer" };
  const touch = matchMedia("(pointer: coarse)").matches;

  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const heroOf = (id) => HEROES.find((h) => h.id === id);
  const face = (id) => `<img class="face" src="${ART.pr[id]}" alt="" draggable="false">`;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  // 저장소가 막히거나 가득 차면(시크릿 창 등) 이 창이 열려 있는 동안만 기억해 두고, 첫 화면에서 알린다
  const mem = new Map();
  const store = { get(k) { if (mem.has(k)) return mem.get(k); try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); mem.delete(k); } catch { mem.set(k, v); } }, del(k) { mem.delete(k); try { localStorage.removeItem(k); } catch {} } };
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k); // Object.hasOwn 이 없는 구형 아이폰(iOS 15.3 이하)에서도 열리게
  // 한글 입력 상태에서는 글쇠 이름이 ㅔ, ㄹ 로 오므로 자판 위치로 읽는다
  const keyOf = (ev) => (/^[ -~]$/.test(ev.key) || !/^Key[A-Z]$/.test(ev.code || "") ? ev.key : ev.code.slice(3)).toLowerCase();
  // dvh 를 모르는 구형 브라우저: 화면 높이를 재서 대신 넣는다
  if (!CSS.supports("height", "1dvh")) {
    const vh = () => document.documentElement.style.setProperty("--vh", innerHeight / 100 + "px"); vh(); addEventListener("resize", vh);
    fetch("style.css").then((x) => x.text()).then((t) => { const n = document.createElement("style"); n.textContent = t.replace(/([\d.]+)dvh/g, "calc($1 * var(--vh))"); document.head.append(n); dispatchEvent(new Event("resize")); }).catch(() => {});
  }
  // 받침에 맞는 조사
  const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return w + (c >= 0 && c < 11172 && c % 28 ? a : b); };

  // ===== 계속 남는 기록 =====
  // 저장값은 사람이 고칠 수 있으므로 읽을 때마다 숫자 · 이름 · 모양을 모두 확인한다
  const int = (v, lo, hi, d) => (typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.floor(v))) : d);
  const num = (v, lo, hi, d) => (typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
  const obj = (o) => (o && typeof o === "object" && !Array.isArray(o) ? o : {});
  const pickMap = (o, key, val) => { const out = {}; Object.entries(obj(o)).forEach(([k, v]) => { const x = key(k) ? val(v) : null; if (x != null) out[k] = x; }); return out; };
  // 오늘의 퍼즐: last 마지막으로 푼 날(YYMMDD), run 연속 일수, top 가장 긴 연속, n 푼 날 수, star 그날 별
  const dailyOf = (o) => { o = obj(o); return { last: typeof o.last === "string" && /^\d{6}$/.test(o.last) ? o.last : "", run: int(o.run, 0, 9999, 0), top: int(o.top, 0, 9999, 0), n: int(o.n, 0, 9999, 0), star: int(o.star, 0, 3, 0) }; };
  function cleanMeta(raw) {
    raw = obj(raw);
    const known = (a) => (Array.isArray(a) ? [...new Set(a.filter((x) => heroOf(x)))] : []);
    const start = ["leon", "serafina", "voltz", "silvania", "nerissa"], sel = known(raw.selectedHeroIds), un = known(raw.unlockedHeroes), lv = obj(raw.unitLv), cl = obj(raw.cl);
    const isBoard = (k) => /^((run|def)[EH]?|pz|day\d{6})$/.test(k), score = (v) => int(v, 1, 50150, null);
    const stage = (o) => ({ max: int(o.max, 1, 50, 1), stars: pickMap(o.stars, (k) => /^([1-9]|[1-4]\d|50)$/.test(k), (v) => (["S", "A", "B"].includes(v) ? v : null)) });
    return {
      metaGold: int(raw.metaGold, 0, 9999999, 0), bestAct: int(raw.bestAct, 1, 5, 1), diff: has(DIFF, raw.diff) ? raw.diff : "n",
      unitLv: Object.fromEntries(UNIT_TYPES.map((t) => [t, int(lv[t], 1, 999, 1)])),
      unlockedHeroes: un.length >= 3 ? un : start, selectedHeroIds: sel.length === 3 ? sel : start.slice(0, 3),
      clearedPuzzles: Array.isArray(raw.clearedPuzzles) ? raw.clearedPuzzles.filter((x) => Number.isInteger(x) && x > 0 && x <= 100).slice(0, 100) : [],
      pz: pickMap(raw.pz, (k) => /^([1-9]\d?|100)$/.test(k), (v) => int(v, 1, 3, null)),
      // 방어전 기록은 난이도마다 따로. 예전 기록은 보통으로 옮김
      cl: { e: stage(obj(cl.e)), n: stage(raw.cl ? obj(cl.n) : { max: raw.classicMax, stars: raw.stars }), h: stage(obj(cl.h)) },
      totalWins: int(raw.totalWins, 0, 9999999, 0), sGrades: int(raw.sGrades, 0, 9999999, 0), ultCount: int(raw.ultCount, 0, 9999999, 0),
      ach: Array.isArray(raw.ach) ? [...new Set(raw.ach.filter((x) => typeof x === "string" && /^[a-z0-9_]{1,20}$/.test(x)))].slice(0, 40) : [],
      nick: typeof raw.nick === "string" ? cleanNick(raw.nick) : "", best: pickMap(raw.best, isBoard, score), sent: pickMap(raw.sent, isBoard, score),
      seen: Array.isArray(raw.seen) ? [...new Set(raw.seen.filter((x) => typeof x === "string" && /^[ab][0-4][a-z]{1,10}$/.test(x)))].slice(0, 120) : [], // 이미 본 이야기
      dp: dailyOf(raw.dp)
    };
  }
  // 닉네임: 안 보이는 글자·방향 바꾸는 글자를 빼고, 이모지가 반으로 잘리지 않게 12자까지
  function cleanNick(t) { let out = ""; for (const ch of String(t).normalize("NFC").replace(/[\p{C}\p{Zl}\p{Zp}\u115F\u1160\u3164\uFFA0\u2800<>&"]/gu, "").replace(/\s+/g, " ").trim()) { if (out.length + ch.length > 12) break; out += ch; } return /[\p{L}\p{N}\p{P}\p{S}]/u.test(out) ? out.trim() : ""; }
  function loadMeta() { let raw = {}; try { raw = JSON.parse(store.get(SAVE_KEY) || "{}"); } catch {} return cleanMeta(raw); }
  const meta = loadMeta();
  const ACH_LIST = [
    { id: "first_win", icon: "trophy", name: "첫 승전보", desc: "전투에서 한 번 이기기", bonus: 15, ok: () => meta.totalWins >= 1 },
    { id: "grade_s", icon: "boss", name: "완벽한 지휘관", desc: "전투에서 S등급 받기", bonus: 20, ok: () => meta.sGrades >= 1 },
    { id: "ult_use", icon: "burn", name: "다섯이 하나로", desc: "다섯 개를 맞춰 필살기 쓰기", bonus: 15, ok: () => meta.ultCount >= 1 },
    { id: "puzzle_1", icon: "puzzle", name: "지략가", desc: "전술 퍼즐 한 판 풀기", bonus: 15, ok: () => meta.clearedPuzzles.length + Object.keys(meta.pz).length >= 1 },
    { id: "puzzle_all", icon: "bible", name: "멜리스의 책사", desc: "전술 퍼즐 100판 모두 풀기", bonus: 50, ok: () => Object.keys(meta.pz).length >= 100 },
    { id: "act_2", icon: "compass", name: "가을 숲 돌파", desc: "원정에서 2장에 도착하기", bonus: 25, ok: () => meta.bestAct >= 2 },
    { id: "upgrade_1", icon: "forge", name: "강철의 병영", desc: "병영에서 병종 강화하기", bonus: 15, ok: () => Object.values(meta.unitLv).some((v) => v >= 2) },
    { id: "classic_5", icon: "castle", name: "왕국의 수호자", desc: "방어전 5단계까지 가기", bonus: 25, ok: () => Object.values(meta.cl).some((c) => c.max >= 5) }
  ];
  function toast(html) { const t = el("div", "toast", html); $("toast-box").append(t); setTimeout(() => t.remove(), 2800); }
  function saveMeta() {
    ACH_LIST.forEach((a) => { if (!meta.ach.includes(a.id) && a.ok()) { meta.ach.push(a.id); meta.metaGold += a.bonus; toast(`${I.art(a.icon)} 업적 「${a.name}」 골드 +${a.bonus}`); } });
    store.set(SAVE_KEY, JSON.stringify(meta));
  }

  // ===== 원정 번호로 정해지는 난수 =====
  function hashSeed(str) { let h = 2166136261 >>> 0; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function makeRng(seed) { let t = seed >>> 0; return () => { t += 0x6D2B79F5; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; }
  const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];

  // ===== 지금 상태 =====
  const RUN0 = () => ({ hp: 100, maxHp: 100, gold: 30, atkBonus: 0, energyMult: 1, healMult: 1, comboMult: 0, knockMult: 1, bigMatchMult: 1 });
  const state = Object.assign({
    mode: "rogue", diff: "n", classicStage: 1, seedStr: "MELIS", rng: Math.random, actIdx: 0, relics: [], heroes: [],
    map: [], currentRow: 0, lastNodeId: null, clearedIds: new Set(), activeNode: null,
    board: [], cells: [], selected: null, cursor: null, busy: false, enemies: [], seq: 1, waveIdx: 0, waveTotal: 0, waveList: [],
    energy: 0, combo: 1, maxCombo: 1, time: 0, paused: false, speed: 1, weakCol: -1, 
    locked: new Set(), fire: new Set(), wind: -1, moved: 0, doused: false, bossTick: 0, burnTick: 0, battle: 0, over: true, gap: false, hint: null, hintTimer: 0, tickTimer: 0
  }, RUN0());
  const theAct = () => ACTS[Math.min(state.actIdx, ACTS.length - 1)];
  const inBattle = () => screens.battle.classList.contains("active");
  const modalOpen = () => !$("modal").classList.contains("hidden") || !$("story").classList.contains("hidden");

  const screens = { title: $("screen-title"), map: $("screen-map"), battle: $("screen-battle"), puzzle: $("screen-puzzle") };
  // 그 장에 나오는 그림만 미리 받아 둠
  const got = new Set();
  function warmArt(act, boss) { const keys = [...new Set(Object.values(SKINS[act]).map((x) => x[0]))]; if (boss) keys.push(...["", "_w", "_k", "_c"].map((x) => ACTS[act].bossBody + x)); keys.forEach((k) => { const u = ART.body[k]; if (u && !got.has(u)) { got.add(u); new Image().src = u; } }); }
  function showScreen(name) {
    if (!screens[name].classList.contains("active")) calm();
    Object.values(screens).forEach((s) => s.classList.remove("active"));
    screens[name].classList.add("active");
    if (name !== "battle") { FX.setAct(-1); FX.clear(); A.setHeat(0); }
    FX.init($(name === "puzzle" ? "pz-fx" : "fx"));
    if (name === "title") { A.startBGM("title"); renderTitle(); }
    if (name === "map") { A.startBGM("map"); renderMap(); warmArt(state.actIdx, true); }
    layout();
  }
  function layout() {
    const paint = (id, fn) => { const c = $(id), b = c.getBoundingClientRect(); if (b.width > 4 && b.height > 4) fn(c, b.width, b.height); };
    if (screens.title.classList.contains("active")) paint("title-scene", (c, w, h) => Scene.paint(c, w, h, Math.min(4, meta.bestAct - 1), 0.52));
    if (screens.map.classList.contains("active")) { fitRelics(); fitMap(); paint("map-paper", (c, w, h) => Scene.parchment(c, w, h, state.actIdx)); drawLines(); }
    Puzzle.fit();
    if (inBattle()) { paint("field-scene", (c, w, h) => Scene.paint(c, w, h, state.actIdx, 0.24)); FX.resize(); }
  }
  // 유물이 한 줄에 다 안 들어가면 들어가는 만큼만 보이고 나머지는 +개수로
  function fitRelics() {
    const box = $("map-relics"), L = [...box.querySelectorAll(".rl")], old = box.querySelector(".more"); if (old) old.remove(); L.forEach((x) => { x.hidden = false; }); if (!L.length || box.scrollWidth <= box.clientWidth) return;
    const more = el("b", "more"); box.append(more); let n = 0; while (L.length && (n === 0 || box.scrollWidth > box.clientWidth)) { L.pop().hidden = true; more.textContent = L.length ? `+${++n}` : `유물 ${++n}`; }
  }
  // 세로 화면에서 칸이 위쪽 상태 줄을 덮지 않게, 남은 높이에 맞춰 칸 크기를 정한다
  function fitMap() {
    const box = $("map-nodes"), n = state.map.length; box.style.removeProperty("--ns"); if (!n || getComputedStyle(box).flexDirection !== "column-reverse") return;
    const name = box.querySelector(".node b"), t = (name ? name.offsetHeight : 18) + 3; box.style.setProperty("--ns", Math.max(26, Math.floor((box.clientHeight - n * t) / (n - 1 + 1.5))) + "px");
  }
  let rz = 0; const relayout = () => { clearTimeout(rz); rz = setTimeout(layout, 60); };
  addEventListener("resize", relayout); addEventListener("orientationchange", relayout);

  // 폰에서는 처음 누를 때 전체화면으로
  function goFull() { const d = document.documentElement; if (!document.fullscreenElement && d.requestFullscreen) d.requestFullscreen({ navigationUI: "hide" }).catch(() => {}); }
  let woke = false;
  addEventListener("pointerup", () => { A.unlock(); if (!woke) { woke = true; A.warm(); if (touch) goFull(); } }, true);
  addEventListener("keydown", () => { A.unlock(); if (!woke) { woke = true; A.warm(); } }, true);

  // ===== 이야기 =====
  // lines: [{who 영웅 id | "boss" | "" 해설, text}]
  let talk = null;
  function say(lines, done) {
    const box = $("story"), prev = document.activeElement; let i = -1;
    const end = () => { talk = null; calm(); box.classList.add("hidden"); if (prev && prev.focus) prev.focus({ preventScroll: true }); done && done(); };
    const next = () => {
      const l = lines[++i]; if (!l) return end(); if (i) A.select(); const h = l.who && l.who !== "boss" ? heroOf(l.who) : null, bossy = l.who === "boss";
      $("story-face").innerHTML = h ? face(h.id) : bossy ? `<img src="${ART.body[theAct().bossBody]}" alt="">` : ""; $("story-face").className = bossy ? "boss" : h ? "" : "hidden";
      $("story-name").textContent = h ? h.name : bossy ? theAct().boss : ""; $("story-text").textContent = l.text; $("story-next").textContent = i === lines.length - 1 ? "계속" : "다음";
    };
    talk = { next, end }; calm(); box.classList.remove("hidden"); next(); $("story-next").focus({ preventScroll: true });
  }
  $("story-skip").onclick = () => { if (talk) { A.ui(); talk.end(); } };
  $("story").onclick = (e) => { if (talk && e.target.closest("#story-skip") === null) talk.next(); };
  addEventListener("keydown", (e) => { if (!talk) return; e.stopImmediatePropagation(); if (e.key === "Escape") { e.preventDefault(); talk.end(); } else if (e.key === "Tab") { e.preventDefault(); $(document.activeElement === $("story-next") ? "story-skip" : "story-next").focus(); } else if ((e.key === " " || e.key === "Enter") && !e.repeat && document.activeElement !== $("story-skip")) { e.preventDefault(); talk.next(); } }, true);
  function tell(kind, done) { // 같은 장을 같은 대장으로 이미 봤으면 건너뜀
    const a = state.actIdx, [h, k] = state.heroes, key = kind + a + h.id; if (meta.seen.includes(key)) return done && done(); meta.seen.push(key); saveMeta();
    say(kind === "a" ? [{ text: Story.act[a] }, { who: h.id, text: Story.lead[h.id][a] }, { who: k.id, text: Story.lead[k.id][a] }] : [{ who: "boss", text: Story.boss[a] }, { who: h.id, text: Story.cry[h.id] }], done);
  }

  // 두 번 누르기 막기: 창이나 화면이 바뀐 뒤 0.35초 안의 누름은 무시한다 (누른 때로 재서 느린 기기에서도 맞음, 글쇠는 그대로)
  const CALM = 350; let shownAt = -1e9, held0 = 0;
  const calm = () => { shownAt = held0 = performance.now(); };
  document.addEventListener("click", (e) => { if (!e.detail || !e.isTrusted || e.timeStamp - shownAt >= CALM) return; e.preventDefault(); e.stopPropagation(); if (e.timeStamp - held0 < 1500) shownAt = Math.max(shownAt, e.timeStamp); }, true); // 계속 두드리는 동안은 1.5초까지 더 기다림

  // ===== 창 =====
  let onX = null;
  let from = null; // 창을 열기 전에 초점이 있던 곳
  function closeModal() {
    if (modalOpen()) calm();
    $("modal").classList.add("hidden"); onX = null; const f = from; from = null;
    if (inBattle()) bd.focus({ preventScroll: true }); else if (f && f.isConnected && f.offsetParent) f.focus({ preventScroll: true }); else if (document.activeElement) document.activeElement.blur();
  }
  const inSheet = () => [...$("sheet").querySelectorAll("button, input")].filter((x) => !x.disabled && x.offsetParent);
  // o: {title, desc, body:[노드], actions:[{label,cls,go,icon}], x:닫기 함수, wide, layout:"grid"|"trio"}
  function openModal(o) {
    const keep = modalOpen() && o.keep ? $("modal-body").scrollTop : 0, act = document.activeElement, spot = o.keep ? inSheet().indexOf(act) : -1; if ($("modal").classList.contains("hidden")) from = act;
    if (!o.keep) { A.open(); calm(); }
    $("sheet").className = "sheet" + (o.wide ? " wide" : "");
    $("modal-title").textContent = o.title; $("modal-desc").innerHTML = o.desc || "";
    const b = $("modal-body"); b.className = "sheet-body " + (o.layout || ""); b.replaceChildren(...(o.body || [])); b.classList.toggle("hidden", !(o.body || []).length);
    $("modal-actions").replaceChildren(...(o.actions || []).map((a) => { const n = el("button", "btn " + (a.cls || "btn-stone"), (a.icon ? I.ui(a.icon) : "") + a.label); n.onclick = () => { A.ui(); if (!a.stay) closeModal(); a.go && a.go(); }; return n; }));
    onX = o.x || null; $("modal-x").classList.toggle("hidden", !onX);
    $("modal").classList.remove("hidden"); ((spot >= 0 && inSheet()[spot]) || $("sheet")).focus({ preventScroll: true }); b.scrollTop = keep;
  }
  $("modal-x").innerHTML = I.ui("close");
  $("modal-x").onclick = () => { const f = onX; A.close(); closeModal(); f && f(); };
  $("modal").onclick = (e) => { if (e.target === $("modal") && onX) $("modal-x").onclick(); };
  function card(o) {
    const n = el(o.go ? "button" : "div", "card" + (o.off ? " off" : "") + (o.picked ? " picked" : ""), `<span class="pic">${o.pic}</span><span class="t"><b>${o.title}</b><span>${o.desc}</span></span>${o.cost != null ? `<span class="cost${o.off ? " short" : ""}">${I.art("gold")}${o.cost}</span>` : ""}`);
    if (o.go) n.onclick = () => { if (o.off) { A.invalid(); return; } if (!o.stay) closeModal(); o.go(); };
    return n;
  }

  // ===== 1. 첫 화면 =====
  function renderTitle() {
    $("title-heroes").replaceChildren(...[1, 0, 2].map((i) => { const im = new Image(); im.src = ART.hero[meta.selectedHeroIds[i]]; im.alt = ""; im.draggable = false; return im; }));
    $("title-meta").innerHTML = `${I.art("gold")} 보관 골드 ${meta.metaGold}`;
    const foot = document.querySelector(".title-foot"); if (mem.size && !$("nosave")) { const n = el("p", "", "이 창에서는 기록이 저장되지 않습니다"); n.id = "nosave"; foot.after(n); } else if (!mem.size && $("nosave")) $("nosave").remove();
    const run = loadRun(); $("btn-resume").classList.toggle("hidden", !run); $("btn-start").classList.toggle("hidden", !!run);
    if (run) $("btn-resume").textContent = `${run.actIdx + 1}장 원정 이어 가기${run.diff === "n" ? "" : ` (${DIFF[run.diff].name})`}`;
    $("btn-classic").innerHTML = `${I.art("castle")}방어전<small>${meta.cl[meta.diff].max} / 50단계</small>`;
    $("btn-puzzle-mode").innerHTML = `${I.art("puzzle")}전술 퍼즐<small>${Puzzle.todayDone() ? `${Puzzle.count()} / ${Puzzle.total} 풀이` : "오늘의 퍼즐 도착"}</small>`;
  }
  function initTitle() {
    $("title-sun").src = ART.emblem;
    $("btn-daily").innerHTML = `${I.art("calendar")}오늘의 원정<small>매일 새 지도</small>`;
    $("btn-roster").innerHTML = `${I.art("helm")}영웅 편성`; $("btn-barracks").innerHTML = `${I.art("forge")}병영 강화`; $("btn-ach").innerHTML = `${I.art("trophy")}업적`;
    $("btn-guide").innerHTML = I.ui("book"); $("btn-settings").innerHTML = $("btn-map-set").innerHTML = I.ui("gear"); $("btn-map-home").innerHTML = I.ui("home");
    $("btn-pause").innerHTML = I.ui("pause"); $("btn-speed").innerHTML = I.ui("fast");
    $("title-heroes").onclick = openRoster;
    $("btn-rank").innerHTML = `${I.art("trophy")}순위`; $("btn-rank").onclick = () => openRank();
    $("btn-resume").onclick = () => { A.ui(); askResume(); };
    $("btn-start").onclick = () => { A.ui(); askNewRun(); };
    $("btn-daily").onclick = () => { A.ui(); const d = new Date(), seed = `DAILY-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`; confirmLose(() => startRun(seed), "오늘의 원정"); };
    $("btn-classic").onclick = openStages; $("btn-puzzle-mode").onclick = () => Puzzle.open(); $("btn-roster").onclick = openRoster; $("btn-barracks").onclick = openBarracks; $("btn-ach").onclick = openAch;
    $("btn-guide").onclick = () => openGuide(); $("btn-settings").onclick = $("btn-map-set").onclick = () => openSettings();
    $("side-units").innerHTML = UNIT_TYPES.map((t) => `<li>${I.crest(t)}<div><b>${UNITS[t].name}</b><span>${ROLE[t]}</span></div></li>`).join("");
  }
  const ROLE = { infantry: "고르게 강합니다", knight: "중장갑을 뚫고 적을 밀어냅니다", archer: "뒤에서 쏘는 적을 먼저 노립니다", berserk: "가장 세고, 기름에 불을 붙입니다", mage: "갑옷을 무시하고, 젖은 적에 2배", healer: "성벽을 고치고 얼음을 녹입니다" };

  function confirmLose(go, what) {
    if (!loadRun()) return go();
    openModal({ title: `${what}을 새로 시작할까요?`, desc: "하던 원정은 지워집니다.", x: () => {}, actions: [{ label: "하던 원정 두기" }, { label: "새로 시작", cls: "btn-red", go }] });
  }
  function askResume() {
    const r = loadRun(); if (!r) return renderTitle();
    openModal({ title: "하던 원정이 있습니다", desc: `${DIFF[r.diff].name} 난이도, ${ACTS[r.actIdx].name}, 성벽 ${Math.ceil(r.hp)}/${r.maxHp}, 유물 ${r.relics.length}개`, x: () => {}, actions: [{ label: "새 원정", go: askNewRun }, { label: "이어 가기", cls: "btn-gold", go: () => resumeRun(r) }] });
  }
  function diffRow(cur, go) { const box = el("div", "slots full"); Object.entries(DIFF).forEach(([k, d]) => { const b = el("button", "slot" + (k === cur ? " sel" : ""), d.name); b.setAttribute("aria-pressed", k === cur); b.onclick = () => { A.select(); go(k); }; box.append(b); }); return box; }
  const setDiff = (k) => { meta.diff = k; saveMeta(); };
  function askNewRun(name = "") {
    const box = el("div", "seed", `<input id="seed-input" maxlength="14" placeholder="원정 이름 (비워 두면 새 지도)" autocomplete="off" autocapitalize="characters" aria-label="원정 이름">`), input = box.firstChild; input.value = typeof name === "string" ? name : "";
    const go = () => { const v = input.value.trim().toUpperCase(); if (v.startsWith("DAILY")) { A.invalid(); return toast("<span>DAILY로 시작하는 이름은 오늘의 원정에서만 씁니다.</span>"); } closeModal(); startRun(v || "MELIS-" + Math.random().toString(36).slice(2, 6).toUpperCase(), meta.diff); };
    input.onkeydown = (e) => { e.stopPropagation(); if (e.key === "Enter" && !e.isComposing) go(); };
    const start = el("button", "btn btn-gold", "출발"); start.onclick = () => { A.ui(); go(); };
    openModal({ title: "새 원정", desc: "다섯 지역을 지나 말라카르의 그림자를 막아 내세요. 친구와 같은 이름을 쓰면 같은 지도가 나옵니다.", body: [diffRow(meta.diff, (k) => { const v = input.value; setDiff(k); askNewRun(v); }), box, start], x: () => {} });
  }

  function openStages() {
    A.ui(); const g = el("div", "stages"), cl = meta.cl[meta.diff];
    ACTS.forEach((a, ai) => {
      g.append(el("h4", "", a.name));
      for (let i = 1; i <= 10; i++) { const st = ai * 10 + i, open = st <= cl.max, gr = cl.stars[st];
        const b = el("button", "stage" + (open ? "" : " locked") + (st === cl.max ? " next" : ""), i === 10 ? I.art("boss") : i === 5 ? I.art("elite") : String(i));
        b.setAttribute("aria-label", `${ai + 1}장 ${i}단계${open ? "" : " 잠김"}`); if (gr) b.style.background = { S: "#f6b8a8", A: "#b9d8f2", B: "#dfe4e2" }[gr];
        b.onclick = () => { if (!open) return A.invalid(); closeModal(); launchStage(st, meta.diff); }; g.append(b); }
    });
    openModal({ title: "방어전", desc: "50단계를 차례로 막아 냅니다. 색은 받은 등급입니다: 빨강 S, 파랑 A, 회색 B", body: [diffRow(meta.diff, (k) => { setDiff(k); openStages(); }), g], x: renderTitle, wide: true });
    requestAnimationFrame(() => { const n = g.querySelector(".next"); if (n) n.scrollIntoView({ block: "center" }); });
  }
  function openBarracks(keep) {
    if (keep !== true) A.ui();
    openModal({ keep: keep === true, title: "병영 강화", desc: `보관 골드 <b>${meta.metaGold}</b>. 강화는 모든 전투에 계속 남습니다.`, wide: true, layout: "grid", x: () => showScreen("title"),
      body: UNIT_TYPES.map((t) => { const lv = meta.unitLv[t] || 1, cost = lv * 20; return card({ pic: I.crest(t), title: `${UNITS[t].name} ${lv}단계`, desc: t === "healer" ? "올릴 때마다 회복 +10%" : "올릴 때마다 공격 +10%", cost, off: meta.metaGold < cost, stay: true, go: () => { meta.metaGold -= cost; meta.unitLv[t] = lv + 1; saveMeta(); A.buy(); openBarracks(true); } }); }) });
  }
  let slot = 0;
  function openRoster(keep) {
    if (keep !== true) { A.ui(); slot = 0; }
    const s = el("div", "slots full"); meta.selectedHeroIds.forEach((id, i) => { const b = el("button", "slot" + (i === slot ? " sel" : ""), face(id) + heroOf(id).name); b.onclick = () => { slot = i; A.select(); openRoster(true); }; s.append(b); });
    openModal({ keep: keep === true, title: "영웅 편성", desc: "바꿀 자리를 고른 뒤 영웅을 누르세요.", wide: true, layout: "grid", x: () => showScreen("title"),
      body: [s, ...HEROES.map((h) => { const un = meta.unlockedHeroes.includes(h.id), on = meta.selectedHeroIds.includes(h.id);
        return card({ pic: un ? face(h.id) : I.ui("lock"), title: un ? `${h.name} <small>${h.skillName}</small>` : h.name, desc: un ? h.desc : "원정에서 이기면 합류할 수 있습니다", off: !un, picked: on, stay: true, go: () => { const cur = meta.selectedHeroIds, at = cur.indexOf(h.id); if (at === slot) return A.invalid(); if (at >= 0) cur[at] = cur[slot]; cur[slot] = h.id; slot = (slot + 1) % 3; saveMeta(); A.swap(); openRoster(true); } }); })] });
  }
  function openAch() {
    A.ui();
    openModal({ title: "업적", desc: `${meta.ach.length} / ${ACH_LIST.length} 달성`, wide: true, layout: "grid", x: () => {}, body: ACH_LIST.map((a) => { const d = meta.ach.includes(a.id); return card({ pic: I.art(a.icon), title: a.name, desc: d ? "달성했습니다" : a.desc, cost: d ? null : a.bonus, picked: d }); }) });
  }
  function openGuide(back) {
    A.ui(); const c = (t, n) => I.crest(t).repeat(n);
    const rows = [
      [`<div class="demo h">${c("infantry", 3)}</div>`, "가로로 맞추기", "맞춘 열에 있는 적을 모두 공격합니다. 여럿을 한꺼번에 칠 때 좋습니다."],
      [`<div class="demo">${c("knight", 3)}</div>`, "세로로 맞추기", "그 열의 적 하나를 더 세게 칩니다. 보스의 약점 열을 노리세요."],
      [`<div class="demo h" style="font-size:18px">${c("archer", 4)}</div>`, "넷과 다섯", "넷은 병종 기술, 다섯은 모든 적을 치는 필살기가 나갑니다."],
      [`<div class="demo" style="font-size:42px">${I.art("wet")}</div>`, "젖은 적", "마도사의 번개로 치면 피해가 2배입니다."],
      [`<div class="demo" style="font-size:42px">${I.art("oil")}</div>`, "기름 묻은 적", "광전사로 치면 폭발하고 계속 탑니다."],
      [`<div class="demo" style="font-size:42px">${I.art("armor")}</div>`, "중장갑", "일반 공격이 덜 듭니다. 기사와 마도사는 그대로 뚫습니다."],
      [`<div class="demo" style="font-size:42px">${I.art("compass")}</div>`, "모래바람 (3장 원정)", "네 번 움직일 때마다 표시된 줄이 오른쪽으로 한 칸 밀립니다."],
      [`<div class="demo fire1">${I.crest("infantry")}</div>`, "번지는 불 (5장 원정)", "불붙은 병사는 못 움직입니다. 옆에서 맞춰 끄지 않으면 번집니다."]
    ].map(([d, b, s]) => el("div", "how", `${d}<div><b>${b}</b><span>${s}</span></div>`));
    const units = UNIT_TYPES.map((t) => card({ pic: I.crest(t), title: UNITS[t].name, desc: `${ROLE[t]}<br>넷 「${UNITS[t].skill4}」, 다섯 「${UNITS[t].ult5}」` }));
    openModal({ title: "전투 방법", desc: "이웃한 두 칸을 바꿔 같은 병종을 셋 이상 이으세요. 병사들이 위쪽 적에게 돌격합니다.", wide: true, layout: "grid", body: [...rows, el("p", "sub full", "병종"), ...units], x: back || (() => {}), actions: back ? [] : [{ label: "연습 판 해 보기", cls: "btn-gold", go: () => startLesson() }] });
  }
  function openSettings(back) {
    A.ui();
    const range = (label, v, fn) => { const r = el("label", "range", `<span>${label}</span><input type="range" min="0" max="100" value="${Math.round(v * 100)}"><output>${Math.round(v * 100)}</output>`), i = r.children[1]; i.oninput = () => { r.children[2].textContent = i.value; fn(i.value / 100); }; i.onkeydown = (e) => e.stopPropagation(); return [r, i]; };
    const [b] = range("배경음악", A.getBgmVol(), A.setBgmVol), [s, si] = range("효과음", A.getSfxVol(), A.setSfxVol); si.onchange = () => A.match("infantry", 3, 1);
    const acts = [{ label: A.isMuted() ? "소리 켜기" : "소리 끄기", icon: A.isMuted() ? "sound" : "mute", go: () => { A.toggleMute(); openSettings(back); } }];
    if (document.documentElement.requestFullscreen) acts.push({ label: document.fullscreenElement ? "전체화면 끝내기" : "전체화면", icon: "full", go: () => { if (document.fullscreenElement) document.exitFullscreen(); else goFull(); back && back(); } });
    const body = [b, s];
    if (!back) { const row = el("div", "slots two full"), mk = (t, f) => { const n = el("button", "slot", t); n.onclick = () => { A.ui(); f(); }; row.append(n); }; mk("기록 파일로 내보내기", exportSave); mk("기록 파일 가져오기", importSave); body.push(row); }
    openModal({ title: "설정", body, actions: acts, x: back || (() => {}) });
  }
  // 기록을 파일로 옮기기: 폰을 바꾸거나 브라우저 자료를 지우기 전에
  function exportSave() {
    saveMeta(); const d = new Date(), name = `puzzlelegend-${dayKey(d).slice(3)}.json`, url = URL.createObjectURL(new Blob([JSON.stringify({ app: "puzzlelegend", v: 1, meta, run: loadRun() })], { type: "application/json" }));
    const a = el("a"); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 20000); toast(`<span>${name} 파일로 저장했습니다.</span>`);
  }
  function importSave() {
    const f = el("input"); f.type = "file"; f.accept = ".json,application/json"; f.hidden = true; document.body.append(f); setTimeout(() => f.remove(), 600000); const bad = () => { A.invalid(); toast("<span>퍼즐 레전드 기록 파일이 아닙니다.</span>"); };
    f.onchange = async () => {
      const file = f.files[0]; if (!file) return; if (file.size > 300000) return bad();
      let j; try { j = JSON.parse(await file.text()); } catch { return bad(); } if (!j || j.app !== "puzzlelegend" || !j.meta || typeof j.meta !== "object") return bad();
      const m = cleanMeta(j.meta), run = cleanRun(j.run), total = (o) => Object.keys(o.pz).length;
      openModal({ title: "이 기록으로 바꿀까요?", desc: `파일: 보관 골드 ${m.metaGold}, 방어전 ${m.cl.n.max}단계, 퍼즐 ${total(m)}판<br>지금: 보관 골드 ${meta.metaGold}, 방어전 ${meta.cl.n.max}단계, 퍼즐 ${total(meta)}판<br>지금 기록은 지워집니다.`, x: () => {}, actions: [{ label: "지금 기록 두기" }, { label: "바꾸기", cls: "btn-red", go: () => { store.set(SAVE_KEY, JSON.stringify(m)); if (run) store.set(RUN_KEY, JSON.stringify(run)); else store.del(RUN_KEY); location.reload(); } }] });
    };
    f.click();
  }

  // ===== 온라인 순위 =====
  const dayKey = (d = new Date()) => `day${String(d.getFullYear() % 100).padStart(2, "0")}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  const runBoard = () => (/^DAILY-\d{8}$/.test(state.seedStr) ? "day" + state.seedStr.slice(8) : "run" + DIFF[state.diff].tag);
  function record(done) { // 원정이 어디까지 갔는지 점수로 남긴다
    const s = done ? ACTS.length * 1000 + Math.ceil(state.hp) : state.actIdx * 1000 + Math.min(9, state.currentRow) * 100 + Math.max(0, Math.min(99, Math.ceil(state.hp)));
    const put = (k) => { if (s > (meta.best[k] || 0)) meta.best[k] = s; };
    put("run" + DIFF[state.diff].tag); put(runBoard()); saveMeta();
  }
  function myScore(b) {
    if (b === "pz") return Puzzle.stars();
    if (!b.startsWith("def")) return meta.best[b] || 0;
    const { max, stars } = meta.cl[{ E: "e", H: "h" }[b[3]] || "n"], cleared = stars[50] ? 50 : max - 1, sum = Object.values(stars).reduce((a, g) => a + { S: 3, A: 2, B: 1 }[g], 0);
    return cleared > 0 ? cleared * 1000 + Math.min(cleared * 3, sum) : 0;
  }
  function scoreText(b, s) {
    if (b === "pz") return `별 ${s}개`;
    if (b.startsWith("def")) return `${Math.floor(s / 1000)}단계 <small>별 ${s % 1000}</small>`;
    const a = Math.floor(s / 1000); if (a >= ACTS.length) return `완주 <small>성벽 ${s % 1000}</small>`;
    return `${a + 1}장 ${Math.floor(s / 100) % 10}칸`;
  }
  let rankSeq = 0;
  function openRank(tab = "day", back, d = meta.diff) {
    A.ui(); const old = /^day\d{6}$/.test(tab) && tab !== dayKey() ? tab : ""; if (!old && tab.startsWith("day")) tab = "day"; // 자정을 넘긴 오늘의 원정은 출발한 날의 순위판
    const b = old || { day: dayKey(), run: "run" + DIFF[d].tag, def: "def" + DIFF[d].tag, pz: "pz" }[tab], seq = ++rankSeq;
    const tabs = el("div", "slots four full");
    [["day", "오늘"], ["run", "원정"], ["def", "방어전"], ["pz", "퍼즐"]].forEach(([k, t]) => { const n = el("button", "slot" + (k === tab || (old && k === "day") ? " sel" : ""), t); n.onclick = () => openRank(k, back, d); tabs.append(n); });
    const list = el("ol", "rank full", "<li class='none'>불러오는 중입니다.</li>"), mine = el("div", "rank-me full"), s = myScore(b);
    const load = () => Rank.top(b).then((rows) => { if (seq !== rankSeq) return; list.innerHTML = rows.length ? rows.map((r, i) => `<li><i>${i + 1}</i><b>${esc(cleanNick(r.n) || "이름 없음")}</b><span>${scoreText(b, r.s)}</span></li>`).join("") : "<li class='none'>아직 올라온 기록이 없습니다.</li>"; })
      .catch(() => { if (seq === rankSeq) list.innerHTML = "<li class='none'>순위를 불러오지 못했습니다. 인터넷 연결을 확인하세요.</li>"; });
    if (!s) mine.innerHTML = "<p>아직 올릴 기록이 없습니다.</p>";
    else if ((meta.sent[b] || 0) >= s) mine.innerHTML = `<p>내 최고 기록 ${scoreText(b, s)} (올렸습니다)</p>`;
    else {
      mine.innerHTML = `<p>내 최고 기록 ${scoreText(b, s)}</p><div class="seed"><input maxlength="12" placeholder="닉네임 1~12자" autocomplete="off" aria-label="닉네임"><button class="btn btn-gold">올리기</button></div>`;
      const input = mine.querySelector("input"), btn = mine.querySelector("button");
      input.value = meta.nick;
      const send = () => {
        const n = cleanNick(input.value); input.value = n; if (!n) { A.invalid(); return toast("<span>보이는 글자로 닉네임을 적어 주세요.</span>"); } btn.disabled = true;
        Rank.post(b, { n, s }).then(() => { meta.nick = n; meta.sent[b] = s; saveMeta(); A.buy(); if (seq === rankSeq) openRank(tab, back, d); })
          .catch((e) => { btn.disabled = false; toast(`<span>${e && e.message === "403" ? "순위 서버가 이 기록을 받지 않았습니다. 조금 뒤에 다시 올려 주세요." : "올리지 못했습니다. 인터넷 연결을 확인하세요."}</span>`); });
      };
      btn.onclick = send; input.onkeydown = (e) => { e.stopPropagation(); if (e.key === "Enter" && !e.isComposing) send(); };
    }
    openModal({ title: "온라인 순위", desc: old ? `${+old.slice(5, 7)}월 ${+old.slice(7)}일 원정의 순위입니다.` : "", body: [tabs, ...(tab === "run" || tab === "def" ? [diffRow(d, (k) => openRank(tab, back, k))] : []), list, mine], x: back || (() => {}) });
    load();
  }

  // ===== 2. 원정 =====
  // 같은 원정을 창 두 개로 열면 나중에 연 창이 주인이 되고, 다른 창은 첫 화면으로 물러난다 (서로 진행을 덮어쓰지 않게)
  const WIN = Math.random().toString(36).slice(2) + Date.now().toString(36); let live = false; // live: 이 창이 지금 원정을 맡고 있음
  const mine = () => { if (!live) return true; try { return JSON.parse(store.get(RUN_KEY)).own === WIN; } catch { return false; } };
  function leaveRun() {
    live = false; stopLoop(); state.battle++; state.won = null; talk = null; $("story").classList.add("hidden"); $("lesson").classList.add("hidden"); showScreen("title");
    openModal({ title: "다른 창에서 이어 가고 있습니다", desc: "같은 원정을 다른 창에서 진행해서, 이 창은 첫 화면으로 돌아왔습니다.", x: () => {}, actions: [{ label: "확인", cls: "btn-gold" }] });
  }
  function saveRun() {
    if (!mine()) { leaveRun(); return false; }
    const r = { v: 1, diff: state.diff, seedStr: state.seedStr, actIdx: state.actIdx, relics: state.relics.map((x) => x.id), heroes: state.heroes.map((h) => h.id), map: state.map, currentRow: state.currentRow, lastNodeId: state.lastNodeId, cleared: [...state.clearedIds], won: state.won || null };
    Object.keys(RUN0()).forEach((k) => (r[k] = state[k])); r.own = WIN; live = true; store.set(RUN_KEY, JSON.stringify(r)); return true;
  }
  const LABEL = { battle: "전투", elite: "정예", camp: "모닥불", forge: "대장간", shop: "교역상" };
  // 저장된 원정이 온전한지 확인하고, 화면에 나오는 글은 다시 만든다. 하나라도 이상하면 없는 것으로 친다
  function cleanRun(r) {
    if (!r || typeof r !== "object" || r.v !== 1 || !Array.isArray(r.map) || r.map.length !== 6 || !Array.isArray(r.heroes) || !Array.isArray(r.relics) || !Array.isArray(r.cleared)) return null;
    if (r.heroes.length !== 3 || new Set(r.heroes).size !== 3 || !r.heroes.every((h) => heroOf(h)) || typeof r.seedStr !== "string" || !r.seedStr) return null;
    const act = int(r.actIdx, 0, ACTS.length - 1, -1), cur = int(r.currentRow, 0, 5, -1); if (act < 0 || cur < 0) return null;
    const map = [];
    for (let i = 0; i < 6; i++) {
      const row = r.map[i]; if (!Array.isArray(row) || !row.length || row.length > 3 || (i === 5 && row.length !== 1)) return null; const out = [], nx = Array.isArray(r.map[i + 1]) ? r.map[i + 1].length : 0;
      for (let c = 0; c < row.length; c++) {
        const n = obj(row[c]), type = i === 5 ? "boss" : n.type; if (i < 5 && !has(LABEL, type)) return null;
        const next = Array.isArray(n.next) ? [...new Set(n.next)].filter((t) => typeof t === "string" && /^\d-\d$/.test(t) && +t[0] === i + 1 && +t[2] < nx) : []; if (i < 5 && !next.length) return null;
        out.push({ id: `${i}-${c}`, type, label: i === 5 ? ACTS[act].boss : i === 0 ? "선봉전" : LABEL[type], next });
      }
      map.push(out);
    }
    const ids = new Set(map.flat().map((n) => n.id)), last = ids.has(r.lastNodeId) && +r.lastNodeId[0] === cur - 1 ? r.lastNodeId : null; if (cur && !last) return null;
    const maxHp = num(r.maxHp, 1, 4999, 0), hp = num(r.hp, 0, maxHp, 0); if (!(hp > 0)) return null;
    const w = obj(r.won), wn = map[cur].find((n) => n.id === w.id), won = wn && (cur === 0 || map[cur - 1].find((n) => n.id === last).next.includes(wn.id)) && ["battle", "elite", "boss"].includes(wn.type) && ["S", "A", "B"].includes(w.grade) ? { id: wn.id, grade: w.grade, k: num(w.k, 0, 1, 0), combo: int(w.combo, 1, 99, 1), sec: int(w.sec, 0, 99999, 0), gold: int(w.gold, 0, 65, 0), earn: int(w.earn, 0, 43, 0) } : null;
    return { v: 1, won, diff: has(DIFF, r.diff) ? r.diff : "n", seedStr: r.seedStr.slice(0, 20), actIdx: act, currentRow: cur, lastNodeId: last, map, heroes: [...r.heroes], relics: r.relics.filter((id) => RELICS.some((x) => x.id === id)).slice(0, 60), cleared: r.cleared.filter((id) => ids.has(id)), hp, maxHp, gold: int(r.gold, 0, 99999, 0), atkBonus: num(r.atkBonus, 0, 20, 0), energyMult: num(r.energyMult, 0.1, 20, 1), healMult: num(r.healMult, 0.1, 20, 1), comboMult: num(r.comboMult, 0, 20, 0), knockMult: num(r.knockMult, 0.1, 20, 1), bigMatchMult: num(r.bigMatchMult, 0.1, 20, 1) };
  }
  function loadRun() { try { return cleanRun(JSON.parse(store.get(RUN_KEY) || "null")); } catch { return null; } }
  function resumeRun(r) {
    live = false;
    Object.keys(RUN0()).forEach((k) => (state[k] = r[k]));
    Object.assign(state, { mode: "rogue", diff: r.diff, seedStr: r.seedStr, actIdx: r.actIdx, map: r.map, currentRow: r.currentRow, lastNodeId: r.lastNodeId, clearedIds: new Set(r.cleared), relics: r.relics.map((id) => RELICS.find((x) => x.id === id)).filter(Boolean), heroes: r.heroes.map(heroOf), won: r.won });
    showScreen("map"); if (r.won) { state.activeNode = r.map[r.currentRow].find((n) => n.id === r.won.id); state.kind = state.activeNode.type; reward(); }
  }
  function startRun(seed, diff = "n") {
    live = false;
    Object.assign(state, RUN0(), { mode: "rogue", diff, won: null, activeNode: null, seedStr: seed, actIdx: 0, relics: [], heroes: meta.selectedHeroIds.map(heroOf), rng: makeRng(hashSeed(seed)) });
    generateActMap(); showScreen("map"); tell("a");
  }
  function generateActMap() {
    const rng = state.rng, N = (type, label) => ({ type, label }), rows = [];
    const pool = [N("battle", "전투"), N("battle", "전투"), N("elite", "정예"), N("camp", "모닥불"), N("forge", "대장간"), N("shop", "교역상")];
    rows.push([0, 1].map((c) => ({ id: `0-${c}`, type: "battle", label: "선봉전", next: [] })));
    for (let r = 1; r <= 4; r++) {
      const count = rng() < 0.5 ? 3 : 2, row = [];
      for (let c = 0; c < count; c++) { let tpl; if (r === 2 && c === 0) tpl = rng() < 0.5 ? pool[3] : pool[4]; else if (r === 4 && c === count - 1) tpl = pool[3]; else tpl = pick(rng, pool); row.push({ id: `${r}-${c}`, ...tpl, next: [] }); }
      rows.push(row);
    }
    rows.push([{ id: "5-0", type: "boss", label: theAct().boss, next: [] }]);
    for (let r = 0; r < rows.length - 1; r++) { // 길 잇기: 어느 곳도 외딴 섬이 되지 않게
      const cur = rows[r], nxt = rows[r + 1], inc = new Set();
      cur.forEach((node, i) => {
        const m = Math.min(nxt.length - 1, Math.round((i / Math.max(1, cur.length - 1)) * (nxt.length - 1))); node.next.push(nxt[m].id); inc.add(nxt[m].id);
        if (nxt.length > 1 && rng() < 0.55) { const alt = m + (rng() < 0.5 ? 1 : -1); if (alt >= 0 && alt < nxt.length && !node.next.includes(nxt[alt].id)) { node.next.push(nxt[alt].id); inc.add(nxt[alt].id); } }
      });
      nxt.forEach((t, j) => { if (!inc.has(t.id)) { const s = cur[Math.min(cur.length - 1, Math.round((j / Math.max(1, nxt.length - 1)) * (cur.length - 1)))]; if (!s.next.includes(t.id)) s.next.push(t.id); } });
    }
    Object.assign(state, { map: rows, currentRow: 0, lastNodeId: null, clearedIds: new Set() });
  }
  function available() {
    const row = state.map[state.currentRow] || []; if (!state.currentRow || !state.lastNodeId) return new Set(row.map((n) => n.id));
    const p = state.map[state.currentRow - 1].find((n) => n.id === state.lastNodeId); return new Set(p && p.next.length ? p.next : row.map((n) => n.id));
  }
  function renderMap() {
    state.rng = makeRng(hashSeed(`${state.seedStr}|${state.actIdx}|${state.currentRow}`)); // 이어 하기를 해도 같은 결과가 나오게
    if (!saveRun()) return;
    $("map-title").textContent = theAct().name;
    $("map-hp").innerHTML = `${I.art("life")}${Math.ceil(state.hp)}/${state.maxHp}`; $("map-gold").innerHTML = `${I.art("gold")}${state.gold}`; $("map-atk").innerHTML = `${I.art("battle")}+${Math.round(state.atkBonus * 100)}%`;
    const count = {}; state.relics.forEach((r) => (count[r.id] = (count[r.id] || 0) + 1));
    const ids = Object.keys(count); $("map-relics").innerHTML = ids.length ? ids.map((id) => `<span class="rl">${I.art(RELICS.find((r) => r.id === id).icon)}${count[id] > 1 ? `<small>${count[id]}</small>` : ""}</span>`).join("") : "아직 유물이 없습니다"; $("map-relics").classList.toggle("empty", !ids.length);
    $("map-relics").onclick = () => { if (ids.length) openModal({ title: "가진 유물", x: () => {}, body: ids.map((id) => { const r = RELICS.find((x) => x.id === id); return card({ pic: I.art(r.icon), title: r.name + (count[id] > 1 ? ` ${count[id]}개` : ""), desc: r.desc }); }) }); };
    const av = available(), box = $("map-nodes"); box.replaceChildren();
    state.map.forEach((row, ri) => {
      const re = el("div", "map-row");
      row.forEach((n) => {
        const done = state.clearedIds.has(n.id), ok = ri === state.currentRow && av.has(n.id), shut = !done && (ri < state.currentRow || (ri === state.currentRow && !ok));
        const b = el("button", `node ${n.type}${done ? " done" : ok ? " avail" : shut ? " shut" : " far"}`, `<span class="seal">${n.type === "boss" ? `<img src="${ART.body[theAct().bossBody]}" alt="">` : I.art(n.type)}</span><b>${n.label}</b>`);
        b.dataset.id = n.id; b.disabled = !ok; if (ok) b.onclick = () => { A.step(); enterNode(n); }; re.append(b);
      });
      box.append(re);
    });
    $("map-hint").textContent = state.currentRow === 5 ? "지역의 주인이 기다립니다" : "빛나는 곳 중 한 곳을 골라 나아가세요";
  }
  function drawLines() {
    const svg = $("map-lines"), R = $("map-stage").getBoundingClientRect(); if (R.width < 10) return; svg.setAttribute("viewBox", `0 0 ${R.width} ${R.height}`);
    const pos = {}, av = available(), wide = R.width > R.height; document.querySelectorAll("#map-nodes .node").forEach((n) => { const b = n.firstChild.getBoundingClientRect(); pos[n.dataset.id] = [b.left - R.left + b.width / 2, b.top - R.top + b.height / 2]; });
    let h = ""; state.map.forEach((row) => row.forEach((n) => n.next.forEach((t) => {
      const [x, y] = pos[n.id], [u, v] = pos[t], act = n.id === state.lastNodeId && av.has(t), past = state.clearedIds.has(n.id) && state.clearedIds.has(t);
      const d = wide ? `M${x} ${y}C${(x + u) / 2} ${y} ${(x + u) / 2} ${v} ${u} ${v}` : `M${x} ${y}C${x} ${(y + v) / 2} ${u} ${(y + v) / 2} ${u} ${v}`;
      if (act) h += `<path d="${d}" fill="none" stroke="#fff6d2" stroke-width="9" stroke-linecap="round"/>`;
      h += `<path d="${d}" fill="none" stroke="${act ? "#c9332c" : "#5a3514"}" stroke-width="${act || past ? 4.5 : 3}" stroke-linecap="round" stroke-dasharray="${past ? "none" : "1 10"}" opacity="${act || past ? 1 : 0.6}"/>`;
    }))); svg.innerHTML = h;
  }
  function enterNode(n) { state.activeNode = n; const f = { camp: openCamp, forge: openForge, shop: openShop }[n.type]; if (f) f(); else startBattle(n.type); }
  function completeNode() {
    state.won = null;
    const n = state.activeNode; if (n) { state.clearedIds.add(n.id); state.lastNodeId = n.id; }
    if (n && n.type === "boss") {
      if (state.actIdx + 1 >= ACTS.length) {
        record(true); const rb = runBoard().startsWith("run") ? "run" : runBoard(); store.del(RUN_KEY); live = false; meta.bestAct = ACTS.length; meta.metaGold += 80; saveMeta(); A.win(); const card1 = runCard(true);
        return say([{ text: Story.end }, ...state.heroes.slice(0, 2).map((h) => ({ who: h.id, text: Story.last[h.id] }))], () => openModal({ title: "멜리스를 지켜 냈습니다", desc: `말라카르의 그림자가 물러가고 왕성의 시계가 다시 움직입니다. 완주 보상으로 골드 80을 받았습니다.<br>원정 이름: <b>${esc(state.seedStr)}</b>`, body: [Object.assign(new Image(), { src: ART.emblem, style: "width:min(180px,34dvh);justify-self:center" })], actions: [shareBtn(card1), { label: "순위 올리기", go: () => { showScreen("title"); openRank(rb, null, state.diff); } }, { label: "첫 화면으로", cls: "btn-gold", go: () => showScreen("title") }] }));
      }
      state.actIdx++; if (state.actIdx + 1 > meta.bestAct) meta.bestAct = state.actIdx + 1; saveMeta();
      state.hp = Math.min(state.maxHp, state.hp + 30); generateActMap(); toast(`${I.art("compass")} ${theAct().short}에 도착했습니다. 성벽 +30`);
    } else state.currentRow++;
    record(false); showScreen("map"); if (n && n.type === "boss") tell("a");
  }
  const healRun = (n) => { state.hp = Math.min(state.maxHp, state.hp + n); };
  function openCamp() {
    const h = Math.round(state.maxHp * 0.35);
    openModal({ title: "모닥불", desc: "병사들이 숨을 고릅니다. 하나를 고르세요.", x: () => {}, body: [
      card({ pic: I.art("life"), title: `쉬기: 성벽 +${h}`, desc: `지금 ${Math.ceil(state.hp)}/${state.maxHp}`, go: () => { healRun(h); A.heal(); completeNode(); } }),
      card({ pic: I.art("battle"), title: "훈련하기: 공격 +12%", desc: "이번 원정이 끝날 때까지", go: () => { state.atkBonus += 0.12; A.energyFull(); completeNode(); } })] });
  }
  function openForge() {
    openModal({ title: "대장간", desc: "하나를 벼려 줍니다.", x: () => {}, body: [
      card({ pic: I.art("blade"), title: "무기: 공격 +18%", desc: "이번 원정이 끝날 때까지", go: () => { state.atkBonus += 0.18; A.buy(); completeNode(); } }),
      card({ pic: I.art("kshield"), title: "성벽: 최대 체력 +25", desc: "늘어난 만큼 바로 채워집니다", go: () => { state.maxHp += 25; healRun(25); A.buy(); completeNode(); } })] });
  }
  // 새 영웅이 들어올 자리를 직접 고름
  function placeHero(h, done, back) { // back: 잘못 눌렀을 때 앞 창으로
    const s = el("div", "slots"); state.heroes.forEach((o, i) => { const b = el("button", "slot", face(o.id) + o.name); b.onclick = () => { closeModal(); state.heroes[i] = h; if (!meta.unlockedHeroes.includes(h.id)) { meta.unlockedHeroes.push(h.id); saveMeta(); } A.energyFull(); done(); }; s.append(b); });
    openModal({ title: `${josa(h.name, "이", "가")} 합류합니다`, desc: `「${h.skillName}」 ${h.desc}. 누구와 바꿀까요?`, body: [s], actions: [{ label: "다른 것 고르기", go: back }] });
  }
  const freeHeroes = () => HEROES.filter((x) => !state.heroes.some((y) => y.id === x.id));
  function openShop() {
    if (!state.shop || state.shop.id !== state.activeNode.id + state.seedStr + state.actIdx) state.shop = { id: state.activeNode.id + state.seedStr + state.actIdx, r: pick(state.rng, RELICS.filter((r) => r.id !== "gold")), h: pick(state.rng, freeHeroes()) };
    const { r, h } = state.shop, buy = (c, f) => () => { state.gold -= c; A.buy(); f(); };
    openModal({ title: "교역상", desc: `가진 골드 <b>${state.gold}</b>. 한 가지만 살 수 있습니다.`, body: [
      card({ pic: I.art(r.icon), title: r.name, desc: r.desc, cost: 25, off: state.gold < 25, go: buy(25, () => { r.apply(state); state.relics.push(r); completeNode(); }) }),
      card({ pic: face(h.id), title: h.name, desc: h.desc, cost: 30, off: state.gold < 30, go: () => placeHero(h, () => { state.gold -= 30; completeNode(); }, openShop) }),
      card({ pic: I.art("potion"), title: "치유 성수", desc: "성벽 +35", cost: 15, off: state.gold < 15, go: buy(15, () => { healRun(35); completeNode(); }) })
    ], actions: [{ label: "사지 않고 지나가기", go: completeNode }] });
  }

  // ===== 3. 전투 =====
  function stopLoop() { clearInterval(state.tickTimer); clearTimeout(state.hintTimer); state.tickTimer = state.hintTimer = 0; state.hint = null; state.over = true; }
  const enemyPos = (e) => ({ x: (e.col + 0.5) * (100 / 6), y: e.isBoss ? 66 + (e.y / DEFENSE_Y) * 28 : 35 + (e.y / DEFENSE_Y) * 59 }); // 발 위치(%)
  function setup(kindTrack) {
    stopLoop(); FX.clear(); state.battle++; state.over = false;
    Object.assign(state, { enemies: [], combo: 1, maxCombo: 1, time: 0, weakCol: -1, locked: new Set(), fire: new Set(), wind: -1, moved: 0, doused: false, bossTick: 0, burnTick: 0, selected: null, cursor: null, busy: false, gap: false, waveIdx: 0, paused: false });
    ["enemies-layer", "pop-layer", "banners"].forEach((i) => $(i).replaceChildren()); $("combo").className = "combo"; $("danger").className = "danger";
    bd.dataset.act = state.actIdx; warmArt(state.actIdx, true); showScreen("battle"); A.startBGM(kindTrack);
    FX.setAct(state.actIdx, () => { const b = $("battlefield").getBoundingClientRect(), o = $("fx").getBoundingClientRect(); return { x: b.left - o.left, y: b.top - o.top, w: b.width, h: b.height }; });
    $("hud-act").textContent = state.mode === "lesson" ? "연습" : state.mode === "classic" ? `${state.actIdx + 1}장 ${((state.classicStage - 1) % 10) + 1}단계` : theAct().short;
  }
  let told = false;
  const HAZ = { wind: ["모래바람", "이 협곡에서는 네 번 움직일 때마다 표시된 줄의 병사들이 오른쪽으로 한 칸씩 밀립니다. 숫자는 바람까지 남은 수입니다. 밀린 자리에서 저절로 맞춰지면 그대로 공격합니다."], fire: ["번지는 불", "불붙은 병사는 움직일 수 없습니다. 바로 옆에서 맞추면 꺼지고, 한 번 움직이는 동안 하나도 끄지 못하면 옆으로 번집니다. 세라피나의 기술과 치유사 넷 맞추기로도 끕니다."] };
  function startBattle(kind) {
    if (!store.get(TUT_KEY)) return startLesson(() => startBattle(kind));
    if (kind === "boss" && state.mode === "rogue" && !told) { told = true; return tell("b", () => startBattle(kind)); } told = false;
    const haz = state.mode === "rogue" ? { 2: "wind", 4: "fire" }[state.actIdx] : ""; if (haz && !store.get("pl_tip_" + haz)) { store.set("pl_tip_" + haz, "1"); return openModal({ title: HAZ[haz][0], desc: HAZ[haz][1], actions: [{ label: "전투 시작", cls: "btn-gold", go: () => { told = true; startBattle(kind); } }] }); }
    state.hp0 = state.hp; // 물러날 때 전투 안에서 고친 성벽은 남기지 않는다
    const act = theAct(); state.energy = 25; $("lesson").classList.add("hidden");
    setup(kind === "boss" ? "boss" : "act" + (state.actIdx + 1));
    // 무리 수: 1장 2번, 2~3장 3번, 4~5장 4번 (보스전은 마지막이 보스). 같은 무리가 잇달아 나오지 않게
    const n = [2, 3, 3, 4, 4][state.actIdx], list = [];
    while (list.length < n) { const m = pick(state.rng, WAVE_MODULES); if (m !== list[list.length - 1]) list.push(m); }
    if (kind === "boss") list[n - 1] = { isBoss: true }; state.waveList = list;
    state.waveTotal = state.waveList.length; state.kind = kind;
    initBoard();
    if (haz === "wind") state.wind = 1 + Math.floor(state.rng() * 4);
    if (haz === "fire") { for (let k = kind === "battle" ? 1 : 2; k--;) state.fire.add(`${1 + Math.floor(state.rng() * 5)},${Math.floor(state.rng() * 6)}`); if (!findHint()) state.fire.clear(); }
    marks(); renderHeroes(); spawnWave(0); hud();
    state.tickTimer = setInterval(enemyTick, TICK);
    restHint();
  }
  // ===== 연습 판: 실제 전투 화면에서 정해진 수를 하나씩 =====
  // put 놓을 병사, swap 옮길 두 칸, foes [종류, 열, 높이, 상태, 체력]
  const LESSON = [
    { say: "빛나는 두 칸을 밀어 보병 셋을 가로로 이으세요. 맞춘 열의 적을 모두 칩니다.", unit: "infantry", put: [[3, 1], [3, 2], [2, 3]], swap: [2, 3, 3, 3], dir: "h", len: 3, foes: [["goblin", 1, 34], ["goblin", 2, 30], ["goblin", 3, 34]] },
    { say: "이번에는 기사 셋을 세로로 이으세요. 그 열의 적 하나를 더 세게 치고 밀어냅니다.", unit: "knight", put: [[2, 3], [3, 3], [4, 2]], swap: [4, 2, 4, 3], dir: "v", len: 3, foes: [["knight", 3, 46]] },
    { say: "궁수 넷을 한 줄로 이으세요. 넷이면 병종 기술, 다섯이면 필살기가 나갑니다.", unit: "archer", put: [[3, 1], [3, 2], [3, 4], [2, 3]], swap: [2, 3, 3, 3], dir: "h", len: 4, foes: [["goblin", 0, 28], ["goblin", 2, 34], ["goblin", 3, 34], ["goblin", 5, 28]] },
    { say: "물에 젖은 적입니다. 마도사의 번개로 치면 피해가 2배입니다.", unit: "mage", put: [[3, 2], [3, 3], [2, 4]], swap: [2, 4, 3, 4], dir: "h", len: 3, foes: [["goblin", 2, 34, "wet"], ["goblin", 3, 30, "wet"], ["goblin", 4, 34, "wet"]] },
    { say: "기력이 다 찼습니다. 빛나는 영웅 한 명을 눌러 기술을 쓰세요.", hero: true, foes: [["goblin", 1, 34], ["knight", 3, 30], ["goblin", 4, 34]] }
  ];
  let after = null;
  function startLesson(next) {
    const keep = {}; ["mode", "actIdx", "rng", "energy", "kind", "heroes", ...Object.keys(RUN0())].forEach((k) => (keep[k] = state[k]));
    after = next ? () => { Object.assign(state, keep); next(); } : null;
    Object.assign(state, RUN0(), { mode: "lesson", actIdx: 0, rng: makeRng(7), energy: 0, kind: "battle", waveList: [], waveTotal: 0, heroes: next ? state.heroes : meta.selectedHeroIds.map(heroOf) });
    setup("act1"); renderHeroes(); $("lesson").classList.remove("hidden"); $("lesson").lastElementChild.onclick = () => { A.ui(); endLesson(); }; lessonStep(0);
  }
  function lessonStep(i) {
    const st = LESSON[i]; if (!st) return endLesson(true); state.lesson = i; state.busy = false; state.energy = st.hero ? 100 : 0; state.combo = 1;
    state.enemies.forEach((e) => { clearTimeout(e.pt); e.el.remove(); }); state.enemies = [];
    st.foes.forEach(([type, col, y, status]) => { const t = ENEMIES[type], sk = SKINS[0][type]; addEnemy({ col, y, name: sk[1], body: sk[0], hp: t.hp, maxHp: t.hp, dmg: 0, speed: 0, armor: !!t.armor, ranged: false, status: status || null }); });
    initBoard(lessonBoard(st)); $("lesson").firstElementChild.textContent = `${i + 1}/${LESSON.length}  ${st.say}`; lanes(); hud(); showHint();
  }
  function lessonBoard(st) { // 빛나는 수 하나만 정확히 맞는 판을 찾음
    for (let k = 0; ; k++) {
      const b = Array.from({ length: 6 }, () => Array.from({ length: 6 }, () => pick(state.rng, UNIT_TYPES))); (st.put || []).forEach(([r, c]) => (b[r][c] = st.unit)); state.board = b; if (findRuns().length) continue; if (st.hero) return b;
      const [r, c, u, v] = st.swap, flip = () => { [b[r][c], b[u][v]] = [b[u][v], b[r][c]]; }; flip(); const runs = findRuns(); flip(); if (runs.length === 1 && runs[0].len === st.len && runs[0].dir === st.dir || k > 20000) return b;
    }
  }
  function lessonNext() { const id = state.battle; state.busy = true; setTimeout(() => { if (id === state.battle && state.mode === "lesson") lessonStep(state.lesson + 1); }, 900); }
  function endLesson(done) {
    store.set(TUT_KEY, "1"); stopLoop(); state.battle++; $("lesson").classList.add("hidden"); const go = after; after = null;
    if (go) { if (done) return openModal({ title: "연습을 마쳤습니다", desc: "이제 진짜 전투입니다. 적이 성벽에 닿기 전에 막아 내세요.", actions: [{ label: "전투 시작", cls: "btn-gold", go }] }); return go(); }
    showScreen("title"); if (done) openModal({ title: "연습을 마쳤습니다", desc: "연습 판은 전투 방법에서 언제든 다시 할 수 있습니다.", x: () => {}, actions: [{ label: "새 원정", cls: "btn-gold", go: () => (loadRun() ? askResume() : askNewRun()) }] });
  }
  function spawnWave(idx) {
    const mod = state.waveList[idx], act = theAct(), scale = state.mode === "classic" ? 0.85 + ((state.classicStage - 1) % 10) * 0.05 : 1, X = DIFF[state.diff], D = { hp: LEVEL[state.actIdx].hp * X.hp, speed: LEVEL[state.actIdx].speed * X.speed }, fast = D.speed * (state.kind === "elite" ? 1.1 : 1), mult = act.hpMult * scale * D.hp * (state.kind === "elite" ? 1.25 : 1);
    state.gap = false;
    if (mod.isBoss) {
      state.weakCol = 1 + Math.floor(state.rng() * 4); const hp = Math.round(270 * act.hpMult * scale * D.hp);
      addEnemy({ col: 2.5, y: 10, isBoss: true, name: act.boss, body: act.bossBody, hp, maxHp: hp, dmg: Math.round(18 * (1 + state.actIdx * 0.18) * X.dmg), speed: 0.24 * D.speed, status: null });
      A.boss(); banner(josa(act.boss, "이", "가") + " 나타났습니다", "ult");
    } else {
      state.weakCol = -1;
      mod.spawns.forEach((s) => { const t = ENEMIES[s.type], sk = SKINS[state.actIdx][s.type], hp = Math.round(t.hp * mult); addEnemy({ col: s.col, y: s.y ?? 8, name: sk[1], body: sk[0], hp, maxHp: hp, dmg: Math.round(t.dmg * (1 + state.actIdx * 0.12) * X.dmg), speed: t.speed * 0.45 * fast, armor: !!t.armor, ranged: !!t.ranged, status: s.status || null }); });
      A.wave(); if (idx > 0) banner("다음 무리가 몰려옵니다");
    }
    lanes(); hud();
  }
  function addEnemy(e) {
    e.id = state.seq++; e.cd = 0;
    const n = el("div", "enemy spawn" + (e.isBoss ? " boss" : ""), `<div class="plate"><div class="bar"><i></i></div><span class="st"></span></div><div class="body"><img src="${ART.body[e.body]}" alt="${e.name}" draggable="false"></div>`);
    n.querySelector(".body").style.animationDelay = `-${(e.id * 0.17) % 0.6}s`; setTimeout(() => n.classList.remove("spawn"), 360);
    n.onpointerdown = () => { if (e.hp > 0) toast(`<span><b>${e.name}</b> ${Math.max(0, e.hp)}/${e.maxHp}${e.armor ? " · 중장갑: 기사, 마도사로 뚫기" : ""}${e.ranged ? " · 멀리서 쏨" : ""}${e.status === "wet" ? " · 젖음: 마도사 2배" : e.status === "oil" ? " · 기름: 광전사로 폭발" : ""}</span>`); };
    e.el = n; e.fill = n.querySelector(".bar i"); e.st = n.querySelector(".st"); e.img = n.querySelector("img"); $("enemies-layer").append(n); state.enemies.push(e); drawEnemy(e);
  }
  function drawEnemy(e) {
    const p = enemyPos(e); e.el.style.left = p.x + "%"; e.el.style.top = p.y + "%"; e.el.style.zIndex = Math.round(p.y);
    e.fill.style.width = Math.max(0, (e.hp / e.maxHp) * 100) + "%";
    const k = (e.armor ? "a" : e.ranged ? "r" : "") + (e.status || ""); if (e.key !== k) { e.key = k; e.st.innerHTML = (e.armor ? I.art("armor") : e.ranged ? I.art("ranged") : "") + (e.status ? I.art(e.status) : ""); e.st.style.display = "flex"; }
    const warn = (e.y >= WARN_Y || (e.ranged && e.cd >= 15)); e.el.classList.toggle("warn", warn);
    if (e.isBoss && !e.pose) pose(e, warn ? "_w" : "");
  }
  function pose(e, s, ms) { const src = ART.body[e.body + s]; if (src && e.cur !== s) { e.img.src = src; e.cur = s; } if (ms) { clearTimeout(e.pt); e.pose = s; e.pt = setTimeout(() => { e.pose = null; if (e.hp > 0) drawEnemy(e); }, ms); } }
  const drawAll = () => state.enemies.forEach(drawEnemy);
  function lanes(cols, cls = "lit") { [...$("lane-marks").children].forEach((n, i) => { n.classList.toggle("weak", i === state.weakCol); n.classList.toggle("lit", !!(cols && cols.includes(i))); }); }

  function enemyTick() {
    if (state.over || state.paused || modalOpen() || !inBattle()) return;
    state.time += TICK / 1000; state.bossTick++; state.burnTick++; let hurt = false;
    const boss = state.enemies.find((e) => e.isBoss && e.hp > 0);
    if (boss && state.bossTick % 44 === 0 && !state.busy) {
      state.weakCol = 1 + Math.floor(state.rng() * 4); // 얼려도 둘 수 있는 곳이 남는 칸만, 한꺼번에 8칸까지
      let spot = null; for (let k = 0; k < 16 && !spot && state.locked.size < 8; k++) { const r = Math.floor(state.rng() * ROWS), c = Math.floor(state.rng() * COLS), key = `${r},${c}`; if (held(r, c)) continue; state.locked.add(key); if (findHint()) spot = { r, c }; else state.locked.delete(key); }
      if (spot) { const { r, c } = spot, b = cellPos(r, c); if (state.selected && state.selected.r === r && state.selected.c === c) state.selected = null; if (state.hint) state.hint = null; pose(boss, "_c", 800); A.freeze(); FX.burst(b.x, b.y, "ice", 16); banner("한 칸이 얼었습니다. 옆에서 맞추면 녹습니다"); restHint(); }
      marks(); lanes();
    }
    if (state.burnTick % 8 === 0) state.enemies.forEach((e) => { if (e.status === "burn" && e.hp > 0) { const d = Math.max(5, Math.round(e.maxHp * 0.06)); e.hp -= d; pop(e, `-${d}`, "bad"); const p = at(e); FX.rise(p.x, p.y, "fire", 5); } });
    state.enemies.forEach((e) => {
      if (e.hp <= 0) return;
      if (e.ranged && e.y >= RANGED_Y) { e.cd += state.speed; if (e.cd >= 20) { e.cd = 0; const d = Math.max(4, Math.round(e.dmg * 0.72)); state.hp -= d; hurt = true; const p = at(e), w = $("rampart").getBoundingClientRect(), o = $("fx").getBoundingClientRect(); A.shot(); FX.shoot(p.x, p.y, p.x, w.top - o.top + 4, null, "enemy", 24, 180, 0, () => FX.burst(p.x, w.top - o.top + 4, "enemy", 10)); pop(e, `성벽 -${d}`, "bad", 88); } return; }
      e.y += e.speed * state.speed;
      if (e.y >= DEFENSE_Y) { state.hp -= e.dmg; hurt = true; pop(e, `성벽 -${e.dmg}`, "bad", 88); if (e.isBoss) pose(e, "_k", 700); const p = at(e); FX.burst(p.x, p.y + 30, "fire", 18); e.y = e.isBoss ? 52 : 8; }
    });
    drawAll(); if (state.enemies.some((e) => e.hp <= 0)) sweep();
    if (hurt) { A.hurt(); shake(); flash(); if (state.hp <= 0) return lose(); }
    hud();
  }
  function flash() { const d = $("danger"); d.classList.remove("flash"); void d.offsetWidth; d.classList.add("flash"); }
  function shake() { const b = $("battlefield"); b.classList.remove("shake"); void b.offsetWidth; b.classList.add("shake"); }
  function lose() {
    if (state.mode === "rogue" && !mine()) return leaveRun();
    state.hp = 0; hud(); stopLoop(); A.lose(); const c = state.mode === "classic"; if (!c) { record(false); store.del(RUN_KEY); live = false; }
    const rb = c ? "def" : runBoard().startsWith("run") ? "run" : runBoard();
    openModal({ title: "성벽이 무너졌습니다", desc: c ? "영웅을 바꾸거나 병영에서 병종을 강화하면 더 버틸 수 있습니다." : `${theAct().short}에서 원정이 끝났습니다. 모은 보관 골드는 그대로 남습니다.`,
      actions: c ? [{ label: "첫 화면", go: () => showScreen("title") }, { label: "다시 도전", cls: "btn-gold", go: () => launchStage(state.classicStage, state.diff) }] : [shareBtn(runCard(false)), { label: "순위", go: () => { showScreen("title"); openRank(rb, null, state.diff); } }, { label: "첫 화면", go: () => showScreen("title") }, { label: "새 원정", cls: "btn-gold", go: () => { showScreen("title"); askNewRun(); } }] });
  }

  let wasFull = false;
  function hud() {
    const k = Math.max(0, state.hp / state.maxHp); $("hp-fill").style.width = $("hp-lag").style.width = k * 100 + "%"; $("hp-text").innerHTML = `${I.art("life")}성벽 ${Math.ceil(Math.max(0, state.hp))} / ${state.maxHp}`;
    $("rampart").firstElementChild.classList.toggle("low", k < 0.35); $("danger").classList.toggle("on", k < 0.35);
    $("wave-pips").innerHTML = state.waveList.map((w, i) => `<i class="${i < state.waveIdx ? "done" : i === state.waveIdx ? "now" : ""}${w.isBoss ? " boss" : ""}"></i>`).join("");
    const e = Math.min(100, state.energy), full = e >= 100; document.querySelectorAll(".hero").forEach((b) => { b.style.setProperty("--e", e + "%"); b.classList.toggle("ready", full); }); if (full && !wasFull && !state.over) A.energyFull(); wasFull = full;
    const boss = state.enemies.find((x) => x.isBoss && x.hp > 0); $("boss-hud").classList.toggle("hidden", !boss); if (boss) { $("boss-name").textContent = boss.name; $("boss-weak").textContent = `${boss.hp} / ${boss.maxHp}`; $("boss-fill").style.width = (boss.hp / boss.maxHp) * 100 + "%"; }
    A.setHeat(Math.max(k < 0.35 ? 0.9 : 0, state.enemies.some((x) => x.y >= WARN_Y && x.hp > 0) ? 0.7 : 0, Math.min(0.6, (state.combo - 1) * 0.15)));
  }
  function renderHeroes() {
    $("hero-bar").replaceChildren(...state.heroes.map((h, i) => { const b = el("button", "hero", `<span class="fill"></span>${face(h.id)}<span class="txt">${h.name}<small>${h.skillName}</small><em>${h.desc}</em></span><kbd>${i + 1}</kbd>`); b.setAttribute("aria-label", `${h.name} ${h.skillName}: ${h.desc}`); b.onclick = () => useHero(h, b); return b; })); wasFull = false;
  }
  function banner(html, cls = "") { const b = $("banners"); while (b.children.length > 1) b.firstChild.remove(); [...b.children].forEach((x) => x.remove()); const n = el("div", "banner " + cls, `<span>${html}</span>`); b.append(n); setTimeout(() => n.remove(), 1500); }
  function bannerPic(pic, text, cls) { banner(text, cls); $("banners").lastChild.insertAdjacentHTML("afterbegin", pic); }
  // 전투 화면 안에서의 화소 위치
  function at(e) { const p = enemyPos(e), l = $("lanes").getBoundingClientRect(), o = $("fx").getBoundingClientRect(); return { x: l.left - o.left + l.width * p.x / 100, y: l.top - o.top + l.height * (p.y - (e.isBoss ? 20 : 11)) / 100 }; }
  function cellPos(r, c) { const b = $("board").getBoundingClientRect(), o = $("fx").getBoundingClientRect(); return { x: b.left - o.left + (c + 0.5) * b.width / 6, y: b.top - o.top + (r + 0.5) * b.height / 6 }; }
  function pop(e, text, cls = "", y) { const p = enemyPos(e), n = el("div", "pop " + cls, text); e.pops = ((e.pops || 0) + 1) % 4; n.style.left = Math.min(90, Math.max(10, p.x + (e.pops - 1.5) * 4)) + "%"; n.style.top = (y || Math.max(14, p.y - (e.isBoss ? 26 : 15) - e.pops * 5)) + "%"; $("pop-layer").append(n); setTimeout(() => n.remove(), 800); }
  function popMid(text, cls) { const n = el("div", "pop " + cls, text); n.style.left = "50%"; n.style.top = "84%"; $("pop-layer").append(n); setTimeout(() => n.remove(), 800); }

  function damage(e, raw, kind, tag = null, ignore = false, fxk = null) {
    if (e.hp <= 0) return; let d = raw, cls = "";
    if (e.armor && !(ignore || kind === "magic" || tag === "knock")) { d = Math.max(1, Math.round(d * 0.75)); A.armor(); }
    const p = at(e);
    if (e.status === "wet" && tag === "bolt") { d = Math.round(d * 2); e.status = null; cls = "rx"; pop(e, "감전!", "rx"); A.react("shock"); FX.bolt(p.x, 0, p.x, p.y, 4); }
    else if (e.status === "oil" && tag === "fire") { d = Math.round(d * 1.85); e.status = "burn"; cls = "rx"; pop(e, "폭발!", "rx"); A.react("boom"); FX.burst(p.x, p.y, "fire", 30, 1.5); FX.ring(p.x, p.y, "fire", 90); }
    e.hp -= d; pop(e, String(d), cls || (d >= 32 ? "crit" : ""));
    FX.burst(p.x, p.y, fxk || { melee: "infantry", ranged: "archer", magic: "mage" }[kind] || "gold", d >= 32 ? 18 : 10);
    e.el.classList.remove("hit"); void e.el.offsetWidth; e.el.classList.add("hit"); setTimeout(() => e.el.classList.remove("hit"), 170); A.hit(kind, d >= 32); drawEnemy(e);
  }
  function sweep() { // 쓰러진 적 치우기, 다음 무리·승리 처리
    const dead = state.enemies.filter((e) => e.hp <= 0); if (dead.length) { A.down(); dead.forEach((e) => { clearTimeout(e.pt); e.el.classList.add("dying"); const p = at(e); FX.burst(p.x, p.y, "gold", e.isBoss ? 60 : 12, e.isBoss ? 2 : 1); setTimeout(() => e.el.remove(), 350); }); }
    state.enemies = state.enemies.filter((e) => e.hp > 0); drawAll(); hud();
    if (state.enemies.length || state.gap || state.over || state.mode === "lesson") return;
    const id = state.battle;
    if (state.waveIdx + 1 < state.waveTotal) { state.gap = true; state.waveIdx++; hud(); (function next() { setTimeout(() => { if (id !== state.battle || state.over) return; if (state.paused || modalOpen()) return next(); spawnWave(state.waveIdx); }, 480); })(); }
    else { stopLoop(); state.weakCol = -1; lanes(); setTimeout(() => { if (id === state.battle) win(); }, 700); }
  }
  const gradeBox = (grade, k, combo, sec) => el("div", "result", `<div class="grade ${grade}">${grade}</div><dl><dt>남은 성벽</dt><dd>${Math.round(k * 100)}%</dd><dt>최고 연쇄</dt><dd>${combo}</dd><dt>걸린 시간</dt><dd>${sec}초</dd></dl>`);
  function win() {
    if (state.mode === "rogue" && !mine()) return leaveRun();
    A.win(); const k = state.hp / state.maxHp, sec = Math.round(state.time), grade = k >= 0.72 && state.maxCombo >= 2 && sec <= 30 * state.waveTotal ? "S" : k >= 0.4 ? "A" : "B";
    const base = { boss: 50, elite: 32 }[state.kind] || 20, gold = base + ({ S: 15, A: 8 }[grade] || 0), earn = Math.round(gold * 0.65);
    meta.totalWins++; if (grade === "S") meta.sGrades++; meta.metaGold += earn;
    const res = gradeBox(grade, k, state.maxCombo, sec);
    if (state.mode === "classic") {
      const s = state.classicStage, cl = meta.cl[state.diff]; if (s >= cl.max && s < 50) cl.max = s + 1; const rk = { S: 3, A: 2, B: 1 }; if (!(rk[cl.stars[s]] >= rk[grade])) cl.stars[s] = grade; saveMeta();
      return openModal({ title: s === 50 ? "50단계를 모두 막아 냈습니다" : "성벽을 지켰습니다", desc: `보관 골드 +${earn}`, body: [res], actions: [shareBtn({ act: state.actIdx, title: `방어전 ${s}단계`, big: `${grade}등급`, rows: [`남은 성벽 ${Math.round(k * 100)}%`, `최고 연쇄 ${state.maxCombo}`, `${DIFF[state.diff].name} 난이도`], heroes: state.heroes.map((h) => h.id) }), { label: "첫 화면", go: () => showScreen("title") }, ...(s < 50 ? [{ label: s % 10 === 9 ? "보스에게 도전" : "다음 단계", cls: "btn-gold", go: () => launchStage(s + 1, state.diff) }] : [])] });
    }
    state.gold += gold; const locked = HEROES.find((x) => !meta.unlockedHeroes.includes(x.id)); let msg = "";
    if (locked && state.rng() < 0.38) { meta.unlockedHeroes.push(locked.id); msg = `<br>${josa(locked.name, "을", "를")} 편성할 수 있게 되었습니다.`; } saveMeta();
    // 보상을 고르기 전에 창이 닫혀도 이긴 것이 남게 저장
    state.won = { id: state.activeNode ? state.activeNode.id : "", grade, k, combo: state.maxCombo, sec, gold, earn }; if (state.won.id) saveRun(); reward(msg);
  }
  function reward(msg = "") {
    const { grade, k, combo, sec, gold, earn } = state.won, rng = makeRng(hashSeed(`${state.seedStr}|${state.actIdx}|${state.currentRow}|reward`)); // 다시 열어도 같은 보상
    const res = gradeBox(grade, k, combo, sec), p = [...RELICS]; for (let i = p.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
    const nh = pick(rng, freeHeroes()), body = [res, el("p", "sub", "보상을 하나 고르세요"), ...p.slice(0, 2).map((r) => card({ pic: I.art(r.icon), title: r.name, desc: r.desc, go: () => { r.apply(state); state.relics.push(r); A.buy(); completeNode(); } })), card({ pic: face(nh.id), title: `${nh.name} 합류`, desc: nh.desc, go: () => placeHero(nh, completeNode, () => reward(msg)) })];
    openModal({ title: state.kind === "boss" ? `${josa(theAct().boss, "을", "를")} 물리쳤습니다` : "성벽을 지켰습니다", desc: `원정 골드 +${gold}, 보관 골드 +${earn}${msg}`, body, wide: true, layout: "trio" });
  }
  // 영웅 기술
  function useHero(h, btn) {
    if (state.over || state.paused || modalOpen()) return;
    if (state.energy < 100) { A.invalid(); return toast(`<span>${h.name} 「${h.skillName}」 ${h.desc}. 기력이 다 차면 쓸 수 있습니다.</span>`); }
    if (!state.enemies.length && h.skill !== "heal") return A.invalid();
    if (state.mode === "lesson") { if (state.busy) return; lessonNext(); }
    state.energy = 0; A.skill(h.skill); bannerPic(face(h.id), h.skillName, "ult"); shake(); const b = btn.getBoundingClientRect(), o = $("fx").getBoundingClientRect(); FX.ring(b.left - o.left + b.width / 2, b.top - o.top + b.height / 2, "gold", 90);
    const base = Math.round(40 * (1 + state.atkBonus)), all = [...state.enemies], id = state.battle; hud();
    const L = $("lanes").getBoundingClientRect(), lx = (c) => L.left - o.left + (c + 0.5) * L.width / 6, bot = L.bottom - o.top, top = L.top - o.top;
    const crest = (k) => crestImg[k];
    // 연출이 먼저 나가고 0.25초 뒤에 맞음
    if (h.skill === "charge") for (let c = 0; c < 6; c++) FX.shoot(lx(c), bot, lx(c), top, crest("knight"), "knight", 44, 420, 60);
    if (h.skill === "arrows") for (let i = 0; i < 18; i++) FX.shoot(lx(Math.random() * 6 - 0.5), top - 20, lx(Math.random() * 6 - 0.5), top + L.height * (0.4 + Math.random() * 0.5), null, "archer", 16, 200, i * 24);
    if (h.skill === "bomb") all.forEach((e, i) => { const p = at(e); FX.shoot(p.x - 60, top - 30, p.x, p.y, null, "fire", 34, 240, i * 50, () => { FX.burst(p.x, p.y, "fire", 24, 1.4); FX.ring(p.x, p.y, "fire", 70); }); });
    if (h.skill === "wave") for (let i = 0; i < 70; i++) FX.burst(lx(Math.random() * 6 - 0.5), bot - Math.random() * L.height * 0.7, "wave", 1, 1.6);
    if (h.skill === "decree") for (let c = 0; c < 6; c++) FX.shoot(lx(c), bot, lx(c), top, crest("infantry"), "gold", 38, 380, c * 30);
    setTimeout(() => {
      if (id !== state.battle || state.over) return; const live = all.filter((e) => e.hp > 0);
      switch (h.skill) {
        case "charge": live.forEach((e) => { e.y = Math.max(4, e.y - 18); damage(e, Math.round(base * 1.1), "melee", "knock", true, "knight"); }); break;
        case "heal": healWall(35); if (state.locked.size + state.fire.size) { state.locked.clear(); state.fire.clear(); A.iceBreak(); marks(); } break;
        case "bolt": live.forEach((e) => { const p = at(e); FX.bolt(p.x + 30, top, p.x, p.y, 4); damage(e, base, "magic", "bolt", true, "bolt"); }); break;
        case "arrows": live.forEach((e) => { const d = Math.round(base * (e.ranged ? 0.78 : 0.62)); damage(e, d, "ranged", "pierce"); damage(e, d, "ranged", "pierce"); }); break;
        case "wave": live.forEach((e) => { e.y = Math.max(4, e.y - 24); e.status = "wet"; damage(e, Math.round(base * 0.68), "magic", null, true, "wave"); }); break;
        case "fire": live.forEach((e) => { const p = at(e); FX.ring(p.x, p.y, "fire", 80); damage(e, Math.round(base * 0.95), "magic", "fire", true, "fire"); if (e.hp > 0) e.status = "burn"; }); break;
        case "cleave": live.sort((a, b) => b.y - a.y).slice(0, 3).forEach((e) => { const p = at(e); FX.shoot(p.x, bot, p.x, p.y, crest("berserk"), "berserk", 48, 140); damage(e, Math.round(base * 1.65), "melee", "fire", true, "berserk"); }); break;
        case "drain": { let t = 0; live.forEach((e) => { const d = Math.round(base * 0.85); t += d; const p = at(e); FX.shoot(p.x, p.y, L.left - o.left + L.width / 2, bot, null, "dark", 22, 380); damage(e, d, "magic", null, true, "dark"); }); healWall(Math.min(28, Math.max(10, Math.round(t * 0.18)))); break; }
        case "decree": live.forEach((e) => damage(e, Math.round(base * 0.9), "melee", "knock", true, "gold")); state.energy = Math.min(100, state.energy + 30); break;
        case "bomb": live.forEach((e) => { damage(e, Math.round(base * 0.95), "ranged", null, true, "fire"); if (e.hp > 0 && !e.status) e.status = "oil"; }); break;
      }
      sweep();
    }, 270);
  }
  function healWall(n) { state.hp = Math.min(state.maxHp, state.hp + n); popMid(`성벽 +${n}`, "heal"); A.heal(); const w = $("rampart").getBoundingClientRect(), o = $("fx").getBoundingClientRect(); for (let i = 0; i < 6; i++) FX.rise(w.left - o.left + w.width * (i + 0.5) / 6, w.top - o.top + 14, "healer", 5); hud(); }

  // ===== 퍼즐 판 =====
  const crestImg = {}; UNIT_TYPES.forEach((t) => { crestImg[t] = new Image(); crestImg[t].src = I.crestURL[t]; });
  const bd = $("board");
  function place(n, r, c) { n.style.zIndex = r + 1; n.style.transform = `translate(${c * 100}%, ${r * 100}%)`; }
  function newTile(type, r, c) { const n = el("div", "tile", `<span>${I.crest(type)}</span>`); place(n, r, c); bd.append(n); return n; }
  function initBoard(fixed) {
    const b = []; let tries = 0;
    do {
      b.length = 0;
      for (let r = 0; r < ROWS; r++) { const row = []; b.push(row); for (let c = 0; c < COLS; c++) { let t; if (fixed) t = SHORT_TO_UNIT[fixed[r][c]] || fixed[r][c]; else do t = pick(state.rng, UNIT_TYPES); while ((c >= 2 && row[c - 1] === t && row[c - 2] === t) || (r >= 2 && b[r - 1][c] === t && b[r - 2][c] === t)); row.push(t); } }
      state.board = b;
    } while (!fixed && !findHint() && ++tries < 50);
    bd.replaceChildren(); state.cells = b.map((row, r) => row.map((t, c) => newTile(t, r, c)));
    state.cells.flat().forEach((n, i) => { n.firstChild.animate([{ transform: "translateY(-60%) scale(.4)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 260, delay: i * 9, fill: "backwards", easing: "ease-out" }); });
    marks();
  }
  function marks() { bd.classList.toggle("guide", state.mode === "lesson" && !!state.hint); const is = (o, r, c) => !!o && o.r === r && o.c === c; const w = $("bd-wind"); w.classList.toggle("hidden", state.wind < 0 || state.mode !== "rogue"); if (state.wind >= 0) { const left = 4 - (state.moved % 4); w.style.top = `${state.wind * 100 / 6}%`; w.classList.toggle("soon", left === 1); w.lastElementChild.textContent = left; w.setAttribute("aria-label", `모래바람까지 ${left}번`); }
    state.cells.forEach((row, r) => row.forEach((n, c) => { n.classList.toggle("fire", state.fire.has(`${r},${c}`)); n.classList.toggle("sel", is(state.selected, r, c)); n.classList.toggle("cur", is(state.cursor, r, c)); n.classList.toggle("hint", !!(state.hint && state.hint.has(`${r},${c}`))); n.classList.toggle("ice", state.locked.has(`${r},${c}`)); })); }
  const held = (r, c) => state.locked.has(`${r},${c}`) || state.fire.has(`${r},${c}`); // 얼었거나 불붙어 못 움직이는 칸
  function findHint() {
    const B = state.board; for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { if (held(r, c)) continue; for (const [u, v] of [[r, c + 1], [r + 1, c]]) { if (u >= ROWS || v >= COLS || held(u, v)) continue; const t = B[r][c]; B[r][c] = B[u][v]; B[u][v] = t; const ok = findRuns().length > 0; B[u][v] = B[r][c]; B[r][c] = t; if (ok) return new Set([`${r},${c}`, `${u},${v}`]); } } return null;
  }
  function showHint() { if (state.over) return; const s = state.mode === "lesson" && LESSON[state.lesson].swap; state.hint = state.mode === "lesson" ? (s ? new Set([`${s[0]},${s[1]}`, `${s[2]},${s[3]}`]) : null) : findHint(); if (!state.hint && state.mode !== "lesson" && !state.busy) rebuild(); marks(); }
  function restHint() { if (state.mode === "lesson") return showHint(); clearTimeout(state.hintTimer); if (state.hint) { state.hint = null; marks(); } const id = state.battle; state.hintTimer = setTimeout(() => { if (id !== state.battle || state.over) return; if (state.busy || state.paused || modalOpen()) return restHint(); showHint(); }, 5000); }
  function findRuns() {
    const runs = [], B = state.board;
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS;) { let e = c + 1; while (e < COLS && B[r][e] === B[r][c]) e++; if (e - c >= 3) runs.push({ type: B[r][c], dir: "h", len: e - c, cells: Array.from({ length: e - c }, (_, k) => ({ r, c: c + k })) }); c = e; }
    for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS;) { let e = r + 1; while (e < ROWS && B[e][c] === B[r][c]) e++; if (e - r >= 3) runs.push({ type: B[r][c], dir: "v", len: e - r, cells: Array.from({ length: e - r }, (_, k) => ({ r: r + k, c })) }); r = e; }
    return runs;
  }

  // 손가락·마우스: 밀어서 바꾸기, 또는 두 칸 차례로 누르기
  let drag = null;
  const blocked = () => state.busy || state.paused || state.over || modalOpen();
  function cellAt(ev) { const b = bd.getBoundingClientRect(), c = Math.floor((ev.clientX - b.left) / b.width * 6), r = Math.floor((ev.clientY - b.top) / b.height * 6); return r >= 0 && r < 6 && c >= 0 && c < 6 ? { r, c } : null; }
  function nope(r, c) { A.invalid(); const n = state.cells[r][c]; n.classList.remove("nope"); void n.offsetWidth; n.classList.add("nope"); setTimeout(() => n.classList.remove("nope"), 230); }
  bd.addEventListener("pointerdown", (ev) => { if (!ev.isPrimary || blocked()) return; const p = cellAt(ev); if (!p) return; state.cursor = null; if (held(p.r, p.c)) return nope(p.r, p.c); try { bd.setPointerCapture(ev.pointerId); } catch {} drag = { ...p, x: ev.clientX, y: ev.clientY, was: !!state.selected && state.selected.r === p.r && state.selected.c === p.c }; if (!state.selected) { state.selected = p; A.select(); marks(); lanes([p.c]); } });
  bd.addEventListener("pointermove", (ev) => {
    if (!drag || !ev.isPrimary || blocked()) return; const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y; if (Math.hypot(dx, dy) < bd.clientWidth / 6 * 0.34) return;
    const { r, c } = drag; drag = null; state.selected = null; let u = r, v = c; if (Math.abs(dx) > Math.abs(dy)) v += Math.sign(dx); else u += Math.sign(dy); lanes(); marks(); if (u >= 0 && u < 6 && v >= 0 && v < 6) trySwap(r, c, u, v);
  });
  bd.addEventListener("pointerup", () => { const d = drag; drag = null; if (!d || blocked()) return; tap(d.r, d.c, d.was); });
  bd.addEventListener("pointercancel", () => { drag = null; state.selected = null; marks(); lanes(); });
  function tap(r, c, was) {
    const s = state.selected; if (!s) { state.selected = { r, c }; A.select(); lanes([c]); }
    else if (s.r === r && s.c === c) { if (was) { state.selected = null; lanes(); } }
    else if (Math.abs(s.r - r) + Math.abs(s.c - c) === 1) { state.selected = null; lanes(); marks(); return trySwap(s.r, s.c, r, c); }
    else { state.selected = { r, c }; A.select(); lanes([c]); }
    marks();
  }
  addEventListener("keydown", (ev) => {
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (modalOpen()) { if (ev.key === "Escape" && onX) $("modal-x").onclick(); if (ev.key === "Tab") { const L = inSheet(), at = L.indexOf(document.activeElement); if (L.length && (at < 0 || at === (ev.shiftKey ? 0 : L.length - 1))) { ev.preventDefault(); L[ev.shiftKey ? L.length - 1 : 0].focus(); } } return; }
    if (!inBattle()) return; const k = ev.key, D = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[k];
    const q = keyOf(ev); if (k === "Escape" || q === "p") { ev.preventDefault(); return pause(); } if (q === "f") return $("btn-speed").click(); if ("123".includes(k)) return $("hero-bar").children[k - 1]?.click();
    if (D) { ev.preventDefault(); if (blocked()) return; const p = state.cursor || state.selected || { r: 2, c: 2 }, first = !state.cursor && !state.selected, u = first ? p.r : p.r + D[0], v = first ? p.c : p.c + D[1]; if (u < 0 || u > 5 || v < 0 || v > 5) return; if (state.selected) { const s = state.selected; state.selected = null; state.cursor = { r: u, c: v }; marks(); lanes(); return trySwap(s.r, s.c, u, v); } state.cursor = { r: u, c: v }; lanes([v]); marks(); }
    else if (k === " " || k === "Enter") { if (document.activeElement && document.activeElement.tagName === "BUTTON" && !state.cursor) return; ev.preventDefault(); if (blocked() || !state.cursor) return; const { r, c } = state.cursor; if (held(r, c)) return nope(r, c); state.selected = state.selected ? null : { r, c }; A.select(); marks(); }
  });

  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  function swapCells(a, b, c, d) { const B = state.board, C = state.cells; [B[a][b], B[c][d]] = [B[c][d], B[a][b]]; [C[a][b], C[c][d]] = [C[c][d], C[a][b]]; place(C[a][b], a, b); place(C[c][d], c, d); }
  async function trySwap(a, b, c, d) {
    if (blocked()) return; if (held(a, b)) return nope(a, b); if (held(c, d)) return nope(c, d);
    if (state.mode === "lesson") { const s = LESSON[state.lesson].swap; if (!s || ![a, b, c, d].every((x, i) => x === s[i]) && ![c, d, a, b].every((x, i) => x === s[i])) return nope(a, b); }
    const id = state.battle; state.busy = true; clearTimeout(state.hintTimer); if (state.hint) { state.hint = null; marks(); }
    A.swap(); swapCells(a, b, c, d); const runs = findRuns(); await wait(150); if (id !== state.battle) return;
    if (!runs.length) { swapCells(a, b, c, d); A.invalid(); await wait(150); if (id === state.battle) { state.busy = false; marks(); restHint(); } return; }
    state.combo = 1; state.doused = false;
    await cascade(runs, id); if (id !== state.battle) return; if (state.mode === "rogue" && !state.over) { await hazard(id); if (id !== state.battle) return; } if (state.mode === "lesson") return lessonNext(); state.busy = false;
    if (!state.over) restHint();
  }
  // 원정 장애물: 3장 모래바람, 5장 번지는 불
  async function hazard(id) {
    state.moved++;
    if (state.wind >= 0 && state.moved % 4 === 0) {
      const r = state.wind, B = state.board[r], C = state.cells[r], last = C[COLS - 1]; B.unshift(B.pop()); C.unshift(C.pop()); A.step(); banner("모래바람");
      const shift = (set) => new Set([...set].map((k) => { const [q, c] = k.split(",").map(Number); return q === r ? `${q},${(c + 1) % COLS}` : k; })); state.locked = shift(state.locked); state.fire = shift(state.fire);
      last.style.transition = "none"; place(last, r, -1); void last.offsetWidth; last.style.transition = ""; C.forEach((n, c) => place(n, r, c)); marks();
      await wait(260); if (id !== state.battle || state.over) return; const runs = findRuns(); if (runs.length) { state.combo = 1; await cascade(runs, id); } else if (!findHint()) { rebuild(); await wait(400); }
    }
    if (theAct().id === 5) {
      const spots = []; if (state.fire.size && !state.doused && state.fire.size < 6) state.fire.forEach((k) => { const [r, c] = k.split(",").map(Number); [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].forEach(([u, v]) => { if (u >= 0 && v >= 0 && u < ROWS && v < COLS && !held(u, v)) spots.push([u, v, "불이 번졌습니다"]); }); });
      else if (!state.fire.size && state.moved % 5 === 0) spots.push([Math.floor(state.rng() * ROWS), Math.floor(state.rng() * COLS), "불씨가 날아들었습니다"]);
      if (spots.length) { const [r, c, t] = pick(state.rng, spots), k = `${r},${c}`; if (state.locked.has(k)) return; state.fire.add(k); if (!findHint()) { state.fire.delete(k); return; } const p = cellPos(r, c); FX.burst(p.x, p.y, "fire", 18); A.react("boom"); banner(t); marks(); }
    }
    marks();
  }
  function rebuild() { state.locked.clear(); state.fire.clear(); state.selected = state.cursor = null; banner("맞출 곳이 없어 병력을 다시 세웁니다"); initBoard(); }
  async function cascade(runs, id) {
    while (runs.length) {
      const hit = new Set(); let cross = false, ice = false;
      const act = (suf, cls) => runs.forEach((run) => run.cells.forEach(({ r, c }) => { const n = state.cells[r][c], im = n.querySelector("img"); if (POSE[run.type + suf]) { im.src = POSE[run.type + suf]; n.classList.add("pose"); } n.classList.remove("wind", "strike"); n.classList.add(cls); }));
      act("_w", "wind"); await wait(100); if (id !== state.battle) return; act("_s", "strike");
      state.maxCombo = Math.max(state.maxCombo, state.combo);
      runs.forEach((run) => { run.cells.forEach(({ r, c }) => { const k = `${r},${c}`; if (hit.has(k)) cross = true; hit.add(k); [k, `${r - 1},${c}`, `${r + 1},${c}`, `${r},${c - 1}`, `${r},${c + 1}`].forEach((x) => { if (state.locked.delete(x)) ice = true; if (state.fire.delete(x)) { state.doused = true; const [q, w] = x.split(",").map(Number), p = cellPos(q, w); FX.burst(p.x, p.y, "enemy", 12); } }); }); if (!state.over) attack(run); });
      if (state.combo > 1) { const n = $("combo"); n.textContent = `${state.combo}연쇄`; n.classList.remove("on"); void n.offsetWidth; n.classList.add("on"); clearTimeout(n.t); n.t = setTimeout(() => n.classList.remove("on"), 900); }
      if (ice) { A.iceBreak(); marks(); }
      if (cross && !state.over) { state.energy = Math.min(100, state.energy + 15); banner("교차 강타"); state.enemies.forEach((e) => damage(e, Math.round(16 * (1 + state.atkBonus)), "magic", null, true, "gold")); }
      hit.forEach((k) => { const [r, c] = k.split(",").map(Number); state.cells[r][c].classList.add("gone"); const p = cellPos(r, c); FX.burst(p.x, p.y, state.board[r][c], 4, 0.7); });
      sweep(); hud(); await wait(230); if (id !== state.battle) return;
      const lock = new Set(), burn = new Set(); // 얼음은 그 칸의 병종과 함께 내려감
      for (let c = 0; c < COLS; c++) { const keep = []; for (let r = ROWS - 1; r >= 0; r--) { const k = `${r},${c}`; if (hit.has(k)) state.cells[r][c].remove(); else keep.push({ t: state.board[r][c], n: state.cells[r][c], l: state.locked.has(k), f: state.fire.has(k) }); } const old = keep.length; while (keep.length < ROWS) { const t = pick(state.rng, UNIT_TYPES); keep.push({ t, n: newTile(t, -(keep.length - old) - 1, c) }); }
        keep.forEach((o, i) => { const r = ROWS - 1 - i; state.board[r][c] = o.t; state.cells[r][c] = o.n; if (o.l) lock.add(`${r},${c}`); if (o.f) burn.add(`${r},${c}`); }); }
      state.locked = lock; state.fire = burn; void bd.offsetWidth; state.cells.forEach((row, r) => row.forEach((n, c) => { n.classList.add("drop"); place(n, r, c); }));
      await wait(250); if (id !== state.battle) return; A.land(); state.cells.flat().forEach((n) => n.classList.remove("drop")); marks();
      runs = findRuns(); if (state.over) runs = []; if (runs.length) state.combo++;
    }
    if (!state.over && state.mode !== "lesson" && !findHint()) { rebuild(); await wait(500); }
  }
  function attack(run) {
    const u = UNITS[run.type], lv = 1 + ((meta.unitLv[run.type] || 1) - 1) * 0.1, four = run.len === 4, five = run.len >= 5;
    const dmg = Math.round(u.atk * lv * (five ? 2.15 * state.bigMatchMult : four ? 1.55 * state.bigMatchMult : 1) * (1 + (state.combo - 1) * (0.2 + state.comboMult)) * (1 + state.atkBonus));
    A.match(run.type, run.len, state.combo); state.energy = Math.min(100, state.energy + run.len * 3.6 * state.energyMult);
    const cols = [...new Set(run.cells.map((x) => x.c))]; lanes(cols); clearTimeout(lanes.t); lanes.t = setTimeout(() => lanes(), 380);
    if (five) { meta.ultCount++; saveMeta(); bannerPic(I.crest(run.type), u.ult5, "ult"); shake(); A.ult(); if (u.kind !== "heal") [...state.enemies].forEach((e) => { e.y = Math.max(4, e.y - 16 * (run.type === "knight" ? state.knockMult : 1)); damage(e, Math.round(dmg * 0.92), u.kind, u.tag, true, run.type); }); }
    else if (four) { bannerPic(I.crest(run.type), u.skill4); shake(); if (run.type === "knight") state.enemies.forEach((e) => { e.y = Math.max(4, e.y - 12 * state.knockMult); }); else if (run.type === "archer" || run.type === "mage") [...state.enemies].forEach((e) => damage(e, Math.round(dmg * 0.55), u.kind, u.tag, false, run.type)); else if (run.type === "berserk") state.enemies.forEach((e) => { if (e.status !== "oil" && e.y >= 40) e.status = "burn"; }); }
    if (u.kind === "heal") { healWall(Math.round(run.len * 3.8 * (five ? 2 : four ? 1.4 : 1) * state.healMult * lv)); if ((four || five) && state.locked.size + state.fire.size) { state.locked.clear(); state.fire.clear(); state.doused = true; A.iceBreak(); marks(); } return; }
    const live = state.enemies.filter((e) => e.hp > 0), big = five ? 54 : four ? 44 : 34, fly = (e, c) => { const s = cellPos(run.cells.find((x) => x.c === c)?.r ?? run.cells[0].r, c), p = e ? at(e) : null, L = $("lanes").getBoundingClientRect(), o = $("fx").getBoundingClientRect(); FX.shoot(s.x, s.y, p ? p.x : L.left - o.left + (c + 0.5) * L.width / 6, p ? p.y : L.top - o.top + L.height * 0.35, null, run.type, big, 170); };
    if (run.dir === "h") {
      const near = live.filter((e) => e.isBoss || cols.some((c) => Math.abs(e.col - c) <= 0.65)), list = near.length ? near : live.slice(0, 2);
      cols.forEach((c, i) => fly(list.find((e) => Math.abs(e.col - c) <= 0.65) || list[i % Math.max(1, list.length)], c));
      list.forEach((e) => { if (u.tag === "knock") e.y = Math.max(4, e.y - 9 * state.knockMult); damage(e, dmg, u.kind, u.tag, five, run.type); });
    } else {
      const col = run.cells[0].c, inCol = live.filter((e) => e.isBoss || Math.abs(e.col - col) <= 0.65), cand = inCol.length ? inCol : live;
      cand.sort(run.type === "archer" ? (a, b) => Number(!!b.ranged) - Number(!!a.ranged) || a.y - b.y : (a, b) => b.y - a.y); const t = cand[0]; fly(t, col); if (!t) return;
      let d = Math.round(dmg * (run.type === "archer" && t.ranged ? 1.45 : 1.28)); if (t.isBoss && col === state.weakCol) { d = Math.round(d * 1.6); t.y = Math.max(4, t.y - 10); banner("약점 명중"); }
      if (u.tag === "knock") t.y = Math.max(4, t.y - 14 * state.knockMult); damage(t, d, u.kind, u.tag, five, run.type);
    }
  }

  // ===== 결과 그림 공유 =====
  const runCard = (done) => ({ act: state.actIdx, title: runBoard().startsWith("day") ? "오늘의 원정" : "원정", big: done ? "멜리스를 지켰습니다" : `${state.actIdx + 1}장 ${state.currentRow}칸까지`, rows: [theAct().short, done ? `남은 성벽 ${Math.round(state.hp)}` : `${DIFF[state.diff].name} 난이도`, `원정 이름 ${state.seedStr}`], heroes: state.heroes.map((h) => h.id) });
  const shareBtn = (o) => ({ label: "결과 그림", stay: true, go: () => shareCard(o) });
  const pics = (list) => Promise.all(list.map((u) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = u; })));
  async function drawCard(o) {
    const S = 1080, cv = el("canvas"), bg = el("canvas"); cv.width = cv.height = S; const c = cv.getContext("2d"); Scene.paint(bg, S, S, o.act, 0.42); c.drawImage(bg, 0, 0, S, S);
    try { await Promise.all([document.fonts.load("850 90px 'PL Hahmlet'", o.big), document.fonts.load("700 40px 'PL Plex'", o.rows.join(""))]); } catch {}
    const text = (t, x, y, size, fam, fill, line, max = S - 120) => { let z = size; do { c.font = `${fam === "PL Hahmlet" ? 850 : 700} ${z}px '${fam}', sans-serif`; z -= 2; } while (c.measureText(t).width > max && z > 20); c.textAlign = "center"; c.lineJoin = "round"; if (line) { c.lineWidth = line; c.strokeStyle = "#1c1410"; c.strokeText(t, x, y); } c.fillStyle = fill; c.fillText(t, x, y); };
    text("퍼즐 레전드", S / 2, 120, 84, "PL Hahmlet", "#fff6dc", 18); text(o.title, S / 2, 190, 44, "PL Plex", "#ffe08a", 11);
    const men = await pics(["infantry", "knight", "archer", "mage", "berserk", "healer"].map((t) => window.PLSoldiers[t])); men.forEach((m, i) => m && c.drawImage(m, 36 + i * 168, 805, 168, 168));
    const fs = await pics(o.heroes.map((h) => ART.pr[h])), n = fs.length; fs.forEach((m, i) => { const w = 210, h = 262, x = S / 2 - (n * 234 - 24) / 2 + i * 234, y = 232; c.fillStyle = "#1c1410"; c.fillRect(x - 7, y - 7, w + 14, h + 14); if (m) c.drawImage(m, x, y, w, h); });
    const by = n ? 536 : 380; c.fillStyle = "rgba(255,246,220,.95)"; c.strokeStyle = "#1c1410"; c.lineWidth = 8; c.beginPath(); c.roundRect(80, by, S - 160, 250, 26); c.fill(); c.stroke();
    text(o.big, S / 2, by + 102, 78, "PL Hahmlet", "#8c2f1f", 0, S - 230); o.rows.forEach((t, i) => text(t, 80 + (S - 160) * (i + 0.5) / o.rows.length, by + 192, 34, "PL Plex", "#2b2018", 0, (S - 200) / o.rows.length));
    c.fillStyle = "rgba(20,14,12,.82)"; c.fillRect(0, S - 84, S, 84); text("hunterkmyp.github.io/puzzlelegend", S / 2, S - 30, 36, "PL Plex", "#fff6dc", 0); return cv;
  }
  let sharing = false; // 두 번 누르면 그림이 두 번 저장되지 않게
  async function shareCard(o) { if (sharing) return; sharing = true; try { await shareOnce(o); } finally { setTimeout(() => { sharing = false; }, 800); } }
  async function shareOnce(o) {
    let blob = null; try { const cv = await drawCard(o); blob = await new Promise((ok) => cv.toBlob(ok, "image/png")); } catch {} if (!blob) { A.invalid(); return toast("<span>그림을 만들지 못했습니다.</span>"); }
    const file = new File([blob], "puzzlelegend.png", { type: "image/png" });
    if (touch && navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: "퍼즐 레전드" }); return; } catch (e) { if (e.name === "AbortError") return; } }
    const url = URL.createObjectURL(blob), a = el("a"); a.href = url; a.download = file.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 20000); toast("<span>결과 그림을 저장했습니다.</span>");
  }

  // ===== 다른 방식 =====
  function launchStage(st, diff = "n") {
    const sub = ((st - 1) % 10) + 1; Object.assign(state, RUN0(), { mode: "classic", diff, classicStage: st, seedStr: `CLASSIC-${st}`, rng: makeRng(hashSeed(`CLASSIC-${st}`)), actIdx: Math.min(4, Math.floor((st - 1) / 10)), atkBonus: (st - 1) * 0.025, activeNode: null, heroes: meta.selectedHeroIds.map(heroOf) });
    startBattle(sub === 10 ? "boss" : sub === 5 ? "elite" : "battle");
  }
  function pause() {
    if (state.over || state.paused || modalOpen()) return; state.paused = true; const back = () => { state.paused = false; restHint(); };
    const again = () => { state.paused = false; pause(); }, leave = () => { after = null; $("lesson").classList.add("hidden"); stopLoop(); state.battle++; state.paused = false; if (state.mode === "rogue") { state.hp = Math.min(state.hp, state.hp0); showScreen("map"); } else showScreen("title"); };
    const menu = el("div", "slots"); [["전투 방법", "book", () => openGuide(again)], ["설정", "gear", () => openSettings(again)], [state.mode === "rogue" ? "지도로 물러나기" : "그만두기", "flag", leave]].forEach(([t, i, f]) => { const b = el("button", "btn btn-stone tall", `${I.ui(i)}${t}`); b.onclick = () => { closeModal(); f(); }; menu.append(b); });
    openModal({ title: "잠시 멈춤", desc: state.mode === "rogue" ? "물러나면 이 전투를 처음부터 다시 합니다. 깎인 성벽은 그대로이고, 전투에서 고친 것은 사라집니다." : "", body: [menu], x: back, actions: [{ label: "계속하기", cls: "btn-gold", icon: "play", go: back }] });
  }
  $("btn-pause").onclick = pause;
  $("btn-speed").onclick = () => { state.speed = state.speed === 1 ? 2 : 1; $("btn-speed").classList.toggle("on", state.speed === 2); A.ui(); };
  $("btn-map-home").onclick = () => { A.ui(); showScreen("title"); toast("<span>원정은 저장되었습니다. 첫 화면에서 이어 갈 수 있습니다.</span>"); };
  // 싸우다 창을 닫아도 깎인 성벽은 그대로 남게 저장
  function keepHp() { if (state.mode !== "rogue" || state.over || !inBattle() || !mine()) return; try { const r = JSON.parse(store.get(RUN_KEY) || "null"); if (r && r.seedStr === state.seedStr) { r.hp = Math.max(1, Math.min(r.hp, state.hp)); store.set(RUN_KEY, JSON.stringify(r)); } } catch {} }
  document.addEventListener("visibilitychange", () => { if (document.hidden) { keepHp(); if (inBattle()) pause(); } else if (screens.title.classList.contains("active")) renderTitle(); }); // 날짜가 바뀌었을 수 있어 다시 그림
  addEventListener("pagehide", keepHp);
  // 창을 두 개 열었을 때 다른 창이 저장한 기록을 바로 받아, 서로 덮어쓰지 않게
  addEventListener("storage", (e) => { if (e.key !== SAVE_KEY && e.key !== RUN_KEY) return; if (e.key === SAVE_KEY && e.newValue) Object.assign(meta, loadMeta()); if (e.key === RUN_KEY && live && state.mode === "rogue" && (inBattle() || screens.map.classList.contains("active")) && !mine()) return leaveRun(); if (screens.title.classList.contains("active")) renderTitle(); });

  $("lane-marks").innerHTML = "<i></i>".repeat(6); FX.init($("fx"));
  Puzzle.init({ meta, saveMeta, openModal, closeModal, openSettings, showScreen, openRank, shareBtn, warmArt, dayKey, keyOf, A, FX, I, ART, SKINS });
  initTitle(); saveMeta(); showScreen("title");
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
  // 시험용 통로는 내 컴퓨터에서 열었을 때만. 공개 주소에서는 안쪽 함수도 감춘다
  if (location.protocol === "file:" || /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.PLGame = { say, tell, shareCard, drawCard, hazard, startBattle, openRank, record, LEVEL, DIFF, state, meta, launchStage, startRun, startLesson, cleanMeta, cleanRun, trySwap, findHint, findRuns, showScreen, useHero, win, sweep };
  else ["PLPuzzle", "PLRank", "PLData", "PLDailyLevels"].forEach((k) => { try { delete window[k]; } catch {} });
})();
