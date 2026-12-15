// 햄찌 정원(2026-12-09) — 화단 9칸(3×3, 1.0.253 — 텃밭처럼 흙 두둑 + 사이사이 흙길, 정원사 고용). 빈 칸 = 씨앗 심기, 자라는 칸 = 햄찌가 물뿌리개 들고 가서 물 주기, 핀 꽃 = 수확(코인 또는 화분).
// 2차(1.0.249): 벌레·잡초(눌러서 잡기, 방치하면 ♥가 줄어 죽음) · 죽은 꽃 뽑기 · 날씨(비 = 자동 물, 무지개) · 변이꽃(황금·거대) · 교배 씨앗 ·
// 정원 손님(나비·꿀벌·달팽이, 식인괴물꽃이 가끔 꿀꺽) · 요정(둘이 같은 날 물 주면 가끔) · 허수아비(계절 모자)·팻말·바람개비 · 상대가 해 준 일 팝업.
// 규칙·저장은 lib/garden.js(트랜잭션), 그림은 lib/plantSprites.js(→ plantArt.js).
// 위치는 left/top px(transform으로 옮기지 않는다 — iPhone 순간이동 전례). 흔들기·통통·회전은 그림 안쪽 장식 transform만. 움직임 줄이기면 걷기·흔들기·손님 없음.
import { memo, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Box, Typography, Dialog } from '@mui/material';
import {
  SEEDS, GARDEN, MUTS, GUESTS, WEATHER, seedOf, gardenOf, stageOf, isDry, isDead, pestOf, hpOf, scareOf, wateredBy, waterersToday, harvestCoinOf, potId,
  weatherOf, visitsSince, STAGE_NAMES, planWater, plantSeed, waterPlot, harvestPlot, rainGarden, catchPest, pullPlot, catchGuest,
  GARDENER, GARDENER_LOOKS, gCovered, hireGardener, tendGarden, maxGardeners, buyGardenLand,
} from '../lib/garden';
import { handLevel, nextLevelIn, nextLand, lvOf } from '../lib/farm';
import { soilBed, pathGround, farmerSprite, BED_W, BED_H, BED_TOP } from '../lib/farmSprites';
import useActFrame from '../hooks/useActFrame';
import { walkDirOf, walkPoseOf, walkBackOf } from '../lib/walkDir';
import useBuyConfirm from './BuyConfirm';
import { FIELD, makeField, rowsOf, fieldHR } from '../lib/fieldPaths';
import { LandLot, BUILD_KF } from './FarmBuild';
import useFieldHelpers from '../hooks/useFieldHelpers';
import useWorkFlow, { WORK_SPEED } from '../hooks/useWorkFlow';
import { LevelChip, LevelUp } from './FarmLevel';
import { plantSprite, canSprite, pestSprite, guestSprite, fairySprite, scarecrowSprite, signSprite, pinwheelSprite, PLANT_W, PLANT_H } from '../lib/plantSprites';
import { seasonIdOf } from '../lib/seasonEvent';

const font = "'Noto Sans KR',sans-serif", jua = "'Jua',sans-serif";
const reduceMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const PIX = { display: 'block', imageRendering: 'pixelated', userSelect: 'none', pointerEvents: 'none' };
const { COLS, TOPY, BEDW } = FIELD, LOT = 0.3;   // LOT = 땅 넓히기 터 높이(W 비율, 내 꽃밭만)
const KF = {
  '@keyframes gdSway': { '0%,100%': { transform: 'rotate(-2.5deg)' }, '50%': { transform: 'rotate(2.5deg)' } },
  '@keyframes gdWiggle': { '0%,100%': { transform: 'rotate(0)' }, '25%': { transform: 'rotate(-7deg)' }, '75%': { transform: 'rotate(7deg)' } },
  '@keyframes gdPop': { '0%': { transform: 'scale(.4)' }, '60%': { transform: 'scale(1.15)' }, '100%': { transform: 'scale(1)' } },
  '@keyframes gdDrop': { '0%': { transform: 'translateY(0)', opacity: 1 }, '100%': { transform: 'translateY(26px)', opacity: 0 } },
  '@keyframes gdHop': { '0%,100%': { transform: 'translateY(0)' }, '40%': { transform: 'translateY(-14px)' } },
  '@keyframes gdBob': { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-2px)' } },
  '@keyframes gdFloat': { '0%': { transform: 'translateY(0)', opacity: 0 }, '15%': { opacity: 1 }, '100%': { transform: 'translateY(-34px)', opacity: 0 } },
  '@keyframes gdTilt': { '0%,100%': { transform: 'rotate(14deg)' }, '50%': { transform: 'rotate(28deg)' } },
  '@keyframes gdRain': { '0%': { transform: 'translateY(-30px)', opacity: 0 }, '10%': { opacity: 0.8 }, '100%': { transform: 'translateY(560px)', opacity: 0.6 } },
  '@keyframes gdFall': { '0%': { transform: 'translate(0,-20px) rotate(0)', opacity: 0 }, '10%': { opacity: 1 }, '100%': { transform: 'translate(30px,560px) rotate(300deg)', opacity: 0.2 } },
  '@keyframes gdCrawl': { '0%,100%': { transform: 'translateX(-5px)' }, '49%': { transform: 'translateX(5px)' }, '50%': { transform: 'translateX(5px) scaleX(-1)' }, '99%': { transform: 'translateX(-5px) scaleX(-1)' } },
  '@keyframes gdAlert': { '0%,100%': { transform: 'translateY(0) scale(1)' }, '50%': { transform: 'translateY(-4px) scale(1.15)' } },
  '@keyframes gdPoof': { '0%': { transform: 'scale(.5)', opacity: 1 }, '100%': { transform: 'scale(2.2)', opacity: 0 } },
  '@keyframes gdSpin': { from: { transform: 'rotate(0)' }, to: { transform: 'rotate(360deg)' } },
  '@keyframes gdGlow': { '0%,100%': { filter: 'drop-shadow(0 0 3px #ffe27a) drop-shadow(0 0 1px #fff)' }, '50%': { filter: 'drop-shadow(0 0 9px #ffd23f) drop-shadow(0 0 2px #fff)' } },
  '@keyframes gdScare': { '0%,100%': { transform: 'rotate(-2deg)' }, '50%': { transform: 'rotate(2deg)' } },
  '@keyframes gdPopup': { '0%': { transform: 'translateY(-16px) scale(.9)', opacity: 0 }, '12%': { transform: 'translateY(0) scale(1.04)', opacity: 1 }, '20%': { transform: 'scale(1)' }, '85%': { opacity: 1 }, '100%': { transform: 'translateY(-10px)', opacity: 0 } },
  '@keyframes gdTwinkle': { '0%,100%': { opacity: 0.2, transform: 'scale(.6)' }, '50%': { opacity: 1, transform: 'scale(1.2)' } },
  '@keyframes gdDie': { '0%,100%': { transform: 'rotate(-4deg)' }, '50%': { transform: 'rotate(4deg) translateY(1px)' } },
};
const HATS = { christmas: 'santa', halloween: 'witch', spring: 'flower' };
const FALL = { christmas: '❄', spring: '🌸', valentine: '💗', whiteday: '🍬', halloween: '🍂', chuseok: '🍁', seollal: '✨' };
const RAINBOW = ['#ff5a5a', '#ff9f3a', '#ffd23f', '#5cc85c', '#4fa3ff', '#a06cff'];
const pick1 = (a) => a[Math.floor(Math.random() * a.length)];

// 날개 퍼덕·하트꽃 반짝·바나몬 꿈틀·벌레 꿈틀·정원사 걸음 공용 박자(220ms). 예전엔 정원 화면 state라 박자마다 화면 전체를 다시 그려서
// 햄찌가 걸을 때 프레임이 끊겼다(2026-12-15) → 바뀌는 그림(TickImg)만 구독해서 다시 그린다.
const tickStore = (() => {
  let t = 0, id = 0;
  const subs = new Set();
  return {
    get: () => t,
    sub: (fn) => {
      subs.add(fn);
      if (!id) id = setInterval(() => { if (document.hidden) return; t += 1; subs.forEach((f) => f()); }, 220);
      return () => { subs.delete(fn); if (!subs.size) { clearInterval(id); id = 0; } };
    },
  };
})();
const noSub = () => () => {};
const zero = () => 0;
const useTick = (reduce) => useSyncExternalStore(reduce ? noSub : tickStore.sub, reduce ? zero : tickStore.get);
// src(t) = 박자 t일 때의 그림 주소
function TickImg({ src, reduce, ...rest }) { const t = useTick(reduce); return <Box component="img" src={src(t)} alt="" {...rest} />; }

