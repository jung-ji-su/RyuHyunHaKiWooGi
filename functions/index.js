const { onRequest, onCall, HttpsError } = require("firebase-functions/v2/https");
const { onDocumentCreated } = require("firebase-functions/v2/firestore");
const { onSchedule }        = require("firebase-functions/v2/scheduler");
const { defineSecret }      = require("firebase-functions/params");
const admin                 = require("firebase-admin");
const fetch                 = require("node-fetch");
const crypto                = require("crypto");
const { unreadCountFor }    = require("./badge");

admin.initializeApp();

const BASE = "https://ryuhyunhakiwoogi.web.app";
const USERS = ["지수", "현하"];
// 값은 소스에 두지 않고 Secret Manager에서 관리 (firebase functions:secrets:set TEST_SECRET)
const TEST_SECRET = defineSecret("TEST_SECRET");
// 로그인 PIN도 동일한 방식(firebase functions:secrets:set PIN_JISU / PIN_HYUNHA)
const PIN_JISU   = defineSecret("PIN_JISU");
const PIN_HYUNHA = defineSecret("PIN_HYUNHA");

// fcmTokens/{user} 문서: 구버전은 { token } 하나, 신버전은 { token(최근), tokens[](전체 기기) }.
// 어느 형태든 읽을 수 있도록 두 필드를 합쳐서 중복 제거한다.
function extractTokens(data) {
  if (!data) return [];
  const list = Array.isArray(data.tokens) ? data.tokens : [];
  return [...new Set([...list, data.token].filter(t => typeof t === "string" && t))];
}

// 더 이상 유효하지 않은 토큰으로 판정하는 FCM 에러 코드
const DEAD_TOKEN_CODES = new Set([
  "messaging/registration-token-not-registered",
  "messaging/invalid-registration-token",
]);

// ── 공용: 만료된 토큰 하나만 문서에서 제거 (남은 기기 토큰은 보존) ──
async function pruneToken(user, deadToken) {
  const ref = admin.firestore().doc(`fcmTokens/${user}`);
  try {
    await admin.firestore().runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists) return;
      const data = snap.data();
      const remaining = extractTokens(data).filter(t => t !== deadToken);
      if (remaining.length === 0) { tx.delete(ref); return; }
      const latest = remaining.includes(data.token) ? data.token : remaining[remaining.length - 1];
      tx.set(ref, { token: latest, tokens: remaining }, { merge: true });
    });
  } catch (e) {
    console.error("FCM 토큰 정리 실패:", user, e);
  }
}

// ── 공용: 토큰 하나에 전송, 만료 토큰이면 정리 (실패해도 throw 안 함) ──
async function sendSafe(user, token, message) {
  try {
    await admin.messaging().send({ ...message, token });
    return true;
  } catch (e) {
    console.error("FCM send error:", user, e.code || e);
    if (DEAD_TOKEN_CODES.has(e.code)) await pruneToken(user, token);
    return false;
  }
}

// ── 공용: 활성 FCM 토큰 맵 반환 ({ 사용자: [토큰...] }) ─────────
async function getActiveTokenMap() {
  const map = {};
  await Promise.all(
    USERS.map(async (u) => {
      try {
        const snap = await admin.firestore().doc(`fcmTokens/${u}`).get();
        const tokens = snap.exists ? extractTokens(snap.data()) : [];
        if (tokens.length) map[u] = tokens;
      } catch (e) {
        console.error("FCM 토큰 조회 실패:", u, e);
      }
    })
  );
  return map;
}

// { 사용자: [토큰...] } → [{ user, token }, ...]
function flattenTokenMap(tokenMap) {
  return Object.entries(tokenMap).flatMap(([user, tokens]) => tokens.map(token => ({ user, token })));
}

// ── 공용: 전체 토큰에 메시지 병렬 전송 ─────────────────────────
async function sendToTokens(targets, title, body, link = BASE) {
  const message = {
    notification: { title, body },
    webpush: {
      notification: {
        icon: `${BASE}/icon.svg`,
        badge: `${BASE}/icon.svg`,
      },
      fcmOptions: { link },
    },
  };
  await Promise.all(targets.map(({ user, token }) => sendSafe(user, token, message)));
}

