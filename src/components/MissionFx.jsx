// 미션 보상 옷의 등급별 움직임(2026-12-14) — 그림 위·뒤에 얹는 CSS 장식. 위치·크기는 부모 상자 기준 %(transform은 장식 안쪽에만).
// 1 일반: 없음(아이콘만 살랑) · 2 고급: 반짝임 · 3 희귀: 반짝임 + 떠오르는 입자 · 4 전설: + 빛 번짐 숨쉬기(큰 화면은 회전하는 빛줄기)
import { Box } from '@mui/material';
import { keyframes } from '@mui/system';
import { TIERS } from '../lib/missions';

const twinkle = keyframes`0%, 100% { opacity: 0; transform: scale(0.2); } 45% { opacity: 1; transform: scale(1); } 60% { opacity: 0.9; transform: scale(0.75); }`;
const rise = keyframes`0% { opacity: 0; transform: translate(0, 0); } 15% { opacity: 1; } 100% { opacity: 0; transform: translate(var(--dx), -85%); }`;
const breathe = keyframes`0%, 100% { opacity: 0.55; transform: scale(0.9); } 50% { opacity: 1; transform: scale(1.08); }`;
const spin = keyframes`to { transform: rotate(360deg); }`;

const GLINT = [[18, 22, 0], [78, 30, 0.7], [62, 70, 1.3], [28, 62, 1.9], [50, 10, 2.4]];
const MOTE = [[20, 0, -6], [42, 0.9, 4], [64, 1.7, -3], [80, 0.4, 6], [32, 2.3, 2], [54, 2.9, -5], [72, 3.4, 3], [12, 3.9, 5]];
// layer: 'back'(그림 뒤 빛) | 'front'(반짝임·입자). big = 팝업처럼 큰 화면(빛줄기·입자 더 많이)
// box = [left, top, width, height](px) — 주면 그 자리에 놓는다. layer 'both' = 뒤 빛(zIndex -1, 부모가 쌓임 맥락이어야 함) + 앞 장식
export default function MissionFx({ tier, color = null, layer = 'front', big = false, box = null }) {
  if (!tier || (tier < 2 && !(big && layer === 'back'))) return null;   // 일반은 큰 화면의 은은한 빛만
  if (box || layer === 'both') {
    const st = box ? { left: box[0], top: box[1], width: box[2], height: box[3] } : { left: 0, top: 0, width: '100%', height: '100%' };
    return (
      <Box aria-hidden="true" style={st} sx={{ position: 'absolute', pointerEvents: 'none' }}>
        {layer !== 'front' && <Box sx={{ position: 'absolute', inset: 0, zIndex: -1 }}><MissionFx tier={tier} color={color} layer="back" big={big} /></Box>}
        {layer !== 'back' && <MissionFx tier={tier} color={color} big={big} />}
      </Box>
    );
  }
  const T = TIERS[tier], c1 = T.glow ?? '#fff1d6', c2 = color && color !== '#ffffff' ? color : T.c;
  if (layer === 'back') {
    if (tier < 4 && !big) return null;
    return (
      <Box aria-hidden="true" sx={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
        {big && tier >= 3 && <Box sx={{ position: 'absolute', left: '-60%', top: '-60%', width: '220%', height: '220%', borderRadius: '50%', opacity: tier >= 4 ? 0.75 : 0.45,
          background: `repeating-conic-gradient(from 0deg, ${c1}cc 0deg 9deg, transparent 9deg 24deg)`, WebkitMaskImage: 'radial-gradient(circle, #000 20%, transparent 68%)', maskImage: 'radial-gradient(circle, #000 20%, transparent 68%)', animation: `${spin} ${tier >= 4 ? 9 : 14}s linear infinite` }} />}
        <Box sx={{ position: 'absolute', left: '-25%', top: '-25%', width: '150%', height: '150%', borderRadius: '50%', background: `radial-gradient(circle, ${c1} 0%, ${tier >= 2 ? T.c + "66" : c1 + "88"} 38%, transparent 68%)`, animation: `${breathe} ${tier >= 4 ? 1.8 : 2.6}s ease-in-out infinite` }} />
      </Box>
    );
  }
  const n = big ? 1.6 : 1, g = big ? 0.8 : 1;   // 큰 화면은 입자는 크게, 반짝임은 얼굴을 덜 가리게 작게
  return (
    <Box aria-hidden="true" sx={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
      {GLINT.slice(0, tier >= 3 ? 5 : 3).map(([x, y, d], i) => (   // 네 갈래 반짝임
        <Box key={'g' + i} sx={{ position: 'absolute', left: `${x}%`, top: `${y}%`, width: `${(tier >= 4 ? 16 : 12) * g}%`, height: `${(tier >= 4 ? 16 : 12) * g}%`, ml: `${-(tier >= 4 ? 8 : 6) * g}%`, mt: `${-(tier >= 4 ? 8 : 6) * g}%`, opacity: 0,
          background: `linear-gradient(${i % 2 ? '#fff' : c1}, ${i % 2 ? '#fff' : c1}) center / 22% 100% no-repeat, linear-gradient(${i % 2 ? '#fff' : c1}, ${i % 2 ? '#fff' : c1}) center / 100% 22% no-repeat`,
          filter: `drop-shadow(0 0 2px ${c2})`, animation: `${twinkle} ${tier >= 4 ? 1.4 : 2.2}s ease-in-out ${d}s infinite` }} />
      ))}
      {tier >= 3 && MOTE.slice(0, tier >= 4 ? 8 : 5).map(([x, d, dx], i) => (   // 떠오르는 도트 입자: 상자 크기 기둥을 통째로 올려서 %가 상자 높이 기준이 되게
        <Box key={'m' + i} sx={{ position: 'absolute', inset: 0, opacity: 0, '--dx': `${dx * 3}%`, animation: `${rise} ${tier >= 4 ? 2.2 : 3}s ease-out ${d}s infinite` }}>
          <Box sx={{ position: 'absolute', left: `${x}%`, bottom: '6%', width: `${(i % 3 ? 5 : 7) * n}%`, aspectRatio: '1', bgcolor: i % 2 ? c2 : c1, boxShadow: `0 0 4px ${c1}` }} />
        </Box>
      ))}
    </Box>
  );
}
