// 감정 온도계 리뉴얼(2026-12-03) — "오늘의 질문"에 답하면 +1°, 안 하면 다음 날 0시 정산에서 −2°, 0°면 앱 잠금.
// 온도·잠금은 **서버만** 바꾼다(클라이언트는 읽기만). 날짜는 전부 서버 시계의 KST — 폰 시계를 바꿔도 영향 없음.
// 모든 함수는 (db = admin.firestore(), …, now = new Date())를 받는다 — 테스트(thermo.test.js)가 now를 주입해 날짜를 시뮬레이션한다.
//
// 중복 감점 방지: 사람마다 lastSettled(정산 끝난 마지막 날짜)를 두고, "날짜별 감점 + lastSettled 갱신"을 한 트랜잭션에서 한다.
//   → 스케줄이 두 번 돌거나 동시에 돌아도 같은 날은 한 번만 깎인다(트랜잭션 충돌 시 재시도에서 이미 갱신된 lastSettled를 본다).
// 소급 금지: 처음 상태를 만들 때 lastSettled = startDate(배포일) → 감점은 배포 다음 날부터.
const admin = require("firebase-admin");
const { QUESTIONS } = require("./thermoQuestions");

const USERS = ["지수", "현하"];
const ADMIN = "지수";
const START_TEMP = 36.5;
const MAX_TEMP = 365;          // 하루 +1°면 약 1년(클라이언트 src/lib/thermoLevels.js와 같게)
const GAIN = 1;
const LOSS = 2;
const MAX_LEN = 100;
const CATCHUP_MAX = 60;          // 스케줄이 오래 멈췄을 때 한 번에 따라잡는 최대 일수(나머지는 다음 실행에서)
const STATE_PATH = "thermoState/jisu_hyunha";
const CONFIG_PATH = "appConfig/thermoQuestions";

const FV = () => admin.firestore.FieldValue;
const other = (u) => (u === "지수" ? "현하" : "지수");

function todayKST(now = new Date()) {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul" }).format(now);
}
function addDays(iso, n) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}
const round1 = (v) => Math.round(v * 10) / 10;
const clampTemp = (v) => Math.max(0, Math.min(MAX_TEMP, round1(v)));

class ThermoError extends Error {
  constructor(code, message) { super(message || code); this.code = code; }
}

// ── 질문 은행(코드 + 관리자 덮어쓰기) ────────────────────────────
// config: { edits: {id: text}, off: [id], extra: [{id, text}] }
function activeBank(config = {}, base = QUESTIONS) {
  const off = new Set(Array.isArray(config.off) ? config.off : []);
  const edits = config.edits && typeof config.edits === "object" ? config.edits : {};
  const extra = (Array.isArray(config.extra) ? config.extra : [])
    .filter((q) => q && typeof q.id === "string" && typeof q.text === "string" && q.text.trim())
    .map((q) => ({ id: q.id, cat: "extra", text: q.text.trim(), extra: true }));
  return [...base.map((q) => ({ ...q })), ...extra]
    .filter((q) => !off.has(q.id))
    .map((q) => (typeof edits[q.id] === "string" && edits[q.id].trim() ? { ...q, text: edits[q.id].trim() } : q))
    .map((q) => ({ ...q, text: normBlank(q.text) }));
}

// 결정론적 해시(FNV-1a) — 같은 날짜·사이클이면 항상 같은 값
function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

// 이번 사이클에서 아직 안 나온 질문 중 하나(관리자가 새로 넣은 질문 우선). 다 나왔으면 다음 사이클로.
function pickQuestion(date, qState, bank) {
  if (!bank.length) throw new ThermoError("no-questions", "질문이 없어요");
  let cycle = qState.qCycle || 1;
  let used = new Set(Array.isArray(qState.qUsed) ? qState.qUsed : []);
  let pool = bank.filter((q) => !used.has(q.id));
  if (!pool.length) { cycle += 1; used = new Set(); pool = bank; }
  const fresh = pool.filter((q) => q.extra);
  const from = fresh.length ? fresh : pool;
  const q = from[hash(`${date}|${cycle}`) % from.length];
  return { q, cycle, used: [...used, q.id] };
}

function newUser(today) {
  return { temp: START_TEMP, locked: false, lockedAt: null, lastSettled: today, streak: 0, bestStreak: 0, answered: 0, lastAnswered: null };
}
function newState(today) {
  return { startDate: today, 지수: newUser(today), 현하: newUser(today), qCycle: 1, qUsed: [], qLast: {} };
}

