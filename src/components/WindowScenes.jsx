// 창밖 풍경(2026-12-08) — 상점 미리보기와 미니룸 창문이 같이 쓴다. 부모 상자를 가득 채운다(SVG, slice).
// 풍경마다 움직이는 게 하나씩 있고(SVG SMIL — 움직임 줄이기 설정이면 멈춤), tod(아침·낮·저녁·밤)에 따라 하늘색·해/달이 바뀐다.
// 이모지 없이 도형으로 그린다. 크기는 viewBox 기준이라 창 크기와 무관.
import { useId } from 'react';

const SKY = {
  morning: ['#9fd3f5', '#ffe3b8'],
  day: ['#72bdf0', '#d4eefc'],
  evening: ['#ee7f63', '#ffc98c'],
  night: ['#111845', '#2c376b'],
};
const reduceMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const dim = (tod, day, night, eve = day) => (tod === 'night' ? night : tod === 'evening' ? eve : day);

function rng(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
function Stars({ n = 18, seed = 3, tw = false, top = 60 }) {
  const r = rng(seed);
  return Array.from({ length: n }, (_, i) => {
    const x = r() * 120, y = r() * top, rr = i % 4 === 0 ? 0.9 : 0.55;
    return (
      <circle key={i} cx={x} cy={y} r={rr} fill="#fff" opacity="0.85">
        {tw && <animate attributeName="opacity" values="0.2;1;0.2" dur={`${2 + (i % 4) * 0.7}s`} begin={`${(i % 5) * 0.4}s`} repeatCount="indefinite" />}
      </circle>
    );
  });
}
// 해·달(시간대에 맞춰 자리와 색)
function Sun({ tod }) {
  if (tod === 'night') return <g><circle cx="98" cy="16" r="7" fill="#f7f1d2" /><circle cx="101" cy="14" r="6.2" fill={SKY.night[0]} /></g>;
  const [x, y, c] = tod === 'morning' ? [22, 30, '#ffe58a'] : tod === 'evening' ? [96, 44, '#ffb35c'] : [92, 14, '#fff2a8'];
  return <g><circle cx={x} cy={y} r="11" fill={c} opacity="0.35" /><circle cx={x} cy={y} r="7" fill={c} /></g>;
}
function Cloud({ x, y, s = 1, c = '#fff', o = 0.9, drift = 0, anim }) {
  return (
    <g opacity={o}>
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        <g>
          <ellipse cx="0" cy="0" rx="9" ry="4" fill={c} /><ellipse cx="6" cy="-3" rx="6" ry="4.5" fill={c} /><ellipse cx="-5" cy="-2" rx="5" ry="3.5" fill={c} />
          {anim && drift ? <animateTransform attributeName="transform" type="translate" values={`0 0;${drift} 0;0 0`} dur="18s" repeatCount="indefinite" /> : null}
        </g>
      </g>
    </g>
  );
}

function Sky({ tod, id, stars = true }) {
  const [a, b] = SKY[tod] ?? SKY.day;
  return (
    <>
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient></defs>
      <rect width="120" height="90" fill={`url(#${id})`} />
      {tod === 'night' && stars && <Stars n={16} seed={5} tw={false} top={50} />}
    </>
  );
}

// ── 풍경들 ──
function Sunflower({ tod, a, gid }) {
  const flowers = [[10, 58, 1], [28, 52, 1.15], [47, 60, 0.95], [66, 54, 1.1], [86, 59, 1], [104, 53, 1.12]];
  const field = dim(tod, '#69b04c', '#24452d', '#7a9a3f'), petal = dim(tod, '#ffd23a', '#9c8a3a', '#ffb43a');
  return (
    <>
      <Sky tod={tod} id={gid} /><Sun tod={tod} />
      <Cloud x={40} y={18} s={1.1} anim={a} drift={8} o={tod === 'night' ? 0.25 : 0.9} />
      <path d="M0 62 Q30 54 60 60 T120 58 V90 H0 Z" fill={dim(tod, '#86c45c', '#2c5236', '#93ab4a')} />
      <rect y="70" width="120" height="20" fill={field} />
      {flowers.map(([x, y, s], i) => (
        <g key={i} transform={`translate(${x} ${y + 14})`}>
          <g>
            <rect x="-0.8" y="-16" width="1.6" height="18" fill={dim(tod, '#3f8a3a', '#1d3a22')} />
            <ellipse cx="3" cy="-8" rx="3" ry="1.3" fill={dim(tod, '#4e9b45', '#1d3a22')} />
            <g transform={`translate(0 -18) scale(${s})`}>
              {Array.from({ length: 10 }, (_, k) => <ellipse key={k} cx="0" cy="-4.2" rx="1.6" ry="3" fill={petal} transform={`rotate(${k * 36})`} />)}
              <circle r="3" fill={dim(tod, '#7a4a1f', '#3a2a18')} />
            </g>
            {a && <animateTransform attributeName="transform" type="rotate" values={`-5 0 0;5 0 0;-5 0 0`} dur={`${2.6 + (i % 3) * 0.5}s`} begin={`${i * 0.3}s`} repeatCount="indefinite" />}
          </g>
        </g>
      ))}
    </>
  );
}

function Rain({ tod, a, gid }) {
  const sky = { morning: ['#a7b4c2', '#d3dbe3'], day: ['#97a6b6', '#cfd8e1'], evening: ['#8a7f8f', '#c9a99a'], night: ['#1c2233', '#3a4256'] }[tod] ?? ['#97a6b6', '#cfd8e1'];
  const r = rng(9), drops = Array.from({ length: 26 }, () => [r() * 124 - 2, r() * 90, 0.6 + r() * 0.5]);
  return (
    <>
      <defs><linearGradient id={gid} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={sky[0]} /><stop offset="1" stopColor={sky[1]} /></linearGradient></defs>
      <rect width="120" height="90" fill={`url(#${gid})`} />
      <Cloud x={24} y={14} s={1.6} c={dim(tod, '#e8edf2', '#4a5266')} o={0.95} />
      <Cloud x={84} y={10} s={1.9} c={dim(tod, '#dde4ea', '#424a5e')} o={0.95} />
      <path d="M0 72 L14 64 L24 70 L40 58 L56 68 L70 60 L90 70 L104 62 L120 68 V90 H0 Z" fill={dim(tod, '#7d8a96', '#262c3a')} />
      {tod === 'night' && <><rect x="44" y="66" width="3" height="3" fill="#ffd77a" /><rect x="96" y="68" width="3" height="3" fill="#ffd77a" /></>}
      <g stroke={dim(tod, '#ffffff', '#9fb2d6')} strokeWidth="0.7" strokeLinecap="round" opacity="0.7">
        <g>
          {drops.map(([x, y, k], i) => <line key={i} x1={x} y1={y} x2={x - 2 * k} y2={y + 6 * k} />)}
          {a && <animateTransform attributeName="transform" type="translate" values="0 -90;-4 0" dur="0.7s" repeatCount="indefinite" />}
        </g>
        <g>
          {drops.map(([x, y, k], i) => <line key={i} x1={x} y1={y} x2={x - 2 * k} y2={y + 6 * k} />)}
          {a && <animateTransform attributeName="transform" type="translate" values="4 0;0 90" dur="0.7s" repeatCount="indefinite" />}
        </g>
      </g>
      {/* 유리에 맺혀 흘러내리는 물방울 */}
      {[[18, 10, 7], [52, 4, 9], [80, 16, 6.5], [104, 6, 8]].map(([x, y, d], i) => (
        <g key={i}>
          <ellipse cx={x} cy={y} rx="1.6" ry="2.1" fill="#e9f5ff" opacity="0.75" stroke="#b8d4ea" strokeWidth="0.3" />
          {a && <animateTransform attributeName="transform" type="translate" values={`0 0;0 ${70 - y}`} keyTimes="0;1" dur={`${d}s`} begin={`${i * 1.3}s`} repeatCount="indefinite" />}
        </g>
      ))}
    </>
  );
}

function Balloon({ x, y, c1, c2, s = 1, a, dur, dx }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g>
        <path d="M0 -10 C7 -10 9 -3 6 2 L2 7 H-2 L-6 2 C-9 -3 -7 -10 0 -10 Z" fill={c1} />
        <path d="M0 -10 C2.5 -10 3 -3 2 2 L1 7 H-1 L-2 2 C-3 -3 -2.5 -10 0 -10 Z" fill={c2} />
        <line x1="-2" y1="7" x2="-1.6" y2="10" stroke="#6b4a2b" strokeWidth="0.4" /><line x1="2" y1="7" x2="1.6" y2="10" stroke="#6b4a2b" strokeWidth="0.4" />
        <rect x="-2" y="10" width="4" height="3" fill="#a0703c" />
        {a && <animateTransform attributeName="transform" type="translate" values={`0 0;${dx} -4;0 0`} dur={dur} repeatCount="indefinite" />}
      </g>
    </g>
  );
}
function Balloons({ tod, a, gid }) {
  const d = tod === 'night';
  return (
    <>
      <Sky tod={tod} id={gid} /><Sun tod={tod} />
      <Cloud x={20} y={60} s={1.3} anim={a} drift={6} o={d ? 0.3 : 0.9} /><Cloud x={96} y={70} s={1.1} anim={a} drift={-6} o={d ? 0.3 : 0.9} />
      <Balloon x={30} y={30} c1={d ? '#a33a4a' : '#ff5a6e'} c2={d ? '#c9a23a' : '#ffd23a'} s={1.4} a={a} dur="6s" dx={3} />
      <Balloon x={74} y={22} c1={d ? '#3a5aa3' : '#4aa3ff'} c2={d ? '#bfbfbf' : '#ffffff'} s={1.1} a={a} dur="7.5s" dx={-3} />
      <Balloon x={98} y={46} c1={d ? '#3f8a4a' : '#6fcf6a'} c2={d ? '#a35a9a' : '#ff8fd8'} s={0.8} a={a} dur="5.5s" dx={2} />
    </>
  );
}

