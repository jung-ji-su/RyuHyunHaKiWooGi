import { keyframes } from '@mui/material/styles';

// 우리 숏폼 — 신나는 버전(중티·부리부리)의 사진 전환 효과. [들어오는 사진, 나가는 사진] 한 쌍씩.
// transform은 전부 장식(애니메이션)용이다. 사진 크기·위치는 inset 0 + cover라 transform이 빠져도 화면이 꽉 찬다.
const P = 'perspective(800px)';

export const TRANSITIONS = [
  // 펀치 줌
  [keyframes`from { transform: scale(1.7) rotate(-8deg); opacity: .2 } to { transform: none; opacity: 1 }`,
   keyframes`to { transform: scale(.5); opacity: 0 }`],
  // 360도 굴러 들어오기 / 굴러 나가기
  [keyframes`from { transform: translateX(115%) rotate(360deg) } to { transform: none }`,
   keyframes`to { transform: translateX(-115%) rotate(-360deg) }`],
  // 좌우로 뒤집기(카드 뒤집듯)
  [keyframes`0%, 50% { transform: ${P} rotateY(-90deg) } 100% { transform: ${P} rotateY(0) }`,
   keyframes`0% { transform: ${P} rotateY(0) } 50%, 100% { transform: ${P} rotateY(90deg) }`],
  // 위아래로 뒤집기
  [keyframes`0%, 50% { transform: ${P} rotateX(90deg) } 100% { transform: ${P} rotateX(0) }`,
   keyframes`0% { transform: ${P} rotateX(0) } 50%, 100% { transform: ${P} rotateX(-90deg) }`],
  // 소용돌이
  [keyframes`from { transform: rotate(720deg) scale(0) } to { transform: none }`,
   keyframes`to { transform: rotate(-360deg) scale(0) }`],
  // 큐브 돌리기
  [keyframes`from { transform-origin: 0% 50%; transform: ${P} translateX(100%) rotateY(90deg) } to { transform-origin: 0% 50%; transform: ${P} translateX(0) rotateY(0) }`,
   keyframes`from { transform-origin: 100% 50%; transform: ${P} translateX(0) rotateY(0) } to { transform-origin: 100% 50%; transform: ${P} translateX(-100%) rotateY(-90deg) }`],
  // 굴러 떨어지기
  [keyframes`0% { transform: translateY(-120%) rotate(-200deg) } 70% { transform: translateY(6%) rotate(6deg) } 100% { transform: none }`,
   keyframes`to { transform: translateY(120%) rotate(140deg) }`],
  // 문 열기
  [keyframes`from { transform-origin: 0% 50%; transform: ${P} rotateY(-110deg) } to { transform-origin: 0% 50%; transform: ${P} rotateY(0) }`,
   keyframes`to { transform: scale(.85); opacity: .2 }`],
  // 스핀 줌 통과
  [keyframes`0% { transform: scale(.05) rotate(-180deg) } 70% { transform: scale(1.15) rotate(8deg) } 100% { transform: none }`,
   keyframes`to { transform: scale(3); opacity: 0 }`],
  // 바람개비(대각선으로 돌며)
  [keyframes`from { transform: translate(-100%, 100%) rotate(-540deg) scale(.3) } to { transform: none }`,
   keyframes`to { transform: translate(100%, -100%) rotate(540deg) scale(.3) }`],
  // 휙 밀기(기울여서)
  [keyframes`from { transform: translateX(100%) skewX(-16deg) } to { transform: none }`,
   keyframes`to { transform: translateX(-60%) skewX(16deg); opacity: .3 }`],
  // 통 굴리기(위아래 한 바퀴)
  [keyframes`from { transform: ${P} rotateX(360deg) scale(.5) } to { transform: ${P} rotateX(0) scale(1) }`,
   keyframes`to { transform: scale(.6); opacity: 0 }`],
  // 흔들며 등장
  [keyframes`0% { transform: scale(1.25) translate(-6%,4%) } 20% { transform: scale(1.2) translate(6%,-4%) } 40% { transform: scale(1.15) translate(-4%,3%) } 60% { transform: scale(1.1) translate(3%,-2%) } 100% { transform: none }`,
   keyframes`to { opacity: 0 }`],
  // 블러 줌
  [keyframes`from { transform: scale(2); filter: blur(14px) } to { transform: none; filter: blur(0) }`,
   keyframes`to { transform: scale(.7); filter: blur(10px); opacity: 0 }`],
];

// 컷 번호 → 전환(연속으로 같은 효과가 안 나오게 섞어서)
export const transitionFor = (cut) => TRANSITIONS[(cut * 5 + Math.floor(cut / TRANSITIONS.length)) % TRANSITIONS.length];
export const TR_SEC = 0.48;
