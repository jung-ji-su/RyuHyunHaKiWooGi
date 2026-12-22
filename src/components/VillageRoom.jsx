import { useEffect, useMemo, useRef } from 'react';
import { Box } from '@mui/material';
import { SkyArt } from './VillageDecor';
import { lightingOf } from '../lib/daylight';
import { roomGeometry, windowBox, paintRoom, paintSwatch } from '../lib/roomArt';

// 미니룸(2026-12-07) — 싸이월드 미니룸처럼 벽 두 면이 가운데 모서리에서 만나고 마루가 비스듬히 보이는 방. 도트 그림.
// 방(벽지·바닥 전체·문·액자·창문·걸레받이·울타리)은 저해상도 캔버스 한 장에 점 단위로 칠하고(lib/roomArt.js) CSS 크기로 키운다(pixelated).
// transform 없음(iPhone에서 transform이 빠지던 전례). 창 유리는 투명하게 비워 두고 그 뒤에 산 배경(SkyArt)을 깐다 → 창밖 풍경.
// 벽지·바닥·문은 상점에서 사서 바꾼다(기본은 낡은 것).


export default function VillageRoom({ W, H, room, bg = 'day', tod = 'day', wall = 'worn', floor = 'worn', door = 'worn', fence = false, noPic = false, frameRight = false, zoom = 1 }) {
  const ref = useRef(null);
  const g = useMemo(() => (W && H && room ? roomGeometry(W, H, room, frameRight, zoom) : null), [W, H, room, frameRight, zoom]);
  useEffect(() => {
    const cv = ref.current; if (!cv || !g) return;
    const ctx = cv.getContext('2d'); if (!ctx) return;
    const img = ctx.createImageData(g.w, g.h);
    paintRoom(img, g, { wall, floor, door, noPic }, fence, lightingOf(tod).beam);
    ctx.putImageData(img, 0, 0);
  }, [g, wall, floor, door, fence, noPic, tod]);
  if (!g) return null;
  const wb = windowBox(g);
  return (
    <Box aria-hidden="true" className="hv-room" sx={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden' }}>
      {/* 창밖 풍경 = 산 배경. 캔버스의 유리 자리가 투명이라 이게 보인다 */}
      <Box sx={{ position: 'absolute', left: wb.left, top: wb.top, width: wb.width, height: wb.height, overflow: 'hidden' }}>
        {/* 폰을 기울이면 풍경이 살짝 움직인다(--hv-tx/--hv-ty, 장식용 transform — 빠져도 제자리 풍경일 뿐). 움직여도 빈틈이 안 보이게 사방 8px 크게 */}
        <Box sx={{ position: 'absolute', inset: -8, transform: 'translate(calc(var(--hv-tx, 0) * 1px), calc(var(--hv-ty, 0) * 1px))' }}>
          <SkyArt id={bg} tod={tod} />{/* 기본(day)도 시간대 하늘 — 아침·낮·저녁·밤 */}
        </Box>
      </Box>
      <canvas ref={ref} width={g.w} height={g.h} className="hv-room-cv"
        style={{ position: 'absolute', left: 0, top: 0, width: g.w * g.px, height: g.h * g.px, display: 'block', imageRendering: 'pixelated' }} />
    </Box>
  );
}

// 상점 미리보기 — 벽지·바닥·문 무늬를 작은 도트 칸에(kind: 'wall' | 'floor' | 'door')
export function RoomSwatch({ kind, id, w = 28, h = 26 }) {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current, ctx = cv?.getContext('2d'); if (!ctx) return;
    const img = ctx.createImageData(w, h);
    paintSwatch(img, kind, id);
    ctx.putImageData(img, 0, 0);
  }, [kind, id, w, h]);
  return <canvas ref={ref} width={w} height={h} className="hv-room-cv" style={{ width: w * 2, height: h * 2, display: 'block', imageRendering: 'pixelated', borderRadius: 10 }} />;
}
