// 종점 없는 열차 확대 화면 공용 조각(2026-12-21) — 그림 틀·누르는 자리·버튼·물건 줍기·쪽지 줍기·요리 그림.
// 정답 판정은 api.check(키, 입력)만. 화면에 사용법 설명은 쓰지 않는다(간판·쪽지처럼 그 세계에 있는 글씨만).
import { Box } from '@mui/material';
import { ESC_KF, font } from '../style';
import { ZDefs, Ground } from '../horror/zoomKit';
import { ITEMS } from './data';
import { ItemIcon } from './art';
import { buzz } from '../fx';

export const Z = ({ children, vb = '0 0 300 380', h = '62vh' }) => <svg viewBox={vb} width="100%" style={{ display: 'block', maxHeight: h, overflow: 'visible' }}><ZDefs />{children}</svg>;
export const Hot = ({ onClick, label, children, disabled }) => (
  <g role="button" aria-label={label} tabIndex={disabled ? -1 : 0} onClick={disabled ? undefined : onClick} style={{ cursor: disabled ? 'default' : 'pointer', outline: 'none' }}>{children}</g>
);
export const Col = ({ children, gap = 14 }) => <Box sx={{ ...ESC_KF, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: `${gap}px`, width: '100%' }}>{children}</Box>;
export const Shake = ({ n, children }) => <Box key={n} sx={{ ...ESC_KF, width: '100%', animation: n ? 'escShake .45s ease-in-out' : undefined }}>{children}</Box>;
export const T = ({ x, y, s = 12, c = '#222', w = 700, a = 'middle', f = font, children, o }) => <text x={x} y={y} fontSize={s} fill={c} fontWeight={w} textAnchor={a} fontFamily={f} opacity={o}>{children}</text>;

// 놋쇠 단추 버튼(기차 분위기)
export function Btn({ children, onClick, label, dis, c = '#8a5a24', w, h = 52, sx }) {
  return (
    <Box component="button" type="button" aria-label={label} disabled={dis} onClick={onClick}
      sx={{ minWidth: w ?? 56, height: h, px: '16px', borderRadius: '12px', border: '2px solid #c9a24a', bgcolor: dis ? '#2a2620' : c, color: dis ? '#6a6050' : '#f6e8c4', fontFamily: font, fontWeight: 800, fontSize: '1.05rem', cursor: dis ? 'default' : 'pointer', boxShadow: dis ? 'none' : '0 4px 0 rgba(0,0,0,.5), inset 0 2px 0 rgba(255,255,255,.2)', WebkitTapHighlightColor: 'transparent', '&:active': dis ? {} : { transform: 'translateY(2px)', boxShadow: '0 2px 0 rgba(0,0,0,.5)' }, ...sx }}>
      {children}
    </Box>
  );
}

// 바닥·선반에 놓인 물건 하나(누르면 줍기) — 그림은 가방 아이콘과 같은 것. 둘레 1.3배까지 눌린다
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

// 요리 그림(가운데 원점, 폭 약 40) — 메뉴판과 접시 덮개 밑이 같은 그림
export function Dish({ id, x = 0, y = 0, s = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse rx="22" ry="7" fill="#f6f2e8" stroke="#8a8270" strokeWidth="1" />
      <ellipse rx="16" ry="4.6" fill="none" stroke="#c9a24a" strokeWidth=".8" />
      {id === 'soup' && <g><ellipse cy="-2" rx="13" ry="5" fill="#fff" stroke="#8a8270" /><ellipse cy="-3" rx="10.5" ry="3.4" fill="#e8962e" /><path d="M-4 -12 q2 -4 0 -7 M2 -12 q2 -4 0 -7" stroke="#bbb" strokeWidth="1.2" fill="none" /></g>}
      {id === 'fish' && <g><path d="M-14 -4 q10 -9 22 0 q-10 8 -22 0z" fill="#9ab0c0" stroke="#3a4a5a" /><path d="M8 -4 l8 -6 v12z" fill="#9ab0c0" stroke="#3a4a5a" /><circle cx="-9" cy="-5" r="1.3" fill="#111" /><path d="M-4 -7 v6 M0 -8 v8" stroke="#6a7a8a" strokeWidth=".8" /></g>}
      {id === 'meat' && <g><path d="M-13 -3 q-2 -8 8 -9 q12 -1 16 5 q2 7 -10 8 q-12 2 -14 -4z" fill="#8a3a24" stroke="#3a140a" /><path d="M-6 -6 l10 4 M-2 -9 l10 4" stroke="#c26a4a" strokeWidth="1.2" /><circle cx="12" cy="-2" r="2.4" fill="#3f8a3a" /></g>}
      {id === 'cake' && <g><path d="M-10 -2 v-10 l20 -4 v10z" fill="#f6e6c8" stroke="#8a6a4a" /><path d="M-10 -12 l20 -4" stroke="#f08ab8" strokeWidth="2.4" /><circle cx="6" cy="-19" r="3" fill="#c2392f" /><path d="M-10 -6 l20 -4" stroke="#8a4a2a" strokeWidth="1.2" /></g>}
    </g>
  );
}
