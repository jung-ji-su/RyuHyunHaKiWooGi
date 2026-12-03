import { useState, useEffect, useCallback } from 'react';
import { seasonFor, kstYmd } from '../lib/xmas';

const STORAGE_KEY = 'colorMode'; // 'light' | 'dark' | 'system'
// 시즌 테마(지금은 크리스마스뿐) — 라이트/다크와 직교한다. 시즌이 켜져 있어도 낮/밤(라이트/다크)은
// 그대로 고를 수 있고, CSS는 [data-theme] 위에 [data-season]을 겹쳐서 값만 덮어쓴다.
// 시즌은 날짜로 자동 결정된다(lib/xmas.js seasonFor): 12월(KST)엔 크리스마스, 1/1부터 자동 해제.
// 사용자가 더보기에서 직접 고른 값은 그 해 시즌 동안만 유효하다(SEASON_YEAR_KEY에 고른 해를 같이 저장).
const SEASON_KEY = 'seasonTheme'; // 'christmas' | 'sakura' | 'none' (사용자 선택)
const SEASON_YEAR_KEY = 'seasonThemeYear';
const readSeason = () => {
  try { return seasonFor(Date.now(), localStorage.getItem(SEASON_KEY), localStorage.getItem(SEASON_YEAR_KEY)); } catch { return seasonFor(Date.now(), null, null); }
};
const THEME_COLORS = {
  'none:light': '#7B4FA6',
  'none:dark': '#241F2E',
  'christmas:light': '#2F7A5F',
  'christmas:dark': '#14231F',
  'sakura:light': '#D9668F',
  'sakura:dark': '#2A1D25',
};

function systemPrefersDark() {
  return typeof window !== 'undefined' && window.matchMedia
    && window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function resolveEffective(mode) {
  if (mode === 'light' || mode === 'dark') return mode;
  return systemPrefersDark() ? 'dark' : 'light';
}

// data-theme 속성과 PWA 상태바 theme-color를 실제로 적용.
// transition=true면 전환 순간에만 .theme-transitioning을 붙여 부드럽게 바뀌게 한다.
function applyTheme(effective, season, { transition = false } = {}) {
  const root = document.documentElement;
  if (transition) {
    root.classList.add('theme-transitioning');
    window.setTimeout(() => root.classList.remove('theme-transitioning'), 300);
  }
  root.setAttribute('data-theme', effective);
  if (season && season !== 'none') root.setAttribute('data-season', season);
  else root.removeAttribute('data-season');
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', THEME_COLORS[`${season || 'none'}:${effective}`] || THEME_COLORS['none:light']);
}

// 라이트/다크/시스템 전환 — 기본값은 시스템 설정을 따라가고, 사용자가 수동으로
// 고르면 localStorage에 저장돼 다음 방문에도 유지된다. index.html의 동기 스크립트가
// React 마운트 전에 같은 로직으로 한 번 먼저 적용해 두므로 첫 페인트에 깜빡임이 없다.
export function useColorMode() {
  const [mode, setModeState] = useState(() => {
    try { return localStorage.getItem(STORAGE_KEY) || 'system'; } catch { return 'system'; }
  });
  const [effective, setEffective] = useState(() => resolveEffective(mode));
  const [season, setSeasonState] = useState(readSeason);

  // 앱을 켜 둔 채 날짜가 바뀌어도(12/31→1/1) 다시 돌아왔을 때 시즌을 다시 판정
  useEffect(() => {
    const recheck = () => { if (document.visibilityState === 'visible') setSeasonState((cur) => { const n = readSeason(); return n === cur ? cur : n; }); };
    document.addEventListener('visibilitychange', recheck);
    window.addEventListener('focus', recheck);
    return () => { document.removeEventListener('visibilitychange', recheck); window.removeEventListener('focus', recheck); };
  }, []);

  useEffect(() => {
    const next = resolveEffective(mode);
    setEffective(next);
    applyTheme(next, season, { transition: true });
  }, [mode, season]);

  // mode가 'system'일 때만 OS 설정 변경을 실시간으로 반영
  useEffect(() => {
    if (mode !== 'system' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => {
      const next = resolveEffective('system');
      setEffective(next);
      applyTheme(next, season, { transition: true });
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [mode, season]);

  const setMode = useCallback((next) => {
    setModeState(next);
    try { localStorage.setItem(STORAGE_KEY, next); } catch {}
  }, []);

  const setSeason = useCallback((next) => {
    setSeasonState(next);
    try { localStorage.setItem(SEASON_KEY, next); localStorage.setItem(SEASON_YEAR_KEY, String(kstYmd().y)); } catch { /* 저장 실패해도 이번 세션엔 적용됨 */ }
  }, []);

  return { mode, effective, setMode, season, setSeason };
}
