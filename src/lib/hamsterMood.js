// 햄찌 기분에 따라 혼자 노는 몸짓 고르기(2026-12-09, 1.0.257) — 완전 무작위가 아니라 기분(배고픔·졸림·심심함·애정·비)에 따라 가중치를 준다.
// 순수 함수(화면·저장 없음). 몸짓 그림은 pixelSprites의 poseSprite, 연출(시간·이동 방식)은 HamsterVillage의 useWander.
// mood = { hunger 0~100(포만), love 0~100, health 0~100, tod 'morning'|'day'|'evening'|'night', rain bool, idleMs 마지막 상호작용 뒤 흐른 시간 }

// 기분 이름: 하나만이 아니라 여러 개가 겹칠 수 있다
export function moodsOf(m = {}) {
  const out = new Set();
  const hunger = Number.isFinite(m.hunger) ? m.hunger : 70, love = Number.isFinite(m.love) ? m.love : 60, health = Number.isFinite(m.health) ? m.health : 80;
  if (m.tod === 'night' || m.tod === 'evening' || health < 40) out.add('sleepy');
  if (hunger < 40) out.add('hungry');
  if (hunger >= 85) out.add('full');
  if (love >= 70) out.add('happy');
  if (love < 45 || (m.idleMs ?? 0) > 6 * 3600e3) out.add('bored');
  if (m.rain) out.add('wet');
  if (!out.size) out.add('calm');
  return out;
}
// 몸짓별 기본 무게 + 기분별 더하기
const BASE = { sit: 2, groom: 2, scratch: 1.5, yawn: 0.6, stretch: 1, wave: 0.8, jump: 0.8, roll: 0.6, crawl: 0.6, bow: 0.5, drink: 1, cheek: 0.8, poop: 0.35, lie: 0.5, sleep: 0, surprise: 0.3, shake: 0 };
const BOOST = {
  sleepy: { yawn: 4, sleep: 3, lie: 2.5, stretch: 1.5, sit: 1, jump: -0.6, roll: -0.4, wave: -0.4 },
  hungry: { cheek: 3, drink: 2, sit: 1, scratch: 0.5, jump: -0.5, roll: -0.4 },
  full: { poop: 1.6, lie: 1, sit: 0.6 },
  happy: { jump: 3, roll: 2, wave: 2.5, bow: 1, stretch: 0.5 },
  bored: { crawl: 2, roll: 1.2, scratch: 1.5, lie: 1, yawn: 0.8 },
  wet: { shake: 5, groom: 2 },
  calm: { groom: 1, sit: 1 },
};
export function poseWeights(m = {}) {
  const w = { ...BASE };
  for (const md of moodsOf(m)) for (const [k, v] of Object.entries(BOOST[md] ?? {})) w[k] = (w[k] ?? 0) + v;
  for (const k of Object.keys(w)) w[k] = Math.max(0, w[k]);
  return w;
}
// rnd: 0~1 난수(테스트에서 주입). 이동 방식으로 쓰는 roll·crawl도 여기서 뽑힌다(부르는 쪽이 이동으로 바꿈)
export function pickPose(m = {}, rnd = Math.random) {
  const w = poseWeights(m), keys = Object.keys(w).filter((k) => w[k] > 0), sum = keys.reduce((s, k) => s + w[k], 0);
  let r = rnd() * sum;
  for (const k of keys) { r -= w[k]; if (r < 0) return k; }
  return keys[keys.length - 1] ?? 'sit';
}
// 몸짓마다 얼마나(ms) — 한 번 하고 끝나는 것(once)은 프레임 수 × 간격 + 잠깐 멈춤
export const POSE_PLAN = {
  sit: { ms: [2500, 5000] }, groom: { ms: [2200, 3600] }, scratch: { ms: [1600, 2600] }, yawn: { once: true, hold: 500 }, stretch: { once: true, hold: 400, then: 'sleepy?' },
  wave: { ms: [1600, 2400] }, jump: { ms: [1400, 2100] }, bow: { once: true, hold: 600 }, drink: { ms: [2600, 4000] }, cheek: { once: true, hold: 900 },
  poop: { once: true, hold: 600 }, lie: { ms: [4000, 7000] }, sleep: { ms: [6000, 10000] }, surprise: { once: true, hold: 700 }, shake: { ms: [1000, 1500] },
  roll: { move: true }, crawl: { move: true },
};
export const ONCE = new Set(Object.keys(POSE_PLAN).filter((k) => POSE_PLAN[k].once));
