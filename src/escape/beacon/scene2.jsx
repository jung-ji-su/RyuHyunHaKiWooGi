// 끝나지 않는 등대 2방 거울의 방(2026-12-22) — 침실. Bedroom에 mir를 주면 '거울 속의 방'(서랍이 열려 있고, 벽지에 문이 있고, 침대에 잠수부가 앉아 있다).
// 거울 확대 화면(z2)이 이 그림을 좌우로 뒤집어 그대로 보여 준다 — 뒤집힌 방에서 진짜 방의 자리를 거꾸로 찾아야 한다.
import { memo } from 'react';
import { CAM, P, onWall } from './geo';
import { Scene, Tower, Block, OnWall, Shadow, Glow, StormView, Porthole, Lantern, Traces } from './kit';
import { Sym, Diver } from './art';
import { PANELS, DOOR_AT, DRAWER, HALVES, TRACES } from './data';

const fl = (run, k) => !!run.flags[k];
const PAL = ['#58708a', '#526a84', '#5e768e', '#4e657e', '#567088'];   // 푸른 벽지 뒤 돌벽
const WALLP = { a: '#3e5a5e', b: '#4a6a6c', gold: '#c8a860' };
const PTH = [22, 34.5, 47, 59.5, 72];   // 벽지 판 다섯의 각도

