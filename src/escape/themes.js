// 방탈출 테마 목록(2026-12-19) — 오락기 › 방탈출을 고르면 나오는 테마 고르기 화면의 칸. 이름·난이도(별)는 여기 한 곳에서만 바꾼다.
// 새 테마를 만들면 여기에 한 줄 + 테마 폴더(horror/처럼) + CoupleTamagotchi에서 그 테마 창을 연결. SLOTS칸까지 남는 자리는 ???.
export const THEMES = [
  { id: 'horror', name: '엄마가 아니야', stars: 2 },   // 방 3개(현하의 방 → 지하 병실 → 의식의 방)가 이어지는 한 이야기
  { id: 'park', name: '부리부리랜드', stars: 4 },      // 방 4개(매표소 → 거울의 집 → 회전목마 → 지하 기계실), 단서는 그 방에서만
  { id: 'train', name: '종점 없는 열차', stars: 3 },   // 방 3개(3호 객실 → 식당칸 → 기관실), 쪽지는 다음 칸으로 가져감
  { id: 'osteria', name: '오스테리아 샘킴의 저주', stars: 3 },   // 방 3개(홀 → 주방 → 룸), 쪽지는 다음 방으로 가져감, 결말은 '속은 결말'(억지 시식 뒤 쓰러짐)
  { id: 'beacon', name: '끝나지 않는 등대', stars: 5 },   // 방 7개(현관 → 거울 → 어둠 → 뒤집힘 → 다시 현관 → 전시실 → 등롱실), 시간이 다 되면 같은 밤이 되풀이(loop), 쪽지는 끝까지 가져감
];
export const THEME_SLOTS = 10;
export const STAR_MAX = 5;
export const themeName = (id) => THEMES.find((t) => t.id === id)?.name ?? '';
