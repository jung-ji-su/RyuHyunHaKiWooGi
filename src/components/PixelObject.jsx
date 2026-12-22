import { useEffect, useState } from 'react';
import { Box } from '@mui/material';
import { keyframes } from '@mui/material/styles';
import { objSprite, OBJ_SIZE, OBJ_ANIM, OBJ_MUL, PIXEL_IMG } from '../lib/pixelSprites';

// 도트 물건·가구 한 개(2026-12-07). 크기는 도트 크기 × 2 × s(px로 직접, transform 없음). 좌우반전은 뒤집어 그린 그림을 쓴다(transform 없음).
// busy = 햄찌가 쓰는 중(소파·침대에서 자기, 벤치프레스 들기) → 움직이는 그림. 모닥불·오락기는 늘 조금 움직인다. 움직임 줄이기 설정이면 멈춤.
// 가구 반응(2026-12-08): 화분은 햄찌가 옆을 지나가면 잎이 살랑, 소파·침대·쿠션·욕조·요람은 햄찌가 올라가는 순간 폭 꺼졌다 올라온다(한 번)
const leafSway = keyframes`
  0%, 100% { transform: skewX(0deg); }
  25% { transform: skewX(-5deg); }
  70% { transform: skewX(4deg); }
`;
const squish = keyframes`
  0%, 100% { transform: scale(1, 1); }
  30% { transform: scale(1.06, 0.88); }
  62% { transform: scale(0.98, 1.04); }
`;
// 가만히 있을 때의 움직임·누가 쓸 때의 반응(2026-12-08, 1.0.231). 위치·크기는 그대로(그림 안쪽 상자의 장식 transform만).
const breathe = keyframes`
  0%, 100% { transform: skewX(0deg) scale(1, 1); }
  35% { transform: skewX(-1.6deg) scale(1, 1.015); }
  70% { transform: skewX(1.3deg) scale(1, 0.995); }
`;
const puff = keyframes`
  0%, 100% { transform: scale(1, 1); }
  50% { transform: scale(1.035, 0.965); }
`;
const rock = keyframes`
  0%, 62%, 100% { transform: rotate(0deg); }
  72% { transform: rotate(-7deg); }
  84% { transform: rotate(5deg); }
  93% { transform: rotate(-2deg); }
`;
const roll = keyframes`
  0% { transform: translateY(0) rotate(0deg) scale(1.1, 0.9); }
  25% { transform: translateY(-9px) rotate(90deg) scale(0.95, 1.05); }
  50% { transform: translateY(-12px) rotate(180deg); }
  75% { transform: translateY(-6px) rotate(270deg) scale(0.97, 1.03); }
  100% { transform: translateY(0) rotate(360deg) scale(1.1, 0.9); }
`;
const pendulum = keyframes`
  0%, 100% { transform: rotate(-2.5deg); }
  50% { transform: rotate(2.5deg); }
`;
const smack = keyframes`
  0%, 100% { transform: rotate(0deg); }
  35% { transform: rotate(-15deg); }
  65% { transform: rotate(9deg); }
  85% { transform: rotate(-3deg); }
`;
const jiggle = keyframes`
  0%, 100% { transform: translateY(0) rotate(0deg); }
  25% { transform: translateY(-1px) rotate(-1.2deg); }
  75% { transform: translateY(0) rotate(1.2deg); }
`;
const hum = keyframes`
  0%, 100% { transform: translateX(0); }
  50% { transform: translateX(0.6px); }
`;
// id → [가만히, 쓰는 중, 회전 기준]
const MOTION = {
  plant: [`${breathe} 3.6s ease-in-out infinite`, null, '50% 100%'],
  cushion: [`${puff} 2.8s ease-in-out infinite`, null, '50% 100%'],
  ball: [`${rock} 4.2s ease-in-out infinite`, `${roll} 0.62s linear infinite`, '50% 50%'],
  punch: [`${pendulum} 2.8s ease-in-out infinite`, `${smack} 0.32s ease-out infinite`, '50% 0%'],
  bookshelf: [null, `${jiggle} 0.5s ease-in-out infinite`, '50% 100%'],
  arcade: [null, `${jiggle} 0.3s ease-in-out infinite`, '50% 100%'],
  dumbbell: [null, `${jiggle} 0.4s ease-in-out infinite`, '50% 100%'],
  bowl: [null, `${jiggle} 0.45s ease-in-out infinite`, '50% 100%'],
  bottle: [null, `${jiggle} 0.45s ease-in-out infinite`, '50% 100%'],
  table: [null, `${jiggle} 0.45s ease-in-out infinite`, '50% 100%'],
  changer: [null, `${jiggle} 0.6s ease-in-out infinite`, '50% 100%'],
  fishbowl: [null, `${jiggle} 1.1s ease-in-out infinite`, '50% 100%'],
  bubbles: [`${hum} 0.18s linear infinite`, null, '50% 100%'],
};
// 비눗방울(기계 구멍에서 떠올라 흔들리며 사라짐) · 미러볼 불빛(공에서 사방으로 흩어짐) — 입자마다 고정된 경로
const BUB = [[-14, -70, 9, 0], [10, -92, 12, 0.5], [-4, -110, 7, 1.1], [18, -66, 10, 1.6], [-20, -98, 8, 2.2], [6, -80, 11, 2.7], [-10, -60, 7, 3.2]].map(([x, y, d, delay]) => [x * 0.6, y * 0.6, d, delay]).map(([dx, dy, d, delay]) => ({ d: Math.round(d * 1.4), delay, kf: keyframes`
  0% { transform: translate(0, 0) scale(0.3); opacity: 0; }
  12% { opacity: 1; }
  50% { transform: translate(${dx * 0.6}px, ${dy * 0.5}px) scale(1); }
  75% { transform: translate(${dx * 1.1}px, ${dy * 0.78}px) scale(1.05); opacity: 0.9; }
  100% { transform: translate(${dx}px, ${dy}px) scale(1.15); opacity: 0; }
` }));
const SPARK_C = ['#ff7ad0', '#7fe3ff', '#ffe066', '#a6f07a', '#c69bff', '#ff9f5a', '#7fe3ff', '#ff7ad0'];
const SPARK = SPARK_C.map((c, i) => { const a = (i / SPARK_C.length) * Math.PI * 2 + 0.3, r = 28 + (i % 3) * 9; return { c, delay: (i * 0.23) % 1.6, kf: keyframes`
  0% { transform: translate(0, 0) scale(0.4); opacity: 0; }
  20% { opacity: 1; }
  100% { transform: translate(${Math.round(Math.cos(a) * r)}px, ${Math.round(Math.sin(a) * r * 0.75 + 6)}px) scale(1); opacity: 0; }
` }; });
const REFLECT = 'below 0px linear-gradient(transparent 58%, rgba(255,255,255,0.2))';
const reduceMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
// 물건 그림(2026-12-17) — 프레임 시계를 여기 두고 이 그림만 다시 그린다(예전엔 프레임마다 물건 칸 전체(비눗방울·불빛 장식 포함)를 다시 그렸다)
function ObjImg({ id, opts, a, animate, sx }) {
  const [f, setF] = useState(0);
  useEffect(() => {
    if (!animate || reduceMotion()) return undefined;
    const t = setInterval(() => setF((n) => (n + 1) % a.frames), a.ms);
    return () => clearInterval(t);
  }, [animate, a]);
  const src = objSprite(id, { ...opts, frame: animate ? f : 0 });
  return src ? <Box component="img" src={src} alt="" draggable={false} sx={sx} /> : null;
}
export default function PixelObj({ fur = null, family = null, id, s = 1, flip = false, dir = null, busy = false, lit = 0, who = '햄찌', outfit = null, mobile = false, react = null, shine = false, using = false, paused = false }) {
  const a = OBJ_ANIM[id], animate = !!a && (!a.busyOnly || busy) && !paused;
  const m = 2 * (OBJ_MUL[id] ?? 1), [w0, h0] = OBJ_SIZE[id] ?? [10, 10], w = w0 * m * s, h = h0 * m * s;
  const opts = { flip, dir, busy, who, outfit, mobile, fur, family };   // outfit: 옷 입은 메인 햄찌가 쓰는 중이면 가구 속 햄찌도 따라 입는다
  const src = objSprite(id, opts);   // 그림이 있는지만(첫 프레임, 캐시됨)
  const still = reduceMotion();
  const anim = still || !react ? undefined : react === 'sway' ? `${leafSway} 0.9s ease-in-out 2` : `${squish} 0.5s ease-out 1`;
  const mo = MOTION[id], move = still || !mo ? undefined : (using && mo[1]) || mo[0] || undefined;
  const fx = still ? null : id === 'bubbles' ? 'bub' : id === 'discoball' ? 'spark' : null;
  return (
    <Box aria-hidden="true" sx={{ position: 'relative', width: w, height: h, transformOrigin: '50% 100%', animation: anim }}>
      {fx === 'spark' && SPARK.map((p, i) => <Box key={i} sx={{ position: 'absolute', left: w / 2 - 4 * s, top: h * 0.21 - 4 * s, width: 8 * s, height: 8 * s, borderRadius: '2px', bgcolor: p.c, boxShadow: `0 0 ${6 * s}px ${p.c}`, pointerEvents: 'none', opacity: 0, animation: `${p.kf} 1.6s ease-out ${p.delay}s infinite` }} />)}
      {id === 'lamp' && <Box sx={{ position: 'absolute', left: -22 * s, top: -18 * s, width: 72 * s, height: 72 * s, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,226,120,0.8) 0%, rgba(255,226,120,0.25) 45%, transparent 70%)', opacity: lit }} />}
      {src && (move
        ? <Box sx={{ position: 'relative', width: w, height: h, transformOrigin: mo[2], animation: move }}><ObjImg id={id} opts={opts} a={a} animate={animate} sx={{ ...PIXEL_IMG, display: 'block', width: w, height: h, WebkitBoxReflect: shine ? REFLECT : undefined }} /></Box>
        : <ObjImg id={id} opts={opts} a={a} animate={animate} sx={{ ...PIXEL_IMG, position: 'relative', width: w, height: h, WebkitBoxReflect: shine ? REFLECT : undefined }} />)}
      {fx === 'bub' && BUB.slice(0, using ? 7 : 5).map((b, i) => <Box key={i} sx={{ position: 'absolute', left: w * 0.43 - (b.d * s) / 2, top: h * 0.6 - (b.d * s) / 2, width: b.d * s, height: b.d * s, borderRadius: '50%', border: `${Math.max(1, 1.5 * s)}px solid rgba(110,170,235,0.85)`, boxShadow: `inset 0 0 0 ${Math.max(1, s)}px rgba(255,255,255,0.9)`, background: 'radial-gradient(circle at 32% 30%, #fff 0 16%, rgba(255,170,230,0.45) 32%, rgba(140,215,255,0.42) 64%, rgba(200,170,255,0.3) 100%)', boxSizing: 'border-box', pointerEvents: 'none', opacity: 0, animation: `${b.kf} ${using ? 2.4 : 3.6}s ease-out ${using ? b.delay * 0.6 : b.delay}s infinite` }} />)}
    </Box>
  );
}
