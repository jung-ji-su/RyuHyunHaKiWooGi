// 끝나지 않는 등대 4방 뒤집힌 방 확대 화면(2026-12-22) — 매달린 부엌은 방에서처럼 거꾸로 보인다(Up 안쪽은 똑바로 그린 그림을 180도 돌린 것).
// 여기서는 무거운 것이 떠오른다: 가구 쪽에서 보면 평범한 천칭이 현하 쪽에서 보면 거꾸로다.
import { useState } from 'react';
import { useRattle, useSeen, useBusy, won } from '../train/zhooks';
import { buzz } from '../fx';
import { Z, Hot, Col, Shake, Item, Back, Vig, Box3, Ground, Btn, Txt } from './zbits';
import { chalkFont } from './kit';
import { Sym, Thing } from './art';
import { TinCan, Jar } from './scene4';
import { CANS, CAN_IDS, HEAVY, MEMO, turned } from './data';

const Up = ({ children, h = 380 }) => <g transform={`rotate(180 150 ${h / 2})`}>{children}</g>;

function Scale({ api }) {
  const [on, setOn] = useState([null, null]), any = on[0] || on[1];
  useSeen(api, 'b4.seenScale', !!(on[0] && on[1]));
  const put = (id) => { buzz('tap', 'clank'); const i = on.indexOf(id); if (i >= 0) { setOn(on.map((x) => (x === id ? null : x))); return; } const e = on.indexOf(null); setOn(on.map((x, k) => (k === (e < 0 ? 1 : e) ? id : x))); };
  const w = (i) => (any ? (on[i] ? CANS[on[i]].w : 0) : [4, 0][i]), t = Math.sign(w(1) - w(0)) * 11;
  const arm = (i) => { const a = (t * Math.PI) / 180, d = i ? 86 : -86; return [150 + d * Math.cos(a), 74 + d * Math.sin(a)]; }, mv = api.reduce ? undefined : 'transform .6s cubic-bezier(.3,1.5,.6,1)';
  return (
    <Col><Z>
      <Up>
        <Back k="cook" fy={220} /><Box3 x={0} y={232} w={300} h={170} d={26} c="#8a5a32" noSide /><path d="M40 212 h220 l24 180 h-268z" fill="#e8e0cc" />{[0.2, 0.4, 0.6, 0.8].map((u) => <path key={u} d={`M${40 + 220 * u} 212 L${16 + 268 * u} 392`} stroke="#c2332c" strokeOpacity=".5" strokeWidth="5" />)}{[250, 300, 352].map((y) => <path key={y} d={`M${40 - (y - 212) * 0.133} ${y} H${260 + (y - 212) * 0.133}`} stroke="#c2332c" strokeOpacity=".5" strokeWidth="5" />)}
        <Ground cx={150} cy={246} rx={80} ry={12} /><path d="M100 248 h100 l-16 -20 h-68z" fill="url(#bk-brass)" stroke="#2a1606" strokeWidth="1.5" /><path d="M143 228 L146 70 h8 L157 228z" fill="url(#bk-brass)" stroke="#2a1606" /><circle cx="150" cy="62" r="11" fill="url(#bk-brass)" stroke="#2a1606" />
        <g style={{ transformOrigin: '150px 74px', transform: `rotate(${t}deg)`, transition: mv }}><path d="M60 70 Q150 58 240 70 L240 78 Q150 68 60 78z" fill="url(#bk-brass)" stroke="#2a1606" /></g>
        {[0, 1].map((i) => { const [x, y] = arm(i); return (
          <g key={i} style={{ transform: `translate(${x}px,${y}px)`, transition: mv }}><path d="M0 0 L-36 74 M0 0 L36 74 M0 0 V74" stroke="#5a4420" strokeWidth="1.6" /><ellipse cy="76" rx="42" ry="8" fill="#8a5e1e" stroke="#2a1606" />
            {any ? on[i] && <Hot onClick={() => put(on[i])} label={`${CANS[on[i]].name} 내리기`}><TinCan id={on[i]} y={76} s={1.7} /></Hot> : <Sym id={['anchor', 'feather'][i]} y={48} s={1.7} c={i ? '#f4f0e4' : '#2e363e'} k="#6a6a5a" />}
            <path d="M-42 76 q6 22 42 22 q36 0 42 -22 q-42 14 -84 0z" fill="url(#bk-brass)" stroke="#2a1606" /></g>); })}
        {CAN_IDS.map((id, i) => !on.includes(id) && <Hot key={id} onClick={() => put(id)} label={`${CANS[id].name} 올리기`}><Ground cx={54 + i * 64} cy={348} rx={32} ry={7} /><TinCan id={id} x={54 + i * 64} y={346} s={1.95} /></Hot>)}
      </Up><Vig />
    </Z></Col>
  );
}

