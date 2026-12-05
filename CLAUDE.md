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
- **체중 / 배고픔 (2026-12-01 개정)**: 밥 +2, **간식 +4**(예전 +5), 하룻밤 감소는 **체중의 20%(최소 8)**(예전 고정 -8), 접속 안 한 날도 최대 5일치 순차 적용, 최소 10. 90 이상이면 "비만 위험" 경고. **원인 조사**: 하루 한도(밥1+간식3=+17)가 고정 -8보다 커서 규칙대로만 먹여도 +9/일씩 쌓여 90을 넘고 그 뒤 계속 경고가 떴다(시뮬레이션 30일 중 23~30일 경고·페널티 7~10회). 지금은 기본 한도(+14)가 체중 약 70에서 안정(경고 0일), 일기 보너스를 꽉 채워 먹이면(밥3+간식5) 여전히 과식이라 경고가 뜬다(의도). **배고픔(포만감)은 시간당 2.5씩(하루 약 60) 줄어든다**(`HUNGER_DECAY_PER_HOUR`, 로드 때 계산, `hungerAt`에 "여기까지 반영한 시각"을 저장해 잦은 새로고침에도 소수 몫이 안 사라짐) — 예전엔 하루 이상 안 온 날에만 깎여 매일 오는 사람은 늘 100이었다. 배고픔은 표시용(건강/체중에 영향 없음).
  **과식 페널티(건강 -25, 체중 80)는 "하룻밤 감소를 적용하고도 여전히 100 이상"일 때만, 날짜가 바뀌는 로드에서만** 걸린다(같은 날 새로고침으론 안 걸림). 내부 체중 상한 `WEIGHT_MAX`=140, 화면엔 100까지. 20% 감소 뒤에도 100 이상이려면 125 이상(`OVERFED_AT`)이라 125 이상이면 "내일 아파요" 경고. 감소율/상한을 바꾸면 `OVERFED_AT`도 같이 달라진다.
- **일기 보너스**(`src/lib/diaryBonus.js`): 오늘(서울 날짜) 내가 쓴 일기 1편당 밥 +1회·간식 +1회, 하루 최대 2편. 저장하지 않고 `diaries`에서 createdAt 기준으로 매번 계산한다(지우면 자동으로 줄고, 쓰고-지우고 반복해도 상한을 못 넘김). 밥 횟수는 `todayFeedCount`/`todayFeedDate`, 예전 데이터(`todayFed`만 있음)와 호환.
- **응원 사망 유예**: 파트너가 응원(하루 1회)을 보내면 상대 펫이 **3일 이상 미접속이고 살아 있을 때만** 사망까지 +1일(`graceDays`, 상한 `GRACE_CAP`=2, 주인이 방문하면 0으로 리셋). 사망 기준 = `DEATH_DAYS(5) + graceDays`(응원만으로 최대 7일). 위험하지 않을 때 미리 쌓아두는 건 불가. 판정은 `applyCheerGrace`(순수 함수). 응원 쓰기는 필드 단위 부분 쓰기라 주인의 방문 기록을 덮어쓰지 않는다. 돌아온 날 `graceThanks`로 "OO의 응원으로 N일 더 버텼어요" 안내.
- **파트너 위험 알림**(`functions/petWarnings.js` + `index.js`의 `sendPetWarnings`, 매일 20:00 KST): 미접속 3일째부터 사망 전날까지 **상대방에게** 푸시. 남은 일수 2일 이상은 "응원으로 도울 수 있을 때"(유예 여유 있고 오늘 응원 전)만, 마지막 날은 항상 보내되 응원이 아직 도움이 되는지에 따라 문구가 다르다. 이미 죽은 펫은 제외. 중복 방지는 `petAlerts/{주인}`의 `lastWarnKey`(`마지막방문일:일수`)를 트랜잭션으로 먼저 기록. 판단 로직은 순수 함수라 `node --test functions/petWarnings.test.js`로 검증한다(실제 발송 불필요). **`DEATH_DAYS`/`GRACE_CAP`/`WARN_START`는 클라이언트(`CoupleTamagotchi.jsx`의 `DEATH_DAYS`/`GRACE_CAP`/`GRACE_MIN_MISSED`)와 항상 같은 값이어야 한다.**

## 햄찌 마을 경제 — 코인·상점 (1단계, `src/lib/hamsterEconomy.js`, `src/components/HamsterShop.jsx`)

개편 전체는 단계별(1 코인+상점 → 2 마을 화면 → 3 상대 마을 구경). 설계 결정:
- **추가 햄찌는 돌보는 대상이 아니다.** 내 메인 햄찌의 레벨·단계를 그대로 따라간다(케어는 메인 하나만). 상대 햄찌는 마을에서 작게 요약 표시(2단계). 마을 아이템은 **이모지 말고 CSS로 그린 모양**(상점 아이콘도 CSS).
- **XP(성장)와 코인(소비) 분리.** 같은 행동에 둘 다 붙는다. 코인은 스트릭 배율이 없다.
- **획득량**(`COIN`): 하루 첫 방문 +8 · 상호작용 +3 · 밥 +2 · 간식 +1 · 응가 치우기 +2 · 마을 똥 손으로 치우기 +1(하루 3까지, 2026-12-03) · 응원 받기 +3. 모든 행동이 하루 횟수 제한이라 성실한 날 약 20, 일기 보너스까지 꽉 채우면 최대 약 30. **방치형(시간당) 수익은 일부러 없다**: 안 들어와도 쌓이면 앱을 열 이유가 줄고 5일 미접속 사망 규칙과 어긋난다.
- **가격(2026-12-01 인하, "너무 비싸다")**: 하루 약 20코인 기준 — 햄찌집 30(1~2일) · 쳇바퀴 50(2~3일) · **청소부 햄찌 70(3~4일)** · 입양권 1번째 120(약 6일)/2번째 200(약 10일). (이전 60/100/300/500.) 이미 산 사람의 코인·소유품은 그대로. 집·쳇바퀴·청소부는 각 1개만, 추가 햄찌 최대 2마리, 이름 최대 8자.
- **데이터**: `couple_tamagotchi/jisu_hyunha`의 `<유저>.coins / ownedItems[] / pets[{id,name,adoptedAt}]`. 사람별로 각자.
- **돈 안전 규칙(중요)**: 코인은 항상 `increment()`로만 가감하고, 구매는 `purchaseItem`(Firestore 트랜잭션: 서버 최신 값으로 판정 → 코인 차감+소유 기록을 한 번에 `update`). 화면 상태로 문서를 **통째로 setDoc 할 때는 `withoutMoney()`로 coins/ownedItems/pets를 빼야** 다른 기기의 적립·구매를 옛 값으로 덮지 않는다(새 저장 경로를 만들 때 꼭 지킬 것). 알로 되돌리기·되살리기는 코인·소유품을 건드리지 않는다. 죽은 햄찌는 구매 불가.
- 응원 받은 사람의 코인은 응원 보내는 쪽이 `increment`로 쓴다(받는 쪽 화면엔 다음 로드 때 반영).
- **검증**: `firebase emulators:exec --only firestore --project demo-rules "node economy-test.mjs"`(JDK 21) — 실제 규칙 아래에서 재구매/부족/한도/동시 구매(4중)/적립과 구매 동시 실행을 확인한다. **보안 규칙은 바꾸지 않았다**(기존 couple 와일드카드로 충분).

## 햄찌 마을 화면 (2단계, `src/components/HamsterVillage.jsx`)

