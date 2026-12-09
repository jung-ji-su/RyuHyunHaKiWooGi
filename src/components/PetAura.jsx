// 햄찌 카드 오라(2026-12-09 개편) — 예전 점선 궤도 링·점 버스트를 없애고:
//  ① 별·하트·해바라기씨·반짝이가 보이지 않는 타원 궤도를 돈다(앞쪽은 크고 선명, 뒤쪽은 작고 흐리게 — 뒤쪽은 햄찌 뒤 캔버스에, 앞쪽은 햄찌 앞 캔버스에)
//  ② 발밑 부드러운 타원 그림자 + 몸 뒤 빛 번짐(지수 초록, 현하 분홍)
//  ④ 입자마다 깜빡임 주기·위상이 다르고, 궤도 속도는 빨라졌다 느려졌다(완급)
// 캔버스 2장(뒤/앞)에 한 루프로 그린다. 30fps, 탭이 숨겨지거나 화면 밖이면 멈춤, 움직임 줄이기면 한 장면만 그린다.
// 위치·크기는 px(transform 없음 — iOS에서 transform이 빠지던 전례).
import { useEffect, useRef } from 'react';
import { Box } from '@mui/material';

const GLOW = { 지수: '#3DDC84', 현하: '#FF6FAE' };
const W = 210, H = 180, CX = W / 2, CY = H / 2 + 4;   // 캔버스 크기(px)와 궤도 중심(햄찌 몸 가운데)

// 단계(1~5)별: 입자 수·궤도 반지름·기본 속도
const TIER = [null, { n: 8, rx: 66, ry: 22, w: 0.95 }, { n: 10, rx: 70, ry: 24, w: 1.05 }, { n: 12, rx: 74, ry: 26, w: 1.15 }, { n: 14, rx: 78, ry: 28, w: 1.25 }, { n: 16, rx: 84, ry: 30, w: 1.4 }];

