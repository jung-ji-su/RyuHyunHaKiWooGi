import { memo, useState, useEffect, useLayoutEffect, useRef, useMemo } from 'react';
import { Box, Typography } from '@mui/material';
import { keyframes } from '@mui/material/styles';
import { alpha, B } from '../lib/constants';
import { HouseArt, WheelArt, BroomArt } from './HamsterShop';
import { coinsOf, KEY_ID, skinOf, simulatePoop, DIRTY_MS, xpPenaltyFor, itemOf, DEFAULT_FLOOR, DEFAULT_BG, petStageOf, petScaleOf, genderOf, isBaby } from '../lib/hamsterEconomy';
import { SkyArt } from './VillageDecor';
import VillageRoom from './VillageRoom';
import { DIM, SLOTS, PHOTO_AR } from './villageDecorData';
import LightLayer from './VillageLight';
import { todOf, litOf, lightingOf, LIGHTS, FAIRY_COLORS } from '../lib/daylight';
import { roomGeometry, windowQuad, PX } from '../lib/roomArt';
import { OBJECT_ART } from './villageObjectArt';
import PixelObj from './PixelObject';
import { furOf } from '../lib/hamsterFur';
import { splitRooms, cellXY, flipOf, dirOf, CELLS, gridItemsOf } from '../lib/villageGrid';
import MissionFx from './MissionFx';
import { fxOfOutfit } from '../lib/missions';
import { stageSprite, eggSprite, objSprite, walkSprite, cleanerSprite, broomSprite, dressedSprite, poseSprite, POSES, PIXEL_IMG, hasDir, baseDir, DIR_NAMES } from '../lib/pixelSprites';
import { pickPose, moodsOf, POSE_PLAN, ONCE } from '../lib/hamsterMood';
import SpeechBubbleBody from './SpeechBubble';
import FramePhotoPicker from './FramePhotoPicker';
import { OBJ_ACTIONS, planCommand, groundBounds, clampSpot, houseDoorOf, wheelSpotOf } from '../lib/villageActions';
import RoomEventDecor from './RoomEventDecor';
import SeasonDecor from './SeasonDecor';
import { seasonIdOf } from '../lib/seasonEvent';
import { DUO } from '../lib/hamsterAway';
import { onShake, setShakeQuiet, primeShake, shakeQuiet } from '../lib/shakeSensor';
import { wreathOf } from '../lib/seasonGeo';
import EscapeDoor from './EscapeDoor';
import WallCrack from './WallCrack';
import { crackBox } from '../lib/wallCrackGeo';
import { HorrorBadge } from '../escape/horror/art';

const GUEST_TAG = { emoji: '🧳', label: '놀러 옴', color: '#FF6B9D' };
const CALL_TAG = { emoji: '💞', label: '불려 옴', color: '#FF6B9D' };   // 섹수하기로 잠깐 불러온 상대 햄찌   // 손님 햄찌 머리 위 표시

// 햄찌 마을 — 보유한 햄찌(메인 + 입양)와 산 아이템(집·쳇바퀴)이 있는 공간. 전체 화면(/village)에서 쓴다.
// 성능: 움직임은 전부 transform/opacity. JS는 "다음 목적지"를 몇 초에 한 번 정할 뿐이고(프레임마다 도는 루프 없음),
// 이동은 CSS transition, 걷는 몸짓은 CSS keyframes가 한다. 탭이 숨겨지거나 화면 밖이면 타이머를 멈추고,
// prefers-reduced-motion이면 걸어 다니지 않고 제자리에 서 있는다.

// 레이아웃 수치는 장면 크기(W×H)에서 계산한다. fill(전체 화면)이면 넓은 공간에 맞춰 햄찌·집·바퀴를 키우고 이동 범위를 넓힌다.
const SMALL = { sz: 56, horizon: 104, yMin: 126, yMax: 174, speed: 48, scale: 1.5, house: { w: 66, h: Math.round(66 / PHOTO_AR.house), left: 14, base: 122 }, wheel: { w: Math.round(66 * PHOTO_AR.wheel), h: 66, right: 14, base: 122 }, fs: '0.72rem', sceneH: 202 };
function makeLayout(W, H, fill, barH = 0) {   // barH: 아래 돌봄 버튼 줄이 차지하는 높이(내 마을) — 햄찌가 버튼 뒤로 못 가게 땅 아래쪽을 줄인다
  if (!fill || !W || !H) return SMALL;
  // 2026-12-07 미니홈피 미니룸: 창 테두리 안(폭 약 378px)에 들어가면서 햄찌·집·바퀴를 조금 줄였다(예전 W×0.21 / W÷150)
  const sz = Math.round(Math.min(88, Math.max(60, W * 0.185)));       // 378px → 70
  const scale = Math.min(2.8, Math.max(2.0, W / 165));                // 378px → 2.29 (집·바퀴 약 101×92)
  const w = Math.round(44 * scale), h = Math.round(w / PHOTO_AR.house);   // 집(사진 비율)
  const wh = Math.round(44 * scale), ww = Math.round(wh * PHOTO_AR.wheel);   // 쳇바퀴(세로로 긴 사진)
  // 미니룸(싸이월드 방 시점): 가운데 모서리에서 바닥이 시작하는 높이 cy, 벽 밑선 기울기 s(양옆으로 갈수록 내려감). 방 그림은 VillageRoom.
  const cy = Math.round(Math.min(H * 0.24, 190)), s = 0.5;   // 2026-12-08: 액자를 크게 걸려고 벽을 조금 높임(0.22 → 0.24)
  const side = cy + (W / 2) * s;                                       // 양 끝 벽 밑선
  const horizon = cy;                                                  // 바닥이 시작하는 가장 높은 곳(물건 칸 row 비율의 기준)
  const base = Math.round(side + 10);                                  // 집·쳇바퀴는 양쪽 벽 앞에 붙여 둔다
  const edge = Math.round(W * 0.04);
  const yMin = Math.round(cy + (W / 2) * s * 0.75);                    // 햄찌 발이 벽 위로 올라가지 않게(양 끝에서 조금만 겹침)
  return { sz, horizon, yMin, yMax: H - 32 - barH, speed: 62, scale, house: { w, h, left: edge, base }, wheel: { w: ww, h: wh, right: edge, base }, fs: '0.82rem', sceneH: H, fill: true, room: { cy, s } };
}

