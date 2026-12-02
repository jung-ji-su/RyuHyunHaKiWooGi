import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Typography, Button } from '@mui/material';
import { collection, query, where, getDocs, doc } from 'firebase/firestore';
import { db, storage } from './firebase';
import { alpha, B } from './lib/constants';
import { GIFT, removeVoiceGift } from './lib/voiceGift';

const COUPLE_ID = 'jisu_hyunha';
const USERS = ['지수', '현하'];
const fmtDate = (ts) => { const d = ts?.toDate?.(); return d ? `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` : ''; };

// 햄찌가왕 — 열어 본 음성 선물을 모아 듣는 곳. 받은 것 / 보낸 것 탭, 재생, 삭제(Storage 파일까지).
export default function VoiceArchive({ currentUser }) {
  const navigate = useNavigate();
  const other = USERS.find((u) => u !== currentUser) ?? '';
  const [tab, setTab] = useState('in');
  const [items, setItems] = useState(null);       // null=로딩
  const [error, setError] = useState(false);
  const [playing, setPlaying] = useState('');
  const [fail, setFail] = useState('');
  const [busyId, setBusyId] = useState('');
  const [toast, setToast] = useState('');
  const audioRef = useRef(null);

  const stopAudio = () => { const a = audioRef.current; if (a) { a.onended = null; a.onerror = null; a.pause(); audioRef.current = null; } setPlaying(''); };
  const load = useCallback(async () => {
    setError(false);
    try {
      const [a, b] = await Promise.all([
        getDocs(query(collection(db, GIFT.coll), where('to', '==', currentUser))),
        getDocs(query(collection(db, GIFT.coll), where('from', '==', currentUser))),
      ]);
      const m = new Map(); [...a.docs, ...b.docs].forEach((d) => m.set(d.id, { id: d.id, ...d.data() }));
      setItems([...m.values()].sort((x, y) => (y.createdAt?.toMillis?.() ?? 0) - (x.createdAt?.toMillis?.() ?? 0)));
    } catch (e) { console.error('햄찌가왕 불러오기 오류:', e); setError(true); }
  }, [currentUser]);
  useEffect(() => { load(); return () => stopAudio(); }, [load]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 2400); return () => clearTimeout(t); }, [toast]);

  const play = (it) => {
    if (playing === it.id) { stopAudio(); return; }
    stopAudio(); setFail('');
    const a = new Audio(it.url); audioRef.current = a;
    a.onended = () => setPlaying('');
    a.onerror = () => { setPlaying(''); setFail(it.id); };
    setPlaying(it.id);
    a.play().catch(() => { setPlaying(''); setFail(it.id); });   // 사용자 탭 안에서 바로 호출 — iOS 자동재생 제한을 피한다
  };

  const remove = async (it) => {
    const mine = it.from === currentUser;
    if (!window.confirm(mine && !it.openedAt ? '이 선물을 거둘까요? 상대 마을의 상자가 사라져요.' : '이 음성을 삭제할까요? 상대 목록에서도 사라지고 되돌릴 수 없어요.')) return;
    stopAudio(); setBusyId(it.id);
    try {
      const r = await removeVoiceGift(db, storage, doc(db, 'couple_tamagotchi', COUPLE_ID), it, currentUser);
      if (!r.ok) { setToast('지울 수 없어요'); }
      else { setItems((l) => (l ?? []).filter((x) => x.id !== it.id)); setToast('삭제했어요'); }
    } catch (e) { console.error('음성 삭제 오류:', e); setToast('삭제에 실패했어요. 다시 시도해 주세요'); }
    finally { setBusyId(''); }
  };

  const list = (items ?? []).filter((it) => (tab === 'in' ? it.to === currentUser : it.from === currentUser));
  const tabBtn = (id, label) => (
    <Box component="button" type="button" role="tab" aria-selected={tab === id} onClick={() => { stopAudio(); setTab(id); }}
      sx={{ flex: 1, minHeight: 44, borderRadius: '12px', cursor: 'pointer', font: 'inherit', fontFamily: "'Jua',sans-serif", fontSize: '0.95rem', WebkitTapHighlightColor: 'transparent',
        border: `1.5px solid ${tab === id ? B.pants : alpha(B.dark, '1c')}`, bgcolor: tab === id ? B.pants : 'transparent', color: tab === id ? '#fff' : B.dark }}>
      {label}
    </Box>
  );
  const small = { fontSize: '0.74rem', color: alpha(B.dark, 'aa'), fontFamily: "'Noto Sans KR',sans-serif", lineHeight: 1.4 };

  return (
    <Box sx={{ p: '14px 14px 90px', maxWidth: 520, mx: 'auto' }}>
      <Typography sx={{ fontFamily: "'Jua',sans-serif", color: B.pants, fontSize: '1.2rem' }}>👑 햄찌가왕</Typography>
      <Typography sx={{ ...small, mb: '10px' }}>열어 본 목소리 선물이 여기에 모여요. 새 선물은 마을에서 상자를 눌러 열어요.</Typography>
      <Box role="tablist" sx={{ display: 'flex', gap: '8px', mb: '12px' }}>{tabBtn('in', '받은 목소리')}{tabBtn('out', '보낸 목소리')}</Box>

      {error && (
        <Box sx={{ textAlign: 'center', py: 4 }}>
          <Typography sx={{ ...small, mb: 1 }}>😿 불러오지 못했어요</Typography>
          <Button onClick={load} sx={{ minHeight: 44, color: B.pants, textDecoration: 'underline' }}>다시 시도</Button>
        </Box>
      )}
      {!error && items === null && <Typography sx={{ ...small, textAlign: 'center', py: 4 }}>불러오는 중...</Typography>}
      {!error && items && list.length === 0 && (
        <Box sx={{ textAlign: 'center', py: 5 }}>
          <Typography sx={{ ...small, wordBreak: 'keep-all' }}>{tab === 'in' ? `아직 받은 목소리가 없어요. ${other}의 선물상자를 열면 여기에 모여요.` : `보낸 목소리가 없어요. ${other}의 마을에 놀러 가서 [🎁 선물 두고 가기]를 눌러 보세요.`}</Typography>
        </Box>
      )}

      {list.map((it) => {
        const incoming = it.to === currentUser, opened = !!it.openedAt, who = incoming ? it.from : it.to, busy = busyId === it.id;
        return (
          <Box key={it.id} sx={{ display: 'flex', alignItems: 'center', gap: '10px', p: '10px 12px', mb: '8px', borderRadius: '14px', bgcolor: B.surface, border: `1.5px solid ${alpha(B.dark, '0d')}` }}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography sx={{ fontFamily: "'Jua',sans-serif", color: B.dark, fontSize: '0.98rem', lineHeight: 1.3 }}>{incoming ? `${who}의 목소리` : `${who}에게 보낸 목소리`}</Typography>
              <Typography sx={small}>{fmtDate(it.createdAt)} · {it.dur ? `${it.dur}초` : ''}{!opened ? (incoming ? ' · 🎁 아직 안 열었어요' : ' · 🎁 아직 안 열었어요') : ''}</Typography>
              {fail === it.id && <Typography role="alert" sx={{ ...small, color: '#B3261E', fontWeight: 700 }}>이 기기에서는 재생할 수 없는 녹음이에요</Typography>}
            </Box>
            {incoming && !opened ? (
              <Button onClick={() => navigate('/village')} sx={{ minHeight: 44, borderRadius: '999px', px: '12px', fontFamily: "'Jua',sans-serif", fontSize: '0.82rem', color: B.pants, border: `1.5px solid ${alpha(B.pants, '66')}`, whiteSpace: 'nowrap' }}>마을에서 열기</Button>
            ) : (
              <Button aria-label={playing === it.id ? '멈춤' : '재생'} onClick={() => play(it)} disabled={busy}
                sx={{ minWidth: 44, width: 44, height: 44, p: 0, borderRadius: '50%', fontSize: '1.1rem', color: '#fff', bgcolor: B.pants, '&:hover': { bgcolor: B.pantsHover } }}>{playing === it.id ? '⏹' : '▶'}</Button>
            )}
            <Button aria-label={!incoming && !opened ? '거두기' : '삭제'} onClick={() => remove(it)} disabled={busy || (incoming && !opened)}
              sx={{ minWidth: 44, width: 44, height: 44, p: 0, borderRadius: '50%', fontSize: '1rem', color: alpha(B.dark, 'aa'), '&.Mui-disabled': { opacity: 0.3 } }}>{busy ? '…' : '🗑'}</Button>
          </Box>
        );
      })}

      {toast && <Typography role="status" sx={{ position: 'fixed', left: '50%', bottom: 96, transform: 'translateX(-50%)', px: '16px', py: '8px', borderRadius: '999px', bgcolor: alpha(B.dark, 'ee'), color: '#fff', fontSize: '0.82rem', fontFamily: "'Noto Sans KR',sans-serif", zIndex: 3000 }}>{toast}</Typography>}
    </Box>
  );
}
