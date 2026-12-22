// 오스테리아 샘킴의 저주 확대 화면(2026-12-21) — 방 그림과 같은 모양·색, 세로 틀(300×380)을 꽉 채운 입체 그림.
// 1방: 의자(낙서)·입간판(메뉴 카드)·식탁 냅킨 넷·예약대 자물쇠·여닫이문 카드 리더·셰프 사진·와인 선반·화분
// 2방: 주문서 꽂이·가지 상자(레시피)·냉장고 재료 다이얼·팬(트러플 갈기)·오븐 온도·시간·주문 완료 종과 문·싱크대·향신료 선반
// 3방: 덮개 씌운 두 접시와 계산서·예약판·와인 수레·초상화 뒤 금고·출구 열쇠 구멍과 손잡이·피아노
// 정답 판정은 api.check만. 누를 물건을 빛내거나 테두리를 두르지 않는다. 움직이는 동안 다시 누른 건 무시(useBusy).
import { useState } from 'react';
import { Box3, Ground } from '../horror/zoomKit';
import { Vig, Cyl } from '../park/zbg';
import { SymbolDials, DigitLock } from '../widgets';
import { kidFont } from '../style';
import { NAPKINS, INGR, FRIDGE0, OVEN_T, OVEN_M, GLASSES, TOOLS, SAFE0, RES_H, RES_M, RES_T } from './data';
import { Chef, Dish, Tool } from './art';
import { Z, Hot, Col, Shake, T, Btn, Item, R1, R2, R3 } from './zbits';
import { useRattle, useSeen, useBusy, won } from '../train/zhooks';
import { buzz, sfx, note } from '../fx';

// 냅킨 소스 자국·메뉴판 그림(가운데 원점, 폭 약 40)
export function Stain({ id, x = 0, y = 0, s = 1, c }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {id === 'melan' && <g><path d="M-16 6 q-6 -10 6 -16 q10 -6 20 -8 q8 -1 6 8 q-2 10 -14 14 q-12 4 -18 2z" fill={c ?? '#5a2a4a'} /><path d="M10 -18 l6 -6 l2 8z" fill={c ?? '#3a7a3a'} /></g>}
      {id === 'bread' && <g><rect x="-18" y="-12" width="36" height="24" rx="5" fill={c ?? '#d8a848'} />{[[-9, -4], [0, 3], [9, -4], [-9, 6], [9, 6]].map(([a, b]) => <circle key={`${a}.${b}`} cx={a} cy={b} r="2.2" fill="#000" opacity=".22" />)}</g>}
      {id === 'tira' && <g><rect x="-15" y="-14" width="30" height="28" rx="2" fill={c ?? '#6a4228'} /><rect x="-15" y="-4" width="30" height="5" fill="#000" opacity=".2" /><rect x="-15" y="7" width="30" height="4" fill="#000" opacity=".2" /></g>}
      {id === 'pasta' && <g fill="none" stroke={c ?? '#d8b868'} strokeWidth="3.4" strokeLinecap="round"><path d="M-14 0 a14 10 0 1 0 28 0 a14 10 0 1 0 -28 0" /><path d="M-8 0 a8 5 0 1 0 16 0 a8 5 0 1 0 -16 0" /><path d="M0 -10 q8 -6 12 -14" /></g>}
    </g>
  );
}
// 재료 그림(냉장고 다이얼·레시피 카드)
export function Ingr({ k, s = 1 }) {
  return (
    <svg viewBox="-20 -20 40 40" width={36 * s} height={36 * s} style={{ display: 'block' }}>
      {k === 'E' && <g><path d="M-14 8 q-6 -12 8 -18 q12 -6 18 -4 q6 4 -2 12 q-8 10 -16 12 q-6 2 -8 -2z" fill="#6a2a5a" stroke="#2a0e22" /><path d="M8 -14 l8 -4 l-1 8z" fill="#3a8a3a" /><ellipse cx="-6" cy="-2" rx="4" ry="1.6" fill="#fff" opacity=".3" /></g>}
      {k === 'T' && <g><circle r="13" fill="#d83a2a" stroke="#6a1410" /><path d="M-6 -12 l6 4 l6 -4 l-3 6 h-6z" fill="#3a8a3a" /><ellipse cx="-5" cy="-3" rx="3" ry="2" fill="#fff" opacity=".35" /></g>}
      {k === 'C' && <g><path d="M-15 10 l2 -16 l26 -6 v22z" fill="#f2d070" stroke="#8a6a10" /><circle cx="-4" cy="2" r="2.4" fill="#c8a040" /><circle cx="6" cy="-1" r="1.8" fill="#c8a040" /></g>}
      {k === 'B' && <g><path d="M0 14 q-14 -8 -4 -24 q14 6 4 24z" fill="#3a9a3a" stroke="#1e5a1e" /><path d="M0 14 q-2 -12 -2 -22" stroke="#1e5a1e" fill="none" /></g>}
      {k === 'M' && <g><path d="M-14 0 q14 -18 28 0z" fill="#a8744a" stroke="#4a2a10" /><rect x="-4" y="0" width="8" height="12" rx="2" fill="#f2e8cc" stroke="#8a7a5a" /></g>}
      {k === 'G' && <g><path d="M0 -14 q-14 10 -10 20 q10 6 20 0 q4 -10 -10 -20z" fill="#f4f0e4" stroke="#8a847a" /><path d="M0 -14 v26 M-6 -6 q2 10 0 18 M6 -6 q-2 10 0 18" stroke="#c8c0b0" fill="none" /></g>}
    </svg>
  );
}

