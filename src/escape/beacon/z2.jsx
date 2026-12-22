// 끝나지 않는 등대 2방 거울의 방 확대 화면(2026-12-22) — 거울 속은 Bedroom 그림을 좌우로 뒤집은 것 그대로(누르면 그 자리를 크게).
import { useState } from 'react';
import { useRattle, useSeen, useBusy, won } from '../train/zhooks';
import { buzz } from '../fx';
import { Z, Hot, Col, Shake, Item, Back, Vig, Box3, Ground, Recess, Txt } from './zbits';
import { StormView, Porthole, Lantern, chalkFont } from './kit';
import { Sym, Thing } from './art';
import { MirrorRoom, Panel } from './scene2';
import { HALVES, STUDS, STUD_IDS, DRAWER, PANELS } from './data';

function Mirror({ api }) {
  const off = api.flag('b2.cloth'), [at, setAt] = useState(null), [fall, setFall] = useState(false), busy = useBusy();
  useSeen(api, 'b2.seenMirror', off);
  const pull = () => busy(700, () => { api.set('b2.cloth'); setFall(false); }) && (buzz('tap', 'cloth'), setFall(true));
  const look = (e) => {
    buzz('tap');
    if (at) { setAt(null); return; }
    const r = e.currentTarget.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * 360, y = ((e.clientY - r.top) / r.height) * 480;
    setAt([Math.min(200, Math.max(0, x - 80)), Math.min(266, Math.max(0, y - 107))]);
  };
  const vb = at ? `${at[0]} ${at[1]} 160 213.3` : '0 0 360 480';
  return (
    <Col>
      <Z vb="0 0 300 390" h="68vh">
        <Back k="bed" fy={430} />
        <rect x="6" y="4" width="288" height="382" rx="12" fill="url(#bk-brass)" stroke="#2a1606" strokeWidth="2" /><rect x="14" y="12" width="272" height="366" rx="4" fill="#4a2e0c" />
        {off ? (
          <Hot onClick={look} label="거울"><svg x="16" y="14" width="268" height="362" viewBox={vb} preserveAspectRatio="xMidYMid slice"><g transform="translate(360 0) scale(-1 1)"><MirrorRoom run={api.run} reduce={api.reduce} /></g><path d="M20 220 L200 0 h50 L20 300z M20 400 L330 20 h16 L20 430z" fill="#fff" opacity=".07" /><rect width="360" height="480" fill="#8adfe8" opacity=".07" /></svg></Hot>
        ) : (
          <Hot onClick={pull} label="거울 천"><rect x="16" y="14" width="268" height="362" fill="#24343c" />
            <g style={fall && !api.reduce ? { transition: 'transform .65s cubic-bezier(.6,0,1,.6)', transform: 'translateY(400px)' } : undefined}>
              <path d="M-4 0 q154 -26 308 0 l8 330 q-22 34 -44 2 q-28 38 -56 4 q-30 36 -60 2 q-30 38 -60 0 q-28 34 -52 0 q-24 24 -50 -8z" fill="#d8d0bc" stroke="#6a624e" strokeWidth="2" /><path d="M-4 0 q154 -26 308 0 l8 330 q-22 34 -44 2 q-28 38 -56 4 q-30 36 -60 2 q-30 38 -60 0 q-28 34 -52 0 q-24 24 -50 -8z" fill="url(#zk-cloth)" />
              {[30, 82, 130, 186, 236, 276].map((x, i) => <path key={x} d={`M${x} -8 q${i % 2 ? 16 : -16} 160 ${i % 2 ? -4 : 6} 336`} stroke="#8a826c" strokeWidth="6" opacity=".5" fill="none" />)}{[52, 158, 256].map((x) => <path key={x} d={`M${x} -4 q12 150 -4 320`} stroke="#fff" strokeWidth="7" opacity=".35" fill="none" />)}
              <g transform="rotate(-3 150 150)"><rect x="70" y="96" width="166" height="112" fill="#000" opacity=".3" /><rect x="66" y="90" width="166" height="112" fill="#f4eedc" stroke="#7a6a48" /><circle cx="149" cy="96" r="5" fill="#c2332c" stroke="#3a0c08" /><Txt x={149} y={138} s={21} c="#3a2a1a" f={chalkFont}>거울 속의 방만</Txt><Txt x={149} y={170} s={21} c="#3a2a1a" f={chalkFont}>믿을 것</Txt></g>
            </g></Hot>
        )}
      </Z>
    </Col>
  );
}

