// 햄찌 방탈출 엔진(2026-12-15) — 테마와 무관한 공용 규칙. 테마(방·물건·단서·정답·시간·보상)는 src/escape/<테마>/ 에 따로 둔다.
// 저장(커플 문서 couple_tamagotchi/jisu_hyunha, MONEY_KEYS라 통째 저장에서 빠진다):
//   <유저>.escape.<테마>      = 진행 상태(run) — updateDoc 필드 경로 한 필드로만 쓴다(코인과 무관)
//   <유저>.escapeClear.<테마> = 처음 탈출한 날(KST). 보상(코인·뱃지)은 claimEscape 트랜잭션이 이 값이 없을 때만 한 번 준다.
// run = { v, room, inv[], docs[], flags{}, left[](방마다 남은 ms), hints[](방마다 쓴 힌트 수), done }
//   - 타이머는 화면이 보이고 방 안에 있을 때만 줄어든다(앱을 닫거나 나가면 그 자리에서 멈추고 left를 저장).
//   - 시간이 끝나면 그 방만 처음으로: 그 방의 flags·물건은 지우고, 읽은 쪽지(docs)는 남긴다. 다음 방으로 가면 물건은 두고 간다(쪽지는 가져감, 테마가 roomOnly면 쪽지도 두고 감).
// 정답은 코드에 평문으로 두지 않는다 — 테마의 answers는 hashAnswer(`테마:키:답`) 값만 갖는다.
import { runTransaction, increment, arrayUnion } from 'firebase/firestore';

export const RUN_V = 1;

// FNV-1a 32비트 → 16진수 8자리(정답 비교용. 보안이 아니라 코드를 훑어봐도 답이 안 보이게)
export function hashAnswer(s) {
  let h = 0x811c9dc5;
  const str = String(s);
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
}
export const normAnswer = (v) => (Array.isArray(v) ? v.join(',') : String(v ?? '')).trim().toUpperCase();
export const checkAnswer = (theme, key, input) => !!theme.answers[key] && hashAnswer(`${theme.id}:${key}:${normAnswer(input)}`) === theme.answers[key];

export function newRun(theme) {
  return { v: RUN_V, room: 0, inv: [], docs: [], flags: {}, left: theme.rooms.map((r) => r.time * 1000), hints: theme.rooms.map(() => 0), done: false };
}

const uniq = (a) => [...new Set(a)];
// 저장값 정리 — 모르는 물건·방 번호·이상한 값은 버린다
export function cleanRun(theme, raw) {
  const n = theme.rooms.length;
  if (!raw || typeof raw !== 'object' || raw.v !== RUN_V) return null;
  const room = Number.isInteger(raw.room) && raw.room >= 0 && raw.room < n ? raw.room : 0;
  const items = theme.items;
  const inv = uniq((Array.isArray(raw.inv) ? raw.inv : []).filter((id) => items[id] && !items[id].doc));
  const docs = uniq((Array.isArray(raw.docs) ? raw.docs : []).filter((id) => items[id]?.doc));
  const flags = {};
  if (raw.flags && typeof raw.flags === 'object') for (const [k, v] of Object.entries(raw.flags)) if (typeof k === 'string' && k.length < 40 && (typeof v === 'number' || typeof v === 'string' || v === true)) flags[k] = v;
  const left = theme.rooms.map((r, i) => { const v = Number(raw.left?.[i]); return Number.isFinite(v) && v > 0 ? Math.min(v, r.time * 1000) : r.time * 1000; });
  const hints = theme.rooms.map((r, i) => Math.max(0, Math.min(r.hints, Math.floor(Number(raw.hints?.[i]) || 0))));
  return { v: RUN_V, room, inv, docs, flags, left, hints, done: !!raw.done };
}

export const roomOf = (theme, run) => theme.rooms[run.room];
export const has = (run, id) => run.inv.includes(id) || run.docs.includes(id);
export const flag = (run, k) => !!run.flags[k];

