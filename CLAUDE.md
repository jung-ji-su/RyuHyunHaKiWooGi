# CLAUDE.md

## 보안: 인증과 규칙 (2026-11-26 완료)

- **인증**: PIN은 Cloud Function `verifyPinAndSignIn`이 검증하고 커스텀 토큰을 준다. 토큰 uid는 **ASCII `jisu`/`hyunha`**
  (`functions/index.js`의 `AUTH_UID`), 화면·데이터에서 쓰는 이름("지수"/"현하")은 클라이언트가 `useAuth.jsx`의 `UID_TO_NAME`으로 바꿔 쓴다.
  **데이터는 전부 이름 문자열 키**(`writer`, `sender`, `fcmTokens/지수` …)라서 uid와 무관하다 — 코드에서 uid를 쓰는 곳은 위 두 군데뿐.
  예전 한글 uid·익명 세션은 `useAuth`가 로그아웃시켜 로그인 화면으로 보낸다.
- **익명 로그인은 콘솔에서 비활성화**돼 있다(코드에도 호출 없음). 다시 켜지 말 것.
- **규칙은 최종본이 라이브에 배포돼 있다**: `firestore.rules`/`storage.rules` = uid `jisu`/`hyunha`만 읽기·쓰기, `authAttempts`는 클라이언트 전면 차단.
  새 컬렉션/Storage 경로는 와일드카드가 받아주므로 규칙을 고칠 필요 없다.
- **규칙 배포는 신중하게**: 규칙을 고쳤을 때만 `firebase deploy --only firestore:rules,storage`. 먼저 `rules-test.mjs`(JDK 21 필요, 에뮬레이터 `demo-rules`)를 돌린다:
  `firebase emulators:exec --only firestore --project demo-rules "node rules-test.mjs"`. 새 규칙을 라이브에 올리기 전에 같은 프로젝트에 **임시 Firestore DB**(`firestore:databases:create`)를 만들어
  실제 토큰으로 시험하는 방법이 있다(2026-11-26에 그렇게 검증하고 삭제함). 롤백용 임시본(로그인만 요구)은 `git show 63f544d:firestore.rules` / `:storage.rules`.
- `deploy.js`는 `firebase deploy --only hosting,functions`다. 규칙은 자동으로 나가지 않는다. 맨 `firebase deploy`는 규칙까지 올라가니 쓰지 말 것.
- **옛 번들 기기 점검**: 새 번들은 30분마다 `appClients`에 기기·버전을 남긴다(`src/lib/clientHeartbeat.js`). 관리자 페이지(/admin) 맨 위 "📱 기기 현황"에서 확인.
  빌드 버전은 `vite.config.js`가 `public/version.json`을 읽어 `__APP_VERSION__`으로 박는다.
- **사고 이력**: 2026-11-23 05:54 UTC에 이전 최종본(한글 uid 화이트리스트)을 올렸다가 두 사람 데이터가 안 보여 롤백했다. 한글 uid는 원인이 **아니었다**(실서비스 토큰으로 검증, 전부 통과).
  유력한 원인은 **옛 번들(익명 로그인 시절)을 쓰는 기기**였을 것으로 추정(같은 날 21:43에 현재 코드로는 만들 수 없는 익명 계정이 생겼음). 확정은 못 했다.
  그래서 이번엔 영문 uid 전환 → 기기 현황으로 새 번들 확인 → 익명 로그인 끄기 → 규칙 배포 순서로 올렸고 문제없이 끝났다.

## 햄찌(타마고치) 성장 (`src/CoupleTamagotchi.jsx`)

- 레벨업 요구 XP = `round(레벨 × STAGE_XP_MULT[스테이지] × XP_SCALE)`. 2026-11-24에 `XP_SCALE = 0.6`으로 낮춤("진화가 너무 안 된다"). 스테이지 총량 132/462/1,089/2,145/3,234.
- **`XP_SCALE`이나 배율을 바꾸면 성장 그래프(`totalProgressXP`) 눈금이 달라진다.** Firestore `couple_tamagotchi/jisu_hyunha`의 `<유저>.xpHistory`에 저장된 값은 옛 눈금이라 같이 보정해야 한다.
  2026-11-24에 한 번 ×0.6으로 보정했고 각 유저 맵에 `xpScaleVer: 2` 표식을 남겼다(중복 보정 방지). 백업은 `backups/`(gitignore, 개인 데이터).
