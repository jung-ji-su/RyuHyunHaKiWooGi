// 부리부리랜드 확대 화면 3방: 회전목마(2026-12-20 입체로 다시 그림). 동작·판정은 예전 그대로(api.check만).
// 그림은 방 화면과 같은 모양: 빨간 나무 오르간(위 보면대에 악보) · 파란 운전실 · 크림·분홍 줄무늬 수레와 풍선 · 바닥 맨홀.
import { useEffect, useRef, useState } from 'react';
import { Box } from '@mui/material';
import { kidFont } from '../style';
import { Box3, Ground, Recess } from '../horror/zoomKit';
import { shade } from '../horror/iso';
import { HORSES, ORGAN, SHEET, KIDS } from './data';
import { Randy, RandyDefs } from './art';
import { CarouselHorse } from './scenes';
import { ItemView } from './views';
import { Z, Hot, Col, Shake, T, Btn, Item } from './zbits';
import { Bg, Vig, Floor } from './zbg';
import { KidMark } from './zp1';
import { useRattle, useSeen } from './zhooks';
import { buzz, sfx, note } from '../fx';

const won = (api) => { buzz('good'); api.quake(); };
const VB = '0 0 300 380', H = '66vh', VBS = '0 0 300 300', HS = '46vh';
// 밤하늘 벽 + 나무 바닥(방 그림과 같은 색)
const R3 = ({ fy = 300 }) => <Bg fy={fy} wall={{ kind: 'night', c: ['#151230', '#000'] }} floor={{ kind: 'plank' }} />;
const useBusy = () => { const b = useRef(false), t = useRef(null); useEffect(() => () => clearTimeout(t.current), []); return (ms) => { if (b.current) return false; b.current = true; t.current = setTimeout(() => { b.current = false; }, ms); return true; }; };
function DocPick({ api, id, children, vb = VBS, h = HS }) {
  if (api.has(id)) return <ItemView id={id} />;
  return <Col><Z vb={vb} h={h}>{children}<Vig /></Z></Col>;
}
// 분홍 지붕 테두리(물결 + 전구)
const Canopy = ({ y = 0, reduce }) => (
  <g>
    <style>{'@keyframes pkBlink{0%,100%{opacity:1}50%{opacity:.35}}'}</style>
    <defs><linearGradient id="z3-roof" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f08aa8" /><stop offset="1" stopColor="#9a2a52" /></linearGradient></defs>
    <path d={`M-40 ${y - 40} H340 V${y + 30} H-40z`} fill="url(#z3-roof)" />
    {Array.from({ length: 10 }, (_, i) => <path key={i} d={`M${-40 + i * 40} ${y - 40} L${-20 + i * 40} ${y + 30}`} stroke="#fff" strokeOpacity=".18" strokeWidth="10" />)}
    {Array.from({ length: 10 }, (_, i) => <path key={`s${i}`} d={`M${-40 + i * 40} ${y + 30} q20 22 40 0`} fill="#fbe6ee" stroke="#9a2a52" strokeWidth="1.4" />)}
    {Array.from({ length: 10 }, (_, i) => <circle key={`b${i}`} cx={-20 + i * 40} cy={y + 18} r="4" fill={i % 2 ? '#ffd84d' : '#fff4c8'} style={!reduce ? { animation: `pkBlink ${1.2 + (i % 3) * 0.4}s ease-in-out infinite` } : undefined} />)}
  </g>
);

