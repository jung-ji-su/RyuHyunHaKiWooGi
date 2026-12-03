import { useState, useEffect, useCallback } from 'react';
import { doc, onSnapshot, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { seasonFor, kstYmd, SEASONS } from '../lib/xmas';

const STORAGE_KEY = 'colorMode'; // 'light' | 'dark' | 'system'
// 시즌 테마(지금은 크리스마스뿐) — 라이트/다크와 직교한다. 시즌이 켜져 있어도 낮/밤(라이트/다크)은
// 그대로 고를 수 있고, CSS는 [data-theme] 위에 [data-season]을 겹쳐서 값만 덮어쓴다.
// 시즌은 날짜로 자동 결정된다(lib/xmas.js seasonFor): 12월(KST)엔 크리스마스, 1/1부터 자동 해제.
// 사용자가 더보기에서 직접 고른 값은 그 해 시즌 동안만 유효하다(SEASON_YEAR_KEY에 고른 해를 같이 저장).
const SEASON_KEY = 'seasonTheme'; // 'christmas' | 'sakura' | 'none' (사용자 선택)
const SEASON_YEAR_KEY = 'seasonThemeYear';
// 전역 테마(2026-12-03): 화면 모드·시즌 테마는 지수만 고르고, appConfig/theme 한 문서로 두 사람 화면에 똑같이 적용된다.
//  - 지수가 바꾸면 그 필드만 merge로 저장(colorMode / season+seasonYear). 문서 통째 덮어쓰기 없음.
//  - 모두 구독하고, 문서에 값이 있으면 기기 로컬 값보다 우선한다(로컬에도 써 둬서 index.html 첫 페인트가 같은 값으로 시작).
//  - 문서에 아직 필드가 없으면 지수 기기의 현재 값으로 그 필드만 채운다(서버 응답일 때만, 캐시 응답으론 안 씀).
export const THEME_ADMIN = '지수';
const THEME_DOC = () => doc(db, 'appConfig', 'theme');
const MODES = ['light', 'dark', 'system'];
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
export function useColorMode(currentUser) {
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

  const isAdmin = currentUser === THEME_ADMIN;

  // 전역 테마 구독(로그인한 뒤에만 — 규칙상 두 사람만 읽을 수 있다)
  useEffect(() => {
    if (!currentUser) return undefined;
    return onSnapshot(THEME_DOC(), (snap) => {
      const d = snap.exists() ? snap.data() : {};
      if (MODES.includes(d.colorMode)) {
        setModeState(d.colorMode);
        try { localStorage.setItem(STORAGE_KEY, d.colorMode); } catch { /* 무시 */ }
      }
      if (SEASONS.includes(d.season)) {
        const y = d.seasonYear != null ? String(d.seasonYear) : null;
        try { localStorage.setItem(SEASON_KEY, d.season); if (y) localStorage.setItem(SEASON_YEAR_KEY, y); } catch { /* 무시 */ }
        setSeasonState(seasonFor(Date.now(), d.season, y));
      }
      // 처음 한 번: 문서에 없는 필드만 지수 기기의 현재 값으로 채운다(필드 단위 merge)
      if (currentUser === THEME_ADMIN && !snap.metadata.fromCache) {
        const seed = {};
        if (!MODES.includes(d.colorMode)) { try { seed.colorMode = localStorage.getItem(STORAGE_KEY) || 'system'; } catch { seed.colorMode = 'system'; } }
        if (!SEASONS.includes(d.season)) {
          let s = null, y = null; try { s = localStorage.getItem(SEASON_KEY); y = localStorage.getItem(SEASON_YEAR_KEY); } catch { /* 무시 */ }
          if (SEASONS.includes(s)) { seed.season = s; seed.seasonYear = Number(y) || kstYmd().y; }
        }
        if (Object.keys(seed).length) setDoc(THEME_DOC(), { ...seed, updatedBy: THEME_ADMIN, updatedAt: serverTimestamp() }, { merge: true }).catch(() => {});
      }
    }, () => { /* 읽기 실패: 로컬 값 유지 */ });
  }, [currentUser]);

  const setMode = useCallback((next) => {
    setModeState(next);
    try { localStorage.setItem(STORAGE_KEY, next); } catch { /* 무시 */ }
    if (isAdmin) setDoc(THEME_DOC(), { colorMode: next, updatedBy: THEME_ADMIN, updatedAt: serverTimestamp() }, { merge: true }).catch(() => {});
  }, [isAdmin]);

  const setSeason = useCallback((next) => {
    const y = kstYmd().y;
    setSeasonState(next);
    try { localStorage.setItem(SEASON_KEY, next); localStorage.setItem(SEASON_YEAR_KEY, String(y)); } catch { /* 저장 실패해도 이번 세션엔 적용됨 */ }
    if (isAdmin) setDoc(THEME_DOC(), { season: next, seasonYear: y, updatedBy: THEME_ADMIN, updatedAt: serverTimestamp() }, { merge: true }).catch(() => {});
  }, [isAdmin]);

  // 설정 UI는 지수에게만 — 현하에게는 setter를 넘기지 않아 화면 모드/시즌 행과 홈 빠른 토글이 아예 안 보인다
  return { mode, effective, season, setMode: isAdmin ? setMode : null, setSeason: isAdmin ? setSeason : null };
}
