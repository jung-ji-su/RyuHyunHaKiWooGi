// 끝나지 않는 등대 7방 등롱실 확대 화면(2026-12-22) — 하늘(창 여덟)·해도·렌즈. 불빛 신호는 셔터를 짧게/길게 눌러 보낸다.
import { useEffect, useRef, useState } from 'react';
import { useRattle, useSeen, useBusy, won } from '../train/zhooks';
import { buzz } from '../fx';
import { Z, Hot, Col, Shake, Btn, Item, Back, Vig, Box3, Arrow, Txt } from './zbits';
import { Lantern } from './kit';
import { Sym, Diver } from './art';
import { Lens } from './scene7';
import { PANES, NORTH, STARS, CHART, CHART_NAME } from './data';

// 창마다 보이는 별: 별자리 셋은 서로 다른 창에, 나머지는 흩어진 별
const SEEN = { [NORTH]: STARS.hook.p, 1: STARS.boat.p, 3: STARS.whale.p };
const STRAY = [[[0, 1], [2, 2], [4, 0], [3, 4]], [], [[1, 0], [1, 3], [4, 2], [3, 3]], [], [[0, 0], [2, 1], [4, 4]], [], [[0, 4], [3, 1], [4, 3], [1, 1]], [[2, 0], [0, 2], [4, 1], [2, 4]]];

function Sky({ api }) {
  const [i, setI] = useState(0);
  useSeen(api, 'b7.seenNorth', i === NORTH);
  const go = (d) => { buzz('tap', 'tick'); setI((i + d + 8) % 8); }, st = SEEN[i] ?? STRAY[i];
  return (
    <Col><Z>
      <rect width="300" height="380" fill="#0a1630" /><rect width="300" height="300" fill="url(#bk-night)" opacity=".5" />
      {Array.from({ length: 26 }, (_, k) => <circle key={k} cx={(k * 71 + i * 37) % 290} cy={70 + (k * 47 + i * 29) % 200} r=".9" fill="#cfe0ff" opacity=".5" />)}
      {st.map(([c, r], k) => <g key={k} transform={`translate(${62 + c * 44} ${88 + r * 40})`}><circle r="13" fill="#bcd8ff" opacity=".16" /><path d="M0 -9 L2.2 -2.2 L9 0 L2.2 2.2 L0 9 L-2.2 2.2 L-9 0 L-2.2 -2.2z" fill="#f4faff" /></g>)}
      <g fill="#101c30">{[[20, 62, 90], [270, 56, 90], [(i * 60) % 300, 292, 120], [260, 300, 90]].map(([x, y, r], k) => <ellipse key={k} cx={x} cy={y} rx={r} ry={r * 0.18} opacity=".85" />)}</g>
      <path d={`M-10 320 ${'q15 -12 30 0 t30 0 '.repeat(6)} V390 H-10z`} fill="#17405a" /><path d={`M-26 342 ${'q18 -12 36 0 t36 0 '.repeat(5)} V390 H-26z`} fill="#0d2a40" />
      <g stroke="#cfe0ee" strokeOpacity=".25" style={api.reduce ? undefined : { animation: 'bkRain .5s linear infinite' }}>{Array.from({ length: 24 }, (_, k) => <path key={k} d={`M${(k * 53) % 300} ${(k * 67) % 360} l-4 18`} />)}</g>
      <path d="M0 0 H300 V44 H0z M0 364 H300 V380 H0z M0 0 h22 v380 h-22z M278 0 h22 v380 h-22z" fill="#2a363c" stroke="#0e1418" /><path d="M20 44 V364 M280 44 V364 M20 44 H280 M20 364 H280" stroke="#a87830" strokeWidth="4" />{[70, 140, 210, 280, 340].map((y) => [10, 290].map((x) => <circle key={x + y} cx={x} cy={y} r="4" fill="#8a9aa4" stroke="#0e1418" />))}
      <circle cx="150" cy="34" r="30" fill="#14202a" stroke="url(#bk-brass)" strokeWidth="5" /><Sym id={PANES[i]} x={150} y={34} s={1.5} c="#f0d890" k="#14202a" />
      <Arrow x={42} y={200} dir={-1} onClick={() => go(-1)} label="왼쪽 창" r={20} /><Arrow x={258} y={200} dir={1} onClick={() => go(1)} label="오른쪽 창" r={20} />
    </Z></Col>
  );
}

