// 부리부리랜드 방 그림 도구(2026-12-19) — 1번 테마(비스듬한 미니룸 시점)와 다르게, 정면에서 들여다보는 한 점 투시 방.
// 세계 좌표: X = 좌우(−108 왼쪽 벽 ~ 108 오른쪽 벽), Y = 높이(0 바닥 ~ 210 천장), D = 깊이(1 = 안쪽 벽, 작을수록 앞. 0.395가 화면 아래 끝).
// 화면 = (180 + X/D, 100 + (150 − Y)/D) — 눈높이 Y 150, 소실점 (180, 100). 장면 viewBox 360×480.
// 크기·위치는 SVG 좌표로 직접(HTML 요소에 transform: scale을 쓰지 않음 — iOS 전례). 면 위의 그림은 SVG transform 속성으로 그 면에 맞춘다.
import { shade, pr, poly, front, EYE } from './geo';

// 상자(가구): X0~X1, Y0~Y1, 앞 깊이 D0 ~ 뒤 깊이 D1. 보이는 면만 그린다(소실점 쪽 옆면, 눈높이 아래면 윗면).
// face = 앞면 위 그림(front() 좌표계, 폭 X1−X0, 높이 Y1−Y0), top = 윗면 위 그림(없으면 단색)
export function Cube({ X0, X1, Y0, Y1, D0, D1, c, side, topC, face, edge, grime = true, tex }) {
  const ln = edge ?? shade(c, 0.35);
  const f = [pr(X0, Y1, D0), pr(X1, Y1, D0), pr(X1, Y0, D0), pr(X0, Y0, D0)];
  const b = [pr(X0, Y1, D1), pr(X1, Y1, D1), pr(X1, Y0, D1), pr(X0, Y0, D1)];
  const w = X1 - X0, h = Y1 - Y0;
  return (
    <g>
      {X1 < 0 && <path d={poly(f[1], b[1], b[2], f[2])} fill={side ?? shade(c, 0.6)} stroke={ln} strokeWidth=".8" strokeLinejoin="round" />}
      {X0 > 0 && <path d={poly(f[0], b[0], b[3], f[3])} fill={side ?? shade(c, 0.6)} stroke={ln} strokeWidth=".8" strokeLinejoin="round" />}
      {Y1 < EYE && <path d={poly(f[0], f[1], b[1], b[0])} fill={topC ?? shade(c, 1.18)} stroke={ln} strokeWidth=".8" strokeLinejoin="round" />}
      {Y0 > EYE && <path d={poly(f[3], f[2], b[2], b[3])} fill={shade(c, 0.45)} stroke={ln} strokeWidth=".8" />}
      <g transform={front(X0, Y1, D0)}>
        <rect width={w} height={h} fill={c} />
        {tex && <rect width={w} height={h} fill={`url(#${tex})`} />}
        {grime && <rect width={w} height={h} fill="url(#pk-grime2)" />}
        <rect width={w} height={h} fill="url(#pk-lv)" />
        {face?.({ w, h })}
        <rect width={w} height={h} fill="none" stroke={ln} strokeWidth={0.9} />
      </g>
    </g>
  );
}
// 바닥 그림자(타원, 깊이 D의 바닥)
export const FloorShadow = ({ X, D, rx, ry = rx * 0.28, o = 0.55 }) => { const [x, y] = pr(X, 0, D); return <ellipse cx={x} cy={y} rx={rx / D} ry={ry / D} fill="url(#pk-sh)" opacity={o} pointerEvents="none" />; };

