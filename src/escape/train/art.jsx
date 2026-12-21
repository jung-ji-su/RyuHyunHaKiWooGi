// 종점 없는 열차 그림 부품(2026-12-21) — 얼굴 없는 차장(쫓아오는 것), 가방 아이콘, 벽 뱃지.
// 크기·위치는 SVG 좌표로 직접(HTML 요소에 transform: scale을 쓰지 않음 — iOS 전례).
import { memo } from 'react';

// ── 얼굴 없는 차장(viewBox 0 0 100 200): 남색 긴 외투·금단추·모자, 얼굴은 빈 어둠, 손에 등불 ──
export const Conductor = memo(function Conductor({ lit = true, red = false, lantern = true, reduce }) {
  const eye = red ? '#ff3a2a' : 'none';
  return (
    <g>
      <defs>
        <linearGradient id="tc-coat" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#0c1224" /><stop offset=".35" stopColor="#24325a" /><stop offset=".7" stopColor="#141c38" /><stop offset="1" stopColor="#060a16" /></linearGradient>
        <radialGradient id="tc-lamp"><stop offset="0" stopColor="#ffe9a8" stopOpacity=".9" /><stop offset=".35" stopColor="#ffbf4a" stopOpacity=".35" /><stop offset="1" stopColor="#ffbf4a" stopOpacity="0" /></radialGradient>
        <radialGradient id="tc-void" cx=".5" cy=".45" r=".6"><stop offset="0" stopColor="#000" /><stop offset=".8" stopColor="#05070c" /><stop offset="1" stopColor="#1a2238" /></radialGradient>
      </defs>
      {/* 외투 */}
      <path d="M50 38 q-22 4 -26 30 l-10 126 h72 l-10 -126 q-4 -26 -26 -30z" fill="url(#tc-coat)" stroke="#03050a" strokeWidth="1.5" />
      <path d="M50 44 v150" stroke="#03050a" strokeWidth="1.2" />
      {[60, 80, 100, 120].map((y) => <g key={y}><circle cx="44" cy={y} r="2.2" fill="#c9a24a" /><circle cx="56" cy={y} r="2.2" fill="#c9a24a" /></g>)}
      <path d="M26 66 q-8 30 -6 62" stroke="#0a1020" strokeWidth="9" strokeLinecap="round" fill="none" />
      {/* 등불 든 팔 */}
      <path d="M74 66 q14 24 8 52" stroke="#141c38" strokeWidth="9" strokeLinecap="round" fill="none" />
      {lantern && (
        <g>
          {lit && <circle cx="82" cy="138" r="34" fill="url(#tc-lamp)">{!reduce && <animate attributeName="r" values="34;30;35;32;34" dur="2.6s" repeatCount="indefinite" />}</circle>}
          <path d="M82 118 v6" stroke="#2a2418" strokeWidth="1.6" />
          <path d="M74 126 h16 l-2 22 h-12z" fill="#2a2418" stroke="#0a0804" strokeWidth="1" />
          <rect x="77" y="128" width="10" height="17" rx="2" fill={lit ? '#ffd36a' : '#3a3428'} />
          <path d="M72 126 q10 -8 20 0" fill="#3a3020" />
        </g>
      )}
      {/* 목·얼굴(빈 어둠) */}
      <rect x="44" y="32" width="12" height="10" fill="#0a0e1a" />
      <ellipse cx="50" cy="24" rx="14" ry="16" fill="url(#tc-void)" stroke="#03050a" strokeWidth="1" />
      {red && <g><ellipse cx="45" cy="25" rx="2" ry="1.2" fill={eye} /><ellipse cx="55" cy="25" rx="2" ry="1.2" fill={eye} /></g>}
      {/* 모자 */}
      <path d="M33 14 q17 -14 34 0 v4 h-34z" fill="#141c38" stroke="#03050a" strokeWidth="1" />
      <path d="M30 18 h40 q-2 5 -20 5 q-18 0 -20 -5z" fill="#06090f" />
      <rect x="46" y="6" width="8" height="5" rx="1" fill="#c9a24a" />
    </g>
  );
});
const Svg100 = ({ children, vb = '0 0 100 200' }) => <svg viewBox={vb} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" style={{ display: 'block', overflow: 'visible' }}>{children}</svg>;
// 시간이 다 되면 다가오는 큰 차장
export function ConductorBig() { return <Svg100><Conductor red /></Svg100>; }
// 힌트: 반투명 차장이 등불을 물건 쪽으로 든다
export function ConductorHint() { return <Svg100><Conductor /></Svg100>; }
// 남은 시간 옆의 작은 차장(가까워질수록 등불이 밝아진다)
export function ConductorApproach({ stage = 0 }) { return <Svg100><Conductor lit={stage >= 1} red={stage >= 3} /></Svg100>; }
// 가끔 창밖·복도를 스치는 그림자
export function ConductorGhost() { return <Svg100><g opacity=".85"><Conductor lit /></g></Svg100>; }
// 깜짝: 화면 가득 다가온 빈 얼굴과 등불
export function ScareFace() {
  return (
    <svg viewBox="0 0 100 100" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" style={{ display: 'block' }}>
      <rect width="100" height="100" fill="#000" opacity=".7" />
      <radialGradient id="tc-sv" cx=".5" cy=".45" r=".55"><stop offset="0" stopColor="#000" /><stop offset=".85" stopColor="#0a0e18" /><stop offset="1" stopColor="#1c2440" /></radialGradient>
      <ellipse cx="50" cy="52" rx="34" ry="40" fill="url(#tc-sv)" />
      <path d="M12 26 q38 -34 76 0 v8 h-76z" fill="#141c38" /><rect x="44" y="6" width="12" height="9" rx="1.5" fill="#c9a24a" />
      <ellipse cx="40" cy="52" rx="3.4" ry="2" fill="#ff3a2a" /><ellipse cx="60" cy="52" rx="3.4" ry="2" fill="#ff3a2a" />
    </svg>
  );
}

