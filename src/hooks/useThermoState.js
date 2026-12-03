import { createContext, useContext, useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';

// thermoState/jisu_hyunha 실시간 구독(App 최상단 1곳) → 잠금 판정·구해주기 카드·온도계 화면이 같이 쓴다.
// undefined = 아직 모름(잠금 화면을 성급히 띄우지 않음), {} = 문서 없음(첫 배포 직후).
export const ThermoContext = createContext(undefined);
export const useThermo = () => useContext(ThermoContext);

export function useThermoState(currentUser) {
  const [state, setState] = useState(undefined);
  useEffect(() => {
    if (!currentUser) return undefined;
    return onSnapshot(doc(db, 'thermoState', 'jisu_hyunha'),
      (snap) => setState(snap.exists() ? snap.data() : {}),
      () => { /* 읽기 실패: 마지막 값 유지 */ });
  }, [currentUser]);
  return currentUser ? state : undefined;
}
