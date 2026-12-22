// 끝나지 않는 등대 3방 어둠의 방 확대 화면(2026-12-22) — 방의 불(flags b3.dark)에 따라 같은 자리에서 다른 것이 보인다.
import { useState } from 'react';
import { useRattle, useSeen, useBusy, won } from '../train/zhooks';
import { buzz } from '../fx';
import { Z, Hot, Col, Shake, Btn, Row, Item, Back, Vig, Box3, Ground, Cyl, Txt } from './zbits';
import { Sym } from './art';
import { SkyFace, PegFace, Drop, Foot } from './scene3';
import { BARRELS, VALVES, PLANK, STARS, pegAt } from './data';

const Dusk = ({ on }) => on && <g pointerEvents="none"><rect x="-10" y="-10" width="340" height="420" fill="#0a1c38" opacity=".66" /></g>;

function Barrels({ api }) {
  const dark = api.flag('b3.dark'), [n, setN] = useState([-1, 0]);
  useSeen(api, dark ? 'b3.seenDrops' : 'b3.seenLight');
  return (
    <Col><Z key={dark ? 'd' : 'l'}>
      <Back k="oil" fy={344} />
      {[0, 1].map((r) => <g key={r}><Box3 x={-4} y={170 + r * 178} w={308} h={16} d={12} c="#5a3e24" />{[0, 1, 2].map((c) => { const i = r * 3 + c, b = BARRELS[i], x = 52 + c * 98, y = 30 + r * 178; return (
        <Hot key={b.s} onClick={() => { buzz('tap', 'knock1'); setN([i, n[1] + 1]); }} label={`기름통 ${i + 1}`}>
          <Ground cx={x} cy={y + 140} rx={52} ry={9} />
          <g key={n[0] === i ? n[1] : 0} style={n[0] === i && !api.reduce ? { animation: 'z3w .25s ease-in-out' } : undefined}>
            <path d={`M${x - 36} ${y} Q${x - 52} ${y + 68} ${x - 36} ${y + 138} A36 9 0 0 0 ${x + 36} ${y + 138} Q${x + 52} ${y + 68} ${x + 36} ${y}z`} fill="#8a5a30" stroke="#2a1608" strokeWidth="1.6" /><path d={`M${x - 36} ${y} Q${x - 52} ${y + 68} ${x - 36} ${y + 138} A36 9 0 0 0 ${x + 36} ${y + 138} Q${x + 52} ${y + 68} ${x + 36} ${y}z`} fill="url(#z3b)" />
            {[-0.6, -0.2, 0.2, 0.6].map((u) => <path key={u} d={`M${x + u * 36} ${y + 8} Q${x + u * 52} ${y + 70} ${x + u * 36} ${y + 146}`} stroke="#2a1608" strokeOpacity=".5" fill="none" />)}
            {[[16, 41], [40, 44], [104, 44], [126, 40]].map(([d, w]) => <path key={d} d={`M${x - w} ${y + d} A${w} 9 0 0 0 ${x + w} ${y + d}`} stroke="#4a545c" strokeWidth="7" fill="none" />)}
            <ellipse cx={x} cy={y} rx="36" ry="9" fill="#6e4522" stroke="#2a1608" strokeWidth="1.5" /><circle cx={x + 12} cy={y} r="4" fill="#3a2010" />
            {!dark && <g><circle cx={x} cy={y + 82} r="25" fill="#e8d8b0" stroke="#2a1608" /><Sym id={b.s} x={x} y={y + 82} s={1.45} c="#3a1e0c" k="#e8d8b0" /></g>}
          </g>
        </Hot>); })}</g>)}
      <defs><linearGradient id="z3b" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#000" stopOpacity=".5" /><stop offset=".3" stopColor="#fff" stopOpacity=".18" /><stop offset=".6" stopColor="#000" stopOpacity=".05" /><stop offset="1" stopColor="#000" stopOpacity=".6" /></linearGradient></defs><style>{'@keyframes z3w{30%{transform:translateX(-2px)}70%{transform:translateX(2px)}}'}</style>
      <Dusk on={dark} />
      {dark && <g pointerEvents="none">{BARRELS.map((b, i) => Array.from({ length: b.n }, (_, j) => <Drop key={`${i}${j}`} x={52 + (i % 3) * 98 + (j - (b.n - 1) / 2) * 19} y={30 + Math.floor(i / 3) * 178 + 126 + (j % 2) * 7} s={2} />))}</g>}
      <Vig />
    </Z></Col>
  );
}