// 통통 튀기(2026-12-08): 뛰기 직전 눌렸다(squash) → 공중에서 늘어나고(stretch) → 착지하며 다시 눌린다
const hop = keyframes`
  0%, 100% { transform: translateY(0) scale(1, 1) rotate(-3deg); }
  14% { transform: translateY(0) scale(1.14, 0.86) rotate(-3deg); }
  46% { transform: translateY(-7px) scale(0.92, 1.1) rotate(3deg); }
  78% { transform: translateY(0) scale(1.1, 0.9) rotate(0deg); }
`;
// 술래잡기에서 잡혔을 때: 앞으로 고꾸라져 납작 → 튕기듯 일어나 늘어났다가 → 착지
// 지하 주방 구멍으로 내려가기(2026-12-09): 아래로 내려가며 구멍 선 아래 부분부터 잘려 사라진다(그림 안쪽 장식 transform)
const sinkDown = keyframes`
  0% { transform: translateY(0); clip-path: inset(0 0 0 0); opacity: 1; }
  20% { transform: translateY(-6%); clip-path: inset(0 0 0 0); }
  100% { transform: translateY(70%); clip-path: inset(0 0 70% 0); opacity: 0.6; }
`;
// 몸짓(2026-12-09): 점프는 그림(웅크림→쭉→착지)과 같은 0.68초 주기로 위로 뜬다. 깜짝은 한 번 폴짝
const pJump = keyframes`
  0%, 22% { transform: translateY(0); }
  45% { transform: translateY(-42%); }
  70% { transform: translateY(-14%); }
  85%, 100% { transform: translateY(0); }
`;
const pSurprise = keyframes`
  0% { transform: translateY(0); }
  35% { transform: translateY(-26%); }
  70%, 100% { transform: translateY(0); }
`;
const pBreath = keyframes`
  0%, 100% { transform: scaleY(1); }
  50% { transform: scaleY(0.97); }
`;
const tumble = keyframes`
  0% { transform: rotate(0) translateY(0) scale(1, 1); }
  18% { transform: rotate(-78deg) translateY(8%) scale(1.08, 0.88); }
  42% { transform: rotate(-88deg) translateY(10%) scale(1.16, 0.8); }
  64% { transform: rotate(-8deg) translateY(-16%) scale(0.86, 1.16); }
  82% { transform: rotate(3deg) translateY(0) scale(1.12, 0.88); }
  100% { transform: rotate(0) translateY(0) scale(1, 1); }
`;
// 배고픈 햄찌: 배가 꼬르륵 들썩
const rumble = keyframes`
  0%, 100% { transform: translateX(0) scale(1, 1); }
  20% { transform: translateX(-1.5px) scale(1.05, 0.96); }
  40% { transform: translateX(1.5px) scale(0.98, 1.02); }
  60% { transform: translateX(-1px) scale(1.04, 0.97); }
  80% { transform: translateX(1px) scale(1, 1); }
`;
const run = keyframes`
  0%, 100% { transform: translateY(0) rotate(-6deg); }
  50% { transform: translateY(-3px) rotate(6deg); }
`;
const nibble = keyframes`
  0%, 100% { transform: translateY(0) rotate(0); }
  50% { transform: translateY(2px) rotate(3deg); }
`;
const sway = keyframes`
  0%, 100% { transform: rotate(-5deg); }
  50% { transform: rotate(5deg); }
`;
const jab = keyframes`
  0%, 100% { transform: translateX(0) rotate(0); }
  40% { transform: translateX(4px) rotate(7deg); }
  60% { transform: translateX(4px) rotate(7deg); }
`;
// 두 번째 방(2026-12-08): 잠긴 문 = 자물쇠 덜컹, 열쇠 = 다가와 반짝이며 철컥 돌아감, 방 바꾸기 = 옆으로 밀기
const rattle = keyframes`
  0%, 100% { transform: rotate(0deg) translateX(0); }
  15% { transform: rotate(-16deg) translateX(-2px); }
  30% { transform: rotate(13deg) translateX(2px); }
  45% { transform: rotate(-10deg) translateX(-1px); }
  60% { transform: rotate(7deg) translateX(1px); }
  75% { transform: rotate(-3deg); }
`;
const keyTurn = keyframes`
  0% { transform: translate(-34px, 26px) scale(0.5) rotate(-20deg); opacity: 0; }
  30% { transform: translate(0, 0) scale(1.15) rotate(0deg); opacity: 1; }
  55% { transform: translate(0, 0) scale(1.15) rotate(0deg); opacity: 1; }
  72% { transform: translate(0, 0) scale(1.2) rotate(90deg); opacity: 1; }
  100% { transform: translate(0, -10px) scale(1.4) rotate(90deg); opacity: 0; }
`;
const clack = keyframes`
  0%, 55% { transform: scale(0.3); opacity: 0; }
  70% { transform: scale(1.25); opacity: 1; }
  85% { transform: scale(1); opacity: 1; }
  100% { transform: scale(1) translateY(-8px); opacity: 0; }
`;
const slideOutL = keyframes`
  from { transform: translateX(0); opacity: 1; }
  to { transform: translateX(-46px); opacity: 0; }
`;
const slideOutR = keyframes`
  from { transform: translateX(0); opacity: 1; }
  to { transform: translateX(46px); opacity: 0; }
`;
const slideInR = keyframes`
  from { transform: translateX(46px); opacity: 0; }
  to { transform: translateX(0); opacity: 1; }
`;
const slideInL = keyframes`
  from { transform: translateX(-46px); opacity: 0; }
  to { transform: translateX(0); opacity: 1; }
`;
// 금붕어 구경: 몸을 앞으로 기울여 들여다보다가 고개 갸웃
const peek = keyframes`
  0%, 100% { transform: rotate(0) translateY(0); }
  30% { transform: rotate(9deg) translateY(1px); }
  55% { transform: rotate(9deg) translateY(1px); }
  75% { transform: rotate(-4deg) translateY(0); }
`;
// 비눗방울 잡기: 높이 뛰어올라 앞발 쭉(눌림 → 늘어남 → 착지)
const leap = keyframes`
  0%, 100% { transform: translateY(0) scale(1, 1); }
  12% { transform: translateY(0) scale(1.16, 0.84); }
  45% { transform: translateY(-16px) scale(0.9, 1.14) rotate(-8deg); }
  60% { transform: translateY(-14px) scale(0.94, 1.08) rotate(6deg); }
  86% { transform: translateY(0) scale(1.12, 0.88); }
`;
const dance = keyframes`
  0%, 100% { transform: translateY(0) rotate(-10deg); }
  25% { transform: translateY(-7px) rotate(0deg); }
  50% { transform: translateY(0) rotate(10deg); }
  75% { transform: translateY(-7px) rotate(0deg); }
`;
// 같이 놀기 연출(2026-12-08 "더 리얼하게") — 전부 그림 안쪽 상자의 transform 애니메이션(위치는 left/top이 맡는다)
const kissLean = keyframes`
  0%, 100% { transform: translateX(0) rotate(0); }
  30% { transform: translateX(9%) rotate(7deg); }
  45%, 70% { transform: translateX(13%) rotate(9deg); }
  58% { transform: translateX(15%) rotate(10deg) scaleY(0.96); }
  85% { transform: translateX(0) rotate(-2deg); }
`;
const pucker = keyframes`
  0%, 22% { transform: scaleX(0); }
  40%, 72% { transform: scaleX(1); }
  56% { transform: scaleX(1.15) scaleY(1.1); }
  88%, 100% { transform: scaleX(0); }
`;
const smack = keyframes`
  0%, 48% { opacity: 0; transform: translate(-50%, 0) scale(0.4); }
  58% { opacity: 1; transform: translate(-50%, -4px) scale(1.15); }
  80% { opacity: 1; transform: translate(-50%, -12px) scale(1); }
  100% { opacity: 0; transform: translate(-50%, -20px) scale(0.9); }
`;
const dSpin = keyframes`
  0%, 100% { transform: translateY(0) scaleX(1); }
  25% { transform: translateY(-32%) scaleX(0.15); }
  50% { transform: translateY(-42%) scaleX(-1); }
  75% { transform: translateY(-32%) scaleX(0.15); }
`;
const dWiggle = keyframes`
  0%, 50%, 100% { transform: rotate(0) translateY(0); }
  25% { transform: rotate(-18deg) translateY(-8%); }
  75% { transform: rotate(18deg) translateY(-8%); }
`;
const dJump = keyframes`
  0%, 100% { transform: translateY(0) scale(1, 1); }
  15% { transform: translateY(0) scale(1.22, 0.78); }
  45% { transform: translateY(-58%) scale(0.9, 1.14) rotate(-12deg); }
  70% { transform: translateY(0) scale(1.18, 0.82); }
  85% { transform: translateY(-10%) scale(1, 1); }
`;
const dSquat = keyframes`
  0%, 100% { transform: scale(1, 1) rotate(0); }
  25% { transform: scale(1.24, 0.7) rotate(-6deg); }
  50% { transform: scale(0.9, 1.16) translateY(-10%) rotate(0); }
  75% { transform: scale(1.24, 0.7) rotate(6deg); }
`;
const dSlide = keyframes`
  0%, 100% { transform: rotate(-4deg) translateY(0); }
  50% { transform: rotate(-16deg) translateY(-14%); }
`;
const runLean = keyframes`
  0%, 100% { transform: translateY(0) rotate(10deg); }
  50% { transform: translateY(-9%) rotate(14deg); }
`;
const bow = keyframes`
  0%, 100% { transform: rotate(0) translateY(0); }
  30%, 55% { transform: rotate(18deg) translateY(4%); }
  75% { transform: rotate(-4deg) translateY(-6%); }
`;
const wave = keyframes`
  0%, 100% { transform: translateX(-50%) rotate(-12deg); }
  50% { transform: translateX(-50%) rotate(22deg); }
`;
const popIn = keyframes`
  0% { transform: scale(1.6); opacity: 0.3; }
  100% { transform: scale(1); opacity: 1; }
`;
const floatUp = keyframes`
  0% { transform: translate(-50%, 4px); opacity: 1; }
  65% { opacity: 1; }
  100% { transform: translate(-50%, -18px); opacity: 0; }
`;
const giftHop = keyframes`
  0%, 60%, 100% { transform: translateY(0) rotate(0); }
  70% { transform: translateY(-6px) rotate(-6deg); }
  80% { transform: translateY(0) rotate(5deg); }
  90% { transform: translateY(-3px) rotate(-3deg); }
`;
const poopIn = keyframes`
  0% { transform: scale(0); opacity: 0; }
  70% { transform: scale(1.15); opacity: 1; }
  100% { transform: scale(1); opacity: 1; }
`;
const sweep = keyframes`
  0%, 100% { transform: rotate(-18deg); }
  50% { transform: rotate(22deg); }
`;
const flyA = keyframes`
  0% { transform: rotate(0deg) translateX(9px) rotate(0deg); }
  100% { transform: rotate(360deg) translateX(9px) rotate(-360deg); }
`;
const stink = keyframes`
  0% { transform: translateY(0); opacity: 0; }
  30% { opacity: 0.8; }
  100% { transform: translateY(-10px); opacity: 0; }
`;
const rnd = (a, b) => a + Math.random() * (b - a);
// ── 이스터에그(2026-12-08) 연출 — 그림 안쪽 장식 transform만(위치는 left/top) ──
const puff = keyframes`
  0%, 100% { transform: scale(1, 1) rotate(0); }
  25% { transform: scale(1.07, 0.97) rotate(-3deg); }
  50% { transform: scale(1.1, 0.95) rotate(0); }
  75% { transform: scale(1.07, 0.97) rotate(3deg); }
`;
const cheek = keyframes`
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.3); }
`;
const melt = keyframes`
  0% { transform: scale(1, 1); }
  22% { transform: scale(0.92, 1.1); }
  55% { transform: scale(1.25, 0.62); }
  75% { transform: scale(1.45, 0.42); }
  88% { transform: scale(1.36, 0.48); }
  100% { transform: scale(1.42, 0.44); }
`;
const fanSwing = keyframes`
  0%, 100% { transform: rotate(-30deg); }
  50% { transform: rotate(25deg); }
`;
const wag = keyframes`
  0%, 100% { transform: rotate(-35deg); }
  50% { transform: rotate(35deg); }
`;
const reach = keyframes`
  0%, 100% { transform: translateY(0) scale(1, 1); }
  45%, 60% { transform: translateY(-16%) scale(0.94, 1.1); }
`;
const walletShake = keyframes`
  0%, 100% { transform: rotate(0) translateY(0); }
  20% { transform: rotate(-28deg) translateY(-3px); }
  40% { transform: rotate(20deg) translateY(1px); }
  60% { transform: rotate(-28deg) translateY(-3px); }
  80% { transform: rotate(18deg) translateY(0); }
`;
const tearDrop = keyframes`
  0% { transform: translateY(0); opacity: 0; }
  15% { opacity: 1; }
  100% { transform: translateY(18px); opacity: 0; }
`;
const yawnK = keyframes`
  0%, 100% { transform: scale(1, 1); }
  35%, 70% { transform: scale(0.95, 1.1); }
`;
const headBob = keyframes`
  0%, 100% { transform: rotate(0); }
  25% { transform: rotate(-8deg); }
  75% { transform: rotate(8deg); }
`;
// 이스터에그 2차(2026-12-12)
const dizzySpin = keyframes`
  0% { transform: rotate(0); }
  45% { transform: rotate(1080deg); }
  55% { transform: rotate(1065deg); }
  65% { transform: rotate(1095deg); }
  75% { transform: rotate(1070deg); }
  85% { transform: rotate(1088deg); }
  100% { transform: rotate(1080deg); }
`;
const fatWaddle = keyframes`
  0%, 100% { transform: scale(1.26, 0.9) rotate(-7deg); }
  50% { transform: scale(1.26, 0.9) rotate(7deg); }
`;
const pantK = keyframes`
  0%, 100% { transform: scale(1, 1); }
  50% { transform: scale(1.04, 0.95); }
`;
const fiveHop = keyframes`
  0%, 100% { transform: translateY(0); }
  20% { transform: translateY(-26%) scale(0.96, 1.06); }
  40% { transform: translateY(0) scale(1.06, 0.94); }
  55% { transform: translateY(0); }
`;
const partyJump = keyframes`
  0%, 100% { transform: translateY(0) scale(1, 1); }
  10% { transform: translateY(0) scale(1.08, 0.9); }
  35% { transform: translateY(-34%) scale(0.94, 1.08) rotate(-6deg); }
  60% { transform: translateY(0) scale(1.06, 0.94); }
`;
const fallDown = keyframes`
  0% { transform: translateY(0) rotate(0); opacity: 0; }
  12% { opacity: 1; }
  100% { transform: translateY(46px) rotate(200deg); opacity: 0; }
`;
const rubEye = keyframes`
  0%, 100% { transform: translate(0, 0); }
  50% { transform: translate(2px, -2px); }
`;
const spinStar = keyframes`
  from { transform: rotate(0); }
  to { transform: rotate(360deg); }
`;
const throwBroom = keyframes`
  0% { transform: translate(0, 0) rotate(0); }
  55% { transform: translate(40px, -38px) rotate(380deg); }
  100% { transform: translate(62px, 10px) rotate(560deg); }
`;
const heartPop = keyframes`
  0% { transform: translateY(0) scale(0.3); opacity: 0; }
  20% { transform: translateY(-6px) scale(1.2); opacity: 1; }
  100% { transform: translateY(-38px) scale(0.9); opacity: 0; }
`;
const angry = keyframes`
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.35); }
`;
// 걷는 중인 햄찌의 "지금 보이는" 자리(출발점·출발 시각으로 보간) — 제자리에 세우는 이스터에그가 목적지로 순간이동하지 않게
const hereOf = (p, now = Date.now()) => {
  if (!p) return { x: 0, y: 0 };
  if ((p.mode !== 'walk' && p.mode !== 'duo') || !(p.dur > 0) || !p.from || !p.t0) return { x: p.x, y: p.y };
  const f = Math.min(1, Math.max(0, (now - p.t0) / (p.dur * 1000)));
  return { x: p.from.x + (p.x - p.from.x) * f, y: p.from.y + (p.y - p.from.y) * f };
};
// 똥 자리(화면 비율 0~1) — 생성 시각과 순번으로 정해진다(다시 열어도, 다른 기기에서도 같은 자리)
const poopSpot = (t, i) => {
  let s = ((Math.floor(t / 1000) ^ (i * 0x9e3779b1)) >>> 0) || 1;
  const r = () => { s = (s + 0x6d2b79f5) >>> 0; let x = s; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  return { fx: r(), fy: r() };
};

// 화면에 보이고 있고 탭이 켜져 있을 때만 true
function useSceneActive(ref) {
  const [vis, setVis] = useState(() => typeof document === 'undefined' || document.visibilityState !== 'hidden');
  const [inView, setInView] = useState(true);
  useEffect(() => {
    const onVis = () => setVis(document.visibilityState !== 'hidden');
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.05 });
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  return vis && inView;
}

// 걷는 방향(2026-12-09): 거의 위(벽 쪽) = 뒷모습 b · 거의 아래 = 정면 f · 거의 옆 = 옆모습 s · 비스듬히 = 대각선 d(앞) / bd(뒤)
const walkDirOf = (from, to) => {
  const dx = Math.abs(to.x - from.x), dy = Math.abs(to.y - from.y), up = to.y < from.y - 6;
  if (dy > dx * 1.6) return up ? 'b' : 'f';
  if (dx > dy * 2.2) return 's';
  return up ? 'bd' : 'd';
};

function useReducedMotion() {
  const [r, setR] = useState(() => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    if (typeof matchMedia === 'undefined') return;
    const mq = matchMedia('(prefers-reduced-motion: reduce)');
    const on = () => setR(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return r;
}

// 목적지 스케줄러: id별로 {x, y, flip, mode, hidden, dur} 상태를 만든다.
function useWander({ ids, W, H, L, active, frozen, hasHouse, hasWheel, blocks = [], music = false, spawn = null, eggCb = null, mood = null, posable = null }) {
  const [pos, setPos] = useState({});
  const posRef = useRef({});
  useEffect(() => { posRef.current = pos; }, [pos]);   // 이동 계산이 최신 좌표를 읽도록
  const key = ids.join('|');
  const lkey = `${L.sz}|${L.yMax}|${L.house.base}|${L.house.w}|${L.wheel.w}|${L.wheel.h}`;
  const blocksRef = useRef(blocks);
  const ctrl = useRef(null);              // 오브젝트 탭 명령(현재 effect가 세운다)
  const duoRef = useRef(null);            // 같이 놀기 명령(손님 햄찌가 있을 때)
  const exitRef = useRef(null);           // 두 번째 방(2026-12-08): 문까지 걸어가 사라지기
  const eggRef = useRef(null);            // 이스터에그(2026-12-08): 제자리 또는 어딘가로 걸어가서 잠깐 특별한 몸짓
  useEffect(() => { blocksRef.current = blocks; });
  const musicRef = useRef(music);                       // BGM이 나오는 중이면 턴테이블 앞으로 춤추러 가는 일이 잦아진다(effect를 다시 돌리지 않게 ref로)
  useEffect(() => { musicRef.current = music; }, [music]);
  const blockKey = blocks.map((b) => `${b.id}:${Math.round(b.cx)}:${Math.round(b.base)}:${Math.round(b.hw)}`).join('|');

  useEffect(() => {
    if (!W) return;
    const maxX = Math.max(0, W - L.sz);
    const houseDoor = houseDoorOf(L), wheelSpot = wheelSpotOf(W, L);   // 오브젝트 탭(villageActions)과 같은 식
    const gb = groundBounds(W, L);
    setPos((prev) => {                       // 새로 생긴 햄찌만 임의 위치에 놓고, 기존 위치는 유지(화면 크기가 바뀌면 범위 안으로 당긴다)
      const next = {};
      ids.forEach((id, i) => {
        const p = prev[id], sp = spawn?.current?.[id];
        if (!p && sp) { delete spawn.current[id]; next[id] = { x: sp.x, y: sp.y, flip: sp.x > W / 2 ? -1 : 1, mode: 'idle', hidden: false, dur: 0 }; return; }   // 옆방에서 문으로 막 들어온 햄찌는 문 앞에서 나타난다
        next[id] = p
          ? { ...p, ...clampSpot(p, gb), hidden: false, act: null, mode: p.mode === 'wheel' || p.mode === 'act' || p.mode === 'use' || p.mode === 'duo' ? 'idle' : p.mode }   // 다시 시작하면 집 안·쳇바퀴·동작 중이던 햄찌도 풀어 준다(좌표가 깨졌으면 땅 안으로)
          : { x: Math.min(maxX, Math.max(0, (maxX * (i + 1)) / (ids.length + 1) + rnd(-20, 20))), y: rnd(L.yMin, L.yMax), flip: i % 2 ? -1 : 1, mode: 'idle', hidden: false, dur: 0 };
      });
      return next;
    });
    const timers = new Set();
    let alive = true;
    const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); if (alive) fn(); }, ms); timers.add(t); };
    const upd = (id, patch) => setPos((p) => (p[id] ? { ...p, [id]: { ...p[id], ...patch } } : p));
    const wheel = { by: null };
    const tgt = {};                           // id → 가는 중인 목적지
    const tok = {};                           // id → 세대 번호: 탭으로 목표가 바뀌면 올려서, 이전 목표의 남은 타이머를 무효로 만든다
    const cmd = {};                           // id → 탭으로 맡은 오브젝트 id(없으면 null)
    const laterFor = (id, fn, ms) => { const g = tok[id] ?? 0; later(() => { if ((tok[id] ?? 0) === g) fn(); }, ms); };

    if (!active || frozen) {                  // 멈춤: 걷던 중이면 제자리로 서게 한다
      setPos((p) => Object.fromEntries(Object.entries(p).map(([id, v]) => [id, { ...v, ...hereOf(v), mode: 'idle', dur: 0, hidden: false, act: null }])));   // 걷던 중이면 지금 보이는 자리에 선다(목적지로 순간이동 X)
      ctrl.current = null; duoRef.current = null; exitRef.current = null; eggRef.current = null;
      return () => { alive = false; timers.forEach(clearTimeout); };
    }

    // 이동은 논리 좌표만: 목적지는 항상 땅 안으로 clamp하고, 숫자가 아니면 직전 위치를 유지한다(좌표가 원점으로 떨어지지 않게).
    const travel = (id, to0, then, mode = 'walk', extra = {}, mul = 1) => {
      const cur = posRef.current[id];
      const to = clampSpot(to0, gb, cur ?? undefined);
      const from = cur ? hereOf(cur) : { x: to.x, y: to.y };   // 출발점 = 지금 보이는 자리(걷던 도중 목표가 바뀌어도 거리·속도가 맞게)
      const dist = Math.hypot(to.x - from.x, to.y - from.y);
      const dur = Math.max(mul > 1 ? 0.5 : 0.8, dist / (L.speed * mul));
      tgt[id] = { x: to.x, y: to.y };
      const patch = { x: to.x, y: to.y, from: { x: from.x, y: from.y }, t0: Date.now(), mode, dur, run: null, dm: null, roll: false, crawl: false, dir: walkDirOf(from, to), ...extra };   // 안쪽(벽 쪽)으로 걸어가면 뒷모습
      if (to.x !== from.x) patch.flip = to.x > from.x ? 1 : -1;
      upd(id, patch);
      laterFor(id, then, dur * 1000);
      return dur;
    };
    // 다른 햄찌의 (목적지 또는 현재) 위치에서 가장 먼 후보를 고른다 — 두 마리가 겹쳐 이름표가 가려지는 것을 줄인다
    const spot = (id) => {
      const others = ids.filter((o) => o !== id).map((o) => tgt[o] ?? posRef.current[o]).filter(Boolean);
      let best = null, bestD = -1;
      for (let k = 0; k < 8; k++) {
        const c = { x: rnd(0, maxX), y: rnd(L.yMin, L.yMax) };
        if (blocksRef.current.some((b) => Math.abs(c.x + L.sz / 2 - b.cx) < b.hw + L.sz * 0.3 && Math.abs(c.y - b.base) < 16)) continue;   // 물건 위에 서지 않게
        const d = others.length ? Math.min(...others.map((o) => Math.hypot(c.x - o.x, (c.y - o.y) * 1.6))) : 1e9;
        if (d > bestD) { best = c; bestD = d; }
      }
      return best ?? { x: rnd(0, maxX), y: rnd(L.yMin, L.yMax) };
    };
    // 혼자 놀 때도 가끔 물건을 쓴다(탭했을 때와 같은 동작): 집에서 자고, 쳇바퀴를 달리고, 소파에 눕고… 다른 햄찌가 쓰는 물건은 고르지 않는다
    const tryObj = (id, only = null) => {
      const objs = Object.fromEntries(blocksRef.current.filter((b) => b.id).map((b) => [b.id, b]));
      const free = Object.keys(objs).filter((o) => OBJ_ACTIONS[o] && (!only || o === only) && !Object.entries(cmd).some(([k, v]) => k !== id && v === o));
      if (!free.length) return false;
      const objId = free[Math.floor(Math.random() * free.length)];
      const plan = planCommand(objId, { W, L, objs, hasHouse, hasWheel, wheelBy: null }, [{ id, ...(posRef.current[id] ?? {}), at: null }]);
      if (!plan.ok || plan.id !== id) return false;
      run(plan); return true;
    };
    // ── 몸짓(2026-12-09): 기분(lib/hamsterMood)에 따라 하나 골라 제자리에서 — 끝나면 다시 돌아다닌다 ──
    const doPose = (id, forced = null) => {
      const p = posRef.current[id];
      if (!alive || !p || p.hidden || p.mode === 'walk' || cmd[id]) { step(id); return; }
      let k = forced ?? pickPose(mood?.current ?? {});
      if (POSE_PLAN[k]?.move) { moveStyled(id, k); return; }
      const plan = POSE_PLAN[k] ?? POSE_PLAN.sit, info = POSES[k];
      const ms = plan.once ? info.n * info.ms + (plan.hold ?? 400) : rnd(plan.ms[0], plan.ms[1]);
      const h = hereOf(p);
      upd(id, { x: h.x, y: h.y, mode: 'pose', act: k, pt0: Date.now(), dur: 0, dir: 'f' });
      laterFor(id, () => {
        if (k === 'stretch' && moodsOf(mood?.current ?? {}).has('sleepy') && Math.random() < 0.6) { doPose(id, 'sleep'); return; }   // 기지개 켜고 졸기
        rest(id);
      }, ms);
    };
    const moveStyled = (id, k) => {   // 데굴데굴은 옆으로 짧게 굴러가고, 기어가기는 천천히 낮게
      const p = posRef.current[id]; if (!p) { step(id); return; }
      const h = hereOf(p), dx = (Math.random() < 0.5 ? -1 : 1) * rnd(50, 95);
      const to = k === 'roll' ? { x: Math.min(maxX, Math.max(0, h.x + (h.x + dx < 0 || h.x + dx > maxX ? -dx : dx))), y: h.y + rnd(-10, 10) } : spot(id);
      travel(id, to, () => { upd(id, { mode: 'idle', dur: 0, roll: false, crawl: false }); laterFor(id, () => (k === 'roll' && Math.random() < 0.5 ? doPose(id, 'shake') : step(id)), rnd(500, 1500)); }, 'walk', { [k]: true }, k === 'roll' ? 1.6 : 0.45);
    };
    const step = (id) => {
      cmd[id] = null;
      const r = Math.random();
      if (L.room) {                            // 미니룸: 3번에 1번쯤은 물건을 쓰러 간다. BGM이 나오면 절반은 턴테이블 앞에서 춤
        if (musicRef.current && r < 0.5 && (tryObj(id, r < 0.25 ? 'discoball' : 'turntable') || tryObj(id, 'turntable') || tryObj(id, 'discoball'))) return;   // 미러볼이 있으면 그 아래서도 춤
        if (r < 0.3 && tryObj(id)) return;
        const canPose = posable?.current?.(id) ?? false;
        if (canPose && r < 0.42) {   // 기분에 따라 이동 방식도 바뀐다: 데굴데굴 / 기어가기
          const k = pickPose(mood?.current ?? {});
          if (POSE_PLAN[k]?.move) { moveStyled(id, k); return; }
        }
        travel(id, spot(id), () => {
          upd(id, { mode: 'idle', dur: 0 });
          if (canPose && Math.random() < 0.55) laterFor(id, () => doPose(id), rnd(300, 1100));   // 도착해서 가만히 있다가 기분에 맞는 몸짓
          else laterFor(id, () => step(id), rnd(1200, 3600));
        });
        return;
      }
      if (hasWheel && !wheel.by && r < 0.2) {
        wheel.by = id;
        travel(id, wheelSpot, () => {
          upd(id, { mode: 'wheel', dur: 0 });
          laterFor(id, () => { upd(id, { mode: 'idle' }); wheel.by = null; laterFor(id, () => step(id), rnd(1500, 3000)); }, rnd(4500, 7000));
        });
      } else if (hasHouse && r < 0.32) {
        travel(id, houseDoor, () => {
          upd(id, { hidden: true, mode: 'idle', dur: 0 });
          laterFor(id, () => { upd(id, { hidden: false }); laterFor(id, () => step(id), rnd(1200, 2500)); }, rnd(3500, 6000));
        });
      } else {
        travel(id, spot(id), () => { upd(id, { mode: 'idle', dur: 0 }); laterFor(id, () => step(id), rnd(1200, 3600)); });
      }
    };

    // ── 오브젝트 탭 → 가장 가까운 햄찌 한 마리: 걸어간다 → 도착 → 동작 → 일정 시간 뒤 복귀(다시 돌아다님) ──
    // 상태: walk(이동 중) → act/wheel/hidden(동작) → idle → wander. 도중에 다른 오브젝트를 탭하면 세대 번호가 올라 이전 계획이 전부 무효가 된다.
    const rest = (id) => { cmd[id] = null; upd(id, { mode: 'idle', dur: 0, hidden: false, act: null, run: null, dm: null }); laterFor(id, () => step(id), rnd(1200, 2500)); };
    const run = (plan) => {
      const { id, objId, kind } = plan, secs = () => rnd(plan.hold[0], plan.hold[1]) * 1000;
      tok[id] = (tok[id] ?? 0) + 1;           // 이전 목표(걷기·동작·집 안 휴식)의 남은 타이머 무효화
      if (wheel.by === id) wheel.by = null;   // 쳇바퀴를 타던 중이었다면 놓아 준다
      cmd[id] = objId;
      const go = { hidden: false, act: null };   // 집 안에 있었다면 나오게, 하던 동작 표시는 지운다
      if (kind === 'enter') {
        travel(id, plan.spot, () => {
          upd(id, { hidden: true, mode: 'idle', dur: 0 });
          laterFor(id, () => rest(id), secs());
        }, 'walk', go);
      } else if (kind === 'wheel') {
        wheel.by = id;                         // 가는 동안에도 자리를 맡아 둔다(다른 햄찌가 가로채지 않게)
        travel(id, plan.spot, () => {
          upd(id, { mode: 'wheel', dur: 0 });
          laterFor(id, () => { wheel.by = null; rest(id); }, secs());
        }, 'walk', go);
      } else if (kind === 'tunnel') {
        travel(id, plan.path.enter, () => {
          upd(id, { hidden: true, mode: 'idle', dur: 0 });          // 입구에서 사라지고
          laterFor(id, () => {
            upd(id, { x: plan.path.exit.x, y: plan.path.exit.y, flip: plan.path.flip, dur: 0 });   // 안 보이는 사이 출구로(걸어서 나오는 모양)
            laterFor(id, () => { upd(id, { hidden: false }); laterFor(id, () => rest(id), 600); }, 250);
          }, secs());
        }, 'walk', go);
      } else if (kind === 'use') {           // use: 가구 위로 올라간다 — 햄찌는 숨고 가구 그림이 '쓰는 중'(자기·운동)으로 바뀐다
        travel(id, plan.spot, () => {
          upd(id, { hidden: true, mode: 'use', act: objId, dur: 0 });
          laterFor(id, () => rest(id), secs());
        }, 'walk', go);
      } else {                                 // act: 앞에 서서 동작(머리 위 표시 + 몸짓)
        travel(id, plan.spot, () => {
          upd(id, { mode: 'act', act: objId, dur: 0, ...(plan.face ? { flip: plan.face } : {}) });   // 물건 쪽을 본다
          laterFor(id, () => rest(id), secs());
        }, 'walk', go);
      }
    };
    ctrl.current = (objId) => {
      if (!alive) return { ok: false, reason: 'off' };
      const objs = Object.fromEntries(blocksRef.current.filter((b) => b.id).map((b) => [b.id, b]));
      const cands = ids.map((id) => { const p = posRef.current[id]; return p && { id, x: p.x, y: p.y, at: cmd[id] ?? null }; }).filter(Boolean);
      const plan = planCommand(objId, { W, L, objs, hasHouse, hasWheel, wheelBy: wheel.by }, cands);
      if (plan.ok) run(plan);
      return plan;
    };
    // ── 두 번째 방: 문 앞까지 걸어가서 사라진다(옆방으로) → done ──
    exitRef.current = (id, to, done, o = {}) => {
      if (!alive || !posRef.current[id]) return false;
      tok[id] = (tok[id] ?? 0) + 1; cmd[id] = 'door';
      if (wheel.by === id) wheel.by = null;
      if (o.sink) {   // 바닥 구멍: 도착하면 아래로 쏙 내려가며 사라진다
        travel(id, to, () => { upd(id, { mode: 'idle', dur: 0, dir: 'f', sink: true }); laterFor(id, () => { upd(id, { hidden: true, sink: false }); done(); }, 1100); }, 'walk', { hidden: false, act: null, sink: false });
        return true;
      }
      travel(id, to, () => { upd(id, { hidden: true, mode: 'idle', dur: 0, dir: 'b' }); laterFor(id, done, 320); }, 'walk', { hidden: false, act: null });
      return true;
    };
    // ── 이스터에그: kind 몸짓을 ms 동안(mode 'egg'). to가 있으면 거기까지 걸어가서. 같이 놀기·가구 쓰는 중·문으로 가는 중엔 안 한다 ──
    eggRef.current = (id, kind, o = {}) => {
      const p = posRef.current[id];
      const pull = !!o.pull && ['use', 'wheel'].includes(p?.mode);   // 쳇바퀴 마라톤·똑똑: 가구를 쓰던 햄찌를 그 자리에서 끌어낸다
      if (!alive || !p || (p.hidden && !pull) || (['use', 'wheel', 'duo'].includes(p.mode) && !pull) || (p.mode === 'egg' && !o.force) || ['duo', 'door', 'bed'].includes(cmd[id])) return false;
      tok[id] = (tok[id] ?? 0) + 1; cmd[id] = 'egg';
      if (wheel.by === id) wheel.by = null;
      const flip = o.face ?? (o.flipAway ? -(p.flip || 1) : undefined);
      const doIt = () => {
        upd(id, { mode: 'egg', act: kind, dur: 0, run: null, dm: null, dir: o.dir ?? 'f', ...(flip ? { flip } : {}) });
        eggCb?.current?.(kind);   // 도감(lib/dex) 이스터에그 발견 기록
        o.onArrive?.();
        laterFor(id, () => { o.onDone?.(); rest(id); }, o.ms ?? 3000);
      };
      if (o.to) travel(id, o.to, doIt, 'walk', { hidden: false, act: null }, o.mul ?? 1.3);
      else { const h = hereOf(p); upd(id, { x: h.x, y: h.y, dur: 0, hidden: false, act: null }); doIt(); }
      return true;
    };
    // ── 같이 놀기(놀러 온 손님 햄찌 'guest' + 이 방 주인 햄찌 'main'): 뽀뽀·춤은 가운데서 마주 보고, 술래잡기는 손님이 도망가고 주인이 3번 쫓아간다 ──
    duoRef.current = (kind, opts = {}) => {
      const A = 'main', G = 'guest';
      const pa = posRef.current[A], pg = posRef.current[G];
      if (!alive || !pa || !pg) return { ok: false };
      const bed = kind === 'love' ? blocksRef.current.find((b) => b.id === 'bed') : null;
      if (kind === 'love' && !bed) return { ok: false, reason: 'bed' };
      const gens = {};
      [A, G].forEach((id) => { tok[id] = (tok[id] ?? 0) + 1; gens[id] = tok[id]; cmd[id] = 'duo'; if (wheel.by === id) wheel.by = null; });
      const both = (fn, ms) => later(() => { if (tok[A] === gens[A] && tok[G] === gens[G]) fn(); }, ms);   // 둘 중 하나라도 다른 일을 시작하면 무효
      const go = { hidden: false, act: null };
      const gap = L.sz * (kind === 'kiss' ? 0.62 : 0.5);   // 뽀뽀: 몸을 기울이고 입술을 내밀면 딱 닿는 거리
      const end = (ms) => both(() => { rest(A); rest(G); }, ms);
      if (kind === 'love') {                 // 섹수하기: 둘이 방 주인 침대로 가서 이불 속으로(침대 그림이 '쓰는 중') → 3초 → 나온다
        Object.keys(cmd).forEach((k) => { if (cmd[k] === 'bed' && k !== A && k !== G) { tok[k] = (tok[k] ?? 0) + 1; rest(k); } });   // 침대를 쓰던 다른 햄찌는 비켜 준다
        cmd[A] = cmd[G] = 'bed';
        const sp = { x: bed.cx - L.sz / 2, y: bed.base + 6 };
        const at = new Set();
        const arrive = (id) => {
          at.add(id);
          upd(id, { hidden: true, mode: 'use', act: 'bed', dur: 0 });
          if (at.size < 2) return;
          opts.onIn?.();
          both(() => { rest(A); rest(G); opts.onDone?.(); }, 3000);
        };
        travel(A, { x: sp.x - L.sz * 0.3, y: sp.y }, () => arrive(A), 'walk', go);
        travel(G, { x: sp.x + L.sz * 0.3, y: sp.y }, () => arrive(G), 'walk', go);
        return { ok: true };
      }
      if (kind === 'tag') {                 // 술래잡기: 술래(주인)가 전력으로 바짝 따라붙으면 손님이 마지막 순간 휙 피한다(옆으로 꺾고 멀리) → 5번째에 잡힘
        const R = 5;
        let round = 0;
        upd(G, { run: 'flee' });
        const chase = () => {
          if (round >= R) {                     // 잡았다! 둘이 마주 보고 깡충
            const g = posRef.current[G] ?? pg;
            upd(A, { mode: 'duo', act: 'caught', dur: 0, run: null, flip: (posRef.current[A]?.x ?? 0) < g.x ? 1 : -1 });
            upd(G, { ...hereOf(posRef.current[G]), mode: 'duo', act: 'caught', dur: 0, run: null, flip: (posRef.current[A]?.x ?? 0) < g.x ? -1 : 1 });
            end(2600); return;
          }
          round += 1;
          const g = tgt[G] ?? posRef.current[G] ?? pg, a = tgt[A] ?? posRef.current[A] ?? pa;
          const side = a.x < g.x ? -1 : 1;      // 술래가 오는 쪽
          const last = round >= R;
          const d = travel(A, { x: g.x + side * gap * (last ? 0.55 : 0.7), y: g.y }, () => both(chase, last ? 0 : 140), 'walk', { ...go, run: 'chase' }, 2.4);
          if (last) return;                     // 마지막엔 못 피한다
          both(() => {                          // 술래가 거의 닿았을 때(72%) 반대쪽으로 비스듬히 휙 → 멀리 달아남
            const cur = tgt[G] ?? g;
            const j = { x: cur.x - side * L.sz * 1.1, y: cur.y + (Math.random() < 0.5 ? -1 : 1) * L.sz * 0.7 };
            travel(G, j, () => travel(G, spot(G), () => upd(G, { mode: 'idle', dur: 0, run: 'flee' }), 'walk', { ...go, run: 'flee' }, 2.7), 'walk', { ...go, run: 'flee' }, 3.4);
          }, d * 1000 * 0.72);
        };
        later(chase, 200);
      } else {
        const mx = Math.min(Math.max(gap, (pa.x + pg.x) / 2), maxX - gap), my = Math.min(Math.max(L.yMin + 8, (pa.y + pg.y) / 2), L.yMax);
        const at = new Set();
        const arrive = (id) => {
          at.add(id);
          if (at.size < 2) { upd(id, { mode: 'idle', dur: 0, flip: id === A ? 1 : -1 }); return; }
          if (kind === 'kiss') {                // 뽀뽀: 마주 보고 몸을 기울이며 입술이 쭉 → 쪽!
            upd(A, { mode: 'duo', act: 'kiss', dur: 0, flip: 1, dir: 'f' }); upd(G, { mode: 'duo', act: 'kiss', dur: 0, flip: -1, dir: 'f' });
            end(4800); return;
          }
          // 춤: 안무를 바꿔 가며(돌기·흔들기·자리 바꾸기·점프·스쿼트…) 둘이 거울처럼 춘다
          const moves = ['wiggle', 'spin', 'swap', 'jump', 'squat', 'swap', 'spin', 'jump'];
          const pos0 = { [A]: { x: mx - gap, y: my }, [G]: { x: mx + gap, y: my } };
          let m = 0, swapped = false;
          const next = () => {
            if (m >= moves.length) { end(0); return; }
            const mv = moves[m++];
            if (mv === 'swap') {                // 서로 자리 바꾸기(빙글 스치며)
              swapped = !swapped;
              const ta = swapped ? pos0[G] : pos0[A], tg = swapped ? pos0[A] : pos0[G];
              const d = travel(A, { x: ta.x, y: ta.y + L.sz * 0.35 }, () => {}, 'duo', { act: 'dance', dm: 'slide', dir: 'f' }, 2.2);
              travel(G, { x: tg.x, y: tg.y - L.sz * 0.35 }, () => {}, 'duo', { act: 'dance', dm: 'slide', dir: 'f' }, 2.2);
              both(() => {
                upd(A, { x: ta.x, y: ta.y, dur: 0.25, flip: ta.x < tg.x ? 1 : -1, dm: 'squat' }); upd(G, { x: tg.x, y: tg.y, dur: 0.25, flip: ta.x < tg.x ? -1 : 1, dm: 'squat' });
                both(next, 420);
              }, d * 1000);
              return;
            }
            upd(A, { mode: 'duo', act: 'dance', dm: mv, dur: 0, dir: 'f' }); upd(G, { mode: 'duo', act: 'dance', dm: mv, dur: 0, dir: 'f' });
            both(next, mv === 'wiggle' ? 1150 : 760);
          };
          upd(A, { flip: 1 }); upd(G, { flip: -1 });
          next();
        };
        travel(A, { x: mx - gap, y: my }, () => arrive(A), 'walk', go);
        travel(G, { x: mx + gap, y: my }, () => arrive(G), 'walk', go);
      }
      return { ok: true };
    };

    ids.forEach((id, i) => laterFor(id, () => step(id), 500 + i * 900));
    const hidAt = {};                         // 안전장치: 숨은 지 12초가 넘은 햄찌는 강제로 꺼내 다시 돌아다니게 한다(정상 휴식은 최대 약 8초)
    const dog = setInterval(() => {
      const now = Date.now();
      ids.forEach((id) => {
        const p = posRef.current[id];
        if (!p?.hidden) { delete hidAt[id]; return; }
        if (hidAt[id] === undefined) hidAt[id] = now;
        if (now - hidAt[id] <= 12000) return;
        delete hidAt[id];
        tok[id] = (tok[id] ?? 0) + 1; cmd[id] = null;
        if (wheel.by === id) wheel.by = null;
        upd(id, { hidden: false, mode: 'idle', dur: 0, act: null });
        laterFor(id, () => step(id), 800);
      });
    }, 3000);
    return () => { alive = false; clearInterval(dog); timers.forEach(clearTimeout); if (wheel.by) wheel.by = null; if (ctrl.current) ctrl.current = null; duoRef.current = null; exitRef.current = null; eggRef.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, W, H, lkey, active, frozen, hasHouse, hasWheel, blockKey]);

  const act = (objId) => (ctrl.current ? ctrl.current(objId) : { ok: false, reason: 'off' });
  const duo = (kind, opts) => (duoRef.current ? duoRef.current(kind, opts) : { ok: false });
  const exit = (id, to, done, o) => (exitRef.current ? exitRef.current(id, to, done, o) : false);
  const pose = (id, kind, o) => (eggRef.current ? eggRef.current(id, kind, o) : false);
  return { pos, act, duo, exit, pose };
}

// ── 스프라이트 ──
// 크기는 배율 k를 px에 직접 곱한다(transform: scale 금지 — iOS WebKit에서 탭 뒤 scale이 빠진 전례)
function Egg({ crack, k }) {
  return (
    <Box aria-hidden="true" sx={{ position: 'absolute', left: '50%', bottom: 2 * k, width: 34 * k, height: 42 * k, ml: `${-17 * k}px`, borderRadius: '50% 50% 48% 48% / 62% 62% 38% 38%',
      background: 'radial-gradient(circle at 35% 30%, #FFF6D6 0%, #F6DC8A 70%, #E8B800 100%)', boxShadow: `inset 0 ${-3 * k}px 0 rgba(0,0,0,0.08)`,
      '&::before': { content: '""', position: 'absolute', left: 8 * k, top: 14 * k, width: 5 * k, height: 5 * k, borderRadius: '50%', bgcolor: 'rgba(160,110,20,0.35)', boxShadow: `${12 * k}px ${8 * k}px 0 ${-1 * k}px rgba(160,110,20,0.3)` },
      '&::after': crack ? { content: '""', position: 'absolute', left: 6 * k, right: 6 * k, top: 18 * k, height: 2 * k, bgcolor: 'rgba(120,80,30,0.55)', transform: 'rotate(-8deg)' } : undefined }} />
  );
}
function Tomb({ k }) {
  return (
    <Box aria-hidden="true" sx={{ position: 'absolute', left: '50%', bottom: 2 * k, width: 30 * k, height: 40 * k, ml: `${-15 * k}px`, borderRadius: `${15 * k}px ${15 * k}px ${3 * k}px ${3 * k}px`, bgcolor: '#9AA0A6',
      boxShadow: `inset 0 ${-4 * k}px 0 rgba(0,0,0,0.12)`, '&::after': { content: '""', position: 'absolute', left: 13 * k, top: 9 * k, width: 4 * k, height: 14 * k, bgcolor: 'rgba(255,255,255,0.7)', boxShadow: `${-5 * k}px ${4 * k}px 0 rgba(255,255,255,0.7), ${5 * k}px ${4 * k}px 0 rgba(255,255,255,0.7)` } }} />
  );
}

// 폰 기울이기 패럴랙스(2026-12-08): 기울이면 창밖 풍경이 살짝(최대 ±7px) 반대로 움직여 창 너머가 깊어 보인다.
// 값은 rAF로 모아 ref 요소의 CSS 변수(--hv-tx/--hv-ty)에만 쓴다(리렌더 없음). 처음 읽은 기울기를 0으로 잡고 천천히 따라간다.
// iOS는 방향 센서 허용이 필요한데, 흔들기를 이미 허용한 사람(shakeSensorPref 'on')만 방 첫 터치에서 조용히 다시 부른다(새 권한 창을 띄우지 않으려고).
function useTilt(ref, on) {
  useEffect(() => {
    const el = ref.current;
    if (!on || !el || typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) return undefined;
    let g0 = null, b0 = null, tx = 0, ty = 0, gx = 0, gy = 0, raf = 0;
    const clamp = (v) => Math.max(-1, Math.min(1, v));
    const draw = () => { raf = 0; tx += (gx - tx) * 0.25; ty += (gy - ty) * 0.25; el.style.setProperty('--hv-tx', (tx * -7).toFixed(2)); el.style.setProperty('--hv-ty', (ty * -5).toFixed(2)); if (Math.abs(gx - tx) > 0.01 || Math.abs(gy - ty) > 0.01) raf = requestAnimationFrame(draw); };
    const onOri = (e) => {
      if (e.gamma == null || e.beta == null) return;
      if (g0 == null) { g0 = e.gamma; b0 = e.beta; }
      g0 += (e.gamma - g0) * 0.004; b0 += (e.beta - b0) * 0.004;   // 기준이 아주 천천히 따라와서 들고 있는 자세가 바뀌어도 가운데로 돌아온다
      gx = clamp((e.gamma - g0) / 20); gy = clamp((e.beta - b0) / 20);
      if (!raf) raf = requestAnimationFrame(draw);
    };
    const start = () => window.addEventListener('deviceorientation', onOri);
    const need = typeof DeviceOrientationEvent.requestPermission === 'function';
    let asked = false;
    const ask = () => {
      if (asked) return; asked = true;
      DeviceOrientationEvent.requestPermission().then((r) => { if (r === 'granted') start(); }).catch(() => {});
    };
    let pref = null; try { pref = localStorage.getItem('shakeSensorPref'); } catch { /* 저장소 없음 */ }
    if (!need) start();
    else if (pref === 'on') el.addEventListener('touchend', ask, { once: true });
    return () => { window.removeEventListener('deviceorientation', onOri); el.removeEventListener('touchend', ask); if (raf) cancelAnimationFrame(raf); el.style.removeProperty('--hv-tx'); el.style.removeProperty('--hv-ty'); };
  }, [ref, on]);
}

