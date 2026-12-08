// 계절 이벤트(2026-12-09) — 날짜(KST)에 따라 미니룸 장식과 한정 아이템이 저절로 바뀐다. 순수 함수(저장 없음).
// 기간은 [start, end] 양끝 포함(ISO 날짜 문자열). 설날·추석은 holidays.js 표에서 그 해 연휴를 찾아 잡는다(표가 없는 해엔 없음).
// 겹치면 PRIORITY 순서(앞이 이김) — 2029년처럼 설날 연휴가 발렌타인과 겹치면 설날.
import { kstYmd } from './xmas.js';
import { HOLIDAY_TABLE } from './holidays.js';

export const SEASON_EVENTS = {
  christmas: { name: '크리스마스', emoji: '🎄', banner: 'MERRY CHRISTMAS' },
  seollal: { name: '설날', emoji: '🧧', banner: '새해 복 많이 받으세요' },
  valentine: { name: '발렌타인데이', emoji: '🍫', banner: 'HAPPY VALENTINE' },
  whiteday: { name: '화이트데이', emoji: '🍬', banner: 'HAPPY WHITE DAY' },
  spring: { name: '벚꽃 시즌', emoji: '🌸', banner: '봄이 왔어요' },
  halloween: { name: '할로윈', emoji: '🎃', banner: 'HAPPY HALLOWEEN' },
  chuseok: { name: '추석', emoji: '🌕', banner: '풍성한 한가위' },
};
export const PRIORITY = ['seollal', 'chuseok', 'christmas', 'valentine', 'whiteday', 'halloween', 'spring'];

const iso = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const addDays = (s, n) => { const [y, m, d] = s.split('-').map(Number); const t = new Date(Date.UTC(y, m - 1, d + n)); return iso(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()); };
const dayNum = (s) => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d) / 86400000; };

// 명절 연휴(대체공휴일 포함) — 그 해 표에서 이름에 word가 든 날의 처음·끝
function holidaySpan(year, word) {
  const days = HOLIDAY_TABLE.filter(([d, name]) => d.startsWith(`${year}-`) && name.includes(word)).map(([d]) => d).sort();
  return days.length ? [days[0], days[days.length - 1]] : null;
}

// 그 해의 기간. 없으면 null
export function seasonWindow(id, year) {
  switch (id) {
    case 'christmas': return [iso(year, 12, 1), iso(year, 12, 31)];
    case 'valentine': return [iso(year, 2, 7), iso(year, 2, 14)];
    case 'whiteday': return [iso(year, 3, 7), iso(year, 3, 14)];
    case 'spring': return [iso(year, 3, 25), iso(year, 4, 15)];
    case 'halloween': return [iso(year, 10, 24), iso(year, 10, 31)];
    case 'seollal': { const s = holidaySpan(year, '설날'); return s ? [addDays(s[0], -6), s[1]] : null; }
    case 'chuseok': { const s = holidaySpan(year, '추석'); return s ? [addDays(s[0], -5), s[1]] : null; }
    default: return null;
  }
}

// 지금 진행 중인 이벤트 { id, name, emoji, banner, start, end, daysLeft(오늘 포함 남은 날 - 1, 마지막 날 = 0) } | null
export function seasonOf(now = Date.now()) {
  const { y, iso: today } = kstYmd(now);
  for (const id of PRIORITY) {
    const w = seasonWindow(id, y);
    if (w && today >= w[0] && today <= w[1]) return { id, ...SEASON_EVENTS[id], start: w[0], end: w[1], daysLeft: dayNum(w[1]) - dayNum(today) };
  }
  return null;
}
export const seasonIdOf = (now = Date.now()) => seasonOf(now)?.id ?? null;

// 상점 배지: 마지막 날 "오늘까지", 아니면 "D-n"
export const leftLabel = (ev) => (!ev ? '' : ev.daysLeft <= 0 ? '오늘까지' : `D-${ev.daysLeft}`);

// 그 이벤트 기간 안인가(우선순위와 무관 — 겹쳐도 각자 한정 아이템은 판다)
export function inSeason(id, now = Date.now()) {
  const { y, iso: today } = kstYmd(now), w = seasonWindow(id, y);
  return !!w && today >= w[0] && today <= w[1];
}

// 한정 상품 배지 — 그 이벤트 기간 중이면 "🎄 D-n"(마지막 날 "오늘까지"), 아니면 ''
export function saleLabel(id, now = Date.now()) {
  const { y, iso: today } = kstYmd(now), w = seasonWindow(id, y);
  if (!w || today < w[0] || today > w[1]) return '';
  const left = dayNum(w[1]) - dayNum(today);
  return `${SEASON_EVENTS[id].emoji} ${left <= 0 ? '오늘까지' : `D-${left}`}`;
}