- **구성(최종, 사용자 결정)**: 햄찌 탭은 헤더 → 코인/상점 → **두 햄찌 카드 나란히(예전 그대로, 다시 줄이지 말 것)** → **[🏡 마을 가기] 버튼**. 작은 영역의 마을은 "사육장 같다"는 피드백으로 **독립 화면 `/village`(`VillagePage`, `CoupleTamagotchi.jsx`의 두 번째 export)** 로 뺐다. **(2026-12-01 역할 정리)** 돌보기(쓰다듬기·밥·간식·응가)는 마을에서 하고, 햄찌 탭은 수치·진화·상세·응원·되살리기·알로 되돌리기·상점을 보는 곳이다. 아래 "마을에서 직접 돌보기" 참고.
- **라우트 vs 오버레이 → 라우트**: 브라우저/제스처 뒤로가기·딥링크가 자연스럽고 `NAV_CATALOG`에 `village`(🏡 마을)를 넣어 관리자 메뉴 구성에서 탭/더보기/숨김으로 옮길 수 있다(기존 저장 설정에는 더보기 끝에 자동 추가). 자체 헤더에 ◀ 뒤로가기(히스토리가 없으면 `/tamagotchi`로).
- **하단 탭바는 숨기지 않았다**: 루돌프·눈 테두리·트리/선물/눈사람이 `--xd-nav-top`(탭바 윗선) 기준이라 숨기면 장식이 허공에 뜨고, 탭바가 있어도 마을(스크롤 영역 전체 높이, `data-app-scroll`)이 화면의 대부분을 채운다.
- **전체 화면 수치**(`makeLayout`): 장면 크기(W×H)에서 계산 — 햄찌 `sz≈W×0.21`(402px → 84), 집·바퀴 확대 `scale≈W/150`(약 118×107), 하늘 17%/땅 83%, 이동 범위는 땅 전체, 속도 54px/s, 정적 구름. 작은 영역용 프리셋(`SMALL`)도 남겨 두었다. 집/바퀴 z-index는 바닥 y라 그 뒤로 지나가는 햄찌는 가려진다.
- **상대 마을 구경(읽기 전용)**: `/village` 헤더의 [OO 마을 놀러가기] ↔ [내 마을로 돌아가기]로 같은 화면 안에서 전환. 구경 때마다 `getDoc`으로 읽어 `evaluateOnLoad`(순수 계산)로 표시만 한다. **`VillagePage`에는 setDoc/transaction이 전혀 없다.** 구경 중엔 헤더가 "👀 OO의 마을 구경 중 · 보기만 할 수 있어요"로 바뀌고 점선 테두리가 장면을 두른다. 마을은 `key`로 **한 번에 하나만 마운트**(전환 시 한쪽의 타이머/애니메이션은 언마운트로 정리). 상대 마을이 비면 "OO의 마을은 아직 비어 있어요" 문구.
- **마을에서 직접 돌보기(2026-12-01)**: 돌봄 상태·보상·하루 한도는 `CoupleTamagotchi.jsx`의 **공용 훅 `useHamsterCare`**(한 곳)에 있고, `CareLayout`(라우트 레이아웃, `App.jsx`에서 `/tamagotchi`+`/village`를 감쌈)가 훅을 한 번만 호출해 Context(`useCare`)로 내려준다 → 한쪽에서 한 행동이 다른 쪽에 바로 반영되고, 두 화면을 오가도 다시 불러오지 않는다(레이아웃을 벗어나면 다음 진입 때 다시 로드). `handleAction(action, opts)`가 XP/코인/수치/한도의 유일한 구현이고 **마을 컴포넌트에는 계산이 전혀 없이 `care.onAction`으로 위임**한다. 핸들러는 `allRef`(항상 최신)를 읽고 `commit`으로 쓴다 — 빠른 연타가 낡은 렌더 값으로 한도를 넘지 못하게. `interact`에도 하루 1회 가드를 `handleAction`에 넣었다(전엔 버튼만 막고 있었음).
  - **UI**: 내 햄찌를 탭하면 그 자리에 세우고(걷는 중이면 지금 보이는 자리에 정지, `useWander`의 `held`) 위에 **돌봄 메뉴**(🤲쓰다듬기 / 🍚밥 N / 🍪간식 N + 포만·애정·건강 한 줄)가 뜬다. 남은 횟수가 0이면 비활성. 빈 곳 탭·9초 방치·햄찌 재탭으로 닫힘. 쳇바퀴 타는 중이면 메뉴 대신 말풍선. 전설 단계는 `btnLabel`이 없어 쓰다듬기 버튼 없음(카드 때와 동일). 코인 칩은 마을 왼쪽 위(누르면 상점, +N 표시), 마을에서도 `ShopDialog`를 연다. 진화 연출은 `EvolutionLayer`가 `CareLayout`에서 그려 어느 화면에서든 뜬다.
  - **똥 탭**: 마을 똥을 탭하면 하나만 치운다(청소부와 같은 `rmRef` — 같은 똥을 동시에 치워도 한 번만, **보상 없음**, `villagePoop` 한 필드 저장, 상태에도 반영해 되살아나지 않음). 카드 응가(밥 뒤 6~12시간)가 있으면 마을에 똥 하나로 그려지고 탭하면 `cleanPoop`+`{scope:'card'}` → 건강+10·XP+2·코인+2(마을 똥은 건드리지 않음). `scope`를 안 주는 `cleanPoop`은 마을 똥 전부 치우기(햄찌 탭 버튼이 사라져 지금은 호출처 없음).
  - **햄찌 탭**: 쓰다듬기/밥/간식/응가 버튼과 카드 사진 탭 쓰다듬기를 제거. 내 카드에는 "오늘 남은 돌봄"(✋가능/완료 · 🍚N · 🍪N, 응가·마을 똥 알림) + [🏡 마을에서 돌보기] 버튼만. 일기 보너스 안내·비만 경고·초기화/되살리기는 그대로.
  - 구경 모드는 `care` prop이 `null`이라 메뉴·똥 탭이 없고 읽기 전용 유지.
- **땅은 톱밥(2026-12-01)**: 하늘은 장면 높이의 17%만(예전 30%라 땅이 휑했다), 나머지가 활동 영역. 땅은 `index.css`의 `.hv-ground` — **CSS만으로 그린 톱밥**: 비스듬한 나뭇조각 120개 + 부스러기 46개를 각각 개별 위치(`no-repeat`)로 흩뿌려 반복 격자가 안 보이게 했다(타일 반복은 격자 티가 나서 뺌. 생성 스크립트 없이 CSS에 박혀 있으므로 바꾸려면 같은 방식으로 다시 생성). 크리스마스는 눈밭이 톱밥을 덮지 않고 **톱밥 위에 눈이 군데군데 쌓인 모양**(윗가장자리 + 불규칙한 눈 더미, 다크는 더 옅게)으로 공존. 안내 문구(마을이 비었을 때)는 땅 맨 아래 작게.
- **헤더**: 오른쪽 위에 알림 벨(`position: fixed`, 44px+12px)이 떠 있어 `/village` 헤더는 오른쪽을 64px 비워 둔다(버튼이 가려지던 문제). 구경 중 문구는 제목 "👀 OO의 마을" + 부제 "구경 중 · 보기만 해요".
- **햄찌 탭**: 하단 설명 블록(XP·코인·스트릭·진화 일수·체중·똥·사망 규칙)은 사용자 요청으로 **전부 삭제**(규칙 내용은 이 문서에 있음). 두 카드는 `alignItems: flex-start`로 높이를 억지로 맞추지 않는다(예전엔 짧은 상대 카드 가운데가 크게 비고 응원 버튼만 바닥에 붙어 "비어 보였다").
- 겹침 완화: 새 목적지를 고를 때 후보 8개 중 다른 햄찌의 (현재/목적지)에서 가장 먼 곳을 고른다.
- **배치는 자동**(드래그 없음 — 폰에서 까다롭고 햄찌가 알아서 돌아다니므로). 집은 왼쪽, 쳇바퀴는 오른쪽 고정. 햄찌는 임의 목적지로 걷다가 가끔 집에 들어가(opacity로 사라짐) 쉬고, 쳇바퀴에 올라 달린다(바퀴 회전). 입양 햄찌는 메인의 단계·레벨을 그대로 쓰고 사진 색만 살짝(hue ±14°) 다르게. 알 단계는 CSS 알, 사망 시 CSS 묘비(이때 마을은 정지).
- **사진 스프라이트 판단**: `N.hamzzi.webp`는 투명 컷아웃이라 원형 마스크 없이 **바닥 그림자 + 깊이별 크기(0.86~1.06) + 좌우 반전 + 통통 튀는 걸음**만으로 풍경에 어울린다. 정면 사진이라 걷는 프레임은 없고 튀는 몸짓으로 대체.
- **성능**: 움직임은 전부 transform/opacity. JS는 몇 초에 한 번 목적지만 정하고(rAF 루프 없음) 이동은 CSS transition, 걸음은 CSS keyframes. **탭이 숨겨지거나(visibilitychange) 장면이 화면 밖이면(IntersectionObserver) 타이머를 멈추고 제자리에 세운다.** `prefers-reduced-motion: reduce`면 걸어 다니지 않고, 바퀴도 안 돈다. 땅/눈은 `index.css`의 `.hv-ground`/`.hv-snowcap`(시즌·다크 선택자는 sx로 안 걸려서 클래스로 뺐다).
- 집·쳇바퀴 그림은 상점의 `HouseArt`/`WheelArt`(CSS)를 재사용(`HamsterShop.jsx`에서 export, 1.5배 확대).

## 마을 꾸미기 (2026-12-01, `hamsterEconomy.js` SHOP_ITEMS, `components/VillageDecor.jsx`·`villageDecorData.js`·`villageObjectArt.js`)

