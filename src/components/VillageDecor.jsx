import { Box } from '@mui/material';
import { keyframes } from '@mui/material/styles';
import { alpha, B } from '../lib/constants';
import { TREES } from './villageDecorData';

// 마을 꾸미기 그림 — 전부 CSS(이모지 없음). 각 그림은 "자연 크기(px, 폭 402 화면 기준)"로 그리고,
// 배율 s를 받아 모든 치수를 px로 곱해 최종 크기로 그린다(마을: s=unit, 상점: 칸에 맞춘 s). transform: scale로 키우지 않는다 — iPhone에서 탭 뒤 scale이 빠진 전례(집, 2026-12-03).

const twinkle = keyframes`0%, 100% { opacity: 0.25; } 50% { opacity: 1; }`;

const WOOD = '#C99A5B', WOOD_DK = '#9A6B35';

export function BowlArt({ s = 1 }) {
  return (
    <Box aria-hidden="true" sx={{ position: 'relative', width: 46 * s, height: 26 * s }}>
      <Box sx={{ position: 'absolute', left: 8 * s, right: 8 * s, top: 0, height: 12 * s, borderRadius: '50% 50% 0 0', backgroundImage: `radial-gradient(circle at 25% 70%, #B07A3C 0 ${3 * s}px, transparent ${3.5 * s}px), radial-gradient(circle at 55% 40%, #C48B48 0 ${3 * s}px, transparent ${3.5 * s}px), radial-gradient(circle at 80% 70%, #A06A2E 0 ${3 * s}px, transparent ${3.5 * s}px)` }} />
      <Box sx={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 17 * s, bgcolor: '#D9695A', borderRadius: `${2 * s}px ${2 * s}px ${22 * s}px ${22 * s}px / ${2 * s}px ${2 * s}px ${17 * s}px ${17 * s}px`, boxShadow: `inset 0 ${-4 * s}px 0 rgba(0,0,0,0.14)` }} />
      <Box sx={{ position: 'absolute', left: 0, right: 0, bottom: 14 * s, height: 5 * s, bgcolor: '#EC8E80', borderRadius: '50%' }} />
    </Box>
  );
}

export function BottleArt({ s = 1 }) {
  return (
    <Box aria-hidden="true" sx={{ position: 'relative', width: 28 * s, height: 56 * s }}>
      <Box sx={{ position: 'absolute', left: 8 * s, top: 0, width: 12 * s, height: 6 * s, borderRadius: `${3 * s}px ${3 * s}px 0 0`, bgcolor: '#8E9AAF' }} />
      <Box sx={{ position: 'absolute', left: 3 * s, top: 5 * s, width: 22 * s, height: 38 * s, borderRadius: `${6 * s}px ${6 * s}px ${9 * s}px ${9 * s}px`, bgcolor: 'rgba(140,200,240,0.45)', border: `${2 * s}px solid #6FA6CF`, boxSizing: 'border-box', overflow: 'hidden' }}>
        <Box sx={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '62%', bgcolor: 'rgba(80,160,225,0.65)' }} />
        <Box sx={{ position: 'absolute', left: 3 * s, top: 3 * s, width: 3 * s, height: 14 * s, borderRadius: `${2 * s}px`, bgcolor: 'rgba(255,255,255,0.7)' }} />
      </Box>
      <Box sx={{ position: 'absolute', left: 12 * s, top: 42 * s, width: 4 * s, height: 11 * s, bgcolor: '#8E9AAF', borderRadius: `0 0 ${2 * s}px ${2 * s}px` }} />
      <Box sx={{ position: 'absolute', left: 11 * s, top: 52 * s, width: 6 * s, height: 4 * s, borderRadius: '50%', bgcolor: '#6B7488' }} />
    </Box>
  );
}

