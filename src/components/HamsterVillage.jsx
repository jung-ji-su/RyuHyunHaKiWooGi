import { useState, useEffect, useRef, useMemo } from 'react';
import { Box, Typography } from '@mui/material';
import { keyframes } from '@mui/material/styles';
import { alpha, B } from '../lib/constants';
import { HouseArt, WheelArt, BroomArt } from './HamsterShop';
import { poopCountNow, itemOf, DEFAULT_FLOOR, DEFAULT_BG } from '../lib/hamsterEconomy';
import { SkyArt, GiftBoxArt } from './VillageDecor';
import { clampGround, lerpPos, dragTarget, isDrag } from '../lib/villageDrag';
import { DIM, SLOTS, TINT, LIT } from './villageDecorData';
import { OBJECT_ART } from './villageObjectArt';

// 햄찌 마을 — 보유한 햄찌(메인 + 입양)와 산 아이템(집·쳇바퀴)이 있는 공간. 전체 화면(/village)에서 쓴다.
// 성능: 움직임은 전부 transform/opacity. JS는 "다음 목적지"를 몇 초에 한 번 정할 뿐이고(프레임마다 도는 루프 없음),
// 이동은 CSS transition, 걷는 몸짓은 CSS keyframes가 한다. 탭이 숨겨지거나 화면 밖이면 타이머를 멈추고,
// prefers-reduced-motion이면 걸어 다니지 않고 제자리에 서 있는다.

// 레이아웃 수치는 장면 크기(W×H)에서 계산한다. fill(전체 화면)이면 넓은 공간에 맞춰 햄찌·집·바퀴를 키우고 이동 범위를 넓힌다.
const SMALL = { sz: 56, horizon: 104, yMin: 126, yMax: 174, speed: 36, scale: 1.5, house: { w: 66, h: 60, left: 14, base: 122 }, wheel: { w: 66, h: 60, right: 14, base: 122 }, fs: '0.72rem', sceneH: 202 };
function makeLayout(W, H, fill) {
  if (!fill || !W || !H) return SMALL;
  const sz = Math.round(Math.min(96, Math.max(72, W * 0.21)));        // 402px → 84
  const scale = Math.min(3, Math.max(2.2, W / 150));                  // 402px → 2.68 (집·바퀴 약 118×107)
  const w = Math.round(44 * scale), h = Math.round(40 * scale);
  const horizon = Math.round(H * 0.17);                                // 하늘은 얇게, 땅(활동 영역)을 넓게
  const base = horizon + Math.round(h * 0.55);
  const edge = Math.round(W * 0.05);
  return { sz, horizon, yMin: horizon + 20, yMax: H - 32, speed: 30, scale, house: { w, h, left: edge, base }, wheel: { w, h, right: edge, base }, fs: '0.82rem', sceneH: H, fill: true };
}

