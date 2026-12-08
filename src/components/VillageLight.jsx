import { useEffect, useRef } from 'react';
import { Box } from '@mui/material';
import { keyframes } from '@mui/material/styles';
import { lightingOf } from '../lib/daylight';
import { windowQuad } from '../lib/roomArt';

// 미니룸 채광(2026-12-08) — 캔버스 한 장(장면 크기, 기기 해상도 1배: 부드러운 그라데이션이라 충분)에
//  ① 시간대 어둠(밤·저녁) → 불빛 자리는 둥글게 뚫음(destination-out) ② 방 전체 색조 ③ 창으로 들어와 바닥에 떨어지는 빛 ④ 불빛 둘레 따뜻한 색
// 을 그린다. tod·불빛 목록·장면 크기가 바뀔 때만 다시 그린다(프레임 루프 없음). 모닥불·촛불의 일렁임은 위에 얹는 작은 div의 opacity 애니메이션만.
// pointer-events 없음. 움직임 줄이기 설정이면 일렁임도 멈춘다.
const flick = keyframes`0%,100%{opacity:.75}30%{opacity:1}55%{opacity:.6}80%{opacity:.95}`;

export default function LightLayer({ W, H, g, tod, lights = [], reduce = false, z = 2500 }) {
  const ref = useRef(null);
  const L = lightingOf(tod);
  const key = lights.map((l) => `${Math.round(l.x)},${Math.round(l.y)},${Math.round(l.r)},${l.c}`).join('|');
  useEffect(() => {
    const cv = ref.current, ctx = cv?.getContext('2d'); if (!ctx || !W || !H) return;
    ctx.clearRect(0, 0, W, H);
    // ① 어둠 + 불빛 구멍
    if (L.dark) {
      ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = L.dark; ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'destination-out';
      for (const l of lights) {
        const gr = ctx.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r);
        gr.addColorStop(0, `rgba(0,0,0,${0.95 * L.glow})`); gr.addColorStop(0.5, `rgba(0,0,0,${0.6 * L.glow})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(l.x, l.y, l.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
    }
    // ② 색조
    if (L.tint) { ctx.fillStyle = L.tint; ctx.fillRect(0, 0, W, H); }
    // ③ 창 햇빛(달빛): 창에서 바닥으로 비스듬히 뻗는 빛 기둥 + 바닥에 떨어진 창 모양 빛
    if (L.beam && g) {
      const q = windowQuad(g), d = q.drop * L.beam.len, dx = -d, dy = d * q.s;   // 오른쪽 벽 창 → 방 안쪽(왼쪽 아래)으로
      const f0 = [q.base0[0] + dx, q.base0[1] + dy], f1 = [q.base1[0] + dx, q.base1[1] + dy];
      const shaft = ctx.createLinearGradient(q.top1[0], q.top1[1], f0[0], f0[1]);
      shaft.addColorStop(0, `rgba(${L.beam.c},${L.beam.a * 0.45})`); shaft.addColorStop(1, `rgba(${L.beam.c},${L.beam.a * 0.2})`);
      ctx.fillStyle = shaft; ctx.beginPath();
      ctx.moveTo(...q.top0); ctx.lineTo(...q.top1); ctx.lineTo(...f1); ctx.lineTo(...f0); ctx.closePath(); ctx.fill();
      // 바닥의 빛 웅덩이: 창 모양을 바닥에 눕힌 평행사변형(창 밑에서 방 안쪽으로)
      const e = q.drop * 0.7, p0 = [f0[0] + e, f0[1] - e * q.s], p1 = [f1[0] + e, f1[1] - e * q.s];
      ctx.fillStyle = `rgba(${L.beam.c},${L.beam.a})`; ctx.beginPath();
      ctx.moveTo(...f0); ctx.lineTo(...f1); ctx.lineTo(...p1); ctx.lineTo(...p0); ctx.closePath(); ctx.fill();
    }
    // ④ 불빛 색(저녁·밤엔 진하게, 낮엔 아주 살짝)
    for (const l of lights) {
      const k = Math.max(0.08, L.glow) * 0.42;
      const gr = ctx.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r);
      gr.addColorStop(0, `rgba(${l.c},${k})`); gr.addColorStop(0.6, `rgba(${l.c},${k * 0.35})`); gr.addColorStop(1, `rgba(${l.c},0)`);
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(l.x, l.y, l.r, 0, Math.PI * 2); ctx.fill();
    }
  }, [W, H, g, tod, key]);   // eslint-disable-line react-hooks/exhaustive-deps
  if (!W || !H) return null;
  return (
    <Box aria-hidden="true" data-tod={tod} sx={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: z }}>
      <canvas ref={ref} width={Math.round(W)} height={Math.round(H)} style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, display: 'block' }} />
      {lights.filter((l) => l.flick).map((l, i) => {   // 일렁이는 불(모닥불·촛불): 작은 원 하나만 깜빡
        const r = l.r * 0.55;
        return <Box key={i} sx={{ position: 'absolute', left: l.x - r, top: l.y - r, width: r * 2, height: r * 2, borderRadius: '50%', background: `radial-gradient(circle, rgba(${l.c},${0.32 * Math.max(0.3, L.glow)}) 0%, rgba(${l.c},0) 70%)`, animation: reduce ? 'none' : `${flick} ${1.1 + i * 0.17}s ease-in-out infinite` }} />;
      })}
    </Box>
  );
}
