// 방탈출 테마 고르기(2026-12-19) — 미니룸 바닥 구멍으로 떨어진 뒤 뜨는 검은 화면. 칸 = themes.js(THEMES, 남는 자리는 ???).
import { Dialog, Box } from '@mui/material';
import { THEMES, THEME_SLOTS, STAR_MAX } from './themes';

const FONT = "'Noto Sans KR',sans-serif";

export default function ThemePick({ open, onClose, onPick, cleared = {} }) {
  const slots = Array.from({ length: Math.max(THEME_SLOTS, THEMES.length) }, (_, i) => THEMES[i] ?? null);
  return (
    <Dialog open={open} onClose={onClose} fullScreen PaperProps={{ sx: { bgcolor: '#050304', color: '#d8cfc4', backgroundImage: 'radial-gradient(ellipse at 50% 0%, rgba(120,10,10,.28), transparent 60%)' } }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px', px: '10px', pt: 'calc(env(safe-area-inset-top) + 10px)', pb: '6px', flexShrink: 0, animation: 'tpIn .6s ease-out both', '@keyframes tpIn': { from: { opacity: 0 }, to: { opacity: 1 } } }}>
        <Box component="button" type="button" onClick={onClose} aria-label="미니룸으로"
          sx={{ width: 44, height: 44, border: 0, borderRadius: '22px', bgcolor: 'rgba(255,255,255,.06)', color: '#d8cfc4', fontSize: '1.1rem', cursor: 'pointer', WebkitTapHighlightColor: 'transparent' }}>◀</Box>
        <Box sx={{ flex: 1, fontFamily: "'Noto Serif KR',serif", fontWeight: 700, fontSize: '1.2rem', color: '#b51414', textShadow: '0 0 12px rgba(181,20,20,.6)', letterSpacing: '2px' }}>방탈출</Box>
      </Box>
      <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '10px', px: '14px', pt: '8px', pb: 'calc(env(safe-area-inset-bottom) + 20px)' }}>
        {slots.map((t, i) => (t ? (
          <Box key={t.id} component="button" type="button" data-theme={t.id} onClick={() => onPick(t.id)}
            sx={{ display: 'flex', alignItems: 'center', gap: '12px', minHeight: 76, px: '14px', textAlign: 'left', borderRadius: '12px', border: '1.5px solid #5e1010', bgcolor: '#150707', color: '#f1e4dc', cursor: 'pointer', fontFamily: FONT, boxShadow: '0 0 18px rgba(150,0,0,.25) inset', WebkitTapHighlightColor: 'transparent', animation: `tpIn .5s ease-out ${0.15 + i * 0.05}s both`, '&:active': { bgcolor: '#220a0a' } }}>
            <Box sx={{ width: 30, flexShrink: 0, fontFamily: "'Noto Serif KR',serif", fontSize: '1.4rem', color: '#b51414' }}>{i + 1}</Box>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Box sx={{ fontFamily: "'Noto Serif KR',serif", fontWeight: 700, fontSize: '1.08rem' }}>{t.name}</Box>
              <Box aria-label={`난이도 ${t.stars}`} sx={{ mt: '3px', fontSize: '0.95rem', letterSpacing: '2px' }}>
                <Box component="span" sx={{ color: '#ffcf4d' }}>{'★'.repeat(t.stars)}</Box><Box component="span" sx={{ color: '#4a3a34' }}>{'★'.repeat(Math.max(0, STAR_MAX - t.stars))}</Box>
              </Box>
            </Box>
            {cleared[t.id] && <Box sx={{ flexShrink: 0, px: '8px', py: '2px', borderRadius: '8px', border: '1px solid #7a6e66', color: '#bfb3a8', fontSize: '0.72rem', fontWeight: 700 }}>탈출</Box>}
          </Box>
        ) : (
          <Box key={`q${i}`} aria-label="잠긴 테마" sx={{ display: 'flex', alignItems: 'center', gap: '12px', minHeight: 60, px: '14px', borderRadius: '12px', border: '1.5px dashed #2e2422', color: '#4f4440', fontFamily: FONT, animation: `tpIn .5s ease-out ${0.15 + i * 0.05}s both` }}>
            <Box sx={{ width: 30, flexShrink: 0, fontFamily: "'Noto Serif KR',serif", fontSize: '1.3rem' }}>{i + 1}</Box>
            <Box sx={{ fontWeight: 800, fontSize: '1.05rem', letterSpacing: '3px' }}>???</Box>
          </Box>
        )))}
      </Box>
    </Dialog>
  );
}
