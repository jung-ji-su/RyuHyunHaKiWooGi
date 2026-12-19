// 햄찌 오락실(2026-12-08) — 미니룸의 오락기를 누르면 열린다. 규칙·코인은 lib/arcade.js(트랜잭션), 여기는 게임 화면만.
// 게임 4개: 해바라기씨 받기(30초) · 쳇바퀴 달리기(무한, 부딪히면 끝) · 햄찌 짝꿍 카드 · 씨앗 먹기 대결(10초 연타, 하루 한 판, 상대 기록과 비교).
// 캔버스는 논리 크기(GW×GH)로 그리고 CSS 폭·높이(px)로 맞춘다 — transform으로 크기를 잡지 않는다(iOS에서 빠진 전례).
// 탭이 숨겨지면 게임 시간이 멈춘다(dt를 0.05초로 자르고 visibilitychange에서 루프 정지).
import { useEffect, useRef, useState } from 'react';
import { Box, Button, Dialog, Typography } from '@mui/material';
import { GAMES, GAME, ARCADE, bestOf, gameCoinToday, duelOf, duelResult } from '../lib/arcade';
import { gameSprite, objSprite, stageSprite, eggSprite, PIXEL_IMG } from '../lib/pixelSprites';

const FONT = '"Galmuri11","Noto Sans KR",sans-serif';
const GW = 300, GH = 400;
const INK = '#3a2618';

function useImages(urls) {
  const [imgs, setImgs] = useState({});
  const key = Object.entries(urls).map(([k, v]) => k + (v ? v.length : 0)).join('|');
  useEffect(() => {
    let alive = true; const out = {};
    const all = Object.entries(urls).filter(([, u]) => u);
    let left = all.length;
    if (!left) { setImgs({}); return undefined; }
    all.forEach(([k, u]) => { const im = new Image(); im.onload = im.onerror = () => { out[k] = im; if (--left === 0 && alive) setImgs({ ...out }); }; im.src = u; });
    return () => { alive = false; };
  }, [key]);   // eslint-disable-line react-hooks/exhaustive-deps -- 주소가 바뀔 때만 다시 읽는다
  return imgs;
}

