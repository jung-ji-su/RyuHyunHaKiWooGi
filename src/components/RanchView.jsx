// 햄찌 목장(2026-12-09, 농장 2단계, 1.0.254) — FarmDialog 안의 한 장소(갈림길 표지판 → 목장).
// 우리 6칸(3×2, 울타리·여물통)에 동물이 돌아다닌다. 우리를 누르면 아래에 동물 카드: 밥 주기(사료·창고 채소) · 도축 · 묻어 주기.
// 굶은 지 1일부터 "배고파요" 말풍선(♥ = 남은 날), 3일이면 묘비. 도축·묻기는 영혼이 날개 달고 하늘로 올라가는 연출.
// 목동은 공용 훅 useFieldHelpers로 길을 따라 돌아다니며 맡은 우리에 사료 양동이를 들고 가는 연출(실제 밥은 열 때 tendRanch 정산).
// 규칙·저장은 lib/ranch.js, 그림은 lib/farmSprites.js(animalSprite·tombSprite·farmerSprite 'herd'). 위치는 left/top px.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Box, Typography } from '@mui/material';
import {
  ANIMALS, RANCH, HERDER_LOOKS, animalOf, ranchOf, hungryDays, isStarved, isAdult, fedToday, lifeLeft, rCovered,
  buyAnimal, buyFeed, feedAnimal, butcherAnimal, buryAnimal, hireHerder, tendRanch, buyRanchLand, buildUp, BUILDINGS, capOf, countIn, maxHerders,
  ranchView, helpFeed, helpsSince,
} from '../lib/ranch';
import { VEGGIES, handLevel, nextLevelIn, goodOf, lvOf, nextLand } from '../lib/farm';
import { Building, BuildFx, LandLot, BUILD_KF } from './FarmBuild';
import { animalSprite, tombSprite, farmerSprite, cropIcon, pathGround, ANI_W, ANI_H } from '../lib/farmSprites';
import { walkDirOf } from '../lib/walkDir';
import { TickImg, HamImg } from './TickImg';
import useFieldHelpers from '../hooks/useFieldHelpers';
import useWorkFlow, { WORK_SPEED } from '../hooks/useWorkFlow';
import { LevelChip, LevelUp, LockTag } from './FarmLevel';
import { LOCKED_IMG } from '../lib/farmSprites';
import SceneSeason from './SceneSeason';
import { seasonIdOf } from '../lib/seasonEvent';
import useBuyConfirm from './BuyConfirm';

const font = "'Noto Sans KR',sans-serif", jua = "'Jua',sans-serif";
const PIX = { display: 'block', imageRendering: 'pixelated', userSelect: 'none', pointerEvents: 'none' };
// 우리 배치(장면 폭 W 비율): 가운데 x, 위쪽 y, 크기. 길: 위 가로 길 TOPY, 줄마다 우리 앞 가로 길, 왼쪽 세로 길 LANE
// 땅 넓히기(1.0.264): 우리 줄이 0.44W 간격으로 아래에 붙는다(2~4줄). 건물 자리: 닭장 왼쪽 언덕 · 외양간(헛간) 오른쪽 언덕
const PCX = [0.18, 0.5, 0.82], PW = 0.28, PH = 0.27, TOPY = 0.3, LANE = 0.025, HR = 1.22, RSTEP = 0.44, LOT = 0.3;
const ptop = (r) => 0.36 + r * RSTEP;
const BLD = { coop: { x: 0.3, bottom: 0.225, w: 0.13 }, barn: { x: 0.76, bottom: 0.2, w: 0.16 } };
const KF = {
  '@keyframes rnSoul': { '0%': { transform: 'translate(0,0)', opacity: 0 }, '12%': { opacity: 0.95 }, '30%': { transform: 'translate(-6px,-40px)' }, '55%': { transform: 'translate(6px,-90px)' }, '80%': { transform: 'translate(-4px,-140px)', opacity: 0.8 }, '100%': { transform: 'translate(0,-200px)', opacity: 0 } },
  '@keyframes rnWing': { '0%,100%': { transform: 'scaleY(1)' }, '50%': { transform: 'scaleY(.55)' } },
  '@keyframes rnHalo': { '0%,100%': { opacity: 0.7 }, '50%': { opacity: 1 } },
  '@keyframes rnBeam': { '0%': { opacity: 0 }, '20%': { opacity: 0.55 }, '80%': { opacity: 0.4 }, '100%': { opacity: 0 } },
  '@keyframes rnHop': { '0%,100%': { transform: 'translateY(0)' }, '40%': { transform: 'translateY(-10px)' } },
  '@keyframes rnBob': { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-2px)' } },
  '@keyframes rnFly': { '0%': { transform: 'translate(0,0) scale(1)', opacity: 1 }, '100%': { transform: 'translate(0,-56px) scale(.7)', opacity: 0 } },
  '@keyframes rnShake': { '0%,100%': { transform: 'rotate(0)' }, '25%': { transform: 'rotate(-4deg)' }, '75%': { transform: 'rotate(4deg)' } },
  '@keyframes rnPulse': { '0%,100%': { transform: 'scale(1)' }, '50%': { transform: 'scale(1.08)' } },
};
const reduceMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const jo = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return w + (c >= 0 && c <= 11171 && c % 28 ? a : b); };
const nameOf = (a) => { const s = animalOf(a.id); return isAdult(a) ? s.name : s.baby; };

