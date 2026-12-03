// 온도계 서버 로직 에뮬레이터 테스트(라이브 무관). 시간은 now 주입으로 시뮬레이션한다.
// 실행(JDK 21): firebase emulators:exec --only firestore --project demo-thermo "node --test functions/thermo.test.js"
const test = require("node:test");
const assert = require("node:assert/strict");
const admin = require("firebase-admin");

if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error("에뮬레이터에서만 실행하세요(FIRESTORE_EMULATOR_HOST 없음)");
admin.initializeApp({ projectId: "demo-thermo" });
const db = admin.firestore();
const T = require("./thermo");

// KST 시각 → Date
const kst = (date, hm = "12:00") => new Date(`${date}T${hm}:00+09:00`);
const D0 = "2026-12-10";                     // 배포일
const d = (n) => T.addDays(D0, n);
const state = async () => (await db.doc(T.STATE_PATH).get()).data();
const day = async (date) => (await db.doc(`thermoDays/${date}`).get()).data();
const count = async (col, pred = () => true) => (await db.collection(col).get()).docs.map((x) => x.data()).filter(pred).length;
async function wipe() {
  const host = process.env.FIRESTORE_EMULATOR_HOST;
  await fetch(`http://${host}/emulator/v1/projects/demo-thermo/databases/(default)/documents`, { method: "DELETE" });
}
const rejects = async (p, code) => { await assert.rejects(p, (e) => e instanceof T.ThermoError && e.code === code); };
const setUser = (u, patch) => db.doc(T.STATE_PATH).update(Object.fromEntries(Object.entries(patch).map(([k, v]) => [`${u}.${k}`, v])));

test.beforeEach(wipe);

test("시작: 36.5°, 배포일 정산은 감점 없음(소급 금지)", async () => {
  await T.ensureToday(db, kst(D0, "15:00"));
  let s = await state();
  assert.equal(s.startDate, D0);
  assert.equal(s.지수.temp, 36.5); assert.equal(s.현하.temp, 36.5);
  await T.settle(db, kst(D0, "23:00"));
  s = await state();
  assert.equal(s.지수.temp, 36.5);
  // 배포일(D0) 자체를 안 답해도 다음 날 정산에서 감점 없음
  await T.settle(db, kst(d(1), "00:05"));
  s = await state();
  assert.equal(s.지수.temp, 36.5); assert.equal(s.지수.lastSettled, D0);
});

test("미답변 −2°는 하루 한 번만: 같은 날 정산 반복·동시 실행 5번", async () => {
  await T.ensureToday(db, kst(D0));
  await T.settle(db, kst(d(2), "00:05"));                       // d(1) 미답변 → −2
  await T.settle(db, kst(d(2), "00:06"));
  await Promise.all(Array.from({ length: 5 }, () => T.settle(db, kst(d(2), "09:00"))));
  const s = await state();
  assert.equal(s.지수.temp, 34.5); assert.equal(s.현하.temp, 34.5);
  assert.equal(s.지수.lastSettled, d(1));
  assert.equal(await count("thermoLog", (l) => l.reason === "miss"), 2);   // 두 사람 × 1일
});

test("답한 날은 감점 없음, 답하면 +1°, 같은 사람 동시 답변 3번도 +1°만", async () => {
  await T.ensureToday(db, kst(D0, "08:00"));
  await Promise.all([1, 2, 3].map((i) => T.submitAnswer(db, "지수", `짜장면 ${i}`, kst(d(1), "10:00"))));
  let s = await state();
  assert.equal(s.지수.temp, 37.5);
  assert.equal(await count("thermoLog", (l) => l.reason === "answer"), 1);
  await T.settle(db, kst(d(2), "00:05"));
  s = await state();
  assert.equal(s.지수.temp, 37.5);           // 답했으니 감점 없음
  assert.equal(s.현하.temp, 34.5);           // 안 답함 → −2
});

test("날짜는 서버 KST 기준: 23:59에 답하면 그날, UTC 15:00(=KST 0시) 이후는 다음 날", async () => {
  await T.ensureToday(db, kst(D0));
  const r1 = await T.submitAnswer(db, "지수", "a", kst(d(1), "23:59"));
  assert.equal(r1.today, d(1));
  const r2 = await T.submitAnswer(db, "지수", "b", new Date(`${d(1)}T15:00:30Z`));   // UTC 15:00 = KST 다음 날 00:00
  assert.equal(r2.today, d(2)); assert.equal(r2.edited, false);
  // 클라이언트가 날짜를 보낼 방법 자체가 없음(인자에 날짜 없음) — 어제 질문에 뒤늦게 답하는 건 불가
  assert.equal((await state()).지수.temp, 38.5);
  assert.ok((await day(d(1))).answers.지수); assert.ok((await day(d(2))).answers.지수);
});

