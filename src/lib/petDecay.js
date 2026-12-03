// 햄찌 건강 감소(응가 방치) — "한 번만" 적용되도록 단계(tier) 표식을 남긴다. 순수 함수(DOM·시계 없음), 테스트: pet-decay-test.mjs
//
// 예전 버그(2026-12-03 수정): evaluateOnLoad는 앱을 "열 때마다" 돌고 결과를 통째로 저장하는데,
// 응가 방치 벌칙(12시간 -12 / 24시간 -25)에 "이미 적용했다"는 표식이 없어서 로드할 때마다 건강이 또 깎였다.
// 게다가 로드는 두 사람 문서를 함께 평가·저장하므로, 상대가 앱을 열 때마다 내 건강도 깎였다 → 하루 몇 번 열면 0이 되어 💀.
export const POOP_PENALTY_CUM = [0, 12, 25];     // 단계별 누적 감소량: 12시간 지남 → 12, 24시간 지남 → 25(합계, 예전 값과 같다)
export const HEALTH_FLOOR = 10;                  // 사망(isDead)이 아니면 건강은 이 아래로 안 떨어진다(벌칙만으로 💀가 되지 않게)
export const poopTier = (hours) => (hours >= 24 ? 2 : hours >= 12 ? 1 : 0);

// d: { health, poopCleaned, poopDate(ISO), poopPenalty: {at, tier} | null }  →  새 { health, poopPenalty }
export function applyPoopPenalty(d, nowMs) {
  const out = { health: d.health, poopPenalty: d.poopPenalty ?? null };
  if (d.poopCleaned || !d.poopDate) return out;
  const t = new Date(d.poopDate).getTime();
  if (!Number.isFinite(t)) return out;
  const tier = poopTier((nowMs - t) / 3600000);
  const done = d.poopPenalty && d.poopPenalty.at === d.poopDate ? Math.min(2, Math.max(0, d.poopPenalty.tier | 0)) : 0;
  if (tier <= done) return out;                                         // 이 응가에 대해 이 단계까지는 이미 깎았다
  out.health = Math.max(0, d.health - (POOP_PENALTY_CUM[tier] - POOP_PENALTY_CUM[done]));
  out.poopPenalty = { at: d.poopDate, tier };
  return out;
}

// 죽은 게 아니면 건강 바닥 보장(이미 벌칙으로 0이 된 햄찌도 다음 로드에 살아난다)
export const withHealthFloor = (health, isDead) => (isDead ? health : Math.max(HEALTH_FLOOR, health));