// 공용 루프: 보일 때만 rAF, dt는 최대 0.05초
function useLoop(run, step) {
  const stepRef = useRef(step);
  useEffect(() => { stepRef.current = step; });
  useEffect(() => {
    if (!run) return undefined;
    let raf = 0, last = 0;
    const tick = (t) => { const dt = last ? Math.min(0.05, (t - last) / 1000) : 0; last = t; if (stepRef.current(dt) !== false) raf = requestAnimationFrame(tick); };
    const vis = () => { cancelAnimationFrame(raf); last = 0; if (document.visibilityState === 'visible') raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    document.addEventListener('visibilitychange', vis);
    return () => { cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', vis); };
  }, [run]);
}

function useCanvasSize(boxRef) {
  const [w, setW] = useState(GW);
  useEffect(() => {
    const el = boxRef.current; if (!el) return undefined;
    const ro = new ResizeObserver(() => { const cw = el.clientWidth, ch = el.clientHeight; if (cw > 0 && ch > 0) setW(Math.min(cw, ch * GW / GH)); });
    ro.observe(el); return () => ro.disconnect();
  }, [boxRef]);
  return w;
}

function Countdown({ onDone }) {
  const [n, setN] = useState(3);
  useEffect(() => { if (n <= 0) { onDone(); return undefined; } const t = setTimeout(() => setN(n - 1), 650); return () => clearTimeout(t); }, [n]);   // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Box sx={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 3, pointerEvents: 'none' }}>
      <Typography key={n} sx={{ fontFamily: FONT, fontWeight: 800, fontSize: '4rem', color: '#fff', textShadow: `3px 3px 0 ${INK}`, animation: 'arcPop 0.6s ease-out' }}>{n > 0 ? n : 'GO!'}</Typography>
    </Box>
  );
}

const HUD = ({ left, right }) => (
  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', px: '4px', minHeight: 28, fontFamily: FONT, fontWeight: 800, fontSize: '0.95rem', color: '#ffe08a', textShadow: `2px 2px 0 ${INK}` }}>
    <span>{left}</span><span>{right}</span>
  </Box>
);

// ── 1. 해바라기씨 받기 ──
function SeedGame({ hamster, onEnd }) {
  const boxRef = useRef(null), cvRef = useRef(null);
  const cw = useCanvasSize(boxRef);
  const imgs = useImages({ h0: hamster(0), h1: hamster(1), h2: hamster(2), h3: hamster(3), seed: gameSprite('seed'), gseed: gameSprite('gseed'), poop: objSprite('poop', { busy: true }), flower: gameSprite('flower') });
  const [phase, setPhase] = useState('count');
  const [hud, setHud] = useState({ score: 0, t: GAME.seed.secs });
  const S = useRef({ x: GW / 2, tx: GW / 2, items: [], pops: [], score: 0, t: GAME.seed.secs, spawn: 0, f: 0, ft: 0, hurt: 0, dir: 1 });
  const setTarget = (e) => { const r = cvRef.current?.getBoundingClientRect(); if (!r || !r.width) return; S.current.tx = Math.min(GW - 24, Math.max(24, ((e.clientX - r.left) / r.width) * GW)); };
  const draw = () => {
    const cv = cvRef.current, g = cv?.getContext('2d'); if (!g) return;
    const s = S.current;
    g.imageSmoothingEnabled = false;
    const sky = g.createLinearGradient(0, 0, 0, GH); sky.addColorStop(0, '#8fd3ff'); sky.addColorStop(1, '#d9f3ff'); g.fillStyle = sky; g.fillRect(0, 0, GW, GH);
    if (imgs.flower) for (let i = 0; i < 6; i++) { const x = i * 56 - 10, y = GH - 92 - (i % 2) * 10; g.fillStyle = '#4f9a45'; g.fillRect(x + 15, y + 26, 3, 70); g.drawImage(imgs.flower, x, y, 34, 34); }
    g.fillStyle = '#c9925a'; g.fillRect(0, GH - 22, GW, 22); g.fillStyle = '#9c6a3c'; for (let x = 0; x < GW; x += 12) g.fillRect(x, GH - 22, 6, 3);
    for (const it of s.items) { const im = imgs[it.kind]; if (im) { const w = it.kind === 'poop' ? 26 : 16, h = it.kind === 'poop' ? 22 : 24; g.drawImage(im, it.x - w / 2, it.y - h / 2, w, h); } }
    const hi = imgs['h' + s.f] ?? imgs.h0;
    if (hi) {
      const w = 56, h = 56 * hi.height / hi.width, x = s.x - w / 2, y = GH - 18 - h;
      g.save(); if (s.hurt > 0 && Math.floor(s.hurt * 20) % 2) g.globalAlpha = 0.45;
      if (s.dir < 0) { g.translate(s.x * 2, 0); g.scale(-1, 1); }   // 캔버스 안 그림 뒤집기(레이아웃과 무관)
      g.drawImage(hi, x, y, w, h); g.restore();
    }
    g.font = `800 16px ${FONT}`; g.textAlign = 'center';
    for (const p of s.pops) { g.globalAlpha = Math.min(1, p.t * 2); g.fillStyle = INK; g.fillText(p.txt, p.x + 1, p.y + 1); g.fillStyle = p.bad ? '#ff5c5c' : '#ffe08a'; g.fillText(p.txt, p.x, p.y); }
    g.globalAlpha = 1;
  };  useLoop(phase === 'play', (dt) => {
    const s = S.current;
    s.t -= dt;
    const d = s.tx - s.x, mv = Math.sign(d) * Math.min(Math.abs(d), 420 * dt);
    if (Math.abs(mv) > 0.2) { s.x += mv; s.dir = mv > 0 ? 1 : -1; s.ft += dt; if (s.ft > 0.11) { s.ft = 0; s.f = (s.f + 1) % 4; } } else s.f = 0;
    const el = GAME.seed.secs - s.t, rate = 0.55 - Math.min(0.3, el * 0.012);
    s.spawn -= dt;
    if (s.spawn <= 0) {
      s.spawn = rate * (0.7 + Math.random() * 0.6);
      const r = Math.random(), kind = r < 0.08 ? 'gseed' : r < 0.32 ? 'poop' : 'seed';
      s.items.push({ kind, x: 14 + Math.random() * (GW - 28), y: -14, v: 120 + el * 4 + Math.random() * 60, w: Math.sin(Math.random() * 6) });
    }
    const hy = GH - 46;
    s.items = s.items.filter((it) => {
      it.y += it.v * dt; it.x += Math.sin((it.y + it.w * 50) / 40) * 12 * dt;
      if (it.y > hy - 26 && it.y < hy + 10 && Math.abs(it.x - s.x) < 26) {
        const pts = it.kind === 'gseed' ? 30 : it.kind === 'poop' ? -20 : 10;
        s.score = Math.max(0, s.score + pts); s.pops.push({ x: it.x, y: hy - 34, t: 0.8, txt: (pts > 0 ? '+' : '') + pts, bad: pts < 0 });
        if (pts < 0) { s.hurt = 0.5; navigator.vibrate?.(40); }
        return false;
      }
      return it.y < GH + 20;
    });
    s.pops = s.pops.filter((p) => { p.t -= dt; p.y -= 30 * dt; return p.t > 0; });
    s.hurt = Math.max(0, s.hurt - dt);
    draw();
    if (Math.floor(s.t * 4) !== Math.floor((s.t + dt) * 4)) setHud({ score: s.score, t: Math.max(0, Math.ceil(s.t)) });
    if (s.t <= 0) { setPhase('end'); setHud({ score: s.score, t: 0 }); onEnd(s.score); return false; }
    return true;
  });

  useEffect(() => { draw(); });   // 준비 화면(카운트다운)도 그린다
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <HUD left={`🌻 ${hud.score}`} right={`⏱ ${hud.t}`} />
      <Box ref={boxRef} sx={{ flex: 1, minHeight: 0, position: 'relative', display: 'flex', justifyContent: 'center', alignItems: 'flex-start' }}>
        <canvas ref={cvRef} width={GW} height={GH} onPointerDown={setTarget} onPointerMove={setTarget}
          style={{ width: cw, height: cw * GH / GW, imageRendering: 'pixelated', touchAction: 'none', borderRadius: 8, border: `3px solid ${INK}`, boxSizing: 'border-box' }} />
        {phase === 'count' && <Countdown onDone={() => setPhase('play')} />}
      </Box>
      <Typography sx={{ textAlign: 'center', fontFamily: FONT, fontSize: '0.72rem', color: '#cfd8ff', mt: '4px' }}>화면을 누르거나 끌면 햄찌가 그쪽으로 가요</Typography>
    </Box>
  );
}

