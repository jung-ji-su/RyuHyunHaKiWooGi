// 오스테리아 확대 화면 공용 조각(2026-12-21) — 버튼·물건 줍기·방마다 배경. 그림 틀·누르는 자리는 열차 테마(../train/zbits)와 같은 것을 쓴다.
// 정답 판정은 api.check(키, 입력)만. 화면에 사용법 설명은 쓰지 않는다.
import { Box } from '@mui/material';
import { font } from '../style';
import { Ground } from '../horror/zoomKit';
import { Bg } from '../park/zbg';
import { Hot } from '../train/zbits';
import { ITEMS } from './data';
import { ItemIcon } from './art';
import { buzz } from '../fx';

export { Z, Hot, Col, Shake, T } from '../train/zbits';

export const R1 = ({ fy = 300 }) => <Bg fy={fy} wall={{ kind: 'diamond', c: ['#1e3a2c', '#284a38'], wains: '#4a2e1c' }} floor={{ kind: 'checker', fc: ['#e8dcc4', '#2a1e1a'] }} />;
export const R2 = ({ fy = 300 }) => <Bg fy={fy} wall={{ kind: 'brick', c: ['#a8b4b0', '#e4ece8'] }} floor={{ kind: 'concrete' }} />;
export const R3 = ({ fy = 300 }) => <Bg fy={fy} wall={{ kind: 'diamond', c: ['#4a1418', '#5a1a1e'], wains: '#2a1410' }} floor={{ kind: 'checker', fc: ['#5a1a1e', '#3a0e12'] }} />;

// 흰 조리복 같은 버튼(빨간 테)
export function Btn({ children, onClick, label, dis, c = '#a8282e', w, h = 52, sx }) {
  return (
    <Box component="button" type="button" aria-label={label} disabled={dis} onClick={onClick}
      sx={{ minWidth: w ?? 56, height: h, px: '16px', borderRadius: '12px', border: '2px solid #f2e8cc', bgcolor: dis ? '#2a2420' : c, color: dis ? '#6a6050' : '#fbf6ea', fontFamily: font, fontWeight: 800, fontSize: '1.05rem', cursor: dis ? 'default' : 'pointer', boxShadow: dis ? 'none' : '0 4px 0 rgba(0,0,0,.5), inset 0 2px 0 rgba(255,255,255,.2)', WebkitTapHighlightColor: 'transparent', '&:active': dis ? {} : { transform: 'translateY(2px)', boxShadow: '0 2px 0 rgba(0,0,0,.5)' }, ...sx }}>
      {children}
    </Box>
  );
}

// 놓인 물건 하나(누르면 줍기) — 그림은 가방 아이콘과 같은 것. 둘레 1.3배까지 눌린다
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
