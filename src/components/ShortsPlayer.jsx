import { useState, useEffect, useRef, useCallback } from 'react';
import { Box, Typography } from '@mui/material';
import { keyframes } from '@mui/material/styles';
import { transitionFor, TR_SEC } from '../lib/shortsFx';
import { styleOf } from '../lib/shortStyles';
import { CyScene, TrailerScene, NewsScene, BuriScene, PolaroidScene } from './ShortsScenes';

// 우리 숏폼 재생기 — 노래(30초 미리듣기) + 사진 목록 + 스타일로 앱 안에서만 재생한다(저장·내보내기 없음).
//  스타일: basic(기본 줌·페이드) / jungti(중티: 0.7초 컷, 번쩍임·글리치·스티커·네온) / emo(감성: 느린 블러 전환, 필름 노이즈, 빛 번짐).
//  - 사진 넘김은 오디오 시계(currentTime)를 따라간다.
//  - transform은 애니메이션(장식)에만 쓴다. 사진 크기는 inset 0 + object-fit cover라 transform이 빠져도 꽉 찬다.
//  - iOS는 탭 안에서 동기로 play()해야 소리가 난다 → Audio 생성과 play를 탭 핸들러 안에서 바로.

const FALLBACK_SEC = 30;
const JT_CUT = 0.7;

// ── 기본 ────────────────────────────────────────────────
const KB = [
  keyframes`from { transform: scale(1) translate(0,0) } to { transform: scale(1.14) translate(-2%,-2%) }`,
  keyframes`from { transform: scale(1.14) translate(2%,1%) } to { transform: scale(1) translate(0,0) }`,
  keyframes`from { transform: scale(1.04) translate(-2%,2%) } to { transform: scale(1.16) translate(2%,-1%) }`,
  keyframes`from { transform: scale(1.16) translate(0,-2%) } to { transform: scale(1.04) translate(0,2%) }`,
];

// ── 중티 ────────────────────────────────────────────────
const jtDrift = keyframes`from { transform: scale(1.02) } to { transform: scale(1.12) }`;
const jtFlash = keyframes`from { opacity: .9 } to { opacity: 0 }`;
const jtSliceA = keyframes`0% { transform: translateX(-9%) } 40% { transform: translateX(7%) } 70% { transform: translateX(-4%) } 100% { transform: none; opacity: 0 }`;
const jtSliceB = keyframes`0% { transform: translateX(10%) } 40% { transform: translateX(-6%) } 70% { transform: translateX(3%) } 100% { transform: none; opacity: 0 }`;
const jtPop = keyframes`0% { transform: translate(-50%,-50%) scale(0) rotate(var(--r)) } 30% { transform: translate(-50%,-50%) scale(1.35) rotate(var(--r)) } 50% { transform: translate(-50%,-50%) scale(.95) rotate(var(--r)) } 85% { opacity: 1 } 100% { transform: translate(-50%,-50%) scale(1.05) rotate(var(--r)); opacity: 0 }`;
const jtBurst = keyframes`from { transform: translate(-50%,-50%) scale(.4); opacity: 1 } to { transform: translate(calc(-50% + var(--dx)), calc(-50% + var(--dy))) scale(1.5); opacity: 0 }`;
const jtNeon = keyframes`0% { box-shadow: inset 0 0 0 3px #ff2d8a, inset 0 0 24px #ff2d8a } 33% { box-shadow: inset 0 0 0 3px #2de2ff, inset 0 0 24px #2de2ff } 66% { box-shadow: inset 0 0 0 3px #ffe62d, inset 0 0 24px #ffe62d } 100% { box-shadow: inset 0 0 0 3px #ff2d8a, inset 0 0 24px #ff2d8a }`;
const jtHeart = keyframes`0%,100% { transform: scale(1) } 50% { transform: scale(1.25) }`;
// 가사 연동은 안 한다: 미리듣기 30초가 노래의 어느 구간인지 API가 알려주지 않아 가사 타이밍을 맞출 수 없다(2026-12-07 사용자 요청 검토).
const STICKERS = ['사랑해', '미쳤다', '심쿵', '레전드', '최고야', '귀여워', '완벽해', '찐사랑', '너무 좋아', '내꺼야'];
const BURST = ['💖', '✨', '🔥', '💕', '⭐', '💥'];

