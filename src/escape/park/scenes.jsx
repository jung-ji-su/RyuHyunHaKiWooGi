// 부리부리랜드 방 그림(2026-12-19) — 장면 viewBox 360×480, 정면 한 점 투시(kit.jsx). 상태(flags)에 따라 열린 서랍·돌아간 회전문 등을 바꿔 그린다.
// 누를 물건은 data-o로 표시(반짝임·윤곽 없음). 움직임은 SVG SMIL·CSS만, 움직임 줄이기면 정지 그림.
// 남은 시간 단계(stage 0~3)에 따라 랜디가 조금씩 이상해진다(눈 붉어짐·손 흔들기·거울 속 랜디 등). 방을 어둡게 하지는 않는다.
import { memo } from 'react';
import { pr, poly, wallPanel } from './geo';
import { Cube, FloorShadow, Shell, KitDefs, Bulbs, Lamp } from './kit';
import { Randy, RideIcon, SaddleMark, Gear } from './art';
import { KIDS, HORSES, MANE, TAIL, BEAM } from './data';

const fl = (run, k) => !!run.flags[k];
const KF = '@keyframes pkWave{0%,100%{transform:rotate(0deg)}50%{transform:rotate(-16deg)}}@keyframes pkBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}@keyframes pkSway{0%,100%{transform:rotate(-2deg)}50%{transform:rotate(2deg)}}';
const Svg = ({ children }) => <svg viewBox="0 0 360 480" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" style={{ display: 'block' }}><style>{KF}</style><KitDefs />{children}</svg>;
// 옆벽 세로 줄무늬(투시): 깊이 사이를 n칸으로 나눠 번갈아 칠한다
function SideStripes({ side, c, n = 7, Y0 = 60, Y1 = 210, o = 1 }) {
  const X = side === 'L' ? -108 : 108, inv = (i) => 1 / (1 + (i * (1 / 0.36 - 1)) / (n * 2));
  return <g opacity={o}>{Array.from({ length: n }, (_, i) => { const a = inv(i * 2), b = inv(i * 2 + 1); return <path key={i} d={poly(pr(X, Y1, a), pr(X, Y1, b), pr(X, Y0, b), pr(X, Y0, a))} fill={c} />; })}</g>;
}
const Txt = ({ x, y, s = 8, c = '#2a1a14', w = 700, f = "'Jua','Noto Sans KR',sans-serif", a = 'middle', children, o = 1 }) => <text x={x} y={y} fontSize={s} fill={c} fontWeight={w} fontFamily={f} textAnchor={a} opacity={o}>{children}</text>;
// 바닥에 선 랜디(세계 X 가운데, 깊이 D, 키 H)
const StandRandy = ({ X, D, H = 120, look, red, wave, reduce, empty }) => {
  const [x, y] = pr(X, 0, D), h = H / D, w = h / 2;
  return <g><FloorShadow X={X} D={D} rx={34} /><svg x={x - w / 2} y={y - h} width={w} height={h} viewBox="0 0 100 200" overflow="visible"><Randy look={look} red={red} wave={wave} reduce={reduce} empty={empty} /></svg></g>;
};

