// 미션·가방(2026-12-14) — 계열마다 지금 단계 목표·진행도, 단계별 보상(깬 것 = 그림, 지금 = 실루엣, 나중 = 자물쇠). 가방 = 미션으로 받은 옷, 눌러서 입기/벗기.
// 보상은 달성하는 순간 자동으로 들어온다(CareLayout의 useMissionWatch). 계산은 lib/missions.js.
import { useState } from 'react';
import { Box, Typography, Dialog } from '@mui/material';
import { FAMILIES, CHAINS, TIERS, chainState, MISSION_ITEM_IDS, tierOfItem } from '../lib/missions';
import { itemOf, ownedOf, outfitOf, putOn, takeOff } from '../lib/hamsterEconomy';
import { dressedSprite } from '../lib/pixelSprites';
import { keyframes } from '@mui/system';
import MissionFx from './MissionFx';
import { HorrorBadge } from '../escape/horror/art';
import { ParkBadge } from '../escape/park/art';
import { TrainBadge } from '../escape/train/art';
import { OsteriaBadge } from '../escape/osteria/art';
import { BeaconBadge } from '../escape/beacon/art';

// 벽 장식 보상(방탈출 2026-12-15): 가방에서 미니룸 벽에 걸기/내리기
const WALL_PRIZES = [{ id: 'badge_horror', Art: HorrorBadge }, { id: 'badge_park', Art: ParkBadge }, { id: 'badge_train', Art: TrainBadge }, { id: 'badge_osteria', Art: OsteriaBadge }, { id: 'badge_beacon', Art: BeaconBadge }];

const font = "'Noto Sans KR',sans-serif", jua = "'Jua',sans-serif";
const sway = keyframes`0%, 100% { transform: rotate(-3deg); } 50% { transform: rotate(3deg); }`;
const wearIcon = (id, stageName) => { const it = itemOf(id); return it ? dressedSprite(stageName, { [it.part]: it.id }) : null; };

// 등급 테두리 아이콘. state: 'got' | 'now'(실루엣) | 'lock'
export function RewardIcon({ id, stageName, size = 52, state = 'got', fx = true }) {
  const t = tierOfItem(id), T = TIERS[t];
  return (
    <Box sx={{ position: 'relative', width: size, height: size, flexShrink: 0, borderRadius: '12px', border: `2px ${state === 'lock' ? 'dashed' : 'solid'} ${state === 'lock' ? T.c + '88' : T.c}`,
      background: state === 'got' ? `radial-gradient(circle at 50% 40%, ${T.glow ?? '#fffaf0'} 0%, var(--cy-bar) 75%)` : 'var(--cy-bar)', overflow: 'hidden',
      boxShadow: state === 'got' && t >= 4 ? `0 0 10px ${T.c}aa` : 'none' }}>
      {state === 'lock' ? <Box sx={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: size * 0.36, opacity: 0.55 }}>🔒</Box> : (
        <>
          {fx && state === 'got' && <MissionFx tier={t} color={itemOf(id)?.tone} layer="back" />}
          <Box component="img" src={wearIcon(id, stageName)} alt="" draggable={false}
            sx={{ position: 'absolute', inset: '4%', width: '92%', height: '92%', imageRendering: 'pixelated', filter: state === 'now' ? 'brightness(0) opacity(0.28)' : 'none', transformOrigin: '50% 90%', animation: state === 'got' && fx && t === 1 ? `${sway} 2.4s ease-in-out infinite` : undefined }} />
          {fx && state === 'got' && <MissionFx tier={t} color={itemOf(id)?.tone} />}
          {state === 'now' && <Box sx={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: jua, fontSize: size * 0.42, color: T.c }}>?</Box>}
        </>
      )}
    </Box>
  );
}

