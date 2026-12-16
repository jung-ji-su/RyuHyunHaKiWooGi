// 공포 테마 작은 그림(2026-12-15) — 가방 물건 아이콘·기호 다이얼 기호·깜짝 얼굴·벽 뱃지(444번째 햄찌 박제).
import { memo } from 'react';

// ── 가방 물건 아이콘(40×40) ─────────────────────────────
const I = ({ children }) => <svg viewBox="0 0 40 40" width="100%" height="100%" style={{ display: 'block' }}>{children}</svg>;
const Page = ({ c = '#e3dcc8', blood }) => <I><path d="M9 5 h18 l5 5 v25 h-23z" fill={c} stroke="#5a4e3a" /><path d="M27 5 v5 h5" fill="none" stroke="#5a4e3a" />{[13, 17, 21, 25].map((y) => <rect key={y} x="12" y={y} width="16" height="1.6" fill="#6a6050" />)}{blood && <ellipse cx="24" cy="30" rx="6" ry="4" fill="#7a0909" />}</I>;
const ICONS = {
  r1_diary: <I><rect x="8" y="6" width="24" height="29" rx="2" fill="#c98aa6" /><rect x="11" y="8" width="20" height="25" fill="#e6b7c9" /><text x="21" y="25" fontSize="12" textAnchor="middle" fill="#7a2a4a">♡</text></I>,
  r1_torn: <I><path d="M9 6 h22 v12 l-3 3 l3 3 l-4 3 l4 3 v6 h-22z" fill="#e3dcc8" stroke="#5a4e3a" />{[12, 16, 20].map((y) => <rect key={y} x="12" y={y} width="12" height="1.6" fill="#6a6050" />)}</I>,
  r1_photo: <I><rect x="9" y="6" width="22" height="27" fill="#eeeae0" transform="rotate(-6 20 20)" /><rect x="11" y="8" width="18" height="16" fill="#3a3a48" transform="rotate(-6 20 20)" /><circle cx="19" cy="16" r="3" fill="#d9c7b6" /></I>,
  r1_last: <Page c="#d9c9aa" blood />,
  r1_mom: <Page c="#e9e2cf" />,
  r1_block_circle: <I><defs><radialGradient id="ii-d4544a" cx=".35" cy=".3" r=".8"><stop offset="0" stopColor="#f08a7e" /><stop offset=".6" stopColor="#d4544a" /><stop offset="1" stopColor="#7a2a24" /></radialGradient></defs><path d="M9 21 a11 11 0 1 0 22 0 a11 11 0 1 0 -22 0z" fill="#000" opacity=".45" transform="translate(4 5)" /><path d="M9 21 a11 11 0 1 0 22 0 a11 11 0 1 0 -22 0z" fill="#7a2a24" transform="translate(2.4 2.6)" /><path d="M9 21 a11 11 0 1 0 22 0 a11 11 0 1 0 -22 0z" fill="url(#ii-d4544a)" /><path d="M9 21 a11 11 0 1 0 22 0 a11 11 0 1 0 -22 0z" fill="none" stroke="#f08a7e" strokeOpacity=".5" strokeWidth=".8" /><path d="M12 18 q8 -2 16 1 M11 24 q9 2 18 -1" stroke="#7a2a24" strokeOpacity=".5" strokeWidth=".6" fill="none" /></I>,
  r1_block_tri: <I><defs><radialGradient id="ii-e0b43a" cx=".35" cy=".3" r=".8"><stop offset="0" stopColor="#ffe08a" /><stop offset=".6" stopColor="#e0b43a" /><stop offset="1" stopColor="#7a5a14" /></radialGradient></defs><path d="M20 8 L33 31 H7z" fill="#000" opacity=".45" transform="translate(4 5)" /><path d="M20 8 L33 31 H7z" fill="#7a5a14" transform="translate(2.4 2.6)" /><path d="M20 8 L33 31 H7z" fill="url(#ii-e0b43a)" /><path d="M20 8 L33 31 H7z" fill="none" stroke="#ffe08a" strokeOpacity=".5" strokeWidth=".8" /><path d="M12 18 q8 -2 16 1 M11 24 q9 2 18 -1" stroke="#7a5a14" strokeOpacity=".5" strokeWidth=".6" fill="none" /></I>,
  r1_block_sq: <I><defs><radialGradient id="ii-4a8ad4" cx=".35" cy=".3" r=".8"><stop offset="0" stopColor="#8ec0ff" /><stop offset=".6" stopColor="#4a8ad4" /><stop offset="1" stopColor="#1f4a7a" /></radialGradient></defs><path d="M9 10 h22 v22 h-22z" fill="#000" opacity=".45" transform="translate(4 5)" /><path d="M9 10 h22 v22 h-22z" fill="#1f4a7a" transform="translate(2.4 2.6)" /><path d="M9 10 h22 v22 h-22z" fill="url(#ii-4a8ad4)" /><path d="M9 10 h22 v22 h-22z" fill="none" stroke="#8ec0ff" strokeOpacity=".5" strokeWidth=".8" /><path d="M12 18 q8 -2 16 1 M11 24 q9 2 18 -1" stroke="#1f4a7a" strokeOpacity=".5" strokeWidth=".6" fill="none" /></I>,
  r1_key: <I><defs><linearGradient id="ii-brass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e8c87a" /><stop offset=".5" stopColor="#8e6b3a" /><stop offset="1" stopColor="#4a3418" /></linearGradient></defs><g transform="translate(1.5 2)" opacity=".45" stroke="#000" strokeWidth="3.5" fill="none"><circle cx="12" cy="20" r="6" /><path d="M18 20 h16 M29 20 v5 M33 20 v4" /></g><circle cx="12" cy="20" r="6" fill="none" stroke="url(#ii-brass)" strokeWidth="3.5" /><path d="M18 20 h16 M29 20 v5 M33 20 v4" stroke="url(#ii-brass)" strokeWidth="3.5" /><path d="M8 16 a6 6 0 0 1 6 -2 M19 18.6 h12" stroke="#fff3c8" strokeWidth=".8" opacity=".7" fill="none" /><circle cx="26" cy="20" r="2" fill="#5a0909" /></I>,
  r2_chart: <I><rect x="9" y="6" width="22" height="29" fill="#7b5a3a" /><rect x="11" y="10" width="18" height="23" fill="#eef0e8" /><rect x="16" y="4" width="8" height="5" fill="#aaa" />{[14, 18, 22, 26].map((y) => <rect key={y} x="13" y={y} width="12" height="1.6" fill="#666" />)}</I>,
  r2_nurse: <Page c="#ded6c2" />,
  r2_ledger: <I><rect x="7" y="8" width="26" height="25" fill="#2a1a12" /><rect x="9" y="10" width="22" height="21" fill="#d8cdb0" />{[13, 17, 21, 25].map((y) => <rect key={y} x="11" y={y} width="18" height="1.4" fill="#5a4e3a" />)}<rect x="11" y="27" width="10" height="2" fill="#9b0d0d" /></I>,
  r2_memo: <Page c="#cfc7b3" />,
  r2_band: <I><rect x="6" y="15" width="28" height="10" rx="5" fill="#eef0e8" stroke="#6a706a" /><rect x="12" y="17" width="14" height="6" fill="#fff" stroke="#9aa09a" strokeWidth=".6" /><rect x="14" y="19" width="9" height="1.2" fill="#333" /><circle cx="30" cy="20" r="1.6" fill="#9b0d0d" /></I>,
  r2_film: <I><rect x="7" y="6" width="26" height="29" fill="#0b1320" stroke="#9fc4e8" /><ellipse cx="20" cy="15" rx="6" ry="5" fill="none" stroke="#cfe6ff" strokeWidth="1.5" /><path d="M20 20 v12 M15 24 q5 -3 10 0 M15 28 q5 -3 10 0" stroke="#cfe6ff" strokeWidth="1.3" fill="none" /></I>,
  r2_handle: <I><defs><linearGradient id="ii-steel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#eef0ec" /><stop offset=".45" stopColor="#9a9f9a" /><stop offset="1" stopColor="#4a4e4a" /></linearGradient></defs><rect x="8" y="19" width="26" height="8" rx="4" fill="#000" opacity=".4" /><rect x="6" y="16" width="26" height="8" rx="4" fill="url(#ii-steel)" stroke="#5c625e" strokeWidth="1" /><rect x="28" y="12" width="6" height="16" rx="2" fill="url(#ii-steel)" stroke="#4a4e4a" strokeWidth=".8" /><rect x="9" y="17.4" width="16" height="1.2" rx=".6" fill="#fff" opacity=".7" /></I>,
  r3_book: <I><rect x="7" y="7" width="26" height="27" rx="2" fill="#3a2418" stroke="#120a08" /><path d="M20 12 l5 12 l-12 -7 h14 l-12 7z" fill="none" stroke="#a8301f" strokeWidth="1.4" /></I>,
  r3_dollnote: <Page c="#d8c9a6" blood />,
  r3_letter: <Page c="#efe6cf" />,
  r3_bone: <I><defs><radialGradient id="ii-bone" cx=".35" cy=".3" r=".8"><stop offset="0" stopColor="#fbf4de" /><stop offset=".6" stopColor="#dcd1b2" /><stop offset="1" stopColor="#8a7e62" /></radialGradient></defs><path d="M10 26 q-4 -2 -2 -6 q4 -2 6 1 l12 -8 q0 -4 4 -4 q4 2 2 6 q4 2 2 6 q-4 2 -6 -1 l-12 8 q0 4 -4 4 q-4 -2 -2 -6z" fill="#000" opacity=".4" transform="translate(2 3)" /><path d="M10 26 q-4 -2 -2 -6 q4 -2 6 1 l12 -8 q0 -4 4 -4 q4 2 2 6 q4 2 2 6 q-4 2 -6 -1 l-12 8 q0 4 -4 4 q-4 -2 -2 -6z" fill="url(#ii-bone)" stroke="#7a6e54" /><path d="M15 21 l10 -7" stroke="#fff" strokeWidth=".8" opacity=".5" /></I>,
  r3_hand: <I><path d="M8 32 L30 10" stroke="#1a0f0a" strokeWidth="3.5" strokeLinecap="round" /><path d="M30 10 l-8 2 l6 6z" fill="#1a0f0a" /><circle cx="8" cy="32" r="3" fill="#6b4f2a" /></I>,
  r3_ribbon: <I><path d="M8 14 q12 -8 12 6 q0 -14 12 -6 q-2 10 -12 6 q-10 4 -12 -6z M20 20 l-6 14 M20 20 l6 14" fill="#c22a4a" stroke="#6a0f22" strokeWidth="1.5" /></I>,
};

