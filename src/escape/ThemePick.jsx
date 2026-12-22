// 방탈출 테마 고르기(2026-12-19) — 미니룸 바닥 구멍으로 떨어진 뒤 뜨는 검은 화면. 칸 = themes.js(THEMES, 남는 자리는 ???).
// 2026-12-22: 테마마다 색·대표 그림(벽 뱃지), 방 수·시간 또는 하던 방·남은 시간. ??? 칸은 낮게 두 줄로 모아 열 칸이 한 화면에 들어온다.
import { Dialog, Box } from '@mui/material';
import { THEMES, THEME_SLOTS, STAR_MAX } from './themes';
import { fmtLeft } from './engine';
import { ROOMS as HORROR } from './horror/data';
import { ROOMS as PARK } from './park/data';
import { ROOMS as TRAIN } from './train/data';
import { ROOMS as OSTERIA } from './osteria/data';
import { ROOMS as BEACON } from './beacon/data';
import { HorrorBadge } from './horror/art';
import { ParkBadge } from './park/art';
import { TrainBadge } from './train/art';
import { OsteriaBadge } from './osteria/art';
import { BeaconBadge } from './beacon/art';

const FONT = "'Noto Sans KR',sans-serif";
// 테마별 방 목록·대표 그림·색(바탕, 테두리, 글자)
const LOOK = {
  horror: { rooms: HORROR, Pic: HorrorBadge, bg: 'linear-gradient(100deg,#2a0808,#150707)', line: '#8a1a1a', c: '#ff8a7a' },
  park: { rooms: PARK, Pic: ParkBadge, bg: 'linear-gradient(100deg,#3a1230,#1a0a1c)', line: '#a83a70', c: '#ff9ac4' },
  train: { rooms: TRAIN, Pic: TrainBadge, bg: 'linear-gradient(100deg,#10244a,#0a1020)', line: '#4a6aa8', c: '#a8c8ff' },
  osteria: { rooms: OSTERIA, Pic: OsteriaBadge, bg: 'linear-gradient(100deg,#123a28,#0c1c14)', line: '#3a8a60', c: '#a0e0b8' },
  beacon: { rooms: BEACON, Pic: BeaconBadge, bg: 'linear-gradient(100deg,#16304e,#0a1424)', line: '#c8823a', c: '#ffd8a0' },
};
// 하던 진행이 있으면 '2/4방 · 08:12', 없으면 '방 4개 · 65분'
function stateOf(rooms, run) {
  const room = run?.room ?? 0;
  if (!run || run.done || !rooms[room] || (!room && !Object.keys(run.flags ?? {}).length)) return { going: false, t: `방 ${rooms.length}개 · ${rooms.reduce((a, r) => a + r.time, 0) / 60}분` };
  return { going: true, t: `${room + 1}/${rooms.length}방 · ${fmtLeft(run.left?.[room] || rooms[room].time * 1000)}` };
}

export default function ThemePick({ open, onClose, onPick, cleared = {}, runs = {}, instant = false }) {
  const locked = Array.from({ length: Math.max(0, THEME_SLOTS - THEMES.length) }, (_, i) => THEMES.length + i + 1);
  return (
    <Dialog open={open} onClose={onClose} fullScreen transitionDuration={instant ? 0 : undefined} PaperProps={{ sx: { bgcolor: '#050304', color: '#d8cfc4', backgroundImage: 'radial-gradient(ellipse at 50% 0%, rgba(120,10,10,.28), transparent 60%)' } }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px', px: '10px', pt: 'calc(env(safe-area-inset-top) + 10px)', pb: '6px', flexShrink: 0, animation: 'tpIn .6s ease-out both', '@keyframes tpIn': { from: { opacity: 0 }, to: { opacity: 1 } } }}>
        <Box component="button" type="button" onClick={onClose} aria-label="미니룸으로"
          sx={{ width: 44, height: 44, border: 0, borderRadius: '22px', bgcolor: 'rgba(255,255,255,.06)', color: '#d8cfc4', fontSize: '1.1rem', cursor: 'pointer', WebkitTapHighlightColor: 'transparent' }}>◀</Box>
        <Box sx={{ flex: 1, fontFamily: "'Noto Serif KR',serif", fontWeight: 700, fontSize: '1.2rem', color: '#b51414', textShadow: '0 0 12px rgba(181,20,20,.6)', letterSpacing: '2px' }}>방탈출</Box>
      </Box>
      <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '10px', px: '14px', pt: '8px', pb: 'calc(env(safe-area-inset-bottom) + 16px)' }}>
        {THEMES.map((t, i) => {
          const L = LOOK[t.id], st = stateOf(L.rooms, runs[t.id]);
          return (
            <Box key={t.id} component="button" type="button" data-theme={t.id} onClick={() => onPick(t.id)}
              sx={{ display: 'flex', alignItems: 'center', gap: '12px', flexShrink: 0, height: 108, px: '12px', textAlign: 'left', borderRadius: '14px', border: `1.5px solid ${L.line}`, background: L.bg, color: '#f1e4dc', cursor: 'pointer', fontFamily: FONT, WebkitTapHighlightColor: 'transparent', animation: `tpIn .5s ease-out ${0.15 + i * 0.05}s both`, '&:active': { filter: 'brightness(1.25)' } }}>
              <Box aria-hidden="true" sx={{ width: 80, height: 88, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><L.Pic size={74} /></Box>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Box sx={{ fontFamily: "'Noto Serif KR',serif", fontWeight: 700, fontSize: '1.08rem', lineHeight: 1.3, wordBreak: 'keep-all' }}>{i + 1}. {t.name}</Box>
                <Box aria-label={`난이도 ${t.stars}`} sx={{ mt: '2px', fontSize: '0.92rem', letterSpacing: '2px' }}>
                  <Box component="span" sx={{ color: '#ffcf4d' }}>{'★'.repeat(t.stars)}</Box><Box component="span" sx={{ color: 'rgba(255,255,255,.18)' }}>{'★'.repeat(Math.max(0, STAR_MAX - t.stars))}</Box>
                </Box>
                <Box sx={{ mt: '3px', fontSize: '0.82rem', fontWeight: 700, color: st.going ? '#ffe08a' : L.c }}>{st.t}</Box>
              </Box>
              {cleared[t.id] && <Box sx={{ flexShrink: 0, px: '8px', py: '2px', borderRadius: '8px', border: `1px solid ${L.c}`, color: L.c, fontSize: '0.72rem', fontWeight: 700 }}>탈출</Box>}
            </Box>
          );
        })}
        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', flexShrink: 0 }}>
          {locked.map((n) => (
            <Box key={n} aria-label="잠긴 테마" sx={{ display: 'flex', alignItems: 'center', gap: '10px', height: 46, px: '14px', borderRadius: '12px', border: '1.5px dashed #3a2e2a', color: '#6a5c56', fontFamily: FONT, animation: 'tpIn .5s ease-out .4s both' }}>
              <Box sx={{ width: 22, flexShrink: 0, fontFamily: "'Noto Serif KR',serif", fontSize: '1.05rem' }}>{n}</Box>
              <Box sx={{ fontWeight: 800, fontSize: '0.95rem', letterSpacing: '3px' }}>???</Box>
            </Box>
          ))}
        </Box>
      </Box>
    </Dialog>
  );
}
