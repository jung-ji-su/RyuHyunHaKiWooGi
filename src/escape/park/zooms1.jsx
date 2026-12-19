// 부리부리랜드 확대 화면 1·2방(2026-12-19). 정답 판정은 api.check만, 화면 설명 글 없음(간판·쪽지 글씨만).
// 1방 장치: 동전 계산대(받을 돈을 동전으로 맞추기) · 펀치 자유이용권(탄 놀이기구에 구멍)
// 2방 장치: 김 서린 거울 닦기 + 손거울로 거꾸로 글씨 읽기 · 인형뽑기 · 손전등 건전지 · 빛 반사 미로
import { useEffect, useRef, useState } from 'react';
import { Box } from '@mui/material';
import { font, kidFont } from '../style';
import { Box3, Ground } from '../horror/zoomKit';
import { RIDES, KIDS, HEIGHTS, BEAM } from './data';
import { RideIcon, Randy, RandyDefs } from './art';
import { ItemView } from './views';
import { Z, Hot, Col, Shake, T, Btn, Item } from './zbits';
import { useRattle, useSeen } from './zhooks';
import { buzz, sfx } from '../fx';

const won = (api) => { buzz('good'); api.quake(); };
// 쪽지: 아직 안 주웠으면 그림(누르면 줍기), 주웠으면 바로 크게
function DocPick({ api, id, children, vb, h }) {
  if (api.has(id)) return <ItemView id={id} />;
  return <Col><Z vb={vb} h={h}>{children}</Z></Col>;
}
const Wallp = ({ c = '#3a1f3a', stripe = '#4a2a4a', y1 = 200 }) => (
  <g pointerEvents="none">
    <rect x="-30" y="-20" width="360" height={y1 + 20} fill={c} />
    {Array.from({ length: 13 }, (_, i) => <rect key={i} x={-30 + i * 28} y="-20" width="12" height={y1 + 20} fill={stripe} opacity=".5" />)}
    <rect x="-30" y="-20" width="360" height={y1 + 20} fill="url(#zk-grime)" />
  </g>
);
const Counter = ({ y = 190, c = '#6a3a2a' }) => (
  <g pointerEvents="none"><rect x="-30" y={y} width="360" height={90} fill={c} /><rect x="-30" y={y} width="360" height={90} fill="url(#zk-wood)" /><rect x="-30" y={y} width="360" height="6" fill="#000" opacity=".35" /><rect x="-30" y={y - 4} width="360" height="5" fill="#a86a4a" /></g>
);

// ═══════════════ 1방: 매표소 ═══════════════
export function P1Board({ api }) {
  useSeen(api, 'p1.seenBoard');
  return (
    <Col>
      <Z vb="0 0 300 250">
        <Wallp />
        <rect x="40" y="14" width="220" height="210" rx="6" fill="#000" opacity=".5" transform="translate(5 7)" />
        <rect x="40" y="14" width="220" height="210" rx="6" fill="#7a4a2a" /><rect x="40" y="14" width="220" height="210" rx="6" fill="url(#zk-wood)" />
        <rect x="52" y="26" width="196" height="186" rx="3" fill="#1f3a2a" /><rect x="52" y="26" width="196" height="186" fill="url(#zk-grime)" opacity=".6" />
        <T x={150} y={56} s={22} c="#fff6d0" f={kidFont}>요금표</T>
        <path d="M80 66 h140" stroke="#fff6d0" strokeWidth="1.4" opacity=".6" strokeDasharray="4 3" />
        {[['어른', '1,200원', 96], ['어린이', '800원', 130], ['랜디 풍선', '500원', 164]].map(([a, b, y]) => (
          <g key={a}><T x={74} y={y} s={17} c="#f2efe2" a="start" f={kidFont}>{a}</T><T x={228} y={y} s={19} c="#ffd84d" a="end" f={kidFont}>{b}</T></g>
        ))}
        <T x={150} y={196} s={11} c="#cfe8d8" f={kidFont} o={0.85}>자유이용권 1장 = 모든 놀이기구</T>
        <ellipse cx="226" cy="190" rx="14" ry="5" fill="#fff" opacity=".1" />
      </Z>
    </Col>
  );
}

export function P1Hours({ api }) {
  useSeen(api, 'p1.seenHours');
  return (
    <Col>
      <Z vb="0 0 300 250">
        <Wallp c="#2a1a30" />
        <rect x="46" y="10" width="208" height="222" rx="8" fill="#000" opacity=".5" transform="translate(5 7)" />
        <rect x="46" y="10" width="208" height="222" rx="8" fill="#1d2a5a" stroke="#ffd84d" strokeWidth="4" />
        {Array.from({ length: 10 }, (_, i) => <circle key={i} cx={58 + i * 20.4} cy="22" r="3" fill={i % 2 ? '#ff6a8a' : '#ffd84d'} />)}
        <T x={150} y={54} s={18} c="#ffd84d" w={900}>운영 안내</T>
        <T x={150} y={90} s={13} c="#cfd8ff">운영 시간</T>
        <T x={150} y={116} s={22} c="#fff" w={900} f="'Courier New',monospace">10:00 ~ 21:30</T>
        <rect x="64" y="134" width="172" height="52" rx="8" fill="#e0457a" />
        <T x={150} y={156} s={13} c="#fff" w={800}>폐장 1시간 전부터</T>
        <T x={150} y={176} s={15} c="#fff6a8" w={900}>모든 표 반값!</T>
        <T x={150} y={212} s={10.5} c="#9aa6d8">※ 21:30 이후에는 입장할 수 없어요</T>
      </Z>
    </Col>
  );
}

