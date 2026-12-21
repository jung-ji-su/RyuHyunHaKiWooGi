// 오스테리아 '속은 결말'(2026-12-21, 사용자 결정) — 마지막 문을 열면 밖이 아니라 셰프 유령. 크레딧 전에 한 번 보여 준다.
// ① 문 너머 하얀 빛 → ② 빛 속에 셰프 유령 "아직 식사가 안 끝났습니다." → ③ 식탁: 포크로 트러플 파스타, 숟가락으로 멜란자네를 억지로 →
// ④ 빈 접시 두 개, 현하 "…맛이 없어" → 옆으로 털썩 → 암전. 피 없음, 접시·소스·김만.
// 처음 볼 땐 끝까지, 다시 볼 땐 누르면 넘어간다. 움직임 줄이기면 장면만 차례로(움직임 없음). 위치는 %·px(transform: scale로 자리 잡지 않음).
import { useEffect, useState } from 'react';
import { Box } from '@mui/material';
import { Chef, Dish } from './art';
import { sfx } from '../fx';

const KF = {
  '@keyframes osfWhite': { '0%': { opacity: 0 }, '35%': { opacity: 1 }, '100%': { opacity: 1 } },
  '@keyframes osfRise': { '0%': { opacity: 0, transform: 'translateY(8%)' }, '100%': { opacity: 1, transform: 'translateY(0)' } },
  '@keyframes osfIn': { from: { opacity: 0 }, to: { opacity: 1 } },
  '@keyframes osfFork': { '0%,100%': { transform: 'rotate(0deg)' }, '45%,60%': { transform: 'rotate(-34deg)' } },
  '@keyframes osfChew': { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(2px)' } },
  '@keyframes osfFall': { '0%': { transform: 'rotate(0deg)' }, '70%': { transform: 'rotate(96deg)' }, '85%': { transform: 'rotate(86deg)' }, '100%': { transform: 'rotate(90deg)' } },
  '@keyframes osfSweat': { '0%': { transform: 'translateY(0)', opacity: 1 }, '100%': { transform: 'translateY(14px)', opacity: 0 } },
};
// 장면 시각(초) — 마지막이 끝
const AT = [0, 2.4, 5.2, 7.6, 10.2, 13.2];

export default function Finale({ hamSrc, reduce, skip, onEnd }) {
  const [s, setS] = useState(0);
  const [f, setF] = useState(0);
  useEffect(() => {
    const ids = AT.slice(1).map((t, i) => setTimeout(() => setS(i + 1), (reduce ? t * 0.6 : t) * 1000));
    return () => ids.forEach(clearTimeout);
  }, [reduce]);
  useEffect(() => { if (s >= AT.length - 1) onEnd(); }, [s, onEnd]);
  useEffect(() => {
    if (s === 2 || s === 3) sfx('munch');
    if (s === 1) sfx('doom');
    if (s === 4) setTimeout(() => sfx('thud'), 900);
  }, [s]);
  useEffect(() => { if (reduce) return undefined; const id = setInterval(() => setF((v) => v + 1), 260); return () => clearInterval(id); }, [reduce]);
  const eating = s === 2 || s === 3;
  const ham = hamSrc(s >= 4 ? 'lie' : eating ? 'cheek' : s === 1 ? 'surprise' : 'surprise', f);
  return (
    <Box onClick={skip ? onEnd : undefined} sx={{ ...KF, position: 'absolute', inset: 0, zIndex: 46, bgcolor: '#000', overflow: 'hidden', cursor: skip ? 'pointer' : 'default' }}>
      {/* ① 하얀 빛 */}
      {s === 0 && <Box sx={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 50% 45%, #fffef6 0%, #fff4d8 40%, #c8b48a 100%)', animation: reduce ? undefined : 'osfWhite 2.4s ease-out both' }} />}
      {/* ② 빛 속 셰프 */}
      {s === 1 && (
        <Box sx={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 50% 40%, #f6efe0 0%, #b8ac94 45%, #1a1410 100%)' }}>
          <Box sx={{ position: 'absolute', left: '50%', top: '14%', width: '56%', height: '72%', ml: '-28%', animation: reduce ? undefined : 'osfRise 2.6s ease-out both' }}>
            <svg viewBox="0 0 100 200" width="100%" height="100%" style={{ display: 'block', overflow: 'visible' }}><Chef reduce={reduce} red /></svg>
          </Box>
          <Line t="아직 식사가 안 끝났습니다." top="6%" reduce={reduce} red />
        </Box>
      )}
      {/* ③ 억지로 먹이기 · ④ 빈 접시 */}
      {s >= 2 && s <= 4 && (
        <Box sx={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 50% 30%, #4a1418 0%, #1a0608 70%)', animation: reduce || s > 2 ? undefined : 'osfIn .6s ease-out both' }}>
          {/* 식탁 */}
          <Box sx={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '38%', background: 'linear-gradient(#f6f2e8, #d8d2c4)' }} />
          <Box sx={{ position: 'absolute', left: '44%', width: '12%', bottom: 0, height: '38%', bgcolor: '#a8282e' }} />
          <svg viewBox="0 0 360 120" width="100%" style={{ position: 'absolute', left: 0, bottom: '12%', display: 'block' }}>
            <Dish id="pasta" x={110} y={70} s={1.9} eaten={s >= 3} />
            <Dish id="melan" x={250} y={70} s={1.9} eaten={s >= 4} />
          </svg>
          {/* 현하 햄찌 */}
          <Box sx={{ position: 'absolute', left: '33%', bottom: '36%', width: '34%', aspectRatio: '1', transformOrigin: '50% 100%', animation: reduce ? undefined : s >= 4 ? 'osfFall 1.4s cubic-bezier(.5,0,.9,.6) .9s both' : eating ? 'osfChew .26s ease-in-out infinite' : undefined }}>
            {ham && <Box component="img" src={ham} alt="" draggable={false} sx={{ width: '100%', height: '100%', imageRendering: 'pixelated', display: 'block' }} />}
            {eating && !reduce && [0, 1].map((i) => <Box key={i} sx={{ position: 'absolute', left: i ? '82%' : '8%', top: '18%', width: 8, height: 12, borderRadius: '50% 50% 50% 50% / 60% 60% 40% 40%', bgcolor: '#9fd8ff', animation: `osfSweat 1s ease-in ${i * 0.5}s infinite` }} />)}
          </Box>
          {/* 셰프(옆에서 포크·숟가락) */}
          {s <= 3 && (
            <Box sx={{ position: 'absolute', right: '-6%', bottom: '30%', width: '46%', height: '62%' }}>
              <svg viewBox="0 0 100 200" width="100%" height="100%" style={{ display: 'block', overflow: 'visible', transform: 'scaleX(-1)' }}>
                <g style={reduce ? undefined : { transformOrigin: '74px 84px', animation: 'osfFork 1.3s ease-in-out infinite' }}><Chef reduce={reduce} /></g>
              </svg>
            </Box>
          )}
          {s === 2 && <Line t="자, 아~" top="8%" reduce={reduce} />}
          {s === 3 && <Line t="멜란자네도. 남기시면 안 됩니다." top="8%" reduce={reduce} />}
          {s === 4 && <Line t="…맛이 없어." top="10%" reduce={reduce} red big />}
        </Box>
      )}
      {/* 암전 */}
      {s >= 4 && <Box sx={{ position: 'absolute', inset: 0, bgcolor: '#000', pointerEvents: 'none', opacity: 0, animation: reduce ? undefined : 'osfIn 1.2s ease-in 2.2s both' }} />}
    </Box>
  );
}

function Line({ t, top, reduce, red, big }) {
  return (
    <Box sx={{ position: 'absolute', left: '8%', right: '8%', top, textAlign: 'center', fontFamily: "'Noto Serif KR',serif", fontWeight: 700, fontSize: big ? '1.5rem' : '1.1rem', color: red ? '#ff6a4a' : '#f6efe0', textShadow: '0 2px 8px #000', wordBreak: 'keep-all', animation: reduce ? undefined : 'osfIn .8s ease-out both' }}>{t}</Box>
  );
}

// 크레딧 뒤에 남는 것: 깨끗이 비운 접시 두 개뿐
export function PlatesBg() {
  return (
    <Box sx={{ position: 'absolute', inset: 0, pointerEvents: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'radial-gradient(ellipse at 50% 55%, #2a1410 0%, #000 70%)' }}>
      <svg viewBox="0 0 360 160" width="92%" style={{ display: 'block', opacity: 0.55 }}>
        <Dish id="pasta" x={110} y={90} s={2.2} eaten />
        <Dish id="melan" x={250} y={90} s={2.2} eaten />
      </svg>
    </Box>
  );
}
