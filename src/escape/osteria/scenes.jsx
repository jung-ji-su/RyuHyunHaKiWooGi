// 오스테리아 샘킴의 저주 방 그림(2026-12-21) — 장면 viewBox 360×480, 정면 한 점 투시(부리부리랜드 kit·geo를 같이 쓴다).
// 1방 홀: 주방 쪽 여닫이문(가운데)·셰프 사진 액자·와인 선반·화분·입간판 메뉴·예약대·식탁(자리 넷)·현하가 묶여 있던 의자
// 2방 주방: 룸으로 가는 문·향신료 선반·싱크대·주문서 꽂이·냉장고·오븐·가스레인지(소스 냄비)·가지 상자
// 3방 룸: 출구(EXIT)·예약판·셰프 초상화(뒤에 금고)·피아노·와인 수레·두 접시가 놓인 마지막 식탁
// 상태(flags)에 따라 열린 서랍·트러플 얹은 파스타·돌아가는 오븐 등을 바꿔 그린다. 누를 물건은 data-o로 표시(반짝임·윤곽 없음).
// 남은 시간 단계(stage 0~3)에 따라 문 유리 너머에 셰프 유령이 점점 또렷해진다. 방을 어둡게 하지 않는다. 피 표현 없음(소스·김만).
import { memo } from 'react';
import { pr } from '../park/geo';
import { Cube, FloorShadow, Shell, KitDefs, Lamp } from '../park/kit';
import { Chef, Dish, Tool } from './art';
import { MENU, GLASSES } from './data';

const fl = (run, k) => !!run.flags[k];
const KF = '@keyframes osFlame{0%,100%{transform:scale(1,1)}50%{transform:scale(.86,1.12)}}@keyframes osSteam{0%{transform:translateY(0);opacity:0}30%{opacity:.6}100%{transform:translateY(-16px);opacity:0}}@keyframes osBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-1.5px)}}';
const Svg = ({ children }) => (
  <svg viewBox="0 0 360 480" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" style={{ display: 'block' }}>
    <style>{KF}</style><KitDefs />
    <defs>
      <radialGradient id="os-warm" cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#ffd890" stopOpacity=".45" /><stop offset=".5" stopColor="#ffb85a" stopOpacity=".14" /><stop offset="1" stopColor="#ffb85a" stopOpacity="0" /></radialGradient>
      <radialGradient id="os-cool" cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#d8f0ff" stopOpacity=".35" /><stop offset="1" stopColor="#d8f0ff" stopOpacity="0" /></radialGradient>
      <pattern id="os-damask" width="24" height="30" patternUnits="userSpaceOnUse"><rect width="24" height="30" fill="#1e3a2c" /><path d="M12 4 q6 6 0 11 q-6 -5 0 -11z M12 15 q5 5 0 11 q-5 -6 0 -11z" fill="#284a38" /><circle cx="0" cy="15" r="2" fill="#284a38" /><circle cx="24" cy="15" r="2" fill="#284a38" /></pattern>
      <pattern id="os-tile" width="16" height="9" patternUnits="userSpaceOnUse"><rect width="16" height="9" fill="#c8d4d0" /><rect x=".6" y=".6" width="14.8" height="7.8" rx="1" fill="#e4ece8" /></pattern>
      <pattern id="os-tile2" width="12" height="7" patternUnits="userSpaceOnUse"><rect width="12" height="7" fill="#a8b4b0" /><rect x=".5" y=".5" width="11" height="6" rx="1" fill="#c4d0cc" /></pattern>
      <pattern id="os-red" width="20" height="26" patternUnits="userSpaceOnUse"><rect width="20" height="26" fill="#4a1418" /><path d="M10 3 l4 10 l-4 10 l-4 -10z" fill="#561a1e" /></pattern>
    </defs>
    {children}
  </svg>
);
const Txt = ({ x, y, s = 8, c = '#2a1a14', w = 700, a = 'middle', children, o = 1, f = "'Noto Sans KR',sans-serif" }) => <text x={x} y={y} fontSize={s} fill={c} fontWeight={w} textAnchor={a} opacity={o} fontFamily={f}>{children}</text>;
// 촛불 하나(심지 위 불꽃이 일렁임)
const Candle = ({ x, y, h = 12, w = 3.4, reduce }) => (
  <g pointerEvents="none">
    <circle cx={x} cy={y - h - 3} r="16" fill="url(#os-warm)" />
    <rect x={x - w / 2} y={y - h} width={w} height={h} fill="#f6efe0" stroke="#b8ac94" strokeWidth=".4" />
    <ellipse cx={x} cy={y - h - 3} rx="1.8" ry="3.4" fill="#ffd36a" style={reduce ? undefined : { transformOrigin: `${x}px ${y - h}px`, animation: 'osFlame .9s ease-in-out infinite' }} />
  </g>
);
// 문 유리 너머 셰프 유령(남은 시간이 줄수록 또렷하게)
function Peek({ x, y, w, h, stage, reduce, id }) {
  if (stage < 1) return null;
  const o = [0, 0.25, 0.55, 0.9][stage];
  return (
    <g pointerEvents="none">
      <clipPath id={id}><rect x={x} y={y} width={w} height={h} rx={Math.min(w, h) / 2} /></clipPath>
      <g clipPath={`url(#${id})`} opacity={o}>
        <svg x={x - w * 0.15} y={y - h * 0.1} width={w * 1.3} height={h * 2.6} viewBox="0 0 100 200"><Chef fork={stage >= 2} red={stage >= 3} reduce={reduce} /></svg>
      </g>
    </g>
  );
}
// 김(냄비·접시 위)
const Steam = ({ x, y, n = 3, reduce }) => (reduce ? null : (
  <g pointerEvents="none">{Array.from({ length: n }, (_, i) => <path key={i} d={`M${x - 6 + i * 6} ${y} q-3 -5 0 -9 q3 -4 0 -8`} stroke="#fff" strokeOpacity=".5" strokeWidth="1.4" fill="none" style={{ animation: `osSteam ${1.8 + i * 0.3}s ease-out ${i * 0.5}s infinite` }} />)}</g>
));

