import { collection, getDocs, query, orderBy, limit } from 'firebase/firestore';
import { db } from '../firebase';

// 우리 사진 목록 — 오늘의 기록(diaries.imageUrl) 최근 300편 + 네컷(photobooth.url) 최근 120장(최신순, 중복 제거).
// 단일 필드 정렬이라 복합 인덱스가 필요 없다. 페이지를 오가도 다시 읽지 않게 캐시(새로고침하면 다시 읽음).
let cache = null;
export async function loadPhotoPool() {
  if (cache) return cache;
  const [d, b] = await Promise.all([
    getDocs(query(collection(db, 'diaries'), orderBy('createdAt', 'desc'), limit(300))),
    getDocs(query(collection(db, 'photobooth'), orderBy('createdAt', 'desc'), limit(120))),
  ]);
  const ms = (t) => (t?.toMillis ? t.toMillis() : 0);
  const items = [];
  d.docs.forEach((x) => { const v = x.data(); if (typeof v.imageUrl === 'string' && v.imageUrl) items.push({ url: v.imageUrl, at: ms(v.createdAt) }); });
  b.docs.forEach((x) => { const v = x.data(); if (typeof v.url === 'string' && v.url) items.push({ url: v.url, at: ms(v.createdAt) }); });
  const seen = new Set();
  cache = items.sort((a, c) => c.at - a.at).map((i) => i.url).filter((u) => (seen.has(u) ? false : seen.add(u)));
  return cache;
}
