// 끝나지 않는 등대 6방 전시실 확대 화면(2026-12-22)
import { useRef, useState } from 'react';
import { useRattle, useSeen, useBusy, won } from '../train/zhooks';
import { buzz } from '../fx';
import { Z, Hot, Col, Shake, Item, Back, Vig, Box3, Ground, Txt } from './zbits';
import { chalkFont } from './kit';
import { Thing, Diver } from './art';
import { LoopPic } from './scene6';
import { RELICS, REVEAL, RELIC_ART, relicsAt } from './data';

const serif = "'Noto Serif KR',serif";
const NO = ['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ', 'Ⅵ'];
const wrap = (t, n = 15) => t.split(' ').reduce((a, w) => { const l = a[a.length - 1]; if (`${l} ${w}`.trim().length <= n) a[a.length - 1] = `${l} ${w}`.trim(); else a.push(w); return a; }, ['']);

function Show({ api }) {
  const ok = api.flag('b6.order'), at = relicsAt(api.run), [sel, setSel] = useState(-1), [cap, setCap] = useState(null), [n, bad] = useRattle(), [ring, setRing] = useState(0), busy = useBusy();
  const tap = (i) => {
    buzz('tap'); setCap(at[i]);
    if (ok) return;
    if (sel < 0 || sel === i) { setSel(sel === i ? -1 : i); return; }
    api.set('b6.at', at.map((x, k) => (k === i ? at[sel] : k === sel ? at[i] : x)).join(',')); setSel(-1);
  };
  const bell = () => { if (ok) return; busy(600, () => { if (api.check('b6.order', at)) { won(api); api.set('b6.order'); setCap(null); setSel(-1); } else bad(); }) && (buzz('tap', 'ding'), setRing(ring + 1)); };
  const lines = cap ? wrap(RELICS[cap].cap) : [];
  return (
    <Col><Shake n={n}><Z vb="0 0 300 400" h="66vh">
      <Back k="show" fy={430} />
      {[0, 1].map((r) => <g key={r}><Box3 x={-4} y={134 + r * 150} w={308} h={26} d={18} c="#3a2020" noSide /><path d={`M-4 ${116 + r * 150} H304 v18 H-4z`} fill="#7a2e3a" /></g>)}
      {at.map((id, i) => { const x = 52 + (i % 3) * 98, y = 126 + Math.floor(i / 3) * 150; return (
        <Hot key={i} onClick={() => tap(i)} label={RELICS[id].name}><rect x={x - 47} y={y - 114} width="94" height="146" fill="#000" fillOpacity="0" /><ellipse cx={x} cy={y - 60} rx="58" ry="66" fill="url(#bk-warm)" opacity=".6" />
          <ellipse cx={x} cy={y} rx="40" ry="8" fill="#a83a4a" stroke="#3a0c14" /><g style={{ transform: `translateY(${sel === i ? -14 : 0}px)`, transition: 'transform .15s' }}><g transform={`translate(${x} ${y - 40})`}><Thing id={RELIC_ART[id]} s={1.6} /></g></g>
          <path d={`M${x - 42} ${y} V${y - 66} q0 -40 42 -40 q42 0 42 40 V${y} q-42 14 -84 0z`} fill="#d8f0f4" fillOpacity=".12" stroke="#e8f8fa" strokeOpacity=".75" strokeWidth="1.5" /><circle cx={x} cy={y - 109} r="5" fill="url(#bk-brass)" stroke="#2a1606" /><path d={`M${x - 32} ${y - 20} V${y - 62} q2 -20 16 -28`} stroke="#fff" strokeOpacity=".7" strokeWidth="4" fill="none" strokeLinecap="round" />
          <rect x={x - 25} y={y + 11} width="50" height="21" rx="2" fill="url(#bk-brass)" stroke="#2a1606" /><Txt x={x} y={y + 27} s={ok ? 17 : 15} c={ok ? '#7a0c08' : '#2a1606'} w={900} f={serif}>{ok ? REVEAL[i] : NO[i]}</Txt></Hot>); })}
      <Box3 x={6} y={330} w={204} h={62} d={0.1} c="#f0e6cc" tex="none" noTop noSide /><rect x="11" y="335" width="194" height="52" fill="none" stroke="#a8843a" />{cap && <g><Txt x={108} y={lines.length > 1 ? 350 : 354} s={13} c="#7a2e3a" w={900}>{RELICS[cap].name}</Txt>{lines.map((l, i) => <Txt key={l} x={108} y={(lines.length > 1 ? 366 : 374) + i * 15} s={12} c="#2a1a14">{l}</Txt>)}</g>}
      <Hot onClick={bell} label="종"><rect x="216" y="324" width="80" height="72" fill="#000" fillOpacity="0" /><Ground cx={256} cy={390} rx={36} ry={6} /><path d="M222 384 h68 v8 h-68z" fill="#3a2010" stroke="#1a0c06" /><g key={ring} style={ring && !api.reduce ? { transformOrigin: '256px 384px', animation: 'z6b .4s ease-out' } : undefined}><path d="M226 384 q0 -36 30 -36 q30 0 30 36z" fill="url(#bk-brass)" stroke="#2a1606" strokeWidth="1.5" /><path d="M234 376 q2 -18 14 -22" stroke="#fff" strokeWidth="3.5" fill="none" strokeLinecap="round" /><path d="M252 336 h8 v12 h-8z" fill="url(#bk-brass)" stroke="#2a1606" /><circle cx="256" cy="334" r="6" fill="url(#bk-brass)" stroke="#2a1606" /></g></Hot><style>{'@keyframes z6b{25%{transform:rotate(-7deg)}60%{transform:rotate(6deg)}}'}</style>
      <Vig />
    </Z></Shake></Col>
  );
}

