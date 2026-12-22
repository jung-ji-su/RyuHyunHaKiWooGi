// 끝나지 않는 등대 7방 등롱실(2026-12-22) — 꼭대기. 사방이 유리창, 가운데 커다란 프레넬 렌즈, 열려 있는 계단(나가면 또 저녁).
// 별자리·해도·엽서의 불빛을 합쳐 렌즈를 배 쪽으로 돌리고 신호를 보낸다. 불이 켜지면 빛줄기가 창밖으로 뻗는다.
import { memo } from 'react';
import { CAM, P, onWall, band } from './geo';
import { Scene, Block, Can, Shadow, Glow, Lantern, Traces } from './kit';
import { woodFloor, disc } from './geo';
import { Sym, Diver } from './art';
import { PANES, TRACES } from './data';

const fl = (run, k) => !!run.flags[k];
const FLOOR = woodFloor(CAM, 0, 53), FD = disc(CAM, 0), CD = disc(CAM, CAM.H);
const SILL = 84, TOP = 236;
// 프레넬 렌즈(가운데 아래 원점, 폭 약 92·높이 170) — 겹겹의 유리 테
export const Lens = ({ lit, reduce, lamp }) => (
  <g>
    <defs><linearGradient id="b7-gl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#3a6a6a" /><stop offset=".3" stopColor="#c8f0e6" /><stop offset=".55" stopColor="#7ab8b0" /><stop offset=".8" stopColor="#d8f8ee" /><stop offset="1" stopColor="#2e5656" /></linearGradient></defs>
    <path d="M-40 0 h80 l5 10 h-90z" fill="url(#bk-brass)" stroke="#2a1606" />
    <path d="M-36 0 q-12 -70 0 -138 q36 -34 72 0 q12 68 0 138z" fill={lit ? '#ffe9a0' : '#12262a'} stroke="#2a1606" strokeWidth="1.5" />
    {lamp && <g><Lantern x={0} y={-52} s={0.9} lit reduce={reduce} /></g>}
    {[...Array(6)].map((_, i) => <path key={i} d={`M${-37 - Math.sin((i + 1) / 13 * 3.14) * 8} ${-6 - i * 9} q37 ${8 - i} ${74 + Math.sin((i + 1) / 13 * 3.14) * 16} 0 v-6 q-37 ${8 - i} -${74 + Math.sin((i + 1) / 13 * 3.14) * 16} 0z`} fill="url(#b7-gl)" fillOpacity=".62" stroke="#0e2626" strokeWidth=".7" />)}
    {[...Array(6)].map((_, i) => <path key={i} d={`M${-42 + i * 2.4} ${-104 - i * 9} q${42 - i * 2.4} -${3 + i * 1.6} ${84 - i * 4.8} 0 v-6 q-${42 - i * 2.4} -${3 + i * 1.6} -${84 - i * 4.8} 0z`} fill="url(#b7-gl)" fillOpacity=".62" stroke="#0e2626" strokeWidth=".7" />)}
    <g transform="translate(0 -78)">{[23, 18, 13, 8].map((r) => <circle key={r} r={r} fill={r === 8 ? (lit ? '#fff8d8' : '#9ad0c8') : 'none'} fillOpacity=".75" stroke="#d8f8ee" strokeWidth="1.8" />)}{[23, 18, 13, 8].map((r) => <circle key={r} r={r + 1.3} fill="none" stroke="#0e2626" strokeWidth=".6" />)}<path d="M-14 -10 q4 -7 11 -8" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" fill="none" /></g>
    {[-41, 41].map((x) => <path key={x} d={`M${x} 0 q${x < 0 ? -9 : 9} -70 0 -138`} stroke="#c8923a" strokeWidth="4" fill="none" />)}
    <path d="M-30 -146 q30 -22 60 0 l-6 -10 q-24 -14 -48 0z M-6 -164 h12 l-3 -12 h-6z" fill="url(#bk-brass)" stroke="#2a1606" />
  </g>
);