function Cat({ tod, a, gid }) {
  const fur = dim(tod, '#f2a65a', '#b07840', '#f0955a'), furD = dim(tod, '#d9843a', '#8a5a2e', '#d37a3a'), eye = tod === 'night' ? '#d8f07a' : '#5a8a3a';
  return (
    <>
      <Sky tod={tod} id={gid} /><Sun tod={tod} />
      <path d="M0 58 H20 V46 H34 V58 H50 V40 H66 V58 H88 V48 H104 V58 H120 V90 H0 Z" fill={dim(tod, '#b9c7d4', '#2a3250', '#c9a3a0')} />
      {/* 고양이: 창 아래에서 얼굴을 쑥 내밀고 앞발을 창턱에 올린 모습 */}
      <g transform="translate(60 92)">
        <g>
          <ellipse cx="0" cy="-12" rx="34" ry="24" fill={fur} />
          <path d="M-28 -26 L-22 -50 L-8 -34 Z" fill={fur} /><path d="M28 -26 L22 -50 L8 -34 Z" fill={fur} />
          <path d="M-24 -30 L-21 -44 L-13 -34 Z" fill="#f7b8c4" /><path d="M24 -30 L21 -44 L13 -34 Z" fill="#f7b8c4" />
          <path d="M-6 -34 L0 -26 L6 -34" stroke={furD} strokeWidth="2.4" fill="none" /><path d="M-24 -18 h8 M-26 -12 h8 M24 -18 h-8 M26 -12 h-8" stroke={furD} strokeWidth="1.6" />
          <g>
            <ellipse cx="-12" cy="-18" rx="5" ry="6" fill="#fff" /><ellipse cx="12" cy="-18" rx="5" ry="6" fill="#fff" />
            <ellipse cx="-11" cy="-17" rx="3.2" ry="4.4" fill={eye} /><ellipse cx="11" cy="-17" rx="3.2" ry="4.4" fill={eye} />
            <ellipse cx="-11" cy="-17" rx="1.3" ry="3.6" fill="#1b1412" /><ellipse cx="11" cy="-17" rx="1.3" ry="3.6" fill="#1b1412" />
            <circle cx="-10" cy="-19" r="1" fill="#fff" /><circle cx="12" cy="-19" r="1" fill="#fff" />
          </g>
          {/* 눈 깜빡임 = 눈꺼풀(털색)이 잠깐 덮었다가 올라감 */}
          <g opacity="0">
            <ellipse cx="-12" cy="-18" rx="5.4" ry="6.4" fill={fur} /><ellipse cx="12" cy="-18" rx="5.4" ry="6.4" fill={fur} />
            <path d="M-16 -17 Q-12 -14 -8 -17 M8 -17 Q12 -14 16 -17" stroke="#6b4a2b" strokeWidth="1" fill="none" />
            {a && <animate attributeName="opacity" values="0;0;1;0" keyTimes="0;0.93;0.96;1" dur="4.5s" repeatCount="indefinite" />}
          </g>
          <path d="M-2 -9 L2 -9 L0 -7 Z" fill="#e86a8a" /><path d="M0 -7 Q-3 -4 -5 -6 M0 -7 Q3 -4 5 -6" stroke="#6b4a2b" strokeWidth="0.8" fill="none" />
          <path d="M-6 -8 H-20 M-6 -6 H-19 M6 -8 H20 M6 -6 H19" stroke="#fff" strokeWidth="0.5" opacity="0.9" />
          {a && <animateTransform attributeName="transform" type="translate" values="0 0;0 -2;0 0" dur="3s" repeatCount="indefinite" />}
        </g>
        <ellipse cx="-20" cy="-2" rx="8" ry="5" fill={fur} /><ellipse cx="20" cy="-2" rx="8" ry="5" fill={fur} />
        <path d="M-24 -3 v3 M-20 -3 v3 M-16 -3 v3 M16 -3 v3 M20 -3 v3 M24 -3 v3" stroke={furD} strokeWidth="0.7" />
      </g>
    </>
  );
}