// ── 가방 아이콘(40×40) ──
const I = ({ children }) => <svg viewBox="0 0 40 40" width="100%" height="100%" style={{ display: 'block' }}>{children}</svg>;
const ICONS = {
  t1_ticket: <I><rect x="4" y="10" width="32" height="20" rx="2" fill="#e9dcb8" stroke="#6a5530" /><rect x="4" y="10" width="32" height="6" fill="#2c4a7a" /><circle cx="30" cy="24" r="2.4" fill="#1a1410" /><rect x="8" y="20" width="14" height="1.6" fill="#6a5530" /><rect x="8" y="24" width="10" height="1.6" fill="#6a5530" /></I>,
  t1_photo: <I><rect x="6" y="6" width="28" height="28" fill="#f2ecdc" stroke="#7a6a4a" /><rect x="9" y="9" width="22" height="18" fill="#6a7a8a" /><circle cx="15" cy="17" r="3" fill="#e8cfa8" /><circle cx="24" cy="15" r="3.6" fill="#e8cfa8" /><rect x="12" y="20" width="6" height="7" fill="#b23a3a" /><rect x="21" y="19" width="7" height="8" fill="#3a5a8a" /></I>,
  t1_notice: <I><path d="M9 5 h18 l5 5 v25 h-23z" fill="#ece6d4" stroke="#5a4e3a" />{[13, 17, 21, 25].map((y) => <rect key={y} x="12" y={y} width="16" height="1.6" fill="#6a6050" />)}<circle cx="16" cy="9" r="2.4" fill="#2c4a7a" /></I>,
  t1_key: <I><circle cx="13" cy="20" r="6" fill="none" stroke="#c9a24a" strokeWidth="3.4" /><path d="M19 20 h15 M29 20 v4 M33 20 v3" stroke="#c9a24a" strokeWidth="3.4" /><circle cx="13" cy="20" r="6" fill="none" stroke="#6a4a10" strokeWidth=".8" /></I>,
  t1_bulb: <I><ellipse cx="20" cy="16" rx="9" ry="10" fill="#fff6d0" stroke="#8a7a50" /><path d="M17 16 q3 -5 6 0" stroke="#c9a24a" strokeWidth="1.2" fill="none" /><rect x="15.5" y="25" width="9" height="8" rx="1" fill="#a8a8a0" stroke="#555" />{[27, 29.5, 32].map((y) => <rect key={y} x="15.5" y={y} width="9" height=".8" fill="#555" />)}</I>,
  t2_menu: <I><rect x="9" y="4" width="22" height="32" rx="2" fill="#3a1a1a" stroke="#c9a24a" /><rect x="12" y="8" width="16" height="24" fill="#f4ecd8" />{[12, 17, 22, 27].map((y, i) => <circle key={y} cx="15" cy={y} r="1.6" fill={['#d9a62e', '#3a64b8', '#c2392f', '#3f8a56'][i]} />)}{[12, 17, 22, 27].map((y) => <rect key={`r${y}`} x="18" y={y - 0.8} width="8" height="1.6" fill="#6a5a4a" />)}</I>,
  t2_news: <I><path d="M6 8 h28 v24 h-28z" fill="#e6e0d0" stroke="#6a6458" transform="rotate(-6 20 20)" /><rect x="9" y="11" width="22" height="4" fill="#2a2a2a" transform="rotate(-6 20 20)" />{[18, 22, 26].map((y) => <rect key={y} x="9" y={y} width="22" height="1.4" fill="#7a7468" transform="rotate(-6 20 20)" />)}</I>,
  t2_key: <I><circle cx="12" cy="20" r="7" fill="none" stroke="#d8dde4" strokeWidth="3.6" /><circle cx="12" cy="20" r="7" fill="none" stroke="#6a7480" strokeWidth=".8" /><path d="M19 20 h15 M28 20 v5 M32 20 v4" stroke="#d8dde4" strokeWidth="3.6" /><path d="M8 17 l3 -2" stroke="#fff" strokeWidth="1.2" /></I>,
  t2_match: <I><rect x="8" y="14" width="24" height="14" rx="1.5" fill="#b8322a" stroke="#4a1410" /><rect x="8" y="22" width="24" height="3" fill="#5a3a20" /><path d="M14 14 v-8 M19 14 v-9" stroke="#e8d8b0" strokeWidth="2" /><circle cx="14" cy="5.6" r="1.8" fill="#c2392f" /><circle cx="19" cy="4.6" r="1.8" fill="#c2392f" /></I>,
  t3_log: <I><rect x="8" y="5" width="24" height="31" rx="2" fill="#2a3a2a" /><rect x="10" y="9" width="20" height="25" fill="#eef0e8" /><rect x="15" y="3" width="10" height="5" rx="1" fill="#aaa" />{[13, 17, 21, 25, 29].map((y) => <rect key={y} x="12" y={y} width="15" height="1.4" fill="#556" />)}</I>,
  t3_handle: <I><rect x="6" y="17" width="22" height="6" rx="3" fill="#7a7e84" stroke="#2a2e32" /><rect x="26" y="13" width="9" height="14" rx="3" fill="#c2392f" stroke="#5a1410" /><path d="M8 18 h18" stroke="#fff" strokeOpacity=".35" /></I>,
};
export function ItemIcon({ id }) { return ICONS[id] ?? null; }

