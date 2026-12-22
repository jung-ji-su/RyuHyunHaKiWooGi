// 부리부리랜드 쪽지·물건 크게 보기(2026-12-19) — 가방에서 누르거나 장치 위에 겹쳐 볼 때.
// 단서는 한눈에 무엇인지 알게: 영수증은 영수증, 지도는 지도, 스티커 사진은 사진, 악보는 악보 모양 그대로. 정답 글씨는 없다.
import { Box } from '@mui/material';
import { Paper } from '../widgets';
import { font, kidFont } from '../style';
import { ITEMS, RIDES, MAP_ROUTE, KIDS, SHEET, MANE, TAIL } from './data';
import { ItemIcon, RideIcon, HorseHead, SaddleMark, Randy, RandyDefs } from './art';
import { Z, Col, T } from './zbits';

// 1방: 구겨진 영수증(감열지) — 시각이 또렷하고 금액은 기름 얼룩에 번졌다
function ReceiptView() {
  const L = (y, a, b, o) => <g key={y} opacity={o}><T x={60} y={y} s={11} c="#2a2622" a="start" f="'Courier New',monospace">{a}</T>{b && <T x={240} y={y} s={11} c="#2a2622" a="end" f="'Courier New',monospace">{b}</T>}</g>;
  return (
    <Col>
      <Z vb="0 0 300 330" h="62vh">
        <path d="M46 10 h208 v300 l-10 8 l-10 -8 l-10 8 l-10 -8 l-10 8 l-10 -8 l-10 8 l-10 -8 l-10 8 l-10 -8 l-10 8 l-10 -8 l-10 8 l-10 -8 l-10 8 l-10 -8 l-10 8 l-10 -8 l-10 8 l-10 -8 l-8 6z" fill="#000" opacity=".4" transform="translate(5 7)" />
        <path d="M46 10 h208 v300 l-10 8 l-10 -8 l-10 8 l-10 -8 l-10 8 l-10 -8 l-10 8 l-10 -8 l-10 8 l-10 -8 l-10 8 l-10 -8 l-10 8 l-10 -8 l-10 8 l-10 -8 l-10 8 l-10 -8 l-10 8 l-10 -8 l-8 6z" fill="#f4f1e8" />
        {/* 구김 */}
        {[[60, 80, 240, 96], [52, 190, 250, 176], [70, 260, 230, 282]].map(([a, b, c, d], i) => <path key={i} d={`M${a} ${b} L${c} ${d}`} stroke="#c8c0aa" strokeWidth="1.4" opacity=".7" />)}
        <T x={150} y={40} s={16} c="#c2304a" w={900}>부리부리랜드</T>
        <T x={150} y={58} s={10} c="#555">매표소 · 정문 앞</T>
        <path d="M60 68 h180" stroke="#888" strokeDasharray="3 3" />
        {L(88, '1999.05.05 (수)')}
        <rect x="56" y="96" width="90" height="22" fill="#fff6a8" opacity=".75" />
        <T x={60} y={112} s={17} c="#111" a="start" f="'Courier New',monospace" w={900}>20:47</T>
        <path d="M60 124 h180" stroke="#888" strokeDasharray="3 3" />
        {L(146, '자유이용권', '×3')}
        {L(166, '할인', '')}
        <ellipse cx="200" cy="162" rx="40" ry="11" fill="#b89a5a" opacity=".55" /><ellipse cx="206" cy="160" rx="22" ry="6" fill="#8a6a2a" opacity=".35" />
        <path d="M60 182 h180" stroke="#888" />
        <T x={60} y={206} s={14} c="#111" a="start" w={900}>합계</T>
        <ellipse cx="196" cy="201" rx="52" ry="16" fill="#a8823c" opacity=".6" /><ellipse cx="190" cy="198" rx="30" ry="9" fill="#6a4a14" opacity=".45" />
        <T x={240} y={207} s={14} c="#3a2a10" a="end" w={900} o={0.18}>₩ ▓,▓▓▓</T>
        {L(236, '받은 돈', '')}
        <rect x="150" y="226" width="92" height="14" fill="#a8823c" opacity=".5" />
        <path d="M60 254 h180" stroke="#888" strokeDasharray="3 3" />
        <T x={150} y={276} s={11} c="#555">감사합니다! 또 놀러 오세요 ♪</T>
        <g transform="translate(150 296) scale(.6)"><path d="M-12 0 q-4 -16 4 -24 q4 8 2 16 M12 0 q4 -16 -4 -24 q-4 8 -2 16" fill="#f08ab8" /><circle r="12" fill="#f08ab8" /><circle cx="-4" cy="-2" r="1.6" fill="#222" /><circle cx="4" cy="-2" r="1.6" fill="#222" /></g>
      </Z>
    </Col>
  );
}

