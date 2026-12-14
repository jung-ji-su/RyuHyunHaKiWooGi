// 햄찌 산책 마을(2026-12-09) — 지도에서 장소를 누르면 햄찌가 길을 따라 걸어가고, 도착하면 그 장소 장면이 열린다.
// 장면에서 [📸 기념사진]을 누르면 같은 그림(lib/walkScenes)을 큰 캔버스에 다시 그려 사진첩에 올린다.
// 위치는 left/top px(transform으로 옮기지 않는다 — iPhone 순간이동 전례). 움직임 줄이기면 걷기·장면 움직임 없음.
import { useEffect, useRef, useState } from 'react';
import { Box, Typography, Dialog } from '@mui/material';
import { PLACES, HOME, WALK, walkOf, stampDate } from '../lib/hamsterWalk';
import SceneSeason from './SceneSeason';
import { seasonIdOf } from '../lib/seasonEvent';
import { drawScene, hamsterSpots, HAMSTER_W, SCENE_W, SCENE_H } from '../lib/walkScenes';

const font = "'Noto Sans KR',sans-serif", jua = "'Jua',sans-serif";
const reduceMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function useImgs(urls) {
  const [imgs, setImgs] = useState([]);
  const key = urls.map((u) => (u ? u.length : 0)).join('|');
  useEffect(() => {
    let alive = true;
    Promise.all(urls.map((u) => new Promise((res) => { if (!u) return res(null); const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = u; })))
      .then((a) => { if (alive) setImgs(a); });
    return () => { alive = false; };
  }, [key]);   // eslint-disable-line react-hooks/exhaustive-deps -- 주소가 바뀔 때만 다시 읽는다
  return imgs;
}

// 장면 + 햄찌(들) 그리기 — 화면과 사진이 같이 쓴다
function paint(ctx, place, W, t, imgs, bob) {
  drawScene(ctx, place, W, t);
  const H = (W * SCENE_H) / SCENE_W, list = imgs.filter(Boolean), spots = hamsterSpots(list.length);
  ctx.imageSmoothingEnabled = false;
  list.forEach((im, i) => {
    const base = W * HAMSTER_W, w = base * (im.naturalWidth / 32), h = w * (im.naturalHeight / im.naturalWidth);
    const hop = bob ? Math.max(0, Math.sin(t * 5 + i * 1.7)) * W * 0.012 : 0;
    const x = spots[i].x * W - w / 2, y = spots[i].y * H - h - hop;
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(spots[i].x * W, spots[i].y * H, base * 0.34, base * 0.07, 0, 0, Math.PI * 2); ctx.fill();
    if (i === 1 && list.length > 1) { ctx.save(); ctx.translate(x + w, y); ctx.scale(-1, 1); ctx.drawImage(im, 0, 0, w, h); ctx.restore(); }   // 둘이면 서로 마주 보게
    else ctx.drawImage(im, x, y, w, h);
  });
  ctx.imageSmoothingEnabled = true;
}

