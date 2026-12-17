// 장소 화면(꽃밭·텃밭·목장·갈림길) 공용 박자 — 벌레 꿈틀·날개 퍼덕·동물·도우미 걸음 같은 작은 그림 프레임.
// 예전엔 박자가 장소 화면 state라 박자마다 화면 전체를 다시 그려서 햄찌 걸음이 끊겼다(2026-12-15 꽃밭, 12-16 텃밭·목장·갈림길)
// → 바뀌는 그림(TickImg)만 구독해서 다시 그린다. 간격(ms)마다 시계 하나, 구독자가 없으면 멈춘다.
import { memo, useSyncExternalStore } from 'react';
import { Box } from '@mui/material';
import useActFrame from '../hooks/useActFrame';
import { walkPoseOf, walkBackOf } from '../lib/walkDir';

const stores = new Map();
const storeOf = (ms) => {
  if (stores.has(ms)) return stores.get(ms);
  let t = 0, id = 0;
  const subs = new Set();
  const s = {
    get: () => t,
    sub: (fn) => {
      subs.add(fn);
      if (!id) id = setInterval(() => { if (document.hidden) return; t += 1; subs.forEach((f) => f()); }, ms);
      return () => { subs.delete(fn); if (!subs.size) { clearInterval(id); id = 0; } };
    },
  };
  stores.set(ms, s);
  return s;
};
const noSub = () => () => {};
const zero = () => 0;
function useTick(ms, off) {
  const s = storeOf(ms);
  return useSyncExternalStore(off ? noSub : s.sub, off ? zero : s.get);
}
// src(t) = 박자 t일 때의 그림 주소. reduce면 t = 0에 멈춤.
export function TickImg({ src, reduce, ms = 220, ...rest }) { const t = useTick(ms, reduce); return <Box component="img" src={src(t)} alt="" {...rest} />; }

// 장소 햄찌 그림 — 걷기(140ms)·몸짓 프레임은 이 그림만 다시 그린다(장소 화면 전체를 다시 그리지 않게)
export const HamImg = memo(function HamImg({ hamster, walking, pose, dir, reduce, sx }) {
  const frame = useActFrame(walking, pose, reduce);
  const url = hamster(walking ? frame % 4 : pose ? frame : null, pose ?? (walking ? walkPoseOf(dir) : null), walking && walkBackOf(dir));   // 걷는 방향대로 옆·대각선·뒷모습
  return url ? <Box component="img" src={url} alt="" sx={sx} /> : null;
});