function Shelf({ api }) {
  const ok = api.flag('b4.shelf'), [row, setRow] = useState(ok ? HEAVY : CAN_IDS), [sel, setSel] = useState(-1), [n, bad] = useRattle(), busy = useBusy();
  const tap = (i) => {
    if (ok) return;
    buzz('tap', 'clank');
    if (sel < 0 || sel === i) { setSel(sel === i ? -1 : i); return; }
    setRow(row.map((x, k) => (k === i ? row[sel] : k === sel ? row[i] : x))); setSel(-1);
  };
  const go = () => busy(400, () => { if (api.check('b4.shelf', row)) { won(api); api.set('b4.shelf'); } else bad(); });
  return (
    <Col><Shake n={n}><Z>
      <Up>
        <Back k="cook" fy={430} />
        {ok ? <g><rect x="24" y="12" width="252" height="146" fill="#0e0906" stroke="#5a3a20" strokeWidth="7" /><path d="M24 12 L-6 4 V170 L24 158z M276 12 L306 4 V170 L276 158z" fill="#7a5634" stroke="#1a100a" strokeWidth="2" /></g> : <g><Box3 x={20} y={8} w={256} h={152} d={6} c="#7a5634" tex="woodv" />{[28, 152].map((x) => <g key={x}><rect x={x} y="16" width="116" height="136" fill="#7a5634" stroke="#1a100a" strokeWidth="2" /><rect x={x + 12} y="28" width="92" height="112" fill="#6a4526" stroke="#1a100a" /><rect x={x + 12} y="28" width="92" height="112" fill="url(#zk-woodv)" /></g>)}<circle cx="136" cy="84" r="7" fill="url(#bk-brass)" stroke="#2a1606" /><circle cx="160" cy="84" r="7" fill="url(#bk-brass)" stroke="#2a1606" /></g>}
        <path d="M14 316 h272 l14 -26 h-300z" fill="#000" opacity=".3" /><Box3 x={6} y={290} w={288} h={42} d={14} c="#7a5030" noSide />
        <Sym id="anchor" x={36} y={311} s={1.25} c="#f0dca8" /><Sym id="feather" x={264} y={311} s={1.25} c="#f0dca8" /><path d="M66 311 H232" stroke="#f0dca8" strokeWidth="3" /><path d="M232 304 l14 7 l-14 7z" fill="#f0dca8" />
        {row.map((id, i) => <Hot key={id} onClick={() => tap(i)} label={CANS[id].name}><rect x={12 + i * 70} y="176" width="68" height="116" fill="#000" fillOpacity="0" /><Ground cx={46 + i * 70} cy={286} rx={34} ry={6} /><g style={{ transform: `translateY(${sel === i ? -16 : 0}px)`, transition: 'transform .15s' }}><TinCan id={id} x={46 + i * 70} y={284} s={2.1} /></g></Hot>)}
      </Up>
      {ok && <g><Item id="b4_note" x={208} y={298} s={76} api={api} read shadow={false} /><Item id="b4_lead" x={96} y={300} s={76} api={api} shadow={false} /></g>}
      <Vig />
    </Z></Shake><Btn dis={ok} onClick={go} w={150}>벽장 열기</Btn></Col>
  );
}