// ═══ 회전목마: 말 여섯(두 줄). 멈춘 뒤엔 탑승구의 말 하나 크게 ═══
export function P3Carousel({ api }) {
  useSeen(api, 'p3.seenHorses');
  const stopped = api.flag('p3.stopped');
  const pos = Number(api.val('p3.pos') ?? 0);
  const [bob, setBob] = useState(-1);
  const tm = useRef(null);
  useEffect(() => () => clearTimeout(tm.current), []);
  if (stopped) {
    const h = HORSES[pos];
    return (
      <Col>
        <Z vb={VB} h={H}>
          <R3 fy={300} />
          <path d="M-40 330 q190 -40 380 0 V440 H-40z" fill="#5a1e34" /><path d="M-40 330 q190 -40 380 0" stroke="#ffd84d" strokeWidth="5" fill="none" />
          <Canopy y={10} reduce={api.reduce} />
          <Ground cx={150} cy={334} rx={110} ry={12} />
          <CarouselHorse h={h} x={150} y={238} s={3.3} open ribbon reduce />
          <Item id="p3_wheel" x={148} y={186} s={46} api={api} />
          <Vig />
        </Z>
      </Col>
    );
  }
  const tap = (i) => { if (bob === i) return; setBob(i); buzz('tap'); sfx('tick'); clearTimeout(tm.current); tm.current = setTimeout(() => setBob(-1), 650); };
  const spots = HORSES.map((_, i) => (i < 3 ? { x: 58 + i * 92, y: 186, s: 1.45 } : { x: 58 + (i - 3) * 92, y: 318, s: 1.7 }));
  return (
    <Col>
      <Z vb={VB} h={H}>
        <R3 fy={250} />
        {/* 돌아가는 판 */}
        <path d="M-40 236 q190 -30 380 0 V440 H-40z" fill="#4a1a2e" />
        <path d="M-40 236 q190 -30 380 0" stroke="#ffd84d" strokeWidth="4" fill="none" />
        {Array.from({ length: 12 }, (_, i) => <circle key={i} cx={-20 + i * 32} cy={232 - Math.sin((i / 11) * Math.PI) * 14} r="2.4" fill="#ffe8a0" />)}
        <rect x="-40" y="236" width="380" height="204" fill="url(#zk-wood)" opacity=".35" />
        <rect x="138" y="30" width="24" height="210" fill="#6a4a2a" /><rect x="138" y="30" width="7" height="210" fill="#fff" opacity=".15" />
        <Canopy y={10} reduce={api.reduce} />
        {HORSES.map((h, i) => { const { x, y, s } = spots[i]; return (
          <Hot key={h.id} label="목마" onClick={() => tap(i)}>
            <rect x={x - 44} y={y - 70 * s / 1.5} width="88" height={110 * s / 1.5} fill="transparent" />
            <Ground cx={x} cy={y + 44 * s / 1.5} rx={30 * s / 1.5} ry={5} />
            <g style={bob === i && !api.reduce ? { animation: 'escTremble .2s linear 3' } : undefined}><CarouselHorse h={h} x={x} y={y} s={s} reduce /></g>
          </Hot>
        ); })}
        <Vig />
      </Z>
    </Col>
  );
}

// ═══ 긴 의자 위 서아의 그림 ═══
export function P3Bench({ api }) {
  return (
    <DocPick api={api} id="p3_drawing">
      <R3 fy={150} />
      <Ground cx={150} cy={262} rx={140} ry={14} />
      {/* 등받이 */}
      {[40, 70].map((y) => <Box3 key={y} x={26} y={y} w={240} h={18} d={10} c="#8a5a30" tex="wood" />)}
      {[40, 248].map((x) => <rect key={x} x={x} y="58" width="10" height="100" fill="#3a2414" />)}
      {/* 앉는 판 */}
      <Box3 x={18} y={166} w={256} h={20} d={44} c="#8a5a30" tex="wood" />
      {[34, 252].map((x) => <g key={x}><rect x={x} y="186" width="12" height="70" fill="#3a2414" /><rect x={x} y="186" width="4" height="70" fill="#fff" opacity=".1" /></g>)}
      <Hot label="서아의 그림" onClick={() => { buzz('tap'); api.give('p3_drawing'); }}>
        <rect x="96" y="128" width="96" height="62" fill="#000" opacity=".4" transform="rotate(-6 144 159) translate(4 5)" />
        <rect x="96" y="128" width="96" height="62" fill="#fbf6e8" transform="rotate(-6 144 159)" />
        <rect x="96" y="128" width="96" height="62" fill="url(#zk-paper)" transform="rotate(-6 144 159)" />
        <g transform="rotate(-6 144 159)"><path d="M112 176 q3 -24 24 -24 q22 0 24 13 M120 178 v8 M152 176 v8" stroke="#6a6a6a" strokeWidth="3" fill="none" /><path d="M156 150 q-5 -10 5 -13" stroke="#f6c632" strokeWidth="4.4" fill="none" /></g>
      </Hot>
      <KidMark k="서아" x={232} y={150} s={1.3} />
    </DocPick>
  );
}

