import { useState, useEffect } from 'react';
import { Box, Typography, Button, Dialog } from '@mui/material';
import { keyframes } from '@mui/material/styles';
import { motion, AnimatePresence } from 'framer-motion';
import { alpha, B } from '../lib/constants';
import { SHOP_TABS, MAX_EXTRA_PETS, PET_NAME_MAX, coinsOf, ownedOf, petsOf, priceOf, cleanersOf, hamsterCountOf, cleanPetName, purchaseItem, villageOf, LOOK_KINDS, SKIN_OF, skinOf, itemOf, shopItemsFor, onSale, WEAR_PARTS, WEAR_PART_LABEL, outfitOf, babyOutfitOf, outfitKey, putOn, takeOff, cleanOutfit } from '../lib/hamsterEconomy';
import { SkyArt } from './VillageDecor';
import { hpVars } from '../lib/hpSkins';
import { seasonIdOf } from '../lib/seasonEvent';
import { RoomSwatch } from './VillageRoom';
import { DIM, PHOTO_AR } from './villageDecorData';
import houseImg from '../assets/village/house.webp';
import wheelImg from '../assets/village/wheel.webp';
import { houseSprite, wheelSprite, objSprite, OBJ_SIZE, PIXEL_IMG, dressedSprite, stageSprite, walkSprite } from '../lib/pixelSprites';
import PixelObj from './PixelObject';
import { seasonOf, saleLabel } from '../lib/seasonEvent';
import { SEEDS, GARDEN, GDECO, gardenOf, buySeed, buyGardenDeco, harvestCoinOf } from '../lib/garden';
import { lvOf } from '../lib/farm';
import { LockTag } from './FarmLevel';
import { LOCKED_IMG } from '../lib/farmSprites';
import useBuyConfirm from './BuyConfirm';
import { plantSprite, scarecrowSprite, signSprite, pinwheelSprite } from '../lib/plantSprites';
import { HorrorBadge } from '../escape/horror/art';
import { ParkBadge } from '../escape/park/art';
import { TrainBadge } from '../escape/train/art';
import { OsteriaBadge } from '../escape/osteria/art';
import { BeaconBadge } from '../escape/beacon/art';

// ── CSS로 그린 아이템/코인 (이모지 대신) ─────────────────────────────
const GOLD = '#F5B731', GOLD_DK = '#C98A12';

export function CoinIcon({ size = 16 }) {
  return (
    <Box aria-hidden="true" sx={{
      width: size, height: size, flexShrink: 0, borderRadius: '50%', position: 'relative',
      background: `radial-gradient(circle at 35% 30%, #FFE08A 0%, ${GOLD} 55%, ${GOLD_DK} 100%)`,
      boxShadow: `inset 0 0 0 ${Math.max(1, size / 10)}px ${GOLD_DK}`,
      '&::after': { content: '""', position: 'absolute', inset: '26%', borderRadius: '50%', border: `${Math.max(1, size / 12)}px solid ${GOLD_DK}`, opacity: 0.55 },
    }} />
  );
}

const wobbleKf = keyframes`0%, 100% { transform: rotate(-1.1deg) translateY(0); } 50% { transform: rotate(1.1deg) translateY(-1px); }`;

// 마을에서도 같은 그림을 쓴다(export). 사진(누끼 WebP) — s = 배율, 크기는 px로 직접(transform: scale 금지 — iPhone에서 탭 뒤 scale이 빠져
// 집이 쪼그라들던 버그, 2026-12-03). 기준 크기: 집 44×(44/비율), 쳇바퀴 (44×비율)×44. 다크 테마는 .hv-photo로 톤을 낮춘다.
export function HouseArt({ s = 1 }) {
  const w = 44 * s, px = houseSprite();   // 2026-12-07 도트 그림(실패하면 예전 사진)
  return <Box component="img" src={px || houseImg} alt="" aria-hidden="true" draggable={false} className="hv-photo" sx={{ ...PIXEL_IMG, width: w, height: w / PHOTO_AR.house, imageRendering: px ? 'pixelated' : 'auto' }} />;
}

// 쳇바퀴: 사진이 비스듬한 원근이라 원판만 2D로 돌리면 원통이 통째로 구르는 것처럼 어색했다(시험해 봄) → 누가 타면 미세하게 흔들린다.
export function WheelArt({ spin = false, s = 1 }) {
  const h = 44 * s, [f, setF] = useState(0), px = wheelSprite(f);
  // 도트 쳇바퀴: 누가 타면 바퀴살이 돈다(4프레임). 움직임 줄이기 설정이면 멈춤.
  useEffect(() => {
    if (!spin || (typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches)) return undefined;
    const t = setInterval(() => setF((n) => (n + 1) % 4), 90);
    return () => clearInterval(t);
  }, [spin]);
  return (
    <Box component="img" src={px || wheelImg} alt="" aria-hidden="true" draggable={false} className="hv-photo" sx={{ display: 'block', width: h * PHOTO_AR.wheel, height: h, userSelect: 'none', pointerEvents: 'none', transformOrigin: '50% 92%',
      imageRendering: px ? 'pixelated' : 'auto', '@media (prefers-reduced-motion: no-preference)': spin && !px ? { animation: `${wobbleKf} 0.24s ease-in-out infinite` } : undefined }} />
  );
}

export function BroomArt({ s = 1 }) {   // 도트 빗자루(2026-12-07), s = 배율(px로 곱함)
  return <Box component="img" src={objSprite('broom')} alt="" aria-hidden="true" draggable={false} sx={{ ...PIXEL_IMG, width: 44 * s, height: 40 * s }} />;
}

function TicketArt() {
  return (
    <Box aria-hidden="true" sx={{ position: 'relative', width: 46, height: 30, mt: '5px',
      background: `radial-gradient(circle at 0 50%, transparent 5px, #F4A8C2 5.5px) left / 51% 100% no-repeat, radial-gradient(circle at 100% 50%, transparent 5px, #F4A8C2 5.5px) right / 51% 100% no-repeat`,
      borderRadius: '4px' }}>
      <Box sx={{ position: 'absolute', left: '34%', top: 5, bottom: 5, borderLeft: '2px dashed rgba(255,255,255,0.85)' }} />
      <Box sx={{ position: 'absolute', right: 8, top: '50%', width: 9, height: 9, mt: '-4.5px', borderRadius: '50%', bgcolor: 'rgba(255,255,255,0.9)' }} />
    </Box>
  );
}


