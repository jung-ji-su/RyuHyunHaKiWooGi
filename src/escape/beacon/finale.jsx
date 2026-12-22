// 끝나지 않는 등대 결말(2026-12-22) — 나가지 않고 불을 켠 밤. 빛줄기가 바다를 훑고 → 지수호가 빛 속에 → 새벽 선착장에서 만남 → 젖은 케이크.
// 크레딧 뒤에는 아침 바다. 물 위로 놋쇠 헬멧 하나가 떠올랐다 가라앉는다(…이것도 꿈이었나?).
// 처음 볼 땐 끝까지, 다시 볼 땐 누르면 넘어간다. 움직임 줄이기면 장면만 차례로.
import { useEffect, useState } from 'react';
import { Box } from '@mui/material';
import { poseSprite, walkSprite } from '../../lib/pixelSprites.js';
import { KitDefs } from './kit';
import { Helmet } from './art';
import { sfx } from '../fx';

const AT = [0, 4, 8, 12.5, 17];   // 장면 시각(초) — 마지막이 끝
const JISU = { fur: { c: '#a9a29b' } };   // 배를 타고 온 지수 햄찌
const KF = `@keyframes bfIn{from{opacity:0}to{opacity:1}}@keyframes bfSweep{from{transform:rotate(-34deg)}to{transform:rotate(16deg)}}@keyframes bfBob{0%,100%{transform:translateY(0) rotate(-3deg)}50%{transform:translateY(-7px) rotate(4deg)}}@keyframes bfSail{from{transform:translateX(130px)}to{transform:translateX(0)}}@keyframes bfWave{from{transform:translateX(0)}to{transform:translateX(-60px)}}@keyframes bfSun{from{transform:translateY(60px)}to{transform:translateY(0)}}@keyframes bfL{from{transform:translateX(-90px)}to{transform:translateX(0)}}@keyframes bfR{from{transform:translateX(110px)}to{transform:translateX(0)}}@keyframes bfHelm{0%,18%,100%{transform:translateY(70px)}45%,70%{transform:translateY(0)}}@keyframes bfFl{0%,100%{transform:scaleY(1)}50%{transform:scaleY(1.18)}}`;
const Wave = ({ y, c, a = 9, dur, reduce }) => <path d={`M-20 ${y} ${`q15 ${-a} 30 0 t30 0 `.repeat(9)} V800 H-20z`} fill={c} style={reduce ? undefined : { animation: `bfWave ${dur}s linear infinite` }} />;
const House = ({ x, y, s = 1, lit }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}><path d="M-90 40 q40 -44 90 -40 q60 0 110 44 v60 h-200z" fill="#1c1a1a" /><path d="M-22 2 L-13 -150 h26 L22 2z" fill="#e8e0cc" stroke="#1a1410" strokeWidth="2" /><path d="M-18.5 -56 h37 l2.6 30 h-42.2z M-14.7 -122 h29.4 l2 24 h-33.4z" fill="#c2332c" /><path d="M-13 -150 h13 V2 h-22z" fill="#000" opacity=".14" /><path d="M-20 -150 h40 v-7 h-40z" fill="#2a2018" /><rect x="-13" y="-184" width="26" height="27" fill={lit ? '#fff4c8' : '#22303a'} stroke="#2a2018" strokeWidth="2" /><path d="M-4 -184 v27 M5 -184 v27" stroke="#2a2018" /><path d="M-18 -184 L0 -204 L18 -184z" fill="#a82e2a" stroke="#2a2018" strokeWidth="2" /><path d="M-5 2 v-22 q5 -7 10 0 V2z" fill="#3a2010" /></g>
);
const Ship = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}><path d="M-52 0 H56 L42 26 H-38z" fill="#c2332c" stroke="#2a0806" strokeWidth="2" /><path d="M-50 5 H53" stroke="#fff" strokeWidth="4" /><path d="M-26 0 v-24 h40 V0z" fill="#f4eedc" stroke="#2a1410" strokeWidth="2" /><rect x="-19" y="-18" width="11" height="10" fill="#ffd860" stroke="#2a1410" /><rect x="-2" y="-18" width="11" height="10" fill="#ffd860" stroke="#2a1410" /><path d="M28 0 V-54" stroke="#2a1410" strokeWidth="3.5" /><path d="M30 -54 l22 7 l-22 7z" fill="#3a6ea8" /><circle cx="28" cy="-57" r="4" fill="#ffe08a" /><text x="4" y="20" fontSize="13" fontWeight="900" textAnchor="middle" fill="#fff" fontFamily="'Noto Sans KR',sans-serif">지수호</text></g>
);
const Svg = ({ children }) => <svg viewBox="0 0 360 780" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" style={{ position: 'absolute', inset: 0, display: 'block' }}><KitDefs />{children}</svg>;
const Ham = ({ src, x, y, w, flip, style }) => src && <g style={style}><image href={src} x={flip ? -x - w : x} y={y} width={w} height={w} transform={flip ? 'scale(-1 1)' : undefined} style={{ imageRendering: 'pixelated' }} /></g>;

