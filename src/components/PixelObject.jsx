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
const REFLECT = 'below 0px linear-gradient(transparent 58%, rgba(255,255,255,0.2))';
const reduceMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
export default function PixelObj({ id, s = 1, flip = false, busy = false, lit = 0, who = '햄찌', outfit = null, mobile = false, react = null, shine = false }) {
  const a = OBJ_ANIM[id], animate = !!a && (!a.busyOnly || busy);
  const [f, setF] = useState(0);
  useEffect(() => {
    if (!animate || reduceMotion()) return undefined;
    const t = setInterval(() => setF((n) => (n + 1) % a.frames), a.ms);
    return () => clearInterval(t);
  }, [animate, a]);
  const m = 2 * (OBJ_MUL[id] ?? 1), [w0, h0] = OBJ_SIZE[id] ?? [10, 10], w = w0 * m * s, h = h0 * m * s;
  const src = objSprite(id, { flip, frame: animate ? f : 0, busy, who, outfit, mobile });   // outfit: 옷 입은 메인 햄찌가 쓰는 중이면 가구 속 햄찌도 따라 입는다
  const still = reduceMotion();
  const anim = still || !react ? undefined : react === 'sway' ? `${leafSway} 0.9s ease-in-out 2` : `${squish} 0.5s ease-out 1`;
  return (
    <Box aria-hidden="true" sx={{ position: 'relative', width: w, height: h, transformOrigin: '50% 100%', animation: anim }}>
      {id === 'lamp' && <Box sx={{ position: 'absolute', left: -22 * s, top: -18 * s, width: 72 * s, height: 72 * s, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,226,120,0.8) 0%, rgba(255,226,120,0.25) 45%, transparent 70%)', opacity: lit }} />}
      {src && <Box component="img" src={src} alt="" draggable={false} sx={{ ...PIXEL_IMG, position: 'relative', width: w, height: h, WebkitBoxReflect: shine ? REFLECT : undefined }} />}
    </Box>
  );
}