// ═══ 오르간 위 보면대의 악보 ═══
export function P3Sheet({ api }) {
  return (
    <DocPick api={api} id="p3_sheet">
      <R3 fy={290} />
      {/* 오르간 윗부분: 금빛 파이프 + 나무 몸통 */}
      <Box3 x={20} y={150} w={250} h={160} d={24} c="#8a2a3a" tex="wood" />
      {Array.from({ length: 13 }, (_, i) => { const hh = 120 - Math.abs(i - 6) * 9; return <g key={i}><rect x={30 + i * 18} y={150 - hh} width="13" height={hh + 10} rx="6" fill="#d8b050" stroke="#7a5a18" strokeWidth="1" /><rect x={32 + i * 18} y={150 - hh} width="4" height={hh} rx="2" fill="#fff6c8" opacity=".55" /></g>; })}
      {/* 보면대 */}
      <Box3 x={64} y={226} w={162} h={10} d={10} c="#c8a040" tex="brush" wear={false} />
      <Hot label="악보" onClick={() => { buzz('tap'); api.give('p3_sheet'); }}>
        <rect x="76" y="132" width="140" height="100" fill="#000" opacity=".4" transform="translate(4 5)" />
        <rect x="76" y="132" width="140" height="100" fill="#f4efe0" /><rect x="76" y="132" width="140" height="100" fill="url(#zk-paper)" />
        {[160, 172, 184, 196, 208].map((y) => <rect key={y} x="86" y={y} width="120" height="1.2" fill="#5a4e3a" />)}
        {[0, 1, 2, 3, 4, 5].map((i) => <circle key={i} cx={98 + i * 19} cy={[190, 176, 202, 184, 176, 190][i]} r="5" fill={['#f6c632', '#3c6fd8', '#f08ab8', '#f08ab8', '#3c6fd8', '#f6c632'][i]} stroke="#3a2a18" strokeWidth=".8" />)}
        <T x={146} y={150} s={10} c="#3a2a18">♪ 랜디의 노래</T>
      </Hot>
    </DocPick>
  );
}

// ═══ 오르간: 말 몸 색 건반 여섯. 악보대로 여섯 음을 치고 [연주]면 운전실 열쇠가 떨어진다 ═══
export function P3Organ({ api }) {
  const done = api.flag('p3.organ');
  const [seq, setSeq] = useState([]);
  const [rat, rattle] = useRattle();
  const busy = useBusy();
  const press = (k) => {
    if (done || !busy(140)) return;
    note(k.f); buzz('tap', 'tick');
    if (seq.length < SHEET.length) setSeq([...seq, k.id]);
  };
  const play = () => {
    if (done || !busy(400)) return;
    if (api.check('p3.organ', seq)) { api.set('p3.organ'); sfx('box'); won(api); } else { setSeq([]); rattle(); }
  };
  const body = Object.fromEntries(HORSES.map((h) => [h.id, h.body]));
  return (
    <Col gap={10}>
      <Shake n={rat}>
        <Z vb="0 0 300 280" h="42vh">
          <R3 fy={250} />
          <Ground cx={150} cy={262} rx={130} ry={12} />
          <Box3 x={34} y={40} w={222} h={218} d={24} c="#8a2a3a" tex="wood">
            <path d="M40 40 q105 -36 210 0" fill="#6a1a2a" stroke="#ffd84d" strokeWidth="4" />
            {Array.from({ length: 11 }, (_, i) => { const hh = 112 - Math.abs(i - 5) * 8; return <g key={i}><rect x={50 + i * 18.6} y={160 - hh} width="13" height={hh} rx="6" fill="#d8b050" stroke="#7a5a18" strokeWidth="1" /><rect x={52 + i * 18.6} y={160 - hh} width="4" height={hh - 4} rx="2" fill="#fff6c8" opacity=".55" /></g>; })}
            <Recess x={48} y={176} w={194} h={30} rx={4} c="#2a1418" />
            {Array.from({ length: 6 }, (_, i) => <circle key={i} cx={70 + i * 30} cy="191" r="8" fill={seq[i] ? body[seq[i]] : '#3a2a2e'} stroke="#000" strokeWidth="1" />)}
            <rect x="40" y="214" width="210" height="6" fill="#ffd84d" opacity=".7" />
          </Box3>
          {done && <Item id="p3_key" x={150} y={240} s={44} api={api} />}
          <Vig />
        </Z>
      </Shake>
      <Box sx={{ display: 'flex', gap: '4px', p: '8px', borderRadius: '8px', bgcolor: '#3a1a22', boxShadow: '0 6px 0 rgba(0,0,0,.5)' }}>
        {ORGAN.map((k) => (
          <Box key={k.id} component="button" type="button" aria-label="건반" onClick={() => press(k)}
            sx={{ width: 46, height: 96, borderRadius: '4px 4px 8px 8px', border: '2px solid #1a0c10', bgcolor: body[k.id], cursor: 'pointer', boxShadow: 'inset 0 -10px 0 rgba(0,0,0,.25), 0 4px 0 #120608', WebkitTapHighlightColor: 'transparent', '&:active': { transform: 'translateY(3px)', boxShadow: 'inset 0 -6px 0 rgba(0,0,0,.25), 0 1px 0 #120608' } }} />
        ))}
      </Box>
      {!done && (
        <Box sx={{ display: 'flex', gap: '12px', mt: '6px' }}>
          <Btn label="친 음 지우기" c="#6a5a68" dis={!seq.length} onClick={() => { buzz('tap', 'tick'); setSeq([]); }}>지우기</Btn>
          <Btn label="연주 마치기" c="#2a9a5a" w={130} onClick={play}>연주</Btn>
        </Box>
      )}
    </Col>
  );
}