// ═══════════════ 1방: 매표소 ═══════════════
// 안쪽 벽: 간판·요금표·매표 창구(계산대·마이크), 왼쪽 벽: 키 재기 판·팝콘 수레, 오른쪽 벽: 운영 안내, 앞: 분실물 상자·쓰레기통·회전문
export const Room1 = memo(function Room1({ run, reduce, look = 180, stage = 0 }) {
  const regOpen = fl(run, 'p1.register'), exit = fl(run, 'p1.exit'), mapGone = run.docs.includes('p1_map'), rcptGone = run.docs.includes('p1_receipt');
  const lk = Math.max(-1, Math.min(1, (look - 270) / 80));
  return (
    <Svg>
      <defs>
        <pattern id="p1wb" width="16" height="40" patternUnits="userSpaceOnUse"><rect width="16" height="40" fill="#d9c2a8" /><rect width="8" height="40" fill="#c98a9a" /><circle cx="12" cy="20" r="1.2" fill="#fff" opacity=".4" /></pattern>
        <linearGradient id="p1win" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1a2a3a" /><stop offset="1" stopColor="#0a1018" /></linearGradient>
      </defs>
      <Shell id="p1" wallB="url(#p1wb)" wallL="#c98a9a" wallR="#b97a8a" ceil="#1c1018" fc={['#e2d6c2', '#5a3a44']} wainscot="#5a3a2a" />
      <SideStripes side="L" c="#d9c2a8" /><SideStripes side="R" c="#cdb49a" />
      {/* 벽 때·물 얼룩·벗겨진 벽지 */}
      <g pointerEvents="none" opacity=".55">
        <path d="M90 180 q6 20 -2 40 q10 10 4 30 l-10 0 q-6 -40 8 -70z" fill="#5a4038" />
        <ellipse cx="260" cy="120" rx="22" ry="12" fill="#6a5040" opacity=".5" />
        <path d="M80 40 q10 30 0 60" stroke="#6a4a3a" strokeWidth="6" fill="none" opacity=".4" />
      </g>
      {/* 간판 */}
      <g>
        <rect x="88" y="46" width="184" height="26" rx="13" fill="#2a1418" />
        <rect x="90" y="48" width="180" height="22" rx="11" fill="#f2d7a8" stroke="#8a3a2a" strokeWidth="2" />
        <Txt x={180} y={64} s={14} c="#c2304a">부리부리랜드 매표소</Txt>
        <path d="M232 52 l8 14" stroke="#2a1418" strokeWidth="1.4" opacity=".5" />
        <circle cx="96" cy="59" r="3" fill="#ffd84d" /><circle cx="264" cy="59" r="3" fill="#3a3436" />
      </g>
      <Bulbs a={[76, 28]} b={[284, 28]} n={11} sag={4} broken={[3, 8]} blink={6} reduce={reduce} />
      {/* 요금표(창구 오른쪽) */}
      <g data-o="board" transform="translate(166 0)">
        <rect x="80" y="78" width="46" height="90" rx="3" fill="#000" opacity=".35" transform="translate(2 3)" />
        <rect x="80" y="78" width="46" height="90" rx="3" fill="#2f4a3c" stroke="#7a5a3a" strokeWidth="3" />
        <rect x="83" y="81" width="40" height="13" fill="#c2304a" />
        <Txt x={103} y={91} s={8.5} c="#fff">요금표</Txt>
        <Txt x={84} y={106} s={6.4} c="#f2ead8" a="start">어른</Txt><Txt x={122} y={106} s={6.4} c="#ffe08a" a="end">1,200</Txt>
        <Txt x={84} y={120} s={6.4} c="#f2ead8" a="start">어린이</Txt><Txt x={122} y={120} s={6.4} c="#ffe08a" a="end">800</Txt>
        <Txt x={84} y={134} s={6.4} c="#f2ead8" a="start">풍선</Txt><Txt x={122} y={134} s={6.4} c="#ffe08a" a="end">500</Txt>
        <path d="M84 140 h38" stroke="#f2ead8" strokeOpacity=".3" />
        <g transform="translate(103 154)"><RideIcon id="carousel" c="#f2ead8" w={1.4} /></g>
        <path d="M118 150 q4 8 -2 16" stroke="#5a2a2a" strokeWidth="1.4" fill="none" opacity=".6" />
      </g>
      {/* 매표 창구 */}
      <g pointerEvents="none">
        <path d="M134 176 V98 q0 -16 18 -16 h68 q18 0 18 16 V176z" fill="#7aa898" stroke="#3a5a50" strokeWidth="2" />
        <path d="M140 172 V100 q0 -12 14 -12 h64 q14 0 14 12 V172z" fill="url(#p1win)" />
        {/* 창 너머 사무실: 걸린 '영업 끝' 팻말·전등 */}
        <path d="M160 96 v8 M190 96 v8" stroke="#555" strokeWidth=".8" />
        <g transform="rotate(-8 175 112)"><rect x="158" y="104" width="34" height="14" rx="2" fill="#c2304a" /><Txt x={175} y={114} s={7} c="#fff">영업 끝</Txt></g>
        {stage >= 1 && <g opacity=".85"><path d="M212 172 q-4 -30 4 -52" stroke="#ddd" strokeWidth=".8" fill="none" /><ellipse cx="216" cy="114" rx="8" ry="10" fill={KIDS.민지}>{!reduce && <animate attributeName="cy" values="114;110;114" dur="4s" repeatCount="indefinite" />}</ellipse></g>}
        {/* 유리에 눌린 얼굴 자국(랜디) */}
        <ellipse cx="200" cy="140" rx="14" ry="12" fill="#e3a0b6" opacity=".14" /><path d="M190 146 q10 6 20 0" stroke="#e3a0b6" strokeOpacity=".3" fill="none" />
        <path d="M140 100 L232 172" stroke="#fff" strokeOpacity=".06" strokeWidth="14" />
        <rect x="140" y="88" width="92" height="84" fill="url(#pk-glass)" />
        <rect x="170" y="164" width="32" height="10" rx="3" fill="#1a2426" />
      </g>
      <Lamp x={186} y={-2} len={18} r={80} reduce={reduce} />
      {/* 계산대 */}
      <Cube X0={-64} X1={50} Y0={0} Y1={72} D0={0.86} D1={0.98} c="#8a5a3a" tex="pk-wood" topC="#a8744e"
        face={({ w }) => (
          <g>
            <rect x="4" y="6" width={w - 8} height="10" fill="#c2304a" /><Txt x={w / 2} y={14} s={7.6} c="#fff">TICKET</Txt>
            {[0, 1, 2].map((i) => <rect key={i} x={10 + i * 34} y="24" width="26" height="36" rx="2" fill="#6a4228" stroke="#4a2a18" />)}
            <rect x="12" y="44" width="22" height="9" fill="#f2e6c8" transform="rotate(-6 23 48)" />
            <path d="M80 30 q4 14 -2 30" stroke="#4a1a14" strokeWidth="2" fill="none" opacity=".5" />
          </g>
        )} />
      {/* 금전등록기 */}
      <g data-o="register">
        <Cube X0={-26} X1={14} Y0={72} Y1={96} D0={0.9} D1={0.97} c="#c9c2b0" edge="#4a463e" tex={null}
          face={({ w }) => (
            <g>
              {Array.from({ length: 12 }, (_, i) => <rect key={i} x={3 + (i % 6) * 6} y={4 + Math.floor(i / 6) * 6} width="4.4" height="4.4" rx="1" fill={i === 11 ? '#c2304a' : '#3a3830'} />)}
              <rect x="2" y="17" width={w - 4} height="6" rx="1" fill={regOpen ? '#120e0a' : '#a8a090'} stroke="#4a463e" strokeWidth=".6" />
              {!regOpen && <rect x={w / 2 - 4} y="19" width="8" height="1.6" rx=".8" fill="#4a463e" />}
            </g>
          )} />
        {/* 화면(위로 솟은 표시창) */}
        {(() => { const [x, y] = pr(-14, 110, 0.93); return (
          <g>
            <rect x={x - 1} y={y} width="28" height="16" rx="2" fill="#2a2a26" />
            <rect x={x + 2} y={y + 3} width="22" height="9" fill="#0a1a10" />
            <text x={x + 13} y={y + 10.5} fontSize="7" textAnchor="middle" fill="#58d06f" fontFamily="'Courier New',monospace">{regOpen ? '0000' : '----'}{!reduce && !regOpen && <animate attributeName="opacity" values="1;.2;1" dur="1.4s" repeatCount="indefinite" />}</text>
          </g>
        ); })()}
        {regOpen && (() => { const [x, y] = pr(-28, 72, 0.86); return <g><rect x={x} y={y - 2} width="50" height="12" fill="#a8a090" stroke="#4a463e" /><rect x={x + 3} y={y} width="44" height="6" fill="#120e0a" />{[0, 1, 2, 3].map((i) => <circle key={i} cx={x + 8 + i * 11} cy={y + 3} r="2.4" fill="#e8c860" />)}</g>; })()}
      </g>
      {/* 마이크 */}
      <g data-o="mic">
        {(() => { const [x, y] = pr(30, 72, 0.9); return (
          <g>
            <ellipse cx={x} cy={y + 1} rx="8" ry="2.4" fill="#2a2a2a" />
            <path d={`M${x} ${y} q-2 -14 4 -22 q6 -8 2 -14`} stroke="#3a3a3a" strokeWidth="2.4" fill="none" />
            <rect x={x - 1} y={y - 44} width="9" height="12" rx="4" fill="#5a5a5a" stroke="#222" /><path d={`M${x} ${y - 40} h7 M${x} ${y - 37} h7 M${x} ${y - 34} h7`} stroke="#999" strokeWidth=".6" />
            <circle cx={x + 8} cy={y - 6} r="2" fill="#5a1a1a" />
            <rect x={x - 12} y={y - 4} width="12" height="5" fill="#ece6d4" transform={`rotate(8 ${x - 6} ${y - 2})`} />
          </g>
        ); })()}
      </g>
      {/* 키 재기 판(왼쪽 벽) */}
      <g data-o="height" transform={wallPanel('L', 0.68, 0.92, 110, 215, 60, 186)}>
        <rect x="0" y="0" width="60" height="186" rx="4" fill="#f2e2b8" stroke="#8a6a3a" strokeWidth="3" />
        {Array.from({ length: 16 }, (_, i) => <path key={i} d={`M44 ${176 - i * 10} h${i % 2 ? 6 : 12}`} stroke="#5a4020" strokeWidth="1.2" />)}
        {[{ cm: 120, y: 56 }, { cm: 100, y: 96 }].map((m) => <Txt key={m.cm} x={40} y={m.y + 3} s={7} c="#5a4020" a="end">{m.cm}</Txt>)}
        {[['서아', 104, KIDS.서아], ['민지', 110, KIDS.민지], ['준호', 128, KIDS.준호]].map(([n, cm, c]) => { const y = 176 - (cm - 20) * 1; return <g key={n}><path d={`M8 ${y} h48`} stroke={c} strokeWidth="2.4" /><Txt x={10} y={y - 2} s={7} c={c} a="start">{n}</Txt></g>; })}
        {/* 맨 위: 랜디 그림(키 재 주는 토끼) */}
        <svg x="6" y="2" width="34" height="40" viewBox="10 -2 80 96"><Randy body={false} red={stage >= 2} look={0.4} /></svg>
        <path d="M2 150 q6 6 0 20" stroke="#6a2a2a" strokeWidth="1.4" fill="none" opacity=".5" />
      </g>
      {/* 운영 안내(오른쪽 벽) */}
      <g data-o="hours" transform={wallPanel('R', 0.66, 0.9, 104, 172, 60, 68)}>
        <rect width="60" height="68" rx="3" fill="#2a3a5a" stroke="#c9b48a" strokeWidth="2.4" />
        <rect x="3" y="3" width="54" height="12" fill="#f2d7a8" /><Txt x={30} y={12.5} s={7.6} c="#2a3a5a">운영 안내</Txt>
        <Txt x={30} y={29} s={7} c="#fff">10:00 ~ 21:30</Txt>
        <path d="M6 34 h48" stroke="#fff" strokeOpacity=".3" />
        <Txt x={30} y={45} s={6} c="#ffe08a">폐장 1시간 전부터</Txt>
        <Txt x={30} y={56} s={6.4} c="#ffe08a">모든 표 반값</Txt>
        <circle cx="52" cy="62" r="2.4" fill="#c2304a" />
      </g>
      {/* 팝콘 수레 */}
      <g data-o="popcorn">
        <FloorShadow X={-88} D={0.65} rx={20} />
        <Cube X0={-100} X1={-76} Y0={0} Y1={44} D0={0.62} D1={0.68} c="#c2304a" grime
          face={({ w, h }) => <g>{Array.from({ length: 4 }, (_, i) => <rect key={i} x={i * 7 + 1} width="3.5" height={h} fill="#fff" opacity=".85" />)}<circle cx={w / 2} cy={h - 2} r="4" fill="#2a2a2a" /></g>} />
        <Cube X0={-99} X1={-77} Y0={44} Y1={74} D0={0.63} D1={0.67} c="#9ab8c0" edge="#4a5a5a" grime={false}
          face={({ w, h }) => <g><rect width={w} height={h} fill="#fff" opacity=".1" />{Array.from({ length: 22 }, (_, i) => { const x = 3 + ((i * 7) % (w - 5)), y = h - 4 - Math.floor(i / 4) * 3.4; return <path key={i} d={`M${x - 2.4} ${y + 1} q-1 -3 1.6 -3.4 q1 -2.4 3 -.6 q2.6 .2 1.4 2.8 q-.4 2 -2.4 1.6 q-2 1 -3.6 -.4z`} fill="#f6e6b0" stroke="#c89848" strokeWidth=".4" />; })}<rect width={w} height={h} fill="url(#pk-glass)" /></g>} />
        {(() => { const a = pr(-102, 74, 0.62), b = pr(-74, 74, 0.62), t = pr(-88, 92, 0.64); return <path d={`M${a.join(' ')} L${t.join(' ')} L${b.join(' ')}z`} fill="#f2d7a8" stroke="#8a3a2a" />; })()}
        {(() => { const [x, y] = pr(-88, 80, 0.62); return <Txt x={x} y={y} s={7} c="#c2304a">POP</Txt>; })()}
      </g>
      {/* 랜디(안쪽 왼쪽 구석) */}
      <g data-o="randy" style={!reduce && stage >= 3 ? { transformOrigin: '102px 253px', animation: 'pkSway 2.4s ease-in-out infinite' } : undefined}>
        <StandRandy X={-76} D={0.98} H={124} look={lk} red={stage >= 2} wave={stage >= 3} reduce={reduce} />
      </g>
      {/* 쓰레기통 */}
      <g data-o="trash">
        <FloorShadow X={-30} D={0.62} rx={16} />
        <Cube X0={-42} X1={-18} Y0={0} Y1={34} D0={0.6} D1={0.66} c="#4a6a8a" grime
          face={({ w, h }) => <g>{[4, 10, 16].map((x) => <path key={x} d={`M${x} 3 v${h - 6}`} stroke="#2a4060" strokeWidth="1.4" />)}<rect x="2" y={h / 2 - 3} width={w - 4} height="6" fill="#fff" opacity=".2" /></g>} />
        {(() => { const [x, y] = pr(-30, 34, 0.62); return <g>{!rcptGone && <path d={`M${x - 6} ${y - 4} q4 -6 9 -2 q4 4 -2 6z`} fill="#f1ede2" stroke="#8a8270" strokeWidth=".6" />}<path d={`M${x + 2} ${y - 2} l6 -6 l3 3z`} fill="#c2304a" opacity=".8" /><ellipse cx={x - 12} cy={y + 54} rx="5" ry="2" fill="#e8c860" opacity=".7" /></g>; })()}
      </g>
      {/* 분실물 상자 */}
      <g data-o="lost">
        <FloorShadow X={14} D={0.5} rx={30} />
        <Cube X0={-6} X1={34} Y0={0} Y1={30} D0={0.48} D1={0.54} c="#a87a4a" tex="pk-wood"
          face={({ w, h }) => <g><path d={`M0 ${h - 8} h${w}`} stroke="#5a3a1a" strokeWidth="1.2" /><path d={`M0 8 h${w}`} stroke="#5a3a1a" strokeWidth="1.2" /></g>} />
        {(() => { const [x, y] = pr(14, 30, 0.51); return (
          <g>
            <path d={`M${x - 26} ${y - 2} q2 -12 10 -10 l4 10z`} fill={KIDS.준호} /><path d={`M${x - 16} ${y - 2} h8 q1 2 -2 3 h-6z`} fill="#1f4e9a" />
            <path d={`M${x + 16} ${y - 4} l-6 -4 v8z M${x + 16} ${y - 4} l6 -4 v8z`} fill={KIDS.서아} stroke="#8a6a10" strokeWidth=".6" />
            <path d={`M${x + 4} ${y - 6} q4 -14 -2 -24`} stroke="#ddd" strokeWidth=".8" fill="none" />
            <ellipse cx={x + 2} cy={y - 38} rx="8" ry="10" fill={KIDS.민지} /><ellipse cx={x - 1} cy={y - 42} rx="2.4" ry="3.4" fill="#fff" opacity=".45" />
            {!mapGone && <rect x={x - 12} y={y - 12} width="20" height="12" fill="#f4e6b8" stroke="#7a6438" strokeWidth=".6" transform={`rotate(-10 ${x - 2} ${y - 6})`} />}
            {!mapGone && <path d={`M${x - 10} ${y - 4} q4 -4 8 0 q4 4 8 -2`} stroke={KIDS.민지} strokeWidth="1" fill="none" strokeDasharray="2 1" transform={`rotate(-10 ${x - 2} ${y - 6})`} />}
          </g>
        ); })()}
      </g>
      {/* 회전문(출구) */}
      <g data-o="door">
        <FloorShadow X={62} D={0.72} rx={36} />
        <Cube X0={56} X1={80} Y0={0} Y1={64} D0={0.7} D1={0.76} c="#8a96a0" edge="#3a4048" tex={null}
          face={({ w, h }) => <g><rect width={w} height={h} fill="url(#pk-metal)" /><rect x="4" y="10" width={w - 8} height="10" rx="2" fill="#1a1e22" /><rect x="7" y="13" width={w - 14} height="4" fill="#0a0a0a" /><circle cx={w / 2} cy="32" r="4" fill={exit ? '#3ac860' : '#c2304a'} /><rect x="4" y={h - 10} width={w - 8} height="6" fill="#4a5058" /></g>} />
        {/* 회전 팔(세 갈래) */}
        {(() => { const [x, y] = pr(50, 48, 0.7); const rot = exit ? 60 : 0; return (
          <g transform={`rotate(${rot} ${x} ${y})`} style={{ transition: 'transform .6s' }}>
            {[0, 120, 240].map((a) => <path key={a} d={`M${x} ${y} l${Math.cos((a * Math.PI) / 180) * -34} ${Math.sin((a * Math.PI) / 180) * 12}`} stroke="#c9ced2" strokeWidth="4" strokeLinecap="round" />)}
            <circle cx={x} cy={y} r="5" fill="#6a7078" />
          </g>
        ); })()}
        {/* 위 팻말: 민지 사진 + 자유이용권 */}
        {(() => { const [x, y] = pr(56, 96, 0.7); return (
          <g>
            <path d={`M${x + 4} ${y + 10} V${y + 66}`} stroke="#4a5058" strokeWidth="3" />
            <rect x={x - 22} y={y - 6} width="62" height="30" rx="3" fill="#f2d7a8" stroke="#8a3a2a" strokeWidth="1.6" />
            <rect x={x - 19} y={y - 3} width="18" height="24" fill="#fff" stroke="#aaa" strokeWidth=".6" />
            <circle cx={x - 10} cy={y + 6} r="4.4" fill="#f0d0b0" /><path d={`M${x - 15} ${y + 18} q5 -8 10 0z`} fill={KIDS.민지} /><path d={`M${x - 14} ${y + 3} q4 -5 8 0`} fill="#3a2418" />
            <ellipse cx={x - 2} cy={y + 2} rx="3.4" ry="4" fill={KIDS.민지} /><path d={`M${x - 2} ${y + 6} v12`} stroke="#bbb" strokeWidth=".5" />
            <Txt x={x + 18} y={y + 8} s={7} c="#8a3a2a">민지</Txt>
            <rect x={x + 4} y={y + 12} width="30" height="9" rx="1.5" fill="#f6d36a" stroke="#8a6a1a" strokeWidth=".5" /><Txt x={x + 19} y={y + 19} s={5.6} c="#8a3a1a">자유이용권</Txt>
          </g>
        ); })()}
      </g>
      <rect width="360" height="480" fill="url(#pk-vig)" pointerEvents="none" />
    </Svg>
  );
});

