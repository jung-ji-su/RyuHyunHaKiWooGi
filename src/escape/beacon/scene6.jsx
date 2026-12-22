// 끝나지 않는 등대 6방 전시실(2026-12-22) — 앞 방에서 본 물건 여섯이 유리 덮개 아래 놓여 있다(놓인 순서는 flags b6.at). 가운데엔 잠수부.
// 순서가 맞으면 받침마다 글자가 켜지고(REVEAL) 헬멧 안이 보인다 — 지난 밤들의 현하.
import { memo } from 'react';
import { CAM, P } from './geo';
import { Scene, Tower, Block, OnWall, Can, Shadow, Glow, Txt, Traces, Lantern } from './kit';
import { Thing, Diver } from './art';
import { RELICS, REVEAL, TRACES, RELIC_ART, relicsAt } from './data';

const fl = (run, k) => !!run.flags[k];
const PAL = ['#6a4048', '#623a42', '#70464e', '#5a343c', '#683e46'];
const SPOT = [[-104, -34], [-92, 30], [-50, 72], [50, 72], [92, 30], [104, -34]];   // 받침 여섯(왼쪽부터 입장 순서)
// 현하 얼굴(헬멧 창 안): 진짜 햄찌 그림을 줄 수 없는 방 장면에선 간단한 얼굴
export const TinyFace = () => <g><rect x="34" y="28" width="32" height="32" fill="#1a3a42" /><circle cx="42" cy="37" r="3.5" fill="#d8904a" /><circle cx="58" cy="37" r="3.5" fill="#d8904a" /><ellipse cx="50" cy="48" rx="11" ry="10.5" fill="#e8a85e" /><ellipse cx="50" cy="52" rx="6.5" ry="5" fill="#fbeed8" /><circle cx="46" cy="46" r="1.3" fill="#1a1010" /><circle cx="54" cy="46" r="1.3" fill="#1a1010" /><circle cx="50" cy="49.5" r="1" fill="#c86a6a" /><path d="M45 48.5 v4 M55 48.5 v4" stroke="#8adfff" strokeWidth="1.3" /></g>;
// 액자 그림: 등대로 걸어 들어가는 뒷모습, 그 등대 안에 또 같은 그림
export const LoopPic = ({ w, h, n = 3 }) => (
  <svg width={w} height={h} viewBox="0 0 80 60" preserveAspectRatio="none">
    <rect width="80" height="60" fill="#22405e" /><path d="M0 40 q10 -5 20 0 t20 0 t20 0 t20 0 v20 h-80z" fill="#0e2438" /><path d="M0 14 q20 -10 40 0 t40 -4 v-10 h-80z" fill="#122234" /><path d="M18 50 q22 -12 46 0 v10 h-46z" fill="#3a3a34" />
    <path d="M27 50 l4 -40 h18 l4 40z" fill="#e8e0cc" stroke="#2a2018" /><path d="M29.5 26 h21 l.8 8 h-22.6z" fill="#c2332c" /><rect x="33" y="3" width="14" height="8" fill="#1a1a1e" stroke="#8a6a3a" />
    {n > 0 ? <svg x="32" y="36" width="16" height="12" viewBox="0 0 80 60"><LoopPic w={80} h={60} n={n - 1} /></svg> : <rect x="32" y="36" width="16" height="12" fill="#ffe0a0" />}
    <g transform="translate(18 50)"><circle cy="-7" r="4" fill="#d8904a" /><path d="M-4 -4 h8 l1.5 9 h-11z" fill="#e6b52e" /></g>
  </svg>
);