// 정원사들(분홍 두건·꽃모자·초록 앞치마) — 걸음마다 바뀌는 위치를 여기서만 다시 그린다(정원 전체를 다시 그리지 않게)
function GardenHelpers({ active, W, field, hands, jobsOf, fs, reduce }) {
  const helpers = useFieldHelpers({ active, W, n: hands.length, field, reduce, jobsOf });
  const [tip, setTip] = useState(null), tipT = useRef(0);
  useEffect(() => () => clearTimeout(tipT.current), []);
  if (!active) return null;
  return helpers.map((h, k) => {
    const lv = handLevel(hands[k]), moving = h.mode === 'walk' || h.mode === 'water';
    return (
      <Box key={k} component="button" type="button" data-gardener={k} onClick={() => { setTip(k); clearTimeout(tipT.current); tipT.current = setTimeout(() => setTip(null), 2600); }} aria-label={`${k + 1}번 정원사`}
        sx={{ position: 'absolute', width: fs, height: fs * 0.85, p: 0, border: 'none', bgcolor: 'transparent', cursor: 'pointer', WebkitTapHighlightColor: 'transparent' }}
        style={{ left: h.x - fs / 2, top: h.y - fs * 0.85, transition: `left ${h.dur}ms linear, top ${h.dur}ms linear`, zIndex: Math.round(h.y) + 1 }}>
        <TickImg reduce={reduce || !moving} src={(t) => farmerSprite(lv, h.mode === 'walk' ? 'walk' : h.mode === 'water' ? 'water' : 'idle', moving ? t : 0, false, true)} sx={{ ...PIX, width: '100%', height: '100%', transform: h.flip ? 'scaleX(-1)' : 'none' }} />
        {tip === k && <Box component="span" sx={{ position: 'absolute', left: '50%', bottom: '100%', translate: '-50% 0', whiteSpace: 'nowrap', px: '7px', py: '2px', borderRadius: '9px', bgcolor: '#fff', border: '2px solid #3a2618', fontFamily: jua, fontSize: '0.72rem', color: '#3a2618' }}>Lv{lv} {GARDENER_LOOKS[lv]}</Box>}
        {h.mode === 'water' && !reduce && <Box component="span" aria-hidden="true" sx={{ position: 'absolute', right: h.flip ? 'auto' : -4, left: h.flip ? -4 : 'auto', top: 0, fontSize: '0.7rem', animation: 'gdFloat 1.2s ease-out infinite' }}>💧</Box>}
      </Box>
    );
  });
}

// 햄찌 — 걷기 그림 프레임(140ms)은 여기서만 다시 그린다(정원 전체를 다시 그리지 않게)
const GardenHam = memo(function GardenHam({ hamster, ham, hs, hamDur, hamFlip, hamFx, walking, pose, hamDir, can, bubble, reduce }) {
  const frame = useActFrame(walking, pose, reduce);
  const hamUrl = hamster(walking ? frame % 4 : pose ? frame : null, pose ?? (walking ? walkPoseOf(hamDir) : null), walking && walkBackOf(hamDir));   // 걷는 방향대로 옆·대각선·뒷모습
  if (!hamUrl) return null;
  return (
    <Box data-garden-ham sx={{ position: 'absolute', left: 0, top: 0, width: hs, height: hs, willChange: 'transform', pointerEvents: 'none' }} style={{ transform: `translate3d(${ham.x - hs / 2}px, ${ham.y - hs}px, 0)`, transition: `transform ${hamDur}ms linear`, zIndex: Math.round(ham.y) + 1 }}>
      <Box sx={{ width: '100%', height: '100%', animation: (hamFx === 'hop' || hamFx === 'scare') && !reduce ? 'gdHop .45s ease-out 2' : hamFx === 'bob' && !reduce ? 'gdBob .3s ease-in-out infinite' : 'none' }}>
        <Box component="img" src={hamUrl} alt="" sx={{ ...PIX, width: '100%', height: '100%', transform: hamFlip ? 'scaleX(-1)' : 'none' }} />
      </Box>
      {can && (
        <Box sx={{ position: 'absolute', top: hs * 0.32, [hamFlip ? 'right' : 'left']: hs * 0.62, width: hs * 0.6, height: hs * 0.4, scale: hamFlip ? '-1 1' : 'none' }}>
          <Box sx={{ width: '100%', height: '100%', transformOrigin: '20% 70%', animation: reduce ? 'none' : 'gdTilt .9s ease-in-out infinite' }}><Box component="img" src={canSprite()} alt="" sx={{ ...PIX, width: '100%', height: '100%' }} /></Box>
          {!reduce && [0, 1, 2, 3].map((k) => (
            <Box key={k} sx={{ position: 'absolute', top: hs * 0.1, right: -hs * 0.06 - k * 3, width: 4, height: 6, borderRadius: '50% 50% 50% 50% / 60% 60% 40% 40%', bgcolor: '#5aa9f0', animation: `gdDrop .5s linear ${k * 0.12}s infinite` }} />
          ))}
        </Box>
      )}
      {bubble && (
        <Box sx={{ position: 'absolute', left: '50%', bottom: hs + 2, translate: '-50% 0', whiteSpace: 'nowrap', px: '8px', py: '2px', borderRadius: '10px', bgcolor: '#fff', border: '2px solid #3a2618', fontFamily: jua, fontSize: '0.8rem', color: '#3a2618' }}>{bubble}</Box>
      )}
    </Box>
  );
});

