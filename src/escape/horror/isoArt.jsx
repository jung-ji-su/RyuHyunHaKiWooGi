// 입체 방 그림 부품 — 좌표 도구는 iso.js
import { CY, P, pts, onFloor, faceU, faceV, shade } from './iso';

// 입체 상자: 윗면·앞면(U)·옆면(V)을 빛 방향에 맞춘 명암으로. u/v/h 범위, c = 기본색, 면 무늬는 children 함수로
//   fu({w, h}) → 앞면 안쪽 그림(원점 왼쪽 위, w = v1−v0), fv({w, h}) → 옆면(w = u1−u0), top → 윗면(바닥 좌표 그대로)
export function Box3({ u0, u1, v0, v1, h, c = '#3a2a1f', lit = 'u', fu, fv, top, edge = '#0c0806', z = 0 }) {
  const sh = (k) => shade(c, k);
  const cu = lit === 'u' ? sh(0.92) : sh(0.62), cv = lit === 'v' ? sh(0.92) : sh(0.62), ct = sh(1.18);
  const zt = z + h;
  return (
    <g>
      <polygon points={pts([u1, v0, z], [u1, v1, z], [u1, v1, zt], [u1, v0, zt])} fill={cu} stroke={edge} strokeWidth="1" strokeLinejoin="round" />
      <polygon points={pts([u0, v1, z], [u1, v1, z], [u1, v1, zt], [u0, v1, zt])} fill={cv} stroke={edge} strokeWidth="1" strokeLinejoin="round" />
      <polygon points={pts([u0, v0, zt], [u1, v0, zt], [u1, v1, zt], [u0, v1, zt])} fill={ct} stroke={edge} strokeWidth="1" strokeLinejoin="round" />
      {fu && <g transform={faceU(u1, v1, zt)}>{fu({ w: v1 - v0, h })}</g>}
      {fv && <g transform={faceV(u0, v1, zt)}>{fv({ w: u1 - u0, h })}</g>}
      {top && <g transform={onFloor(zt)}>{top}</g>}
      {/* 모서리 하이라이트(빛 받는 쪽) */}
      <polyline points={pts([u0, v1, zt], [u1, v1, zt], [u1, v0, zt])} fill="none" stroke="#fff" strokeOpacity=".1" strokeWidth="1" />
    </g>
  );
}
// 바닥 그림자(빛 반대쪽으로 늘어진 흐린 자국)
export const Shadow = ({ u0, u1, v0, v1, du = 10, dv = -6, o = 0.55, blur }) => (
  <polygon points={pts([u0 + du, v0 + dv], [u1 + du, v0 + dv], [u1 + du, v1 + dv], [u0 + du, v1 + dv])} fill="#000" opacity={o} filter={blur ? `url(#${blur})` : undefined} />
);

// 방 껍데기: 벽 두 면 + 바닥 + 걸레받이 + 모서리 그늘. wallL/wallR/floor = 채우기(색 또는 url)
export function Shell({ id, wallL, wallR, floor, base = '#120c09', dirt = true }) {
  return (
    <g>
      <polygon points={`0,-200 180,-200 180,${CY} 0,${CY + 90}`} fill={wallL} />
      <polygon points={`180,-200 360,-200 360,${CY + 90} 180,${CY}`} fill={wallR} />
      <polygon points={`0,${CY + 90} 180,${CY} 360,${CY + 90} 360,480 0,480`} fill={floor} />
      {/* 벽 결: 왼쪽은 오른쪽보다 어둡게(빛은 앞에서) */}
      <polygon points={`0,-200 180,-200 180,${CY} 0,${CY + 90}`} fill="#000" opacity=".18" />
      {/* 걸레받이 */}
      <polygon points={`0,${CY + 90} 180,${CY} 180,${CY - 9} 0,${CY + 81}`} fill={base} />
      <polygon points={`180,${CY} 360,${CY + 90} 360,${CY + 81} 180,${CY - 9}`} fill={base} opacity=".85" />
      {/* 모서리 그늘 */}
      <defs>
        <linearGradient id={`${id}-cn`} x1="0" y1="0" x2="1" y2="0"><stop offset=".35" stopColor="#000" stopOpacity="0" /><stop offset=".5" stopColor="#000" stopOpacity=".55" /><stop offset=".65" stopColor="#000" stopOpacity="0" /></linearGradient>
        <radialGradient id={`${id}-fl`} cx="50%" cy="0%" r="90%"><stop offset="0" stopColor="#000" stopOpacity=".55" /><stop offset=".6" stopColor="#000" stopOpacity="0" /></radialGradient>
      </defs>
      <rect x="120" y="-200" width="120" height={CY + 210} fill={`url(#${id}-cn)`} />
      <polygon points={`0,${CY + 90} 180,${CY} 360,${CY + 90} 360,480 0,480`} fill={`url(#${id}-fl)`} />
      {dirt && <g opacity=".5">{/* 벽 갈라짐 */}
        <path d={`M40 ${CY - 10} l10 -24 l-6 -14 l12 -30 M300 ${CY - 30} l-8 -20 l10 -16`} stroke="#000" strokeWidth="1.2" fill="none" />
      </g>}
    </g>
  );
}