// 그림 조각(벡터) — 크기 s 기준
function star(c, s, fill) {
  c.beginPath();
  for (let i = 0; i < 10; i++) { const r = i % 2 ? s * 0.45 : s, a = -Math.PI / 2 + (i * Math.PI) / 5; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  c.closePath(); c.fillStyle = fill; c.fill();
  c.lineWidth = Math.max(1, s * 0.16); c.strokeStyle = 'rgba(255,255,255,0.9)'; c.stroke();
}
function heart(c, s, fill) {
  c.beginPath(); c.moveTo(0, s * 0.85);
  c.bezierCurveTo(-s * 1.3, -s * 0.05, -s * 0.6, -s * 1.05, 0, -s * 0.35);
  c.bezierCurveTo(s * 0.6, -s * 1.05, s * 1.3, -s * 0.05, 0, s * 0.85);
  c.fillStyle = fill; c.fill(); c.lineWidth = Math.max(1, s * 0.14); c.strokeStyle = 'rgba(255,255,255,0.85)'; c.stroke();
}
function seed(c, s) {   // 해바라기씨: 검은 물방울 + 흰 줄무늬
  c.beginPath(); c.moveTo(0, -s); c.quadraticCurveTo(s * 0.75, 0, 0, s); c.quadraticCurveTo(-s * 0.75, 0, 0, -s);
  c.fillStyle = '#3b3530'; c.fill(); c.lineWidth = Math.max(1, s * 0.12); c.strokeStyle = '#fffbe8'; c.stroke();
  c.beginPath(); c.moveTo(0, -s * 0.7); c.lineTo(0, s * 0.7); c.strokeStyle = 'rgba(255,251,232,0.85)'; c.lineWidth = Math.max(0.8, s * 0.14); c.stroke();
}
function twinkle(c, s, fill) {   // 4갈래 반짝이
  c.beginPath(); c.moveTo(0, -s); c.quadraticCurveTo(0, 0, s, 0); c.quadraticCurveTo(0, 0, 0, s); c.quadraticCurveTo(0, 0, -s, 0); c.quadraticCurveTo(0, 0, 0, -s);
  c.fillStyle = fill; c.fill();
}

const RAINBOW = ['#FF5E7E', '#FFB13B', '#FFE14D', '#5BE08A', '#4DB2FF', '#A77BFF'];
// 입자 목록(결정적 — 매 렌더 같은 배치)
function makeParts(tier, glow, legendary) {
  const t = TIER[tier], out = [];
  for (let i = 0; i < t.n; i++) {
    const k = i % 4;   // 별 · 하트 · 씨앗 · 반짝이 순서로 섞기
    const kind = ['star', 'heart', 'seed', 'twinkle'][k];
    const fill = legendary ? RAINBOW[i % RAINBOW.length] : kind === 'star' ? '#FFD23F' : kind === 'heart' ? (i % 8 < 4 ? glow : '#FF7FA8') : '#FFF3A8';   // 반짝이는 연노랑(흰 카드 위에서도 보이게, 빛 번짐은 아래 shadowColor)
    out.push({
      kind, fill,
      a0: (i / t.n) * Math.PI * 2 + (i % 3) * 0.21,          // 시작 각도
      size: kind === 'seed' ? 8.5 : kind === 'twinkle' ? 11 : 11.5,
      tw: 1.6 + ((i * 37) % 17) / 10,                       // 깜빡임 주기(초) 1.6~3.2
      tp: (i * 1.7) % (Math.PI * 2),                        // 깜빡임 위상
      lane: ((i * 53) % 7 - 3) / 3 * 6,                     // 궤도 높이 차(±6px) — 한 줄로 늘어서지 않게
      bob: 0.6 + ((i * 29) % 10) / 10,                      // 위아래 둥실 속도
      spin: ((i % 2) ? 1 : -1) * (0.4 + (i % 5) * 0.15),    // 자기 회전
    });
  }
  return { ...t, parts: out };
}

export default function PetAura({ stageIndex, user, color, level, nextColor }) {
  const backRef = useRef(null), frontRef = useRef(null), boxRef = useRef(null);
  const tier = Math.min(Math.max(stageIndex, 0), 5), legendary = stageIndex === 5;
  const glow = GLOW[user] ?? color;
  const near = !legendary && level >= 9 && !!nextColor;   // 진화 임박: 다음 단계 색을 빛에 섞어 예고

  useEffect(() => {
    if (tier < 1) return undefined;
    const cvs = [backRef.current, frontRef.current]; if (cvs.some((c) => !c)) return undefined;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const ctx = cvs.map((c) => { c.width = W * dpr; c.height = H * dpr; const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); return x; });
    const cfg = makeParts(tier, glow, legendary);
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let raf = 0, last = 0, visible = true, onScreen = true; const t0 = performance.now();

    const draw = (ms) => {
      const t = (ms - t0) / 1000;
      ctx.forEach((c) => c.clearRect(0, 0, W, H));
      // 궤도 각속도에 완급: 기본 속도 × (1 ± 0.45) 로 천천히 출렁인다 → 각도 = 적분값
      const phase = cfg.w * 0.55 * t + 0.45 * Math.sin(t * 0.6) / 0.6 * cfg.w * 0.55;
      for (const p of cfg.parts) {
        const a = p.a0 + phase;
        const depth = Math.sin(a);                       // +1 = 앞(아래쪽), −1 = 뒤(위쪽)
        const x = CX + Math.cos(a) * cfg.rx;
        const y = CY + depth * cfg.ry + p.lane + Math.sin(t * p.bob * 2 + p.tp) * 3;
        const near01 = (depth + 1) / 2;
        const sc = 0.5 + 0.75 * near01;                   // 뒤 0.5배 → 앞 1.25배
        const tw = 0.55 + 0.45 * Math.sin((t / p.tw) * Math.PI * 2 + p.tp);   // 깜빡임
        const alphaV = (0.45 + 0.55 * near01) * (p.kind === 'twinkle' ? tw : 0.65 + 0.35 * tw);
        const c = ctx[depth >= 0 ? 1 : 0];
        c.save(); c.translate(x, y); c.rotate(p.kind === 'heart' || p.kind === 'seed' ? Math.sin(t * p.spin) * 0.35 : t * p.spin);
        c.globalAlpha = alphaV;
        const s = p.size * sc * (p.kind === 'twinkle' ? 0.7 + 0.5 * tw : 1);
        c.shadowColor = p.kind === 'seed' ? 'rgba(255,220,120,0.95)' : p.kind === 'twinkle' ? '#FFB800' : p.fill; c.shadowBlur = 12 * sc;   // 은은한 빛
        if (p.kind === 'star') star(c, s, p.fill); else if (p.kind === 'heart') heart(c, s, p.fill); else if (p.kind === 'seed') seed(c, s); else twinkle(c, s, p.fill);
        c.restore();
      }
      // 반짝 터지는 큰 별빛 — 몸 둘레 아무 데서나 번갈아(3개가 엇갈린 주기), 눈에 띄게
      for (let k = 0; k < 3; k++) {
        const per = 1.5 + k * 0.35, off = k * 0.55, cyc = Math.floor((t + off) / per), pr = ((t + off) % per) / 0.55;
        if (pr >= 1) continue;
        const h = Math.sin((cyc * 12.9898 + k * 78.233) * 43758.5453) * 0.5 + 0.5, h2 = Math.sin((cyc * 39.346 + k * 11.135) * 24634.6345) * 0.5 + 0.5;
        const a = h * Math.PI * 2, r = 0.55 + 0.5 * h2;
        const c = ctx[Math.sin(a) >= 0 ? 1 : 0];
        c.save(); c.translate(CX + Math.cos(a) * cfg.rx * r, CY + Math.sin(a) * cfg.ry * 2.2 * r - 10);
        c.rotate(pr * 0.8); c.globalAlpha = Math.sin(pr * Math.PI);
        c.shadowColor = legendary ? RAINBOW[cyc % RAINBOW.length] : glow; c.shadowBlur = 14;
        twinkle(c, 6 + 12 * Math.sin(pr * Math.PI), '#FFFFFF');
        c.restore();
      }
    };
    const loop = (ms) => { raf = 0; if (!visible || !onScreen) return; if (ms - last >= 33) { last = ms; draw(ms); } raf = requestAnimationFrame(loop); };
    const kick = () => { if (!raf && visible && onScreen && !reduce) raf = requestAnimationFrame(loop); };
    draw(t0 + 1200);
    const onVis = () => { visible = document.visibilityState !== 'hidden'; kick(); };
    document.addEventListener('visibilitychange', onVis);
    const io = typeof IntersectionObserver !== 'undefined' && boxRef.current ? new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; kick(); }) : null;
    io?.observe(boxRef.current);
    kick();
    return () => { cancelAnimationFrame(raf); raf = 0; document.removeEventListener('visibilitychange', onVis); io?.disconnect(); };
  }, [tier, glow, legendary]);

  if (tier < 1) return null;   // 알 단계는 EggWithCracks가 자체 효과를 그린다
  const glowStrong = [0, 0.75, 0.8, 0.85, 0.92, 1][tier];
  const cvStyle = { position: 'absolute', left: '50%', top: '50%', width: W, height: H, marginLeft: -W / 2, marginTop: -H / 2, pointerEvents: 'none' };
  return (
    <>
      {/* 뒤쪽 층: 빛 번짐 + 발밑 그림자 + 뒤쪽 입자 (햄찌 그림 뒤) */}
      <Box ref={boxRef} aria-hidden="true" sx={{ position: 'absolute', inset: 0, zIndex: 0, pointerEvents: 'none' }}>
        <Box sx={{
          position: 'absolute', left: '50%', top: '50%', width: 150, height: 150, ml: '-75px', mt: '-79px', borderRadius: '50%',
          background: near
            ? `radial-gradient(circle, ${nextColor}dd 0%, ${glow}99 38%, ${glow}33 60%, transparent 72%)`
            : legendary
              ? `radial-gradient(circle, #fff6c8 0%, ${glow}aa 34%, #c69bff55 58%, transparent 72%)`
              : `radial-gradient(circle, #ffffffcc 0%, ${glow}b0 30%, ${glow}40 56%, transparent 72%)`,
          opacity: glowStrong, filter: 'blur(6px)',
          animation: 'petGlow 3.2s ease-in-out infinite',
          '@keyframes petGlow': { '0%, 100%': { opacity: glowStrong * 0.7 }, '50%': { opacity: glowStrong } },
          '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
        }} />
        <Box sx={{
          position: 'absolute', left: '50%', bottom: -6, width: 74, height: 14, ml: '-37px', borderRadius: '50%',
          background: 'radial-gradient(ellipse at center, rgba(20,16,30,0.42) 0%, rgba(20,16,30,0.18) 55%, transparent 75%)',
          filter: 'blur(1.5px)',
        }} />
        <canvas ref={backRef} style={cvStyle} />
      </Box>
      {/* 앞쪽 층: 앞쪽 입자 (햄찌 그림 위) */}
      <canvas ref={frontRef} aria-hidden="true" style={{ ...cvStyle, zIndex: 2 }} />
    </>
  );
}
