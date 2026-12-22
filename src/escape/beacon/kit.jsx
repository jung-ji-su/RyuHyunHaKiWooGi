// 끝나지 않는 등대 방 그림 부품(2026-12-22) — 둥근 돌벽 껍데기(Tower)·상자(Block)·벽에 붙은 판(OnWall)·원기둥(Can)·바닥 그림자·창밖 바다·등불 빛.
// 부피는 geo.js가 계산한 면(앞·옆·위)마다 다른 밝기로 준다. 누를 물건은 data-o로만 표시(반짝임·윤곽 없음).
import { useMemo } from 'react';
import { CAM, P, stoneWall, woodFloor, disc, band, boxFaces, atWall, shade, onWall } from './geo';

const TEX = { wood: 'bk-wood', woodv: 'bk-woodv', iron: 'bk-iron', cloth: 'bk-cloth', stone: 'bk-stone', none: null };

// 상자. faces = { front, left, right, top, bottom }: ({ w, h }) => 그 면 안쪽 그림(왼쪽 위 원점, 1 = 세계 1)
export function Block({ cam = CAM, c, cs, ct, tex = 'wood', faces = {}, line, grime = true, clear, ...b }) {
  return boxFaces(cam, b).map((f) => {
    if (clear) return f.k === 'front' && <g key={f.k} transform={f.m}>{faces.front({ w: f.w, h: f.h })}</g>;   // 판 없이 그림만(벽에 바로 걸린 것)
    const base = f.k === 'top' ? ct ?? c : f.k === 'front' ? c : cs ?? c, fill = shade(base, f.lit), t = TEX[tex];
    return (
      <g key={f.k}>
        <path d={f.poly} fill={fill} stroke={line ?? shade(base, 0.3)} strokeWidth=".9" strokeLinejoin="round" />
        {t && <path d={f.poly} fill={`url(#${t})`} />}
        {grime && <path d={f.poly} fill="url(#bk-grime)" />}
        {f.k !== 'top' && <path d={f.poly} fill="url(#bk-lv)" />}
        {faces[f.k] && <g transform={f.m}>{faces[f.k]({ w: f.w, h: f.h })}</g>}
      </g>
    );
  });
}
// 벽에 붙은 판(각도 th, 아래끝 높이 y)
export const OnWall = ({ th, d = 4, children, ...b }) => <Block {...atWall(th, d)} {...b} d={d} faces={{ front: children, ...b.faces }} />;

// 원기둥(가운데 x, z, 반지름 r, 바닥 y, 높이 h). band = 옆면 위 그림({ x, y, w, h, k }) — 화면 좌표
export function Can({ cam = CAM, x, z, y = 0, r, h, r2 = r, c, ct, under, children, lid = true }) {
  const [x0, yb, k] = P(cam, x, y, z), [, yt] = P(cam, x, y + h, z);
  const e = (Y) => Math.abs(cam.E - Y) / (z + cam.C), rb = r * k, rt = r2 * k, eb = rb * e(y), et = rt * e(y + h), id = `bk-c${c.slice(1)}`;
  return (
    <g>
      <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={shade(c, 0.42)} /><stop offset=".25" stopColor={shade(c, 1.05)} /><stop offset=".4" stopColor={shade(c, 1.35)} /><stop offset=".62" stopColor={shade(c, 0.9)} /><stop offset="1" stopColor={shade(c, 0.35)} /></linearGradient></defs>
      <path d={`M${x0 - rt} ${yt} L${x0 - rb} ${yb} A${rb} ${eb} 0 0 0 ${x0 + rb} ${yb} L${x0 + rt} ${yt}z`} fill={`url(#${id})`} stroke={shade(c, 0.28)} strokeWidth=".9" />
      {children?.({ x: x0, y: yt, w: rt * 2, h: yb - yt, k, e: et })}
      {lid && !under && <ellipse cx={x0} cy={yt} rx={rt} ry={et} fill={shade(ct ?? c, 1.15)} stroke={shade(c, 0.28)} strokeWidth=".9" />}
      {under && <ellipse cx={x0} cy={yb} rx={rb} ry={eb} fill={shade(ct ?? c, 0.6)} stroke={shade(c, 0.28)} strokeWidth=".9" />}
    </g>
  );
}
export const Shadow = ({ cam = CAM, x, z, rx, rz = rx * 0.7, y = 0, o = 0.6 }) => { const [sx, sy, k] = P(cam, x, y, z); return <ellipse cx={sx} cy={sy} rx={rx * k} ry={rz * k * Math.abs(cam.E - y) / (z + cam.C)} fill="url(#bk-sh)" opacity={o} pointerEvents="none" />; };
export const Glow = ({ x, y, r, id = 'bk-warm', o = 1, reduce, dur = 5 }) => <ellipse cx={x} cy={y} rx={r} ry={r} fill={`url(#${id})`} opacity={o} pointerEvents="none">{!reduce && <animate attributeName="opacity" values={`${o};${o * 0.82};${o};${o * 0.93};${o}`} dur={`${dur}s`} repeatCount="indefinite" />}</ellipse>;
export const Txt = ({ x, y, s = 8, c = '#2a1a14', w = 700, a = 'middle', children, o = 1, f = "'Noto Sans KR',sans-serif", ...r }) => <text x={x} y={y} fontSize={s} fill={c} fontWeight={w} textAnchor={a} opacity={o} fontFamily={f} {...r}>{children}</text>;
export const chalkFont = "'Gamja Flower','Hi Melody',cursive";