// 곰팡이·얼룩 덩어리(벽 위, 화면 좌표)
export const Mold = ({ x, y, r = 20, c = '#1c2a18', o = 0.55 }) => (
  <g opacity={o}>
    {[[0, 0, 1], [r * 0.6, r * 0.2, 0.6], [-r * 0.5, r * 0.3, 0.55], [r * 0.2, -r * 0.5, 0.5], [-r * 0.3, -r * 0.4, 0.4]].map(([dx, dy, k], i) => (
      <ellipse key={i} cx={x + dx} cy={y + dy} rx={r * k} ry={r * k * 0.8} fill={c} />
    ))}
    {[[r * 0.9, r * 0.6], [-r * 0.9, -r * 0.1], [r * 0.4, r * 0.9]].map(([dx, dy], i) => <circle key={i} cx={x + dx} cy={y + dy} r={r * 0.12} fill={c} />)}
  </g>
);

// 빛 한 점: 방 전체를 어둡게 하고 빛 자리만 뚫는다. lights = [{x, y, r, k}] (k = 밝기 0~1), dark = 어둠 세기
// flicker면 어둠이 잠깐씩 짙어진다(그림자도 같이 — 그림자 묶음에 같은 박자 애니메이션을 준다)
export function Lighting({ id, lights, dark = 0.72, flicker, reduce, tint = '#000' }) {
  return (
    <g pointerEvents="none">
      <defs>
        <mask id={`${id}-lm`} maskUnits="userSpaceOnUse" x="0" y="-200" width="360" height="680">
          <rect x="0" y="-200" width="360" height="680" fill="#fff" />
          {lights.map((l, i) => (
            <circle key={i} cx={l.x} cy={l.y} r={l.r} fill={`url(#${id}-lg)`} opacity={l.k ?? 1} />
          ))}
        </mask>
        <radialGradient id={`${id}-lg`}><stop offset="0" stopColor="#000" /><stop offset=".55" stopColor="#000" stopOpacity=".6" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
        <radialGradient id={`${id}-vg`} cx="50%" cy="48%" r="72%"><stop offset=".5" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".92" /></radialGradient>
      </defs>
      <rect x="0" y="0" width="360" height="480" fill={tint} opacity={dark} mask={`url(#${id}-lm)`}>
        {flicker && !reduce && <animate attributeName="opacity" values={`${dark};${dark};${Math.min(0.95, dark + 0.22)};${dark};${dark};${Math.min(0.95, dark + 0.15)};${dark}`} keyTimes="0;.55;.57;.6;.86;.87;1" dur={`${flicker}s`} repeatCount="indefinite" />}
      </rect>
      <rect x="0" y="0" width="360" height="480" fill={`url(#${id}-vg)`} />
    </g>
  );
}

// 시간이 줄수록 방이 이상해지는 것(stage 0~3): 모서리에서 다가오는 그림자
export function CreepShadow({ stage, reduce }) {
  if (!stage) return null;
  const r = 40 + stage * 46;
  return (
    <g pointerEvents="none" opacity={0.35 + stage * 0.15}>
      <defs><radialGradient id="creep-g"><stop offset="0" stopColor="#000" /><stop offset=".7" stopColor="#000" stopOpacity=".6" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient></defs>
      <ellipse cx="180" cy={CY - 30} rx={r * 0.8} ry={r * 1.3} fill="url(#creep-g)">
        {!reduce && <animate attributeName="rx" values={`${r * 0.8};${r * 0.9};${r * 0.8}`} dur="5s" repeatCount="indefinite" />}
      </ellipse>
      {stage >= 3 && <g fill="#c41010">{/* 그림자 속 눈 */}
        <ellipse cx="172" cy={CY - 46} rx="2.6" ry="1.4" /><ellipse cx="188" cy={CY - 46} rx="2.6" ry="1.4" />
        {!reduce && <animate attributeName="opacity" values="1;1;0;1;1" keyTimes="0;.8;.82;.85;1" dur="4s" repeatCount="indefinite" />}
      </g>}
    </g>
  );
}
// 문틈·틈새의 눈(stage ≥ 2) — x,y 화면 좌표
export const CrackEyes = ({ x, y, stage, reduce, gap = 7 }) => (stage >= 2 ? (
  <g pointerEvents="none">
    <ellipse cx={x} cy={y} rx="2.4" ry="1.6" fill="#f2e8d0" /><circle cx={x + 0.4} cy={y} r="1" fill="#300" />
    <ellipse cx={x + gap} cy={y + 1} rx="2.4" ry="1.6" fill="#f2e8d0" /><circle cx={x + gap + 0.4} cy={y + 1} r="1" fill="#300" />
    {!reduce && <animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="0;.3;.34;.7;.74;1" dur="7s" repeatCount="indefinite" />}
  </g>
) : null);
// 핏자국 웅덩이(바닥, 시간 따라 커짐)
export const Pool = ({ u, v, r = 14, stage = 0, c = '#4a0505' }) => (
  <g transform={onFloor(0)}>
    <ellipse cx={u} cy={v} rx={r * (1 + stage * 0.35)} ry={r * 0.8 * (1 + stage * 0.35)} fill={c} opacity=".85" />
    <ellipse cx={u + r * 0.9} cy={v - r * 0.5} rx={r * 0.35 * (1 + stage * 0.2)} ry={r * 0.25} fill={c} opacity=".8" />
  </g>
);
// 끌린 자국(바닥)
export const Drag = ({ d, o = 0.55 }) => <g transform={onFloor(0)}><path d={d} stroke="#3d0606" strokeWidth="5" strokeLinecap="round" fill="none" opacity={o} strokeDasharray="14 5 3 5" /></g>;
