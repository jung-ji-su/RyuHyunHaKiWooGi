// 종점 없는 열차 확대 화면(2026-12-21) — 방 그림과 같은 모양·색, 세로 틀(300×380)을 꽉 채운 입체 그림.
// 1방: 좌석 방석 들기·운행표·회중시계 맞추기·트렁크·벽등 전구·서리 창·찻잔·미닫이문 빗장
// 2방: 메뉴 칠판·접시 덮개·배식 승강기 색 단추·유리 찬장·무쇠 난로·신문·얼어붙은 문
// 3방: 기관사 수첩·압력 밸브·화실·석탄 더미·노선도 갈림길·브레이크·기적 줄·옆문
// 정답 판정은 api.check만. 누를 물건을 빛내거나 테두리를 두르지 않는다. 움직이는 동안 다시 누른 건 무시(useBusy).
import { useEffect, useState } from 'react';
import { kidFont } from '../style';
import { Box3, Ground } from '../horror/zoomKit';
import { Bg, Vig, Cyl } from '../park/zbg';
import { TIMETABLE, FROST, CLOCHE, VALVES, GAUGE0, ROUTE } from './data';
import { Conductor } from './art';
import { Z, Hot, Col, Shake, T, Btn, Item, Dish } from './zbits';
import { useRattle, useSeen, useBusy, won } from './zhooks';
import { buzz, sfx } from '../fx';

const LBL = { color: '#e9d8a8', fontWeight: 700, fontSize: '0.95rem' };

const R1 = ({ fy = 300 }) => <Bg fy={fy} wall={{ kind: 'stripe', c: ['#5a3824', '#6a4630'], wains: '#2c4a3a' }} floor={{ kind: 'plank' }} />;
const R2 = ({ fy = 300 }) => <Bg fy={fy} wall={{ kind: 'stripe', c: ['#4a1e26', '#56252e'], wains: '#3a2a1c' }} floor={{ kind: 'checker', fc: ['#e8dcc4', '#3a2420'] }} />;
const R3 = ({ fy = 300 }) => <Bg fy={fy} wall={{ kind: 'brick', c: ['#1e2822', '#2a3630'] }} floor={{ kind: 'concrete' }} />;
const Snow = ({ x, y, w, h, n = 22, reduce }) => (
  <svg x={x} y={y} width={w} height={h} viewBox={`${x} ${y} ${w} ${h}`} pointerEvents="none">
    {Array.from({ length: n }, (_, i) => (
      <circle key={i} cx={x + ((i * 37) % w)} cy={y + ((i * 53) % h)} r={i % 3 ? 1.4 : 2.4} fill="#fff" opacity=".85">
        {!reduce && <animateTransform attributeName="transform" type="translate" values={`40 -30; -40 40`} dur={`${1.3 + (i % 4) * 0.35}s`} begin={`${(i % 6) * 0.2}s`} repeatCount="indefinite" />}
      </circle>
    ))}
  </svg>
);

// ═══════════════ 1방 ═══════════════
// 긴 좌석: 방석을 들면 밑에 승차권
export function T1Seat({ api }) {
  const [up, setUp] = useState(false);
  const busy = useBusy();
  const lift = () => { if (!busy(300)) return; buzz('tap'); setUp((v) => !v); };
  return (
    <Col>
      <Z>
        <R1 fy={250} />
        <Ground cx={150} cy={352} rx={140} ry={14} />
        <Box3 x={20} y={96} w={250} h={130} d={14} c="#8a2a32" tex="cloth" />
        {[80, 150, 220].map((x) => [130, 180].map((y) => <circle key={x + '.' + y} cx={x} cy={y} r="3" fill="#5a1a1a" />))}
        <Box3 x={20} y={250} w={250} h={90} d={40} c="#3a1a14" tex="wood" />
        {!up && <Item id="t1_ticket" x={150} y={238} s={46} api={api} />}
        <Hot label="방석" onClick={lift}>
          <g transform={up ? 'translate(0 -70) rotate(-6 150 230)' : undefined} style={{ transition: 'transform .3s' }}>
            <Box3 x={26} y={220} w={238} h={30} d={44} c="#9a3038" tex="cloth" />
            {[70, 150, 230].map((x) => <circle key={x} cx={x} cy={234} r="3" fill="#5a1a1a" />)}
          </g>
        </Hot>
        {up && <Item id="t1_ticket" x={150} y={238} s={46} api={api} />}
        <Vig />
      </Z>
    </Col>
  );
}

// 운행표(놋쇠 판)
export function T1Timetable({ api }) {
  useSeen(api, 't1.seenTable');
  return (
    <Col>
      <Z>
        <R1 fy={340} />
        <Box3 x={34} y={40} w={232} h={280} d={10} c="#c9a24a" tex="brush" wear={false}>
          <rect x="46" y="52" width="208" height="256" fill="#1e2a44" />
          <rect x="46" y="52" width="208" height="256" fill="url(#zk-grime)" />
          <T x={150} y={86} s={22} c="#f2d488" w={900}>은하 특급 운행표</T>
          <path d="M60 100 h180" stroke="#f2d488" strokeOpacity=".5" />
          {TIMETABLE.map(([n, t], i) => (
            <g key={n}>
              <circle cx="72" cy={132 + i * 38} r="5" fill={i === TIMETABLE.length - 1 ? '#c2392f' : '#f2d488'} />
              {i < TIMETABLE.length - 1 && <path d={`M72 ${137 + i * 38} v28`} stroke="#f2d488" strokeOpacity=".5" strokeWidth="2" />}
              <T x={88} y={139 + i * 38} s={18} c="#eef2fa" a="start">{n}역</T>
              <T x={240} y={139 + i * 38} s={18} c="#f2d488" a="end" f="'Courier New',monospace">{t}</T>
            </g>
          ))}
        </Box3>
        <Vig />
      </Z>
    </Col>
  );
}

