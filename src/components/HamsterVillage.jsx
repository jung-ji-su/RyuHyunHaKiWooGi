import { useState, useEffect, useRef, useMemo } from 'react';
import { Box, Typography } from '@mui/material';
import { keyframes } from '@mui/material/styles';
import { alpha, B } from '../lib/constants';
import { HouseArt, WheelArt, BroomArt } from './HamsterShop';
import { poopCountNow } from '../lib/hamsterEconomy';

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
  const horizon = Math.round(H * 0.3);
  const base = horizon + Math.round(h * 0.55);
  const edge = Math.round(W * 0.05);
  return { sz, horizon, yMin: horizon + 20, yMax: H - 32, speed: 54, scale, house: { w, h, left: edge, base }, wheel: { w, h, right: edge, base }, fs: '0.82rem', sceneH: H, fill: true };
}

const hop = keyframes`
  0%, 100% { transform: translateY(0) rotate(-4deg); }
  50% { transform: translateY(-6px) rotate(4deg); }
`;
const run = keyframes`
  0%, 100% { transform: translateY(0) rotate(-6deg); }
  50% { transform: translateY(-3px) rotate(6deg); }
`;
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
function useWander({ ids, W, H, L, active, frozen, hasHouse, hasWheel }) {
  const [pos, setPos] = useState({});
  const posRef = useRef({});
  useEffect(() => { posRef.current = pos; }, [pos]);   // 이동 계산이 최신 좌표를 읽도록
  const key = ids.join('|');
  const lkey = `${L.sz}|${L.yMax}|${L.house.base}`;

  useEffect(() => {
    if (!W) return;
    const maxX = Math.max(0, W - L.sz);
    const houseDoor = { x: L.house.left + L.house.w / 2 - L.sz / 2, y: L.house.base + L.house.h * 0.1 };
    const wheelSpot = { x: W - L.wheel.right - L.wheel.w / 2 - L.sz / 2, y: L.wheel.base - 0.45 * L.wheel.h + 0.56 * L.sz };
    setPos((prev) => {                       // 새로 생긴 햄찌만 임의 위치에 놓고, 기존 위치는 유지(화면 크기가 바뀌면 범위 안으로 당긴다)
      const next = {};
      ids.forEach((id, i) => {
        const p = prev[id];
        next[id] = p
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
      const patch = { x: to.x, y: to.y, mode, dur };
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
        const d = others.length ? Math.min(...others.map((o) => Math.hypot(c.x - o.x, (c.y - o.y) * 1.6))) : 1e9;
        if (d > bestD) { best = c; bestD = d; }
      }
      return best;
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
    ids.forEach((id, i) => later(() => step(id), 500 + i * 900));
    return () => { alive = false; timers.forEach(clearTimeout); if (wheel.by) wheel.by = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, W, H, lkey, active, frozen, hasHouse, hasWheel]);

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

function Hamster({ ent, st, size, tint, p, L, dead, egg, stage, selected, bubble, onTap, reduce, broom = false }) {
  const SZ = L.sz, k = SZ / 56;
  const depth = (L.fill ? 0.82 : 0.86) + ((p.y - L.yMin) / Math.max(1, L.yMax - L.yMin)) * (L.fill ? 0.3 : 0.2);
  const onWheel = p.mode === 'wheel';
  const [imgFailed, setImgFailed] = useState(false);
  const anim = reduce ? undefined : p.mode === 'walk' ? `${hop} 0.38s ease-in-out infinite` : onWheel ? `${run} 0.3s ease-in-out infinite` : undefined;
  const touch = Math.max(48, SZ * 0.85);
  return (
    <Box onClick={onTap} role="button" tabIndex={0} aria-label={`${ent.name} 햄찌`} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onTap(); } }}
      style={{ transform: `translate3d(${p.x}px, ${p.y - SZ}px, 0)`, transition: `transform ${p.dur}s linear, opacity 0.35s ease`, opacity: p.hidden ? 0 : 1, zIndex: onWheel ? 4000 : Math.round(p.y), pointerEvents: p.hidden ? 'none' : 'auto' }}
      sx={{ position: 'absolute', left: 0, top: 0, width: SZ, height: SZ, cursor: 'pointer', willChange: p.dur ? 'transform' : 'auto', WebkitTapHighlightColor: 'transparent', outline: 'none' }}>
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
function Poop({ x, y, k, z }) {
  const w = 24 * k, h = 20 * k;
  return (
    <Box aria-hidden="true" style={{ transform: `translate3d(${x}px, ${y - h}px, 0)`, zIndex: z }} sx={{ position: 'absolute', left: 0, top: 0, width: w, height: h, pointerEvents: 'none' }}>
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
// interactHint: 내 햄찌를 탭했을 때 보여줄 안내(쓰다듬기 같은 돌보기는 햄찌 탭에서 한다).
// poop: 저장된 마을 똥 {n, at}. onPoopChange: 청소부가 하나 치울 때 새 값을 저장하는 콜백(내 마을만 — 구경 모드는 null이라 화면에서만 지운다).
export default function HamsterVillage({ userName, main, stage, owned, pets, fill = false, readOnly = false, visiting = false, interactHint = null, poop = null, onPoopChange = null }) {
  const ref = useRef(null);
  const [size, setSize] = useState({ W: 0, H: 0 });
  const [bubble, setBubble] = useState(null);       // { id, text }
  const active = useSceneActive(ref);
  const reduce = useReducedMotion();
  const dead = !!main.isDead || main.health <= 0;
  const egg = main.stage === 0;
  const hasHouse = owned.includes('house'), hasWheel = owned.includes('wheel');
  const ents = [{ id: 'main', name: userName, main: true }, ...pets.map((p) => ({ id: p.id, name: p.name }))];
  const ids = ents.map((e) => e.id);
  const { W, H } = size;
  const L = useMemo(() => makeLayout(W, H, fill), [W, H, fill]);
  const pos = useWander({ ids, W, H: fill ? H : 0, L, active: active && !reduce, frozen: dead, hasHouse, hasWheel });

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
    const len = listRef.current.length;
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

  const tap = (ent) => {
    const base = `${ent.name} · Lv.${main.level} ${stage.name}`;
    setBubble({ id: ent.id, text: dead && ent.main ? '떠났어요…' : (!readOnly && ent.main && interactHint ? `${base} — ${interactHint}` : base) });
  };
  const mainSize = main.weight >= 70 ? L.sz + 6 : L.sz;
  const r = L.scale / 1.5;      // 집 그림 위 눈 모자 등을 확대 비율에 맞춘다

  return (
    <Box ref={ref} aria-label={visiting ? `${userName}의 햄찌 마을 (구경 중)` : '햄찌 마을'} sx={{
      position: 'relative', height: fill ? '100%' : L.sceneH, borderRadius: fill ? 0 : '14px', overflow: 'hidden', mb: fill ? 0 : '12px', touchAction: 'manipulation',
      border: fill ? 'none' : visiting ? `2px dashed ${B.pants}` : `1.5px solid ${alpha(B.pants, '22')}`,
      outline: fill && visiting ? `3px dashed ${B.pants}` : 'none', outlineOffset: -8,
      background: `linear-gradient(180deg, ${alpha(B.lavender, 'aa')} 0%, ${alpha(B.lavender, '44')} ${L.horizon}px, transparent ${L.horizon}px)`,
    }}>
      {fill && W > 0 && <><Cloud left="8%" top={L.horizon * 0.22} s={1.3} /><Cloud left="62%" top={L.horizon * 0.5} s={1} /></>}

      {/* 땅 */}
      <Box aria-hidden="true" className="hv-ground" sx={{ position: 'absolute', left: 0, right: 0, top: L.horizon, bottom: 0,
        '--hv-g1': alpha(B.green, '40'), '--hv-g2': alpha(B.green, '22'), '--hv-line': alpha(B.green, '55') }} />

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
        return <Poop key={p.id} k={k} x={6 + p.fx * Math.max(0, W - 12 - 24 * k)} y={y} z={Math.round(y) - 1} />;
      })}

      {W > 0 && ents.map((e) => pos[e.id] && (
        <Hamster key={e.id} ent={e} st={main} stage={stage} L={L} size={e.main ? mainSize : L.sz - 4}
          tint={e.main ? 'none' : `hue-rotate(${(ids.indexOf(e.id) % 2 ? -1 : 1) * 14}deg) saturate(0.92)`}
          p={pos[e.id]} dead={dead && e.main} egg={egg} reduce={reduce} selected={bubble?.id === e.id}
          bubble={bubble?.id === e.id ? bubble.text : null} onTap={() => tap(e)} />
      ))}

      {W > 0 && hasCleaner && cl && (
        <Hamster key="cleaner" ent={{ id: 'cleaner', name: '청소부' }} st={main} L={L} size={L.sz - 8} tint="grayscale(0.55) contrast(1.05)"
          stage={{ ...stage, image: stage.image ?? '/assets/2.hamzzi.webp' }} p={{ ...cl, hidden: false }} dead={false} egg={false} broom reduce={reduce}
          selected={bubble?.id === 'cleaner'} bubble={bubble?.id === 'cleaner' ? bubble.text : null}
          onTap={() => setBubble({ id: 'cleaner', text: '청소부 · 똥을 쓸어요' })} />
      )}

      {!hasHouse && !hasWheel && pets.length === 0 && (
        <Typography sx={{ position: 'absolute', left: 14, top: fill ? L.horizon * 0.62 : 12, right: 14, textAlign: 'center', fontSize: fill ? '0.9rem' : '0.75rem', lineHeight: 1.5, color: alpha(B.dark, 'aa'), fontFamily: "'Noto Sans KR',sans-serif", pointerEvents: 'none', wordBreak: 'keep-all' }}>
          {readOnly ? `${userName}의 마을은 아직 비어 있어요. 집·쳇바퀴·새 햄찌가 생기면 여기서 보여요` : '햄찌 탭의 상점에서 집·쳇바퀴·입양권을 사면 마을이 꾸며져요'}
        </Typography>
      )}
    </Box>
  );
}