function Fish({ y, c, s = 1, dur, begin = '0s', a, flip = false }) {
  const from = flip ? -20 : 140, to = flip ? 140 : -20;
  return (
    <g transform={`translate(${a ? 0 : 60} ${y})`}>
      <g>
        <g transform={`scale(${flip ? -s : s} ${s})`}>
          <ellipse cx="0" cy="0" rx="6" ry="3.2" fill={c} /><path d="M5 0 L10 -3.5 L10 3.5 Z" fill={c} /><circle cx="-3" cy="-0.6" r="0.9" fill="#1b1412" /><path d="M-1 -3 L2 -5 L3 -2.6 Z" fill={c} />
        </g>
        {a && <animateTransform attributeName="transform" type="translate" values={`${from} 0;${to} 0`} dur={dur} begin={begin} repeatCount="indefinite" />}
      </g>
    </g>
  );
}
function Sea({ tod, a, gid }) {
  const water = { morning: ['#5fc4e6', '#1f6f9e'], day: ['#58c3ef', '#1a6aa0'], evening: ['#4a9cc2', '#25496e'], night: ['#0d2a44', '#061626'] }[tod] ?? ['#58c3ef', '#1a6aa0'];
  const n = tod === 'night', r = rng(4);
  return (
    <>
      <defs><linearGradient id={gid} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={water[0]} /><stop offset="1" stopColor={water[1]} /></linearGradient></defs>
      <rect width="120" height="90" fill={`url(#${gid})`} />
      {!n && [[20, 14], [50, 18], [84, 12]].map(([x, w], i) => <path key={i} d={`M${x} 0 L${x + w} 0 L${x + w * 2.2} 90 L${x + w * 1.2} 90 Z`} fill="#fff" opacity="0.07" />)}
      <path d="M0 80 Q20 74 40 79 T80 77 T120 80 V90 H0 Z" fill={n ? '#2a2a20' : '#e8d39a'} />
      {[[14, 1], [100, 0.9], [64, 0.7]].map(([x, s], i) => (
        <g key={i} transform={`translate(${x} 82) scale(${s})`}>
          <g>
            <path d="M0 0 C-4 -8 4 -14 0 -22 C-3 -28 3 -32 1 -38" stroke={n ? '#1f5a3a' : '#3fae6a'} strokeWidth="2.6" fill="none" strokeLinecap="round" />
            {a && <animateTransform attributeName="transform" type="rotate" values="-6 0 0;6 0 0;-6 0 0" dur={`${3 + i}s`} repeatCount="indefinite" />}
          </g>
        </g>
      ))}
      <Fish y={30} c={n ? '#c98a3a' : '#ff9a3c'} s={1.2} dur="9s" a={a} />
      <Fish y={52} c={n ? '#3a7ab0' : '#ffd23a'} s={0.9} dur="12s" begin="-5s" a={a} flip />
      <Fish y={66} c={n ? '#8a4a8a' : '#ff7aa8'} s={0.7} dur="7s" begin="-2s" a={a} />
      {/* 해파리(밤엔 은은하게 빛남) */}
      <g transform="translate(92 34)">
        <g>
          {n && <circle r="11" fill="#c9a6ff" opacity="0.25" />}
          <path d="M-7 0 A7 7 0 0 1 7 0 Z" fill={n ? '#e3c9ff' : '#f6c3e6'} opacity="0.9" />
          <path d="M-5 0 q1 5 0 9 M-1.5 0 q-1 6 0 11 M2 0 q1 5 0 10 M5 0 q-1 4 0 8" stroke={n ? '#e3c9ff' : '#f6c3e6'} strokeWidth="0.8" fill="none" />
          {a && <animateTransform attributeName="transform" type="translate" values="0 0;-3 -6;0 0" dur="4s" repeatCount="indefinite" />}
        </g>
      </g>
      {Array.from({ length: 6 }, (_, i) => { const x = 8 + r() * 104; return (
        <circle key={i} cx={x} cy={84} r={0.8 + (i % 3) * 0.5} fill="none" stroke="#e9f7ff" strokeWidth="0.5" opacity="0.8">
          {a && <animate attributeName="cy" values="86;-4" dur={`${3 + (i % 3)}s`} begin={`${i * 0.7}s`} repeatCount="indefinite" />}
        </circle>
      ); })}
    </>
  );
}

