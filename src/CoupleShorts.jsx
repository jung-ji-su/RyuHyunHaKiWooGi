import { useState, useEffect, useRef, useCallback } from 'react';
import { Box, Typography, Button, InputBase, CircularProgress } from '@mui/material';
import { keyframes } from '@mui/material/styles';
import { collection, getDocs, orderBy, query, limit } from 'firebase/firestore';
import { db } from './firebase';
import { B, alpha } from './lib/constants';

// 우리 숏폼(2026-12-07) — 노래를 직접 골라, 30초 미리듣기에 맞춰 둘이 올린 사진을 랜덤으로 넘기는 슬라이드쇼.
//  - 앱 안에서 재생만 한다. 저장·내보내기·공유·Firestore 쓰기 없음(읽기만).
//  - 노래: iTunes Search API(키 없음, CORS 허용). country=KR은 결과가 0이라 US 스토어로 검색(국내 곡 원곡 확인, 2026-12-07).
//    firebase.json CSP: connect-src https://itunes.apple.com, img-src https://*.mzstatic.com 필요. 미리듣기 오디오는 media-src 제한 없음.
//  - 사진: 오늘의 기록(diaries.imageUrl) 최근 300편 + 네컷(photobooth.url) 최근 120장에서 무작위 SLIDES장.
//  - 화면 크기는 실제 px/퍼센트로. transform은 줌 애니메이션(장식)에만 쓴다 — 빠져도 사진은 cover로 꽉 찬다.

const SLIDES = 10;
const FALLBACK_SEC = 30;
const ITUNES = 'https://itunes.apple.com/search';