// 방 껍데기: 천장·벽 셋·바닥. wall = { L, R, B } 채우기, floor = 'checker' | 'plank' | 'concrete'
export function Shell({ id, wallB, wallL, wallR, ceil = '#120c14', floor = 'checker', fc = ['#d8d0c0', '#2a2228'], wainscot }) {
  const FB = 1, FF = 0.36;   // 바닥: 안쪽 벽 ~ 화면 아래 밖
  const L = [pr(-108, 210, FF), pr(-108, 210, FB), pr(-108, 0, FB), pr(-108, 0, FF)];
  const R = [pr(108, 210, FB), pr(108, 210, FF), pr(108, 0, FF), pr(108, 0, FB)];
  const B = [pr(-108, 210, 1), pr(108, 210, 1), pr(108, 0, 1), pr(-108, 0, 1)];
  const F = [pr(-108, 0, 1), pr(108, 0, 1), pr(108, 0, FF), pr(-108, 0, FF)];
  // 체크무늬: 깊이를 1/D 간격으로 나눠 앞으로 올수록 칸이 커진다
  const rows = 9, cols = 10;
  const Ds = Array.from({ length: rows + 1 }, (_, i) => 1 / (1 + (i * (1 / FF - 1)) / rows));
  const cells = [];
  if (floor === 'checker') for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const X0 = -108 + (216 * c) / cols, X1 = X0 + 216 / cols;
    cells.push(<path key={`${r}-${c}`} d={poly(pr(X0, 0, Ds[r]), pr(X1, 0, Ds[r]), pr(X1, 0, Ds[r + 1]), pr(X0, 0, Ds[r + 1]))} fill={fc[(r + c) % 2]} />);
  }
  return (
    <g>
      <rect x="-20" y="-20" width="400" height="520" fill={ceil} />
      <path d={poly(...B)} fill={wallB} />
      <path d={poly(...L)} fill={wallL} /><path d={poly(...L)} fill="url(#pk-shL)" />
      <path d={poly(...R)} fill={wallR} /><path d={poly(...R)} fill="url(#pk-shR)" />
      {wainscot && <g>
        <path d={poly(pr(-108, 60, 1), pr(108, 60, 1), pr(108, 0, 1), pr(-108, 0, 1))} fill={wainscot} />
        <path d={poly(pr(-108, 60, FF), pr(-108, 60, 1), pr(-108, 0, 1), pr(-108, 0, FF))} fill={shade(wainscot, 0.8)} />
        <path d={poly(pr(108, 60, 1), pr(108, 60, FF), pr(108, 0, FF), pr(108, 0, 1))} fill={shade(wainscot, 0.75)} />
        <path d={`M${pr(-108, 60, FF).join(' ')} L${pr(-108, 60, 1).join(' ')} L${pr(108, 60, 1).join(' ')} L${pr(108, 60, FF).join(' ')}`} stroke={shade(wainscot, 1.4)} strokeWidth="2" fill="none" />
      </g>}
      <path d={poly(...F)} fill={floor === 'checker' ? fc[0] : floor === 'plank' ? '#4a3424' : '#3a3c3a'} />
      <clipPath id={`${id}-fl`}><path d={poly(...F)} /></clipPath>
      <g clipPath={`url(#${id}-fl)`}>
        {cells}
        {floor === 'plank' && Array.from({ length: 13 }, (_, i) => { const X = -108 + i * 18; return <path key={i} d={`M${pr(X, 0, 1).join(' ')} L${pr(X, 0, FF).join(' ')}`} stroke="#22160e" strokeWidth="1.4" />; })}
        {floor === 'concrete' && <g>{Array.from({ length: 6 }, (_, i) => { const X = -108 + i * 43; return <path key={i} d={`M${pr(X, 0, 1).join(' ')} L${pr(X, 0, FF).join(' ')}`} stroke="#262826" strokeWidth="1.2" />; })}{Ds.filter((_, i) => i % 3 === 0).map((d, i) => <path key={`h${i}`} d={`M${pr(-108, 0, d).join(' ')} L${pr(108, 0, d).join(' ')}`} stroke="#262826" strokeWidth="1.2" />)}</g>}
        <path d={poly(...F)} fill="url(#pk-flsh)" />
      </g>
      {/* 모서리 선 */}
      <path d={`M${pr(-108, 210, FF).join(' ')} L${B[0].join(' ')} L${B[1].join(' ')} L${pr(108, 210, FF).join(' ')} M${B[0].join(' ')} V${B[3][1]} L${pr(-108, 0, FF).join(' ')} M${B[1].join(' ')} V${B[2][1]} L${pr(108, 0, FF).join(' ')} M${B[3].join(' ')} H${B[2][0]}`} stroke="#000" strokeOpacity=".45" strokeWidth="1.4" fill="none" />
    </g>
  );
}

