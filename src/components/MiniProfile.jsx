import { useRef, useState } from 'react';
import { Box, Dialog, InputBase, Typography } from '@mui/material';
import { keyframes } from '@mui/material/styles';
import { dressedSprite, stageSprite, eggSprite, PIXEL_IMG } from '../lib/pixelSprites';
import { outfitOf, petsOf } from '../lib/hamsterEconomy';
import { MOODS, PROFILE, profileOf, moodToday, dPlus, fmtDot, cleanStart } from '../lib/minihomeAlbum';
import { uploadAlbumPhoto } from '../lib/albumUpload';
import FramePhotoPicker from './FramePhotoPicker';
import { shownTitle, MASTER } from '../lib/dex';

// 햄찌홈피 프로필(2026-12-09) — 싸이월드 왼쪽 프로필 칸처럼: 오늘의 기분 · 프로필 그림(옷 입은 햄찌, 또는 사진 + 구석에 작은 햄찌) · 상태 메시지 · 사귄 날·D+.
// 저장: <주인>.profile(필드 경로로 그 값 하나만) · 사귄 날은 couple_config/jisu_hyunha.startDate(둘이 같이). 고치기는 내 홈피에서만.
const CY_FONT = '"Galmuri11","Gulim","굴림","Dotum","돋움","Noto Sans KR",sans-serif';
const cyBtn = { minHeight: 40, px: '10px', border: '1px solid var(--cy-line)', borderRadius: '3px', bgcolor: 'var(--cy-panel)', color: 'var(--cy-title)', fontSize: '0.76rem', fontWeight: 800, cursor: 'pointer', fontFamily: CY_FONT, whiteSpace: 'nowrap', flexShrink: 0, '&:disabled': { opacity: 0.45, cursor: 'default' } };
const cyInput = { height: 40, px: '8px', border: '1px solid var(--cy-line)', borderRadius: '3px', fontFamily: CY_FONT, fontSize: '0.84rem', color: 'var(--cy-text)', bgcolor: 'var(--cy-panel)' };
const bob = keyframes`0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}`;
const noMotion = { '@media (prefers-reduced-motion: reduce)': { animation: 'none' } };

function hamsterOf(u, stages) {
  const idx = Math.max(0, Math.min(u?.stage ?? 0, stages.length - 1));
  if (idx <= 0) return eggSprite(false);
  const name = stages[idx].name;
  return dressedSprite(name, outfitOf(u), false, null) || stageSprite(name);
}

