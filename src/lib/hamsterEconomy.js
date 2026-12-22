// 햄찌 마을 경제 — 코인 획득량·상점 가격·입양 한도, 그리고 원자적 구매.
// 설계 근거는 CLAUDE.md "햄찌 마을 경제". 숫자를 바꾸면 이미 쌓인 코인의 가치가 달라지니 신중하게.
import { runTransaction } from 'firebase/firestore';
import { cleanPos, planArrangeRooms, gridItemsOf } from './villageGrid.js';
import { kstYmd } from './xmas.js';
import { inSeason } from './seasonEvent.js';
import { mixFur, parentFurOf, randomFur } from './hamsterFur.js';
import { POT_SEEDS } from './potIds.js';
import { seedOf } from './garden.js';

// 행동별 코인(XP와 별개, 스트릭 배율 없음). 모든 행동이 하루 횟수 제한이라 하루 약 20, 최대 약 30.
export const COIN = { visit: 8, interact: 3, feed: 2, snack: 1, cleanPoop: 2, cheerReceived: 3 };

export const MAX_EXTRA_PETS = 2;          // 추가 햄찌 최대 2마리(메인 포함 3마리)
export const PET_NAME_MAX = 8;
// 가격(2026-12-01 인하 — "너무 비싸다"): 하루 약 20코인 기준. 집 30(1~2일) · 쳇바퀴 50(2~3일) · 청소부 70(3~4일) · 입양권 120(약 6일)/200(약 10일).
const TICKET_PRICES = [120, 200];