- 되살리기: 스테이지 유지, 레벨은 `ceil(레벨×0.7)`, XP 0. 사망 기준은 5일 미접속 그대로. 미방문 7일+ XP 손실은 18(= 30×XP_SCALE), 14일+는 현재 레벨 요구량의 30%(자동 연동).
- **체중**: 간식 +5, 밥 +2, 하루가 지날 때마다 -8(최대 5일치, 최소 10). 예전엔 내려가는 경로가 없어서 비만 경고가 상시로 떴다. 90 이상이면 "비만 위험" 경고.
  **과식 페널티(건강 -25, 체중 80)는 "하룻밤 감소를 적용하고도 여전히 100 이상"일 때만, 날짜가 바뀌는 로드에서만** 걸린다(같은 날 새로고침으론 안 걸림). 이게 의미 있으려면 100을 넘어 쌓여야 하므로 내부 체중 상한은 125(`WEIGHT_MAX`)이고 화면엔 100까지만 보인다. 108 이상(`OVERFED_AT` = 100 + 하루 감소)이면 "내일 아파요" 경고가 뜬다. 하루 감소량을 바꾸면 `OVERFED_AT`도 같이 달라진다.
- **일기 보너스**(`src/lib/diaryBonus.js`): 오늘(서울 날짜) 내가 쓴 일기 1편당 밥 +1회·간식 +1회, 하루 최대 2편. 저장하지 않고 `diaries`에서 createdAt 기준으로 매번 계산한다(지우면 자동으로 줄고, 쓰고-지우고 반복해도 상한을 못 넘김). 밥 횟수는 `todayFeedCount`/`todayFeedDate`, 예전 데이터(`todayFed`만 있음)와 호환.
- **응원 사망 유예**: 파트너가 응원(하루 1회)을 보내면 상대 펫이 **3일 이상 미접속이고 살아 있을 때만** 사망까지 +1일(`graceDays`, 상한 `GRACE_CAP`=2, 주인이 방문하면 0으로 리셋). 사망 기준 = `DEATH_DAYS(5) + graceDays`(응원만으로 최대 7일). 위험하지 않을 때 미리 쌓아두는 건 불가. 판정은 `applyCheerGrace`(순수 함수). 응원 쓰기는 필드 단위 부분 쓰기라 주인의 방문 기록을 덮어쓰지 않는다. 돌아온 날 `graceThanks`로 "OO의 응원으로 N일 더 버텼어요" 안내.
- **파트너 위험 알림**(`functions/petWarnings.js` + `index.js`의 `sendPetWarnings`, 매일 20:00 KST): 미접속 3일째부터 사망 전날까지 **상대방에게** 푸시. 남은 일수 2일 이상은 "응원으로 도울 수 있을 때"(유예 여유 있고 오늘 응원 전)만, 마지막 날은 항상 보내되 응원이 아직 도움이 되는지에 따라 문구가 다르다. 이미 죽은 펫은 제외. 중복 방지는 `petAlerts/{주인}`의 `lastWarnKey`(`마지막방문일:일수`)를 트랜잭션으로 먼저 기록. 판단 로직은 순수 함수라 `node --test functions/petWarnings.test.js`로 검증한다(실제 발송 불필요). **`DEATH_DAYS`/`GRACE_CAP`/`WARN_START`는 클라이언트(`CoupleTamagotchi.jsx`의 `DEATH_DAYS`/`GRACE_CAP`/`GRACE_MIN_MISSED`)와 항상 같은 값이어야 한다.**

## 햄찌 마을 경제 — 코인·상점 (1단계, `src/lib/hamsterEconomy.js`, `src/components/HamsterShop.jsx`)

