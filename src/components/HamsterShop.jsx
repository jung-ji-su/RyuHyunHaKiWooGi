import { useState, useEffect } from 'react';
import { Box, Typography, Button, Dialog } from '@mui/material';
import { keyframes } from '@mui/material/styles';
import { motion, AnimatePresence } from 'framer-motion';
import { alpha, B } from '../lib/constants';
import { SHOP_ITEMS, SHOP_TABS, MAX_EXTRA_PETS, PET_NAME_MAX, POOP_COIN, POOP_COIN_DAY, coinsOf, ownedOf, petsOf, priceOf, cleanersOf, hamsterCountOf, cleanPetName, purchaseItem, villageOf, LOOK_KINDS } from '../lib/hamsterEconomy';
import { SkyArt } from './VillageDecor';
import { RoomSwatch } from './VillageRoom';
import { DIM, PHOTO_AR } from './villageDecorData';
import houseImg from '../assets/village/house.webp';
import wheelImg from '../assets/village/wheel.webp';
import { OBJECT_ART } from './villageObjectArt';
import { houseSprite, wheelSprite, PIXEL_IMG } from '../lib/pixelSprites';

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

export function BroomArt() {
  return (
    <Box aria-hidden="true" sx={{ position: 'relative', width: 44, height: 40 }}>
      <Box sx={{ position: 'absolute', left: 19, top: 1, width: 4, height: 28, borderRadius: 2, bgcolor: '#B8864B', transform: 'rotate(-14deg)', transformOrigin: '50% 100%' }} />
      <Box sx={{ position: 'absolute', left: 8, bottom: 0, width: 26, height: 14, borderRadius: '3px 3px 10px 10px', bgcolor: '#E3B562', boxShadow: 'inset 0 -4px 0 rgba(0,0,0,0.12)',
        backgroundImage: 'repeating-linear-gradient(90deg, transparent 0 4px, rgba(140,95,40,0.35) 4px 5px)' }} />
      <Box sx={{ position: 'absolute', left: 6, bottom: 12, width: 30, height: 4, borderRadius: 2, bgcolor: '#C0463C' }} />
    </Box>
  );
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

// 받침 여부로 을/를
const eulReul = (w) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c % 28 !== 0 ? '을' : '를'; };

const ART = { house: HouseArt, wheel: WheelArt, cleaner: BroomArt, ticket: TicketArt };
const FREE = { wall: { id: 'worn', cat: 'wall', name: '낡은 벽지 (기본)', desc: '빛바래고 군데군데 벗겨진 벽지.', free: true }, floor: { id: 'worn', cat: 'floor', name: '낡은 마루 (기본)', desc: '긁히고 얼룩진 오래된 마루.', free: true }, door: { id: 'worn', cat: 'door', name: '낡은 문 (기본)', desc: '칠이 벗겨진 오래된 문.', free: true }, bg: { id: 'day', cat: 'bg', name: '낮 (기본)', desc: '처음부터 있는 푸른 하늘.', free: true } };

// 상점 미리보기 그림(56×52 칸) — 물건은 자연 크기를 칸에 맞춰 줄이고, 바닥/배경은 마을과 같은 그림을 작게
function Thumb({ it }) {
  if (it.cat === 'floor' || it.cat === 'wall' || it.cat === 'door') return <RoomSwatch kind={it.cat} id={it.id} />;
  if (it.cat === 'bg') return <Box sx={{ position: 'relative', width: '100%', height: '100%', borderRadius: '12px', overflow: 'hidden' }}><SkyArt id={it.id} /></Box>;
  if (it.slot) {
    const Art = OBJECT_ART[it.id], [w0, h0] = it.id === 'fence' ? [88, 30] : DIM[it.id], s = Math.min(46 / w0, 42 / h0, 1);
    if (it.id !== 'fence') return <Art lit={0.4} s={s} />;
    return <Box sx={{ width: w0 * s, height: h0 * s }}><Box sx={{ width: w0, height: h0, transform: `scale(${s})`, transformOrigin: '0 0' }}><Art lit={0.4} /></Box></Box>;
  }
  const Art = ART[it.id];
  return <Art />;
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
  name: '이름을 지어주세요.', dead: '햄찌가 떠나 있어서 지금은 살 수 없어요.', nodata: '데이터를 아직 못 불러왔어요.', unknown: '없는 상품이에요.',
};

