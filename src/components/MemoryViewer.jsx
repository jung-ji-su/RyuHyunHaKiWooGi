import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Box, IconButton, Typography, CircularProgress } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { vibrate } from '../touchEffects';

// 추억 캘린더(2026-12-03) — 캘린더의 반짝이는 하트를 누르면 그날 사진이 하트 자리에서 "튀어나와" 화면 가운데로 커진다.
//  - 사진은 잘리지 않게: <img>에 px 최대 크기(max-width/max-height)만 주고 width/height는 auto → 원본 비율 그대로(object-fit: contain과 같은 결과).
//    최종 크기는 전부 px 레이아웃 — transform은 등장/퇴장 애니메이션에만 쓴다(iOS에서 transform이 빠져도 크기는 멀쩡하게).
//  - 이미지는 열 때 처음 로드한다(캘린더는 "그날 사진이 있다"는 메타만 앎). 첫 장을 decode한 뒤에 튀어나오고, 다음 장은 미리 받아 둔다.
//  - 여러 장이면 좌우 스와이프(+ 화살표·점 인디케이터). 배경 탭·X·Esc로 닫으면 하트 자리로 쏙 돌아간다.
//  - prefers-reduced-motion이면 하트 파티클·튀어나오기 없이 페이드만.
// items: [{ key, url, kind: 'diary'|'booth', author, label }]

const BURST = 8;   // 하트 파티클 수

