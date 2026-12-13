import { useEffect, useRef, useState } from 'react';

// 장소 화면(텃밭·꽃밭·목장) 햄찌 일 흐름(2026-12-13):
// 일이 끝나도 그 자리에 머문다 → 다음 칸은 거기서 바로 걸어간다. 일하는 중에 누른 칸은 줄을 세워 차례로 한다.
// IDLE_MS 동안 아무 일도 없을 때만 집으로 걸어간다(그 걸음도 일로 쳐서, 걷는 중에 누른 칸은 도착한 뒤 바로 한다).
export const IDLE_MS = 6000;
export const WORK_SPEED = 2.3;   // 일하러 걸을 때 1px당 ms(예전 4.2~4.6의 약 2배 빠르게)

export default function useWorkFlow({ busyRef, setBusy, run, goHome }) {
  const q = useRef([]), idle = useRef(null), fn = useRef({ run, goHome });
  const [queued, setQueued] = useState([]);
  useEffect(() => { fn.current = { run, goHome }; });
  useEffect(() => () => clearTimeout(idle.current), []);
  const sync = () => setQueued(q.current.map((x) => x.i));
  const begin = () => { clearTimeout(idle.current); busyRef.current = true; setBusy(true); };
  const end = (atHome = false) => {
    busyRef.current = false; setBusy(false);
    clearTimeout(idle.current);
    let nx;
    while ((nx = q.current.shift())) { sync(); fn.current.run(nx); if (busyRef.current) return; }   // 할 일이 없어진 칸(이미 물 줌 등)은 건너뛴다
    if (!atHome) idle.current = setTimeout(() => { if (!busyRef.current && !q.current.length) fn.current.goHome(); }, IDLE_MS);
  };
  const enqueue = (job) => { if (q.current.some((x) => x.i === job.i)) return; q.current.push(job); sync(); };
  const clear = () => { q.current = []; sync(); clearTimeout(idle.current); };
  return { begin, end, enqueue, clear, queued };
}
