// 오스테리아 샘킴의 저주 그림 부품(2026-12-21) — 무표정한 셰프 유령(쫓아오는 것), 요리 두 접시, 가방 아이콘, 벽 뱃지.
// 셰프 유령은 실제 인물을 닮게 그리지 않는다: 하얀 조리복·높은 모자, 얼굴은 점 두 개와 일자 입뿐인 창백한 빈 얼굴.
// 크기·위치는 SVG 좌표로 직접(HTML 요소에 transform: scale을 쓰지 않음 — iOS 전례).
import { memo } from 'react';

// ── 셰프 유령(viewBox 0 0 100 200): 높은 모자·창백한 얼굴·흰 조리복(단추 두 줄)·빨간 스카프, 아래는 연기처럼 흐려짐 ──
// fork = 포크에 파스타를 감아 든다, red = 눈이 붉게(시간이 다 됐을 때), open = 입을 쩍(먹이는 순간)
export const Chef = memo(function Chef({ fork = true, red = false, reduce, arm = 0 }) {
  const eye = red ? '#ff3a2a' : '#1a1a22';
  return (
    <g>
      <defs>
        <linearGradient id="os-coat" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#b8bec8" /><stop offset=".35" stopColor="#f4f6fa" /><stop offset=".75" stopColor="#d8dce4" /><stop offset="1" stopColor="#9aa0ac" /></linearGradient>
        <linearGradient id="os-fade" x1="0" y1="0" x2="0" y2="1"><stop offset=".62" stopColor="#fff" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
        <mask id="os-fm" maskContentUnits="userSpaceOnUse"><rect x="-20" y="-10" width="140" height="220" fill="url(#os-fade)" /></mask>
        <radialGradient id="os-face" cx=".45" cy=".4" r=".65"><stop offset="0" stopColor="#eef0f2" /><stop offset=".8" stopColor="#c8ccd4" /><stop offset="1" stopColor="#9aa0ac" /></radialGradient>
        <radialGradient id="os-aura"><stop offset="0" stopColor="#d8f0ff" stopOpacity=".28" /><stop offset="1" stopColor="#d8f0ff" stopOpacity="0" /></radialGradient>
      </defs>
      <ellipse cx="50" cy="100" rx="58" ry="96" fill="url(#os-aura)" />
      <g mask="url(#os-fm)">
        {/* 몸(조리복) + 연기 꼬리 */}
        <path d="M50 66 q-26 2 -30 30 l-6 74 q10 18 18 4 q8 18 18 2 q8 18 18 2 q8 16 18 -4 l-6 -78 q-4 -28 -30 -30z" fill="url(#os-coat)" stroke="#5a606c" strokeWidth="1.2" />
        <path d="M50 70 v96" stroke="#8a909c" strokeWidth="1" />
        {[86, 102, 118, 134].map((y) => <g key={y}><circle cx="41" cy={y} r="2.3" fill="#3a3e48" /><circle cx="59" cy={y} r="2.3" fill="#3a3e48" /></g>)}
        {/* 앞치마 */}
        <path d="M32 140 h36 l4 40 h-44z" fill="#e8eaee" stroke="#8a909c" strokeWidth="1" />
        {/* 왼팔 */}
        <path d="M24 84 q-10 26 -4 52" stroke="#dde1e8" strokeWidth="11" strokeLinecap="round" fill="none" />
        <path d="M24 84 q-10 26 -4 52" stroke="#7a808c" strokeWidth="1" fill="none" />
      </g>
      {/* 오른팔 + 포크(파스타 감김) */}
      <g transform={`rotate(${arm} 74 84)`}>
        <path d="M74 84 q16 16 12 40" stroke="#dde1e8" strokeWidth="11" strokeLinecap="round" fill="none" />
        <circle cx="86" cy="126" r="6" fill="#eef0f2" stroke="#7a808c" />
        {fork && (
          <g>
            <path d="M88 128 L96 168" stroke="#9aa0a8" strokeWidth="2.6" strokeLinecap="round" />
            <path d="M94 160 l4 16 M96 159 l3 16 M98 158 l2 16" stroke="#9aa0a8" strokeWidth="1.2" />
            <g>
              <ellipse cx="98" cy="172" rx="9" ry="7" fill="#f2dca0" stroke="#a88a40" strokeWidth="1" />
              <path d="M90 170 q8 -5 16 0 M90 174 q8 -5 16 0 M91 178 q7 -4 14 0" stroke="#c9a85a" strokeWidth="1" fill="none" />
              {[[95, 169], [101, 173], [97, 176]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.3" fill="#2a1e18" />)}
              {!reduce && <path d="M96 162 q-3 -6 0 -10 M101 162 q3 -6 0 -10" stroke="#fff" strokeOpacity=".5" strokeWidth="1" fill="none"><animate attributeName="opacity" values=".2;.8;.2" dur="2.4s" repeatCount="indefinite" /></path>}
            </g>
          </g>
        )}
      </g>
      {/* 빨간 스카프 */}
      <path d="M38 64 q12 8 24 0 l-4 10 q-8 4 -16 0z" fill="#c2392f" stroke="#6a1410" strokeWidth="1" />
      <path d="M54 72 l6 12 l-8 -2z" fill="#a8302a" />
      {/* 얼굴: 무표정 — 점 두 개와 일자 입 */}
      <ellipse cx="50" cy="50" rx="15" ry="17" fill="url(#os-face)" stroke="#7a808c" strokeWidth="1" />
      <ellipse cx="44" cy="49" rx="1.9" ry={red ? 1.3 : 2.1} fill={eye} />
      <ellipse cx="56" cy="49" rx="1.9" ry={red ? 1.3 : 2.1} fill={eye} />
      {red && <g><circle cx="44" cy="49" r="4" fill="#ff3a2a" opacity=".25" /><circle cx="56" cy="49" r="4" fill="#ff3a2a" opacity=".25" /></g>}
      <path d="M44.5 59 h11" stroke="#3a3e48" strokeWidth="1.5" strokeLinecap="round" />
      {/* 높은 셰프 모자 */}
      <rect x="37" y="26" width="26" height="10" fill="#f4f6fa" stroke="#7a808c" strokeWidth="1" />
      <path d="M35 28 q-8 -10 2 -16 q2 -10 13 -8 q11 -2 13 8 q10 6 2 16z" fill="#f8f9fb" stroke="#7a808c" strokeWidth="1.1" />
      <path d="M44 27 q-1 -10 2 -18 M56 27 q1 -10 -2 -18" stroke="#c8ccd4" strokeWidth="1" fill="none" />
    </g>
  );
});
const Svg100 = ({ children, vb = '0 0 100 200' }) => <svg viewBox={vb} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" style={{ display: 'block', overflow: 'visible' }}>{children}</svg>;
// 시간이 다 되면 다가오는 큰 셰프(붉은 눈)
export function ChefBig() { return <Svg100><Chef red /></Svg100>; }
// 힌트: 반투명 셰프가 포크로 물건을 가리킨다
export function ChefHint() { return <Svg100><g opacity=".9"><Chef arm={-28} /></g></Svg100>; }
// 남은 시간 옆의 작은 셰프(가까워질수록 포크를 든다, 마지막엔 붉은 눈)
export function ChefApproach({ stage = 0 }) { return <Svg100><Chef fork={stage >= 1} red={stage >= 3} /></Svg100>; }
// 가끔 벽 쪽을 스치는 셰프
export function ChefGhost() { return <Svg100><g opacity=".7"><Chef /></g></Svg100>; }
// 깜짝: 화면 가득 다가온 빈 얼굴과 파스타 감은 포크
export function ScareFace() {
  return (
    <svg viewBox="0 0 100 100" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" style={{ display: 'block' }}>
      <rect width="100" height="100" fill="#000" opacity=".72" />
      <radialGradient id="os-sf" cx=".45" cy=".4" r=".6"><stop offset="0" stopColor="#f2f4f6" /><stop offset=".8" stopColor="#c8ccd4" /><stop offset="1" stopColor="#7a808c" /></radialGradient>
      <path d="M18 30 q-8 -16 8 -22 q6 -14 24 -10 q18 -4 24 10 q16 6 8 22z" fill="#f8f9fb" stroke="#7a808c" />
      <ellipse cx="50" cy="56" rx="32" ry="34" fill="url(#os-sf)" />
      <ellipse cx="38" cy="52" rx="3.4" ry="4" fill="#1a1a22" /><ellipse cx="62" cy="52" rx="3.4" ry="4" fill="#1a1a22" />
      <path d="M40 72 h20" stroke="#3a3e48" strokeWidth="2.4" strokeLinecap="round" />
      <g transform="translate(72 74) rotate(-30)">
        <path d="M0 0 L0 30" stroke="#9aa0a8" strokeWidth="3" />
        <ellipse cx="0" cy="-4" rx="12" ry="9" fill="#f2dca0" stroke="#a88a40" />
        <path d="M-10 -6 q10 -6 20 0 M-10 -1 q10 -6 20 0" stroke="#c9a85a" fill="none" />
      </g>
    </svg>
  );
}

// ── 요리 두 접시(가운데 원점, 폭 약 60) — 방 그림·확대·엔딩이 같은 그림 ──
// pasta = 크림 트러플 파스타(검은 트러플 조각), melan = 멜란자네(가지·토마토 소스·치즈·바질). eaten = 다 먹은 빈 접시(소스 자국만)
export function Dish({ id, x = 0, y = 0, s = 1, eaten = false }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cy="4" rx="32" ry="10" fill="#000" opacity=".3" />
      <ellipse rx="31" ry="10.5" fill="#f8f6f0" stroke="#9a948a" strokeWidth="1" />
      <ellipse rx="22" ry="7" fill="#efece4" stroke="#d8d2c4" strokeWidth=".8" />
      {eaten ? (
        <g>
          {id === 'pasta' ? <path d="M-12 -1 q6 -4 14 -1 q4 2 -2 3" stroke="#e8d49a" strokeWidth="2.4" fill="none" strokeLinecap="round" opacity=".8" /> : <path d="M-10 0 q8 -5 16 -1" stroke="#c2392f" strokeWidth="3" fill="none" strokeLinecap="round" opacity=".55" />}
          <circle cx="9" cy="2" r="1.2" fill={id === 'pasta' ? '#3a2a20' : '#c2392f'} opacity=".6" />
        </g>
      ) : id === 'pasta' ? (
        <g>
          <ellipse cy="-4" rx="18" ry="8" fill="#f0d896" />
          {[-8, -3, 2, 7].map((y, i) => <path key={y} d={`M${-16 + i} ${y - 4} q8 -6 16 -1 q8 5 15 -2`} stroke="#d8b868" strokeWidth="1.6" fill="none" />)}
          <ellipse cx="-2" cy="-9" rx="10" ry="4" fill="#f6e4ae" />
          {[[-8, -8], [2, -11], [7, -5], [-3, -4], [10, -9], [-11, -3]].map(([a, b]) => <path key={`${a}.${b}`} d={`M${a - 2.4} ${b} l2.4 -1.4 l2.4 1.4 l-2.4 1.4z`} fill="#2a1e18" />)}
          <path d="M-6 -16 q-2 -5 1 -9 M2 -16 q2 -5 -1 -9" stroke="#fff" strokeOpacity=".45" strokeWidth="1.2" fill="none" />
        </g>
      ) : (
        <g>
          <path d="M-16 -2 l2 -12 h28 l2 12z" fill="#5a2a4a" />
          <path d="M-16 -2 l2 -4 h28 l2 4z" fill="#c2392f" />
          <path d="M-15 -8 h30" stroke="#7a3a5a" strokeWidth="3" />
          <path d="M-14 -11 h28 l-1 -3 h-26z" fill="#d83a2a" />
          <path d="M-13 -14 q6 -4 13 -1 q7 -4 13 1 l-1 2 h-24z" fill="#f2d070" />
          {[[-6, -15], [4, -16], [9, -14]].map(([a, b]) => <circle key={a} cx={a} cy={b} r="1.3" fill="#c88a2a" />)}
          <path d="M0 -17 q5 -6 10 -2 q-5 4 -10 2z" fill="#3a8a3a" stroke="#1e5a1e" strokeWidth=".6" />
          <path d="M-14 0 q14 4 28 0" stroke="#c2392f" strokeWidth="2.2" fill="none" />
          <path d="M-4 -20 q-2 -5 1 -9" stroke="#fff" strokeOpacity=".45" strokeWidth="1.2" fill="none" />
        </g>
      )}
    </g>
  );
}

// 식기(F 포크 · K 나이프 · S 숟가락 · L 국자 · W 거품기 · T 집게) — 가운데 원점, 세로 약 32
export function Tool({ k, x = 0, y = 0, s = 1, c = '#c8ccd2' }) {
  const st = { stroke: '#4a4e56', strokeWidth: 1, fill: c };
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {k === 'F' && <g><rect x="-1.6" y="-2" width="3.2" height="18" rx="1.6" {...st} /><path d="M-5 -16 v8 q0 6 5 6 q5 0 5 -6 v-8" {...st} fill="none" strokeWidth="2.6" stroke={c} /><path d="M-1.7 -16 v8 M1.7 -16 v8" stroke={c} strokeWidth="1.8" /><path d="M-5 -16 v8 q0 6 5 6 q5 0 5 -6 v-8" stroke="#4a4e56" strokeWidth=".6" fill="none" /></g>}
      {k === 'K' && <g><rect x="-1.8" y="2" width="3.6" height="14" rx="1.8" {...st} /><path d="M-2 2 v-18 q6 2 5 14 l-1 4z" {...st} /></g>}
      {k === 'S' && <g><rect x="-1.6" y="-2" width="3.2" height="18" rx="1.6" {...st} /><ellipse cy="-9" rx="5.6" ry="8" {...st} /><ellipse cx="-1.4" cy="-11" rx="1.8" ry="3" fill="#fff" opacity=".6" /></g>}
      {k === 'L' && <g><path d="M0 -16 v24" stroke="#4a4e56" strokeWidth="3.4" strokeLinecap="round" /><path d="M0 -16 v24" stroke={c} strokeWidth="2" strokeLinecap="round" /><path d="M-8 8 q8 12 16 0z" {...st} /><path d="M0 -16 q-4 -2 -2 -5" stroke={c} strokeWidth="2" fill="none" /></g>}
      {k === 'W' && <g><rect x="-1.8" y="4" width="3.6" height="12" rx="1.8" {...st} />{[-6, -3, 0, 3, 6].map((d) => <path key={d} d={`M0 4 q${d} -10 0 -20`} stroke="#4a4e56" strokeWidth="1" fill="none" />)}<path d="M0 4 q-6 -10 0 -20 q6 10 0 20" stroke={c} strokeWidth="1.4" fill="none" /></g>}
      {k === 'T' && <g><path d="M-2 14 l-5 -28 q-1 -3 2 -2 l5 26 M2 14 l5 -28 q1 -3 -2 -2 l-5 26" {...st} /><circle cy="14" r="3" {...st} /></g>}
    </g>
  );
}