export default function MiniProfile({ db, storage, me, owner, partnerName, ownerData, stages, today, startDate, onSave, onSaveStart }) {
  const isOwner = me === owner;
  const prof = profileOf(ownerData);
  const mood = moodToday(ownerData, today);
  const d = dPlus(startDate, today);
  const ham = hamsterOf(ownerData, stages);
  const idx = Math.max(0, Math.min(ownerData?.stage ?? 0, stages.length - 1));
  const kids = petsOf(ownerData).filter((p) => p.born).length;
  const [edit, setEdit] = useState(false);
  return (
    <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto', overflowX: 'hidden', WebkitOverflowScrolling: 'touch', border: '1px solid var(--cy-line)', borderRadius: '4px', bgcolor: 'var(--cy-panel)', p: '8px', fontFamily: CY_FONT }}>
      <Box sx={{ display: 'flex', alignItems: 'baseline', gap: '6px', mb: '6px', borderBottom: '2px solid var(--cy-title)', pb: '3px' }}>
        <Typography sx={{ fontFamily: CY_FONT, fontWeight: 800, color: 'var(--cy-title)', fontSize: '0.9rem' }}><span className="cy-glitter">프로필</span> <span className="cy-twinkle" aria-hidden="true">✦</span></Typography>
        <Typography sx={{ ml: 'auto', fontFamily: CY_FONT, fontSize: '0.74rem', color: 'var(--cy-sub)', fontWeight: 700 }}>TODAY IS.. {mood ? `${mood.emoji} ${mood.label}` : '❔'}</Typography>
      </Box>
      {shownTitle(ownerData) && (   // 도감 칭호(lib/dex) — 도감에서 고른 것
        <Typography sx={{ display: 'inline-block', mb: '6px', px: '8px', py: '2px', borderRadius: '999px', bgcolor: 'rgba(255,200,40,0.18)', border: '1px solid #E0A800', color: '#B07800', fontFamily: CY_FONT, fontSize: '0.74rem', fontWeight: 800 }}>{shownTitle(ownerData) === MASTER.title ? '👑' : '🏅'} {shownTitle(ownerData)}</Typography>
      )}
      {/* 프로필 그림 */}
      <Box sx={{ position: 'relative', width: '100%', boxSizing: 'border-box', aspectRatio: '4 / 3', border: '1px solid var(--cy-line)', overflow: 'hidden', bgcolor: '#fdf1e6', backgroundImage: prof.mode === 'photo' ? 'none' : 'linear-gradient(#fde3ea 0 62%, #e8d2b8 62% 100%)' }}>
        {prof.mode === 'photo' ? <>
          <Box component="img" src={prof.photo} alt={`${owner} 프로필 사진`} sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
          <Box sx={{ position: 'absolute', right: 8, bottom: 8, width: 64, height: 64, borderRadius: '50%', bgcolor: 'rgba(255,255,255,.88)', border: '2px solid #fff', boxShadow: '0 2px 6px rgba(0,0,0,.25)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', overflow: 'hidden' }}>
            {ham && <Box component="img" src={ham} alt="" sx={{ ...PIXEL_IMG, width: 52, height: 52, mb: '2px', animation: `${bob} 2.2s ease-in-out infinite`, ...noMotion }} />}
          </Box>
        </> : (
          <Box sx={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', pb: '8%' }}>
            <Box sx={{ position: 'absolute', left: '50%', bottom: '7%', width: 120, height: 14, ml: '-60px', borderRadius: '50%', bgcolor: 'rgba(80,50,30,.18)' }} />
            {ham && <Box component="img" src={ham} alt={`${owner}의 햄찌`} sx={{ ...PIXEL_IMG, position: 'relative', width: 150, height: 150, animation: `${bob} 2.4s ease-in-out infinite`, ...noMotion }} />}
          </Box>
        )}
      </Box>
      {/* 상태 메시지 */}
      <Box sx={{ mt: '8px', p: '8px', border: '1px dashed var(--cy-line)', bgcolor: 'var(--cy-bar, transparent)', minHeight: 40 }}>
        <Typography sx={{ fontFamily: CY_FONT, fontSize: '0.86rem', color: prof.msg ? 'var(--cy-text)' : 'var(--cy-muted)', wordBreak: 'break-all' }}>{prof.msg || (isOwner ? '상태 메시지를 적어 보세요' : '상태 메시지가 없어요')}</Typography>
      </Box>
      {/* 사귄 날 · D+ */}
      <Box sx={{ mt: '8px', p: '10px 8px', border: '1px solid var(--cy-line)', textAlign: 'center', bgcolor: 'var(--cy-reply)' }}>
        <Typography sx={{ fontFamily: CY_FONT, fontSize: '0.82rem', color: 'var(--cy-title)', fontWeight: 800 }}>💑 {owner} ♥ {partnerName}</Typography>
        {d ? <>
          <Typography className="cy-glitter" sx={{ fontFamily: CY_FONT, fontSize: '1.6rem', fontWeight: 900, color: '#ff4f86', lineHeight: 1.3 }}>D+{d.toLocaleString()}</Typography>
          <Typography sx={{ fontFamily: CY_FONT, fontSize: '0.7rem', color: 'var(--cy-muted)' }}>since {fmtDot(startDate)}</Typography>
        </> : <Typography sx={{ fontFamily: CY_FONT, fontSize: '0.74rem', color: 'var(--cy-muted)', mt: '4px' }}>{isOwner ? '프로필 고치기에서 사귄 날을 정해 주세요' : '사귄 날이 아직 없어요'}</Typography>}
      </Box>
      <Typography sx={{ mt: '8px', fontFamily: CY_FONT, fontSize: '0.7rem', color: 'var(--cy-muted)', textAlign: 'center' }}>🐹 {stages[idx].name}{kids ? ` · 👶 아기 ${kids}마리` : ''}</Typography>
      {isOwner && <Box component="button" type="button" onClick={() => setEdit(true)} sx={{ ...cyBtn, mt: '8px', width: '100%', bgcolor: 'var(--cy-title)', color: '#fff' }}>✏️ 프로필 고치기</Box>}
      {edit && <ProfileEdit db={db} storage={storage} me={me} prof={prof} mood={mood} startDate={startDate} onClose={() => setEdit(false)} onSave={onSave} onSaveStart={onSaveStart} />}
    </Box>
  );
}

function ProfileEdit({ db, storage, me, prof, mood, startDate, onClose, onSave, onSaveStart }) {
  const [mode, setMode] = useState(prof.mode);
  const [photo, setPhoto] = useState(prof.photo);
  const [msg, setMsg] = useState(prof.msg);
  const [md, setMd] = useState(mood?.id ?? null);
  const [start, setStart] = useState(startDate ?? '');
  const [pick, setPick] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const fileRef = useRef(null);
  const upload = async (f) => {
    if (!f) return;
    setBusy(true); setErr('');
    try { const r = await uploadAlbumPhoto(db, storage, me, me, f, '', '프로필 사진'); setPhoto(r.url); setMode('photo'); }
    catch (e) { console.error('프로필 사진 올리기 오류:', e); setErr('사진을 올리지 못했어요'); }
    finally { setBusy(false); }
  };
  const save = async () => {
    setBusy(true); setErr('');
    try {
      await onSave({ mode, photo, msg, mood: md });
      const s = cleanStart(start);
      if (s !== (startDate ?? null) && (s || !start)) await onSaveStart(s);
      onClose();
    } catch (e) { console.error('프로필 저장 오류:', e); setErr('저장하지 못했어요. 잠시 뒤 다시 해 주세요'); }
    finally { setBusy(false); }
  };
  const lab = { fontFamily: CY_FONT, fontSize: '0.74rem', fontWeight: 800, color: 'var(--cy-title)', mt: '12px', mb: '4px' };
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs" PaperProps={{ className: 'cy-pop', sx: { borderRadius: '10px', border: '1px solid var(--cy-line)', m: '12px', maxHeight: 'calc(100% - 24px)' } }}>
      <Box sx={{ p: '12px', overflowY: 'auto', fontFamily: CY_FONT }}>
        <Typography sx={{ fontFamily: CY_FONT, fontWeight: 900, color: 'var(--cy-title)', fontSize: '1rem' }}>✏️ 프로필 고치기</Typography>
        <Typography sx={lab}>프로필 그림</Typography>
        <Box sx={{ display: 'flex', gap: '6px' }}>
          {[['hamster', '🐹 옷 입은 햄찌'], ['photo', '📷 사진 + 작은 햄찌']].map(([k, t]) => (
            <Box key={k} component="button" type="button" aria-pressed={mode === k} onClick={() => (k === 'photo' && !photo ? setPick(true) : setMode(k))}
              sx={{ ...cyBtn, flex: 1, bgcolor: mode === k ? 'var(--cy-title)' : 'var(--cy-panel)', color: mode === k ? '#fff' : 'var(--cy-title)' }}>{t}</Box>
          ))}
        </Box>
        {mode === 'photo' && photo && <Box component="img" src={photo} alt="" sx={{ mt: '6px', width: '100%', maxHeight: 140, objectFit: 'cover', border: '1px solid var(--cy-line)' }} />}
        <Box sx={{ display: 'flex', gap: '6px', mt: '6px' }}>
          <Box component="button" type="button" disabled={busy} onClick={() => fileRef.current?.click()} sx={{ ...cyBtn, flex: 1 }}>{busy ? '올리는 중…' : '사진 올리기'}</Box>
          <Box component="button" type="button" disabled={busy} onClick={() => setPick(true)} sx={{ ...cyBtn, flex: 1 }}>추억에서 고르기</Box>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ''; }} />
        </Box>
        <Typography sx={{ fontFamily: CY_FONT, fontSize: '0.62rem', color: 'var(--cy-muted)', mt: '3px' }}>올린 사진은 사진첩에도 같이 들어가요</Typography>
        <Typography sx={lab}>상태 메시지</Typography>
        <InputBase fullWidth value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="오늘의 한마디(40자)" inputProps={{ maxLength: PROFILE.msgMax, 'aria-label': '상태 메시지' }} sx={cyInput} />
        <Typography sx={lab}>오늘의 기분</Typography>
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '4px' }}>
          {MOODS.map((m) => (
            <Box key={m.id} component="button" type="button" aria-pressed={md === m.id} onClick={() => setMd(md === m.id ? null : m.id)}
              sx={{ ...cyBtn, px: '4px', bgcolor: md === m.id ? '#ffe3ee' : 'var(--cy-panel)', borderColor: md === m.id ? '#ff4f86' : 'var(--cy-line)', color: 'var(--cy-text)' }}>{m.emoji} {m.label}</Box>
          ))}
        </Box>
        <Typography sx={lab}>사귄 날 <Box component="span" sx={{ fontWeight: 400, color: 'var(--cy-muted)', fontSize: '0.64rem' }}>(둘이 같이 써요)</Box></Typography>
        <InputBase fullWidth type="date" value={start} onChange={(e) => setStart(e.target.value)} inputProps={{ 'aria-label': '사귄 날', max: new Date().toISOString().slice(0, 10) }} sx={cyInput} />
        {err && <Typography role="alert" sx={{ mt: '8px', fontFamily: CY_FONT, fontSize: '0.74rem', color: '#c0392b' }}>{err}</Typography>}
        <Box sx={{ display: 'flex', gap: '6px', mt: '14px' }}>
          <Box component="button" type="button" onClick={onClose} sx={{ ...cyBtn, flex: 1 }}>취소</Box>
          <Box component="button" type="button" disabled={busy} onClick={save} sx={{ ...cyBtn, flex: 2, bgcolor: 'var(--cy-title)', color: '#fff' }}>저장</Box>
        </Box>
      </Box>
      <FramePhotoPicker open={pick} current={null} onPick={(u) => { setPick(false); if (u) { setPhoto(u); setMode('photo'); } }} onClose={() => setPick(false)} />
    </Dialog>
  );
}