// 방 껍데기: 돌벽(색 pal 다섯)·바닥·천장·띠
export function Tower({ cam = CAM, pal, mortar = '#12161c', floor = 'wood', fpal = ['#5a4030', '#664a36', '#4e3728'], ceil = '#1a1610', beam = '#3a2a1c', seed = 1, dado, upFloor }) {
  const g = useMemo(() => ({ wall: stoneWall(cam, { seed }), floor: woodFloor(cam, 0, seed + 5), ceil: woodFloor(cam, cam.H, seed + 8), fd: disc(cam, 0), cd: disc(cam, cam.H), base: band(cam, 0, 9), baseT: band(cam, 9, 11), top: band(cam, cam.H - 12, cam.H), topT: band(cam, cam.H - 15, cam.H - 12), dado: band(cam, 0, 84), dadoT: band(cam, 84, 89), all: band(cam, 0, cam.H) }), [cam, seed]);
  const beams = [-110, -66, -22, 22, 66, 110];
  return (
    <g>
      <rect x="-20" y="-20" width="400" height="520" fill="#05070a" />
      <path d={g.all} fill={mortar} stroke={mortar} strokeWidth="6" />
      {g.wall.map((d, i) => <path key={i} d={d} fill={pal[i]} stroke={shade(pal[i], 1.25)} strokeWidth=".35" />)}
      <path d={g.all} fill="url(#bk-stone)" />
      {dado && <g><path d={g.dado} fill={dado} /><path d={g.dado} fill="url(#bk-woodv)" />{Array.from({ length: 27 }, (_, i) => { const [x, z] = onWall(-98 + i * 7.5), a = P(cam, x, 84, z), b = P(cam, x, 0, z); return <path key={i} d={`M${a[0]} ${a[1]} L${b[0]} ${b[1]}`} stroke="#000" strokeOpacity=".4" />; })}<path d={g.dadoT} fill={shade(dado, 1.5)} stroke="#000" strokeOpacity=".4" strokeWidth=".6" /></g>}
      <path d={g.all} fill="url(#bk-round)" />
      {/* 천장 */}
      <path d={g.cd} fill={ceil} />
      {upFloor ? g.ceil.tones.map((d, i) => <path key={i} d={d} fill={upFloor[i]} />) : <g><path d={g.cd} fill="url(#bk-wood)" />{beams.map((x) => { const l = Math.sqrt(150 * 150 - Math.min(x * x, 22000)), q = [P(cam, x - 5, cam.H - 8, l), P(cam, x + 5, cam.H - 8, l), P(cam, x + 5, cam.H - 8, -140), P(cam, x - 5, cam.H - 8, -140)]; return <path key={x} d={`M${q.map((p) => p.slice(0, 2).join(' ')).join('L')}z`} fill={beam} stroke="#000" strokeOpacity=".5" />; })}</g>}
      <path d={g.cd} fill="url(#bk-ceil)" />
      <path d={g.top} fill={shade(beam, 0.9)} /><path d={g.topT} fill={shade(beam, 1.5)} />
      {/* 바닥 */}
      <path d={g.fd} fill={shade(fpal[0], 0.4)} />
      {g.floor.tones.map((d, i) => <path key={i} d={d} fill={fpal[i]} stroke={shade(fpal[i], 0.55)} strokeWidth=".5" />)}
      {floor === 'wood' && g.floor.nails.map(([x, y, k], i) => <circle key={i} cx={x} cy={y} r={0.55 * k} fill="#000" opacity=".5" />)}
      <path d={g.fd} fill="url(#bk-wood)" opacity=".6" /><path d={g.fd} fill="url(#bk-floor)" />
      <path d={g.base} fill={shade(beam, 0.8)} /><path d={g.baseT} fill={shade(beam, 1.5)} />
    </g>
  );
}