// ═══════════════ 1방: 홀 ═══════════════
// 묶여 있던 의자: 밧줄을 풀면 흘러내리고 방석 위에 쪽지
export function O1Chair({ api }) {
  const [wig, setWig] = useState(0);
  const busy = useBusy();
  const tied = !api.flag('o1.rope') && !api.has('o1_memo');
  const pull = () => { if (!busy(500)) return; buzz('tap'); if (tied) api.set('o1.rope'); else setWig((n) => n + 1); };
  return (
    <Col>
      <Z>
        <R1 fy={250} />
        <Ground cx={150} cy={352} rx={110} ry={14} />
        <Box3 x={64} y={40} w={172} h={150} d={12} c="#5a3420" tex="wood">
          <rect x="80" y="54" width="140" height="122" rx="6" fill="#8a2a32" /><rect x="80" y="54" width="140" height="122" rx="6" fill="url(#zk-cloth)" opacity=".6" />
        </Box3>
        <Box3 x={50} y={214} w={200} h={30} d={60} c="#5a3420" topTex="cloth" tex="wood" />
        {[60, 230].map((x) => <rect key={x} x={x} y="244" width="12" height="100" fill="#3a2014" />)}
        {!tied && <Item id="o1_memo" x={150} y={206} s={52} api={api} />}
        <Hot label="밧줄" onClick={pull}>
          {tied ? (
            <g>
              <rect x="40" y="80" width="220" height="170" fill="#000" fillOpacity="0" />
              {[['M54 100 Q150 128 246 100'], ['M54 128 Q150 156 246 128'], ['M46 216 Q150 246 254 216'], ['M58 90 Q160 150 244 234'], ['M242 90 Q140 150 56 234']].map(([p]) => <g key={p}><path d={p} stroke="#4a3416" strokeWidth="12" fill="none" strokeLinecap="round" /><path d={p} stroke="#c8a870" strokeWidth="9" fill="none" strokeLinecap="round" /><path d={p} stroke="#8a6a3a" strokeWidth="2" strokeDasharray="5 5" fill="none" /></g>)}
              <ellipse cx="150" cy="160" rx="17" ry="13" fill="#c8a870" stroke="#4a3416" strokeWidth="2" /><path d="M140 154 q10 8 20 0 M140 164 q10 8 20 0" stroke="#8a6a3a" strokeWidth="2" fill="none" />
              <path d="M160 170 q14 18 6 38 M142 172 q-12 16 -4 34" stroke="#c8a870" strokeWidth="7" fill="none" strokeLinecap="round" />
            </g>
          ) : <g key={wig} style={{ transformOrigin: '236px 120px', animation: wig ? 'escShake .5s ease-in-out' : undefined }}>
            <path d="M236 90 q30 40 0 90 q-24 50 18 100 q16 20 4 50" stroke="#c8a870" strokeWidth="9" fill="none" strokeLinecap="round" />
            <path d="M236 90 q30 40 0 90 q-24 50 18 100 q16 20 4 50" stroke="#8a6a3a" strokeWidth="2" strokeDasharray="5 5" fill="none" />
            <path d="M64 120 q-34 60 -10 140 q10 40 -6 70" stroke="#c8a870" strokeWidth="9" fill="none" strokeLinecap="round" />
            <path d="M254 330 l10 8 M254 330 l-4 12 M48 330 l-8 10 M48 330 l6 12" stroke="#c8a870" strokeWidth="3" />
          </g>}
        </Hot>
        <Vig />
      </Z>
    </Col>
  );
}

// 입간판: 분필 글씨는 번져서 못 읽고, 틀에 메뉴 카드가 끼워져 있다
export function O1Menu({ api }) {
  return (
    <Col>
      <Z>
        <R1 fy={330} />
        <Ground cx={150} cy={362} rx={120} ry={12} />
        <path d="M70 360 L104 40 M230 360 L196 40" stroke="#5a3a20" strokeWidth="10" strokeLinecap="round" />
        <Box3 x={52} y={30} w={196} h={250} d={10} c="#7a4a2a" tex="wood">
          <rect x="64" y="42" width="172" height="226" fill="#1e2a22" />
          <rect x="64" y="42" width="172" height="226" fill="url(#zk-grime)" />
          <T x={150} y={84} s={26} c="#f2e8cc" f={kidFont} o={0.85}>Oggi</T>
          {[120, 150, 180, 210].map((y, i) => <path key={y} d={`M84 ${y} q30 ${(i % 2) * 6 - 3} 60 0 t60 0`} stroke="#e8e0c8" strokeOpacity=".22" strokeWidth="9" strokeLinecap="round" fill="none" />)}
        </Box3>
        <Item id="o1_menu" x={190} y={236} s={58} api={api} />
        <Vig />
      </Z>
    </Col>
  );
}

// 식탁: 자리 1~4에 접힌 냅킨. 누르면 펼쳐져 소스 자국이 보인다
export function O1Table({ api }) {
  useSeen(api, 'o1.seenNapkin');
  const [open, setOpen] = useState([false, false, false, false]);
  const tog = (i) => { buzz('tap'); setOpen((a) => a.map((v, j) => (j === i ? !v : v))); };
  const P = [[88, 128], [212, 128], [88, 262], [212, 262]];
  return (
    <Col>
      <Z>
        <rect x="-40" y="-40" width="380" height="480" fill="#1a1210" />
        <path d="M-10 20 H310 L330 380 H-30z" fill="#f6f2e8" />
        <path d="M-10 20 H310 L330 380 H-30z" fill="url(#zk-cloth)" opacity=".5" />
        <path d="M150 20 V380" stroke="#e4ddcc" strokeWidth="2" />
        <ellipse cx="150" cy="198" rx="8" ry="4" fill="#a8822a" /><rect x="147" y="160" width="6" height="38" fill="#e8dcc0" stroke="#a89a7a" /><ellipse cx="150" cy="156" rx="3.4" ry="6" fill="#ffd36a" />
        {P.map(([x, y], i) => (
          <g key={i}>
            <ellipse cx={x} cy={y + 4} rx="58" ry="46" fill="#000" opacity=".12" />
            <ellipse cx={x} cy={y} rx="56" ry="44" fill="#fff" stroke="#c8c2b4" strokeWidth="1.4" />
            <ellipse cx={x} cy={y} rx="40" ry="30" fill="none" stroke="#e4ddcc" />
            <g transform={`translate(${x - (i % 2 ? -66 : 66)} ${y})`}><Tool k={i % 2 ? 'K' : 'F'} s={1.4} /></g>
            <rect x={x - 12} y={y - 66} width="24" height="16" rx="2" fill="#1e3a2c" /><T x={x} y={y - 53} s={13} c="#f2e8cc" w={900}>{i + 1}</T>
            <Hot label={`${i + 1}번 자리 냅킨`} onClick={() => tog(i)}>
              <rect x={x - 50} y={y - 40} width="100" height="80" fill="#000" fillOpacity="0" />
              {open[i] ? (
                <g>
                  <rect x={x - 42} y={y - 30} width="84" height="60" fill="#fbf8f0" stroke="#d8d2c4" />
                  <path d={`M${x} ${y - 30} V${y + 30} M${x - 42} ${y} H${x + 42}`} stroke="#e8e2d4" />
                  <Stain id={NAPKINS[i]} x={x} y={y} s={0.95} />
                </g>
              ) : (
                <g>
                  <path d={`M${x - 26} ${y + 18} L${x} ${y - 30} L${x + 26} ${y + 18}z`} fill="#fbf8f0" stroke="#c8c2b4" />
                  <path d={`M${x} ${y - 30} V${y + 18} M${x - 13} ${y - 6} L${x} ${y + 18} M${x + 13} ${y - 6} L${x} ${y + 18}`} stroke="#e0dacc" />
                </g>
              )}
            </Hot>
          </g>
        ))}
        <Vig />
      </Z>
    </Col>
  );
}

// 예약대: 서랍 자물쇠(바퀴 넷). 위에 접시 1~4 그림. 열면 예약 장부·직원 카드
export function O1Podium({ api }) {
  const open = api.flag('o1.podium');
  return (
    <Col gap={10}>
      <Z vb="0 0 300 250" h={open ? '58vh' : '30vh'}>
        <R1 fy={230} />
        <Box3 x={40} y={40} w={220} h={200} d={16} c="#4a2a18" tex="wood">
          <rect x="56" y="54" width="188" height="56" fill={open ? '#140a06' : '#5a3420'} stroke="#2a1a10" strokeWidth="2" />
          {!open && <rect x="132" y="70" width="36" height="22" rx="3" fill="#c9a24a" stroke="#6a4a10" />}
          {[0, 1, 2, 3].map((i) => <g key={i}><ellipse cx={86 + i * 43} cy={140} rx="17" ry="7" fill="#f6f2e8" stroke="#8a847a" /><T x={86 + i * 43} y={163} s={14} c="#c9a24a" w={900}>{i + 1}</T></g>)}
          <T x={150} y={210} s={13} c="#c9a24a" w={800}>RISERVATO</T>
        </Box3>
        {open && <g><Item id="o1_book" x={112} y={80} s={50} api={api} /><Item id="o1_card" x={190} y={82} s={50} api={api} /></g>}
        <Vig />
      </Z>
      {!open && <DigitLock n={4} tone="#c9a24a" dark="#5a3a10" onTry={(v) => { const ok = api.check('o1.podium', v); if (ok) { api.set('o1.podium'); won(api); } return ok; }} />}
    </Col>
  );
}