// 카테고리: object(마을에 놓는 물건 — 여러 개 동시에, 칸 slot에 자동 배치) · floor(바닥재 — 하나만 적용) · bg(배경 — 하나만 적용) · family(청소부·입양권)
// 꾸미기 가격(2026-12-01, 하루 약 20코인 기준): 작은 물건 40~80(2~4일) → 중간 100~150(5~8일) → 큰 것 200~240(10~12일). 전부 사면 약 1,900코인(3개월 남짓)이라 오래 모을 거리가 된다.
export const SHOP_ITEMS = [
  { id: 'house', cat: 'object', name: '빨간 지붕 햄찌집', desc: '굴뚝과 창문이 달린 아늑한 나무집. 햄찌가 문간에서 쿨쿨 자요.', price: 30, unique: true },
  { id: 'wheel', cat: 'object', name: '노란 쳇바퀴', desc: '열심히 굴러가는 기본 쳇바퀴.', price: 50, unique: true },
  // 집·쳇바퀴·침대 모양(2026-12-08, cat 'skin', of = 어떤 것의 모양인지) — 사면 그 물건이 이 모양으로 바뀐다(하나만 적용, 상점에서 언제든 바꿈).
  // 물건 자체(id house/wheel/bed)는 그대로라 햄찌 동작·섹수하기 침대 판정은 모양과 무관하게 같다. 아직 그 물건이 없으면 같이 생긴다.
  { id: 'house_log', cat: 'skin', of: 'house', name: '통나무 오두막', desc: '통나무를 쌓아 만든 산장. 굴뚝에서 연기가 몽글몽글.', price: 60, unique: true },
  { id: 'house_mushroom', cat: 'skin', of: 'house', name: '버섯집', desc: '빨간 점박이 버섯 지붕 집. 자는 동안 포자가 반짝반짝.', price: 90, unique: true },
  { id: 'house_castle', cat: 'skin', of: 'house', name: '햄찌 성', desc: '깃발이 펄럭이는 작은 성. 자는 동안 깃발이 나부껴요.', price: 150, unique: true },
  { id: 'wheel_wood', cat: 'skin', of: 'wheel', name: '원목 쳇바퀴', desc: '조용히 굴러가는 원목 쳇바퀴.', price: 80, unique: true },
  { id: 'wheel_neon', cat: 'skin', of: 'wheel', name: '무지개 LED 쳇바퀴', desc: '달리면 무지개 불빛이 빙글빙글 돌아요.', price: 120, unique: true },
  { id: 'wheel_gold', cat: 'skin', of: 'wheel', name: '황금 쳇바퀴', desc: '번쩍번쩍 챔피언 쳇바퀴. 달리면 반짝이가 튀어요.', price: 160, unique: true },
  { id: 'bed_wood', cat: 'skin', of: 'bed', name: '원목 침대', desc: '체크 이불이 덮인 포근한 원목 침대.', price: 90, unique: true },
  { id: 'bed_cloud', cat: 'skin', of: 'bed', name: '구름 침대', desc: '둥실둥실 떠 있는 구름 침대. 자는 동안 위아래로 둥실.', price: 130, unique: true },
  { id: 'bed_heart', cat: 'skin', of: 'bed', name: '하트 침대', desc: '빨간 하트 머리판 침대. 자는 동안 하트가 퐁퐁.', price: 170, unique: true },
  { id: 'bowl', cat: 'object', name: '먹이통', desc: '밥그릇에 알곡이 소복해요.', price: 40, retired: true, unique: true, slot: true },
  { id: 'plant', cat: 'object', name: '화분', desc: '초록 잎이 마을을 싱그럽게 해요.', price: 50, unique: true, slot: true },
  { id: 'bottle', cat: 'object', name: '물병', desc: '시원한 물이 담긴 물병.', price: 60, retired: true, unique: true, slot: true },
  { id: 'ball', cat: 'object', name: '공', desc: '알록달록한 놀이 공.', price: 80, unique: true, slot: true },
  { id: 'fence', cat: 'object', name: '울타리', desc: '마을 뒤쪽을 두르는 나무 울타리.', price: 100, retired: true, unique: true, slot: true },
  { id: 'lamp', cat: 'object', name: '가로등', desc: '밤과 노을엔 더 환하게 켜져요.', price: 120, retired: true, unique: true, slot: true },
  { id: 'tunnel', cat: 'object', name: '터널', desc: '주황색 놀이 터널.', price: 100, unique: true, slot: true },
  { id: 'seesaw', cat: 'object', name: '시소', desc: '끼익끼익 놀이 시소.', price: 130, unique: true, slot: true },
  // 가구(2026-12-07 미니룸) — 공주방·상남자방·캠핑·게임방 느낌을 낱개로. 소파·침대·벤치프레스는 햄찌가 직접 올라가 쉬거나 운동한다.
  { id: 'cushion', cat: 'object', name: '하트 쿠션', desc: '폭신한 분홍 하트 쿠션.', price: 50, unique: true, slot: true },
  { id: 'campfire', cat: 'object', name: '모닥불', desc: '타닥타닥 따뜻한 모닥불.', price: 70, unique: true, slot: true },
  { id: 'bookshelf', cat: 'object', name: '책장', desc: '알록달록 책이 꽂힌 책장.', price: 80, unique: true, slot: true },
  { id: 'dumbbell', cat: 'object', name: '덤벨 거치대', desc: '쇠질은 기본, 묵직한 덤벨.', price: 110, retired: true, unique: true, slot: true },
  { id: 'punch', cat: 'object', name: '샌드백', desc: '퍽퍽! 스트레스 풀리는 샌드백.', price: 100, unique: true, slot: true },
  { id: 'vanity', cat: 'object', name: '화장대', desc: '거울 달린 공주님 화장대.', price: 110, unique: true, slot: true },
  { id: 'sofa', cat: 'object', name: '소파', desc: '햄찌가 누워서 쿨쿨 자요.', price: 100, unique: true, slot: true },
  { id: 'tent', cat: 'object', name: '텐트', desc: '쏙 들어가 쉬는 캠핑 텐트.', price: 110, unique: true, slot: true },
  // 오락기(2026-12-19): 상점에서 안 팔고 모든 미니룸에 기본으로 하나(builtin, ownedOf가 늘 넣어 준다). 누르면 게임 목록(1번 방탈출)
  { id: 'arcade', cat: 'object', name: '오락기', desc: '뿅뿅 레트로 오락기.', price: 120, unique: true, slot: true, builtin: true },
  { id: 'bench', cat: 'object', name: '벤치프레스', desc: '햄찌가 바벨을 들었다 놨다 해요.', price: 130, unique: true, slot: true },
  { id: 'bed', cat: 'object', name: '캐노피 침대', desc: '레이스 커튼이 달린 공주님 침대. 섹수하기에 필요해요.', price: 140, unique: true, slot: true },
  // 2026-12-08 상점 정리: 먹이통·물병은 밥상 세트 하나로 합쳤고(둘 다 같은 오물오물 동작), 새 가구 셋 — 턴테이블(BGM이 나오면 햄찌가 춤), 욕조(거품 목욕), 크리스마스 트리(12월에만 판매).
  { id: 'table', cat: 'object', name: '밥상 세트', desc: '알곡 그릇과 물병이 놓인 작은 밥상.', price: 70, unique: true, slot: true },
  { id: 'turntable', cat: 'object', name: '턴테이블', desc: 'BGM이 나오면 레코드가 돌고 햄찌가 춤춰요.', price: 100, unique: true, slot: true },
  { id: 'bath', cat: 'object', name: '욕조', desc: '보글보글 거품 목욕을 해요.', price: 120, unique: true, slot: true },
  { id: 'xmas_tree', cat: 'object', name: '크리스마스 트리', desc: '🎄 크리스마스 한정. 반짝반짝 트리.', price: 100, unique: true, slot: true, season: 'christmas' },
  // 계절 한정(2026-12-09, lib/seasonEvent.js) — 그 이벤트 기간에만 판매. 산 건 기간이 끝나도 그대로 쓴다.
  { id: 'snowman', cat: 'object', name: '눈사람', desc: '⛄ 크리스마스 한정. 당근 코에 목도리를 두른 눈사람.', price: 60, unique: true, slot: true, season: 'christmas' },
  { id: 'yut', cat: 'object', name: '윷놀이 판', desc: '🧧 설날 한정. 햄찌가 윷을 던지며 놀아요.', price: 60, unique: true, slot: true, season: 'seollal' },
  { id: 'choco_box', cat: 'object', name: '하트 초콜릿 상자', desc: '🍫 발렌타인 한정. 하트 모양 초콜릿 상자.', price: 50, unique: true, slot: true, season: 'valentine' },
  { id: 'candy_jar', cat: 'object', name: '사탕 병', desc: '🍬 화이트데이 한정. 알록달록 사탕이 가득.', price: 50, unique: true, slot: true, season: 'whiteday' },
  { id: 'sakura_pot', cat: 'object', name: '벚꽃 나무', desc: '🌸 벚꽃 시즌 한정. 꽃잎이 살랑살랑 떨어져요.', price: 70, unique: true, slot: true, season: 'spring' },
  { id: 'jack_lantern', cat: 'object', name: '호박등', desc: '🎃 할로윈 한정. 밤이면 안에서 불빛이 일렁여요.', price: 60, unique: true, slot: true, season: 'halloween' },
  // 도감 보상(2026-12-09, lib/dex.js) — 상점에서 팔지 않는다(dexOnly). 도감 다섯 분야를 다 채우면 받는다
  // 방탈출 보상(2026-12-15, src/escape) — 상점에서 안 판다(escapeOnly). 공포 방탈출을 처음 탈출하면 받는다. 칸이 아니라 벽에 걸린다(가방에서 걸기/내리기)
  { id: 'badge_horror', cat: 'object', name: '444번째 햄찌', desc: '공포의 방에서 살아 나온 햄찌만 거는 벽 장식.', price: 0, unique: true, slot: true, escapeOnly: true },
  { id: 'badge_park', cat: 'object', name: '랜디의 오르골', desc: '문 닫은 놀이공원에서 살아 나온 햄찌만 거는 벽 장식.', price: 0, unique: true, slot: true, escapeOnly: true },   // 부리부리랜드(2026-12-19)
  { id: 'badge_train', cat: 'object', name: '차장의 등불', desc: '종점 없는 열차에서 내린 햄찌만 거는 벽 장식.', price: 0, unique: true, slot: true, escapeOnly: true },   // 종점 없는 열차(2026-12-21)
  { id: 'badge_osteria', cat: 'object', name: '깨끗한 빈 접시', desc: '오스테리아에서 코스를 남김없이 먹은 햄찌만 거는 벽 장식.', price: 0, unique: true, slot: true, escapeOnly: true },   // 오스테리아 샘킴의 저주(2026-12-21)
  { id: 'badge_beacon', cat: 'object', name: '꺼지지 않는 등대', desc: '나가지 않고 끝까지 불을 켠 햄찌만 거는 벽 장식.', price: 0, unique: true, slot: true, escapeOnly: true },   // 끝나지 않는 등대(2026-12-22)
  { id: 'dex_trophy', cat: 'object', name: '황금 햄찌 트로피', desc: '🏆 도감을 전부 채운 햄찌만 가질 수 있는 트로피.', price: 0, unique: true, slot: true, dexOnly: true },
  { id: 'songpyeon', cat: 'object', name: '송편 접시', desc: '🌕 추석 한정. 알록달록 송편 한 접시.', price: 50, unique: true, slot: true, season: 'chuseok' },
  // 사진 액자(2026-12-07) — 왼쪽 벽에 걸린다(바닥 칸 아님). 눌러서 우리 사진(오늘의 기록·네컷)을 골라 넣는다. 사진 주소는 village.photo
  { id: 'frame', cat: 'object', name: '사진 액자', desc: '벽에 거는 큰 액자. 눌러서 우리 사진을 골라 넣어요. 꾸미기에서 왼쪽·오른쪽 벽을 고를 수 있어요.', price: 70, unique: true, slot: true },
  // 조명(2026-12-08) — 저녁·밤이 되면 둘레가 환해진다(lib/daylight.js LIGHTS). 별 전구는 벽 위쪽에 자동으로 걸린다(바닥 칸 아님).
  { id: 'lamp_stand', cat: 'object', name: '스탠드 조명', desc: '밤이 되면 노란 불빛이 은은하게.', price: 60, unique: true, slot: true },
  { id: 'moodlight', cat: 'object', name: '무드등', desc: '보랏빛으로 방을 물들이는 무드등.', price: 50, unique: true, slot: true },
  { id: 'candles', cat: 'object', name: '촛대', desc: '촛불이 일렁일렁, 둘레가 따뜻해요.', price: 40, unique: true, slot: true },
  // 움직이는 놀이 아이템(2026-12-08, 1.0.231)
  { id: 'fishbowl', cat: 'object', name: '금붕어 어항', desc: '금붕어가 뻐끔뻐끔 헤엄쳐요. 햄찌가 가만히 구경해요.', price: 60, unique: true, slot: true },
  { id: 'bubbles', cat: 'object', name: '비눗방울 기계', desc: '비눗방울이 퐁퐁 떠올라요. 햄찌가 방울을 잡으려고 폴짝!', price: 70, unique: true, slot: true },
  { id: 'trampoline', cat: 'object', name: '트램펄린', desc: '햄찌가 올라가 통통 높이 뛰어요.', price: 90, unique: true, slot: true },
  { id: 'discoball', cat: 'object', name: '미러볼', desc: '빙글빙글 돌며 알록달록 불빛을 뿌려요. 햄찌가 그 아래서 춤춰요.', price: 110, unique: true, slot: true },
  // 정체불명(2026-12-08) — 실은 황금열쇠. 미니룸 문을 누르면 두 번째 방이 열린다(1회 소모). 쓰임새는 일부러 안 알려 준다.
  { id: 'gold_key', cat: 'object', name: '???', desc: '정체를 알 수 없는 반짝이는 무언가… 어디에 쓰는 걸까?', price: 300, unique: true },
  { id: 'fairy', cat: 'object', name: '별 전구', desc: '벽 위쪽에 걸리는 알록달록 별 전구 줄.', price: 70, unique: true, slot: true },
  // 벽지·바닥·문(2026-12-07 미니룸) — 하나씩 사서 섞으면 공주방(핑크·장미·레이스·대리석·로열 문), 상남자방(벽돌·콘크리트·고무 매트·철문), 캠핑(통나무·잔디·아치 문) 느낌이 난다. 테마 묶음은 없다(사용자 결정).
  { id: 'wall_cream', cat: 'wall', name: '크림 줄무늬 벽지', desc: '깔끔한 크림색 세로 줄무늬.', price: 40, unique: true },
  { id: 'wall_mint', cat: 'wall', name: '민트 체크 벽지', desc: '산뜻한 민트 깅엄 체크.', price: 60, unique: true },
  { id: 'wall_pink', cat: 'wall', name: '핑크 하트 벽지', desc: '하트가 콕콕, 핑크핑크한 벽.', price: 70, unique: true },
  { id: 'wall_sky', cat: 'wall', name: '하늘 구름 벽지', desc: '방 안에도 뭉게구름.', price: 70, unique: true },
  { id: 'wall_concrete', cat: 'wall', name: '노출 콘크리트', desc: '거칠고 묵직한 회색 벽.', price: 80, unique: true },
  { id: 'wall_brick', cat: 'wall', name: '빨간 벽돌', desc: '단단한 붉은 벽돌 벽.', price: 70, unique: true },
  { id: 'wall_log', cat: 'wall', name: '통나무 벽', desc: '캠핑장 오두막 같은 통나무.', price: 70, unique: true },
  { id: 'wall_lace', cat: 'wall', name: '라벤더 레이스 벽지', desc: '레이스 무늬가 하늘하늘.', price: 90, unique: true },
  { id: 'wall_rose', cat: 'wall', name: '장미 벽지', desc: '장미꽃이 가득한 공주님 벽지.', price: 100, unique: true },
  { id: 'wall_navy', cat: 'wall', name: '별밤 벽지', desc: '남색 벽에 노란 별이 반짝.', price: 100, unique: true },
  { id: 'floor_sawdust', cat: 'floor', name: '톱밥', desc: '햄찌가 좋아하는 폭신한 톱밥.', price: 30, unique: true },
  { id: 'floor_white', cat: 'floor', name: '흰 톱밥', desc: '포슬포슬 밝은 톱밥 바닥.', price: 40, retired: true, unique: true },
  { id: 'floor_honey', cat: 'floor', name: '꿀색 원목 마루', desc: '반들반들 새 원목 마루.', price: 50, unique: true },
  { id: 'floor_hay', cat: 'floor', name: '건초', desc: '노랗게 바삭한 건초 바닥.', price: 70, unique: true },
  { id: 'floor_checker', cat: 'floor', name: '체크 타일', desc: '흑백 체크무늬 카페 타일.', price: 80, unique: true },
  { id: 'floor_pink', cat: 'floor', name: '핑크 카펫', desc: '하트가 숨어 있는 폭신한 카펫.', price: 70, unique: true },
  { id: 'floor_gym', cat: 'floor', name: '고무 매트', desc: '헬스장 바닥 같은 검은 매트.', price: 70, unique: true },
  { id: 'floor_grass', cat: 'floor', name: '잔디', desc: '푸릇푸릇 잔디 바닥.', price: 90, unique: true },
  { id: 'floor_marble', cat: 'floor', name: '대리석', desc: '결이 고운 하얀 대리석.', price: 110, unique: true },
  { id: 'floor_petal', cat: 'floor', name: '꽃잎', desc: '분홍 꽃잎이 깔린 바닥.', price: 100, unique: true },
  { id: 'door_white', cat: 'door', name: '흰 문', desc: '새로 칠한 하얀 문.', price: 40, unique: true },
  { id: 'door_pink', cat: 'door', name: '핑크 하트 문', desc: '하트가 달린 분홍 문.', price: 70, unique: true },
  { id: 'door_iron', cat: 'door', name: '철문', desc: '리벳이 박힌 튼튼한 철문.', price: 70, unique: true },
  { id: 'door_arch', cat: 'door', name: '아치 나무 문', desc: '둥근 머리의 오두막 문.', price: 70, unique: true },
  { id: 'door_royal', cat: 'door', name: '로열 문', desc: '금테에 보석이 박힌 공주님 문.', price: 100, unique: true },
  // 창밖 풍경(2026-12-08 교체) — 예전 노을·밤하늘·숲·별빛은 없앴다(산 사람은 코인 환불, refundOldBgs). 풍경마다 움직이는 게 하나씩 있고, 시간대(아침·낮·저녁·밤)에 따라 하늘색이 바뀐다.
  { id: 'bg_sunflower', cat: 'bg', name: '해바라기 밭', desc: '바람에 해바라기가 살랑살랑.', price: 30, unique: true },
  { id: 'bg_rain', cat: 'bg', name: '비 오는 날', desc: '창에 빗방울이 주르륵 흘러요.', price: 40, unique: true },
  { id: 'bg_balloon', cat: 'bg', name: '열기구 하늘', desc: '알록달록 열기구가 둥실둥실.', price: 50, unique: true },
  { id: 'bg_cat', cat: 'bg', name: '창문 고양이', desc: '고양이가 창에 붙어 방 안을 빤히 봐요.', price: 50, unique: true },
  { id: 'bg_sea', cat: 'bg', name: '바닷속', desc: '물고기와 해파리가 헤엄쳐 지나가요.', price: 60, unique: true },
  { id: 'bg_dino', cat: 'bg', name: '공룡 들판', desc: '목 긴 공룡이 느릿느릿 지나가요.', price: 70, unique: true },
  { id: 'bg_park', cat: 'bg', name: '놀이공원', desc: '관람차가 돌고 밤엔 불꽃놀이가 터져요.', price: 70, unique: true },
  { id: 'bg_space', cat: 'bg', name: '우주', desc: '지구가 보이고 가끔 UFO가 휙!', price: 80, unique: true },
  // 홈피 스킨(2026-12-09, lib/hpSkins.js) — 홈피 전체 배경 무늬·창 테두리·글자 색 한 벌. 하나만 적용(LOOK_KINDS), 기본은 하늘 도트.
  { id: 'hp_strawberry', cat: 'hp', name: '딸기우유', desc: '분홍 물방울 배경에 점선 창, 말랑한 딸기우유 색.', price: 40, unique: true },
  { id: 'hp_mint', cat: 'hp', name: '민트초코', desc: '민트 배경에 초코칩이 콕콕.', price: 40, unique: true },
  { id: 'hp_lemon', cat: 'hp', name: '레몬 소다', desc: '노란 줄무늬에 하늘색 포인트, 톡 쏘는 여름 느낌.', price: 50, unique: true },
  { id: 'hp_lavender', cat: 'hp', name: '라벤더 꿈', desc: '연보라 체크무늬, 몽글몽글한 꿈속 홈피.', price: 50, unique: true },
  { id: 'hp_cherry', cat: 'hp', name: '체리 체크', desc: '빨간 깅엄 체크 식탁보 같은 피크닉 홈피.', price: 60, unique: true },
  { id: 'hp_retro', cat: 'hp', name: '도토리 레트로', desc: '그 시절 미니홈피 갈색 모눈종이, 두 줄 테두리.', price: 70, unique: true },
  { id: 'hp_night', cat: 'hp', name: '별밤', desc: '남색 밤하늘에 별이 총총, 금빛 제목.', price: 80, unique: true },
  { id: 'hp_season', cat: 'hp', name: '계절 따라', desc: '크리스마스·설날·벚꽃·할로윈… 계절 이벤트마다 색과 무늬가 저절로 바뀌어요.', price: 100, unique: true },
  // 햄찌 옷장(2026-12-08) — 메인 햄찌가 입는다(입양 햄찌는 안 입음). part마다 하나씩: head(모자·가발) eyes(안경) top(상의) bottom(하의) suit(컨셉복 = 상의+하의 대신) shoes(신발) hand(드는 소품) back(등).
  // 그림은 lib/pixelSprites.js WEAR_ART(같은 id). tone = 가구 그림 속 작은 햄찌에 쓰는 대표 색. 사면 바로 입는다(outfit), 벗기·입기는 드레스룸에서.
  { id: 'w_roundglass', cat: 'wear', part: 'eyes', name: '동그란 안경', desc: '똑똑해 보이는 동그란 뿔테.', price: 20, unique: true, tone: '#6b4a2b' },
  { id: 'w_sunglass', cat: 'wear', part: 'eyes', name: '선글라스', desc: '눈부신 날엔 역시 선글라스.', price: 30, unique: true, tone: '#1e1e24' },
  { id: 'w_heartglass', cat: 'wear', part: 'eyes', name: '하트 안경', desc: '사랑에 빠진 핑크 하트 안경.', price: 40, unique: true, tone: '#ff5c8a' },
  { id: 'w_cap', cat: 'wear', part: 'head', name: '야구 모자', desc: '챙이 달린 파란 야구 모자.', price: 30, unique: true, tone: '#3f6fc6' },
  { id: 'w_ribbon', cat: 'wear', part: 'head', name: '리본 머리띠', desc: '커다란 분홍 리본.', price: 30, unique: true, tone: '#f26b9a' },
  { id: 'w_beanie', cat: 'wear', part: 'head', name: '털모자', desc: '방울 달린 뜨개 털모자.', price: 30, unique: true, tone: '#e0553f' },
  { id: 'w_santa', cat: 'wear', part: 'head', name: '산타 모자', desc: '🎄 12월에만 파는 산타 모자.', price: 40, unique: true, tone: '#d33b3b', season: 'christmas' },
  { id: 'w_flower', cat: 'wear', part: 'head', name: '꽃 화관', desc: '알록달록 꽃을 엮은 화관.', price: 50, unique: true, tone: '#f7a8c8' },
  { id: 'w_frog', cat: 'wear', part: 'head', name: '개구리 모자', desc: '눈이 툭 튀어나온 개구리 모자.', price: 50, unique: true, tone: '#6cc24a' },
  { id: 'w_wig_blonde', cat: 'wear', part: 'head', name: '금발 가발', desc: '찰랑찰랑 긴 금발.', price: 60, unique: true, tone: '#f4d06f', wig: true },
  { id: 'w_wig_twin', cat: 'wear', part: 'head', name: '핑크 양갈래 가발', desc: '아이돌 같은 핑크 양갈래.', price: 60, unique: true, tone: '#f58cc0', wig: true },
  { id: 'w_wig_afro', cat: 'wear', part: 'head', name: '아프로 가발', desc: '뽀글뽀글 볼륨 만점 아프로.', price: 70, unique: true, tone: '#5a3a26', wig: true },
  { id: 'w_crown', cat: 'wear', part: 'head', name: '왕관', desc: '보석 박힌 황금 왕관.', price: 100, unique: true, tone: '#f5c518' },
  { id: 'w_tee', cat: 'wear', part: 'top', name: '줄무늬 티', desc: '남색 줄무늬 티셔츠.', price: 20, unique: true, tone: '#3d5a9e' },
  { id: 'w_hoodie', cat: 'wear', part: 'top', name: '후드티', desc: '주머니 달린 보라 후드티.', price: 40, unique: true, tone: '#a98ad8' },
  { id: 'w_hawaii', cat: 'wear', part: 'top', name: '하와이안 셔츠', desc: '휴가 온 기분, 꽃무늬 셔츠.', price: 50, unique: true, tone: '#2fa7a0' },
  { id: 'w_xmas_sweater', cat: 'wear', part: 'top', name: '크리스마스 스웨터', desc: '🎄 12월에만 파는 뜨개 스웨터.', price: 50, unique: true, tone: '#c8463c', season: 'christmas' },
  { id: 'w_shorts', cat: 'wear', part: 'bottom', name: '반바지', desc: '시원한 베이지 반바지.', price: 20, unique: true, tone: '#d9a866' },
  { id: 'w_jeans', cat: 'wear', part: 'bottom', name: '청바지', desc: '어디에나 어울리는 청바지.', price: 30, unique: true, tone: '#4a74b8' },
  { id: 'w_skirt', cat: 'wear', part: 'bottom', name: '체크 치마', desc: '빨간 체크 주름 치마.', price: 30, unique: true, tone: '#d9534f' },
  { id: 'w_prison', cat: 'wear', part: 'suit', name: '죄수복', desc: '줄무늬 죄수복. 무슨 죄를 지었을까?', price: 60, unique: true, tone: '#3a3a3a' },
  { id: 'w_lingerie', cat: 'wear', part: 'suit', name: '레이스 란제리', desc: '하늘하늘 레이스 슬립 잠옷.', price: 70, unique: true, tone: '#f6c6d8' },
  { id: 'w_santa_suit', cat: 'wear', part: 'suit', name: '산타 옷', desc: '🎄 12월에만 파는 산타 옷.', price: 80, unique: true, tone: '#d33b3b', season: 'christmas' },
  { id: 'w_police', cat: 'wear', part: 'suit', name: '경찰복', desc: '금배지가 반짝이는 경찰 제복.', price: 80, unique: true, tone: '#2c3e78' },
  { id: 'w_fire', cat: 'wear', part: 'suit', name: '소방관복', desc: '반사띠가 달린 든든한 방화복.', price: 80, unique: true, tone: '#d9a441' },
  { id: 'w_tux', cat: 'wear', part: 'suit', name: '턱시도', desc: '나비넥타이까지 갖춘 턱시도.', price: 90, unique: true, tone: '#2a2a32' },
  { id: 'w_hanbok', cat: 'wear', part: 'suit', name: '한복', desc: '노랑 저고리에 다홍 치마.', price: 100, unique: true, tone: '#f7d65a' },
  { id: 'w_princess', cat: 'wear', part: 'suit', name: '공주 드레스', desc: '레이스 단이 달린 핑크 드레스.', price: 110, unique: true, tone: '#f7a8c8' },
  { id: 'w_sneakers', cat: 'wear', part: 'shoes', name: '운동화', desc: '하얀 줄이 들어간 운동화.', price: 20, unique: true, tone: '#e94f4f' },
  { id: 'w_boots', cat: 'wear', part: 'shoes', name: '장화', desc: '비 오는 날 노란 장화.', price: 30, unique: true, tone: '#f5c518' },
  { id: 'w_slippers', cat: 'wear', part: 'shoes', name: '토끼 슬리퍼', desc: '귀가 쫑긋한 폭신 슬리퍼.', price: 30, unique: true, tone: '#f7f2ee' },
  { id: 'w_redshoes', cat: 'wear', part: 'shoes', name: '빨간 구두', desc: '반짝반짝 빨간 구두.', price: 40, unique: true, tone: '#c8263c' },
  { id: 'w_icecream', cat: 'wear', part: 'hand', name: '아이스크림', desc: '딸기·민트 두 스쿱.', price: 20, unique: true, tone: '#f6a6c1' },
  { id: 'w_coffee', cat: 'wear', part: 'hand', name: '아이스 아메리카노', desc: '한겨울에도 아아.', price: 20, unique: true, tone: '#6b4226' },
  { id: 'w_balloon', cat: 'wear', part: 'hand', name: '하트 풍선', desc: '둥실둥실 빨간 하트 풍선.', price: 30, unique: true, tone: '#e8384f' },
  { id: 'w_bouquet', cat: 'wear', part: 'hand', name: '꽃다발', desc: '고백할 때 필요한 꽃다발.', price: 30, unique: true, tone: '#f26b9a' },
  { id: 'w_mic', cat: 'wear', part: 'hand', name: '마이크', desc: '햄찌가왕 출전용 마이크.', price: 40, unique: true, tone: '#9aa3ad' },
  { id: 'w_wand', cat: 'wear', part: 'hand', name: '요술봉', desc: '별이 달린 반짝 요술봉.', price: 50, unique: true, tone: '#f5c518' },
  { id: 'w_cape', cat: 'wear', part: 'back', name: '히어로 망토', desc: '펄럭이는 빨간 망토.', price: 60, unique: true, tone: '#d33b3b' },
  { id: 'w_wings', cat: 'wear', part: 'back', name: '천사 날개', desc: '보송보송 하얀 날개.', price: 90, unique: true, tone: '#ffffff' },
  // 프라이드 컬렉션(2026-12-08 사용자 요청) — 무지개·드랙퀸처럼 화려하고 유쾌하게
  { id: 'w_drag', cat: 'wear', part: 'suit', name: '무지개 드랙 드레스', desc: '깃털 보아까지 두른 무지개 드레스. 오늘의 주인공!', price: 100, unique: true, tone: '#b28dff' },
  { id: 'w_disco', cat: 'wear', part: 'suit', name: '반짝이 디스코 수트', desc: '조명 받으면 번쩍번쩍 빛나는 스팽글 수트.', price: 90, unique: true, tone: '#c9cfe0' },
  { id: 'w_tutu', cat: 'wear', part: 'bottom', name: '무지개 튜튜', desc: '빙글 돌면 무지개가 퍼지는 튜튜.', price: 40, unique: true, tone: '#ff8fb8' },
  { id: 'w_drag_wig', cat: 'wear', part: 'head', name: '핑크 드랙 가발', desc: '천장까지 닿을 듯한 거대한 핑크 머리.', price: 70, unique: true, tone: '#ff6fb5' },
  { id: 'w_tiara', cat: 'wear', part: 'head', name: '무지개 티아라', desc: '여섯 빛깔 보석이 박힌 티아라.', price: 60, unique: true, tone: '#f5c518' },
  { id: 'w_rainbow_glass', cat: 'wear', part: 'eyes', name: '무지개 하트 선글라스', desc: '세상이 무지개로 보이는 하트 선글라스.', price: 40, unique: true, tone: '#ff6b6b' },
  { id: 'w_platform', cat: 'wear', part: 'shoes', name: '무지개 플랫폼 힐', desc: '굽이 무지개로 쌓인 플랫폼 힐.', price: 50, unique: true, tone: '#b28dff' },
  { id: 'w_pride_flag', cat: 'wear', part: 'hand', name: '프라이드 깃발', desc: '펄럭펄럭 무지개 깃발.', price: 30, unique: true, tone: '#ff6b6b' },
  { id: 'w_discoball', cat: 'wear', part: 'hand', name: '디스코볼', desc: '손에 든 작은 미러볼. 어디서든 파티.', price: 40, unique: true, tone: '#c9cfe0' },
  { id: 'w_rainbow_cape', cat: 'wear', part: 'back', name: '무지개 망토', desc: '휘날리는 무지개 망토.', price: 70, unique: true, tone: '#6ec6ff' },
  // 아기 옷(2026-12-08) — 입양한 햄찌 전용(baby). 메인 햄찌 옷장과 따로 저장된다(<유저>.babyOutfit, 입양 햄찌 모두 같이 입음).
  { id: 'w_pacifier', cat: 'wear', part: 'face', baby: true, name: '쪽쪽이', desc: '아기 햄찌 전용. 쪽쪽 물고 있는 공갈젖꼭지.', price: 20, unique: true, tone: '#7fc8f8' },
  { id: 'w_bib', cat: 'wear', part: 'top', baby: true, name: '턱받이', desc: '아기 햄찌 전용. 분유 흘려도 괜찮아요.', price: 20, unique: true, tone: '#ffffff' },
  { id: 'w_babyhat', cat: 'wear', part: 'head', baby: true, name: '아기 모자', desc: '아기 햄찌 전용. 귀가 쏙 들어가는 보닛.', price: 30, unique: true, tone: '#ffd6e7' },
  { id: 'w_onesie', cat: 'wear', part: 'suit', baby: true, name: '우주복', desc: '아기 햄찌 전용. 단추 달린 노란 우주복.', price: 40, unique: true, tone: '#ffe58a' },
  { id: 'w_rattle', cat: 'wear', part: 'hand', baby: true, name: '딸랑이', desc: '아기 햄찌 전용. 흔들면 딸랑딸랑.', price: 20, unique: true, tone: '#ff8fb8' },
  // 아기 용품(2026-12-08) — 젖병이 있으면 마을에서 하루 1번 분유를 줘서 성장 점수 +1
  { id: 'baby_bottle', cat: 'family', name: '젖병', desc: '아기 햄찌에게 하루 1번 분유를 줄 수 있어요(성장 점수 +1, 두 배로 빨리 커요).', price: 40, unique: true },
  { id: 'family_frame', cat: 'object', name: '가족 액자', desc: '엄마·아빠·아기 햄찌 얼굴이 쏙. 누르면 우리 가계도를 볼 수 있어요.', price: 60, unique: true, slot: true },
  { id: 'cradle', cat: 'object', name: '요람', desc: '아기 햄찌가 들어가 새근새근 자요.', price: 80, unique: true, slot: true },
  { id: 'mobile', cat: 'object', name: '모빌', desc: '요람 위에서 빙글빙글 도는 모빌(요람이 있어야 보여요).', price: 40, unique: true, slot: true },
  { id: 'stroller', cat: 'object', name: '유모차', desc: '햄찌가 올라타 꾸벅꾸벅 쉬어요.', price: 100, unique: true, slot: true },
  { id: 'playmat', cat: 'object', name: '놀이매트', desc: '말랑한 매트에서 데굴데굴.', price: 50, unique: true, slot: true },
  { id: 'changer', cat: 'object', name: '기저귀 갈이대', desc: '기저귀와 파우더가 놓인 갈이대.', price: 60, unique: true, slot: true },
  { id: 'cleaner', cat: 'family', name: '청소부 햄찌', desc: '6시간에 똥 1개씩 쓸어 줘요(햄찌 1마리분). 햄찌 수만큼 둘 수 있어요.', unique: false },
  { id: 'ticket', cat: 'family', name: '입양권', desc: '아기 햄찌를 가족으로 맞아요. 이름을 지어 주면 성별은 랜덤! 매일 들어오면(젖병이 있으면 분유까지) 무럭무럭 자라요.', unique: false },
  // 정원 화분(2026-12-09) — 상점에서 안 판다(gardenOnly). 정원에서 꽃을 수확할 때 코인 대신 화분을 고르면 생긴다. 꽃마다 하나
  ...POT_SEEDS.map((s) => ({ id: `pot_${s}`, cat: 'object', name: `${seedOf(s)?.name ?? s} 화분`, desc: `${seedOf(s)?.emoji ?? '🌸'} 정원에서 직접 키운 ${seedOf(s)?.name ?? '꽃'}. 햄찌가 가끔 꽃 향기를 맡으러 와요.`, price: 0, unique: true, slot: true, gardenOnly: true })),
  // 미션 보상(2026-12-14, lib/missions.js) — 상점에서 안 판다(missionOnly). 미션을 깨면 ownedItems에 들어온다
  { id: 'w_m_clock', cat: 'wear', part: 'head', name: '알람 시계 모자', desc: '따르릉! 7일 동안 한 번도 안 늦은 햄찌의 시계 모자.', price: 0, unique: true, tone: '#e8504a', missionOnly: true },
  { id: 'w_m_moonpj', cat: 'wear', part: 'suit', name: '달빛 파자마', desc: '달과 별이 수놓인 남색 파자마. 한 달 개근 기념.', price: 0, unique: true, tone: '#2f3f8f', missionOnly: true },
  { id: 'w_m_meteor', cat: 'wear', part: 'back', name: '별똥별 망토', desc: '밤하늘을 가르는 별똥별 꼬리가 달린 망토.', price: 0, unique: true, tone: '#3b2a7a', missionOnly: true },
  { id: 'w_m_starcrown', cat: 'wear', part: 'head', name: '영원의 별 왕관', desc: '1년 내내 함께한 햄찌에게만 빛나는 별의 왕관.', price: 0, unique: true, tone: '#ffd84d', missionOnly: true },
  { id: 'w_m_carrothat', cat: 'wear', part: 'head', name: '당근 모자', desc: '머리 위에 쏙, 잎사귀 달린 당근 모자.', price: 0, unique: true, tone: '#f08a2c', missionOnly: true },
  { id: 'w_m_bunny', cat: 'wear', part: 'head', name: '토끼 모자', desc: '당근 좋아하는 토끼 귀가 쫑긋.', price: 0, unique: true, tone: '#f7f2ee', missionOnly: true },
  { id: 'w_m_carrotsuit', cat: 'wear', part: 'suit', name: '당근 옷', desc: '통째로 당근이 된 햄찌. 잎사귀 모자까지.', price: 0, unique: true, tone: '#f08a2c', missionOnly: true },
  { id: 'w_m_goldstraw', cat: 'wear', part: 'head', name: '황금 밀짚모자', desc: '200번 수확한 농부만 쓰는 황금빛 밀짚모자.', price: 0, unique: true, tone: '#f2c230', missionOnly: true },
  { id: 'w_m_harvestcrown', cat: 'wear', part: 'head', name: '풍년의 왕관', desc: '황금 이삭과 채소로 엮은 풍년의 왕관.', price: 0, unique: true, tone: '#f5c518', missionOnly: true },
  { id: 'w_m_sprout', cat: 'wear', part: 'head', name: '새싹 머리띠', desc: '머리에서 새싹이 쏙 돋았어요.', price: 0, unique: true, tone: '#6cc24a', missionOnly: true },
  { id: 'w_m_petal', cat: 'wear', part: 'suit', name: '꽃잎 드레스', desc: '꽃잎을 겹겹이 두른 분홍 드레스.', price: 0, unique: true, tone: '#f7a8c8', missionOnly: true },
  { id: 'w_m_butterfly', cat: 'wear', part: 'back', name: '나비 날개', desc: '팔랑팔랑 무지갯빛 나비 날개.', price: 0, unique: true, tone: '#8ad1ff', missionOnly: true },
  { id: 'w_m_chick', cat: 'wear', part: 'head', name: '병아리 모자', desc: '삐약! 머리 위에 병아리가 앉았어요.', price: 0, unique: true, tone: '#ffd84d', missionOnly: true },
  { id: 'w_m_cow', cat: 'wear', part: 'suit', name: '젖소 옷', desc: '얼룩덜룩 젖소 무늬 옷과 방울.', price: 0, unique: true, tone: '#f5f5f5', missionOnly: true },
  { id: 'w_m_fleece', cat: 'wear', part: 'back', name: '황금 양털 망토', desc: '복슬복슬 황금 양털로 짠 망토.', price: 0, unique: true, tone: '#f2c230', missionOnly: true },
  { id: 'w_m_chef', cat: 'wear', part: 'head', name: '요리사 모자', desc: '높이 솟은 하얀 요리사 모자.', price: 0, unique: true, tone: '#ffffff', missionOnly: true },
  { id: 'w_m_apron', cat: 'wear', part: 'top', name: '셰프 앞치마', desc: '소스 자국이 훈장인 빨간 체크 앞치마.', price: 0, unique: true, tone: '#d9534f', missionOnly: true },
  { id: 'w_m_ladle', cat: 'wear', part: 'hand', name: '황금 국자', desc: '어떤 요리든 맛있어지는 황금 국자.', price: 0, unique: true, tone: '#f5c518', missionOnly: true },
  { id: 'w_m_hardhat', cat: 'wear', part: 'head', name: '공사 안전모', desc: '땅 넓히기 첫 삽! 노란 안전모.', price: 0, unique: true, tone: '#f5c518', missionOnly: true },
  { id: 'w_m_hammer', cat: 'wear', part: 'hand', name: '뚝딱 망치', desc: '뭐든 뚝딱 짓는 큼직한 망치.', price: 0, unique: true, tone: '#9c6a3c', missionOnly: true },
  { id: 'w_m_goldboots', cat: 'wear', part: 'shoes', name: '황금 장화', desc: '농장을 다 넓힌 햄찌의 번쩍이는 장화.', price: 0, unique: true, tone: '#f2c230', missionOnly: true },
  { id: 'w_m_detective', cat: 'wear', part: 'head', name: '탐정 모자', desc: '체크무늬 탐정 모자. 수상한 냄새가 나요.', price: 0, unique: true, tone: '#a07a4e', missionOnly: true },
  { id: 'w_m_magnifier', cat: 'wear', part: 'hand', name: '돋보기', desc: '숨은 비밀도 크게 보이는 돋보기.', price: 0, unique: true, tone: '#8fd3ff', missionOnly: true },
  { id: 'w_m_wizard', cat: 'wear', part: 'suit', name: '마법사 로브', desc: '별이 반짝이는 보라 마법사 로브.', price: 0, unique: true, tone: '#6a3fc4', missionOnly: true },
  { id: 'w_m_ghost', cat: 'wear', part: 'back', name: '비밀의 유령 망토', desc: '모든 비밀을 찾은 햄찌만 두를 수 있는 투명한 유령 망토.', price: 0, unique: true, tone: '#cfe8ff', missionOnly: true },
  // 미션 보상 2차(2026-12-14): 미니홈피·커플
  { id: 'w_m_quill', cat: 'wear', part: 'hand', name: '깃털 펜', desc: '일촌평을 쓰는 하얀 깃털 펜.', price: 0, unique: true, tone: '#ffffff', missionOnly: true },
  { id: 'w_m_postcap', cat: 'wear', part: 'head', name: '우체부 모자', desc: '마음을 배달하는 우체부 모자.', price: 0, unique: true, tone: '#2c4f94', missionOnly: true },
  { id: 'w_m_letterwings', cat: 'wear', part: 'back', name: '편지 날개', desc: '하트로 봉한 편지들이 날개가 됐어요.', price: 0, unique: true, tone: '#ffffff', missionOnly: true },
  { id: 'w_m_envelope', cat: 'wear', part: 'hand', name: '하트 편지', desc: '하트 스티커를 붙인 편지 한 통.', price: 0, unique: true, tone: '#ffffff', missionOnly: true },
  { id: 'w_m_postman', cat: 'wear', part: 'suit', name: '우체부 옷', desc: '금단추가 반짝이는 남색 우체부 옷.', price: 0, unique: true, tone: '#2c4f94', missionOnly: true },
  { id: 'w_m_cupid', cat: 'wear', part: 'hand', name: '큐피드 활', desc: '쏘면 사랑에 빠지는 황금 활과 하트 화살.', price: 0, unique: true, tone: '#f5c518', missionOnly: true },
  { id: 'w_m_mailbox', cat: 'wear', part: 'head', name: '하트 우체통 모자', desc: '편지가 넘쳐 하트가 퐁퐁 솟는 빨간 우체통.', price: 0, unique: true, tone: '#e8384f', missionOnly: true },
  { id: 'w_m_camera', cat: 'wear', part: 'hand', name: '카메라', desc: '추억을 찰칵 담는 카메라.', price: 0, unique: true, tone: '#3a3a40', missionOnly: true },
  { id: 'w_m_filmglass', cat: 'wear', part: 'eyes', name: '필름 안경', desc: '필름 구멍이 뚫린 네모 안경.', price: 0, unique: true, tone: '#2b2b2b', missionOnly: true },
  { id: 'w_m_polaroid', cat: 'wear', part: 'back', name: '폴라로이드 날개', desc: '함께 찍은 사진들이 날개처럼 펼쳐져요.', price: 0, unique: true, tone: '#ffffff', missionOnly: true },
  { id: 'w_m_aurora', cat: 'wear', part: 'back', name: '추억의 오로라', desc: '백 장의 추억이 빛이 되어 흐르는 오로라 망토.', price: 0, unique: true, tone: '#7f9cf5', missionOnly: true },
  { id: 'w_m_diary', cat: 'wear', part: 'hand', name: '하트 다이어리', desc: '우리 일정을 적는 분홍 다이어리.', price: 0, unique: true, tone: '#f26b9a', missionOnly: true },
  { id: 'w_m_ddayband', cat: 'wear', part: 'head', name: '디데이 머리띠', desc: '달력 한 장과 하트가 달린 머리띠.', price: 0, unique: true, tone: '#f26b9a', missionOnly: true },
  { id: 'w_m_constellation', cat: 'wear', part: 'back', name: '별자리 망토', desc: '함께한 날들이 별자리로 이어진 망토.', price: 0, unique: true, tone: '#1f2a5c', missionOnly: true },
  { id: 'w_m_heartpin', cat: 'wear', part: 'head', name: '하트 핀', desc: '같은 날 같이 들어온 기념 하트 핀.', price: 0, unique: true, tone: '#ff5c8a', missionOnly: true },
  { id: 'w_m_coupletee', cat: 'wear', part: 'top', name: '커플 티', desc: '가슴에 하트가 콕, 하얀 커플 티.', price: 0, unique: true, tone: '#ffffff', missionOnly: true },
  { id: 'w_m_heartwings', cat: 'wear', part: 'back', name: '하트 날개', desc: '둘이 함께라 날 수 있는 하트 날개.', price: 0, unique: true, tone: '#ff6b9d', missionOnly: true },
  { id: 'w_m_veil', cat: 'wear', part: 'head', name: '웨딩 베일', desc: '백 번을 함께한 둘에게 내려오는 레이스 베일.', price: 0, unique: true, tone: '#f6f8ff', missionOnly: true },
  { id: 'w_m_giftbox', cat: 'wear', part: 'head', name: '선물 상자 모자', desc: '리본 묶은 선물 상자를 머리에 쏙.', price: 0, unique: true, tone: '#7fd3c0', missionOnly: true },
  { id: 'w_m_ribbondress', cat: 'wear', part: 'suit', name: '리본 드레스', desc: '가슴에 큰 리본이 달린 분홍 드레스.', price: 0, unique: true, tone: '#ffc2d6', missionOnly: true },
];
export const SHOP_TABS = [{ id: 'wear', label: '드레스룸' }, { id: 'seed', label: '씨앗' }, { id: 'home', label: '집·바퀴·침대' }, { id: 'object', label: '물건' }, { id: 'wall', label: '벽지' }, { id: 'floor', label: '바닥' }, { id: 'door', label: '문' }, { id: 'bg', label: '배경' }, { id: 'hp', label: '홈피 스킨' }, { id: 'family', label: '가족' }];
export const itemOf = (id) => SHOP_ITEMS.find((i) => i.id === id);
// ── 햄찌 옷장(2026-12-08) — <유저>.outfit = { head?, eyes?, top?, bottom?, suit?, shoes?, hand?, back? } (부위마다 아이템 id 하나). 컨셉복(suit)은 상의·하의 대신 입는다.
export const WEAR_PARTS = ['head', 'eyes', 'face', 'top', 'bottom', 'suit', 'shoes', 'hand', 'back'];
export const WEAR_PART_LABEL = { head: '모자·가발', eyes: '안경', face: '얼굴', top: '상의', bottom: '하의', suit: '컨셉복', shoes: '신발', hand: '소품', back: '등' };
const wearItem = (id) => { const it = itemOf(id); return it?.cat === 'wear' ? it : null; };
// 입기(순수, 소유와 무관 — 드레스룸 미리보기에도 쓴다). 같은 부위는 바꿔 입고, 컨셉복 ↔ 상의·하의는 서로 벗긴다.
export function putOn(outfit, id) {
  const it = wearItem(id); if (!it) return { ...(outfit ?? {}) };
  const o = { ...(outfit ?? {}), [it.part]: id };
  if (it.part === 'suit') { delete o.top; delete o.bottom; }
  if (it.part === 'top' || it.part === 'bottom') delete o.suit;
  return o;
}
export function takeOff(outfit, id) { const o = { ...(outfit ?? {}) }; for (const p of WEAR_PARTS) if (o[p] === id) delete o[p]; return o; }
// 정리(모르는 id·부위가 안 맞는 것·컨셉복과 겹친 상의/하의 제거). owned를 주면 산 것만 남긴다.
// baby = true면 아기 옷만, false면 아기 옷을 뺀 나머지만(메인 햄찌 옷장과 아기 옷장은 따로).
export function cleanOutfit(outfit, owned = null, baby = false) {
  const src = outfit && typeof outfit === 'object' ? outfit : {}, out = {};
  for (const p of WEAR_PARTS) { const it = wearItem(src[p]); if (it && it.part === p && !!it.baby === baby && (!owned || owned.includes(it.id))) out[p] = it.id; }
  if (out.suit) { delete out.top; delete out.bottom; }
  return out;
}
export const outfitOf = (u) => cleanOutfit(u?.outfit, ownedOf(u));
export const babyOutfitOf = (u) => cleanOutfit(u?.babyOutfit, ownedOf(u), true);
export const outfitKey = (o) => WEAR_PARTS.map((p) => o?.[p] ?? '').join(',');
// 저장할 옷 판정(순수): 산 것만 입을 수 있다. → { ok, outfit? }
export function planWear(u, outfit, baby = false) {
  const owned = ownedOf(u), want = cleanOutfit(outfit, null, baby);
  if (Object.values(want).some((id) => !owned.includes(id))) return { ok: false, error: 'notOwned' };
  return { ok: true, outfit: want };
}
// 지금 팔고 있나 — retired(상점 정리로 판매 종료, 이미 산 것은 그대로 쓰고 상점에도 '가진 것'으로 보인다) · month(그 달(KST)에만 판매) · season(계절 이벤트 기간에만 판매, lib/seasonEvent.js)
export const onSale = (it, now = Date.now()) => !!it && !it.retired && !it.dexOnly && !it.gardenOnly && !it.missionOnly && !it.escapeOnly && !it.builtin && (!it.month || kstYmd(now).m === it.month) && (!it.season || inSeason(it.season, now));
// 상점 목록: 파는 것 + 이미 가진 것(판매가 끝났어도 놓기/치우기·적용은 해야 하니까)
export const SKIN_OF = ['house', 'wheel', 'bed'];   // 모양을 바꿀 수 있는 물건
const skinCatOf = (i) => (i.cat === 'skin' ? i.of : SKIN_OF.includes(i.id) ? i.id : null);
// 상점 탭 목록. 'home' = 집·쳇바퀴·침대(기본 물건 + 모양), 'object'에서는 이 셋을 뺀다.
export const shopItemsFor = (cat, owned = [], now = Date.now()) => SHOP_ITEMS.filter((i) => !i.builtin && (cat === 'home' ? !!skinCatOf(i) : cat === 'object' ? i.cat === 'object' && !SKIN_OF.includes(i.id) : i.cat === cat) && (onSale(i, now) || owned.includes(i.id)));
// 지금 그 물건의 모양 id(기본이면 물건 id 그대로). 산 모양만.
export const skinOf = (look, base) => look?.skin?.[base] ?? base;