export function PlantArt({ s = 1 }) {
  return (
    <Box aria-hidden="true" sx={{ position: 'relative', width: 36 * s, height: 46 * s }}>
      <Box sx={{ position: 'absolute', left: 4 * s, top: 4 * s, width: 14 * s, height: 26 * s, bgcolor: '#5FAE5A', borderRadius: '0 100% 0 100%', transform: 'rotate(-28deg)', transformOrigin: '100% 100%' }} />
      <Box sx={{ position: 'absolute', left: 18 * s, top: 0, width: 14 * s, height: 28 * s, bgcolor: '#4C9A4C', borderRadius: '100% 0 100% 0', transform: 'rotate(14deg)', transformOrigin: '0 100%' }} />
      <Box sx={{ position: 'absolute', left: 12 * s, top: 8 * s, width: 12 * s, height: 24 * s, bgcolor: '#6CBF63', borderRadius: '50% 50% 0 0 / 80% 80% 0 0' }} />
      <Box sx={{ position: 'absolute', left: 6 * s, right: 6 * s, bottom: 0, height: 18 * s, bgcolor: '#C56F4A', clipPath: 'polygon(0 0, 100% 0, 84% 100%, 16% 100%)', boxShadow: `inset 0 ${-4 * s}px 0 rgba(0,0,0,0.14)` }} />
      <Box sx={{ position: 'absolute', left: 3 * s, right: 3 * s, bottom: 14 * s, height: 6 * s, bgcolor: '#D98660', borderRadius: `${2 * s}px` }} />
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

export function BallArt({ s = 1 }) {
  return (
    <Box aria-hidden="true" sx={{ position: 'relative', width: 30 * s, height: 30 * s }}>
      <Box sx={{ position: 'absolute', inset: 0, borderRadius: '50%', background: 'conic-gradient(from 20deg, #E5594F 0 25%, #F6C445 0 50%, #4C9BE0 0 75%, #6CBF63 0 100%)', boxShadow: `inset ${-4 * s}px ${-5 * s}px 0 rgba(0,0,0,0.16)` }} />
      <Box sx={{ position: 'absolute', left: 7 * s, top: 5 * s, width: 8 * s, height: 5 * s, borderRadius: '50%', bgcolor: 'rgba(255,255,255,0.55)', transform: 'rotate(-30deg)' }} />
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

export function LampArt({ lit = 0.4, s = 1 }) {
  return (
    <Box aria-hidden="true" sx={{ position: 'relative', width: 28 * s, height: 84 * s }}>
      <Box sx={{ position: 'absolute', left: -22 * s, top: -18 * s, width: 72 * s, height: 72 * s, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,226,120,0.8) 0%, rgba(255,226,120,0.25) 45%, transparent 70%)', opacity: lit }} />
      <Box sx={{ position: 'absolute', left: 12 * s, top: 18 * s, width: 4 * s, height: 62 * s, bgcolor: '#59606E', borderRadius: `${2 * s}px` }} />
      <Box sx={{ position: 'absolute', left: 5 * s, bottom: 0, width: 18 * s, height: 5 * s, bgcolor: '#454B57', borderRadius: `${3 * s}px ${3 * s}px 0 0` }} />
      <Box sx={{ position: 'absolute', left: 4 * s, top: 4 * s, width: 20 * s, height: 18 * s, bgcolor: '#FFE27A', borderRadius: `${4 * s}px ${4 * s}px ${8 * s}px ${8 * s}px`, border: `${2.5 * s}px solid #59606E`, boxSizing: 'border-box', boxShadow: `0 0 ${(4 + lit * 10) * s}px rgba(255,214,90,${0.3 + lit * 0.5})` }} />
      <Box sx={{ position: 'absolute', left: 2 * s, top: 0, width: 24 * s, height: 6 * s, bgcolor: '#59606E', clipPath: 'polygon(15% 100%, 50% 0, 85% 100%)' }} />
    </Box>
  );
}

export function TunnelArt({ s = 1 }) {
  return (
    <Box aria-hidden="true" sx={{ position: 'relative', width: 112 * s, height: 54 * s }}>
      <Box sx={{ position: 'absolute', left: 6 * s, right: 0, bottom: 0, height: 54 * s, borderRadius: `${56 * s}px ${56 * s}px ${6 * s}px ${6 * s}px / ${54 * s}px ${54 * s}px ${6 * s}px ${6 * s}px`, bgcolor: '#F2A65A',
        backgroundImage: `repeating-linear-gradient(90deg, rgba(0,0,0,0.11) 0 ${3 * s}px, transparent ${3 * s}px ${17 * s}px)`, boxShadow: `inset 0 ${-6 * s}px 0 rgba(0,0,0,0.12), inset 0 ${8 * s}px 0 rgba(255,255,255,0.16)` }} />
      <Box sx={{ position: 'absolute', left: 0, bottom: 0, width: 30 * s, height: 46 * s, borderRadius: '50%', bgcolor: '#5A3A22', boxShadow: `inset ${3 * s}px 0 0 rgba(255,255,255,0.1), 0 0 0 ${4 * s}px #E08E3C` }} />
    </Box>
  );
}

export function SeesawArt({ s = 1 }) {
  return (
    <Box aria-hidden="true" sx={{ position: 'relative', width: 104 * s, height: 46 * s }}>
      <Box sx={{ position: 'absolute', left: 40 * s, bottom: 0, width: 24 * s, height: 24 * s, bgcolor: '#8E9AAF', clipPath: 'polygon(50% 0, 100% 100%, 0 100%)' }} />
      <Box sx={{ position: 'absolute', left: 2 * s, right: 2 * s, bottom: 20 * s, height: 7 * s, bgcolor: '#D9695A', borderRadius: `${4 * s}px`, transform: 'rotate(-9deg)', transformOrigin: '50% 50%' }} />
      <Box sx={{ position: 'absolute', left: 0, bottom: 28 * s, width: 14 * s, height: 6 * s, bgcolor: '#6B7488', borderRadius: `${3 * s}px`, transform: 'rotate(-9deg)' }} />
      <Box sx={{ position: 'absolute', right: 0, bottom: 8 * s, width: 14 * s, height: 6 * s, bgcolor: '#6B7488', borderRadius: `${3 * s}px`, transform: 'rotate(-9deg)' }} />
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
