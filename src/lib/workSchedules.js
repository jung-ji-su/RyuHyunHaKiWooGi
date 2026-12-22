// 근무 스케줄 구독·기억(2026-12-22, WorkScheduleCalendar에서 옮김) — 홈(CoupleCalendar)이 이번 달을 미리, 근무 캘린더가 보이는 달을 구독한다.
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../firebase';
import { getCalendarDays } from './calendarGrid';
import { toIso } from './date';

export const COUPLE_ID = 'jisu_hyunha';
const KEY = 'workScheduleCache';
const readSaved = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };

// map: 지금까지 받은 날짜→근무 종류(서버가 확인한 값은 기기에도 저장 → 앱을 새로 켜도 바로 그림),
// confirmed: 이번 실행에서 서버가 확인해 준 격자 범위 키("from_to") — 확인 전엔 "불러오는 중".
export const wsCache = { map: readSaved(), confirmed: new Set() };

// 6주 격자 범위만 구독. 복합 인덱스 workSchedules(coupleId ASC, date ASC)가 필요(firestore.indexes.json). 인덱스가 아직 배포 전이면
// failed-precondition이 오는데, 그땐 예전 방식(전체 구독)으로 물러나 화면이 비지 않게 한다.
// 서버 확정 스냅샷이면 그 범위를 통째로 교체(삭제 반영), 캐시발(오프라인 등) 스냅샷이면 변경분만 반영 —
// 메모리 캐시가 비어 오는 빈 스냅샷이 기억해 둔 데이터를 지우거나 "일정 없음"으로 확정하지 않게.
// onChange(map, key): key는 서버가 확인했을 때만 온다.
export function subscribeWork(year, month, onChange) {
  const grid = getCalendarDays(year, month);
  const from = toIso(grid[0].date), to = toIso(grid[grid.length - 1].date);
  const key = `${from}_${to}`;
  const col = collection(db, 'workSchedules');
  const merge = (snap, lo, hi) => {
    const next = { ...wsCache.map }, server = !snap.metadata.fromCache;
    if (server) {
      for (const k of Object.keys(next)) if (lo == null || (k >= lo && k <= hi)) delete next[k];
      snap.docs.forEach((d) => { next[d.data().date] = d.data().type; });
    } else {
      snap.docChanges().forEach((ch) => {
        const v = ch.doc.data();
        if (ch.type === 'removed') delete next[v.date]; else next[v.date] = v.type;
      });
    }
    wsCache.map = next;
    if (server) {
      wsCache.confirmed.add(key);
      try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* 저장 못 해도 화면은 그대로 */ }
    }
    onChange?.(next, server ? key : null);
  };
  // includeMetadataChanges: 오프라인에서 먼저 온 캐시발 스냅샷과 서버 결과가 같으면(예: 둘 다 0건) 기본 설정에선
  // 서버 확인 스냅샷이 오지 않아 "불러오는 중"이 영원히 남는다 — fromCache true→false 전환도 받게 한다.
  const META = { includeMetadataChanges: true };
  let unsub = () => {}, dead = false;
  unsub = onSnapshot(
    query(col, where('coupleId', '==', COUPLE_ID), where('date', '>=', from), where('date', '<=', to)),
    META,
    (snap) => merge(snap, from, to),
    (err) => {
      if (dead) return;
      if (err?.code === 'failed-precondition') {
        console.warn('workSchedules 복합 인덱스 미배포 — 전체 구독으로 대체:', err.message);
        unsub = onSnapshot(query(col, where('coupleId', '==', COUPLE_ID)), META, (snap) => merge(snap, null, null), (e2) => console.error('근무 스케줄 구독 실패:', e2));
      } else console.error('근무 스케줄 구독 실패:', err);
    },
  );
  return () => { dead = true; unsub(); };
}
