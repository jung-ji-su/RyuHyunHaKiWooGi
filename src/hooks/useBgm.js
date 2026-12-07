import { useCallback, useEffect, useRef, useState } from 'react';

// ─────────────────────────────── BGM ───────────────────────────────
// 오디오 요소는 하나만 쓴다: iOS는 사용자가 한 번 눌러 재생한 요소만 나중에 코드로 다시 틀 수 있다.
// 처음 자동 재생이 막히면(대부분의 iPhone) 화면을 아무 데나 한 번 누르는 순간(touchend/click, 제스처 안에서 동기 호출) 시작한다.
// ■로 끄면 기기에 기억(bgmMuted)해서 다음에 들어와도 조용하다.
export function useBgm(songs, homeKey) {
  const aRef = useRef(null);
  const ids = songs.map((s) => s.id).join('|');
  const key = `${homeKey}#${ids}`;
  const [pos, setPos] = useState({ key, i: 0 });
  const idx = pos.key === key && pos.i < songs.length ? pos.i : 0;
  const [muted, setMuted] = useState(() => { try { return localStorage.getItem('bgmMuted') === '1'; } catch { return false; } });
  const [playing, setPlaying] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [err, setErr] = useState('');
  const ducked = useRef(false), resume = useRef(false), fails = useRef(0);
  const songsRef = useRef(songs);
  useEffect(() => { songsRef.current = songs; });
  const audio = () => {
    if (!aRef.current) {
      const a = new Audio(); a.preload = 'auto'; a.volume = 0.7;
      a.addEventListener('playing', () => { setPlaying(true); setBlocked(false); fails.current = 0; setErr(''); });
      a.addEventListener('pause', () => setPlaying(false));
      aRef.current = a;
    }
    return aRef.current;
  };
  const tryPlay = (a) => a.play().then(() => setBlocked(false)).catch((e) => { if (e?.name === 'NotAllowedError') setBlocked(true); });

  useEffect(() => {
    const a = audio(), list = songsRef.current, s = list[idx];
    if (!s) { a.pause(); a.removeAttribute('src'); return undefined; }
    if (a.src !== s.preview) a.src = s.preview;
    a.loop = list.length === 1;
    a.onended = () => setPos({ key, i: (idx + 1) % list.length });
    a.onerror = () => {
      fails.current += 1;
      if (fails.current >= list.length) { setErr('이 곡을 재생할 수 없어요'); return; }
      setPos({ key, i: (idx + 1) % list.length });
    };
    if (!muted && !ducked.current) tryPlay(a);
    return undefined;
  }, [key, idx, muted]);   // 곡이 바뀔 때만

  // 자동 재생이 막혔으면 다음 터치에서 시작
  useEffect(() => {
    if (!blocked || muted) return undefined;
    const go = () => { const a = aRef.current; if (a && a.src && !ducked.current) tryPlay(a); };
    document.addEventListener('touchend', go, { capture: true, once: true });
    document.addEventListener('click', go, { capture: true, once: true });
    return () => { document.removeEventListener('touchend', go, { capture: true }); document.removeEventListener('click', go, { capture: true }); };
  }, [blocked, muted]);

  // 화면을 내리면 멈추고, 돌아오면 이어서
  useEffect(() => {
    const onVis = () => {
      const a = aRef.current; if (!a) return;
      if (document.visibilityState === 'hidden') { resume.current = !a.paused; a.pause(); }
      else if (resume.current) { resume.current = false; tryPlay(a); }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);
  useEffect(() => () => { const a = aRef.current; if (a) { a.onended = null; a.onerror = null; a.pause(); a.removeAttribute('src'); a.load(); } }, []);

  const save = (m) => { setMuted(m); try { localStorage.setItem('bgmMuted', m ? '1' : '0'); } catch { /* 저장 못 해도 이번엔 동작 */ } };
  const toggle = () => {
    const a = audio();
    if (!songsRef.current.length) return;
    if (!a.paused) { a.pause(); save(true); return; }
    save(false); ducked.current = false;
    if (a.src) tryPlay(a);   // 누른 순간(제스처 안)에 바로 튼다
  };
  const step = (d) => {
    const n = songsRef.current.length; if (n < 2) return;
    const i = (idx + d + n) % n, a = audio(), s = songsRef.current[i];
    fails.current = 0; setErr('');
    a.src = s.preview; save(false); tryPlay(a);   // 제스처 안에서 바로(효과는 같은 주소라 다시 안 바꾼다)
    setPos({ key, i });
  };
  const duck = useCallback(() => { ducked.current = true; aRef.current?.pause(); }, []);
  const unduck = useCallback(() => { ducked.current = false; const a = aRef.current; if (a && a.src && !muted) tryPlay(a); }, [muted]);
  return { song: songs[idx] ?? null, idx, count: songs.length, playing, blocked: blocked && !muted, muted, err, toggle, next: () => step(1), prev: () => step(-1), duck, unduck };
}

