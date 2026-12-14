// 햄찌 도감·업적(2026-12-09) — 분야별 진행도, 모은 것/못 모은 것(그림자), 보상 받기, 칭호 고르기.
// 이스터에그는 찾기 전까지 이름·방법을 가린다(??? 칸). 계산은 lib/dex.js, 받기는 claimDex 트랜잭션.
import { useState } from 'react';
import { Box, Typography, Dialog } from '@mui/material';
import { DEX_CATS, DEX_TIERS, MASTER, EGGS, dexList, dexFound, dexProgress, claimable, titlesOf, shownTitle } from '../lib/dex';
import { itemOf } from '../lib/hamsterEconomy';
import { PLACES } from '../lib/hamsterWalk';
import { seedOf } from '../lib/garden';
import { plantSprite } from '../lib/plantSprites';
import { FUR_BASE } from '../lib/hamsterFur';
import { Thumb } from './HamsterShop';
import { vegOf } from '../lib/farm';
import { animalOf } from '../lib/ranch';
import { recipeOf } from '../lib/kitchen';
import { vegSprite, animalSprite } from '../lib/farmSprites';
import { visitorOf } from '../lib/crossroad';
import { visitorSprite } from '../lib/crossroadArt';

const font = "'Noto Sans KR',sans-serif", jua = "'Jua',sans-serif";
// 털색 이름 → 견본 색
const FUR_SWATCH = { 회색: '#a9a29b', 주황: '#e89a4e', 꿀색: '#f3c88c', 갈색: '#8a6248', 보라: '#9a6ac4', 하양: '#f2f0ea', 먹색: '#6f6a66', 베이지: '#c9b8a6', 캐러멜: '#d9a06a', 크림: FUR_BASE[0] };

function Cell({ found, label, children }) {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px', p: '6px 2px', borderRadius: '12px', bgcolor: found ? 'var(--cy-bar)' : 'transparent', border: `1.5px ${found ? 'solid' : 'dashed'} var(--cy-line)`, minWidth: 0 }}>
      <Box sx={{ width: 52, height: 52, display: 'flex', alignItems: 'center', justifyContent: 'center', filter: found ? 'none' : 'brightness(0) opacity(0.18)' }}>{children}</Box>
      <Typography sx={{ width: '100%', textAlign: 'center', fontSize: '0.68rem', fontFamily: font, color: found ? 'var(--cy-text)' : 'var(--cy-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', px: '2px' }}>{found ? label : '???'}</Typography>
    </Box>
  );
}

