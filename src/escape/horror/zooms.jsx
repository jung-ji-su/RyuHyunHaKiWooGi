// 공포 테마 확대 화면(2026-12-15) — 방 물건을 누르면 화면 가득 열리는 그림 + 동작. 정답 판정은 api.check(키, 입력)만 쓴다.
// api: run, owner, reduce, has(id), flag(k), val(k), set(k, v), give(id), take(id), sel, useSel(id), check(key, input),
//      scare(kind), bugs(kind), quake(), read(id), close()
// 그림(2026-12-15 3차): 평면 도형 대신 윗면·앞면·옆면 명암·바닥 그림자·질감·닳은 모서리(부품은 zoomKit.jsx). 누를 물건만 따로 밝히지 않는다.
import { useEffect, useState } from 'react';
import { Box } from '@mui/material';
import { DigitLock, DirLock, SymbolDials, Keypad, Paper } from '../widgets';
import { ESC_KF, kidFont, font } from '../style';
import { ITEMS, SYMBOLS, CANDLE_COLORS, CANDLE_ORDER, pagesOf as pagesFor } from './data';
import { ItemIcon, Sym } from './art';
import { Roach } from './scenes';
import { shade, DX, DY, cylId, ballId } from './iso';
import { ZDefs, Grads, Box3, Recess, Knob, Drip, Stain, Sheet, Ground } from './zoomKit';