// 주방 쪽 여닫이문: 오른쪽 카드 리더에 직원 카드
export function O1Door({ api }) {
  const exit = api.flag('o1.exit');
  const [rat, rattle] = useRattle();
  const swipe = () => { if (exit) return; if (api.useSel('o1_card')) { api.take('o1_card'); sfx('ding'); api.set('o1.exit'); won(api); } else rattle(); };
  return (
    <Col>
      <Shake n={rat}>
        <Z>
          <R1 fy={340} />
          <rect x="40" y="30" width="210" height="310" fill="#0a0604" />
          {exit && <rect x="40" y="30" width="210" height="310" fill="url(#zb-spot)" />}
          {[0, 1].map((i) => { const w = exit ? 30 : 105, x = i ? 250 - w : 40; return (
            <g key={i}>
              <rect x={x} y="30" width={w} height="310" fill="#7a4a2a" stroke="#2a1a10" strokeWidth="3" style={{ transition: 'all .6s' }} />
              <rect x={x} y="30" width={w} height="310" fill="url(#zk-wood)" />
              {!exit && <g><circle cx={x + 52} cy="100" r="30" fill="#0c0e10" stroke="#c9a24a" strokeWidth="5" /><circle cx={x + 52} cy="100" r="30" fill="url(#zk-glass)" /><rect x={x + 10} y="200" width="85" height="14" fill="#c9a24a" opacity=".85" /></g>}
            </g>
          ); })}
          <rect x="100" y="12" width="90" height="20" rx="3" fill="#1e2a22" stroke="#c9a24a" /><T x={145} y={27} s={12} c="#f2e8cc">STAFF ONLY</T>
          <Hot label="카드 리더" onClick={swipe}>
            <rect x="252" y="150" width="46" height="90" fill="#000" fillOpacity="0" />
            <rect x="260" y="160" width="30" height="64" rx="5" fill="#2a2a30" stroke="#666" strokeWidth="2" />
            <rect x="266" y="190" width="18" height="4" fill="#0a0a0a" />
            <circle cx="275" cy="174" r="4.6" fill={exit ? '#4aff7a' : '#ff4a3a'} />
          </Hot>
          <Vig />
        </Z>
      </Shake>
    </Col>
  );
}

// 셰프 사진: 들여다보면 한 번 깜짝
export function O1Frame({ api }) {
  const [n, setN] = useState(0);
  const look = () => { if (n === 0) api.scare('chef'); else buzz('tap'); setN((v) => v + 1); };
  return (
    <Col>
      <Z>
        <R1 fy={360} />
        <Hot label="셰프 사진" onClick={look}>
          <Box3 x={52} y={30} w={196} h={280} d={10} c="#c9a24a" tex="brush" wear={false}>
            <rect x="66" y="44" width="168" height="230" fill="#2a2420" />
            <svg x="66" y="44" width="168" height="230" viewBox="5 0 90 140" preserveAspectRatio="xMidYMin slice"><g transform={n ? 'rotate(4 50 60)' : undefined}><Chef fork={false} red={n > 2} reduce /></g></svg>
            <rect x="96" y="280" width="108" height="22" fill="#f2e8cc" /><T x={150} y={296} s={13} c="#3a2a10" w={900}>오늘의 셰프</T>
          </Box3>
        </Hot>
        <Vig />
      </Z>
    </Col>
  );
}

// 와인 선반: 병을 건드리면 딸그락
export function O1Wine() {
  const [w, setW] = useState(-1);
  const busy = useBusy();
  return (
    <Col>
      <Z>
        <R1 fy={360} />
        <Box3 x={40} y={20} w={220} h={330} d={14} c="#3a2214" tex="wood">
          {[0, 1, 2, 3, 4].map((r) => (
            <g key={r}>
              <rect x="46" y={34 + r * 64} width="208" height="6" fill="#1e120a" />
              {[0, 1, 2, 3].map((c) => { const i = r * 4 + c; return (
                <Hot key={c} label="와인병" onClick={() => { if (!busy(400)) return; buzz('tap'); setW(i); }}>
                  <g style={{ transformOrigin: `${78 + c * 48}px ${70 + r * 64}px`, animation: w === i ? 'escShake .4s ease-in-out' : undefined }}>
                    <circle cx={78 + c * 48} cy={70 + r * 64} r="20" fill={['#3a0e14', '#1e3a1e', '#3a0e14', '#4a3a10'][(r + c) % 4]} stroke="#000" />
                    <circle cx={78 + c * 48} cy={70 + r * 64} r="8" fill="#c9a24a" opacity=".8" />
                    <circle cx={72 + c * 48} cy={64 + r * 64} r="4" fill="#fff" opacity=".25" />
                  </g>
                </Hot>
              ); })}
            </g>
          ))}
        </Box3>
        <Vig />
      </Z>
    </Col>
  );
}

// 화분: 잎을 건드리면 살랑, 흙에 포크 하나가 꽂혀 있다
export function O1Plant() {
  const [n, setN] = useState(0);
  const busy = useBusy();
  return (
    <Col>
      <Z>
        <R1 fy={280} />
        <Ground cx={150} cy={352} rx={90} ry={12} />
        <Hot label="잎" onClick={() => { if (!busy(600)) return; buzz('tap'); setN((v) => v + 1); }}>
          <g key={n} style={{ transformOrigin: '150px 240px', animation: n ? 'escShake .6s ease-in-out' : undefined }}>
            {[-70, -40, -10, 20, 50, 80].map((a, i) => <path key={i} d={`M150 240 q${a * 0.4} -90 ${a} -${150 + (i % 3) * 30}`} stroke="#2a6a3a" strokeWidth="6" fill="none" />)}
            {[-60, -20, 20, 60, 0].map((a, i) => <ellipse key={i} cx={150 + a} cy={90 + (i % 2) * 40} rx="22" ry="40" fill="#3a8a4a" stroke="#1e5a2a" transform={`rotate(${a / 2} ${150 + a} ${90 + (i % 2) * 40})`} />)}
          </g>
        </Hot>
        <path d="M86 240 h128 l-14 110 h-100z" fill="#b85a3a" stroke="#5a2a14" strokeWidth="2" />
        <ellipse cx="150" cy="240" rx="64" ry="12" fill="#3a2414" />
        <g transform="translate(190 222) rotate(20)"><Tool k="F" s={1.3} /></g>
        <Vig />
      </Z>
    </Col>
  );
}

