import { Box } from '@mui/material';
import { keyframes } from '@mui/material/styles';
import { alpha, B } from '../lib/constants';
import { TREES } from './villageDecorData';

// 마을 꾸미기 그림 — 전부 CSS(이모지 없음). 각 그림은 "자연 크기(px, 폭 402 화면 기준)"로 그리고,
// 마을에서는 transform: scale(unit)으로 맞추고 상점 미리보기에서는 바깥 상자에서 줄여 쓴다.

const twinkle = keyframes`0%, 100% { opacity: 0.25; } 50% { opacity: 1; }`;

const WOOD = '#C99A5B', WOOD_DK = '#9A6B35';

export function BowlArt() {
  return (
    <Box aria-hidden="true" sx={{ position: 'relative', width: 46, height: 26 }}>
      <Box sx={{ position: 'absolute', left: 8, right: 8, top: 0, height: 12, borderRadius: '50% 50% 0 0', backgroundImage: 'radial-gradient(circle at 25% 70%, #B07A3C 0 3px, transparent 3.5px), radial-gradient(circle at 55% 40%, #C48B48 0 3px, transparent 3.5px), radial-gradient(circle at 80% 70%, #A06A2E 0 3px, transparent 3.5px)' }} />
      <Box sx={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 17, bgcolor: '#D9695A', borderRadius: '2px 2px 22px 22px / 2px 2px 17px 17px', boxShadow: 'inset 0 -4px 0 rgba(0,0,0,0.14)' }} />
      <Box sx={{ position: 'absolute', left: 0, right: 0, bottom: 14, height: 5, bgcolor: '#EC8E80', borderRadius: '50%' }} />
    </Box>
  );
}

export function BottleArt() {
  return (
    <Box aria-hidden="true" sx={{ position: 'relative', width: 28, height: 56 }}>
      <Box sx={{ position: 'absolute', left: 8, top: 0, width: 12, height: 6, borderRadius: '3px 3px 0 0', bgcolor: '#8E9AAF' }} />
      <Box sx={{ position: 'absolute', left: 3, top: 5, width: 22, height: 38, borderRadius: '6px 6px 9px 9px', bgcolor: 'rgba(140,200,240,0.45)', border: '2px solid #6FA6CF', boxSizing: 'border-box', overflow: 'hidden' }}>
        <Box sx={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '62%', bgcolor: 'rgba(80,160,225,0.65)' }} />
        <Box sx={{ position: 'absolute', left: 3, top: 3, width: 3, height: 14, borderRadius: 2, bgcolor: 'rgba(255,255,255,0.7)' }} />
      </Box>
      <Box sx={{ position: 'absolute', left: 12, top: 42, width: 4, height: 11, bgcolor: '#8E9AAF', borderRadius: '0 0 2px 2px' }} />
      <Box sx={{ position: 'absolute', left: 11, top: 52, width: 6, height: 4, borderRadius: '50%', bgcolor: '#6B7488' }} />
    </Box>
  );
}

export function PlantArt() {
  return (
    <Box aria-hidden="true" sx={{ position: 'relative', width: 36, height: 46 }}>
      <Box sx={{ position: 'absolute', left: 4, top: 4, width: 14, height: 26, bgcolor: '#5FAE5A', borderRadius: '0 100% 0 100%', transform: 'rotate(-28deg)', transformOrigin: '100% 100%' }} />
      <Box sx={{ position: 'absolute', left: 18, top: 0, width: 14, height: 28, bgcolor: '#4C9A4C', borderRadius: '100% 0 100% 0', transform: 'rotate(14deg)', transformOrigin: '0 100%' }} />
      <Box sx={{ position: 'absolute', left: 12, top: 8, width: 12, height: 24, bgcolor: '#6CBF63', borderRadius: '50% 50% 0 0 / 80% 80% 0 0' }} />
      <Box sx={{ position: 'absolute', left: 6, right: 6, bottom: 0, height: 18, bgcolor: '#C56F4A', clipPath: 'polygon(0 0, 100% 0, 84% 100%, 16% 100%)', boxShadow: 'inset 0 -4px 0 rgba(0,0,0,0.14)' }} />
      <Box sx={{ position: 'absolute', left: 3, right: 3, bottom: 14, height: 6, bgcolor: '#D98660', borderRadius: 2 }} />
    </Box>
  );
}