// ═══════════════ 1방: 홀 ═══════════════
export const Room1 = memo(function Room1({ run, reduce, stage = 0 }) {
  const exit = fl(run, 'o1.exit'), podium = fl(run, 'o1.podium');
  const memoGone = run.docs.includes('o1_memo'), tied = !fl(run, 'o1.rope') && !memoGone;
  return (
    <Svg>
      <Shell id="o1" wallB="url(#os-damask)" wallL="#1a3226" wallR="#183022" ceil="#0e0a08" fc={['#e8dcc4', '#2a1e1a']} wainscot="#4a2e1c" />
      <Lamp x={180} y={-6} len={24} r={96} c="#c9a24a" reduce={reduce} />
      {/* 셰프 사진 액자(안쪽 벽 왼쪽) */}
      <g data-o="frame">
        {(() => { const [x0, y0] = pr(-96, 176, 1), [x1, y1] = pr(-52, 104, 1), w = x1 - x0, h = y1 - y0; return (
          <g>
            <rect x={x0 + 2} y={y0 + 3} width={w} height={h} fill="#000" opacity=".4" />
            <rect x={x0} y={y0} width={w} height={h} fill="#c9a24a" stroke="#5a3a10" />
            <rect x={x0 + 4} y={y0 + 4} width={w - 8} height={h - 12} fill="#2a2420" />
            <svg x={x0 + 6} y={y0 + 4} width={w - 12} height={h - 10} viewBox="10 0 80 110" preserveAspectRatio="xMidYMin slice"><Chef fork={false} reduce /></svg>
            <rect x={x0 + 6} y={y0 + h - 8} width={w - 12} height="5" fill="#f2e8cc" />
          </g>
        ); })()}
      </g>
      {/* 와인 선반(안쪽 벽 오른쪽) */}
      <g data-o="wine">
        <Cube X0={52} X1={102} Y0={0} Y1={140} D0={0.97} D1={1} c="#3a2214" tex="pk-wood" grime={false}
          face={({ w }) => <g>{[0, 1, 2, 3, 4].map((r) => <g key={r}><rect x="2" y={6 + r * 27} width={w - 4} height="2" fill="#1e120a" />{[0, 1, 2, 3].map((c) => <g key={c}><circle cx={8 + c * 11.5} cy={18 + r * 27} r="4.6" fill={['#3a0e14', '#1e3a1e', '#3a0e14', '#4a3a10'][(r + c) % 4]} stroke="#000" strokeWidth=".6" /><circle cx={7 + c * 11.5} cy={17 + r * 27} r="1.2" fill="#fff" opacity=".35" /></g>)}</g>)}</g>} />
      </g>
      {/* 주방 쪽 여닫이문(출구) */}
      <g data-o="door">
        {(() => { const [x0, y0] = pr(-32, 150, 1), [x1, y1] = pr(32, 0, 1), w = x1 - x0, h = y1 - y0, hw = w / 2, sw = exit ? hw * 0.32 : hw; return (
          <g>
            <rect x={x0 - 3} y={y0 - 3} width={w + 6} height={h + 3} fill="#1a0e08" />
            <rect x={x0} y={y0} width={w} height={h} fill="#0a0604" />
            {exit && <rect x={x0} y={y0} width={w} height={h} fill="url(#os-warm)" />}
            {[0, 1].map((i) => { const lx = i ? x1 - sw : x0; return (
              <g key={i}>
                <rect x={lx} y={y0} width={sw} height={h} fill="#7a4a2a" stroke="#2a1a10" strokeWidth="1.2" style={{ transition: 'width .6s, x .6s' }} />
                <rect x={lx} y={y0} width={sw} height={h} fill="url(#pk-wood)" />
                {!exit && <g><circle cx={lx + hw / 2} cy={y0 + 30} r="9" fill="#0c0e10" stroke="#c9a24a" strokeWidth="1.6" /><Peek x={lx + hw / 2 - 9} y={y0 + 21} w={18} h={18} stage={stage} reduce={reduce} id={`o1pk${i}`} /><circle cx={lx + hw / 2} cy={y0 + 30} r="9" fill="url(#pk-glass)" /><rect x={lx + 4} y={y0 + h * 0.55} width={hw - 8} height="5" fill="#c9a24a" opacity=".85" /></g>}
              </g>
            ); })}
            {!exit && <g><rect x={x0 + w / 2 - 20} y={y0 - 13} width="40" height="10" rx="2" fill="#1e2a22" stroke="#c9a24a" strokeWidth=".8" /><Txt x={x0 + w / 2} y={y0 - 5.4} s={6} c="#f2e8cc">STAFF ONLY</Txt><rect x={x1 + 3} y={y0 + h * 0.45} width="7" height="12" rx="1.5" fill="#2a2a30" stroke="#555" strokeWidth=".6" /><circle cx={x1 + 6.5} cy={y0 + h * 0.45 + 3} r="1.3" fill={exit ? '#4aff7a' : '#ff4a3a'} /></g>}
          </g>
        ); })()}
      </g>
      {/* 입간판 메뉴(왼쪽, 예약대 뒤) */}
      <g data-o="menu">
        <FloorShadow X={-80} D={0.8} rx={18} />
        {(() => { const a = pr(-98, 0, 0.8), b = pr(-62, 0, 0.8), tl = pr(-100, 112, 0.8), br = pr(-60, 58, 0.8); const w = br[0] - tl[0], h = br[1] - tl[1]; return (
          <g>
            <path d={`M${a[0] + 4} ${a[1]} L${tl[0] + 6} ${tl[1]} M${b[0] - 4} ${b[1]} L${br[0] - 6} ${tl[1]}`} stroke="#5a3a20" strokeWidth="3" />
            <rect x={tl[0]} y={tl[1]} width={w} height={h} rx="2" fill="#7a4a2a" />
            <rect x={tl[0] + 3} y={tl[1] + 3} width={w - 6} height={h - 6} fill="#1e2a22" />
            {!run.docs.includes('o1_menu') ? (
              <g><Txt x={tl[0] + w / 2} y={tl[1] + 13} s={7} c="#f2e8cc">MENU</Txt>{MENU.map((m, i) => <g key={m.id}><rect x={tl[0] + 7} y={tl[1] + 19 + i * 8} width={w * 0.5} height="2" fill="#e8e0c8" opacity=".75" /><rect x={tl[0] + w - 15} y={tl[1] + 19 + i * 8} width="8" height="2" fill="#f2c84a" opacity=".8" /></g>)}</g>
            ) : <path d={`M${tl[0] + 8} ${tl[1] + 14} h${w - 16} M${tl[0] + 8} ${tl[1] + 26} h${w - 22}`} stroke="#e8e0c8" strokeOpacity=".25" strokeWidth="2" />}
          </g>
        ); })()}
      </g>
      {/* 예약대(왼쪽 앞) */}
      <g data-o="podium">
        <FloorShadow X={-68} D={0.53} rx={30} />
        <Cube X0={-88} X1={-48} Y0={0} Y1={92} D0={0.5} D1={0.58} c="#4a2a18" tex="pk-wood" topC="#6a3e24"
          face={({ w, h }) => <g><rect x="4" y="6" width={w - 8} height="16" rx="1" fill={podium ? '#1a0e08' : '#5a3420'} stroke="#2a1a10" />{!podium && <rect x={w / 2 - 6} y="11" width="12" height="7" rx="1" fill="#c9a24a" />}<rect x="4" y="28" width={w - 8} height={h - 36} fill="#3a2014" /><Txt x={w / 2} y={h * 0.6} s={6.6} c="#c9a24a">RISERVATO</Txt></g>} />
        {(() => { const [x, y] = pr(-68, 92, 0.54); return <g><rect x={x - 12} y={y - 6} width="18" height="10" fill="#5a1a22" stroke="#2a0a0e" transform={`rotate(-6 ${x} ${y})`} /><rect x={x + 9} y={y - 10} width="2" height="10" fill="#d8b860" /><circle cx={x + 10} cy={y - 11} r="3" fill="#d8b860" /></g>; })()}
      </g>
      {/* 식탁(오른쪽) — 흰 식탁보, 자리 넷 */}
      <g data-o="table">
        <FloorShadow X={66} D={0.68} rx={50} />
        <Cube X0={30} X1={102} Y0={0} Y1={70} D0={0.6} D1={0.78} c="#f2eee4" topC="#fbf9f4" grime={false}
          face={({ w, h }) => <g><path d={`M0 0 h${w} v${h * 0.42} q-${w / 8} 6 -${w / 4} 0 q-${w / 8} 6 -${w / 4} 0 q-${w / 8} 6 -${w / 4} 0 q-${w / 8} 6 -${w / 4} 0z`} fill="#e8e2d4" /><rect x="0" y={h * 0.42} width={w} height={h * 0.58} fill="#1a1410" opacity=".85" /><rect x={w * 0.1} y={h * 0.42} width="4" height={h * 0.58} fill="#3a2414" /><rect x={w * 0.85} y={h * 0.42} width="4" height={h * 0.58} fill="#3a2414" /></g>} />
        {[[44, 0.64], [88, 0.64], [44, 0.74], [88, 0.74]].map(([X, D], i) => { const [x, y] = pr(X, 70, D); return <g key={i}><ellipse cx={x} cy={y} rx={9 / D * 0.6} ry={3 / D * 0.6} fill="#fff" stroke="#b8b2a4" strokeWidth=".5" /><path d={`M${x - 3} ${y - 1} l3 -4 l3 4z`} fill="#c8ccd4" stroke="#7a808c" strokeWidth=".4" /></g>; })}
        {(() => { const [x, y] = pr(66, 70, 0.7); return <Candle x={x} y={y} h={14} reduce={reduce} />; })()}
      </g>
      {/* 화분(오른쪽 앞) */}
      <g data-o="plant">
        <FloorShadow X={70} D={0.49} rx={14} />
        <Cube X0={60} X1={80} Y0={0} Y1={26} D0={0.48} D1={0.52} c="#b85a3a" grime={false} />
        {(() => { const [x, y] = pr(70, 26, 0.5); return <g style={reduce ? undefined : { transformOrigin: `${x}px ${y}px`, animation: 'osBob 4s ease-in-out infinite' }}>{[-20, -10, 6, 16, -26, 24].map((a, i) => <path key={i} d={`M${x} ${y} q${a * 0.4} -30 ${a} -${50 + (i % 3) * 12}`} stroke="#2a6a3a" strokeWidth="3" fill="none" />)}{[-20, 0, 18].map((a) => <ellipse key={a} cx={x + a} cy={y - 50} rx="6" ry="10" fill="#3a8a4a" transform={`rotate(${a} ${x + a} ${y - 50})`} />)}</g>; })()}
      </g>
      {/* 묶여 있던 의자(가운데 앞) */}
      <g data-o="chair">
        <FloorShadow X={0} D={0.47} rx={30} />
        <Cube X0={-22} X1={22} Y0={40} Y1={80} D0={0.5} D1={0.515} c="#5a3420" tex="pk-wood"
          face={({ w, h }) => <g><rect x="5" y="5" width={w - 10} height={h - 10} rx="3" fill="#8a2a32" /><rect x="5" y="5" width={w - 10} height={h - 10} rx="3" fill="url(#pk-wood)" opacity=".3" /></g>} />
        <Cube X0={-22} X1={22} Y0={32} Y1={40} D0={0.44} D1={0.5} c="#5a3420" topC="#9a3038" tex="pk-wood" />
        {[[-20, 0.445], [17, 0.445], [-20, 0.49], [17, 0.49]].map(([X, D]) => <Cube key={X + '_' + D} X0={X} X1={X + 3} Y0={0} Y1={32} D0={D} D1={D + 0.01} c="#3a2014" grime={false} />)}
        {/* 밧줄(묶여 있음 → 풀림) */}
        {tied && (() => { const [x0, y0] = pr(-22, 74, 0.5), [x1, y1] = pr(22, 48, 0.5), [x2, y2] = pr(22, 38, 0.44), [x3] = pr(-22, 38, 0.44), W = [`M${x0} ${y0} L${x1} ${y1}`, `M${x1} ${y0} L${x0} ${y1}`, `M${x0} ${(y0 + y1) / 2} H${x1}`, `M${x3} ${y2 + 4} H${x2}`]; return <g>{W.map((p) => <g key={p}><path d={p} stroke="#c8a870" strokeWidth="4" strokeLinecap="round" /><path d={p} stroke="#8a6a3a" strokeWidth=".9" strokeDasharray="2 2" /></g>)}<ellipse cx="180" cy={(y0 + y1) / 2} rx="6" ry="5" fill="#c8a870" stroke="#6a4a20" /></g>; })()}
        {!tied && (() => { const [x, y] = pr(-10, 40, 0.45), [x2, y2] = pr(24, 70, 0.5), [x3, y3] = pr(-30, 0, 0.45); return <g><path d={`M${x2} ${y2} q12 20 -2 40 q-10 16 6 30`} stroke="#c8a870" strokeWidth="3" fill="none" strokeLinecap="round" /><path d={`M${x - 20} ${y} q-14 30 ${x3 - x + 10} ${y3 - y}`} stroke="#c8a870" strokeWidth="3" fill="none" strokeLinecap="round" /><path d={`M${x2} ${y2} q12 20 -2 40 q-10 16 6 30`} stroke="#8a6a3a" strokeWidth=".8" strokeDasharray="2 2" fill="none" /></g>; })()}
        {!memoGone && !tied && (() => { const [x, y] = pr(6, 40, 0.47); return <rect x={x - 7} y={y - 4} width="13" height="9" fill="#f2ecd4" stroke="#6a5a3a" strokeWidth=".5" transform={`rotate(12 ${x} ${y})`} />; })()}
      </g>
      <rect width="360" height="480" fill="url(#pk-vig)" pointerEvents="none" />
    </Svg>
  );
});

