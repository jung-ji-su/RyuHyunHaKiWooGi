// 햄찌 정원(2026-12-09) — 화단 4칸. 빈 칸을 누르면 씨앗 심기, 자라는 칸을 누르면 햄찌가 물뿌리개를 들고 가서 물 주기, 핀 꽃을 누르면 수확.
// 상대 정원에도 놀러 가서 물을 줄 수 있다(둘이 같은 날 주면 두 배로 자란다). 규칙·저장은 lib/garden.js(트랜잭션), 그림은 lib/plantSprites.js.
// 위치는 left/top px(transform으로 옮기지 않는다 — iPhone 순간이동 전례). 흔들기·통통은 그림 안쪽 장식 transform만. 움직임 줄이기면 걷기·흔들기 없음.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Box, Typography, Dialog } from '@mui/material';
import { SEEDS, GARDEN, seedOf, gardenOf, stageOf, isDry, wateredBy, waterersToday, harvestCoinOf, STAGE_NAMES, planWater, plantSeed, waterPlot, harvestPlot } from '../lib/garden';
import { plantSprite, canSprite, PLANT_W, PLANT_H } from '../lib/plantSprites';

const font = "'Noto Sans KR',sans-serif", jua = "'Jua',sans-serif";
const reduceMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const PIX = { display: 'block', imageRendering: 'pixelated', userSelect: 'none', pointerEvents: 'none' };
const COLS = [0.27, 0.73], ROWS = [0.5, 0.86];
const KF = {
  '@keyframes gdSway': { '0%,100%': { transform: 'rotate(-2.5deg)' }, '50%': { transform: 'rotate(2.5deg)' } },
  '@keyframes gdWiggle': { '0%,100%': { transform: 'rotate(0)' }, '25%': { transform: 'rotate(-7deg)' }, '75%': { transform: 'rotate(7deg)' } },
  '@keyframes gdPop': { '0%': { transform: 'scale(.4)' }, '60%': { transform: 'scale(1.15)' }, '100%': { transform: 'scale(1)' } },
  '@keyframes gdDrop': { '0%': { transform: 'translateY(0)', opacity: 1 }, '100%': { transform: 'translateY(26px)', opacity: 0 } },
  '@keyframes gdHop': { '0%,100%': { transform: 'translateY(0)' }, '40%': { transform: 'translateY(-14px)' } },
  '@keyframes gdBob': { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-2px)' } },
  '@keyframes gdFloat': { '0%': { transform: 'translateY(0)', opacity: 0 }, '15%': { opacity: 1 }, '100%': { transform: 'translateY(-34px)', opacity: 0 } },
  '@keyframes gdTilt': { '0%,100%': { transform: 'rotate(14deg)' }, '50%': { transform: 'rotate(28deg)' } },
};