test("스케줄이 3일 멈췄다가 돌아도 밀린 날만 정확히 한 번씩(−6°), 다시 돌려도 그대로", async () => {
  await T.ensureToday(db, kst(D0));
  await T.submitAnswer(db, "현하", "x", kst(d(2)));               // 현하는 d(2)만 답함
  await T.settle(db, kst(d(4), "00:05"));                        // d1,d2,d3 정산
  await T.settle(db, kst(d(4), "13:00"));
  const s = await state();
  assert.equal(s.지수.temp, 30.5);                               // 36.5 − 6
  assert.equal(s.현하.temp, 36.5 + 1 - 4);                        // +1, 미답 2일
  assert.equal(s.현하.streak, 0);
});

test("0°가 되면 잠금, 잠긴 동안 음수·추가 감점 없음, 잠긴 사람은 답 못 함", async () => {
  await T.ensureToday(db, kst(D0));
  await setUser("현하", { temp: 3 });
  await T.settle(db, kst(d(2), "00:05"));                        // 3 → 1
  assert.equal((await state()).현하.locked, false);
  await T.settle(db, kst(d(3), "00:05"));                        // 1 → 0 잠금
  let s = await state();
  assert.equal(s.현하.temp, 0); assert.equal(s.현하.locked, true); assert.equal(s.현하.lockedAt, d(2));
  await T.settle(db, kst(d(6), "00:05"));
  s = await state();
  assert.equal(s.현하.temp, 0); assert.equal(s.현하.lastSettled, d(5));
  assert.equal(await count("thermoLog", (l) => l.user === "현하" && l.reason === "miss"), 2);
  assert.equal(await count("notifications", (n) => n.type === "thermo_frozen" && n.writer === "현하"), 1);
  await rejects(T.submitAnswer(db, "현하", "답", kst(d(6))), "locked");
});

test("구해주기: 상대가 36.5°로 복구, 잠긴 기간 소급 감점 없음, 조건 위반은 거부", async () => {
  await T.ensureToday(db, kst(D0));
  await rejects(T.rescuePartner(db, "지수", kst(d(1))), "not-locked");   // 현하가 안 얼어 있으면 거부
  await setUser("현하", { temp: 0, locked: true, lockedAt: d(1), lastSettled: d(1) });
  await rejects(T.rescuePartner(db, "현하", kst(d(4))), "locked");       // 얼어 있는 사람은 남을 못 구함
  await setUser("지수", { temp: 0, locked: true, lockedAt: d(1), lastSettled: d(1) });
  await rejects(T.rescuePartner(db, "지수", kst(d(4))), "locked");       // 나도 얼어 있으면 못 구함
  await setUser("지수", { temp: 36.5, locked: false, lockedAt: null, lastSettled: d(3) });
  const r = await T.rescuePartner(db, "지수", kst(d(4), "10:00"));
  assert.equal(r.target, "현하");
  let s = await state();
  assert.equal(s.현하.temp, 36.5); assert.equal(s.현하.locked, false); assert.equal(s.현하.lastSettled, d(3));
  await T.submitAnswer(db, "현하", "살았다", kst(d(4), "11:00"));
  await T.settle(db, kst(d(5), "00:05"));
  s = await state();
  assert.equal(s.현하.temp, 37.5);                               // d(1)~d(3) 잠긴 기간은 감점 없음
  assert.equal(await count("notifications", (n) => n.type === "thermo_rescued"), 1);
  // 구해달라 요청: 하루 1번
  await setUser("현하", { temp: 0, locked: true });
  await T.sendSos(db, "현하", kst(d(5)));
  await rejects(T.sendSos(db, "현하", kst(d(5), "18:00")), "sos-used");
  await T.sendSos(db, "현하", kst(d(6)));
  await rejects(T.sendSos(db, "지수", kst(d(6))), "not-locked");
});

