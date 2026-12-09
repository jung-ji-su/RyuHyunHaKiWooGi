// 햄찌 농장(2026-12-09, 1단계) — 갈림길(표지판)과 채소 텃밭. 꽃밭은 기존 정원(GardenDialog)이고, 그 오른쪽 길로 여기 갈림길에 온다.
// 갈림길: 표지판을 누르거나 아래 버튼으로 바로 이동(햄찌가 길을 따라 짧게 걸어간다). 목장은 2단계에서 열린다.
// 텃밭: 6칸. 빈 칸 = 씨앗 심기, 자라는 칸 = 물 주기, 벌레 = 잡기, 말라 죽음 = 뽑기, 다 익음 = 수확(창고로). 창고에서 팔기, 씨앗 사기, 농부 고용.
// 농부는 열 때 tendFarm(트랜잭션)으로 지난 날들을 정산하고, 화면에서는 맡은 칸을 돌아다니며 물을 주는 연출을 한다.
// 규칙·저장은 lib/farm.js, 그림은 lib/farmSprites.js. 위치는 left/top px(transform 이동 없음), 움직임 줄이기면 걷기 없음.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Box, Typography, Dialog } from '@mui/material';
import {
  VEGGIES, FARM, HIRE, VSTAGES, vegOf, farmOf, vStageOf, isRipe, vPestOf, isVDry, isVDead, lifeOf, covered, handLevel, handRate, nextLevelIn, HAND_LOOKS, sellOf, valueOf,
  buyVegSeed, plantVeg, waterVeg, catchVegPest, pullVeg, harvestVeg, sellCrop, hireHand, tendFarm,
} from '../lib/farm';
import { vegSprite, cropIcon, farmerSprite, signpostSprite, soilBed, pathGround, waterTubSprite, VEG_W, VEG_H, BED_W, BED_H, BED_TOP } from '../lib/farmSprites';
import { canSprite, pestSprite } from '../lib/plantSprites';

const font = "'Noto Sans KR',sans-serif", jua = "'Jua',sans-serif";
const reduceMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const PIX = { display: 'block', imageRendering: 'pixelated', userSelect: 'none', pointerEvents: 'none' };
// 텃밭(3×3) 배치 — 전부 장면 폭 W에 대한 비율. 두둑 사이 세로 길 AX(가운데 두 줄)와 맨 위 가로 길 TOPY로만 다닌다.
const COLS = [0.195, 0.5, 0.805], ROWS = [0.57, 0.91, 1.25], AX = [0.3475, 0.6525], TOPY = 0.3, HR = 1.42, SR = 1.02;
const BEDW = 0.26, PLW = 0.19;
const KF = {
  '@keyframes fmWiggle': { '0%,100%': { transform: 'rotate(0)' }, '25%': { transform: 'rotate(-7deg)' }, '75%': { transform: 'rotate(7deg)' } },
  '@keyframes fmPop': { '0%': { transform: 'scale(.4)' }, '60%': { transform: 'scale(1.15)' }, '100%': { transform: 'scale(1)' } },
  '@keyframes fmHop': { '0%,100%': { transform: 'translateY(0)' }, '40%': { transform: 'translateY(-12px)' } },
  '@keyframes fmBob': { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-2px)' } },
  '@keyframes fmFloat': { '0%': { transform: 'translateY(0)', opacity: 0 }, '15%': { opacity: 1 }, '100%': { transform: 'translateY(-34px)', opacity: 0 } },
  '@keyframes fmTilt': { '0%,100%': { transform: 'rotate(14deg)' }, '50%': { transform: 'rotate(28deg)' } },
  '@keyframes fmDrop': { '0%': { transform: 'translateY(0)', opacity: 1 }, '100%': { transform: 'translateY(24px)', opacity: 0 } },
  '@keyframes fmAlert': { '0%,100%': { transform: 'translateY(0) scale(1)' }, '50%': { transform: 'translateY(-4px) scale(1.15)' } },
  '@keyframes fmSway': { '0%,100%': { transform: 'rotate(-2deg)' }, '50%': { transform: 'rotate(2deg)' } },
  '@keyframes fmCrawl': { '0%,100%': { transform: 'translateX(-4px)' }, '49%': { transform: 'translateX(4px)' }, '50%': { transform: 'translateX(4px) scaleX(-1)' }, '99%': { transform: 'translateX(-4px) scaleX(-1)' } },
  '@keyframes fmSwing': { '0%,100%': { transform: 'rotate(-6deg)' }, '50%': { transform: 'rotate(6deg)' } },
  '@keyframes fmPut': { '0%': { transform: 'translateY(0)', opacity: 1 }, '100%': { transform: 'translateY(6px)', opacity: 0 } },
  '@keyframes fmRipple': { '0%': { transform: 'scale(.3)', opacity: 0.9 }, '100%': { transform: 'scale(1.4)', opacity: 0 } },
  '@keyframes fmDirt': { '0%': { transform: 'translate(0,0)', opacity: 1 }, '100%': { transform: 'translate(var(--dx),-18px)', opacity: 0 } },
  '@keyframes fmFly': { '0%': { transform: 'translate(0,0) scale(1)', opacity: 1 }, '100%': { transform: 'translate(0,-60px) scale(.6)', opacity: 0 } },
};
const jo = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return w + (c >= 0 && c <= 11171 && c % 28 ? a : b); };   // 받침 따라 을/를·이/가
const pick1 = (a) => a[Math.floor(Math.random() * a.length)];