- **카테고리(상점 탭 4개)**: 물건 / 바닥 / 배경 / 가족(청소부·입양권). `SHOP_ITEMS`에 `cat`(+물건은 `slot: true`)가 있다. 전부 CSS 그림(이모지 없음).
- **여러 개 vs 하나**: 물건(먹이통 40·화분 50·물병 60·공 80·울타리 100·가로등 120·터널 150·시소 200, 집 30·쳇바퀴 50은 기존)은 산 것이 **동시에 전부** 놓인다. 바닥재(흰 톱밥 40·건초 70·잔디 110·꽃잎 160)와 배경(노을 70·밤하늘 110·숲 150·별빛 240)은 **하나만 적용**(기본 톱밥/낮은 공짜·항상 선택 가능). 전부 사면 약 1,900코인(하루 20 기준 3개월 남짓), 작은 것 2~4일 → 큰 것 10~12일 티어.
- **저장**: `ownedItems`(산 것, 기존 필드) + `<유저>.village = { floor, bg, off[] }`(`off` = 치워 둔 물건). `village`는 `MONEY_KEYS`에 넣어 통째 저장에서 빠진다(`equip`만 명시적으로 쓴다). `villageOf(u)`가 안 산 바닥/배경·모르는 id를 안전하게 기본값으로 정규화한다. 반환·표시는 항상 `villageOf`/`placedOf`를 거친다.
- **구매**: 기존 `purchaseItem` 트랜잭션 그대로. 바닥재·배경은 **사면서 바로 적용**(`planPurchase`가 `village`를 같은 `tx.update`에 넣어 원자적), 이후 상점 [적용]으로 바꾼다. 물건은 사면 자동으로 놓이고 [치우기]/[놓기]로 토글. 적용/해제는 `planEquip`(산 것만, 종류 일치) → `useHamsterCare().equip`이 `village` 필드만 `setDoc merge`. 코인과 무관. firestore.rules는 `/{col}/{rest=**}` 일반 규칙이라 새 필드·id에 변경 불필요(규칙 미배포).
- **자동 배치 규칙**: 물건마다 고정 **칸(`SLOTS`)** — 뒤줄(집·쳇바퀴 사이: 먹이통 .41W·물병 .59W), 가장자리(화분 왼쪽 .33, 가로등 오른쪽 .33, 공 .64, 시소 .62), 아래(터널 .93)는 땅 높이 비율. 칸이 서로 안 겹치게 정해져서 어떤 조합도 겹치지 않는다(폭 402 기준, 크기는 `unit=W/402`로 0.8~1.3배). 울타리는 지평선 뒤를 두르는 띠(z 1). 물건은 포인터 없음·장식. **햄찌 목적지 후보는 물건 발치(`blocks`: 중심±폭/2+0.3sz, 높이 ±16)를 건너뛴다**(`useWander`). 이동 범위 자체는 안 줄인다(집·쳇바퀴와 똑같이 z-index로 앞뒤 지나감).
- **바닥/배경 구현**: 바닥은 `.hv-ground[data-floor]` — 톱밥 조각 배치는 그대로, `--hv-*` 색 변수만 갈아끼움(`:root .hv-ground.hv-ground[...]`로 특이도를 올려 크리스마스/다크 규칙 뒤에 둠, 크리스마스 눈 더미는 그 위에 그대로 얹힘, 다크는 `filter: brightness(.6)`). 배경은 `SkyArt(id)`(하늘 띠: 그라데이션 + 해/달/별/나무) + 밤·노을은 장면 전체에 옅은 틴트(`TINT`, z 2500)와 가로등 점등(`LIT`). 별빛은 반짝임(reduced-motion이면 정지). 마을 컨테이너는 `isolation: isolate`라 마을 z-index가 상점 모달 위로 안 올라온다.
- **구경 모드**: 상대의 `ownedItems`+`village`가 그대로 `look`/`owned`로 와서 상대가 산 것이 보인다(읽기 전용, 코인 칩·메뉴 없음).
- **상점 UI**: 헤더+탭 고정, 목록만 스크롤, 탭에 (가진 수/전체). 바닥·배경 탭 맨 위에 기본 항목. 미리보기는 마을과 같은 그림(`Thumb`: 물건은 자연 크기를 줄여서, 바닥은 `FloorSwatch`, 배경은 `SkyArt`).
- **마을 똥 [전부 치우기]**: 마을 똥이 2개 이상일 때만 오른쪽 아래에 뜨는 알약 버튼(44px, 장면을 안 가림). 하나씩 탭하는 것과 같은 경로(`rmRef`)로 전부 치움 — **무보상**, `villagePoop`은 매번 최신 개수로 저장. 카드 응가(보상 있음)는 건드리지 않는다.

## 추억 캘린더 — 사진 있는 날 반짝이는 하트 (2026-12-03)

- 대상 사진: 오늘의 기록(diaries.imageUrl) + 네컷(photobooth.url). 다른 사진 소스는 없음(음성 선물은 오디오).
- 데이터: `hooks/useMemoryPhotos(diaries, activeMonth)` — 일기는 CoupleCalendar가 이미 구독 중인 최근 200편 재사용(추가 읽기 0, 보는 달이 그보다 오래됐을 때만 그 달 범위 구독), 네컷은 보는 달 `createdAt` 범위만 구독(단일 필드 범위+같은 필드 정렬 → 복합 인덱스 불필요). 캘린더는 "그날 사진 수"만 알고 이미지는 탭할 때 로드.
- 하트: CustomCalendar `MemoryHeart` — 날짜 아래 줄, 일정 점 오른쪽(보이는 건 12px, 터치 영역 32×28), 반짝임은 index.css `.mem-heart`(맥동+가끔 ✦, 날짜별 음수 지연으로 엇갈림, reduced-motion이면 정지). 다중선택 중엔 숨김. DayPanel에도 "이 날의 추억 사진 n장 보기" 큰 버튼(작은 하트 대신 누를 수 있는 대안).
- 뷰어: `components/MemoryViewer` — 첫 장 decode 후 하트 자리에서 스프링으로 튀어나와 가운데로(transform만), 하트 파티클. 사진은 `<img>` max-width/max-height px + width/height auto라 원본 비율 그대로(잘림 없음). 여러 장은 스와이프·화살표·점, 다음 장 미리 로드. 배경 탭·X·Esc로 닫으면 하트 자리로 돌아감.

## 캘린더 온도 제거 + 상단 버튼 재배치 (2026-12-03)

- 캘린더에서 온도 표시 제거: DayPanel의 MOOD(감정 온도) 섹션. 온도계 메뉴는 그대로.
- (2026-12-03 2차) 캘린더 하단 통계 카드(이번달 일정·커플 싱크)·요약 문구·리포트 버튼과 `AiReport.jsx` 완전 삭제(다른 참조 없었음). 초록 커플싱크 하트도 삭제 → 그 자리(날짜 아래 줄)에 추억 사진 하트. CoupleCalendar의 temperatures 구독도 더는 안 씀(삭제). 그리드는 그 달 주 수(4~6)만큼만 그려 빈 줄이 없다.
- 홈 상단: 라이트/다크 토글(왼쪽)·알림 벨(오른쪽)을 떠 있는 고정 버튼 대신 HomePage 맨 위 헤더 줄에 인라인으로 둔다(스크롤하면 같이 올라감). 벨은 App의 `NotifBell`을 HomePage에 `bell` prop으로 넘기고, 홈(`/`) 밖에서는 예전처럼 우상단 fixed.
- 캘린더 카드의 다중선택·전환 버튼 쌍: 카드 모서리에 따로 떠 있던 줄을 없애고 월 헤더 한 줄 [다중선택] [‹ 월 ›] [전환]으로(CustomCalendar `leading`/`trailing`, WorkScheduleCalendar도 같은 구조라 뒤집어도 전환 버튼 자리가 같다).

## 마을 사진 오브젝트(집·쳇바퀴·톱밥) + 쌓인 눈 삭제 (2026-12-03)

- 집·쳇바퀴는 사용자가 준 누끼 사진(`src/assets/village/house.webp`·`wheel.webp`), 톱밥(기본 바닥 `sawdust`)과 흰 톱밥(`floor_white`, 같은 사진을 밝고 채도 낮게)은 이음새 없게 가공한 512px 타일(`sawdust.webp`, 280px로 깔림). 변환: `node scripts/convert_village.js <집.png> <바퀴.png> <톱밥.jpg>`(원본은 레포 밖) — 누끼는 긴 변 400px WebP q85, 톱밥은 비네팅 평탄화 → 반 칸 밀어 교차 블렌딩 → 색마다 자기 평균 쪽으로 대비 0.62배(회색으로 바래지 않게).
- 크기: `villageDecorData.PHOTO_AR`(사진 가로/세로). 집 = 폭 44×scale(높이는 비율), 쳇바퀴 = 높이 44×scale(폭은 비율, 세로로 긴 사진). 집 문 앞·쳇바퀴 자리는 `villageActions.houseDoorOf/wheelSpotOf` 한 곳(useWander도 이걸 씀) — 쳇바퀴 햄찌는 바퀴 안 바닥(위에서 72%)에 발이 오게.
- 쳇바퀴 회전: 원판만 분리(채도로 마스킹)해 허브 중심으로 돌려 봤으나 원근 사진이라 원통이 통째로 굴러 보이고 하이라이트가 깨져 포기 → 타는 동안 미세 흔들림(±1.1°, 0.24s).
- **transform: scale 금지**: 집·쳇바퀴·물건 칸 그림 전부 배율 `s`를 받아 px로 직접 그린다(VillageDecor의 Art들, 상점 미리보기도 `s`; 울타리 미리보기만 예외). iPhone에서 탭 뒤 scale만 빠지던 전례.
- 다크 테마: `.hv-photo`(사진 오브젝트)·톱밥 타일은 filter로 어둡게. 쌓인 눈(집 지붕 눈 `.hv-snowcap`, 크리스마스 땅 눈 더미)은 사용자 요청으로 삭제 — 내리는 눈(SnowFall)·전역 크리스마스 장식(트리 눈 모자 포함)은 그대로.