// ── 알림 타입 → 이동 경로 매핑 ──────────────────────────────────
const ROUTE = {
  diary:        `${BASE}/diary`,
  comment:      `${BASE}/diary`,
  like:         `${BASE}/diary`,
  schedule:     `${BASE}/schedule`,
  bucket:       `${BASE}/bucket`,
  bucket_add:   `${BASE}/bucket`,
  letter:       `${BASE}/letter`,
  letter_reply: `${BASE}/letter`,
  thermo:       `${BASE}/thermo`,
  hug:          `${BASE}/thermo`,
  temp_diff:    `${BASE}/thermo`,
  thermo_answered: `${BASE}/thermo`,
  thermo_reveal:   `${BASE}/thermo`,
  thermo_frozen:   `${BASE}/thermo`,
  thermo_rescued:  `${BASE}/thermo`,
  thermo_sos:      `${BASE}/thermo`,
  thermo_custom:   `${BASE}/thermo`,
  thermo_late:     `${BASE}/thermo`,
  coupon:       `${BASE}/coupons`,
  coupon_used:  `${BASE}/coupons`,
  photo:        `${BASE}/photobooth`,
  photo_done:   `${BASE}/photobooth`,
  village_visit: `${BASE}/village`,
  hamster_visit: `${BASE}/village`,
  hamster_baby: `${BASE}/village`,
  arcade_duel: `${BASE}/village?arcade=duel`,
  kitchen_gift: `${BASE}/village`,
  voice_gift:   `${BASE}/village`,
  voice_gift_open: `${BASE}/hamzzigawang`,
  minihome_ilchon: `${BASE}/village`,
  minihome_guest: `${BASE}/village?tab=guest`,
  minihome_reply_mine: `${BASE}/village?tab=guest`,
  minihome_reply_visit: `${BASE}/village?home=visit&tab=guest`,
  minihome_photo: `${BASE}/village?tab=album`,
  minihome_photo_visit: `${BASE}/village?home=visit&tab=album`,
  shorts:       `${BASE}/shorts`,
  jilta:        BASE,
};

// ── FCM 푸시 알림: notifications 문서 생성 시 상대방에게 전송 ────
exports.sendPushOnNotification = onDocumentCreated(
  "notifications/{notifId}",
  async (event) => {
    const data = event.data?.data();
    if (!data) return null;

    // 수신자 결정
    let recipient;
    if (data.type === "jilta" || data.type === "admin") {
      recipient = data.target;
    } else {
      if (!data.writer) return null;
      recipient = data.writer === "지수" ? "현하" : "지수";
    }
    if (!recipient) return null;

    // FCM 토큰 조회 (기기 여러 대 지원)
    const tokenSnap = await admin.firestore().doc(`fcmTokens/${recipient}`).get();
    if (!tokenSnap.exists) return null;
    const tokens = extractTokens(tokenSnap.data());
    if (tokens.length === 0) return null;

    // 앱 아이콘 배지: 이 푸시를 받는 사람의 "안 읽은 알림" 총개수를 data.badge로 실어 보낸다.
    // 서비스워커(firebase-messaging-sw.js)가 앱이 닫혀 있어도 이 값으로 배지를 갱신한다.
    // 서랍(useNotifications)과 같은 기준(badge.js)이라 앱을 열었을 때 숫자가 어긋나지 않는다. 계산 실패 시 배지는 건드리지 않는다.
    let badge = null;
    try {
      const recent = await admin.firestore().collection("notifications").orderBy("createdAt", "desc").limit(60).get();
      badge = unreadCountFor(recent.docs.map((d) => d.data()), recipient);
    } catch (e) {
      console.error("배지 개수 계산 실패:", e);
    }

    const message = {
      notification: {
        title: "부리부리 미니홈피 🐷",
        body: data.content ?? "새로운 알림이 있어요!",
      },
      ...(badge !== null ? { data: { badge: String(badge) } } : {}),
      webpush: {
        notification: {
          icon: `${BASE}/icon.svg`,
          badge: `${BASE}/icon.svg`,
          vibrate: [200, 100, 200],
        },
        fcmOptions: { link: ROUTE[data.type] ?? BASE },
      },
    };

    await Promise.all(tokens.map(token => sendSafe(recipient, token, message)));
    return null;
  }
);

