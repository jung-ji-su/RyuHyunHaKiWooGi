// 부리부리랜드 확대 화면 1방 매표소(2026-12-20 다시 그림) — 방 그림과 같은 모양·색, 세로 틀을 꽉 채운 입체 그림.
// 정답 판정은 api.check만. 화면 설명 글 없음(간판·종이처럼 그 세계에 있는 글씨만). 물건 이름표(휴지통·분실물)는 쓰지 않는다.
// 같은 걸 여러 번 눌러도 움직임이 겹쳐 쌓이지 않게: 움직이는 동안은 다시 누른 걸 무시한다(busy).
import { useEffect, useRef, useState } from 'react';
import { Box } from '@mui/material';
import { font, kidFont } from '../style';
import { Box3, Ground, Recess, Sheet } from '../horror/zoomKit';
import { shade } from '../horror/iso';
import { RIDES, KIDS, HEIGHTS } from './data';
import { RideIcon, Randy, RandyDefs } from './art';
import { ItemView } from './views';
import { Z, Hot, Col, Shake, T, Btn, Item } from './zbits';
import { Bg, Vig, Cyl, Kernel } from './zbg';
import { useRattle, useSeen } from './zhooks';
import { buzz, sfx } from '../fx';

const won = (api) => { buzz('good'); api.quake(); };
const VB = '0 0 300 380', H = '66vh';
// 매표소 벽(분홍·크림 줄무늬, 아래 나무 징두리) + 체크 바닥 — 방 그림과 같은 색을 어둡게
const R1 = ({ fy = 300 }) => <Bg fy={fy} wall={{ kind: 'stripe', c: ['#7a5a52', '#8e5a66'], wains: '#4a2c20' }} floor={{ kind: 'checker', fc: ['#bfb19a', '#4a2a34'] }} />;
// 짧은 틀(아래에 버튼이 있는 장치)
const VBS = '0 0 300 300', HS = '46vh';

// 아이 셋 표시(분실물·키 재기 판·방송 원고에서 같은 그림): 빨간 풍선 / 파란 야구 모자 / 노란 리본
export function KidMark({ k, x, y, s = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {k === '민지' && <g><path d="M0 9 q-3 8 2 16" stroke="#777" strokeWidth="1.2" fill="none" /><ellipse rx="8" ry="10" fill={KIDS.민지} /><ellipse cx="-3" cy="-4" rx="2.4" ry="3.4" fill="#fff" opacity=".45" /><path d="M-1.6 9.6 h3.2 l-1.6 2.6z" fill="#8a1a1a" /></g>}
      {k === '준호' && <g><path d="M-10 3 q0 -14 10 -14 q10 0 10 14z" fill={KIDS.준호} stroke="#123a7a" strokeWidth="1" /><path d="M8 3 h10 q1 3 -3 4 h-7z" fill="#1f4e9a" stroke="#123a7a" strokeWidth=".8" /><path d="M-4 -9 q3 -4 7 0" stroke="#fff" strokeOpacity=".5" fill="none" /><circle cy="-11" r="1.6" fill="#123a7a" /></g>}
      {k === '서아' && <g><path d="M0 0 l-10 -7 v14z M0 0 l10 -7 v14z" fill={KIDS.서아} stroke="#8a6a10" strokeWidth="1" /><path d="M0 0 l-4 10 M0 0 l4 10" stroke={KIDS.서아} strokeWidth="2.4" /><circle r="3" fill="#d8a810" /></g>}
    </g>
  );
}

// ═══ 요금표(초록 칠판, 나무 틀) ═══
export function P1Board({ api }) {
  useSeen(api, 'p1.seenBoard');
  return (
    <Col>
      <Z vb={VB} h={H}>
        <R1 fy={330} />
        <path d="M150 6 L96 40 M150 6 L204 40" stroke="#2a2420" strokeWidth="1.6" /><circle cx="150" cy="6" r="3" fill="#8a8070" />
        <Box3 x={34} y={40} w={232} h={262} d={10} c="#7a4a2a" tex="wood">
          <Recess x={48} y={54} w={204} h={234} c="#1e3a2c" />
          <rect x="48" y="54" width="204" height="234" fill="#24432f" opacity=".85" />
          <rect x="48" y="54" width="204" height="234" fill="url(#zk-grime)" opacity=".7" />
          {/* 지운 분필 자국 */}
          <path d="M70 250 q40 -10 80 4 q30 8 70 -6" stroke="#fff" strokeOpacity=".08" strokeWidth="16" fill="none" />
          <rect x="56" y="62" width="188" height="34" fill="#c2304a" /><rect x="56" y="62" width="188" height="34" fill="url(#zk-lv)" />
          <T x={150} y={87} s={22} c="#fff" f={kidFont}>요금표</T>
          {[['어른', '1,200', 132], ['어린이', '800', 174], ['풍선', '500', 216]].map(([a, b, y]) => (
            <g key={a}><T x={70} y={y} s={20} c="#f2efe2" a="start" f={kidFont}>{a}</T><T x={232} y={y} s={22} c="#ffe08a" a="end" f={kidFont}>{b}</T><path d={`M70 ${y + 10} h162`} stroke="#f2efe2" strokeOpacity=".15" /></g>
          ))}
          <g transform="translate(150 254) scale(1.6)"><RideIcon id="carousel" c="#f2ead8" w={1.4} /></g>
          <T x={150} y={282} s={11} c="#cfe8d8" f={kidFont} o={0.85}>자유이용권 1장 = 모든 놀이기구</T>
          {/* 분필 받침 */}
          <rect x="60" y="290" width="180" height="6" fill="#5a341c" /><rect x="90" y="286" width="16" height="4" rx="2" fill="#f4f0e6" /><rect x="186" y="287" width="10" height="3" rx="1.5" fill="#f0a8b8" />
        </Box3>
        <Ground cx={150} cy={336} rx={120} ry={8} o={0.5} />
        <Vig />
      </Z>
    </Col>
  );
}

