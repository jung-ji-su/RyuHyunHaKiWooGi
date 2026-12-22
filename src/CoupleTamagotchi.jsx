import { useState, useEffect, useMemo, useId, useRef, createContext, createElement, useContext } from 'react';
import { hpVars, marksOf } from './lib/hpSkins';
import { seasonIdOf } from './lib/seasonEvent';
import { useNavigate, useLocation, Outlet } from 'react-router-dom';
import { Box, Typography, Stack, Paper, Button, Chip, Dialog, Menu, MenuItem } from '@mui/material';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import PetsIcon from '@mui/icons-material/Pets';
import CelebrationIcon from '@mui/icons-material/Celebration';
import { motion, AnimatePresence, useAnimation } from 'framer-motion';
import { db, storage } from './firebase';
import { doc, getDoc, getDocs, query, where, setDoc, updateDoc, addDoc, collection, serverTimestamp, increment, arrayUnion } from 'firebase/firestore';
import { alpha, B } from './lib/constants';
import { DIARY_BONUS_CAP, diaryBonusFor, fetchTodayDiaryCount } from './lib/diaryBonus';
import { toIso, isoAddDays, daysBetween } from './lib/date';
import { applyPoopPenalty, withHealthFloor } from './lib/petDecay';
import { claimXmasGift, XMAS_GIFT, isGiftDayKST, xmasClaimedToday } from './lib/xmas';
import { COIN, coinsOf, villagePoopNow, xpMultOf, scaleXp, userPoop, dirtyCount, xpPenaltyFor, removePoops, poopCoinFor, cleanersOf, planEquip, planArrangeFor, planFrameSide, refundOldBgs, villageOf, photoOk, leaveTrace, settleGuest, markGuestSeen, visitSentOf, VISIT } from './lib/hamsterEconomy';
import { CoinPill, ShopDialog } from './components/HamsterShop';
import { GIFT, giftSentOn, sendVoiceGift, openGiftTx } from './lib/voiceGift';
import HamsterVillage from './components/HamsterVillage';
import { BgmBar, BgmDialog, IlchonStrip, Guestbook } from './components/MiniHome';
import { useBgm } from './hooks/useBgm';
import { playlistOf, visitsOf, countVisit } from './lib/minihome';
import { awayTo, sendHamster, bringHome, rewardPlay } from './lib/hamsterAway';
import { planProfile, cleanStart, dPlus } from './lib/minihomeAlbum';
// 햄찌 화면 첫 로딩을 가볍게(2026-12-16): 열 때만 보이는 창·탭은 따로 불러온다. 화면에 들어오고 몇 초 뒤 조용히 미리 받아 두므로 누를 땐 거의 바로 열린다.
const LAZY = [];
const lazyPart = (load) => {
  // React.lazy는 이미 받아 둔 창도 처음 그릴 때 0.3초쯤 비운다(Suspense) → 받아 둔 게 있으면 바로 그린다(2026-12-22)
  let C = null;
  const get = () => load().then((m) => { C = m.default; });
  LAZY.push(get);
  function Part(props) {
    const [, redraw] = useState(0);
    useEffect(() => {
      if (C) return undefined;
      let alive = true;
      get().then(() => { if (alive) redraw((n) => n + 1); }).catch((e) => console.error('창 불러오기 오류:', e));
      return () => { alive = false; };
    }, []);
    return C ? createElement(C, props) : null;
  }
  Part.load = get;
  return Part;
};
const prefetchParts = () => LAZY.forEach((load) => load().catch(() => { /* 다음에 열 때 다시 받는다 */ }));
// 창 → 창: 다음 창을 다 받은 뒤 한 번에 바꾼다(사이에 미니룸이 비치지 않게). 다음 창은 페이드 없이 뜬다
const swapTo = (Part, swap) => Part.load().then(swap).catch((e) => console.error('창 불러오기 오류:', e));
const GardenDialog = lazyPart(() => import('./components/GardenDialog'));
const FarmDialog = lazyPart(() => import('./components/FarmDialog'));
const KitchenDialog = lazyPart(() => import('./components/KitchenDialog'));
const HorrorEscape = lazyPart(() => import('./escape/HorrorEscape'));
const ParkEscape = lazyPart(() => import('./escape/ParkEscape'));
const TrainEscape = lazyPart(() => import('./escape/TrainEscape'));
const OsteriaEscape = lazyPart(() => import('./escape/OsteriaEscape'));
const BeaconEscape = lazyPart(() => import('./escape/BeaconEscape'));
const ThemePick = lazyPart(() => import('./escape/ThemePick'));
const ArcadeDialog = lazyPart(() => import('./components/ArcadeDialog'));
const WalkMap = lazyPart(() => import('./components/WalkMap'));
const DexDialog = lazyPart(() => import('./components/DexDialog'));
const MissionDialog = lazyPart(() => import('./components/MissionDialog'));
const FamilyTree = lazyPart(() => import('./components/FamilyTree'));
const MiniAlbum = lazyPart(() => import('./components/MiniAlbum'));
const MiniProfile = lazyPart(() => import('./components/MiniProfile'));
const VoiceGiftDialog = lazyPart(() => import('./components/VoiceGiftDialog'));
// 테마별 보상 트랜잭션(claimEscape)이 보는 것만 + 창
const ESC_THEMES = { [HORROR_ID]: { meta: { id: HORROR_ID, reward: HORROR_REWARD }, Dialog: HorrorEscape }, [PARK_ID]: { meta: { id: PARK_ID, reward: PARK_REWARD }, Dialog: ParkEscape }, [TRAIN_ID]: { meta: { id: TRAIN_ID, reward: TRAIN_REWARD }, Dialog: TrainEscape }, [OSTERIA_ID]: { meta: { id: OSTERIA_ID, reward: OSTERIA_REWARD }, Dialog: OsteriaEscape }, [BEACON_ID]: { meta: { id: BEACON_ID, reward: BEACON_REWARD }, Dialog: BeaconEscape } };

const ESC_DOWN_MIN = 3;   // 방탈출 시간 종료 뒤 햄찌가 엎어져 있는 시간(분)
import { THEME_ID as HORROR_ID, REWARD as HORROR_REWARD } from './escape/horror/data';
import { THEME_ID as PARK_ID, REWARD as PARK_REWARD } from './escape/park/data';
import { THEME_ID as TRAIN_ID, REWARD as TRAIN_REWARD } from './escape/train/data';
import { THEME_ID as OSTERIA_ID, REWARD as OSTERIA_REWARD } from './escape/osteria/data';
import { THEME_ID as BEACON_ID, REWARD as BEACON_REWARD } from './escape/beacon/data';
import { claimEscape } from './escape/engine';
import PetAura from './components/PetAura';
import EtcDialog from './components/EtcDialog';
import MissionReward from './components/MissionReward';
import { claimMission, readyChains, missionOf } from './lib/missions';
import { askRecount, syncStats, togetherDue, markTogether, RECOUNT_EVENT } from './lib/missionStat';
import { putOn } from './lib/hamsterEconomy';
import { claimDex, planEgg, claimable, EGGS, titlesOf } from './lib/dex';
import { recordWalk } from './lib/hamsterWalk';
import { uploadAlbumPhoto } from './lib/albumUpload';
import { furOf, parentFurOf } from './lib/hamsterFur';
import { recordGame, claimDuelWin, duelOf } from './lib/arcade';
import { walkSprite, dressedSprite, poseSprite, stageSprite } from './lib/pixelSprites';
import { tryBreed, nameBaby, namingPetOf, breedTriedToday, breedChanceOf, bornOf, BREED, PET_NAME_MAX } from './lib/hamsterEconomy';
import { keyframes } from '@mui/material/styles';
import { roomEventOf, ROOM_EVENTS } from './lib/roomEvent';
import { openRoom, ownedOf, petsOf, purgeNamelessPets, planWear, outfitOf, babyOutfitOf, growBabies, feedBabies, babiesToFeed, isBaby } from './lib/hamsterEconomy';

const COUPLE_ID = 'jisu_hyunha';
const USERS = ['지수', '현하'];
// 코인·소유품은 increment/트랜잭션으로만 쓴다. 화면 상태에 들어 있는 옛 값으로 통째 저장(setDoc)하면 다른 기기의 적립/구매를 덮어쓰므로 저장 전에 뺀다.
// 마을 똥(villagePoop)도 같은 이유로 뺀다 — 치우기/청소부가 명시적으로만 쓴다.
// village(바닥·배경·치운 물건)도 같다 — 상점의 적용/해제(equip)에서만 명시적으로 쓴다.
// guest(상대가 남긴 흔적·받은 밥)와 visitSent(내가 오늘 남긴 흔적 기록 = 하루 한도)도 트랜잭션(leaveTrace/settleGuest)으로만 쓴다 — 통째 저장이 한도를 되살리거나 상대의 쓰기를 덮으면 안 된다.
// giftSent(오늘 보낸 음성 선물 기록)·giftPending(마을에 쌓인 안 열린 상자 수)도 voiceGift.js 트랜잭션으로만 쓴다.
// cleaners(청소부 수)는 구매 트랜잭션, poopCoin(마을 똥 하루 코인 기록)은 손으로 치울 때만 쓴다.
const MONEY_KEYS = ['coins', 'ownedItems', 'pets', 'petsRemoved', 'villagePoop', 'village', 'guest', 'visitSent', 'giftSent', 'giftPending', 'xmasClaim', 'cleaners', 'poopCoin',
  // 햄찌홈피(lib/minihome.js): bgm(산 곡·재생 목록, 구매 트랜잭션)·postCoin(하루 첫 글 코인)·visits(상대가 놀러 온 수)·ilchonFor(일촌명)
  'bgm', 'postCoin', 'visits', 'ilchonFor',
  // 산책 마을(lib/hamsterWalk.js): walk(장소 도장·하루 산책 코인, 트랜잭션)
  'walk',
  // 도감(lib/dex.js): dex(이스터에그 발견·받은 보상·칭호)
  'dex',
  // 미션(lib/missions.js, 2026-12-14): mission(계열마다 깬 단계, 트랜잭션으로만)·stat(미니홈피·커플 미션 횟수, lib/missionStat.js)
  'mission', 'stat',
  // 방탈출(src/escape, 2026-12-15): escape(테마별 진행 — 방·찾은 쪽지·남은 시간, updateDoc 한 필드)·escapeClear(테마별 처음 탈출한 날, claimEscape 트랜잭션)
  'escape', 'escapeClear',
  // 농장 갈림길(lib/crossroad.js, 2026-12-10): road(오늘 줍기·길손 선물·상인 구매·배달 기록)
  'road',
  // 프로필(lib/minihomeAlbum.js, 2026-12-09): 프로필 그림·상태 메시지·오늘의 기분
  'profile',
  // 정원(lib/garden.js, 2026-12-09): garden(화단·씨앗·피운 꽃, 트랜잭션 — 상대는 garden.plots만 물주기로 쓴다)
  'garden',
  // 농장(lib/farm.js, 2026-12-09): farm(텃밭·씨앗·창고·농부·판매 상한, 트랜잭션)
  'farm',
  'kitchen',
  // 목장(lib/ranch.js, 1.0.254): ranch(우리·사료·목동, 트랜잭션 — 생산물·고기는 farm.inv)
  'ranch',
  // 햄찌 놀러 보내기(lib/hamsterAway.js): away(놀러 간 곳, 내 필드만 부분 쓰기)·playCoin(같이 놀기 하루 첫 코인)
  'away', 'playCoin',
  // 햄찌 오락실(lib/arcade.js): 게임 코인(하루 10)·최고 점수·오늘 대결 기록·승리 보너스
  'gameCoin', 'arcadeBest', 'duel', 'duelWin',
  // 아기 낳기(섹수하기): 하루 1번·실패 누적·태어난 수
  'breed',
  // 예전 창밖 풍경 환불 기록(2026-12-08, refundOldBgs)
  'bgRefund',
  // 옷장(2026-12-08): outfit(입은 옷) — 구매 트랜잭션과 드레스룸 저장(wear)에서만 쓴다
  'outfit',
  // 아기 옷장(2026-12-08): babyOutfit(입양 햄찌들이 입는 아기 옷)
  'babyOutfit'];
// 알로 되돌리기·되살리기에서도 그대로 남기는 필드(= MONEY_KEYS 전부)
const keepMoney = (d) => Object.fromEntries(MONEY_KEYS.map((k) => [k, d?.[k]]));
const withoutMoney = (d) => { const o = { ...d }; for (const k of MONEY_KEYS) delete o[k]; return o; };

// [신규] 단계별 사진 경로. 실제 사진 파일은 public/assets 폴더에 넣어두세요.
// (dist 폴더는 빌드 결과물이라 git에 안 잡히고 빌드할 때마다 통째로 새로 생성되니
//  절대 dist에 직접 넣지 마세요. public/assets에 넣으면 빌드 시 dist/assets로 자동 복사됩니다.)
// 파일이 없거나 로드에 실패하면 자동으로 기존 이모지로 대체되니 안전합니다.
const PET_IMAGE_BASE = '/assets/';

const STAGES = [
  { name: '알',       emoji: '🥚', image: null,                          color: '#E8B800', btnLabel: '품어주기',     btnEmoji: '🤗', particles: ['❤️','🌟','✨','💛'] },
  { name: '아기햄찌', emoji: '🐹', image: PET_IMAGE_BASE+'1.hamzzi.webp', color: '#FF9A3C', btnLabel: '안아주기',     btnEmoji: '🫂', particles: ['⭐','💫','🌙','⭐'] },
  { name: '햄찌',     emoji: '🐹', image: PET_IMAGE_BASE+'2.hamzzi.webp', color: B.pants, btnLabel: '쓰다듬어주기', btnEmoji: '✋', particles: ['💜','〰️','💜','✨'] },
  { name: '통통햄찌', emoji: '🐹', image: PET_IMAGE_BASE+'3.hamzzi.webp', color: '#FF6B9D', btnLabel: '먹이주기',     btnEmoji: '🌰', particles: ['🌰','🥜','😋','🌰'] },
  { name: '왕햄찌',   emoji: '👑', image: PET_IMAGE_BASE+'4.hamzzi.webp', color: '#E8A800', btnLabel: '숭배하기',     btnEmoji: '🙏', particles: ['🙏','✨','👑','🙏'] },
  { name: '전설햄찌', emoji: '🌟', image: PET_IMAGE_BASE+'5.hamzzi.webp', color: '#00CED1', btnLabel: null,           btnEmoji: null,  particles: ['✨','🌈','💎','🌟'] },
];

// ── 스테이지별 레벨당 XP 배율 ───────────────────────────────────────
// 목표 스케줄: 알→아기 7일 / 아기→햄찌 14일 / 햄찌→통통 30일 / 통통→왕 60일 / 왕→전설 90일
// (하루 접속+상호작용+밥+간식3회+응가 = 약 24XP, 스트릭 배율 4일+×1.5→8일+×2.0→15일+×2.5 가정하고 역산)
// 스테이지별 총 필요 XP(원래): 220 / 770 / 1,815 / 3,575 / 5,390
//
// [2026-11-24 난이도 완화] "진화가 너무 안 된다"는 의견으로 요구량을 XP_SCALE(0.6)배로 낮춤.
// 레벨마다 반올림하므로 스테이지 총량은 132 / 462 / 1,089 / 2,145 / 3,234.
// (획득량은 그대로. 이미 쌓인 XP도 그대로 두면 다음 액션 때 자연스럽게 반영된다 — 한 번에 최대 1단계 진화,
//  레벨은 최대 1칸 점프. 아래 주석의 "~7일/14일…" 일정은 원래 값이고, 지금은 대략 5/9/17/33/49일.)
// ⚠️ 이 값을 바꾸면 totalProgressXP(성장 그래프) 눈금도 같이 바뀐다. 저장된 xpHistory는 2026-11-24에 한 번
//    ×0.6으로 보정했다(문서의 xpScaleVer: 2). 다시 바꿀 땐 같은 식의 보정이 필요하다.
const STAGE_XP_MULT = [4, 14, 33, 65, 98];
const XP_SCALE = 0.6;
const xpForLevel = (stage, lv) => Math.round(lv * (STAGE_XP_MULT[stage] ?? 100) * XP_SCALE);
// 7일 이상 미방문 시 XP 손실 — 요구량과 같은 비율로 줄임(30 → 18). 14일 이상 벌칙은 요구량의 30%라 자동으로 따라간다.
const MISS_7D_XP_LOSS = Math.round(30 * XP_SCALE);
// 되살릴 때 남기는 레벨 비율. 스테이지는 유지하고 레벨은 70%(올림)만 남긴다: Lv10→7, Lv7→5, Lv3→3.
// (레벨 70% ≈ 그 스테이지에서 쌓은 XP의 약 절반 — 죽는 긴장감은 남기되 복구가 덜 가혹하게)
const reviveLevelFor = (level) => Math.max(1, Math.ceil((level * 7) / 10));

// ── 체중 / 먹이 밸런스 (2026-11-24) ─────────────────────────────────
// 예전엔 체중이 "오르기만 하고 내려가는 경로가 없어서" 조금만 줘도 몇 번 만에 90(비만 위험)에 닿고 그 뒤로 계속 경고가 떴다.
//  - 간식 체중 +10 → +5, 밥은 +2 그대로
//  - 하루가 지날 때마다 체중 -8 (접속 안 한 날도 최대 5일치까지 반영), 최소 10
//  → 밥 1번+간식 1번(+7/일)은 늘 안정, 밥+간식 3번(+17/일)은 약 8일, 일기 보너스까지 전부 먹이면(+31/일) 3~4일 뒤에 경고.
//  경고(90 이상)와 100 도달 시 건강 페널티는 그대로 둔다.
const FEED_WEIGHT_GAIN = 2;
const SNACK_WEIGHT_GAIN = 4;
const WEIGHT_LOSS_PER_DAY = 8;          // 하룻밤 감소의 최솟값
const WEIGHT_LOSS_PCT = 0.2;            // 체중이 높을수록 더 많이 빠진다(체중의 20%). 높은 체중이 영원히 90 위에 머무는 것을 막는다
const nightLoss = (w) => Math.max(WEIGHT_LOSS_PER_DAY, Math.round(w * WEIGHT_LOSS_PCT));
// [2026-12-01] "뭐만 하면 비만 위험이 뜬다" 조사 결과: 하루 한도(밥1+간식3 = +17)가 고정 -8 감소보다 커서 규칙대로만 먹여도 매일 +9씩 쌓여
//  90을 넘고 그 뒤로 계속 경고가 떴다(시뮬레이션: 30일 중 23~30일 경고, 과식 페널티 7~10번). 간식 +5 → +4, 감소를 "체중의 20%(최소 8)"로 바꿔
//  기본 한도(밥1+간식3 = +14)는 체중 약 70에서 안정(경고 0일). 일기 보너스를 꽉 채워 먹이는 건 여전히 과식이라 경고가 뜬다.
// 배고픔(포만감)은 예전엔 하루 이상 안 온 날에만 깎였다(그래서 매일 오는 사람은 늘 100) → 시간에 따라 줄도록 HUNGER_DECAY_PER_HOUR를 넣었다.
const HUNGER_DECAY_PER_HOUR = 2.5;      // 하루 약 60
const MIN_WEIGHT = 10;
const MAX_DECAY_DAYS = 5;
// [2026-11-24 2차] 100 도달 페널티는 "하룻밤 감소를 먼저 적용한 뒤에도 여전히 100 이상일 때"만 건다.
//  - 예전엔 100이 되는 순간(같은 날 새로고침 포함) 바로 건강 -25 → 억울했고, 반대로 감소를 먼저 적용하면서 상한이 100이면
//    감소 후 항상 92 이하라 페널티가 죽은 로직이 된다. 그래서 내부 체중 상한을 WEIGHT_MAX까지 열어
//    "100을 넘겨서 계속 먹인 만큼"이 쌓이게 했다 → 하루 감소(-8)를 빼고도 100 이상이려면 108 이상 = 진짜 과식.
//  - 화면에는 100까지만 보여주고, 108 이상(OVERFED_AT)이면 "내일 아파요" 경고를 띄워 예측 가능하게 한다.
const OBESE_LIMIT = 100;
const WEIGHT_MAX = 140;
const OVERFED_AT = Math.ceil(OBESE_LIMIT / (1 - WEIGHT_LOSS_PCT));   // 하룻밤 20% 감소 뒤에도 100 이상이 되는 체중(125)
// ── 사망 기준 + 응원 유예 (2026-11-24 2차) ───────────────────────────
// 기본은 "마지막 방문일로부터 DEATH_DAYS(5)일 이상"이면 사망. 파트너가 응원(하루 1회)을 보내면 사망까지 유예를 준다:
//  - 유예는 상대 펫이 GRACE_MIN_MISSED(3)일 이상 안 왔고 아직 살아 있을 때만 +1일(위험하지 않을 때 미리 쌓아두는 것 방지)
//  - 상한 GRACE_CAP(2)일 → 응원만으로 최대 7일까지(영원히 못 죽는 일 없음), 주인이 방문하면 0으로 리셋
//  - 사망 판정: 미방문 일수 >= DEATH_DAYS + 유예일
// ⚠️ functions/petWarnings.js의 DEATH_DAYS/GRACE_CAP/WARN_START와 같은 값을 써야 한다(푸시 알림이 같은 기준으로 판단).
const DEATH_DAYS = 5;
const GRACE_CAP = 2;
const GRACE_MIN_MISSED = 3;
const graceOf = (d) => Math.max(0, Math.min(GRACE_CAP, Number(d?.graceDays) || 0));
const missedDaysOf = (d, today) => (d?.lastVisitDate ? Math.max(0, daysBetween(d.lastVisitDate, today)) : 0);
// 파트너 응원 1회의 유예 효과 — 상대가 위험 구간(GRACE_MIN_MISSED일 이상 미방문, 아직 살아 있음)이고 유예가 상한 미만일 때만 +1일.
// 위험하지 않을 때 미리 쌓아두는 것, 무한 연장을 막는다. (순수 함수 — 테스트에서 그대로 실행한다)
const applyCheerGrace = (d, from, today) => {
  const missed = missedDaysOf(d, today);
  const g = graceOf(d);
  if (d.isDead || missed < GRACE_MIN_MISSED || missed >= DEATH_DAYS + g || g >= GRACE_CAP) return d;
  return { ...d, graceDays: g + 1, graceFrom: from };
};

