// 부리부리랜드 확대 화면 4방: 지하 기계실(2026-12-20 입체로 다시 그림). 동작·판정은 예전 그대로(api.check만).
// 그림은 방 화면과 같은 모양: 세 칸짜리 갈색 보일러(가운데 거꾸로 달린 명판) · 초록 발전기 상자 · 빨간 공구함 · 철창 정문.
import { useEffect, useRef, useState } from 'react';
import { Box } from '@mui/material';
import { font } from '../style';
import { Box3, Ground, Recess } from '../horror/zoomKit';
import { GEARS, SWITCHES, PLATE } from './data';
import { Randy, RandyDefs, Gear } from './art';
import { ItemView } from './views';
import { Z, Hot, Col, Shake, T, Btn, Item } from './zbits';
import { Bg, Vig } from './zbg';
import { useRattle, useSeen } from './zhooks';
import { buzz, sfx } from '../fx';

const won = (api) => { buzz('good'); api.quake(); };
const VB = '0 0 300 380', H = '66vh', VBS = '0 0 300 300', HS = '46vh';
// 회색 벽돌 벽 + 콘크리트 바닥(방 그림과 같은 색)
const R4 = ({ fy = 300 }) => <Bg fy={fy} wall={{ kind: 'brick', c: ['#2c302a', '#3c4139'] }} floor={{ kind: 'concrete' }} />;
const useBusy = () => { const b = useRef(false), t = useRef(null); useEffect(() => () => clearTimeout(t.current), []); return (ms) => { if (b.current) return false; b.current = true; t.current = setTimeout(() => { b.current = false; }, ms); return true; }; };
function DocPick({ api, id, children, vb = VBS, h = HS }) {
  if (api.has(id)) return <ItemView id={id} />;
  return <Col><Z vb={vb} h={h}>{children}<Vig /></Z></Col>;
}
const Bolt = ({ x, y }) => <g><circle cx={x} cy={y} r="3" fill="#5a4a2a" /><circle cx={x - 0.8} cy={y - 0.8} r="1.2" fill="#d8c890" /></g>;

// ═══ 작은 탁자 위 정비 일지 + 촛불 ═══
export function P4Log({ api }) {
  return (
    <DocPick api={api} id="p4_log">
      <R4 fy={150} />
      <Ground cx={150} cy={276} rx={130} ry={14} />
      <Box3 x={30} y={170} w={230} h={18} d={50} c="#6a4a30" tex="wood" />
      {[40, 242].map((x) => <rect key={x} x={x} y="188" width="12" height="84" fill="#2a1a10" />)}
      <Hot label="정비 일지" onClick={() => { buzz('tap'); api.give('p4_log'); }}>
        <g transform="rotate(-8 140 140)">
          <rect x="84" y="78" width="110" height="118" rx="5" fill="#000" opacity=".45" transform="translate(4 5)" />
          <rect x="84" y="78" width="110" height="118" rx="5" fill="#7b5a3a" /><rect x="84" y="78" width="110" height="118" rx="5" fill="url(#zk-wood)" />
          <rect x="92" y="92" width="94" height="98" fill="#eef0e8" /><rect x="92" y="92" width="94" height="98" fill="url(#zk-paper)" />
          <rect x="120" y="70" width="38" height="16" rx="3" fill="#b8b8b0" stroke="#555" />
          {[108, 122, 136, 150, 164, 178].map((y) => <rect key={y} x="100" y={y} width="78" height="2" fill="#556" />)}
        </g>
      </Hot>
      <rect x="216" y="132" width="12" height="42" fill="#eee8d8" /><path d="M222 128 v6" stroke="#222" strokeWidth="1.2" />
      <path d="M222 128 q-5 -9 0 -16 q5 7 0 16" fill="#ffb84d" /><circle cx="222" cy="122" r="22" fill="#ffc870" opacity=".14" />
    </DocPick>
  );
}

