// 부리부리랜드 확대 화면 2방 거울의 집(2026-12-20 다시 그림) — 방 그림과 같은 모양·색, 세로 틀을 꽉 채운 입체 그림.
// 장치: 김 서린 거울 닦기 + 손거울로 거꾸로 글씨 읽기 · 인형뽑기 · 손전등 건전지 · 빛 반사 미로. 정답 판정은 api.check만.
// 움직이는 동안 다시 누른 건 무시한다(busy) — 연타해도 움직임이 겹쳐 쌓이지 않게.
import { useEffect, useRef, useState } from 'react';
import { kidFont } from '../style';
import { Box3, Ground } from '../horror/zoomKit';
import { BEAM } from './data';
import { Randy, RandyDefs } from './art';
import { Z, Hot, Col, Shake, T, Btn, Item } from './zbits';
import { Bg, Vig } from './zbg';
import { useRattle } from './zhooks';
import { buzz, sfx } from '../fx';
import { Box } from '@mui/material';

const won = (api) => { buzz('good'); api.quake(); };
const VB = '0 0 300 380', H = '66vh', VBS = '0 0 300 300', HS = '46vh';
// 보라 마름모 벽 + 흰·검 체크 바닥(방 그림과 같은 색)
const R2 = ({ fy = 300 }) => <Bg fy={fy} wall={{ kind: 'diamond', c: ['#2e2240', '#433358'] }} floor={{ kind: 'checker', fc: ['#cfc8dc', '#221a2c'] }} />;
const useBusy = () => { const b = useRef(false), t = useRef(null); useEffect(() => () => clearTimeout(t.current), []); return (ms, f) => { if (b.current) return false; b.current = true; t.current = setTimeout(() => { b.current = false; f?.(); }, ms); return true; }; };

// 금테 거울(앞면 금 틀은 입체, 안쪽은 거울 그라데이션)
function MirrorFrame({ x, y, w, h, wavy, fog, children, arch }) {
  const inner = arch ? `M${x + 10} ${y + h - 10} V${y + w / 2} a${w / 2 - 10} ${w / 2 - 10} 0 0 1 ${w - 20} 0 V${y + h - 10}z` : null;
  return (
    <g>
      <defs>
        <linearGradient id="z2-m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#d4dfee" /><stop offset=".4" stopColor="#7c8aa4" /><stop offset=".62" stopColor="#a8b6cc" /><stop offset="1" stopColor="#4a566c" /></linearGradient>
        <pattern id="z2-wave" width="40" height="22" patternUnits="userSpaceOnUse"><path d="M0 11 q10 -9 20 0 t20 0" stroke="#fff" strokeOpacity=".3" fill="none" strokeWidth="3" /></pattern>
        <radialGradient id="z2-fog" cx=".5" cy=".5" r=".65"><stop offset="0" stopColor="#eef3f8" stopOpacity=".92" /><stop offset="1" stopColor="#c8d4e0" stopOpacity=".7" /></radialGradient>
      </defs>
      <Box3 x={x} y={y} w={w} h={h} d={10} c="#c9a04a" tex="brush" wear={false} grime={false}>
        {arch ? <path d={inner} fill="url(#z2-m)" /> : <rect x={x + 10} y={y + 10} width={w - 20} height={h - 20} rx="4" fill="url(#z2-m)" />}
        {wavy && <rect x={x + 10} y={y + 10} width={w - 20} height={h - 20} fill="url(#z2-wave)" />}
        {children}
        {fog}
        <path d={`M${x + 18} ${y + 20} L${x + w * 0.5} ${y + h - 20}`} stroke="#fff" strokeOpacity=".16" strokeWidth="18" />
        <rect x={x + 10} y={y + 10} width={w - 20} height={h - 20} rx="4" fill="url(#zk-glass)" />
        {[[x + 5, y + 5], [x + w - 5, y + 5], [x + 5, y + h - 5], [x + w - 5, y + h - 5]].map(([a, b]) => <circle key={`${a}${b}`} cx={a} cy={b} r="3" fill="#f6dc8a" stroke="#6a4a10" strokeWidth=".8" />)}
      </Box3>
    </g>
  );
}

