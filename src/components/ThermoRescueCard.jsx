import { useState } from 'react';
import { Box, Typography } from '@mui/material';
import confetti from 'canvas-confetti';
import { alpha, B } from '../lib/constants';
import { useThermo } from '../hooks/useThermoState';
import { otherOf, thermoRescue, START_TEMP } from '../lib/thermoClient';
import { vibrate } from '../touchEffects';

// 상대가 0°로 얼어붙었을 때 홈 맨 위·온도계 화면에 뜨는 "구해주기" 카드. 무제한·대가 없음(서버가 조건 재검사).
export default function ThermoRescueCard({ currentUser, sx }) {
  const st = useThermo();
  const partner = otherOf(currentUser);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  if (!st || !currentUser || st[currentUser]?.locked || !st[partner]?.locked) return null;

  const rescue = async () => {
    if (busy) return; setBusy(true); setErr(''); vibrate([20, 10, 30]);
    try {
      await thermoRescue();
      confetti({ particleCount: 90, spread: 70, origin: { y: 0.35 }, colors: ['#FF8A65', '#FFD54F', '#ffffff'] });
    } catch (e) { setErr(e.message); }
    setBusy(false); setConfirming(false);
  };

  return (
    <Box sx={{ borderRadius: '20px', p: 2, mb: 2, border: `2px solid ${alpha('#E5484D', '55')}`,
      background: `linear-gradient(135deg, ${alpha('#6FA8DC', '22')}, ${alpha('#E5484D', '14')})`, ...sx }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <Typography sx={{ fontSize: '2.2rem', lineHeight: 1 }}>🧊</Typography>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography sx={{ fontFamily: "'Jua',sans-serif", fontSize: '1rem', color: '#C0392B' }}>{partner}가 얼어붙었어요!</Typography>
          <Typography sx={{ fontFamily: "'Noto Sans KR',sans-serif", fontSize: '0.76rem', color: alpha(B.dark, '99'), mt: 0.25 }}>
            체온 0°라 앱을 못 쓰고 있어요. 구해주면 {START_TEMP}°로 돌아와요.
          </Typography>
        </Box>
      </Box>
      <Box component="button" type="button" disabled={busy}
        onClick={() => { if (confirming) rescue(); else { setConfirming(true); vibrate(10); } }}
        sx={{ mt: 1.5, width: '100%', minHeight: 46, borderRadius: '999px', border: 'none', cursor: 'pointer',
          bgcolor: confirming ? '#C0392B' : '#E5484D', color: '#fff', fontFamily: "'Jua',sans-serif", fontSize: '1rem',
          '&:active': { transform: 'scale(0.97)' }, '&:disabled': { opacity: 0.6 } }}>
        {busy ? '녹이는 중…' : confirming ? `정말 구해줄게! (${partner} → ${START_TEMP}°)` : `🔥 ${partner} 구해주기`}
      </Box>
      {err && <Typography sx={{ fontSize: '0.75rem', color: '#C0392B', mt: 1, textAlign: 'center' }}>{err}</Typography>}
    </Box>
  );
}