// ═══ 보일러: 세 칸짜리 갈색 기둥 — 위 압력계, 가운데 거꾸로 달린 명판, 아래 불 넣는 곳 ═══
export function P4Boiler({ api }) {
  useSeen(api, 'p4.seenPlate');
  const [n, setN] = useState(0);
  const busy = useBusy();
  const knock = () => { if (!busy(400)) return; setN((v) => v + 1); sfx('door'); };
  const C = '#8a5232';
  return (
    <Col>
      <Z vb={VB} h={H}>
        <R4 fy={340} />
        <Ground cx={150} cy={370} rx={120} ry={14} />
        <Hot label="보일러" onClick={knock}>
          <Box3 x={50} y={20} w={190} h={346} d={34} c={C} tex="rust">
            {[118, 262].map((y) => <rect key={y} x="50" y={y} width="190" height="8" fill="#000" opacity=".35" />)}
            {[[60, 30], [230, 30], [60, 356], [230, 356]].map(([x, y]) => <Bolt key={`${x}${y}`} x={x} y={y} />)}
            {/* 압력계 */}
            <circle cx="145" cy="70" r="38" fill="#2a2a2a" /><circle cx="145" cy="70" r="33" fill="#e8e2d0" />
            {Array.from({ length: 9 }, (_, i) => { const a = Math.PI + (i / 8) * Math.PI; return <path key={i} d={`M${145 + Math.cos(a) * 26} ${70 + Math.sin(a) * 26} l${Math.cos(a) * 5} ${Math.sin(a) * 5}`} stroke="#2a2a2a" strokeWidth="1.8" />; })}
            <path d={`M145 70 l${-22 + (n % 3) * 17} -18`} stroke="#c22a2a" strokeWidth="3.4" strokeLinecap="round" /><circle cx="145" cy="70" r="4" fill="#222" />
            <ellipse cx="132" cy="54" rx="12" ry="6" fill="#fff" opacity=".35" />
            {/* 불 넣는 곳 */}
            <Recess x={84} y={284} w={122} h={64} rx={4} c="#1a0e08" />
            <rect x="96" y="300" width="98" height="40" fill="#ff6a2a" opacity={0.12 + (n % 2) * 0.1} />
            {[96, 116, 136, 156, 176].map((x) => <rect key={x} x={x} y="290" width="6" height="52" fill="#3a2a1a" />)}
          </Box3>
        </Hot>
        {/* 거꾸로 달린 명판 */}
        <g transform="rotate(180 145 194)">
          <rect x="78" y="146" width="134" height="96" rx="4" fill="#000" opacity=".4" transform="translate(-3 -4)" />
          <rect x="78" y="146" width="134" height="96" rx="4" fill="#d8cca0" stroke="#5a4a2a" strokeWidth="3" />
          <rect x="78" y="146" width="134" height="96" rx="4" fill="url(#zk-brush)" opacity=".5" />
          {[84, 206].map((x) => [152, 236].map((y) => <circle key={`${x}${y}`} cx={x} cy={y} r="2.4" fill="#5a4a2a" />))}
          <T x={145} y={168} s={12} c="#3a2a10" w={900}>운전 기준치</T>
          {PLATE.map(([a, b], i) => <g key={a}><T x={92} y={192 + i * 19} s={13} c="#2a1a08" a="start">{a}</T><T x={198} y={192 + i * 19} s={16} c="#2a1a08" a="end" w={900}>{b}</T></g>)}
        </g>
        {n > 0 && <path key={n} d="M246 30 q22 -10 34 -34" stroke="#fff" strokeWidth="10" strokeLinecap="round" opacity=".22" fill="none" />}
        <Vig />
      </Z>
    </Col>
  );
}