// ═══════════════ 2방: 주방 ═══════════════
// 주문서 꽂이: 가운데 주문서만 7번 테이블
export function O2Rail({ api }) {
  return (
    <Col>
      <Z>
        <R2 fy={360} />
        <rect x="20" y="40" width="260" height="14" rx="4" fill="#c8d0d0" stroke="#5a6464" strokeWidth="2" />
        <path d="M14 20 h272 l-14 20 h-244z" fill="#3a3e40" /><rect x="40" y="36" width="220" height="5" fill="#ff8a4a" opacity=".7" />
        {[[34, -4, '3번'], [196, 4, '12번']].map(([x, r, t]) => (
          <g key={x} transform={`rotate(${r} ${x + 35} 54)`}>
            <path d={`M${x} 54 h70 v150 l-7 -5 l-7 5 l-7 -5 l-7 5 l-7 -5 l-7 5 l-7 -5 l-7 5 l-7 -5 l-7 5z`} fill="#f2eee2" stroke="#8a847a" />
            <T x={x + 35} y={80} s={13} c="#4a4a50">{t}</T>
            {[100, 116, 132].map((y) => <rect key={y} x={x + 12} y={y} width="46" height="3" fill="#8a8a90" />)}
            <path d={`M${x + 8} 150 l54 -30`} stroke="#c2392f" strokeWidth="3" />
          </g>
        ))}
        <Item id="o2_order" x={150} y={150} s={84} api={api} />
        <Vig />
      </Z>
    </Col>
  );
}

// 가지 상자: 가지를 하나씩 들어내면 바닥에 레시피 카드
export function O2Crate({ api }) {
  const [gone, setGone] = useState(() => (api.has('o2_recipe') ? 6 : 0));
  const busy = useBusy();
  const take = () => { if (gone >= 6 || !busy(260)) return; buzz('tap'); setGone((v) => v + 1); };
  const E = [[100, 170, -20], [160, 160, 14], [214, 176, -8], [124, 206, 26], [188, 210, -24], [150, 236, 6]];
  return (
    <Col>
      <Z>
        <R2 fy={200} />
        <Ground cx={150} cy={350} rx={140} ry={14} />
        <path d="M40 140 L74 112 H226 L260 140z" fill="#2a1a10" />
        {gone >= 3 && <g transform="rotate(-4 150 200)"><rect x="96" y="172" width="108" height="76" fill="#f4ecd8" stroke="#8a6a4a" /><Item id="o2_recipe" x={150} y={210} s={70} api={api} /></g>}
        {E.map(([x, y, r], i) => (i < gone ? null : (
          <Hot key={i} label="가지" onClick={take}>
            <g transform={`rotate(${r} ${x} ${y})`}>
              <ellipse cx={x} cy={y} rx="46" ry="22" fill="#5a2a4a" stroke="#2a0e22" strokeWidth="2" />
              <ellipse cx={x - 14} cy={y - 8} rx="16" ry="5" fill="#fff" opacity=".2" />
              <path d={`M${x + 38} ${y - 8} l22 -8 l-4 18z`} fill="#3a7a3a" stroke="#1e4a1e" />
            </g>
          </Hot>
        )))}
        <Box3 x={40} y={240} w={220} h={110} d={30} c="#b8945a" tex="wood" noTop>
          {[270, 310].map((y) => <rect key={y} x="40" y={y} width="220" height="6" fill="#7a5a30" />)}
          <rect x="96" y="282" width="108" height="24" fill="#f2e8cc" opacity=".9" /><T x={150} y={300} s={15} c="#5a2a4a" w={900}>MELANZANE</T>
        </Box3>
        <Vig />
      </Z>
    </Col>
  );
}

// 냉장고: 문 위 재료 다이얼 넷. 열면 트러플
export function O2Fridge({ api }) {
  const open = api.flag('o2.fridge');
  const syms = Object.keys(INGR);
  return (
    <Col gap={10}>
      <Z vb="0 0 300 300" h={open ? '58vh' : '34vh'}>
        <R2 fy={290} />
        {open ? (
          <g>
            <Box3 x={30} y={10} w={240} h={280} d={14} c="#d8dcdc" tex="none">
              <rect x="44" y="22" width="212" height="256" fill="#eef4f6" />
              {[90, 160, 230].map((y) => <rect key={y} x="44" y={y} width="212" height="5" fill="#b8c8cc" />)}
              <g transform="translate(90 70)"><Ingr k="T" s={1.3} /></g><g transform="translate(150 66)"><Ingr k="C" s={1.2} /></g>
              <g transform="translate(70 200) rotate(-10)"><Ingr k="E" s={1.4} /></g><g transform="translate(196 136)"><Ingr k="B" s={1.2} /></g>
            </Box3>
            <Item id="o2_truffle" x={150} y={206} s={64} api={api} />
          </g>
        ) : (
          <Box3 x={50} y={10} w={200} h={280} d={14} c="#d8dcdc" tex="none">
            <rect x="60" y="22" width="180" height="256" fill="#e4e8e8" stroke="#9aa0a0" />
            <rect x="214" y="60" width="10" height="120" rx="5" fill="#8a9090" />
            <path d="M50 118 H250" stroke="#9aa0a0" strokeWidth="3" />
            <g transform="rotate(-5 110 190)"><rect x="78" y="150" width="66" height="80" fill="#fbf8ee" stroke="#8a847a" />{[168, 182, 196, 210].map((y, i) => <rect key={y} x="87" y={y} width={i === 3 ? 26 : 48} height="3" fill="#a8a294" />)}<circle cx="111" cy="152" r="7" fill="#c2392f" stroke="#5a1410" /></g>
            <g><rect x="160" y="60" width="34" height="40" rx="4" fill="#3a3e40" stroke="#1a1e20" /><T x={177} y={86} s={16} c="#8ad8ff" f="'Courier New',monospace">4°</T></g>
          </Box3>
        )}
        <Vig />
      </Z>
      {!open && <SymbolDials symbols={syms} init={FRIDGE0} n={4} ring="#8a9090" handleLabel="냉장고 손잡이 당기기" render={(k) => <Ingr k={k} />} onTry={(v) => { const ok = api.check('o2.fridge', v); if (ok) { api.set('o2.fridge'); won(api); } return ok; }} />}
    </Col>
  );
}