// 지금 시간대(KST 아침·낮·저녁·밤) — 1분마다, 앱으로 돌아올 때 다시 본다. fixed가 있으면 그 값(미리보기·검증용)
function useTod(fixed) {
  const [t, setT] = useState(() => todOf());
  useEffect(() => {
    if (fixed) return undefined;
    const tick = () => setT(todOf());
    const id = setInterval(tick, 60000);
    const vis = () => { if (document.visibilityState === 'visible') tick(); };
    document.addEventListener('visibilitychange', vis);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', vis); };
  }, [fixed]);
  return fixed || t;
}

// 별 전구 줄 — 벽 위쪽(바닥에서 cy×0.93 높이)을 따라 양쪽 벽에 걸리고, 핀 사이가 살짝 처진다. 전구 자리는 불빛(LightLayer)도 쓴다.
function fairyPath(W, room) {
  const { cy, s } = room, base = (x) => cy * 0.07 + Math.abs(x - W / 2) * s + 4, seg = W / 6, pts = [];
  for (let x = 0; x <= W; x += 4) { const f = (x % seg) / seg; pts.push([x, base(x) + Math.sin(f * Math.PI) * 7]); }
  const bulbs = [];
  for (let i = 0; i < 18; i++) { const x = (i + 0.5) * (W / 18), f = (x % seg) / seg; bulbs.push({ x, y: base(x) + Math.sin(f * Math.PI) * 7 + 3, c: FAIRY_COLORS[i % FAIRY_COLORS.length] }); }
  return { d: 'M' + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L'), bulbs };
}

// 반들반들한 바닥(원목·체크 타일·대리석)에 비치는 반사(2026-12-08) — iOS WebKit 지원 속성, 안 되는 브라우저는 그냥 없음
const SOFT_OBJ = new Set(['sofa', 'bed', 'cushion', 'bath', 'cradle']);
const SHINY_FLOORS = new Set(['floor_honey', 'floor_checker', 'floor_marble']);
const REFLECT = 'below 0px linear-gradient(transparent 58%, rgba(255,255,255,0.2))';
const DUO_EMOJI = { kiss: '💕', dance: '🎶', caught: '😆' };
// 미니룸 물건 한 칸의 그림(그림자·덜컹·도트 그림, 2026-12-17) — 햄찌가 움직일 때마다 미니룸이 다시 그려져도 바뀐 게 없으면 건너뛴다
const sameObjProps = (a, b) => { for (const k in a) { if (a[k] === b[k]) continue; if ((k === 'outfit' || k === 'fur' || k === 'family') && JSON.stringify(a[k]) === JSON.stringify(b[k])) continue; return false; } return true; };
const ObjBody = memo(function ObjBody({ id, w, unit, shX, shDx, shO, rattle, reduce, art, lit, skin, flip, dir, busy, who, outfit, fur, family, mobile, react, using, shine, paused }) {
  return (
    <>
      <Box sx={{ position: 'absolute', left: w * (0.5 - 0.42 * shX) + shDx * unit * 1.6, width: w * 0.84 * shX, bottom: -3 * unit, height: 8 * unit, borderRadius: '50%', background: `radial-gradient(ellipse at center, rgba(0,0,0,${(shO * 1.1).toFixed(3)}) 0%, rgba(0,0,0,${(shO * 0.6).toFixed(3)}) 45%, rgba(0,0,0,0) 72%)`, zIndex: -1 }} />
      {rattle && <Box aria-hidden="true" sx={{ position: 'absolute', left: '10%', right: '10%', bottom: -4 * unit, height: 7 * unit, borderRadius: '50%', background: 'radial-gradient(ellipse at center, rgba(220,24,12,.75), rgba(120,0,0,0) 70%)', zIndex: -1, animation: reduce ? 'none' : 'escSeep 3.2s ease-in-out infinite', '@keyframes escSeep': { '0%,100%': { opacity: 0.35 }, '50%': { opacity: 0.85 } } }} />}
      <Box sx={rattle && !reduce ? { position: 'absolute', inset: 0, transformOrigin: '50% 100%', animation: 'escRattle 4.6s linear infinite', '@keyframes escRattle': { '0%,78%,100%': { transform: 'none' }, '80%': { transform: 'rotate(-2.2deg)' }, '82%': { transform: 'rotate(2deg)' }, '84%': { transform: 'rotate(-1.6deg)' }, '86%': { transform: 'rotate(1.2deg)' }, '88%': { transform: 'rotate(-0.6deg)' }, '90%': { transform: 'none' } } } : { position: 'absolute', inset: 0 }}>
      {art ? (() => { const Art = OBJECT_ART[id]; return <Art lit={lit} s={unit} />; })() : <PixelObj id={skin} s={unit} flip={flip} dir={dir} busy={busy} lit={lit} who={who} outfit={outfit} fur={fur} family={family} mobile={mobile} react={react} using={using} shine={shine} paused={paused} />}
      </Box>
    </>
  );
}, sameObjProps);

// 햄찌 그림(2026-12-17) — 걷기·쓸기 프레임, 몸짓 프레임, 눈 깜빡임 시계를 여기 두고 이 그림(+몸짓 말)만 다시 그린다.
// pxAt(frame, pframe, blink) = 그 순간의 그림 주소들(Hamster가 만든다), talk(pframe) = 몸짓 말
function HamPic({ pxAt, fallback, room, still, walkMs, poseK, poseT, blinks, talk, onError, sx, children }) {
  const [frame, setFrame] = useState(0);
  useEffect(() => {
    if (!room || still || !walkMs) return undefined;
    const t = setInterval(() => setFrame((n) => (n + 1) % 4), walkMs);
    return () => clearInterval(t);
  }, [room, still, walkMs]);
  const [pf, setPf] = useState({ k: null, n: 0 });   // 몸짓이 바뀌면(k) 첫 프레임부터
  useEffect(() => {
    if (!poseK || !room || still) return undefined;
    const info = POSES[poseK], once = ONCE.has(poseK), k = `${poseK}:${poseT}`;
    const t = setInterval(() => setPf((o) => { const n = o.k === k ? o.n : 0; return { k, n: once ? Math.min(info.n - 1, n + 1) : (n + 1) % info.n }; }), info.ms);
    return () => clearInterval(t);
  }, [poseK, poseT, room, still]);
  const pframe = poseK && room && !still && pf.k === `${poseK}:${poseT}` ? pf.n : 0;
  const [blink, setBlink] = useState(false);
  useEffect(() => {
    if (!blinks || still) return undefined;
    let t1, t2;
    const loop = () => { t1 = setTimeout(() => { setBlink(true); t2 = setTimeout(() => { setBlink(false); loop(); }, 140); }, 2500 + Math.random() * 3500); };
    loop();
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [blinks, still]);
  const { shownPx } = pxAt(frame, pframe, blinks && blink);
  return (
    <>
      <Box component="img" src={shownPx || fallback} alt="" draggable={false} onError={onError} sx={sx} />
      {children}
      {talk && talk(pframe)}
    </>
  );
}

// Hamster 메모 비교 — 함수는 cbs로 부르므로 무시, 객체는 내용으로(st = 주인 데이터는 같은 객체일 때만)
const sameHamProps = (a, b) => {
  for (const k in a) {
    const x = a[k], y = b[k];
    if (x === y || typeof x === 'function') continue;
    if (k === 'st' || !x || !y || typeof x !== 'object') return false;
    try { if (JSON.stringify(x) !== JSON.stringify(y)) return false; } catch { return false; }
  }
  return true;
};
const Hamster = memo(function Hamster({ cbs, eggCb = null, fur = null, ent, st, size: size0, tint, p, L, dead, egg, stage, selected, bubble, reduce, broom = false, happy = false, greet = false, W = 0, outfit = null, tag = null, shade = null, hat = false, tod = null, hungry = false, shine = false, music = false, strike = false, hasLong = false, hasDown = false, still = false }) {
  // 누르기 처리는 미니룸이 매번 새로 만든 최신 함수를 부른다(cbs.current[햄찌 id]) — 그래서 위치·모습이 그대로면 미니룸이 다시 그려져도 이 햄찌는 건너뛴다(2026-12-17)
  const onTap = () => cbs.current[ent.id]?.onTap?.();
  const onLong = hasLong ? () => cbs.current[ent.id]?.onLong?.() : null;
  const onDown = hasDown ? () => cbs.current[ent.id]?.onDown?.() : null;
  const SZ = L.sz, k = SZ / 56;
  const depthAt = (y) => (L.fill ? 0.82 : 0.86) + ((y - L.yMin) / Math.max(1, L.yMax - L.yMin)) * (L.fill ? 0.3 : 0.2);
  const onWheel = p.mode === 'wheel';
  const acting = p.mode === 'act' && !!OBJ_ACTIONS[p.act];
  const duoE = p.mode === 'duo' ? DUO_EMOJI[p.act] ?? null : null;   // 손님 햄찌와 같이 노는 중
  const [imgFailed, setImgFailed] = useState(false);
  // 미니룸(전체 화면)에서는 도트 그림(2026-12-07). 작은 마을·실패 시엔 예전 사진/CSS 알.
  // 걷기(2026-12-07): 프레임을 바꿔 가며 발을 내딛는다(뚜벅뚜벅) — 몸을 기울이는 CSS 흔들기 대신. 벽 쪽으로 가면 뒷모습, 좌우는 scaleX.
  const dancing = p.mode === 'duo' && p.act === 'dance' && !reduce;   // 춤출 땐 발도 구른다(걷기 프레임)
  const kissing = p.mode === 'duo' && p.act === 'kiss' && !reduce;
  const walking = (p.mode === 'walk' && p.dur > 0) || dancing, sweeping = broom && p.mode === 'sweep' && !greet;
  // 걷기·몸짓 프레임과 눈 깜빡임 시계는 그림(HamPic)만 다시 그린다(2026-12-17) — 예전엔 프레임마다 햄찌 칸 전체(이름표·그림자·말풍선…)를 다시 그려 미니룸이 버벅였다
  const walkMs = sweeping ? 140 : p.run ? 75 : p.roll ? 100 : p.crawl ? 130 : dancing ? 110 : 150;   // 술래잡기는 발이 더 빠르게
  // 몸짓(2026-12-09): 제자리 몸짓은 자기 프레임 시계로(한 번만 하는 몸짓은 마지막 프레임에서 멈춤)
  const poseK = p.mode === 'pose' && POSES[p.act] ? p.act : null;
  const eggK = p.mode === 'egg' ? p.act : null;   // 이스터에그 몸짓 중
  const back = (walking || !!eggK) && p.dir === 'b';   // 창밖 구경·액자 고치기는 벽 쪽(뒷모습)
  // 표정(2026-12-08): 가끔 눈 깜빡(2.5~6초마다 0.14초), 밤에 가만히 있으면 졸린 반쯤 감은 눈, 배고프면(포만 30 미만) 꼬르륵
  const idle = !walking && !acting && !duoE && !eggK && !onWheel && p.mode !== 'use' && !p.hidden && !egg && !dead;
  const [growl, setGrowl] = useState(false);
  useEffect(() => {
    if (!hungry || reduce || still || !L.room) return undefined;
    let t1, t2;
    const loop = () => { t1 = setTimeout(() => { setGrowl(true); t2 = setTimeout(() => { setGrowl(false); loop(); }, 1700); }, 4500 + Math.random() * 6000); };
    loop();
    return () => { clearTimeout(t1); clearTimeout(t2); setGrowl(false); };
  }, [hungry, reduce, still, L.room]);
  const eggEyes = ['flop', 'yawn', 'stink', 'owl', 'ignore', 'tired', 'full'].includes(eggK) ? 'blink' : null;
  // BGM이 나오면 가끔 고개 까딱(이스터에그)
  const [bob, setBob] = useState(false);
  useEffect(() => {
    if (!music || reduce || still || !L.room || broom || egg || dead) return undefined;
    let t1, t2;
    const loop = () => { t1 = setTimeout(() => { setBob(true); eggCb?.current?.('bob'); t2 = setTimeout(() => { setBob(false); loop(); }, 2000); }, 2500 + Math.random() * 6000); };
    loop();
    return () => { clearTimeout(t1); clearTimeout(t2); setBob(false); };
  }, [music, reduce, still, L.room, broom, egg, dead, eggCb]);
  // 꾹 누르기(이스터에그): 1.5초 누르고 있으면 onLong, 그 뒤 오는 click은 삼킨다. 손가락이 움직이면 취소
  const lp = useRef(null);
  useEffect(() => () => clearTimeout(lp.current?.t), []);
  const lpDown = (e) => { if (!onLong) return; try { e.currentTarget?.setPointerCapture?.(e.pointerId); } catch { /* 지원 안 하면 그냥 */ } clearTimeout(lp.current?.t); const c = { x0: e.clientX, y0: e.clientY, fired: false }; c.t = setTimeout(() => { c.fired = true; onLong(); }, 1500); lp.current = c; };
  const lpMove = (e) => { const c = lp.current; if (c && !c.fired && Math.hypot(e.clientX - c.x0, e.clientY - c.y0) > 12) { clearTimeout(c.t); lp.current = null; } };
  const lpUp = () => { const c = lp.current; if (c && !c.fired) { clearTimeout(c.t); lp.current = null; } };
  const eyesOf = (blink) => (back || broom ? null : eggEyes ? eggEyes : blink ? 'blink' : tod === 'night' && idle ? 'sleepy' : null);
  // 앞뒤 겹침(2026-12-08): z-index를 목적지 y로 바로 바꾸면 위로 걸어갈 때 출발하자마자 가구 뒤로 숨었다 → 걷는 동안 지금 y를 따라 0.12초마다 갱신
  // (2026-12-17) 0.12초마다 햄찌 칸 전체를 다시 그리지 않게 z-index만 DOM에 바로 쓴다
  const rootRef = useRef(null);
  const zyRef = useRef(p.y);
  const zFixed = onWheel ? 4000 : bubble ? 4600 : null;
  const zFixedRef = useRef(zFixed);
  useLayoutEffect(() => { zFixedRef.current = zFixed; if (rootRef.current) rootRef.current.style.zIndex = String(zFixed ?? Math.round(zyRef.current)); });
  useEffect(() => {
    const from = zyRef.current, to = p.y;
    const set = (v) => { zyRef.current = v; if (rootRef.current && zFixedRef.current == null) rootRef.current.style.zIndex = String(Math.round(v)); };
    if (!(p.dur > 0) || Math.abs(to - from) < 2) { set(to); return undefined; }
    const t0 = Date.now(), D = p.dur * 1000;
    const id = setInterval(() => { const f = Math.min(1, (Date.now() - t0) / D); set(from + (to - from) * f); if (f >= 1) clearInterval(id); }, 120);
    return () => clearInterval(id);
  }, [p.y, p.dur]);
  // 쳇바퀴 축소는 그림 크기(px)에 직접 곱한다(상태가 바뀔 때 한 번). 깊이(멀수록 작게)는 다시 transform: scale + 0.3초 transition —
  // 1.0.236에 깊이도 px(0.12초마다 바뀌는 zy 기준)로 그렸더니 크기가 계단식으로 바뀌며 걸음이 뚝뚝 끊겨 보였다(사용자 제보) → 되돌림. 빠져도 크기만 ±12%라 튀지는 않는다.
  const depth = depthAt(p.y);
  const dk = onWheel ? 0.62 : 1, size = size0 * dk, kk = k * dk;
  // 옷(2026-12-08): 메인 햄찌만, 미니룸 도트 그림에서만. 옷 입은 그림은 40×40(위 8·좌우 4 여백)이라 크기·자리를 그만큼 넓힌다(몸은 그대로 같은 자리).
  const moveK = walking && !p.run && !dancing ? (p.roll ? 'roll' : p.crawl ? 'crawl' : p.dir === 'd' || p.dir === 'bd' ? 'diag' : p.dir === 's' ? 'side' : null) : null;
  const eggPoseK = eggK ? EGG_POSE[eggK] ?? null : null;   // 이스터에그 중 몸짓 그림(쳇바퀴 마라톤 = 뻗기, 똑똑 = 깜짝)
  // 프레임(frame 걷기·쓸기, pframe 몸짓, blink 깜빡)에 따른 그림 주소 — HamPic이 자기 시계로 부른다. 크기·장식 판단은 첫 프레임 값으로(프레임과 무관)
  const pxAt = (frame, pframe, blink) => {
    const eyes = eyesOf(blink);
    const dressPx = L.room && !broom && outfit ? dressedSprite(stage.name, outfit, back, walking ? frame : null, eyes, fur) : null;
    const stagePx = !L.room ? null : dressPx ? dressPx : broom ? cleanerSprite(strike ? 'strike' : sweeping ? 'sweep' : 'walk', walking || sweeping ? frame : 0, back) : walking || back ? walkSprite(stage.name, back, walking ? frame : 0, eyes, fur) : stageSprite(stage.name, eyes, fur);
    const posePx = L.room && !broom && !egg && !dead && (poseK || moveK || eggPoseK) ? poseSprite(stage.name, poseK ?? eggPoseK ?? moveK, poseK ? pframe : eggPoseK ? (eggPoseK === 'surprise' ? 1 : 0) : frame, { outfit, fur, eyes, back: p.dir === 'bd' }) : null;
    return { dressPx, stagePx, shownPx: posePx || stagePx };
  };
  const { dressPx, stagePx, shownPx } = pxAt(0, 0, false);
  const fx = fxOfOutfit(L.room && !broom && !egg && !dead && !reduce && !p.hidden && shownPx ? outfit : null);   // 미션 보상 옷 등급 장식(고급 이상)
  const eggPx = L.room && egg ? eggSprite(ent.main ? st.level >= 3 : false) : null;
  const pw = (broom || dressPx) && L.room ? size * 40 / 32 : size, ph = dressPx ? size * 40 / 32 : broom && L.room ? size * 34 / 32 : size;   // 청소부 그림은 빗자루까지 40×34
  const DANCE_ANIM = { spin: `${dSpin} 0.76s ease-in-out infinite`, wiggle: `${dWiggle} 0.38s ease-in-out infinite`, jump: `${dJump} 0.76s ease-out infinite`, squat: `${dSquat} 0.5s ease-in-out infinite`, slide: `${dSlide} 0.4s ease-in-out infinite` };
  const ACT_ANIM = { nibble: `${nibble} 0.45s ease-in-out infinite`, hop: `${hop} 0.5s ease-in-out infinite`, jab: `${jab} 0.32s ease-out infinite`, sway: `${sway} 1.4s ease-in-out infinite`, dance: `${dance} 0.7s ease-in-out infinite`, peek: `${peek} 2.2s ease-in-out infinite`, leap: `${leap} 0.9s ease-in-out infinite`, rest: undefined };
  const caught = p.mode === 'duo' && p.act === 'caught';
  const EGG_ANIM = { pout: `${puff} 0.7s ease-in-out infinite`, flop: `${melt} 0.9s ease-in forwards`, stink: `${sway} 1.2s ease-in-out infinite`, window: undefined, fix: `${reach} 0.6s ease-in-out infinite`, broke: `${rumble} 0.42s ease-in-out infinite`, yawn: `${yawnK} 1.6s ease-in-out 2`,
    dizzy: `${dizzySpin} 2.6s ease-out forwards`, full: `${fatWaddle} 0.62s ease-in-out infinite`, tired: `${pantK} 0.45s ease-in-out infinite`, snow: `${partyJump} 0.8s ease-in-out infinite`, ignore: `${sway} 1.6s ease-in-out infinite`, five: `${fiveHop} 1.1s ease-out 2`, party: `${partyJump} 0.7s ease-in-out infinite`, owl: `${yawnK} 1.6s ease-in-out 2`, knock: `${pSurprise} 0.45s ease-out 1` };
  const POSE_ANIM = { jump: `${pJump} ${POSES.jump.n * POSES.jump.ms}ms linear infinite`, surprise: `${pSurprise} 0.45s ease-out 1`, sleep: `${pBreath} 2.2s ease-in-out infinite`, lie: `${pBreath} 2.6s ease-in-out infinite`, sit: `${pBreath} 3s ease-in-out infinite` };
  const anim = reduce ? undefined : p.sink ? `${sinkDown} 1.1s ease-in forwards` : poseK ? POSE_ANIM[poseK] : eggK ? EGG_ANIM[eggK] : caught && ent.guest ? `${tumble} 0.95s ease-out 1` : greet ? `${bow} 0.7s ease-in-out 3` : p.run && p.mode === 'walk' && p.dur > 0 ? `${runLean} 0.24s ease-in-out infinite` : kissing ? `${kissLean} 1.6s ease-in-out infinite` : happy ? `${hop} 0.4s ease-in-out 2` : p.mode === 'walk' ? (L.room && !egg ? undefined : `${hop} 0.38s ease-in-out infinite`) : onWheel ? `${run} 0.3s ease-in-out infinite` : acting ? (OBJ_ACTIONS[p.act].anim in ACT_ANIM ? ACT_ANIM[OBJ_ACTIONS[p.act].anim] : `${run} 0.55s ease-in-out infinite`) : duoE ? (p.act === 'dance' ? DANCE_ANIM[p.dm] ?? ACT_ANIM.dance : `${hop} 0.5s ease-in-out infinite`) : bob && idle ? `${headBob} 0.5s ease-in-out 4` : growl && idle ? `${rumble} 0.42s ease-in-out 4` : undefined;
  // 몸짓 말: 자기 Zzz · 하품 · 응가 뿌직/슥슥 · 씨앗 냠 · 깜짝 ! · 물 꿀꺽 — 몸짓 프레임(pframe)에 따라(HamPic이 부른다)
  const talkAt = (pframe) => {
    const t = poseK === 'sleep' ? 'z Z z' : poseK === 'yawn' && pframe >= 1 ? '하암~' : poseK === 'poop' ? (pframe >= 6 ? '슥슥' : pframe >= 4 ? '뿌직!' : pframe >= 1 ? '끄응…' : null) : poseK === 'cheek' ? (pframe >= 2 ? '냠냠' : null) : poseK === 'surprise' ? '!' : poseK === 'drink' && pframe % 2 ? '꿀꺽' : poseK === 'shake' ? '푸르르' : null;
    return t ? <Box component="span" sx={{ position: 'absolute', left: '50%', bottom: size * 0.98, translate: '-50% 0', transform: `scaleX(${p.flip || 1})`, whiteSpace: 'nowrap', fontFamily: "'Jua',sans-serif", fontSize: Math.max(11, size * 0.2), color: poseK === 'surprise' ? '#e0344b' : poseK === 'sleep' ? '#5891c6' : '#5a3a20', textShadow: '0 0 3px #fff, 0 0 3px #fff', pointerEvents: 'none' }}>{t}</Box> : null;
  };
  const touch = Math.max(48, SZ * 0.85);
  const below = (p.y - SZ) < 124;
  const bdx = W > 126 ? Math.max(63, Math.min(W - 63, p.x + SZ / 2)) - (p.x + SZ / 2) : 0;   // 말풍선(118px)이 마을 좌우 밖으로 잘리지 않게 밀어 준다   // 위쪽 줄에 있으면 말풍선이 마을 밖으로 잘리지 않게 아래에
  return (
    <Box ref={rootRef} data-hid={ent.id} data-pose={poseK || moveK || p.mode} onClick={(e) => { e.stopPropagation(); if (lp.current?.fired) { lp.current = null; return; } onTap(); }}
      onPointerDown={onLong || onDown ? (e) => { onDown?.(); if (onLong) lpDown(e); } : undefined} onPointerMove={onLong ? lpMove : undefined} onPointerUp={onLong ? lpUp : undefined} onPointerCancel={onLong ? lpUp : undefined}
      onContextMenu={(e) => e.preventDefault()}
      role="button" tabIndex={0} aria-label={`${ent.name} 햄찌`} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onTap(); } }}
      // 위치는 left/top px로(transform 금지): iPhone에서 탭한 뒤 translate가 빠져 햄찌가 왼쪽 위 구석(0,0)으로 튀던 버그(1.0.224 실기기 제보) — 집이 쪼그라들던 1.0.179와 같은 종류
      style={{ left: p.x, top: p.y - SZ, transition: `left ${p.dur}s linear, top ${p.dur}s linear, opacity 0.35s ease`, opacity: p.hidden ? 0 : 1, pointerEvents: p.hidden ? 'none' : 'auto' }}
      sx={{ position: 'absolute', width: SZ, height: SZ, cursor: 'pointer', userSelect: 'none', WebkitUserSelect: 'none', WebkitTouchCallout: 'none', WebkitTapHighlightColor: 'transparent', outline: 'none' }}>
      {/* 큰 터치 영역(44pt 이상) */}
      <Box sx={{ position: 'absolute', left: '50%', top: '50%', width: touch, height: touch, ml: `${-touch / 2}px`, mt: `${-touch / 2}px` }} />
      {!onWheel && <Box aria-hidden="true" sx={{ position: 'absolute', left: '50%', bottom: -2 * k, width: 36 * k * depth * (shade?.sx ?? 1), height: 8 * k, ml: `${-18 * k * depth * (shade?.sx ?? 1) + (shade?.dx ?? 0) * k}px`, borderRadius: '50%', ...(L.room ? { height: 10 * k, background: `radial-gradient(ellipse at center, rgba(0,0,0,${((shade?.o ?? 0.18) * 1.35).toFixed(3)}) 0%, rgba(0,0,0,${((shade?.o ?? 0.18) * 0.75).toFixed(3)}) 42%, rgba(0,0,0,0) 72%)` } : { bgcolor: `rgba(0,0,0,${shade?.o ?? 0.18})` }) }} />}   {/* 미니룸은 가장자리가 번지는 부드러운 그림자 */}
      <Box style={{ top: onWheel ? -SZ * 0.25 : 0, transform: `scale(${onWheel ? 1 : depth}) scaleX(${p.flip})`, transition: 'transform 0.3s ease' }}
        sx={{ position: 'absolute', left: 0, width: SZ, height: SZ, transformOrigin: '50% 100%' }}>
        <Box sx={{ position: 'absolute', inset: 0, animation: anim, transformOrigin: '50% 100%' }}>
          {dead ? <Tomb k={kk} /> : egg ? (eggPx ? <Box component="img" src={eggPx} alt="" draggable={false} sx={{ ...PIXEL_IMG, position: 'absolute', left: '50%', bottom: 2 * dk, width: 22 * 1.8 * kk, height: 26 * 1.8 * kk, ml: `${-11 * 1.8 * kk}px` }} /> : <Egg k={kk} crack={ent.main ? st.level >= 3 : false} />) : (stage.image && !imgFailed
            ? <HamPic pxAt={pxAt} fallback={stage.image} room={!!L.room} still={reduce || still} walkMs={walking || sweeping ? walkMs : 0} poseK={poseK} poseT={p.pt0} blinks={!!L.room && !egg && !dead && !broom}
                onError={() => setImgFailed(true)} talk={poseK && !reduce && !p.hidden ? talkAt : null}
                // 투명 컷아웃이라 마스크는 필요 없다. 그림자와 살짝 낮춘 채도로 풍경에 붙인다.
                sx={{ width: pw, height: ph, objectFit: 'contain', display: 'block', ml: `${dressPx ? (SZ - pw) / 2 : (SZ - pw) / 2 + (pw - size) / 2}px`, mt: `${SZ - ph}px`, userSelect: 'none', filter: tint, pointerEvents: 'none', imageRendering: stagePx ? 'pixelated' : 'auto', WebkitBoxReflect: shine && stagePx ? REFLECT : undefined }}>
                {fx.tier >= 2 && <MissionFx tier={fx.tier} color={fx.color} layer="both" box={[dressPx ? (SZ - pw) / 2 : (SZ - size) / 2, SZ - ph, dressPx ? pw : size, ph]} />}
              </HamPic>
            : <Box component="span" sx={{ display: 'block', textAlign: 'center', fontSize: size * 0.9, lineHeight: 1 }}>{stage.emoji}</Box>)}
          {(!stage.image || imgFailed) && fx.tier >= 2 && <MissionFx tier={fx.tier} color={fx.color} layer="both" box={[dressPx ? (SZ - pw) / 2 : (SZ - size) / 2, SZ - ph, dressPx ? pw : size, ph]} />}
          {(!stage.image || imgFailed) && talkAt && poseK && !reduce && !p.hidden && talkAt(0)}
          {kissing && !p.hidden && (   // 뽀뽀: 얼굴 옆(상대 쪽)에서 입술이 쭉 나온다 — 그림과 같이 기울고 뒤집힌다
            <Box component="svg" aria-hidden="true" viewBox="0 0 12 9" sx={{ position: 'absolute', left: `calc(50% + ${size * 0.33}px)`, bottom: size * 0.37, width: size * 0.2, height: size * 0.15, transformOrigin: '0 50%', animation: `${pucker} 1.6s ease-in-out infinite`, pointerEvents: 'none', overflow: 'visible', shapeRendering: 'crispEdges' }}>
              <path d="M0 3 H3 V1 H6 V0 H10 V1 H11 V2 H12 V7 H11 V8 H10 V9 H6 V8 H3 V6 H0 Z" fill="#7a2e4a" />
              <path d="M1 4 H4 V2 H7 V1 H10 V3 H11 V6 H10 V8 H7 V7 H4 V5 H1 Z" fill="#FF5C8A" />
              <path d="M4 4.2 H11 V4.8 H4 Z" fill="#B8325A" /><path d="M7 2 H9 V3 H7 Z" fill="#FFC1D6" />
            </Box>
          )}
          {hat && !dead && !egg && !broom && (   // 생일 파티 모자(캘린더 연동) — 그림과 같이 기울고 뒤집힌다
            <Box component="svg" aria-hidden="true" viewBox="0 0 20 24" sx={{ position: 'absolute', left: '50%', bottom: (dressPx ? ph * 32 / 40 : ph) * 0.74, width: 18 * kk, height: 22 * kk, ml: `${-9 * kk}px`, pointerEvents: 'none', overflow: 'visible' }}>
              <path d="M10 1 L18 22 L2 22 Z" fill="#FF6B9D" stroke="#7a2e4a" strokeWidth="1.2" />
              <path d="M6 12 L14 12 M4.5 17 L15.5 17" stroke="#FFE082" strokeWidth="2.2" />
              <circle cx="10" cy="1.5" r="2.6" fill="#FFD54F" stroke="#7a2e4a" strokeWidth="0.8" />
            </Box>
          )}
          {broom && !L.room && (
            <Box aria-hidden="true" sx={{ position: 'absolute', left: '56%', bottom: 0 }}>
              <Box sx={{ transformOrigin: '50% 100%', animation: p.mode === 'sweep' && !reduce ? `${sweep} 0.45s ease-in-out infinite` : undefined }}><BroomArt s={kk * 0.9} /></Box>
            </Box>
          )}
        </Box>
      </Box>
      {duoE && !p.hidden && (   // 같이 노는 중 머리 위 표시(하트는 둥실 떠오른다)
        <Box aria-hidden="true" sx={{ position: 'absolute', left: '50%', top: -22 * k, transform: 'translateX(-50%)', fontSize: `${1.15 * k}rem`, lineHeight: 1, pointerEvents: 'none', zIndex: 5, animation: reduce ? undefined : `${floatUp} 1.4s ease-out infinite` }}>{duoE}</Box>
      )}
      {p.run && !p.hidden && !duoE && (   // 술래잡기: 도망가는 쪽 💦, 쫓는 쪽 ❗
        <Box aria-hidden="true" sx={{ position: 'absolute', left: '50%', top: -16 * k, transform: 'translateX(-50%)', fontSize: `${0.95 * k}rem`, lineHeight: 1, pointerEvents: 'none', zIndex: 5 }}>{p.run === 'flee' ? '💦' : '❗'}</Box>
      )}
      {kissing && !p.hidden && p.flip === 1 && (   // 입술이 닿는 순간 "쪽!" (한 마리만 그린다)
        <Box aria-hidden="true" sx={{ position: 'absolute', left: SZ * 1.15, top: SZ * 0.12, fontSize: `${0.78 * k}rem`, fontWeight: 800, color: '#FF4F86', fontFamily: "'Noto Sans KR',sans-serif", whiteSpace: 'nowrap', lineHeight: 1, pointerEvents: 'none', zIndex: 6, textShadow: '0 0 3px #fff, 0 0 3px #fff', animation: `${smack} 1.6s ease-out infinite` }}>쪽! 💋</Box>
      )}
      {growl && idle && (   // 배고픔: 꼬르륵~
        <Box aria-hidden="true" sx={{ position: 'absolute', left: '50%', top: -6 * k, fontSize: `${0.62 * k}rem`, fontWeight: 800, color: '#b0702a', fontFamily: "'Noto Sans KR',sans-serif", whiteSpace: 'nowrap', lineHeight: 1, pointerEvents: 'none', zIndex: 6, textShadow: '0 0 3px #fff, 0 0 3px #fff', animation: `${floatUp} 1.7s ease-out 1` }}>꼬르륵~</Box>
      )}
      {(eggK || strike) && eggK !== 'snug' && !p.hidden && <EggFx kind={strike ? 'strike' : eggK} k={k} SZ={SZ} reduce={reduce} flip={p.flip || 1} />}
      {greet && (   // 청소부 인사: 손 흔들기
        <Box aria-hidden="true" sx={{ position: 'absolute', left: '50%', top: -18 * k, transformOrigin: '50% 90%', fontSize: `${1.1 * k}rem`, lineHeight: 1, pointerEvents: 'none', zIndex: 6, animation: reduce ? undefined : `${wave} 0.35s ease-in-out 6`, transform: 'translateX(-50%)' }}>👋</Box>
      )}
      {acting && OBJ_ACTIONS[p.act].emoji && (   // 동작 중 머리 위 표시(🍚 먹는 중, 💧 물 마시는 중, 💤 쉬는 중…)
        <Box aria-hidden="true" sx={{ position: 'absolute', left: '50%', top: -2 * k, transform: 'translateX(-50%)', fontSize: `${0.95 * k}rem`, lineHeight: 1, pointerEvents: 'none', zIndex: 5 }}>{OBJ_ACTIONS[p.act].emoji}</Box>
      )}
      {tag && !p.hidden && !duoE && (   // 입양 아기 햄찌: 머리 위 성별 표시(입양할 때 랜덤). 깃발 줄무늬 띠 + 글자
        <Box aria-hidden="true" sx={{ position: 'absolute', left: '50%', bottom: Math.min(SZ + 2, ph * depth + 4), transform: 'translateX(-50%)', display: 'flex', alignItems: 'center', gap: '3px', pl: '3px', pr: '7px', height: 18, borderRadius: '999px', whiteSpace: 'nowrap', pointerEvents: 'none', zIndex: 6,
          bgcolor: '#fffdf8', border: `1.5px solid ${tag.color}`, boxShadow: '0 1px 3px rgba(0,0,0,0.18)' }}>
          {tag.stripes ? <Box sx={{ width: 14, height: 10, borderRadius: '3px', overflow: 'hidden', display: 'flex', flexDirection: 'column', border: '1px solid rgba(0,0,0,0.25)' }}>{tag.stripes.map((c, i) => <Box key={i} sx={{ flex: 1, bgcolor: c }} />)}</Box>
            : <Box component="span" sx={{ fontSize: '0.72rem', lineHeight: 1 }}>{tag.emoji}</Box>}
          <Typography component="span" sx={{ fontSize: '0.66rem', lineHeight: 1, fontWeight: 700, color: tag.color, fontFamily: "'Noto Sans KR',sans-serif" }}>{tag.label}</Typography>
        </Box>
      )}
      {/* 이름표 */}
      <Box aria-hidden="true" sx={{ position: 'absolute', left: '50%', top: SZ + 3, transform: 'translateX(-50%)', px: '7px', borderRadius: '999px', whiteSpace: 'nowrap',
        bgcolor: selected ? stage.color : alpha(B.cream, 'dd'), border: `1px solid ${alpha(stage.color, '66')}` }}>
        <Typography sx={{ fontSize: L.fs, lineHeight: L.fill ? '18px' : '15px', fontFamily: "'Noto Sans KR',sans-serif", fontWeight: 700, color: selected ? '#fff' : B.dark }}>{ent.name}</Typography>
      </Box>
      {bubble && (bubble.catImg ? (   // 햄찌/가족 탭: 메인화면 고양이와 같은 말풍선(공용 SpeechBubbleBody + 같은 문구 목록). 땅 윗줄 근처면 햄찌 아래로.
        <Box role="status" sx={{ position: 'absolute', left: `calc(50% + ${bdx}px)`, ...(below ? { top: SZ + 26 } : { bottom: SZ + 2 }), transform: 'translateX(-50%)', zIndex: 900, pointerEvents: 'none' }}>
          <SpeechBubbleBody text={bubble.text} catImg={bubble.catImg} color={stage.color} tailX={`calc(50% + ${-bdx}px)`} tail={below ? 'up' : 'down'} />
        </Box>
      ) : (
        <Box sx={{ position: 'absolute', left: (W > 232 ? Math.max(114, Math.min(W - 114, p.x + SZ / 2)) : W / 2) - p.x - 108, width: 216, bottom: SZ + 2, display: 'flex', justifyContent: 'center', pointerEvents: 'none', zIndex: 900 }}>
          {/* 마을 좌우 밖으로 잘리지 않게 안쪽으로 민 216px 칸의 가운데(transform 없음 — iOS에서 빠지던 전례) */}
          <Box role="status" sx={{ px: '8px', py: '3px', borderRadius: '10px', maxWidth: 196, textAlign: 'center', wordBreak: 'keep-all',
            bgcolor: B.cream, border: `1.5px solid ${stage.color}`, boxShadow: '0 2px 6px rgba(0,0,0,0.15)' }}>
            <Typography sx={{ fontSize: L.fs, lineHeight: 1.3, fontFamily: "'Noto Sans KR',sans-serif", fontWeight: 700, color: B.dark }}>{bubble.text}</Typography>
          </Box>
        </Box>
      ))}
    </Box>
  );
}, sameHamProps);