// ── 가방 아이콘(40×40) ──
const I = ({ children }) => <svg viewBox="0 0 40 40" width="100%" height="100%" style={{ display: 'block' }}>{children}</svg>;
const ICONS = {
  o1_memo: <I><path d="M8 6 h22 l2 28 h-24z" fill="#f2ecd4" stroke="#6a5a3a" transform="rotate(-5 20 20)" /><path d="M12 13 q5 -3 9 0 t8 0 M12 19 h14 M12 24 h10" stroke="#3a6ab8" strokeWidth="1.6" fill="none" transform="rotate(-5 20 20)" /><path d="M24 26 l6 -6 M24 20 l6 6" stroke="#c2392f" strokeWidth="2" transform="rotate(-5 20 20)" /></I>,
  o1_menu: <I><rect x="9" y="4" width="22" height="32" rx="2" fill="#1e2a22" stroke="#c9a24a" /><rect x="12" y="8" width="16" height="2.4" fill="#f2e8cc" />{[14, 19, 24, 29].map((y) => <g key={y}><rect x="12" y={y} width="10" height="1.6" fill="#e8e0c8" /><rect x="24" y={y} width="4" height="1.6" fill="#f2c84a" /></g>)}</I>,
  o1_book: <I><rect x="7" y="6" width="26" height="29" rx="2" fill="#5a1a22" stroke="#2a0a0e" /><rect x="10" y="9" width="20" height="23" fill="#f4ecd8" />{[13, 17, 21, 25, 29].map((y) => <rect key={y} x="12" y={y} width="15" height="1.4" fill="#6a5a4a" />)}<rect x="18" y="4" width="4" height="10" fill="#c2392f" /></I>,
  o1_card: <I><rect x="5" y="11" width="30" height="19" rx="3" fill="#2a3a5a" stroke="#0e1424" /><rect x="5" y="15" width="30" height="4" fill="#111" /><rect x="8" y="22" width="9" height="6" rx="1" fill="#e8d6a8" /><circle cx="12.5" cy="24" r="1.6" fill="#8a6a40" /><rect x="20" y="23" width="12" height="1.6" fill="#c8d0e0" /><rect x="20" y="26" width="8" height="1.4" fill="#c8d0e0" /></I>,
  o2_order: <I><path d="M10 4 h20 v32 l-3 -2 l-3 2 l-3 -2 l-3 2 l-3 -2 l-3 2 l-2 -2z" fill="#f8f4e8" stroke="#6a6458" />{[10, 14, 18, 22, 26].map((y) => <rect key={y} x="13" y={y} width={y % 8 ? 13 : 9} height="1.4" fill="#4a4a50" />)}<rect x="13" y="29" width="10" height="1.6" fill="#c2392f" /></I>,
  o2_recipe: <I><rect x="6" y="6" width="28" height="28" rx="2" fill="#f4ecd8" stroke="#8a6a4a" />{['#5a2a4a', '#c2392f', '#f2d070', '#3a8a3a'].map((c, i) => <rect key={c} x="11" y={27 - i * 5} width="18" height="4" fill={c} />)}<rect x="10" y="9" width="20" height="2" fill="#8a2a22" /></I>,
  o2_truffle: <I><path d="M9 24 q-2 -12 10 -14 q12 -1 13 10 q1 10 -11 11 q-11 1 -12 -7z" fill="#2a1e18" stroke="#0e0806" />{[[14, 18], [20, 14], [25, 19], [18, 24], [26, 25], [13, 26]].map(([x, y]) => <circle key={x + '.' + y} cx={x} cy={y} r="1.6" fill="#4a3a30" />)}<path d="M14 14 q3 -2 6 -2" stroke="#6a5a50" strokeWidth="1.2" fill="none" /></I>,
  o3_bill: <I><rect x="9" y="5" width="22" height="30" fill="#f8f6f0" stroke="#6a6458" /><rect x="12" y="9" width="16" height="3" fill="#2a2a2a" />{[16, 20, 24].map((y) => <g key={y}><rect x="12" y={y} width="10" height="1.4" fill="#5a5a60" /><rect x="25" y={y} width="3" height="1.4" fill="#5a5a60" /></g>)}<rect x="12" y="29" width="16" height="2" fill="#c2392f" /></I>,
  o3_key: <I><circle cx="13" cy="20" r="6" fill="none" stroke="#d8b860" strokeWidth="3.4" /><path d="M19 20 h15 M29 20 v4 M33 20 v3" stroke="#d8b860" strokeWidth="3.4" /><circle cx="13" cy="20" r="6" fill="none" stroke="#6a4a10" strokeWidth=".8" /></I>,
  o3_handle: <I><rect x="6" y="16" width="8" height="8" rx="2" fill="#b8902a" stroke="#5a3a10" /><path d="M14 20 h12 q8 0 8 6" stroke="#5a3a10" strokeWidth="6" strokeLinecap="round" fill="none" /><path d="M14 20 h12 q8 0 8 6" stroke="#d8b860" strokeWidth="4" strokeLinecap="round" fill="none" /></I>,
};
export function ItemIcon({ id }) { return ICONS[id] ?? null; }

