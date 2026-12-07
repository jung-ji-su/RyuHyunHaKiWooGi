import { Box } from '@mui/material';
import { SkyArt } from './VillageDecor';

// 미니룸(2026-12-07) — 싸이월드 미니룸처럼 벽 두 면이 가운데 모서리에서 만나고 마루가 비스듬히 보이는 방.
// 방 자체(벽·벽지 띠·걸레받이·마루·문·액자·창문)는 SVG 한 장으로 그리고, 햄찌·집·쳇바퀴·물건은 기존 그림을 그대로 위에 놓는다.
// 좌표는 전부 장면 크기(W×H)와 L.room{cy, s}에서 계산한 px — transform 없음(iPhone에서 transform이 빠지던 전례).
//   cy = 가운데 모서리에서 바닥이 시작하는 높이, s = 벽 밑선 기울기(가운데에서 양옆으로 갈수록 s만큼 내려간다).
// 산 배경(노을·밤하늘·숲·별빛)은 창밖 풍경, 산 바닥(톱밥·건초…)은 방 가운데 깔개로 보인다. 색은 index.css의 --hr-*(다크 대응).


const DAY_SKY = { position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #8EC9F2 0%, #CFEAFB 100%)' };

export default function VillageRoom({ W, H, room, bg = 'day', floor = 'sawdust', fence = false, rug }) {
  if (!W || !H || !room) return null;
  const { cy, s } = room;
  const M = W / 2;
  const lw = (x, lev) => cy - lev + (M - x) * s;   // 왼쪽 벽 위, 바닥에서 lev 높이인 점의 y
  const rw = (x, lev) => cy - lev + (x - M) * s;   // 오른쪽 벽
  const wy = (x, lev) => (x <= M ? lw(x, lev) : rw(x, lev));
  const P = (pts) => pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const side = cy + M * s;                          // 양 끝에서 벽 밑선 y

  // 벽지 띠(꽃무늬)
  const bandLev = Math.round(cy * 0.42), bandH = 13;
  const band = (x0, x1) => P([[x0, wy(x0, bandLev + bandH)], [x1, wy(x1, bandLev + bandH)], [x1, wy(x1, bandLev)], [x0, wy(x0, bandLev)]]);
  const flowers = [];
  for (let x = 9; x < W; x += 19) if (Math.abs(x - M) > 4) flowers.push([x, wy(x, bandLev + bandH / 2)]);
  // 벽 세로 줄무늬(판자 벽)
  const stripes = [];
  for (let x = 8; x < W; x += 9) if (Math.abs(x - M) > 2) stripes.push(x);
  // 마루 판자: 왼쪽 벽 밑선과 나란한 줄
  const planks = [];
  for (let c = cy + 16; c < H + M * s + 20; c += 17) planks.push(c);
  // 문(왼쪽 벽)·액자(왼쪽 벽)·창문(오른쪽 벽)
  const dx0 = W * 0.17, dx1 = W * 0.3, dTop = Math.min(cy * 0.82, 118);
  const door = P([[dx0, lw(dx0, dTop)], [dx1, lw(dx1, dTop)], [dx1, lw(dx1, 0)], [dx0, lw(dx0, 0)]]);
  const pic = (x0, x1, l0, l1) => P([[x0, lw(x0, l1)], [x1, lw(x1, l1)], [x1, lw(x1, l0)], [x0, lw(x0, l0)]]);
  // 창문은 크게(오른쪽 벽 대부분) — 산 배경이 창밖 풍경으로 잘 보여야 산 의미가 있다(2026-12-07 사용자 요청: "창문이 너무 작아 풍경이 안 보여")
  const wx0 = W * 0.555, wx1 = W * 0.955, wl0 = Math.round(cy * 0.16), wl1 = Math.max(wl0 + 40, cy - 8);
  const winPts = [[wx0, rw(wx0, wl1)], [wx1, rw(wx1, wl1)], [wx1, rw(wx1, wl0)], [wx0, rw(wx0, wl0)]];
  const winBox = { left: wx0, top: rw(wx0, wl1), width: wx1 - wx0, height: rw(wx1, wl0) - rw(wx0, wl1) };
  const winClip = `polygon(${winPts.map(([x, y]) => `${(x - winBox.left).toFixed(1)}px ${(y - winBox.top).toFixed(1)}px`).join(',')})`;
  const wmx = (wx0 + wx1) / 2, wml = (wl0 + wl1) / 2;
  // 울타리(산 물건 'fence') — 벽 밑선을 따라 낮은 나무 울타리
  const pickets = [];
  if (fence) for (let x = 4; x < W - 6; x += 12) if (!(x > dx0 - 8 && x < dx1 + 2) && Math.abs(x + 3 - M) > 5) pickets.push(x);
  // 깔개(산 바닥) — 바닥 가운데 마름모
  const rg = rug ? { cx: rug.cx, cy: rug.cy, a: rug.a, b: rug.a * s } : null;

  return (
    <Box aria-hidden="true" className="hv-room" sx={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', left: 0, top: 0, display: 'block' }}>
        <defs>
          <clipPath id="hr-floor"><polygon points={P([[0, side], [M, cy], [W, side], [W, H], [0, H]])} /></clipPath>
          <clipPath id="hr-lwall"><polygon points={P([[0, 0], [M, 0], [M, cy], [0, side]])} /></clipPath>
          <clipPath id="hr-rwall"><polygon points={P([[M, 0], [W, 0], [W, side], [M, cy]])} /></clipPath>
        </defs>
        {/* 마루 */}
        <polygon points={P([[0, side], [M, cy], [W, side], [W, H], [0, H]])} style={{ fill: 'var(--hr-floor)' }} />
        <g clipPath="url(#hr-floor)" style={{ stroke: 'var(--hr-plank)' }} strokeWidth="1">
          {planks.map((c, i) => <line key={i} x1={0} y1={c} x2={W} y2={c - W * s} />)}
          {planks.map((c, i) => {   // 판자 이음매(엇갈리게)
            const x = ((i * 53) % (W - 40)) + 20, y = c - x * s;
            return <line key={`j${i}`} x1={x} y1={y} x2={x + 7} y2={y + 17 - 7 * s} />;
          })}
        </g>
        {/* 벽 두 면 */}
        <polygon points={P([[0, 0], [M, 0], [M, cy], [0, side]])} style={{ fill: 'var(--hr-wall-l)' }} />
        <polygon points={P([[M, 0], [W, 0], [W, side], [M, cy]])} style={{ fill: 'var(--hr-wall-r)' }} />
        <g clipPath="url(#hr-lwall)" style={{ stroke: 'var(--hr-stripe)' }} strokeWidth="1">{stripes.filter((x) => x < M).map((x) => <line key={x} x1={x} y1={0} x2={x} y2={H} />)}</g>
        <g clipPath="url(#hr-rwall)" style={{ stroke: 'var(--hr-stripe)' }} strokeWidth="1">{stripes.filter((x) => x > M).map((x) => <line key={x} x1={x} y1={0} x2={x} y2={H} />)}</g>
        {/* 벽지 띠 + 꽃 */}
        <polygon points={band(0, M)} style={{ fill: 'var(--hr-band)' }} />
        <polygon points={band(M, W)} style={{ fill: 'var(--hr-band)' }} />
        {flowers.map(([x, y], i) => (
          <g key={i} style={{ fill: 'var(--hr-flower)' }}>
            <circle cx={x - 2.6} cy={y} r={2} /><circle cx={x + 2.6} cy={y} r={2} /><circle cx={x} cy={y - 2.6} r={2} /><circle cx={x} cy={y + 2.6} r={2} />
            <circle cx={x} cy={y} r={1.4} style={{ fill: 'var(--hr-flower-c)' }} />
          </g>
        ))}
        {/* 가운데 모서리 + 걸레받이 */}
        <line x1={M} y1={0} x2={M} y2={cy} style={{ stroke: 'var(--hr-corner)' }} strokeWidth="1.2" />
        <polygon points={P([[0, side - 6], [M, cy - 6], [W, side - 6], [W, side], [M, cy], [0, side]])} style={{ fill: 'var(--hr-base)' }} />
        {/* 문 */}
        <polygon points={door} style={{ fill: 'var(--hr-door)', stroke: 'var(--hr-wood)' }} strokeWidth="2.5" strokeLinejoin="round" />
        <polygon points={pic(dx0 + 5, dx1 - 5, dTop * 0.55, dTop - 8)} style={{ fill: 'none', stroke: 'var(--hr-wood)' }} strokeWidth="1" opacity="0.6" />
        <polygon points={pic(dx0 + 5, dx1 - 5, 10, dTop * 0.5)} style={{ fill: 'none', stroke: 'var(--hr-wood)' }} strokeWidth="1" opacity="0.6" />
        <path d={(() => { const x = (dx0 + dx1) / 2, y = lw(x, dTop * 0.77); return `M${x},${y + 4} l-5,-5 a2.6,2.6 0 0 1 5,-2.2 a2.6,2.6 0 0 1 5,2.2 z`; })()} style={{ fill: 'var(--hr-heart)' }} />
        <circle cx={dx1 - 6} cy={lw(dx1 - 6, dTop * 0.45)} r={2} style={{ fill: 'var(--hr-wood)' }} />
        {/* 액자 두 개 */}
        <polygon points={pic(W * 0.35, W * 0.42, dTop * 0.62, dTop * 0.84)} style={{ fill: 'var(--hr-pic)', stroke: 'var(--hr-wood)' }} strokeWidth="2" />
        <polygon points={pic(W * 0.36, W * 0.43, dTop * 0.3, dTop * 0.52)} style={{ fill: 'var(--hr-pic2)', stroke: 'var(--hr-wood)' }} strokeWidth="2" />
        {/* 울타리 */}
        {pickets.map((x) => (
          <polygon key={x} points={P([[x, wy(x, 0) - 1], [x + 6, wy(x + 6, 0) - 1], [x + 6, wy(x + 6, 15)], [x + 3, wy(x + 3, 18)], [x, wy(x, 15)]])}
            style={{ fill: 'var(--hr-fence)', stroke: 'var(--hr-wood)' }} strokeWidth="0.8" />
        ))}
      </svg>

      {/* 창밖 풍경 = 산 배경(SkyArt 재사용), 창 모양(평행사변형)으로 자른다 */}
      <Box sx={{ position: 'absolute', ...winBox, clipPath: winClip, WebkitClipPath: winClip, overflow: 'hidden' }}>
        {bg === 'day' ? <Box sx={DAY_SKY}><Box className="hv-cloud" sx={{ position: 'absolute', left: '18%', top: '28%', width: '46%', height: 10, borderRadius: 6, opacity: 0.9 }} /></Box> : <SkyArt id={bg} />}
      </Box>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', left: 0, top: 0, display: 'block' }}>
        <polygon points={P(winPts)} style={{ fill: 'none', stroke: 'var(--hr-wood)' }} strokeWidth="5" strokeLinejoin="round" />
        <line x1={wmx} y1={rw(wmx, wl1)} x2={wmx} y2={rw(wmx, wl0)} style={{ stroke: 'var(--hr-wood)' }} strokeWidth="3.5" />
        <line x1={wx0} y1={rw(wx0, wml)} x2={wx1} y2={rw(wx1, wml)} style={{ stroke: 'var(--hr-wood)' }} strokeWidth="3" />
        <polygon points={P([[wx0 - 4, rw(wx0 - 4, wl0)], [wx1 + 4, rw(wx1 + 4, wl0)], [wx1 + 4, rw(wx1 + 4, wl0 - 5)], [wx0 - 4, rw(wx0 - 4, wl0 - 5)]])} style={{ fill: 'var(--hr-wood)' }} />
      </svg>

      {/* 깔개(산 바닥 재질) — 마름모. 바닥 재질 CSS(.hv-ground[data-floor])를 그대로 쓴다 */}
      {rg && (
        <Box className="hv-ground" data-floor={floor} sx={{ position: 'absolute', left: rg.cx - rg.a, top: rg.cy - rg.b, width: rg.a * 2, height: rg.b * 2, borderTop: 'none',
          clipPath: 'polygon(50% 0, 100% 50%, 50% 100%, 0 50%)', WebkitClipPath: 'polygon(50% 0, 100% 50%, 50% 100%, 0 50%)', opacity: 0.95 }} />
      )}
    </Box>
  );
}