// ── 감성 ────────────────────────────────────────────────
const emoLeak = keyframes`0% { transform: translate(-30%,-20%) scale(1); opacity: .25 } 50% { opacity: .6 } 100% { transform: translate(30%,25%) scale(1.3); opacity: .3 }`;
const emoGrain = keyframes`0% { background-position: 0 0 } 25% { background-position: -40px 30px } 50% { background-position: 30px -50px } 75% { background-position: -60px -20px } 100% { background-position: 0 0 }`;
const emoDust = keyframes`from { transform: translateY(0); opacity: 0 } 15% { opacity: .8 } 85% { opacity: .6 } to { transform: translateY(-120%); opacity: 0 }`;
const emoLine = keyframes`0% { opacity: 0; transform: translateY(6px) } 20%, 75% { opacity: 1; transform: none } 100% { opacity: 0 }`;
const EMO_LINES = ['그날의 우리', '기억나?', '여전히 너야', '천천히, 오래', '이 계절의 너', '또 보고 싶다', '우리였던 순간'];
const GRAIN = "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";
const DUST = Array.from({ length: 14 }, (_, i) => ({ left: (i * 37 + 11) % 100, top: 55 + ((i * 23) % 45), size: 2 + (i % 3), dur: 7 + (i % 5) * 1.6, delay: -((i * 1.3) % 9) }));