function Scene({ W, garden, today, owner, mine, ham, hamFlip, hamDur, hamUrl, hamFx, bubble, can, action, chomp, reduce, onPlot }) {
  const H = Math.round(W * 1.08), bedW = Math.round(W * 0.38), bedH = Math.round(W * 0.1);
  const pw = Math.round(W * 0.2), ph = Math.round((pw * PLANT_H) / PLANT_W), hs = Math.round(W * 0.17);
  return (
    <Box sx={{ position: 'relative', width: W, height: H, borderRadius: '16px', overflow: 'hidden', border: '3px solid var(--cy-line)', boxSizing: 'border-box', ...KF }}>
      <svg width={W} height={H} aria-hidden="true" style={{ position: 'absolute', left: 0, top: 0 }}>
        <defs><linearGradient id="gdSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#bfe6ff" /><stop offset="1" stopColor="#e8f7ff" /></linearGradient></defs>
        <rect width={W} height={H * 0.24} fill="url(#gdSky)" />
        <circle cx={W * 0.86} cy={H * 0.08} r={W * 0.05} fill="#ffe27a" />
        <ellipse cx={W * 0.2} cy={H * 0.08} rx={W * 0.09} ry={W * 0.03} fill="#fff" opacity=".9" />
        <rect y={H * 0.22} width={W} height={H * 0.78} fill="#94d07a" />
        {Array.from({ length: 14 }, (_, i) => <rect key={i} x={i * (W / 13) - 4} y={H * 0.15} width={W / 20} height={H * 0.11} rx="2" fill="#f3e1c2" stroke="#b08a5a" strokeWidth="1.2" />)}
        <rect y={H * 0.18} width={W} height={H * 0.02} fill="#e7cfa4" /><rect y={H * 0.235} width={W} height={H * 0.02} fill="#e7cfa4" />
        {[[0.08, 0.34], [0.5, 0.31], [0.93, 0.36], [0.06, 0.7], [0.5, 0.97], [0.95, 0.68], [0.5, 0.64]].map(([x, y], i) => <g key={i} fill="#6fb85a"><rect x={x * W} y={y * H} width="2" height="5" /><rect x={x * W + 4} y={y * H + 1} width="2" height="4" /><rect x={x * W - 4} y={y * H + 2} width="2" height="3" /></g>)}
        {COLS.flatMap((cx) => ROWS.map((cy) => <g key={`${cx}-${cy}`}><rect x={cx * W - bedW / 2} y={cy * H - bedH / 2} width={bedW} height={bedH} rx={bedH / 2.4} fill="#8a5a3b" stroke="#5d3a22" strokeWidth="2.5" /><rect x={cx * W - bedW / 2 + 6} y={cy * H - bedH / 2 + 3} width={bedW - 12} height={bedH * 0.35} rx="4" fill="#a2704b" /></g>))}
      </svg>
      <Box sx={{ position: 'absolute', left: 10, top: 8, px: '10px', py: '3px', borderRadius: '8px', bgcolor: '#fffdf4', border: '2px solid #b08a5a', fontFamily: jua, fontSize: '0.82rem', color: '#6b4429' }}>🌱 {owner}의 정원</Box>
      {garden.plots.map((p, i) => {
        const cx = COLS[i % 2] * W, cy = ROWS[Math.floor(i / 2)] * H, st = stageOf(p), dry = isDry(p, today);
        const act = action?.i === i ? action.kind : null;
        const fr = p?.seed === 'monster' && st === 3 ? (chomp[i] ?? 0) : 0;
        const anim = reduce ? 'none' : act === 'water' ? (p?.seed === 'monster' && st >= 2 ? 'gdWiggle .18s 6' : 'gdWiggle .5s 2') : act === 'plant' ? 'gdPop .45s ease-out' : st === 3 ? `gdSway ${2.4 + i * 0.3}s ease-in-out infinite` : 'none';
        const by = waterersToday(p, today), s = p && seedOf(p.seed);
        return (
          <Box key={i}>
            {p && <Box component="img" src={plantSprite(p.seed, st, { dry, frame: fr })} alt="" sx={{ ...PIX, position: 'absolute', left: cx - pw / 2, top: cy - ph + bedH * 0.12, width: pw, height: ph, transformOrigin: '50% 100%', animation: anim, zIndex: Math.round(cy) }} />}
            {st === 3 && !reduce && <Box aria-hidden="true" sx={{ position: 'absolute', left: cx + pw * 0.3, top: cy - ph * 0.95, fontSize: '0.8rem', animation: 'gdFloat 2.4s ease-out infinite', animationDelay: `${i * 0.6}s`, zIndex: 900 }}>✨</Box>}
            <Box component="button" type="button" onClick={() => onPlot(i)} aria-label={p ? `${s.name} ${STAGE_NAMES[Math.max(0, st)]}${dry ? ' (시듦)' : ''}` : '빈 화단'}
              sx={{ position: 'absolute', left: cx - bedW / 2, top: cy - ph * 0.95, width: bedW, height: ph * 0.95 + bedH / 2 + 24, p: 0, border: 'none', bgcolor: 'transparent', cursor: 'pointer', zIndex: 1000, WebkitTapHighlightColor: 'transparent' }}>
              <Box component="span" sx={{ position: 'absolute', left: '50%', bottom: 0, translate: '-50% 0', whiteSpace: 'nowrap', px: '7px', py: '1px', borderRadius: '9px', bgcolor: 'rgba(255,253,244,0.94)', border: `1.5px solid ${dry ? '#c98b2a' : '#b08a5a'}`, fontFamily: font, fontSize: '0.66rem', fontWeight: 700, color: '#5a3a20', lineHeight: 1.6 }}>
                {!p ? (mine ? '＋ 심기' : '빈 화단') : st === 3 ? `${s.emoji} 수확!` : `${s.emoji} ${STAGE_NAMES[st]} ${Math.min(p.pts, s.need)}/${s.need}${dry ? ' 🥀' : ''}${by.length ? ' ' + '💧'.repeat(by.length) : ''}`}
              </Box>
            </Box>
          </Box>
        );
      })}
      {hamUrl && ham && (
        <Box sx={{ position: 'absolute', left: ham.x - hs / 2, top: ham.y - hs, width: hs, height: hs, transition: `left ${hamDur}ms linear, top ${hamDur}ms linear`, zIndex: Math.round(ham.y) + 1, pointerEvents: 'none' }}>
          <Box sx={{ width: '100%', height: '100%', animation: hamFx === 'hop' && !reduce ? 'gdHop .45s ease-out 2' : hamFx === 'bob' && !reduce ? 'gdBob .3s ease-in-out infinite' : 'none' }}>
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
      )}
    </Box>
  );
}