export function KitDefs() {
  return (
    <defs>
      <linearGradient id="bk-lv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".12" /><stop offset=".35" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".42" /></linearGradient>
      <linearGradient id="bk-round" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#000" stopOpacity=".62" /><stop offset=".22" stopColor="#000" stopOpacity=".2" /><stop offset=".45" stopColor="#ffd9a0" stopOpacity=".07" /><stop offset=".6" stopColor="#000" stopOpacity=".04" /><stop offset=".8" stopColor="#000" stopOpacity=".26" /><stop offset="1" stopColor="#000" stopOpacity=".68" /></linearGradient>
      <linearGradient id="bk-ceil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity=".62" /><stop offset="1" stopColor="#000" stopOpacity=".2" /></linearGradient>
      <linearGradient id="bk-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity=".5" /><stop offset=".3" stopColor="#000" stopOpacity=".06" /><stop offset="1" stopColor="#000" stopOpacity=".34" /></linearGradient>
      <radialGradient id="bk-sh"><stop offset="0" stopColor="#000" stopOpacity=".85" /><stop offset=".6" stopColor="#000" stopOpacity=".42" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
      <radialGradient id="bk-warm"><stop offset="0" stopColor="#ffe2a0" stopOpacity=".6" /><stop offset=".45" stopColor="#ffb95a" stopOpacity=".2" /><stop offset="1" stopColor="#ffb95a" stopOpacity="0" /></radialGradient>
      <radialGradient id="bk-cool"><stop offset="0" stopColor="#bfe6ff" stopOpacity=".5" /><stop offset=".5" stopColor="#6ab0e0" stopOpacity=".15" /><stop offset="1" stopColor="#6ab0e0" stopOpacity="0" /></radialGradient>
      <radialGradient id="bk-sea"><stop offset="0" stopColor="#8affe0" stopOpacity=".6" /><stop offset=".45" stopColor="#3adfc0" stopOpacity=".2" /><stop offset="1" stopColor="#3adfc0" stopOpacity="0" /></radialGradient>
      <radialGradient id="bk-vig" cx=".5" cy=".5" r=".74"><stop offset=".6" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".55" /></radialGradient>
      <linearGradient id="bk-glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".34" /><stop offset=".28" stopColor="#fff" stopOpacity=".05" /><stop offset=".55" stopColor="#fff" stopOpacity="0" /><stop offset=".62" stopColor="#fff" stopOpacity=".16" /><stop offset=".72" stopColor="#fff" stopOpacity="0" /></linearGradient>
      <linearGradient id="bk-brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f6dc94" /><stop offset=".35" stopColor="#c8963a" /><stop offset=".7" stopColor="#8a5e1e" /><stop offset="1" stopColor="#4a2e0c" /></linearGradient>
      <linearGradient id="bk-steel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#dfe8ee" /><stop offset=".5" stopColor="#8a98a4" /><stop offset="1" stopColor="#404a54" /></linearGradient>
      <linearGradient id="bk-night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0c1830" /><stop offset=".55" stopColor="#1e3a5a" /><stop offset="1" stopColor="#2c5470" /></linearGradient>
      <pattern id="bk-wood" width="60" height="14" patternUnits="userSpaceOnUse"><path d="M0 3 q15 -2.4 30 .6 t30 -.6 M0 8 q20 2.2 40 -.8 t20 .8 M0 12 q12 -1.4 26 .6 t34 -.6" stroke="#000" strokeOpacity=".2" strokeWidth=".7" fill="none" /><path d="M0 5.4 q18 1.6 34 -.6 t26 .6" stroke="#fff" strokeOpacity=".07" strokeWidth=".6" fill="none" /></pattern>
      <pattern id="bk-woodv" width="14" height="60" patternUnits="userSpaceOnUse"><path d="M3 0 q-2.4 15 .6 30 t-.6 30 M8 0 q2.2 20 -.8 40 t.8 20 M12 0 q-1.4 12 .6 26 t-.6 34" stroke="#000" strokeOpacity=".2" strokeWidth=".7" fill="none" /></pattern>
      <pattern id="bk-iron" width="34" height="30" patternUnits="userSpaceOnUse">{[[5, 5, 2.2], [20, 9, 1.3], [29, 22, 2.6], [11, 24, 1.6]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="#8a3e14" fillOpacity=".28" />)}<path d="M2 14 h12 M18 3 h12 M20 27 h9" stroke="#fff" strokeOpacity=".08" strokeWidth=".6" /></pattern>
      <pattern id="bk-cloth" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M0 1.2 h5 M1.2 0 v5" stroke="#000" strokeOpacity=".12" strokeWidth=".6" /></pattern>
      <pattern id="bk-stone" width="53" height="47" patternUnits="userSpaceOnUse">{[[4, 6, 1.6, 0.2], [19, 13, 0.9, 0.18], [33, 5, 1.3, 0.16], [44, 20, 1.9, 0.13], [9, 30, 1.1, 0.2], [27, 38, 1.5, 0.15], [40, 41, 0.8, 0.22], [15, 44, 0.7, 0.2]].map(([x, y, r, o], i) => <circle key={i} cx={x} cy={y} r={r} fill="#000" fillOpacity={o} />)}<path d="M22 24 l5 3 l-1 4 M36 30 l4 -3" stroke="#000" strokeOpacity=".22" strokeWidth=".7" fill="none" /></pattern>
      <pattern id="bk-grime" width="41" height="37" patternUnits="userSpaceOnUse">{[[4, 6, 1.1, 0.18], [21, 3, 0.7, 0.16], [33, 15, 1.5, 0.12], [9, 24, 0.8, 0.18], [28, 30, 1, 0.15]].map(([x, y, r, o], i) => <circle key={i} cx={x} cy={y} r={r} fill="#000" fillOpacity={o} />)}</pattern>
    </defs>
  );
}
const KF = '@keyframes bkSway{0%,100%{transform:rotate(-1.6deg)}50%{transform:rotate(1.6deg)}}@keyframes bkFlame{0%,100%{transform:scale(1,1)}50%{transform:scale(.84,1.14)}}@keyframes bkWave{0%,100%{transform:translateX(0)}50%{transform:translateX(-10px)}}@keyframes bkFlash{0%,93%,100%{opacity:0}94%{opacity:.8}95%{opacity:.15}96%{opacity:.6}98%{opacity:0}}@keyframes bkDrip{0%{transform:translateY(0);opacity:0}15%{opacity:.9}100%{transform:translateY(26px);opacity:0}}@keyframes bkRain{0%{transform:translate(0,0)}100%{transform:translate(-14px,60px)}}@keyframes bkBlink{0%,100%{opacity:1}50%{opacity:.2}}';
export const Scene = ({ children }) => (
  <svg viewBox="0 0 360 480" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" style={{ display: 'block' }}><style>{KF}</style><KitDefs />{children}<rect width="360" height="480" fill="url(#bk-vig)" pointerEvents="none" /></svg>
);

// 창밖: 태풍 치는 바다(가운데 원점, 반지름 r 원 안). ship = 먼 배 불빛, eye = 태풍의 눈(맑은 하늘)
export function StormView({ id, r = 20, reduce, ship = false, dur = 9 }) {
  return (
    <g>
      <clipPath id={id}><circle r={r} /></clipPath>
      <g clipPath={`url(#${id})`}>
        <rect x={-r} y={-r} width={r * 2} height={r * 2} fill="url(#bk-night)" />
        <path d={`M${-r} ${-r * 0.5} q${r * 0.5} ${-r * 0.4} ${r} 0 t${r} -${r * 0.1} v-${r} h-${r * 2}z`} fill="#0a1220" opacity=".8" />
        <rect x={-r} y={-r} width={r * 2} height={r * 2} fill="#dff0ff" style={reduce ? { opacity: 0 } : { animation: `bkFlash ${dur}s linear infinite` }} />
        {ship && <g><path d={`M${r * 0.1} ${r * 0.1} h${r * 0.36} l-${r * 0.08} ${r * 0.12} h-${r * 0.2}z`} fill="#0a0e16" /><circle cx={r * 0.28} cy={r * 0.02} r={r * 0.06} fill="#ffe08a" style={reduce ? undefined : { animation: 'bkBlink 2.4s ease-in-out infinite' }} /></g>}
        <g style={reduce ? undefined : { animation: 'bkWave 4s ease-in-out infinite' }}>
          <path d={`M${-r * 1.4} ${r * 0.25} q${r * 0.25} -${r * 0.3} ${r * 0.5} 0 t${r * 0.5} 0 t${r * 0.5} 0 t${r * 0.5} 0 t${r * 0.5} 0 t${r * 0.5} 0 v${r} h-${r * 3}z`} fill="#17405a" />
          <path d={`M${-r * 1.4} ${r * 0.25} q${r * 0.25} -${r * 0.3} ${r * 0.5} 0 t${r * 0.5} 0 t${r * 0.5} 0 t${r * 0.5} 0 t${r * 0.5} 0`} stroke="#cfe8f2" strokeWidth={r * 0.05} fill="none" opacity=".8" />
          <path d={`M${-r * 1.6} ${r * 0.6} q${r * 0.3} -${r * 0.3} ${r * 0.6} 0 t${r * 0.6} 0 t${r * 0.6} 0 t${r * 0.6} 0 t${r * 0.6} 0 v${r} h-${r * 3.4}z`} fill="#0d2a40" />
        </g>
        <g stroke="#cfe0ee" strokeOpacity=".45" strokeWidth={r * 0.03} style={reduce ? undefined : { animation: 'bkRain .5s linear infinite' }}>{Array.from({ length: 14 }, (_, i) => <path key={i} d={`M${-r + ((i * 37) % 100) / 50 * r + 8} ${-r * 1.8 + ((i * 53) % 100) / 100 * r * 3} l${-r * 0.06} ${r * 0.26}`} />)}</g>
        <circle r={r} fill="url(#bk-glass)" />
      </g>
    </g>
  );
}
// 둥근 놋쇠 창(벽 판 안쪽 좌표에서 가운데 cx, cy)
export const Porthole = ({ cx, cy, r, children }) => (
  <g transform={`translate(${cx} ${cy})`}>
    <circle r={r * 1.32} fill="url(#bk-brass)" stroke="#3a240a" strokeWidth=".8" />
    {Array.from({ length: 8 }, (_, i) => <circle key={i} cx={Math.cos(i * 0.785 + 0.39) * r * 1.16} cy={Math.sin(i * 0.785 + 0.39) * r * 1.16} r={r * 0.075} fill="#4a2e0c" />)}
    <circle r={r * 1.02} fill="#1a1006" />{children}
    <circle r={r} fill="none" stroke="#000" strokeOpacity=".5" strokeWidth={r * 0.06} />
  </g>
);
// 석유 등불(가운데 아래 원점, 높이 약 40·s)
export const Lantern = ({ x, y, s = 1, lit = true, flag, reduce }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-9 -28 q9 -16 18 0" stroke="#5a4420" strokeWidth="1.6" fill="none" />
    <path d="M-7 -28 h14 l3 5 h-20z" fill="url(#bk-brass)" stroke="#3a240a" strokeWidth=".7" />
    <rect x="-9" y="-23" width="18" height="17" rx="3" fill={lit ? '#ffe9a8' : '#33424a'} stroke="#3a240a" strokeWidth=".7" />
    {lit && <path d="M0 -8 q-5 -5 0 -12 q5 7 0 12z" fill="#ff9a2a" style={reduce ? undefined : { transformOrigin: '0px -8px', animation: 'bkFlame .9s ease-in-out infinite' }} />}
    <rect x="-9" y="-23" width="18" height="17" rx="3" fill="url(#bk-glass)" />
    <path d="M-9 -23 v17 M0 -23 v2 M9 -23 v17" stroke="#3a240a" strokeWidth="1.2" />
    <path d="M-11 -6 h22 l2 6 h-26z" fill="url(#bk-brass)" stroke="#3a240a" strokeWidth=".7" />
    {flag && <g transform="translate(-6 -5.4) scale(.5)">{flag}</g>}
  </g>
);
// 벽 낙서(되돌아온 밤의 흔적) — 화면 좌표, 분필 글씨
export const Traces = ({ list, n = 0, at }) => <g pointerEvents="none">{list.slice(0, Math.min(n, list.length)).map((t, i) => <Txt key={t} x={at[i][0]} y={at[i][1]} s={at[i][2] ?? 11} c="#f2ead8" o={0.86} f={chalkFont} transform={`rotate(${at[i][3] ?? -4} ${at[i][0]} ${at[i][1]})`}>{t}</Txt>)}</g>;