// 이스터에그 몸짓 위에 얹는 장식(햄찌 칸 SZ×SZ 기준, 뒤집지 않음)
const EGG_TEXT = { pout: ['왜애~ 💢', '#e0457a'], flop: ['철퍼덕~', '#8a5a33'], stink: ['으윽 냄새~', '#5f7f1f'], window: ['우와~ ✨', '#3b7bd6'], fix: ['영차!', '#8a5a33'], broke: ['텅…', '#5a7bb8'], yawn: ['하아암~ 💤', '#7a6aa8'], strike: ['파업!! ✊', '#d84315'],
  dizzy: ['빙글빙글~', '#8a4fc0'], owl: ['부엉… 🦉', '#6a5a98'], full: ['꺼억~', '#c0701a'], tired: ['헥헥… 💦', '#3b7bd6'], snow: ['눈이다! ❄️', '#3b8fd6'], ignore: ['흠~흠~ 🎶', '#7a6a50'], five: ['짝! ✋', '#e0457a'], party: ['축하해! 🎉', '#e0457a'], knock: ['누구세요~?', '#8a5a33'] };
const SLEEP_TALK = ['음냐… 해바라기씨 한 개만 더…', '쳇바퀴 백 바퀴… 쿨…', '그 치즈… 내 거야… 음냐', '헤헤… 간지러워…', '코인이… 산더미… 쿨쿨', '구름 위에서 헤엄치는 중…', '뽀뽀는… 내일 또… 음냐', '똥 아니야… 초코야…'];
// 이스터에그 중 햄찌 그림을 몸짓(pixelSprites POSES)으로 바꾸는 것
const EGG_POSE = { tired: 'lie', knock: 'surprise' };
const CONFETTI = ['#FF6B9D', '#FFD54F', '#4FC3F7', '#81C784', '#BA68C8', '#FF8A65', '#FFD54F', '#4FC3F7'];
function EggFx({ kind, k, SZ, reduce, flip = 1 }) {
  const [text0, color] = EGG_TEXT[kind] ?? ['', B.dark];
  const text = kind === 'five' && flip !== 1 ? '' : text0;   // 하이파이브 "짝!"은 한 마리 위에만
  const a = (v) => (reduce ? undefined : v);
  return (
    <>
      <Box aria-hidden="true" sx={{ position: 'absolute', left: '50%', top: (kind === 'flop' ? SZ * 0.42 : -12 * k), transform: 'translateX(-50%)', fontSize: `${0.66 * k}rem`, fontWeight: 800, color, fontFamily: "'Noto Sans KR',sans-serif", whiteSpace: 'nowrap', lineHeight: 1, pointerEvents: 'none', zIndex: 7, textShadow: '0 0 3px #fff, 0 0 3px #fff, 0 0 3px #fff' }}>{text}</Box>
      {kind === 'pout' && [0.24, 0.62].map((fx) => (   // 빵빵한 볼
        <Box key={fx} aria-hidden="true" sx={{ position: 'absolute', left: SZ * fx, top: SZ * 0.55, width: SZ * 0.15, height: SZ * 0.12, borderRadius: '50%', bgcolor: 'rgba(255,105,140,0.7)', pointerEvents: 'none', zIndex: 6, animation: a(`${cheek} 0.7s ease-in-out infinite`) }} />
      ))}
      {kind === 'stink' && (<>
        <Box aria-hidden="true" sx={{ position: 'absolute', left: SZ * 0.43, top: SZ * 0.6, width: 8 * k, height: 7 * k, borderRadius: '45%', bgcolor: '#ffd9c7', border: '1.5px solid #3a2618', pointerEvents: 'none', zIndex: 6 }} />{/* 코 막은 손 */}
        <Box component="svg" aria-hidden="true" viewBox="0 0 20 16" sx={{ position: 'absolute', left: SZ * 0.74, top: SZ * 0.34, width: 18 * k, height: 14 * k, transformOrigin: '10% 95%', animation: a(`${fanSwing} 0.4s ease-in-out infinite`), pointerEvents: 'none', zIndex: 6, overflow: 'visible' }}>
          <path d="M2 15 L1 5 A10 10 0 0 1 19 5 Z" fill="#FF9ABD" stroke="#7a2e4a" strokeWidth="1.2" />
          <path d="M2 15 L6 3 M2 15 L10 1.5 M2 15 L15 3" stroke="#7a2e4a" strokeWidth="0.8" />
        </Box>
        {[0, 1].map((i) => <Box key={i} aria-hidden="true" sx={{ position: 'absolute', left: SZ * (0.18 + i * 0.5), top: SZ * 0.05, width: 3 * k, height: 10 * k, borderLeft: `${Math.max(1.5, 2 * k)}px solid rgba(110,150,40,0.85)`, borderRadius: '2px', pointerEvents: 'none', zIndex: 6, animation: a(`${stink} 1.4s ease-out ${i * 0.5}s infinite`) }} />)}
      </>)}
      {kind === 'window' && (   // 꼬리 살랑(뒷모습 엉덩이)
        <Box aria-hidden="true" sx={{ position: 'absolute', left: SZ * 0.5 - 2 * k, top: SZ * 0.8, width: 9 * k, height: 6 * k, borderRadius: '50%', bgcolor: '#f0c48c', border: '1.5px solid #3a2618', transformOrigin: '0% 50%', pointerEvents: 'none', zIndex: 6, animation: a(`${wag} 0.3s ease-in-out infinite`) }} />
      )}
      {kind === 'broke' && (<>
        <Box component="svg" aria-hidden="true" viewBox="0 0 20 16" sx={{ position: 'absolute', left: SZ * 0.7, top: SZ * 0.36, width: 20 * k, height: 16 * k, transformOrigin: '20% 20%', animation: a(`${walletShake} 0.5s ease-in-out infinite`), pointerEvents: 'none', zIndex: 6, overflow: 'visible' }}>
          <rect x="1" y="2" width="18" height="12" rx="2" fill="#8a5a33" stroke="#3a2618" strokeWidth="1.2" />
          <path d="M1 3 L10 9 L19 3" fill="none" stroke="#5c3a1e" strokeWidth="1.2" />
          <circle cx="15" cy="10" r="1.4" fill="#e5b73b" />
        </Box>
        <Box aria-hidden="true" sx={{ position: 'absolute', left: SZ * 0.36, top: SZ * 0.47, width: 4 * k, height: 6 * k, borderRadius: '50% 50% 50% 50% / 60% 60% 40% 40%', bgcolor: '#6EC1FF', border: '1px solid #2f7fc0', pointerEvents: 'none', zIndex: 6, animation: a(`${tearDrop} 1.1s ease-in infinite`) }} />
      </>)}
      {kind === 'strike' && (<>
        <Box aria-hidden="true" sx={{ position: 'absolute', left: SZ * 0.68, top: -2 * k, fontSize: `${0.9 * k}rem`, lineHeight: 1, pointerEvents: 'none', zIndex: 7, animation: a(`${angry} 0.5s ease-in-out infinite`) }}>💢</Box>
        <Box component="img" src={broomSprite()} alt="" aria-hidden="true" draggable={false} sx={{ ...PIXEL_IMG, position: 'absolute', left: SZ * 0.75, top: SZ * 0.3, width: 14 * 1.8 * k, height: 18 * 1.8 * k, zIndex: 6, animation: a(`${throwBroom} 0.9s ease-out forwards`) }} />
      </>)}
      {kind === 'dizzy' && (<>
        <Box aria-hidden="true" sx={{ position: 'absolute', left: SZ * 0.5 - 9 * k, top: SZ * 0.02, width: 18 * k, height: 18 * k, fontSize: `${0.8 * k}rem`, lineHeight: `${18 * k}px`, textAlign: 'center', pointerEvents: 'none', zIndex: 7, animation: a(`${spinStar} 0.8s linear infinite`) }}>💫</Box>
        {[0.18, 0.34, 0.5, 0.66, 0.8].map((fx, i) => (   // 볼주머니에서 해바라기씨가 후두둑
          <Box key={fx} aria-hidden="true" sx={{ position: 'absolute', left: SZ * fx, top: SZ * 0.42, width: 4 * k, height: 6.5 * k, borderRadius: '50% 50% 45% 45% / 60% 60% 40% 40%', bgcolor: '#3b2a1e', borderLeft: `${Math.max(1, 1.3 * k)}px solid #e9dcc3`, pointerEvents: 'none', zIndex: 6, opacity: 0, animation: a(`${fallDown} 0.9s ease-in ${0.5 + i * 0.22}s 2 both`) }} />
        ))}
      </>)}
      {kind === 'owl' && [0.3, 0.58].map((fx, i) => (   // 앞발로 눈 비비기
        <Box key={fx} aria-hidden="true" sx={{ position: 'absolute', left: SZ * fx, top: SZ * 0.46, width: 7 * k, height: 6 * k, borderRadius: '50%', bgcolor: '#ffd9c7', border: '1.5px solid #3a2618', pointerEvents: 'none', zIndex: 6, animation: a(`${rubEye} 0.3s ease-in-out ${i * 0.15}s infinite`) }} />
      ))}
      {kind === 'tired' && [0.14, 0.78].map((fx, i) => (   // 땀방울
        <Box key={fx} aria-hidden="true" sx={{ position: 'absolute', left: SZ * fx, top: SZ * 0.5, width: 4 * k, height: 6 * k, borderRadius: '50% 50% 50% 50% / 60% 60% 40% 40%', bgcolor: '#6EC1FF', border: '1px solid #2f7fc0', pointerEvents: 'none', zIndex: 6, animation: a(`${tearDrop} 0.9s ease-in ${i * 0.4}s infinite`) }} />
      ))}
      {kind === 'snow' && [0.05, 0.25, 0.45, 0.65, 0.85, 0.35].map((fx, i) => (   // 눈송이
        <Box key={i} aria-hidden="true" sx={{ position: 'absolute', left: SZ * fx, top: -SZ * 0.35, fontSize: `${0.85 * k}rem`, lineHeight: 1, color: '#fff', textShadow: '0 0 2px #3b7bd6, 0 0 2px #3b7bd6, 0 0 1px #3b7bd6', pointerEvents: 'none', zIndex: 6, opacity: 0, animation: a(`${fallDown} 1.6s linear ${i * 0.28}s infinite both`) }}>❄</Box>
      ))}
      {kind === 'party' && CONFETTI.map((c, i) => (   // 색종이
        <Box key={i} aria-hidden="true" sx={{ position: 'absolute', left: SZ * (0.04 + i * 0.13), top: -SZ * 0.3, width: 4 * k, height: 6 * k, bgcolor: c, borderRadius: '1px', pointerEvents: 'none', zIndex: 6, opacity: 0, animation: a(`${fallDown} 1.3s ease-in ${(i % 4) * 0.25}s infinite both`) }} />
      ))}
      {kind === 'five' && (   // 상대 쪽으로 번쩍 든 손(그림은 뒤집혀도 손은 마주 보는 쪽에)
        <Box aria-hidden="true" sx={{ position: 'absolute', left: flip === 1 ? SZ * 0.72 : SZ * 0.02, top: SZ * 0.12, fontSize: `${0.95 * k}rem`, lineHeight: 1, transform: flip === 1 ? 'rotate(-20deg)' : 'scaleX(-1) rotate(-20deg)', pointerEvents: 'none', zIndex: 7 }}>✋</Box>
      )}
    </>
  );
}

// 똥 — 도트 그림. dirty(12시간 넘게 방치 = 오염)면 거무튀튀하고 초록 냄새 + 파리 두 마리.
function Poop({ x, y, k, z, onTap, dirty = false, reduce = false }) {
  const w = 24 * k, h = 20 * k;   // 도트 똥(2026-12-07)
  return (
    <Box aria-hidden={onTap ? undefined : 'true'} role={onTap ? 'button' : undefined} aria-label={onTap ? (dirty ? '오염된 똥 치우기' : '똥 치우기') : undefined} onClick={onTap ? (e) => { e.stopPropagation(); onTap(); } : undefined}
      data-dirty={dirty ? '1' : undefined}
      style={{ left: x, top: y - h, zIndex: z }} sx={{ position: 'absolute', width: w, height: h, pointerEvents: onTap ? 'auto' : 'none', cursor: onTap ? 'pointer' : 'default', WebkitTapHighlightColor: 'transparent',
      '&::before': onTap ? { content: '""', position: 'absolute', left: '50%', top: '50%', width: 44, height: 44, ml: '-22px', mt: '-22px' } : undefined }}>
      <Box sx={{ position: 'absolute', inset: 0, animation: `${poopIn} 0.35s ease-out`, transformOrigin: '50% 100%', '@media (prefers-reduced-motion: reduce)': { animation: 'none' } }}>
        {dirty && <Box sx={{ position: 'absolute', left: -4 * k, right: -4 * k, bottom: -2 * k, height: 7 * k, borderRadius: '50%', bgcolor: 'rgba(85,110,30,0.35)' }} />}
        <Box component="img" src={objSprite('poop', { busy: dirty })} alt="" draggable={false} sx={{ ...PIXEL_IMG, position: 'absolute', left: 0, bottom: 0, width: w, height: w * (10 / 12) }} />
      </Box>
      {dirty && [0, 1].map((i) => (   // 냄새 물결
        <Box key={`s${i}`} sx={{ position: 'absolute', left: (6 + i * 8) * k, top: -8 * k, width: 3 * k, height: 9 * k, borderRadius: '2px', borderLeft: `${Math.max(1.5, 2 * k)}px solid rgba(110,150,40,0.85)`,
          animation: reduce ? 'none' : `${stink} 1.8s ease-out ${i * 0.7}s infinite`, opacity: reduce ? 0.7 : 0 }} />
      ))}
      {dirty && [0, 1].map((i) => (   // 파리
        <Box key={`f${i}`} sx={{ position: 'absolute', left: w / 2 - 2, top: -4 * k - i * 3, width: 0, height: 0 }}>
          <Box sx={{ width: 5, height: 5, borderRadius: '50%', bgcolor: '#1B1B1B', boxShadow: '-2px -2px 0 -1px rgba(200,220,255,0.9), 2px -2px 0 -1px rgba(200,220,255,0.9)',
            animation: reduce ? 'none' : `${flyA} ${1.1 + i * 0.5}s linear infinite${i ? ' reverse' : ''}`, transform: reduce ? `translateX(${i ? -8 : 8}px)` : undefined }} />
        </Box>
      ))}
    </Box>
  );
}

// 하늘의 구름(정적) — 넓은 하늘이 휑하지 않게
function Cloud({ left, top, s }) {
  return (
    <Box aria-hidden="true" className="hv-cloud" sx={{ position: 'absolute', left, top, width: 70 * s, height: 20 * s, borderRadius: '999px',
      '&::before': { content: '""', position: 'absolute', left: 12 * s, top: -11 * s, width: 28 * s, height: 28 * s, borderRadius: '50%', background: 'inherit' },
      '&::after': { content: '""', position: 'absolute', left: 34 * s, top: -7 * s, width: 22 * s, height: 22 * s, borderRadius: '50%', background: 'inherit' } }} />
  );
}

