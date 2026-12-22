// 종점 없는 열차 쪽지·물건 크게 보기(2026-12-21) — 가방에서 누르거나 장치 위에 겹쳐 볼 때.
// 승차권은 누르면 뒤집힌다(앞: 승차역, 뒤: 아이가 그린 집 가는 길). 정답 글씨는 없다.
import { useState } from 'react';
import { Box } from '@mui/material';
import { Paper } from '../widgets';
import { font, kidFont } from '../style';
import { ITEMS, COURSE, DISH } from './data';
import { ItemIcon } from './art';
import { Z, Col, T, Hot, Dish } from './zbits';
import { buzz } from '../fx';

// 승차권(두꺼운 마분지 표) — 앞/뒤
function TicketView() {
  const [back, setBack] = useState(false);
  const card = (
    <g>
      <rect x="24" y="74" width="252" height="150" rx="10" fill="#000" opacity=".45" transform="translate(5 7)" />
      <rect x="24" y="74" width="252" height="150" rx="10" fill={back ? '#efe4c8' : '#e8d6a8'} stroke="#8a6a3a" strokeWidth="2" />
      <rect x="24" y="74" width="252" height="150" rx="10" fill="url(#zk-paper)" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => <circle key={i} cx="212" cy={86 + i * 21} r="3" fill="#1a1410" opacity=".55" />)}
    </g>
  );
  return (
    <Col>
      <Z vb="0 0 300 300" h="56vh">
        <Hot label={back ? '승차권 앞면' : '승차권 뒷면'} onClick={() => { buzz('tap'); setBack((v) => !v); }}>
          {card}
          {!back ? (
            <g>
              <rect x="34" y="84" width="170" height="26" fill="#2c4a7a" />
              <T x={119} y={103} s={15} c="#f2e8cc" w={900}>은하 특급</T>
              <T x={42} y={132} s={12} c="#3a2a10" a="start">1987. 12. 24</T>
              <T x={42} y={152} s={13} c="#3a2a10" a="start" w={800}>3호차 · 7번</T>
              <T x={42} y={182} s={11} c="#6a5434" a="start">승차</T>
              <T x={74} y={184} s={22} c="#1a1410" a="start" w={900} f="'Noto Serif KR',serif">솔방울</T>
              <T x={42} y={210} s={11} c="#6a5434" a="start">하차</T>
              <T x={74} y={211} s={13} c="#6a5434" a="start" o={0.5}>— — —</T>
              <circle cx="244" cy="148" r="22" fill="none" stroke="#c2392f" strokeWidth="2" opacity=".7" />
              <T x={244} y={153} s={11} c="#c2392f" o={0.8}>검표</T>
              {/* 뒷면 크레파스가 옅게 비치고, 오른쪽 아래 모서리가 들려 있다 */}
              <path d="M150 200 q24 -26 46 -10 M96 122 q18 16 34 2" stroke="#c2392f" strokeWidth="4" fill="none" strokeLinecap="round" opacity=".13" />
              <path d="M276 190 V214 q0 10 -10 10 H240z" fill="#120c08" />
              <path d="M276 190 q-30 2 -36 34 q6 -18 36 -34z" fill="#efe4c8" stroke="#8a6a3a" strokeWidth="1" />
              <path d="M248 214 q6 -12 18 -18" stroke="#c2392f" strokeWidth="3" fill="none" strokeLinecap="round" />
            </g>
          ) : (
            <g>
              <T x={92} y={102} s={17} c="#3a6ab8" f={kidFont}>집 가는 길</T>
              <path d="M36 206 q6 -14 22 -14 q22 0 30 -22 q8 -22 28 -14 q20 8 34 24 q14 14 28 -8 q4 -8 10 -12" stroke="#c2392f" strokeWidth="3.4" fill="none" strokeLinecap="round" strokeDasharray="7 4" />
              <path d="M44 184 l12 -30 l12 30z M48 168 l8 -20 l8 20z" fill="#2a8a3a" stroke="#14501e" /><rect x="53" y="184" width="6" height="5" fill="#6a4228" />
              <T x={58} y={214} s={11} c="#2a6a3a" f={kidFont}>소나무</T>
              <path d="M106 142 v14 M106 152 q6 -1 7 -6" stroke="#2a8a3a" strokeWidth="2.4" fill="none" />
              {[0, 72, 144, 216, 288].map((d) => <circle key={d} cx={106 + Math.sin((d * Math.PI) / 180) * 7} cy={134 - Math.cos((d * Math.PI) / 180) * 7} r="5" fill="#f08ab8" stroke="#a03a68" strokeWidth=".8" />)}<circle cx="106" cy="134" r="3.6" fill="#f2c840" />
              <T x={104} y={178} s={11} c="#a03a68" f={kidFont}>꽃밭</T>
              <path d="M152 180 a14 14 0 1 0 10 24 a15 15 0 0 1 -10 -24z" fill="#f2c840" stroke="#8a6a10" strokeWidth="1.4" />
              <T x={168} y={214} s={11} c="#8a6a10" f={kidFont}>달</T>
              <path d="M170 120 l18 -16 l18 16z" fill="#c2392f" stroke="#5a1410" /><rect x="174" y="120" width="28" height="22" fill="#f6e6b8" stroke="#5a4a30" /><rect x="184" y="128" width="8" height="14" fill="#f2c840" />
              <T x={188} y={98} s={11} c="#8a2a1a" f={kidFont}>우리 집</T>
            </g>
          )}
        </Hot>
      </Z>
    </Col>
  );
}