const customRef = (db, date) => db.doc(`thermoCustom/${date}`);
const CUSTOM_AHEAD = 30;   // 예약은 최대 30일 뒤까지(하루 1개)
// 빈칸 표기 통일: ___ / _____ 등 → ____ (화면이 ____로 빈칸을 그린다)
const normBlank = (t) => t.replace(/_{3,}/g, "____");
const refs = (db, date) => ({
  state: db.doc(STATE_PATH),
  config: db.doc(CONFIG_PATH),
  day: date ? db.doc(`thermoDays/${date}`) : null,
});
const logDoc = (db, tx, entry) => tx.set(db.collection("thermoLog").doc(), { ...entry, at: FV().serverTimestamp() });
const notify = (db, tx, writer, type, content) =>
  tx.set(db.collection("notifications").doc(), { writer, type, content, isRead: false, createdAt: FV().serverTimestamp() });

// 트랜잭션 안에서: 상태(없으면 생성 예정)와 오늘 질문 문서(없으면 생성 예정)를 읽는다. 쓰기는 commitDay가 한다.
async function readDay(tx, db, today, bankBase) {
  const r = refs(db, today);
  const [stSnap, daySnap, cfgSnap, cuSnap] = await Promise.all([tx.get(r.state), tx.get(r.day), tx.get(r.config), tx.get(customRef(db, today))]);
  const fresh = !stSnap.exists;
  const state = fresh ? newState(today) : stSnap.data();
  let day = daySnap.exists ? daySnap.data() : null;
  let dayNew = false, qPatch = null;
  if (!day && cuSnap.exists) {   // 예약된 직접 만든 질문이 그날 질문(자동 질문은 소모하지 않음)
    const c = cuSnap.data();
    day = { date: today, questionId: `c-${today}`, text: c.text, cycle: state.qCycle || 1, prevDate: null, answers: {}, bothAt: null, custom: { author: c.author } };
    dayNew = true;
  }
  if (!day) {
    const { q, cycle, used } = pickQuestion(today, state, activeBank(cfgSnap.exists ? cfgSnap.data() : {}, bankBase));
    const prevDate = (state.qLast || {})[q.id] || null;
    day = { date: today, questionId: q.id, text: q.text, cycle, prevDate, answers: {}, bothAt: null };
    dayNew = true;
    qPatch = { qCycle: cycle, qUsed: used, [`qLast.${q.id}`]: today };
  }
  return { r, state, fresh, day, dayNew, qPatch };
}
function commitDay(tx, { r, state, fresh, day, dayNew, qPatch }) {
  if (fresh) {
    const init = { ...state, updatedAt: FV().serverTimestamp() };
    if (qPatch) { init.qCycle = qPatch.qCycle; init.qUsed = qPatch.qUsed; init.qLast = { [day.questionId]: day.date }; }
    tx.set(r.state, init);
  } else if (qPatch) {
    tx.update(r.state, { ...qPatch, updatedAt: FV().serverTimestamp() });
  }
  if (dayNew) tx.set(r.day, { ...day, createdAt: FV().serverTimestamp() });
}

// 오늘 질문을 보장하고 { today, day, state } 반환(앱 열 때 호출). 상태가 없으면 36.5°로 만든다.
async function ensureToday(db, now = new Date(), opts = {}) {
  const today = todayKST(now);
  return runTx(db, async (tx) => {
    const ctx = await readDay(tx, db, today, opts.bank);
    commitDay(tx, ctx);
    return { today, day: ctx.day, state: ctx.state };
  });
}