// 물건 얻기/쓰기(순수) — 쪽지(doc)는 docs, 나머지는 inv
export function give(theme, run, id) {
  if (!theme.items[id] || has(run, id)) return run;
  return theme.items[id].doc ? { ...run, docs: [...run.docs, id] } : { ...run, inv: [...run.inv, id] };
}
export const take = (run, id) => ({ ...run, inv: run.inv.filter((x) => x !== id) });
export const setFlag = (run, k, v = 1) => ({ ...run, flags: { ...run.flags, [k]: v } });

// 시간 초과 → 그 방 처음으로(쪽지는 남김)
export function resetRoom(theme, run) {
  const r = roomOf(theme, run), pre = `${r.id}.`;
  const flags = Object.fromEntries(Object.entries(run.flags).filter(([k]) => !k.startsWith(pre)));
  const inv = run.inv.filter((id) => theme.items[id]?.room !== r.id);
  const left = run.left.map((v, i) => (i === run.room ? r.time * 1000 : v));
  // theme.loop(2026-12-22, 끝나지 않는 등대): 같은 밤이 다시 시작된다 — 몇 번째 밤인지(night)와 이 방에서 되돌아온 횟수(loop_<방>)를 남긴다(방 접두어가 아니라서 안 지워짐)
  if (theme.loop) { flags.night = (flags.night ?? 0) + 1; flags[`loop_${r.id}`] = (flags[`loop_${r.id}`] ?? 0) + 1; }
  return { ...run, flags, inv, left };
}
// 다음 방으로 — 물건은 두고(쪽지는 가져감), 마지막 방이면 done.
// theme.roomOnly(2026-12-19, 부리부리랜드): 쪽지도 두고 간다 — 그 방에서 찾은 단서는 그 방에서만 쓴다
export function nextRoom(theme, run) {
  // rooms[].carry: 뒷방 풀이에 꼭 필요한 쪽지 — 못 줍고 나갔어도 가방에 넣어 준다(되돌아갈 수 없으므로 막힘 방지)
  const docs = theme.roomOnly ? [] : uniq([...run.docs, ...(roomOf(theme, run).carry ?? [])]);
  if (run.room >= theme.rooms.length - 1) return { ...run, done: true, inv: [], docs };
  return { ...run, room: run.room + 1, inv: [], docs };
}
export const tickLeft = (run, ms) => ({ ...run, left: run.left.map((v, i) => (i === run.room ? Math.max(0, v - ms) : v)) });

// 힌트: 방의 steps 중 아직 안 끝난 첫 단계의 물건
export function hintTarget(theme, run) {
  const r = roomOf(theme, run);
  const s = r.steps.find((st) => !st.done(run));
  return s ? s.target : null;
}
export const hintsLeft = (theme, run) => Math.max(0, roomOf(theme, run).hints - (run.hints[run.room] ?? 0));
export const spendHint = (run) => ({ ...run, hints: run.hints.map((v, i) => (i === run.room ? v + 1 : v)) });

export const fmtLeft = (ms) => { const s = Math.ceil(Math.max(0, ms) / 1000); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };

// 보상 판정(순수) — 처음 탈출일 때만 코인·뱃지
export function planClear(theme, u, day) {
  if (u?.escapeClear?.[theme.id]) return { first: false };
  return { first: true, coin: theme.reward.coin, item: theme.reward.item, day };
}
export async function claimEscape(db, docRef, me, theme, day) {
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(docRef);
    const u = (snap.exists() ? snap.data() : {})[me] ?? {};
    const p = planClear(theme, u, day);
    if (!p.first) return p;
    tx.update(docRef, { [`${me}.coins`]: increment(p.coin), [`${me}.ownedItems`]: arrayUnion(p.item), [`${me}.escapeClear.${theme.id}`]: day });
    const owned = Array.isArray(u.ownedItems) ? u.ownedItems : [];
    return { ...p, coins: (Number(u.coins) || 0) + p.coin, ownedItems: owned.includes(p.item) ? owned : [...owned, p.item], escapeClear: { ...(u.escapeClear ?? {}), [theme.id]: day } };
  });
}