// ── 벽 뱃지: 놋쇠 받침 위 작은 기관차 등불(빨간 유리, 금빛 테) ──
export function TrainBadge({ size = 120 }) {
  return (
    <svg viewBox="0 0 100 110" width={size} height={size * 1.1} style={{ display: 'block', overflow: 'visible' }}>
      <defs>
        <linearGradient id="tb-brass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#7a5414" /><stop offset=".45" stopColor="#f2d488" /><stop offset="1" stopColor="#7a5414" /></linearGradient>
        <radialGradient id="tb-glow"><stop offset="0" stopColor="#fff2c0" /><stop offset=".5" stopColor="#ffb84a" /><stop offset="1" stopColor="#c2392f" /></radialGradient>
      </defs>
      <ellipse cx="50" cy="104" rx="34" ry="5" fill="#000" opacity=".3" />
      <path d="M40 8 q10 -8 20 0" stroke="url(#tb-brass)" strokeWidth="4" fill="none" />
      <path d="M28 22 h44 l-4 -10 h-36z" fill="#1e2a44" stroke="#0a0e18" strokeWidth="1.2" />
      <rect x="26" y="22" width="48" height="58" rx="6" fill="#24325a" stroke="#0a0e18" strokeWidth="1.4" />
      <circle cx="50" cy="51" r="20" fill="url(#tb-brass)" />
      <circle cx="50" cy="51" r="15" fill="url(#tb-glow)" />
      <path d="M42 44 q4 -5 10 -4" stroke="#fff" strokeWidth="2" strokeOpacity=".6" fill="none" />
      <path d="M22 80 h56 l4 14 h-64z" fill="url(#tb-brass)" stroke="#5a3a10" strokeWidth="1" />
      <rect x="30" y="85" width="40" height="5" rx="1" fill="#3a2a10" />
      {[32, 68].map((x) => <circle key={x} cx={x} cy="30" r="2" fill="#c9a24a" />)}
    </svg>
  );
}
