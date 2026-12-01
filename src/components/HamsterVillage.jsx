import { useState, useEffect, useRef } from 'react';
import { Box, Typography } from '@mui/material';
import { keyframes } from '@mui/material/styles';
import { alpha, B } from '../lib/constants';
import { HouseArt, WheelArt } from './HamsterShop';

// 햄찌 마을 — 보유한 햄찌(메인 + 입양)와 산 아이템(집·쳇바퀴)이 있는 작은 공간.
// 성능: 움직임은 전부 transform/opacity. JS는 "다음 목적지"를 몇 초에 한 번 정할 뿐이고(프레임마다 도는 루프 없음),
// 이동은 CSS transition, 걷는 몸짓은 CSS keyframes가 한다. 탭이 숨겨지거나 화면 밖이면 타이머를 멈추고,
// prefers-reduced-motion이면 걸어 다니지 않고 제자리에 서 있는다.
const SCENE_H = 202;
const HORIZON = 104;                 // 이 아래가 땅
const Y_MIN = 126, Y_MAX = 174;      // 햄찌 발 위치(깊이) 범위 — 클수록 앞쪽
const SZ = 56;                       // 햄찌 스프라이트 기본 크기
const HOUSE = { w: 66, h: 60, left: 14, base: 122 };       // base = 땅에 닿는 y
const WHEEL = { w: 66, h: 60, right: 14, base: 122 };
const SPEED = 36;                    // px/초