function SignZ({ api }) {
  useSeen(api, 'b6.seenSign');
  return <Col><Z vb="0 0 300 270"><Back k="show" fy={430} /><rect x="24" y="24" width="262" height="232" fill="#000" opacity=".45" /><Box3 x={14} y={14} w={262} h={232} d={8} c="#241a14" /><rect x="26" y="26" width="238" height="208" fill="none" stroke="#c8a04a" strokeWidth="2.5" /><Txt x={145} y={96} s={46} c="#f0dca8" w={900} f={serif}>그날 밤</Txt><path d="M60 122 H230" stroke="#c8a04a" strokeWidth="2" /><Txt x={145} y={164} s={21} c="#e8d8b0" f={serif}>관람은 그날 밤의</Txt><Txt x={145} y={198} s={21} c="#e8d8b0" f={serif}>시계를 따라</Txt></Z></Col>;
}

function DiverZ({ api }) {
  const ok = api.flag('b6.order'), took = api.has('b6_key') || api.flag('b6.exit'), [n, setN] = useState(0);
  return (
    <Col><Z><Back k="show" fy={430} /><rect width="300" height="380" fill="url(#bk-warm)" opacity=".35" />
      <Hot onClick={() => { buzz(ok ? 'tap' : 'bad', ok ? 'cloth' : 'bubble'); setN(n + 1); }} label="잠수부"><g key={n} style={n && !api.reduce ? { transformOrigin: '150px 380px', animation: 'z6d .5s ease-out' } : undefined}><svg x="0" y="4" width="300" height="420" viewBox="0 0 100 140" overflow="hidden"><Diver id="z6dv" reduce={api.reduce} lamp={false} red={!ok && n % 3 === 2} face={ok ? <g><rect x="34" y="28" width="32" height="32" fill="#1a4650" /><image href={api.ham(null, 0)} x="33" y="30" width="34" height="34" style={{ imageRendering: 'pixelated' }} /><path d="M43 46 v7 M57 46 v7" stroke="#8adfff" strokeWidth="1.5" strokeLinecap="round" /></g> : undefined} /></svg></g></Hot><style>{'@keyframes z6d{25%{transform:rotate(-1.5deg)}60%{transform:rotate(1.2deg)}}'}</style>
      {ok && !took && <g><path d="M150 214 V268" stroke="#c8a04a" strokeWidth="3" /><Item id="b6_key" x={150} y={292} s={78} api={api} shadow={false} /></g>}<Vig /></Z></Col>
  );
}

function DoorZ({ api }) {
  const out = api.flag('b6.exit'), [n, bad] = useRattle();
  const tap = () => { if (out) return; if (api.sel === 'b6_key') { won(api); api.take('b6_key'); api.set('b6.exit'); } else bad(); };
  return (
    <Col><Shake n={n}><Z><Back k="show" fy={430} /><Box3 x={14} y={56} w={266} h={340} d={10} c="#3a2a22" /><Box3 x={62} y={6} w={170} h={38} d={6} c="#241a14" /><Txt x={147} y={33} s={22} c="#f0dca8" w={900}>등롱실 ▲</Txt>
      <Hot onClick={tap} label="문"><rect x="34" y="76" width="226" height="320" fill="#5a3622" stroke="#1a0c06" strokeWidth="2" /><rect x="34" y="76" width="226" height="320" fill="url(#zk-woodv)" />{[[48, 92], [150, 92], [48, 250], [150, 250]].map(([x, y]) => <g key={x + y}><rect x={x} y={y} width="96" height="140" fill="#4a2a18" stroke="#1a0c06" strokeWidth="2" /><path d={`M${x + 10} ${y + 12} h76 v116 h-76z`} fill="#6a4228" stroke="#1a0c06" /><path d={`M${x + 12} ${y + 126} V${y + 14} h72`} stroke="#c89a6a" strokeOpacity=".5" strokeWidth="2" fill="none" /></g>)}
        <rect x="200" y="196" width="46" height="96" rx="8" fill="url(#bk-brass)" stroke="#2a1606" strokeWidth="1.5" /><circle cx="226" cy="224" r="19" fill="#000" opacity=".4" /><circle cx="223" cy="219" r="18" fill="url(#bk-brass)" stroke="#2a1606" strokeWidth="1.5" /><circle cx="217" cy="212" r="5" fill="#fff" opacity=".6" /><circle cx="223" cy="258" r="7" fill="#0a0604" /><path d="M223 260 v18" stroke="#0a0604" strokeWidth="6" />{out && <path d="M34 76 h70 v320 h-70z" fill="#ffe0a0" opacity=".75" />}</Hot><Vig /></Z></Shake></Col>
  );
}