// ── 2. 쳇바퀴 달리기 ──
function RunGame({ hamster, onEnd }) {
  const boxRef = useRef(null), cvRef = useRef(null);
  const cw = useCanvasSize(boxRef);
  const imgs = useImages({ h0: hamster(0), h1: hamster(1), h2: hamster(2), h3: hamster(3), rock: gameSprite('rock'), poop: objSprite('poop', { busy: true }), seed: gameSprite('seed') });
  const [phase, setPhase] = useState('count');
  const [hud, setHud] = useState({ score: 0, seeds: 0 });
  const GY = GH - 70;
  const S = useRef({ y: 0, vy: 0, on: true, v: 190, dist: 0, seeds: 0, obs: [], seedsL: [], next: 1.2, nextSeed: 2, f: 0, ft: 0, bg: 0, pops: [], jumps: 0 });
  const jump = () => { const s = S.current; if (phase !== 'play') return; if (s.on) { s.vy = -560; s.on = false; s.jumps = 1; } else if (s.jumps === 1) { s.vy = -470; s.jumps = 2; } };
  const draw = (hit = false) => {
    const cv = cvRef.current, g = cv?.getContext('2d'); if (!g) return;
    const s = S.current; g.imageSmoothingEnabled = false;
    g.fillStyle = '#2b2350'; g.fillRect(0, 0, GW, GH);
    g.fillStyle = '#3d3370'; for (let i = 0; i < 9; i++) { const x = ((i * 70 - s.bg * 0.5) % (GW + 70) + GW + 70) % (GW + 70) - 35; g.fillRect(x, 60 + (i % 3) * 40, 3, 3); }
    // 쳇바퀴 안쪽 느낌: 큰 원호와 바퀴살이 흘러간다
    // 뒤에서 도는 큰 쳇바퀴(달린 거리만큼 회전)
    { const cx = GW / 2, cy = GY - 110, R = 150, rot = s.dist / R; g.strokeStyle = '#e05b52'; g.lineWidth = 10; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = '#f28b82'; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, R - 9, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = 'rgba(253,233,228,0.55)'; g.lineWidth = 3; for (let i = 0; i < 10; i++) { const t = rot + (i / 10) * Math.PI * 2; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(t) * (R - 12), cy + Math.sin(t) * (R - 12)); g.stroke(); }
      g.fillStyle = '#9aa3ad'; g.beginPath(); g.arc(cx, cy, 12, 0, Math.PI * 2); g.fill(); g.fillStyle = '#6b737c'; g.fillRect(cx - 3, cy, 6, GY - cy); }
    g.fillStyle = '#c9925a'; g.fillRect(0, GY, GW, GH - GY); g.fillStyle = '#9c6a3c'; for (let x = -s.bg; x < GW; x += 40) g.fillRect(x, GY, 20, 4);
    g.fillStyle = '#fde9e4'; for (let x = -s.bg; x < GW; x += 40) g.fillRect(x + 6, GY + 14, 3, GH - GY - 14);
    for (const o of s.seedsL) if (imgs.seed) g.drawImage(imgs.seed, o.x - 8, o.y - 12, 16, 24);
    for (const o of s.obs) { const im = imgs[o.kind]; if (im) { const w = o.kind === 'poop' ? 26 : 30, h = o.kind === 'poop' ? 22 : 22; g.drawImage(im, o.x - w / 2, GY - h + 2, w, h); } }
    const hi = imgs['h' + (s.on ? s.f : 1)] ?? imgs.h0;
    if (hi) { const w = 52, h = 52 * hi.height / hi.width; g.drawImage(hi, 64 - w / 2, GY - h + 4 + s.y, w, h); }
    g.font = `800 14px ${FONT}`; g.textAlign = 'center'; g.fillStyle = '#ffe08a';
    for (const p of s.pops) { g.globalAlpha = Math.min(1, p.t * 2); g.fillText('+10', p.x, p.y); }
    g.globalAlpha = 1;
    if (hit) { g.fillStyle = 'rgba(255,80,80,0.35)'; g.fillRect(0, 0, GW, GH); }
  };  useLoop(phase === 'play', (dt) => {
    const s = S.current;
    s.v = Math.min(520, s.v + 7 * dt); s.dist += s.v * dt; s.bg = (s.bg + s.v * dt) % 40;
    if (!s.on) { s.vy += 1500 * dt; s.y += s.vy * dt; if (s.y >= 0) { s.y = 0; s.vy = 0; s.on = true; s.jumps = 0; } }
    s.ft += dt; if (s.ft > Math.max(0.06, 22 / s.v)) { s.ft = 0; s.f = (s.f + 1) % 4; }
    s.next -= dt;
    if (s.next <= 0) { const kind = Math.random() < 0.35 ? 'poop' : 'rock'; s.obs.push({ kind, x: GW + 20 }); s.next = (0.85 + Math.random() * 0.95) * (260 / s.v) + 0.35; }
    s.nextSeed -= dt;
    if (s.nextSeed <= 0) { s.seedsL.push({ x: GW + 10, y: GY - 60 - Math.random() * 70 }); s.nextSeed = 0.9 + Math.random() * 1.6; }
    const hx = 64, hyTop = GY - 40 + s.y;
    let hit = false;
    s.obs = s.obs.filter((o) => { o.x -= s.v * dt; const w = o.kind === 'poop' ? 22 : 24; if (o.x - w / 2 < hx + 14 && o.x + w / 2 > hx - 14 && GY + s.y > GY - 14) hit = true; return o.x > -30; });
    s.seedsL = s.seedsL.filter((o) => { o.x -= s.v * dt; if (Math.abs(o.x - hx) < 22 && o.y > hyTop - 8 && o.y < GY + s.y) { s.seeds++; s.pops.push({ x: o.x, y: o.y, t: 0.7 }); return false; } return o.x > -20; });
    s.pops = s.pops.filter((p) => { p.t -= dt; p.y -= 30 * dt; return p.t > 0; });
    const score = Math.floor(s.dist / 10) + s.seeds * 10;
    draw(hit);
    if (Math.floor(s.dist / 50) !== Math.floor((s.dist - s.v * dt) / 50)) setHud({ score, seeds: s.seeds });
    if (hit) { navigator.vibrate?.(60); setPhase('end'); setHud({ score, seeds: s.seeds }); onEnd(score); return false; }
    return true;
  });

  useEffect(() => { draw(); });
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <HUD left={`🏃 ${hud.score}`} right={`🌻 ×${hud.seeds}`} />
      <Box ref={boxRef} sx={{ flex: 1, minHeight: 0, position: 'relative', display: 'flex', justifyContent: 'center', alignItems: 'flex-start' }}>
        <canvas ref={cvRef} width={GW} height={GH} onPointerDown={(e) => { e.preventDefault(); jump(); }}
          style={{ width: cw, height: cw * GH / GW, imageRendering: 'pixelated', touchAction: 'none', borderRadius: 8, border: `3px solid ${INK}`, boxSizing: 'border-box' }} />
        {phase === 'count' && <Countdown onDone={() => setPhase('play')} />}
      </Box>
      <Typography sx={{ textAlign: 'center', fontFamily: FONT, fontSize: '0.72rem', color: '#cfd8ff', mt: '4px' }}>톡 = 점프, 공중에서 한 번 더 = 2단 점프</Typography>
    </Box>
  );
}