export default function GardenDialog({ open, onClose, db, docRef, me, otherName, myData, loadOther, today, hamster, onPatch, onCoin, onOpenShop }) {
  const reduce = reduceMotion();
  const [view, setView] = useState('mine');
  const [mine, setMine] = useState(() => gardenOf(myData));
  const [other, setOther] = useState(null);
  const [W, setW] = useState(0), [boxEl, setBoxEl] = useState(null);
  const [ham, setHam] = useState(null), [hamDur, setHamDur] = useState(0), [hamFlip, setHamFlip] = useState(false), [frame, setFrame] = useState(0), [walking, setWalking] = useState(false);
  const [hamFx, setHamFx] = useState(null), [bubble, setBubble] = useState(null), [can, setCan] = useState(false);
  const [action, setAction] = useState(null), [chomp, setChomp] = useState({});
  const [busy, setBusy] = useState(false), [toast, setToast] = useState(null), [picker, setPicker] = useState(null);
  const timers = useRef([]), busyRef = useRef(false);
  const garden = view === 'mine' ? mine : other ?? gardenOf(null);
  const owner = view === 'mine' ? me : otherName;
  const H = Math.round(W * 1.08), home = useMemo(() => ({ x: W * 0.5, y: H * 0.69 }), [W, H]);

  const later = (fn, ms) => { const id = setTimeout(fn, ms); timers.current.push(id); return id; };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => { const el = boxEl; if (!el) return undefined; const set = () => setW(Math.round(el.clientWidth)); set(); const ro = new ResizeObserver(set); ro.observe(el); return () => ro.disconnect(); }, [boxEl]);
  useEffect(() => { if (W && !busyRef.current) { setHamDur(0); setHam(home); } }, [W, home]);   // eslint-disable-line react-hooks/set-state-in-effect -- 크기를 안 뒤에 햄찌 자리를 잡는다
  useEffect(() => { if (!walking) return undefined; const id = setInterval(() => setFrame((f) => (f + 1) % 4), 140); return () => clearInterval(id); }, [walking]);
  // 식인괴물꽃: 가끔 입을 쩍 — 햄찌가 놀란다
  useEffect(() => {
    if (reduce) return undefined;
    const monsters = garden.plots.map((p, i) => (p?.seed === 'monster' && stageOf(p) === 3 ? i : -1)).filter((i) => i >= 0);
    if (!monsters.length) return undefined;
    let id = 0;
    const tick = () => {
      id = setTimeout(() => {
        if (!document.hidden) {
          const i = monsters[Math.floor(Math.random() * monsters.length)];
          [1, 2, 1, 2, 0].forEach((f, k) => later(() => setChomp((c) => ({ ...c, [i]: f })), k * 160));
          if (!busyRef.current && Math.random() < 0.55) { later(() => { setHamFx('hop'); setBubble(['깜짝!! 😱', '히익!', '무, 물지 마…'][Math.floor(Math.random() * 3)]); }, 200); later(() => { setHamFx(null); setBubble(null); }, 1500); }
        }
        tick();
      }, 4500 + Math.random() * 4500);
    };
    tick();
    return () => clearTimeout(id);
  }, [garden, reduce]);

  const say = (t, ms = 2600) => { setToast(t); later(() => setToast(null), ms); };
  const switchTo = async (v) => {
    if (busyRef.current || v === view) return;
    setPicker(null);
    if (v === 'other') {
      try { const d = await loadOther(); setOther(gardenOf(d)); } catch (e) { console.error('정원 불러오기 오류:', e); say('정원을 불러오지 못했어요'); return; }
    }
    setView(v); setHamDur(0); setHam(home);
  };

  // 햄찌를 칸 옆으로 걸어가게 하고, 도착하면 cb
  const walkTo = (i, cb) => {
    const cx = COLS[i % 2] * W, cy = ROWS[Math.floor(i / 2)] * H, pw = W * 0.2;
    const left = i % 2 === 0;   // 왼쪽 칸이면 오른쪽에 서서 왼쪽을 본다
    const to = { x: cx + (left ? pw * 0.8 : -pw * 0.8), y: cy + W * 0.04 };
    if (!hamster || !ham || reduce) { if (ham) { setHamDur(0); setHam(to); } setHamFlip(left); cb(); return; }
    const d = Math.round(Math.hypot(to.x - ham.x, to.y - ham.y) * 5.5) + 150;
    setHamFlip(to.x < ham.x); setHamDur(d); setHam(to); setWalking(true);
    later(() => { setWalking(false); setHamFlip(left); cb(); }, d);
  };
  const goHome = (ms = 900) => later(() => {
    if (!hamster || reduce) { setHam(home); busyRef.current = false; setBusy(false); return; }
    const d = Math.round(Math.hypot(home.x - (ham?.x ?? home.x), home.y - (ham?.y ?? home.y)) * 5.5) + 150;
    setHamFlip(false); setHamDur(d); setHam(home); setWalking(true);
    later(() => { setWalking(false); busyRef.current = false; setBusy(false); }, d);
  }, ms);
  const start = () => { busyRef.current = true; setBusy(true); setPicker(null); };
  const fail = (t) => { say(t); setCan(false); setAction(null); goHome(300); };

  const doWater = (i) => {
    const p = garden.plots[i], s = seedOf(p.seed), scary = p.seed === 'monster' && stageOf(p) >= 2;
    start();
    walkTo(i, () => {
      setCan(true); setHamFx('bob'); setAction({ i, kind: 'water' });
      if (scary) {
        if (stageOf(p) === 3) [1, 2, 1, 2, 1, 0].forEach((f, k) => later(() => setChomp((c) => ({ ...c, [i]: f })), 300 + k * 150));
        later(() => { setCan(false); setHamFx('hop'); setBubble('으악! 깨물었어 😵'); }, 700);
      }
      const t0 = Date.now();
      waterPlot(db, docRef, owner, me, i, today).then((r) => {
        later(() => {
          setCan(false); setHamFx(null); setAction(null); setBubble(null);
          if (!r.ok) { fail(r.error === 'done' ? '오늘은 이미 물을 줬어요' : r.error === 'bloomed' ? '벌써 꽃이 다 피었어요' : '물을 주지 못했어요'); return; }
          const upd = (g) => ({ ...g, plots: r.plots });
          if (view === 'mine') { const ng = upd(mine); setMine(ng); onPatch?.({ garden: ng }); } else setOther((g) => upd(g));
          setBubble(r.bloom ? '피었다! 🌸' : r.grew ? '쑥쑥!' : '💧 +1');
          say(r.bloom ? `${s.emoji} ${s.name} 꽃이 활짝 피었어요!${view === 'mine' ? ' 눌러서 수확하세요' : ` ${otherName}가 수확할 수 있어요`}`
            : r.both ? '둘이 같이 물을 줘서 오늘은 두 배로 자랐어요 💕'
            : r.revived ? '시들었던 꽃이 다시 기운을 차렸어요!'
            : r.grew ? `${STAGE_NAMES[stageOf(r.plot)]}이 됐어요! (${Math.min(r.plot.pts, s.need)}/${s.need})`
            : `물을 줬어요 (${r.plot.pts}/${s.need}) · ${otherName}도 오늘 주면 두 배로 자라요`);
          later(() => setBubble(null), 1200);
          goHome(900);
        }, Math.max(0, (scary ? 1500 : 1300) - (Date.now() - t0)));
      }).catch((e) => { console.error('물주기 오류:', e); fail('물을 주지 못했어요. 잠시 후 다시 해 주세요'); });
    });
  };
  const doPlant = (i, id) => {
    start();
    walkTo(i, () => {
      setHamFx('bob');
      plantSeed(db, docRef, me, i, id, today).then((r) => {
        setHamFx(null);
        if (!r.ok) { fail(r.error === 'noseed' ? '씨앗이 없어요' : '심지 못했어요'); return; }
        setMine(r.garden); onPatch?.({ garden: r.garden }); setAction({ i, kind: 'plant' });
        setBubble('영차! 🌱'); say(`${seedOf(id).emoji} ${seedOf(id).name} 씨앗을 심었어요. 매일 물을 주세요!`);
        later(() => { setAction(null); setBubble(null); }, 1000);
        goHome(900);
      }).catch((e) => { console.error('심기 오류:', e); setHamFx(null); fail('심지 못했어요. 잠시 후 다시 해 주세요'); });
    });
  };
  const doHarvest = (i) => {
    const s = seedOf(garden.plots[i].seed);
    start();
    walkTo(i, () => {
      setHamFx('hop');
      harvestPlot(db, docRef, me, i).then((r) => {
        setHamFx(null);
        if (!r.ok) { fail('수확하지 못했어요'); return; }
        setMine(r.garden); onPatch?.({ garden: r.garden, coins: r.coins }); onCoin?.(r.coin);
        setBubble(r.lucky ? '🍀 행운이다!' : `${s.emoji} 수확!`);
        say(r.lucky ? `🍀 행운! 네잎클로버 코인 두 배 +${r.coin}코인` : `${s.emoji} ${s.name} 수확! +${r.coin}코인 · 꽃 도감에 기록했어요`, 3000);
        later(() => setBubble(null), 1300);
        goHome(1000);
      }).catch((e) => { console.error('수확 오류:', e); setHamFx(null); fail('수확하지 못했어요. 잠시 후 다시 해 주세요'); });
    });
  };

  const onPlot = (i) => {
    if (busyRef.current) return;
    const p = garden.plots[i], st = stageOf(p);
    if (view === 'other') {
      if (!p) return say(`빈 화단이에요. ${otherName}가 씨앗을 심어야 해요`);
      if (st === 3) return say(`활짝 피었어요! ${otherName}가 수확할 수 있어요`);
      const ck = planWater({ garden }, i, me, today);
      if (!ck.ok) return say(ck.error === 'done' ? '오늘은 이미 물을 줬어요' : '물을 줄 수 없어요');
      return doWater(i);
    }
    if (!p) { setPicker((x) => (x === i ? null : i)); return undefined; }
    if (st === 3) return doHarvest(i);
    if (wateredBy(p, today, me)) return say(waterersToday(p, today).length >= 2 ? '오늘은 둘 다 물을 줬어요. 내일 또 주세요!' : `오늘은 이미 물을 줬어요. ${otherName}가 주면 두 배로 자라요`);
    return doWater(i);
  };

  const hamUrl = hamster ? hamster(walking ? frame : null) : null;
  const seedsHave = SEEDS.filter((s) => mine.seeds[s.id] > 0);

  return (
    <Dialog open={open} onClose={() => { if (!busyRef.current) onClose(); }} fullScreen PaperProps={{ className: 'cy-pop', sx: { backgroundImage: 'none' } }}>
      <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', pt: 'calc(env(safe-area-inset-top) + 10px)', boxSizing: 'border-box' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px', px: '14px', pb: '8px' }}>
          <Typography sx={{ flex: 1, fontFamily: jua, fontSize: '1.2rem', color: 'var(--cy-title)' }}>🌱 햄찌 정원</Typography>
          <Box component="button" type="button" onClick={() => { if (!busyRef.current) onClose(); }} aria-label="닫기" sx={{ width: 44, height: 44, borderRadius: '50%', border: 'none', bgcolor: 'transparent', color: 'var(--cy-text)', fontSize: '1.4rem', cursor: 'pointer' }}>✕</Box>
        </Box>
        <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto', px: '14px', pb: 'calc(env(safe-area-inset-bottom) + 16px)' }}>
          <Box role="tablist" sx={{ display: 'flex', gap: '6px', mb: '8px' }}>
            {[['mine', '🏡 내 정원'], ['other', `🌷 ${otherName} 정원`]].map(([k, t]) => (
              <Box key={k} component="button" type="button" role="tab" aria-selected={view === k} onClick={() => switchTo(k)} disabled={busy}
                sx={{ flex: 1, minHeight: 40, borderRadius: '12px', cursor: 'pointer', fontFamily: jua, fontSize: '0.9rem', border: `1.5px solid ${view === k ? 'var(--cy-title)' : 'var(--cy-line)'}`, bgcolor: view === k ? 'var(--cy-title)' : 'var(--cy-bar)', color: view === k ? 'var(--cy-on, #fff)' : 'var(--cy-text)' }}>{t}</Box>
            ))}
          </Box>
          <Typography sx={{ fontSize: '0.76rem', color: 'var(--cy-muted)', fontFamily: font, mb: '8px' }}>
            {view === 'mine' ? '빈 화단을 눌러 씨앗을 심고, 하루 한 번 물을 주세요. 둘이 같은 날 주면 두 배로 자라요!' : `${otherName} 정원에 물을 주면 ${otherName} 꽃이 더 빨리 자라요 💧`}
          </Typography>
          <Box ref={setBoxEl} sx={{ width: '100%' }}>{W > 0 && <Scene W={W} garden={garden} today={today} owner={owner} mine={view === 'mine'} ham={hamster ? ham : null} hamFlip={hamFlip} hamDur={hamDur} hamUrl={hamUrl} hamFx={hamFx} bubble={bubble} can={can} action={action} chomp={chomp} reduce={reduce} onPlot={onPlot} />}</Box>
          {picker != null && view === 'mine' && (
            <Box sx={{ mt: '10px', p: '12px', borderRadius: '14px', border: '1.5px solid var(--cy-line)', bgcolor: 'var(--cy-bar)' }}>
              <Typography sx={{ fontFamily: jua, fontSize: '0.95rem', color: 'var(--cy-title)', mb: '8px' }}>어떤 씨앗을 심을까요?</Typography>
              {seedsHave.length ? (
                <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '8px' }}>
                  {seedsHave.map((s) => (
                    <Box key={s.id} component="button" type="button" onClick={() => doPlant(picker, s.id)}
                      sx={{ minHeight: 92, borderRadius: '12px', border: '1.5px solid var(--cy-line)', bgcolor: '#fffdf6', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '2px', p: '6px' }}>
                      <Box component="img" src={plantSprite(s.id, 3)} alt="" sx={{ ...PIX, width: 36, height: 48 }} />
                      <Typography sx={{ fontFamily: font, fontSize: '0.72rem', fontWeight: 700, color: '#5a3a20' }}>{s.name} ×{mine.seeds[s.id]}</Typography>
                    </Box>
                  ))}
                </Box>
              ) : <Typography sx={{ fontSize: '0.82rem', color: 'var(--cy-text)', fontFamily: font, mb: '8px' }}>씨앗이 없어요. 상점에서 골라 오세요!</Typography>}
              <Box component="button" type="button" onClick={onOpenShop}
                sx={{ mt: '10px', width: '100%', minHeight: 44, borderRadius: '12px', border: 'none', bgcolor: '#5cb85c', color: '#fff', fontFamily: jua, fontSize: '0.95rem', cursor: 'pointer' }}>🛒 상점에서 씨앗 사기</Box>
            </Box>
          )}
          {view === 'mine' && (
            <Box sx={{ mt: '12px' }}>
              <Typography sx={{ fontFamily: jua, fontSize: '0.92rem', color: 'var(--cy-title)', mb: '6px' }}>🌼 꽃 도감 {Object.keys(mine.bloomed).length}/{SEEDS.length}</Typography>
              <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: '6px' }}>
                {SEEDS.map((s) => {
                  const n = mine.bloomed[s.id] ?? 0;
                  return (
                    <Box key={s.id} sx={{ borderRadius: '10px', border: '1.5px solid var(--cy-line)', bgcolor: n ? '#fffdf6' : 'var(--cy-bar)', display: 'flex', flexDirection: 'column', alignItems: 'center', py: '4px' }}>
                      <Box component="img" src={plantSprite(s.id, 3)} alt="" sx={{ ...PIX, width: 30, height: 40, filter: n ? 'none' : 'brightness(0) opacity(.25)' }} />
                      <Typography sx={{ fontFamily: font, fontSize: '0.62rem', fontWeight: 700, color: n ? '#5a3a20' : 'var(--cy-muted)', textAlign: 'center', lineHeight: 1.3 }}>{n ? s.name : '???'}{n > 1 ? ` ×${n}` : ''}</Typography>
                    </Box>
                  );
                })}
              </Box>
              <Typography sx={{ mt: '8px', fontSize: '0.72rem', color: 'var(--cy-muted)', fontFamily: font }}>수확하면 씨앗값보다 코인을 더 받아요(약 1.6배). 이틀 넘게 물을 못 받으면 시들지만, 물을 주면 다시 살아나요. 화단 {GARDEN.plots}칸.</Typography>
            </Box>
          )}
          {view === 'other' && <Typography sx={{ mt: '10px', fontSize: '0.74rem', color: 'var(--cy-muted)', fontFamily: font }}>꽃 하나에 하루 한 번 물을 줄 수 있어요. 수확은 {otherName}만 해요. 씨앗 하나 피우면 {harvestCoinOf('sunflower')}~{harvestCoinOf('rainbow')}코인!</Typography>}
        </Box>
        {toast && (
          <Box role="status" sx={{ position: 'fixed', left: 12, right: 12, mx: 'auto', width: 'fit-content', maxWidth: 'calc(100% - 24px)', bottom: 'calc(env(safe-area-inset-bottom) + 24px)', px: '16px', py: '10px', borderRadius: '16px', bgcolor: 'rgba(40,30,20,0.9)', color: '#fff', fontFamily: font, fontSize: '0.84rem', fontWeight: 700, zIndex: 5, textAlign: 'center' }}>{toast}</Box>
        )}
      </Box>
    </Dialog>
  );
}