// 하루 기본 먹이 횟수 — 일기 보너스(오늘 쓴 일기 1편당 +1, 최대 DIARY_BONUS_CAP편)가 여기에 더해진다.
const BASE_FEEDS = 1;
const BASE_SNACKS = 3;
// 오늘 먹인 밥 횟수. 예전 데이터(todayFed 날짜만 있음)와 호환: 오늘 먹었는데 횟수 필드가 없으면 1회로 본다.
const feedsUsedToday = (d, today) => (d.todayFeedDate === today ? (d.todayFeedCount ?? 0) : (d.todayFed === today ? 1 : 0));

// [신규] 진화 단계+레벨+XP를 하나의 누적 수치로 환산 (미니 XP 히스토리 그래프용).
// data.xp는 레벨업/진화마다 0으로 리셋되기 때문에, 그래프가 계속 우상향하도록
// 지금까지 통과한 모든 단계/레벨의 XP를 합산한 값을 사용한다.
function totalProgressXP(data) {
  let total = 0;
  for (let s = 0; s < data.stage; s++) {
    for (let l = 1; l <= 10; l++) total += xpForLevel(s, l);
  }
  for (let l = 1; l < data.level; l++) total += xpForLevel(data.stage, l);
  total += data.xp;
  return total;
}

const streakMult = (s) => s >= 15 ? 2.5 : s >= 8 ? 2.0 : s >= 4 ? 1.5 : 1.0;

// ── 계란 금 정의 (SVG path, viewBox 0 0 48 48) ───────────────────────
const EGG_CRACKS = [
  { d: 'M23,10 L19,18 L25,22 L20,32',   stroke: '#7B4F2A', w: 2   }, // 중앙 메인 크랙
  { d: 'M30,14 L26,23 L32,28',          stroke: '#7B4F2A', w: 1.5 }, // 오른쪽 위
  { d: 'M16,21 L12,29 L18,34',          stroke: '#8B5E34', w: 1.5 }, // 왼쪽 중간
  { d: 'M22,30 L18,37 L25,41',          stroke: '#7B4F2A', w: 1.5 }, // 아래
  { d: 'M27,22 L35,27 L30,37',          stroke: '#8B5E34', w: 1.5 }, // 오른쪽 아래 퍼짐
];

// ── 알 + 금 컴포넌트 ─────────────────────────────────────────────────
function EggWithCracks({ level, isChubby, image }) {
  const numCracks   = Math.max(0, Math.floor((level - 1) / 2)); // Lv1-2:0, Lv3-4:1, ...Lv9-10:4
  const almostHatch = level >= 9;
  const isMax       = level === 10;
  const sz          = isChubby ? 74 : 64; // [수정] 카드 여백을 줄이기 위해 펫 크기 확대 (기존 48/54 → 64/74)
  const [imgFailed, setImgFailed] = useState(false); // [신규] 사진 로드 실패 시 이모지로 자동 대체

  return (
    <Box sx={{ position: 'relative', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: sz, height: sz }}>
      {/* 황금 글로우 (Lv10) */}
      {isMax && (
        <Box sx={{
          position: 'absolute', inset: -5, borderRadius: '50%',
          boxShadow: '0 0 14px 5px #FFD70099',
          animation: 'hamPulse 1.4s ease-in-out infinite',
          pointerEvents: 'none',
        }} />
      )}

      {/* [수정] 계란 사진 (있으면) / 없거나 로드 실패 시 이모지 */}
      {image && !imgFailed ? (
        <Box
          component="img"
          src={image}
          alt="egg"
          onError={() => setImgFailed(true)}
          sx={{ width: sz, height: sz, objectFit: 'contain', display: 'block', userSelect: 'none' }}
        />
      ) : (
        <Box component="span" sx={{ fontSize: `${sz}px`, lineHeight: 1, display: 'block' }}>🥚</Box>
      )}

      {/* SVG 크랙 오버레이 */}
      {numCracks > 0 && (
        <Box sx={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
          <svg width="100%" height="100%" viewBox="0 0 48 48" fill="none" overflow="visible">
            {EGG_CRACKS.slice(0, numCracks).map((c, i) => (
              <motion.path
                key={i}
                d={c.d}
                stroke={c.stroke}
                strokeWidth={c.w}
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 0.85 }}
                transition={{ duration: 0.5, delay: i * 0.12, ease: 'easeOut' }}
              />
            ))}
          </svg>
        </Box>
      )}

      {/* Lv9~10: 눈알이 삐져나옴 */}
      {almostHatch && (
        <motion.div
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: [4, 0, 4] }}
          transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
          style={{ position: 'absolute', bottom: -6, fontSize: isMax ? '16px' : '13px', pointerEvents: 'none' }}
        >
          👀
        </motion.div>

      )}
    </Box>
  );
}

function makeDefault() {
  return {
    stage: 0, level: 1, xp: 0, streak: 0,
    lastVisitDate: null,
    love: 60, hunger: 60, weight: 20, health: 100,
    nextPoopTime: null,
    poopCleaned: true, poopDate: null,
    todayInteracted: null, todayFed: null,
    todaySnack: 0, lastSnackDate: null,   // [수정] 간식 카운트를 날짜 기준으로 리셋하기 위한 필드
    lastCheerSentDate: null,               // [신규] 파트너에게 응원을 보낸 날짜 (하루 1회 제한용)
    isDead: false,                         // [신규] 5일 이상 미접속 시 사망 상태
    xpHistory: [],                         // [신규] 최근 방문일별 누적 진행치 기록 (미니 그래프용, 최대 14개)
    graceDays: 0, graceFrom: null,         // [신규] 파트너 응원으로 얻은 사망 유예(일) / 마지막으로 응원해 준 사람. 주인이 방문하면 리셋
    graceThanks: null,                     // [신규] { from, days, date } — 응원 덕에 버티고 돌아온 날 한 번 보여주는 안내
  };
}

// 연속 방문(2026-12-11): 앱만 연 날은 세지 않고, 미니룸에서 돌봄·똥 치우기·물건 누르기 등 뭐라도 한 날(streakDate)만 센다.
// 하루라도 거르면 끊기고 다음에 한 날부터 1일. lastVisitDate(하루 첫 방문 보상·미방문 벌칙·사망 판정)는 예전처럼 앱을 열 때 바뀐다.
function markStreak(d, today) {
  const last = d.streakDate ?? null;
  if (last === today) return d;
  return { ...d, streak: last === isoAddDays(today, -1) ? (d.streak ?? 0) + 1 : 1, streakDate: today };
}

// mult: 마을 똥 오염 계수(xpMultOf, 1 = 패널티 없음). 이미 가진 XP를 깎지 않고 "지금 얻는 양"에만 곱한다 → 중복 감점이 생길 수 없다.
// 응원(상대가 주는 XP)에는 곱하지 않는다 — 상대 기기의 내 마을 상태에 기대지 않게.
function applyXp(data, base, mult = 1) {
  const gained = scaleXp(Math.round(base * streakMult(data.streak)), mult);
  let { xp, level, stage } = data;
  xp += gained;
  let evolved = false;
  while (true) {
    const needed = xpForLevel(stage, level); // [수정] 스테이지별 차등 XP 요구량 적용
    if (xp < needed) break;
    if (level < 10) { xp -= needed; level++; }
    else {
      if (stage < STAGES.length - 1) { stage++; level = 1; xp = 0; evolved = true; }
      break;
    }
  }
  return { ...data, xp, level, stage, _evolved: evolved };
}

// isOwner: 이 데이터의 주인이 지금 앱을 연 사람인가. 미방문 벌칙(아래)은 주인이 돌아온 그 로드에서만 한 번 적용한다 —
// 로드는 두 사람 문서를 함께 평가·저장하므로, 상대(주인 아님)가 열 때마다 또 적용하면 내 수치가 계속 깎인다.
function evaluateOnLoad(raw, today, isOwner = true) {
  if (!raw) return makeDefault();
  let d = { ...raw };
  // 이전 버전 데이터 호환 (필드가 없던 유저 보정)
  if (d.lastSnackDate === undefined) d.lastSnackDate = null;
  if (d.lastCheerSentDate === undefined) d.lastCheerSentDate = null;
  if (d.isDead === undefined) d.isDead = false;
  if (!Array.isArray(d.xpHistory)) d.xpHistory = [];
  if (d.graceDays === undefined) d.graceDays = 0;
  // 연속 방문 기준일: 예전 데이터엔 없으니 그때까지의 방문일(예전엔 앱을 열면 셌다)로 시작. 어제도 오늘도 아니면 끊긴 것.
  if (d.streakDate === undefined) d.streakDate = d.lastVisitDate ?? null;
  if (!d.streakDate || d.streakDate < isoAddDays(today, -1)) d.streak = 0;

  // [버그 수정] 기존엔 lastEvalDate(누군가 마지막으로 평가를 실행한 날짜)를 기준으로 삼아서,
  // 커플 중 한쪽만 매일 접속해도 두 사람의 lastEvalDate가 함께 갱신되어 버렸음.
  // 그 결과 상대방이 몇 주를 방치해도 "내가" 매일 접속하기만 하면 상대방 쪽 방치 페널티가
  // 전혀 발동하지 않는 문제가 있었음. 개인별 필드인 lastVisitDate 기준으로 변경.
  const lastVisit = d.lastVisitDate ?? today;
  const yesterday = isoAddDays(today, -1);

  // [수정] 장기 육성(최장 90일)에 맞춰 미방문 벌칙을 완화.
  // 기존: 3~4일 미방문 → 레벨 다운, 5일 이상 → 완전 초기화 (너무 가혹함)
  // 변경: 레벨/단계는 절대 깎이지 않고, 오래 방치될수록 스탯/XP 손실만 커짐
  if (isOwner && lastVisit < yesterday) {
    const missed = daysBetween(lastVisit, yesterday);
    if (missed >= 14) {
      d.xp = Math.max(0, d.xp - Math.round(xpForLevel(d.stage, d.level) * 0.3));
      d.streak = 0;
      d.love = Math.max(0, d.love-25); d.hunger = Math.max(0, d.hunger-35); d.health = Math.max(0, d.health-20);
    } else if (missed >= 7) {
      d.xp = Math.max(0, d.xp - MISS_7D_XP_LOSS); d.streak = 0;
      d.love = Math.max(0, d.love-15); d.hunger = Math.max(0, d.hunger-25); d.health = Math.max(0, d.health-10);
    } else if (missed >= 3) {
      d.streak = 0;
      d.love = Math.max(0, d.love-10); d.hunger = Math.max(0, d.hunger-20);
    } else {
      d.hunger = Math.max(0, d.hunger-15);
    }
  }

  // [수정] 응가 방치 벌칙에서 레벨 다운 제거, 건강 감소만 적용
  {   // 응가 방치 벌칙 — 단계(12h/24h)마다 한 번만(lib/petDecay.js). 예전엔 로드할 때마다 또 깎여 건강이 금방 0이 됐다.
    const pp = applyPoopPenalty(d, Date.now());
    d.health = pp.health; d.poopPenalty = pp.poopPenalty;
  }
  if (d.poopCleaned && d.nextPoopTime && Date.now() >= d.nextPoopTime) {
    d.poopCleaned = false; d.poopDate = new Date(d.nextPoopTime).toISOString(); d.nextPoopTime = null;
  }

  // [2026-12-01] 배고픔(포만감)이 시간에 따라 줄어든다. hungerAt은 "여기까지 감소를 반영했다"는 시각 — 새로고침을 자주 해도
  // 소수점 몫을 잃지 않도록, 줄어든 만큼의 시간만 앞으로 당긴다.
  {
    const nowMs = Date.now();
    if (!d.hungerAt) d.hungerAt = nowMs;
    else {
      const dec = Math.floor(((nowMs - d.hungerAt) / 3600000) * HUNGER_DECAY_PER_HOUR);
      if (dec > 0) { d.hunger = Math.max(0, d.hunger - dec); d.hungerAt += (dec / HUNGER_DECAY_PER_HOUR) * 3600000; }
    }
  }

  // [버그 수정] todaySnack이 날짜와 무관하게 누적되기만 해서, 평생 3번 쓰면
  // 이후 영구적으로 간식을 줄 수 없던 문제. 날짜가 바뀌면 리셋되도록 수정.
  if (d.lastSnackDate !== today) {
    d.todaySnack = 0;
    // [신규] 날이 바뀐 만큼 체중 감소(새 펫처럼 lastSnackDate가 없으면 감소 없이 오늘로만 기록)
    if (d.lastSnackDate) {
      const passed = Math.min(MAX_DECAY_DAYS, Math.max(1, daysBetween(d.lastSnackDate, today)));
      for (let i = 0; i < passed; i++) d.weight = Math.max(MIN_WEIGHT, d.weight - nightLoss(d.weight));
      // [수정] 하룻밤 감소를 적용하고도 여전히 100 이상일 때만 과식 페널티(건강 -25, 체중 80으로). 같은 날 새로고침으론 안 걸린다.
      if (d.weight >= OBESE_LIMIT) {
        d.weight = 80; d.health = Math.max(0, d.health-25);
      }
    }
    d.lastSnackDate = today;
  }

  // [신규] 5일 이상 접속하지 않으면 사망 처리. 자동으로 되살아나지 않고
  // "알로 되돌리기" 버튼으로만 다시 시작할 수 있음.
  if (!d.isDead) {
    const missedVisit = daysBetween(lastVisit, today);
    if (missedVisit >= DEATH_DAYS + graceOf(d)) {
      d.isDead = true;
    }
  }
  if (d.isDead) {
    d.health = 0;
  } else {
    d.health = withHealthFloor(d.health, false);   // 벌칙만으로는 💀(건강 0)가 되지 않는다 — 사망은 위의 미방문 판정만
  }

  return d;
}

// ── 미니 스탯 바 (2x2 그리드용) ─────────────────────────────────────
function MiniStat({ emoji, label, value, color }) {
  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: '2px' }}>
        <Typography sx={{ fontSize: '0.72rem', color: alpha(B.dark, '88'), fontFamily: "'Noto Sans KR',sans-serif", lineHeight: 1 }}>
          {emoji} {label}
        </Typography>
        <Typography sx={{ fontSize: '0.72rem', fontFamily: "'Jua',sans-serif", color, lineHeight: 1 }}>
          {Math.round(value)}
        </Typography>
      </Stack>
      <Box sx={{ height: 4, borderRadius: 2, bgcolor: alpha(color, '22'), overflow: 'hidden' }}>
        <motion.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: Math.min(value, 100) / 100 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          style={{ height: '100%', width: '100%', transformOrigin: 'left', background: color, borderRadius: 2 }}
        />
      </Box>
    </Box>
  );
}

// ── [신규] 미니 XP 히스토리 그래프 (최근 방문 추이) ──────────────────────
function XPHistorySparkline({ history, color }) {
  const gradId = useId().replace(/[:]/g, '');
  const recent = (history || []).slice(-7);

  if (recent.length < 2) {
    return (
      <Box sx={{ mb: '8px', p: '6px 8px', borderRadius: '8px', bgcolor: alpha(color, '0c'), border: `1px dashed ${alpha(color, '33')}` }}>
        <Typography sx={{ fontSize: '0.72rem', color: alpha(B.dark, '66'), fontFamily: "'Noto Sans KR',sans-serif" }}>
          📈 며칠 더 기록이 쌓이면 성장 그래프가 보여요
        </Typography>
      </Box>
    );
  }

  const W = 130, H = 34, PAD = 3;
  const values = recent.map(r => r.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = (max - min) || 1;
  const stepX = (W - PAD * 2) / (recent.length - 1);

  const points = recent.map((r, i) => ({
    x: PAD + i * stepX,
    y: H - PAD - ((r.value - min) / range) * (H - PAD * 2),
  }));

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${H} L ${points[0].x.toFixed(1)} ${H} Z`;

  const delta = values[values.length - 1] - values[0];
  const trendUp = delta > 0;

  return (
    <Box sx={{ mb: '8px', p: '6px 8px', borderRadius: '8px', bgcolor: alpha(color, '0a'), border: `1px solid ${alpha(color, '22')}` }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: '3px' }}>
        <Typography sx={{ fontSize: '0.72rem', color: alpha(B.dark, '77'), fontFamily: "'Noto Sans KR',sans-serif", fontWeight: 700 }}>
          📈 최근 성장 추이
        </Typography>
        <Typography sx={{ fontSize: '0.72rem', color: trendUp ? '#43A047' : alpha(B.dark, '55'), fontFamily: "'Jua',sans-serif" }}>
          {trendUp ? '▲' : delta < 0 ? '▼' : '━'} {Math.abs(Math.round(delta))} XP
        </Typography>
      </Stack>
      <svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.35" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={areaPath} fill={`url(#${gradId})`} stroke="none" />
        <motion.path
          d={linePath} fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
          initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.8, ease: 'easeOut' }}
        />
        {points.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r={i === points.length - 1 ? 2.4 : 1.4} fill={color} />
        ))}
      </svg>
    </Box>
  );
}

// ── 파티클 ────────────────────────────────────────────────────────────
function FloatingParticle({ emoji, offsetX, delay }) {
  const [drift] = useState(() => (Math.random() - 0.5) * 30);   // 처음 한 번만 뽑는다(렌더마다 바뀌지 않게)
  return (
    <motion.div
      initial={{ opacity: 1, y: 0, x: offsetX, scale: 1 }}
      animate={{ opacity: 0, y: -65, x: offsetX + drift, scale: 1.4 }}
      transition={{ duration: 0.85, delay, ease: 'easeOut' }}
      style={{ position: 'absolute', bottom: '100%', left: '50%', fontSize: '16px', pointerEvents: 'none', zIndex: 200 }}
    >
      {emoji}
    </motion.div>
  );
}

// ── [신규] 진화 컨페티 조각 ────────────────────────────────────────────
function ConfettiPiece({ x, color, delay, duration, shape }) {
  const [spin] = useState(() => (Math.random() > 0.5 ? 1 : -1) * (540 + Math.random() * 360));
  return (
    <motion.div
      initial={{ top: '-6%', opacity: 1, rotate: 0 }}
      animate={{ top: '112%', opacity: [1, 1, 0.9, 0], rotate: spin }}
      transition={{ duration, delay, ease: 'easeIn' }}
      style={{
        position: 'absolute', left: `${x}%`,
        width: shape === 'circle' ? 9 : 6, height: shape === 'circle' ? 9 : 15,
        background: color, borderRadius: shape === 'circle' ? '50%' : '2px',
        pointerEvents: 'none',
      }}
    />
  );
}