// 가족사진 — 엄마·아빠·아이가 은하 특급 앞에서. 아이 손에 같은 승차권
function PhotoView() {
  return (
    <Col>
      <Z vb="0 0 300 320" h="58vh">
        <rect x="30" y="20" width="240" height="280" fill="#000" opacity=".45" transform="translate(5 7)" />
        <rect x="30" y="20" width="240" height="280" fill="#f2ecdc" />
        <rect x="44" y="34" width="212" height="200" fill="#2a2e3a" />
        <rect x="44" y="34" width="212" height="200" fill="#c8b48a" opacity=".22" />
        {/* 기차 */}
        <rect x="44" y="96" width="212" height="70" fill="#1e2a44" />
        {[60, 110, 160, 210].map((x) => <rect key={x} x={x} y="108" width="34" height="24" rx="3" fill="#ffd890" opacity=".7" />)}
        <rect x="44" y="166" width="212" height="68" fill="#e8e8f0" opacity=".85" />
        {/* 사람 셋 */}
        {[[100, 140, '#5a3a2a'], [150, 138, '#2a3a5a']].map(([x, y, c]) => <g key={x}><circle cx={x} cy={y} r="13" fill="#e8c8a8" /><path d={`M${x - 18} 234 q0 -70 18 -76 q18 6 18 76z`} fill={c} /></g>)}
        <circle cx="196" cy="176" r="11" fill="#e8c8a8" /><path d="M182 234 q0 -40 14 -46 q14 6 14 46z" fill="#c2392f" />
        <rect x="204" y="196" width="16" height="10" fill="#e8d6a8" stroke="#8a6a3a" />
        <T x={150} y={262} s={16} c="#5a4a30" f={kidFont}>막차 타고 할머니 댁 가는 날</T>
        <T x={150} y={286} s={11} c="#8a7a60">1987 겨울</T>
        <rect x="30" y="20" width="240" height="280" fill="url(#zk-paper)" opacity=".5" />
      </Z>
    </Col>
  );
}

// 오늘의 코스(카드) — 요리 그림과 순서만. 덮개 색은 적혀 있지 않다
function MenuView() {
  return (
    <Col>
      <Z vb="0 0 300 340" h="60vh">
        <rect x="40" y="14" width="220" height="312" rx="6" fill="#000" opacity=".45" transform="translate(5 7)" />
        <rect x="40" y="14" width="220" height="312" rx="6" fill="#f4ecd8" stroke="#8a2a32" strokeWidth="3" />
        <rect x="50" y="24" width="200" height="292" rx="3" fill="none" stroke="#c9a24a" strokeWidth="1.4" />
        <T x={150} y={56} s={20} c="#5a1a22" w={900} f="'Noto Serif KR',serif">오늘의 코스</T>
        <T x={150} y={76} s={11} c="#8a6a4a">은하 특급 식당칸</T>
        {COURSE.map((d, i) => (
          <g key={d}>
            <T x={74} y={124 + i * 56} s={20} c="#8a2a32" w={900} f="'Noto Serif KR',serif">{['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ'][i]}</T>
            <Dish id={d} x={140} y={122 + i * 56} s={1.05} />
            <T x={180} y={126 + i * 56} s={15} c="#2a1a10" a="start" w={800}>{DISH[d]}</T>
          </g>
        ))}
      </Z>
    </Col>
  );
}

export function ItemView({ id }) {
  const it = ITEMS[id];
  if (!it) return null;
  const V = { ticket: TicketView, photo: PhotoView, menu: MenuView }[it.view];
  if (V) return <V />;
  if (it.doc) return <Paper pages={it.pages} kind={it.paper} title={it.title} />;
  return <Col><Box sx={{ width: 180, height: 180, filter: 'drop-shadow(6px 10px 6px rgba(0,0,0,.7))' }}><ItemIcon id={id} /></Box><Box sx={{ fontFamily: font, color: '#d8d0bc', fontWeight: 700 }}>{it.name}</Box></Col>;
}