const ART = { house: HouseArt, wheel: WheelArt, cleaner: BroomArt, ticket: TicketArt };
const FREE = { wall: { id: 'worn', cat: 'wall', name: '낡은 벽지 (기본)', desc: '빛바래고 군데군데 벗겨진 벽지.', free: true }, floor: { id: 'worn', cat: 'floor', name: '낡은 마루 (기본)', desc: '긁히고 얼룩진 오래된 마루.', free: true }, door: { id: 'worn', cat: 'door', name: '낡은 문 (기본)', desc: '칠이 벗겨진 오래된 문.', free: true }, bg: { id: 'day', cat: 'bg', name: '기본 하늘', desc: '시간에 따라 아침·낮·저녁·밤 하늘로 바뀌어요.', free: true }, hp: { id: 'basic', cat: 'hp', name: '하늘 도트 (기본)', desc: '하늘색 도트 배경에 점선 창, 처음 홈피 그대로.', free: true } };

// 홈피 스킨 미리보기 — 작은 홈피(무늬 배경 + 제목 줄 + 창). 색은 그 스킨의 --hpl/--hpd 변수를 이 상자에만 깐다(밝은/어두운 화면 자동)
function HpSwatch({ id, box }) {
  const w = box, h = Math.round(box * 0.93);
  return (
    <Box className="cy-home" aria-hidden="true" style={hpVars(id, seasonIdOf())} sx={{ width: w, height: h, borderRadius: '10px', p: '5px', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: '3px', border: '1px solid var(--cy-line)' }}>
      <Box sx={{ height: 5, width: '62%', borderRadius: '3px', bgcolor: 'var(--cy-title)' }} />
      <Box className="cy-frame" sx={{ flex: 1, p: '2px', boxSizing: 'border-box', borderRadius: '5px', display: 'flex' }}>
        <Box className="cy-inner" sx={{ flex: 1, borderWidth: '1.5px', borderRadius: '3px', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', p: '3px', gap: '2px' }}>
          <Box sx={{ height: 3, width: '70%', borderRadius: '2px', bgcolor: 'var(--cy-sub)' }} />
          <Box sx={{ height: 3, width: '45%', borderRadius: '2px', bgcolor: 'var(--cy-muted)' }} />
        </Box>
      </Box>
    </Box>
  );
}

// 상점 미리보기 그림(box × box 칸) — 물건은 자연 크기를 칸에 맞춰 줄이고, 벽지·바닥·배경은 마을과 같은 그림을 작게, 옷은 "내 햄찌가 입은 모습"으로
export function Thumb({ it, box = 56, stageName = '햄찌' }) {
  if (it.id === 'badge_horror') return <HorrorBadge size={Math.round(box * 0.78)} />;
  if (it.id === 'badge_park') return <ParkBadge size={Math.round(box * 0.7)} />;
  if (it.id === 'badge_train') return <TrainBadge size={Math.round(box * 0.7)} />;
  if (it.id === 'badge_osteria') return <OsteriaBadge size={Math.round(box * 0.72)} />;
  if (it.id === 'badge_beacon') return <BeaconBadge size={Math.round(box * 0.72)} />;
  if (it.cat === 'wear') { const sn = it.baby ? '아기햄찌' : stageName, src = dressedSprite(sn, { [it.part]: it.id }) || stageSprite(sn); return <Box component="img" src={src} alt="" draggable={false} sx={{ ...PIXEL_IMG, width: box, height: box }} />; }
  if (it.cat === 'floor' || it.cat === 'wall' || it.cat === 'door') return <RoomSwatch kind={it.cat} id={it.id} w={Math.round(box * 0.42)} h={Math.round(box * 0.39)} />;
  if (it.cat === 'hp') return <HpSwatch id={it.id} box={box} />;
  if (it.cat === 'bg') return <Box sx={{ position: 'relative', width: box, height: box * 0.93, borderRadius: '12px', overflow: 'hidden' }}><SkyArt id={it.id} /></Box>;
  if ((it.slot || it.cat === 'skin' || SKIN_OF.includes(it.id) || it.id === 'baby_bottle' || it.id === 'gold_key') && OBJ_SIZE[it.id]) {   // 도트 물건·가구 — 칸에 맞춰 줄인다(키울 땐 최대 1.4배)
    const [w0, h0] = OBJ_SIZE[it.id], sc = Math.min((box * 0.86) / (w0 * 2), (box * 0.8) / (h0 * 2), 1.4);
    return <PixelObj id={it.id} s={sc} lit={0.4} />;
  }
  const Art = ART[it.id], k = box / 56;
  if (!Art) return null;   // 그림이 없는 상품이 생겨도 상점 전체가 멈추지 않게
  return it.id === 'house' || it.id === 'wheel' ? <Art s={k} /> : <Box sx={{ width: 46 * k, display: 'flex', justifyContent: 'center' }}><Art /></Box>;
}

// ── 코인 표시(햄찌 화면 상단) ────────────────────────────────────────
export function CoinPill({ coins, gain, onClick }) {
  return (
    <Box component="button" type="button" onClick={onClick} aria-label={`보유 코인 ${coins}개, 상점 열기`}
      sx={{
        position: 'relative', display: 'inline-flex', alignItems: 'center', gap: '6px', minHeight: 44, px: '12px',
        border: `1.5px solid ${alpha(GOLD_DK, '55')}`, borderRadius: '999px', cursor: 'pointer',
        bgcolor: alpha(GOLD, '1f'), color: B.dark, font: 'inherit',
      }}>
      <CoinIcon size={18} />
      <Typography component="span" sx={{ fontFamily: "'Jua',sans-serif", fontSize: '1rem', lineHeight: 1, color: B.dark }}>{coins.toLocaleString()}</Typography>
      <AnimatePresence>
        {gain && (
          <motion.span key={gain.key}
            initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: -14 }} exit={{ opacity: 0, y: -22 }} transition={{ duration: 0.5 }}
            style={{ position: 'absolute', right: 8, top: 2, fontFamily: "'Jua',sans-serif", fontSize: '0.8rem', color: GOLD_DK, fontWeight: 700, pointerEvents: 'none' }}>
            +{gain.n}
          </motion.span>
        )}
      </AnimatePresence>
    </Box>
  );
}