export const Room6 = memo(function Room6({ run, reduce, stage = 0 }) {
  const ok = fl(run, 'b6.order'), out = fl(run, 'b6.exit'), at = relicsAt(run), dv = P(CAM, 0, 18, 104);
  return (
    <Scene>
      <Tower pal={PAL} seed={41} dado="#2e1a16" fpal={['#6a4a34', '#76543c', '#5e402c']} beam="#4a3018" />
      <g data-o="sign"><OnWall th={-68} y={104} w={62} h={66} d={4} c="#241a14">{({ w, h }) => <g><rect x="3" y="3" width={w - 6} height={h - 6} fill="none" stroke="#c8a04a" /><Txt x={w / 2} y={21} s={12} c="#f0dca8" w={900} f="'Noto Serif KR',serif">그날 밤</Txt><path d={`M14 29 h${w - 28}`} stroke="#c8a04a" /><Txt x={w / 2} y={43} s={7} c="#d8c8a0">관람은 그날 밤의</Txt><Txt x={w / 2} y={54} s={7} c="#d8c8a0">시계를 따라</Txt></g>}</OnWall></g>
      <g data-o="door">
        <OnWall th={-34} y={0} w={76} h={162} d={8} c="#3a2a22" tex="stone">{() => null}</OnWall>
        <OnWall th={-34} y={2} w={62} h={152} d={12} c="#4e2e1c" tex="woodv">{({ w, h }) => <g>{[[0.06, 0.05], [0.52, 0.05], [0.06, 0.52], [0.52, 0.52]].map(([a, b]) => <rect key={`${a}${b}`} x={w * a} y={h * b} width={w * 0.42} height={h * 0.4} fill="#5e3a24" stroke="#1a0c06" />)}<circle cx={w * 0.86} cy={h * 0.5} r="6.5" fill="url(#bk-brass)" stroke="#2a1606" /><path d={`M${w * 0.86} ${h * 0.49} v5`} stroke="#0a0604" strokeWidth="2.4" strokeLinecap="round" />{out && <rect width={w * 0.24} height={h} fill="#ffe0a0" opacity=".6" />}</g>}</OnWall>
        <OnWall th={-34} y={166} w={56} h={17} d={4} c="#241a14">{({ w }) => <Txt x={w / 2} y={12} s={9} c="#f0dca8" w={900}>등롱실 ▲</Txt>}</OnWall>
      </g>
      <g data-o="paint"><OnWall th={36} y={104} w={92} h={74} d={6} c="#a87a30" tex="none">{({ w, h }) => <g><rect x="1.5" y="1.5" width={w - 3} height={h - 3} fill="none" stroke="#ffe0a0" strokeOpacity=".7" /><g transform="translate(7 7)"><LoopPic w={w - 14} h={h - 14} /></g></g>}</OnWall></g>
      {/* 가운데 잠수부 */}
      <Shadow x={0} z={98} rx={44} rz={24} />
      <g data-o="diver">
        <Can x={0} z={104} r={36} r2={33} h={18} c="#3a2620" ct="#5a3c30" />
        <svg x={dv[0] - 43} y={dv[1] - 168} width="86" height="172" viewBox="0 0 100 200" overflow="visible"><Diver id="b6d" reduce={reduce} lamp={false} face={ok ? <TinyFace /> : undefined} red={!ok && stage > 2} /></svg>
      </g>
      {[-1, 1].map((s) => { const a = P(CAM, s * 38, 42, 70); return <g key={s}><path d={`M${a[0]} ${a[1]} V${P(CAM, s * 38, 0, 70)[1]}`} stroke="url(#bk-brass)" strokeWidth="4" /><circle cx={a[0]} cy={a[1]} r="4" fill="url(#bk-brass)" stroke="#2a1606" /></g>; })}
      {(() => { const a = P(CAM, -38, 40, 70), b = P(CAM, 38, 40, 70); return <path d={`M${a[0]} ${a[1]} Q180 ${a[1] + 22} ${b[0]} ${b[1]}`} stroke="#a82e3a" strokeWidth="5" fill="none" strokeLinecap="round" />; })()}
      {/* 받침 여섯 + 유리 덮개 */}
      <g data-o="show">{[2, 3, 1, 4, 0, 5].map((i) => { const [x, z] = SPOT[i], [sx, sy, k] = P(CAM, x, 56, z); return (
        <g key={i}><Shadow x={x} z={z - 4} rx={30} rz={22} /><Block x={x} z={z} yaw={x < 0 ? 16 : -16} w={36} h={56} d={34} c="#4a3230" ct="#7a2e3a" faces={{ front: ({ w, h }) => <g><rect x="4" y="5" width={w - 8} height="17" fill="url(#bk-brass)" stroke="#2a1606" strokeWidth=".6" />{ok ? <Txt x={w / 2} y={18} s={12} c="#3a0c08" w={900}>{REVEAL[i]}</Txt> : <Txt x={w / 2} y={16.5} s={7} c="#2a1606" w={900}>{RELICS[at[i]].name}</Txt>}<rect x="5" y="28" width={w - 10} height={h - 34} fill="none" stroke="#1a0c0a" strokeOpacity=".7" /></g> }} />
          <g transform={`translate(${sx} ${sy}) scale(${k})`}><ellipse rx="15" ry="5" fill="#a83a4a" stroke="#3a0c14" /><Thing id={RELIC_ART[at[i]]} y={-17} s={0.72} /><path d="M-16 0 V-26 q0 -15 16 -15 q16 0 16 15 V0 q-16 6 -32 0z" fill="#d8f0f4" fillOpacity=".14" stroke="#e8f8fa" strokeOpacity=".7" strokeWidth="1" /><circle cy="-43" r="2.6" fill="url(#bk-brass)" stroke="#2a1606" strokeWidth=".5" /><path d="M-11 -7 V-26 q1 -8 7 -10" stroke="#fff" strokeOpacity=".7" strokeWidth="2" fill="none" strokeLinecap="round" /></g>
          <Glow x={sx} y={sy - 18 * k} r={36 * k} reduce={reduce} o={0.55} />
        </g>); })}</g>
      {/* 방명록 대(받침들 앞) */}
      <g data-o="guest"><Shadow x={31} z={-84} rx={22} /><Block x={31} z={-84} yaw={0} w={12} h={60} d={12} c="#4e2e1c" /><Block x={31} z={-84} yaw={0} y={60} w={42} h={6} d={32} c="#4e2e1c" ct="#6a4228" />{(() => { const [x, y, k] = P(CAM, 31, 68, -88); return <g transform={`translate(${x} ${y}) scale(${k})`}><path d="M-19 1 l17 -8 l21 6 l-17 9z" fill="#f4ead0" stroke="#5a4a2a" /><path d="M-1 -7 l3 14" stroke="#a89a78" /><path d="M-13 0 l10 -4 M-9 2 l10 -4 M5 3 l9 -4" stroke="#3a4a7a" strokeWidth="1" /><path d="M12 -4 l12 -16" stroke="#e8e0cc" strokeWidth="2.4" /></g>; })()}</g>
      {(() => { const [x, y, k] = P(CAM, 0, CAM.H, -20), y2 = P(CAM, 0, 230, -20)[1]; return <g><path d={`M${x} ${y} V${y2}`} stroke="#2a2018" strokeWidth={k * 2} /><Lantern x={x} y={y2 + 38} s={1.15} reduce={reduce} /><Glow x={x} y={y2 + 24} r={150} o={0.85} reduce={reduce} /></g>; })()}
      <Traces list={TRACES.b6} n={run.flags.loop_b6} at={[[84, 104, 12, -6], [258, 96, 12, 4], [180, 432, 12, -3]]} />
    </Scene>
  );
});