// 회중시계: 시침·분침을 앞뒤로 돌리고 용두를 누른다(그림의 용두나 아래 단추). 맞으면 뒤판이 열리고 작은 열쇠
export function T1Watch({ api }) {
  const open = api.flag('t1.watch');
  const [h, setH] = useState(3), [m, setM] = useState(1);
  const [rat, rattle] = useRattle();
  const busy = useBusy();
  const press = () => {
    if (open || !busy(400)) return;
    if (api.check('t1.watch', `${h}:${String(m * 5).padStart(2, '0')}`)) { api.set('t1.watch'); won(api); } else rattle();
  };
  const ha = ((h % 12) + m / 12) * 30, ma = m * 30;
  const hand = (a, len, w, c) => <path d={`M150 200 L${150 + Math.sin((a * Math.PI) / 180) * len} ${200 - Math.cos((a * Math.PI) / 180) * len}`} stroke={c} strokeWidth={w} strokeLinecap="round" style={{ transition: 'd .2s' }} />;
  return (
    <Col>
      <Shake n={rat}>
        <Z h="46vh">
          <R1 fy={360} />
          <path d="M150 0 V60" stroke="#c9a24a" strokeWidth="3" strokeDasharray="6 3" />
          {/* 용두 */}
          <Hot label="용두" onClick={press}>
            <rect x="118" y="50" width="64" height="44" fill="#000" fillOpacity="0" />
            <rect x="138" y="62" width="24" height="22" rx="5" fill="#c9a24a" stroke="#6a4a10" strokeWidth="1.4" />
            {[142, 148, 154].map((x) => <path key={x} d={`M${x} 64 v18`} stroke="#6a4a10" />)}
            <circle cx="150" cy="58" r="8" fill="none" stroke="#c9a24a" strokeWidth="4" />
          </Hot>
          <Ground cx={150} cy={344} rx={90} ry={10} o={0.4} />
          {open ? (
            <g>
              <circle cx="150" cy="200" r="112" fill="#c9a24a" stroke="#6a4a10" strokeWidth="3" />
              <circle cx="150" cy="200" r="98" fill="#7a5414" />
              <circle cx="150" cy="200" r="98" fill="url(#zk-brush)" />
              {[0, 1, 2].map((i) => <circle key={i} cx={110 + i * 40} cy={150} r={10 - i * 2} fill="none" stroke="#f2d488" strokeOpacity=".5" strokeWidth="2" />)}
              <T x={150} y={262} s={14} c="#f2d488" f={kidFont}>사랑하는 우리 막내에게</T>
              <Item id="t1_key" x={150} y={206} s={58} api={api} />
            </g>
          ) : (
            <g>
              <circle cx="150" cy="200" r="112" fill="#c9a24a" stroke="#6a4a10" strokeWidth="3" />
              <circle cx="150" cy="200" r="100" fill="#f4ecd4" stroke="#8a6a20" strokeWidth="2" />
              {Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6, x = 150 + Math.sin(a) * 82, y = 200 - Math.cos(a) * 82; return <T key={i} x={x} y={y + 6} s={17} c="#2a1a10" f="'Noto Serif KR',serif">{i === 0 ? 12 : i}</T>; })}
              {Array.from({ length: 60 }, (_, i) => { const a = (i * Math.PI) / 30; return <path key={i} d={`M${150 + Math.sin(a) * 94} ${200 - Math.cos(a) * 94} L${150 + Math.sin(a) * (i % 5 ? 90 : 86)} ${200 - Math.cos(a) * (i % 5 ? 90 : 86)}`} stroke="#2a1a10" strokeWidth={i % 5 ? 0.8 : 1.6} />; })}
              <T x={150} y={238} s={10.5} c="#6a4a10" f="'Noto Serif KR',serif">우리가 기차에 오른 시각</T>
              {hand(ha, 50, 6, '#1a1410')}
              {hand(ma, 76, 3.4, '#1a1410')}
              <circle cx="150" cy="200" r="6" fill="#c9a24a" stroke="#1a1410" />
              <path d="M70 150 q60 -60 150 -30" stroke="#fff" strokeOpacity=".35" strokeWidth="14" fill="none" />
            </g>
          )}
          <Vig />
        </Z>
      </Shake>
      {!open && (
        <>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <Btn label="시침 뒤로" onClick={() => { buzz('tap', 'tick'); setH((v) => ((v + 10) % 12) + 1); }}>↺</Btn>
            <span style={LBL}>시침</span>
            <Btn label="시침 앞으로" onClick={() => { buzz('tap', 'tick'); setH((v) => (v % 12) + 1); }}>↻</Btn>
            <span style={{ width: 10 }} />
            <Btn label="분침 뒤로" onClick={() => { buzz('tap', 'tick'); setM((v) => (v + 11) % 12); }}>↺</Btn>
            <span style={LBL}>분침</span>
            <Btn label="분침 앞으로" onClick={() => { buzz('tap', 'tick'); setM((v) => (v + 1) % 12); }}>↻</Btn>
          </div>
          <Btn label="용두 누르기" onClick={press} c="#8a2a1a" w={150}>용두 누르기</Btn>
        </>
      )}
    </Col>
  );
}

// 짐 선반의 트렁크: 작은 열쇠로 연다 → 전구·가족사진
export function T1Trunk({ api }) {
  const open = api.flag('t1.trunk');
  const [rat, rattle] = useRattle();
  const unlock = () => { if (open) return; if (api.useSel('t1_key')) { api.take('t1_key'); api.set('t1.trunk'); won(api); } else rattle(); };
  return (
    <Col>
      <Shake n={rat}>
        <Z>
          <R1 fy={330} />
          {[110, 150, 190].map((y) => <path key={y} d={`M-40 ${y + 200} H340`} stroke="#c9a24a" strokeWidth="3" opacity=".6" />)}
          <Ground cx={150} cy={336} rx={130} ry={12} />
          {open && <path d="M28 186 L44 70 H256 L272 186z" fill="#5a3418" stroke="#2a1a10" strokeWidth="2" />}
          {open && <path d="M44 70 H256" stroke="#c9a24a" strokeWidth="4" />}
          <Box3 x={28} y={186} w={244} h={140} d={30} c="#7a4a24" tex="wood">
            {open && <rect x="36" y="180" width="228" height="22" fill="#2a1a10" />}
            {[60, 232].map((x) => <rect key={x} x={x} y={186} width="10" height="140" fill="#c9a24a" opacity=".85" />)}
            <path d="M28 214 H272" stroke="#3a2414" strokeWidth="3" />
            {!open && (
              <Hot label="자물쇠" onClick={unlock}>
                <rect x="118" y="196" width="64" height="70" fill="#000" fillOpacity="0" />
                <rect x="132" y="206" width="36" height="42" rx="6" fill="#c9a24a" stroke="#6a4a10" strokeWidth="2" />
                <circle cx="150" cy="222" r="5" fill="#1a1410" /><path d="M150 224 v12" stroke="#1a1410" strokeWidth="4" />
              </Hot>
            )}
          </Box3>
          {open && <g><Item id="t1_bulb" x={110} y={170} s={54} api={api} /><Item id="t1_photo" x={196} y={172} s={52} api={api} /></g>}
          <Vig />
        </Z>
      </Shake>
    </Col>
  );
}

// 벽등: 전구를 끼우면 켜진다
export function T1Lamp({ api }) {
  const lit = api.flag('t1.lamp');
  const [rat, rattle] = useRattle();
  const fit = () => { if (lit) return; if (api.useSel('t1_bulb')) { api.take('t1_bulb'); api.set('t1.lamp'); won(api); } else rattle(); };
  return (
    <Col>
      <Shake n={rat}>
        <Z>
          <R1 fy={360} />
          {lit && <circle cx="150" cy="180" r="170" fill="url(#zb-spot)" />}
          {lit && <circle cx="150" cy="200" r="120" fill="#ffd890" opacity=".22" />}
          <Box3 x={120} y={40} w={60} h={40} d={10} c="#c9a24a" tex="brush" wear={false} />
          <path d="M150 80 V130" stroke="#c9a24a" strokeWidth="8" />
          <Hot label="전등 소켓" onClick={fit}>
            <path d="M60 260 L104 130 H196 L240 260z" fill={lit ? '#f6d890' : '#6a5a40'} stroke="#3a2a14" strokeWidth="2" />
            <path d="M60 260 L104 130 H196 L240 260z" fill="url(#zk-cloth)" opacity=".5" />
            {[0.25, 0.5, 0.75].map((t) => <path key={t} d={`M${104 + 92 * t} 130 L${60 + 180 * t} 260`} stroke="#3a2a14" strokeOpacity=".4" />)}
            <rect x="134" y="226" width="32" height="30" rx="3" fill="#a8a8a0" stroke="#555" />
            {lit ? <ellipse cx="150" cy="276" rx="22" ry="26" fill="#fff6d0" stroke="#e8c870" strokeWidth="2" /> : <ellipse cx="150" cy="268" rx="12" ry="6" fill="#1a1410" />}
          </Hot>
          <Vig />
        </Z>
      </Shake>
    </Col>
  );
}