const ERR = {
  coins: '코인이 모자라요.', owned: '이미 가지고 있어요.', cleanerFull: '청소부는 햄찌 수만큼만 둘 수 있어요.', full: `가족이 가득 찼어요 (추가 ${MAX_EXTRA_PETS}마리까지).`,
  name: '이름을 지어주세요.', dead: '햄찌가 떠나 있어서 지금은 살 수 없어요.', nodata: '데이터를 아직 못 불러왔어요.', unknown: '없는 상품이에요.', retired: '이제 팔지 않는 상품이에요.', season: '지금은 팔지 않는 시즌 상품이에요.',
};

// ── 상점 모달(2026-12-08 모바일 정리) ─────────────────────────────────
// 탭(가로 스크롤) → 3열 타일(그림·이름·가격, 가격 오름차순) → 누르면 상세 팝업(설명·구매/적용). 드레스룸 탭은 사기 전에 내 햄찌에게 입혀 본다.
const font = "'Noto Sans KR',sans-serif", jua = "'Jua',sans-serif";
const btnSx = (on = true) => ({ minHeight: 48, borderRadius: '14px', fontFamily: jua, fontSize: '1rem', bgcolor: on ? B.pants : 'transparent', color: on ? '#fff' : B.pants, border: on ? 'none' : `1.5px solid ${alpha(B.pants, '66')}`,
  '&:hover': { bgcolor: on ? B.pantsHover : alpha(B.pants, '10') }, '&.Mui-disabled': { bgcolor: alpha(B.dark, '10'), color: alpha(B.dark, '88'), border: 'none' } });
const reduceMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

function PriceTag({ n, size = '0.86rem' }) {
  return <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}><CoinIcon size={13} /><Typography component="span" sx={{ fontFamily: jua, fontSize: size, color: B.dark, lineHeight: 1 }}>{n}</Typography></Box>;
}