// 답하기 — 새 답이면 +1°, 상대가 아직 안 답했으면 수정(온도 변화 없음), 둘 다 답한 뒤엔 수정 불가.
async function submitAnswer(db, user, rawText, now = new Date(), opts = {}) {
  if (!USERS.includes(user)) throw new ThermoError("bad-user", "잘못된 사용자예요");
  const text = typeof rawText === "string" ? rawText.trim() : "";
  if (!text) throw new ThermoError("empty", "답을 적어 주세요");
  if (text.length > MAX_LEN) throw new ThermoError("too-long", `${MAX_LEN}자까지 쓸 수 있어요`);
  const today = todayKST(now);
  return runTx(db, async (tx) => {
    const ctx = await readDay(tx, db, today, opts.bank);
    const me = ctx.state[user];
    if (me.locked) throw new ThermoError("locked", "체온이 0°라 잠겨 있어요");
    const mine = ctx.day.answers && ctx.day.answers[user];
    const theirs = ctx.day.answers && ctx.day.answers[other(user)];
    if (mine && theirs) throw new ThermoError("revealed", "둘 다 답해서 이제 못 고쳐요");
    commitDay(tx, ctx);
    if (mine) {   // 상대가 답하기 전 수정
      tx.update(ctx.r.day, { [`answers.${user}.text`]: text, [`answers.${user}.editedAt`]: FV().serverTimestamp() });
      return { ok: true, edited: true, temp: me.temp, today };
    }
    const temp = clampTemp(me.temp + GAIN);
    const streak = me.lastAnswered === addDays(today, -1) ? (me.streak || 0) + 1 : 1;
    const dayPatch = { [`answers.${user}`]: { text, at: FV().serverTimestamp() } };
    // 공개 알림은 둘 다 답한 순간 한 번만(첫 답 알림은 없음, 2026-12-03 사용자 결정). revealNotified로 중복 방지.
    const sendReveal = !!theirs && !ctx.day.revealNotified;
    if (theirs) dayPatch.bothAt = FV().serverTimestamp();
    if (sendReveal) dayPatch.revealNotified = true;
    if (ctx.dayNew) tx.set(ctx.r.day, { ...ctx.day, answers: { [user]: { text, at: FV().serverTimestamp() } }, bothAt: null, createdAt: FV().serverTimestamp() });
    else tx.update(ctx.r.day, dayPatch);
    const statePatch = {
      [`${user}.temp`]: temp, [`${user}.streak`]: streak, [`${user}.bestStreak`]: Math.max(me.bestStreak || 0, streak),
      [`${user}.answered`]: (me.answered || 0) + 1, [`${user}.lastAnswered`]: today, updatedAt: FV().serverTimestamp(),
    };
    if (ctx.fresh) {   // 이 트랜잭션에서 막 생성한 상태 → set으로 이미 썼으니 같은 값을 덮어 반영
      tx.set(ctx.r.state, { [user]: { ...me, temp, streak, bestStreak: Math.max(me.bestStreak || 0, streak), answered: (me.answered || 0) + 1, lastAnswered: today } }, { merge: true });
    } else tx.update(ctx.r.state, statePatch);
    logDoc(db, tx, { user, date: today, delta: GAIN, reason: "answer", tempAfter: temp, by: user });
    if (sendReveal) {
      // 알림 수신자 = writer의 상대 → 양쪽에 하나씩
      const first = other(user);
      notify(db, tx, user, "thermo_reveal", `${user}도 답했어요! 오늘 질문 답이 공개됐어요 🔓`);   // → 먼저 답한 사람
      notify(db, tx, first, "thermo_reveal", `오늘 질문 답이 공개됐어요! ${first}의 답을 확인해 봐요 🔓`);   // → 방금 답한 사람
    }
    return { ok: true, edited: false, temp, revealed: !!theirs, today };
  });
}

// 지난 질문에 늦게 답하기(문답집) — 그날 미션은 이미 끝났으니 온도·연속·감점은 전혀 건드리지 않는다.
// 답만 남기고(late: true), 상대도 답해 있으면 그날이 공개된다. 이미 답한 날은 다시 못 씀(지난 기록은 고정).
// 공개 알림: 기다리던 상대에게만 1번(늦게 답한 본인은 화면에서 바로 봄). 과거 날짜라 "늦게 열렸어요"로 조용한 문구.
async function submitLateAnswer(db, user, date, rawText, now = new Date()) {
  if (!USERS.includes(user)) throw new ThermoError("bad-user", "잘못된 사용자예요");
  const text = typeof rawText === "string" ? rawText.trim() : "";
  if (!text) throw new ThermoError("empty", "답을 적어 주세요");
  if (text.length > MAX_LEN) throw new ThermoError("too-long", `${MAX_LEN}자까지 쓸 수 있어요`);
  const today = todayKST(now);
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new ThermoError("bad-date", "날짜가 이상해요");
  if (date >= today) throw new ThermoError("not-past", "오늘 질문은 위에서 답해 주세요");
  return runTx(db, async (tx) => {
    const r = refs(db);
    const [st, dy] = await Promise.all([tx.get(r.state), tx.get(db.doc(`thermoDays/${date}`))]);
    if (!dy.exists) throw new ThermoError("not-found", "그날 질문이 없어요");
    const s = st.exists ? st.data() : null;
    if (s && s[user] && s[user].locked) throw new ThermoError("locked", "체온이 0°라 잠겨 있어요");
    const day = dy.data();
    const answers = day.answers || {};
    if (answers[user]) throw new ThermoError("already", "이미 답한 날이에요");
    const theirs = answers[other(user)];
    const patch = { [`answers.${user}`]: { text, at: FV().serverTimestamp(), late: true } };
    const reveal = !!theirs && !day.revealNotified;
    if (theirs) patch.bothAt = FV().serverTimestamp();
    if (reveal) patch.revealNotified = true;
    tx.update(dy.ref, patch);
    logDoc(db, tx, { user, date, delta: 0, reason: "late-answer", tempAfter: s && s[user] ? s[user].temp : null, by: user });
    if (reveal) notify(db, tx, user, "thermo_late", `📖 ${user}가 ${Number(date.slice(5, 7))}/${Number(date.slice(8))} 질문에 늦게 답했어요. 그날 답이 열렸어요`);
    return { ok: true, revealed: !!theirs };
  });
}