개편 전체는 단계별(1 코인+상점 → 2 마을 화면 → 3 상대 마을 구경). 설계 결정:
- **추가 햄찌는 돌보는 대상이 아니다.** 내 메인 햄찌의 레벨·단계를 그대로 따라간다(케어는 메인 하나만). 상대 햄찌는 마을에서 작게 요약 표시(2단계). 마을 아이템은 **이모지 말고 CSS로 그린 모양**(상점 아이콘도 CSS).
- **XP(성장)와 코인(소비) 분리.** 같은 행동에 둘 다 붙는다. 코인은 스트릭 배율이 없다.
- **획득량**(`COIN`): 하루 첫 방문 +8 · 상호작용 +3 · 밥 +2 · 간식 +1 · 응가 치우기 +2 · 응원 받기 +3. 모든 행동이 하루 횟수 제한이라 성실한 날 약 20, 일기 보너스까지 꽉 채우면 최대 약 30. **방치형(시간당) 수익은 일부러 없다**: 안 들어와도 쌓이면 앱을 열 이유가 줄고 5일 미접속 사망 규칙과 어긋난다.
- **가격**: 햄찌집 60(약 3일) · 쳇바퀴 100(약 5일) · 입양권 1번째 300(약 2주) · 2번째 500(약 3.5주). 집·쳇바퀴는 각 1개만(재구매 불가, "보유 중"). 추가 햄찌 최대 2마리(메인 포함 3마리 = 402px 마을 화면에 들어가는 수). 이름 최대 8자. 여러 개 배치는 2단계 마을 설계 후 판단.
- **데이터**: `couple_tamagotchi/jisu_hyunha`의 `<유저>.coins / ownedItems[] / pets[{id,name,adoptedAt}]`. 사람별로 각자.
- **돈 안전 규칙(중요)**: 코인은 항상 `increment()`로만 가감하고, 구매는 `purchaseItem`(Firestore 트랜잭션: 서버 최신 값으로 판정 → 코인 차감+소유 기록을 한 번에 `update`). 화면 상태로 문서를 **통째로 setDoc 할 때는 `withoutMoney()`로 coins/ownedItems/pets를 빼야** 다른 기기의 적립·구매를 옛 값으로 덮지 않는다(새 저장 경로를 만들 때 꼭 지킬 것). 알로 되돌리기·되살리기는 코인·소유품을 건드리지 않는다. 죽은 햄찌는 구매 불가.
- 응원 받은 사람의 코인은 응원 보내는 쪽이 `increment`로 쓴다(받는 쪽 화면엔 다음 로드 때 반영).
- **검증**: `firebase emulators:exec --only firestore --project demo-rules "node economy-test.mjs"`(JDK 21) — 실제 규칙 아래에서 재구매/부족/한도/동시 구매(4중)/적립과 구매 동시 실행을 확인한다. **보안 규칙은 바꾸지 않았다**(기존 couple 와일드카드로 충분).

## 햄찌 마을 화면 (2단계, `src/components/HamsterVillage.jsx`)

