// 크리스마스 — 시즌 테마 자동 전환 + 12/24~25 선물상자 이벤트. 날짜 판정은 전부 KST(기기 시간대 무관).
//  - 시즌 테마: 12/1 ~ 12/31(KST)에 켜지고 1/1 0시에 꺼진다. 사용자가 더보기에서 직접 끈 선택은 "그 해 시즌 동안만" 유지된다(해가 바뀌면 다시 자동).
//  - 선물상자: 12/24, 12/25(KST) 각 1번, 사람마다. 코인은 서버 트랜잭션 안에서만 지급한다(음성 선물상자와 별개 — 필드 `<나>.xmasClaim`).
import { runTransaction } from 'firebase/firestore';

const KST_MS = 9 * 3600 * 1000;

// now(ms 또는 Date)를 KST 달력 날짜로
export function kstYmd(now = Date.now()) {
  const t = new Date((now instanceof Date ? now.getTime() : Number(now)) + KST_MS);
  const y = t.getUTCFullYear(), m = t.getUTCMonth() + 1, d = t.getUTCDate();
  return { y, m, d, iso: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}` };
}

export const SEASON_MONTH = 12;                 // 12월 = 크리스마스 시즌(1/1에 자동 해제)
export const isSeasonKST = (now = Date.now()) => kstYmd(now).m === SEASON_MONTH;

// 저장된 사용자 선택(stored: 'christmas'|'sakura'|'none'|null, storedYear: 선택한 해)과 날짜로 지금 켜질 시즌을 정한다.
//  - 'sakura'(벚꽃, 2026-12-03 추가)는 수동 선택 전용 — 고르면 날짜와 상관없이 켜진다(자동 전환 규칙은 아직 없음).
//  - 크리스마스 기간 밖 → 'none'
//  - 기간 안 → 기본 'christmas'. 'none'을 직접 골랐으면 같은 해(또는 연도 기록이 없는 예전 값)에는 존중.
export const SEASONS = ['none', 'christmas', 'sakura'];
export function seasonFor(now, stored, storedYear) {
  if (stored === 'sakura') return 'sakura';
  const k = kstYmd(now);
  if (k.m !== SEASON_MONTH) return 'none';
  if (stored === 'none' && (storedYear == null || Number(storedYear) === k.y)) return 'none';
  return 'christmas';
}

// ── 선물상자 이벤트 ──────────────────────────────────────────────
export const XMAS_GIFT = { coin: 30, month: 12, days: [24, 25] };
export const isGiftDayKST = (now = Date.now()) => { const k = kstYmd(now); return k.m === XMAS_GIFT.month && XMAS_GIFT.days.includes(k.d); };
export const xmasClaimsOf = (u) => (Array.isArray(u?.xmasClaim) ? u.xmasClaim.filter((s) => typeof s === 'string') : []);
export const xmasClaimedToday = (u, now = Date.now()) => xmasClaimsOf(u).includes(kstYmd(now).iso);

// 순수 판정
export function planXmasClaim(u, now) {
  if (!isGiftDayKST(now)) return { ok: false, error: 'closed' };
  const day = kstYmd(now).iso;
  if (xmasClaimsOf(u).includes(day)) return { ok: false, error: 'done' };
  const coins = Math.max(0, Math.floor(Number(u?.coins) || 0));
  return { ok: true, day, patch: { coins: coins + XMAS_GIFT.coin, xmasClaim: [...xmasClaimsOf(u), day] } };
}

// 트랜잭션: 문서의 xmasClaim을 읽어 하루 1번 판정 + 코인 지급을 한 번에(두 기기 동시도 1번).
export async function claimXmasGift(db, docRef, user, now = Date.now()) {
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(docRef);
    const u = snap.exists() ? snap.data()?.[user] : null;
    if (!u) return { ok: false, error: 'nodata' };
    const plan = planXmasClaim(u, now);
    if (!plan.ok) return { ok: false, error: plan.error, user: { xmasClaim: xmasClaimsOf(u), coins: Math.max(0, Math.floor(Number(u.coins) || 0)) } };
    tx.update(docRef, { [`${user}.coins`]: plan.patch.coins, [`${user}.xmasClaim`]: plan.patch.xmasClaim });
    return { ok: true, coin: XMAS_GIFT.coin, user: plan.patch };
  });
}
