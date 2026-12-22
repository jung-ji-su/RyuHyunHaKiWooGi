// 끝나지 않는 등대 1방·5방 현관(2026-12-22) — 같은 방의 첫째 밤(night 1)·둘째 밤(night 2). 달라지는 물건은 data.js DIFF(기압계·유리병 배·장화·액자·등불).
// 현관 사진(쪽지)도 이 그림을 그대로 줄여서 보여 준다(Hall night=1) — 사진과 방이 어긋날 수 없게.
import { memo } from 'react';
import { CAM, P, atWall, onWall } from './geo';
import { Scene, Tower, Block, OnWall, Can, Shadow, Glow, Txt, StormView, Porthole, Lantern, Traces } from './kit';
import { Flag, Sym, Mark, Helmet } from './art';
import { DIFF, FLAGS, HOIST0, FLAG_IDS, TORN, TRACES, MARKS, MARK0, diffOf, wallMarks } from './data';

const fl = (run, k) => !!run.flags[k];
const PAL = [['#7c8288', '#70767e', '#868b8e', '#666d76', '#777b7c'], ['#6c7a84', '#5f6e7a', '#758490', '#56646f', '#687680']];
const NEEDLE = [-120, -45, 45, 120];   // 기압계 바늘(폭풍·비·흐림·맑음)