// ═══ 운영 안내(남색 판, 금테) ═══
export function P1Hours({ api }) {
  useSeen(api, 'p1.seenHours');
  return (
    <Col>
      <Z vb={VB} h={H}>
        <R1 fy={340} />
        <Box3 x={40} y={34} w={220} h={270} d={10} c="#c9b48a" tex="brush" wear={false}>
          <rect x="50" y="44" width="200" height="250" rx="4" fill="#1d2a5a" /><rect x="50" y="44" width="200" height="250" fill="url(#zk-grime)" opacity=".6" /><rect x="50" y="44" width="200" height="250" fill="url(#zk-lv)" />
          <rect x="58" y="52" width="184" height="36" fill="#f2d7a8" /><T x={150} y={78} s={20} c="#1d2a5a" w={900}>운영 안내</T>
          <T x={150} y={120} s={14} c="#cfd8ff">운영 시간</T>
          <T x={150} y={150} s={24} c="#fff" w={900} f="'Courier New',monospace">10:00 ~ 21:30</T>
          <path d="M66 168 h168" stroke="#fff" strokeOpacity=".25" />
          <rect x="66" y="180" width="168" height="62" rx="8" fill="#e0457a" /><rect x="66" y="180" width="168" height="62" rx="8" fill="url(#zk-lv)" />
          <T x={150} y={206} s={14} c="#fff" w={800}>폐장 1시간 전부터</T>
          <T x={150} y={230} s={17} c="#fff6a8" w={900}>모든 표 반값!</T>
          <T x={150} y={272} s={11} c="#9aa6d8">21:30 이후 입장 불가</T>
          {[[56, 50], [244, 50], [56, 288], [244, 288]].map(([x, y]) => <g key={`${x}${y}`}><circle cx={x} cy={y} r="3.4" fill="#8a7a50" /><path d={`M${x - 2} ${y} h4`} stroke="#3a2a10" /></g>)}
          {/* 귀퉁이 핏자국 하나 */}
          <circle cx="234" cy="282" r="4" fill="#7a1018" opacity=".7" />
        </Box3>
        <Vig />
      </Z>
    </Col>
  );
}

// ═══ 키 재기 판: 맨 위 랜디 얼굴, 아이 셋 키 줄, 120cm 빨간 줄 ═══
export function P1Height({ api }) {
  useSeen(api, 'p1.seenHeight');
  const y = (cm) => 352 - (cm - 90) * 4.8;
  return (
    <Col>
      <Z vb={VB} h={H}>
        <RandyDefs />
        <R1 fy={360} />
        <Box3 x={92} y={4} w={84} h={354} d={8} c="#f2e2b8" tex="woodv">
          {/* 랜디 얼굴 */}
          <svg x="98" y="8" width="72" height="84" viewBox="10 -2 80 96"><Randy body={false} look={0.4} /></svg>
          {Array.from({ length: 51 }, (_, i) => { const cm = 90 + i; return <g key={i}><rect x={176 - (cm % 10 === 0 ? 26 : cm % 5 === 0 ? 16 : 8)} y={y(cm)} width={cm % 10 === 0 ? 26 : cm % 5 === 0 ? 16 : 8} height="1.3" fill="#5a3a10" />{cm % 10 === 0 && <T x={146} y={y(cm) + 5} s={12} c="#5a3a10" a="end" w={900}>{cm}</T>}</g>; })}
          {HEIGHTS.map(({ n, cm }) => <path key={n} d={`M96 ${y(cm)} h80`} stroke={KIDS[n]} strokeWidth="3.4" />)}
          {/* 120 빨간 줄 */}
          <rect x="88" y={y(120) - 2} width="92" height="4" fill="#e01a2a" />
        </Box3>
        {/* 아이 이름표(줄 왼쪽): 각자 그 아이의 물건 그림 */}
        {HEIGHTS.map(({ n, cm }, i) => (
          <g key={n}>
            <path d={`M78 ${y(cm)} H96`} stroke={KIDS[n]} strokeWidth="2.4" strokeDasharray="3 2" />
            <rect x="8" y={y(cm) - 14} width="70" height="28" rx="5" fill="#000" opacity=".4" transform="translate(2 3)" />
            <rect x="8" y={y(cm) - 14} width="70" height="28" rx="5" fill={KIDS[n]} /><rect x="8" y={y(cm) - 14} width="70" height="28" rx="5" fill="url(#zk-lv)" />
            <T x={54} y={y(cm) + 6} s={15} c={n === '서아' ? '#3a2a08' : '#fff'} w={900}>{n}</T>
            <KidMark k={n} x={22} y={y(cm) - (i === 0 ? 2 : 0)} s={0.9} />
          </g>
        ))}
        {/* 120 이상 안내판: 키 큰 놀이기구 셋 */}
        <g transform={`translate(188 ${y(120) - 30})`}>
          <rect x="2" y="4" width="104" height="60" rx="6" fill="#000" opacity=".4" />
          <rect x="0" y="0" width="104" height="60" rx="6" fill="#fff4f0" stroke="#e01a2a" strokeWidth="3" />
          {['coaster', 'viking', 'drop'].map((id, i) => <g key={id} transform={`translate(${19 + i * 33} 22) scale(1.15)`}><RideIcon id={id} c="#e01a2a" w={1.7} /></g>)}
          <T x={52} y={52} s={11} c="#e01a2a" w={900}>120cm ↑</T>
          <path d="M0 30 H-12" stroke="#e01a2a" strokeWidth="2.4" />
        </g>
        <Vig />
      </Z>
    </Col>
  );
}