// ═══ 운전실: 열쇠로 문을 열고, ◀ ▶로 회전목마를 돌려 탑승구에 설 말을 고른 뒤 정지 ═══
export function P3Booth({ api }) {
  const open = api.flag('p3.booth'), stopped = api.flag('p3.stopped');
  const pos = Number(api.val('p3.pos') ?? 0);
  const [rat, rattle] = useRattle();
  const busy = useBusy();
  if (!open) {
    const tap = () => { if (!busy(450)) return; if (api.useSel('p3_key')) { api.take('p3_key'); api.set('p3.booth'); won(api); } else rattle(); };
    return (
      <Col>
        <Shake n={rat}>
          <Z vb={VB} h={H}>
            <R3 fy={330} />
            <Ground cx={150} cy={362} rx={120} ry={14} />
            <Box3 x={54} y={30} w={180} h={326} d={36} c="#3a7a9a" tex="brush">
              <rect x="66" y="42" width="156" height="34" rx="4" fill="#fff4c8" /><rect x="66" y="42" width="156" height="34" rx="4" fill="url(#zk-lv)" />
              <T x={144} y={66} s={18} c="#2a4a6a" w={900}>운전실</T>
              <Recess x={72} y={92} w={144} h={96} c="#0e1820" />
              <rect x="72" y="92" width="144" height="96" fill="url(#zk-glass)" />
              <path d="M80 100 l40 80 M110 100 l30 60" stroke="#fff" strokeOpacity=".12" strokeWidth="8" />
              <rect x="72" y="204" width="144" height="140" fill="#2f6a88" stroke={shade('#3a7a9a', 0.5)} strokeWidth="2" />
              {[220, 280].map((y) => <rect key={y} x="84" y={y} width="120" height="48" rx="3" fill="none" stroke={shade('#3a7a9a', 0.6)} strokeWidth="2" />)}
              <Hot label="문 손잡이" onClick={tap}>
                <rect x="174" y="250" width="36" height="66" fill="transparent" />
                <rect x="186" y="258" width="18" height="44" rx="4" fill="#c8a040" stroke="#6a4a10" /><rect x="188" y="260" width="5" height="40" rx="2" fill="#fff" opacity=".35" />
                <circle cx="195" cy="290" r="4" fill="#2a1a10" /><path d="M195 292 v6" stroke="#2a1a10" strokeWidth="2.4" />
              </Hot>
            </Box3>
            <Vig />
          </Z>
        </Shake>
      </Col>
    );
  }
  const turn = (d) => { if (stopped) return; buzz('tap', 'tick'); api.set('p3.pos', (pos + d + HORSES.length) % HORSES.length); };
  const stop = () => {
    if (stopped || !busy(700)) return;
    if (api.check('p3.stop', HORSES[pos].id)) { api.set('p3.stopped'); won(api); }
    else { rattle(); sfx('box'); api.scare(); }
  };
  const h = HORSES[pos], L = HORSES[(pos + 5) % 6], R = HORSES[(pos + 1) % 6];
  return (
    <Col gap={10}>
      <Shake n={rat}>
        <Z vb="0 0 300 260" h="46vh">
          <rect x="-40" y="-40" width="380" height="340" fill="#1a2a34" /><rect x="-40" y="-40" width="380" height="340" fill="url(#zk-brush)" opacity=".4" />
          {/* 창 너머 탑승구 */}
          <rect x="22" y="8" width="256" height="160" rx="8" fill="#120c22" stroke="#5a8aa8" strokeWidth="7" />
          <path d="M30 26 q120 -22 240 0" stroke="#e0457a" strokeWidth="10" fill="none" />
          <g opacity=".55"><CarouselHorse h={L} x={66} y={118} s={0.95} reduce /></g>
          <g opacity=".55"><CarouselHorse h={R} x={234} y={118} s={0.95} reduce /></g>
          <CarouselHorse h={h} x={150} y={116} s={1.6} reduce ribbon={stopped} />
          <path d="M124 158 h52" stroke="#ffd84d" strokeWidth="4" /><path d="M118 164 l32 -8 l32 8" stroke="#ffd84d" strokeWidth="2" fill="none" />
          <rect x="22" y="8" width="256" height="160" rx="8" fill="url(#zk-glass)" />
          {/* 콘솔(윗면이 보이는 입체 판) */}
          <Box3 x={14} y={190} w={262} h={60} d={22} c="#5a6a72" tex="brush" wear={false}>
            {HORSES.map((x, i) => <circle key={x.id} cx={96 + i * 24} cy="220" r="7.4" fill={x.body} stroke={i === pos ? '#fff' : '#222'} strokeWidth={i === pos ? 3 : 1} />)}
            <circle cx="48" cy="220" r="18" fill={stopped ? '#3ad86a' : '#d8343a'} stroke="#222" strokeWidth="3" /><ellipse cx="42" cy="213" rx="6" ry="4" fill="#fff" opacity=".4" />
          </Box3>
        </Z>
      </Shake>
      <Box sx={{ display: 'flex', gap: '10px' }}>
        <Btn label="왼쪽으로 돌리기" c="#3a6aa8" dis={stopped} onClick={() => turn(-1)}>◀</Btn>
        <Btn label="정지" c="#c2304a" w={96} dis={stopped} onClick={stop}>STOP</Btn>
        <Btn label="오른쪽으로 돌리기" c="#3a6aa8" dis={stopped} onClick={() => turn(1)}>▶</Btn>
      </Box>
    </Col>
  );
}

