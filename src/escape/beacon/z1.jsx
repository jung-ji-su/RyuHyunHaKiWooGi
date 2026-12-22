// 끝나지 않는 등대 1방·5방 현관 확대 화면(2026-12-22) — 같은 물건을 첫째 밤엔 보기만, 둘째 밤(run.room 4)엔 누르면 모습이 바뀐다(flags b5.<물건>).
import { useState } from 'react';
import { useRattle, useSeen, useBusy, won } from '../train/zhooks';
import { buzz, sfx } from '../fx';
import { Z, Hot, Col, Shake, Btn, Row, Arrow, Item, Back, Vig, Box3, Ground, Recess, Cyl, Txt } from './zbits';
import { StormView, Porthole, Lantern } from './kit';
import { Flag, Sym, Mark } from './art';
import { Baro, Bottle, Boots, Portrait, FlagChart } from './scene1';
import { FLAGS, FLAG_IDS, HOIST0, MARKS, MARK0, DIFF, diffOf, sameAsFirst, wallMarks } from './data';

const isN2 = (api) => api.run.room === 4;
// 둘째 밤에 물건 모습 바꾸기: 다섯이 다 첫째 밤과 같아지는 순간 쿵
const useTurn = (api, k) => {
  const [n, setN] = useState(0), v = diffOf(api.run, k, isN2(api) ? 2 : 1);
  return [v, n, () => {
    buzz('tap'); setN((x) => x + 1);
    if (!isN2(api) || api.flag('b5.exit')) return;
    const nv = (v + 1) % DIFF[k].n; api.set(`b5.${k}`, nv);
    if (sameAsFirst({ ...api.run, flags: { ...api.run.flags, [`b5.${k}`]: nv } })) { sfx('bell'); api.quake(); }
  }];
};

function Desk({ api }) {
  const n2 = isN2(api), [open, setOpen] = useState([false, false]);
  const tog = (i) => { buzz('tap', 'knock1'); setOpen((o) => o.map((x, j) => (j === i ? !x : x))); };
  return (
    <Col>
      <Z>
        <Back k="hall" fy={250} />
        <Ground cx={150} cy={362} rx={150} ry={22} />
        <path d="M34 112 L266 112 L296 226 L4 226z" fill="#94643a" stroke="#2a1608" /><path d="M34 112 L266 112 L296 226 L4 226z" fill="url(#zk-wood)" /><path d="M34 112 L266 112 L296 226 L4 226z" fill="url(#zk-top)" />
        <Box3 x={4} y={226} w={292} h={136} d={0.1} c="#7a4e2a" noTop noSide />
        {[0, 1].map((i) => { const x = 20 + i * 136; return (
          <Hot key={i} onClick={() => tog(i)} label={`서랍 ${i + 1}`}>
            <Recess x={x} y={242} w={124} h={58} />
            {open[i] && <path d={`M${x + 4} 246 h116 v50 h-116z`} fill="#2a180c" />}
            {!open[i] && <Box3 x={x + 2} y={244} w={120} h={54} d={0.1} c="#8a5a32" noTop noSide />}
            {!open[i] && <g><circle cx={x + 63} cy={274} r="10" fill="#000" opacity=".4" /><circle cx={x + 62} cy={271} r="9" fill="url(#bk-brass)" stroke="#2a1606" /></g>}
            {open[i] && <Box3 x={x - 2} y={296} w={128} h={44} d={0.1} c="#8a5a32" noTop noSide />}
            {open[i] && <circle cx={x + 62} cy={319} r="9" fill="url(#bk-brass)" stroke="#2a1606" />}
          </Hot>); })}
        {open[0] && <g pointerEvents="none"><rect x="44" y="262" width="44" height="28" rx="3" fill="#b8402e" stroke="#2a0c08" /><Txt x={66} y={280} s={11} c="#f4e4c0" w={900}>성냥</Txt><path d="M98 288 l22 -14 M104 290 l24 -8" stroke="#d8b880" strokeWidth="3" /><circle cx="120" cy="274" r="3" fill="#3a2018" /></g>}
        {open[1] && !n2 && !api.flag('b1.mark') && <Item id="b1_chalk" x={218} y={276} s={56} api={api} shadow={false} />}
        {open[1] && (n2 || api.has('b1_chalk') || api.flag('b1.mark')) && <path d="M190 288 q14 -6 30 0 M226 284 l14 4" stroke="#e8e2d0" strokeWidth="2" opacity=".6" pointerEvents="none" />}
        {/* 잉크병·펜 */}
        <Cyl cx={244} y={136} rx={14} ry={4} h={22} c="#22384e" /><path d="M244 134 L262 84" stroke="#e8e0cc" strokeWidth="4" strokeLinecap="round" /><path d="M262 84 q12 -20 4 -34 q-14 14 -9 32z" fill="#f4eedc" stroke="#6a624e" />
        {n2 ? <Item id="b5_log" x={140} y={168} s={92} api={api} read r={-4} /> : <Item id="b1_log" x={140} y={168} s={92} api={api} read r={-4} />}
        {!n2 && <Item id="b1_photo" x={58} y={176} s={62} api={api} read onTake={() => api.set('b1.photo')} />}
        <Vig />
      </Z>
    </Col>
  );
}