// ═══ 공구함: 계기판 셋(증기·냉각수·연료) 바늘을 맞추고 걸쇠를 당긴다 ═══
export function P4Toolbox({ api }) {
  const open = api.flag('p4.toolbox');
  const [v, setV] = useState([0, 0, 0]);
  const [rat, rattle] = useRattle();
  const busy = useBusy();
  const turn = (i) => { if (open) return; buzz('tap', 'tick'); setV((a) => a.map((x, j) => (j === i ? (x + 1) % 10 : x))); };
  const pull = () => { if (open || !busy(450)) return; if (api.check('p4.toolbox', v.join(''))) { api.set('p4.toolbox'); won(api); } else rattle(); };
  const lbl = ['증기', '냉각수', '연료'];
  return (
    <Col gap={10}>
      <Shake n={rat}>
        <Z vb={VBS} h={HS}>
          <R4 fy={200} />
          <Ground cx={150} cy={282} rx={136} ry={14} />
          {open ? (
            <g>
              <Box3 x={22} y={160} w={240} h={116} d={36} c="#c2302a" tex="brush" />
              <Recess x={30} y={146} w={226} h={22} c="#1a0c0a" />
              <path d="M22 146 l-8 -68 h256 l-8 68z" fill="#a8261f" /><path d="M22 146 l-8 -68 h256 l-8 68z" fill="url(#zk-brush)" opacity=".5" />
              <Item id="p4_gearL" x={146} y={150} s={64} api={api} />
            </g>
          ) : (
            <Box3 x={22} y={100} w={240} h={176} d={36} c="#c2302a" tex="brush">
              <path d="M104 96 q38 -34 76 0" stroke="#2a2a2a" strokeWidth="9" fill="none" /><path d="M104 96 q38 -34 76 0" stroke="#666" strokeWidth="3" fill="none" />
              <rect x="22" y="100" width="240" height="10" fill="#fff" opacity=".12" />
              {v.map((d, i) => { const cx = 70 + i * 72, a = Math.PI * (1 - d / 9); return (
                <Hot key={i} label={`${lbl[i]} 계기판`} onClick={() => turn(i)}>
                  <circle cx={cx} cy="178" r="33" fill="#2a2a2a" /><circle cx={cx} cy="178" r="29" fill="#f2ecd8" />
                  {Array.from({ length: 10 }, (_, k) => { const b = Math.PI * (1 - k / 9); return <T key={k} x={cx + Math.cos(b) * 20} y={178 - Math.sin(b) * 20 + 3} s={8.6} c="#222">{k}</T>; })}
                  <path d={`M${cx} 178 L${cx + Math.cos(a) * 19} ${178 - Math.sin(a) * 19}`} stroke="#c22a2a" strokeWidth="3" strokeLinecap="round" /><circle cx={cx} cy="178" r="3.6" fill="#222" />
                  <ellipse cx={cx - 10} cy="164" rx="9" ry="5" fill="#fff" opacity=".35" />
                  <rect x={cx - 28} y="216" width="56" height="18" rx="3" fill="#2a2a2a" /><T x={cx} y={229} s={11} c="#f2ecd8">{lbl[i]}</T>
                </Hot>
              ); })}
              <Hot label="걸쇠" onClick={pull}><rect x="128" y="242" width="30" height="26" fill="transparent" /><rect x="130" y="244" width="26" height="20" rx="3" fill="#c8c8c0" stroke="#333" /><rect x="139" y="248" width="8" height="12" fill="#555" /></Hot>
            </Box3>
          )}
          <Vig />
        </Z>
      </Shake>
      {!open && <Btn label="걸쇠 당기기" c="#2a9a5a" w={140} onClick={pull}>열기</Btn>}
    </Col>
  );
}

// ═══ 벽 밑동 쥐구멍 ═══
export function P4Rats({ api }) {
  const [run, setRun] = useState(false);
  const busy = useBusy();
  return (
    <Col>
      <Z vb={VBS} h={HS}>
        <R4 fy={190} />
        <Hot label="쥐구멍" onClick={() => { if (!busy(300)) return; if (!run) { setRun(true); api.bugs('roach'); sfx('laugh'); } else buzz('tap'); }}>
          <path d="M40 194 q24 -110 110 -106 q86 4 110 106z" fill="#060504" />
          <path d="M40 194 q24 -110 110 -106 q86 4 110 106" stroke="#1a1c18" strokeWidth="6" fill="none" />
          {!run && [0, 1, 2, 3].map((k) => <g key={k}><ellipse cx={100 + k * 30} cy={146 + (k % 2) * 10} rx="3" ry="2" fill="#ff5a3a" /><ellipse cx={109 + k * 30} cy={146 + (k % 2) * 10} rx="3" ry="2" fill="#ff5a3a" /></g>)}
          {[0, 1, 2, 3, 4, 5].map((k) => <path key={k} d={`M${56 + k * 34} 200 q9 -12 18 0`} stroke="#5a4a3a" strokeWidth="3" fill="none" />)}
        </Hot>
        {run && <Item id="p4_gearS" x={150} y={178} s={48} api={api} />}
        <Vig />
      </Z>
    </Col>
  );
}

