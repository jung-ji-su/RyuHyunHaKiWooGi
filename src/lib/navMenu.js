// 메뉴 구성(하단 탭 / 더보기 / 숨김) — 카탈로그는 코드에, Firestore(appConfig/menu)에는 id 목록만 저장한다.
//  - 카탈로그에 없는 id(예: 코드째 삭제된 옛 기능)는 설정에 있어도 무시된다 → 존재하지 않는 메뉴는 켤 수 없다.
//  - 라우트(App.jsx)는 설정과 무관하게 항상 등록돼 있다 → 숨긴 메뉴도 알림 딥링크/주소로는 열린다.
//  - 홈은 항상 맨 왼쪽, 더보기는 항상 맨 오른쪽(둘 다 설정 대상이 아님). 가운데 탭은 TAB_MIN~TAB_MAX개.
//  - 관리자 패널 진입(지수의 더보기 항목)도 설정과 무관하게 항상 있다.
import { ROUTES } from './constants';

export const TAB_MIN = 3, TAB_MAX = 5;
export const LABEL_MAX = 5;       // 7칸 탭바(402px)에서 한 줄에 들어가는 길이
export const EMOJI_MAX = 8;       // 코드포인트 수(ZWJ 조합 이모지 허용)

// tabLabel: 탭바에 쓰는 짧은 이름 / name: 더보기 카드의 이름 / sub: 더보기 카드 부제
export const NAV_CATALOG = [
  { id: 'schedule',   path: ROUTES.SCHEDULE,   emoji: '📅', tabLabel: '일정',   name: '일정 보기',   sub: '등록된 일정 한눈에',   color: 'var(--c-pants)' },
  { id: 'diary',      path: ROUTES.DIARY,      emoji: '📖', tabLabel: '기록',   name: '전체 기록',   sub: '우리의 소중한 기록',   color: 'var(--c-pants)' },
  { id: 'tamagotchi', path: ROUTES.TAMAGOTCHI, emoji: '🐹', tabLabel: '햄찌',   name: '햄찌',        sub: '커플 펫 키우기 대결',  color: '#7B4FA6' },
  { id: 'village',    path: ROUTES.VILLAGE,    emoji: '🏡', tabLabel: '마을',   name: '햄찌 마을',   sub: '우리 햄찌들의 마을',   color: '#7B4FA6' },
  { id: 'thermo',     path: ROUTES.THERMO,     emoji: '🌡️', tabLabel: '온도계', name: '감정 온도계', sub: '오늘 온도 기록',       color: 'var(--c-accent)' },
  { id: 'bucket',     path: ROUTES.BUCKET,     emoji: '🪣', tabLabel: '버킷',   name: '버킷리스트',  sub: '같이 이루고 싶은 것',  color: 'var(--c-success)' },
  { id: 'coupons',    path: ROUTES.COUPONS,    emoji: '🎟️', tabLabel: '쿠폰',   name: '쿠폰북',      sub: '사용 가능한 쿠폰',     color: 'var(--c-accent)' },
  { id: 'letter',     path: ROUTES.LETTER,     emoji: '💌', tabLabel: '편지',   name: '몰래 편지함', sub: '깜짝 편지 보내기',     color: '#FF8FAB' },
  { id: 'hamzzigawang', path: ROUTES.HAMZZIGAWANG, emoji: '👑', tabLabel: '가왕',   name: '햄찌가왕',    sub: '받은 목소리 모아 듣기', color: '#7B4FA6' },
  { id: 'photobooth', path: ROUTES.PHOTOBOOTH, emoji: '📸', tabLabel: '네컷',   name: '네컷 사진',   sub: '프레임 끼워 인생네컷', color: '#FF8FAB' },
  { id: 'shorts',     path: ROUTES.SHORTS,     emoji: '🎬', tabLabel: '숏폼',   name: '우리 숏폼',   sub: '노래 + 우리 사진 30초', color: '#FF8FAB' },
];
const KNOWN = new Map(NAV_CATALOG.map((i) => [i.id, i]));

// 설정이 없을 때(또는 깨졌을 때) 쓰는 기본 구성 = 예전 하단 탭 + 더보기 3개
export const DEFAULT_MENU = {
  tabs: ['schedule', 'diary', 'tamagotchi', 'thermo', 'bucket'],
  drawer: ['coupons', 'letter', 'photobooth'],
  hidden: [],
  overrides: {},
};