function Coat({ api }) {
  const [open, setOpen] = useState(false), n2 = isN2(api);
  useSeen(api, 'b1.fog', open && !n2);
  return (
    <Col>
      <Z>
        <Back k="hall" fy={352} />
        <Box3 x={40} y={18} w={220} h={18} d={10} c="#5a3a20" /><path d="M150 30 q22 0 20 24 q-2 12 -14 10" stroke="#aab4bc" strokeWidth="8" fill="none" strokeLinecap="round" />
        <g transform="translate(6 8)" fill="#000" opacity=".35"><path d="M108 56 q42 -30 84 0 l54 40 l22 190 l-40 14 l-14 -96 l6 160 q-70 24 -140 0 l6 -160 l-14 96 l-40 -14 l22 -190z" /></g>
        <path d="M108 56 q42 -30 84 0 l54 40 l22 190 l-40 14 l-14 -96 l6 160 q-70 24 -140 0 l6 -160 l-14 96 l-40 -14 l22 -190z" fill="#e6b52e" stroke="#4a3404" strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M108 56 q42 -30 84 0 l54 40 l22 190 l-40 14 l-14 -96 l6 160 q-70 24 -140 0 l6 -160 l-14 96 l-40 -14 l22 -190z" fill="url(#zk-lh)" />
        <path d="M86 110 q-10 90 -6 236 M214 110 q12 90 8 236 M64 120 l-14 160 M236 120 l16 160" stroke="#a87e14" strokeWidth="3" fill="none" opacity=".7" /><path d="M96 80 q-8 40 -10 90 M70 110 l-10 90" stroke="#fff2a8" strokeWidth="5" fill="none" opacity=".5" strokeLinecap="round" />
        <path d="M112 54 q38 44 76 0 l-6 38 q-32 26 -64 0z" fill="#b8861a" stroke="#4a3404" strokeWidth="1.6" />
        <Hot onClick={() => { buzz('tap', 'cloth'); setOpen(!open); }} label="앞섶">
          <rect x="96" y="92" width="108" height="118" fill="#000" fillOpacity="0" />
          {open ? (
            <g><path d="M150 96 V214 H96 q-4 -60 4 -112z" fill="#3a5a6a" stroke="#1a2a32" strokeWidth="1.6" /><path d="M150 96 V214 H204 q4 -60 -4 -112z" fill="#3a5a6a" stroke="#1a2a32" strokeWidth="1.6" /><rect x="96" y="96" width="108" height="118" fill="url(#zk-cloth)" />
              <path d="M96 100 q-26 50 -14 116 q10 6 18 -2 q-8 -60 0 -112z M204 100 q26 50 14 116 q-10 6 -18 -2 q8 -60 0 -112z" fill="#c8981e" stroke="#4a3404" strokeWidth="1.6" />
              <path d="M112 120 l10 3 l12 -4 l14 4 l12 -3 l14 4 l14 -3 l2 14 l-4 12 l3 14 l-3 16 l-14 -3 l-14 4 l-12 -4 l-12 3 l-14 -3 l-8 2 l-3 -16 l4 -14 l-4 -12z" fill="#ece0c4" stroke="#8a7a58" strokeWidth="1.2" /><Flag id="fog" x={124} y={126} w={52} cloth={false} /><Txt x={150} y={176} s={11} c="#2a2018" w={800}>{FLAGS.fog}</Txt>
              {[[116, 124], [186, 124], [118, 174], [184, 176]].map(([x, y]) => <path key={x + y} d={`M${x - 3} ${y} h6 M${x} ${y - 3} v6`} stroke="#c2332c" strokeWidth="1.4" />)}</g>
          ) : <g><path d="M150 90 V340" stroke="#7a5a0a" strokeWidth="3" />{[112, 148, 184].map((y) => <g key={y}><circle cx="161" cy={y + 1} r="7" fill="#000" opacity=".3" /><circle cx="160" cy={y} r="6" fill="#7a5a0a" stroke="#3a2a04" /><path d={`M157.5 ${y} h5`} stroke="#3a2a04" /></g>)}</g>}
        </Hot>
        {[92, 164].map((x) => <g key={x} pointerEvents="none"><path d={`M${x} 238 h46 v44 q-23 10 -46 0z`} fill="#d0a020" stroke="#7a5a0a" strokeWidth="1.8" /><path d={`M${x} 238 h46 v10 h-46z`} fill="#e8b838" stroke="#7a5a0a" strokeWidth="1.4" /></g>)}
        {!n2 && !api.has('b1_card') && <Hot onClick={() => { buzz('tap', 'cloth'); api.give('b1_card'); api.set('b1.card'); api.read('b1_card'); }} label="주머니"><rect x="156" y="202" width="62" height="84" fill="#000" fillOpacity="0" /><clipPath id="z1pk"><rect x="150" y="190" width="70" height="49" /></clipPath><g clipPath="url(#z1pk)"><g transform="translate(187 232) scale(1.15)"><rect x="-20" y="-28" width="40" height="40" fill="#f2e8d0" stroke="#8a7a5a" transform="rotate(-8)" /><rect x="-17" y="-25" width="34" height="30" fill="#24486a" transform="rotate(-8)" /></g></g></Hot>}
        <Vig />
      </Z>
    </Col>
  );
}

function BaroZ({ api }) {
  const [v, n, tap] = useTurn(api, 'baro');
  return <Col><Shake n={n}><Z vb="0 0 300 330"><Back k="hall" fy={420} /><Hot onClick={tap} label="기압계"><circle cx="156" cy="180" r="116" fill="#000" opacity=".35" /><g transform="translate(150 172)"><Baro r={100} v={v} /></g></Hot><Vig /></Z></Shake></Col>;
}
function FrameZ({ api }) {
  const [v, n, tap] = useTurn(api, 'frame');
  return <Col><Shake n={n}><Z vb="0 0 300 340"><Back k="hall" fy={430} /><circle cx="150" cy="30" r="6" fill="url(#bk-brass)" stroke="#2a1606" /><Hot onClick={tap} label="액자"><g transform={`rotate(${[-11, 0, 11][v]} 150 30)`}><path d="M150 30 L92 74 M150 30 L208 74" stroke="#c8b48a" strokeWidth="3" /><rect x="68" y="80" width="176" height="218" fill="#000" opacity=".35" /><g transform="translate(62 70)"><Portrait w={176} h={220} /></g></g></Hot><Vig /></Z></Shake></Col>;
}
function BottleZ({ api }) {
  const [v, n, tap] = useTurn(api, 'bottle');
  return <Col><Shake n={n}><Z vb="0 0 300 280"><Back k="hall" fy={360} /><Box3 x={10} y={208} w={266} h={26} d={26} c="#6a4526" /><Hot onClick={tap} label="병 속의 배"><rect x="20" y="60" width="260" height="146" fill="#000" fillOpacity="0" /><Bottle x={140} y={204} s={6.2} face={v} /></Hot><Vig /></Z></Shake></Col>;
}
function BootsZ({ api }) {
  const [v, n, tap] = useTurn(api, 'boots');
  return <Col><Shake n={n}><Z vb="0 0 300 300"><Back k="hall" fy={176} /><Ground cx={150} cy={248} rx={120} ry={22} /><Hot onClick={tap} label="장화"><rect x="30" y="50" width="240" height="210" fill="#000" fillOpacity="0" /><Boots x={v === 1 ? 150 : v === 2 ? 130 : 180} y={248} s={6} dir={v} /></Hot><path d="M52 270 q30 -8 56 2 q-26 10 -56 -2z M196 276 q26 -8 50 2 q-26 8 -50 -2z" fill="#5a9ab8" opacity=".4" /><Vig /></Z></Shake></Col>;
}
function LanternZ({ api }) {
  const [v, n, tap] = useTurn(api, 'lantern'), x = [72, 150, 228][v];
  useSeen(api, 'b1.seenLamp', !isN2(api));
  return (
    <Col><Shake n={n}><Z>
      <Back k="hall" fy={250} />
      <path d="M20 262 L280 262 L320 344 L-20 344z" fill="#94643a" stroke="#2a1608" /><path d="M20 262 L280 262 L320 344 L-20 344z" fill="url(#zk-wood)" /><Box3 x={-20} y={344} w={340} h={60} d={0.1} c="#7a4e2a" noTop noSide />
      {[72, 150, 228].map((c) => <ellipse key={c} cx={c} cy="312" rx="50" ry="13" fill="none" stroke="#4a2c12" strokeWidth="3" opacity=".6" />)}
      <circle cx={x} cy="190" r="170" fill="url(#bk-warm)" pointerEvents="none" />
      <Hot onClick={tap} label="등불"><Ground cx={x + 6} cy={314} rx={66} ry={15} /><Lantern x={x} y={314} s={5.2} lit reduce={api.reduce} />
        <path d={`M${x - 42} 206 l8 2 l10 -3 l14 4 l16 -3 l14 3 l16 -3 l6 2 l2 12 l-4 12 l3 12 l-3 14 l-12 -3 l-14 3 l-16 -3 l-14 3 l-12 -3 l-12 2 l-3 -14 l4 -12z`} fill="#ece0c4" stroke="#8a7a58" /><Flag id="light" x={x - 24} y={208} w={46} cloth={false} /><Txt x={x} y={255} s={12} c="#2a2018" w={800}>{FLAGS.light}</Txt></Hot>
      <Vig />
    </Z></Shake></Col>
  );
}
function Poster({ api }) {
  useSeen(api, 'b1.seenChart');
  return <Col><Z vb="0 0 300 350" h="66vh"><Back k="hall" fy={430} /><rect x="38" y="30" width="236" height="320" fill="#000" opacity=".4" /><g transform="translate(32 20)"><FlagChart w={236} /></g></Z></Col>;
}

function Wall({ api }) {
  const n2 = isN2(api), mark = api.val('b1.mark'), [pick, setPick] = useState(false);
  useSeen(api, 'b5.seenWall', n2);
  const draw = (id) => { buzz('tap', 'chalk'); api.set('b1.mark', id); api.take('b1_chalk'); setPick(false); };
  const marks = n2 ? wallMarks(api.run) : mark ? [mark] : [];
  return (
    <Col>
      <Z>
        <Back k="hall" fy={430} /><rect x="22" y="16" width="256" height="348" fill="#33383d" stroke="#1a1e22" strokeWidth="2" /><rect x="22" y="16" width="256" height="348" fill="url(#zk-grime)" /><rect x="22" y="16" width="256" height="348" fill="url(#zb-spot)" />
        <g stroke="#f0ead8" strokeWidth="5" strokeLinecap="round" fill="none" opacity=".9">{[0, 1, 2].map((r) => [0, 1].map((c) => <g key={`${r}${c}`} transform={`translate(${52 + c * 110} ${40 + r * 58})`}>{[0, 1, 2, 3].map((i) => <path key={i} d={`M${i * 20} ${(i * 7) % 5} l3 38`} />)}<path d="M-8 34 l80 -28" /></g>))}</g>
        <Hot onClick={() => { if (!n2 && !mark && (api.sel === 'b1_chalk')) { buzz('tap', 'chalk'); setPick(true); } else buzz('tap'); }} label="빈 자리"><rect x="34" y="216" width="232" height="138" fill="#000" fillOpacity="0" />
          {marks.map((id, i) => (marks.length === 1 ? <Mark key={id} id={id} x={150} y={284} s={3.8} /> : <Mark key={id} id={id} x={68 + (i % 3) * 82} y={250 + Math.floor(i / 3) * 66} s={2} o={0.92} />))}</Hot>
        <Vig />
      </Z>
      {pick && <Row>{MARKS.map((id) => <Btn key={id} label={id} w={48} onClick={() => draw(id)} sx={{ px: '4px', bgcolor: '#33383d' }}><svg width="34" height="34" viewBox="-18 -18 36 36"><Mark id={id} /></svg></Btn>)}</Row>}
    </Col>
  );
}

const Plate = ({ children, open }) => (
  <g><Back k="hall" fy={350} /><Box3 x={8} y={14} w={128} h={344} d={0.1} c="#2c353c" tex="rust" noTop noSide />
    {[24, 136, 248].map((y) => <g key={y}><rect x="20" y={y} width="104" height="98" fill="#3a464e" stroke="#12181c" strokeWidth="2" /><path d={`M20 ${y + 2} h104`} stroke="#8a98a2" strokeWidth="2" opacity=".6" /></g>)}{[20, 130, 242, 352].map((y) => [16, 72, 128].map((x) => <circle key={`${x}${y}`} cx={x} cy={y} r="4" fill="#76848e" stroke="#12181c" />))}
    <g transform="translate(72 186)"><circle r="30" fill="none" stroke="#8a5e1e" strokeWidth="9" /><path d="M-40 0 h80 M0 -40 v80 M-28 -28 l56 56 M28 -28 l-56 56" stroke="#8a5e1e" strokeWidth="7" strokeLinecap="round" /><circle r="11" fill="url(#bk-brass)" stroke="#2a1606" /></g>
    {open && <path d="M8 14 h36 v344 h-36z" fill="#ffe0a0" opacity=".7" />}{children}</g>
);
function Door1({ api }) {
  const done = api.flag('b1.exit'), [v, setV] = useState(HOIST0), [n, bad] = useRattle(), busy = useBusy();
  const go = (i, d) => { if (done) return; buzz('tap', 'cloth'); setV((a) => a.map((x, j) => (j === i ? (x + d + 8) % 8 : x))); };
  const pull = () => busy(600, () => { if (api.check('b1.gate', v.map((i) => FLAG_IDS[i]))) { won(api); api.set('b1.exit'); } else bad(); });
  return (
    <Col><Shake n={n}><Z><Plate open={done}>
      <Box3 x={146} y={10} w={12} h={352} d={6} c="#8a6234" /><path d="M170 44 V336" stroke="#e8dcc0" strokeWidth="4" /><Sym id="sun" x={222} y={26} s={1.2} c="#f08a3a" /><Sym id="moon" x={222} y={356} s={1.05} c="#cfe0f4" />
      {v.map((f, i) => <g key={i}><circle cx="170" cy={62 + i * 74} r="5" fill="url(#bk-brass)" stroke="#2a1606" /><Flag id={FLAG_IDS[f]} x={174} y={52 + i * 74} w={78} />
        <Hot onClick={() => go(i, 1)} label={`깃발 ${i + 1}`}><rect x="174" y={50 + i * 74} width="80" height="60" fill="#000" fillOpacity="0" /></Hot><Arrow x={272} y={79 + i * 74} onClick={() => go(i, 1)} label={`깃발 ${i + 1} 다음`} r={15} /></g>)}
    </Plate><Vig /></Z></Shake><Btn dis={done} onClick={pull} w={180}>문 열기</Btn></Col>
  );
}
function Door5({ api }) {
  const done = api.flag('b5.exit'), own = api.val('b1.mark') ?? MARK0, [v, setV] = useState(() => (MARKS.indexOf(own) + 2) % 6), [n, bad] = useRattle(), busy = useBusy();
  const go = (d) => { if (done) return; buzz('tap', 'chalk'); setV((x) => (x + d + 6) % 6); };
  const pull = () => busy(600, () => { if (MARKS[v] === own && sameAsFirst(api.run)) { won(api); api.set('b5.exit'); } else bad(); });
  return (
    <Col><Shake n={n}><Z><Plate open={done}>
      <path d="M216 40 L166 110 M216 40 L266 110" stroke="#c8b48a" strokeWidth="4" /><circle cx="216" cy="38" r="7" fill="url(#bk-brass)" stroke="#2a1606" />
      <rect x="146" y="104" width="148" height="190" fill="#000" opacity=".4" /><rect x="142" y="96" width="148" height="190" fill="#7a5a30" stroke="#2a1606" strokeWidth="2" /><rect x="154" y="108" width="124" height="166" fill="#24282c" stroke="#0e1012" strokeWidth="2" /><rect x="154" y="108" width="124" height="166" fill="url(#zk-grime)" />
      <Mark id={MARKS[v]} x={216} y={180} s={3.2} /><path d="M172 252 h88" stroke="#f4eedc" strokeWidth="2" opacity=".4" />
      <Arrow x={176} y={324} dir={-1} onClick={() => go(-1)} label="이전 표시" /><Arrow x={256} y={324} onClick={() => go(1)} label="다음 표시" />
    </Plate><Vig /></Z></Shake><Btn dis={done} onClick={pull} w={180}>문 열기</Btn></Col>
  );
}
const Door = ({ api }) => (isN2(api) ? <Door5 api={api} /> : <Door1 api={api} />);

function SeaDoor({ api }) {
  const [n, setN] = useState(0);
  return (
    <Col><Shake n={n}><Z>
      <Box3 x={0} y={0} w={300} h={380} d={0.1} c="#5e4028" tex="woodv" noTop noSide />{[60, 120, 180, 240].map((x) => <path key={x} d={`M${x} 0 V380`} stroke="#000" strokeOpacity=".55" strokeWidth="3" />)}
      {[22, 330].map((y) => <g key={y}><Box3 x={-4} y={y} w={308} h={26} d={0.1} c="#3a4148" tex="rust" noTop noSide />{[20, 150, 280].map((x) => <circle key={x} cx={x} cy={y + 13} r="6" fill="#98a4ae" stroke="#14181c" />)}</g>)}
      <Hot onClick={() => { buzz('tap', 'wave'); setN(n + 1); }} label="둥근 창"><Porthole cx={150} cy={160} r={84}><StormView id="z1sea" r={84} reduce={api.reduce} dur={6} />{n > 0 && <g key={n} pointerEvents="none"><clipPath id="z1sp"><circle r="84" /></clipPath><g clipPath="url(#z1sp)"><path d="M-90 90 q20 -120 44 -60 q20 -110 48 -40 q24 -90 44 -10 q30 -40 44 20 v100 h-180z" fill="#e8f6fa"><animate attributeName="opacity" values="0;.9;0" dur=".9s" fill="freeze" /></path></g></g>}</Porthole></Hot>
      <Hot onClick={() => { buzz('bad'); setN(n + 1); }} label="빗장"><Box3 x={-6} y={276} w={312} h={34} d={8} c="#7a5a36" /><rect x="60" y="268" width="18" height="50" fill="#3a4148" stroke="#14181c" /><rect x="222" y="268" width="18" height="50" fill="#3a4148" stroke="#14181c" /></Hot>
      <path d="M0 372 q40 -14 80 0 t80 0 t80 0 t80 0 v20 h-320z" fill="#2a6a8a" opacity=".6" /><Vig />
    </Z></Shake></Col>
  );
}
export { SeaDoor, Coat, BaroZ, Wall, Door, Poster, FrameZ, BottleZ, Desk, LanternZ, BootsZ };
