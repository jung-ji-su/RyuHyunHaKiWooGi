// 농장 4단계(1.0.264) — 땅 넓히기 터(LandLot)와 농장 건물 그림(Building: 창고·닭장·외양간, 레벨마다 커지고 장식이 붙는다), 공사 효과(BuildFx).
// 장면 Box(position: relative) 안에 둔다. 위치는 left/top px. 규칙은 lib/farm.js(LAND·STORE)·lib/ranch.js(BUILDINGS).
import { Box } from '@mui/material';
import { LockTag } from './FarmLevel';

const jua = "'Jua',sans-serif";
// eslint-disable-next-line react-refresh/only-export-components -- 장면 Box에 펼쳐 넣는 keyframes
export const BUILD_KF = {
  '@keyframes fbShake': { '0%,100%': { transform: 'translateX(0) rotate(0)' }, '20%': { transform: 'translateX(-2px) rotate(-1.5deg)' }, '40%': { transform: 'translateX(2px) rotate(1.5deg)' }, '60%': { transform: 'translateX(-1px)' }, '80%': { transform: 'translateX(1px)' } },
  '@keyframes fbGrow': { '0%': { transform: 'scale(.55)' }, '55%': { transform: 'scale(1.18)' }, '75%': { transform: 'scale(.94)' }, '100%': { transform: 'scale(1)' } },
  '@keyframes fbDust': { '0%': { transform: 'translate(0,0) scale(.4)', opacity: 0.95 }, '100%': { transform: 'translate(var(--dx),var(--dy)) scale(1.5)', opacity: 0 } },
  '@keyframes fbStar': { '0%': { transform: 'translate(0,0) scale(.3) rotate(0)', opacity: 1 }, '100%': { transform: 'translate(var(--dx),var(--dy)) scale(1.1) rotate(200deg)', opacity: 0 } },
  '@keyframes fbHammer': { '0%,100%': { transform: 'rotate(-35deg)' }, '50%': { transform: 'rotate(25deg)' } },
  '@keyframes fbBed': { '0%': { transform: 'translateY(18px) scale(.3)', opacity: 0 }, '60%': { transform: 'translateY(-6px) scale(1.12)', opacity: 1 }, '100%': { transform: 'translateY(0) scale(1)', opacity: 1 } },
  '@keyframes fbSign': { '0%,100%': { transform: 'rotate(-3deg)' }, '50%': { transform: 'rotate(3deg)' } },
};