// 동물들 — 걸음·프레임이 바뀔 때 목장 전체가 아니라 이 층만 다시 그린다. posRef = 지금 목적지(도축 영혼 자리용)
function RanchAnimals({ W, pens, penKey, pen, today, eating, as, reduce, posRef }) {
  const [pos, setPos] = useState({});
  useEffect(() => { posRef.current = pos; });
  useEffect(() => {
    if (!W) return undefined;
    const spotIn = (i) => { const p = pen(i); return { x: p.cx - p.w * 0.34 + Math.random() * p.w * 0.68, y: p.top + p.h * 0.45 + Math.random() * p.h * 0.45 }; };
    const init = {};
    pens.forEach((a, i) => { if (a && !isStarved(a, today)) init[a.k] = { ...spotIn(i), dur: 0, flip: Math.random() < 0.5, mode: 'idle' }; });
    setPos(init);   // eslint-disable-line react-hooks/set-state-in-effect -- 우리 구성이 바뀌면 자리를 새로 잡는다
    if (reduce) return undefined;
    let alive = true; const ts = [];
    const move = (a, i) => {
      ts.push(setTimeout(() => {
        if (!alive) return;
        if (!document.hidden) {
          const to = spotIn(i);
          setPos((ps) => { const cur = ps[a.k]; if (!cur) return ps; const d = Math.round(Math.hypot(to.x - cur.x, to.y - cur.y) * 18) + 300; ts.push(setTimeout(() => { if (alive) setPos((q) => (q[a.k] ? { ...q, [a.k]: { ...q[a.k], mode: 'idle' } } : q)); }, d)); return { ...ps, [a.k]: { ...to, dur: d, flip: to.x < cur.x, mode: 'walk' } }; });
        }
        move(a, i);
      }, 1800 + Math.random() * 3200));
    };
    pens.forEach((a, i) => { if (a && !isStarved(a, today)) move(a, i); });
    return () => { alive = false; ts.forEach(clearTimeout); };
  }, [penKey, W, reduce]);   // eslint-disable-line react-hooks/exhaustive-deps -- 우리 구성이 바뀔 때만
  return pens.map((a) => {
    const at = a && pos[a.k];
    if (!at || isStarved(a, today)) return null;
    const hd = hungryDays(a, today), left = lifeLeft(a, today), ad = isAdult(a), eat = eating[a.k], walkingA = at.mode === 'walk';
    return (
      <Box key={a.k} sx={{ position: 'absolute', width: as, height: (as * ANI_H) / ANI_W, pointerEvents: 'none' }}
        style={{ left: at.x - as / 2, top: at.y - (as * ANI_H) / ANI_W, transition: `left ${at.dur}ms linear, top ${at.dur}ms linear`, zIndex: Math.round(at.y) }}>
        <Box sx={{ width: '100%', height: '100%', animation: reduce ? 'none' : hd >= 2 ? 'rnShake .6s ease-in-out infinite' : 'none' }}>
          <TickImg ms={260} reduce={reduce || !(eat || walkingA)} src={(t) => animalSprite(a.id, ad, eat ? 'eat' : walkingA ? 'walk' : 'idle', t)} sx={{ ...PIX, width: '100%', height: '100%', transform: at.flip ? 'scaleX(-1)' : 'none', filter: hd >= 2 ? 'saturate(.6)' : 'none' }} />
        </Box>
        {!fedToday(a, today) && hd >= 1 && (
          <Box component="span" sx={{ position: 'absolute', left: '50%', bottom: '100%', translate: '-50% 0', whiteSpace: 'nowrap', px: '6px', py: '1px', borderRadius: '9px', bgcolor: hd >= 2 ? '#ffecec' : '#fff', border: `2px solid ${hd >= 2 ? '#e0344b' : '#3a2618'}`, fontFamily: jua, fontSize: '0.66rem', color: hd >= 2 ? '#b0182c' : '#3a2618', animation: reduce ? 'none' : 'rnPulse 1s ease-in-out infinite' }}>
            {hd >= 2 ? '배고파요!! ' : '배고파요… '}{'♥'.repeat(left)}{'♡'.repeat(RANCH.starve - left)}
          </Box>
        )}
      </Box>
    );
  });
}

// 목동들 — 걸음마다 바뀌는 위치·프레임을 여기서만 다시 그린다
function RanchHelpers({ W, field, hands, jobsOf, fs, reduce }) {
  const helpers = useFieldHelpers({ active: true, W, n: hands.length, field, reduce, jobsOf });
  const [tip, setTip] = useState(null), tipT = useRef(0);
  useEffect(() => () => clearTimeout(tipT.current), []);
  return helpers.map((h, k) => {
    const lv = handLevel(hands[k]);
    return (
      <Box key={k} component="button" type="button" data-herder={k} onClick={() => { setTip(k); clearTimeout(tipT.current); tipT.current = setTimeout(() => setTip(null), 2600); }} aria-label={`${k + 1}번 목동`}
        sx={{ position: 'absolute', width: fs, height: fs * 0.85, p: 0, border: 'none', bgcolor: 'transparent', cursor: 'pointer', WebkitTapHighlightColor: 'transparent' }}
        style={{ left: h.x - fs / 2, top: h.y - fs * 0.85, transition: `left ${h.dur}ms linear, top ${h.dur}ms linear`, zIndex: Math.round(h.y) + 1 }}>
        <TickImg ms={260} reduce={reduce || h.mode !== 'walk'} src={(t) => farmerSprite(lv, h.mode === 'walk' ? 'walk' : h.mode === 'water' ? 'water' : 'idle', t, false, 'herd')} sx={{ ...PIX, width: '100%', height: '100%', transform: h.flip ? 'scaleX(-1)' : 'none' }} />
        {tip === k && <Box component="span" sx={{ position: 'absolute', left: '50%', bottom: '100%', translate: '-50% 0', whiteSpace: 'nowrap', px: '7px', py: '2px', borderRadius: '9px', bgcolor: '#fff', border: '2px solid #3a2618', fontFamily: jua, fontSize: '0.72rem', color: '#3a2618' }}>Lv{lv} {HERDER_LOOKS[lv]}</Box>}
        {h.mode === 'water' && !reduce && <Box component="span" aria-hidden="true" sx={{ position: 'absolute', right: -4, top: 0, fontSize: '0.7rem', animation: 'rnFly 1.2s ease-out infinite' }}>🌾</Box>}
      </Box>
    );
  });
}

