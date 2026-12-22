// 종점 없는 열차 방 그림(2026-12-21) — 장면 viewBox 360×480, 정면 한 점 투시(부리부리랜드 kit·geo를 같이 쓴다).
// 기차 칸이라 천장이 둥글고 양옆 벽에 창이 있다. 상태(flags)에 따라 열린 트렁크·켜진 등·녹은 문 등을 바꿔 그린다.
// 누를 물건은 data-o로 표시(반짝임·윤곽 없음). 움직임은 SVG SMIL·CSS만, 움직임 줄이기면 정지 그림.
// 남은 시간 단계(stage 0~3)에 따라 차장의 등불이 복도에서 점점 가까워진다. 방을 어둡게 하지는 않는다.
import { memo } from 'react';
import { pr, poly, wallPanel } from '../park/geo';
import { Cube, FloorShadow, Shell, KitDefs, Lamp } from '../park/kit';
import { Conductor } from './art';
import { CLOCHE, FROST, GAUGE0 } from './data';

const fl = (run, k) => !!run.flags[k];
const KF = '@keyframes tnSway{0%,100%{transform:rotate(-3deg)}50%{transform:rotate(3deg)}}@keyframes tnRock{0%,100%{transform:translateY(0)}50%{transform:translateY(1.2px)}}';
// 장면 전체가 기차처럼 살짝 덜컹인다(움직임 줄이기면 정지)
const Svg = ({ children, reduce }) => (
  <svg viewBox="0 0 360 480" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" style={{ display: 'block' }}>
    <style>{KF}</style><KitDefs />
    <defs>
      <radialGradient id="tn-warm" cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#ffd890" stopOpacity=".42" /><stop offset=".5" stopColor="#ffb85a" stopOpacity=".14" /><stop offset="1" stopColor="#ffb85a" stopOpacity="0" /></radialGradient>
      <linearGradient id="tn-night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0c1a34" /><stop offset="1" stopColor="#1d3358" /></linearGradient>
      <linearGradient id="tn-moon" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#9ec4ff" stopOpacity=".2" /><stop offset="1" stopColor="#9ec4ff" stopOpacity="0" /></linearGradient>
      <pattern id="tn-panel" width="27" height="40" patternUnits="userSpaceOnUse"><rect width="27" height="40" fill="#5a3824" /><rect x="2" width="23" height="40" fill="#6a4630" /><path d="M6 0 q-2 20 1 40 M16 0 q3 20 -1 40" stroke="#000" strokeOpacity=".18" fill="none" /></pattern>
    </defs>
    <g style={reduce ? undefined : { animation: 'tnRock 1.1s ease-in-out infinite' }}>{children}</g>
  </svg>
);
const Txt = ({ x, y, s = 8, c = '#2a1a14', w = 700, a = 'middle', children, o = 1, f = "'Noto Sans KR',sans-serif" }) => <text x={x} y={y} fontSize={s} fill={c} fontWeight={w} textAnchor={a} opacity={o} fontFamily={f}>{children}</text>;

// 둥근 기차 천장(안쪽 벽 위에 아치 + 천장 띠 조명)
function Ceiling({ c = '#2a1c16', lit = '#f6e2b0' }) {
  const a = pr(-108, 210, 1), b = pr(108, 210, 1), fa = pr(-108, 210, 0.36), fb = pr(108, 210, 0.36);
  return (
    <g pointerEvents="none">
      <path d={`M${a.join(' ')} Q180 ${a[1] - 26} ${b.join(' ')} L${fb.join(' ')} L${fa.join(' ')}z`} fill={c} />
      <path d={`M${a.join(' ')} Q180 ${a[1] - 26} ${b.join(' ')}`} stroke="#000" strokeOpacity=".5" strokeWidth="2" fill="none" />
      {[0.5, 0.65, 0.82].map((d) => { const l = pr(-20, 210, d), r = pr(20, 210, d); return <rect key={d} x={l[0]} y={l[1] + 6} width={r[0] - l[0]} height={4 / d} rx="2" fill={lit} opacity=".55" />; })}
    </g>
  );
}
// 옆벽 창(밤 풍경 + 흘러가는 눈). side L/R, 깊이 Dn~Df, 높이 Y0~Y1
function SideWindow({ side, Dn, Df, Y0 = 92, Y1 = 176, reduce, id, children, curtain = '#7a2430' }) {
  const w = 60, h = 80;
  return (
    <g transform={wallPanel(side, Dn, Df, Y0, Y1, w, h)}>
      <rect x="-4" y="-4" width={w + 8} height={h + 8} rx="6" fill="#3a2414" />
      <clipPath id={id}><rect width={w} height={h} rx="5" /></clipPath>
      <g clipPath={`url(#${id})`}>
        <rect width={w} height={h} fill="url(#tn-night)" />
        <path d={`M0 ${h * 0.72} q14 -10 24 -2 q12 -14 22 -4 q8 -6 14 0 V${h} H0z`} fill="#dfe8f4" opacity=".75" />
        {[8, 22, 40, 52].map((x, i) => <path key={x} d={`M${x} ${h * 0.74} l5 -${12 + i * 3} l5 ${12 + i * 3}z`} fill="#16283e" />)}
        {Array.from({ length: 14 }, (_, i) => (
          <circle key={i} cx={(i * 17) % w} cy={(i * 23) % h} r={i % 3 ? 0.9 : 1.5} fill="#fff" opacity=".85">
            {!reduce && <animateTransform attributeName="transform" type="translate" values={`${side === 'L' ? 30 : -30} -20; ${side === 'L' ? -30 : 30} 30`} dur={`${1.4 + (i % 4) * 0.3}s`} begin={`${(i % 5) * 0.27}s`} repeatCount="indefinite" />}
          </circle>
        ))}
        {children}
        <rect width={w} height={h} fill="url(#pk-glass)" />
      </g>
      <rect width={w} height={h} rx="5" fill="none" stroke="#1a0e08" strokeWidth="2" />
      <path d={`M0 0 q6 ${h / 2} 0 ${h} M${w} 0 q-6 ${h / 2} 0 ${h}`} stroke={curtain} strokeWidth="8" fill="none" opacity=".9" />
    </g>
  );
}
// 복도에서 다가오는 등불(문 유리 너머) — 남은 시간이 줄수록 커지고, 마지막엔 차장 실루엣
function CorridorLight({ x, y, w, h, stage, reduce }) {
  if (stage < 1) return null;
  const r = [0, 6, 11, 16][stage];
  return (
    <g pointerEvents="none">
      <circle cx={x + w * 0.62} cy={y + h * 0.55} r={r * 2.2} fill="url(#tn-warm)" />
      <circle cx={x + w * 0.62} cy={y + h * 0.55} r={r * 0.4} fill="#ffd36a">{!reduce && <animate attributeName="opacity" values="1;.6;1" dur="1.8s" repeatCount="indefinite" />}</circle>
      {stage >= 2 && <svg x={x + w * 0.2} y={y + h * 0.04} width={w * 0.6} height={h * 1.2} viewBox="0 0 100 200" opacity={stage >= 3 ? 0.85 : 0.5}><Conductor red={stage >= 3} reduce={reduce} /></svg>}
    </g>
  );
}

