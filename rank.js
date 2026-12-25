/* rank.js — 온라인 순위 (Firebase Firestore REST). 순위를 보거나 올릴 때만 인터넷에 접속 */
(function () {
'use strict';
const BASE = 'https://firestore.googleapis.com/v1/projects/puzzlelegend-fbcf4/databases/(default)/documents';
/* board(순위판 이름): 'run' 원정, 'def' 방어전, 'day261226' 오늘의 원정 */
async function call(url, body) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 7000);
  try { const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: c.signal }); if (!r.ok) throw new Error(r.status); return await r.json(); }
  finally { clearTimeout(t); }
}
/* e = { n 닉네임, s 점수 } */
const post = (b, e) => call(`${BASE}/rk/${b}/s`, { fields: { n: { stringValue: e.n }, s: { integerValue: String(e.s) } } });
async function top(b) {
  const j = await call(`${BASE}/rk/${b}:runQuery`, { structuredQuery: { from: [{ collectionId: 's' }], orderBy: [{ field: { fieldPath: 's' }, direction: 'DESCENDING' }], limit: 20 } });
  const seen = new Set(), out = [];
  for (const x of j) { const f = x.document && x.document.fields; if (!f) continue; const n = String((f.n && f.n.stringValue) || ''), s = Number(f.s && f.s.integerValue); if (!n || seen.has(n) || !Number.isFinite(s)) continue; seen.add(n); out.push({ n, s }); if (out.length === 10) break; }
  return out;
}
window.PLRank = { post, top };
})();
