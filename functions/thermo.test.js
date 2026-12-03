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
  assert.equal((await state()).현하.temp, 365);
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
  // 알림: 첫 답·수정 땐 없음, 둘 다 답한 순간 양쪽에 1개씩(수신자 = writer의 상대), 그 뒤 재시도·거부에도 추가 없음
  assert.equal(await count("notifications", (n) => n.type === "thermo_answered"), 0);
  assert.equal(await count("notifications", (n) => n.type === "thermo_reveal"), 2);
  assert.equal(await count("notifications", (n) => n.type === "thermo_reveal" && n.writer === "현하"), 1);   // → 지수
  assert.equal(await count("notifications", (n) => n.type === "thermo_reveal" && n.writer === "지수"), 1);   // → 현하
  assert.equal((await day(d(1))).revealNotified, true);
});

test("공개 알림: 두 사람이 동시에 답해도 공개 알림은 양쪽 1개씩만", async () => {
  await T.ensureToday(db, kst(D0));
  await Promise.all([T.submitAnswer(db, "지수", "a", kst(d(1))), T.submitAnswer(db, "현하", "b", kst(d(1))),
    T.submitAnswer(db, "지수", "a2", kst(d(1))), T.submitAnswer(db, "현하", "b2", kst(d(1)))].map((p) => p.catch(() => null)));
  assert.equal(await count("notifications", (n) => n.type === "thermo_reveal"), 2);
  assert.equal(await count("notifications", (n) => n.type === "thermo_answered"), 0);
  const s = await state();
  assert.equal(s.지수.temp, 37.5); assert.equal(s.현하.temp, 37.5);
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

test("스트릭: 연속 답변 +1, 하루 빼먹으면 정산 때 0, 다시 1부터 / 상한 365°", async () => {
  await T.ensureToday(db, kst(D0));
  for (const i of [1, 2, 3]) await T.submitAnswer(db, "지수", "ㅎ", kst(d(i)));
  let s = await state();
  assert.equal(s.지수.streak, 3); assert.equal(s.지수.bestStreak, 3);
  await T.settle(db, kst(d(5), "00:05"));                        // d(4) 미답
  assert.equal((await state()).지수.streak, 0);
  await T.submitAnswer(db, "지수", "ㅎ", kst(d(5)));
  s = await state();
  assert.equal(s.지수.streak, 1); assert.equal(s.지수.bestStreak, 3);
  await setUser("지수", { temp: 364.5 });
  await T.submitAnswer(db, "지수", "ㅎ", kst(d(6)));
  assert.equal((await state()).지수.temp, 365);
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
  assert.equal((await day(d(2))).text, "추가 질문 수정본 ____");   // 출제 땐 빈칸 표기 통일
});

// ── 직접 만든 질문 ──
const cdoc = async (date) => { const s = await db.doc(`thermoCustom/${date}`).get(); return s.exists ? s.data() : null; };

test("직접 질문: 아무도 안 답했으면 오늘 즉시 교체(자동 질문 소모 취소), 작성자 표시, 답하면 +1°", async () => {
  await T.ensureToday(db, kst(D0));
  const auto = await day(D0);
  assert.ok((await state()).qUsed.includes(auto.questionId));
  const r = await T.submitCustom(db, "현하", "  우리 첫 데이트 장소는 ___ 였지  ", kst(D0, "13:00"));
  assert.deepEqual([r.date, r.today], [D0, true]);
  const dd = await day(D0);
  assert.equal(dd.text, "우리 첫 데이트 장소는 ____ 였지");            // 빈칸 표기 통일
  assert.deepEqual(dd.custom, { author: "현하" });
  assert.equal((await state()).qUsed.includes(auto.questionId), false); // 자동 질문은 다음에 다시 나올 수 있음
  assert.equal((await cdoc(D0)).author, "현하");
  await T.submitAnswer(db, "지수", "한강", kst(D0, "14:00"));
  assert.equal((await state()).지수.temp, 37.5);
  assert.ok(await count("notifications", (n) => n.type === "thermo_custom") === 1);
});

test("직접 질문: 상태·오늘 문서가 아직 없을 때도 바로 오늘 질문이 됨", async () => {
  const r = await T.submitCustom(db, "지수", "오늘 ____ 먹자", kst(D0, "09:00"));
  assert.equal(r.today, true);
  assert.equal((await day(D0)).text, "오늘 ____ 먹자");
  assert.deepEqual((await state()).qUsed, []);
});

test("직접 질문: 두 사람 동시 작성 → 하나는 오늘, 하나는 내일 예약, 예약은 다음 날 실제로 출제", async () => {
  await T.ensureToday(db, kst(D0));
  const [a, b] = await Promise.all([T.submitCustom(db, "지수", "지수 질문 ____", kst(D0, "10:00")), T.submitCustom(db, "현하", "현하 질문 ____", kst(D0, "10:00"))]);
  const dates = [a.date, b.date].sort();
  assert.deepEqual(dates, [D0, d(1)]);
  const first = a.today ? "지수" : "현하", second = a.today ? "현하" : "지수";
  assert.equal((await day(D0)).custom.author, first);
  assert.equal((await day(d(1))), undefined);                      // 예약일 문서는 그날 생긴다
  const o = await T.adminAction(db, "지수", { action: "questions" }, kst(D0, "20:00"));
  assert.equal(o.tomorrow.text, `${second} 질문 ____`); assert.equal(o.tomorrow.author, second);
  assert.equal(o.customs.length, 2);
  await T.settle(db, kst(d(1), "00:05")); await T.ensureToday(db, kst(d(1), "00:05"));
  const t = await day(d(1));
  assert.equal(t.text, `${second} 질문 ____`); assert.deepEqual(t.custom, { author: second });
});

test("직접 질문: 이미 누가 답했으면 내일로 예약(오늘 질문·답 그대로), 내일도 차 있으면 모레", async () => {
  await T.ensureToday(db, kst(D0));
  const before = await day(D0);
  await T.submitAnswer(db, "지수", "ㅎ", kst(D0, "10:00"));
  let r = await T.submitCustom(db, "현하", "첫 번째 ____", kst(D0, "11:00"));
  assert.deepEqual([r.date, r.today], [d(1), false]);
  const after = await day(D0);
  assert.equal(after.text, before.text); assert.equal(after.answers.지수.text, "ㅎ");
  r = await T.submitCustom(db, "지수", "두 번째 ____", kst(D0, "11:01"));
  assert.equal(r.date, d(2));
  // 오늘이 이미 직접 질문이어도(아무도 안 답했더라도) 하루 1개 → 예약
  await T.ensureToday(db, kst(d(1)));
  r = await T.submitCustom(db, "지수", "세 번째 ____", kst(d(1), "09:00"));
  assert.equal(r.date, d(3));
});

test("직접 질문: 작성자만 수정·취소, 아무도 답하기 전까지만 / 취소하면 원래 자동 질문으로", async () => {
  await T.ensureToday(db, kst(D0));
  const auto = await day(D0);
  await T.submitCustom(db, "현하", "원래 ____", kst(D0, "10:00"));
  await rejects(T.changeCustom(db, "지수", { op: "edit", date: D0, text: "남의 것 ____" }, kst(D0)), "forbidden");
  await T.changeCustom(db, "현하", { op: "edit", date: D0, text: "고친 ____" }, kst(D0, "10:05"));
  assert.equal((await day(D0)).text, "고친 ____"); assert.equal((await cdoc(D0)).text, "고친 ____");
  await T.changeCustom(db, "현하", { op: "cancel", date: D0 }, kst(D0, "10:10"));
  const back = await day(D0);
  assert.equal(back.questionId, auto.questionId); assert.equal(back.custom, undefined);
  assert.equal(await cdoc(D0), null);
  assert.ok((await state()).qUsed.includes(auto.questionId));
  // 다시 작성 → 답 달린 뒤엔 수정·취소 불가
  await T.submitCustom(db, "현하", "다시 ____", kst(D0, "11:00"));
  await T.submitAnswer(db, "지수", "ㅎ", kst(D0, "11:30"));
  await rejects(T.changeCustom(db, "현하", { op: "edit", date: D0, text: "또 ____" }, kst(D0, "12:00")), "answered");
  await rejects(T.changeCustom(db, "현하", { op: "cancel", date: D0 }, kst(D0, "12:00")), "answered");
  // 예약은 그날 전까지 자유롭게 수정·취소, 취소하면 그날은 자동 질문
  const r = await T.submitCustom(db, "현하", "예약 ____", kst(D0, "13:00"));
  await T.changeCustom(db, "현하", { op: "edit", date: r.date, text: "예약 고침 ____" }, kst(D0, "13:01"));
  assert.equal((await cdoc(r.date)).text, "예약 고침 ____");
  await T.changeCustom(db, "현하", { op: "cancel", date: r.date }, kst(D0, "13:02"));
  await T.ensureToday(db, kst(r.date));
  assert.equal((await day(r.date)).custom, undefined);
  // 지난 날짜는 작성자도 못 고침
  await rejects(T.changeCustom(db, "현하", { op: "edit", date: D0, text: "x ____" }, kst(d(1))), "past");
});

test("직접 질문: 관리자 삭제(현하 불가) — 예약 삭제, 오늘(답 없음) 삭제는 자동 질문 복귀, 잠긴 사람·빈 글·긴 글 거부", async () => {
  await T.ensureToday(db, kst(D0));
  const auto = await day(D0);
  await T.submitCustom(db, "현하", "오늘 것 ____", kst(D0));
  const r = await T.submitCustom(db, "현하", "예약 것 ____", kst(D0));
  await rejects(T.adminAction(db, "현하", { action: "deleteCustom", date: r.date }, kst(D0)), "forbidden");
  await T.adminAction(db, "지수", { action: "deleteCustom", date: r.date }, kst(D0));
  assert.equal(await cdoc(r.date), null);
  await T.adminAction(db, "지수", { action: "deleteCustom", date: D0 }, kst(D0));
  assert.equal((await day(D0)).questionId, auto.questionId);
  await rejects(T.submitCustom(db, "지수", "   ", kst(D0)), "empty");
  await rejects(T.submitCustom(db, "지수", "가".repeat(101), kst(D0)), "too-long");
  await setUser("지수", { temp: 0, locked: true });
  await rejects(T.submitCustom(db, "지수", "잠김 ____", kst(D0)), "locked");
});

// ── 늦은 답(문답집) ──
test("늦은 답: 한 명만 답한 지난 날에 늦게 답하면 공개, 온도·연속·감점 그대로, 기다린 사람에게만 알림 1번", async () => {
  await T.ensureToday(db, kst(D0));
  await T.ensureToday(db, kst(d(1)));
  await T.submitAnswer(db, "지수", "지수 답", kst(d(1), "10:00"));       // 현하는 안 답함
  await T.settle(db, kst(d(2), "00:05"));                                 // 현하 −2
  let s = await state();
  assert.equal(s.현하.temp, 34.5); assert.equal(s.지수.temp, 37.5);
  const before = { ...s.현하 };
  const r = await T.submitLateAnswer(db, "현하", d(1), "늦은 현하 답", kst(d(3), "15:00"));
  assert.equal(r.revealed, true);
  const dd = await day(d(1));
  assert.equal(dd.answers.현하.text, "늦은 현하 답"); assert.equal(dd.answers.현하.late, true); assert.ok(dd.bothAt);
  s = await state();
  assert.equal(s.현하.temp, before.temp); assert.equal(s.현하.streak, before.streak); assert.equal(s.현하.answered, before.answered);
  assert.equal(s.현하.lastAnswered, before.lastAnswered);
  // 정산을 다시 돌려도 이미 정산된 날은 그대로(중복 감점·환불 없음)
  await T.settle(db, kst(d(3), "16:00"));
  assert.equal((await state()).현하.temp, 34.5 - 2);                     // d(2)는 미답 → −2 한 번만
  await T.settle(db, kst(d(3), "17:00"));
  assert.equal((await state()).현하.temp, 32.5);
  const late = (await db.collection("notifications").get()).docs.map((x) => x.data()).filter((n) => n.type === "thermo_late");
  assert.equal(late.length, 1); assert.equal(late[0].writer, "현하");      // → 지수에게
  await rejects(T.submitLateAnswer(db, "현하", d(1), "또", kst(d(3))), "already");
  await rejects(T.submitLateAnswer(db, "지수", d(1), "또", kst(d(3))), "already");
});

test("늦은 답: 정산 전(자정~00:05)에 어제를 늦게 채워도 감점은 그대로", async () => {
  await T.ensureToday(db, kst(D0));
  await T.ensureToday(db, kst(d(1)));
  await T.submitLateAnswer(db, "현하", d(1), "꼼수", kst(d(2), "00:01"));   // 날짜가 바뀐 직후, 정산 전
  await T.settle(db, kst(d(2), "00:05"));
  const s = await state();
  assert.equal(s.현하.temp, 34.5); assert.equal(s.지수.temp, 34.5);
  assert.equal(await count("thermoLog", (l) => l.reason === "miss"), 2);
});

test("늦은 답: 아무도 안 답한 날도 남길 수 있고(공개 안 됨·알림 없음), 오늘·미래·없는 날·잠긴 사람은 거부", async () => {
  await T.ensureToday(db, kst(D0));
  await T.ensureToday(db, kst(d(1)));
  const r = await T.submitLateAnswer(db, "지수", d(1), "혼자 남김", kst(d(2)));
  assert.equal(r.revealed, false);
  const dd = await day(d(1));
  assert.equal(dd.bothAt, null); assert.equal(dd.answers.지수.late, true);
  assert.equal(await count("notifications", (n) => n.type === "thermo_late"), 0);
  // 나중에 현하가 채우면 공개 + 지수에게 알림
  await T.submitLateAnswer(db, "현하", d(1), "나도", kst(d(4)));
  assert.ok((await day(d(1))).bothAt);
  assert.equal(await count("notifications", (n) => n.type === "thermo_late" && n.writer === "현하"), 1);
  await rejects(T.submitLateAnswer(db, "지수", d(2), "오늘", kst(d(2))), "not-past");
  await rejects(T.submitLateAnswer(db, "지수", d(5), "미래", kst(d(2))), "not-past");
  await rejects(T.submitLateAnswer(db, "지수", "2020-01-01", "옛날", kst(d(2))), "not-found");
  await rejects(T.submitLateAnswer(db, "지수", d(1), "   ", kst(d(2))), "empty");
  await setUser("지수", { temp: 0, locked: true });
  await rejects(T.submitLateAnswer(db, "지수", D0, "잠김", kst(d(2))), "locked");
});

test("리마인더 문구: 상대가 답했으면 궁금증, 아니면 감점 안내, 상대가 만든 질문 반영 / 중복·잠금 규칙 유지", async () => {
  await T.ensureToday(db, kst(D0));
  await T.submitAnswer(db, "현하", "ㅎ", kst(d(1), "09:00"));
  let who = await T.claimReminders(db, kst(d(1), "20:00"));
  assert.equal(who.length, 1);
  assert.equal(who[0].user, "지수"); assert.equal(who[0].partnerAnswered, true);
  assert.match(who[0].title, /현하는 벌써 답했어요/); assert.match(who[0].body, /오늘 질문/);
  assert.equal((await T.claimReminders(db, kst(d(1), "20:01"))).length, 0);     // 같은 날 1번
  // 상대가 만든 질문 + 아무도 안 답함
  await T.submitCustom(db, "현하", "현하 질문 ____", kst(d(2), "09:00"));
  who = await T.claimReminders(db, kst(d(2), "20:00"));
  const j = who.find((w) => w.user === "지수"), h = who.find((w) => w.user === "현하");
  assert.match(j.title, /현하가 만든 질문이 와 있어요/); assert.match(j.body, /2° 내려가요/);
  assert.match(h.title, /오늘 질문 아직이에요/);                                // 내가 만든 질문엔 "와 있어요" 안 씀
  // 상대가 만든 질문에 상대가 이미 답함
  await T.submitCustom(db, "지수", "지수 질문 ____", kst(d(3), "09:00"));
  await T.submitAnswer(db, "지수", "ㅎ", kst(d(3), "10:00"));
  who = await T.claimReminders(db, kst(d(3), "20:00"));
  assert.equal(who.length, 1); assert.match(who[0].body, /지수가 만든 질문에 지수가 뭐라고 썼을까/);
  // 잠긴 사람 제외
  await setUser("지수", { temp: 0, locked: true });
  who = await T.claimReminders(db, kst(d(4), "20:00"));
  assert.deepEqual(who.map((w) => w.user), ["현하"]);
});