// 건물 그림(SVG 60×50 판에 그린다). 레벨이 오르면 넓어지고(lv2 덧채·lv3 사일로나 풍향계) 장식이 붙는다.
function Art({ kind, lv }) {
  const ink = '#3a2618', S = { stroke: ink, strokeWidth: 1.2, strokeLinejoin: 'round' };
  const wall = kind === 'coop' ? '#fff4e2' : kind === 'barn' ? '#d8574a' : '#b98352', roof = kind === 'coop' ? '#e0513f' : kind === 'barn' ? '#a83a30' : '#6b4429';
  const trim = kind === 'barn' ? '#f3e1c2' : '#8a5a33';
  return (
    <svg viewBox="0 0 60 50" width="100%" height="100%" style={{ display: 'block', overflow: 'visible' }} aria-hidden="true">
      {lv >= 3 && kind !== 'coop' && (   // 사일로
        <g><rect x="45" y="12" width="12" height="36" fill="#c9d3dc" {...S} /><path d="M45 12 Q51 3 57 12 Z" fill="#8fa3b4" {...S} />{[20, 28, 36, 44].map((y) => <line key={y} x1="45" x2="57" y1={y} y2={y} stroke="#8fa3b4" strokeWidth="1" />)}</g>
      )}
      {lv >= 2 && (   // 덧채
        <g><rect x={kind === 'coop' ? 34 : 30} y="26" width="16" height="22" fill={wall} {...S} /><path d={`M${kind === 'coop' ? 32 : 28} 27 L${kind === 'coop' ? 42 : 38} 18 L${kind === 'coop' ? 52 : 48} 27 Z`} fill={roof} {...S} />
          {kind === 'store' ? <g><rect x="33" y="34" width="10" height="14" fill="#7a4c2e" {...S} /><line x1="33" y1="34" x2="43" y2="48" stroke={ink} strokeWidth="1" /><line x1="43" y1="34" x2="33" y2="48" stroke={ink} strokeWidth="1" /></g>
            : kind === 'coop' ? <g><circle cx="42" cy="36" r="3.4" fill="#3a2618" /><rect x="36" y="42" width="12" height="2" fill="#a0703c" /></g>
            : <g><rect x="35" y="30" width="7" height="6" fill="#f0c040" {...S} /><rect x="34" y="38" width="9" height="10" fill={trim} {...S} /></g>}
        </g>
      )}
      {/* 본채 */}
      {kind === 'coop'
        ? <g><rect x="6" y="40" width="3" height="9" fill="#8a5a33" /><rect x="27" y="40" width="3" height="9" fill="#8a5a33" />
            <rect x="4" y="22" width="28" height="19" fill={wall} {...S} /><path d="M1 23 L18 9 L35 23 Z" fill={roof} {...S} />
            <circle cx="18" cy="31" r="4.2" fill="#3a2618" /><path d="M24 41 L36 49" stroke="#a0703c" strokeWidth="3" />{[0, 1, 2].map((k) => <line key={k} x1={26 + k * 3.4} y1={42.4 + k * 2.3} x2={27.4 + k * 3.4} y2={41.4 + k * 2.3} stroke={ink} strokeWidth=".8" />)}
            {lv >= 3 && <g><line x1="18" y1="9" x2="18" y2="1" stroke={ink} strokeWidth="1.2" /><path d="M14 3 L22 3 L20 0 Z" fill="#f2b632" {...S} /></g>}</g>
        : <g><rect x="2" y="20" width="30" height="28" fill={wall} {...S} /><path d="M-1 21 L17 5 L35 21 Z" fill={roof} {...S} />
            {kind === 'barn'
              ? <g><rect x="11" y="31" width="12" height="17" fill={trim} {...S} /><line x1="11" y1="31" x2="23" y2="48" stroke={ink} strokeWidth="1" /><line x1="23" y1="31" x2="11" y2="48" stroke={ink} strokeWidth="1" /><rect x="13" y="22" width="8" height="6" fill={lv >= 2 ? '#f0c040' : trim} {...S} /></g>
              : <g><rect x="10" y="30" width="14" height="18" fill="#7a4c2e" {...S} />{[0, 1, 2].map((k) => <line key={k} x1={10 + k * 4.7} y1="30" x2={10 + k * 4.7} y2="48" stroke={ink} strokeWidth=".8" />)}<rect x="6" y="23" width="6" height="5" fill="#bfe6ff" {...S} /><rect x="22" y="23" width="6" height="5" fill="#bfe6ff" {...S} /></g>}
          </g>}
      {kind === 'store' && lv >= 2 && <g><rect x="-6" y="40" width="8" height="8" fill="#d9a066" {...S} /><rect x="-4" y="33" width="7" height="7" fill="#c98b4e" {...S} /></g>}
      {kind === 'coop' && lv >= 2 && <g>{[0, 1, 2, 3].map((k) => <rect key={k} x={-8 + k * 4} y="42" width="2" height="7" fill="#f3e1c2" stroke="#9c6a3c" strokeWidth=".6" />)}<rect x="-8" y="44" width="14" height="1.6" fill="#f3e1c2" /></g>}
    </svg>
  );
}

// 건물: 레벨에 따라 커진다. busy = 공사 중(흔들림), pop = 막 올라감(통통 커짐). onTap이 있으면 눌러서 건물 탭으로.
export function Building({ kind, lv, x, bottom, w, busy = false, pop = false, reduce = false, onTap, label, z = 40 }) {
  const ww = w * (lv >= 3 ? 1.32 : lv >= 2 ? 1.16 : 1), hh = ww * (50 / 60);
  return (
    <Box component={onTap ? 'button' : 'div'} type={onTap ? 'button' : undefined} data-building={kind} onClick={onTap} aria-label={label}
      sx={{ position: 'absolute', left: x - ww / 2, top: bottom - hh, width: ww, height: hh, p: 0, border: 'none', bgcolor: 'transparent', cursor: onTap ? 'pointer' : 'default', zIndex: z, WebkitTapHighlightColor: 'transparent', pointerEvents: onTap ? 'auto' : 'none' }}>
      <Box sx={{ width: '100%', height: '100%', transformOrigin: '50% 100%', animation: reduce ? 'none' : busy ? 'fbShake .28s linear infinite' : pop ? 'fbGrow .7s ease-out' : 'none' }}>
        <Art kind={kind} lv={lv} />
      </Box>
    </Box>
  );
}