// 마을 모양: 벽지·바닥·문·배경은 종류마다 하나만, 물건은 산 것 중 "치워 둔 것"(off)만 빼고 전부 놓인다.
// 기본(공짜)은 낡은 벽지·마루·문(worn)과 낮 하늘(day). 2026-12-07 전의 기본 바닥 'sawdust'는 이제 산 게 아니라서 낡은 마루로 보인다(톱밥은 floor_sawdust로 판다).
export const LOOK_KINDS = ['wall', 'floor', 'door', 'bg', 'hp'];
export const DEFAULT_LOOK = { wall: 'worn', floor: 'worn', door: 'worn', bg: 'day', hp: 'basic' };
export const DEFAULT_FLOOR = DEFAULT_LOOK.floor, DEFAULT_BG = DEFAULT_LOOK.bg;
// 액자 사진 주소: https만, 너무 긴 값은 버린다
export const photoOk = (u) => typeof u === 'string' && u.startsWith('https://') && u.length < 2000;
export const villageOf = (u) => {
  const v = u?.village ?? {}, owned = ownedOf(u), out = {};
  for (const k of LOOK_KINDS) out[k] = v[k] === DEFAULT_LOOK[k] || (owned.includes(v[k]) && itemOf(v[k])?.cat === k) ? v[k] : DEFAULT_LOOK[k];
  const skin = {};
  for (const b of SKIN_OF) { const id = v.skin?.[b]; if (id && id !== b && owned.includes(id) && itemOf(id)?.of === b) skin[b] = id; }
  return { ...out, skin, off: Array.isArray(v.off) ? v.off.filter((id) => itemOf(id)?.slot) : [], pos: cleanPos(v.pos), photo: photoOk(v.photo) ? v.photo : null, frameSide: v.frameSide === 'r' ? 'r' : 'l', room2: v.room2 === true };
};
// ── 두 번째 방(2026-12-08) ── 상점의 '???'(황금열쇠, gold_key)를 사서 미니룸 문을 누르면 열쇠가 사라지고 두 번째 방이 열린다(village.room2 = true, 그 뒤로 문은 늘 열려 있다).
export const KEY_ID = 'gold_key';
export function planOpenRoom(u) {
  if (!u) return { ok: false, error: 'nodata' };
  if (villageOf(u).room2) return { ok: true, already: true };
  const owned = ownedOf(u);
  if (!owned.includes(KEY_ID)) return { ok: false, error: 'nokey' };
  return { ok: true, ownedItems: owned.filter((x) => x !== KEY_ID) };
}
export async function openRoom(db, docRef, user) {
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(docRef);
    const u = snap.exists() ? snap.data()?.[user] : null;
    const p = planOpenRoom(u);
    if (!p.ok || p.already) return p;
    tx.update(docRef, { [`${user}.ownedItems`]: p.ownedItems, [`${user}.village.room2`]: true });
    return { ok: true, ownedItems: p.ownedItems };
  });
}
// 액자를 거는 벽: 'l' 왼쪽(기본, 크게) · 'r' 오른쪽(창문 옆 — 창이 조금 좁아진다)
export const planFrameSide = (u, side) => (ownedOf(u).includes('frame') && (side === 'l' || side === 'r') ? { ok: true, village: { ...villageOf(u), frameSide: side } } : { ok: false });