// 일일 정산(매일 00:05 KST) — 어제까지 안 답한 날마다 −2°. 0°면 잠그고 그 사람 감점은 멈춘다.
async function settle(db, now = new Date()) {
  const today = todayKST(now);
  const yesterday = addDays(today, -1);
  const result = await runTx(db, async (tx) => {
    const r = refs(db);
    const stSnap = await tx.get(r.state);
    if (!stSnap.exists) { tx.set(r.state, { ...newState(today), updatedAt: FV().serverTimestamp() }); return { init: true }; }
    const state = stSnap.data();
    // 정산할 날짜 목록(사람별 lastSettled+1 ~ 어제, 최대 CATCHUP_MAX일)
    const plan = {};
    const need = new Set();
    for (const u of USERS) {
      const s = state[u] || newUser(state.startDate || today);
      const dates = [];
      for (let d = addDays(s.lastSettled || state.startDate || today, 1); d <= yesterday && dates.length < CATCHUP_MAX; d = addDays(d, 1)) dates.push(d);
      plan[u] = dates; dates.forEach((d) => need.add(d));
    }
    const days = {};
    const snaps = await Promise.all([...need].map((d) => tx.get(db.doc(`thermoDays/${d}`))));
    snaps.forEach((s) => { days[s.id] = s.exists ? s.data() : null; });

    const patch = {}; const out = {};
    for (const u of USERS) {
      const s = { ...(state[u] || newUser(state.startDate || today)) };
      const dates = plan[u];
      if (!dates.length) continue;
      let missed = 0;
      for (const d of dates) {
        if (s.locked) { s.lastSettled = d; continue; }          // 잠긴 동안은 감점 없음
        // 늦은 답(late)은 그날 답으로 치지 않는다 — 정산 전에 지난 날을 늦게 채워 감점을 피하는 구멍 방지
        const a = days[d] && days[d].answers && days[d].answers[u];
        const answered = a && !a.late;
        if (!answered) {
          s.temp = clampTemp(s.temp - LOSS); s.streak = 0; missed++;
          logDoc(db, tx, { user: u, date: d, delta: -LOSS, reason: "miss", tempAfter: s.temp, by: "system" });
          if (s.temp <= 0) {
            s.temp = 0; s.locked = true; s.lockedAt = d;
            logDoc(db, tx, { user: u, date: d, delta: 0, reason: "lock", tempAfter: 0, by: "system" });
            notify(db, tx, u, "thermo_frozen", `🧊 ${u}의 체온이 0°가 돼서 얼어붙었어요! 구해주세요`);
          }
        }
        s.lastSettled = d;
      }
      Object.assign(patch, { [`${u}.temp`]: s.temp, [`${u}.streak`]: s.streak, [`${u}.locked`]: s.locked, [`${u}.lockedAt`]: s.lockedAt || null, [`${u}.lastSettled`]: s.lastSettled });
      out[u] = { missed, temp: s.temp, locked: s.locked, through: s.lastSettled };
    }
    if (Object.keys(patch).length) tx.update(r.state, { ...patch, updatedAt: FV().serverTimestamp() });
    return out;
  });
  return result;
}

function unlockPatch(u, today, by) {
  return { [`${u}.temp`]: START_TEMP, [`${u}.locked`]: false, [`${u}.lockedAt`]: null, [`${u}.lastSettled`]: addDays(today, -1), [`${u}.rescuedBy`]: by, [`${u}.rescuedAt`]: today };
}

