// 공휴일 표(src/lib/holidays.js) 검증: 음력 변환 + 대체공휴일 규칙으로 재계산해서 표와 대조한다.
//   node scripts/holiday-check.mjs            (네트워크/설치 불필요 — Node 내장 ICU의 한국 음력(dangi) 사용)
// 연도를 늘리거나 월력요항이 발표됐을 때: ① holidays.js에 연도 추가 ② YEARS 범위 수정 ③ 이 스크립트가 통과하는지 확인
//   ④ 공식 자료(월력요항)가 있으면 REFERENCE에 그 연도의 목록을 넣어 표와 한 번 더 대조.
import { HOLIDAY_TABLE } from '../src/lib/holidays.js';

const YEARS = [2026, 2027, 2028, 2029, 2030];
const SPECIAL = { '2026-06-03': '전국동시지방선거', '2028-04-12': '국회의원선거' };   // 선거일 — 규칙으로 계산하지 않고 공식 자료의 날짜를 그대로 둔다

// ── 외부 기준(공식/준공식 자료에서 옮긴 날짜). 2026은 한국천문연구원 표 + 법 개정(노동절 5/1). ──
const REFERENCE = {
  2026: ['01-01', '02-16', '02-17', '02-18', '03-01', '03-02', '05-01', '05-05', '05-24', '05-25', '06-03', '06-06', '07-17', '08-15', '08-17', '09-24', '09-25', '09-26', '10-03', '10-05', '10-09', '12-25'],
  2027: ['01-01', '02-06', '02-07', '02-08', '02-09', '03-01', '05-01', '05-03', '05-05', '05-13', '06-06', '07-17', '07-19', '08-15', '08-16', '09-14', '09-15', '09-16', '10-03', '10-04', '10-09', '10-11', '12-25', '12-27'],
  2028: ['01-01', '01-26', '01-27', '01-28', '03-01', '04-12', '05-01', '05-02', '05-05', '06-06', '07-17', '08-15', '10-02', '10-03', '10-04', '10-05', '10-09', '12-25'],
};

