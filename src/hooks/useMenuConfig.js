import { useEffect, useMemo, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { resolveMenu, readMenuCache, writeMenuCache } from '../lib/navMenu';

// 메뉴 구성(appConfig/menu)을 실시간 구독한다. 관리자가 저장하면 두 사람 화면에 바로 반영된다.
//  - 첫 화면/오프라인: localStorage 캐시 → 없으면 기본 구성
//  - 문서가 없거나 깨졌거나 읽기 실패: resolveMenu가 알아서 기본값/캐시로 떨어뜨린다(예외 없음)
export function useMenuConfig() {
  const [raw, setRaw] = useState(() => readMenuCache());
  useEffect(() => onSnapshot(doc(db, 'appConfig', 'menu'), (snap) => {
    if (snap.metadata.fromCache && !snap.exists()) return;       // 오프라인에서 "문서 없음"으로 캐시를 지우지 않는다
    const d = snap.exists() ? snap.data() : null;
    setRaw(d); writeMenuCache(d);
  }, () => { /* 읽기 실패: 캐시/기본값 유지 */ }), []);
  return useMemo(() => resolveMenu(raw), [raw]);
}