// ── [신규] 진화 축하 연출: 전체화면 어둡게 + 방사형 버스트 + 컨페티 비 ──────
function EvolutionCelebration({ stageColor, isLegendary }) {
  const confettiColors = isLegendary
    ? ['#FF6B6B', '#FFD93D', '#6BCB77', '#4D96FF', '#9B59B6', '#FF6BAF', '#00CED1']
    : [stageColor, '#FFD700', '#FFFFFF'];
  const confettiCount = isLegendary ? 90 : 50;

  const [confetti] = useState(() => Array.from({ length: confettiCount }).map((_, i) => ({
    id: i,
    x: Math.random() * 100,
    color: confettiColors[i % confettiColors.length],
    delay: Math.random() * 0.5,
    duration: 2.2 + Math.random() * 1.8,
    shape: Math.random() > 0.5 ? 'circle' : 'rect',
  })));   // 축하 연출 한 번(마운트)마다 한 번만 뽑는다

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      style={{
        position: 'fixed', inset: 0, zIndex: 3000, pointerEvents: 'none', overflow: 'hidden',
        background: isLegendary ? 'rgba(10,5,25,0.65)' : 'rgba(0,0,0,0.55)',
      }}
    >
      {/* 방사형 골드/무지개 버스트 */}
      <motion.div
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: [0, 1.4, 1.1], opacity: [0, 1, 0.65] }}
        transition={{ duration: 1, ease: 'easeOut' }}
        style={{
          position: 'absolute', top: '38%', left: '50%', width: 560, height: 560,
          transform: 'translate(-50%,-50%)', borderRadius: '50%',
          background: isLegendary
            ? 'conic-gradient(from 0deg, #FF6B6B, #FFD93D, #6BCB77, #4D96FF, #9B59B6, #FF6BAF, #FF6B6B)'
            : `radial-gradient(circle, ${alpha(stageColor, 'bb')} 0%, transparent 70%)`,
          filter: 'blur(32px)',
        }}
      />
      {/* 전설화 전용 이중 링 */}
      {isLegendary && (
        <motion.div
          initial={{ scale: 0.4, opacity: 0, rotate: 0 }}
          animate={{ scale: [0.4, 1.3, 1], opacity: [0, 0.9, 0.5], rotate: 360 }}
          transition={{ duration: 1.6, ease: 'easeOut' }}
          style={{
            position: 'absolute', top: '38%', left: '50%', width: 420, height: 420,
            transform: 'translate(-50%,-50%)', borderRadius: '50%',
            border: '3px solid #FFD700aa', boxShadow: '0 0 40px 10px #FFD70066',
          }}
        />
      )}
      {confetti.map(c => <ConfettiPiece key={c.id} {...c} />)}
    </motion.div>
  );
}

// 단계별 상시 오라 효과 → components/PetAura.jsx(2026-12-09 개편: 궤도 입자·빛 번짐·발밑 그림자)
// ── PetCard ───────────────────────────────────────────────────────────
function PetCard({ user, data, isMe, today, onGoVillage, onVisitVillage, canCheer, onCheer, onReviveUser, diaryBonus = 0 }) {
  const stage = STAGES[Math.min(data.stage, STAGES.length-1)];
  const [particles, setParticles] = useState([]);
  const [bouncing, setBouncing]   = useState(false);

  const xpNeeded   = xpForLevel(data.stage, data.level); // [수정] 스테이지 인자 추가
  const xpPct      = Math.min(100, (data.xp / xpNeeded) * 100);
  const hasPoop    = !data.poopCleaned;
  const [nowMs]    = useState(() => Date.now());
  const vpNow      = isMe ? userPoop(data, nowMs).ts : [];
  const villageN   = vpNow.length;                         // 마을에 쌓인 똥(없으면 0)
  const villageDirty = dirtyCount(vpNow, nowMs);           // 그중 12시간 넘은(오염) 똥 → XP 획득률 감소
  const mult       = streakMult(data.streak);
  const weightColor = data.weight >= 90 ? '#E53935' : data.weight >= 70 ? '#FF9800' : '#78909C';

  const isDead      = !!data.isDead;
  // [신규] 사망 임박/응원 유예 상태 — 주인은 방문하면 lastVisitDate가 오늘이 되므로 이 배너는 사실상 "상대방이 보는 카드"에서만 뜬다
  const missed      = missedDaysOf(data, today);
  const grace       = graceOf(data);
  const daysLeft    = DEATH_DAYS + grace - missed;               // 1이면 "오늘이 마지막 날"
  const atRisk      = !isDead && missed >= GRACE_MIN_MISSED && daysLeft >= 1;
  const canGraceNow = !isMe && canCheer && atRisk && grace < GRACE_CAP;
  const thanks      = isMe && !isDead && data.graceThanks?.date === today ? data.graceThanks : null;
  const canInteract = isMe && !isDead && data.todayInteracted !== today;
  const feedsLeft   = BASE_FEEDS + diaryBonus - feedsUsedToday(data, today);
  const snackLeft   = BASE_SNACKS + diaryBonus - (data.todaySnack ?? 0);
  const [petImgFailed, setPetImgFailed] = useState(false); // [신규] 사진 로드 실패 시 이모지로 자동 대체
  useEffect(() => { setPetImgFailed(false); }, [data.stage]); // 진화하면 새 사진으로 다시 시도

  const spawnParticles = (list) => {
    setParticles(list.map((emoji, i) => ({ id: Date.now()+i, emoji, offsetX: (i - (list.length-1)/2)*22, delay: i*0.08 })));
    setTimeout(() => setParticles([]), 1000);
  };

  const handleCheer = () => {
    if (!canCheer) return;
    spawnParticles(['🎉','💖','✨']);
    setBouncing(true); setTimeout(() => setBouncing(false), 550);
    onCheer();
  };

  return (
    <Box sx={{
      flex: 1, minWidth: 0, borderRadius: '14px', p: '10px 8px', textAlign: 'center',
      bgcolor: isMe ? `${alpha(stage.color, '12')}` : B.surface,
      border: `1.5px solid ${isMe ? alpha(stage.color, '44') : alpha(B.dark, '0d')}`,
      position: 'relative',
      display: 'flex', flexDirection: 'column',
      // 한글은 기본 word-break가 글자 단위로 끊어서 "최근 성장 추이" 같은 단어가
      // "최근 성장 추"/"이"로 쪼개짐 — keep-all로 단어(공백) 단위로만 줄바꿈되게.
      wordBreak: 'keep-all', overflowWrap: 'break-word',
    }}>
      {/* 내 뱃지 */}
      {isMe && (
        <Box sx={{ position: 'absolute', top: -8, left: '50%', transform: 'translateX(-50%)', px: 1, py: '1px', borderRadius: '999px', bgcolor: stage.color }}>
          <Typography sx={{ fontSize: '0.48rem', color: 'white', fontFamily: "'Noto Sans KR',sans-serif", fontWeight: 700 }}>나</Typography>
        </Box>
      )}

      {/* 펫 이모지 */}
      <Box sx={{ position: 'relative', display: 'inline-block', mb: '4px' }}>
          {!isDead && (
            <PetAura
              stageIndex={data.stage}
              user={user}
              color={stage.color}
              level={data.level}
              nextColor={STAGES[data.stage + 1]?.color}
            />
          )}
        <AnimatePresence>
          {particles.map(p => <FloatingParticle key={p.id} {...p} />)}
        </AnimatePresence>
        <motion.div
          animate={bouncing ? { scale: [1, 1.4, 0.88, 1.12, 1], rotate: [0, 14, -14, 6, 0] } : {}}
          transition={{ duration: 0.5 }}
          style={{ lineHeight: 1, userSelect: 'none', display: 'inline-block', position: 'relative', zIndex: 1 }}
        >
          {data.health <= 0
            ? <Box component="span" sx={{ fontSize: '64px' }}>💀</Box>
            : data.stage === 0
              ? <EggWithCracks level={data.level} isChubby={data.weight >= 70} image={stage.image} />
              : (stage.image && !petImgFailed
                  ? <Box
                      component="img"
                      src={stage.image}
                      alt={stage.name}
                      onError={() => setPetImgFailed(true)}
                      sx={{
                        width: data.weight >= 70 ? 74 : 64,
                        height: data.weight >= 70 ? 74 : 64,
                        objectFit: 'contain', display: 'block', userSelect: 'none',
                      }}
                    />
                  : <Box component="span" sx={{ fontSize: data.weight >= 70 ? '74px' : '64px' }}>{stage.emoji}</Box>
                )
          }
        </motion.div>
        {hasPoop && (
          <Box sx={{ position: 'absolute', bottom: -2, right: -8, fontSize: '14px', animation: 'bellShake 1.2s ease-in-out 4' }}>💩</Box>
        )}
      </Box>

      {/* 이름 + 단계 뱃지 한 줄 */}
      <Stack direction="row" justifyContent="center" alignItems="center" gap={0.5} sx={{ mb: '3px' }}>
        <Typography sx={{ fontFamily: "'Jua',sans-serif", fontSize: '0.82rem', color: stage.color, lineHeight: 1 }}>
          {user}
        </Typography>
        <Box sx={{ px: '5px', py: '1px', borderRadius: '999px', bgcolor: `${alpha(stage.color, '20')}` }}>
          <Typography sx={{ fontSize: '0.72rem', color: stage.color, fontFamily: "'Noto Sans KR',sans-serif", fontWeight: 700, lineHeight: 1 }}>
            Lv.{data.level}
          </Typography>
        </Box>
      </Stack>

      {/* 단계명 */}
      <Typography sx={{ fontSize: '0.72rem', color: stage.color, fontFamily: "'Noto Sans KR',sans-serif", fontWeight: 700, mb: '5px', opacity: 0.8 }}>
        {stage.name}
      </Typography>

      {/* XP 바 */}
      <Stack direction="row" justifyContent="space-between" sx={{ mb: '2px' }}>
        <Typography sx={{ fontSize: '0.5rem', color: alpha(B.dark, '66'), fontFamily: "'Noto Sans KR',sans-serif" }}>XP</Typography>
        <Typography sx={{ fontSize: '0.72rem', color: stage.color, fontFamily: "'Jua',sans-serif" }}>{data.xp}/{xpNeeded}</Typography>
      </Stack>
      <Box sx={{ height: 5, borderRadius: 3, bgcolor: `${alpha(stage.color, '22')}`, overflow: 'hidden', mb: '8px' }}>
        <motion.div
          initial={{ scaleX: 0 }} animate={{ scaleX: xpPct/100 }}
          transition={{ duration: 0.7, ease: 'easeOut', delay: 0.1 }}
          style={{ height: '100%', width: '100%', transformOrigin: 'left',
            background: `linear-gradient(to right, ${alpha(stage.color, '88')}, ${stage.color})`, borderRadius: 3 }}
        />
      </Box>

      {/* 스탯 2×2 그리드 */}
      <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '5px 6px', mb: '7px' }}>
        <MiniStat emoji="❤️" label="애정"   value={data.love}   color="#FF6B9D" />
        <MiniStat emoji="🍔" label="배고픔" value={data.hunger} color="#FF9A3C" />
        <MiniStat emoji="💚" label="건강"   value={data.health} color="#43A047" />
        <MiniStat emoji="⚖️" label="체중"   value={Math.min(OBESE_LIMIT, data.weight)} color={weightColor} />
      </Box>

      {/* 스트릭 */}
      <Typography sx={{
        fontSize: '0.72rem', mb: '8px', fontFamily: "'Noto Sans KR',sans-serif",
        fontWeight: mult > 1 ? 700 : 400,
        color: mult > 1 ? '#FF6B35' : alpha(B.dark, '44'),
      }}>
        🔥 {data.streak}일 연속{mult > 1 ? ` ×${mult}` : ''}
      </Typography>

      {/* [신규] 미니 XP 히스토리 그래프 — 여백을 채우고 성장 추이를 보여줌 */}
      <XPHistorySparkline history={data.xpHistory} color={stage.color} />

      {/* [신규] 사망 안내 문구 (5일 이상 미접속) */}
      {isDead && (
        <Box sx={{ p: '6px 8px', borderRadius: '8px', bgcolor: '#00000008', border: `1px solid ${alpha(B.dark, '18')}`, mb: '8px' }}>
          <Typography sx={{ fontSize: '0.72rem', color: alpha(B.dark, '99'), fontFamily: "'Noto Sans KR',sans-serif", fontWeight: 700, lineHeight: 1.5 }}>
            💀 {DEATH_DAYS + graceOf(data)}일 동안 돌봄을 받지 못해 떠났어요.{graceOf(data) > 0 ? ` (${data.graceFrom || '상대'}의 응원으로 ${graceOf(data)}일 더 버텼어요)` : ''}{isMe ? ' 아래 버튼으로 다시 살릴 수 있어요.' : ''}
          </Typography>
        </Box>
      )}

      {/* [신규] 되살리기 — 알로 초기화하지 않고 죽은 시점의 stage를 유지, 레벨은 70%(올림)만 남기고 부활 */}
      {isDead && isMe && (
        <Button size="small" onClick={() => onReviveUser(user)}
          sx={{
            width: '100%', borderRadius: '999px', fontSize: '0.72rem', py: '5px', mb: '8px',
            bgcolor: stage.color, color: 'white',
            fontFamily: "'Noto Sans KR',sans-serif", fontWeight: 700,
            boxShadow: `0 2px 8px ${alpha(stage.color, '44')}`,
            '&:hover': { bgcolor: alpha(stage.color, 'dd') },
            '&:active': { transform: 'scale(0.96)' },
          }}>
          💗 되살리기 ({stage.name} Lv.{data.level}→Lv.{reviveLevelFor(data.level)})
        </Button>
      )}

      {/* [신규] 응원 덕에 버티고 돌아온 날의 안내 (내 카드) */}
      {thanks && (
        <Box sx={{ p: '5px 8px', borderRadius: '8px', bgcolor: alpha('#FF6B9D', '14'), border: `1px solid ${alpha('#FF6B9D', '55')}`, mb: '8px' }}>
          <Typography sx={{ fontSize: '0.72rem', color: '#C2185B', fontFamily: "'Noto Sans KR',sans-serif", fontWeight: 700, lineHeight: 1.4 }}>
            💗 {thanks.from || '상대'}의 응원으로 {thanks.days === 1 ? '하루' : `${thanks.days}일`} 더 버텼어요!
          </Typography>
        </Box>
      )}

      {/* [신규] 사망 임박 / 응원 유예 상태 (상대방 카드) */}
      {!isMe && atRisk && (
        <Box sx={{
          p: '5px 8px', borderRadius: '8px', mb: '8px',
          bgcolor: daysLeft <= 1 ? '#E5393514' : '#FF980014',
          border: `1px solid ${daysLeft <= 1 ? '#E5393555' : '#FF980055'}`,
        }}>
          <Typography sx={{ fontSize: '0.72rem', color: daysLeft <= 1 ? '#C62828' : '#E65100', fontFamily: "'Noto Sans KR',sans-serif", fontWeight: 700, lineHeight: 1.45 }}>
            {daysLeft <= 1
              ? `🚨 ${missed}일째 혼자예요! 오늘 안 오면 떠나요`
              : `⚠️ ${missed}일째 혼자 있어요 · ${daysLeft}일 안에 안 오면 떠나요`}
          </Typography>
          {grace > 0 && (
            <Typography sx={{ fontSize: '0.72rem', color: '#C2185B', fontFamily: "'Noto Sans KR',sans-serif", fontWeight: 700, lineHeight: 1.45, mt: '2px' }}>
              💗 {data.graceFrom || '응원'}의 응원으로 {grace}일 더 버티는 중{grace >= GRACE_CAP ? ' (최대)' : ''}
            </Typography>
          )}
        </Box>
      )}

      {/* 오늘 체크인 표시 (상대방) */}
      {!isMe && !isDead && (
        <Typography sx={{ fontSize: '0.72rem', color: alpha(B.dark, '44'), fontFamily: "'Noto Sans KR',sans-serif", mb: '6px' }}>
          {hasPoop ? <span style={{ color:'#E65100', fontWeight:700 }}>💩 치워야 해요!</span> : (data.todayFed === today ? '✅ 오늘 돌봄 완료' : '⬜ 아직 안 돌봄')}
        </Typography>
      )}

      {/* 내 액션 버튼 — mt:auto로 카드 하단에 고정(상대방 카드는 버튼이 하나뿐이라
          내용이 짧게 끝나는데, 두 카드 높이는 flex stretch로 같아서 아래에 빈 공간이
          크게 남았음 — 액션 영역을 항상 바닥에 붙여서 자연스럽게 보이게 함) */}
      {isMe && (
        <Stack gap="5px" sx={{ mt: 'auto', pt: '8px' }}>
          {/* 돌보기(쓰다듬기·밥·간식·응가)는 마을에서 한다 — 여기선 오늘 남은 횟수만 보여준다 */}
          {!isDead && (
            <Box sx={{ p: '6px 8px', borderRadius: '10px', bgcolor: alpha(B.pants, '0c'), border: `1px solid ${alpha(B.pants, '22')}`, textAlign: 'left' }}>
              <Typography sx={{ fontSize: '0.72rem', lineHeight: 1.5, fontFamily: "'Noto Sans KR',sans-serif", fontWeight: 700, color: alpha(B.dark, 'bb') }}>
                오늘 남은 돌봄
              </Typography>
              <Typography sx={{ fontSize: '0.72rem', lineHeight: 1.5, fontFamily: "'Noto Sans KR',sans-serif", color: alpha(B.dark, '99') }}>
                {stage.btnLabel ? `${stage.btnEmoji} ${canInteract ? '가능' : '완료'} · ` : ''}🍚 {Math.max(0, feedsLeft)} · 🍪 {Math.max(0, snackLeft)}
              </Typography>
              {hasPoop && <Typography sx={{ fontSize: '0.72rem', lineHeight: 1.5, fontFamily: "'Noto Sans KR',sans-serif", fontWeight: 700, color: '#E65100' }}>💩 응가가 있어요!</Typography>}
              {villageN > 0 && <Typography sx={{ fontSize: '0.72rem', lineHeight: 1.5, fontFamily: "'Noto Sans KR',sans-serif", color: '#E65100' }}>🧹 마을 똥 {villageN}개{villageDirty > 0 ? ` (오염 ${villageDirty})` : ''}</Typography>}
              {villageDirty > 0 && (
                <Typography role="status" sx={{ mt: '3px', px: '6px', py: '2px', borderRadius: '8px', bgcolor: alpha('#6D4C41', '18'), fontSize: '0.74rem', lineHeight: 1.45, fontFamily: "'Noto Sans KR',sans-serif", fontWeight: 700, color: '#5D4037' }}>
                  🪰 XP 획득 −{Math.round(xpPenaltyFor(villageDirty) * 100)}%
                </Typography>
              )}
            </Box>
          )}
          {!isDead && (
            <Button size="small" onClick={onGoVillage}
              sx={{ borderRadius: '999px', fontSize: '0.8rem', py: '7px', minHeight: 44, bgcolor: stage.color, color: 'white', fontFamily: "'Jua',sans-serif",
                boxShadow: `0 2px 8px ${alpha(stage.color, '44')}`, '&:hover': { bgcolor: alpha(stage.color, 'dd') }, '&:active': { transform: 'scale(0.96)' } }}>
              🏡 마을에서 돌보기
            </Button>
          )}

          {/* 일기 보너스 — 오늘 쓴 일기 1편당 밥·간식 +1회(최대 DIARY_BONUS_CAP편). 받은 날에만 한 줄(안 썼을 때의 '쓰면 늘어나요' 설명은 뺐다) */}
          {!isDead && diaryBonus > 0 && (
            <Box sx={{
              p: '4px 8px', borderRadius: '8px',
              bgcolor: alpha(B.pants, '14'),
              border: `1px solid ${alpha(B.pants, '44')}`,
            }}>
              <Typography sx={{
                fontSize: '0.72rem', lineHeight: 1.4, fontFamily: "'Noto Sans KR',sans-serif",
                fontWeight: 700,
                color: B.pants,
              }}>
                {`📝 오늘 기록 써서 밥·간식 +${diaryBonus}!${diaryBonus >= DIARY_BONUS_CAP ? ' (오늘 최대)' : ''}`}
              </Typography>
            </Box>
          )}

          {data.weight >= 90 && (
            // 경고 메시지(버튼 아님) — 점선 테두리는 실제 버튼과
            // 헷갈리므로 쓰지 않고, 왼쪽 색 바로 "눌리지 않는 안내"임을 표시
            <Box sx={{
              p: '5px 8px', borderRadius: '8px', bgcolor: '#FFF3E015',
              borderLeft: '3px solid #FF9800', border: '1px solid #FF980033', borderLeftWidth: '3px',
            }}>
              <Typography sx={{ fontSize: '0.72rem', color: '#E65100', fontFamily: "'Noto Sans KR',sans-serif", fontWeight: 700, lineHeight: 1.4 }}>
                {data.weight >= OVERFED_AT ? '🚨 너무 많이 먹었어요! 이대로면 내일 몸이 아파요' : '🚨 비만 위험! 간식 그만 줘요'}
              </Typography>
            </Box>
          )}
        </Stack>
      )}

      {/* [신규] 파트너 펫에게 응원 보내기 — 하루 1회, 상대 애정+XP 즉시 반영.
          mt:auto로 카드 하단 고정(위 액션 영역 주석 참고) */}
      {!isMe && (
        <Button size="small" onClick={handleCheer} disabled={!canCheer}
          startIcon={<CelebrationIcon sx={{ fontSize: '0.9rem' }} />}
          sx={{
            width: '100%', borderRadius: '999px', fontSize: '0.72rem', py: '5px', mt: '4px',
            bgcolor: canCheer ? '#FFD70020' : 'transparent',
            border: `1.5px solid ${canCheer ? '#FFC107aa' : alpha(B.dark, '0e')}`,
            color: canCheer ? '#B8860B' : alpha(B.dark, '2a'),
            fontFamily: "'Noto Sans KR',sans-serif", fontWeight: 700,
            '&:hover': { bgcolor: '#FFD70035' },
            '&.Mui-disabled': { color: alpha(B.dark, '1a') },
          }}>
          응원 보내기{isDead ? ' (되돌리기 필요)' : (!canCheer ? ' (완료)' : (canGraceNow ? ' · 하루 더 버텨요 💗' : ''))}
        </Button>
      )}
      {/* 상대 마을로 놀러가기 — 이름은 카드의 user(= 상대)라서 로그인한 사람에 따라 자동으로 바뀐다 */}
      {!isMe && onVisitVillage && (
        <Button size="small" onClick={onVisitVillage}
          sx={{ width: '100%', borderRadius: '999px', fontSize: '0.8rem', py: '7px', mt: '6px', minHeight: 44, bgcolor: B.pants, color: 'white', fontFamily: "'Jua',sans-serif",
            boxShadow: `0 2px 8px ${alpha(B.pants, '44')}`, '&:hover': { bgcolor: alpha(B.pants, 'dd') }, '&:active': { transform: 'scale(0.96)' } }}>
          🏡 {user} 마을로 놀러가기
        </Button>
      )}
    </Box>
  );
}

