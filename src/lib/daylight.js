// 미니룸 시간대 채광(2026-12-08) — 한국 시간(KST)으로 아침·낮·저녁·밤을 정하고, 그에 맞는 빛 설정을 돌려준다(순수 함수).
// 화면(HamsterVillage의 LightLayer)은 이 값으로 캔버스 한 장에 어둠·틴트·창 햇빛·불빛 구멍을 그린다(바뀔 때만 다시 그림, 프레임 루프 없음).

// KST 시(0~23). 기기 시간대와 무관하게 UTC+9로 계산한다.
export const kstHour = (now = Date.now()) => new Date(now + 9 * 3600 * 1000).getUTCHours();

// 6~11 아침 · 11~17 낮 · 17~20 저녁 · 20~6 밤
export const TODS = ['morning', 'day', 'evening', 'night'];
export function todOf(now = Date.now()) {
  const h = kstHour(now);
  if (h >= 6 && h < 11) return 'morning';
  if (h >= 11 && h < 17) return 'day';
  if (h >= 17 && h < 20) return 'evening';
  return 'night';
}
export const TOD_LABEL = { morning: '🌅 아침', day: '☀️ 낮', evening: '🌇 저녁', night: '🌙 밤' };

// 시간대별 빛
//  dark  : 방 전체를 덮는 어둠(rgba). 불빛 자리는 둥글게 뚫린다.
//  tint  : 방 전체 색조
//  beam  : 창으로 들어오는 빛 { len(창 높이의 몇 배만큼 바닥으로 뻗나), a(빛 기둥 진하기), c(기둥 색 'r,g,b'), mix·floor(빛이 닿은 바닥을 floor 색 쪽으로 mix만큼 밝게 — lib/roomArt litFloor) } — 없으면 null
//  shadow: 햄찌·물건 그림자 { dx(왼쪽으로 몇 px × 크기), sx(가로 늘림), o(진하기) } — 해가 창(오른쪽)에서 들어오니 그림자는 왼쪽으로
//  glow  : 불빛 세기(0~1). 낮에도 모닥불·촛불은 아주 살짝 보인다
export const LIGHTING = {
  morning: { dark: null, tint: 'rgba(255,214,150,0.10)', beam: { len: 1.5, a: 0.34, c: '255,238,190', mix: 0.55, floor: [255, 246, 212] }, shadow: { dx: -5, sx: 1.45, o: 0.15 }, glow: 0.15 },
  day: { dark: null, tint: null, beam: { len: 0.9, a: 0.26, c: '255,255,235', mix: 0.5, floor: [255, 255, 240] }, shadow: { dx: -1.5, sx: 1.05, o: 0.2 }, glow: 0.1 },
  evening: { dark: 'rgba(70,30,70,0.22)', tint: 'rgba(255,130,60,0.15)', beam: { len: 1.8, a: 0.3, c: '255,170,90', mix: 0.62, floor: [255, 232, 170] }, shadow: { dx: -7, sx: 1.7, o: 0.13 }, glow: 0.7 },
  night: { dark: 'rgba(12,18,58,0.46)', tint: null, beam: { len: 1.1, a: 0.12, c: '170,195,255', mix: 0.36, floor: [214, 226, 255] }, shadow: { dx: 0, sx: 0.9, o: 0.08 }, glow: 1 },
};
export const lightingOf = (tod) => LIGHTING[tod] ?? LIGHTING.day;
// 가로등 등 물건 그림 자체의 불빛 세기
export const litOf = (tod) => ({ night: 1, evening: 0.75 }[tod] ?? 0.35);

// 빛을 내는 물건: fy = 물건 그림 위에서부터 불빛 자리(높이 비율), R = 반지름(px, 물건 배율 1 기준), c = 색, flick = 일렁임
export const LIGHTS = {
  campfire: { fy: 0.45, R: 92, c: '255,150,60', flick: true },
  candles: { fy: 0.25, R: 66, c: '255,190,90', flick: true },
  lamp_stand: { fy: 0.18, R: 96, c: '255,214,140' },
  moodlight: { fy: 0.45, R: 92, c: '190,130,255' },
  lamp: { fy: 0.1, R: 96, c: '255,226,120' },
  xmas_tree: { fy: 0.45, R: 76, c: '255,215,140' },
  arcade: { fy: 0.3, R: 46, c: '120,200,255' },
  turntable: { fy: 0.35, R: 36, c: '255,130,210' },
  discoball: { fy: 0.2, R: 84, c: '210,160,255', flick: true },
  fishbowl: { fy: 0.45, R: 34, c: '140,210,255' },
  dex_trophy: { fy: 0.3, R: 48, c: '255,220,120' },
  jack_lantern: { fy: 0.55, R: 70, c: '255,170,60', flick: true },
};
// 별 전구 한 줄의 전구 색(돌아가며)
export const FAIRY_COLORS = ['#ffd84a', '#ff7aa8', '#7fd1ff', '#9dee7a', '#c39bff'];
