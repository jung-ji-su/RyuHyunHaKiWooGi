// 장소(갈림길·텃밭·꽃밭·목장) 햄찌 걷는 방향(2026-12-10, 1.0.268) — 마을(HamsterVillage walkDirOf)과 같은 기준
// 거의 위 = 뒷모습 b · 거의 아래 = 정면 f · 거의 옆 = 옆모습 s · 비스듬히 = 대각선 d(앞) / bd(뒤). 좌우는 화면에서 scaleX로 뒤집는다.
export const walkDirOf = (from, to) => {
  const dx = Math.abs(to.x - from.x), dy = Math.abs(to.y - from.y), up = to.y < from.y - 6;
  if (dy > dx * 1.6) return up ? 'b' : 'f';
  if (dx > dy * 2.2) return 's';
  return up ? 'bd' : 'd';
};
export const walkPoseOf = (dir) => (dir === 's' ? 'side' : dir === 'd' || dir === 'bd' ? 'diag' : null);
export const walkBackOf = (dir) => dir === 'b' || dir === 'bd';
