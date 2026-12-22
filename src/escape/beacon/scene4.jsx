// 끝나지 않는 등대 4방 뒤집힌 방(2026-12-22) — 부엌. 똑바로 그린 방 전체를 180도 돌려 놓는다: 현하가 선 곳은 천장이고, 가구는 머리 위(바닥)에 매달려 있다.
// 천장에 난 해치(회전 뒤 화면 아래)가 나가는 곳. 여기서는 무거운 것이 떠오르고 가벼운 것이 가라앉는다. 글씨도 뒤집혀 보인다.
import { memo } from 'react';
import { CAM_UP as C, P, onWall } from './geo';
import { Scene, Tower, Block, OnWall, Can, Shadow, Glow, Txt, StormView, Porthole, Traces, chalkFont } from './kit';
import { Sym, Diver, Thing } from './art';
import { CAN_IDS, HEAVY, MEMO, turned, TRACES } from './data';

const fl = (run, k) => !!run.flags[k];
const PAL = ['#8a9a8e', '#7e8f84', '#94a498', '#74857a', '#86968a'];
const CAN_C = { tuna: '#3a6a9a', peach: '#e08a5a', octo: '#9a3a4e', bean: '#5a7a3a' };
// 통조림(가운데 아래 원점, 폭 30·높이 34)
export const TinCan = ({ id, x = 0, y = 0, s = 1, flip }) => (
  <g transform={`translate(${x} ${y}) scale(${s})${flip ? ' rotate(180) translate(0 34)' : ''}`}>
    <path d="M-15 -30 V-2 A15 4.5 0 0 0 15 -2 V-30z" fill={CAN_C[id]} stroke="#1a1410" strokeWidth=".9" /><path d="M-15 -30 V-2 q3 3 7 3.5 V-27z" fill="#fff" opacity=".22" /><path d="M15 -30 V-2 q-3 3 -7 3.5 V-27z" fill="#000" opacity=".3" />
    <path d="M-15 -4 A15 4.5 0 0 0 15 -4 v3 a15 4.5 0 0 1 -30 0z" fill="#c4ccd0" stroke="#1a1410" strokeWidth=".5" />
    <ellipse cy="-30" rx="15" ry="4.5" fill="#dfe6ea" stroke="#1a1410" strokeWidth=".9" /><ellipse cy="-30" rx="11" ry="3" fill="none" stroke="#8a969c" />
    <ellipse cy="-13.5" rx="10.5" ry="9.5" fill="#f4eedc" stroke="#1a1410" strokeWidth=".5" /><Sym id={id} y={-13.5} s={0.62} c={CAN_C[id]} k="#f4eedc" />
  </g>
);
// 무전기 앞면(판 안쪽 좌표). on = 켜짐(불빛), v = 세 다이얼 값
export const RadioFace = ({ w, h, on, v = '000' }) => (
  <g><rect width={w} height={h} fill="#4a4a3e" stroke="#14140e" /><rect width={w} height={h} fill="url(#bk-iron)" />
    <rect x={w * 0.06} y={h * 0.1} width={w * 0.38} height={h * 0.5} fill="#1a1a16" stroke="#0a0a06" />{[0.2, 0.32, 0.44, 0.56, 0.68, 0.8].map((k) => <path key={k} d={`M${w * 0.08} ${h * (0.02 + k * 0.62)} h${w * 0.34}`} stroke="#6a6a58" strokeWidth={h * 0.03} />)}
    <rect x={w * 0.52} y={h * 0.12} width={w * 0.42} height={h * 0.28} fill={on ? '#ffd890' : '#3a3222'} stroke="#0a0a06" /><Txt x={w * 0.73} y={h * 0.34} s={h * 0.22} c={on ? '#5a1a08' : '#8a7a58'} w={900} f="'Courier New',monospace">{v}</Txt>
    {[0, 1, 2].map((i) => <g key={i}><circle cx={w * (0.57 + i * 0.16)} cy={h * 0.56} r={h * 0.08} fill="url(#bk-brass)" stroke="#14140e" strokeWidth=".6" /><path d={`M${w * (0.57 + i * 0.16)} ${h * 0.56} v-${h * 0.07}`} stroke="#14140e" /></g>)}
    <circle cx={w * 0.14} cy={h * 0.8} r={h * 0.05} fill={on ? '#7aff6a' : '#2a3a26'} stroke="#0a0a06" /><path d={`M${w * 0.28} ${h * 0.8} h${w * 0.62}`} stroke="#14140e" strokeWidth={h * 0.05} />
  </g>
);