// ═══════════════ 2방: 주방 ═══════════════
export const Room2 = memo(function Room2({ run, reduce, stage = 0 }) {
  const fridge = fl(run, 'o2.fridge'), pasta = fl(run, 'o2.pasta'), oven = fl(run, 'o2.oven'), exit = fl(run, 'o2.exit');
  const orderGone = run.docs.includes('o2_order');
  return (
    <Svg>
      <Shell id="o2" wallB="url(#os-tile)" wallL="url(#os-tile2)" wallR="#b8c4c0" ceil="#14181a" floor="concrete" wainscot="#2a3a36" />
      <Lamp x={120} y={-6} len={20} r={70} c="#6a7a78" reduce={reduce} />
      <Lamp x={240} y={-6} len={20} r={70} c="#6a7a78" reduce={reduce} />
      {/* 향신료 선반(안쪽 벽 왼쪽 위) */}
      <g data-o="rack">
        {(() => { const [x0, y0] = pr(-92, 150, 1), [x1] = pr(-37, 150, 1), w = x1 - x0; return (
          <g>
            {[0, 1].map((r) => <g key={r}><rect x={x0} y={y0 + r * 22} width={w} height="3" fill="#5a3a20" />{['#c2392f', '#d9a62e', '#3a8a3a', '#7a5a3a', '#e8e0c8'].map((c, i) => <g key={i}><rect x={x0 + 3 + i * (w / 5)} y={y0 + r * 22 - 14} width="8" height="14" rx="1.5" fill="#f0f4f2" opacity=".55" stroke="#7a8a88" strokeWidth=".5" /><rect x={x0 + 4 + i * (w / 5)} y={y0 + r * 22 - 9} width="6" height="9" fill={[c, '#5a3a20', '#e8d070', '#3a6a3a', '#c2392f'][(i + r * 2) % 5]} /><rect x={x0 + 3 + i * (w / 5)} y={y0 + r * 22 - 16} width="8" height="3" fill="#2a2a2a" /></g>)}</g>)}
          </g>
        ); })()}
      </g>
      {/* 싱크대(안쪽 벽 왼쪽) */}
      <g data-o="sink">
        <Cube X0={-92} X1={-36} Y0={0} Y1={76} D0={0.9} D1={1} c="#9aa4a4" tex={null}
          face={({ w, h }) => <g><rect x="3" y="12" width={w / 2 - 5} height={h - 16} fill="#7a8484" stroke="#4a5454" /><rect x={w / 2 + 2} y="12" width={w / 2 - 5} height={h - 16} fill="#7a8484" stroke="#4a5454" /><rect x="0" y="0" width={w} height="8" fill="#c8d0d0" /></g>} />
        {(() => { const [x, y] = pr(-60, 76, 0.97); return <g><path d={`M${x} ${y} v-16 q0 -6 8 -6 h4 v4`} stroke="#c8d0d0" strokeWidth="3" fill="none" />{[0, 1, 2].map((i) => <ellipse key={i} cx={x - 14 + i * 3} cy={y - 2 - i * 3} rx="11" ry="3" fill="#f2f0ea" stroke="#8a847a" strokeWidth=".5" />)}</g>; })()}
      </g>
      {/* 룸으로 가는 문(출구) */}
      <g data-o="door">
        {(() => { const [x0, y0] = pr(-28, 150, 1), [x1, y1] = pr(28, 0, 1), w = x1 - x0, h = y1 - y0; return (
          <g>
            <rect x={x0 - 3} y={y0 - 3} width={w + 6} height={h + 3} fill="#2a1a10" />
            <rect x={x0} y={y0} width={w} height={h} fill="#0a0604" />
            {exit ? <g><rect x={x0} y={y0} width={w} height={h} fill="url(#os-warm)" /><rect x={x0} y={y0} width={w * 0.22} height={h} fill="#5a1a22" /></g> : (
              <g>
                <rect x={x0} y={y0} width={w} height={h} fill="#5a1a22" stroke="#2a0a0e" />
                <rect x={x0 + 8} y={y0 + 10} width={w - 16} height={h * 0.32} rx="12" fill="#0c0a0a" stroke="#c9a24a" strokeWidth="1.2" />
                <Peek x={x0 + 8} y={y0 + 10} w={w - 16} h={h * 0.32} stage={stage} reduce={reduce} id="o2pk" />
                <rect x={x0 + 8} y={y0 + 10} width={w - 16} height={h * 0.32} rx="12" fill="url(#pk-glass)" />
                <Txt x={x0 + w / 2} y={y0 + h * 0.52} s={6.4} c="#f2d488">PRIVATO</Txt>
                <circle cx={x0 + w - 8} cy={y0 + h * 0.6} r="3" fill="#c9a24a" />
              </g>
            )}
            {/* 주문 완료 종 받침(문 옆) */}
            {(() => { const [bx, by] = pr(36, 60, 1); return <g><rect x={bx - 1} y={by} width="16" height="4" fill="#5a3a20" /><path d={`M${bx + 1} ${by} q6 -12 12 0z`} fill={fl(run, 'o2.bell') ? '#f2d488' : '#c9a24a'} stroke="#6a4a10" strokeWidth=".6" /><circle cx={bx + 7} cy={by - 9} r="1.4" fill="#6a4a10" /></g>; })()}
          </g>
        ); })()}
      </g>
      {/* 주문서 꽂이(안쪽 벽 오른쪽) */}
      <g data-o="rail">
        {(() => { const [x0, y0] = pr(46, 156, 1), [x1] = pr(104, 156, 1), w = x1 - x0; return (
          <g>
            <rect x={x0} y={y0} width={w} height="4" rx="1" fill="#c8d0d0" stroke="#5a6464" strokeWidth=".6" />
            {[0, 1, 2].map((i) => (i === 1 && orderGone ? null : <g key={i} transform={`rotate(${(i - 1) * 3} ${x0 + 8 + i * 18} ${y0})`}><path d={`M${x0 + 3 + i * 18} ${y0 + 4} h12 v${i === 1 ? 26 : 20} l-2 -2 l-2 2 l-2 -2 l-2 2 l-2 -2 l-2 2z`} fill="#fbf8ee" stroke="#8a847a" strokeWidth=".5" />{[8, 12, 16].map((d) => <rect key={d} x={x0 + 5 + i * 18} y={y0 + d} width="8" height="1.2" fill="#6a6458" />)}{i === 1 && <rect x={x0 + 5 + i * 18} y={y0 + 21} width="8" height="1.4" fill="#c2392f" />}</g>))}
            {/* 데우는 등 */}
            <path d={`M${x0 + 2} ${y0 - 12} h${w - 4} l-4 6 h-${w - 12}z`} fill="#3a3e40" />
            <rect x={x0 + 8} y={y0 - 6} width={w - 16} height="2" fill="#ff8a4a" opacity=".7" />
          </g>
        ); })()}
      </g>
      {/* 냉장고(왼쪽 벽) */}
      <g data-o="fridge">
        <FloorShadow X={-91} D={0.78} rx={23} />
        <Cube X0={-108} X1={-76} Y0={0} Y1={186} D0={0.7} D1={0.88} c="#d8dcdc" tex={null}
          face={({ w, h }) => <g>
            {fridge ? <g><rect x="2" y="2" width={w - 4} height={h - 4} fill="#eef4f6" /><rect x="2" y="2" width={w - 4} height={h - 4} fill="url(#os-cool)" />{[0.3, 0.55, 0.8].map((t) => <rect key={t} x="3" y={h * t} width={w - 6} height="2" fill="#b8c8cc" />)}<ellipse cx={w * 0.3} cy={h * 0.52} rx="6" ry="3" fill="#5a2a4a" /><circle cx={w * 0.7} cy={h * 0.25} r="4" fill="#c2392f" /><rect x={w * 0.2} y={h * 0.68} width="9" height="8" fill="#f2d070" /></g> : <g><rect x="2" y="2" width={w - 4} height={h * 0.32} fill="#e4e8e8" stroke="#9aa0a0" strokeWidth=".8" /><rect x="2" y={h * 0.34} width={w - 4} height={h * 0.64} fill="#e4e8e8" stroke="#9aa0a0" strokeWidth=".8" /><rect x={w - 7} y={h * 0.4} width="3" height={h * 0.2} rx="1.4" fill="#8a9090" /><rect x={w - 7} y={h * 0.1} width="3" height={h * 0.14} rx="1.4" fill="#8a9090" /><circle cx={w * 0.35} cy={h * 0.5} r="5" fill="#3a3e40" stroke="#c9a24a" strokeWidth="1" />{[[0.25, 0.16, '#c2392f'], [0.5, 0.2, '#3a8a3a']].map(([a, b, c]) => <circle key={a} cx={w * a} cy={h * b} r="2.6" fill={c} />)}<rect x={w * 0.2} y={h * 0.62} width="12" height="9" fill="#fbf8ee" transform={`rotate(-8 ${w * 0.2} ${h * 0.62})`} /></g>}
          </g>} />
      </g>
      {/* 오븐(오른쪽 벽) */}
      <g data-o="oven">
        <Cube X0={70} X1={108} Y0={0} Y1={98} D0={0.72} D1={0.9} c="#3a3e40" tex={null}
          face={({ w, h }) => <g><rect x="3" y="6" width={w - 6} height="8" fill="#1e2224" />{[0.3, 0.6].map((t) => <circle key={t} cx={w * t} cy="10" r="2.6" fill="#c8d0d0" />)}<rect x="4" y="20" width={w - 8} height={h * 0.5} rx="2" fill={oven ? '#ff9a3a' : '#120e0c'} stroke="#8a9090" />{oven && <g><rect x="8" y={20 + h * 0.3} width={w - 16} height={h * 0.14} fill="#5a2a4a" /><rect x="8" y={20 + h * 0.26} width={w - 16} height={h * 0.05} fill="#d83a2a" /></g>}<rect x="4" y="20" width={w - 8} height={h * 0.5} rx="2" fill="url(#pk-glass)" /><rect x="6" y="15" width={w - 12} height="3" rx="1.4" fill="#c8d0d0" /><rect x="4" y={h * 0.78} width={w - 8} height={h * 0.18} fill="#2a2e30" /></g>} />
        {oven && (() => { const [x, y] = pr(89, 60, 0.72); return <circle cx={x} cy={y} r="40" fill="url(#os-warm)" pointerEvents="none" />; })()}
      </g>
      {/* 가스레인지 + 소스 냄비 + 파스타 팬(오른쪽 앞) */}
      <g data-o="stove">
        <FloorShadow X={22} D={0.56} rx={36} />
        <Cube X0={-6} X1={50} Y0={0} Y1={78} D0={0.5} D1={0.62} c="#8a9494" tex={null} topC="#2a2e30"
          face={({ w, h }) => <g><rect x="0" y="0" width={w} height="10" fill="#c8d0d0" />{[0.2, 0.4, 0.6, 0.8].map((t) => <circle key={t} cx={w * t} cy="5" r="2.4" fill="#2a2e30" />)}<rect x="4" y="16" width={w - 8} height={h - 22} fill="#6a7474" stroke="#4a5454" /><rect x={w / 2 - 10} y="19" width="20" height="3" rx="1.4" fill="#c8d0d0" /></g>} />
        {(() => { const [x, y] = pr(8, 78, 0.57), [px, py] = pr(34, 78, 0.55); return (
          <g>
            <circle cx={x} cy={y + 2} r="9" fill="#3a5aff" opacity=".35" />
            <path d={`M${x - 14} ${y} v-16 h28 v16z`} fill="#9aa0a8" stroke="#4a5054" />
            <ellipse cx={x} cy={y - 16} rx="14" ry="4" fill="#c2392f" />
            {!reduce && [0, 1, 2].map((i) => <circle key={i} cx={x - 6 + i * 6} cy={y - 16} r="1.6" fill="#e85a3a"><animate attributeName="r" values="0;2;0" dur={`${0.9 + i * 0.3}s`} repeatCount="indefinite" /></circle>)}
            <Steam x={x} y={y - 20} reduce={reduce} />
            <path d={`M${px - 13} ${py - 3} q13 8 26 0`} fill="#2a2e30" stroke="#111" /><path d={`M${px + 13} ${py - 3} h14`} stroke="#2a2e30" strokeWidth="3" />
            <ellipse cx={px} cy={py - 3} rx="13" ry="4" fill={pasta ? '#f0d896' : '#e8dcb0'} />
            {pasta && [[-5, -4], [2, -5], [6, -2], [-2, -2]].map(([a, b]) => <path key={a} d={`M${px + a - 1.8} ${py + b} l1.8 -1 l1.8 1 l-1.8 1z`} fill="#2a1e18" />)}
            {pasta && <Steam x={px} y={py - 8} n={2} reduce={reduce} />}
          </g>
        ); })()}
      </g>
      {/* 가지 상자(왼쪽 앞 바닥) */}
      <g data-o="crate">
        <FloorShadow X={-56} D={0.5} rx={34} />
        <Cube X0={-84} X1={-30} Y0={0} Y1={34} D0={0.46} D1={0.56} c="#b8945a" tex="pk-wood" topC="#2a1a10"
          face={({ w, h }) => <g>{[0.33, 0.66].map((t) => <rect key={t} x="0" y={h * t} width={w} height="2" fill="#7a5a30" />)}<rect x={w / 2 - 14} y={h * 0.38} width="28" height="9" fill="#f2e8cc" opacity=".85" /><Txt x={w / 2} y={h * 0.38 + 7} s={6.4} c="#5a2a4a">MELANZANE</Txt></g>} />
        {!run.docs.includes('o2_recipe') && [[-74, 0.5], [-62, 0.52], [-50, 0.5], [-40, 0.53], [-68, 0.54], [-46, 0.55]].map(([X, D], i) => { const [x, y] = pr(X, 36, D); return <g key={i} transform={`rotate(${(i % 3 - 1) * 24} ${x} ${y})`}><ellipse cx={x} cy={y} rx="9" ry="5" fill="#5a2a4a" stroke="#2a0e22" strokeWidth=".6" /><path d={`M${x + 7} ${y - 2} l5 -2 l-1 4z`} fill="#3a7a3a" /><ellipse cx={x - 3} cy={y - 2} rx="3" ry="1.2" fill="#fff" opacity=".25" /></g>; })}
        {run.docs.includes('o2_recipe') && (() => { const [x, y] = pr(-40, 34, 0.48); return [0, 1, 2].map((i) => <ellipse key={i} cx={x - 18 + i * 14} cy={y + 30 + (i % 2) * 3} rx="9" ry="5" fill="#5a2a4a" stroke="#2a0e22" strokeWidth=".6" />); })()}
      </g>
      <rect width="360" height="480" fill="url(#pk-vig)" pointerEvents="none" />
    </Svg>
  );
});