const hop = keyframes`
  0%, 100% { transform: translateY(0) rotate(-4deg); }
  50% { transform: translateY(-6px) rotate(4deg); }
`;
const run = keyframes`
  0%, 100% { transform: translateY(0) rotate(-6deg); }
  50% { transform: translateY(-3px) rotate(6deg); }
`;
const giftHop = keyframes`
  0%, 60%, 100% { transform: translateY(0) rotate(0); }
  70% { transform: translateY(-6px) rotate(-6deg); }
  80% { transform: translateY(0) rotate(5deg); }
  90% { transform: translateY(-3px) rotate(-3deg); }
`;
const PIN_MS = 60000;   // 끌어 놓은 자리에 이만큼 머문 뒤 다시 돌아다닌다
const nowMs = () => Date.now();
const poopIn = keyframes`
  0% { transform: scale(0); opacity: 0; }
  70% { transform: scale(1.15); opacity: 1; }
  100% { transform: scale(1); opacity: 1; }
`;
const sweep = keyframes`
  0%, 100% { transform: rotate(-18deg); }
  50% { transform: rotate(22deg); }
`;
const rnd = (a, b) => a + Math.random() * (b - a);
// 같은 시드면 같은 자리 — 처음 열었을 때 이미 쌓여 있던 똥의 위치(화면 비율 0~1)
const scatterPoops = (n, seed, startId = 0) => {
  let s = (Math.floor(seed) || 1) >>> 0;
  const r = () => { s = (s + 0x6d2b79f5) >>> 0; let x = s; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  return Array.from({ length: n }, (_, i) => ({ id: `q${startId + i}`, fx: r(), fy: r() }));
};

// 화면에 보이고 있고 탭이 켜져 있을 때만 true
function useSceneActive(ref) {
  const [vis, setVis] = useState(() => typeof document === 'undefined' || document.visibilityState !== 'hidden');
  const [inView, setInView] = useState(true);
  useEffect(() => {
    const onVis = () => setVis(document.visibilityState !== 'hidden');
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.05 });
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  return vis && inView;
}

function useReducedMotion() {
  const [r, setR] = useState(() => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    if (typeof matchMedia === 'undefined') return;
    const mq = matchMedia('(prefers-reduced-motion: reduce)');
    const on = () => setR(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return r;
}

// 목적지 스케줄러: id별로 {x, y, flip, mode, hidden, dur} 상태를 만든다.
function useWander({ ids, W, H, L, active, frozen, hasHouse, hasWheel, held = null, blocks = [] }) {
  const [pos, setPos] = useState({});
  const posRef = useRef({});
  useEffect(() => { posRef.current = pos; }, [pos]);   // 이동 계산이 최신 좌표를 읽도록
  const key = ids.join('|');
  const lkey = `${L.sz}|${L.yMax}|${L.house.base}`;
  const heldRef = useRef(held);
  useEffect(() => { heldRef.current = held; });
  const heldId = held?.id ?? '';
  const hx = held?.x, hy = held?.y;
  useEffect(() => {
    if (!heldId || !Number.isFinite(hx) || !Number.isFinite(hy)) return;
    setPos((p) => (p[heldId] ? { ...p, [heldId]: { ...p[heldId], x: hx, y: hy, mode: 'idle', dur: 0, hidden: false } } : p));
  }, [heldId, hx, hy]);
  const blocksRef = useRef(blocks);
  useEffect(() => { blocksRef.current = blocks; });
  const blockKey = blocks.map((b) => `${Math.round(b.cx)}:${Math.round(b.base)}`).join('|');

  useEffect(() => {
    if (!W) return;
    const maxX = Math.max(0, W - L.sz);
    const houseDoor = { x: L.house.left + L.house.w / 2 - L.sz / 2, y: L.house.base + L.house.h * 0.1 };
    const wheelSpot = { x: W - L.wheel.right - L.wheel.w / 2 - L.sz / 2, y: L.wheel.base - 0.45 * L.wheel.h + 0.56 * L.sz };
    setPos((prev) => {                       // 새로 생긴 햄찌만 임의 위치에 놓고, 기존 위치는 유지(화면 크기가 바뀌면 범위 안으로 당긴다)
      const next = {};
      ids.forEach((id, i) => {
        const p = prev[id];
        const hd = heldRef.current;
        next[id] = hd && hd.id === id && p && Number.isFinite(hd.x) && Number.isFinite(hd.y) ? { ...p, x: hd.x, y: hd.y, mode: 'idle', dur: 0, hidden: false }
          : p
          ? { ...p, x: Math.min(maxX, p.x), y: Math.min(L.yMax, Math.max(L.yMin, p.y)) }
          : { x: Math.min(maxX, Math.max(0, (maxX * (i + 1)) / (ids.length + 1) + rnd(-20, 20))), y: rnd(L.yMin, L.yMax), flip: i % 2 ? -1 : 1, mode: 'idle', hidden: false, dur: 0 };
      });
      return next;
    });
    const timers = new Set();
    let alive = true;
    const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); if (alive) fn(); }, ms); timers.add(t); };
    const upd = (id, patch) => setPos((p) => (p[id] ? { ...p, [id]: { ...p[id], ...patch } } : p));
    const wheel = { by: null };
    const tgt = {};                           // id → 가는 중인 목적지

    if (!active || frozen) {                  // 멈춤: 걷던 중이면 제자리로 서게 한다
      setPos((p) => Object.fromEntries(Object.entries(p).map(([id, v]) => [id, { ...v, mode: 'idle', dur: 0 }])));
      return () => { alive = false; timers.forEach(clearTimeout); };
    }

    const travel = (id, to, then, mode = 'walk') => {
      const from = posRef.current[id] ?? { x: to.x, y: to.y };
      const dist = Math.hypot(to.x - from.x, to.y - from.y);
      const dur = Math.max(0.8, dist / L.speed);
      tgt[id] = { x: to.x, y: to.y };
      const patch = { x: to.x, y: to.y, mode, dur, fx: from.x, fy: from.y, t0: nowMs() };
      if (to.x !== from.x) patch.flip = to.x > from.x ? 1 : -1;
      upd(id, patch);
      later(then, dur * 1000);
    };
    // 다른 햄찌의 (목적지 또는 현재) 위치에서 가장 먼 후보를 고른다 — 두 마리가 겹쳐 이름표가 가려지는 것을 줄인다
    const spot = (id) => {
      const others = ids.filter((o) => o !== id).map((o) => tgt[o] ?? posRef.current[o]).filter(Boolean);
      let best = null, bestD = -1;
      for (let k = 0; k < 8; k++) {
        const c = { x: rnd(0, maxX), y: rnd(L.yMin, L.yMax) };
        if (blocksRef.current.some((b) => Math.abs(c.x + L.sz / 2 - b.cx) < b.hw + L.sz * 0.3 && Math.abs(c.y - b.base) < 16)) continue;   // 물건 위에 서지 않게
        const d = others.length ? Math.min(...others.map((o) => Math.hypot(c.x - o.x, (c.y - o.y) * 1.6))) : 1e9;
        if (d > bestD) { best = c; bestD = d; }
      }
      return best ?? { x: rnd(0, maxX), y: rnd(L.yMin, L.yMax) };
    };
    const step = (id) => {
      const r = Math.random();
      if (hasWheel && !wheel.by && r < 0.2) {
        wheel.by = id;
        travel(id, wheelSpot, () => {
          upd(id, { mode: 'wheel', dur: 0 });
          later(() => { upd(id, { mode: 'idle' }); wheel.by = null; later(() => step(id), rnd(1500, 3000)); }, rnd(4500, 7000));
        });
      } else if (hasHouse && r < 0.32) {
        travel(id, houseDoor, () => {
          upd(id, { hidden: true, mode: 'idle', dur: 0 });
          later(() => { upd(id, { hidden: false }); later(() => step(id), rnd(1200, 2500)); }, rnd(3500, 6000));
        });
      } else {
        travel(id, spot(id), () => { upd(id, { mode: 'idle', dur: 0 }); later(() => step(id), rnd(1200, 3600)); });
      }
    };
    ids.forEach((id, i) => { if (id !== heldId) later(() => step(id), 500 + i * 900); });
    return () => { alive = false; timers.forEach(clearTimeout); if (wheel.by) wheel.by = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, W, H, lkey, active, frozen, hasHouse, hasWheel, heldId, blockKey]);

  return pos;
}

// ── 스프라이트 ──
function Egg({ crack, k }) {
  return (
    <Box aria-hidden="true" sx={{ position: 'absolute', left: '50%', bottom: 2, width: 34, height: 42, ml: '-17px', transform: `scale(${k})`, transformOrigin: '50% 100%', borderRadius: '50% 50% 48% 48% / 62% 62% 38% 38%',
      background: 'radial-gradient(circle at 35% 30%, #FFF6D6 0%, #F6DC8A 70%, #E8B800 100%)', boxShadow: 'inset 0 -3px 0 rgba(0,0,0,0.08)',
      '&::before': { content: '""', position: 'absolute', left: 8, top: 14, width: 5, height: 5, borderRadius: '50%', bgcolor: 'rgba(160,110,20,0.35)', boxShadow: '12px 8px 0 -1px rgba(160,110,20,0.3)' },
      '&::after': crack ? { content: '""', position: 'absolute', left: 6, right: 6, top: 18, height: 2, bgcolor: 'rgba(120,80,30,0.55)', transform: 'rotate(-8deg)' } : undefined }} />
  );
}
function Tomb({ k }) {
  return (
    <Box aria-hidden="true" sx={{ position: 'absolute', left: '50%', bottom: 2, width: 30, height: 40, ml: '-15px', transform: `scale(${k})`, transformOrigin: '50% 100%', borderRadius: '15px 15px 3px 3px', bgcolor: '#9AA0A6',
      boxShadow: 'inset 0 -4px 0 rgba(0,0,0,0.12)', '&::after': { content: '""', position: 'absolute', left: 13, top: 9, width: 4, height: 14, bgcolor: 'rgba(255,255,255,0.7)', boxShadow: '-5px 4px 0 rgba(255,255,255,0.7), 5px 4px 0 rgba(255,255,255,0.7)' } }} />
  );
}