// 유리 단지(가운데 아래 원점, 폭 44·높이 74). 물속 바닥에 코르크 열쇠 — kid로 대신 그릴 수 있다
export const Jar = ({ open, kid }) => (
  <g>
    <path d="M-21 -3 V-48 q0 -6 8 -9 v-9 h26 v9 q8 3 8 9 V-3 q-21 7 -42 0z" fill="#a8d8e0" fillOpacity=".22" stroke="#e8f8fa" strokeWidth="1.3" /><path d="M-19 -5 V-44 q19 5 38 0 V-5 q-19 5 -38 0z" fill="#3a9ab0" opacity=".42" /><ellipse cy="-44" rx="19" ry="3.4" fill="#8adbe8" opacity=".5" />
    {kid ?? (!open && <Thing id="ckey" y={-13} s={0.7} />)}
    <path d="M-15 -42 v32" stroke="#fff" strokeOpacity=".7" strokeWidth="2.6" strokeLinecap="round" /><path d="M14 -36 v14" stroke="#fff" strokeOpacity=".35" strokeWidth="2" strokeLinecap="round" /><ellipse cy="-66" rx="13" ry="3.4" fill="none" stroke="#e8f8fa" strokeWidth="1.8" />
  </g>
);

export const Room4 = memo(function Room4({ run, reduce, stage = 0 }) {
  const on = fl(run, 'b4.radio'), out = fl(run, 'b4.exit'), shelfOk = fl(run, 'b4.shelf'), jarOpen = run.inv.includes('b4_key') || out;
  const sh = onWall(-27, 134), rd = onWall(48, 126), st = onWall(66, 104), jr = onWall(-66, 118), lamp = P(C, 46, C.H, 20);
  const at = (th, r, y) => { const [x, z] = onWall(th, r); return P(C, x, y, z); };
  return (
    <Scene>
      <g transform="rotate(180 180 240)">
        <Tower cam={C} pal={PAL} seed={31} dado="#4a6a62" fpal={['#6a5038', '#765a40', '#5e4630']} upFloor={['#4a3828', '#544030', '#403022']} beam="#3a2a1c" />
        {/* 천장에 난 해치(회전하면 발밑): 쇠고리·열쇠 구멍·전선 달린 표시등 */}
        <g data-o="hatch">{(() => { const q = [P(C, -44, C.H, 34), P(C, 44, C.H, 34), P(C, 44, C.H, -34), P(C, -44, C.H, -34)], i = [P(C, -37, C.H, 28), P(C, 37, C.H, 28), P(C, 37, C.H, -28), P(C, -37, C.H, -28)], dd = (a) => `M${a.map((p) => `${p[0]} ${p[1]}`).join('L')}z`, m = P(C, 0, C.H, -4), l = P(C, 56, C.H, 0); return (
          <g><path d={dd(q)} fill="#2e363c" stroke="#0e1214" strokeWidth="1.5" /><path d={dd(i)} fill={out ? '#ffe0a0' : '#7a5a36'} stroke="#1a100a" />{!out && <g><path d={dd(i)} fill="url(#bk-wood)" />{[-12, 12].map((x) => { const a = P(C, x, C.H, 28), b = P(C, x, C.H, -28); return <path key={x} d={`M${a[0]} ${a[1]} L${b[0]} ${b[1]}`} stroke="#1a100a" strokeOpacity=".7" />; })}
            <ellipse cx={m[0] + 20} cy={m[1]} rx="10" ry="5.5" fill="none" stroke="#c4ccd0" strokeWidth="3" /><ellipse cx={m[0] - 18} cy={m[1]} rx="8" ry="5" fill="url(#bk-brass)" stroke="#2a1606" /><path d={`M${m[0] - 18} ${m[1] - 1.5} v4`} stroke="#0a0604" strokeWidth="2.6" strokeLinecap="round" /></g>}
            <path d={`M${l[0]} ${l[1]} Q${l[0] + 44} ${l[1] - 6} ${at(48, 146, 190)[0]} ${at(48, 146, 190)[1]} L${at(48, 146, 128)[0]} ${at(48, 146, 128)[1]}`} stroke="#14100c" strokeWidth="2.4" fill="none" /><circle cx={l[0]} cy={l[1]} r="5" fill={on ? '#7aff6a' : '#3a4a36'} stroke="#0e1214" strokeWidth="1.3" />{on && <Glow x={l[0]} y={l[1]} r={22} id="bk-sea" reduce />}</g>); })()}</g>
        {/* 매달린 전등(회전하면 바닥에서 위로 솟음) */}
        <g><path d={`M${lamp[0]} ${lamp[1]} V${P(C, 46, 214, 20)[1]}`} stroke="#1a1410" strokeWidth="2.4" />{(() => { const [x, y, k] = P(C, 46, 214, 20); return <g transform={`translate(${x} ${y}) scale(${k})`}><path d="M-19 14 q4 -16 19 -16 q15 0 19 16z" fill="#2e6a5a" stroke="#0e1a16" /><ellipse cy="14" rx="19" ry="4.6" fill="#ffe8a8" stroke="#0e1a16" /><circle cy="17" r="6" fill="#fff4c8" /></g>; })()}<Glow x={lamp[0]} y={P(C, 46, 196, 20)[1]} r={150} reduce={reduce} /></g>
        {/* 창 */}
        <OnWall cam={C} th={8} y={152} w={56} h={56} d={4} clear>{({ w, h }) => <Porthole cx={w / 2} cy={h / 2} r={19}><StormView id="b4w" r={19} reduce={reduce} /></Porthole>}</OnWall>
        {/* 화덕 + 연통 */}
        <Shadow cam={C} x={st[0]} z={st[1]} rx={46} rz={34} />
        <g data-o="stove">
          <Can cam={C} x={onWall(66, 128)[0]} z={onWall(66, 128)[1]} y={66} r={8} h={C.H - 66} c="#3a4046" lid={false} />
          <Block cam={C} x={st[0]} z={st[1]} yaw={-60} w={70} h={66} d={46} c="#2e3338" ct="#444b52" tex="iron" faces={{ front: ({ w, h }) => <g><rect x="8" y="12" width={w - 16} height={h * 0.5} rx="3" fill="#1a1c1e" stroke="#5a646c" strokeWidth="1.5" /><path d={`M14 ${h * 0.62} q4 -18 9 -5 q4 -20 10 -3 q5 -17 10 2 q5 -10 8 6z`} fill="#ff8a2a" /><path d={`M20 ${h * 0.63} q4 -10 8 -2 q5 -10 9 2z`} fill="#ffe27a" />{[0.3, 0.5, 0.7].map((u) => <path key={u} d={`M${w * u} 13 v${h * 0.48}`} stroke="#5a646c" strokeWidth="2" />)}<path d={`M12 ${h * 0.84} h${w - 24}`} stroke="#8a949c" strokeWidth="3" /></g> }} />
          {(() => { const [x, y, k] = P(C, st[0] - 5, 66, st[1] - 5); return <g transform={`translate(${x} ${y}) scale(${k})`}><path d="M-17 -3 q-2 -20 4 -22 h22 q6 2 4 22 q-15 6 -30 0z" fill="#3a78a0" stroke="#0e1e2a" /><path d="M13 -18 l12 -6 l1 5 l-11 9z" fill="#3a78a0" stroke="#0e1e2a" /><path d="M-10 -25 q8 -14 18 0" stroke="#1a1410" strokeWidth="2.6" fill="none" /><ellipse cx="-2" cy="-25" rx="10" ry="2.6" fill="#5a98c0" stroke="#0e1e2a" /><circle cx="-2" cy="-28.5" r="2.2" fill="#1a1410" /><path d="M-12 -20 q-2 8 0 14" stroke="#cfe8f6" strokeOpacity=".8" strokeWidth="2" fill="none" /></g>; })()}
        </g>
        {/* 식탁(의자 둘) + 천칭 */}
        <Shadow cam={C} x={0} z={38} rx={72} rz={44} />
        {[-30, 26].map((x) => <g key={x}><Block cam={C} x={x} z={88} w={26} h={34} d={26} c="#6a4224" ct="#a8483a" /><Block cam={C} x={x} z={102} y={34} w={26} h={36} d={4} c="#6a4224" ct="#8a5a34" /></g>)}
        <g data-o="table">
          {[[-44, 68], [44, 68], [-44, 18], [44, 18]].map(([x, z]) => <Block key={`${x}${z}`} cam={C} x={x} z={z} w={7} h={52} d={7} c="#5e3a20" />)}
          <Block cam={C} x={0} z={43} y={52} w={106} h={6} d={66} c="#8a5a32" ct="#a06c40" faces={{ top: ({ w, h }) => <g><path d={`M${w * 0.18} 0 h${w * 0.64} v${h} h-${w * 0.64}z`} fill="#e8e0cc" opacity=".95" />{[0.28, 0.42, 0.56, 0.7].map((u) => <path key={u} d={`M${w * u} 0 v${h}`} stroke="#c2332c" strokeOpacity=".6" strokeWidth="3" />)}{[0.2, 0.5, 0.8].map((v) => <path key={v} d={`M${w * 0.18} ${h * v} h${w * 0.64}`} stroke="#c2332c" strokeOpacity=".6" strokeWidth="3" />)}</g>, front: ({ w }) => <path d={`M${w * 0.18} 0 h${w * 0.64} v5 q-${w * 0.08} 7 -${w * 0.16} 0 t-${w * 0.16} 0 t-${w * 0.16} 0 t-${w * 0.16} 0z`} fill="#e8e0cc" /> }} />
          {(() => { const [x, y, k] = P(C, 40, 58, 26); return <g transform={`translate(${x} ${y}) scale(${k})`}><ellipse rx="12" ry="4" fill="#f4eedc" stroke="#5a5242" /><path d="M-7 -9 h14 q-1 8 -7 8 q-6 0 -7 -8z M7 -7 q6 0 0 5" fill="#f4eedc" stroke="#5a5242" /><ellipse cy="-9" rx="7" ry="2.2" fill="#4a2a14" /></g>; })()}
        </g>
        <g data-o="scale">{(() => { const [x, y, k] = P(C, -10, 58, 44); return (
          <g transform={`translate(${x} ${y}) scale(${k * 1.05})`}><path d="M-15 0 h30 l-5 -6 h-20z" fill="url(#bk-brass)" stroke="#2a1606" /><path d="M0 -6 V-50" stroke="#8a5e1e" strokeWidth="4" /><circle cy="-52" r="4" fill="url(#bk-brass)" stroke="#2a1606" /><path d="M-34 -42 L34 -54" stroke="#c8923a" strokeWidth="3.4" strokeLinecap="round" />
            {[[-34, -42, 'anchor'], [34, -54, 'feather']].map(([a, b, id]) => <g key={id} transform={`translate(${a} ${b})`}><path d="M0 0 L-12 24 M0 0 L12 24" stroke="#5a4420" strokeWidth="1" /><path d="M-14 24 h28 q-3 8 -14 8 q-11 0 -14 -8z" fill="url(#bk-brass)" stroke="#2a1606" /><Sym id={id} y={16} s={0.62} c={id === 'anchor' ? '#2e363e' : '#f4f0e4'} k="#6a6a5a" /></g>)}</g>); })()}</g>
        {/* 통조림 선반: 닻 → 깃털 */}
        <g data-o="shelf">
          <Block cam={C} x={sh[0]} z={sh[1]} y={118} yaw={27} w={88} h={6} d={30} c="#6a4526" ct="#8a5e36" faces={{ front: ({ w }) => <g><Sym id="anchor" x={7} y={3} s={0.2} c="#f0dca8" /><Sym id="feather" x={w - 7} y={3} s={0.2} c="#f0dca8" /></g> }} />
          {CAN_IDS.map((id, i) => { const a = (-27 * Math.PI) / 180, u = -31.5 + i * 21, [x, y, k] = P(C, sh[0] + u * Math.cos(a) , 124, sh[1] - u * Math.sin(a) - 4); return <TinCan key={id} id={shelfOk ? HEAVY[i] : id} x={x} y={y} s={k * 0.66} />; })}
          <OnWall cam={C} th={-27} y={146} w={64} h={40} d={4} c={shelfOk ? '#1a120c' : '#7a5634'} tex="woodv">{({ w, h }) => (shelfOk ? <g><rect width={w} height={h} fill="#0e0906" />{!run.docs.includes('b4_note') && <g transform={`translate(${w * 0.32} ${h * 0.6}) scale(.7)`}><Thing id="note" /></g>}{!run.inv.includes('b4_lead') && !jarOpen && <g transform={`translate(${w * 0.68} ${h * 0.55}) scale(.8)`}><Thing id="lead" /></g>}</g> : <g><path d={`M${w / 2} 0 V${h}`} stroke="#1a100a" strokeWidth="1.5" /><rect x="4" y="4" width={w / 2 - 8} height={h - 8} fill="none" stroke="#1a100a" strokeOpacity=".7" /><rect x={w / 2 + 4} y="4" width={w / 2 - 8} height={h - 8} fill="none" stroke="#1a100a" strokeOpacity=".7" /><circle cx={w / 2 - 4} cy={h / 2} r="2" fill="url(#bk-brass)" /><circle cx={w / 2 + 4} cy={h / 2} r="2" fill="url(#bk-brass)" /></g>)}</OnWall>
        </g>
        {/* 냉장고(메모) + 그 위 유리 단지 */}
        <Shadow cam={C} x={jr[0]} z={jr[1]} rx={36} rz={30} />
        <g data-o="memo">
          <Block cam={C} x={jr[0]} z={jr[1]} yaw={58} w={58} h={104} d={44} c="#c8d0cc" ct="#dfe6e2" tex="none" faces={{ front: ({ w, h }) => <g><rect x="3" y="3" width={w - 6} height={h * 0.32} rx="5" fill="#dfe6e2" stroke="#4a5650" /><rect x="3" y={h * 0.36} width={w - 6} height={h * 0.6} rx="5" fill="#dfe6e2" stroke="#4a5650" /><path d={`M${w - 11} 12 v${h * 0.16} M${w - 11} ${h * 0.42} v${h * 0.2}`} stroke="#6a767a" strokeWidth="3.6" strokeLinecap="round" /><g transform={`rotate(-4 ${w * 0.38} ${h * 0.6})`}><rect x={w * 0.13} y={h * 0.46} width={w * 0.52} height={h * 0.28} fill="#ffe98a" stroke="#8a7a3a" strokeWidth=".7" /><circle cx={w * 0.39} cy={h * 0.47} r="3" fill="#c2332c" /><Txt x={w * 0.39} y={h * 0.65} s={15} c="#22304a" f={chalkFont}>{turned(MEMO)}</Txt><path d={`M${w * 0.2} ${h * 0.69} h${w * 0.38}`} stroke="#22304a" strokeWidth="1.5" /></g></g> }} />
        </g>
        {/* 무전기 선반 */}
        <g data-o="radio">
          <Block cam={C} x={rd[0]} z={rd[1]} y={96} yaw={-48} w={76} h={6} d={36} c="#6a4526" ct="#8a5e36" />
          <Block cam={C} x={onWall(48, 124)[0]} z={onWall(48, 124)[1]} y={102} yaw={-48} w={62} h={38} d={26} c="#4a4a3e" ct="#5e5e4e" tex="iron" faces={{ front: (p) => <g transform={`rotate(180 ${p.w / 2} ${p.h / 2})`}><RadioFace {...p} on={on} v={on ? turned(MEMO) : String(run.flags['b4.dial'] ?? '000')} /></g> }} />
          {(() => { const a = P(C, rd[0] + 10, 140, rd[1] + 6), b = P(C, rd[0] + 22, 206, rd[1] + 6); return <path d={`M${a[0]} ${a[1]} L${b[0]} ${b[1]}`} stroke="#aab4ba" strokeWidth="2" />; })()}
        </g>
        {/* 모래시계: 모래가 위로 */}
        <g data-o="glass">{(() => { const [hx, hz] = onWall(24, 134), [x, y, k] = P(C, hx, 102, hz); return <g><Block cam={C} x={hx} z={hz} y={96} yaw={-24} w={30} h={5} d={26} c="#6a4526" ct="#8a5e36" /><g transform={`translate(${x} ${y}) scale(${k})`}><path d="M-11 0 h22 v-4 h-22z M-11 -40 h22 v-4 h-22z" fill="#7a4a26" stroke="#1e0e06" /><path d="M-8 -4 q0 -11 7 -17 q-7 -7 -7 -19 h16 q0 12 -7 19 q7 6 7 17z" fill="#cfeef2" fillOpacity=".4" stroke="#e8f8fa" /><path d="M-7 -5 q1 -7 7 -9 q6 2 7 9z M-6 -33 q2 7 6 10 q4 -3 6 -10z" fill="#e8c878" /><path d="M0 -22 v9" stroke="#e8c878" strokeWidth="1.2" /><path d="M-10 -4 v-36 M10 -4 v-36" stroke="#7a4a26" strokeWidth="1.8" /></g></g>; })()}</g>
      </g>
      {/* 물 담긴 깊은 유리 단지: 현하가 선 쪽(천장)에 똑바로 서 있다 */}
      <ellipse cx="300" cy="431" rx="30" ry="9" fill="url(#bk-sh)" />
      <g data-o="jar"><g transform="translate(300 430)"><Jar open={jarOpen} /></g></g>
      {stage >= 2 && <g transform="rotate(180 300 210)"><svg x="282" y="176" width="40" height="80" viewBox="0 0 100 200" opacity={stage > 2 ? 0.95 : 0.55}><Diver red={stage > 2} id="b4s" reduce={reduce} /></svg></g>}
      <Traces list={TRACES.b4} n={run.flags.loop_b4} at={[[180, 372, 13, -4], [76, 398, 13, 6], [236, 462, 13, -5]]} />
    </Scene>
  );
});
