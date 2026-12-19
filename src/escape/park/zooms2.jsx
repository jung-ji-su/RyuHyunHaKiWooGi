// 부리부리랜드 확대 화면 3·4방(2026-12-19). 정답 판정은 api.check만, 화면 설명 글 없음(간판·라벨 글씨만).
// 3방 장치: 말 머리 악보 → 색 건반 오르간 · 운전실 회전 콘솔(멈출 말 고르기) · 안장 속 밸브 → 맨홀
// 4방 장치: 거꾸로 달린 명판 → 다이얼 세 개 공구함 · 톱니 끼우기(크기가 맞아야 돈다) · 차단기(정비 일지 규칙)
import { useState } from 'react';
import { Box } from '@mui/material';
import { font, kidFont } from '../style';
import { Box3, Ground } from '../horror/zoomKit';
import { HORSES, ORGAN, KIDS, GEARS, SWITCHES, PLATE } from './data';
import { Randy, RandyDefs, Gear } from './art';
import { CarouselHorse } from './scenes';
import { ItemView } from './views';
import { Z, Hot, Col, Shake, T, Btn, Item } from './zbits';
import { useRattle, useSeen } from './zhooks';
import { buzz, sfx, note } from '../fx';

const won = (api) => { buzz('good'); api.quake(); };
function DocPick({ api, id, children, vb, h }) {
  if (api.has(id)) return <ItemView id={id} />;
  return <Col><Z vb={vb} h={h}>{children}</Z></Col>;
}
const Night = ({ y1 = 200 }) => (
  <g pointerEvents="none">
    <rect x="-30" y="-20" width="360" height={y1 + 20} fill="#120c22" />
    {Array.from({ length: 22 }, (_, i) => <circle key={i} cx={(i * 53) % 330 - 15} cy={(i * 29) % y1} r={i % 4 ? 0.8 : 1.4} fill="#fff" opacity=".6" />)}
  </g>
);
const Planks = ({ y = 190, c = '#4a3020' }) => (
  <g pointerEvents="none"><rect x="-30" y={y} width="360" height="100" fill={c} /><rect x="-30" y={y} width="360" height="100" fill="url(#zk-wood)" />{[0, 1, 2, 3].map((k) => <rect key={k} x="-30" y={y + 6 + k * 22} width="360" height="1.2" fill="#000" opacity=".45" />)}</g>
);
const Concrete = ({ y1 = 190 }) => (
  <g pointerEvents="none">
    <rect x="-30" y="-20" width="360" height={y1 + 20} fill="#3a3e3a" />
    {Array.from({ length: 6 }, (_, r) => Array.from({ length: 8 }, (_, c) => <rect key={`${r}${c}`} x={-30 + c * 46 + (r % 2) * 23} y={-20 + r * 34} width="44" height="32" fill="#454a45" stroke="#2e322e" />))}
    <rect x="-30" y="-20" width="360" height={y1 + 20} fill="url(#zk-grime)" />
    <rect x="-30" y={y1} width="360" height="100" fill="#2a2c2a" />
  </g>
);

// ═══════════════ 3방: 회전목마 ═══════════════
export function P3Carousel({ api }) {
  useSeen(api, 'p3.seenHorses');
  const stopped = api.flag('p3.stopped');
  const pos = Number(api.val('p3.pos') ?? 0);
  const [bob, setBob] = useState(-1);
  if (stopped) {
    const h = HORSES[pos];
    return (
      <Col>
        <Z vb="0 0 300 250">
          <Night y1={180} /><Planks y={180} />
          <Ground cx={150} cy={226} rx={110} ry={10} />
          <CarouselHorse h={h} x={150} y={150} s={2.6} open ribbon reduce />
          <Item id="p3_wheel" x={148} y={110} s={40} api={api} />
        </Z>
      </Col>
    );
  }
  return (
    <Col>
      <Z vb="0 0 300 270" h="58vh">
        <Night y1={250} />
        <path d="M-10 18 q160 -40 320 0 v14 q-160 -36 -320 0z" fill="#e0457a" />
        {Array.from({ length: 12 }, (_, i) => <circle key={i} cx={-4 + i * 28} cy={22 - Math.sin((i / 11) * Math.PI) * 14} r="3" fill={i % 2 ? '#ffd84d' : '#fff4c8'} />)}
        {HORSES.map((h, i) => { const x = 56 + (i % 3) * 94, y = 104 + Math.floor(i / 3) * 112; return (
          <Hot key={h.id} label="목마" onClick={() => { setBob(i); buzz('tap'); sfx('tick'); }}>
            <rect x={x - 46} y={y - 66} width="92" height="104" fill="transparent" />
            <ellipse cx={x} cy={y + 34} rx="34" ry="5" fill="#000" opacity=".45" />
            <g style={bob === i && !api.reduce ? { animation: 'escTremble .2s linear 3' } : undefined}><CarouselHorse h={h} x={x} y={y} s={1.5} reduce /></g>
          </Hot>
        ); })}
      </Z>
    </Col>
  );
}