// ── 메인 ─────────────────────────────────────────────────────────────
// ── 돌봄 상태 공용 훅(2026-12-01) ─────────────────────────────────────
// 햄찌 탭과 마을(/village)이 같은 상태·같은 보상 로직을 쓴다. CareLayout이 이 훅을 한 번만 호출해 Context로 내려주므로
// 한쪽에서 한 행동이 다른 쪽에 바로 반영된다. 보상(XP/코인/수치)과 하루 한도는 handleAction 한 곳에만 있다.
function useHamsterCare(currentUser) {
  const [allData, setAllData] = useState(null);
  const allRef = useRef(null);                      // 항상 최신 값 — 빠른 연속 탭이 낡은 값으로 한도를 넘지 않게 핸들러는 이걸 읽는다
  const commit = (next) => { allRef.current = next; setAllData(next); };
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false); // [신규] 초기 로드 실패 시 무한 로딩 대신 재시도 UI 표시
  const [retryKey, setRetryKey] = useState(0);        // [신규] 값 변경 시 아래 useEffect를 재실행해 재시도
  const retryInFlightRef = useRef(false); // 재시도 버튼 연타로 생기는 중복 요청(XP/스트릭 중복 적용) 방지
  const activeRetryKeyRef = useRef(0);    // 이전 재시도 결과가 늦게 도착해도 최신 재시도 결과만 반영
  const [evolved, setEvolved] = useState(null); // [수정] { name, color, isLegendary } | null
  const [diaryCount, setDiaryCount] = useState(0); // [신규] 오늘 내가 쓴 일기 편수 → 밥/간식 보너스(최대 DIARY_BONUS_CAP)
  const diaryBonus = diaryBonusFor(diaryCount);
  const [coinGain, setCoinGain] = useState(null);   // { n, key } — 코인 위에 잠깐 뜨는 +N
  const showCoinGain = (n) => setCoinGain({ n, key: Date.now() });
  useEffect(() => { if (!coinGain) return; const t = setTimeout(() => setCoinGain(null), 1400); return () => clearTimeout(t); }, [coinGain]);
  const shakeControls = useAnimation(); // [신규] 진화 시 위젯을 흔드는 스크린쉐이크 제어
  const today   = toIso();
  const docRef  = doc(db, 'couple_tamagotchi', COUPLE_ID);
  const otherUser = USERS.find(u => u !== currentUser) ?? '';

  // [신규] 진화 축하 트리거: 배너+오버레이+컨페티 표시 및 스크린쉐이크 실행
  const celebrateEvolution = (stageIndex) => {
    const st = STAGES[stageIndex];
    if (!st) return;
    const isLegendary = stageIndex === STAGES.length - 1;
    setEvolved({ name: st.name, color: st.color, isLegendary });
    try {   // 흔들 위젯이 마운트돼 있지 않으면(마을 화면) 건너뛴다
      shakeControls.start({
        x: [0, -12, 12, -10, 10, -6, 6, -3, 3, 0],
        transition: { duration: isLegendary ? 0.75 : 0.55, ease: 'easeInOut' },
      });
    } catch { /* not mounted */ }
  };

  useEffect(() => {
    if (!evolved) return;
    const t = setTimeout(() => setEvolved(null), evolved.isLegendary ? 6000 : 5000);
    return () => clearTimeout(t);
  }, [evolved]);

  // 앱을 켜 둔 채 날짜가 바뀌면(자정) 로드 평가(하루 첫 방문·체중·벌칙)를 조용히 다시 돌린다 — 화면은 그대로 두고 값만 바꾼다
  const loadedDayRef = useRef(today);
  const silentRef = useRef(false);
  useEffect(() => {
    const check = () => {
      if (document.visibilityState === 'hidden' || retryInFlightRef.current) return;
      if (toIso() === loadedDayRef.current) return;
      retryInFlightRef.current = true; silentRef.current = true;
      setRetryKey((k) => k + 1);
    };
    const t = setInterval(check, 60000);
    document.addEventListener('visibilitychange', check);
    window.addEventListener('focus', check);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', check); window.removeEventListener('focus', check); };
  }, []);

  useEffect(() => {
    const myKey = retryKey;
    activeRetryKeyRef.current = myKey;
    const silent = silentRef.current; silentRef.current = false;
    loadedDayRef.current = today;
    (async () => {
      if (!silent) setLoading(true);
      setLoadError(false);
      try {
        const snap = await getDoc(docRef);
        const raw  = snap.exists() ? snap.data() : {};
        const evaluated = {};
        for (const u of USERS) evaluated[u] = evaluateOnLoad(raw[u] ?? null, today, u === currentUser);

        const me = evaluated[currentUser];
        let visitCoin = false;
        if (!me.isDead && me.lastVisitDate !== today) {
          let updated     = { ...me, lastVisitDate: today, graceDays: 0, graceFrom: null };   // 연속 방문은 여기서 안 센다(markStreak — 미니룸에서 뭐라도 한 날만)
          // 응원 덕에 버티고 돌아왔다면 그날 한 번 알려준다(유예는 방문과 함께 리셋)
          if (graceOf(me) > 0) updated.graceThanks = { from: me.graceFrom ?? '', days: graceOf(me), date: today };
          const prevStage = updated.stage;
          updated = applyXp(updated, 10, xpMultOf(me, Date.now()));
          updated.coins = coinsOf(me) + COIN.visit; visitCoin = true;
          if (updated._evolved && updated.stage > prevStage) celebrateEvolution(updated.stage);
          delete updated._evolved;

          // [신규] 오늘 방문 시점의 누적 진행치를 히스토리에 기록 (최근 14개만 유지, 그래프는 최근 7개만 표시)
          const progressValue = totalProgressXP(updated);
          updated = { ...updated, xpHistory: [...(updated.xpHistory || []), { date: today, value: progressValue }].slice(-14) };

          evaluated[currentUser] = updated;
        }

        // 더 최신 재시도가 이미 시작됐다면 이 응답은 버린다(중복 XP/진화 연출 방지)
        if (activeRetryKeyRef.current !== myKey) return;

        commit(evaluated);
        const payload = {};
        for (const u of USERS) payload[u] = withoutMoney(evaluated[u]);
        if (visitCoin) payload[currentUser].coins = increment(COIN.visit);
        await setDoc(docRef, { ...payload, updatedAt: serverTimestamp() }, { merge: true });
        if (visitCoin) showCoinGain(COIN.visit);
        syncGuest();   // 저장이 끝난 뒤에 — 상대가 준 밥을 한 번만 반영
        purgeNamelessPets(db, docRef, currentUser).then((r) => {   // 구매 버그(1.0.166~173)로 생긴 이름 없는 가짜 햄찌 정리 — 내 문서의 pets만, 지운 값은 petsRemoved에 기록
          if (r.removed?.length) { console.info('가짜 햄찌 정리:', JSON.stringify(r.removed)); patchMe({ pets: r.pets }); }
        }).catch((e) => console.error('가짜 햄찌 정리 오류:', e))
          .then(() => refundOldBgs(db, docRef, currentUser))   // 예전 창밖 풍경(노을·밤하늘·숲·별빛)을 산 사람에게 그 값을 한 번만 돌려준다(트랜잭션, 내 문서만)
          .then((r) => { if (r?.ok) { patchMe(r.user); showCoinGain(r.coins); } })
          .catch((e) => console.error('배경 환불 오류:', e))
          .then(() => growBabies(db, docRef, currentUser, today))   // 입양 아기 햄찌: 오늘 들어온 점수 +1(하루 1번, 내 문서의 pets만)
          .then((r) => { if (r?.ok) patchMe({ pets: r.pets }); })
          .catch((e) => console.error('아기 햄찌 성장 오류:', e));
      } catch (e) {
        if (activeRetryKeyRef.current !== myKey) return;
        console.error('타마고치 로드 오류:', e);
        if (silent) loadedDayRef.current = '';   // 날짜 넘김 재로드 실패 — 화면은 그대로, 다음 확인 때 다시
        else setLoadError(true);
      } finally {
        if (activeRetryKeyRef.current === myKey) {
          setLoading(false);
          retryInFlightRef.current = false;
        }
      }
    })();
  }, [retryKey]);

  useEffect(() => {
    let alive = true;
    fetchTodayDiaryCount(db, currentUser, today).then(n => { if (alive) setDiaryCount(n); });
    return () => { alive = false; };
  }, [currentUser, today]);

  const handleAction = async (action, opts = {}) => {
    const allData = allRef.current; if (!allData) return;
    let data = { ...allData[currentUser] };
    const prevStage = data.stage;
    let coinsEarned = 0;   // 이 행동으로 번 코인(XP와 같은 행동에 같이 붙는다)
    let villageCleared = false;

    // [신규] 사망 상태에서는 액션 무시 (되돌리기는 handleResetPet이 별도로 처리)
    if (data.isDead) return;
    const xm = xpMultOf(data, Date.now());   // 마을 똥 오염 계수 — 이번에 얻는 XP에만 곱한다

    if (action === 'interact') {
      if (data.todayInteracted === today || !STAGES[data.stage]?.btnLabel) return;   // 하루 1번(마을·햄찌 탭 어디서 눌러도 한 번)
      data = applyXp(data, 5, xm);
      data.love = Math.min(100, data.love+15);
      data.health = Math.min(100, data.health+3); // [추가] 소량 건강 회복
      data.todayInteracted = today;
      coinsEarned = COIN.interact;
    } else if (action === 'feed') {
      const used = feedsUsedToday(data, today);
      if (used >= BASE_FEEDS + diaryBonus) return; // 연타/중복 요청 방지 (버튼도 막혀 있음)
      data.hunger = Math.min(100, data.hunger+30); data.weight = Math.min(WEIGHT_MAX, data.weight+FEED_WEIGHT_GAIN);
      data.love   = Math.min(100, data.love+5);
      data.health = Math.min(100, data.health+5); // [추가] 소량 건강 회복
      data.todayFed = today;
      data.todayFeedDate = today; data.todayFeedCount = used + 1;
      data.nextPoopTime = Date.now() + (6 + Math.random()*6) * 3600000;
      data = applyXp(data, 3, xm);
      coinsEarned = COIN.feed;
    } else if (action === 'snack') {
      if ((data.todaySnack ?? 0) >= BASE_SNACKS + diaryBonus) return;
      data.hunger = Math.min(100, data.hunger+20); data.weight = Math.min(WEIGHT_MAX, data.weight+SNACK_WEIGHT_GAIN);
      data.love   = Math.min(100, data.love+30);
      data.todaySnack = (data.todaySnack ?? 0) + 1;
      data.lastSnackDate = today; // [버그 수정] 날짜 기록 (자정 지나면 자동 리셋되도록)
      data = applyXp(data, 2, xm);
      coinsEarned = COIN.snack;
    } else if (action === 'cleanPoop') {
      // 카드의 응가(밥 뒤 6~12시간)는 예전 그대로 건강+XP+코인. opts.scope === 'card'면 카드 응가만.
      // 기본(scope 없음, 지금은 호출처 없음)은 마을 똥도 전부 치우되 보상은 없다(마을 똥 코인은 cleanVillagePoops 한 곳에서만).
      const hadCardPoop = !data.poopCleaned;
      const clearVillage = opts.scope !== 'card';
      if (!hadCardPoop && (!clearVillage || villagePoopNow(data, Date.now()) === 0)) return;
      if (hadCardPoop) {
        data.poopCleaned = true; data.poopDate = null; data.poopPenalty = null; data.health = Math.min(100, data.health+10);
        data = applyXp(data, 2, xm);
        coinsEarned = COIN.cleanPoop;
      }
      if (clearVillage) { data.villagePoop = removePoops(data, Date.now(), 'all').vp; villageCleared = true; }
    } else return;

    data = markStreak(data, today);   // 여기까지 왔으면 실제로 돌본 것 → 오늘 연속 방문 인정(하루 1번만 +1)

    if (data._evolved && data.stage > prevStage) celebrateEvolution(data.stage);
    delete data._evolved;

    if (coinsEarned) data.coins = coinsOf(data) + coinsEarned;   // 화면용(저장은 아래 increment)
    commit({ ...allData, [currentUser]: data });
    if (coinsEarned) showCoinGain(coinsEarned);
    const toWrite = withoutMoney(data);
    if (coinsEarned) toWrite.coins = increment(coinsEarned);
    if (villageCleared) toWrite.villagePoop = data.villagePoop;
    await setDoc(docRef, { [currentUser]: toWrite, updatedAt: serverTimestamp() }, { merge: true });
  };

  // [신규] 지정한 유저의 펫을 알로 되돌림. 버튼은 본인 카드에서만 노출되지만
  // targetUser로 본인/파트너 어느 쪽이든 초기화할 수 있도록 일반화.
  const handleResetPet = async (targetUser) => {
    const allData = allRef.current; if (!allData) return;
    const resetData = makeDefault();
    resetData.lastVisitDate = today; // 되돌린 오늘은 이미 방문한 것으로 처리
    const prevU = allData[targetUser];
    const newAllData = { ...allData, [targetUser]: { ...resetData, ...keepMoney(prevU) } };   // 코인·소유품은 알로 돌아가도 그대로
    commit(newAllData);
    await setDoc(docRef, { [targetUser]: resetData, updatedAt: serverTimestamp() }, { merge: true });
  };

  // [신규] 사망한 펫을 알이 아니라 죽은 시점의 stage를 유지한 채 되살림. 레벨은 70%(올림)만 남기고 XP는 0부터.
  // (예전엔 stage Lv.1로 초기화 — 진화 직전에 죽으면 수백 XP가 날아가 너무 가혹했음)
  // xpHistory는 유지해 성장 그래프가 끊기지 않게 함. (알로 되돌리기와 달리 진화 단계는 보존)
  // 바이탈/오늘 기록 등 게임 상태 필드는 makeDefault()로 새로 채우되, ...prev를 먼저 펼쳐서
  // makeDefault에 없는 필드(예: xpScaleVer 같은 보정 표식, 예전 버전 필드)는 지워지지 않게 한다.
  // 응원 기록(lastCheerSentDate)은 "내가 보낸 기록"이라 되살려도 초기화하지 않는다(하루 1회 제한 우회 방지).
  const handleRevivePet = async (targetUser) => {
    const allData = allRef.current; if (!allData) return;
    const prev = allData[targetUser];
    const revived = {
      ...withoutMoney(prev),
      ...makeDefault(),
      stage: prev.stage,
      level: reviveLevelFor(prev.level),
      xpHistory: prev.xpHistory,
      lastCheerSentDate: prev.lastCheerSentDate ?? null,
      lastVisitDate: today,
    };
    const newAllData = { ...allData, [targetUser]: { ...revived, ...keepMoney(prev) } };
    commit(newAllData);
    await setDoc(docRef, { [targetUser]: revived, updatedAt: serverTimestamp() }, { merge: true });
  };

  // [신규] 파트너에게 응원 보내기: 파트너 애정+XP 즉시 반영, 나는 하루 1회만 가능
  const handleCheer = async () => {
    const allData = allRef.current; if (!allData) return;
    const me = allData[currentUser];
    if (me.lastCheerSentDate === today) return;
    if (me.isDead) return; // 내 펫이 사망 상태면 응원도 보낼 수 없음

    let partnerData = { ...allData[otherUser] };
    if (partnerData.isDead) return; // 사망한 파트너 펫에는 응원 불가 (되돌리기 먼저 필요)
    const prevPartnerStage = partnerData.stage;
    partnerData.love = Math.min(100, partnerData.love + 20);
    partnerData.health = Math.min(100, partnerData.health + 5);
    partnerData = applyXp(partnerData, 4);
    if (partnerData._evolved && partnerData.stage > prevPartnerStage) {
      celebrateEvolution(partnerData.stage);
    }
    delete partnerData._evolved;

    // [신규] 응원으로 사망 유예(+1일, 상한 GRACE_CAP, 주인이 방문하면 리셋) — 조건은 applyCheerGrace 참고
    partnerData = applyCheerGrace(partnerData, currentUser, today);

    const meUpdated = { ...me, lastCheerSentDate: today };

    commit({ ...allData, [currentUser]: meUpdated, [otherUser]: partnerData });
    // 필드 단위로만 쓴다(merge:true는 중첩 맵을 필드별로 병합) — 주인이 그 사이 다른 기기에서 방문했을 때
    // 오래된 전체 데이터(lastVisitDate 등)로 방문 기록을 덮어써서 오히려 죽게 만드는 일을 막는다.
    await setDoc(docRef, {
      [currentUser]: { lastCheerSentDate: today },
      [otherUser]: {
        love: partnerData.love, health: partnerData.health,
        xp: partnerData.xp, level: partnerData.level, stage: partnerData.stage,
        graceDays: partnerData.graceDays ?? 0, graceFrom: partnerData.graceFrom ?? null,
        coins: increment(COIN.cheerReceived),   // 응원 받은 사람의 코인(받는 쪽 기기에서는 다음 로드 때 보인다)
      },
      updatedAt: serverTimestamp(),
    }, { merge: true });
  };


  // 마을 똥 손으로 치우기(탭 하나 / 버튼으로 전부). which = 똥 생성 시각 배열 또는 'all'.
  // 지금 상태(시간 계산)에서 그 똥들을 빼고 저장. 하나에 코인 +1(하루 POOP_COIN_DAY까지). 없는 똥은 무시 → 연타해도 한 번만.
  // 청소부가 치우는 건 저장하지 않는다(시간으로 계산되는 몫이라 쓸 필요가 없다).
  const cleanVillagePoops = (which) => {
    const all = allRef.current; if (!all) return;
    const me = all[currentUser]; if (!me || me.isDead) return;
    const r = removePoops(me, Date.now(), which); if (!r.removed) return;
    const g = poopCoinFor(me, today, r.removed);
    commit({ ...all, [currentUser]: { ...me, villagePoop: r.vp, poopCoin: g.poopCoin, ...(g.coins ? { coins: coinsOf(me) + g.coins } : {}) } });
    if (g.coins) showCoinGain(g.coins);
    setDoc(docRef, { [currentUser]: { villagePoop: r.vp, poopCoin: g.poopCoin, ...(g.coins ? { coins: increment(g.coins) } : {}) } }, { merge: true })
      .catch((e) => console.error('마을 똥 저장 오류:', e));
    markActive();
  };
  // 미니룸에서 뭐라도 한 날 = 연속 방문 인정(markStreak). 이미 오늘 셌으면 아무것도 안 쓴다. streak·streakDate 두 필드만 쓴다.
  const markActive = () => {
    const all = allRef.current; if (!all) return;
    const me = all[currentUser]; if (!me || me.isDead) return;
    const m = markStreak(me, today); if (m === me) return;
    commit({ ...all, [currentUser]: m });
    setDoc(docRef, { [currentUser]: { streak: m.streak, streakDate: m.streakDate } }, { merge: true })
      .catch((e) => console.error('연속 방문 저장 오류:', e));
  };
  // 마을 꾸미기 적용/해제(바닥·배경·물건 놓기/치우기). 산 것만 가능(planEquip). 돈과 무관, village 필드만 쓴다.
  const equip = (kind, id) => {
    const all = allRef.current; if (!all) return;
    const plan = planEquip(all[currentUser], kind, id); if (!plan.ok) return;
    commit({ ...all, [currentUser]: { ...all[currentUser], village: plan.village } });
    setDoc(docRef, { [currentUser]: { village: plan.village } }, { merge: true }).catch((e) => console.error('꾸미기 저장 오류:', e));
  };
  // 옷 입기·벗기(드레스룸) — 산 것만(planWear). outfit 맵을 통째로 바꿔야 벗은 부위가 지워지므로 updateDoc(필드 경로)로 쓴다. 돈과 무관.
  // justBought: 방금 산 것(구매 트랜잭션 결과가 화면 상태에 아직 안 들어왔을 수 있어서 소유로 쳐 준다 — 서버 판정은 아니고, 규칙상 outfit은 그냥 표시용 필드)
  // baby = true면 아기 옷장(<유저>.babyOutfit — 입양 햄찌들이 입는다)
  const wear = async (outfit, justBought = [], baby = false) => {
    const all = allRef.current; if (!all) return false;
    const me = all[currentUser]; const plan = planWear({ ...me, ownedItems: [...ownedOf(me), ...justBought] }, outfit, baby); if (!plan.ok) return false;
    const key = baby ? 'babyOutfit' : 'outfit';
    commit({ ...all, [currentUser]: { ...me, [key]: plan.outfit } });
    try { await updateDoc(docRef, { [`${currentUser}.${key}`]: plan.outfit }); return true; } catch (e) { console.error('옷 저장 오류:', e); return false; }
  };
  // 아기 햄찌 분유 주기(젖병이 있으면 하루 1번, 성장 점수 +1) — 트랜잭션(feedBabies)이 서버 값으로 판정
  const feedBaby = async () => {
    try { const r = await feedBabies(db, docRef, currentUser, today); if (r.pets) patchMe({ pets: r.pets }); if (r.ok) markActive(); return r; }
    catch (e) { console.error('분유 주기 오류:', e); return { ok: false, error: 'net' }; }
  };
  // 미니룸 꾸미기: 물건을 다른 칸으로 옮기거나 좌우로 뒤집는다(planArrangeFor). 돈과 무관, village 필드만 쓴다. 결과를 돌려줘 화면이 실패 이유를 보여 준다.
  const arrange = (id, change) => {
    const all = allRef.current; if (!all) return { ok: false };
    const plan = planArrangeFor(all[currentUser], id, change); if (!plan.ok) return plan;
    commit({ ...all, [currentUser]: { ...all[currentUser], village: plan.village } });
    setDoc(docRef, { [currentUser]: { village: plan.village } }, { merge: true }).catch((e) => console.error('배치 저장 오류:', e));
    return plan;
  };
  // 액자 거는 벽 바꾸기('l' 왼쪽 · 'r' 오른쪽). village.frameSide 한 필드만 쓴다
  const setFrameSide = (side) => {
    const all = allRef.current; if (!all) return false;
    const me = all[currentUser], plan = planFrameSide(me, side); if (!plan.ok) return false;
    commit({ ...all, [currentUser]: { ...me, village: plan.village } });
    setDoc(docRef, { [currentUser]: { village: { frameSide: side } } }, { merge: true }).catch((e) => console.error('액자 벽 저장 오류:', e));
    return true;
  };
  // 액자 사진 고르기(액자를 산 사람만). village.photo 한 필드만 쓴다. url = null이면 비우기
  const setPhoto = (url) => {
    const all = allRef.current; if (!all) return false;
    const me = all[currentUser]; if (!ownedOf(me).includes('frame') || (url !== null && !photoOk(url))) return false;
    const village = { ...villageOf(me), photo: url };
    commit({ ...all, [currentUser]: { ...me, village } });
    setDoc(docRef, { [currentUser]: { village: { photo: url } } }, { merge: true }).catch((e) => console.error('액자 사진 저장 오류:', e));
    return true;
  };
  // 상점 구매 결과를 화면 상태에 합친다(저장은 트랜잭션이 이미 했다)
  const patchMe = (u) => { const all = allRef.current; if (all) commit({ ...all, [currentUser]: { ...all[currentUser], ...u } }); };
  // 상대가 남긴 밥을 내 수치에 한 번만 반영(트랜잭션) — 로드 직후와 마을에 들어올 때 부른다. 화면 상태도 같이 갱신.
  const syncGuest = async () => {
    try {
      const r = await settleGuest(db, docRef, currentUser);
      if (r.ok && r.user) patchMe(r.user);
    } catch (e) { console.error('방문 흔적 정산 오류:', e); }
  };
  // 주인이 "다녀갔어요" 배너를 확인
  const markSeen = async () => {
    const g = allRef.current?.[currentUser]?.guest; if (!g) return;
    patchMe({ guest: { ...g, seen: true } });
    try { await markGuestSeen(db, docRef, currentUser, g.at); } catch (e) { console.error('확인 저장 오류:', e); }
  };
  // 상대 마을에 흔적(밥 주기/좋아요) — 쓰는 곳은 서버 트랜잭션 안의 상대 guest·내 visitSent뿐. 성공하면 상대에게 알림(푸시+알림함).
  const visit = async (kind) => {
    const r = await leaveTrace(db, docRef, currentUser, otherUser, kind, today);
    patchMe({ visitSent: r.sent ?? visitSentOf(allRef.current?.[currentUser], today) });
    if (r.ok) {
      const what = kind === 'feed' ? '햄찌에게 밥을 주고 갔어요 🍚' : '마을에 좋아요를 남기고 갔어요 💗';
      addDoc(collection(db, 'notifications'), { writer: currentUser, type: 'village_visit', content: `${currentUser}가 마을에 다녀갔어요 🏡 ${what}`, createdAt: serverTimestamp(), isRead: false })
        .catch((e) => console.error('다녀감 알림 오류:', e));
    }
    return r;
  };
  // 12/24~25 크리스마스 선물상자 — 코인은 서버 트랜잭션(claimXmasGift)이 하루 1번만 지급
  const claimXmas = async () => {
    try {
      const r = await claimXmasGift(db, docRef, currentUser);
      if (r.user) patchMe(r.user);
      if (r.ok) showCoinGain(r.coin);
      return r;
    } catch (e) { console.error('크리스마스 선물 오류:', e); return { ok: false, error: 'net' }; }
  };
  const retry = () => {
    if (retryInFlightRef.current) return;
    retryInFlightRef.current = true;
    setRetryKey(k => k + 1);
  };

  return { allData, loading, loadError, retry, evolved, diaryBonus, coinGain, shakeControls, today, docRef, otherUser,
    handleAction, handleResetPet, handleRevivePet, handleCheer, cleanVillagePoops, markActive, patchMe, equip, wear, feedBaby, arrange, setPhoto, setFrameSide, syncGuest, markSeen, visit, claimXmas, showCoinGain };
}