// ═══ 스티커 사진기(분홍 부스, 커튼, 셔터, 사진 나오는 곳) ═══
export function P2Booth({ api }) {
  const [flash, setFlash] = useState(0);
  const busy = useBusy();
  const has = api.has('p2_sticker');
  const shoot = () => { if (!busy(900)) return; setFlash((v) => v + 1); sfx('punch'); if (!has) setTimeout(() => api.give('p2_sticker'), 500); };
  return (
    <Col>
      <Z vb={VB} h={H}>
        <R2 fy={330} />
        <Ground cx={160} cy={364} rx={130} ry={14} />
        <Box3 x={40} y={20} w={200} h={340} d={40} c="#e86a9a" tex="brush">
          <rect x="52" y="32" width="176" height="40" rx="6" fill="#fff4c8" /><rect x="52" y="32" width="176" height="40" rx="6" fill="url(#zk-lv)" />
          <T x={140} y={60} s={20} c="#c2304a" w={900}>스티커 사진</T>
          {Array.from({ length: 8 }, (_, i) => <circle key={i} cx={60 + i * 23} cy="80" r="3" fill={i % 2 ? '#ffd84d' : '#8ad8ff'} />)}
          {/* 커튼 */}
          <rect x="56" y="90" width="112" height="256" fill="#2a1424" />
          {Array.from({ length: 6 }, (_, i) => <path key={i} d={`M${60 + i * 18} 90 q8 128 -2 256`} stroke="#c25a84" strokeWidth="14" fill="none" />)}
          {Array.from({ length: 6 }, (_, i) => <path key={`s${i}`} d={`M${55 + i * 18} 90 q8 128 -2 256`} stroke="#000" strokeOpacity=".25" strokeWidth="3" fill="none" />)}
          <rect x="54" y="86" width="116" height="8" rx="3" fill="#8a8e96" />
          {/* 셔터 버튼 */}
          <Hot label="셔터 버튼" onClick={shoot}>
            <circle cx="202" cy="140" r="30" fill="#000" fillOpacity="0" />
            <circle cx="202" cy="140" r="20" fill="#1a6a3a" /><circle cx="202" cy="138" r="17" fill="#3ad86a" /><ellipse cx="196" cy="132" rx="6" ry="4" fill="#fff" opacity=".55" />
          </Hot>
          {/* 사진 나오는 곳 */}
          <rect x="182" y="252" width="40" height="12" rx="2" fill="#111" />
          {has && <g><rect x="190" y="262" width="24" height="54" fill="#fff" stroke="#888" />{[268, 280, 292, 304].map((y) => <rect key={y} x="193" y={y} width="18" height="9" fill="#e8c9a8" />)}</g>}
        </Box3>
        <Vig />
      </Z>
      {flash > 0 && <Box key={flash} aria-hidden="true" sx={{ position: 'fixed', inset: 0, bgcolor: '#fff', pointerEvents: 'none', zIndex: 50, animation: 'escWin .5s ease-out both' }} />}
    </Col>
  );
}