// ═══ 풍선 수레(크림 지붕·분홍 줄무늬). 풍선은 하나씩 터진다 ═══
const BAL = [['g', 122, 174, '#3fa063'], ['p', 182, 178, '#f08ab8'], ['민지', 82, 92], ['준호', 150, 64], ['서아', 220, 96]];
export function P3Cart({ api }) {
  const [pop, setPop] = useState([]);
  const got = useRef([]);
  const tap = (k) => {
    if (got.current.includes(k)) return;
    got.current = [...got.current, k]; setPop(got.current);
    sfx('pop'); api.quake();
    if (got.current.length === 3) { api.scare(); sfx('laugh'); }
  };
  return (
    <Col>
      <Z vb={VB} h={H}>
        <RandyDefs />
        <R3 fy={300} />
        <Ground cx={150} cy={360} rx={120} ry={14} />
        {/* 수레 */}
        <Box3 x={50} y={216} w={190} h={120} d={34} c="#f6eadc" tex="none" topTex="none">
          {Array.from({ length: 9 }, (_, i) => <rect key={i} x={54 + i * 21} y="226" width="11" height="110" fill="#e86a9a" opacity=".9" />)}
          <rect x="50" y="216" width="190" height="12" fill="#fff4dc" />
        </Box3>
        <path d="M60 216 l-10 -18 h194 l-6 18z" fill="#fff8e0" stroke="#b8a07a" />
        {[80, 214].map((x) => <g key={x}><circle cx={x} cy="346" r="15" fill="#2a2a2a" /><circle cx={x} cy="346" r="6" fill="#888" /></g>)}
        {/* 풍선 */}
        {BAL.map(([n, x, y, c]) => { const col = c || KIDS[n], kid = !c; return pop.includes(n) ? (
          <g key={n}><path d={`M${x} ${y + 28} q-7 10 -2 14 q9 -2 4 -14z`} fill={col} /><path d={`M${x} ${y + 36} Q${x - 10} 170 146 206`} stroke="#ccc" fill="none" /></g>
        ) : (
          <Hot key={n} label="풍선" onClick={() => tap(n)}>
            <path d={`M${x} ${y + 30} Q${x - 10} 170 146 206`} stroke="#ccc" fill="none" />
            <ellipse cx={x} cy={y} rx="25" ry="31" fill={col} /><ellipse cx={x} cy={y} rx="25" ry="31" fill="url(#zk-lh)" opacity=".5" />
            <ellipse cx={x - 9} cy={y - 12} rx="6" ry="9" fill="#fff" opacity=".4" />
            <path d={`M${x - 3} ${y + 30} h6 l-3 4z`} fill={shade(col, 0.6)} />
            {kid && <g><rect x={x - 17} y={y + 38} width="34" height="16" rx="3" fill="#fff" stroke="#999" /><T x={x} y={y + 50} s={10} c="#333" f={kidFont}>{n}</T></g>}
          </Hot>
        ); })}
        {pop.length >= 3 && <g opacity=".5" transform="translate(212 150) scale(.42)"><Randy red /></g>}
        <Vig />
      </Z>
    </Col>
  );
}