// ═══════════════ 2방: 거울의 집 ═══════════════
// 안쪽 벽: 거울 문 셋 + 위에 랜디 얼굴 셋(빨강·파랑·노랑 눈), 왼쪽 벽: 웃는 거울(울퉁불퉁) + 손거울 선반, 오른쪽 벽: 김 서린 거울
// 앞: 스티커 사진기(왼쪽)·인형뽑기(오른쪽)·손전등 걸이(가운데 왼쪽)
const EYE_C = { red: '#e0303a', blue: '#2f6fd0', yellow: '#f2c230' };
function MirrorPane({ d, id, wavy, children }) {
  return (
    <g>
      <path d={d} fill={`url(#${id})`} />
      {wavy && <path d={d} fill="url(#p2wave)" opacity=".6" />}
      {children}
      <path d={d} fill="url(#pk-glass)" />
    </g>
  );
}
export const Room2 = memo(function Room2({ run, reduce, look = 180, stage = 0 }) {
  const exit = fl(run, 'p2.exit'), placed = fl(run, 'p2.placed'), hasHM = run.inv.includes('p2_handmirror') || fl(run, 'p2.read'), read = fl(run, 'p2.read'), wiped = fl(run, 'p2.wiped');
  const lit = fl(run, 'p2.loaded'), lightTaken = run.inv.includes('p2_light') || placed;
  const hx = (look - 180) / 180;
  return (
    <Svg>
      <defs>
        <pattern id="p2wb" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="#3a2a4a" /><path d="M12 2 l3 10 l-3 10 l-3 -10z" fill="#4a3a5e" /></pattern>
        <linearGradient id="p2m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#c8d4e4" /><stop offset=".45" stopColor="#6a7890" /><stop offset=".7" stopColor="#9aa8c0" /><stop offset="1" stopColor="#4a566c" /></linearGradient>
        <linearGradient id="p2md" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#7a8aa4" /><stop offset=".5" stopColor="#3a4660" /><stop offset="1" stopColor="#5a6a84" /></linearGradient>
        <pattern id="p2wave" width="20" height="14" patternUnits="userSpaceOnUse"><path d="M0 7 q5 -6 10 0 t10 0" stroke="#fff" strokeOpacity=".25" fill="none" strokeWidth="2" /></pattern>
        <radialGradient id="p2fog" cx=".5" cy=".5" r=".6"><stop offset="0" stopColor="#e8eef4" stopOpacity=".75" /><stop offset="1" stopColor="#c8d4e0" stopOpacity=".35" /></radialGradient>
      </defs>
      <Shell id="p2" wallB="url(#p2wb)" wallL="#33263f" wallR="#2c2038" ceil="#0e0a14" fc={['#e8e2f0', '#2a2234']} />
      <Bulbs a={[74, 42]} b={[286, 42]} n={10} sag={5} colors={['#ff8ad0', '#8ad8ff', '#fff08a']} broken={[1, 7]} blink={3} reduce={reduce} />
      {/* 거울 문 셋(출구) */}
      <g data-o="door">
        {['red', 'blue', 'yellow'].map((k, i) => {
          const x = 102 + i * 54, open = exit && k === 'blue';
          return (
            <g key={k}>
              <path d={`M${x} 248 V114 q0 -22 24 -22 q24 0 24 22 V248z`} fill="#1a1424" stroke="#c9a85a" strokeWidth="3" />
              {open ? <path d={`M${x + 4} 248 V116 q0 -18 20 -18 q20 0 20 18 V248z`} fill="#fff8d8" opacity=".9" /> : (
                <MirrorPane id="p2m" d={`M${x + 4} 248 V116 q0 -18 20 -18 q20 0 20 18 V248z`}>
                  {/* 거울 속 햄찌 그림자 */}
                  <ellipse cx={x + 24 + hx * 6} cy="226" rx="7" ry="9" fill="#2a2030" opacity=".35" />
                  {stage >= 1 && i === 2 - (stage % 3) && <svg x={x + 6} y="150" width="36" height="72" viewBox="0 0 100 200" opacity=".45"><Randy red={stage >= 2} /></svg>}
                </MirrorPane>
              )}
              {/* 위 랜디 얼굴: 눈 색 */}
              <circle cx={x + 24} cy="80" r="14" fill="#e3a0b6" stroke="#8a4a5a" />
              <path d={`M${x + 14} 70 q-4 -14 2 -18 q4 6 2 16z M${x + 34} 70 q8 -10 14 -8 q-4 6 -12 10z`} fill="#e3a0b6" />
              <circle cx={x + 19} cy="78" r="3.4" fill={EYE_C[k]} /><circle cx={x + 29} cy="78" r="3.4" fill={EYE_C[k]} />
              {!reduce && <circle cx={x + 19} cy="78" r="6" fill={EYE_C[k]} opacity=".25"><animate attributeName="opacity" values=".1;.4;.1" dur={`${2 + i * 0.6}s`} repeatCount="indefinite" /></circle>}
              <path d={`M${x + 16} 86 q8 6 16 0`} stroke="#3a0a14" strokeWidth="1.4" fill="none" />
            </g>
          );
        })}
        {/* 바닥 빛 받침대 */}
        {(() => { const [x, y] = pr(-60, 0, 0.8); return <g><rect x={x - 8} y={y - 10} width="16" height="10" fill="#5a4a6a" stroke="#2a2030" />{placed && <g><rect x={x - 7} y={y - 16} width="14" height="6" rx="2" fill="#3a3e48" /><path d={`M${x + 7} ${y - 13} L190 ${y - 13}`} stroke="#fff6c8" strokeWidth="2" opacity=".7" /></g>}</g>; })()}
      </g>
      {/* 웃는 거울(왼쪽 벽, 울퉁불퉁) + 손거울 선반 */}
      <g data-o="funhouse">
        <g transform={wallPanel('L', 0.62, 0.86, 30, 196, 70, 166)}>
          <path d="M0 0 h70 v166 h-70z" fill="#c9a85a" />
          <MirrorPane id="p2m" wavy d="M5 5 q30 -6 60 0 q6 40 0 78 q6 40 0 78 q-30 6 -60 0 q-6 -40 0 -78 q-6 -40 0 -78z">
            <ellipse cx="35" cy="128" rx="20" ry="26" fill="#3a2a40" opacity=".3" />
            {stage >= 2 && <svg x="12" y="40" width="46" height="92" viewBox="0 0 100 200" opacity=".4"><Randy red /></svg>}
          </MirrorPane>
          <rect x="-4" y="166" width="78" height="8" fill="#6a4a2a" />
        </g>
        {!hasHM && (() => { const [x, y] = pr(-100, 30, 0.7); return <g><ellipse cx={x} cy={y - 6} rx="7" ry="8" fill="#e08ab0" stroke="#8a3a5a" /><ellipse cx={x} cy={y - 6} rx="5" ry="6" fill="#c8dcf0" /><rect x={x - 1.6} y={y + 1} width="3.2" height="8" fill="#e08ab0" /></g>; })()}
      </g>
      {/* 김 서린 거울(오른쪽 벽) */}
      <g data-o="fog" transform={wallPanel('R', 0.62, 0.86, 30, 196, 70, 166)}>
        <rect width="70" height="166" fill="#8a7a5a" />
        <MirrorPane id="p2md" d="M5 5 h60 v156 h-60z">
          <rect x="5" y="5" width="60" height="156" fill="url(#p2fog)" opacity={wiped ? 0.35 : 1} />
          {wiped && <g fontFamily="'Gamja Flower',cursive" fontSize="9" fill="#5a1a2a" transform="matrix(-1 0 0 1 70 0)" opacity={read ? 0.25 : 0.9}>
            <text x="35" y="60" textAnchor="middle">준호는 늘</text><text x="35" y="74" textAnchor="middle">모자랑 같은 색</text><text x="35" y="88" textAnchor="middle">눈을 따라갔어</text>
          </g>}
          {!wiped && <g opacity=".5"><path d="M18 40 q6 8 0 16 M48 30 q-4 10 2 18" stroke="#fff" strokeWidth="3" fill="none" /></g>}
          {[14, 30, 50].map((x, i) => <path key={i} d={`M${x} 150 v-${10 + i * 4}`} stroke="#fff" strokeOpacity=".3" strokeWidth="1.4" />)}
        </MirrorPane>
      </g>
      {/* 손전등 걸이 */}
      <g data-o="flash">
        <FloorShadow X={-40} D={0.72} rx={14} />
        {(() => { const [x, y] = pr(-40, 0, 0.72), [, t] = pr(-40, 70, 0.72); return (
          <g>
            <path d={`M${x} ${y} V${t}`} stroke="#4a3a5a" strokeWidth="4" /><path d={`M${x - 10} ${y} h20`} stroke="#4a3a5a" strokeWidth="4" />
            <path d={`M${x} ${t + 4} h10 v6`} stroke="#8a8a8a" strokeWidth="1.6" fill="none" />
            {!lightTaken && <g transform={`rotate(80 ${x + 10} ${t + 14})`}><rect x={x + 2} y={t + 10} width="20" height="9" rx="3" fill="#3a3e48" /><path d={`M${x + 22} ${t + 8} l6 -3 v17 l-6 -3z`} fill="#5a606c" />{lit && <ellipse cx={x + 28} cy={t + 14} rx="2" ry="8" fill="#fff6c8" />}</g>}
          </g>
        ); })()}
      </g>
      {/* 스티커 사진기 */}
      <g data-o="booth">
        <FloorShadow X={-80} D={0.68} rx={34} />
        <Cube X0={-100} X1={-60} Y0={0} Y1={96} D0={0.64} D1={0.76} c="#e86a9a" grime
          face={({ w, h }) => (
            <g>
              <rect x="3" y="4" width={w - 6} height="14" rx="3" fill="#fff4c8" /><Txt x={w / 2} y={14} s={6.8} c="#c2304a">스티커 사진</Txt>
              <path d={`M6 24 h${w - 12} v${h - 30} h-${w - 12}z`} fill="#3a1a2a" />
              <path d={`M6 24 q8 30 0 ${h - 30} M${w / 2 - 4} 24 q-6 30 2 ${h - 30} M${w - 6} 24 q-8 30 0 ${h - 30}`} stroke="#c25a84" strokeWidth="6" fill="none" opacity=".9" />
              <rect x={w - 14} y={h - 26} width="9" height="14" fill="#fff" stroke="#999" strokeWidth=".6" />
              {Array.from({ length: 6 }, (_, i) => <circle key={i} cx={4 + i * 8} cy="21" r="1.4" fill={i % 2 ? '#ffd84d' : '#8ad8ff'} />)}
            </g>
          )} />
      </g>
      {/* 인형뽑기 */}
      <g data-o="claw">
        <FloorShadow X={80} D={0.68} rx={34} />
        <Cube X0={60} X1={100} Y0={0} Y1={100} D0={0.64} D1={0.76} c="#5ab6c8" grime
          face={({ w }) => (
            <g>
              <rect x="3" y="3" width={w - 6} height="12" rx="3" fill="#ffd84d" /><Txt x={w / 2} y={12.6} s={8} c="#c2304a">인형뽑기</Txt>
              <rect x="4" y="18" width={w - 8} height="52" fill="#16202a" />
              <path d={`M${w / 2} 18 v14`} stroke="#ccc" /><path d={`M${w / 2 - 6} 32 q6 6 12 0 M${w / 2} 32 v6`} stroke="#ccc" strokeWidth="1.4" fill="none" />
              {Array.from({ length: 9 }, (_, i) => <circle key={i} cx={8 + (i % 5) * 7 + (i > 4 ? 3 : 0)} cy={64 - (i > 4 ? 6 : 0)} r="3.6" fill={['#f08ab8', '#8ad8ff', '#ffd84d', '#a8ff8a', '#e3a0b6'][i % 5]} />)}
              <rect x="4" y="18" width={w - 8} height="52" fill="url(#pk-glass)" />
              <rect x="6" y="74" width={w - 12} height="18" rx="2" fill="#2a3a44" /><circle cx="14" cy="83" r="4" fill="#c2304a" /><rect x={w - 20} y="78" width="10" height="10" rx="5" fill="#3a3a3a" />
            </g>
          )} />
      </g>
      <rect width="360" height="480" fill="url(#pk-vig)" pointerEvents="none" />
    </Svg>
  );
});