// 가스레인지: 팬의 파스타에 트러플을 갈아 올린다. 소스 냄비는 보글보글
export function O2Stove({ api }) {
  const done = api.flag('o2.pasta');
  const [rat, rattle] = useRattle();
  const [boil, setBoil] = useState(0);
  const busy = useBusy();
  const shave = () => { if (done) return; if (api.useSel('o2_truffle')) { api.take('o2_truffle'); sfx('sizzle'); api.set('o2.pasta'); won(api); } else { sfx('sizzle'); rattle(); } };
  return (
    <Col>
      <Shake n={rat}>
        <Z>
          <R2 fy={170} />
          <Box3 x={10} y={180} w={280} h={170} d={50} c="#8a9494" tex="none" topTex="none" />
          {[[80, 196], [220, 196]].map(([x, y]) => <g key={x}><ellipse cx={x} cy={y} rx="44" ry="13" fill="#1e2224" /><ellipse cx={x} cy={y} rx="28" ry="8" fill="#3a5aff" opacity=".5" /></g>)}
          <Hot label="소스 냄비" onClick={() => { if (!busy(500)) return; buzz('tap'); sfx('sizzle'); setBoil((v) => v + 1); }}>
            <Cyl cx={80} y={120} rx={50} ry={14} h={70} c="#9aa0a8" />
            <ellipse cx="80" cy="120" rx="44" ry="12" fill="#c2392f" />
            {[60, 80, 100].map((x, i) => <circle key={`${x}.${boil}`} cx={x} cy={118} r="4" fill="#e85a3a"><animate attributeName="r" values="0;5;0" dur={`${0.8 + i * 0.3}s`} repeatCount="indefinite" /></circle>)}
            {boil > 0 && <g key={boil}>{[56, 98, 74].map((x, i) => <circle key={x} cx={x} cy={108 - i * 8} r="4" fill="#d83a2a"><animate attributeName="cy" values={`110;${70 - i * 10};120`} dur=".6s" fill="freeze" /></circle>)}</g>}
          </Hot>
          <Hot label="파스타 팬" onClick={shave}>
            <g transform="translate(0 40)">
            <rect x="150" y="120" width="150" height="100" fill="#000" fillOpacity="0" />
            <path d="M262 150 h40" stroke="#2a2e30" strokeWidth="10" strokeLinecap="round" />
            <path d="M170 150 q50 40 100 0z" fill="#2a2e30" stroke="#111" strokeWidth="2" />
            <ellipse cx="220" cy="150" rx="50" ry="14" fill="#2a2e30" />
            <ellipse cx="220" cy="150" rx="44" ry="11" fill={done ? '#f0d896' : '#e8dcb0'} />
            {[0, 1, 2, 3].map((i) => <path key={i} d={`M${184 + i * 4} ${146 + i * 2} q18 -8 36 0 q18 8 32 -2`} stroke="#d8b868" strokeWidth="2.4" fill="none" />)}
            {done && [[200, 144], [214, 150], [230, 146], [244, 152], [222, 140], [206, 154]].map(([x, y]) => <path key={x} d={`M${x - 5} ${y} l5 -3 l5 3 l-5 3z`} fill="#2a1e18" />)}
            {done && [200, 220, 240].map((x, i) => <path key={x} d={`M${x} 130 q-6 -12 0 -22 q6 -10 0 -20`} stroke="#fff" strokeOpacity=".5" strokeWidth="2.4" fill="none"><animate attributeName="opacity" values=".2;.8;.2" dur={`${1.6 + i * 0.3}s`} repeatCount="indefinite" /></path>)}
            </g>
          </Hot>
          <Vig />
        </Z>
      </Shake>
    </Col>
  );
}

// 오븐: 온도·시간 손잡이(왼쪽 반 = 내리기, 오른쪽 반 = 올리기)를 돌리고 [굽기]. 맞으면 멜란자네가 구워진다
export function O2Oven({ api }) {
  const done = api.flag('o2.oven');
  const [k0, k1] = (done && api.val('o2.ov')?.split?.(',').map(Number)) || [0, 0];
  const [t, setT] = useState(k0), [m, setM] = useState(k1);
  const [rat, rattle] = useRattle();
  const busy = useBusy();
  const start = () => { if (done || !busy(500)) return; if (api.check('o2.oven', `${OVEN_T[t]},${OVEN_M[m]}`)) { api.set('o2.ov', `${t},${m}`); api.set('o2.oven'); sfx('ding'); won(api); } else rattle(); };
  const knob = (a, label, on) => (
    <g>
      <g pointerEvents="none">
      <path d={`M${a.x - 29} ${a.y - 7} l-8 7 l8 7z M${a.x + 29} ${a.y - 7} l8 7 l-8 7z`} fill="#c8d0d0" />
      <circle cx={a.x} cy={a.y} r="22" fill="#c8d0d0" stroke="#4a5454" strokeWidth="2" />
      <path d={`M${a.x} ${a.y} L${a.x + Math.sin(a.r) * 18} ${a.y - Math.cos(a.r) * 18}`} stroke="#2a2e30" strokeWidth="5" strokeLinecap="round" />
      </g>
      {[-1, 1].map((v) => <Hot key={v} label={`${label} ${v < 0 ? '내리기' : '올리기'}`} onClick={() => { if (done) return; buzz('tap', 'tick'); on(v); }}><rect x={v < 0 ? a.x - 40 : a.x} y={a.y - 36} width="40" height="72" fill="#000" fillOpacity="0" /></Hot>)}
    </g>
  );
  return (
    <Col>
      <Shake n={rat}>
        <Z>
          <R2 fy={360} />
          <Box3 x={24} y={20} w={252} h={330} d={18} c="#3a3e40" tex="none">
            <rect x="36" y="32" width="228" height="76" fill="#1e2224" />
            <rect x="117" y="48" width="66" height="44" rx="4" fill="#0a140e" />
            <T x={150} y={68} s={17} c={done ? '#ffb85a' : '#58d06f'} f="'Courier New',monospace">{OVEN_T[t]}°</T>
            <T x={150} y={88} s={15} c={done ? '#ffb85a' : '#58d06f'} f="'Courier New',monospace">{String(OVEN_M[m]).padStart(2, '0')}:00</T>
            {knob({ x: 76, y: 70, r: (t / OVEN_T.length) * Math.PI * 1.6 - 0.8 }, '온도', (n) => setT((v) => (v + n + OVEN_T.length) % OVEN_T.length))}
            {knob({ x: 224, y: 70, r: (m / OVEN_M.length) * Math.PI * 1.6 - 0.8 }, '시간', (n) => setM((v) => (v + n + OVEN_M.length) % OVEN_M.length))}
            <rect x="44" y="122" width="212" height="196" rx="8" fill={done ? '#ff9a3a' : '#120e0c'} stroke="#8a9090" strokeWidth="3" />
            {done ? <Dish id="melan" x={150} y={240} s={2.6} /> : <g><rect x="80" y="236" width="140" height="10" fill="#5a5e60" /><ellipse cx="150" cy="232" rx="56" ry="10" fill="#2a2420" /></g>}
            <rect x="44" y="122" width="212" height="196" rx="8" fill="url(#zk-glass)" />
            <rect x="70" y="110" width="160" height="8" rx="4" fill="#c8d0d0" />
          </Box3>
          <Vig />
        </Z>
      </Shake>
      {!done && <Btn label="오븐 시작" w={128} onClick={start}>굽기</Btn>}
    </Col>
  );
}