const cx = (c) => 26 + c * 33, cy = (r) => 26 + r * 33;
const LAND = {
  light: <g><path d="M-6 11 l2 -18 h8 l2 18z" fill="#f4eedc" stroke="#2a2018" /><path d="M-5 -1 h10 l.6 5 h-11z" fill="#c2332c" /><path d="M-4 -12 h8 v5 h-8z" fill="#ffe08a" stroke="#2a2018" /></g>,
  whale: <g><path d="M-13 9 q2 -17 13 -17 q12 2 14 17z" fill="#8a7a5a" stroke="#3a3018" /><Sym id="whale" y={3} s={0.62} c="#2a2010" /></g>,
  twin: <g fill="#b8a468" stroke="#3a3018"><path d="M-14 8 q1 -14 7 -14 q7 2 7 14z" /><path d="M1 8 q1 -18 7 -18 q6 2 7 18z" /></g>,
  wreck: <g><path d="M-13 2 L9 9 L13 -1 L-7 -6z" fill="#6a4a2a" stroke="#2a1a0c" /><path d="M-1 -2 L6 -14 M3 -8 l7 3" stroke="#2a1a0c" strokeWidth="2" /></g>,
  gull: <g><path d="M-14 9 q4 -13 14 -13 q11 1 14 13z" fill="#b8a468" stroke="#3a3018" /><Sym id="gull" y={-5} s={0.55} c="#2a2010" /></g>,
  fork: <g fill="#5a5a52" stroke="#1a1a16"><path d="M-12 10 l3 -16 l5 12 l4 -18 l5 17 l5 -11 l3 16z" /></g>,
};
function Chart({ api }) {
  const ship = api.val('b7.ship') ? String(api.val('b7.ship')).split(',').map(Number) : null, L = CHART.light;
  return (
    <Col><Z vb="0 0 300 370">
      <rect width="300" height="370" fill="#7a4e2a" /><rect width="300" height="370" fill="url(#zk-wood)" /><rect x="7" y="9" width="290" height="354" fill="#000" opacity=".4" /><rect x="3" y="3" width="290" height="354" fill="#dfe8dc" stroke="#4a6a72" strokeWidth="1.5" /><rect x="8" y="8" width="264" height="264" fill="#c4dcdc" stroke="#3a5a62" strokeWidth="2" />
      {[1, 2, 3, 4, 5, 6, 7].map((i) => <path key={i} d={`M${8 + i * 33} 8 V272 M8 ${8 + i * 33} H272`} stroke="#6a9aa8" />)}<path d="M8 150 q60 -50 120 -20 t144 -50 M8 210 q70 -20 130 10 t134 -30" stroke="#7aa8b4" strokeWidth="1.5" fill="none" strokeDasharray="4 3" />
      {ship && (ship[0] !== L[0] || ship[1] !== L[1]) && <path d={`M${cx(L[0])} ${cy(L[1])} L${cx(ship[0])} ${cy(ship[1])}`} stroke="#c2332c" strokeWidth="3" strokeDasharray="6 5" />}
      {Object.keys(CHART).map((k) => <g key={k} transform={`translate(${cx(CHART[k][0])} ${cy(CHART[k][1])})`}>{LAND[k]}<Txt y={k === 'twin' ? 21 : 22} s={9.5} c="#1a2a34" w={900} stroke="#e8f0ea" strokeWidth="2.5" paintOrder="stroke">{CHART_NAME[k]}</Txt></g>)}
      {Array.from({ length: 64 }, (_, i) => { const c = i % 8, r = Math.floor(i / 8); return <Hot key={i} onClick={() => { buzz('tap', 'knock1'); api.set('b7.ship', `${c},${r}`); }} label={`해도 ${c + 1}-${r + 1}`}><rect x={9.5 + c * 33} y={9.5 + r * 33} width="33" height="33" fill="#000" fillOpacity="0" /></Hot>; })}
      {ship && <g transform={`translate(${cx(ship[0])} ${cy(ship[1])})`} pointerEvents="none"><ellipse cy="11" rx="13" ry="4" fill="#000" opacity=".3" /><path d="M-13 3 h26 l-5 8 h-16z" fill="#c2332c" stroke="#2a0806" /><path d="M0 2 V-14 l11 14z M-2 1 V-10 l-8 11z" fill="#fff" stroke="#2a2018" /></g>}
      <g transform="translate(238 314)"><circle r="40" fill="#f0e8cc" stroke="#8a6a2a" strokeWidth="2" /><path d="M0 -25 L6 0 H-6z" fill="#c2332c" /><path d="M0 25 L6 0 H-6z" fill="#2a3a44" /><path d="M-22 0 L0 -5 L22 0 L0 5z" fill="#8a7a5a" /><circle r="3" fill="url(#bk-brass)" /></g>{[['북', 238, 288], ['동', 269, 318], ['남', 238, 350], ['서', 207, 318]].map(([t, x, y]) => <Txt key={t} x={x} y={y} s={12} c="#1a1a16" w={900} stroke="#f0e8cc" strokeWidth="3" paintOrder="stroke">{t}</Txt>)}
      <Item id="b7_page" x={70} y={314} s={84} api={api} read r={-8} /><Vig />
    </Z></Col>
  );
}