- **구성(최종, 사용자 결정)**: 햄찌 탭은 헤더 → 코인/상점 → **두 햄찌 카드 나란히(예전 그대로, 다시 줄이지 말 것)** → **[🏡 마을 가기] 버튼**. 작은 영역의 마을은 "사육장 같다"는 피드백으로 **독립 화면 `/village`(`VillagePage`, `CoupleTamagotchi.jsx`의 두 번째 export)** 로 뺐다. 밥·간식·쓰다듬기·응가·응원·되살리기·알로 되돌리기 등 돌보기는 전부 햄찌 탭 카드에 있다.
- **라우트 vs 오버레이 → 라우트**: 브라우저/제스처 뒤로가기·딥링크가 자연스럽고 `NAV_CATALOG`에 `village`(🏡 마을)를 넣어 관리자 메뉴 구성에서 탭/더보기/숨김으로 옮길 수 있다(기존 저장 설정에는 더보기 끝에 자동 추가). 자체 헤더에 ◀ 뒤로가기(히스토리가 없으면 `/tamagotchi`로).
- **하단 탭바는 숨기지 않았다**: 루돌프·눈 테두리·트리/선물/눈사람이 `--xd-nav-top`(탭바 윗선) 기준이라 숨기면 장식이 허공에 뜨고, 탭바가 있어도 마을(스크롤 영역 전체 높이, `data-app-scroll`)이 화면의 대부분을 채운다.
- **전체 화면 수치**(`makeLayout`): 장면 크기(W×H)에서 계산 — 햄찌 `sz≈W×0.21`(402px → 84), 집·바퀴 확대 `scale≈W/150`(약 118×107), 하늘 30%/땅 70%, 이동 범위는 땅 전체, 속도 54px/s, 정적 구름. 작은 영역용 프리셋(`SMALL`)도 남겨 두었다. 집/바퀴 z-index는 바닥 y라 그 뒤로 지나가는 햄찌는 가려진다.
- **상대 마을 구경(읽기 전용)**: `/village` 헤더의 [OO 마을 놀러가기] ↔ [내 마을로 돌아가기]로 같은 화면 안에서 전환. 구경 때마다 `getDoc`으로 읽어 `evaluateOnLoad`(순수 계산)로 표시만 한다. **`VillagePage`에는 setDoc/transaction이 전혀 없다.** 구경 중엔 헤더가 "👀 OO의 마을 구경 중 · 보기만 할 수 있어요"로 바뀌고 점선 테두리가 장면을 두른다. 마을은 `key`로 **한 번에 하나만 마운트**(전환 시 한쪽의 타이머/애니메이션은 언마운트로 정리). 상대 마을이 비면 "OO의 마을은 아직 비어 있어요" 문구.
- 마을에서 햄찌를 탭하면 이름·Lv 말풍선(내 햄찌는 "쓰다듬기·밥은 햄찌 탭에서 해요" 힌트). **마을에서의 쓰다듬기는 없앴다**(마을이 별도 라우트라 `handleAction` 상태를 공유하지 않음 — 필요하면 햄찌 탭 상태를 훅/컨텍스트로 끌어올려야 한다).
- 겹침 완화: 새 목적지를 고를 때 후보 8개 중 다른 햄찌의 (현재/목적지)에서 가장 먼 곳을 고른다.
- **배치는 자동**(드래그 없음 — 폰에서 까다롭고 햄찌가 알아서 돌아다니므로). 집은 왼쪽, 쳇바퀴는 오른쪽 고정. 햄찌는 임의 목적지로 걷다가 가끔 집에 들어가(opacity로 사라짐) 쉬고, 쳇바퀴에 올라 달린다(바퀴 회전). 입양 햄찌는 메인의 단계·레벨을 그대로 쓰고 사진 색만 살짝(hue ±14°) 다르게. 알 단계는 CSS 알, 사망 시 CSS 묘비(이때 마을은 정지).
- **사진 스프라이트 판단**: `N.hamzzi.webp`는 투명 컷아웃이라 원형 마스크 없이 **바닥 그림자 + 깊이별 크기(0.86~1.06) + 좌우 반전 + 통통 튀는 걸음**만으로 풍경에 어울린다. 정면 사진이라 걷는 프레임은 없고 튀는 몸짓으로 대체.
- **성능**: 움직임은 전부 transform/opacity. JS는 몇 초에 한 번 목적지만 정하고(rAF 루프 없음) 이동은 CSS transition, 걸음은 CSS keyframes. **탭이 숨겨지거나(visibilitychange) 장면이 화면 밖이면(IntersectionObserver) 타이머를 멈추고 제자리에 세운다.** `prefers-reduced-motion: reduce`면 걸어 다니지 않고, 바퀴도 안 돈다. 땅/눈은 `index.css`의 `.hv-ground`/`.hv-snowcap`(시즌·다크 선택자는 sx로 안 걸려서 클래스로 뺐다).
- 집·쳇바퀴 그림은 상점의 `HouseArt`/`WheelArt`(CSS)를 재사용(`HamsterShop.jsx`에서 export, 1.5배 확대).

