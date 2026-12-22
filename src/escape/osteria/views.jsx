// 오스테리아 쪽지·물건 크게 보기(2026-12-21) — 가방에서 누르거나 장치 위에 겹쳐 볼 때.
// 메뉴 카드(요리 그림·이름·가격), 멜란자네 레시피 카드(층 단면 그림 + 아래부터 번호). 정답 글씨는 없다.
import { Box } from '@mui/material';
import { Paper } from '../widgets';
import { font, kidFont } from '../style';
import { ITEMS, MENU } from './data';
import { ItemIcon } from './art';
import { Stain } from './zo';
import { Z, Col, T } from './zbits';

function MenuView() {
  return (
    <Col>
      <Z vb="0 0 300 360" h="62vh">
        <rect x="36" y="14" width="228" height="332" rx="6" fill="#000" opacity=".45" transform="translate(5 7)" />
        <rect x="36" y="14" width="228" height="332" rx="6" fill="#fbf6ea" stroke="#1e3a2c" strokeWidth="3" />
        <rect x="46" y="24" width="208" height="312" rx="3" fill="none" stroke="#c9a24a" strokeWidth="1.4" />
        <rect x="36" y="14" width="228" height="332" fill="url(#zk-paper)" opacity=".6" />
        <T x={150} y={60} s={24} c="#1e3a2c" w={900} f="'Noto Serif KR',serif">Menu</T>
        <T x={150} y={80} s={11} c="#8a6a4a">오늘의 메뉴 · 단위 천 원</T>
        {MENU.map((m, i) => (
          <g key={m.id}>
            <Stain id={m.id} x={86} y={120 + i * 56} s={0.75} />
            <T x={112} y={125 + i * 56} s={13} c="#2a1a10" a="start" w={800}>{m.name}</T>
            <T x={244} y={125 + i * 56} s={17} c="#a8282e" a="end" w={900} f="'Courier New',monospace">{m.price}.0</T>
            <path d={`M112 ${136 + i * 56} H244`} stroke="#c9a24a" strokeOpacity=".4" strokeDasharray="2 3" />
          </g>
        ))}
        <path d="M130 334 l20 -10 l20 10" stroke="#c2392f" strokeWidth="2" fill="none" />
      </Z>
    </Col>
  );
}

// 멜란자네 레시피: 층 단면(아래부터 ①②③④)
function RecipeView() {
  const L = [
    (y) => <g key="e">{[0, 1, 2, 3, 4].map((i) => <g key={i}><ellipse cx={92 + i * 30} cy={y + 12} rx="17" ry="10" fill="#5a2a4a" /><ellipse cx={92 + i * 30} cy={y + 11} rx="13" ry="7" fill="#efe2c0" /></g>)}</g>,
    (y) => <g key="t"><rect x="72" y={y} width="156" height="24" rx="5" fill="#c8322a" />{[0, 1, 2, 3, 4, 5].map((i) => <ellipse key={i} cx={86 + i * 26} cy={y + 12} rx="2.4" ry="1.6" fill="#f2d070" />)}</g>,
    (y) => <g key="c"><path d={`M72 ${y + 22} q6 -24 26 -18 q14 -10 30 0 q16 -8 30 0 q16 -10 30 0 q14 -4 18 18z`} fill="#f2d070" />{[96, 140, 186].map((x) => <circle key={x} cx={x} cy={y + 14} r="3" fill="#d8b040" />)}</g>,
    (y) => <g key="b">{[0, 1, 2].map((i) => <path key={i} d={`M${104 + i * 38} ${y + 20} q-18 -8 -6 -24 q18 4 6 24z`} fill="#3a9a3a" stroke="#1e5a1e" />)}</g>,
  ];
  return (
    <Col>
      <Z vb="0 0 300 340" h="60vh">
        <rect x="30" y="16" width="240" height="306" rx="6" fill="#000" opacity=".45" transform="translate(5 7)" />
        <rect x="30" y="16" width="240" height="306" rx="6" fill="#f4ecd8" stroke="#8a6a4a" strokeWidth="2" />
        <rect x="30" y="16" width="240" height="306" fill="url(#zk-paper)" opacity=".6" />
        <T x={150} y={54} s={20} c="#5a2a4a" w={900} f="'Noto Serif KR',serif">Melanzane</T>
        <T x={150} y={74} s={11} c="#8a6a4a">멜란자네 · 쌓는 순서</T>
        <path d="M64 270 h172 l-10 18 h-152z" fill="#f8f6f0" stroke="#9a948a" />
        {L.map((f, i) => f(240 - i * 40))}
        {[0, 1, 2, 3].map((i) => <g key={i}><circle cx="52" cy={252 - i * 40} r="11" fill="#5a2a4a" /><T x={52} y={257 - i * 40} s={13} c="#fbf6ea" w={900}>{i + 1}</T></g>)}
        <path d="M250 260 V100" stroke="#8a6a4a" strokeWidth="2" /><path d="M244 108 l6 -10 l6 10" stroke="#8a6a4a" strokeWidth="2" fill="none" />
        <T x={150} y={306} s={14} c="#8a6a4a" f={kidFont}>180° 오븐에서 노릇하게</T>
      </Z>
    </Col>
  );
}

export function ItemView({ id }) {
  const it = ITEMS[id];
  if (!it) return null;
  const V = { menu: MenuView, recipe: RecipeView }[it.view];
  if (V) return <V />;
  if (it.doc) return <Paper pages={it.pages} kind={it.paper} title={it.title} />;
  return <Col><Box sx={{ width: 180, height: 180, filter: 'drop-shadow(6px 10px 6px rgba(0,0,0,.7))' }}><ItemIcon id={id} /></Box><Box sx={{ fontFamily: font, color: '#e8dcc8', fontWeight: 700 }}>{it.name}</Box></Col>;
}