// ═══════════════ 3방: 회전목마 ═══════════════
// 가운데 회전목마(지붕·전구·말 여섯), 왼쪽 오르간, 그 앞 악보대, 오른쪽 운전실, 앞: 벤치(서아의 그림)·풍선 수레·맨홀(출구)
// 회전목마 앞에 보이는 말 셋: 멈춘 말 기준 왼쪽·가운데(탑승구)·오른쪽
export function CarouselHorse({ h, x, y, s = 1, open = false, ribbon = false, reduce, bob = 0 }) {
  const m = MANE[h.mane], t = TAIL[h.tail];
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g style={!reduce && bob ? { animation: `pkBob ${2 + bob}s ease-in-out infinite` } : undefined}>
        <path d="M0 -70 V40" stroke="#d8b860" strokeWidth="3" />
        <path d="M-20 4 q-6 -16 6 -20 h22 q10 -14 20 -8 q6 4 -2 10 l-4 4 l2 18 q-2 8 -10 6 l-2 -10 h-18 l-4 12 q-6 2 -8 -4z" fill={h.body} stroke="#2a2018" strokeWidth="1.2" />
        <path d="M14 -22 q-4 -10 6 -12 q-2 6 2 10z M8 -18 q-2 -8 6 -10" fill={m} stroke="#2a2018" strokeWidth=".8" />
        <path d="M-20 -4 q-10 4 -12 16 q4 -4 8 -6" fill={t} stroke="#2a2018" strokeWidth=".8" />
        <circle cx="24" cy="-18" r="1.4" fill="#1a1412" />
        <path d="M-12 -16 h22 v8 h-22z" fill={open ? '#2a1a10' : '#c22a3a'} stroke="#2a1018" strokeWidth=".8" />
        <g transform="translate(-1 -12)"><SaddleMark k={h.saddle} c="#ffd84d" s={0.7} /></g>
        {ribbon && <path d="M6 -26 q-6 -6 -8 0 q2 4 8 0 q6 -6 8 0 q-2 4 -8 0 l-3 6 M6 -26 l3 6" fill={KIDS.서아} stroke="#8a6a10" strokeWidth=".6" />}
      </g>
    </g>
  );
}
export const Room3 = memo(function Room3({ run, reduce, stage = 0 }) {
  const organ = fl(run, 'p3.organ'), stopped = fl(run, 'p3.stopped'), boothOpen = fl(run, 'p3.booth'), exit = fl(run, 'p3.exit');
  const valve = fl(run, 'p3.valve'), drawingGone = run.docs.includes('p3_drawing'), sheetGone = run.docs.includes('p3_sheet');
  const pos = Number(run.flags['p3.pos'] ?? 0);   // 운전대로 돌린 칸(탑승구에 선 말 = HORSES[pos])
  const front3 = [-1, 0, 1].map((k) => HORSES[(pos + k + 6) % 6]);
  return (
    <Svg>
      <defs>
        <linearGradient id="p3sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0a0e24" /><stop offset="1" stopColor="#2a2040" /></linearGradient>
        <linearGradient id="p3roof" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e86a8a" /><stop offset="1" stopColor="#8a2a4a" /></linearGradient>
        <linearGradient id="p3gold" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#8a6418" /><stop offset=".4" stopColor="#f6dc8a" /><stop offset="1" stopColor="#8a6418" /></linearGradient>
        <radialGradient id="p3warm" cx=".5" cy=".4" r=".6"><stop offset="0" stopColor="#ffcf8a" stopOpacity=".35" /><stop offset="1" stopColor="#ffcf8a" stopOpacity="0" /></radialGradient>
      </defs>
      <Shell id="p3" wallB="url(#p3sky)" wallL="#22183a" wallR="#1e1634" ceil="#06070f" floor="plank" />
      {/* 밤하늘 별·달(안쪽 벽이 트인 하늘) */}
      <g pointerEvents="none">{Array.from({ length: 26 }, (_, i) => <circle key={i} cx={78 + ((i * 47) % 206)} cy={46 + ((i * 29) % 120)} r={i % 5 ? 0.8 : 1.4} fill="#fff" opacity={0.4 + (i % 3) * 0.2} />)}<circle cx="262" cy="66" r="12" fill="#f6efd0" opacity=".9" /><circle cx="267" cy="62" r="11" fill="#0a0e24" /></g>
      <ellipse cx="180" cy="190" rx="130" ry="110" fill="url(#p3warm)" pointerEvents="none" />
      {/* 회전목마 */}
      <g data-o="carousel">
        <FloorShadow X={0} D={0.86} rx={100} ry={18} />
        {/* 받침(원판) */}
        <ellipse cx="180" cy="262" rx="88" ry="12" fill="#6a2a3a" stroke="#2a1018" /><path d="M92 262 v8 q88 22 176 0 v-8" fill="#4a1a2a" />
        {Array.from({ length: 12 }, (_, i) => <circle key={i} cx={98 + i * 15} cy={267 + Math.sin((i / 11) * Math.PI) * 6} r="1.6" fill="#ffd84d" />)}
        {/* 가운데 기둥 */}
        <rect x="170" y="110" width="20" height="150" fill="#3a1a2a" /><rect x="170" y="110" width="20" height="150" fill="url(#p3gold)" opacity=".25" />
        <rect x="166" y="150" width="28" height="40" rx="3" fill="#f2d7a8" stroke="#8a6418" /><circle cx="180" cy="170" r="9" fill="#e3a0b6" /><circle cx="177" cy="168" r="1.6" fill="#111" /><circle cx="183" cy="172" r="1.4" fill="#111" /><path d="M175 174 q5 4 10 0" stroke="#3a0a14" fill="none" />
        {/* 말 셋(앞) — 가운데가 탑승구 */}
        <CarouselHorse h={front3[0]} x={122} y={226} s={0.9} reduce={reduce} bob={0.4} />
        <CarouselHorse h={front3[2]} x={238} y={226} s={0.9} reduce={reduce} bob={0.8} />
        <CarouselHorse h={front3[1]} x={176} y={236} s={1.05} open={valve} ribbon={stopped} reduce={reduce} />
        {/* 지붕 */}
        <path d="M80 112 L180 58 L280 112z" fill="url(#p3roof)" stroke="#4a1022" strokeWidth="1.6" />
        {Array.from({ length: 10 }, (_, i) => <path key={i} d={`M${80 + i * 20} 112 q10 12 20 0`} fill={i % 2 ? '#fff4f8' : '#f08ab8'} stroke="#8a3a5a" strokeWidth=".8" />)}
        <path d="M180 58 v-12" stroke="#8a6418" strokeWidth="2" /><path d="M180 46 l12 4 l-12 4z" fill="#ffd84d" />
        {Array.from({ length: 11 }, (_, i) => { const x = 84 + i * 19.2, y = 110 - Math.abs(x - 180) * 0.0 - (100 - Math.abs(x - 180)) * 0.5 + 2; return <g key={i}><circle cx={x} cy={y + 4} r="5" fill="#ffd84d" opacity={i === 3 || i === 8 ? 0.15 : 0.2} /><circle cx={x} cy={y + 4} r="2" fill={i === 3 || i === 8 ? '#4a4038' : '#fff2a8'}>{!reduce && i === 5 && <animate attributeName="opacity" values="1;.3;1" dur="2.6s" repeatCount="indefinite" />}</circle></g>; })}
        {stage >= 2 && <g opacity=".7"><circle cx="177" cy="168" r="2.4" fill="#ff2a2a" /><circle cx="183" cy="172" r="2.2" fill="#ff2a2a" /></g>}
      </g>
      {/* 오르간(왼쪽) */}
      <g data-o="organ">
        <FloorShadow X={-84} D={0.74} rx={28} />
        <Cube X0={-104} X1={-64} Y0={0} Y1={110} D0={0.7} D1={0.8} c="#7a2a3a" grime
          face={({ w }) => (
            <g>
              <path d={`M0 18 q${w / 2} -22 ${w} 0`} fill="#c9a85a" />
              {Array.from({ length: 7 }, (_, i) => <rect key={i} x={5 + i * 4.6} y={24 + Math.abs(i - 3) * 4} width="3.4" height={36 - Math.abs(i - 3) * 4} rx="1.6" fill="url(#p3gold)" />)}
              <rect x="4" y="66" width={w - 8} height="10" fill="#1a1012" />
              {HORSES.map((hh, i) => <rect key={hh.id} x={6 + i * 4.8} y="67" width="4" height="8" fill={hh.body} stroke="#000" strokeWidth=".3" />)}
              <rect x="6" y="82" width={w - 12} height="22" rx="2" fill={organ ? '#120a08' : '#5a1a2a'} stroke="#c9a85a" strokeWidth=".8" />
              {!organ && <circle cx={w / 2} cy="93" r="2.2" fill="#c9a85a" />}
            </g>
          )} />
      </g>
      {/* 악보대 */}
      <g data-o="sheet">
        <FloorShadow X={-44} D={0.54} rx={12} />
        {(() => { const [x, y] = pr(-44, 0, 0.54), [, t] = pr(-44, 58, 0.54); return (
          <g>
            <path d={`M${x} ${y} V${t} M${x - 8} ${y} l8 -6 l8 6`} stroke="#2a2a2a" strokeWidth="2" fill="none" />
            <path d={`M${x - 16} ${t - 18} h32 l-3 18 h-26z`} fill="#3a3a3a" />
            {!sheetGone && <g><rect x={x - 13} y={t - 30} width="26" height="20" fill="#f4efe0" transform={`rotate(-4 ${x} ${t - 20})`} />{[0, 1, 2, 3].map((k) => <path key={k} d={`M${x - 11} ${t - 26 + k * 4} h22`} stroke="#5a4e3a" strokeWidth=".5" transform={`rotate(-4 ${x} ${t - 20})`} />)}<circle cx={x - 5} cy={t - 22} r="1.8" fill={MANE.yellow} /><circle cx={x + 3} cy={t - 18} r="1.8" fill={MANE.blue} /></g>}
          </g>
        ); })()}
      </g>
      {/* 운전실(오른쪽) */}
      <g data-o="booth">
        <FloorShadow X={84} D={0.74} rx={30} />
        <Cube X0={64} X1={104} Y0={0} Y1={112} D0={0.7} D1={0.82} c="#2f6a8a" grime
          face={({ w, h }) => (
            <g>
              <rect x="3" y="4" width={w - 6} height="12" fill="#f2d7a8" /><Txt x={w / 2} y={13} s={7.6} c="#2f4a6a">운전실</Txt>
              <rect x="6" y="20" width={w - 12} height="30" fill="#0e1a24" /><rect x="6" y="20" width={w - 12} height="30" fill="url(#pk-glass)" />
              {boothOpen && <g>{HORSES.map((hh, i) => <circle key={hh.id} cx={w / 2 + Math.cos((i / 6) * Math.PI * 2) * 8} cy={35 + Math.sin((i / 6) * Math.PI * 2) * 8} r="2" fill={hh.body} />)}</g>}
              <rect x="10" y="56" width={w - 20} height={h - 60} fill={boothOpen ? '#0a0806' : '#245470'} stroke="#14364a" />
              {!boothOpen && <g><circle cx={w - 16} cy={h / 2 + 30} r="2.6" fill="#c9a85a" /><rect x={w - 17} y={h / 2 + 32} width="2" height="5" fill="#111" /></g>}
            </g>
          )} />
      </g>
      {/* 벤치 + 서아의 그림 */}
      <g data-o="bench">
        <FloorShadow X={-69} D={0.54} rx={32} />
        <Cube X0={-88} X1={-50} Y0={18} Y1={26} D0={0.5} D1={0.6} c="#8a5a3a" tex="pk-wood" />
        <Cube X0={-88} X1={-50} Y0={26} Y1={50} D0={0.59} D1={0.61} c="#7a4a2a" tex="pk-wood" />
        {[-84, -54].map((X) => <Cube key={X} X0={X} X1={X + 4} Y0={0} Y1={18} D0={0.51} D1={0.54} c="#3a2a20" grime={false} />)}
        {!drawingGone && (() => { const [x, y] = pr(-69, 26, 0.54); return <g transform={`rotate(-8 ${x} ${y - 8})`}><rect x={x - 14} y={y - 18} width="28" height="20" fill="#fbf6e8" stroke="#a89a78" strokeWidth=".6" /><path d={`M${x - 8} ${y - 4} q2 -8 8 -8 q6 0 8 4`} stroke="#8a5cc8" strokeWidth="2" fill="none" /><path d={`M${x - 6} ${y - 11} q-2 -4 3 -4`} stroke="#f6c632" strokeWidth="2" fill="none" /></g>; })()}
      </g>
      {/* 풍선 수레 */}
      <g data-o="cart">
        <FloorShadow X={64} D={0.5} rx={28} />
        <Cube X0={47} X1={81} Y0={10} Y1={38} D0={0.48} D1={0.55} c="#f2d7a8" grime
          face={({ h }) => <g>{Array.from({ length: 5 }, (_, i) => <rect key={i} x={i * 8} width="4" height={h} fill="#e86a9a" opacity=".8" />)}</g>} />
        {(() => { const [x, y] = pr(64, 38, 0.51); const cs = ['#d8343a', '#2f6fd0', '#f2c230', '#3fa063', '#f08ab8']; return (
          <g>
            {cs.map((c, i) => { const bx = x - 24 + i * 12, by = y - 40 - (i % 2) * 10; return <g key={c}><path d={`M${x} ${y} Q${bx} ${by + 30} ${bx} ${by + 10}`} stroke="#ddd" strokeWidth=".6" fill="none" /><ellipse cx={bx} cy={by} rx="8" ry="10" fill={c} stroke="#000" strokeOpacity=".3">{!reduce && <animate attributeName="cy" values={`${by};${by - 3};${by}`} dur={`${3 + i * 0.4}s`} repeatCount="indefinite" />}</ellipse><ellipse cx={bx - 3} cy={by - 4} rx="2" ry="3" fill="#fff" opacity=".4" /></g>; })}
            {[0, 1].map((k) => { const [wx, wy] = pr(k ? 79 : 51, 0, 0.48); return <circle key={k} cx={wx} cy={wy - 8} r="8" fill="#2a2a2a" stroke="#6a6a6a" />; })}
          </g>
        ); })()}
      </g>
      {/* 맨홀(출구) */}
      <g data-o="hatch">
        {(() => { const [x, y] = pr(2, 0, 0.44); return (
          <g>
            <ellipse cx={x} cy={y} rx="48" ry="16" fill="#1a1a1a" />
            {exit ? <ellipse cx={x} cy={y} rx="42" ry="13" fill="#000" /> : <g><ellipse cx={x} cy={y - 2} rx="44" ry="14" fill="#5a5c5e" stroke="#2a2c2e" strokeWidth="1.4" />{[-30, -15, 0, 15, 30].map((d) => <path key={d} d={`M${x + d} ${y - 14} q${d * 0.1} 12 0 24`} stroke="#3a3c3e" strokeWidth="1.2" fill="none" />)}<Txt x={x} y={y + 1} s={7} c="#2a2c2e">기계실</Txt></g>}
            {valve && !exit && <g><circle cx={x} cy={y - 8} r="10" fill="none" stroke="#c22a2a" strokeWidth="3" /><path d={`M${x - 10} ${y - 8} h20 M${x} ${y - 18} v20`} stroke="#c22a2a" strokeWidth="2.4" /></g>}
          </g>
        ); })()}
      </g>
      <rect width="360" height="480" fill="url(#pk-vig)" pointerEvents="none" />
    </Svg>
  );
});

