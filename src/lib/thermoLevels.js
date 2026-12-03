// 체온 10단계(부리부리 나무통 캐릭터) — 순수 함수만(테스트: thermoLevels.test.js).
// 하루 +1°라 36.5 → 365까지 약 328일. 초반은 촘촘하게(2주 만에 첫 변화), 뒤로 갈수록 조금씩 넓게 — 가장 긴 구간도 60일.
// 아래쪽은 미답 −2°/일: 하루만 빠져도 2단계(덜덜), 11일 이상 쌓이면 1단계(얼음).
export const MAX_TEMP = 365;
export const LEVELS = [
  { level: 1, min: 0, label: '꽁꽁', color: '#6FA8DC' },
  { level: 2, min: 15, label: '덜덜', color: '#7FB3E6' },
  { level: 3, min: 36.5, label: '딱 좋아', color: '#EF9F27' },
  { level: 4, min: 50, label: '노곤노곤', color: '#F0902F' },
  { level: 5, min: 80, label: '뜨끈', color: '#F07A3A' },
  { level: 6, min: 120, label: '후끈', color: '#EC6A3C' },
  { level: 7, min: 165, label: '화끈', color: '#E85A3F' },
  { level: 8, min: 210, label: '펄펄', color: '#E5484D' },
  { level: 9, min: 260, label: '부글부글', color: '#D63A4F' },
  { level: 10, min: 320, label: '용암', color: '#C2185B' },
];

// 구간은 [min, 다음 min) — 0°(잠금)는 1단계, 365°는 10단계. 이상한 값은 시작 온도(3단계)로 본다.
export function levelOf(t) {
  const v = Number.isFinite(t) ? Math.max(0, Math.min(MAX_TEMP, t)) : 36.5;
  for (let i = LEVELS.length - 1; i >= 0; i--) if (v >= LEVELS[i].min) return LEVELS[i];
  return LEVELS[0];
}

// 수은 높이(0~1): 0~36.5는 아래 30%, 그 위는 제곱근 곡선으로 365°에서 꽉 참(초반 +1°도 눈에 보이게)
export function fillOf(t = 36.5) {
  const v = Math.max(0, Math.min(MAX_TEMP, Number.isFinite(t) ? t : 36.5));
  if (v <= 36.5) return 0.04 + 0.26 * (v / 36.5);
  return 0.3 + 0.7 * Math.sqrt((v - 36.5) / (MAX_TEMP - 36.5));
}