// ── 벽 뱃지: 깨끗이 비운 흰 접시 + 엇갈린 포크·나이프 + 작은 트러플 ──
export function OsteriaBadge({ size = 120 }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} style={{ display: 'block', overflow: 'visible' }}>
      <defs>
        <radialGradient id="ob-plate" cx=".42" cy=".38" r=".7"><stop offset="0" stopColor="#ffffff" /><stop offset=".7" stopColor="#ebe8e0" /><stop offset="1" stopColor="#c8c2b4" /></radialGradient>
      </defs>
      <ellipse cx="50" cy="94" rx="34" ry="5" fill="#000" opacity=".3" />
      <circle cx="50" cy="50" r="40" fill="url(#ob-plate)" stroke="#8a847a" strokeWidth="1.6" />
      <circle cx="50" cy="50" r="27" fill="none" stroke="#d8d2c4" strokeWidth="1.4" />
      <circle cx="50" cy="50" r="36" fill="none" stroke="#c9a24a" strokeWidth="1.2" />
      <path d="M38 54 q8 -6 18 -2" stroke="#e8d49a" strokeWidth="2.6" fill="none" strokeLinecap="round" opacity=".7" />
      <path d="M46 60 q6 -3 12 0" stroke="#c2392f" strokeWidth="2.4" fill="none" strokeLinecap="round" opacity=".45" />
      <g transform="translate(50 50) rotate(-35)"><Tool k="F" s={1.6} /></g>
      <g transform="translate(50 50) rotate(35)"><Tool k="K" s={1.6} /></g>
      <path d="M68 28 q-2 -6 5 -7 q7 0 7 6 q0 6 -6 6 q-6 0 -6 -5z" fill="#2a1e18" stroke="#0e0806" />
    </svg>
  );
}