export function ItemIcon({ id }) { return ICONS[id] ?? null; }

// ── 기호(문 다이얼·케이지 표식) ─────────────────────────────
export function Sym({ id, c = '#d8cfb4' }) {
  return (
    <svg viewBox="-20 -20 40 40" width="100%" height="100%" style={{ display: 'block' }}>
      {id === 'moon' && <path d="M6 -14 a15 15 0 1 0 0 28 a11 11 0 1 1 0 -28z" fill={c} />}
      {id === 'hand' && <g fill={c}><rect x="-9" y="-2" width="18" height="16" rx="6" />{[-8, -3, 2, 7].map((x, i) => <rect key={x} x={x - 2} y={-14 + Math.abs(i - 1.5) * 2} width="4" height="14" rx="2" />)}<rect x="8" y="2" width="4" height="10" rx="2" transform="rotate(-35 10 6)" /></g>}
      {id === 'eye' && <g><path d="M-16 0 q16 -16 32 0 q-16 16 -32 0z" fill={c} /><circle r="6" fill="#120a08" /><circle cx="2" cy="-2" r="1.8" fill={c} /></g>}
      {id === 'spider' && <g stroke={c} strokeWidth="2.2" fill={c}><circle r="5" /><circle cy="-7" r="3" />{[-1, 1].map((s) => [-8, -3, 2, 7].map((y, i) => <path key={`${s}${y}`} d={`M${s * 4} ${y / 2} q${s * 8} ${-6 + i * 3} ${s * 14} ${y}`} fill="none" />))}</g>}
      {id === 'skull' && <g fill={c}><circle cy="-3" r="12" /><rect x="-7" y="6" width="14" height="8" rx="2" /><circle cx="-5" cy="-3" r="3.4" fill="#120a08" /><circle cx="5" cy="-3" r="3.4" fill="#120a08" /><path d="M0 2 l-2 4 h4z" fill="#120a08" /></g>}
      {id === 'key' && <g stroke={c} strokeWidth="3.4" fill="none"><circle cx="-8" cy="0" r="6" /><path d="M-2 0 h18 M11 0 v6 M15 0 v5" /></g>}
    </svg>
  );
}

