// 농장 갈림길(2026-12-10, 1.0.265) — 화면 전체 높이를 장면으로 쓴다(제목·코인·집으로는 하늘 위에 얹음).
// 이동은 표지판 판자로만: 꽃밭 = 왼쪽, 텃밭 = 오른쪽 위, 목장 = 오른쪽 아래. 판자를 누르면 햄찌가 그 길로 걸어가다 동그랗게 닫히며 넘어간다(1초 안팎).
// 허브: 떠돌이 상인(수레) · 길 위 줍기(반짝) · 우체통 배달 의뢰 · 판자 알림 깃발 · 길손(여우·토끼·고양이) · 이스터에그(기둥 연타 = 빙글, 허수아비, 풍차).
// 2단계(1.0.266): 이장님 하루 부탁(다 하면 코인 + 선물 상자) · 낮밤(한국 시간, 화면 위에 색을 곱해 물들이고 해/달·별·반딧불·창 불빛은 그 위에) · 시간대별 길손(밤 손님) → 방문객 도감.
// 3단계(1.0.267): 계절(lib/seasonEvent, 날짜로) — 크리스마스 눈 덮인 땅·화환·판자 전구·트리·산타 모자 허수아비, 봄 벚나무, 할로윈 호박 등, 떨어지는 도트(SceneSeason).
// 규칙·저장은 lib/crossroad.js, 그림은 lib/crossroadArt.js. 위치는 left/top px, 움직이는 장식은 CSS 애니메이션(움직임 줄이기면 멈춤).
import { useEffect, useMemo, useRef, useState } from 'react';
import { Box } from '@mui/material';
import { wreathSprite, xtreeSprite, pumpkinSprite, GEO, roadBg, cloudSprite, sunSprite, moonSprite, chiefSprite, bubbleSprite, boxSprite, bladesSprite, birdSprite, butterflySprite, tuftSprite, postSprite, boardSprite, iconSprite, flagSprite, mailboxSprite, letterSprite, scarecrowSprite, cartSprite, merchantSprite, pickSprite, visitorSprite, heartSprite } from '../lib/crossroadArt';
import { ROAD, PICKS, visitorFor, visitorOf, questOf, finishQuest, roadOf, merchantOf, dealName, orderOf, orderDone, itemName, flagsOf, buyDeal, pickUp, takeGift, deliver, patchOf } from '../lib/crossroad';
import { farmOf } from '../lib/farm';
import { cropIcon, vegSprite } from '../lib/farmSprites';
import { seedOf } from '../lib/garden';
import useActFrame from '../hooks/useActFrame';
import { walkDirOf, walkPoseOf, walkBackOf } from '../lib/walkDir';
import { todOf } from '../lib/daylight';
import { seasonIdOf } from '../lib/seasonEvent';
import SceneSeason from './SceneSeason';
import useBuyConfirm from './BuyConfirm';

const jua = "'Jua',sans-serif";
const PIX = { display: 'block', imageRendering: 'pixelated', userSelect: 'none', pointerEvents: 'none' };
const KF = {
  '@keyframes crDrift': { from: { transform: 'translateX(-140px)' }, to: { transform: 'translateX(calc(100vw + 40px))' } },
  '@keyframes crSpin': { from: { transform: 'rotate(0)' }, to: { transform: 'rotate(360deg)' } },
  '@keyframes crSway': { '0%,100%': { transform: 'skewX(-6deg)' }, '50%': { transform: 'skewX(7deg)' } },
  '@keyframes crBob': { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-4px)' } },
  '@keyframes crWiggle': { '0%,100%': { rotate: '0deg' }, '20%': { rotate: '-7deg' }, '45%': { rotate: '6deg' }, '70%': { rotate: '-3deg' } },
  '@keyframes crTwirl': { '0%': { transform: 'rotateY(0)' }, '100%': { transform: 'rotateY(1080deg)' } },
  '@keyframes crHop': { '0%,100%': { transform: 'translateY(0)' }, '40%': { transform: 'translateY(-14px)' } },
  '@keyframes crSpark': { '0%,100%': { transform: 'scale(.6) rotate(0)', opacity: 0.4 }, '50%': { transform: 'scale(1.15) rotate(45deg)', opacity: 1 } },
  '@keyframes crBlink': { '0%,100%': { opacity: 1 }, '50%': { opacity: 0.25 } },
  '@keyframes crUp': { '0%': { transform: 'translateY(0) scale(.8)', opacity: 0 }, '15%': { opacity: 1, transform: 'translateY(-6px) scale(1.1)' }, '100%': { transform: 'translateY(-46px) scale(1)', opacity: 0 } },
  '@keyframes crFlyAway': { '0%': { transform: 'translate(0,0)' }, '100%': { transform: 'translate(160px,-220px)' } },
  '@keyframes crBirds': { from: { transform: 'translateX(calc(100vw + 30px))' }, to: { transform: 'translateX(-90px)' } },
  '@keyframes crFlut': { '0%': { transform: 'translate(0,0)' }, '25%': { transform: 'translate(28px,-18px)' }, '50%': { transform: 'translate(6px,-34px)' }, '75%': { transform: 'translate(-22px,-12px)' }, '100%': { transform: 'translate(0,0)' } },
  '@keyframes crIn': { from: { width: 0, height: 0 }, to: { width: 'var(--ir)', height: 'var(--ir)' } },
  '@keyframes crOut': { from: { width: 'var(--ir)', height: 'var(--ir)' }, to: { width: 0, height: 0 } },
  '@keyframes crTwinkle': { '0%,100%': { opacity: 0.25 }, '50%': { opacity: 1 } },
  '@keyframes crFly': { '0%,100%': { transform: 'translate(0,0)', opacity: 0.2 }, '30%': { opacity: 1 }, '50%': { transform: 'translate(14px,-10px)', opacity: 0.9 }, '80%': { transform: 'translate(-6px,-18px)', opacity: 0.3 } },
  '@keyframes crOpen': { '0%': { transform: 'translateY(0) scale(.6)' }, '40%': { transform: 'translateY(-26px) scale(1.15)' }, '100%': { transform: 'translateY(-20px) scale(1)' } },
  '@keyframes crPop': { '0%': { transform: 'scale(.5)', opacity: 0 }, '70%': { transform: 'scale(1.05)', opacity: 1 }, '100%': { transform: 'none', opacity: 1 } },
};
const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
const now = () => Date.now();
let uid = 0;
// 낮밤 물들이기(곱하기) — 낮은 그대로
const HATS = { christmas: 'santa', halloween: 'witch', spring: 'flower' };   // 꽃밭 허수아비와 같은 모자
const LIGHTS = ['#ff6b6b', '#ffd84a', '#7fd0ff', '#8be07a', '#ff9ad0'];
const TINT = { morning: ['#ffe8cc', 0.55], evening: ['#ffaa80', 0.5], night: ['#33438a', 0.88] };
const STARS = [[0.08, 0.08], [0.22, 0.13], [0.36, 0.07], [0.47, 0.17], [0.58, 0.1], [0.68, 0.19], [0.92, 0.07], [0.14, 0.21], [0.4, 0.24], [0.96, 0.2], [0.3, 0.17], [0.62, 0.05]];
const FLIES = [[0.12, 0.8], [0.3, 0.83], [0.24, 0.92], [0.55, 0.78], [0.9, 0.6], [0.08, 0.6], [0.44, 0.55], [0.7, 0.92]];
const PICK_SPOTS = [[0.33, 0.636], [0.2, 0.615], [0.67, 0.555], [0.75, 0.508], [0.63, 0.755], [0.72, 0.8], [0.55, 0.668], [0.42, 0.642]];