// ── 예전 창밖 풍경 환불(2026-12-08) ── 노을·밤하늘·숲·별빛을 상점에서 없애면서, 산 사람에게 그때 낸 값(2026-12-01 가격)을 돌려준다.
// 트랜잭션 안에서 ownedItems에서 빼면서 코인을 더하므로 두 번 돌려주는 일이 없다. 적용 중이었으면 기본 하늘로. 기록은 <유저>.bgRefund.
export const OLD_BG_REFUND = { bg_sunset: 70, bg_night: 110, bg_forest: 150, bg_stars: 240 };
export function planBgRefund(u) {
  const owned = ownedOf(u), ids = owned.filter((id) => id in OLD_BG_REFUND);
  if (!ids.length) return { ok: false };
  const coins = ids.reduce((a, id) => a + OLD_BG_REFUND[id], 0);
  const v = u?.village && typeof u.village === 'object' ? u.village : {};
  const patch = { coins: coinsOf(u) + coins, ownedItems: owned.filter((id) => !(id in OLD_BG_REFUND)) };
  if (v.bg in OLD_BG_REFUND) patch.village = { ...v, bg: DEFAULT_LOOK.bg };
  return { ok: true, ids, coins, patch };
}
export async function refundOldBgs(db, docRef, user, now = Date.now()) {
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(docRef);
    const u = snap.exists() ? snap.data()?.[user] : null;
    if (!u) return { ok: false };
    const r = planBgRefund(u);
    if (!r.ok) return { ok: false };
    const log = Array.isArray(u.bgRefund) ? u.bgRefund : [];
    const upd = { [`${user}.bgRefund`]: [...log, { ids: r.ids, coins: r.coins, at: now }] };
    for (const [k, v] of Object.entries(r.patch)) upd[`${user}.${k}`] = v;
    tx.update(docRef, upd);
    return { ok: true, ids: r.ids, coins: r.coins, user: { coins: r.patch.coins, ownedItems: r.patch.ownedItems, village: r.patch.village ?? u.village ?? null } };
  });
}
// 마을에 놓인 물건 id들(산 것 중 치워 두지 않은 것, 칸이 있는 것만)
export const placedOf = (u) => { const off = villageOf(u).off; return ownedOf(u).filter((id) => itemOf(id)?.slot && (itemOf(id)?.builtin || !off.includes(id))); };
// 적용/해제 판정(순수). kind: 'wall' | 'floor' | 'door' | 'bg' | 'object'. 산 것만 가능. → { ok, village? }
export function planEquip(u, kind, id) {
  const v = villageOf(u), owned = ownedOf(u);
  if (LOOK_KINDS.includes(kind)) {
    if (id !== DEFAULT_LOOK[kind] && !(owned.includes(id) && itemOf(id)?.cat === kind)) return { ok: false };
    return { ok: true, village: { ...v, [kind]: id } };
  }
  if (kind === 'skin') {   // 모양 바꾸기: 기본 모양(물건 id) 또는 산 모양. 물건이 있어야 한다.
    const it = itemOf(id), base = it?.cat === 'skin' ? it.of : SKIN_OF.includes(id) ? id : null;
    if (!base || !owned.includes(base) || (id !== base && !owned.includes(id))) return { ok: false };
    const skin = { ...v.skin, [base]: id };   // 기본으로 돌릴 땐 키를 지우지 않고 base로(setDoc merge가 지운 키를 남겨 두므로)
    return { ok: true, village: { ...v, skin, off: v.off.filter((x) => x !== base) } };
  }
  if (kind === 'object') {
    if (!itemOf(id)?.slot || !owned.includes(id)) return { ok: false };
    return { ok: true, village: { ...v, off: v.off.includes(id) ? v.off.filter((x) => x !== id) : [...v.off, id] } };
  }
  return { ok: false };
}

