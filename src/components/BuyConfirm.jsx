// 농장 구매 확인 팝업(1.0.263) — 씨앗·동물·사료·도우미 고용 등 코인 구매 전에 이름·가격을 보여 주고 확인/취소.
// 코인이 모자라면 팝업 없이 바로 원래 처리(코인이 모자라요)로 넘긴다.
import { useState } from 'react';
import { Box, Typography, Dialog } from '@mui/material';

const jua = "'Jua',sans-serif";
const btn = (bg, color = '#fff') => ({ flex: 1, minHeight: 46, borderRadius: '12px', border: 'none', bgcolor: bg, color, fontFamily: jua, fontSize: '0.95rem', cursor: 'pointer' });

export default function useBuyConfirm(coins) {
  const [ask, setAsk] = useState(null);
  const confirmBuy = (name, price, go) => { if (price > coins) go(); else setAsk({ name, price, go }); };
  const yes = () => { const a = ask; setAsk(null); a?.go(); };
  const node = (
    <Dialog open={!!ask} onClose={() => setAsk(null)} PaperProps={{ className: 'cy-pop', sx: { width: 'calc(100% - 64px)', maxWidth: 320, borderRadius: '18px', backgroundImage: 'none' } }}>
      {ask && (
        <Box data-buy-confirm sx={{ p: '20px 16px 14px', textAlign: 'center' }}>
          <Typography sx={{ fontFamily: jua, fontSize: '1.1rem', color: 'var(--cy-title)', wordBreak: 'keep-all' }}>{ask.name}</Typography>
          <Typography sx={{ mt: '6px', fontFamily: jua, fontSize: '1.05rem', color: '#b07a12' }}>{ask.price ? `🪙 ${ask.price}` : '무료'}</Typography>
          <Box sx={{ display: 'flex', gap: '8px', mt: '16px' }}>
            <Box component="button" type="button" data-buy-no onClick={() => setAsk(null)} sx={btn('var(--cy-line)', 'var(--cy-text)')}>취소</Box>
            <Box component="button" type="button" data-buy-yes onClick={yes} sx={btn('#5cb85c')}>확인</Box>
          </Box>
        </Box>
      )}
    </Dialog>
  );
  return [confirmBuy, node];
}