// ═══════════════ 4방: 지하 기계실 ═══════════════
// 안쪽 벽: 배전반(왼쪽)·정문 승강기(오른쪽), 왼쪽 벽: 걸린 랜디 탈·발전기, 오른쪽 벽: 보일러(거꾸로 단 명판), 앞: 정비 일지 책상·공구함·쥐구멍
export const Room4 = memo(function Room4({ run, reduce, stage = 0 }) {
  const power = fl(run, 'p4.power'), gate = fl(run, 'p4.gate'), exit = fl(run, 'p4.exit'), tbOpen = fl(run, 'p4.toolbox');
  const logGone = run.docs.includes('p4_log'), sGone = run.inv.includes('p4_gearS') || fl(run, 'p4.peg.S') || power, mGone = run.inv.includes('p4_gearM') || fl(run, 'p4.peg.M') || power;
  return (
    <Svg>
      <defs>
        <pattern id="p4wb" width="30" height="16" patternUnits="userSpaceOnUse"><rect width="30" height="16" fill="#3e4a44" /><path d="M0 15.5 h30 M15 0 v8 M0 8 h30 M30 8 v8" stroke="#2a3430" strokeWidth="1" /></pattern>
        <radialGradient id="p4red" cx=".5" cy="0" r=".9"><stop offset="0" stopColor="#ff3a2a" stopOpacity=".28" /><stop offset="1" stopColor="#ff3a2a" stopOpacity="0" /></radialGradient>
      </defs>
      <Shell id="p4" wallB="url(#p4wb)" wallL="#34403a" wallR="#2e3a34" ceil="#0a0c0c" floor="concrete" />
      {/* 천장 파이프 */}
      <g pointerEvents="none">
        <path d="M0 22 L120 50 H250 L360 18" stroke="#5a5048" strokeWidth="9" fill="none" /><path d="M0 22 L120 50 H250 L360 18" stroke="#8a7a68" strokeWidth="2" fill="none" opacity=".5" />
        <path d="M30 0 V60 q0 14 14 14 H90" stroke="#4a5a54" strokeWidth="6" fill="none" />
        {!reduce && <g opacity=".5"><ellipse cx="120" cy="52" rx="6" ry="4" fill="#ddd"><animate attributeName="cy" values="52;30;52" dur="3s" repeatCount="indefinite" /><animate attributeName="opacity" values=".5;0;.5" dur="3s" repeatCount="indefinite" /></ellipse></g>}
      </g>
      {/* 비상등(빨간 회전등) */}
      {(() => { const on = gate; return <g pointerEvents="none"><rect x="176" y="36" width="10" height="8" fill="#444" /><ellipse cx="181" cy="48" rx="7" ry="6" fill={on ? '#ff4a3a' : '#5a1a14'} />{on && <ellipse cx="181" cy="120" rx="150" ry="100" fill="url(#p4red)">{!reduce && <animate attributeName="opacity" values="1;.4;1" dur="1.2s" repeatCount="indefinite" />}</ellipse>}</g>; })()}
      {/* 배전반 */}
      <g data-o="breaker">
        <rect x="98" y="76" width="76" height="104" rx="3" fill="#6a7470" stroke="#2a302e" strokeWidth="2" />
        <rect x="102" y="80" width="68" height="14" fill="#f2d24a" /><Txt x={136} y={90.5} s={8} c="#2a2a2a">배전반</Txt>
        {Array.from({ length: 6 }, (_, i) => { const on = String(run.flags['p4.sw'] ?? '').split(',').includes(['carousel', 'wheel', 'coaster', 'mirror', 'gate', 'emerg'][i]); return <g key={i}><rect x={106 + (i % 3) * 21} y={102 + Math.floor(i / 3) * 34} width="14" height="26" rx="2" fill="#2a302e" /><rect x={109 + (i % 3) * 21} y={on ? 105 + Math.floor(i / 3) * 34 : 115 + Math.floor(i / 3) * 34} width="8" height="10" rx="1.5" fill="#c9ced2" /></g>; })}
        <circle cx="164" cy="172" r="3" fill={power ? '#3ac860' : '#5a1a14'} />
        <path d="M98 150 l-20 30" stroke="#2a2a2a" strokeWidth="2.4" />
      </g>
      {/* 정문 승강기(출구) */}
      <g data-o="door">
        <rect x="200" y="64" width="80" height="186" fill="#22282a" stroke="#5a6064" strokeWidth="3" />
        <rect x="204" y="96" width="72" height="150" fill={exit ? '#fff4d0' : gate ? '#3a3a20' : '#0e1012'} />
        {!exit && Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${208 + i * 8} 96 v150`} stroke="#6a7074" strokeWidth="1.6" />)}
        {!exit && Array.from({ length: 6 }, (_, i) => <path key={`d${i}`} d={`M204 ${104 + i * 24} l72 12`} stroke="#4a5054" strokeWidth="1" />)}
        <rect x="214" y="70" width="52" height="20" rx="2" fill="#111" /><Txt x={240} y={84} s={9} c={gate ? '#7dff9a' : '#3a4a3e'}>정문 ↑</Txt>
        <circle cx="288" cy="160" r="4" fill={gate ? '#3ac860' : '#3a1a14'} />
      </g>
      {/* 걸린 랜디 탈(왼쪽 벽) */}
      <g data-o="costume" style={!reduce ? { transformOrigin: '45px 34px', animation: `pkSway ${stage >= 2 ? 1.4 : 3.6}s ease-in-out infinite` } : undefined}>
        <path d="M45 26 v10" stroke="#888" strokeWidth="1.6" /><path d="M36 36 q9 -8 18 0" stroke="#888" strokeWidth="1.6" fill="none" />
        <svg x="18" y="30" width="56" height="112" viewBox="0 0 100 200" overflow="visible"><Randy empty={stage < 3} red={stage >= 3} /></svg>
        {!mGone && <path d="M60 128 l4 -4 l2 6z" fill="#9aa0a2" />}
      </g>
      {/* 발전기 + 톱니 */}
      <g data-o="generator">
        <FloorShadow X={-80} D={0.66} rx={34} />
        <Cube X0={-106} X1={-56} Y0={0} Y1={56} D0={0.64} D1={0.76} c="#5a7a5a" grime
          face={({ w }) => (
            <g>
              <rect x="4" y="4" width={w - 8} height="10" fill="#2a3a2a" /><Txt x={w / 2} y={12} s={7} c="#c8e8b8">발전기</Txt>
              <circle cx="14" cy="32" r="10" fill="#3a4a3a" stroke="#1a2a1a" />
              {power && !reduce ? <g style={{ transformOrigin: '14px 32px', animation: 'pkSpin 1.2s linear infinite' }}><Gear r={7} teeth={9} /></g> : <g transform="translate(14 32)"><Gear r={7} teeth={9} /></g>}
              {[0, 1, 2].map((k) => <circle key={k} cx={28 + k * 7} cy={30 + (k % 2) * 6} r="2.2" fill={fl(run, `p4.peg.${'SML'[k]}`) || power ? '#9aa0a2' : '#1a1a1a'} />)}
              <circle cx={w - 6} cy="20" r="2.4" fill={power ? '#3ac860' : '#5a1a14'} />
            </g>
          )} />
        <style>{'@keyframes pkSpin{to{transform:rotate(360deg)}}'}</style>
      </g>
      {/* 보일러(오른쪽 벽) + 거꾸로 단 명판 */}
      <g data-o="boiler">
        <FloorShadow X={86} D={0.78} rx={26} />
        <Cube X0={70} X1={104} Y0={0} Y1={150} D0={0.74} D1={0.86} c="#8a5a3a" grime
          face={({ w, h }) => (
            <g>
              <rect width={w} height={h} fill="url(#pk-metal)" opacity=".4" />
              {[20, 60, 100].map((y) => <path key={y} d={`M0 ${y} h${w}`} stroke="#4a2a1a" strokeWidth="2" />)}
              <circle cx={w / 2} cy="40" r="9" fill="#e8e2d0" stroke="#4a3a2a" strokeWidth="1.4" /><path d={`M${w / 2} 40 l5 -5`} stroke="#c22a2a" strokeWidth="1.4" />
              <g transform={`rotate(180 ${w / 2} 80)`}><rect x="3" y="68" width={w - 6} height="24" fill="#c9b48a" stroke="#5a4a2a" /><path d={`M6 74 h${w - 12} M6 80 h${w - 12} M6 86 h${w - 12}`} stroke="#5a4a2a" strokeWidth="1" /></g>
              <rect x="6" y={h - 22} width={w - 12} height="14" fill="#1a0e08" /><rect x="8" y={h - 20} width={w - 16} height="10" fill="#ff6a2a" opacity={0.2 + stage * 0.08} />
            </g>
          )} />
      </g>
      {/* 정비 일지(책상) */}
      <g data-o="log">
        <FloorShadow X={-24} D={0.58} rx={24} />
        <Cube X0={-46} X1={-4} Y0={30} Y1={36} D0={0.56} D1={0.64} c="#6a5a4a" tex="pk-wood" />
        {[-44, -10].map((X) => <Cube key={X} X0={X} X1={X + 4} Y0={0} Y1={30} D0={0.57} D1={0.6} c="#3a3430" grime={false} />)}
        {!logGone && (() => { const [x, y] = pr(-26, 36, 0.6); return <g><rect x={x - 12} y={y - 12} width="20" height="14" fill="#7b5a3a" transform={`rotate(-6 ${x} ${y})`} /><rect x={x - 10} y={y - 10} width="16" height="10" fill="#eef0e8" transform={`rotate(-6 ${x} ${y})`} /></g>; })()}
        {(() => { const [x, y] = pr(-10, 36, 0.6); return <g><rect x={x - 4} y={y - 10} width="6" height="10" fill="#c9c2b0" /><path d={`M${x - 1} ${y - 10} q-2 -6 2 -8`} stroke="#ddd" fill="none" /></g>; })()}
      </g>
      {/* 공구함 */}
      <g data-o="toolbox">
        <FloorShadow X={60} D={0.58} rx={28} />
        <Cube X0={40} X1={80} Y0={0} Y1={28} D0={0.54} D1={0.62} c="#c2302a" grime
          face={({ w, h }) => <g>{[0, 1, 2].map((k) => <g key={k}><circle cx={9 + k * 13} cy={h / 2} r="5" fill="#e8e2d0" stroke="#2a2a2a" /><path d={`M${9 + k * 13} ${h / 2} l3 -3`} stroke="#c22a2a" /></g>)}<rect x={w - 6} y="6" width="3" height={h - 12} fill="#888" /></g>} />
        {tbOpen ? (() => { const [x, y] = pr(60, 28, 0.54); return <path d={`M${x - 38} ${y} l-5 -20 h86 l-5 20z`} fill="#8a1a14" />; })() : (() => { const [x, y] = pr(60, 28, 0.56); return <path d={`M${x - 20} ${y - 4} q20 -10 40 0`} stroke="#2a2a2a" strokeWidth="3" fill="none" />; })()}
      </g>
      {/* 쥐구멍 */}
      <g data-o="rats">
        {(() => { const [x, y] = pr(-96, 0, 0.56); return (
          <g>
            <path d={`M${x + 6} ${y - 4} q10 -26 30 -20 q8 4 6 20z`} fill="#0a0806" />
            {[0, 1, 2].map((k) => <g key={k} opacity=".85"><ellipse cx={x + 18 + k * 9} cy={y - 10 + (k % 2) * 2} rx="1.4" ry="1" fill="#ff6a4a" /></g>)}
            {!sGone && <g transform={`translate(${x + 54} ${y - 6})`}><Gear r={5} teeth={7} c="#7a8082" /></g>}
            {[0, 1, 2, 3].map((k) => <path key={k} d={`M${x + 40 + k * 8} ${y - 2} q2 -3 4 0`} stroke="#3a2a20" strokeWidth="1" fill="none" />)}
          </g>
        ); })()}
      </g>
      <rect width="360" height="480" fill="url(#pk-vig)" pointerEvents="none" />
    </Svg>
  );
});

export { EYE_C, BEAM };
