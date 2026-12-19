// 부리부리랜드 확대 화면 훅(2026-12-19)
import { useEffect, useState } from 'react';
import { buzz } from '../fx';

// 덜컹(틀림): 흔들 번호 + 진동·소리
export const useRattle = () => { const [n, setN] = useState(0); return [n, () => { buzz('bad'); setN((v) => v + 1); }]; };
// 처음 열어 본 순간 표시(힌트 단계용)
export const useSeen = (api, k) => { useEffect(() => { if (!api.flag(k)) api.set(k); }, []); };   // eslint-disable-line react-hooks/exhaustive-deps