// 룸으로 가는 문 + 주문 완료 종: 두 요리가 다 되면 종을 쳐서 문이 열린다
export function O2Door({ api }) {
  const exit = api.flag('o2.exit');
  const [rat, rattle] = useRattle();
  const [ring, setRing] = useState(0);
  const busy = useBusy();
  const bell = () => {
    if (exit || !busy(700)) return;
    sfx('ding'); setRing((v) => v + 1); api.set('o2.bell');
    if (api.flag('o2.pasta') && api.flag('o2.oven')) { api.set('o2.exit'); won(api); } else rattle();
  };
  return (
    <Col>
      <Shake n={rat}>
        <Z>
          <R2 fy={330} />
          <rect x="70" y="20" width="160" height="310" fill="#0a0604" />
          {exit ? <g><rect x="70" y="20" width="160" height="310" fill="url(#zb-spot)" /><rect x="70" y="20" width="40" height="310" fill="#5a1a22" /></g> : (
            <g>
              <rect x="70" y="20" width="160" height="310" fill="#5a1a22" stroke="#2a0a0e" strokeWidth="3" />
              <rect x="70" y="20" width="160" height="310" fill="url(#zk-wood)" />
              <rect x="96" y="44" width="108" height="90" rx="40" fill="#0c0a0a" stroke="#c9a24a" strokeWidth="4" />
              <rect x="96" y="44" width="108" height="90" rx="40" fill="url(#zk-glass)" />
              <T x={150} y={176} s={18} c="#f2d488" w={900}>PRIVATO</T>
              <circle cx="212" cy="200" r="8" fill="#c9a24a" />
            </g>
          )}
          <Box3 x={190} y={300} w={110} h={60} d={20} c="#c8d0d0" tex="none" />
          <Hot label="주문 완료 종" onClick={bell}>
            <rect x="200" y="230" width="90" height="80" fill="#000" fillOpacity="0" />
            <g key={ring} style={{ transformOrigin: '245px 296px', animation: ring ? 'escShake .5s ease-in-out' : undefined }}>
              <ellipse cx="245" cy="296" rx="34" ry="8" fill="#5a3a20" />
              <path d="M215 294 q0 -44 30 -44 q30 0 30 44z" fill="#c9a24a" stroke="#6a4a10" strokeWidth="2" />
              <path d="M226 280 q4 -20 18 -24" stroke="#fff" strokeOpacity=".5" strokeWidth="4" fill="none" />
              <circle cx="245" cy="246" r="6" fill="#6a4a10" />
            </g>
          </Hot>
          <Vig />
        </Z>
      </Shake>
    </Col>
  );
}

// 싱크대: 수도를 틀면 물이 흐르고 접시가 달그락
export function O2Sink() {
  const [on, setOn] = useState(false);
  return (
    <Col>
      <Z>
        <R2 fy={200} />
        <Box3 x={20} y={190} w={260} h={160} d={40} c="#9aa4a4" tex="none" topTex="brush" />
        <rect x="40" y="166" width="100" height="40" rx="6" fill="#6a7474" /><rect x="160" y="166" width="100" height="40" rx="6" fill="#6a7474" />
        <Hot label="수도꼭지" onClick={() => { buzz('tap'); setOn((v) => !v); }}>
          <path d="M150 166 v-90 q0 -20 30 -20 h20 v20" stroke="#c8d0d0" strokeWidth="12" fill="none" strokeLinecap="round" />
          <rect x="130" y="56" width="40" height="14" rx="5" fill="#c2392f" />
          {on && <path d="M200 80 V180" stroke="#bfe4ff" strokeWidth="6" opacity=".8"><animate attributeName="stroke-dasharray" values="4 6;6 4;4 6" dur=".3s" repeatCount="indefinite" /></path>}
        </Hot>
        {[0, 1, 2, 3].map((i) => <ellipse key={i} cx={210 + (i % 2) * 6} cy={190 - i * 7} rx="40" ry="10" fill="#f2f0ea" stroke="#8a847a"><animate attributeName="cy" values={on ? `${190 - i * 7};${187 - i * 7};${190 - i * 7}` : `${190 - i * 7}`} dur=".25s" repeatCount="indefinite" /></ellipse>)}
        <Vig />
      </Z>
    </Col>
  );
}

// 향신료 선반: 병을 누르면 킁킁 냄새(그림만)
export function O2Rack() {
  const [s, setS] = useState(null);
  const smell = ['G', 'T', 'B', 'M', 'C', 'G'];
  return (
    <Col>
      <Z>
        <R2 fy={360} />
        {[0, 1].map((r) => <g key={r}><rect x="20" y={150 + r * 140} width="260" height="12" fill="#5a3a20" />
          {[0, 1, 2].map((c) => { const i = r * 3 + c, x = 60 + c * 90, y = 150 + r * 140; return (
            <Hot key={c} label="향신료 병" onClick={() => { sfx('sniff'); setS({ i, n: Date.now() }); }}>
              <rect x={x - 26} y={y - 90} width="52" height="90" rx="8" fill="#f0f4f2" opacity=".6" stroke="#7a8a88" strokeWidth="2" />
              <rect x={x - 22} y={y - 64} width="44" height="64" rx="4" fill={['#c2392f', '#d9a62e', '#3a8a3a', '#7a5a3a', '#e8e0c8', '#a84a2a'][i]} />
              <rect x={x - 26} y={y - 100} width="52" height="14" rx="3" fill="#2a2a2a" />
              {s?.i === i && <g key={s.n} style={{ animation: 'escFade .2s ease-out' }}><circle cx={x} cy={y - 120} r="24" fill="#fff" opacity=".85" /><g transform={`translate(${x - 18} ${y - 138})`}><Ingr k={smell[i]} s={1} /></g></g>}
            </Hot>
          ); })}
        </g>)}
        <Vig />
      </Z>
    </Col>
  );
}

// ═══════════════ 3방: 룸 ═══════════════
// 마지막 식탁: 덮개를 들면 요리, 촛대 옆 계산서
export function O3Table({ api }) {
  const [up, setUp] = useState([false, false]);
  const busy = useBusy();
  const lift = (i) => { if (!busy(350)) return; buzz('tap'); setUp((a) => a.map((v, j) => (j === i ? !v : v))); };
  return (
    <Col>
      <Z>
        <R3 fy={150} />
        <path d="M-40 170 H340 V420 H-40z" fill="#f6f2e8" />
        <path d="M-40 170 H340 V420 H-40z" fill="url(#zk-cloth)" opacity=".4" />
        <path d="M130 170 h40 v250 h-40z" fill="#a8282e" />
        <g><rect x="144" y="110" width="12" height="110" fill="#c9a24a" /><path d="M100 120 h100" stroke="#c9a24a" strokeWidth="6" />{[100, 150, 200].map((x, i) => <g key={x}><rect x={x - 6} y={i === 1 ? 70 : 86} width="12" height={i === 1 ? 44 : 34} fill="#f6efe0" /><ellipse cx={x} cy={i === 1 ? 62 : 78} rx="5" ry="9" fill="#ffd36a" /></g>)}<ellipse cx="150" cy="222" rx="30" ry="8" fill="#c9a24a" /></g>
        {[['pasta', 72], ['melan', 228]].map(([id, x], i) => (
          <Hot key={id} label={id === 'pasta' ? '왼쪽 덮개' : '오른쪽 덮개'} onClick={() => lift(i)}>
            <rect x={x - 70} y="150" width="140" height="160" fill="#000" fillOpacity="0" />
            <Dish id={id} x={x} y={270} s={2} />
            <g transform={up[i] ? `translate(${i ? 40 : -40} -90) rotate(${i ? 20 : -20} ${x} 270)` : undefined} style={{ transition: 'transform .35s' }}>
              <path d={`M${x - 62} 272 q0 -84 62 -84 q62 0 62 84z`} fill="#d8dce2" stroke="#6a707a" strokeWidth="2" />
              <path d={`M${x - 40} 250 q6 -40 40 -46`} stroke="#fff" strokeOpacity=".6" strokeWidth="6" fill="none" />
              <circle cx={x} cy="184" r="8" fill="#9aa0a8" stroke="#6a707a" />
            </g>
          </Hot>
        ))}
        <Item id="o3_bill" x={150} y={330} s={60} api={api} />
        <Vig />
      </Z>
    </Col>
  );
}