// ═══════════════ 1방: 3호 객실 ═══════════════
// 안쪽 벽: 복도로 가는 미닫이문(가운데)·회중시계(문 왼쪽 고리)·운행표(문 오른쪽), 왼쪽 벽: 서리 낀 창 + 아래 긴 좌석,
// 오른쪽 벽: 짐 선반(트렁크)·벽등, 가운데 앞: 찻잔 탁자
export const Room1 = memo(function Room1({ run, reduce, stage = 0 }) {
  const lamp = fl(run, 't1.lamp'), trunk = fl(run, 't1.trunk'), exit = fl(run, 't1.exit'), watch = fl(run, 't1.watch');
  const ticketGone = run.docs.includes('t1_ticket');
  return (
    <Svg reduce={reduce}>
      <defs>
        <pattern id="t1wl" width="18" height="40" patternUnits="userSpaceOnUse"><rect width="18" height="40" fill="#7a5a3c" /><rect x="1" width="16" height="40" fill="#86664a" /></pattern>
      </defs>
      <Shell id="t1" wallB="url(#tn-panel)" wallL="url(#t1wl)" wallR="#6e5038" ceil="#1a1210" floor="plank" wainscot="#2c4a3a" />
      <Ceiling />
      {/* 가운데 붉은 카펫 */}
      <path d={poly(pr(-38, 0, 1), pr(38, 0, 1), pr(38, 0, 0.36), pr(-38, 0, 0.36))} fill="#7a1e26" opacity=".85" pointerEvents="none" />
      <path d={`M${pr(-32, 0, 1).join(' ')} L${pr(-32, 0, 0.36).join(' ')} M${pr(32, 0, 1).join(' ')} L${pr(32, 0, 0.36).join(' ')}`} stroke="#d8a84a" strokeWidth="1.4" opacity=".7" pointerEvents="none" />
      {/* 미닫이문(출구) */}
      <g data-o="door">
        {(() => { const [x0, y0] = pr(-34, 166, 1), [x1, y1] = pr(34, 0, 1), w = x1 - x0, h = y1 - y0, slide = exit ? w * 0.82 : 0; return (
          <g>
            <rect x={x0 - 3} y={y0 - 3} width={w + 6} height={h + 3} fill="#2a1a10" />
            <rect x={x0} y={y0} width={w} height={h} fill="#120c0a" />
            {exit && <rect x={x0} y={y0} width={w} height={h} fill="url(#tn-warm)" />}
            <g transform={`translate(${slide} 0)`} style={{ transition: 'transform .8s ease-in-out' }}>
              <rect x={x0} y={y0} width={w} height={h} fill="#6a4228" stroke="#2a1a10" strokeWidth="1.4" />
              <rect x={x0} y={y0} width={w} height={h} fill="url(#pk-wood)" />
              <rect x={x0 + 8} y={y0 + 10} width={w - 16} height={h * 0.38} rx="3" fill="#0c1424" stroke="#c9a24a" strokeWidth="1.6" />
              <CorridorLight x={x0 + 8} y={y0 + 10} w={w - 16} h={h * 0.38} stage={stage} reduce={reduce} />
              <rect x={x0 + 8} y={y0 + 10} width={w - 16} height={h * 0.38} fill="url(#pk-glass)" />
              <Txt x={x0 + w / 2} y={y0 + h * 0.56} s={9} c="#e9d8a8">3</Txt>
              {/* 빗장 레버 넷 + 작은 등 */}
              <rect x={x0 + 10} y={y0 + h * 0.62} width={w - 20} height="22" rx="2" fill="#2a1a10" />
              {[0, 1, 2, 3].map((i) => { const lx = x0 + 15 + i * ((w - 30) / 3), up = exit ? FROST[i] : 0; return <g key={i}><circle cx={lx} cy={y0 + h * 0.62 + 5} r="1.8" fill={up ? '#ffd36a' : '#3a2a20'} /><rect x={lx - 1.4} y={y0 + h * 0.62 + (up ? 8 : 12)} width="2.8" height="7" fill="#b8a070" /></g>; })}
              <rect x={x0 + w - 10} y={y0 + h * 0.5} width="5" height="18" rx="2" fill="#c9a24a" />
            </g>
          </g>
        ); })()}
      </g>
      {/* 회중시계(문 왼쪽 고리) */}
      <g data-o="watch">
        {(() => { const [x, y] = pr(-82, 150, 1); return (
          <g style={reduce ? undefined : { transformOrigin: `${x}px ${y}px`, animation: 'tnSway 3.2s ease-in-out infinite' }}>
            <path d={`M${x - 3} ${y - 2} q3 -4 6 0`} stroke="#c9a24a" strokeWidth="1.6" fill="none" />
            <path d={`M${x} ${y} v14`} stroke="#c9a24a" strokeWidth="1" strokeDasharray="2 1" />
            <circle cx={x} cy={y + 26} r="12" fill="#c9a24a" stroke="#6a4a10" strokeWidth="1.2" />
            <circle cx={x} cy={y + 26} r="9.6" fill="#f4ecd4" />
            <path d={`M${x} ${y + 26} L${x + (watch ? 0 : 4)} ${y + (watch ? 19 : 21)} M${x} ${y + 26} L${x + (watch ? -5 : 6)} ${y + (watch ? 27 : 30)}`} stroke="#1a1410" strokeWidth="1.2" />
            <rect x={x - 2} y={y + 11} width="4" height="4" rx="1" fill="#a8823c" />
          </g>
        ); })()}
      </g>
      {/* 운행표(문 오른쪽) */}
      <g data-o="timetable">
        {(() => { const [x0, y0] = pr(48, 150, 1), [x1, y1] = pr(100, 72, 1); const w = x1 - x0, h = y1 - y0; return (
          <g>
            <rect x={x0 + 2} y={y0 + 3} width={w} height={h} fill="#000" opacity=".35" />
            <rect x={x0} y={y0} width={w} height={h} rx="2" fill="#c9a24a" />
            <rect x={x0 + 3} y={y0 + 3} width={w - 6} height={h - 6} fill="#1e2a44" />
            <Txt x={x0 + w / 2} y={y0 + 13} s={7} c="#f2d488">운행표</Txt>
            {[0, 1, 2, 3, 4].map((i) => <g key={i}><rect x={x0 + 7} y={y0 + 19 + i * 11} width={w * 0.42} height="2" fill="#cfd8e8" opacity=".7" /><rect x={x0 + w * 0.62} y={y0 + 19 + i * 11} width={w * 0.24} height="2" fill="#f2d488" opacity=".7" /></g>)}
          </g>
        ); })()}
      </g>
      {/* 왼쪽 벽 창(서리) */}
      <g data-o="window">
        <SideWindow side="L" Dn={0.62} Df={0.92} reduce={reduce} id="t1win">
          <rect width="60" height="80" fill="#e6eef6" opacity=".28" />
          {lamp && <g opacity=".7" stroke="#fff" strokeWidth="1.4" fill="none">{FROST.map((on, i) => <rect key={i} x={4 + i * 13.5} y="30" width="11" height="9" rx="1.5" fill={on ? '#fff6c8' : 'none'} fillOpacity=".5" />)}<path d="M3 41 h54" /></g>}
        </SideWindow>
      </g>
      {/* 긴 좌석(왼쪽 벽 아래) */}
      <g data-o="seat">
        <Cube X0={-108} X1={-100} Y0={42} Y1={92} D0={0.5} D1={0.95} c="#8a2a32" tex={null} grime={false} />
        <Cube X0={-108} X1={-62} Y0={0} Y1={42} D0={0.5} D1={0.95} c="#9a3038" topC="#b8444c" tex={null}
          face={({ w, h }) => <g><rect x="2" y={h - 10} width={w - 4} height="8" fill="#3a1a14" />{[0.25, 0.5, 0.75].map((t) => <circle key={t} cx={w * t} cy="10" r="1.4" fill="#5a1a1a" />)}</g>} />
        {!ticketGone && (() => { const [x, y] = pr(-78, 42, 0.62); return <g><rect x={x - 9} y={y - 2} width="16" height="9" fill="#e9dcb8" stroke="#6a5530" strokeWidth=".6" transform={`rotate(-14 ${x} ${y})`} /><rect x={x - 9} y={y - 2} width="16" height="3" fill="#2c4a7a" transform={`rotate(-14 ${x} ${y})`} /></g>; })()}
      </g>
      {/* 찻잔 탁자 */}
      <g data-o="cup">
        <FloorShadow X={-40} D={0.85} rx={20} />
        <Cube X0={-44} X1={-38} Y0={0} Y1={52} D0={0.84} D1={0.86} c="#3a2414" grime={false} tex={null} />
        <Cube X0={-60} X1={-20} Y0={52} Y1={58} D0={0.8} D1={0.9} c="#6a4228" tex="pk-wood" />
        {(() => { const [x, y] = pr(-42, 58, 0.84); return (
          <g style={reduce ? undefined : { transformOrigin: `${x}px ${y}px`, animation: 'tnRock .55s ease-in-out infinite' }}>
            <ellipse cx={x} cy={y + 1} rx="10" ry="2.6" fill="#e8e2d4" stroke="#8a8270" strokeWidth=".6" />
            <path d={`M${x - 6} ${y} v-8 q6 3 12 0 v8 q-6 3 -12 0z`} fill="#f4f0e4" stroke="#8a8270" strokeWidth=".6" />
            <ellipse cx={x} cy={y - 8} rx="6" ry="1.6" fill="#7a4a24" />
            <path d={`M${x + 6} ${y - 6} q5 0 4 4 q-1 2 -4 1`} stroke="#8a8270" strokeWidth="1" fill="none" />
            <rect x={x - 22} y={y - 3} width="12" height="7" fill="#ece6d4" stroke="#8a8270" strokeWidth=".4" transform={`rotate(-8 ${x - 16} ${y})`} />
          </g>
        ); })()}
      </g>
      {/* 짐 선반 + 트렁크(오른쪽 위) */}
      <g data-o="trunk">
        {(() => { const a = pr(108, 176, 0.55), b = pr(108, 176, 0.95), c = pr(70, 176, 0.95), d = pr(70, 176, 0.55); return <g><path d={poly(a, b, c, d)} fill="#2a1a10" opacity=".7" />{[0.6, 0.7, 0.8, 0.9].map((dd) => <path key={dd} d={`M${pr(70, 176, dd).join(' ')} L${pr(108, 176, dd).join(' ')}`} stroke="#c9a24a" strokeWidth="1.2" />)}<path d={`M${d.join(' ')} L${c.join(' ')}`} stroke="#c9a24a" strokeWidth="2" /></g>; })()}
        <Cube X0={66} X1={104} Y0={176} Y1={204} D0={0.62} D1={0.82} c="#7a4a24" tex="pk-wood"
          face={({ w, h }) => <g><rect x="0" y="0" width={w} height="4" fill="#3a2414" /><rect x={w * 0.15} y="0" width="3" height={h} fill="#c9a24a" /><rect x={w * 0.8} y="0" width="3" height={h} fill="#c9a24a" /><rect x={w / 2 - 4} y={h * 0.35} width="8" height="9" rx="1.5" fill={trunk ? '#5a4a2a' : '#c9a24a'} /><circle cx={w / 2} cy={h * 0.35 + 5} r="1.3" fill="#1a1410" /></g>} />
        {trunk && (() => { const [x, y] = pr(85, 204, 0.62); return <path d={`M${x - 30} ${y} l6 -22 h48 l6 22z`} fill="#5a3418" stroke="#2a1a10" />; })()}
      </g>
      {/* 벽등(오른쪽 벽) */}
      <g data-o="lamp">
        {(() => { const [x, y] = pr(108, 150, 0.78); return (
          <g>
            {lamp && <circle cx={x - 10} cy={y + 10} r="90" fill="url(#tn-warm)" />}
            <path d={`M${x} ${y} h-10 v6`} stroke="#c9a24a" strokeWidth="2" fill="none" />
            <path d={`M${x - 22} ${y + 22} l6 -16 h12 l6 16z`} fill={lamp ? '#f6d890' : '#6a5a40'} stroke="#3a2a14" />
            {lamp ? <ellipse cx={x - 10} cy={y + 18} rx="4" ry="4.6" fill="#fff6d0" /> : <path d={`M${x - 12} ${y + 14} l2 4 l2 -4`} stroke="#3a2a14" strokeWidth=".8" fill="none" />}
          </g>
        ); })()}
      </g>
      {!lamp && <rect width="360" height="480" fill="url(#tn-moon)" pointerEvents="none" />}
      <rect width="360" height="480" fill="url(#pk-vig)" pointerEvents="none" />
    </Svg>
  );
});