function Sign() {
  return <Col><Z vb="0 0 300 220"><Back k="oil" fy={430} /><path d="M70 0 V50 M230 0 V50" stroke="#c8a468" strokeWidth="5" /><rect x="22" y="54" width="266" height="126" fill="#000" opacity=".4" /><Box3 x={14} y={44} w={266} h={126} d={8} c="#d8c8a0" />{[[28, 58], [266, 58], [28, 156], [266, 156]].map(([x, y]) => <circle key={x + y} cx={x} cy={y} r="4" fill="#3a2a18" />)}<Txt x={147} y={100} s={25} c="#4a1a10" w={900}>불이 켜져 있으면</Txt><Txt x={147} y={138} s={25} c="#4a1a10" w={900}>별은 보이지 않는다</Txt></Z></Col>;
}

function Valves({ api }) {
  const ok = api.flag('b3.valves'), dark = api.flag('b3.dark'), [seq, setSeq] = useState([]), [n, bad] = useRattle(), busy = useBusy();
  const tap = (id) => {
    if (ok || seq.length >= 4 || seq.includes(id)) return;
    buzz('tap', 'squeak'); const s = [...seq, id]; setSeq(s);
    if (s.length === 4) busy(600, () => { if (api.check('b3.valves', s)) { won(api); api.set('b3.valves'); } else { bad(); setSeq([]); } });
  };
  return (
    <Col><Shake n={n}><Z>
      <Back k="oil" fy={430} />
      {[62, 150, 238].map((x) => <g key={x}><path d={`M${x} -10 V30 M${x} 262 V400`} stroke="#2a1a0c" strokeWidth="22" /><path d={`M${x} -10 V30 M${x} 262 V400`} stroke="#8a5a34" strokeWidth="17" /><path d={`M${x - 4} -10 V30 M${x - 4} 262 V400`} stroke="#d8a070" strokeWidth="3" opacity=".7" /></g>)}
      <rect x="16" y="26" width="276" height="250" fill="#000" opacity=".4" /><Box3 x={8} y={16} w={276} h={250} d={12} c="#3e4a44" tex="rust" />{[[20, 28], [272, 28], [20, 254], [272, 254]].map(([x, y]) => <circle key={x + y} cx={x} cy={y} r="5" fill="#8a969c" stroke="#12181a" />)}
      {VALVES.map((id, i) => { const x = 58 + (i % 3) * 88, y = 70 + Math.floor(i / 3) * 120, on = ok ? false : seq.includes(id); return (
        <Hot key={id} onClick={() => tap(id)} label={`밸브 ${id}`}><rect x={x - 42} y={y - 38} width="84" height="112" fill="#000" fillOpacity="0" />
          <rect x={x - 28} y={y + 36} width="56" height="38" rx="3" fill="#e8dcc0" stroke="#2a2418" strokeWidth="1.5" /><Sym id={id} x={x} y={y + 55} s={1.05} k="#e8dcc0" />
          <circle cx={x + 3} cy={y + 5} r="32" fill="none" stroke="#000" strokeOpacity=".4" strokeWidth="11" /><g style={{ transformOrigin: `${x}px ${y}px`, transform: `rotate(${on ? 90 : 0}deg)`, transition: api.reduce ? undefined : 'transform .35s' }}><path d={`M${x - 28} ${y} h56 M${x} ${y - 28} v56 `} stroke="#8a1e18" strokeWidth="9" /><circle cx={x} cy={y} r="29" fill="none" stroke="#c2332c" strokeWidth="11" /><path d={`M${x - 28} ${y - 9} a30 30 0 0 1 24 -20`} stroke="#ffa090" strokeWidth="4" fill="none" strokeLinecap="round" /><circle cx={x} cy={y - 29} r="4.5" fill="#f4eedc" /></g><circle cx={x} cy={y} r="9" fill="url(#bk-brass)" stroke="#2a1606" /></Hot>); })}
      {/* 받침 쟁반: 맞으면 통에서 실이 굴러 나온다 */}
      <Ground cx={150} cy={366} rx={92} ry={12} /><path d="M70 322 h160 l-14 42 h-132z" fill="#8a949a" stroke="#22282c" strokeWidth="2" /><ellipse cx="150" cy="322" rx="80" ry="13" fill="#4a5458" stroke="#22282c" strokeWidth="2" />{ok && <ellipse cx="150" cy="324" rx="66" ry="8" fill="#c89a2a" />}
      <Dusk on={dark} />
      {ok && <Item id="b3_thread" x={150} y={304} s={72} api={api} shadow={false} />}
      <Vig />
    </Z></Shake></Col>
  );
}