// ═══ 금전등록기 + 동전 쟁반 ═══
const COINS = [500, 100, 50, 10];
export function P1Register({ api }) {
  useSeen(api, 'p1.seenReg');
  const open = api.flag('p1.register');
  const [tray, setTray] = useState([]);
  const [rat, rattle] = useRattle();
  const sum = tray.reduce((a, b) => a + b, 0);
  const add = (c) => { if (open || tray.length >= 20) return; sfx('coin'); setTray((t) => [...t, c]); };
  const pay = () => { if (open) return; if (api.check('p1.register', String(sum))) { api.set('p1.register'); won(api); } else { rattle(); setTray([]); } };
  return (
    <Col gap={10}>
      <Shake n={rat}>
        <Z vb={VBS} h={HS}>
          <R1 fy={170} />
          {/* 계산대 윗판 */}
          <path d="M-40 196 L-20 172 H320 L340 196z" fill="#a8744e" /><path d="M-40 196 L-20 172 H320 L340 196z" fill="url(#zk-wood)" />
          <rect x="-40" y="196" width="380" height="110" fill="#8a5a3a" /><rect x="-40" y="196" width="380" height="110" fill="url(#zk-wood)" /><rect x="-40" y="196" width="380" height="110" fill="url(#zk-lv)" />
          <rect x="-40" y="204" width="380" height="20" fill="#c2304a" /><T x={150} y={219} s={13} c="#fff" w={900}>TICKET</T>
          <Ground cx={150} cy={180} rx={110} ry={9} />
          {/* 위로 솟은 표시창 */}
          <rect x="128" y="18" width="10" height="26" fill="#4a463e" /><rect x="162" y="18" width="10" height="26" fill="#4a463e" />
          <Box3 x={84} y={6} w={132} h={36} d={10} c="#2a2a26" tex="brush" wear={false}>
            <rect x="92" y="12" width="116" height="24" rx="2" fill="#0a1a10" />
            <T x={150} y={30} s={15} c={open ? '#7dff9a' : '#ffd84d'} f="'Courier New',monospace" w={900}>{sum.toLocaleString()}</T>
          </Box3>
          {/* 몸통: 위 경사판에 자판, 아래 서랍 */}
          <path d="M60 52 L240 52 L252 104 L48 104z" fill="#e2d9c2" stroke="#4a463e" /><path d="M60 52 L240 52 L252 104 L48 104z" fill="url(#zk-top)" />
          <rect x="70" y="58" width="160" height="14" fill="#0f2418" /><T x={150} y={69} s={9.5} c="#7dff9a" f="'Courier New',monospace">마지막 손님 · 어른 1 · 어린이 2</T>
          {Array.from({ length: 16 }, (_, i) => { const r = Math.floor(i / 8), c = i % 8; return <g key={i}><rect x={66 + c * 21 - r * 3} y={78 + r * 12} width="16" height="9" rx="2" fill="#000" opacity=".35" transform="translate(1 2)" /><rect x={66 + c * 21 - r * 3} y={78 + r * 12} width="16" height="9" rx="2" fill={i === 15 ? '#c2304a' : '#efe6d2'} stroke="#8a826e" strokeWidth=".8" /></g>; })}
          <Box3 x={46} y={104} w={208} h={60} d={14} c="#c9c2b0" tex="brush" noTop>
            {open ? (
              <g>
                <Recess x={56} y={118} w={188} h={40} />
                {[0, 1, 2, 3].map((k) => <rect key={k} x={60 + k * 46} y="122" width="42" height="32" fill="#3a352c" stroke="#1a1612" />)}
              </g>
            ) : <g><rect x="56" y="126" width="188" height="28" rx="2" fill="#b8ad96" stroke="#5a544a" /><rect x="136" y="136" width="28" height="7" rx="3" fill="#5a544a" /></g>}
          </Box3>
          {open && <Item id="p1_ticket" x={150} y={140} s={56} api={api} />}
          {/* 쟁반 */}
          <ellipse cx="150" cy="262" rx="96" ry="16" fill="#000" opacity=".45" />
          <ellipse cx="150" cy="256" rx="94" ry="16" fill="#9a9a92" /><ellipse cx="150" cy="253" rx="84" ry="12" fill="#c8c8c0" />
          {tray.map((c, i) => <g key={i}><ellipse cx={86 + (i % 10) * 14} cy={253 - Math.floor(i / 10) * 6} rx={c >= 100 ? 8 : 6.4} ry="3.6" fill={c === 10 ? '#c8803a' : '#d8d8d2'} stroke="#555" strokeWidth=".7" /><ellipse cx={84 + (i % 10) * 14} cy={252 - Math.floor(i / 10) * 6} rx="3" ry="1.2" fill="#fff" opacity=".6" /></g>)}
          <Vig />
        </Z>
      </Shake>
      {!open && (
        <>
          <Box sx={{ display: 'flex', gap: '8px' }}>
            {COINS.map((c) => (
              <Box key={c} component="button" type="button" aria-label={`${c}원 동전`} onClick={() => add(c)}
                sx={{ width: 64, height: 64, borderRadius: '50%', border: '3px solid #555', background: c === 10 ? 'radial-gradient(circle at 35% 30%, #f0b070, #a8601e)' : 'radial-gradient(circle at 35% 30%, #fff, #a8a8a0)', color: '#2a2a2a', fontFamily: font, fontWeight: 900, fontSize: '1rem', cursor: 'pointer', boxShadow: '0 4px 0 rgba(0,0,0,.5)', WebkitTapHighlightColor: 'transparent', '&:active': { transform: 'translateY(2px)' } }}>{c}</Box>
            ))}
          </Box>
          <Box sx={{ display: 'flex', gap: '10px' }}>
            <Btn label="쟁반 비우기" c="#6a5a68" onClick={() => { buzz('tap'); setTray([]); }}>↺</Btn>
            <Btn label="계산" c="#2a9a5a" w={120} onClick={pay}>계산</Btn>
          </Box>
        </>
      )}
    </Col>
  );
}