// ═══════════════ 2방: 식당칸 ═══════════════
// 안쪽 벽: 얼어붙은 문(가운데)·배식 승강기(왼쪽), 왼쪽: 무쇠 난로, 오른쪽 벽: 유리 찬장, 가운데: 접시 덮개 넷 놓인 식탁,
// 앞 왼쪽: 메뉴 칠판, 앞 오른쪽: 신문이 놓인 의자
export const Room2 = memo(function Room2({ run, reduce, stage = 0 }) {
  const warm = fl(run, 't2.warm'), lift = fl(run, 't2.lift'), cab = fl(run, 't2.cabinet'), exit = fl(run, 't2.exit');
  const menuGone = run.docs.includes('t2_menu'), newsGone = run.docs.includes('t2_news');
  return (
    <Svg reduce={reduce}>
      <defs>
        <pattern id="t2wb" width="22" height="22" patternUnits="userSpaceOnUse"><rect width="22" height="22" fill="#4a1e26" /><path d="M11 3 q4 8 0 16 q-4 -8 0 -16z" fill="#5e2a32" /></pattern>
        <linearGradient id="t2ice" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e8f4ff" stopOpacity=".85" /><stop offset="1" stopColor="#9cc8ec" stopOpacity=".6" /></linearGradient>
      </defs>
      <Shell id="t2" wallB="url(#t2wb)" wallL="#5a2a30" wallR="#4e2228" ceil="#1a0e0e" fc={['#e8dcc4', '#3a2420']} wainscot="#3a2a1c" />
      <Ceiling c="#2a1414" />
      <Lamp x={180} y={-4} len={26} r={90} c="#c9a24a" reduce={reduce} />
      <SideWindow side="L" Dn={0.66} Df={0.94} Y0={96} Y1={176} reduce={reduce} id="t2wl" curtain="#c9a24a" />
      <SideWindow side="R" Dn={0.9} Df={0.98} Y0={96} Y1={176} reduce={reduce} id="t2wr" curtain="#c9a24a" />
      {/* 얼어붙은 문(출구) */}
      <g data-o="door">
        {(() => { const [x0, y0] = pr(-30, 160, 1), [x1, y1] = pr(30, 0, 1), w = x1 - x0, h = y1 - y0; return (
          <g>
            <rect x={x0 - 3} y={y0 - 3} width={w + 6} height={h + 3} fill="#1a0e0a" />
            {exit ? <rect x={x0} y={y0} width={w} height={h} fill="#0a0604" /> : <rect x={x0} y={y0} width={w} height={h} fill="#5a3a24" />}
            {exit && <rect x={x0} y={y0} width={w} height={h} fill="url(#tn-warm)" />}
            {!exit && <g>
              <rect x={x0} y={y0} width={w} height={h} fill="url(#pk-wood)" />
              <rect x={x0 + 8} y={y0 + 10} width={w - 16} height={h * 0.36} rx="3" fill="#0c1424" stroke="#c9a24a" strokeWidth="1.4" />
              <CorridorLight x={x0 + 8} y={y0 + 10} w={w - 16} h={h * 0.36} stage={stage} reduce={reduce} />
              <circle cx={x0 + w - 9} cy={y0 + h * 0.58} r="3.4" fill="#c9a24a" />
              {!warm && <g>
                <rect x={x0 - 2} y={y0 - 2} width={w + 4} height={h + 2} fill="url(#t2ice)" />
                {Array.from({ length: 7 }, (_, i) => <path key={i} d={`M${x0 - 2 + i * (w + 4) / 6} ${y0 - 2} l3 ${10 + (i % 3) * 7} l3 -${10 + (i % 3) * 7}z`} fill="#eef8ff" />)}
                <path d={`M${x0 + 6} ${y0 + h * 0.7} l10 -12 l6 8 l10 -16`} stroke="#fff" strokeWidth="1.2" fill="none" opacity=".8" />
              </g>}
              {warm && <g>{[0.2, 0.5, 0.8].map((t) => <path key={t} d={`M${x0 + w * t} ${y0 + 4} v${6 + t * 6}`} stroke="#bfe0ff" strokeWidth="1.4" opacity=".7" />)}</g>}
            </g>}
          </g>
        ); })()}
      </g>
      {/* 배식 승강기 */}
      <g data-o="lift">
        {(() => { const [x0, y0] = pr(-92, 150, 1), [x1, y1] = pr(-50, 96, 1), w = x1 - x0, h = y1 - y0; return (
          <g>
            <rect x={x0 - 2} y={y0 - 2} width={w + 4} height={h + 4} fill="#c9a24a" />
            <rect x={x0} y={y0} width={w} height={h} fill={lift ? '#1a0e0a' : '#8a8e94'} />
            {!lift && Array.from({ length: 6 }, (_, i) => <path key={i} d={`M${x0} ${y0 + 4 + i * (h / 6)} h${w}`} stroke="#5a5e64" strokeWidth="1.2" />)}
            {lift && <g><rect x={x0 + 4} y={y0 + h - 12} width={w - 8} height="6" fill="#c9ced4" />{!run.inv.includes('t2_key') && !cab && <path d={`M${x0 + w / 2 - 6} ${y0 + h - 14} h10`} stroke="#d8dde4" strokeWidth="2.4" />}</g>}
            {CLOCHE.map((k, i) => <circle key={k.c} cx={x1 + 6} cy={y0 + 8 + i * 9} r="2.8" fill={k.fill} stroke="#1a0e0a" strokeWidth=".6" />)}
          </g>
        ); })()}
      </g>
      {/* 무쇠 난로(왼쪽) */}
      <g data-o="stove">
        {(() => { const [px, py] = pr(-90, 70, 0.7), [, ty] = pr(-90, 210, 0.7); return <path d={`M${px - 4} ${py} V${ty}`} stroke="#1e1e20" strokeWidth="9" />; })()}
        <FloorShadow X={-89} D={0.68} rx={26} />
        <Cube X0={-108} X1={-70} Y0={0} Y1={70} D0={0.62} D1={0.76} c="#2a2a2c" tex={null} grime
          face={({ w, h }) => <g><rect x={w * 0.2} y={h * 0.3} width={w * 0.6} height={h * 0.36} rx="3" fill={warm ? '#ff8a2a' : '#141414'} stroke="#555" />{warm && <path d={`M${w * 0.3} ${h * 0.62} q${w * 0.1} -${h * 0.2} ${w * 0.2} -${h * 0.05} q${w * 0.06} -${h * 0.18} ${w * 0.18} 0`} fill="#ffd36a" />}{[0.38, 0.5, 0.62].map((t) => <path key={t} d={`M${w * t} ${h * 0.3} v${h * 0.36}`} stroke="#3a3a3c" strokeWidth="1.4" />)}<rect x="2" y={h - 8} width={w - 4} height="6" fill="#141414" /></g>} />
        {warm && (() => { const [x, y] = pr(-89, 40, 0.62); return <circle cx={x} cy={y} r="70" fill="url(#tn-warm)" pointerEvents="none" />; })()}
      </g>
      {/* 유리 찬장(오른쪽 벽) */}
      <g data-o="cabinet">
        <FloorShadow X={88} D={0.7} rx={24} />
        <Cube X0={68} X1={108} Y0={0} Y1={132} D0={0.62} D1={0.84} c="#5a3420" tex="pk-wood"
          face={({ w, h }) => <g>
            <rect x="4" y="6" width={w - 8} height={h * 0.55} rx="2" fill="#0e1418" />
            {[0.2, 0.38].map((t) => <rect key={t} x="5" y={h * t + 6} width={w - 10} height="2" fill="#7a5a3c" />)}
            {[[0.2, '#6a2a3a'], [0.42, '#2a5a3a'], [0.66, '#c9a24a']].map(([t, c]) => <rect key={t} x={w * t} y={h * 0.08} width="4" height="12" rx="1" fill={c} />)}
            {[0.3, 0.6].map((t) => <ellipse key={t} cx={w * t} cy={h * 0.32} rx="5" ry="2" fill="#d8dde4" />)}
            <rect x="4" y="6" width={w - 8} height={h * 0.55} rx="2" fill="url(#pk-glass)" />
            <path d={`M${w / 2} 6 v${h * 0.55}`} stroke="#5a3420" strokeWidth="2" />
            <rect x="4" y={h * 0.66} width={w - 8} height={h * 0.28} fill="#4a2a18" stroke="#2a1a10" />
            <rect x={w / 2 - 3} y={h * 0.74} width="6" height="8" rx="1.4" fill={cab ? '#5a5050' : '#d8dde4'} />
            {cab && <path d={`M4 ${h * 0.66} l-6 4 v${h * 0.24} l6 -4z`} fill="#3a1e10" />}
          </g>} />
      </g>
      {/* 식탁 + 접시 덮개 넷 */}
      <g data-o="table">
        <FloorShadow X={0} D={0.72} rx={70} />
        <Cube X0={-56} X1={56} Y0={0} Y1={58} D0={0.64} D1={0.84} c="#f2ead8" topC="#fbf6ea" tex={null} grime={false}
          face={({ w, h }) => <g><path d={`M0 ${h * 0.55} q${w / 8} 6 ${w / 4} 0 t${w / 4} 0 t${w / 4} 0 t${w / 4} 0`} stroke="#c9a24a" strokeWidth="1.4" fill="none" /><rect x="0" y={h * 0.62} width={w} height={h * 0.38} fill="#5a3420" opacity=".35" /></g>} />
        {CLOCHE.map((k, i) => { const X = -42 + i * 28, [x, y] = pr(X, 58, 0.74); return (
          <g key={k.c}>
            <ellipse cx={x} cy={y + 1} rx="13" ry="3.6" fill="#e8e2d4" stroke="#8a8270" strokeWidth=".6" />
            <path d={`M${x - 11} ${y} q0 -14 11 -14 q11 0 11 14z`} fill={k.fill} stroke="#1a0e0a" strokeWidth=".8" />
            <path d={`M${x - 7} ${y - 6} q2 -5 6 -6`} stroke="#fff" strokeOpacity=".5" strokeWidth="1.4" fill="none" />
            <circle cx={x} cy={y - 15} r="2" fill="#c9a24a" />
          </g>
        ); })}
        {(() => { const [x, y] = pr(0, 58, 0.66); return <g><path d={`M${x - 3} ${y} v-14`} stroke="#c9a24a" strokeWidth="2" />{[-6, 0, 6].map((d) => <path key={d} d={`M${x + d - 3} ${y - 14} v-8`} stroke="#f4f0e4" strokeWidth="3" />)}</g>; })()}
      </g>
      {/* 메뉴 칠판(앞 왼쪽) */}
      <g data-o="menu">
        {(() => { const [x, y] = pr(-62, 0, 0.455); return (
          <g>
            <ellipse cx={x} cy={y + 2} rx="28" ry="5" fill="url(#pk-sh)" opacity=".6" />
            <path d={`M${x - 25} ${y} L${x - 15} ${y - 102} M${x + 25} ${y} L${x + 15} ${y - 102}`} stroke="#5a3420" strokeWidth="4" />
            <rect x={x - 27} y={y - 100} width="54" height="72" rx="3" fill="#2a1a10" />
            <rect x={x - 23.5} y={y - 96.5} width="47" height="65" fill="#1e2a24" />
            <Txt x={x} y={y - 85} s={8.4} c="#f2ead8" f="'Gamja Flower',cursive">오늘의 코스</Txt>
            {[0, 1, 2].map((i) => <rect key={i} x={x - 17} y={y - 77 + i * 10} width={26 + (i % 2) * 6} height="2" fill="#f2ead8" opacity=".55" />)}
            {!menuGone && <rect x={x - 11} y={y - 48} width="24" height="16" fill="#f4ecd8" stroke="#8a7a58" strokeWidth=".6" transform={`rotate(6 ${x} ${y - 40})`} />}
          </g>
        ); })()}
      </g>
      {/* 의자 + 신문(앞 오른쪽) */}
      <g data-o="news">
        <FloorShadow X={74} D={0.52} rx={26} />
        <Cube X0={56} X1={92} Y0={0} Y1={40} D0={0.48} D1={0.56} c="#6a2a30" topC="#8a3a40" tex={null} />
        <Cube X0={86} X1={92} Y0={40} Y1={100} D0={0.5} D1={0.56} c="#5a3420" tex="pk-wood" />
        {!newsGone && (() => { const [x, y] = pr(70, 40, 0.51); return <g transform={`rotate(-8 ${x} ${y})`}><rect x={x - 22} y={y - 10} width="38" height="14" fill="#e6e0d0" stroke="#6a6458" strokeWidth=".6" /><rect x={x - 19} y={y - 8} width="30" height="3" fill="#2a2a2a" /></g>; })()}
      </g>
      <rect width="360" height="480" fill="url(#pk-vig)" pointerEvents="none" />
    </Svg>
  );
});