export const Room7 = memo(function Room7({ run, reduce, stage = 0 }) {
  const lit = fl(run, 'b7.exit'), lamp = fl(run, 'b7.lamp'), gave = lamp || run.inv.includes('b7_lamp');
  const [lx, ly, lk] = P(CAM, 0, 44, 34), wall = band(CAM, 0, SILL), sill = band(CAM, SILL - 5, SILL + 3), top = band(CAM, TOP, CAM.H), rail = band(CAM, TOP - 6, TOP);
  const seaY = 236;
  return (
    <Scene>
      <rect x="-20" y="-20" width="400" height="520" fill="#05070a" />
      {/* 창밖: 먹구름·번개·파도 */}
      <rect width="360" height="300" fill="url(#bk-night)" />
      <g fill="#0a1424">{[[40, 66, 90], [150, 50, 110], [280, 70, 100], [90, 108, 80], [230, 106, 90], [340, 118, 70]].map(([x, y, r], i) => <ellipse key={i} cx={x} cy={y} rx={r} ry={r * 0.24} opacity=".78" />)}</g>
      <rect width="360" height="300" fill="#cfe4ff" style={reduce ? { opacity: 0 } : { animation: 'bkFlash 11s linear infinite' }} />
      <path d={`M-10 ${seaY} q20 -14 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 V320 H-10z`} fill="#17405a" /><path d={`M-10 ${seaY} q20 -14 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0`} stroke="#cfe8f2" strokeOpacity=".7" strokeWidth="1.5" fill="none" />
      <path d="M-30 254 q24 -14 48 0 t48 0 t48 0 t48 0 t48 0 t48 0 t48 0 t48 0 V320 H-30z" fill="#0d2a40" />
      {lit && <g><path d="M262 240 h34 l-7 11 h-20z" fill="#1a0e0a" /><path d="M278 240 v-22 l-13 20z" fill="#e8dcc0" /><circle cx="292" cy="236" r="3" fill="#ffe08a" /><path d="M180 172 L380 196 V278 L180 184z" fill="#ffe9a0" opacity=".5" /></g>}
      <g stroke="#cfe0ee" strokeOpacity=".35" strokeWidth="1" style={reduce ? undefined : { animation: 'bkRain .5s linear infinite' }}>{Array.from({ length: 34 }, (_, i) => <path key={i} d={`M${(i * 53) % 370} ${(i * 37) % 230 - 10} l-3 15`} />)}</g>
      {/* 창틀 여덟 중 보이는 다섯: 위 문양 + 유리 반사 */}
      {[-90, -45, 0, 45, 90].map((th, i) => { const c = onWall(th), q = P(CAM, c[0], TOP - 20, c[1]); const g = [-20, 20].map((d) => onWall(th + d)); return <g key={th}><path d={`M${P(CAM, g[0][0], TOP, g[0][1]).slice(0, 2)} L${P(CAM, g[0][0] * 0.5 + g[1][0] * 0.5, TOP, c[1]).slice(0, 2)} L${P(CAM, g[0][0], SILL, g[0][1]).slice(0, 2)}z`} fill="#fff" opacity=".06" />{Math.abs(th) < 80 && <g><circle cx={q[0]} cy={q[1]} r="12" fill="#14202a" stroke="url(#bk-brass)" strokeWidth="2.4" /><Sym id={PANES[(i + 6) % 8]} x={q[0]} y={q[1]} s={0.6} c="#f0d890" k="#14202a" /></g>}</g>; })}
      {[-67.5, -22.5, 22.5, 67.5].map((th) => { const [x, z] = onWall(th, 148), a = P(CAM, x, TOP, z), b = P(CAM, x, SILL, z); return <g key={th}><path d={`M${a[0]} ${a[1]} V${b[1]}`} stroke="#0e1214" strokeWidth={13 * a[2]} /><path d={`M${a[0] - 1.5} ${a[1]} V${b[1]}`} stroke="#4a5a62" strokeWidth={7 * a[2]} /><path d={`M${a[0] - 3.5} ${a[1]} V${b[1]}`} stroke="#9ab0ba" strokeOpacity=".7" strokeWidth="1.5" />{[0.08, 0.92].map((v) => <circle key={v} cx={a[0] - 1} cy={a[1] + (b[1] - a[1]) * v} r="2.4" fill="#1a2226" />)}</g>; })}
      <g data-o="sky"><path d={band(CAM, SILL + 4, TOP - 6, -66, 66)} fill="#000" fillOpacity="0" /></g>
      {/* 아래 철판벽·난간·지붕 */}
      <path d={wall} fill="#3e4c54" /><path d={wall} fill="url(#bk-iron)" />{Array.from({ length: 15 }, (_, i) => { const [x, z] = onWall(-84 + i * 12), a = P(CAM, x, SILL, z), b = P(CAM, x, 0, z); return <g key={i}><path d={`M${a[0]} ${a[1]} V${b[1]}`} stroke="#0e1418" strokeWidth="1.5" />{[0.14, 0.5, 0.86].map((v) => <circle key={v} cx={a[0] + 4} cy={a[1] + (b[1] - a[1]) * v} r="1.5" fill="#8a9aa4" />)}</g>; })}<path d={wall} fill="url(#bk-round)" />
      <path d={sill} fill="#a87830" stroke="#2a1606" /><path d={top} fill="#2a363c" stroke="#0e1418" /><path d={rail} fill="#a87830" stroke="#2a1606" />
      <path d={CD} fill="#1c262c" />{Array.from({ length: 9 }, (_, i) => { const [x, z] = onWall(-80 + i * 20), a = P(CAM, x, CAM.H, z), b = P(CAM, 0, CAM.H, -60); return <path key={i} d={`M${a[0]} ${a[1]} L${b[0]} ${b[1]}`} stroke="#46565e" strokeWidth="4" />; })}<path d={CD} fill="url(#bk-ceil)" />
      {/* 바닥 */}
      <path d={FD} fill="#1c130c" />{FLOOR.tones.map((d, i) => <path key={i} d={d} fill={['#54463a', '#5e4e40', '#4a3e34'][i]} stroke="#2a1e14" strokeWidth=".5" />)}<path d={FD} fill="url(#bk-wood)" opacity=".6" /><path d={FD} fill="url(#bk-floor)" />
      {/* 안개 나팔 */}
      <g data-o="horn">{(() => { const [hx, hz] = onWall(-80, 128), [x, y, k] = P(CAM, hx, 62, hz); return <g><Shadow x={hx} z={hz} rx={24} /><Block x={hx} z={hz} yaw={40} w={34} h={48} d={30} c="#2e5a56" ct="#3e726c" tex="iron" /><g transform={`translate(${x} ${y}) scale(${k})`}><path d="M-18 4 q0 -14 12 -14 h10 l22 -14 q7 17 0 34 l-22 -8 h-6 v8 h-14z" fill="#c2332c" stroke="#3a0c08" /><ellipse cx="26" cy="-7" rx="5" ry="17" fill="#2a0806" stroke="#e8a090" strokeWidth="1.3" /><path d="M-12 -4 q2 -4 8 -4" stroke="#ffb0a0" strokeWidth="2" fill="none" /></g></g>; })()}</g>
      {/* 잠수부 */}
      <g data-o="diver">{(() => { const [x, y] = P(CAM, -78, 0, 66); return <svg x={x - 40} y={y - 154} width="80" height="160" viewBox="0 0 100 200" overflow="visible"><Diver id="b7d" reduce={reduce} lamp={false} />{!gave && <Lantern x={92} y={176} s={0.95} reduce={reduce} />}</svg>; })()}</g>
      {!gave && (() => { const [x, y] = P(CAM, -78, 0, 66); return <Glow x={x + 33} y={y - 26} r={52} reduce={reduce} />; })()}
      {/* 렌즈 */}
      <Shadow x={0} z={26} rx={58} rz={42} />
      <g data-o="lens"><Can x={0} z={34} r={44} r2={40} h={44} c="#3e4c54" ct="#5a6a72">{({ x, y, w, h }) => <g>{[-0.75, -0.42, 0, 0.42, 0.75].map((u, i) => <circle key={u} cx={x + u * w / 2} cy={y + h * 0.36 + (1 - Math.abs(u)) * 8} r="6" fill="#14202a" stroke="#c8923a" strokeWidth={i === 2 ? 2.4 : 1.3} />)}<path d={`M${x - w * 0.3} ${y + h * 0.78} q${w * 0.3} 12 ${w * 0.6} 0`} stroke="#c8923a" strokeWidth="3" fill="none" /></g>}</Can>
        <g transform={`translate(${lx} ${ly}) scale(${lk * 0.82})`}><Lens lit={lit} lamp={lamp && !lit} reduce={reduce} /></g></g>
      {(lamp || lit) && <Glow x={lx} y={ly - 70} r={lit ? 230 : 120} reduce={reduce} />}
      {/* 해도 탁자 */}
      <Shadow x={102} z={10} rx={52} rz={38} />
      <g data-o="chart">{[[64, 20], [130, 34], [80, -18]].map(([x, z]) => <Block key={x} x={x} z={z} w={7} h={52} d={7} c="#5a3a20" />)}<Block x={104} z={12} yaw={-26} y={52} w={80} h={6} d={58} c="#7a4e2a" ct="#94643a" faces={{ top: ({ w, h }) => <g><rect x="6" y="5" width={w - 12} height={h - 10} fill="#dfe8dc" stroke="#4a6a72" /><path d={`M6 ${h * 0.38} h${w - 12} M6 ${h * 0.62} h${w - 12} M${w * 0.35} 5 v${h - 10} M${w * 0.65} 5 v${h - 10}`} stroke="#6a9aa8" strokeWidth=".9" /><path d={`M${w * 0.16} ${h * 0.24} q8 -8 16 0 q4 8 -8 9 q-10 0 -8 -9z M${w * 0.7} ${h * 0.6} q10 -6 14 4 q-6 10 -14 4z`} fill="#b8a878" stroke="#5a5030" /></g> }} />
        {(() => { const [x, y, k] = P(CAM, 122, 58, 26); return <g transform={`translate(${x} ${y}) scale(${k})`}><path d="M-6 0 l6 -24 l6 24" stroke="#c8923a" strokeWidth="2.4" fill="none" /><circle cy="-24" r="3" fill="url(#bk-brass)" stroke="#2a1606" /></g>; })()}</g>
      {/* 열린 계단 */}
      <g data-o="stairs">{(() => { const q = [P(CAM, -128, 0, 6), P(CAM, -62, 0, 6), P(CAM, -58, 0, -66), P(CAM, -118, 0, -66)], pt = (u, v) => [q[0][0] + (q[1][0] - q[0][0]) * u + (q[3][0] - q[0][0]) * v, q[0][1] + (q[3][1] - q[0][1]) * v]; return <g><path d={`M${q.map((p) => `${p[0]} ${p[1]}`).join('L')}z`} fill="#050608" stroke="#c8923a" strokeWidth="3" />{[0.16, 0.36, 0.56, 0.76].map((v, i) => { const a = pt(0.04, v), b = pt(0.98, v); return <path key={v} d={`M${a[0]} ${a[1]} L${b[0]} ${b[1]} l-1 ${9 - i} L${a[0]} ${a[1] + 9 - i}z`} fill={['#2e241a', '#4a3a28', '#6a5236', '#8a6a44'][i]} stroke="#0a0806" />; })}<path d={`M${q[1][0]} ${q[1][1]} l2 -44 M${q[2][0]} ${q[2][1]} l2 -54 M${q[1][0] + 2} ${q[1][1] - 44} L${q[2][0] + 2} ${q[2][1] - 54}`} stroke="#c8923a" strokeWidth="3.6" fill="none" strokeLinecap="round" /></g>; })()}</g>
      {stage >= 2 && <Glow x={70} y={380} r={60} id="bk-sea" o={stage > 2 ? 0.9 : 0.5} reduce={reduce} />}
      <Traces list={TRACES.b7} n={run.flags.loop_b7} at={[[226, 448, 14, -4], [120, 454, 13, 5], [300, 436, 12, 3]]} />
    </Scene>
  );
});