// ═══ 방송 마이크 + 원고 ═══
export function P1Mic({ api }) {
  const [on, setOn] = useState(false);
  const tm = useRef(null);
  useEffect(() => () => clearTimeout(tm.current), []);
  if (api.has('p1_notice')) return <ItemView id="p1_notice" />;
  const tap = () => { if (on) return; setOn(true); sfx('chime'); api.quake(); tm.current = setTimeout(() => setOn(false), 1600); };
  return (
    <Col>
      <Z vb={VB} h={H}>
        <R1 fy={196} />
        <path d="M-40 236 L-20 210 H320 L340 236z" fill="#a8744e" /><path d="M-40 236 L-20 210 H320 L340 236z" fill="url(#zk-wood)" />
        <rect x="-40" y="236" width="380" height="160" fill="#8a5a3a" /><rect x="-40" y="236" width="380" height="160" fill="url(#zk-wood)" /><rect x="-40" y="236" width="380" height="160" fill="url(#zk-lv)" />
        <Ground cx={102} cy={226} rx={46} ry={8} />
        <Hot label="마이크" onClick={tap}>
          <rect x="40" y="20" width="130" height="210" fill="#000" fillOpacity="0" />
          {/* 받침 */}
          <ellipse cx="102" cy="224" rx="40" ry="10" fill="#1a1a1a" /><ellipse cx="102" cy="220" rx="40" ry="10" fill="#3a3a3a" /><ellipse cx="96" cy="217" rx="20" ry="4" fill="#fff" opacity=".12" />
          <circle cx="76" cy="219" r="4" fill={on ? '#ff3a3a' : '#5a1a1a'} />
          {on && <circle cx="76" cy="219" r="9" fill="#ff3a3a" opacity=".35" />}
          {/* 목 */}
          <path d="M102 216 V120 q0 -26 26 -38" stroke="#2a2a2a" strokeWidth="8" fill="none" strokeLinecap="round" /><path d="M100 216 V120 q0 -24 24 -36" stroke="#6a6a6a" strokeWidth="2" fill="none" />
          {/* 머리(그물) */}
          <g transform="rotate(32 140 62)">
            <rect x="122" y="28" width="38" height="66" rx="19" fill="#3a3a3a" /><rect x="122" y="28" width="38" height="66" rx="19" fill="url(#zk-metal)" />
            {Array.from({ length: 8 }, (_, i) => <path key={i} d={`M124 ${38 + i * 7} h34`} stroke="#151515" strokeWidth="1.4" />)}
            <rect x="126" y="34" width="6" height="40" rx="3" fill="#fff" opacity=".25" />
            <rect x="120" y="84" width="42" height="10" rx="3" fill="#1a1a1a" />
          </g>
          {on && <g stroke="#ffe08a" strokeWidth="3" fill="none" strokeLinecap="round" opacity=".8"><path d="M176 30 q12 14 0 28" /><path d="M188 22 q18 22 0 44" /></g>}
        </Hot>
        {/* 원고(종이) */}
        <Hot label="방송 원고" onClick={() => { buzz('tap'); api.give('p1_notice'); }}>
          <rect x="160" y="230" width="130" height="120" fill="#000" fillOpacity="0" />
          <Sheet x={176} y={246} w={100} h={78} c="#ece6d4" rot={-10}>
            <rect x="184" y="252" width="34" height="8" fill="#c2304a" />
            {[268, 278, 288, 298, 308].map((y) => <rect key={y} x="184" y={y} width={y === 308 ? 50 : 82} height="2.4" fill="#6a6050" />)}
          </Sheet>
        </Hot>
        <Vig />
      </Z>
    </Col>
  );
}

