// 종점 없는 열차 확대 화면 공용 훅(2026-12-21) — 컴포넌트 파일과 나눠 둔다(fast refresh).
import { useEffect, useRef, useState } from 'react';
import { buzz } from '../fx';

// 덜컹(틀림): 흔들 번호 + 진동·소리
export const useRattle = () => { const [n, setN] = useState(0); return [n, () => { buzz('bad'); setN((v) => v + 1); }]; };
// 처음 열어 본 순간 표시(힌트 단계용)
export const useSeen = (api, k, on = true) => { useEffect(() => { if (on && !api.flag(k)) api.set(k); }, [on]); };   // eslint-disable-line react-hooks/exhaustive-deps
// 움직이는 동안 다시 누른 건 무시 — 연타해도 움직임이 겹쳐 쌓이지 않게
export const useBusy = () => { const b = useRef(false), t = useRef(null); useEffect(() => () => clearTimeout(t.current), []); return (ms, f) => { if (b.current) return false; b.current = true; t.current = setTimeout(() => { b.current = false; f?.(); }, ms); return true; }; };
export const won = (api) => { buzz('good'); api.quake(); };