## 앱 아이콘 배지 (`src/lib/appBadge.js`, `public/firebase-messaging-sw.js`, `functions/badge.js`)

- 홈 화면 아이콘에 "안 읽은 알림 개수" 표시(Badging API). **iOS/iPadOS 16.4+ 홈 화면에 설치한 웹앱에서만**, 알림 권한을 허용해야 하고(배지 권한은 자동으로 같이 허용) iOS 설정에서 배지를 끄면 안 보인다. Safari 탭에서는 API가 없다. 미지원/거부 환경에선 조용히 무시.
- **앱을 열었을 때**: `useNotifications`가 `unreadCount`와 배지를 동기화한다(읽음·모두 읽음·삭제·새 알림 모두 반영, 0이면 지움). 첫 스냅샷 전에는 건드리지 않는다.
- **앱이 닫혀 있을 때**: `sendPushOnNotification`이 푸시에 `data.badge`(받는 사람의 안 읽은 알림 총개수)를 실어 보내고, 서비스워커 `push` 핸들러가 그 값으로 배지를 갱신한다. `data.badge`가 없는 푸시(날씨·일정 브리핑·햄찌 위험 알림)는 서랍에 안 쌓이는 알림이라 배지를 건드리지 않는다.
- **서버의 개수 계산(`functions/badge.js`)은 클라이언트 `useNotifications`의 `mine` 필터와 같은 기준**이어야 한다. 한쪽을 바꾸면 다른 쪽도 바꿀 것(테스트가 소스를 대조해 어긋나면 깨진다: `node --test functions/badge.test.js`).
- 서비스워커 파일은 `firebase.json`에서 `Cache-Control: no-cache`로 서빙한다(갱신이 빨리 퍼지도록). iOS 홈 화면 앱은 앱을 완전히 종료했다 다시 열어야 새 서비스워커가 적용될 수 있다.

## 크리스마스 눈 + 흔들기 (`src/components/SnowFall.jsx`, `src/lib/snowEngine.js`·`shakeSensor.js`·`shakeDetector.js`)

- 크리스마스 테마에서만 동작(기본 라이트/다크엔 눈도 흔들기도 없음). **canvas 2D 한 장 + 유리볼 오버레이**(`.snow-wrap`/`.snow-canvas`/`.snow-glass`, 전부 `pointer-events:none`). 예전 DOM+CSS 눈은 삭제됐다. 사용자가 프로토타입에서 고른 **변형 A(소용돌이) + 가장 센 설정**(입자 2000(화면 넓이 비례, 상한 2400), 유리볼, 자연 감쇠, 흔들기 강도 하한 0.6·민감도 1.3).
- 가드레일(폰에서 못 돌면 의미가 없으니): 저사양(`IS_LITE_DEVICE`)이면 입자 절반+DPR 1.5 / 느려지면 입자 자동 감소(최소 0.4배, **프레임 간격 > 19.5ms 그리고 JS 작업 > 3.5ms일 때만** — 창 스로틀을 느린 기기로 오판하지 않게) / 잔잔할 땐 30fps / 탭 숨김 시 정지 / `prefers-reduced-motion`이면 눈·흔들기 모두 끔. 느리다는 제보가 오면 `snowEngine.js`의 `COUNT_MAX`부터 낮춘다.
- 흔들기 감지(`shakeDetector.js`): "임계 초과 펄스가 방향을 번갈아 3개 이상, 간격 40~320ms"일 때만 흔들기(걷기/뛰기/탁/돌리기 무시). 센서 값은 기기 안에서 판정에만 쓰고 저장·전송하지 않는다.
- **권한 UX**(`shakeSensor.js` + `BottomNav`의 `ShakeRow`): 로드 직후엔 묻지 않는다. 더보기 드로어 › 시즌 테마 아래 칩("📳 폰을 흔들면 눈이 날려요 [켜기]")을 사용자가 누른 순간에만 iOS 권한창. 거부하면 `localStorage.shakeSensorPref='denied'`로 기록하고 다시 안 묻는다(칩은 설정 방법만 안내). 이전에 켠 사용자는 재방문 시 자동으로 듣기 시작한다. 센서 값이 2.5초 안에 안 오면(데스크톱 등) 칩을 숨긴다. **화면 탭으로 흔들기는 일부러 넣지 않았다**(버튼 터치와 충돌).
- 낮/밤 스프라이트는 `data-theme`를 MutationObserver로 보고 다시 그린다. 이 눈은 글자 위를 지나가므로 불투명도/크기를 올릴 땐 가독성을 같이 볼 것.
- 프로토타입 원본(변형 A/B/C 비교, 설정 패널, 센서 시뮬레이터, 권한 UX 시뮬레이션)은 **브랜치 `prototype/snow-globe`** 의 `public/snow-preview.html`에 남겨뒀다(main에서는 삭제). 다른 변형(B 폭죽 / C 찰랑)이나 감속 곡선을 다시 보고 싶으면 그 브랜치를 체크아웃해서 `public/`에 두고 열면 된다.