// 손잡이 달린 거울 틀(판 안쪽 좌표)
const MirrorFace = ({ w, h, open, reduce }) => (
  <g>
    <rect width={w} height={h} rx="4" fill="url(#bk-brass)" stroke="#2a1606" /><rect x="5" y="5" width={w - 10} height={h - 10} fill="#8aa6ae" stroke="#2a1606" />
    <rect x="5" y="5" width={w - 10} height={h - 10} fill="#122028" opacity=".62" />
    <path d={`M6 ${h * 0.7} h${w - 12} v${h * 0.28} h-${w - 12}z`} fill="#3a2a20" opacity=".7" /><rect x={w * 0.3} y={h * 0.42} width={w * 0.18} height={h * 0.3} fill="#5a3a24" opacity=".8" /><circle cx={w * 0.62} cy={h * 0.24} r="6" fill="#ffd890" opacity=".7" />
    <path d={`M8 ${h * 0.4} L${w * 0.55} 8 M8 ${h * 0.55} L${w * 0.8} 8`} stroke="#fff" strokeOpacity=".3" strokeWidth="4" />
    {!open && <g><path d={`M-4 -5 q${w / 2} -9 ${w + 8} 0 l3 ${h * 0.82} q-5 7 -10 0 q-6 9 -12 1 q-6 8 -12 0 q-7 9 -13 1 q-6 7 -11 -1 l-7 -2z`} fill="#d8d0bc" stroke="#6a624e" strokeWidth=".8" /><path d={`M6 -4 q-3 ${h * 0.4} 2 ${h * 0.82} M18 -7 q4 ${h * 0.4} -1 ${h * 0.86} M32 -8 q-4 ${h * 0.4} 2 ${h * 0.86} M44 -6 q3 ${h * 0.4} 0 ${h * 0.84}`} stroke="#8a826c" strokeWidth="1.6" fill="none" />
      <g style={reduce ? undefined : { transformOrigin: `${w / 2}px ${h * 0.3}px`, animation: 'bkSway 5s ease-in-out infinite' }}><rect x={w / 2 - 14} y={h * 0.26} width="28" height="22" fill="#f4eedc" stroke="#7a6a48" strokeWidth=".7" /><path d={`M${w / 2 - 10} ${h * 0.26 + 7} h20 M${w / 2 - 10} ${h * 0.26 + 12} h20 M${w / 2 - 10} ${h * 0.26 + 17} h12`} stroke="#4a3a2a" strokeWidth="1.3" /></g></g>}
  </g>
);
// 벽지 한 판(문양 + 덩굴)
export const Panel = ({ id, w, h, door, knob }) => (
  <g>
    <rect width={w} height={h} fill={WALLP.a} />{[0, 1, 2, 3].map((i) => <rect key={i} x={i * w / 4} width={w / 8} height={h} fill={WALLP.b} />)}
    <rect x="1.5" y="1.5" width={w - 3} height={h - 3} fill="none" stroke={WALLP.gold} strokeWidth=".9" />
    <ellipse cx={w / 2} cy={h * 0.34} rx={w * 0.38} ry={w * 0.38} fill="#24383c" stroke={WALLP.gold} strokeWidth="1" /><Sym id={id} x={w / 2} y={h * 0.34} s={w / 42} c="#e8d090" k="#24383c" />
    {[0.66, 0.84].map((v) => <g key={v} stroke={WALLP.gold} strokeWidth=".8" fill="none" opacity=".8"><path d={`M${w * 0.2} ${h * v} q${w * 0.15} -8 ${w * 0.3} 0 t${w * 0.3} 0`} /><circle cx={w / 2} cy={h * v - 6} r="1.5" fill={WALLP.gold} /></g>)}
    {door && <g><rect x="2.5" y="2.5" width={w - 5} height={h - 3} fill="none" stroke="#0a0f10" strokeWidth="2.6" /><rect x="4" y="4" width={w * 0.2} height={h - 6} fill="#ffe0a0" opacity=".6" /></g>}
    {(door || knob) && <g><circle cx={w * 0.8} cy={h * 0.62} r="3.6" fill="#dfe8ee" stroke="#2a3238" /><circle cx={w * 0.78} cy={h * 0.6} r="1.2" fill="#fff" /></g>}
  </g>
);
// 서랍장 앞면: 칸 둘(닻·별) × 줄 셋
export const DrawerFace = ({ w, h, open, front }) => (
  <g>{[0, 1].map((c) => [0, 1, 2].map((r) => {
    const x = 4 + c * (w / 2 - 1), y = 5 + r * (h - 8) / 3, dw = w / 2 - 7, dh = (h - 8) / 3 - 4, on = open && open[0] === c && open[1] === r;
    return <g key={`${c}${r}`}><rect x={x} y={y} width={dw} height={dh} fill="#0c0604" /><g transform={on ? `translate(${front ? -4 : 3} ${dh * 0.42})` : undefined}><rect x={x} y={y} width={dw} height={dh} fill="#86532e" stroke="#2a1408" /><path d={`M${x + 1} ${y + 1} h${dw - 2}`} stroke="#d8a068" strokeOpacity=".6" /><Sym id={c ? 'star' : 'anchor'} x={x + dw * 0.27} y={y + dh / 2} s={dh / 40} c="#e8cc90" k="#5a3218" /><circle cx={x + dw * 0.66} cy={y + dh / 2} r="2.3" fill="url(#bk-brass)" stroke="#2a1606" strokeWidth=".5" /></g></g>;
  }))}</g>
);
// 침대 머리판의 반쪽 글자(왼쪽 반만)
export const HalfLetters = ({ w, h, s = 15, full = -1 }) => (
  <g>{HALVES.map((t, i) => { const x = w * (0.14 + i * 0.24), y = h * 0.62; return (
    <g key={t} transform={`translate(${x} ${y})`}>
      <clipPath id={`hl${i}${s}`}><rect x={-s} y={-s * 1.2} width={s} height={s * 1.7} /></clipPath>
      <rect x={-s * 0.62} y={-s * 1} width={s * 1.24} height={s * 1.3} fill="#4a2a14" stroke="#1e0e06" strokeWidth={s * 0.05} /><path d={`M0 ${-s} v${s * 1.3}`} stroke="#1e0e06" strokeWidth={s * 0.05} />
      <g clipPath={`url(#hl${i}${s})`}><text textAnchor="middle" fontSize={s} fontWeight="900" fill="#e8cc90" fontFamily="'Noto Sans KR',sans-serif">{t}</text></g>
      {full === i && <g transform="scale(-1 1)"><g clipPath={`url(#hl${i}${s})`}><text textAnchor="middle" fontSize={s} fontWeight="900" fill="#d8f0f6" fontFamily="'Noto Sans KR',sans-serif">{t}</text></g></g>}
    </g>); })}</g>
);