// 1방: 민지의 안내 지도 — 놀이기구 12개 + 크레파스로 그은 길(정문에서 시작)
const MAP_AT = { carousel: [150, 120], wheel: [250, 64], coaster: [62, 62], bumper: [250, 196], viking: [66, 214], teacup: [92, 154], mirror: [168, 54], ghost: [118, 254], train: [212, 252], drop: [30, 128], fountain: [204, 154], swing: [272, 130] };
// 크레파스 길: 들른 곳만 지나고 다른 놀이기구 그림은 비켜 간다. 들른 곳엔 동그라미
const MAP_PATH = 'M150 296 Q160 200 110 166 L133 130 M133 108 L80 74 M83 57 L147 50 M152 68 C60 90 48 150 60 192 M87 214 C120 206 170 214 196 238 M216 231 C222 200 240 176 238 140 Q238 110 246 86';
function MapView() {
  const [ex, ey] = MAP_AT[MAP_ROUTE.at(-1)];
  return (
    <Col>
      <Z vb="0 0 300 330" h="64vh">
        <path d="M8 18 l92 -10 l100 10 l92 -10 v300 l-92 10 l-100 -10 l-92 10z" fill="#000" opacity=".4" transform="translate(4 6)" />
        <path d="M8 18 l92 -10 l100 10 l92 -10 v300 l-92 10 l-100 -10 l-92 10z" fill="#f4e6b8" />
        <path d="M100 8 v300 M200 18 v300" stroke="#c8b078" strokeWidth="1.4" />
        {/* 길(산책로) */}
        <path d="M150 300 v-50 M40 230 q110 -20 220 0 M40 150 q110 -20 220 0 M60 80 q90 -30 190 0 M150 250 v-170" stroke="#e8d49a" strokeWidth="9" fill="none" strokeLinecap="round" />
        <T x={174} y={308} s={10} c="#7a6438">정문</T><path d="M140 300 h20 v8 h-20z" fill="#c25a84" />
        {/* 민지 크레파스 길(이름 글씨는 그 위에) */}
        <path d={MAP_PATH} stroke={KIDS.민지} strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" opacity=".85" strokeDasharray="9 6" />
        {MAP_ROUTE.map((id, i) => { const [x, y] = MAP_AT[id]; return <path key={id} d={`M${x + 4} ${y - 20} q-24 -3 -25 18 q0 22 22 22 q22 -1 20 -22 q-1 -17 -22 -19`} transform={`rotate(${i * 40} ${x} ${y})`} stroke={KIDS.민지} strokeWidth="3.2" fill="none" strokeLinecap="round" opacity=".85" />; })}
        <circle cx={ex + 24} cy={ey - 22} r="7" fill={KIDS.민지} /><path d={`M${ex + 24} ${ey - 15} q-3 8 -6 10`} stroke="#555" fill="none" />
        {RIDES.map((r) => { const [x, y] = MAP_AT[r.id]; return (
          <g key={r.id}>
            <circle cx={x} cy={y} r="15" fill="#fffaf0" stroke="#7a6438" strokeWidth="1.2" />
            <g transform={`translate(${x} ${y}) scale(.95)`}><RideIcon id={r.id} c="#3a3226" w={1.5} /></g>
            <T x={x} y={y + 25} s={8.6} c="#4a3e28">{r.name}</T>
          </g>
        ); })}
        <T x={42} y={296} s={15} c={KIDS.민지} f={kidFont}>민지 ♡</T>
        <T x={256} y={300} s={11} c="#7a2a2a" f={kidFont} o={0.75}>랜디랑</T>
      </Z>
    </Col>
  );
}

// 2방: 준호의 스티커 사진(네 칸) — 파란 모자, 마지막 칸엔 뒤에 랜디
function StickerView() {
  const face = (y, k) => (
    <g key={k} transform={`translate(150 ${y})`}>
      <rect x="-56" y="-34" width="112" height="68" fill={['#fde2ec', '#e2f0fd', '#fdf6d8', '#2a1a24'][k]} />
      {k === 3 && <g transform="translate(26 -40) scale(.36)"><Randy red /></g>}
      <circle cx="0" cy="6" r="22" fill="#f2cfa8" />
      <path d="M-24 -2 q4 -26 24 -26 q20 0 24 26z" fill={KIDS.준호} /><path d="M18 -4 h18 q2 4 -2 6 h-16z" fill="#1f4e9a" />
      <circle cx="-8" cy="8" r="2.4" fill="#222" /><circle cx="8" cy="8" r="2.4" fill="#222" /><path d={k === 3 ? 'M-6 18 q6 -4 12 0' : 'M-7 16 q7 6 14 0'} stroke="#7a2a2a" strokeWidth="2" fill="none" />
      {k === 1 && <path d="M30 20 l4 -14 l4 14 M38 20 l4 -14" stroke="#f2cfa8" strokeWidth="4" strokeLinecap="round" />}
    </g>
  );
  return (
    <Col>
      <Z vb="0 0 300 330" h="64vh">
        <RandyDefs />
        <rect x="84" y="4" width="132" height="322" rx="3" fill="#000" opacity=".4" transform="translate(4 6)" />
        <rect x="84" y="4" width="132" height="322" rx="3" fill="#fff" />
        {[48, 124, 200, 276].map((y, k) => face(y, k))}
        <T x={150} y={321} s={9} c="#c2304a" w={800}>준호 ★ 1999.5.5 부리부리랜드</T>
      </Z>
    </Col>
  );
}

