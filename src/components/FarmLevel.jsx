// 장소별 농장 레벨(1.0.262) — 장면 가운데 위 레벨 뱃지(경험치 막대)와 레벨업 축하(별 터짐 + 새로 열린 씨앗·동물이 하나씩 톡톡).
// 규칙은 lib/farm.js(XP_STEPS·lvOf·xpBar). 장면 Box(position: relative) 안에 둔다.
import { useEffect, useRef, useState } from 'react';
import { Box } from '@mui/material';
import { lvOf, xpBar } from '../lib/farm';

const jua = "'Jua',sans-serif";
const PIX = { display: 'block', imageRendering: 'pixelated', userSelect: 'none', pointerEvents: 'none' };
const KF = {
  '@keyframes flPop': { '0%': { transform: 'scale(.2) rotate(-12deg)', opacity: 0 }, '55%': { transform: 'scale(1.25) rotate(4deg)', opacity: 1 }, '75%': { transform: 'scale(.92) rotate(-2deg)' }, '100%': { transform: 'scale(1) rotate(0)' } },
  '@keyframes flStar': { '0%': { transform: 'translate(0,0) scale(.4)', opacity: 1 }, '100%': { transform: 'translate(var(--dx),var(--dy)) scale(1.1) rotate(160deg)', opacity: 0 } },
  '@keyframes flItem': { '0%': { transform: 'translateY(26px) scale(.3)', opacity: 0 }, '60%': { transform: 'translateY(-8px) scale(1.15)', opacity: 1 }, '100%': { transform: 'translateY(0) scale(1)', opacity: 1 } },
  '@keyframes flBounce': { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-4px)' } },
  '@keyframes flShine': { '0%': { transform: 'scale(.6) rotate(0)', opacity: 0 }, '30%': { opacity: 0.85 }, '100%': { transform: 'scale(1.5) rotate(90deg)', opacity: 0 } },
};

export function LevelChip({ xp, at = null }) {
  const { lv, cur, need } = xpBar(xp);
  return (
    <Box data-farm-lv={lv} sx={{ position: 'absolute', left: '50%', top: 8, translate: '-50% 0', zIndex: 3050, ...at, display: 'flex', alignItems: 'center', gap: '5px', px: '7px', py: '3px', borderRadius: '10px', bgcolor: 'rgba(255,250,235,.92)', border: '2px solid #3a2618', pointerEvents: 'none' }}>
      <Box sx={{ fontFamily: jua, fontSize: '0.8rem', color: '#3a2618', lineHeight: 1 }}>Lv{lv}</Box>
      <Box sx={{ width: 42, height: 7, borderRadius: '4px', bgcolor: '#e6d6b8', overflow: 'hidden', border: '1px solid #9c6a3c' }}>
        <Box sx={{ width: `${Math.round((cur / need) * 100)}%`, height: '100%', bgcolor: '#f2b632', transition: 'width .8s ease-out' }} />
      </Box>
    </Box>
  );
}

// 레벨이 오르면(처음 그릴 때는 말고) delay 뒤에 축하. items(lv) = 그 레벨에 열린 것들의 [{ id, src, w, h }]
export function LevelUp({ xp, items, delay = 700, reduce = false }) {
  const lv = lvOf(xp), prev = useRef(lv), [show, setShow] = useState(null);
  useEffect(() => {
    if (lv <= prev.current) { prev.current = lv; return undefined; }
    prev.current = lv;
    const a = setTimeout(() => setShow(lv), delay), b = setTimeout(() => setShow(null), delay + 3400);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [lv, delay]);
  if (!show) return null;
  const got = items(show);
  return (
    <Box data-farm-lvup={show} onClick={() => setShow(null)} sx={{ ...KF, position: 'absolute', inset: 0, zIndex: 3100, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '10px', bgcolor: 'rgba(40,28,20,.35)', cursor: 'pointer' }}>
      <Box sx={{ position: 'relative' }}>
        {!reduce && <Box sx={{ position: 'absolute', left: '50%', top: '50%', width: 150, height: 150, ml: '-75px', mt: '-75px', borderRadius: '50%', background: 'repeating-conic-gradient(rgba(255,226,122,.7) 0 12deg, transparent 12deg 30deg)', animation: 'flShine 1.4s ease-out 2' }} />}
        {!reduce && Array.from({ length: 10 }, (_, k) => { const t = (k / 10) * Math.PI * 2; return <Box key={k} sx={{ position: 'absolute', left: '50%', top: '50%', fontSize: k % 2 ? '14px' : '18px', '--dx': `${Math.round(Math.cos(t) * 90)}px`, '--dy': `${Math.round(Math.sin(t) * 70)}px`, animation: `flStar .9s ease-out ${0.1 + (k % 3) * 0.05}s both` }}>{k % 3 ? '✦' : '⭐'}</Box>; })}
        <Box sx={{ position: 'relative', px: '18px', py: '6px', borderRadius: '16px', bgcolor: '#ffe27a', border: '3px solid #3a2618', fontFamily: jua, fontSize: '1.7rem', color: '#3a2618', animation: reduce ? 'none' : 'flPop .6s ease-out both' }}>Lv{show}!</Box>
      </Box>
      {got.length > 0 && (
        <Box sx={{ display: 'flex', gap: '10px', p: '8px 12px', borderRadius: '14px', bgcolor: 'rgba(255,250,235,.95)', border: '2px solid #3a2618' }}>
          {got.map((it, k) => (
            <Box key={it.id} sx={{ animation: reduce ? 'none' : `flItem .5s ease-out ${0.5 + k * 0.25}s both` }}>
              <Box sx={{ animation: reduce ? 'none' : `flBounce .8s ease-in-out ${1.2 + k * 0.25}s infinite` }}>
                <Box component="img" src={it.src} alt="" sx={{ ...PIX, width: it.w, height: it.h }} />
              </Box>
            </Box>
          ))}
        </Box>
      )}
    </Box>
  );
}

// 가게 카드의 잠긴 가격 자리(잠긴 그림은 lib/farmSprites.js의 LOCKED_IMG)
export const LockTag = ({ lv }) => <Box component="span" sx={{ fontFamily: jua, fontSize: '0.74rem', color: 'var(--cy-muted)' }}>🔒 Lv{lv}</Box>;
