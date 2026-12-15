// 미니룸 방탈출 문(2026-12-15 3차) — 벽 없이 바닥에 홀로 선 낡은 문. 오른쪽 벽과 같은 기울기(s)로 서 있고,
// 살짝 열린 틈으로 붉은 빛과 눈, 문짝을 붙잡은 하얀 손가락이 보인다. 쇠사슬·핏자국·긁힌 444·바닥으로 새는 안개.
// 크기·위치는 px(SVG 좌표)로 직접 그린다(transform: scale 안 씀). 움직임 줄이기면 정지.
export default function EscapeDoor({ w, h, s = 0.5, reduce }) {
  const T = 5;                                  // 문틀 두께(옆면)
  const W = w + T + 14, H = h + w * s + 16;     // 그림 상자
  const ox = 7, base = h + 8;                   // 문틀 왼쪽 아래 기준점
  const q = (u, z) => [ox + u, base + u * s - z];
  const poly = (...a) => a.map((p) => q(...p).join(',')).join(' ');
  const gap0 = w * 0.62;       // 열린 틈(문짝 끝 ~ 문틀 안쪽)
  const fr = 3.2;                               // 문틀 폭
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true" style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible', pointerEvents: 'none' }}>
      <defs>
        <radialGradient id="edGlow" cx="50%" cy="60%" r="60%"><stop offset="0" stopColor="#ff3018" stopOpacity=".95" /><stop offset=".6" stopColor="#8a0606" stopOpacity=".7" /><stop offset="1" stopColor="#200000" stopOpacity="0" /></radialGradient>
        <linearGradient id="edWood" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#5e3624" /><stop offset="1" stopColor="#2e1910" /></linearGradient>
        <filter id="edBlur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.4" /></filter>
      </defs>
      {/* 바닥 그림자 + 문틈 아래로 번지는 붉은 빛 */}
      <ellipse cx={q(w * 0.5, 0)[0] + 2} cy={q(w * 0.5, 0)[1] + 2} rx={w * 0.62} ry={w * 0.2} fill="#000" opacity=".45" filter="url(#edBlur)" />
      <ellipse cx={q(gap0 + 4, 0)[0] - 4} cy={q(gap0 + 4, 0)[1] + 5} rx={w * 0.34} ry={w * 0.1} fill="#d01a10" opacity=".55" filter="url(#edBlur)">
        {!reduce && <animate attributeName="opacity" values=".35;.7;.4;.6;.35" dur="3.4s" repeatCount="indefinite" />}
      </ellipse>
      {/* 문틀 안쪽(어둠 → 붉은 빛) */}
      <polygon points={poly([fr, 0], [w - fr, 0], [w - fr, h - fr], [fr, h - fr])} fill="#0a0202" />
      <polygon points={poly([gap0, 0], [w - fr, 0], [w - fr, h - fr], [gap0, h - fr])} fill="url(#edGlow)">
        {!reduce && <animate attributeName="opacity" values=".7;1;.55;.95;.7" dur="3.2s" repeatCount="indefinite" />}
      </polygon>
      {/* 틈 속 눈 두 개(가끔 깜빡) */}
      <g opacity=".95">
        {[[0.42, 0.66], [0.58, 0.64]].map(([k, zz], i) => { const [x, y] = q(gap0 + (w - fr - gap0) * k, h * zz); return <ellipse key={i} cx={x} cy={y} rx="1.6" ry="1" fill="#fff0d8" />; })}
        {!reduce && <animate attributeName="opacity" values="0;0;1;1;0;0;1;1;0" keyTimes="0;.2;.22;.5;.52;.7;.72;.95;1" dur="6s" repeatCount="indefinite" />}
      </g>
      {/* 문짝(살짝 열림: 오른쪽 끝이 앞으로 당겨져 옆면이 보임) */}
      <polygon points={poly([fr, 0], [gap0, 0], [gap0, h - fr], [fr, h - fr])} fill="url(#edWood)" stroke="#0b0504" strokeWidth=".8" />
      <polygon points={`${q(gap0, 0).join(',')} ${q(gap0, 0)[0] - 3},${q(gap0, 0)[1] + 2.4} ${q(gap0, h - fr)[0] - 3},${q(gap0, h - fr)[1] + 2.4} ${q(gap0, h - fr).join(',')}`} fill="#140904" />
      {/* 판자 결 · 못 · 긁힌 자국 */}
      {[0.28, 0.52, 0.76].map((z) => <polyline key={z} points={poly([fr + 1, h * z], [gap0 - 1, h * z])} fill="none" stroke="#1a0c06" strokeWidth=".9" />)}
      {[0.3, 0.56].map((k) => <polyline key={k} points={poly([fr + (gap0 - fr) * k, 2], [fr + (gap0 - fr) * k, h - fr - 2])} fill="none" stroke="#2c170d" strokeWidth=".6" />)}
      {(() => { const [x, y] = q(fr + (gap0 - fr) * 0.42, h * 0.42); return <g stroke="#c9b8a0" strokeWidth=".55" opacity=".55">{[0, 1.6, 3.2, 4.8].map((d) => <line key={d} x1={x - 3 + d} y1={y - 6 + d * 0.5} x2={x - 6 + d} y2={y + 6 + d * 0.5} />)}</g>; })()}
      {(() => { const [x, y] = q(fr + (gap0 - fr) * 0.5, h * 0.86); return <text x={x} y={y} textAnchor="middle" fontSize={Math.max(5, w * 0.16)} fontFamily="monospace" fontWeight="700" fill="#a31010" transform={`skewY(${Math.atan(s) * 57.3})`} style={{ transformBox: 'fill-box', transformOrigin: 'center' }}>444</text>; })()}
      {/* 손잡이 + 핏자국 손바닥 */}
      {(() => { const [x, y] = q(gap0 - 3.4, h * 0.48); return <circle cx={x} cy={y} r="1.5" fill="#8a7a52" stroke="#3a2a10" strokeWidth=".5" />; })()}
      {(() => { const [x, y] = q(fr + (gap0 - fr) * 0.35, h * 0.62); return (
        <g fill="#8e0f0f" opacity=".85">
          <ellipse cx={x} cy={y + 2} rx="3.2" ry="3.6" />{[-2.6, -0.9, 0.8, 2.5].map((d, i) => <rect key={i} x={x + d - 0.6} y={y - 4.4 + Math.abs(i - 1.5) * 0.7} width="1.3" height="4.6" rx=".6" />)}
          <path d={`M${x - 1} ${y + 5} v${h * 0.16} M${x + 1.6} ${y + 5} v${h * 0.08}`} stroke="#8e0f0f" strokeWidth=".9" />
        </g>
      ); })()}
      {/* 문짝 끝을 붙잡은 하얀 손가락(틈 안쪽에서) */}
      {(() => { const [x, y] = q(gap0 + 1, h * 0.55); return (
        <g fill="#e9e2d4" stroke="#5a4a40" strokeWidth=".4">
          {!reduce && <animateTransform attributeName="transform" type="translate" values="2 1;0 0;0 0;2 1" keyTimes="0;.3;.8;1" dur="5.5s" repeatCount="indefinite" />}
          {[0, 2.6, 5.2, 7.8].map((d) => <rect key={d} x={x - 3.2} y={y + d - 1} width="4.2" height="1.7" rx=".85" />)}
        </g>
      ); })()}
      {/* 문틀(앞면·옆면) */}
      <polygon points={poly([0, 0], [fr, 0], [fr, h - fr], [w - fr, h - fr], [w - fr, 0], [w, 0], [w, h], [0, h])} fill="#2a160d" stroke="#0b0504" strokeWidth=".8" />
      <polygon points={`${q(w, 0).join(',')} ${q(w, 0)[0] + T},${q(w, 0)[1] - T * 0.5} ${q(w, h)[0] + T},${q(w, h)[1] - T * 0.5} ${q(w, h).join(',')}`} fill="#170b06" stroke="#0b0504" strokeWidth=".6" />
      <polygon points={`${q(0, h).join(',')} ${q(w, h).join(',')} ${q(w, h)[0] + T},${q(w, h)[1] - T * 0.5} ${q(0, h)[0] + T},${q(0, h)[1] - T * 0.5}`} fill="#3a2214" stroke="#0b0504" strokeWidth=".6" />
      {/* 쇠사슬(대각선으로 감긴 고리) + 자물쇠 */}
      {Array.from({ length: 11 }, (_, i) => { const [x, y] = q(fr + 1 + (gap0 - fr - 2) * (i / 10), h * (0.74 - i * 0.045)); return <ellipse key={i} cx={x} cy={y} rx="1.7" ry="1" fill="none" stroke={i % 2 ? '#8d8a80' : '#5d5a52'} strokeWidth="1.1" transform={`rotate(${i % 2 ? 70 : -25} ${x} ${y})`} />; })}
      {(() => { const [x, y] = q(gap0 * 0.55, h * 0.5); return <g><path d={`M${x - 2} ${y - 1} v-2 a2 2 0 0 1 4 0 v2`} fill="none" stroke="#9a948a" strokeWidth=".9" /><rect x={x - 2.8} y={y - 1} width="5.6" height="4.6" rx=".8" fill="#6d6450" /></g>; })()}
      {/* 문틀 위에서 흐르는 핏물 */}
      {[0.2, 0.7].map((k, i) => { const [x, y] = q(w * k, h); return (
        <g key={k}>
          <rect x={x - 0.7} y={y} width="1.4" height={6 + i * 4} rx=".7" fill="#7a0909" />
          {!reduce && <circle cx={x} cy={y + 6 + i * 4} r="1" fill="#7a0909"><animate attributeName="cy" values={`${y + 6 + i * 4};${y + h * 0.9};${y + h * 0.9}`} keyTimes="0;.4;1" dur={`${3.4 + i * 1.3}s`} repeatCount="indefinite" /><animate attributeName="opacity" values="1;1;0" keyTimes="0;.38;.42" dur={`${3.4 + i * 1.3}s`} repeatCount="indefinite" /></circle>}
        </g>
      ); })}
      {/* 바닥으로 새는 안개 */}
      {!reduce && [0, 1, 2].map((i) => { const [x, y] = q(gap0 + 2, 1); return (
        <ellipse key={i} cx={x} cy={y} rx="5" ry="2" fill="#5a0a0a" opacity="0">
          <animate attributeName="cx" values={`${x};${x - 14 - i * 6}`} dur={`${4 + i}s`} begin={`${i * 1.3}s`} repeatCount="indefinite" />
          <animate attributeName="rx" values="4;12" dur={`${4 + i}s`} begin={`${i * 1.3}s`} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;.5;0" dur={`${4 + i}s`} begin={`${i * 1.3}s`} repeatCount="indefinite" />
        </ellipse>
      ); })}
    </svg>
  );
}