// 3방: 서아의 크레파스 그림 — 서아의 말(몸은 색칠 안 함)
function DrawingView() {
  return (
    <Col>
      <Z vb="0 0 300 250" h="56vh">
        <rect x="14" y="10" width="272" height="226" fill="#000" opacity=".4" transform="translate(4 6)" />
        <rect x="14" y="10" width="272" height="226" fill="#fbf6e8" />
        <T x={150} y={38} s={20} c="#e07a2a" f={kidFont}>서아 말 ♡</T>
        {/* 말(몸은 연필 선만) */}
        <g stroke="#5a5a5a" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M80 150 q0 -40 50 -40 h50 q20 -30 40 -26 q14 4 10 22 l-14 6 q-2 26 -26 38 h-70 q-40 0 -40 0z" />
          <path d="M96 156 l-6 50 M124 158 l2 48 M180 156 l4 48 M206 150 l10 50" />
          <circle cx="226" cy="94" r="2.4" fill="#5a5a5a" />
        </g>
        {/* 갈기(노랑) */}
        <path d="M200 86 q-10 10 -12 30 M210 82 q-12 16 -10 34 M218 80 q-8 14 -4 30" stroke={MANE.yellow} strokeWidth="7" fill="none" strokeLinecap="round" />
        {/* 안장 ★ */}
        <path d="M126 110 h46 v20 h-46z" fill="#f4d2d2" stroke="#c22a3a" strokeWidth="2" /><g transform="translate(149 120)"><SaddleMark k="star" c="#c22a3a" s={1.2} /></g>
        {/* 꼬리(하양 크레파스 — 흰 종이라 테두리를 그어 놓음) */}
        <path d="M80 140 q-30 6 -36 40 q16 -10 28 -16" fill={TAIL.white} stroke="#9a9a9a" strokeWidth="1.6" />
        <T x={46} y={214} s={15} c="#7a7a7a" f={kidFont} a="start">꼬리 하양!</T>
        <T x={262} y={70} s={14} c="#c8a018" f={kidFont}>갈기 노랑</T>
        <T x={150} y={230} s={13} c="#8a8a8a" f={kidFont}>몸 색은… 랜디가 칠해 준대</T>
      </Z>
    </Col>
  );
}

// 3방: 랜디의 노래 악보 — 음표 머리가 말 머리(갈기 색 + 이마 무늬)
function SheetView() {
  return (
    <Col>
      <Z vb="0 0 300 230" h="54vh">
        <rect x="10" y="10" width="280" height="206" fill="#000" opacity=".4" transform="translate(4 6)" />
        <rect x="10" y="10" width="280" height="206" fill="#f4efe0" />
        <T x={150} y={40} s={17} c="#3a2a18" w={900}>♪ 랜디의 노래 ♪</T>
        <T x={150} y={58} s={11} c="#7a6a50" f={kidFont}>한 바퀴만 더, 한 바퀴만 더</T>
        {[0, 1, 2, 3, 4].map((k) => <rect key={k} x="24" y={98 + k * 14} width="252" height="1.2" fill="#3a2e20" />)}
        <path d="M30 88 q-10 30 6 50 q10 12 -2 30" stroke="#3a2e20" strokeWidth="2.4" fill="none" />
        {SHEET.map(([m, sd], i) => { const x = 66 + i * 38, y = [118, 104, 132, 112, 104, 118][i]; return (
          <g key={i}><path d={`M${x + 12} ${y - 2} v-38`} stroke="#3a2e20" strokeWidth="2" /><HorseHead mane={m} saddle={sd} x={x} y={y} /></g>
        ); })}
        <rect x="274" y="98" width="3" height="57" fill="#3a2e20" /><rect x="268" y="98" width="1.4" height="57" fill="#3a2e20" />
        <T x={150} y={200} s={11} c="#9a2a2a" f={kidFont} o={0.85}>— 랜디 작곡 —</T>
      </Z>
    </Col>
  );
}

export function ItemView({ id }) {
  const it = ITEMS[id];
  if (!it) return null;
  const V = { receipt: ReceiptView, map: MapView, sticker: StickerView, drawing: DrawingView, sheet: SheetView }[it.view];
  if (V) return <V />;
  if (it.doc) return <Paper pages={it.pages} kind={it.paper} title={it.title} />;
  return <Col><Box sx={{ width: 180, height: 180, filter: 'drop-shadow(6px 10px 6px rgba(0,0,0,.7))' }}><ItemIcon id={id} /></Box><Box sx={{ fontFamily: font, color: '#cbbcc8', fontWeight: 700 }}>{it.name}</Box></Col>;
}