// 음성 선물상자 — 리본 두른 상자(CSS). 마을에서 탭하면 열린다.
export function GiftBoxArt() {
  return (
    <Box aria-hidden="true" sx={{ position: 'relative', width: 34, height: 32 }}>
      <Box sx={{ position: 'absolute', left: 2, bottom: 0, width: 30, height: 20, borderRadius: '3px 3px 5px 5px', bgcolor: '#E86A8A', boxShadow: 'inset 0 -4px 0 rgba(0,0,0,0.14), 0 1px 2px rgba(0,0,0,0.25)' }} />
      <Box sx={{ position: 'absolute', left: 0, bottom: 17, width: 34, height: 9, borderRadius: '4px', bgcolor: '#F28BA6', boxShadow: 'inset 0 -2px 0 rgba(0,0,0,0.12)' }} />
      <Box sx={{ position: 'absolute', left: 14, bottom: 0, width: 6, height: 26, bgcolor: '#FFE08A' }} />
      <Box sx={{ position: 'absolute', left: 6, bottom: 24, width: 10, height: 8, borderRadius: '50% 50% 50% 0', border: '3px solid #FFE08A', boxSizing: 'border-box', transform: 'rotate(-20deg)' }} />
      <Box sx={{ position: 'absolute', left: 18, bottom: 24, width: 10, height: 8, borderRadius: '50% 50% 0 50%', border: '3px solid #FFE08A', boxSizing: 'border-box', transform: 'rotate(20deg)' }} />
    </Box>
  );
}

export function BallArt() {
  return (
    <Box aria-hidden="true" sx={{ position: 'relative', width: 30, height: 30 }}>
      <Box sx={{ position: 'absolute', inset: 0, borderRadius: '50%', background: 'conic-gradient(from 20deg, #E5594F 0 25%, #F6C445 0 50%, #4C9BE0 0 75%, #6CBF63 0 100%)', boxShadow: 'inset -4px -5px 0 rgba(0,0,0,0.16)' }} />
      <Box sx={{ position: 'absolute', left: 7, top: 5, width: 8, height: 5, borderRadius: '50%', bgcolor: 'rgba(255,255,255,0.55)', transform: 'rotate(-30deg)' }} />
    </Box>
  );
}

// 울타리는 폭이 화면 폭(100%)이다 — 뒤쪽 지평선 위에 깐다
export function FenceArt() {
  return (
    <Box aria-hidden="true" sx={{ position: 'relative', width: '100%', height: 30 }}>
      <Box sx={{ position: 'absolute', inset: 0,
        background: `radial-gradient(circle at 5.5px 6px, ${WOOD} 5.5px, transparent 6px) 0 0 / 17px 12px repeat-x, repeating-linear-gradient(90deg, ${WOOD} 0 11px, transparent 11px 17px) 0 6px / 100% 24px no-repeat` }} />
      <Box sx={{ position: 'absolute', left: 0, right: 0, top: 10, height: 4, bgcolor: WOOD_DK }} />
      <Box sx={{ position: 'absolute', left: 0, right: 0, top: 21, height: 4, bgcolor: WOOD_DK }} />
    </Box>
  );
}

export function LampArt({ lit = 0.4 }) {
  return (
    <Box aria-hidden="true" sx={{ position: 'relative', width: 28, height: 84 }}>
      <Box sx={{ position: 'absolute', left: -22, top: -18, width: 72, height: 72, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,226,120,0.8) 0%, rgba(255,226,120,0.25) 45%, transparent 70%)', opacity: lit }} />
      <Box sx={{ position: 'absolute', left: 12, top: 18, width: 4, height: 62, bgcolor: '#59606E', borderRadius: 2 }} />
      <Box sx={{ position: 'absolute', left: 5, bottom: 0, width: 18, height: 5, bgcolor: '#454B57', borderRadius: '3px 3px 0 0' }} />
      <Box sx={{ position: 'absolute', left: 4, top: 4, width: 20, height: 18, bgcolor: '#FFE27A', borderRadius: '4px 4px 8px 8px', border: '2.5px solid #59606E', boxSizing: 'border-box', boxShadow: `0 0 ${4 + lit * 10}px rgba(255,214,90,${0.3 + lit * 0.5})` }} />
      <Box sx={{ position: 'absolute', left: 2, top: 0, width: 24, height: 6, bgcolor: '#59606E', clipPath: 'polygon(15% 100%, 50% 0, 85% 100%)' }} />
    </Box>
  );
}

export function TunnelArt() {
  return (
    <Box aria-hidden="true" sx={{ position: 'relative', width: 112, height: 54 }}>
      <Box sx={{ position: 'absolute', left: 6, right: 0, bottom: 0, height: 54, borderRadius: '56px 56px 6px 6px / 54px 54px 6px 6px', bgcolor: '#F2A65A',
        backgroundImage: 'repeating-linear-gradient(90deg, rgba(0,0,0,0.11) 0 3px, transparent 3px 17px)', boxShadow: 'inset 0 -6px 0 rgba(0,0,0,0.12), inset 0 8px 0 rgba(255,255,255,0.16)' }} />
      <Box sx={{ position: 'absolute', left: 0, bottom: 0, width: 30, height: 46, borderRadius: '50%', bgcolor: '#5A3A22', boxShadow: 'inset 3px 0 0 rgba(255,255,255,0.1), 0 0 0 4px #E08E3C' }} />
    </Box>
  );
}

