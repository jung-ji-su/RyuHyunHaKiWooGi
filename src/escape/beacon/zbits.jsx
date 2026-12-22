// 끝나지 않는 등대 확대 화면 공용 조각(2026-12-22) — 그림 틀(방 그림 부품을 그대로 쓰게 KitDefs 포함)·배경·버튼·물건 줍기.
// 정답 판정은 api.check(키, 입력)만. 화면에 사용법 설명은 쓰지 않는다(팻말·쪽지처럼 그 세계에 있는 글씨만).
import { Box } from '@mui/material';
import { font } from '../style';
import { ZDefs, Ground } from '../horror/zoomKit';
import { Bg } from '../park/zbg';
import { Hot } from '../train/zbits';
import { buzz } from '../fx';
import { KitDefs } from './kit';
import { ITEMS } from './data';
import { ItemIcon } from './art';

export { Hot, Col, Shake, T } from '../train/zbits';
export { Txt } from './kit';
export { Vig, Cyl } from '../park/zbg';
export { Box3, Recess, Ground, Sheet } from '../horror/zoomKit';

export const Z = ({ children, vb = '0 0 300 380', h = '62vh' }) => <svg viewBox={vb} width="100%" style={{ display: 'block', maxHeight: h, borderRadius: 6 }}><ZDefs /><KitDefs />{children}</svg>;
const W = {
  hall: { wall: { kind: 'brick', c: ['#454c54', '#70777f'] }, floor: { kind: 'plank' } },
  bed: { wall: { kind: 'stripe', c: ['#3e5a5e', '#4a6a6c'], wains: '#4a2e1e' }, floor: { kind: 'plank' } },
  oil: { wall: { kind: 'brick', c: ['#4a4336', '#7a7264'] }, floor: { kind: 'plank' } },
  cook: { wall: { kind: 'brick', c: ['#56645a', '#87978b'] }, floor: { kind: 'plank' } },
  show: { wall: { kind: 'brick', c: ['#3a2228', '#683e46'], wains: '#2e1a16' }, floor: { kind: 'plank' } },
  top: { wall: { kind: 'concrete', c: ['#2c383e', '#3e4c54'] }, floor: { kind: 'plank' } },
};
export const Back = ({ k, fy = 300, dark }) => <g><Bg fy={fy} {...W[k]} />{dark && <rect x="-40" y="-40" width="380" height="480" fill="#0a1c38" opacity=".72" />}</g>;

// 놋쇠 테 남색 버튼
export function Btn({ children, onClick, label, dis, c = '#1f4560', w, h = 52, sx }) {
  return (
    <Box component="button" type="button" aria-label={label} disabled={dis} onClick={onClick}
      sx={{ minWidth: w ?? 56, height: h, px: '16px', borderRadius: '12px', border: '2px solid #c8963a', bgcolor: dis ? '#1c2226' : c, color: dis ? '#5a666e' : '#f6ead0', fontFamily: font, fontWeight: 800, fontSize: '1.05rem', cursor: dis ? 'default' : 'pointer', boxShadow: dis ? 'none' : '0 4px 0 rgba(0,0,0,.5), inset 0 2px 0 rgba(255,255,255,.18)', WebkitTapHighlightColor: 'transparent', '&:active': dis ? {} : { transform: 'translateY(2px)', boxShadow: '0 2px 0 rgba(0,0,0,.5)' }, ...sx }}>
      {children}
    </Box>
  );
}
export const Row = ({ children, gap = 10 }) => <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', gap: `${gap}px` }}>{children}</Box>;
// 화살표(그림 안)
export const Arrow = ({ x, y, dir = 1, onClick, label, r = 17 }) => (
  <Hot onClick={onClick} label={label}><circle cx={x} cy={y} r={r + 5} fill="#000" fillOpacity="0" /><circle cx={x} cy={y} r={r} fill="#1f4560" stroke="#c8963a" strokeWidth="2" /><path d={`M${x - 5 * dir} ${y - 8} l${11 * dir} 8 l${-11 * dir} 8z`} fill="#f6ead0" /></Hot>
);

// 놓인 물건 하나(누르면 줍기) — 그림은 가방 아이콘과 같은 것. 둘레 1.3배까지 눌린다. read = 줍자마자 펼친다
export function Item({ id, x, y, s = 60, api, read, onTake, shadow = true, r = 0 }) {
  if (api.has(id)) return null;
  return (
    <Hot onClick={() => { buzz('tap'); api.give(id); onTake?.(); if (read) api.read(id); }} label={ITEMS[id].name}>
      <rect x={x - s * 0.6} y={y - s * 0.6} width={s * 1.2} height={s * 1.2} fill="#000" fillOpacity="0" />
      {shadow && <Ground cx={x + s * 0.05} cy={y + s * 0.4} rx={s * 0.46} ry={s * 0.11} o={0.6} />}
      <g transform={`rotate(${r} ${x} ${y})`}><svg x={x - s / 2} y={y - s / 2} width={s} height={s} overflow="visible"><ItemIcon id={id} /></svg></g>
    </Hot>
  );
}