// ═══ 휴지통(방 그림과 같은 파란 각진 통) ═══
export function P1Trash({ api }) {
  const [lid, setLid] = useState(api.has('p1_receipt'));
  return (
    <Col>
      <Z vb={VB} h={H}>
        <R1 fy={250} />
        <Ground cx={154} cy={352} rx={100} ry={14} />
        {/* 통 몸(앞면·옆면) */}
        <Box3 x={74} y={130} w={132} h={220} d={34} c="#4a6a8a" tex="brush" noTop>
          {[96, 124, 152, 180].map((x) => <g key={x}><rect x={x} y="144" width="8" height="194" rx="3" fill="#2a4060" /><rect x={x} y="144" width="2.4" height="194" fill="#fff" opacity=".12" /></g>)}
          <rect x="80" y="230" width="120" height="16" fill="#fff" opacity=".12" />
          <path d="M150 300 q-6 18 4 36" stroke="#2a1a10" strokeWidth="2" opacity=".35" fill="none" />
        </Box3>
        {/* 바닥에 떨어진 동전 */}
        <ellipse cx="62" cy="356" rx="9" ry="3.6" fill="#e8c860" /><ellipse cx="60" cy="355" rx="4" ry="1.4" fill="#fff" opacity=".6" />
        {lid ? (
          <g>
            {/* 열린 입구 */}
            <path d="M74 130 L95 114 H227 L206 130z" fill="#14141a" />
            <path d="M84 128 q10 -16 32 -10 q16 -16 36 -2 q18 -10 34 4 q8 4 10 8z" fill="#cbb994" />
            <Kernel x={112} y={118} s={1.8} r={20} /><Kernel x={168} y={116} s={1.6} r={-30} /><Kernel x={186} y={124} s={1.4} />
            <path d="M126 126 l10 -12 h22 l-4 12z" fill="#c2304a" />
            {/* 젖혀진 뚜껑 */}
            <path d="M206 128 L230 30 L262 22 L238 124z" fill="#3a5a7a" stroke="#1a2a3a" /><path d="M206 128 L230 30 L262 22 L238 124z" fill="url(#zk-metal)" opacity=".5" />
            {!api.has('p1_receipt') && (
              <Hot label="구겨진 영수증" onClick={() => { buzz('tap'); api.give('p1_receipt'); }}>
                <rect x="120" y="70" width="70" height="56" fill="#000" fillOpacity="0" />
                <path d="M132 112 l22 -30 l26 6 l4 26 l-22 8 l-24 -4z" fill="#000" opacity=".35" transform="translate(2 4)" />
                <path d="M132 112 l22 -30 l26 6 l4 26 l-22 8 l-24 -4z" fill="#f1ede2" stroke="#8a8478" />
                <path d="M142 104 l26 -14 M144 110 l30 -10 M150 116 l20 -6" stroke="#8a8478" strokeWidth="1.4" /><path d="M154 82 l6 30" stroke="#c8c0aa" />
              </Hot>
            )}
          </g>
        ) : (
          <Hot label="뚜껑 열기" onClick={() => { setLid(true); buzz('tap'); api.bugs('roach'); }}>
            <path d="M68 132 L92 110 H232 L212 132z" fill="#3a5a7a" stroke="#1a2a3a" strokeWidth="1.4" />
            <path d="M68 132 L92 110 H232 L212 132z" fill="url(#zk-top)" />
            <rect x="68" y="132" width="144" height="10" fill="#2a4a6a" /><rect x="212" y="130" width="20" height="10" fill="#1a3048" transform="skewY(-40)" opacity="0" />
            <rect x="136" y="114" width="40" height="8" rx="4" fill="#1a3048" />
            <path d="M120 124 q6 -6 14 -2 q6 4 -2 8z" fill="#f1ede2" stroke="#8a8270" strokeWidth=".8" />
          </Hot>
        )}
        <Vig />
      </Z>
    </Col>
  );
}

// ═══ 분실물 상자(위가 열린 나무 상자): 바람 빠진 빨간 풍선 · 파란 야구 모자 · 노란 리본 · 접힌 지도 ═══
export function P1Lost({ api }) {
  const [sq, setSq] = useState(null);   // 마지막으로 만진 물건(살짝 들썩)
  const poke = (k, s) => { if (sq === k) return; setSq(k); s(); setTimeout(() => setSq(null), 380); };
  const lift = (k) => (sq === k && !api.reduce ? { animation: 'escTremble .12s linear 3' } : undefined);
  return (
    <Col>
      <Z vb={VB} h={H}>
        <R1 fy={200} />
        <Ground cx={156} cy={350} rx={150} ry={16} />
        {/* 상자 안쪽(뒷벽) */}
        <path d="M24 176 L56 148 H286 L254 176z" fill="#5a3a1a" />
        <rect x="24" y="176" width="230" height="20" fill="#3a2410" />
        {/* 물건들(상자 안에서 위로 삐죽) */}
        <Hot label="풍선" onClick={() => poke('b', () => sfx('pop'))}>
          <rect x="34" y="70" width="70" height="120" fill="#000" fillOpacity="0" />
          <g style={lift('b')}>
            <path d="M74 186 q-10 -40 6 -70" stroke="#888" strokeWidth="1.6" fill="none" />
            <path d="M52 120 q-14 -26 4 -42 q20 -12 32 6 q10 20 -6 34 q-14 10 -30 2z" fill={KIDS.민지} stroke="#7a1a1a" strokeWidth="1.2" />
            <path d="M58 92 q6 -8 14 -4 M62 108 q10 2 16 -6 M56 116 q8 6 20 0" stroke="#7a1a1a" strokeOpacity=".5" strokeWidth="1.4" fill="none" />
            <ellipse cx="62" cy="90" rx="5" ry="8" fill="#fff" opacity=".35" transform="rotate(-30 62 90)" />
            <path d="M76 124 l4 6 h-8z" fill="#8a1a1a" />
          </g>
        </Hot>
        <Hot label="모자" onClick={() => poke('c', () => buzz('tap'))}>
          <rect x="100" y="104" width="100" height="80" fill="#000" fillOpacity="0" />
          <g style={lift('c')}>
            <path d="M108 170 q2 -52 46 -54 q42 2 44 54z" fill={KIDS.준호} stroke="#123a7a" strokeWidth="1.4" />
            <path d="M108 170 q2 -52 46 -54 q42 2 44 54z" fill="url(#zb-cap)" />
            <path d="M154 118 v52 M128 126 q-8 20 -6 44 M180 126 q8 20 6 44" stroke="#123a7a" strokeOpacity=".5" strokeWidth="1.2" fill="none" />
            <circle cx="154" cy="117" r="4" fill="#123a7a" />
            <path d="M188 166 q30 -2 44 10 q-14 8 -46 4z" fill="#1f4e9a" stroke="#123a7a" strokeWidth="1.2" />
            <path d="M130 130 q10 -8 24 -8" stroke="#fff" strokeOpacity=".35" strokeWidth="3" fill="none" />
          </g>
        </Hot>
        <Hot label="리본" onClick={() => poke('r', () => buzz('tap'))}>
          <rect x="210" y="96" width="76" height="80" fill="#000" fillOpacity="0" />
          <g style={lift('r')}>
            <path d="M248 134 l-30 -22 q-6 22 0 44z M248 134 l30 -22 q6 22 0 44z" fill={KIDS.서아} stroke="#8a6a10" strokeWidth="1.4" />
            <path d="M226 122 q6 10 0 22 M270 122 q-6 10 0 22" stroke="#8a6a10" strokeOpacity=".5" fill="none" />
            <path d="M246 140 l-10 34 l6 -2 M250 140 l10 34 l-6 -2" stroke="#8a6a10" strokeWidth="1" fill={KIDS.서아} />
            <ellipse cx="248" cy="134" rx="8" ry="9" fill="#d8a810" stroke="#8a6a10" />
          </g>
        </Hot>
        {!api.has('p1_map') && (
          <Hot label="접힌 지도" onClick={() => { buzz('tap'); api.give('p1_map'); }}>
            <rect x="160" y="150" width="90" height="60" fill="#000" fillOpacity="0" />
            <path d="M170 186 l34 -12 l34 12 v26 l-34 -10 l-34 10z" fill="#000" opacity=".35" transform="translate(3 4)" />
            <path d="M170 186 l34 -12 l34 12 v26 l-34 -10 l-34 10z" fill="#f4e6b8" stroke="#7a6438" strokeWidth="1.2" />
            <path d="M204 174 v28" stroke="#7a6438" /><path d="M178 202 q12 -14 22 -6 q10 6 30 -10" stroke={KIDS.민지} strokeWidth="2.6" fill="none" strokeDasharray="4 2" />
          </Hot>
        )}
        <defs><linearGradient id="zb-cap" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff" stopOpacity=".2" /><stop offset=".5" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".35" /></linearGradient></defs>
        {/* 상자 앞면·옆면(물건 아랫도리를 가림) */}
        <Box3 x={24} y={196} w={230} h={148} d={40} c="#a87a4a" tex="wood" noTop>
          {[236, 290].map((y) => <rect key={y} x="24" y={y} width="230" height="4" fill="#5a3a1a" opacity=".6" />)}
          {[[36, 208], [242, 208], [36, 330], [242, 330]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="2.6" fill="#3a2410" />)}
        </Box3>
        <Vig />
      </Z>
    </Col>
  );
}