## 크리스마스 장식 (`src/components/ChristmasDecor.jsx`, `SnowFall.jsx`, `index.css`의 `.xd-*`)

- 시즌 테마가 `christmas`일 때만 렌더된다. 기본 라이트/다크에는 DOM도 CSS도 없다(`SectionCard`의 `.xd-card` 클래스만 남지만 `[data-season="christmas"]` 아래에서만 스타일이 붙는다).
- 지켜야 할 것: 전부 `pointer-events: none` · 레이아웃 변경 없음 · 움직임은 transform/opacity만 · 탭 숨김 시 정지 · `prefers-reduced-motion`이면 정적 장식만 · 탭바 라벨을 가리지 않음(루돌프는 탭바 윗선 +2px 위에서만 달리고 눈 테두리는 윗선 ±5px 안, 탭 아이콘은 윗선 +8px 아래부터).
- **장식 색을 바꾸면 글자 대비를 다시 재야 한다.** 장식은 글자 "뒤"(z-index -1)에 깔리므로 `--xd-o`(불투명도)와 `--xd-leaf` 등 색을 올리면 배경 위 글자의 대비가 떨어진다.
  현재 값 기준 최악 본문 대비는 낮 6.6 / 밤 5.9(WCAG AA 4.5 이상). 처음 잡았던 0.58/0.55는 3.7/2.8로 미달이라 낮췄다.
- 저사양(코어 ≤4 또는 메모리 ≤2GB, `src/lib/xdPerf.js`)이면 루돌프 2마리·반짝이 6개·눈 16/26개로 줄인다.
- 루돌프 위치는 탭바 요소의 실제 윗선(`[data-bottom-nav]`의 rect)을 읽어 `--xd-nav-top`으로 잡는다. 탭바가 없는 화면(로그인/로딩)에선 루돌프·눈 테두리를 그리지 않는다.

## 메뉴 구성 (하단 탭/더보기/숨김 — `src/lib/navMenu.js`, `src/hooks/useMenuConfig.js`, `src/pages/AdminMenuEditor.jsx`)

- **카탈로그는 코드**(`NAV_CATALOG`), Firestore `appConfig/menu`에는 id 목록(`tabs`/`drawer`/`hidden`)과 `overrides{id:{label,emoji}}`만 저장. 두 사람 공유, `onSnapshot`으로 즉시 반영, `localStorage.menuConfigCache`로 첫 화면/오프라인 대응.
- **`resolveMenu()`가 안전장치**: 모르는 id(삭제된 옛 기능 포함) 무시, 중복 제거(탭>더보기>숨김), 어디에도 없는 항목은 더보기 끝, 탭은 3~5개로 보정, 깨지면 `DEFAULT_MENU`. 홈(맨 왼쪽)·더보기(맨 오른쪽)·관리자 패널 진입은 설정과 무관하게 고정.
- **라우트(`App.jsx`)는 설정과 무관하게 항상 등록** → 숨긴 메뉴도 알림 딥링크로 열린다. 새 메뉴를 만들면 `NAV_CATALOG`에 한 줄 추가(예전 `MENU_ITEMS`/`BOTTOM_NAV`는 삭제됨). 햄찌 탭 애니메이션은 이모지가 아니라 **id(`tamagotchi`)** 로 구분한다.
- 편집 UI는 관리자 패널(지수 전용 **화면**). 규칙은 `appConfig`도 두 사람 모두 쓰게 열려 있다(관리자 화면 숨김과 같은 수준, 의도적으로 규칙은 안 바꿈).

