// 끝나지 않는 등대 쪽지·물건 크게 보기(2026-12-22) — 그림엽서·현관 사진·별지도는 그림, 나머지는 종이(widgets.Paper).
import { useState } from 'react';
import { Box } from '@mui/material';
import { Paper } from '../widgets';
import { font } from '../style';
import { buzz } from '../fx';
import { Z, Hot, Col, Txt } from './zbits';
import { chalkFont } from './kit';
import { Hall } from './scene1';
import { ItemIcon } from './art';
import { ITEMS, BEAM, STARS } from './data';

// 그림엽서: 위 = 등대와 불빛(짧은 줄·긴 줄), 아래 = 지수의 글씨와 소인
function CardView() {
  const W = { S: 16, L: 40 };
  return (
    <Col><Z vb="0 0 300 400" h="66vh">
      <rect x="14" y="12" width="280" height="382" fill="#000" opacity=".5" /><rect x="8" y="6" width="280" height="382" fill="#f8f1de" stroke="#8a7a5a" strokeWidth="1.5" />
      <svg x="18" y="16" width="260" height="190" viewBox="0 0 260 190"><rect width="260" height="190" fill="#1e3c62" /><rect y="70" width="260" height="60" fill="#e08a6a" opacity=".35" /><circle cx="210" cy="112" r="26" fill="#ffb47a" opacity=".8" /><path d="M0 120 q16 -10 32 0 t32 0 t32 0 t32 0 t32 0 t32 0 t32 0 t40 0 V190 H0z" fill="#1c5670" /><path d="M0 146 q16 -10 32 0 t32 0 t32 0 t32 0 t32 0 t32 0 t32 0 t40 0 V190 H0z" fill="#123e54" /><path d="M0 142 q30 -22 74 -8 l24 56 H0z" fill="#4a4a3e" /><path d="M26 140 L33 52 h22 l7 88z" fill="#f4eedc" stroke="#2a2018" strokeWidth="1.5" /><path d="M29.5 96 h29 l1.6 20 h-32.2z" fill="#c2332c" /><path d="M29 52 h30 v-5 h-30z" fill="#2a2018" /><rect x="34" y="28" width="20" height="19" fill="#ffe08a" stroke="#2a2018" strokeWidth="1.5" /><path d="M30 28 l14 -14 l14 14z" fill="#c2332c" stroke="#2a2018" strokeWidth="1.5" />
        {[...BEAM].map((b, i) => { const x = 66 + [...BEAM].slice(0, i).reduce((a, c) => a + W[c] + 11, 0); return <path key={i} d={`M${x} 37 h${W[b]}`} stroke="#ffe08a" strokeWidth="8" strokeLinecap="round" />; })}
        <path d="M168 128 h34 l-7 11 h-21z" fill="#c2332c" stroke="#2a0806" /><path d="M184 127 V98 l16 28z M181 126 v-22 l-11 21z" fill="#fff" stroke="#2a2018" /></svg>
      {[['현하에게', 34, 234], ['내일 데리러 갈게.', 34, 262], ['깜깜하면 우리 신호로', 34, 290], ['불 켜 줘. 보고 갈게.', 34, 318], ['지수', 34, 356]].map(([t, x, y]) => <Txt key={t} x={x} y={y} s={19} c="#22304a" a="start" f={chalkFont}>{t}</Txt>)}
      <g transform="translate(236 344) rotate(-9)"><circle r="34" fill="none" stroke="#a82e3a" strokeWidth="2.5" opacity=".85" /><circle r="26" fill="none" stroke="#a82e3a" strokeWidth="1.2" opacity=".85" /><Txt y={-5} s={12} c="#a82e3a" w={900}>우체배</Txt><Txt y={12} s={12} c="#a82e3a" w={900}>저녁 7시</Txt></g>
    </Z></Col>
  );
}

// 현관 사진: 첫째 밤 현관 그대로. 누르면 그 자리가 커진다
function PhotoView() {
  const [at, setAt] = useState(null);
  const tap = (e) => { buzz('tap'); if (at) { setAt(null); return; } const r = e.currentTarget.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * 360, y = ((e.clientY - r.top) / r.height) * 480; setAt([Math.min(200, Math.max(0, x - 80)), Math.min(266, Math.max(0, y - 107))]); };
  return (
    <Col><Z vb="0 0 300 410" h="66vh"><rect x="16" y="10" width="280" height="396" fill="#000" opacity=".5" /><rect x="8" y="4" width="280" height="396" fill="#f4f0e4" stroke="#8a8270" />
      <Hot onClick={tap} label="사진"><svg x="20" y="16" width="256" height="341" viewBox={at ? `${at[0]} ${at[1]} 160 213.3` : '0 0 360 480'} preserveAspectRatio="xMidYMid slice"><Hall plain reduce night={1} /></svg></Hot><Txt x={148} y={385} s={20} c="#3a3228" f={chalkFont}>첫째 밤, 현관</Txt></Z></Col>
  );
}

function StarsView() {
  return (
    <Col><Z vb="0 0 300 400" h="66vh"><rect x="6" y="6" width="288" height="388" fill="#12264a" stroke="#c8a04a" strokeWidth="3" /><rect x="13" y="13" width="274" height="374" fill="none" stroke="#c8a04a" />
      {[['boat', 24, 24, 118], ['whale', 158, 24, 118], ['hook', 68, 188, 164]].map(([k, x, y, w]) => { const g = (w - 28) / 4, q = ([c, r]) => [x + 14 + c * g, y + 12 + r * g]; return (
        <g key={k}><rect x={x} y={y} width={w} height={w + 22} fill="#0c1a36" stroke="#3a5a8e" />{Array.from({ length: 25 }, (_, i) => { const [a, b] = q([i % 5, Math.floor(i / 5)]); return <circle key={i} cx={a} cy={b} r="1.3" fill="#5a7ab0" />; })}<path d={`M${STARS[k].p.map((p) => q(p).join(' ')).join('L')}`} stroke="#8ab4ff" strokeWidth="1.6" fill="none" />{STARS[k].p.map((p, i) => { const [a, b] = q(p); return <path key={i} d={`M${a} ${b - 6} l1.6 4.4 l4.4 1.6 l-4.4 1.6 l-1.6 4.4 l-1.6 -4.4 l-4.4 -1.6 l4.4 -1.6z`} fill="#fff4c8" />; })}<Txt x={x + w / 2} y={y + w + 15} s={13} c="#f0dca8" w={800}>{STARS[k].name}</Txt></g>); })}
      </Z><Box sx={{ fontFamily: chalkFont, fontSize: '1.35rem', color: '#f0dca8', textAlign: 'center' }}>낚싯바늘은 늘 북쪽 하늘에 걸린다</Box></Col>
  );
}
const VIEW = { card: CardView, photo: PhotoView, stars: StarsView };

export function ItemView({ id }) {
  const it = ITEMS[id], V = VIEW[it.view];
  if (V) return <V />;
  if (it.doc) return <Paper pages={it.pages} kind={it.paper} title={it.title} />;
  return <Col><Box sx={{ width: 180, height: 180 }}><ItemIcon id={id} /></Box><Box sx={{ fontFamily: font, fontWeight: 800, fontSize: '1.1rem', color: '#f4ead6' }}>{it.name}</Box></Col>;
}