function Dresser({ api }) {
  const open = api.flag('b2.drawer'), [n, bad] = useRattle(), busy = useBusy();
  const pull = (c, r) => { if (open) return; if (api.check('b2.drawer', [c, r])) { buzz('good', 'knock1'); api.set('b2.drawer'); } else busy(500, null) && bad(); };
  return (
    <Col><Shake n={n}><Z>
      <Back k="bed" fy={262} /><Ground cx={150} cy={366} rx={160} ry={20} />
      <Box3 x={8} y={92} w={270} h={274} d={34} c="#6e4224" /><path d="M28 86 h226 l22 -18 h-222z" fill="#8a5a34" opacity=".4" />
      {/* 위: 물그릇 */}
      <g transform="translate(204 82) scale(2.3)"><path d="M-13 -9 h26 q-2 11 -13 11 q-11 0 -13 -11z" fill="#dfe6ea" stroke="#4a5a64" strokeWidth=".6" /><ellipse cy="-9" rx="13" ry="3.6" fill="#7aa0b0" stroke="#4a5a64" strokeWidth=".6" /><path d="M-10 -5 q8 3 18 1" stroke="#3a6a9a" strokeWidth="1" fill="none" /></g>
      <circle cx="84" cy="40" r="90" fill="url(#bk-warm)" /><Lantern x={84} y={86} s={2} reduce={api.reduce} />
      {[0, 1].map((c) => [0, 1, 2].map((r) => { const x = 20 + c * 126, y = 106 + r * 85, on = open && c === DRAWER[0] && r === DRAWER[1]; return (
        <Hot key={`${c}${r}`} onClick={() => pull(c, r)} label={`서랍 ${c ? '별' : '닻'} ${r + 1}`}>
          <Recess x={x} y={y} w={120} h={76} />
          <g transform={on ? 'translate(0 44)' : undefined}><Box3 x={x + 2} y={y + 2} w={116} h={on ? 60 : 72} d={0.1} c="#86532e" noTop noSide /><Sym id={c ? 'star' : 'anchor'} x={x + 34} y={y + 36} s={1.5} c="#e8cc90" k="#5a3218" /><circle cx={x + 82} cy={y + 39} r="10" fill="#000" opacity=".35" /><circle cx={x + 80} cy={y + 36} r="9" fill="url(#bk-brass)" stroke="#2a1606" /></g>
        </Hot>); }))}
      {open && <Item id="b2_glass" x={20 + DRAWER[0] * 126 + 60} y={106 + DRAWER[1] * 85 + 22} s={62} api={api} shadow={false} r={60} />}
      <Vig />
    </Z></Shake></Col>
  );
}