// ═══════════════ 3방: 룸 ═══════════════
export const Room3 = memo(function Room3({ run, reduce, stage = 0 }) {
  const clock = fl(run, 'o3.clock'), safe = fl(run, 'o3.safe'), exit = fl(run, 'o3.exit'), lifted = fl(run, 'o3.lifted');
  const billGone = run.docs.includes('o3_bill');
  return (
    <Svg>
      <Shell id="o3" wallB="url(#os-red)" wallL="#3a0e12" wallR="#360c10" ceil="#0c0606" fc={['#5a1a1e', '#3a0e12']} wainscot="#2a1410" />
      {/* 출구 */}
      <g data-o="door">
        {(() => { const [x0, y0] = pr(-30, 156, 1), [x1, y1] = pr(30, 0, 1), w = x1 - x0, h = y1 - y0; return (
          <g>
            <rect x={x0 + w / 2 - 17} y={y0 - 18} width="34" height="11" rx="2" fill="#0a1a0e" stroke="#2a4a2e" />
            <Txt x={x0 + w / 2} y={y0 - 9.6} s={8} c="#6aff8a" w={900}>EXIT</Txt>
            <circle cx={x0 + w / 2} cy={y0 - 12} r="22" fill="#6aff8a" opacity=".1" pointerEvents="none" />
            <rect x={x0 - 4} y={y0 - 4} width={w + 8} height={h + 4} fill="#c9a24a" />
            <rect x={x0} y={y0} width={w} height={h} fill={exit ? '#f8f4e8' : '#2a1410'} />
            {!exit && <g>
              <rect x={x0} y={y0} width={w} height={h} fill="url(#pk-wood)" />
              {[[6, 8, h * 0.4], [6, h * 0.5, h * 0.44]].map(([dx, dy, hh], i) => <rect key={i} x={x0 + dx} y={y0 + dy} width={w - 12} height={hh} fill="none" stroke="#5a2a20" strokeWidth="1.4" />)}
              <rect x={x0 + w - 12} y={y0 + h * 0.46} width="7" height="12" rx="1.5" fill="#c9a24a" />
              {fl(run, 'o3.handle') && <path d={`M${x0 + w - 9} ${y0 + h * 0.5} h-10`} stroke="#d8b860" strokeWidth="3" strokeLinecap="round" />}
              <circle cx={x0 + w - 8.5} cy={y0 + h * 0.46 + 9} r="1.4" fill={fl(run, 'o3.unlock') ? '#c9a24a' : '#1a0e08'} />
            </g>}
          </g>
        ); })()}
      </g>
      {/* 예약판(안쪽 벽 왼쪽) — 시·분·테이블 숫자판, 맞으면 아래 서랍이 열린다 */}
      <g data-o="clock">
        {(() => { const [x, y] = pr(-98, 172, 1); const N = (dx, dy, w, k) => <g key={k}><rect x={x + dx} y={y + dy} width={w} height="14" rx="1.6" fill="#f4ecd4" stroke="#2a1008" strokeWidth=".6" /><path d={`M${x + dx} ${y + dy + 7} h${w}`} stroke="#2a1008" strokeWidth=".6" /><path d={`M${x + dx + 3} ${y + dy + 4} h${w - 6} M${x + dx + 3} ${y + dy + 10} h${w - 6}`} stroke="#2a1008" strokeWidth="1.2" opacity=".5" /></g>; return (
          <g>
            <path d={`M${x + 12} ${y} l12 -7 l12 7`} stroke="#c9a24a" strokeWidth="1.2" fill="none" />
            <rect x={x + 1.5} y={y + 2} width="48" height="50" fill="#000" opacity=".35" />
            <rect x={x} y={y} width="48" height="50" rx="2" fill="#4a2414" stroke="#c9a24a" strokeWidth="1.2" />
            <Txt x={x + 24} y={y + 8.4} s={5.6} c="#e8c878" w={900}>RISERVATO</Txt>
            {N(6, 11, 15, 'h')}{N(27, 11, 15, 'm')}{N(16.5, 28, 15, 't')}
            <circle cx={x + 24} cy={y + 16} r="1" fill="#e8c878" /><circle cx={x + 24} cy={y + 20} r="1" fill="#e8c878" />
            <rect x={x + 12} y={y + 45} width="24" height="9" fill={clock ? '#0a0604' : '#5a2e1a'} stroke="#2a1008" strokeWidth=".8" />{!clock && <circle cx={x + 24} cy={y + 49.5} r="1.4" fill="#c9a24a" />}
          </g>
        ); })()}
      </g>
      {/* 셰프 초상화(안쪽 벽 오른쪽) — 기울이면 금고 */}
      <g data-o="portrait">
        {(() => { const [x0, y0] = pr(44, 184, 1), [x1, y1] = pr(102, 78, 1), w = x1 - x0, h = y1 - y0; return (
          <g>
            {lifted && <g><rect x={x0 + 8} y={y0 + 14} width={w - 16} height={h - 28} fill="#3a3e44" stroke="#111" /><circle cx={x0 + w / 2} cy={y0 + h / 2} r="7" fill={safe ? '#1a1a1a' : '#8a9098'} stroke="#2a2a2a" /></g>}
            <g transform={lifted ? `rotate(-14 ${x0} ${y0 + h})` : undefined}>
              <rect x={x0 + 2} y={y0 + 3} width={w} height={h} fill="#000" opacity=".4" />
              <rect x={x0} y={y0} width={w} height={h} fill="#c9a24a" stroke="#5a3a10" />
              <rect x={x0 + 5} y={y0 + 5} width={w - 10} height={h - 10} fill="#1e1a18" />
              <svg x={x0 + 6} y={y0 + 6} width={w - 12} height={h - 12} viewBox="5 0 90 130" preserveAspectRatio="xMidYMin slice"><Chef fork={false} red={stage >= 3} reduce /></svg>
            </g>
          </g>
        ); })()}
      </g>
      {/* 피아노(왼쪽 벽) */}
      <g data-o="piano">
        <FloorShadow X={-86} D={0.78} rx={26} />
        <Cube X0={-108} X1={-66} Y0={0} Y1={96} D0={0.7} D1={0.88} c="#1a1214" tex="pk-wood"
          face={({ w, h }) => <g><rect x="2" y={h * 0.36} width={w - 4} height="8" fill="#f2eee4" />{Array.from({ length: 8 }, (_, i) => <rect key={i} x={4 + i * ((w - 8) / 8)} y={h * 0.36} width="1.6" height="5" fill="#1a1214" />)}<rect x="4" y="4" width={w - 8} height={h * 0.28} fill="#2a1e1e" /></g>} />
        {(() => { const [x, y] = pr(-86, 96, 0.8); return <g><Candle x={x - 8} y={y} h={10} reduce={reduce} /><Candle x={x + 8} y={y} h={8} reduce={reduce} /></g>; })()}
      </g>
      {/* 와인 수레(오른쪽) */}
      <g data-o="cart">
        <FloorShadow X={81} D={0.67} rx={26} />
        <Cube X0={60} X1={102} Y0={56} Y1={62} D0={0.61} D1={0.73} c="#c9a24a" tex={null} topC="#4a1418" />
        <Cube X0={60} X1={102} Y0={14} Y1={18} D0={0.61} D1={0.73} c="#c9a24a" tex={null} topC="#3a1012" />
        {[[61, 0.615], [99, 0.615]].map(([X, D]) => <Cube key={X} X0={X} X1={X + 2} Y0={0} Y1={56} D0={D} D1={D + 0.01} c="#c9a24a" grime={false} />)}
        {GLASSES.map((g, i) => { const [x, y] = pr(66 + i * 10, 62, 0.67); return <g key={i}><path d={`M${x - 3.6} ${y - 18} q0 8 3.6 9 q3.6 -1 3.6 -9z`} fill="#f4f6f8" opacity=".35" stroke="#c8ccd4" strokeWidth=".5" /><path d={`M${x - 3.6 + (4 - g.lv) * 0.3} ${y - 18 + (4 - g.lv) * 1.8} q0 ${4 + g.lv} ${3.6 - (4 - g.lv) * 0.3} ${4 + g.lv * 0.6}`} fill="none" /><path d={`M${x} ${y - 9} v8 M${x - 3} ${y} h6`} stroke="#c8ccd4" strokeWidth=".8" /></g>; })}
        {(() => { const [x, y] = pr(74, 18, 0.65); return <g><rect x={x - 3} y={y - 22} width="6" height="22" rx="2" fill="#2a0e14" /><rect x={x - 1.4} y={y - 28} width="2.8" height="7" fill="#2a0e14" /><rect x={x + 8} y={y - 22} width="6" height="22" rx="2" fill="#1e3a1e" /></g>; })()}
      </g>
      {/* 마지막 식탁(가운데 앞) — 덮개 씌운 접시 둘 + 촛대 */}
      <g data-o="table">
        <FloorShadow X={0} D={0.53} rx={64} />
        <Cube X0={-56} X1={56} Y0={0} Y1={62} D0={0.48} D1={0.6} c="#f2eee4" topC="#fbf9f4" grime={false}
          face={({ w, h }) => <g><path d={`M0 0 h${w} v${h * 0.5} ${Array.from({ length: 6 }, () => `q-${w / 24} 5 -${w / 12} 0`).join(' ')} ${Array.from({ length: 6 }, () => `q-${w / 24} 5 -${w / 12} 0`).join(' ')}z`} fill="#e8e2d4" /><rect x="0" y={h * 0.5} width={w} height={h * 0.5} fill="#140a08" opacity=".9" /><path d={`M${w * 0.45} 0 h${w * 0.1} v${h * 0.62} l-${w * 0.05} 6 l-${w * 0.05} -6z`} fill="#a8282e" /></g>} />
        {(() => { const [x, y] = pr(0, 62, 0.56); return <g><rect x={x - 2} y={y - 20} width="4" height="20" fill="#c9a24a" /><path d={`M${x - 14} ${y - 20} h28`} stroke="#c9a24a" strokeWidth="2" /><Candle x={x - 14} y={y - 20} h={9} reduce={reduce} /><Candle x={x} y={y - 22} h={11} reduce={reduce} /><Candle x={x + 14} y={y - 20} h={9} reduce={reduce} /></g>; })()}
        {[['pasta', -33], ['melan', 33]].map(([id, X]) => { const [x, y] = pr(X, 62, 0.53); return (
          <g key={id}>
            <Dish id={id} x={x} y={y} s={0.82} />
            <g style={reduce ? undefined : { animation: 'osBob 3s ease-in-out infinite' }}><path d={`M${x - 22} ${y - 1} q0 -26 22 -26 q22 0 22 26z`} fill="#d8dce2" stroke="#6a707a" strokeWidth=".8" /><path d={`M${x - 14} ${y - 8} q2 -12 14 -14`} stroke="#fff" strokeOpacity=".6" strokeWidth="2" fill="none" /><circle cx={x} cy={y - 27} r="2.4" fill="#9aa0a8" /></g>
          </g>
        ); })}
        {!billGone && (() => { const [x, y] = pr(-6, 62, 0.49); return <g transform={`rotate(-8 ${x} ${y})`}><rect x={x - 8} y={y - 4} width="16" height="11" fill="#fbf8ee" stroke="#8a847a" strokeWidth=".5" /><rect x={x - 6} y={y - 2} width="12" height="2" fill="#2a2a2a" /><rect x={x - 6} y={y + 3} width="9" height="1" fill="#c2392f" /></g>; })()}
        {[[-43, 0.49], [43, 0.49]].map(([X, D]) => { const [x, y] = pr(X, 62, D); return <g key={X}><Tool k="F" x={x - 14} y={y} s={0.4} /><Tool k="K" x={x + 14} y={y} s={0.4} /></g>; })}
      </g>
      <rect width="360" height="480" fill="url(#pk-vig)" pointerEvents="none" />
    </Svg>
  );
});