function LensZ({ api }) {
  const lamp = api.flag('b7.lamp'), out = api.flag('b7.exit'), [i, setI] = useState(() => Number(api.val('b7.az') ?? 0)), [sig, setSig] = useState(''), [on, setOn] = useState(false), [n, bad] = useRattle(), busy = useBusy(), t0 = useRef(0), sg = useRef('');
  const turn = (d) => { if (out) return; buzz('tap', 'tick'); const k = (i + d + 8) % 8; setI(k); api.set('b7.az', k); sg.current = ''; setSig(''); };
  const put = () => { if (lamp) return; if (api.sel === 'b7_lamp') { buzz('good'); api.take('b7_lamp'); api.set('b7.lamp'); } else bad(); };
  const down = (e) => { if (out || t0.current || sg.current.length >= 5) return; if (!lamp) { bad(); return; } e.currentTarget.setPointerCapture?.(e.pointerId); t0.current = performance.now(); setOn(true); buzz('tap', 'tick'); };
  const up = () => {
    if (!t0.current) return;
    const s = sg.current + (performance.now() - t0.current < 350 ? 'S' : 'L'); t0.current = 0; setOn(false); sg.current = s; setSig(s);
    if (s.length === 5) busy(700, () => { if (api.check('b7.light', `${i},${s}`)) { won(api); api.set('b7.exit'); } else { bad(); sg.current = ''; setSig(''); } });
  };
  useEffect(() => { const f = () => { if (document.hidden) { t0.current = 0; setOn(false); } }; document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f); }, []);
  const lit = on || out;
  return (
    <Col><Shake n={n}><Z vb="0 0 300 420" h="68vh">
      <Back k="top" fy={400} />{lit && <circle cx="150" cy="130" r="230" fill="url(#bk-warm)" />}
      <Hot onClick={put} label="렌즈"><g transform="translate(150 224) scale(1.24)"><Lens lit={lit} lamp={lamp && !lit} reduce={api.reduce} /></g></Hot>
      {lit && <path d="M130 100 L-20 40 V220 L130 154z M170 100 L320 40 V220 L170 154z" fill="#ffe9a0" opacity=".4" pointerEvents="none" />}
      {/* 방위 고리: 가운데 눈금에 온 문양 쪽을 비춘다 */}
      <rect x="6" y="238" width="288" height="78" rx="8" fill="#3e4c54" stroke="#0e1418" strokeWidth="2" /><rect x="6" y="238" width="288" height="78" rx="8" fill="url(#bk-iron)" /><rect x="52" y="246" width="196" height="62" rx="4" fill="#14202a" stroke="#c8923a" strokeWidth="2.5" />
      {[-1, 0, 1].map((d) => <g key={d} opacity={d ? 0.45 : 1}><circle cx={150 + d * 66} cy="277" r={d ? 20 : 27} fill="#0a141a" stroke="#c8923a" strokeWidth={d ? 1.5 : 3} /><Sym id={PANES[(i + d + 8) % 8]} x={150 + d * 66} y={277} s={d ? 0.95 : 1.35} c="#f0d890" k="#0a141a" /></g>)}<path d="M143 236 h14 l-7 12z" fill="#c2332c" stroke="#2a0806" />
      <Arrow x={29} y={277} dir={-1} onClick={() => turn(-1)} label="왼쪽으로 돌리기" /><Arrow x={271} y={277} dir={1} onClick={() => turn(1)} label="오른쪽으로 돌리기" />
      {/* 셔터 */}
      <rect x="20" y="332" width="122" height="74" rx="7" fill="#10181c" stroke="#5a6a72" strokeWidth="2" />{[0, 1, 2, 3, 4].map((k) => { const s = sig[k]; return <g key={k}><rect x="32" y={341 + k * 12.5} width="98" height="7" rx="3.5" fill="#1e2a30" />{s && <rect x="32" y={341 + k * 12.5} width={s === 'S' ? 24 : 92} height="7" rx="3.5" fill="#ffe08a" />}</g>; })}
      <g role="button" aria-label="셔터" onPointerDown={down} onPointerUp={up} onPointerCancel={up} onContextMenu={(e) => e.preventDefault()} style={{ cursor: 'pointer', touchAction: 'none', WebkitTouchCallout: 'none', WebkitUserSelect: 'none', userSelect: 'none', WebkitTapHighlightColor: 'transparent' }}>
        <rect x="156" y="322" width="132" height="94" fill="#000" fillOpacity="0" /><rect x="162" y="334" width="120" height="74" rx="10" fill="#000" opacity=".5" /><rect x="160" y="328" width="120" height="76" rx="10" fill="#5a6a72" stroke="#0e1418" strokeWidth="2" /><rect x="170" y={on ? 344 : 336} width="100" height="54" rx="8" fill="url(#bk-brass)" stroke="#2a1606" strokeWidth="2" /><Txt x={220} y={on ? 378 : 370} s={21} c="#2a1606" w={900}>셔터</Txt></g>
      <Vig />
    </Z></Shake></Col>
  );
}

