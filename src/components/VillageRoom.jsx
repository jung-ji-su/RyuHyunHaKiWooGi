import { useEffect, useMemo, useRef } from 'react';
import { Box } from '@mui/material';
import { SkyArt } from './VillageDecor';
import { PX, roomGeometry, windowBox, paintRoom, paintSwatch } from '../lib/roomArt';

// 미니룸(2026-12-07) — 싸이월드 미니룸처럼 벽 두 면이 가운데 모서리에서 만나고 마루가 비스듬히 보이는 방. 도트 그림.
// 방(벽지·바닥 전체·문·액자·창문·걸레받이·울타리)은 저해상도 캔버스 한 장에 점 단위로 칠하고(lib/roomArt.js) CSS 크기로 키운다(pixelated).
// transform 없음(iPhone에서 transform이 빠지던 전례). 창 유리는 투명하게 비워 두고 그 뒤에 산 배경(SkyArt)을 깐다 → 창밖 풍경.
// 벽지·바닥·문은 상점에서 사서 바꾼다(기본은 낡은 것).

const DAY_SKY = { position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #8EC9F2 0%, #CFEAFB 100%)' };

export default function VillageRoom({ W, H, room, bg = 'day', wall = 'worn', floor = 'worn', door = 'worn', fence = false, noPic = false }) {
  const ref = useRef(null);
  const g = useMemo(() => (W && H && room ? roomGeometry(W, H, room) : null), [W, H, room]);
  useEffect(() => {
    const cv = ref.current; if (!cv || !g) return;
    const ctx = cv.getContext('2d'); if (!ctx) return;
    const img = ctx.createImageData(g.w, g.h);
    paintRoom(img, g, { wall, floor, door, noPic }, fence);
    ctx.putImageData(img, 0, 0);
  }, [g, wall, floor, door, fence, noPic]);
  if (!g) return null;
  const wb = windowBox(g);
  return (
    <Box aria-hidden="true" className="hv-room" sx={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden' }}>
      {/* 창밖 풍경 = 산 배경. 캔버스의 유리 자리가 투명이라 이게 보인다 */}
      <Box sx={{ position: 'absolute', left: wb.left, top: wb.top, width: wb.width, height: wb.height, overflow: 'hidden' }}>
        {bg === 'day' ? <Box sx={DAY_SKY}><Box className="hv-cloud" sx={{ position: 'absolute', left: '18%', top: '28%', width: '46%', height: 10, borderRadius: 6, opacity: 0.9 }} /></Box> : <SkyArt id={bg} />}
      </Box>
      <canvas ref={ref} width={g.w} height={g.h} className="hv-room-cv"
        style={{ position: 'absolute', left: 0, top: 0, width: g.w * PX, height: g.h * PX, display: 'block', imageRendering: 'pixelated' }} />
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
