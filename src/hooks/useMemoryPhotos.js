import { useEffect, useMemo, useState } from 'react';
import { collection, onSnapshot, orderBy, query, where, limit, Timestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { toIso } from '../lib/date';

// 추억 캘린더(2026-12-03) — 보고 있는 달의 "사진 있는 날" 메타만 모은다(이미지는 MemoryViewer가 탭할 때 로드).
//  - 오늘의 기록(diaries.imageUrl): CoupleCalendar가 이미 구독 중인 최근 200편을 그대로 쓴다(추가 읽기 0).
//    보는 달이 그 200편보다 오래됐을 때만 그 달 범위를 따로 구독한다.
//  - 네컷(photobooth): 보는 달 범위만 구독(createdAt 단일 필드 범위 + 같은 필드 정렬 → 자동 인덱스, 복합 인덱스 불필요).
// 반환: { byDate: { 'YYYY-MM-DD': [{ key, url, kind, label, t }] }, counts: { iso: n } }

const DIARY_LOADED = 200;   // CoupleCalendar의 diaries limit과 같은 값
const tsMs = (v) => (v?.toMillis ? v.toMillis() : v?.seconds ? v.seconds * 1000 : v ? new Date(v).getTime() : NaN);

function monthRange(activeMonth) {
  const s = new Date(activeMonth.getFullYear(), activeMonth.getMonth(), 1);
  const e = new Date(activeMonth.getFullYear(), activeMonth.getMonth() + 1, 1);
  return { s, e, key: `${s.getFullYear()}-${s.getMonth()}` };
}

function useMonthDocs(coll, activeMonth, enabled, max) {
  const { s, e, key } = monthRange(activeMonth);
  const [res, setRes] = useState({ key: null, docs: [] });
  useEffect(() => {
    if (!enabled) return undefined;
    const q = query(collection(db, coll),
      where('createdAt', '>=', Timestamp.fromDate(s)), where('createdAt', '<', Timestamp.fromDate(e)),
      orderBy('createdAt'), limit(max));
    return onSnapshot(q,
      (snap) => setRes({ key, docs: snap.docs.map((d) => ({ id: d.id, ...d.data() })) }),
      (err) => console.error(`추억 사진(${coll}) 구독 실패:`, err));
    // s/e는 key에서 결정된다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [coll, key, enabled, max]);
  return res.key === key ? res.docs : [];
}

export function useMemoryPhotos(diaries, activeMonth) {
  const { s } = monthRange(activeMonth);
  // 불러온 일기 200편이 이 달 시작보다 늦게부터라면(= 이 달 일기가 잘렸을 수 있음) 그 달 범위를 따로 읽는다
  const oldest = diaries.length ? tsMs(diaries[diaries.length - 1].createdAt) : NaN;
  const needOld = diaries.length >= DIARY_LOADED && Number.isFinite(oldest) && oldest > s.getTime();
  const oldDiaries = useMonthDocs('diaries', activeMonth, needOld, 300);
  const booth = useMonthDocs('photobooth', activeMonth, true, 60);

  return useMemo(() => {
    const byDate = {};
    const add = (t, item) => {
      if (!Number.isFinite(t) || !item.url) return;
      const iso = toIso(new Date(t));
      (byDate[iso] ||= []).push({ ...item, t });
    };
    const seen = new Set();
    for (const d of [...diaries, ...(needOld ? oldDiaries : [])]) {
      if (!d.imageUrl || seen.has(d.id)) continue;
      seen.add(d.id);
      add(tsMs(d.createdAt), { key: `d_${d.id}`, url: d.imageUrl, kind: 'diary', label: `📝 오늘의 기록 · ${d.author ?? ''}` });
    }
    for (const b of booth) {
      add(tsMs(b.createdAt), { key: `b_${b.id}`, url: b.url, kind: 'booth', label: b.duo ? '🎞️ 네컷 · 둘이 찍기' : `🎞️ 네컷 · ${b.createdBy ?? ''}` });
    }
    const counts = {};
    for (const iso of Object.keys(byDate)) {
      byDate[iso].sort((a, b) => a.t - b.t);
      counts[iso] = byDate[iso].length;
    }
    return { byDate, counts };
  }, [diaries, oldDiaries, needOld, booth]);
}