## 마을 오브젝트 탭 = 햄찌가 걸어가서 동작 (2026-12-03)

- 오브젝트 탭 → **가장 가까운 햄찌 한 마리**가 그 앞까지 걸어가(기존 wander 속도) 동작 → 일정 시간 뒤 복귀(다시 돌아다님). 햄찌 탭은 그대로 말풍선. 구경 모드(readOnly/visiting)·사망 시에는 오브젝트가 탭되지 않는다(aria-hidden, 핸들러 없음).
- 계획(어느 햄찌, 어디로, 무엇을)은 **순수 함수** `lib/villageActions.js`(`planCommand`·`spotFor`·`tunnelPath`·`nearestHamster`·`clampSpot`), 테스트 `node village-actions-test.mjs`(퍼즈 포함). **화면 좌표 측정(getBoundingClientRect·DOMMatrix) 금지** — 논리 좌표(W·H·레이아웃 L·칸 좌표)만 쓴다. 모든 목표는 땅 범위로 clamp, NaN/undefined면 그 축은 직전 위치 유지(원점으로 안 떨어진다).
- 상태 머신은 `useWander`(HamsterVillage.jsx) 안: walk → act/wheel/hidden → idle → wander. 햄찌별 세대 번호(`tok`)를 올려 이전 목표의 남은 타이머를 무효로 만든다(도중에 다른 오브젝트를 탭하면 목표 교체). `cmd[id]`로 "이미 맡은 오브젝트"를 기억해 같은 오브젝트에 두 마리가 몰리지 않는다. 쳇바퀴는 가는 동안에도 `wheel.by`로 자리를 맡고, 쓰는 중에 또 탭하면 쓰는 햄찌에 '쳇바퀴 타는 중!' 말풍선.
- 오브젝트별 동작: 집=들어가 쉬기(숨음) · 쳇바퀴=올라타 돌리기 · 먹이통=🍚 먹기 · 물병=💧 마시기 · 화분=🌱 킁킁 · 공=⚽ 놀기 · 시소=🎠 타기 · 가로등=💤 쉬기 · 터널=가까운 입구로 들어가 반대쪽으로 나옴 · 울타리=장식(탭 없음). 가까운 햄찌는 "목적지" 기준(걷는 중이면 도착할 자리) — 걷는 중 실제 위치는 CSS transition이라 JS가 모른다.
- **집이 탭 뒤 쪼그라드는 iPhone 버그 — 진짜 원인(1.0.179)**: 실기기 스크린샷에서 크기 0 가설은 반증됐다(다른 물건·구름은 정상, 집 "본체"만 작아지고 그림자·눈 장식은 원래 크기). 크기 소스가 달랐다: 집 본체는 44×40 그림(`HouseArt`)을 `transform: scale(L.scale)`(origin 0 0)로 키웠고, 그림자·눈 장식은 L에서 px로 직접 계산했다. 보고된 모습(약 1/3 크기·왼쪽 위로 붙음)은 그 scale이 빠진 44×40과 정확히 같다 → iPhone(WebKit)에서 집을 탭한 뒤 집 본체의 transform만 적용되지 않았다. Chrome에서는 탭 전후 매 프레임 수치가 같아(본체 96×88·그림자 93×10·눈 64×17, 300px 폭) 재현 불가 — WebKit 안에서 왜 빠지는지는 확인 못 했다. 고침: `HouseArt`/`WheelArt`에 배율 `s`를 받아 모든 치수를 px로 곱해 **최종 크기로 직접** 그린다(transform 없음, 상점 미리보기는 s=1 그대로). 규칙: 마을의 큰 그림은 transform: scale로 키우지 말 것. (슬롯 물건 Box의 `scale(unit)`은 아직 남아 있다 — unit≈1이라 빠져도 티가 거의 안 남.)
- **1.0.178 iPhone 버그(집 탭 뒤 집이 작아지고 햄찌가 사라짐) — 재현 못 함, 방어로 막음**: 데스크톱·390px에서 실제 클릭으로 집/터널을 연타해도 재현되지 않았다. 코드상 그 모습은 `size`가 {0,0}일 때와 같다(`makeLayout`이 SMALL로 떨어져 집이 작고 위로 오며, `W>0` 조건이라 햄찌는 안 그려짐). 그래서 ① ResizeObserver의 0/NaN 값은 버리고 첫 측정은 동기로(`apply`), ② 크기를 모르는 동안은 집·쳇바퀴를 안 그림(`measured`), ③ 집·터널에 숨은 햄찌는 12초 넘으면 강제로 꺼내는 안전장치(`dog`, 정상 휴식은 최대 약 8초), ④ 멈춤 분기(!active/frozen)에서도 숨음 해제, ⑤ 오브젝트 오버레이는 포커스를 받지 않게(role·tabIndex 제거, iOS 탭 포커스 방지)·장면은 `overflow: clip`. 실제 원인은 기기에서 확인 못 했으니, 또 나오면 그때 화면의 정확한 모습(집 크기·구름·시소 등 다른 물건 유무)을 확인할 것.
- 추가 수정: effect가 다시 돌 때(물건 구매 등) 집 안에 숨어 있던/동작 중이던 햄찌를 풀어 준다(예전엔 hidden이 그대로 남을 수 있었다).

## 햄찌 탭 말풍선 = 메인화면 고양이 말풍선 재사용 (2026-12-03)

- 햄찌(메인·가족)를 탭하면 메인화면 고양이와 **같은 말풍선**(고양이 사진 + 랜덤 문구)이 뜬다. 공용 조각: `components/SpeechBubble.jsx`(말풍선 본체, CharacterPet도 이걸 쓴다), `lib/speechBubbles.js`(기본 문구·고양이 사진·`loadSpeechBubbles` — Firestore `couple_config/jisu_hyunha.speechBubbles`, 메인화면 "말풍선 문구 관리"로 편집한 목록이 그대로 반영). 문구는 마을 진입 때 미리 읽어 두고(캐시) 탭에서는 동기로 뽑는다. 위쪽 줄의 햄찌는 말풍선이 잘리지 않게 아래에, 좌우 끝은 안쪽으로 밀어서 표시. 청소부·쳇바퀴·사망·돌봄 피드백은 짧은 한 줄 문구 그대로.
- **"탭하면 좌측 상단으로 달려간다" 재조사(1.0.175 기준)**: 탭 핸들러는 `setBubble`만 부르고 위치 state(pos)를 읽지도 쓰지도 않는다(탭 → pos 변경 경로 없음, 드래그·좌표 고정·getBoundingClientRect/DOMMatrix 전부 삭제 확인). 에뮬레이터 하네스에서 서 있을 때·걷는 중 8회 탭해도 위치가 튀지 않았다(80ms 뒤 이동 ≤3px = 원래 걷는 속도). "좌측 상단으로 달려감"은 1.0.169(getBoundingClientRect)의 증상과 같아서, 그 사용자의 기기가 옛 번들을 돌리고 있을 가능성이 크다 — 관리자 페이지 "기기 현황"(appClients)에서 그 기기의 버전을 확인할 것.

## 가짜 햄찌 버그 (2026-12-03, `hamsterEconomy.js` planPurchase·purgeNamelessPets)

- **원인**: 1.0.166(12/2)에서 `planPurchase`에 `if (floor/bg) patch.village = …` 줄을 끼우면서 원래 `if (unique) … else patch.pets = …`의 `else`가 floor/bg `if`에 붙어 버렸다 → **입양권이 아닌 물건(집·쳇바퀴·먹이통…시소)과 청소부를 사도 이름 없는 햄찌가 `pets[]`에 하나씩 추가**됐다(코인은 정상 차감). 이제 `if (itemId === 'ticket')`로 명시. 회귀 테스트: 입양권 외 모든 상품은 pets 불변(economy-test.mjs).
- **이미 생긴 가짜**: 진짜 햄찌는 입양권(이름 필수)으로만 생기므로 **이름 없는 항목 = 가짜**. ① `petsOf`가 읽을 때 `isRealPet`(id+이름)으로 걸러 개수·가격·그림이 바로 정상화. ② 앱을 열 때 `purgeNamelessPets` 트랜잭션이 **내 문서의 pets만** 다시 쓰고(코인·소유품 등은 안 건드림) 지운 값을 `<유저>.petsRemoved`(MONEY_KEYS)에 `{...원본, removedAt, why}`로 남긴다 — 되돌리려면 그 항목을 pets에 다시 넣으면 된다. 상대 문서는 상대가 열 때 정리된다.