// 구해주기 — 잠긴 상대를 36.5°로. 부른 사람이 잠겨 있으면 안 됨. 무제한·대가 없음.
async function rescuePartner(db, caller, now = new Date()) {
  if (!USERS.includes(caller)) throw new ThermoError("bad-user");
  const today = todayKST(now);
  const target = other(caller);
  return runTx(db, async (tx) => {
    const r = refs(db);
    const snap = await tx.get(r.state);
    if (!snap.exists) throw new ThermoError("not-locked", "잠긴 사람이 없어요");
    const st = snap.data();
    if (st[caller] && st[caller].locked) throw new ThermoError("locked", "나도 얼어 있어서 못 구해요");
    if (!st[target] || !st[target].locked) throw new ThermoError("not-locked", `${target}는 안 얼어 있어요`);
    tx.update(r.state, { ...unlockPatch(target, today, caller), updatedAt: FV().serverTimestamp() });
    logDoc(db, tx, { user: target, date: today, delta: START_TEMP, reason: "rescue", tempAfter: START_TEMP, by: caller });
    notify(db, tx, caller, "thermo_rescued", `🔥 ${caller}가 ${target}를 구해줬어요! 체온 ${START_TEMP}°로 복구`);
    return { ok: true, target, temp: START_TEMP };
  });
}

// 잠긴 사람이 "구해줘" 요청 — 하루 1번
async function sendSos(db, caller, now = new Date()) {
  if (!USERS.includes(caller)) throw new ThermoError("bad-user");
  const today = todayKST(now);
  return runTx(db, async (tx) => {
    const r = refs(db);
    const snap = await tx.get(r.state);
    const me = snap.exists ? snap.data()[caller] : null;
    if (!me || !me.locked) throw new ThermoError("not-locked", "얼어 있지 않아요");
    if (me.sosDate === today) throw new ThermoError("sos-used", "오늘은 이미 요청했어요");
    tx.update(r.state, { [`${caller}.sosDate`]: today });
    notify(db, tx, caller, "thermo_sos", `🆘 ${caller}가 얼어붙었어요… 구해주세요!`);
    return { ok: true };
  });
}

// ── 직접 만든 질문 ─────────────────────────────────────────────
// 아무도 안 답했고 오늘이 아직 직접 만든 질문이 아니면 → 오늘 질문을 즉시 교체(뽑혀 있던 자동 질문은 소모 취소).
// 아니면 → 비어 있는 가장 가까운 날(내일부터)로 예약. 하루 1개. 작성자는 아무도 답하기 전까지 수정·취소.
function cleanQuestion(raw) {
  const t = typeof raw === "string" ? normBlank(raw.trim()) : "";
  if (!t) throw new ThermoError("empty", "질문을 적어 주세요");
  if (t.length > MAX_LEN) throw new ThermoError("too-long", `${MAX_LEN}자까지 쓸 수 있어요`);
  return t;
}
// 자동 질문을 오늘 몫에서 빼기(qUsed에서 제거, qLast는 그 전 출제일로 되돌림)
function unpickPatch(state, day) {
  return {
    qUsed: (Array.isArray(state.qUsed) ? state.qUsed : []).filter((id) => id !== day.questionId),
    [`qLast.${day.questionId}`]: day.prevDate || FV().delete(),
  };
}

// 동시 트랜잭션 충돌이 ABORTED가 아니라 "Transaction is invalid or closed"(INVALID_ARGUMENT)로 오는 경우가 있어(에뮬레이터에서 25번 중 1번 재현)
// SDK가 자동 재시도를 안 한다 → 그 오류만 몇 번 다시 시도. 트랜잭션이라 다시 돌려도 결과는 한 번만 반영된다.
const runTx = (db, fn) => retryClosedTx(() => db.runTransaction(fn));   // 모든 트랜잭션이 이걸로
async function retryClosedTx(fn, tries = 4) {
  for (let i = 1; ; i++) {
    try { return await fn(); } catch (e) {
      const closed = e && !(e instanceof ThermoError) && (e.code === 3 || e.code === 10) && /Transaction/i.test(String(e.message));
      if (!closed || i >= tries) throw e;
      await new Promise((r) => setTimeout(r, 40 * i + Math.random() * 60));
    }
  }
}