function Memo({ api }) {
  useSeen(api, 'b4.seenMemo');
  const [n, setN] = useState(0);
  return (
    <Col><Z><Up><Back k="cook" fy={430} /><rect x="24" y="-20" width="256" height="420" rx="16" fill="#c8d0cc" stroke="#4a5650" strokeWidth="2" /><rect x="34" y="-20" width="236" height="112" rx="10" fill="#dfe6e2" stroke="#4a5650" strokeWidth="1.5" /><rect x="34" y="104" width="236" height="300" rx="10" fill="#e6ece8" stroke="#4a5650" strokeWidth="1.5" /><path d="M42 112 h14 v280 h-14z" fill="#fff" opacity=".6" /><path d="M252 20 v56 M252 122 v80" stroke="#000" strokeOpacity=".25" strokeWidth="14" strokeLinecap="round" transform="translate(4 4)" /><path d="M252 20 v56 M252 122 v80" stroke="#8a969a" strokeWidth="13" strokeLinecap="round" /><path d="M249 22 v50 M249 124 v74" stroke="#fff" strokeOpacity=".7" strokeWidth="3" strokeLinecap="round" />
      <Hot onClick={() => { buzz('tap', 'cloth'); setN(n + 1); }} label="메모"><g key={n} style={n && !api.reduce ? { transformOrigin: '140px 154px', animation: 'z4m .5s ease-out' } : undefined}><g transform="rotate(-4 140 230)"><path d="M62 152 h160 v138 l-22 18 h-138z" fill="#000" opacity=".25" transform="translate(4 5)" /><path d="M62 152 h160 v138 l-22 18 h-138z" fill="#ffe98a" stroke="#8a7a3a" /><path d="M222 290 h-22 v18z" fill="#e0c45a" stroke="#8a7a3a" /><Txt x={142} y={252} s={74} c="#22304a" f={chalkFont}>{turned(MEMO)}</Txt><path d="M84 272 q56 6 116 -2" stroke="#22304a" strokeWidth="5" fill="none" strokeLinecap="round" /><circle cx="142" cy="158" r="12" fill="#c2332c" stroke="#3a0c08" /><circle cx="138" cy="154" r="4" fill="#ff9a8a" /></g></g></Hot><style>{'@keyframes z4m{30%{transform:rotate(-4deg)}65%{transform:rotate(2deg)}}'}</style></Up><Vig /></Z></Col>
  );
}