// ═══ 웃는 거울(왼쪽 벽): 햄찌가 늘었다 줄었다. 아래 선반에 손거울 ═══
export function P2Funhouse({ api }) {
  const [n, setN] = useState(0);
  const busy = useBusy();
  const tap = () => { if (!busy(350)) return; setN((v) => v + 1); buzz('tap'); if (n === 1) { api.scare(); sfx('laugh'); } };
  const k = n % 3;
  return (
    <Col>
      <Z vb={VB} h={H}>
        <RandyDefs />
        <R2 fy={340} />
        <Hot label="일그러진 거울" onClick={tap}>
          <MirrorFrame x={50} y={10} w={200} h={290} wavy>
            {/* 거울 속 햄찌(주황, 늘어남) */}
            <g>
              <ellipse cx="150" cy={190 + k * 6} rx={34 + k * 12} ry={84 - k * 24} fill="#e8a860" />
              <ellipse cx="150" cy={200 + k * 6} rx={20 + k * 7} ry={50 - k * 14} fill="#f6e2c0" />
              <ellipse cx="150" cy={104 + k * 26} rx={26 + k * 8} ry={34 - k * 6} fill="#e8a860" />
              <circle cx={140 - k * 3} cy={100 + k * 26} r="4" fill="#222" /><circle cx={160 + k * 3} cy={100 + k * 26} r="4" fill="#222" />
              <ellipse cx="150" cy={112 + k * 26} rx="5" ry="3" fill="#c25a5a" />
              <ellipse cx={128 - k * 4} cy={76 + k * 26} rx="7" ry="9" fill="#e8a860" /><ellipse cx={172 + k * 4} cy={76 + k * 26} rx="7" ry="9" fill="#e8a860" />
            </g>
            {n >= 2 && <svg x="176" y="40" width="64" height="128" viewBox="0 0 100 200" opacity=".5"><Randy red /></svg>}
          </MirrorFrame>
        </Hot>
        {/* 선반 */}
        <Box3 x={60} y={312} w={180} h={12} d={22} c="#6a4a2a" tex="wood" />
        <Item id="p2_handmirror" x={200} y={296} s={54} api={api} />
        <Vig />
      </Z>
    </Col>
  );
}

// ═══ 김 서린 거울(오른쪽 벽): 세 번 닦으면 거꾸로 쓴 글씨, 손거울을 대면 바로 읽힌다 ═══
export function P2Fog({ api }) {
  const read = api.flag('p2.read');
  const [wipe, setWipe] = useState(api.flag('p2.wiped') ? 3 : 0);
  const busy = useBusy();
  const rub = () => {
    if (read) return;
    if (wipe >= 3) { if (api.useSel('p2_handmirror')) { api.take('p2_handmirror'); api.set('p2.read'); won(api); } else buzz('tap'); return; }
    if (!busy(220)) return;
    buzz('tap'); const n = wipe + 1; setWipe(n); if (n >= 3) api.set('p2.wiped');
  };
  const lines = ['준호는 늘', '모자랑 같은 색', '눈을 따라갔어'];
  const msg = (flip) => lines.map((l, i) => <text key={i} x={flip ? -150 : 150} y={130 + i * 46} fontSize="27" fontFamily={kidFont} fill="#b8243a" textAnchor="middle" transform={flip ? 'scale(-1 1)' : undefined} opacity={flip ? Math.min(1, wipe / 3) : 1}>{l}</text>);
  return (
    <Col>
      <Z vb={VB} h={H}>
        <R2 fy={340} />
        <Hot label="거울" onClick={rub}>
          <MirrorFrame x={30} y={20} w={240} h={290}
            fog={!read && <g opacity={1 - wipe / 3.2}><rect x="40" y="30" width="220" height="270" rx="4" fill="url(#z2-fog)" />{Array.from({ length: 22 }, (_, i) => <circle key={i} cx={52 + (i * 47) % 200} cy={44 + (i * 31) % 240} r={2 + (i % 3)} fill="#fff" opacity=".8" />)}{[60, 150, 230].map((x, i) => <path key={x} d={`M${x} ${290 - i * 8} v-${24 + i * 10}`} stroke="#fff" strokeOpacity=".6" strokeWidth="2.4" />)}</g>}>
            {read ? msg(false) : msg(true)}
            {!read && wipe > 0 && wipe < 3 && <path d={`M60 ${90 + wipe * 60} q90 -40 180 0`} stroke="#fff" strokeWidth="30" opacity=".15" fill="none" />}
          </MirrorFrame>
        </Hot>
        {read && <g transform="translate(236 300) rotate(-20)"><ellipse rx="26" ry="30" fill="#e08ab0" stroke="#8a3a5a" strokeWidth="2" /><ellipse rx="20" ry="24" fill="#cfe0f0" /><rect x="-5" y="29" width="10" height="34" rx="4" fill="#e08ab0" /></g>}
        <Vig />
      </Z>
    </Col>
  );
}

