// 캘린더 연동(2026-12-08) — 오늘 일정에 따라 미니룸이 저절로 꾸며진다(저장 없음, 순수 함수).
// 앱엔 사귄 날·생일 데이터가 따로 없어서 캘린더 일정(schedules: title, category '기념일'|'데이트'|'개인일정', isImportant)만 본다.
// 우선순위(하나만): 생일 > 100일 단위·주년 > 기념일 > 데이트 > 중요 일정.
export const ROOM_EVENTS = {
  birthday: { emoji: '🎂', label: '생일 파티', banner: 'HAPPY BIRTHDAY' },
  hundred: { emoji: '🎈', label: '기념일 풍선', banner: 'CONGRATULATIONS' },
  anniv: { emoji: '💝', label: '기념일', banner: 'HAPPY ANNIVERSARY' },
  date: { emoji: '💕', label: '데이트 날', banner: 'DATE DAY' },
  star: { emoji: '⭐', label: '중요한 날', banner: 'SPECIAL DAY' },
};

const title = (s) => String(s?.title ?? '').trim();
const kindOf = (s) => {
  const t = title(s);
  if (/생일|생신|birthday/i.test(t)) return 'birthday';
  if (/\d+\s*00\s*일|\d+\s*주년/.test(t)) return 'hundred';
  if (s?.category === '기념일') return 'anniv';
  if (s?.category === '데이트') return 'date';
  if (s?.isImportant) return 'star';
  return null;
};
const RANK = ['birthday', 'hundred', 'anniv', 'date', 'star'];

// list: 오늘 날짜의 일정들(중복 가능 — id로 거른다) → { kind, titles[] } | null
export function roomEventOf(list) {
  const seen = new Set(), all = [];
  for (const s of Array.isArray(list) ? list : []) {
    if (!s || (s.id && seen.has(s.id))) continue;
    if (s.id) seen.add(s.id);
    const k = kindOf(s);
    if (k) all.push({ k, t: title(s) });
  }
  if (!all.length) return null;
  const kind = RANK.find((r) => all.some((a) => a.k === r));
  return { kind, titles: all.filter((a) => a.k === kind).map((a) => a.t).filter(Boolean) };
}
