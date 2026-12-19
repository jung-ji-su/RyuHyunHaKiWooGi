// 햄찌 지하 주방(2026-12-09, 농장 3단계, 1.0.255) — 미니룸 바닥 구멍으로 내려오면 열린다. 사다리로 올라가면 닫힌다.
// 레시피(재료·보유/부족 빨강·구하는 곳) → 요리하기(햄찌가 냉장고에서 재료 꺼내 → 화구에서 프라이팬) → 접시. 접시: 먹기(코인, 하루 상한) / 상대에게 선물.
// 받은 선물은 먹으면 보너스(×1.5). 요리사 도우미는 열 때 tendKitchen으로 정산하고, 화면에선 냉장고↔화구를 오가며 요리하는 연출.
// 규칙·저장은 lib/kitchen.js. 위치는 left/top px(이동에 transform 금지), 움직임 줄이기면 걷기 없음.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Box, Typography, Dialog } from '@mui/material';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import {
  RECIPES, KITCHEN, CHEF_LOOKS, recipeOf, dishValue, giftValue, kitchenOf, needsOf, canCook, eatLeft, giftEatLeft, sentToday, chefPrice,
  cookDish, eatDish, eatGift, giftDish, setOrder, hireChef, tendKitchen,
} from '../lib/kitchen';
import { farmOf, handLevel, nextLevelIn } from '../lib/farm';
import { cropIcon, farmerSprite } from '../lib/farmSprites';
import useActFrame from '../hooks/useActFrame';
import useBuyConfirm from './BuyConfirm';
import EscapeDoor from './EscapeDoor';
import KitchenRoom from './KitchenRoom';
import { fridgeGeo } from '../lib/kitchenGeo';
import { todOf } from '../lib/daylight';

const font = "'Noto Sans KR',sans-serif", jua = "'Jua',sans-serif";
const PIX = { display: 'block', imageRendering: 'pixelated', userSelect: 'none', pointerEvents: 'none' };
const reduceMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const HR = 0.86, FLOOR = 0.62;   // 장면 높이 = W × HR, 바닥 윗선 = H × FLOOR
const KF = {
  '@keyframes ktSteam': { '0%': { transform: 'translate(0,0) scale(.6)', opacity: 0 }, '20%': { opacity: 0.8 }, '100%': { transform: 'translate(4px,-30px) scale(1.3)', opacity: 0 } },
  '@keyframes ktFlame': { '0%,100%': { transform: 'scaleY(1)' }, '50%': { transform: 'scaleY(1.35)' } },
  '@keyframes ktBob': { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-3px)' } },
  '@keyframes ktChew': { '0%,100%': { transform: 'scaleY(1)' }, '50%': { transform: 'scaleY(.93)' } },
  '@keyframes ktPop': { '0%': { transform: 'scale(.3)', opacity: 0 }, '60%': { transform: 'scale(1.2)', opacity: 1 }, '100%': { transform: 'scale(1)', opacity: 1 } },
  '@keyframes ktFly': { '0%': { transform: 'translateY(0)', opacity: 1 }, '100%': { transform: 'translateY(-46px)', opacity: 0 } },
  '@keyframes ktLamp': { '0%,100%': { opacity: 0.55 }, '50%': { opacity: 0.7 } },
  '@keyframes ktSway': { '0%,100%': { transform: 'rotate(-3deg)' }, '50%': { transform: 'rotate(3deg)' } },
  '@keyframes ktHeart': { '0%': { transform: 'translate(0,0) scale(.6)', opacity: 0 }, '25%': { opacity: 1 }, '100%': { transform: 'translate(0,-54px) scale(1.2)', opacity: 0 } },
};
const jo = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return w + (c >= 0 && c <= 11171 && c % 28 ? a : b); };