function Scene({ place, imgs, reduce, onPhoto, busy }) {
  const wrap = useRef(null), cv = useRef(null);
  const [W, setW] = useState(0);
  useEffect(() => { const el = wrap.current; if (!el) return undefined; const set = () => setW(Math.round(el.clientWidth)); set(); const ro = new ResizeObserver(set); ro.observe(el); return () => ro.disconnect(); }, []);
  useEffect(() => {
    const c = cv.current; if (!c || !W) return undefined;
    const dpr = Math.min(2, window.devicePixelRatio || 1), H = Math.round((W * SCENE_H) / SCENE_W);
    c.width = W * dpr; c.height = H * dpr;
    const ctx = c.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (reduce) { paint(ctx, place.id, W, 0, imgs, false); return undefined; }
    let raf = 0, last = 0; const t0 = performance.now();
    const loop = (now) => { raf = requestAnimationFrame(loop); if (document.hidden || now - last < 66) return; last = now; paint(ctx, place.id, W, (now - t0) / 1000, imgs, true); };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [W, place.id, imgs, reduce]);
  return (
    <Box ref={wrap} sx={{ position: 'relative', width: '100%' }}>
      <canvas ref={cv} style={{ display: 'block', width: '100%', height: W ? Math.round((W * SCENE_H) / SCENE_W) : 'auto', borderRadius: 12, border: '3px solid var(--cy-line)', boxSizing: 'border-box' }} />
      {busy && <Box aria-hidden="true" sx={{ position: 'absolute', inset: 0, borderRadius: '12px', bgcolor: '#fff', animation: 'walkFlash .45s ease-out forwards', '@keyframes walkFlash': { from: { opacity: 0.95 }, to: { opacity: 0 } } }} />}
      <Box component="button" type="button" onClick={onPhoto} disabled={busy}
        sx={{ mt: '12px', width: '100%', minHeight: 52, borderRadius: '14px', border: 'none', cursor: 'pointer', bgcolor: '#FF6B9D', color: '#fff', fontFamily: jua, fontSize: '1.05rem', opacity: busy ? 0.6 : 1 }}>
        {busy ? '찰칵… 저장 중' : '📸 기념사진 찍기'}
      </Box>
    </Box>
  );
}

// 사진 만들기(960×720 JPEG) — 장면 + 햄찌 + 날짜 도장
async function makePhoto(place, imgs, today) {
  const W = 960, H = (W * SCENE_H) / SCENE_W, c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  paint(ctx, place.id, W, 1.2, imgs, false);
  ctx.font = 'bold 34px "Noto Sans KR", sans-serif'; ctx.textBaseline = 'bottom';
  const stamp = `${stampDate(today)}`, tag = `🐾 ${place.name}`;
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillText(tag, 26, H - 20); ctx.textAlign = 'right'; ctx.fillText(stamp, W - 22, H - 20);
  ctx.fillStyle = '#ffffff'; ctx.textAlign = 'left'; ctx.fillText(tag, 24, H - 22);
  ctx.fillStyle = '#ff9a3c'; ctx.textAlign = 'right'; ctx.fillText(stamp, W - 24, H - 22);
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('사진 만들기 실패'))), 'image/jpeg', 0.9));
}