// ═══ 인형뽑기(하늘색 기계): ◀ ▶로 집게를 옮기고 ⬇로 잡기. 건전지가 섞여 있다 ═══
const PRIZE = ['pink', 'blue', 'randy', 'battery', 'yellow'];
const DOLL = { pink: '#f08ab8', blue: '#8ad8ff', yellow: '#ffd84d' };
export function P2Claw({ api }) {
  const got = api.has('p2_battery') || api.flag('p2.loaded');
  const [x, setX] = useState(0), [st, setSt] = useState('idle'), [hold, setHold] = useState(null);
  const tm = useRef([]);
  useEffect(() => () => tm.current.forEach(clearTimeout), []);
  const later = (f, ms) => tm.current.push(setTimeout(f, ms));
  const move = (d) => { if (st !== 'idle') return; buzz('tap', 'tick'); setX((v) => Math.max(0, Math.min(4, v + d))); };
  const drop = () => {
    if (st !== 'idle') return; sfx('tap'); setSt('down');
    const p = PRIZE[x];
    later(() => {
      if (p === 'battery' && !got) { setHold('battery'); setSt('up'); later(() => { setHold(null); setSt('idle'); api.give('p2_battery'); buzz('good'); }, 900); }
      else if (p === 'randy') { setHold('randy'); setSt('up'); later(() => { api.scare(); sfx('laugh'); }, 500); later(() => { setHold(null); setSt('idle'); }, 1100); }
      else { setSt('up'); later(() => setSt('idle'), 700); }
    }, 700);
  };
  const cx = 78 + x * 34, cy = st === 'down' ? 168 : 74;
  const doll = (k, px, py) => k === 'battery' ? (got ? null : <g key={k} transform={`translate(${px - 18} ${py - 14})`}><rect x="0" y="6" width="32" height="18" rx="3" fill="#2a2a2a" /><rect x="0" y="6" width="13" height="18" rx="3" fill="#e8b33a" /><rect x="32" y="11" width="4" height="8" fill="#bbb" /><rect x="2" y="8" width="28" height="4" fill="#fff" opacity=".2" /></g>)
    : k === 'randy' ? <svg key={k} x={px - 17} y={py - 30} width="34" height="40" viewBox="10 -2 80 96"><Randy body={false} /></svg>
      : <g key={k}><circle cx={px - 10} cy={py - 13} r="5" fill={DOLL[k]} stroke="#0002" /><circle cx={px + 10} cy={py - 13} r="5" fill={DOLL[k]} stroke="#0002" /><circle cx={px} cy={py} r="15" fill={DOLL[k]} /><circle cx={px - 5} cy={py - 5} r="5" fill="#fff" opacity=".35" /><circle cx={px - 5} cy={py - 1} r="2" fill="#222" /><circle cx={px + 5} cy={py - 1} r="2" fill="#222" /><path d={`M${px - 3} ${py + 5} q3 3 6 0`} stroke="#222" fill="none" /></g>;
  return (
    <Col gap={10}>
      <Z vb={VBS} h={HS}>
        <RandyDefs />
        <R2 fy={286} />
        <Box3 x={40} y={6} w={210} h={290} d={30} c="#5ab6c8" tex="brush">
          <rect x="48" y="12" width="194" height="32" rx="6" fill="#ffd84d" /><rect x="48" y="12" width="194" height="32" rx="6" fill="url(#zk-lv)" /><T x={145} y={35} s={18} c="#c2304a" w={900}>인형뽑기</T>
          <rect x="54" y="50" width="182" height="146" fill="#16202a" />
          <path d="M54 190 h182" stroke="#3a4a5a" strokeWidth="4" />
          {PRIZE.map((k, i) => (hold === k ? null : doll(k, 78 + i * 34, 178)))}
          <path d={`M${cx} 52 V${cy}`} stroke="#ccc" strokeWidth="2.4" style={{ transition: 'all .6s' }} />
          <g style={{ transition: 'transform .6s' }} transform={`translate(${cx} ${cy})`}>
            <rect x="-10" y="-8" width="20" height="10" rx="2" fill="#999" /><rect x="-10" y="-8" width="20" height="4" rx="2" fill="#ddd" />
            <path d="M-12 0 q-6 14 3 20 M12 0 q6 14 -3 20 M0 0 v18" stroke="#ddd" strokeWidth="3.4" fill="none" strokeLinecap="round" />
            {hold && doll(hold, 0, 34)}
          </g>
          <rect x="54" y="50" width="182" height="146" fill="url(#zk-glass)" />
          <rect x="54" y="206" width="182" height="82" rx="4" fill="#2a3a44" /><rect x="54" y="206" width="182" height="82" rx="4" fill="url(#zk-lv)" />
          <rect x="188" y="222" width="38" height="40" rx="4" fill="#0a0a0a" /><circle cx="84" cy="244" r="12" fill="#c2304a" /><circle cx="81" cy="240" r="4" fill="#fff" opacity=".4" /><rect x="112" y="236" width="40" height="14" rx="3" fill="#111" />
        </Box3>
        <Vig />
      </Z>
      <Box sx={{ display: 'flex', gap: '10px' }}>
        <Btn label="왼쪽" c="#3a6aa8" onClick={() => move(-1)}>◀</Btn>
        <Btn label="잡기" c="#c2304a" w={80} onClick={drop}>⬇</Btn>
        <Btn label="오른쪽" c="#3a6aa8" onClick={() => move(1)}>▶</Btn>
      </Box>
    </Col>
  );
}