export default function KitchenDialog({ open, onClose, db, docRef, me, other, myData, today, hamster, onPatch, onCoin, onEscape = null, tod = null }) {
  const reduce = reduceMotion();
  const [W, setW] = useState(0), [boxEl, setBoxEl] = useState(null);
  const H = Math.round(W * HR), fy = Math.round(H * FLOOR);
  const [kit, setKit] = useState(() => kitchenOf(myData));
  const [inv, setInv] = useState(() => farmOf(myData).inv);
  const [coins, setCoins] = useState(() => Number(myData?.coins) || 0);
  const [confirmBuy, buyAsk] = useBuyConfirm(coins);
  const [tab, setTab] = useState('recipe'), [sel, setSel] = useState(null), [toast, setToast] = useState(null), [busy, setBusy] = useState(false);
  const [ham, setHam] = useState(null), [hamDur, setHamDur] = useState(0), [hamFlip, setHamFlip] = useState(false), [walking, setWalking] = useState(false);
  const [hamFx, setHamFx] = useState(null), [bubble, setBubble] = useState(null), [held, setHeld] = useState(null), [onLadder, setOnLadder] = useState(false);
  const [cooking, setCooking] = useState(false), [table, setTable] = useState(null), [fly, setFly] = useState(null), [hearts, setHearts] = useState(false);
  const [chefs, setChefs] = useState([]), [tick, setTick] = useState(0);
  const [fridge, setFridge] = useState(null), [hamGone, setHamGone] = useState(false);   // 냉장고: null 닫힘 · 'open' 반찬 · 'door' 밤엔 안쪽에 방탈출 문
  const fridgeAuto = useRef(null), timers = useRef([]), busyRef = useRef(false), hamRef = useRef(null), tended = useRef(false), entered = useRef(false);
  const hs = Math.round(W * 0.17), fs = Math.round(W * 0.15);
  // 자리(장면 좌표, 발밑 기준)
  const P = useMemo(() => ({
    ladderTop: { x: W * 0.1, y: H * 0.16 }, ladderFoot: { x: W * 0.1, y: fy + H * 0.12 },
    table: { x: W * 0.36, y: fy + H * 0.2 }, stove: { x: W * 0.62, y: fy + H * 0.1 }, fridge: { x: W * 0.86, y: fy + H * 0.1 }, basket: { x: W * 0.2, y: fy + H * 0.3 },
  }), [W, H, fy]);
  useEffect(() => { hamRef.current = ham; });
  useEffect(() => { const el = boxEl; if (!el) return undefined; const set = () => setW(Math.round(el.clientWidth)); set(); const ro = new ResizeObserver(set); ro.observe(el); return () => ro.disconnect(); }, [boxEl]);
  const later = (fn, ms) => { const id = setTimeout(fn, ms); timers.current.push(id); return id; };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => { if (reduce) return undefined; const id = setInterval(() => { if (!document.hidden) setTick((t) => t + 1); }, 300); return () => clearInterval(id); }, [reduce]);
  const say = (t, ms = 3000) => { setToast(t); later(() => setToast(null), ms); };
  const start = () => { busyRef.current = true; setBusy(true); };
  const done = () => { busyRef.current = false; setBusy(false); };
  const apply = (p) => {
    const k = { ...kit, ...(p.kitchen ?? {}) }; setKit(k);
    if (p.inv) setInv(p.inv); if (p.coins !== undefined) setCoins(p.coins);
    onPatch?.({ kitchen: k, ...(p.inv ? { farm: { ...farmOf(myData), inv: p.inv } } : {}), ...(p.coins !== undefined ? { coins: p.coins } : {}) });
  };

  // 걷기(바닥 위는 곧장)
  const walkTo = (to, cb, speed = 4.2) => {
    const from = hamRef.current;
    if (!hamster || reduce || !from) { setHamDur(0); setHam(to); cb?.(); return; }
    const d = Math.round(Math.hypot(to.x - from.x, to.y - from.y) * speed) + 80;
    if (Math.abs(to.x - from.x) > 1) setHamFlip(to.x < from.x);
    setWalking(true); setHamDur(d); setHam(to);
    later(() => { setWalking(false); cb?.(); }, d);
  };
  // 들어올 때: 사다리를 타고 내려온다
  useEffect(() => {
    if (!W || entered.current) return;
    entered.current = true;
    if (!hamster || reduce) { setHamDur(0); setHam(P.ladderFoot); return; }    
    setOnLadder(true); setHamDur(0); setHam(P.ladderTop);
    later(() => { setHamDur(1500); setHam(P.ladderFoot); }, 60);
    later(() => { setOnLadder(false); setBubble('짜잔~ 주방이다! 🍳'); later(() => setBubble(null), 1600); }, 1600);
  }, [W]);   // eslint-disable-line react-hooks/exhaustive-deps -- 처음 한 번
  const leave = () => {
    if (busyRef.current) return;
    if (!hamster || reduce || !hamRef.current) { onClose(); return; }
    start();
    walkTo(P.ladderFoot, () => { setOnLadder(true); setHamDur(1300); setHam(P.ladderTop); later(() => { done(); onClose(); }, 1350); });
  };

  // 요리사 정산(처음 한 번)
  useEffect(() => {
    if (tended.current) return;
    tended.current = true;
    if (!kitchenOf(myData).hands.length) return;
    tendKitchen(db, docRef, me, today).then((r) => {
      if (!r.ok) { if (r.error === 'broke') later(() => say('👨‍🍳 코인이 모자라 요리사가 쉬었어요', 3200), 900); return; }
      apply({ kitchen: { dishes: r.dishes, cooked: r.cooked, hands: r.hands }, inv: r.inv, coins: r.coins });
      const list = Object.entries(r.list).map(([id, n]) => `${recipeOf(id).emoji}${n}`).join(' ');
      later(() => say(`👨‍🍳 요리사가 ${r.made}접시 만들어 뒀어요 ${list} · 일당 -${r.wage}코인`, 3800), 1900);
    }).catch((e) => console.error('요리사 정산 오류:', e));
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps -- 처음 한 번

  // 요리사 연출: 냉장고 ↔ 화구를 오가며 요리
  useEffect(() => {
    const n = kit.hands.length;
    if (!W || !n) { setChefs([]); return undefined; }    
    const spots = (i) => [{ x: P.stove.x + (i ? 26 : -8), y: P.stove.y + 6 + i * 10, m: 'water' }, { x: P.fridge.x - 22 - i * 8, y: P.fridge.y + 8 + i * 10, m: 'idle' }];
    setChefs(Array.from({ length: n }, (_, i) => ({ ...spots(i)[0], dur: 0, flip: false })));
    if (reduce) return undefined;
    let alive = true; const ts = [];
    const loop = (i, k) => ts.push(setTimeout(() => {
      if (!alive) return;
      const to = spots(i)[k % 2];
      setChefs((cs) => cs.map((c, j) => (j === i ? { x: to.x, y: to.y, m: 'walk', dur: 1100, flip: to.x < c.x } : c)));
      ts.push(setTimeout(() => { if (alive) setChefs((cs) => cs.map((c, j) => (j === i ? { ...c, m: to.m } : c))); }, 1150));
      loop(i, k + 1);
    }, 3200 + i * 900 + Math.random() * 1500));
    for (let i = 0; i < n; i++) loop(i, 1);
    return () => { alive = false; ts.forEach(clearTimeout); };
  }, [kit.hands.length, W, reduce]);   // eslint-disable-line react-hooks/exhaustive-deps -- 자리 계산은 W로 충분

  // 냉장고(2026-12-15, 12-19 낮에도): 누르면 햄찌가 가서 연다. 낮엔 재료 칸 + 아래 칸 안쪽에 작은 나무 문(잠시 뒤 저절로 닫힘),
  // 밤(20~6시)엔 안쪽 전체가 붉은 방탈출 문. 어느 문이든 누르면 햄찌가 냉장고 안으로 들어가고 방탈출이 열린다.
  const fridgeTap = () => {
    if (busyRef.current) return;
    if (fridge) { fridgeAuto.current = null; setFridge(null); return; }
    const night = (tod ?? todOf()) === 'night' && !!onEscape;
    start();
    walkTo({ x: P.fridge.x - W * 0.13, y: P.fridge.y + 6 }, () => {
      setHamFlip(false); setFridge(night ? 'door' : 'open'); done();
      if (!night) { const id = later(() => { if (fridgeAuto.current === id) setFridge(null); }, onEscape ? 7000 : 2600); fridgeAuto.current = id; }
    });
  };
  const fridgeDoorTap = () => {
    if (busyRef.current || !fridge || !onEscape) return;
    fridgeAuto.current = null;
    start();
    const go = () => { done(); onEscape(); };
    if (!hamster || reduce) { later(go, 200); return; }
    walkTo({ x: P.fridge.x, y: P.fridge.y - 2 }, () => { setHamGone(true); later(go, 650); });
  };
  const fail = (t) => { say(t); setCooking(false); setHamFx(null); setHeld(null); setBubble(null); done(); };
  const cook = (id) => {
    if (busyRef.current) return;
    const r0 = recipeOf(id);
    if (!canCook(id, inv)) { say('재료가 모자라요'); return; }
    start();
    walkTo({ x: P.fridge.x - 20, y: P.fridge.y + 6 }, () => {
      setHamFlip(false); setHeld(Object.keys(r0.ing)[0]); setBubble('재료 꺼내기 🧺');
      later(() => walkTo({ x: P.stove.x - 6, y: P.stove.y + 6 }, () => {
        setHamFlip(false); setHeld(null); setCooking(true); setHamFx('bob'); setBubble('지글지글~ 🔥');
        cookDish(db, docRef, me, id).then((r) => {
          later(() => {
            setCooking(false); setHamFx(null);
            if (!r.ok) { fail(r.error === 'short' ? '재료가 모자라요' : r.error === 'full' ? `${r0.name} 접시가 꽉 찼어요(${KITCHEN.dishMax})` : '요리하지 못했어요'); return; }
            apply({ kitchen: { dishes: r.dishes, cooked: r.cooked }, inv: r.inv });
            setFly({ x: P.stove.x, y: P.stove.y - hs, t: r0.emoji }); later(() => setFly(null), 1300);
            setBubble('완성! ✨'); say(`${r0.emoji} ${jo(r0.name, '이', '가')} 완성됐어요! 접시에 담았어요`);
            later(() => { setBubble(null); done(); }, 1100);
          }, reduce ? 200 : 2200);
        }).catch((e) => { console.error('요리 오류:', e); fail('요리하지 못했어요. 잠시 후 다시 해 주세요'); });
      }), 700);
    });
  };
  const eat = (id, gift = null) => {
    if (busyRef.current) return;
    const r0 = recipeOf(gift ? gift.id : id);
    start();
    walkTo({ x: P.table.x - hs * 0.55, y: P.table.y + 4 }, () => {
      setHamFlip(false); setTable(r0.emoji); setHamFx('chew'); setBubble('냠냠 😋');
      (gift ? eatGift(db, docRef, me, gift.k, today) : eatDish(db, docRef, me, id, today)).then((r) => {
        later(() => {
          setHamFx(null); setTable(null);
          if (!r.ok) { fail('먹지 못했어요'); return; }
          apply({ kitchen: gift ? { gifts: r.gifts, gate: r.gate } : { dishes: r.dishes, ate: r.ate }, coins: r.coins });
          if (r.coin) { onCoin?.(r.coin); setFly({ x: P.table.x, y: P.table.y - hs, t: `+${r.coin}🪙` }); later(() => setFly(null), 1300); }
          setBubble(r.coin ? '맛있다! 💕' : '배불러… 🫃');
          say(gift ? (r.coin ? `${r0.emoji} ${gift.from}의 ${r0.name}! 선물 보너스 +${r.coin}코인` : `${r0.emoji} 오늘은 배불러서 코인은 없어요(선물은 하루 ${KITCHEN.giftCap}접시까지)`) : r.coin ? `${r0.emoji} ${r0.name} 냠냠 +${r.coin}코인` : `${r0.emoji} 오늘은 배불러서 코인은 없어요(하루 ${KITCHEN.eatCap}접시까지)`, 3400);
          later(() => { setBubble(null); done(); }, 1100);
        }, reduce ? 200 : 1800);
      }).catch((e) => { console.error('먹기 오류:', e); setTable(null); fail('먹지 못했어요'); });
    });
  };
  const gift = (id) => {
    if (busyRef.current || !other) return;
    const r0 = recipeOf(id);
    start();
    walkTo({ x: P.basket.x + 14, y: P.basket.y }, () => {
      setHamFlip(true); setHeld(null); setBubble(`${other}에게 🎁`);
      giftDish(db, docRef, me, other, id, today).then((r) => {
        if (!r.ok) { fail(r.error === 'limit' ? `선물은 하루 ${KITCHEN.sendMax}번까지예요` : r.error === 'full' ? `${other}의 선물 바구니가 꽉 찼어요` : '보내지 못했어요'); return; }
        apply({ kitchen: { dishes: r.dishes, sent: r.sent } });
        onPatch?.({ stat: { ...(myData?.stat ?? {}), dishGift: (Number(myData?.stat?.dishGift) || 0) + 1 } });   // 선물 미션(서버는 트랜잭션이 +1)
        setHearts(true); later(() => setHearts(false), 1600);
        addDoc(collection(db, 'notifications'), { writer: me, type: 'kitchen_gift', content: `${me}의 ${r0.emoji} ${jo(r0.name, "을", "를")} 만들어 보냈어요! 지하 주방에서 먹으면 보너스 코인`, createdAt: serverTimestamp(), isRead: false }).catch((e) => console.error('선물 알림 오류:', e));
        say(`🎁 ${r0.emoji} ${jo(r0.name, "을", "를")} ${other}에게 보냈어요!`, 3400);
        later(() => { setBubble(null); done(); }, 1400);
      }).catch((e) => { console.error('선물 오류:', e); fail('보내지 못했어요'); });
    });
  };
  const guard = async (fn) => { if (busyRef.current) return; start(); try { await fn(); } finally { done(); } };
  const order = (id) => guard(async () => {
    const r = await setOrder(db, docRef, me, id).catch(() => ({ ok: false }));
    if (!r.ok) { say('바꾸지 못했어요'); return; }
    apply({ kitchen: { order: r.order } }); say(id ? `⭐ 단골 메뉴: ${recipeOf(id).emoji} ${recipeOf(id).name}` : '단골 메뉴를 지웠어요');
  });
  const hire = () => guard(async () => {
    const r = await hireChef(db, docRef, me, today).catch(() => ({ ok: false }));
    if (!r.ok) { say(r.error === 'coins' ? '코인이 모자라요' : '더는 고용할 수 없어요'); return; }
    apply({ kitchen: { hands: r.hands }, coins: r.coins });
    say(`👨‍🍳 ${r.hands.length}번 요리사를 고용했어요!`, 3800);
  });

  // 몸짓(2026-12-09): 사다리 = 뒷모습으로 오르내리기 · 요리 = 국자 젓기
  const pose = onLadder ? 'climb' : walking ? null : hamFx === 'bob' ? 'stir' : null;
  const frame = useActFrame(walking, pose, reduce);
  const hamUrl = hamster ? hamster(walking ? frame % 4 : pose ? frame : null, pose) : null;
  const dishIds = RECIPES.map((r) => r.id).filter((id) => kit.dishes[id] > 0);
  const btn = (bg, extra = {}) => ({ minHeight: 44, borderRadius: '12px', border: 'none', bgcolor: bg, color: '#fff', fontFamily: jua, fontSize: '0.88rem', cursor: 'pointer', '&:disabled': { opacity: 0.45, cursor: 'default' }, ...extra });
  const sr = sel && recipeOf(sel), needs = sel ? needsOf(sel, inv) : [];

  const scene = W > 0 && (
    <Box data-kitchen-scene sx={{ position: 'relative', width: W, height: H, borderRadius: '16px', overflow: 'hidden', border: '3px solid var(--cy-line)', boxSizing: 'border-box', bgcolor: '#3b2f2a' }}>
      <KitchenRoom W={W} H={H} fy={fy} P={P} />
      {/* 냉장고 누르기 · 열린 문 — 낮엔 아래 칸 안쪽에 작은 나무 문, 밤엔 안쪽 전체가 붉은 방탈출 문 */}
      {(() => {
        const F = fridgeGeo(W, H, fy, P), fx = F.x0, fw = F.x1 - F.x0, ftop = F.top, fh = F.yb - F.top;
        const dw = Math.round(fw * 0.66), dh = Math.round(fh * 0.74);
        const mw = Math.round(fw * 0.42), mh = Math.round(fh * 0.25), mx = fx + (fw - mw) / 2, my = ftop + fh - mh - 7;   // 낮: 아래 칸 안쪽 작은 문
        const mid = fh * 0.36, inset = fw * 0.12;
        return (
          <>
            {fridge && (
              <Box aria-hidden="true" sx={{ position: 'absolute', left: fx, top: ftop, width: fw, height: fh, zIndex: 2, pointerEvents: 'none', overflow: 'hidden', animation: reduce ? 'none' : 'ktPop .35s ease-out' }}>
                <svg width={fw} height={fh} style={{ display: 'block' }}>
                  {fridge === 'door' ? <rect width={fw} height={fh} fill="#160202" /> : (
                    <>
                      {/* 안쪽 상자: 바깥 테두리 → 안쪽 벽(위·옆·바닥 면) → 뒷판 */}
                      <rect width={fw} height={fh} fill="#e9f4fc" />
                      <polygon points={`0,0 ${fw},0 ${fw - inset},${inset} ${inset},${inset}`} fill="#fdfeff" />
                      <polygon points={`0,0 ${inset},${inset} ${inset},${fh - inset} 0,${fh}`} fill="#c4dcee" />
                      <polygon points={`${fw},0 ${fw - inset},${inset} ${fw - inset},${fh - inset} ${fw},${fh}`} fill="#d3e6f4" />
                      <polygon points={`0,${fh} ${inset},${fh - inset} ${fw - inset},${fh - inset} ${fw},${fh}`} fill="#b8d2e6" />
                      <rect x={inset} y={inset} width={fw - 2 * inset} height={fh - 2 * inset} fill="#dcecf8" />
                      <ellipse cx={fw / 2} cy={inset + 3} rx={fw * 0.3} ry="3" fill="#fffbe0" />
                      <rect x={inset} y={inset} width={fw - 2 * inset} height={fh * 0.3} fill="#fffbe0" opacity=".35" />
                      {/* 칸 선반(유리 두께) */}
                      {[0.28, mid / fh + 0.2].map((k) => <g key={k}><polygon points={`2,${fh * k + 4} ${fw - 2},${fh * k + 4} ${fw - inset},${fh * k - 1} ${inset},${fh * k - 1}`} fill="#eaf6ff" stroke="#9cbcd4" strokeWidth=".8" opacity=".9" /><rect x="2" y={fh * k + 4} width={fw - 4} height="2" fill="#9cbcd4" /></g>)}
                      {/* 아래 칸 뒷판 그늘(작은 문이 있는 곳) */}
                      <rect x={inset} y={fh * (mid / fh + 0.2) + 6} width={fw - 2 * inset} height={fh - inset - fh * (mid / fh + 0.2) - 6} fill="#c7dbea" />
                    </>
                  )}
                </svg>
                {fridge === 'open' && Object.keys(inv).filter((id) => inv[id] > 0).slice(0, 4).map((id, i) => <Box key={id} component="img" src={cropIcon(id)} alt="" sx={{ ...PIX, position: 'absolute', left: `${14 + (i % 2) * 38}%`, top: `${(i < 2 ? 0.28 : mid / fh + 0.2) * 100 - 15}%`, width: fw * 0.32, height: fw * 0.32 }} />)}
              </Box>
            )}
            {fridge && (   // 열린 문짝: 오른쪽 경첩으로 바깥쪽에 비스듬히, 안쪽 면에 병 칸
              <Box aria-hidden="true" sx={{ position: 'absolute', left: fx + fw - 1, top: ftop - 6, width: fw * 0.42, height: fh + 12, zIndex: 3, pointerEvents: 'none' }}>
                <svg width={fw * 0.42} height={fh + 12} style={{ display: 'block', overflow: 'visible' }}>
                  <polygon points={`0,6 ${fw * 0.42},0 ${fw * 0.42},${fh + 12} 0,${fh + 6}`} fill={fridge === 'door' ? '#9fb4c8' : '#d7ebfa'} stroke="#2a1a10" strokeWidth="1.3" />
                  <polygon points={`3,${12} ${fw * 0.42 - 3},${8} ${fw * 0.42 - 3},${fh + 4} 3,${fh}`} fill={fridge === 'door' ? '#7f93a8' : '#eef8ff'} stroke="#9cbcd4" strokeWidth=".8" />
                  {[0.3, 0.62, 0.9].map((k) => <polygon key={k} points={`3,${fh * k + 6} ${fw * 0.42 - 3},${fh * k + 3} ${fw * 0.42 - 3},${fh * k + 9} 3,${fh * k + 12}`} fill={fridge === 'door' ? '#5e6e80' : '#b9d6ea'} stroke="#2a1a10" strokeWidth=".6" />)}
                  {fridge === 'open' && [['#8fd16a', 0.3, 0.25], ['#ffd25a', 0.3, 0.62], ['#fff', 0.62, 0.3], ['#ff9a8a', 0.62, 0.66]].map(([c, k, u], i) => <g key={i}><rect x={fw * 0.42 * u - 3} y={fh * k - 10 + 6} width="6" height="11" rx="2" fill={c} stroke="#2a1a10" strokeWidth=".6" /><rect x={fw * 0.42 * u - 1.4} y={fh * k - 13 + 6} width="2.8" height="3" fill="#2a1a10" /></g>)}
                </svg>
              </Box>
            )}
            {fridge === 'open' && onEscape && (   // 낮: 아래 칸 뒷판에 붙은 작은 나무 문(살짝 열린 틈으로 찬 김)
              <Box role="button" aria-label="작은 문" data-fridgedoor="1" onClick={(e) => { e.stopPropagation(); fridgeDoorTap(); }}
                sx={{ position: 'absolute', left: mx - 8, top: my - 10, width: mw + 16, height: mh + 16, zIndex: 3, cursor: 'pointer', WebkitTapHighlightColor: 'transparent' }}>
                <svg width={mw + 16} height={mh + 16} aria-hidden="true" style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
                  <g transform="translate(8 10)">
                    <path d={`M0 ${mh} V${mw * 0.42} A${mw / 2} ${mw * 0.42} 0 0 1 ${mw} ${mw * 0.42} V${mh} Z`} fill="#4a2a18" stroke="#2a1a10" strokeWidth="1" />
                    <path d={`M2 ${mh} V${mw * 0.42} A${mw / 2 - 2} ${mw * 0.42 - 2} 0 0 1 ${mw - 2} ${mw * 0.42} V${mh} Z`} fill="#0e0705" />
                    <path d={`M2 ${mh} V${mw * 0.42} A${mw / 2 - 2} ${mw * 0.42 - 2} 0 0 1 ${mw * 0.62} 2.4 V${mh} Z`} fill="#8a5a36" stroke="#2a1a10" strokeWidth=".8" />
                    {[0.32, 0.52].map((k) => <line key={k} x1={mw * k} y1={mw * 0.12} x2={mw * k} y2={mh - 1} stroke="#5e3a22" strokeWidth=".7" />)}
                    <circle cx={mw * 0.52} cy={mh * 0.6} r="1.4" fill="#d8c07a" stroke="#2a1a10" strokeWidth=".4" />
                    <path d={`M3 ${mw * 0.38} q ${mw * 0.2} -4 ${mw * 0.5} 1`} stroke="#fff" strokeWidth="1.2" opacity=".55" fill="none" />
                    {!reduce && [0, 1].map((i) => <ellipse key={i} cx={mw * 0.7} cy={mh - 2} rx="3" ry="1.6" fill="#fff" opacity="0"><animate attributeName="cx" values={`${mw * 0.68};${mw * 0.2 + i * 6}`} dur={`${3.4 + i}s`} begin={`${i * 1.6}s`} repeatCount="indefinite" /><animate attributeName="rx" values="2;7" dur={`${3.4 + i}s`} begin={`${i * 1.6}s`} repeatCount="indefinite" /><animate attributeName="opacity" values="0;.55;0" dur={`${3.4 + i}s`} begin={`${i * 1.6}s`} repeatCount="indefinite" /></ellipse>)}
                  </g>
                </svg>
              </Box>
            )}
            {fridge === 'door' && (
              <Box role="button" aria-label="방탈출 문" data-fridgedoor="1" onClick={(e) => { e.stopPropagation(); fridgeDoorTap(); }}
                sx={{ position: 'absolute', left: fx + (fw - (dw + 19)) / 2, top: ftop + fh - (dh + 16) - 2, width: dw + 19, height: dh + 16, zIndex: 3, cursor: 'pointer', WebkitTapHighlightColor: 'transparent', animation: reduce ? 'none' : 'ktPop .5s ease-out' }}>
                <EscapeDoor w={dw} h={dh} s={0} reduce={reduce} />
              </Box>
            )}
            <Box role="button" aria-label="냉장고" data-fridge="1" onClick={(e) => { e.stopPropagation(); fridgeTap(); }}
              sx={{ position: 'absolute', left: fx - 4 + Math.min(0, F.ox), top: ftop - F.oy - 4, width: fw + 8 + Math.abs(F.ox), height: fh + F.oy + 8, zIndex: 1, cursor: 'pointer', WebkitTapHighlightColor: 'transparent' }} />
          </>
        );
      })()}
      {/* 전등 빛 */}
      <Box aria-hidden="true" sx={{ position: 'absolute', left: W * 0.32, top: -H * 0.12, width: W * 0.6, height: H * 0.9, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(255,233,168,.45), rgba(255,233,168,0))', animation: reduce ? 'none' : 'ktLamp 3s ease-in-out infinite', pointerEvents: 'none' }} />
      <Box aria-hidden="true" sx={{ position: 'absolute', left: W * 0.62 - 9, top: 0, width: 18, height: H * 0.09, transformOrigin: '50% 0', animation: reduce ? 'none' : 'ktSway 4s ease-in-out infinite', pointerEvents: 'none' }}>
        <Box sx={{ position: 'absolute', left: 8, top: 0, width: 2, height: H * 0.06, bgcolor: '#3a2618' }} />
        <Box sx={{ position: 'absolute', left: 1, top: H * 0.06, width: 16, height: 9, borderRadius: '8px 8px 2px 2px', bgcolor: '#f2c14e', border: '1.5px solid #3a2618', boxShadow: '0 4px 10px rgba(255,220,120,.8)' }} />
      </Box>
      {/* 불꽃·김 */}
      {(cooking || chefs.some((c) => c.m === 'water')) && !reduce && (
        <>
          {[0, 1, 2].map((k) => <Box key={k} aria-hidden="true" sx={{ position: 'absolute', left: P.stove.x - W * 0.06 + k * 8, top: fy - H * 0.17 - 8, width: 6, height: 9, borderRadius: '50% 50% 40% 40%', bgcolor: k % 2 ? '#ffb02e' : '#ff6a3d', transformOrigin: '50% 100%', animation: `ktFlame .3s ease-in-out ${k * 0.1}s infinite`, pointerEvents: 'none', zIndex: 2 }} />)}
          {[0, 1, 2, 3].map((k) => <Box key={'s' + k} aria-hidden="true" sx={{ position: 'absolute', left: P.stove.x - W * 0.05 + k * 7, top: fy - H * 0.3, width: 10, height: 10, borderRadius: '50%', bgcolor: 'rgba(255,255,255,.75)', animation: `ktSteam 1.4s ease-out ${k * 0.35}s infinite`, pointerEvents: 'none', zIndex: 2 }} />)}
        </>
      )}
      {table && <Box aria-hidden="true" sx={{ position: 'absolute', left: P.table.x - 16, top: P.table.y - H * 0.08 - 24, width: 32, textAlign: 'center', fontSize: 22, lineHeight: 1, animation: reduce ? 'none' : 'ktPop .4s ease-out', zIndex: 3, pointerEvents: 'none' }}>{table}</Box>}
      {fly && <Box aria-hidden="true" sx={{ position: 'absolute', left: fly.x - 50, top: fly.y, width: 100, textAlign: 'center', fontFamily: jua, fontSize: '1.2rem', color: '#ffe27a', textShadow: '0 0 4px #3a2618, 0 0 4px #3a2618', animation: reduce ? 'none' : 'ktFly 1.3s ease-out forwards', zIndex: 3000, pointerEvents: 'none' }}>{fly.t}</Box>}
      {hearts && !reduce && [0, 1, 2].map((k) => <Box key={k} aria-hidden="true" sx={{ position: 'absolute', left: P.basket.x - 18 + k * 14, top: P.basket.y - 34, fontSize: 16, animation: `ktHeart 1.4s ease-out ${k * 0.18}s forwards`, opacity: 0, zIndex: 3000, pointerEvents: 'none' }}>💗</Box>)}
      {/* 요리사 */}
      {chefs.map((c, i) => {
        const lv = handLevel(kit.hands[i]);
        return (
          <Box key={i} aria-hidden="true" sx={{ position: 'absolute', left: c.x - fs / 2, top: c.y - fs * 0.85, width: fs, height: fs * 0.85, transition: `left ${c.dur}ms linear, top ${c.dur}ms linear`, zIndex: Math.round(c.y), pointerEvents: 'none' }}>
            <Box component="img" src={farmerSprite(lv, c.m === 'walk' ? 'walk' : c.m, c.m === 'idle' ? 0 : tick, false, 'chef')} alt="" sx={{ ...PIX, width: '100%', height: '100%', transform: c.flip ? 'scaleX(-1)' : 'none' }} />
          </Box>
        );
      })}
      {/* 햄찌 */}
      {hamUrl && ham && (
        <Box data-kitchen-ham sx={{ position: 'absolute', left: ham.x - hs / 2, top: ham.y - hs, width: hs, height: hs, transition: `left ${hamDur}ms linear, top ${hamDur}ms ${onLadder ? 'ease-in-out' : 'linear'}, opacity .5s`, zIndex: Math.round(ham.y) + 1, pointerEvents: 'none', opacity: hamGone ? 0 : 1 }}>
          <Box sx={{ width: '100%', height: '100%', animation: reduce ? 'none' : hamFx === 'bob' ? 'ktBob .28s ease-in-out infinite' : hamFx === 'chew' ? 'ktChew .35s ease-in-out infinite' : 'none', transformOrigin: '50% 100%' }}>
            <Box component="img" src={hamUrl} alt="" sx={{ ...PIX, width: '100%', height: '100%', transform: hamFlip ? 'scaleX(-1)' : 'none' }} />
          </Box>
          {held && <Box component="img" src={cropIcon(held)} alt="" sx={{ ...PIX, position: 'absolute', top: hs * 0.42, [hamFlip ? 'right' : 'left']: hs * 0.62, width: hs * 0.34, height: hs * 0.34 }} />}
          {bubble && <Box sx={{ position: 'absolute', left: '50%', bottom: hs + 2, translate: '-50% 0', whiteSpace: 'nowrap', px: '8px', py: '2px', borderRadius: '10px', bgcolor: '#fff', border: '2px solid #3a2618', fontFamily: jua, fontSize: '0.8rem', color: '#3a2618' }}>{bubble}</Box>}
        </Box>
      )}
      <Box component="button" type="button" data-ladder onClick={leave} disabled={busy}
        sx={{ position: 'absolute', left: 6, top: H * 0.07, minHeight: 34, px: '8px', borderRadius: '10px', border: '1.5px solid #b08a5a', bgcolor: 'rgba(255,253,244,0.95)', fontFamily: font, fontSize: '0.7rem', fontWeight: 700, color: '#5a3a20', cursor: 'pointer', zIndex: 4000 }}>🪜 올라가기</Box>
      <Box sx={{ position: 'absolute', right: 8, top: 8, px: '8px', py: '2px', borderRadius: '8px', bgcolor: '#fffdf4', border: '2px solid #b08a5a', fontFamily: jua, fontSize: '0.74rem', color: '#6b4429', zIndex: 4000 }}>😋 오늘 {KITCHEN.eatCap - eatLeft(kit, today)}/{KITCHEN.eatCap}접시</Box>
    </Box>
  );

  const tabs = [['recipe', '📖 레시피'], ['dish', `🍽️ 접시 ${dishIds.reduce((s, id) => s + kit.dishes[id], 0)}`], ['gift', `🎁 선물 ${kit.gifts.length}`], ['chef', `👨‍🍳 ${kit.hands.length}/${KITCHEN.maxHands}`]];
  return (
    <Dialog open={open} onClose={leave} fullScreen PaperProps={{ className: 'cy-pop', sx: { backgroundImage: 'none' } }}>
      <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', pt: 'calc(env(safe-area-inset-top) + 10px)', boxSizing: 'border-box', ...KF }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px', px: '14px', pb: '8px' }}>
          <Typography sx={{ flex: 1, fontFamily: jua, fontSize: '1.2rem', color: 'var(--cy-title)' }}>🍳 지하 주방</Typography>
          <Box sx={{ px: '9px', py: '3px', borderRadius: '10px', bgcolor: 'var(--cy-bar)', border: '1.5px solid var(--cy-line)', fontFamily: font, fontSize: '0.78rem', fontWeight: 700, color: 'var(--cy-text)' }}>🪙 {coins}</Box>
          <Box component="button" type="button" onClick={leave} aria-label="올라가기" sx={{ minWidth: 44, height: 44, borderRadius: '12px', border: '1.5px solid var(--cy-line)', bgcolor: 'var(--cy-bar)', color: 'var(--cy-text)', fontFamily: jua, fontSize: '0.85rem', cursor: 'pointer', px: '8px' }}>🏠 집으로</Box>
        </Box>
        <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto', px: '14px', pb: 'calc(env(safe-area-inset-bottom) + 16px)' }}>
          <Box ref={setBoxEl} sx={{ width: '100%' }}>{scene}</Box>
          <Box role="tablist" sx={{ display: 'flex', gap: '5px', mt: '10px', mb: '8px' }}>
            {tabs.map(([k, t]) => (
              <Box key={k} component="button" type="button" role="tab" aria-selected={tab === k} onClick={() => { setTab(k); setSel(null); }}
                sx={{ flex: 1, minHeight: 40, px: '2px', borderRadius: '12px', cursor: 'pointer', fontFamily: jua, fontSize: '0.78rem', whiteSpace: 'nowrap', border: `1.5px solid ${tab === k ? 'var(--cy-title)' : 'var(--cy-line)'}`, bgcolor: tab === k ? 'var(--cy-title)' : 'var(--cy-bar)', color: tab === k ? 'var(--cy-on, #fff)' : 'var(--cy-text)' }}>{t}</Box>
            ))}
          </Box>

          {tab === 'recipe' && sr && (
            <Box data-recipe-detail sx={{ mb: '10px', p: '12px', borderRadius: '14px', border: '1.5px solid var(--cy-title)', bgcolor: 'var(--cy-bar)' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px', mb: '6px' }}>
                <Box sx={{ fontSize: 34, lineHeight: 1 }}>{sr.emoji}</Box>
                <Box sx={{ flex: 1 }}>
                  <Typography sx={{ fontFamily: jua, fontSize: '1.05rem', color: 'var(--cy-title)' }}>{sr.name}{kit.order === sel ? ' ⭐' : ''}</Typography>
                  <Typography sx={{ fontFamily: font, fontSize: '0.72rem', color: 'var(--cy-muted)' }}>{sr.desc} · 수고 {'🔥'.repeat(sr.work)} · 먹으면 🪙{dishValue(sel)} (선물받으면 {giftValue(sel)})</Typography>
                </Box>
                <Box component="button" type="button" onClick={() => setSel(null)} aria-label="닫기" sx={{ width: 36, height: 36, borderRadius: '10px', border: '1.5px solid var(--cy-line)', bgcolor: 'transparent', color: 'var(--cy-text)', cursor: 'pointer' }}>✕</Box>
              </Box>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: '4px', mb: '10px' }}>
                {needs.map((x) => (
                  <Box key={x.id} data-need={x.id} data-short={x.short ? 1 : 0} sx={{ display: 'flex', alignItems: 'center', gap: '8px', px: '8px', py: '4px', borderRadius: '10px', bgcolor: x.short ? 'rgba(224,52,75,0.1)' : 'rgba(92,184,92,0.1)', border: `1px solid ${x.short ? '#e0344b' : 'rgba(92,184,92,.5)'}` }}>
                    <Box component="img" src={cropIcon(x.id)} alt="" sx={{ ...PIX, width: 22, height: 22 }} />
                    <Typography sx={{ flex: 1, fontFamily: font, fontSize: '0.8rem', fontWeight: 700, color: x.short ? '#d0283c' : 'var(--cy-text)' }}>{x.item.name}</Typography>
                    <Typography sx={{ fontFamily: jua, fontSize: '0.86rem', color: x.short ? '#d0283c' : '#3e8a3e' }}>{x.have}/{x.need}</Typography>
                    {x.short && <Typography sx={{ fontFamily: font, fontSize: '0.64rem', color: '#d0283c', whiteSpace: 'nowrap' }}>{x.from}</Typography>}
                  </Box>
                ))}
              </Box>
              <Box sx={{ display: 'flex', gap: '6px' }}>
                <Box component="button" type="button" data-cook={sel} disabled={busy || !canCook(sel, inv)} onClick={() => cook(sel)} sx={btn('#e8743b', { flex: 2 })}>{canCook(sel, inv) ? '🍳 요리하기' : '재료가 모자라요'}</Box>
                {kit.hands.length > 0 && <Box component="button" type="button" disabled={busy} onClick={() => order(kit.order === sel ? null : sel)} sx={btn('var(--cy-line)', { flex: 1, color: 'var(--cy-text)', fontSize: '0.78rem' })}>{kit.order === sel ? '⭐ 단골 해제' : '⭐ 단골 메뉴'}</Box>}
              </Box>
            </Box>
          )}
          {tab === 'recipe' && (
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '7px' }}>
              {RECIPES.map((r) => {
                const ok = canCook(r.id, inv);
                return (
                  <Box key={r.id} component="button" type="button" data-recipe={r.id} onClick={() => setSel(r.id)} aria-label={`${r.name} 레시피`}
                    sx={{ position: 'relative', minHeight: 92, p: '6px 3px', borderRadius: '12px', border: `1.5px solid ${sel === r.id ? 'var(--cy-title)' : 'var(--cy-line)'}`, bgcolor: 'var(--cy-bar)', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '2px', '&:active': { transform: 'scale(.96)' } }}>
                    <Box sx={{ fontSize: 26, lineHeight: 1.1, filter: ok ? 'none' : 'grayscale(.6)', opacity: ok ? 1 : 0.7 }}>{r.emoji}</Box>
                    <Typography component="span" sx={{ fontFamily: jua, fontSize: '0.78rem', color: 'var(--cy-title)', lineHeight: 1.15, textAlign: 'center' }}>{r.name}</Typography>
                    <Typography component="span" sx={{ fontFamily: font, fontSize: '0.66rem', fontWeight: 700, color: '#b07a12' }}>🪙 {dishValue(r.id)}</Typography>
                    <Box component="span" sx={{ position: 'absolute', right: 5, top: 5, width: 8, height: 8, borderRadius: '50%', bgcolor: ok ? '#5cb85c' : '#e0344b' }} />
                    {kit.order === r.id && <Box component="span" sx={{ position: 'absolute', left: 4, top: 2, fontSize: 11 }}>⭐</Box>}
                    {kit.dishes[r.id] > 0 && <Box component="span" sx={{ position: 'absolute', left: 4, bottom: 3, fontFamily: font, fontSize: '0.6rem', fontWeight: 700, color: 'var(--cy-muted)' }}>×{kit.dishes[r.id]}</Box>}
                  </Box>
                );
              })}
            </Box>
          )}
          {tab === 'dish' && (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
              <Typography sx={{ fontFamily: font, fontSize: '0.74rem', color: 'var(--cy-muted)' }}>먹기 {eatLeft(kit, today)}/{KITCHEN.eatCap} · 선물 {sentToday(kit, today)}/{KITCHEN.sendMax}</Typography>
              {!dishIds.length && <Typography sx={{ fontFamily: font, fontSize: '0.84rem', color: 'var(--cy-text)', py: '12px', textAlign: 'center' }}>아직 만든 요리가 없어요</Typography>}
              {dishIds.map((id) => { const r = recipeOf(id); return (
                <Box key={id} data-dish={id} sx={{ display: 'flex', alignItems: 'center', gap: '8px', p: '8px', borderRadius: '12px', border: '1.5px solid var(--cy-line)', bgcolor: 'var(--cy-bar)' }}>
                  <Box sx={{ fontSize: 28, lineHeight: 1 }}>{r.emoji}</Box>
                  <Typography sx={{ flex: 1, fontFamily: jua, fontSize: '0.9rem', color: 'var(--cy-title)' }}>{r.name} <Box component="span" sx={{ fontFamily: font, fontSize: '0.72rem', color: 'var(--cy-muted)' }}>×{kit.dishes[id]}</Box></Typography>
                  <Box component="button" type="button" data-eat={id} disabled={busy} onClick={() => eat(id)} sx={btn('#5cb85c', { px: '10px', fontSize: '0.8rem' })}>😋 +{eatLeft(kit, today) ? dishValue(id) : 0}</Box>
                  {other && <Box component="button" type="button" data-gift={id} disabled={busy || sentToday(kit, today) >= KITCHEN.sendMax} onClick={() => gift(id)} sx={btn('#ff7aa8', { px: '10px', fontSize: '0.8rem' })}>🎁 선물</Box>}
                </Box>
              ); })}
            </Box>
          )}
          {tab === 'gift' && (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
              <Typography sx={{ fontFamily: font, fontSize: '0.74rem', color: 'var(--cy-muted)' }}>먹기 {giftEatLeft(kit, today)}/{KITCHEN.giftCap}</Typography>
              {!kit.gifts.length && <Typography sx={{ fontFamily: font, fontSize: '0.84rem', color: 'var(--cy-text)', py: '12px', textAlign: 'center' }}>받은 선물이 없어요 🎁</Typography>}
              {kit.gifts.map((g) => { const r = recipeOf(g.id); return (
                <Box key={g.k} data-giftdish={g.k} sx={{ display: 'flex', alignItems: 'center', gap: '8px', p: '8px', borderRadius: '12px', border: '1.5px solid #ff7aa8', bgcolor: 'var(--cy-bar)' }}>
                  <Box sx={{ fontSize: 28, lineHeight: 1 }}>{r.emoji}</Box>
                  <Typography sx={{ flex: 1, fontFamily: jua, fontSize: '0.88rem', color: 'var(--cy-title)' }}>{r.name}<Box component="span" sx={{ display: 'block', fontFamily: font, fontSize: '0.68rem', color: 'var(--cy-muted)' }}>💌 {g.from} · {g.at.slice(5).replace('-', '/')}</Box></Typography>
                  <Box component="button" type="button" data-eatgift={g.k} disabled={busy} onClick={() => eat(null, g)} sx={btn('#ff7aa8', { px: '10px', fontSize: '0.8rem' })}>😋 +{giftEatLeft(kit, today) ? giftValue(g.id) : 0}</Box>
                </Box>
              ); })}
            </Box>
          )}
          {tab === 'chef' && (
            <Box sx={{ p: '12px', borderRadius: '14px', border: '1.5px solid var(--cy-line)', bgcolor: 'var(--cy-bar)' }}>
              {kit.hands.map((h, k) => { const lv = handLevel(h), nx = nextLevelIn(h); return (
                <Box key={k} sx={{ display: 'flex', alignItems: 'center', gap: '8px', mb: '6px' }}>
                  <Box component="img" src={farmerSprite(lv, 'idle', 0, false, 'chef')} alt="" sx={{ ...PIX, width: 40, height: 34 }} />
                  <Typography sx={{ fontFamily: font, fontSize: '0.76rem', fontWeight: 700, color: 'var(--cy-text)' }}>{k + 1}번 · Lv{lv} {CHEF_LOOKS[lv]}{nx ? ` (${nx}일 더 일하면 레벨업)` : ''}</Typography>
                </Box>
              ); })}
              {kit.order && <Typography sx={{ fontFamily: font, fontSize: '0.74rem', color: 'var(--cy-text)', mb: '6px' }}>⭐ 단골 메뉴: {recipeOf(kit.order).emoji} {recipeOf(kit.order).name}</Typography>}
              {chefPrice({ kitchen: kit }) !== null && <Box component="button" type="button" data-hire-chef onClick={() => confirmBuy(`${kit.hands.length + 1}번 요리사 고용`, chefPrice({ kitchen: kit }), hire)} disabled={busy} sx={btn('#e8743b', { width: '100%' })}>👨‍🍳 {kit.hands.length + 1}번 요리사 고용 · 🪙 {chefPrice({ kitchen: kit })}</Box>}
              <Typography sx={{ mt: '6px', fontSize: '0.7rem', color: 'var(--cy-muted)', fontFamily: font }}>일당 {KITCHEN.wage}코인 · 🪙 {coins}</Typography>
            </Box>
          )}
        </Box>
        {toast && (
          <Box role="status" sx={{ position: 'fixed', left: 12, right: 12, mx: 'auto', width: 'fit-content', maxWidth: 'calc(100% - 24px)', bottom: 'calc(env(safe-area-inset-bottom) + 24px)', px: '16px', py: '10px', borderRadius: '14px', bgcolor: 'rgba(40,28,20,0.92)', color: '#fff', fontFamily: font, fontSize: '0.84rem', fontWeight: 700, zIndex: 1400, textAlign: 'center' }}>{toast}</Box>
        )}
      </Box>
      {buyAsk}
    </Dialog>
  );
}
