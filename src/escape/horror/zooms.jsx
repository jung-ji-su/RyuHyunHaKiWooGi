// 공포 테마 확대 화면(2026-12-15) — 방 물건을 누르면 화면 가득 열리는 그림 + 동작. 정답 판정은 api.check(키, 입력)만 쓴다.
// api: run, owner, reduce, has(id), flag(k), val(k), set(k, v), give(id), take(id), sel, useSel(id), check(key, input),
//      scare(kind), bugs(kind), quake(), read(id), close()
import { useEffect, useState } from 'react';
import { Box } from '@mui/material';
import { DigitLock, DirLock, SymbolDials, Keypad, Paper } from '../widgets';
import { ESC_KF, kidFont, font } from '../style';
import { ITEMS, SYMBOLS, CANDLE_COLORS, CANDLE_ORDER, pagesOf as pagesFor } from './data';
import { ItemIcon, Sym } from './art';
import { Roach } from './scenes';

const Z = ({ children, vb = '0 0 300 260', h }) => <svg viewBox={vb} width="100%" style={{ display: 'block', maxHeight: h ?? '52vh', overflow: 'visible' }}>{children}</svg>;
const Hot = ({ onClick, label, children, disabled }) => (
  <g role="button" aria-label={label} tabIndex={disabled ? -1 : 0} onClick={disabled ? undefined : onClick} style={{ cursor: disabled ? 'default' : 'pointer', outline: 'none' }}>{children}</g>
);
const Col = ({ children, gap = 14 }) => <Box sx={{ ...ESC_KF, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: `${gap}px`, width: '100%' }}>{children}</Box>;
const Hand = ({ x, y, r = 0, s = 1, o = 0.8 }) => (
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`} opacity={o} fill="#6e0a0a">
    <ellipse cx="0" cy="4" rx="7" ry="8" />{[-6, -2.2, 1.6, 5.4].map((dx, i) => <rect key={i} x={dx - 1.5} y={-12 + Math.abs(i - 1.5) * 1.6} width="3.2" height="12" rx="1.6" />)}
  </g>
);
const Shake = ({ n, children }) => <Box key={n} sx={{ ...ESC_KF, width: '100%', animation: n ? 'escShake .45s ease-in-out' : undefined }}>{children}</Box>;
const useRattle = () => { const [n, setN] = useState(0); return [n, () => setN((v) => v + 1)]; };
const Item = ({ id, x, y, s = 44, onTake, label }) => (
  <Hot onClick={onTake} label={label ?? ITEMS[id]?.name}>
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

// ═══════════════ 1방 ═══════════════
export function R1Drawing({ api }) {
  const [blink, setBlink] = useState(false);
  return (
    <Z>
      <rect x="20" y="10" width="260" height="240" fill="#e7dcc4" transform="rotate(-2 150 130)" />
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
    </Z>
  );
}
export function R1Window({ api }) {
  const face = api.flag('r1.face');
  return (
    <Z>
      <rect x="30" y="10" width="240" height="240" fill="#060a16" stroke="#3b3326" strokeWidth="14" />
      <circle cx="210" cy="60" r="26" fill="#dfe6ff" opacity=".9" />
      <path d="M30 130 h240 M150 10 v240" stroke="#3b3326" strokeWidth="10" />
      {face && (
        <g opacity=".92">
          <ellipse cx="96" cy="120" rx="44" ry="56" fill="#b9c2bd" />
          <ellipse cx="80" cy="108" rx="11" ry="14" fill="#000" /><ellipse cx="112" cy="108" rx="11" ry="14" fill="#000" />
          <ellipse cx="96" cy="150" rx="10" ry="16" fill="#050505" />
          <path d="M80 122 q-2 30 2 50 M112 122 q2 30 -2 50" stroke="#6e0a0a" strokeWidth="3" fill="none" />
        </g>
      )}
      <Hand x={70} y={210} r={-8} s={2.1} o={0.7} /><Hand x={226} y={196} r={14} s={1.8} o={0.6} /><Hand x={180} y={230} r={4} s={1.6} o={0.5} />
      <path d="M70 218 q4 20 -2 34 M226 204 q-2 26 4 46" stroke="#6e0a0a" strokeWidth="4" fill="none" />
      <Hot label="유리창 두드리기" onClick={() => { if (!face) { api.set('r1.face'); api.scare('window'); } else api.quake(); }}><rect x="30" y="10" width="240" height="240" fill="transparent" /></Hot>
    </Z>
  );
}
export function R1Cages({ api }) {
  useEffect(() => { if (!api.flag('r1.seenCages')) api.set('r1.seenCages'); }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Z>
      <rect x="0" y="196" width="300" height="16" fill="#3b2a1d" />
      {['밤이', '솜이', '콩이'].map((nm, i) => (
        <g key={nm} transform={`translate(${14 + i * 96} 60)`}>
          <rect width="80" height="132" fill="#0e0e0e" opacity=".6" />
          {Array.from({ length: 11 }, (_, k) => <rect key={k} x={k * 7.8} width="2" height="132" fill="#8a867a" />)}
          <rect width="80" height="5" fill="#8a867a" /><rect y="127" width="80" height="5" fill="#8a867a" />
          <rect x="52" y="56" width="22" height="26" fill="#6a665a" /><circle cx="63" cy="69" r="3" fill="#111" />
          <ellipse cx="40" cy="120" rx="24" ry="5" fill="#c9b07a" opacity=".5" />
          <path d={`M${20 + i * 10} 118 q4 -10 10 -4 q6 6 12 -2`} stroke="#6e0a0a" strokeWidth="3" fill="none" />
          <rect x="12" y="140" width="56" height="26" fill="#efe7cf" transform={`rotate(${[-3, 2, -1][i]} 40 153)`} />
          <text x="40" y="159" fontSize="17" textAnchor="middle" fill="#2c2a40" fontFamily={kidFont} transform={`rotate(${[-3, 2, -1][i]} 40 153)`}>{nm}</text>
        </g>
      ))}
    </Z>
  );
}
export function R1Dresser({ api }) {
  const open = api.flag('r1.drawer');
  if (!open) return <Col><Z h="30vh"><rect x="10" y="20" width="280" height="200" fill="#3a2a1f" /><rect x="24" y="70" width="252" height="100" fill="#2c2018" /><rect x="130" y="110" width="40" height="10" rx="5" fill="#8a7a5a" /><path d="M210 20 q8 60 2 140" stroke="#5e0909" strokeWidth="5" fill="none" /></Z>
    <DigitLock n={3} onTry={(v) => { if (api.check('r1.drawer', v)) { api.set('r1.drawer'); return true; } return false; }} /></Col>;
  return (
    <Z>
      <rect x="10" y="40" width="280" height="200" fill="#1a120c" stroke="#4a3628" strokeWidth="8" />
      <rect x="10" y="30" width="280" height="16" fill="#4a3628" />
      <ellipse cx="150" cy="200" rx="110" ry="20" fill="#2a0606" />
      {!api.has('r1_last') && <Hot label="피 묻은 종이 줍기" onClick={() => { api.give('r1_last'); api.read('r1_last'); }}><g transform="translate(70 90) rotate(-8)"><rect width="90" height="110" fill="#d9c9aa" /><ellipse cx="60" cy="80" rx="26" ry="18" fill="#7a0909" />{[20, 34, 48, 62].map((y) => <rect key={y} x="12" y={y} width="60" height="3" fill="#6a6050" />)}</g></Hot>}
      {!api.has('r1_key') && !api.flag('r1.exit') && <Item id="r1_key" x={214} y={160} s={66} onTake={() => api.give('r1_key')} />}
    </Z>
  );
}
export function R1Diary({ api }) {
  return (
    <DocPick api={api} id="r1_diary">
      <Hot label="일기장 펼치기" onClick={() => api.give('r1_diary')}>
        <g transform="translate(70 40) rotate(-4)"><rect width="160" height="190" rx="8" fill="#c98aa6" /><rect x="10" y="10" width="140" height="170" fill="#e6b7c9" /><text x="80" y="80" fontSize="22" textAnchor="middle" fill="#7a2a4a" fontFamily={kidFont}>현하의</text><text x="80" y="108" fontSize="22" textAnchor="middle" fill="#7a2a4a" fontFamily={kidFont}>그림일기 ♡</text><ellipse cx="120" cy="160" rx="22" ry="12" fill="#7a0909" opacity=".7" /></g>
      </Hot>
    </DocPick>
  );
}
const SHAPE = { circle: 'r1_block_circle', tri: 'r1_block_tri', sq: 'r1_block_sq' };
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
      <rect x="40" y="10" width="220" height="240" fill="#0d0a08" stroke="#2d2119" strokeWidth="10" />
      <path d="M260 10 l30 10 v220 l-30 10z" fill="#3a2a1f" />
      <rect x="44" y="130" width="212" height="6" fill="#2d2119" />
      {[[70, 120], [110, 122], [200, 118]].map(([x, y], i) => <g key={i} transform={`translate(${x} ${y})`}><ellipse rx="10" ry="4" fill="#1a1a1a" /><circle cy="-10" r="8" fill="#3a3a3a" /></g>)}
      {!api.has('r1_photo') ? <Hot label="사진 줍기" onClick={() => { api.give('r1_photo'); api.read('r1_photo'); }}><g transform="translate(120 40) rotate(8)"><rect width="66" height="78" fill="#eeeae0" /><rect x="6" y="6" width="54" height="50" fill="#3a3a48" /><circle cx="33" cy="28" r="9" fill="#d9c7b6" /></g></Hot>
        : <text x="150" y="80" fontSize="13" textAnchor="middle" fill="#5e0909" fontFamily={kidFont}>나가</text>}
      {Array.from({ length: 5 }, (_, i) => <path key={i} d={`M${60 + i * 44} 160 l10 60`} stroke="#5e0909" strokeWidth="3" opacity=".7" />)}
    </Z>
  );
  return (
    <Shake n={rat}>
      <Z>
        <rect x="40" y="10" width="220" height="240" fill="#3a2a1f" stroke="#2d2119" strokeWidth="10" />
        <rect x="58" y="28" width="184" height="204" fill="#463224" />
        <Hot label="동그라미 구멍" onClick={() => slot('circle')}><circle cx="98" cy="130" r="26" fill={api.flag('r1.slot.circle') ? '#d4544a' : '#0b0806'} /></Hot>
        <Hot label="세모 구멍" onClick={() => slot('tri')}><path d="M150 100 l30 54 h-60z" fill={api.flag('r1.slot.tri') ? '#e0b43a' : '#0b0806'} /></Hot>
        <Hot label="네모 구멍" onClick={() => slot('sq')}><rect x="178" y="104" width="48" height="48" fill={api.flag('r1.slot.sq') ? '#4a8ad4' : '#0b0806'} /></Hot>
        <path d="M70 200 q30 -10 60 4" stroke="#5e0909" strokeWidth="3" fill="none" />
      </Z>
    </Shake>
  );
}
export function R1Bed({ api }) {
  const up = api.flag('r1.blanket');
  return (
    <Z>
      <rect x="0" y="120" width="300" height="110" fill="#2a2420" />
      <rect x="6" y="96" width="288" height="60" fill="#c9c2b0" />
      <ellipse cx="58" cy="100" rx="44" ry="20" fill="#d8d2c4" />
      {up ? (
        <g>
          <Hand x={120} y={120} r={20} s={2} /><Hand x={176} y={128} r={-14} s={1.8} /><Hand x={226} y={116} r={30} s={1.6} o={0.6} />
          <path d="M190 110 q20 40 6 90" stroke="#6e0a0a" strokeWidth="6" fill="none" />
          {!api.has('r1_block_sq') && !api.flag('r1.slot.sq') && <Item id="r1_block_sq" x={250} y={136} s={44} onTake={() => api.give('r1_block_sq')} />}
          {!api.has('r1_torn') && <Hot label="찢어진 종이 줍기" onClick={() => { api.give('r1_torn'); api.read('r1_torn'); }}><g transform="translate(70 128) rotate(-12)"><path d="M0 0 h56 v30 l-8 6 l8 8 v20 h-56z" fill="#e3dcc8" />{[10, 20, 30].map((y) => <rect key={y} x="8" y={y} width="36" height="3" fill="#6a6050" />)}</g></Hot>}
          <path d="M6 96 q60 -80 140 -60 q80 -20 148 40" fill="#4a3b5a" opacity=".9" />
        </g>
      ) : (
        <Hot label="이불 들추기" onClick={() => { api.set('r1.blanket'); api.quake(); }}>
          <path d="M6 96 q70 -20 150 6 q70 -16 138 -4 v58 h-288z" fill="#523f66" />
          <path d="M40 120 q60 20 100 0 M160 120 q60 20 110 0" stroke="#3f2f50" strokeWidth="3" fill="none" />
          <ellipse cx="180" cy="128" rx="40" ry="16" fill="#3b2b4a" />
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
      <rect x="80" y="150" width="140" height="18" fill="#3b2a1d" />
      <ellipse cx="150" cy="170" rx="60" ry="54" fill="#d9c7b6" />
      {open ? (
        <g>
          <path d="M110 166 q40 -30 80 0 q-40 40 -80 0" fill="#1a0505" />
          {Array.from({ length: 12 }, (_, i) => <ellipse key={i} cx={118 + (i * 17) % 64} cy={160 + (i * 7) % 16} rx="5" ry="2.2" fill="#ece4cc" transform={`rotate(${i * 33} ${118 + (i * 17) % 64} ${160 + (i * 7) % 16})`}>{!api.reduce && <animate attributeName="rx" values="5;3;5" dur={`${0.5 + (i % 4) * 0.15}s`} repeatCount="indefinite" />}</ellipse>)}
          {!api.has('r1_block_circle') && !api.flag('r1.slot.circle') && <Item id="r1_block_circle" x={150} y={172} s={40} onTake={() => api.give('r1_block_circle')} />}
          {[[90, 200], [210, 196]].map(([x, y], i) => <path key={i} d={`M${x} ${y} q${i ? 10 : -10} 20 ${i ? 4 : -4} 40`} stroke="#ece4cc" strokeWidth="3" fill="none" />)}
        </g>
      ) : (
        <Hot label="배 꿰맨 자국 뜯기" onClick={() => { api.set('r1.belly'); api.bugs('maggot'); }}>
          <rect x="100" y="140" width="100" height="60" fill="transparent" />
          <path d="M110 168 h80" stroke="#5e2020" strokeWidth="2" />{Array.from({ length: 8 }, (_, i) => <path key={i} d={`M${114 + i * 10} 160 l4 16`} stroke="#5e2020" strokeWidth="2.4" />)}
        </Hot>
      )}
      <g transform={`rotate(${turned && !api.reduce ? 0 : 0} 150 80)`}>
        <circle cx="150" cy="80" r="56" fill="#e6d6c6" />
        <path d="M94 66 q56 -70 112 0 q-6 -36 -56 -44 q-50 8 -56 44z" fill="#2a1a12" />
        <circle cx="128" cy="84" r="15" fill="#f4f0ea" /><circle cx="172" cy="84" r="15" fill="#f4f0ea" />
        <circle cx="128" cy="86" r={turned ? 9 : 7} fill={turned ? '#900' : '#000'} /><circle cx="172" cy="86" r={turned ? 9 : 7} fill={turned ? '#900' : '#000'} />
        <path d="M128 112 q22 12 44 0" stroke="#7a0a0a" strokeWidth="4" fill="none" />
        <path d="M124 98 q4 30 -4 58 M176 98 q-2 24 4 40" stroke="#7a0a0a" strokeWidth="3.5" fill="none" />
      </g>
    </Z>
  );
}
export function R1Toybox({ api }) {
  const open = api.flag('r1.box');
  return (
    <Z>
      <rect x="30" y="100" width="240" height="140" fill="#5a3a2a" stroke="#2a1a12" strokeWidth="6" />
      {open ? (
        <g>
          <path d="M30 100 l30 -80 h180 l30 80z" fill="#3a241a" />
          <rect x="40" y="104" width="220" height="40" fill="#1a0f0a" />
          <g transform="translate(70 96)"><circle r="16" fill="#e6d6c6" /><circle cx="-5" cy="-2" r="3" fill="#000" /><path d="M-6 8 q6 -3 12 0" stroke="#000" strokeWidth="2" fill="none" /></g>
          <rect x="200" y="86" width="40" height="22" fill="#3a6a3a" transform="rotate(16 220 97)" />
          <rect x="102" y="88" width="34" height="18" fill="#6a3a6a" transform="rotate(-10 119 97)" />
          {!api.has('r1_block_tri') && !api.flag('r1.slot.tri') && <Item id="r1_block_tri" x={164} y={100} s={44} onTake={() => api.give('r1_block_tri')} />}
        </g>
      ) : (
        <Hot label="뚜껑 열기" onClick={() => { api.set('r1.box'); api.bugs('roach'); }}>
          <rect x="24" y="80" width="252" height="30" fill="#6a4632" stroke="#2a1a12" strokeWidth="5" />
          <path d="M140 110 q4 20 -2 40" stroke="#5e0909" strokeWidth="4" fill="none" />
          <g transform="translate(220 112) rotate(30)"><Roach s={1.4} /></g>
        </Hot>
      )}
      {[0, 1, 2].map((i) => <rect key={i} x={50 + i * 76} y="160" width="50" height="50" fill={['#7a4a3a', '#4a5a3a', '#3a4a6a'][i]} opacity=".55" />)}
    </Z>
  );
}
export function R1Hatch({ api }) {
  const [rat, rattle] = useRattle();
  const tap = () => {
    if (api.useSel('r1_key')) { api.take('r1_key'); api.set('r1.exit'); api.quake(); api.close(); return; }
    rattle(); api.quake();
  };
  return (
    <Shake n={rat}>
      <Z>
        <rect x="20" y="40" width="260" height="180" fill="#2a1d14" stroke="#140d09" strokeWidth="8" />
        {[0, 1, 2, 3, 4].map((i) => <rect key={i} x={30 + i * 50} y="50" width="44" height="160" fill="#352418" />)}
        <path d="M30 70 q120 90 240 0 M30 190 q120 -80 240 0" stroke="#6d6860" strokeWidth="8" fill="none" strokeDasharray="14 6" />
        <Hot label="자물쇠" onClick={tap}>
          <g transform="translate(150 130)"><path d="M-20 -6 v-20 a20 20 0 0 1 40 0 v20" fill="none" stroke="#8e8670" strokeWidth="7" /><rect x="-26" y="-6" width="52" height="46" rx="5" fill="#6d6450" /><circle cy="12" r="6" fill="#000" /><rect x="-2.5" y="12" width="5" height="16" fill="#000" /></g>
        </Hot>
        <path d="M40 220 q8 20 0 40 M250 220 q-6 24 2 40" stroke="#5e0909" strokeWidth="4" fill="none" />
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
        <svg viewBox="0 0 240 280" width="100%" style={{ display: 'block' }}>
          <g transform="rotate(-3 120 140)">
            <rect x="10" y="6" width="220" height="266" fill={back ? '#e8e2d2' : '#f1ede4'} stroke="#c9c2b0" />
            {!back ? (
              <g>
                <rect x="22" y="18" width="196" height="190" fill="#3a3a48" />
                <rect x="22" y="150" width="196" height="58" fill="#2a2420" />
                <circle cx="120" cy="96" r="30" fill="#d9c7b6" /><path d="M88 86 q32 -44 64 0 q-4 -26 -32 -30 q-28 4 -32 30z" fill="#2a1a12" />
                <path d="M96 84 l48 26 M100 110 l44 -30 M104 96 h40" stroke="#1a1a1a" strokeWidth="5" />
                <path d="M84 130 q36 40 72 0 v60 h-72z" fill="#d65a8a" />
                {[70, 120, 170].map((x, i) => <g key={i} transform={`translate(${x} 176)`}><ellipse rx="16" ry="12" fill={['#e8d6b8', '#9c6a3c', '#d9a85a'][i]} /><circle cx="-6" cy="-3" r="2.4" fill="#000" /><circle cx="6" cy="-3" r="2.4" fill="#000" /></g>)}
                <ellipse cx="190" cy="40" rx="16" ry="22" fill="#e8e4d8" opacity=".14" />
                <text x="120" y="244" fontSize="18" textAnchor="middle" fill="#2c2a40" fontFamily={kidFont}>우리 가족 ♡</text>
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
          </g>
        </svg>
      </Box>
    </Col>
  );
}

// ═══════════════ 2방 ═══════════════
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
        <rect x="20" y="10" width="260" height="240" fill="#1a1f1d" stroke="#5a625e" strokeWidth="8" />
        <rect x="34" y="24" width="232" height="212" fill="#eaf6ff" />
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
      <rect x="0" y="200" width="300" height="12" fill="#6b6f6c" />
      {SHELF_ORDER.map((bi, slot) => { const b = BOTTLES[bi], t = turn[slot]; return (
        <Hot key={slot} label="약병 돌려 보기" onClick={() => { setTurn((a) => a.map((x, j) => (j === slot ? !x : x))); if (!api.flag('r2.seenBottles')) api.set('r2.seenBottles'); }}>
          <g transform={`translate(${22 + slot * 52} 70)`}>
            <rect x="10" y="-16" width="24" height="16" fill="#ddd" /><rect width="44" height="130" rx="10" fill={b.c} opacity=".92" />
            <rect x="6" y="20" width="32" height="20" rx="4" fill="rgba(255,255,255,.25)" />
            <rect x="5" y="54" width="34" height="44" fill="#f2efe6" />
            {t ? <text x="22" y="88" fontSize="28" textAnchor="middle" fill="#1d1d1d" fontFamily="monospace" fontWeight="700">{b.n}</text>
              : <g transform="translate(22 76)"><circle r="9" fill="#1d1d1d" /><circle cx="-3.4" cy="-1" r="2.4" fill="#f2efe6" /><circle cx="3.4" cy="-1" r="2.4" fill="#f2efe6" /><path d="M-8 12 l16 -6 M-8 6 l16 6" stroke="#1d1d1d" strokeWidth="2" /></g>}
          </g>
        </Hot>
      ); })}
      <Hot label="눈알 병" onClick={() => setEyes((e) => !e)}>
        <g transform="translate(236 216)"><rect width="56" height="40" rx="6" fill="#a9c9b2" opacity=".55" stroke="#dfe" />
          {[[14, 20], [30, 26], [44, 18], [24, 32]].map(([x, y], i) => <g key={i}><circle cx={x} cy={y} r="7" fill="#efe9dc" /><circle cx={x + (eyes ? -3 : 2)} cy={y + (eyes ? -2 : 1)} r="3" fill={eyes ? '#900' : '#2a4a7a'} /></g>)}
        </g>
      </Hot>
    </Z>
  );
}
export function R2Cabinet({ api }) {
  const open = api.flag('r2.cabinet');
  if (!open) return (
    <Col>
      <Z h="26vh"><rect x="40" y="10" width="220" height="200" fill="#cfd6d2" stroke="#7d8682" strokeWidth="6" /><rect x="56" y="26" width="188" height="140" fill="#3f504a" /><path d="M70 40 l40 110" stroke="#dfe" strokeWidth="4" opacity=".3" /><rect x="88" y="60" width="124" height="80" fill="#0b1320" opacity=".5" /></Z>
      <DigitLock n={4} tone="#8e958f" dark="#3a403c" onTry={(v) => { if (api.check('r2.cabinet', v)) { api.set('r2.cabinet'); return true; } return false; }} />
    </Col>
  );
  return (
    <Z>
      <rect x="40" y="10" width="220" height="240" fill="#cfd6d2" stroke="#7d8682" strokeWidth="6" />
      <rect x="56" y="26" width="188" height="200" fill="#101614" />
      <rect x="56" y="126" width="188" height="6" fill="#7d8682" />
      {[[80, 118], [110, 118], [190, 118]].map(([x, y], i) => <g key={i}><rect x={x - 8} y={y - 30} width="16" height="30" rx="3" fill="#6a1a1a" opacity=".7" /></g>)}
      <g transform="translate(70 200)"><path d="M0 0 l60 -14 l4 6 l-58 16z" fill="#c9ccc8" /><path d="M60 -14 l16 -4" stroke="#c9ccc8" strokeWidth="3" /><ellipse cx="30" cy="-2" rx="10" ry="4" fill="#7a0909" /></g>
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
      <rect x="40" y="6" width="220" height="200" fill="#3c4a46" stroke="#8a948f" strokeWidth="10" />
      <rect x="50" y="16" width="200" height="180" fill={dark ? '#050806' : '#6a7d78'} />
      {!dark && <g><path d="M60 180 L230 30" stroke="#a9bdb7" strokeWidth="8" opacity=".25" /><ellipse cx="150" cy="150" rx="26" ry="22" fill="#c9a57a" opacity=".7" /><circle cx="141" cy="146" r="3" fill="#111" /><circle cx="159" cy="146" r="3" fill="#111" />
        <path d="M200 196 V90 q10 -30 22 0 V196z" fill="#1b2420" opacity={api.flag('r2.mirrorScare') ? 0.5 : 0} /></g>}
      {dark && (
        <g fill="none" stroke="#a6ffbf" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" style={{ filter: 'drop-shadow(0 0 4px #5dff86)' }}>
          <text x="150" y="58" fontSize="22" textAnchor="middle" fill="#a6ffbf" stroke="none" fontFamily={kidFont} transform="translate(300 0) scale(-1 1)">사물함</text>
          {['L', 'L', 'U', 'R', 'D'].map((d, i) => { const x = 74 + i * 38, y = 120; const a = { L: `M${x + 12} ${y} H${x - 12} M${x - 4} ${y - 8} L${x - 12} ${y} L${x - 4} ${y + 8}`, R: `M${x - 12} ${y} H${x + 12} M${x + 4} ${y - 8} L${x + 12} ${y} L${x + 4} ${y + 8}`, U: `M${x} ${y + 12} V${y - 12} M${x - 8} ${y - 4} L${x} ${y - 12} L${x + 8} ${y - 4}`, D: `M${x} ${y - 12} V${y + 12} M${x - 8} ${y + 4} L${x} ${y + 12} L${x + 8} ${y + 4}` }[d]; return <path key={i} d={a} />; })}
          <path d="M70 160 q80 20 160 0" strokeWidth="2" opacity=".4" />
        </g>
      )}
      <path d="M70 40 l40 50 l-14 16 l40 60" stroke="#1f2a27" strokeWidth="2" fill="none" />
      <rect x="20" y="214" width="260" height="30" fill="#c9cfcc" /><path d="M130 220 q10 30 -4 40" stroke="#6e0a0a" strokeWidth="4" fill="none" />
    </Z>
  );
}
export function R2Locker({ api }) {
  const open = api.flag('r2.locker');
  if (!open) return (
    <Col>
      <Z h="24vh"><rect x="70" y="0" width="160" height="200" fill="#4b5a62" stroke="#29333a" strokeWidth="6" />{[0, 1, 2, 3, 4, 5].map((i) => <rect key={i} x="100" y={20 + i * 10} width="100" height="4" fill="#29333a" />)}<path d="M100 150 q40 10 60 50" stroke="#6e0a0a" strokeWidth="5" fill="none" /></Z>
      <DirLock len={5} onTry={(v) => { if (api.check('r2.locker', v)) { setTimeout(() => api.set('r2.locker'), 350); return true; } return false; }} />
    </Col>
  );
  return (
    <Z>
      <rect x="70" y="0" width="160" height="250" fill="#1a2024" stroke="#29333a" strokeWidth="6" />
      <path d="M230 0 l50 20 v210 l-50 20z" fill="#3b4850" />
      <rect x="76" y="90" width="148" height="5" fill="#29333a" />
      <path d="M96 20 v60 M106 20 v50" stroke="#ddd" strokeWidth="3" /><path d="M92 20 h20" stroke="#ddd" strokeWidth="3" />
      <g transform="translate(150 50)"><path d="M-14 -20 q14 -10 28 0 v40 h-28z" fill="#d9dcd6" opacity=".9" /><ellipse cx="0" cy="10" rx="10" ry="8" fill="#7a0909" opacity=".7" /></g>
      {!api.has('r2_handle') && !api.flag('r2.handle') && <Item id="r2_handle" x={130} y={160} s={70} onTake={() => api.give('r2_handle')} />}
      {!api.has('r2_memo') && <Hot label="메모 줍기" onClick={() => { api.give('r2_memo'); api.read('r2_memo'); }}><g transform="translate(166 196) rotate(8)"><rect width="46" height="40" fill="#cfc7b3" />{[8, 16, 24].map((y) => <rect key={y} x="6" y={y} width="30" height="2.4" fill="#6a6050" />)}</g></Hot>}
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
          <rect x="60" y="0" width="180" height="230" fill="#56605c" stroke="#2a302d" strokeWidth="8" />
          <rect x="78" y="16" width="144" height="80" fill="#47504c" />
          <rect x="86" y="26" width="50" height="30" fill="#1c2420" /><text x="111" y="48" fontSize="16" textAnchor="middle" fill="#7fe08f" fontFamily="monospace">444</text>
          <Hot label={handle ? '손잡이' : '손잡이 구멍'} onClick={hole}>
            {handle ? <rect x="70" y="130" width="60" height="16" rx="8" fill="#b8bcb6" stroke="#5c625e" strokeWidth="2" /> : <><circle cx="94" cy="138" r="18" fill="transparent" /><circle cx="94" cy="138" r="9" fill="#0a0a0a" /></>}
          </Hot>
          <Hand x={180} y={170} r={-12} s={2.2} o={0.7} /><Hand x={210} y={200} r={10} s={1.8} o={0.6} />
          <path d="M100 150 q10 40 0 80" stroke="#6e0a0a" strokeWidth="4" fill="none" />
        </Z>
      </Shake>
      <Keypad len={4} disabled={!handle} onTry={(v) => { if (api.check('r2.door', v)) { setTimeout(() => { api.set('r2.exit'); api.close(); }, 500); return true; } api.quake(); return false; }} />
    </Col>
  );
}
export function R2Curtain({ api }) {
  const open = api.flag('r2.curtain');
  return (
    <Z>
      <rect x="0" y="0" width="300" height="8" fill="#8a918d" />
      {open ? (
        <g>
          <rect x="40" y="120" width="220" height="70" fill="#9aa19d" /><rect x="40" y="110" width="220" height="16" fill="#e8ece6" />
          <path d="M80 118 h40 M160 118 h40" stroke="#2c2c2c" strokeWidth="8" />
          <ellipse cx="150" cy="122" rx="60" ry="10" fill="#6e0a0a" opacity=".7" />
          <text x="150" y="226" fontSize="14" textAnchor="middle" fill="#7a0909" fontFamily={kidFont}>443</text>
          <path d="M0 8 h40 q-14 100 6 250 h-46z" fill="#8fa69a" />
        </g>
      ) : (
        <Hot label="커튼 젖히기" onClick={() => { api.set('r2.curtain'); if (!api.flag('r2.curtainScare')) { api.set('r2.curtainScare'); setTimeout(() => api.scare('curtain'), 600); } }}>
          <path d="M0 8 h300 q-16 80 0 140 q16 60 -8 112 h-292z" fill="#8fa69a" />
          {[30, 80, 130, 180, 230, 270].map((x) => <path key={x} d={`M${x} 10 q-10 120 4 248`} stroke="#6a8074" strokeWidth="4" fill="none" />)}
          <path d="M120 70 q30 -40 60 0 v150 h-60z" fill="#000" opacity=".22" />
          <ellipse cx="140" cy="96" rx="4" ry="2" fill="#fff" opacity=".15" /><ellipse cx="160" cy="96" rx="4" ry="2" fill="#fff" opacity=".15" />
        </Hot>
      )}
    </Z>
  );
}
export function R2Bed({ api }) {
  const off = api.flag('r2.sheet');
  return (
    <Z>
      <rect x="10" y="150" width="280" height="60" fill="#9aa19d" />
      <rect x="10" y="130" width="280" height="30" fill={off ? '#6e7672' : '#e8ece6'} />
      {off ? (
        <g>
          <path d="M60 144 h70 M170 144 h70" stroke="#2c2c2c" strokeWidth="10" />
          <ellipse cx="150" cy="150" rx="80" ry="14" fill="#5e0909" opacity=".85" />
          <g transform="translate(206 120)"><rect width="60" height="16" rx="8" fill="#e8ece6" /><text x="30" y="12" fontSize="10" textAnchor="middle" fill="#333" fontFamily="monospace">443 콩이</text></g>
          {!api.has('r2_nurse') && <Hot label="쪽지 줍기" onClick={() => { api.give('r2_nurse'); api.read('r2_nurse'); }}><g transform="translate(70 100) rotate(-10)"><rect width="56" height="44" fill="#ded6c2" />{[10, 20, 30].map((y) => <rect key={y} x="8" y={y} width="36" height="3" fill="#6a6050" />)}</g></Hot>}
        </g>
      ) : (
        <Hot label="시트 걷기" onClick={() => { api.set('r2.sheet'); api.bugs('roach'); }}>
          <path d="M10 130 q140 -30 280 0 v40 h-280z" fill="#e8ece6" />
          <ellipse cx="150" cy="140" rx="70" ry="14" fill="#7a0b0b" opacity=".6" />
          <path d="M120 120 q20 -14 40 0" stroke="#7a0b0b" strokeWidth="3" fill="none" />
        </Hot>
      )}
    </Z>
  );
}
export function R2Chart({ api }) {
  return (
    <DocPick api={api} id="r2_chart">
      <Hot label="차트 집기" onClick={() => api.give('r2_chart')}><g transform="translate(80 10)"><rect width="140" height="200" fill="#7b5a3a" /><rect x="10" y="24" width="120" height="166" fill="#eef0e8" /><rect x="44" y="0" width="52" height="24" fill="#aaa" />{[0, 1, 2, 3, 4, 5, 6].map((i) => <rect key={i} x="20" y={44 + i * 18} width={90 - (i % 3) * 14} height="4" fill="#666" />)}<ellipse cx="100" cy="170" rx="20" ry="10" fill="#7a0909" opacity=".6" /></g></Hot>
    </DocPick>
  );
}
export function R2Ledger({ api }) {
  return (
    <DocPick api={api} id="r2_ledger">
      <Hot label="명부 펼치기" onClick={() => api.give('r2_ledger')}><g transform="translate(40 40)"><rect width="220" height="160" fill="#2a1a12" /><rect x="10" y="10" width="96" height="140" fill="#d8cdb0" /><rect x="114" y="10" width="96" height="140" fill="#d8cdb0" />{Array.from({ length: 10 }, (_, i) => <g key={i}><rect x="18" y={20 + i * 12} width="78" height="2.4" fill="#5a4e3a" /><rect x="122" y={20 + i * 12} width="78" height="2.4" fill={i === 9 ? '#9b0d0d' : '#5a4e3a'} /></g>)}</g></Hot>
    </DocPick>
  );
}
export function R2Wheelchair({ api }) {
  const [off, setOff] = useState(false);
  return (
    <Z>
      <circle cx="110" cy="190" r="56" fill="none" stroke="#7d8480" strokeWidth="8" /><circle cx="236" cy="222" r="18" fill="none" stroke="#7d8480" strokeWidth="6" />
      <path d="M80 40 v130 h170 v-40" stroke="#7d8480" strokeWidth="9" fill="none" /><rect x="84" y="120" width="160" height="16" fill="#2b2b2b" /><rect x="74" y="30" width="18" height="100" fill="#2b2b2b" />
      <Hot label="의자 위 인형" onClick={() => { if (!off) { setOff(true); api.bugs('roach'); } }}>
        <ellipse cx="170" cy="104" rx="30" ry="22" fill="#d9c7b6" />
        <g transform={off ? 'translate(40 80) rotate(80 170 70)' : ''} style={{ transition: 'transform .5s' }}>
          <circle cx="170" cy="70" r="22" fill="#d9c7b6" /><path d="M158 66 l8 4 M158 70 l8 -4 M176 66 l8 4 M176 70 l8 -4" stroke="#111" strokeWidth="2" />
          <path d="M160 80 h20" stroke="#5e2020" strokeWidth="2" />{[162, 167, 172, 177].map((x) => <path key={x} d={`M${x} 77 v6`} stroke="#5e2020" strokeWidth="1.6" />)}
        </g>
        {off && <><ellipse cx="170" cy="86" rx="10" ry="5" fill="#3a0505" /><path d="M170 86 q4 20 -2 40" stroke="#6e0a0a" strokeWidth="4" fill="none" /></>}
      </Hot>
    </Z>
  );
}

// ═══════════════ 3방 ═══════════════
const CAGE_MARK = { 솜이: 'eye', 밤이: 'hand', 콩이: 'moon' };
export function R3Cages({ api }) {
  const lit = api.flag('r3.candles');
  useEffect(() => { if (lit && !api.flag('r3.seenCages')) api.set('r3.seenCages'); }, [lit]);   // eslint-disable-line react-hooks/exhaustive-deps
  const named = [{ n: 441, nm: '솜이', r: 1, c: 0 }, { n: 442, nm: '밤이', r: 0, c: 3 }, { n: 443, nm: '콩이', r: 2, c: 2 }];
  return (
    <Z>
      {Array.from({ length: 3 }, (_, r) => Array.from({ length: 4 }, (_, c) => {
        const nmd = named.find((x) => x.r === r && x.c === c);
        return (
          <g key={`${r}${c}`} transform={`translate(${10 + c * 72} ${8 + r * 80})`}>
            <rect width="66" height="74" fill="#0b0707" />
            {Array.from({ length: 9 }, (_, k) => <rect key={k} x={k * 8} width="2" height="74" fill="#4a4440" />)}
            <rect width="66" height="4" fill="#4a4440" /><rect y="70" width="66" height="4" fill="#4a4440" />
            <text x="33" y="66" fontSize="9" textAnchor="middle" fill="#8a7a6a" fontFamily="monospace">{nmd ? nmd.n : 300 + r * 37 + c * 11}</text>
            {nmd && <><rect x="10" y="4" width="46" height="16" fill="#d8c9a6" opacity={lit ? 1 : 0.25} /><text x="33" y="16" fontSize="11" textAnchor="middle" fill="#2a1a12" fontFamily={kidFont} opacity={lit ? 1 : 0.2}>{nmd.nm}</text>
              <g transform="translate(19 24)" opacity={lit ? 1 : 0.06}><svg width="28" height="28"><Sym id={CAGE_MARK[nmd.nm]} c="#b51414" /></svg></g></>}
            {(r + c) % 3 === 0 && !nmd && <ellipse cx="33" cy="58" rx="16" ry="5" fill="#5e0909" />}
          </g>
        );
      }))}
      <Hot label="444번 케이지" onClick={() => { if (!api.flag('r3.grab')) { api.set('r3.grab'); api.scare('grab'); } else api.quake(); }}>
        <g transform="translate(110 250)"><rect width="80" height="10" fill="#4a4440" /><text x="40" y="9" fontSize="9" textAnchor="middle" fill="#c22" fontFamily="monospace">444 · {api.owner}네 햄찌</text></g>
      </Hot>
      {!lit && <rect width="300" height="260" fill="#000" opacity=".55" />}
    </Z>
  );
}
export function R3Door({ api }) {
  return (
    <Col gap={10}>
      <Z h="20vh" vb="0 0 300 150"><path d="M60 150 V50 a90 50 0 0 1 180 0 V150z" fill="#2a1d18" stroke="#0d0807" strokeWidth="8" /><text x="150" y="60" fontSize="30" textAnchor="middle" fill="#8a1010" fontFamily="serif">444</text>{[90, 120].map((y) => <rect key={y} x="60" y={y} width="180" height="8" fill="#3d2a20" />)}<Hand x={90} y={110} s={1.6} r={-20} o={0.6} /></Z>
      <SymbolDials symbols={SYMBOLS} n={4} render={(s) => <Sym id={s} c="#d8cfb4" />} onTry={(v) => { if (api.check('r3.door', v)) { setTimeout(() => { api.set('r3.exit'); api.close(); }, 600); return true; } api.quake(); return false; }} />
    </Col>
  );
}
export function R3Writing({ api }) {
  const [re, setRe] = useState(false);
  return (
    <Z>
      <rect width="300" height="260" fill="#231816" />
      <Hot label="피 글씨" onClick={() => { setRe(true); api.quake(); }}>
        <rect width="300" height="260" fill="transparent" />
        <text x="150" y="90" fontSize="72" textAnchor="middle" fill="#7a0909" fontFamily={kidFont}>444</text>
        <text x="150" y="160" fontSize={re ? 26 : 34} textAnchor="middle" fill="#7a0909" fontFamily={kidFont}>{re ? `${api.owner}네 햄찌` : '다음은 너야'}</text>
        {re && <text x="150" y="200" fontSize="22" textAnchor="middle" fill="#7a0909" fontFamily={kidFont}>어서 와</text>}
        {[70, 120, 170, 220].map((x, i) => <g key={x}><rect x={x - 3} y={96 + (i % 2) * 70} width="6" height={30 + i * 6} rx="3" fill="#7a0909" />{!api.reduce && <circle cx={x} cy={130 + (i % 2) * 70 + i * 6} r="5" fill="#7a0909"><animate attributeName="cy" values={`${126 + (i % 2) * 70 + i * 6};${240};${240}`} keyTimes="0;.4;1" dur={`${3 + i}s`} repeatCount="indefinite" /></circle>}</g>)}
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
          <rect x="70" y="0" width="160" height="260" fill="#3a2418" stroke="#120a08" strokeWidth="6" />
          <Hot label={hand ? '시계' : '시계 바늘 구멍'} onClick={face}>
            <circle cx="150" cy="80" r="62" fill="#d8cfb4" stroke="#6b4f2a" strokeWidth="6" />
            {Array.from({ length: 12 }, (_, i) => <text key={i} x={150 + Math.sin(i * Math.PI / 6) * 48} y={86 - Math.cos(i * Math.PI / 6) * 48} fontSize="13" textAnchor="middle" fill="#2a1a12" fontFamily="serif">{['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'][i]}</text>)}
            <path d={`M150 80 L${150 + Math.sin(ha * Math.PI / 180) * 30} ${80 - Math.cos(ha * Math.PI / 180) * 30}`} stroke="#1a0f0a" strokeWidth="7" strokeLinecap="round" style={{ transition: 'all .25s' }} />
            {hand && <path d={`M150 80 L${150 + Math.sin(ma * Math.PI / 180) * 48} ${80 - Math.cos(ma * Math.PI / 180) * 48}`} stroke="#1a0f0a" strokeWidth="4" strokeLinecap="round" style={{ transition: 'all .25s' }} />}
            <circle cx="150" cy="80" r="6" fill={hand ? '#6b4f2a' : '#0a0a0a'} />
          </Hot>
          <rect x="112" y="160" width="76" height="94" fill={solved ? '#0b0605' : '#2a1a12'} stroke="#6b4f2a" strokeWidth="4" />
          {!solved && <><path d="M150 160 V230" stroke="#8a7a5a" strokeWidth="3" /><circle cx="150" cy="236" r="14" fill="#a8923a" /></>}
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
      <svg viewBox="0 0 240 200" width="80%" style={{ display: 'block' }}>
        <path d="M30 70 q90 -70 90 30 q0 -100 90 -30 q-10 70 -90 30 q-80 40 -90 -30z" fill="#c22a4a" stroke="#6a0f22" strokeWidth="4" />
        <path d="M120 100 l-40 90 M120 100 l40 90" stroke="#c22a4a" strokeWidth="18" strokeLinecap="round" />
        <circle cx="120" cy="100" r="16" fill="#8a1530" />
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
        <rect width="300" height="260" fill="#231816" />
        {/* 벽에 새겨진 실루엣(목표) */}
        <g transform="translate(0 -110)" fill="none" stroke="#5e1010" strokeWidth="3" strokeDasharray="6 4">{PIECES.map((p, i) => <g key={i} transform={`translate(${at[i][0]} ${at[i][1]})`}>{p}</g>)}</g>
        {/* 그림자(불이 켜져야 보임) */}
        {lit && <g transform="translate(0 -110)" fill="#000" opacity=".75">{PIECES.map((p, i) => (i < 2 || bone) && <g key={i} transform={`translate(${at[i][0]} ${at[i][1]}) rotate(${rot[i] * 90})`} style={{ transition: 'transform .3s' }}>{p}</g>)}</g>}
        <rect x="20" y="160" width="260" height="90" fill="#2c211c" stroke="#0d0807" strokeWidth="4" />
        <rect x="10" y="150" width="280" height="16" fill="#3c2c24" />
        {PIECES.map((p, i) => (
          <Hot key={i} label={i === 2 && !bone ? '비어 있는 자리' : '뼈 조각 돌리기'} onClick={() => spin(i)}>
            <circle cx={at[i][0]} cy={at[i][1]} r="30" fill="#140c0a" />
            {(i < 2 || bone) && <g transform={`translate(${at[i][0]} ${at[i][1]}) rotate(${rot[i] * 90})`} fill="#e0d6bc" stroke="#7a6e54" strokeWidth="1.5" style={{ transition: 'transform .3s' }}>{p}</g>}
          </Hot>
        ))}
        <g transform="translate(150 232)"><ellipse rx="28" ry={solved ? 14 : 3} fill="#000" style={{ transition: 'ry .6s' }} /></g>
        {solved && !api.has('r3_hand') && !api.flag('r3.hand') && <Item id="r3_hand" x={150} y={232} s={40} onTake={() => api.give('r3_hand')} />}
        {!lit && <rect width="300" height="150" fill="#000" opacity=".6" />}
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
      <rect width="300" height="260" fill="#120a08" />
      <ellipse cx="150" cy="226" rx="140" ry="22" fill="#2a1612" />
      {CANDLE_ORDER.map((c, i) => (
        <Hot key={`${c}${out}`} label="촛불 켜기" onClick={() => light(c)}>
          <g transform={`translate(${42 + i * 54} ${120 + (i % 2) * 14})`}>
            <rect x="-20" y="-60" width="40" height="160" fill="transparent" />
            <rect x="-13" y="10" width="26" height="84" rx="4" fill={CANDLE_COLORS[c]} />
            <path d="M-13 18 q6 20 0 34" stroke="rgba(255,255,255,.3)" strokeWidth="3" fill="none" />
            <rect x="-1.5" y="-2" width="3" height="13" fill="#111" />
            {lit(c) && <g><ellipse cx="0" cy="-12" rx="8" ry="16" fill="#ffcf5a" opacity=".9">{!api.reduce && <animate attributeName="ry" values="16;12;17;14;16" dur={`${0.6 + i * 0.1}s`} repeatCount="indefinite" />}</ellipse><ellipse cx="0" cy="-8" rx="4" ry="8" fill="#fff6d0" /><circle cx="0" cy="-10" r="40" fill="#ff9a3a" opacity=".12" /></g>}
          </g>
        </Hot>
      ))}
    </Z>
  );
}
export function R3Book({ api }) {
  return (
    <DocPick api={api} id="r3_book">
      <Hot label="의식서 펼치기" onClick={() => api.give('r3_book')}><g transform="translate(50 40)"><path d="M0 20 l100 -20 l100 20 v150 l-100 -16 l-100 16z" fill="#3a2418" stroke="#120a08" strokeWidth="4" /><path d="M100 0 V154" stroke="#120a08" strokeWidth="3" /><g transform="translate(50 80)" fill="none" stroke="#a8301f" strokeWidth="3"><circle r="26" /><path d="M0 -26 L15 21 L-25 -8 L25 -8 L-15 21z" /></g><ellipse cx="160" cy="120" rx="18" ry="10" fill="#7a0909" /></g></Hot>
    </DocPick>
  );
}
export function R3Doll({ api }) {
  const [tilt, setTilt] = useState(false);
  return (
    <Z>
      <ellipse cx="150" cy="200" rx="64" ry="50" fill="#cbb9a8" />
      <Hot label="인형 얼굴" onClick={() => { setTilt(true); api.quake(); }}>
        <g transform={tilt ? 'rotate(38 150 110)' : ''} style={{ transition: 'transform .35s cubic-bezier(.3,1.8,.5,1)' }}>
          <circle cx="150" cy="110" r="56" fill="#e6d6c6" />
          <path d="M94 100 q56 -70 112 0 q-6 -36 -56 -44 q-50 8 -56 44z" fill="#2a1a12" />
          <path d="M122 104 l14 14 M136 104 l-14 14 M164 104 l14 14 M178 104 l-14 14" stroke="#000" strokeWidth="4" />
          <path d="M128 140 q22 10 44 0" stroke="#7a0a0a" strokeWidth="4" fill="none" />
          <path d="M129 118 q2 30 -4 60 M171 118 q2 30 6 50" stroke="#7a0a0a" strokeWidth="4" fill="none" />
          <path d="M100 56 q-22 -30 8 -44 q22 14 14 38z M200 56 q22 -30 -8 -44 q-22 14 -14 38z" fill="#c22a4a" />
        </g>
      </Hot>
      {!api.has('r3_dollnote') && <Hot label="인형 손의 쪽지" onClick={() => { api.give('r3_dollnote'); api.read('r3_dollnote'); }}><g transform="translate(196 200) rotate(-14)"><rect width="50" height="38" fill="#d8c9a6" /><ellipse cx="34" cy="26" rx="10" ry="7" fill="#7a0909" />{[8, 16].map((y) => <rect key={y} x="6" y={y} width="30" height="2.4" fill="#6a6050" />)}</g></Hot>}
    </Z>
  );
}
export function R3Pool({ api }) {
  const dig = Number(api.val('r3.dig') ?? 0);
  const tap = () => { if (dig >= 3) return; api.set('r3.dig', dig + 1); if (dig === 0) api.bugs('maggot'); };
  return (
    <Z>
      <ellipse cx="150" cy="150" rx="140" ry="90" fill="#2e0606" />
      <ellipse cx="150" cy="146" rx="120" ry="70" fill="#4a0a0a" />
      <Hot label="구더기 헤집기" onClick={tap}>
        <ellipse cx="150" cy="146" rx="120" ry="70" fill="transparent" />
        {Array.from({ length: 40 - dig * 11 }, (_, i) => { const x = 50 + ((i * 53) % 200), y = 96 + ((i * 29) % 100); return <ellipse key={i} cx={x} cy={y} rx="9" ry="3.6" fill="#ece4cc" transform={`rotate(${i * 47} ${x} ${y})`}>{!api.reduce && <animate attributeName="rx" values="9;5;9" dur={`${0.45 + (i % 6) * 0.12}s`} repeatCount="indefinite" />}</ellipse>; })}
      </Hot>
      {dig >= 3 && !api.has('r3_bone') && !api.flag('r3.boneIn') && <Item id="r3_bone" x={150} y={150} s={60} onTake={() => api.give('r3_bone')} />}
    </Z>
  );
}
export function R3Collars({ api }) {
  const [roll, setRoll] = useState(false);
  return (
    <Z>
      <ellipse cx="150" cy="200" rx="140" ry="50" fill="#140c0a" />
      {Array.from({ length: 22 }, (_, i) => <ellipse key={i} cx={30 + (i * 41) % 240} cy={150 + (i * 17) % 60} rx="24" ry="11" fill="none" stroke={['#b31b1b', '#2a4fb0', '#d0a51a', '#6a3fc4', '#2c8a3c'][i % 5]} strokeWidth="5" />)}
      {[['단추', 60, 140], ['호두', 200, 168], ['모찌', 120, 196], ['깨비', 236, 136]].map(([nm, x, y]) => <g key={nm} transform={`translate(${x} ${y})`}><rect x="-20" y="-8" width="40" height="16" rx="4" fill="#d8c9a6" /><text y="5" fontSize="11" textAnchor="middle" fill="#2a1a12" fontFamily={kidFont}>{nm}</text></g>)}
      <Hot label="머리뼈" onClick={() => { setRoll(true); api.quake(); }}>
        <g transform={roll ? 'translate(80 30) rotate(120 150 120)' : ''} style={{ transition: 'transform .6s ease-in' }}>
          <circle cx="150" cy="120" r="30" fill="#e0d6bc" /><circle cx="140" cy="116" r="8" fill="#120a08" /><circle cx="160" cy="116" r="8" fill="#120a08" /><path d="M150 128 l-4 8 h8z" fill="#120a08" />
          <rect x="132" y="140" width="36" height="12" rx="3" fill="#e0d6bc" />
        </g>
      </Hot>
    </Z>
  );
}
export function R3Web({ api }) {
  return (
    <Z>
      <rect width="300" height="260" fill="#120a08" />
      <Hot label="거미줄" onClick={() => api.bugs('spider')}>
        <g stroke="#bcbcb4" strokeWidth="1.6" fill="none" opacity=".85">
          {Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2; return <path key={i} d={`M150 130 L${150 + Math.cos(a) * 160} ${130 + Math.sin(a) * 160}`} />; })}
          {[20, 40, 62, 86, 112].map((r) => <circle key={r} cx="150" cy="130" r={r} />)}
        </g>
        <g transform="translate(150 130)"><circle r="14" fill="#111" /><circle cy="-16" r="9" fill="#111" /><circle cx="-4" cy="-18" r="2" fill="#c00" /><circle cx="4" cy="-18" r="2" fill="#c00" />{[-1, 1].map((s) => [-10, -3, 4, 11].map((y) => <path key={`${s}${y}`} d={`M${s * 10} ${y} q${s * 20} -16 ${s * 34} ${y * 1.4}`} stroke="#111" strokeWidth="3" fill="none" />))}</g>
        <ellipse cx="80" cy="200" rx="16" ry="22" fill="#e8e4d8" opacity=".5" />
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
  return <Col><Box sx={{ width: 180, height: 180 }}><ItemIcon id={id} /></Box></Col>;
}

// ═══════════════ 눌러 보면 반응만 있는 물건(단서 아님) ═══════════════
export function R1Rug({ api }) {
  const up = api.flag('r1.rug');
  return (
    <Z>
      <rect x="0" y="0" width="300" height="260" fill="#1d140e" />
      {Array.from({ length: 7 }, (_, i) => <path key={i} d={`M${i * 46} 0 v260`} stroke="#0f0a07" strokeWidth="3" />)}
      {up && <g>
        <path d="M40 60 q60 30 110 40 q60 10 110 60" stroke="#4a0606" strokeWidth="16" fill="none" strokeLinecap="round" opacity=".8" />
        {[0, 1, 2, 3].map((k) => <path key={k} d={`M${70 + k * 8} 150 l40 70`} stroke="#c8b9a0" strokeWidth="2" opacity=".55" />)}
        {[0, 1, 2, 3].map((k) => <path key={`b${k}`} d={`M${180 + k * 8} 120 l30 80`} stroke="#c8b9a0" strokeWidth="2" opacity=".45" />)}
        <ellipse cx="230" cy="180" rx="6" ry="3" fill="#d9cbb0" /><path d="M224 180 q-8 -4 -10 2" stroke="#d9cbb0" strokeWidth="2" fill="none" />
      </g>}
      <Hot label="깔개 들추기" onClick={() => { if (!up) { api.set('r1.rug'); api.bugs('roach'); } else api.quake(); }}>
        {up ? <path d="M190 0 h110 v120 q-70 10 -110 -120z" fill="#4a1f2a" stroke="#c49a6a" strokeWidth="3" strokeDasharray="8 4" />
          : <g><rect x="20" y="20" width="260" height="220" rx="10" fill="#4a1f2a" /><rect x="34" y="34" width="232" height="192" rx="8" fill="none" stroke="#c49a6a" strokeWidth="3" strokeDasharray="8 4" opacity=".6" /><ellipse cx="140" cy="140" rx="40" ry="24" fill="#2a0505" opacity=".55" /></g>}
      </Hot>
    </Z>
  );
}
export function R1Musicbox({ api }) {
  const [open, setOpen] = useState(false), [n, setN] = useState(0);
  return (
    <Z>
      <rect x="0" y="0" width="300" height="260" fill="#0c0808" />
      <path d="M60 150 l90 -30 l90 30 l-90 30z" fill="#9a5a82" /><path d="M60 150 v60 l90 30 v-60z" fill="#6e3e5c" /><path d="M240 150 v60 l-90 30 v-60z" fill="#7e4a6a" />
      {open && <g>
        <path d="M60 150 l90 -30 v-90 l-90 30z" fill="#7e4a6a" stroke="#2a1420" />
        <rect x="76" y="70" width="56" height="54" fill="#cfd3d8" opacity=".55" transform="skewY(-18)" />
        <g key={n}>
          <ellipse cx="150" cy="150" rx="18" ry="6" fill="#d8c0a8" />
          <g style={{ transformOrigin: '150px 130px', animation: api.reduce ? undefined : 'escWiggle .5s ease-in-out infinite' }}>
            <path d="M150 140 l-14 -4 l14 -26 l14 26z" fill="#f2d6e0" /><circle cx="150" cy="104" r="8" fill="#e6d6c6" />
            <circle cx="147" cy="103" r="1.6" fill="#000" /><circle cx="153" cy="103" r="1.6" fill="#000" /><path d="M147 108 q3 2 6 0" stroke="#7a0a0a" strokeWidth="1.2" fill="none" />
            {n > 1 && <path d="M150 96 q-6 -14 0 -18 q6 4 0 18z" fill="#6e0a0a" />}
          </g>
        </g>
      </g>}
      <Hot label="오르골 열기" onClick={() => { if (!open) setOpen(true); else { setN((v) => v + 1); if (n === 1) api.scare('doll'); } }}><rect x="50" y="20" width="200" height="230" fill="transparent" /></Hot>
    </Z>
  );
}
