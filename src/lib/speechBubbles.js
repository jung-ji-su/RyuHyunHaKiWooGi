// 말풍선 문구·고양이 사진 — 메인화면 고양이(CharacterPet)와 햄찌 마을이 같은 목록을 쓴다.
// 문구는 Firestore couple_config/jisu_hyunha.speechBubbles(메인화면 "말풍선 문구 관리"로 편집)를 읽고, 없으면 아래 기본값.
import { doc, getDoc } from 'firebase/firestore';
import catFat from '../assets/KakaoTalk_20260518_144322853.webp';
import catSmile from '../assets/KakaoTalk_20260518_144429661.webp';
import catTongue from '../assets/KakaoTalk_20260518_145359042.webp';
import catGrumpy from '../assets/KakaoTalk_20260518_144400884.webp';
import catScruff from '../assets/KakaoTalk_20260518_145513803.webp';
import catStatue from '../assets/KakaoTalk_20260518_145131598.webp';

export const SPEECH_BUBBLES = [
  '사랑해 💜',
  '최고야 최고야 💜',
  '빨리 보고 싶으시세소😍',
  '칭찬해주세요 🙏',
  '오늘 하루 어땠으여???',
  '기록 해주세여 제발 ',
  '오늘도 화이팅 하시소!! ✨',
  '류덩이폼미쳤다;;',
  '무능무능',
  '통뼈GOAT현하',
  '크리스티아누 류현하',
  '불가능은 시도하지 않은 사람들의 변명이다.',
  '위대한 일은 힘이 아니라 꾸준함으로 이루어진다.',
  '잘떄 코좀 골지마라 😤',
  '과자는 인류가 만들어낸 최고의 완전식품이다',
  '오래오래 행복하게 지내자❤️',
];
export const CAT_IMAGES = [catFat, catSmile, catTongue, catGrumpy, catScruff, catStatue];
export const randomCatImg = () => CAT_IMAGES[Math.floor(Math.random() * CAT_IMAGES.length)];

let cache = null;                       // 한 번 읽으면 앱이 켜져 있는 동안 재사용(탭 이벤트에서 동기로 쓰기 위해)
export const cachedSpeechBubbles = () => (cache?.length ? cache : SPEECH_BUBBLES);
export async function loadSpeechBubbles(db, coupleId = 'jisu_hyunha') {
  try {
    const snap = await getDoc(doc(db, 'couple_config', coupleId));
    const list = snap.exists() ? snap.data().speechBubbles : null;
    if (Array.isArray(list) && list.length) cache = list.filter((s) => typeof s === 'string' && s.trim());
  } catch { /* 못 읽어도 기본 문구 */ }
  return cachedSpeechBubbles();
}
export const randomPhrase = (list = cachedSpeechBubbles()) => list[Math.floor(Math.random() * list.length)];