export function P3Bench({ api }) {
  return (
    <DocPick api={api} id="p3_drawing">
      <Night y1={160} /><Planks y={160} />
      <Ground cx={150} cy={222} rx={130} ry={10} />
      <Box3 x={30} y={140} w={240} h={22} d={30} c="#7a4a2a" tex="wood" />
      {[46, 246].map((x) => <rect key={x} x={x} y="162" width="10" height="56" fill="#3a2414" />)}
      <rect x="30" y="80" width="240" height="14" rx="3" fill="#7a4a2a" /><rect x="30" y="104" width="240" height="14" rx="3" fill="#6a3e22" />
      <Hot label="서아의 그림" onClick={() => { buzz('tap'); api.give('p3_drawing'); }}>
        <rect x="112" y="118" width="70" height="52" fill="#000" opacity=".35" transform="rotate(-6 147 144) translate(3 4)" />
        <rect x="112" y="118" width="70" height="52" fill="#fbf6e8" transform="rotate(-6 147 144)" />
        <g transform="rotate(-6 147 144)"><path d="M124 156 q2 -18 18 -18 q16 0 18 10 M130 158 v6 M154 156 v6" stroke="#6a6a6a" strokeWidth="2.4" fill="none" /><path d="M156 136 q-4 -8 4 -10" stroke="#f6c632" strokeWidth="3.4" fill="none" /></g>
      </Hot>
      <path d="M222 124 l-10 -8 v16z M222 124 l10 -8 v16z" fill={KIDS.서아} stroke="#8a6a10" />
    </DocPick>
  );
}

export function P3Sheet({ api }) {
  return (
    <DocPick api={api} id="p3_sheet">
      <Night y1={190} /><Planks y={190} />
      <Ground cx={150} cy={236} rx={50} ry={8} />
      <path d="M150 236 v-120 M120 236 l30 -30 l30 30" stroke="#2a2a2a" strokeWidth="4" fill="none" />
      <path d="M86 70 h128 v60 h-128z" fill="#2a2a2a" />
      <Hot label="악보" onClick={() => { buzz('tap'); api.give('p3_sheet'); }}>
        <rect x="94" y="40" width="112" height="84" fill="#f4efe0" />
        {[60, 70, 80, 90, 100].map((y) => <rect key={y} x="102" y={y} width="96" height="1" fill="#5a4e3a" />)}
        {[0, 1, 2, 3, 4, 5].map((i) => <circle key={i} cx={112 + i * 15} cy={[86, 74, 96, 80, 74, 86][i]} r="4" fill={['#f6c632', '#3c6fd8', '#f08ab8', '#f08ab8', '#3c6fd8', '#f6c632'][i]} />)}
        <T x={150} y={54} s={8} c="#3a2a18">♪ 랜디의 노래</T>
      </Hot>
    </DocPick>
  );
}

// 오르간: 말 몸 색 건반 여섯. 악보대로 여섯 음을 치면 운전실 열쇠가 떨어진다
export function P3Organ({ api }) {
  const done = api.flag('p3.organ');
  const [seq, setSeq] = useState([]);
  const [rat, rattle] = useRattle();
  const press = (k) => {
    if (done) return;
    note(k.f); buzz('tap', 'tick');
    const s = [...seq, k.id];
    if (s.length < 6) { setSeq(s); return; }
    if (api.check('p3.organ', s)) { setSeq(s); api.set('p3.organ'); sfx('box'); won(api); } else { setSeq([]); setTimeout(rattle, 250); }
  };
  const body = Object.fromEntries(HORSES.map((h) => [h.id, h.body]));
  return (
    <Col gap={10}>
      <Shake n={rat}>
        <Z vb="0 0 300 220" h="38vh">
          <Night y1={200} />
          <Box3 x={40} y={20} w={220} h={190} d={22} c="#8a2a3a" tex="wood">
            {Array.from({ length: 11 }, (_, i) => <g key={i}><rect x={58 + i * 17} y={34 + Math.abs(i - 5) * 6} width="12" height={110 - Math.abs(i - 5) * 6} rx="6" fill="#e8c060" /><rect x={58 + i * 17} y={34 + Math.abs(i - 5) * 6} width="4" height={110 - Math.abs(i - 5) * 6} rx="2" fill="#fff6c8" opacity=".6" /></g>)}
            <path d="M50 30 q100 -30 200 0" stroke="#ffd84d" strokeWidth="4" fill="none" />
            <rect x="54" y="152" width="192" height="26" rx="4" fill="#2a1418" />
            {Array.from({ length: 6 }, (_, i) => <circle key={i} cx={76 + i * 30} cy="165" r="7" fill={seq[i] ? body[seq[i]] : '#3a2a2e'} stroke="#000" strokeWidth="1" />)}
          </Box3>
          {done && <Item id="p3_key" x={150} y={196} s={42} api={api} />}
        </Z>
      </Shake>
      <Box sx={{ display: 'flex', gap: '4px', p: '8px', borderRadius: '8px', bgcolor: '#3a1a22', boxShadow: '0 6px 0 rgba(0,0,0,.5)' }}>
        {ORGAN.map((k) => (
          <Box key={k.id} component="button" type="button" aria-label="건반" onClick={() => press(k)}
            sx={{ width: 46, height: 96, borderRadius: '4px 4px 8px 8px', border: '2px solid #1a0c10', bgcolor: body[k.id], cursor: 'pointer', boxShadow: 'inset 0 -10px 0 rgba(0,0,0,.25), 0 4px 0 #120608', WebkitTapHighlightColor: 'transparent', '&:active': { transform: 'translateY(3px)', boxShadow: 'inset 0 -6px 0 rgba(0,0,0,.25), 0 1px 0 #120608' } }} />
        ))}
      </Box>
    </Col>
  );
}