## 마을 돌봄 버튼 줄 · 놀러가기 · 사망(해골) 점검 (2026-12-03)

- **돌봄 버튼 줄**: 내 마을 아래에 쓰다듬기·🍚밥·🍪간식·💩똥 치우기 4개 버튼(`HamsterVillage`의 `careItems`). 남은 횟수는 공용 훅(`useHamsterCare`: feedsLeft/snackLeft/canInteract/cardPoop)이 준 값 그대로이고 똥은 카드 응가(1) + 마을 똥 개수. 알림 뱃지 스타일로 개수를 보여 주고 0이면 뱃지 없이 흐리게 disabled. 똥 버튼 = 카드 응가(건강+XP+코인, 예전 그대로) → 마을 똥(무보상, 하나씩 치우는 것과 같은 경로). 햄찌 탭은 이름·레벨 말풍선만(돌보기 팝업 메뉴는 없앴다). 땅 아래쪽(`makeLayout`의 `barH`)을 버튼 줄만큼 줄여 햄찌가 버튼 뒤로 가지 않는다. 보상·한도 계산은 여전히 `handleAction` 한 곳.
- **놀러가기**: 햄찌 메인의 큰 [마을 가기 · 돌보고 놀아요] 버튼 제거. 상대 카드 하단에 `{user} 마을로 놀러가기`(카드의 user = 상대 → 로그인한 사람에 따라 자동). `navigate('/village', { state: { visit: true } })` → VillagePage가 상대 마을 화면으로 바로 시작.
- **해골 원인 = 계산 버그(완화 아님)**: ① 응가 방치 벌칙(12h -12 / 24h -25)에 "이미 적용" 표식이 없어 `evaluateOnLoad`가 **앱을 열 때마다** 건강을 또 깎았다. ② 로드는 두 사람 문서를 함께 평가·저장하므로 **상대가 앱을 열 때마다 내 건강·수치도 깎였다**(미방문 벌칙 포함). ③ 건강이 0이 되면(isDead가 아니어도) 화면이 💀/무덤으로 바뀌고 마을에서 돌볼 수도 없었다. 수정: 응가 벌칙은 단계마다 한 번만(`lib/petDecay.js` `applyPoopPenalty`, 표식 `poopPenalty{at,tier}`, 치우면 초기화), 미방문 벌칙은 주인이 돌아온 로드(`isOwner`)에서만, 죽지 않았으면 건강 바닥 `HEALTH_FLOOR`=10(이미 0이 된 햄찌도 다음 로드에 복구). 5일 미방문+응원 유예 기준(`DEATH_DAYS`=5, `GRACE_CAP`=2)은 그대로 — 계산은 `lastVisitDate`(주인이 로드할 때 오늘로 갱신, 저장)라 정상이었다. 테스트 `node pet-decay-test.mjs`.

## 기술 부채 정리 (2026-12-02)

- **useFCM 리스너 누수**: `run()`이 비동기라 cleanup이 먼저 돌면 `unsubMessage`가 아직 null이라 나중에 붙은 `onMessage` 리스너가 영영 안 풀렸다(사용자 전환·재마운트마다 foreground 알림 중복). `cancelled` 플래그로 cleanup 뒤엔 붙이지 않고, 붙었다면 푼다.
- **일기 사진 고아 파일**: `lib/storageFile.js`(`deleteStorageFile`·`pathFromDownloadUrl`) — 일기 삭제 시 파일 먼저(없으면 통과) → 문서. 파일 삭제가 실패하면 문서를 남겨 다시 지울 수 있다. 새 일기는 `imagePath`를 같이 저장하고, 예전 일기(imageUrl만)는 다운로드 주소에서 경로를 뽑는다. 저장(addDoc) 실패 시 방금 올린 사진도 지운다. 이미 생긴 고아 파일은 그대로(정리 스크립트 없음). 테스트 `node storage-file-test.mjs`.
- **무제한 쿼리**: 버킷리스트 `limit(300)`(단일 필드 정렬, 인덱스 불필요). 근무 스케줄은 보이는 6주 격자 범위만 구독 `where(coupleId==) + date >= from + date <= to` → **복합 인덱스 `workSchedules(coupleId ASC, date ASC)` 필요**(`firestore.indexes.json` 추가, `firebase.json`에 indexes 연결). 인덱스 배포 전엔 `failed-precondition`을 받아 예전 전체 구독으로 물러난다(화면은 정상). 인덱스 배포: `firebase deploy --only firestore:indexes`(규칙 배포와 별개). 2026-12-03 기준 라이브에 배포돼 있음.
- **근무 캘린더 전환 시 빈 달력(2026-12-03 수정)**: 일상↔근무 전환마다 `WorkScheduleCalendar`가 새로 마운트되고 메모리 캐시는 구독 해제 시 문서를 버려, 앱 복귀 직후 연결이 죽어 있으면 몇 초간 빈 달력이 보였다. → 모듈 수준 `wsCache`(받은 데이터 + 서버가 확인한 범위 키)로 즉시 그리고, 서버 확인 전엔 "불러오는 중…", 확인 후 0건이면 "이번 달 등록된 근무 없음". 캐시발(fromCache) 스냅샷은 변경분만 반영(빈 캐시가 데이터를 지우지 않게)하고, **`includeMetadataChanges: true` 필수** — 없으면 오프라인 캐시 결과와 서버 결과가 같을 때(0건) 서버 확인이 안 와서 로딩이 안 끝난다.
- **일정 목록 카테고리 색**: `ScheduleList`의 CATEGORY_META를 캘린더 토큰(`calendarColor.category`)과 이모지(💖🍕👤)로 통일. confetti는 `cssVar`로 실제 색을 읽는다.

## 크리스마스 시즌 자동 전환 + 12/24~25 선물상자 (2026-12-02, `lib/xmas.js`)