function ChainCard({ c, me, today, stageName }) {
  const s = chainState(c, me, today), T = s.cur ? TIERS[s.cur.tier] : TIERS[c.steps[c.steps.length - 1].tier];
  const ratio = s.cur ? Math.min(1, s.have / s.cur.n) : 1;
  return (
    <Box sx={{ p: '10px 12px', borderRadius: '14px', border: '1.5px solid var(--cy-line)', mb: '8px' }}>
      <Box sx={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
        <Typography sx={{ fontFamily: jua, fontSize: '0.98rem', color: 'var(--cy-text)' }}>{c.name}</Typography>
        <Typography sx={{ fontFamily: font, fontSize: '0.72rem', fontWeight: 700, color: T.c }}>{s.done ? '✓ 완료' : `${s.i + 1}단계 · ${T.name}`}</Typography>
      </Box>
      {s.cur && (
        <>
          <Typography sx={{ fontFamily: font, fontSize: '0.84rem', color: 'var(--cy-text)', mt: '2px' }}>{c.goal(s.cur.n)}</Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: '8px', mt: '6px' }}>
            <Box sx={{ flex: 1, height: 9, borderRadius: '6px', bgcolor: 'var(--cy-bar)', overflow: 'hidden' }}><Box sx={{ width: `${ratio * 100}%`, height: '100%', borderRadius: '6px', bgcolor: T.c }} /></Box>
            <Typography sx={{ fontFamily: font, fontSize: '0.76rem', fontWeight: 700, color: 'var(--cy-title)', minWidth: 62, textAlign: 'right' }}>{Math.min(s.have, s.cur.n)} / {s.cur.n}{c.unit}</Typography>
          </Box>
        </>
      )}
      <Box sx={{ display: 'flex', gap: '6px', mt: '8px', overflowX: 'auto', scrollbarWidth: 'none', '&::-webkit-scrollbar': { display: 'none' } }}>
        {c.steps.map((st, i) => (
          <Box key={st.item} sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' }}>
            <RewardIcon id={st.item} stageName={stageName} size={50} state={i < s.i ? 'got' : i === s.i ? 'now' : 'lock'} />
            <Typography sx={{ fontFamily: font, fontSize: '0.64rem', color: i < s.i ? 'var(--cy-text)' : 'var(--cy-muted)', maxWidth: 54, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{i < s.i ? itemOf(st.item)?.name : `${st.n}${c.unit}`}</Typography>
          </Box>
        ))}
      </Box>
    </Box>
  );
}

export default function MissionDialog({ open, onClose, me, today, stageName = '햄찌', onWear, onHang, view = 'mission', embed = false }) {
  const [busy, setBusy] = useState(false);
  const owned = ownedOf(me), bag = MISSION_ITEM_IDS.filter((id) => owned.includes(id)), outfit = outfitOf(me);
  const worn = new Set(Object.values(outfit));
  const walls = WALL_PRIZES.filter((w) => owned.includes(w.id)), off = me?.village?.off ?? [];
  const hang = async (id) => { if (busy || !onHang) return; setBusy(true); try { await onHang(id); } finally { setBusy(false); } };
  const toggle = async (id) => {
    if (busy) return; setBusy(true);
    try { await onWear(worn.has(id) ? takeOff(outfit, id) : putOn(outfit, id)); } finally { setBusy(false); }
  };
  const body = (
    <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto', px: '14px', pb: 'calc(env(safe-area-inset-bottom) + 16px)' }}>
      {view === 'mission' ? FAMILIES.map((f) => (
        <Box key={f.id} sx={{ mb: '6px' }}>
          <Typography sx={{ fontFamily: jua, fontSize: '0.92rem', color: 'var(--cy-title)', m: '4px 2px 6px' }}>{f.emoji} {f.name}</Typography>
          {CHAINS.filter((c) => c.fam === f.id).map((c) => <ChainCard key={c.id} c={c} me={me} today={today} stageName={stageName} />)}
        </Box>
      )) : bag.length || walls.length ? (<>
        {walls.length > 0 && (
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '8px', mb: '12px' }}>
            {walls.map(({ id, Art }) => {
              const it = itemOf(id), on = !off.includes(id);
              return (
                <Box key={id} component="button" type="button" aria-pressed={on} disabled={busy} onClick={() => hang(id)} aria-label={`${it.name}${on ? ', 걸려 있음' : ''}`} data-wallprize={id}
                  sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', p: '8px 4px', borderRadius: '14px', cursor: 'pointer', border: `2px solid ${on ? '#b51414' : 'var(--cy-line)'}`, bgcolor: on ? 'var(--cy-bar)' : 'transparent', fontFamily: font }}>
                  <Box sx={{ height: 76, display: 'flex', alignItems: 'center' }}><Art size={58} /></Box>
                  <Typography sx={{ fontFamily: font, fontSize: '0.74rem', fontWeight: 700, color: 'var(--cy-text)', width: '100%', textAlign: 'center', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{it.name}</Typography>
                  <Typography sx={{ fontFamily: font, fontSize: '0.66rem', fontWeight: 700, color: on ? '#b51414' : 'var(--cy-muted)' }}>{on ? '벽에 걸림' : '벽에 걸기'}</Typography>
                </Box>
              );
            })}
          </Box>
        )}
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '8px' }}>
          {bag.map((id) => {
            const it = itemOf(id), t = tierOfItem(id), on = worn.has(id);
            return (
              <Box key={id} component="button" type="button" aria-pressed={on} disabled={busy} onClick={() => toggle(id)} aria-label={`${it.name}, ${TIERS[t].name}${on ? ', 입는 중' : ''}`}
                sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', p: '8px 4px', borderRadius: '14px', cursor: 'pointer', border: `2px solid ${on ? TIERS[t].c : 'var(--cy-line)'}`, bgcolor: on ? 'var(--cy-bar)' : 'transparent', fontFamily: font }}>
                <RewardIcon id={id} stageName={stageName} size={76} />
                <Typography sx={{ fontFamily: font, fontSize: '0.74rem', fontWeight: 700, color: 'var(--cy-text)', width: '100%', textAlign: 'center', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{it.name}</Typography>
                <Typography sx={{ fontFamily: font, fontSize: '0.66rem', fontWeight: 700, color: on ? 'var(--cy-title)' : TIERS[t].c }}>{on ? '입는 중' : TIERS[t].name}</Typography>
              </Box>
            );
          })}
        </Box>
      </>) : <Typography sx={{ mt: '40px', textAlign: 'center', fontFamily: font, fontSize: '0.86rem', color: 'var(--cy-muted)' }}>아직 비어 있어요</Typography>}
    </Box>
  );
  if (embed) return body;   // 기타 창(EtcDialog)의 탭 안에 들어갈 때
  return (
    <Dialog open={open} onClose={onClose} fullScreen PaperProps={{ className: 'cy-pop', sx: { backgroundImage: 'none' } }}>
      <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', pt: 'calc(env(safe-area-inset-top) + 10px)', boxSizing: 'border-box' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', px: '14px', pb: '10px' }}>
          <Typography sx={{ flex: 1, fontFamily: jua, fontSize: '1.2rem', color: 'var(--cy-title)' }}>{view === 'bag' ? `🎒 가방 ${bag.length}/${MISSION_ITEM_IDS.length}` : '🎯 미션'}</Typography>
          <Box component="button" type="button" onClick={onClose} aria-label="닫기" sx={{ width: 44, height: 44, borderRadius: '50%', border: 'none', bgcolor: 'transparent', color: 'var(--cy-text)', fontSize: '1.4rem', cursor: 'pointer' }}>✕</Box>
        </Box>
        {body}
      </Box>
    </Dialog>
  );
}
