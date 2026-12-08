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
// 빛 기둥 속 먼지(2026-12-08): 천천히 떠다니며 반짝
const mote = keyframes`0%{transform:translate(0,0);opacity:0}20%{opacity:1}50%{transform:translate(6px,-9px);opacity:.55}80%{opacity:1}100%{transform:translate(-4px,-16px);opacity:0}`;
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
// 창 빛이 닿는 네 점(빛 기둥: 창 위 두 점 top0·top1, 바닥 f0·f1 / 바닥 웅덩이: f0·f1·p1·p0)
function beamShape(g, beam) {
  const q = windowQuad(g), d = q.drop * beam.len, dx = -d, dy = d * q.s;
  const f0 = [q.base0[0] + dx, q.base0[1] + dy], f1 = [q.base1[0] + dx, q.base1[1] + dy];
  const e = q.drop * 0.7, p0 = [f0[0] + e, f0[1] - e * q.s], p1 = [f1[0] + e, f1[1] - e * q.s];
  return { q, f0, f1, p0, p1 };
}
// 사각형 a-b-c-d를 가운데 쪽으로 k만큼 줄인 것(가장자리를 겹겹이 칠해 부드럽게)
const shrink = (pts, k) => { const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length; return pts.map((p) => [cx + (p[0] - cx) * k, cy + (p[1] - cy) * k]); };
const poly = (ctx, pts) => { ctx.beginPath(); ctx.moveTo(...pts[0]); for (const p of pts.slice(1)) ctx.lineTo(...p); ctx.closePath(); ctx.fill(); };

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
    // ③ 창 햇빛(달빛): 창에서 바닥으로 비스듬히 뻗는 빛 기둥 + 바닥에 떨어진 창 모양 빛.
    //    (2026-12-08 다듬기) 가장자리는 조금씩 줄인 모양을 겹겹이 칠해 번지게, 바닥 빛은 창살 십자 그림자로 네 칸.
    if (L.beam && g) {
      const { q, f0, f1, p0, p1 } = beamShape(g, L.beam);   // 오른쪽 벽 창 → 방 안쪽(왼쪽 아래)으로
      const shaftPts = [q.top0, q.top1, f1, f0];
      for (const [k, a] of [[1, 0.4], [0.86, 0.35], [0.7, 0.3]]) {
        const pts = shrink(shaftPts, k), shaft = ctx.createLinearGradient(pts[1][0], pts[1][1], pts[3][0], pts[3][1]);
        shaft.addColorStop(0, `rgba(${L.beam.c},${L.beam.a * 0.45 * a})`); shaft.addColorStop(1, `rgba(${L.beam.c},${L.beam.a * 0.2 * a})`);
        ctx.fillStyle = shaft; poly(ctx, pts);
      }
      // 바닥 웅덩이: 번진 테두리 한 겹 + 창살(가운데 십자) 틈을 두고 네 칸
      ctx.fillStyle = `rgba(${L.beam.c},${L.beam.a * 0.3})`; poly(ctx, shrink([f0, f1, p1, p0], 1.08));
      ctx.fillStyle = `rgba(${L.beam.c},${L.beam.a})`;
      const gap = 0.035, at = (u, v) => lerp(lerp(f0, f1, u), lerp(p0, p1, u), v);
      for (const [u0, u1] of [[0, 0.5 - gap], [0.5 + gap, 1]]) for (const [v0, v1] of [[0, 0.5 - gap], [0.5 + gap, 1]]) poly(ctx, [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)]);
    }
    // 방 구석은 조금 더 어둡게(벽 모서리·바닥 가장자리 그늘) — 시간대와 무관하게 아주 옅게
    const vg = ctx.createRadialGradient(W / 2, H * 0.58, Math.min(W, H) * 0.35, W / 2, H * 0.58, Math.max(W, H) * 0.78);
    vg.addColorStop(0, 'rgba(20,12,30,0)'); vg.addColorStop(1, `rgba(20,12,30,${L.dark ? 0.1 : 0.14})`);
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    // ④ 불빛 색(저녁·밤엔 진하게, 낮엔 아주 살짝)
    for (const l of lights) {
      const k = Math.max(0.08, L.glow) * 0.42;
      const gr = ctx.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r);
      gr.addColorStop(0, `rgba(${l.c},${k})`); gr.addColorStop(0.6, `rgba(${l.c},${k * 0.35})`); gr.addColorStop(1, `rgba(${l.c},0)`);
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(l.x, l.y, l.r, 0, Math.PI * 2); ctx.fill();
    }
  }, [W, H, g, tod, key]);   // eslint-disable-line react-hooks/exhaustive-deps
  // 빛 기둥 속 먼지 14개(자리는 장면 크기로 정해지는 의사난수 — 렌더마다 안 튐)
  const motes = (() => {
    if (!L.beam || !g || !W || !H || reduce) return [];
    const { q, f0, f1 } = beamShape(g, L.beam);
    let s = 7; const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    return Array.from({ length: 14 }, (_, i) => { const u = rnd(), v = 0.12 + rnd() * 0.76, p = lerp(lerp(q.top0, q.top1, u), lerp(f0, f1, u), v); return { x: p[0], y: p[1], r: 1 + rnd() * 1.4, d: 4 + rnd() * 4, dl: -rnd() * 8, i }; });
  })();
  if (!W || !H) return null;
  return (
    <Box aria-hidden="true" data-tod={tod} sx={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: z }}>
      <canvas ref={ref} width={Math.round(W)} height={Math.round(H)} style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, display: 'block' }} />
      {motes.map((m) => <Box key={`m${m.i}`} sx={{ position: 'absolute', left: m.x - m.r, top: m.y - m.r, width: m.r * 2, height: m.r * 2, borderRadius: '50%', bgcolor: `rgba(${L.beam.c},0.95)`, boxShadow: `0 0 3px rgba(${L.beam.c},0.9)`, animation: `${mote} ${m.d}s ease-in-out ${m.dl}s infinite` }} />)}
      {lights.filter((l) => l.flick).map((l, i) => {   // 일렁이는 불(모닥불·촛불): 작은 원 하나만 깜빡
        const r = l.r * 0.55;
        return <Box key={i} sx={{ position: 'absolute', left: l.x - r, top: l.y - r, width: r * 2, height: r * 2, borderRadius: '50%', background: `radial-gradient(circle, rgba(${l.c},${0.32 * Math.max(0.3, L.glow)}) 0%, rgba(${l.c},0) 70%)`, animation: reduce ? 'none' : `${flick} ${1.1 + i * 0.17}s ease-in-out infinite` }} />;
      })}
    </Box>
  );
}