- **시즌 테마(data-season)**: `seasonFor(now, stored, storedYear)` — **12월(KST)에만 christmas, 1/1 0시에 자동 해제**(하드코딩 날짜 없음, `kstYmd`는 UTC+9로 계산해 기기 시간대 무관). `useColorMode`(React)와 `index.html` 인라인 스크립트(첫 페인트)가 같은 규칙을 쓴다. 더보기에서 직접 끈('none') 선택은 `seasonThemeYear`(고른 해)와 같은 해에만 유효 → 다음 12월엔 다시 자동. 시즌 기간 밖엔 더보기의 시즌 토글을 숨긴다. 앱을 켜 둔 채 날짜가 넘어가도 포커스/visibilitychange 때 재판정. 사진 프레임 시즌(`photoFrames.js`)은 달 기준이라 12월 한정 그대로.
- **선물상자 이벤트**: 12/24·12/25(KST) 각 1번, 사람마다 코인 `XMAS_GIFT.coin`(30). 음성 선물상자와 **완전히 별개**(필드 `<나>.xmasClaim` = 받은 날짜 배열). `claimXmasGift` 트랜잭션이 날짜 판정 + 중복 판정 + `coins` 지급을 한 번에 한다(두 기기 동시도 1번). `xmasClaim`은 `MONEY_KEYS`(통째 저장 제외, 알로/되살리기 때도 보존). 내 마을 위쪽 알림 줄에 카드(🎁 열기). 상대 문서는 건드리지 않는다. 한계: 날짜 판정은 기기 시계(KST 변환) 기준이라 시계를 조작하면 이벤트 기간 밖 수령이 가능 — 둘뿐인 앱이라 허용. 다음 해에도 쓰려면 `xmasClaim`에 해 포함 날짜(ISO)가 들어가므로 그대로 동작.
- **벚꽃 시즌(sakura, 2026-12-03)**: 같은 `data-season` 축의 세 번째 값(`SEASONS = ['none','christmas','sakura']`). **자동 전환 없음 — 더보기에서 직접 고를 때만**(`seasonFor`가 stored==='sakura'면 해·달 무관하게 유지). 크리스마스 옵션만 12월 한정(`decemberOnly`). 팔레트는 `index.css`의 `:root[data-season="sakura"]`(라이트/다크, 모든 `-rgb` 포함), 장식은 `components/PetalFall.jsx`(canvas 꽃잎 22개/저사양 11개, 30fps, 숨김 시 정지, reduced-motion이면 미렌더) + `.xd-card::after` 카드 모서리 벚꽃. snowEngine은 스노우볼용(입자 수천·소용돌이·흔들기)이라 재사용 안 함. 자동 전환을 넣는다면 서울 개화기 3/25~4/15(KST) 정도 권장.
- **전역 테마(appConfig/theme, 2026-12-03)**: 화면 모드·시즌 테마는 **지수만** 고른다(`useColorMode(currentUser)`가 지수에게만 setter를 돌려줌 → 현하는 더보기 설정 행·홈 빠른 토글이 안 보임). 지수가 바꾸면 그 필드만 merge 저장(`colorMode` / `season`+`seasonYear`), 두 사람 모두 구독하고 **문서 값이 기기 로컬 값보다 우선**(로컬에도 써서 index.html 첫 페인트 일치). 문서에 필드가 없으면 지수 기기 값으로 그 필드만 채움(서버 응답일 때만). 흔들기 칩은 기기별 권한이라 둘 다 보인다.
- **흔들기 폭발(`components/ShakeBurst.jsx`, 1.0.189)**: 흔들면 콘텐츠 위(z 2000, pointer-events none) canvas에 한꺼번에 쏟아지고 2초 유지 → 1.2초 페이드. 크리스마스=눈(점·결정)+부리부리+🎅, 벚꽃=꽃잎+부리부리+🌸, 시즌 없음=💗+부리부리. 부리부리는 `buriAssets`의 webp 8종(buri1·2·3, Heart, Smile, Pig, Girl, Tongue, 합계 ~70KB)을 72px 스프라이트로 줄여 그림. 상한 300개(저사양 150, 넘치면 오래된 것부터), 쿨다운 0.3초, 입자 있을 때만 rAF. 센서 start/stop도 여기서(모든 테마) — SnowFall은 onShake만 받아 소용돌이. 꽃잎 스프라이트는 `lib/petalSprite.js` 공용. 개발 서버에선 `window.__shakeBurst(1)`로 검증.
- **흔들기 📳 버튼(1.0.188)**: 더보기 설정의 `ShakeRow`는 문구가 아니라 버튼 — 미허용/끔 "📳 흔들기 켜기", 허용 "📳 흔들기 켜져 있어요"(비활성), 거부 "📳 흔들기 다시 허용하기" + 홈 화면 앱 재추가 중립 안내. Safari 설정 경로 안내는 PWA에 안 맞아 삭제. `requestPermission`이 없는 환경(안드로이드·데스크톱)은 숨기고 자동으로 듣는다. 크리스마스 시즌일 때 지수·현하 둘 다 보인다.
- **흔들기 권한 재요청**: `shakeSensorPref`('on'/'off'/'denied')는 원래 저장돼 있었다 — 다시 묻는 건 iOS(WebKit)가 앱 재시작 시 동작 센서 허용을 잊기 때문. 'on'인데 값이 안 오면 첫 터치(touchend/click, 제스처 안에서 동기 호출)에 `requestPermission`을 대신 불러 준다: iOS가 기억하면 창 없이 통과, 잊었으면 iOS 시스템 창(우리 코드로 못 막음).
- **캘린더 네온 테두리(`.cal-neon`)**: CoupleCalendar 앞/뒷면 Paper를 감싼 래퍼. `--neon-a/b/c`(바깥 글로우)·`--neon-ring-a/b/c`(1.5px 그라데이션 링, mask-composite)를 시즌별로 정의 — 크리스마스 빨강·초록·금, 벚꽃 분홍·연분홍·라벤더, 시즌 없음은 투명(입체 그림자 `--neon-depth`만). 6초 opacity 호흡(0.6→1), reduced-motion이면 정지.
- 테스트: `economy-test.mjs`(97 PASS)에 날짜 경계(12/23 끝·12/24 0시·12/25·12/26 0시, 12/31 23:59→1/1 0시, UTC/KST 경계)와 선물 트랜잭션 포함.

## 마을 햄찌 끌어서 옮기기 · 이동 속도 (2026-12-02, `components/HamsterVillage.jsx`)

- **드래그는 삭제했다(1.0.171 이후, 햄찌 끌어서 옮기기 없음)**: 1.0.169에 넣은 뒤 모바일에서 순간이동이 세 번 연속 안 잡혔다(1.0.168 DOMMatrix → 169 getBoundingClientRect → 170 상태 기반 보간). 첫 증상("누르면 엉뚱한 곳으로 순간이동")은 드래그가 없던 168에도 있었으므로, 원인은 드래그가 아니라 **탭 때 햄찌 좌표를 계산해 "고정"(held)하던 로직**이다. 실기기(iOS/Android) 없이는 확정할 수 없어서 좌표를 읽고/덮어쓰는 로직 전체를 없앴다. 지금은 메뉴가 열리면 `holdId`로 그 햄찌의 **새 걸음만 멈추고**(걷던 중이면 도착 뒤 선다) 좌표 state는 UI가 절대 쓰지 않는다. 원격 스냅샷 덮어쓰기는 원인이 아니다(햄찌 위치는 Firestore에 저장되지 않는 로컬 state, 마을은 getDoc 1회 로드). 다시 도입하려면 반드시 실기기로 확인할 것.
- **속도**: 전체 화면 마을 `speed` 54 → 30(1.0.162에서 올린 값이 너무 빨랐다).
- 햄찌 탭 카드: 일기 보너스 안내("쓰면 늘어나요")와 [내 알로]/[상대 알로] 버튼 제거 — 보너스는 받은 날에만 한 줄 표시. `handleResetPet`은 훅에 남아 있지만 UI 호출처는 없다.

## 상대 마을에 흔적 남기기 (2026-12-02, `hamsterEconomy.js` leaveTrace·settleGuest·markGuestSeen, `VillagePage`)

- **고른 것 둘**: ① 밥 주고 오기(상대 햄찌 수치에 실제 반영) ② 좋아요(흔적만). 둘 다 상대가 들어오면 "지수가 다녀갔어요" 배너 + 푸시/알림함. 선물은 코인·소유권이 얽혀 안전하게 하려면 커져서 뺐다(다음 후보).
- **구경 모드는 아직 읽기 전용**: `HamsterVillage`는 `readOnly` 그대로(배치·똥·코인 칩·돌봄 메뉴 없음). 방문 버튼 둘(밥/좋아요)은 `VillagePage`가 따로 그리고, 쓰기는 `leaveTrace` **한 함수**만 한다. 다른 동작(상대 코인·꾸미기·설정)은 코드 경로 자체가 없다.
- **방문자가 상대 문서에 쓰는 필드는 `<상대>.guest` 하나뿐**(+자기 `<나>.visitSent`). 상대의 hunger/love/coins/village 등은 건드리지 않는다. `guest = { from, day, at, seen, fed, liked, pendingFeed }`. 밥 효과는 `pendingFeed`(받은 밥 대기, 상한 3)로만 남기고, **주인이 자기 기기에서 `settleGuest` 트랜잭션으로 한 번만** 자기 수치에 반영한다(포만 +10·애정 +5, 100 상한, 죽어 있으면 반영 없이 비움) → 주인이 옛 상태로 통째 저장해도 안 덮이고, 이중 반영도 없다. 정산은 로드 직후와 마을에 들어올 때 부른다. `guest`·`visitSent`는 `MONEY_KEYS`라 통째 저장에서 빠진다.
- **한도(밸런스)**: 보내는 사람 기준 밥 하루 1번 + 좋아요 하루 1번. 판정은 서버 문서의 `visitSent{day,fed,liked}`를 트랜잭션 안에서 읽어서(기기 상태 무관, 두 기기 동시도 1번). 상대의 밥·간식·쓰다듬기 한도와는 별개라 대신 소모하지 않는다. **코인·XP·체중은 누구에게도 안 준다** — 밥은 포만/애정만. 죽은 햄찌에겐 밥 불가(좋아요는 가능).
- **알림**: 성공하면 `notifications`에 `type: 'village_visit'`(writer = 나) — 받는 사람은 기존 규칙대로 writer의 반대편. 푸시 링크 `/village`(`functions/index.js` ROUTE), 서랍 `TYPE_META/TYPE_ROUTES`, `App.jsx` TOAST_ROUTES에 등록. 배지는 type 무관(writer가 상대인 안 읽은 알림)이라 자동 연동. 주인 쪽 배너는 `guest.seen`이 false일 때만, [확인]은 `markGuestSeen`(보던 `at`일 때만 true — 그 사이 새 흔적이 오면 유지).
- 검증: `economy-test.mjs`(실제 규칙+에뮬레이터)에 방문 25개 — 상대 문서에서 guest 외 필드 무변화, 한도·동시 3중·정산 동시·죽은 햄찌·100 상한·상한 3.

## 음성 선물상자 + 햄찌가왕 (2026-12-02, `lib/voiceGift.js`, `components/VoiceGiftDialog.jsx`, `VoiceArchive.jsx`)