// ═══ 손전등 걸이(기둥 + 고리): 건전지 칸이 비어 있다 ═══
export function P2Flash({ api }) {
  const loaded = api.flag('p2.loaded'), taken = api.has('p2_light') || api.flag('p2.placed');
  const [rat, rattle] = useRattle();
  const tap = () => {
    if (taken) return;
    if (!loaded) { if (api.useSel('p2_battery')) { api.take('p2_battery'); api.set('p2.loaded'); won(api); } else rattle(); return; }
    buzz('tap'); api.give('p2_light');
  };
  return (
    <Col>
      <Shake n={rat}>
        <Z vb={VB} h={H}>
          <R2 fy={300} />
          <Ground cx={150} cy={356} rx={70} ry={10} />
          {/* 기둥·받침 */}
          <path d="M110 352 h80 l-10 -12 h-60z" fill="#3a2e48" /><rect x="142" y="20" width="16" height="324" fill="#4a3a5a" /><rect x="142" y="20" width="5" height="324" fill="#fff" opacity=".12" />
          <path d="M150 40 h46 v20" stroke="#9a9a9a" strokeWidth="5" fill="none" strokeLinecap="round" />
          {!taken && (
            <Hot label="손전등" onClick={tap}>
              <rect x="150" y="50" width="100" height="250" fill="#000" fillOpacity="0" />
              {/* 손전등(세로로 매달림): 몸통 원기둥 + 머리 */}
              <rect x="176" y="62" width="40" height="150" rx="10" fill="#3a3e48" /><rect x="176" y="62" width="40" height="150" rx="10" fill="url(#zb-fls)" />
              <rect x="170" y="96" width="8" height="26" rx="2" fill="#d8343a" />
              {Array.from({ length: 7 }, (_, i) => <rect key={i} x="176" y={150 + i * 8} width="40" height="2.4" fill="#000" opacity=".4" />)}
              <path d="M172 212 h48 l10 44 h-68z" fill="#5a606c" /><path d="M172 212 h48 l10 44 h-68z" fill="url(#zb-fls)" />
              <ellipse cx="196" cy="256" rx="34" ry="8" fill={loaded ? '#fff6c8' : '#1e1e24'} stroke="#2a2a30" strokeWidth="2" />
              {!loaded && <g><rect x="182" y="70" width="28" height="56" rx="3" fill="#0e0e10" /><path d="M210 70 l26 -18" stroke="#3a3e48" strokeWidth="7" strokeLinecap="round" /><path d="M188 76 h16" stroke="#d8b040" strokeWidth="2" opacity=".5" /></g>}
              {loaded && <path d="M196 262 l-70 90 h140z" fill="#fff6c8" opacity=".3" />}
            </Hot>
          )}
          <defs><linearGradient id="zb-fls" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff" stopOpacity=".25" /><stop offset=".35" stopColor="#fff" stopOpacity=".05" /><stop offset="1" stopColor="#000" stopOpacity=".45" /></linearGradient></defs>
          <Vig />
        </Z>
      </Shake>
    </Col>
  );
}