// ═══ 걸린 랜디 탈: 주머니에 중간 톱니와 반납 대장 ═══
export function P4Costume({ api }) {
  const [n, setN] = useState(0);
  const busy = useBusy();
  const both = api.has('p4_gearM') && api.has('p4_note');
  const pocket = () => { if (!busy(300)) return; buzz('tap'); if (!api.has('p4_gearM') && !api.flag('p4.peg.M') && !api.flag('p4.power')) api.give('p4_gearM'); if (!api.has('p4_note')) api.give('p4_note'); };
  const tapSuit = () => { if (!busy(450)) return; setN((v) => v + 1); buzz('tap'); if (n === 0) { api.scare(); sfx('laugh'); } };
  return (
    <Col>
      <Z vb={VB} h={H}>
        <RandyDefs />
        <R4 fy={350} />
        <rect x="80" y="10" width="140" height="10" rx="3" fill="#6a6e70" /><rect x="80" y="10" width="140" height="3" fill="#fff" opacity=".25" />
        <path d="M150 20 v18" stroke="#999" strokeWidth="3" /><path d="M112 42 q38 -18 76 0" stroke="#999" strokeWidth="5" fill="none" />
        <Ground cx={150} cy={372} rx={80} ry={10} o={0.5} />
        <Hot label="랜디 탈" onClick={tapSuit}>
          <g transform="translate(68 22) scale(1.64 1.72)"><Randy empty red={n >= 1} /></g>
        </Hot>
        <Hot label="주머니" onClick={pocket}>
          <rect x="166" y="226" width="64" height="56" fill="transparent" />
          <path d="M170 236 h52 v36 q-26 12 -52 0z" fill="#3a5aa8" stroke="#1a2a5a" strokeWidth="2" /><path d="M170 236 h52 v6 h-52z" fill="#000" opacity=".3" />
          {!both && <g><circle cx="196" cy="236" r="8" fill="#9aa0a2" stroke="#2a2e30" /><rect x="182" y="226" width="22" height="14" fill="#e6dcc2" transform="rotate(-14 192 232)" /></g>}
        </Hot>
        <Vig />
      </Z>
    </Col>
  );
}

// ═══ 발전기 톱니: 손잡이 톱니 → 기둥 셋 → 발전기 톱니. 맞는 크기를 끼워야 물려 돈다 ═══
const GID = { S: 'p4_gearS', M: 'p4_gearM', L: 'p4_gearL' };
const CR = 15, GR = 17;
const PEGS = (() => {
  const steps = [[CR + GEARS.L, -20], [GEARS.L + GEARS.S, 30], [GEARS.S + GEARS.M, -40], [GEARS.M + GR, 15]];
  const out = [[56, 170]];
  for (const [d, a] of steps) { const [x, y] = out.at(-1), r = (a * Math.PI) / 180; out.push([x + Math.cos(r) * d * 1.18, y + Math.sin(r) * d * 1.18]); }
  return out;   // [손잡이, A, B, C, 발전기]
})();
export function P4Generator({ api }) {
  const power = api.flag('p4.power');
  const pegs = ['A', 'B', 'C'].map((k) => api.val(`p4.peg${k}`) || null);
  const [rat, rattle] = useRattle();
  const busy = useBusy();
  const put = (i) => {
    if (power || !busy(250)) return;
    const k = ['A', 'B', 'C'][i], cur = pegs[i];
    if (cur) { buzz('tap'); api.set(`p4.peg${k}`, 0); api.set(`p4.peg.${cur}`, 0); api.give(GID[cur]); return; }
    const g = Object.keys(GID).find((x) => api.sel === GID[x]);
    if (!g || !api.useSel(GID[g])) { rattle(); return; }
    api.take(GID[g]); api.set(`p4.peg${k}`, g); api.set(`p4.peg.${g}`); buzz('tap', 'tick');
  };
  const crank = () => {
    if (power || !busy(450)) return;
    if (pegs.some((p) => !p)) { rattle(); return; }
    if (api.check('p4.gears', pegs)) { api.set('p4.power'); sfx('hum'); won(api); } else rattle();
  };
  const spin = (dir, r) => (power && !api.reduce ? { transformBox: 'fill-box', transformOrigin: 'center', animation: `pkSpin ${r / 9}s linear infinite ${dir ? 'reverse' : 'normal'}` } : undefined);
  const S = 1.18;
  return (
    <Col gap={10}>
      <style>{'@keyframes pkSpin{to{transform:rotate(360deg)}}'}</style>
      <Shake n={rat}>
        <Z vb="0 0 300 300" h="50vh">
          <R4 fy={270} />
          <Ground cx={150} cy={290} rx={140} ry={12} />
          {/* 초록 발전기 상자(앞면이 톱니판) */}
          <Box3 x={6} y={62} w={270} h={222} d={20} c="#3f6a4a" tex="brush">
            <rect x="18" y="74" width="80" height="24" rx="4" fill="#1a2a1e" /><T x={58} y={91} s={13} c="#cfe8d8" w={900}>발전기</T>
            <rect x="14" y="108" width="254" height="168" rx="6" fill="#335a3e" stroke="#1a2a1e" strokeWidth="2" />
            <rect x="14" y="108" width="254" height="168" rx="6" fill="url(#zk-grime)" />
            {[[14, 70], [266, 70], [14, 278], [266, 278]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="3" fill="#1a2a1e" />)}
          </Box3>
          {PEGS.slice(1, 4).map(([x, y], i) => <circle key={i} cx={x} cy={y} r="5" fill="#1a1a1a" stroke="#888" strokeWidth="2" />)}
          {/* 손잡이 톱니 */}
          <Hot label="손잡이" onClick={crank}>
            <g transform={`translate(${PEGS[0][0]} ${PEGS[0][1]}) scale(${S})`}><g style={spin(0, CR)}><Gear r={CR} teeth={11} c="#c8a040" /></g></g>
            <path d={`M${PEGS[0][0]} ${PEGS[0][1]} l-16 50`} stroke="#c8a040" strokeWidth="6" strokeLinecap="round" /><circle cx={PEGS[0][0] - 16} cy={PEGS[0][1] + 50} r="9" fill="#8a2a2a" />
          </Hot>
          {/* 발전기 톱니 */}
          <g transform={`translate(${PEGS[4][0]} ${PEGS[4][1]}) scale(${S})`}><g style={spin(1, GR)}><Gear r={GR} teeth={12} c="#c8a040" /></g></g>
          <rect x={PEGS[4][0] + 24} y={PEGS[4][1] - 30} width="34" height="60" rx="6" fill="#2a2e30" /><circle cx={PEGS[4][0] + 41} cy={PEGS[4][1] - 14} r="6" fill={power ? '#7dff9a' : '#3a2a2a'} />
          {/* 기둥에 끼운 톱니 */}
          {pegs.map((g, i) => { const [x, y] = PEGS[i + 1]; return (
            <Hot key={i} label={`${i + 1}번 기둥`} onClick={() => put(i)}>
              <circle cx={x} cy={y} r="24" fill="transparent" />
              {g && <g transform={`translate(${x} ${y}) scale(${S})`}><g style={spin(i % 2 === 0, GEARS[g])}><Gear r={GEARS[g]} teeth={Math.round(GEARS[g] / 1.4)} /></g></g>}
            </Hot>
          ); })}
          <Vig />
        </Z>
      </Shake>
      <Btn label="손잡이 돌리기" c="#2a9a5a" w={140} dis={!!power} onClick={crank}>돌리기</Btn>
    </Col>
  );
}

