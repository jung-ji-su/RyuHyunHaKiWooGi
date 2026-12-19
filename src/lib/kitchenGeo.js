// 지하 주방 그림의 상자 좌표(KitchenRoom 그림과 KitchenDialog의 냉장고 문 열림이 같이 쓴다)
// 상자 하나(앞면 x0~x1, 앞 아래 yb, 높이 h, 깊이 d) → 윗면·옆면 꼭짓점
export const boxGeo = (W, x0, x1, yb, h, d) => {
  const ox = ((W / 2 - (x0 + x1) / 2) / W) * d * 1.2, oy = d * 0.55;
  return { x0, x1, yb, top: yb - h, ox, oy };
};
// 냉장고 자리(앞면) — 그림과 문 열림 오버레이가 같이 쓴다
export const fridgeGeo = (W, H, fy, P) => { const d = W * 0.075; return boxGeo(W, P.fridge.x - W * 0.08, P.fridge.x + W * 0.08, fy + d * 0.55, H * 0.44, d); };