async function submitCustom(db, user, rawText, now = new Date(), opts = {}) {
  if (!USERS.includes(user)) throw new ThermoError("bad-user", "잘못된 사용자예요");
  const text = cleanQuestion(rawText);
  const today = todayKST(now);
  return runTx(db, async (tx) => {
    const ctx = await readDay(tx, db, today, opts.bank);
    if (ctx.state[user] && ctx.state[user].locked) throw new ThermoError("locked", "체온이 0°라 잠겨 있어요");
    const answered = Object.keys(ctx.day.answers || {}).length > 0;
    const c = { author: user, text, createdAt: FV().serverTimestamp() };
    if (!answered && !ctx.day.custom) {
      const day = { date: today, questionId: `c-${today}`, text, cycle: ctx.day.cycle || ctx.state.qCycle || 1, prevDate: null, answers: {}, bothAt: null, custom: { author: user } };
      if (ctx.fresh) tx.set(ctx.r.state, { ...ctx.state, updatedAt: FV().serverTimestamp() });       // 자동 질문은 아예 안 뽑은 것으로
      else if (!ctx.dayNew) tx.update(ctx.r.state, { ...unpickPatch(ctx.state, ctx.day), updatedAt: FV().serverTimestamp() });
      tx.set(ctx.r.day, { ...day, createdAt: FV().serverTimestamp() });
      tx.set(customRef(db, today), { ...c, date: today });
      notify(db, tx, user, "thermo_custom", `✍️ ${user}가 오늘 질문을 직접 만들었어요! "${text}"`);
      return { ok: true, date: today, today: true };
    }
    // 예약: 내일부터 비어 있는 날(직접 만든 질문도, 이미 만들어진 질문 문서도 없는 날)
    let date = null;
    for (let i = 1; i <= CUSTOM_AHEAD && !date; i++) {
      const d = addDays(today, i);
      const [cu, dy] = await Promise.all([tx.get(customRef(db, d)), tx.get(db.doc(`thermoDays/${d}`))]);
      if (!cu.exists && !dy.exists) date = d;
    }
    if (!date) throw new ThermoError("full", `${CUSTOM_AHEAD}일 뒤까지 예약이 꽉 찼어요`);
    commitDay(tx, ctx);
    tx.set(customRef(db, date), { ...c, date });
    notify(db, tx, user, "thermo_custom", `✍️ ${user}가 질문을 만들었어요(${Number(date.slice(5, 7))}/${Number(date.slice(8))} 질문으로 예약)`);
    return { ok: true, date, today: false };
  });
}

// 수정·취소(작성자) / 삭제(관리자). 오늘 것은 아무도 안 답했을 때만. 오늘 것을 취소하면 자동 질문으로 돌아간다.
async function changeCustom(db, caller, { op, date, text: rawText, admin = false }, now = new Date(), opts = {}) {
  const today = todayKST(now);
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new ThermoError("bad-date", "날짜가 이상해요");
  const text = op === "edit" ? cleanQuestion(rawText) : null;
  return runTx(db, async (tx) => {
    const r = refs(db, today);
    const [cu, dy, st, cfg] = await Promise.all([tx.get(customRef(db, date)), tx.get(db.doc(`thermoDays/${date}`)), tx.get(r.state), tx.get(r.config)]);
    if (!cu.exists) throw new ThermoError("not-found", "그 질문이 없어요");
    if (!admin && cu.data().author !== caller) throw new ThermoError("forbidden", "내가 만든 질문만 고칠 수 있어요");
    if (date < today) {
      if (!admin || op !== "delete") throw new ThermoError("past", "지난 질문은 못 고쳐요");
      tx.delete(customRef(db, date));   // 기록 목록에서만 지움(그날 질문·답은 그대로)
      return { ok: true };
    }
    const day = dy.exists ? dy.data() : null;
    if (day && Object.keys(day.answers || {}).length) throw new ThermoError("answered", "이미 답한 사람이 있어서 못 바꿔요");
    if (op === "edit") {
      tx.update(customRef(db, date), { text, editedAt: FV().serverTimestamp() });
      if (day) tx.update(dy.ref, { text });
      return { ok: true };
    }
    tx.delete(customRef(db, date));
    if (day && day.custom && date === today) {   // 오늘 질문을 자동 질문으로 되돌림
      const state = st.exists ? st.data() : newState(today);
      const { q, cycle, used } = pickQuestion(today, state, activeBank(cfg.exists ? cfg.data() : {}, opts.bank));
      const prevDate = (state.qLast || {})[q.id] || null;
      tx.set(dy.ref, { date: today, questionId: q.id, text: q.text, cycle, prevDate, answers: {}, bothAt: null, createdAt: FV().serverTimestamp() });
      if (st.exists) tx.update(r.state, { qCycle: cycle, qUsed: used, [`qLast.${q.id}`]: today, updatedAt: FV().serverTimestamp() });
    } else if (day) tx.delete(dy.ref);   // (미래 날짜 문서는 원래 없지만 혹시 있으면 같이 정리)
    return { ok: true };
  });
}