// 서리 낀 창: 불 켜기 전엔 손가락 자국만 희미하게. 불을 켜야 서리 위 손가락 그림(기차 네 칸의 창 불빛)이 보인다
export function T1Window({ api }) {
  const lit = api.flag('t1.lamp');
  const [n, setN] = useState(0);
  const busy = useBusy();
  useSeen(api, 't1.seenFrost', lit);
  const tap = () => { if (!busy(500)) return; buzz('tap'); const v = n + 1; setN(v); if (!lit && v === 3) { api.scare(); sfx('knock'); } };
  return (
    <Col>
      <Z>
        <R1 fy={360} />
        <Box3 x={20} y={20} w={260} h={310} d={14} c="#3a2414" tex="wood" />
        <Hot label="창문" onClick={tap}>
          <rect x="36" y="36" width="228" height="278" rx="12" fill="#0c1a34" />
          <path d="M36 250 q50 -30 90 -6 q50 -34 90 -4 q30 -10 48 0 V314 H36z" fill="#dfe8f4" opacity=".7" />
          {[60, 120, 190, 240].map((x, i) => <path key={x} d={`M${x} 256 l14 -${40 + i * 8} l14 ${40 + i * 8}z`} fill="#16283e" />)}
          <Snow x={36} y={36} w={228} h={278} reduce={api.reduce} />
          {!lit && n >= 3 && <svg x="150" y="80" width="80" height="160" viewBox="0 0 100 200" opacity=".55"><Conductor red reduce={api.reduce} /></svg>}
          <rect x="36" y="36" width="228" height="278" rx="12" fill="#e6eef6" opacity={lit ? 0.5 : 0.35} />
          {!lit && <g stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" opacity=".22"><path d="M52 196 h196 M60 150 v30 M102 142 h30 M156 186 h34 M246 146 v36 M64 122 q4 -14 -6 -22" /><circle cx="106" cy="206" r="7" /><circle cx="230" cy="206" r="7" /></g>}
          {lit && (
            <g stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" opacity=".95">
              <path d="M52 196 h196" />
              {FROST.map((on, i) => <g key={i}><rect x={58 + i * 48} y="140" width="40" height="46" rx="6" /><rect x={66 + i * 48} y="148" width="24" height="18" rx="3" fill={on ? '#fff6c8' : 'none'} fillOpacity=".75" /></g>)}
              {[70, 106, 150, 190, 230].map((x) => <circle key={x} cx={x} cy="206" r="7" />)}
              <path d="M58 140 v-18 h18 v18 M64 122 q4 -14 -6 -22 q14 6 10 -10" />
            </g>
          )}
          <rect x="36" y="36" width="228" height="278" rx="12" fill="url(#zk-glass)" />
        </Hot>
        <Vig />
      </Z>
    </Col>
  );
}

// 찻잔 탁자: 찻잔이 기차 따라 달그락, 받침 밑에 안내문
export function T1Cup({ api }) {
  const [spill, setSpill] = useState(0);
  const busy = useBusy();
  const tap = () => { if (!busy(600)) return; buzz('tap'); setSpill((v) => v + 1); };
  return (
    <Col>
      <Z>
        <R1 fy={250} />
        <Ground cx={150} cy={352} rx={110} ry={12} />
        <Box3 x={140} y={200} w={20} h={150} d={10} c="#3a2414" tex="wood" />
        <Box3 x={30} y={180} w={240} h={18} d={60} c="#6a4228" tex="wood" />
        <Item id="t1_notice" x={86} y={156} s={50} api={api} />
        <Hot label="찻잔" onClick={tap}>
          <g key={spill} style={{ transformOrigin: '190px 160px', animation: spill && !api.reduce ? 'escShake .5s ease-in-out' : undefined }}>
            <ellipse cx="190" cy="170" rx="44" ry="11" fill="#e8e2d4" stroke="#8a8270" strokeWidth="1.4" />
            <path d="M162 166 v-40 q28 12 56 0 v40 q-28 12 -56 0z" fill="#f4f0e4" stroke="#8a8270" strokeWidth="1.4" />
            <ellipse cx="190" cy="126" rx="28" ry="7" fill="#7a4a24" />
            <path d="M218 132 q22 0 18 18 q-4 8 -18 4" stroke="#8a8270" strokeWidth="4" fill="none" />
            {!api.reduce && <ellipse cx="190" cy="126" rx="16" ry="3" fill="none" stroke="#c8864a" strokeWidth="1.4"><animate attributeName="rx" values="6;24" dur="1s" repeatCount="indefinite" /><animate attributeName="opacity" values="1;0" dur="1s" repeatCount="indefinite" /></ellipse>}
          </g>
        </Hot>
        <Vig />
      </Z>
    </Col>
  );
}

// 미닫이문: 빗장 레버 넷(위로 올리면 위 등 켜짐) + 손잡이 당기기(그림의 손잡이나 아래 단추)
export function T1Door({ api }) {
  const exit = api.flag('t1.exit');
  const [lv, setLv] = useState([0, 0, 0, 0]);
  const [rat, rattle] = useRattle();
  const busy = useBusy();
  const flip = (i) => { if (exit) return; buzz('tap', 'tick'); setLv((a) => a.map((v, j) => (j === i ? 1 - v : v))); };
  const pull = () => { if (exit || !busy(500)) return; if (api.check('t1.door', lv.join(','))) { won(api); setTimeout(() => api.set('t1.exit'), 500); } else rattle(); };
  const on = exit ? FROST : lv;
  return (
    <Col>
      <Shake n={rat}>
        <Z>
          <R1 fy={350} />
          <Box3 x={40} y={10} w={220} h={330} d={12} c="#6a4228" tex="woodv">
            <rect x="62" y="30" width="176" height="110" rx="6" fill="#0c1424" stroke="#c9a24a" strokeWidth="3" />
            <rect x="62" y="30" width="176" height="110" rx="6" fill="url(#zk-glass)" />
            <T x={150} y={172} s={26} c="#e9d8a8" f="'Noto Serif KR',serif">3</T>
            <rect x="62" y="196" width="176" height="104" rx="6" fill="#2a1a10" stroke="#120a06" strokeWidth="2" />
            {[0, 1, 2, 3].map((i) => { const x = 88 + i * 42, up = on[i]; return (
              <Hot key={i} label={`${i + 1}번 레버`} onClick={() => flip(i)}>
                <rect x={x - 19} y="200" width="38" height="96" fill="#000" fillOpacity="0" />
                <circle cx={x} cy="214" r="8" fill={up ? '#ffd36a' : '#3a2a20'} stroke="#120a06" />
                {up ? <circle cx={x} cy="214" r="14" fill="#ffd36a" opacity=".3" /> : null}
                <rect x={x - 4} y="232" width="8" height="56" rx="4" fill="#120a06" />
                <rect x={x - 10} y={up ? 232 : 266} width="20" height="20" rx="5" fill="#c9a24a" stroke="#6a4a10" style={{ transition: 'y .15s' }} />
              </Hot>
            ); })}
            <Hot label="문 손잡이" onClick={pull}>
              <rect x="236" y="150" width="30" height="80" fill="#000" fillOpacity="0" />
              <rect x="244" y="160" width="12" height="56" rx="6" fill="#c9a24a" stroke="#6a4a10" strokeWidth="1.4" />
            </Hot>
          </Box3>
          {exit && <rect x="40" y="10" width="220" height="330" fill="#ffe6a8" opacity=".35" />}
          <Vig />
        </Z>
      </Shake>
      <Btn label="문 열기" onClick={pull} c="#8a2a1a" w={150} dis={exit}>문 열기</Btn>
    </Col>
  );
}

// ═══════════════ 2방 ═══════════════
// 메뉴 칠판 + 꽂힌 코스 카드
export function T2Menu({ api }) {
  return (
    <Col>
      <Z>
        <R2 fy={330} />
        <Ground cx={150} cy={360} rx={120} ry={12} />
        <path d="M70 360 L100 40 M230 360 L200 40" stroke="#5a3420" strokeWidth="10" />
        <Box3 x={50} y={40} w={200} h={250} d={10} c="#2a1a10" tex="wood">
          <rect x="62" y="52" width="176" height="226" fill="#1e2a24" />
          <T x={150} y={90} s={26} c="#f2ead8" f={kidFont}>오늘의 코스</T>
          {[0, 1, 2, 3].map((i) => <path key={i} d={`M80 ${120 + i * 30} q40 -6 ${80 + (i % 2) * 30} 0`} stroke="#f2ead8" strokeOpacity=".35" strokeWidth="5" fill="none" />)}
          <T x={150} y={258} s={16} c="#f2ead8" o={0.5} f={kidFont}>막차 손님만</T>
        </Box3>
        <Item id="t2_menu" x={196} y={222} s={60} api={api} />
        <Vig />
      </Z>
    </Col>
  );
}

// 식탁: 접시 덮개를 하나씩 들어 본다
export function T2Table({ api }) {
  const [up, setUp] = useState([false, false, false, false]);
  useSeen(api, 't2.seenCloche', up.some(Boolean));
  const busy = useBusy();
  const lift = (i) => { if (!busy(250)) return; buzz('tap'); setUp((a) => a.map((v, j) => (j === i ? !v : v))); };
  return (
    <Col>
      <Z>
        <R2 fy={200} />
        <Ground cx={150} cy={372} rx={150} ry={12} />
        <Box3 x={6} y={250} w={288} h={120} d={70} c="#f2ead8" tex="cloth" grime={false} />
        <path d="M6 300 q36 12 72 0 t72 0 t72 0 t72 0" stroke="#c9a24a" strokeWidth="3" fill="none" />
        {CLOCHE.map((k, i) => { const x = 48 + i * 68, y = 236; return (
          <g key={k.c}>
            <Dish id={k.dish} x={x} y={y} s={1.35} />
            <Hot label={`${i + 1}번 접시 덮개`} onClick={() => lift(i)}>
              <rect x={x - 32} y={y - 80} width="64" height="90" fill="#000" fillOpacity="0" />
              <g transform={up[i] ? `translate(0 -84) rotate(${i % 2 ? 10 : -10} ${x} ${y})` : undefined} style={{ transition: 'transform .25s' }}>
                <path d={`M${x - 27} ${y + 2} q0 -36 27 -36 q27 0 27 36z`} fill={k.fill} stroke="#1a0e0a" strokeWidth="1.4" />
                <path d={`M${x - 18} ${y - 10} q4 -14 16 -18`} stroke="#fff" strokeOpacity=".5" strokeWidth="3" fill="none" />
                <circle cx={x} cy={y - 36} r="5" fill="#c9a24a" stroke="#6a4a10" />
                <rect x={x - 29} y={y} width="58" height="4" rx="2" fill="#c9a24a" />
              </g>
            </Hot>
          </g>
        ); })}
        <Vig />
      </Z>
    </Col>
  );
}

// 배식 승강기: 색 단추 넷을 순서대로 누르고 [올리기] → 쟁반이 올라오고 은 열쇠
export function T2Lift({ api }) {
  const open = api.flag('t2.lift');
  const [seq, setSeq] = useState([]);
  const [rat, rattle] = useRattle();
  const busy = useBusy();
  const press = (c) => { if (open || seq.length >= 4) return; buzz('tap', 'tick'); setSeq([...seq, c]); };
  const pull = () => {
    if (open || !busy(400)) return;
    if (api.check('t2.lift', seq.join(','))) { api.set('t2.lift'); won(api); sfx('chime'); } else { setSeq([]); rattle(); }
  };
  return (
    <Col>
      <Shake n={rat}>
        <Z>
          <R2 fy={360} />
          <Box3 x={30} y={40} w={170} h={220} d={12} c="#c9a24a" tex="brush" wear={false}>
            <rect x="44" y="54" width="142" height="192" fill="#120a08" />
            {open ? (
              <g>
                <rect x="50" y="200" width="130" height="10" fill="#c9ced4" stroke="#6a7480" />
                <Item id="t2_key" x={115} y={180} s={54} api={api} />
              </g>
            ) : Array.from({ length: 9 }, (_, i) => <rect key={i} x="44" y={54 + i * 21.3} width="142" height="20" fill="#8a8e94" stroke="#5a5e64" />)}
          </Box3>
          <Box3 x={216} y={70} w={60} h={180} d={8} c="#5a3420" tex="wood">
            <rect x="228" y="80" width="36" height="16" rx="2" fill="#0c1a10" />
            {[0, 1, 2, 3].map((i) => <circle key={i} cx={234 + i * 8} cy="88" r="2.8" fill={open ? '#7dff9a' : i < seq.length ? CLOCHE.find((k) => k.c === seq[i]).fill : '#1a2a1e'} />)}
            {CLOCHE.map((k, i) => (
              <Hot key={k.c} label={`${i + 1}번 단추`} onClick={() => press(k.c)}>
                <rect x="218" y={104 + i * 36} width="56" height="36" fill="#000" fillOpacity="0" />
                <circle cx="246" cy={124 + i * 36} r="14" fill="#2a1a10" />
                <circle cx="246" cy={122 + i * 36} r="13" fill={k.fill} stroke="#1a0e0a" />
                <ellipse cx="243" cy={117 + i * 36} rx="4" ry="2.4" fill="#fff" opacity=".45" />
              </Hot>
            ))}
          </Box3>
          <Vig />
        </Z>
      </Shake>
      {!open && (
        <div style={{ display: 'flex', gap: 12 }}>
          <Btn label="누른 단추 지우기" onClick={() => { buzz('tap', 'tick'); setSeq([]); }} dis={!seq.length}>지우기</Btn>
          <Btn label="승강기 올리기" onClick={pull} c="#8a2a1a" w={130}>올리기</Btn>
        </div>
      )}
    </Col>
  );
}

// 유리 찬장: 은 열쇠로 아래 칸을 연다 → 성냥
export function T2Cabinet({ api }) {
  const open = api.flag('t2.cabinet');
  const [rat, rattle] = useRattle();
  const [clink, setClink] = useState(0);
  const unlock = () => { if (open) return; if (api.useSel('t2_key')) { api.take('t2_key'); api.set('t2.cabinet'); won(api); } else rattle(); };
  return (
    <Col>
      <Shake n={rat}>
        <Z>
          <R2 fy={350} />
          <Ground cx={150} cy={356} rx={130} ry={12} />
          <Box3 x={30} y={20} w={240} h={330} d={26} c="#5a3420" tex="wood">
            <Hot label="찬장 유리" onClick={() => { buzz('tap'); setClink((v) => v + 1); }}>
              <rect x="44" y="34" width="212" height="170" rx="4" fill="#0e1418" />
              {[94, 150].map((y) => <rect key={y} x="46" y={y} width="208" height="5" fill="#7a5a3c" />)}
              <g key={clink} style={{ animation: clink && !api.reduce ? 'escShake .4s' : undefined }}>
                {[[64, '#6a2a3a'], [90, '#2a5a3a'], [116, '#c9a24a'], [200, '#6a2a3a']].map(([x, c]) => <g key={x}><rect x={x} y="50" width="16" height="40" rx="4" fill={c} /><rect x={x + 5} y="40" width="6" height="12" fill={c} /></g>)}
                {[90, 140, 190].map((x) => <ellipse key={x} cx={x} cy="140" rx="20" ry="7" fill="#d8dde4" stroke="#8a929a" />)}
                {[90, 150, 210].map((x) => <path key={x} d={`M${x - 10} 196 q10 -40 20 0z`} fill="#c8e0f0" opacity=".6" />)}
              </g>
              <path d="M150 34 v170" stroke="#5a3420" strokeWidth="5" />
              <rect x="44" y="34" width="212" height="170" rx="4" fill="url(#zk-glass)" />
            </Hot>
            {open ? (
              <g>
                <rect x="44" y="222" width="212" height="114" fill="#1a0e08" />
                <Item id="t2_match" x={150} y={290} s={58} api={api} />
              </g>
            ) : (
              <g>
                <rect x="44" y="222" width="212" height="114" fill="#4a2a18" stroke="#2a1a10" strokeWidth="2" />
                <path d="M150 222 v114" stroke="#2a1a10" strokeWidth="3" />
                <Hot label="자물쇠" onClick={unlock}>
                  <rect x="122" y="250" width="56" height="60" fill="#000" fillOpacity="0" />
                  <rect x="136" y="260" width="28" height="36" rx="5" fill="#d8dde4" stroke="#6a7480" strokeWidth="1.6" />
                  <circle cx="150" cy="274" r="4" fill="#1a1410" /><path d="M150 276 v10" stroke="#1a1410" strokeWidth="3" />
                </Hot>
              </g>
            )}
          </Box3>
          <Vig />
        </Z>
      </Shake>
    </Col>
  );
}

// 무쇠 난로: 성냥으로 불을 붙인다
export function T2Stove({ api }) {
  const warm = api.flag('t2.warm');
  const [rat, rattle] = useRattle();
  const light = () => { if (warm) return; if (api.useSel('t2_match')) { api.take('t2_match'); api.set('t2.warm'); sfx('fire'); won(api); } else rattle(); };
  return (
    <Col>
      <Shake n={rat}>
        <Z>
          <R2 fy={330} />
          <rect x="124" y="-40" width="52" height="120" fill="#1e1e20" />
          <rect x="124" y="-40" width="52" height="120" fill="url(#zk-metal)" />
          <Ground cx={150} cy={350} rx={130} ry={14} />
          {warm && <circle cx="150" cy="230" r="170" fill="#ffb85a" opacity=".2" />}
          <Box3 x={40} y={80} w={220} h={260} d={30} c="#2a2a2c" tex="brush">
            <rect x="50" y="88" width="200" height="14" fill="#3a3a3c" />
            <Hot label="난로 아궁이" onClick={light}>
              <rect x="80" y="150" width="140" height="110" rx="8" fill={warm ? '#ff8a2a' : '#0e0e0e'} stroke="#555" strokeWidth="3" />
              {warm ? (
                <g>
                  <path d="M96 254 q20 -70 40 -30 q14 -70 34 -10 q16 -50 34 40z" fill="#ffd36a">{!api.reduce && <animate attributeName="opacity" values="1;.7;1" dur=".6s" repeatCount="indefinite" />}</path>
                  <path d="M120 254 q14 -40 28 -16 q10 -30 22 16z" fill="#fff4c0" />
                </g>
              ) : <g>{[100, 130, 160, 190].map((x) => <ellipse key={x} cx={x} cy="250" rx="14" ry="5" fill="#3a3a3a" />)}</g>}
              {[110, 140, 170, 200].map((x) => <path key={x} d={`M${x} 150 v110`} stroke="#3a3a3c" strokeWidth="4" />)}
            </Hot>
            <rect x="60" y="300" width="180" height="20" fill="#141414" />
          </Box3>
          <Vig />
        </Z>
      </Shake>
    </Col>
  );
}

// 의자 위 신문
export function T2News({ api }) {
  return (
    <Col>
      <Z>
        <R2 fy={250} />
        <Ground cx={150} cy={360} rx={120} ry={12} />
        <Box3 x={60} y={100} w={196} h={140} d={14} c="#5a3420" tex="wood" />
        <rect x="76" y="116" width="164" height="110" rx="10" fill="#6a2a30" />
        <rect x="76" y="116" width="164" height="110" rx="10" fill="url(#zk-cloth)" opacity=".5" />
        <Box3 x={50} y={240} w={210} h={40} d={60} c="#6a2a30" tex="cloth" />
        <Box3 x={60} y={280} w={20} h={80} d={10} c="#3a2414" tex="wood" />
        <Box3 x={226} y={280} w={20} h={80} d={10} c="#3a2414" tex="wood" />
        <Item id="t2_news" x={136} y={208} s={70} api={api} />
        <Vig />
      </Z>
    </Col>
  );
}

// 얼어붙은 문: 난로가 데워지면 얼음이 녹는다
export function T2Door({ api }) {
  const warm = api.flag('t2.warm'), exit = api.flag('t2.exit');
  const [rat, rattle] = useRattle();
  const busy = useBusy();
  const pull = () => { if (exit || !busy(500)) return; if (warm) { won(api); setTimeout(() => api.set('t2.exit'), 500); } else rattle(); };
  return (
    <Col>
      <Shake n={rat}>
        <Z>
          <R2 fy={350} />
          <Box3 x={50} y={10} w={200} h={330} d={12} c="#5a3a24" tex="woodv">
            <rect x="72" y="30" width="156" height="110" rx="6" fill="#0c1424" stroke="#c9a24a" strokeWidth="3" />
            <rect x="72" y="30" width="156" height="110" rx="6" fill="url(#zk-glass)" />
            <Hot label="문 손잡이" onClick={pull}>
              <rect x="190" y="170" width="56" height="70" fill="#000" fillOpacity="0" />
              <circle cx="218" cy="206" r="12" fill="#c9a24a" stroke="#6a4a10" strokeWidth="2" />
            </Hot>
            {!warm && (
              <g pointerEvents="none">
                <rect x="44" y="4" width="212" height="342" fill="#e0f0ff" opacity=".55" />
                {Array.from({ length: 10 }, (_, i) => <path key={i} d={`M${48 + i * 21} 4 l6 ${22 + (i % 3) * 16} l6 -${22 + (i % 3) * 16}z`} fill="#f4faff" />)}
                <path d="M70 250 l30 -30 l16 20 l30 -40 l24 30" stroke="#fff" strokeWidth="3" fill="none" />
                <path d="M120 80 l20 20 m10 -30 l-30 50" stroke="#fff" strokeWidth="2" opacity=".8" />
              </g>
            )}
            {warm && !exit && <g>{[90, 150, 210].map((x) => <path key={x} d={`M${x} 14 v${16 + (x % 3) * 6}`} stroke="#bfe0ff" strokeWidth="3" opacity=".8" />)}</g>}
          </Box3>
          {exit && <rect x="50" y="10" width="200" height="330" fill="#ffe6a8" opacity=".35" />}
          <Vig />
        </Z>
      </Shake>
    </Col>
  );
}

// ═══════════════ 3방 ═══════════════
// 못에 걸린 기관사 수첩
export function T3Log({ api }) {
  return (
    <Col>
      <Z>
        <R3 fy={360} />
        <circle cx="150" cy="70" r="6" fill="#888" stroke="#333" />
        <path d="M150 70 l-40 60 M150 70 l40 60" stroke="#6a6a6a" strokeWidth="2" />
        {api.has('t3_log') ? <rect x="100" y="130" width="100" height="140" fill="#000" opacity=".25" /> : <Item id="t3_log" x={150} y={200} s={130} api={api} />}
        <Vig />
      </Z>
    </Col>
  );
}

// 압력계 셋 + 밸브 셋: 밸브 하나가 바늘 두 개를 움직인다(눈금 다섯이 한 바퀴라 바늘은 늘 앞으로 돈다). 셋 다 초록 칸이면 끝.
// 돌린 상태는 바로 저장 — 닫았다 열어도 그대로
export function T3Gauges({ api }) {
  const ok = api.flag('t3.valve');
  const [g, setG] = useState(() => (api.val('t3.gs') ? String(api.val('t3.gs')).split(',').map(Number) : GAUGE0));
  const [spin, setSpin] = useState([0, 0, 0]);
  const [rot, setRot] = useState(g);   // 바늘이 지금까지 돈 칸(계속 늘어난다 — 뒤로 안 튄다)
  const turn = (i) => {
    if (ok) return;
    buzz('tap', 'tick');
    setSpin((a) => a.map((v, j) => (j === i ? v + 1 : v)));
    const n = g.map((v, j) => (VALVES[i].includes(j) ? (v + 1) % 5 : v));
    setG(n); setRot((a) => a.map((v, j) => (VALVES[i].includes(j) ? v + 1 : v)));
    api.set('t3.gs', n.join(','));
    if (api.check('t3.valve', n.join(','))) { api.set('t3.valve'); setTimeout(() => { sfx('hum'); won(api); }, 200); }
  };
  return (
    <Col>
      <Z>
        <R3 fy={380} />
        <Box3 x={14} y={30} w={272} h={320} d={14} c="#2e3430" tex="brush">
          {[0, 1, 2].map((k) => { const x = 60 + k * 90, y = 110, a = (rot[k] - 2) * 72; return (
            <g key={k}>
              <circle cx={x} cy={y} r="40" fill="#c9a24a" stroke="#5a3a10" strokeWidth="2" />
              <circle cx={x} cy={y} r="33" fill="#f2ecdc" />
              {[0, 1, 2, 3, 4].map((t) => { const b = ((t - 2) * 72 * Math.PI) / 180; return <path key={t} d={`M${x + Math.sin(b) * 22} ${y - Math.cos(b) * 22} L${x + Math.sin(b) * 30} ${y - Math.cos(b) * 30}`} stroke={t === 2 ? '#2aa050' : '#2a2a2a'} strokeWidth={t === 2 ? 6 : 2.4} />; })}
              <path d={`M${x} ${y + 7} V${y - 26}`} stroke="#c2392f" strokeWidth="3" strokeLinecap="round" style={{ transform: `rotate(${a}deg)`, transformOrigin: `${x}px ${y}px`, transition: api.reduce ? undefined : 'transform .25s' }} />
              <circle cx={x} cy={y} r="4" fill="#1a1410" />
              <path d={`M${x} ${y + 40} V200`} stroke="#5a625c" strokeWidth="8" />
            </g>
          ); })}
          <path d="M40 200 H260" stroke="#5a625c" strokeWidth="10" />
          {[0, 1, 2].map((i) => { const x = 60 + i * 90, y = 270; return (
            <Hot key={i} label={`${i + 1}번 밸브`} onClick={() => turn(i)}>
              <circle cx={x} cy={y} r="40" fill="#000" fillOpacity="0" />
              <path d={`M${x} 205 V${y}`} stroke="#5a625c" strokeWidth="8" />
              <g transform={`rotate(${spin[i] * 60} ${x} ${y})`} style={{ transition: 'transform .3s' }}>
                <circle cx={x} cy={y} r="30" fill="none" stroke="#c2392f" strokeWidth="8" />
                {[0, 60, 120].map((d) => <path key={d} d={`M${x + Math.cos((d * Math.PI) / 180) * 30} ${y + Math.sin((d * Math.PI) / 180) * 30} L${x - Math.cos((d * Math.PI) / 180) * 30} ${y - Math.sin((d * Math.PI) / 180) * 30}`} stroke="#c2392f" strokeWidth="5" />)}
                <circle cx={x} cy={y} r="8" fill="#7a1a1a" />
              </g>
            </Hot>
          ); })}
        </Box3>
        <Vig />
      </Z>
    </Col>
  );
}

// 화실: 문을 열면 불길이 화륵(세 번째엔 불 속에 등불)
export function T3Firebox({ api }) {
  const [open, setOpen] = useState(false), [n, setN] = useState(0);
  const busy = useBusy();
  const tap = () => { if (!busy(500)) return; const o = !open; setOpen(o); buzz('tap'); if (o) { sfx('fire'); const v = n + 1; setN(v); if (v === 3) api.scare(); } };
  return (
    <Col>
      <Z>
        <R3 fy={380} />
        <circle cx="150" cy="170" r="170" fill="#2e3430" />
        <Hot label="화실 문" onClick={tap}>
          <rect x="60" y="110" width="180" height="150" rx="10" fill="#120a06" stroke="#3a403c" strokeWidth="6" />
          <rect x="70" y="120" width="160" height="130" rx="6" fill="#ff8a2a" />
          <path d="M80 248 q20 -90 44 -30 q16 -90 40 -20 q18 -60 40 50z" fill="#ffd36a">{!api.reduce && <animate attributeName="opacity" values="1;.7;1" dur=".5s" repeatCount="indefinite" />}</path>
          {open && n >= 3 && <svg x="110" y="120" width="80" height="130" viewBox="0 0 100 200" opacity=".7"><Conductor red reduce={api.reduce} /></svg>}
          {open ? (
            <g>
              <path d="M70 120 L28 100 V270 L70 250z" fill="#3a403c" stroke="#121614" strokeWidth="2" />
              <path d="M70 120 L28 100 V270 L70 250z" fill="url(#zk-side)" />
              <circle cx="40" cy="185" r="6" fill="#c9a24a" stroke="#6a4a10" strokeWidth="1.4" />
            </g>
          ) : (
            <g>
              <rect x="70" y="120" width="160" height="130" rx="6" fill="#3a403c" stroke="#121614" strokeWidth="2" />
              <rect x="70" y="120" width="160" height="130" rx="6" fill="url(#zk-brush)" />
              {Array.from({ length: 6 }, (_, i) => <path key={i} d={`M${130 + i * 14} 132 v106`} stroke="#121614" strokeWidth="5" />)}
              <circle cx="96" cy="185" r="10" fill="#c9a24a" stroke="#6a4a10" strokeWidth="2" />
            </g>
          )}
        </Hot>
        {open && <circle cx="150" cy="190" r="160" fill="#ffb85a" opacity=".2" pointerEvents="none" />}
        <Vig />
      </Z>
    </Col>
  );
}

// 석탄 더미: 삽질 세 번이면 브레이크 손잡이가 나온다
export function T3Coal({ api }) {
  const dug = Number(api.val('t3.dig') ?? 0);
  const busy = useBusy();
  const dig = () => { if (dug >= 3 || !busy(400)) return; buzz('tap'); api.set('t3.dig', dug + 1); };
  const hgt = 150 - dug * 30;
  return (
    <Col>
      <Z>
        <R3 fy={200} />
        <Hot label="석탄 더미" onClick={dig}>
          <path d={`M-20 370 q60 -${hgt + 40} 170 -${hgt + 70} q120 30 170 ${hgt + 70}z`} fill="#141414" />
          {Array.from({ length: 48 }, (_, i) => { const t = (i % 16) / 15, row = Math.floor(i / 16), x = -10 + t * 320, y = 366 - Math.sin(t * Math.PI) * (hgt + 60) * (1 - row * 0.3) + row * 20; return <path key={i} d={`M${x} ${y} l10 -7 l12 4 l-2 11 l-14 3z`} fill={i % 5 ? '#262626' : '#3c3c3c'} />; })}
        </Hot>
        {dug >= 3 && <Item id="t3_handle" x={150} y={300} s={70} api={api} />}
        <g transform={`rotate(${dug % 2 ? -12 : 8} 240 260)`} style={{ transition: 'transform .2s' }} pointerEvents="none">
          <path d="M210 330 L276 160" stroke="#6a4a2a" strokeWidth="9" strokeLinecap="round" />
          <path d="M186 352 l28 -40 l26 12 l-22 40z" fill="#5a5e62" stroke="#222" strokeWidth="2" />
        </g>
        <Vig />
      </Z>
    </Col>
  );
}

// 노선도: 갈림길 손잡이 넷(왼쪽/오른쪽) → [전환]으로 판정. 갈라진 길은 다시 만나서, 지도 모양만으로는 어느 쪽인지 알 수 없다
const MAPICON = {
  pine: (x, y) => <path d={`M${x} ${y - 14} l10 14 h-6 l8 12 h-24 l8 -12 h-6z`} fill="#2a6a3a" stroke="#123" />,
  star: (x, y) => <path d={`M${x} ${y - 12} l3.6 7.6 l8.4 .8 l-6.4 5.6 l2 8.2 l-7.6 -4.4 l-7.6 4.4 l2 -8.2 l-6.4 -5.6 l8.4 -.8z`} fill="#e8c040" stroke="#6a5010" />,
  snow: (x, y) => <g><circle cx={x} cy={y + 4} r="8" fill="#fff" stroke="#8aa" /><circle cx={x} cy={y - 8} r="5.6" fill="#fff" stroke="#8aa" /></g>,
  moon: (x, y) => <path d={`M${x + 3} ${y - 11} a11 11 0 1 0 8 18 a12 12 0 0 1 -8 -18z`} fill="#e0a820" stroke="#6a5010" />,
  home: (x, y) => <g><path d={`M${x - 12} ${y} l12 -12 l12 12z`} fill="#c2392f" stroke="#5a1410" /><rect x={x - 9} y={y} width="18" height="12" fill="#e8d8b0" stroke="#5a4a30" /><rect x={x - 3} y={y + 4} width="6" height="8" fill="#ffd36a" /></g>,
  flower: (x, y) => <g><path d={`M${x} ${y} v13 M${x} ${y + 9} q6 -1 7 -6`} stroke="#2a8a3a" strokeWidth="2.4" fill="none" />{[0, 72, 144, 216, 288].map((d) => <circle key={d} cx={x + Math.sin((d * Math.PI) / 180) * 5.4} cy={y - 4 - Math.cos((d * Math.PI) / 180) * 5.4} r="4" fill="#f08ab8" stroke="#a03a68" strokeWidth=".8" />)}<circle cx={x} cy={y - 4} r="3" fill="#f2c840" /></g>,
  sun: (x, y) => <g>{[0, 45, 90, 135].map((d) => <path key={d} d={`M${x - 13} ${y} H${x + 13}`} stroke="#e07a20" strokeWidth="2.6" transform={`rotate(${d} ${x} ${y})`} />)}<circle cx={x} cy={y} r="7.6" fill="#f29a30" stroke="#8a4210" /></g>,
  galaxy: (x, y) => <g><circle cx={x} cy={y} r="11" fill="#2a2458" /><path d={`M${x - 10} ${y + 2} q10 -10 20 -2 q-10 8 -20 2z`} fill="#b8a8f0" opacity=".7" /><circle cx={x} cy={y} r="2" fill="#fff" /></g>,
};
export function T3Map({ api }) {
  const done = api.flag('t3.route');
  const [lv, setLv] = useState(() => { const a = String(api.val('t3.rs') ?? '').split(','); return a.length === ROUTE.length ? a : ROUTE.map(() => 'L'); });
  const [rat, rattle] = useRattle();
  const busy = useBusy();
  const flip = (i) => { if (done) return; buzz('tap', 'tick'); setLv((a) => a.map((v, j) => (j === i ? (v === 'L' ? 'R' : 'L') : v))); };
  const pull = () => { if (done || !busy(500)) return; if (api.check('t3.route', lv.join(','))) { api.set('t3.rs', lv.join(',')); api.set('t3.route'); won(api); } else rattle(); };
  // 갈림길 i의 높이(아래에서 위로). 왼쪽 길은 x 92, 오른쪽 길은 x 208로 벌어졌다가 다음 갈림길에서 만난다. 마지막만 끝에서 갈린 채 끝난다
  const JY = [252, 194, 136, 78], last = ROUTE.length - 1;
  const seg = (i, side) => {
    const x = side === 'L' ? 92 : 208, y = JY[i], on = lv[i] === side;
    return <path key={`${i}${side}`} d={i === last ? `M150 ${y} L${x} ${y - 28}` : `M150 ${y} L${x} ${y - 22} V${y - 36} L150 ${y - 58}`} fill="none" stroke={on ? (done ? '#c2392f' : '#2a2a2a') : '#a09478'} strokeWidth={on ? 8 : 3.4} strokeLinecap="round" strokeLinejoin="round" />;
  };
  return (
    <Col>
      <Shake n={rat}>
        <Z vb="0 0 300 300" h="46vh">
          <R3 fy={300} />
          <Box3 x={20} y={10} w={260} h={280} d={10} c="#c9a24a" tex="brush" wear={false}>
            <rect x="30" y="20" width="240" height="260" fill="#e8dcbc" />
            <rect x="30" y="20" width="240" height="260" fill="url(#zk-paper)" />
            {ROUTE.map((r, i) => [seg(i, lv[i] === 'L' ? 'R' : 'L'), seg(i, lv[i])])}
            <path d="M150 270 V252" stroke={done ? '#c2392f' : '#2a2a2a'} strokeWidth="8" strokeLinecap="round" />
            {ROUTE.map((r, i) => <g key={i}>{MAPICON[r.L](i === last ? 76 : 62, JY[i] - (i === last ? 34 : 29))}{MAPICON[r.R](i === last ? 224 : 238, JY[i] - (i === last ? 34 : 29))}</g>)}
            {JY.map((y, i) => <g key={i}><circle cx="150" cy={y} r="11" fill="#2a2a2a" /><text x="150" y={y + 4.6} fontSize="13" textAnchor="middle" fill="#fff" fontWeight="700">{i + 1}</text></g>)}
            <rect x="136" y="266" width="28" height="12" fill="#2c4a7a" />
          </Box3>
          <Vig />
        </Z>
      </Shake>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        {lv.map((v, i) => (
          <Btn key={i} label={`${i + 1}번 갈림길 ${v === 'L' ? '왼쪽' : '오른쪽'}`} onClick={() => flip(i)} w={74} dis={done}>{i + 1} {v === 'L' ? '◀' : '▶'}</Btn>
        ))}
      </div>
      <Btn label="선로 전환" onClick={pull} c="#8a2a1a" w={150} dis={done}>전환</Btn>
    </Col>
  );
}

// 브레이크: 손잡이를 끼우고 당긴다(압력이 맞고 선로가 집 쪽이어야)
export function T3Brake({ api }) {
  const has = api.flag('t3.handle'), exit = api.flag('t3.exit');
  const [rat, rattle] = useRattle();
  const busy = useBusy();
  const tap = () => {
    if (exit || !busy(600)) return;
    if (!has) { if (api.useSel('t3_handle')) { api.take('t3_handle'); api.set('t3.handle'); buzz('good'); } else rattle(); return; }
    if (!api.flag('t3.valve') || !api.flag('t3.route')) { rattle(); return; }
    sfx('screech'); won(api); setTimeout(() => api.set('t3.exit'), 900);
  };
  return (
    <Col>
      <Shake n={rat}>
        <Z>
          <R3 fy={300} />
          <Ground cx={150} cy={356} rx={110} ry={14} />
          <Box3 x={80} y={220} w={140} h={130} d={30} c="#3a4440" tex="brush">
            <rect x="94" y="236" width="112" height="30" rx="4" fill="#c2392f" />
            <T x={150} y={258} s={18} c="#fff" w={900}>BRAKE</T>
            {[0, 1, 2].map((i) => { const x = 110 + i * 40; return (
              <g key={i}>
                <circle cx={x} cy="290" r="9" fill={[api.flag('t3.valve'), api.flag('t3.route'), has][i] ? '#3ac860' : '#3a1a14'} stroke="#121614" strokeWidth="2" />
                <g stroke="#d8dcd4" strokeWidth="2.4" fill="none" strokeLinecap="round">
                  {i === 0 && <g><circle cx={x} cy="320" r="10" /><path d={`M${x} 320 l5 -5`} /></g>}
                  {i === 1 && <path d={`M${x} 331 v-9 l-8 -11 M${x} 322 l8 -11`} />}
                  {i === 2 && <g><path d={`M${x} 331 v-10`} /><rect x={x - 4} y="309" width="8" height="12" rx="3" fill="#d8dcd4" /></g>}
                </g>
              </g>
            ); })}
          </Box3>
          <Hot label="브레이크 손잡이" onClick={tap}>
            <rect x="110" y="20" width="110" height="210" fill="#000" fillOpacity="0" />
            <g transform={`rotate(${exit ? 38 : -14} 150 224)`} style={{ transition: 'transform .9s cubic-bezier(.5,0,.3,1.4)' }}>
              <rect x="142" y="70" width="16" height="156" rx="5" fill="#7a7e84" stroke="#2a2e32" strokeWidth="2" />
              <rect x="142" y="70" width="16" height="156" rx="5" fill="url(#zk-metal)" />
              {has ? <rect x="132" y="28" width="36" height="56" rx="10" fill="#c2392f" stroke="#5a1410" strokeWidth="2" /> : <rect x="140" y="56" width="20" height="18" rx="3" fill="#1a1a1a" />}
            </g>
          </Hot>
          <Vig />
        </Z>
      </Shake>
    </Col>
  );
}

// 기적 줄: 당기면 뿌우
export function T3Whistle({ api }) {
  const [n, setN] = useState(0);
  const busy = useBusy();
  const pull = () => { if (!busy(1200)) return; setN((v) => v + 1); sfx('whistle'); buzz('tap', 'tap'); };
  return (
    <Col>
      <Z>
        <R3 fy={380} />
        <Cyl cx={150} y={-10} rx={40} h={70} c="#c9a24a" />
        {n > 0 && !api.reduce && <g key={n}>{[0, 1, 2].map((i) => <circle key={i} cx={150 + (i - 1) * 30} cy={10} r="20" fill="#eee" opacity=".5"><animate attributeName="cy" values="20;-60" dur="1.2s" fill="freeze" /><animate attributeName="opacity" values=".6;0" dur="1.2s" fill="freeze" /></circle>)}</g>}
        <Hot label="기적 줄" onClick={pull}>
          <rect x="110" y="60" width="80" height="300" fill="#000" fillOpacity="0" />
          <g key={n} style={{ animation: n && !api.reduce ? 'escShake .5s' : undefined }}>
            <path d={`M150 60 V${n % 2 ? 300 : 270}`} stroke="#c9b89a" strokeWidth="6" style={{ transition: 'd .2s' }} />
            <rect x="136" y={n % 2 ? 296 : 266} width="28" height="56" rx="14" fill="#8a2a1a" stroke="#3a0a04" strokeWidth="2" />
          </g>
        </Hot>
        <Vig />
      </Z>
    </Col>
  );
}

// 옆문: 두드리면 밖에서 똑같이 두드린다(차장). 브레이크를 당기기 전엔 안 열린다
export function T3Door({ api }) {
  const exit = api.flag('t3.exit');
  const [n, setN] = useState(0), [rat, rattle] = useRattle();
  const busy = useBusy();
  useEffect(() => { if (n === 2) { const t = setTimeout(() => api.scare(), 700); return () => clearTimeout(t); } return undefined; }, [n]);   // eslint-disable-line react-hooks/exhaustive-deps
  const tap = () => { if (exit || !busy(900)) return; setN((v) => v + 1); rattle(); setTimeout(() => sfx('knock'), 350); };
  return (
    <Col>
      <Shake n={rat}>
        <Z>
          <R3 fy={350} />
          <Box3 x={50} y={10} w={200} h={330} d={14} c={exit ? '#ffe6a8' : '#3a4440'} tex="brush">
            <Hot label="옆문" onClick={tap}>
              <rect x="74" y="34" width="152" height="130" rx="10" fill="#0c1424" stroke="#121614" strokeWidth="4" />
              <Snow x={74} y={34} w={152} h={130} n={16} reduce={api.reduce} />
              {n >= 1 && !exit && <svg x="110" y="40" width="80" height="160" viewBox="0 0 100 200" opacity={n >= 2 ? 0.85 : 0.45}><Conductor red={n >= 2} reduce={api.reduce} /></svg>}
              <rect x="74" y="34" width="152" height="130" rx="10" fill="url(#zk-glass)" />
              <rect x="200" y="200" width="16" height="60" rx="6" fill="#c9a24a" stroke="#6a4a10" strokeWidth="2" />
              {[70, 230].map((x) => [30, 180, 320].map((y) => <circle key={`${x}${y}`} cx={x} cy={y} r="4" fill="#6a726c" />))}
            </Hot>
          </Box3>
          <Vig />
        </Z>
      </Shake>
    </Col>
  );
}