// ── 마을 ──
// main: 햄찌 데이터(stage/level/isDead/weight), stage: STAGES[...], pets: 입양한 햄찌 [{id,name}] — 레벨·단계는 메인을 그대로 따른다.
// fill: 부모(전체 화면 영역)를 가득 채움. readOnly: 구경 모드(조작 없이 말풍선만). visiting: 구경 중 표시(점선 테두리).
// care: 내 마을에서만 주는 돌봄 정보 {data, canInteract, feedsLeft, snackLeft, cardPoop, onAction(action, opts)}. 보상·한도 계산은 전혀 없고 전부 onAction(공용 handleAction)으로 위임한다. 구경 모드는 null.
// poop: 저장된 마을 똥(v2 {ts,gen,cln} 또는 옛 {n,at}). cleaners: 청소부 수(처리량). onPoopClean(생성시각[]): 손으로 치우기(내 마을만, 구경 모드는 null).
// 밤에 방탈출 문을 숨기는 가구(키 큰 것부터)
const ESC_HIDE = ['bookshelf', 'vanity', 'arcade', 'house', 'wheel', 'sofa', 'bed', 'bath', 'tent', 'turntable', 'discoball', 'xmas_tree', 'snowman', 'sakura_pot', 'punch', 'stroller', 'changer'];

