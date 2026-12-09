// 장소(텃밭·꽃밭·목장·주방) 햄찌 프레임 시계(2026-12-09) — 걷는 중이면 140ms 걷기 프레임, 몸짓 중이면 그 몸짓의 간격(POSES[pose].ms)
import { useEffect, useState } from 'react';
import { POSES } from '../lib/pixelSprites';

export default function useActFrame(walking, pose, reduce = false) {
  const [frame, setFrame] = useState(0);
  const ms = walking ? 140 : pose && POSES[pose] ? POSES[pose].ms : 0;
  useEffect(() => {
    if (!ms || reduce) return undefined;
    const id = setInterval(() => setFrame((f) => (f + 1) % 12), ms);   // 12 = 2·3·4의 공배수(몸짓 프레임 수로 나눠 씀)
    return () => clearInterval(id);
  }, [ms, reduce]);
  return frame;
}
