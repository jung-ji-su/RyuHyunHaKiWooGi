import { useState } from 'react';
import { Box, Typography } from '@mui/material';
import { alpha, B } from '../lib/constants';
import { otherOf, kstToday, thermoSos, thermoAdmin, THERMO_ADMIN, START_TEMP, fmtMD } from '../lib/thermoClient';
import { vibrate } from '../touchEffects';

// 체온 0° 잠금 화면 — 앱 전체를 대신한다. 할 수 있는 건 "구해달라 요청"과 "로그아웃"뿐(알림함도 열지 않음, 사용자 결정).
// 지수에게만, 그리고 **둘 다 얼었을 때만** 관리자 복구 버튼(서버도 같은 조건을 다시 검사한다).
const font = "'Noto Sans KR',sans-serif";
const btn = (bg, fg, border) => ({
  width: '100%', minHeight: 48, borderRadius: '999px', border: border || 'none', cursor: 'pointer',
  bgcolor: bg, color: fg, fontFamily: "'Jua',sans-serif", fontSize: '1rem',
  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.75,
  transition: 'transform .12s', '&:active': { transform: 'scale(0.97)' }, '&:disabled': { opacity: 0.55, cursor: 'default' },
});

export default function ThermoLockScreen({ currentUser, state, logout }) {
  const partner = otherOf(currentUser);
  const me = state?.[currentUser] || {};
  const bothLocked = !!(state?.[partner]?.locked);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const sosToday = me.sosDate === kstToday();

  const sos = async () => {
    if (busy) return; setBusy(true); vibrate(20);
    try { await thermoSos(); setMsg(`${partner}에게 구조 요청을 보냈어요 💌`); }
    catch (e) { setMsg(e.message); }
    setBusy(false);
  };
  const recover = async () => {
    if (busy || !window.confirm(`둘 다 ${START_TEMP}°로 되돌릴까요?`)) return;
    setBusy(true);
    try { await thermoAdmin({ action: 'recoverAll' }); }
    catch (e) { setMsg(e.message); }
    setBusy(false);
  };

  return (
    <Box sx={{ position: 'relative', zIndex: 1, minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', px: 2, py: 4 }}>
      <Box sx={{ width: '100%', maxWidth: 380, textAlign: 'center', bgcolor: B.surface, borderRadius: '28px', p: 3.5,
        border: `2px solid ${alpha('#6FA8DC', '66')}`, boxShadow: `0 10px 40px ${alpha('#6FA8DC', '33')}` }}>
        <Typography sx={{ fontSize: '4.5rem', lineHeight: 1, mb: 1.5, animation: 'headBob 2.4s ease-in-out infinite' }}>🥶</Typography>
        <Typography sx={{ fontFamily: "'Jua',sans-serif", fontSize: '1.5rem', color: '#4A86C5' }}>체온 0°… 얼어붙었어요</Typography>
        <Typography sx={{ fontFamily: font, fontSize: '0.86rem', color: alpha(B.dark, 'aa'), lineHeight: 1.6, mt: 1.25 }}>
          오늘의 질문에 오래 답을 안 해서 체온이 0°가 됐어요{me.lockedAt ? ` (${fmtMD(me.lockedAt)})` : ''}.<br />
          {bothLocked ? `${partner}도 얼어붙었어요 😱` : `${partner}가 구해줘야 다시 쓸 수 있어요.`}
        </Typography>

        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25, mt: 3 }}>
          {!bothLocked && (
            <Box component="button" type="button" onClick={sos} disabled={busy || sosToday} sx={btn('#4A86C5', '#fff')}>
              {sosToday ? '✓ 오늘 구조 요청 보냄' : `💌 ${partner}에게 구해달라고 하기`}
            </Box>
          )}
          {bothLocked && currentUser === THERMO_ADMIN && (
            <Box component="button" type="button" onClick={recover} disabled={busy} sx={btn(B.pants, '#fff')}>
              🛠 관리자 복구 (둘 다 {START_TEMP}°)
            </Box>
          )}
          <Box component="button" type="button" onClick={logout} sx={btn('transparent', alpha(B.dark, 'cc'), `1.5px solid ${alpha(B.dark, '33')}`)}>
            🔄 사용자 전환 (로그아웃)
          </Box>
        </Box>
        {msg && <Typography sx={{ fontFamily: font, fontSize: '0.8rem', color: alpha(B.dark, '99'), mt: 1.5 }}>{msg}</Typography>}
      </Box>
    </Box>
  );
}