function Dino({ tod, a, gid }) {
  const body = dim(tod, '#6cbf6a', '#2f5a3a', '#7aa85a'), belly = dim(tod, '#c9eaa0', '#5a7a4a', '#d9d08a');
  return (
    <>
      <Sky tod={tod} id={gid} /><Sun tod={tod} />
      <path d="M70 60 L86 30 L92 30 L108 60 Z" fill={dim(tod, '#8a6a5a', '#2c2430', '#8a5a4a')} />
      <path d="M86 30 L92 30 L90 26 L88 27 Z" fill={tod === 'night' ? '#ff6a3a' : '#ff8a4a'} />
      <g>
        <circle cx="89" cy="22" r="2.5" fill="#cfcfcf" opacity="0.7" />
        {a && <animateTransform attributeName="transform" type="translate" values="0 0;3 -14" dur="4s" repeatCount="indefinite" />}
        {a && <animate attributeName="opacity" values="1;0" dur="4s" repeatCount="indefinite" />}
      </g>
      <path d="M0 64 Q30 56 60 62 T120 60 V90 H0 Z" fill={dim(tod, '#9ccf6a', '#284a30', '#a6b65a')} />
      <rect y="74" width="120" height="16" fill={dim(tod, '#7ab85a', '#1f3a26', '#8aa44a')} />
      {[[12, 70], [104, 72]].map(([x, y], i) => <g key={i}><rect x={x - 1} y={y - 12} width="2" height="12" fill="#8a5a33" /><path d={`M${x} ${y - 12} l-8 3 M${x} ${y - 12} l8 3 M${x} ${y - 12} l-6 -4 M${x} ${y - 12} l6 -4`} stroke={dim(tod, '#3f8a3a', '#1d3a22')} strokeWidth="2.4" strokeLinecap="round" /></g>)}
      {/* 목 긴 공룡 — 화면을 가로질러 천천히 걸어간다 */}
      <g transform={`translate(${a ? 0 : 60} 0)`}>
        <g>
          <g>
            <ellipse cx="0" cy="68" rx="13" ry="7" fill={body} />
            <ellipse cx="0" cy="71" rx="9" ry="3" fill={belly} />
            <path d="M8 66 C14 58 16 46 18 40" stroke={body} strokeWidth="4" fill="none" strokeLinecap="round" />
            <ellipse cx="20" cy="39" rx="4" ry="2.6" fill={body} /><circle cx="21" cy="38.2" r="0.7" fill="#1b1412" />
            <path d="M-12 68 Q-22 66 -26 72" stroke={body} strokeWidth="3" fill="none" strokeLinecap="round" />
            <rect x="-9" y="72" width="3" height="7" fill={body} /><rect x="5" y="72" width="3" height="7" fill={body} />
            <g><rect x="-4" y="72" width="3" height="7" fill={body} /><rect x="9" y="72" width="3" height="7" fill={body} />
              {a && <animateTransform attributeName="transform" type="translate" values="0 0;0 -1.5;0 0" dur="0.8s" repeatCount="indefinite" />}</g>
            {a && <animateTransform attributeName="transform" type="translate" values="0 0;0 -0.8;0 0" dur="0.8s" repeatCount="indefinite" />}
          </g>
          {a && <animateTransform attributeName="transform" type="translate" values="-30 0;150 0" dur="22s" repeatCount="indefinite" />}
        </g>
      </g>
    </>
  );
}