export default function GardenDialog({ open, onClose, db, docRef, me, otherName, myData, loadOther, today, hamster, onPatch, onCoin, onOpenShop, onPath = null }) {
  const reduce = reduceMotion();
  const [view, setView] = useState('mine');
  const [mine, setMine] = useState(() => gardenOf(myData));
  const [owned, setOwned] = useState(() => (Array.isArray(myData?.ownedItems) ? myData.ownedItems : []));
  const [other, setOther] = useState(null);
  const [W, setW] = useState(0), [boxEl, setBoxEl] = useState(null);
  const [ham, setHam] = useState(null), [hamDur, setHamDur] = useState(0), [hamFlip, setHamFlip] = useState(false), [walking, setWalking] = useState(false), [hamDir, setHamDir] = useState('f');
  const [hamFx, setHamFx] = useState(null), [bubble, setBubble] = useState(null), [can, setCan] = useState(false);
  const [action, setAction] = useState(null), [chomp, setChomp] = useState({}), [poof, setPoof] = useState(null);
  const [busy, setBusy] = useState(false), [toast, setToast] = useState(null), [picker, setPicker] = useState(null), [popup, setPopup] = useState(null);
  const [confirmBuy, buyAsk] = useBuyConfirm(Number(myData?.coins) || 0);
  const [guests, setGuests] = useState([]), [fairy, setFairy] = useState(null), [season] = useState(() => seasonIdOf());
  const tended = useRef(false);
  const [dig, setDig] = useState(false), [fresh, setFresh] = useState(null);   // 땅 파는 중 · 새로 생긴 칸 시작 번호
  const timers = useRef([]), busyRef = useRef(false), gidRef = useRef(0), plotsRef = useRef([]), hamRef = useRef(null);
  const garden = view === 'mine' ? mine : other ?? gardenOf(null);
  const owner = view === 'mine' ? me : otherName;
  const nRows = garden.plots.length / GARDEN.cols, lotStep = view === 'mine' ? nextLand(mine, 'garden') : null, lotTop = W * fieldHR(nRows);
  const H = Math.round(W * (fieldHR(nRows) + (lotStep ? LOT : 0))), home = useMemo(() => ({ x: W * 0.09, y: W * TOPY }), [W]);
  const weather = weatherOf(today), scare = scareOf(garden);
  const pw = Math.round(W * 0.17), ph = Math.round((pw * PLANT_H) / PLANT_W), hs = Math.round(W * 0.15), fs = Math.round(W * 0.14);
  const bedW = Math.round(W * BEDW), bedImgH = Math.round((bedW * BED_H) / BED_W), bedTopH = Math.round((bedW * BED_TOP) / BED_W);
  const field = makeField(W, bedTopH, nRows), { spot, standOf, routeTo } = field;
  useEffect(() => { plotsRef.current = garden.plots; hamRef.current = ham; });

  const later = (fn, ms) => { const id = setTimeout(fn, ms); timers.current.push(id); return id; };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => { const el = boxEl; if (!el) return undefined; const set = () => setW(Math.round(el.clientWidth)); set(); const ro = new ResizeObserver(set); ro.observe(el); return () => ro.disconnect(); }, [boxEl]);
  useEffect(() => { if (W && !busyRef.current) { setHamDur(0); setHam(home); } }, [W, home]);   // eslint-disable-line react-hooks/set-state-in-effect -- 크기를 안 뒤에 햄찌 자리를 잡는다

  const say = (t, ms = 2800) => { setToast(t); later(() => setToast(null), ms); };
  const patchMine = (ng, extra = {}) => { setMine(ng); onPatch?.({ garden: ng, ...extra }); };

  // 들어올 때: 상대가 해 준 일 팝업 + 비 오는 날 자동 물주기
  useEffect(() => {
    const key = `gardenSeen.${me}`;
    let seen = 0; try { seen = Number(localStorage.getItem(key)) || 0; } catch { /* 저장소 없음 */ }
    const v = visitsSince(gardenOf(myData), otherName, seen);
    if (v.length) {
      const w = v.filter((x) => x.what === 'water').length, b = v.length - w;
      later(() => setPopup([w ? `💧 ${otherName}가 꽃 ${w}개에 물 줬어요` : '', b ? `🐛 ${otherName}가 벌레를 ${b}번 잡아 줬어요` : ''].filter(Boolean).join('\n')), 500);
      later(() => setPopup(null), 4300);
    }
    try { localStorage.setItem(key, String(Date.now())); } catch { /* 저장소 없음 */ }
    if (weatherOf(today) !== 'sun') {
      rainGarden(db, docRef, me, today).then((r) => {
        if (!r.ok) return;
        const ng = { ...gardenOf(myData), ...mine, plots: r.plots };
        setMine((g) => ({ ...g, plots: r.plots })); onPatch?.({ garden: ng });
        later(() => say(`${WEATHER[weatherOf(today)].emoji} 비가 와서 꽃 ${r.n}개가 물을 마셨어요${r.bloom ? ` · ${r.bloom}송이가 활짝!` : ''}`, 3400), v.length ? 4400 : 600);
      }).catch((e) => console.error('정원 비 오류:', e));
    }
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps -- 처음 열 때 한 번

  // 식인괴물꽃: 가끔 입을 쩍 — 햄찌가 놀란다
  const monsterKey = garden.plots.map((p, i) => (p?.seed === 'monster' && stageOf(p) === 3 && !isDead(p, today, scare) ? i : -1)).filter((i) => i >= 0).join(',');
  useEffect(() => {
    if (reduce || !monsterKey) return undefined;
    const list = monsterKey.split(',').map(Number);
    let id = 0;
    const loop = () => {
      id = setTimeout(() => {
        if (!document.hidden) {
          const i = list[Math.floor(Math.random() * list.length)];
          [1, 2, 1, 2, 0].forEach((f, k) => later(() => setChomp((c) => ({ ...c, [i]: f })), k * 160));
          if (!busyRef.current && Math.random() < 0.55) { later(() => { setHamFx('scare'); setBubble(pick1(['깜짝!! 😱', '히익!', '무, 물지 마…'])); }, 200); later(() => { setHamFx(null); setBubble(null); }, 1500); }
        }
        loop();
      }, 4500 + Math.random() * 4500);
    };
    loop();
    return () => clearTimeout(id);
  }, [monsterKey, reduce]);

  // 정원 손님: 가끔 나비·꿀벌·달팽이가 온다(최대 2). 이리저리 날다가 16초 뒤 떠난다. 식인괴물꽃이 피어 있으면 가끔 꿀꺽
  useEffect(() => {
    if (reduce || !W) return undefined;
    let id = 0;
    const rnd = (a, b) => a + Math.random() * (b - a);
    const spawn = () => {
      const kind = pick1(['butterfly', 'butterfly', 'bee', 'snail']), gid = ++gidRef.current, snail = kind === 'snail';
      const upd = (fn) => setGuests((all) => all.map((x) => (x.id === gid && !x.gone ? fn(x) : x)));
      setGuests((gs) => (gs.length >= 2 ? gs : [...gs, { id: gid, kind, x: snail ? -20 : rnd(0.1, 0.9) * W, y: snail ? H * 0.965 : -20, dur: 0 }]));
      for (let k = 0; k < 9; k++) later(() => upd((x) => (snail ? { ...x, x: Math.min(W * 0.95, x.x + W * 0.09), dur: 1900 } : { ...x, x: rnd(0.08, 0.92) * W, y: rnd(0.3, 0.92) * H, dur: 1500 })), 80 + k * (snail ? 2000 : 1600));
      const ms = plotsRef.current.map((p, i) => (p?.seed === 'monster' && stageOf(p) === 3 ? i : -1)).filter((i) => i >= 0);
      if (ms.length && !snail && Math.random() < 0.3) {
        const i = ms[0], s = spot(i);
        later(() => upd((x) => ({ ...x, x: s.cx, y: s.cy - ph * 0.72, dur: 1200, doom: true })), 5200);
        later(() => {
          [1, 2, 1, 0].forEach((f, k) => later(() => setChomp((c) => ({ ...c, [i]: f })), k * 140));
          setGuests((all) => { if (!all.some((x) => x.id === gid)) return all; setPoof({ x: s.cx, y: s.cy - ph * 0.7, t: '꿀꺽! 😋' }); later(() => setPoof(null), 900); return all.filter((x) => x.id !== gid); });
        }, 6500);
      } else later(() => upd((x) => ({ ...x, x: snail ? W + 30 : x.x < W / 2 ? -40 : W + 40, y: snail ? x.y : -30, dur: 2200, gone: true })), 15500);
      later(() => setGuests((all) => all.filter((x) => x.id !== gid)), 18000);
    };
    const loop = () => { id = setTimeout(() => { if (!document.hidden) spawn(); loop(); }, 7000 + Math.random() * 7000); };
    later(() => { if (!document.hidden) spawn(); }, 2500);   // 들어오자마자 한 마리
    loop();
    return () => clearTimeout(id);
  }, [W, H, reduce, ph]);   // eslint-disable-line react-hooks/exhaustive-deps -- spot는 W로 정해진다

  // 정원사: 들어올 때 지난 날들 정산(물·벌레·일당) + 꽃밭 길 구석구석 돌아다니며 물뿌리개로 물 주는 연출
  useEffect(() => {
    if (tended.current) return;
    tended.current = true;
    if (!gardenOf(myData).hands.length) return;
    tendGarden(db, docRef, me, today).then((r) => {
      if (!r.ok) return;
      setMine((g) => { const ng = { ...g, plots: r.plots, hands: r.hands }; onPatch?.({ garden: ng, coins: r.coins }); return ng; });
      const parts = [r.waters ? `물 ${r.waters}번` : '', r.bugs ? `벌레 ${r.bugs}마리` : '', r.bloom ? `꽃 ${r.bloom}송이 활짝` : ''].filter(Boolean).join(' · ');
      later(() => say(r.worked ? `🧑‍🌾 정원사가 일했어요${parts ? ` — ${parts}` : ''} · 일당 -${r.wage}코인${r.broke ? ' (코인이 모자라 쉰 날도 있어요)' : ''}` : '🧑‍🌾 코인이 모자라 정원사가 쉬었어요', 3600), 900);
    }).catch((e) => console.error('정원사 정산 오류:', e));
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps -- 처음 열 때 한 번
  const jobsOf = (h) => mine.plots.map((p, i) => (p && gCovered(mine, i) && Math.floor(i / GARDENER.perHand) === h && stageOf(p) < 3 && !isDead(p, today, scareOf(mine)) ? i : -1)).filter((i) => i >= 0);
  const hire = async () => {
    if (busyRef.current) return;
    busyRef.current = true; setBusy(true);
    const r = await hireGardener(db, docRef, me, today).catch((e) => { console.error(e); return { ok: false }; });
    busyRef.current = false; setBusy(false);
    if (!r.ok) { say(r.error === 'coins' ? '코인이 모자라요' : '더는 고용할 수 없어요'); return; }
    const ng = { ...mine, hands: r.garden.hands }; setMine(ng); onPatch?.({ garden: ng, coins: r.coins });
    const n = ng.hands.length;
    say(`🧑‍🌾 ${n}번 정원사를 고용했어요!`, 3800);
  };

  const switchTo = async (v) => {
    if (busyRef.current || v === view) return;
    setPicker(null);
    if (v === 'other') {
      let g;
      try { const d = await loadOther(); g = gardenOf(d); setOther(g); } catch (e) { console.error('정원 불러오기 오류:', e); say('정원을 불러오지 못했어요'); return; }
      if (weather !== 'sun') rainGarden(db, docRef, otherName, today).then((r) => { if (r.ok) setOther((x) => ({ ...(x ?? g), plots: r.plots })); }).catch((e) => console.error('정원 비 오류:', e));
    }
    setView(v); setHamDur(0); setHam(home);
  };

  // 길 그물을 따라 여러 점을 차례로 걷는다(두둑을 가로지르지 않는다)
  const walkPath = (pts, cb, speed = WORK_SPEED) => {
    if (!hamster || reduce || !hamRef.current) { if (pts.length) { setHamDur(0); setHam(pts[pts.length - 1]); } cb(); return; }
    let t = 0, prev = hamRef.current;
    setWalking(true);
    pts.forEach((p) => {
      const d = Math.round(Math.hypot(p.x - prev.x, p.y - prev.y) * speed) + 60, from = prev;
      later(() => { if (Math.abs(p.x - from.x) > 1) setHamFlip(p.x < from.x); setHamDir(walkDirOf(from, p)); setHamDur(d); setHam(p); }, t);
      t += d; prev = p;
    });
    later(() => { setWalking(false); cb(); }, t);
  };
  const walkTo = (i, cb) => { const st = standOf(i); walkPath(routeTo(hamRef.current, st), () => { setHamFlip(st.left); cb(); }); };
  const flow = useWorkFlow({ busyRef, setBusy, run: (j) => (j.id ? doPlant(j.i, j.id) : j.pot !== undefined ? doHarvest(j.i, j.pot) : onPlot(j.i)), goHome: () => idleHome() });
  const rest = (ms = 900) => later(() => flow.end(), ms);   // 일이 끝나도 그 자리에 머문다(줄 선 칸이 있으면 바로 다음 일)
  const idleHome = () => {   // 한동안 아무 일이 없을 때만 집으로
    const h = hamRef.current;
    if (!h || Math.hypot(h.x - home.x, h.y - home.y) < 4) return;
    flow.begin();
    walkPath(routeTo(hamRef.current, home), () => { setHamFlip(false); flow.end(true); });
  };
  const start = () => flow.begin();
  const fail = (t) => { say(t); setCan(false); setAction(null); setHamFx(null); rest(300); };
  // 땅 넓히기(1.0.264): 햄찌가 터로 내려가 괭이질 → 흙이 튀고 말뚝이 흔들림 → 새 화단 세 개가 톡톡 솟는다
  const doLand = () => {
    if (busyRef.current) return;
    const n0 = mine.plots.length, ly = lotTop + W * LOT * 0.8;
    start(); setPicker(null);
    walkPath([...routeTo(hamRef.current, { x: W * 0.045, y: ly }), { x: W * 0.16, y: ly }], () => {
      setHamFlip(false); setHamFx('bob'); setDig(true); setBubble('영차! 영차!');
      const t0 = Date.now();
      buyGardenLand(db, docRef, me).then((r) => {
        later(() => {
          setDig(false); setHamFx(null);
          if (!r.ok) { setBubble(null); fail(r.error === 'coins' ? '코인이 모자라요' : '넓히지 못했어요'); return; }
          patchMine(r.garden, { coins: r.coins }); setFresh(n0); setHamFx('hop'); setBubble('넓어졌다! 🎉');
          say(`🌷 꽃밭이 ${r.garden.plots.length}칸이 됐어요`);
          later(() => { setFresh(null); setBubble(null); setHamFx(null); }, 1600);
          rest(1300);
        }, Math.max(0, 1600 - (Date.now() - t0)));
      }).catch((e) => { console.error('땅 넓히기 오류:', e); setDig(false); setBubble(null); fail('넓히지 못했어요. 잠시 후 다시 해 주세요'); });
    });
  };
  const setPlots = (plots) => { if (view === 'mine') patchMine({ ...mine, plots }); else setOther((g) => ({ ...g, plots })); };

  const doWater = (i) => {
    const p = garden.plots[i], s = seedOf(p.seed), scary = p.seed === 'monster' && stageOf(p) >= 2;
    start();
    walkTo(i, () => {
      setCan(true); setHamFx('bob'); setAction({ i, kind: 'water' });
      if (scary) {
        if (stageOf(p) === 3) [1, 2, 1, 2, 1, 0].forEach((f, k) => later(() => setChomp((c) => ({ ...c, [i]: f })), 300 + k * 150));
        later(() => { setCan(false); setHamFx('scare'); setBubble('으악! 깨물었어 😵'); }, 700);
      }
      const t0 = Date.now();
      waterPlot(db, docRef, owner, me, i, today).then((r) => {
        later(() => {
          setCan(false); setHamFx(null); setAction(null); setBubble(null);
          if (!r.ok) { fail(r.error === 'done' ? '오늘은 이미 물을 줬어요' : r.error === 'bloomed' ? '벌써 꽃이 다 피었어요' : r.error === 'pest' ? '벌레부터 잡아 주세요!' : '물을 주지 못했어요'); return; }
          setPlots(r.plots);
          const m = r.mut && MUTS[r.mut];
          setBubble(r.bloom ? (m ? `${m.emoji} ${m.name}꽃이다!!` : '피었다! 🌸') : r.grew ? '쑥쑥!' : '💧 +1');
          say(r.bloom ? `${m ? `${m.emoji} 우와, ${m.name}꽃이 피었어요!` : `${s.emoji} ${s.name} 꽃이 활짝 피었어요!`}`
            : r.both ? '둘이 같이 물을 줘서 오늘은 두 배로 자랐어요 💕'
            : r.revived ? '시들었던 꽃이 다시 기운을 차렸어요!'
            : r.grew ? `${STAGE_NAMES[stageOf(r.plot)]}이 됐어요! (${Math.min(r.plot.pts, s.need)}/${s.need})`
            : `물을 줬어요 (${r.plot.pts}/${s.need})`, 3200);
          if (r.fairy) {
            later(() => {
              setFairy({ x: -30, y: H * 0.45, dur: 0 });
              later(() => setFairy({ x: W + 30, y: H * 0.62, dur: 2600 }), 60);
              r.plots.forEach((q, j) => { if (q && j !== i) later(() => setAction({ i: j, kind: 'fairy' }), 300 + j * 300); });
              say(`🧚 요정이 나타났어요! 둘이 같이 물을 준 선물로 다른 꽃 ${r.fairyGrew}개가 한 번씩 더 자랐어요`, 4200);
              later(() => { setFairy(null); setAction(null); }, 2900);
            }, 900);
          }
          later(() => setBubble(null), 1200);
          rest(r.fairy ? 2400 : 900);
        }, Math.max(0, (scary ? 1500 : 1300) - (Date.now() - t0)));
      }).catch((e) => { console.error('물주기 오류:', e); fail('물을 주지 못했어요. 잠시 후 다시 해 주세요'); });
    });
  };
  const doCatch = (i, pest) => {
    start();
    walkTo(i, () => {
      setHamFx('hop'); setBubble(pest.kind === 'bug' ? '요 녀석!' : '영차 영차!'); setAction({ i, kind: 'catch' });
      catchPest(db, docRef, owner, me, i, today).then((r) => {
        later(() => {
          setHamFx(null); setAction(null);
          if (!r.ok) { fail(r.error === 'dead' ? '이미 시들어 버렸어요…' : '잡지 못했어요'); return; }
          const { cx, cy } = spot(i);
          setPoof({ x: cx, y: cy - ph * 0.45, t: r.coin ? '+1 🪙' : '잡았다!' }); later(() => setPoof(null), 900);
          if (view === 'mine') patchMine({ ...mine, plots: r.plots, ...(r.pc ? { pc: r.pc } : {}) }, r.coin ? { coins: r.coins } : {});
          else { setOther((g) => ({ ...g, plots: r.plots })); if (r.coin) { setMine((g) => ({ ...g, pc: r.pc })); onPatch?.({ garden: { ...mine, pc: r.pc }, coins: r.coins }); } }
          if (r.coin) onCoin?.(r.coin);
          setBubble(pest.kind === 'bug' ? '벌레 잡았다! 🐛' : '잡초 뽑았다! 🌿');
          say(`${pest.kind === 'bug' ? '🐛 벌레를 잡았어요' : '🌿 잡초를 뽑았어요'}${r.coin ? ' +1코인' : ''}`);
          later(() => setBubble(null), 1100);
          rest(800);
        }, 900);
      }).catch((e) => { console.error('벌레 잡기 오류:', e); fail('잡지 못했어요. 잠시 후 다시 해 주세요'); });
    });
  };
  const doPull = (i) => {
    start();
    walkTo(i, () => {
      setHamFx('bob'); setAction({ i, kind: 'pull' }); setBubble('끄응…');
      pullPlot(db, docRef, me, i, today).then((r) => {
        later(() => {
          setHamFx(null); setAction(null);
          if (!r.ok) { fail('뽑지 못했어요'); return; }
          patchMine(r.garden);
          setBubble('잘 가… 🥀'); say('시든 꽃을 뽑았어요');
          later(() => setBubble(null), 1200);
          rest(900);
        }, 1100);
      }).catch((e) => { console.error('뽑기 오류:', e); fail('뽑지 못했어요. 잠시 후 다시 해 주세요'); });
    });
  };
  const doPlant = (i, id) => {
    setPicker(null);
    if (busyRef.current) { flow.enqueue({ i, id }); return; }
    start();
    walkTo(i, () => {
      setHamFx('bob');
      plantSeed(db, docRef, me, i, id, today).then((r) => {
        setHamFx(null);
        if (!r.ok) { fail(r.error === 'noseed' ? '씨앗이 없어요' : '심지 못했어요'); return; }
        patchMine(r.garden); setAction({ i, kind: 'plant' });
        if (r.morph) { setBubble('어?! 무지개빛…! 🌈'); say(`🌈 무지개가 뜬 날이라 ${seedOf(id).name} 씨앗이 무지개꽃 씨앗으로 변했어요!`, 3600); }
        else { setBubble('영차! 🌱'); say(`${seedOf(id).emoji} ${seedOf(id).name} 씨앗을 심었어요`); }
        later(() => { setAction(null); setBubble(null); }, 1100);
        rest(900);
      }).catch((e) => { console.error('심기 오류:', e); setHamFx(null); fail('심지 못했어요. 잠시 후 다시 해 주세요'); });
    });
  };
  const doHarvest = (i, pot) => {
    setPicker(null);
    if (busyRef.current) { flow.enqueue({ i, pot }); return; }
    const p = garden.plots[i], s = seedOf(p.seed);
    start();
    walkTo(i, () => {
      setHamFx('hop');
      harvestPlot(db, docRef, me, i, { pot, today }).then((r) => {
        setHamFx(null);
        if (!r.ok) { fail(r.error === 'pot_have' ? '이 꽃 화분은 이미 있어요' : '수확하지 못했어요'); return; }
        if (r.ownedItems) setOwned(r.ownedItems);
        patchMine(r.garden, { coins: r.coins, ...(r.ownedItems ? { ownedItems: r.ownedItems } : {}) });
        if (r.coin) onCoin?.(r.coin);
        const m = r.mutKind && MUTS[r.mutKind];
        const { cx, cy } = spot(i);
        setPoof({ x: cx, y: cy - ph * 0.6, t: pot ? '🪴' : `+${r.coin} 🪙` }); later(() => setPoof(null), 1000);
        setBubble(pot ? '화분에 쏙! 🪴' : r.lucky ? '🍀 행운이다!' : m ? `${m.emoji} 반짝반짝!` : `${s.emoji} 수확!`);
        const head = pot ? `🪴 ${s.name} 화분을 만들었어요!` : r.lucky ? `🍀 행운! 코인 두 배 +${r.coin}코인` : `${m ? `${m.emoji} ${m.name} ` : s.emoji + ' '}${s.name} 수확! +${r.coin}코인`;
        const extra = r.got.map((x) => (x.hybrid ? `💞 새 품종 ${seedOf(x.id).name} 씨앗이 생겼어요!` : `🌱 옆 꽃에서 ${seedOf(x.id).name} 씨앗이 날아왔어요`)).join(' ');
        say(`${head}${extra ? ` · ${extra}` : ''}`, extra ? 4600 : 3200);
        later(() => setBubble(null), 1300);
        rest(1000);
      }).catch((e) => { console.error('수확 오류:', e); setHamFx(null); fail('수확하지 못했어요. 잠시 후 다시 해 주세요'); });
    });
  };
  const tapGuest = (g) => {
    if (g.doom || g.gone) return;
    setGuests((all) => all.filter((x) => x.id !== g.id));
    setPoof({ x: g.x, y: g.y, t: GUESTS[g.kind].emoji }); later(() => setPoof(null), 900);
    catchGuest(db, docRef, me, g.kind, today).then((r) => {
      const gk = GUESTS[g.kind];
      if (!r.ok) { say(r.error === 'cap' ? `${gk.emoji} 오늘은 손님 선물을 다 받았어요. 내일 또 와요!` : '놓쳤어요'); return; }
      setMine((x) => ({ ...x, seeds: r.garden.seeds, gst: r.garden.gst })); onPatch?.({ garden: { ...mine, seeds: r.garden.seeds, gst: r.garden.gst }, coins: r.coins });
      if (r.coin) onCoin?.(r.coin);
      say(r.seed ? `${gk.emoji} ${gk.name}가 ${seedOf(r.seed).name} 씨앗을 업고 왔어요!` : `${gk.emoji} ${gk.name}를 잡았어요! +${r.coin}코인`);
    }).catch((e) => { console.error('손님 오류:', e); say('놓쳤어요'); });
  };

  // 농장 길(2026-12-09): 오른쪽 길을 따라 갈림길로 — 햄찌가 화면 밖으로 걸어 나간 뒤 넘어간다
  const goPath = () => {
    if (busyRef.current || !onPath) return;
    start(); setPicker(null);
    const done = () => { busyRef.current = false; setBusy(false); onPath(); };
    if (!hamster || !ham || reduce) { done(); return; }
    walkPath([...routeTo(hamRef.current, { x: W * 0.955, y: W * TOPY }), { x: W + 24, y: W * TOPY }], done, 3.2);
  };
  const onPlot = (i) => {
    const p = garden.plots[i], st = stageOf(p), pest = pestOf(p, today, scare), dead = isDead(p, today, scare), mineV = view === 'mine';
    if (busyRef.current && !(mineV && (!p || (!dead && !pest && st === 3)))) { flow.enqueue({ i }); return undefined; }   // 일하는 중에 누른 칸은 줄을 세워 차례로(심기·수확 고르기 창은 바로 연다)
    if (!p) { if (!mineV) return say('빈 화단이에요'); setPicker((x) => (x?.i === i && x.type === 'seed' ? null : { type: 'seed', i })); return undefined; }
    if (dead) return mineV ? doPull(i) : say('시들어 버렸어요…');
    if (pest) return doCatch(i, pest);
    if (st === 3) { if (!mineV) return say('활짝 피었어요!'); setPicker((x) => (x?.i === i && x.type === 'harvest' ? null : { type: 'harvest', i })); return undefined; }
    if (!mineV) {
      const ck = planWater({ garden }, i, me, today);
      if (!ck.ok) return say(ck.error === 'done' ? '오늘은 이미 물을 줬어요' : '물을 줄 수 없어요');
      return doWater(i);
    }
    if (wateredBy(p, today, me)) return say(waterersToday(p, today).length >= 2 ? '오늘은 둘 다 물을 줬어요' : '오늘은 이미 물을 줬어요');
    return doWater(i);
  };

  // 일하는 몸짓(2026-12-09): 심기 = 괭이질 · 물 = 붓기 · 벌레·잡초 = 덮치기 · 뽑기 = 잡아당기기 · 수확 = 번쩍 들기 · 식인꽃 = 깜짝
  const pose = walking ? null : hamFx === 'scare' ? 'surprise' : action?.kind === 'catch' ? 'pounce' : action?.kind === 'pull' ? 'tug' : can || action?.kind === 'water' ? 'pour' : hamFx === 'hop' ? 'hold' : hamFx === 'bob' ? 'hoe' : null;
  const seedsHave = SEEDS.filter((s) => mine.seeds[s.id] > 0);
  const hp = picker?.type === 'harvest' ? garden.plots[picker.i] : null, hs2 = hp && seedOf(hp.seed);
  const hat = HATS[season] ?? 'straw', fall = FALL[season], decoY = W * 0.27;

  return (
    <Dialog open={open} onClose={() => { if (!busyRef.current) onClose(); }} fullScreen PaperProps={{ className: 'cy-pop', sx: { backgroundImage: 'none' } }}>
      <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', pt: 'calc(env(safe-area-inset-top) + 10px)', boxSizing: 'border-box', ...KF, ...BUILD_KF }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px', px: '14px', pb: '8px' }}>
          <Typography sx={{ flex: 1, fontFamily: jua, fontSize: '1.2rem', color: 'var(--cy-title)' }}>🌱 햄찌 정원</Typography>
          <Box sx={{ px: '9px', py: '3px', borderRadius: '10px', bgcolor: 'var(--cy-bar)', border: '1.5px solid var(--cy-line)', fontFamily: font, fontSize: '0.74rem', fontWeight: 700, color: 'var(--cy-text)' }}>{WEATHER[weather].emoji} 오늘 {WEATHER[weather].name}</Box>
          <Box component="button" type="button" onClick={() => { if (!busyRef.current) onClose(); }} aria-label="닫기" sx={{ width: 44, height: 44, borderRadius: '50%', border: 'none', bgcolor: 'transparent', color: 'var(--cy-text)', fontSize: '1.4rem', cursor: 'pointer' }}>✕</Box>
        </Box>
        <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto', px: '14px', pb: 'calc(env(safe-area-inset-bottom) + 16px)' }}>
          <Box role="tablist" sx={{ display: 'flex', gap: '6px', mb: '8px' }}>
            {[['mine', '🏡 내 정원'], ['other', `🌷 ${otherName} 정원`]].map(([k, t]) => (
              <Box key={k} component="button" type="button" role="tab" aria-selected={view === k} onClick={() => switchTo(k)} disabled={busy}
                sx={{ flex: 1, minHeight: 40, borderRadius: '12px', cursor: 'pointer', fontFamily: jua, fontSize: '0.9rem', border: `1.5px solid ${view === k ? 'var(--cy-title)' : 'var(--cy-line)'}`, bgcolor: view === k ? 'var(--cy-title)' : 'var(--cy-bar)', color: view === k ? 'var(--cy-on, #fff)' : 'var(--cy-text)' }}>{t}</Box>
            ))}
          </Box>

          <Box ref={setBoxEl} sx={{ width: '100%' }}>{W > 0 && (
            <Box data-garden-scene sx={{ position: 'relative', width: W, height: H, borderRadius: '16px', overflow: 'hidden', border: '3px solid var(--cy-line)', boxSizing: 'border-box' }}>
              {/* 하늘·울타리 + 밟아 다진 흙길 + 두둑 9개(텃밭과 같은 흙 질감: 물 먹으면 진하게, 마르면 갈라짐) */}
              <svg width={W} height={W * 0.22} aria-hidden="true" style={{ position: 'absolute', left: 0, top: 0 }}>
                <defs><linearGradient id="gdSky" x1="0" y1="0" x2="0" y2="1">{weather === 'rain' ? <><stop offset="0" stopColor="#8fa3b8" /><stop offset="1" stopColor="#c9d5e0" /></> : <><stop offset="0" stopColor="#bfe6ff" /><stop offset="1" stopColor="#e8f7ff" /></>}</linearGradient></defs>
                <rect width={W} height={W * 0.22} fill="url(#gdSky)" />
                {weather !== 'rain' && <circle cx={W * 0.86} cy={W * 0.06} r={W * 0.04} fill="#ffe27a" />}
                {weather === 'rainbow' && RAINBOW.map((c, k) => <path key={c} d={`M ${W * 0.1 + k * 4} ${W * 0.16} A ${W * 0.38 - k * 4} ${W * 0.13 - k * 4} 0 0 1 ${W * 0.86 - k * 4} ${W * 0.16}`} fill="none" stroke={c} strokeWidth="4" opacity=".7" />)}
                <ellipse cx={W * 0.55} cy={W * 0.05} rx={W * 0.09} ry={W * 0.025} fill={weather === 'rain' ? '#7d8a99' : '#fff'} opacity=".9" />
                <rect y={W * 0.15} width={W} height={W * 0.07} fill={weather === 'rain' ? '#7fb45c' : '#8fc463'} />
                {Array.from({ length: 14 }, (_, i) => <rect key={i} x={i * (W / 13) - 4} y={W * 0.1} width={W / 20} height={W * 0.1} rx="2" fill="#f3e1c2" stroke="#b08a5a" strokeWidth="1.2" />)}
                <rect y={W * 0.13} width={W} height={W * 0.018} fill="#e7cfa4" />
              </svg>
              <Box component="img" src={pathGround(Math.ceil(W / 3), Math.ceil((H - W * 0.2) / 3))} alt="" sx={{ ...PIX, position: 'absolute', left: 0, top: W * 0.2, width: Math.ceil(W / 3) * 3, height: Math.ceil((H - W * 0.2) / 3) * 3, filter: weather === 'sun' ? 'none' : 'brightness(.9) saturate(1.1)' }} />
              <svg width={W} height={H} aria-hidden="true" style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none' }}>
                {Array.from({ length: 22 }, (_, k) => { const x = (k * 0.047 + ((k * 37) % 7) * 0.004) * W, y = W * 0.205 + (k % 3) * 2; return <g key={k} fill={k % 2 ? '#6fb85a' : '#5ea84a'}><rect x={x} y={y} width="2" height="5" /><rect x={x + 3} y={y + 1} width="2" height="4" /></g>; })}
                {/* 길가 작은 꽃 */}
                {[[0.03, 0.5], [0.97, 0.78], [0.03, 1.1], [0.97, 1.38], [0.5, 1.39]].map(([x, y], k) => <g key={`f${k}`}><circle cx={x * W} cy={y * W} r="2.2" fill={['#ff8fb0', '#ffd23f', '#b59cff', '#ff8fb0', '#7fc6ff'][k]} /><circle cx={x * W} cy={y * W} r=".9" fill="#fff" /></g>)}
                {rowsOf(nRows).flatMap((ry) => COLS.map((cx) => <ellipse key={`${cx}${ry}`} cx={cx * W + 3} cy={ry * W - bedImgH * 9 / 22 + bedImgH + 1} rx={bedW * 0.5} ry={W * 0.012} fill="#6b4f33" opacity=".28" />))}
              </svg>
              <Box sx={{ position: 'absolute', left: 8, top: 6, px: '8px', py: '2px', borderRadius: '8px', bgcolor: '#fffdf4', border: '2px solid #b08a5a', fontFamily: jua, fontSize: '0.78rem', color: '#6b4429', zIndex: 2 }}>🌱 {owner}의 정원</Box>
              {lotStep && <LandLot W={W} top={lotTop} h={W * LOT} step={lotStep} locked={lvOf(mine.xp) < lotStep.lv} digging={dig} reduce={reduce} disabled={busy}
                onTap={() => confirmBuy('땅 넓히기', lotStep.price, doLand)} />}

              {onPath && view === 'mine' && (
                <Box component="button" type="button" data-path="sign" onClick={goPath} disabled={busy}
                  sx={{ position: 'absolute', right: 6, top: W * TOPY - 46, minHeight: 34, px: '8px', borderRadius: '10px', border: '1.5px solid #b08a5a', bgcolor: 'rgba(255,253,244,0.95)', fontFamily: font, fontSize: '0.7rem', fontWeight: 700, color: '#5a3a20', cursor: 'pointer', zIndex: 1100 }}>🪧 갈림길 →</Box>
              )}
              {/* 정원 꾸미기 */}
              {garden.deco.includes('sign') && (
                <Box sx={{ position: 'absolute', left: W * 0.44 - 33, top: decoY - 48, width: 66, height: 48, zIndex: Math.round(decoY), pointerEvents: 'none' }}>
                  <Box component="img" src={signSprite()} alt="" sx={{ ...PIX, width: 66, height: 48 }} />
                  <Box sx={{ position: 'absolute', left: 0, right: 0, top: 4, textAlign: 'center', fontFamily: jua, fontSize: '0.6rem', color: '#5a3a20', lineHeight: 1.15, whiteSpace: 'pre' }}>{`${owner}의\n정원`}</Box>
                </Box>
              )}
              {garden.deco.includes('pinwheel') && (
                <Box sx={{ position: 'absolute', left: W * 0.59 - 18, top: decoY - 62, width: 36, height: 62, zIndex: Math.round(decoY), pointerEvents: 'none' }}>
                  <Box sx={{ position: 'absolute', left: 16, top: 16, width: 4, height: 46, bgcolor: '#8a5a3b', border: '1px solid #3a2618', boxSizing: 'border-box' }} />
                  <Box sx={{ position: 'absolute', left: 0, top: 0, width: 36, height: 36, animation: reduce ? 'none' : `gdSpin ${weather === 'rain' ? 0.7 : 1.6}s linear infinite` }}><Box component="img" src={pinwheelSprite()} alt="" sx={{ ...PIX, width: 36, height: 36 }} /></Box>
                </Box>
              )}
              {garden.deco.includes('scarecrow') && (
                <Box sx={{ position: 'absolute', left: W * 0.74 - 30, top: decoY - 90, width: 60, height: 90, zIndex: Math.round(decoY), pointerEvents: 'none' }}>
                  <Box sx={{ width: '100%', height: '100%', transformOrigin: '50% 100%', animation: reduce ? 'none' : 'gdScare 3.2s ease-in-out infinite' }}><Box component="img" src={scarecrowSprite(hat)} alt="" sx={{ ...PIX, width: 60, height: 90 }} /></Box>
                </Box>
              )}

              {/* 꽃 */}
              {garden.plots.map((p, i) => {
                const { cx, cy } = spot(i), st = stageOf(p), pest = pestOf(p, today, scare), dead = isDead(p, today, scare), life = hpOf(p, today, scare);
                const dry = isDry(p, today) || (!!pest && pest.age >= 1), gold = p?.mut === 'gold' && st === 3 && !dead, giant = p?.mut === 'giant' && st === 3;
                const act = action?.i === i ? action.kind : null, k = giant ? 1.35 : 1, w = Math.round(pw * k), h = Math.round(ph * k);
                const frOf = (t) => (p?.seed === 'monster' && st === 3 ? (chomp[i] ?? 0) : Math.floor(t / 3) % 2), ticks = st === 3 && (p?.seed === 'heartbloom' || p?.seed === 'bananamon');
                const anim = reduce ? 'none' : act === 'water' ? (p?.seed === 'monster' && st >= 2 ? 'gdWiggle .18s 6' : 'gdWiggle .5s 2') : act === 'plant' || act === 'fairy' ? 'gdPop .45s ease-out' : act === 'catch' ? 'gdWiggle .25s 3' : act === 'pull' ? 'gdWiggle .2s 5' : dead ? 'none' : pest ? 'gdDie 1.4s ease-in-out infinite' : st === 3 ? `gdSway ${2.4 + i * 0.3}s ease-in-out infinite` : 'none';
                const by = waterersToday(p, today), s = p && seedOf(p.seed);
                const label = !p ? (view === 'mine' ? '＋ 심기' : '빈 화단')
                  : dead ? '💀 죽었어요' + (view === 'mine' ? ' · 뽑기' : '')
                  : pest ? `${pest.kind === 'bug' ? '🐛' : '🌿'} 잡아 줘! ${'♥'.repeat(life)}${'♡'.repeat(GARDEN.hp - life)}`
                  : st === 3 ? `${gold ? '✨' : giant ? '🔎' : s.emoji} ${view === 'mine' ? '수확!' : '활짝!'}`
                  : `${s.emoji} ${STAGE_NAMES[st]} ${Math.min(p.pts, s.need)}/${s.need}${dry ? ' 🥀' : ''}${by.length ? ' ' + '💧'.repeat(by.length) : ''}`;
                const wet = !!p && !dead && (by.length > 0 || p.gw === today || p.rain === today), parched = dead || (!!p && dry);
                const bedY = cy - (bedImgH * 9) / 22, bot = bedY + bedImgH, hasHelper = gCovered(garden, i) && view === 'mine';
                return (
                  <Box key={i}>
                    <Box sx={{ position: 'absolute', left: cx - bedW / 2, top: bedY, width: bedW, height: bedImgH, zIndex: 2, pointerEvents: 'none', animation: fresh !== null && i >= fresh && view === 'mine' && !reduce ? `fbBed .55s ease-out ${(i - fresh) * 0.18}s both` : 'none' }}>
                      <Box component="img" src={soilBed(parched ? 'dry' : 'plain', i + 20)} alt="" sx={{ ...PIX, position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
                      <Box component="img" src={soilBed('wet', i + 20)} alt="" sx={{ ...PIX, position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: wet || act === 'water' ? 1 : 0, transition: 'opacity 1.4s ease-in' }} />
                      {act === 'water' && !reduce && [0, 1].map((k) => <Box key={k} sx={{ position: 'absolute', left: '22%', top: '10%', width: '56%', height: '55%', borderRadius: '50%', border: '2px solid rgba(190,225,250,0.9)', animation: `gdPoof .9s ease-out ${k * 0.45}s infinite` }} />)}
                    </Box>
                    {hasHelper && <Box aria-hidden="true" sx={{ position: 'absolute', left: cx + bedW / 2 - 15, top: bot - 15, fontSize: '0.66rem', zIndex: 3, pointerEvents: 'none' }}>🧑‍🌾</Box>}
                    {p && (
                      <Box sx={{ position: 'absolute', left: cx - w / 2, top: cy + bedTopH * 0.18 - h, width: w, height: h, zIndex: Math.round(cy), pointerEvents: 'none' }}>
                        <Box sx={{ width: '100%', height: '100%', transformOrigin: '50% 100%', animation: anim }}>
                          <TickImg reduce={reduce || !ticks} src={(t) => plantSprite(p.seed, st, { dry: !dead && dry, dead, gold, frame: frOf(t) })} sx={{ ...PIX, width: '100%', height: '100%', animation: gold && !reduce ? 'gdGlow 1.6s ease-in-out infinite' : 'none', filter: gold && reduce ? 'drop-shadow(0 0 4px #ffd23f)' : undefined }} />
                        </Box>
                      </Box>
                    )}
                    {p && pest && !dead && (
                      <>
                        <Box sx={{ position: 'absolute', left: pest.kind === 'bug' ? cx - 13 : cx - w * 0.62, top: pest.kind === 'bug' ? cy - h * (st >= 2 ? 0.55 : 0.3) : cy - 26, width: pest.kind === 'bug' ? 26 : 30, height: pest.kind === 'bug' ? 15 : 30, zIndex: Math.round(cy) + 2, pointerEvents: 'none' }}>
                          <Box sx={{ width: '100%', height: '100%', animation: reduce ? 'none' : pest.kind === 'bug' ? 'gdCrawl 2.4s linear infinite' : 'gdSway 1.1s ease-in-out infinite', transformOrigin: '50% 100%' }}>
                            <TickImg reduce={reduce} src={(t) => pestSprite(pest.kind, Math.floor(t / 2))} sx={{ ...PIX, width: '100%', height: '100%' }} />
                          </Box>
                        </Box>
                        <Box aria-hidden="true" sx={{ position: 'absolute', left: cx + w * 0.22, top: cy - h * (st >= 2 ? 1 : 0.55) - 6, zIndex: 950, fontFamily: jua, fontSize: '1.1rem', color: '#e0344b', textShadow: '0 0 3px #fff, 0 0 3px #fff', animation: reduce ? 'none' : 'gdAlert .8s ease-in-out infinite', pointerEvents: 'none' }}>!</Box>
                      </>
                    )}
                    {st === 3 && !dead && !pest && !reduce && <Box aria-hidden="true" sx={{ position: 'absolute', left: cx + w * 0.3, top: cy - h * 0.95, fontSize: '0.8rem', animation: 'gdFloat 2.4s ease-out infinite', animationDelay: `${i * 0.6}s`, zIndex: 900, pointerEvents: 'none' }}>{gold ? '💛' : '✨'}</Box>}
                    {act === 'fairy' && !reduce && <Box aria-hidden="true" sx={{ position: 'absolute', left: cx - 8, top: cy - h * 0.8, fontSize: '1.1rem', animation: 'gdFloat 1.2s ease-out 1', zIndex: 960, pointerEvents: 'none' }}>✨</Box>}
                    {flow.queued.includes(i) && <Box aria-hidden="true" data-queued={i} sx={{ position: 'absolute', left: cx - 7, top: bedY - 16, zIndex: 2500, fontSize: '0.8rem', color: '#f5b83d', textShadow: '0 0 3px #fff, 0 0 3px #fff', animation: reduce ? 'none' : 'gdAlert .8s ease-in-out infinite', pointerEvents: 'none' }}>▼</Box>}
                    <Box component="button" type="button" data-plot={i} onClick={() => onPlot(i)} aria-label={p ? `${s.name} ${dead ? '죽음' : STAGE_NAMES[Math.max(0, st)]}${pest ? (pest.kind === 'bug' ? ' 벌레 있음' : ' 잡초 있음') : ''}${dry ? ' (시듦)' : ''}` : '빈 화단'}
                      data-plot={i} sx={{ position: 'absolute', left: cx - bedW / 2, top: cy - ph * 0.8, width: bedW, height: bot + 9 - (cy - ph * 0.8), p: 0, border: 'none', bgcolor: 'transparent', cursor: 'pointer', zIndex: 1000, WebkitTapHighlightColor: 'transparent' }}>
                      <Box component="span" sx={{ position: 'absolute', left: '50%', bottom: 0, translate: '-50% 0', whiteSpace: 'nowrap', px: '6px', py: '1px', borderRadius: '9px', bgcolor: pest || dead ? 'rgba(255,236,236,0.96)' : 'rgba(255,253,244,0.94)', border: `1.5px solid ${pest || dead ? '#e0344b' : dry ? '#c98b2a' : '#b08a5a'}`, fontFamily: font, fontSize: '0.62rem', fontWeight: 700, color: pest || dead ? '#b0182c' : '#5a3a20', lineHeight: 1.6 }}>{label}</Box>
                    </Box>
                  </Box>
                );
              })}

              {/* 날씨·계절 */}
              {!reduce && weather === 'rain' && Array.from({ length: 22 }, (_, k) => (
                <Box key={`r${k}`} aria-hidden="true" sx={{ position: 'absolute', left: `${(k * 37) % 100}%`, top: 0, width: 2, height: 12, borderRadius: 1, bgcolor: 'rgba(90,140,220,0.55)', animation: `gdRain ${0.9 + (k % 5) * 0.12}s linear ${(k % 7) * 0.17}s infinite`, zIndex: 2000, pointerEvents: 'none' }} />
              ))}
              {!reduce && fall && Array.from({ length: 7 }, (_, k) => (
                <Box key={`f${k}`} aria-hidden="true" sx={{ position: 'absolute', left: `${(k * 29 + 6) % 95}%`, top: 0, fontSize: '0.8rem', opacity: 0, animation: `gdFall ${7 + (k % 3) * 2}s linear ${k * 1.3}s infinite`, zIndex: 1990, pointerEvents: 'none' }}>{fall}</Box>
              ))}

              {/* 손님 · 요정 · 펑 */}
              {guests.map((g) => (
                <Box key={g.id} component="button" type="button" aria-label={`${GUESTS[g.kind].name} 잡기`} onClick={() => tapGuest(g)} data-guest={g.kind}
                  sx={{ position: 'absolute', width: 44, height: 44, p: 0, border: 'none', bgcolor: 'transparent', cursor: 'pointer', zIndex: g.kind === 'snail' ? 990 : 1500, WebkitTapHighlightColor: 'transparent' }}
                  style={{ left: g.x - 22, top: g.y - 22, transition: `left ${g.dur}ms ease-in-out, top ${g.dur}ms ease-in-out` }}>
                  <TickImg reduce={reduce} src={(t) => guestSprite(g.kind, g.kind === 'snail' ? Math.floor(t / 3) : t)} sx={{ ...PIX, position: 'absolute', left: g.kind === 'snail' ? 1 : 4, top: g.kind === 'snail' ? 16 : 7, width: g.kind === 'snail' ? 42 : 36, height: g.kind === 'snail' ? 27 : 30 }} />
                </Box>
              ))}
              {fairy && (
                <Box aria-hidden="true" sx={{ position: 'absolute', left: fairy.x - 20, top: fairy.y - 24, width: 40, height: 46, transition: `left ${fairy.dur}ms ease-in-out, top ${fairy.dur}ms ease-in-out`, zIndex: 2100, pointerEvents: 'none' }}>
                  <TickImg reduce={reduce} src={(t) => fairySprite(t)} sx={{ ...PIX, width: 36, height: 42, filter: 'drop-shadow(0 0 6px #fff7b0)' }} />
                  {!reduce && <Box sx={{ position: 'absolute', left: -6, top: 26, fontSize: '0.7rem', animation: 'gdTwinkle .5s ease-in-out infinite' }}>✨</Box>}
                </Box>
              )}
              {poof && (
                <Box aria-hidden="true" sx={{ position: 'absolute', left: poof.x - 40, top: poof.y - 16, width: 80, textAlign: 'center', zIndex: 2200, pointerEvents: 'none' }}>
                  {!reduce && <Box sx={{ position: 'absolute', left: 28, top: 4, width: 24, height: 24, borderRadius: '50%', bgcolor: 'rgba(255,255,255,0.85)', animation: 'gdPoof .6s ease-out forwards' }} />}
                  <Box sx={{ position: 'relative', fontFamily: jua, fontSize: '0.95rem', color: '#5a3a20', textShadow: '0 0 4px #fff, 0 0 4px #fff', animation: reduce ? 'none' : 'gdFloat .9s ease-out forwards' }}>{poof.t}</Box>
                </Box>
              )}

              {/* 정원사들(분홍 두건·꽃모자·초록 앞치마) */}
              <GardenHelpers active={view === 'mine'} W={W} field={field} hands={mine.hands} jobsOf={jobsOf} fs={fs} reduce={reduce} />

              {/* 햄찌 */}
              {hamster && ham && <GardenHam hamster={hamster} ham={ham} hs={hs} hamDur={hamDur} hamFlip={hamFlip} hamFx={hamFx} walking={walking} pose={pose} hamDir={hamDir} can={can} bubble={bubble} reduce={reduce} />}
              {view === 'mine' && <LevelChip xp={mine.xp} />}
              <LevelUp xp={mine.xp} reduce={reduce} items={(lv) => SEEDS.filter((x) => x.lv === lv).map((x) => ({ id: x.id, src: plantSprite(x.id, 3), w: 36, h: 48 }))} />
            </Box>
          )}</Box>

          {/* 씨앗 고르기 */}
          {picker?.type === 'seed' && view === 'mine' && (
            <Box sx={{ mt: '10px', p: '12px', borderRadius: '14px', border: '1.5px solid var(--cy-line)', bgcolor: 'var(--cy-bar)' }}>
              <Typography sx={{ fontFamily: jua, fontSize: '0.95rem', color: 'var(--cy-title)', mb: '8px' }}>어떤 씨앗을 심을까요?</Typography>
              {seedsHave.length ? (
                <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '8px' }}>
                  {seedsHave.map((s) => (
                    <Box key={s.id} component="button" type="button" onClick={() => doPlant(picker.i, s.id)}
                      sx={{ minHeight: 92, borderRadius: '12px', border: `1.5px solid ${s.hybrid ? '#ff8fb0' : 'var(--cy-line)'}`, bgcolor: '#fffdf6', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '2px', p: '6px' }}>
                      <Box component="img" src={plantSprite(s.id, 3)} alt="" sx={{ ...PIX, width: 36, height: 48 }} />
                      <Typography sx={{ fontFamily: font, fontSize: '0.72rem', fontWeight: 700, color: '#5a3a20' }}>{s.hybrid ? '💞 ' : ''}{s.name} ×{mine.seeds[s.id]}</Typography>
                    </Box>
                  ))}
                </Box>
              ) : <Typography sx={{ fontSize: '0.82rem', color: 'var(--cy-text)', fontFamily: font, mb: '8px' }}>씨앗이 없어요</Typography>}
              <Box component="button" type="button" onClick={onOpenShop}
                sx={{ mt: '10px', width: '100%', minHeight: 44, borderRadius: '12px', border: 'none', bgcolor: '#5cb85c', color: '#fff', fontFamily: jua, fontSize: '0.95rem', cursor: 'pointer' }}>🛒 상점에서 씨앗 사기</Box>
            </Box>
          )}
          {/* 수확: 코인 또는 화분 */}
          {hp && hs2 && view === 'mine' && (
            <Box sx={{ mt: '10px', p: '12px', borderRadius: '14px', border: '1.5px solid var(--cy-line)', bgcolor: 'var(--cy-bar)' }}>
              <Box sx={{ display: 'flex', gap: '10px', alignItems: 'center', mb: '8px' }}>
                <Box component="img" src={plantSprite(hp.seed, 3, { gold: hp.mut === 'gold' })} alt="" sx={{ ...PIX, width: 36, height: 48 }} />
                <Box>
                  <Typography sx={{ fontFamily: jua, fontSize: '1rem', color: 'var(--cy-title)' }}>{hp.mut ? `${MUTS[hp.mut].emoji} ${MUTS[hp.mut].name}` : ''}{hs2.name} 수확!</Typography>
                </Box>
              </Box>
              <Box sx={{ display: 'flex', gap: '8px' }}>
                <Box component="button" type="button" onClick={() => doHarvest(picker.i, false)} sx={{ flex: 1, minHeight: 46, borderRadius: '12px', border: 'none', bgcolor: '#f5b83d', color: '#4a2e12', fontFamily: jua, fontSize: '0.92rem', cursor: 'pointer' }}>🪙 +{harvestCoinOf(hp.seed, hp.mut)} 코인 받기</Box>
                <Box component="button" type="button" disabled={owned.includes(potId(hp.seed))} onClick={() => doHarvest(picker.i, true)} sx={{ flex: 1, minHeight: 46, borderRadius: '12px', border: 'none', bgcolor: owned.includes(potId(hp.seed)) ? 'var(--cy-line)' : '#5cb85c', color: '#fff', fontFamily: jua, fontSize: '0.92rem', cursor: owned.includes(potId(hp.seed)) ? 'default' : 'pointer' }}>{owned.includes(potId(hp.seed)) ? '🪴 화분 있음' : '🪴 화분 만들기'}</Box>
              </Box>
            </Box>
          )}

          {view === 'mine' && (   // 정원사 고용
            <Box sx={{ mt: '12px', p: '12px', borderRadius: '14px', border: '1.5px solid var(--cy-line)', bgcolor: 'var(--cy-bar)' }}>
              <Typography sx={{ fontFamily: jua, fontSize: '0.95rem', color: 'var(--cy-title)', mb: '6px' }}>🧑‍🌾 정원사 {mine.hands.length}/{maxGardeners(mine)}</Typography>
              {mine.hands.map((h, k) => { const lv = handLevel(h), nx = nextLevelIn(h); return (
                <Box key={k} sx={{ display: 'flex', alignItems: 'center', gap: '8px', mb: '6px' }}>
                  <Box component="img" src={farmerSprite(lv, 'idle', 0, false, true)} alt="" sx={{ ...PIX, width: 40, height: 34 }} />
                  <Typography sx={{ fontFamily: font, fontSize: '0.76rem', fontWeight: 700, color: 'var(--cy-text)' }}>{k + 1}번 · {k * 3 + 1}~{k * 3 + 3}번 칸 · Lv{lv} {GARDENER_LOOKS[lv]}{nx ? ` (${nx}일 더 일하면 레벨업)` : ''}</Typography>
                </Box>
              ); })}
              {mine.hands.length < maxGardeners(mine) ? (
                <Box component="button" type="button" data-hire-gardener onClick={() => confirmBuy(`${mine.hands.length + 1}번 정원사 고용`, GARDENER.hire[mine.hands.length], hire)} disabled={busy}
                  sx={{ mt: '4px', width: '100%', minHeight: 44, borderRadius: '12px', border: 'none', bgcolor: '#ff8fb0', color: '#fff', fontFamily: jua, fontSize: '0.92rem', cursor: 'pointer' }}>
                  🧑‍🌾 {mine.hands.length + 1}번 정원사 고용 · 🪙 {GARDENER.hire[mine.hands.length]}
                </Box>
              ) : null}
            </Box>
          )}
          {view === 'mine' && (
            <Box sx={{ mt: '12px' }}>
              <Typography sx={{ fontFamily: jua, fontSize: '0.92rem', color: 'var(--cy-title)', mb: '6px' }}>🌼 꽃 도감 {SEEDS.filter((s) => mine.bloomed[s.id]).length}/{SEEDS.length}{mine.mut.gold ? ` · ✨황금 ${mine.mut.gold}` : ''}{mine.mut.giant ? ` · 🔎거대 ${mine.mut.giant}` : ''}</Typography>
              <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: '6px' }}>
                {SEEDS.map((s) => {
                  const n = mine.bloomed[s.id] ?? 0;
                  return (
                    <Box key={s.id} sx={{ borderRadius: '10px', border: `1.5px solid ${s.hybrid ? '#ffb3c6' : 'var(--cy-line)'}`, bgcolor: n ? '#fffdf6' : 'var(--cy-bar)', display: 'flex', flexDirection: 'column', alignItems: 'center', py: '4px' }}>
                      <Box component="img" src={plantSprite(s.id, 3)} alt="" sx={{ ...PIX, width: 30, height: 40, filter: n ? 'none' : 'brightness(0) opacity(.25)' }} />
                      <Typography sx={{ fontFamily: font, fontSize: '0.6rem', fontWeight: 700, color: n ? '#5a3a20' : 'var(--cy-muted)', textAlign: 'center', lineHeight: 1.3 }}>{n ? s.name : s.hybrid ? '💞 ???' : '???'}{n > 1 ? ` ×${n}` : ''}</Typography>
                    </Box>
                  );
                })}
              </Box>
            </Box>
          )}
        </Box>
        {popup && (
          <Box role="status" sx={{ position: 'fixed', left: 12, right: 12, mx: 'auto', width: 'fit-content', maxWidth: 'calc(100% - 24px)', top: 'calc(env(safe-area-inset-top) + 64px)', px: '18px', py: '12px', borderRadius: '18px', bgcolor: '#fffdf4', border: '2.5px solid #5aa9f0', boxShadow: '0 6px 18px rgba(0,0,0,0.18)', color: '#3a2618', fontFamily: jua, fontSize: '0.95rem', zIndex: 6, textAlign: 'center', whiteSpace: 'pre-line', animation: reduce ? 'none' : 'gdPopup 3.8s ease-out forwards' }}>{popup}</Box>
        )}
        {toast && (
          <Box role="status" sx={{ position: 'fixed', left: 12, right: 12, mx: 'auto', width: 'fit-content', maxWidth: 'calc(100% - 24px)', bottom: 'calc(env(safe-area-inset-bottom) + 24px)', px: '16px', py: '10px', borderRadius: '16px', bgcolor: 'rgba(40,30,20,0.9)', color: '#fff', fontFamily: font, fontSize: '0.84rem', fontWeight: 700, zIndex: 5, textAlign: 'center' }}>{toast}</Box>
        )}
      </Box>
      {buyAsk}
    </Dialog>
  );
}