let poolCache = null;   // 페이지를 오가도 다시 읽지 않게(새로고침하면 다시 읽음)
async function loadPool() {
  if (poolCache) return poolCache;
  const [d, b] = await Promise.all([
    getDocs(query(collection(db, 'diaries'), orderBy('createdAt', 'desc'), limit(300))),
    getDocs(query(collection(db, 'photobooth'), orderBy('createdAt', 'desc'), limit(120))),
  ]);
  const urls = new Set();
  d.docs.forEach((x) => { const u = x.data().imageUrl; if (typeof u === 'string' && u) urls.add(u); });
  b.docs.forEach((x) => { const u = x.data().url; if (typeof u === 'string' && u) urls.add(u); });
  poolCache = [...urls];
  return poolCache;
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// 사진마다 줌 방향을 다르게(안으로/밖으로, 시작점 이동)
const KB = [
  keyframes`from { transform: scale(1) translate(0,0) } to { transform: scale(1.14) translate(-2%,-2%) }`,
  keyframes`from { transform: scale(1.14) translate(2%,1%) } to { transform: scale(1) translate(0,0) }`,
  keyframes`from { transform: scale(1.04) translate(-2%,2%) } to { transform: scale(1.16) translate(2%,-1%) }`,
  keyframes`from { transform: scale(1.16) translate(0,-2%) } to { transform: scale(1.04) translate(0,2%) }`,
];

async function searchSongs(term) {
  const url = `${ITUNES}?term=${encodeURIComponent(term)}&country=US&media=music&entity=song&limit=20`;
  const r = await fetch(url);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const j = await r.json();
  return (j.results || [])
    .filter((x) => x.previewUrl)
    .map((x) => ({
      id: x.trackId, title: x.trackName, artist: x.artistName, preview: x.previewUrl,
      art: (x.artworkUrl100 || '').replace('100x100', '300x300'), small: x.artworkUrl100 || '',
    }));
}

export default function CoupleShorts() {
  const [term, setTerm] = useState('');
  const [results, setResults] = useState(null);   // null=검색 전
  const [searching, setSearching] = useState(false);
  const [searchErr, setSearchErr] = useState('');
  const [song, setSong] = useState(null);
  const [pool, setPool] = useState(null);          // null=로딩
  const [poolErr, setPoolErr] = useState(false);
  const [pics, setPics] = useState([]);
  const [state, setState] = useState('idle');      // idle | playing | paused | ended
  const [t, setT] = useState(0);
  const [dur, setDur] = useState(FALLBACK_SEC);
  const [audioErr, setAudioErr] = useState('');
  const audioRef = useRef(null);

  useEffect(() => {
    let alive = true;
    loadPool().then((p) => alive && setPool(p)).catch((e) => { console.error('숏폼 사진 불러오기 오류:', e); if (alive) setPoolErr(true); });
    return () => { alive = false; };
  }, []);

  const stopAudio = useCallback(() => {
    const a = audioRef.current;
    if (a) { a.onended = null; a.onerror = null; a.onloadedmetadata = null; a.pause(); a.removeAttribute('src'); a.load(); }
    audioRef.current = null;
  }, []);
  useEffect(() => stopAudio, [stopAudio]);

  // 재생 중 진행 시간(사진 넘김·진행 막대). 오디오 시계를 그대로 따라간다.
  useEffect(() => {
    if (state !== 'playing') return undefined;
    const id = setInterval(() => { const a = audioRef.current; if (a) setT(a.currentTime || 0); }, 120);
    return () => clearInterval(id);
  }, [state]);

  // 탭이 숨겨지면 멈춤
  useEffect(() => {
    const onVis = () => { if (document.hidden && audioRef.current && state === 'playing') { audioRef.current.pause(); setState('paused'); } };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [state]);

  const pickPics = useCallback((p = pool) => {
    if (!p?.length) return [];
    const s = shuffle(p).slice(0, SLIDES);
    s.forEach((u) => { const im = new Image(); im.decoding = 'async'; im.src = u; });   // 미리 받아 두기
    return s;
  }, [pool]);

  const doSearch = async (e) => {
    e?.preventDefault?.();
    const q = term.trim();
    if (!q || searching) return;
    setSearching(true); setSearchErr('');
    try { setResults(await searchSongs(q)); }
    catch (err) { console.error('노래 검색 오류:', err); setSearchErr('검색이 안 됐어요. 잠시 뒤 다시 해 주세요.'); }
    finally { setSearching(false); }
  };

  const choose = (s) => {
    stopAudio();
    setSong(s); setPics(pickPics()); setState('idle'); setT(0); setDur(FALLBACK_SEC); setAudioErr('');
  };

  // iOS는 탭 안에서 동기로 play()해야 소리가 난다 → Audio 생성과 play를 이 핸들러 안에서 바로.
  const play = () => {
    if (!song) return;
    let a = audioRef.current;
    if (!a || state === 'ended') {
      stopAudio();
      a = new Audio(song.preview);
      a.preload = 'auto';
      a.onloadedmetadata = () => { if (Number.isFinite(a.duration) && a.duration > 3) setDur(a.duration); };
      a.onended = () => { setT(a.duration || dur); setState('ended'); };
      a.onerror = () => { setAudioErr('이 노래는 재생이 안 돼요. 다른 노래를 골라 주세요.'); setState('idle'); };
      audioRef.current = a;
      setT(0);
    }
    setAudioErr('');
    const pr = a.play();
    setState('playing');
    if (pr?.catch) pr.catch((err) => { console.error('재생 오류:', err); setAudioErr('재생을 시작하지 못했어요. 한 번 더 눌러 주세요.'); setState('paused'); });
  };
  const pause = () => { audioRef.current?.pause(); setState('paused'); };
  const reshuffle = () => {
    stopAudio(); setPics(pickPics()); setT(0); setState('idle');
  };

  const n = pics.length;
  const per = n ? dur / Math.min(n, SLIDES) : dur;
  const idx = n ? Math.min(n - 1, Math.floor(t / per)) : 0;
  const progress = Math.min(1, t / dur);
  const started = state !== 'idle' || t > 0;

  return (
    <Box sx={{ px: 2, pb: 4, maxWidth: 480, mx: 'auto' }}>
      {/* 노래 검색 */}
      <Box component="form" onSubmit={doSearch} sx={{ display: 'flex', gap: 1, mb: 1.5 }}>
        <InputBase
          value={term} onChange={(e) => setTerm(e.target.value)} placeholder="노래 제목이나 가수"
          inputProps={{ enterKeyHint: 'search', 'aria-label': '노래 검색' }}
          sx={{ flex: 1, px: 1.5, height: 44, borderRadius: '12px', bgcolor: B.surface, border: `1.5px solid ${alpha(B.pants, 0.25)}`, fontSize: 16 }}
        />
        <Button type="submit" variant="contained" disabled={searching || !term.trim()}
          sx={{ minWidth: 64, height: 44, borderRadius: '12px', bgcolor: B.pants, fontWeight: 700, boxShadow: 'none' }}>
          {searching ? <CircularProgress size={18} sx={{ color: '#fff' }} /> : '찾기'}
        </Button>
      </Box>
      {searchErr && <Typography sx={{ fontSize: 13, color: B.error, mb: 1 }}>{searchErr}</Typography>}

      {/* 검색 결과 */}
      {results && !song && (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
          {results.length === 0 && <Typography sx={{ fontSize: 14, color: 'text.secondary', textAlign: 'center', py: 3 }}>미리듣기가 있는 노래를 못 찾았어요. 다른 이름으로 찾아 보세요.</Typography>}
          {results.map((s) => (
            <Box key={s.id} component="button" type="button" onClick={() => choose(s)}
              sx={{ display: 'flex', alignItems: 'center', gap: 1.25, p: 1, border: 'none', borderRadius: '12px', bgcolor: B.surface, textAlign: 'left', cursor: 'pointer', color: 'inherit', font: 'inherit', minHeight: 60 }}>
              <Box component="img" src={s.small} alt="" loading="lazy" sx={{ width: 48, height: 48, borderRadius: '8px', objectFit: 'cover', flexShrink: 0, bgcolor: alpha(B.pants, 0.1) }} />
              <Box sx={{ minWidth: 0, flex: 1 }}>
                <Typography sx={{ fontSize: 15, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.title}</Typography>
                <Typography sx={{ fontSize: 13, color: 'text.secondary', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.artist}</Typography>
              </Box>
              <Typography sx={{ fontSize: 13, fontWeight: 700, color: B.pants, flexShrink: 0 }}>고르기</Typography>
            </Box>
          ))}
        </Box>
      )}

      {!results && !song && (
        <Typography sx={{ fontSize: 14, color: 'text.secondary', textAlign: 'center', py: 4, lineHeight: 1.7 }}>
          노래를 고르면 우리 사진으로<br />30초 숏폼을 만들어 줘요 🎬
        </Typography>
      )}

      {/* 숏폼 */}
      {song && (
        <Box>
          {pool === null && !poolErr && <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress size={28} /></Box>}
          {poolErr && <Typography sx={{ fontSize: 14, color: B.error, textAlign: 'center', py: 4 }}>사진을 불러오지 못했어요.</Typography>}
          {pool && pool.length === 0 && <Typography sx={{ fontSize: 14, color: 'text.secondary', textAlign: 'center', py: 4 }}>아직 올린 사진이 없어요. 오늘의 기록이나 네컷에 사진을 올려 주세요.</Typography>}

          {pool && pool.length > 0 && (
            <Box
              onClick={() => (state === 'playing' ? pause() : play())}
              role="button" aria-label={state === 'playing' ? '일시정지' : '재생'}
              sx={{
                position: 'relative', mx: 'auto', overflow: 'hidden', borderRadius: '18px', bgcolor: '#111', cursor: 'pointer',
                width: 'min(100%, calc((100dvh - 260px) * 9 / 16))', aspectRatio: '9 / 16',
                WebkitTapHighlightColor: 'transparent', userSelect: 'none',
              }}
            >
              {pics.map((u, i) => {
                const on = i === idx;
                const near = Math.abs(i - idx) <= 1;
                return (
                  <Box key={`${u}_${i}`} sx={{ position: 'absolute', inset: 0, opacity: on ? 1 : 0, transition: 'opacity .8s ease', zIndex: on ? 2 : 1 }}>
                    {near && (
                      <Box component="img" src={u} alt="" draggable={false}
                        sx={{
                          position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover',
                          animation: on && started ? `${KB[i % KB.length]} ${per + 0.8}s ease-out both` : 'none',
                          animationPlayState: state === 'playing' ? 'running' : 'paused',
                          '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
                        }} />
                    )}
                  </Box>
                );
              })}

              {/* 진행 막대 */}
              <Box sx={{ position: 'absolute', top: 10, left: 10, right: 10, height: 3, borderRadius: 2, bgcolor: 'rgba(255,255,255,.3)', zIndex: 5, overflow: 'hidden' }}>
                <Box sx={{ height: '100%', width: `${progress * 100}%`, bgcolor: '#fff', transition: 'width .12s linear' }} />
              </Box>

              {/* 노래 정보 */}
              <Box sx={{ position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 5, p: 1.5, pt: 5, display: 'flex', alignItems: 'center', gap: 1, background: 'linear-gradient(transparent, rgba(0,0,0,.6))' }}>
                <Box component="img" src={song.small} alt="" sx={{ width: 36, height: 36, borderRadius: '6px', flexShrink: 0 }} />
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={{ color: '#fff', fontSize: 14, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>🎵 {song.title}</Typography>
                  <Typography sx={{ color: 'rgba(255,255,255,.8)', fontSize: 12, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{song.artist}</Typography>
                </Box>
              </Box>

              {/* 재생/멈춤/끝 표시 */}
              {state !== 'playing' && (
                <Box sx={{ position: 'absolute', inset: 0, zIndex: 6, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 1, bgcolor: 'rgba(0,0,0,.25)' }}>
                  <Box sx={{ width: 68, height: 68, borderRadius: '50%', bgcolor: 'rgba(255,255,255,.9)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, color: '#222' }}>
                    {state === 'ended' ? '↻' : '▶'}
                  </Box>
                  <Typography sx={{ color: '#fff', fontSize: 13, fontWeight: 700, textShadow: '0 1px 4px rgba(0,0,0,.5)' }}>
                    {state === 'ended' ? '한 번 더 보기' : state === 'paused' ? '이어서 보기' : '눌러서 재생'}
                  </Typography>
                </Box>
              )}
            </Box>
          )}

          {audioErr && <Typography sx={{ fontSize: 13, color: B.error, textAlign: 'center', mt: 1 }}>{audioErr}</Typography>}

          <Box sx={{ display: 'flex', gap: 1, mt: 1.5 }}>
            <Button fullWidth variant="outlined" onClick={reshuffle} disabled={!pool?.length}
              sx={{ height: 44, borderRadius: '12px', fontWeight: 700, borderColor: alpha(B.pants, 0.4), color: B.pants }}>🔀 사진 다시 섞기</Button>
            <Button fullWidth variant="outlined" onClick={() => { stopAudio(); setSong(null); setState('idle'); setT(0); }}
              sx={{ height: 44, borderRadius: '12px', fontWeight: 700, borderColor: alpha(B.pants, 0.4), color: B.pants }}>🎵 다른 노래</Button>
          </Box>
          <Typography sx={{ fontSize: 12, color: 'text.secondary', textAlign: 'center', mt: 1 }}>
            미리듣기 30초 · 사진 {pool?.length ?? 0}장 중 {n}장 랜덤
          </Typography>
        </Box>
      )}
    </Box>
  );
}