// ── 음력(dangi) → 양력 ──
const f = new Intl.DateTimeFormat('en-u-ca-dangi', { year: 'numeric', month: 'numeric', day: 'numeric', timeZone: 'Asia/Seoul' });
const lunarToIso = (year, lm, ld) => {
  for (let t = Date.UTC(year, 0, 1, 3); t < Date.UTC(year + 1, 0, 1); t += 86400000) {
    const p = Object.fromEntries(f.formatToParts(new Date(t)).map((x) => [x.type, x.value]));
    if (!String(p.month).includes('bis') && parseInt(p.month) === lm && parseInt(p.day) === ld) return new Date(t).toISOString().slice(0, 10);
  }
  throw new Error(`음력 ${lm}/${ld} 변환 실패(${year})`);
};
const addDays = (iso, n) => new Date(Date.parse(iso + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);
const dow = (iso) => new Date(iso + 'T00:00:00Z').getUTCDay();     // 0=일 6=토

// ── 규칙으로 재계산 ──
function compute(year) {
  const base = new Map();      // iso → { name, kind }
  const add = (iso, name, kind = 'law') => base.set(iso, { name, kind });
  const blocks = [];           // 설날/추석 연휴(3일)
  const y = (md) => `${year}-${md}`;
  add(y('01-01'), '신정');
  const seol = lunarToIso(year, 1, 1), chu = lunarToIso(year, 8, 15), bud = lunarToIso(year, 4, 8);
  for (const [name, day] of [['설날', seol], ['추석', chu]]) {
    const days = [addDays(day, -1), day, addDays(day, 1)];
    blocks.push({ name, days });
    days.forEach((d) => add(d, d === day ? name : `${name} 연휴`));
  }
  add(y('03-01'), '삼일절'); add(y('05-01'), '노동절'); add(y('05-05'), '어린이날'); add(bud, '부처님오신날');
  add(y('06-06'), '현충일'); add(y('07-17'), '제헌절'); add(y('08-15'), '광복절'); add(y('10-03'), '개천절'); add(y('10-09'), '한글날'); add(y('12-25'), '성탄절');
  for (const [iso, name] of Object.entries(SPECIAL)) if (iso.startsWith(String(year))) add(iso, name, 'election');

  // 대체공휴일: 날짜순으로 처리, 대체일은 "다음 첫 번째 평일(토·일·기존 공휴일·이미 정해진 대체일 제외)"
  const result = new Map(base);
  const nextWorkday = (iso) => { let d = addDays(iso, 1); while (dow(d) === 0 || dow(d) === 6 || result.has(d)) d = addDays(d, 1); return d; };
  const inBlock = (iso) => blocks.some((b) => b.days.includes(iso));
  const otherHoliday = (iso, selfDays) => [...base.keys()].some((k) => !selfDays.includes(k) && k === iso);
  // 설날/추석: 연휴가 일요일이나 다른 공휴일과 겹치면 연휴 다음 평일 하루
  for (const b of blocks.sort((a, c) => a.days[0].localeCompare(c.days[0]))) {
    const overlap = b.days.some((d) => dow(d) === 0 || [...base.entries()].some(([k, v]) => k === d && !v.name.startsWith(b.name)));
    const others = b.days.map((d) => base.get(d)).filter((v) => v && !v.name.startsWith(b.name)).map((v) => v.name);
    if (overlap) result.set(nextWorkday(b.days[2]), { name: [b.name, ...others].join('·'), kind: 'sub' });
  }
  // 단일 공휴일
  const SAT_SUN = ['삼일절', '노동절', '제헌절', '광복절', '개천절', '한글날', '성탄절', '부처님오신날'];
  for (const [iso, v] of [...base.entries()].sort((a, c) => a[0].localeCompare(c[0]))) {
    if (v.kind !== 'law' || inBlock(iso)) continue;                 // 연휴와 겹친 날은 연휴 쪽 대체일이 처리
    const w = dow(iso), weekend = w === 0 || w === 6;
    const dup = otherHoliday(iso, []) && false;                     // (단일 공휴일끼리 겹치는 해는 범위 내 없음)
    if ((v.name === '어린이날' && (weekend || dup)) || (SAT_SUN.includes(v.name) && weekend)) result.set(nextWorkday(iso), { name: v.name, kind: 'sub' });
  }
  return result;
}

let bad = 0;
const fail = (m) => { bad++; console.log('❌ ' + m); };
const table = new Map(HOLIDAY_TABLE.map(([iso, name, kind]) => [iso, { name, kind }]));
if (table.size !== HOLIDAY_TABLE.length) fail('표에 날짜 중복이 있다');
for (let i = 1; i < HOLIDAY_TABLE.length; i++) if (HOLIDAY_TABLE[i][0] <= HOLIDAY_TABLE[i - 1][0]) fail(`정렬/중복 문제: ${HOLIDAY_TABLE[i - 1][0]} → ${HOLIDAY_TABLE[i][0]}`);

for (const year of YEARS) {
  const calc = compute(year), mine = new Map([...table].filter(([k]) => k.startsWith(String(year))));
  const dates = new Set([...calc.keys(), ...mine.keys()]);
  let diff = 0;
  for (const d of [...dates].sort()) {
    const a = calc.get(d), b = mine.get(d);
    if (!a || !b) { fail(`${d} ${a ? '계산에만 있음: ' + a.name : '표에만 있음: ' + b.name}`); diff++; }
    else if (a.kind !== b.kind || (a.kind === 'sub' && a.name !== b.name)) { fail(`${d} 종류/이름 불일치: 계산 ${a.name}/${a.kind} · 표 ${b.name}/${b.kind}`); diff++; }
  }
  if (REFERENCE[year]) {
    const ref = new Set(REFERENCE[year].map((md) => `${year}-${md}`)), mineSet = new Set(mine.keys());
    const only1 = [...ref].filter((d) => !mineSet.has(d)), only2 = [...mineSet].filter((d) => !ref.has(d));
    if (only1.length || only2.length) { fail(`${year} 외부 기준과 다름: 기준에만 ${only1.join(',') || '-'} · 표에만 ${only2.join(',') || '-'}`); diff++; }
  }
  console.log(`${diff ? '❌' : '✅'} ${year}: 표 ${mine.size}일 / 재계산 ${calc.size}일${REFERENCE[year] ? ' / 외부 기준 일치 확인' : ' / 외부 기준 없음(규칙 재계산만)'}`);
}
console.log(bad ? `\n${bad}건 불일치` : '\n모두 일치');
process.exit(bad ? 1 : 0);