function DiverZ({ api }) {
  const gave = api.has('b7_lamp') || api.flag('b7.lamp'), [n, setN] = useState(0);
  return (
    <Col><Z><Back k="top" fy={430} /><Hot onClick={() => { buzz('tap', 'bubble'); setN(n + 1); }} label="잠수부"><g key={n} style={n && !api.reduce ? { transformOrigin: '130px 380px', animation: 'z7n .7s ease-out' } : undefined}><svg x="-26" y="2" width="300" height="420" viewBox="0 0 100 140" overflow="hidden"><Diver id="z7dv" reduce={api.reduce} lamp={false} face={<g><rect x="34" y="28" width="32" height="32" fill="#1a4650" /><image href={api.ham(gave ? 'wave' : null, 0)} x="33" y="30" width="34" height="34" style={{ imageRendering: 'pixelated' }} /></g>} /></svg></g></Hot><style>{'@keyframes z7n{40%{transform:translateY(8px) rotate(2deg)}}'}</style>
      {!gave && <g><circle cx="236" cy="300" r="110" fill="url(#bk-warm)" /><g pointerEvents="none"><Lantern x={236} y={350} s={3.3} reduce={api.reduce} /></g><g opacity="0"><Item id="b7_lamp" x={236} y={300} s={110} api={api} shadow={false} /></g></g>}<Vig /></Z></Col>
  );
}

function Horn({ api }) {
  const [n, setN] = useState(0), busy = useBusy();
  return (
    <Col><Z vb="0 0 300 320"><Back k="top" fy={250} /><Box3 x={36} y={196} w={170} h={110} d={24} c="#2e5a56" tex="rust" />
      <Hot onClick={() => { if (busy(900)) { buzz('tap', 'foghorn'); setN(n + 1); } }} label="안개 나팔"><g key={n} style={n && !api.reduce ? { transformOrigin: '120px 180px', animation: 'z7h .8s ease-out' } : undefined}><path d="M50 190 q0 -70 58 -70 h46 l92 -62 q34 76 0 158 l-92 -40 h-30 v18 h-74z" fill="#c2332c" stroke="#3a0c08" strokeWidth="3" /><path d="M66 172 q4 -36 44 -36 h46 l80 -52" stroke="#ff9a8a" strokeWidth="8" fill="none" strokeLinecap="round" opacity=".7" /><ellipse cx="248" cy="137" rx="24" ry="80" fill="#2a0806" stroke="#e8a090" strokeWidth="6" /><ellipse cx="243" cy="137" rx="11" ry="46" fill="#0e0202" /></g></Hot><style>{'@keyframes z7h{0%,80%{transform:translate(1px,1px)}20%,60%{transform:translate(-2px,-1px)}40%{transform:translate(2px,0)}}'}</style><Vig /></Z></Col>
  );
}

function Stairs({ api }) {
  return (
    <Col><Z vb="0 0 300 320"><Back k="top" fy={40} /><path d="M20 40 H280 L300 310 H0z" fill="#050608" stroke="#c8923a" strokeWidth="6" />{[0, 1, 2, 3, 4, 5].map((i) => { const y = 268 - i * 38, m = 10 + i * 13; return <g key={i}><path d={`M${m} ${y} H${300 - m} l5 32 H${m - 5}z`} fill={['#8a6a44', '#76593a', '#5e472e', '#463522', '#2e2316', '#18120c'][i]} stroke="#0a0806" strokeWidth="2" /><path d={`M${m} ${y} H${300 - m}`} stroke="#fff" strokeOpacity={0.25 - i * 0.04} strokeWidth="3" /></g>; })}
      <ellipse cx="150" cy="72" rx="90" ry="34" fill="url(#bk-sea)" opacity=".7" /><path d="M14 310 L24 150 M286 310 L276 150" stroke="#0e0a06" strokeWidth="13" strokeLinecap="round" /><path d="M14 310 L24 150 M286 310 L276 150" stroke="#c8923a" strokeWidth="8" strokeLinecap="round" /><Vig /></Z><Btn onClick={() => { buzz('tap', 'door'); api.fail(); }} w={150} c="#5a1e1a">내려가기</Btn></Col>
  );
}
export { Sky, Horn, DiverZ, LensZ, Chart, Stairs };