// ═══ 팝콘 수레: 빨강·흰 줄무늬 받침 + 유리 상자 + 크림 지붕(POP) ═══
// 누르면 팝콘이 유리 안에서 한 번 튀고 쌓인다. 튀는 동안 다시 눌러도 무시(움직임이 겹치지 않음). 네 번째에 팝콘 속에서 토끼 귀.
const GL = { x: 86, y: 112, w: 128, h: 120 };   // 유리 안쪽
const PILE = (() => {   // 쌓이는 자리(아래부터): 유리 안쪽 폭에 맞춘 줄
  const a = [];
  for (let r = 0; r < 7; r++) for (let c = 0; c < 9 - (r % 2); c++) a.push([GL.x + 10 + c * 14 + (r % 2) * 7 + ((c * 7 + r * 3) % 5) - 2, GL.y + GL.h - 8 - r * 9 + ((c * 3 + r) % 3), (c * 47 + r * 31) % 360]);
  return a;
})();
const JUMP = [[70, -12, 0], [95, 10, 0.12], [60, -6, 0.05], [100, 14, 0.18], [76, -14, 0.08], [88, 4, 0.22], [64, 12, 0.02], [92, -8, 0.15], [80, 6, 0.1]].map(([h, dx, d], i) => ({ x: GL.x + 14 + i * 12.5, dy: -h, dx, d, r: (i * 83) % 360 }));
export function P1Popcorn({ api }) {
  const [n, setN] = useState(0);
  const [burst, setBurst] = useState(0);
  const busy = useRef(false), tm = useRef(null);
  useEffect(() => () => clearTimeout(tm.current), []);
  const pop = () => {
    if (busy.current) return;
    busy.current = true; sfx('pop'); setBurst((b) => b + 1);
    tm.current = setTimeout(() => {
      busy.current = false; setBurst(0);
      setN((v) => { const nv = v + 1; if (nv === 4) { api.scare(); sfx('laugh'); } return nv; });
    }, api.reduce ? 200 : 1150);
  };
  const pile = Math.min(PILE.length, 18 + n * 8);
  return (
    <Col>
      <style>{'@keyframes zbPop{0%{transform:translate(0,0) rotate(0deg)}45%{transform:translate(var(--dx),var(--dy)) rotate(200deg)}100%{transform:translate(calc(var(--dx)*1.6),0) rotate(360deg)}}'}</style>
      <Z vb={VB} h={H}>
        <RandyDefs />
        <R1 fy={300} />
        <Ground cx={154} cy={364} rx={110} ry={12} />
        <Hot label="팝콘 기계" onClick={pop}>
          <rect x="50" y="20" width="200" height="350" fill="#000" fillOpacity="0" />
          {/* 지붕 */}
          <path d="M66 100 L150 34 L234 100z" fill="#f2d7a8" stroke="#8a3a2a" strokeWidth="2" />
          <path d="M150 34 L234 100 L246 94 L160 28z" fill={shade('#f2d7a8', 0.6)} stroke="#8a3a2a" strokeWidth="1.4" />
          <path d="M66 100 L150 34 L234 100z" fill="url(#zk-lv)" />
          <T x={150} y={86} s={22} c="#c2304a" w={900}>POP</T>
          <circle cx="150" cy="30" r="6" fill="#ffd84d" stroke="#8a6a10" />
          {/* 유리 상자(옆면 + 앞 유리) */}
          <path d={`M${GL.x + GL.w + 6} 104 L${GL.x + GL.w + 22} 96 V${GL.y + GL.h + 2} L${GL.x + GL.w + 6} ${GL.y + GL.h + 10}z`} fill="#5a7880" opacity=".8" />
          <rect x={GL.x - 6} y="104" width={GL.w + 12} height={GL.h + 16} rx="3" fill="#9ab8c0" stroke="#3a4a4a" strokeWidth="2" />
          <rect x={GL.x} y={GL.y} width={GL.w} height={GL.h} fill="#2a1e14" />
          <clipPath id="zb-glass"><rect x={GL.x} y={GL.y} width={GL.w} height={GL.h} /></clipPath>
          <g clipPath="url(#zb-glass)">
            {/* 주전자(위) */}
            <path d={`M${GL.x + 40} ${GL.y} h48 v12 q-24 10 -48 0z`} fill="#8a8e96" /><path d={`M${GL.x + 40} ${GL.y} h48 v12 q-24 10 -48 0z`} fill="url(#zk-metal)" />
            {/* 토끼 귀(쌓인 팝콘 속에서) */}
            {n >= 4 && <g><path d={`M${GL.x + 54} ${GL.y + GL.h - 34} q-6 -40 4 -50 q8 12 4 50z M${GL.x + 72} ${GL.y + GL.h - 34} q6 -40 -4 -50 q-8 12 -4 50z`} fill="#e3a0b6" stroke="#7a3a5a" strokeWidth="1.2" /><path d={`M${GL.x + 57} ${GL.y + GL.h - 40} q-2 -26 2 -36 M${GL.x + 69} ${GL.y + GL.h - 40} q2 -26 -2 -36`} stroke="#f6cbd8" strokeWidth="3" fill="none" /></g>}
            {PILE.slice(0, pile).map(([x, y, r], i) => <Kernel key={i} x={x} y={y} s={1.4} r={r} />)}
            {burst > 0 && !api.reduce && JUMP.map((j, i) => (
              <g key={`${burst}-${i}`} style={{ transformBox: 'fill-box', transformOrigin: 'center', '--dx': `${j.dx}px`, '--dy': `${j.dy}px`, animation: `zbPop 1.05s cubic-bezier(.2,.7,.4,1) ${j.d}s both` }}>
                <Kernel x={j.x} y={GL.y + GL.h - 22} s={1.4} r={j.r} />
              </g>
            ))}
          </g>
          <rect x={GL.x} y={GL.y} width={GL.w} height={GL.h} fill="url(#zk-glass)" />
          <path d={`M${GL.x + 8} ${GL.y + 6} L${GL.x + 40} ${GL.y + GL.h - 6}`} stroke="#fff" strokeOpacity=".1" strokeWidth="10" />
          {/* 받침(빨강·흰 세로 줄무늬) */}
          <Box3 x={74} y={238} w={152} h={110} d={20} c="#c2304a" tex="none" grime>
            {Array.from({ length: 8 }, (_, i) => <rect key={i} x={78 + i * 19} y="238" width="9" height="110" fill="#f4ece0" opacity=".9" />)}
            <rect x="74" y="238" width="152" height="110" fill="url(#zk-lv)" />
            <rect x="74" y="238" width="152" height="10" fill="#8a1a28" />
          </Box3>
          {/* 바퀴 */}
          <circle cx="98" cy="350" r="14" fill="#1a1a1a" /><circle cx="98" cy="350" r="6" fill="#6a6a6a" />
          <circle cx="204" cy="350" r="14" fill="#1a1a1a" /><circle cx="204" cy="350" r="6" fill="#6a6a6a" />
        </Hot>
        <Vig />
      </Z>
    </Col>
  );
}