function Park({ tod, a, gid }) {
  const n = tod === 'night', ev = tod === 'evening';
  const cabins = ['#ff5a6e', '#ffd23a', '#4aa3ff', '#6fcf6a', '#ff8fd8', '#ff9a3c', '#c39bff', '#4adbc8'];
  return (
    <>
      <Sky tod={tod} id={gid} /><Sun tod={tod} />
      <path d="M0 66 Q60 58 120 66 V90 H0 Z" fill={dim(tod, '#8fcf7a', '#1f3530', '#a0b46a')} />
      {/* 관람차 */}
      <g transform="translate(40 40)">
        <path d="M-12 30 L0 0 L12 30" stroke="#8a95a8" strokeWidth="1.6" fill="none" />
        <g>
          <circle r="22" fill="none" stroke={n ? '#ffe28a' : '#e8eef6'} strokeWidth="1.4" opacity={n ? 0.9 : 1} />
          {cabins.map((c, i) => { const t = (i / 8) * Math.PI * 2, x = Math.cos(t) * 22, y = Math.sin(t) * 22; return (
            <g key={i}>
              <line x1="0" y1="0" x2={x} y2={y} stroke="#b9c3d2" strokeWidth="0.6" />
              {n && <circle cx={x} cy={y} r="1.3" fill="#fff6c0" />}
              <rect x={x - 2.4} y={y - 0.5} width="4.8" height="4.4" rx="1" fill={c} />
            </g>
          ); })}
          {a && <animateTransform attributeName="transform" type="rotate" values="0;360" dur="30s" repeatCount="indefinite" />}
        </g>
        <circle r="2" fill="#8a95a8" />
      </g>
      {/* 서커스 천막 */}
      <g transform="translate(92 70)">
        <path d="M-16 0 L0 -20 L16 0 Z" fill="#ff5a6e" /><path d="M-8 0 L0 -20 L8 0 Z" fill="#fff" /><rect x="-16" y="0" width="32" height="8" fill="#ff5a6e" />
        <rect x="-4" y="1" width="8" height="7" fill={n ? '#ffd77a' : '#7a3a3a'} /><path d="M0 -20 v-5 l5 2 l-5 2" fill="#ffd23a" stroke="#ffd23a" strokeWidth="0.6" />
      </g>
      {/* 밤·저녁: 불꽃놀이 */}
      {(n || ev) && [[86, 20, '#ff7aa8', '0s'], [104, 32, '#ffe28a', '1.3s'], [70, 14, '#7fd1ff', '2.4s']].map(([x, y, c, b], i) => (
        <g key={i} transform={`translate(${x} ${y})`} opacity={a ? 0 : 0.9}>
          {Array.from({ length: 10 }, (_, k) => <line key={k} x1="0" y1="0" x2="0" y2="-7" stroke={c} strokeWidth="1" strokeLinecap="round" transform={`rotate(${k * 36})`} />)}
          {a && <animate attributeName="opacity" values="0;1;0;0" keyTimes="0;0.12;0.4;1" dur="3.6s" begin={b} repeatCount="indefinite" />}
        </g>
      ))}
    </>
  );
}