// 예약판: 시·분·테이블 숫자판을 넘기고(위 반쪽 = 다음, 아래 반쪽 = 이전) [걸기]. 맞으면 아래 서랍이 열리고 열쇠
export function O3Clock({ api }) {
  const open = api.flag('o3.clock');
  const [v, setV] = useState(() => (open && api.val('o3.rv')?.split?.(',').map(Number)) || [1, 0, 0]);
  const [rat, rattle] = useRattle();
  const busy = useBusy();
  const L = [RES_H, RES_M, RES_T];
  const turn = (i, d) => { if (open) return; buzz('tap', 'tick'); setV((a) => a.map((x, j) => (j === i ? (x + d + L[i].length) % L[i].length : x))); };
  const press = () => { if (open || !busy(400)) return; if (api.check('o3.clock', `${RES_H[v[0]]}:${RES_M[v[1]]},${RES_T[v[2]]}`)) { api.set('o3.rv', v.join(',')); api.set('o3.clock'); won(api); } else rattle(); };
  const tile = (i, name, x, y) => (
    <g>
      <rect x={x} y={y} width="72" height="82" rx="7" fill="#000" opacity=".5" transform="translate(2 4)" />
      <rect x={x} y={y} width="72" height="82" rx="7" fill="#f4ecd4" stroke="#2a1008" strokeWidth="2" />
      <rect x={x} y={y + 41} width="72" height="41" rx="7" fill="#000" opacity=".07" />
      <T x={x + 36} y={y + 56} s={40} c="#2a1008" w={900} f="'Courier New',monospace">{L[i][v[i]]}</T>
      <path d={`M${x} ${y + 41} h72`} stroke="#2a1008" strokeOpacity=".45" strokeWidth="1.4" />
      {!open && <path d={`M${x + 30} ${y + 12} l6 -7 l6 7z M${x + 30} ${y + 70} l6 7 l6 -7z`} fill="#a8282e" />}
      {!open && [1, -1].map((d) => <Hot key={d} label={`${name} ${d > 0 ? '다음' : '이전'}`} onClick={() => turn(i, d)}><rect x={x} y={d > 0 ? y : y + 41} width="72" height="41" fill="#000" fillOpacity="0" /></Hot>)}
    </g>
  );
  return (
    <Col>
      <Shake n={rat}>
        <Z>
          <R3 fy={370} />
          <path d="M90 26 L150 0 L210 26" stroke="#c9a24a" strokeWidth="3" fill="none" />
          <Box3 x={36} y={22} w={228} h={238} d={12} c="#4a2414" tex="wood">
            <rect x="46" y="32" width="208" height="218" rx="4" fill="none" stroke="#c9a24a" strokeWidth="2" />
            <T x={150} y={56} s={18} c="#e8c878" w={900} f="'Noto Serif KR',serif">RISERVATO</T>
            {tile(0, '시', 64, 66)}{tile(1, '분', 164, 66)}
            <circle cx="150" cy="96" r="4" fill="#e8c878" /><circle cx="150" cy="118" r="4" fill="#e8c878" />
            {tile(2, '테이블', 114, 160)}
            <g transform="translate(84 200)"><path d="M-22 -6 h44 M-14 -6 v24 M14 -6 v24" stroke="#e8c878" strokeWidth="5" strokeLinecap="round" /><ellipse cy="-11" rx="10" ry="3" fill="#f4ecd4" /></g>
          </Box3>
          <Box3 x={70} y={272} w={160} h={82} d={14} c="#4a2414" tex="wood">
            {open ? <g><rect x="80" y="282" width="140" height="62" fill="#0a0604" /><Item id="o3_key" x={150} y={312} s={50} api={api} /></g>
              : <g><rect x="80" y="282" width="140" height="62" rx="3" fill="#5a2e1a" stroke="#2a1008" strokeWidth="2" /><circle cx="150" cy="313" r="8" fill="#c9a24a" stroke="#6a4a10" strokeWidth="2" /></g>}
          </Box3>
          <Vig />
        </Z>
      </Shake>
      {!open && <Btn label="예약판 걸기" w={128} onClick={press}>걸기</Btn>}
    </Col>
  );
}

// 와인 수레: 잔 다리마다 다른 식기 메달이 걸려 있고, 와인 높이가 다르다
export function O3Cart({ api }) {
  useSeen(api, 'o3.seenGlass');
  const [clink, setClink] = useState([-1, 0]);
  return (
    <Col>
      <Z>
        <R3 fy={300} />
        <Ground cx={150} cy={352} rx={140} ry={12} />
        <Box3 x={20} y={250} w={260} h={16} d={50} c="#c9a24a" tex="brush" topTex="none" />
        <path d="M24 216 H276" stroke="#4a1418" strokeWidth="1" />
        {[30, 266].map((x) => <rect key={x} x={x} y="266" width="8" height="84" fill="#c9a24a" />)}
        {GLASSES.map((g, i) => { const x = 54 + i * 64; return (
          <Hot key={i} label="와인잔" onClick={() => { note(523 + g.lv * 110, 0.6); setClink((c) => [i, c[1] + 1]); }}>
            <g style={{ transformOrigin: `${x}px 250px`, animation: clink[0] === i ? 'escShake .35s ease-in-out' : undefined }} key={clink[0] === i ? 'c' + clink[1] : 'i'}>
              <clipPath id={`o3g${i}`}><path d={`M${x - 24} 110 q0 70 24 76 q24 -6 24 -76z`} /></clipPath>
              <rect x={x - 26} y={186 - g.lv * 17} width="52" height={g.lv * 17} fill="#7a1424" clipPath={`url(#o3g${i})`} />
              <path d={`M${x - 24} 110 q0 70 24 76 q24 -6 24 -76z`} fill="#f4f6f8" fillOpacity=".18" stroke="#c8ccd4" strokeWidth="2" />
              <path d={`M${x - 16} 120 q0 40 8 56`} stroke="#fff" strokeOpacity=".5" strokeWidth="3" fill="none" />
              <path d={`M${x} 186 V240 M${x - 18} 248 h36`} stroke="#c8ccd4" strokeWidth="4" strokeLinecap="round" />
              <circle cx={x} cy={220} r="25" fill="#3a1a1e" stroke="#c9a24a" strokeWidth="2.4" /><Tool k={g.c} x={x} y={220} s={1.2} c="#eef0f4" />
            </g>
          </Hot>
        ); })}
        <Vig />
      </Z>
    </Col>
  );
}