test("관리자: 현하는 불가, 지수 혼자 잠기면 불가, 둘 다 잠기면 전체 복구 가능", async () => {
  await T.ensureToday(db, kst(D0));
  await rejects(T.adminAction(db, "현하", { action: "unlock", user: "지수" }, kst(d(1))), "forbidden");
  let r = await T.adminAction(db, "지수", { action: "setTemp", user: "현하", temp: 0 }, kst(d(1)));
  assert.equal(r.temp, 0);
  assert.equal((await state()).현하.locked, true);
  r = await T.adminAction(db, "지수", { action: "setTemp", user: "현하", temp: 120.34 }, kst(d(1)));
  let s = await state();
  assert.equal(s.현하.temp, 120.3); assert.equal(s.현하.locked, false);
  await T.adminAction(db, "지수", { action: "setTemp", user: "현하", temp: 5000 }, kst(d(1)));
  assert.equal((await state()).현하.temp, 1000);
  // 지수 혼자 잠김 → 자기 자신 해제 불가
  await setUser("지수", { temp: 0, locked: true });
  await rejects(T.adminAction(db, "지수", { action: "unlock", user: "지수" }, kst(d(2))), "forbidden");
  await rejects(T.adminAction(db, "지수", { action: "resettle" }, kst(d(2))), "forbidden");
  // 둘 다 잠김 → 전체 복구
  await setUser("현하", { temp: 0, locked: true });
  await T.adminAction(db, "지수", { action: "recoverAll" }, kst(d(2)));
  s = await state();
  assert.equal(s.지수.locked, false); assert.equal(s.현하.locked, false);
  assert.equal(s.지수.temp, 36.5); assert.equal(s.현하.temp, 36.5);
  await rejects(T.adminAction(db, "지수", { action: "recoverAll" }, kst(d(2))), "not-both-locked");
  // 정산 재실행은 멱등 — 복구된 날(d2)은 답할 수 있었으므로 미답이면 −2 한 번만
  await T.adminAction(db, "지수", { action: "resettle" }, kst(d(3)));
  await T.adminAction(db, "지수", { action: "resettle" }, kst(d(3)));
  s = await state();
  assert.equal(s.지수.temp, 34.5); assert.equal(s.지수.lastSettled, d(2));
});

test("공개 규칙: 상대 답 전엔 수정 가능(온도 그대로), 둘 다 답하면 수정 불가 + bothAt", async () => {
  await T.ensureToday(db, kst(D0));
  await T.submitAnswer(db, "지수", "첫 답", kst(d(1), "09:00"));
  const e = await T.submitAnswer(db, "지수", "고친 답", kst(d(1), "09:30"));
  assert.equal(e.edited, true);
  assert.equal((await state()).지수.temp, 37.5);
  assert.equal((await day(d(1))).answers.지수.text, "고친 답");
  assert.equal((await day(d(1))).bothAt, null);
  const r = await T.submitAnswer(db, "현하", "내 답", kst(d(1), "20:00"));
  assert.equal(r.revealed, true);
  assert.ok((await day(d(1))).bothAt);
  await rejects(T.submitAnswer(db, "지수", "또 고침", kst(d(1), "21:00")), "revealed");
  await rejects(T.submitAnswer(db, "현하", "   ", kst(d(1), "21:00")), "empty");
  await rejects(T.submitAnswer(db, "현하", "가".repeat(101), kst(d(1), "21:00")), "too-long");
  assert.equal(await count("notifications", (n) => n.type === "thermo_answered"), 1);
  assert.equal(await count("notifications", (n) => n.type === "thermo_reveal"), 1);
});

test("질문: 둘이 같은 질문, 한번 정해지면 문구를 바꿔도 그날은 고정, 다 쓰면 다음 사이클", async () => {
  const bank = [{ id: "a", text: "A ____" }, { id: "b", text: "B ____" }, { id: "c", text: "C ____" }];
  const q1 = (await T.ensureToday(db, kst(d(1), "07:00"), { bank })).day;
  await db.doc("appConfig/thermoQuestions").set({ edits: { [q1.questionId]: "바뀐 문구" } });
  const again = (await T.ensureToday(db, kst(d(1), "22:00"), { bank })).day;
  assert.equal(again.questionId, q1.questionId); assert.equal(again.text, q1.text);
  await db.doc("appConfig/thermoQuestions").delete();
  const ids = [q1.questionId];
  for (let i = 2; i <= 3; i++) ids.push((await T.ensureToday(db, kst(d(i)), { bank })).day.questionId);
  assert.deepEqual([...ids].sort(), ["a", "b", "c"]);               // 한 사이클 안에선 중복 없음
  const d4 = (await T.ensureToday(db, kst(d(4)), { bank })).day;
  assert.equal(d4.cycle, 2); assert.ok(d4.prevDate);                 // 다음 사이클 + 지난번 날짜 연결
  // 관리자가 추가한 질문은 우선 출제, 숨긴 질문은 안 나옴
  await db.doc("appConfig/thermoQuestions").set({ extra: [{ id: "x-1", text: "새 질문 ____" }], off: ["a", "b", "c"] });
  const d5 = (await T.ensureToday(db, kst(d(5)), { bank })).day;
  assert.equal(d5.questionId, "x-1");
});

