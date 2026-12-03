// 말풍선 본체 — 메인화면 고양이(CharacterPet)와 햄찌 마을이 같은 모양을 쓴다(고양이 사진 + 문구 + 꼬리).
// 위치/애니메이션은 쓰는 쪽이 정한다. tail: 'down'(말풍선이 대상 위) | 'up'(대상 아래에 둘 때).
import { Box, Typography } from '@mui/material';
import { alpha, B } from '../lib/constants';

export default function SpeechBubbleBody({ text, catImg, color, tailX = '50%', tail = 'down' }) {
  const down = tail !== 'up';
  const tailSide = down ? { bottom: -8 } : { top: -8 };
  const tailFill = down ? { bottom: -6 } : { top: -6 };
  return (
    <Box sx={{
      position: 'relative',
      bgcolor: B.surface,
      border: `2px solid ${alpha(color, '70')}`,
      borderRadius: '18px',
      px: 1.5, py: 1,
      boxShadow: `
        0 6px 22px ${alpha(color, '33')},
        0 2px 8px rgba(0,0,0,0.12),
        inset 0 1px 0 rgba(255,255,255,1)
      `,
      width: 118,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: 0.5,
    }}>
      {/* 반짝 하이라이트 */}
      <Box sx={{ position: 'absolute', top: 4, left: 8, width: 18, height: 4, borderRadius: '999px', bgcolor: 'rgba(255,255,255,0.7)', pointerEvents: 'none' }} />
      {/* 랜덤 고양이 이미지 */}
      {catImg && <Box component="img" src={catImg} alt="" sx={{ width: 46, height: 46, objectFit: 'contain', mt: 0.3 }} />}
      <Typography sx={{
        fontFamily: "'Jua',sans-serif", fontSize: '0.74rem', color, lineHeight: 1.35, letterSpacing: 0.2,
        textShadow: `0 1px 2px ${alpha(color, '18')}`, textAlign: 'center', wordBreak: 'break-all', overflowWrap: 'break-word',
      }}>
        {text}
      </Typography>
      {/* 꼬리 (테두리) */}
      <Box sx={{
        position: 'absolute', ...tailSide, left: tailX, transform: `translateX(-50%) rotate(${down ? 45 : 225}deg)`,
        width: 12, height: 12,
        bgcolor: `${alpha(color, '0c')}`,
        background: `linear-gradient(135deg, transparent 40%, ${alpha(color, '0c')} 100%)`,
        borderRight: `2px solid ${alpha(color, '70')}`,
        borderBottom: `2px solid ${alpha(color, '70')}`,
      }} />
      {/* 꼬리 (채움 - 경계선 위에 덮기) */}
      <Box sx={{ position: 'absolute', ...tailFill, left: tailX, transform: `translateX(-50%) rotate(${down ? 45 : 225}deg)`, width: 10, height: 10, bgcolor: B.surface }} />
    </Box>
  );
}
