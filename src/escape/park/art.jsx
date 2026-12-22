// 부리부리랜드 작은 그림(2026-12-19) — 마스코트 랜디(방·힌트·시간 종료·깜짝), 놀이기구 그림표, 가방 물건 아이콘, 벽 뱃지.
// 크기·위치는 SVG 좌표로 직접(transform: scale로 자리 잡지 않음).
import { memo } from 'react';
import { RIDES, MANE } from './data';

// ── 랜디: 낡은 분홍 토끼 탈(한쪽 귀는 찢겨 솜이 비어져 나옴, 단추 눈 하나는 실에 매달림, 꿰맨 웃음) ──
// viewBox 0 0 100 200. look = 눈동자 방향(-1~1), red = 눈 붉게, wave = 한 손 흔들기, body = 몸까지(false면 머리만)
export function Randy({ look = 0, red = false, wave = false, body = true, empty = false, reduce }) {
  const pk = '#e3a0b6', pkD = '#b56f88', pkL = '#f6cbd8', eye = red ? '#ff2a2a' : '#0d0a0c';
  const lx = look * 1.6;
  return (
    <g>
      {body && (
        <g>
          {/* 발 */}
          <ellipse cx="34" cy="194" rx="15" ry="6" fill={pkD} /><ellipse cx="66" cy="194" rx="15" ry="6" fill={pkD} />
          {/* 다리·멜빵바지 */}
          <path d="M28 140 q-4 30 2 52 h18 l2 -40 l2 40 h18 q6 -22 2 -52z" fill="#4f6a9a" />
          <path d="M28 140 q-4 30 2 52 h18 l2 -40 l2 40 h18 q6 -22 2 -52z" fill="url(#pk-grime)" />
          <path d="M51 150 v42" stroke="#2f4266" strokeWidth="1.4" />
          {/* 몸통(털) */}
          <path d="M24 96 q-6 30 4 50 h44 q10 -20 4 -50 q-26 -12 -52 0z" fill={pk} />
          <ellipse cx="50" cy="124" rx="16" ry="20" fill={pkL} />
          <path d="M30 108 h40 v30 h-40z" fill="#4f6a9a" opacity=".95" /><path d="M34 98 l6 12 M66 98 l-6 12" stroke="#4f6a9a" strokeWidth="5" />
          <rect x="42" y="114" width="16" height="11" rx="2" fill="#3d5582" /><circle cx="38" cy="110" r="2.4" fill="#e8d27a" /><circle cx="62" cy="110" r="2.4" fill="#e8d27a" />
          {/* 얼룩 */}
          <ellipse cx="58" cy="132" rx="5" ry="3" fill="#6a2a2a" opacity=".45" /><ellipse cx="36" cy="150" rx="4" ry="6" fill="#3a2a2a" opacity=".3" />
          {/* 팔 */}
          <path d="M24 100 q-14 18 -10 42" stroke={pk} strokeWidth="12" strokeLinecap="round" fill="none" />
          <circle cx="14" cy="144" r="8" fill={pkL} />
          <g style={wave && !reduce ? { transformOrigin: '76px 100px', animation: 'pkWave 1.4s ease-in-out infinite' } : undefined}>
            <path d={wave ? 'M76 100 q16 -12 18 -34' : 'M76 100 q14 18 10 42'} stroke={pk} strokeWidth="12" strokeLinecap="round" fill="none" />
            <circle cx={wave ? 94 : 86} cy={wave ? 64 : 144} r="8" fill={pkL} />
          </g>
          {/* 나비넥타이 */}
          <path d="M50 96 l-12 -7 v14z M50 96 l12 -7 v14z" fill="#c22a3a" /><circle cx="50" cy="96" r="3" fill="#8a1a28" />
        </g>
      )}
      {/* 귀: 왼쪽은 서 있고, 오른쪽은 찢겨 꺾임 + 솜 */}
      <path d="M30 40 q-10 -34 2 -40 q12 4 8 40z" fill={pk} /><path d="M31 36 q-6 -26 2 -32 q6 4 4 32z" fill={pkL} />
      <path d="M66 36 q10 -18 30 -16 q-4 10 -24 22z" fill={pk} /><path d="M70 34 q10 -12 22 -12" stroke={pkL} strokeWidth="4" fill="none" />
      <g fill="#f3efe6"><circle cx="66" cy="38" r="4" /><circle cx="71" cy="35" r="3" /><circle cx="63" cy="34" r="2.6" /></g>
      <path d="M62 36 l4 3 l3 -4 l3 3" stroke="#5a3a3a" strokeWidth="1" fill="none" />
      {/* 머리 */}
      <ellipse cx="50" cy="62" rx="32" ry="30" fill={pk} />
      <ellipse cx="50" cy="62" rx="32" ry="30" fill="url(#pk-grime)" />
      <ellipse cx="38" cy="48" rx="14" ry="7" fill="#fff" opacity=".14" />
      <ellipse cx="50" cy="74" rx="18" ry="13" fill="#f7ecef" />
      {empty ? (
        <g><ellipse cx="38" cy="58" rx="7" ry="8" fill="#050304" /><ellipse cx="62" cy="58" rx="7" ry="8" fill="#050304" /><path d="M36 80 q14 6 28 0 q-14 10 -28 0z" fill="#050304" /></g>
      ) : (
        <g>
          {/* 단추 눈: 왼쪽은 제자리, 오른쪽은 실에 매달려 아래로 */}
          <circle cx="38" cy="56" r="6.4" fill={eye} /><circle cx={36.4 + lx} cy="54.4" r="1.6" fill="#fff" opacity=".8" />
          <path d="M35 53 l6 6 M41 53 l-6 6" stroke="#3a3a3a" strokeWidth=".8" opacity=".6" />
          <path d="M62 54 q2 6 0 12" stroke="#2a2a2a" strokeWidth=".9" fill="none" />
          <circle cx="62" cy="68" r="5.8" fill={eye} /><circle cx={60.6 + lx} cy="66.6" r="1.4" fill="#fff" opacity=".8" />
          {red && <g opacity=".7"><circle cx="38" cy="56" r="9" fill="#ff2a2a" opacity=".25" /><circle cx="62" cy="68" r="8" fill="#ff2a2a" opacity=".25" /></g>}
        </g>
      )}
      {/* 코·볼 */}
      <path d="M46 70 h8 l-4 4z" fill="#c25a7a" />
      <ellipse cx="26" cy="72" rx="5" ry="3" fill="#e07a98" opacity=".6" /><ellipse cx="74" cy="72" rx="5" ry="3" fill="#e07a98" opacity=".6" />
      {/* 꿰맨 웃음(귀까지) */}
      {!empty && <g>
        <path d="M28 78 q22 18 44 0" stroke="#3a0a14" strokeWidth="2.4" fill="none" />
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const t = (i + 0.5) / 8, x = 28 + 44 * t, y = 78 + 18 * 2 * t * (1 - t); return <path key={i} d={`M${x} ${y - 3.4} v6.8`} stroke="#3a0a14" strokeWidth="1.3" />; })}
      </g>}
      {/* 머리 꿰맨 자국·얼룩 */}
      <path d="M22 50 q6 -4 10 2" stroke="#8a4a5a" strokeWidth="1" fill="none" /><path d="M23 49 l2 3 M27 48 l1 3 M30 49 l0 3" stroke="#8a4a5a" strokeWidth=".8" />
      <ellipse cx="70" cy="84" rx="4" ry="2.4" fill="#5a2a2a" opacity=".4" />
    </g>
  );
}
// 랜디 그림 정의(무늬) — 랜디를 그리는 SVG마다 한 번
export const RandyDefs = () => (
  <defs>
    <pattern id="pk-grime" width="23" height="19" patternUnits="userSpaceOnUse">
      {[[3, 4, 1.2, 0.18], [14, 2, 0.8, 0.14], [19, 12, 1.6, 0.12], [7, 14, 0.9, 0.16], [11, 9, 0.6, 0.2]].map(([x, y, r, o], i) => <circle key={i} cx={x} cy={y} r={r} fill="#3a1a14" fillOpacity={o} />)}
    </pattern>
  </defs>
);