// 액자: 누를 때마다 그림 속 등대 안의 같은 그림으로 들어간다
function Paint({ api }) {
  const [k, setK] = useState(0), raf = useRef(0);
  const go = () => { if (k) return; buzz('tap', 'wave'); if (api.reduce) return; const t0 = performance.now(), f = (t) => { const u = Math.min(1, (t - t0) / 1100); setK(u < 1 ? u * u * (3 - 2 * u) || 0.001 : 0); if (u < 1) raf.current = requestAnimationFrame(f); }; raf.current = requestAnimationFrame(f); };
  const s = 0.2 ** k, w = 80 * s, h = 60 * s, x = 40 * (1 - s), y = 45 * (1 - s);
  return <Col><Z vb="0 0 300 250"><Back k="show" fy={430} /><rect x="14" y="16" width="280" height="226" fill="#000" opacity=".45" /><rect x="6" y="6" width="284" height="230" fill="url(#bk-brass)" stroke="#2a1606" strokeWidth="2" /><rect x="22" y="22" width="252" height="198" fill="#2a1606" /><Hot onClick={go} label="그림"><svg x="25" y="25" width="246" height="192" viewBox={`${x} ${y} ${w} ${h}`} preserveAspectRatio="none"><LoopPic w={80} h={60} n={4} /></svg></Hot><path d="M12 12 h272" stroke="#fff" strokeOpacity=".5" strokeWidth="3" /></Z></Col>;
}

function Guest() {
  const [n, setN] = useState(0), L = ['첫째 밤', '둘째 밤', '셋째 밤', '넷째 밤', '다섯째 밤', '여섯째 밤', '일곱째 밤'];
  return (
    <Col><Z vb="0 0 300 300"><Back k="show" fy={60} /><path d="M-4 84 H304 V310 H-4z" fill="#4e2e1c" /><path d="M-4 84 H304 V310 H-4z" fill="url(#zk-wood)" /><path d="M12 30 q70 -16 138 8 q68 -24 138 -8 V270 q-70 -16 -138 8 q-68 -24 -138 -8z" fill="#5a1a22" stroke="#1a0c06" strokeWidth="2" /><path d="M20 24 q66 -14 130 10 V268 q-64 -24 -130 -10z M280 24 q-66 -14 -130 10 V268 q64 -24 130 -10z" fill="#f4ead0" stroke="#8a7a5a" /><path d="M150 34 q-10 100 0 234 q10 -134 0 -234z" fill="#000" opacity=".25" />
      <Hot onClick={() => { buzz('tap', 'cloth'); setN(n + 1); }} label="방명록"><rect x="20" y="16" width="260" height="250" fill="#000" fillOpacity="0" />{L.map((t, i) => { const r = i > 3, x = r ? 160 : 30, y = 62 + (r ? i - 4 : i) * 52; return <g key={t}><path d={`M${x} ${y + 12} h110`} stroke="#a89a78" /><Txt x={x} y={y - 10} s={11} c="#8a7a5a" a="start">{t}</Txt><Txt x={x + 52} y={y + 6} s={22} c={i === 6 ? '#a82e2a' : '#22304a'} a="start" f={chalkFont}>현하</Txt></g>; })}{n > 0 && <g><path d="M160 226 h110" stroke="#a89a78" /><Txt x={160} y={210} s={11} c="#8a7a5a" a="start">오늘 밤</Txt></g>}</Hot>
      <g transform="translate(232 238) rotate(-38)"><path d="M0 0 q40 -22 84 -10 q-34 20 -78 16z" fill="#f4f0e4" stroke="#6a624e" /><path d="M-16 6 L82 -8" stroke="#6a624e" strokeWidth="2" /></g><Vig /></Z></Col>
  );
}
export { SignZ, DoorZ, DiverZ, Paint, Guest, Show };