// ── 날씨 관련 ────────────────────────────────────────────────────
const LOCATIONS = [
  { name: "동탄", lat: 37.2015, lon: 127.0726 },
  { name: "서울", lat: 37.5665, lon: 126.9780 },
];

const WMO = {
  0: "맑음☀️", 1: "대체로맑음🌤️", 2: "구름조금⛅", 3: "흐림☁️",
  45: "안개🌫️", 48: "안개🌫️",
  51: "이슬비🌦️", 53: "이슬비🌦️", 55: "이슬비🌦️",
  61: "비🌧️", 63: "비🌧️", 65: "폭우🌧️",
  71: "눈🌨️", 73: "눈🌨️", 75: "폭설❄️",
  80: "소나기🌦️", 81: "소나기🌦️", 82: "강한소나기🌧️",
  95: "뇌우⛈️", 96: "뇌우⛈️", 99: "뇌우⛈️",
};

async function fetchWeather(lat, lon) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}`
    + `&hourly=weather_code,temperature_2m`
    + `&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max`
    + `&timezone=Asia%2FSeoul&forecast_days=1`;
  const res = await fetch(url);
  const data = await res.json();

  const times = data.hourly.time;
  const codes = data.hourly.weather_code;
  const temps = data.hourly.temperature_2m;
  const at = (h) => {
    const i = times.findIndex(t => t.endsWith(`T${String(h).padStart(2, "0")}:00`));
    return i >= 0 ? `${WMO[codes[i]] ?? "?"} ${Math.round(temps[i])}°` : null;
  };

  const maxTemp  = Math.round(data.daily.temperature_2m_max[0]);
  const minTemp  = Math.round(data.daily.temperature_2m_min[0]);
  const rainProb = data.daily.precipitation_probability_max[0];

  return { morning: at(9), afternoon: at(14), evening: at(19), maxTemp, minTemp, rainProb };
}

// ── 매일 09:00 KST 날씨 알림 ────────────────────────────────────
exports.sendDailyWeather = onSchedule(
  { schedule: "0 6 * * *", timeZone: "Asia/Seoul" },
  async () => {
    const targets = flattenTokenMap(await getActiveTokenMap());
    if (targets.length === 0) return null;

    await Promise.all(
      LOCATIONS.map(async (loc) => {
        try {
          const w = await fetchWeather(loc.lat, loc.lon);
          const body = [
            w.morning   && `🌅 아침  ${w.morning}`,
            w.afternoon && `☀️ 점심  ${w.afternoon}`,
            w.evening   && `🌙 저녁  ${w.evening}`,
            `📊 최고 ${w.maxTemp}° / 최저 ${w.minTemp}° · 강수 ${w.rainProb}%💧`,
          ].filter(Boolean).join("\n");
          await sendToTokens(targets, `📍 ${loc.name} 오늘 날씨`, body);
        } catch (e) {
          console.error(`날씨 fetch 오류 ${loc.name}:`, e);
        }
      })
    );
    return null;
  }
);

// ── 기념일 카운트다운 + 이번주 일정 브리핑 ───────────────────────
const KO_DAYS = ["일", "월", "화", "수", "목", "금", "토"];
const MILESTONES = [90, 60, 30, 7, 3, 2, 1];

function daysUntil(dateStr) {
  const e = new Date(dateStr);
  const event = new Date(e.getFullYear(), e.getMonth(), e.getDate());
  const n = new Date();
  const today = new Date(n.getFullYear(), n.getMonth(), n.getDate());
  return Math.round((event - today) / 86400000);
}

exports.sendDailyReminders = onSchedule(
  { schedule: "0 9 * * *", timeZone: "Asia/Seoul" },
  async () => {
    const targets = flattenTokenMap(await getActiveTokenMap());
    if (targets.length === 0) return null;

    // ① 기념일 카운트다운 — ②와 독립적으로 실행(한쪽이 실패해도 나머지는 발송)
    try {
      const importantSnap = await admin.firestore()
        .collection("schedules")
        .where("isImportant", "==", true)
        .get();

      const seen = new Set();
      for (const doc of importantSnap.docs) {
        const { title, date } = doc.data();
        const key = `${title}|${date}`;
        if (seen.has(key)) continue;
        seen.add(key);

        const days = daysUntil(date);
        if (MILESTONES.includes(days)) {
          const d = new Date(date);
          const dateLabel = `${d.getMonth() + 1}월 ${d.getDate()}일 (${KO_DAYS[d.getDay()]})`;
          await sendToTokens(targets, `🎉 기념일 D-${days}`, `${title}\n${dateLabel}`);
        }
      }
    } catch (e) {
      console.error("기념일 알림 실패:", e);
    }

    // ② 이번주 일정 브리핑 (월요일만)
    try {
      const now = new Date();
      if (now.getDay() === 1) {
        const weekDates = Array.from({ length: 7 }, (_, i) => {
          const d = new Date(now);
          d.setDate(now.getDate() + i);
          return d.toDateString();
        });

        const schedSnap = await admin.firestore()
          .collection("schedules")
          .where("date", "in", weekDates)
          .get();

        let body;
        if (schedSnap.empty) {
          body = "이번주 등록된 일정이 없어요 🕊️\n같이 뭔가 계획해봐요!";
        } else {
          const seenSched = new Set();
          const lines = schedSnap.docs
            .map(d => d.data())
            .sort((a, b) => new Date(a.date) - new Date(b.date))
            .filter(s => {
              const k = `${s.date}|${s.title}`;
              if (seenSched.has(k)) return false;
              seenSched.add(k);
              return true;
            })
            .map(s => {
              const d = new Date(s.date);
              return `${d.getMonth()+1}/${d.getDate()}(${KO_DAYS[d.getDay()]}) ${s.title}`;
            });
          body = lines.join("\n");
        }

        await sendToTokens(targets, "📅 이번주 일정 브리핑", body);
      }
    } catch (e) {
      console.error("주간 브리핑 실패:", e);
    }

    return null;
  }
);

// ── 햄찌 위험 알림: 매일 20:00 KST, 상대 펫이 3일/4일째 미접속이면 "상대방"에게 푸시 ──────
// 5일 미접속이면 펫이 떠나므로(클라이언트 CoupleTamagotchi.jsx) 그 전에 경고한다. 이미 죽은 펫엔 안 보냄.
// 중복 방지: petAlerts/{주인} 문서에 "마지막방문일:일수" 키를 트랜잭션으로 먼저 기록한 뒤 전송한다.
// 판단 로직은 petWarnings.js(테스트 가능한 순수 함수)에 있다.
const { runPetWarnings, todayKST } = require("./petWarnings");

exports.sendPetWarnings = onSchedule(
  { schedule: "0 20 * * *", timeZone: "Asia/Seoul" },
  async () => {
    const db = admin.firestore();
    const result = await runPetWarnings({
      readPets: async () => {
        const snap = await db.doc("couple_tamagotchi/jisu_hyunha").get();
        return snap.exists ? snap.data() : {};
      },
      readStates: async () => {
        const states = {};
        await Promise.all(USERS.map(async (u) => {
          const s = await db.doc(`petAlerts/${u}`).get();
          if (s.exists) states[u] = s.data();
        }));
        return states;
      },
      getTokens: async (user) => {
        const snap = await db.doc(`fcmTokens/${user}`).get();
        return snap.exists ? extractTokens(snap.data()) : [];
      },
      claim: (owner, key) => db.runTransaction(async (tx) => {
        const ref = db.doc(`petAlerts/${owner}`);
        const snap = await tx.get(ref);
        if (snap.exists && snap.data().lastWarnKey === key) return false;
        tx.set(ref, { lastWarnKey: key, lastWarnAt: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });
        return true;
      }),
      send: (user, token, { title, body }) => sendSafe(user, token, {
        notification: { title, body },
        webpush: {
          notification: { icon: `${BASE}/icon.svg`, badge: `${BASE}/icon.svg`, vibrate: [200, 100, 200] },
          fcmOptions: { link: `${BASE}/tamagotchi` },
        },
      }),
    }, todayKST());
    console.log("햄찌 위험 알림:", JSON.stringify(result));
    // 온도계: 오늘 질문 아직 안 한 사람에게(같은 날 1번 — claimReminders가 트랜잭션으로 표시)
    try {
      const who = await thermo.claimReminders(db);
      for (const { user, title, body } of who) {   // 문구는 thermo.reminderText(상대 답 여부·직접 만든 질문 반영)
        const snap = await db.doc(`fcmTokens/${user}`).get();
        const tokens = snap.exists ? extractTokens(snap.data()) : [];
        await Promise.all(tokens.map((token) => sendSafe(user, token, {
          notification: { title, body },
          webpush: { notification: { icon: `${BASE}/icon.svg`, badge: `${BASE}/icon.svg` }, fcmOptions: { link: `${BASE}/thermo` } },
        })));
      }
      console.log("온도계 리마인더:", JSON.stringify(who));
    } catch (e) {
      console.error("온도계 리마인더 실패:", e);
    }
    return null;
  }
);

// ── 날씨 알림 즉시 테스트: ?secret=... 로 호출 (값은 Secret Manager의 TEST_SECRET) ─
exports.sendTestWeather = onRequest(
  { cors: true, secrets: [TEST_SECRET] },
  async (req, res) => {
    const secret = req.query.secret || req.body?.secret;
    if (secret !== TEST_SECRET.value()) { res.status(401).json({ error: "인증 실패" }); return; }

    const targets = flattenTokenMap(await getActiveTokenMap());
    if (targets.length === 0) {
      res.status(200).json({ ok: false, error: "등록된 FCM 토큰 없음" });
      return;
    }

    const results = [];
    for (const loc of LOCATIONS) {
      try {
        const w = await fetchWeather(loc.lat, loc.lon);
        const line1 = [
          w.morning   && `아침 ${w.morning}`,
          w.afternoon && `점심 ${w.afternoon}`,
          w.evening   && `저녁 ${w.evening}`,
        ].filter(Boolean).join("  /  ");
        const line2 = `최고 ${w.maxTemp}° / 최저 ${w.minTemp}° · 강수 ${w.rainProb}%💧`;
        await sendToTokens(targets, `📍 ${loc.name} 오늘 날씨 [테스트]`, `${line1}\n${line2}`);
        results.push({ loc: loc.name, ok: true, line1, line2 });
      } catch (e) {
        results.push({ loc: loc.name, ok: false, error: e.message });
      }
    }
    res.json({ ok: true, results });
  }
);

// ── 테스트 푸시: ?user=지수&secret=... 로 호출 (값은 Secret Manager의 TEST_SECRET) ─
exports.sendTestPush = onRequest(
  { cors: true, secrets: [TEST_SECRET] },
  async (req, res) => {
    const secret = req.query.secret || req.body?.secret;
    if (secret !== TEST_SECRET.value()) { res.status(401).json({ error: "인증 실패" }); return; }

    const user = req.query.user || req.body?.user;
    if (!user) { res.status(400).json({ error: "user 파라미터 필요" }); return; }

    const tokenSnap = await admin.firestore().doc(`fcmTokens/${user}`).get();
    if (!tokenSnap.exists) { res.status(404).json({ error: "토큰 없음" }); return; }
    const tokenData = tokenSnap.data();
    const token = tokenData.token || extractTokens(tokenData)[0];
    if (!token) { res.status(404).json({ error: "토큰 없음" }); return; }

    try {
      const result = await admin.messaging().send({
        token,
        notification: {
          title: "🐷 테스트 알림",
          body: `${user}에게 테스트 푸시 전송 성공!`,
        },
        webpush: {
          notification: {
            icon: `${BASE}/icon.svg`,
            badge: `${BASE}/icon.svg`,
            vibrate: [200, 100, 200],
          },
          fcmOptions: { link: BASE },
        },
      });
      res.json({ ok: true, messageId: result });
    } catch (e) {
      console.error("sendTestPush error:", e);
      res.status(500).json({ error: e.message, code: e.code });
    }
  }
);

// ── 로그인: PIN 서버 검증 + 커스텀 토큰 발급 ──────────────────────
// PIN 값은 Secret Manager(PIN_JISU/PIN_HYUNHA)에만 존재 — 소스·클라이언트 번들 어디에도 없음.
// uid는 "지수"/"현하" 문자열 그대로 고정 사용(앱 전체가 이미 이 문자열을 currentUser로 쓰고 있어
// Firestore 데이터의 writer/from/to 등 어떤 필드도 바뀔 필요 없음).
const LOGIN_MAX_ATTEMPTS = 5;
const LOGIN_LOCKOUT_MS = 15 * 60 * 1000; // 15분

// 길이가 달라도(타이밍으로 길이 추측 못 하게) 항상 32바이트 해시로 맞춰서 비교.
// 입력/저장 양쪽 다 앞뒤 공백·개행을 제거하고 비교한다(secrets:set 입력 시 개행이
// 섞여 들어가는 사고를 방지).
function constantTimeEqual(a, b) {
  const ha = crypto.createHash("sha256").update(String(a).trim()).digest();
  const hb = crypto.createHash("sha256").update(String(b).trim()).digest();
  return crypto.timingSafeEqual(ha, hb);
}

// 하나의 트랜잭션 안에서: 잠금 확인 → (잠겨있지 않을 때만) PIN 비교 → 결과에 따라 카운트/잠금 갱신.
// 잠긴 동안은 PIN 비교 자체를 하지 않는다.
async function verifyPinWithRateLimit(user, pin, expectedPin) {
  const ref = admin.firestore().doc(`authAttempts/${user}`);
  return admin.firestore().runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const data = snap.exists ? snap.data() : {};
    const now = Date.now();

    if (data.lockedUntil && data.lockedUntil > now) {
      return { ok: false, locked: true, retryAfterMs: data.lockedUntil - now };
    }

    const match = constantTimeEqual(pin, expectedPin);

    if (match) {
      tx.set(ref, { count: 0, lockedUntil: 0, updatedAt: now });
      return { ok: true };
    }

    const newCount = (data.count || 0) + 1;
    if (newCount >= LOGIN_MAX_ATTEMPTS) {
      tx.set(ref, { count: 0, lockedUntil: now + LOGIN_LOCKOUT_MS, updatedAt: now });
      return { ok: false, locked: true, retryAfterMs: LOGIN_LOCKOUT_MS };
    }
    tx.set(ref, { count: newCount, lockedUntil: 0, updatedAt: now });
    return { ok: false, locked: false, remainingAttempts: LOGIN_MAX_ATTEMPTS - newCount };
  });
}

const AUTH_UID = { "지수": "jisu", "현하": "hyunha" };

exports.verifyPinAndSignIn = onCall(
  { secrets: [PIN_JISU, PIN_HYUNHA] },
  async (request) => {
    const { user, pin } = request.data || {};
    if (user !== "지수" && user !== "현하") {
      throw new HttpsError("invalid-argument", "잘못된 사용자예요.");
    }
    if (typeof pin !== "string" || !pin) {
      throw new HttpsError("invalid-argument", "PIN을 입력해주세요.");
    }

    const expectedPin = user === "지수" ? PIN_JISU.value() : PIN_HYUNHA.value();
    const result = await verifyPinWithRateLimit(user, pin, expectedPin);

    if (result.locked) {
      const minutes = Math.max(1, Math.ceil(result.retryAfterMs / 60000));
      throw new HttpsError("resource-exhausted", `너무 많이 틀렸어요! ${minutes}분 후에 다시 시도해주세요.`);
    }
    if (!result.ok) {
      throw new HttpsError("permission-denied", "PIN이 틀렸어요.");
    }

    try {
      // uid는 ASCII('jisu'/'hyunha') — 한글 uid는 규칙 배포 사고(2026-11-23)의 의심 요인이라 피한다.
      // 데이터는 전부 "지수"/"현하" 이름 문자열 키를 쓰므로 uid 변경은 데이터에 영향이 없다(이름은 클레임 name으로도 싣는다).
      const token = await admin.auth().createCustomToken(AUTH_UID[user], { role: user, name: user });
      return { token };
    } catch (e) {
      // PIN은 맞았는데 여기서 실패하면 거의 항상 서비스 계정 IAM 설정 문제
      // (roles/iam.serviceAccountTokenCreator 자기 자신 부여 누락)라서, "PIN 틀림"과
      // 절대 같은 메시지로 섞이면 안 됨 — 원인 추적이 불가능해짐.
      console.error("createCustomToken 실패(PIN 검증은 통과):", e);
      throw new HttpsError("internal", "로그인 처리 중 서버 오류가 발생했어요. 잠시 후 다시 시도해주세요.");
    }
  }
);

// ── 감정 온도계(오늘의 질문) — 로직은 thermo.js(트랜잭션, now 주입 테스트: thermo.test.js) ──────
// 온도·잠금은 서버만 바꾼다. 날짜는 서버 KST 기준이라 클라이언트가 보낸 날짜는 아예 받지 않는다.
const thermo = require("./thermo");
const NAME_BY_UID = { jisu: "지수", hyunha: "현하" };
const thermoCall = (fn) => onCall(async (request) => {
  const me = request.auth && NAME_BY_UID[request.auth.uid];
  if (!me) throw new HttpsError("unauthenticated", "로그인이 필요해요.");
  try {
    return await fn(me, request.data || {});
  } catch (e) {
    if (e instanceof thermo.ThermoError) throw new HttpsError("failed-precondition", e.message, { code: e.code });
    console.error("온도계 함수 실패:", e);
    throw new HttpsError("internal", "잠시 후 다시 시도해 주세요.");
  }
});
exports.thermoToday = thermoCall(async () => ({ today: (await thermo.ensureToday(admin.firestore())).today }));
exports.thermoAnswer = thermoCall((me, d) => thermo.submitAnswer(admin.firestore(), me, d.text));
exports.thermoRescue = thermoCall((me) => thermo.rescuePartner(admin.firestore(), me));
exports.thermoSos = thermoCall((me) => thermo.sendSos(admin.firestore(), me));
exports.thermoAdmin = thermoCall((me, d) => thermo.adminAction(admin.firestore(), me, { action: d.action, user: d.user, temp: d.temp, date: d.date }));
// 지난 질문에 늦게 답하기(문답집): 온도 변화 없음, 상대도 답했으면 그날 공개
exports.thermoLateAnswer = thermoCall((me, d) => thermo.submitLateAnswer(admin.firestore(), me, d.date, d.text));
// 직접 만든 질문: submit(오늘 교체 또는 예약) / edit·cancel(작성자, 아무도 답하기 전까지)
exports.thermoCustom = thermoCall((me, d) => (d.op === "submit"
  ? thermo.submitCustom(admin.firestore(), me, d.text)
  : thermo.changeCustom(admin.firestore(), me, { op: d.op === "edit" ? "edit" : "cancel", date: d.date, text: d.text })));

// 매일 00:05 KST: 어제까지 미답변 감점(−2°, 하루 1번) + 오늘 질문 고정
exports.settleThermo = onSchedule(
  { schedule: "5 0 * * *", timeZone: "Asia/Seoul" },
  async () => {
    const db = admin.firestore();
    const settled = await thermo.settle(db);
    const { today, day } = await thermo.ensureToday(db);
    console.log("온도계 정산:", today, day.questionId, JSON.stringify(settled));
    return null;
  }
);
// ── 우리 숏폼 노래 검색 프록시(2026-12-07) ──────────────────────────────
// iTunes Search API는 아이폰 브라우저(User-Agent)로 부르면 301로 musics:// 앱 주소로 보내서 fetch가 실패한다.
// 그래서 서버에서 대신 검색해 필요한 필드만 돌려준다. 미리듣기(audio-ssl)·앨범 그림(mzstatic)은 아이폰에서도 바로 열린다.
exports.songSearch = onCall(async (request) => {
  if (!(request.auth && NAME_BY_UID[request.auth.uid])) throw new HttpsError("unauthenticated", "로그인이 필요해요.");
  const term = String((request.data && request.data.term) || "").trim().slice(0, 80);
  if (!term) return { results: [] };
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&country=US&media=music&entity=song&limit=20`;
  try {
    const r = await fetch(url, { redirect: "error" });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const j = await r.json();
    const results = (j.results || []).filter((x) => x.previewUrl).map((x) => ({
      id: x.trackId, title: x.trackName, artist: x.artistName, preview: x.previewUrl, small: x.artworkUrl100 || "",
    }));
    return { results };
  } catch (e) {
    console.error("노래 검색 실패:", e);
    throw new HttpsError("unavailable", "잠시 후 다시 시도해 주세요.");
  }
});