function Hamster({ ent, st, size, tint, p, L, dead, egg, stage, selected, bubble, onTap, reduce, broom = false, menu = null, menuDx = 0, happy = false, drag = null, dragging = false }) {
  const SZ = L.sz, k = SZ / 56;
  const depth = (L.fill ? 0.82 : 0.86) + ((p.y - L.yMin) / Math.max(1, L.yMax - L.yMin)) * (L.fill ? 0.3 : 0.2);
  const onWheel = p.mode === 'wheel';
  const [imgFailed, setImgFailed] = useState(false);
  const anim = reduce ? undefined : happy ? `${hop} 0.4s ease-in-out 2` : p.mode === 'walk' ? `${hop} 0.38s ease-in-out infinite` : onWheel ? `${run} 0.3s ease-in-out infinite` : undefined;
  const touch = Math.max(48, SZ * 0.85);
  return (
    <Box data-hid={ent.id} onClick={(e) => { e.stopPropagation(); if (drag?.justDragged()) return; onTap(); }}
      onPointerDown={drag ? (e) => drag.down(e, ent) : undefined} onPointerMove={drag ? (e) => drag.move(e) : undefined} onPointerUp={drag ? (e) => drag.up(e) : undefined} onPointerCancel={drag ? (e) => drag.up(e) : undefined}
      role="button" tabIndex={0} aria-label={`${ent.name} 햄찌`} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onTap(); } }}
      style={{ transform: `translate3d(${p.x}px, ${p.y - SZ}px, 0)`, transition: `transform ${p.dur}s linear, opacity 0.35s ease`, opacity: p.hidden ? 0 : 1, zIndex: dragging ? 4800 : onWheel ? 4000 : menu ? 4500 : Math.round(p.y), pointerEvents: p.hidden ? 'none' : 'auto' }}
      sx={{ position: 'absolute', left: 0, top: 0, width: SZ, height: SZ, cursor: drag ? (dragging ? 'grabbing' : 'grab') : 'pointer', touchAction: drag ? 'none' : undefined, userSelect: 'none', WebkitUserSelect: 'none', WebkitTouchCallout: 'none', willChange: p.dur ? 'transform' : 'auto', WebkitTapHighlightColor: 'transparent', outline: 'none' }}>
      {/* 큰 터치 영역(44pt 이상) */}
      <Box sx={{ position: 'absolute', left: '50%', top: '50%', width: touch, height: touch, ml: `${-touch / 2}px`, mt: `${-touch / 2}px` }} />
      {!onWheel && <Box aria-hidden="true" sx={{ position: 'absolute', left: '50%', bottom: -2 * k, width: 36 * k * depth, height: 8 * k, ml: `${-18 * k * depth}px`, borderRadius: '50%', bgcolor: 'rgba(0,0,0,0.18)' }} />}
      <Box style={{ transform: `${onWheel ? `translateY(${-SZ * 0.25}px) scale(0.62)` : `scale(${depth})`} scaleX(${p.flip})`, transition: 'transform 0.3s ease' }}
        sx={{ position: 'absolute', inset: 0, transformOrigin: '50% 100%' }}>
        <Box sx={{ position: 'absolute', inset: 0, animation: anim, transformOrigin: '50% 100%' }}>
          {dead ? <Tomb k={k} /> : egg ? <Egg k={k} crack={ent.main ? st.level >= 3 : false} /> : (stage.image && !imgFailed
            ? <Box component="img" src={stage.image} alt="" draggable={false} onError={() => setImgFailed(true)}
                // 투명 컷아웃이라 마스크는 필요 없다. 그림자와 살짝 낮춘 채도로 풍경에 붙인다.
                sx={{ width: size, height: size, objectFit: 'contain', display: 'block', mx: 'auto', mt: `${SZ - size}px`, userSelect: 'none', filter: tint, pointerEvents: 'none' }} />
            : <Box component="span" sx={{ display: 'block', textAlign: 'center', fontSize: size * 0.9, lineHeight: 1 }}>{stage.emoji}</Box>)}
          {broom && (
            <Box aria-hidden="true" sx={{ position: 'absolute', left: '56%', bottom: 0, transform: `scale(${k * 0.9})`, transformOrigin: '0 100%' }}>
              <Box sx={{ transformOrigin: '50% 100%', animation: p.mode === 'sweep' && !reduce ? `${sweep} 0.45s ease-in-out infinite` : undefined }}><BroomArt /></Box>
            </Box>
          )}
        </Box>
      </Box>
      {/* 이름표 */}
      <Box aria-hidden="true" sx={{ position: 'absolute', left: '50%', top: SZ + 3, transform: 'translateX(-50%)', px: '7px', borderRadius: '999px', whiteSpace: 'nowrap',
        bgcolor: selected ? stage.color : alpha(B.cream, 'dd'), border: `1px solid ${alpha(stage.color, '66')}` }}>
        <Typography sx={{ fontSize: L.fs, lineHeight: L.fill ? '18px' : '15px', fontFamily: "'Noto Sans KR',sans-serif", fontWeight: 700, color: selected ? '#fff' : B.dark }}>{ent.name}</Typography>
      </Box>
      {menu && (
        <Box role="menu" aria-label="돌보기" onClick={(e) => e.stopPropagation()} sx={{ position: 'absolute', left: SZ / 2 + menuDx, bottom: SZ + 6, transform: 'translateX(-50%)', width: 196, zIndex: 950, p: '6px', borderRadius: '14px', cursor: 'default',
          bgcolor: B.cream, border: `1.5px solid ${stage.color}`, boxShadow: '0 4px 14px rgba(0,0,0,0.22)', '&::after': { content: '""', position: 'absolute', left: '50%', ml: `${-menuDx - 6}px`, bottom: -7, width: 12, height: 12, bgcolor: B.cream, borderRight: `1.5px solid ${stage.color}`, borderBottom: `1.5px solid ${stage.color}`, transform: 'rotate(45deg)' } }}>
          {menu}
        </Box>
      )}
      {bubble && (
        <Box role="status" sx={{ position: 'absolute', left: '50%', bottom: SZ + 2, transform: 'translateX(-50%)', px: '8px', py: '3px', borderRadius: '10px', whiteSpace: 'nowrap', zIndex: 900,
          bgcolor: B.cream, border: `1.5px solid ${stage.color}`, boxShadow: '0 2px 6px rgba(0,0,0,0.15)' }}>
          <Typography sx={{ fontSize: L.fs, lineHeight: 1.3, fontFamily: "'Noto Sans KR',sans-serif", fontWeight: 700, color: B.dark }}>{bubble}</Typography>
        </Box>
      )}
    </Box>
  );
}