export default function WalkMap({ open, onClose, me, otherName, myHamster, otherHamster, today, onArrive, onPhoto, onOpenAlbum, embed = false }) {
  const reduce = reduceMotion();
  const [together, setTogether] = useState(true);
  const [place, setPlace] = useState(null);
  const [pos, setPos] = useState(HOME), [dur, setDur] = useState(0), [walking, setWalking] = useState(false), [frame, setFrame] = useState(0);
  const [toast, setToast] = useState(null), [busy, setBusy] = useState(false), [saved, setSaved] = useState(null);
  const [mapEl, setMapEl] = useState(null), [mw, setMw] = useState(0);   // 다이얼로그 안은 늦게 붙어서 콜백 ref로 받는다
  const timers = useRef([]);
  const walk = walkOf(me);
  const withOther = together && !!otherHamster;
  const imgs = useImgs([myHamster(null), withOther ? otherHamster(null) : null]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => { const el = mapEl; if (!el) return undefined; const set = () => setMw(Math.round(el.clientWidth)); set(); const ro = new ResizeObserver(set); ro.observe(el); return () => ro.disconnect(); }, [mapEl]);
  useEffect(() => { if (!walking) return undefined; const id = setInterval(() => setFrame((f) => (f + 1) % 4), 140); return () => clearInterval(id); }, [walking]);
  const say = (text) => { setToast(text); const id = setTimeout(() => setToast(null), 2600); timers.current.push(id); };

  const go = (p) => {
    if (walking || busy) return;
    const d = reduce ? 0 : Math.round(Math.hypot(p.x - pos.x, p.y - pos.y) * 2600) + 300;
    setDur(d); setPos({ x: p.x, y: p.y + 0.05 }); setWalking(!reduce);
    const id = setTimeout(async () => {
      setWalking(false); setPlace(p); setSaved(null);
      try {
        const r = await onArrive(p.id);
        if (r?.ok && r.coin) say(`${r.first ? `🐾 ${p.name} 첫 방문 도장 +${WALK.firstCoin}` : ''}${r.first && r.daily ? ' · ' : ''}${r.daily ? `산책 코인 +${WALK.coin}` : ''}`);
      } catch (e) { console.error('산책 기록 오류:', e); }
    }, d);
    timers.current.push(id);
  };
  const back = () => { setPlace(null); setPos(HOME); setDur(0); };
  const shoot = async () => {
    if (busy || !place) return;
    setBusy(true);
    try {
      const blob = await makePhoto(place, imgs, today);
      await onPhoto(blob, place);
      setSaved(place.id); say('📷 사진첩에 저장했어요');
    } catch (e) { console.error('기념사진 오류:', e); say('사진을 저장하지 못했어요. 잠시 후 다시 해 주세요'); }
    const id = setTimeout(() => setBusy(false), 500); timers.current.push(id);
  };

  const mh = Math.round(mw * 1.15), hs = Math.max(44, Math.round(mw * 0.13));
  const road = (p) => `M${HOME.x * mw} ${HOME.y * mh} Q${((HOME.x + p.x) / 2 + (p.x < 0.5 ? -0.08 : 0.08)) * mw} ${((HOME.y + p.y) / 2) * mh} ${p.x * mw} ${p.y * mh}`;
  const hamUrl = walking ? myHamster(frame) : myHamster(null);

  const head = (
      <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px', px: '14px', pb: '8px' }}>
          {place && <Box component="button" type="button" onClick={back} aria-label="지도로 돌아가기" sx={{ width: 44, height: 44, borderRadius: '50%', border: '1.5px solid var(--cy-line)', bgcolor: 'var(--cy-bar)', color: 'var(--cy-text)', fontSize: '1rem', cursor: 'pointer' }}>◀</Box>}
          <Typography sx={{ flex: 1, fontFamily: jua, fontSize: '1.2rem', color: 'var(--cy-title)' }}>{place ? `${place.emoji} ${place.name}` : '🗺️ 햄찌 산책 마을'}</Typography>
          {!embed && <Box component="button" type="button" onClick={onClose} aria-label="닫기" sx={{ width: 44, height: 44, borderRadius: '50%', border: 'none', bgcolor: 'transparent', color: 'var(--cy-text)', fontSize: '1.4rem', cursor: 'pointer' }}>✕</Box>}
        </Box>
  );
  const body = (
      <>
        <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto', px: '14px', pb: 'calc(env(safe-area-inset-bottom) + 16px)' }}>
          {!place ? (
            <>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px', mb: '8px', flexWrap: 'wrap' }}>
                {otherHamster && (
                  <Box component="button" type="button" aria-pressed={together} onClick={() => setTogether((v) => !v)} disabled={walking}
                    sx={{ minHeight: 36, px: '12px', borderRadius: '999px', cursor: 'pointer', fontFamily: font, fontSize: '0.8rem', fontWeight: 700, border: `1.5px solid ${together ? '#FF6B9D' : 'var(--cy-line)'}`, bgcolor: together ? 'rgba(255,107,157,0.12)' : 'var(--cy-bar)', color: together ? '#C2185B' : 'var(--cy-text)' }}>
                    {together ? `💑 ${otherName} 햄찌랑 같이` : '🐹 혼자 산책'}
                  </Box>
                )}
                <Typography sx={{ fontSize: '0.76rem', color: 'var(--cy-muted)', fontFamily: font }}>도장 {Object.keys(walk.n).length}/{PLACES.length} · {walk.day === today && walk.paid ? '오늘 산책 코인 받음' : `오늘 첫 산책 +${WALK.coin}`}</Typography>
              </Box>
              <Box ref={setMapEl} sx={{ position: 'relative', width: '100%', height: mh || 420, borderRadius: '16px', overflow: 'hidden', border: '3px solid var(--cy-line)', boxSizing: 'border-box', bgcolor: '#9fd67c' }}>
                <SceneSeason season={seasonIdOf()} reduce={reduce} z={1990} />
                {mw > 0 && (
                  <svg width={mw} height={mh} aria-hidden="true" style={{ position: 'absolute', left: 0, top: 0 }}>
                    <path d={`M${mw * 0.58} ${mh} Q${mw * 0.7} ${mh * 0.62} ${mw} ${mh * 0.55} L${mw} ${mh} Z`} fill="#6cc3ef" />
                    <path d={`M${mw * 0.62} ${mh} Q${mw * 0.72} ${mh * 0.66} ${mw} ${mh * 0.6}`} fill="none" stroke="#f5dfae" strokeWidth="10" />
                    {PLACES.map((p) => <path key={p.id} d={road(p)} fill="none" stroke="#f1dfb8" strokeWidth={Math.max(10, mw * 0.035)} strokeLinecap="round" />)}
                    {PLACES.map((p) => <path key={p.id + 'd'} d={road(p)} fill="none" stroke="#e3c995" strokeWidth="1.5" strokeDasharray="4 6" />)}
                    {[[0.08, 0.1], [0.9, 0.08], [0.05, 0.5], [0.38, 0.3], [0.64, 0.12], [0.33, 0.86], [0.92, 0.42]].map(([x, y], i) => <g key={i}><circle cx={x * mw} cy={y * mh} r={mw * 0.035} fill="#5fae4e" /><circle cx={x * mw - 3} cy={y * mh - 3} r={mw * 0.022} fill="#7cc46a" /></g>)}
                    <g><rect x={HOME.x * mw - 18} y={HOME.y * mh - 14} width="36" height="20" rx="3" fill="#f6e3c4" stroke="#7a4a2a" strokeWidth="1.5" /><path d={`M${HOME.x * mw - 22} ${HOME.y * mh - 12} L${HOME.x * mw} ${HOME.y * mh - 28} L${HOME.x * mw + 22} ${HOME.y * mh - 12} Z`} fill="#e05b52" stroke="#7a4a2a" strokeWidth="1.5" /></g>
                  </svg>
                )}
                {mw > 0 && PLACES.map((p) => {
                  const been = !!walk.n[p.id];
                  return (
                    <Box key={p.id} component="button" type="button" onClick={() => go(p)} aria-label={`${p.name}에 가기`}
                      sx={{ position: 'absolute', left: p.x * mw - 40, top: p.y * mh - 34, width: 80, minHeight: 64, p: 0, border: 'none', bgcolor: 'transparent', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' }}>
                      <Box sx={{ position: 'relative', width: 46, height: 46, borderRadius: '50%', bgcolor: '#fffdf6', border: '2.5px solid #7a4a2a', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.45rem', boxShadow: '0 2px 0 rgba(0,0,0,0.2)' }}>
                        {p.emoji}
                        {been && <Box component="span" sx={{ position: 'absolute', right: -6, top: -6, fontSize: '0.8rem' }}>🐾</Box>}
                      </Box>
                      <Box component="span" sx={{ px: '6px', borderRadius: '8px', bgcolor: 'rgba(255,253,246,0.92)', color: '#5a3a20', fontFamily: jua, fontSize: '0.78rem', lineHeight: 1.5, whiteSpace: 'nowrap' }}>{p.name}</Box>
                    </Box>
                  );
                })}
                {mw > 0 && hamUrl && (
                  <Box component="img" src={hamUrl} alt="" aria-hidden="true"
                    sx={{ position: 'absolute', width: hs, height: hs, left: pos.x * mw - hs / 2, top: pos.y * mh - hs, imageRendering: 'pixelated', pointerEvents: 'none', transition: `left ${dur}ms linear, top ${dur}ms linear`, zIndex: 3 }} />
                )}
              </Box>
            </>
          ) : (
            <>
              <Typography sx={{ fontSize: '0.86rem', color: 'var(--cy-text)', fontFamily: font, mb: '8px' }}>{place.line}{withOther ? ` · ${otherName} 햄찌랑 데이트 중 💕` : ''}</Typography>
              <Scene place={place} imgs={imgs} reduce={reduce} onPhoto={shoot} busy={busy} />
              {saved === place.id && (
                <Box component="button" type="button" onClick={onOpenAlbum} sx={{ mt: '8px', width: '100%', minHeight: 44, borderRadius: '12px', border: '1.5px solid var(--cy-line)', bgcolor: 'var(--cy-bar)', color: 'var(--cy-title)', fontFamily: font, fontWeight: 700, fontSize: '0.86rem', cursor: 'pointer' }}>🖼 사진첩에서 보기</Box>
              )}
            </>
          )}
        </Box>
        {toast && (
          <Box role="status" sx={{ position: 'fixed', left: 0, right: 0, mx: 'auto', width: 'fit-content', bottom: 'calc(env(safe-area-inset-bottom) + 90px)', px: '16px', py: '10px', borderRadius: '999px', bgcolor: 'rgba(40,30,20,0.88)', color: '#fff', fontFamily: font, fontSize: '0.86rem', fontWeight: 700, zIndex: 5, whiteSpace: 'nowrap' }}>{toast}</Box>
        )}
      </>
  );
  if (embed) return <>{place && head}{body}</>;   // 기타 창(EtcDialog)의 탭 안: 지도에선 제목줄 없이, 장소 안에선 ◀만
  return (
    <Dialog open={open} onClose={onClose} fullScreen PaperProps={{ className: 'cy-pop', sx: { backgroundImage: 'none' } }}>
      <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', pt: 'calc(env(safe-area-inset-top) + 10px)', boxSizing: 'border-box' }}>
        {head}
        {body}
      </Box>
    </Dialog>
  );
}