// ── 깜짝 얼굴(전체 화면) ─────────────────────────────
export const ScareFace = memo(function ScareFace({ kind }) {
  const pale = kind === 'window' || kind === 'mirror' || kind === 'curtain';
  return (
    <svg viewBox="0 0 300 400" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" style={{ display: 'block' }}>
      <rect width="300" height="400" fill={kind === 'final' ? '#1a0000' : '#000'} />
      {kind === 'grab' ? (
        <g>
          {[[150, 220, 0, 3.6], [80, 300, -30, 2.6], [230, 300, 30, 2.4]].map(([x, y, r, s], i) => (
            <g key={i} transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`} fill="#c9b9a6">
              <ellipse cx="0" cy="10" rx="14" ry="18" />
              {[-11, -4, 3, 10].map((dx, k) => <rect key={k} x={dx - 3} y={-30 + Math.abs(k - 1.5) * 3} width="6" height="30" rx="3" />)}
              <path d="M-12 18 q10 10 24 0" stroke="#6e0a0a" strokeWidth="4" fill="none" />
              {[-11, -4, 3, 10].map((dx, k) => <rect key={`n${k}`} x={dx - 2.6} y={-30 + Math.abs(k - 1.5) * 3} width="5.2" height="6" rx="2" fill="#3a0505" />)}
            </g>
          ))}
          <rect width="300" height="400" fill="#8a0000" opacity=".25" />
        </g>
      ) : (
        <g>
          {kind === 'mirror' || kind === 'curtain' ? <path d="M40 400 L60 120 q90 -120 180 0 L260 400z" fill="#0d0d0d" /> : null}
          <ellipse cx="150" cy="190" rx={kind === 'doll' ? 110 : 96} ry={kind === 'doll' ? 120 : 136} fill={kind === 'final' ? '#d9c7b6' : kind === 'doll' ? '#e6d6c6' : kind === 'dark' ? '#3a2a22' : pale ? '#cfd8d2' : '#bfb2a2'} />
          {kind === 'doll' && <path d="M40 150 q110 -140 220 0 q-20 -70 -110 -80 q-90 10 -110 80z" fill="#2a1a12" />}
          {kind === 'final' && <path d="M50 120 q100 -110 200 0 q10 -60 -100 -90 q-110 30 -100 90z M40 120 q-30 120 10 260 M260 120 q30 120 -10 260" fill="#120a08" stroke="#120a08" strokeWidth="18" />}
          {/* 눈 */}
          {[110, 190].map((x) => (
            <g key={x}>
              <ellipse cx={x} cy="170" rx="26" ry={kind === 'dark' ? 14 : 22} fill={kind === 'doll' || kind === 'dark' || kind === 'final' ? '#fff' : '#000'} />
              <circle cx={x} cy="172" r={kind === 'doll' ? 12 : 9} fill={kind === 'doll' || kind === 'dark' || kind === 'final' ? '#c00' : '#fff'} opacity={kind === 'doll' || kind === 'dark' || kind === 'final' ? 1 : 0.08} />
              {(kind === 'doll' || kind === 'final') && <circle cx={x} cy="172" r="4" fill="#000" />}
              {kind !== 'dark' && <path d={`M${x - 8} 192 q4 40 -4 90`} stroke="#6e0a0a" strokeWidth="5" fill="none" />}
            </g>
          ))}
          {/* 입 */}
          {kind === 'final' || kind === 'doll' ? (
            <g><path d="M60 250 q90 90 180 0 q-90 40 -180 0z" fill="#2a0303" />{Array.from({ length: 11 }, (_, i) => <path key={i} d={`M${72 + i * 15} ${256 + Math.sin(i / 10 * Math.PI) * 26} l6 ${i % 2 ? 14 : -10} l6 ${i % 2 ? -14 : 10}`} fill="#efe8d8" />)}<path d="M60 250 L20 214 M240 250 L280 214" stroke="#6e0a0a" strokeWidth="6" /></g>
          ) : <ellipse cx="150" cy="268" rx={kind === 'dark' ? 50 : 26} ry={kind === 'dark' ? 30 : 46} fill="#050505" />}
          {kind === 'window' && [[50, 300, -20], [250, 300, 20]].map(([x, y, r], i) => <g key={i} transform={`translate(${x} ${y}) rotate(${r}) scale(2.2)`} fill="#8a0a0a" opacity=".85"><ellipse cx="0" cy="4" rx="7" ry="8" />{[-6, -2.2, 1.6, 5.4].map((dx, k) => <rect key={k} x={dx - 1.5} y={-12} width="3.2" height="12" rx="1.6" />)}</g>)}
          <rect width="300" height="400" fill={kind === 'final' ? '#ff0000' : '#000'} opacity={kind === 'final' ? 0.12 : 0.15} />
        </g>
      )}
    </svg>
  );
});

// ── 벽 뱃지: 444번째 햄찌 박제(동물 머리 벽 장식) ─────────────────────────────
export const HorrorBadge = memo(function HorrorBadge({ size = 64, glow = true }) {
  return (
    <svg viewBox="0 0 64 70" width={size} height={size * 70 / 64} style={{ display: 'block', overflow: 'visible', filter: glow ? 'drop-shadow(0 0 4px rgba(160,0,0,.55))' : undefined }} aria-hidden="true">
      {/* 방패 판 */}
      <path d="M8 6 h48 v30 q0 22 -24 32 q-24 -10 -24 -32z" fill="#4a2a16" stroke="#1e0f06" strokeWidth="2.5" />
      <path d="M12 10 h40 v25 q0 18 -20 27 q-20 -9 -20 -27z" fill="#6b3d20" />
      <path d="M16 14 q16 6 32 0" stroke="#8a5530" strokeWidth="1.4" fill="none" />
      {/* 머리 */}
      <ellipse cx="32" cy="34" rx="16" ry="14" fill="#d8ccbc" stroke="#2b1d16" strokeWidth="1.6" />
      <ellipse cx="18" cy="22" rx="5" ry="6" fill="#d8ccbc" stroke="#2b1d16" strokeWidth="1.4" /><ellipse cx="18" cy="23" rx="2.6" ry="3.4" fill="#b98a8a" />
      <ellipse cx="46" cy="22" rx="5" ry="6" fill="#d8ccbc" stroke="#2b1d16" strokeWidth="1.4" /><path d="M43 18 l6 8" stroke="#5e0909" strokeWidth="1.4" />
      {/* 뿔 */}
      <path d="M22 20 q-6 -12 -2 -18 q2 8 6 14z M42 20 q6 -12 2 -18 q-2 8 -6 14z" fill="#2a1a12" />
      {/* 눈: 단추 하나, 꿰맨 X 하나 */}
      <circle cx="25" cy="31" r="4" fill="#120a08" /><circle cx="25" cy="31" r="1.4" fill="#c00" />
      <path d="M36 28 l6 6 M42 28 l-6 6" stroke="#120a08" strokeWidth="2" />
      {/* 꿰맨 입 */}
      <path d="M24 41 q8 5 16 0" stroke="#120a08" strokeWidth="1.6" fill="none" />
      {[26, 29, 32, 35, 38].map((x) => <path key={x} d={`M${x} 40 v4`} stroke="#120a08" strokeWidth="1" />)}
      <path d="M25 34 q1 6 -1 10" stroke="#7a0909" strokeWidth="1.4" fill="none" />
      {/* 명판 */}
      <rect x="20" y="52" width="24" height="9" rx="1.5" fill="#b8902e" stroke="#5a4210" />
      <text x="32" y="59" fontSize="7" textAnchor="middle" fill="#3a2a08" fontFamily="serif" fontWeight="700">444</text>
      <path d="M32 62 q1 5 0 7" stroke="#7a0909" strokeWidth="1.6" />
    </svg>
  );
});

// 저승사자(시간 종료) — 검은 두건, 해골 얼굴, 붉은 눈, 큰 낫
export const Reaper = memo(function Reaper() {
  return (
    <svg viewBox="0 0 200 300" width="100%" height="100%" style={{ display: 'block', overflow: 'visible' }}>
      <defs><radialGradient id="rp-g" cx="50%" cy="40%" r="60%"><stop offset="0" stopColor="#3a0000" stopOpacity=".7" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient></defs>
      <ellipse cx="100" cy="120" rx="110" ry="140" fill="url(#rp-g)" />
      <path d="M150 20 q50 10 46 60 q-30 -36 -60 -34z" fill="#c9c6bd" /><path d="M150 20 l-40 270" stroke="#2a1a12" strokeWidth="6" />
      <path d="M100 30 q-56 10 -64 110 q-10 90 -26 160 h180 q-16 -70 -26 -160 q-8 -100 -64 -110z" fill="#140a0c" stroke="#3a1418" strokeWidth="2" /><path d="M70 140 q-6 80 -20 150 M130 140 q6 80 20 150 M100 130 v160" stroke="#050203" strokeWidth="3" fill="none" opacity=".8" />
      <path d="M100 40 q-40 8 -44 70 q20 20 44 20 q24 0 44 -20 q-4 -62 -44 -70z" fill="#000" />
      <ellipse cx="100" cy="92" rx="24" ry="28" fill="#d8d0c0" opacity=".92" />
      <ellipse cx="90" cy="88" rx="7" ry="9" fill="#000" /><ellipse cx="110" cy="88" rx="7" ry="9" fill="#000" />
      <circle cx="90" cy="89" r="2.6" fill="#ff1a1a" /><circle cx="110" cy="89" r="2.6" fill="#ff1a1a" />
      <path d="M96 102 l4 6 l4 -6z" fill="#000" />{[-9, -4.5, 0, 4.5, 9].map((d) => <rect key={d} x={98 + d} y="110" width="3" height="7" fill="#1a1410" />)}
      <path d="M40 160 q-30 40 -20 80 l18 -4 q-4 -30 18 -60z" fill="#050303" /><path d="M160 150 q14 20 6 50" stroke="#050303" strokeWidth="18" fill="none" />
      <g fill="#cfc8b8">{[0, 1, 2, 3].map((k) => <rect key={k} x={150 + k * 5} y="196" width="3.4" height="16" rx="1.5" />)}</g>
    </svg>
  );
});