export default function HamsterVillage({ paused = false, escMood = null, onEscMoodEnd = null, onEscape = null, onKitchen = null, onFarm = null, onEgg = null, onFamily = null, family = null, onArcade = null, onUnlock = null, editTick = 0, editOutside = false, breed = null, guest = null, mainAway = false, event = null, anniv = false, season: seasonProp, onPlay = null, tod: todProp = null, onFrameSide = null, babyOutfit = null, stages = null, userName, main, stage, owned, pets, fill = false, readOnly = false, visiting = false, poop = null, cleaners = 0, onPoopClean = null, care = null, look = null, gifts = [], onGift = null, onArrange = null, onPhoto = null, music = false, outfit = null }) {
  const ref = useRef(null);
  const [editing, setEditing] = useState(false);    // 꾸미기(배치 편집) 모드
  // 꾸미기 버튼이 미니룸 밖(VillagePage 도구줄)에 있을 때: 누를 때마다 editTick이 올라온다
  const [lastTick, setLastTick] = useState(editTick);
  if (editTick !== lastTick) { setLastTick(editTick); if (editTick) setEditing((v) => !v); }
  const [sel, setSel] = useState(null);             // 꾸미기에서 고른 물건 id
  const [editMsg, setEditMsg] = useState(null);
  const [picking, setPicking] = useState(false);    // 액자 사진 고르기 창
  const [size, setSize] = useState({ W: 0, H: 0 });
  const [bubble, setBubble] = useState(null);       // { id, text, catImg? } — catImg가 있으면 고양이식 말풍선
  const [greet, setGreet] = useState(null);         // 청소부 인사 {id, k}
  useEffect(() => { if (!greet) return undefined; const t = setTimeout(() => setGreet(null), 2200); return () => clearTimeout(t); }, [greet]);
  const [notice, setNotice] = useState(null);       // 같이 놀기·섹수하기 안내(장면 위 가운데, 햄찌 위치와 무관하게 늘 보이게)
  useEffect(() => { if (!notice) return undefined; const t = setTimeout(() => setNotice(null), 3000); return () => clearTimeout(t); }, [notice]);
  const [fb, setFb] = useState(null);               // 메뉴 위 잠깐 피드백 {text, key}
  const [happy, setHappy] = useState(0);
  const active = useSceneActive(ref) && !paused;   // 전체 화면 창(꽃밭·농장·주방·오락실…)이 덮고 있으면 미니룸은 멈춘다(2026-12-17)
  const reduce = useReducedMotion();
  const dead = !!main.isDead || main.health <= 0;
  const egg = main.stage === 0;
  const hasHouse = owned.includes('house'), hasWheel = owned.includes('wheel');
  // 햄찌 놀러 보내기(2026-12-08): 이 방 주인의 메인 햄찌가 놀러 가 있으면(mainAway) 안 그리고, 놀러 온 손님 햄찌(guest)가 있으면 같이 돌아다닌다
  const allEnts = [...(mainAway ? [] : [{ id: 'main', name: userName, main: true }]), ...pets.map((p) => ({ id: p.id, name: p.name, pet: p })), ...(guest ? [{ id: 'guest', name: guest.name, guest: true }] : [])];
  // 두 번째 방(2026-12-08, ??? 황금열쇠): 지금 보고 있는 방(view)과 햄찌마다 있는 방(hroom, 화면에서만 — 저장 안 함). 보이는 방의 햄찌만 그리고 움직인다.
  const room2 = !!look?.room2 && fill;
  const [viewRoom, setViewRoom] = useState(0);
  const view = room2 ? viewRoom : 0;
  const [hroom, setHroom] = useState({});
  const spawnRef = useRef({});
  const ents = allEnts.filter((e) => (room2 ? (hroom[e.id] ?? 0) : 0) === view);
  // 입양 햄찌의 단계(2026-12-08~: 아기로 와서 성장 점수만큼 자란다, 메인 단계를 넘지 않음). stages가 없으면 예전처럼 메인 단계.
  const stIdx = (e) => (e.guest ? guest.stageIdx : e.pet ? petStageOf(e.pet, main.stage) : main.stage);
  const stageFor = (e) => (e.guest ? guest.stage : stages ? stages[Math.min(stIdx(e), stages.length - 1)] : stage);
  const outfitFor = (e) => (e.guest ? guest.outfit ?? null : e.main ? outfit : babyOutfit);
  const ids = ents.map((e) => e.id);
  const { W, H } = size;
  const barH = fill && !!care && !readOnly && !dead && !mainAway ? 78 : 0;   // 내 마을 아래 돌봄 버튼 줄
  const L = useMemo(() => makeLayout(W, H, fill, barH), [W, H, fill, barH]);
  const measured = !fill || (W > 0 && H > 0);   // 전체 화면인데 크기를 모르면 집·쳇바퀴도 그리지 않는다
  // 꾸미기: 바닥/배경은 하나, 물건은 산 것 중 치워 두지 않은 것이 칸(SLOTS)에 자동으로 놓인다. 구경 모드는 상대의 look/owned가 그대로 온다.
  const floor = look?.floor ?? DEFAULT_FLOOR, bgId = look?.bg ?? DEFAULT_BG;
  const placed = owned.filter((id) => itemOf(id)?.slot && !(look?.off ?? []).includes(id));
  const unit = Math.min(1.2, Math.max(0.75, W / 440));   // 물건 칸 그림 배율(378px → 0.86, 미니룸이라 예전 W/402보다 조금 작게)
  const slotAt = (id) => { const sp = SLOTS[id], G = Math.max(1, H - L.horizon); return { cx: sp.cx * W, base: sp.row === 'back' ? (L.room ? L.yMin + 6 : L.house.base) : L.horizon + sp.row * G }; };   // 미니룸: 뒷줄(먹이통·물병)은 가운데 모서리 앞
  // 미니룸: 물건·가구는 격자 칸(lib/villageGrid)에 놓인다 — 저장된 칸(village.pos) → 기본 칸 → 빈 칸. 꾸미기 모드에서 옮기고 뒤집는다.
  const gridOn = !!L.room;
  const blocked = [];
  const gridItems = gridOn ? gridItemsOf(owned, placed) : placed;   // 미니룸: 집·쳇바퀴도 칸에 놓인다(옮길 수 있음)
  const rooms = gridOn ? splitRooms(gridItems, look?.pos, room2) : null;
  const cellOf = gridOn ? rooms[view] : {};
  const objAt = (id) => (gridOn ? cellXY(cellOf[id], W, L) : slotAt(id));
  const shown = gridItems.filter((id) => (gridOn ? id in cellOf : !!SLOTS[id]) && DIM[id]);
  // 시간대 채광(2026-12-08): 그림자 방향·길이, 불빛 자리(빛나는 물건 + 별 전구)
  const tod = useTod(todProp), light = lightingOf(tod), lit = litOf(tod);
  // 계절 이벤트(lib/seasonEvent) — 시간대가 바뀔 때마다 다시 본다(앱을 켜 둔 채 날짜가 넘어가도). seasonProp: 하네스용(null = 없음)
  const season = useMemo(() => (seasonProp !== undefined ? seasonProp : seasonIdOf()), [seasonProp, tod]);   // eslint-disable-line react-hooks/exhaustive-deps
  useTilt(ref, !!L.room && !reduce && active);
  const framed = placed.includes('frame') && view === 0;   // 액자·별 전구·똥·청소부·선물상자는 첫 방에만
  const frameRight = !!L.room && framed && look?.frameSide === 'r';
  const fairyOn = !!L.room && W > 0 && placed.includes('fairy') && view === 0;
  const fairy = useMemo(() => (fairyOn ? fairyPath(W, L.room) : null), [fairyOn, W, L.room]);
  const geo = useMemo(() => (L.room && W && H ? roomGeometry(W, H, L.room, frameRight) : null), [L.room, W, H, frameRight]);
  const whoOf = egg ? '알' : stage.name;   // 가구 그림 속 햄찌 색 = 지금 진화 단계(쓰는 햄찌가 아기면 그 아기의 단계)
  const userOf = (id) => ents.find((e) => pos[e.id]?.mode === 'use' && pos[e.id]?.act === id);
  const blocks = fill && W ? shown.map((id) => ({ id, ...objAt(id), hw: (DIM[id][0] * unit) / 2 })) : [];
  const eggCbRef = useRef(null);
  eggCbRef.current = onEgg;   // 이스터에그가 실제로 일어나면 부른다(도감 기록)
  // 몸짓 기분(2026-12-09): 메인 햄찌의 포만·애정·건강 + 시간대 + 창밖 비. 알·죽은 햄찌·손님은 몸짓을 하지 않는다
  const moodRef = useRef({}), posableRef = useRef(() => false);
  useEffect(() => {
    moodRef.current = { hunger: main?.hunger, love: main?.love, health: main?.health, tod, rain: bgId === 'bg_rain' };
    posableRef.current = (id) => { const e = ents.find((x) => x.id === id); return !!e && !e.guest && !(e.main && dead) && stIdx(e) > 0; };
  });
  const { pos, act, duo, exit, pose } = useWander({ ids, W, H: fill ? H : 0, L, active: active && !reduce, frozen: dead, hasHouse, hasWheel, blocks, music, spawn: spawnRef, eggCb: eggCbRef, mood: moodRef, posable: posableRef });

  // ── 똥 + 청소부 ──
  // 똥 상태는 저장값(poop) + 지금 시각으로 simulatePoop이 계산한다(생성·청소부 처리 모두 시간 규칙). 화면은 20초마다 시각만 갱신.
  // 청소부 그림은 연출일 뿐 — 실제로 치우는 속도는 처리량(6시간에 1개/마리) 규칙이 정한다. 청소부는 가장 오래된 똥 옆에서 쓸고 있다가 차례가 오면 사라진다.
  const hamsters = 1 + pets.length;   // 똥 계산 = 서버 hamsterCountOf와 같은 수(놀러 온 손님·놀러 간 메인과 무관 — 다르면 화면 똥 시각이 서버와 어긋나 치우기가 안 먹었다)
  const M = Math.max(0, cleaners | 0);
  const [tick, setTick] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    setTick(Date.now());
    const timer = setInterval(() => setTick(Date.now()), 20000);
    return () => clearInterval(timer);
  }, [active]);
  useEffect(() => { setTick(Date.now()); }, [poop]);   // 치운 직후 바로 반영
  const sim = useMemo(() => simulatePoop(poop, tick, hamsters, M), [poop, tick, hamsters, M]);
  // 똥 자리: 생성 시각으로 정해진 자리(poopSpot)가 물건·가구 밑이면(가려져서 못 치움) 다음 후보 자리로 — 역시 시각으로 정해져 기기마다 같다
  const lights = !L.room || !W ? [] : [
    ...shown.filter((id) => LIGHTS[id]).map((id) => { const q = objAt(id), h = DIM[id][1] * unit, d = LIGHTS[id]; return { x: q.cx, y: q.base - h + h * d.fy, r: d.R * unit, c: d.c, flick: !!d.flick }; }),
    ...(fairy ? fairy.bulbs.filter((_, i) => i % 2 === 0).map((b) => ({ x: b.x, y: b.y, r: 30, c: '255,225,150' })) : []),
  ];
  const blocksKey = blocks.map((b) => `${b.id}:${Math.round(b.cx)}:${Math.round(b.base)}`).join('|');
  const list = useMemo(() => {
    const k = L.sz / 56, pw = 24 * k;
    const under = (x, y) => blocks.some((b) => Math.abs(x + pw / 2 - b.cx) < b.hw + pw / 2 + 4 && y > b.base - (DIM[b.id]?.[1] ?? 40) * unit * 0.8 && y < b.base + 24);
    return sim.ts.map((t, i) => {
      let pick = null;
      for (let n = 0; n < 10 && !pick; n++) {
        const s = poopSpot(t, i + n * 977), x = 6 + s.fx * Math.max(0, W - 12 - pw), y = L.yMin + s.fy * (L.yMax - L.yMin);
        if (n === 9 || !under(x, y)) pick = { x, y };
      }
      return { id: `${t}-${i}`, t, dirty: tick - t >= DIRTY_MS, ...pick };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sim, tick, W, L, blocksKey, unit]);
  const dirtyN = list.filter((p) => p.dirty).length;
  const listRef = useRef(list);
  const ctx = useRef({});
  const [cls, setCls] = useState([]);                  // 청소부들 [{x,y,flip,mode,dur}]
  const clsRef = useRef([]);
  const clPause = useRef({});   // 청소부 i가 인사·파업으로 멈춰 있는 끝 시각(그동안 걸음 시작 보류)
  const canCare = !!care && !readOnly;
  useEffect(() => {                                    // 최신 값을 타이머 콜백들이 읽도록
    listRef.current = list; clsRef.current = cls;
    ctx.current = { W, L, reduce };
  });

  // 청소부 i: i번째로 오래된 똥이 있으면 그 옆에서 쓸고(차례가 오면 규칙대로 사라진다), 없으면 느긋하게 돌아다닌다. 최대 3마리까지 그린다.
  const shownCleaners = view === 0 ? Math.min(M, 3) : 0;
  useEffect(() => {
    if (!shownCleaners || !W || !active) return;
    let alive = true;
    const timers = new Set();
    const later = (fn, ms) => { const tm = setTimeout(() => { timers.delete(tm); if (alive) fn(); }, ms); timers.add(tm); };
    const Lc = ctx.current.L;
    // 똥 바로 옆(왼쪽, 자리가 없으면 오른쪽)에 선다 — 똥 위를 덮으면 손으로 치우는 탭을 가로막는다
    const spotOf = (p) => {
      const k = Lc.sz / 56, px = p.x, pw = 24 * k;
      const gap = Math.max(4, 22 - pw / 2 + 2);   // 똥의 44px 탭 영역 밖으로
      const left = px - Lc.sz - gap, x = left >= 0 ? left : Math.min(W - Lc.sz, px + pw + gap);
      return { x, y: p.y, face: x < px ? 1 : -1 };   // 똥 쪽을 보고 쓴다(빗자루가 똥 쪽)
    };
    const setOne = (i, f) => setCls((arr) => { const a = [...arr]; a[i] = f(a[i]); return a; });
    const go = (i, to, then) => {
      const wait = (clPause.current[i] ?? 0) - Date.now();   // 인사·파업 중이면 끝날 때까지 출발하지 않는다(멈춘 자리에서 다시 걷기 시작)
      if (wait > 0) { later(() => go(i, to, then), wait + 30); return; }
      const from = clsRef.current[i] ? hereOf(clsRef.current[i]) : to;
      const dist = Math.hypot(to.x - from.x, to.y - from.y);
      const dur = ctx.current.reduce || dist < 2 ? 0 : Math.max(0.8, dist / (Lc.speed * 1.1));
      setOne(i, (c) => ({ ...(c ?? {}), x: to.x, y: to.y, from: { x: from.x, y: from.y }, t0: Date.now(), flip: to.x === from.x ? (c?.flip ?? 1) : to.x > from.x ? 1 : -1, mode: dur ? 'walk' : 'idle', dur, dir: to.y < from.y - 6 && Math.abs(to.y - from.y) > Math.abs(to.x - from.x) * 0.25 ? 'b' : 'f' }));
      later(then, Math.max(300, dur * 1000));
    };
    const loop = (i) => {
      const target = [...listRef.current].sort((a, b) => a.t - b.t)[i];
      if (target) {
        const sp = spotOf(target);
        go(i, sp, () => {
          setOne(i, (c) => c && { ...c, mode: 'sweep', dur: 0, flip: sp.face });
          later(() => { setOne(i, (c) => c && { ...c, mode: 'idle' }); later(() => loop(i), rnd(1500, 3000)); }, 2500);
        });
      } else {
        // 똥이 없으면 돌아다니며 여기저기 쓴다(걸을 때도 빗자루를 좌우로) — 멈추면 제자리에서 잠깐 쓸고 다시 걷는다
        go(i, { x: rnd(0, W - Lc.sz), y: rnd(Lc.yMin, Lc.yMax) }, () => { setOne(i, (c) => c && { ...c, mode: 'sweep', dur: 0 }); later(() => { setOne(i, (c) => c && { ...c, mode: 'idle' }); later(() => loop(i), rnd(600, 1400)); }, rnd(1600, 2600)); });
      }
    };
    for (let i = 0; i < shownCleaners; i++) {
      later(() => { setOne(i, (c) => c ?? { x: W - Lc.sz * (1.6 + i * 0.9), y: Lc.yMax - i * 6, flip: -1, mode: 'idle', dur: 0 }); later(() => loop(i), 600 + i * 400); }, 300);
    }
    return () => { alive = false; timers.forEach(clearTimeout); };
  }, [shownCleaners, W, H, active]);

  useEffect(() => {
    const el = ref.current; if (!el) return;
    const apply = (w, h) => { const W2 = Math.round(w), H2 = Math.round(h); if (W2 > 0 && H2 > 0) setSize((s) => (s.W === W2 && s.H === H2 ? s : { W: W2, H: H2 })); };   // 0·NaN(숨김/전환 중 잘못 온 값)은 버리고 마지막 정상 크기를 유지
    apply(el.clientWidth, el.clientHeight);
    const ro = new ResizeObserver(([e]) => apply(e.contentRect.width, e.contentRect.height));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => { if (!bubble) return; const t = setTimeout(() => setBubble(null), 2800); return () => clearTimeout(t); }, [bubble]);

  useEffect(() => { if (!fb) return; const t = setTimeout(() => setFb(null), 1400); return () => clearTimeout(t); }, [fb]);
  // 햄찌 탭 = 메인화면 고양이와 같은 말풍선(랜덤 문구 + 고양이 사진). 좌표는 건드리지 않는다. 돌봄은 아래 버튼 줄.
  const tapsRef = useRef({});
  const tap = (ent) => {
    if (ent.main && canCare && !dead && pos.main?.mode === 'wheel') { setBubble({ id: ent.id, text: '쳇바퀴 타는 중!' }); return; }
    if (dead && ent.main) { setBubble({ id: ent.id, text: '떠났어요…' }); return; }
    if (ent.main && downRef.current) { downRef.current = false; onEscMoodEnd?.(); pose('main', 'yawn', { ms: 2600, force: true, onArrive: () => setBubble({ id: 'main', text: '으으…' }) }); return; }   // 방탈출 시간 종료로 엎어진 햄찌: 누르면 일어남
    if (Date.now() - fiveAt.current < 700) return;   // 하이파이브 직후의 탭은 삼킨다
    const pp = pos[ent.id];
    if (L.room && pp?.mode === 'pose' && pp.act === 'sleep') {   // 이스터에그 '잠꼬대': 잠든 햄찌를 톡
      const prev = bubble?.id === ent.id ? bubble.text : null, pool = SLEEP_TALK.filter((t) => t !== prev);
      setBubble({ id: ent.id, text: pool[Math.floor(Math.random() * pool.length)] });
      eggCbRef.current?.('sleeptalk');
      return;
    }
    // 2026-12-08 사용자 요청: 내 햄찌(메인·아기)를 누르면 아무것도 안 뜬다. 상대 햄찌(내 방의 손님 / 상대 방의 주인)를 누르면 같이 놀기 메뉴.
    const partnerHam = visiting ? ent.main : ent.guest;
    if (!partnerHam) {   // 내 햄찌: 한 번 누르면 아무 반응 없음(사용자 요청). 빠르게 3번 = 삐짐(이스터에그)
      const now = Date.now(), r = tapsRef.current[ent.id], n = r && now - r.t < 700 ? r.n + 1 : 1;
      tapsRef.current[ent.id] = n >= 3 ? null : { n, t: now };
      if (n >= 3 && L.room && eggable(ent)) pose(ent.id, 'pout', { ms: 2800, flipAway: true, force: true });
      return;
    }
    if (canDuo) { setDuoOpen(true); setBubble(null); return; }
    if (visiting && !guest) setBubble({ id: ent.id, text: '내 햄찌를 보내면 같이 놀 수 있어요 🐹' });
  };
  // 같이 놀기(손님 햄찌 ↔ 이 방 주인 햄찌) — 연출은 useWander, 코인(하루 첫 번)은 부모(onPlay)
  const [duoOpen, setDuoOpen] = useState(false);
  const canDuo = !!guest && !mainAway && !dead && !egg && W > 0 && !!pos.main && !!pos.guest && !reduce;
  // 섹수하기(2026-12-08 개편): 언제나 누른 사람의 홈피·그 사람의 침대에서. 상대 햄찌가 놀러 와 있지 않으면 화면에서만 불러온다(breed.onCall, 상대 데이터 무변경).
  // 상대 홈피에서 누르면 내 홈피로 데려가서 시작(breed.onGoHome → auto). 흐름: 3·2·1 → 3초 흔들기(횟수 = 기존 흔들기 감지기) → 판정(서버 트랜잭션, 흔든 횟수로 +0~5%p) → 이불 3초 → 결과
  const [love, setLove] = useState(false);
  const [lovePh, setLovePh] = useState(null);       // null · {k:'count', n} · {k:'shake', n}
  const loveBusy = useRef(false);
  const lovePending = useRef(false);                // 상대 햄찌를 불렀고, 도착하면 시작
  const bedHere = placed.includes('bed') && !!pos.main;
  const pName = breed?.partnerName ?? '상대';
  const runLove = (shakes) => {
    const tx = breed.onTry(shakes).catch((e) => { console.error('섹수하기 오류:', e); return { ok: false, error: 'net' }; });
    let shown = false;
    const reveal = async () => {
      if (shown) return; shown = true; setLove(false);
      const r = await tx;
      loveBusy.current = false;
      setTimeout(() => breed.onEnd?.(), 2500);       // 불러온 상대 햄찌는 결과 뒤 돌아간다
      if (!r.ok) { setNotice(r.error === 'done' ? '오늘은 이미 했어요. 내일 또 해요 💞' : r.error === 'full' ? '아기가 가득 찼어요 (최대 10마리)' : '잠시 후 다시 해 주세요'); return; }
      breed.onResult(r);
      setNotice(r.success ? `햄찌가 총 ${r.shakes}번 박았어요! 🍼 아기가 생겼어요!` : `햄찌가 총 ${r.shakes}번 박았어요! 이번엔 아기가 안 생겼어요… 다음엔 ${Math.round(r.nextChance * 100)}% 💞`);
    };
    const d = duo('love', { onIn: () => setLove(true), onDone: reveal });
    if (!d.ok) { reveal(); return; }
    setTimeout(reveal, 14000);   // 연출이 끊겨도(다른 물건을 눌러 목표가 바뀜 등) 결과는 꼭 보여 준다
    setNotice('💞 침대로 가요…');
  };
  const startShake = () => {
    setLovePh({ k: 'count', n: 3 });
    setTimeout(() => setLovePh({ k: 'count', n: 2 }), 1000);
    setTimeout(() => setLovePh({ k: 'count', n: 1 }), 2000);
    setTimeout(() => {
      let c = 0;
      setLovePh({ k: 'shake', n: 0 });
      setShakeQuiet(true);                            // 3초 동안은 화면 전체 흔들기 효과(눈·꽃잎) 대신 하트만
      const off = onShake(() => { c += 1; setLovePh({ k: 'shake', n: c }); });
      setTimeout(() => { off(); setShakeQuiet(false); setLovePh(null); runLove(c); }, 3000);
    }, 3000);
  };
  const playLove = () => {
    setDuoOpen(false); setBedMenu(false);
    if (!breed || loveBusy.current) return;
    primeShake();                                     // iOS 동작 센서 허용은 이 터치 안에서만 물을 수 있다
    if (breed.tried) { setNotice('오늘은 이미 했어요. 내일 또 해요 💞'); return; }
    if (breed.full) { setNotice('아기가 가득 찼어요 (최대 10마리)'); return; }
    if (visiting) {                                   // 상대 방 → 내 홈피로 데려가서
      if (!breed.canCall) { setNotice(`${pName} 햄찌가 지금은 못 와요`); return; }
      breed.onGoHome?.(); return;
    }
    if (mainAway) { setNotice(`내 햄찌가 ${pName}네 놀러 가 있어요. 먼저 데려와 주세요`); return; }
    if (!placed.includes('bed')) { setNotice('섹수하기를 하려면 침대를 구입해 주세요 🛏️'); return; }
    if (!bedHere) { setNotice('잠시 후 다시 해 주세요'); return; }
    loveBusy.current = true;
    if (guest && pos.guest) { startShake(); return; }
    if (!breed.canCall) { loveBusy.current = false; setNotice(`${pName} 햄찌가 지금은 못 와요 (알이거나 아파요)`); return; }
    lovePending.current = true; breed.onCall?.();
    setNotice(`💞 ${pName} 햄찌를 불렀어요!`);
  };
  // 불러온 상대 햄찌가 방에 나타나면 시작 / 상대 홈피에서 눌러 넘어왔으면(auto) 바로 부르기
  useEffect(() => {
    if (lovePending.current && guest && pos.guest && W > 0) { lovePending.current = false; setTimeout(startShake, 600); }
  }, [guest, !!pos.guest, W]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!breed?.auto || visiting || W === 0 || !pos.main) return;
    breed.onAutoDone?.();
    if (breed.tried || breed.full || loveBusy.current) return;
    if (!placed.includes('bed')) { setNotice('섹수하기를 하려면 침대를 구입해 주세요 🛏️'); breed.onEnd?.(); return; }
    loveBusy.current = true;
    if (guest && pos.guest) setTimeout(startShake, 600); else lovePending.current = true;
  }, [breed?.auto, visiting, W, !!pos.main]);   // eslint-disable-line react-hooks/exhaustive-deps
  // 침대 탭 메뉴(내 방): 💤 자러 가기 / 💞 상대 햄찌 불러서 섹수하기
  const [bedMenu, setBedMenu] = useState(false);
  useEffect(() => { if (!bedMenu) return undefined; const t = setTimeout(() => setBedMenu(false), 9000); return () => clearTimeout(t); }, [bedMenu]);
  const playDuo = (d) => {
    if (d.k === 'love') { playLove(); return; }
    setDuoOpen(false);
    const r = duo(d.k);
    if (!r.ok) { setNotice('지금은 못 놀아요 😢'); return; }
    setNotice(`${d.emoji} ${d.label}!`);
    onPlay?.(d.k);
  };
  useEffect(() => { if (!duoOpen) return undefined; const t = setTimeout(() => setDuoOpen(false), 9000); return () => clearTimeout(t); }, [duoOpen]);
  // 오브젝트 탭 = 가장 가까운 햄찌 하나가 걸어가서 동작(햄찌 탭 = 말풍선과 별개). 구경 모드·사망 시에는 아무 일도 없다.
  const canObj = !readOnly && !visiting && !dead && W > 0;
  const objTap = (objId, force = false) => {
    if (!canObj) return;
    if (canCare) care.onActive?.();   // 내 미니룸에서 뭐라도 한 날 = 연속 방문 인정
    if (objId === 'bed' && breed && !force && !mainAway) { setBedMenu(true); setDuoOpen(false); return; }
    setBedMenu(false);
    if (objId === 'family_frame' && onFamily) { act(objId); onFamily(); return; }   // 가족 액자(2026-12-08): 가계도 창
    if (objId === 'arcade' && onArcade) { act(objId); onArcade(); return; }   // 오락실(2026-12-08): 햄찌가 오락기로 가고, 게임 화면이 열린다
    const r = act(objId);
    if (r.ok) { setBubble(null); busyTaps.current = {}; return; }
    if ((r.reason === 'busy' || r.reason === 'already') && r.by && busyTap(objId, r.by)) return;
    if (r.reason === 'busy' && r.by) setBubble({ id: r.by, text: '쳇바퀴 타는 중!' });
  };
  // 이스터에그: 쳇바퀴를 타는 햄찌를 계속 톡톡(4번) = 지쳐서 뻗음 · 집에 들어가 있는 햄찌가 있을 때 집을 톡톡톡 = "누구세요~?"
  const busyTaps = useRef({});
  const busyTap = (objId, by) => {
    const need = objId === 'wheel' ? 4 : objId === 'house' ? 3 : 0, p = pos[by];
    if (!need || !L.room || !p || !(p.mode === 'use' || p.mode === 'wheel') || (p.act && p.act !== objId)) return false;
    const now = Date.now(), b = busyTaps.current[objId], n = b && b.by === by && now - b.t < 1500 ? b.n + 1 : 1;
    busyTaps.current[objId] = n >= need ? null : { n, t: now, by };
    if (n < need) return false;
    setBubble(null);
    if (objId === 'house') return pose(by, 'knock', { pull: true, force: true, ms: 2600 });
    return pose(by, 'tired', { pull: true, force: true, ms: 3800, mul: 0.6, to: { x: p.x, y: Math.min(L.yMax, p.y + L.sz * 0.7) } });   // 쳇바퀴에서 비틀비틀 내려와 앞에서 뻗는다
  };
  // ── 두 번째 방: 문(2026-12-08) ── 잠겨 있으면 자물쇠가 덜컹, ???(황금열쇠)가 있으면 철컥 열고(1회 소모) 들어간다. 열린 뒤엔 문으로 두 방을 오간다.
  const doorBox = geo ? (() => { const { door: d, cy, M: mid, s } = geo, base = (x) => (cy + (mid - x) * s) * PX; return { left: d.x0 * PX, right: d.x1 * PX, top: base(d.x1) - d.h * PX, bottom: base(d.x0), cx: ((d.x0 + d.x1) / 2) * PX }; })() : null;
  const doorSpot = doorBox ? { x: doorBox.cx - L.sz / 2, y: L.yMin } : null;
  // 농장 문(2026-12-09): 오른쪽 벽 맨 끝. 첫 방에만
  const farmBox = geo?.farm && view === 0 ? (() => { const { farm: f, cy, M: mid, s } = geo; return { left: (mid + f.u0) * PX, right: (mid + f.u1) * PX, top: (cy + f.u0 * s - f.h) * PX, bottom: (cy + f.u1 * s) * PX, cx: (mid + (f.u0 + f.u1) / 2) * PX }; })() : null;
  const farmTap = () => {
    if (editing || doorBusy.current || !farmBox) return;
    if (visiting || readOnly || !onFarm) { setNotice('🌾 농장은 내 홈피에서만 갈 수 있어요'); return; }
    doorBusy.current = true;
    const spot = { x: farmBox.cx - L.sz / 2, y: L.yMin };
    const walker = ['main', ...ids].find((id) => pos[id] && !pos[id].hidden && (id !== 'main' || (!dead && !egg)) && (hroom[id] ?? 0) === view);
    let done = false;
    const go = () => { if (done) return; done = true; doorBusy.current = false; onFarm(); };
    setNotice('🌱 농장으로 가요!');
    if (walker && !reduce && exit(walker, spot, go)) setTimeout(go, 4500);   // 걷다가 끊겨도 4.5초 안에는 열린다
    else setTimeout(go, 250);
  };
  // 지하 주방 구멍(2026-12-09, 농장 3단계): 첫 방 바닥 왼쪽 앞. 누르면 햄찌가 걸어가 계단으로 쏙 내려가고 주방이 열린다. 꾸미기 중엔 안 된다
  const holeBox = L.room && W > 0 && view === 0 ? (() => { const w = Math.round(L.sz * 1.15), h = Math.round(w * 0.46), cx = Math.round(W * 0.13), cy = Math.round(L.yMax - h * 0.3); return { w, h, cx, cy }; })() : null;
  const holeTap = () => {
    if (editing || doorBusy.current || !holeBox) return;
    if (visiting || readOnly || !onKitchen) { setNotice('🍳 지하 주방은 내 홈피에서만 갈 수 있어요'); return; }
    doorBusy.current = true;
    const spot = { x: holeBox.cx - L.sz / 2, y: holeBox.cy + holeBox.h * 0.15 };
    const walker = ['main', ...ids].find((id) => pos[id] && !pos[id].hidden && (id !== 'main' || (!dead && !egg)) && (hroom[id] ?? 0) === view);
    let done = false;
    const go = () => { if (done) return; done = true; doorBusy.current = false; onKitchen(); };
    setNotice('🍳 지하 주방으로 내려가요!');
    if (walker && !reduce && exit(walker, spot, go, { sink: true })) setTimeout(go, 9500);   // 방 끝에서 걸어와도 내려갈 시간
    else setTimeout(go, 250);
  };
  // 방탈출 문(2026-12-15 4차): 평소엔 없다. 밤(20~6시)에만 첫 방 가구 하나가 덜컹거리고, 누르면 가구가 옆으로 밀리며 뒤에 숨은 낡은 문이 드러난다.
  // 아침이 되면 다시 닫힌다. 숨는 가구는 키 큰 것부터(ESC_HIDE 순서), 하나도 없으면 문도 없다.
  const escHide = L.room && W > 0 && view === 0 && tod === 'night' && !visiting && !readOnly && onEscape && !dead ? (ESC_HIDE.find((id) => shown.includes(id)) ?? null) : null;
  const [escOpenDoor, setEscOpenDoor] = useState(false);
  useEffect(() => { if (!escHide || editing) setEscOpenDoor(false); }, [escHide, editing]);
  const escBox = escHide ? (() => { const { cx, base } = objAt(escHide), fw = DIM[escHide][0] * unit; const w = Math.round(L.sz * 0.72), h = Math.round(L.sz * 1.18); return { w, h, cx: Math.round(cx), base: Math.round(base), s: L.room.s ?? 0.5, slide: Math.round((cx > W / 2 ? -1 : 1) * Math.max(fw * 0.8, w + 12)) }; })() : null;
  const escTap = () => {
    if (editing || doorBusy.current || !escBox) return;
    if (visiting || readOnly || !onEscape) return;
    doorBusy.current = true;
    const spot = { x: escBox.slide < 0 ? escBox.cx + escBox.w * 0.5 - L.sz * 0.2 : escBox.cx - escBox.w * 0.5 - L.sz * 0.8, y: escBox.base - 2 };   // 가구가 밀려난 반대쪽에서 문으로
    const walker = ['main', ...ids].find((id) => pos[id] && !pos[id].hidden && (id !== 'main' || (!dead && !egg)) && (hroom[id] ?? 0) === view);
    let done = false;
    const go = () => { if (done) return; done = true; doorBusy.current = false; setEscOpenDoor(false); onEscape(); };
    if (walker && !reduce && exit(walker, spot, go)) setTimeout(go, 4500);
    else setTimeout(go, 250);
  };
  // 벽 금(2026-12-19): 낮이든 밤이든 첫 방 벽 밑동에 금이 가 있다(밤엔 금 사이로 붉은 빛이 옅게). 누르면 금이 번지며 쥐구멍만 한 구멍이 나고,
  // 구멍을 누르면 햄찌가 걸어가 쏙 들어가 방탈출이 열린다. 자리는 벽 위 후보 중 물건·문·창·액자에 (거의) 안 가리는 첫 곳(다 가리면 덜 가리는 곳).
  const crack = L.room && W > 0 && view === 0 && !visiting && !readOnly && onEscape && !dead ? (() => {
    const { cy, s } = L.room, hw = Math.round(L.sz * 0.27), hh = Math.round(L.sz * 0.34);
    const yb = (x) => cy + Math.abs(x - W / 2) * s;
    const blocks = shown.map((id) => { const w = DIM[id][0] * unit, h = DIM[id][1] * unit, { cx, base } = objAt(id); return [cx - w / 2, base - h, cx + w / 2, base]; });
    if (doorBox) blocks.push([doorBox.left, doorBox.top, doorBox.right, doorBox.bottom]);
    if (farmBox) blocks.push([farmBox.left, farmBox.top - 16, farmBox.right, farmBox.bottom]);
    if (geo) { const { win, M, cy: gcy, s: gs } = geo; const x0 = (M + win.u0) * PX, x1 = (M + win.u1) * PX; blocks.push([x0, 0, x1, (gcy + win.u0 * gs - win.h0) * PX]); }
    if (framed) blocks.push(frameRight ? [W * 0.6, 0, W * 0.83, H] : [W * 0.03, 0, W * 0.36, H]);
    if (holeBox) blocks.push([holeBox.cx - holeBox.w, holeBox.cy - holeBox.h, holeBox.cx + holeBox.w, holeBox.cy + holeBox.h]);
    const over = (x) => { const r = [x - hw - 6, yb(x) - hh * 1.05, x + hw + 6, yb(x) + 4]; return blocks.reduce((a, b) => a + Math.max(0, Math.min(r[2], b[2]) - Math.max(r[0], b[0])) * Math.max(0, Math.min(r[3], b[3]) - Math.max(r[1], b[1])), 0); };
    const xs = [0.29, 0.22, 0.34, 0.15, 0.07, 0.7, 0.77, 0.84, 0.91].map((k) => Math.round(W * k));
    const ok = (2 * hw + 12) * (hh * 1.05 + 4) * 0.1, x = xs.find((v) => over(v) <= ok) ?? xs.reduce((b, v) => (over(v) < over(b) ? v : b), xs[0]);
    return { x, yb: Math.round(yb(x)), hw, hh, s, side: x < W / 2 ? 'l' : 'r' };
  })() : null;
  const [crackOpen, setCrackOpen] = useState(0);   // 0 금 · 1 부서지는 중 · 2 구멍
  useEffect(() => { if (!crack || editing) setCrackOpen(0); }, [!!crack, editing]);   // eslint-disable-line react-hooks/exhaustive-deps -- 있고 없음만
  useEffect(() => {
    if (crackOpen === 1) { const t = setTimeout(() => setCrackOpen(2), reduce ? 50 : 650); return () => clearTimeout(t); }
    if (crackOpen === 2) { const t = setTimeout(() => { if (!doorBusy.current) setCrackOpen(0); }, 20000); return () => clearTimeout(t); }
    return undefined;
  }, [crackOpen, reduce]);
  const crackTap = () => {
    if (editing || doorBusy.current || !crack) return;
    if (crackOpen === 0) { setCrackOpen(1); return; }
    if (crackOpen !== 2) return;
    doorBusy.current = true;
    const spot = { x: crack.x - L.sz / 2, y: crack.yb };
    const walker = ['main', ...ids].find((id) => pos[id] && !pos[id].hidden && (id !== 'main' || (!dead && !egg)) && (hroom[id] ?? 0) === view);
    let done = false;
    const go = () => { if (done) return; done = true; doorBusy.current = false; setCrackOpen(0); onEscape(); };
    if (walker && !reduce && exit(walker, spot, go)) setTimeout(go, 4500);
    else setTimeout(go, 250);
  };
  const [doorFx, setDoorFx] = useState(null);       // { k: 'lock' | 'key', n }
  useEffect(() => { if (!doorFx) return undefined; const t = setTimeout(() => setDoorFx(null), 1500); return () => clearTimeout(t); }, [doorFx]);
  const [slide, setSlide] = useState(null);          // { ph: 'out' | 'in', dir }
  const doorBusy = useRef(false);
  const goThrough = (to) => {
    if (doorBusy.current) return;
    doorBusy.current = true;
    const dir = to > view ? 1 : -1;
    const pref = visiting ? ['guest', 'main'] : ['main', 'guest'];   // 내 햄찌가 앞장서서 문으로 걸어간다
    const walker = [...pref, ...ids].find((id) => ids.includes(id) && pos[id] && !pos[id].hidden && (id !== 'main' || (!dead && !egg)));
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      setSlide(reduce ? null : { ph: 'out', dir });
      setTimeout(() => {
        if (walker && doorSpot) { spawnRef.current[walker] = doorSpot; setHroom((h) => ({ ...h, [walker]: to })); }
        setViewRoom(to);
        setSlide(reduce ? null : { ph: 'in', dir });
        setTimeout(() => { setSlide(null); doorBusy.current = false; }, 340);
      }, reduce ? 0 : 290);
    };
    if (walker && doorSpot && !reduce && exit(walker, doorSpot, finish)) setTimeout(finish, 7000);   // 걷다가 끊겨도 7초 안에는 넘어간다
    else finish();
  };
  const doorTap = () => {
    if (editing || doorBusy.current || !doorBox) return;
    if (room2) { goThrough(view === 0 ? 1 : 0); return; }
    if (!visiting && !readOnly && onUnlock && owned.includes(KEY_ID)) {
      doorBusy.current = true;
      setDoorFx({ k: 'key', n: Date.now() });
      Promise.resolve().then(onUnlock).catch((e) => { console.error('문 열기 오류:', e); return { ok: false }; }).then((r) => {
        setTimeout(() => {
          doorBusy.current = false;
          if (!r?.ok) { setNotice('문이 안 열렸어요. 잠시 후 다시 눌러 주세요'); return; }
          setNotice('철컥! 🗝️ 새 방이 열렸어요!');
          goThrough(1);
        }, 1350);
      });
      return;
    }
    setDoorFx({ k: 'lock', n: Date.now() });
    setNotice('🔒 잠겨 있어요...');
  };
  // 햄찌가 가끔 혼자 옆방으로 넘어가고, 옆방 햄찌가 문으로 들어온다(보이는 햄찌가 가구를 쓰는 중이면 미룬다 — 넘어갈 때 다들 다시 서기 때문)
  const crossRef = useRef(null);
  useEffect(() => {
    crossRef.current = () => {
      if (doorBusy.current || love || duoOpen || !doorSpot || editing) return;
      if (ids.some((id) => pos[id] && pos[id].mode !== 'idle' && pos[id].mode !== 'walk')) return;
      const cand = allEnts.filter((e) => !e.guest && !(e.main && (guest || dead || egg)));
      if (!cand.length) return;
      const e = cand[Math.floor(Math.random() * cand.length)];
      if ((hroom[e.id] ?? 0) === view) {
        const p = pos[e.id];
        if (!p || p.hidden) return;
        exit(e.id, doorSpot, () => setHroom((h) => ({ ...h, [e.id]: view === 0 ? 1 : 0 })));
      } else { spawnRef.current[e.id] = doorSpot; setHroom((h) => ({ ...h, [e.id]: view })); }
    };
  });
  useEffect(() => {
    if (!room2 || !active || reduce) return undefined;
    const t = setInterval(() => { if (Math.random() < 0.16) crossRef.current?.(); }, 9000);
    return () => clearInterval(t);
  }, [room2, active, reduce]);
  const moveRoom = () => {
    if (!sel || sel === 'frame') return;
    const res = onArrange(sel, { r: view === 0 ? 1 : 0 });
    if (res?.ok) { setSel(null); setEditMsg(view === 0 ? '옆방으로 옮겼어요 — 꾸미기를 끝내고 문을 눌러 가 보세요' : '첫 방으로 옮겼어요'); }
    else setEditMsg(res?.error === 'full' ? '그 방이 꽉 찼어요' : '옮길 수 없어요');
  };
  const canEdit = gridOn && !!onArrange && !!care && !readOnly && !visiting;
  const editTap = (objId) => { if (!(objId in cellOf)) return; setSel((v) => (v === objId ? null : objId)); setEditMsg(null); };
  const moveTo = (c) => {
    if (!sel) { setEditMsg('먼저 옮길 물건을 눌러 주세요'); return; }
    if (sel === 'frame') { setEditMsg('액자는 벽에만 걸려요 — 아래 버튼으로 벽을 바꿔요'); return; }
    const res = onArrange(sel, { c });
    setEditMsg(res?.ok ? null : '거기엔 놓을 수 없어요');
  };
  // 방향이 티 나는 가구(집·쳇바퀴·침대·소파·욕조…)는 4방향으로 돌리고, 어느 쪽에서 봐도 같은 물건은 예전처럼 좌우 뒤집기
  const selDir = sel && sel !== 'frame' && hasDir(skinOf(look, sel)) ? (dirOf(look?.pos, sel) ?? baseDir(skinOf(look, sel), !!flipOf(look?.pos, sel))) : null;
  const flipSel = () => {
    if (sel === 'frame') { onFrameSide?.(look?.frameSide === 'r' ? 'l' : 'r'); return; }   // 액자는 뒤집기 대신 거는 벽 바꾸기
    if (!sel) return;
    if (selDir !== null) { const d = (selDir + 1) % 4; const res = onArrange(sel, { d, f: 0 }); setEditMsg(res?.ok === false ? '돌릴 수 없어요' : `${itemOf(sel)?.name ?? ''} — ${DIR_NAMES[d]}`); return; }
    onArrange(sel, { f: flipOf(look?.pos, sel) ? 0 : 1 });
  };
  const objProps = (objId) => (editing ? { 'aria-label': `${itemOf(objId)?.name ?? objId} 고르기`, role: 'button', 'data-obj': objId, onClick: (e) => { e.stopPropagation(); editTap(objId); }, style: { cursor: 'pointer', WebkitTapHighlightColor: 'transparent' } } : canObj ? { 'aria-hidden': 'true', 'data-obj': objId, onClick: () => objTap(objId), style: { cursor: 'pointer', WebkitTapHighlightColor: 'transparent', userSelect: 'none', WebkitUserSelect: 'none', WebkitTouchCallout: 'none' } } : { 'aria-hidden': 'true' });
  const doCare = (a) => {
    if (!canCare) return;
    care.onAction(a);   // 보상·하루 한도는 공용 handleAction 한 곳 — 여기는 연출만
    setHappy((n) => n + 1);
    const text = { interact: '기분 좋아요! 💗', feed: '냠냠! 🍚', snack: '맛있다! 🍪' }[a];
    setFb({ text, key: happy + 1 }); setBubble({ id: 'main', text });
  };
  // ── 이스터에그 10개(2026-12-08, 앱 안에 설명·힌트 없음 — 쓰다 보면 발견) ──
  // 1 내 햄찌 3번 연속 탭 = 삐짐 · 2 꾹 누르기 = 철퍼덕 · 3 똥 4개+ = 코 막고 부채질 · 4 창문 = 창밖 구경 · 5 액자 = 삐뚤 → 햄찌가 바로 세움
  // 6 코인 0 = 빈 지갑 털며 눈물 · 7 두 햄찌가 가까우면 가끔 하트 · 8 BGM 중 고개 까딱 · 9 밤 12시~5시 접속 = 하품 + "안 자?" · 10 청소부 5번 연속 탭 = 파업
  // 전부 화면 연출이라 저장·코인과 무관(돌봄 수치·한도 그대로).
  const eggable = (e) => !!e && stIdx(e) > 0 && !(dead && e.main);
  const free = (e) => { const p = pos[e.id]; return eggable(e) && p && !p.hidden && !['duo', 'use', 'wheel', 'egg'].includes(p.mode); };
  const nearestTo = (tx, ty) => ents.filter(free).map((e) => { const h = hereOf(pos[e.id]); return { e, d: Math.hypot(h.x + L.sz / 2 - tx, h.y - ty) }; }).sort((a, b) => a.d - b.d)[0]?.e ?? null;
  const winBox = useMemo(() => {
    if (!geo || !L.room) return null;
    const q = windowQuad(geo), xs = [q.top0[0], q.top1[0], q.bot0[0], q.bot1[0]], ys = [q.top0[1], q.top1[1], q.bot0[1], q.bot1[1]];
    return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys), cx: (Math.min(...xs) + Math.max(...xs)) / 2, baseY: (q.base0[1] + q.base1[1]) / 2 };
  }, [geo, L.room]);
  const windowTap = () => {
    if (editing || !winBox) return;
    const e = nearestTo(winBox.cx, winBox.baseY);
    if (e) pose(e.id, 'window', { to: { x: winBox.cx - L.sz / 2 + rnd(-12, 12), y: Math.max(L.yMin, winBox.baseY + 8) }, dir: 'b', ms: 4500, mul: 1.8 });
  };
  const [frameTilt, setFrameTilt] = useState(0);
  const frameTap = (f) => {
    if (editing || frameTilt) return;
    setFrameTilt(Math.random() < 0.5 ? -5 : 5);
    let fixed = false;
    const fix = () => { if (!fixed) { fixed = true; setFrameTilt(0); } };
    setTimeout(fix, 9000);   // 햄찌가 도중에 다른 일을 시작해도 결국 바로 선다
    const e = nearestTo(f.cx, f.yb);
    if (!e || !pose(e.id, 'fix', { to: { x: f.cx - L.sz / 2, y: Math.max(L.yMin, f.yb + 8) }, dir: 'b', ms: 1400, onDone: fix })) setTimeout(fix, 2500);
  };
  const [strike, setStrike] = useState(null);
  useEffect(() => { if (!strike) return undefined; const t = setTimeout(() => setStrike(null), 7000); return () => clearTimeout(t); }, [strike]);
  const clTaps = useRef({});
  const cleanerTap = (i) => {
    if (strike?.id === i) return;
    const now = Date.now(), r = clTaps.current[i], n = r && now - r.t < 900 ? r.n + 1 : 1;
    clTaps.current[i] = n >= 5 ? null : { n, t: now };
    setBubble(null);
    const at = hereOf(clsRef.current[i]);
    clPause.current[i] = now + (n >= 5 && L.room ? 7000 : 2200);
    if (clsRef.current[i]) setCls((arr) => { const a = [...arr]; if (a[i]) a[i] = { ...a[i], ...at, mode: 'idle', dur: 0 }; return a; });   // 실제 상태도 그 자리로(인사가 끝난 뒤 목적지로 튀지 않게)
    // ↑ 걷던 중이면 지금 보이는 자리에 세운다 — 예전엔 목적지 좌표에 dur 0을 줘서 목적지로 순간이동했다(청소부 순간이동 버그)
    if (n >= 5 && L.room) { setGreet(null); setStrike({ id: i, k: now, at }); eggCbRef.current?.('strike'); return; }
    setGreet({ id: i, k: now, at });
  };
  const [hearts, setHearts] = useState([]);
  const addHeart = (x, y) => { const k = Date.now() + Math.random(); setHearts((h) => [...h.slice(-3), { k, x, y }]); setTimeout(() => setHearts((h) => h.filter((v) => v.k !== k)), 1700); };
  const myCoins = canCare && care?.data ? coinsOf(care.data) : null;
  const eggCtx = useRef({});
  useEffect(() => { eggCtx.current = { ents, pos, n: list.length, coins: myCoins, view, sz: L.sz, eggable }; });
  useEffect(() => {   // 3·6·7: 몇 초마다 한 번 둘러본다
    if (!active || reduce || !L.room || !W) return undefined;
    let lastBroke = 0;
    const tm = setInterval(() => {
      const c = eggCtx.current, now = Date.now();
      const idle = c.ents.filter((e) => c.eggable(e) && c.pos[e.id]?.mode === 'idle' && !c.pos[e.id].hidden);
      const pick = (a) => a[Math.floor(Math.random() * a.length)];
      if (c.coins === 0 && now - lastBroke > 25000) {   // 6. 빈털터리
        const m = idle.find((e) => e.main);
        if (m && pose(m.id, 'broke', { ms: 3600 })) { lastBroke = now; return; }
      }
      if (c.view === 0 && c.n > 3 && idle.length && Math.random() < 0.25) {   // 3. 똥이 3개 넘게 = 코 막고 부채질 · 5개 이상이면 반쯤은 뒤돌아 휘파람(똥 부자, 모른 척)
        if (c.n >= 5 && Math.random() < 0.5) pose(pick(idle).id, 'ignore', { ms: 3400, flipAway: true });
        else pose(pick(idle).id, 'stink', { ms: 3200 });
        return;
      }
      if (idle.length >= 2 && Math.random() < 0.1) {   // 7. 가끔 한 마리가 다른 햄찌 곁으로 쪼르르 → 하트
        const A = pick(idle), Bh = pick(idle.filter((e) => e.id !== A.id)), pb = hereOf(c.pos[Bh.id], now), side = pb.x > c.sz * 1.2 ? -1 : 1;
        const to = { x: pb.x + side * c.sz * 0.85, y: pb.y + 2 };
        if (pose(A.id, 'snug', { to, face: -side, ms: 2200, onArrive: () => addHeart(pb.x + side * c.sz * 0.42 + c.sz / 2, pb.y - c.sz * 0.95) })) return;
      }
      const vis = c.ents.filter((e) => { const p = c.pos[e.id]; return p && !p.hidden && !['duo', 'use', 'wheel'].includes(p.mode); });
      for (let i = 0; i < vis.length; i++) for (let j = i + 1; j < vis.length; j++) {   // 7. 둘이 가까우면 가끔 하트
        const a = hereOf(c.pos[vis[i].id], now), b = hereOf(c.pos[vis[j].id], now);
        if (Math.hypot(a.x - b.x, (a.y - b.y) * 1.6) < c.sz * 1.7 && Math.random() < 0.6) {
          addHeart((a.x + b.x) / 2 + c.sz / 2, Math.min(a.y, b.y) - c.sz * 0.95);
          return;
        }
      }
    }, 3000);
    return () => clearInterval(tm);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, reduce, L.room, W]);
  const mainHere = !!pos.main;
  // 방탈출 뒤: 시간 종료면 바닥에 엎어져 있다가(정한 시간 지나거나 누르면 일어남), 탈출 성공이면 기지개 켜며 깨어난다
  const downRef = useRef(false);
  useEffect(() => {
    if (!escMood || !L.room || !W || !mainHere || dead) return undefined;
    const left = (escMood.until ?? 0) - Date.now();
    if (escMood.kind === 'down' && left <= 0) { onEscMoodEnd?.(); return undefined; }
    let tries = 0, end;
    const go = () => escMood.kind === 'down'
      ? pose('main', 'flop', { ms: left, force: true, pull: true, to: { x: W / 2 - L.sz / 2, y: (L.yMin + L.yMax) / 2 }, onArrive: () => { downRef.current = true; } })
      : pose('main', 'yawn', { ms: 3600, force: true, pull: true, onArrive: () => setBubble({ id: 'main', text: '…꿈이었나?' }) });
    const t = setInterval(() => { tries += 1; if (go() || tries >= 10) { clearInterval(t); if (escMood.kind === 'down') { downRef.current = true; end = setTimeout(() => { downRef.current = false; onEscMoodEnd?.(); }, left); } else onEscMoodEnd?.(); } }, 600);
    return () => { clearInterval(t); clearTimeout(end); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [escMood?.n, L.room, W, mainHere, dead]);
  const yawned = useRef(false);
  useEffect(() => {   // 9. 밤 12시~새벽 3시(KST)에 들어오면 하품하며 "안 자?" · 새벽 3~5시면 눈 비비며 하품(올빼미) (들어올 때 한 번)
    if (yawned.current || !L.room || !W || reduce || !mainHere || egg || dead) return undefined;
    const h = new Date(Date.now() + 9 * 3600e3).getUTCHours();
    if (h >= 5) { yawned.current = true; return undefined; }
    const owl = h >= 3;
    let tries = 0;   // 가구를 쓰는 중이면 잠깐 기다렸다 다시(최대 약 15초)
    const t = setInterval(() => { tries += 1; if (pose('main', owl ? 'owl' : 'yawn', { ms: 3400, force: true, pull: owl, onArrive: owl ? undefined : () => setBubble({ id: 'main', text: '안 자?' }) }) || tries >= 10) { yawned.current = true; clearInterval(t); } }, 1500);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [L.room, W, reduce, mainHere, egg, dead]);
  // 기념일 축하(이스터에그): 기념일(캘린더 100일·주년·기념일, 사귄 날 기준 100일 단위·같은 날짜)에 들어오면 다 같이 폴짝폴짝 + 색종이 (들어올 때 한 번)
  const partied = useRef(false);
  useEffect(() => {
    if (partied.current || !anniv || !L.room || !W || reduce || !mainHere || egg || dead) return undefined;
    let tries = 0;
    const t = setInterval(() => {
      tries += 1;
      if (tries < 3) return;   // 들어오자마자 하는 하품(밤)과 겹치지 않게 조금 뒤에
      const c = eggCtx.current;
      let ok = false, mainOk = false;
      c.ents.filter((e) => c.eggable(e)).forEach((e) => { if (pose(e.id, 'party', { ms: 4200, force: true, pull: true })) { ok = true; if (e.main) mainOk = true; } });
      if (mainOk) setBubble({ id: 'main', text: '오늘은 우리 기념일! 💝' });
      if (ok || tries >= 12) { partied.current = true; clearInterval(t); }
    }, 1800);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anniv, L.room, W, reduce, mainHere, egg, dead]);
  // 어지러워(이스터에그): 폰을 세게 흔들면(2초 안에 흔들기 4번) 햄찌들이 빙글빙글 돌고 볼주머니 해바라기씨가 후두둑. 섹수하기 흔들기 중엔 안 함
  useEffect(() => {
    if (!active || reduce || !L.room || !W) return undefined;
    let hits = [], last = 0;
    return onShake(() => {
      if (shakeQuiet()) return;
      const now = Date.now();
      hits = hits.filter((t) => now - t < 2000); hits.push(now);
      if (hits.length < 4 || now - last < 6000) return;
      last = now; hits = [];
      const c = eggCtx.current;
      c.ents.filter((e) => c.eggable(e)).forEach((e) => pose(e.id, 'dizzy', { ms: 3000 }));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, reduce, L.room, W]);
  // 하이파이브(이스터에그): 두 햄찌를 동시에(0.35초 안에) 누르면 가운데로 모여 손바닥 짝
  const downAt = useRef({}), fiveAt = useRef(0);
  const hamDown = (ent) => {
    if (!L.room || editing) return;
    const now = Date.now(), d = downAt.current;
    const other = Object.keys(d).find((id) => id !== ent.id && now - d[id] < 350);
    d[ent.id] = now;
    if (!other) return;
    const ob = ents.find((e) => e.id === other);
    const ok = (e) => { const p = pos[e?.id]; return eggable(e) && p && !p.hidden && !['duo', 'use', 'wheel'].includes(p.mode); };   // 둘 다 할 수 있을 때만(한 마리만 손 드는 일 없게)
    if (!ok(ent) || !ok(ob)) return;
    downAt.current = {};
    const pa = hereOf(pos[ent.id]), pb = hereOf(pos[other]), gap = L.sz * 0.4;
    const [l, r] = pa.x <= pb.x ? [ent.id, other] : [other, ent.id];
    const mx = Math.min(W - L.sz - gap, Math.max(gap, (pa.x + pb.x) / 2)), my = (pa.y + pb.y) / 2;
    const a = pose(l, 'five', { to: { x: mx - gap, y: my }, face: 1, ms: 2400, force: true }), b = pose(r, 'five', { to: { x: mx + gap, y: my }, face: -1, ms: 2400, force: true });
    if (a || b) fiveAt.current = now;
  };
  // 배불뚝이(이스터에그): 밥·간식 버튼을 연달아 다섯 번(남은 횟수가 없어도 센다)
  const foodTaps = useRef({ n: 0, t: 0 });
  const foodTap = () => {
    const now = Date.now(), r = foodTaps.current, n = now - r.t < 1200 ? r.n + 1 : 1;
    foodTaps.current = { n: n >= 5 ? 0 : n, t: now };
    if (n >= 5 && L.room && !dead && !egg) pose('main', 'full', { ms: 3600, force: true, pull: true });
  };
  // 눈 구경(이스터에그): 크리스마스에 벽 모서리 리스를 톡 → 가까운 햄찌가 리스 밑으로 달려가 폴짝폴짝, 눈송이가 내린다
  const wreath = L.room && W > 0 && season === 'christmas' ? wreathOf(W, L.room, !!fairy, Math.min(doorBox?.top ?? Infinity, farmBox?.top ?? Infinity)) : null;
  const wreathTap = () => {
    if (editing || !wreath) return;
    const e = nearestTo(wreath.x, L.yMin);
    if (e) pose(e.id, 'snow', { to: { x: wreath.x - L.sz / 2 + rnd(-10, 10), y: L.yMin + 6 }, ms: 3400, mul: 1.6 });
  };
  const cleanCard = () => { if (canCare) care.onAction('cleanPoop', { scope: 'card' }); };
  const cleanVillage = (t) => { if (canCare && onPoopClean) onPoopClean([t]); };   // 하나에 코인 +1(하루 3까지) — 계산·저장은 부모(cleanVillagePoops) 한 곳
  const cleanAll = () => { if (canCare && onPoopClean && listRef.current.length) onPoopClean(listRef.current.map((p) => p.t)); };
  const mainSize = main.weight >= 70 ? L.sz + 6 : L.sz;
  // 돌봄 버튼 줄(내 마을): 남은 횟수는 공용 훅(useHamsterCare)이 계산한 값 그대로 받는다 — 여기서 새로 세지 않는다.
  const poopN = (care?.cardPoop ? 1 : 0) + list.length;
  const cleanPoops = () => {
    if (!canCare || !poopN) return;
    if (care.cardPoop) cleanCard();   // 카드 응가: 건강+XP+코인(예전 그대로)
    cleanAll();                       // 마을 똥: 하나에 코인 +1(하루 3까지), 하나씩 치우는 것과 같은 경로
    setBubble({ id: 'main', text: '깨끗해졌어요 ✨' });
  };
  const feedBaby = async () => {
    if (!canCare || !care.onFeedBaby) return;
    const r = await care.onFeedBaby();
    const b = ents.find((e) => e.pet && isBaby(e.pet));
    if (b) setBubble({ id: b.id, text: r?.ok ? `분유 냠냠! 🍼 무럭무럭 +1` : '오늘은 배불러요 🍼' });
  };
  const runItem = (k) => { if (k === 'poop') cleanPoops(); else if (k === 'baby') feedBaby(); else doCare(k); };
  const careItems = canCare && !dead && !mainAway ? [
    ...(stage.btnLabel ? [{ key: 'interact', emoji: stage.btnEmoji, label: '쓰다듬기', n: care.canInteract ? 1 : 0, color: stage.color }] : []),
    { key: 'feed', emoji: '🍚', label: '밥', n: Math.max(0, care.feedsLeft), color: '#FF9A3C' },
    { key: 'snack', emoji: '🍪', label: care.data.weight >= 90 ? '간식 ⚠' : '간식', n: Math.max(0, care.snackLeft), color: '#FF6B9D' },
    { key: 'poop', emoji: '💩', label: '똥 치우기', n: poopN, color: '#E65100' },
    ...(care.babyBtn ? [{ key: 'baby', emoji: '🍼', label: '분유', n: Math.max(0, care.babyFeedLeft ?? 0), color: '#7fb6e6' }] : []),
  ] : [];
  const r = L.scale / 1.5;      // 집 그림 위 눈 모자 등을 확대 비율에 맞춘다

  // 햄찌 누르기 함수 목록(Hamster가 cbs로 부른다) — 그릴 때마다 최신 상태를 보는 함수로 바꿔 둔다
  const hamCbs = useRef({});
  useLayoutEffect(() => {
    const m = {};
    for (const e of ents) m[e.id] = { onTap: () => tap(e), onLong: L.room && eggable(e) ? () => pose(e.id, 'flop', { ms: 3800, force: true }) : null, onDown: L.room ? () => hamDown(e) : null };
    for (let i = 0; i < 3; i++) m[`cleaner${i}`] = { onTap: () => cleanerTap(i) };
    hamCbs.current = m;
  });
  return (
    <Box ref={ref} aria-label={visiting ? `${userName}의 햄찌 마을 (구경 중)` : '햄찌 마을'} sx={{
      position: 'relative', height: fill ? '100%' : L.sceneH, borderRadius: fill ? 0 : '14px', overflow: 'hidden', '@supports (overflow: clip)': { overflow: 'clip' }, mb: fill ? 0 : '12px', touchAction: 'manipulation',
      border: fill ? 'none' : visiting ? `2px dashed ${B.pants}` : `1.5px solid ${alpha(B.pants, '22')}`,
      outline: fill && visiting ? `3px dashed ${B.pants}` : 'none', outlineOffset: -8,
      animation: slide ? `${slide.ph === 'out' ? (slide.dir > 0 ? slideOutL : slideOutR) : (slide.dir > 0 ? slideInR : slideInL)} ${slide.ph === 'out' ? 0.29 : 0.34}s ease-${slide.ph === 'out' ? 'in' : 'out'} both` : undefined,
    }}>
      {L.room ? (   // 미니룸: 벽 두 면 + 마루 + 창밖(산 배경) + 깔개(산 바닥) + 울타리(벽 밑선)
        <VillageRoom W={W} H={H} room={L.room} bg={bgId} tod={tod} wall={look?.wall} floor={floor} door={look?.door} fence={placed.includes('fence')} noPic={framed} frameRight={frameRight} />
      ) : (<>
        <Box sx={{ position: 'absolute', left: 0, right: 0, top: 0, height: L.horizon }}><SkyArt id={bgId} tod={tod} /></Box>
        {fill && W > 0 && bgId === 'day' && <><Cloud left="6%" top={L.horizon * 0.2} s={1} /><Cloud left="70%" top={L.horizon * 0.3} s={0.8} /></>}
        {/* 땅 */}
        <Box aria-hidden="true" className="hv-ground" data-floor={floor} sx={{ position: 'absolute', left: 0, right: 0, top: L.horizon, bottom: 0 }} />
      </>)}

      {fill && W > 0 && !L.room && placed.includes('fence') && (
        <Box aria-hidden="true" sx={{ position: 'absolute', left: 0, right: 0, top: L.horizon - 8, height: 30, zIndex: 1 }}><OBJECT_ART.fence /></Box>
      )}
      {/* 사진 액자 — 벽에 자동으로, 벽 기울기대로 걸린다. 왼쪽 벽(기본, 문과 벽 끝 사이, 크게) 또는 오른쪽 벽(창문 옆 — 창이 그만큼 좁아짐). 꾸미기에서 벽을 바꾼다.
          크기·위치는 px로 직접, skewY는 비스듬한 모양만(빠져도 반듯한 액자로 보일 뿐). */}
      {L.room && W > 0 && framed && (() => {
        const { cy, s } = L.room, right = frameRight;
        // 2026-12-08 크게(사용자 요청 "3배"): 왼쪽 벽은 벽 끝(0.02W)부터 문 앞(0.37W)까지, 위로는 비스듬한 윗변이 벽 꼭대기 4px 아래까지, 아래는 걸레받이 바로 위
        const X0 = right ? W * 0.62 : W * 0.02, X1 = right ? W * 0.81 : W * 0.37, fw = X1 - X0;
        const YB = cy + Math.abs(X0 - W / 2) * s, H0 = cy * 0.1;
        const H1 = right ? Math.min(cy * 1.05, YB - 4) : Math.max(H0 + 40, YB - fw * s - 4);
        // 2026-12-10 "너무 크다" → 벽 위 같은 자리(가운데)를 중심으로 가로·세로 82%
        const k = 0.82, mx = (X0 + X1) / 2, mh = (H0 + H1) / 2;
        const x0 = mx - fw * k / 2, x1 = mx + fw * k / 2, h0 = mh - (H1 - H0) * k / 2, h1 = mh + (H1 - H0) * k / 2;
        const yb = cy + Math.abs(x0 - W / 2) * s;   // 옮긴 왼쪽 끝에서의 벽 밑선
        const mine = !!onPhoto && !readOnly && !visiting, photo = look?.photo, on = editing && sel === 'frame';
        return (
          <Box role={mine ? 'button' : undefined} data-obj="frame" aria-label={editing ? '사진 액자 고르기' : mine ? '액자 사진 고르기' : '사진 액자'}
            onClick={(e) => { e.stopPropagation(); if (editing) { if (mine) { setSel((v) => (v === 'frame' ? null : 'frame')); setEditMsg(null); } } else if (mine && !photo) setPicking(true); else frameTap({ cx: (x0 + x1) / 2, yb }); }}
            sx={{ position: 'absolute', left: x0, top: yb - h1, width: x1 - x0, height: h1 - h0, zIndex: editing ? 6 : 1, transform: `skewY(${(right ? 1 : -1) * Math.atan(s)}rad) rotate(${frameTilt}deg)`, transformOrigin: '0 0', transition: 'transform 0.35s cubic-bezier(.3,1.6,.5,1)',
              boxSizing: 'border-box', border: '6px solid #8A5A33', outline: on ? '3px solid #FF6B9D' : '2px solid #3a2618', outlineOffset: on ? 3 : 0, bgcolor: '#FFF6E8', p: '3px', boxShadow: '3px 4px 0 rgba(0,0,0,0.18)', cursor: 'pointer', WebkitTapHighlightColor: 'transparent' }}>
            {photo ? <Box component="img" src={photo} alt="" draggable={false} sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', userSelect: 'none', pointerEvents: 'none' }} />
              : <Box sx={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', background: 'linear-gradient(160deg,#FDE2EA,#E3F1FB)', fontSize: '0.66rem', lineHeight: 1.3, fontWeight: 700, color: '#8A5A33', fontFamily: "'Noto Sans KR',sans-serif", wordBreak: 'keep-all' }}>{mine ? '📷 눌러서 사진 넣기' : '🖼️'}</Box>}
          </Box>
        );
      })()}
      {/* 문(누르는 범위는 문보다 넓게). 꾸미기 중엔 없다(실수로 넘어가지 않게). 물건·햄찌가 앞에 있으면 그쪽이 먼저 눌린다 */}
      {L.room && W > 0 && doorBox && !editing && (
        <Box role="button" aria-label={room2 ? (view === 0 ? '옆방으로 가는 문' : '첫 방으로 돌아가는 문') : '잠긴 문'} data-door="1" onClick={(e) => { e.stopPropagation(); doorTap(); }}
          sx={{ position: 'absolute', left: doorBox.left - 14, top: doorBox.top - 8, width: doorBox.right - doorBox.left + 28, height: Math.max(60, doorBox.bottom - doorBox.top + 14), zIndex: 3, cursor: 'pointer', WebkitTapHighlightColor: 'transparent' }} />
      )}
      {holeBox && (   // 지하 주방 구멍: 글자·뚜껑 없이 구멍과 계단만(눌리는 범위는 넉넉하게)
        <Box role="button" aria-label="지하 주방으로 내려가는 구멍" data-kitchenhole="1" onClick={(e) => { e.stopPropagation(); if (!editing) holeTap(); }}
          sx={{ position: 'absolute', left: holeBox.cx - holeBox.w / 2 - 16, top: holeBox.cy - holeBox.h / 2 - 34, width: holeBox.w + 32, height: holeBox.h + 50, zIndex: 3, cursor: editing ? 'default' : 'pointer', pointerEvents: editing ? 'none' : 'auto', WebkitTapHighlightColor: 'transparent' }}>
          <svg width={holeBox.w + 32} height={holeBox.h + 50} viewBox={`0 0 ${holeBox.w + 32} ${holeBox.h + 50}`} aria-hidden="true" style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none' }}>
            <g transform={`translate(${16 + holeBox.w / 2} ${34 + holeBox.h / 2})`}>
              <ellipse rx={holeBox.w / 2 + 3} ry={holeBox.h / 2 + 2} fill="#6b4429" stroke="#3a2618" strokeWidth="1.5" />
              <ellipse rx={holeBox.w / 2 - 2} ry={holeBox.h / 2 - 2} fill="#1d130c" />
              {[0, 1, 2].map((k) => <rect key={k} x={-holeBox.w * (0.28 - k * 0.04)} y={-holeBox.h * 0.2 + k * holeBox.h * 0.2} width={holeBox.w * (0.56 - k * 0.08)} height={holeBox.h * 0.12} fill={['#b07a4a', '#8a5a32', '#5e3c22'][k]} />)}
            </g>
          </svg>
        </Box>
      )}
      {escBox && escOpenDoor && (   // 가구 뒤에서 드러난 방탈출 문: 틈으로 붉은 빛이 새고 핏자국
        <Box role="button" aria-label="방탈출 문" data-escdoor="1" onClick={(e) => { e.stopPropagation(); if (!editing) escTap(); }}
          sx={{ position: 'absolute', left: escBox.cx - escBox.w / 2 - 7, top: escBox.base - escBox.w * escBox.s / 2 - escBox.h - 8, width: escBox.w + 19, height: escBox.h + escBox.w * escBox.s + 16, zIndex: Math.round(escBox.base) - 1, cursor: 'pointer', WebkitTapHighlightColor: 'transparent', animation: reduce ? 'none' : 'escRise .6s ease-out', '@keyframes escRise': { from: { opacity: 0 }, to: { opacity: 1 } } }}>
          <EscapeDoor w={escBox.w} h={escBox.h} s={escBox.s} reduce={reduce} />
        </Box>
      )}
      {crack && !editing && (() => { const b = crackBox(crack.hw, crack.hh, crack.s); return (   // 벽 밑동 금 → 누르면 구멍
        <Box role="button" aria-label={crackOpen === 2 ? '벽 구멍' : '벽에 간 금'} data-crack={crackOpen} onClick={(e) => { e.stopPropagation(); crackTap(); }}
          sx={{ position: 'absolute', left: crack.x - b.bx, top: crack.yb - b.by, width: b.w, height: b.h, zIndex: 2, pointerEvents: 'none' }}>
          <WallCrack hw={crack.hw} hh={crack.hh} s={crack.s} side={crack.side} open={crackOpen} night={tod === 'night'} reduce={reduce} />
          <Box sx={{ position: 'absolute', left: b.bx - crack.hw - 10, top: b.by - crack.hh * (crackOpen ? 1.25 : 1.6) - 8, width: crack.hw * 2 + 20, height: crack.hh * (crackOpen ? 1.25 : 1.6) + 18, pointerEvents: 'auto', cursor: 'pointer', WebkitTapHighlightColor: 'transparent' }} />
        </Box>
      ); })()}
      {L.room && W > 0 && farmBox && !editing && (
        <Box role="button" aria-label="농장으로 가는 문" data-farmdoor="1" onClick={(e) => { e.stopPropagation(); farmTap(); }}
          sx={{ position: 'absolute', left: farmBox.left - 14, top: farmBox.top - 8, width: farmBox.right - farmBox.left + 26, height: Math.max(60, farmBox.bottom - farmBox.top + 14), zIndex: 3, cursor: 'pointer', WebkitTapHighlightColor: 'transparent' }}>
          <Box component="span" aria-hidden="true" sx={{ position: 'absolute', left: '50%', top: -2, translate: '-50% 0', whiteSpace: 'nowrap', px: '5px', borderRadius: '7px', bgcolor: 'rgba(255,253,244,0.92)', border: '1.5px solid #4a8040', fontFamily: "'Noto Sans KR',sans-serif", fontSize: '0.58rem', fontWeight: 700, color: '#3e7a34', lineHeight: 1.5, pointerEvents: 'none' }}>🌱 농장</Box>
        </Box>
      )}
      {L.room && W > 0 && winBox && !editing && (   // 창문 누르기(이스터에그): 가까운 햄찌가 창가로 달려가 밖을 구경
        <Box aria-hidden="true" data-window="1" onClick={(e) => { e.stopPropagation(); windowTap(); }}
          sx={{ position: 'absolute', left: winBox.left, top: winBox.top, width: winBox.right - winBox.left, height: winBox.bottom - winBox.top, zIndex: 2, cursor: 'pointer', WebkitTapHighlightColor: 'transparent' }} />
      )}
      {hearts.map((h) => (
        <Box key={h.k} aria-hidden="true" sx={{ position: 'absolute', left: h.x - 12, top: h.y - 12, width: 24, textAlign: 'center', fontSize: '1.2rem', lineHeight: 1, zIndex: 4700, pointerEvents: 'none', animation: reduce ? undefined : `${heartPop} 1.6s ease-out forwards` }}>💗</Box>
      ))}
      {L.room && doorBox && doorFx && (() => {
        const cx = doorBox.cx, cy = doorBox.top + (doorBox.bottom - doorBox.top) * 0.55;
        if (doorFx.k === 'lock') return (
          <Box key={doorFx.n} aria-hidden="true" sx={{ position: 'absolute', left: cx - 15, top: cy - 18, width: 30, height: 34, zIndex: 4900, pointerEvents: 'none', transformOrigin: '50% 0%', animation: reduce ? undefined : `${rattle} 0.55s ease-in-out 2` }}>
            <Box component="img" src={objSprite('padlock')} alt="" draggable={false} sx={{ ...PIXEL_IMG, display: 'block', width: 28, height: 32 }} />
          </Box>
        );
        return (
          <Box key={doorFx.n} aria-hidden="true" sx={{ position: 'absolute', left: cx - 30, top: cy - 30, width: 60, height: 60, zIndex: 4900, pointerEvents: 'none' }}>
            <Box component="img" src={objSprite(KEY_ID)} alt="" draggable={false} sx={{ ...PIXEL_IMG, position: 'absolute', left: 8, top: 18, width: 44, height: 24, filter: 'drop-shadow(0 0 6px #ffe27a) drop-shadow(0 0 2px #fff)', opacity: reduce ? 1 : 0, animation: reduce ? undefined : `${keyTurn} 1.3s ease-out both` }} />
            <Typography sx={{ position: 'absolute', left: -20, right: -20, top: -14, textAlign: 'center', fontFamily: "'Noto Sans KR',sans-serif", fontSize: '1.05rem', fontWeight: 900, color: '#FFD54A', WebkitTextStroke: '1px #6b4a12', textShadow: '0 2px 4px rgba(0,0,0,0.35)', opacity: reduce ? 1 : 0, animation: reduce ? undefined : `${clack} 1.3s ease-out both` }}>철컥!</Typography>
          </Box>
        );
      })()}
      {room2 && view === 1 && W > 0 && !editing && (
        <Box aria-hidden="true" sx={{ position: 'absolute', top: 8, left: 10, zIndex: 4800, minHeight: 30, display: 'flex', alignItems: 'center', px: '10px', borderRadius: '999px', bgcolor: alpha('#3E2723', 'cc'), color: '#FFE0B2', fontFamily: "'Noto Sans KR',sans-serif", fontSize: '0.76rem', fontWeight: 700, pointerEvents: 'none' }}>🚪 두 번째 방</Box>
      )}
      {L.room && W > 0 && view === 0 && placed.includes('badge_horror') && (() => {   // 방탈출 보상 벽 장식: 첫 방 왼쪽 벽(작은 그림과 방 문 사이, 액자가 있으면 액자 위에 겹쳐 걸림)
        const { cy, s: sl } = L.room, cx = W * 0.275, bottom = cy + (W / 2 - cx) * sl, sz = Math.round(Math.min(L.sz * 0.82, bottom * 0.42));
        return <Box aria-hidden="true" data-wallbadge="1" sx={{ position: 'absolute', left: cx - sz / 2, top: bottom * 0.5 - sz * 0.62, width: sz, zIndex: 2, pointerEvents: 'none' }}><HorrorBadge size={sz} /></Box>;
      })()}
      {fairy && (   // 별 전구 줄(벽 위쪽, 자동). 밤·저녁엔 전구 둘레가 환해진다(LightLayer)
        <Box component="svg" aria-hidden="true" width={W} height={H} sx={{ position: 'absolute', left: 0, top: 0, zIndex: 2, pointerEvents: 'none', overflow: 'visible' }}>
          <path d={fairy.d} fill="none" stroke="#3f4a3f" strokeWidth="1.5" />
          {fairy.bulbs.map((b, i) => (
            <g key={i}>
              <rect x={b.x - 1.5} y={b.y - 3} width="3" height="2.5" fill="#5a6a5a" />
              <ellipse cx={b.x} cy={b.y + 2.5} rx="3" ry="4" fill={b.c} stroke="rgba(0,0,0,0.35)" strokeWidth="0.8" opacity={tod === 'night' || tod === 'evening' ? 1 : 0.85}>
                {!reduce && (tod === 'night' || tod === 'evening') && <animate attributeName="opacity" values="1;0.55;1" dur={`${1.6 + (i % 4) * 0.4}s`} begin={`${(i % 5) * 0.3}s`} repeatCount="indefinite" />}
              </ellipse>
            </g>
          ))}
        </Box>
      )}
      {L.room && W > 0 && season && <SeasonDecor id={season} W={W} H={H} room={L.room} fairy={!!fairy} top={!event?.kind} reduce={reduce} clear={Math.min(doorBox?.top ?? Infinity, farmBox?.top ?? Infinity)} />}
      {wreath && !editing && (() => { const t = Math.max(44, wreath.r * 2.8); return (   // 리스를 누르는 자리(보이지 않음, 44px 이상)
        <Box aria-hidden="true" data-wreath onClick={(e) => { e.stopPropagation(); wreathTap(); }}
          style={{ left: wreath.x - t / 2, top: wreath.y - t / 2, width: t, height: t }} sx={{ position: 'absolute', zIndex: 3, cursor: 'pointer', borderRadius: '50%', WebkitTapHighlightColor: 'transparent' }} />
      ); })()}
      {L.room && W > 0 && event?.kind && <RoomEventDecor kind={event.kind} W={W} H={H} room={L.room} yMin={L.yMin} fairy={!!fairy} reduce={reduce} />}
      {love && W > 0 && placed.includes('bed') && (() => {   // 이불 속 두 햄찌 위로 하트 뿅뿅
        const q = objAt('bed'), h = DIM.bed[1] * unit;
        return (
          <Box aria-hidden="true" sx={{ position: 'absolute', left: q.cx - 40, top: q.base - h - 30, width: 80, height: 50, zIndex: Math.round(q.base) + 1, pointerEvents: 'none' }}>
            {[0, 1, 2, 3, 4].map((i) => (
              <Box key={i} component="span" sx={{ position: 'absolute', left: `${12 + i * 15}%`, bottom: 0, fontSize: `${0.85 + (i % 2) * 0.3}rem`, lineHeight: 1, animation: reduce ? undefined : `${floatUp} ${1.1 + (i % 3) * 0.25}s ease-out ${i * 0.22}s infinite` }}>{i % 2 ? '💗' : '💕'}</Box>
            ))}
          </Box>
        );
      })()}
      {bedMenu && breed && (
        <Box role="dialog" aria-label="침대" onClick={(e) => e.stopPropagation()} sx={{ position: 'absolute', top: 6, left: 6, right: 6, zIndex: 5100, p: '8px 10px', borderRadius: '12px', bgcolor: alpha('#2B1D22', 'e6'), color: '#fff', fontFamily: "'Noto Sans KR',sans-serif" }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Typography sx={{ flex: 1, fontSize: '0.8rem', fontWeight: 700, color: '#FFE0B2', fontFamily: 'inherit' }}>🛏️ 침대</Typography>
            <Box component="button" type="button" aria-label="닫기" onClick={() => setBedMenu(false)} sx={{ width: 36, height: 36, borderRadius: '50%', border: 'none', bgcolor: 'rgba(255,255,255,0.15)', color: '#fff', font: 'inherit', cursor: 'pointer' }}>✕</Box>
          </Box>
          <Box sx={{ display: 'flex', gap: '6px', mt: '6px' }}>
            <Box component="button" type="button" onClick={() => objTap('bed', true)} sx={{ flex: 1, minHeight: 52, borderRadius: '10px', border: 'none', font: 'inherit', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer', bgcolor: '#7E8CE0', color: '#fff' }}>💤 자러 가기</Box>
            <Box component="button" type="button" onClick={playLove} sx={{ flex: 1.6, minHeight: 52, borderRadius: '10px', border: 'none', font: 'inherit', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer', bgcolor: '#FF6B9D', color: '#fff', opacity: breed.tried ? 0.6 : 1, lineHeight: 1.25 }}>
              💞 {pName} 햄찌 불러서 섹수하기<br /><span style={{ fontSize: '0.64rem', opacity: 0.9 }}>{breed.tried ? '오늘 했어요' : `기본 ${Math.round(breed.chance * 100)}% · 흔들면 최대 +5%`}</span>
            </Box>
          </Box>
        </Box>
      )}
      {lovePh && (   // 섹수하기 흔들기: 3·2·1 → 3초 동안 흔든 횟수
        <Box aria-live="polite" sx={{ position: 'absolute', inset: 0, zIndex: 5200, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', bgcolor: 'rgba(43,29,34,0.45)', pointerEvents: 'none', fontFamily: "'Noto Sans KR',sans-serif", color: '#fff', textShadow: '0 2px 8px rgba(0,0,0,0.4)' }}>
          {lovePh.k === 'count' ? (<>
            <Typography sx={{ fontSize: '0.95rem', fontWeight: 700, fontFamily: 'inherit' }}>곧 폰을 마구 흔들어요!</Typography>
            <Typography key={lovePh.n} sx={{ fontSize: '4.5rem', fontWeight: 800, lineHeight: 1.1, fontFamily: 'inherit', animation: reduce ? undefined : `${popIn} 0.5s ease-out` }}>{lovePh.n}</Typography>
          </>) : (<>
            <Typography sx={{ fontSize: '1.3rem', fontWeight: 800, fontFamily: 'inherit' }}>📳 흔들어요!!</Typography>
            <Typography key={lovePh.n} sx={{ fontSize: '4.5rem', fontWeight: 800, lineHeight: 1.1, fontFamily: 'inherit', color: '#FFB3CF', animation: reduce ? undefined : `${popIn} 0.25s ease-out` }}>{lovePh.n}</Typography>
            {!reduce && lovePh.n > 0 && <Box key={`h${lovePh.n}`} component="span" sx={{ position: 'absolute', left: `${20 + ((lovePh.n * 37) % 60)}%`, top: '58%', fontSize: '1.6rem', animation: `${floatUp} 0.9s ease-out forwards` }}>💗</Box>}
          </>)}
        </Box>
      )}
      {notice && !duoOpen && (   // 같이 놀기·섹수하기 안내 — 장면 위 가운데(햄찌가 위쪽 줄이어도 잘리지 않게)
        <Box role="status" aria-live="polite" sx={{ position: 'absolute', top: 10, left: '50%', ml: '-130px', width: 260, display: 'flex', justifyContent: 'center', zIndex: 5100, pointerEvents: 'none' }}>
          <Box sx={{ px: '12px', py: '7px', borderRadius: '12px', bgcolor: alpha('#2B1D22', 'e6'), color: '#fff', fontSize: '0.82rem', fontWeight: 700, lineHeight: 1.35, textAlign: 'center', wordBreak: 'keep-all', fontFamily: "'Noto Sans KR',sans-serif", boxShadow: '0 2px 8px rgba(0,0,0,0.25)' }}>{notice}</Box>
        </Box>
      )}
      {duoOpen && canDuo && (
        <Box role="dialog" aria-label="같이 놀기" onClick={(e) => e.stopPropagation()} sx={{ position: 'absolute', top: 6, left: 6, right: 6, zIndex: 5100, p: '8px 10px', borderRadius: '12px', bgcolor: alpha('#2B1D22', 'e6'), color: '#fff', fontFamily: "'Noto Sans KR',sans-serif" }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Typography sx={{ flex: 1, fontSize: '0.8rem', fontWeight: 700, lineHeight: 1.4, color: '#FFE0B2', fontFamily: 'inherit' }}>🧳 {guest.name} 햄찌랑 {userName} 햄찌가 같이…</Typography>
            <Box component="button" type="button" aria-label="닫기" onClick={() => setDuoOpen(false)} sx={{ width: 36, height: 36, borderRadius: '50%', border: 'none', bgcolor: 'rgba(255,255,255,0.15)', color: '#fff', font: 'inherit', cursor: 'pointer' }}>✕</Box>
          </Box>
          <Box sx={{ display: 'flex', gap: '6px', mt: '6px' }}>
            {[...DUO, ...(breed ? [{ k: 'love', emoji: '💞', label: '섹수하기', sub: breed.tried ? '오늘 했어요' : `${Math.round(breed.chance * 100)}%` }] : [])].map((d) => (
              <Box key={d.k} component="button" type="button" onClick={() => playDuo(d)} sx={{ flex: 1, minWidth: 0, minHeight: 48, opacity: d.k === 'love' && (breed?.tried || !bedHere) ? 0.6 : 1, borderRadius: '10px', border: 'none', font: 'inherit', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer', bgcolor: '#FF6B9D', color: '#fff', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '1px', lineHeight: 1.2 }}>
                <span style={{ fontSize: '1.15rem' }}>{d.emoji}</span>{d.label}{d.sub && <span style={{ fontSize: '0.62rem', opacity: 0.9 }}>{d.sub}</span>}
              </Box>
            ))}
          </Box>
        </Box>
      )}
      {picking && <FramePhotoPicker open current={look?.photo ?? null} onClose={() => setPicking(false)} onPick={(u) => { onPhoto?.(u); setPicking(false); }} />}
      {/* 꾸미기: 칸 표시(빈 칸을 누르면 고른 물건이 그리로) */}
      {editing && W > 0 && Array.from({ length: CELLS }, (_, c) => c).filter((c) => !blocked.includes(c)).map((c) => {
        const q = cellXY(c, W, L), taken = Object.values(cellOf).includes(c);
        return (
          <Box key={`cell${c}`} role="button" aria-label={`${c + 1}번 칸${taken ? '(물건 있음)' : ''}`} onClick={(e) => { e.stopPropagation(); moveTo(c); }}
            sx={{ position: 'absolute', left: q.cx - q.w / 2, top: q.base - q.h * 0.62, width: q.w, height: q.h * 0.62, zIndex: 3, cursor: 'pointer', WebkitTapHighlightColor: 'transparent',
              border: `2px dashed ${taken ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.9)'}`, borderRadius: '10px', bgcolor: taken ? 'transparent' : sel ? 'rgba(255,200,230,0.28)' : 'rgba(255,255,255,0.12)' }} />
        );
      })}
      {fill && W > 0 && shown.map((id) => {
        const w = DIM[id][0] * unit, h = DIM[id][1] * unit, { cx, base } = objAt(id);   // 크기는 px로 직접(transform: scale 금지)
        const busy = ents.some((e) => pos[e.id]?.mode === 'use' && pos[e.id]?.act === id) || (id === 'turntable' && (music || ents.some((e) => pos[e.id]?.mode === 'act' && pos[e.id]?.act === id)));   // 턴테이블: BGM이 나오거나 누가 춤추면 레코드가 돈다
        const on = editing && sel === id;
        // 가구 반응: 화분 = 햄찌가 곁에 있으면 살랑, 앉고 눕는 가구 = 쓰기 시작할 때 폭(키가 바뀔 때마다 한 번)
        const near = id === 'plant' && ents.some((e) => { const q = pos[e.id]; return q && !q.hidden && Math.abs(q.x + L.sz / 2 - cx) < w * 0.9 && Math.abs(q.y - base) < 36; });
        const soft = SOFT_OBJ.has(id) && (busy || ents.some((e) => pos[e.id]?.mode === 'act' && pos[e.id]?.act === id));
        const react = near ? 'sway' : soft ? 'squish' : null;
        const using = busy || ents.some((e) => pos[e.id]?.mode === 'act' && pos[e.id]?.act === id);   // 누가 쓰는 중 → 샌드백 휘청·공 데굴·책장 들썩 등(PixelObject)
        const hide = id === escHide && !editing;   // 밤: 덜컹거리는 가구(누르면 옆으로 밀려 문이 드러남)
        const tapProps = hide ? { 'aria-hidden': 'true', 'data-obj': id, 'data-eschide': '1', onClick: (e) => { e.stopPropagation(); setEscOpenDoor((o) => !o); }, style: { cursor: 'pointer', WebkitTapHighlightColor: 'transparent', userSelect: 'none', WebkitUserSelect: 'none', WebkitTouchCallout: 'none' } } : objProps(id);
        return (
          <Box key={id} {...tapProps} sx={{ position: 'absolute', left: cx - w / 2 + (hide && escOpenDoor ? escBox.slide : 0), top: base - h, transition: hide ? 'left .7s cubic-bezier(.3,.1,.3,1)' : undefined, width: w, height: h, zIndex: editing ? 4 + Math.round(base) : Math.round(base), '&::before': canObj || editing ? { content: '""', position: 'absolute', inset: -8 } : undefined,
            outline: on ? '3px solid #FF6B9D' : 'none', outlineOffset: 3, borderRadius: '6px' }}>
            <ObjBody id={id} w={w} unit={unit} shX={light.shadow.sx} shDx={light.shadow.dx} shO={light.shadow.o} rattle={hide && !escOpenDoor} reduce={reduce} art={!!OBJECT_ART[id] && !gridOn} lit={lit}
              skin={skinOf(look, id)} flip={!!flipOf(look?.pos, id)} dir={dirOf(look?.pos, id)} busy={busy} who={(() => { const u = userOf(id); return !u || u.main ? whoOf : stIdx(u) <= 0 ? '알' : stageFor(u).name; })()} outfit={(() => { const u = userOf(id); return !u ? null : outfitFor(u); })()} fur={(() => { const u = userOf(id); return u?.pet ? furOf(u.pet) : null; })()} family={id === 'family_frame' ? family : null} mobile={id === 'cradle' && placed.includes('mobile')} react={react} using={using} shine={SHINY_FLOORS.has(floor)} paused={!active} />
          </Box>
        );
      })}
      {/* 꾸미기 버튼·도구줄(내 미니룸) */}
      {canEdit && W > 0 && !editing && !editOutside && (
        <Box component="button" type="button" onClick={(e) => { e.stopPropagation(); setEditing(true); setSel(null); setEditMsg(null); }}
          sx={{ position: 'absolute', top: dirtyN > 0 ? 48 : 8, right: 10, zIndex: 5000, minHeight: 36, px: '12px', borderRadius: '999px', border: 'none', cursor: 'pointer', font: 'inherit',
            bgcolor: alpha('#3E2723', 'd9'), color: '#FFE0B2', fontFamily: "'Noto Sans KR',sans-serif", fontSize: '0.78rem', fontWeight: 700, boxShadow: '0 2px 8px rgba(0,0,0,0.25)' }}>🛠 꾸미기</Box>
      )}
      {editing && (
        <Box onClick={(e) => e.stopPropagation()} sx={{ position: 'absolute', top: 6, left: 6, right: 6, zIndex: 5100, p: '8px 10px', borderRadius: '12px', bgcolor: alpha('#2B1D22', 'e6'), color: '#fff', fontFamily: "'Noto Sans KR',sans-serif" }}>
          <Typography sx={{ fontSize: '0.78rem', fontWeight: 700, lineHeight: 1.4, color: '#FFE0B2', fontFamily: 'inherit' }}>{editMsg ?? (sel === 'frame' ? '사진 액자 — 아래 버튼으로 거는 벽을 바꿔요' : sel ? `${itemOf(sel)?.name ?? ''} — 옮길 칸을 누르세요(물건이 있으면 자리 바꾸기)` : '옮길 물건을 누르세요')}</Typography>
          <Box sx={{ display: 'flex', gap: '6px', mt: '6px' }}>
            <Box component="button" type="button" disabled={!sel} onClick={flipSel} sx={{ flex: 1, minHeight: 40, borderRadius: '10px', border: 'none', font: 'inherit', fontSize: '0.85rem', fontWeight: 700, cursor: sel ? 'pointer' : 'default', bgcolor: sel ? '#FF9A3C' : 'rgba(255,255,255,0.15)', color: '#fff' }}>{sel === 'frame' ? (frameRight ? '← 왼쪽 벽으로' : '오른쪽 벽으로 →') : selDir !== null ? `🔄 돌리기 · ${DIR_NAMES[selDir]}` : '↔ 좌우 뒤집기'}</Box>
            {sel === 'frame' && onPhoto && !readOnly && !visiting && (
              <Box component="button" type="button" onClick={() => setPicking(true)} sx={{ flex: 1, minHeight: 40, borderRadius: '10px', border: 'none', font: 'inherit', fontSize: '0.85rem', fontWeight: 700, cursor: 'pointer', bgcolor: '#5C9CE6', color: '#fff' }}>📷 사진</Box>
            )}
            {room2 && sel && sel !== 'frame' && (
              <Box component="button" type="button" onClick={moveRoom} sx={{ flex: 1, minHeight: 40, borderRadius: '10px', border: 'none', font: 'inherit', fontSize: '0.85rem', fontWeight: 700, cursor: 'pointer', bgcolor: '#8E6CD8', color: '#fff' }}>{view === 0 ? '옆방으로 →' : '← 첫 방으로'}</Box>
            )}
            <Box component="button" type="button" onClick={() => { setEditing(false); setSel(null); setEditMsg(null); }} sx={{ flex: 1, minHeight: 40, borderRadius: '10px', border: 'none', font: 'inherit', fontSize: '0.85rem', fontWeight: 700, cursor: 'pointer', bgcolor: '#FF6B9D', color: '#fff' }}>완료</Box>
          </Box>
        </Box>
      )}

      {hasHouse && measured && !gridOn && (
        <Box {...objProps('house')} sx={{ position: 'absolute', left: L.house.left, top: L.house.base - L.house.h, width: L.house.w, height: L.house.h, zIndex: Math.round(L.house.base) }}>
          <HouseArt s={L.scale} />{/* transform: scale 금지 — 최종 크기로 직접 그린다(iPhone에서 탭 뒤 scale만 빠져 집이 쪼그라들던 버그) */}
          <Box sx={{ position: 'absolute', left: 2, right: 2, bottom: -3, height: 7 * r, borderRadius: '50%', bgcolor: 'rgba(0,0,0,0.14)', zIndex: -1 }} />
        </Box>
      )}
      {hasWheel && measured && !gridOn && (
        <Box {...objProps('wheel')} sx={{ position: 'absolute', right: L.wheel.right, top: L.wheel.base - L.wheel.h, width: L.wheel.w, height: L.wheel.h, zIndex: Math.round(L.wheel.base) }}>
          <WheelArt s={L.scale} spin={ents.some((e) => pos[e.id]?.mode === 'wheel') && !reduce} />
        </Box>
      )}

      {W > 0 && view === 0 && list.map((p) => {
        const k = L.sz / 56, y = p.y;
        return <Poop key={p.id} k={k} x={p.x} y={y} z={Math.round(y) - 1} dirty={p.dirty} reduce={reduce} onTap={canCare ? () => cleanVillage(p.t) : undefined} />;
      })}
      {/* 오염 패널티 표시 — 안 보이면 패널티가 없는 것과 같다. 탭하면 설명 */}
      {W > 0 && dirtyN > 0 && (
        <Box role="status" onClick={() => setBubble({ id: 'main', text: `12시간 넘은 똥 ${dirtyN}개 → XP −${Math.round(xpPenaltyFor(dirtyN) * 100)}% · 치우면 바로 회복!` })}
          sx={{ position: 'absolute', top: 8, right: 10, zIndex: 5000, display: 'flex', alignItems: 'center', gap: '4px', minHeight: 32, px: '10px', borderRadius: '999px', cursor: 'pointer',
            bgcolor: alpha('#3E2723', 'e6'), color: '#FFE0B2', boxShadow: '0 2px 8px rgba(0,0,0,0.25)', fontFamily: "'Noto Sans KR',sans-serif", fontSize: '0.78rem', fontWeight: 700, whiteSpace: 'nowrap' }}>
          🪰 XP 획득 −{Math.round(xpPenaltyFor(dirtyN) * 100)}%
        </Box>
      )}
      {/* 음성 선물상자 — onGift가 있으면(내 마을) 탭해서 열고, 없으면(구경 모드) 내가 두고 간 상자를 보기만 한다 */}
      {fill && W > 0 && view === 0 && gifts.slice(0, 3).map((g, i) => {
        const base = L.horizon + 0.8 * Math.max(1, H - L.horizon) + (i === 0 ? 0 : 6), cx = W * [0.5, 0.3, 0.7][i];
        return (
          <Box key={g.id} role={onGift ? 'button' : undefined} aria-label={onGift ? '선물상자 열기' : undefined} aria-hidden={onGift ? undefined : 'true'} onClick={onGift ? (e) => { e.stopPropagation(); onGift(g); } : undefined}
            sx={{ position: 'absolute', left: cx - 17, top: base - 32, width: 34, height: 32, zIndex: Math.round(base), cursor: onGift ? 'pointer' : 'default', pointerEvents: onGift ? 'auto' : 'none', WebkitTapHighlightColor: 'transparent',
              '&::before': onGift ? { content: '""', position: 'absolute', left: '50%', top: '50%', width: 48, height: 48, ml: '-24px', mt: '-24px' } : undefined,
              animation: onGift && !reduce ? `${giftHop} 1.8s ease-in-out ${i * 0.3}s infinite` : 'none', transformOrigin: '50% 100%' }}>
            <Box sx={{ position: 'absolute', left: 4, right: 4, bottom: -2, height: 6, borderRadius: '50%', bgcolor: 'rgba(0,0,0,0.16)', zIndex: -1 }} />
            <PixelObj id="gift" />
          </Box>
        );
      })}
      {W > 0 && view === 0 && canCare && care.cardPoop && !dead && (() => {   // 카드의 응가(밥 뒤 6~12시간) — 치우면 건강+XP+코인이 예전 그대로 붙는다
        const k = L.sz / 56, pw = 24 * k * 1.15;   // 물건·가구 밑이 아닌 자리를 고른다(가려지면 못 치운다)
        const cands = [[0.42, 0.62], [0.2, 0.62], [0.65, 0.5], [0.42, 0.9], [0.85, 0.9], [0.1, 0.3]];
        const free = cands.map(([fx, fy]) => ({ x: Math.round(W * fx), y: L.yMin + fy * (L.yMax - L.yMin) }))
          .find(({ x, y }) => !blocks.some((b) => Math.abs(x + pw / 2 - b.cx) < b.hw + pw / 2 + 4 && y > b.base - (DIM[b.id]?.[1] ?? 40) * unit * 0.8 && y < b.base + 24)) ?? { x: Math.round(W * 0.42), y: L.yMin + 0.62 * (L.yMax - L.yMin) };
        const y = free.y;
        return <Poop key="card" k={k * 1.15} x={free.x} y={y} z={Math.round(y) - 1} onTap={cleanCard} />;
      })()}

      {W > 0 && ents.map((e) => pos[e.id] && (
        <Hamster key={e.id} ent={e} st={main} stage={stageFor(e)} L={L} size={e.main ? mainSize : Math.round((L.sz - 4) * (e.pet ? petScaleOf(e.pet) : 1))}
          fur={e.pet ? furOf(e.pet) : null}
          tint={e.main || e.guest || (e.pet && furOf(e.pet)) ? 'none' : `hue-rotate(${(ids.indexOf(e.id) % 2 ? -1 : 1) * 14}deg) saturate(0.92)`}
          p={pos[e.id]} dead={dead && e.main} egg={stIdx(e) <= 0} reduce={reduce} still={!active} selected={bubble?.id === e.id}
          bubble={bubble?.id === e.id ? bubble : null} cbs={hamCbs} happy={e.main && !!fb} W={W} outfit={outfitFor(e)}
          tag={e.guest ? (guest?.called ? CALL_TAG : GUEST_TAG) : e.pet && isBaby(e.pet) && L.room ? genderOf(e.pet) : null} shade={L.room ? light.shadow : null} hat={event?.kind === 'birthday' && !!L.room} tod={L.room ? tod : null} hungry={e.main && !dead && (main.hunger ?? 100) < 30} shine={!!L.room && SHINY_FLOORS.has(floor)}
          music={!!music && !!L.room} eggCb={eggCbRef} hasLong={!!L.room && eggable(e)} hasDown={!!L.room} />
      ))}

      {W > 0 && cls.slice(0, shownCleaners).map((cl, i) => cl && (
        <Hamster key={`cleaner${i}`} ent={{ id: `cleaner${i}`, name: '청소부' }} st={main} L={L} size={L.sz - 8} tint={L.room ? 'none' : 'grayscale(0.55) contrast(1.05)'}
          stage={{ ...stage, image: stage.image ?? '/assets/2.hamzzi.webp' }} p={strike?.id === i ? { ...cl, hidden: false, mode: 'idle' } : greet?.id === i ? { ...cl, hidden: false, mode: 'idle', flip: 1 } : { ...cl, hidden: false }} dead={false} egg={false} broom reduce={reduce} still={!active}
          selected={false} bubble={null} greet={greet?.id === i} strike={strike?.id === i}
          cbs={hamCbs} />
      ))}

      {careItems.length > 0 && (
        <Box role="group" aria-label="햄찌 돌보기" sx={{ position: 'absolute', left: 10, right: 10, bottom: 10, zIndex: 3000, display: 'flex', gap: '8px' }}>
          {careItems.map((it) => {
            const ok = it.n > 0, food = it.key === 'feed' || it.key === 'snack';   // 밥·간식은 다 써도 눌리게 둔다(연달아 다섯 번 = 배불뚝이)
            return (
              <Box key={it.key} sx={{ position: 'relative', flex: 1, minWidth: 0 }}>
                <Box component="button" type="button" disabled={!ok && !food} aria-disabled={!ok || undefined} aria-label={`${it.label} ${it.n}`} onClick={ok || food ? () => { if (food) foodTap(); if (ok) runItem(it.key); } : undefined}
                  sx={{ width: '100%', minHeight: 60, p: '4px 2px', borderRadius: '14px', font: 'inherit', cursor: ok ? 'pointer' : 'default', WebkitTapHighlightColor: 'transparent',
                    border: `1.5px solid ${ok ? alpha(it.color, '88') : alpha(B.dark, '1a')}`, bgcolor: ok ? alpha(B.cream, 'f4') : alpha(B.cream, 'b0'), color: B.dark,
                    boxShadow: ok ? '0 2px 8px rgba(0,0,0,0.18)' : 'none', opacity: ok ? 1 : 0.5, filter: ok ? 'none' : 'grayscale(0.7)',
                    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '2px', '&:active': ok ? { transform: 'scale(0.95)' } : undefined }}>
                  <Box component="span" sx={{ fontSize: '1.4rem', lineHeight: 1 }}>{it.emoji}</Box>
                  <Typography component="span" sx={{ fontSize: '0.7rem', lineHeight: 1.2, fontWeight: 700, fontFamily: "'Noto Sans KR',sans-serif", color: 'inherit', whiteSpace: 'nowrap' }}>{it.label}</Typography>
                </Box>
                {ok && (   // 알림 뱃지 스타일: 남은 횟수(0이면 안 보이고 버튼이 흐려진다)
                  <Box component="span" aria-hidden="true" sx={{ position: 'absolute', top: -7, right: -3, minWidth: 22, height: 22, px: '5px', boxSizing: 'border-box', borderRadius: '11px', bgcolor: '#E53935', color: '#fff', border: `2px solid ${B.cream}`,
                    fontSize: '0.74rem', fontWeight: 700, fontFamily: "'Noto Sans KR',sans-serif", lineHeight: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>{it.n}</Box>
                )}
              </Box>
            );
          })}
        </Box>
      )}
      {L.room && W > 0 && <LightLayer W={W} H={H} g={geo} tod={tod} lights={lights} reduce={reduce} />}

      {!hasHouse && !hasWheel && pets.length === 0 && placed.length === 0 && (
        <Typography sx={{ position: 'absolute', left: 14, right: 14, bottom: fill && !readOnly ? 10 + barH : 'auto', top: fill ? (readOnly ? '34%' : 'auto') : 12, textAlign: 'center', fontSize: '0.75rem', lineHeight: 1.45, color: alpha(B.dark, '88'), zIndex: 1, fontFamily: "'Noto Sans KR',sans-serif", pointerEvents: 'none', wordBreak: 'keep-all' }}>
          {readOnly ? `${userName}의 마을은 아직 비어 있어요. 집·쳇바퀴·새 햄찌가 생기면 여기서 보여요` : '아래 버튼으로 햄찌를 돌봐요 · 위의 코인을 눌러 상점에서 마을을 꾸며요'}
        </Typography>
      )}
    </Box>
  );
}