// ═══ 랜디(창구 옆에 선 탈) ═══
export function P1Randy({ api }) {
  const [n, setN] = useState(0);
  const busy = useRef(false);
  const tap = () => { if (busy.current) return; busy.current = true; setTimeout(() => { busy.current = false; }, 450); setN((v) => v + 1); buzz('tap'); if (n === 1) { api.scare(); sfx('laugh'); } };
  return (
    <Col>
      <Z vb={VB} h={H}>
        <RandyDefs />
        <R1 fy={300} />
        <Ground cx={150} cy={366} rx={86} ry={12} />
        <Hot label="랜디" onClick={tap}>
          <svg x="56" y="0" width="188" height="376" viewBox="0 0 100 200" overflow="visible"><Randy look={n % 2 ? 0.8 : -0.4} wave={n >= 1} red={n >= 2} reduce={api.reduce} /></svg>
        </Hot>
        <Vig />
      </Z>
    </Col>
  );
}

// ═══ 출구 회전문(방 그림과 같은 은색 기둥 + 세 갈래 팔 + 표 넣는 곳) ═══
function Turnstile({ exit, onBar }) {
  return (
    <g>
      <Ground cx={150} cy={290} rx={130} ry={12} />
      {/* 위 팻말: 민지 사진 + 자유이용권 */}
      <path d="M210 26 V92" stroke="#4a5058" strokeWidth="5" />
      <Box3 x={150} y={8} w={128} h={60} d={6} c="#f2d7a8" tex="none" wear={false}>
        <rect x="158" y="14" width="38" height="48" fill="#fff" stroke="#aaa" />
        <circle cx="177" cy="32" r="9" fill="#f0d0b0" /><path d="M166 58 q11 -18 22 0z" fill={KIDS.민지} /><path d="M168 28 q9 -12 18 0" fill="#3a2418" />
        <g transform="translate(190 30) scale(.55)"><ellipse rx="8" ry="10" fill={KIDS.민지} /><path d="M0 10 v20" stroke="#bbb" /></g>
        <T x={238} y={30} s={14} c="#8a3a2a" w={900}>민지</T>
        <rect x="204" y="40" width="68" height="20" rx="3" fill="#f6d36a" stroke="#8a6a1a" /><T x={238} y={55} s={11} c="#8a3a1a" w={900}>자유이용권</T>
      </Box3>
      {/* 몸통 */}
      <Box3 x={176} y={100} w={70} h={186} d={26} c="#8a96a0" tex="brush">
        <rect x="186" y="118" width="50" height="22" rx="3" fill="#1a1e22" /><rect x="192" y="126" width="38" height="6" fill="#050505" />
        <T x={211} y={114} s={10} c="#ffd84d" w={900}>TICKET ▼</T>
        <circle cx="211" cy="166" r="9" fill={exit ? '#3ac860' : '#c2304a'} /><circle cx="211" cy="166" r="15" fill={exit ? '#3ac860' : '#c2304a'} opacity=".25" />
        <rect x="184" y="262" width="54" height="14" fill="#4a5058" />
      </Box3>
      {/* 세 갈래 팔 */}
      {exit ? (
        <g><path d="M176 190 L120 220 M176 190 L150 250 M176 190 L176 140" stroke="#c9ced2" strokeWidth="11" strokeLinecap="round" /><circle cx="176" cy="190" r="12" fill="#6a7078" /></g>
      ) : (
        <Hot label="회전문 막대" onClick={onBar}>
          <rect x="20" y="150" width="166" height="90" fill="#000" fillOpacity="0" />
          <path d="M176 190 L40 190" stroke="#000" strokeOpacity=".4" strokeWidth="12" strokeLinecap="round" transform="translate(3 6)" />
          <path d="M176 190 L40 190 M176 190 L128 150 M176 190 L130 236" stroke="#c9ced2" strokeWidth="11" strokeLinecap="round" />
          <path d="M176 186 L44 186" stroke="#fff" strokeOpacity=".5" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="176" cy="190" r="12" fill="#6a7078" /><circle cx="173" cy="187" r="4" fill="#fff" opacity=".3" />
        </Hot>
      )}
    </g>
  );
}
export function P1Door({ api }) {
  const exit = api.flag('p1.exit');
  const hasT = api.has('p1_ticket');
  const [holes, setHoles] = useState([]);
  const [rat, rattle] = useRattle();
  const punch = (i) => { sfx('punch'); setHoles((h) => (h.includes(i) ? h.filter((x) => x !== i) : [...h, i])); };
  const feed = () => {
    const a = [...holes].sort((x, y) => x - y);
    if (api.check('p1.gate', a)) { api.take('p1_ticket'); api.set('p1.exit'); won(api); } else rattle();
  };
  if (exit || !hasT) {
    return (
      <Col>
        <Shake n={rat}>
          <Z vb={VB} h={H}><R1 fy={240} /><g transform="translate(0 50)"><Turnstile exit={exit} onBar={rattle} /></g><Vig /></Z>
        </Shake>
      </Col>
    );
  }
  return (
    <Col gap={10}>
      <Z vb="0 0 300 200" h="24vh"><R1 fy={150} /><g transform="translate(40 -40) scale(.8)"><Turnstile exit={false} onBar={rattle} /></g><Vig /></Z>
      <Shake n={rat}>
        <Box sx={{ width: 340, maxWidth: '100%', p: '10px 10px 12px', boxSizing: 'border-box', borderRadius: '10px', background: 'linear-gradient(180deg,#f6d36a,#e8b84a)', border: '3px solid #8a6a1a', boxShadow: '0 10px 24px rgba(0,0,0,.6)' }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', px: '4px', mb: '6px', color: '#8a3a1a', fontFamily: font }}>
            <Box sx={{ fontWeight: 900, fontSize: '1.05rem' }}>부리부리랜드 자유이용권</Box>
            <Box sx={{ fontSize: '0.75rem', fontWeight: 700 }}>1999.5.5</Box>
          </Box>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px' }}>
            {RIDES.map((r, i) => { const on = holes.includes(i); return (
              <Box key={r.id} component="button" type="button" aria-label={`${r.name}${on ? ', 구멍' : ''}`} aria-pressed={on} onClick={() => punch(i)}
                sx={{ position: 'relative', height: 68, p: '4px 2px', border: '1.5px dashed #a8822a', borderRadius: '6px', bgcolor: '#fff6d8', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '2px', WebkitTapHighlightColor: 'transparent' }}>
                <svg viewBox="-13 -13 26 26" width="30" height="30"><RideIcon id={r.id} c="#5a3a14" w={1.6} /></svg>
                <Box sx={{ fontFamily: font, fontSize: '0.66rem', fontWeight: 800, color: '#5a3a14', whiteSpace: 'nowrap' }}>{r.name}</Box>
                {on && <Box aria-hidden="true" sx={{ position: 'absolute', left: '50%', top: '50%', width: 22, height: 22, ml: '-11px', mt: '-11px', borderRadius: '50%', bgcolor: '#1a0f14', boxShadow: 'inset 0 2px 3px rgba(0,0,0,.8), 0 0 0 2px rgba(255,255,255,.4)' }} />}
              </Box>
            ); })}
          </Box>
        </Box>
      </Shake>
      <Btn label="표 넣기" c="#2a9a5a" w={140} onClick={feed}>표 넣기 ▶</Btn>
    </Col>
  );
}