export function ShopDialog({ open, onClose, db, docRef, userName, me, today, onPurchased, onEquip, onWear, stageName = '햄찌', initialTab = 'object' }) {
  const [tab, setTab] = useState(initialTab);
  const [detail, setDetail] = useState(null);   // 상세 팝업에 띄운 아이템
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);         // { ok, text } — 팝업 안 안내
  const coins = coinsOf(me), owned = ownedOf(me), pets = petsOf(me).filter((p) => !p.born), cleaners = cleanersOf(me), hamsters = hamsterCountOf(me);
  const dead = !!me?.isDead;
  const wearStage = STAGE_OK.includes(stageName) ? stageName : '아기햄찌';   // 알 단계는 아기햄찌 모습으로 미리 본다
  const [wasOpen, setWasOpen] = useState(open);   // 열릴 때마다 처음 탭으로(렌더 중 조정 — effect에서 setState하지 않게)
  if (open !== wasOpen) { setWasOpen(open); if (open) { setTab(initialTab); setDetail(null); setMsg(null); } }

  const close = () => { if (busy) return; setDetail(null); setName(''); setMsg(null); onClose(); };
  const priceFor = (it) => (it.free ? 0 : priceOf(it.id, pets.length, cleaners) ?? 0);
  const vlook = villageOf(me), myOutfit = outfitOf(me), myBaby = babyOutfitOf(me);
  const [wearWho, setWearWho] = useState('me');   // 드레스룸: 내 햄찌 | 아기 햄찌(입양 햄찌들이 같이 입는 아기 옷장)
  // 아이템 하나의 상태 — 타일·팝업이 같은 판단을 쓴다
  const infoOf = (it) => {
    const price = priceFor(it), has = !!it.free || (it.unique && owned.includes(it.id));
    // 집·쳇바퀴·침대 모양(skin): 산 모양은 [적용하기], 기본 물건도 다른 모양을 하나라도 가졌으면 [적용하기]로 기본 모양으로 돌린다
    const baseHasSkins = SKIN_OF.includes(it.id) && owned.some((x) => itemOf(x)?.of === it.id);
    const equipKind = it.cat === 'wear' ? 'wear' : it.cat === 'skin' || baseHasSkins ? 'skin' : LOOK_KINDS.includes(it.cat) ? it.cat : it.slot ? 'object' : null;
    const on = equipKind === 'skin' ? skinOf(vlook, it.cat === 'skin' ? it.of : it.id) === it.id : equipKind === 'wear' ? Object.values(it.baby ? myBaby : myOutfit).includes(it.id) : LOOK_KINDS.includes(equipKind) ? vlook[equipKind] === it.id : equipKind === 'object' ? !vlook.off.includes(it.id) : false;
    const full = (it.id === 'ticket' && pets.length >= MAX_EXTRA_PETS) || (it.id === 'cleaner' && cleaners >= hamsters);
    const ended = !it.free && !onSale(it);
    const state = has && !equipKind ? '보유 중' : full ? '가득 참' : ended && !has ? '판매 끝' : null;
    return { price, has, equipKind, on, full, state, short: !has && !full && coins < price };
  };
  const limitedNow = (i) => (i.season && onSale(i) && !owned.includes(i.id) ? 1 : 0);   // 계절 한정(판매 중, 아직 안 삼)은 맨 앞
  const seasonNow = seasonOf();
  const HOME_ORDER = { house: 0, wheel: 1, bed: 2 };   // 집·바퀴·침대 탭: 종류별로 묶고 그 안에서 가격순
  const listFor = (cat) => [...(FREE[cat] ? [FREE[cat]] : []), ...shopItemsFor(cat, owned).filter((i) => !(i.id === 'gold_key' && vlook.room2))].sort((a, b) => (limitedNow(b) - limitedNow(a)) || (cat === 'home' ? HOME_ORDER[a.of ?? a.id] - HOME_ORDER[b.of ?? b.id] : 0) || priceFor(a) - priceFor(b));   // 가격 오름차순(기본 무료가 맨 앞)

  const buyOne = async (id, nm = '') => {
    const r = await purchaseItem(db, docRef, userName, id, nm, today);
    if (r.user) onPurchased(r.user);   // 성공이든 실패든 서버의 최신 상태로 맞춘다
    return r;
  };
  const buy = async (it) => {
    if (busy) return;
    setBusy(true); setMsg(null);
    try {
      const r = await buyOne(it.id, name);
      if (r.ok) { setMsg({ ok: true, text: it.id === 'ticket' ? `${cleanPetName(name)}가 가족이 됐어요!` : it.cat === 'wear' ? '구매했어요! 바로 입었어요 👕' : '구매했어요!' }); setName(''); }
      else setMsg({ ok: false, text: ERR[r.error] ?? '구매하지 못했어요.' });
    } catch (e) {
      console.error('구매 오류:', e);
      setMsg({ ok: false, text: '구매하지 못했어요. 코인은 그대로예요. 잠시 후 다시 시도해 주세요.' });
    }
    setBusy(false);
  };

  return (
    <Dialog open={open} onClose={close} fullWidth maxWidth="xs"
      PaperProps={{ sx: { m: '10px', width: 'calc(100% - 20px)', height: 'calc(100% - 20px)', maxHeight: 'calc(100% - 20px)', display: 'flex', flexDirection: 'column', borderRadius: '20px', bgcolor: B.cream, backgroundImage: 'none', overflow: 'hidden' } }}>
      {/* 머리: 제목 · 코인 · 닫기 */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px', p: '12px 10px 8px 16px', flexShrink: 0 }}>
        <Typography sx={{ fontFamily: jua, fontSize: '1.2rem', color: B.pants, flex: 1 }}>햄찌 상점</Typography>
        <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: '6px', px: '12px', height: 34, borderRadius: '999px', bgcolor: alpha(GOLD, '1f'), border: `1.5px solid ${alpha(GOLD_DK, '55')}` }}>
          <CoinIcon size={18} /><Typography sx={{ fontFamily: jua, fontSize: '1rem', color: B.dark }}>{coins.toLocaleString()}</Typography>
        </Box>
        <Box component="button" type="button" aria-label="상점 닫기" onClick={close} sx={{ width: 44, height: 44, border: 'none', borderRadius: '50%', bgcolor: 'transparent', color: alpha(B.dark, 'aa'), fontSize: '1.3rem', cursor: 'pointer' }}>✕</Box>
      </Box>
      {/* 카테고리 탭 — 가로로 밀어서 */}
      <Box role="tablist" sx={{ display: 'flex', gap: '6px', px: '12px', pb: '10px', overflowX: 'auto', flexShrink: 0, scrollbarWidth: 'none', '&::-webkit-scrollbar': { display: 'none' } }}>
        {SHOP_TABS.map((tb) => {
          const on = tab === tb.id;
          return (
            <Box key={tb.id} component="button" type="button" role="tab" aria-selected={on} onClick={() => { if (!busy) setTab(tb.id); }}
              sx={{ flexShrink: 0, minHeight: 40, px: '14px', borderRadius: '999px', cursor: 'pointer', fontFamily: jua, fontSize: '0.92rem', WebkitTapHighlightColor: 'transparent',
                border: `1.5px solid ${on ? B.pants : alpha(B.dark, '1c')}`, bgcolor: on ? B.pants : B.surface, color: on ? '#fff' : B.dark }}>
              {tb.id === 'wear' ? '👗 ' : tb.id === 'seed' ? '🌱 ' : ''}{tb.label}
            </Box>
          );
        })}
      </Box>
      {dead && <Typography sx={{ fontSize: '0.8rem', color: B.error, px: '16px', pb: '8px', fontFamily: font }}>햄찌가 떠나 있는 동안은 살 수 없어요. 되살린 뒤에 다시 와주세요.</Typography>}
      <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto', px: '12px', pb: '16px', WebkitOverflowScrolling: 'touch' }}>
        {tab === 'wear' ? (
          <>
            <Box role="radiogroup" aria-label="누구 옷장" sx={{ display: 'flex', gap: '6px', mb: '8px' }}>
              {[['me', '🐹 내 햄찌'], ['baby', '👶 아기 햄찌']].map(([k, t]) => (
                <Box key={k} component="button" type="button" role="radio" aria-checked={wearWho === k} onClick={() => { if (!busy) setWearWho(k); }}
                  sx={{ flex: 1, minHeight: 40, borderRadius: '12px', cursor: 'pointer', fontFamily: jua, fontSize: '0.9rem', border: `1.5px solid ${wearWho === k ? B.pants : alpha(B.dark, '1c')}`, bgcolor: wearWho === k ? alpha(B.pants, '18') : B.surface, color: wearWho === k ? B.pants : B.dark }}>{t}</Box>
              ))}
            </Box>
            <DressingRoom key={wearWho} me={me} stageName={wearWho === 'baby' ? '아기햄찌' : wearStage} isEgg={wearWho === 'me' && !STAGE_OK.includes(stageName)} owned={owned} coins={coins} myOutfit={wearWho === 'baby' ? myBaby : myOutfit} dead={dead} busy={busy} setBusy={setBusy}
              items={listFor('wear').filter((i) => !!i.baby === (wearWho === 'baby'))} priceFor={priceFor} buyOne={buyOne} onWear={(o, bought) => onWear?.(o, bought, wearWho === 'baby')} />
          </>
        ) : tab === 'seed' ? (
          <SeedShop me={me} coins={coins} dead={dead} busy={busy} setBusy={setBusy} onBuy={(id, n) => buySeed(db, docRef, userName, id, n)} onBuyDeco={(id) => buyGardenDeco(db, docRef, userName, id)} onBought={(r) => onPurchased({ coins: r.coins, garden: r.garden })} />
        ) : (
          <>
          {seasonNow && listFor(tab).some((i) => i.season === seasonNow.id && onSale(i)) && (
            <Typography sx={{ fontSize: '0.78rem', fontWeight: 700, color: '#C2185B', fontFamily: font, mb: '8px', px: '2px' }}>{seasonNow.emoji} {seasonNow.name} 한정 판매 중 · {Number(seasonNow.end.slice(5, 7))}/{Number(seasonNow.end.slice(8))}까지</Typography>
          )}
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '8px' }}>
            {listFor(tab).map((it) => {
              const f = infoOf(it);
              return (
                <Tile key={it.id} it={it} stageName={wearStage} onClick={() => { setMsg(null); setName(''); setDetail(it); }}
                  badge={f.has && f.on && f.equipKind ? (f.equipKind === 'object' ? '놓임' : '사용 중') : f.has && f.equipKind ? '보유' : f.state}
                  price={f.has || f.state ? null : f.price} dim={!!f.state && !f.has} sel={f.has && f.on && !!f.equipKind}
                  extra={it.id === 'ticket' ? `${pets.length}/${MAX_EXTRA_PETS}` : it.id === 'cleaner' ? `${cleaners}/${hamsters}` : it.season && !f.has ? saleLabel(it.season) || null : null} />
              );
            })}
          </Box>
          </>
        )}
      </Box>

      {/* 상세 팝업 — 설명은 여기서만 */}
      <Dialog open={!!detail} onClose={() => { if (!busy) setDetail(null); }} fullWidth maxWidth="xs"
        PaperProps={{ sx: { m: '16px', width: 'calc(100% - 32px)', borderRadius: '20px', bgcolor: B.cream, backgroundImage: 'none' } }}>
        {detail && (() => {
          const it = detail, f = infoOf(it);
          const act = f.has && f.equipKind;
          return (
            <Box sx={{ p: '20px 18px 16px', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
              <Box sx={{ width: 150, height: 140, borderRadius: '18px', bgcolor: alpha(B.lavender, '55'), display: 'flex', alignItems: 'center', justifyContent: 'center', mb: '12px', overflow: 'hidden' }}>
                <Thumb it={it} box={118} stageName={wearStage} />
              </Box>
              <Typography sx={{ fontFamily: jua, fontSize: '1.25rem', color: B.dark, lineHeight: 1.3 }}>{it.name}</Typography>
              {it.cat === 'wear' && <Typography sx={{ fontSize: '0.72rem', color: alpha(B.dark, '99'), fontFamily: font }}>{WEAR_PART_LABEL[it.part]}</Typography>}
              <Typography sx={{ fontSize: '0.9rem', color: alpha(B.dark, 'cc'), lineHeight: 1.55, fontFamily: font, wordBreak: 'keep-all', mt: '6px', mb: '10px' }}>{it.desc}</Typography>
              {(it.id === 'ticket' || it.id === 'cleaner') && <Typography sx={{ fontSize: '0.78rem', color: alpha(B.dark, 'aa'), fontFamily: font, mb: '8px' }}>{it.id === 'ticket' ? `가족 햄찌 ${pets.length}/${MAX_EXTRA_PETS}` : `청소부 ${cleaners}/${hamsters}`}</Typography>}
              {!f.has && !f.state && <Box sx={{ mb: '12px' }}><PriceTag n={f.price} size="1.15rem" /></Box>}
              {!act && !f.state && it.id === 'ticket' && (
                <Box sx={{ width: '100%', mb: '10px', textAlign: 'left' }}>
                  <Typography component="label" htmlFor="pet-name" sx={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: B.dark, mb: '4px', fontFamily: font }}>새 햄찌 이름 (최대 {PET_NAME_MAX}자)</Typography>
                  <Box component="input" id="pet-name" value={name} maxLength={PET_NAME_MAX * 2} placeholder="이름을 지어주세요" autoComplete="off"
                    onChange={(e) => setName(Array.from(e.target.value).slice(0, PET_NAME_MAX).join(''))}
                    sx={{ width: '100%', boxSizing: 'border-box', minHeight: 44, px: '12px', borderRadius: '10px', border: `1.5px solid ${alpha(B.dark, '33')}`, bgcolor: B.surface, color: B.dark, fontSize: '1rem', fontFamily: font, outline: 'none', '&:focus': { borderColor: B.pants } }} />
                </Box>
              )}
              {msg && <Typography role="status" sx={{ fontSize: '0.88rem', fontWeight: 700, mb: '10px', color: msg.ok ? B.green : B.error, fontFamily: font }}>{msg.text}</Typography>}
              <Box sx={{ display: 'flex', gap: '8px', width: '100%' }}>
                <Button onClick={() => setDetail(null)} disabled={busy} sx={{ ...btnSx(false), flex: 1 }}>닫기</Button>
                {act ? (
                  <Button disabled={busy || (f.equipKind !== 'object' && f.equipKind !== 'wear' && f.on)} sx={{ ...btnSx(!(f.on && (f.equipKind === 'object' || f.equipKind === 'wear'))), flex: 1.6 }}
                    onClick={() => { if (f.equipKind === 'wear') { const cur = it.baby ? myBaby : myOutfit; onWear?.(f.on ? takeOff(cur, it.id) : putOn(cur, it.id), [], !!it.baby); } else onEquip?.(f.equipKind, it.id); }}>
                    {f.equipKind === 'object' ? (f.on ? '치우기' : '놓기') : f.equipKind === 'wear' ? (f.on ? '벗기' : '입기') : f.on ? '사용 중' : '적용하기'}
                  </Button>
                ) : (
                  <Button disabled={!!f.state || f.short || dead || busy || (it.id === 'ticket' && !cleanPetName(name))} onClick={() => buy(it)} sx={{ ...btnSx(true), flex: 1.6 }}>
                    {busy ? '구매 중…' : f.state ?? (f.short ? `${f.price - coins}코인 부족` : `${f.price}코인에 구매`)}
                  </Button>
                )}
              </Box>
              {it.cat === 'wear' && !act && !f.state && <Button onClick={() => { setDetail(null); setWearWho(it.baby ? 'baby' : 'me'); setTab('wear'); }} sx={{ mt: '6px', minHeight: 44, fontFamily: font, fontSize: '0.82rem', color: B.pants }}>👗 드레스룸에서 입어 보기</Button>}
            </Box>
          );
        })()}
      </Dialog>
    </Dialog>
  );
}
const STAGE_OK = ['아기햄찌', '햄찌', '통통햄찌', '왕햄찌', '전설햄찌'];

