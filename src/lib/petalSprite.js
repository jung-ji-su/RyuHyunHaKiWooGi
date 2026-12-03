// 벚꽃잎 스프라이트(PetalFall·ShakeBurst 공용) — 끝이 살짝 갈라진 꽃잎을 작은 canvas에 미리 그려 둔다.
export const PETAL_TONES = [['#FFE3EC', '#F7A8C2'], ['#FFD0DF', '#EE8DAE'], ['#FFF0F5', '#F5B8CC'], ['#FFDDE8', '#E995B4']];

export function petalSprite(size, fill, edge, dpr) {
  const c = document.createElement('canvas');
  const s = Math.ceil(size * dpr * 1.2);
  c.width = s; c.height = s;
  const g = c.getContext('2d');
  g.translate(s / 2, s / 2); g.scale(dpr * size / 24, dpr * size / 24);
  g.beginPath();
  g.moveTo(0, 10);
  g.bezierCurveTo(-8, 4, -8.5, -6, -3.2, -10);
  g.lineTo(0, -7.4);
  g.lineTo(3.2, -10);
  g.bezierCurveTo(8.5, -6, 8, 4, 0, 10);
  g.closePath();
  const grad = g.createLinearGradient(0, -10, 0, 10);
  grad.addColorStop(0, fill); grad.addColorStop(1, edge);
  g.fillStyle = grad; g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 0.8;
  g.beginPath(); g.moveTo(0, 7); g.lineTo(0, -5); g.stroke();
  return c;
}