function Space({ tod, a, gid }) {
  const glow = tod === 'night' ? 0.25 : 0.4;
  return (
    <>
      <defs><radialGradient id={gid} cx="0.3" cy="0.3" r="1"><stop offset="0" stopColor="#1d1a4a" /><stop offset="1" stopColor="#05051a" /></radialGradient></defs>
      <rect width="120" height="90" fill={`url(#${gid})`} />
      <Stars n={30} seed={11} tw={a} top={90} />
      {/* 지구: 시간대에 따라 밝은 쪽이 바뀐다 */}
      <g transform="translate(26 66)">
        <circle r="24" fill="#7fd1ff" opacity={glow * 0.6} />
        <circle r="20" fill="#2f7fd0" />
        <path d="M-12 -10 q6 -4 10 0 q-2 6 -8 6 q-4 -1 -2 -6 Z M4 2 q8 -2 10 4 q-4 6 -10 4 q-3 -4 0 -8 Z M-6 8 q4 0 4 4 q-3 2 -5 -1 Z" fill="#5fbf5a" />
        <path d="M-15 -4 q8 -2 14 1 M2 -14 q6 0 10 3" stroke="#fff" strokeWidth="1.4" opacity="0.7" fill="none" strokeLinecap="round" />
        <clipPath id={`${gid}e`}><circle r="20" /></clipPath>
        <g clipPath={`url(#${gid}e)`}><circle r="20" fill="#000" opacity={tod === 'night' ? 0.45 : tod === 'evening' ? 0.3 : 0.12} transform={`translate(${tod === 'morning' ? -8 : tod === 'evening' ? 8 : 6} 0)`} /></g>
      </g>
      <g><circle cx="96" cy="18" r="5" fill="#c9c3b6" /><circle cx="94" cy="16" r="1.3" fill="#a9a396" /><circle cx="98" cy="20" r="1" fill="#a9a396" /></g>
      {/* UFO — 가끔 휙 지나간다 */}
      <g transform={`translate(${a ? -30 : 80} 36)`} opacity={a ? 1 : 0.9}>
        <g>
          <path d="M-4 3 L-8 14 L8 14 L4 3 Z" fill="#c8ff9a" opacity="0.35" />
          <ellipse cx="0" cy="0" rx="10" ry="3.4" fill="#b9c3d2" /><ellipse cx="0" cy="-2.4" rx="5" ry="3.6" fill="#9fe7ff" opacity="0.9" />
          <circle cx="-6" cy="0.6" r="0.9" fill="#ffe28a" /><circle cx="0" cy="1.4" r="0.9" fill="#ff7aa8" /><circle cx="6" cy="0.6" r="0.9" fill="#7fd1ff" />
          {a && <animateTransform attributeName="transform" type="translate" values="0 0;0 0;170 -10;170 -10" keyTimes="0;0.6;0.78;1" dur="9s" repeatCount="indefinite" />}
        </g>
      </g>
    </>
  );
}