// ═══ 맨홀: 밸브 손잡이를 끼우고 세 번 돌리면 열린다(위에서 내려다봄) ═══
export function P3Hatch({ api }) {
  const valve = api.flag('p3.valve'), exit = api.flag('p3.exit');
  const [rat, rattle] = useRattle();
  const [spin, setSpin] = useState(0);
  const busy = useBusy();
  const tap = () => {
    if (exit || !busy(350)) return;
    if (!valve) { if (api.useSel('p3_wheel')) { api.take('p3_wheel'); api.set('p3.valve'); buzz('good'); } else rattle(); return; }
    buzz('tap', 'tick'); const n = spin + 1; setSpin(n); if (n >= 3) { api.set('p3.exit'); won(api); }
  };
  return (
    <Col>
      <Shake n={rat}>
        <Z vb={VBS} h={HS}>
          <Floor fy={-40} kind="plank" />
          <Hot label="맨홀" onClick={tap}>
            <ellipse cx="150" cy="156" rx="140" ry="104" fill="#000" opacity=".5" />
            {exit ? <g><ellipse cx="150" cy="150" rx="124" ry="90" fill="#050404" /><ellipse cx="150" cy="150" rx="124" ry="90" fill="url(#zk-in)" /></g>
              : <g><ellipse cx="150" cy="156" rx="130" ry="96" fill="#2e3234" /><ellipse cx="150" cy="148" rx="130" ry="96" fill="#5a5e60" /><ellipse cx="150" cy="148" rx="130" ry="96" fill="url(#zk-metal)" opacity=".55" /><ellipse cx="150" cy="148" rx="130" ry="96" fill="url(#zk-rust)" opacity=".35" />
                {Array.from({ length: 6 }, (_, i) => <ellipse key={i} cx="150" cy="148" rx={118 - i * 17} ry={86 - i * 12} fill="none" stroke="#3a3e40" strokeWidth="2.4" />)}
                <T x={150} y={104} s={14} c="#2a2e30" w={900}>기계실</T>
                <circle cx="150" cy="156" r="10" fill="#2a2a2a" />
                {valve && <g transform={`rotate(${spin * 60} 150 156)`}><circle cx="150" cy="156" r="36" fill="none" stroke="#7a1a1a" strokeWidth="10" /><circle cx="150" cy="154" r="36" fill="none" stroke="#c22a2a" strokeWidth="8" /><path d="M150 120 v72 M114 156 h72" stroke="#c22a2a" strokeWidth="7" /><circle cx="150" cy="156" r="10" fill="#7a1a1a" /></g>}
              </g>}
          </Hot>
          <Vig />
        </Z>
      </Shake>
    </Col>
  );
}
