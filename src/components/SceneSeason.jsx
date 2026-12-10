// 놀이 화면 계절 장식(2026-12-10, 1.0.267) — 날짜(KST, lib/seasonEvent)로 정해진 이벤트에 맞춰 장면 위로 작은 도트가 떨어진다.
// 크리스마스 눈송이 · 봄 벚꽃잎 · 발렌타인 하트 · 화이트데이 사탕 · 할로윈 낙엽 · 추석 단풍 · 설날 금빛 반짝이. 꽃밭(GardenDialog)·미니룸(SeasonDecor)은 따로 있다.
// 부모 장면 상자(position relative, overflow hidden) 안에 넣는다. 클릭은 통과, 움직임 줄이기면 그리지 않는다.
import { memo } from 'react';
import { Box } from '@mui/material';
import { PixCanvas as S, pixUrl } from '../lib/pixelSprites';

const BITS = {
  christmas: (s) => s.px([[2, 0], [2, 1], [0, 2], [1, 2], [2, 2], [3, 2], [4, 2], [2, 3], [2, 4]], '#ffffff').px([[1, 1], [3, 1], [1, 3], [3, 3]], '#dcecff'),
  spring: (s) => s.px([[1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [3, 1], [1, 2], [2, 2], [3, 2], [2, 3]], '#ffc2d6').px([[1, 1], [2, 2]], '#ff9ab8'),
  valentine: (s) => s.px([[0, 0], [1, 0], [3, 0], [4, 0], [0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [1, 2], [2, 2], [3, 2], [2, 3]], '#ff7aa2').set(1, 0, '#ffd0dc'),
  whiteday: (s) => s.rect(1, 1, 3, 3, '#9fd8ff').px([[0, 2], [4, 2]], '#ffffff').set(2, 2, '#ffffff'),
  halloween: (s) => s.px([[2, 0], [1, 1], [2, 1], [3, 1], [0, 2], [1, 2], [2, 2], [3, 2], [4, 2], [2, 3], [2, 4]], '#e0892e').set(2, 2, '#a85a1c'),
  chuseok: (s) => s.px([[2, 0], [0, 1], [2, 1], [4, 1], [1, 2], [2, 2], [3, 2], [2, 3], [2, 4]], '#d8574a').set(2, 2, '#a83b31'),
  seollal: (s) => s.px([[2, 0], [2, 1], [0, 2], [1, 2], [2, 2], [3, 2], [4, 2], [2, 3], [2, 4]], '#ffd84a').set(2, 2, '#fff7cf'),
};
const bitSprite = (id) => pixUrl(`ssbit:${id}`, () => { const s = new S(5, 5); BITS[id](s); return s; });
const KF = { '@keyframes ssFall': { '0%': { transform: 'translate(0,-12px) rotate(0)', opacity: 0 }, '8%': { opacity: 1 }, '50%': { transform: 'translate(calc(var(--sw) * 1px), calc(var(--h) * 0.5)) rotate(160deg)' }, '100%': { transform: 'translate(0, var(--h)) rotate(320deg)', opacity: 0.3 } } };

function SceneSeason({ season, n = 12, z = 5, reduce = false }) {
  if (!season || !BITS[season] || reduce) return null;
  const src = bitSprite(season), snow = season === 'christmas';
  return (
    <Box aria-hidden sx={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: z, '--h': '110cqh', containerType: 'size', ...KF }}>
      {Array.from({ length: n }, (_, k) => {
        const sz = (snow ? 7 : 9) + (k % 3) * 2;
        return <Box key={k} component="img" src={src} alt="" sx={{ position: 'absolute', left: `${(k * 37 + 5) % 97}%`, top: 0, width: sz, height: sz, imageRendering: 'pixelated', opacity: 0, '--sw': (k % 2 ? 1 : -1) * (14 + (k % 4) * 6), animation: `ssFall ${(snow ? 8 : 9) + (k % 4) * 1.7}s linear ${k * 0.9}s infinite` }} />;
      })}
    </Box>
  );
}
export default memo(SceneSeason);