// 기본 = 아무것도 안 산 창: 시간대 하늘 + 구름(밤엔 달·별)
function Plain({ tod, a, gid }) {
  return (
    <>
      <Sky tod={tod} id={gid} /><Sun tod={tod} />
      <Cloud x={30} y={30} s={1.2} anim={a} drift={10} o={tod === 'night' ? 0.25 : 0.9} />
      <Cloud x={88} y={52} s={0.9} anim={a} drift={-8} o={tod === 'night' ? 0.2 : 0.85} />
      <path d="M0 76 Q30 68 60 74 T120 72 V90 H0 Z" fill={dim(tod, '#9fd38a', '#22382e', '#b0b46a')} opacity="0.9" />
    </>
  );
}

const SCENES = { bg_sunflower: Sunflower, bg_rain: Rain, bg_balloon: Balloons, bg_cat: Cat, bg_sea: Sea, bg_dino: Dino, bg_park: Park, bg_space: Space };

// 창밖 한 장. id = 산 배경(모르는 값·기본이면 시간대 하늘), tod = 'morning'|'day'|'evening'|'night', still = 움직임 끄기(상점 작은 칸 등)
export function SkyArt({ id = 'day', tod = 'day', still = false }) {
  const gid = `sky${useId().replace(/:/g, '')}`;
  const a = !still && !reduceMotion();
  const Scene = SCENES[id] ?? Plain;
  return (
    <svg aria-hidden="true" viewBox="0 0 120 90" preserveAspectRatio="xMidYMid slice" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }}>
      <Scene tod={tod} a={a} gid={gid} />
    </svg>
  );
}
