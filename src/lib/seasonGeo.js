// 계절 장식 자리(SeasonDecor와 HamsterVillage가 같이 쓴다)
// 2026-12-10: 모서리 옆 문(옆방 문·농장 문)을 가리지 않게 — 줄은 문 꼭대기(clear) 위로 올리고, 리스는 그 위 틈에 들어가는 크기로 모서리 꼭대기에 건다
export const xmasGeo = (W, y0, cy, clear) => {
  const sag = Math.max(3, Math.min(7, clear - 10)), gy = Math.max(2, Math.min(y0, clear - sag - 8));
  const wr = Math.max(4, Math.min(22, W * 0.055, (clear - 3) / 2 / 1.32)), wy = Math.min(Math.max(gy + 46, cy * 0.5), clear - wr * 1.32 - 2);
  return { sag, gy, wr, wx: W / 2, wy };
};
export const y0Of = (cy, fairy) => cy * 0.07 + (fairy ? 22 : 6);
// 리스 자리(px) — 이스터에그 '눈 구경'의 누르는 곳
export const wreathOf = (W, room, fairy = false, clear = Infinity) => { const g = xmasGeo(W, y0Of(room.cy, fairy), room.cy, clear); return { x: g.wx, y: g.wy, r: g.wr }; };