// ═══ 차단기(배전반): 스위치 여섯 + 큰 레버 ═══
export function P4Breaker({ api }) {
  const power = api.flag('p4.power'), gate = api.flag('p4.gate');
  const [on, setOn] = useState(() => (gate ? String(api.val('p4.sw') ?? '').split(',').filter(Boolean) : []));
  const [rat, rattle] = useRattle();
  const busy = useBusy();
  const tm = useRef(null);
  useEffect(() => () => clearTimeout(tm.current), []);
  const flip = (id) => { if (gate) return; buzz('tap', 'tick'); setOn((a) => (a.includes(id) ? a.filter((x) => x !== id) : [...a, id])); };
  const pull = () => {
    if (gate || !busy(700)) return;
    if (!power) { rattle(); return; }
    const a = [...on].sort();
    api.set('p4.sw', a.join(','));
    if (api.check('p4.breaker', a)) { api.set('p4.gate'); won(api); return; }
    if (on.includes('carousel')) { sfx('box'); api.scare(); } else { sfx('spark'); api.quake(); }
    rattle();
    tm.current = setTimeout(() => { setOn([]); api.set('p4.sw', ''); }, 500);
  };
  return (
    <Col gap={10}>
      <Shake n={rat}>
        <Box sx={{ width: 320, maxWidth: '100%', p: '12px', boxSizing: 'border-box', borderRadius: '10px', background: 'linear-gradient(135deg,#a4acae,#7a8284 60%,#5e6668)', border: '4px solid #3a4244', boxShadow: '8px 10px 0 #2a3032, 0 14px 28px rgba(0,0,0,.6), inset 0 2px 0 rgba(255,255,255,.35)' }}>
          <Box sx={{ textAlign: 'center', bgcolor: '#ffd84d', color: '#2a2a2a', fontFamily: font, fontWeight: 900, borderRadius: '4px', py: '3px', mb: '10px', boxShadow: 'inset 0 -2px 0 rgba(0,0,0,.2)' }}>배전반</Box>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
            {SWITCHES.map((s) => { const up = on.includes(s.id); const lit = gate ? up : false; return (
              <Box key={s.id} component="button" type="button" aria-label={`${s.name} 스위치${up ? ' 올림' : ''}`} aria-pressed={up} onClick={() => flip(s.id)}
                sx={{ height: 104, p: '6px 4px', border: '2px solid #3a4244', borderRadius: '6px', background: 'linear-gradient(180deg,#d8dcdc,#b4b8b8)', boxShadow: 'inset 0 2px 0 rgba(255,255,255,.6), 0 3px 0 #3a4244', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between', WebkitTapHighlightColor: 'transparent' }}>
                <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: lit ? '#7dff9a' : '#3a2a2a', boxShadow: lit ? '0 0 8px #7dff9a' : 'inset 0 1px 2px rgba(0,0,0,.6)' }} />
                <Box sx={{ position: 'relative', width: 26, height: 46, borderRadius: '4px', bgcolor: '#2a302e', boxShadow: 'inset 0 3px 4px rgba(0,0,0,.7)' }}>
                  <Box sx={{ position: 'absolute', left: 4, width: 18, height: 20, borderRadius: '3px', background: 'linear-gradient(180deg,#fff,#c8cccc)', boxShadow: '0 2px 0 #555', top: up ? 3 : 23, transition: 'top .12s' }} />
                </Box>
                <Box sx={{ fontFamily: font, fontWeight: 800, fontSize: '0.74rem', color: '#1a1e1e', whiteSpace: 'nowrap' }}>{s.name}</Box>
              </Box>
            ); })}
          </Box>
        </Box>
      </Shake>
      <Btn label="큰 레버 올리기" c={gate ? '#2a9a5a' : '#c2304a'} w={160} dis={gate} onClick={pull}>⚡ 레버</Btn>
    </Col>
  );
}

