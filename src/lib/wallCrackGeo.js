// 그림 상자 크기·밑동 자리(HamsterVillage가 위치를 잡을 때 쓴다)
export const crackBox = (hw, hh, s) => { const R = Math.round(hw * 1.9), up = Math.round(hh * 2 + 10 + R * s); return { w: R * 2, h: up + Math.round(R * s) + 14, bx: R, by: up }; };