const hop = keyframes`
  0%, 100% { transform: translateY(0) rotate(-4deg); }
  50% { transform: translateY(-6px) rotate(4deg); }
`;
const run = keyframes`
  0%, 100% { transform: translateY(0) rotate(-6deg); }
  50% { transform: translateY(-3px) rotate(6deg); }
`;
const rnd = (a, b) => a + Math.random() * (b - a);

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
function useWander({ ids, W, active, frozen, hasHouse, hasWheel }) {
  const [pos, setPos] = useState({});
  const posRef = useRef({});
  useEffect(() => { posRef.current = pos; }, [pos]);   // 이동 계산이 최신 좌표를 읽도록
  const key = ids.join('|');
  const maxX = Math.max(0, W - SZ);
  const houseDoor = { x: HOUSE.left + HOUSE.w / 2 - SZ / 2, y: HOUSE.base + 6 };
  const wheelSpot = { x: W - WHEEL.right - WHEEL.w / 2 - SZ / 2, y: WHEEL.base + 2 };

  useEffect(() => {
    if (!W) return;
    setPos((prev) => {                       // 새로 생긴 햄찌만 임의 위치에 놓고, 기존 위치는 유지
      const next = {};
      ids.forEach((id, i) => {
        next[id] = prev[id] ?? { x: Math.min(maxX, Math.max(0, (maxX * (i + 1)) / (ids.length + 1) + rnd(-20, 20))), y: rnd(Y_MIN, Y_MAX), flip: i % 2 ? -1 : 1, mode: 'idle', hidden: false, dur: 0 };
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
      const dur = Math.max(0.8, dist / SPEED);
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
        const c = { x: rnd(0, maxX), y: rnd(Y_MIN, Y_MAX) };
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
  }, [key, W, active, frozen, hasHouse, hasWheel]);

  return pos;
}

// ── 스프라이트 ──
function Egg({ crack }) {
  return (
    <Box aria-hidden="true" sx={{ position: 'absolute', left: '50%', bottom: 2, width: 34, height: 42, ml: '-17px', borderRadius: '50% 50% 48% 48% / 62% 62% 38% 38%',
      background: 'radial-gradient(circle at 35% 30%, #FFF6D6 0%, #F6DC8A 70%, #E8B800 100%)', boxShadow: 'inset 0 -3px 0 rgba(0,0,0,0.08)',
      '&::before': { content: '""', position: 'absolute', left: 8, top: 14, width: 5, height: 5, borderRadius: '50%', bgcolor: 'rgba(160,110,20,0.35)', boxShadow: '12px 8px 0 -1px rgba(160,110,20,0.3)' },
      '&::after': crack ? { content: '""', position: 'absolute', left: 6, right: 6, top: 18, height: 2, bgcolor: 'rgba(120,80,30,0.55)', transform: 'rotate(-8deg)' } : undefined }} />
  );
}
function Tomb() {
  return (
    <Box aria-hidden="true" sx={{ position: 'absolute', left: '50%', bottom: 2, width: 30, height: 40, ml: '-15px', borderRadius: '15px 15px 3px 3px', bgcolor: '#9AA0A6',
      boxShadow: 'inset 0 -4px 0 rgba(0,0,0,0.12)', '&::after': { content: '""', position: 'absolute', left: 13, top: 9, width: 4, height: 14, bgcolor: 'rgba(255,255,255,0.7)', boxShadow: '-5px 4px 0 rgba(255,255,255,0.7), 5px 4px 0 rgba(255,255,255,0.7)' } }} />
  );
}

function Hamster({ ent, st, size, tint, p, dead, egg, stage, selected, bubble, onTap, reduce }) {
  const depth = 0.86 + ((p.y - Y_MIN) / (Y_MAX - Y_MIN)) * 0.2;
  const onWheel = p.mode === 'wheel';
  const [imgFailed, setImgFailed] = useState(false);
  const anim = reduce ? undefined : p.mode === 'walk' ? `${hop} 0.38s ease-in-out infinite` : onWheel ? `${run} 0.3s ease-in-out infinite` : undefined;
  return (
    <Box onClick={onTap} role="button" tabIndex={0} aria-label={`${ent.name} 햄찌`} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onTap(); } }}
      style={{ transform: `translate3d(${p.x}px, ${p.y - SZ}px, 0)`, transition: `transform ${p.dur}s linear, opacity 0.35s ease`, opacity: p.hidden ? 0 : 1, zIndex: onWheel ? 400 : Math.round(p.y), pointerEvents: p.hidden ? 'none' : 'auto' }}
      sx={{ position: 'absolute', left: 0, top: 0, width: SZ, height: SZ, cursor: 'pointer', willChange: p.dur ? 'transform' : 'auto', WebkitTapHighlightColor: 'transparent', outline: 'none' }}>
      {/* 큰 터치 영역(44pt) */}
      <Box sx={{ position: 'absolute', left: '50%', top: '50%', width: 48, height: 48, ml: '-24px', mt: '-24px' }} />
      {!onWheel && <Box aria-hidden="true" sx={{ position: 'absolute', left: '50%', bottom: -2, width: 36 * depth, height: 8, ml: `${-18 * depth}px`, borderRadius: '50%', bgcolor: 'rgba(0,0,0,0.18)' }} />}
      <Box style={{ transform: `${onWheel ? 'translateY(-14px) scale(0.62)' : `scale(${depth})`} scaleX(${p.flip})`, transition: 'transform 0.3s ease' }}
        sx={{ position: 'absolute', inset: 0, transformOrigin: '50% 100%' }}>
        <Box sx={{ position: 'absolute', inset: 0, animation: anim, transformOrigin: '50% 100%' }}>
          {dead ? <Tomb /> : egg ? <Egg crack={ent.main ? st.level >= 3 : false} /> : (stage.image && !imgFailed
            ? <Box component="img" src={stage.image} alt="" draggable={false} onError={() => setImgFailed(true)}
                sx={{ width: size, height: size, objectFit: 'contain', display: 'block', mx: 'auto', mt: `${SZ - size}px`, userSelect: 'none', filter: tint, pointerEvents: 'none',
                  // 흰 배경 사진이 아니라 투명 컷아웃이라 마스크는 필요 없다. 그림자와 살짝 낮춘 채도로 풍경에 붙인다.
                }} />
            : <Box component="span" sx={{ display: 'block', textAlign: 'center', fontSize: size * 0.9, lineHeight: 1 }}>{stage.emoji}</Box>)}
        </Box>
      </Box>
      {/* 이름표 */}
      <Box aria-hidden="true" sx={{ position: 'absolute', left: '50%', top: SZ + 3, transform: 'translateX(-50%)', px: '6px', borderRadius: '999px', whiteSpace: 'nowrap',
        bgcolor: selected ? stage.color : alpha(B.cream, 'dd'), border: `1px solid ${alpha(stage.color, '66')}` }}>
        <Typography sx={{ fontSize: '0.72rem', lineHeight: '15px', fontFamily: "'Noto Sans KR',sans-serif", fontWeight: 700, color: selected ? '#fff' : B.dark }}>{ent.name}</Typography>
      </Box>
      {bubble && (
        <Box role="status" sx={{ position: 'absolute', left: '50%', bottom: SZ + 2, transform: 'translateX(-50%)', px: '8px', py: '3px', borderRadius: '10px', whiteSpace: 'nowrap', zIndex: 900,
          bgcolor: B.cream, border: `1.5px solid ${stage.color}`, boxShadow: '0 2px 6px rgba(0,0,0,0.15)' }}>
          <Typography sx={{ fontSize: '0.72rem', lineHeight: 1.3, fontFamily: "'Noto Sans KR',sans-serif", fontWeight: 700, color: B.dark }}>{bubble}</Typography>
        </Box>
      )}
    </Box>
  );
}

// ── 마을 ──
// main: 내 햄찌 데이터(stage/level/isDead/weight), stage: STAGES[...], pets: 입양한 햄찌 [{id,name}] — 레벨·단계는 메인을 그대로 따른다.
// readOnly: 구경 모드 — 쓰다듬기 등 조작 없이 말풍선만. visiting: 구경 중 표시(점선 테두리).
export default function HamsterVillage({ userName, main, stage, owned, pets, canInteract, onInteract, readOnly = false, visiting = false }) {
  const ref = useRef(null);
  const [W, setW] = useState(0);
  const [bubble, setBubble] = useState(null);       // { id, text, key }
  const active = useSceneActive(ref);
  const reduce = useReducedMotion();
  const dead = !!main.isDead || main.health <= 0;
  const egg = main.stage === 0;
  const hasHouse = owned.includes('house'), hasWheel = owned.includes('wheel');
  const ents = [{ id: 'main', name: userName, main: true }, ...pets.map((p) => ({ id: p.id, name: p.name }))];
  const ids = ents.map((e) => e.id);
  const pos = useWander({ ids, W, active: active && !reduce, frozen: dead, hasHouse, hasWheel });

  useEffect(() => {
    const el = ref.current; if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => { if (!bubble) return; const t = setTimeout(() => setBubble(null), 1800); return () => clearTimeout(t); }, [bubble]);

  const tap = (ent) => {
    if (!readOnly && ent.main && canInteract && !dead) {
      onInteract();
      setBubble({ id: ent.id, text: '쓰다듬었어요!' });
    } else {
      setBubble({ id: ent.id, text: dead && ent.main ? '떠났어요…' : `${ent.name} · Lv.${main.level} ${stage.name}` });
    }
  };
  const mainSize = main.weight >= 70 ? 60 : SZ;

  return (
    <Box ref={ref} aria-label={visiting ? `${userName}의 햄찌 마을 (구경 중)` : '햄찌 마을'} sx={{
      position: 'relative', height: SCENE_H, borderRadius: '14px', overflow: 'hidden', mb: '12px', touchAction: 'manipulation',
      border: visiting ? `2px dashed ${B.pants}` : `1.5px solid ${alpha(B.pants, '22')}`,
      background: `linear-gradient(180deg, ${alpha(B.lavender, 'aa')} 0%, ${alpha(B.lavender, '44')} ${HORIZON}px, transparent ${HORIZON}px)`,
    }}>
      {/* 땅 */}
      <Box aria-hidden="true" className="hv-ground" sx={{ position: 'absolute', left: 0, right: 0, top: HORIZON, bottom: 0,
        '--hv-g1': alpha(B.green, '40'), '--hv-g2': alpha(B.green, '22'), '--hv-line': alpha(B.green, '55') }} />

      {hasHouse && (
        <Box aria-hidden="true" sx={{ position: 'absolute', left: HOUSE.left, top: HOUSE.base - HOUSE.h, width: HOUSE.w, height: HOUSE.h, zIndex: 1 }}>
          <Box sx={{ width: 44, height: 40, transform: 'scale(1.5)', transformOrigin: '0 0' }}><HouseArt /></Box>
          <Box sx={{ position: 'absolute', left: 2, right: 2, bottom: -3, height: 7, borderRadius: '50%', bgcolor: 'rgba(0,0,0,0.14)', zIndex: -1 }} />
          {/* 크리스마스엔 지붕에 눈 */}
          <Box className="hv-snowcap" sx={{ position: 'absolute', left: 11, top: 0, width: 44, height: 12, bgcolor: '#fff', clipPath: 'polygon(50% 0, 100% 100%, 82% 70%, 62% 100%, 40% 72%, 22% 100%, 0 100%)', opacity: 0.95 }} />
        </Box>
      )}
      {hasWheel && (
        <Box aria-hidden="true" sx={{ position: 'absolute', right: WHEEL.right, top: WHEEL.base - WHEEL.h, width: WHEEL.w, height: WHEEL.h, zIndex: 1 }}>
          <Box sx={{ width: 44, height: 40, transform: 'scale(1.5)', transformOrigin: '0 0' }}>
            <WheelArt spin={ents.some((e) => pos[e.id]?.mode === 'wheel') && !reduce} />
          </Box>
        </Box>
      )}

      {W > 0 && ents.map((e) => pos[e.id] && (
        <Hamster key={e.id} ent={e} st={main} stage={stage} size={e.main ? mainSize : SZ - 2}
          tint={e.main ? 'none' : `hue-rotate(${(ids.indexOf(e.id) % 2 ? -1 : 1) * 14}deg) saturate(0.92)`}
          p={pos[e.id]} dead={dead && e.main} egg={egg} reduce={reduce} selected={bubble?.id === e.id}
          bubble={bubble?.id === e.id ? bubble.text : null} onTap={() => tap(e)} />
      ))}

      {!hasHouse && !hasWheel && pets.length === 0 && (
        <Typography sx={{ position: 'absolute', left: 10, top: 12, right: 10, textAlign: 'center', fontSize: '0.75rem', lineHeight: 1.4, color: alpha(B.dark, '99'), fontFamily: "'Noto Sans KR',sans-serif", pointerEvents: 'none' }}>
          {readOnly ? `${userName}의 마을은 아직 비어 있어요. 집·쳇바퀴·새 햄찌가 생기면 여기서 보여요` : '상점에서 집·쳇바퀴·입양권을 사면 마을이 꾸며져요'}
        </Typography>
      )}
    </Box>
  );
}