export default function Finale({ hamSrc, reduce, skip, onEnd }) {
  const [s, setS] = useState(0), [f, setF] = useState(0);
  useEffect(() => { const ids = AT.slice(1).map((t, i) => setTimeout(() => setS(i + 1), (reduce ? t * 0.7 : t) * 1000)); return () => ids.forEach(clearTimeout); }, [reduce]);
  useEffect(() => { if (s >= AT.length - 1) onEnd(); }, [s, onEnd]);
  useEffect(() => { sfx(['foghorn', 'bell', 'wave', 'chime'][s]); }, [s]);
  useEffect(() => { if (reduce) return undefined; const id = setInterval(() => setF((v) => v + 1), 240); return () => clearInterval(id); }, [reduce]);
  const an = (a) => (reduce ? undefined : { animation: a }), jisu = (p) => (p ? poseSprite('햄찌', p, f, JISU) : walkSprite('햄찌', false, f % 4, null, JISU.fur));
  return (
    <Box onClick={skip ? onEnd : undefined} sx={{ position: 'absolute', inset: 0, zIndex: 46, bgcolor: '#05080e', overflow: 'hidden', cursor: skip ? 'pointer' : 'default' }}><style>{KF}</style>
      <Box key={Math.min(s, 3)} sx={{ position: 'absolute', inset: 0, animation: reduce ? undefined : 'bfIn 1s ease-out both' }}>
        {s === 0 && <Svg><rect width="360" height="780" fill="#070d1a" /><g fill="#111d30">{[[60, 120, 150], [290, 90, 160], [180, 210, 200], [330, 270, 140]].map(([x, y, r]) => <ellipse key={x} cx={x} cy={y} rx={r} ry={r * 0.22} />)}</g><g style={{ transformOrigin: '84px 306px', ...an('bfSweep 4s ease-in-out both') }}><path d="M84 296 L560 190 V430 L84 316z" fill="#ffe9a0" opacity=".5" /><path d="M84 301 L560 250 V370 L84 311z" fill="#fff8d8" opacity=".55" /></g><circle cx="84" cy="306" r="90" fill="url(#bk-warm)" /><Wave y={500} c="#143650" dur={5} reduce={reduce} /><House x={84} y={478} lit /><Wave y={560} c="#0e2a42" a={13} dur={4} reduce={reduce} /><Wave y={640} c="#091c30" a={17} dur={3} reduce={reduce} /></Svg>}
        {s === 1 && <Svg><rect width="360" height="780" fill="#0a1424" /><path d="M-40 210 L420 330 V520 L-40 260z" fill="#ffe9a0" opacity=".5" /><path d="M-40 224 L420 374 V478 L-40 246z" fill="#fff8d8" opacity=".5" /><Wave y={430} c="#1a4460" dur={5} reduce={reduce} /><g style={an('bfSail 4s ease-out both')}><g style={{ transformOrigin: '210px 450px', ...an('bfBob 2.2s ease-in-out infinite') }}><Ship x={210} y={440} s={1.7} /><Ham src={jisu('wave')} x={150} y={330} w={82} /></g></g><Wave y={486} c="#123450" a={13} dur={4} reduce={reduce} /><Wave y={590} c="#0a2136" a={18} dur={3} reduce={reduce} /></Svg>}
        {s === 2 && <Svg><defs><linearGradient id="bf-dawn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5a7ab8" /><stop offset=".5" stopColor="#ffb48a" /><stop offset="1" stopColor="#ffe6b0" /></linearGradient></defs><rect width="360" height="470" fill="url(#bf-dawn)" /><g style={an('bfSun 4s ease-out both')}><circle cx="240" cy="410" r="120" fill="#fff0b8" opacity=".4" /><circle cx="240" cy="410" r="54" fill="#fff6d8" /></g><Wave y={430} c="#4a90a8" a={5} dur={8} reduce={reduce} /><House x={62} y={438} s={0.9} /><Ship x={292} y={452} s={1.05} /><Wave y={486} c="#3a7a94" a={6} dur={7} reduce={reduce} /><path d="M0 560 H360 V780 H0z" fill="#8a6238" />{[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M0 ${560 + i * 46} H360`} stroke="#4a3018" strokeWidth="4" />)}<path d="M0 560 h360 v9 h-360z" fill="#b08450" />{[22, 338].map((x) => <g key={x}><path d={`M${x - 10} 520 h20 v64 h-20z`} fill="#5e3e20" stroke="#2a1808" strokeWidth="2" /><ellipse cx={x} cy="520" rx="10" ry="4" fill="#8a6238" stroke="#2a1808" strokeWidth="2" /></g>)}
          <ellipse cx="124" cy="676" rx="52" ry="9" fill="#2a1808" opacity=".5" /><ellipse cx="240" cy="676" rx="52" ry="9" fill="#2a1808" opacity=".5" /><Ham src={hamSrc('surprise', f)} x={64} y={560} w={120} style={an('bfL 1.6s ease-out both')} /><Ham src={jisu('hold')} x={180} y={560} w={120} flip style={an('bfR 1.6s ease-out both')} /></Svg>}
        {s >= 3 && <Svg><rect width="360" height="780" fill="#2a1a1c" /><circle cx="180" cy="400" r="330" fill="url(#bk-warm)" /><path d="M-20 560 H380 V800 H-20z" fill="#7a4e2a" /><path d="M-20 560 H380 v14 H-20z" fill="#a8743e" /><Ham src={hamSrc('cheek', f)} x={16} y={420} w={150} /><Ham src={jisu(null)} x={194} y={420} w={150} flip />
          <ellipse cx="180" cy="640" rx="112" ry="20" fill="#f4eedc" stroke="#6a5a4a" strokeWidth="2" /><path d="M100 560 q80 -20 160 6 V630 q-80 22 -160 0z" fill="#e8b878" stroke="#5a3418" strokeWidth="2" /><path d="M100 590 q80 18 160 0 v9 q-80 18 -160 0z" fill="#fff" /><path d="M98 560 q0 -22 82 -22 q82 0 82 26 q0 14 -14 12 q-8 -2 -10 10 q-3 12 -14 4 q-6 -8 -16 0 q-10 12 -20 -2 q-8 -8 -18 2 q-10 14 -22 0 q-8 -10 -18 0 q-32 8 -32 -30z" fill="#fff6f0" stroke="#c8a89a" strokeWidth="2" />{[128, 154, 232].map((x) => <g key={x}><circle cx={x} cy="548" r="9" fill="#d83a3a" stroke="#5a0c0c" /><path d={`M${x - 5} 541 l5 3 l5 -3`} stroke="#3a7a3a" strokeWidth="3" fill="none" /></g>)}<path d="M186 548 l3 -42 h10 l3 42z" fill="#8ac8e8" stroke="#2a4a5a" /><g style={{ transformOrigin: '194px 506px', ...an('bfFl .5s ease-in-out infinite') }}><path d="M194 478 q-13 17 0 28 q13 -11 0 -28z" fill="#ffb02a" /><path d="M194 488 q-6 10 0 16 q6 -6 0 -16z" fill="#fff4c8" /></g><circle cx="194" cy="494" r="60" fill="url(#bk-warm)" /></Svg>}
      </Box>
      <Line key={`t${s}`} t={['짧게, 길게. 여기 있어.', '보인다! 현하야, 보여!', '…안 도망갔네.', '좀 젖었는데, 초는 켜지더라.'][Math.min(s, 3)]} reduce={reduce} />
    </Box>
  );
}
const Line = ({ t, reduce }) => <Box sx={{ position: 'absolute', left: '8%', right: '8%', top: '9%', textAlign: 'center', fontFamily: "'Noto Serif KR',serif", fontWeight: 700, fontSize: '1.25rem', color: '#fff6e0', textShadow: '0 2px 8px #000, 0 0 3px #000', wordBreak: 'keep-all', animation: reduce ? undefined : 'bfIn 1s ease-out .5s both' }}>{t}</Box>;

// 크레딧 뒤: 아침 바다. 헬멧이 가끔 떠오른다
export function SeaBg() {
  return (
    <Box sx={{ position: 'absolute', inset: 0, pointerEvents: 'none', opacity: 0.45 }}><style>{KF}</style>
      <Svg><rect width="360" height="780" fill="#0e1a2a" /><circle cx="80" cy="330" r="110" fill="url(#bk-warm)" /><Wave y={520} c="#1a4058" a={6} dur={9} /><House x={80} y={500} lit /><g style={{ animation: 'bfHelm 14s ease-in-out infinite' }}><svg x="222" y="560" width="84" height="84" viewBox="14 8 72 72"><Helmet id="bfh" /></svg></g><Wave y={620} c="#12304a" a={8} dur={8} /><Wave y={700} c="#0c2236" a={10} dur={7} /></Svg></Box>
  );
}