// 무전기: 세 손잡이 = 백·십·일 자리. 바늘이 눈금판을 따라 움직인다
function Radio({ api }) {
  const ok = api.flag('b4.radio'), [d, setD] = useState(() => (ok ? turned(MEMO) : String(api.val('b4.dial') ?? '000')).split('').map(Number)), [n, bad] = useRattle(), busy = useBusy(), v = d.join('');
  const turn = (i, k) => { if (ok) return; buzz('tap', 'tick'); const x = d.map((c, j) => (j === i ? (c + k + 10) % 10 : c)); setD(x); api.set('b4.dial', x.join('')); };
  const go = () => { if (ok) return; busy(700, () => { if (api.check('b4.radio', v)) { won(api); api.set('b4.radio'); api.give('b4_radio'); api.read('b4_radio'); } else bad(); }) && buzz('tap', 'static'); };
  const nx = 38 + (+v / 1000) * 224;
  return (
    <Col><Shake n={n}><Z>
      <Back k="cook" fy={430} /><path d="M252 -10 L240 40" stroke="#22282c" strokeWidth="9" /><path d="M252 -10 L240 40" stroke="#c4ccd0" strokeWidth="5" />
      <rect x="10" y="26" width="284" height="350" rx="12" fill="#000" opacity=".4" /><rect x="4" y="18" width="284" height="350" rx="12" fill="#4a4a3e" stroke="#14140e" strokeWidth="2" /><rect x="4" y="18" width="284" height="350" rx="12" fill="url(#bk-iron)" /><rect x="12" y="26" width="268" height="334" rx="8" fill="none" stroke="#7a7a66" strokeWidth="1.5" />{[[20, 34], [272, 34], [20, 352], [272, 352]].map(([x, y]) => <circle key={x + y} cx={x} cy={y} r="4" fill="#9a9a86" stroke="#14140e" />)}
      <rect x="26" y="42" width="240" height="94" rx="5" fill={ok ? '#ffd890' : '#f0d9a4'} stroke="#0a0a06" strokeWidth="3" />{Array.from({ length: 41 }, (_, i) => <path key={i} d={`M${38 + i * 5.5} ${i % 4 ? 82 : 74} V92`} stroke="#3a1e0c" strokeWidth={i % 4 ? 0.9 : 2} />)}{[0, 2, 4, 6, 8].map((k) => <Txt key={k} x={38 + k * 22} y={68} s={12} c="#3a1e0c" w={900}>{k * 100}</Txt>)}<path d="M34 92 H262" stroke="#3a1e0c" strokeWidth="2" /><path d={`M${nx} 54 V98`} stroke="#c2332c" strokeWidth="3.5" /><Txt x={146} y={126} s={26} c="#5a1a08" w={900} f="'Courier New',monospace">{v}</Txt>
      {[0, 1, 2].map((i) => { const x = 58 + i * 88; return (
        <g key={i}><Txt x={x} y={164} s={13} c="#e8dcb8" w={900}>{['100', '10', '1'][i]}</Txt>{Array.from({ length: 10 }, (_, k) => { const a = ((k * 28 - 126) * Math.PI) / 180; return <path key={k} d={`M${x + Math.sin(a) * 33} ${206 - Math.cos(a) * 33} L${x + Math.sin(a) * 38} ${206 - Math.cos(a) * 38}`} stroke="#e8dcb8" strokeWidth="2" />; })}
          <circle cx={x + 3} cy={211} r="28" fill="#000" opacity=".5" /><circle cx={x} cy={206} r="28" fill="#1e1a16" stroke="#0a0a06" strokeWidth="2" /><circle cx={x} cy={206} r="21" fill="url(#bk-brass)" stroke="#2a1606" /><path d={`M${x} 204 V181`} stroke="#fff4d8" strokeWidth="5" strokeLinecap="round" transform={`rotate(${d[i] * 28 - 126} ${x} 206)`} style={{ transition: 'transform .1s' }} />
          {!ok && [[-1, x - 21], [1, x + 21]].map(([k, ax]) => <Hot key={k} onClick={() => turn(i, k)} label={`${['백', '십', '일'][i]}의 자리 ${k > 0 ? '올리기' : '내리기'}`}><rect x={ax - 21} y="172" width="42" height="100" fill="#000" fillOpacity="0" /><circle cx={ax} cy="256" r="14" fill="#2e2e26" stroke="#c8963a" strokeWidth="1.5" /><path d={`M${ax - 4 * k} 249 l${9 * k} 7 l${-9 * k} 7z`} fill="#f6ead0" /></Hot>)}</g>); })}
      <rect x="28" y="286" width="118" height="64" rx="5" fill="#1a1a16" stroke="#0a0a06" />{[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M36 ${295 + i * 9.5} h102`} stroke="#6a6a58" strokeWidth="4" />)}
      <circle cx="172" cy="318" r="9" fill={ok ? '#7aff6a' : '#5a1a12'} stroke="#0a0a06" strokeWidth="2" />
      <Hot onClick={go} label="송신"><rect x="190" y="284" width="80" height="68" fill="#000" fillOpacity="0" /><rect x="196" y="294" width="72" height="54" rx="9" fill="#000" opacity=".5" /><rect x="194" y={ok ? 292 : 288} width="72" height="54" rx="9" fill="#b0302a" stroke="#2a0806" strokeWidth="2" /><path d={`M200 ${ok ? 298 : 294} h60`} stroke="#ff9a8a" strokeWidth="3" strokeLinecap="round" /><Txt x={230} y={ok ? 326 : 322} s={19} c="#fff4e0" w={900}>송신</Txt></Hot>
      <Vig />
    </Z></Shake></Col>
  );
}

function JarZ({ api }) {
  const done = api.has('b4_key') || api.flag('b4.exit'), [up, setUp] = useState(false), [n, bad] = useRattle(), busy = useBusy();
  const tap = () => { if (done || up) return; if (api.sel !== 'b4_lead') { bad(); return; } buzz('good', 'splash'); api.take('b4_lead'); setUp(true); busy(1300, null); };
  return (
    <Col><Shake n={n}><Z>
      <Back k="cook" fy={270} /><Ground cx={150} cy={350} rx={100} ry={18} />
      <Hot onClick={tap} label="유리 단지"><rect x="50" y="30" width="200" height="330" fill="#000" fillOpacity="0" /><g transform="translate(150 356) scale(4.5)"><Jar open={done} kid={!done && <g style={{ transform: `translateY(${up ? -52 : -13}px)`, transition: 'transform 1.2s cubic-bezier(.4,0,.5,1)' }}>{up ? <g><path d="M0 -2 v14" stroke="#e8dcc0" strokeWidth="1" /><Thing id="lead" y={14} s={0.55} /></g> : <Thing id="ckey" s={0.7} />}</g>} />
        {[[-9, -30], [6, -22], [11, -36], [-4, -16]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={1 + i * 0.3} fill="none" stroke="#e8f8fa" strokeWidth=".6" />)}</g></Hot>
      {up && <g style={{ animation: api.reduce ? undefined : 'z4u 1.2s cubic-bezier(.4,0,.5,1)' }}><Item id="b4_key" x={150} y={116} s={92} api={api} shadow={false} /></g>}<style>{'@keyframes z4u{from{transform:translateY(180px)}}'}</style>
      <Vig />
    </Z></Shake></Col>
  );
}

function Hatch({ api }) {
  const on = api.flag('b4.radio'), out = api.flag('b4.exit'), [n, bad] = useRattle(), key = api.sel === 'b4_key';
  const tap = () => { if (out) return; if (key && on) { won(api); api.take('b4_key'); api.set('b4.exit'); } else bad(); };
  return (
    <Col><Shake n={n}><Z>
      <rect x="-10" y="-10" width="320" height="400" fill="#5a4630" />{[0, 1, 2, 3, 4, 5, 6].map((i) => <g key={i}><rect x="-6" y={i * 56 - 6} width="312" height="54" fill={['#54402e', '#604a34'][i % 2]} stroke="#1a100a" /><rect x="-6" y={i * 56 - 6} width="312" height="54" fill="url(#zk-wood)" /></g>)}
      <path d="M150 -4 V34 M44 34 H262" stroke="#14100c" strokeWidth="6" fill="none" /><rect x="22" y="40" width="262" height="322" fill="#000" opacity=".5" /><rect x="18" y="32" width="262" height="322" fill="#3a444c" stroke="#0e1214" strokeWidth="2" /><rect x="18" y="32" width="262" height="322" fill="url(#bk-iron)" />{[[30, 44], [268, 44], [30, 342], [268, 342], [30, 193], [268, 193]].map(([x, y]) => <circle key={x + y * 3} cx={x} cy={y} r="5" fill="#9aa6ae" stroke="#0e1214" />)}
      <Hot onClick={tap} label="해치"><rect x="42" y="56" width="214" height="274" fill={out ? '#ffe0a0' : '#7a5a36'} stroke="#1a100a" strokeWidth="3" />
        {!out && <g>{[0, 1, 2, 3].map((i) => <rect key={i} x={44 + i * 53} y="58" width="51" height="270" fill={['#7a5a36', '#86643e'][i % 2]} stroke="#1a100a" />)}<rect x="42" y="56" width="214" height="274" fill="url(#zk-woodv)" />{[92, 282].map((y) => <g key={y}><rect x="42" y={y} width="214" height="20" fill="#3a444c" stroke="#0e1214" />{[56, 149, 242].map((x) => <circle key={x} cx={x} cy={y + 10} r="4" fill="#9aa6ae" />)}</g>)}
          <path d="M104 196 h90" stroke="#000" strokeOpacity=".4" strokeWidth="14" transform="translate(4 -40)" /><path d="M106 156 q0 40 44 40 q44 0 44 -40" fill="none" stroke="#0e1214" strokeWidth="13" /><path d="M106 156 q0 40 44 40 q44 0 44 -40" fill="none" stroke="#c4ccd0" strokeWidth="9" />{[106, 194].map((x) => <circle key={x} cx={x} cy="154" r="10" fill="#5a666e" stroke="#0e1214" />)}
          <rect x="120" y="216" width="60" height="54" rx="6" fill="url(#bk-brass)" stroke="#2a1606" strokeWidth="1.5" /><circle cx="150" cy="238" r="8" fill="#0a0604" /><path d="M150 240 v18" stroke="#0a0604" strokeWidth="7" /></g>}
        {out && <g><path d="M42 56 h214 v40 h-214z" fill="#7a5a36" stroke="#1a100a" />{[140, 190, 240, 290].map((y) => <path key={y} d={`M86 ${y} H212`} stroke="#6a4a26" strokeWidth="11" />)}<path d="M86 100 V330 M212 100 V330" stroke="#6a4a26" strokeWidth="11" /></g>}</Hot>
      <circle cx="150" cy="36" r="13" fill={on ? '#7aff6a' : '#a02a1e'} stroke="#0e1214" strokeWidth="3" /><circle cx="146" cy="32" r="4" fill="#fff" opacity=".7" /><Vig />
    </Z></Shake></Col>
  );
}

function Stove({ api }) {
  const [n, setN] = useState(0);
  return (
    <Col><Z><Up><Back k="cook" fy={290} /><path d="M204 -10 h40 v90 h-40z" fill="#3a4046" stroke="#14181c" strokeWidth="2" /><path d="M210 -10 v90" stroke="#8a949c" strokeWidth="4" /><Box3 x={18} y={120} w={240} h={240} d={24} c="#2e3338" tex="rust" />
      <Hot onClick={() => { buzz('tap', 'fire'); setN(n + 1); }} label="화덕"><rect x="42" y="150" width="190" height="128" rx="8" fill="#141618" stroke="#5a646c" strokeWidth="5" /><g key={n} style={api.reduce ? undefined : { transformOrigin: '137px 270px', animation: `z4f ${n ? 0.5 : 1.3}s ease-in-out infinite alternate` }}><path d="M58 270 q8 -74 34 -24 q12 -80 40 -14 q18 -72 40 8 q22 -44 44 30z" fill="#ff7a22" /><path d="M78 270 q10 -44 28 -10 q14 -52 34 -2 q18 -40 44 12z" fill="#ffd860" /></g>{[86, 122, 158, 194].map((x) => <path key={x} d={`M${x} 152 v124`} stroke="#5a646c" strokeWidth="6" />)}</Hot><path d="M46 322 h180" stroke="#8a949c" strokeWidth="9" strokeLinecap="round" />
      <Hot onClick={() => { buzz('tap', 'clank'); setN(n + 1); }} label="주전자"><Ground cx={102} cy={108} rx={62} ry={8} /><path d="M50 98 q-8 -58 12 -66 h72 q20 8 12 66 q-46 16 -96 0z" fill="#3a78a0" stroke="#0e1e2a" strokeWidth="2" /><path d="M138 52 l38 -18 l4 14 l-34 32z" fill="#3a78a0" stroke="#0e1e2a" strokeWidth="2" /><path d="M66 28 q34 -44 62 0" stroke="#1a1410" strokeWidth="9" fill="none" /><ellipse cx="98" cy="32" rx="34" ry="7" fill="#5a98c0" stroke="#0e1e2a" /><path d="M62 46 q-6 24 0 42" stroke="#cfe8f6" strokeWidth="6" fill="none" strokeLinecap="round" /></Hot><style>{'@keyframes z4f{to{transform:scaleY(.82)}}'}</style></Up><Vig /></Z></Col>
  );
}
function TableZ({ api }) {
  const [n, setN] = useState(0);
  return (
    <Col><Z><Up><Back k="cook" fy={200} />{[38, 236].map((x) => <Box3 key={x} x={x} y={250} w={24} h={150} d={8} c="#5e3a20" tex="woodv" />)}<Box3 x={4} y={222} w={292} h={30} d={60} c="#8a5a32" noSide /><path d="M66 164 h188 l16 58 v26 q-20 18 -40 0 t-40 0 t-40 0 t-40 0 t-40 0 l-20 0 v-26z" fill="#f0e8d4" stroke="#8a8270" />{[0.25, 0.5, 0.75].map((u) => <path key={u} d={`M${66 + 188 * u} 164 L${50 + 220 * u} 222 v24`} stroke="#c2332c" strokeOpacity=".6" strokeWidth="6" fill="none" />)}<path d="M58 192 H262" stroke="#c2332c" strokeOpacity=".6" strokeWidth="6" />
      <Hot onClick={() => { buzz('tap', 'clank'); setN(n + 1); }} label="커피잔"><Ground cx={156} cy={206} rx={64} ry={9} /><ellipse cx="150" cy="200" rx="62" ry="13" fill="#f4eedc" stroke="#5a5242" strokeWidth="1.5" /><g key={n} style={n && !api.reduce ? { transformOrigin: '150px 196px', animation: 'z4t .5s ease-out' } : undefined}><path d="M110 116 h80 q-2 78 -40 80 q-38 -2 -40 -80z M190 128 q34 0 30 26 q-4 20 -38 18" fill="#f4eedc" stroke="#5a5242" strokeWidth="3" fillRule="evenodd" /><ellipse cx="150" cy="116" rx="40" ry="10" fill="#4a2a14" stroke="#5a5242" strokeWidth="2" /><path d="M124 134 q2 34 14 48" stroke="#fff" strokeWidth="6" fill="none" strokeLinecap="round" /><Sym id="anchor" x={156} y={154} s={1.2} c="#3a6a9a" /></g></Hot><style>{'@keyframes z4t{25%{transform:rotate(-6deg)}60%{transform:rotate(4deg)}}'}</style></Up>
      {[0, 1].map((i) => <path key={i} d="M150 268 q-5 8 0 14 q5 -6 0 -14z" fill="#4a2a14" style={api.reduce ? undefined : { animation: `z4d 2.4s ${i * 1.2}s ease-in infinite` }} />)}<style>{'@keyframes z4d{from{transform:translateY(0)}to{transform:translateY(110px)}}'}</style><ellipse cx="150" cy="372" rx="56" ry="8" fill="#4a2a14" /><Vig /></Z></Col>
  );
}
function Sandglass({ api }) {
  const [n, setN] = useState(0);
  return (
    <Col><Z><Back k="cook" fy={430} /><Up><Box3 x={40} y={320} w={210} h={26} d={16} c="#6a4526" /><Ground cx={150} cy={318} rx={80} ry={11} /></Up>
      <Hot onClick={() => { buzz('tap', 'knock1'); setN(n + 1); }} label="모래시계"><g style={{ transformOrigin: '150px 194px', transform: `rotate(${n * 180}deg)`, transition: api.reduce ? undefined : 'transform .6s' }}><rect x="80" y="60" width="140" height="22" rx="5" fill="#7a4a26" stroke="#1e0e06" strokeWidth="2" /><rect x="80" y="306" width="140" height="22" rx="5" fill="#7a4a26" stroke="#1e0e06" strokeWidth="2" />{[90, 210].map((x) => <path key={x} d={`M${x} 82 V306`} stroke="#7a4a26" strokeWidth="11" />)}<path d="M104 82 q0 72 40 112 q-40 40 -40 112 h92 q0 -72 -40 -112 q40 -40 40 -112z" fill="#cfeef2" fillOpacity=".3" stroke="#e8f8fa" strokeWidth="2.5" /><path d="M108 84 h84 q-2 28 -14 50 q-28 12 -56 0 q-12 -22 -14 -50z" fill="#e8c878" /><path d="M110 304 h80 q-8 -22 -40 -26 q-32 4 -40 26z" fill="#e8c878" /><path d="M114 96 q2 40 22 74" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" opacity=".7" /></g></Hot>
      <path d="M150 280 V130" stroke="#e8c878" strokeWidth="4" strokeDasharray="5 6" style={api.reduce ? undefined : { animation: 'z4s .4s linear infinite' }} /><style>{'@keyframes z4s{to{stroke-dashoffset:-11}}'}</style><Vig /></Z></Col>
  );
}
export { Stove, Memo, TableZ, Scale, Shelf, JarZ, Radio, Sandglass, Hatch };