// 타일: 그림 + 이름 한 줄 + 가격(또는 상태). 설명은 팝업에서만.
// 씨앗 가게(2026-12-09) — 정원에 심을 씨앗. 여러 개 살 수 있는 소모품이라 다른 탭(한 번 사면 끝)과 따로 그린다. 구매는 buySeed 트랜잭션.
const SEED_ERR = { coins: '코인이 모자라요', full: `씨앗은 종류마다 ${GARDEN.seedMax}개까지 가질 수 있어요`, dead: '햄찌가 떠나 있는 동안은 살 수 없어요' };
const DECO_IMG = { scarecrow: [() => scarecrowSprite(), 40, 60], sign: [() => signSprite(), 55, 40], pinwheel: [() => pinwheelSprite(), 40, 40] };
function SeedShop({ me, coins, dead, busy, setBusy, onBuy, onBuyDeco, onBought }) {
  const [sel, setSel] = useState(null), [msg, setMsg] = useState(null);
  const [confirmBuy, buyAsk] = useBuyConfirm(coins);
  const g = gardenOf(me), s = SEEDS.find((x) => x.id === sel && !x.hybrid);
  const buyDeco = async (d) => {
    if (busy) return;
    setBusy(true); setMsg(null);
    try { const r = await onBuyDeco(d.id); if (r.ok) { onBought(r); setMsg({ ok: true, text: `${d.emoji} ${d.name}을(를) 정원에 세웠어요!` }); } else setMsg({ ok: false, text: r.error === 'owned' ? '이미 있어요' : SEED_ERR[r.error] ?? '살 수 없어요' }); }
    catch (e) { console.error('정원 꾸미기 구매 오류:', e); setMsg({ ok: false, text: '구매하지 못했어요. 잠시 후 다시 해 주세요' }); }
    setBusy(false);
  };
  const buy = async (n) => {
    if (busy || !s) return;
    setBusy(true); setMsg(null);
    try { const r = await onBuy(s.id, n); if (r.ok) { onBought(r); setMsg({ ok: true, text: `${s.emoji} ${s.name} 씨앗 ${n}개를 샀어요!` }); } else setMsg({ ok: false, text: SEED_ERR[r.error] ?? '살 수 없어요' }); }
    catch (e) { console.error('씨앗 구매 오류:', e); setMsg({ ok: false, text: '구매하지 못했어요. 잠시 후 다시 해 주세요' }); }
    setBusy(false);
  };
  return (
    <>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '8px' }}>
        {SEEDS.filter((x) => !x.hybrid).map((x) => { const lock = lvOf(g.xp) < x.lv; return (
          <Box key={x.id} component="button" type="button" disabled={lock} onClick={() => { setSel(x.id); setMsg(null); }} aria-pressed={sel === x.id}
            sx={{ position: 'relative', minHeight: 128, p: '8px 4px', borderRadius: '14px', cursor: 'pointer', border: `2px solid ${sel === x.id ? B.pants : alpha(B.dark, '14')}`, bgcolor: B.surface, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px' }}>
            <Box component="img" src={plantSprite(x.id, 3)} alt="" sx={{ ...PIXEL_IMG, width: 45, height: 60, ...(lock ? LOCKED_IMG : {}) }} />
            <Typography sx={{ fontFamily: jua, fontSize: '0.84rem', color: lock ? alpha(B.dark, '66') : B.dark, lineHeight: 1.2 }}>{lock ? '???' : x.name}</Typography>
            {lock ? <LockTag lv={x.lv} /> : <PriceTag n={x.price} size="0.8rem" />}
            {g.seeds[x.id] > 0 && <Box component="span" sx={{ position: 'absolute', top: 4, right: 4, px: '6px', borderRadius: '8px', bgcolor: alpha('#5cb85c', '22'), color: '#2e7d32', fontFamily: font, fontSize: '0.66rem', fontWeight: 800 }}>×{g.seeds[x.id]}</Box>}
          </Box>
        ); })}
      </Box>
      {s && (
        <Box sx={{ mt: '12px', p: '12px', borderRadius: '14px', border: `1.5px solid ${alpha(B.pants, '44')}`, bgcolor: alpha(B.pants, '0a') }}>
          <Box sx={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <Box sx={{ display: 'flex', gap: '2px', alignItems: 'flex-end' }}>{[0, 1, 2, 3].map((st) => <Box key={st} component="img" src={plantSprite(s.id, st)} alt="" sx={{ ...PIXEL_IMG, width: 24, height: 32 }} />)}</Box>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography sx={{ fontFamily: jua, fontSize: '1rem', color: B.dark }}>{s.emoji} {s.name}</Typography>
              <Typography sx={{ fontSize: '0.74rem', color: alpha(B.dark, 'aa'), fontFamily: font }}>물 {s.need}번이면 꽃 · 수확 +{harvestCoinOf(s.id)}코인</Typography>
            </Box>
          </Box>
          <Typography sx={{ mt: '6px', fontSize: '0.78rem', color: B.dark, fontFamily: font }}>{s.desc}</Typography>
          <Box sx={{ display: 'flex', gap: '8px', mt: '10px' }}>
            {[1, 3].map((n) => (
              <Button key={n} fullWidth onClick={() => confirmBuy(`${s.name} 씨앗 ${n}개`, s.price * n, () => buy(n))} disabled={busy || dead || coins < s.price * n} sx={{ ...btnSx(n === 1), minHeight: 46 }}>
                {n}개 사기 · <CoinIcon size={13} />&nbsp;{s.price * n}
              </Button>
            ))}
          </Box>
          {msg && <Typography sx={{ mt: '8px', fontSize: '0.8rem', fontWeight: 700, color: msg.ok ? '#2e7d32' : B.error, fontFamily: font }}>{msg.text}</Typography>}
        </Box>
      )}
      <Typography sx={{ mt: '16px', mb: '6px', fontFamily: jua, fontSize: '0.95rem', color: B.dark }}>🧑‍🌾 정원 꾸미기</Typography>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '8px' }}>
        {GDECO.map((d) => { const have = g.deco.includes(d.id), [img, w, h] = DECO_IMG[d.id]; return (
          <Box key={d.id} sx={{ p: '8px 4px', borderRadius: '14px', border: `2px solid ${alpha(B.dark, '14')}`, bgcolor: B.surface, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px' }}>
            <Box sx={{ height: 60, display: 'flex', alignItems: 'flex-end' }}><Box component="img" src={img()} alt="" sx={{ ...PIXEL_IMG, width: w, height: h }} /></Box>
            <Typography sx={{ fontFamily: jua, fontSize: '0.84rem', color: B.dark, lineHeight: 1.2 }}>{d.name}</Typography>
            <Typography sx={{ fontSize: '0.66rem', color: alpha(B.dark, 'aa'), fontFamily: font, textAlign: 'center', lineHeight: 1.3, minHeight: 34 }}>{d.desc}</Typography>
            <Button fullWidth onClick={() => confirmBuy(d.name, d.price, () => buyDeco(d))} disabled={have || busy || dead || coins < d.price} sx={{ ...btnSx(false), minHeight: 40, fontSize: '0.78rem' }}>{have ? '세워 뒀어요' : <>사기 · <CoinIcon size={12} />&nbsp;{d.price}</>}</Button>
          </Box>
        ); })}
      </Box>
      {msg && !s && <Typography role="status" sx={{ mt: '8px', fontSize: '0.8rem', fontWeight: 700, color: msg.ok ? '#2e7d32' : B.error, fontFamily: font }}>{msg.text}</Typography>}
      {buyAsk}
    </>
  );
}

function Tile({ it, stageName, onClick, badge, price, dim, sel, extra, tried = false }) {
  return (
    <Box component="button" type="button" onClick={onClick} aria-label={`${it.name}${price != null ? `, ${price}코인` : badge ? `, ${badge}` : ''}`}
      sx={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', p: '8px 4px 8px', minWidth: 0, borderRadius: '16px', cursor: 'pointer', font: 'inherit', WebkitTapHighlightColor: 'transparent',
        bgcolor: B.surface, border: `2px solid ${tried ? '#FF6B9D' : sel ? alpha(B.pants, '88') : alpha(B.dark, '10')}`, opacity: dim ? 0.55 : 1 }}>
      <Box sx={{ width: '100%', aspectRatio: '1 / 0.92', borderRadius: '12px', bgcolor: alpha(B.lavender, '55'), display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        <Thumb it={it} box={it.cat === 'wear' ? 88 : 64} stageName={stageName} />
      </Box>
      <Typography sx={{ width: '100%', fontFamily: jua, fontSize: '0.8rem', color: B.dark, lineHeight: 1.25, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', px: '2px' }}>{it.name.replace(' (기본)', '')}</Typography>
      {price != null ? <PriceTag n={price} /> : <Typography sx={{ fontSize: '0.7rem', fontWeight: 700, lineHeight: '17px', color: sel ? B.pants : alpha(B.dark, '88'), fontFamily: font }}>{badge ?? ''}</Typography>}
      {extra && <Box component="span" sx={{ position: 'absolute', top: 6, right: 6, px: '5px', borderRadius: '8px', bgcolor: alpha(B.dark, '12'), fontSize: '0.62rem', fontFamily: font, color: B.dark }}>{extra}</Box>}
      {(sel || tried) && <Box component="span" aria-hidden="true" sx={{ position: 'absolute', top: 4, left: 4, width: 18, height: 18, borderRadius: '50%', bgcolor: tried ? '#FF6B9D' : B.pants, color: '#fff', fontSize: '0.66rem', lineHeight: '18px', textAlign: 'center' }}>✓</Box>}
    </Box>
  );
}

// ── 드레스룸: 사기 전에 내 햄찌에게 입혀 본다 ───────────────────────────
// 미리보기는 화면 안에서만(저장 없음). [이대로 입기]는 산 것만으로 된 옷일 때, 안 산 게 섞이면 [N개 사기] → 확인 팝업 → 하나씩 구매(트랜잭션) 후 그대로 입는다.
function DressingRoom({ stageName, owned, coins, myOutfit, dead, busy, setBusy, items, priceFor, buyOne, onWear }) {
  const [trial, setTrial] = useState(myOutfit);
  const [part, setPart] = useState('all');
  const [view, setView] = useState('front');   // front | back | walk
  const [frame, setFrame] = useState(0);
  const [cart, setCart] = useState(false);
  const [note, setNote] = useState(null);
  const savedKey = outfitKey(myOutfit);
  const [seenKey, setSeenKey] = useState(savedKey);   // 저장된 옷이 바뀌면(구매·입기) 미리보기도 그 옷으로
  if (seenKey !== savedKey) { setSeenKey(savedKey); setTrial(myOutfit); }
  useEffect(() => {
    if (view !== 'walk' || reduceMotion()) return undefined;
    const t = setInterval(() => setFrame((n) => (n + 1) % 4), 160);
    return () => clearInterval(t);
  }, [view]);
  const worn = Object.values(trial).filter(Boolean);
  const unowned = worn.filter((id) => !owned.includes(id));
  const buyList = unowned.map((id) => items.find((i) => i.id === id)).filter(Boolean);
  const total = buyList.reduce((s, i) => s + priceFor(i), 0);
  const notForSale = buyList.filter((i) => !onSale(i));
  const changed = outfitKey(cleanOutfit(trial)) !== savedKey;
  const src = dressedSprite(stageName, trial, view === 'back', view === 'walk' ? frame : null) || (view === 'walk' ? walkSprite(stageName, false, frame) : view === 'back' ? walkSprite(stageName, true, 0) : stageSprite(stageName));
  const toggle = (it) => { setNote(null); setTrial((o) => (Object.values(o).includes(it.id) ? takeOff(o, it.id) : putOn(o, it.id))); };
  const shown = items.filter((i) => part === 'all' || i.part === part);
  const checkout = async () => {
    if (busy) return;
    setBusy(true); setNote(null);
    const failed = [];
    for (const it of buyList) {
      try { const r = await buyOne(it.id); if (!r.ok) failed.push(`${it.name}(${ERR[r.error] ?? '실패'})`); }
      catch (e) { console.error('구매 오류:', e); failed.push(`${it.name}(네트워크)`); }
    }
    setBusy(false); setCart(false);
    if (failed.length) { setNote({ ok: false, text: `못 산 것: ${failed.join(', ')}` }); return; }
    const ok = await onWear?.(trial, buyList.map((i) => i.id));
    setNote({ ok: ok !== false, text: ok !== false ? '구매하고 입었어요!' : '구매는 됐어요. 입기는 다시 눌러 주세요' });
  };
  const wearNow = async () => { const ok = await onWear?.(trial); setNote({ ok: ok !== false, text: ok !== false ? '입었어요! 👕' : '저장하지 못했어요. 잠시 뒤 다시 해 주세요' }); };

  return (
    <Box>
      {/* 미리보기 */}
      <Box sx={{ position: 'relative', borderRadius: '18px', overflow: 'hidden', mb: '8px', background: 'linear-gradient(180deg,#FFF1F5 0%,#FDE7EE 62%,#E9C79C 62%,#DDB585 100%)', border: `1.5px solid ${alpha(B.dark, '12')}` }}>
        <Box sx={{ height: 176, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', pb: '10px' }}>
          <Box component="img" src={src} alt={`${stageName} 미리보기`} draggable={false} sx={{ ...PIXEL_IMG, width: 160, height: 160 }} />
        </Box>
        <Box sx={{ position: 'absolute', top: 8, right: 8, display: 'flex', gap: '4px' }}>
          {[['front', '앞'], ['back', '뒤'], ['walk', '걷기']].map(([k, t]) => (
            <Box key={k} component="button" type="button" aria-pressed={view === k} onClick={() => setView(k)}
              sx={{ minWidth: 44, minHeight: 36, px: '8px', borderRadius: '999px', border: 'none', cursor: 'pointer', fontFamily: jua, fontSize: '0.8rem', bgcolor: view === k ? B.pants : alpha('#ffffff', 'cc'), color: view === k ? '#fff' : B.dark }}>{t}</Box>
          ))}
        </Box>
        <Typography sx={{ position: 'absolute', top: 10, left: 12, fontFamily: jua, fontSize: '0.86rem', color: B.pants }}>👗 드레스룸</Typography>
      </Box>
      {/* 입어 보는 중 */}
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '4px', minHeight: 30, mb: '8px' }}>
        {worn.length === 0 ? <Typography sx={{ fontSize: '0.78rem', color: alpha(B.dark, '88'), fontFamily: font, lineHeight: '30px' }}></Typography>
          : worn.map((id) => { const it = items.find((i) => i.id === id); return it && (
            <Box key={id} component="button" type="button" onClick={() => toggle(it)} aria-label={`${it.name} 벗기`}
              sx={{ minHeight: 30, px: '10px', borderRadius: '999px', cursor: 'pointer', fontFamily: font, fontSize: '0.74rem', fontWeight: 700, border: `1.5px solid ${owned.includes(id) ? alpha(B.pants, '55') : '#FF6B9D'}`, bgcolor: owned.includes(id) ? B.surface : '#FFE3EC', color: B.dark }}>
              {it.name}{owned.includes(id) ? '' : ` · ${priceFor(it)}`} ✕
            </Box>); })}
      </Box>
      {/* 동작 */}
      <Box sx={{ display: 'flex', gap: '8px', mb: '10px' }}>
        <Button onClick={() => { setTrial(myOutfit); setNote(null); }} disabled={busy || !changed} sx={{ ...btnSx(false), flex: 1, minHeight: 44, fontSize: '0.88rem' }}>↺ 원래대로</Button>
        {unowned.length ? (
          <Button onClick={() => { setNote(null); setCart(true); }} disabled={busy || dead} sx={{ ...btnSx(true), flex: 1.7, minHeight: 44, fontSize: '0.9rem' }}>🛒 {unowned.length}개 사기 · {total}코인</Button>
        ) : (
          <Button onClick={wearNow} disabled={busy || !changed || dead} sx={{ ...btnSx(true), flex: 1.7, minHeight: 44, fontSize: '0.9rem' }}>👕 이대로 입기</Button>
        )}
      </Box>
      {note && <Typography role="status" sx={{ fontSize: '0.84rem', fontWeight: 700, mb: '8px', color: note.ok ? B.green : B.error, fontFamily: font }}>{note.text}</Typography>}
      {/* 부위 */}
      <Box sx={{ display: 'flex', gap: '5px', overflowX: 'auto', pb: '8px', scrollbarWidth: 'none', '&::-webkit-scrollbar': { display: 'none' } }}>
        {['all', ...WEAR_PARTS.filter((p) => items.some((i) => i.part === p))].map((p) => (
          <Box key={p} component="button" type="button" aria-pressed={part === p} onClick={() => setPart(p)}
            sx={{ flexShrink: 0, minHeight: 34, px: '11px', borderRadius: '999px', cursor: 'pointer', fontFamily: font, fontSize: '0.76rem', fontWeight: 700, border: `1.5px solid ${part === p ? B.pants : alpha(B.dark, '1a')}`, bgcolor: part === p ? alpha(B.pants, '18') : 'transparent', color: part === p ? B.pants : B.dark }}>
            {p === 'all' ? '전체' : WEAR_PART_LABEL[p]}
          </Box>
        ))}
      </Box>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '8px' }}>
        {shown.map((it) => {
          const has = owned.includes(it.id), on = Object.values(trial).includes(it.id), ended = !onSale(it);
          return <Tile key={it.id} it={it} stageName={stageName} onClick={() => toggle(it)} tried={on} dim={ended && !has}
            price={has || ended ? null : priceFor(it)} badge={has ? '보유' : ended ? '판매 끝' : null} extra={it.season && !has ? saleLabel(it.season) || null : null} />;
        })}
      </Box>

      {/* 장바구니 확인 */}
      <Dialog open={cart} onClose={() => { if (!busy) setCart(false); }} fullWidth maxWidth="xs" PaperProps={{ sx: { m: '16px', width: 'calc(100% - 32px)', borderRadius: '20px', bgcolor: B.cream, backgroundImage: 'none' } }}>
        <Box sx={{ p: '18px 16px 14px' }}>
          <Typography sx={{ fontFamily: jua, fontSize: '1.15rem', color: B.dark, mb: '10px', textAlign: 'center' }}>입어 본 옷 사기</Typography>
          {buyList.map((it) => (
            <Box key={it.id} sx={{ display: 'flex', alignItems: 'center', gap: '10px', py: '6px', borderBottom: `1px dashed ${alpha(B.dark, '18')}` }}>
              <Box sx={{ width: 48, height: 48, borderRadius: '10px', bgcolor: alpha(B.lavender, '55'), display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><Thumb it={it} box={44} stageName={stageName} /></Box>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography sx={{ fontFamily: jua, fontSize: '0.92rem', color: B.dark }}>{it.name}</Typography>
                <Typography sx={{ fontSize: '0.72rem', color: alpha(B.dark, 'aa'), fontFamily: font, lineHeight: 1.4, wordBreak: 'keep-all' }}>{it.desc}</Typography>
              </Box>
              <PriceTag n={priceFor(it)} />
            </Box>
          ))}
          <Typography sx={{ fontSize: '0.86rem', color: B.dark, fontFamily: font, mt: '10px', textAlign: 'center' }}>
            합계 <b>{total}코인</b> · 남는 코인 {coins - total}
          </Typography>
          {notForSale.length > 0 && <Typography sx={{ fontSize: '0.78rem', color: B.error, fontFamily: font, textAlign: 'center', mt: '4px' }}>{notForSale.map((i) => i.name).join(', ')}은(는) 지금 팔지 않아요</Typography>}
          <Box sx={{ display: 'flex', gap: '8px', mt: '12px' }}>
            <Button onClick={() => setCart(false)} disabled={busy} sx={{ ...btnSx(false), flex: 1 }}>취소</Button>
            <Button onClick={checkout} disabled={busy || coins < total || notForSale.length > 0 || dead} sx={{ ...btnSx(true), flex: 1.6 }}>{busy ? '구매 중…' : coins < total ? `${total - coins}코인 부족` : '구매하고 입기'}</Button>
          </Box>
        </Box>
      </Dialog>
    </Box>
  );
}
