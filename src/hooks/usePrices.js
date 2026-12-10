import { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { applyPrices } from '../lib/priceOverride';

// 관리자가 바꾼 가격(appConfig/prices)을 실시간으로 받아 상점 가격에 덮어쓴다. 문서가 없으면 기본 가격.
export function usePrices(user) {
  const [items, setItems] = useState({});
  useEffect(() => { if (!user) return undefined; return onSnapshot(doc(db, 'appConfig', 'prices'), (snap) => {
    const d = snap.exists() ? snap.data()?.items ?? {} : {};
    applyPrices(d); setItems(d);
  }, () => {}); }, [user]);
  return items;
}
