// 정원 꽃 도트 그림(2026-12-09) — 그림 자체는 lib/plantArt.js(도트 엔진을 받아 그리는 순수 모음), 여기서는 data URL <img>(pixelated)로 낸다.
// 꽃 24×32 · 벌레/잡초 · 손님(나비·꿀벌·달팽이) · 요정 · 허수아비·팻말·바람개비 · 물뿌리개.
import { PixCanvas, pixUrl } from './pixelSprites.js';
import { plantKit } from './plantArt.js';

const K = plantKit(PixCanvas);
export const PLANT_W = K.W, PLANT_H = K.H;
// dry 시듦 · dead 죽음 · gold 황금꽃 · frame 식인괴물꽃 입(0~2)·하트꽃 반짝·바나몬 꿈틀
export const plantSprite = (id, stage, { dry = false, dead = false, gold = false, frame = 0 } = {}) => {
  const f = stage === 3 ? (id === 'monster' ? frame % 3 : id === 'heartbloom' || id === 'bananamon' ? frame % 2 : 0) : 0;
  return pixUrl(`plant:${id}:${stage}:${dry ? 1 : 0}${dead ? 'x' : ''}${gold ? 'g' : ''}:${f}`, () => K.variant(id, stage, { dry, dead, gold, frame: f }));
};
export const plantSizes = () => Object.keys(K.SEED_COLOR).flatMap((id) => [0, 1, 2, 3].map((st) => { const s = K.make(id, st, 0); return { id, st, ok: s.w === K.W && s.h === K.H, filled: s.p.some(Boolean) }; }));
export const canSprite = () => pixUrl('wcan', () => K.can());
export const pestSprite = (kind, f = 0) => pixUrl(`pest:${kind}:${f % 2}`, () => (kind === 'weed' ? K.weed(f) : K.bug(f)));
export const guestSprite = (kind, f = 0) => pixUrl(`guest:${kind}:${f % 2}`, () => (K.guestArt[kind] ?? K.guestArt.butterfly)(f));
export const fairySprite = (f = 0) => pixUrl(`fairy:${f % 2}`, () => K.fairy(f));
export const scarecrowSprite = (hat = 'straw') => pixUrl(`scarecrow:${hat}`, () => K.scarecrow(hat));
export const signSprite = () => pixUrl('gsign', () => K.signArt());
export const pinwheelSprite = () => pixUrl('pinwheel', () => K.pinwheel());
export const potSprite = (id, f = 0) => pixUrl(`gpot:${id}:${f}`, () => K.potArt(id, f));