## 공휴일 표 (`src/lib/holidays.js`, 검증 `node scripts/holiday-check.mjs`)

- 두 캘린더(`CustomCalendar`, `WorkScheduleCalendar`)와 `DayPanel`이 `getHoliday(iso)`를 공유한다. 2026~2030 법정/대체/선거일. 일요일은 캘린더가 요일로 따로 칠한다. 이름은 격자에 안 쓰고 `DayPanel` 날짜 아래(`🎌 설날(대체공휴일)`).
- **2028~2030은 공식 월력요항 발표 전 값**이다(2028은 한국천문연구원 사전자료, 2029·2030은 음력 계산+민간 달력+규칙). 우주항공청이 월력요항을 발표하면(매년 6월경 2년 뒤 것) 표를 대조해서 고칠 것. **임시공휴일은 예측 불가 — 생기면 `[iso, 이름, 'temp']`로 수동 추가.** 2030 선거일(지방선거/대선)은 공식 공고 전이라 뺐다.
- `scripts/holiday-check.mjs`: Node 내장 ICU 한국 음력 + 대체공휴일 규칙으로 표를 재계산해 대조한다(설치/네트워크 불필요). 2026~2028은 한국천문연구원 자료와도 대조. 연도를 늘릴 때: 표에 추가 → `YEARS` 수정 → 스크립트 통과 확인.
- 노동절은 월력요항 기준으로 대체공휴일 대상이다(고용노동부는 민간엔 대체휴일 없다고 해석 — 별개). 대체공휴일 규칙: 설날·추석 연휴가 일요일/다른 공휴일과 겹치면, 어린이날은 토·일·공휴일과, 삼일절·노동절·제헌절·광복절·개천절·한글날·부처님오신날·성탄절은 토·일과 겹치면 다음 평일. 현충일·1/1은 대체 없음.
- `--cal-holiday` 색(라이트/크리스마스 낮)은 흰 배경 4.5:1을 맞추려고 `#C9372F`/`#C73341`로 진하게 했다(일요일 색도 같은 토큰). 오늘/다중선택처럼 채운 원 위에선 숫자가 흰색이라 작은 빨간 점으로 공휴일을 표시한다.

## 제거된 기능 (2026-11-23 코드째 삭제)

아래 6개 기능은 2026-10-03에 메뉴에서 빠졌고, 2026-11-23에 소스·라우트까지 삭제했다.

- 여행지도 — `TravelMap.jsx`
- 연애통계 — `LoveStats.jsx`
- 오늘의메뉴 — `TodayMenu.jsx`, `menuData.json`
- 미니게임 (허브 + 하위 전부) — `MiniGameHub.jsx`, `OmokGame.jsx`, `DrawingGame.jsx`, `GameWishList.jsx`
- 가계부 — `AccountBook.jsx`
- 이상형 월드컵 — `WorldCup.jsx`, `worldcupData.js`

복원이 필요하면 삭제 직전 커밋(`40f8053`)에서 꺼낸다: `git checkout 40f8053 -- src/<파일>`.
복원 시 `App.jsx` 라우트, `lib/constants.js`의 `ROUTES`/`MENU_ITEMS`도 다시 추가해야 한다.

### 참고
- 이 기능들이 쓰던 Firestore 컬렉션과 기존 데이터는 삭제하지 않았다.
- `functions/index.js` 푸시 알림 `ROUTE` 매핑에는 원래 이 6개가 없어 영향 없음.
