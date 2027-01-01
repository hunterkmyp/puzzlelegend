/* rank.js — 온라인 순위 (Firebase Firestore REST). 순위를 보거나 올릴 때만 인터넷에 접속 */
(function () {
'use strict';
/* KEY(웹 API 키): 비밀번호가 아니라 어느 프로젝트인지 알리는 공개 값.
   비어 있으면 로그인 없이 올리고(firestore.rules), 채우면 익명 로그인 뒤 한 브라우저에 기록 하나씩 올린다(firestore.secure.rules). */
const KEY = 'AIzaSyD_j5CG126PbGQnisPd3zOjJiDvKxjt0yo';
const DOCS = 'projects/puzzlelegend-fbcf4/databases/(default)/documents', BASE = 'https://firestore.googleapis.com/v1/' + DOCS, WHO = 'pl_melis_rank_v1';
/* board(순위판 이름): 'run' 'runE' 'runH' 원정, 'def' 'defE' 'defH' 방어전, 'pz' 퍼즐 별, 'day261226' 오늘의 원정 */
async function call(url, body, token, form) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 7000), headers = { 'Content-Type': form ? 'application/x-www-form-urlencoded' : 'application/json' };
  if (token) headers.Authorization = 'Bearer ' + token;
  try { const r = await fetch(url, { method: 'POST', headers, body: form ? new URLSearchParams(body).toString() : JSON.stringify(body), signal: c.signal }); if (!r.ok) throw new Error(r.status); return await r.json(); }
  finally { clearTimeout(t); }
}
/* 익명 로그인: 이름·메일 없이 이 브라우저의 번호만 받음 */
let who = null;
async function login() {
  if (who && who.until > Date.now()) return who;
  let old = null; try { old = JSON.parse(localStorage.getItem(WHO)); } catch {}
  let id, tok, ref, sec;
  if (old && typeof old.r === 'string') {
    try { const j = await call('https://securetoken.googleapis.com/v1/token?key=' + KEY, { grant_type: 'refresh_token', refresh_token: old.r }, null, true); id = j.user_id; tok = j.id_token; ref = j.refresh_token; sec = j.expires_in; }
    catch (e) { if (e.message !== '400') throw e; }
  }
  if (!tok) { const j = await call('https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=' + KEY, { returnSecureToken: true }); id = j.localId; tok = j.idToken; ref = j.refreshToken; sec = j.expiresIn; }
  try { localStorage.setItem(WHO, JSON.stringify({ r: ref })); } catch {}
  return (who = { id, tok, until: Date.now() + (Number(sec) - 120) * 1000 });
}
/* e = { n 닉네임, s 점수 } */
async function post(b, e) {
  const fields = { n: { stringValue: e.n }, s: { integerValue: String(e.s) } };
  if (!KEY) return call(`${BASE}/rk/${b}/s`, { fields });
  const u = await login(); // t(올린 시각)는 서버가 적는다
  return call(`${BASE}:commit`, { writes: [{ update: { name: `${DOCS}/rk/${b}/s/${u.id}`, fields }, updateTransforms: [{ fieldPath: 't', setToServerValue: 'REQUEST_TIME' }] }] }, u.tok);
}
async function top(b) {
  const j = await call(`${BASE}/rk/${b}:runQuery`, { structuredQuery: { from: [{ collectionId: 's' }], orderBy: [{ field: { fieldPath: 's' }, direction: 'DESCENDING' }], limit: 20 } });
  const seen = new Set(), out = [];
  for (const x of j) { const f = x.document && x.document.fields; if (!f) continue; const n = String((f.n && f.n.stringValue) || ''), s = Number(f.s && f.s.integerValue); if (!n || seen.has(n) || !Number.isFinite(s)) continue; seen.add(n); out.push({ n, s }); if (out.length === 10) break; }
  return out;
}
window.PLRank = { post, top };
})();