export function SeesawArt() {
  return (
    <Box aria-hidden="true" sx={{ position: 'relative', width: 104, height: 46 }}>
      <Box sx={{ position: 'absolute', left: 40, bottom: 0, width: 24, height: 24, bgcolor: '#8E9AAF', clipPath: 'polygon(50% 0, 100% 100%, 0 100%)' }} />
      <Box sx={{ position: 'absolute', left: 2, right: 2, bottom: 20, height: 7, bgcolor: '#D9695A', borderRadius: 4, transform: 'rotate(-9deg)', transformOrigin: '50% 50%' }} />
      <Box sx={{ position: 'absolute', left: 0, bottom: 28, width: 14, height: 6, bgcolor: '#6B7488', borderRadius: 3, transform: 'rotate(-9deg)' }} />
      <Box sx={{ position: 'absolute', right: 0, bottom: 8, width: 14, height: 6, bgcolor: '#6B7488', borderRadius: 3, transform: 'rotate(-9deg)' }} />
    </Box>
  );
}

// ── 배경(하늘) ────────────────────────────────────────────────────────
// 밤·노을은 장면 전체에 옅게 색을 덮는다(TINT) — 햄찌·바닥도 그 시간대 빛을 받는 느낌.
const STARS = '#fff';
function Stars({ n, seed = 7, twinkling = false, size = 2 }) {
  let s = seed;
  const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  return Array.from({ length: n }, (_, i) => (
    <Box key={i} sx={{ position: 'absolute', left: `${Math.round(r() * 96 + 2)}%`, top: `${Math.round(r() * 80 + 4)}%`, width: size + (i % 3 === 0 ? 1 : 0), height: size + (i % 3 === 0 ? 1 : 0), borderRadius: '50%', bgcolor: STARS,
      opacity: 0.85, '@media (prefers-reduced-motion: no-preference)': twinkling ? { animation: `${twinkle} ${2 + (i % 4) * 0.7}s ease-in-out ${(i % 5) * 0.4}s infinite` } : undefined }} />
  ));
}
function Moon({ bg }) {
  return (
    <Box sx={{ position: 'absolute', right: '12%', top: '14%', width: 24, height: 24, borderRadius: '50%', bgcolor: '#F7F1D2', boxShadow: '0 0 12px 3px rgba(247,241,210,0.35)', overflow: 'hidden',
      '&::after': { content: '""', position: 'absolute', left: 8, top: -3, width: 22, height: 22, borderRadius: '50%', bgcolor: bg } }} />
  );
}
// 하늘 한 장 — 상점 미리보기(작은 상자)와 마을(지평선 위 띠)이 같이 쓴다. 부모 상자를 가득 채운다.
export function SkyArt({ id = 'day' }) {
  const fill = { position: 'absolute', inset: 0, overflow: 'hidden' };
  if (id === 'bg_sunset') {
    return (
      <Box aria-hidden="true" sx={{ ...fill, background: 'linear-gradient(180deg, #F59A78 0%, #FFC18A 58%, #FBD9A6 100%)' }}>
        <Box sx={{ position: 'absolute', right: '16%', bottom: -10, width: 38, height: 38, borderRadius: '50%', background: 'radial-gradient(circle, #FFF1B8 0 55%, #FFC768 100%)', boxShadow: '0 0 18px 6px rgba(255,200,120,0.45)' }} />
        <Box className="hv-cloud" sx={{ position: 'absolute', left: '8%', top: '30%', width: 56, height: 14, borderRadius: 8, opacity: 0.55, bgcolor: '#FFE1D0' }} />
      </Box>
    );
  }
  if (id === 'bg_night' || id === 'bg_stars') {
    const stars = id === 'bg_stars';
    const base = stars ? 'linear-gradient(180deg, #0A0F32 0%, #1E2A5E 100%)' : 'linear-gradient(180deg, #151C42 0%, #2D3868 100%)';
    return (
      <Box aria-hidden="true" sx={{ ...fill, background: base }}>
        <Stars n={stars ? 26 : 12} seed={stars ? 11 : 5} twinkling={stars} />
        <Moon bg={stars ? '#101A48' : '#1F2852'} />
      </Box>
    );
  }
  if (id === 'bg_forest') {
    return (
      <Box aria-hidden="true" sx={{ ...fill, background: 'linear-gradient(180deg, #BFE3B4 0%, #E8F4D6 100%)' }}>
        {TREES.map(([l, w, h, c], i) => (
          <Box key={i} sx={{ position: 'absolute', left: `${l}%`, bottom: 0, width: w, height: `${Math.round(h * 100)}%`, minHeight: 10, bgcolor: c, clipPath: 'polygon(50% 0, 100% 62%, 78% 62%, 94% 100%, 6% 100%, 22% 62%, 0 62%)' }} />
        ))}
      </Box>
    );
  }
  return <Box aria-hidden="true" sx={{ ...fill, background: `linear-gradient(180deg, ${alpha(B.lavender, 'aa')} 0%, ${alpha(B.lavender, '44')} 100%)` }} />;
}

// 바닥 미리보기 — 마을 땅과 같은 CSS 클래스(.hv-ground)를 쓰므로 그림이 똑같다
export function FloorSwatch({ id = 'sawdust' }) {
  return <Box aria-hidden="true" className="hv-ground" data-floor={id} sx={{ position: 'absolute', inset: 0, borderTop: 'none !important' }} />;
}