// 공사 효과: 먼지 뭉게뭉게 + 망치 + (done이면) 별 터짐
export function BuildFx({ x, y, done = false, reduce = false }) {
  if (reduce) return null;
  return (
    <Box aria-hidden="true" sx={{ position: 'absolute', left: x, top: y, width: 0, height: 0, zIndex: 2950, pointerEvents: 'none' }}>
      {!done && <Box sx={{ position: 'absolute', left: 6, top: -34, fontSize: '1.3rem', transformOrigin: '20% 90%', animation: 'fbHammer .28s ease-in-out infinite' }}>🔨</Box>}
      {!done && Array.from({ length: 6 }, (_, k) => <Box key={k} sx={{ position: 'absolute', left: -8, top: -8, width: 16, height: 16, borderRadius: '50%', bgcolor: k % 2 ? '#e9d6b0' : '#d6c3a0', '--dx': `${(k - 2.5) * 12}px`, '--dy': `${-10 - (k % 3) * 8}px`, animation: `fbDust .7s ease-out ${k * 0.11}s infinite` }} />)}
      {done && Array.from({ length: 10 }, (_, k) => { const t = (k / 10) * Math.PI * 2; return <Box key={k} sx={{ position: 'absolute', left: -7, top: -7, fontSize: k % 2 ? '12px' : '16px', '--dx': `${Math.round(Math.cos(t) * 50)}px`, '--dy': `${Math.round(Math.sin(t) * 40) - 14}px`, animation: `fbStar .8s ease-out ${(k % 3) * 0.05}s both` }}>{k % 3 ? '✦' : '⭐'}</Box>; })}
    </Box>
  );
}

// 땅 넓히기 터: 밭(장면) 맨 아래 풀밭 + 말뚝·밧줄 + 팻말(가격 또는 🔒 레벨). digging이면 흙이 튀고 말뚝이 흔들린다.
export function LandLot({ W, top, h, step, locked, onTap, digging = false, reduce = false, disabled = false }) {
  const stakes = 7;
  return (
    <Box data-land-lot sx={{ position: 'absolute', left: 0, top, width: W, height: h, zIndex: 1 }}>
      <svg width={W} height={h} aria-hidden="true" style={{ position: 'absolute', inset: 0 }}>
        <rect y={h * 0.12} width={W} height={h * 0.88} fill="#a9d98c" />
        {Array.from({ length: 16 }, (_, k) => { const x = ((k * 0.063 + ((k * 31) % 5) * 0.01) % 0.97) * W, y = h * (0.3 + ((k * 7) % 5) * 0.12); return <g key={k} fill={k % 2 ? '#6fb85a' : '#7cc06a'}><rect x={x} y={y} width="2" height="5" /><rect x={x + 3} y={y + 1} width="2" height="4" /></g>; })}
        <line x1={W * 0.04} x2={W * 0.96} y1={h * 0.24} y2={h * 0.24} stroke="#c9a46a" strokeWidth="2" strokeDasharray="6 4" />
      </svg>
      {Array.from({ length: stakes }, (_, k) => (
        <Box key={k} sx={{ position: 'absolute', left: W * (0.04 + (k * 0.92) / (stakes - 1)) - 3, top: h * 0.08, width: 6, height: h * 0.3, borderRadius: '2px', bgcolor: '#e9d6b0', border: '1.5px solid #9c6a3c', transformOrigin: '50% 100%', animation: digging && !reduce ? `fbSign .22s ease-in-out ${k * 0.04}s infinite` : 'none' }} />
      ))}
      {digging && !reduce && [0.2, 0.5, 0.8].flatMap((fx, j) => [-14, -5, 6, 15].map((dx, k) => (
        <Box key={`${j}${k}`} aria-hidden="true" sx={{ position: 'absolute', left: W * fx, top: h * 0.55, width: 5, height: 5, bgcolor: k % 2 ? '#7a4c2e' : '#a37045', '--dx': `${dx * 1.6}px`, '--dy': `${-16 - (k % 2) * 10}px`, animation: `fbDust .55s ease-out ${(j * 0.12 + k * 0.05).toFixed(2)}s infinite` }} />
      )))}
      <Box component="button" type="button" data-buy-land disabled={disabled || locked} onClick={onTap}
        sx={{ position: 'absolute', left: '50%', top: h * 0.34, translate: '-50% 0', minHeight: 40, px: '12px', borderRadius: '10px', border: '2px solid #8a5a33', bgcolor: locked ? 'rgba(255,253,244,.8)' : '#fffdf4', boxShadow: '0 3px 0 #8a5a33', cursor: locked ? 'default' : 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontFamily: jua, fontSize: '0.86rem', color: '#5a3a20', zIndex: 2700, WebkitTapHighlightColor: 'transparent', animation: !locked && !digging && !reduce ? 'fbSign 2.4s ease-in-out infinite' : 'none', '&:active': { translate: '-50% 2px', boxShadow: '0 1px 0 #8a5a33' } }}>
        🪧 땅 넓히기 {locked ? <LockTag lv={step.lv} /> : <Box component="span" sx={{ color: '#b07a12' }}>🪙 {step.price}</Box>}
      </Box>
    </Box>
  );
}