// 똥 — 이모지 대신 CSS로 그린 세 겹 소용돌이
function Poop({ x, y, k, z, onTap }) {
  const w = 24 * k, h = 20 * k;
  return (
    <Box aria-hidden={onTap ? undefined : 'true'} role={onTap ? 'button' : undefined} aria-label={onTap ? '똥 치우기' : undefined} onClick={onTap ? (e) => { e.stopPropagation(); onTap(); } : undefined}
      style={{ transform: `translate3d(${x}px, ${y - h}px, 0)`, zIndex: z }} sx={{ position: 'absolute', left: 0, top: 0, width: w, height: h, pointerEvents: onTap ? 'auto' : 'none', cursor: onTap ? 'pointer' : 'default', WebkitTapHighlightColor: 'transparent',
      '&::before': onTap ? { content: '""', position: 'absolute', left: '50%', top: '50%', width: 44, height: 44, ml: '-22px', mt: '-22px' } : undefined }}>
      <Box sx={{ position: 'absolute', inset: 0, animation: `${poopIn} 0.35s ease-out`, transformOrigin: '50% 100%', '@media (prefers-reduced-motion: reduce)': { animation: 'none' } }}>
        <Box sx={{ position: 'absolute', left: 0, bottom: 0, width: w, height: 9 * k, borderRadius: '50%', bgcolor: '#76461F', boxShadow: 'inset 0 -2px 0 rgba(0,0,0,0.22), 0 1px 2px rgba(0,0,0,0.25)' }} />
        <Box sx={{ position: 'absolute', left: 4 * k, bottom: 6 * k, width: 16 * k, height: 8 * k, borderRadius: '50%', bgcolor: '#8A5428', boxShadow: 'inset 0 -2px 0 rgba(0,0,0,0.18)' }} />
        <Box sx={{ position: 'absolute', left: 8 * k, bottom: 11 * k, width: 9 * k, height: 8 * k, borderRadius: '50% 50% 45% 45%', bgcolor: '#9B6330', boxShadow: 'inset 0 -2px 0 rgba(0,0,0,0.15)' }} />
        <Box sx={{ position: 'absolute', left: 6 * k, bottom: 8 * k, width: 4 * k, height: 2 * k, borderRadius: '50%', bgcolor: 'rgba(255,255,255,0.35)' }} />
      </Box>
    </Box>
  );
}

// 하늘의 구름(정적) — 넓은 하늘이 휑하지 않게
function Cloud({ left, top, s }) {
  return (
    <Box aria-hidden="true" className="hv-cloud" sx={{ position: 'absolute', left, top, width: 70 * s, height: 20 * s, borderRadius: '999px',
      '&::before': { content: '""', position: 'absolute', left: 12 * s, top: -11 * s, width: 28 * s, height: 28 * s, borderRadius: '50%', background: 'inherit' },
      '&::after': { content: '""', position: 'absolute', left: 34 * s, top: -7 * s, width: 22 * s, height: 22 * s, borderRadius: '50%', background: 'inherit' } }} />
  );
}