export const Bedroom = memo(function Bedroom({ run, mir, reduce, plain }) {
  const o = (id) => (plain ? {} : { 'data-o': id });
  const [dx, dz] = onWall(-41, 122), [bx, bz] = onWall(50, 80), bedYaw = -50;
  const br = (bedYaw * Math.PI) / 180, bp = (a, b, y) => P(CAM, bx + a * Math.cos(br) - b * Math.sin(br), y, bz + a * Math.sin(br) + b * Math.cos(br));
  const seat = bp(-6, -18, 38);
  return (
    <g>
      <Tower pal={PAL} seed={11} dado="#4a2e1e" fpal={['#5e3e2a', '#6a4832', '#523524']} beam="#3e2818" />
      {/* 둥근 창 */}
      <g {...o('window')}><OnWall th={-66} y={112} w={56} h={56} d={4} clear>{({ w, h }) => <Porthole cx={w / 2} cy={h / 2} r={19}><StormView id={`b2w${mir ? 'm' : ''}${plain ? 'p' : ''}`} r={19} reduce={reduce} ship={mir} /></Porthole>}</OnWall>
        <OnWall th={-66} y={96} w={74} h={90} d={2} clear>{({ w, h }) => <g><path d={`M-2 2 h${w + 4}`} stroke="#8a6234" strokeWidth="4" /><path d={`M0 2 q14 ${h * 0.5} 2 ${h} h12 q6 -${h * 0.5} 4 -${h}z M${w} 2 q-14 ${h * 0.5} -2 ${h} h-12 q-6 -${h * 0.5} -4 -${h}z`} fill="#7a2e36" stroke="#2a0c10" /><path d={`M6 4 q10 40 3 ${h - 4} M${w - 6} 4 q-10 40 -3 ${h - 4}`} stroke="#b8606a" strokeOpacity=".5" fill="none" /></g>}</OnWall></g>
      {/* 벽시계(한 시간 반 빠른) */}
      <g {...o('clock')}><OnWall th={-24} y={150} w={40} h={58} d={6} clear>{({ w }) => <g><path d="M2 14 L20 0 L38 14 V44 H2z" fill="#6a4020" stroke="#1e0e04" /><circle cx={w / 2} cy="26" r="13" fill="#f4eedc" stroke="#2a1606" strokeWidth="1.5" />{Array.from({ length: 12 }, (_, i) => <path key={i} d="M0 -11.5 v2.6" transform={`translate(${w / 2} 26) rotate(${i * 30})`} stroke="#2a1a10" strokeWidth=".9" />)}<g transform={`translate(${w / 2} 26) ${mir ? 'scale(-1 1)' : ''}`}><path d="M0 0 V-6.5" transform="rotate(-45)" stroke="#111" strokeWidth="2" strokeLinecap="round" /><path d="M0 0 V-10" transform="rotate(180)" stroke="#111" strokeWidth="1.3" strokeLinecap="round" /></g><path d="M20 44 v10" stroke="#c8923a" /><circle cx="20" cy="55" r="3.6" fill="url(#bk-brass)" /></g>}</OnWall></g>
      {/* 서랍장 + 등불·물그릇 */}
      <Shadow x={dx} z={dz - 10} rx={44} rz={30} />
      <g {...o('dresser')}>
        <Block x={dx} z={dz} yaw={41} w={74} h={78} d={38} c="#6e4224" ct="#8a5a34" faces={{ front: (p) => <DrawerFace {...p} open={mir || fl(run, 'b2.drawer') ? DRAWER : null} front /> }} />
        {(() => { const [x, y] = P(CAM, dx - 16, 78, dz - 6); return <Lantern x={x} y={y} s={0.95} reduce={reduce} />; })()}
        {(() => { const [x, y, k] = P(CAM, dx + 18, 78, dz + 8); return <g transform={`translate(${x} ${y}) scale(${k})`}><path d="M-13 -9 h26 q-2 11 -13 11 q-11 0 -13 -11z" fill="#dfe6ea" stroke="#4a5a64" /><ellipse cy="-9" rx="13" ry="3.6" fill="#7aa0b0" stroke="#4a5a64" /><path d="M-10 -5 q8 3 18 1" stroke="#3a6a9a" strokeWidth="1.2" fill="none" /></g>; })()}
      </g>
      {(() => { const [x, y] = P(CAM, dx - 16, 78, dz - 6); return <Glow x={x} y={y - 14} r={78} reduce={reduce} />; })()}
      {/* 큰 거울 */}
      <Shadow x={-2} z={132} rx={34} rz={10} />
      <g {...o('mirror')}><OnWall th={-2} y={4} w={58} h={142} d={8} c="#6a4a1e">{(p) => <MirrorFace {...p} open={fl(run, 'b2.cloth')} reduce={reduce} />}</OnWall></g>
      {/* 벽지 판 다섯 */}
      <g {...o('paper')}>{PANELS.map((id, i) => <OnWall key={id} th={PTH[i]} y={92} w={31} h={112} d={2} c={WALLP.a} tex="none">{(p) => <Panel id={id} {...p} door={mir && id === DOOR_AT} knob={!mir && fl(run, 'b2.exit') && id === DOOR_AT} />}</OnWall>)}</g>
      {!mir && fl(run, 'b2.exit') && <Glow x={P(CAM, ...[onWall(PTH[1])[0], 140, onWall(PTH[1])[1]])[0]} y={170} r={60} reduce={reduce} />}
      {/* 침대: 머리판이 벽 쪽 */}
      <Shadow x={bx - 6} z={bz - 10} rx={66} rz={56} />
      <g {...o('bed')}>
        {(() => { const [hx, hz] = onWall(50, 134); return <Block x={hx} z={hz} yaw={bedYaw} w={80} h={84} d={6} c="#7a4a26" ct="#94602f" faces={{ front: ({ w, h }) => <g><rect x="4" y="4" width={w - 8} height={h * 0.42} fill="#8a5630" stroke="#2a1408" /><HalfLetters w={w} h={h * 0.5} s={13} /></g> }} />; })()}
        <Block x={bx} z={bz} yaw={bedYaw} w={76} h={26} d={106} c="#5e3820" ct="#5e3820" />
        <Block x={bx} z={bz} yaw={bedYaw} y={26} w={74} h={13} d={104} c="#e8e2d2" ct="#f4efe2" tex="cloth" />
        <Block x={bx + 11 * -Math.sin(br) * -1} z={bz - 11 * Math.cos(br)} yaw={bedYaw} y={27} w={79} h={14.5} d={84} c="#2e4a78" ct="#3a5a8e" tex="cloth" faces={{ top: ({ w, h }) => <g>{[0, 1, 2, 3].map((a) => [0, 1, 2, 3].map((b) => (a + b) % 2 === 0 && <rect key={`${a}${b}`} x={a * w / 4} y={b * h / 4} width={w / 4} height={h / 4} fill="#c8503e" opacity=".75" />))}<path d={`M0 ${h * 0.04} h${w}`} stroke="#f4efe2" strokeWidth="6" /></g>, front: ({ w, h }) => <path d={`M0 ${h - 2} q${w / 8} -5 ${w / 4} 0 t${w / 4} 0 t${w / 4} 0 t${w / 4} 0`} stroke="#8aa0c8" fill="none" /> }} />
        {(() => { const [x, y, k] = bp(0, 40, 39); return <g transform={`translate(${x} ${y}) scale(${k})`}><path d="M-26 0 q-3 -12 7 -13 q18 -4 37 2 q9 3 6 12 q-3 8 -24 8 q-24 0 -26 -9z" fill="#fbf8ee" stroke="#8a8270" /><path d="M-18 -3 q14 5 34 1" stroke="#c8c0ac" fill="none" /></g>; })()}
        <Block x={bx - 53 * -Math.sin(br)} z={bz - 53 * Math.cos(br)} yaw={bedYaw} w={80} h={42} d={5} c="#7a4a26" ct="#94602f" faces={{ front: ({ w, h }) => <rect x="6" y="6" width={w - 12} height={h - 16} fill="#8a5630" stroke="#2a1408" /> }} />
      </g>
      {mir && <svg x={seat[0] - 36} y={seat[1] - 112} width="72" height="144" viewBox="0 0 100 200" overflow="visible"><Diver id="b2d" reduce={reduce} lamp={false} /></svg>}
      {/* 둥근 깔개 */}
      {(() => { const [x, y, k] = P(CAM, -14, 0, -20); return <g><ellipse cx={x} cy={y} rx={58 * k} ry={24 * k} fill="#6a2a34" stroke="#2a0c12" /><ellipse cx={x} cy={y} rx={50 * k} ry={20 * k} fill="none" stroke="#e0b870" strokeWidth="2.5" strokeDasharray="7 4" /><ellipse cx={x} cy={y} rx={36 * k} ry={14 * k} fill="#7e3642" /><g transform={`translate(${x} ${y}) scale(1 .42)`}><Sym id="anchor" s={2.5} c="#e0b870" o={0.75} /></g></g>; })()}
      {/* 궤짝: 뚜껑에 그림 단추 여덟 */}
      <Shadow x={-104} z={-28} rx={48} rz={34} />
      <g {...o('chest')}>
        <Block x={-108} z={-26} yaw={26} w={78} h={34} d={46} c="#5a3a20" ct="#7a522e" faces={{ front: ({ w, h }) => <g>{[0.14, 0.86].map((u) => <rect key={u} x={w * u - 3.5} width="7" height={h} fill="#3a4148" stroke="#14181c" strokeWidth=".6" />)}<path d={`M0 ${h * 0.28} h${w}`} stroke="#1e1006" strokeWidth="1.6" /><rect x={w / 2 - 8} y={h * 0.16} width="16" height="14" rx="2" fill="url(#bk-brass)" stroke="#2a1606" /></g>, top: ({ w, h }) => fl(run, 'b2.chest') ? <g><rect x="4" y="4" width={w - 8} height={h - 8} fill="#0c0705" /><path d={`M8 ${h - 6} q${w * 0.25} -16 ${w * 0.5} -6 t${w * 0.4} 2 v4z`} fill="#5a6a7a" /></g> : <g><rect x="7" y="6" width={w - 14} height={h - 12} fill="#3a2412" stroke="#c8923a" /><g>{Array.from({ length: 8 }, (_, i) => <circle key={i} cx={w * (0.2 + (i % 4) * 0.2)} cy={h * (0.33 + Math.floor(i / 4) * 0.34)} r="5.2" fill="url(#bk-brass)" stroke="#2a1606" strokeWidth=".6" />)}</g></g> }} />
        {fl(run, 'b2.chest') && (() => { const [x, y, k] = P(CAM, -108, 36, -20); return <g transform={`translate(${x} ${y - 9 * k}) scale(${k})`}><path d="M-34 0 l4 -34 l70 -7 l6 34z" fill="#4a2e18" stroke="#1e1006" /><path d="M-34 0 l4 -34 l70 -7 l6 34z" fill="url(#bk-wood)" /><path d="M-27 -5 l3 -24 l58 -6 l4 24z" fill="#2a180c" stroke="#8a6234" /><path d="M-30 -34 l70 -7 l1 5 l-71 7z" fill="#8a5e36" stroke="#1e1006" /></g>; })()}
      </g>
      {!plain && <Traces list={TRACES.b2} n={run.flags.loop_b2} at={[[92, 82, 13, -5], [178, 100, 13, 3], [286, 80, 13, 6]]} />}
    </g>
  );
});
export const Room2 = memo(function Room2(p) { return <Scene><Bedroom {...p} />{p.stage >= 2 && <g opacity={p.stage > 2 ? 0.95 : 0.55}><svg x="156" y="196" width="40" height="80" viewBox="0 0 100 200"><Diver red={p.stage > 2} id="b2s" reduce={p.reduce} /></svg></g>}</Scene>; });
export const MirrorRoom = memo(function MirrorRoom(p) { return <Bedroom {...p} mir plain />; });