export default function FarmDialog({ open, onClose, db, docRef, me, myData, today, hamster, onPatch, onCoin, view: view0 = 'sign', onFlower }) {
  const reduce = reduceMotion();
  const [view, setView] = useState(view0);
  const [farm, setFarm] = useState(() => farmOf(myData));
  const [coins, setCoins] = useState(() => Number(myData?.coins) || 0);
  const [W, setW] = useState(0), [boxEl, setBoxEl] = useState(null);
  const [ham, setHam] = useState(null), [hamDur, setHamDur] = useState(0), [hamFlip, setHamFlip] = useState(false), [frame, setFrame] = useState(0), [walking, setWalking] = useState(false);
  const [hamFx, setHamFx] = useState(null), [bubble, setBubble] = useState(null), [can, setCan] = useState(false), [action, setAction] = useState(null), [poof, setPoof] = useState(null);
  const [busy, setBusy] = useState(false), [toast, setToast] = useState(null), [picker, setPicker] = useState(null), [tab, setTab] = useState('inv');
  const [hands, setHands] = useState([]), [tick, setTick] = useState(0), [handTip, setHandTip] = useState(null);
  const timers = useRef([]), busyRef = useRef(false), hamRef = useRef(null), farmRef = useRef(farm), tended = useRef(false);
  const H = Math.round(W * (view === 'veg' ? HR : SR));
  const pw = Math.round(W * PLW), ph = Math.round((pw * VEG_H) / VEG_W), hs = Math.round(W * 0.15), bedW = Math.round(W * BEDW), bedImgH = Math.round((bedW * BED_H) / BED_W), bedTopH = Math.round((bedW * BED_TOP) / BED_W), fs = Math.round(W * 0.14);
  const home = useMemo(() => (view === 'veg' ? { x: W * 0.09, y: W * TOPY } : { x: W * 0.12, y: H * 0.66 }), [W, H, view]);
  const tub = { x: W * 0.25, y: W * TOPY };   // 물통 앞(물뿌리개를 들고 내려놓는 자리)
  const spot = (i) => ({ cx: COLS[i % 3] * W, cy: ROWS[Math.floor(i / 3)] * W });
  // 칸 i에 물 줄 때 서는 자리: 왼쪽·가운데 칸은 오른쪽 길에서 왼쪽을 보고, 오른쪽 칸은 가운데 오른쪽 길에서 오른쪽을 본다
  const standOf = (i) => { const c = i % 3, { cy } = spot(i); return { x: W * (c === 0 ? AX[0] : AX[1]), y: cy + bedTopH * 0.55, left: c !== 2 }; };
  // 길로만 걷는 경로: 지금 있는 세로 길이 다르면 맨 위 가로 길로 올라가 옮겨 간 뒤 내려간다
  const routeTo = (from, to) => {
    const ty = W * TOPY, pts = [];
    if (!from || Math.abs(from.x - to.x) < 2) return [to];
    if (from.y > ty + 2) pts.push({ x: from.x, y: ty });
    pts.push({ x: to.x, y: ty });
    if (Math.abs(to.y - ty) > 2) pts.push(to);
    return pts;
  };
  useEffect(() => { hamRef.current = ham; farmRef.current = farm; });

  const later = (fn, ms) => { const id = setTimeout(fn, ms); timers.current.push(id); return id; };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => { const el = boxEl; if (!el) return undefined; const set = () => setW(Math.round(el.clientWidth)); set(); const ro = new ResizeObserver(set); ro.observe(el); return () => ro.disconnect(); }, [boxEl]);
  useEffect(() => { if (W && !busyRef.current) { setHamDur(0); setHam(home); } }, [W, home]);   // 크기·장소를 안 뒤에 햄찌 자리를 잡는다
  useEffect(() => { if (!walking) return undefined; const id = setInterval(() => setFrame((f) => (f + 1) % 4), 140); return () => clearInterval(id); }, [walking]);
  useEffect(() => { if (reduce) return undefined; const id = setInterval(() => { if (!document.hidden) setTick((t) => t + 1); }, 260); return () => clearInterval(id); }, [reduce]);

  const say = (t, ms = 3000) => { setToast(t); later(() => setToast(null), ms); };
  const apply = (f, c) => { setFarm(f); if (c !== undefined) setCoins(c); onPatch?.({ farm: f, ...(c !== undefined ? { coins: c } : {}) }); };

  // 처음 열 때 농부 정산(지난 날들 물주기·벌레 잡기·일당)
  useEffect(() => {
    if (tended.current) return;
    tended.current = true;
    if (!farmOf(myData).hands.length) return;
    tendFarm(db, docRef, me, today).then((r) => {
      if (!r.ok) return;
      const f = { ...farmRef.current, plots: r.plots, hands: r.hands };
      apply(f, r.coins);
      const parts = [r.waters ? `물 ${r.waters}번` : '', r.bugs ? `벌레 ${r.bugs}마리` : ''].filter(Boolean).join(' · ');
      later(() => say(r.worked ? `👩‍🌾 농부가 일했어요${parts ? ` — ${parts}` : ''} · 일당 -${r.wage}코인${r.broke ? ' (코인이 모자라 쉰 날도 있어요)' : ''}` : '👩‍🌾 코인이 모자라 농부가 쉬었어요. 일당은 하루 3코인이에요', 4200), 600);
    }).catch((e) => console.error('농부 정산 오류:', e));
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps -- 처음 열 때 한 번

  // 농부 연출: 맡은 칸을 돌아다니며 물 주기(그림만 — 실제 물은 정산에서)
  const handKey = `${view}:${W}:${farm.hands.length}`;
  useEffect(() => {
    if (view !== 'veg' || !W) return undefined;
    const n = farm.hands.length;
    const ty = W * TOPY;
    const pos = Array.from({ length: n }, (_, h) => ({ x: W * (0.5 + h * 0.15), y: ty }));
    setHands(pos.map((p) => ({ ...p, mode: 'idle', flip: false, dur: 0 })));
    if (reduce) return undefined;
    let alive = true;
    const loops = [];
    const put = (h, v) => setHands((hs0) => hs0.map((x, k) => (k === h ? { ...x, ...v } : x)));
    const walk = (h, pts, done) => {   // 길을 따라 한 구간씩
      let t = 0;
      pts.forEach((p) => {
        const from = pos[h], d = Math.round(Math.hypot(p.x - from.x, p.y - from.y) * 5.5) + 60;
        loops.push(setTimeout(() => { if (alive) put(h, { x: p.x, y: p.y, mode: 'walk', dur: d, ...(Math.abs(p.x - from.x) > 1 ? { flip: p.x < from.x } : {}) }); }, t));
        pos[h] = p; t += d;
      });
      loops.push(setTimeout(() => { if (alive) done(); }, t));
    };
    const loop = (h) => {
      const t = setTimeout(() => {
        if (!alive) return;
        const f = farmRef.current, mine = f.plots.map((p, i) => (p && covered(f, i) && Math.floor(i / FARM.perHand) === h && !isRipe(p) && !isVDead(p, today) ? i : -1)).filter((i) => i >= 0);
        if (!mine.length || document.hidden) {
          walk(h, routeTo(pos[h], { x: W * (0.42 + Math.random() * 0.5), y: ty }), () => { put(h, { mode: 'idle' }); loop(h); });
          return;
        }
        const i = pick1(mine), st = standOf(i);
        walk(h, routeTo(pos[h], st), () => {
          put(h, { mode: 'water', flip: st.left, at: i });
          loops.push(setTimeout(() => { if (!alive) return; put(h, { mode: 'idle', at: null }); walk(h, routeTo(pos[h], { x: W * (0.42 + Math.random() * 0.5), y: ty }), () => { put(h, { mode: 'idle' }); loop(h); }); }, 1900));
        });
      }, 2600 + Math.random() * 2600 + h * 700);
      loops.push(t);
    };
    for (let h = 0; h < n; h++) loop(h);
    return () => { alive = false; loops.forEach(clearTimeout); };
  }, [handKey, reduce]);   // eslint-disable-line react-hooks/exhaustive-deps -- 장소·크기·농부 수가 바뀔 때만 다시

  const walkPath = (pts, cb, speed = 4.2) => {   // 여러 점을 차례로 걷는다
    if (!hamster || reduce || !hamRef.current) { if (pts.length) { setHamDur(0); setHam(pts[pts.length - 1]); } cb(); return; }
    let t = 0, prev = hamRef.current;
    setWalking(true);
    pts.forEach((p) => {
      const d = Math.round(Math.hypot(p.x - prev.x, p.y - prev.y) * speed) + 60, from = prev;
      later(() => { if (Math.abs(p.x - from.x) > 1) setHamFlip(p.x < from.x); setHamDur(d); setHam(p); }, t);
      t += d; prev = p;
    });
    later(() => { setWalking(false); cb(); }, t);
  };
  const walkTo = (i, cb) => {
    const st = standOf(i);
    walkPath(routeTo(hamRef.current, st), () => { setHamFlip(st.left); cb(); }, 4.6);
  };
  const goHome = (ms = 900, viaTub = false) => later(() => {
    const done = () => { busyRef.current = false; setBusy(false); };
    const toHome = () => walkPath(routeTo(hamRef.current, home), () => { setHamFlip(false); done(); }, 4.6);
    if (!viaTub) { toHome(); return; }
    walkPath(routeTo(hamRef.current, tub), () => {   // 물뿌리개를 물통에 걸어 두고
      setHamFlip(true); setCan('put'); later(() => { setCan(null); toHome(); }, 420);
    }, 4.6);
  }, ms);
  const start = () => { busyRef.current = true; setBusy(true); setPicker(null); };
  const fail = (t, viaTub = false) => { say(t); setCan(viaTub ? 'carry' : null); setAction(null); setHamFx(null); setBubble(null); goHome(300, viaTub); };

  // ── 이동(갈림길 ↔ 텃밭 ↔ 꽃밭) ──
  const travel = (to) => {
    if (busyRef.current) return;
    start();
    const sign = view === 'sign';
    const route = sign
      ? (to === 'flower' ? [{ x: -W * 0.06, y: H * 0.66 }] : to === 'veg' ? [{ x: W * 0.5, y: H * 0.66 }, { x: W * 1.06, y: H * 0.3 }] : [])
      : [...routeTo(hamRef.current, home), { x: -W * 0.06, y: W * TOPY }];
    walkPath(route, () => {
      busyRef.current = false; setBusy(false);
      if (to === 'flower') { onFlower?.(); return; }
      setPicker(null); setView(sign ? to : 'sign');
    }, 3.2);
  };
  const ranch = () => say('🐄 목장은 지금 짓는 중이에요! 다음 업데이트에서 열려요', 2600);

  // ── 텃밭 동작 ──
  const doPlant = (i, id) => {
    start();
    walkTo(i, () => {
      setHamFx('bob');
      plantVeg(db, docRef, me, i, id, today).then((r) => {
        setHamFx(null);
        if (!r.ok) { fail(r.error === 'noseed' ? '씨앗이 없어요' : '심지 못했어요'); return; }
        apply(r.farm); setAction({ i, kind: 'plant' }); setBubble('영차! 🌱');
        say(`${vegOf(id).emoji} ${jo(vegOf(id).name, '을', '를')} 심었어요. 하루 한 번 물을 주세요!`);
        later(() => { setAction(null); setBubble(null); }, 1100);
        goHome(900);
      }).catch((e) => { console.error('심기 오류:', e); fail('심지 못했어요. 잠시 후 다시 해 주세요'); });
    });
  };
  const doWater = (i) => {
    const p = farm.plots[i], v = vegOf(p.veg);
    start();
    // 물통으로 가서 물뿌리개를 들고 → 두둑 사이 길로 칸 옆까지 → 기울여 붓기 → 물통에 걸어 두고 집으로
    walkPath(routeTo(hamRef.current, tub), () => {
      setHamFlip(true); setCan('fill'); setBubble('물 담는 중…');
      later(() => {
        setBubble(null); setCan('carry');
        walkTo(i, () => {
      setCan('pour'); setHamFx('bob'); setAction({ i, kind: 'water' });
      const t0 = Date.now();
      waterVeg(db, docRef, me, i, today).then((r) => {
        later(() => {
          setCan('carry'); setHamFx(null); setAction(null);
          if (!r.ok) { fail(r.error === 'done' ? '오늘은 이미 물을 줬어요' : r.error === 'pest' ? '벌레부터 잡아 주세요!' : r.error === 'ripe' ? '벌써 다 익었어요. 수확하세요!' : '물을 주지 못했어요', true); return; }
          apply({ ...farmRef.current, plots: r.plots });
          setBubble(r.ripe ? '다 익었다! 🎉' : r.grew ? '쑥쑥!' : '💧 +1');
          say(r.ripe ? `${v.emoji} ${jo(v.name, '이', '가')} 다 익었어요! 눌러서 수확하세요` : r.revived ? '시들던 채소가 다시 기운을 차렸어요!' : `물을 줬어요 (${r.plot.pts}/${v.need})${covered(farmRef.current, i) ? '' : ' · 농부를 고용하면 매일 대신 줘요'}`);
          later(() => setBubble(null), 1100);
          goHome(800, true);
        }, Math.max(0, 1700 - (Date.now() - t0)));
      }).catch((e) => { console.error('물주기 오류:', e); fail('물을 주지 못했어요. 잠시 후 다시 해 주세요', true); });
        });
      }, 650);
    }, 4.6);
  };
  const doCatch = (i) => {
    start();
    walkTo(i, () => {
      setHamFx('hop'); setBubble('요 녀석!'); setAction({ i, kind: 'catch' });
      catchVegPest(db, docRef, me, i, today).then((r) => {
        later(() => {
          setHamFx(null); setAction(null);
          if (!r.ok) { fail(r.error === 'dead' ? '이미 말라 버렸어요…' : '잡지 못했어요'); return; }
          apply({ ...farmRef.current, plots: r.plots });
          const { cx, cy } = spot(i); setPoof({ x: cx, y: cy - ph * 0.5, t: '잡았다!' }); later(() => setPoof(null), 900);
          setBubble('벌레 잡았다! 🐛'); say('🐛 벌레를 잡았어요. 이제 다시 물을 줄 수 있어요');
          later(() => setBubble(null), 1000);
          goHome(800);
        }, 900);
      }).catch((e) => { console.error('벌레 잡기 오류:', e); fail('잡지 못했어요'); });
    });
  };
  const doPull = (i) => {
    start();
    walkTo(i, () => {
      setHamFx('bob'); setAction({ i, kind: 'pull' }); setBubble('끄응…');
      pullVeg(db, docRef, me, i, today).then((r) => {
        later(() => {
          setHamFx(null); setAction(null);
          if (!r.ok) { fail('뽑지 못했어요'); return; }
          apply(r.farm); setBubble('잘 가… 🥀'); say('말라 버린 채소를 뽑았어요. 다음엔 매일 물을 주세요(농부가 있으면 대신 줘요)');
          later(() => setBubble(null), 1100);
          goHome(900);
        }, 1100);
      }).catch((e) => { console.error('뽑기 오류:', e); fail('뽑지 못했어요'); });
    });
  };
  const doHarvest = (i) => {
    const v = vegOf(farm.plots[i].veg);
    start();
    walkTo(i, () => {
      setHamFx('hop');
      harvestVeg(db, docRef, me, i).then((r) => {
        setHamFx(null);
        if (!r.ok) { fail(r.error === 'full' ? `창고에 ${jo(v.name, '이', '가')} 가득해요(최대 ${FARM.invMax}). 먼저 팔아 주세요` : '수확하지 못했어요'); return; }
        apply(r.farm);
        const { cx, cy } = spot(i); setPoof({ x: cx, y: cy - ph * 0.6, t: `+${r.n}`, icon: v.id }); later(() => setPoof(null), 1100);
        setBubble(`${v.emoji} 수확!`); say(`${v.emoji} ${v.name} ${r.n}개를 창고에 넣었어요`);
        later(() => setBubble(null), 1200);
        goHome(1000);
      }).catch((e) => { console.error('수확 오류:', e); fail('수확하지 못했어요'); });
    });
  };
  const onPlot = (i) => {
    if (busyRef.current) return undefined;
    const p = farm.plots[i];
    if (!p) { setPicker((x) => (x?.i === i ? null : { i })); return undefined; }
    if (isVDead(p, today)) return doPull(i);
    if (vPestOf(p, today)) return doCatch(i);
    if (isRipe(p)) return doHarvest(i);
    if (p.w === today) return say(covered(farm, i) ? '오늘은 이미 물을 줬어요. 농부도 매일 줘요 👩‍🌾' : '오늘은 이미 물을 줬어요. 내일 또 주세요!');
    return doWater(i);
  };

  // ── 창고·씨앗·농부 ──
  const [sending, setSending] = useState(false);
  const guard = async (fn) => { if (sending) return; setSending(true); try { await fn(); } finally { setSending(false); } };
  const buy = (id, n) => guard(async () => {
    const r = await buyVegSeed(db, docRef, me, id, n).catch((e) => { console.error(e); return { ok: false }; });
    if (!r.ok) { say(r.error === 'coins' ? '코인이 모자라요' : r.error === 'full' ? `씨앗은 종류마다 ${FARM.seedMax}개까지예요` : '사지 못했어요'); return; }
    apply(r.farm, r.coins); say(`${vegOf(id).emoji} ${vegOf(id).name} 씨앗 ${n}개를 샀어요 (-${r.price}코인)`);
    if (picker) setPicker({ ...picker });
  });
  const sell = (id, n) => guard(async () => {
    const r = await sellCrop(db, docRef, me, id, n, today).catch((e) => { console.error(e); return { ok: false }; });
    if (!r.ok) { say(r.error === 'cap' ? `오늘은 더 못 팔아요(하루 ${FARM.sellCap}코인까지). 내일 또 팔아요!` : '팔지 못했어요'); return; }
    apply(r.farm, r.coins); onCoin?.(r.coin); say(`${vegOf(id).emoji} ${r.n}개를 팔아 +${r.coin}코인`);
  });
  const hire = () => guard(async () => {
    const r = await hireHand(db, docRef, me, today).catch((e) => { console.error(e); return { ok: false }; });
    if (!r.ok) { say(r.error === 'coins' ? '코인이 모자라요' : '더는 고용할 수 없어요'); return; }
    apply(r.farm, r.coins);
    const n = r.farm.hands.length;
    say(`👩‍🌾 ${n}번 농부를 고용했어요! ${(n - 1) * FARM.perHand + 1}~${Math.min(FARM.plots, n * FARM.perHand)}번 칸에 매일 물을 주고 벌레를 잡아요`, 3800);
  });

  const hamUrl = hamster ? hamster(walking ? frame : null) : null;
  const seedsHave = VEGGIES.filter((v) => farm.seeds[v.id] > 0);
  const soldToday = farm.sold.day === today ? farm.sold.n : 0;
  const hirePrice = HIRE[farm.hands.length];

  const btn = (bg, extra = {}) => ({ minHeight: 44, borderRadius: '12px', border: 'none', bgcolor: bg, color: '#fff', fontFamily: jua, fontSize: '0.92rem', cursor: 'pointer', ...extra });
  const header = view === 'veg' ? '🥕 채소 텃밭' : '🪧 농장 갈림길';

  const hamEl = hamUrl && ham && (
    <Box data-farm-ham sx={{ position: 'absolute', left: ham.x - hs / 2, top: ham.y - hs, width: hs, height: hs, transition: `left ${hamDur}ms linear, top ${hamDur}ms linear`, zIndex: Math.round(ham.y) + 1, pointerEvents: 'none' }}>
      <Box sx={{ width: '100%', height: '100%', animation: hamFx === 'hop' && !reduce ? 'fmHop .45s ease-out 2' : hamFx === 'bob' && !reduce ? 'fmBob .3s ease-in-out infinite' : 'none' }}>
        <Box component="img" src={hamUrl} alt="" sx={{ ...PIX, width: '100%', height: '100%', transform: hamFlip ? 'scaleX(-1)' : 'none' }} />
      </Box>
      {can && (   // 물뿌리개: fill 물통에서 채우기 · carry 들고 걷기 · pour 기울여 붓기 · put 내려놓기
        <Box sx={{ position: 'absolute', top: hs * (can === 'pour' ? 0.32 : 0.46), [hamFlip ? 'right' : 'left']: hs * (can === 'pour' ? 0.62 : 0.5), width: hs * 0.6, height: hs * 0.4, scale: hamFlip ? '-1 1' : 'none', zIndex: 2 }}>
          <Box sx={{ width: '100%', height: '100%', transformOrigin: '20% 70%', animation: reduce ? 'none' : can === 'pour' ? 'fmTilt .9s ease-in-out infinite' : can === 'carry' && walking ? 'fmSwing .32s ease-in-out infinite' : can === 'put' ? 'fmPut .42s ease-in forwards' : 'none' }}><Box component="img" src={canSprite()} alt="" sx={{ ...PIX, width: '100%', height: '100%' }} /></Box>
          {can === 'pour' && !reduce && [0, 1, 2, 3, 4].map((k) => <Box key={k} sx={{ position: 'absolute', top: hs * 0.12, right: -hs * 0.08 - k * 3, width: 4, height: 7, borderRadius: '50%', bgcolor: '#5aa9f0', animation: `fmDrop .5s linear ${k * 0.1}s infinite` }} />)}
          {can === 'fill' && !reduce && [0, 1, 2].map((k) => <Box key={k} sx={{ position: 'absolute', top: -hs * 0.3, left: '45%', width: 3, height: 7, borderRadius: '50%', bgcolor: '#7fb6e6', animation: `fmDrop .4s linear ${k * 0.13}s infinite` }} />)}
        </Box>
      )}
      {bubble && <Box sx={{ position: 'absolute', left: '50%', bottom: hs + 2, translate: '-50% 0', whiteSpace: 'nowrap', px: '8px', py: '2px', borderRadius: '10px', bgcolor: '#fff', border: '2px solid #3a2618', fontFamily: jua, fontSize: '0.8rem', color: '#3a2618' }}>{bubble}</Box>}
    </Box>
  );

  return (
    <Dialog open={open} onClose={() => { if (!busyRef.current) onClose(); }} fullScreen PaperProps={{ className: 'cy-pop', sx: { backgroundImage: 'none' } }}>
      <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', pt: 'calc(env(safe-area-inset-top) + 10px)', boxSizing: 'border-box', ...KF }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px', px: '14px', pb: '8px' }}>
          <Typography sx={{ flex: 1, fontFamily: jua, fontSize: '1.2rem', color: 'var(--cy-title)' }}>{header}</Typography>
          <Box sx={{ px: '9px', py: '3px', borderRadius: '10px', bgcolor: 'var(--cy-bar)', border: '1.5px solid var(--cy-line)', fontFamily: font, fontSize: '0.78rem', fontWeight: 700, color: 'var(--cy-text)' }}>🪙 {coins}</Box>
          <Box component="button" type="button" onClick={() => { if (!busyRef.current) onClose(); }} aria-label="집으로" sx={{ minWidth: 44, height: 44, borderRadius: '12px', border: '1.5px solid var(--cy-line)', bgcolor: 'var(--cy-bar)', color: 'var(--cy-text)', fontFamily: jua, fontSize: '0.85rem', cursor: 'pointer', px: '8px' }}>🏠 집으로</Box>
        </Box>
        <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto', px: '14px', pb: 'calc(env(safe-area-inset-bottom) + 16px)' }}>
          <Box ref={setBoxEl} sx={{ width: '100%' }}>{W > 0 && view === 'sign' && (
            <Box data-farm-scene="sign" sx={{ position: 'relative', width: W, height: H, borderRadius: '16px', overflow: 'hidden', border: '3px solid var(--cy-line)', boxSizing: 'border-box' }}>
              <svg width={W} height={H} aria-hidden="true" style={{ position: 'absolute', left: 0, top: 0 }}>
                <rect width={W} height={H * 0.2} fill="#bfe6ff" /><circle cx={W * 0.85} cy={H * 0.07} r={W * 0.045} fill="#ffe27a" />
                <ellipse cx={W * 0.22} cy={H * 0.07} rx={W * 0.1} ry={W * 0.03} fill="#fff" opacity=".9" />
                <path d={`M0 ${H * 0.2} Q ${W * 0.25} ${H * 0.13} ${W * 0.5} ${H * 0.19} T ${W} ${H * 0.17} V ${H} H 0 Z`} fill="#94d07a" />
                <path d={`M ${-10} ${H * 0.66} L ${W * 0.5} ${H * 0.66} L ${W + 10} ${H * 0.3}`} fill="none" stroke="#d9b98a" strokeWidth={W * 0.09} strokeLinejoin="round" strokeLinecap="round" />
                <path d={`M ${W * 0.5} ${H * 0.66} L ${W + 10} ${H * 0.96}`} fill="none" stroke="#d9b98a" strokeWidth={W * 0.09} strokeLinecap="round" opacity=".75" />
                {[[0.08, 0.3], [0.3, 0.42], [0.78, 0.55], [0.2, 0.86], [0.66, 0.84], [0.9, 0.7]].map(([x, y], i) => <g key={i} fill="#6fb85a"><rect x={x * W} y={y * H} width="2" height="5" /><rect x={x * W + 4} y={y * H + 1} width="2" height="4" /><rect x={x * W - 4} y={y * H + 2} width="2" height="3" /></g>)}
                {/* 목장 쪽: 공사 중 울타리 */}
                {[0, 1, 2].map((k) => <rect key={k} x={W * (0.8 + k * 0.06)} y={H * 0.83} width={W * 0.025} height={H * 0.08} fill="#e9d6b0" stroke="#9c6a3c" />)}
                <rect x={W * 0.79} y={H * 0.855} width={W * 0.18} height={H * 0.02} fill="#f5d63a" stroke="#3a2618" />
              </svg>
              <Box sx={{ position: 'absolute', left: 8, top: 6, px: '8px', py: '2px', borderRadius: '8px', bgcolor: '#fffdf4', border: '2px solid #b08a5a', fontFamily: jua, fontSize: '0.78rem', color: '#6b4429', zIndex: 2 }}>🪧 {me}의 농장</Box>
              {/* 표지판(판을 눌러 바로 이동) */}
              {(() => {
                const sw = Math.round(W * 0.3), sh = Math.round((sw * 44) / 34), sx = W * 0.5 - sw / 2, sy = H * 0.66 - sh + 6, k = sw / 34;
                const boards = [['flower', '🌷 꽃밭', 6, 3, true], ['veg', '텃밭 🥕', 16, 9, false], ['ranch', '목장 🐄', 26, 9, false]];
                return (
                  <Box sx={{ position: 'absolute', left: sx, top: sy, width: sw, height: sh, zIndex: Math.round(H * 0.66) }}>
                    <Box component="img" src={signpostSprite()} alt="" sx={{ ...PIX, width: sw, height: sh }} />
                    {boards.map(([to, t, y, x]) => (
                      <Box key={to} component="button" type="button" data-sign={to} onClick={() => (to === 'ranch' ? ranch() : travel(to))} disabled={busy}
                        sx={{ position: 'absolute', left: x * k - 8, top: y * k - 6, width: 22 * k + 16, height: 6 * k + 12, p: 0, border: 'none', bgcolor: 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: jua, fontSize: '0.7rem', color: to === 'ranch' ? '#8a6a4a' : '#4a2e12', WebkitTapHighlightColor: 'transparent' }}>{t}</Box>
                    ))}
                  </Box>
                );
              })()}
              <Box sx={{ position: 'absolute', right: 8, top: H * 0.22, px: '7px', py: '2px', borderRadius: '8px', bgcolor: 'rgba(255,253,244,0.95)', border: '1.5px solid #b08a5a', fontFamily: font, fontSize: '0.66rem', fontWeight: 700, color: '#5a3a20', zIndex: 3, pointerEvents: 'none' }}>🥕 텃밭 가는 길</Box>
              <Box sx={{ position: 'absolute', right: 8, bottom: 8, px: '7px', py: '2px', borderRadius: '8px', bgcolor: 'rgba(255,253,244,0.95)', border: '1.5px solid #b08a5a', fontFamily: font, fontSize: '0.66rem', fontWeight: 700, color: '#8a6a4a', zIndex: 3, pointerEvents: 'none' }}>🚧 목장 공사 중</Box>
              <Box sx={{ position: 'absolute', left: 8, top: H * 0.66 + W * 0.06, px: '7px', py: '2px', borderRadius: '8px', bgcolor: 'rgba(255,253,244,0.95)', border: '1.5px solid #b08a5a', fontFamily: font, fontSize: '0.66rem', fontWeight: 700, color: '#5a3a20', zIndex: 3, pointerEvents: 'none' }}>← 🌷 꽃밭</Box>
              {hamEl}
            </Box>
          )}
          {W > 0 && view === 'veg' && (
            <Box data-farm-scene="veg" sx={{ position: 'relative', width: W, height: H, borderRadius: '16px', overflow: 'hidden', border: '3px solid var(--cy-line)', boxSizing: 'border-box' }}>
              {/* 하늘·울타리 + 밟아 다진 흙길 바닥 + 두둑 9개(진짜 흙 질감: 이랑·얼룩·돌 / 물 먹으면 진하게 / 마르면 갈라짐) */}
              <svg width={W} height={W * 0.22} aria-hidden="true" style={{ position: 'absolute', left: 0, top: 0 }}>
                <rect width={W} height={W * 0.22} fill="#bfe6ff" /><circle cx={W * 0.86} cy={W * 0.07} r={W * 0.045} fill="#ffe27a" />
                <ellipse cx={W * 0.55} cy={W * 0.06} rx={W * 0.09} ry={W * 0.025} fill="#fff" opacity=".85" />
                <rect y={W * 0.15} width={W} height={W * 0.07} fill="#8fc463" />
                {Array.from({ length: 14 }, (_, i) => <rect key={i} x={i * (W / 13) - 4} y={W * 0.1} width={W / 20} height={W * 0.1} rx="2" fill="#f3e1c2" stroke="#b08a5a" strokeWidth="1.2" />)}
                <rect y={W * 0.13} width={W} height={W * 0.018} fill="#e7cfa4" />
              </svg>
              <Box component="img" src={pathGround(Math.ceil(W / 3), Math.ceil((H - W * 0.2) / 3))} alt="" sx={{ ...PIX, position: 'absolute', left: 0, top: W * 0.2, width: Math.ceil(W / 3) * 3, height: Math.ceil((H - W * 0.2) / 3) * 3 }} />
              <svg width={W} height={H} aria-hidden="true" style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none' }}>
                {/* 울타리 밑 풀·길가 풀 */}
                {Array.from({ length: 22 }, (_, k) => { const x = (k * 0.047 + ((k * 37) % 7) * 0.004) * W, y = W * 0.205 + (k % 3) * 2; return <g key={k} fill={k % 2 ? '#6fb85a' : '#5ea84a'}><rect x={x} y={y} width="2" height="5" /><rect x={x + 3} y={y + 1} width="2" height="4" /></g>; })}
                {/* 두둑 그림자 */}
                {ROWS.flatMap((ry) => COLS.map((cx) => <ellipse key={`${cx}${ry}`} cx={cx * W + 3} cy={ry * W - bedImgH * 9 / 22 + bedImgH + 1} rx={bedW * 0.5} ry={W * 0.012} fill="#6b4f33" opacity=".28" />))}
              </svg>
              <Box sx={{ position: 'absolute', left: tub.x - W * 0.055, top: tub.y - W * 0.135, width: W * 0.11, height: W * 0.132, zIndex: Math.round(tub.y) - 1, pointerEvents: 'none' }}>
                <Box component="img" src={waterTubSprite()} alt="" sx={{ ...PIX, width: '100%', height: '100%' }} />
                {!can && <Box component="img" src={canSprite()} alt="" sx={{ ...PIX, position: 'absolute', left: '-34%', top: '48%', width: '58%', height: '40%' }} />}
              </Box>
              <Box component="button" type="button" data-back="sign" onClick={() => travel('sign')} disabled={busy}
                sx={{ position: 'absolute', left: 6, top: 6, minHeight: 34, px: '8px', borderRadius: '10px', border: '1.5px solid #b08a5a', bgcolor: 'rgba(255,253,244,0.95)', fontFamily: font, fontSize: '0.7rem', fontWeight: 700, color: '#5a3a20', cursor: 'pointer', zIndex: 3000 }}>← 🪧 갈림길</Box>
              <Box sx={{ position: 'absolute', right: 8, top: 8, px: '8px', py: '2px', borderRadius: '8px', bgcolor: '#fffdf4', border: '2px solid #b08a5a', fontFamily: jua, fontSize: '0.78rem', color: '#6b4429', zIndex: 3000 }}>🥕 {me}의 텃밭</Box>

              {farm.plots.map((p, i) => {
                const { cx, cy } = spot(i), st = vStageOf(p), pest = vPestOf(p, today), dead = isVDead(p, today), dry = !dead && (isVDry(p, today) || (!!pest && pest.age >= 1)), life = lifeOf(p, today);
                const act = action?.i === i ? action.kind : null, v = p && vegOf(p.veg), hasHand = covered(farm, i);
                const anim = reduce ? 'none' : act === 'water' ? 'fmWiggle .5s 3' : act === 'plant' ? 'fmPop .45s ease-out' : act === 'catch' ? 'fmWiggle .25s 3' : act === 'pull' ? 'fmWiggle .2s 5' : st === 3 ? `fmSway ${2.2 + i * 0.3}s ease-in-out infinite` : 'none';
                const wet = !!p && !dead && (p.w === today || p.fw === today), parched = dead || (!!p && dry);
                const by = cy - (bedImgH * 9) / 22, bot = by + bedImgH;
                const label = !p ? '＋ 심기'
                  : dead ? '💀 말라 버렸어요 · 뽑기'
                  : pest ? `🐛 잡아 줘! ${'♥'.repeat(life)}${'♡'.repeat(3 - life)}`
                  : st === 3 ? `${v.emoji} 수확!`
                  : `${v.emoji} ${Math.min(p.pts, v.need)}/${v.need}${dry ? ' 🥀' : ''}${p.w === today ? ' 💧' : ''}`;
                return (
                  <Box key={i}>
                    <Box sx={{ position: 'absolute', left: cx - bedW / 2, top: by, width: bedW, height: bedImgH, zIndex: 2, pointerEvents: 'none' }}>
                      <Box component="img" src={soilBed(parched ? 'dry' : 'plain', i)} alt="" sx={{ ...PIX, position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
                      <Box component="img" src={soilBed('wet', i)} alt="" sx={{ ...PIX, position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: wet || act === 'water' ? 1 : 0, transition: 'opacity 1.4s ease-in' }} />
                      {act === 'water' && !reduce && [0, 1].map((k) => <Box key={k} sx={{ position: 'absolute', left: '22%', top: '10%', width: '56%', height: '55%', borderRadius: '50%', border: '2px solid rgba(190,225,250,0.9)', animation: `fmRipple .9s ease-out ${k * 0.45}s infinite` }} />)}
                      {act === 'plant' && !reduce && [-16, -7, 6, 15].map((dx, k) => <Box key={k} sx={{ position: 'absolute', left: '48%', top: '25%', width: 4, height: 4, bgcolor: k % 2 ? '#7a4c2e' : '#a37045', '--dx': `${dx}px`, animation: `fmDirt .6s ease-out ${k * 0.05}s forwards` }} />)}
                    </Box>
                    {hasHand && <Box aria-hidden="true" sx={{ position: 'absolute', left: cx + bedW / 2 - 15, top: bot - 15, fontSize: '0.66rem', zIndex: 3, pointerEvents: 'none' }}>👩‍🌾</Box>}
                    {p && (
                      <Box sx={{ position: 'absolute', left: cx - pw / 2, top: cy + bedTopH * 0.18 - ph, width: pw, height: ph, zIndex: Math.round(cy), pointerEvents: 'none' }}>
                        <Box sx={{ width: '100%', height: '100%', transformOrigin: '50% 100%', animation: anim }}>
                          <Box component="img" src={vegSprite(p.veg, st, { dry, dead })} alt="" sx={{ ...PIX, width: '100%', height: '100%' }} />
                        </Box>
                      </Box>
                    )}
                    {p && pest && !dead && (
                      <>
                        <Box sx={{ position: 'absolute', left: cx - 13, top: cy - ph * (st >= 2 ? 0.45 : 0.22), width: 26, height: 15, zIndex: Math.round(cy) + 2, pointerEvents: 'none' }}>
                          <Box sx={{ width: '100%', height: '100%', animation: reduce ? 'none' : 'fmCrawl 2.4s linear infinite' }}><Box component="img" src={pestSprite('bug', Math.floor(tick / 2))} alt="" sx={{ ...PIX, width: '100%', height: '100%' }} /></Box>
                        </Box>
                        <Box aria-hidden="true" sx={{ position: 'absolute', left: cx + pw * 0.25, top: cy - ph * (st >= 2 ? 0.85 : 0.5) - 4, zIndex: 2500, fontFamily: jua, fontSize: '1.1rem', color: '#e0344b', textShadow: '0 0 3px #fff, 0 0 3px #fff', animation: reduce ? 'none' : 'fmAlert .8s ease-in-out infinite', pointerEvents: 'none' }}>!</Box>
                      </>
                    )}
                    {st === 3 && !reduce && <Box aria-hidden="true" sx={{ position: 'absolute', left: cx + pw * 0.3, top: cy - ph * 0.85, fontSize: '0.8rem', animation: 'fmFloat 2.4s ease-out infinite', animationDelay: `${i * 0.6}s`, zIndex: 2400, pointerEvents: 'none' }}>✨</Box>}
                    <Box component="button" type="button" data-plot={i} onClick={() => onPlot(i)} aria-label={p ? `${v.name} ${dead ? '죽음' : VSTAGES[Math.max(0, st)]}${pest ? ' 벌레 있음' : ''}${dry ? ' (시듦)' : ''}` : '빈 밭'}
                      sx={{ position: 'absolute', left: cx - bedW / 2, top: cy - ph * 0.8, width: bedW, height: bot + 9 - (cy - ph * 0.8), p: 0, border: 'none', bgcolor: 'transparent', cursor: 'pointer', zIndex: 2600, WebkitTapHighlightColor: 'transparent' }}>
                      <Box component="span" sx={{ position: 'absolute', left: '50%', bottom: 0, translate: '-50% 0', whiteSpace: 'nowrap', px: '6px', py: '1px', borderRadius: '9px', bgcolor: pest || dead ? 'rgba(255,236,236,0.96)' : 'rgba(255,253,244,0.94)', border: `1.5px solid ${pest || dead ? '#e0344b' : dry ? '#c98b2a' : '#b08a5a'}`, fontFamily: font, fontSize: '0.6rem', fontWeight: 700, color: pest || dead ? '#b0182c' : '#5a3a20', lineHeight: 1.5 }}>{label}</Box>
                    </Box>
                  </Box>
                );
              })}

              {/* 농부들 */}
              {hands.map((h, k) => {
                const lv = handLevel(farm.hands[k]), fr = h.mode === 'walk' || h.mode === 'water' ? tick : 0;
                return (
                  <Box key={k} component="button" type="button" data-hand={k} onClick={() => { setHandTip(k); later(() => setHandTip((x) => (x === k ? null : x)), 2600); }} aria-label={`${k + 1}번 농부`}
                    sx={{ position: 'absolute', left: h.x - fs / 2, top: h.y - fs * 0.85, width: fs, height: fs * 0.85, p: 0, border: 'none', bgcolor: 'transparent', cursor: 'pointer', transition: `left ${h.dur}ms linear, top ${h.dur}ms linear`, zIndex: Math.round(h.y) + 1, WebkitTapHighlightColor: 'transparent' }}>
                    <Box component="img" src={farmerSprite(lv, h.mode === 'walk' ? 'walk' : h.mode === 'water' ? 'water' : 'idle', fr)} alt="" sx={{ ...PIX, width: '100%', height: '100%', transform: h.flip ? 'scaleX(-1)' : 'none' }} />
                    {handTip === k && <Box component="span" sx={{ position: 'absolute', left: '50%', bottom: '100%', translate: '-50% 0', whiteSpace: 'nowrap', px: '7px', py: '2px', borderRadius: '9px', bgcolor: '#fff', border: '2px solid #3a2618', fontFamily: jua, fontSize: '0.72rem', color: '#3a2618' }}>Lv{lv} {HAND_LOOKS[lv]}{lv < 5 ? ` · ${nextLevelIn(farm.hands[k])}일 뒤 레벨업` : ''}</Box>}
                    {h.mode === 'water' && !reduce && <Box component="span" aria-hidden="true" sx={{ position: 'absolute', right: h.flip ? 'auto' : -4, left: h.flip ? -4 : 'auto', top: 0, fontSize: '0.7rem', animation: 'fmFloat 1.2s ease-out infinite' }}>💧</Box>}
                  </Box>
                );
              })}
              {poof && (
                <Box aria-hidden="true" sx={{ position: 'absolute', left: poof.x - 40, top: poof.y - 16, width: 80, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '2px', zIndex: 2200, pointerEvents: 'none', animation: reduce ? 'none' : poof.icon ? 'fmFly 1.1s ease-out forwards' : 'fmFloat .9s ease-out forwards' }}>
                  {poof.icon && <Box component="img" src={cropIcon(poof.icon)} alt="" sx={{ ...PIX, width: 28, height: 28 }} />}
                  <Box sx={{ fontFamily: jua, fontSize: '0.95rem', color: '#5a3a20', textShadow: '0 0 4px #fff, 0 0 4px #fff' }}>{poof.t}</Box>
                </Box>
              )}
              {hamEl}
            </Box>
          )}</Box>

          {view === 'sign' && (
            <Box sx={{ mt: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <Typography sx={{ fontSize: '0.78rem', color: 'var(--cy-muted)', fontFamily: font }}>표지판을 누르거나 아래에서 바로 골라요.</Typography>
              <Box sx={{ display: 'flex', gap: '8px' }}>
                <Box component="button" type="button" disabled={busy} onClick={() => travel('flower')} sx={btn('#ff8fb0', { flex: 1 })}>🌷 꽃밭</Box>
                <Box component="button" type="button" disabled={busy} onClick={() => travel('veg')} sx={btn('#5cb85c', { flex: 1 })}>🥕 텃밭</Box>
                <Box component="button" type="button" onClick={ranch} sx={btn('var(--cy-line)', { flex: 1, color: 'var(--cy-text)' })}>🐄 목장(곧)</Box>
              </Box>
            </Box>
          )}

          {view === 'veg' && picker && (
            <Box sx={{ mt: '10px', p: '12px', borderRadius: '14px', border: '1.5px solid var(--cy-line)', bgcolor: 'var(--cy-bar)' }}>
              <Typography sx={{ fontFamily: jua, fontSize: '0.95rem', color: 'var(--cy-title)', mb: '8px' }}>무엇을 심을까요?</Typography>
              {seedsHave.length ? (
                <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '8px' }}>
                  {seedsHave.map((v) => (
                    <Box key={v.id} component="button" type="button" data-seed={v.id} onClick={() => doPlant(picker.i, v.id)}
                      sx={{ minHeight: 84, borderRadius: '12px', border: '1.5px solid var(--cy-line)', bgcolor: '#fffdf6', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '2px', p: '4px' }}>
                      <Box component="img" src={vegSprite(v.id, 3)} alt="" sx={{ ...PIX, width: 30, height: 40 }} />
                      <Typography sx={{ fontFamily: font, fontSize: '0.68rem', fontWeight: 700, color: '#5a3a20' }}>{v.name} ×{farm.seeds[v.id]}</Typography>
                    </Box>
                  ))}
                </Box>
              ) : <Typography sx={{ fontSize: '0.82rem', color: 'var(--cy-text)', fontFamily: font }}>씨앗이 없어요. 아래 🌱 씨앗 가게에서 사 오세요!</Typography>}
              <Box component="button" type="button" onClick={() => { setPicker(null); setTab('seed'); }} sx={btn('#5cb85c', { mt: '10px', width: '100%' })}>🌱 씨앗 가게 보기</Box>
            </Box>
          )}

          {view === 'veg' && (
            <Box sx={{ mt: '12px' }}>
              <Box role="tablist" sx={{ display: 'flex', gap: '6px', mb: '8px' }}>
                {[['inv', '📦 창고'], ['seed', '🌱 씨앗 가게'], ['hand', `👩‍🌾 농부 ${farm.hands.length}/${FARM.maxHands}`]].map(([k, t]) => (
                  <Box key={k} component="button" type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
                    sx={{ flex: 1, minHeight: 40, borderRadius: '12px', cursor: 'pointer', fontFamily: jua, fontSize: '0.84rem', border: `1.5px solid ${tab === k ? 'var(--cy-title)' : 'var(--cy-line)'}`, bgcolor: tab === k ? 'var(--cy-title)' : 'var(--cy-bar)', color: tab === k ? 'var(--cy-on, #fff)' : 'var(--cy-text)' }}>{t}</Box>
                ))}
              </Box>
              {tab === 'inv' && (
                <Box>
                  <Typography sx={{ fontSize: '0.74rem', color: 'var(--cy-muted)', fontFamily: font, mb: '6px' }}>수확한 채소가 여기 쌓여요. 지금은 팔 수 있고(오늘 {soldToday}/{FARM.sellCap}코인), 곧 지하 주방에서 요리 재료가 돼요.</Typography>
                  {VEGGIES.some((v) => farm.inv[v.id]) ? (
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      {VEGGIES.filter((v) => farm.inv[v.id]).map((v) => (
                        <Box key={v.id} sx={{ display: 'flex', alignItems: 'center', gap: '8px', p: '6px 8px', borderRadius: '12px', border: '1.5px solid var(--cy-line)', bgcolor: 'var(--cy-bar)' }}>
                          <Box component="img" src={cropIcon(v.id)} alt="" sx={{ ...PIX, width: 32, height: 32 }} />
                          <Typography sx={{ flex: 1, fontFamily: font, fontSize: '0.84rem', fontWeight: 700, color: 'var(--cy-text)' }}>{v.name} ×{farm.inv[v.id]}<Box component="span" sx={{ ml: '6px', fontSize: '0.7rem', color: 'var(--cy-muted)', fontWeight: 400 }}>개당 {sellOf(v.id)}코인</Box></Typography>
                          <Box component="button" type="button" data-sell={v.id} disabled={sending} onClick={() => sell(v.id, 1)} sx={btn('#f5b83d', { minHeight: 38, px: '10px', color: '#4a2e12', fontSize: '0.8rem' })}>1개 팔기</Box>
                          <Box component="button" type="button" disabled={sending} onClick={() => sell(v.id, farm.inv[v.id])} sx={btn('#e08a1c', { minHeight: 38, px: '10px', fontSize: '0.8rem' })}>전부</Box>
                        </Box>
                      ))}
                    </Box>
                  ) : <Typography sx={{ fontSize: '0.82rem', color: 'var(--cy-text)', fontFamily: font }}>아직 비어 있어요. 다 익은 채소를 눌러 수확하세요!</Typography>}
                </Box>
              )}
              {tab === 'seed' && (
                <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '8px' }}>
                  {VEGGIES.map((v) => (
                    <Box key={v.id} sx={{ p: '8px', borderRadius: '12px', border: '1.5px solid var(--cy-line)', bgcolor: 'var(--cy-bar)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <Box sx={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                        <Box component="img" src={vegSprite(v.id, 3)} alt="" sx={{ ...PIX, width: 30, height: 40 }} />
                        <Box sx={{ minWidth: 0 }}>
                          <Typography sx={{ fontFamily: jua, fontSize: '0.9rem', color: 'var(--cy-title)' }}>{v.emoji} {v.name}{farm.seeds[v.id] ? ` ×${farm.seeds[v.id]}` : ''}</Typography>
                          <Typography sx={{ fontFamily: font, fontSize: '0.64rem', color: 'var(--cy-muted)', lineHeight: 1.35 }}>물 {v.need}번 · 수확 {v.yield}개 · 재료값 {valueOf(v.id)}</Typography>
                        </Box>
                      </Box>
                      <Box sx={{ display: 'flex', gap: '6px' }}>
                        <Box component="button" type="button" data-buy={v.id} disabled={sending} onClick={() => buy(v.id, 1)} sx={btn('#5cb85c', { flex: 1, minHeight: 38, fontSize: '0.8rem' })}>1개 {v.price}</Box>
                        <Box component="button" type="button" disabled={sending} onClick={() => buy(v.id, 3)} sx={btn('#3e8e41', { flex: 1, minHeight: 38, fontSize: '0.8rem' })}>3개 {v.price * 3}</Box>
                      </Box>
                    </Box>
                  ))}
                </Box>
              )}
              {tab === 'hand' && (
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <Typography sx={{ fontSize: '0.74rem', color: 'var(--cy-muted)', fontFamily: font, lineHeight: 1.55 }}>농부 한 명이 밭 {FARM.perHand}칸에 매일 물을 주고 벌레를 잡아요(심기·수확은 직접). 일당은 일한 날 하루 {FARM.wage}코인, 일할수록 레벨이 올라 모습이 바뀌고 4레벨부터 하루 두 번 물을 줘요.</Typography>
                  {farm.hands.map((h, k) => {
                    const lv = handLevel(h);
                    return (
                      <Box key={k} sx={{ display: 'flex', alignItems: 'center', gap: '10px', p: '6px 10px', borderRadius: '12px', border: '1.5px solid var(--cy-line)', bgcolor: 'var(--cy-bar)' }}>
                        <Box component="img" src={farmerSprite(lv)} alt="" sx={{ ...PIX, width: 52, height: 44 }} />
                        <Box sx={{ flex: 1 }}>
                          <Typography sx={{ fontFamily: jua, fontSize: '0.9rem', color: 'var(--cy-title)' }}>{k + 1}번 농부 · Lv{lv} {HAND_LOOKS[lv]}</Typography>
                          <Typography sx={{ fontFamily: font, fontSize: '0.7rem', color: 'var(--cy-muted)' }}>{k * FARM.perHand + 1}~{Math.min(FARM.plots, (k + 1) * FARM.perHand)}번 칸 · 일한 날 {h.days}일 · 하루 물 {handRate(lv)}번{lv < 5 ? ` · ${nextLevelIn(h)}일 뒤 레벨업` : ''}</Typography>
                        </Box>
                      </Box>
                    );
                  })}
                  {hirePrice !== undefined && (farm.hands.length * FARM.perHand < FARM.plots ? (
                    <Box component="button" type="button" data-hire="1" disabled={sending} onClick={hire} sx={btn('#5aa9f0')}>👩‍🌾 {farm.hands.length + 1}번 농부 고용 · {hirePrice ? `${hirePrice}코인` : '첫 농부는 무료!'}</Box>
                  ) : <Typography sx={{ fontSize: '0.76rem', color: 'var(--cy-muted)', fontFamily: font }}>지금 밭은 농부 {farm.hands.length}명이면 다 돌봐요. 밭이 넓어지면(다음 업데이트) 더 고용할 수 있어요.</Typography>)}
                </Box>
              )}
            </Box>
          )}
        </Box>
        {toast && (
          <Box role="status" sx={{ position: 'fixed', left: 12, right: 12, mx: 'auto', width: 'fit-content', maxWidth: 'calc(100% - 24px)', bottom: 'calc(env(safe-area-inset-bottom) + 24px)', px: '16px', py: '10px', borderRadius: '16px', bgcolor: 'rgba(40,30,20,0.9)', color: '#fff', fontFamily: font, fontSize: '0.84rem', fontWeight: 700, zIndex: 5, textAlign: 'center' }}>{toast}</Box>
        )}
      </Box>
    </Dialog>
  );
}