- **흐름**: 상대 마을 구경 → [🎁 선물 두고 가기] → 녹음(최대 10초) → 상대 마을에 선물상자(CSS, 최대 3개 표시) → 상대가 자기 마을에서 탭 → **재생 + 상자 사라짐 + 보낸 사람에게 코인 10**. 열린 녹음은 **햄찌가왕**(`/hamzzigawang`, `NAV_CATALOG` id `hamzzigawang` — 기본은 더보기 끝, 관리자 메뉴 구성에서 탭/숨김 가능)에 보관. 구경 모드의 허용 동작은 **밥 / 좋아요 / 선물 두고 가기** 셋뿐.
- **저장**: `voiceGifts/{id}` 문서(`from,to,path,url,mime,dur,size,day,createdAt,openedAt`) + Storage `voiceGifts/{id}.{m4a|webm|…}`. 커플 문서에는 `<보낸이>.giftSent{day}`(오늘 보냈나)·`<받는이>.giftPending`(안 열린 상자 수)만 — 둘 다 `MONEY_KEYS`(통째 저장에서 제외), `voiceGift.js` 트랜잭션으로만 쓴다. 재생 주소(download URL)를 문서에 저장해 탭 이벤트 안에서 동기로 `Audio.play()` 한다(iOS는 비동기 뒤 play를 막는다).
- **한도(코인 농사 방지)**: 하루 1개(보내는 사람)·안 열린 상자 3개는 `sendGiftTx`가 서버 문서로 판정(두 기기 동시도 1개). 코인 10은 `openGiftTx`에서 **`openedAt`이 비어 있을 때 한 번만** 보낸 사람 `coins`에 `increment` — 재열기·동시 열기·삭제 후에도 중복/회수 없음. 상대 문서에 쓰는 건 `giftPending`뿐(열 때는 `<보낸이>.coins` increment).
- **Storage 고아 방지**: 업로드 → 트랜잭션이 거부(`done`/`full`)하거나 실패하면 방금 올린 파일을 `deleteObject`. 삭제(`removeVoiceGift`)는 **파일 먼저 → 문서**(파일이 이미 없으면 무시)이고, 받는 사람은 안 연 상자를 못 지운다(열기 우회 방지), 보낸 사람은 안 연 상자를 거둘 수 있다(대기 수 되돌림, 오늘 한도는 그대로). 업로드 후 앱이 죽는 극히 드문 경우의 고아 1개는 남을 수 있다.
- **녹음(iOS 포함)**: `MediaRecorder`, 형식은 `audio/mp4`(AAC) 우선 → webm/ogg(`pickMime`; 안드로이드 webm을 iOS가 못 트는 걸 줄이려고), 32kbps(10초 ≈ 40KB), 600KB 상한. 마이크 권한은 **[녹음 시작]을 누를 때만** 묻고 녹음이 끝나면 바로 `tracks.stop`. 거부/미지원이면 안내 + **음성 파일 고르기**(10초·600KB 이하, 길이는 메타데이터로 확인). 녹음 중 백그라운드로 가면 버린다. 홈 화면 앱에서 권한이 재실행마다 다시 뜰 수 있다(WebKit 알려진 동작) — 실기기 확인 필요(미검증). 재생 실패는 카드/목록에 안내.
- **햄찌가왕**: 받은/보낸 탭, 보낸 사람·날짜·길이·재생(하나만 재생)·삭제(확인창). 안 열린 받은 상자는 재생 불가("마을에서 열기")라 열기 보상을 우회할 수 없다.
- **알림**: 보내면 `voice_gift`(→ `/village`), 열리면 `voice_gift_open`(writer=연 사람 → 보낸 사람에게, → `/hamzzigawang`). `functions/index.js` ROUTE·서랍 `TYPE_META/ROUTES`·`App.jsx` TOAST_ROUTES 등록. 배지는 type 무관.
- 검증: `economy-test.mjs`(규칙+에뮬레이터) 18개 — 한도 하루 1·상자 3·동시 보내기/열기·코인 중복 없음·필드 무변화·삭제 권한; `voice-storage-test.mjs`(Firestore+Storage 에뮬레이터) 7개 — 거부 시 파일 정리·삭제 시 파일 제거.

## 마을 똥과 청소부 v2 (2026-12-03, `hamsterEconomy.js`의 poop 함수들, `HamsterVillage.jsx`)

사용자 원칙: **"햄찌 키우기는 뭐든 동기부여가 있어야 한다. '그냥'은 없다."** 마을 똥은 더 이상 장식이 아니다.

- **생성**: 햄찌(메인+입양) N마리 → 6시간에 N개(간격 6h/N). **청소부는 햄찌 수에 안 들어간다**(`hamsterCountOf` = 1 + 진짜 pets). 상한 = **2N+1**(3/5/7, 예전 5/7/8에서 낮춤).
- **저장**: `<유저>.villagePoop = {ts[], gen, cln}` — 똥마다 생성 시각, 생성/청소 시계. 볼 때마다 `simulatePoop(vp, now, N, M)`가 생성 차례(gen+k·6h/N)와 청소 차례(cln+k·6h/M)를 시간순으로 돌려 계산(순수·결정적, 주기적 쓰기 없음, 60일 넘게 비운 구간은 잘라서). 같은 시각이면 생성 먼저. 옛 `{n, at}`는 `POOP_V2_EPOCH`(2026-12-04 0시 KST)에 생긴 것으로 본다(배포 직후 갑자기 오염 안 되게).
- **오염 패널티**: 12시간(`DIRTY_HOURS`) 넘은 똥 = 오염. 오염 1개당 **XP 획득 −10%, 최대 −50%**. 건강은 안 깎는다(건강은 카드 응가 담당).
  - 구현: XP를 **깎지 않고**, XP를 얻는 순간 `applyXp(data, base, xpMultOf(data, now))`로 곱한다(`scaleXp`, 0보다 크면 최소 1). 적용처 = 하루 첫 방문 +10, handleAction(쓰다듬기·밥·간식·카드 응가). **응원 XP(상대가 줌)엔 안 곱한다** — 상대 기기의 내 마을 상태에 기대지 않게. 상대 로드(evaluateOnLoad→withoutMoney)는 villagePoop을 안 쓰므로 상대가 열어도 영향 0. 1.0.174 같은 중복 감점이 구조적으로 불가능.
  - 표시: 마을 오른쪽 위 칩 "🪰 XP 획득 −N%"(탭하면 설명) + 햄찌 탭 내 카드 "오늘 남은 돌봄" 아래 박스. 오염 똥은 거무튀튀한 색·초록 냄새 물결·파리 2마리.
- **청소부(상점 '가족', 여러 마리)**: 1마리 = **6시간에 1개 = 햄찌 1마리분**, 가장 오래된 똥부터. 똥이 없을 때의 청소 차례는 그냥 지나간다(쌓아 두지 않음 → M=N에서 기존 밀린 똥은 손으로 치워야 줄어든다). 청소부가 0마리인 동안 청소 시계는 지금에 멈춘다(나중에 사도 과거로 안 치움).
  - 구매 상한 = 햄찌 수(`cleanerFull`), 가격 `CLEANER_PRICES` 70 → 110 → 150. 수는 `<유저>.cleaners`(옛 데이터: ownedItems의 'cleaner' = 1마리, `cleanersOf`). 청소부·입양권을 살 때는 같은 트랜잭션에서 `villagePoop`을 옛 수로 확정해 저장(새 수는 지금부터만).
  - 화면의 청소부(최대 3마리 그림)는 연출: i번째로 오래된 똥 **옆**(탭 영역을 가리지 않게)에서 쓸고, 실제로 사라지는 시점은 규칙이 정한다. 탭하면 "청소부 M마리 · 6시간에 M개씩 · 다음 HH:MM".
- **정상 상태(손 놓고 30일, economy-test 실측)**: 오염 수 ≈ 2(N−M)+1 → M=N 0개(쌓여도 1개), 모자란 청소부 1마리 = 오염 3(−30%), 2마리 이상 = 5~7(−50%). 상한을 2N+1로 낮춘 이유: 예전 5/7/8이면 모자란 게 1마리여도(예: 3마리·청소부 2) 오염 4~6으로 −40~50%가 되고, 패널티가 −50%에서 멈추는데 똥만 더 쌓여 탭할 일만 는다. 2N+1이면 "모자란 수"만큼 패널티가 커져 청소부를 한 마리씩 더 살 이유가 분명하다.
- **손으로 치우기**: 똥 탭(하나) / 💩 똥 치우기 버튼(카드 응가 + 마을 똥 전부). `cleanVillagePoops(생성시각[])` 한 곳에서 계산·저장 — 하나에 **코인 +1, 하루 3까지**(`poopCoin {day, n}`). 오염 똥만이 아니라 모든 똥에 준다: 오염 똥에만 주면 "썩혀서 치우기"가 이득이 되기 때문. 없는 똥은 무시(연타해도 한 번만). 청소부가 치운 건 보상 없음.
- `cleaners`·`poopCoin`도 `MONEY_KEYS`(통째 저장에서 뺌, 알로 되돌리기·되살리기에서 보존).
- 카드 응가(밥 뒤 6~12시간, 12h −12 / 24h −25 건강, `petDecay.js`)는 그대로. 청소부가 대신해 주지 않는다.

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

