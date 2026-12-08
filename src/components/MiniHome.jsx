import { useEffect, useRef, useState } from 'react';
import { Box, Dialog, InputBase, Typography } from '@mui/material';
import { httpsCallable } from 'firebase/functions';
import { addDoc, arrayRemove, arrayUnion, collection, deleteDoc, limit, onSnapshot, orderBy, query, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { functions } from '../firebase';
import { BGM, POST_COIN, TEXT_MAX, REPLIES_MAX, bgmOf, buySong, editBgm, rewardPost, postCoinLeft, ilchonNameOf, cleanText, fmtStamp, minimiOf } from '../lib/minihome';
import { coinsOf } from '../lib/hamsterEconomy';

// 햄찌홈피 2단계(2026-12-07) — BGM 플레이어 · 일촌평 · 방명록. 저장·코인 규칙은 lib/minihome.js.
const CY_FONT = '"Galmuri11","Gulim","굴림","Dotum","돋움","Noto Sans KR",sans-serif';
const songSearch = httpsCallable(functions, 'songSearch');

const sendNotif = (db, writer, type, content) =>
  addDoc(collection(db, 'notifications'), { writer, type, content, createdAt: serverTimestamp(), isRead: false }).catch((e) => console.error('홈피 알림 오류:', e));


const iconBtn = { minWidth: 34, width: 34, height: 34, p: 0, border: 'none', bgcolor: 'transparent', color: 'var(--cy-title)', fontSize: '0.85rem', cursor: 'pointer', borderRadius: '4px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontFamily: CY_FONT, '&:disabled': { opacity: 0.35, cursor: 'default' } };

export function BgmBar({ bgm, mine, onOpen }) {
  const { song, playing, blocked, err, count, idx } = bgm;
  const text = song ? `${song.title}${song.artist ? ` - ${song.artist}` : ''}` : mine ? 'BGM이 없어요 · 눌러서 골라 보세요' : 'BGM이 없어요';
  const label = err || (blocked ? '화면을 누르면 BGM이 나와요' : '');
  return (
    <Box sx={{ flexShrink: 0, height: 36, display: 'flex', alignItems: 'center', gap: '2px', px: '4px', border: '1px solid var(--cy-line)', borderRadius: '4px', bgcolor: 'var(--cy-panel)', fontFamily: CY_FONT }}>
      <Box sx={{ width: 22, display: 'flex', justifyContent: 'center', flexShrink: 0 }}>
        <span className={`cy-eq${playing ? ' on' : ''}`} aria-hidden="true"><i /><i /><i /></span>
      </Box>
      <Box component={mine ? 'button' : 'div'} type={mine ? 'button' : undefined} onClick={mine ? onOpen : undefined} aria-label={mine ? 'BGM 고르기' : undefined}
        sx={{ flex: 1, minWidth: 0, height: 34, overflow: 'hidden', display: 'flex', flexDirection: 'column', justifyContent: 'center', p: 0, border: 'none', bgcolor: 'transparent', textAlign: 'left', cursor: mine ? 'pointer' : 'default', fontFamily: CY_FONT }}>
        <Box sx={{ overflow: 'hidden', whiteSpace: 'nowrap', fontSize: '0.74rem', fontWeight: 700, color: 'var(--cy-text)', lineHeight: 1.25 }}>
          {song && playing
            ? <span className="cy-mq" style={{ '--cy-mq-dur': `${Math.max(8, text.length * 0.35)}s` }}><span>♪ {text}</span><span aria-hidden="true">♪ {text}</span></span>
            : <span style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis' }}>♪ {text}</span>}
        </Box>
        {(label || count > 1) && <Box sx={{ fontSize: '0.62rem', color: err ? '#c0392b' : 'var(--cy-sub)', fontWeight: 700, lineHeight: 1.2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{label || `${idx + 1}/${count}곡`}</Box>}
      </Box>
      {count > 1 && <Box component="button" type="button" aria-label="이전 곡" onClick={bgm.prev} sx={iconBtn}>⏮</Box>}
      <Box component="button" type="button" aria-label={playing ? 'BGM 끄기' : 'BGM 켜기'} disabled={!song} onClick={bgm.toggle} sx={{ ...iconBtn, fontSize: '0.95rem' }}>{playing ? '■' : '▶'}</Box>
      {count > 1 && <Box component="button" type="button" aria-label="다음 곡" onClick={bgm.next} sx={iconBtn}>⏭</Box>}
      {mine && <Box component="button" type="button" onClick={onOpen} sx={{ ...iconBtn, width: 'auto', minWidth: 44, px: '6px', fontSize: '0.68rem', fontWeight: 800, color: 'var(--cy-on)', bgcolor: 'var(--cy-sub)', height: 24, borderRadius: '3px', ml: '2px' }}>BGM</Box>}
    </Box>
  );
}

// BGM 고르기·사기 — 산 곡이 곧 재생 목록(순서대로, 끝나면 다음 곡). 곡당 BGM.price 코인(서버 트랜잭션).
export function BgmDialog({ open, onClose, db, docRef, me, myData, onPatch, bgm }) {
  const [tab, setTab] = useState('list');
  const [term, setTerm] = useState('');
  const [results, setResults] = useState(null);
  const [searching, setSearching] = useState(false);
  const [msg, setMsg] = useState('');
  const [confirmId, setConfirmId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(null);   // 미리듣기 중인 곡 id
  const pa = useRef(null);
  const b = bgmOf(myData);
  const coins = coinsOf(myData);
  const stopPreview = () => { const a = pa.current; if (a) { a.pause(); a.onended = null; } setPreview(null); };
  const close = () => { stopPreview(); bgm.unduck(); setConfirmId(null); setMsg(''); onClose(); };
  const togglePreview = (s) => {
    if (preview === s.id) { stopPreview(); bgm.unduck(); return; }
    bgm.duck();
    if (!pa.current) pa.current = new Audio();
    const a = pa.current; a.pause(); a.src = s.preview; a.onended = () => { setPreview(null); bgm.unduck(); };
    setPreview(s.id);
    a.play().catch(() => { setPreview(null); setMsg('미리듣기를 못 틀었어요'); });
  };
  useEffect(() => () => { const a = pa.current; if (a) { a.pause(); a.onended = null; } }, []);
  const search = async (e) => {
    e?.preventDefault?.();
    const q = term.trim(); if (!q || searching) return;
    setSearching(true); setMsg('');
    try { const r = await songSearch({ term: q }); setResults((r.data?.results || []).filter((x) => x?.preview)); }
    catch (err) { console.error('BGM 검색 오류:', err); setMsg('검색이 안 됐어요. 잠시 뒤 다시 해 주세요'); }
    finally { setSearching(false); }
  };
  const buy = async (s) => {
    if (busy) return;
    if (confirmId !== String(s.id)) { setConfirmId(String(s.id)); return; }
    setBusy(true); setMsg('');
    try {
      const r = await buySong(db, docRef, me, s);
      if (r.ok) { onPatch({ bgm: r.bgm, coins: r.coins }); setMsg(`🎵 "${s.title}"을(를) 샀어요! 내 BGM 목록에 들어갔어요`); }
      else setMsg(r.error === 'coins' ? `코인이 모자라요 (${BGM.price}코인 필요)` : r.error === 'owned' ? '이미 가진 곡이에요' : r.error === 'full' ? `BGM은 ${BGM.max}곡까지 가질 수 있어요` : '사지 못했어요. 잠시 뒤 다시 해 주세요');
    } catch (err) { console.error('BGM 구매 오류:', err); setMsg('사지 못했어요. 잠시 뒤 다시 해 주세요'); }
    finally { setBusy(false); setConfirmId(null); }
  };
  const edit = async (id, op) => {
    if (busy) return; setBusy(true);
    try { const r = await editBgm(db, docRef, me, id, op); if (r.ok) onPatch({ bgm: r.bgm }); }
    catch (err) { console.error('BGM 목록 저장 오류:', err); setMsg('저장하지 못했어요'); }
    finally { setBusy(false); }
  };
  const owned = new Set(b.list.map((s) => s.id));
  const art = (s) => (s.small ? <Box component="img" src={s.small} alt="" loading="lazy" sx={{ width: 40, height: 40, borderRadius: '3px', objectFit: 'cover', flexShrink: 0, border: '1px solid var(--cy-line)' }} />
    : <Box sx={{ width: 40, height: 40, borderRadius: '3px', bgcolor: 'var(--cy-bar)', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>♪</Box>);
  const small = { minHeight: 36, px: '8px', border: '1px solid var(--cy-line)', borderRadius: '3px', bgcolor: 'var(--cy-panel)', color: 'var(--cy-title)', fontSize: '0.72rem', fontWeight: 800, cursor: 'pointer', fontFamily: CY_FONT, whiteSpace: 'nowrap', flexShrink: 0, '&:disabled': { opacity: 0.5, cursor: 'default' } };
  const row = (s, right) => (
    <Box key={s.id} sx={{ display: 'flex', alignItems: 'center', gap: '8px', py: '6px', borderBottom: '1px dotted var(--cy-line)' }}>
      <Box component="button" type="button" onClick={() => togglePreview(s)} aria-label={preview === String(s.id) ? '미리듣기 멈추기' : '미리듣기'} sx={{ position: 'relative', p: 0, border: 'none', bgcolor: 'transparent', cursor: 'pointer', flexShrink: 0 }}>
        {art(s)}
        <Box sx={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: '0.9rem', textShadow: '0 0 4px #000' }}>{preview === String(s.id) ? '■' : '▶'}</Box>
      </Box>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography sx={{ fontFamily: CY_FONT, fontSize: '0.8rem', fontWeight: 800, color: 'var(--cy-text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.title}</Typography>
        <Typography sx={{ fontFamily: CY_FONT, fontSize: '0.68rem', color: 'var(--cy-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.artist}</Typography>
      </Box>
      {right}
    </Box>
  );
  return (
    <Dialog open={open} onClose={close} fullWidth maxWidth="xs" PaperProps={{ className: 'cy-pop', sx: { borderRadius: '10px', maxHeight: '82vh', border: '1px solid var(--cy-line)' } }}>
      <Box sx={{ p: '10px 8px 0 14px', display: 'flex', alignItems: 'center', gap: '6px' }}>
        <Typography sx={{ flex: 1, fontFamily: CY_FONT, fontWeight: 800, fontSize: '0.98rem', color: 'var(--cy-title)' }}>🎵 <span className="cy-glitter">BGM</span></Typography>
        <Typography sx={{ fontFamily: CY_FONT, fontSize: '0.76rem', fontWeight: 800, color: 'var(--cy-sub)' }}>🪙 {coins}</Typography>
        <Box component="button" type="button" aria-label="닫기" onClick={close} sx={{ ...iconBtn, width: 44, height: 44, color: 'var(--cy-muted)', fontSize: '1rem' }}>✕</Box>
      </Box>
      <Box sx={{ display: 'flex', gap: '4px', px: '14px', borderBottom: '1px solid var(--cy-line)' }}>
        {[['list', `내 BGM 목록 (${b.list.length})`], ['buy', '곡 사기']].map(([k, t]) => (
          <Box key={k} component="button" type="button" onClick={() => { setTab(k); setMsg(''); }}
            sx={{ minHeight: 36, px: '10px', border: '1px solid var(--cy-line)', borderBottom: 'none', borderRadius: '5px 5px 0 0', mb: '-1px', cursor: 'pointer', fontFamily: CY_FONT, fontSize: '0.78rem', fontWeight: 800,
              bgcolor: tab === k ? 'var(--cy-panel)' : 'var(--cy-tab)', color: tab === k ? 'var(--cy-title)' : '#fff' }}>{t}</Box>
        ))}
      </Box>
      <Box sx={{ px: '14px', pb: '14px', pt: '8px', overflowY: 'auto' }}>
        {msg && <Typography role="status" sx={{ fontFamily: CY_FONT, fontSize: '0.74rem', fontWeight: 700, color: 'var(--cy-sub)', mb: '6px', wordBreak: 'keep-all' }}>{msg}</Typography>}
        {tab === 'list' ? (
          b.list.length ? (<>
            <Typography sx={{ fontFamily: CY_FONT, fontSize: '0.7rem', color: 'var(--cy-muted)', mb: '2px', wordBreak: 'keep-all' }}>홈피에 들어오면 위에서부터 차례로 나와요(곡마다 30초 미리듣기). 상대가 놀러 오면 이 목록이 나와요.</Typography>
            {b.list.map((s, i) => row(s, (
              <Box sx={{ display: 'flex', gap: '4px' }}>
                {i > 0 && <Box component="button" type="button" disabled={busy} onClick={() => edit(s.id, 'top')} sx={small}>맨 위로</Box>}
                <Box component="button" type="button" disabled={busy} onClick={() => edit(s.id, b.off.includes(s.id) ? 'on' : 'off')}
                  sx={{ ...small, minWidth: 48, ...(b.off.includes(s.id) ? { color: 'var(--cy-muted)' } : { bgcolor: 'var(--cy-title)', color: 'var(--cy-on)', borderColor: 'var(--cy-title)' }) }}>{b.off.includes(s.id) ? '꺼짐' : '켜짐'}</Box>
              </Box>
            )))}
          </>) : (
            <Box sx={{ py: 3, textAlign: 'center' }}>
              <Typography sx={{ fontFamily: CY_FONT, fontSize: '0.84rem', color: 'var(--cy-text)', wordBreak: 'keep-all' }}>아직 BGM이 없어요.</Typography>
              <Box component="button" type="button" onClick={() => setTab('buy')} sx={{ ...small, mt: '10px', minHeight: 44, px: '16px' }}>곡 사러 가기 ({BGM.price}코인)</Box>
            </Box>
          )
        ) : (<>
          <Box component="form" onSubmit={search} sx={{ display: 'flex', gap: '6px', mb: '6px' }}>
            <InputBase value={term} onChange={(e) => setTerm(e.target.value)} placeholder="노래 제목이나 가수" inputProps={{ 'aria-label': '노래 검색', maxLength: 80, enterKeyHint: 'search' }}
              sx={{ flex: 1, height: 40, px: '10px', border: '1px solid var(--cy-line)', borderRadius: '3px', fontFamily: CY_FONT, fontSize: '0.86rem', color: 'var(--cy-text)', bgcolor: 'var(--cy-panel)' }} />
            <Box component="button" type="submit" disabled={searching || !term.trim()} sx={{ ...small, minHeight: 40, px: '14px', bgcolor: 'var(--cy-title)', color: 'var(--cy-on)', borderColor: 'var(--cy-title)' }}>{searching ? '찾는 중' : '검색'}</Box>
          </Box>
          <Typography sx={{ fontFamily: CY_FONT, fontSize: '0.68rem', color: 'var(--cy-muted)', mb: '4px', wordBreak: 'keep-all' }}>한 곡에 {BGM.price}코인 · 앨범 그림을 누르면 미리 들어 봐요 · 국내 곡 제목이 영어로 나올 수 있어요</Typography>
          {results === null ? null : !results.length ? <Typography sx={{ py: 2, textAlign: 'center', fontFamily: CY_FONT, fontSize: '0.8rem', color: 'var(--cy-muted)' }}>찾는 곡이 없어요</Typography>
            : results.map((s) => row({ ...s, id: String(s.id) }, owned.has(String(s.id))
              ? <Box sx={{ ...small, display: 'flex', alignItems: 'center', color: 'var(--cy-muted)', cursor: 'default' }}>가진 곡</Box>
              : <Box component="button" type="button" disabled={busy} onClick={() => buy(s)}
                  sx={{ ...small, ...(confirmId === String(s.id) ? { bgcolor: 'var(--cy-sub)', color: 'var(--cy-on)', borderColor: 'var(--cy-sub)' } : {}) }}>{confirmId === String(s.id) ? `${BGM.price}코인 사기?` : `🪙 ${BGM.price}`}</Box>))}
        </>)}
      </Box>
    </Dialog>
  );
}

// ─────────────────────────────── 글 목록 구독 ───────────────────────────────
function usePosts(db, owner, kind, max) {
  const [st, setSt] = useState({ key: null, list: null, err: false });
  const k = `${owner}/${kind}`;
  useEffect(() => {
    if (!owner) return undefined;
    const q = query(collection(db, 'minihome', owner, kind), orderBy('createdAt', 'desc'), limit(max));
    return onSnapshot(q, (s) => setSt({ key: k, err: false, list: s.docs.map((d) => ({ id: d.id, ref: d.ref, ...d.data({ serverTimestamps: 'estimate' }) })) }),
      (e) => { console.error('홈피 글 불러오기 오류:', e); setSt({ key: k, list: [], err: true }); });
  }, [db, owner, kind, max, k]);
  return st.key === k ? st : { list: null, err: false };
}

const cyBtn = { minHeight: 36, px: '10px', border: '1px solid var(--cy-line)', borderRadius: '3px', bgcolor: 'var(--cy-panel)', color: 'var(--cy-title)', fontSize: '0.74rem', fontWeight: 800, cursor: 'pointer', fontFamily: CY_FONT, whiteSpace: 'nowrap', flexShrink: 0, '&:disabled': { opacity: 0.45, cursor: 'default' } };
const cyInput = { height: 36, px: '8px', border: '1px solid var(--cy-line)', borderRadius: '3px', fontFamily: CY_FONT, fontSize: '0.8rem', color: 'var(--cy-text)', bgcolor: 'var(--cy-panel)' };
const nameSx = { color: 'var(--cy-title)', fontWeight: 800 };

// 지우기 버튼(한 번 누르면 "삭제?"로 바뀌고 한 번 더 눌러야 지운다)
function DelBtn({ onDel, label = '삭제' }) {
  const [ask, setAsk] = useState(false);
  useEffect(() => { if (!ask) return undefined; const t = setTimeout(() => setAsk(false), 3000); return () => clearTimeout(t); }, [ask]);
  return (
    <Box component="button" type="button" onClick={() => (ask ? onDel() : setAsk(true))}
      sx={{ minWidth: 36, minHeight: 28, px: '4px', border: 'none', bgcolor: 'transparent', cursor: 'pointer', fontFamily: CY_FONT, fontSize: '0.66rem', fontWeight: 700, color: ask ? '#c0392b' : 'var(--cy-muted)', flexShrink: 0 }}>
      {ask ? '정말 삭제?' : label}
    </Box>
  );
}

// ─────────────────────────────── 일촌평 ───────────────────────────────
// 미니룸 아래 한 줄 글(싸이월드 홈 화면 맨 아래). 놀러 간 사람만 쓴다. 표시: "· 글 (이름 일촌명) 2026.12.07 14:32"
export function IlchonStrip({ db, docRef, me, owner, visiting, myData, ownerData, today, onPatch, onCoin }) {
  const { list, err } = usePosts(db, owner, 'ilchon', 50);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [all, setAll] = useState(false);
  const [nameOpen, setNameOpen] = useState(false);
  const ilchon = ilchonNameOf(ownerData);
  const coinLeft = postCoinLeft(myData, 'ilchon', today);
  useEffect(() => { if (!msg) return undefined; const t = setTimeout(() => setMsg(''), 2600); return () => clearTimeout(t); }, [msg]);
  const send = async (e) => {
    e?.preventDefault?.();
    const t = cleanText(text, TEXT_MAX.ilchon).replace(/\n/g, ' ');
    if (!t || busy || !visiting) return;
    setBusy(true);
    try {
      await addDoc(collection(db, 'minihome', owner, 'ilchon'), { from: me, text: t, createdAt: serverTimestamp() });
      setText('');
      sendNotif(db, me, 'minihome_ilchon', `${me}가 일촌평을 남겼어요 ✍️ "${t}"`);
      try {
        const r = await rewardPost(db, docRef, me, 'ilchon', today);
        if (r.ok) { onPatch({ coins: r.coins, postCoin: r.postCoin }); onCoin(r.coin); setMsg(`일촌평을 남겼어요! 오늘 첫 일촌평 +${r.coin}코인`); }
        else setMsg('일촌평을 남겼어요!');
      } catch (er) { console.error('일촌평 코인 오류:', er); setMsg('일촌평을 남겼어요!'); }
    } catch (er) { console.error('일촌평 저장 오류:', er); setMsg('저장하지 못했어요. 잠시 뒤 다시 해 주세요'); }
    finally { setBusy(false); }
  };
  const line = (p) => (
    <Box key={p.id} sx={{ display: 'flex', alignItems: 'baseline', gap: '4px', fontFamily: CY_FONT, fontSize: '0.74rem', color: 'var(--cy-text)', lineHeight: 1.5, minWidth: 0 }}>
      <Box component="span" sx={{ flexShrink: 0, color: 'var(--cy-muted)' }}>·</Box>
      <Box component="span" sx={{ flex: 1, minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
        {p.text} <Box component="span" sx={{ color: 'var(--cy-muted)' }}>(<Box component="span" sx={nameSx}>{p.from}</Box> {p.from === owner ? '주인' : ilchon})</Box>
      </Box>
      <Box component="span" sx={{ flexShrink: 0, fontSize: '0.64rem', color: 'var(--cy-muted)' }}>{fmtStamp(p.createdAt, true)}</Box>
    </Box>
  );
  const shown = (list ?? []).slice(0, visiting ? 1 : 2);
  return (
    <Box sx={{ flexShrink: 0, border: '1px solid var(--cy-line)', borderRadius: '4px', bgcolor: 'var(--cy-panel)', px: '6px', py: '3px' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: '6px', minHeight: 24 }}>
        <Typography sx={{ fontFamily: CY_FONT, fontSize: '0.72rem', fontWeight: 800, color: 'var(--cy-sub)' }}>일촌평</Typography>
        <Typography sx={{ fontFamily: CY_FONT, fontSize: '0.64rem', color: 'var(--cy-muted)', flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {msg ? <Box component="span" role="status" sx={{ color: 'var(--cy-sub)', fontWeight: 700 }}>{msg}</Box> : visiting && coinLeft ? `오늘 첫 일촌평 +${POST_COIN.ilchon}코인` : ''}
        </Typography>
        {!visiting && <Box component="button" type="button" onClick={() => setNameOpen(true)} sx={{ ...cyBtn, minHeight: 26, px: '6px', fontSize: '0.64rem' }}>일촌명 {ilchon}</Box>}
        <Box component="button" type="button" onClick={() => setAll(true)} sx={{ ...cyBtn, minHeight: 26, px: '6px', fontSize: '0.64rem' }}>전체 {list?.length ?? 0}</Box>
      </Box>
      {visiting && (
        <Box component="form" onSubmit={send} sx={{ display: 'flex', gap: '4px', my: '2px' }}>
          <InputBase value={text} onChange={(e) => setText(e.target.value)} placeholder={`${owner}에게 일촌평 한 줄 (${TEXT_MAX.ilchon}자)`} inputProps={{ 'aria-label': '일촌평', maxLength: TEXT_MAX.ilchon, enterKeyHint: 'send' }} sx={{ ...cyInput, flex: 1 }} />
          <Box component="button" type="submit" disabled={busy || !text.trim()} sx={{ ...cyBtn, bgcolor: 'var(--cy-title)', color: 'var(--cy-on)', borderColor: 'var(--cy-title)' }}>확인</Box>
        </Box>
      )}
      {list === null ? <Typography sx={{ fontFamily: CY_FONT, fontSize: '0.7rem', color: 'var(--cy-muted)', lineHeight: 1.6 }}>불러오는 중…</Typography>
        : err ? <Typography sx={{ fontFamily: CY_FONT, fontSize: '0.7rem', color: '#c0392b', lineHeight: 1.6 }}>일촌평을 못 불러왔어요</Typography>
        : !list.length ? <Typography sx={{ fontFamily: CY_FONT, fontSize: '0.7rem', color: 'var(--cy-muted)', lineHeight: 1.6 }}>{visiting ? '첫 일촌평을 남겨 보세요' : `아직 일촌평이 없어요. ${ilchon === '일촌' ? '' : `${ilchon}의 `}한마디를 기다려요`}</Typography>
        : shown.map(line)}
      <Dialog open={all} onClose={() => setAll(false)} fullWidth maxWidth="xs" PaperProps={{ className: 'cy-pop', sx: { borderRadius: '10px', maxHeight: '80vh', border: '1px solid var(--cy-line)' } }}>
        <Box sx={{ p: '10px 8px 4px 14px', display: 'flex', alignItems: 'center' }}>
          <Typography sx={{ flex: 1, fontFamily: CY_FONT, fontWeight: 800, color: 'var(--cy-sub)' }}>일촌평 <Box component="span" sx={{ color: 'var(--cy-muted)', fontSize: '0.8rem' }}>({list?.length ?? 0})</Box></Typography>
          <Box component="button" type="button" aria-label="닫기" onClick={() => setAll(false)} sx={{ ...iconBtn, width: 44, height: 44, color: 'var(--cy-muted)' }}>✕</Box>
        </Box>
        <Box sx={{ px: '14px', pb: '14px', overflowY: 'auto' }}>
          {!list?.length ? <Typography sx={{ py: 3, textAlign: 'center', fontFamily: CY_FONT, fontSize: '0.8rem', color: 'var(--cy-muted)' }}>아직 일촌평이 없어요</Typography>
            : list.map((p) => (
              <Box key={p.id} sx={{ display: 'flex', alignItems: 'flex-start', gap: '4px', py: '6px', borderBottom: '1px dotted var(--cy-line)' }}>
                <Box sx={{ flex: 1, minWidth: 0, fontFamily: CY_FONT, fontSize: '0.8rem', color: 'var(--cy-text)', wordBreak: 'break-all', lineHeight: 1.5 }}>
                  · {p.text} <Box component="span" sx={{ color: 'var(--cy-muted)' }}>(<Box component="span" sx={nameSx}>{p.from}</Box> {p.from === owner ? '주인' : ilchon})</Box>
                  <Box sx={{ fontSize: '0.66rem', color: 'var(--cy-muted)' }}>{fmtStamp(p.createdAt)}</Box>
                </Box>
                {(p.from === me || owner === me) && <DelBtn onDel={() => deleteDoc(p.ref).catch((e) => console.error('일촌평 삭제 오류:', e))} />}
              </Box>
            ))}
        </Box>
      </Dialog>
      {nameOpen && <IlchonNameDialog me={me} current={ownerData?.ilchonFor ?? ''} partner={USERS_OTHER(me)} docRef={docRef} onPatch={onPatch} onClose={() => setNameOpen(false)} />}
    </Box>
  );
}
const USERS_OTHER = (me) => (me === '지수' ? '현하' : '지수');

// 일촌명 — 내가 상대를 부르는 이름. 내 홈피의 일촌평·방명록에서 상대 이름 옆에 붙는다. 내 문서의 한 필드만 쓴다.
function IlchonNameDialog({ me, current, partner, docRef, onPatch, onClose }) {
  const [v, setV] = useState(current);
  const [busy, setBusy] = useState(false);
  const save = async (e) => {
    e?.preventDefault?.();
    const name = String(v).replace(/\s+/g, ' ').trim().slice(0, TEXT_MAX.ilchonName);
    setBusy(true);
    try { await setDoc(docRef, { [me]: { ilchonFor: name } }, { merge: true }); onPatch({ ilchonFor: name }); onClose(); }
    catch (er) { console.error('일촌명 저장 오류:', er); setBusy(false); }
  };
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs" PaperProps={{ className: 'cy-pop', sx: { borderRadius: '10px', border: '1px solid var(--cy-line)' } }}>
      <Box component="form" onSubmit={save} sx={{ p: '16px' }}>
        <Typography sx={{ fontFamily: CY_FONT, fontWeight: 800, color: 'var(--cy-title)', mb: '10px' }}>일촌명 바꾸기</Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: '6px', fontFamily: CY_FONT, fontSize: '0.86rem', color: 'var(--cy-text)' }}>
          <span>{partner}는 나의</span>
          <InputBase autoFocus value={v} onChange={(e) => setV(e.target.value)} placeholder="일촌" inputProps={{ 'aria-label': '일촌명', maxLength: TEXT_MAX.ilchonName }} sx={{ ...cyInput, width: 120 }} />
        </Box>
        <Typography sx={{ fontFamily: CY_FONT, fontSize: '0.68rem', color: 'var(--cy-muted)', mt: '6px' }}>내 홈피의 글에 "({partner} {v.trim() || '일촌'})"처럼 붙어요. {TEXT_MAX.ilchonName}자까지.</Typography>
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: '6px', mt: '12px' }}>
          <Box component="button" type="button" onClick={onClose} sx={{ ...cyBtn, minHeight: 44 }}>취소</Box>
          <Box component="button" type="submit" disabled={busy} sx={{ ...cyBtn, minHeight: 44, bgcolor: 'var(--cy-title)', color: 'var(--cy-on)', borderColor: 'var(--cy-title)' }}>저장</Box>
        </Box>
      </Box>
    </Dialog>
  );
}

// ─────────────────────────────── 방명록 ───────────────────────────────
// 싸이월드 방명록: 글마다 머리줄(No. · 이름(일촌명) · 날짜 · 삭제) + 왼쪽 미니미 칸 + 오른쪽 글, 아래에 댓글(ㄴ 이름 : 글).
// 글은 놀러 간 사람이 쓰고, 댓글은 둘 다. 미니미는 쓸 때의 햄찌 단계로 남는다(그때 모습 그대로).
export function Guestbook({ db, docRef, me, owner, visiting, myData, ownerData, myStage, today, onPatch, onCoin }) {
  const { list, err } = usePosts(db, owner, 'guestbook', 60);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const ilchon = ilchonNameOf(ownerData);
  const coinLeft = postCoinLeft(myData, 'guest', today);
  useEffect(() => { if (!msg) return undefined; const t = setTimeout(() => setMsg(''), 3000); return () => clearTimeout(t); }, [msg]);
  const myMinimi = minimiOf(myStage?.idx, myStage?.name);
  const send = async () => {
    const t = cleanText(text, TEXT_MAX.guest);
    if (!t || busy || !visiting) return;
    setBusy(true);
    try {
      await addDoc(collection(db, 'minihome', owner, 'guestbook'), { from: me, text: t, stage: myStage?.idx ?? 1, createdAt: serverTimestamp(), replies: [] });
      setText('');
      sendNotif(db, me, 'minihome_guest', `${me}가 방명록을 남겼어요 📒 "${t.slice(0, 40)}"`);
      try {
        const r = await rewardPost(db, docRef, me, 'guest', today);
        if (r.ok) { onPatch({ coins: r.coins, postCoin: r.postCoin }); onCoin(r.coin); setMsg(`방명록을 남겼어요! 오늘 첫 방명록 +${r.coin}코인`); }
        else setMsg('방명록을 남겼어요!');
      } catch (er) { console.error('방명록 코인 오류:', er); setMsg('방명록을 남겼어요!'); }
    } catch (er) { console.error('방명록 저장 오류:', er); setMsg('저장하지 못했어요. 잠시 뒤 다시 해 주세요'); }
    finally { setBusy(false); }
  };
  return (
    <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto', WebkitOverflowScrolling: 'touch', border: '1px solid var(--cy-line)', borderRadius: '4px', bgcolor: 'var(--cy-panel)', p: '8px', fontFamily: CY_FONT }}>
      <Box sx={{ display: 'flex', alignItems: 'baseline', gap: '6px', mb: '6px', borderBottom: '2px solid var(--cy-title)', pb: '3px' }}>
        <Typography sx={{ fontFamily: CY_FONT, fontWeight: 800, color: 'var(--cy-title)', fontSize: '0.9rem' }}><span className="cy-glitter">방명록</span> <span className="cy-twinkle" aria-hidden="true">✦</span></Typography>
        <Typography sx={{ fontFamily: CY_FONT, fontSize: '0.68rem', color: 'var(--cy-muted)' }}>{list ? `${list.length}개` : ''}</Typography>
        {msg && <Typography role="status" sx={{ fontFamily: CY_FONT, fontSize: '0.68rem', fontWeight: 700, color: 'var(--cy-sub)', ml: 'auto' }}>{msg}</Typography>}
      </Box>
      {visiting ? (
        <Box sx={{ border: '1px solid var(--cy-line)', bgcolor: 'var(--cy-bar)', p: '6px', mb: '10px' }}>
          <Box sx={{ display: 'flex', gap: '6px' }}>
            <Minimi src={myMinimi} />
            <InputBase multiline minRows={3} maxRows={6} value={text} onChange={(e) => setText(e.target.value)} placeholder={`${owner}의 홈피에 방명록을 남겨 주세요`}
              inputProps={{ 'aria-label': '방명록 쓰기', maxLength: TEXT_MAX.guest }} sx={{ ...cyInput, height: 'auto', flex: 1, alignItems: 'flex-start', py: '6px', fontSize: '0.82rem' }} />
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: '6px', mt: '6px' }}>
            <Typography sx={{ flex: 1, fontFamily: CY_FONT, fontSize: '0.64rem', color: 'var(--cy-muted)' }}>{text.length}/{TEXT_MAX.guest}{coinLeft ? ` · 오늘 첫 방명록 +${POST_COIN.guest}코인` : ''}</Typography>
            <Box component="button" type="button" onClick={send} disabled={busy || !text.trim()} sx={{ ...cyBtn, minHeight: 40, px: '16px', bgcolor: 'var(--cy-title)', color: 'var(--cy-on)', borderColor: 'var(--cy-title)' }}>{busy ? '남기는 중' : '확인'}</Box>
          </Box>
        </Box>
      ) : (
        <Typography sx={{ fontFamily: CY_FONT, fontSize: '0.7rem', color: 'var(--cy-muted)', mb: '8px', wordBreak: 'keep-all' }}>방명록은 놀러 온 {USERS_OTHER(me)}가 남겨요. 댓글로 답해 주세요 💬</Typography>
      )}
      {list === null ? <Typography sx={{ py: 3, textAlign: 'center', fontFamily: CY_FONT, fontSize: '0.8rem', color: 'var(--cy-muted)' }}>불러오는 중…</Typography>
        : err ? <Typography sx={{ py: 3, textAlign: 'center', fontFamily: CY_FONT, fontSize: '0.8rem', color: '#c0392b' }}>방명록을 못 불러왔어요</Typography>
        : !list.length ? <Typography sx={{ py: 3, textAlign: 'center', fontFamily: CY_FONT, fontSize: '0.8rem', color: 'var(--cy-muted)' }}>아직 방명록이 없어요</Typography>
        : list.map((p, i) => <GuestPost key={p.id} p={p} no={list.length - i} db={db} me={me} owner={owner} ilchon={ilchon} />)}
    </Box>
  );
}

function Minimi({ src, size = 60 }) {
  return (
    <Box sx={{ width: size, height: size, flexShrink: 0, border: '1px dotted var(--cy-line)', bgcolor: 'var(--cy-panel)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      {src ? <Box component="img" src={src} alt="" sx={{ width: size - 12, height: size - 12, objectFit: 'contain', imageRendering: 'pixelated' }} /> : <span aria-hidden="true">🐹</span>}
    </Box>
  );
}

const STAGE_NAMES = ['알', '아기햄찌', '햄찌', '통통햄찌', '왕햄찌', '전설햄찌'];

function GuestPost({ p, no, db, me, owner, ilchon }) {
  const [reply, setReply] = useState('');
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const replies = Array.isArray(p.replies) ? p.replies : [];
  const stage = Number.isInteger(p.stage) ? Math.max(0, Math.min(5, p.stage)) : 1;
  const canDel = p.from === me || owner === me;
  const sendReply = async (e) => {
    e?.preventDefault?.();
    const t = cleanText(reply, TEXT_MAX.reply).replace(/\n/g, ' ');
    if (!t || busy || replies.length >= REPLIES_MAX) return;
    setBusy(true);
    try {
      await updateDoc(p.ref, { replies: arrayUnion({ from: me, text: t, at: Date.now() }) });
      setReply(''); setOpen(false);
      // 받는 사람이 어느 홈피를 봐야 하는지: 내가 주인이면 상대에겐 "놀러 간 홈피", 내가 손님이면 상대 자신의 홈피
      sendNotif(db, me, owner === me ? 'minihome_reply_visit' : 'minihome_reply_mine', `${me}가 방명록에 댓글을 달았어요 💬 "${t.slice(0, 40)}"`);
    } catch (er) { console.error('댓글 저장 오류:', er); }
    finally { setBusy(false); }
  };
  return (
    <Box sx={{ border: '1px solid var(--cy-line)', mb: '10px' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: '4px', px: '6px', minHeight: 28, bgcolor: 'var(--cy-bar)', borderBottom: '1px solid var(--cy-line)', fontSize: '0.7rem', color: 'var(--cy-text)' }}>
        <Box component="span" sx={{ color: 'var(--cy-muted)', fontWeight: 700 }}>No.{no}</Box>
        <Box component="span" sx={{ ...nameSx, ml: '4px' }}>{p.from}</Box>
        <Box component="span" sx={{ color: 'var(--cy-muted)' }}>({p.from === owner ? '주인' : ilchon})</Box>
        <Box component="span" sx={{ color: 'var(--cy-muted)', fontSize: '0.64rem', ml: '4px', flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{fmtStamp(p.createdAt)}</Box>
        {canDel && <DelBtn onDel={() => deleteDoc(p.ref).catch((e) => console.error('방명록 삭제 오류:', e))} />}
      </Box>
      <Box sx={{ display: 'flex', gap: '8px', p: '8px' }}>
        <Minimi src={minimiOf(stage, STAGE_NAMES[stage])} />
        <Typography sx={{ flex: 1, minWidth: 0, fontFamily: CY_FONT, fontSize: '0.82rem', color: 'var(--cy-text)', whiteSpace: 'pre-wrap', wordBreak: 'break-all', lineHeight: 1.55 }}>{p.text}</Typography>
      </Box>
      <Box sx={{ bgcolor: 'var(--cy-reply)', borderTop: '1px dotted var(--cy-line)', px: '6px', py: '3px' }}>
        {replies.map((r) => (
          <Box key={`${r.at}${r.from}`} sx={{ display: 'flex', alignItems: 'flex-start', gap: '2px', fontSize: '0.74rem', color: 'var(--cy-text)', lineHeight: 1.5, py: '2px' }}>
            <Box sx={{ flex: 1, minWidth: 0, wordBreak: 'break-all' }}>
              <Box component="span" sx={{ color: 'var(--cy-muted)' }}>ㄴ </Box><Box component="span" sx={nameSx}>{r.from}</Box> : {r.text}{' '}
              <Box component="span" sx={{ fontSize: '0.62rem', color: 'var(--cy-muted)' }}>({fmtStamp(r.at, true)})</Box>
            </Box>
            {(r.from === me || owner === me) && <DelBtn label="×" onDel={() => updateDoc(p.ref, { replies: arrayRemove(r) }).catch((e) => console.error('댓글 삭제 오류:', e))} />}
          </Box>
        ))}
        {open ? (
          <Box component="form" onSubmit={sendReply} sx={{ display: 'flex', gap: '4px', py: '3px' }}>
            <InputBase autoFocus value={reply} onChange={(e) => setReply(e.target.value)} placeholder="댓글" inputProps={{ 'aria-label': '댓글', maxLength: TEXT_MAX.reply, enterKeyHint: 'send' }} sx={{ ...cyInput, flex: 1, fontSize: '0.76rem' }} />
            <Box component="button" type="submit" disabled={busy || !reply.trim()} sx={{ ...cyBtn, bgcolor: 'var(--cy-title)', color: 'var(--cy-on)', borderColor: 'var(--cy-title)' }}>확인</Box>
          </Box>
        ) : replies.length < REPLIES_MAX && (
          <Box component="button" type="button" onClick={() => setOpen(true)} sx={{ minHeight: 30, p: 0, border: 'none', bgcolor: 'transparent', cursor: 'pointer', fontFamily: CY_FONT, fontSize: '0.68rem', fontWeight: 700, color: 'var(--cy-title)' }}>💬 댓글 달기</Box>
        )}
      </Box>
    </Box>
  );
}