function Plank({ api }) {
  const dark = api.flag('b3.dark'), open = api.flag('b3.plank'), [n, bad] = useRattle(), busy = useBusy();
  const tap = (i) => { if (open) return; if (api.check('b3.plank', i)) { won(api); api.set('b3.plank'); } else if (busy(500)) bad(); };
  const X = (i) => 3 + i * 42;
  return (
    <Col><Shake n={n}><Z>
      <rect x="-10" y="-10" width="320" height="400" fill="#2a1e14" />{[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M${i * 60} -4 h58 v62 h-58z`} fill={['#4e4030', '#58483a'][i % 2]} stroke="#1a100a" />)}<path d="M0 346 h300 v40 h-300z" fill="#4e4030" stroke="#1a100a" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => { const up = open && i === PLANK; return (
        <Hot key={i} onClick={() => tap(i)} label={`널 ${i + 1}`}>
          {up ? <g><rect x={X(i)} y="62" width="40" height="282" fill="#080604" /><rect x={X(i)} y="62" width="40" height="282" fill="url(#zk-in)" /></g> : <g><rect x={X(i)} y="62" width="41" height="282" fill={['#6a5038', '#745a40', '#624a34'][i % 3]} stroke="#1a100a" strokeWidth="2" /><rect x={X(i)} y="62" width="41" height="282" fill="url(#zk-woodv)" /><path d={`M${X(i) + 2} 64 v278`} stroke="#fff" strokeOpacity=".12" strokeWidth="2" />{[74, 332].map((y) => [8, 33].map((d) => <g key={`${y}${d}`}><circle cx={X(i) + d} cy={y} r="3" fill="#1a100a" /><path d={`M${X(i) + d - 2} ${y - 1} l3 2`} stroke="#8a949a" strokeWidth=".8" /></g>))}</g>}
        </Hot>); })}
      {open && <g><path d={`M${X(PLANK) + 46} 70 l38 6 l-6 262 l-38 -6z`} fill="#000" opacity=".4" /><path d={`M${X(PLANK) + 42} 62 l38 6 l-6 262 l-38 -6z`} fill="#745a40" stroke="#1a100a" strokeWidth="2" /></g>}
      <Dusk on={dark} />
      {dark && !open && <g pointerEvents="none">{[[212, 30, 24, -8], [150, 104, -16, 0], [176, 176, 14, 0], [X(PLANK) + 20, 262, 2, 0]].map(([x, y, r], i) => <g key={i}><ellipse cx={x} cy={y} rx="26" ry="34" fill="url(#bk-sea)" /><Foot x={x} y={y} s={2} r={180 + r} /></g>)}</g>}
      {open && <g><Item id="b3_star" x={X(PLANK) + 20} y={150} s={64} api={api} read shadow={false} /><Item id="b3_ledger" x={X(PLANK) + 20} y={256} s={64} api={api} read shadow={false} /></g>}
      <Vig />
    </Z></Shake></Col>
  );
}

function SkyWall({ api }) {
  const dark = api.flag('b3.dark');
  useSeen(api, 'b3.seenSky', dark);
  return <Col><Z><Back k="oil" fy={430} dark={dark} /><rect x="34" y="16" width="246" height="360" fill="#000" opacity=".35" /><g transform="translate(26 8)"><SkyFace w={246} h={360} dark={dark} /></g></Z></Col>;
}

// 못판에 실 걸기: 못을 차례로 누르면 실이 이어진다. 같은 직선 위 못을 거쳐 걸어도, 거꾸로 걸어도 같은 모양으로 친다
const canon = (p) => {
  const o = []; p.forEach((q, i) => { const a = p[i - 1], b = p[i + 1]; if (a && b && (q[0] - a[0]) * (b[1] - q[1]) === (q[1] - a[1]) * (b[0] - q[0])) return; o.push(q); });
  const x = o.join(';'), y = [...o].reverse().join(';'); return x < y ? x : y;
};
function DoorZ({ api }) {
  const done = api.flag('b3.exit'), dark = api.flag('b3.dark'), th = api.has('b3_thread') || done, [line, setLine] = useState([]), [n, bad] = useRattle(), busy = useBusy();
  const tap = (c, r) => {
    if (done) return;
    if (!th) { buzz('tap', 'tick'); return; }
    const l = line[line.length - 1];
    if (l && l[0] === c && l[1] === r) return;
    if (line.length >= 14) { bad(); return; }
    buzz('tap', 'string'); setLine([...line, [c, r]]);
  };
  const go = () => busy(500, () => { if (api.check('b3.door', canon(line))) { won(api); api.take('b3_thread'); api.set('b3.exit'); } else bad(); });
  return (
    <Col><Shake n={n}><Z vb="0 0 300 360" h="56vh">
      <Box3 x={0} y={0} w={300} h={360} d={0.1} c="#5a3e26" tex="woodv" noTop noSide />{[100, 200].map((x) => <path key={x} d={`M${x} 0 V360`} stroke="#000" strokeOpacity=".5" strokeWidth="3" />)}
      <g transform="translate(20 14)"><PegFace w={260} h={290} line={done ? STARS.hook.p : line} />{line.length === 1 && (() => { const [x, y] = pegAt(260, 290, ...line[0]); return <circle cx={x} cy={y} r="13" fill="none" stroke="#c8fff0" strokeWidth="4" />; })()}</g>
      <Box3 x={-4} y={318} w={308} h={24} d={0.1} c="#3a4148" tex="rust" noTop noSide />
      <Dusk on={dark} />
      {dark && line.length > 1 && <g transform="translate(20 14)" pointerEvents="none"><path d={`M${line.map(([c, r]) => pegAt(260, 290, c, r).join(' ')).join('L')}`} stroke="#6affd6" strokeWidth="6" fill="none" strokeLinejoin="round" strokeLinecap="round" /></g>}
      {[0, 1, 2, 3, 4].map((r) => [0, 1, 2, 3, 4].map((c) => { const [x, y] = pegAt(260, 290, c, r); return <Hot key={`${c}${r}`} onClick={() => tap(c, r)} label={`못 ${c + 1}-${r + 1}`}><rect x={x - 3} y={y - 13} width="46" height="54" fill="#000" fillOpacity="0" /></Hot>; }))}
      {done && <path d="M0 0 h50 v360 h-50z" fill="#ffe0a0" opacity=".6" />}
      <Vig />
    </Z></Shake><Row><Btn dis={done || !line.length} onClick={() => { buzz('tap', 'string'); setLine([]); }} c="#4a3a2a">실 풀기</Btn><Btn dis={done || line.length < 2} onClick={go} w={150}>문 열기</Btn></Row></Col>
  );
}

function Cans({ api }) {
  const dark = api.flag('b3.dark'), [n, setN] = useState([0, 0, 0]);
  const hit = (i) => { buzz('tap', 'clank'); setN(n.map((v, j) => v + (i === j))); };
  const w = (i, o) => ({ style: n[i] && !api.reduce ? { transformOrigin: o, animation: 'z3t .5s ease-out' } : undefined });
  return (
    <Col><Z vb="0 0 300 320"><Back k="oil" fy={170} /><style>{'@keyframes z3t{25%{transform:rotate(-5deg)}60%{transform:rotate(3deg)}}'}</style>
      <Ground cx={150} cy={300} rx={160} ry={22} /><Box3 x={16} y={222} w={238} h={76} d={34} c="#5a4028" />
      <Hot onClick={() => hit(0)} label="기름 깡통"><g key={n[0]} {...w(0, '90px 210px')}><path d="M112 76 q34 -46 54 6" stroke="#2a4a3e" strokeWidth="9" fill="none" /><Cyl cx={90} y={78} rx={52} ry={13} h={128} c="#3e6a5a"><rect x="52" y="116" width="76" height="52" fill="#e8d8b0" stroke="#1a2a22" /><Txt x={90} y={151} s={25} c="#2a1a10" w={900}>기름</Txt></Cyl><circle cx="78" cy="76" r="9" fill="#2a4a3e" stroke="#12241c" /></g></Hot>
      <Hot onClick={() => hit(1)} label="빨간 깡통"><g key={n[1]} {...w(1, '204px 210px')}><Cyl cx={204} y={118} rx={42} ry={11} h={88} c="#a8482e"><path d="M162 150 q42 14 84 0 M162 176 q42 14 84 0" stroke="#6e2c18" strokeWidth="4" fill="none" /></Cyl></g></Hot>
      <Hot onClick={() => hit(2)} label="깔때기"><g key={n[2]} {...w(2, '236px 300px')}><ellipse cx="236" cy="300" rx="56" ry="13" fill="#0e0a08" opacity=".7" /><path d="M200 294 h72 l-27 -42 v-42 h-18 v42z" fill="#8a949a" stroke="#22282c" strokeWidth="2" /><path d="M212 290 l19 -34 v-40" stroke="#fff" strokeOpacity=".6" strokeWidth="4" fill="none" /></g></Hot>
      <Dusk on={dark} /><Vig /></Z></Col>
  );
}
export { Barrels, Sign, Valves, SkyWall, DoorZ, Plank, Cans };