test("실제 300개 은행: 300일 동안 중복 없이 출제", async () => {
  const seen = new Set();
  for (let i = 0; i < 300; i += 1) {
    const { day: x } = await T.ensureToday(db, kst(T.addDays(D0, i)));
    assert.ok(!seen.has(x.questionId), `중복 ${x.questionId}`); seen.add(x.questionId);
  }
  assert.equal(seen.size, 300);
});

test("스트릭: 연속 답변 +1, 하루 빼먹으면 정산 때 0, 다시 1부터 / 상한 1000°", async () => {
  await T.ensureToday(db, kst(D0));
  for (const i of [1, 2, 3]) await T.submitAnswer(db, "지수", "ㅎ", kst(d(i)));
  let s = await state();
  assert.equal(s.지수.streak, 3); assert.equal(s.지수.bestStreak, 3);
  await T.settle(db, kst(d(5), "00:05"));                        // d(4) 미답
  assert.equal((await state()).지수.streak, 0);
  await T.submitAnswer(db, "지수", "ㅎ", kst(d(5)));
  s = await state();
  assert.equal(s.지수.streak, 1); assert.equal(s.지수.bestStreak, 3);
  await setUser("지수", { temp: 999.5 });
  await T.submitAnswer(db, "지수", "ㅎ", kst(d(6)));
  assert.equal((await state()).지수.temp, 1000);
});

test("리마인더는 같은 날 1번, 답했거나 잠긴 사람은 제외", async () => {
  await T.ensureToday(db, kst(D0));
  await T.submitAnswer(db, "지수", "ㅎ", kst(d(1), "10:00"));
  let who = await T.claimReminders(db, kst(d(1), "20:00"));
  assert.deepEqual(who.map((w) => w.user), ["현하"]);
  who = await T.claimReminders(db, kst(d(1), "20:01"));
  assert.equal(who.length, 0);
  await setUser("현하", { temp: 0, locked: true });
  who = await T.claimReminders(db, kst(d(2), "20:00"));
  assert.deepEqual(who.map((w) => w.user), ["지수"]);
});

test("관리자 질문 미리보기: 내일 예상 = 실제 내일 질문, 수정·숨김·추가 반영, 읽기 전용, 현하 불가", async () => {
  await rejects(T.adminAction(db, "현하", { action: "questions" }, kst(D0)), "forbidden");
  // 상태가 없을 때도 아무것도 쓰지 않는다
  let o = await T.adminAction(db, "지수", { action: "questions" }, kst(D0));
  assert.equal((await db.doc(T.STATE_PATH).get()).exists, false);
  assert.equal(o.todayQ.expected, true); assert.equal(o.list.length, 300); assert.equal(o.active, 300);
  await T.ensureToday(db, kst(D0));
  assert.equal((await day(D0)).questionId, o.todayQ.id);          // 오늘 예상 = 실제
  o = await T.adminAction(db, "지수", { action: "questions" }, kst(D0, "23:00"));
  assert.equal(o.todayQ.id, (await day(D0)).questionId);
  await T.ensureToday(db, kst(d(1)));
  assert.equal((await day(d(1))).questionId, o.tomorrow.id);     // 내일 예상 = 실제
  // 숨김·수정·추가 → 미리보기와 실제 출제에 반영(추가 질문 우선)
  const hideId = o.list.find((x) => !x.used).id;
  await db.doc("appConfig/thermoQuestions").set({ off: [hideId], edits: { "x-1": "추가 질문 수정본 ___" }, extra: [{ id: "x-1", text: "추가 질문 ___" }] });
  o = await T.adminAction(db, "지수", { action: "questions" }, kst(d(1)));
  assert.equal(o.active, 300);                                     // 300 − 1 숨김 + 1 추가
  assert.equal(o.list.find((x) => x.id === hideId).off, true);
  const ex = o.list.find((x) => x.id === "x-1");
  assert.equal(ex.text, "추가 질문 수정본 ___"); assert.equal(ex.base, "추가 질문 ___"); assert.equal(ex.edited, true);
  assert.equal(o.tomorrow.id, "x-1");
  await T.ensureToday(db, kst(d(2)));
  assert.equal((await day(d(2))).text, "추가 질문 수정본 ___");
});