// ═══ 철창 정문 + 옆 승강기 버튼 ═══
export function P4Door({ api }) {
  const gate = api.flag('p4.gate');
  const [rat, rattle] = useRattle();
  const busy = useBusy();
  const press = () => { if (!busy(450)) return; if (gate) { api.set('p4.exit'); won(api); } else rattle(); };
  return (
    <Col>
      <Shake n={rat}>
        <Z vb={VB} h={H}>
          <R4 fy={350} />
          <Ground cx={130} cy={366} rx={120} ry={12} />
          <Box3 x={22} y={20} w={206} h={340} d={18} c="#5a5e60" tex="brush" wear={false}>
            <Recess x={36} y={70} w={178} h={284} c="#0c0d0e" />
            <rect x="60" y="30" width="130" height="28" rx="3" fill="#0a0a0a" /><T x={125} y={50} s={14} c={gate ? '#7dff9a' : '#3a4a3a'} w={900}>정문 ↑</T>
            {Array.from({ length: 10 }, (_, i) => <g key={i}><rect x={44 + i * 17} y="74" width="6" height="278" fill="#6a6e70" /><rect x={44 + i * 17} y="74" width="2" height="278" fill="#fff" opacity=".25" /></g>)}
            {Array.from({ length: 5 }, (_, i) => <rect key={i} x="36" y={110 + i * 56} width="178" height="5" fill="#4a4e50" />)}
          </Box3>
          <Hot label="승강기 버튼" onClick={press}>
            <rect x="244" y="150" width="46" height="84" rx="6" fill="transparent" />
            <rect x="248" y="156" width="40" height="72" rx="5" fill="#5a5e60" stroke="#2a2e30" strokeWidth="2" />
            <rect x="248" y="156" width="40" height="72" rx="5" fill="url(#zk-brush)" opacity=".4" />
            <circle cx="268" cy="192" r="13" fill={gate ? '#7dff9a' : '#2a2a2a'} stroke="#222" strokeWidth="2" />
            {gate && <circle cx="268" cy="192" r="20" fill="#7dff9a" opacity=".3" />}
            <path d="M261 196 l7 -9 l7 9" stroke={gate ? '#0a3a1a' : '#555'} strokeWidth="2.6" fill="none" />
          </Hot>
          <Vig />
        </Z>
      </Shake>
    </Col>
  );
}