const Z = ({ children, vb = '0 0 300 260', h }) => <svg viewBox={vb} width="100%" style={{ display: 'block', maxHeight: h ?? '52vh', overflow: 'visible' }}><ZDefs />{children}</svg>;
const Hot = ({ onClick, label, children, disabled }) => (
  <g role="button" aria-label={label} tabIndex={disabled ? -1 : 0} onClick={disabled ? undefined : onClick} style={{ cursor: disabled ? 'default' : 'pointer', outline: 'none' }}>{children}</g>
);
const Col = ({ children, gap = 14 }) => <Box sx={{ ...ESC_KF, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: `${gap}px`, width: '100%' }}>{children}</Box>;
// 피 손자국: 번진 바깥 + 진한 안쪽 + 손금 결
const Hand = ({ x, y, r = 0, s = 1, o = 0.8 }) => (
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`} opacity={o} pointerEvents="none">
    <g fill="#4a0505" opacity=".6"><ellipse cx=".6" cy="4.6" rx="8" ry="9" />{[-6, -2.2, 1.6, 5.4].map((dx, i) => <rect key={i} x={dx - 2} y={-13 + Math.abs(i - 1.5) * 1.6} width="4.2" height="13" rx="2.1" />)}</g>
    <g fill="#7a0b0b"><ellipse cx="0" cy="4" rx="7" ry="8" />{[-6, -2.2, 1.6, 5.4].map((dx, i) => <rect key={i} x={dx - 1.5} y={-12 + Math.abs(i - 1.5) * 1.6} width="3.2" height="12" rx="1.6" />)}</g>
    <path d="M-4 3 q4 3 8 0 M-3 7 q3 2 6 0" stroke="#3a0303" strokeWidth=".6" fill="none" opacity=".7" />
    <ellipse cx="-2" cy="1" rx="2.4" ry="1.2" fill="#fff" opacity=".08" />
  </g>
);
const Shake = ({ n, children }) => <Box key={n} sx={{ ...ESC_KF, width: '100%', animation: n ? 'escShake .45s ease-in-out' : undefined }}>{children}</Box>;
const useRattle = () => { const [n, setN] = useState(0); return [n, () => setN((v) => v + 1)]; };
const Item = ({ id, x, y, s = 44, onTake, label }) => (
  <Hot onClick={onTake} label={label ?? ITEMS[id]?.name}>
    <Ground cx={x + s * 0.06} cy={y + s * 0.42} rx={s * 0.44} ry={s * 0.1} o={0.7} />
    <g transform={`translate(${x - s / 2} ${y - s / 2})`}>
      <foreignObject width={s} height={s}><div style={{ width: s, height: s }}><ItemIcon id={id} /></div></foreignObject>
    </g>
  </Hot>
);
// 쪽지: 안 주웠으면 그림 + 집기, 주웠으면 바로 읽기
function DocPick({ api, id, children }) {
  const got = api.has(id);
  if (got) return <Paper pages={pagesOf(api, id)} kind={ITEMS[id].paper} title={ITEMS[id].title} />;
  return <Col><Z>{children}</Z><Box sx={{ fontFamily: font, fontSize: '0.78rem', color: '#8a847a' }}>{ITEMS[id].name}</Box></Col>;
}
const pagesOf = (api, id) => pagesFor(api.owner, id);
// 낡은 벽(확대 화면 배경): 벽지 줄무늬 + 때 + 아래 걸레받이
const Wall = ({ c = '#2a1e18', y0 = -20, y1 = 280, base = true, stripe = true }) => (
  <g pointerEvents="none" mask="url(#zk-fade)">
    <rect x="-30" y={y0} width="360" height={y1 - y0} fill={c} />
    {stripe && Array.from({ length: 13 }, (_, i) => <rect key={i} x={-30 + i * 28} y={y0} width="12" height={y1 - y0} fill="#fff" opacity=".025" />)}
    <rect x="-30" y={y0} width="360" height={y1 - y0} fill="url(#zk-grime)" />
    {base && <g><rect x="-30" y={y1 - 18} width="360" height="18" fill={shade(c, 0.55)} /><rect x="-30" y={y1 - 18} width="360" height="2" fill="#fff" opacity=".08" /></g>}
  </g>
);
// 마룻바닥(확대 화면 아래쪽)
const Floor = ({ y = 200, c = '#2a1c13', h = 80 }) => (
  <g pointerEvents="none" mask="url(#zk-fade)">
    <rect x="-30" y={y} width="360" height={h} fill={c} />
    <rect x="-30" y={y} width="360" height={h} fill="url(#zk-wood)" />
    {Array.from({ length: 4 }, (_, i) => <rect key={i} x="-30" y={y + 4 + i * 20} width="360" height="1.4" fill="#000" opacity=".5" />)}
    <rect x="-30" y={y} width="360" height={h} fill="url(#zk-in)" opacity=".5" />
  </g>
);
// 철사 우리 한 칸(앞뒤 막대 + 위 판 + 아래 받침, 깊이 d)
function WireCage({ w, h, d = 22, n = 11, children, lit = 1 }) {
  const dx = d * DX, dy = d * DY;
  return (
    <g>
      <rect x={dx} y={-dy} width={w} height={h} fill="#060505" opacity=".85" />
      {Array.from({ length: n }, (_, k) => <rect key={`b${k}`} x={dx + k * (w / (n - 1)) - 0.8} y={-dy} width="1.6" height={h} fill="#4a4640" opacity={0.6 * lit} />)}
      {children}
      <path d={`M0 ${h} L${dx} ${h - dy} H${w + dx} L${w} ${h}z`} fill="#3a2e22" />
      <path d={`M0 ${h} L${dx} ${h - dy} H${w + dx} L${w} ${h}z`} fill="url(#zk-wood)" />
      <path d={`M0 0 L${dx} ${-dy} H${w + dx} L${w} 0z`} fill="#8a867a" opacity={0.5 * lit} />
      {Array.from({ length: 6 }, (_, k) => <path key={`t${k}`} d={`M${(k * w) / 5} 0 l${dx} ${-dy}`} stroke="#a8a294" strokeWidth="1.2" opacity={lit} />)}
      <path d={`M${w} 0 L${w + dx} ${-dy} V${h - dy} L${w} ${h}`} fill="#000" opacity=".25" />
      {Array.from({ length: 4 }, (_, k) => <path key={`s${k}`} d={`M${w + (k * dx) / 3} ${-(k * dy) / 3} v${h}`} stroke="#6e6a60" strokeWidth="1.4" opacity={lit} />)}
      {Array.from({ length: n }, (_, k) => <rect key={`f${k}`} x={k * (w / (n - 1)) - 1.2} y="0" width="2.4" height={h} fill="url(#zk-bar)" opacity={lit} />)}
      <rect x="-1" y="-2" width={w + 2} height="5" fill="url(#zk-barh)" opacity={lit} /><rect x="-1" y={h - 4} width={w + 2} height="6" fill="url(#zk-barh)" opacity={lit} />
    </g>
  );
}

// ═══════════════ 1방 ═══════════════
export function R1Drawing({ api }) {
  const [blink, setBlink] = useState(false);
  return (
    <Z>
      <Wall c="#2b2420" y0={-10} y1={275} base={false} />
      <Sheet x={20} y={10} w={260} h={240} c="#e7dcc4" rot={-2} fold={false}>
        {/* 테이프 두 조각 */}
        <rect x="118" y="2" width="64" height="16" fill="#e8e0b8" opacity=".55" transform="rotate(-4 150 10)" />
        <rect x="16" y="220" width="40" height="13" fill="#e8e0b8" opacity=".5" transform="rotate(-30 36 226)" />
        {/* 크레파스 결: 같은 선을 한 번 더 비껴 칠해 거친 맛 */}
        <g strokeLinecap="round" fill="none" opacity=".35"><path d="M91 101 v70 M91 121 l-70 60 M91 121 l70 60" stroke="#2b2b2b" strokeWidth="2" /><circle cx="91" cy="71" r="30" stroke="#2b2b2b" strokeWidth="2" /></g>
      </Sheet>
      <g transform="rotate(-2 150 130)" strokeLinecap="round" fill="none">
        <Hot label="엄마 그림" onClick={() => { setBlink(true); api.quake(); setTimeout(() => setBlink(false), 900); }}>
          <circle cx="90" cy="70" r="30" stroke="#2b2b2b" strokeWidth="4" fill="#e7dcc4" />
          <circle cx="78" cy="66" r="7" fill={blink ? '#c00' : '#000'} /><circle cx="102" cy="66" r="7" fill={blink ? '#c00' : '#000'} />
          <path d="M66 86 q24 20 48 0" stroke="#b01010" strokeWidth="4" /><path d="M66 86 l-14 -8 M114 86 l14 -8" stroke="#b01010" strokeWidth="3" />
          <path d="M90 100 v70 M90 120 l-70 60 M90 120 l70 60 M90 170 l-20 60 M90 170 l20 60" stroke="#2b2b2b" strokeWidth="4" />
          <path d="M20 180 l-8 12 M160 180 l10 10" stroke="#2b2b2b" strokeWidth="3" />
        </Hot>
        <circle cx="200" cy="150" r="16" stroke="#d65a8a" strokeWidth="4" /><path d="M200 166 v40 M184 180 h32 M200 206 l-12 24 M200 206 l12 24" stroke="#d65a8a" strokeWidth="4" />
        <path d="M193 146 l4 4 M197 146 l-4 4 M203 146 l4 4 M207 146 l-4 4" stroke="#d65a8a" strokeWidth="2" />
        {[[180, 238, '#c48a2a'], [214, 238, '#c48a2a'], [248, 238, '#c48a2a']].map(([x, y, c], i) => <g key={i}><ellipse cx={x} cy={y} rx="12" ry="9" stroke={c} strokeWidth="3" /><circle cx={x + 5} cy={y - 2} r="1.6" fill="#000" /></g>)}
        <path d="M168 226 l24 24 M192 226 l-24 24" stroke="#b01010" strokeWidth="5" />
        <path d="M202 226 l24 24 M226 226 l-24 24" stroke="#b01010" strokeWidth="5" opacity=".9" />
        <path d="M236 226 l24 24 M260 226 l-24 24" stroke="#b01010" strokeWidth="5" opacity=".8" />
        <text x="150" y="28" fontSize="18" textAnchor="middle" fill="#2b2b2b" fontFamily={kidFont} stroke="none">우리 가족</text>
        <text x="240" y="70" fontSize="14" fill="#b01010" fontFamily={kidFont} stroke="none" transform="rotate(8 240 70)">엄마 아니야</text>
      </g>
      {/* 압정 */}
      <g pointerEvents="none"><Grads ball={['#b51414']} /><ellipse cx="152" cy="18" rx="7" ry="3" fill="#000" opacity=".4" /><circle cx="150" cy="14" r="6" fill={`url(#${ballId('#b51414')})`} /></g>
      <rect x="20" y="10" width="260" height="240" fill="url(#zk-vig)" transform="rotate(-2 150 130)" pointerEvents="none" />
    </Z>
  );
}
export function R1Window({ api }) {
  const face = api.flag('r1.face');
  const fr = '#3b3326';
  return (
    <Z>
      <Wall c="#241c16" y0={-14} y1={280} base={false} />
      <defs>
        <linearGradient id="r1w-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0d1530" /><stop offset=".7" stopColor="#060a16" /><stop offset="1" stopColor="#02040a" /></linearGradient>
        <radialGradient id="r1w-moon"><stop offset=".45" stopColor="#dfe6ff" stopOpacity=".5" /><stop offset="1" stopColor="#dfe6ff" stopOpacity="0" /></radialGradient>
      </defs>
      {/* 창틀 깊이(안쪽 벽 두께) */}
      <path d="M30 10 h240 l-12 12 h-216z" fill={shade(fr, 0.55)} /><path d="M30 10 v240 l12 -12 v-216z" fill={shade(fr, 0.75)} />
      <rect x="42" y="22" width="216" height="216" fill="url(#r1w-sky)" />
      <circle cx="210" cy="60" r="46" fill="url(#r1w-moon)" /><circle cx="210" cy="60" r="24" fill="#dfe6ff" opacity=".92" />
      <circle cx="202" cy="54" r="5" fill="#b8c0dc" opacity=".6" /><circle cx="216" cy="68" r="3.4" fill="#b8c0dc" opacity=".5" />
      <path d="M44 100 q30 -10 60 0 q20 -8 40 2 h-100z M150 150 q30 -12 70 0 q14 -4 36 2 h-106z" fill="#0d1428" opacity=".9" />
      <path d="M42 238 l30 -40 l20 16 l26 -34 l24 30 l30 -20 l26 26 l34 -24 l26 46z" fill="#020306" />
      {face && (
        <g opacity=".92">
          <ellipse cx="96" cy="120" rx="44" ry="56" fill="#b9c2bd" />
          <ellipse cx="80" cy="108" rx="11" ry="14" fill="#000" /><ellipse cx="112" cy="108" rx="11" ry="14" fill="#000" />
          <ellipse cx="96" cy="150" rx="10" ry="16" fill="#050505" />
          <path d="M80 122 q-2 30 2 50 M112 122 q2 30 -2 50" stroke="#6e0a0a" strokeWidth="3" fill="none" />
          <ellipse cx="96" cy="120" rx="44" ry="56" fill="url(#zk-lh)" />
        </g>
      )}
      {/* 유리 반사·뿌연 얼룩 */}
      <rect x="42" y="22" width="216" height="216" fill="url(#zk-glass)" pointerEvents="none" />
      <ellipse cx="200" cy="200" rx="40" ry="18" fill="#fff" opacity=".04" /><ellipse cx="90" cy="60" rx="30" ry="12" fill="#fff" opacity=".035" />
      <Hand x={70} y={210} r={-8} s={2.1} o={0.7} /><Hand x={226} y={196} r={14} s={1.8} o={0.6} /><Hand x={180} y={230} r={4} s={1.6} o={0.5} />
      <Drip x={70} y={218} len={32} w={4} /><Drip x={226} y={204} len={44} w={4} bend={-3} />
      {/* 창살(입체 나무) */}
      <g pointerEvents="none">
        <rect x="145" y="22" width="10" height="216" fill={fr} /><rect x="145" y="22" width="10" height="216" fill="url(#zk-woodv)" /><rect x="145" y="22" width="3" height="216" fill="#fff" opacity=".1" /><rect x="153" y="22" width="2" height="216" fill="#000" opacity=".4" />
        <rect x="42" y="125" width="216" height="10" fill={fr} /><rect x="42" y="125" width="216" height="10" fill="url(#zk-wood)" /><rect x="42" y="125" width="216" height="3" fill="#fff" opacity=".1" /><rect x="42" y="133" width="216" height="2" fill="#000" opacity=".4" />
      </g>
      {/* 바깥 틀 */}
      <path d="M23 3 h254 v254 h-254z M42 22 v216 h216 v-216z" fill={fr} fillRule="evenodd" />
      <path d="M23 3 h254 v254 h-254z M42 22 v216 h216 v-216z" fill="url(#zk-woodv)" fillRule="evenodd" />
      <path d="M23 3 h254 v254 h-254z M42 22 v216 h216 v-216z" fill="url(#zk-grime)" fillRule="evenodd" />
      <path d="M23 3 h254 M23 3 v254" stroke="#fff" strokeOpacity=".12" strokeWidth="1.5" fill="none" />
      <path d="M42 238 h216 v-216" stroke="#fff" strokeOpacity=".08" strokeWidth="1.2" fill="none" />
      {/* 창턱 */}
      <Box3 x={12} y={252} w={276} h={12} d={14} c="#4a3c2c" />
      <Hot label="유리창 두드리기" onClick={() => { if (!face) { api.set('r1.face'); api.scare('window'); } else api.quake(); }}><rect x="30" y="10" width="240" height="240" fill="transparent" /></Hot>
    </Z>
  );
}
export function R1Cages({ api }) {
  useEffect(() => { if (!api.flag('r1.seenCages')) api.set('r1.seenCages'); }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Z>
      <Wall c="#261c16" y0={-10} y1={200} base={false} />
      <Ground cx={150} cy={214} rx={160} ry={14} />
      <Box3 x={-4} y={192} w={300} h={18} d={20} c="#4a3424" />
      {['밤이', '솜이', '콩이'].map((nm, i) => (
        <g key={nm} transform={`translate(${12 + i * 92} 64)`}>
          <Ground cx={46} cy={126} rx={52} ry={8} o={0.7} />
          <WireCage w={74} h={128} d={20}>
            {/* 물통 */}
            <g transform={`translate(${74 - 20} 50)`}><rect x="-2" y="0" width="18" height="26" rx="2" fill="#5a564c" /><rect x="-2" y="0" width="18" height="26" rx="2" fill={`url(#${cylId('#8a867a')})`} opacity=".7" /><rect x="5" y="26" width="3" height="10" fill="#3a3a3a" /><circle cx="7" cy="13" r="3" fill="#111" /></g>
            {/* 톱밥·핏자국 */}
            <path d="M6 124 q30 -10 64 0 z" fill="#c9b07a" opacity=".6" /><path d="M10 124 q28 -6 56 -1" stroke="#a88a50" strokeWidth="2" fill="none" opacity=".6" />
            <path d={`M${18 + i * 10} 120 q4 -10 10 -4 q6 6 12 -2`} stroke="#6e0a0a" strokeWidth="3" fill="none" />
          </WireCage>
          <Grads cyl={['#8a867a']} />
          {/* 이름표: 철사에 걸린 판지 */}
          <g transform={`rotate(${[-3, 2, -1][i]} 37 153)`}>
            <path d="M24 128 l5 12 M50 128 l-5 12" stroke="#8a867a" strokeWidth="1" />
            <rect x="11" y="142" width="56" height="26" fill="#000" opacity=".4" transform="translate(2 3)" />
            <rect x="9" y="140" width="56" height="26" fill="#efe7cf" /><rect x="9" y="140" width="56" height="26" fill="url(#zk-paper)" /><rect x="9" y="140" width="56" height="26" fill="url(#zk-vig)" />
            <circle cx="29" cy="144" r="1.6" fill="#3a3a3a" /><circle cx="45" cy="144" r="1.6" fill="#3a3a3a" />
            <text x="37" y="159" fontSize="17" textAnchor="middle" fill="#2c2a40" fontFamily={kidFont}>{nm}</text>
          </g>
        </g>
      ))}
    </Z>
  );
}
export function R1Dresser({ api }) {
  const open = api.flag('r1.drawer');
  if (!open) return <Col><Z h="30vh">
    <Wall c="#241a14" y0={-20} y1={240} base={false} />
    <Ground cx={155} cy={228} rx={160} ry={12} />
    <Box3 x={10} y={30} w={272} h={196} d={18} c="#4a3426">
      <rect x="22" y="44" width="248" height="16" fill="#000" opacity=".25" />
      <Box3 x={24} y={72} w={244} h={96} d={4} c="#3e2c20" noSide />
      <Knob x={128} y={112} w={40} h={10} c="#9a8660" />
      <path d="M150 126 v5" stroke="#000" strokeWidth="2" opacity=".6" />
      <Box3 x={24} y={176} w={244} h={40} d={4} c="#3e2c20" noSide />
      <Knob x={136} y={190} w={24} h={8} c="#7a6a4a" />
    </Box3>
    <Drip x={210} y={30} len={120} w={5} c="#5e0909" />
    <Stain x={232} y={28} r={9} c="#5e0909" />
  </Z>
    <DigitLock n={3} onTry={(v) => { if (api.check('r1.drawer', v)) { setTimeout(() => api.set('r1.drawer'), 650); return true; } return false; }} /></Col>;
  return (
    <Z>
      <Wall c="#1e1510" y0={-20} y1={60} base={false} />
      {/* 빼낸 서랍: 바닥(위에서 비스듬히) + 옆판 + 앞판 */}
      <Ground cx={150} cy={250} rx={170} ry={14} />
      <path d="M10 236 L40 50 H260 L290 236z" fill="#20160f" /><path d="M10 236 L40 50 H260 L290 236z" fill="url(#zk-wood)" />
      <path d="M10 236 L40 50 H260 L290 236z" fill="url(#zk-in)" />
      <path d="M10 236 L40 50 L28 44 L-2 230z" fill="#3a2a1e" /><path d="M290 236 L260 50 L272 44 L302 230z" fill="#2a1d14" />
      <path d="M28 44 H272 L260 50 H40z" fill="#4a3628" />
      <Stain x={150} y={196} r={70} c="#2a0606" o={0.95} />
      {!api.has('r1_last') && <Hot label="피 묻은 종이 줍기" onClick={() => { api.give('r1_last'); api.read('r1_last'); }}>
        <Sheet x={70} y={90} w={90} h={110} c="#d9c9aa" rot={-8}>
          <Stain x={130} y={170} r={20} c="#7a0909" o={1} />
          {[20, 34, 48, 62].map((y) => <rect key={y} x="82" y={90 + y} width="60" height="3" fill="#6a6050" />)}
        </Sheet>
      </Hot>}
      {!api.has('r1_key') && !api.flag('r1.exit') && <Item id="r1_key" x={214} y={160} s={66} onTake={() => api.give('r1_key')} />}
      {/* 앞판 */}
      <Box3 x={4} y={236} w={292} h={30} d={0.01} c="#4a3426" noTop noSide><Knob x={130} y={246} w={40} h={10} c="#9a8660" /></Box3>
    </Z>
  );
}
export function R1Diary({ api }) {
  return (
    <DocPick api={api} id="r1_diary">
      <Hot label="일기장 펼치기" onClick={() => api.give('r1_diary')}>
        <Ground cx={160} cy={236} rx={100} ry={12} />
        <g transform="translate(70 40) rotate(-4)">
          {/* 책 두께: 종이 단면 */}
          <path d="M160 6 l10 -6 v184 l-10 6z" fill="#efe6d4" /><path d="M8 190 h152 l10 -6 h-152z" fill="#e4d8c0" />
          {Array.from({ length: 8 }, (_, i) => <path key={i} d={`M${161 + i} ${6 - i * 0.6} v${184}`} stroke="#b8aa8a" strokeWidth=".4" />)}
          <rect width="160" height="190" rx="8" fill="#c98aa6" /><rect width="160" height="190" rx="8" fill="url(#zk-cloth)" />
          <rect width="160" height="190" rx="8" fill="url(#zk-lv)" /><rect width="160" height="190" rx="8" fill="url(#zk-lh)" />
          <rect x="0" y="0" width="14" height="190" rx="6" fill="#a86a88" /><rect x="12" y="0" width="2" height="190" fill="#000" opacity=".25" />
          <rect x="10" y="10" width="140" height="170" fill="#e6b7c9" stroke="#b07a94" strokeWidth="1.5" />
          <path d="M150 10 v170 h-140" stroke="#fff" strokeOpacity=".3" strokeWidth="1.2" fill="none" />
          <text x="80" y="80" fontSize="22" textAnchor="middle" fill="#7a2a4a" fontFamily={kidFont}>현하의</text><text x="80" y="108" fontSize="22" textAnchor="middle" fill="#7a2a4a" fontFamily={kidFont}>그림일기 ♡</text>
          <Stain x={120} y={160} r={22} c="#7a0909" o={0.75} />
          <path d="M0 8 q-1 -8 8 -8 M152 190 q8 0 8 -8" stroke="#e8c8d6" strokeWidth="2" fill="none" opacity=".6" />
          <rect width="160" height="190" rx="8" fill="url(#zk-grime)" />
        </g>
      </Hot>
    </DocPick>
  );
}
const SHAPE = { circle: 'r1_block_circle', tri: 'r1_block_tri', sq: 'r1_block_sq' };
// 끼워진 나무 조각(살짝 튀어나온 입체)
const PieceFill = ({ k }) => {
  const c = { circle: '#d4544a', tri: '#e0b43a', sq: '#4a8ad4' }[k];
  const d = { circle: 'M72 130 a26 26 0 1 0 52 0 a26 26 0 1 0 -52 0z', tri: 'M150 100 l30 54 h-60z', sq: 'M178 104 h48 v48 h-48z' }[k];
  return (
    <g pointerEvents="none">
      <path d={d} fill={shade(c, 0.5)} transform="translate(3 -2)" />
      <path d={d} fill={c} /><path d={d} fill="url(#zk-wood)" opacity=".6" /><path d={d} fill="url(#zk-lv)" /><path d={d} fill="url(#zk-lh)" />
      <path d={d} fill="none" stroke={shade(c, 1.4)} strokeOpacity=".5" strokeWidth="1.2" />
    </g>
  );
};
// 비어 있는 구멍: 안쪽 벽(위·왼쪽은 나무 단면) + 깊은 바닥(오른쪽 아래로 밀린 어둠)
const HoleIn = ({ k }) => {
  const d = { circle: 'M72 130 a26 26 0 1 0 52 0 a26 26 0 1 0 -52 0z', tri: 'M150 100 l30 54 h-60z', sq: 'M178 104 h48 v48 h-48z' }[k];
  return (
    <g>
      <defs><clipPath id={`r1h-${k}`}><path d={d} /></clipPath></defs>
      <path d={d} fill="#5a3e2a" />
      <g clipPath={`url(#r1h-${k})`}><path d={d} fill="#1a110b" transform="translate(5 6)" /><path d={d} fill="#050302" transform="translate(9 11)" /><path d={d} fill="url(#zk-wood)" opacity=".5" /></g>
      <path d={d} fill="none" stroke="#000" strokeOpacity=".7" strokeWidth="1.4" />
      <path d={d} fill="none" stroke="#c8a888" strokeOpacity=".25" strokeWidth="1" transform="translate(1 1.4)" />
    </g>
  );
};
export function R1Cabinet({ api }) {
  const [rat, rattle] = useRattle();
  const open = api.flag('r1.cabinet');
  const slot = (k) => {
    if (api.flag(`r1.slot.${k}`)) return;
    if (api.useSel(SHAPE[k])) {
      api.take(SHAPE[k]); api.set(`r1.slot.${k}`);
      if (['circle', 'tri', 'sq'].every((x) => x === k || api.flag(`r1.slot.${x}`))) setTimeout(() => { api.set('r1.cabinet'); api.quake(); }, 450);
    } else rattle();
  };
  if (open) return (
    <Z>
      <Wall c="#221812" y0={-20} y1={270} base={false} />
      <Ground cx={155} cy={256} rx={150} ry={12} />
      {/* 몸통 안쪽: 뒤판·옆판·선반 */}
      <Box3 x={36} y={10} w={224} h={244} d={22} c="#3a2a1f" noSide>
        <rect x="46" y="20" width="204" height="226" fill="#0d0a08" />
        <path d="M46 20 h204 l-14 10 h-176z" fill="#000" opacity=".6" /><path d="M46 20 v226 l14 -10 v-206z" fill="#1a120c" />
        <rect x="60" y="30" width="176" height="206" fill="url(#zk-wood)" opacity=".25" />
        <Box3 x={50} y={128} w={196} h={7} d={8} c="#4a3628" grime={false} wear={false} />
        {[[70, 120], [110, 122], [200, 118]].map(([x, y], i) => <g key={i} transform={`translate(${x} ${y})`}><Grads ball={['#4a4a4a']} /><ellipse cx="2" rx="12" ry="4" fill="#000" opacity=".6" /><circle cy="-10" r="8" fill={`url(#${ballId('#4a4a4a')})`} /></g>)}
        {Array.from({ length: 5 }, (_, i) => <path key={i} d={`M${60 + i * 44} 160 l10 60`} stroke="#5e0909" strokeWidth="3" opacity=".7" />)}
      </Box3>
      {/* 열린 문짝(오른쪽으로 젖혀짐) */}
      <path d="M260 10 l34 14 v222 l-34 8z" fill="#4a3424" /><path d="M260 10 l34 14 v222 l-34 8z" fill="url(#zk-woodv)" /><path d="M260 10 l34 14 v222 l-34 8z" fill="url(#zk-side)" />
      <path d="M294 24 l6 -2 v222 l-6 2z" fill="#2a1d14" /><Knob x={280} y={130} w={8} h={20} />
      {!api.has('r1_photo') ? <Hot label="사진 줍기" onClick={() => { api.give('r1_photo'); api.read('r1_photo'); }}>
        <Sheet x={120} y={40} w={66} h={78} c="#eeeae0" rot={8} fold={false}><rect x="126" y="46" width="54" height="50" fill="#3a3a48" /><circle cx="153" cy="68" r="9" fill="#d9c7b6" /><rect x="126" y="46" width="54" height="50" fill="url(#zk-glass)" /></Sheet>
      </Hot>
        : <text x="150" y="80" fontSize="13" textAnchor="middle" fill="#5e0909" fontFamily={kidFont}>나가</text>}
    </Z>
  );
  return (
    <Shake n={rat}>
      <Z>
        <Wall c="#221812" y0={-20} y1={270} base={false} />
        <Ground cx={155} cy={256} rx={150} ry={12} />
        <Box3 x={36} y={10} w={224} h={244} d={22} c="#3a2a1f">
          <Box3 x={54} y={28} w={188} h={206} d={3} c="#4a3426" noSide />
          <path d="M60 34 h176 v194 h-176z" fill="none" stroke="#000" strokeOpacity=".35" strokeWidth="2" />
          <path d="M62 36 h172 v190" fill="none" stroke="#fff" strokeOpacity=".07" strokeWidth="1.5" />
          {[[64, 42], [228, 42], [64, 218], [228, 218]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2.6" fill="#1a120c" stroke="#7a6a4a" strokeWidth=".8" />)}
          <path d="M70 200 q30 -10 60 4" stroke="#5e0909" strokeWidth="3" fill="none" />
        </Box3>
        <Hot label="동그라미 구멍" onClick={() => slot('circle')}>{api.flag('r1.slot.circle') ? <PieceFill k="circle" /> : <HoleIn k="circle" />}</Hot>
        <Hot label="세모 구멍" onClick={() => slot('tri')}>{api.flag('r1.slot.tri') ? <PieceFill k="tri" /> : <HoleIn k="tri" />}</Hot>
        <Hot label="네모 구멍" onClick={() => slot('sq')}>{api.flag('r1.slot.sq') ? <PieceFill k="sq" /> : <HoleIn k="sq" />}</Hot>
      </Z>
    </Shake>
  );
}
export function R1Bed({ api }) {
  const up = api.flag('r1.blanket');
  const top = 'M20 98 L56 64 H290 L254 98z';   // 매트리스 윗면(비스듬히)
  return (
    <Z>
      <Wall c="#221a16" y0={-20} y1={200} base={false} />
      <Floor y={196} />
      <Ground cx={150} cy={238} rx={170} ry={16} />
      {/* 침대 머리판 */}
      <Box3 x={6} y={30} w={44} h={200} d={14} c="#3e2c20" />
      {/* 침대 틀 */}
      <Box3 x={20} y={150} w={234} h={80} d={46} c="#3a2a20" noTop />
      {/* 매트리스 */}
      <path d={top} fill="#cfc8b6" /><path d={top} fill="url(#zk-cloth)" /><path d={top} fill="url(#zk-top)" />
      <rect x="20" y="98" width="234" height="54" fill="#bdb6a2" /><rect x="20" y="98" width="234" height="54" fill="url(#zk-cloth)" /><rect x="20" y="98" width="234" height="54" fill="url(#zk-lv)" />
      <path d="M254 98 L290 64 V118 L254 152z" fill="#8e877a" />
      {Array.from({ length: 9 }, (_, i) => <circle key={i} cx={40 + i * 26} cy="125" r="1.4" fill="#000" opacity=".3" />)}
      <path d="M20 98 H254 L290 64" stroke="#fff" strokeOpacity=".25" strokeWidth="1" fill="none" />
      {/* 베개 */}
      <Grads ball={['#e4ddd0']} />
      <ellipse cx="62" cy="88" rx="30" ry="14" fill="#000" opacity=".3" />
      <path d="M30 84 q4 -20 40 -18 q26 0 30 16 q-2 14 -34 16 q-34 0 -36 -14z" fill={`url(#${ballId('#e4ddd0')})`} />
      {up ? (
        <g>
          {/* 걷힌 이불: 침대 발치 쪽으로 구겨져 쌓임 */}
          <g pointerEvents="none" transform="translate(16 6)">
            <path d="M246 50 q20 -22 46 -6 q8 30 -6 70 q-14 46 -40 44 q-10 -50 0 -108z" fill="#3b2b4a" />
            <path d="M250 56 q18 -16 38 -4 q4 26 -8 56 q-10 34 -30 36 q-8 -44 0 -88z" fill="#523f66" />
            <path d="M262 60 q8 30 -2 80 M276 58 q4 34 -6 76" stroke="#2c1f3a" strokeWidth="3" fill="none" />
            <path d="M254 62 q10 -10 24 -6" stroke="#8a74a4" strokeWidth="2" fill="none" opacity=".6" />
          </g>
          <Hand x={120} y={88} r={20} s={1.7} /><Hand x={176} y={92} r={-14} s={1.5} /><Hand x={226} y={84} r={30} s={1.3} o={0.6} />
          <Stain x={190} y={104} r={14} c="#6e0a0a" />
          <Drip x={196} y={104} len={70} w={6} />
          {!api.has('r1_block_sq') && !api.flag('r1.slot.sq') && <Item id="r1_block_sq" x={250} y={112} s={44} onTake={() => api.give('r1_block_sq')} />}
          {!api.has('r1_torn') && <Hot label="찢어진 종이 줍기" onClick={() => { api.give('r1_torn'); api.read('r1_torn'); }}><g transform="translate(70 100) rotate(-12)"><path d="M3 5 h56 v30 l-8 6 l8 8 v20 h-56z" fill="#000" opacity=".4" /><path d="M0 0 h56 v30 l-8 6 l8 8 v20 h-56z" fill="#e3dcc8" /><path d="M0 0 h56 v30 l-8 6 l8 8 v20 h-56z" fill="url(#zk-paper)" />{[10, 20, 30].map((y) => <rect key={y} x="8" y={y} width="36" height="3" fill="#6a6050" />)}</g></Hot>}
        </g>
      ) : (
        <Hot label="이불 들추기" onClick={() => { api.set('r1.blanket'); api.quake(); }}>
          <path d="M96 64 L60 98 Q58 140 66 168 L258 168 Q262 130 254 98 L290 64z" fill="#000" opacity=".3" transform="translate(4 4)" />
          <path d="M96 64 H290 L254 98 Q262 130 258 168 L66 168 Q58 140 60 98z" fill="#523f66" />
          <path d="M96 64 H290 L254 98 H60z" fill="#6a5482" /><path d="M96 64 H290 L254 98 H60z" fill="url(#zk-cloth)" />
          <path d="M60 98 H254 Q262 130 258 168 L66 168 Q58 140 60 98z" fill="url(#zk-lv)" />
          <path d="M254 98 L290 64 Q296 100 290 130 L258 168 Q262 130 254 98z" fill="#3b2b4a" />
          <path d="M100 74 q50 12 100 0 q30 -6 60 4 M80 120 q60 20 100 0 M150 140 q50 18 100 -4" stroke="#3f2f50" strokeWidth="3" fill="none" />
          <path d="M84 80 q60 10 110 -2" stroke="#8a74a4" strokeWidth="2" fill="none" opacity=".5" />
          {/* 이불 속 볼록한 것 */}
          <ellipse cx="180" cy="104" rx="44" ry="18" fill="#000" opacity=".2" /><ellipse cx="176" cy="98" rx="40" ry="14" fill="#6a5482" opacity=".8" />
        </Hot>
      )}
    </Z>
  );
}
export function R1Doll({ api }) {
  const [turned, setTurned] = useState(false);
  useEffect(() => { if (!api.flag('r1.dollScare')) { const t = setTimeout(() => { setTurned(true); api.set('r1.dollScare'); api.scare('doll'); }, 900); return () => clearTimeout(t); } return undefined; }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  const open = api.flag('r1.belly');
  return (
    <Z>
      <Wall c="#20171a" y0={-20} y1={240} base={false} />
      <Grads ball={['#d9c7b6', '#e6d6c6', '#f4f0ea', '#2a1a12']} />
      <Ground cx={150} cy={232} rx={110} ry={12} />
      <Box3 x={60} y={218} w={180} h={20} d={16} c="#3b2a1d" />
      <ellipse cx="156" cy="222" rx="62" ry="8" fill="#000" opacity=".5" />
      {/* 팔(몸 뒤) */}
      <ellipse cx="96" cy="176" rx="14" ry="30" fill={`url(#${ballId('#d9c7b6')})`} transform="rotate(20 96 176)" />
      <ellipse cx="204" cy="176" rx="14" ry="30" fill={`url(#${ballId('#d9c7b6')})`} transform="rotate(-20 204 176)" />
      <ellipse cx="150" cy="170" rx="60" ry="54" fill={`url(#${ballId('#d9c7b6')})`} />
      <ellipse cx="150" cy="170" rx="60" ry="54" fill="url(#zk-cloth)" /><ellipse cx="150" cy="170" rx="60" ry="54" fill="url(#zk-grime)" />
      {open ? (
        <g>
          <path d="M108 166 q42 -34 84 0 q-42 44 -84 0" fill="#ece4cc" opacity=".7" />
          <path d="M110 166 q40 -30 80 0 q-40 40 -80 0" fill="#1a0505" />
          <path d="M112 166 q38 -24 76 0" fill="none" stroke="#000" strokeWidth="5" opacity=".6" />
          {Array.from({ length: 12 }, (_, i) => <ellipse key={i} cx={118 + (i * 17) % 64} cy={160 + (i * 7) % 16} rx="5" ry="2.2" fill="#ece4cc" transform={`rotate(${i * 33} ${118 + (i * 17) % 64} ${160 + (i * 7) % 16})`}>{!api.reduce && <animate attributeName="rx" values="5;3;5" dur={`${0.5 + (i % 4) * 0.15}s`} repeatCount="indefinite" />}</ellipse>)}
          {!api.has('r1_block_circle') && !api.flag('r1.slot.circle') && <Item id="r1_block_circle" x={150} y={172} s={40} onTake={() => api.give('r1_block_circle')} />}
          {[[90, 200], [210, 196]].map(([x, y], i) => <path key={i} d={`M${x} ${y} q${i ? 10 : -10} 20 ${i ? 4 : -4} 40`} stroke="#ece4cc" strokeWidth="3" fill="none" />)}
        </g>
      ) : (
        <Hot label="배 꿰맨 자국 뜯기" onClick={() => { api.set('r1.belly'); api.bugs('maggot'); }}>
          <rect x="100" y="140" width="100" height="60" fill="transparent" />
          <path d="M110 168 h80" stroke="#5e2020" strokeWidth="2" />{Array.from({ length: 8 }, (_, i) => <path key={i} d={`M${114 + i * 10} 160 l4 16`} stroke="#5e2020" strokeWidth="2.4" />)}
          <path d="M110 170 h80" stroke="#000" strokeWidth="1" opacity=".3" />
        </Hot>
      )}
      <g transform={`rotate(${turned && !api.reduce ? 0 : 0} 150 80)`}>
        <ellipse cx="154" cy="128" rx="44" ry="8" fill="#000" opacity=".35" />
        <circle cx="150" cy="80" r="56" fill={`url(#${ballId('#e6d6c6')})`} />
        <circle cx="150" cy="80" r="56" fill="url(#zk-grime)" opacity=".7" />
        <path d="M94 66 q56 -70 112 0 q-6 -36 -56 -44 q-50 8 -56 44z" fill={`url(#${ballId('#2a1a12')})`} />
        {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${104 + i * 11} ${44 - Math.sin(i / 8 * Math.PI) * 14} q${(i - 4) * 2} 14 ${(i - 4) * 3} 26`} stroke="#120a06" strokeWidth="1.2" fill="none" opacity=".7" />)}
        <circle cx="128" cy="84" r="15" fill={`url(#${ballId('#f4f0ea')})`} /><circle cx="172" cy="84" r="15" fill={`url(#${ballId('#f4f0ea')})`} />
        <circle cx="128" cy="86" r={turned ? 9 : 7} fill={turned ? '#900' : '#000'} /><circle cx="172" cy="86" r={turned ? 9 : 7} fill={turned ? '#900' : '#000'} />
        <circle cx="125" cy="82" r="2.2" fill="#fff" opacity=".7" /><circle cx="169" cy="82" r="2.2" fill="#fff" opacity=".7" />
        <path d="M128 112 q22 12 44 0" stroke="#7a0a0a" strokeWidth="4" fill="none" />
        <path d="M124 98 q4 30 -4 58 M176 98 q-2 24 4 40" stroke="#7a0a0a" strokeWidth="3.5" fill="none" />
        <path d="M110 60 l6 4 M188 104 l6 -3" stroke="#8a7a6a" strokeWidth="1" opacity=".6" />
      </g>
    </Z>
  );
}
export function R1Toybox({ api }) {
  const open = api.flag('r1.box');
  const front = (
    <Box3 x={30} y={100} w={240} h={140} d={26} c="#5a3a2a" noTop>
      {[0, 1, 2].map((i) => <g key={i}><Recess x={50 + i * 76} y={160} w={50} h={50} c={['#7a4a3a', '#4a5a3a', '#3a4a6a'][i]} /><rect x={52 + i * 76} y={162} width="46" height="46" fill={['#7a4a3a', '#4a5a3a', '#3a4a6a'][i]} opacity=".55" /><rect x={52 + i * 76} y={162} width="46" height="46" fill="url(#zk-lv)" /></g>)}
      <rect x="30" y="112" width="240" height="6" fill="#000" opacity=".3" />
      {[[36, 106], [258, 106], [36, 228], [258, 228]].map(([x, y], i) => <rect key={i} x={x} y={y} width="8" height="8" fill="#6a6050" stroke="#2a2420" strokeWidth=".8" />)}
    </Box3>
  );
  const dx = 26 * DX, dy = 26 * DY;
  return (
    <Z>
      <Wall c="#20160f" y0={-20} y1={230} base={false} />
      <Floor y={226} />
      <Ground cx={160} cy={242} rx={150} ry={14} />
      {open ? (
        <g>
          {/* 안쪽: 뒤벽·바닥 */}
          <path d={`M30 100 L${30 + dx} ${100 - dy} H${270 + dx} L270 100z`} fill="#140a06" />
          {/* 열린 뚜껑(뒤로 젖혀짐) */}
          <path d={`M${30 + dx} ${100 - dy} l-6 -78 h${240} l6 78z`} fill="#3a241a" /><path d={`M${30 + dx} ${100 - dy} l-6 -78 h${240} l6 78z`} fill="url(#zk-wood)" /><path d={`M${30 + dx} ${100 - dy} l-6 -78 h${240} l6 78z`} fill="url(#zk-in)" opacity=".6" />
          <path d={`M${24 + dx} ${22 - dy} h240 l4 -6 h-240z`} fill="#6a4632" />
          {front}
          <rect x="40" y="104" width="220" height="40" fill="#1a0f0a" /><rect x="40" y="104" width="220" height="40" fill="url(#zk-in)" />
          <g transform="translate(70 96)"><Grads ball={['#e6d6c6']} /><circle r="16" fill={`url(#${ballId('#e6d6c6')})`} /><circle cx="-5" cy="-2" r="3" fill="#000" /><path d="M-6 8 q6 -3 12 0" stroke="#000" strokeWidth="2" fill="none" /></g>
          <g transform="rotate(16 220 97)"><Box3 x={200} y={88} w={40} h={20} d={8} c="#3a6a3a" wear={false} /></g>
          <g transform="rotate(-10 119 97)"><Box3 x={102} y={90} w={34} h={17} d={8} c="#6a3a6a" wear={false} /></g>
          {!api.has('r1_block_tri') && !api.flag('r1.slot.tri') && <Item id="r1_block_tri" x={164} y={100} s={44} onTake={() => api.give('r1_block_tri')} />}
        </g>
      ) : (
        <g>
          {front}
          <Hot label="뚜껑 열기" onClick={() => { api.set('r1.box'); api.bugs('roach'); }}>
            <Box3 x={24} y={80} w={252} h={30} d={28} c="#6a4632" />
            <Knob x={136} y={96} w={28} h={8} c="#8a7a5a" />
            <Drip x={140} y={110} len={40} w={4} c="#5e0909" />
            <g transform="translate(220 112) rotate(30)"><Roach s={1.4} /></g>
          </Hot>
        </g>
      )}
    </Z>
  );
}
// 사슬 고리 줄(금속 명암)
const Chain = ({ d, n = 14 }) => (
  <g>
    <path d={d} stroke="#2a2622" strokeWidth="10" fill="none" strokeLinecap="round" opacity=".6" transform="translate(2 4)" />
    <path d={d} stroke="#6d6860" strokeWidth="8" fill="none" strokeDasharray="14 6" />
    <path d={d} stroke="#a8a294" strokeWidth="3" fill="none" strokeDasharray="10 10" transform="translate(-1 -1.5)" />
    <path d={d} stroke="#2a2622" strokeWidth="2.4" fill="none" strokeDasharray={`2 ${18}`} strokeDashoffset="-12" />
    {n === 0 && null}
  </g>
);
export function R1Hatch({ api }) {
  const [rat, rattle] = useRattle();
  const tap = () => {
    if (api.useSel('r1_key')) { api.take('r1_key'); api.set('r1.exit'); api.quake(); api.close(); return; }
    rattle(); api.quake();
  };
  return (
    <Shake n={rat}>
      <Z>
        <Floor y={-10} h={290} c="#24180f" />
        <rect x="14" y="34" width="272" height="194" fill="#000" opacity=".7" />
        <Box3 x={20} y={40} w={260} h={180} d={8} c="#2a1d14" noSide>
          {[0, 1, 2, 3, 4].map((i) => <g key={i}><rect x={30 + i * 50} y="50" width="44" height="160" fill="#3a281a" /><rect x={30 + i * 50} y="50" width="44" height="160" fill="url(#zk-woodv)" /><rect x={30 + i * 50} y="50" width="44" height="160" fill="url(#zk-lh)" /><rect x={30 + i * 50} y="50" width="2" height="160" fill="#fff" opacity=".08" /><rect x={72 + i * 50} y="50" width="2" height="160" fill="#000" opacity=".5" /></g>)}
          {/* 쇠 띠·못 */}
          {[62, 192].map((y) => <g key={y}><rect x="24" y={y} width="252" height="10" fill="#4a4640" /><rect x="24" y={y} width="252" height="10" fill="url(#zk-metal)" /><rect x="24" y={y} width="252" height="10" fill="url(#zk-rust)" />{[34, 84, 134, 184, 234, 266].map((x) => <circle key={x} cx={x} cy={y + 5} r="2.4" fill="#2a2622" stroke="#8a847a" strokeWidth=".7" />)}</g>)}
        </Box3>
        <Chain d="M30 70 q120 90 240 0" /><Chain d="M30 190 q120 -80 240 0" />
        <Hot label="자물쇠" onClick={tap}>
          <g transform="translate(150 130)">
            <ellipse cx="4" cy="44" rx="30" ry="6" fill="#000" opacity=".5" />
            <path d="M-20 -6 v-20 a20 20 0 0 1 40 0 v20" fill="none" stroke="#4a4436" strokeWidth="9" />
            <path d="M-20 -6 v-20 a20 20 0 0 1 40 0 v20" fill="none" stroke="#a8a08a" strokeWidth="4" transform="translate(-1.5 0)" />
            <path d="M26 -6 l6 -4 v46 l-6 4z" fill="#3e3828" />
            <rect x="-26" y="-6" width="52" height="46" rx="5" fill="#6d6450" /><rect x="-26" y="-6" width="52" height="46" rx="5" fill="url(#zk-metal)" /><rect x="-26" y="-6" width="52" height="46" rx="5" fill="url(#zk-rust)" />
            <rect x="-24" y="-4" width="48" height="3" rx="1.5" fill="#fff" opacity=".3" />
            <circle cy="12" r="6" fill="#000" /><rect x="-2.5" y="12" width="5" height="16" fill="#000" /><circle cx="-1" cy="11" r="2" fill="#3a3a3a" />
          </g>
        </Hot>
        <Drip x={40} y={220} len={40} w={4} c="#5e0909" /><Drip x={250} y={220} len={44} w={4} c="#5e0909" bend={-3} />
      </Z>
    </Shake>
  );
}
// 사진(가방에서 보기) — 앞면 ↔ 뒷면
export function PhotoView() {
  const [back, setBack] = useState(false);
  const tally = (n) => { const out = []; for (let i = 0; i < n; i++) { const g = Math.floor(i / 5), k = i % 5; out.push(k === 4 ? <path key={i} d={`M${g * 30 - 2} 18 L${g * 30 + 22} 2`} stroke="#22304a" strokeWidth="2.6" /> : <path key={i} d={`M${g * 30 + k * 5} 0 v20`} stroke="#22304a" strokeWidth="2.6" />); } return out; };
  return (
    <Col>
      <Box component="button" type="button" aria-label="사진 뒤집기" onClick={() => setBack((b) => !b)} sx={{ width: '78%', p: 0, border: 'none', bgcolor: 'transparent', cursor: 'pointer', WebkitTapHighlightColor: 'transparent' }}>
        <svg viewBox="0 0 240 280" width="100%" style={{ display: 'block', overflow: 'visible' }}>
          <ZDefs />
          <g transform="rotate(-3 120 140)">
            <rect x="14" y="12" width="220" height="266" fill="#000" opacity=".5" />
            <rect x="10" y="6" width="220" height="266" fill={back ? '#e8e2d2' : '#f1ede4'} stroke="#c9c2b0" />
            <rect x="10" y="6" width="220" height="266" fill="url(#zk-paper)" />
            {!back ? (
              <g>
                {/* 집 거실에서 찍은 가족사진(플래시): 엄마 · 현하 · 햄찌 셋. 엄마 얼굴만 빨간 크레용으로 박박 지워져 있다 */}
                <defs>
                  <clipPath id="ph-clip"><rect x="22" y="18" width="196" height="190" /></clipPath>
                  <radialGradient id="ph-flash" cx=".5" cy=".42" r=".75"><stop offset="0" stopColor="#fff6e0" stopOpacity=".35" /><stop offset=".6" stopColor="#fff6e0" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".45" /></radialGradient>
                </defs>
                <g clipPath="url(#ph-clip)">
                  {/* 벽지·걸레받이·마루 */}
                  <rect x="22" y="18" width="196" height="190" fill="#8a7a66" />
                  {[0, 1, 2, 3, 4, 5, 6].map((i) => <path key={i} d={`M${30 + i * 30} 18 v120`} stroke="#7a6a58" strokeWidth="9" opacity=".5" />)}
                  <rect x="22" y="136" width="196" height="6" fill="#5a4636" />
                  <rect x="22" y="142" width="196" height="66" fill="#6e5038" />
                  {[156, 172, 190].map((y) => <path key={y} d={`M22 ${y} h196`} stroke="#5a3e2a" strokeWidth="1.4" />)}
                  {/* 벽의 작은 액자·창 */}
                  <rect x="160" y="34" width="38" height="30" fill="#e8dcc0" stroke="#4a3626" strokeWidth="3" /><path d="M166 58 l8 -12 l7 8 l5 -5 l7 9z" fill="#7a9a6a" />
                  {/* 엄마: 긴 머리, 원피스·앞치마 */}
                  <path d="M56 70 q-6 -34 26 -38 q32 4 26 38 l6 40 h-64z" fill="#2a1a12" />
                  <circle cx="82" cy="58" r="20" fill="#e6cdb4" />
                  <path d="M60 108 q22 -16 44 0 l10 60 h-64z" fill="#c4507c" />
                  <path d="M70 116 h24 l6 50 h-36z" fill="#f2ece0" /><path d="M70 116 q12 8 24 0" stroke="#c9c0ae" strokeWidth="2" fill="none" />
                  <rect x="76" y="78" width="12" height="10" fill="#e6cdb4" />
                  <path d="M60 110 l-10 40 M104 110 l12 34" stroke="#e6cdb4" strokeWidth="7" strokeLinecap="round" />
                  <path d="M68 168 v22 M94 168 v22" stroke="#e6cdb4" strokeWidth="7" />
                  {/* 현하: 빨간 리본, 엄마 손을 잡고 웃는다 */}
                  <circle cx="150" cy="104" r="15" fill="#e8d0b8" />
                  <path d="M135 102 q0 -20 15 -20 q15 0 15 20 q-4 -10 -15 -11 q-11 1 -15 11z" fill="#3a2418" />
                  <path d="M150 86 l-10 -7 v12z M150 86 l10 -7 v12z" fill="#c41818" /><circle cx="150" cy="86" r="2.6" fill="#9a0c0c" />
                  <circle cx="145" cy="105" r="1.8" fill="#1a1a1a" /><circle cx="155" cy="105" r="1.8" fill="#1a1a1a" />
                  <path d="M145 111 q5 5 10 0" stroke="#7a2a2a" strokeWidth="1.6" fill="none" /><circle cx="141" cy="110" r="2.4" fill="#e89a9a" opacity=".7" /><circle cx="159" cy="110" r="2.4" fill="#e89a9a" opacity=".7" />
                  <path d="M138 120 h24 l6 34 h-36z" fill="#f2d24a" />
                  <path d="M138 124 q-12 4 -22 18" stroke="#e8d0b8" strokeWidth="6" strokeLinecap="round" fill="none" />
                  <path d="M142 154 v20 M158 154 v20" stroke="#e8d0b8" strokeWidth="6" />
                  {/* 햄찌 셋(앞줄 방석 위) */}
                  <ellipse cx="120" cy="192" rx="90" ry="12" fill="#a8546a" />
                  {['#efe2c8', '#8e5e34', '#d8a24e'].map((c, i) => { const x = 66 + i * 54; return (
                    <g key={i} transform={`translate(${x} 182)`}>
                      <circle cx="-11" cy="-12" r="5" fill={c} /><circle cx="11" cy="-12" r="5" fill={c} /><circle cx="-11" cy="-12" r="2.4" fill="#e8a0a8" /><circle cx="11" cy="-12" r="2.4" fill="#e8a0a8" />
                      <ellipse rx="18" ry="14" fill={c} /><ellipse cy="5" rx="10" ry="7" fill="#fff" opacity=".55" />
                      <circle cx="-6" cy="-3" r="2.2" fill="#111" /><circle cx="6" cy="-3" r="2.2" fill="#111" /><circle cx="-5.4" cy="-3.6" r=".7" fill="#fff" /><circle cx="6.6" cy="-3.6" r=".7" fill="#fff" />
                      <ellipse cy="1.5" rx="2" ry="1.4" fill="#d86a7a" /><circle cx="-11" cy="2" r="2.6" fill="#f0a0a8" opacity=".6" /><circle cx="11" cy="2" r="2.6" fill="#f0a0a8" opacity=".6" />
                      <path d="M-5 11 v2 M5 11 v2" stroke="#d86a7a" strokeWidth="2" strokeLinecap="round" />
                    </g>
                  ); })}
                  <rect x="22" y="18" width="196" height="190" fill="url(#ph-flash)" />
                  {/* 엄마 얼굴: 빨간 크레용으로 박박 + 손톱으로 긁은 자국 */}
                  <path d="M64 46 l34 -6 l-36 12 l38 -4 l-38 12 l38 -3 l-36 12 l34 -2 l-30 9 l26 0" stroke="#b80e0e" strokeWidth="4.2" fill="none" strokeLinejoin="round" strokeLinecap="round" opacity=".92" />
                  <path d="M66 40 l30 38 M98 42 l-28 36" stroke="#f4eee2" strokeWidth="1.4" opacity=".8" />
                  {/* 크레용 글씨·화살표 */}
                  <path d="M118 44 q-8 2 -14 8 m0 0 l2 -7 m-2 7 l7 -2" stroke="#b80e0e" strokeWidth="2.2" fill="none" strokeLinecap="round" />
                  <text x="122" y="44" fontSize="15" fill="#b80e0e" fontFamily={kidFont} transform="rotate(-6 122 44)">아니야</text>
                </g>
                <rect x="22" y="18" width="196" height="190" fill="url(#zk-glass)" />
                <text x="120" y="244" fontSize="18" textAnchor="middle" fill="#2c2a40" fontFamily={kidFont}>우리 가족 ♡</text>
                {/* 뒷면 글씨가 살짝 비친다 + 오른쪽 아래 모서리가 들려 뒷면이 보인다 */}
                <path d="M36 226 q6 -6 12 0 t12 0 t12 0 M168 222 q8 8 16 0 t14 2" stroke="#22304a" strokeWidth="2" fill="none" opacity=".07" />
                <path d="M230 236 l-36 36 h36z" fill="#000" opacity=".25" />
                <path d="M230 240 q-14 6 -32 32 q22 -4 32 -32z" fill="#e8e2d2" stroke="#c9c2b0" />
                <path d="M222 252 v10 M216 258 v8" stroke="#22304a" strokeWidth="1.6" opacity=".7" />
              </g>
            ) : (
              <g fontFamily={kidFont} fontSize="20" fill="#22304a">
                {[['콩이', 7], ['솜이', 9], ['밤이', 3]].map(([nm, n], i) => (
                  <g key={nm} transform={`translate(30 ${50 + i * 70})`}>
                    <text x="0" y="16">{nm}</text>
                    <g transform="translate(64 0)">{tally(n)}</g>
                  </g>
                ))}
                <text x="120" y="258" fontSize="13" textAnchor="middle" fill="#9b0d0d">잊지 마</text>
              </g>
            )}
            <rect x="10" y="6" width="220" height="266" fill="url(#zk-vig)" />
            <path d={back ? 'M10 18 l12 -12 M230 260 l-12 12' : 'M10 18 l12 -12'} stroke="#c9c2b0" strokeWidth="3" />
          </g>
        </svg>
      </Box>
    </Col>
  );
}

// ═══════════════ 2방 ═══════════════
// 병원 타일 벽(확대 배경)
const Tile = ({ c = '#2c3532', y0 = -20, y1 = 280 }) => (
  <g pointerEvents="none" mask="url(#zk-fade)">
    <rect x="-30" y={y0} width="360" height={y1 - y0} fill={c} />
    {Array.from({ length: Math.ceil((y1 - y0) / 30) }, (_, i) => <rect key={`h${i}`} x="-30" y={y0 + i * 30} width="360" height="1.4" fill="#000" opacity=".35" />)}
    {Array.from({ length: 13 }, (_, i) => <rect key={`v${i}`} x={-30 + i * 30} y={y0} width="1.4" height={y1 - y0} fill="#000" opacity=".35" />)}
    <rect x="-30" y={y0} width="360" height={y1 - y0} fill="url(#zk-grime)" />
    <rect x="-30" y={y0} width="360" height={y1 - y0} fill="url(#zk-rust)" opacity=".4" />
  </g>
);
export function R2Lightbox({ api }) {
  const placed = api.flag('r2.film'), flip = api.flag('r2.flipOn');
  const [rat, rattle] = useRattle();
  const tap = () => {
    if (!placed) { if (api.useSel('r2_film')) { api.take('r2_film'); api.set('r2.film'); } else rattle(); return; }
    api.set('r2.flipOn', flip ? 0 : 1); if (!flip) api.set('r2.flip');
  };
  return (
    <Shake n={rat}>
      <Z>
        <Tile y1={275} />
        <defs><radialGradient id="r2l-glow" cx=".5" cy=".45" r=".7"><stop offset="0" stopColor="#f6fbff" /><stop offset=".7" stopColor="#dbeefc" /><stop offset="1" stopColor="#a9c4d8" /></radialGradient></defs>
        <ellipse cx="150" cy="130" rx="170" ry="150" fill="#cfe8ff" opacity=".07" pointerEvents="none" />
        <Ground cx={160} cy={262} rx={140} ry={8} o={0.5} />
        <Box3 x={20} y={10} w={260} h={240} d={16} c="#3a423e" tex="brush">
          <Recess x={32} y={22} w={236} h={216} c="#9fb6c4" />
          <rect x="34" y="24" width="232" height="212" fill="url(#r2l-glow)" />
          {/* 형광등 줄 비침 */}
          {[80, 150, 220].map((x) => <rect key={x} x={x - 14} y="24" width="28" height="212" fill="#fff" opacity=".12" />)}
          <rect x="34" y="24" width="232" height="212" fill="url(#zk-grime)" opacity=".5" />
          {/* 필름 집게 */}
          {[96, 204].map((x) => <g key={x}><rect x={x - 12} y="14" width="24" height="14" rx="3" fill="#8a918d" /><rect x={x - 12} y="14" width="24" height="14" rx="3" fill="url(#zk-metal)" /><rect x={x - 2} y="26" width="4" height="8" fill="#5a625e" /></g>)}
          <circle cx="262" cy="244" r="3" fill={placed ? '#7dff9a' : '#3a6a44'} />
        </Box3>
        <Hot label={placed ? '필름 뒤집기' : '필름 끼우기'} onClick={tap}>
          <rect x="34" y="24" width="232" height="212" fill="transparent" />
          {placed && (
            <g transform={flip ? '' : 'translate(300 0) scale(-1 1)'}>
              <rect x="54" y="32" width="192" height="196" fill="#0b1320" />
              <g stroke="#d8ecff" fill="none" strokeWidth="3" opacity=".9">
                <ellipse cx="150" cy="80" rx="40" ry="32" /><circle cx="134" cy="76" r="8" /><circle cx="166" cy="76" r="8" />
                <path d="M150 112 V210" /><path d="M120 130 q30 -12 60 0 M118 148 q32 -12 64 0 M120 166 q30 -12 60 0 M124 184 q26 -10 52 0" />
                <path d="M118 130 l-26 30 M182 130 l26 30 M136 210 l-12 14 M164 210 l12 14" />
              </g>
              <rect x="128" y="150" width="44" height="22" rx="3" fill="#fff" opacity=".85" />
              <text x="150" y="167" fontSize="17" textAnchor="middle" fill="#0b1320" fontFamily="monospace" fontWeight="700">4729</text>
              <path d="M140 140 q10 6 20 0" stroke="#fff" strokeWidth="1.5" fill="none" opacity=".6" />
              <text x="64" y="48" fontSize="10" fill="#9fc4e8" fontFamily="monospace">PT-444</text>
            </g>
          )}
          {placed && <rect x="54" y="32" width="192" height="196" fill="url(#zk-glass)" pointerEvents="none" />}
        </Hot>
      </Z>
    </Shake>
  );
}
const BOTTLES = [{ c: '#b31b1b', n: 8 }, { c: '#2c8a3c', n: 5 }, { c: '#2a4fb0', n: 3 }, { c: '#d0a51a', n: 1 }];
const SHELF_ORDER = [3, 0, 2, 1];   // 선반에 놓인 순서(노랑·빨강·파랑·초록)
export function R2Shelf({ api }) {
  const [turn, setTurn] = useState([false, false, false, false]);
  const [eyes, setEyes] = useState(false);
  return (
    <Z>
      <Tile y1={275} />
      <Grads cyl={[...BOTTLES.map((b) => b.c), '#dddddd', '#f2efe6', '#a9c9b2']} ball={['#efe9dc']} />
      {/* 선반 판 + 받침 */}
      <Ground cx={150} cy={222} rx={170} ry={10} />
      <Box3 x={-6} y={200} w={300} h={12} d={22} c="#6b6f6c" tex="brush" />
      {[30, 250].map((x) => <path key={x} d={`M${x} 212 v14 h16`} stroke="#4a4e4b" strokeWidth="5" fill="none" />)}
      {SHELF_ORDER.map((bi, slot) => { const b = BOTTLES[bi], t = turn[slot]; return (
        <Hot key={slot} label="약병 돌려 보기" onClick={() => { setTurn((a) => a.map((x, j) => (j === slot ? !x : x))); if (!api.flag('r2.seenBottles')) api.set('r2.seenBottles'); }}>
          <g transform={`translate(${22 + slot * 52} 70)`}>
            <ellipse cx="26" cy="131" rx="26" ry="5" fill="#000" opacity=".55" />
            {/* 병뚜껑(원기둥) */}
            <ellipse cx="22" cy="-16" rx="12" ry="3" fill="#eee" />
            <rect x="10" y="-16" width="24" height="16" fill={`url(#${cylId('#dddddd')})`} />
            {[-12, -8, -4].map((y) => <rect key={y} x="10" y={y} width="24" height="1" fill="#000" opacity=".2" />)}
            <rect x="14" y="0" width="16" height="6" fill={shade(b.c, 0.6)} />
            {/* 병 몸통: 유리 원기둥 + 속 약물 */}
            <rect width="44" height="130" rx="10" fill={`url(#${cylId(b.c)})`} opacity=".95" />
            <rect x="2" y="10" width="40" height="118" rx="9" fill="#000" opacity=".15" />
            <path d="M3 14 h38" stroke={shade(b.c, 1.5)} strokeWidth="1.5" opacity=".6" />
            <ellipse cx="22" cy="128" rx="20" ry="3" fill={shade(b.c, 0.4)} />
            <rect x="7" y="8" width="5" height="116" rx="2.5" fill="#fff" opacity=".3" /><rect x="33" y="14" width="2" height="100" rx="1" fill="#fff" opacity=".18" />
            {/* 라벨(병에 감겨 휘어짐) */}
            <path d="M5 56 q17 -3 34 0 v44 q-17 -3 -34 0z" fill={`url(#${cylId('#f2efe6')})`} />
            <path d="M5 56 q17 -3 34 0 v44 q-17 -3 -34 0z" fill="url(#zk-paper)" />
            {t ? <text x="22" y="88" fontSize="28" textAnchor="middle" fill="#1d1d1d" fontFamily="monospace" fontWeight="700">{b.n}</text>
              : <g transform="translate(22 76)"><circle r="9" fill="#1d1d1d" /><circle cx="-3.4" cy="-1" r="2.4" fill="#f2efe6" /><circle cx="3.4" cy="-1" r="2.4" fill="#f2efe6" /><path d="M-8 12 l16 -6 M-8 6 l16 6" stroke="#1d1d1d" strokeWidth="2" /></g>}
          </g>
        </Hot>
      ); })}
      <Hot label="눈알 병" onClick={() => setEyes((e) => !e)}>
        <g transform="translate(236 216)">
          <ellipse cx="30" cy="42" rx="30" ry="5" fill="#000" opacity=".5" />
          <rect x="4" y="-8" width="48" height="10" rx="3" fill="#7a6a4a" /><rect x="4" y="-8" width="48" height="10" rx="3" fill="url(#zk-metal)" />
          <rect width="56" height="40" rx="6" fill={`url(#${cylId('#a9c9b2')})`} opacity=".6" stroke="#dfe" strokeOpacity=".5" />
          <rect x="2" y="12" width="52" height="27" rx="5" fill="#6a8a5a" opacity=".35" />
          {[[14, 20], [30, 26], [44, 18], [24, 32]].map(([x, y], i) => <g key={i}><circle cx={x} cy={y} r="7" fill={`url(#${ballId('#efe9dc')})`} /><path d={`M${x - 5} ${y + 2} q2 -2 4 0`} stroke="#b33" strokeWidth=".6" fill="none" /><circle cx={x + (eyes ? -3 : 2)} cy={y + (eyes ? -2 : 1)} r="3" fill={eyes ? '#900' : '#2a4a7a'} /><circle cx={x + (eyes ? -3 : 2)} cy={y + (eyes ? -2 : 1)} r="1.3" fill="#000" /><circle cx={x - 2} cy={y - 3} r="1.2" fill="#fff" opacity=".8" /></g>)}
          <rect x="5" y="3" width="4" height="34" rx="2" fill="#fff" opacity=".35" />
        </g>
      </Hot>
    </Z>
  );
}
// 진료 약장(철제 몸통 + 유리문)
const MedCab = ({ children, glass = true }) => (
  <g>
    <Ground cx={160} cy={254} rx={140} ry={10} />
    <Box3 x={40} y={10} w={220} h={240} d={20} c="#b9c1bd" tex="brush" edge="#5d6662">
      {children}
      {glass && <g><rect x="56" y="26" width="188" height="200" fill="url(#zk-glass)" /><path d="M70 40 l40 110" stroke="#dfe" strokeWidth="4" opacity=".25" /><path d="M200 30 l30 70" stroke="#dfe" strokeWidth="2" opacity=".18" /></g>}
      <rect x="40" y="10" width="220" height="240" fill="url(#zk-rust)" opacity=".5" />
    </Box3>
  </g>
);
export function R2Cabinet({ api }) {
  const open = api.flag('r2.cabinet');
  if (!open) return (
    <Col>
      <Z h="26vh">
        <Tile y1={265} />
        <MedCab>
          <Recess x={56} y={26} w={188} h={200} c="#25302c" />
          {[96, 166].map((y) => <rect key={y} x="58" y={y} width="184" height="4" fill="#7d8682" opacity=".7" />)}
          {[[80, 92], [104, 90], [140, 92], [190, 162], [214, 160]].map(([x, y], i) => <g key={i} opacity=".55"><rect x={x - 7} y={y - 24} width="14" height="24" rx="3" fill="#4a1a1a" /></g>)}
          <rect x="88" y="60" width="124" height="80" fill="#0b1320" opacity=".3" />
          <Knob x={226} y={118} w={8} h={26} c="#9aa29e" />
        </MedCab>
      </Z>
      <DigitLock n={4} tone="#8e958f" dark="#3a403c" onTry={(v) => { if (api.check('r2.cabinet', v)) { setTimeout(() => api.set('r2.cabinet'), 650); return true; } return false; }} />
    </Col>
  );
  return (
    <Z>
      <Tile y1={275} />
      <Grads cyl={['#6a1a1a']} />
      <MedCab glass={false}>
        <Recess x={56} y={26} w={188} h={200} c="#101614" />
        <path d="M56 26 h188 l-12 10 h-164z" fill="#000" opacity=".5" /><path d="M56 26 v200 l12 -10 v-180z" fill="#1c2421" />
        <Box3 x={58} y={124} w={184} h={6} d={10} c="#7d8682" tex="brush" wear={false} grime={false} />
        {[[80, 118], [110, 118], [190, 118]].map(([x, y], i) => <g key={i}><ellipse cx={x + 1} cy={y} rx="9" ry="2.4" fill="#000" opacity=".5" /><rect x={x - 8} y={y - 30} width="16" height="30" rx="3" fill={`url(#${cylId('#6a1a1a')})`} opacity=".85" /><rect x={x - 6} y={y - 34} width="12" height="5" fill="#bbb" /></g>)}
        <g transform="translate(70 200)"><path d="M2 4 l60 -14 l4 6 l-58 16z" fill="#000" opacity=".4" /><path d="M0 0 l60 -14 l4 6 l-58 16z" fill="#c9ccc8" /><path d="M0 0 l60 -14 l1 2 l-60 14z" fill="#fff" opacity=".5" /><path d="M60 -14 l16 -4" stroke="#c9ccc8" strokeWidth="3" /><Stain x={30} y={-2} r={10} c="#7a0909" o={1} /></g>
      </MedCab>
      {/* 열린 유리문(오른쪽으로 젖혀짐) */}
      <path d="M260 10 l32 16 v214 l-32 10z" fill="#b9c1bd" /><path d="M266 24 l20 10 v190 l-20 8z" fill="#3f504a" opacity=".6" /><path d="M266 24 l20 10 v190 l-20 8z" fill="url(#zk-glass)" />
      {!api.has('r2_film') && !api.flag('r2.film') && <Item id="r2_film" x={150} y={70} s={70} onTake={() => api.give('r2_film')} />}
    </Z>
  );
}
export function R2Mirror({ api }) {
  const dark = api.flag('r2.dark');
  useEffect(() => {
    if (dark) { if (!api.flag('r2.seenArrows')) api.set('r2.seenArrows'); return undefined; }
    if (api.flag('r2.mirrorScare')) return undefined;
    const t = setTimeout(() => { api.set('r2.mirrorScare'); api.scare('mirror'); }, 1400);
    return () => clearTimeout(t);
  }, [dark]);   // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Z>
      <Tile y1={280} c={dark ? '#0a0d0c' : '#2c3532'} />
      <defs><linearGradient id="r2m-glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#8aa09a" /><stop offset=".55" stopColor="#5e716c" /><stop offset="1" stopColor="#3e4e4a" /></linearGradient></defs>
      {/* 거울 틀(두께) */}
      <Box3 x={36} y={2} w={228} h={208} d={10} c="#8a948f" tex="brush">
        <rect x="50" y="16" width="200" height="180" fill={dark ? '#050806' : 'url(#r2m-glass)'} />
        <path d="M50 16 h200 v180 h-200z" fill="none" stroke="#000" strokeOpacity=".5" strokeWidth="2" />
        {[[44, 8], [256, 8], [44, 202], [256, 202]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2.6" fill="#4a524e" stroke="#c9d0cc" strokeWidth=".6" />)}
      </Box3>
      {!dark && <g><path d="M60 180 L230 30" stroke="#a9bdb7" strokeWidth="8" opacity=".25" /><path d="M80 190 L240 50" stroke="#a9bdb7" strokeWidth="3" opacity=".15" /><ellipse cx="150" cy="150" rx="26" ry="22" fill="#c9a57a" opacity=".7" /><circle cx="141" cy="146" r="3" fill="#111" /><circle cx="159" cy="146" r="3" fill="#111" />
        <path d="M200 196 V90 q10 -30 22 0 V196z" fill="#1b2420" opacity={api.flag('r2.mirrorScare') ? 0.5 : 0} />
        {/* 은박 벗겨진 얼룩 */}
        <path d="M50 160 q20 -8 30 10 q6 16 -10 26 h-20z M226 16 q24 4 24 24 q-14 4 -24 -24z" fill="#1c2421" opacity=".7" />
        <rect x="50" y="16" width="200" height="180" fill="url(#zk-glass)" /></g>}
      {dark && (
        <g fill="none" stroke="#a6ffbf" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" style={{ filter: 'drop-shadow(0 0 4px #5dff86)' }}>
          <text x="150" y="58" fontSize="22" textAnchor="middle" fill="#a6ffbf" stroke="none" fontFamily={kidFont} transform="translate(300 0) scale(-1 1)">사물함</text>
          {['L', 'L', 'U', 'R', 'D'].map((d, i) => { const x = 74 + i * 38, y = 120; const a = { L: `M${x + 12} ${y} H${x - 12} M${x - 4} ${y - 8} L${x - 12} ${y} L${x - 4} ${y + 8}`, R: `M${x - 12} ${y} H${x + 12} M${x + 4} ${y - 8} L${x + 12} ${y} L${x + 4} ${y + 8}`, U: `M${x} ${y + 12} V${y - 12} M${x - 8} ${y - 4} L${x} ${y - 12} L${x + 8} ${y - 4}`, D: `M${x} ${y - 12} V${y + 12} M${x - 8} ${y + 4} L${x} ${y + 12} L${x + 8} ${y + 4}` }[d]; return <path key={i} d={a} />; })}
          <path d="M70 160 q80 20 160 0" strokeWidth="2" opacity=".4" />
        </g>
      )}
      <path d="M70 40 l40 50 l-14 16 l40 60" stroke="#1f2a27" strokeWidth="2" fill="none" />
      <path d="M71 40 l40 50 l-14 16 l40 60" stroke="#fff" strokeWidth=".6" fill="none" opacity=".25" />
      {/* 세면대(도자기) */}
      <Ground cx={150} cy={262} rx={150} ry={8} o={0.5} />
      <path d="M20 218 L32 208 H292 L280 218z" fill="#e6ebe8" /><ellipse cx="156" cy="213" rx="70" ry="4" fill="#5a625e" opacity=".8" />
      <rect x="20" y="218" width="260" height="26" rx="4" fill="#c9cfcc" /><rect x="20" y="218" width="260" height="26" rx="4" fill="url(#zk-lv)" /><rect x="20" y="218" width="260" height="26" rx="4" fill="url(#zk-grime)" />
      <path d="M280 218 L292 208 V232 L280 244z" fill="#8e9592" />
      <Drip x={130} y={220} len={34} w={4} />
    </Z>
  );
}
// 철제 사물함 몸통
const LockerBody = ({ children, h = 200 }) => (
  <g>
    <Ground cx={160} cy={h + 6} rx={110} ry={9} />
    <Box3 x={70} y={0} w={160} h={h} d={18} c="#4b5a62" tex="brush" edge="#1d2428">
      <rect x="70" y="0" width="160" height={h} fill="url(#zk-rust)" />
      {children}
    </Box3>
  </g>
);
export function R2Locker({ api }) {
  const open = api.flag('r2.locker');
  if (!open) return (
    <Col>
      <Z h="24vh">
        <Tile y1={215} />
        <LockerBody>
          {[0, 1, 2, 3, 4, 5].map((i) => <g key={i}><rect x="100" y={20 + i * 10} width="100" height="5" rx="2" fill="#1d2428" /><rect x="100" y={24 + i * 10} width="100" height="1.4" fill="#fff" opacity=".18" /></g>)}
          <rect x="76" y="96" width="148" height="3" fill="#000" opacity=".3" />
          <Knob x={196} y={110} w={8} h={30} c="#8a949a" />
          <rect x="130" y="150" width="40" height="22" fill="#d8d2c0" opacity=".6" /><rect x="130" y="150" width="40" height="22" fill="url(#zk-paper)" />
          <Drip x={110} y={150} len={44} w={5} />
        </LockerBody>
      </Z>
      <DirLock len={5} onTry={(v) => { if (api.check('r2.locker', v)) { setTimeout(() => api.set('r2.locker'), 350); return true; } return false; }} />
    </Col>
  );
  return (
    <Z>
      <Tile y1={270} />
      <Grads cyl={['#d9dcd6']} />
      <LockerBody h={250}>
        <Recess x={76} y={4} w={148} h={242} c="#13181b" />
        <path d="M76 4 h148 l-10 8 h-128z" fill="#000" opacity=".5" />
        <Box3 x={78} y={88} w={144} h={5} d={10} c="#29333a" tex="brush" wear={false} grime={false} />
        <path d="M96 20 v60 M106 20 v50" stroke="#ddd" strokeWidth="3" /><path d="M92 20 h20" stroke="#ddd" strokeWidth="3" />
        <path d="M97 20 v60" stroke="#fff" strokeWidth="1" opacity=".5" />
        {/* 걸린 가운 */}
        <g transform="translate(150 50)"><path d="M-14 -20 q14 -10 28 0 v40 h-28z" fill={`url(#${cylId('#d9dcd6')})`} opacity=".95" /><path d="M-4 -18 v36 M4 -18 v36" stroke="#9aa09a" strokeWidth="1" /><Stain x={0} y={10} r={9} c="#7a0909" o={0.8} /></g>
      </LockerBody>
      {/* 열린 문짝 */}
      <path d="M230 0 l50 20 v210 l-50 20z" fill="#3b4850" /><path d="M230 0 l50 20 v210 l-50 20z" fill="url(#zk-brush)" /><path d="M230 0 l50 20 v210 l-50 20z" fill="url(#zk-rust)" />
      {[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M244 ${30 + i * 10} l26 9`} stroke="#1d2428" strokeWidth="3.4" />)}
      {!api.has('r2_handle') && !api.flag('r2.handle') && <Item id="r2_handle" x={130} y={160} s={70} onTake={() => api.give('r2_handle')} />}
      {!api.has('r2_memo') && <Hot label="메모 줍기" onClick={() => { api.give('r2_memo'); api.read('r2_memo'); }}><Sheet x={166} y={196} w={46} h={40} c="#cfc7b3" rot={8} fold={false}>{[8, 16, 24].map((y) => <rect key={y} x="172" y={196 + y} width="30" height="2.4" fill="#6a6050" />)}</Sheet></Hot>}
    </Z>
  );
}
export function R2Door({ api }) {
  const handle = api.flag('r2.handle');
  const [rat, rattle] = useRattle();
  const hole = () => { if (handle) return; if (api.useSel('r2_handle')) { api.take('r2_handle'); api.set('r2.handle'); } else rattle(); };
  return (
    <Col gap={10}>
      <Shake n={rat}>
        <Z h="26vh">
          <Tile y1={240} />
          {/* 문틀 */}
          <path d="M48 0 h204 v236 h-12 v-224 h-180 v224 h-12z" fill="#3a423e" /><path d="M48 0 h204 v236 h-12 v-224 h-180 v224 h-12z" fill="url(#zk-brush)" />
          <Box3 x={60} y={12} w={180} h={224} d={6} c="#56605c" tex="brush" edge="#2a302d" noTop>
            <Box3 x={78} y={24} w={144} h={80} d={3} c="#47504c" tex="brush" noSide />
            <Recess x={86} y={32} w={50} h={30} c="#1c2420" /><text x="111" y="54" fontSize="16" textAnchor="middle" fill="#7fe08f" fontFamily="monospace" style={{ filter: 'drop-shadow(0 0 3px #3a8a4a)' }}>444</text>
            <rect x="148" y="34" width="62" height="58" fill="#0e1412" /><rect x="148" y="34" width="62" height="58" fill="url(#zk-glass)" />
            <path d="M152 38 l54 50 M206 38 l-54 50" stroke="#556" strokeWidth=".8" opacity=".5" />
            <rect x="60" y="12" width="180" height="224" fill="url(#zk-rust)" opacity=".6" />
            {[0, 1, 2].map((i) => <rect key={i} x="70" y={200 + i * 10} width="160" height="1" fill="#000" opacity=".3" />)}
          </Box3>
          <Hot label={handle ? '손잡이' : '손잡이 구멍'} onClick={hole}>
            {handle ? <Knob x={70} y={132} w={60} h={16} c="#b8bcb6" /> : <><circle cx="94" cy="144" r="18" fill="transparent" /><circle cx="94" cy="144" r="13" fill="#3a423e" /><circle cx="94" cy="144" r="13" fill="url(#zk-metal)" /><circle cx="94" cy="144" r="8" fill="#0a0a0a" /><path d="M88 140 a8 8 0 0 1 12 0" stroke="#000" strokeWidth="3" fill="none" /></>}
          </Hot>
          <Hand x={180} y={170} r={-12} s={2.2} o={0.7} /><Hand x={210} y={200} r={10} s={1.8} o={0.6} />
          <Drip x={100} y={156} len={70} w={4} />
        </Z>
      </Shake>
      <Keypad len={4} disabled={!handle} onTry={(v) => { if (api.check('r2.door', v)) { setTimeout(() => { api.set('r2.exit'); api.close(); }, 500); return true; } api.quake(); return false; }} />
    </Col>
  );
}
// 병원 침대(철 틀 + 매트리스), off = 시트 걷힘
function HospBed({ off, children }) {
  const top = 'M10 140 L40 112 H300 L270 140z';
  return (
    <g>
      <Ground cx={155} cy={232} rx={160} ry={12} />
      {/* 다리·바퀴 */}
      {[24, 252].map((x) => <g key={x}><rect x={x} y="160" width="8" height="64" fill="url(#zk-bar)" /><circle cx={x + 4} cy="228" r="6" fill="#222" /><circle cx={x + 2} cy="226" r="2" fill="#666" /></g>)}
      <Box3 x={10} y={152} w={260} h={12} d={40} c="#8a918d" tex="brush" noTop />
      {/* 매트리스 */}
      <path d={top} fill={off ? '#7e8682' : '#e8ece6'} /><path d={top} fill="url(#zk-cloth)" /><path d={top} fill="url(#zk-top)" />
      <rect x="10" y="140" width="260" height="14" fill={off ? '#6e7672' : '#d6dbd5'} /><rect x="10" y="140" width="260" height="14" fill="url(#zk-lv)" />
      <path d="M270 140 L300 112 V126 L270 154z" fill={off ? '#555c59' : '#a9aea8'} />
      {/* 머리 쪽 철 난간 */}
      <path d="M40 112 V70 H70 V112" stroke="url(#zk-bar)" strokeWidth="5" fill="none" />
      <path d="M40 80 H70 M40 95 H70" stroke="#8a918d" strokeWidth="3" />
      {children}
    </g>
  );
}
export function R2Curtain({ api }) {
  const open = api.flag('r2.curtain');
  return (
    <Z>
      <Tile y1={280} />
      <defs>
        <pattern id="r2c-folds" width="40" height="260" patternUnits="userSpaceOnUse"><rect width="40" height="260" fill="#8fa69a" /><rect width="12" height="260" fill="#000" opacity=".22" /><rect x="14" width="8" height="260" fill="#fff" opacity=".12" /><rect x="30" width="10" height="260" fill="#000" opacity=".1" /></pattern></defs>
      {/* 커튼 레일 */}
      <rect x="-10" y="0" width="320" height="8" rx="4" fill="#8a918d" /><rect x="-10" y="0" width="320" height="8" rx="4" fill="url(#zk-metal)" />
      {open ? (
        <g>
          <HospBed off>
            <path d="M80 136 h40 M160 136 h40" stroke="#2c2c2c" strokeWidth="8" /><path d="M80 134 h40 M160 134 h40" stroke="#555" strokeWidth="2" />
            <Stain x={150} y={132} r={60} c="#6e0a0a" o={0.75} />
          </HospBed>
          <text x="150" y="226" fontSize="14" textAnchor="middle" fill="#7a0909" fontFamily={kidFont}>443</text>
          {/* 한쪽으로 몰린 커튼 */}
          <path d="M0 8 h40 q-14 100 6 250 h-46z" fill="url(#r2c-folds)" /><path d="M0 8 h40 q-14 100 6 250 h-46z" fill="url(#zk-grime)" />
          <path d="M40 8 q-14 100 6 250" stroke="#000" strokeOpacity=".4" strokeWidth="3" fill="none" />
          {[4, 18, 32].map((x) => <circle key={x} cx={x} cy="6" r="3" fill="#bfc6c2" />)}
        </g>
      ) : (
        <Hot label="커튼 젖히기" onClick={() => { api.set('r2.curtain'); if (!api.flag('r2.curtainScare')) { api.set('r2.curtainScare'); setTimeout(() => api.scare('curtain'), 600); } }}>
          <path d="M0 8 h300 q-16 80 0 140 q16 60 -8 112 h-292z" fill="url(#r2c-folds)" />
          <path d="M0 8 h300 q-16 80 0 140 q16 60 -8 112 h-292z" fill="url(#zk-grime)" />
          <path d="M0 8 h300 q-16 80 0 140 q16 60 -8 112 h-292z" fill="url(#zk-lv)" />
          {[30, 80, 130, 180, 230, 270].map((x) => <path key={x} d={`M${x} 10 q-10 120 4 248`} stroke="#4f6658" strokeWidth="3" fill="none" opacity=".6" />)}
          {Array.from({ length: 15 }, (_, i) => <circle key={i} cx={10 + i * 20} cy="6" r="3" fill="#bfc6c2" />)}
          <path d="M-2 260 q30 -6 60 0 q30 6 60 0 q30 -6 60 0 q30 6 60 0 q30 -6 52 0" stroke="#4f6658" strokeWidth="3" fill="none" />
          {/* 커튼 뒤 사람 그림자 */}
          <path d="M120 70 q30 -40 60 0 v150 h-60z" fill="#000" opacity=".25" />
          <ellipse cx="140" cy="96" rx="4" ry="2" fill="#fff" opacity=".15" /><ellipse cx="160" cy="96" rx="4" ry="2" fill="#fff" opacity=".15" />
          <Stain x={210} y={230} r={10} c="#5e0909" o={0.6} />
        </Hot>
      )}
    </Z>
  );
}
export function R2Bed({ api }) {
  const off = api.flag('r2.sheet');
  return (
    <Z>
      <Tile y1={280} />
      {off ? (
        <g>
          <HospBed off>
            <path d="M60 136 h70 M170 136 h70" stroke="#2c2c2c" strokeWidth="10" /><path d="M60 133 h70 M170 133 h70" stroke="#555" strokeWidth="2" />
            {[64, 126, 174, 236].map((x) => <rect key={x} x={x - 4} y="130" width="8" height="12" rx="1" fill="#9a9a90" stroke="#444" strokeWidth=".6" />)}
            <Stain x={150} y={142} r={74} c="#5e0909" o={0.85} />
          </HospBed>
          <g transform="translate(206 120)"><rect x="2" y="3" width="60" height="16" rx="8" fill="#000" opacity=".4" /><rect width="60" height="16" rx="8" fill="#e8ece6" /><rect width="60" height="16" rx="8" fill="url(#zk-lv)" /><text x="30" y="12" fontSize="10" textAnchor="middle" fill="#333" fontFamily="monospace">443 콩이</text></g>
          {!api.has('r2_nurse') && <Hot label="쪽지 줍기" onClick={() => { api.give('r2_nurse'); api.read('r2_nurse'); }}><Sheet x={70} y={100} w={56} h={44} c="#ded6c2" rot={-10} fold={false}>{[10, 20, 30].map((y) => <rect key={y} x="78" y={100 + y} width="36" height="3" fill="#6a6050" />)}</Sheet></Hot>}
        </g>
      ) : (
        <Hot label="시트 걷기" onClick={() => { api.set('r2.sheet'); api.bugs('roach'); }}>
          <HospBed>
            {/* 덮인 시트: 가장자리가 흘러내림 */}
            <path d="M10 140 L40 108 Q170 96 300 108 L270 140 Q140 128 10 140z" fill="#e8ece6" /><path d="M10 140 L40 108 Q170 96 300 108 L270 140 Q140 128 10 140z" fill="url(#zk-cloth)" />
            <path d="M10 140 Q140 128 270 140 v24 q-8 6 -16 0 q-10 8 -20 0 q-110 -6 -224 0z" fill="#d6dbd5" /><path d="M10 140 Q140 128 270 140 v24 q-8 6 -16 0 q-10 8 -20 0 q-110 -6 -224 0z" fill="url(#zk-lv)" />
            <path d="M80 120 q40 -10 80 0 q30 6 60 -2" stroke="#b8beb6" strokeWidth="2" fill="none" />
            <Stain x={150} y={128} r={46} c="#7a0b0b" o={0.6} />
            <path d="M120 116 q20 -14 40 0" stroke="#7a0b0b" strokeWidth="3" fill="none" />
          </HospBed>
        </Hot>
      )}
    </Z>
  );
}
export function R2Chart({ api }) {
  return (
    <DocPick api={api} id="r2_chart">
      <Hot label="차트 집기" onClick={() => api.give('r2_chart')}>
        <Ground cx={160} cy={222} rx={90} ry={10} />
        <Box3 x={80} y={10} w={140} h={200} d={5} c="#7b5a3a" tex="wood">
          <Sheet x={90} y={34} w={120} h={166} c="#eef0e8" fold={false}>
            {[0, 1, 2, 3, 4, 5, 6].map((i) => <rect key={i} x="100" y={54 + i * 18} width={90 - (i % 3) * 14} height="4" fill="#666" />)}
            <Stain x={180} y={180} r={18} c="#7a0909" o={0.6} />
          </Sheet>
          {/* 집게 */}
          <path d="M122 4 h56 v26 h-56z" fill="#9a9a9a" /><path d="M122 4 h56 v26 h-56z" fill="url(#zk-metal)" /><path d="M132 4 a18 10 0 0 1 36 0" fill="none" stroke="#bbb" strokeWidth="4" />
          <rect x="126" y="26" width="48" height="4" fill="#000" opacity=".4" />
        </Box3>
      </Hot>
    </DocPick>
  );
}
export function R2Ledger({ api }) {
  return (
    <DocPick api={api} id="r2_ledger">
      <Hot label="명부 펼치기" onClick={() => api.give('r2_ledger')}>
        <Ground cx={150} cy={206} rx={130} ry={12} />
        <g transform="translate(40 40)">
          <path d="M-4 160 h228 l-4 6 h-220z" fill="#1a0f0a" />
          <rect width="220" height="160" rx="4" fill="#2a1a12" /><rect width="220" height="160" rx="4" fill="url(#zk-cloth)" />
          {/* 종이 단면(두께) */}
          <path d="M8 150 h96 l2 4 h-98z M116 150 h96 v4 h-98z" fill="#bfb393" />
          {/* 두 쪽: 가운데로 휘어 들어감 */}
          <path d="M10 10 q48 -6 96 4 v136 q-48 -8 -96 -4z" fill="#d8cdb0" /><path d="M114 14 q48 -10 96 -4 v136 q-48 -4 -96 4z" fill="#d8cdb0" />
          <path d="M10 10 q48 -6 96 4 v136 q-48 -8 -96 -4z" fill="url(#zk-paper)" /><path d="M114 14 q48 -10 96 -4 v136 q-48 -4 -96 4z" fill="url(#zk-paper)" />
          <rect x="92" y="10" width="16" height="142" fill="#000" opacity=".22" /><rect x="110" y="10" width="10" height="142" fill="#000" opacity=".12" />
          {Array.from({ length: 10 }, (_, i) => <g key={i}><rect x="18" y={20 + i * 12} width="78" height="2.4" fill="#5a4e3a" /><rect x="122" y={20 + i * 12} width="78" height="2.4" fill={i === 9 ? '#9b0d0d' : '#5a4e3a'} /></g>)}
          <path d="M10 10 q48 -6 96 4 v136 q-48 -8 -96 -4z" fill="url(#zk-vig)" /><path d="M114 14 q48 -10 96 -4 v136 q-48 -4 -96 4z" fill="url(#zk-vig)" />
        </g>
      </Hot>
    </DocPick>
  );
}
// 바퀴(타이어 + 바퀴살 + 금속 테)
const Wheel = ({ cx, cy, r, w = 8 }) => (
  <g>
    <circle cx={cx + 3} cy={cy + 3} r={r} fill="none" stroke="#000" strokeWidth={w + 2} opacity=".4" />
    <circle cx={cx} cy={cy} r={r} fill="none" stroke="#1a1a1a" strokeWidth={w} />
    <circle cx={cx} cy={cy} r={r - w * 0.2} fill="none" stroke="#3a3a3a" strokeWidth={w * 0.3} />
    <circle cx={cx} cy={cy} r={r - w} fill="none" stroke="#9aa09c" strokeWidth="2.4" />
    <path d={`M${cx - r * 0.7} ${cy - r * 0.7} a${r} ${r} 0 0 1 ${r * 0.9} ${-r * 0.28}`} stroke="#fff" strokeWidth="1.6" fill="none" opacity=".35" />
    {Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return <path key={i} d={`M${cx} ${cy} L${cx + Math.cos(a) * (r - w)} ${cy + Math.sin(a) * (r - w)}`} stroke="#8a918d" strokeWidth=".9" />; })}
    <circle cx={cx} cy={cy} r={r * 0.12} fill="#6a706c" /><circle cx={cx - 1} cy={cy - 1} r={r * 0.05} fill="#ccc" />
  </g>
);
export function R2Wheelchair({ api }) {
  const [off, setOff] = useState(false);
  return (
    <Z>
      <Tile y1={280} />
      <Grads ball={['#d9c7b6']} />
      <Ground cx={170} cy={248} rx={130} ry={12} />
      <Wheel cx={236} cy={222} r={18} w={6} />
      {/* 틀(쇠막대) */}
      <path d="M80 40 v130 h170 v-40" stroke="#4a504c" strokeWidth="11" fill="none" strokeLinejoin="round" />
      <path d="M80 40 v130 h170 v-40" stroke="#9aa09c" strokeWidth="5" fill="none" strokeLinejoin="round" />
      <path d="M78 40 v130" stroke="#fff" strokeWidth="1.2" fill="none" opacity=".4" />
      {/* 앉는 자리·등받이(낡은 가죽) */}
      <Box3 x={84} y={120} w={160} h={14} d={30} c="#2b2b2b" tex="cloth" />
      <Box3 x={74} y={30} w={18} h={96} d={10} c="#2b2b2b" tex="cloth" />
      <path d="M120 116 l18 6 l14 -4" stroke="#555" strokeWidth="1" fill="none" />
      <Wheel cx={110} cy={190} r={56} w={8} />
      <Hot label="의자 위 인형" onClick={() => { if (!off) { setOff(true); api.bugs('roach'); } }}>
        <ellipse cx="174" cy="122" rx="32" ry="6" fill="#000" opacity=".4" />
        <ellipse cx="170" cy="104" rx="30" ry="22" fill={`url(#${ballId('#d9c7b6')})`} /><ellipse cx="170" cy="104" rx="30" ry="22" fill="url(#zk-cloth)" />
        <g transform={off ? 'translate(40 80) rotate(80 170 70)' : ''} style={{ transition: 'transform .5s' }}>
          <circle cx="170" cy="70" r="22" fill={`url(#${ballId('#d9c7b6')})`} /><circle cx="170" cy="70" r="22" fill="url(#zk-grime)" /><path d="M158 66 l8 4 M158 70 l8 -4 M176 66 l8 4 M176 70 l8 -4" stroke="#111" strokeWidth="2" />
          <path d="M160 80 h20" stroke="#5e2020" strokeWidth="2" />{[162, 167, 172, 177].map((x) => <path key={x} d={`M${x} 77 v6`} stroke="#5e2020" strokeWidth="1.6" />)}
        </g>
        {off && <><ellipse cx="170" cy="86" rx="10" ry="5" fill="#3a0505" /><ellipse cx="170" cy="85" rx="6" ry="2.6" fill="#120000" /><Drip x={170} y={88} len={36} w={4} /></>}
      </Hot>
      {off && !api.has('r2_band') && <Hot label="작은 팔찌 줍기" onClick={() => { api.give('r2_band'); api.read('r2_band'); }}>
        <ellipse cx="122" cy="122" rx="20" ry="6" fill="#000" opacity=".45" />
        <ellipse cx="120" cy="118" rx="18" ry="7" fill="none" stroke="#eef0e8" strokeWidth="5" />
        <rect x="110" y="110" width="20" height="9" rx="1.5" fill="#fff" stroke="#9aa09a" strokeWidth=".8" /><rect x="113" y="113" width="12" height="1.4" fill="#333" /><circle cx="135" cy="121" r="1.8" fill="#9b0d0d" />
      </Hot>}
    </Z>
  );
}

// ═══════════════ 3방 ═══════════════
// 돌벽(의식의 방 배경)
const Stone = ({ c = '#231816', y0 = -20, y1 = 280 }) => (
  <g pointerEvents="none" mask="url(#zk-fade)">
    <rect x="-30" y={y0} width="360" height={y1 - y0} fill={c} />
    {Array.from({ length: Math.ceil((y1 - y0) / 34) }, (_, r) => Array.from({ length: 7 }, (_, k) => {
      const x = -30 + k * 60 + (r % 2) * 30, y = y0 + r * 34;
      return <g key={`${r}-${k}`}><rect x={x + 2} y={y + 2} width="56" height="30" rx="5" fill={shade(c, 1.1 + ((r * 7 + k * 3) % 5) * 0.04)} /><rect x={x + 2} y={y + 2} width="56" height="30" rx="5" fill="url(#zk-lv)" /><path d={`M${x + 4} ${y + 3} h50`} stroke="#fff" strokeOpacity=".06" /></g>;
    }))}
    <rect x="-30" y={y0} width="360" height={y1 - y0} fill="url(#zk-grime)" />
  </g>
);
const CAGE_MARK = { 솜이: 'eye', 밤이: 'hand', 콩이: 'moon' };
export function R3Cages({ api }) {
  const lit = api.flag('r3.candles');
  useEffect(() => { if (lit && !api.flag('r3.seenCages')) api.set('r3.seenCages'); }, [lit]);   // eslint-disable-line react-hooks/exhaustive-deps
  const named = [{ n: 441, nm: '솜이', r: 1, c: 0 }, { n: 442, nm: '밤이', r: 0, c: 3 }, { n: 443, nm: '콩이', r: 2, c: 2 }];
  return (
    <Z>
      <Stone />
      {Array.from({ length: 3 }, (_, r) => Array.from({ length: 4 }, (_, c) => {
        const nmd = named.find((x) => x.r === r && x.c === c);
        return (
          <g key={`${r}${c}`} transform={`translate(${10 + c * 72} ${8 + r * 80})`}>
            <rect x="0" y="0" width="66" height="74" fill="#000" opacity=".5" transform="translate(4 4)" />
            <WireCage w={62} h={70} d={8} n={9} lit={0.9}>
              {(r + c) % 3 === 0 && !nmd && <Stain x={33} y={60} r={14} c="#5e0909" o={0.9} />}
            </WireCage>
            <text x="33" y="66" fontSize="9" textAnchor="middle" fill="#8a7a6a" fontFamily="monospace">{nmd ? nmd.n : 300 + r * 37 + c * 11}</text>
            {nmd && <><rect x="10" y="4" width="46" height="16" fill="#d8c9a6" opacity={lit ? 1 : 0.25} /><rect x="10" y="4" width="46" height="16" fill="url(#zk-paper)" opacity={lit ? 1 : 0.25} /><text x="33" y="16" fontSize="11" textAnchor="middle" fill="#2a1a12" fontFamily={kidFont} opacity={lit ? 1 : 0.2}>{nmd.nm}</text>
              <g transform="translate(19 24)" opacity={lit ? 1 : 0.06}><svg width="28" height="28"><Sym id={CAGE_MARK[nmd.nm]} c="#b51414" /></svg></g></>}
          </g>
        );
      }))}
      <Hot label="444번 케이지" onClick={() => { if (!api.flag('r3.grab')) { api.set('r3.grab'); api.scare('grab'); } else api.quake(); }}>
        <g transform="translate(110 250)"><rect x="2" y="3" width="80" height="10" fill="#000" opacity=".5" /><rect width="80" height="10" fill="#4a4440" /><rect width="80" height="10" fill="url(#zk-metal)" /><text x="40" y="9" fontSize="9" textAnchor="middle" fill="#c22" fontFamily="monospace">444 · {api.owner}네 햄찌</text></g>
      </Hot>
      {!lit && <rect x="-30" y="-20" width="360" height="300" fill="#000" opacity=".55" />}
    </Z>
  );
}
export function R3Door({ api }) {
  const arch = 'M60 150 V50 a90 50 0 0 1 180 0 V150z';
  return (
    <Col gap={10}>
      <Z h="20vh" vb="0 0 300 150">
        <Stone y1={160} />
        {/* 돌 아치 틀(두께) */}
        <path d="M46 150 V48 a104 60 0 0 1 208 0 V150 h-14 V50 a90 50 0 0 0 -180 0 V150z" fill="#3a2e28" /><path d="M46 150 V48 a104 60 0 0 1 208 0 V150 h-14 V50 a90 50 0 0 0 -180 0 V150z" fill="url(#zk-grime)" />
        <path d="M46 48 a104 60 0 0 1 208 0" stroke="#fff" strokeOpacity=".1" strokeWidth="2" fill="none" />
        <path d={arch} fill="#2a1d18" /><path d={arch} fill="url(#zk-woodv)" /><path d={arch} fill="url(#zk-lh)" />
        {[96, 132, 168, 204].map((x) => <path key={x} d={`M${x} ${x < 150 ? 20 + (150 - x) * 0.3 : 20 + (x - 150) * 0.3} V150`} stroke="#000" strokeWidth="2" opacity=".5" />)}
        {[90, 120].map((y) => <g key={y}><rect x="60" y={y} width="180" height="9" fill="#3d3530" /><rect x="60" y={y} width="180" height="9" fill="url(#zk-metal)" /><rect x="60" y={y} width="180" height="9" fill="url(#zk-rust)" />{[72, 110, 150, 190, 228].map((x) => <circle key={x} cx={x} cy={y + 4.5} r="2.6" fill="#1a1412" stroke="#8a7a6a" strokeWidth=".7" />)}</g>)}
        <text x="152" y="62" fontSize="30" textAnchor="middle" fill="#000" opacity=".5" fontFamily="serif">444</text>
        <text x="150" y="60" fontSize="30" textAnchor="middle" fill="#8a1010" fontFamily="serif">444</text>
        <Drip x={140} y={62} len={18} w={3} /><Drip x={162} y={62} len={26} w={3} />
        <Hand x={90} y={110} s={1.6} r={-20} o={0.6} />
      </Z>
      <SymbolDials symbols={SYMBOLS} n={4} render={(s) => <Sym id={s} c="#d8cfb4" />} onTry={(v) => { if (api.check('r3.door', v)) { setTimeout(() => { api.set('r3.exit'); api.close(); }, 600); return true; } api.quake(); return false; }} />
    </Col>
  );
}
export function R3Writing({ api }) {
  const [re, setRe] = useState(false);
  const t = (x, y, size, txt) => (
    <g>
      <text x={x + 1.5} y={y + 2} fontSize={size} textAnchor="middle" fill="#000" opacity=".55" fontFamily={kidFont}>{txt}</text>
      <text x={x} y={y} fontSize={size} textAnchor="middle" fill="#7a0909" fontFamily={kidFont}>{txt}</text>
      <text x={x - 0.8} y={y - 1} fontSize={size} textAnchor="middle" fill="#c0302a" opacity=".35" fontFamily={kidFont}>{txt}</text>
    </g>
  );
  return (
    <Z>
      <Stone c="#261a17" />
      <Hot label="피 글씨" onClick={() => { setRe(true); api.quake(); }}>
        <rect width="300" height="260" fill="transparent" />
        {t(150, 90, 72, '444')}
        {t(150, 160, re ? 26 : 34, re ? `${api.owner}네 햄찌` : '다음은 너야')}
        {re && t(150, 200, 22, '어서 와')}
        {[70, 120, 170, 220].map((x, i) => <g key={x}><rect x={x - 3} y={96 + (i % 2) * 70} width="6" height={30 + i * 6} rx="3" fill="#7a0909" /><rect x={x - 2} y={96 + (i % 2) * 70} width="1.5" height={30 + i * 6} rx=".75" fill="#c0302a" opacity=".4" />{!api.reduce && <circle cx={x} cy={130 + (i % 2) * 70 + i * 6} r="5" fill="#7a0909"><animate attributeName="cy" values={`${126 + (i % 2) * 70 + i * 6};${240};${240}`} keyTimes="0;.4;1" dur={`${3 + i}s`} repeatCount="indefinite" /></circle>}</g>)}
      </Hot>
    </Z>
  );
}
const H_STEP = 12;   // 시침 12칸, 분침 12칸(5분)
export function R3Clock({ api }) {
  const hand = api.flag('r3.hand'), solved = api.flag('r3.clock');
  const h = Number(api.val('r3.h') ?? 4) % 12, m = Number(api.val('r3.m') ?? 0) % 12;
  const [rat, rattle] = useRattle();
  const setT = (nh, nm) => {
    api.set('r3.h', nh); api.set('r3.m', nm);
    const hh = nh === 0 ? 12 : nh;
    if (hand && api.check('r3.clock', `${hh}:${String(nm * 5).padStart(2, '0')}`)) setTimeout(() => { api.set('r3.clock'); api.quake(); }, 400);
  };
  const face = () => { if (hand) return; if (api.useSel('r3_hand')) { api.take('r3_hand'); api.set('r3.hand'); api.set('r3.m', 0); } else rattle(); };
  const ha = (h + m / 12) * 30, ma = m * 30;
  return (
    <Col gap={8}>
      <Shake n={rat}>
        <Z h="34vh">
          <Stone y1={270} />
          <defs><radialGradient id="r3c-face" cx=".4" cy=".35" r=".75"><stop offset="0" stopColor="#ece4cc" /><stop offset=".8" stopColor="#cfc4a4" /><stop offset="1" stopColor="#8a7a5a" /></radialGradient>
            <radialGradient id="r3c-pend" cx=".35" cy=".3" r=".8"><stop offset="0" stopColor="#f0d878" /><stop offset=".5" stopColor="#a8923a" /><stop offset="1" stopColor="#4a3e14" /></radialGradient></defs>
          <Ground cx={155} cy={262} rx={100} ry={10} />
          {/* 괘종시계 몸통 + 지붕 장식 */}
          <Box3 x={70} y={0} w={160} h={260} d={22} c="#3a2418" tex="woodv" />
          <path d="M64 0 h172 l-10 -10 h-152z" fill="#4a3020" /><path d="M64 0 h172 v6 h-172z" fill="#2a1a10" />
          <circle cx="150" cy="80" r="70" fill="#2a1a10" /><circle cx="150" cy="80" r="68" fill="#6b4f2a" /><circle cx="150" cy="80" r="68" fill="url(#zk-metal)" opacity=".6" />
          <Hot label={hand ? '시계' : '시계 바늘 구멍'} onClick={face}>
            <circle cx="150" cy="80" r="62" fill="url(#r3c-face)" />
            <circle cx="150" cy="80" r="62" fill="url(#zk-paper)" />
            <circle cx="150" cy="80" r="58" fill="none" stroke="#6b4f2a" strokeWidth="1" opacity=".6" />
            {Array.from({ length: 60 }, (_, i) => <path key={i} d={`M${150 + Math.sin(i * Math.PI / 30) * 58} ${80 - Math.cos(i * Math.PI / 30) * 58} L${150 + Math.sin(i * Math.PI / 30) * (i % 5 ? 55 : 52)} ${80 - Math.cos(i * Math.PI / 30) * (i % 5 ? 55 : 52)}`} stroke="#2a1a12" strokeWidth={i % 5 ? 0.6 : 1.4} />)}
            {Array.from({ length: 12 }, (_, i) => <text key={i} x={150 + Math.sin(i * Math.PI / 6) * 44} y={85 - Math.cos(i * Math.PI / 6) * 44} fontSize="12" textAnchor="middle" fill="#2a1a12" fontFamily="serif">{['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'][i]}</text>)}
            <path d={`M152 83 L${152 + Math.sin(ha * Math.PI / 180) * 30} ${83 - Math.cos(ha * Math.PI / 180) * 30}`} stroke="#000" strokeWidth="7" strokeLinecap="round" opacity=".3" style={{ transition: 'all .25s' }} />
            <path d={`M150 80 L${150 + Math.sin(ha * Math.PI / 180) * 30} ${80 - Math.cos(ha * Math.PI / 180) * 30}`} stroke="#1a0f0a" strokeWidth="7" strokeLinecap="round" style={{ transition: 'all .25s' }} />
            {hand && <path d={`M150 80 L${150 + Math.sin(ma * Math.PI / 180) * 48} ${80 - Math.cos(ma * Math.PI / 180) * 48}`} stroke="#1a0f0a" strokeWidth="4" strokeLinecap="round" style={{ transition: 'all .25s' }} />}
            <circle cx="150" cy="80" r="6" fill={hand ? '#6b4f2a' : '#0a0a0a'} />
            {/* 유리 덮개 반사 */}
            <path d="M104 50 a56 56 0 0 1 60 -24" stroke="#fff" strokeWidth="6" fill="none" opacity=".18" strokeLinecap="round" />
          </Hot>
          {/* 추 상자 */}
          <Recess x={112} y={160} w={76} h={94} c={solved ? '#0b0605' : '#2a1a12'} />
          <rect x="110" y="158" width="80" height="98" fill="none" stroke="#6b4f2a" strokeWidth="4" />
          {!solved && <><path d="M150 160 V224" stroke="#8a7a5a" strokeWidth="3" /><path d="M149 160 V224" stroke="#e8d8a0" strokeWidth="1" opacity=".5" /><circle cx="152" cy="239" r="14" fill="#000" opacity=".4" /><circle cx="150" cy="236" r="14" fill="url(#r3c-pend)" /></>}
          {!solved && <rect x="114" y="162" width="72" height="90" fill="url(#zk-glass)" />}
          {solved && <><Hand x={130} y={190} s={1.4} r={10} o={0.6} />{!api.has('r3_ribbon') && <Item id="r3_ribbon" x={150} y={214} s={52} onTake={() => { api.give('r3_ribbon'); api.read('r3_ribbon'); }} />}</>}
        </Z>
      </Shake>
      {hand && !solved && (
        <Box sx={{ display: 'flex', gap: '12px' }}>
          {[['시침 돌리기', () => setT((h + 1) % H_STEP, m), '⟳ 시'], ['분침 돌리기', () => setT(h, (m + 1) % H_STEP), '⟳ 분']].map(([lab, fn, t]) => (
            <Box key={lab} component="button" type="button" aria-label={lab} onClick={fn} sx={{ minWidth: 88, height: 46, borderRadius: '23px', border: '3px solid #6b4f2a', bgcolor: '#2a1a12', color: '#d8cfb4', fontFamily: font, fontWeight: 700, fontSize: '0.95rem', cursor: 'pointer' }}>{t}</Box>
          ))}
        </Box>
      )}
    </Col>
  );
}
export function RibbonView() {
  return (
    <Col>
      <svg viewBox="0 0 240 200" width="80%" style={{ display: 'block', overflow: 'visible' }}>
        <ZDefs />
        <defs><linearGradient id="rb-a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#e2486a" /><stop offset=".5" stopColor="#c22a4a" /><stop offset="1" stopColor="#7a1028" /></linearGradient></defs>
        <path d="M32 74 q90 -70 90 30 q0 -100 90 -30 q-10 70 -90 30 q-80 40 -90 -30z" fill="#000" opacity=".4" />
        <path d="M120 100 l-40 90 M120 100 l40 90" stroke="#7a1028" strokeWidth="20" strokeLinecap="round" />
        <path d="M120 100 l-40 90 M120 100 l40 90" stroke="#c22a4a" strokeWidth="14" strokeLinecap="round" />
        <path d="M30 70 q90 -70 90 30 q0 -100 90 -30 q-10 70 -90 30 q-80 40 -90 -30z" fill="url(#rb-a)" stroke="#6a0f22" strokeWidth="4" />
        {/* 접힌 주름 */}
        <path d="M44 66 q30 -20 66 22 M196 66 q-30 -20 -66 22" stroke="#7a1028" strokeWidth="3" fill="none" opacity=".6" />
        <path d="M40 72 q30 -26 70 16" stroke="#ff9aae" strokeWidth="2" fill="none" opacity=".45" />
        <path d="M30 70 q90 -70 90 30 q0 -100 90 -30 q-10 70 -90 30 q-80 40 -90 -30z" fill="url(#zk-cloth)" />
        <circle cx="120" cy="100" r="16" fill="#8a1530" /><circle cx="116" cy="95" r="6" fill="#d0405e" opacity=".5" />
        <g transform="translate(60 62)"><svg width="34" height="34"><Sym id="spider" c="#1a0a0a" /></svg></g>
        <text x="174" y="84" fontSize="18" textAnchor="middle" fill="#fff2f4" fontFamily={kidFont}>현하</text>
      </svg>
    </Col>
  );
}
const ROT0 = [2, 1, 3];
export function R3Altar({ api }) {
  const lit = api.flag('r3.candles'), bone = api.flag('r3.boneIn'), solved = api.flag('r3.shadow');
  const rot = [0, 1, 2].map((i) => Number(api.val(`r3.rot${i}`) ?? ROT0[i]) % 4);
  const [rat, rattle] = useRattle();
  const spin = (i) => {
    if (solved) return;
    if (i === 2 && !bone) { if (api.useSel('r3_bone')) { api.take('r3_bone'); api.set('r3.boneIn'); } else rattle(); return; }
    const nr = rot.map((r, j) => (j === i ? (r + 1) % 4 : r));
    api.set(`r3.rot${i}`, nr[i]);
    if (lit && (i === 2 || bone) && api.check('r3.shadow', nr.join(','))) setTimeout(() => { api.set('r3.shadow'); api.quake(); }, 500);
  };
  // 조각 모양(그림자도 같은 모양): 머리뼈·갈비뼈·꼬리뼈
  const PIECES = [
    <g key="0"><circle cx="0" cy="0" r="16" /><rect x="-4" y="12" width="8" height="12" /><path d="M-16 -8 l-10 -10 l4 14z" /></g>,
    <g key="1"><rect x="-18" y="-14" width="36" height="28" rx="6" /><path d="M18 -8 l14 -12 v12z" /></g>,
    <g key="2"><path d="M-4 -18 h8 v20 l14 14 l-6 6 l-16 -16z" /></g>,
  ];
  const at = [[90, 190], [150, 190], [210, 190]];
  return (
    <Shake n={rat}>
      <Z>
        <Stone />
        <defs><radialGradient id="r3a-bone" cx=".35" cy=".3" r=".8"><stop offset="0" stopColor="#f6efd8" /><stop offset=".6" stopColor="#d6cbae" /><stop offset="1" stopColor="#8a7e62" /></radialGradient></defs>
        {/* 벽에 새겨진 실루엣(목표) */}
        <g transform="translate(1 -109)" fill="none" stroke="#000" strokeWidth="3" strokeDasharray="6 4" opacity=".6">{PIECES.map((p, i) => <g key={i} transform={`translate(${at[i][0]} ${at[i][1]})`}>{p}</g>)}</g>
        <g transform="translate(0 -110)" fill="none" stroke="#5e1010" strokeWidth="3" strokeDasharray="6 4">{PIECES.map((p, i) => <g key={i} transform={`translate(${at[i][0]} ${at[i][1]})`}>{p}</g>)}</g>
        {/* 그림자(불이 켜져야 보임) */}
        {lit && <g transform="translate(0 -110)" fill="#000" opacity=".75">{PIECES.map((p, i) => (i < 2 || bone) && <g key={i} transform={`translate(${at[i][0]} ${at[i][1]}) rotate(${rot[i] * 90})`} style={{ transition: 'transform .3s' }}>{p}</g>)}</g>}
        {/* 돌 제단 */}
        <Ground cx={155} cy={252} rx={160} ry={12} />
        <Box3 x={20} y={164} w={260} h={86} d={20} c="#3a2c26" tex="none" noTop>
          <rect x="20" y="164" width="260" height="86" fill="url(#zk-rust)" opacity=".3" />
          <path d="M60 200 l14 10 l-4 18 M240 180 l-10 22" stroke="#000" strokeWidth="1.2" fill="none" opacity=".5" />
        </Box3>
        <Box3 x={10} y={150} w={280} h={16} d={34} c="#4c3a32" tex="none" topTex="grime" />
        {PIECES.map((p, i) => (
          <Hot key={i} label={i === 2 && !bone ? '비어 있는 자리' : '뼈 조각 돌리기'} onClick={() => spin(i)}>
            <circle cx={at[i][0]} cy={at[i][1]} r="30" fill="#140c0a" /><circle cx={at[i][0]} cy={at[i][1]} r="30" fill="url(#zk-in)" />
            <circle cx={at[i][0]} cy={at[i][1]} r="31" fill="none" stroke="#fff" strokeOpacity=".08" strokeWidth="1.4" />
            {(i < 2 || bone) && <g transform={`translate(${at[i][0] + 3} ${at[i][1] + 3}) rotate(${rot[i] * 90})`} fill="#000" opacity=".5" style={{ transition: 'transform .3s' }}>{p}</g>}
            {(i < 2 || bone) && <g transform={`translate(${at[i][0]} ${at[i][1]}) rotate(${rot[i] * 90})`} fill="url(#r3a-bone)" stroke="#7a6e54" strokeWidth="1.5" style={{ transition: 'transform .3s' }}>{p}</g>}
          </Hot>
        ))}
        <g transform="translate(150 232)"><ellipse rx="28" ry={solved ? 14 : 3} fill="#000" style={{ transition: 'ry .6s' }} /></g>
        {solved && !api.has('r3_hand') && !api.flag('r3.hand') && <Item id="r3_hand" x={150} y={232} s={40} onTake={() => api.give('r3_hand')} />}
        {!lit && <rect x="-30" y="-20" width="360" height="170" fill="#000" opacity=".6" />}
      </Z>
    </Shake>
  );
}
export function R3Candles({ api }) {
  const done = api.flag('r3.candles');
  const [seq, setSeq] = useState([]);
  const [out, setOut] = useState(0);
  const light = (c) => {
    if (done || seq.includes(c)) return;
    const s = [...seq, c];
    setSeq(s);
    if (s.length < 5) return;
    if (api.check('r3.candles', s.join(','))) { setTimeout(() => api.set('r3.candles'), 500); return; }
    setTimeout(() => { setSeq([]); setOut((n) => n + 1); api.scare('dark'); }, 700);
  };
  const lit = (c) => done || seq.includes(c);
  return (
    <Z>
      <Stone c="#160d0b" />
      <Grads cyl={[...Object.values(CANDLE_COLORS), '#8a7a5a']} />
      {/* 돌 받침대 */}
      <Ground cx={150} cy={232} rx={150} ry={16} />
      <Box3 x={4} y={214} w={286} h={30} d={22} c="#2a1c18" tex="none" topTex="grime" />
      {CANDLE_ORDER.map((c, i) => (
        <Hot key={`${c}${out}`} label="촛불 켜기" onClick={() => light(c)}>
          <g transform={`translate(${42 + i * 54} ${120 + (i % 2) * 14})`}>
            <rect x="-20" y="-60" width="40" height="160" fill="transparent" />
            {/* 촛대 접시 */}
            <ellipse cx="2" cy="96" rx="20" ry="5" fill="#000" opacity=".5" />
            <ellipse cx="0" cy="92" rx="19" ry="5" fill="#5a4a2a" /><path d="M-19 92 v4 a19 5 0 0 0 38 0 v-4" fill={`url(#${cylId('#8a7a5a')})`} />
            <rect x="-13" y="10" width="26" height="84" rx="4" fill={`url(#${cylId(CANDLE_COLORS[c])})`} />
            <ellipse cx="0" cy="11" rx="13" ry="3.6" fill={shade(CANDLE_COLORS[c], 1.15)} />
            <ellipse cx="0" cy="11" rx="8" ry="2" fill={shade(CANDLE_COLORS[c], 0.75)} />
            {/* 흘러내린 촛농 */}
            <path d={`M-13 12 q-2 ${12 + i * 3} 2 ${18 + i * 4} q3 4 4 -2 q0 -10 1 -16 M6 12 q2 10 -1 ${14 + (i % 3) * 5} q3 3 4 -1 v-13`} fill={shade(CANDLE_COLORS[c], 1.2)} />
            <path d="M-13 18 q6 20 0 34" stroke="rgba(255,255,255,.3)" strokeWidth="3" fill="none" />
            <rect x="-1.5" y="-2" width="3" height="13" fill="#111" />
            {lit(c) && <g><circle cx="0" cy="-10" r="40" fill="#ff9a3a" opacity=".12" /><ellipse cx="0" cy="-12" rx="8" ry="16" fill="#ffcf5a" opacity=".9">{!api.reduce && <animate attributeName="ry" values="16;12;17;14;16" dur={`${0.6 + i * 0.1}s`} repeatCount="indefinite" />}</ellipse><ellipse cx="0" cy="-8" rx="4" ry="8" fill="#fff6d0" /><ellipse cx="0" cy="-2" rx="2.4" ry="3" fill="#3a6aff" opacity=".5" /><ellipse cx="0" cy="12" rx="12" ry="3" fill="#ffd27a" opacity=".35" /></g>}
          </g>
        </Hot>
      ))}
    </Z>
  );
}
export function R3Book({ api }) {
  return (
    <DocPick api={api} id="r3_book">
      <Hot label="의식서 펼치기" onClick={() => api.give('r3_book')}>
        <Ground cx={155} cy={212} rx={120} ry={12} />
        <g transform="translate(50 40)">
          {/* 종이 단면 */}
          <path d="M0 170 l100 -16 l100 16 v8 l-100 -16 l-100 16z" fill="#bfa880" />
          {Array.from({ length: 4 }, (_, i) => <path key={i} d={`M0 ${172 + i * 1.6} l100 -16 l100 16`} stroke="#7a6a4a" strokeWidth=".5" fill="none" />)}
          <path d="M0 20 l100 -20 l100 20 v150 l-100 -16 l-100 16z" fill="#3a2418" stroke="#120a08" strokeWidth="4" />
          <path d="M0 20 l100 -20 l100 20 v150 l-100 -16 l-100 16z" fill="url(#zk-cloth)" />
          <path d="M0 20 l100 -20 v154 l-100 16z" fill="url(#zk-lh)" /><path d="M100 0 l100 20 v150 l-100 -16z" fill="#000" opacity=".2" />
          <path d="M100 0 V154" stroke="#120a08" strokeWidth="3" />
          {/* 모서리 쇠붙이 */}
          {[[0, 20, 1], [200, 20, -1], [0, 170, 1], [200, 170, -1]].map(([x, y, s], i) => <path key={i} d={`M${x} ${y} l${s * 16} ${i < 2 ? -3 : -3} v${i < 2 ? 14 : -14}z`} fill="#6a5a3a" stroke="#2a2010" strokeWidth=".8" />)}
          <g transform="translate(50 80)" fill="none" stroke="#a8301f" strokeWidth="3"><circle r="26" /><path d="M0 -26 L15 21 L-25 -8 L25 -8 L-15 21z" /></g>
          <g transform="translate(51 81)" fill="none" stroke="#000" strokeWidth="3" opacity=".35"><circle r="26" /></g>
          <Stain x={160} y={120} r={18} c="#7a0909" o={0.9} />
          <path d="M0 20 l100 -20 l100 20 v150 l-100 -16 l-100 16z" fill="url(#zk-grime)" />
        </g>
      </Hot>
    </DocPick>
  );
}
export function R3Doll({ api }) {
  const [tilt, setTilt] = useState(false);
  return (
    <Z>
      <Stone />
      <Grads ball={['#cbb9a8', '#e6d6c6', '#2a1a12', '#c22a4a']} />
      <Ground cx={150} cy={248} rx={90} ry={12} />
      <ellipse cx="150" cy="200" rx="64" ry="50" fill={`url(#${ballId('#cbb9a8')})`} /><ellipse cx="150" cy="200" rx="64" ry="50" fill="url(#zk-cloth)" /><ellipse cx="150" cy="200" rx="64" ry="50" fill="url(#zk-grime)" />
      <path d="M100 196 q50 14 100 0" stroke="#5e2020" strokeWidth="1.6" fill="none" strokeDasharray="5 4" />
      <Hot label="인형 얼굴" onClick={() => { setTilt(true); api.quake(); }}>
        <g transform={tilt ? 'rotate(38 150 110)' : ''} style={{ transition: 'transform .35s cubic-bezier(.3,1.8,.5,1)' }}>
          <ellipse cx="154" cy="162" rx="44" ry="8" fill="#000" opacity=".35" />
          <circle cx="150" cy="110" r="56" fill={`url(#${ballId('#e6d6c6')})`} /><circle cx="150" cy="110" r="56" fill="url(#zk-grime)" opacity=".7" />
          <path d="M94 100 q56 -70 112 0 q-6 -36 -56 -44 q-50 8 -56 44z" fill={`url(#${ballId('#2a1a12')})`} />
          {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${104 + i * 11} ${74 - Math.sin(i / 8 * Math.PI) * 14} q${(i - 4) * 2} 14 ${(i - 4) * 3} 22`} stroke="#120a06" strokeWidth="1.2" fill="none" opacity=".7" />)}
          <path d="M122 104 l14 14 M136 104 l-14 14 M164 104 l14 14 M178 104 l-14 14" stroke="#000" strokeWidth="4" />
          <path d="M128 140 q22 10 44 0" stroke="#7a0a0a" strokeWidth="4" fill="none" />
          <path d="M129 118 q2 30 -4 60 M171 118 q2 30 6 50" stroke="#7a0a0a" strokeWidth="4" fill="none" />
          <path d="M100 56 q-22 -30 8 -44 q22 14 14 38z M200 56 q22 -30 -8 -44 q-22 14 -14 38z" fill={`url(#${ballId('#c22a4a')})`} />
          <circle cx="150" cy="56" r="7" fill="#8a1530" />
        </g>
      </Hot>
      {!api.has('r3_dollnote') && <Hot label="인형 손의 쪽지" onClick={() => { api.give('r3_dollnote'); api.read('r3_dollnote'); }}><Sheet x={196} y={200} w={50} h={38} c="#d8c9a6" rot={-14} fold={false}><Stain x={230} y={226} r={9} c="#7a0909" o={1} />{[8, 16].map((y) => <rect key={y} x="202" y={200 + y} width="30" height="2.4" fill="#6a6050" />)}</Sheet></Hot>}
    </Z>
  );
}
export function R3Pool({ api }) {
  const dig = Number(api.val('r3.dig') ?? 0);
  const tap = () => { if (dig >= 3) return; api.set('r3.dig', dig + 1); if (dig === 0) api.bugs('maggot'); };
  return (
    <Z>
      <Stone c="#1a1110" />
      <defs><radialGradient id="r3p-blood" cx=".45" cy=".35" r=".7"><stop offset="0" stopColor="#6a0e0e" /><stop offset=".7" stopColor="#3e0606" /><stop offset="1" stopColor="#1a0202" /></radialGradient>
        <linearGradient id="r3p-mag" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fffaea" /><stop offset=".6" stopColor="#e6dcc0" /><stop offset="1" stopColor="#a89a78" /></linearGradient></defs>
      {/* 돌 테두리(우묵한 웅덩이) */}
      <ellipse cx="152" cy="156" rx="146" ry="94" fill="#000" opacity=".6" />
      <ellipse cx="150" cy="150" rx="140" ry="90" fill="#3a2c26" /><ellipse cx="150" cy="150" rx="140" ry="90" fill="url(#zk-grime)" />
      <ellipse cx="150" cy="144" rx="124" ry="74" fill="#120404" />
      <ellipse cx="150" cy="146" rx="120" ry="70" fill="url(#r3p-blood)" />
      <path d="M40 130 a120 70 0 0 1 220 -10" stroke="#000" strokeWidth="6" fill="none" opacity=".5" />
      <ellipse cx="110" cy="112" rx="40" ry="8" fill="#fff" opacity=".07" />
      <Hot label="구더기 헤집기" onClick={tap}>
        <ellipse cx="150" cy="146" rx="120" ry="70" fill="transparent" />
        {Array.from({ length: 40 - dig * 11 }, (_, i) => { const x = 50 + ((i * 53) % 200), y = 96 + ((i * 29) % 100); return <g key={i} transform={`rotate(${i * 47} ${x} ${y})`}><ellipse cx={x + 1} cy={y + 2} rx="9" ry="3.6" fill="#000" opacity=".4" /><ellipse cx={x} cy={y} rx="9" ry="3.6" fill="url(#r3p-mag)">{!api.reduce && <animate attributeName="rx" values="9;5;9" dur={`${0.45 + (i % 6) * 0.12}s`} repeatCount="indefinite" />}</ellipse><path d={`M${x - 4} ${y - 3} v6 M${x} ${y - 3.4} v6.8 M${x + 4} ${y - 3} v6`} stroke="#a89a78" strokeWidth=".5" /></g>; })}
      </Hot>
      {dig >= 3 && !api.has('r3_bone') && !api.flag('r3.boneIn') && <Item id="r3_bone" x={150} y={150} s={60} onTake={() => api.give('r3_bone')} />}
    </Z>
  );
}
export function R3Collars({ api }) {
  const [roll, setRoll] = useState(false);
  const cols = ['#b31b1b', '#2a4fb0', '#d0a51a', '#6a3fc4', '#2c8a3c'];
  return (
    <Z>
      <Stone c="#1a1110" />
      <Grads ball={['#e0d6bc']} />
      <ellipse cx="150" cy="200" rx="140" ry="50" fill="#140c0a" /><ellipse cx="150" cy="200" rx="140" ry="50" fill="url(#zk-in)" />
      {/* 목줄: 두께 있는 고리(아래 그림자 + 어두운 안쪽 + 빛 띠) + 쇠 버클 */}
      {Array.from({ length: 22 }, (_, i) => { const x = 30 + (i * 41) % 240, y = 150 + (i * 17) % 60, c = cols[i % 5]; return (
        <g key={i}>
          <ellipse cx={x + 2} cy={y + 4} rx="25" ry="11" fill="none" stroke="#000" strokeWidth="6" opacity=".5" />
          <ellipse cx={x} cy={y} rx="24" ry="11" fill="none" stroke={shade(c, 0.55)} strokeWidth="6" />
          <ellipse cx={x} cy={y - 1} rx="24" ry="10.5" fill="none" stroke={c} strokeWidth="3.6" />
          <path d={`M${x - 20} ${y - 6} q20 -8 40 0`} stroke={shade(c, 1.6)} strokeWidth="1.2" fill="none" opacity=".6" />
          <rect x={x + 18} y={y - 3} width="7" height="6" rx="1" fill="#b8a86a" stroke="#4a4020" strokeWidth=".6" />
        </g>
      ); })}
      {[['단추', 60, 140], ['호두', 200, 168], ['모찌', 120, 196], ['깨비', 236, 136]].map(([nm, x, y]) => <g key={nm} transform={`translate(${x} ${y})`}><rect x="-18" y="-6" width="40" height="16" rx="4" fill="#000" opacity=".5" /><rect x="-20" y="-8" width="40" height="16" rx="4" fill="#d8c9a6" /><rect x="-20" y="-8" width="40" height="16" rx="4" fill="url(#zk-metal)" opacity=".5" /><circle cx="-15" cy="0" r="1.6" fill="#4a4020" /><text y="5" fontSize="11" textAnchor="middle" fill="#2a1a12" fontFamily={kidFont}>{nm}</text></g>)}
      <Hot label="머리뼈" onClick={() => { setRoll(true); api.quake(); }}>
        <g transform={roll ? 'translate(80 30) rotate(120 150 120)' : ''} style={{ transition: 'transform .6s ease-in' }}>
          <ellipse cx="154" cy="154" rx="30" ry="6" fill="#000" opacity=".5" />
          <circle cx="150" cy="120" r="30" fill={`url(#${ballId('#e0d6bc')})`} />
          <circle cx="140" cy="116" r="8" fill="#120a08" /><circle cx="160" cy="116" r="8" fill="#120a08" /><path d="M150 128 l-4 8 h8z" fill="#120a08" />
          <path d="M138 98 l6 6 l-2 6" stroke="#6a5e44" strokeWidth="1" fill="none" />
          <rect x="132" y="140" width="36" height="12" rx="3" fill={`url(#${ballId('#e0d6bc')})`} />{[138, 144, 150, 156, 162].map((x) => <path key={x} d={`M${x} 140 v12`} stroke="#6a5e44" strokeWidth=".8" />)}
        </g>
      </Hot>
    </Z>
  );
}
export function R3Web({ api }) {
  return (
    <Z>
      {/* 두 벽이 만나는 구석 */}
      <g mask="url(#zk-fade)" pointerEvents="none">
        <path d="M-30 -20 H150 V280 H-30z" fill="#1a110e" /><path d="M150 -20 H330 V280 H150z" fill="#120a08" />
        <path d="M-30 -20 H330 V280 H-30z" fill="url(#zk-grime)" />
        <path d="M150 -20 V280" stroke="#000" strokeWidth="10" opacity=".5" />
      </g>
      <Grads ball={['#1a1a1a']} />
      <Hot label="거미줄" onClick={() => api.bugs('spider')}>
        <g stroke="#bcbcb4" strokeWidth="1.6" fill="none" opacity=".85">
          {Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2; return <path key={i} d={`M150 130 L${150 + Math.cos(a) * 160} ${130 + Math.sin(a) * 160}`} />; })}
          {[20, 40, 62, 86, 112].map((r) => <circle key={r} cx="150" cy="130" r={r} />)}
        </g>
        {/* 이슬·먼지 맺힘 */}
        <g fill="#e8e8e0" opacity=".5">{Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * Math.PI * 2, r = [40, 62, 86][i % 3]; return <circle key={i} cx={150 + Math.cos(a) * r} cy={130 + Math.sin(a) * r} r="1.2" />; })}</g>
        <ellipse cx="156" cy="146" rx="18" ry="6" fill="#000" opacity=".5" />
        <g transform="translate(150 130)"><circle r="14" fill={`url(#${ballId('#1a1a1a')})`} /><circle cy="-16" r="9" fill={`url(#${ballId('#1a1a1a')})`} /><circle cx="-4" cy="-18" r="2" fill="#c00" /><circle cx="4" cy="-18" r="2" fill="#c00" /><circle cx="-4.6" cy="-18.6" r=".6" fill="#fff" /><circle cx="3.4" cy="-18.6" r=".6" fill="#fff" />{[-1, 1].map((s) => [-10, -3, 4, 11].map((y) => <path key={`${s}${y}`} d={`M${s * 10} ${y} q${s * 20} -16 ${s * 34} ${y * 1.4}`} stroke="#111" strokeWidth="3" fill="none" />))}<path d="M-6 -4 q6 -6 12 0" stroke="#fff" strokeWidth="1" opacity=".25" fill="none" /><path d="M-4 4 l4 4 l4 -4" stroke="#8a1010" strokeWidth="1.4" fill="none" /></g>
      </Hot>
      {/* 거미줄에 싸인 고치 — 뜯으면 쪽지 */}
      <Hot label="고치 뜯기" onClick={() => { if (!api.has('r3_letter')) { api.give('r3_letter'); api.read('r3_letter'); } else api.bugs('spider'); }}>
        <path d="M80 178 V150" stroke="#bcbcb4" strokeWidth="1" />
        {!api.has('r3_letter')
          ? <g><ellipse cx="80" cy="200" rx="16" ry="22" fill="#e8e4d8" opacity=".55" />{[-14, -6, 2, 10].map((y) => <path key={y} d={`M64 ${200 + y} q16 6 32 -2`} stroke="#fff" strokeWidth=".8" fill="none" opacity=".5" />)}<rect x="74" y="194" width="10" height="7" fill="#e6d9b8" opacity=".5" transform="rotate(-12 79 197)" /></g>
          : <g opacity=".6"><path d="M66 196 q6 -14 14 -18 q8 6 12 20 q-4 14 -12 20 q-10 -6 -14 -22z" fill="none" stroke="#e8e4d8" strokeWidth="1.2" /><path d="M70 200 l8 6 l-3 8 M88 196 l-6 8" stroke="#e8e4d8" strokeWidth=".8" /></g>}
      </Hot>
    </Z>
  );
}

// 가방에서 물건을 눌러 크게 보기: 쪽지는 종이, 사진·리본은 전용 화면, 나머지는 그림 크게
export function ItemView({ api, id }) {
  const it = ITEMS[id];
  if (!it) return null;
  if (id === 'r1_photo') return <PhotoView />;
  if (id === 'r3_ribbon') return <RibbonView />;
  if (it.doc) return <Paper pages={pagesOf(api, id)} kind={it.paper} title={it.title} />;
  return <Col><Box sx={{ width: 180, height: 180, filter: 'drop-shadow(6px 10px 6px rgba(0,0,0,.7))' }}><ItemIcon id={id} /></Box></Col>;
}

// ═══════════════ 눌러 보면 반응만 있는 물건(단서 아님) ═══════════════
export function R1Rug({ api }) {
  const up = api.flag('r1.rug');
  const rug = 'M20 20 h260 v220 h-260z';
  return (
    <Z>
      <Floor y={-20} h={300} c="#1d140e" />
      <defs><pattern id="r1r-pat" width="40" height="40" patternUnits="userSpaceOnUse"><rect width="40" height="40" fill="#4a1f2a" /><path d="M20 4 l14 16 l-14 16 l-14 -16z" fill="#5e2a36" /><path d="M20 12 l7 8 l-7 8 l-7 -8z" fill="#3a1620" /><circle cx="20" cy="20" r="2" fill="#a8804a" opacity=".6" /></pattern></defs>
      {up && <g>
        <path d="M40 60 q60 30 110 40 q60 10 110 60" stroke="#4a0606" strokeWidth="16" fill="none" strokeLinecap="round" opacity=".8" />
        <path d="M40 58 q60 30 110 40 q60 10 110 60" stroke="#7a1a1a" strokeWidth="4" fill="none" strokeLinecap="round" opacity=".35" />
        {[0, 1, 2, 3].map((k) => <path key={k} d={`M${70 + k * 8} 150 l40 70`} stroke="#c8b9a0" strokeWidth="2" opacity=".55" />)}
        {[0, 1, 2, 3].map((k) => <path key={`b${k}`} d={`M${180 + k * 8} 120 l30 80`} stroke="#c8b9a0" strokeWidth="2" opacity=".45" />)}
        <ellipse cx="230" cy="180" rx="6" ry="3" fill="#d9cbb0" /><path d="M224 180 q-8 -4 -10 2" stroke="#d9cbb0" strokeWidth="2" fill="none" />
      </g>}
      <Hot label="깔개 들추기" onClick={() => { if (!up) { api.set('r1.rug'); api.bugs('roach'); } else api.quake(); }}>
        {up ? (
          <g>
            {/* 접혀 올라간 귀퉁이: 바닥 그림자 + 뒷면(밝은 올) + 접힌 둥근 선 */}
            <path d="M196 4 h104 v124 q-70 10 -104 -124z" fill="#000" opacity=".5" transform="translate(-8 8)" />
            <path d="M190 0 h110 v120 q-70 10 -110 -120z" fill="#b8a07a" /><path d="M190 0 h110 v120 q-70 10 -110 -120z" fill="url(#zk-cloth)" /><path d="M190 0 h110 v120 q-70 10 -110 -120z" fill="url(#zk-grime)" />
            <path d="M190 0 q40 124 110 120" stroke="#4a1f2a" strokeWidth="6" fill="none" /><path d="M192 2 q40 120 106 116" stroke="#fff" strokeWidth="1" fill="none" opacity=".3" />
            {Array.from({ length: 8 }, (_, i) => <path key={i} d={`M${296 - i * 2} ${120 - i * 14} l10 4`} stroke="#c49a6a" strokeWidth="2" />)}
          </g>
        ) : (
          <g>
            <rect x="24" y="26" width="260" height="220" rx="10" fill="#000" opacity=".55" />
            <rect x="20" y="20" width="260" height="220" rx="10" fill="url(#r1r-pat)" />
            <rect x="20" y="20" width="260" height="220" rx="10" fill="url(#zk-cloth)" /><rect x="20" y="20" width="260" height="220" rx="10" fill="url(#zk-grime)" />
            <rect x="20" y="20" width="260" height="220" rx="10" fill="url(#zk-lv)" />
            <rect x="34" y="34" width="232" height="192" rx="8" fill="none" stroke="#c49a6a" strokeWidth="3" strokeDasharray="8 4" opacity=".6" />
            <path d={rug} fill="none" stroke="#2a0e14" strokeWidth="3" />
            {/* 술 장식 */}
            {Array.from({ length: 26 }, (_, i) => <g key={i}><path d={`M${24 + i * 10} 240 v8`} stroke="#c49a6a" strokeWidth="2" /><path d={`M${24 + i * 10} 20 v-7`} stroke="#c49a6a" strokeWidth="2" /></g>)}
            <Stain x={140} y={140} r={40} c="#2a0505" o={0.6} />
          </g>
        )}
      </Hot>
      {up && !api.has('r1_mom') && <Hot label="접힌 편지 줍기" onClick={() => { api.give('r1_mom'); api.read('r1_mom'); }}>
        <Sheet x={96} y={150} w={64} h={46} c="#e4dcc6" rot={-10}>
          <path d="M100 156 l28 18 l28 -18" stroke="#8a7a5a" strokeWidth="1.2" fill="none" />
          <text x="128" y="190" fontSize="9" textAnchor="middle" fill="#5a4a3a" fontFamily={kidFont}>엄마에게</text>
        </Sheet>
      </Hot>}
    </Z>
  );
}
export function R1Musicbox({ api }) {
  const [open, setOpen] = useState(false), [n, setN] = useState(0);
  return (
    <Z>
      <Wall c="#1a1214" y0={-20} y1={280} base={false} />
      <Ground cx={154} cy={232} rx={110} ry={16} />
      <path d="M60 150 l90 -30 l90 30 l-90 30z" fill="#9a5a82" /><path d="M60 150 l90 -30 l90 30 l-90 30z" fill="url(#zk-wood)" opacity=".7" /><path d="M60 150 l90 -30 l90 30 l-90 30z" fill="url(#zk-top)" />
      <path d="M60 150 v60 l90 30 v-60z" fill="#6e3e5c" /><path d="M60 150 v60 l90 30 v-60z" fill="url(#zk-wood)" opacity=".7" />
      <path d="M240 150 v60 l-90 30 v-60z" fill="#7e4a6a" /><path d="M240 150 v60 l-90 30 v-60z" fill="url(#zk-wood)" opacity=".7" /><path d="M240 150 v60 l-90 30 v-60z" fill="#000" opacity=".25" />
      {/* 금테·열쇠 구멍·태엽 */}
      <path d="M60 156 l90 30 l90 -30 M60 204 l90 30 l90 -30" stroke="#c9a85a" strokeWidth="2.4" fill="none" opacity=".8" />
      <path d="M150 180 v60" stroke="#c9a85a" strokeWidth="2" opacity=".6" />
      <g transform="translate(104 196)"><circle r="3" fill="#120a08" /><path d="M-1.2 2 h2.4 l1 6 h-4.4z" fill="#120a08" /></g>
      <g transform="translate(244 184)"><rect x="0" y="-3" width="12" height="6" fill="#a8923a" /><path d="M12 -10 q8 0 8 10 q0 10 -8 10z" fill="#c9a85a" stroke="#6a5a2a" /></g>
      <path d="M60 150 l90 -30 l90 30" stroke="#fff" strokeWidth="1" fill="none" opacity=".25" />
      {open && <g>
        <path d="M60 150 l90 -30 v-90 l-90 30z" fill="#7e4a6a" stroke="#2a1420" /><path d="M60 150 l90 -30 v-90 l-90 30z" fill="url(#zk-wood)" opacity=".6" />
        <rect x="76" y="70" width="56" height="54" fill="#cfd3d8" opacity=".55" transform="skewY(-18)" />
        <rect x="76" y="70" width="56" height="54" fill="url(#zk-glass)" transform="skewY(-18)" />
        <g key={n}>
          <ellipse cx="150" cy="150" rx="18" ry="6" fill="#d8c0a8" />
          <g style={{ transformOrigin: '150px 130px', animation: api.reduce ? undefined : 'escWiggle .5s ease-in-out infinite' }}>
            <path d="M150 140 l-14 -4 l14 -26 l14 26z" fill="#f2d6e0" /><path d="M150 140 l14 -4 l-14 -26z" fill="#000" opacity=".15" /><circle cx="150" cy="104" r="8" fill="#e6d6c6" />
            <circle cx="147" cy="103" r="1.6" fill="#000" /><circle cx="153" cy="103" r="1.6" fill="#000" /><path d="M147 108 q3 2 6 0" stroke="#7a0a0a" strokeWidth="1.2" fill="none" />
            {n > 1 && <path d="M150 96 q-6 -14 0 -18 q6 4 0 18z" fill="#6e0a0a" />}
          </g>
        </g>
      </g>}
      <Hot label="오르골 열기" onClick={() => { if (!open) setOpen(true); else { setN((v) => v + 1); if (n === 1) api.scare('doll'); } }}><rect x="50" y="20" width="200" height="230" fill="transparent" /></Hot>
    </Z>
  );
}