// 셰프 초상화: 누르면 들려 금고가 보인다(식기 다이얼 넷 + 잔 넷 그림). 열면 문손잡이
export function O3Portrait({ api }) {
  const lifted = api.flag('o3.lifted'), open = api.flag('o3.safe');
  const busy = useBusy();
  const lift = () => { if (lifted || !busy(500)) return; buzz('tap'); api.set('o3.lifted'); };
  return (
    <Col gap={10}>
      <Z vb="0 0 300 300" h={lifted && !open ? '36vh' : '58vh'}>
        <R3 fy={290} />
        {lifted && (
          <Box3 x={50} y={50} w={200} h={200} d={18} c="#4a4e56" tex="brush">
            <rect x="66" y="66" width="168" height="168" rx="6" fill={open ? '#0e0e10' : '#5a5e66'} stroke="#2a2a2e" strokeWidth="3" />
            {!open && <g>{[1, 2, 3, 4].map((lv, i) => <g key={i}><path d={`M${92 + i * 38 - 12} 100 q0 26 12 28 q12 -2 12 -28z`} fill="none" stroke="#e8e8ec" strokeWidth="2" /><path d={`M${92 + i * 38 - 12} ${128 - lv * 6} h24`} stroke="#c2394a" strokeWidth={lv * 1.5 + 1} /><path d={`M${92 + i * 38} 128 v12 M${92 + i * 38 - 8} 142 h16`} stroke="#e8e8ec" strokeWidth="2" /></g>)}<path d="M80 170 H220" stroke="#e8e8ec" strokeWidth="2" /><path d="M212 164 l10 6 l-10 6" stroke="#e8e8ec" strokeWidth="2" fill="none" /><circle cx="150" cy="206" r="14" fill="#8a9098" stroke="#2a2a2a" strokeWidth="2" /></g>}
            {open && <Item id="o3_handle" x={150} y={150} s={70} api={api} />}
          </Box3>
        )}
        <Hot label="초상화" onClick={lift}>
          <g transform={lifted ? 'translate(-150 40) rotate(-38 60 280)' : undefined} style={{ transition: 'transform .5s' }} opacity={lifted ? 0.9 : 1}>
            <Box3 x={60} y={20} w={180} h={250} d={10} c="#c9a24a" tex="brush" wear={false}>
              <rect x="74" y="34" width="152" height="222" fill="#1e1a18" />
              <svg x="74" y="34" width="152" height="222" viewBox="5 0 90 140" preserveAspectRatio="xMidYMin slice"><Chef fork={false} reduce /></svg>
            </Box3>
          </g>
        </Hot>
        <Vig />
      </Z>
      {lifted && !open && <SymbolDials symbols={TOOLS} init={SAFE0} n={4} ring="#8a9098" handleLabel="금고 손잡이 돌리기" render={(k) => <svg viewBox="-20 -20 40 40" width="100%" height="100%"><Tool k={k} s={1} /></svg>} onTry={(v) => { const ok = api.check('o3.safe', v); if (ok) { api.set('o3.safe'); won(api); } return ok; }} />}
    </Col>
  );
}

// 출구: 열쇠 구멍(작은 열쇠)과 빠진 손잡이 자리(문손잡이). 둘 다 되면 문이 열린다
export function O3Door({ api }) {
  const exit = api.flag('o3.exit');
  const unlock = api.flag('o3.unlock'), handle = api.flag('o3.handle');
  const [rat, rattle] = useRattle();
  const fin = (u, h) => { if (u && h) { api.set('o3.exit'); won(api); } };
  const key = () => { if (unlock || exit) return; if (api.useSel('o3_key')) { api.take('o3_key'); buzz('good'); api.set('o3.unlock'); fin(true, handle); } else rattle(); };
  const knob = () => { if (handle || exit) return; if (api.useSel('o3_handle')) { api.take('o3_handle'); buzz('good'); api.set('o3.handle'); fin(unlock, true); } else rattle(); };
  return (
    <Col>
      <Shake n={rat}>
        <Z>
          <R3 fy={350} />
          <rect x="114" y="6" width="72" height="24" rx="4" fill="#0a1a0e" stroke="#2a4a2e" strokeWidth="2" /><T x={150} y={24} s={16} c="#6aff8a" w={900}>EXIT</T>
          <rect x="54" y="36" width="192" height="314" fill="#c9a24a" />
          <rect x="62" y="44" width="176" height="306" fill={exit ? '#fbf8ee' : '#2a1410'} />
          {!exit && <g>
            <rect x="62" y="44" width="176" height="306" fill="url(#zk-wood)" />
            <rect x="78" y="60" width="144" height="120" fill="none" stroke="#5a2a20" strokeWidth="4" /><rect x="78" y="200" width="144" height="130" fill="none" stroke="#5a2a20" strokeWidth="4" />
            <rect x="196" y="176" width="24" height="64" rx="5" fill="#c9a24a" stroke="#6a4a10" strokeWidth="2" />
            <Hot label="손잡이 자리" onClick={knob}>
              <rect x="150" y="168" width="80" height="40" fill="#000" fillOpacity="0" />
              {handle ? <path d="M208 190 h-40" stroke="#d8b860" strokeWidth="11" strokeLinecap="round" /> : <circle cx="208" cy="190" r="6" fill="#1a0e08" />}
            </Hot>
            <Hot label="열쇠 구멍" onClick={key}>
              <rect x="186" y="208" width="44" height="40" fill="#000" fillOpacity="0" />
              <circle cx="208" cy="220" r="5" fill={unlock ? '#6a4a10' : '#0a0604'} /><path d="M208 222 v12" stroke={unlock ? '#6a4a10' : '#0a0604'} strokeWidth="4" />
            </Hot>
          </g>}
          <Vig />
        </Z>
      </Shake>
    </Col>
  );
}

// 피아노: 건반을 누르면 음 하나
export function O3Piano() {
  const [k, setK] = useState(-1);
  const F = [262, 294, 330, 349, 392, 440, 494, 523];
  return (
    <Col>
      <Z>
        <R3 fy={360} />
        <Box3 x={20} y={30} w={260} h={320} d={30} c="#1a1214" tex="wood">
          <rect x="40" y="50" width="220" height="120" fill="#2a1e1e" />
          <T x={150} y={120} s={14} c="#c9a24a" f="'Noto Serif KR',serif" o={0.7}>Osteria</T>
          <rect x="30" y="190" width="240" height="70" fill="#f2eee4" />
        </Box3>
        {F.map((f, i) => (
          <Hot key={i} label="건반" onClick={() => { note(f, 0.5); setK(i); }}>
            <rect x={30 + i * 30} y="190" width="30" height="70" fill={k === i ? '#d8d2c4' : '#f6f2e8'} stroke="#8a847a" />
          </Hot>
        ))}
        {[0, 1, 3, 4, 5].map((i) => <rect key={i} x={50 + i * 30} y="190" width="18" height="42" fill="#1a1214" pointerEvents="none" />)}
        <Vig />
      </Z>
    </Col>
  );
}