// 시간 종료에 다가오는 랜디(EscapeDialog ReaperScene이 theme.Reaper로 그림)
export function RandyBig() {
  return <svg viewBox="0 0 100 200" width="100%" height="100%" style={{ display: 'block', overflow: 'visible' }}><RandyDefs /><Randy red wave /></svg>;
}
// 힌트: 다음 물건 옆에 반투명한 랜디가 서서 손으로 가리킨다(viewBox 0 0 46 64, 왼쪽이 물건 쪽)
export function RandyHint() {
  return (
    <svg viewBox="0 0 46 64" width="100%" height="100%" style={{ display: 'block', overflow: 'visible' }}>
      <RandyDefs />
      <g transform="translate(46 2) scale(-0.31 0.31)"><Randy wave /></g>
    </svg>
  );
}
// 남은 시간 옆: 시간이 줄수록 다가오는 랜디 머리
export function RandyApproach({ stage = 0 }) {
  return (
    <svg viewBox="10 -2 80 96" width="100%" height="100%" style={{ display: 'block', overflow: 'visible' }}>
      <RandyDefs /><Randy body={false} red={stage >= 2} />
    </svg>
  );
}
// 깜짝(화면 가득 랜디 얼굴)
export function ScareFace() {
  return (
    <Box100>
      <rect x="-200" y="-200" width="500" height="500" fill="#000" opacity=".55" />
      <g transform="translate(-20 -10) scale(1.4)"><Randy body={false} red /></g>
    </Box100>
  );
}
const Box100 = ({ children }) => <svg viewBox="0 0 100 100" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" style={{ display: 'block' }}><RandyDefs />{children}</svg>;

