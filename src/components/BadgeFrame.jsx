// 뱃지 액자(2026-12-22) — 첫 방 왼쪽 벽(사진 액자와 문 사이)에 늘 걸려 있다. 방탈출에서 얻은 뱃지는 그림, 못 얻은 뱃지는 점선 모양만.
// 누르면 크게 본다. 상대 홈피에선 상대가 모은 것이 보인다. 크기·자리는 px, skewY는 비스듬한 모양만(빠져도 반듯한 액자일 뿐).
import { useState } from 'react';
import { Box, Typography, Dialog } from '@mui/material';
import { BADGES } from '../escape/badges';
import { themeName } from '../escape/themes';
import { itemOf } from '../lib/hamsterEconomy';

const font = "'Noto Sans KR',sans-serif", jua = "'Jua',sans-serif";
// 높이 h에 맞춘 뱃지 하나(got = 얻음)
function Badge({ b, got, h, color, thick }) {
  const [vw, vh] = b.vb, w = (h * vw) / vh;
  return (
    <Box aria-hidden="true" sx={{ width: w, height: h, flexShrink: 0 }}>
      {got ? <b.Art size={w} /> : (
        <svg viewBox={`0 0 ${vw} ${vh}`} width={w} height={h} style={{ display: 'block', overflow: 'visible' }}>
          <path d={b.line} fill="none" stroke={color} strokeWidth={(thick * vh) / h} strokeDasharray={`${(thick * 2 * vh) / h} ${(thick * 1.6 * vh) / h}`} strokeLinejoin="round" />
        </svg>
      )}
    </Box>
  );
}

export default function BadgeFrame({ W, room, z = 1, owned, userName, locked = false }) {
  const [open, setOpen] = useState(false);
  const { cy, s } = room, x0 = W * 0.275, fw = W * 0.11, yb = cy + (W / 2 - x0) * s;   // yb = 액자 왼쪽 끝의 벽 밑선
  const top = yb - fw * s > 0 ? (yb - cy * 0.12) * 0.16 : 0, fh = yb - cy * 0.22 - top;
  const n = BADGES.filter((b) => owned.includes(b.id)).length, bh = Math.min((fw - 10 * z) / 2, (fh - 12 * z) / 3) * 1.02;
  return (
    <>
      <Box role="button" aria-label={`뱃지 액자 ${n}/${BADGES.length}`} data-badgeframe="1" onClick={(e) => { e.stopPropagation(); if (!locked) setOpen(true); }}
        sx={{ position: 'absolute', left: x0, top, width: fw, height: fh, zIndex: 1, boxSizing: 'border-box', transform: `skewY(${-Math.atan(s)}rad)`, transformOrigin: '0 0', cursor: 'pointer', WebkitTapHighlightColor: 'transparent',
          border: `${Math.round(3 * z)}px solid #C79A3E`, outline: '1.5px solid #4a3410', bgcolor: '#2f4a42', boxShadow: '2px 3px 0 rgba(0,0,0,0.18)',
          display: 'flex', flexWrap: 'wrap', alignContent: 'space-evenly', justifyContent: 'space-evenly', '&::before': { content: '""', position: 'absolute', inset: '-6px -8px' } }}>
        {BADGES.map((b) => <Badge key={b.id} b={b} got={owned.includes(b.id)} h={bh} color="rgba(255,240,205,0.75)" thick={0.8 * z} />)}
      </Box>
      <Dialog open={open} onClose={() => setOpen(false)} PaperProps={{ className: 'cy-pop', sx: { backgroundImage: 'none', borderRadius: '20px', width: 'min(350px, calc(100vw - 32px))', m: 0, p: '14px 14px 16px' } }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px', mb: '10px' }}>
          <Typography sx={{ flex: 1, minWidth: 0, fontFamily: jua, fontSize: '1.08rem', color: 'var(--cy-title)' }}>{userName}의 뱃지 액자</Typography>
          <Typography sx={{ fontFamily: jua, fontSize: '1rem', color: 'var(--cy-text)' }}>{n}/{BADGES.length}</Typography>
          <Box component="button" type="button" aria-label="닫기" onClick={() => setOpen(false)} sx={{ width: 44, height: 44, m: '-6px -8px -6px 0', border: 'none', bgcolor: 'transparent', font: 'inherit', fontSize: '1rem', color: 'var(--cy-muted)', cursor: 'pointer' }}>✕</Box>
        </Box>
        <Box sx={{ border: '7px solid #C79A3E', outline: '2px solid #4a3410', borderRadius: '4px', bgcolor: '#2f4a42', boxShadow: 'inset 0 3px 10px rgba(0,0,0,0.45)', p: '16px 6px 12px', display: 'flex', flexWrap: 'wrap', justifyContent: 'center', rowGap: '16px' }}>
          {BADGES.map((b) => {
            const got = owned.includes(b.id);
            return (
              <Box key={b.id} data-badge={b.id} sx={{ width: '50%', boxSizing: 'border-box', px: '4px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                <Badge b={b} got={got} h={84} color="rgba(255,240,205,0.7)" thick={2} />
                <Box sx={{ textAlign: 'center' }}>
                  <Typography sx={{ fontFamily: font, fontSize: '0.82rem', fontWeight: 700, lineHeight: 1.35, color: got ? '#FFE9B8' : 'rgba(255,240,205,0.75)' }}>{got ? itemOf(b.id)?.name : '???'}</Typography>
                  {got && <Typography sx={{ fontFamily: font, fontSize: '0.7rem', lineHeight: 1.35, color: 'rgba(255,240,205,0.85)', wordBreak: 'keep-all' }}>{themeName(b.theme)}</Typography>}
                </Box>
              </Box>
            );
          })}
        </Box>
      </Dialog>
    </>
  );
}