// 병 속의 배(가운데 아래 원점, 폭 약 40)
export const Bottle = ({ x = 0, y = 0, s = 1, face = 0 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-16 0 l3 -5 M16 0 l-3 -5" stroke="#5a3a1e" strokeWidth="3" />
    <path d="M-19 -12 q0 -9 10 -9 h14 q7 0 8 5 h6 v8 h-6 q-1 5 -8 5 h-14 q-10 0 -10 -9z" fill="#bfe0e0" fillOpacity=".34" stroke="#d8f0f0" strokeWidth="1" />
    <path d="M-18 -9 q8 -3 16 0 t14 0 q-1 5 -7 6 h-14 q-8 0 -9 -6z" fill="#2a6a8a" />
    <g transform={`translate(-3 0) scale(${face ? -1 : 1} 1)`}><path d="M-9 -10 h16 l4 -3 q-1 7 -5 7 h-12z" fill="#7a3a1e" stroke="#2a1006" strokeWidth=".5" /><path d="M-4 -10 V-19 M2 -10 V-19" stroke="#2a1006" strokeWidth=".8" /><path d="M-4 -19 q5 3 0 7z M2 -19 q6 3 0 7z" fill="#f4eedc" stroke="#8a7a5a" strokeWidth=".4" /><path d="M2 -19 l4 -1 l-4 -1z" fill="#c2332c" /></g>
    <rect x="18" y="-16" width="5" height="8" rx="1" fill="#a87848" stroke="#4a2c10" strokeWidth=".6" />
    <path d="M-14 -18 q8 -2 16 -1" stroke="#fff" strokeOpacity=".8" strokeWidth="1.4" fill="none" strokeLinecap="round" />
  </g>
);
// 고무장화 한 켤레(가운데 아래 원점). dir 0 왼쪽 · 1 앞 · 2 오른쪽
export const Boots = ({ x = 0, y = 0, s = 1, dir = 1 }) => {
  const one = (dx) => dir === 1
    ? <g key={dx} transform={`translate(${dx} 0)`}><path d="M-7 -30 h14 l1 20 q3 9 -1 11 q-7 3 -14 0 q-4 -2 -1 -11z" fill="#e0a824" stroke="#4a3006" strokeWidth="1" /><ellipse cy="-30" rx="7" ry="2.4" fill="#2a1c08" stroke="#4a3006" /><path d="M-8 -1 q8 4 16 0" stroke="#5a3c0a" strokeWidth="2.4" fill="none" /><path d="M-4 -26 v14" stroke="#ffe48a" strokeWidth="2" strokeLinecap="round" /></g>
    : <g key={dx} transform={`translate(${dx} 0) scale(${dir === 0 ? -1 : 1} 1)`}><path d="M-7 -30 h13 l1 17 q13 1 13 11 v3 h-27z" fill="#e0a824" stroke="#4a3006" strokeWidth="1" /><ellipse cx="-.5" cy="-30" rx="6.6" ry="2.2" fill="#2a1c08" stroke="#4a3006" /><path d="M-7 0 h27" stroke="#5a3c0a" strokeWidth="3" /><path d="M-4 -26 v14 M10 -9 q5 1 6 4" stroke="#ffe48a" strokeWidth="2" strokeLinecap="round" fill="none" /></g>;
  return <g transform={`translate(${x} ${y}) scale(${s})`}>{one(-10)}{one(dir === 1 ? 10 : 7)}</g>;
};
// 기압계(가운데 원점, 반지름 r)
export const Baro = ({ r, v }) => (
  <g>
    <path d={`M${-r * 0.6} ${-r * 0.8} L0 ${-r * 1.5} L${r * 0.6} ${-r * 0.8}z`} fill="#5a3218" stroke="#1e0e06" />
    <circle r={r * 1.14} fill="#5a3218" stroke="#1e0e06" /><circle r={r} fill="url(#bk-brass)" stroke="#3a240a" /><circle r={r * 0.82} fill="#f4eedc" stroke="#6a4a1a" strokeWidth={r * 0.04} />
    {Array.from({ length: 13 }, (_, i) => <path key={i} d={`M0 ${-r * 0.78} V${-r * (i % 3 ? 0.7 : 0.64)}`} transform={`rotate(${-135 + i * 22.5})`} stroke="#2a1a10" strokeWidth={r * 0.04} />)}
    <g transform={`translate(${-r * 0.42} ${r * 0.24}) scale(${r / 60})`}><path d="M-12 0 q-6 -12 6 -12 q8 -10 16 0 q10 0 6 12z" fill="#3a4654" /><path d="M0 2 l-5 9 h6 l-4 9" stroke="#d89a1a" strokeWidth="3" fill="none" /></g>
    <g transform={`translate(${-r * 0.36} ${-r * 0.36}) scale(${r / 60})`}><path d="M-12 0 q-6 -12 6 -12 q8 -10 16 0 q10 0 6 12z" fill="#5a7a94" /><path d="M-6 4 v7 M2 4 v7 M10 4 v7" stroke="#3a78b0" strokeWidth="3" /></g>
    <g transform={`translate(${r * 0.36} ${-r * 0.36}) scale(${r / 60})`}><path d="M-12 4 q-6 -12 6 -12 q8 -10 16 0 q10 0 6 12z" fill="#9aa8b0" /></g>
    <Sym id="sun" x={r * 0.42} y={r * 0.26} s={r / 62} c="#e08a1a" />
    <g transform={`rotate(${NEEDLE[v]})`}><path d={`M${-r * 0.06} ${r * 0.2} L0 ${-r * 0.66} L${r * 0.06} ${r * 0.2}z`} fill="#1a1a22" /></g><circle r={r * 0.1} fill="url(#bk-brass)" stroke="#2a1606" strokeWidth={r * 0.03} />
    <path d={`M${-r * 0.5} ${-r * 0.46} q${r * 0.3} ${-r * 0.3} ${r * 0.62} ${-r * 0.2}`} stroke="#fff" strokeOpacity=".7" strokeWidth={r * 0.07} fill="none" strokeLinecap="round" />
  </g>
);
// 할아버지 초상 액자(왼쪽 위 원점, w×h)
export const Portrait = ({ w = 40, h = 50 }) => (
  <svg width={w} height={h} viewBox="0 0 40 50" preserveAspectRatio="none" overflow="visible">
    <rect width="40" height="50" fill="url(#bk-brass)" stroke="#2a1606" /><rect x="4" y="4" width="32" height="42" fill="#3a4a4e" stroke="#2a1606" strokeWidth=".7" />
    <path d="M4 40 q8 -8 16 -8 q8 0 16 8 v6 h-32z" fill="#1e2c44" /><path d="M16 33 l4 5 l4 -5" stroke="#e8dcc0" fill="none" />
    <ellipse cx="20" cy="23" rx="8.6" ry="9.6" fill="#d8b28a" /><circle cx="11.6" cy="17" r="3" fill="#c89a70" /><circle cx="28.4" cy="17" r="3" fill="#c89a70" />
    <path d="M11 25 q1 12 9 13 q8 -1 9 -13 q-4 4 -9 4 q-5 0 -9 -4z" fill="#f0ece0" /><path d="M17 27.5 q3 2 6 0" stroke="#7a4a3a" fill="none" /><circle cx="16.6" cy="21" r="1" fill="#1a1a1a" /><circle cx="23.4" cy="21" r="1" fill="#1a1a1a" /><ellipse cx="20" cy="24" rx="1.6" ry="1.1" fill="#a8604a" />
    <path d="M10 15 q10 -11 20 0 l1 2.6 h-22z" fill="#1a2438" /><path d="M8 17 q12 4 24 0 l1 2 q-13 4 -26 0z" fill="#0e1624" /><Sym id="anchor" x={20} y={11.5} s={0.2} c="#e8c060" />
  </svg>
);
// 신호기 표(왼쪽 위 원점, 72×100): 여덟 칸 중 둘은 찢겨 나감
export const FlagChart = ({ w = 72 }) => (
  <svg width={w} height={w * 1.36} viewBox="0 0 72 98" overflow="visible">
    <path d="M0 0 H72 V98 H0z" fill="#ece0c4" stroke="#7a6a48" /><rect width="72" height="98" fill="url(#bk-grime)" />
    <rect x="2.5" y="2.5" width="67" height="93" fill="none" stroke="#1f3a5a" strokeWidth=".8" /><Txt x={36} y={11} s={7} c="#1f3a5a" w={900}>신 호 기</Txt>
    {Object.keys(FLAGS).map((id, i) => {
      const x = 7 + (i % 2) * 31, y = 15 + Math.floor(i / 2) * 20;
      if (TORN.includes(id)) return <g key={id}><path d={`M${x - 1} ${y - 1} l7 1.6 l6 -2 l8 2.4 l6 -1.6 l1.6 7 l-2 5 l1.6 6 l-8 -1.6 l-7 1.6 l-6 -2 l-7 1.6 l1.6 -6 l-2 -6z`} fill="#4e545a" /><path d={`M${x - 1} ${y - 1} l7 1.6 l6 -2 l8 2.4 l6 -1.6`} stroke="#fff8e4" strokeWidth=".9" fill="none" /></g>;
      return <g key={id}><Flag id={id} x={x + 1} y={y} w={18} cloth={false} /><Txt x={x + 10} y={y + 18} s={5} c="#2a2018" w={800}>{FLAGS[id]}</Txt></g>;
    })}
    <circle cx="4" cy="4" r="1.6" fill="#8a2a1a" /><circle cx="68" cy="4" r="1.6" fill="#8a2a1a" />
  </svg>
);
// 위층 쇠문(판 안쪽 좌표 w×h)
const GateFace = ({ w, h, open }) => (
  <g>
    <rect width={w} height={h} fill="#2c353c" /><rect width={w} height={h} fill="url(#bk-iron)" />
    {[0.04, 0.36, 0.68].map((v) => <g key={v}><rect x={w * 0.08} y={h * v + 2} width={w * 0.84} height={h * 0.28} fill="#3a464e" stroke="#12181c" /><path d={`M${w * 0.08} ${h * v + 2} h${w * 0.84}`} stroke="#8a98a2" strokeOpacity=".6" /></g>)}
    {[0.02, 0.34, 0.66, 0.97].map((v) => [0.05, 0.28, 0.5, 0.72, 0.95].map((u) => <circle key={`${v}${u}`} cx={w * u} cy={h * v} r="1.5" fill="#76848e" stroke="#12181c" strokeWidth=".4" />))}
    <g transform={`translate(${w / 2} ${h * 0.5})`}><circle r="10" fill="none" stroke="#8a5e1e" strokeWidth="3" /><path d="M-13 0 h26 M0 -13 v26 M-9 -9 l18 18 M9 -9 l-18 18" stroke="#8a5e1e" strokeWidth="2.2" /><circle r="3.5" fill="url(#bk-brass)" /></g>
    {open && <rect width={w * 0.3} height={h} fill="#ffe0a0" opacity=".35" />}
  </g>
);

export const Hall = memo(function Hall({ run, night = 1, reduce, plain, stage = 0 }) {
  const n2 = night === 2, d = (k) => (plain ? DIFF[k].a : diffOf(run, k, night)), done = run && (n2 ? fl(run, 'b5.exit') : fl(run, 'b1.exit'));
  const mark = run?.flags['b1.mark'] ?? MARK0, o = (id) => (plain ? {} : { 'data-o': id });
  const desk = { x: 92, z: 24, yaw: -52, w: 82, h: 62, d: 44 }, top = (a, b) => { const r = (-52 * Math.PI) / 180, u = (a - 0.5) * 82, v = (b - 0.5) * 44; return P(CAM, 92 + u * Math.cos(r) - v * Math.sin(r), 62, 24 + u * Math.sin(r) + v * Math.cos(r)); };
  const lan = top([0.12, 0.45, 0.82][d('lantern')], 0.62), bk = top(0.62, 0.3), sh = atWall(39, 26);
  const flags = done && !n2 ? null : HOIST0;
  return (
    <g>
      <Tower pal={PAL[n2 ? 1 : 0]} seed={n2 ? 7 : 2} fpal={n2 ? ['#4a3e38', '#54463e', '#40352f'] : undefined} beam="#4a3420" />
      {/* 바깥문: 쇠 빗장 + 둥근 창 너머 파도 */}
      <g {...o('seadoor')}>
        <OnWall th={-62} y={0} w={78} h={168} d={8} c="#1e2226" tex="iron">{() => null}</OnWall>
        <OnWall th={-62} y={2} w={66} h={158} d={14} c="#5e4028" tex="woodv">{({ w, h }) => (
          <g>{[1, 2, 3, 4].map((i) => <path key={i} d={`M${w * i / 5} 0 V${h}`} stroke="#000" strokeOpacity=".5" />)}
            {[0.1, 0.52, 0.86].map((v) => <g key={v}><rect x="0" y={h * v} width={w} height="9" fill="#3a4148" stroke="#14181c" /><circle cx="6" cy={h * v + 4.5} r="1.8" fill="#98a4ae" /><circle cx={w - 6} cy={h * v + 4.5} r="1.8" fill="#98a4ae" /></g>)}
            <Porthole cx={w / 2} cy={h * 0.31} r={17}><StormView id={`b1sea${night}${plain ? 'p' : ''}`} r={17} reduce={reduce || plain} /></Porthole>
            <rect x="-4" y={h * 0.62} width={w + 8} height="11" fill="#7a5a36" stroke="#1e1206" /><path d={`M-4 ${h * 0.62 + 2} h${w + 8}`} stroke="#c8a06a" strokeOpacity=".6" />
          </g>)}</OnWall>
        <Glow x={P(CAM, ...[onWall(-62)[0], 110, onWall(-62)[1]])[0]} y={130} r={60} id="bk-cool" o={0.5} reduce />
      </g>
      {/* 우비: 안쪽 가슴에 천 조각 */}
      <g {...o('coat')}>
        <OnWall th={-38} y={166} w={30} h={7} d={5} c="#5a3a20">{() => null}</OnWall>
        {(() => { const [x, z] = onWall(-38, 142), [sx, sy, k] = P(CAM, x, 166, z); return (
          <g transform={`translate(${sx} ${sy}) scale(${k})`}>
            <path d="M0 -3 q5 0 5 5" stroke="#aab4bc" strokeWidth="2.4" fill="none" />
            <path d="M-4 0 q4 -5 9 0 l13 9 l6 56 l-9 4 l-3 -26 l2 62 q-15 6 -29 0 l2 -62 l-3 26 l-9 -4 l6 -56z" fill="#e6b52e" stroke="#4a3404" strokeWidth="1.1" strokeLinejoin="round" />
            <path d="M-6 0 q6 9 13 0 l-1 8 q-6 5 -11 0z" fill="#b8861a" stroke="#4a3404" strokeWidth=".7" /><path d="M.5 9 v96" stroke="#7a5a0a" strokeWidth="1.2" />{[18, 34, 50, 66].map((y) => <circle key={y} cx="3.4" cy={y} r="1.6" fill="#7a5a0a" />)}
            <path d="M-9 56 h8 v13 h-8z M5 56 h8 v13 h-8z" fill="#d0a020" stroke="#7a5a0a" strokeWidth=".7" /><path d="M-7 14 q-3 40 -4 88 M9 14 q2 30 4 88" stroke="#ffe890" strokeOpacity=".5" strokeWidth="1.5" fill="none" />
            {!n2 && !plain && !fl(run, 'b1.card') && <g transform="rotate(-8 9 56)"><rect x="4.6" y="49" width="9" height="8" fill="#f2e8d0" stroke="#7a6a48" strokeWidth=".5" /><rect x="5.5" y="50" width="7" height="5" fill="#24486a" /></g>}
          </g>); })()}
      </g>
      <g {...o('baro')}><OnWall th={-19} y={142} w={34} h={42} d={3} clear>{({ w, h }) => <g transform={`translate(${w / 2} ${h * 0.56})`}><Baro r={13} v={d('baro')} /></g>}</OnWall></g>
      {/* 회칠한 자리: 작대기 표시(밤을 센 것) */}
      <g {...o('wall')}><OnWall th={-19} y={66} w={42} h={52} d={1.5} c="#3c4146" tex="none" line="#23272b">{({ w }) => (
        <g stroke="#f0ead8" strokeWidth="1.3" strokeLinecap="round" fill="none">
          {[0, 1, 2].map((r) => <g key={r} transform={`translate(6 ${8 + r * 12})`}>{[0, 1].map((c) => <g key={c}>{[0, 1, 2, 3].map((i) => <path key={i} d={`M${c * 17 + i * 3.2} 0 l.6 7`} />)}<path d={`M${c * 17 - 1.5} 6 l12.5 -5`} /></g>)}</g>)}
          {!plain && !n2 && fl(run, 'b1.mark') && <Mark id={mark} x={w / 2} y={44} s={0.42} />}
          {!plain && n2 && wallMarks(run).map((id, i, a) => <Mark key={id} id={id} x={a.length === 1 ? w / 2 : 6.5 + i * 5.8} y={a.length === 1 ? 44 : i % 2 ? 47 : 41} s={a.length === 1 ? 0.42 : 0.2} />)}
        </g>)}</OnWall></g>
      {/* 위층 문 + 오른쪽 게양대(깃발 넷: 위 저녁 해 · 아래 자정 달) */}
      <g {...o('door')}>
        <OnWall th={2} y={0} w={86} h={156} d={7} c="#4e545a" tex="stone">{() => null}</OnWall>
        <OnWall th={2} y={2} w={70} h={146} d={12} c="#2c353c" tex="iron">{(p) => <GateFace {...p} open={done} />}</OnWall>
        <OnWall th={2} y={160} w={56} h={15} d={4} c="#6a4a2c">{({ w }) => <Txt x={w / 2} y={10.5} s={8.5} c="#f0dca8" w={900}>등롱실 ▲</Txt>}</OnWall>
        <OnWall th={21.5} y={28} w={5} h={150} d={5} c="#8a6234">{() => null}</OnWall>
        <OnWall th={23} y={26} w={34} h={156} d={3} clear>{() => (
          <g><path d="M8 12 V146" stroke="#e8dcc0" strokeWidth="1.2" /><Sym id="sun" x={17} y={8} s={0.5} c="#f08a3a" /><Sym id="moon" x={17} y={149} s={0.42} c="#cfe0f4" />
            {n2 && !plain ? <g><rect x="4" y="48" width="28" height="42" fill="#24282c" stroke="#7a5a30" strokeWidth="2.4" /><Mark id={done ? mark : MARKS[2]} x={18} y={69} s={0.62} o={done ? 1 : 0.2} /></g>
              : (flags ? flags.map((f) => FLAG_IDS[f]) : ['wind', 'fog', 'ship', 'light']).map((id, i) => <Flag key={i} id={id} x={8} y={19 + i * 30} w={27} />)}
          </g>)}</OnWall>
        {done && <Glow x={176} y={230} r={70} reduce={reduce} />}
      </g>
      <g {...o('poster')}><OnWall th={39} y={88} w={52} h={72} d={2} c="#ece0c4" tex="none">{({ w }) => <FlagChart w={w} />}</OnWall></g>
      {/* 선반(유리병 배) + 할아버지 초상 */}
      <g {...o('frame')}><OnWall th={62} y={136} w={44} h={54} d={3} clear>{() => <g transform={`rotate(${[-11, 0, 11][d('frame')]} 22 4)`}><path d="M22 -6 L6 5 M22 -6 L38 5" stroke="#c8b48a" strokeWidth=".9" /><Portrait w={40} h={50} /></g>}</OnWall></g>
      <g {...o('bottle')}>
        <Block {...sh} y={176} w={56} h={5} c="#6a4526" ct="#8a5e36" />
        {(() => { const [x, y, k] = P(CAM, sh.x - 3, 181, sh.z - 3); return <Bottle x={x} y={y} s={k * 1.2} face={d('bottle')} />; })()}
      </g>
      {/* 장화 + 젖은 자국 */}
      <Shadow x={-72} z={40} rx={24} rz={12} />
      <g {...o('boots')}>{(() => { const [x, y, k] = P(CAM, -72, 0, 38); return <Boots x={x} y={y} s={k * 0.98} dir={d('boots')} />; })()}</g>
      {/* 밧줄 사리·나무 상자(왼쪽 앞) */}
      <Shadow x={-112} z={-42} rx={36} rz={24} />
      <Block x={-122} z={-40} yaw={24} w={52} h={34} d={38} c="#6a4a2c" ct="#7e5a36" faces={{ front: ({ w, h }) => <g><path d={`M0 ${h / 2} H${w} M6 0 V${h} M${w - 6} 0 V${h}`} stroke="#000" strokeOpacity=".5" /><Sym id="anchor" x={w / 2} y={h / 2} s={0.8} c="#2a1808" o={0.7} /></g> }} />
      {(() => { const [x, y, k] = P(CAM, -120, 35, -42); return <g transform={`translate(${x} ${y}) scale(${k})`}>{[0, 1, 2, 3].map((i) => <ellipse key={i} cy={-i * 3.6} rx={17 - i} ry={6.5} fill="none" stroke={i % 2 ? '#c8a468' : '#a88448'} strokeWidth="4" />)}<ellipse cy="-11" rx="9" ry="3" fill="#2a1c0c" /></g>; })()}
      {/* 책상: 일지 + 등불(불 깃발 딱지) */}
      <Shadow x={92} z={20} rx={52} rz={40} />
      <g {...o('desk')}>
        <Block {...desk} c="#7a4e2a" ct="#94643a" faces={{
          front: ({ w, h }) => <g>{[0, 1].map((i) => <g key={i}><rect x={5 + i * (w / 2 - 1)} y="8" width={w / 2 - 9} height={h * 0.32} fill="#8a5a32" stroke="#2a1608" /><circle cx={5 + i * (w / 2 - 1) + w / 4 - 4.5} cy={8 + h * 0.16} r="2.4" fill="url(#bk-brass)" stroke="#2a1606" strokeWidth=".5" /></g>)}<path d={`M8 ${h * 0.5} h${w - 16} v${h * 0.5} h-${w - 16}z`} fill="#1e1008" /></g>,
          left: ({ w, h }) => <rect x="5" y="6" width={w - 10} height={h - 12} fill="none" stroke="#2a1608" strokeOpacity=".6" />,
        }} />
        <g transform={`translate(${bk[0]} ${bk[1]})`}><path d="M-22 -2 l18 -7 l24 6 l-18 8z" fill="#ece2c8" stroke="#5a4a2a" /><path d="M-22 -2 l24 7 l18 -8 v3 l-18 8 l-24 -7z" fill={n2 ? '#24405a' : '#5a2e1a'} /><path d="M-13 -3 l12 -4 M-9 -1 l12 -4 M4 1 l10 -4" stroke="#5a4a34" strokeWidth=".9" /><path d="M-1 -8 l3 12" stroke="#a89a78" /></g>
        {!n2 && !plain && !fl(run, 'b1.photo') && <g transform={`translate(${top(0.16, 0.3)[0]} ${top(0.16, 0.3)[1]})`}><path d="M-9 0 l9 -4 l9 3 l-9 5z" fill="#f6f0e0" stroke="#6a5a3a" strokeWidth=".6" /><path d="M-6 0 l6 -2.6 l5 1.7 l-6 3z" fill="#4a3a2a" /></g>}
      </g>
      <g {...o('lantern')}><Lantern x={lan[0]} y={lan[1] + 3} s={1.15} lit={d('lantern') !== 9} reduce={reduce || plain} flag={<Flag id="light" w={18} x={3} y={-3} />} /></g>
      <Glow x={lan[0]} y={lan[1] - 16} r={96} reduce={reduce || plain} />
      {/* 천장 등 */}
      {(() => { const [x, y, k] = P(CAM, 0, CAM.H, -20), [, y2] = P(CAM, 0, 226, -20); return <g><path d={`M${x} ${y} V${y2}`} stroke="#2a2018" strokeWidth={k * 2} /><Lantern x={x} y={y2 + 42} s={1.25} reduce={reduce || plain} /><Glow x={x} y={y2 + 22} r={150} o={0.9} reduce={reduce || plain} dur={7} /></g>; })()}
      {n2 && !plain && [[-20, 40], [-8, 10], [10, -20], [2, -52]].map(([x, z], i) => { const [a, b, k] = P(CAM, x, 0, z); return <ellipse key={i} cx={a} cy={b} rx={8 * k} ry={3 * k} fill="#0c1a22" opacity=".5" transform={`rotate(${i % 2 ? 12 : -10} ${a} ${b})`} />; })}
      {stage >= 2 && !plain && <g transform="translate(10 104) scale(.42)" opacity={stage > 2 ? 0.95 : 0.6}><Helmet red={stage > 2} reduce={reduce} id="b1h" /></g>}
      {!plain && <Traces list={TRACES[n2 ? 'b5' : 'b1']} n={run.flags[n2 ? 'loop_b5' : 'loop_b1']} at={[[92, 116, 13, -5], [258, 106, 13, 4], [306, 236, 12, 7]]} />}
    </g>
  );
});
export const Room1 = memo(function Room1(p) { return <Scene><Hall {...p} night={1} /></Scene>; });
export const Room5 = memo(function Room5(p) { return <Scene><Hall {...p} night={2} /></Scene>; });