const cleanLabel = (v) => (typeof v === 'string' ? v.trim().slice(0, LABEL_MAX) : '');
const cleanEmoji = (v) => (typeof v === 'string' ? Array.from(v.trim()).slice(0, EMOJI_MAX).join('') : '');

// 저장된 값(raw, 신뢰하지 않음) → 화면에 쓸 안전한 구성. 어떤 입력이 와도 예외 없이 유효한 구성을 돌려준다.
export function resolveMenu(raw) {
  const src = raw && typeof raw === 'object' && Array.isArray(raw.tabs) ? raw : DEFAULT_MENU;
  const seen = new Set();
  const pick = (arr) => (Array.isArray(arr) ? arr : []).filter((id) => typeof id === 'string' && KNOWN.has(id) && !seen.has(id) && (seen.add(id), true));
  let tabs = pick(src.tabs);                 // 우선순위: 탭 > 더보기 > 숨김 (중복 id는 앞쪽만 인정)
  let drawer = pick(src.drawer);
  const hidden = pick(src.hidden);
  drawer = drawer.concat(NAV_CATALOG.map((i) => i.id).filter((id) => !seen.has(id) && seen.add(id)));   // 어디에도 없는 항목은 더보기 끝에
  if (tabs.length > TAB_MAX) { drawer = tabs.slice(TAB_MAX).concat(drawer); tabs = tabs.slice(0, TAB_MAX); }
  while (tabs.length < TAB_MIN && (drawer.length || hidden.length)) tabs.push(drawer.length ? drawer.shift() : hidden.shift());
  const ov = src.overrides && typeof src.overrides === 'object' ? src.overrides : {};
  const make = (id) => {
    const base = KNOWN.get(id), o = ov[id] && typeof ov[id] === 'object' ? ov[id] : {};
    const label = cleanLabel(o.label), emoji = cleanEmoji(o.emoji);
    return { ...base, emoji: emoji || base.emoji, tabLabel: label || base.tabLabel, name: label || base.name, customized: !!(label || emoji) };
  };
  return { tabs: tabs.map(make), drawer: drawer.map(make), hidden: hidden.map(make) };
}

// 관리자 편집용: 해석된 구성 → 편집 가능한 행 목록(탭→더보기→숨김 순)
export function toRows(menu) {
  const row = (place) => (i) => ({ id: i.id, place, label: i.customized && i.tabLabel !== KNOWN.get(i.id).tabLabel ? i.tabLabel : '', emoji: i.emoji !== KNOWN.get(i.id).emoji ? i.emoji : '' });
  return [...menu.tabs.map(row('tab')), ...menu.drawer.map(row('drawer')), ...menu.hidden.map(row('hidden'))];
}

// 편집 행 → Firestore에 저장할 문서(기본과 같은 값은 overrides에 넣지 않는다)
export function rowsToDoc(rows) {
  const ids = (p) => rows.filter((r) => r.place === p).map((r) => r.id);
  const overrides = {};
  rows.forEach((r) => {
    const label = cleanLabel(r.label), emoji = cleanEmoji(r.emoji), base = KNOWN.get(r.id);
    const o = {};
    if (label && label !== base.tabLabel) o.label = label;
    if (emoji && emoji !== base.emoji) o.emoji = emoji;
    if (Object.keys(o).length) overrides[r.id] = o;
  });
  return { version: 1, tabs: ids('tab'), drawer: ids('drawer'), hidden: ids('hidden'), overrides };
}

// 편집 행으로 미리보기/화면에 쓸 구성 만들기(저장 전 미리보기)
export const resolveRows = (rows) => resolveMenu(rowsToDoc(rows));

const CACHE_KEY = 'menuConfigCache';
export const readMenuCache = () => { try { const s = localStorage.getItem(CACHE_KEY); return s ? JSON.parse(s) : null; } catch { return null; } };
export const writeMenuCache = (d) => { try { if (d) localStorage.setItem(CACHE_KEY, JSON.stringify(d)); else localStorage.removeItem(CACHE_KEY); } catch { /* 저장 불가 환경은 무시 */ } };
