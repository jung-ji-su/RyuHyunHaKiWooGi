import { useEffect, useState } from 'react';
import { Box, Dialog, Typography } from '@mui/material';
import { alpha, B } from '../lib/constants';
import { loadPhotoPool } from '../lib/photoPool';

// 미니룸 액자에 넣을 사진 고르기(2026-12-07) — 오늘의 기록·네컷 사진 중 하나. 고르면 onPick(url), 액자 비우기는 onPick(null).
export default function FramePhotoPicker({ open, current, onPick, onClose }) {
  const [list, setList] = useState(null);
  const [err, setErr] = useState(false);
  const [shown, setShown] = useState(30);
  useEffect(() => {
    if (!open || list) return;
    let live = true;
    loadPhotoPool().then((l) => { if (live) setList(l); }).catch(() => { if (live) setErr(true); });
    return () => { live = false; };
  }, [open, list]);
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs" PaperProps={{ sx: { borderRadius: '18px', bgcolor: B.cream, maxHeight: '80vh' } }}>
      <Box sx={{ p: '14px 14px 6px', display: 'flex', alignItems: 'center', gap: 1 }}>
        <Typography sx={{ flex: 1, fontWeight: 800, fontSize: '1rem', color: B.dark, fontFamily: "'Noto Sans KR',sans-serif" }}>🖼️ 액자에 넣을 사진</Typography>
        <Box component="button" type="button" aria-label="닫기" onClick={onClose} sx={{ minWidth: 44, minHeight: 44, border: 'none', bgcolor: 'transparent', fontSize: '1.1rem', cursor: 'pointer', color: alpha(B.dark, 'aa') }}>✕</Box>
      </Box>
      <Box sx={{ px: '14px', pb: '14px', overflowY: 'auto' }}>
        {err ? <Typography sx={{ py: 4, textAlign: 'center', fontSize: '0.85rem', color: alpha(B.dark, '99') }}>사진을 못 불러왔어요. 잠시 뒤 다시 열어 주세요.</Typography>
          : !list ? <Typography sx={{ py: 4, textAlign: 'center', fontSize: '0.85rem', color: alpha(B.dark, '99') }}>사진 불러오는 중…</Typography>
          : !list.length ? <Typography sx={{ py: 4, textAlign: 'center', fontSize: '0.85rem', color: alpha(B.dark, '99'), wordBreak: 'keep-all' }}>아직 사진이 없어요. 오늘의 기록이나 네컷에 사진을 올리면 여기서 고를 수 있어요.</Typography>
          : (<>
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' }}>
              {list.slice(0, shown).map((u) => (
                <Box key={u} component="button" type="button" onClick={() => onPick(u)} aria-label="이 사진 고르기"
                  sx={{ p: 0, border: u === current ? `3px solid ${B.pants}` : '3px solid transparent', borderRadius: '10px', overflow: 'hidden', aspectRatio: '1', cursor: 'pointer', bgcolor: alpha(B.dark, '11') }}>
                  <Box component="img" src={u} alt="" loading="lazy" sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                </Box>
              ))}
            </Box>
            {shown < list.length && <Box component="button" type="button" onClick={() => setShown((n) => n + 30)} sx={{ mt: '10px', width: '100%', minHeight: 44, borderRadius: '12px', border: `1.5px solid ${alpha(B.dark, '22')}`, bgcolor: 'transparent', fontWeight: 700, cursor: 'pointer', color: B.dark }}>더 보기</Box>}
            {current && <Box component="button" type="button" onClick={() => onPick(null)} sx={{ mt: '8px', width: '100%', minHeight: 44, borderRadius: '12px', border: 'none', bgcolor: 'transparent', fontSize: '0.82rem', cursor: 'pointer', color: alpha(B.dark, '88') }}>액자 비우기</Box>}
          </>)}
      </Box>
    </Dialog>
  );
}
