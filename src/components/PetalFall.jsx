import { useEffect, useMemo, useRef } from 'react';
import { IS_LITE_DEVICE } from '../lib/xdPerf';

// 벚꽃 꽃잎 날림(2026-12-03) — 시즌 테마가 sakura일 때만 App이 렌더한다. canvas 2D 한 장.
// snowEngine(눈)은 "흔들면 터지는 스노우볼"용(입자 수천 개·소용돌이 장·흔들기 센서)이라 꽃잎에는 과해서 재사용하지 않고,
// 같은 가드레일만 따랐다: 저사양이면 꽃잎 절반 + DPR 상한 1.5, 30fps, 탭이 안 보이면 정지, OS "동작 줄이기"면 아예 안 그림,
// 전부 pointer-events:none(터치 방해 없음). 꽃잎은 미리 그려 둔 스프라이트 4종을 회전·뒤집기(가로 축소)로 팔랑이게 그린다.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function petalSprite(size, fill, edge, dpr) {
  const c = document.createElement('canvas');
  const s = Math.ceil(size * dpr * 1.2);
  c.width = s; c.height = s;
  const g = c.getContext('2d');
  g.translate(s / 2, s / 2); g.scale(dpr * size / 24, dpr * size / 24);
  // 끝이 살짝 갈라진 벚꽃잎(위가 갈라진 끝, 아래가 꽃자루 쪽)
  g.beginPath();
  g.moveTo(0, 10);
  g.bezierCurveTo(-8, 4, -8.5, -6, -3.2, -10);
  g.lineTo(0, -7.4);
  g.lineTo(3.2, -10);
  g.bezierCurveTo(8.5, -6, 8, 4, 0, 10);
  g.closePath();
  const grad = g.createLinearGradient(0, -10, 0, 10);
  grad.addColorStop(0, fill); grad.addColorStop(1, edge);
  g.fillStyle = grad; g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 0.8;
  g.beginPath(); g.moveTo(0, 7); g.lineTo(0, -5); g.stroke();
  return c;
}

export default function PetalFall({ lifted = false }) {
  const canvasRef = useRef(null);
  const reduce = useMemo(() => typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);

  useEffect(() => {
    if (reduce) return undefined;
    const canvas = canvasRef.current; if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    let W = 1, H = 1, dpr = 1, sprites = [], petals = [], raf = 0, running = false, last = 0, acc = 0, rz = 0;
    const isDark = () => document.documentElement.getAttribute('data-theme') === 'dark';

    const layout = () => {
      W = window.innerWidth; H = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, IS_LITE_DEVICE ? 1.5 : 2);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      const tones = [['#FFE3EC', '#F7A8C2'], ['#FFD0DF', '#EE8DAE'], ['#FFF0F5', '#F5B8CC'], ['#FFDDE8', '#E995B4']];
      sprites = tones.map(([a, b], i) => petalSprite(10 + i * 1.5, a, b, dpr));
      const n = Math.round(clamp(W * H / (400 * 860), 0.7, 2) * (IS_LITE_DEVICE ? 11 : 22));
      const rnd = Math.random;
      petals = Array.from({ length: n }, () => ({
        x: rnd() * W, y: rnd() * H, s: 0.7 + rnd() * 0.6, sp: sprites[(rnd() * sprites.length) | 0],
        vy: 22 + rnd() * 24, amp: 18 + rnd() * 26, fr: 0.25 + rnd() * 0.35, ph: rnd() * 6.28,
        rot: rnd() * 6.28, vr: (rnd() - 0.5) * 1.6, flip: rnd() * 6.28, vf: 1.2 + rnd() * 1.8, a: 0.55 + rnd() * 0.35,
      }));
    };

    const step = (dt, t) => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const dim = isDark() ? 0.72 : 1;
      for (const p of petals) {
        p.y += p.vy * dt; p.x += (8 + Math.sin(t * 0.3) * 6) * dt;   // 아주 약한 오른쪽 바람
        p.rot += p.vr * dt; p.flip += p.vf * dt;
        if (p.y > H + 20) { p.y = -20; p.x = Math.random() * W; }
        if (p.x > W + 20) p.x = -20;
        const x = p.x + Math.sin(t * p.fr * 6.28 + p.ph) * p.amp;
        const sx = Math.cos(p.flip);                    // 팔랑임: 가로로 뒤집히는 느낌(캔버스 내부 변환)
        ctx.globalAlpha = p.a * dim * (0.65 + 0.35 * Math.abs(sx));
        const c = Math.cos(p.rot), s = Math.sin(p.rot), k = p.s * dpr;
        ctx.setTransform(c * k * sx, s * k * sx, -s * k, c * k, x * dpr, p.y * dpr);
        const sp = p.sp; ctx.drawImage(sp, -sp.width / (2 * dpr), -sp.height / (2 * dpr), sp.width / dpr, sp.height / dpr);
      }
      ctx.globalAlpha = 1;
    };

    const frame = (tms) => {
      raf = 0; if (!running) return;
      const dt = Math.min((tms - last) / 1000, 0.1);
      acc += dt; last = tms;
      if (acc >= 1 / 31) { step(acc, tms / 1000); acc = 0; }   // 30fps면 충분
      raf = requestAnimationFrame(frame);
    };
    const start = () => { if (running) return; running = true; last = performance.now(); raf = requestAnimationFrame(frame); };
    const stop = () => { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; };
    const onVis = () => { if (document.hidden) stop(); else start(); };
    const onResize = () => { clearTimeout(rz); rz = setTimeout(layout, 150); };
    layout();
    document.addEventListener('visibilitychange', onVis); window.addEventListener('resize', onResize);
    if (!document.hidden) start();
    return () => { stop(); clearTimeout(rz); document.removeEventListener('visibilitychange', onVis); window.removeEventListener('resize', onResize); };
  }, [reduce]);

  if (reduce) return null;
  return (
    <div aria-hidden="true" className="snow-wrap" style={{ zIndex: lifted ? 1 : 0 }}>
      <canvas ref={canvasRef} className="snow-canvas" />
    </div>
  );
}