const CareContext = createContext(null);
const useCare = () => useContext(CareContext);

// 진화 축하 연출(전체 화면) — 어느 화면에서 돌봐도 뜨도록 CareLayout이 그린다
function EvolutionLayer({ evolved }) {
  return (
    <>
      {/* [수정] 진화 축하 연출: 전체화면 어둡게+골드/무지개 버스트+컨페티 비 */}
      <AnimatePresence>
        {evolved && <EvolutionCelebration stageColor={evolved.color} isLegendary={evolved.isLegendary} />}
      </AnimatePresence>

      {/* 진화 알림 배너 (강화 버전) */}
      <AnimatePresence>
        {evolved && (
          <motion.div key="evo"
            initial={{ opacity: 0, y: -30, scale: 0.6 }}
            animate={{ opacity: 1, y: 0, scale: [0.6, 1.15, 1] }}
            exit={{ opacity: 0, y: -20, scale: 0.85 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            style={{ position: 'fixed', top: '30%', left: '50%', transform: 'translateX(-50%)', zIndex: 3100, textAlign: 'center' }}
          >
            <Paper elevation={12} sx={{
              px: evolved.isLegendary ? 4.5 : 3.5, py: evolved.isLegendary ? 2.4 : 2, borderRadius: 5, textAlign: 'center',
              bgcolor: evolved.isLegendary ? '#1a1130' : B.cream,
              border: evolved.isLegendary ? '2px solid #FFD700' : `2.5px solid ${evolved.color}`,
              boxShadow: evolved.isLegendary
                ? '0 0 50px 12px #FFD70088, 0 0 90px 25px #9B59B655'
                : `0 0 34px 6px ${alpha(evolved.color, '66')}`,
            }}>
              <Typography sx={{
                fontSize: evolved.isLegendary ? '1.6rem' : '1.2rem', mb: '2px',
                filter: evolved.isLegendary ? 'drop-shadow(0 0 8px #FFD700)' : 'none',
              }}>
                {evolved.isLegendary ? '🌈✨👑✨🌈' : '🎉✨🎉'}
              </Typography>
              <Typography sx={{
                fontFamily: "'Jua',sans-serif", fontSize: evolved.isLegendary ? '1.35rem' : '1.05rem',
                color: evolved.isLegendary ? '#FFD700' : evolved.color,
                lineHeight: 1.4,
              }}>
                {evolved.name}(으)로 진화했어요!
              </Typography>
              {evolved.isLegendary && (
                <Typography sx={{ fontSize: '0.72rem', color: '#E0D0FF', fontFamily: "'Noto Sans KR',sans-serif", fontWeight: 700, mt: '2px' }}>
                  🏆 마침내 전설이 되었습니다 🏆
                </Typography>
              )}
            </Paper>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

// /tamagotchi 와 /village 를 감싸는 레이아웃 라우트 — 두 화면이 하나의 돌봄 상태를 공유한다
// 미션(2026-12-14, lib/missions.js): 내 데이터가 바뀔 때마다(수확·출석·이스터에그…) 깬 단계가 있으면 바로 받는다 — 한 번에 하나씩,
// 받을 때마다 팝업이 줄을 선다. 서버 트랜잭션(claimMission)이 다시 판정하므로 화면 값이 낡아도 두 번 받지 않는다.
function useMissionWatch(care, currentUser) {
  const [queue, setQueue] = useState([]), [tick, setTick] = useState(0);
  const busy = useRef(false), tried = useRef(new Set()), careRef = useRef(care);
  useEffect(() => { careRef.current = care; });
  const me = care.allData?.[currentUser];
  const other = USERS.find((x) => x !== currentUser);
  const loaded = !!me;
  // 미니홈피·커플 횟수: 들어올 때 한 번 + 글·사진·선물을 남길 때(askRecount) 서버에서 다시 센다
  useEffect(() => {
    if (!loaded) return undefined;
    const run = () => { const c = careRef.current, u = c.allData?.[currentUser]; if (!u) return; syncStats(db, c.docRef, currentUser, other, u).then((up) => { if (up) c.patchMe({ stat: { ...(careRef.current.allData?.[currentUser]?.stat ?? {}), ...up } }); }).catch((e) => console.error('미션 횟수 저장 오류:', e)); };
    run();
    window.addEventListener(RECOUNT_EVENT, run);
    return () => window.removeEventListener(RECOUNT_EVENT, run);
  }, [loaded, currentUser, other]);
  // 같은 날 출석: 둘 다 오늘 뭐라도 했으면 하루 1번
  const due = togetherDue(me, care.allData?.[other], care.today);
  useEffect(() => {
    if (!due) return;
    const c = careRef.current, st = c.allData?.[currentUser]?.stat ?? {};
    c.patchMe({ stat: { ...st, together: (Number(st.together) || 0) + 1, togetherDay: c.today } });
    markTogether(db, c.docRef, currentUser, c.today).catch((e) => console.error('같은 날 출석 저장 오류:', e));
  }, [due, currentUser]);
  const first = me ? readyChains(me, care.today)[0] : null;
  const key = first ? `${first}:${missionOf(me).step[first]}` : '';
  useEffect(() => {
    if (!key || busy.current || tried.current.has(key)) return;
    busy.current = true; tried.current.add(key);
    setTimeout(async () => {   // 방금 한 행동(수확 연출 등)이 먼저 보이게 조금 기다린다
      const c = careRef.current;
      try {
        const r = await claimMission(db, c.docRef, currentUser, first, c.today);
        if (r.ok) { c.patchMe({ mission: r.mission, ownedItems: r.ownedItems }); setQueue((q) => [...q, r]); }
      } catch (e) { console.error('미션 보상 오류:', e); }
      busy.current = false; setTick((n) => n + 1);
    }, 1200);
  }, [key, tick, first, currentUser]);
  return [queue[0] ?? null, () => setQueue((q) => q.slice(1))];
}

export function CareLayout({ currentUser }) {
  const care = useHamsterCare(currentUser);
  const [reward, nextReward] = useMissionWatch(care, currentUser);
  const me = care.allData?.[currentUser];
  const ready = !!care.allData;
  useEffect(() => { if (!ready) return undefined; const t = setTimeout(prefetchParts, 4000); return () => clearTimeout(t); }, [ready]);   // 첫 화면을 다 그린 뒤 창들을 미리 받아 둔다
  return (
    <CareContext.Provider value={care}>
      <EvolutionLayer evolved={care.evolved} />
      <Outlet />
      <MissionReward r={reward} stageName={STAGES[Math.max(1, Math.min(me?.stage ?? 1, STAGES.length - 1))].name}
        onWear={(id) => care.wear(putOn(outfitOf(care.allData?.[currentUser]), id))} onClose={nextReward} />
    </CareContext.Provider>
  );
}

// ── 햄찌 탭 ──
export default function CoupleTamagotchi({ currentUser }) {
  const care = useCare();
  const { allData, loading, loadError, retry, diaryBonus, coinGain, shakeControls, today, otherUser, handleRevivePet, handleCheer } = care;
  const [shopOpen, setShopOpen] = useState(false);
  const navigate = useNavigate();

  if (loadError && !allData) {
    return (
      <Box sx={{ textAlign: 'center', py: 6 }}>
        <Typography sx={{ fontFamily: "'Jua',sans-serif", color: B.pants }}>😿 불러오지 못했어요</Typography>
        <Button size="small" onClick={retry}
          sx={{ mt: 1, fontFamily: "'Noto Sans KR',sans-serif", fontSize: '0.72rem', color: B.pants, textDecoration: 'underline' }}>
          다시 시도
        </Button>
      </Box>
    );
  }

  if (loading || !allData) {
    return (
      <Box sx={{ textAlign: 'center', py: 6 }}>
        <Typography sx={{ fontFamily: "'Jua',sans-serif", color: B.pants }}>🐹 햄찌 깨우는 중...</Typography>
      </Box>
    );
  }

  const myScore    = allData[currentUser].stage * 10 + allData[currentUser].level;
  const otherScore = allData[otherUser].stage * 10 + allData[otherUser].level;
  const iWin = myScore > otherScore;
  const isTie = myScore === otherScore;
  const canCheerToday = allData[currentUser].lastCheerSentDate !== today;

  return (
    <>
      {/* [신규] 진화 시 위젯 전체가 짧게 흔들리는 스크린쉐이크 */}
      <motion.div animate={shakeControls}>
      <Paper elevation={0} sx={{
        p: '12px 10px', borderRadius: '14px',
        bgcolor: B.cream, border: `1.5px solid ${alpha(B.pants, '18')}`,
        backgroundImage: `radial-gradient(circle at 85% 5%, ${alpha(B.lavender, '55')} 0%, transparent 38%)`,
      }}>
        {/* 헤더 */}
        {/* 제목은 화면 머리(SubPage)에 있으니 카드 안에선 뺐다(1.0.217) */}
        <Stack direction="row" alignItems="center" justifyContent="flex-end" sx={{ mb: '12px' }}>
          <Chip
            label={isTie ? '🤝 동률' : iWin ? '👑 내가 앞서는 중' : `👑 ${otherUser}가 앞서는 중`}
            size="small"
            sx={{
              fontFamily: "'Noto Sans KR',sans-serif", fontWeight: 700, fontSize: '0.72rem', height: 22,
              bgcolor: isTie ? alpha(B.dark, '15') : iWin ? B.pants : '#FF6B9D',
              color: isTie ? alpha(B.dark, 'aa') : 'white',
            }}
          />
        </Stack>

        {/* 코인 + 상점 (내 것만) */}
        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: '12px', mt: '-4px' }}>
          <CoinPill coins={coinsOf(allData[currentUser])} gain={coinGain} onClick={() => setShopOpen(true)} />
          <Button onClick={() => setShopOpen(true)}
            sx={{ minHeight: 44, px: '14px', borderRadius: '999px', fontFamily: "'Jua',sans-serif", fontSize: '0.9rem', color: B.pants, border: `1.5px solid ${alpha(B.pants, '55')}` }}>
            상점
          </Button>
        </Stack>

        {/* 두 햄찌 카드 (내 것 + 상대 것, 나란히) */}
        <Stack direction="row" gap="10px" alignItems="flex-start">   {/* 높이를 억지로 맞추지 않는다 — 짧은 상대 카드 아래에 큰 빈칸이 생기던 문제 */}
          {USERS.map(u => (
            <PetCard
              key={u}
              user={u}
              data={allData[u]}
              isMe={u === currentUser}
              today={today}
              onGoVillage={() => navigate('/village')}
              onVisitVillage={u !== currentUser ? () => navigate('/village', { state: { visit: true } }) : undefined}
              canCheer={u !== currentUser ? (canCheerToday && !allData[u].isDead) : false}
              onCheer={u !== currentUser ? handleCheer : undefined}
              onReviveUser={handleRevivePet}
              diaryBonus={u === currentUser ? diaryBonus : 0}
            />
          ))}
        </Stack>


      </Paper>
      </motion.div>

      <ShopDialog open={shopOpen} onClose={() => setShopOpen(false)} db={db} docRef={care.docRef} userName={currentUser}
        me={allData[currentUser]} today={today} stageName={STAGES[Math.min(allData[currentUser]?.stage ?? 0, STAGES.length - 1)].name}
        onPurchased={care.patchMe} onEquip={care.equip} onWear={care.wear} />
    </>
  );
}
// ── 햄찌 마을 (전체 화면, /village) ──────────────────────────────────
// 내 마을 ↔ 상대 마을 구경을 이 화면 안에서 전환한다. 데이터는 getDoc으로 읽기만 하고(evaluateOnLoad는 순수 계산) 어디에도 쓰지 않는다.
// 마을은 한 번에 하나만 마운트(key)해서 애니메이션이 동시에 돌지 않는다.
// 미니홈피 글꼴: 굴림·돋움(아이폰엔 없어서 기본 고딕으로 보인다 — 픽셀 웹폰트는 2단계 후보)
const shakeAll = keyframes`
  0%, 100% { transform: translate(0, 0); }
  10%, 50%, 90% { transform: translate(-7px, 2px); }
  30%, 70% { transform: translate(7px, -2px); }
`;
const CY_FONT = '"Galmuri11","Gulim","굴림","Dotum","돋움","Noto Sans KR",sans-serif';
export function VillagePage({ currentUser }) {
  const navigate = useNavigate();
  const location = useLocation();
  const rootRef = useRef(null);
  const [H, setH] = useState(0);
  // 햄찌 탭의 "놀러가기"(state.visit) 또는 알림 링크(?home=visit)로 들어오면 상대 홈피부터, ?tab=guest면 방명록부터
  const [startVisit] = useState(() => !!location.state?.visit || new URLSearchParams(location.search).get('home') === 'visit');
  const [tab, setTab] = useState(() => { const t = new URLSearchParams(location.search).get('tab'); return ['guest', 'album', 'profile'].includes(t) ? t : 'home'; });   // 'home' | 'profile' | 'album'(사진첩) | 'guest'(방명록)
  const [bgmOpen, setBgmOpen] = useState(false);
  const [view, setView] = useState(startVisit ? 'partner' : 'mine');   // 'mine' | 'partner'
  const [partner, setPartner] = useState(startVisit ? { state: 'loading' } : null);
  const care = useCare();
  const [shopOpen, setShopOpen] = useState(false);
  const today = care.today;
  const otherUser = USERS.find((u) => u !== currentUser) ?? '';
  const mine = care.allData ? { state: 'ready', data: care.allData[currentUser] } : { state: care.loadError ? 'error' : 'loading' };
  const [busy, setBusy] = useState(false);
  const [vmsg, setVmsg] = useState('');
  const ready = !!care.allData;
  const syncGuest = care.syncGuest;
  const [xmasBusy, setXmasBusy] = useState(false), [xmasMsg, setXmasMsg] = useState(null);
  const openXmas = async () => { if (xmasBusy) return; setXmasBusy(true); setXmasMsg(null); const r = await care.claimXmas(); if (!r.ok && r.error !== 'done' && r.error !== 'closed') setXmasMsg('error'); setXmasBusy(false); };
  useEffect(() => { if (ready) syncGuest(); }, [ready]);   // eslint-disable-line react-hooks/exhaustive-deps -- 마을에 들어올 때 받은 밥 정산(트랜잭션, 여러 번 불려도 한 번만 반영)

  const load = async (user, set, quiet = false) => {
    if (!quiet) set({ state: 'loading' });
    try {
      const snap = await getDoc(doc(db, 'couple_tamagotchi', COUPLE_ID));
      set({ state: 'ready', data: evaluateOnLoad((snap.exists() ? snap.data() : {})[user] ?? null, today, false) });
      // 상대 홈피 방문자 수 +1(10분 안에 다시 오면 안 셈, 트랜잭션이 상대의 visits 한 필드만 쓴다)
      if (user !== currentUser) {
        countVisit(db, care.docRef, currentUser, user, today)
          .then((r) => { if (r.visits) set((p) => (p?.state === 'ready' ? { ...p, data: { ...p.data, visits: r.visits } } : p)); })
          .catch((e) => console.error('방문자 수 오류:', e));
      }
    } catch (e) { console.error('마을 불러오기 오류:', e); set({ state: 'error' }); }
  };
  useEffect(() => { if (startVisit) load(otherUser, setPartner, true); }, []);   // eslint-disable-line react-hooks/exhaustive-deps -- 들어올 때 한 번: 상대 마을 불러오기
  // 앱의 스크롤 영역(탭바 위쪽 전부) 높이만큼 채운다
  useEffect(() => {
    const sc = rootRef.current?.closest('[data-app-scroll]'); if (!sc) return;
    const ro = new ResizeObserver(() => setH(sc.clientHeight));
    ro.observe(sc);   // 관찰 시작 시 콜백이 한 번 불려 초기 높이도 잡힌다
    return () => ro.disconnect();
  }, []);

  const visiting = view === 'partner';
  const cur = visiting ? partner : mine;
  const goBack = () => { if (location.key !== 'default') navigate(-1); else navigate('/tamagotchi', { replace: true }); };
  const toggle = async () => {
    if (visiting) {
      if (myAway === otherUser && !(await callHome())) return;   // 내 햄찌가 와 있으면 데리고 돌아온다
      setView('mine'); return;
    }
    setVmsg(''); setCallIn(false); setView('partner'); load(otherUser, setPartner);        // 구경할 때마다 최신 데이터를 읽는다
  };
  const who = visiting ? otherUser : currentUser;
  // 알림 링크(?tab=guest, ?home=visit)를 이미 홈피를 보는 중에 눌렀을 때도 그 화면으로
  useEffect(() => {
    const p = new URLSearchParams(location.search);
    if (['guest', 'album', 'profile'].includes(p.get('tab'))) setTab(p.get('tab'));   // 주소가 바뀔 때만(알림 링크)
    if (p.get('home') === 'visit' && view !== 'partner') { setView('partner'); load(otherUser, setPartner); }
  }, [location.search]);   // eslint-disable-line react-hooks/exhaustive-deps
  // ── 햄찌홈피 2단계: BGM · 방문자 수 · 일촌평/방명록(components/MiniHome.jsx) ──
  const curData = cur?.state === 'ready' ? cur.data : null;
  const playlist = useMemo(() => playlistOf(curData), [curData]);
  const bgm = useBgm(playlist, view);   // 보고 있는 홈피 주인의 BGM(상대 홈피에선 상대가 산 곡)
  const vis = visitsOf(curData, today);
  // 홈피 스킨(lib/hpSkins.js) — 보고 있는 홈피 주인이 고른 스킨. 무늬는 이 화면 루트에, 색은 html에도 깔아서 포털로 뜨는 창(.cy-pop)도 같은 색
  const hpSeason = useMemo(() => seasonIdOf(), [today]);   // eslint-disable-line react-hooks/exhaustive-deps
  const hpData = curData ?? care.allData?.[who];   // 상대 홈피를 읽는 동안에도 상대 스킨으로(기본 스킨이 번쩍이지 않게)
  const hpStyle = useMemo(() => hpVars(villageOf(hpData).hp, hpSeason), [hpData, hpSeason]);
  const [mark1, mark2] = marksOf(hpSeason);
  useEffect(() => {
    const el = document.documentElement, keys = Object.keys(hpStyle).filter((k) => k.startsWith('--hpl-') || k.startsWith('--hpd-'));
    keys.forEach((k) => el.style.setProperty(k, hpStyle[k]));
    return () => keys.forEach((k) => el.style.removeProperty(k));
  }, [hpStyle]);
  const myStage = mine.data ? { idx: mine.data.stage ?? 0, name: STAGES[Math.min(mine.data.stage ?? 0, STAGES.length - 1)].name } : null;
  const postProps = mine.data && curData ? { db, docRef: care.docRef, me: currentUser, owner: who, visiting, myData: mine.data, ownerData: curData, today, onPatch: care.patchMe, onCoin: care.showCoinGain } : null;
  // 마을에서 하는 돌봄 — 보상·한도는 전부 공용 handleAction이 처리한다(여기엔 계산이 없다)
  const md = mine.data;
  // 놀러 가서 할 수 있는 일 — 밥 주고 오기 / 좋아요, 이 둘뿐(하루 각 1번, 서버 트랜잭션이 한도·쓰는 필드를 강제). 마을 자체는 계속 읽기 전용이다.
  const sent = visitSentOf(mine.data, today);
  const partnerDead = !!partner?.data?.isDead;
  const doVisit = async (kind) => {
    if (busy) return; setBusy(true); setVmsg('');
    try {
      const r = await care.visit(kind);
      setVmsg(r.ok ? (kind === 'feed' ? `🍚 ${otherUser}의 햄찌에게 밥을 줬어요! 알림도 갔어요` : `💗 좋아요를 남겼어요! 알림도 갔어요`)
        : r.error === 'done' ? '오늘은 이미 했어요' : r.error === 'dead' ? '햄찌가 쉬고 있어서 밥을 줄 수 없어요' : '잠시 후 다시 해 주세요');
    } catch (e) { console.error('흔적 남기기 오류:', e); setVmsg('저장하지 못했어요. 잠시 후 다시 해 주세요'); }
    finally { setBusy(false); }
  };
  const guest = !visiting ? md?.guest : null;

  // ── 햄찌 놀러 보내기(실시간 아님: 열 때 읽은 값) — 내 메인 햄찌가 상대 홈피에 가 있으면 내 방엔 없고 상대 방에 손님으로 보인다 ──
  const [otherNow, setOtherNow] = useState(null);   // 상대 문서 최신값(내 방에 상대 햄찌가 놀러 와 있나 보려고)
  const loadOther = async () => {
    try { const snap = await getDoc(doc(db, 'couple_tamagotchi', COUPLE_ID)); setOtherNow(evaluateOnLoad((snap.exists() ? snap.data() : {})[otherUser] ?? null, today, false)); }
    catch (e) { console.error('상대 햄찌 확인 오류:', e); }
  };
  useEffect(() => { if (view === 'mine') loadOther(); }, [view]);   // eslint-disable-line react-hooks/exhaustive-deps -- 내 홈피로 올 때마다 다시 본다
  const otherData = otherNow ?? care.allData?.[otherUser] ?? null;
  const myAway = awayTo(md, currentUser, USERS);
  const guestOf = (u, name, mineFlag) => {
    if (!u || u.isDead) return null;
    const idx = Math.min(u.stage ?? 0, STAGES.length - 1);
    return { name, stage: STAGES[idx], stageIdx: idx, outfit: outfitOf(u), mine: mineFlag };
  };
  // 섹수하기로 잠깐 불러온 상대 햄찌(화면에서만 — 상대 데이터는 안 바꾼다). 알·쉬는(건강 0) 햄찌는 못 온다
  const [callIn, setCallIn] = useState(false);
  const [autoLove, setAutoLove] = useState(false);
  const partnerCallable = !!otherData && !otherData.isDead && (otherData.stage ?? 0) > 0 && (Number(otherData.health) || 0) > 0;
  const roomGuest = !visiting ? (awayTo(otherData, otherUser, USERS) === currentUser ? guestOf(otherData, otherUser, false) : callIn && partnerCallable ? { ...guestOf(otherData, otherUser, false), called: true } : null)
    : (myAway === otherUser ? guestOf(md, currentUser, true) : null);
  const roomMainAway = !visiting ? !!myAway : (partner?.state === 'ready' && awayTo(partner.data, otherUser, USERS) === currentUser);
  const [awayBusy, setAwayBusy] = useState(false);
  const sendMine = async () => {
    if (awayBusy || !md) return; setAwayBusy(true); setVmsg('');
    try {
      const r = await sendHamster(db, care.docRef, currentUser, otherUser, USERS);
      if (!r.ok) { setVmsg(r.error === 'egg' ? '알은 아직 못 걸어요 🥚' : r.error === 'dead' ? '햄찌가 쉬고 있어서 못 가요' : '잠시 후 다시 해 주세요'); setView('mine'); return; }
      care.patchMe({ away: r.away });
      // 놀러 왔다는 알림은 보내지 않는다(2026-12-08 사용자 요청) — 상대가 홈피를 열면 손님 햄찌로 보인다
      setVmsg(`🧳 ${currentUser} 햄찌가 ${otherUser}네 놀러 왔어요! 손님 햄찌를 눌러 같이 놀아요`);
      setView('partner'); load(otherUser, setPartner);
    } catch (e) { console.error('햄찌 보내기 오류:', e); setVmsg('보내지 못했어요. 잠시 후 다시 해 주세요'); }
    finally { setAwayBusy(false); }
  };
  const callHome = async () => {
    if (awayBusy) return false; setAwayBusy(true);
    try { await bringHome(db, care.docRef, currentUser); care.patchMe({ away: null }); return true; }
    catch (e) { console.error('햄찌 데려오기 오류:', e); setVmsg('데려오지 못했어요. 잠시 후 다시 해 주세요'); return false; }
    finally { setAwayBusy(false); }
  };
  // 두 번째 방(2026-12-08): ???(황금열쇠)를 쓰면 문이 열린다(트랜잭션 — 열쇠 1회 소모, village.room2 = true)
  const onUnlock = async () => {
    const r = await openRoom(db, care.docRef, currentUser);
    if (r.ok && !r.already) care.patchMe({ ownedItems: r.ownedItems, village: { ...(care.allData?.[currentUser]?.village ?? {}), room2: true } });
    return r;
  };
  const onPlay = async () => {   // 같이 놀기 코인 — 놀 때마다 10% 확률로 1~3코인, 하루 최대 10(트랜잭션)
    try { const r = await rewardPlay(db, care.docRef, currentUser, today); if (r.ok && r.coin > 0) { care.patchMe({ coins: r.coins, playCoin: r.playCoin }); care.showCoinGain(r.coin); setVmsg(`놀다가 코인을 주웠어요! +${r.coin}코인 🪙`); } }
    catch (e) { console.error('같이 놀기 코인 오류:', e); }
  };

  // ── 프로필(2026-12-09): 내 프로필은 <나>.profile 한 필드만(필드 경로), 사귄 날은 couple_config(둘이 같이) ──
  const [startDate, setStartDate] = useState(null);
  useEffect(() => { getDoc(doc(db, 'couple_config', COUPLE_ID)).then((s) => setStartDate(cleanStart(s.exists() ? s.data()?.startDate : null))).catch((e) => console.error('사귄 날 불러오기 오류:', e)); }, []);
  const saveProfile = async (change) => {
    const r = planProfile(md, change, today);
    await updateDoc(care.docRef, { [`${currentUser}.profile`]: r.profile });
    care.patchMe({ profile: r.profile });
  };
  const saveStart = async (s) => { await setDoc(doc(db, 'couple_config', COUPLE_ID), { startDate: s ?? null }, { merge: true }); setStartDate(s ?? null); };

  // ── 가족(2026-12-08): 가족 액자 그림 = [방 주인 메인, 상대 메인, 두 집의 태어난 아기들] 털색. 가계도 창은 읽기만 ──
  const [famOpen, setFamOpen] = useState(false);
  const [gardenOpen, setGardenOpen] = useState(false);   // false | true(미니룸 문) | 'swap'(갈림길에서 바로)
  // 방탈출(2026-12-15) — 오락기 게임 목록 1번. 진행은 escape.<테마> 한 필드, 보상은 처음 탈출할 때만(claimEscape)
  const [escOpen, setEscOpen] = useState(false), [escTheme, setEscTheme] = useState(HORROR_ID);
  const escT = ESC_THEMES[escTheme] ?? ESC_THEMES[HORROR_ID];
  // 오락기 › 방탈출(2026-12-19): 미니룸 바닥 구멍 연출(pitTick) → 테마 고르기(themeOpen) → 방탈출 창. 예전 문(밤 가구·냉장고·벽 금)은 없앴다
  const [pitTick, setPitTick] = useState(0), [themeOpen, setThemeOpen] = useState(false);
  // 방탈출 동안 홈피 BGM은 멈추고, 나오면 다시 튼다(꺼 둔 사람은 그대로 조용히)
  const bgmRef = useRef(bgm);
  useEffect(() => { bgmRef.current = bgm; });
  useEffect(() => {
    if (!escOpen) return undefined;
    bgmRef.current.duck();
    return () => bgmRef.current.unduck();
  }, [escOpen]);
  // 방탈출 뒤 미니룸 햄찌: 시간 종료면 엎어짐(ESC_DOWN_MIN분 또는 누르면 일어남, 문은 안 잠김), 탈출하면 기지개 — 기기에만 기억
  const [escMood, setEscMood] = useState(() => { try { const u = Number(localStorage.getItem(`escDown.${currentUser}`)); return u > Date.now() ? { kind: 'down', until: u, n: 1 } : null; } catch { return null; } });
  const escDown = () => { const until = Date.now() + ESC_DOWN_MIN * 60000; try { localStorage.setItem(`escDown.${currentUser}`, String(until)); } catch { /* 저장 못 해도 연출만 */ } setEscMood({ kind: 'down', until, n: Date.now() }); };
  const escMoodEnd = () => { try { localStorage.removeItem(`escDown.${currentUser}`); } catch { /* 없음 */ } setEscMood(null); };
  const onEscSave = (r) => { const id = escT.meta.id; care.patchMe({ escape: { ...(md?.escape ?? {}), [id]: r } }); updateDoc(care.docRef, { [`${currentUser}.escape.${id}`]: r }).catch(() => {}); };
  const onEscClear = async () => {
    const r = await claimEscape(db, care.docRef, currentUser, escT.meta, today);
    if (r.first) { care.patchMe({ coins: r.coins, ownedItems: r.ownedItems, escapeClear: r.escapeClear }); care.showCoinGain(r.coin); }
    return r;
  };
  const [kitchenOpen, setKitchenOpen] = useState(false);   // 지하 주방(2026-12-09, 농장 3단계)
  const [farmView, setFarmView] = useState(null);   // 농장(2026-12-09): null | 'sign' | 'veg'
  // 산책 마을(2026-12-09) — 도구줄 🗺️. 기념사진은 내 사진첩으로(uploadAlbumPhoto), 코인·도장은 recordWalk 트랜잭션
  // 도감(2026-12-09) — 도구줄 📖. 이스터에그가 일어나면 처음 한 번만 dex.eggs에 기록(arrayUnion)
  const [eggToast, setEggToast] = useState(null);
  // 도구줄 정리(2026-12-14): [코인] [🎒 가방] [기타] — 기타 창 탭 = 미션·도감·산책·가계도. etc = 열린 탭 id(null = 닫힘)
  const [bagOpen, setBagOpen] = useState(false), [etc, setEtc] = useState(null), [visitMenu, setVisitMenu] = useState(null);
  const eggSeen = useRef(new Set());
  const onEgg = (id) => {
    if (!md || eggSeen.current.has(id)) return;
    eggSeen.current.add(id);
    const eggs = planEgg(md, id);
    if (!eggs) return;
    updateDoc(care.docRef, { [`${currentUser}.dex.eggs`]: arrayUnion(id) })
      .then(() => { care.patchMe({ dex: { ...(md.dex ?? {}), eggs } }); const e = EGGS.find((x) => x.id === id); setEggToast(`🥚 이스터에그 발견! ${e?.emoji ?? ''} ${e?.name ?? ''} — 도감에 기록했어요`); setTimeout(() => setEggToast(null), 3200); })
      .catch((e) => { eggSeen.current.delete(id); console.error('이스터에그 기록 오류:', e); });
  };
  const onDexClaim = async (key) => {
    const r = await claimDex(db, care.docRef, currentUser, otherUser, key);
    if (r.ok) { care.patchMe({ dex: r.dex, coins: r.coins, ...(r.ownedItems ? { ownedItems: r.ownedItems } : {}) }); care.showCoinGain(r.claim.coin); }
    return r;
  };
  const onDexTitle = async (t) => {
    if (t && !titlesOf(md).includes(t)) return;
    await updateDoc(care.docRef, { [`${currentUser}.dex.title`]: t });
    care.patchMe({ dex: { ...(md.dex ?? {}), title: t } });
  };
  const dexReady = !!md && claimable(md, otherData).length > 0;
  const missionReady = !!md && readyChains(md, today).length > 0;
  const canWalk = !!md && !myAway && !md.isDead && (md.stage ?? 0) > 0;   // 산책·햄찌 데리고 가기 공통 조건
  const walkStageOf = (d) => STAGES[Math.max(1, Math.min(d?.stage ?? 1, STAGES.length - 1))].name;
  // pose(2026-12-09): 장소별 몸짓(climb·hoe·pour·pounce·tug·hold·stir·milk 등) — 주면 그 그림, 없으면 예전처럼 서기/걷기
  const walkHamsterOf = (d) => (d ? (f, pose = null, back = false) => { const nm = walkStageOf(d), o = outfitOf(d); if (pose) { const u = poseSprite(nm, pose, f ?? 0, { outfit: o, fur: null, back }); if (u) return u; } return f == null ? (dressedSprite(nm, o) || stageSprite(nm)) : (dressedSprite(nm, o, back, f) || walkSprite(nm, back, f)); } : null);
  const walkOther = otherData && !otherData.isDead && (otherData.stage ?? 0) > 0 ? otherData : null;
  const onWalkArrive = async (placeId) => {
    const r = await recordWalk(db, care.docRef, currentUser, placeId, today);
    if (r.ok) { care.patchMe({ walk: r.walk, coins: r.coins }); if (r.coin) care.showCoinGain(r.coin); }
    return r;
  };
  const onWalkPhoto = async (blob, place) => {
    await uploadAlbumPhoto(db, storage, currentUser, currentUser, blob, '', `🐾 ${place.name} 산책 · ${today.replace(/-/g, '.')}`);
    askRecount();   // 사진 미션
    recordWalk(db, care.docRef, currentUser, place.id, today, true).then((r) => { if (r.ok) care.patchMe({ walk: r.walk }); }).catch((e) => console.error('산책 사진 기록 오류:', e));
  };
  const famOther = visiting ? md : otherData;
  const famFurs = curData ? [{ c: parentFurOf(curData) }, ...(famOther ? [{ c: parentFurOf(famOther) }] : []), ...[curData, famOther].filter(Boolean).flatMap((u) => petsOf(u).filter((q) => q.born)).map(furOf).filter(Boolean)] : null;

  // ── 햄찌 오락실(2026-12-08): 오락기를 누르면 미니게임. 코인·기록은 lib/arcade.js 트랜잭션(내 문서만), 대결은 상대 기록을 읽기만 한다 ──
  const [arcade, setArcade] = useState(() => (new URLSearchParams(location.search).get('arcade') ? { start: new URLSearchParams(location.search).get('arcade') === 'duel' ? 'duel' : null } : null));
  const [arcOther, setArcOther] = useState(null);
  useEffect(() => {
    if (!arcade) return;
    getDoc(doc(db, 'couple_tamagotchi', COUPLE_ID)).then((snap) => setArcOther((snap.exists() ? snap.data() : {})[otherUser] ?? null)).catch((e) => console.error('오락실 상대 기록 오류:', e));
  }, [arcade]);   // eslint-disable-line react-hooks/exhaustive-deps -- 열 때마다 상대 대결 기록을 새로 읽는다
  useEffect(() => { const a = new URLSearchParams(location.search).get('arcade'); if (a) setArcade({ start: a === 'duel' ? 'duel' : null }); }, [location.search]);
  const arcStage = md ? STAGES[Math.max(1, Math.min(md.stage ?? 1, STAGES.length - 1))].name : '아기햄찌';   // 알이면 아기햄찌로
  const arcOutfit = md ? outfitOf(md) : null;
  const arcHamster = (f) => dressedSprite(arcStage, arcOutfit, false, f) || walkSprite(arcStage, false, f);
  const onRecord = async (id, score) => {
    const r = await recordGame(db, care.docRef, currentUser, today, id, score);
    if (!r.ok) return r;
    care.patchMe({ coins: r.coins, gameCoin: r.gameCoin, arcadeBest: r.arcadeBest, ...(id === 'duel' ? { duel: { day: today, score: r.score } } : {}) });
    if (r.coin > 0) care.showCoinGain(r.coin);
    if (id === 'duel') {   // 도전장/결과 알림(상대에게)
      const ob = duelOf(arcOther, today);
      const content = ob == null ? `🥜 ${currentUser}가 씨앗 먹기 대결에서 ${r.score}개를 먹었어요! 오락실에서 도전해 보세요` : `🥜 씨앗 먹기 대결 결과: ${currentUser} ${r.score} vs ${otherUser} ${ob} — ${r.score > ob ? currentUser + ' 승!' : r.score < ob ? otherUser + ' 승!' : '무승부!'}`;
      addDoc(collection(db, 'notifications'), { writer: currentUser, type: 'arcade_duel', content, createdAt: serverTimestamp(), isRead: false }).catch((e) => console.error('대결 알림 오류:', e));
    }
    return r;
  };
  const onDuelWin = async () => {
    const r = await claimDuelWin(db, care.docRef, currentUser, otherUser, today);
    if (r.ok) { care.patchMe({ coins: r.coins, gameCoin: r.gameCoin, duelWin: today }); if (r.coin > 0) care.showCoinGain(r.coin); }
    return r;
  };

  // ── 섹수하기(손님 햄찌 ↔ 방 주인 햄찌, 메인 햄찌끼리만): 누른 사람에게 아기. 판정은 트랜잭션, 결과는 3초 이불 연출 뒤에 반영 ──
  const [shaking, setShaking] = useState(false);
  const [nameLater, setNameLater] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [nameBusy, setNameBusy] = useState(false), [nameErr, setNameErr] = useState('');
  const pendingBaby = md ? namingPetOf(md) : null;   // 이름을 아직 안 지은 아기(창을 닫아도 다음에 들어오면 다시 묻는다)
  const [babyShakes, setBabyShakes] = useState(null);
  const breedProps = md ? {
    tried: breedTriedToday(md, today), chance: breedChanceOf(md), full: bornOf(md).length >= BREED.maxBorn,
    partnerName: otherUser, canCall: partnerCallable, auto: autoLove && !visiting,
    onCall: () => setCallIn(true), onEnd: () => setCallIn(false), onAutoDone: () => setAutoLove(false),
    onGoHome: async () => {   // 상대 홈피에서 누름 → 내 햄찌 데리고 내 홈피로 와서 상대 햄찌를 불러 시작
      if (myAway === otherUser && !(await callHome())) return;
      setView('mine'); setCallIn(true); setAutoLove(true);
    },
    onTry: (shakes) => tryBreed(db, care.docRef, currentUser, otherUser, today, undefined, undefined, shakes),
    onResult: (r) => {
      care.patchMe({ breed: r.breed, pets: r.pets });
      if (!r.success) return;
      setBabyShakes(r.shakes ?? 0);
      setNameLater(false); setNameInput(''); setNameErr('');
      if (!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setShaking(true); setTimeout(() => setShaking(false), 1000); }
      addDoc(collection(db, 'notifications'), { writer: currentUser, type: 'hamster_baby', content: `🍼 ${currentUser}네 햄찌에게 아기가 태어났어요! (${otherUser} 햄찌와 함께)`, createdAt: serverTimestamp(), isRead: false }).catch((e) => console.error('아기 알림 오류:', e));
    },
  } : null;
  const saveBabyName = async () => {
    if (!pendingBaby || nameBusy) return;
    setNameBusy(true); setNameErr('');
    try {
      const r = await nameBaby(db, care.docRef, currentUser, pendingBaby.id, nameInput);
      if (r.ok) { care.patchMe({ pets: r.pets }); setNameInput(''); }
      else setNameErr(r.error === 'name' ? '이름을 적어 주세요' : '이미 이름이 있어요');
    } catch (e) { console.error('아기 이름 저장 오류:', e); setNameErr('저장하지 못했어요. 잠시 후 다시 해 주세요'); }
    finally { setNameBusy(false); }
  };

  // ── 캘린더 연동: 오늘 일정(생일·100일·기념일·데이트·중요)으로 방이 저절로 꾸며진다. 저장 없음, 들어올 때 한 번 읽는다 ──
  const [event, setEvent] = useState(null);
  const [eventHide, setEventHide] = useState(false);
  // 이스터에그 '기념일 축하'(2026-12-12): 캘린더의 100일·주년·기념일 일정, 또는 사귄 날 기준 100일 단위·같은 날짜(주년)
  const dn = dPlus(startDate, today);
  const annivToday = event?.kind === 'hundred' || event?.kind === 'anniv' || (!!dn && dn > 1 && (dn % 100 === 0 || startDate.slice(5) === today.slice(5)));
  const [editTick, setEditTick] = useState(0);   // 미니룸 밖 [🛠 꾸미기] 버튼 → HamsterVillage가 꾸미기 모드를 켜고 끈다
  useEffect(() => {
    let alive = true;
    const qs = [query(collection(db, 'schedules'), where('dateIso', '==', today)), query(collection(db, 'schedules'), where('date', '==', new Date(today + 'T00:00:00').toDateString()))];   // 예전 문서는 dateIso가 없다
    Promise.all(qs.map((q) => getDocs(q).catch(() => null)))
      .then((rs) => { if (alive) setEvent(roomEventOf(rs.flatMap((r) => (r ? r.docs.map((d) => ({ id: d.id, ...d.data() })) : [])))); });
    return () => { alive = false; };
  }, [today]);

  // ── 음성 선물상자(보내기: 구경 모드에서 허용된 세 번째 동작 / 열기: 내 마을) ──
  const [gifts, setGifts] = useState([]);          // 보고 있는 마을의 안 열린 상자(내 마을=내가 받은 것, 구경=내가 두고 간 것)
  const [giftOpen, setGiftOpen] = useState(false);
  const [player, setPlayer] = useState(null);      // { from, state: 'playing'|'ended'|'error' }
  const playerAudio = useRef(null);
  const opening = useRef(new Set());
  const giftOwner = visiting ? otherUser : currentUser;
  const loadGifts = async () => {
    try {
      const s = await getDocs(query(collection(db, GIFT.coll), where('to', '==', giftOwner), where('openedAt', '==', null)));
      setGifts(s.docs.map((d) => ({ id: d.id, ...d.data() })).filter((g) => (visiting ? g.from === currentUser : true)).sort((a, b) => (a.createdAt?.toMillis?.() ?? 0) - (b.createdAt?.toMillis?.() ?? 0)).slice(0, GIFT.maxPending));
    } catch (e) { console.error('선물상자 불러오기 오류:', e); }
  };
  useEffect(() => { if (ready) loadGifts(); }, [ready, view]);   // eslint-disable-line react-hooks/exhaustive-deps -- 마을(내/상대)을 볼 때마다 상자를 새로 읽는다
  useEffect(() => () => { const a = playerAudio.current; if (a) { a.onended = null; a.onerror = null; a.pause(); } }, []);
  const playBox = (g) => {   // 탭 이벤트 안에서 동기로 재생 시작(iOS는 비동기 뒤의 play()를 막는다)
    const old = playerAudio.current; if (old) { old.onended = null; old.onerror = null; old.pause(); }
    const a = new Audio(g.url); playerAudio.current = a;
    bgm.duck();   // 목소리를 듣는 동안 BGM은 잠깐 멈춤
    a.onended = () => { setPlayer((p) => (p ? { ...p, state: 'ended' } : p)); bgm.unduck(); };
    a.onerror = () => { setPlayer((p) => (p ? { ...p, state: 'error' } : p)); bgm.unduck(); };
    setPlayer({ from: g.from, state: 'playing' });
    a.play().catch(() => setPlayer((p) => (p ? { ...p, state: 'error' } : p)));
  };
  const replay = () => { const a = playerAudio.current; if (!a) return; setPlayer((p) => (p ? { ...p, state: 'playing' } : p)); a.currentTime = 0; a.play().catch(() => setPlayer((p) => (p ? { ...p, state: 'error' } : p))); };
  const openBox = async (g) => {
    if (visiting || opening.current.has(g.id)) return;
    opening.current.add(g.id);
    playBox(g);
    setGifts((l) => l.filter((x) => x.id !== g.id));   // 상자는 사라지고(보관함으로), 코인은 아래 트랜잭션이 보낸 사람에게 한 번만
    try {
      const r = await openGiftTx(db, care.docRef, doc(db, GIFT.coll, g.id), currentUser);
      if (r.ok) addDoc(collection(db, 'notifications'), { writer: currentUser, type: 'voice_gift_open', content: `${currentUser}가 선물상자를 열어 봤어요 🎁 코인 ${GIFT.coin}개가 도착했어요!`, createdAt: serverTimestamp(), isRead: false }).catch((e) => console.error('선물 열림 알림 오류:', e));
    } catch (e) { console.error('선물 열기 오류:', e); loadGifts(); }   // 저장 실패 시 상자를 되살려 다시 열 수 있게
    finally { opening.current.delete(g.id); }
  };
  const sendVoice = async ({ blob, mime, dur }) => {
    const r = await sendVoiceGift(db, storage, care.docRef, { from: currentUser, to: otherUser, blob, mime, dur }, today);
    if (r.ok || r.error === 'done') care.patchMe({ giftSent: { day: today } });
    if (r.ok) {
      askRecount();   // 선물 미션
      addDoc(collection(db, 'notifications'), { writer: currentUser, type: 'voice_gift', content: `${currentUser}가 마을에 목소리 선물상자를 두고 갔어요 🎁 들어와서 열어 보세요!`, createdAt: serverTimestamp(), isRead: false }).catch((e) => console.error('선물 알림 오류:', e));
      loadGifts();
    }
    return r;
  };
  const careProps = md ? {
    data: md, canInteract: !md.isDead && md.todayInteracted !== today,
    feedsLeft: BASE_FEEDS + care.diaryBonus - feedsUsedToday(md, today), snackLeft: BASE_SNACKS + care.diaryBonus - (md.todaySnack ?? 0),
    cardPoop: !md.poopCleaned, onAction: care.handleAction,
    onActive: care.markActive,
    babyFeedLeft: babiesToFeed(md, today), onFeedBaby: care.feedBaby, babyBtn: ownedOf(md).includes('baby_bottle') && petsOf(md).some(isBaby),
  } : null;

  return (
    // 미니홈피 프레임(2026-12-07): 도트 배경 위에 제목줄 + 창(흰 테두리·점선 안쪽 테두리) + 그 안에 미니룸(기존 마을 그대로).
    // 테두리는 얇게 — 미니룸이 화면 대부분을 차지해야 한다(예전 "사육장 같다" 피드백). 색은 index.css의 .cy-*(다크 대응).
    <Box ref={rootRef} className="cy-home" style={hpStyle} sx={{ animation: shaking ? `${shakeAll} 0.9s ease-in-out` : 'none', height: H || '100dvh', display: 'flex', flexDirection: 'column', px: '6px', pb: '6px', boxSizing: 'border-box' }}>
      {/* 오른쪽 위에 알림 벨(고정, 44px+12px)이 떠 있으므로 그만큼(바깥 여백 6 + pr 58 = 64px) 비워 둔다 */}
      <Box sx={{ flexShrink: 0, display: 'flex', alignItems: 'center', gap: '4px', pr: '58px', py: '4px', minHeight: 52, boxSizing: 'border-box' }}>
        <Button aria-label="뒤로가기" onClick={goBack} className="glass-btn" sx={{ minWidth: 44, width: 44, height: 44, p: 0, color: 'var(--cy-title)', borderRadius: '50%', flexShrink: 0 }}><ChevronLeftIcon /></Button>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography sx={{ fontFamily: CY_FONT, fontWeight: 800, color: 'var(--cy-title)', fontSize: '1rem', lineHeight: 1.2, letterSpacing: '-0.02em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            <span className="cy-twinkle" aria-hidden="true">{mark1}</span> <span className="cy-glitter">♡ {who}의 햄찌홈피</span> <span className="cy-twinkle b" aria-hidden="true">{mark2}</span>
          </Typography>
          <Typography sx={{ fontFamily: CY_FONT, fontSize: '0.7rem', fontWeight: 700, color: 'var(--cy-sub)', lineHeight: 1.3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {visiting ? '🌊 ' : ''}TODAY <Box component="span" sx={{ color: '#e5432f' }}>{vis.today}</Box> <Box component="span" sx={{ color: 'var(--cy-muted)' }}>|</Box> TOTAL <Box component="span" sx={{ color: 'var(--cy-text)' }}>{vis.total}</Box>
          </Typography>
        </Box>
        <Button onClick={(e) => (!visiting && canWalk ? setVisitMenu(e.currentTarget) : toggle())} disabled={(visiting && partner?.state === 'loading') || awayBusy}
          sx={{ minHeight: 40, px: '10px', flexShrink: 0, borderRadius: '6px', fontFamily: CY_FONT, fontWeight: 800, fontSize: '0.78rem', whiteSpace: 'nowrap',
            color: 'var(--cy-title)', bgcolor: 'var(--cy-panel)', border: '1px solid var(--cy-line)', boxShadow: '1px 1px 0 var(--cy-dot)',
            '&:hover': { bgcolor: 'var(--cy-panel)' } }}>
          {visiting ? (myAway === otherUser ? '🐹 데리고 내 홈피로' : '🏠 내 홈피로') : `🌊 ${otherUser} 홈피`}
        </Button>
        {/* 놀러 가기 두 가지(2026-12-14 도구줄의 '보내기'를 여기로 합침): 그냥 구경 / 내 햄찌 데리고 */}
        <Menu anchorEl={visitMenu} open={!!visitMenu} onClose={() => setVisitMenu(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} transformOrigin={{ vertical: 'top', horizontal: 'right' }}
          slotProps={{ paper: { sx: { borderRadius: '12px', mt: '4px' } } }}>
          <MenuItem onClick={() => { setVisitMenu(null); toggle(); }} sx={{ minHeight: 48, fontFamily: CY_FONT, fontWeight: 800, fontSize: '0.88rem' }}>🌊 구경하러 가기</MenuItem>
          <MenuItem onClick={() => { setVisitMenu(null); sendMine(); }} sx={{ minHeight: 48, fontFamily: CY_FONT, fontWeight: 800, fontSize: '0.88rem', color: '#C2185B' }}>🐹 내 햄찌 데리고 가기</MenuItem>
        </Menu>
      </Box>

      {/* 창 + 오른쪽 메뉴 탭(싸이월드처럼 창 밖에 붙은 세로 탭: 홈 / 방명록) */}
      <Box sx={{ flex: 1, minHeight: 0, display: 'flex' }}>
      <Box className="cy-frame" sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', p: '3px', boxSizing: 'border-box' }}>
      <Box className="cy-inner" sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', gap: '3px', p: '3px', boxSizing: 'border-box' }}>
      <BgmBar bgm={bgm} mine={!visiting && !!md} onOpen={() => setBgmOpen(true)} />
      {/* 내 홈피 도구줄(2026-12-08): 코인·드레스룸·보내기·꾸미기를 미니룸 밖으로 — 방 안에 띄우면 왼쪽 벽 액자를 가렸다 */}
      {tab === 'home' && !visiting && md && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0, minHeight: 44, overflowX: 'auto', scrollbarWidth: 'none', '&::-webkit-scrollbar': { display: 'none' } }}>
          <Box sx={{ flexShrink: 0, borderRadius: '999px', bgcolor: alpha(B.cream, 'f0') }}><CoinPill coins={coinsOf(md)} gain={care.coinGain} onClick={() => setShopOpen(true)} /></Box>
          <Box component="button" type="button" onClick={() => setBagOpen(true)} sx={{ position: 'relative', flexShrink: 0, height: 44, px: '12px', borderRadius: '999px', border: `1.5px solid ${alpha(B.pants, '55')}`, bgcolor: alpha(B.cream, 'f0'), color: B.dark, fontFamily: "'Noto Sans KR',sans-serif", fontSize: '0.8rem', fontWeight: 800, lineHeight: 1, cursor: 'pointer', whiteSpace: 'nowrap' }}>🎒 가방</Box>
          <Box component="button" type="button" aria-label={dexReady || missionReady ? '기타 — 받을 보상 있음' : '기타'} onClick={() => setEtc(missionReady || !dexReady ? 'mission' : 'dex')} sx={{ position: 'relative', flexShrink: 0, height: 44, px: '12px', borderRadius: '999px', border: `1.5px solid ${alpha(B.pants, '55')}`, bgcolor: alpha(B.cream, 'f0'), color: B.dark, fontFamily: "'Noto Sans KR',sans-serif", fontSize: '0.8rem', fontWeight: 800, lineHeight: 1, cursor: 'pointer', whiteSpace: 'nowrap' }}>☰ 기타
            {(dexReady || missionReady) && <Box component="span" sx={{ position: 'absolute', top: 0, right: 0, width: 11, height: 11, borderRadius: '50%', bgcolor: '#FF5C8A', border: '2px solid #fff' }} />}
          </Box>
          <Box sx={{ flex: 1 }} />
          {cur?.state === 'ready' && (
            <Box component="button" type="button" onClick={() => setEditTick((n) => n + 1)}
              sx={{ flexShrink: 0, height: 40, px: '12px', borderRadius: '999px', border: 'none', cursor: 'pointer', bgcolor: alpha('#3E2723', 'd9'), color: '#FFE0B2', fontFamily: "'Noto Sans KR',sans-serif", fontSize: '0.76rem', fontWeight: 700, whiteSpace: 'nowrap' }}>🛠 꾸미기</Box>
          )}
        </Box>
      )}
      <Box sx={{ flex: 1, minHeight: 0, display: tab === 'home' ? 'block' : 'none', position: 'relative', isolation: 'isolate', overflow: 'hidden', borderRadius: '4px', border: '1px solid var(--cy-line)' }}>   {/* 마을 안의 z-index(밤 틴트 2500, 코인 칩 5000)가 상점 모달 위로 나오지 않게 */}
        {/* 위쪽 알림 줄: 상대가 다녀갔다는 표시 + 방금 연 목소리 재생 카드 */}
        <Box sx={{ position: 'absolute', top: 10, left: 10, right: 10, zIndex: 5000, display: 'flex', flexDirection: 'column', gap: '8px', pointerEvents: 'none' }}>
        {event && !eventHide && ROOM_EVENTS[event.kind] && (   // 캘린더 연동: 오늘 일정 때문에 방이 꾸며졌다는 표시
          <Box role="status" sx={{ pointerEvents: 'auto', alignSelf: 'center', display: 'flex', alignItems: 'center', gap: '4px', maxWidth: '100%', pl: '12px', pr: '2px', minHeight: 36, borderRadius: '999px', bgcolor: alpha(B.cream, 'f2'), border: '1.5px solid #FF9EC0', boxShadow: '0 2px 8px rgba(0,0,0,0.14)' }}>
            <Typography sx={{ fontSize: '0.76rem', fontWeight: 700, color: '#C2185B', fontFamily: "'Noto Sans KR',sans-serif", whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{ROOM_EVENTS[event.kind].emoji} 오늘은 {event.titles[0] || ROOM_EVENTS[event.kind].label}{event.titles.length > 1 ? ` 외 ${event.titles.length - 1}` : ''}</Typography>
            <Box component="button" type="button" aria-label="장식 안내 닫기" onClick={() => setEventHide(true)} sx={{ width: 32, height: 32, flexShrink: 0, border: 'none', bgcolor: 'transparent', color: alpha(B.dark, '88'), cursor: 'pointer', font: 'inherit' }}>✕</Box>
          </Box>
        )}
        {!visiting && myAway && (   // 내 햄찌가 놀러 가 있는 동안: 메인 햄찌는 방에 없고 돌봄 버튼 대신 여기서 데려온다
          <Box role="status" sx={{ pointerEvents: 'auto', display: 'flex', alignItems: 'center', gap: '6px', px: '12px', py: '8px', borderRadius: '14px', bgcolor: alpha(B.cream, 'f6'), border: `1.5px solid ${alpha('#FF6B9D', '77')}`, boxShadow: '0 2px 10px rgba(0,0,0,0.16)' }}>
            <Typography sx={{ flex: 1, minWidth: 0, fontFamily: "'Jua',sans-serif", color: '#C2185B', fontSize: '0.9rem', lineHeight: 1.3 }}>🧳 내 햄찌가 {myAway}네 놀러 갔어요</Typography>
            <Button onClick={toggle} sx={{ minHeight: 40, px: '8px', borderRadius: '10px', fontFamily: "'Jua',sans-serif", fontSize: '0.82rem', color: B.pants, whiteSpace: 'nowrap' }}>보러 가기</Button>
            <Button onClick={callHome} disabled={awayBusy} sx={{ minHeight: 40, px: '10px', borderRadius: '999px', fontFamily: "'Jua',sans-serif", fontSize: '0.82rem', color: '#fff', bgcolor: '#FF6B9D', whiteSpace: 'nowrap', '&:hover': { bgcolor: '#E0558A' } }}>데려오기</Button>
          </Box>
        )}
        {visiting && roomMainAway && (
          <Typography role="status" sx={{ alignSelf: 'center', px: '12px', py: '4px', borderRadius: '999px', bgcolor: alpha(B.cream, 'f2'), fontSize: '0.74rem', fontWeight: 700, color: B.dark, fontFamily: "'Noto Sans KR',sans-serif", boxShadow: '0 1px 6px rgba(0,0,0,0.16)' }}>🧳 {otherUser} 햄찌는 지금 우리 집에 놀러 가 있어요</Typography>
        )}
        {guest?.from && !guest.seen && (
          <Box role="status" sx={{ pointerEvents: 'auto', display: 'flex', alignItems: 'center', gap: '8px', px: '12px', py: '8px', borderRadius: '14px',
            bgcolor: alpha(B.cream, 'f6'), border: `1.5px solid ${alpha(B.pants, '55')}`, boxShadow: '0 2px 10px rgba(0,0,0,0.16)' }}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography sx={{ fontFamily: "'Jua',sans-serif", color: B.pants, fontSize: '0.95rem', lineHeight: 1.25 }}>🏡 {guest.from}가 다녀갔어요</Typography>
              <Typography sx={{ fontSize: '0.74rem', color: alpha(B.dark, 'cc'), fontFamily: "'Noto Sans KR',sans-serif", lineHeight: 1.35 }}>
                {[guest.fed && '🍚 밥을 주고 갔어요', guest.liked && '💗 좋아요를 남겼어요'].filter(Boolean).join(' · ')}{guest.fed && VISIT.feedHunger ? ` (포만감 +${VISIT.feedHunger})` : ''}
              </Typography>
            </Box>
            <Button onClick={care.markSeen} sx={{ minWidth: 56, minHeight: 44, borderRadius: '12px', fontFamily: "'Jua',sans-serif", fontSize: '0.85rem', color: B.pants }}>확인</Button>
          </Box>
        )}
        {!visiting && md && isGiftDayKST() && (
          <Box role="status" sx={{ pointerEvents: 'auto', display: 'flex', alignItems: 'center', gap: '8px', px: '12px', py: '8px', borderRadius: '14px', bgcolor: alpha(B.cream, 'f6'), border: `1.5px solid ${alpha('#B3262B', '77')}`, boxShadow: '0 2px 10px rgba(0,0,0,0.16)' }}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography sx={{ fontFamily: "'Jua',sans-serif", color: '#B3262B', fontSize: '0.95rem', lineHeight: 1.25 }}>🎄 크리스마스 선물상자</Typography>
              <Typography sx={{ fontSize: '0.74rem', color: xmasMsg === 'error' ? '#B3261E' : alpha(B.dark, 'cc'), fontFamily: "'Noto Sans KR',sans-serif", lineHeight: 1.35 }}>
                {xmasMsg === 'error' ? '못 열었어요. 잠시 뒤 다시 눌러 주세요' : xmasClaimedToday(md) ? '오늘 선물은 받았어요 🎁 (12/24·12/25 하루 한 번)' : `열면 코인 ${XMAS_GIFT.coin}개!`}
              </Typography>
            </Box>
            {!xmasClaimedToday(md) && <Button onClick={openXmas} disabled={xmasBusy} sx={{ minHeight: 44, px: '14px', borderRadius: '999px', fontFamily: "'Jua',sans-serif", fontSize: '0.9rem', color: '#fff', bgcolor: '#B3262B', '&:hover': { bgcolor: '#8E1B22' } }}>🎁 열기</Button>}
          </Box>
        )}
        {!visiting && player && (
          <Box role="status" sx={{ pointerEvents: 'auto', display: 'flex', alignItems: 'center', gap: '8px', px: '12px', py: '8px', borderRadius: '14px', bgcolor: alpha(B.cream, 'f6'), border: `1.5px solid ${alpha(B.pants, '55')}`, boxShadow: '0 2px 10px rgba(0,0,0,0.16)' }}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography sx={{ fontFamily: "'Jua',sans-serif", color: B.pants, fontSize: '0.95rem', lineHeight: 1.25 }}>🎁 {player.from}의 목소리 {player.state === 'playing' ? '재생 중…' : ''}</Typography>
              <Typography sx={{ fontSize: '0.74rem', color: player.state === 'error' ? '#B3261E' : alpha(B.dark, 'cc'), fontWeight: player.state === 'error' ? 700 : 400, fontFamily: "'Noto Sans KR',sans-serif", lineHeight: 1.35 }}>
                {player.state === 'error' ? '이 기기에서 재생하지 못했어요. 햄찌가왕에서 다시 들어 볼 수 있어요' : '햄찌가왕에 보관됐어요 👑'}
              </Typography>
            </Box>
            {player.state !== 'playing' && player.state !== 'error' && <Button aria-label="다시 듣기" onClick={replay} sx={{ minWidth: 44, minHeight: 44, borderRadius: '12px', fontSize: '1rem', color: B.pants }}>▶</Button>}
            <Button aria-label="닫기" onClick={() => { const a = playerAudio.current; if (a) a.pause(); setPlayer(null); bgm.unduck(); }} sx={{ minWidth: 44, minHeight: 44, borderRadius: '12px', color: alpha(B.dark, 'aa') }}>✕</Button>
          </Box>
        )}
        </Box>
        {cur?.state === 'ready' ? (
          <HamsterVillage key={view} paused={gardenOpen || kitchenOpen || !!farmView || escOpen || themeOpen || !!arcade || !!etc || bagOpen || !!shopOpen} fill editTick={visiting ? 0 : editTick} editOutside={!visiting} readOnly={visiting} visiting={visiting} userName={who} main={cur.data}
            stage={STAGES[Math.min(cur.data.stage, STAGES.length - 1)]}
            owned={ownedOf(cur.data)} pets={petsOf(cur.data)} poop={cur.data.villagePoop} look={villageOf(cur.data)}
            cleaners={cleanersOf(cur.data)} onPoopClean={visiting ? null : care.cleanVillagePoops}
            outfit={outfitOf(cur.data)} babyOutfit={babyOutfitOf(cur.data)} stages={STAGES} care={visiting ? null : careProps} gifts={gifts} onGift={visiting ? null : openBox} onArrange={visiting ? null : care.arrange} onPhoto={visiting ? null : care.setPhoto} onFrameSide={visiting ? null : care.setFrameSide} music={bgm.playing}
            guest={roomGuest} mainAway={roomMainAway} event={event} anniv={annivToday} onPlay={roomGuest && !roomGuest.called ? onPlay : null} breed={breedProps} onUnlock={visiting ? null : onUnlock} onArcade={visiting ? null : () => setArcade({ start: null })} onEgg={onEgg} family={famFurs} onFamily={() => setFamOpen(true)} onFarm={visiting ? null : () => setGardenOpen(true)} onKitchen={visiting ? null : () => setKitchenOpen(true)} pitTick={visiting ? 0 : pitTick} onPit={() => setThemeOpen(true)} escMood={visiting ? null : escMood} onEscMoodEnd={escMoodEnd} />
        ) : (
          <Box sx={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', p: 3, textAlign: 'center' }}>
            <Box>
              <Typography sx={{ fontFamily: "'Jua',sans-serif", color: B.pants }}>
                {cur?.state === 'error' ? '😿 마을을 불러오지 못했어요' : `🐹 ${who}의 마을로 가는 중...`}
              </Typography>
              {cur?.state === 'error' && (
                <Button onClick={() => (visiting ? load(otherUser, setPartner) : care.retry())}
                  sx={{ mt: 1, minHeight: 44, fontFamily: "'Noto Sans KR',sans-serif", color: B.pants, textDecoration: 'underline' }}>다시 시도</Button>
              )}
            </Box>
          </Box>
        )}
        {visiting && partner?.state === 'ready' && md && (
          <Box sx={{ position: 'absolute', left: 10, right: 10, bottom: 10, zIndex: 3000, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px', pointerEvents: 'none' }}>
            {vmsg && <Typography role="status" sx={{ px: '12px', py: '4px', borderRadius: '999px', bgcolor: alpha(B.cream, 'f2'), fontSize: '0.76rem', fontWeight: 700, color: B.dark, fontFamily: "'Noto Sans KR',sans-serif", boxShadow: '0 1px 6px rgba(0,0,0,0.16)' }}>{vmsg}</Typography>}
            <Box sx={{ display: 'flex', gap: '8px', pointerEvents: 'auto', flexWrap: 'wrap', justifyContent: 'center' }}>
              {/* 이모지만 있는 작은 동그라미 버튼(미니룸을 덜 가리게). 뜻은 aria-label, 했으면 흐리게 + 작은 체크 */}
              {[{ k: 'feed', e: '🍚', done: sent.fed, off: partnerDead, label: '밥 주기', doneLabel: '오늘 밥 줬어요', offLabel: '햄찌가 쉬는 중' },
                { k: 'like', e: '💗', done: sent.liked, off: false, label: '좋아요', doneLabel: '오늘 좋아요 눌렀어요' },
                { k: 'gift', e: '🎁', done: giftSentOn(md, today), off: gifts.length >= GIFT.maxPending, label: '선물 두고 가기', doneLabel: '오늘 선물 보냈어요', offLabel: '선물상자가 가득해요' }].map((b) => (
                <Button key={b.k} disabled={busy || b.done || b.off} onClick={() => (b.k === 'gift' ? setGiftOpen(true) : doVisit(b.k))}
                  aria-label={b.off ? b.offLabel : b.done ? b.doneLabel : b.label} title={b.off ? b.offLabel : b.done ? b.doneLabel : b.label}
                  sx={{ position: 'relative', minWidth: 44, width: 44, height: 44, p: 0, borderRadius: '50%', fontSize: '1.3rem', lineHeight: 1, bgcolor: alpha(B.cream, 'f2'), border: `1.5px solid ${alpha(B.pants, '66')}`, boxShadow: '0 2px 6px rgba(0,0,0,0.18)',
                    '&:hover': { bgcolor: alpha(B.cream, 'f2') }, '&.Mui-disabled': { opacity: 0.45, bgcolor: alpha(B.cream, 'cc') } }}>
                  {b.e}
                  {b.done && <Box component="span" aria-hidden="true" sx={{ position: 'absolute', right: -2, bottom: -2, width: 16, height: 16, borderRadius: '50%', bgcolor: '#43A047', color: '#fff', fontSize: '0.62rem', lineHeight: '16px', textAlign: 'center' }}>✓</Box>}
                </Button>
              ))}
            </Box>
          </Box>
        )}
      </Box>
      {tab === 'home' && postProps && <IlchonStrip {...postProps} />}
      {tab === 'album' && (curData ? <MiniAlbum db={db} storage={storage} me={currentUser} owner={who} visiting={visiting} />
        : <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: CY_FONT, fontSize: '0.8rem', color: 'var(--cy-muted)' }}>불러오는 중…</Box>)}
      {tab === 'profile' && (curData ? <MiniProfile db={db} storage={storage} me={currentUser} owner={who} partnerName={who === currentUser ? otherUser : currentUser} ownerData={curData} stages={STAGES} today={today} startDate={startDate} onSave={saveProfile} onSaveStart={saveStart} />
        : <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: CY_FONT, fontSize: '0.8rem', color: 'var(--cy-muted)' }}>불러오는 중…</Box>)}
      {tab === 'guest' && (postProps ? <Guestbook {...postProps} myStage={myStage} />
        : <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: CY_FONT, fontSize: '0.8rem', color: 'var(--cy-muted)' }}>{cur?.state === 'error' ? '불러오지 못했어요' : '불러오는 중…'}</Box>)}
      </Box>
      </Box>
      <Box role="tablist" aria-label="홈피 메뉴" sx={{ flexShrink: 0, width: 30, display: 'flex', flexDirection: 'column', gap: '3px', pt: '14px' }}>
        {[['home', '홈'], ['profile', '프로필'], ['album', '사진첩'], ['guest', '방명록']].map(([k, t]) => (
          <Box key={k} component="button" type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
            sx={{ width: 30, minHeight: k === 'home' ? 48 : 72, p: 0, ml: '-1px', border: '1px solid var(--cy-line)', borderLeft: tab === k ? '1px solid var(--cy-panel)' : '1px solid var(--cy-line)', borderRadius: '0 6px 6px 0', cursor: 'pointer',
              writingMode: 'vertical-rl', textOrientation: 'upright', letterSpacing: '0.05em', fontFamily: CY_FONT, fontSize: '0.74rem', fontWeight: 800,
              bgcolor: tab === k ? 'var(--cy-panel)' : 'var(--cy-tab)', color: tab === k ? 'var(--cy-title)' : '#fff' }}>{t}</Box>
        ))}
      </Box>
      </Box>
      {/* 아기 탄생 → 이름 짓기(닫으면 임시 이름 '아기'로 지내다가 다음에 들어올 때 다시 묻는다) */}
      <Dialog open={!!pendingBaby && !nameLater && !shaking} onClose={() => setNameLater(true)} PaperProps={{ sx: { borderRadius: '18px', p: '18px', width: 'min(340px, 92vw)', bgcolor: B.cream } }}>
        <Typography sx={{ fontFamily: "'Jua',sans-serif", fontSize: '1.2rem', color: '#C2185B', textAlign: 'center', lineHeight: 1.4 }}>🍼 아기가 탄생했어요 !<br />이름을 지어주세요</Typography>
        {babyShakes != null && <Typography sx={{ mt: '4px', fontSize: '0.82rem', fontWeight: 700, color: '#FF4F86', textAlign: 'center', fontFamily: "'Noto Sans KR',sans-serif" }}>햄찌가 총 {babyShakes}번 박았어요! 💞</Typography>}
        <Typography sx={{ mt: '6px', fontSize: '0.76rem', color: alpha(B.dark, 'aa'), textAlign: 'center', fontFamily: "'Noto Sans KR',sans-serif" }}>
          {pendingBaby?.parents?.length ? `${pendingBaby.parents.join(' 햄찌 💞 ')} 햄찌의 아기 · ` : ''}최대 {PET_NAME_MAX}자
        </Typography>
        <Box component="input" value={nameInput} maxLength={PET_NAME_MAX} placeholder="아기 이름" aria-label="아기 이름" autoFocus
          onChange={(e) => { setNameInput(e.target.value); setNameErr(''); }} onKeyDown={(e) => { if (e.key === 'Enter') saveBabyName(); }}
          sx={{ mt: '12px', width: '100%', boxSizing: 'border-box', height: 46, px: '14px', borderRadius: '12px', border: `1.5px solid ${alpha('#FF6B9D', '88')}`, fontSize: '16px', fontFamily: "'Noto Sans KR',sans-serif", outline: 'none', bgcolor: '#fff', color: B.dark }} />
        {nameErr && <Typography role="alert" sx={{ mt: '6px', fontSize: '0.76rem', color: '#B3261E', fontFamily: "'Noto Sans KR',sans-serif" }}>{nameErr}</Typography>}
        <Box sx={{ display: 'flex', gap: '8px', mt: '14px' }}>
          <Button onClick={() => setNameLater(true)} sx={{ flex: 1, minHeight: 44, borderRadius: '12px', fontFamily: "'Jua',sans-serif", color: alpha(B.dark, 'aa') }}>나중에</Button>
          <Button onClick={saveBabyName} disabled={nameBusy || !nameInput.trim()} sx={{ flex: 2, minHeight: 44, borderRadius: '12px', fontFamily: "'Jua',sans-serif", color: '#fff', bgcolor: '#FF6B9D', '&:hover': { bgcolor: '#E0558A' }, '&.Mui-disabled': { color: '#fff', opacity: 0.5 } }}>이름 짓기</Button>
        </Box>
      </Dialog>
      {bagOpen && md && <MissionDialog open={bagOpen} view="bag" onClose={() => setBagOpen(false)} me={md} today={today} stageName={walkStageOf(md)} onWear={(o) => care.wear(o)} onHang={(id) => care.equip('object', id)} />}
      {etc && md && <EtcDialog open={!!etc} tab={etc} onTab={setEtc} onClose={() => setEtc(null)} tabs={[
        { id: 'mission', label: '🎯 미션', dot: missionReady, node: <MissionDialog embed me={md} today={today} stageName={walkStageOf(md)} /> },
        { id: 'dex', label: '📖 도감', dot: dexReady, node: <DexDialog embed me={md} partner={otherData} stageName={walkStageOf(md)} onClaim={onDexClaim} onTitle={onDexTitle} /> },
        ...(canWalk ? [{ id: 'walk', label: '🗺️ 산책', node: <WalkMap embed me={md} otherName={otherUser} myHamster={walkHamsterOf(md)} otherHamster={walkHamsterOf(walkOther)} today={today} onArrive={onWalkArrive} onPhoto={onWalkPhoto} onOpenAlbum={() => { setEtc(null); setTab('album'); }} /> }] : []),
        { id: 'family', label: '🌳 가계도', node: <FamilyTree embed a={{ name: currentUser, data: md }} b={otherData ? { name: otherUser, data: otherData } : null} stages={STAGES} /> },
      ]} />}
      {eggToast && <Box role="status" sx={{ position: 'fixed', left: 0, right: 0, mx: 'auto', width: 'fit-content', maxWidth: 'calc(100% - 32px)', bottom: 'calc(env(safe-area-inset-bottom) + 96px)', px: '16px', py: '10px', borderRadius: '16px', bgcolor: 'rgba(40,30,20,0.9)', color: '#fff', fontFamily: "'Noto Sans KR',sans-serif", fontSize: '0.84rem', fontWeight: 700, zIndex: 1400, textAlign: 'center' }}>{eggToast}</Box>}
      {gardenOpen && md && <GardenDialog open={!!gardenOpen} instant={gardenOpen === 'swap'} onClose={() => setGardenOpen(false)} db={db} docRef={care.docRef} me={currentUser} otherName={otherUser} myData={md} today={today}
        hamster={!md.isDead && (md.stage ?? 0) > 0 && !myAway ? walkHamsterOf(md) : null} onPatch={care.patchMe} onCoin={care.showCoinGain}
        loadOther={async () => { const snap = await getDoc(doc(db, 'couple_tamagotchi', COUPLE_ID)); return (snap.exists() ? snap.data() : {})[otherUser] ?? null; }}
        onOpenShop={() => { setGardenOpen(false); setShopOpen('seed'); }} onPath={() => swapTo(FarmDialog, () => { setGardenOpen(false); setFarmView('sign'); })} />}
      {themeOpen && md && <ThemePick open={!!themeOpen} instant={themeOpen === 'back'} runs={md.escape ?? {}} onClose={() => setThemeOpen(false)} onPick={(id) => { if (ESC_THEMES[id]) swapTo(ESC_THEMES[id].Dialog, () => { setThemeOpen(false); setEscTheme(id); setEscOpen(true); }); }} cleared={md.escapeClear ?? {}} />}
      {escOpen && md && <escT.Dialog key={escTheme} open={escOpen} onClose={() => setEscOpen(false)} onExit={() => { setEscOpen(false); setThemeOpen('back'); }} initial={md.escape?.[escT.meta.id]} owner={currentUser}
        hamster={!md.isDead && (md.stage ?? 0) > 0 ? walkHamsterOf(md) : null} onSave={onEscSave} onClear={onEscClear} onDown={escDown} onWake={() => setEscMood({ kind: 'wake', n: Date.now() })} />}
      {kitchenOpen && md && <KitchenDialog open={kitchenOpen} onClose={() => setKitchenOpen(false)} db={db} docRef={care.docRef} me={currentUser} other={otherUser} myData={md} today={today}
        hamster={!md.isDead && (md.stage ?? 0) > 0 && !myAway ? walkHamsterOf(md) : null} onPatch={care.patchMe} onCoin={care.showCoinGain} />}
      {farmView && md && <FarmDialog key={farmView} open={!!farmView} view={farmView} onClose={() => setFarmView(null)} db={db} docRef={care.docRef} me={currentUser} myData={md} today={today}
        hamster={!md.isDead && (md.stage ?? 0) > 0 && !myAway ? walkHamsterOf(md) : null} onPatch={care.patchMe} onCoin={care.showCoinGain} onFlower={() => swapTo(GardenDialog, () => { setFarmView(null); setGardenOpen('swap'); })}
        otherName={otherUser} loadOther={async () => { const snap = await getDoc(doc(db, 'couple_tamagotchi', COUPLE_ID)); return (snap.exists() ? snap.data() : {})[otherUser] ?? null; }} />}
      {famOpen && curData && <FamilyTree open={famOpen} onClose={() => setFamOpen(false)} a={{ name: who, data: curData }} b={famOther ? { name: visiting ? currentUser : otherUser, data: famOther } : null} stages={STAGES} />}
      {arcade && md && <ArcadeDialog open={!!arcade} start={arcade.start} onClose={() => { setArcade(null); if (new URLSearchParams(location.search).get('arcade')) navigate('/village', { replace: true }); }} me={md} meName={currentUser} otherName={otherUser} other={arcOther} today={today} hamster={arcHamster} onRecord={onRecord} onDuelWin={onDuelWin} onEscape={visiting ? null : () => { setArcade(null); setPitTick((n) => n + 1); }} />}
      {bgmOpen && md && <BgmDialog open={bgmOpen} onClose={() => setBgmOpen(false)} db={db} docRef={care.docRef} me={currentUser} myData={md} onPatch={care.patchMe} bgm={bgm} />}
      {giftOpen && <VoiceGiftDialog open={giftOpen} toName={otherUser} onSend={sendVoice} onClose={(sentOk) => { setGiftOpen(false); if (sentOk) setVmsg(`🎁 ${otherUser}의 마을에 선물상자를 두고 왔어요! 알림도 갔어요`); }} />}
      {md && <ShopDialog open={!!shopOpen} initialTab={shopOpen === 'wear' || shopOpen === 'seed' ? shopOpen : 'object'} onClose={() => setShopOpen(false)} db={db} docRef={care.docRef} userName={currentUser} me={md} today={today} stageName={myStage?.name} onPurchased={care.patchMe} onEquip={care.equip} onWear={care.wear} />}
    </Box>
  );
}
