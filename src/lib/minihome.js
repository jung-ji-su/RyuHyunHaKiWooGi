// 햄찌홈피(미니홈피) 2단계(2026-12-07) — BGM · 일촌평 · 방명록 · TODAY/TOTAL.
//
// 저장(커플 문서 couple_tamagotchi/jisu_hyunha, 전부 MONEY_KEYS라 통째 저장에서 빠진다):
//  - <나>.bgm = { list: [곡], off: [곡 id] }   산 곡(=재생 목록 순서), off = 목록에서 잠깐 뺀 곡. 곡은 코인으로 산다(싸이월드 도토리처럼).
//  - <나>.postCoin = { day, ilchon, guest }     하루 첫 일촌평·방명록 코인을 받았는지
//  - <주인>.visits = { total, day, today, at }  상대가 놀러 오면 방문자 쪽 기기가 트랜잭션으로 +1(10분 안에 다시 오면 안 셈)
//  - <나>.ilchonFor = '부리공주'                  내가 상대를 부르는 일촌명(내 홈피의 글 옆에 표시)
// 글(하위 컬렉션, 단일 필드 정렬이라 복합 인덱스 불필요, 규칙은 기존 와일드카드로 충분):
//  - minihome/{주인}/ilchon/{id}    = { from, text, createdAt }
//  - minihome/{주인}/guestbook/{id} = { from, text, stage, createdAt, replies: [{ from, text, at }] }
// 돈(코인)은 이 파일의 트랜잭션으로만 움직인다.
import { runTransaction, increment } from 'firebase/firestore';
import { coinsOf } from './hamsterEconomy.js';
import { stageSprite, eggSprite } from './pixelSprites.js';

// 미니미 = 그 사람의 햄찌 도트(알이면 알)
export const minimiOf = (stageIdx, stageName) => (stageIdx === 0 ? eggSprite(false) : stageSprite(stageName));

export const BGM = { price: 10, max: 30 };
export const POST_COIN = { ilchon: 3, guest: 5 };
export const TEXT_MAX = { ilchon: 40, guest: 300, reply: 100, ilchonName: 8 };
export const REPLIES_MAX = 30;
export const VISIT_GAP_MS = 10 * 60 * 1000;

const str = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
export const cleanText = (v, n) => String(v ?? '').replace(/\r/g, '').replace(/\n{3,}/g, '\n\n').trim().slice(0, n);
const https = (u) => typeof u === 'string' && u.startsWith('https://') && u.length < 600;

// 곡 정리 — 미리듣기 주소가 https인 것만. id는 문자열로.
export function cleanSong(s) {
  if (!s || !https(s.preview)) return null;
  return { id: str(s.id ?? s.preview, 40), title: str(s.title, 80) || '제목 없음', artist: str(s.artist, 60), preview: s.preview, small: https(s.small) ? s.small : '' };
}

export function bgmOf(u) {
  const seen = new Set(), list = [];
  for (const raw of Array.isArray(u?.bgm?.list) ? u.bgm.list : []) {
    const s = cleanSong(raw); if (!s || seen.has(s.id)) continue;
    seen.add(s.id); list.push(s); if (list.length >= BGM.max) break;
  }
  const off = (Array.isArray(u?.bgm?.off) ? u.bgm.off : []).map(String).filter((id) => seen.has(id));
  return { list, off };
}
// 실제로 틀 곡(목록 순서, 뺀 곡 제외)
export const playlistOf = (u) => { const b = bgmOf(u); return b.list.filter((s) => !b.off.includes(s.id)); };

// 곡 사기 판정(순수)
export function planBuySong(u, song) {
  const s = cleanSong(song);
  if (!s) return { ok: false, error: 'song' };
  const b = bgmOf(u);
  if (b.list.some((x) => x.id === s.id)) return { ok: false, error: 'owned' };
  if (b.list.length >= BGM.max) return { ok: false, error: 'full' };
  if (coinsOf(u) < BGM.price) return { ok: false, error: 'coins' };
  return { ok: true, price: BGM.price, bgm: { list: [...b.list, s], off: b.off } };
}
export async function buySong(db, docRef, user, song) {
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(docRef);
    const u = snap.exists() ? snap.data()?.[user] : null;
    if (!u) return { ok: false, error: 'nodata' };
    const p = planBuySong(u, song);
    if (!p.ok) return { ok: false, error: p.error };
    tx.update(docRef, { [`${user}.coins`]: increment(-p.price), [`${user}.bgm`]: p.bgm });
    return { ok: true, bgm: p.bgm, coins: coinsOf(u) - p.price };
  });
}