function Bed({ api }) {
  const [on, setOn] = useState(-1), [seen, setSeen] = useState([]), [pil, setPil] = useState(0);
  const tap = (i) => { buzz('tap'); if (api.sel !== 'b2_glass') return; setOn(i); const s = [...new Set([...seen, i])]; setSeen(s); if (s.length === HALVES.length) api.set('b2.read'); };
  return (
    <Col><Z>
      <Back k="bed" fy={430} />
      <path d="M6 74 q144 -84 288 0 V300 H6z" fill="#7a4a26" stroke="#2a1408" strokeWidth="2" /><path d="M6 74 q144 -84 288 0 V300 H6z" fill="url(#zk-wood)" /><path d="M20 82 q130 -72 260 0 V214 H20z" fill="#8a5630" stroke="#2a1408" strokeWidth="2" /><path d="M20 82 q130 -72 260 0 V214 H20z" fill="url(#zk-wood)" /><Sym id="moon" x={150} y={64} s={1.2} c="#e8cc90" />
      {HALVES.map((t, i) => { const x = 54 + i * 64; return (
        <Hot key={t} onClick={() => tap(i)} label={`새긴 자리 ${i + 1}`}>
          <rect x={x - 28} y="104" width="56" height="92" rx="3" fill="#4a2a14" stroke="#1e0e06" strokeWidth="2" /><path d={`M${x} 104 v92`} stroke="#1e0e06" strokeWidth="1.6" />
          <clipPath id={`z2l${i}`}><rect x={x - 28} y="104" width="28" height="92" /></clipPath><clipPath id={`z2r${i}`}><rect x={x} y="104" width="28" height="92" /></clipPath>
          <g clipPath={`url(#z2l${i})`}><Txt x={x} y={168} s={48} c="#e8cc90" w={900}>{t}</Txt></g>
          {on === i && <g clipPath={`url(#z2r${i})`}><rect x={x} y="104" width="28" height="92" fill="#a8c4cc" opacity=".35" /><Txt x={x} y={168} s={48} c="#d8f4fa" w={900}>{t}</Txt></g>}
          {on === i && <g pointerEvents="none"><path d={`M${x} 98 v104`} stroke="url(#bk-brass)" strokeWidth="7" /><path d={`M${x + 30} 98 a56 56 0 0 1 0 104`} stroke="url(#bk-brass)" strokeWidth="7" fill="none" /><path d={`M${x} 98 h30 M${x} 202 h30`} stroke="url(#bk-brass)" strokeWidth="7" /><path d={`M${x + 16} 206 l6 44`} stroke="url(#bk-brass)" strokeWidth="11" strokeLinecap="round" /></g>}
        </Hot>); })}
      <Hot onClick={() => { buzz('tap', 'cloth'); setPil(pil + 1); }} label="베개"><g key={pil} style={pil && !api.reduce ? { transformOrigin: '150px 300px', animation: 'z2p .4s ease-out' } : undefined}><path d="M30 262 q-16 -34 26 -40 q94 -12 190 2 q42 6 26 40 q-6 34 -34 38 q-90 10 -176 0 q-28 -4 -32 -40z" fill="#fbf8ee" stroke="#8a8270" strokeWidth="2" /><path d="M52 246 q90 14 196 0 M84 282 q60 -12 120 2" stroke="#c8c0ac" strokeWidth="3" fill="none" /></g></Hot>
      <style>{'@keyframes z2p{40%{transform:scale(1.02,.86)}}'}</style>
      <path d="M-6 312 q80 -22 156 -8 t160 0 V390 H-6z" fill="#2e4a78" stroke="#12203a" strokeWidth="2" />{[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M${i * 52 - 6} 314 h52 v70 h-52z`} fill={i % 2 ? '#c8503e' : '#3a5a8e'} opacity=".7" />)}<path d="M-6 308 q80 -22 156 -8 t160 0 v14 q-80 -8 -160 0 t-156 8z" fill="#f4efe2" stroke="#8a8270" />
      <Vig />
    </Z></Col>
  );
}

function Chest({ api }) {
  const open = api.flag('b2.chest'), [seq, setSeq] = useState([]), [n, bad] = useRattle(), busy = useBusy();
  const tap = (id) => {
    if (open || seq.length >= 4 || seq.includes(id)) return;
    buzz('tap', 'tick'); const s = [...seq, id]; setSeq(s);
    if (s.length === 4) busy(450, () => { if (api.check('b2.chest', s)) { won(api); api.set('b2.chest'); } else { bad(); setSeq([]); } });
  };
  return (
    <Col><Shake n={n}><Z>
      <Back k="bed" fy={90} /><Ground cx={150} cy={362} rx={160} ry={22} />
      {open ? (
        <g><path d="M22 122 L38 10 H262 L278 122z" fill="#5a3a20" stroke="#1e1006" strokeWidth="2" /><path d="M42 112 L54 24 H246 L258 112z" fill="#3a2414" stroke="#8a6234" strokeWidth="2" /><path d="M42 112 L54 24 H246 L258 112z" fill="url(#zk-wood)" /><Sym id="anchor" x={150} y={68} s={2} c="#8a6234" />
          <path d="M10 126 H290 V230 H10z" fill="#1a0e08" stroke="#5a3a20" strokeWidth="8" /><path d="M14 212 q36 -34 80 -14 q40 -26 92 -4 q50 -22 100 12 V228 H14z" fill="#7a3a44" stroke="#2a0c12" /><path d="M30 206 q40 -14 70 2 M170 196 q40 -8 70 8" stroke="#b8606a" strokeWidth="3" fill="none" opacity=".6" />
          <Box3 x={6} y={230} w={288} h={132} d={0.1} c="#5a3a20" noTop noSide />{[34, 238].map((x) => <rect key={x} x={x} y="230" width="26" height="132" fill="#3a4148" stroke="#14181c" />)}<rect x="122" y="240" width="56" height="50" rx="5" fill="url(#bk-brass)" stroke="#2a1606" />
          <Item id="b2_diary" x={92} y={172} s={78} api={api} read shadow={false} /><Item id="b2_knob" x={204} y={176} s={74} api={api} shadow={false} /></g>
      ) : (
        <g><path d="M26 36 H274 L294 262 H6z" fill="#7a522e" stroke="#1e1006" strokeWidth="2" /><path d="M26 36 H274 L294 262 H6z" fill="url(#zk-wood)" /><path d="M26 36 H274 L294 262 H6z" fill="url(#zk-top)" /><path d="M42 50 H258 L274 248 H26z" fill="none" stroke="#3a2010" strokeWidth="2.5" />
          <Box3 x={6} y={262} w={288} h={100} d={0.1} c="#5a3a20" noTop noSide />{[34, 238].map((x) => <rect key={x} x={x} y="262" width="26" height="100" fill="#3a4148" stroke="#14181c" />)}<rect x="122" y="268" width="56" height="54" rx="5" fill="url(#bk-brass)" stroke="#2a1606" /><path d="M150 288 v14" stroke="#1a0e04" strokeWidth="7" strokeLinecap="round" />
          {STUD_IDS.map((id, i) => { const r = Math.floor(i / 4), x = (r ? 57 : 63) + (i % 4) * (r ? 62 : 58), y = 98 + r * 92, dn = seq.includes(id); return (
            <Hot key={id} onClick={() => tap(id)} label={STUDS[id]}><circle cx={x} cy={y} r="29" fill="#000" fillOpacity="0" /><circle cx={x + 2} cy={y + (dn ? 2 : 6)} r="26" fill="#000" opacity=".45" /><circle cx={x} cy={y + (dn ? 3 : 0)} r="26" fill={dn ? '#6a4a1c' : 'url(#bk-brass)'} stroke="#2a1606" strokeWidth="1.5" /><circle cx={x} cy={y + (dn ? 3 : 0)} r="21" fill="#ecdcb4" stroke="#6a4a1c" /><Sym id={id} x={x} y={y + (dn ? 3 : 0)} s={1.25} c="#3a1e0c" k="#ecdcb4" /></Hot>); })}</g>
      )}
      <Vig />
    </Z></Shake></Col>
  );
}

function PaperWall({ api }) {
  const done = api.flag('b2.exit'), [n, bad] = useRattle(), [drop, setDrop] = useState(-1), busy = useBusy();
  const tap = (i) => {
    if (done || drop >= 0) return;
    if (api.sel !== 'b2_knob') { buzz('tap', 'knock1'); return; }
    if (api.check('b2.panel', PANELS[i])) { won(api); api.take('b2_knob'); api.set('b2.exit'); } else { bad(); busy(700, () => setDrop(-1)) && setDrop(i); }
  };
  return (
    <Col><Shake n={n}><Z vb="0 0 300 330">
      <Back k="bed" fy={304} />
      {PANELS.map((id, i) => <Hot key={id} onClick={() => tap(i)} label={`벽지 ${i + 1}`}><g transform={`translate(${3 + i * 59} 14)`}><Panel id={id} w={58} h={284} door={done && api.check('b2.panel', id)} /></g></Hot>)}
      {drop >= 0 && <g key={drop} pointerEvents="none" style={{ animation: 'z2k .7s ease-in forwards' }}><Thing id="knob" x={50 + drop * 59} y={190} s={0.8} /></g>}<style>{'@keyframes z2k{0%,30%{transform:translateY(0)}70%{transform:translateY(120px)}85%{transform:translateY(104px)}100%{transform:translateY(120px)}}'}</style>
      <rect x="-10" y="0" width="320" height="330" fill="url(#zk-lv)" pointerEvents="none" /><Vig />
    </Z></Shake></Col>
  );
}

function WindowZ({ api }) {
  const [n, setN] = useState(0);
  return (
    <Col><Shake n={n}><Z>
      <Back k="bed" fy={430} /><Hot onClick={() => { buzz('tap', 'wave'); setN(n + 1); }} label="창문"><Porthole cx={150} cy={196} r={92}><StormView id="z2w" r={92} reduce={api.reduce} ship dur={7} /></Porthole></Hot>
      <path d="M4 18 H296" stroke="#8a6234" strokeWidth="13" strokeLinecap="round" /><circle cx="8" cy="18" r="11" fill="url(#bk-brass)" /><circle cx="292" cy="18" r="11" fill="url(#bk-brass)" />
      <path d="M10 22 q56 170 -6 350 h40 q34 -190 16 -350z M290 22 q-56 170 6 350 h-40 q-34 -190 -16 -350z" fill="#7a2e36" stroke="#2a0c10" strokeWidth="2" /><path d="M26 26 q40 170 -4 340 M44 26 q28 170 2 340 M274 26 q-40 170 4 340 M256 26 q-28 170 -2 340" stroke="#b8606a" strokeWidth="3" opacity=".5" fill="none" /><Vig />
    </Z></Shake></Col>
  );
}
function ClockZ({ api }) {
  const [n, setN] = useState(0);
  return (
    <Col><Z>
      <Back k="bed" fy={430} /><path d="M40 118 L150 26 L260 118 V292 H40z" fill="#000" opacity=".35" transform="translate(6 8)" /><path d="M40 118 L150 26 L260 118 V292 H40z" fill="#6a4020" stroke="#1e0e04" strokeWidth="2" /><path d="M40 118 L150 26 L260 118 V292 H40z" fill="url(#zk-wood)" /><path d="M26 122 L150 16 L274 122 l-14 8 L150 38 L40 130z" fill="#8a5a30" stroke="#1e0e04" strokeWidth="2" />
      <circle cx="150" cy="188" r="90" fill="url(#bk-brass)" stroke="#2a1606" strokeWidth="2" /><circle cx="150" cy="188" r="79" fill="#f4eedc" stroke="#6a4a1a" />
      {Array.from({ length: 12 }, (_, i) => { const a = ((i + 1) * Math.PI) / 6; return <Txt key={i} x={150 + Math.sin(a) * 63} y={194 - Math.cos(a) * 63} s={16} c="#2a1a10" w={900} f="'Noto Serif KR',serif">{i + 1}</Txt>; })}
      <path d="M150 188 V148" transform="rotate(-45 150 188)" stroke="#111" strokeWidth="9" strokeLinecap="round" /><path d="M150 188 V132" transform="rotate(180 150 188)" stroke="#111" strokeWidth="6" strokeLinecap="round" /><circle cx="150" cy="188" r="8" fill="url(#bk-brass)" stroke="#2a1606" />
      <Hot onClick={() => { buzz('tap', 'tick'); setN(n + 1); }} label="추"><rect x="110" y="292" width="80" height="80" fill="#000" fillOpacity="0" /><g key={n} style={api.reduce ? undefined : { transformOrigin: '150px 286px', animation: 'bkSw 1.6s ease-in-out infinite' }}><path d="M150 290 v44" stroke="#c8923a" strokeWidth="5" /><circle cx="150" cy="342" r="19" fill="url(#bk-brass)" stroke="#2a1606" strokeWidth="1.5" /></g></Hot><style>{'@keyframes bkSw{0%,100%{transform:rotate(-14deg)}50%{transform:rotate(14deg)}}'}</style><Vig />
    </Z></Col>
  );
}
export { WindowZ, Dresser, ClockZ, Mirror, PaperWall, Bed, Chest };