// 배치 편집(칸 옮기기·좌우반전) 판정(순수) — change = { c?: 칸, f?: 0|1 }. 산 것 중 놓여 있는 물건만. → { ok, error?, village? }
export function planArrangeFor(u, id, change) {
  const v = villageOf(u), owned = ownedOf(u);
  const r = planArrangeRooms(gridItemsOf(owned, placedOf(u)), v.pos, v.room2, id, change);
  return r.ok ? { ok: true, village: { ...v, pos: r.pos } } : r;
}

export const ticketPrice = (petCount) => TICKET_PRICES[Math.min(petCount, TICKET_PRICES.length - 1)];
export const priceOf = (itemId, petCount, cleaners = 0) => (itemId === 'ticket' ? ticketPrice(petCount) : itemId === 'cleaner' ? cleanerPrice(cleaners) : SHOP_ITEMS.find((i) => i.id === itemId)?.price);

// 유저 데이터에서 읽는 값(필드가 없던 옛 데이터 호환)
export const coinsOf = (u) => Math.max(0, Math.floor(Number(u?.coins) || 0));
const BUILTIN = SHOP_ITEMS.filter((i) => i.builtin).map((i) => i.id);   // 누구나 처음부터 가진 물건(오락기)
export const ownedOf = (u) => { const a = Array.isArray(u?.ownedItems) ? u.ownedItems : []; return BUILTIN.every((id) => a.includes(id)) ? a : [...a, ...BUILTIN.filter((id) => !a.includes(id))]; };
// 진짜 햄찌 = id와 이름이 있는 것. 입양권(이름 필수)으로만 생기므로, 이름 없는 항목은 1.0.166~173의 구매 버그가 만든 가짜다 — 읽을 때 걸러낸다(개수·가격·그림 모두).
export const isRealPet = (p) => !!p && typeof p.id === 'string' && p.id !== '' && cleanPetName(p.name) !== '';
export const petsOf = (u) => (Array.isArray(u?.pets) ? u.pets.filter(isRealPet) : []);