export default function CrossroadView({ W, H, db, docRef, me, myData, today, hamster, coins, onPatch, onCoin, onGo, onHome, reduce = false }) {
  const [ham, setHam] = useState(null), [dur, setDur] = useState(0), [flip, setFlip] = useState(false), [walking, setWalking] = useState(false), [hop, setHop] = useState(false), [hamDir, setHamDir] = useState('f');
  const [busy, setBusy] = useState(false), [sheet, setSheet] = useState(null), [floats, setFloats] = useState([]), [iris, setIris] = useState('in');
  const [drop, setDrop] = useState(null), [vis, setVis] = useState(null), [visPos, setVisPos] = useState(null), [tick, setTick] = useState(0);
  const [wig, setWig] = useState(null), [twirl, setTwirl] = useState(false), [scare, setScare] = useState(0), [crow, setCrow] = useState(false), [millFast, setMillFast] = useState(false);
  const [season] = useState(() => seasonIdOf()), xmas = season === 'christmas';
  const [tod, setTod] = useState(() => todOf()), [gbox, setGbox] = useState(null);
  const [confirmBuy, buyAsk] = useBuyConfirm(coins);
  const timers = useRef([]), busyRef = useRef(false), hamRef = useRef(null), taps = useRef({ post: [], scare: [] }), visRef = useRef(null), dropRef = useRef(null), mdRef = useRef(myData), sheetRef = useRef(null), todRef = useRef(tod);
  useEffect(() => { hamRef.current = ham; visRef.current = vis; dropRef.current = drop; mdRef.current = myData; sheetRef.current = sheet; todRef.current = tod; });
  const later = (fn, ms) => { const id = setTimeout(fn, ms); timers.current.push(id); return id; };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => { if (reduce) return undefined; const id = setInterval(() => { if (!document.hidden) setTick((t) => t + 1); }, 320); return () => clearInterval(id); }, [reduce]);

  useEffect(() => { const id = setInterval(() => setTod(todOf()), 60000); return () => clearInterval(id); }, []);
  const P = (fx, fy) => ({ x: fx * W, y: fy * H });
  const C = P(GEO.C.x, GEO.C.y), home = useMemo(() => ({ x: W * 0.39, y: H * 0.7 }), [W, H]);
  const k = W / 134;   // 배경 도트 한 칸 = k px
  const road = roadOf(myData, today), merchant = useMemo(() => merchantOf(myData, today), [myData, today]);
  const order = useMemo(() => orderOf(myData, me, today), [myData, me, today]), done = orderDone(myData, today);
  const flags = useMemo(() => flagsOf(myData, today), [myData, today]);
  const quest = questOf(myData, me, today), night = tod === 'night', dusk = tod === 'evening';
  const inv = farmOf(myData).inv;

  useEffect(() => { if (W && !busyRef.current) { setDur(0); setHam(home); } }, [W, home]);
  useEffect(() => { later(() => setIris(null), 420); }, []);    

  // ── 햄찌 걷기 ──
  const walkPath = (pts, cb, speed = 3.4) => {
    if (!hamster || reduce || !hamRef.current) { if (pts.length) { setDur(0); setHam(pts[pts.length - 1]); } cb?.(); return 0; }
    let t = 0, prev = hamRef.current;
    setWalking(true);
    pts.forEach((p) => { const d = Math.round(Math.hypot(p.x - prev.x, p.y - prev.y) * speed) + 40, from = prev; later(() => { if (Math.abs(p.x - from.x) > 1) setFlip(p.x < from.x); setHamDir(walkDirOf(from, p)); setDur(d); setHam(p); }, t); t += d; prev = p; });
    later(() => { setWalking(false); cb?.(); }, t);
    return t;
  };
  const lock = () => { busyRef.current = true; setBusy(true); };
  const unlock = () => { busyRef.current = false; setBusy(false); };
  const back = (ms = 500) => later(() => walkPath([home], () => { setFlip(false); unlock(); }), ms);
  const float = (x, y, text) => { const id = ++uid; setFloats((f) => [...f, { id, x, y, text }]); later(() => setFloats((f) => f.filter((o) => o.id !== id)), 1300); };
  const gotText = (g) => (g.kind === 'coin' ? `🪙 +${g.n}` : g.kind === 'feed' ? `🌰 사료 +${g.n}` : g.kind === 'flower' ? `${seedOf(g.item)?.emoji ?? '🌱'} +${g.n}` : `🌱 ${itemName(g.item)} +${g.n}`);
  const applyR = (r) => { onPatch?.(patchOf(mdRef.current, r)); if (r.coin) onCoin?.(r.coin); };

  // 가끔 햄찌가 갈림길 근처를 어슬렁(할 일이 없을 때)
  useEffect(() => {
    if (!hamster || reduce || !W) return undefined;
    const id = setInterval(() => {
      if (busyRef.current || sheetRef.current || document.hidden || Math.random() < 0.55) return;
      const spots = [home, { x: W * 0.3, y: H * 0.68 }, { x: W * 0.47, y: H * 0.73 }, { x: W * 0.56, y: H * 0.695 }];
      walkPath([spots[Math.floor(Math.random() * spots.length)]], () => setFlip(Math.random() < 0.5), 6);
    }, 4200);
    return () => clearInterval(id);
  }, [hamster, reduce, W, H, home]);   // eslint-disable-line react-hooks/exhaustive-deps

  // ── 표지판 → 이동 ──
  const ROUTE = { flower: [[0.36, 0.645], [0.12, 0.602], [-0.06, 0.592]], veg: [[0.5, 0.665], [0.68, 0.565], [0.86, 0.47]], ranch: [[0.5, 0.675], [0.61, 0.75], [0.73, 0.815], [0.86, 0.86]] };
  const go = (to) => {
    if (busyRef.current) return;
    lock(); setSheet(null); setWig(to);
    later(() => {
      const pts = ROUTE[to].map(([x, y]) => P(x, y));
      const t = Math.min(walkPath(pts, null, 3), 620), at = pts[pts.length - 1];   // 걷다가(≤0.6초) 동그랗게 닫힘(0.4초)
      later(() => setIris({ out: true, at }), t - 120);
      later(() => onGo(to), t + 300);
    }, 160);
  };

  // ── 이스터에그 ──
  const tapPost = () => {
    const t0 = now(), list = (taps.current.post = [...taps.current.post.filter((t) => t0 - t < 2500), t0]);
    setWig('post'); later(() => setWig(null), 500);
    if (list.length >= 5 && !twirl) { taps.current.post = []; setTwirl(true); later(() => setTwirl(false), 1500); }
  };
  const tapScare = () => {
    const t0 = now(), list = (taps.current.scare = [...taps.current.scare.filter((t) => t0 - t < 2500), t0]);
    if (list.length >= 4) { taps.current.scare = []; setScare(2); setCrow(true); later(() => setCrow(false), 1800); later(() => setScare(0), 1600); return; }
    setScare(1); later(() => setScare(0), 700);
  };
  const tapMill = () => { setMillFast(true); later(() => setMillFast(false), 3000); };

  // ── 길 위 줍기 ──
  useEffect(() => {
    if (!W) return undefined;
    const id = setInterval(() => {
      if (document.hidden || dropRef.current || roadOf(mdRef.current, today).pick >= ROAD.pickCap || Math.random() > 1 / 18) return;
      const [x, y] = PICK_SPOTS[Math.floor(Math.random() * PICK_SPOTS.length)], d = { id: now(), kind: PICKS[Math.floor(Math.random() * PICKS.length)], x: x * W, y: y * H };
      setDrop(d);
      later(() => setDrop((o) => (o && o.id === d.id && !o.taken ? null : o)), 11000);
    }, 1000);
    return () => clearInterval(id);
  }, [W, H, today]);    
  const takeDrop = () => {
    const d = dropRef.current; if (!d || d.taken || busyRef.current) return;
    setDrop({ ...d, taken: true }); lock();
    walkPath([{ x: d.x - 10, y: d.y + 4 }], () => {
      setHop(true); later(() => setHop(false), 500);
      pickUp(db, docRef, me, d.kind, today).then((r) => { if (r.ok) { applyR(r); float(d.x, d.y - 20, gotText(r.got)); } }).catch((e) => console.error('줍기 오류:', e)).finally(() => { setDrop(null); back(600); });
    }, 2.2);
  };

  // ── 길손 ──
  const VROUTES = [['flower', 'ranch'], ['flower', 'veg'], ['ranch', 'flower'], ['veg', 'flower'], ['veg', 'ranch'], ['ranch', 'veg']];
  useEffect(() => {
    if (!W || reduce) return undefined;
    const id = setInterval(() => {
      if (document.hidden || visRef.current || Math.random() > 1 / 22) return;
      const [a, b] = VROUTES[Math.floor(Math.random() * VROUTES.length)];
      const pts = [...[...GEO.paths[a]].reverse().slice(0, -1), ...GEO.paths[b]].map(([x, y]) => P(x, y + 0.012));
      const segs = []; let t = 0;
      for (let i = 0; i < pts.length - 1; i++) { const d = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y) * 14; segs.push({ a: pts[i], b: pts[i + 1], t0: t, d }); t += d; }
      const v = { id: visitorFor(todRef.current), key: now(), segs, total: t, start: now() };
      setVis(v);
    }, 1000);
    return () => clearInterval(id);
  }, [W, H, reduce]);   // eslint-disable-line react-hooks/exhaustive-deps
  const visAt = (v, now) => { const e = Math.min(v.total, now - v.start - (v.paused ?? 0)); const s = v.segs.find((g) => e <= g.t0 + g.d) ?? v.segs[v.segs.length - 1]; return { ...lerp(s.a, s.b, Math.min(1, (e - s.t0) / s.d)), left: s.b.x < s.a.x }; };
  useEffect(() => {   // 길손 걷기: 마디마다 다음 점으로 transition
    if (!vis || vis.stop) return undefined;
    const t0 = now(), e = t0 - vis.start - (vis.paused ?? 0);
    if (e >= vis.total) { setVis(null); setVisPos(null); return undefined; }
    const s = vis.segs.find((g) => e < g.t0 + g.d), cur = visAt(vis, t0);
    setVisPos({ ...cur, dur: 0 });
    const r = requestAnimationFrame(() => setVisPos({ x: s.b.x, y: s.b.y, left: s.b.x < s.a.x, dur: s.t0 + s.d - e }));
    const id = setTimeout(() => setVis((v) => (v && v.key === vis.key ? { ...v } : v)), s.t0 + s.d - e + 30);
    return () => { cancelAnimationFrame(r); clearTimeout(id); };
  }, [vis]);    
  const tapVisitor = () => {
    const v = visRef.current; if (!v || v.stop) return;
    const at = visAt(v, now()), stopAt = now();
    setVis({ ...v, stop: true }); setVisPos({ ...at, dur: 0 });
    const rd = roadOf(mdRef.current, today);
    if (!v.gave && (rd.gift < ROAD.giftCap || !rd.met.includes(v.id))) {
      takeGift(db, docRef, me, v.id, today).then((r) => {
        if (!r.ok) return;
        applyR(r);
        if (r.got) float(at.x, at.y - 46, gotText(r.got));
        if (r.first) later(() => float(at.x, at.y - 72, `📖 ${visitorOf(v.id)?.name} NEW`), r.got ? 350 : 0);
      }).catch((e) => console.error('길손 선물 오류:', e));
    }
    later(() => setVis((o) => (o && o.key === v.key ? { ...o, stop: false, gave: true, paused: (o.paused ?? 0) + (now() - stopAt) } : o)), 1500);
  };

  // ── 우체통 · 상인 ──
  const openAt = (kind, spot) => {
    if (busyRef.current) return;
    lock();
    walkPath([spot], () => { setFlip(spot.x > W * 0.5 ? false : true); setSheet(kind); unlock(); });
  };
  const doDeliver = () => {
    if (busyRef.current) return;
    lock();
    deliver(db, docRef, me, today).then((r) => {
      if (!r.ok) { unlock(); return; }
      applyR(r); setSheet(null); setHop(true); later(() => setHop(false), 500);
      float(mail.x, mail.y - mailH - 10, `🪙 +${r.coin} · ⭐ +${r.order.xp}`); unlock();
    }).catch((e) => { console.error('배달 오류:', e); unlock(); });
  };
  const doQuest = () => {
    if (busyRef.current) return;
    lock();
    finishQuest(db, docRef, me, today).then((r) => {
      if (!r.ok) { unlock(); return; }
      applyR(r); setSheet(null);
      const at = { x: chief.x, y: chief.y - chH - 6 };
      setGbox({ ...at, open: false }); setHop(true); later(() => setHop(false), 500);
      later(() => { setGbox({ ...at, open: true }); float(at.x, at.y - 40, `🪙 +${r.coin}`); later(() => float(at.x, at.y - 66, gotText(r.box)), 300); }, 650);
      later(() => { setGbox(null); unlock(); }, 2300);
    }).catch((e) => { console.error('이장님 부탁 오류:', e); unlock(); });
  };
  const doBuy = (d) => confirmBuy(`${dealName(d)} ×${d.n}`, d.price, () => {
    buyDeal(db, docRef, me, d.id, today).then((r) => { if (r.ok) { applyR(r); float(cart.x + cartW / 2, cart.y - cartH, `${gotText(r.deal.kind === 'veg' ? { kind: 'veg', item: r.deal.item, n: r.deal.n } : r.deal.kind === 'flower' ? { kind: 'flower', item: r.deal.item, n: r.deal.n } : { kind: 'feed', n: r.deal.n })}`); } else if (r.error === 'coins') float(cart.x + cartW / 2, cart.y - cartH, '🪙 부족'); else if (r.error === 'full') float(cart.x + cartW / 2, cart.y - cartH, '가득 찼어요'); }).catch((e) => console.error('상인 오류:', e));
  });

  // ── 자리·크기 ──
  const postW = Math.round(12 * k), postH = Math.round(46 * k), postX = C.x - postW / 2, postY = C.y - postH + 4 * k;
  const bk = k * 0.86, bw = Math.round(44 * bk), bh = Math.round(15 * bk);
  const BOARDS = [
    { to: 'flower', name: '꽃밭', dir: 'left', y: postY + postH * 0.2, rot: 10 },
    { to: 'veg', name: '텃밭', dir: 'right', y: postY + postH * 0.06, rot: -24 },
    { to: 'ranch', name: '목장', dir: 'right', y: postY + postH * 0.4, rot: 26 },
  ];
  const mail = P(0.25, 0.745), mailW = Math.round(16 * k * 0.9), mailH = Math.round(22 * k * 0.9);
  const chief = P(0.79, 0.705), chW = Math.round(22 * k * 0.85), chH = Math.round(28 * k * 0.85);
  const cartW = Math.round(34 * k * 0.85), cartH = Math.round(26 * k * 0.85), cart = P(0.4, 0.885);
  const scareAt = P(0.9, 0.435), scW = Math.round(18 * k * 0.8), scH = Math.round(28 * k * 0.8);
  const hub = P(0.17, 0.255 - 1.5 / 291), blade = Math.round(25 * k);
  const hs = Math.round(W * 0.15), f2 = tick % 2;
  const pose = walking ? null : hop ? 'hold' : null;
  const frame = useActFrame(walking, pose, reduce);
  const hamUrl = hamster ? hamster(walking ? frame % 4 : pose ? frame : null, pose ?? (walking ? walkPoseOf(hamDir) : null), walking && walkBackOf(hamDir)) : null;   // 걷는 방향대로 옆·대각선·뒷모습
  const gw = Math.round(W / 3), gh = Math.round(H / 3);
  const bg = useMemo(() => (W && H ? roadBg(gw, gh, 'day', season) : null), [gw, gh, W, H, season]);
  const anim = (a) => (reduce ? 'none' : a);

  const zOf = (y) => Math.round(y) + 10;
  const tapBtn = { position: 'absolute', p: 0, border: 'none', bgcolor: 'transparent', cursor: 'pointer', WebkitTapHighlightColor: 'transparent' };

  return (
    <Box data-farm-scene="sign" sx={{ position: 'relative', width: W, height: H, overflow: 'hidden', bgcolor: '#8fd06c', ...KF }}>
      {bg && <Box component="img" src={bg} alt="" sx={{ ...PIX, position: 'absolute', left: 0, top: 0, width: W, height: H }} />}
      {/* 하늘: 해 · 구름 · 새 */}
      {!night && (() => { const [sx, sy, sc] = tod === 'morning' ? [0.3, 0.155, 1] : dusk ? [0.84, 0.215, 1.25] : [0.8, 0.12, 1]; return <Box component="img" src={sunSprite()} alt="" sx={{ ...PIX, position: 'absolute', left: W * sx, top: H * sy, width: 17 * k * sc, height: 17 * k * sc, filter: dusk ? 'saturate(1.6) hue-rotate(-28deg)' : 'none', animation: anim('crBob 4s ease-in-out infinite') }} />; })()}
      {[[0, 0.1, 95, -20], [1, 0.165, 120, -70], [2, 0.215, 80, -45]].map(([v, y, s, d]) => (
        <Box key={v} component="img" src={cloudSprite(v)} alt="" sx={{ ...PIX, position: 'absolute', left: 0, top: H * y, width: 30 * k * (v === 1 ? 0.8 : 1), height: 11 * k * (v === 1 ? 0.8 : 1), opacity: night ? 0.45 : 0.95, animation: anim(`crDrift ${s}s linear ${d}s infinite`) }} />
      ))}
      {!reduce && (
        <Box sx={{ position: 'absolute', left: 0, top: H * 0.19, animation: 'crBirds 16s linear 3s infinite', zIndex: 1 }}>
          {[[0, 0], [16, -8], [30, 4]].map(([x, y], i) => <Box key={i} component="img" src={birdSprite(f2 + i)} alt="" sx={{ ...PIX, position: 'absolute', left: x, top: y, width: 9 * 2.4, height: 5 * 2.4 }} />)}
        </Box>
      )}
      {/* 풍차 날개(누르면 빨리) */}
      <Box component="button" type="button" aria-label="풍차" onClick={tapMill} sx={{ ...tapBtn, left: hub.x - blade / 2, top: hub.y - blade / 2, width: blade, height: blade, zIndex: 2 }}>
        <Box component="img" src={bladesSprite()} alt="" sx={{ ...PIX, width: '100%', height: '100%', animation: anim(`crSpin ${millFast ? 0.6 : 7}s linear infinite`) }} />
      </Box>
      {/* 허수아비(텃밭 쪽) */}
      <Box component="button" type="button" aria-label="허수아비" onClick={tapScare} sx={{ ...tapBtn, left: scareAt.x - scW / 2, top: scareAt.y - scH, width: scW, height: scH, zIndex: zOf(scareAt.y) }}>
        <Box sx={{ width: '100%', height: '100%', transformOrigin: '50% 100%', animation: scare === 2 ? anim('crHop .4s ease-out 3') : scare === 1 ? anim('crWiggle .6s ease-out') : 'none' }}>
          <Box component="img" src={scarecrowSprite(scare ? 1 : 0, HATS[season])} alt="" sx={{ ...PIX, width: '100%', height: '100%', animation: scare === 2 ? anim('crTwirl 1.2s ease-in-out') : 'none' }} />
        </Box>
      </Box>
      {crow && <Box component="img" src={birdSprite(f2)} alt="" sx={{ ...PIX, position: 'absolute', left: scareAt.x - 10, top: scareAt.y - scH - 8, width: 9 * 3, height: 5 * 3, zIndex: 3000, animation: anim('crFlyAway 1.6s ease-in forwards') }} />}
      {/* 나비 */}
      {!reduce && [[0.1, 0.48, 0, 7], [0.6, 0.93, 1, 9], [0.86, 0.62, 2, 8]].map(([x, y, v, s]) => (
        <Box key={v} sx={{ position: 'absolute', left: W * x, top: H * y, zIndex: zOf(H * y) + 200, animation: `crFlut ${s}s ease-in-out infinite`, pointerEvents: 'none' }}>
          <Box component="img" src={butterflySprite(v, (tick + v) % 2)} alt="" sx={{ ...PIX, width: 9 * 2.6, height: 7 * 2.6 }} />
        </Box>
      ))}
      {/* 풀포기(바람에 흔들) */}
      {[[0.05, 0.97, 0], [0.24, 0.92, 2], [0.43, 0.99, 1], [0.58, 0.9, 0], [0.12, 0.74, 1], [0.9, 0.67, 2], [0.36, 0.5, 0], [0.6, 0.47, 1], [0.97, 0.995, 1]].map(([x, y, v], i) => (
        <Box key={i} component="img" src={tuftSprite(v)} alt="" sx={{ ...PIX, position: 'absolute', left: W * x - 5.5 * k, top: H * y - 9 * k, width: 11 * k, height: 9 * k, transformOrigin: '50% 100%', zIndex: zOf(H * y), animation: anim(`crSway ${2.2 + (i % 3) * 0.5}s ease-in-out ${i * 0.3}s infinite`) }} />
      ))}
      {/* 떠돌이 상인 */}
      {merchant && (
        <Box component="button" type="button" data-merchant onClick={() => openAt('merchant', { x: cart.x + cartW + 20, y: cart.y + 6 })} sx={{ ...tapBtn, left: cart.x, top: cart.y - cartH, width: cartW + 22 * k * 0.8, height: cartH, zIndex: zOf(cart.y) }}>
          <Box component="img" src={cartSprite()} alt="" sx={{ ...PIX, position: 'absolute', left: 0, top: 0, width: cartW, height: cartH }} />
          <Box component="img" src={merchantSprite(tick % 6 < 3 ? 0 : 1)} alt="" sx={{ ...PIX, position: 'absolute', left: cartW - 4, bottom: 0, width: 22 * k * 0.8, height: 24 * k * 0.8 }} />
          <Box sx={{ position: 'absolute', left: cartW * 0.42, top: -18, fontSize: 18, animation: anim('crBob 1.4s ease-in-out infinite') }}>✨</Box>
        </Box>
      )}
      {/* 표지판: 기둥(연타 = 빙글) + 판자 셋 */}
      <Box sx={{ position: 'absolute', left: 0, top: 0, width: W, height: H, zIndex: zOf(C.y), pointerEvents: 'none', perspective: '600px' }}>
        <Box sx={{ position: 'absolute', inset: 0, transformOrigin: `${C.x}px ${C.y}px`, animation: twirl ? anim('crTwirl 1.4s cubic-bezier(.3,.1,.3,1)') : 'none' }}>
          <Box component="button" type="button" aria-label="표지판" data-post onClick={tapPost} sx={{ ...tapBtn, pointerEvents: 'auto', left: postX - 8, top: postY + postH * 0.55, width: postW + 16, height: postH * 0.48 }} />
          <Box component="img" src={postSprite()} alt="" sx={{ ...PIX, position: 'absolute', left: postX, top: postY, width: postW, height: postH, animation: wig === 'post' ? anim('crWiggle .5s') : 'none', transformOrigin: '50% 100%' }} />
          {xmas && <Box component="img" src={wreathSprite()} alt="" sx={{ ...PIX, position: 'absolute', left: C.x - 6 * k * 0.9, top: postY + postH * 0.62, width: 12 * k * 0.9, height: 12 * k * 0.9, zIndex: 1 }} />}
          {BOARDS.map((b) => {
            const left = b.dir === 'left' ? C.x - bw + 3 * bk : C.x - 3 * bk, fl = flags[b.to];
            return (
              <Box key={b.to} component="button" type="button" data-sign={b.to} aria-label={b.name} onClick={() => go(b.to)} disabled={busy}
                sx={{ ...tapBtn, pointerEvents: 'auto', left: left - 16, top: b.y - 18, width: bw + 32, height: bh + 36, transformOrigin: `${b.dir === 'left' ? bw + 16 - 3 * bk : 16 + 3 * bk}px 50%`, transform: `rotate(${b.rot}deg)`, '&:disabled': { cursor: 'default' } }}>
                <Box sx={{ position: 'absolute', left: 16, top: 18, width: bw, height: bh, transformOrigin: b.dir === 'left' ? '100% 50%' : '0 50%', animation: wig === b.to ? anim('crWiggle .45s ease-out') : 'none' }}>
                  <Box component="img" src={boardSprite(b.to, b.dir)} alt="" sx={{ ...PIX, width: bw, height: bh }} />
                  <Box sx={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', gap: '4px', flexDirection: b.dir === 'left' ? 'row-reverse' : 'row', px: `${8 * bk}px`, justifyContent: 'center' }}>
                    <Box component="img" src={iconSprite(b.to)} alt="" sx={{ ...PIX, width: 13 * bk * 0.95, height: 13 * bk * 0.95 }} />
                    <Box component="span" sx={{ fontFamily: "'Galmuri11','Jua',sans-serif", fontWeight: 700, fontSize: Math.round(bh * 0.42), color: '#4a2e12', letterSpacing: '0.5px', textShadow: '0 1px 0 rgba(255,255,255,.6)' }}>{b.name}</Box>
                  </Box>
                  {xmas && LIGHTS.map((c, j) => <Box key={j} sx={{ position: 'absolute', left: `${12 + j * 17}%`, top: -3, width: 5, height: 5, borderRadius: '50%', bgcolor: c, boxShadow: `0 0 5px ${c}`, border: '1px solid #3a2618', animation: anim(`crTwinkle 1.2s steps(2) ${j * 0.24}s infinite`) }} />)}
                  {fl && (
                    <Box component="img" src={flagSprite(fl, f2)} alt="" data-flag={`${b.to}:${fl}`} sx={{ ...PIX, position: 'absolute', [b.dir === 'left' ? 'left' : 'right']: 2 * bk, top: -11 * bk, width: 8 * bk, height: 12 * bk, transform: b.dir === 'left' ? 'scaleX(-1)' : 'none' }} />
                  )}
                </Box>
              </Box>
            );
          })}
        </Box>
      </Box>
      {/* 우체통(배달 의뢰) */}
      <Box component="button" type="button" data-mailbox onClick={() => (done ? (setWig('mail'), later(() => setWig(null), 500)) : openAt('mail', { x: mail.x + mailW * 0.95, y: mail.y + 4 }))} sx={{ ...tapBtn, left: mail.x - mailW / 2 - 10, top: mail.y - mailH - 24, width: mailW + 20, height: mailH + 24, zIndex: zOf(mail.y) }}>
        <Box component="img" src={mailboxSprite(!done)} alt="" sx={{ ...PIX, position: 'absolute', left: 10, bottom: 0, width: mailW, height: mailH, transformOrigin: '50% 100%', animation: wig === 'mail' ? anim('crWiggle .5s') : 'none' }} />
        {!done && <Box component="img" src={letterSprite()} alt="" sx={{ ...PIX, position: 'absolute', left: 10 + mailW * 0.22, top: 0, width: 9 * k * 0.8, height: 7 * k * 0.8, animation: anim('crBob 1.1s ease-in-out infinite') }} />}
      </Box>
      {/* 이장님(하루 부탁) */}
      <Box component="button" type="button" data-chief onClick={() => openAt('chief', { x: chief.x - chW * 0.95, y: chief.y + 2 })} aria-label="이장님" sx={{ ...tapBtn, left: chief.x - chW / 2 - 8, top: chief.y - chH - 26, width: chW + 16, height: chH + 26, zIndex: zOf(chief.y) }}>
        <Box component="img" src={chiefSprite(tick % 4 < 2 ? 0 : 1)} alt="" sx={{ ...PIX, position: 'absolute', left: 8, bottom: 0, width: chW, height: chH, transform: 'scaleX(-1)' }} />
        {!quest.done && <Box component="img" src={bubbleSprite(quest.ready ? 'box' : '!')} alt="" data-bubble={quest.ready ? 'box' : '!'} sx={{ ...PIX, position: 'absolute', left: 8 + chW * 0.55, top: 0, width: 11 * k * 0.75, height: 11 * k * 0.75, animation: anim('crBob 1.2s ease-in-out infinite') }} />}
      </Box>
      {gbox && (
        <Box sx={{ position: 'absolute', left: gbox.x - 13 * k * 0.5, top: gbox.y - 12 * k, width: 13 * k, height: 12 * k, zIndex: 8950, pointerEvents: 'none', animation: anim('crOpen .6s ease-out forwards') }}>
          <Box component="img" src={boxSprite(gbox.open)} alt="" sx={{ ...PIX, width: '100%', height: '100%' }} />
          {gbox.open && <Box sx={{ position: 'absolute', left: '50%', top: -14, translate: '-50% 0', fontSize: 18, animation: anim('crSpark .8s ease-in-out infinite') }}>✨</Box>}
        </Box>
      )}
      {xmas && (() => { const t = P(0.33, 0.787), tw = Math.round(16 * k * 0.9), th = Math.round(24 * k * 0.9); return <Box component="img" src={xtreeSprite()} alt="" sx={{ ...PIX, position: 'absolute', left: t.x - tw / 2, top: t.y - th, width: tw, height: th, zIndex: zOf(t.y) }} />; })()}
      {season === 'halloween' && [[0.42, 0.672], [0.6, 0.662]].map(([x, y], j) => <Box key={j} component="img" src={pumpkinSprite()} alt="" sx={{ ...PIX, position: 'absolute', left: W * x - 6 * k * 0.8, top: H * y - 10 * k * 0.8, width: 12 * k * 0.8, height: 10 * k * 0.8, zIndex: zOf(H * y), filter: night || dusk ? 'drop-shadow(0 0 6px rgba(255,200,90,.9))' : 'none' }} />)}
      {/* 줍는 물건 */}
      {drop && !drop.taken && (
        <Box component="button" type="button" data-drop={drop.kind} onClick={takeDrop} sx={{ ...tapBtn, left: drop.x - 22, top: drop.y - 34, width: 44, height: 44, zIndex: zOf(drop.y), animation: anim('crBlink .5s steps(2) 8s infinite') }}>
          <Box component="img" src={pickSprite(drop.kind)} alt="" sx={{ ...PIX, position: 'absolute', left: 22 - 4.5 * k * 0.9, top: 14, width: 9 * k * 0.9, height: 9 * k * 0.9, animation: anim('crBob 1s ease-in-out infinite') }} />
          <Box sx={{ position: 'absolute', left: 4, top: 4, fontSize: 14, animation: anim('crSpark 1s ease-in-out infinite') }}>✦</Box>
          <Box sx={{ position: 'absolute', right: 2, top: 16, fontSize: 10, color: '#fff7cf', animation: anim('crSpark 1.3s ease-in-out .4s infinite') }}>✦</Box>
        </Box>
      )}
      {/* 길손 */}
      {vis && visPos && (
        <Box component="button" type="button" data-visitor={vis.id} onClick={tapVisitor} sx={{ ...tapBtn, left: visPos.x - 22 * k * 0.45, top: visPos.y - 16 * k * 0.9, width: 22 * k * 0.9, height: 16 * k * 0.9, zIndex: zOf(visPos.y), transition: `left ${visPos.dur}ms linear, top ${visPos.dur}ms linear` }}>
          <Box sx={{ width: '100%', height: '100%', animation: vis.stop ? anim('crHop .4s ease-out 2') : 'none' }}>
            <Box component="img" src={visitorSprite(vis.id, vis.stop ? 0 : f2)} alt="" sx={{ ...PIX, width: '100%', height: '100%', transform: visPos.left ? 'none' : 'scaleX(-1)' }} />
          </Box>
          {vis.stop && <Box component="img" src={heartSprite()} alt="" sx={{ ...PIX, position: 'absolute', left: '40%', top: -18, width: 7 * 2.6, height: 6 * 2.6, animation: anim('crUp 1.3s ease-out forwards') }} />}
        </Box>
      )}
      {/* 햄찌 */}
      {hamUrl && ham && (
        <Box data-farm-ham sx={{ position: 'absolute', left: 0, top: 0, width: hs, height: hs, willChange: 'transform', pointerEvents: 'none' }} style={{ transform: `translate3d(${ham.x - hs / 2}px, ${ham.y - hs}px, 0)`, transition: `transform ${dur}ms linear`, zIndex: zOf(ham.y) + 1 }}>
          <Box sx={{ width: '100%', height: '100%', animation: hop ? anim('crHop .45s ease-out') : 'none' }}>
            <Box component="img" src={hamUrl} alt="" sx={{ ...PIX, width: '100%', height: '100%', transform: flip ? 'scaleX(-1)' : 'none' }} />
          </Box>
        </Box>
      )}
      {/* 낮밤: 장면 위에 색을 곱하고, 빛나는 것(달·별·반딧불·창·표지판 등불)은 그 위에 */}
      {TINT[tod] && <Box aria-hidden sx={{ position: 'absolute', inset: 0, bgcolor: TINT[tod][0], opacity: TINT[tod][1], mixBlendMode: 'multiply', zIndex: 8000, pointerEvents: 'none', transition: 'opacity 2s' }} />}
      {(night || dusk) && (
        <Box aria-hidden sx={{ position: 'absolute', inset: 0, zIndex: 8010, pointerEvents: 'none' }}>
          {night && <Box component="img" src={moonSprite()} alt="" sx={{ ...PIX, position: 'absolute', left: W * 0.78, top: H * 0.115, width: 15 * k, height: 15 * k, filter: 'drop-shadow(0 0 10px rgba(255,240,170,.7))' }} />}
          {night && STARS.map(([x, y], i) => <Box key={i} sx={{ position: 'absolute', left: W * x, top: H * y, width: i % 3 ? 3 : 4, height: i % 3 ? 3 : 4, bgcolor: '#fff7d6', boxShadow: '0 0 4px #fff7d6', animation: anim(`crTwinkle ${1.6 + (i % 4) * 0.5}s ease-in-out ${i * 0.3}s infinite`) }} />)}
          {FLIES.slice(0, night ? 8 : 4).map(([x, y], i) => <Box key={i} sx={{ position: 'absolute', left: W * x, top: H * y, width: 4, height: 4, borderRadius: '50%', bgcolor: '#f6ff9a', boxShadow: '0 0 6px 2px rgba(230,255,120,.8)', animation: anim(`crFly ${3 + (i % 3)}s ease-in-out ${i * 0.45}s infinite`) }} />)}
          {[0, 1].map((j) => <Box key={j} sx={{ position: 'absolute', left: (Math.round(0.79 * gw) + (j ? Math.round(gw * 0.21) - 7 : 3)) * (W / gw), top: (Math.round(0.765 * gh) + 3) * (H / gh), width: 4 * (W / gw), height: 3 * (H / gh), bgcolor: '#ffd56a', boxShadow: '0 0 12px 4px rgba(255,200,90,.55)' }} />)}
          <Box sx={{ position: 'absolute', left: C.x - W * 0.3, top: C.y - postH * 0.95 - W * 0.3, width: W * 0.6, height: W * 0.6, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,214,140,.5) 0%, rgba(255,214,140,.18) 45%, rgba(255,214,140,0) 70%)', mixBlendMode: 'screen' }} />
        </Box>
      )}
      <SceneSeason season={season} reduce={reduce} z={8020} n={14} />
      {floats.map((f) => <Box key={f.id} sx={{ position: 'absolute', left: f.x, top: f.y, translate: '-50% 0', whiteSpace: 'nowrap', zIndex: 9000, pointerEvents: 'none', fontFamily: jua, fontSize: '1rem', color: '#fff', WebkitTextStroke: '0.6px #3a2618', textShadow: '0 2px 0 #3a2618', animation: 'crUp 1.3s ease-out forwards' }}>{f.text}</Box>)}

      {/* 위에 얹은 제목·코인·집으로 */}
      <Box sx={{ position: 'absolute', left: 0, right: 0, top: 0, pt: 'calc(env(safe-area-inset-top) + 8px)', px: '12px', display: 'flex', alignItems: 'center', gap: '8px', zIndex: 9500, pointerEvents: 'none' }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: '6px', px: '12px', py: '5px', borderRadius: '12px', bgcolor: '#fff6e0', border: '2.5px solid #8a5a32', boxShadow: '0 3px 0 #8a5a32', fontFamily: jua, fontSize: '1.08rem', color: '#5a3416' }}>
            <Box component="img" src={iconSprite('veg')} alt="" sx={{ ...PIX, width: 20, height: 20 }} />농장 갈림길
          </Box>
        </Box>
        <Box sx={{ px: '10px', py: '5px', borderRadius: '12px', bgcolor: '#fff6e0', border: '2.5px solid #8a5a32', boxShadow: '0 3px 0 #8a5a32', fontFamily: jua, fontSize: '0.95rem', color: '#6b4429' }}>🪙 {coins}</Box>
        <Box component="button" type="button" onClick={() => { if (!busyRef.current) onHome(); }} aria-label="집으로" sx={{ pointerEvents: 'auto', minWidth: 44, height: 42, px: '10px', borderRadius: '12px', border: '2.5px solid #8a5a32', boxShadow: '0 3px 0 #8a5a32', bgcolor: '#fff6e0', color: '#5a3416', fontFamily: jua, fontSize: '0.9rem', cursor: 'pointer' }}>🏠 집으로</Box>
      </Box>

      {/* 우체통·상인 카드 */}
      {sheet && (
        <>
          <Box onClick={() => setSheet(null)} sx={{ position: 'absolute', inset: 0, zIndex: 9600 }} />
          <Box data-sheet={sheet} sx={{ position: 'absolute', left: 14, right: 14, mx: 'auto', top: 'calc(env(safe-area-inset-top) + 66px)', maxWidth: 380, zIndex: 9700, p: '14px', borderRadius: '18px', bgcolor: '#fff8e8', border: '3px solid #8a5a32', boxShadow: '0 5px 0 #8a5a32, 0 12px 28px rgba(0,0,0,.25)', animation: 'crPop .28s ease-out', boxSizing: 'border-box' }}>
            {sheet === 'mail' && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <Box sx={{ position: 'relative', width: 64, height: 64, borderRadius: '14px', bgcolor: '#fff', border: '2px dashed #d9b48a', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                  <Box component="img" src={cropIcon(order.id)} alt="" sx={{ ...PIX, width: 44, height: 44 }} />
                  <Box sx={{ position: 'absolute', right: -6, bottom: -6, px: '6px', borderRadius: '10px', bgcolor: '#3a2618', color: '#fff', fontFamily: jua, fontSize: '0.85rem' }}>×{order.n}</Box>
                </Box>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Box sx={{ fontFamily: jua, fontSize: '1.05rem', color: '#5a3416' }}>{itemName(order.id)} {order.n}개</Box>
                  <Box sx={{ mt: '3px', display: 'flex', gap: '6px', flexWrap: 'wrap', fontFamily: jua, fontSize: '0.85rem' }}>
                    <Box sx={{ px: '7px', borderRadius: '8px', bgcolor: (inv[order.id] ?? 0) >= order.n ? '#e3f5dc' : '#ffe1e1', color: (inv[order.id] ?? 0) >= order.n ? '#3e8e41' : '#c8263a' }}>📦 {inv[order.id] ?? 0}/{order.n}</Box>
                    <Box sx={{ px: '7px', borderRadius: '8px', bgcolor: '#fff1c2', color: '#9a6a00' }}>🪙 {order.coin}</Box>
                    <Box sx={{ px: '7px', borderRadius: '8px', bgcolor: '#e8f0ff', color: '#3f6fb8' }}>⭐ +{order.xp}</Box>
                  </Box>
                </Box>
                <Box component="button" type="button" data-deliver disabled={busy || (inv[order.id] ?? 0) < order.n} onClick={doDeliver} sx={{ minWidth: 74, minHeight: 48, borderRadius: '12px', border: 'none', bgcolor: '#5cb85c', color: '#fff', fontFamily: jua, fontSize: '0.95rem', cursor: 'pointer', boxShadow: '0 3px 0 #3e8e41', '&:disabled': { bgcolor: '#c9c2b6', boxShadow: '0 3px 0 #a89f92', cursor: 'default' } }}>배달하기</Box>
              </Box>
            )}
            {sheet === 'chief' && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <Box component="img" src={chiefSprite(0)} alt="" sx={{ ...PIX, width: 50, height: 64, flexShrink: 0 }} />
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Box sx={{ fontFamily: jua, fontSize: '1.05rem', color: '#5a3416' }}>{quest.emoji} {quest.name} {quest.have}/{quest.n}</Box>
                  <Box sx={{ mt: '4px', height: 8, borderRadius: '4px', bgcolor: '#ecdcc0', overflow: 'hidden' }}><Box sx={{ width: `${(quest.have / quest.n) * 100}%`, height: '100%', bgcolor: quest.ready ? '#5cb85c' : '#f0b91c', transition: 'width .4s' }} /></Box>
                  <Box sx={{ mt: '6px', display: 'flex', alignItems: 'center', gap: '6px', fontFamily: jua, fontSize: '0.85rem' }}>
                    <Box sx={{ px: '7px', borderRadius: '8px', bgcolor: '#fff1c2', color: '#9a6a00' }}>🪙 6</Box>
                    <Box component="img" src={boxSprite(false)} alt="" sx={{ ...PIX, width: 22, height: 20 }} />
                  </Box>
                </Box>
                <Box component="button" type="button" data-quest disabled={busy || !quest.ready || quest.done} onClick={doQuest} sx={{ minWidth: 70, minHeight: 48, borderRadius: '12px', border: 'none', bgcolor: quest.done ? '#c9c2b6' : '#5cb85c', color: '#fff', fontFamily: jua, fontSize: '0.95rem', cursor: 'pointer', '&:disabled': { bgcolor: '#c9c2b6', cursor: 'default' } }}>{quest.done ? '✓' : '받기'}</Box>
              </Box>
            )}
            {sheet === 'merchant' && merchant && (
              <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                {merchant.deals.map((d) => {
                  const sold = road.buy.includes(d.id), src = d.kind === 'veg' ? vegSprite(d.item, 3) : d.kind === 'flower' ? null : pickSprite('acorn');
                  return (
                    <Box key={d.id} component="button" type="button" data-deal={d.id} disabled={sold} onClick={() => doBuy(d)}
                      sx={{ position: 'relative', p: '8px 4px', borderRadius: '14px', border: d.rare ? '2.5px solid #e0a81c' : '2px solid #e2c9a0', bgcolor: d.rare ? '#fff6d2' : '#fff', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px', opacity: sold ? 0.45 : 1, boxShadow: d.rare ? '0 0 0 3px rgba(255,216,74,.35)' : 'none' }}>
                      {d.rare && <Box sx={{ position: 'absolute', top: -9, right: -4, fontSize: 16, animation: anim('crSpark 1.2s ease-in-out infinite') }}>✨</Box>}
                      <Box sx={{ height: 44, display: 'grid', placeItems: 'center' }}>{src ? <Box component="img" src={src} alt="" sx={{ ...PIX, height: d.kind === 'veg' ? 44 : 30, width: d.kind === 'veg' ? 33 : 30 }} /> : <Box sx={{ fontSize: 30 }}>{seedOf(d.item)?.emoji}</Box>}</Box>
                      <Box sx={{ fontFamily: jua, fontSize: '0.8rem', color: '#5a3416', lineHeight: 1.15, wordBreak: 'keep-all' }}>{dealName(d)}</Box>
                      <Box sx={{ fontFamily: jua, fontSize: '0.78rem', color: '#8a6a4a' }}>×{d.n}</Box>
                      <Box sx={{ mt: '2px', px: '8px', borderRadius: '9px', bgcolor: sold ? '#c9c2b6' : '#ffd84a', color: '#5a3416', fontFamily: jua, fontSize: '0.85rem' }}>{sold ? '✓' : `🪙 ${d.price}`}</Box>
                    </Box>
                  );
                })}
              </Box>
            )}
          </Box>
        </>
      )}
      {/* 동그랗게 열리고 닫히는 화면 전환 */}
      {iris && !reduce && (
        <Box sx={{ position: 'absolute', left: iris.out ? iris.at.x : (ham?.x ?? home.x), top: iris.out ? iris.at.y - hs / 2 : (ham?.y ?? home.y) - hs / 2, translate: '-50% -50%', '--ir': `${Math.round(Math.hypot(W, H) * 2.2)}px`, borderRadius: '50%', boxShadow: '0 0 0 200vmax #1b1412', zIndex: 9900, pointerEvents: 'none', animation: iris.out ? 'crOut .42s cubic-bezier(.5,0,.9,.6) forwards' : 'crIn .42s ease-out forwards' }} />
      )}
      {buyAsk}
    </Box>
  );
}