// ── 마을 ──
// main: 햄찌 데이터(stage/level/isDead/weight), stage: STAGES[...], pets: 입양한 햄찌 [{id,name}] — 레벨·단계는 메인을 그대로 따른다.
// fill: 부모(전체 화면 영역)를 가득 채움. readOnly: 구경 모드(조작 없이 말풍선만). visiting: 구경 중 표시(점선 테두리).
// care: 내 마을에서만 주는 돌봄 정보 {data, canInteract, feedsLeft, snackLeft, cardPoop, onAction(action, opts)}. 보상·한도 계산은 전혀 없고 전부 onAction(공용 handleAction)으로 위임한다. 구경 모드는 null.
// poop: 저장된 마을 똥 {n, at}. onPoopChange: 청소부가 하나 치울 때 새 값을 저장하는 콜백(내 마을만 — 구경 모드는 null이라 화면에서만 지운다).
export default function HamsterVillage({ userName, main, stage, owned, pets, fill = false, readOnly = false, visiting = false, poop = null, onPoopChange = null, care = null, look = null, gifts = [], onGift = null }) {
  const ref = useRef(null);
  const [size, setSize] = useState({ W: 0, H: 0 });
  const [bubble, setBubble] = useState(null);       // { id, text }
  const [menu, setMenu] = useState(false);          // 내 햄찌 돌봄 메뉴
  const [held, setHeld] = useState(null);          // 메뉴가 열려 있는 동안 제자리에 세운 좌표 {id,x,y}
  const [fb, setFb] = useState(null);               // 메뉴 위 잠깐 피드백 {text, key}
  const [happy, setHappy] = useState(0);
  const active = useSceneActive(ref);
  const reduce = useReducedMotion();
  const dead = !!main.isDead || main.health <= 0;
  const egg = main.stage === 0;
  const hasHouse = owned.includes('house'), hasWheel = owned.includes('wheel');
  const ents = [{ id: 'main', name: userName, main: true }, ...pets.map((p) => ({ id: p.id, name: p.name }))];
  const ids = ents.map((e) => e.id);
  const { W, H } = size;
  const L = useMemo(() => makeLayout(W, H, fill), [W, H, fill]);
  // 꾸미기: 바닥/배경은 하나, 물건은 산 것 중 치워 두지 않은 것이 칸(SLOTS)에 자동으로 놓인다. 구경 모드는 상대의 look/owned가 그대로 온다.
  const floor = look?.floor ?? DEFAULT_FLOOR, bgId = look?.bg ?? DEFAULT_BG;
  const placed = owned.filter((id) => itemOf(id)?.slot && !(look?.off ?? []).includes(id));
  const unit = Math.min(1.3, Math.max(0.8, W / 402));
  const slotAt = (id) => { const sp = SLOTS[id], G = Math.max(1, H - L.horizon); return { cx: sp.cx * W, base: sp.row === 'back' ? L.house.base : L.horizon + sp.row * G }; };
  const blocks = fill && W ? placed.filter((id) => SLOTS[id]).map((id) => ({ ...slotAt(id), hw: (DIM[id][0] * unit) / 2 })) : [];
  const pos = useWander({ ids, W, H: fill ? H : 0, L, active: active && !reduce, frozen: dead, hasHouse, hasWheel, held, blocks });

  // ── 똥 + 청소부 ──
  const hamsters = ents.length;
  const hasCleaner = owned.includes('cleaner');
  const vpRef = useRef(poop);
  const idSeq = useRef(1000);
  const [list, setList] = useState(() => scatterPoops(poopCountNow(poop, Date.now(), 1 + pets.length, owned.includes('cleaner')), poop?.at ?? 1));
  const lastT = useRef(list.length);                   // 마지막으로 반영한 "시간으로 계산한 개수"
  const listRef = useRef(list);
  const ctx = useRef({});
  const [cl, setCl] = useState(null);                  // 청소부 {x,y,flip,mode,dur}
  const clRef = useRef(null);
  const rmRef = useRef(null);
  const canCare = !!care && !readOnly;
  useEffect(() => {                                    // 최신 값을 타이머 콜백들이 읽도록
    listRef.current = list; clRef.current = cl;
    ctx.current = { hamsters, hasCleaner, W, L, pos, reduce, readOnly, onPoopChange };
  });

  // 시간이 흘러 새 똥이 생기면(마을을 보고 있는 동안) 20초마다 확인해 햄찌 근처에 하나 떨어뜨린다
  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => {
      const c = ctx.current, target = poopCountNow(vpRef.current, Date.now(), c.hamsters, c.hasCleaner);
      if (target > lastT.current) {
        const add = target - lastT.current, keys = Object.keys(c.pos), seed0 = idSeq.current;
        idSeq.current += add;
        setList((prev) => [...prev, ...Array.from({ length: add }, (_, i) => {
          const p = c.pos[keys[Math.floor(Math.random() * keys.length)]];
          const fx = p && c.W > c.L.sz ? Math.min(1, Math.max(0, p.x / (c.W - c.L.sz))) : Math.random();
          const fy = p ? Math.min(1, Math.max(0, (p.y - c.L.yMin) / Math.max(1, c.L.yMax - c.L.yMin))) : Math.random();
          return { id: `q${seed0 + i}`, fx, fy };
        })]);
      }
      lastT.current = target;
    }, 20000);
    return () => clearInterval(timer);
  }, [active]);

  useEffect(() => { rmRef.current = (id) => {          // 청소부가 똥 하나를 치웠다 — 보상 없음
    if (!listRef.current.some((p) => p.id === id)) return;   // 청소부와 손님이 같은 똥을 동시에 치워도 한 번만
    const len = listRef.current.length;
    listRef.current = listRef.current.filter((p) => p.id !== id);
    setList((prev) => prev.filter((p) => p.id !== id));
    const c = ctx.current;
    if (c.readOnly || !c.onPoopChange) return;         // 구경 모드: 화면에서만 지우고 저장하지 않는다
    const nv = { n: Math.max(0, len - 1), at: Date.now() };
    vpRef.current = nv; lastT.current = nv.n;
    c.onPoopChange(nv);
  }; }, []);

  // 청소부: 똥이 있으면 가장 가까운 것으로 걸어가 쓸고, 없으면 마을을 느긋하게 돌아다닌다
  useEffect(() => {
    if (!hasCleaner || !W || !active) return;
    let alive = true;
    const timers = new Set();
    const later = (fn, ms) => { const tm = setTimeout(() => { timers.delete(tm); if (alive) fn(); }, ms); timers.add(tm); };
    const Lc = ctx.current.L;
    const spotOf = (p) => ({ x: Math.max(0, Math.min(W - Lc.sz, p.fx * (W - Lc.sz) - Lc.sz * 0.3)), y: Lc.yMin + p.fy * (Lc.yMax - Lc.yMin) });
    const go = (to, then) => {
      const from = clRef.current ?? to;
      const dist = Math.hypot(to.x - from.x, to.y - from.y);
      const dur = ctx.current.reduce ? 0 : Math.max(0.8, dist / (Lc.speed * 1.1));
      setCl((c) => ({ ...(c ?? {}), x: to.x, y: to.y, flip: to.x === from.x ? (c?.flip ?? 1) : to.x > from.x ? 1 : -1, mode: dur ? 'walk' : 'idle', dur }));
      later(then, Math.max(300, dur * 1000));
    };
    const loop = () => {
      const lst = listRef.current;
      if (lst.length) {
        const cur = clRef.current ?? { x: W / 2, y: Lc.yMax };
        let best = lst[0], bd = Infinity;
        for (const p of lst) { const s = spotOf(p), d = Math.hypot(s.x - cur.x, s.y - cur.y); if (d < bd) { bd = d; best = p; } }
        go(spotOf(best), () => {
          setCl((c) => c && { ...c, mode: 'sweep', dur: 0 });
          later(() => { rmRef.current(best.id); setCl((c) => c && { ...c, mode: 'idle' }); later(loop, 700); }, 1000);
        });
      } else {
        go({ x: rnd(0, W - Lc.sz), y: rnd(Lc.yMin, Lc.yMax) }, () => { setCl((c) => c && { ...c, mode: 'idle', dur: 0 }); later(loop, rnd(3000, 6000)); });
      }
    };
    later(() => { setCl((c) => c ?? { x: W - Lc.sz * 1.6, y: Lc.yMax, flip: -1, mode: 'idle', dur: 0 }); later(loop, 600); }, 300);
    return () => { alive = false; timers.forEach(clearTimeout); };
  }, [hasCleaner, W, H, active]);

  useEffect(() => {
    const el = ref.current; if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ W: Math.round(e.contentRect.width), H: Math.round(e.contentRect.height) }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => { if (!bubble) return; const t = setTimeout(() => setBubble(null), 2200); return () => clearTimeout(t); }, [bubble]);

  const closeMenu = () => { setMenu(false); setHeld(null); setFb(null); };

  // ── 햄찌 끌어서 옮기기(터치/마우스) ──
  // 누르는 순간 지금 보이는 자리에 세우고(걷던 중이어도 목적지로 튀지 않게), 8px 넘게 움직이면 드래그 — 손가락을 따라가고 놓은 자리에 고정된다.
  // 거의 안 움직이고 떼면 탭(기존 동작: 돌보기 메뉴/말풍선). 고정은 메뉴가 없으면 PIN_MS 뒤에 풀려 다시 돌아다닌다.
  const dragRef = useRef(null);
  const lastDragEnd = useRef(0);
  // 좌표 계산은 전부 lib/villageDrag.js(순수 함수, 단위 테스트 있음). DOM(getBoundingClientRect 등)은 읽지 않는다.
  const bounds = { maxX: Math.max(0, W - L.sz), yMin: L.yMin, yMax: L.yMax };
  const curPos = (id) => {   // 지금 보이는 자리 = 저장된 걷기 정보에서 계산, 땅 안으로 가둠
    const p = pos[id]; if (!p) return { x: 0, y: L.yMin };
    const v = lerpPos(p, nowMs());
    return clampGround(v.x, v.y, bounds, { x: p.x, y: p.y });
  };
  const drag = canCare && !dead ? {
    justDragged: () => nowMs() - lastDragEnd.current < 350,
    down: (e, ent) => {
      if (e.button > 0 || pos[ent.id]?.mode === 'wheel' || pos[ent.id]?.hidden) return;
      const v = curPos(ent.id);
      dragRef.current = { id: ent.id, sx: e.clientX, sy: e.clientY, ox: v.x, oy: v.y, moved: false };
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* 지원 안 함 */ }
      if (!menu) setHeld({ id: ent.id, x: v.x, y: v.y });   // 눌린 순간 제자리에 세운다
    },
    move: (e) => {
      const d = dragRef.current; if (!d) return;
      if (!d.moved) { if (!isDrag({ x: d.sx, y: d.sy }, e.clientX, e.clientY)) return; d.moved = true; setMenu(false); setFb(null); setBubble(null); }
      const c = dragTarget({ x: d.ox, y: d.oy }, { x: d.sx, y: d.sy }, e.clientX, e.clientY, bounds);
      setHeld({ id: d.id, x: c.x, y: c.y, drag: true });
    },
    up: (e) => {
      const d = dragRef.current; dragRef.current = null; if (!d) return;
      try { e.currentTarget.releasePointerCapture(e.pointerId); } catch { /* 이미 해제 */ }
      if (d.moved) { lastDragEnd.current = nowMs(); setHeld((h) => (h ? { id: h.id, x: h.x, y: h.y } : h)); }   // 놓은 자리에 고정
      else if (!menu && !(d.id === 'main' && canCare)) setHeld(null);                                           // 펫 탭: 고정 안 함(말풍선만)
    },
  } : null;
  useEffect(() => {   // 메뉴 없이 고정만 된 경우(드래그로 옮긴 뒤) 일정 시간 뒤에 풀어 준다
    if (!held || menu || dragRef.current) return;
    const t = setTimeout(() => setHeld(null), PIN_MS);
    return () => clearTimeout(t);
  }, [held, menu]);
  useEffect(() => { if (!menu) return; const t = setTimeout(() => { setMenu(false); setHeld(null); setFb(null); }, 9000); return () => clearTimeout(t); }, [menu, fb]);   // 만지지 않으면 닫힌다(조작이 있으면 다시 센다)
  useEffect(() => { if (!fb) return; const t = setTimeout(() => setFb(null), 1400); return () => clearTimeout(t); }, [fb]);
  const tap = (ent) => {
    const base = `${ent.name} · Lv.${main.level} ${stage.name}`;
    if (ent.main && canCare && !dead) {
      if (menu) { closeMenu(); return; }
      if (pos.main?.mode === 'wheel') { setBubble({ id: ent.id, text: '쳇바퀴 타는 중!' }); return; }
      const v = held?.id === 'main' ? clampGround(held.x, held.y, bounds, curPos('main')) : curPos('main');   // 누른 순간 세운 자리(또는 지금 보이는 자리) 그대로 — 목적지로 튀지 않게
      setBubble(null); setHeld({ id: 'main', x: v.x, y: v.y }); setMenu(true);
      return;
    }
    setBubble({ id: ent.id, text: dead && ent.main ? '떠났어요…' : base });
  };
  const doCare = (a) => {
    if (!canCare) return;
    care.onAction(a);
    setHappy((n) => n + 1);
    setFb({ text: { interact: '기분 좋아요! 💗', feed: '냠냠! 🍚', snack: '맛있다! 🍪' }[a], key: happy + 1 });
  };
  const cleanCard = () => { if (canCare) care.onAction('cleanPoop', { scope: 'card' }); };
  const cleanVillage = (id) => { if (canCare) rmRef.current(id); };
  const cleanAll = () => { if (canCare) [...listRef.current].forEach((p) => rmRef.current(p.id)); };   // 하나씩 치우는 것과 같은 경로 — 무보상, 저장은 매번 최신 개수로
  const mainSize = main.weight >= 70 ? L.sz + 6 : L.sz;
  const menuNode = menu && canCare ? (() => {
    const mkBtn = (key, emoji, label, ok, color) => (
      <Box component="button" type="button" key={key} disabled={!ok} onClick={() => doCare(key)}
        sx={{ flex: 1, minHeight: 48, p: '2px', border: `1.5px solid ${ok ? alpha(color, '66') : alpha(B.dark, '14')}`, borderRadius: '10px', cursor: ok ? 'pointer' : 'default', font: 'inherit',
          bgcolor: ok ? alpha(color, '14') : 'transparent', color: ok ? B.dark : alpha(B.dark, '55'), display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '1px',
          WebkitTapHighlightColor: 'transparent', '&:active': ok ? { transform: 'scale(0.94)' } : undefined }}>
        <Box component="span" sx={{ fontSize: '1.15rem', lineHeight: 1, opacity: ok ? 1 : 0.45 }}>{emoji}</Box>
        <Typography component="span" sx={{ fontSize: '0.68rem', lineHeight: 1.2, fontWeight: 700, fontFamily: "'Noto Sans KR',sans-serif", color: 'inherit', whiteSpace: 'nowrap' }}>{label}</Typography>
      </Box>
    );
    const d = care.data;
    return (
      <>
        <Typography key={fb?.key ?? 'st'} sx={{ textAlign: 'center', fontSize: '0.7rem', lineHeight: 1.3, mb: '4px', fontFamily: "'Noto Sans KR',sans-serif", fontWeight: 700, color: fb ? stage.color : alpha(B.dark, '99') }}>
          {fb ? fb.text : `포만 ${Math.round(d.hunger)} · 애정 ${Math.round(d.love)} · 건강 ${Math.round(d.health)}`}
        </Typography>
        <Box sx={{ display: 'flex', gap: '4px' }}>
          {stage.btnLabel && mkBtn('interact', stage.btnEmoji, care.canInteract ? '쓰다듬기' : '쓰다듬기 ✓', care.canInteract, stage.color)}
          {mkBtn('feed', '🍚', `밥 ${Math.max(0, care.feedsLeft)}`, care.feedsLeft > 0, '#FF9A3C')}
          {mkBtn('snack', '🍪', `간식 ${Math.max(0, care.snackLeft)}${d.weight >= 90 ? '⚠' : ''}`, care.snackLeft > 0, '#FF6B9D')}
        </Box>
      </>
    );
  })() : null;
  const menuDx = (() => {   // 메뉴가 화면 밖으로 나가지 않게 가로로 밀어 준다
    const p = held?.id === 'main' ? held : pos.main; if (!p || !W) return 0;
    const half = 98, c = p.x + L.sz / 2;
    return Math.max(half + 6, Math.min(W - half - 6, c)) - c;
  })();
  const r = L.scale / 1.5;      // 집 그림 위 눈 모자 등을 확대 비율에 맞춘다

  return (
    <Box ref={ref} onClick={menu ? closeMenu : undefined} aria-label={visiting ? `${userName}의 햄찌 마을 (구경 중)` : '햄찌 마을'} sx={{
      position: 'relative', height: fill ? '100%' : L.sceneH, borderRadius: fill ? 0 : '14px', overflow: 'hidden', mb: fill ? 0 : '12px', touchAction: 'manipulation',
      border: fill ? 'none' : visiting ? `2px dashed ${B.pants}` : `1.5px solid ${alpha(B.pants, '22')}`,
      outline: fill && visiting ? `3px dashed ${B.pants}` : 'none', outlineOffset: -8,
    }}>
      <Box sx={{ position: 'absolute', left: 0, right: 0, top: 0, height: L.horizon }}><SkyArt id={bgId} /></Box>
      {fill && W > 0 && bgId === 'day' && <><Cloud left="6%" top={L.horizon * 0.2} s={1} /><Cloud left="70%" top={L.horizon * 0.3} s={0.8} /></>}

      {/* 땅 */}
      <Box aria-hidden="true" className="hv-ground" data-floor={floor} sx={{ position: 'absolute', left: 0, right: 0, top: L.horizon, bottom: 0 }} />

      {fill && W > 0 && placed.includes('fence') && (
        <Box aria-hidden="true" sx={{ position: 'absolute', left: 0, right: 0, top: L.horizon - 8, height: 30, zIndex: 1 }}><OBJECT_ART.fence /></Box>
      )}
      {fill && W > 0 && placed.filter((id) => SLOTS[id]).map((id) => {
        const Art = OBJECT_ART[id], [w, h] = DIM[id], { cx, base } = slotAt(id);
        return (
          <Box key={id} aria-hidden="true" sx={{ position: 'absolute', left: cx - w / 2, top: base - h, width: w, height: h, transform: `scale(${unit})`, transformOrigin: '50% 100%', zIndex: Math.round(base) }}>
            <Box sx={{ position: 'absolute', left: '8%', right: '8%', bottom: -2, height: 6, borderRadius: '50%', bgcolor: 'rgba(0,0,0,0.16)', zIndex: -1 }} />
            <Art lit={LIT[bgId] ?? 0.4} />
          </Box>
        );
      })}

      {hasHouse && (
        <Box aria-hidden="true" sx={{ position: 'absolute', left: L.house.left, top: L.house.base - L.house.h, width: L.house.w, height: L.house.h, zIndex: Math.round(L.house.base) }}>
          <Box sx={{ width: 44, height: 40, transform: `scale(${L.scale})`, transformOrigin: '0 0' }}><HouseArt /></Box>
          <Box sx={{ position: 'absolute', left: 2, right: 2, bottom: -3, height: 7 * r, borderRadius: '50%', bgcolor: 'rgba(0,0,0,0.14)', zIndex: -1 }} />
          {/* 크리스마스엔 지붕에 눈 */}
          <Box className="hv-snowcap" sx={{ position: 'absolute', left: 11 * r, top: 0, width: 44 * r, height: 12 * r, bgcolor: '#fff', clipPath: 'polygon(50% 0, 100% 100%, 82% 70%, 62% 100%, 40% 72%, 22% 100%, 0 100%)', opacity: 0.95 }} />
        </Box>
      )}
      {hasWheel && (
        <Box aria-hidden="true" sx={{ position: 'absolute', right: L.wheel.right, top: L.wheel.base - L.wheel.h, width: L.wheel.w, height: L.wheel.h, zIndex: Math.round(L.wheel.base) }}>
          <Box sx={{ width: 44, height: 40, transform: `scale(${L.scale})`, transformOrigin: '0 0' }}>
            <WheelArt spin={ents.some((e) => pos[e.id]?.mode === 'wheel') && !reduce} />
          </Box>
        </Box>
      )}

      {W > 0 && list.map((p) => {
        const k = L.sz / 56, y = L.yMin + p.fy * (L.yMax - L.yMin);
        return <Poop key={p.id} k={k} x={6 + p.fx * Math.max(0, W - 12 - 24 * k)} y={y} z={Math.round(y) - 1} onTap={canCare ? () => cleanVillage(p.id) : undefined} />;
      })}
      {/* 음성 선물상자 — onGift가 있으면(내 마을) 탭해서 열고, 없으면(구경 모드) 내가 두고 간 상자를 보기만 한다 */}
      {fill && W > 0 && gifts.slice(0, 3).map((g, i) => {
        const base = L.horizon + 0.8 * Math.max(1, H - L.horizon) + (i === 0 ? 0 : 6), cx = W * [0.5, 0.3, 0.7][i];
        return (
          <Box key={g.id} role={onGift ? 'button' : undefined} aria-label={onGift ? '선물상자 열기' : undefined} aria-hidden={onGift ? undefined : 'true'} onClick={onGift ? (e) => { e.stopPropagation(); onGift(g); } : undefined}
            sx={{ position: 'absolute', left: cx - 17, top: base - 32, width: 34, height: 32, zIndex: Math.round(base), cursor: onGift ? 'pointer' : 'default', pointerEvents: onGift ? 'auto' : 'none', WebkitTapHighlightColor: 'transparent',
              '&::before': onGift ? { content: '""', position: 'absolute', left: '50%', top: '50%', width: 48, height: 48, ml: '-24px', mt: '-24px' } : undefined,
              animation: onGift && !reduce ? `${giftHop} 1.8s ease-in-out ${i * 0.3}s infinite` : 'none', transformOrigin: '50% 100%' }}>
            <Box sx={{ position: 'absolute', left: 4, right: 4, bottom: -2, height: 6, borderRadius: '50%', bgcolor: 'rgba(0,0,0,0.16)', zIndex: -1 }} />
            <GiftBoxArt />
          </Box>
        );
      })}
      {W > 0 && canCare && care.cardPoop && !dead && (() => {   // 카드의 응가(밥 뒤 6~12시간) — 치우면 건강+XP+코인이 예전 그대로 붙는다
        const k = L.sz / 56, y = L.yMin + 0.62 * (L.yMax - L.yMin);
        return <Poop key="card" k={k * 1.15} x={Math.round(W * 0.42)} y={y} z={Math.round(y) - 1} onTap={cleanCard} />;
      })()}

      {W > 0 && ents.map((e) => pos[e.id] && (
        <Hamster key={e.id} ent={e} st={main} stage={stage} L={L} size={e.main ? mainSize : L.sz - 4}
          tint={e.main ? 'none' : `hue-rotate(${(ids.indexOf(e.id) % 2 ? -1 : 1) * 14}deg) saturate(0.92)`}
          p={pos[e.id]} dead={dead && e.main} egg={egg} reduce={reduce} selected={bubble?.id === e.id}
          bubble={bubble?.id === e.id && !(e.main && menu) ? bubble.text : null} onTap={() => tap(e)} drag={drag} dragging={!!held?.drag && held.id === e.id}
          menu={e.main ? menuNode : null} menuDx={menuDx} happy={e.main && !!fb} />
      ))}

      {W > 0 && hasCleaner && cl && (
        <Hamster key="cleaner" ent={{ id: 'cleaner', name: '청소부' }} st={main} L={L} size={L.sz - 8} tint="grayscale(0.55) contrast(1.05)"
          stage={{ ...stage, image: stage.image ?? '/assets/2.hamzzi.webp' }} p={{ ...cl, hidden: false }} dead={false} egg={false} broom reduce={reduce}
          selected={bubble?.id === 'cleaner'} bubble={bubble?.id === 'cleaner' ? bubble.text : null}
          onTap={() => setBubble({ id: 'cleaner', text: '청소부 · 똥을 쓸어요' })} />
      )}

      {canCare && list.length >= 2 && (
        <Box component="button" type="button" onClick={(e) => { e.stopPropagation(); cleanAll(); }} aria-label={`마을 똥 ${list.length}개 전부 치우기`}
          sx={{ position: 'absolute', right: 10, bottom: 10, zIndex: 3000, minHeight: 44, px: '14px', borderRadius: '999px', cursor: 'pointer', font: 'inherit',
            bgcolor: alpha(B.cream, 'f2'), color: '#E65100', border: '1.5px solid #FF930088', boxShadow: '0 2px 8px rgba(0,0,0,0.18)', WebkitTapHighlightColor: 'transparent',
            fontFamily: "'Jua',sans-serif", fontSize: '0.88rem', '&:active': { transform: 'scale(0.96)' } }}>
          🧹 전부 치우기 ({list.length})
        </Box>
      )}
      {TINT[bgId] && <Box aria-hidden="true" sx={{ position: 'absolute', inset: 0, bgcolor: TINT[bgId], pointerEvents: 'none', zIndex: 2500 }} />}

      {!hasHouse && !hasWheel && pets.length === 0 && placed.length === 0 && (
        <Typography sx={{ position: 'absolute', left: 14, right: 14, bottom: fill && !readOnly ? 10 : 'auto', top: fill ? (readOnly ? '34%' : 'auto') : 12, textAlign: 'center', fontSize: '0.75rem', lineHeight: 1.45, color: alpha(B.dark, '88'), zIndex: 1, fontFamily: "'Noto Sans KR',sans-serif", pointerEvents: 'none', wordBreak: 'keep-all' }}>
          {readOnly ? `${userName}의 마을은 아직 비어 있어요. 집·쳇바퀴·새 햄찌가 생기면 여기서 보여요` : '햄찌를 탭하면 돌볼 수 있어요 · 위의 코인을 눌러 상점에서 마을을 꾸며요'}
        </Typography>
      )}
    </Box>
  );
}