// ═══════════════ 3방: 기관실 ═══════════════
// 안쪽 벽: 보일러 화실(가운데 아래)·압력계 셋(위), 천장: 기적 줄, 왼쪽 벽: 옆문(출구)·수첩 고리, 오른쪽 벽: 노선도,
// 앞 왼쪽: 석탄 더미, 앞 오른쪽: 브레이크
export const Room3 = memo(function Room3({ run, reduce }) {
  const valve = fl(run, 't3.valve'), route = fl(run, 't3.route'), exit = fl(run, 't3.exit'), handle = fl(run, 't3.handle');
  const gs = run.flags['t3.gs'] ? String(run.flags['t3.gs']).split(',').map(Number) : GAUGE0;
  const logGone = run.docs.includes('t3_log'), dug = Number(run.flags['t3.dig'] ?? 0);
  return (
    <Svg reduce={reduce}>
      <defs>
        <pattern id="t3wb" width="30" height="30" patternUnits="userSpaceOnUse"><rect width="30" height="30" fill="#24302a" /><circle cx="3" cy="3" r="1.4" fill="#4a5a50" /><circle cx="27" cy="3" r="1.4" fill="#4a5a50" /><path d="M0 0 h30" stroke="#121a16" /></pattern>
        <radialGradient id="t3fire" cx=".5" cy=".7" r=".6"><stop offset="0" stopColor="#fff2a8" /><stop offset=".4" stopColor="#ff9a2a" /><stop offset="1" stopColor="#8a1a0a" /></radialGradient>
      </defs>
      <Shell id="t3" wallB="url(#t3wb)" wallL="#1e2822" wallR="#1a241e" ceil="#0e1210" floor="concrete" />
      <Ceiling c="#141a16" lit="#c8d0c0" />
      {/* 보일러 몸통(안쪽 벽 앞 원통 단면) */}
      {(() => { const [cx, cy] = pr(0, 120, 0.98); return <g pointerEvents="none"><circle cx={cx} cy={cy} r="88" fill="#1a1e1c" /><circle cx={cx} cy={cy} r="84" fill="#2e3430" stroke="#121614" strokeWidth="2" />{Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return <circle key={i} cx={cx + Math.cos(a) * 78} cy={cy + Math.sin(a) * 78} r="2" fill="#5a625c" />; })}<circle cx={cx} cy={cy} r="84" fill="url(#pk-metal)" opacity=".5" /></g>; })()}
      {/* 압력계 셋 */}
      <g data-o="gauges">
        {[-1, 0, 1].map((k) => { const [x, y] = pr(k * 40, 168, 0.97), ok = valve; const a = ok ? 0 : (gs[k + 1] - 2) * 72; return (
          <g key={k}>
            <circle cx={x} cy={y} r="17" fill="#c9a24a" stroke="#5a3a10" />
            <circle cx={x} cy={y} r="14" fill="#f2ecdc" />
            <path d={`M${x - 10} ${y + 4} A11 11 0 0 1 ${x + 10} ${y + 4}`} stroke="#2a8a4a" strokeWidth="0" fill="none" />
            <path d={`M${x - 4} ${y - 12} A12 12 0 0 1 ${x + 4} ${y - 12}`} stroke="#3aa860" strokeWidth="4" fill="none" />
            <path d={`M${x} ${y} L${x + Math.sin((a * Math.PI) / 180) * 11} ${y - Math.cos((a * Math.PI) / 180) * 11}`} stroke="#c2392f" strokeWidth="1.6" />
            <circle cx={x} cy={y} r="2" fill="#1a1410" />
          </g>
        ); })}
        {[-1, 0, 1].map((k) => { const [x, y] = pr(k * 40, 140, 0.97); return <g key={`v${k}`}><path d={`M${x} ${y - 8} v8`} stroke="#5a625c" strokeWidth="3" /><circle cx={x} cy={y} r="6" fill="none" stroke="#c2392f" strokeWidth="2.4" /><path d={`M${x - 6} ${y} h12 M${x} ${y - 6} v12`} stroke="#c2392f" strokeWidth="1.6" /></g>; })}
      </g>
      {/* 화실 */}
      <g data-o="firebox">
        {(() => { const [x0, y0] = pr(-34, 92, 0.97), [x1, y1] = pr(34, 22, 0.97), w = x1 - x0, h = y1 - y0; return (
          <g>
            <rect x={x0 - 4} y={y0 - 4} width={w + 8} height={h + 8} rx="4" fill="#121614" />
            <rect x={x0} y={y0} width={w} height={h} rx="3" fill="url(#t3fire)">{!reduce && <animate attributeName="opacity" values="1;.82;1;.9;1" dur="1.6s" repeatCount="indefinite" />}</rect>
            <rect x={x0} y={y0} width={w * 0.5} height={h} fill="#3a403c" stroke="#121614" />
            <circle cx={x0 + w * 0.42} cy={y0 + h / 2} r="3.4" fill="#c9a24a" />
            {Array.from({ length: 5 }, (_, i) => <path key={i} d={`M${x0 + w * 0.6 + i * 5} ${y0 + 6} v${h - 12}`} stroke="#1a0e0a" strokeWidth="1.4" />)}
            <circle cx={x0 + w * 0.75} cy={y0 + h * 0.6} r="40" fill="url(#tn-warm)" pointerEvents="none" />
          </g>
        ); })()}
      </g>
      {/* 기적 줄 */}
      <g data-o="whistle">
        {(() => { const [x, y] = pr(90, 210, 0.9); return <g style={reduce ? undefined : { transformOrigin: `${x}px ${y}px`, animation: 'tnSway 2.6s ease-in-out infinite' }}><path d={`M${x} ${y} V${y + 44}`} stroke="#c9b89a" strokeWidth="1.6" /><rect x={x - 3} y={y + 44} width="6" height="12" rx="3" fill="#8a2a1a" /></g>; })()}
      </g>
      {/* 수첩(안쪽 벽 왼쪽 못) */}
      <g data-o="log">
        {(() => { const [x, y] = pr(-92, 140, 1); return (
          <g>
            <circle cx={x} cy={y} r="1.6" fill="#888" />
            <path d={`M${x} ${y} l-8 10 M${x} ${y} l8 10`} stroke="#6a6a6a" strokeWidth=".8" />
            {!logGone ? <g><rect x={x - 11} y={y + 10} width="22" height="30" rx="2" fill="#2a3a2a" stroke="#0a120a" /><rect x={x - 9} y={y + 13} width="18" height="24" fill="#eef0e8" />{[18, 23, 28, 33].map((d) => <rect key={d} x={x - 7} y={y + d} width="13" height="1.2" fill="#556" />)}</g> : <rect x={x - 11} y={y + 10} width="22" height="30" fill="#000" opacity=".2" />}
          </g>
        ); })()}
      </g>
      {/* 옆문(왼쪽 벽, 출구) */}
      <g data-o="door">
        <g transform={wallPanel('L', 0.64, 0.92, 0, 176, 40, 120)}>
          <rect width="40" height="120" fill={exit ? '#ffe6a8' : '#3a4440'} stroke="#121614" strokeWidth="2" />
          {!exit && <g><rect x="6" y="8" width="28" height="34" rx="3" fill="#0c1424" /><rect x="6" y="8" width="28" height="34" rx="3" fill="url(#pk-glass)" />{Array.from({ length: 8 }, (_, i) => <circle key={i} cx={8 + (i * 7) % 26} cy={12 + (i * 11) % 28} r=".9" fill="#fff" />)}<rect x="30" y="60" width="5" height="14" rx="2" fill="#c9a24a" />{[4, 36].map((x) => [10, 60, 110].map((y) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.4" fill="#6a726c" />))}</g>}
        </g>
      </g>
      {/* 노선도(오른쪽 벽) */}
      <g data-o="map">
        <g transform={wallPanel('R', 0.66, 0.9, 84, 176, 60, 92)}>
          <rect width="60" height="92" rx="2" fill="#c9a24a" />
          <rect x="3" y="3" width="54" height="86" fill="#e8dcbc" />
          <path d="M30 84 V76 M30 76 l-14 -9 l14 -9 l14 9z M30 58 l-14 -9 l14 -9 l14 9z M30 40 l-14 -9 l14 -9 l14 9z M30 22 l-14 -9 M30 22 l14 -9" stroke={route ? '#c2392f' : '#2a2a2a'} strokeWidth="2" fill="none" />
          {[76, 58, 40, 22].map((y) => <circle key={y} cx="30" cy={y} r="2.6" fill="#2a2a2a" />)}
          <rect x="22" y="84" width="16" height="5" fill="#2c4a7a" />
        </g>
      </g>
      {/* 석탄 더미 + 삽(앞 왼쪽) */}
      <g data-o="coal">
        {(() => { const [x, y] = pr(-70, 0, 0.5); return (
          <g>
            <ellipse cx={x} cy={y + 4} rx="80" ry="12" fill="url(#pk-sh)" opacity=".7" />
            <path d={`M${x - 76} ${y + 6} q20 -${56 - dug * 8} 70 -${70 - dug * 10} q50 16 84 ${70 - dug * 10}z`} fill="#141414" />
            {Array.from({ length: 22 }, (_, i) => { const t = i / 21, px = x - 66 + t * 140, py = y + 2 - Math.sin(t * Math.PI) * (58 - dug * 9) + (i % 3) * 6; return <path key={i} d={`M${px} ${py} l4 -3 l5 2 l-1 5 l-6 1z`} fill={i % 4 ? '#262626' : '#3a3a3a'} />; })}
            {!handle && !run.inv.includes('t3_handle') && dug >= 3 && <rect x={x + 6} y={y - 18} width="22" height="6" rx="3" fill="#c2392f" transform={`rotate(-16 ${x + 16} ${y - 15})`} />}
            <path d={`M${x + 40} ${y - 2} L${x + 70} ${y - 60}`} stroke="#6a4a2a" strokeWidth="3.4" /><path d={`M${x + 32} ${y + 4} l12 -16 l10 6 l-10 14z`} fill="#5a5e62" stroke="#222" />
          </g>
        ); })()}
      </g>
      {/* 브레이크(앞 오른쪽) */}
      <g data-o="brake">
        <FloorShadow X={64} D={0.54} rx={26} />
        <Cube X0={48} X1={82} Y0={0} Y1={56} D0={0.5} D1={0.58} c="#3a4440" tex={null}
          face={({ w, h }) => <g><rect width={w} height={h} fill="url(#pk-metal)" /><rect x="4" y="6" width={w - 8} height="10" rx="2" fill="#c2392f" /><Txt x={w / 2} y={14} s={6.4} c="#fff">BRAKE</Txt>{[0.2, 0.8].map((t) => <circle key={t} cx={w * t} cy={h - 6} r="1.6" fill="#6a726c" />)}</g>} />
        {(() => { const [x, y] = pr(64, 56, 0.54), ang = exit ? 40 : -20; return (
          <g transform={`rotate(${ang} ${x} ${y})`} style={{ transition: 'transform .9s cubic-bezier(.5,0,.3,1.4)' }}>
            <rect x={x - 3} y={y - 70} width="6" height="70" rx="2" fill="#7a7e84" stroke="#2a2e32" />
            {(handle || exit) && <rect x={x - 6} y={y - 86} width="12" height="20" rx="4" fill="#c2392f" stroke="#5a1410" />}
          </g>
        ); })()}
      </g>
      {exit && <rect width="360" height="480" fill="url(#tn-warm)" opacity=".5" pointerEvents="none" />}
      <rect width="360" height="480" fill="url(#pk-vig)" pointerEvents="none" />
    </Svg>
  );
});