// 관리자(지수 전용). 지수가 잠겨 있으면 "둘 다 잠겼을 때"만 허용(혼자 잠겼을 때 스스로 푸는 것 방지).
async function adminAction(db, caller, { action, user, temp, date } = {}, now = new Date()) {
  if (caller !== ADMIN) throw new ThermoError("forbidden", "관리자만 할 수 있어요");
  const today = todayKST(now);
  if (action === "questions") return questionsOverview(db, today);
  if (action === "deleteCustom") return changeCustom(db, caller, { op: "delete", date, admin: true }, now);
  if (action === "resettle") {
    const snap = await db.doc(STATE_PATH).get();
    const st = snap.exists ? snap.data() : null;
    if (st && st[ADMIN] && st[ADMIN].locked && !(st[other(ADMIN)] && st[other(ADMIN)].locked)) throw new ThermoError("forbidden", "잠긴 상태에선 할 수 없어요");
    const settled = await settle(db, now);
    await ensureToday(db, now);
    return { ok: true, settled };
  }
  return runTx(db, async (tx) => {
    const r = refs(db);
    const snap = await tx.get(r.state);
    const st = snap.exists ? snap.data() : newState(today);
    const bothLocked = USERS.every((u) => st[u] && st[u].locked);
    if (st[ADMIN] && st[ADMIN].locked && !bothLocked) throw new ThermoError("forbidden", "잠긴 상태에선 할 수 없어요");
    if (!snap.exists) tx.set(r.state, { ...st, updatedAt: FV().serverTimestamp() });
    const write = (p) => tx.update(r.state, { ...p, updatedAt: FV().serverTimestamp() });
    if (action === "recoverAll") {
      if (!bothLocked) throw new ThermoError("not-both-locked", "둘 다 잠겼을 때만 쓸 수 있어요");
      write({ ...unlockPatch("지수", today, "admin"), ...unlockPatch("현하", today, "admin") });
      USERS.forEach((u) => logDoc(db, tx, { user: u, date: today, delta: START_TEMP, reason: "admin-recover", tempAfter: START_TEMP, by: caller }));
      return { ok: true };
    }
    if (!USERS.includes(user)) throw new ThermoError("bad-user", "대상을 골라 주세요");
    if (action === "unlock") {
      write(unlockPatch(user, today, "admin"));
      logDoc(db, tx, { user, date: today, delta: START_TEMP, reason: "admin-unlock", tempAfter: START_TEMP, by: caller });
      return { ok: true, temp: START_TEMP };
    }
    if (action === "setTemp") {
      const n = Number(temp);
      if (!Number.isFinite(n)) throw new ThermoError("bad-temp", "숫자를 넣어 주세요");
      const t = clampTemp(n);
      const was = st[user] || newUser(today);
      const p = { [`${user}.temp`]: t };
      if (t <= 0) { p[`${user}.locked`] = true; p[`${user}.lockedAt`] = today; }
      else if (was.locked) { p[`${user}.locked`] = false; p[`${user}.lockedAt`] = null; p[`${user}.lastSettled`] = addDays(today, -1); }
      write(p);
      logDoc(db, tx, { user, date: today, delta: round1(t - (was.temp ?? START_TEMP)), reason: "admin-set", tempAfter: t, by: caller });
      return { ok: true, temp: t };
    }
    throw new ThermoError("bad-action", "알 수 없는 작업");
  });
}