// guest(2026-12-14) = 상대 목장 구경 중인 내 이름. 그때 me·myData는 목장 주인(상대). 할 수 있는 건 밥 주기(무료, helpFeed)뿐.
export default function RanchView({ W, db, docRef, me, myData, farm, today, hamster, onPatch, onBack, guest = null }) {
  const reduce = reduceMotion();
  const [ranch, setRanch] = useState(() => (guest ? ranchView(myData, today) : ranchOf(myData)));
  const nRows = ranch.pens.length / RANCH.cols, lotStep = guest ? null : nextLand(ranch, 'ranch'), lotTop = W * (HR + (nRows - 2) * RSTEP);
  const H = Math.round(lotTop + (lotStep ? W * LOT : 0));
  const [dig, setDig] = useState(false), [fresh, setFresh] = useState(null), [build, setBuild] = useState(null);   // 땅 파는 중 · 새 우리 시작 번호 · 공사 { b, fx: 'busy'|'pop' }
  const [inv, setInv] = useState(() => farm.inv);
  const [coins, setCoins] = useState(() => Number(myData?.coins) || 0);
  const [sel, setSel] = useState(null), [tab, setTab] = useState('shop'), [confirm, setConfirm] = useState(false);
  const [toast, setToast] = useState(null), [busy, setBusy] = useState(false);
  const [ham, setHam] = useState(null), [hamDur, setHamDur] = useState(0), [hamFlip, setHamFlip] = useState(false), [walking, setWalking] = useState(false), [hamDir, setHamDir] = useState('f');
  const [hamFx, setHamFx] = useState(null), [bubble, setBubble] = useState(null), [pail, setPail] = useState(false), [milkNow, setMilkNow] = useState(false);
  const posRef = useRef({}), [eating, setEating] = useState({}), [souls, setSouls] = useState([]), [poof, setPoof] = useState(null);
  const [confirmBuy, buyAsk] = useBuyConfirm(coins);
  const timers = useRef([]), busyRef = useRef(false), hamRef = useRef(null), tended = useRef(false), soulId = useRef(0);
  const hs = Math.round(W * 0.15), as = Math.round(W * 0.15), fs = Math.round(W * 0.14);
  const home = useMemo(() => ({ x: W * 0.07, y: W * TOPY }), [W]);
  const pen = (i) => { const c = i % 3, r = Math.floor(i / 3); return { cx: W * PCX[c], top: W * ptop(r), w: W * PW, h: W * PH }; };
  const frontY = (r) => W * (ptop(r) + PH + 0.06);   // 우리 앞 가로 길
  const standOf = (i) => { const p = pen(i); return { x: p.cx - p.w * 0.28, y: frontY(Math.floor(i / 3)), left: false }; };
  const HL = [W * TOPY, ...Array.from({ length: nRows }, (_, r) => frontY(r))], lane = W * LANE;
  const routeTo = (from, to) => {
    if (!from) return [to];
    const near = (a, b) => Math.abs(a - b) < 2;
    if (near(from.y, to.y) && HL.some((h) => near(h, to.y))) return [to];
    return [{ x: lane, y: from.y }, { x: lane, y: to.y }, to];
  };
  const field = { HL, routeTo, standOf, wanderSpot: () => (Math.random() < 0.3 ? { x: lane, y: HL[Math.floor(Math.random() * HL.length)] } : { x: W * (0.08 + Math.random() * 0.86), y: HL[Math.floor(Math.random() * HL.length)] }) };
  useEffect(() => { hamRef.current = ham; });

  const later = (fn, ms) => { const id = setTimeout(fn, ms); timers.current.push(id); return id; };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => { if (W && !busyRef.current) { setHamDur(0); setHam(home); } }, [W, home]);    
  const say = (t, ms = 3000) => { setToast(t); later(() => setToast(null), ms); };
  const apply = (r, invN, c) => {
    if (r) setRanch(r); if (invN) setInv(invN); if (c !== undefined) setCoins(c);
    onPatch?.({ ...(r ? { ranch: r } : {}), ...(invN ? { farm: { ...farm, inv: invN } } : {}), ...(c !== undefined ? { coins: c } : {}) });
  };

  // 처음 들어올 때 목동 정산(+ 상대가 밥 준 동물이 있으면 알려 줌)
  useEffect(() => {
    if (tended.current || guest) return;
    tended.current = true;
    const seenKey = `ranchHelpSeen.${me}`, seen = Number(localStorage.getItem(seenKey)) || 0, r0 = ranchOf(myData), helped = helpsSince(r0, me, seen);
    if (helped) {
      const who = r0.pens.find((a) => a?.hb && a.hb !== me && a.ha > seen).hb;
      later(() => say(`💕 ${jo(who, '이', '가')} ${helped}마리에게 밥을 줬어요`, 3200), 500);
      try { localStorage.setItem(seenKey, String(Date.now())); } catch { /* 저장 못 해도 다음에 한 번 더 뜰 뿐 */ }
    }
    if (!r0.hands.length) return;
    tendRanch(db, docRef, me, today).then((r) => {
      if (!r.ok) { if (r.hungry) later(() => say('🤠 목동이 줄 밥이 없었어요', 3600), helped ? 3800 : 700); return; }
      apply({ ...ranchOf(myData), pens: r.pens, hands: r.hands, feed: r.feed, xp: r.xp }, r.inv, r.coins);
      const parts = [r.meals ? `밥 ${r.meals}번` : '', r.prods ? `생산물 ${r.prods}개` : ''].filter(Boolean).join(' · ');
      later(() => say(r.worked ? `🤠 목동이 일했어요${parts ? ` — ${parts}` : ''} · 일당 -${r.wage}코인${r.bought ? ` · 🌾 사료 ${r.bought}봉지 -${r.feedCost}코인` : ''}${r.hungry ? ' (밥이 모자란 날도 있었어요)' : ''}` : '🤠 코인이 모자라 목동이 쉬었어요', 3600), helped ? 3800 : 700);
    }).catch((e) => console.error('목동 정산 오류:', e));
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps -- 처음 한 번

  // 동물 돌아다니기(우리 안에서만) — RanchAnimals 안에서만 다시 그린다
  const penKey = ranch.pens.map((a) => (a ? `${a.k}:${isStarved(a, today) ? 'x' : isAdult(a) ? 'A' : 'b'}` : '-')).join(',');

  const herdJobs = (h) => ranch.pens.map((a, i) => (a && rCovered(ranch, i) && Math.floor(i / RANCH.perHand) === h && !isStarved(a, today) ? i : -1)).filter((i) => i >= 0);

  // ── 햄찌 걷기 ──
  const walkPath = (pts, cb, speed = WORK_SPEED) => {
    if (!hamster || reduce || !hamRef.current) { if (pts.length) { setHamDur(0); setHam(pts[pts.length - 1]); } cb(); return; }
    let t = 0, prev = hamRef.current;
    setWalking(true);
    pts.forEach((p) => { const d = Math.round(Math.hypot(p.x - prev.x, p.y - prev.y) * speed) + 60, from = prev; later(() => { if (Math.abs(p.x - from.x) > 1) setHamFlip(p.x < from.x); setHamDir(walkDirOf(from, p)); setHamDur(d); setHam(p); }, t); t += d; prev = p; });
    later(() => { setWalking(false); cb(); }, t);
  };
  const flow = useWorkFlow({ busyRef, setBusy, run: (j) => doFeed(j.i, j.food), goHome: () => idleHome() });
  const start = () => flow.begin();
  const done = () => flow.end();
  const rest = (ms = 800) => later(() => flow.end(), ms);   // 일이 끝나도 그 자리에 머문다(줄 선 우리가 있으면 바로 다음 밥)
  const idleHome = () => {   // 한동안 아무 일이 없을 때만 집으로(양동이도 내려놓는다)
    const h = hamRef.current;
    if (!h || Math.hypot(h.x - home.x, h.y - home.y) < 4) { setPail(false); return; }
    flow.begin();
    walkPath(routeTo(hamRef.current, home), () => { setHamFlip(false); setPail(false); flow.end(true); });
  };
  const fail = (t) => { say(t); setHamFx(null); setBubble(null); setPail(false); rest(300); };
  const soulUp = (a, x, y) => { const id = ++soulId.current; setSouls((s) => [...s, { id, ani: a.id, adult: isAdult(a), x, y }]); later(() => setSouls((s) => s.filter((q) => q.id !== id)), 3400); };

  const doFeed = (i, food) => {
    if (busyRef.current) { flow.enqueue({ i, food }); return; }   // 일하는 중에 고른 밥은 줄을 세워 차례로
    const a = ranch.pens[i];
    start(); setPail(true);
    walkPath(routeTo(hamRef.current, standOf(i)), () => {
      setMilkNow(isAdult(a) && (a.id === 'cow' || a.id === 'goat'));   // 다 큰 소·염소는 밥 주며 젖 짜기
      setHamFlip(false); setHamFx('bob'); setBubble(food === 'feed' || food === 'help' ? '냠냠 먹어~ 🌾' : `${VEGGIES.find((v) => v.id === food)?.emoji ?? ''} 먹어 봐!`);
      setEating((e) => ({ ...e, [a.k]: true }));
      (guest ? helpFeed(db, docRef, me, guest, i, today) : feedAnimal(db, docRef, me, i, food, today)).then((r) => {
        later(() => {
          setHamFx(null); setEating((e) => ({ ...e, [a.k]: false }));
          if (!r.ok) { fail(r.error === 'done' ? '오늘은 벌써 먹었어요' : r.error === 'nofood' ? '먹이가 없어요' : r.error === 'dead' ? '이미 하늘나라로 갔어요…' : '밥을 주지 못했어요'); return; }
          if (guest) setRanch((x) => ({ ...x, pens: x.pens.map((q, k) => (k === i ? r.animal : q)), xp: x.xp + 1 }));
          else apply(r.ranch, r.inv);
          const p = pen(i), g = r.prod && goodOf(r.prod);
          if (g) { setPoof({ x: p.cx, y: p.top + p.h * 0.3, icon: r.prod, t: `+${r.pn}` }); later(() => setPoof(null), 1200); }
          setBubble(r.grew ? '다 컸다! 🎉' : g ? `${g.emoji} 득템!` : '잘 먹네 💕');
          say(r.grew ? `🎉 ${animalOf(a.id).baby}가 다 자라 ${jo(animalOf(a.id).name, '이', '가')} 됐어요! 이제 ${goodOf(animalOf(a.id).prod).name}도 줘요` : g ? `${g.emoji} ${g.name} ${r.pn}개가 ${guest ? `${me}의 ` : ''}창고에 들어갔어요` : `${animalOf(a.id).emoji} 배부르게 먹었어요 (${Math.min(r.animal.n, animalOf(a.id).grow)}/${animalOf(a.id).grow})`);
          later(() => setBubble(null), 1100);
          rest(900);
        }, 1400);
      }).catch((e) => { console.error('밥 주기 오류:', e); setEating((x) => ({ ...x, [a.k]: false })); fail('밥을 주지 못했어요. 잠시 후 다시 해 주세요'); });
    });
  };
  const doButcher = (i) => {
    if (busyRef.current) return;
    const a = ranch.pens[i], at = posRef.current[a.k] ?? { x: pen(i).cx, y: pen(i).top + pen(i).h * 0.7 };
    start(); setPail(false); setConfirm(false); setSel(null);
    walkPath(routeTo(hamRef.current, standOf(i)), () => {
      setHamFx('bob'); setBubble('고마웠어… 🙏');
      butcherAnimal(db, docRef, me, i, today).then((r) => {
        later(() => {
          setHamFx(null);
          if (!r.ok) { fail(r.error === 'baby' ? '아직 아기예요' : r.error === 'invfull' ? '창고가 꽉 찼어요' : '하지 못했어요'); return; }
          soulUp(a, at.x, at.y);
          apply(r.ranch, r.inv);
          const g = goodOf(r.meat);
          later(() => { setPoof({ x: at.x, y: at.y - 10, icon: r.meat, t: `+${r.n}` }); later(() => setPoof(null), 1200); }, 500);
          say(`👼 ${animalOf(a.id).name}의 영혼이 하늘나라로… ${g.emoji} ${g.name} ${r.n}개가 창고에 들어갔어요`, 3800);
          later(() => setBubble(null), 1600);
          rest(1800);
        }, 900);
      }).catch((e) => { console.error('도축 오류:', e); fail('하지 못했어요. 잠시 후 다시 해 주세요'); });
    });
  };
  const doBury = (i) => {
    if (busyRef.current) return;
    const a = ranch.pens[i], p = pen(i);
    start(); setPail(false); setSel(null);
    walkPath(routeTo(hamRef.current, standOf(i)), () => {
      setHamFx('bob'); setBubble('잘 가… 🌼');
      buryAnimal(db, docRef, me, i, today).then((r) => {
        later(() => {
          setHamFx(null);
          if (!r.ok) { fail('묻어 주지 못했어요'); return; }
          soulUp(a, p.cx, p.top + p.h * 0.7); apply(r.ranch);
          say(`👼 ${jo(animalOf(a.id).name, '이', '가')} 하늘나라로 갔어요. 다음엔 꼭 밥을 챙겨 줘요`, 3600);
          later(() => setBubble(null), 1600);
          rest(1800);
        }, 900);
      }).catch((e) => { console.error('묻기 오류:', e); fail('묻어 주지 못했어요'); });
    });
  };
  const guard = async (fn) => { if (busyRef.current) return; start(); try { await fn(); } finally { done(); } };
  const buy = (id) => guard(async () => {
    const r = await buyAnimal(db, docRef, me, id, today).catch((e) => { console.error(e); return { ok: false }; });
    if (!r.ok) { say(r.error === 'coins' ? '코인이 모자라요' : r.error === 'full' ? `우리가 꽉 찼어요(${ranch.pens.length}칸)` : BUILDINGS[r.error] ? `${BUILDINGS[r.error].name}이 꽉 찼어요(${capOf(ranch, r.error)}마리)` : '사지 못했어요'); return; }
    apply(r.ranch, null, r.coins); const s = animalOf(id);
    say(`${s.emoji} ${jo(s.baby, '이', '가')} 우리에 들어왔어요!`, 3600);
  });
  const bag = () => guard(async () => {
    const r = await buyFeed(db, docRef, me).catch((e) => { console.error(e); return { ok: false }; });
    if (!r.ok) { say(r.error === 'coins' ? '코인이 모자라요' : '사료 창고가 꽉 찼어요'); return; }
    apply(r.ranch, null, r.coins); say(`🌾 사료 ${RANCH.bagN}개를 샀어요 (지금 ${r.ranch.feed}개)`);
  });
  // 땅 넓히기: 햄찌가 왼쪽 길로 터까지 내려가 괭이질 → 흙·말뚝 → 새 우리 세 칸이 톡톡
  const doLand = () => {
    if (busyRef.current) return;
    const n0 = ranch.pens.length, ly = lotTop + W * LOT * 0.8;
    start();
    walkPath(routeTo(hamRef.current, { x: W * 0.16, y: ly }), () => {
      setHamFlip(false); setHamFx('dig'); setDig(true); setBubble('영차! 영차!');
      const t0 = Date.now();
      buyRanchLand(db, docRef, me).then((r) => {
        later(() => {
          setDig(false); setHamFx(null);
          if (!r.ok) { setBubble(null); fail(r.error === 'coins' ? '코인이 모자라요' : '넓히지 못했어요'); return; }
          apply(r.ranch, null, r.coins); setFresh(n0); setBubble('넓어졌다! 🎉');
          say(`🐄 우리가 ${r.ranch.pens.length}칸이 됐어요`);
          later(() => { setFresh(null); setBubble(null); }, 1600);
          rest(1300);
        }, Math.max(0, 1600 - (Date.now() - t0)));
      }).catch((e) => { console.error('땅 넓히기 오류:', e); setDig(false); setBubble(null); fail('넓히지 못했어요. 잠시 후 다시 해 주세요'); });
    });
  };
  // 건물 올리기: 햄찌가 건물 앞 길에서 뚝딱뚝딱 → 건물이 흔들리다 통 커진다
  const doBuild = (b) => {
    if (busyRef.current) return;
    start();
    walkPath(routeTo(hamRef.current, { x: W * BLD[b].x, y: W * TOPY }), () => {
      setHamFlip(false); setHamFx('dig'); setBuild({ b, fx: 'busy' }); setBubble('뚝딱뚝딱!');
      const t0 = Date.now();
      buildUp(db, docRef, me, b).then((r) => {
        later(() => {
          setHamFx(null);
          if (!r.ok) { setBuild(null); setBubble(null); fail(r.error === 'coins' ? '코인이 모자라요' : '올리지 못했어요'); return; }
          apply(r.ranch, null, r.coins); setBuild({ b, fx: 'pop' }); setBubble(`${BUILDINGS[b].name} 완성! 🎉`);
          say(`${BUILDINGS[b].emoji} ${BUILDINGS[b].name} Lv${r.ranch[b]} · ${capOf(r.ranch, b)}마리`);
          later(() => { setBuild(null); setBubble(null); }, 1500);
          rest(1200);
        }, Math.max(0, 1600 - (Date.now() - t0)));
      }).catch((e) => { console.error('건물 오류:', e); setBuild(null); setBubble(null); fail('올리지 못했어요. 잠시 후 다시 해 주세요'); });
    });
  };
  const hire = () => guard(async () => {
    const r = await hireHerder(db, docRef, me, today).catch((e) => { console.error(e); return { ok: false }; });
    if (!r.ok) { say(r.error === 'coins' ? '코인이 모자라요' : '더는 고용할 수 없어요'); return; }
    apply(r.ranch, null, r.coins); const n = r.ranch.hands.length;
    say(`🤠 ${n}번 목동을 고용했어요!`, 3800);
  });

  // 일하는 몸짓(2026-12-09): 밥 주기 = 붓기(소·염소는 젖 짜기) · 도축·묻기 = 고개 숙여 인사
  const pose = walking ? null : hamFx === 'dig' ? 'hoe' : hamFx === 'bob' ? (/고마웠어|잘 가/.test(bubble ?? '') ? 'bow' : milkNow ? 'milk' : 'pour') : null;
  const vegHave = VEGGIES.filter((v) => inv[v.id] > 0);
  const sa = sel != null ? ranch.pens[sel] : null;
  const btn = (bg, extra = {}) => ({ minHeight: 44, borderRadius: '12px', border: 'none', bgcolor: bg, color: '#fff', fontFamily: jua, fontSize: '0.9rem', cursor: 'pointer', ...extra });

  return (
    <Box sx={{ ...KF, ...BUILD_KF }}>
      <Box data-farm-scene="ranch" sx={{ position: 'relative', width: W, height: H, borderRadius: '16px', overflow: 'hidden', border: '3px solid var(--cy-line)', boxSizing: 'border-box' }}>
        <SceneSeason season={seasonIdOf()} reduce={reduce} z={1990} />
        <svg width={W} height={W * 0.24} aria-hidden="true" style={{ position: 'absolute', left: 0, top: 0 }}>
          <rect width={W} height={W * 0.24} fill="#bfe6ff" /><circle cx={W * 0.86} cy={W * 0.07} r={W * 0.045} fill="#ffe27a" />
          <ellipse cx={W * 0.3} cy={W * 0.06} rx={W * 0.1} ry={W * 0.028} fill="#fff" opacity=".9" />
          <path d={`M0 ${W * 0.2} Q ${W * 0.2} ${W * 0.1} ${W * 0.42} ${W * 0.17} T ${W * 0.8} ${W * 0.13} T ${W} ${W * 0.16} V ${W * 0.24} H 0 Z`} fill="#7cc06a" />
        </svg>
        <Box sx={{ position: 'absolute', left: 0, top: W * 0.22, width: W, height: H - W * 0.22, bgcolor: '#94d07a' }} />
        {/* 길(흙): 위 가로 길 · 줄마다 우리 앞 길 · 왼쪽 세로 길 */}
        {[TOPY, ...Array.from({ length: nRows }, (_, r) => ptop(r) + PH + 0.06)].map((y, k) => <Box key={k} component="img" src={pathGround(Math.ceil(W / 3), 7)} alt="" sx={{ ...PIX, position: 'absolute', left: 0, top: W * y - 10, width: Math.ceil(W / 3) * 3, height: 21 }} />)}
        <Box component="img" src={pathGround(6, Math.ceil(H / 3))} alt="" sx={{ ...PIX, position: 'absolute', left: lane - 9, top: W * TOPY, width: 18, height: H - W * TOPY }} />
        <svg width={W} height={H} aria-hidden="true" style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none' }}>
          {[[0.35, 0.33], [0.62, 0.74], [0.95, 1.18], [0.3, 1.19], [0.96, 0.32]].map(([x, y], i) => <g key={i} fill="#6fb85a"><rect x={x * W} y={y * W} width="2" height="5" /><rect x={x * W + 4} y={y * W + 1} width="2" height="4" /></g>)}
          {ranch.pens.map((_, i) => {
            const p = pen(i), x0 = p.cx - p.w / 2, y0 = p.top, posts = 6;
            return (
              <g key={i} style={fresh !== null && i >= fresh && !reduce ? { transformBox: 'fill-box', transformOrigin: '50% 100%', animation: `fbBed .55s ease-out ${(i - fresh) * 0.18}s both` } : undefined}>
                <rect x={x0} y={y0 + p.h * 0.2} width={p.w} height={p.h * 0.8} rx="6" fill="#a8d88a" />
                {/* 뒷 울타리 */}
                <rect x={x0} y={y0 + p.h * 0.16} width={p.w} height="3" fill="#e9d6b0" stroke="#9c6a3c" strokeWidth=".8" />
                {/* 여물통 */}
                <rect x={x0 + p.w * 0.62} y={y0 + p.h * 0.3} width={p.w * 0.3} height={p.h * 0.12} rx="2" fill="#a0703c" stroke="#3a2618" strokeWidth="1.2" />
                <rect x={x0 + p.w * 0.64} y={y0 + p.h * 0.3} width={p.w * 0.26} height={p.h * 0.04} fill="#f0c040" />
                {/* 옆 울타리 */}
                <rect x={x0} y={y0 + p.h * 0.16} width="3" height={p.h * 0.84} fill="#e9d6b0" stroke="#9c6a3c" strokeWidth=".8" />
                <rect x={x0 + p.w - 3} y={y0 + p.h * 0.16} width="3" height={p.h * 0.84} fill="#e9d6b0" stroke="#9c6a3c" strokeWidth=".8" />
                {Array.from({ length: posts }, (_, k) => <rect key={k} x={x0 + (k * (p.w - 5)) / (posts - 1)} y={y0 + p.h * 0.08} width="5" height={p.h * 0.16} rx="1" fill="#f3e1c2" stroke="#9c6a3c" strokeWidth="1" />)}
              </g>
            );
          })}
        </svg>
        {Object.keys(BLD).map((b) => <Building key={b} kind={b} lv={ranch[b]} x={W * BLD[b].x} bottom={W * BLD[b].bottom} w={W * BLD[b].w} busy={build?.b === b && build.fx === 'busy'} pop={build?.b === b && build.fx === 'pop'} reduce={reduce} label={`${BUILDINGS[b].name} Lv${ranch[b]}`} onTap={() => { if (!busyRef.current && !guest) { setSel(null); setTab('build'); } }} />)}
        {build && <BuildFx x={W * BLD[build.b].x} y={W * (BLD[build.b].bottom - 0.06)} done={build.fx === 'pop'} reduce={reduce} />}
        {lotStep && !guest && <LandLot W={W} top={lotTop} h={W * LOT} step={lotStep} locked={lvOf(ranch.xp) < lotStep.lv} digging={dig} reduce={reduce} disabled={busy} onTap={() => confirmBuy('땅 넓히기', lotStep.price, doLand)} />}
        <Box component="button" type="button" data-back="sign" onClick={() => { if (!busyRef.current) onBack(); }} disabled={busy}
          sx={{ position: 'absolute', left: 6, top: 6, minHeight: 34, px: '8px', borderRadius: '10px', border: '1.5px solid #b08a5a', bgcolor: 'rgba(255,253,244,0.95)', fontFamily: font, fontSize: '0.7rem', fontWeight: 700, color: '#5a3a20', cursor: 'pointer', zIndex: 3000 }}>← 🪧 갈림길</Box>
        <Box sx={{ position: 'absolute', right: 8, top: 8, px: '8px', py: '2px', borderRadius: '8px', bgcolor: '#fffdf4', border: '2px solid #b08a5a', fontFamily: jua, fontSize: '0.78rem', color: '#6b4429', zIndex: 3000 }}>🐄 {me}의 목장{guest ? '' : ` · 🌾${ranch.feed}`}</Box>

        {/* 우리마다: 동물 · 묘비 · 배고파요 · 앞 울타리 · 누르기 */}
        {ranch.pens.map((a, i) => {
          const p = pen(i), dead = isStarved(a, today), ad = isAdult(a);
          const label = !a ? (guest ? '' : '＋ 비었어요') : dead ? (guest ? '💀 떠났어요' : '💀 떠났어요 · 묻어 주기') : `${animalOf(a.id).emoji} ${nameOf(a)}${ad ? '' : ` ${Math.min(a.n, animalOf(a.id).grow)}/${animalOf(a.id).grow}`}${fedToday(a, today) ? ' 😋' : ''}`;
          return (
            <Box key={i}>
              {dead && <Box component="img" src={tombSprite()} alt="" sx={{ ...PIX, position: 'absolute', left: p.cx - as * 0.33, top: p.top + p.h * 0.42, width: as * 0.66, height: as * 0.72, zIndex: Math.round(p.top + p.h) }} />}
              {/* 앞 울타리(동물 앞) */}
              <svg width={p.w} height={14} aria-hidden="true" style={{ position: 'absolute', left: p.cx - p.w / 2, top: p.top + p.h - 10, zIndex: Math.round(p.top + p.h) + 2, pointerEvents: 'none' }}>
                <rect x="0" y="3" width={p.w} height="3" fill="#e9d6b0" stroke="#9c6a3c" strokeWidth=".8" /><rect x="0" y="8" width={p.w} height="3" fill="#e9d6b0" stroke="#9c6a3c" strokeWidth=".8" />
                {Array.from({ length: 6 }, (_, k) => <rect key={k} x={(k * (p.w - 5)) / 5} y="0" width="5" height="14" rx="1" fill="#f3e1c2" stroke="#9c6a3c" strokeWidth="1" />)}
              </svg>
              {rCovered(ranch, i) && <Box aria-hidden="true" sx={{ position: 'absolute', left: p.cx + p.w / 2 - 16, top: p.top + p.h * 0.18, fontSize: '0.66rem', zIndex: 2700, pointerEvents: 'none' }}>🤠</Box>}
              {flow.queued.includes(i) && <Box aria-hidden="true" data-queued={i} sx={{ position: 'absolute', left: p.cx - 7, top: p.top - 6, zIndex: 2700, fontSize: '0.8rem', color: '#f5b83d', textShadow: '0 0 3px #fff, 0 0 3px #fff', pointerEvents: 'none' }}>▼</Box>}
              <Box component="button" type="button" data-pen={i} onClick={() => { setConfirm(false); if (!a) { setSel(null); if (!guest) setTab('shop'); return; } setSel((x) => (x === i ? null : i)); }}
                aria-label={a ? `${nameOf(a)} 우리` : '빈 우리'}
                sx={{ position: 'absolute', left: p.cx - p.w / 2, top: p.top, width: p.w, height: p.h + 14, p: 0, border: sel === i ? '2px dashed #f5b83d' : 'none', borderRadius: '8px', bgcolor: 'transparent', cursor: 'pointer', zIndex: 2600, WebkitTapHighlightColor: 'transparent' }}>
                {label && <Box component="span" sx={{ position: 'absolute', left: '50%', bottom: -2, translate: '-50% 0', whiteSpace: 'nowrap', px: '6px', py: '1px', borderRadius: '9px', bgcolor: dead ? 'rgba(255,236,236,0.96)' : 'rgba(255,253,244,0.94)', border: `1.5px solid ${dead ? '#e0344b' : '#b08a5a'}`, fontFamily: font, fontSize: '0.6rem', fontWeight: 700, color: dead ? '#b0182c' : '#5a3a20', lineHeight: 1.6 }}>{label}</Box>}
              </Box>
            </Box>
          );
        })}

        <RanchAnimals W={W} pens={ranch.pens} penKey={penKey} pen={pen} today={today} eating={eating} as={as} reduce={reduce} posRef={posRef} />
        {/* 목동들 */}
        <RanchHelpers W={W} field={field} hands={ranch.hands} jobsOf={herdJobs} fs={fs} reduce={reduce} />

        {/* 영혼: 하얀 몸 + 날개 + 후광, 빛줄기 따라 하늘로 */}
        {souls.map((s) => (
          <Box key={s.id} aria-hidden="true" sx={{ position: 'absolute', left: s.x - as / 2, top: s.y - as, width: as, height: as, zIndex: 2900, pointerEvents: 'none' }}>
            {!reduce && <Box sx={{ position: 'absolute', left: as * 0.2, bottom: 0, width: as * 0.6, height: 260, background: 'linear-gradient(to top, rgba(255,247,190,0.7), rgba(255,255,255,0))', animation: 'rnBeam 3.2s ease-out forwards' }} />}
            <Box sx={{ position: 'absolute', inset: 0, animation: reduce ? 'none' : 'rnSoul 3.2s ease-in-out forwards', opacity: reduce ? 0.8 : 0 }}>
              <Box sx={{ position: 'absolute', left: as * 0.32, top: as * 0.02, width: as * 0.36, height: as * 0.1, borderRadius: '50%', border: '2px solid #ffd23f', boxShadow: '0 0 6px #ffe27a', animation: reduce ? 'none' : 'rnHalo .6s ease-in-out infinite' }} />
              {[-1, 1].map((d) => <Box key={d} sx={{ position: 'absolute', top: as * 0.3, [d < 0 ? 'left' : 'right']: -as * 0.08, width: as * 0.3, height: as * 0.26, borderRadius: d < 0 ? '60% 10% 60% 60%' : '10% 60% 60% 60%', bgcolor: 'rgba(255,255,255,0.92)', border: '1.5px solid #c9d8ea', transformOrigin: d < 0 ? '100% 50%' : '0 50%', animation: reduce ? 'none' : 'rnWing .35s ease-in-out infinite' }} />)}
              <Box component="img" src={animalSprite(s.ani, s.adult)} alt="" sx={{ ...PIX, position: 'absolute', left: 0, top: as * 0.18, width: as, height: (as * ANI_H) / ANI_W, filter: 'brightness(0) invert(1) drop-shadow(0 0 4px #fff7b0)', opacity: 0.92 }} />
            </Box>
          </Box>
        ))}
        {poof && (
          <Box aria-hidden="true" sx={{ position: 'absolute', left: poof.x - 40, top: poof.y - 16, width: 80, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '2px', zIndex: 2950, pointerEvents: 'none', animation: reduce ? 'none' : 'rnFly 1.2s ease-out forwards' }}>
            <Box component="img" src={cropIcon(poof.icon)} alt="" sx={{ ...PIX, width: 28, height: 28 }} />
            <Box sx={{ fontFamily: jua, fontSize: '0.95rem', color: '#5a3a20', textShadow: '0 0 4px #fff, 0 0 4px #fff' }}>{poof.t}</Box>
          </Box>
        )}
        {/* 햄찌 */}
        {hamster && ham && (
          <Box data-farm-ham sx={{ position: 'absolute', width: hs, height: hs, pointerEvents: 'none' }} style={{ left: ham.x - hs / 2, top: ham.y - hs, transition: `left ${hamDur}ms linear, top ${hamDur}ms linear`, zIndex: Math.round(ham.y) + 1 }}>
            <Box sx={{ width: '100%', height: '100%', animation: (hamFx === 'bob' || hamFx === 'dig') && !reduce ? 'rnBob .3s ease-in-out infinite' : 'none' }}>
              <HamImg hamster={hamster} walking={walking} pose={pose} dir={hamDir} reduce={reduce} sx={{ ...PIX, width: '100%', height: '100%', transform: hamFlip ? 'scaleX(-1)' : 'none' }} />
            </Box>
            {pail && <Box component="img" src={cropIcon('feed')} alt="" sx={{ ...PIX, position: 'absolute', top: hs * 0.45, [hamFlip ? 'right' : 'left']: hs * 0.6, width: hs * 0.36, height: hs * 0.36 }} />}
            {bubble && <Box sx={{ position: 'absolute', left: '50%', bottom: hs + 2, translate: '-50% 0', whiteSpace: 'nowrap', px: '8px', py: '2px', borderRadius: '10px', bgcolor: '#fff', border: '2px solid #3a2618', fontFamily: jua, fontSize: '0.8rem', color: '#3a2618' }}>{bubble}</Box>}
          </Box>
        )}
        <LevelChip xp={ranch.xp} at={{ left: W * 0.53, top: W * 0.14 }} />
        {!guest && <LevelUp xp={ranch.xp} reduce={reduce} items={(lv) => ANIMALS.filter((x) => x.lv === lv).map((x) => ({ id: x.id, src: animalSprite(x.id, true), w: 50, h: 40 }))} />}
      </Box>

      {/* 고른 동물 */}
      {sa && (
        <Box sx={{ mt: '10px', p: '12px', borderRadius: '14px', border: '1.5px solid var(--cy-line)', bgcolor: 'var(--cy-bar)' }}>
          <Box sx={{ display: 'flex', gap: '10px', alignItems: 'center', mb: '8px' }}>
            <Box component="img" src={isStarved(sa, today) ? tombSprite() : animalSprite(sa.id, isAdult(sa))} alt="" sx={{ ...PIX, width: 60, height: isStarved(sa, today) ? 66 : 48 }} />
            <Box sx={{ flex: 1 }}>
              <Typography sx={{ fontFamily: jua, fontSize: '1rem', color: 'var(--cy-title)' }}>{animalOf(sa.id).emoji} {nameOf(sa)}</Typography>
              <Typography sx={{ fontSize: '0.74rem', color: 'var(--cy-muted)', fontFamily: font }}>
                {isStarved(sa, today) ? `${RANCH.starve}일을 굶어 하늘나라로 갔어요…`
                  : `${isAdult(sa) ? `다 컸어요 · 밥 먹을 때 ${goodOf(animalOf(sa.id).prod).emoji} ${goodOf(animalOf(sa.id).prod).name}${animalOf(sa.id).every > 1 ? `(${animalOf(sa.id).every}번에 한 번)` : ''}` : `자라는 중 ${sa.n}/${animalOf(sa.id).grow}`} · ${fedToday(sa, today) ? (sa.hb && sa.hd === today ? `오늘 ${jo(sa.hb, '이', '가')} 줬어요 😋` : '오늘 먹었어요 😋') : hungryDays(sa, today) ? `${hungryDays(sa, today)}일 굶음 · ${lifeLeft(sa, today)}일 뒤 떠나요` : '아직 배불러요'}`}
              </Typography>
            </Box>
          </Box>
          {guest ? (!isStarved(sa, today) && !fedToday(sa, today) && (
            <Box component="button" type="button" data-feed="help" onClick={() => doFeed(sel, 'help')} sx={btn('#5cb85c', { width: '100%' })}>🌾 밥 주기</Box>
          )) : isStarved(sa, today) ? (
            <Box component="button" type="button" data-bury onClick={() => doBury(sel)} disabled={busy} sx={btn('#8a8a96', { width: '100%' })}>🌼 묻어 주기</Box>
          ) : (
            <>
              {!fedToday(sa, today) && (
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '6px', mb: '8px' }}>
                  <Box component="button" type="button" data-feed="feed" disabled={ranch.feed < 1} onClick={() => doFeed(sel, 'feed')} sx={btn(ranch.feed ? '#5cb85c' : 'var(--cy-line)', { px: '10px', minHeight: 40, fontSize: '0.82rem' })}>🌾 사료 ×{ranch.feed}</Box>
                  {vegHave.map((v) => (
                    <Box key={v.id} component="button" type="button" data-feed={v.id} onClick={() => doFeed(sel, v.id)} sx={btn('#f5b83d', { px: '8px', minHeight: 40, fontSize: '0.8rem', color: '#4a2e12', display: 'flex', alignItems: 'center', gap: '3px' })}>
                      <Box component="img" src={cropIcon(v.id)} alt="" sx={{ ...PIX, width: 20, height: 20 }} />×{inv[v.id]}
                    </Box>
                  ))}
                </Box>
              )}
              {isAdult(sa) && (confirm
                ? <Box sx={{ display: 'flex', gap: '6px' }}>
                    <Box component="button" type="button" data-butcher-yes onClick={() => doButcher(sel)} disabled={busy} sx={btn('#c0392b', { flex: 1 })}>🔪 정말 도축할게요</Box>
                    <Box component="button" type="button" onClick={() => setConfirm(false)} sx={btn('var(--cy-line)', { flex: 1, color: 'var(--cy-text)' })}>그만두기</Box>
                  </Box>
                : <Box component="button" type="button" data-butcher onClick={() => setConfirm(true)} disabled={busy} sx={btn('#a0703c', { width: '100%' })}>🔪 도축하기 · {goodOf(animalOf(sa.id).meat).emoji} {goodOf(animalOf(sa.id).meat).name} ×{animalOf(sa.id).meatN}</Box>)}
              {!isAdult(sa) && fedToday(sa, today) && <Typography sx={{ fontSize: '0.78rem', color: 'var(--cy-text)', fontFamily: font }}>오늘 밥은 먹었어요</Typography>}
            </>
          )}
        </Box>
      )}

      {!guest && <>
      <Box role="tablist" sx={{ display: 'flex', gap: '6px', mt: '10px', mb: '8px' }}>
        {[['shop', '🐣 가게'], ['feed', `🌾 ${ranch.feed}`], ['hand', `🤠 ${ranch.hands.length}/${maxHerders(ranch)}`], ['build', '🏠 건물']].map(([k, t]) => (
          <Box key={k} component="button" type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
            sx={{ flex: 1, minHeight: 40, borderRadius: '12px', cursor: 'pointer', fontFamily: jua, fontSize: '0.84rem', border: `1.5px solid ${tab === k ? 'var(--cy-title)' : 'var(--cy-line)'}`, bgcolor: tab === k ? 'var(--cy-title)' : 'var(--cy-bar)', color: tab === k ? 'var(--cy-on, #fff)' : 'var(--cy-text)' }}>{t}</Box>
        ))}
      </Box>
      {tab === 'shop' && (
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '8px' }}>
          {[...ANIMALS].sort((a, b) => a.lv - b.lv).map((s) => { const lock = lvOf(ranch.xp) < s.lv; return (
            <Box key={s.id} component="button" type="button" data-buy-animal={s.id} disabled={busy || lock} onClick={() => confirmBuy(s.name, s.price, () => buy(s.id))} aria-label={`${s.baby} ${s.price}코인`}
              sx={{ minHeight: 112, p: '6px 4px', borderRadius: '12px', border: '1.5px solid var(--cy-line)', bgcolor: 'var(--cy-bar)', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '2px', '&:active': { transform: 'scale(.96)' } }}>
              <Box component="img" src={animalSprite(s.id, true)} alt="" sx={{ ...PIX, width: 50, height: 40, ...(lock ? LOCKED_IMG : {}) }} />
              <Typography component="span" sx={{ fontFamily: jua, fontSize: '0.85rem', color: lock ? 'var(--cy-muted)' : 'var(--cy-title)', lineHeight: 1.2 }}>{lock ? '???' : s.name}</Typography>
              {!lock && <Typography component="span" sx={{ fontFamily: font, fontSize: '0.6rem', color: 'var(--cy-muted)', lineHeight: 1.2 }}>{goodOf(s.prod).emoji} {goodOf(s.prod).name}</Typography>}
              {lock ? <LockTag lv={s.lv} /> : <Typography component="span" sx={{ fontFamily: font, fontSize: '0.72rem', fontWeight: 700, color: '#b07a12' }}>🪙 {s.price}</Typography>}
            </Box>
          ); })}
        </Box>
      )}
      {tab === 'feed' && (
        <Box sx={{ p: '12px', borderRadius: '14px', border: '1.5px solid var(--cy-line)', bgcolor: 'var(--cy-bar)' }}>
          <Box component="button" type="button" data-buy-feed onClick={() => confirmBuy(`사료 ${RANCH.bagN}개`, RANCH.bagPrice, bag)} disabled={busy} sx={btn('#5cb85c', { width: '100%' })}>🌾 사료 {RANCH.bagN}개 사기 · 🪙 {RANCH.bagPrice}</Box>
        </Box>
      )}
      {tab === 'hand' && (
        <Box sx={{ p: '12px', borderRadius: '14px', border: '1.5px solid var(--cy-line)', bgcolor: 'var(--cy-bar)' }}>
          {ranch.hands.map((h, k) => { const lv = handLevel(h), nx = nextLevelIn(h); return (
            <Box key={k} sx={{ display: 'flex', alignItems: 'center', gap: '8px', mb: '6px' }}>
              <Box component="img" src={farmerSprite(lv, 'idle', 0, false, 'herd')} alt="" sx={{ ...PIX, width: 40, height: 34 }} />
              <Typography sx={{ fontFamily: font, fontSize: '0.76rem', fontWeight: 700, color: 'var(--cy-text)' }}>{k + 1}번 · {k + 1}줄 우리 · Lv{lv} {HERDER_LOOKS[lv]}{nx ? ` (${nx}일 더 일하면 레벨업)` : ''}</Typography>
            </Box>
          ); })}
          {ranch.hands.length < maxHerders(ranch) && <Box component="button" type="button" data-hire-herder onClick={() => confirmBuy(`${ranch.hands.length + 1}번 목동 고용`, RANCH.hire[ranch.hands.length], hire)} disabled={busy} sx={btn('#4f86b8', { width: '100%' })}>🤠 {ranch.hands.length + 1}번 목동 고용 · 🪙 {RANCH.hire[ranch.hands.length]}</Box>}
          <Typography sx={{ mt: '6px', fontSize: '0.7rem', color: 'var(--cy-muted)', fontFamily: font }}>일당 {RANCH.wage}코인 · 🪙 {coins}</Typography>
        </Box>
      )}
      {tab === 'build' && (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {Object.keys(BUILDINGS).map((b) => { const B = BUILDINGS[b], nx = B.steps[ranch[b]], lock = nx && lvOf(ranch.xp) < nx.lv; return (
            <Box key={b} data-build-row={b} sx={{ display: 'flex', alignItems: 'center', gap: '10px', p: '8px 10px', borderRadius: '12px', border: '1.5px solid var(--cy-line)', bgcolor: 'var(--cy-bar)' }}>
              <Box sx={{ position: 'relative', width: 56, height: 44, flexShrink: 0 }}><Building kind={b} lv={ranch[b]} x={30} bottom={44} w={38} /></Box>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography sx={{ fontFamily: jua, fontSize: '0.92rem', color: 'var(--cy-title)' }}>{B.name} Lv{ranch[b]}</Typography>
                <Typography sx={{ fontFamily: font, fontSize: '0.74rem', fontWeight: 700, color: 'var(--cy-text)' }}>{B.emoji} {countIn(ranch, b)}/{capOf(ranch, b)}</Typography>
              </Box>
              {nx && (lock ? <LockTag lv={nx.lv} /> : <Box component="button" type="button" data-build-up={b} disabled={busy} onClick={() => confirmBuy(`${B.name} Lv${ranch[b] + 1} · ${nx.cap}마리`, nx.price, () => doBuild(b))} sx={btn('#a0703c', { minHeight: 38, px: '10px', fontSize: '0.8rem' })}>⬆ 🪙 {nx.price}</Box>)}
            </Box>
          ); })}
        </Box>
      )}
      </>}
      {toast && (
        <Box role="status" sx={{ position: 'fixed', left: 12, right: 12, mx: 'auto', width: 'fit-content', maxWidth: 'calc(100% - 24px)', bottom: 'calc(env(safe-area-inset-bottom) + 24px)', px: '16px', py: '10px', borderRadius: '14px', bgcolor: 'rgba(40,28,20,0.92)', color: '#fff', fontFamily: font, fontSize: '0.84rem', fontWeight: 700, zIndex: 1400, textAlign: 'center' }}>{toast}</Box>
      )}
      {buyAsk}
    </Box>
  );
}