export default function DexDialog({ open, onClose, me, partner, stageName = '햄찌', onClaim, onTitle, embed = false }) {
  const [cat, setCat] = useState('wear');
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState(null);
  const list = dexList(cat), found = new Set(dexFound(cat, me, partner)), pr = dexProgress(cat, me, partner);
  const claims = claimable(me, partner), titles = titlesOf(me), cur = shownTitle(me);
  const claim = async (c) => {
    if (busy) return;
    setBusy(true); setMsg(null);
    try {
      const r = await onClaim(c.key);
      setMsg(r?.ok ? `🎉 칭호 '${c.title}' + ${c.coin}코인${c.item ? ' + 황금 햄찌 트로피!' : ''}` : '지금은 받을 수 없어요');
    } catch (e) { console.error('도감 보상 오류:', e); setMsg('받지 못했어요. 잠시 후 다시 해 주세요'); }
    setBusy(false);
  };
  const cell = (id) => {
    const f = found.has(id);
    if (cat === 'wear' || cat === 'deco') { const it = itemOf(id); return <Cell key={id} found={f} label={it?.name ?? id}>{it && <Thumb it={it} box={cat === 'wear' ? 52 : 44} stageName={stageName} />}</Cell>; }
    if (cat === 'fur') return <Cell key={id} found={f} label={id}><Box sx={{ width: 34, height: 34, borderRadius: '50%', bgcolor: FUR_SWATCH[id] ?? '#ccc', border: '2px solid rgba(0,0,0,0.25)' }} /></Cell>;
    if (cat === 'flower') { const s = seedOf(id); return <Cell key={id} found={f} label={s?.name}><Box component="img" src={plantSprite(id, 3)} alt="" sx={{ width: 33, height: 44, imageRendering: 'pixelated' }} /></Cell>; }
    if (cat === 'rare') {
      if (id.startsWith('mut:')) { const k = id.slice(4); return <Cell key={id} found={f} label={k === 'gold' ? '황금꽃' : '거대꽃'}><Box component="img" src={plantSprite('sunflower', 3, { gold: k === 'gold' })} alt="" sx={{ width: k === 'gold' ? 33 : 40, height: k === 'gold' ? 44 : 53, imageRendering: 'pixelated' }} /></Cell>; }
      const s = seedOf(id); return <Cell key={id} found={f} label={f ? s?.name : '???'}><Box component="img" src={plantSprite(id, 3)} alt="" sx={{ width: 33, height: 44, imageRendering: 'pixelated' }} /></Cell>;
    }
    if (cat === 'veg') { const v = vegOf(id); return <Cell key={id} found={f} label={v?.name}><Box component="img" src={vegSprite(id, 3)} alt="" sx={{ width: 33, height: 44, imageRendering: 'pixelated' }} /></Cell>; }
    if (cat === 'animal') { const a = animalOf(id); return <Cell key={id} found={f} label={a?.name}><Box component="img" src={animalSprite(id, true)} alt="" sx={{ width: 50, height: 40, imageRendering: 'pixelated' }} /></Cell>; }
    if (cat === 'dish') { const r = recipeOf(id); return <Cell key={id} found={f} label={r?.name}><Box sx={{ fontSize: '1.9rem' }}>{r?.emoji}</Box></Cell>; }
    if (cat === 'visitor') return <Cell key={id} found={f} label={visitorOf(id)?.name}><Box component="img" src={visitorSprite(id, 0)} alt="" sx={{ width: 50, height: 36, imageRendering: 'pixelated' }} /></Cell>;
    if (cat === 'walk') { const p = PLACES.find((x) => x.id === id); return <Cell key={id} found={f} label={p?.name}><Box sx={{ fontSize: '1.9rem' }}>{p?.emoji}</Box></Cell>; }
    const e = EGGS.find((x) => x.id === id);
    return f ? <Cell key={id} found label={e.name}><Box sx={{ fontSize: '1.9rem' }}>{e.emoji}</Box></Cell>
      : <Cell key={id} found={false} label="???"><Box sx={{ fontSize: '1.9rem' }}>🥚</Box></Cell>;
  };
  const info = DEX_CATS.find((c) => c.id === cat);
  const body = (
      <>
        {/* 칭호 */}
        <Box sx={{ px: '14px', pb: '8px' }}>
          <Typography sx={{ fontSize: '0.76rem', color: 'var(--cy-muted)', fontFamily: font, mb: '4px' }}>내 칭호</Typography>
          <Box sx={{ display: 'flex', gap: '6px', overflowX: 'auto', scrollbarWidth: 'none', '&::-webkit-scrollbar': { display: 'none' } }}>
            {titles.length ? titles.map((t) => (
              <Box key={t} component="button" type="button" aria-pressed={cur === t} onClick={() => onTitle(cur === t ? '' : t)}
                sx={{ flexShrink: 0, minHeight: 34, px: '10px', borderRadius: '999px', cursor: 'pointer', fontFamily: font, fontSize: '0.76rem', fontWeight: 700, border: `1.5px solid ${cur === t ? '#E0A800' : 'var(--cy-line)'}`, bgcolor: cur === t ? 'rgba(255,200,40,0.18)' : 'var(--cy-bar)', color: cur === t ? '#B07800' : 'var(--cy-text)' }}>{t === MASTER.title ? '👑 ' : '🏅 '}{t}</Box>
            )) : <Typography sx={{ fontSize: '0.8rem', color: 'var(--cy-muted)', fontFamily: font }}>아직 없어요</Typography>}
          </Box>
        </Box>
        {/* 분야 탭 */}
        <Box sx={{ display: 'flex', gap: '6px', px: '14px', pt: '6px', pb: '8px', overflowX: 'auto', scrollbarWidth: 'none', '&::-webkit-scrollbar': { display: 'none' } }}>
          {DEX_CATS.map((c) => {
            const p = dexProgress(c.id, me, partner), on = c.id === cat, ready = claims.some((x) => x.cat === c.id);
            return (
              <Box key={c.id} component="button" type="button" aria-pressed={on} onClick={() => setCat(c.id)}
                sx={{ position: 'relative', flexShrink: 0, minHeight: 40, px: '11px', borderRadius: '12px', cursor: 'pointer', fontFamily: font, fontSize: '0.78rem', fontWeight: 700, border: `1.5px solid ${on ? 'var(--cy-title)' : 'var(--cy-line)'}`, bgcolor: on ? 'var(--cy-bar)' : 'transparent', color: on ? 'var(--cy-title)' : 'var(--cy-text)' }}>
                {c.emoji} {c.name} {p.n}/{p.total}
                {ready && <Box component="span" aria-label="받을 보상 있음" sx={{ position: 'absolute', top: -4, right: -4, width: 12, height: 12, borderRadius: '50%', bgcolor: '#FF5C8A', border: '2px solid var(--cy-panel)' }} />}
              </Box>
            );
          })}
        </Box>
        <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto', px: '14px', pb: 'calc(env(safe-area-inset-bottom) + 16px)' }}>
          {/* 진행도 + 보상 */}
          <Box sx={{ p: '10px 12px', borderRadius: '14px', border: '1.5px solid var(--cy-line)', mb: '10px' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: '6px' }}>
              <Typography sx={{ fontFamily: jua, fontSize: '0.95rem', color: 'var(--cy-text)' }}>{info.emoji} {info.name}</Typography>
              <Typography sx={{ fontFamily: font, fontSize: '0.82rem', fontWeight: 700, color: 'var(--cy-title)' }}>{pr.n} / {pr.total} ({Math.floor(pr.ratio * 100)}%)</Typography>
            </Box>
            <Box sx={{ position: 'relative', height: 10, borderRadius: '6px', bgcolor: 'var(--cy-bar)', overflow: 'hidden' }}>
              <Box sx={{ width: `${pr.ratio * 100}%`, height: '100%', bgcolor: 'var(--cy-title)', borderRadius: '6px' }} />
              <Box sx={{ position: 'absolute', left: '50%', top: 0, bottom: 0, width: 2, bgcolor: 'var(--cy-panel)' }} />
            </Box>
            <Box sx={{ display: 'flex', gap: '6px', mt: '8px', flexWrap: 'wrap' }}>
              {DEX_TIERS.map((t, i) => {
                const key = `${cat}:${t.key}`, c = claims.find((x) => x.key === key), done = !!me?.dex?.got?.[key];
                return (
                  <Box key={key} component="button" type="button" disabled={!c || busy} onClick={() => c && claim(c)}
                    sx={{ flex: 1, minWidth: 140, minHeight: 44, borderRadius: '12px', cursor: c ? 'pointer' : 'default', fontFamily: font, fontSize: '0.74rem', fontWeight: 700, lineHeight: 1.3, border: 'none', bgcolor: c ? '#FF6B9D' : 'var(--cy-bar)', color: c ? '#fff' : 'var(--cy-muted)' }}>
                    {done ? '✓ ' : c ? '🎁 받기 · ' : t.at === 1 ? '전부 모으면 · ' : '절반 모으면 · '}🏅{info.titles[i]} +{t.coin}
                  </Box>
                );
              })}
            </Box>
            {claims.find((x) => x.key === 'master') && (
              <Box component="button" type="button" disabled={busy} onClick={() => claim(claims.find((x) => x.key === 'master'))}
                sx={{ mt: '8px', width: '100%', minHeight: 48, borderRadius: '12px', border: 'none', cursor: 'pointer', bgcolor: '#E0A800', color: '#fff', fontFamily: jua, fontSize: '0.95rem' }}>👑 도감 완성! 전설의 수집가 + 황금 햄찌 트로피 받기</Box>
            )}
            {msg && <Typography role="status" sx={{ mt: '8px', fontSize: '0.82rem', fontFamily: font, color: 'var(--cy-text)', textAlign: 'center' }}>{msg}</Typography>}
          </Box>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '6px' }}>
            {list.map(cell)}
          </Box>
          {cat === 'egg' && found.size > 0 && (
            <Box sx={{ mt: '10px' }}>
              {EGGS.filter((e) => found.has(e.id)).map((e) => <Typography key={e.id} sx={{ fontSize: '0.76rem', color: 'var(--cy-text)', fontFamily: font, lineHeight: 1.7 }}>{e.emoji} {e.name} — {e.how}</Typography>)}
            </Box>
          )}
          <Typography sx={{ mt: '12px', fontSize: '0.74rem', color: 'var(--cy-muted)', fontFamily: font, textAlign: 'center' }}>모든 분야({DEX_CATS.length}개)를 채우면 👑 전설의 수집가 + 황금 햄찌 트로피(+{MASTER.coin}코인)</Typography>
        </Box>
      </>
  );
  if (embed) return body;   // 기타 창(EtcDialog)의 탭 안에 들어갈 때
  return (
    <Dialog open={open} onClose={onClose} fullScreen PaperProps={{ className: 'cy-pop', sx: { backgroundImage: 'none' } }}>
      <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', pt: 'calc(env(safe-area-inset-top) + 10px)', boxSizing: 'border-box' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', px: '14px', pb: '6px' }}>
          <Typography sx={{ flex: 1, fontFamily: jua, fontSize: '1.2rem', color: 'var(--cy-title)' }}>📖 햄찌 도감</Typography>
          <Box component="button" type="button" onClick={onClose} aria-label="닫기" sx={{ width: 44, height: 44, borderRadius: '50%', border: 'none', bgcolor: 'transparent', color: 'var(--cy-text)', fontSize: '1.4rem', cursor: 'pointer' }}>✕</Box>
        </Box>
        {body}
      </Box>
    </Dialog>
  );
}
