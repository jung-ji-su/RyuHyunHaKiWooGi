// 밭 도우미(농부·정원사) 연출 — 길을 따라 구석구석 돌아다니다가 맡은 칸 옆에 서서 물뿌리개로 물 주기(그림만, 실제 물은 정산 트랜잭션에서).
// jobsOf(h) = 지금 h번 도우미가 물 줄 칸 번호들(최신 상태를 읽도록 매 렌더 ref로 갱신). 위치는 left/top px + transition.
import { useEffect, useRef, useState } from 'react';

export default function useFieldHelpers({ active, W, n, field, jobsOf, reduce }) {
  const [hands, setHands] = useState([]);
  const jobsRef = useRef(jobsOf), fieldRef = useRef(field);
  useEffect(() => { jobsRef.current = jobsOf; fieldRef.current = field; });
  useEffect(() => {
    if (!active || !W || !n) { setHands([]); return undefined; }   // eslint-disable-line react-hooks/set-state-in-effect -- 장소를 떠나면 비운다
    const f = fieldRef.current, ty = f.HL[0];
    const pos = Array.from({ length: n }, (_, h) => ({ x: W * (0.5 + h * 0.15), y: ty }));
    setHands(pos.map((p) => ({ ...p, mode: 'idle', flip: false, dur: 0 })));
    if (reduce) return undefined;
    let alive = true;
    const loops = [];
    const put = (h, v) => setHands((hs0) => hs0.map((x, k) => (k === h ? { ...x, ...v } : x)));
    const walk = (h, pts, done) => {
      let t = 0;
      pts.forEach((p) => {
        const from = pos[h], d = Math.round(Math.hypot(p.x - from.x, p.y - from.y) * 5.5) + 60;
        loops.push(setTimeout(() => { if (alive) put(h, { x: p.x, y: p.y, mode: 'walk', dur: d, ...(Math.abs(p.x - from.x) > 1 ? { flip: p.x < from.x } : {}) }); }, t));
        pos[h] = p; t += d;
      });
      loops.push(setTimeout(() => { if (alive) done(); }, t));
    };
    const roam = (h) => walk(h, f.routeTo(pos[h], f.wanderSpot()), () => { put(h, { mode: 'idle' }); loop(h); });
    const loop = (h) => {
      loops.push(setTimeout(() => {
        if (!alive) return;
        const mine = jobsRef.current(h) || [];
        if (!mine.length || document.hidden || Math.random() < 0.4) { roam(h); return; }   // 할 일이 없거나 가끔은 구석구석 산책
        const i = mine[Math.floor(Math.random() * mine.length)], st = f.standOf(i);
        walk(h, f.routeTo(pos[h], st), () => {
          put(h, { mode: 'water', flip: st.left, at: i });
          loops.push(setTimeout(() => { if (!alive) return; put(h, { mode: 'idle', at: null }); roam(h); }, 1900));
        });
      }, 1200 + Math.random() * 2000 + h * 500));
    };
    for (let h = 0; h < n; h++) loop(h);
    return () => { alive = false; loops.forEach(clearTimeout); };
  }, [active, W, n, reduce]);
  return hands;
}