// ── 입양 아기 햄찌 성장(2026-12-08) ──────────────────────────────────
// 입양권으로 온 햄찌는 아기(1단계)로 시작해 "성장 점수"가 쌓이면 자란다. 그 전에 입양한 햄찌(baby 표식 없음)는 예전처럼 메인 단계를 따른다(다 큰 것).
//  - 점수: 주인이 앱에 들어온 날마다 +1(growBabies, 하루 1번 — 달력 날짜가 아니라 "들어온 날"이라 안 오면 안 자란다), 젖병이 있으면 분유 주기로 하루 +1(feedBabies).
//  - 단계: 2단계 3점 · 3단계 7점 · 4단계 14점 · 5단계 28점. 메인 햄찌 단계를 넘지 않는다. 같은 단계 안에서도 0.65배 → 1배로 조금씩 커진다.
//  - 저장: pets[i].grow = { pts, day(마지막으로 방문 점수를 준 날), fed(마지막으로 분유 준 날) } — 주인 기기의 트랜잭션으로만 바뀐다(상대가 앱을 열어도 안 바뀜).
//  - 성별(gender): 입양할 때 랜덤으로 정해져 머리 위에 표시된다.
export const GENDERS = [
  { id: 'boy', label: '아들', emoji: '👦', color: '#4a9fe0' },
  { id: 'girl', label: '딸', emoji: '👧', color: '#f06aa0' },
  { id: 'gay', label: '게이', emoji: '🌈', color: '#8a5cf0', stripes: ['#e8384f', '#f59a2c', '#f5d63a', '#4caf50', '#3f8ef0', '#8a5cf0'] },
  { id: 'lesbian', label: '레즈', emoji: '🧡', color: '#d4508a', stripes: ['#d62e00', '#ff9a56', '#ffffff', '#d462a6', '#a40062'] },
  { id: 'trans', label: '트랜스젠더', emoji: '🩵', color: '#3aa9d6', stripes: ['#5bcefa', '#f5a9b8', '#ffffff', '#f5a9b8', '#5bcefa'] },
  { id: 'nonbinary', label: '논바이너리', emoji: '💛', color: '#9c59d1', stripes: ['#fcf434', '#ffffff', '#9c59d1', '#2c2c2c'] },
];
export const GROW_AT = [0, 0, 3, 7, 14, 28];   // 단계(인덱스) → 필요한 점수
export const GROW_FULL = GROW_AT[5];
export const randomGender = (rand = Math.random) => GENDERS[Math.min(GENDERS.length - 1, Math.max(0, Math.floor(rand() * GENDERS.length)))].id;
export const genderOf = (p) => GENDERS.find((g) => g.id === p?.gender) ?? null;
export const isBaby = (p) => p?.baby === true;
export const growOf = (p) => ({ pts: Math.max(0, Math.floor(Number(p?.grow?.pts) || 0)), day: typeof p?.grow?.day === 'string' ? p.grow.day : '', fed: typeof p?.grow?.fed === 'string' ? p.grow.fed : '' });
const stageForPts = (pts) => { let st = 1; for (let k = 2; k < GROW_AT.length; k++) if (pts >= GROW_AT[k]) st = k; return st; };
// 그 햄찌의 단계(0 알 ~ 5 전설). 메인이 알이면 알, 아기 햄찌는 점수 단계와 메인 단계 중 낮은 쪽.
export const petStageOf = (p, mainStage) => (!isBaby(p) || mainStage <= 0 ? mainStage : Math.min(mainStage, stageForPts(growOf(p).pts)));
// 그림 크기 배율(0.65 → 1)
export const petScaleOf = (p) => (isBaby(p) ? Math.round((0.65 + 0.35 * Math.min(1, growOf(p).pts / GROW_FULL)) * 100) / 100 : 1);
// 다음 단계까지 필요한 점수(다 컸으면 null)
export const nextGrowOf = (p) => { const pts = growOf(p).pts; const nx = GROW_AT.slice(2).find((v) => v > pts); return nx == null ? null : nx - pts; };
const mapBabies = (u, fn) => { let n = 0; const pets = (Array.isArray(u?.pets) ? u.pets : []).map((p) => { if (!isRealPet(p) || !isBaby(p)) return p; const q = fn(p, growOf(p)); if (q) n++; return q ?? p; }); return { n, pets }; };
// 하루 첫 방문 점수(순수) — 오늘 아직 안 받은 아기만 +1
export const planGrow = (u, today) => mapBabies(u, (p, g) => (g.day === today || g.pts >= GROW_FULL ? null : { ...p, grow: { ...g, pts: g.pts + 1, day: today } }));
// 분유 주기(순수) — 젖병이 있어야 하고, 오늘 아직 안 먹은·다 크지 않은 아기만 +1
export const babiesToFeed = (u, today) => (ownedOf(u).includes('baby_bottle') ? petsOf(u).filter((p) => isBaby(p) && growOf(p).fed !== today && growOf(p).pts < GROW_FULL).length : 0);
export function planFeedBabies(u, today) {
  if (!ownedOf(u).includes('baby_bottle')) return { ok: false, error: 'bottle' };
  const r = mapBabies(u, (p, g) => (g.fed === today || g.pts >= GROW_FULL ? null : { ...p, grow: { ...g, pts: g.pts + 1, fed: today } }));
  return r.n ? { ok: true, n: r.n, pets: r.pets } : { ok: false, error: 'done' };
}
// 트랜잭션: 주인 기기에서만 부른다(내 문서의 pets만 다시 쓴다 — 코인·소유품은 안 건드림)
async function babyTx(db, docRef, user, plan) {
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(docRef);
    const u = snap.exists() ? snap.data()?.[user] : null;
    if (!u) return { ok: false, error: 'nodata' };
    const r = plan(u);
    if (!r.ok) return { ok: false, error: r.error, pets: petsOf(u) };
    tx.update(docRef, { [`${user}.pets`]: r.pets });
    return { ok: true, n: r.n, pets: r.pets.filter(isRealPet) };
  });
}
export const growBabies = (db, docRef, user, today) => babyTx(db, docRef, user, (u) => { const r = planGrow(u, today); return r.n ? { ok: true, ...r } : { ok: false, error: 'done' }; });
export const feedBabies = (db, docRef, user, today) => babyTx(db, docRef, user, (u) => planFeedBabies(u, today));

export const cleanPetName = (s) => Array.from(String(s ?? '').replace(/\s+/g, ' ').trim()).slice(0, PET_NAME_MAX).join('');

// 가짜(이름 없는) 햄찌 정리 — 트랜잭션으로 그 유저의 pets만 다시 쓰고, 지운 값은 <유저>.petsRemoved에 남긴다(되돌릴 수 있게). 코인·소유품·그 밖의 필드는 건드리지 않는다.
export async function purgeNamelessPets(db, docRef, user) {
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(docRef);
    const u = snap.exists() ? snap.data()?.[user] : null;
    if (!u || !Array.isArray(u.pets)) return { ok: true, removed: [] };
    const keep = u.pets.filter(isRealPet), removed = u.pets.filter((p) => !isRealPet(p));
    if (!removed.length) return { ok: true, removed: [] };
    const log = Array.isArray(u.petsRemoved) ? u.petsRemoved : [];
    tx.update(docRef, { [`${user}.pets`]: keep, [`${user}.petsRemoved`]: [...log, ...removed.map((p) => ({ ...(p && typeof p === 'object' ? p : { raw: String(p) }), removedAt: Date.now(), why: 'nameless-pet-bug-1.0.166' }))] });
    return { ok: true, removed, pets: keep };
  });
}