// 관리자 질문 관리용(읽기 전용): 오늘 질문, 내일 예상 질문(지금 설정 기준), 전체 목록(수정·숨김 표시)
async function questionsOverview(db, today, base = QUESTIONS) {
  const r = refs(db, today);
  const tomorrow = addDays(today, 1);
  const [stSnap, daySnap, cfgSnap, cuToday, cuTomorrow, cuList] = await Promise.all([r.state.get(), r.day.get(), r.config.get(),
    customRef(db, today).get(), customRef(db, tomorrow).get(), db.collection("thermoCustom").orderBy("date", "desc").limit(40).get()]);
  const cfg = cfgSnap.exists ? cfgSnap.data() : {};
  const st = stSnap.exists ? stSnap.data() : newState(today);
  const bank = activeBank(cfg, base);
  const todayDay = daySnap.exists ? daySnap.data() : null;
  // 오늘 문서가 아직 없으면 오늘 몫(예약된 직접 질문 또는 자동)을 먼저 정한 상태에서 내일을 계산
  let q = { qCycle: st.qCycle, qUsed: st.qUsed };
  let todayQ = todayDay ? { id: todayDay.questionId, text: todayDay.text, author: todayDay.custom ? todayDay.custom.author : null } : null;
  if (!todayDay && cuToday.exists) todayQ = { id: `c-${today}`, text: cuToday.data().text, author: cuToday.data().author, expected: true };
  else if (!todayDay && bank.length) { const p = pickQuestion(today, q, bank); q = { qCycle: p.cycle, qUsed: p.used }; todayQ = { id: p.q.id, text: p.q.text, expected: true }; }
  let t = null;
  if (cuTomorrow.exists) t = { date: tomorrow, id: `c-${tomorrow}`, text: cuTomorrow.data().text, author: cuTomorrow.data().author };
  else if (bank.length) { const p = pickQuestion(tomorrow, q, bank); t = { date: tomorrow, id: p.q.id, text: p.q.text }; }
  const customs = cuList.docs.map((d) => ({ date: d.id, author: d.data().author, text: d.data().text }));
  const off = new Set(Array.isArray(cfg.off) ? cfg.off : []);
  const edits = cfg.edits && typeof cfg.edits === "object" ? cfg.edits : {};
  const extra = (Array.isArray(cfg.extra) ? cfg.extra : []).filter((x) => x && typeof x.id === "string" && typeof x.text === "string");
  const used = new Set(Array.isArray(q.qUsed) ? q.qUsed : []);
  const list = [...base.map((x) => ({ id: x.id, cat: x.cat, base: x.text })), ...extra.map((x) => ({ id: x.id, cat: "extra", base: x.text }))]
    .map((x) => ({ ...x, text: typeof edits[x.id] === "string" && edits[x.id].trim() ? edits[x.id].trim() : x.base, edited: typeof edits[x.id] === "string", off: off.has(x.id), used: used.has(x.id) }));
  return { today, todayQ, tomorrow: t, cycle: q.qCycle || 1, active: bank.length, list, customs };
}

// 20:00 리마인더 대상 — 오늘 안 답했고 안 잠긴 사람(같은 날 1번만: remindDate 트랜잭션 클레임)
async function claimReminders(db, now = new Date()) {
  const today = todayKST(now);
  return runTx(db, async (tx) => {
    const r = refs(db, today);
    const [st, day] = await Promise.all([tx.get(r.state), tx.get(r.day)]);
    if (!st.exists) return [];
    const s = st.data(); const d = day.exists ? day.data() : {}; const answers = d.answers || {};
    const who = USERS.filter((u) => s[u] && !s[u].locked && !answers[u] && s[u].remindDate !== today);
    if (who.length) tx.update(r.state, Object.fromEntries(who.map((u) => [`${u}.remindDate`, today])));
    return who.map((u) => {
      const partnerAnswered = !!answers[other(u)];
      const customBy = d.custom && d.custom.author ? d.custom.author : null;
      return { user: u, temp: s[u].temp, partnerAnswered, customBy, ...reminderText(u, s[u].temp, partnerAnswered, customBy) };
    });
  });
}

// 20시 리마인더 문구 — 상대가 이미 답했으면 궁금증 쪽으로, 아니면 기존 문구(감점 안내).
// 상대가 만든 질문인 날은 그걸 살린다. 내가 만든 질문이면 "내 질문"이라고만.
function reminderText(user, temp, partnerAnswered, customBy) {
  const p = other(user);
  const t = `${Number.isInteger(temp) ? temp : Number(temp).toFixed(1)}°`;
  const q = customBy === p ? `${p}가 만든 질문` : customBy === user ? "내가 만든 질문" : "오늘 질문";
  if (partnerAnswered) {
    return {
      title: `👀 ${p}는 벌써 답했어요`,
      body: `${q}에 ${p}가 뭐라고 썼을까? 나도 답하면 바로 열려요`,
    };
  }
  return {
    title: customBy === p ? `✍️ ${p}가 만든 질문이 와 있어요` : "🌡️ 오늘 질문 아직이에요",
    body: `자정이 지나면 체온이 ${LOSS}° 내려가요 (지금 ${t})`,
  };
}

module.exports = {
  USERS, START_TEMP, MAX_TEMP, GAIN, LOSS, MAX_LEN, STATE_PATH,
  ThermoError, todayKST, addDays, activeBank, pickQuestion,
  ensureToday, submitAnswer, settle, rescuePartner, sendSos, adminAction, claimReminders, reminderText, submitCustom, changeCustom, submitLateAnswer,
};