// 가끔 스치는 그림자: 토끼 귀 실루엣
export function RandyGhost() {
  return <svg viewBox="0 0 60 120" width="100%" height="100%" preserveAspectRatio="none"><path d="M10 120 L13 52 q-2 -8 3 -12 q-6 -30 4 -38 q8 6 4 36 h12 q-2 -30 8 -36 q8 8 0 38 q6 4 3 12 L50 120z" fill="#000" /><circle cx="24" cy="50" r="3" fill="#fff" /><circle cx="36" cy="54" r="3" fill="#fff" /></svg>;
}

// ── 놀이기구 그림표(viewBox -12 -12 24 24, 선 그림) ──
export const RideIcon = memo(function RideIcon({ id, c = '#2a2a2a', w = 1.6 }) {
  const s = { stroke: c, strokeWidth: w, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' };
  return (
    <g>
      {id === 'carousel' && <g {...s}><path d="M-10 -4 L0 -10 L10 -4z" fill={c} fillOpacity=".2" /><path d="M-8 -4 v12 M8 -4 v12 M0 -4 v12 M-10 8 h20" /><path d="M-5 2 q2 -3 5 -1 q3 1 3 -2" /></g>}
      {id === 'wheel' && <g {...s}><circle r="8" /><path d="M0 -8 v16 M-8 0 h16 M-5.6 -5.6 l11.2 11.2 M5.6 -5.6 l-11.2 11.2" strokeWidth={w * 0.6} /><path d="M-4 10 L0 0 L4 10" />{[0, 90, 180, 270].map((a) => <rect key={a} x={Math.cos((a * Math.PI) / 180) * 8 - 1.6} y={Math.sin((a * Math.PI) / 180) * 8 - 1} width="3.2" height="3" fill={c} stroke="none" />)}</g>}
      {id === 'coaster' && <g {...s}><path d="M-11 8 q4 -16 9 -14 q6 2 2 8 q-4 6 -8 0 q-2 -4 4 -6 q8 -2 15 12" /><rect x="3" y="-1" width="5" height="3" fill={c} stroke="none" transform="rotate(35 5 0)" /></g>}
      {id === 'bumper' && <g {...s}><path d="M-9 6 q0 -6 4 -7 h10 q4 1 4 7z" fill={c} fillOpacity=".2" /><path d="M0 -1 v-10" /><circle cx="-5" cy="7" r="1.6" fill={c} /><circle cx="5" cy="7" r="1.6" fill={c} /><path d="M-12 -11 h24" strokeDasharray="2 2" /></g>}
      {id === 'viking' && <g {...s}><path d="M-9 10 L0 -9 L9 10" /><path d="M-9 1 q9 8 18 0 l-2 4 h-14z" fill={c} fillOpacity=".25" transform="rotate(-18 0 -9)" /></g>}
      {id === 'teacup' && <g {...s}><path d="M-8 -3 h14 q0 10 -7 10 q-7 0 -7 -10z" /><path d="M6 -1 q4 0 3 4 q-1 2 -4 2" /><path d="M-10 9 h18" /><path d="M-4 -7 q1 -2 0 -4 M0 -7 q1 -2 0 -4" strokeWidth={w * 0.7} /></g>}
      {id === 'mirror' && <g {...s}><path d="M-6 10 v-12 q0 -8 6 -8 q6 0 6 8 v12z" /><path d="M-2 -3 l3 -3 M-2 1 l5 -5" strokeWidth={w * 0.7} /><path d="M9 -8 l1 -2 l1 2 l2 1 l-2 1 l-1 2 l-1 -2 l-2 -1z" fill={c} stroke="none" /></g>}
      {id === 'ghost' && <g {...s}><path d="M-7 10 v-10 q0 -9 7 -9 q7 0 7 9 v10 l-3 -2 l-2 2 l-2 -2 l-2 2 l-2 -2 l-3 2z" /><circle cx="-2.6" cy="-1" r="1.2" fill={c} /><circle cx="2.6" cy="-1" r="1.2" fill={c} /></g>}
      {id === 'train' && <g {...s}><path d="M-10 6 v-8 h8 v-4 h4 v4 h6 v8z" fill={c} fillOpacity=".2" /><path d="M2 -6 v-3 h3" /><circle cx="-6" cy="8" r="2" fill={c} /><circle cx="0" cy="8" r="2" fill={c} /><circle cx="6" cy="8" r="2" fill={c} /></g>}
      {id === 'drop' && <g {...s}><path d="M0 -11 v21 M-4 10 h8" /><rect x="-5" y="-2" width="10" height="4" fill={c} fillOpacity=".25" /><path d="M-8 -6 l3 3 M8 -6 l-3 3" strokeWidth={w * 0.7} /></g>}
      {id === 'fountain' && <g {...s}><path d="M-9 9 h18 M-7 9 v-3 h14 v3" /><path d="M0 6 v-12 M0 -6 q-6 -2 -8 8 M0 -6 q6 -2 8 8" strokeWidth={w * 0.8} /><circle cx="0" cy="-9" r="1.4" fill={c} stroke="none" /></g>}
      {id === 'swing' && <g {...s}><path d="M-10 -5 q10 -9 20 0z" fill={c} fillOpacity=".2" /><path d="M0 -9 v19 M-8 -5 l-3 9 M8 -5 l3 9 M-3 -5 l-1 8" strokeWidth={w * 0.8} /><rect x="-12.5" y="4" width="3" height="2" fill={c} stroke="none" /><rect x="9.5" y="4" width="3" height="2" fill={c} stroke="none" /></g>}
    </g>
  );
});

// 안장 무늬(★ ♥ ☾)
export function SaddleMark({ k, c = '#fff', s = 1 }) {
  if (k === 'star') return <path transform={`scale(${s})`} d="M0 -6 l1.8 3.9 l4.2 .4 l-3.2 2.8 l1 4.1 l-3.8 -2.2 l-3.8 2.2 l1 -4.1 l-3.2 -2.8 l4.2 -.4z" fill={c} />;
  if (k === 'heart') return <path transform={`scale(${s})`} d="M0 5 q-7 -5 -6 -9 q1 -3.6 4 -3 q1.6 .4 2 2 q.4 -1.6 2 -2 q3 -.6 4 3 q1 4 -6 9z" fill={c} />;
  return <path transform={`scale(${s})`} d="M0 -6.4 a6.4 6.4 0 1 0 5.6 9.6 a6.6 6.6 0 0 1 -5.6 -9.6z" fill={c} />;
}
// 말 머리(악보 음표): 흰 머리 + 갈기 색 + 이마의 안장 무늬. viewBox 기준 원점 중심, 폭 약 24
export function HorseHead({ mane, saddle, x = 0, y = 0 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(1.2)`}>
      <path d="M-6 10 q-6 -10 -2 -18 q4 -6 12 -4 q6 2 8 8 q1 4 -3 5 q-4 -1 -6 1 q-2 4 0 8z" fill="#f7f3ea" stroke="#2a2420" strokeWidth="1" />
      <path d="M-8 -6 q-2 6 0 14 q-4 -2 -5 -8 q0 -6 5 -6z M-6 -10 q4 -4 10 -2 q-6 0 -10 6z" fill={MANE[mane]} stroke="#2a2420" strokeWidth=".7" />
      <circle cx="5" cy="-2" r="1.3" fill="#1a1412" /><path d="M-1 -12 l2 -5 l2 5" fill="#f7f3ea" stroke="#2a2420" strokeWidth=".7" />
      <g transform="translate(-1 5)"><circle r="7.2" fill="#f7f3ea" stroke="#2a2420" strokeWidth=".8" /><SaddleMark k={saddle} c="#c22a3a" s={0.9} /></g>
    </g>
  );
}

// ── 가방 물건 아이콘(40×40) ──
const I = ({ children }) => <svg viewBox="0 0 40 40" width="100%" height="100%" style={{ display: 'block' }}>{children}</svg>;
const Gear = ({ r, c = '#9aa0a2', teeth = 10, hole = 0.3 }) => {
  const d = Array.from({ length: teeth }, (_, i) => { const a = (i / teeth) * Math.PI * 2, b = a + Math.PI / teeth; return `${Math.cos(a) * r},${Math.sin(a) * r} ${Math.cos(a + 0.12) * (r + 3.2)},${Math.sin(a + 0.12) * (r + 3.2)} ${Math.cos(b - 0.12) * (r + 3.2)},${Math.sin(b - 0.12) * (r + 3.2)} ${Math.cos(b) * r},${Math.sin(b) * r}`; }).join(' ');
  return <g><polygon points={d} fill={c} stroke="#2a2e30" strokeWidth="1" /><circle r={r} fill={c} stroke="#2a2e30" strokeWidth="1" /><circle r={r * 0.62} fill="none" stroke="#fff" strokeOpacity=".25" /><circle r={r * hole} fill="#1a1c1e" /></g>;
};
export { Gear };
const ICONS = {
  p1_receipt: <I><path d="M11 4 h18 v30 l-3 -2 l-3 2 l-3 -2 l-3 2 l-3 -2 l-3 2z" fill="#f1ede2" stroke="#6a6458" />{[9, 13, 17, 21].map((y) => <rect key={y} x="14" y={y} width="12" height="1.4" fill="#6a6458" />)}<ellipse cx="22" cy="26" rx="5" ry="3" fill="#b8a06a" opacity=".6" /></I>,
  p1_map: <I><path d="M5 9 l10 -3 l10 3 l10 -3 v25 l-10 3 l-10 -3 l-10 3z" fill="#f4e6b8" stroke="#7a6438" /><path d="M15 6 v25 M25 9 v25" stroke="#7a6438" strokeWidth=".7" /><path d="M9 26 q6 -12 12 -6 q6 6 10 -8" stroke={'#d8343a'} strokeWidth="2" fill="none" strokeLinecap="round" strokeDasharray="3 2" /><circle cx="29" cy="12" r="2.4" fill="#d8343a" /></I>,
  p1_ticket: <I><path d="M4 12 h32 v5 a3 3 0 0 0 0 6 v5 h-32 v-5 a3 3 0 0 0 0 -6z" fill="#f6d36a" stroke="#8a6a1a" /><path d="M13 12 v16" stroke="#8a6a1a" strokeDasharray="2 2" /><text x="25" y="22.5" fontSize="6.4" textAnchor="middle" fill="#8a3a1a" fontWeight="700">FREE</text></I>,
  p1_notice: <I><path d="M9 5 h18 l5 5 v25 h-23z" fill="#ece6d4" stroke="#5a4e3a" />{[13, 17, 21, 25].map((y) => <rect key={y} x="12" y={y} width="16" height="1.6" fill="#6a6050" />)}<circle cx="15" cy="9" r="2" fill="#d8343a" /></I>,
  p2_sticker: <I><rect x="12" y="3" width="16" height="34" rx="1" fill="#fff" stroke="#888" />{[5, 13, 21, 29].map((y, i) => <rect key={y} x="14" y={y} width="12" height="7" fill={i === 3 ? '#2a1a22' : '#e8c9a8'} />)}{[5, 13].map((y) => <path key={y} d={`M16 ${y + 3} q4 -4 8 0z`} fill="#2f6fd0" />)}</I>,
  p2_handmirror: <I><defs><linearGradient id="pk-hm" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#eef6ff" /><stop offset=".5" stopColor="#a8bcd0" /><stop offset="1" stopColor="#e6f0fa" /></linearGradient></defs><rect x="18" y="22" width="5" height="15" rx="2" fill="#e08ab0" stroke="#8a3a5a" /><ellipse cx="20.5" cy="14" rx="11" ry="12" fill="#e08ab0" stroke="#8a3a5a" /><ellipse cx="20.5" cy="14" rx="8.4" ry="9.4" fill="url(#pk-hm)" /><path d="M16 9 l5 -3 M15 13 l8 -5" stroke="#fff" strokeWidth="1.2" opacity=".8" /></I>,
  p2_battery: <I><rect x="9" y="13" width="22" height="14" rx="2" fill="#2a2a2a" stroke="#111" /><rect x="9" y="13" width="9" height="14" rx="2" fill="#e8b33a" /><rect x="31" y="17" width="3" height="6" rx="1" fill="#bbb" /><path d="M22 15 l-3 6 h4 l-3 5" stroke="#f6d36a" strokeWidth="1.4" fill="none" /></I>,
  p2_light: <I><rect x="6" y="15" width="20" height="10" rx="3" fill="#3a3e48" stroke="#14161a" /><path d="M26 13 l7 -4 v22 l-7 -4z" fill="#5a606c" stroke="#14161a" /><ellipse cx="33" cy="20" rx="2" ry="10" fill="#fff6c8" /><rect x="12" y="13" width="5" height="3" rx="1" fill="#d8343a" /></I>,
  p3_drawing: <I><rect x="5" y="7" width="30" height="26" fill="#fbf6e8" stroke="#a89a78" /><path d="M11 26 q2 -10 10 -10 q8 0 9 6 l-3 1 M14 26 v4 M26 25 v4" stroke="#6a6a6a" strokeWidth="2" fill="none" /><path d="M14 16 q-2 -6 4 -6" stroke="#f6c632" strokeWidth="2.4" fill="none" /><path d="M31 22 q4 2 3 6" stroke="#ddd" strokeWidth="2" fill="none" /></I>,
  p3_sheet: <I><rect x="6" y="6" width="28" height="28" fill="#f4efe0" stroke="#8a7a58" />{[13, 17, 21, 25].map((y) => <rect key={y} x="9" y={y} width="22" height=".9" fill="#5a4e3a" />)}<circle cx="14" cy="19" r="2.6" fill="#f6c632" /><circle cx="21" cy="15" r="2.6" fill="#3c6fd8" /><circle cx="28" cy="23" r="2.6" fill="#f08ab8" /></I>,
  p3_key: <I><defs><linearGradient id="pk-brass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f2d488" /><stop offset=".5" stopColor="#a8823c" /><stop offset="1" stopColor="#5a3e14" /></linearGradient></defs><circle cx="12" cy="20" r="7" fill="none" stroke="url(#pk-brass)" strokeWidth="4" /><path d="M19 20 h15 M28 20 v5 M32 20 v4" stroke="url(#pk-brass)" strokeWidth="4" /><rect x="6" y="26" width="10" height="8" rx="1" fill="#d8443c" /><text x="11" y="32.5" fontSize="5.5" textAnchor="middle" fill="#fff" fontWeight="700">운</text></I>,
  p3_wheel: <I><circle cx="20" cy="20" r="13" fill="none" stroke="#c22a2a" strokeWidth="4" /><path d="M20 7 v26 M7 20 h26" stroke="#c22a2a" strokeWidth="3" /><circle cx="20" cy="20" r="4" fill="#7a1a1a" /></I>,
  p4_log: <I><rect x="8" y="5" width="24" height="31" rx="2" fill="#7b5a3a" /><rect x="10" y="9" width="20" height="25" fill="#eef0e8" /><rect x="15" y="3" width="10" height="5" rx="1" fill="#aaa" />{[13, 17, 21, 25, 29].map((y) => <rect key={y} x="12" y={y} width="15" height="1.4" fill="#556" />)}</I>,
  p4_note: <I><path d="M9 5 h18 l5 5 v25 h-23z" fill="#e6dcc2" stroke="#5a4e3a" />{[13, 17, 21, 25].map((y) => <rect key={y} x="12" y={y} width="16" height="1.6" fill="#6a6050" />)}<path d="M14 29 q6 -4 12 0" stroke="#b5304a" strokeWidth="1.4" fill="none" /></I>,
  p4_gearS: <I><g transform="translate(20 20)"><Gear r={7} teeth={8} /></g></I>,
  p4_gearM: <I><g transform="translate(20 20)"><Gear r={10.5} teeth={11} /></g></I>,
  p4_gearL: <I><g transform="translate(20 20)"><Gear r={13.5} teeth={14} /></g></I>,
};
export function ItemIcon({ id }) { return ICONS[id] ?? null; }

// ── 벽 뱃지: 작은 회전목마 오르골(분홍 지붕·말 한 마리·금빛 기둥) ──
export function ParkBadge({ size = 120 }) {
  return (
    <svg viewBox="0 0 100 110" width={size} height={size * 1.1} style={{ display: 'block', overflow: 'visible' }}>
      <defs>
        <linearGradient id="pkb-gold" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#8a6418" /><stop offset=".4" stopColor="#f6dc8a" /><stop offset="1" stopColor="#8a6418" /></linearGradient>
        <linearGradient id="pkb-roof" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f6a8c4" /><stop offset="1" stopColor="#c25a84" /></linearGradient>
      </defs>
      <ellipse cx="50" cy="104" rx="40" ry="5" fill="#000" opacity=".3" />
      <path d="M12 92 h76 v8 h-76z" fill="#6a3a24" /><path d="M12 92 h76 v3 h-76z" fill="#8a5a3a" />
      <ellipse cx="50" cy="92" rx="38" ry="6" fill="#f2e2c4" stroke="#8a6418" strokeWidth="1.2" />
      {[22, 50, 78].map((x) => <rect key={x} x={x - 1.6} y="36" width="3.2" height="56" fill="url(#pkb-gold)" />)}
      <path d="M8 38 L50 8 L92 38z" fill="url(#pkb-roof)" stroke="#8a3a5a" strokeWidth="1.2" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => <path key={i} d={`M${8 + i * 12} 38 q6 8 12 0`} fill={i % 2 ? '#fff4f8' : '#f08ab8'} stroke="#8a3a5a" strokeWidth=".8" />)}
      <circle cx="50" cy="7" r="3" fill="#f6dc8a" stroke="#8a6418" />
      {[16, 30, 44, 58, 72, 86].map((x, i) => <circle key={x} cx={x} cy={34 - Math.abs(x - 50) * 0.5} r="1.6" fill={i % 2 ? '#fff6c8' : '#ffd84d'} />)}
      <g transform="translate(50 66)">
        <path d="M-16 4 q-2 -10 6 -12 h12 q8 -8 12 -2 q2 4 -4 6 l-2 8 q-2 6 -8 6 h-10 q-6 0 -6 -6z" fill="#8a5cc8" stroke="#3a2458" strokeWidth="1.2" />
        <path d="M10 -10 q-4 -2 -8 2 q4 -6 10 -6z" fill="#f6c632" />
        <path d="M-12 12 l-2 10 M-4 12 l0 10 M4 12 l1 10" stroke="#3a2458" strokeWidth="2" />
        <path d="M-18 2 q-6 2 -6 10" stroke="#f7f4ec" strokeWidth="3" fill="none" strokeLinecap="round" />
        <g transform="translate(-4 0)"><SaddleMark k="star" c="#ffd84d" s={0.7} /></g>
      </g>
      <rect x="46" y="96" width="8" height="5" fill="#2a1a10" />
    </svg>
  );
}
