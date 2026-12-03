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
    .map((q) => (typeof edits[q.id] === "string" && edits[q.id].trim() ? { ...q, text: edits[q.id].trim() } : q));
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
  const [stSnap, daySnap, cfgSnap] = await Promise.all([tx.get(r.state), tx.get(r.day), tx.get(r.config)]);
  const fresh = !stSnap.exists;
  const state = fresh ? newState(today) : stSnap.data();
  let day = daySnap.exists ? daySnap.data() : null;
  let dayNew = false, qPatch = null;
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
  return db.runTransaction(async (tx) => {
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
  return db.runTransaction(async (tx) => {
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
    if (theirs) dayPatch.bothAt = FV().serverTimestamp();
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
    notify(db, tx, user, theirs ? "thermo_reveal" : "thermo_answered",
      theirs ? `${user}도 답했어요! 오늘 질문 답이 공개됐어요 🔓` : `${user}가 오늘 질문에 답했어요! 너도 답하면 공개돼요 💌`);
    return { ok: true, edited: false, temp, revealed: !!theirs, today };
  });
}

// 일일 정산(매일 00:05 KST) — 어제까지 안 답한 날마다 −2°. 0°면 잠그고 그 사람 감점은 멈춘다.
async function settle(db, now = new Date()) {
  const today = todayKST(now);
  const yesterday = addDays(today, -1);
  const result = await db.runTransaction(async (tx) => {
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
        const answered = days[d] && days[d].answers && days[d].answers[u];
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
  return db.runTransaction(async (tx) => {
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
  return db.runTransaction(async (tx) => {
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

// 관리자(지수 전용). 지수가 잠겨 있으면 "둘 다 잠겼을 때"만 허용(혼자 잠겼을 때 스스로 푸는 것 방지).
async function adminAction(db, caller, { action, user, temp } = {}, now = new Date()) {
  if (caller !== ADMIN) throw new ThermoError("forbidden", "관리자만 할 수 있어요");
  const today = todayKST(now);
  if (action === "questions") return questionsOverview(db, today);
  if (action === "resettle") {
    const snap = await db.doc(STATE_PATH).get();
    const st = snap.exists ? snap.data() : null;
    if (st && st[ADMIN] && st[ADMIN].locked && !(st[other(ADMIN)] && st[other(ADMIN)].locked)) throw new ThermoError("forbidden", "잠긴 상태에선 할 수 없어요");
    const settled = await settle(db, now);
    await ensureToday(db, now);
    return { ok: true, settled };
  }
  return db.runTransaction(async (tx) => {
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
  const [stSnap, daySnap, cfgSnap] = await Promise.all([r.state.get(), r.day.get(), r.config.get()]);
  const cfg = cfgSnap.exists ? cfgSnap.data() : {};
  const st = stSnap.exists ? stSnap.data() : newState(today);
  const bank = activeBank(cfg, base);
  const todayDay = daySnap.exists ? daySnap.data() : null;
  // 오늘 문서가 아직 없으면 오늘 몫을 먼저 뽑은 상태에서 내일을 계산
  let q = { qCycle: st.qCycle, qUsed: st.qUsed };
  let todayQ = todayDay ? { id: todayDay.questionId, text: todayDay.text } : null;
  if (!todayDay && bank.length) { const p = pickQuestion(today, q, bank); q = { qCycle: p.cycle, qUsed: p.used }; todayQ = { id: p.q.id, text: p.q.text, expected: true }; }
  const tomorrow = addDays(today, 1);
  const t = bank.length ? pickQuestion(tomorrow, q, bank) : null;
  const off = new Set(Array.isArray(cfg.off) ? cfg.off : []);
  const edits = cfg.edits && typeof cfg.edits === "object" ? cfg.edits : {};
  const extra = (Array.isArray(cfg.extra) ? cfg.extra : []).filter((x) => x && typeof x.id === "string" && typeof x.text === "string");
  const used = new Set(Array.isArray(q.qUsed) ? q.qUsed : []);
  const list = [...base.map((x) => ({ id: x.id, cat: x.cat, base: x.text })), ...extra.map((x) => ({ id: x.id, cat: "extra", base: x.text }))]
    .map((x) => ({ ...x, text: typeof edits[x.id] === "string" && edits[x.id].trim() ? edits[x.id].trim() : x.base, edited: typeof edits[x.id] === "string", off: off.has(x.id), used: used.has(x.id) }));
  return { today, todayQ, tomorrow: t ? { date: tomorrow, id: t.q.id, text: t.q.text } : null, cycle: q.qCycle || 1, active: bank.length, list };
}

// 20:00 리마인더 대상 — 오늘 안 답했고 안 잠긴 사람(같은 날 1번만: remindDate 트랜잭션 클레임)
async function claimReminders(db, now = new Date()) {
  const today = todayKST(now);
  return db.runTransaction(async (tx) => {
    const r = refs(db, today);
    const [st, day] = await Promise.all([tx.get(r.state), tx.get(r.day)]);
    if (!st.exists) return [];
    const s = st.data(); const answers = day.exists ? (day.data().answers || {}) : {};
    const who = USERS.filter((u) => s[u] && !s[u].locked && !answers[u] && s[u].remindDate !== today);
    if (who.length) tx.update(r.state, Object.fromEntries(who.map((u) => [`${u}.remindDate`, today])));
    return who.map((u) => ({ user: u, temp: s[u].temp }));
  });
}

module.exports = {
  USERS, START_TEMP, MAX_TEMP, GAIN, LOSS, MAX_LEN, STATE_PATH,
  ThermoError, todayKST, addDays, activeBank, pickQuestion,
  ensureToday, submitAnswer, settle, rescuePartner, sendSos, adminAction, claimReminders,
};
