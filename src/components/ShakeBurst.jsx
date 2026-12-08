import { useEffect, useMemo, useRef } from 'react';
import { startSensor, stopSensor, onShake, shakeQuiet } from '../lib/shakeSensor';
import { IS_LITE_DEVICE } from '../lib/xdPerf';
import { petalSprite, PETAL_TONES } from '../lib/petalSprite';
import { buri1, buri2, buri3, buriHeart, buriSmile, buriPig, buriGirl, buriTongue } from '../lib/buriAssets';

// 흔들기 폭발 연출(2026-12-03) — 폰을 흔들면 화면 위로 한꺼번에 쏟아졌다가 2초 뒤부터 서서히 사라진다.
//  - 크리스마스: 눈(점·결정) + 부리부리 + 🎅 / 벚꽃: 꽃잎 + 부리부리 + 🌸 / 시즌 없음: 💗 + 부리부리
//  - 잔잔한 배경 눈(SnowFall/snowEngine)은 콘텐츠 "뒤"(z 0)라 화면을 덮을 수 없어서, 콘텐츠 "위"에 얇은 canvas를 따로 둔다.
//    이 canvas는 입자가 있을 때만 rAF를 돌고, 없으면 루프가 아예 멈춘다(평소 비용 0). 흔들면 snowEngine 소용돌이도 같이 일어난다.
//  - 상한: 입자 최대 300(저사양 150), 넘치면 가장 오래된 것부터 치운다. 이미지는 72px 스프라이트로 미리 줄여 그린다.
//  - 탭이 숨겨지면 정지, OS "동작 줄이기"면 연출 생략 + 센서도 안 켠다, pointer-events:none(탭바·버튼 터치 그대로).
//  - 흔들기 센서 시작/정지도 여기서 맡는다(모든 테마에서 마운트되므로).
const MAX = IS_LITE_DEVICE ? 150 : 300;
const PER_SHAKE = IS_LITE_DEVICE ? 70 : 140;
const COOLDOWN = 0.3;        // 흔드는 동안 감지기는 0.14초마다 이벤트를 내므로 짧게 묶는다
const HOLD = 2.0, FADE = 1.2; // 2초 유지 후 1.2초 페이드아웃
const BURI = [buri1, buri2, buri3, buriHeart, buriSmile, buriPig, buriGirl, buriTongue];
const EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';

const rnd = Math.random;
const smooth = (x) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };

function snowDot(size, dpr, day) {
  const D = Math.ceil(size * dpr) + 2, c = D / 2, cv = document.createElement('canvas'); cv.width = cv.height = D; const g = cv.getContext('2d');
  const gr = g.createRadialGradient(c * 0.9, c * 0.85, 0, c, c, c);
  if (day) { gr.addColorStop(0, '#fff'); gr.addColorStop(0.45, 'rgba(220,236,250,0.98)'); gr.addColorStop(0.8, 'rgba(130,176,218,0.9)'); gr.addColorStop(1, 'rgba(120,168,214,0)'); }
  else { gr.addColorStop(0, '#fff'); gr.addColorStop(0.5, 'rgba(255,255,255,0.92)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); }
  g.fillStyle = gr; g.beginPath(); g.arc(c, c, c, 0, 6.2832); g.fill(); return cv;
}
function snowCrystal(size, dpr, day) {
  const D = Math.ceil(size * dpr) + 2, c = D / 2, cv = document.createElement('canvas'); cv.width = cv.height = D; const g = cv.getContext('2d');
  g.translate(c, c); g.lineCap = 'round';
  const arms = (col, w) => { g.strokeStyle = col; g.lineWidth = w; for (let k = 0; k < 6; k++) { g.save(); g.rotate(k * Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -c * 0.92); g.moveTo(0, -c * 0.5); g.lineTo(c * 0.28, -c * 0.74); g.moveTo(0, -c * 0.5); g.lineTo(-c * 0.28, -c * 0.74); g.stroke(); g.restore(); } };
  if (day) arms('rgba(104,156,206,0.95)', Math.max(2, c * 0.26));
  arms('rgba(255,255,255,0.98)', Math.max(1, c * (day ? 0.11 : 0.14))); return cv;
}
function emojiSprite(ch, size, dpr) {
  const D = Math.ceil(size * dpr * 1.25), cv = document.createElement('canvas'); cv.width = cv.height = D; const g = cv.getContext('2d');
  g.font = `${Math.round(size * dpr)}px ${EMOJI_FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, D / 2, D / 2 + size * dpr * 0.06); return cv;
}
function imageSprite(img, maxCss, dpr) {
  const k = (maxCss * dpr) / Math.max(img.naturalWidth, img.naturalHeight), cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.round(img.naturalWidth * k)); cv.height = Math.max(1, Math.round(img.naturalHeight * k));
  cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); return cv;
}

export default function ShakeBurst({ season = 'none' }) {
  const canvasRef = useRef(null);
  const seasonRef = useRef(season);
  useEffect(() => { seasonRef.current = season; }, [season]);
  const reduce = useMemo(() => typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);

  useEffect(() => {
    if (reduce) return undefined;
    const canvas = canvasRef.current; if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    let W = 1, H = 1, dpr = 1, raf = 0, last = 0, lastShake = -9, ps = [];
    const S = { key: '', dots: [], crystals: [], petals: [], santa: null, blossom: null, heart: null, buri: [] };
    const imgs = BURI.map((src) => { const im = new Image(); im.decoding = 'async'; im.src = src; return im; });   // 미리 로드(합계 ~70KB webp)
    const isDay = () => document.documentElement.getAttribute('data-theme') !== 'dark';

    const layout = () => {
      W = window.innerWidth; H = window.innerHeight; dpr = Math.min(window.devicePixelRatio || 1, IS_LITE_DEVICE ? 1.5 : 2);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    };
    const sprites = () => {
      const day = isDay(), key = `${dpr}|${day}`;
      if (S.key !== key) {
        S.key = key;
        S.dots = [5, 8, 11].map((s) => snowDot(s, dpr, day));
        S.crystals = [14, 18].map((s) => snowCrystal(s, dpr, day));
        S.petals = PETAL_TONES.map(([a, b], i) => petalSprite(15 + i * 2, a, b, dpr));
        S.santa = emojiSprite('🎅', 44, dpr); S.blossom = emojiSprite('🌸', 34, dpr); S.heart = emojiSprite('💗', 30, dpr);
        S.buri = [];
      }
      if (S.buri.length < imgs.length) S.buri = imgs.filter((im) => im.complete && im.naturalWidth).map((im) => imageSprite(im, 72, dpr));
      return S;
    };

    const spawn = (s, dx) => {
      const sp = sprites(), theme = seasonRef.current, now = performance.now() / 1000;
      const n = Math.round(PER_SHAKE * (0.55 + 0.45 * s) * (now - lastShake < 1 ? 0.6 : 1));   // 계속 흔들 땐 조금씩 보충
      lastShake = now;
      for (let k = 0; k < n; k++) {
        const r = rnd();
        let p;
        if (r < 0.2 && sp.buri.length) {
          const spr = sp.buri[(rnd() * sp.buri.length) | 0], size = 40 + rnd() * 30;
          p = { spr, w: size * spr.width / Math.max(spr.width, spr.height), h: size * spr.height / Math.max(spr.width, spr.height), g: 520, drag: 0.9, vr: (rnd() - 0.5) * 5, amp: 30, flip: false };
        } else if (r < 0.28) {
          const spr = theme === 'christmas' ? sp.santa : theme === 'sakura' ? sp.blossom : sp.heart, size = (theme === 'christmas' ? 38 : 28) + rnd() * 14;
          p = { spr, w: size, h: size, g: 460, drag: 1.0, vr: (rnd() - 0.5) * 4, amp: 26, flip: false };
        } else if (theme === 'sakura') {
          const spr = sp.petals[(rnd() * sp.petals.length) | 0], size = 13 + rnd() * 9;
          p = { spr, w: size, h: size, g: 170, drag: 2.2, vr: (rnd() - 0.5) * 6, amp: 46, flip: true };
        } else if (theme === 'christmas') {
          const cry = rnd() < 0.3, spr = cry ? sp.crystals[(rnd() * 2) | 0] : sp.dots[(rnd() * 3) | 0], size = cry ? 12 + rnd() * 8 : 4 + rnd() * 8;
          p = { spr, w: size, h: size, g: 240, drag: 1.7, vr: cry ? (rnd() - 0.5) * 3 : 0, amp: 36, flip: false };
        } else {
          const spr = sp.heart, size = 14 + rnd() * 12;
          p = { spr, w: size, h: size, g: 260, drag: 1.6, vr: (rnd() - 0.5) * 3, amp: 34, flip: false };
        }
        const fromTop = rnd() < 0.62;   // 62%는 위에서 쏟아지고, 38%는 화면 곳곳에서 바로 터져 흩날린다
        p.x = rnd() * W; p.y = fromTop ? -p.h - rnd() * H * 0.5 : rnd() * H * 0.85;
        const ang = rnd() * 6.2832, mag = (fromTop ? 120 : 380 + rnd() * 420) * (0.6 + 0.4 * s);
        p.vx = Math.cos(ang) * mag * (fromTop ? 0.6 : 1) + dx * 260;
        p.vy = fromTop ? 260 + rnd() * 360 : Math.sin(ang) * mag - 160;
        p.rot = rnd() * 6.2832; p.ph = rnd() * 6.2832; p.fr = 1.2 + rnd() * 1.6; p.fp = rnd() * 6.2832;
        p.fadeAt = now + HOLD + rnd() * 0.35; p.a = 1;
        ps.push(p);
      }
      if (ps.length > MAX) ps.splice(0, ps.length - MAX);   // 상한: 가장 오래된 것부터
      if (!raf && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); }
    };

    const frame = (tms) => {
      raf = 0;
      const dt = Math.min((tms - last) / 1000, 0.05); last = tms;
      const now = tms / 1000, day = isDay();
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
      let w = 0;
      for (let i = 0; i < ps.length; i++) {
        const p = ps[i];
        const kd = Math.exp(-p.drag * dt);
        p.vx *= kd; p.vy = p.vy * kd + p.g * dt;
        p.ph += p.fr * dt;
        p.x += (p.vx + Math.sin(p.ph * 6.2832 * 0.35 + p.fp) * p.amp) * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
        const fading = now > p.fadeAt;
        if (p.y > H + p.h) {
          if (fading) continue;                                   // 사라지는 중엔 바닥으로 빠지면 끝
          p.y = -p.h - rnd() * 40; p.x = rnd() * W; p.vy = 160 + rnd() * 200;   // 유지 시간 동안엔 위에서 다시 쏟아진다
        }
        if (p.x < -60) p.x += W + 120; else if (p.x > W + 60) p.x -= W + 120;
        p.a = fading ? 1 - smooth((now - p.fadeAt) / FADE) : Math.min(1, p.a + dt * 6);
        if (p.a <= 0.003) continue;
        ps[w++] = p;
        ctx.globalAlpha = p.a * (day ? 1 : 0.92);
        const c = Math.cos(p.rot), sn = Math.sin(p.rot), fx = p.flip ? Math.cos(p.ph * 4 + p.fp) : 1, k = dpr;
        ctx.setTransform(c * k * fx, sn * k * fx, -sn * k, c * k, p.x * dpr, p.y * dpr);
        ctx.drawImage(p.spr, -p.w / 2, -p.h / 2, p.w, p.h);
      }
      ps.length = w;
      ctx.globalAlpha = 1;
      if (ps.length) raf = requestAnimationFrame(frame);
      else { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); }
    };

    const onVis = () => {
      if (document.hidden) { if (raf) cancelAnimationFrame(raf); raf = 0; }
      else if (ps.length && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    };
    const onResize = () => layout();
    layout();
    const offShake = onShake(({ dx, s }) => {
      if (shakeQuiet()) return;
      const now = performance.now() / 1000; if (now - lastShake < COOLDOWN) return;
      spawn(s, dx || 0);
    });
    if (import.meta.env.DEV) window.__shakeBurst = (s = 1) => spawn(s, 0);   // 개발 서버 검증용(배포 번들엔 없음)
    startSensor();                     // 권한 창은 여기서 띄우지 않는다(더보기 › 설정의 📳 버튼에서만)
    document.addEventListener('visibilitychange', onVis); window.addEventListener('resize', onResize);
    return () => {
      offShake(); stopSensor(); if (raf) cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', onVis); window.removeEventListener('resize', onResize);
      if (import.meta.env.DEV) delete window.__shakeBurst;
    };
  }, [reduce]);

  if (reduce) return null;
  return (
    <div aria-hidden="true" className="snow-wrap" style={{ zIndex: 2000 }}>
      <canvas ref={canvasRef} className="snow-canvas" />
    </div>
  );
}
