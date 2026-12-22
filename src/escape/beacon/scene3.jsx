// 끝나지 않는 등대 3방 어둠의 방(2026-12-22) — 기름 창고. 등불을 누르면 불이 꺼진다(flags b3.dark): 불 켠 방과 끈 방이 서로 다른 단서를 보여 준다.
// 켜면 통의 그림·팻말·벽의 못, 끄면 야광(통에 맺힌 방울·젖은 발자국·벽의 별). 끈 방도 물건 모양은 푸르스름하게 다 보이게 둔다.
import { memo } from 'react';
import { CAM, P, onWall } from './geo';
import { Scene, Tower, Block, OnWall, Can, Shadow, Glow, Txt, Lantern, Traces } from './kit';
import { Sym, Diver } from './art';
import { BARRELS, DROPS, VALVES, SKY, PLANK, STARS, TRACES, pegAt } from './data';

const fl = (run, k) => !!run.flags[k];
const PAL = ['#7a7264', '#6e6658', '#847a6a', '#665e50', '#766c5e'];
const NEON = '#6affd6';
const BAR_AT = [[-63, 0], [-42, 0], [-21, 0], [-63, 72], [-42, 72], [-21, 72]];   // 통 자리 [각도, 높이] — BARRELS 순서
export const Drop = ({ x, y, s = 1 }) => <g transform={`translate(${x} ${y}) scale(${s})`}><circle r="8" fill="url(#bk-sea)" /><path d="M0 -5 q5 6 0 8.5 q-5 -2.5 0 -8.5z" fill={NEON} /><circle cx="-1" cy=".6" r=".9" fill="#fff" /></g>;
export const Foot = ({ x = 0, y = 0, s = 1, r = 0, c = NEON, o = 1 }) => <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`} opacity={o}><path d="M-4 8 q-3 -9 -2 -14 q2 -5 6 -3 q4 3 2 9 q-1 4 0 8 q-3 3 -6 0z" fill={c} />{[[-5, -10], [-1.5, -12], [2.5, -11]].map(([a, b]) => <circle key={a} cx={a} cy={b} r="1.5" fill={c} />)}</g>;
// 벽의 별 자리(5×5): 켜면 옅은 회칠 점, 끄면 야광 별
export const SkyFace = ({ w, h, dark }) => (
  <g><rect width={w} height={h} fill={dark ? '#0a1628' : '#a89c84'} stroke="#2a2418" /><rect width={w} height={h} fill="url(#bk-stone)" /><path d={`M4 ${h * 0.2} l9 5 l4 -3 M${w - 14} ${h * 0.8} l6 4 l3 8`} stroke="#5a5242" strokeWidth=".8" fill="none" />
    {SKY.map(([c, r]) => { const x = w * (0.12 + c * 0.19), y = h * (0.1 + r * 0.2); return dark ? <g key={`${c}${r}`}><circle cx={x} cy={y} r={w * 0.11} fill="url(#bk-sea)" /><path d={`M${x} ${y - w * 0.05} l${w * 0.014} ${w * 0.036} l${w * 0.036} ${w * 0.014} l-${w * 0.036} ${w * 0.014} l-${w * 0.014} ${w * 0.036} l-${w * 0.014} -${w * 0.036} l-${w * 0.036} -${w * 0.014} l${w * 0.036} -${w * 0.014}z`} fill="#d8fff4" /></g> : <circle key={`${c}${r}`} cx={x} cy={y} r={w * 0.022} fill="#c8bea4" stroke="#8a8068" strokeWidth=".5" />; })}
  </g>
);
// 문의 못판(못 25개 + 건 실)
export const PegFace = ({ w, h, line = [] }) => (
  <g><rect width={w} height={h} fill="#4a3220" stroke="#1a0e06" /><rect width={w} height={h} fill="url(#bk-wood)" />
    {[0, 1, 2, 3, 4].map((r) => [0, 1, 2, 3, 4].map((c) => { const [x, y] = pegAt(w, h, c, r); return <g key={`${c}${r}`}><circle cx={x + w * 0.01} cy={y + w * 0.014} r={w * 0.032} fill="#000" opacity=".5" /><circle cx={x} cy={y} r={w * 0.03} fill="url(#bk-brass)" stroke="#2a1606" strokeWidth={w * 0.006} /></g>; }))}
    {line.length > 1 && <g><path d={`M${line.map(([c, r]) => pegAt(w, h, c, r).join(' ')).join('L')}`} stroke={NEON} strokeOpacity=".35" strokeWidth={w * 0.07} fill="none" strokeLinejoin="round" strokeLinecap="round" /><path d={`M${line.map(([c, r]) => pegAt(w, h, c, r).join(' ')).join('L')}`} stroke="#c8fff0" strokeWidth={w * 0.022} fill="none" strokeLinejoin="round" strokeLinecap="round" /></g>}
  </g>
);
// 밸브판(3×2): 그림표 + 돌림 손잡이
export const ValveFace = ({ w, h, turned = [] }) => (
  <g><rect width={w} height={h} fill="#3e4a44" stroke="#12181a" /><rect width={w} height={h} fill="url(#bk-iron)" />
    {VALVES.map((id, i) => { const x = w * (0.18 + (i % 3) * 0.32), y = h * (0.26 + Math.floor(i / 3) * 0.46), on = turned.includes(id), s = w / 100; return (
      <g key={id} transform={`translate(${x} ${y}) scale(${s})`}><rect x="-11" y="10" width="22" height="13" fill="#e8dcc0" stroke="#2a2418" strokeWidth=".8" /><Sym id={id} y={16.5} s={0.42} /><g transform={`rotate(${on ? 90 : 0})`}><circle r="8.5" fill="none" stroke="#c2332c" strokeWidth="3.2" /><path d="M-8 0 h16 M0 -8 v16" stroke="#c2332c" strokeWidth="2.6" /><path d="M-8 -3 a8.5 8.5 0 0 1 8 -5.5" stroke="#ffa090" strokeWidth="1.2" fill="none" /></g><circle r="2.6" fill="url(#bk-brass)" stroke="#2a1606" strokeWidth=".6" /></g>); })}
  </g>
);

export const Room3 = memo(function Room3({ run, reduce, stage = 0 }) {
  const dark = fl(run, 'b3.dark'), open = fl(run, 'b3.plank'), out = fl(run, 'b3.exit');
  const barrels = BARRELS.map((b, i) => {
    const [th, y] = BAR_AT[i], [x, z] = onWall(th, 124);
    return { ...b, x, z, y, i };
  }).sort((a, b) => b.y - a.y || b.z - a.z);
  const lp = P(CAM, 0, 190, -10), pz = -44, planks = [-3, -2, -1, 0, 1, 2, 3], pw = 23;
  const px = (i) => -80.5 + i * pw;
  return (
    <Scene>
      <Tower pal={PAL} seed={21} fpal={['#4e4030', '#58483a', '#443628']} beam="#33261a" />
      {/* 벽을 도는 기름 관 */}
      {[58, 208].map((y) => <g key={y}>{Array.from({ length: 15 }, (_, i) => { const a = onWall(-72 + i * 10, 144), b = onWall(-62 + i * 10, 144), p = P(CAM, a[0], y, a[1]), q = P(CAM, b[0], y, b[1]); return <g key={i}><path d={`M${p[0]} ${p[1]} L${q[0]} ${q[1]}`} stroke="#1e1a14" strokeWidth={9 * p[2]} strokeLinecap="round" /><path d={`M${p[0]} ${p[1] - 1} L${q[0]} ${q[1] - 1}`} stroke={y === 58 ? '#8a5a34' : '#6a7274'} strokeWidth={6 * p[2]} strokeLinecap="round" /><path d={`M${p[0]} ${p[1] - 3} L${q[0]} ${q[1] - 3}`} stroke="#fff" strokeOpacity=".25" strokeWidth={1.4} /></g>; })}</g>)}
      {/* 통 선반 + 기름통 여섯 */}
      <g data-o="barrels">
        {[70].map((y) => [-63, -42, -21].map((th) => { const [x, z] = onWall(th, 124); return <Block key={th} x={x} z={z} y={y - 5} yaw={-th} w={54} h={5} d={46} c="#5a3e24" ct="#7a5634" />; }))}
        {[-73.5, -52.5, -31.5, -10.5].map((th) => { const [x, z] = onWall(th, 108); return <Block key={th} x={x} z={z} yaw={-th} w={5} h={66} d={5} c="#5a3e24" />; })}
        {barrels.map((b) => (
          <g key={b.s}><Shadow x={b.x} z={b.z} y={b.y} rx={24} />
            <Can x={b.x} z={b.z} y={b.y} r={18.5} r2={18.5} h={54} c="#8a5a30" ct="#6e4522">{({ x, y, w, h, k, e }) => (
              <g>{[0.12, 0.3, 0.72, 0.9].map((v) => <path key={v} d={`M${x - w / 2} ${y + h * v} A${w / 2} ${e} 0 0 0 ${x + w / 2} ${y + h * v}`} stroke="#3e464c" strokeWidth={3.4 * k} fill="none" />)}{[-0.6, -0.25, 0.1, 0.45].map((u) => <path key={u} d={`M${x + u * w / 2} ${y + e * 0.9} v${h}`} stroke="#2a1608" strokeOpacity=".5" />)}
                <ellipse cx={x} cy={y + h * 0.58} rx={11.5 * k} ry={11 * k} fill="#e8d8b0" stroke="#2a1608" strokeWidth=".8" /><Sym id={b.s} x={x} y={y + h * 0.58} s={0.68 * k} c="#3a1e0c" k="#e8d8b0" />
                <g transform={`translate(${x} ${y + h * 0.96})`}><rect x={-3 * k} y={-3 * k} width={6 * k} height={6 * k} rx="1" fill="url(#bk-brass)" stroke="#2a1606" strokeWidth=".5" /></g>
              </g>)}</Can>
          </g>))}
      </g>
      {/* 팻말 + 밸브판 */}
      <g data-o="sign"><OnWall th={4} y={146} w={72} h={32} d={3} c="#d8c8a0" tex="wood">{({ w }) => <g><Txt x={w / 2} y={12.5} s={6.8} c="#4a1a10" w={900}>불이 켜져 있으면</Txt><Txt x={w / 2} y={23.5} s={6.8} c="#4a1a10" w={900}>별은 보이지 않는다</Txt></g>}</OnWall></g>
      <g data-o="valves"><OnWall th={4} y={76} w={66} h={58} d={9} c="#3e4a44" tex="iron">{(p) => <ValveFace {...p} turned={fl(run, 'b3.valves') ? DROPS : []} />}</OnWall>{[-20, 0, 20].map((dx) => { const [x, z] = onWall(4, 144), a = P(CAM, x + dx, 76, z), b = P(CAM, x + dx, 58, z); return <path key={dx} d={`M${a[0]} ${a[1]} V${b[1]}`} stroke="#8a5a34" strokeWidth="5" />; })}</g>
      {/* 별 박힌 회벽 */}
      <g data-o="sky"><OnWall th={33} y={88} w={62} h={100} d={2} c="#a89c84" tex="none">{(p) => <SkyFace {...p} />}</OnWall></g>
      {/* 못판 문 */}
      <g data-o="door">
        <OnWall th={62} y={0} w={80} h={160} d={8} c="#3a342a" tex="stone">{() => null}</OnWall>
        <OnWall th={62} y={2} w={66} h={150} d={12} c="#5a3e26" tex="woodv">{({ w, h }) => <g><path d={`M${w / 3} 0 V${h} M${w * 2 / 3} 0 V${h}`} stroke="#000" strokeOpacity=".5" /><g transform="translate(6 14)"><PegFace w={w - 12} h={66} line={out ? STARS.hook.p : []} /></g><rect x="0" y={h * 0.6} width={w} height="8" fill="#3a4148" stroke="#14181c" /><circle cx={w * 0.16} cy={h * 0.72} r="4" fill="url(#bk-brass)" stroke="#2a1606" />{out && <rect width={w * 0.24} height={h} fill="#ffe0a0" opacity=".5" />}</g>}</OnWall>
      </g>
      {/* 기름 깡통·깔때기·삽 */}
      <Shadow x={104} z={-26} rx={46} rz={28} />
      <g data-o="cans">
        <Block x={112} z={-14} yaw={-28} w={58} h={20} d={38} c="#5a4028" ct="#74543a" />
        <Can x={98} z={-22} y={20} r={13} r2={11} h={26} c="#3e6a5a" ct="#2a4a3e">{({ x, y, w, h, k }) => <g><rect x={x - w * 0.36} y={y + h * 0.34} width={w * 0.72} height={h * 0.38} fill="#e8d8b0" stroke="#1a2a22" strokeWidth=".6" /><Txt x={x} y={y + h * 0.61} s={6.5 * k} c="#2a1a10" w={900}>기름</Txt><path d={`M${x + 2 * k} ${y - 4} q${10 * k} ${-12 * k} ${14 * k} ${2 * k}`} stroke="#2a4a3e" strokeWidth={2.4 * k} fill="none" /></g>}</Can>
        <Can x={124} z={-8} y={20} r={11} r2={11} h={19} c="#a8482e" ct="#6e2c18" />
        {(() => { const [x, y, k] = P(CAM, 84, 0, -46); return <g transform={`translate(${x} ${y}) scale(${k * 0.9})`}><ellipse rx="19" ry="7" fill="#0e0a08" /><path d="M-11 -4 h22 l-9 -14 v-13 h-4 v13z" fill="#8a949a" stroke="#22282c" /><path d="M-7 -6 l6 -11" stroke="#fff" strokeOpacity=".6" strokeWidth="1.5" /></g>; })()}
      </g>
      {/* 헐거운 널 일곱 장 */}
      <g data-o="plank">{planks.map((_, i) => { const up = open && i === PLANK, x0 = px(i) - pw / 2 + 0.8, x1 = px(i) + pw / 2 - 0.8, q = [P(CAM, x0, 0, pz + 32), P(CAM, x1, 0, pz + 32), P(CAM, x1, 0, pz - 32), P(CAM, x0, 0, pz - 32)]; const dd = `M${q.map((p) => `${p[0]} ${p[1]}`).join('L')}z`; return (
        <g key={i}><path d={dd} fill={up ? '#080604' : ['#6a5038', '#745a40', '#624a34'][i % 3]} stroke="#1a100a" strokeWidth="1.3" />{!up && <path d={dd} fill="url(#bk-wood)" />}{!up && [q[0], q[1], q[2], q[3]].map((p, j) => <circle key={j} cx={p[0] + (j === 0 || j === 3 ? 5 : -5)} cy={p[1] + (j < 2 ? 5 : -5)} r="1.3" fill="#1a100a" />)}</g>); })}
        {open && (() => { const [x, y, k] = P(CAM, px(PLANK) + 26, 3, pz); return <path d={`M${x - 10 * k} ${y - 34 * k} l${20 * k} ${3 * k} l${14 * k} ${58 * k} l${-22 * k} ${-3 * k}z`} fill="#745a40" stroke="#1a100a" strokeWidth="1.3" />; })()}
      </g>
      {!dark && <g><Glow x={lp[0]} y={lp[1]} r={210} o={0.85} reduce={reduce} /></g>}
      {/* ── 불 끈 방: 푸른 어둠을 씌우고 야광만 그 위에 ── */}
      {dark && <g pointerEvents="none"><rect width="360" height="480" fill="#0a1c38" opacity=".66" /><rect width="360" height="480" fill="#4a8ac0" opacity=".08" />
        {barrels.map((b) => { const [x, y, k] = P(CAM, b.x, b.y + 2, b.z - 18); const [ex, y0, ek] = P(CAM, b.x, b.y, b.z), yt = P(CAM, b.x, b.y + 54, b.z)[1], ey = yt + (y0 - yt) * 0.58; return [<ellipse key={b.s} cx={ex} cy={ey} rx={11.5 * ek} ry={11 * ek} fill="#0c1a30" />, ...Array.from({ length: b.n }, (_, j) => <Drop key={`${b.s}${j}`} x={x + (j - (b.n - 1) / 2) * 8.5 * k} y={y + (j % 2) * 3} s={0.92 * k} />)]; })}
        <OnWall th={33} y={88} w={62} h={100} d={2} clear>{(p) => <SkyFace {...p} dark />}</OnWall>
        {!open && [[-10, 90, 12], [6, 66, -4], [0, 42, 14], [16, 18, 2], [6, -8, 16], [12.5, -34, 0]].map(([x, z, r], i) => { const [a, b, k] = P(CAM, x, 0, z); return <g key={i}><ellipse cx={a} cy={b} rx={11 * k} ry={6 * k} fill="url(#bk-sea)" opacity=".7" /><g transform={`translate(${a} ${b}) scale(1 .62)`}><Foot s={0.82 * k} r={180 + r} /></g></g>; })}
        {out && <OnWall th={62} y={2} w={66} h={150} d={12} clear>{({ w }) => <g transform="translate(6 14)"><PegFace w={w - 12} h={66} line={STARS.hook.p} /></g>}</OnWall>}
      </g>}
      {/* 매달린 등불(누르면 켜고 끔) */}
      <g data-o="lamp"><path d={`M${lp[0]} 0 V${lp[1] - 30}`} stroke="#1e1812" strokeWidth="2.6" /><Lantern x={lp[0]} y={lp[1] + 14} s={1.5} lit={!dark} reduce={reduce} /><path d={`M${lp[0] + 14} ${lp[1] + 6} v14`} stroke="#c8a468" strokeWidth="1.5" /><circle cx={lp[0] + 14} cy={lp[1] + 22} r="3" fill="#c2332c" stroke="#3a0a08" /></g>
      {stage >= 2 && <svg x="238" y="286" width="42" height="84" viewBox="0 0 100 200" opacity={stage > 2 ? 0.95 : 0.55}><Diver red={stage > 2} id="b3s" reduce={reduce} /></svg>}
      <Traces list={TRACES.b3} n={run.flags.loop_b3} at={[[70, 92, 14, -6], [276, 92, 14, 5], [236, 252, 12, -5]]} />
    </Scene>
  );
});