## 감정 온도계 = 오늘의 질문 (2026-12 리뉴얼)

설계: `docs/thermo-renewal/DESIGN.md`. 온도·잠금은 **서버만** 바꾼다(`functions/thermo.js`, 트랜잭션). 날짜는 서버 KST — 클라이언트는 날짜를 안 보낸다.
- 규칙: 시작 36.5°, 답하면 +1°(상한 365° — 약 1년), 안 답한 날은 다음 날 00:05 정산에서 −2°(`lastSettled`로 하루 1번), 0°면 잠금. 둘 다 답해야 서로 답 공개(화면 숨김만, 규칙 변경 없음). 수정은 상대가 답하기 전까지.
- 데이터: `thermoState/jisu_hyunha`(두 사람 상태 + 질문 사이클), `thermoDays/{YYYY-MM-DD}`(그날 질문·답), `thermoLog`(온도 변화 기록), `appConfig/thermoQuestions`(관리자 질문 덮어쓰기 `edits`/`off`/`extra`).
- 질문 300개: `functions/thermoQuestions.js`. 관리자가 추가한 질문이 먼저 나오고, 다 쓰면 다음 바퀴.
- 함수: `thermoToday`·`thermoAnswer`·`thermoRescue`·`thermoSos`·`thermoAdmin`(callable), `settleThermo`(00:05), 20시 리마인더는 `sendPetWarnings` 안.
- 클라이언트: `EmotionThermometer.jsx`, `ThermoLockScreen`(잠금 시 앱 전체 대체: SOS·로그아웃, 둘 다 잠기면 지수에게 관리자 복구), `ThermoRescueCard`(홈·온도계), 관리자 패널 `pages/AdminThermo.jsx`.
- 테스트: `functions/thermo.test.js`(에뮬레이터, now 주입). 실행: `npx firebase emulators:exec --only firestore --project demo-thermo --config <8085 포트 설정> "node --test functions/thermo.test.js"`.

### 잠금 복구 경로
1. 상대가 홈/온도계의 "구해주기"(무제한).
2. 지수가 관리자 패널에서 강제 해제/온도 설정(지수 본인이 혼자 잠겼을 땐 불가).
3. 둘 다 잠기면 지수 잠금 화면의 "관리자 복구".
4. 최후 수단: Firebase 콘솔에서 `thermoState/jisu_hyunha` 문서의 `<이름>.locked = false`, `<이름>.temp = 36.5`, `<이름>.lastSettled = 어제 날짜(YYYY-MM-DD)`로 직접 수정.

### 옛 데이터
- 옛 `temperatures` 컬렉션은 아직 남겨 둠(삭제는 사용자 확인 후). 관리자 패널 "옛 기록 JSON 백업"으로 먼저 내려받는다.

### 체온 10단계 캐릭터 (2026-12-03)
- 단계 표는 `src/lib/thermoLevels.js`(단위 테스트 `node --test src/lib/thermoLevels.test.js`). 구간 [시작, 다음 시작): 1 꽁꽁 0~ · 2 덜덜 15~ · 3 딱 좋아 36.5~ · 4 노곤노곤 50~ · 5 뜨끈 80~ · 6 후끈 120~ · 7 화끈 165~ · 8 펄펄 210~ · 9 부글부글 260~ · 10 용암 320~365.
- 이미지 `src/assets/thermo/buri1~10.webp`(330px 투명, 10장 같은 영역으로 잘라 크기 일정). 원본 변환: `node scripts/convert_thermo.js <1>…<10>`(JPEG 흰 배경은 가장자리와 이어진 부분만 투명화).
- 단계가 오르면 기기별로 한 번 축하(`localStorage thermoLevelSeen.<이름>`), 내려갈 땐 없음.

### 직접 만든 질문 · 유리 온도계 (2026-12-03)
- "질문 작성하기"(둘 다): 서버 `submitCustom`/`changeCustom`(callable `thermoCustom`). 저장 `thermoCustom/{YYYY-MM-DD}`(날짜당 1개).
  - 오늘 아무도 안 답했고 오늘이 아직 직접 질문이 아니면 → 오늘 질문 즉시 교체(뽑혀 있던 자동 질문은 qUsed에서 빼서 다음에 다시 나옴).
  - 아니면 → 내일부터 비어 있는 첫 날로 예약(최대 30일). `readDay`가 그날 문서를 만들 때 예약을 먼저 쓴다.
  - 작성자만 아무도 답하기 전까지 수정·취소(오늘 것 취소 → 원래 자동 질문 복귀). 관리자는 `thermoAdmin deleteCustom`.
  - 상대가 예약한 질문은 그날까지 화면에서 내용 숨김. 빈칸 표기는 서버가 `____`로 통일.
- 수은 색 `tempColor`(thermoLevels.js): 36.5 미만 파랑, 이상 빨강(높을수록 진하게). 유리관 SVG는 `GlassThermo`(EmotionThermometer.jsx).

### 알림 · 문답집(늦은 답) (2026-12-03)
- 답 알림: 첫 답엔 알림 없음. 둘 다 답한 순간에만 `thermo_reveal`을 양쪽에 1개씩(수신자 = writer의 상대라 writer를 바꿔 2개). 그날 문서 `revealNotified`로 중복 방지.
- 문답집 `components/ThermoArchive.jsx`: thermoDays를 `date < 오늘` + `orderBy(date desc)` 10개씩(단일 필드 → 복합 인덱스 불필요), 실시간 구독 없음.
- 늦은 답 `submitLateAnswer`(callable `thermoLateAnswer`): 지난 날에 아직 안 답한 사람만, 한 번(수정 불가). 답에 `late: true` → 정산은 늦은 답을 답으로 안 침(자정~00:05 사이에 어제를 채워 감점 피하는 구멍 방지). 온도·연속·감점 변화 없음. 상대도 답해 있으면 공개 + 기다린 상대에게만 `thermo_late` 알림 1번.
- 모든 thermo 트랜잭션은 `runTx`(재시도 래퍼) 사용.
- 20시 리마인더 문구는 `thermo.reminderText`: 상대가 이미 답했으면 "👀 현하는 벌써 답했어요"(궁금증), 아니면 감점 안내. 상대가 만든 질문인 날은 "✍️ 현하가 만든 질문이 와 있어요".
- 테스트 간헐 실패(원인 미상, 기록용): 동시 트랜잭션 테스트가 에뮬레이터에서 드물게 `3 INVALID_ARGUMENT: Transaction is invalid or closed`로 실패(25~40번에 1~2번). 재시도 래퍼 적용 후 재측정은 중단됨. 기능 버그로 재현된 적은 없음.

## 네컷 얼굴 끼우기 프레임 (`lib/faceFrames.js`)
- 프레임에 `face: { art: 'basic'|'bath'|'santa'|'flower' | [칸별 배열], hole?: { strip|grid: {cx,cy,r} } }`. 그룹 `face`(🐷). 이미지 에셋 없이 캔버스로 그림(기존 프레임과 동일).
- 구멍 좌표는 **데이터 하나(`FACE_HOLES`, 프레임별 `face.hole`로 덮어쓰기)**: cx·cy=칸 폭·높이 비율, r=min(cw,ch) 비율. `faceHole(F, layoutId, cw, ch)`가 촬영 가이드·저장 합성 양쪽에서 쓰는 유일한 계산.
- 합성 순서: 칸 클립 안에서 사진 → `faceOverlay`(구멍 `destination-out`으로 뚫린 캐시 캔버스) → 칸 밖 장식/텍스트. 칸 인덱스 i로 `art` 배열 순환(듀오 이어찍기는 starter 컷 수만큼 오프셋).
- 촬영 화면: 비디오 박스가 칸과 같은 비율 + captureCut이 cover 중앙 크롭이라, 오버레이 `<img>`를 inset 0·100%로 깔고 가이드 원은 % 좌표로 배치하면 저장본과 정확히 일치. transform scale 금지. 얼굴 인식 없음.
- 한교동(hg_party·hg_angry·hg_love·hg_lucky + hg_mix): art가 `{ rim, front }`를 돌려 구멍을 뚫은 **뒤** 분홍 부리(입술)를 얼굴 아래쪽(입·턱)에 덮어 얹는다 — 사람 눈·코 + 한교동 부리. 볏·모자가 칸 밖으로 안 잘리게 프레임별 `hole: HG_HOLE`(strip r .23 cy .5 / grid r .27 cy .43).
