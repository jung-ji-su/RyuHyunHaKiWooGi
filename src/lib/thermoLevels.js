// 체온 10단계(부리부리 나무통 캐릭터) — 순수 함수만(테스트: thermoLevels.test.js).
// 하루 +1°라 36.5 → 365까지 약 328일. 초반은 촘촘하게(2주 만에 첫 변화), 뒤로 갈수록 조금씩 넓게 — 가장 긴 구간도 60일.
// 아래쪽은 미답 −2°/일: 하루만 빠져도 2단계(덜덜), 11일 이상 쌓이면 1단계(얼음).
export const MAX_TEMP = 365;
export const LEVELS = [
  { level: 1, min: 0, label: '꽁꽁' },
  { level: 2, min: 15, label: '덜덜' },
  { level: 3, min: 36.5, label: '딱 좋아' },
  { level: 4, min: 50, label: '노곤노곤' },
  { level: 5, min: 80, label: '뜨끈' },
  { level: 6, min: 120, label: '후끈' },
  { level: 7, min: 165, label: '화끈' },
  { level: 8, min: 210, label: '펄펄' },
  { level: 9, min: 260, label: '부글부글' },
  { level: 10, min: 320, label: '용암' },
];

// 구간은 [min, 다음 min) — 0°(잠금)는 1단계, 365°는 10단계. 이상한 값은 시작 온도(3단계)로 본다.
export function levelOf(t) {
  const v = Number.isFinite(t) ? Math.max(0, Math.min(MAX_TEMP, t)) : 36.5;
  for (let i = LEVELS.length - 1; i >= 0; i--) if (v >= LEVELS[i].min) return LEVELS[i];
  return LEVELS[0];
}

// 수은 색: 36.5° 미만은 항상 파랑(기준에 가까울수록 옅은 파랑), 36.5° 이상은 항상 빨강(높을수록 진한 빨강).
// 각 쪽 안에서는 색 지점 사이를 이어서 섞는다. 기준선의 자연스러운 넘어감은 화면(눈금 그라데이션·색 전환 애니메이션)이 맡는다.
export const COLD_STOPS = [[0, [31, 86, 186]], [20, [52, 120, 216]], [36.5, [111, 163, 236]]];   // #1F56BA → #3478D8 → #6FA3EC
export const WARM_STOPS = [[36.5, [236, 102, 102]], [80, [226, 66, 66]], [200, [196, 34, 40]], [365, [140, 12, 26]]];   // #EC6666 → … → #8C0C1A
const hex = (rgb) => `#${rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
function lerpStops(stops, v) {
  for (let i = 1; i < stops.length; i++) {
    const [t1, c1] = stops[i];
    if (v <= t1) {
      const [t0, c0] = stops[i - 1];
      const k = (v - t0) / (t1 - t0);
      return hex(c0.map((c, j) => c + (c1[j] - c) * k));
    }
  }
  return hex(stops[stops.length - 1][1]);
}
export function tempColor(t) {
  const v = Math.max(0, Math.min(MAX_TEMP, Number.isFinite(t) ? t : 36.5));
  return v < 36.5 ? lerpStops(COLD_STOPS, v) : lerpStops(WARM_STOPS, v);
}
export const isWarm = (t) => (Number.isFinite(t) ? t : 36.5) >= 36.5;

// 수은 높이(0~1): 0~36.5는 아래 30%, 그 위는 제곱근 곡선으로 365°에서 꽉 참(초반 +1°도 눈에 보이게)
export function fillOf(t = 36.5) {
  const v = Math.max(0, Math.min(MAX_TEMP, Number.isFinite(t) ? t : 36.5));
  if (v <= 36.5) return 0.04 + 0.26 * (v / 36.5);
  return 0.3 + 0.7 * Math.sqrt((v - 36.5) / (MAX_TEMP - 36.5));
}