// 순수 판정: 이 상태에서 이 구매가 가능한가? → { ok, error?, price, patch? }  (트랜잭션 안에서 서버 값으로 다시 부른다)
export function planPurchase(u, itemId, name, today, now = Date.now(), rand = Math.random) {
  const item = SHOP_ITEMS.find((i) => i.id === itemId);
  if (!item) return { ok: false, error: 'unknown' };
  const coins = coinsOf(u), owned = ownedOf(u), pets = petsOf(u), cleaners = cleanersOf(u);
  const adopted = pets.filter((p) => !p.born).length;   // 입양권 가격·상한은 입양한 햄찌만 센다(태어난 아기는 따로 BREED.maxBorn)
  const price = priceOf(itemId, adopted, cleaners);
  if (u?.isDead) return { ok: false, error: 'dead', price };
  if (item.unique && owned.includes(itemId)) return { ok: false, error: 'owned', price };
  if (!onSale(item, now)) return { ok: false, error: item.retired ? 'retired' : 'season', price };
  if (itemId === 'ticket') {
    if (adopted >= MAX_EXTRA_PETS) return { ok: false, error: 'full', price };
    if (!cleanPetName(name)) return { ok: false, error: 'name', price };
  }
  if (itemId === 'cleaner' && cleaners >= hamsterCountOf(u)) return { ok: false, error: 'cleanerFull', price };
  if (itemId === KEY_ID && villageOf(u).room2) return { ok: false, error: 'owned', price };   // 이미 방을 열었으면 다시 살 일이 없다
  if (coins < price) return { ok: false, error: 'coins', price };
  const patch = { coins: coins - price };
  if (item.unique) patch.ownedItems = [...owned, itemId];
  if (item.cat === 'skin') {   // 모양을 사면: 물건이 없으면 같이 생기고, 바로 이 모양으로(치워 둔 상태였으면 다시 놓는다)
    if (!owned.includes(item.of)) patch.ownedItems = [...patch.ownedItems, item.of];
    const v = villageOf(u);
    patch.village = { ...v, skin: { ...v.skin, [item.of]: itemId }, off: v.off.filter((x) => x !== item.of) };
  }
  if (itemId === 'cleaner') {
    patch.cleaners = cleaners + 1;
    if (!owned.includes('cleaner')) patch.ownedItems = [...owned, 'cleaner'];
  }
  // 햄찌·청소부 수가 바뀌면 똥 계산 속도도 바뀐다 → 지금까지는 옛 수로 확정해 두고, 새 수는 지금부터만 적용(과거로 거슬러 계산하지 않게)
  if (itemId === 'cleaner' || itemId === 'ticket') patch.villagePoop = userPoop(u, now);
  if (item.cat === 'wear') { if (item.baby) patch.babyOutfit = putOn(babyOutfitOf(u), itemId); else patch.outfit = putOn(outfitOf(u), itemId); }   // 옷은 사면 바로 입는다(아기 옷은 입양 햄찌들이)
  if (LOOK_KINDS.includes(item.cat)) patch.village = { ...villageOf(u), [item.cat]: itemId };   // 사면 바로 적용(되돌리기는 상점의 [적용])
  // ⚠️ 입양권(ticket)만 햄찌를 만든다. (1.0.166~: 위 if 사이에 줄이 끼면서 else가 floor/bg 쪽에 붙어, 물건·청소부를 사도 이름 없는 햄찌가 하나씩 생겼다)
  if (itemId === 'ticket') patch.pets = [...pets, { id: `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, name: cleanPetName(name), adoptedAt: today, baby: true, gender: randomGender(rand), grow: { pts: 0, day: today, fed: '' }, fur: randomFur(rand) }];   // 2026-12-08~: 아기로 와서 자란다
  return { ok: true, price, patch };
}

// 트랜잭션 구매: 서버의 최신 문서를 읽어 판정 → 코인 차감과 소유 기록을 한 번에 쓴다(둘 중 하나만 반영되는 일 없음).
// 반환: { ok, error?, user? }  user = 구매 후 그 유저의 coins/ownedItems/pets (화면 갱신용)
export async function purchaseItem(db, docRef, user, itemId, name, today) {
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(docRef);
    const u = snap.exists() ? snap.data()?.[user] : null;
    if (!u) return { ok: false, error: 'nodata' };
    const plan = planPurchase(u, itemId, name, today);
    const cur = { coins: coinsOf(u), ownedItems: ownedOf(u), pets: petsOf(u), village: u.village ?? null, outfit: u.outfit ?? null, babyOutfit: u.babyOutfit ?? null, cleaners: cleanersOf(u), villagePoop: u.villagePoop ?? null };
    if (!plan.ok) return { ok: false, error: plan.error, user: cur };
    const upd = {};
    for (const [k, v] of Object.entries(plan.patch)) upd[`${user}.${k}`] = v;
    tx.update(docRef, upd);
    return { ok: true, user: { ...cur, ...plan.patch } };
  });
}

// ── 아기 낳기(2026-12-08, 손님 햄찌와 같이 놀기의 "섹수하기") ──────────────────
// 메인 햄찌 둘(방 주인 + 놀러 온 손님)이 그 방 주인의 침대에서. 누른 사람 기준 하루 1번, 확률 5% + 실패할 때마다 1%p(성공하면 5%로 돌아감).
// 판정·횟수·아기 생성은 누르는 순간 한 트랜잭션(3초 연출은 결과를 보여 주기만). 아기는 누른 사람의 pets에 생기고(입양 아기와 같은 성장·성별),
// 이름은 임시 '아기' + naming:true → 이름 짓기 창에서 nameBaby. 태어난 아기는 입양 상한(2)과 따로 최대 BREED.maxBorn.
// 저장: <나>.breed = { day, fails, tries, born }  (MONEY_KEYS)
// 흔들기 부스트(2026-12-08): 3초 동안 흔든 횟수(폰의 기존 흔들기 감지기, 실측 최대 약 20회)를 20회에서 잘라 비례 가산 — 20회면 +5%p(회당 +0.25%p).
// 횟수는 폰이 세서 보내는 값이라 서버가 검증할 수 없다(둘만 쓰는 앱·코인 무관) → 0~20으로 자르기만 한다.
export const BREED = { base: 0.05, step: 0.01, maxBorn: 10, tempName: '아기', shakeMax: 20, shakeBonus: 0.05 };
export const cleanShakes = (n) => Math.max(0, Math.min(BREED.shakeMax, Math.floor(Number(n) || 0)));
export const shakeBonusOf = (n) => (cleanShakes(n) / BREED.shakeMax) * BREED.shakeBonus;
export const bornOf = (u) => petsOf(u).filter((p) => p.born === true);
const breedFails = (u) => Math.max(0, Math.floor(Number(u?.breed?.fails) || 0));
export const breedChanceOf = (u) => Math.min(1, BREED.base + BREED.step * breedFails(u));
export const breedTriedToday = (u, today) => u?.breed?.day === today;
export const namingPetOf = (u) => petsOf(u).find((p) => p.naming === true) ?? null;
export function planBreed(u, me, partner, today, now = Date.now(), rand = Math.random, shakes = 0, pu = null) {
  if (!u) return { ok: false, error: 'nodata' };
  if (u.isDead || (Number(u.health) || 0) <= 0) return { ok: false, error: 'dead' };
  if (!(Number(u.stage) > 0)) return { ok: false, error: 'egg' };
  if (!partner || partner === me) return { ok: false, error: 'who' };
  if (breedTriedToday(u, today)) return { ok: false, error: 'done' };
  if (bornOf(u).length >= BREED.maxBorn) return { ok: false, error: 'full' };
  const shk = cleanShakes(shakes);
  const chance = Math.min(1, breedChanceOf(u) + shakeBonusOf(shk)), roll = rand();
  const success = roll < chance;
  const prev = u.breed ?? {};
  const breed = { day: today, fails: success ? 0 : breedFails(u) + 1, tries: Math.max(0, Math.floor(Number(prev.tries) || 0)) + 1, born: Math.max(0, Math.floor(Number(prev.born) || 0)) + (success ? 1 : 0), shakes: shk };
  const patch = { breed };
  let baby = null;
  if (success) {
    baby = { id: `b${now.toString(36)}${Math.random().toString(36).slice(2, 6)}`, name: BREED.tempName, naming: true, born: true, parents: [me, partner], adoptedAt: today, baby: true, gender: randomGender(rand), grow: { pts: 0, day: today, fed: '' } };
    baby.fur = mixFur(parentFurOf(u), parentFurOf(pu), rand);   // 엄마·아빠 털색 섞기(hamsterFur.js)
    patch.pets = [...petsOf(u), baby];
    patch.villagePoop = userPoop(u, now);   // 햄찌 수가 바뀌기 전까지의 똥은 옛 수로 확정(입양권과 같은 이유)
  }
  return { ok: true, success, chance, baby, patch, shakes: shk };
}
export async function tryBreed(db, docRef, me, partner, today, now = Date.now(), rand = Math.random, shakes = 0) {
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(docRef);
    const u = snap.exists() ? snap.data()?.[me] : null;
    const p = planBreed(u, me, partner, today, now, rand, shakes, snap.exists() ? snap.data()?.[partner] ?? null : null);
    if (!p.ok) return p;
    const upd = {};
    for (const [k, v] of Object.entries(p.patch)) upd[`${me}.${k}`] = v;
    tx.update(docRef, upd);
    return { ok: true, success: p.success, chance: p.chance, shakes: p.shakes, baby: p.baby, breed: p.patch.breed, pets: p.patch.pets ?? petsOf(u), nextChance: breedChanceOf({ breed: p.patch.breed }) };
  });
}
export function planNameBaby(u, petId, name) {
  const nm = cleanPetName(name);
  if (!nm) return { ok: false, error: 'name' };
  const pets = petsOf(u);
  if (!pets.some((p) => p.id === petId && p.naming === true)) return { ok: false, error: 'gone' };
  return { ok: true, pets: pets.map((p) => (p.id === petId ? { ...p, name: nm, naming: false } : p)) };
}
export async function nameBaby(db, docRef, me, petId, name) {
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(docRef);
    const u = snap.exists() ? snap.data()?.[me] : null;
    const p = planNameBaby(u, petId, name);
    if (!p.ok) return p;
    tx.update(docRef, { [`${me}.pets`]: p.pets });
    return p;
  });
}

// ── 마을 똥 v2(2026-12-03): 방치 패널티 + 청소부 처리량 ──────────────────
// "그냥은 없다" — 똥을 오래 두면 진화가 느려지고(XP 획득률↓), 청소부를 사면 그걸 막아 준다.
//  - 똥 하나하나의 생성 시각(ts)을 저장한다. 12시간(DIRTY_HOURS) 넘게 남은 똥 = "오염".
//  - 패널티 = XP 획득률 감소: 오염 1개당 −10%, 최대 −50%. XP를 "깎지" 않고 XP를 얻는 순간에 계수를 곱한다(xpMultOf)
//    → 같은 상태를 몇 번 읽어도·상대가 앱을 열어도 깎이는 일이 구조적으로 없다(1.0.174 응가 중복 감점 같은 일이 생길 자리가 없음). 치우면 그 즉시 원래대로.
//  - 생성: 햄찌(메인+입양) N마리면 6시간에 N개(간격 6h/N). 청소부는 햄찌 수에 안 들어간다(자기 일을 자기가 만들지 않게).
//  - 청소: 청소부 M마리면 6시간에 M개(간격 6h/M), 가장 오래된 똥부터. 똥이 없을 때의 청소 차례는 그냥 지나간다(쌓아 두지 않음).
//    → M = N이면 새 똥은 6시간 안에 치워져 오염이 안 생기고, M < N이면 쌓인다. 마을을 안 보는 동안에도 같은 규칙으로 계산(simulatePoop).
//  - 상한 = 2N+1(3/5/7). 손을 놓으면 정상 상태의 오염 수 ≈ 2(N−M)+1 → 모자란 청소부 1마리 = −30%, 2마리 이상 = −50%(상세는 CLAUDE.md).
//  - 손으로 치우면 하나에 코인 +1(하루 3코인까지). 청소부가 치운 건 보상 없음(방치 수익 방지).
export const POOP_HOURS_PER_HAMSTER = 6;
export const CLEAN_HOURS_PER_CLEANER = 6;            // 청소부 1마리 = 햄찌 1마리분
export const DIRTY_HOURS = 12;
export const DIRTY_XP_STEP = 0.1, DIRTY_XP_MAX = 0.5;
export const POOP_COIN = 1, POOP_COIN_DAY = 3;
export const CLEANER_PRICES = [70, 110, 150];        // 1·2·3번째 청소부(하루 약 20코인 → 3~4일 · 5~6일 · 7~8일)
// 옛 저장값 {n, at}에는 생성 시각이 없다 → 새 규칙 시작 시각에 생긴 것으로 보고, 그 전 시간은 셈하지 않는다(배포 직후 갑자기 오염되지 않게).
export const POOP_V2_EPOCH = Date.parse('2026-12-04T00:00:00+09:00');
const H_MS = 3600000;
const SIM_MAX_MS = 60 * 24 * H_MS;                   // 이보다 오래 비운 구간은 잘라서 계산(그 전에 이미 상한/정상 상태)
export const DIRTY_MS = DIRTY_HOURS * H_MS;
export const poopCap = (hamsters) => 2 * Math.max(1, hamsters) + 1;
export const poopIntervalMs = (hamsters) => (POOP_HOURS_PER_HAMSTER * H_MS) / Math.max(1, hamsters);
export const cleanIntervalMs = (cleaners) => (cleaners > 0 ? (CLEAN_HOURS_PER_CLEANER * H_MS) / cleaners : Infinity);
export const hamsterCountOf = (u) => 1 + petsOf(u).length;
// 청소부 수: 예전(1마리만 살 수 있던 때)엔 ownedItems의 'cleaner'로만 기록됐다
export const cleanersOf = (u) => Math.max(Math.max(0, Math.floor(Number(u?.cleaners) || 0)), ownedOf(u).includes('cleaner') ? 1 : 0);
export const cleanerPrice = (count) => CLEANER_PRICES[Math.min(Math.max(0, count), CLEANER_PRICES.length - 1)];

function normPoop(vp, cap) {
  if (vp && Array.isArray(vp.ts)) {
    const ts = vp.ts.map(Number).filter(Number.isFinite).sort((a, b) => a - b).slice(0, cap);
    const gen = Number(vp.gen) || POOP_V2_EPOCH;
    return { ts, gen, cln: Number(vp.cln) || gen };
  }
  const t0 = Math.max(Number(vp?.at) || 0, POOP_V2_EPOCH);
  const n = Math.max(0, Math.min(cap, Math.floor(Number(vp?.n) || 0)));
  return { ts: Array(n).fill(t0), gen: t0, cln: t0 };
}

// 저장값 → 지금(now) 마을의 똥 상태 {ts[], gen, cln}. 순수·결정적: 같은 입력이면 몇 번을 불러도 같은 결과.
// 생성 차례(gen+k·Ig)와 청소 차례(cln+k·Ic)를 시간순으로 돌린다. 같은 시각이면 생성이 먼저.
export function simulatePoop(vp, now, hamsters, cleaners) {
  const cap = poopCap(hamsters), Ig = poopIntervalMs(hamsters), Ic = cleanIntervalMs(cleaners);
  let { ts, gen, cln } = normPoop(vp, cap);
  const lo = now - SIM_MAX_MS;
  if (gen < lo) gen += Math.floor((lo - gen) / Ig) * Ig;
  if (Ic !== Infinity && cln < lo) cln += Math.floor((lo - cln) / Ic) * Ic;
  let g = gen + Ig, c = cln + Ic;
  for (;;) {
    if (g <= now && g <= c) { if (ts.length < cap) ts.push(g); gen = g; g += Ig; }
    else if (c <= now) { if (ts.length) ts.shift(); cln = c; c += Ic; }
    else break;
  }
  if (Ic === Infinity) cln = now;   // 청소부가 없던 동안은 청소 시계가 지금에 멈춰 있다(나중에 사도 과거로 거슬러 치우지 않게)
  return { ts, gen, cln };
}
export const dirtyCount = (ts, now) => ts.filter((t) => now - t >= DIRTY_MS).length;
export const xpPenaltyFor = (dirty) => Math.min(DIRTY_XP_MAX, Math.max(0, dirty) * DIRTY_XP_STEP);
export const userPoop = (u, now) => simulatePoop(u?.villagePoop, now, hamsterCountOf(u), cleanersOf(u));
export const villagePoopNow = (u, now) => userPoop(u, now).ts.length;
// 지금 XP를 얻으면 곱할 계수(1 = 패널티 없음, 0.5 = 최대). 상태를 바꾸지 않는다.
export const xpMultOf = (u, now) => Math.round((1 - xpPenaltyFor(dirtyCount(userPoop(u, now).ts, now))) * 100) / 100;
// 기본 XP에 계수를 곱한다 — 반올림, 0보다 크면 최소 1(오염이 있어도 "아무것도 안 오르는" 일은 없게)
export const scaleXp = (gained, mult) => (gained > 0 ? Math.max(1, Math.round(gained * mult)) : gained);

// 손으로 치우기: 지금 상태에서 생성 시각이 `which`(배열, 'all'이면 전부)인 똥을 하나씩 뺀다. 없는 건 무시(같은 똥을 두 번 눌러도 한 번만).
export function removePoops(u, now, which) {
  const s = userPoop(u, now);
  let removed = 0, dirty = 0;
  const ts = [...s.ts];
  const want = which === 'all' ? [...ts] : which;
  for (const t of want) {
    const i = ts.indexOf(Number(t));
    if (i < 0) continue;
    if (now - ts[i] >= DIRTY_MS) dirty++;
    ts.splice(i, 1); removed++;
  }
  return { vp: { ts, gen: s.gen, cln: s.cln }, removed, dirty };
}
// 손으로 치운 개수 → 이번에 줄 코인과 새 하루 기록 {day, n}
export function poopCoinFor(u, today, removed) {
  const used = u?.poopCoin?.day === today ? Math.max(0, Number(u.poopCoin.n) || 0) : 0;
  const coins = Math.max(0, Math.min(removed * POOP_COIN, POOP_COIN_DAY - used));
  return { coins, poopCoin: { day: today, n: used + coins } };
}

// ── 상대 마을에 흔적 남기기(2026-12-02) ─────────────────────────────────
// 놀러 가서 할 수 있는 건 딱 둘: 밥 주고 오기(feed) · 좋아요(like). 하루에 각각 1번(보내는 사람 기준).
//  - 방문자가 상대 문서에 쓰는 필드는 `<상대>.guest` 하나뿐이다(+자기 `<나>.visitSent` 하루 기록). 상대의 hunger/love/coins/village/ownedItems 등은 건드리지 않는다.
//    밥 효과는 guest.pendingFeed(받은 밥 대기 수)로만 남기고, 주인이 자기 기기에서 settleGuest 트랜잭션으로 한 번만 자기 수치에 반영한다
//    → 주인이 옛 상태로 통째 저장해도 방문자의 쓰기가 덮이지 않고, 두 번 반영되지도 않는다.
//  - 하루 한도는 서버 문서의 visitSent로 트랜잭션 안에서 판정(기기 상태를 믿지 않음). 상대의 밥·간식·쓰다듬기 하루 한도와는 별개라 대신 소모하지 않는다.
//  - 코인·XP·체중은 아무에게도 안 준다(서로 눌러 주기만 해서 쌓이는 방치 수익 방지). 밥은 포만감 +10·애정 +5가 전부.
export const VISIT = { feedHunger: 10, feedLove: 5, pendingCap: 3 };
export const VISIT_KINDS = ['feed', 'like'];
export const visitSentOf = (u, today) => (u?.visitSent?.day === today ? { day: today, fed: !!u.visitSent.fed, liked: !!u.visitSent.liked } : { day: today, fed: false, liked: false });

// 순수 판정 — sender/owner는 각자 문서(맵). 반환 { ok, error?, sent?, guest? }
export function planVisit(senderName, sender, owner, kind, today, now) {
  if (!VISIT_KINDS.includes(kind)) return { ok: false, error: 'kind' };
  const sent = visitSentOf(sender, today);
  if (kind === 'feed' && sent.fed) return { ok: false, error: 'done' };
  if (kind === 'like' && sent.liked) return { ok: false, error: 'done' };
  if (kind === 'feed' && owner?.isDead) return { ok: false, error: 'dead' };
  const g = owner?.guest, same = g?.day === today;
  const pend = Math.max(0, Math.min(VISIT.pendingCap, Math.floor(Number(g?.pendingFeed) || 0)));
  return {
    ok: true,
    sent: { ...sent, ...(kind === 'feed' ? { fed: true } : { liked: true }) },
    guest: {
      from: senderName, day: today, at: now, seen: false,
      fed: (same && !!g.fed) || kind === 'feed', liked: (same && !!g.liked) || kind === 'like',
      pendingFeed: Math.min(VISIT.pendingCap, pend + (kind === 'feed' ? 1 : 0)),
    },
  };
}

// 방문자 쪽 트랜잭션: 쓰는 곳은 `<상대>.guest`와 `<나>.visitSent` 두 필드뿐.
export async function leaveTrace(db, docRef, senderName, ownerName, kind, today) {
  if (!senderName || !ownerName || senderName === ownerName) return { ok: false, error: 'self' };
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(docRef);
    const all = snap.exists() ? snap.data() : null;
    if (!all?.[senderName] || !all?.[ownerName]) return { ok: false, error: 'nodata' };
    const plan = planVisit(senderName, all[senderName], all[ownerName], kind, today, Date.now());
    if (!plan.ok) return { ok: false, error: plan.error, sent: visitSentOf(all[senderName], today) };
    tx.update(docRef, { [`${senderName}.visitSent`]: plan.sent, [`${ownerName}.guest`]: plan.guest });
    return { ok: true, sent: plan.sent, guest: plan.guest };
  });
}

// 주인 쪽 트랜잭션: 받은 밥을 내 수치에 한 번만 반영하고 대기 수를 0으로. 죽어 있으면 반영 없이 비운다.
export async function settleGuest(db, docRef, user) {
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(docRef);
    const u = snap.exists() ? snap.data()?.[user] : null;
    if (!u) return { ok: false, error: 'nodata' };
    const pend = Math.max(0, Math.min(VISIT.pendingCap, Math.floor(Number(u.guest?.pendingFeed) || 0)));
    if (!pend) return { ok: true, applied: 0, user: { guest: u.guest ?? null } };
    const upd = { [`${user}.guest.pendingFeed`]: 0 };
    let hunger = u.hunger, love = u.love;
    if (!u.isDead) {
      hunger = Math.min(100, (Number(u.hunger) || 0) + pend * VISIT.feedHunger);
      love = Math.min(100, (Number(u.love) || 0) + pend * VISIT.feedLove);
      upd[`${user}.hunger`] = hunger; upd[`${user}.love`] = love;
    }
    tx.update(docRef, upd);
    return { ok: true, applied: u.isDead ? 0 : pend, user: { hunger, love, guest: { ...u.guest, pendingFeed: 0 } } };
  });
}

// 주인이 "다녀갔어요" 배너를 확인했을 때 — 보고 있던 그 흔적일 때만(그 사이 새 흔적이 오면 유지)
export async function markGuestSeen(db, docRef, user, at) {
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(docRef);
    const g = snap.exists() ? snap.data()?.[user]?.guest : null;
    if (!g || g.at !== at || g.seen) return { ok: false };
    tx.update(docRef, { [`${user}.guest.seen`]: true });
    return { ok: true };
  });
}