// 목록 정리(대표곡으로 = 맨 앞, 켜기/끄기) — 산 곡만 다룬다(새 곡을 공짜로 넣을 수 없음). 판정은 순수 함수.
export function planBgmEdit(u, id, op) {
  const b = bgmOf(u); id = String(id);
  const i = b.list.findIndex((s) => s.id === id);
  if (i < 0) return { ok: false, error: 'song' };
  if (op === 'top') return { ok: true, bgm: { list: [b.list[i], ...b.list.filter((_, k) => k !== i)], off: b.off.filter((x) => x !== id) } };
  if (op === 'off') return { ok: true, bgm: { list: b.list, off: b.off.includes(id) ? b.off : [...b.off, id] } };
  if (op === 'on') return { ok: true, bgm: { list: b.list, off: b.off.filter((x) => x !== id) } };
  return { ok: false, error: 'op' };
}
export async function editBgm(db, docRef, user, id, op) {
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(docRef);
    const u = snap.exists() ? snap.data()?.[user] : null;
    if (!u) return { ok: false, error: 'nodata' };
    const p = planBgmEdit(u, id, op);
    if (!p.ok) return p;
    tx.update(docRef, { [`${user}.bgm`]: p.bgm });
    return { ok: true, bgm: p.bgm };
  });
}

// 하루 첫 글 코인(순수 판정) — kind: 'ilchon' | 'guest'
export function planPostCoin(u, kind, today) {
  if (!(kind in POST_COIN)) return { ok: false, error: 'kind' };
  const pc = u?.postCoin?.day === today ? u.postCoin : { day: today, ilchon: false, guest: false };
  if (pc[kind]) return { ok: false, error: 'done' };
  return { ok: true, coin: POST_COIN[kind], postCoin: { day: today, ilchon: !!pc.ilchon, guest: !!pc.guest, [kind]: true } };
}
export async function rewardPost(db, docRef, user, kind, today) {
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(docRef);
    const u = snap.exists() ? snap.data()?.[user] : null;
    if (!u) return { ok: false, error: 'nodata' };
    const p = planPostCoin(u, kind, today);
    if (!p.ok) return p;
    tx.update(docRef, { [`${user}.coins`]: increment(p.coin), [`${user}.postCoin`]: p.postCoin });
    return { ok: true, coin: p.coin, postCoin: p.postCoin, coins: coinsOf(u) + p.coin };
  });
}
export const postCoinLeft = (u, kind, today) => planPostCoin(u, kind, today).ok;

// 방문자 수(순수) — 10분 안에 다시 들어오면 안 센다(버튼 연타로 숫자가 부풀지 않게)
export function visitsOf(u, today) {
  const v = u?.visits ?? {};
  return { today: v.day === today ? Math.max(0, Math.floor(Number(v.today) || 0)) : 0, total: Math.max(0, Math.floor(Number(v.total) || 0)) };
}
export function planVisitCount(owner, today, now) {
  const v = owner?.visits ?? {};
  if (Number(v.at) && now - Number(v.at) < VISIT_GAP_MS && now >= Number(v.at)) return { ok: false, error: 'recent' };
  const cur = visitsOf(owner, today);
  return { ok: true, visits: { total: cur.total + 1, day: today, today: cur.today + 1, at: now } };
}
export async function countVisit(db, docRef, visitor, owner, today) {
  if (!visitor || !owner || visitor === owner) return { ok: false, error: 'self' };
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(docRef);
    const o = snap.exists() ? snap.data()?.[owner] : null;
    if (!o) return { ok: false, error: 'nodata' };
    const p = planVisitCount(o, today, Date.now());
    if (!p.ok) return { ok: false, error: p.error, visits: o.visits ?? null };
    tx.update(docRef, { [`${owner}.visits`]: p.visits });
    return { ok: true, visits: p.visits };
  });
}

export const ilchonNameOf = (u) => str(u?.ilchonFor, TEXT_MAX.ilchonName) || '일촌';

// 날짜 표시(싸이월드처럼 2026.12.07 14:32)
const pad = (n) => String(n).padStart(2, '0');
export function fmtStamp(ts, short = false) {
  const d = typeof ts === 'number' ? new Date(ts) : ts?.toDate?.();
  if (!d || Number.isNaN(d.getTime())) return '';
  const hm = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  return short ? `${pad(d.getMonth() + 1)}.${pad(d.getDate())} ${hm}` : `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())} ${hm}`;
}