// ═══ 빛 반사 미로(바닥을 위에서 본 그림): 받침대에 손전등 → 빛, 거울(╱╲)을 돌려 토끼 셋 중 하나의 눈에 ═══
const EYE_FILL = { red: '#e8343a', blue: '#2f6fd0', yellow: '#f2c230' };
const DIRS = { E: [1, 0], W: [-1, 0], N: [0, -1], S: [0, 1] };
const REFL = { '/': { E: 'N', N: 'E', W: 'S', S: 'W' }, '\\': { E: 'S', S: 'E', W: 'N', N: 'W' } };
function trace(st) {
  let x = -1, y = BEAM.src, d = 'E';
  const pts = [[x, y]];
  for (let k = 0; k < 40; k++) {
    x += DIRS[d][0]; y += DIRS[d][1];
    if (x < 0 || y < 0 || x >= BEAM.cols || y >= BEAM.rows) { pts.push([x, y]); return { pts, out: d === 'N' ? `N${x}` : d === 'E' ? `E${y}` : d === 'S' ? `S${x}` : `W${y}` }; }
    const i = BEAM.mirrors.findIndex(([mx, my]) => mx === x && my === y);
    if (i >= 0) { d = REFL[st[i]][d]; pts.push([x, y]); }
  }
  return { pts, out: null };
}
export function P2Door({ api }) {
  const placed = api.flag('p2.placed'), exit = api.flag('p2.exit');
  const [st, setSt] = useState(BEAM.start);
  const [hit, setHit] = useState(null);
  const [rat, rattle] = useRattle();
  const last = useRef(null);
  const { pts, out } = trace(st);
  const eyeAt = Object.fromEntries(Object.entries(BEAM.eyes).map(([c, k]) => [k, c]));
  const color = placed ? eyeAt[out] : null;
  useEffect(() => {
    if (!placed || exit || last.current === out) return;
    last.current = out;
    if (!color) { setHit(null); return; }
    setHit(color);
    if (api.check('p2.eye', color)) { won(api); setTimeout(() => api.set('p2.exit'), 900); }
    else { buzz('bad'); sfx('laugh'); api.scare(); }
  }, [out, placed]);   // eslint-disable-line react-hooks/exhaustive-deps
  const C = 44, ox = 50, oy = 120;
  const P = ([x, y]) => [ox + x * C + C / 2, oy + y * C + C / 2];
  const stand = () => { if (placed) return; if (api.useSel('p2_light')) { api.take('p2_light'); api.set('p2.placed'); buzz('good'); } else rattle(); };
  const eyePos = (k) => (k[0] === 'N' ? [ox + Number(k.slice(1)) * C + C / 2, oy - 40] : [ox + BEAM.cols * C + 22, oy + Number(k.slice(1)) * C + C / 2]);
  const line = pts.map((p) => P(p).join(',')).join(' ');
  return (
    <Col>
      <Shake n={rat}>
        <Z vb={VB} h={H}>
          <RandyDefs />
          <rect x="-40" y="-40" width="380" height="480" fill="#140e1c" />
          <rect x="-40" y="-40" width="380" height="110" fill="#2e2240" /><rect x="-40" y="66" width="380" height="6" fill="#000" opacity=".5" />
          {/* 바닥 체크(위에서 본) */}
          <rect x={ox - 6} y={oy - 6} width={BEAM.cols * C + 12} height={BEAM.rows * C + 12} rx="4" fill="#0a0810" />
          {Array.from({ length: BEAM.cols * BEAM.rows }, (_, i) => { const x = i % BEAM.cols, y = Math.floor(i / BEAM.cols); return <rect key={i} x={ox + x * C} y={oy + y * C} width={C} height={C} fill={(x + y) % 2 ? '#2a2030' : '#d8d2e4'} />; })}
          <rect x={ox} y={oy} width={BEAM.cols * C} height={BEAM.rows * C} fill="url(#zk-grime)" />
          {/* 토끼 얼굴 셋(방 그림의 거울 문 위 얼굴과 같은 색 눈) */}
          {Object.entries(BEAM.eyes).map(([c, k]) => { const [x, y] = eyePos(k); const lit = hit === c; return (
            <g key={c}>
              {lit && <circle cx={x} cy={y + 4} r="30" fill={EYE_FILL[c]} opacity=".35" />}
              <svg x={x - 22} y={y - 26} width="44" height="52" viewBox="10 -2 80 96"><Randy body={false} red={false} /></svg>
              <circle cx={x - 6.6} cy={y - 1.6} r="4.2" fill={EYE_FILL[c]} stroke="#000" strokeWidth=".8" /><circle cx={x + 6.6} cy={y + 4.6} r="4" fill={EYE_FILL[c]} stroke="#000" strokeWidth=".8" />
            </g>
          ); })}
          {/* 빛 */}
          {placed && <polyline points={line} fill="none" stroke="#fff6a8" strokeWidth="9" strokeLinejoin="round" opacity=".35" />}
          {placed && <polyline points={line} fill="none" stroke="#fff6a8" strokeWidth="4" strokeLinejoin="round" opacity=".95" />}
          {placed && <polyline points={line} fill="none" stroke="#fff" strokeWidth="1.4" strokeLinejoin="round" />}
          {/* 거울(받침 위에 선 판) */}
          {BEAM.mirrors.map(([x, y], i) => { const [cx, cy] = P([x, y]); const s = st[i], a = s === '/' ? -45 : 45; return (
            <Hot key={i} label={`${i + 1}번 거울`} onClick={() => { if (exit) return; buzz('tap', 'tick'); setSt((arr) => arr.map((v, j) => (j === i ? (v === '/' ? '\\' : '/') : v))); }}>
              <rect x={cx - C / 2} y={cy - C / 2} width={C} height={C} fill="transparent" />
              <circle cx={cx + 2} cy={cy + 3} r="15" fill="#000" opacity=".4" />
              <circle cx={cx} cy={cy} r="15" fill="#5a4a6a" stroke="#2a2030" strokeWidth="1.4" />
              <g transform={`rotate(${a} ${cx} ${cy})`}>
                <rect x={cx - 19} y={cy - 4} width="38" height="8" rx="2" fill="#2a2030" />
                <rect x={cx - 18} y={cy - 3} width="36" height="4" rx="1" fill="#dfefff" /><rect x={cx - 18} y={cy - 3} width="36" height="1.6" fill="#fff" />
              </g>
            </Hot>
          ); })}
          {/* 받침대(빛 나가는 자리) */}
          <Hot label="받침대" onClick={stand}>
            {(() => { const [, cy] = P([0, BEAM.src]); return (
              <g>
                <rect x={ox - 48} y={cy - 26} width="44" height="52" fill="#000" fillOpacity="0" />
                <Box3 x={ox - 44} y={cy - 16} w={34} h={32} d={8} c="#5a4a3a" tex="wood" />
                {placed ? <g><rect x={ox - 40} y={cy - 8} width="24" height="16" rx="4" fill="#3a3e48" /><path d={`M${ox - 16} ${cy - 11} l9 -3 v28 l-9 -3z`} fill="#5a606c" /></g> : <circle cx={ox - 27} cy={cy} r="6" fill="#1a1410" />}
              </g>
            ); })()}
          </Hot>
          {exit && <rect x="-40" y="-40" width="380" height="480" fill="#fff" opacity=".25" />}
          <Vig />
        </Z>
      </Shake>
    </Col>
  );
}