// ── 상점 모달 ────────────────────────────────────────────────────────
export function ShopDialog({ open, onClose, db, docRef, userName, me, today, onPurchased, onEquip }) {
  const [tab, setTab] = useState('object');
  const [pick, setPick] = useState(null);      // 구매 확인 중인 itemId
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);        // { ok, text }
  const coins = coinsOf(me), owned = ownedOf(me), pets = petsOf(me), cleaners = cleanersOf(me), hamsters = hamsterCountOf(me);
  const dead = !!me?.isDead;

  const close = () => { if (busy) return; setPick(null); setName(''); setMsg(null); onClose(); };
  const buy = async () => {
    if (!pick || busy) return;
    setBusy(true); setMsg(null);
    try {
      const r = await purchaseItem(db, docRef, userName, pick, name, today);
      if (r.user) onPurchased(r.user);                        // 성공이든 실패든 서버의 최신 상태로 맞춘다
      if (r.ok) { setMsg({ ok: true, text: pick === 'ticket' ? `${cleanPetName(name)}가 가족이 됐어요!` : '구매했어요!' }); setPick(null); setName(''); }
      else setMsg({ ok: false, text: ERR[r.error] ?? '구매하지 못했어요.' });
    } catch (e) {
      console.error('구매 오류:', e);
      setMsg({ ok: false, text: '구매하지 못했어요. 코인은 그대로예요. 잠시 후 다시 시도해 주세요.' });
    }
    setBusy(false);
  };

  return (
    <Dialog open={open} onClose={close} fullWidth maxWidth="xs"
      PaperProps={{ sx: { m: '16px', width: 'calc(100% - 32px)', maxHeight: 'calc(100% - 32px)', display: 'flex', flexDirection: 'column', borderRadius: '18px', bgcolor: B.cream, backgroundImage: 'none' } }}>
      <Box sx={{ p: '16px 14px 14px', display: 'flex', flexDirection: 'column', minHeight: 0, flex: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: '12px' }}>
          <Typography sx={{ fontFamily: "'Jua',sans-serif", fontSize: '1.2rem', color: B.pants }}>햄찌 상점</Typography>
          <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: '6px', px: '12px', height: 34, borderRadius: '999px', bgcolor: alpha(GOLD, '1f'), border: `1.5px solid ${alpha(GOLD_DK, '55')}` }}>
            <CoinIcon size={18} />
            <Typography sx={{ fontFamily: "'Jua',sans-serif", fontSize: '1rem', color: B.dark }}>{coins.toLocaleString()}</Typography>
          </Box>
        </Box>

        {/* 카테고리 탭 — 목록이 길어서 나눴다. 괄호는 (가진 수/전체) */}
        <Box role="tablist" sx={{ display: 'flex', gap: '6px', mb: '10px', flexShrink: 0 }}>
          {SHOP_TABS.map((tb) => {
            const all = SHOP_ITEMS.filter((i) => i.cat === tb.id && i.id !== 'ticket'), have = all.filter((i) => owned.includes(i.id)).length, on = tab === tb.id;
            return (
              <Box key={tb.id} component="button" type="button" role="tab" aria-selected={on} onClick={() => { if (busy) return; setTab(tb.id); setPick(null); setName(''); setMsg(null); }}
                sx={{ flex: 1, minHeight: 44, px: '2px', borderRadius: '12px', cursor: 'pointer', font: 'inherit', WebkitTapHighlightColor: 'transparent',
                  border: `1.5px solid ${on ? B.pants : alpha(B.dark, '1c')}`, bgcolor: on ? B.pants : 'transparent', color: on ? '#fff' : B.dark }}>
                <Typography component="span" sx={{ fontFamily: "'Jua',sans-serif", fontSize: '0.88rem', display: 'block', lineHeight: 1.15, color: 'inherit' }}>{tb.label}</Typography>
                <Typography component="span" sx={{ fontSize: '0.64rem', display: 'block', lineHeight: 1.1, opacity: 0.8, fontFamily: "'Noto Sans KR',sans-serif", color: 'inherit' }}>{tb.id === 'family' ? `햄찌 ${pets.length}/${MAX_EXTRA_PETS}` : `${have}/${all.length}`}</Typography>
              </Box>
            );
          })}
        </Box>
        <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto' }}>
        {dead && <Typography sx={{ fontSize: '0.8rem', color: B.error, mb: '8px', fontFamily: "'Noto Sans KR',sans-serif" }}>햄찌가 떠나 있는 동안은 살 수 없어요. 되살린 뒤에 다시 와주세요.</Typography>}

        {[...(FREE[tab] ? [FREE[tab]] : []), ...SHOP_ITEMS.filter((i) => i.cat === tab)].map((it) => {
          const price = it.free ? 0 : priceOf(it.id, pets.length, cleaners);
          const has = !!it.free || (it.unique && owned.includes(it.id));
          const vlook = villageOf(me);
          const equipKind = LOOK_KINDS.includes(it.cat) ? it.cat : it.slot ? 'object' : null;
          const on = LOOK_KINDS.includes(equipKind) ? vlook[equipKind] === it.id : equipKind === 'object' ? !vlook.off.includes(it.id) : false;
          const full = (it.id === 'ticket' && pets.length >= MAX_EXTRA_PETS) || (it.id === 'cleaner' && cleaners >= hamsters);
          const short = !has && !full && coins < price;
          const confirming = pick === it.id;
          const state = has && !equipKind ? '보유 중' : full ? '가득 참' : null;
          return (
            <Box key={it.id} sx={{ mb: '10px', p: '12px', borderRadius: '14px', bgcolor: B.surface, border: `1.5px solid ${confirming ? B.pants : alpha(B.dark, '12')}` }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <Box sx={{ width: 56, height: 52, borderRadius: '12px', bgcolor: alpha(B.lavender, '55'), display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><Thumb it={it} /></Box>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography sx={{ fontFamily: "'Jua',sans-serif", fontSize: '1rem', color: B.dark, lineHeight: 1.3 }}>{it.name}{(it.id === 'ticket' || it.id === 'cleaner') && <Typography component="span" sx={{ fontSize: '0.72rem', color: alpha(B.dark, 'aa'), ml: '6px', fontFamily: "'Noto Sans KR',sans-serif" }}>{it.id === 'ticket' ? `${pets.length}/${MAX_EXTRA_PETS}` : `${cleaners}/${hamsters}`}</Typography>}</Typography>
                  <Typography sx={{ fontSize: '0.75rem', color: alpha(B.dark, 'b0'), lineHeight: 1.4, fontFamily: "'Noto Sans KR',sans-serif", wordBreak: 'keep-all' }}>{it.desc}</Typography>
                </Box>
                <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px', flexShrink: 0 }}>
                  {has && equipKind ? (
                    <Button disabled={equipKind !== 'object' && on} onClick={() => onEquip?.(equipKind, it.id)}
                      sx={{ minWidth: 72, minHeight: 44, borderRadius: '12px', fontFamily: "'Jua',sans-serif", fontSize: '0.85rem', bgcolor: on && equipKind === 'object' ? 'transparent' : B.pants, color: on && equipKind === 'object' ? B.pants : '#fff',
                        border: on && equipKind === 'object' ? `1.5px solid ${alpha(B.pants, '77')}` : 'none', '&:hover': { bgcolor: on && equipKind === 'object' ? alpha(B.pants, '10') : B.pantsHover },
                        '&.Mui-disabled': { bgcolor: alpha(B.dark, '10'), color: alpha(B.dark, '88') } }}>
                      {equipKind === 'object' ? (on ? '치우기' : '놓기') : (on ? '사용 중' : '적용')}
                    </Button>
                  ) : (<>
                  {!state && <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}><CoinIcon size={14} /><Typography sx={{ fontFamily: "'Jua',sans-serif", fontSize: '0.95rem', color: B.dark }}>{price}</Typography></Box>}
                  <Button disabled={!!state || short || dead || busy} onClick={() => { setMsg(null); setPick(confirming ? null : it.id); setName(''); }}
                    sx={{ minWidth: 72, minHeight: 44, borderRadius: '12px', fontFamily: "'Jua',sans-serif", fontSize: '0.85rem', bgcolor: B.pants, color: '#fff', '&:hover': { bgcolor: B.pantsHover },
                      '&.Mui-disabled': { bgcolor: alpha(B.dark, '10'), color: alpha(B.dark, '88') } }}>
                    {state ?? (short ? `${price - coins} 부족` : confirming ? '취소' : '구매')}
                  </Button>
                  </>)}
                </Box>
              </Box>

              {confirming && (
                <Box sx={{ mt: '10px', pt: '10px', borderTop: `1px dashed ${alpha(B.dark, '22')}` }}>
                  {it.id === 'ticket' && (
                    <Box sx={{ mb: '8px' }}>
                      <Typography component="label" htmlFor="pet-name" sx={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: B.dark, mb: '4px', fontFamily: "'Noto Sans KR',sans-serif" }}>새 햄찌 이름 (최대 {PET_NAME_MAX}자)</Typography>
                      <Box component="input" id="pet-name" value={name} maxLength={PET_NAME_MAX * 2} placeholder="이름을 지어주세요" autoComplete="off"
                        onChange={(e) => setName(Array.from(e.target.value).slice(0, PET_NAME_MAX).join(''))}
                        sx={{ width: '100%', boxSizing: 'border-box', minHeight: 44, px: '12px', borderRadius: '10px', border: `1.5px solid ${alpha(B.dark, '33')}`, bgcolor: B.cream, color: B.dark, fontSize: '1rem', fontFamily: "'Noto Sans KR',sans-serif", outline: 'none', '&:focus': { borderColor: B.pants } }} />
                    </Box>
                  )}
                  <Typography sx={{ fontSize: '0.8rem', color: B.dark, mb: '8px', fontFamily: "'Noto Sans KR',sans-serif" }}>
                    {it.name}{eulReul(it.name)} <b>{price}코인</b>에 살까요? 남는 코인 {coins - price}
                  </Typography>
                  <Button fullWidth disabled={busy || (it.id === 'ticket' && !cleanPetName(name))} onClick={buy}
                    sx={{ minHeight: 44, borderRadius: '12px', fontFamily: "'Jua',sans-serif", fontSize: '0.95rem', bgcolor: B.pants, color: '#fff', '&:hover': { bgcolor: B.pantsHover }, '&.Mui-disabled': { bgcolor: alpha(B.dark, '10'), color: alpha(B.dark, '88') } }}>
                    {busy ? '구매 중…' : '구매하기'}
                  </Button>
                </Box>
              )}
            </Box>
          );
        })}

        {msg && <Typography role="status" sx={{ fontSize: '0.85rem', fontWeight: 700, mb: '8px', color: msg.ok ? B.green : B.error, fontFamily: "'Noto Sans KR',sans-serif" }}>{msg.text}</Typography>}

        <Box sx={{ p: '10px 12px', borderRadius: '12px', bgcolor: alpha(B.pants, '0c'), mb: '10px' }}>
          <Typography sx={{ fontFamily: "'Jua',sans-serif", fontSize: '0.85rem', color: B.pants, mb: '4px' }}>보유 중</Typography>
          <Typography sx={{ fontSize: '0.78rem', color: alpha(B.dark, 'c0'), lineHeight: 1.7, fontFamily: "'Noto Sans KR',sans-serif", wordBreak: 'keep-all' }}>
            {owned.length === 0 && pets.length === 0 ? '아직 아무것도 없어요.' : (
              <>
                {owned.map((id) => SHOP_ITEMS.find((i) => i.id === id)?.name).filter(Boolean).join(' · ') || null}
                {owned.length > 0 && pets.length > 0 && <br />}
                {pets.length > 0 && <>가족 햄찌: {pets.map((p) => p.name).join(', ')} <span style={{ opacity: 0.7 }}>(내 햄찌와 같은 레벨로 자라요)</span></>}
              </>
            )}
          </Typography>
        </Box>
        <Typography sx={{ fontSize: '0.7rem', color: alpha(B.dark, '99'), lineHeight: 1.6, mb: '10px', fontFamily: "'Noto Sans KR',sans-serif" }}>
          코인은 방문 +8 · 상호작용 +3 · 밥 +2 · 간식 +1 · 응가 치우기 +2 · 마을 똥 +{POOP_COIN}(하루 {POOP_COIN_DAY}까지) · 응원 받기 +3 으로 모여요.
          12시간 넘게 둔 마을 똥은 하나에 XP 획득 −10%(최대 −50%) — 청소부 1마리가 햄찌 1마리 몫을 치워요.
        </Typography>
        </Box>
        <Button fullWidth onClick={close} sx={{ mt: '8px', flexShrink: 0, minHeight: 44, borderRadius: '12px', fontFamily: "'Jua',sans-serif", color: B.pants, border: `1.5px solid ${alpha(B.pants, '55')}` }}>닫기</Button>
      </Box>
    </Dialog>
  );
}