// ── 3. 햄찌 짝꿍 카드 ──
const CARD_FACES = () => [stageSprite('아기햄찌'), stageSprite('햄찌'), stageSprite('통통햄찌'), stageSprite('왕햄찌'), stageSprite('전설햄찌'), eggSprite(false), gameSprite('gseed'), gameSprite('heart')];
function MemoryGame({ onEnd }) {
  const [faces] = useState(CARD_FACES);
  const [deck] = useState(() => { const d = [...Array(8).keys(), ...Array(8).keys()].map((f, i) => ({ id: i, f })); for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } return d; });
  const [open, setOpen] = useState([]), [done, setDone] = useState(new Set()), [miss, setMiss] = useState(0);
  const [t0] = useState(() => Date.now());
  const [now, setNow] = useState(() => Date.now());
  const lock = useRef(false), ended = useRef(false);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(t); }, []);
  const secs = Math.floor((now - t0) / 1000);
  const flip = (c) => {
    if (lock.current || done.has(c.f) || open.some((o) => o.id === c.id)) return;
    const o = [...open, c]; setOpen(o);
    if (o.length < 2) return;
    lock.current = true;
    if (o[0].f === o[1].f) {
      const nd = new Set(done); nd.add(c.f);
      setTimeout(() => {
        setDone(nd); setOpen([]); lock.current = false;
        if (nd.size === 8 && !ended.current) { ended.current = true; const s = Math.floor((Date.now() - t0) / 1000); onEnd(Math.max(100, 1000 - miss * 40 - s * 8)); }
      }, 260);
    } else { setTimeout(() => { setOpen([]); setMiss((m) => m + 1); lock.current = false; }, 700); }
  };
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <HUD left={`❌ ${miss}`} right={`⏱ ${secs}초`} />
      <Box sx={{ flex: 1, minHeight: 0, display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px', alignContent: 'center', p: '4px' }}>
        {deck.map((c) => {
          const up = done.has(c.f) || open.some((o) => o.id === c.id);
          return (
            <Box key={c.id} component="button" type="button" aria-label={up ? '열린 카드' : '카드 뒤집기'} onClick={() => flip(c)}
              sx={{ aspectRatio: '3 / 4', minHeight: 64, p: 0, border: `3px solid ${INK}`, borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                bgcolor: up ? (done.has(c.f) ? '#fff3c4' : '#fff') : '#7b3fa6', opacity: done.has(c.f) ? 0.75 : 1, transition: 'background-color 0.15s',
                backgroundImage: up ? 'none' : 'radial-gradient(#9b62c8 2px, transparent 2.5px)', backgroundSize: '10px 10px' }}>
              {up && faces[c.f] && <Box component="img" src={faces[c.f]} alt="" sx={{ ...PIXEL_IMG, width: '70%', height: 'auto' }} />}
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}

// ── 4. 씨앗 먹기 대결(10초 연타) ──
function DuelGame({ hamster, onEnd }) {
  const [phase, setPhase] = useState('count');
  const [n, setN] = useState(0);
  const [left, setLeft] = useState(ARCADE.duelSecs);
  const nRef = useRef(0), endAt = useRef(0);
  useEffect(() => {
    if (phase !== 'play') return undefined;
    endAt.current = Date.now() + ARCADE.duelSecs * 1000;
    const t = setInterval(() => { const l = Math.max(0, (endAt.current - Date.now()) / 1000); setLeft(Math.ceil(l)); if (l <= 0) { clearInterval(t); setPhase('end'); onEnd(nRef.current); } }, 100);
    return () => clearInterval(t);
  }, [phase]);   // eslint-disable-line react-hooks/exhaustive-deps
  const eat = (e) => { e.preventDefault(); if (phase !== 'play') return; nRef.current += 1; setN(nRef.current); };
  const cheek = Math.min(1, n / 60), size = 120 + cheek * 40;   // 많이 먹을수록 볼이 빵빵(그림 크기 px)
  const h = hamster(0);
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <HUD left={`🥜 ${n}개`} right={`⏱ ${left}`} />
      <Box sx={{ flex: 1, minHeight: 0, position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
        <Box sx={{ position: 'relative', width: 200, height: 170, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
          {h && <Box component="img" src={h} alt="" sx={{ ...PIXEL_IMG, width: size, height: size, transition: 'width 0.08s, height 0.08s' }} />}
          {cheek > 0.1 && <>
            <Box aria-hidden="true" sx={{ position: 'absolute', bottom: size * 0.28, left: 100 - size * 0.42, width: 14 + cheek * 18, height: 10 + cheek * 12, borderRadius: '50%', bgcolor: 'rgba(255,120,150,0.55)' }} />
            <Box aria-hidden="true" sx={{ position: 'absolute', bottom: size * 0.28, right: 100 - size * 0.42, width: 14 + cheek * 18, height: 10 + cheek * 12, borderRadius: '50%', bgcolor: 'rgba(255,120,150,0.55)' }} />
          </>}
        </Box>
        <Box component="button" type="button" onPointerDown={eat} disabled={phase !== 'play'}
          sx={{ width: 180, height: 180, borderRadius: '50%', border: `4px solid ${INK}`, bgcolor: phase === 'play' ? '#f5c518' : '#bba65a', boxShadow: `0 6px 0 ${INK}`, cursor: 'pointer', touchAction: 'manipulation', userSelect: 'none', WebkitUserSelect: 'none',
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '4px', fontFamily: FONT, fontWeight: 800, fontSize: '1.1rem', color: INK, '&:active': { boxShadow: `0 2px 0 ${INK}`, mt: '4px' } }}>
          <Box component="img" src={gameSprite('seed')} alt="" sx={{ ...PIXEL_IMG, width: 40, height: 60 }} />
          냠냠 연타!
        </Box>
        {phase === 'count' && <Countdown onDone={() => setPhase('play')} />}
      </Box>
    </Box>
  );
}

const DLG_SX = { bgcolor: '#1d1838', backgroundImage: 'radial-gradient(#2e2758 1.5px, transparent 2px)', backgroundSize: '14px 14px', color: '#fff', m: 0, width: '100%', maxWidth: 440, height: '100dvh', maxHeight: '100dvh', borderRadius: 0, display: 'flex', flexDirection: 'column', p: '10px', pt: 'calc(env(safe-area-inset-top) + 10px)', pb: 'calc(env(safe-area-inset-bottom) + 10px)', boxSizing: 'border-box' };

// 게임 목록(2026-12-19): 1번 방탈출, 2~5번 미니게임(GAMES), 나머지는 ???(SLOTS칸까지). 새 게임은 GAMES(lib/arcade.js)에 넣으면 ??? 자리를 채운다.
const SLOTS = 10;
const numTag = (n) => <Box sx={{ flexShrink: 0, width: 28, height: 28, borderRadius: '8px', bgcolor: INK, color: '#ffe08a', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT, fontWeight: 800, fontSize: '0.9rem' }}>{n}</Box>;

export default function ArcadeDialog({ open, onClose, me, meName, otherName, other, today, hamster, onRecord, onDuelWin, onEscape = null, start = null }) {
  const [game, setGame] = useState(start);
  const [run, setRun] = useState(0);
  const [result, setResult] = useState(null);   // { state: 'saving'|'ok'|'error', score, coin, best, newBest, ... }
  const [winMsg, setWinMsg] = useState(null);
  const n = gameCoinToday(me, today);
  const end = async (id, score) => {
    setResult({ state: 'saving', score });
    try {
      const r = await onRecord(id, score);
      setResult(r?.ok ? { state: 'ok', ...r } : { state: r?.error === 'done' ? 'done' : 'error', score });
    } catch { setResult({ state: 'error', score }); }
  };
  const duelState = duelResult(me, other, today);
  const claim = async () => { setWinMsg('…'); try { const r = await onDuelWin(); setWinMsg(r?.ok ? (r.coin > 0 ? `🏆 승리 보너스 +${r.coin}코인!` : '🏆 승리! (오늘 게임 코인은 다 받았어요)') : r?.error === 'done' ? '이미 받았어요' : '아직 받을 수 없어요'); } catch { setWinMsg('저장하지 못했어요'); } };
  const back = () => { setGame(null); setResult(null); setWinMsg(null); };
  const G = game ? GAME[game] : null;
  return (
    <Dialog open={open} onClose={onClose} fullScreen PaperProps={{ sx: DLG_SX }} sx={{ '& .MuiDialog-container': { justifyContent: 'center' } }}>
      <style>{'@keyframes arcPop{0%{opacity:0;transform:scale(1.8)}60%{opacity:1;transform:scale(0.95)}100%{transform:scale(1)}}@keyframes arcBlink{50%{opacity:.35}}'}</style>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: '6px', minHeight: 48, flexShrink: 0 }}>
        <Button onClick={game ? back : onClose} aria-label={game ? '게임 목록으로' : '오락실 닫기'} sx={{ minWidth: 44, height: 44, color: '#ffe08a', fontFamily: FONT, fontWeight: 800, fontSize: '1.1rem' }}>{game ? '◀' : '✕'}</Button>
        <Typography sx={{ flex: 1, fontFamily: FONT, fontWeight: 800, fontSize: '1.1rem', color: '#ffe08a', textShadow: `2px 2px 0 ${INK}` }}>{G ? `${G.emoji} ${G.name}` : '🎮 햄찌 오락실'}</Typography>
        <Typography sx={{ fontFamily: FONT, fontSize: '0.74rem', color: n >= ARCADE.cap ? '#ff9e9e' : '#cfd8ff', whiteSpace: 'nowrap' }}>오늘 🪙 {n}/{ARCADE.cap}</Typography>
      </Box>
      {!game && (
        <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '10px', pt: '6px' }}>
          <Typography sx={{ fontFamily: FONT, fontSize: '0.78rem', color: '#cfd8ff', lineHeight: 1.5, px: '4px' }}>점수만큼 코인을 받아요(한 판 최대 3). 게임 코인은 모두 합쳐 하루 {ARCADE.cap}개까지예요.</Typography>
          {onEscape && (
            <Box component="button" type="button" onClick={onEscape} data-game="escape"
              sx={{ flexShrink: 0, textAlign: 'left', display: 'flex', gap: '12px', alignItems: 'center', p: '12px', minHeight: 72, borderRadius: '10px', border: `3px solid ${INK}`, bgcolor: '#2a0d0d', color: '#f3e2d6', cursor: 'pointer', boxShadow: `0 4px 0 ${INK}`, fontFamily: FONT }}>
              {numTag(1)}
              <Box sx={{ fontSize: '2rem', lineHeight: 1, flexShrink: 0 }}>🚪</Box>
              <Typography sx={{ flex: 1, fontFamily: FONT, fontWeight: 800, fontSize: '1.05rem' }}>방탈출</Typography>
            </Box>
          )}
          {GAMES.map((g, gi) => {
            const duelDone = g.id === 'duel' && duelOf(me, today) != null;
            return (
              <Box key={g.id} component="button" type="button" onClick={() => { setGame(g.id); setRun((x) => x + 1); setResult(null); }}
                sx={{ flexShrink: 0, textAlign: 'left', display: 'flex', gap: '12px', alignItems: 'center', p: '12px', minHeight: 72, borderRadius: '10px', border: `3px solid ${INK}`, bgcolor: '#fff8e7', color: INK, cursor: 'pointer', boxShadow: `0 4px 0 ${INK}`, fontFamily: FONT }}>
                {numTag(gi + (onEscape ? 2 : 1))}
                <Box sx={{ fontSize: '2rem', lineHeight: 1, flexShrink: 0 }}>{g.emoji}</Box>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography sx={{ fontFamily: FONT, fontWeight: 800, fontSize: '0.98rem' }}>{g.name}{g.duo && <Box component="span" sx={{ ml: '6px', px: '6px', py: '1px', borderRadius: '6px', bgcolor: '#ff6b9d', color: '#fff', fontSize: '0.68rem' }}>둘이</Box>}</Typography>
                  <Typography sx={{ fontFamily: FONT, fontSize: '0.72rem', color: '#6b5a4a', lineHeight: 1.45 }}>{g.desc}</Typography>
                  <Typography sx={{ fontFamily: FONT, fontSize: '0.7rem', color: '#9c6a3c', mt: '2px' }}>
                    {g.id === 'duel' ? (duelDone ? `오늘 기록 ${duelOf(me, today)}개 · ${otherName} ${duelOf(other, today) ?? '아직'}` : `${otherName} 오늘 기록: ${duelOf(other, today) != null ? '있음(먹어 봐야 공개)' : '아직'}`) : `최고 ${bestOf(me, g.id)}점`}
                  </Typography>
                </Box>
              </Box>
            );
          })}
          {Array.from({ length: Math.max(0, SLOTS - GAMES.length - (onEscape ? 1 : 0)) }, (_, i) => (
            <Box key={`q${i}`} aria-label="잠긴 게임" sx={{ flexShrink: 0, display: 'flex', gap: '12px', alignItems: 'center', p: '12px', minHeight: 60, borderRadius: '10px', border: `3px dashed rgba(255,248,231,.35)`, color: 'rgba(255,248,231,.5)', fontFamily: FONT }}>
              {numTag(GAMES.length + (onEscape ? 2 : 1) + i)}
              <Typography sx={{ fontFamily: FONT, fontWeight: 800, fontSize: '1.05rem', letterSpacing: '2px' }}>???</Typography>
            </Box>
          ))}
        </Box>
      )}
      {game && !result && game === 'duel' && duelOf(me, today) != null && (
        <DuelResult me={me} other={other} today={today} meName={meName} otherName={otherName} state={duelState} claimed={me?.duelWin === today} winMsg={winMsg} onClaim={claim} onBack={back} />
      )}
      {game && !result && !(game === 'duel' && duelOf(me, today) != null) && (
        <Box key={`${game}:${run}`} sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
          {game === 'seed' && <SeedGame hamster={hamster} onEnd={(s) => end('seed', s)} />}
          {game === 'run' && <RunGame hamster={hamster} onEnd={(s) => end('run', s)} />}
          {game === 'memory' && <MemoryGame onEnd={(s) => end('memory', s)} />}
          {game === 'duel' && <DuelGame hamster={hamster} onEnd={(s) => end('duel', s)} />}
        </Box>
      )}
      {game && result && (
        <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '10px', textAlign: 'center' }}>
          <Typography sx={{ fontFamily: FONT, fontWeight: 800, fontSize: '1.6rem', color: '#ffe08a', textShadow: `3px 3px 0 ${INK}` }}>{game === 'duel' ? `🥜 ${result.score}개 먹었어요!` : `${result.score}점`}</Typography>
          {result.state === 'saving' && <Typography sx={{ fontFamily: FONT, color: '#cfd8ff' }}>기록하는 중…</Typography>}
          {result.state === 'error' && <Typography sx={{ fontFamily: FONT, color: '#ff9e9e' }}>저장하지 못했어요. 잠시 뒤 다시 해 주세요</Typography>}
          {result.state === 'done' && <Typography sx={{ fontFamily: FONT, color: '#ff9e9e' }}>오늘 대결은 이미 했어요</Typography>}
          {result.state === 'ok' && <>
            {result.newBest && <Typography sx={{ fontFamily: FONT, fontWeight: 800, color: '#ff6b9d', animation: 'arcBlink 0.8s steps(2) infinite' }}>✨ 최고 기록! ✨</Typography>}
            <Typography sx={{ fontFamily: FONT, color: '#fff' }}>{result.coin > 0 ? `🪙 +${result.coin}코인` : result.capped || gameCoinToday(me, today) >= ARCADE.cap ? '오늘 게임 코인은 다 받았어요' : game === 'duel' ? `${ARCADE.duelMin}개 이상 먹으면 참가 코인 1` : `${GAME[game].coinPer}점마다 1코인`}</Typography>
            {game !== 'duel' && <Typography sx={{ fontFamily: FONT, fontSize: '0.8rem', color: '#cfd8ff' }}>최고 {result.best}점</Typography>}
          </>}
          {game === 'duel' && result.state === 'ok' && <DuelResult me={{ ...me, duel: { day: today, score: result.score } }} other={other} today={today} meName={meName} otherName={otherName} state={duelResult({ duel: { day: today, score: result.score } }, other, today)} claimed={me?.duelWin === today} winMsg={winMsg} onClaim={claim} compact />}
          <Box sx={{ display: 'flex', gap: '10px', mt: '8px' }}>
            <Button onClick={back} sx={{ minHeight: 48, px: '18px', borderRadius: '10px', border: `3px solid ${INK}`, bgcolor: '#fff8e7', color: INK, fontFamily: FONT, fontWeight: 800, '&:hover': { bgcolor: '#fff8e7' } }}>목록</Button>
            {game !== 'duel' && result.state !== 'saving' && <Button onClick={() => { setResult(null); setRun((x) => x + 1); }} sx={{ minHeight: 48, px: '18px', borderRadius: '10px', border: `3px solid ${INK}`, bgcolor: '#f5c518', color: INK, fontFamily: FONT, fontWeight: 800, '&:hover': { bgcolor: '#f5c518' } }}>한 판 더</Button>}
          </Box>
        </Box>
      )}
    </Dialog>
  );
}

function DuelResult({ me, other, today, meName, otherName, state, claimed, winMsg, onClaim, onBack, compact = false }) {
  const a = duelOf(me, today), b = duelOf(other, today);
  return (
    <Box sx={{ flex: compact ? 'none' : 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '10px', textAlign: 'center' }}>
      <Box sx={{ display: 'flex', gap: '16px', alignItems: 'flex-end', fontFamily: FONT }}>
        <Box><Typography sx={{ fontFamily: FONT, color: '#cfd8ff', fontSize: '0.8rem' }}>{meName}</Typography><Typography sx={{ fontFamily: FONT, fontWeight: 800, fontSize: '1.8rem', color: '#ffe08a' }}>{a ?? '-'}</Typography></Box>
        <Typography sx={{ fontFamily: FONT, fontWeight: 800, color: '#ff6b9d', pb: '8px' }}>VS</Typography>
        <Box><Typography sx={{ fontFamily: FONT, color: '#cfd8ff', fontSize: '0.8rem' }}>{otherName}</Typography><Typography sx={{ fontFamily: FONT, fontWeight: 800, fontSize: '1.8rem', color: '#ffe08a' }}>{b ?? '?'}</Typography></Box>
      </Box>
      <Typography sx={{ fontFamily: FONT, fontWeight: 800, color: '#fff' }}>
        {state === 'win' ? '🏆 내가 이겼어요!' : state === 'lose' ? `${otherName} 승! 내일 다시 도전해요` : state === 'tie' ? '🤝 비겼어요!' : state === 'wait' ? `${otherName}가 아직 안 먹었어요. 도전장을 보냈어요!` : ''}
      </Typography>
      {state === 'win' && !claimed && !winMsg && <Button onClick={onClaim} sx={{ minHeight: 48, px: '18px', borderRadius: '10px', border: `3px solid ${INK}`, bgcolor: '#f5c518', color: INK, fontFamily: FONT, fontWeight: 800, '&:hover': { bgcolor: '#f5c518' } }}>🏆 승리 보너스 받기</Button>}
      {(winMsg || (state === 'win' && claimed)) && <Typography sx={{ fontFamily: FONT, color: '#ffe08a' }}>{winMsg ?? '승리 보너스를 받았어요'}</Typography>}
      {onBack && <Button onClick={onBack} sx={{ minHeight: 48, px: '18px', borderRadius: '10px', border: `3px solid ${INK}`, bgcolor: '#fff8e7', color: INK, fontFamily: FONT, fontWeight: 800, '&:hover': { bgcolor: '#fff8e7' } }}>목록</Button>}
    </Box>
  );
}