const IMG = { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', display: 'block' };
const LAYER = { position: 'absolute', inset: 0, pointerEvents: 'none' };
const ymd = (d) => `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;

export default function ShortsPlayer({ song, pics, style = 'basic', dateLabel }) {
  const [state, setState] = useState('idle');      // idle | playing | paused | ended
  const [t, setT] = useState(0);
  const [dur, setDur] = useState(FALLBACK_SEC);
  const [err, setErr] = useState('');
  const audioRef = useRef(null);

  const stopAudio = useCallback(() => {
    const a = audioRef.current;
    if (a) { a.onended = null; a.onerror = null; a.onloadedmetadata = null; a.pause(); a.removeAttribute('src'); a.load(); }
    audioRef.current = null;
  }, []);
  useEffect(() => stopAudio, [stopAudio]);

  useEffect(() => {
    if (state !== 'playing') return undefined;
    const id = setInterval(() => { const a = audioRef.current; if (a) setT(a.currentTime || 0); }, style === 'jungti' ? 50 : 120);
    return () => clearInterval(id);
  }, [state, style]);

  useEffect(() => {
    const onVis = () => { if (document.hidden && audioRef.current && state === 'playing') { audioRef.current.pause(); setState('paused'); } };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [state]);

  // 미리 받아 두기
  useEffect(() => { pics.forEach((u) => { const im = new Image(); im.decoding = 'async'; im.src = u; }); }, [pics]);

  const play = () => {
    let a = audioRef.current;
    if (!a || state === 'ended') {
      stopAudio();
      a = new Audio(song.preview);
      a.preload = 'auto';
      a.onloadedmetadata = () => { if (Number.isFinite(a.duration) && a.duration > 3) setDur(a.duration); };
      a.onended = () => { setT(a.duration || FALLBACK_SEC); setState('ended'); };
      a.onerror = () => { setErr('이 노래는 지금 재생이 안 돼요.'); setState('idle'); };
      audioRef.current = a;
      setT(0);
    }
    setErr('');
    const pr = a.play();
    setState('playing');
    if (pr?.catch) pr.catch((e) => { console.error('숏폼 재생 오류:', e); setErr('재생을 시작하지 못했어요. 한 번 더 눌러 주세요.'); setState('paused'); });
  };
  const pause = () => { audioRef.current?.pause(); setState('paused'); };

  const n = pics.length;
  const started = state !== 'idle' || t > 0;
  const progress = Math.min(1, t / dur);
  const per = n ? dur / n : dur;
  const idx = n ? Math.min(n - 1, Math.floor(t / per)) : 0;
  const cut = Math.floor(t / JT_CUT);
  const paused = state !== 'playing';

  return (
    <Box>
      <Box
        onClick={() => (state === 'playing' ? pause() : play())}
        role="button" aria-label={state === 'playing' ? '일시정지' : '재생'}
        data-paused={paused ? '1' : '0'}
        sx={{
          position: 'relative', mx: 'auto', overflow: 'hidden', borderRadius: '18px', bgcolor: '#0b0b0f', cursor: 'pointer',
          width: 'min(100%, calc((100dvh - 300px) * 9 / 16))', minWidth: 220, aspectRatio: '9 / 16',
          WebkitTapHighlightColor: 'transparent', userSelect: 'none', isolation: 'isolate',
          '&[data-paused="1"] *': { animationPlayState: 'paused !important' },
          '@media (prefers-reduced-motion: reduce)': { '& *': { animation: 'none !important' } },
        }}
      >
        {n > 0 && style === 'basic' && <BasicScene pics={pics} idx={idx} per={per} started={started} />}
        {n > 0 && style === 'emo' && <EmoScene pics={pics} idx={idx} per={per} started={started} song={song} dateLabel={dateLabel} />}
        {n > 0 && style === 'jungti' && <JungtiScene pics={pics} cut={started ? cut : 0} started={started} song={song} />}
        {n > 0 && style === 'cy' && <CyScene pics={pics} idx={idx} per={per} started={started} song={song} t={t} dur={dur} />}
        {n > 0 && style === 'trailer' && <TrailerScene pics={pics} started={started} t={t} dur={dur} dateLabel={dateLabel} />}
        {n > 0 && style === 'news' && <NewsScene pics={pics} idx={idx} per={per} started={started} />}
        {n > 0 && style === 'buri' && <BuriScene pics={pics} idx={idx} per={per} started={started} />}
        {n > 0 && style === 'polaroid' && <PolaroidScene pics={pics} idx={idx} started={started} song={song} dateLabel={dateLabel} />}

        {/* 진행 막대 */}
        <Box sx={{ position: 'absolute', top: 10, left: 10, right: 10, height: 3, borderRadius: 2, bgcolor: 'rgba(255,255,255,.3)', zIndex: 20, overflow: 'hidden' }}>
          <Box sx={{ height: '100%', width: `${progress * 100}%`, bgcolor: '#fff', transition: 'width .12s linear' }} />
        </Box>

        {styleOf(style).footer && (
          <Box sx={{ position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 20, p: 1.5, pt: 5, display: 'flex', alignItems: 'center', gap: 1, background: 'linear-gradient(transparent, rgba(0,0,0,.6))', pointerEvents: 'none' }}>
            {song.small && <Box component="img" src={song.small} alt="" sx={{ width: 36, height: 36, borderRadius: '6px', flexShrink: 0 }} />}
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ color: '#fff', fontSize: 14, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>🎵 {song.title}</Typography>
              <Typography sx={{ color: 'rgba(255,255,255,.8)', fontSize: 12, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{song.artist}</Typography>
            </Box>
          </Box>
        )}

        {state !== 'playing' && (
          <Box sx={{ position: 'absolute', inset: 0, zIndex: 30, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 1, bgcolor: 'rgba(0,0,0,.25)' }}>
            <Box sx={{ width: 68, height: 68, borderRadius: '50%', bgcolor: 'rgba(255,255,255,.9)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, color: '#222' }}>
              {state === 'ended' ? '↻' : '▶'}
            </Box>
            <Typography sx={{ color: '#fff', fontSize: 13, fontWeight: 700, textShadow: '0 1px 4px rgba(0,0,0,.5)' }}>
              {state === 'ended' ? '한 번 더 보기' : state === 'paused' ? '이어서 보기' : '눌러서 재생'}
            </Typography>
          </Box>
        )}
      </Box>
      {err && <Typography sx={{ fontSize: 13, color: 'var(--c-error)', textAlign: 'center', mt: 1 }}>{err}</Typography>}
    </Box>
  );
}

function BasicScene({ pics, idx, per, started }) {
  return pics.map((u, i) => {
    const on = i === idx;
    return (
      <Box key={`${u}_${i}`} sx={{ ...LAYER, opacity: on ? 1 : 0, transition: 'opacity .8s ease', zIndex: on ? 2 : 1 }}>
        {Math.abs(i - idx) <= 1 && (
          <Box component="img" src={u} alt="" draggable={false}
            sx={{ ...IMG, animation: on && started ? `${KB[i % KB.length]} ${per + 0.8}s ease-out both` : 'none' }} />
        )}
      </Box>
    );
  });
}

function EmoScene({ pics, idx, per, started, song, dateLabel }) {
  const line = EMO_LINES[idx % EMO_LINES.length];
  return (
    <>
      {pics.map((u, i) => {
        const on = i === idx;
        return (
          <Box key={`${u}_${i}`} sx={{ ...LAYER, opacity: on ? 1 : 0, filter: on ? 'blur(0)' : 'blur(10px)', transition: 'opacity 1.8s ease, filter 1.8s ease', zIndex: on ? 2 : 1 }}>
            {Math.abs(i - idx) <= 1 && (
              <Box component="img" src={u} alt="" draggable={false}
                sx={{ ...IMG, filter: 'sepia(.25) saturate(.8) contrast(.92) brightness(1.05)', animation: on && started ? `${KB[(i + 1) % KB.length]} ${per + 1.8}s ease-in-out both` : 'none' }} />
            )}
          </Box>
        );
      })}
      {/* 빛 번짐 */}
      <Box sx={{ ...LAYER, zIndex: 5, overflow: 'hidden', mixBlendMode: 'screen' }}>
        <Box sx={{ position: 'absolute', width: '90%', height: '60%', left: '-10%', top: '-5%', borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(255,160,110,.75), transparent)', animation: `${emoLeak} 9s ease-in-out infinite alternate` }} />
        <Box sx={{ position: 'absolute', width: '80%', height: '55%', right: '-15%', bottom: '5%', borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(255,120,170,.55), transparent)', animation: `${emoLeak} 12s ease-in-out -4s infinite alternate-reverse` }} />
      </Box>
      {/* 먼지 */}
      <Box sx={{ ...LAYER, zIndex: 6 }}>
        {DUST.map((d, i) => (
          <Box key={i} sx={{ position: 'absolute', left: `${d.left}%`, top: `${d.top}%`, width: d.size, height: d.size, borderRadius: '50%', bgcolor: 'rgba(255,245,230,.85)', boxShadow: '0 0 4px rgba(255,240,220,.9)', animation: `${emoDust} ${d.dur}s linear ${d.delay}s infinite` }} />
        ))}
      </Box>
      {/* 필름 노이즈 + 비네팅 + 위아래 띠 */}
      <Box sx={{ ...LAYER, zIndex: 7, opacity: 0.14, backgroundImage: GRAIN, animation: `${emoGrain} .8s steps(4) infinite` }} />
      <Box sx={{ ...LAYER, zIndex: 8, background: 'radial-gradient(ellipse at center, transparent 45%, rgba(20,10,5,.6) 100%)' }} />
      <Box sx={{ position: 'absolute', left: 0, right: 0, top: 0, height: '8%', bgcolor: '#000', zIndex: 9 }} />
      <Box sx={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '8%', bgcolor: '#000', zIndex: 9 }} />
      {/* 글귀 */}
      {started && (
        <Typography key={idx} sx={{ position: 'absolute', left: 0, right: 0, bottom: '17%', textAlign: 'center', zIndex: 10, color: 'rgba(255,250,240,.95)', fontFamily: '"Nanum Myeongjo", "AppleMyungjo", serif', fontSize: 17, letterSpacing: 2, textShadow: '0 1px 8px rgba(0,0,0,.6)', animation: `${emoLine} ${per}s ease both` }}>
          {line}
        </Typography>
      )}
      <Box sx={{ position: 'absolute', left: 14, right: 14, bottom: '9.5%', zIndex: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', pointerEvents: 'none' }}>
        <Typography sx={{ color: 'rgba(255,240,220,.85)', fontFamily: 'ui-monospace, Menlo, monospace', fontSize: 11, letterSpacing: 1 }}>{dateLabel || ymd(new Date())}</Typography>
        <Typography sx={{ color: 'rgba(255,250,240,.9)', fontFamily: '"Nanum Myeongjo", "AppleMyungjo", serif', fontStyle: 'italic', fontSize: 12, maxWidth: '65%', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>♪ {song.title}</Typography>
      </Box>
    </>
  );
}

function JungtiScene({ pics, cut, started, song }) {
  const n = pics.length;
  const cur = pics[cut % n];
  const prev = cut > 0 ? pics[(cut - 1) % n] : null;
  const [fxIn, fxOut] = transitionFor(cut);
  const glitch = started && cut % 4 === 3;
  const sticker = started && cut % 3 === 0 ? STICKERS[Math.floor(cut / 3) % STICKERS.length] : '';
  const burst = started && cut % 5 === 2;
  const sx = 32 + ((cut * 41) % 36), sy = 22 + ((cut * 29) % 40), rot = ((cut * 17) % 30) - 15;
  return (
    <>
      <Box sx={{ ...LAYER, filter: 'saturate(1.35) contrast(1.1)' }}>
        {prev && (
          <Box key={`p${cut}`} sx={{ ...LAYER, overflow: 'hidden', zIndex: 1, animation: started ? `${fxOut} ${TR_SEC}s ease-in both` : 'none' }}>
            <Box component="img" src={prev} alt="" draggable={false} sx={IMG} />
          </Box>
        )}
        <Box key={cut} sx={{ ...LAYER, overflow: 'hidden', zIndex: 2, animation: started ? `${fxIn} ${TR_SEC}s cubic-bezier(.2,.9,.3,1.15) both` : 'none' }}>
          <Box component="img" src={cur} alt="" draggable={false} sx={{ ...IMG, animation: started ? `${jtDrift} ${JT_CUT}s linear both` : 'none' }} />
          {glitch && (
            <>
              <Box component="img" src={cur} alt="" sx={{ ...IMG, clipPath: 'inset(18% 0 62% 0)', mixBlendMode: 'screen', filter: 'hue-rotate(90deg) saturate(3)', animation: `${jtSliceA} .32s steps(6) both` }} />
              <Box component="img" src={cur} alt="" sx={{ ...IMG, clipPath: 'inset(58% 0 22% 0)', mixBlendMode: 'screen', filter: 'hue-rotate(-90deg) saturate(3)', animation: `${jtSliceB} .32s steps(6) both` }} />
            </>
          )}
        </Box>
      </Box>
      {started && <Box key={`f${cut}`} sx={{ ...LAYER, zIndex: 5, bgcolor: cut % 2 ? '#ff6fb5' : '#fff', mixBlendMode: cut % 2 ? 'screen' : 'normal', animation: `${jtFlash} .22s ease-out both` }} />}
      <Box sx={{ ...LAYER, zIndex: 6, borderRadius: '18px', animation: `${jtNeon} 1.2s linear infinite` }} />
      {sticker && (
        <Typography key={`s${cut}`} sx={{
          position: 'absolute', left: `${sx}%`, top: `${sy}%`, zIndex: 8, '--r': `${rot}deg`, pointerEvents: 'none', whiteSpace: 'nowrap',
          fontSize: 34, fontWeight: 900, lineHeight: 1, color: '#fff', WebkitTextStroke: '2px #ff2d8a',
          textShadow: '0 0 12px #ff2d8a, 3px 3px 0 #2de2ff', animation: `${jtPop} ${JT_CUT * 1.6}s ease-out both`,
        }}>{sticker}</Typography>
      )}
      {burst && BURST.map((e, i) => {
        const a = (i / BURST.length) * Math.PI * 2 + cut;
        return (
          <Box key={`b${cut}_${i}`} component="span" sx={{ position: 'absolute', left: '50%', top: '50%', zIndex: 8, fontSize: 30, pointerEvents: 'none', '--dx': `${Math.round(Math.cos(a) * 140)}px`, '--dy': `${Math.round(Math.sin(a) * 200)}px`, animation: `${jtBurst} .7s ease-out both` }}>{e}</Box>
        );
      })}
      {/* 숏폼 앱 느낌의 장식(누를 수 없음) */}
      <Box sx={{ position: 'absolute', top: 22, left: 12, right: 12, zIndex: 9, display: 'flex', justifyContent: 'center', pointerEvents: 'none' }}>
        <Typography sx={{ px: 1.5, py: 0.5, borderRadius: 99, fontSize: 13, fontWeight: 900, color: '#fff', background: 'linear-gradient(90deg,#ff2d8a,#ff8a2d,#ffe62d)', maxWidth: '100%', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', boxShadow: '0 2px 10px rgba(255,45,138,.6)' }}>🔥 {song.title} 🔥</Typography>
      </Box>
      <Box sx={{ position: 'absolute', right: 10, bottom: '22%', zIndex: 9, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1.5, pointerEvents: 'none' }}>
        {[['❤️', '9.9만'], ['💬', '520'], ['⭐', '1004']].map(([ic, num], i) => (
          <Box key={ic} sx={{ textAlign: 'center' }}>
            <Box sx={{ fontSize: 26, lineHeight: 1, animation: i === 0 ? `${jtHeart} ${JT_CUT}s ease-in-out infinite` : 'none' }}>{ic}</Box>
            <Typography sx={{ color: '#fff', fontSize: 11, fontWeight: 700, textShadow: '0 1px 3px rgba(0,0,0,.7)' }}>{num}</Typography>
          </Box>
        ))}
      </Box>
    </>
  );
}
