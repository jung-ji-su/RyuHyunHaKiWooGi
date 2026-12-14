import { Dialog, Box } from '@mui/material';

// 기타 창(2026-12-14): 도구줄의 미션·도감·산책·가계도를 한 창에 모으고 위쪽 탭으로 오간다.
// tabs = [{ id, label, dot, node }] — node는 각 창의 embed 본문
const font = "'Noto Sans KR', sans-serif";

export default function EtcDialog({ open, onClose, tabs, tab, onTab }) {
  const cur = tabs.find((t) => t.id === tab) ?? tabs[0];
  return (
    <Dialog open={open} onClose={onClose} fullScreen PaperProps={{ className: 'cy-pop', sx: { backgroundImage: 'none' } }}>
      <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', pt: 'calc(env(safe-area-inset-top) + 10px)', boxSizing: 'border-box' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: '6px', px: '14px', pb: '10px' }}>
          <Box role="tablist" sx={{ flex: 1, minWidth: 0, display: 'flex', gap: '6px' }}>
            {tabs.map((t) => {
              const on = t.id === cur.id;
              return (
                <Box key={t.id} component="button" type="button" role="tab" aria-selected={on} onClick={() => onTab(t.id)}
                  sx={{ position: 'relative', flex: 1, minWidth: 0, minHeight: 44, px: '2px', borderRadius: '12px', cursor: 'pointer', fontFamily: font, fontSize: '0.8rem', fontWeight: 700, whiteSpace: 'nowrap',
                    border: `1.5px solid ${on ? 'var(--cy-title)' : 'var(--cy-line)'}`, bgcolor: on ? 'var(--cy-bar)' : 'transparent', color: on ? 'var(--cy-title)' : 'var(--cy-text)' }}>
                  {t.label}
                  {t.dot && <Box component="span" aria-label="받을 보상 있음" sx={{ position: 'absolute', top: -4, right: -4, width: 12, height: 12, borderRadius: '50%', bgcolor: '#FF5C8A', border: '2px solid var(--cy-panel)' }} />}
                </Box>
              );
            })}
          </Box>
          <Box component="button" type="button" onClick={onClose} aria-label="닫기" sx={{ flexShrink: 0, width: 40, height: 44, borderRadius: '50%', border: 'none', bgcolor: 'transparent', color: 'var(--cy-text)', fontSize: '1.4rem', cursor: 'pointer' }}>✕</Box>
        </Box>
        <Box key={cur.id} sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>{cur.node}</Box>
      </Box>
    </Dialog>
  );
}