// 키 재기판: 아이들 키 표시 + 120cm 빨간 줄(그 위로만 탈 수 있는 기구 그림)
export function P1Height({ api }) {
  useSeen(api, 'p1.seenHeight');
  const y = (cm) => 236 - (cm - 90) * 4.3;
  const mark = { 서아: 'ribbon', 민지: 'balloon', 준호: 'cap' };
  return (
    <Col>
      <Z vb="0 0 300 250">
        <Wallp c="#2a2236" />
        <rect x="104" y="4" width="70" height="240" rx="6" fill="#000" opacity=".45" transform="translate(5 6)" />
        <rect x="104" y="4" width="70" height="240" rx="6" fill="#ffe08a" />
        <path d="M104 4 h70 v240 h-70z" fill="url(#zk-grime)" />
        {Array.from({ length: 51 }, (_, i) => { const cm = 90 + i; return <g key={i}><rect x="104" y={y(cm)} width={cm % 10 === 0 ? 20 : cm % 5 === 0 ? 12 : 6} height="1.1" fill="#5a3a10" />{cm % 10 === 0 && <T x={132} y={y(cm) + 4} s={10} c="#5a3a10" a="start">{cm}</T>}</g>; })}
        {/* 120 줄 */}
        <rect x="96" y={y(120) - 1.5} width="86" height="3" fill="#e01a2a" />
        <g transform={`translate(190 ${y(120) - 22})`}>
          <rect x="0" y="0" width="104" height="44" rx="6" fill="#fff" stroke="#e01a2a" strokeWidth="2.4" />
          {['coaster', 'viking', 'drop'].map((id, i) => <g key={id} transform={`translate(${18 + i * 34} 18) scale(1.05)`}><RideIcon id={id} c="#e01a2a" w={1.7} /></g>)}
          <T x={52} y={40} s={8.6} c="#e01a2a" w={900}>120cm 이상만!</T>
        </g>
        {HEIGHTS.map(({ n, cm }, i) => (
          <g key={n} transform={`translate(${30 + (i % 2) * 6} ${y(cm)})`}>
            <path d={`M38 0 H${74 - (i % 2) * 6}`} stroke={KIDS[n]} strokeWidth="3" strokeDasharray="4 2" />
            <rect x="-24" y="-11" width="62" height="22" rx="4" fill={KIDS[n]} />
            <T x={7} y={5} s={12} c="#fff" w={900}>{n}</T>
            {mark[n] === 'balloon' && <g transform="translate(-30 -8)"><ellipse rx="7" ry="9" fill={KIDS.민지} stroke="#7a1a1a" /><path d="M0 9 q-2 8 2 14" stroke="#555" fill="none" /></g>}
            {mark[n] === 'cap' && <path d="M-40 4 q2 -14 14 -14 q12 0 14 14z M-12 2 h8" fill={KIDS.준호} stroke="#123a7a" />}
            {mark[n] === 'ribbon' && <path d="M-34 0 l-8 -7 v14z M-34 0 l8 -7 v14z" fill={KIDS.서아} stroke="#8a6a10" />}
          </g>
        ))}
      </Z>
    </Col>
  );
}