function useViewport() {
  const read = () => ({ w: window.innerWidth, h: window.innerHeight });
  const [vp, setVp] = useState(read);
  useEffect(() => {
    const on = () => setVp(read());
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return vp;
}

// 사진 한 장 미리 받기(decode까지) — 실패해도 resolve(그 자리에선 깨진 이미지 대신 안내 문구)
function preload(url) {
  return new Promise((resolve) => {
    if (!url) { resolve(false); return; }
    const img = new Image();
    img.src = url;
    const done = (ok) => resolve(ok);
    if (img.decode) img.decode().then(() => done(true), () => done(img.complete && img.naturalWidth > 0));
    else { img.onload = () => done(true); img.onerror = () => done(false); }
  });
}

// 열 때마다 key로 새로 마운트된다(첫 장·로딩 상태가 자연히 초기화). 닫힐 땐 AnimatePresence가 마지막 모습으로 퇴장 애니메이션.
export default function MemoryViewer({ open, items = [], origin, dateLabel, onClose }) {
  const openKey = open ? items.map((it) => it.key).join('|') : '';
  return createPortal(
    <AnimatePresence>
      {open && items.length > 0 && (
        <ViewerBody key={openKey} items={items} origin={origin} dateLabel={dateLabel} onClose={onClose} />
      )}
    </AnimatePresence>,
    document.body,
  );
}

function ViewerBody({ items, origin, dateLabel, onClose }) {
  const open = true;
  const reduce = useReducedMotion();
  const vp = useViewport();
  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState(1);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState({});

  // 첫 장을 받은 뒤에 튀어나온다(오래 걸리면 1.8초 뒤엔 일단 연다)
  useEffect(() => {
    let alive = true;
    const t = setTimeout(() => { if (alive) setReady(true); }, 1800);
    preload(items[0]?.url).then((ok) => {
      if (!alive) return;
      if (!ok) setFailed((f) => ({ ...f, 0: true }));
      setReady(true); vibrate(12);
    });
    return () => { alive = false; clearTimeout(t); };
    // 마운트 때 한 번(열 때마다 key로 새로 마운트됨)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 다음 장 미리 받기
  useEffect(() => {
    if (!open || !ready) return;
    const nx = items[index + 1];
    if (nx) preload(nx.url);
  }, [open, ready, index, items]);

  const go = (d) => {
    const n = index + d;
    if (n < 0 || n >= items.length) return;
    setDir(d); setIndex(n); vibrate(8);
  };

  // Esc / 좌우 키
  useEffect(() => {
    if (!open) return undefined;
    const on = (e) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  });

  // 사진이 들어갈 최대 상자(px). 캡션·점·닫기 버튼 자리를 빼고 남는 만큼.
  const maxW = Math.max(160, Math.min(vp.w - 40, 460));
  const maxH = Math.max(200, Math.min(vp.h - 230, 680));

  // 하트 위치(origin) → 화면 가운데까지의 거리. 카드는 이 거리만큼 하트 쪽에서 출발해 가운데로 튀어 온다.
  const from = useMemo(() => {
    const ox = origin?.x ?? vp.w / 2, oy = origin?.y ?? vp.h / 2;
    return { x: ox - vp.w / 2, y: oy - vp.h / 2, ox, oy };
  }, [origin, vp.w, vp.h]);

  const cardInitial = reduce
    ? { opacity: 0 }
    : { opacity: 0, x: from.x, y: from.y, scale: 0.06, rotate: -16 };
  const cardAnimate = reduce
    ? { opacity: 1, transition: { duration: 0.2 } }
    : { opacity: 1, x: 0, y: 0, scale: 1, rotate: 0, transition: { type: 'spring', stiffness: 240, damping: 17, mass: 0.9 } };
  const cardExit = reduce
    ? { opacity: 0, transition: { duration: 0.15 } }
    : { opacity: 0, x: from.x, y: from.y, scale: 0.06, rotate: 12, transition: { duration: 0.28, ease: [0.4, 0, 1, 1] } };

  const it = items[index];

  const slide = {
    enter: (d) => (reduce ? { opacity: 0 } : { opacity: 0, x: d * 70, rotate: d * 4 }),
    center: { opacity: 1, x: 0, rotate: 0, transition: reduce ? { duration: 0.15 } : { type: 'spring', stiffness: 320, damping: 28 } },
    exit: (d) => (reduce ? { opacity: 0, transition: { duration: 0.12 } } : { opacity: 0, x: d * -70, rotate: d * -4, transition: { duration: 0.18 } }),
  };

  return (
        <Box
          role="dialog" aria-modal="true" aria-label={`${dateLabel ?? ''} 추억 사진`}
          sx={{ position: 'fixed', inset: 0, zIndex: 1500 }}
        >
          {/* 배경 — 탭하면 닫기 */}
          <motion.div
            onClick={onClose}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            style={{ position: 'absolute', inset: 0, background: 'rgba(18, 10, 28, 0.78)' }}
          />

          {/* 하트 자리에서 터지는 작은 하트들(첫 장이 준비됐을 때 한 번) */}
          {!reduce && ready && Array.from({ length: BURST }).map((_, i) => {
            const a = (i / BURST) * Math.PI * 2 + 0.3, r = 46 + (i % 3) * 14;
            return (
              <motion.div
                key={`b${i}`}
                aria-hidden="true"
                initial={{ opacity: 1, x: 0, y: 0, scale: 0.5 }}
                animate={{ opacity: 0, x: Math.cos(a) * r, y: Math.sin(a) * r - 10, scale: 1.1 }}
                transition={{ duration: 0.7, ease: [0.2, 0.7, 0.3, 1] }}
                style={{
                  position: 'absolute', left: from.ox - 6, top: from.oy - 6, width: 12, height: 12,
                  pointerEvents: 'none', color: i % 2 ? '#FF8FB8' : '#FFD36E', fontSize: 12, lineHeight: '12px', textAlign: 'center',
                }}
              >
                {i % 2 ? '♥' : '✦'}
              </motion.div>
            );
          })}

          {/* 첫 장 받는 동안: 하트 자리에 작은 로딩 */}
          {!ready && (
            <Box sx={{ position: 'absolute', left: from.ox - 14, top: from.oy - 14, width: 28, height: 28, display: 'grid', placeItems: 'center', pointerEvents: 'none' }}>
              <CircularProgress size={22} thickness={5} sx={{ color: '#FF8FB8' }} />
            </Box>
          )}

          {/* 카드(사진 + 캡션) — 가운데 정렬, 크기는 사진 자체의 px 최대 크기로 정해진다 */}
          {ready && (
            <Box sx={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
              <motion.div
                initial={cardInitial} animate={cardAnimate} exit={cardExit}
                style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', pointerEvents: 'auto' }}
              >
                <Box sx={{ position: 'relative', minWidth: 140, minHeight: 140, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <AnimatePresence initial={false} custom={dir} mode="popLayout">
                    <motion.div
                      key={it?.key ?? index}
                      custom={dir} variants={slide} initial="enter" animate="center" exit="exit"
                      drag={items.length > 1 ? 'x' : false}
                      dragConstraints={{ left: 0, right: 0 }}
                      dragElastic={0.55}
                      onDragEnd={(_, info) => {
                        const dx = info.offset.x, vx = info.velocity.x;
                        if (dx < -60 || vx < -500) go(1);
                        else if (dx > 60 || vx > 500) go(-1);
                      }}
                      style={{ touchAction: 'pan-y', display: 'flex' }}
                    >
                      {failed[index] ? (
                        <Box sx={{ width: Math.min(maxW, 260), height: 200, borderRadius: '16px', bgcolor: 'rgba(255,255,255,.92)', display: 'grid', placeItems: 'center' }}>
                          <Typography sx={{ fontSize: '0.85rem', color: '#8a7f95', fontFamily: "'Noto Sans KR',sans-serif" }}>사진을 불러오지 못했어요</Typography>
                        </Box>
                      ) : (
                        <img
                          src={it?.url}
                          alt={it?.label ?? '추억 사진'}
                          draggable={false}
                          onError={() => setFailed((f) => ({ ...f, [index]: true }))}
                          style={{
                            display: 'block', width: 'auto', height: 'auto',
                            maxWidth: maxW, maxHeight: maxH,
                            border: '6px solid #fff', borderRadius: 16, boxSizing: 'border-box',
                            background: '#fff',
                            boxShadow: '0 18px 50px rgba(0,0,0,.45), 0 0 0 1px rgba(255,255,255,.25)',
                            userSelect: 'none', WebkitUserDrag: 'none',
                          }}
                        />
                      )}
                    </motion.div>
                  </AnimatePresence>
                </Box>

                {/* 캡션: 날짜 · 어디서 온 사진인지 · n/총 */}
                <Box sx={{ mt: 1.4, textAlign: 'center', px: 2 }}>
                  <Typography sx={{ fontFamily: "'Jua',sans-serif", fontSize: '1rem', color: '#fff', lineHeight: 1.2, textShadow: '0 1px 6px rgba(0,0,0,.4)' }}>
                    💗 {dateLabel}
                  </Typography>
                  <Typography sx={{ mt: 0.4, fontSize: '0.78rem', color: 'rgba(255,255,255,.82)', fontFamily: "'Noto Sans KR',sans-serif" }}>
                    {it?.label}{items.length > 1 ? `  ·  ${index + 1} / ${items.length}` : ''}
                  </Typography>
                </Box>

                {/* 점 인디케이터 + 좌우 버튼(44px) */}
                {items.length > 1 && (
                  <Box sx={{ mt: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
                    <IconButton aria-label="이전 사진" disabled={index === 0} onClick={() => go(-1)}
                      sx={{ width: 44, height: 44, color: '#fff', '&.Mui-disabled': { color: 'rgba(255,255,255,.25)' } }}>
                      <ChevronLeftIcon />
                    </IconButton>
                    <Box sx={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                      {items.slice(0, 12).map((x, i) => (
                        <Box key={x.key} onClick={() => { if (i !== index) { setDir(i > index ? 1 : -1); setIndex(i); } }}
                          sx={{
                            width: i === index ? 16 : 7, height: 7, borderRadius: '999px', cursor: 'pointer',
                            bgcolor: i === index ? '#FF8FB8' : 'rgba(255,255,255,.45)',
                            transition: 'width .2s ease, background-color .2s ease',
                          }} />
                      ))}
                    </Box>
                    <IconButton aria-label="다음 사진" disabled={index === items.length - 1} onClick={() => go(1)}
                      sx={{ width: 44, height: 44, color: '#fff', '&.Mui-disabled': { color: 'rgba(255,255,255,.25)' } }}>
                      <ChevronRightIcon />
                    </IconButton>
                  </Box>
                )}
              </motion.div>
            </Box>
          )}

          {/* 닫기 */}
          <IconButton aria-label="닫기" onClick={onClose}
            sx={{
              position: 'absolute', top: 'calc(env(safe-area-inset-top, 0px) + 12px)', right: 12,
              width: 44, height: 44, color: '#fff', bgcolor: 'rgba(255,255,255,.14)',
              '&:hover': { bgcolor: 'rgba(255,255,255,.22)' },
            }}>
            <CloseIcon />
          </IconButton>
        </Box>
  );
}