// 공용 정의(장면마다 한 번)
export function KitDefs() {
  return (
    <defs>
      <linearGradient id="pk-lv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".14" /><stop offset=".4" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".42" /></linearGradient>
      <linearGradient id="pk-shL" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#000" stopOpacity=".35" /><stop offset="1" stopColor="#000" stopOpacity=".05" /></linearGradient>
      <linearGradient id="pk-shR" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stopColor="#000" stopOpacity=".42" /><stop offset="1" stopColor="#000" stopOpacity=".08" /></linearGradient>
      <linearGradient id="pk-flsh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity=".45" /><stop offset=".4" stopColor="#000" stopOpacity=".1" /><stop offset="1" stopColor="#000" stopOpacity=".3" /></linearGradient>
      <radialGradient id="pk-sh"><stop offset="0" stopColor="#000" stopOpacity=".8" /><stop offset=".6" stopColor="#000" stopOpacity=".4" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
      <radialGradient id="pk-glow"><stop offset="0" stopColor="#ffe6a8" stopOpacity=".55" /><stop offset=".5" stopColor="#ffd27a" stopOpacity=".16" /><stop offset="1" stopColor="#ffd27a" stopOpacity="0" /></radialGradient>
      <radialGradient id="pk-vig" cx=".5" cy=".5" r=".72"><stop offset=".55" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".6" /></radialGradient>
      <linearGradient id="pk-glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".26" /><stop offset=".3" stopColor="#fff" stopOpacity=".04" /><stop offset=".55" stopColor="#fff" stopOpacity="0" /><stop offset=".62" stopColor="#fff" stopOpacity=".12" /><stop offset=".7" stopColor="#fff" stopOpacity="0" /></linearGradient>
      <linearGradient id="pk-metal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".35" /><stop offset=".45" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".45" /></linearGradient>
      <pattern id="pk-grime2" width="37" height="31" patternUnits="userSpaceOnUse">
        {[[4, 6, 1.2, 0.22], [19, 3, 0.8, 0.2], [30, 14, 1.6, 0.14], [9, 22, 0.9, 0.22], [25, 26, 1.1, 0.18], [14, 15, 0.6, 0.28]].map(([x, y, r, o], i) => <circle key={i} cx={x} cy={y} r={r} fill="#000" fillOpacity={o} />)}
      </pattern>
      <pattern id="pk-wood" width="40" height="12" patternUnits="userSpaceOnUse">
        <path d="M0 3 q10 -2 20 1 t20 -1 M0 8 q14 2 28 -1 t12 1" stroke="#000" strokeOpacity=".2" strokeWidth=".7" fill="none" />
      </pattern>
      <pattern id="pk-grime" width="23" height="19" patternUnits="userSpaceOnUse">
        {[[3, 4, 1.2, 0.18], [14, 2, 0.8, 0.14], [19, 12, 1.6, 0.12], [7, 14, 0.9, 0.16], [11, 9, 0.6, 0.2]].map(([x, y, r, o], i) => <circle key={i} cx={x} cy={y} r={r} fill="#3a1a14" fillOpacity={o} />)}
      </pattern>
    </defs>
  );
}

// 전구 줄(점 a→b로 늘어진 줄, n개, 몇 개는 깨짐·하나는 깜빡임)
export function Bulbs({ a, b, n = 9, sag = 14, colors = ['#ffd84d', '#ff6a8a', '#7ad8ff', '#a8ff8a'], broken = [2, 6], blink = 4, reduce }) {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 + sag * 2;
  const at = (t) => [(1 - t) ** 2 * a[0] + 2 * (1 - t) * t * mx + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * my + t * t * b[1]];
  return (
    <g pointerEvents="none">
      <path d={`M${a.join(' ')} Q${mx} ${my} ${b.join(' ')}`} stroke="#1a1416" strokeWidth="1.2" fill="none" />
      {Array.from({ length: n }, (_, i) => {
        const [x, y] = at((i + 0.5) / n), c = colors[i % colors.length], off = broken.includes(i);
        return (
          <g key={i}>
            <rect x={x - 1.4} y={y} width="2.8" height="2.4" fill="#2a2426" />
            {!off && <circle cx={x} cy={y + 5.4} r="7" fill={c} opacity=".18" />}
            <ellipse cx={x} cy={y + 5} rx="2.4" ry="3.2" fill={off ? '#3a3436' : c} stroke="#000" strokeOpacity=".4" strokeWidth=".5">
              {!reduce && i === blink && <animate attributeName="opacity" values="1;.2;1;1;.3;1" dur="3.4s" repeatCount="indefinite" />}
            </ellipse>
          </g>
        );
      })}
    </g>
  );
}
// 천장에 매달린 등(갓 + 빛 웅덩이)
export function Lamp({ x, y, len = 30, r = 70, c = '#3a2a2a', reduce }) {
  return (
    <g pointerEvents="none">
      <ellipse cx={x} cy={y + len + 60} rx={r} ry={r * 0.9} fill="url(#pk-glow)">{!reduce && <animate attributeName="opacity" values="1;.86;1;.95;1" dur="5s" repeatCount="indefinite" />}</ellipse>
      <path d={`M${x} ${y} V${y + len}`} stroke="#111" strokeWidth="1" />
      <path d={`M${x - 10} ${y + len + 8} q10 -12 20 0z`} fill={c} stroke="#000" strokeOpacity=".5" />
      <ellipse cx={x} cy={y + len + 8} rx="4" ry="2" fill="#fff4c8" />
    </g>
  );
}
