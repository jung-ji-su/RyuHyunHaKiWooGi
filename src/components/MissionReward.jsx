// 미션 달성 팝업(2026-12-14) — 빛줄기·폭죽과 함께 "○○ 미션을 달성해서 보상을 얻었어요!" + 받은 옷을 입은 내 햄찌. 등급이 높을수록 화려하게.
import { Box, Typography } from '@mui/material';
import { keyframes } from '@mui/system';
import { TIERS, chainOf } from '../lib/missions';
import { itemOf } from '../lib/hamsterEconomy';
import { dressedSprite } from '../lib/pixelSprites';
import MissionFx from './MissionFx';

const font = "'Noto Sans KR',sans-serif", jua = "'Jua',sans-serif";
const fadeIn = keyframes`from { opacity: 0; } to { opacity: 1; }`;
const pop = keyframes`0% { opacity: 0; transform: scale(0.5); } 60% { opacity: 1; transform: scale(1.08); } 100% { transform: scale(1); }`;
const drop = keyframes`0% { opacity: 0; transform: translateY(-40%) scale(0.6); } 55% { opacity: 1; transform: translateY(4%) scale(1.05); } 75% { transform: translateY(-2%) scale(0.98); } 100% { transform: none; }`;
const flash = keyframes`0% { opacity: 0.95; transform: scale(0.3); } 100% { opacity: 0; transform: scale(2.4); }`;
const burst = keyframes`0% { opacity: 1; transform: rotate(var(--a)) translateY(0) scale(1); } 100% { opacity: 0; transform: rotate(var(--a)) translateY(var(--r)) scale(0.4); }`;

// r = { chain, step, reward: { n, tier, item } }
export default function MissionReward({ r, stageName = '햄찌', onWear, onClose }) {
  if (!r) return null;
  const c = chainOf(r.chain), it = itemOf(r.reward.item), t = r.reward.tier, T = TIERS[t], next = c.steps[r.step + 1];
  const pieces = t >= 2 ? Array.from({ length: t >= 4 ? 28 : t >= 3 ? 20 : 12 }, (_, i) => i) : [];
  const COLS = [T.c, T.glow ?? '#fff', '#ff6b9d', '#6ec6ff', '#ffd84d', it.tone];
  return (
    <Box role="dialog" aria-modal="true" aria-label="미션 달성" onClick={onClose}
      sx={{ position: 'fixed', inset: 0, zIndex: 3000, display: 'flex', alignItems: 'center', justifyContent: 'center', p: '20px', bgcolor: 'rgba(20,12,30,0.62)', animation: `${fadeIn} 0.25s ease-out` }}>
      <Box className="cy-pop" onClick={(e) => e.stopPropagation()} sx={{ position: 'relative', width: '100%', maxWidth: 340, borderRadius: '22px', bgcolor: 'var(--cy-panel, #fffaf2)', border: `3px solid ${T.c}`, boxShadow: `0 0 ${t * 10}px ${T.c}99`, p: '18px 16px 16px', textAlign: 'center', animation: `${pop} 0.5s cubic-bezier(.2,.9,.3,1.2) both` }}>
        <Typography sx={{ fontFamily: jua, fontSize: '1.35rem', color: T.c, lineHeight: 1.2 }}>미션 달성!</Typography>
        <Box sx={{ display: 'inline-block', mt: '6px', px: '10px', py: '2px', borderRadius: '999px', bgcolor: T.c, color: '#fff', fontFamily: font, fontSize: '0.72rem', fontWeight: 800 }}>{T.name}</Box>
        <Box sx={{ position: 'relative', width: 168, height: 168, mx: 'auto', my: '10px' }}>
          <MissionFx tier={t} color={it.tone} layer="back" big />
          <Box sx={{ position: 'absolute', left: '50%', top: '50%', width: 90, height: 90, ml: '-45px', mt: '-45px', borderRadius: '50%', bgcolor: '#fff', animation: `${flash} 0.7s ease-out 0.25s both` }} />
          {pieces.map((i) => (
            <Box key={i} sx={{ position: 'absolute', left: '50%', top: '50%', width: i % 3 ? 6 : 9, height: i % 3 ? 6 : 9, ml: '-3px', mt: '-3px', bgcolor: COLS[i % COLS.length], '--a': `${(i * 360) / pieces.length + (i % 2) * 7}deg`, '--r': `${-70 - (i % 4) * 16}px`, opacity: 0, animation: `${burst} ${0.9 + (i % 3) * 0.2}s ease-out ${0.3 + (i % 5) * 0.03}s both` }} />
          ))}
          <Box component="img" src={dressedSprite(stageName, { [it.part]: it.id })} alt="" draggable={false} sx={{ position: 'absolute', inset: '8%', width: '84%', height: '84%', imageRendering: 'pixelated', animation: `${drop} 0.8s ease-out 0.2s both` }} />
          <MissionFx tier={t} color={it.tone} big />
        </Box>
        <Typography sx={{ fontFamily: jua, fontSize: '1.2rem', color: 'var(--cy-text, #3a2a20)' }}>{it.name}</Typography>
        <Typography sx={{ fontFamily: font, fontSize: '0.86rem', color: 'var(--cy-text, #3a2a20)', mt: '6px', lineHeight: 1.5, wordBreak: 'keep-all' }}>「{c.goal(r.reward.n)}」 미션을 달성해서 보상을 얻었어요!</Typography>
        {next && <Typography sx={{ fontFamily: font, fontSize: '0.76rem', color: TIERS[next.tier].c, fontWeight: 700, mt: '6px' }}>다음 미션 · {c.goal(next.n)}</Typography>}
        <Box sx={{ display: 'flex', gap: '8px', mt: '14px' }}>
          <Box component="button" type="button" onClick={onClose} sx={{ flex: 1, minHeight: 46, borderRadius: '12px', border: '1.5px solid var(--cy-line, #e0d4c4)', bgcolor: 'transparent', color: 'var(--cy-text, #3a2a20)', fontFamily: font, fontSize: '0.86rem', fontWeight: 700, cursor: 'pointer' }}>가방에 넣기</Box>
          <Box component="button" type="button" onClick={() => { onWear(it.id); onClose(); }} sx={{ flex: 1, minHeight: 46, borderRadius: '12px', border: 'none', bgcolor: T.c, color: '#fff', fontFamily: font, fontSize: '0.86rem', fontWeight: 800, cursor: 'pointer' }}>바로 입기</Box>
        </Box>
      </Box>
    </Box>
  );
}