// 금전등록기 + 동전 쟁반: 동전을 눌러 쟁반에 올리고 [계산] — 맞으면 서랍이 열리고 자유이용권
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
        <Z vb="0 0 300 236" h="40vh">
          <Wallp c="#3a2430" y1={150} />
          <Counter y={170} />
          <Ground cx={150} cy={172} rx={120} ry={10} />
          {/* 등록기 몸통 */}
          <Box3 x={58} y={64} w={184} h={104} d={18} c="#d8cdb6" tex="metal">
            <rect x="70" y="72" width="160" height="56" rx="4" fill="#0f2418" stroke="#2a2a22" strokeWidth="3" />
            <T x={150} y={90} s={10} c="#58d06f" f="'Courier New',monospace">마지막 손님</T>
            <T x={150} y={106} s={12} c="#7dff9a" f="'Courier New',monospace" w={900}>어른 1 · 어린이 2</T>
            <T x={150} y={123} s={14} c={open ? '#7dff9a' : '#ffd84d'} f="'Courier New',monospace" w={900}>{sum.toLocaleString()}원</T>
            {Array.from({ length: 10 }, (_, i) => <rect key={i} x={72 + i * 16} y="136" width="12" height="9" rx="2" fill="#efe6d2" stroke="#8a826e" />)}
          </Box3>
          {/* 서랍 */}
          {open ? (
            <g>
              <path d="M56 168 h188 l12 34 h-212z" fill="#8a826e" /><rect x="66" y="172" width="168" height="26" fill="#2a2620" />
              {[0, 1, 2, 3].map((k) => <rect key={k} x={70 + k * 42} y="174" width="38" height="22" fill="#3a352c" />)}
              <Item id="p1_ticket" x={150} y={188} s={50} api={api} />
            </g>
          ) : <g><rect x="56" y="168" width="188" height="12" fill="#b8ad96" /><rect x="138" y="171" width="24" height="5" rx="2" fill="#5a544a" /></g>}
          {/* 쟁반 */}
          <ellipse cx="150" cy="222" rx="70" ry="12" fill="#a8a8a0" /><ellipse cx="150" cy="220" rx="62" ry="9" fill="#c8c8c0" />
          {tray.map((c, i) => <ellipse key={i} cx={104 + (i % 10) * 10} cy={218 - Math.floor(i / 10) * 5} rx={c >= 100 ? 7 : 5.4} ry="3.2" fill={c === 500 || c === 50 ? '#d8d8d2' : c === 10 ? '#c8803a' : '#c8c8be'} stroke="#555" strokeWidth=".6" />)}
        </Z>
      </Shake>
      {!open && (
        <>
          <Box sx={{ display: 'flex', gap: '8px' }}>
            {COINS.map((c) => (
              <Box key={c} component="button" type="button" aria-label={`${c}원 동전`} onClick={() => add(c)}
                sx={{ width: 62, height: 62, borderRadius: '50%', border: '3px solid #555', background: c === 10 ? 'radial-gradient(circle at 35% 30%, #f0b070, #a8601e)' : 'radial-gradient(circle at 35% 30%, #fff, #a8a8a0)', color: '#2a2a2a', fontFamily: font, fontWeight: 900, fontSize: c >= 100 ? '1rem' : '0.95rem', cursor: 'pointer', boxShadow: '0 4px 0 rgba(0,0,0,.5)', '&:active': { transform: 'translateY(2px)' } }}>{c}</Box>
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

export function P1Mic({ api }) {
  return (
    <DocPick api={api} id="p1_notice">
      <Counter y={180} />
      <Ground cx={110} cy={184} rx={40} ry={7} />
      <Hot label="마이크" onClick={() => { sfx('chime'); api.quake(); }}>
        <path d="M110 182 v-70" stroke="#3a3a3a" strokeWidth="5" /><ellipse cx="110" cy="182" rx="26" ry="6" fill="#2a2a2a" />
        <path d="M110 112 q0 -20 20 -28" stroke="#3a3a3a" strokeWidth="4" fill="none" />
        <rect x="122" y="54" width="28" height="40" rx="14" fill="#555" transform="rotate(30 136 74)" /><rect x="122" y="54" width="28" height="40" rx="14" fill="url(#zk-metal)" transform="rotate(30 136 74)" />
        {Array.from({ length: 5 }, (_, i) => <rect key={i} x="126" y={60 + i * 6} width="20" height="1.6" fill="#222" transform="rotate(30 136 74)" />)}
        <circle cx="96" cy="160" r="5" fill="#d8343a" /><T x={96} y={150} s={8} c="#d8343a">ON AIR</T>
      </Hot>
      <Hot label="방송 원고" onClick={() => { buzz('tap'); api.give('p1_notice'); }}>
        <rect x="168" y="150" width="96" height="62" fill="#000" opacity=".35" transform="rotate(-8 216 180) translate(3 4)" />
        <rect x="168" y="150" width="96" height="62" fill="#ece6d4" transform="rotate(-8 216 180)" />
        <g transform="rotate(-8 216 180)">{[164, 174, 184, 194, 202].map((y) => <rect key={y} x="176" y={y} width="78" height="2" fill="#6a6050" />)}<circle cx="180" cy="158" r="3" fill="#d8343a" /></g>
      </Hot>
    </DocPick>
  );
}

export function P1Trash({ api }) {
  const [lid, setLid] = useState(api.has('p1_receipt'));
  return (
    <Col>
      <Z vb="0 0 300 250">
        <Wallp c="#2a1c26" y1={180} />
        <rect x="-30" y="180" width="360" height="90" fill="#2a2226" />
        <Ground cx={150} cy={232} rx={70} ry={10} />
        <path d="M96 100 h108 l-10 134 h-88z" fill="#3a5a8a" /><path d="M96 100 h108 l-10 134 h-88z" fill="url(#zk-metal)" opacity=".5" />
        {[118, 140, 162, 184].map((x) => <path key={x} d={`M${x} 110 l-2 116`} stroke="#000" strokeOpacity=".25" strokeWidth="3" />)}
        <T x={150} y={176} s={13} c="#dfe8ff" w={900}>휴지통</T>
        {lid ? (
          <g>
            <ellipse cx="150" cy="100" rx="54" ry="9" fill="#14141a" />
            <path d="M112 98 q10 -18 30 -10 q14 -16 30 0 q16 -4 20 10z" fill="#c8b890" />
            <circle cx="130" cy="92" r="9" fill="#f4e0a0" /><circle cx="168" cy="90" r="7" fill="#e8d8b0" />
            <path d="M200 70 l40 -30 l12 8 l-36 34z" fill="#3a5a8a" />
            {!api.has('p1_receipt') && <Hot label="구겨진 영수증" onClick={() => { buzz('tap'); api.give('p1_receipt'); }}><path d="M138 70 l20 -8 l16 6 l-4 18 l-18 4 l-14 -8z" fill="#f1ede2" stroke="#8a8478" /><path d="M146 72 l18 -4 M146 78 l20 -2" stroke="#8a8478" /></Hot>}
          </g>
        ) : (
          <Hot label="뚜껑 열기" onClick={() => { setLid(true); buzz('tap'); api.bugs('roach'); }}>
            <ellipse cx="150" cy="96" rx="58" ry="12" fill="#2a4a7a" /><rect x="138" y="78" width="24" height="10" rx="4" fill="#2a4a7a" />
          </Hot>
        )}
      </Z>
    </Col>
  );
}

// 분실물 상자: 바람 빠진 빨간 풍선, 파란 모자, 노란 리본, 접힌 지도
export function P1Lost({ api }) {
  const [n, setN] = useState(0);
  return (
    <Col>
      <Z vb="0 0 300 250">
        <Wallp c="#2a2232" y1={150} />
        <rect x="-30" y="150" width="360" height="120" fill="#3a2a22" /><rect x="-30" y="150" width="360" height="120" fill="url(#zk-wood)" />
        <Ground cx={150} cy={234} rx={130} ry={12} />
        <Box3 x={36} y={120} w={228} h={110} d={30} c="#b8864a" tex="wood">
          <T x={150} y={204} s={18} c="#5a3a14" f={kidFont}>분실물</T>
        </Box3>
        <rect x="44" y="102" width="212" height="22" fill="#5a3a1a" />
        <Hot label="풍선" onClick={() => { setN(n + 1); sfx('pop'); }}><path d="M70 110 q-6 -30 14 -34 q18 2 10 24 q-6 14 -24 10z" fill={KIDS.민지} opacity=".9" /><path d="M82 112 q6 20 -6 34" stroke="#666" fill="none" /></Hot>
        <Hot label="모자" onClick={() => buzz('tap')}><path d="M112 110 q4 -30 30 -30 q26 0 30 30z" fill={KIDS.준호} /><path d="M166 106 h30 q2 6 -4 8 h-26z" fill="#1f4e9a" /><T x={142} y={102} s={14} c="#fff" w={900}>J</T></Hot>
        <Hot label="리본" onClick={() => buzz('tap')}><path d="M226 98 l-18 -14 v28z M226 98 l18 -14 v28z" fill={KIDS.서아} stroke="#8a6a10" /><circle cx="226" cy="98" r="5" fill="#d8a810" /></Hot>
        {!api.has('p1_map') && <Hot label="접힌 지도" onClick={() => { buzz('tap'); api.give('p1_map'); }}><path d="M172 120 l26 -8 l26 8 v20 l-26 -6 l-26 6z" fill="#f4e6b8" stroke="#7a6438" /><path d="M198 112 v22" stroke="#7a6438" /><path d="M178 132 q10 -10 18 -4" stroke={KIDS.민지} strokeWidth="2" fill="none" /></Hot>}
      </Z>
    </Col>
  );
}

export function P1Popcorn({ api }) {
  const [n, setN] = useState(0);
  const pop = () => { sfx('pop'); setN((v) => v + 1); if (n === 3) { api.scare(); sfx('laugh'); } };
  return (
    <Col>
      <Z vb="0 0 300 250">
        <Wallp c="#2a1a26" y1={180} /><Counter y={200} c="#5a2a2a" />
        <Ground cx={150} cy={204} rx={80} ry={9} />
        <Hot label="팝콘 기계" onClick={pop}>
          <rect x="84" y="40" width="132" height="160" rx="6" fill="#c22a2a" />
          <rect x="94" y="64" width="112" height="100" fill="#2a1414" /><rect x="94" y="64" width="112" height="100" fill="url(#zk-glass)" />
          <path d="M84 40 l66 -30 l66 30z" fill="#ffd84d" stroke="#8a6a10" /><T x={150} y={34} s={12} c="#c22a2a" w={900}>POP</T>
          {Array.from({ length: 14 + n * 4 }, (_, i) => <circle key={i} cx={100 + ((i * 37) % 100)} cy={160 - ((i * 13) % (20 + n * 8))} r="5" fill={i % 4 ? '#fff4c8' : '#f4dc90'} />)}
          {n >= 4 && <g transform="translate(150 132) scale(.7)"><path d="M-8 0 q-4 -24 2 -30 q4 10 2 30 M8 0 q4 -24 -2 -30 q-4 10 -2 30" fill="#f08ab8" stroke="#8a3a5a" /></g>}
          <rect x="94" y="172" width="112" height="22" fill="#fff" /><path d="M94 172 h112" stroke="#c22a2a" strokeWidth="6" strokeDasharray="14 14" />
        </Hot>
      </Z>
    </Col>
  );
}

export function P1Randy({ api }) {
  const [n, setN] = useState(0);
  const tap = () => { setN((v) => v + 1); buzz('tap'); if (n === 1) { api.scare(); sfx('laugh'); } };
  return (
    <Col>
      <Z vb="0 0 300 300" h="56vh">
        <RandyDefs />
        <Wallp c="#2a1a2a" y1={250} />
        <Ground cx={150} cy={290} rx={70} ry={10} />
        <Hot label="랜디" onClick={tap}><g transform="translate(90 0) scale(1.2 1.45)"><Randy look={n % 2 ? 6 : 0} wave={n >= 1} red={n >= 2} /></g></Hot>
        <g transform="translate(150 196) rotate(-6)"><rect x="-34" y="-12" width="68" height="24" rx="4" fill="#fff4f8" stroke="#c25a84" /><T x={0} y={5} s={11} c="#c25a84" f={kidFont}>안녕! 나는 랜디</T></g>
      </Z>
    </Col>
  );
}

// 출구 회전문: 자유이용권을 넣으면 개찰기 위에 표가 펼쳐지고, 탄 기구 칸에 구멍을 뚫어 넣는다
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
  const gate = (
    <Z vb="0 0 300 200" h="30vh">
      <Wallp c="#2a1a30" y1={140} />
      <rect x="-30" y="140" width="360" height="80" fill="#2a2228" />
      <Ground cx={150} cy={184} rx={110} ry={10} />
      <rect x="40" y="70" width="50" height="114" rx="6" fill="#8a8e96" /><rect x="40" y="70" width="50" height="114" rx="6" fill="url(#zk-metal)" />
      <rect x="210" y="70" width="50" height="114" rx="6" fill="#8a8e96" /><rect x="210" y="70" width="50" height="114" rx="6" fill="url(#zk-metal)" />
      <rect x="50" y="86" width="30" height="6" rx="3" fill="#111" />
      <circle cx="235" cy="88" r="7" fill={exit ? '#3ad86a' : '#d8343a'} /><circle cx="235" cy="88" r="10" fill={exit ? '#3ad86a' : '#d8343a'} opacity=".3" />
      {exit ? <path d="M90 150 l22 40 M90 150 l-6 44" stroke="#c8ccd2" strokeWidth="7" strokeLinecap="round" />
        : <Hot label="회전문 막대" onClick={rattle}><path d="M90 120 h118 M90 136 h118" stroke="#c8ccd2" strokeWidth="7" strokeLinecap="round" /></Hot>}
      <T x={65} y={66} s={10} c="#ffd84d" w={900}>TICKET ▼</T>
    </Z>
  );
  if (exit || !hasT) return <Col><Shake n={rat}>{gate}</Shake></Col>;
  return (
    <Col gap={10}>
      <Shake n={rat}>
        <Box sx={{ width: 330, maxWidth: '100%', p: '10px 10px 12px', boxSizing: 'border-box', borderRadius: '10px', background: 'linear-gradient(180deg,#f6d36a,#e8b84a)', border: '3px solid #8a6a1a', boxShadow: '0 10px 24px rgba(0,0,0,.6)' }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', px: '4px', mb: '6px', color: '#8a3a1a', fontFamily: font }}>
            <Box sx={{ fontWeight: 900, fontSize: '1.05rem' }}>부리부리랜드 자유이용권</Box>
            <Box sx={{ fontSize: '0.75rem', fontWeight: 700 }}>1999.5.5</Box>
          </Box>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px' }}>
            {RIDES.map((r, i) => { const on = holes.includes(i); return (
              <Box key={r.id} component="button" type="button" aria-label={`${r.name}${on ? ', 구멍' : ''}`} aria-pressed={on} onClick={() => punch(i)}
                sx={{ position: 'relative', height: 66, p: '4px 2px', border: '1.5px dashed #a8822a', borderRadius: '6px', bgcolor: '#fff6d8', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '2px', WebkitTapHighlightColor: 'transparent' }}>
                <svg viewBox="-13 -13 26 26" width="30" height="30"><RideIcon id={r.id} c="#5a3a14" w={1.6} /></svg>
                <Box sx={{ fontFamily: font, fontSize: '0.66rem', fontWeight: 800, color: '#5a3a14', whiteSpace: 'nowrap' }}>{r.name}</Box>
                {on && <Box aria-hidden="true" sx={{ position: 'absolute', left: '50%', top: '50%', width: 22, height: 22, ml: '-11px', mt: '-11px', borderRadius: '50%', bgcolor: '#1a0f14', boxShadow: 'inset 0 2px 3px rgba(0,0,0,.8), 0 0 0 2px rgba(255,255,255,.4)' }} />}
              </Box>
            ); })}
          </Box>
        </Box>
      </Shake>
      <Box sx={{ display: 'flex', gap: '10px' }}>
        <Btn label="표 넣기" c="#2a9a5a" w={140} onClick={feed}>표 넣기 ▶</Btn>
      </Box>
    </Col>
  );
}

// ═══════════════ 2방: 거울의 집 ═══════════════
const Glass = ({ x, y, w, h, wave, children }) => (
  <g>
    <rect x={x - 8} y={y - 8} width={w + 16} height={h + 16} rx="12" fill="#c8a040" /><rect x={x - 8} y={y - 8} width={w + 16} height={h + 16} rx="12" fill="url(#zk-metal)" opacity=".5" />
    <rect x={x} y={y} width={w} height={h} rx="6" fill="#9ab0c4" />
    {wave && Array.from({ length: 8 }, (_, i) => <path key={i} d={`M${x} ${y + 10 + i * (h / 8)} q${w / 4} -8 ${w / 2} 0 q${w / 4} 8 ${w / 2} 0`} stroke="#e8f2ff" strokeOpacity=".45" strokeWidth="2" fill="none" />)}
    {children}
    <rect x={x} y={y} width={w} height={h} rx="6" fill="url(#zk-glass)" />
  </g>
);

export function P2Booth({ api }) {
  const [flash, setFlash] = useState(0);
  const has = api.has('p2_sticker');
  return (
    <Col>
      <Z vb="0 0 300 260">
        <Wallp c="#2a1a30" y1={220} />
        <Ground cx={150} cy={250} rx={110} ry={10} />
        <Box3 x={58} y={20} w={184} h={226} d={24} c="#e86a9a" tex="metal">
          <rect x="70" y="30" width="160" height="34" rx="6" fill="#fff4c8" /><T x={150} y={54} s={18} c="#c2304a" w={900}>스티커 사진</T>
          <rect x="74" y="72" width="104" height="160" fill="#2a1424" />
          {Array.from({ length: 6 }, (_, i) => <path key={i} d={`M${78 + i * 17} 72 q6 80 0 160`} stroke="#c25a84" strokeWidth="9" fill="none" />)}
          <Hot label="셔터 버튼" onClick={() => { setFlash((v) => v + 1); sfx('punch'); if (!has) setTimeout(() => api.give('p2_sticker'), 500); }}>
            <circle cx="206" cy="100" r="16" fill="#3ad86a" stroke="#1a6a3a" strokeWidth="3" /><circle cx="206" cy="100" r="7" fill="#fff" opacity=".6" />
          </Hot>
          <rect x="190" y="180" width="32" height="10" rx="2" fill="#111" />
          {has && <g><rect x="196" y="188" width="20" height="40" fill="#fff" stroke="#888" /></g>}
        </Box3>
      </Z>
      {flash > 0 && <Box key={flash} aria-hidden="true" sx={{ position: 'fixed', inset: 0, bgcolor: '#fff', pointerEvents: 'none', zIndex: 50, animation: 'escWin .5s ease-out both' }} />}
    </Col>
  );
}

// 일그러진 거울: 햄찌가 늘어나 보인다. 아래 틀에 손거울이 끼여 있다
export function P2Funhouse({ api }) {
  const [n, setN] = useState(0);
  return (
    <Col>
      <Z vb="0 0 300 280" h="56vh">
        <RandyDefs />
        <Wallp c="#241a30" y1={260} />
        <Hot label="일그러진 거울" onClick={() => { setN((v) => v + 1); buzz('tap'); if (n === 1) { api.scare(); sfx('laugh'); } }}>
          <Glass x={70} y={14} w={160} h={226} wave>
            <ellipse cx="150" cy="150" rx={26 + (n % 3) * 8} ry={70 - (n % 3) * 18} fill="#e8a860" opacity=".75" />
            <ellipse cx="150" cy={110 + (n % 3) * 6} rx="14" ry="20" fill="#f4d0a0" opacity=".8" />
            {n >= 2 && <g opacity=".55" transform="translate(190 30) scale(.5 .9)"><Randy red /></g>}
          </Glass>
        </Hot>
        <Item id="p2_handmirror" x={208} y={244} s={44} api={api} />
      </Z>
    </Col>
  );
}

// 김 서린 거울: 세 번 문질러 닦으면 거꾸로 쓴 글씨, 손거울을 대면 바로 읽힌다
export function P2Fog({ api }) {
  const read = api.flag('p2.read');
  const [wipe, setWipe] = useState(api.flag('p2.wiped') ? 3 : 0);
  const rub = () => {
    if (read) return;
    if (wipe >= 3) { if (api.useSel('p2_handmirror')) { api.take('p2_handmirror'); api.set('p2.read'); won(api); } else buzz('tap'); return; }
    buzz('tap'); const n = wipe + 1; setWipe(n); if (n >= 3) api.set('p2.wiped');
  };
  const lines = ['준호는 늘', '모자랑 같은 색', '눈을 따라갔어'];
  const msg = (flip) => lines.map((l, i) => <text key={i} x={flip ? -150 : 150} y={96 + i * 40} fontSize="24" fontFamily={kidFont} fill="#b8243a" textAnchor="middle" transform={flip ? 'scale(-1 1)' : undefined} opacity={flip ? Math.min(1, wipe / 3) : 1}>{l}</text>);
  return (
    <Col>
      <Z vb="0 0 300 260">
        <Wallp c="#241a30" y1={240} />
        <Hot label="거울" onClick={rub}>
          <Glass x={40} y={20} w={220} h={200}>
            {read ? msg(false) : msg(true)}
            {!read && <g opacity={1 - wipe / 3.2}><rect x="40" y="20" width="220" height="200" rx="6" fill="#e8eef4" opacity=".9" />{Array.from({ length: 16 }, (_, i) => <circle key={i} cx={56 + (i * 47) % 200} cy={36 + (i * 31) % 170} r={3 + (i % 3)} fill="#fff" opacity=".7" />)}</g>}
            {!read && wipe > 0 && wipe < 3 && <path d={`M60 ${60 + wipe * 40} q90 -30 180 0`} stroke="#fff" strokeWidth="22" opacity=".2" fill="none" />}
          </Glass>
        </Hot>
        {read && <g transform="translate(232 196) rotate(-20)"><ellipse rx="22" ry="25" fill="#e08ab0" stroke="#8a3a5a" strokeWidth="2" /><ellipse rx="17" ry="20" fill="#cfe0f0" /><rect x="-4" y="24" width="8" height="26" rx="3" fill="#e08ab0" /></g>}
      </Z>
    </Col>
  );
}

// 인형뽑기: ◀ ▶로 집게를 옮기고 ⬇로 잡기. 건전지가 섞여 있다
const PRIZE = ['pink', 'blue', 'randy', 'battery', 'yellow'];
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
  const cx = 86 + x * 32, cy = st === 'down' ? 150 : 70;
  const doll = (k, px, py) => k === 'battery' ? (got ? null : <g key={k} transform={`translate(${px - 14} ${py - 12}) scale(.7)`}><rect x="9" y="13" width="22" height="14" rx="2" fill="#2a2a2a" /><rect x="9" y="13" width="9" height="14" rx="2" fill="#e8b33a" /><rect x="31" y="17" width="3" height="6" fill="#bbb" /></g>)
    : k === 'randy' ? <g key={k} transform={`translate(${px - 14} ${py - 24}) scale(.28)`}><Randy body={false} /></g>
      : <g key={k}><circle cx={px} cy={py} r="12" fill={{ pink: '#f08ab8', blue: '#8ad8ff', yellow: '#ffd84d' }[k]} /><circle cx={px - 4} cy={py - 2} r="1.6" fill="#222" /><circle cx={px + 4} cy={py - 2} r="1.6" fill="#222" /><circle cx={px - 8} cy={py - 10} r="4" fill={{ pink: '#f08ab8', blue: '#8ad8ff', yellow: '#ffd84d' }[k]} /><circle cx={px + 8} cy={py - 10} r="4" fill={{ pink: '#f08ab8', blue: '#8ad8ff', yellow: '#ffd84d' }[k]} /></g>;
  return (
    <Col gap={10}>
      <Z vb="0 0 300 250" h="40vh">
        <RandyDefs />
        <Wallp c="#1a2a34" y1={230} />
        <Box3 x={56} y={10} w={188} h={232} d={22} c="#5ab6c8" tex="metal">
          <rect x="62" y="16" width="176" height="24" rx="5" fill="#ffd84d" /><T x={150} y={34} s={15} c="#c2304a" w={900}>인형뽑기</T>
          <rect x="66" y="46" width="168" height="134" fill="#16202a" />
          {PRIZE.map((k, i) => (hold === k ? null : doll(k, 86 + i * 32, 166)))}
          <path d={`M${cx} 46 V${cy}`} stroke="#ccc" strokeWidth="2" style={{ transition: 'all .6s' }} />
          <g style={{ transition: 'transform .6s' }} transform={`translate(${cx} ${cy})`}>
            <path d="M-10 0 q-4 10 2 16 M10 0 q4 10 -2 16 M0 0 v14" stroke="#ddd" strokeWidth="3" fill="none" /><rect x="-8" y="-6" width="16" height="8" rx="2" fill="#999" />
            {hold && doll(hold, 0, 26)}
          </g>
          <rect x="66" y="46" width="168" height="134" fill="url(#zk-glass)" />
          <rect x="70" y="188" width="160" height="44" rx="4" fill="#2a3a44" /><rect x="190" y="196" width="30" height="28" rx="3" fill="#0a0a0a" />
        </Box3>
      </Z>
      <Box sx={{ display: 'flex', gap: '10px' }}>
        <Btn label="왼쪽" c="#3a6aa8" onClick={() => move(-1)}>◀</Btn>
        <Btn label="잡기" c="#c2304a" w={80} onClick={drop}>⬇</Btn>
        <Btn label="오른쪽" c="#3a6aa8" onClick={() => move(1)}>▶</Btn>
      </Box>
    </Col>
  );
}

// 손전등 걸이: 건전지 칸이 비어 있다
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
        <Z vb="0 0 300 240">
          <Wallp c="#241a30" y1={220} />
          <path d="M150 0 v60" stroke="#4a3a5a" strokeWidth="6" /><path d="M136 60 h28 v14" stroke="#8a8a8a" strokeWidth="3" fill="none" />
          {!taken && (
            <Hot label="손전등" onClick={tap}>
              <g transform="translate(150 76) rotate(90)">
                <rect x="0" y="-20" width="110" height="40" rx="10" fill="#3a3e48" /><rect x="0" y="-20" width="110" height="40" rx="10" fill="url(#zk-metal)" opacity=".4" />
                <path d="M110 -26 l34 -10 v72 l-34 -10z" fill="#5a606c" /><ellipse cx="144" cy="0" rx="6" ry="36" fill={loaded ? '#fff6c8' : '#2a2a30'} />
                <rect x="20" y="-24" width="22" height="8" rx="2" fill="#d8343a" />
                {!loaded && <g><rect x="52" y="-14" width="46" height="28" rx="3" fill="#111" /><path d="M98 -14 l18 -22" stroke="#3a3e48" strokeWidth="6" /></g>}
              </g>
              {loaded && <path d="M150 226 l-60 40 h120z" fill="#fff6c8" opacity=".35" />}
            </Hot>
          )}
        </Z>
      </Shake>
    </Col>
  );
}

// 빛 반사 미로: 받침대에 손전등을 놓으면 빛이 나간다. 거울(╱╲)을 눌러 돌린다. 토끼 셋 중 하나의 눈에 닿아야 진짜 문이 열린다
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
  const C = 40, ox = 50, oy = 60;   // 칸 크기 · 격자 왼쪽 위
  const P = ([x, y]) => [ox + x * C + C / 2, oy + y * C + C / 2];
  const stand = () => { if (placed) return; if (api.useSel('p2_light')) { api.take('p2_light'); api.set('p2.placed'); buzz('good'); } else rattle(); };
  const eyePos = (k) => (k[0] === 'N' ? [ox + Number(k.slice(1)) * C + C / 2, oy - 26] : [ox + BEAM.cols * C + 26, oy + Number(k.slice(1)) * C + C / 2]);
  return (
    <Col>
      <Shake n={rat}>
        <Z vb="0 0 300 260" h="56vh">
          <RandyDefs />
          <rect x="-30" y="-20" width="360" height="300" fill="#140e1c" />
          {/* 바닥 격자 */}
          {Array.from({ length: BEAM.cols * BEAM.rows }, (_, i) => { const x = i % BEAM.cols, y = Math.floor(i / BEAM.cols); return <rect key={i} x={ox + x * C} y={oy + y * C} width={C} height={C} fill={(x + y) % 2 ? '#2a2030' : '#e8e0ec'} opacity=".9" />; })}
          {/* 토끼 눈(위 둘, 오른쪽 하나) */}
          {Object.entries(BEAM.eyes).map(([c, k]) => { const [x, y] = eyePos(k); const lit = hit === c; return (
            <g key={c} transform={`translate(${x} ${y})`}>
              <path d="M-9 -8 q-4 -20 2 -24 q5 8 3 22 M9 -8 q4 -20 -2 -24 q-5 8 -3 22" fill="#f4b8cc" stroke="#7a3a5a" />
              <circle r="14" fill="#f4b8cc" stroke="#7a3a5a" />
              <circle cx="-5" cy="-1" r="3.6" fill={EYE_FILL[c]} /><circle cx="5" cy="-1" r="3.6" fill={EYE_FILL[c]} />
              {lit && <circle r="22" fill={EYE_FILL[c]} opacity=".35" />}
              <path d="M-5 7 q5 4 10 0" stroke="#7a3a5a" fill="none" />
            </g>
          ); })}
          {/* 빛 */}
          {placed && <polyline points={pts.map((p) => P(p).join(',')).join(' ')} fill="none" stroke="#fff6a8" strokeWidth="5" strokeLinejoin="round" opacity=".9" />}
          {placed && <polyline points={pts.map((p) => P(p).join(',')).join(' ')} fill="none" stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" />}
          {/* 거울 */}
          {BEAM.mirrors.map(([x, y], i) => { const [cx, cy] = P([x, y]); const s = st[i]; return (
            <Hot key={i} label={`${i + 1}번 거울`} onClick={() => { if (exit) return; buzz('tap', 'tick'); setSt((a) => a.map((v, j) => (j === i ? (v === '/' ? '\\' : '/') : v))); }}>
              <rect x={cx - C / 2} y={cy - C / 2} width={C} height={C} fill="transparent" />
              <circle cx={cx} cy={cy} r="15" fill="#4a3a5a" opacity=".6" />
              <path d={s === '/' ? `M${cx - 13} ${cy + 13} L${cx + 13} ${cy - 13}` : `M${cx - 13} ${cy - 13} L${cx + 13} ${cy + 13}`} stroke="#dfefff" strokeWidth="6" strokeLinecap="round" />
              <path d={s === '/' ? `M${cx - 11} ${cy + 9} L${cx + 9} ${cy - 11}` : `M${cx - 11} ${cy - 9} L${cx + 9} ${cy + 11}`} stroke="#7a8aa0" strokeWidth="1.6" />
            </Hot>
          ); })}
          {/* 받침대(왼쪽, 빛 나가는 자리) */}
          <Hot label="받침대" onClick={stand}>
            {(() => { const [, cy] = P([0, BEAM.src]); return (
              <g>
                <rect x={ox - 44} y={cy - 18} width="36" height="36" rx="5" fill="#5a4a3a" stroke="#2a2018" strokeWidth="2" />
                {placed ? <g><rect x={ox - 40} y={cy - 8} width="22" height="16" rx="3" fill="#3a3e48" /><path d={`M${ox - 18} ${cy - 10} l8 -3 v26 l-8 -3z`} fill="#5a606c" /></g> : <circle cx={ox - 26} cy={cy} r="6" fill="#2a2018" />}
              </g>
            ); })()}
          </Hot>
          {exit && <rect x="-30" y="-20" width="360" height="300" fill="#fff" opacity=".25" />}
        </Z>
      </Shake>
    </Col>
  );
}

