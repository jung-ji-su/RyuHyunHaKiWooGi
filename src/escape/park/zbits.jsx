// 부리부리랜드 확대 화면 공용 조각(2026-12-19) — 그림 틀·누르는 자리·버튼·물건 줍기·쪽지 줍기.
// 정답 판정은 api.check(키, 입력)만. 화면에 사용법 설명은 쓰지 않는다(간판·쪽지처럼 그 세계에 있는 글씨만).
import { Box } from '@mui/material';
import { ESC_KF, font } from '../style';
import { ZDefs, Ground } from '../horror/zoomKit';
import { ITEMS } from './data';
import { ItemIcon } from './art';
import { buzz } from '../fx';

export const Z = ({ children, vb = '0 0 300 260', h }) => <svg viewBox={vb} width="100%" style={{ display: 'block', maxHeight: h ?? '52vh', overflow: 'visible' }}><ZDefs />{children}</svg>;
export const Hot = ({ onClick, label, children, disabled }) => (
  <g role="button" aria-label={label} tabIndex={disabled ? -1 : 0} onClick={disabled ? undefined : onClick} style={{ cursor: disabled ? 'default' : 'pointer', outline: 'none' }}>{children}</g>
);
export const Col = ({ children, gap = 14 }) => <Box sx={{ ...ESC_KF, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: `${gap}px`, width: '100%' }}>{children}</Box>;
export const Shake = ({ n, children }) => <Box key={n} sx={{ ...ESC_KF, width: '100%', animation: n ? 'escShake .45s ease-in-out' : undefined }}>{children}</Box>;
// 글씨(간판·라벨)
export const T = ({ x, y, s = 12, c = '#222', w = 700, a = 'middle', f = font, children, o }) => <text x={x} y={y} fontSize={s} fill={c} fontWeight={w} textAnchor={a} fontFamily={f} opacity={o}>{children}</text>;

// 둥근 놀이공원 버튼
export function Btn({ children, onClick, label, dis, c = '#e0457a', w, h = 52, sx }) {
  return (
    <Box component="button" type="button" aria-label={label} disabled={dis} onClick={onClick}
      sx={{ minWidth: w ?? 56, height: h, px: '14px', borderRadius: `${h / 2}px`, border: '2px solid rgba(0,0,0,.35)', bgcolor: dis ? '#3a343a' : c, color: dis ? '#777' : '#fff', fontFamily: font, fontWeight: 800, fontSize: '1.05rem', cursor: dis ? 'default' : 'pointer', boxShadow: dis ? 'none' : '0 4px 0 rgba(0,0,0,.45), inset 0 2px 0 rgba(255,255,255,.3)', WebkitTapHighlightColor: 'transparent', '&:active': dis ? {} : { transform: 'translateY(2px)', boxShadow: '0 2px 0 rgba(0,0,0,.45)' }, ...sx }}>
      {children}
    </Box>
  );
}

// 바닥에 놓인 물건 하나(누르면 줍기) — 그림은 가방 아이콘과 같은 것
export function Item({ id, x, y, s = 44, api, label }) {
  if (api.has(id)) return null;
  return (
    <Hot onClick={() => { buzz('tap'); api.give(id); }} label={label ?? ITEMS[id]?.name}>
      <rect x={x - s * 0.65} y={y - s * 0.65} width={s * 1.3} height={s * 1.3} fill="#000" fillOpacity="0" />
      <Ground cx={x + s * 0.06} cy={y + s * 0.42} rx={s * 0.44} ry={s * 0.1} o={0.6} />
      <svg x={x - s / 2} y={y - s / 2} width={s} height={s} overflow="visible"><ItemIcon id={id} /></svg>
    </Hot>
  );
}
// 그림 속 아이콘(줍지 않는 것)
export const Ico = ({ id, x, y, s = 40 }) => <svg x={x - s / 2} y={y - s / 2} width={s} height={s} overflow="visible"><ItemIcon id={id} /></svg>;
// 작은 이름표(그림 아래)
export const Name = ({ children }) => <Box sx={{ fontFamily: font, fontSize: '0.8rem', color: '#9a8a98', textAlign: 'center' }}>{children}</Box>;