// 운전실: 열쇠로 문을 열고, ◀ ▶로 회전목마를 돌려 탑승구에 설 말을 고른 뒤 정지 레버
export function P3Booth({ api }) {
  const open = api.flag('p3.booth'), stopped = api.flag('p3.stopped');
  const pos = Number(api.val('p3.pos') ?? 0);
  const [rat, rattle] = useRattle();
  if (!open) {
    const tap = () => { if (api.useSel('p3_key')) { api.take('p3_key'); api.set('p3.booth'); won(api); } else rattle(); };
    return (
      <Col>
        <Shake n={rat}>
          <Z vb="0 0 300 250">
            <Night y1={240} />
            <Box3 x={70} y={10} w={160} h={236} d={20} c="#3a7a9a" tex="metal">
              <rect x="80" y="20" width="140" height="26" rx="3" fill="#fff4c8" /><T x={150} y={39} s={15} c="#2a4a6a" w={900}>운전실</T>
              <rect x="92" y="58" width="116" height="80" fill="#14202a" /><rect x="92" y="58" width="116" height="80" fill="url(#zk-glass)" />
              <Hot label="문 손잡이" onClick={tap}><rect x="186" y="150" width="20" height="40" rx="4" fill="#c8a040" /><circle cx="196" cy="178" r="4" fill="#2a1a10" /><path d="M196 180 v6" stroke="#2a1a10" strokeWidth="2.4" /></Hot>
            </Box3>
          </Z>
        </Shake>
      </Col>
    );
  }
  const turn = (d) => { if (stopped) return; buzz('tap', 'tick'); api.set('p3.pos', (pos + d + HORSES.length) % HORSES.length); };
  const stop = () => {
    if (stopped) return;
    if (api.check('p3.stop', HORSES[pos].id)) { api.set('p3.stopped'); won(api); }
    else { rattle(); sfx('box'); api.scare(); }
  };
  const h = HORSES[pos], L = HORSES[(pos + 5) % 6], R = HORSES[(pos + 1) % 6];
  return (
    <Col gap={10}>
      <Shake n={rat}>
        <Z vb="0 0 300 230" h="44vh">
          <rect x="-30" y="-20" width="360" height="270" fill="#1a2a34" />
          {/* 창 너머 탑승구 */}
          <rect x="30" y="10" width="240" height="150" rx="8" fill="#120c22" stroke="#5a8aa8" strokeWidth="6" />
          <path d="M40 26 q110 -20 220 0" stroke="#e0457a" strokeWidth="8" fill="none" />
          <g opacity=".55"><CarouselHorse h={L} x={70} y={112} s={0.9} reduce /></g>
          <g opacity=".55"><CarouselHorse h={R} x={230} y={112} s={0.9} reduce /></g>
          <CarouselHorse h={h} x={150} y={110} s={1.5} reduce ribbon={stopped} />
          <path d="M126 150 h48" stroke="#ffd84d" strokeWidth="4" /><path d="M120 156 l30 -8 l30 8" stroke="#ffd84d" strokeWidth="2" fill="none" />
          <rect x="30" y="10" width="240" height="150" rx="8" fill="url(#zk-glass)" />
          {/* 콘솔 */}
          <rect x="20" y="170" width="260" height="56" rx="8" fill="#5a6a72" /><rect x="20" y="170" width="260" height="56" rx="8" fill="url(#zk-metal)" opacity=".5" />
          {HORSES.map((x, i) => <circle key={x.id} cx={98 + i * 21} cy="198" r="6.4" fill={x.body} stroke={i === pos ? '#fff' : '#222'} strokeWidth={i === pos ? 3 : 1} />)}
          <circle cx="52" cy="198" r="16" fill={stopped ? '#3ad86a' : '#d8343a'} stroke="#222" strokeWidth="3" />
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

export function P3Cart({ api }) {
  const [pop, setPop] = useState([]);
  const tap = (k) => { if (pop.includes(k)) return; sfx('pop'); api.quake(); setPop((p) => [...p, k]); if (pop.length === 2) { api.scare(); sfx('laugh'); } };
  const B = [['민지', 90, 60], ['준호', 150, 40], ['서아', 210, 64]];
  return (
    <Col>
      <Z vb="0 0 300 260">
        <RandyDefs />
        <Night y1={200} /><Planks y={200} />
        <Ground cx={150} cy={246} rx={90} ry={10} />
        <Box3 x={80} y={170} w={140} h={66} d={26} c="#f2e0ec" tex="metal">{Array.from({ length: 7 }, (_, i) => <rect key={i} x={84 + i * 20} y="172" width="10" height="62" fill="#e0457a" opacity=".85" />)}</Box3>
        <circle cx="104" cy="244" r="10" fill="#2a2a2a" /><circle cx="196" cy="244" r="10" fill="#2a2a2a" />
        {B.map(([n, x, y]) => pop.includes(n) ? (
          <g key={n}><path d={`M${x} ${y + 22} q-6 8 -2 12 q8 -2 4 -12z`} fill={KIDS[n]} /><path d={`M${x} ${y + 30} Q${x - 10} 120 150 170`} stroke="#ccc" fill="none" /></g>
        ) : (
          <Hot key={n} label="풍선" onClick={() => tap(n)}>
            <path d={`M${x} ${y + 26} Q${x - 10} 120 150 170`} stroke="#ccc" fill="none" />
            <ellipse cx={x} cy={y} rx="22" ry="27" fill={KIDS[n]} /><ellipse cx={x - 8} cy={y - 10} rx="5" ry="8" fill="#fff" opacity=".35" />
            <rect x={x - 14} y={y + 30} width="28" height="14" rx="3" fill="#fff" /><T x={x} y={y + 41} s={9} c="#333" f={kidFont}>{n}</T>
          </Hot>
        ))}
        {pop.length >= 3 && <g opacity=".5" transform="translate(206 120) scale(.4)"><Randy red /></g>}
      </Z>
    </Col>
  );
}

// 맨홀: 밸브 손잡이를 끼우고 돌리면 열린다
export function P3Hatch({ api }) {
  const valve = api.flag('p3.valve'), exit = api.flag('p3.exit');
  const [rat, rattle] = useRattle();
  const [spin, setSpin] = useState(0);
  const tap = () => {
    if (exit) return;
    if (!valve) { if (api.useSel('p3_wheel')) { api.take('p3_wheel'); api.set('p3.valve'); buzz('good'); } else rattle(); return; }
    buzz('tap', 'tick'); const n = spin + 1; setSpin(n); if (n >= 3) { api.set('p3.exit'); won(api); }
  };
  return (
    <Col>
      <Shake n={rat}>
        <Z vb="0 0 300 230">
          <Planks y={-20} c="#3a2618" />
          <Hot label="맨홀" onClick={tap}>
            <ellipse cx="150" cy="120" rx="118" ry="80" fill="#000" opacity=".5" />
            {exit ? <ellipse cx="150" cy="116" rx="104" ry="70" fill="#050404" />
              : <g><ellipse cx="150" cy="116" rx="108" ry="72" fill="#5a5e60" /><ellipse cx="150" cy="116" rx="108" ry="72" fill="url(#zk-metal)" opacity=".5" />
                {Array.from({ length: 6 }, (_, i) => <ellipse key={i} cx="150" cy="116" rx={98 - i * 14} ry={64 - i * 9} fill="none" stroke="#3a3e40" strokeWidth="2" />)}
                <T x={150} y={84} s={12} c="#2a2e30" w={900}>기계실</T>
                <circle cx="150" cy="122" r="8" fill="#2a2a2a" />
                {valve && <g transform={`rotate(${spin * 60} 150 122)`}><circle cx="150" cy="122" r="30" fill="none" stroke="#c22a2a" strokeWidth="8" /><path d="M150 92 v60 M120 122 h60" stroke="#c22a2a" strokeWidth="6" /><circle cx="150" cy="122" r="8" fill="#7a1a1a" /></g>}
              </g>}
          </Hot>
        </Z>
      </Shake>
    </Col>
  );
}

// ═══════════════ 4방: 지하 기계실 ═══════════════
export function P4Log({ api }) {
  return (
    <DocPick api={api} id="p4_log">
      <Concrete y1={170} />
      <Box3 x={40} y={160} w={220} h={16} d={34} c="#6a4a30" tex="wood" />
      <Ground cx={150} cy={170} rx={90} ry={6} />
      <Hot label="정비 일지" onClick={() => { buzz('tap'); api.give('p4_log'); }}>
        <rect x="104" y="80" width="80" height="96" rx="4" fill="#7b5a3a" transform="rotate(-8 144 128)" />
        <g transform="rotate(-8 144 128)"><rect x="110" y="92" width="68" height="80" fill="#eef0e8" /><rect x="128" y="74" width="32" height="14" rx="3" fill="#aaa" />{[104, 116, 128, 140, 152].map((y) => <rect key={y} x="116" y={y} width="54" height="2" fill="#556" />)}</g>
      </Hot>
      <path d="M210 150 v-24" stroke="#eee" strokeWidth="6" /><path d="M210 124 q-3 -6 0 -10 q3 4 0 10" fill="#ffb84d" />
    </DocPick>
  );
}

export function P4Boiler({ api }) {
  useSeen(api, 'p4.seenPlate');
  const [n, setN] = useState(0);
  return (
    <Col>
      <Z vb="0 0 300 280" h="56vh">
        <Concrete y1={250} />
        <Hot label="보일러" onClick={() => { setN((v) => v + 1); sfx('door'); }}>
          <Box3 x={70} y={10} w={160} h={250} d={24} c="#9a5a3a" tex="metal">
            <circle cx="150" cy="56" r="30" fill="#e8e2d0" stroke="#2a2a2a" strokeWidth="4" />
            {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${150 + Math.cos(Math.PI + (i / 8) * Math.PI) * 24} ${56 + Math.sin(Math.PI + (i / 8) * Math.PI) * 24} l${Math.cos(Math.PI + (i / 8) * Math.PI) * 4} ${Math.sin(Math.PI + (i / 8) * Math.PI) * 4}`} stroke="#2a2a2a" strokeWidth="1.6" />)}
            <path d={`M150 56 l${-18 + (n % 3) * 14} -14`} stroke="#c22a2a" strokeWidth="3" />
            <rect x="96" y="214" width="108" height="34" rx="3" fill="#2a1a10" />
          </Box3>
        </Hot>
        {/* 거꾸로 달린 명판 */}
        <g transform="rotate(180 150 148)">
          <rect x="88" y="104" width="124" height="88" rx="4" fill="#d8cca0" stroke="#5a4a2a" strokeWidth="3" />
          {[94, 206].map((x) => [110, 186].map((y) => <circle key={`${x}${y}`} cx={x} cy={y} r="2.4" fill="#5a4a2a" />))}
          <T x={150} y={124} s={11} c="#3a2a10" w={900}>운전 기준치</T>
          {PLATE.map(([a, b], i) => <g key={a}><T x={100} y={146 + i * 18} s={12} c="#2a1a08" a="start">{a}</T><T x={200} y={146 + i * 18} s={15} c="#2a1a08" a="end" w={900}>{b}</T></g>)}
        </g>
        {n > 0 && <path d="M232 30 q20 -10 30 -30" stroke="#fff" strokeWidth="8" strokeLinecap="round" opacity=".25" fill="none" />}
      </Z>
    </Col>
  );
}

// 공구함: 계기판 셋(증기·냉각수·연료) 바늘을 맞추고 걸쇠를 당긴다
export function P4Toolbox({ api }) {
  const open = api.flag('p4.toolbox');
  const [v, setV] = useState([0, 0, 0]);
  const [rat, rattle] = useRattle();
  const turn = (i) => { if (open) return; buzz('tap', 'tick'); setV((a) => a.map((x, j) => (j === i ? (x + 1) % 10 : x))); };
  const pull = () => { if (open) return; if (api.check('p4.toolbox', v.join(''))) { api.set('p4.toolbox'); won(api); } else rattle(); };
  const lbl = ['증기', '냉각수', '연료'];
  return (
    <Col gap={10}>
      <Shake n={rat}>
        <Z vb="0 0 300 240" h="44vh">
          <Concrete y1={170} />
          <Ground cx={150} cy={228} rx={130} ry={10} />
          {open ? (
            <g>
              <Box3 x={36} y={110} w={228} h={110} d={30} c="#c2302a" tex="metal" />
              <rect x="44" y="96" width="212" height="22" fill="#1a0c0a" />
              <path d="M36 96 l-8 -60 h244 l-8 60z" fill="#a8261f" /><path d="M36 96 l-8 -60 h244 l-8 60z" fill="url(#zk-metal)" opacity=".4" />
              <Item id="p4_gearL" x={150} y={100} s={60} api={api} />
            </g>
          ) : (
            <Box3 x={36} y={70} w={228} h={150} d={30} c="#c2302a" tex="metal">
              <path d="M110 64 q40 -30 80 0" stroke="#2a2a2a" strokeWidth="8" fill="none" />
              {v.map((d, i) => { const cx = 82 + i * 68, a = Math.PI * (1 - d / 9); return (
                <Hot key={i} label={`${lbl[i]} 계기판`} onClick={() => turn(i)}>
                  <circle cx={cx} cy="140" r="28" fill="#f2ecd8" stroke="#2a2a2a" strokeWidth="3" />
                  {Array.from({ length: 10 }, (_, k) => { const b = Math.PI * (1 - k / 9); return <T key={k} x={cx + Math.cos(b) * 19} y={140 - Math.sin(b) * 19 + 3} s={8.4} c="#222">{k}</T>; })}
                  <path d={`M${cx} 140 L${cx + Math.cos(a) * 18} ${140 - Math.sin(a) * 18}`} stroke="#c22a2a" strokeWidth="3" strokeLinecap="round" /><circle cx={cx} cy="140" r="3.4" fill="#222" />
                  <rect x={cx - 26} y="174" width="52" height="18" rx="3" fill="#2a2a2a" /><T x={cx} y={187} s={11} c="#f2ecd8">{lbl[i]}</T>
                </Hot>
              ); })}
              <Hot label="걸쇠" onClick={pull}><rect x="138" y="196" width="24" height="18" rx="3" fill="#c8c8c0" stroke="#333" /><rect x="146" y="200" width="8" height="10" fill="#555" /></Hot>
            </Box3>
          )}
        </Z>
      </Shake>
    </Col>
  );
}

export function P4Rats({ api }) {
  const [run, setRun] = useState(false);
  return (
    <Col>
      <Z vb="0 0 300 220">
        <Concrete y1={150} />
        <Hot label="쥐구멍" onClick={() => { if (!run) { setRun(true); api.bugs('roach'); sfx('laugh'); } else buzz('tap'); }}>
          <path d="M60 156 q20 -80 90 -76 q70 4 90 76z" fill="#060504" />
          {!run && [0, 1, 2, 3].map((k) => <g key={k}><ellipse cx={110 + k * 26} cy={120 + (k % 2) * 8} rx="2.6" ry="1.8" fill="#ff5a3a" /><ellipse cx={118 + k * 26} cy={120 + (k % 2) * 8} rx="2.6" ry="1.8" fill="#ff5a3a" /></g>)}
          {[0, 1, 2, 3, 4, 5].map((k) => <path key={k} d={`M${70 + k * 30} 160 q8 -10 16 0`} stroke="#5a4a3a" strokeWidth="3" fill="none" />)}
        </Hot>
        {run && <Item id="p4_gearS" x={150} y={140} s={44} api={api} />}
      </Z>
    </Col>
  );
}

// 걸린 랜디 탈: 주머니에 중간 톱니와 반납 대장
export function P4Costume({ api }) {
  const [n, setN] = useState(0);
  const both = api.has('p4_gearM') && api.has('p4_note');
  const pocket = () => { buzz('tap'); if (!api.has('p4_gearM') && !api.flag('p4.peg.M') && !api.flag('p4.power')) api.give('p4_gearM'); if (!api.has('p4_note')) api.give('p4_note'); };
  return (
    <Col>
      <Z vb="0 0 300 300" h="58vh">
        <RandyDefs />
        <Concrete y1={290} />
        <path d="M150 0 v20" stroke="#888" strokeWidth="3" /><path d="M120 22 q30 -14 60 0" stroke="#888" strokeWidth="4" fill="none" />
        <Hot label="랜디 탈" onClick={() => { setN((v) => v + 1); buzz('tap'); if (n === 0) { api.scare(); sfx('laugh'); } }}>
          <g transform="translate(90 10) scale(1.2 1.35)"><Randy empty red={n >= 1} /></g>
        </Hot>
        <Hot label="주머니" onClick={pocket}>
          <path d="M162 180 h40 v30 q-20 10 -40 0z" fill="#3a5aa8" stroke="#1a2a5a" strokeWidth="2" />
          {!both && <g><circle cx="182" cy="182" r="7" fill="#9aa0a2" stroke="#2a2e30" /><rect x="170" y="174" width="18" height="12" fill="#e6dcc2" transform="rotate(-14 178 180)" /></g>}
        </Hot>
      </Z>
    </Col>
  );
}

// 발전기 톱니: 손잡이 톱니 → 기둥 셋 → 발전기 톱니. 맞는 크기를 끼워야 물려 돈다
const GID = { S: 'p4_gearS', M: 'p4_gearM', L: 'p4_gearL' };
const CR = 15, GR = 17;
const PEGS = (() => {
  const steps = [[CR + GEARS.L, -20], [GEARS.L + GEARS.S, 30], [GEARS.S + GEARS.M, -40], [GEARS.M + GR, 15]];
  const out = [[56, 150]];
  for (const [d, a] of steps) { const [x, y] = out.at(-1), r = (a * Math.PI) / 180; out.push([x + Math.cos(r) * d * 1.18, y + Math.sin(r) * d * 1.18]); }
  return out;   // [손잡이, A, B, C, 발전기]
})();
export function P4Generator({ api }) {
  const power = api.flag('p4.power');
  const pegs = ['A', 'B', 'C'].map((k) => api.val(`p4.peg${k}`) || null);
  const [rat, rattle] = useRattle();
  const put = (i) => {
    if (power) return;
    const k = ['A', 'B', 'C'][i], cur = pegs[i];
    if (cur) { buzz('tap'); api.set(`p4.peg${k}`, 0); api.set(`p4.peg.${cur}`, 0); api.give(GID[cur]); return; }
    const g = Object.keys(GID).find((x) => api.sel === GID[x]);
    if (!g || !api.useSel(GID[g])) { rattle(); return; }
    api.take(GID[g]); api.set(`p4.peg${k}`, g); api.set(`p4.peg.${g}`); buzz('tap', 'tick');
  };
  const crank = () => {
    if (power) return;
    if (pegs.some((p) => !p)) { rattle(); return; }
    if (api.check('p4.gears', pegs)) { api.set('p4.power'); sfx('hum'); won(api); } else rattle();
  };
  const spin = (dir, r) => (power && !api.reduce ? { transformBox: 'fill-box', transformOrigin: 'center', animation: `pkSpin ${r / 9}s linear infinite ${dir ? 'reverse' : 'normal'}` } : undefined);
  const S = 1.18;
  return (
    <Col gap={10}>
      <style>{'@keyframes pkSpin{to{transform:rotate(360deg)}}'}</style>
      <Shake n={rat}>
        <Z vb="0 0 300 250" h="46vh">
          <rect x="-30" y="-20" width="360" height="300" fill="#2a3a2e" />
          <rect x="6" y="40" width="288" height="200" rx="10" fill="#3f6a4a" stroke="#1a2a1e" strokeWidth="4" />
          <rect x="6" y="40" width="288" height="200" rx="10" fill="url(#zk-grime)" />
          <rect x="16" y="50" width="70" height="22" rx="4" fill="#1a2a1e" /><T x={51} y={66} s={12} c="#cfe8d8" w={900}>발전기</T>
          {PEGS.slice(1, 4).map(([x, y], i) => <circle key={i} cx={x} cy={y} r="5" fill="#1a1a1a" stroke="#888" strokeWidth="2" />)}
          {/* 손잡이 톱니 */}
          <Hot label="손잡이" onClick={crank}>
            <g transform={`translate(${PEGS[0][0]} ${PEGS[0][1]}) scale(${S})`}><g style={spin(0, CR)}><Gear r={CR} teeth={11} c="#c8a040" /></g></g>
            <path d={`M${PEGS[0][0]} ${PEGS[0][1]} l-16 50`} stroke="#c8a040" strokeWidth="6" strokeLinecap="round" /><circle cx={PEGS[0][0] - 16} cy={PEGS[0][1] + 50} r="8" fill="#8a2a2a" />
          </Hot>
          {/* 발전기 톱니 */}
          <g transform={`translate(${PEGS[4][0]} ${PEGS[4][1]}) scale(${S})`}><g style={spin(1, GR)}><Gear r={GR} teeth={12} c="#c8a040" /></g></g>
          <rect x={PEGS[4][0] + 26} y={PEGS[4][1] - 30} width="40" height="60" rx="6" fill="#2a2e30" /><circle cx={PEGS[4][0] + 46} cy={PEGS[4][1] - 14} r="6" fill={power ? '#7dff9a' : '#3a2a2a'} />
          {/* 기둥에 끼운 톱니 */}
          {pegs.map((g, i) => { const [x, y] = PEGS[i + 1]; return (
            <Hot key={i} label={`${i + 1}번 기둥`} onClick={() => put(i)}>
              <circle cx={x} cy={y} r="24" fill="transparent" />
              {g && <g transform={`translate(${x} ${y}) scale(${S})`}><g style={spin(i % 2 === 0, GEARS[g])}><Gear r={GEARS[g]} teeth={Math.round(GEARS[g] / 1.4)} /></g></g>}
            </Hot>
          ); })}
        </Z>
      </Shake>
    </Col>
  );
}

// 차단기: 스위치 여섯 + 맨 아래 큰 레버(올리기)
export function P4Breaker({ api }) {
  const power = api.flag('p4.power'), gate = api.flag('p4.gate');
  const [on, setOn] = useState(() => (gate ? String(api.val('p4.sw') ?? '').split(',').filter(Boolean) : []));
  const [rat, rattle] = useRattle();
  const flip = (id) => { if (gate) return; buzz('tap', 'tick'); setOn((a) => (a.includes(id) ? a.filter((x) => x !== id) : [...a, id])); };
  const pull = () => {
    if (gate) return;
    if (!power) { rattle(); return; }
    const a = [...on].sort();
    api.set('p4.sw', a.join(','));
    if (api.check('p4.breaker', a)) { api.set('p4.gate'); won(api); return; }
    if (on.includes('carousel')) { sfx('box'); api.scare(); } else { sfx('spark'); api.quake(); }
    rattle();
    setTimeout(() => { setOn([]); api.set('p4.sw', ''); }, 500);
  };
  return (
    <Col gap={10}>
      <Shake n={rat}>
        <Box sx={{ width: 320, maxWidth: '100%', p: '12px', boxSizing: 'border-box', borderRadius: '10px', bgcolor: '#8a9294', border: '4px solid #3a4244', boxShadow: '0 10px 24px rgba(0,0,0,.6), inset 0 2px 0 rgba(255,255,255,.3)' }}>
          <Box sx={{ textAlign: 'center', bgcolor: '#ffd84d', color: '#2a2a2a', fontFamily: font, fontWeight: 900, borderRadius: '4px', py: '3px', mb: '10px' }}>배전반</Box>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
            {SWITCHES.map((s) => { const up = on.includes(s.id); const lit = gate ? up : false; return (
              <Box key={s.id} component="button" type="button" aria-label={`${s.name} 스위치${up ? ' 올림' : ''}`} aria-pressed={up} onClick={() => flip(s.id)}
                sx={{ height: 104, p: '6px 4px', border: '2px solid #3a4244', borderRadius: '6px', bgcolor: '#c8cccc', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between', WebkitTapHighlightColor: 'transparent' }}>
                <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: lit ? '#7dff9a' : '#3a2a2a', boxShadow: lit ? '0 0 8px #7dff9a' : 'none' }} />
                <Box sx={{ position: 'relative', width: 26, height: 46, borderRadius: '4px', bgcolor: '#2a302e' }}>
                  <Box sx={{ position: 'absolute', left: 4, width: 18, height: 20, borderRadius: '3px', bgcolor: '#eef0f0', top: up ? 3 : 23, transition: 'top .12s' }} />
                </Box>
                <Box sx={{ fontFamily: font, fontWeight: 800, fontSize: '0.74rem', color: '#1a1e1e', whiteSpace: 'nowrap' }}>{s.name}</Box>
              </Box>
            ); })}
          </Box>
        </Box>
      </Shake>
      <Btn label="큰 레버 올리기" c={gate ? '#2a9a5a' : '#c2302a'} w={160} dis={gate} onClick={pull}>⚡ 레버</Btn>
    </Col>
  );
}

export function P4Door({ api }) {
  const gate = api.flag('p4.gate');
  const [rat, rattle] = useRattle();
  return (
    <Col>
      <Shake n={rat}>
        <Z vb="0 0 300 260">
          <Concrete y1={250} />
          <rect x="60" y="10" width="180" height="236" fill="#1a1c1e" stroke="#5a5e60" strokeWidth="6" />
          <rect x="96" y="18" width="108" height="20" rx="3" fill="#0a0a0a" /><T x={150} y={33} s={12} c={gate ? '#7dff9a' : '#3a4a3a'} w={900}>정문 ↑</T>
          {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${74 + i * 19} 46 v194`} stroke="#6a6e70" strokeWidth="4" />)}
          {Array.from({ length: 5 }, (_, i) => <path key={i} d={`M66 ${60 + i * 44} l168 0`} stroke="#4a4e50" strokeWidth="2" />)}
          <Hot label="승강기 버튼" onClick={() => { if (gate) { api.set('p4.exit'); won(api); } else rattle(); }}>
            <rect x="246" y="110" width="34" height="60" rx="5" fill="#5a5e60" />
            <circle cx="263" cy="140" r="11" fill={gate ? '#7dff9a' : '#2a2a2a'} stroke="#222" strokeWidth="2" />
            {gate && <circle cx="263" cy="140" r="17" fill="#7dff9a" opacity=".3" />}
            <path d="M257 143 l6 -8 l6 8" stroke={gate ? '#0a3a1a' : '#555'} strokeWidth="2.4" fill="none" />
          </Hot>
        </Z>
      </Shake>
    </Col>
  );
}

