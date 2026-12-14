import { askRecount } from '../lib/missionStat';
import { useEffect, useRef, useState } from 'react';
import { Box, Dialog, InputBase, Typography } from '@mui/material';
import { addDoc, arrayRemove, arrayUnion, collection, deleteDoc, doc, limit, onSnapshot, orderBy, query, serverTimestamp, updateDoc } from 'firebase/firestore';
import { uploadAlbumPhoto } from '../lib/albumUpload';
import { ALBUM, cleanCaption, cleanComment, canAddFolder, folderOfPhoto, canDeletePhoto, canDeleteComment, httpsOk } from '../lib/minihomeAlbum';
import { deleteStorageFile } from '../lib/storageFile';
import { fmtStamp } from '../lib/minihome';
import FramePhotoPicker from './FramePhotoPicker';

// 햄찌홈피 사진첩(2026-12-09) — 싸이월드처럼 폴더 + 사진마다 한 줄 설명 + 댓글. 규칙·데이터 설명은 lib/minihomeAlbum.js.
const CY_FONT = '"Galmuri11","Gulim","굴림","Dotum","돋움","Noto Sans KR",sans-serif';
const cyBtn = { minHeight: 36, px: '10px', border: '1px solid var(--cy-line)', borderRadius: '3px', bgcolor: 'var(--cy-panel)', color: 'var(--cy-title)', fontSize: '0.74rem', fontWeight: 800, cursor: 'pointer', fontFamily: CY_FONT, whiteSpace: 'nowrap', flexShrink: 0, '&:disabled': { opacity: 0.45, cursor: 'default' } };
const cyInput = { height: 36, px: '8px', border: '1px solid var(--cy-line)', borderRadius: '3px', fontFamily: CY_FONT, fontSize: '0.8rem', color: 'var(--cy-text)', bgcolor: 'var(--cy-panel)' };
const notify = (db, writer, type, content) => addDoc(collection(db, 'notifications'), { writer, type, content, createdAt: serverTimestamp(), isRead: false }).catch((e) => console.error('사진첩 알림 오류:', e));
// 알림 받는 사람이 볼 홈피: 주인이 쓴 것 → 상대에겐 "놀러 갈" 홈피(minihome_photo_visit), 손님이 쓴 것 → 주인 자신의 홈피(minihome_photo)
const notifType = (me, owner) => (me === owner ? 'minihome_photo_visit' : 'minihome_photo');


function useCol(db, owner, kind, order, max) {
  const [st, setSt] = useState({ key: null, list: null });
  const k = `${owner}/${kind}`;
  useEffect(() => {
    if (!owner) return undefined;
    return onSnapshot(query(collection(db, 'minihome', owner, kind), orderBy('createdAt', order), limit(max)),
      (s) => setSt({ key: k, list: s.docs.map((d) => ({ id: d.id, ref: d.ref, ...d.data({ serverTimestamps: 'estimate' }) })) }),
      (e) => { console.error('사진첩 불러오기 오류:', e); setSt({ key: k, list: [] }); });
  }, [db, owner, kind, order, max, k]);
  return st.key === k ? st.list : null;
}

export default function MiniAlbum({ db, storage, me, owner, visiting }) {
  const folders = useCol(db, owner, 'albums', 'asc', ALBUM.folderMax + 4);
  const photos = useCol(db, owner, 'photos', 'desc', ALBUM.photosShown);
  const [sel, setSel] = useState('');   // '' = 전체
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [newFolder, setNewFolder] = useState(null);   // null = 닫힘, 문자열 = 입력 중
  const [pick, setPick] = useState(false);
  const [view, setView] = useState(null);   // 보고 있는 사진 id
  const fileRef = useRef(null);
  const isOwner = me === owner;
  useEffect(() => { if (!msg) return undefined; const t = setTimeout(() => setMsg(''), 3000); return () => clearTimeout(t); }, [msg]);
  const fl = folders ?? [];
  const shown = (photos ?? []).filter((p) => !sel || folderOfPhoto(p, fl) === sel);
  const cur = view ? (photos ?? []).find((p) => p.id === view) : null;
  const selName = fl.find((f) => f.id === sel)?.name;

  const addFolder = async () => {
    const c = canAddFolder(fl, newFolder);
    if (!c.ok) { setMsg(c.error === 'dup' ? '같은 이름 폴더가 있어요' : c.error === 'full' ? `폴더는 ${ALBUM.folderMax}개까지예요` : '폴더 이름을 적어 주세요'); return; }
    try { const r = await addDoc(collection(db, 'minihome', owner, 'albums'), { name: c.name, createdAt: serverTimestamp() }); setSel(r.id); setNewFolder(null); }
    catch (e) { console.error('폴더 만들기 오류:', e); setMsg('폴더를 못 만들었어요'); }
  };
  const delFolder = async () => {
    if (!sel) return;
    if (shown.length) { setMsg('사진이 있는 폴더는 지울 수 없어요(사진을 옮기거나 지워 주세요)'); return; }
    try { await deleteDoc(doc(db, 'minihome', owner, 'albums', sel)); setSel(''); } catch (e) { console.error('폴더 지우기 오류:', e); setMsg('폴더를 못 지웠어요'); }
  };
  const addPhoto = async (data) => notify(db, me, notifType(me, owner), `${me}가 사진첩${data.folderName ? `「${data.folderName}」` : ''}에 사진을 올렸어요 📷`);
  const upload = async (files) => {
    const list = [...(files ?? [])].filter((f) => f.type.startsWith('image/')).slice(0, 10);
    if (!list.length || busy) return;
    setBusy(true); let ok = 0;
    for (const f of list) {
      try { await uploadAlbumPhoto(db, storage, owner, me, f, sel); ok++; } catch (e) { console.error('사진 올리기 오류:', e); }
    }
    setBusy(false);
    setMsg(ok === list.length ? `사진 ${ok}장을 올렸어요` : `${list.length}장 중 ${ok}장만 올렸어요`);
    if (ok) { addPhoto({ folderName: selName }); askRecount(); }   // 사진 미션
  };
  const fromPool = async (url) => {
    setPick(false);
    if (!httpsOk(url)) return;
    try { await addDoc(collection(db, 'minihome', owner, 'photos'), { url, folder: sel, caption: '', by: me, createdAt: serverTimestamp(), comments: [] }); setMsg('추억 사진을 담았어요'); askRecount(); addPhoto({ folderName: selName }); }
    catch (e) { console.error('사진 담기 오류:', e); setMsg('담지 못했어요'); }
  };

  return (
    <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto', overflowX: 'hidden', WebkitOverflowScrolling: 'touch', border: '1px solid var(--cy-line)', borderRadius: '4px', bgcolor: 'var(--cy-panel)', p: '8px', fontFamily: CY_FONT }}>
      <Box sx={{ display: 'flex', alignItems: 'baseline', gap: '6px', mb: '6px', borderBottom: '2px solid var(--cy-title)', pb: '3px' }}>
        <Typography sx={{ fontFamily: CY_FONT, fontWeight: 800, color: 'var(--cy-title)', fontSize: '0.9rem' }}><span className="cy-glitter">사진첩</span> <span className="cy-twinkle" aria-hidden="true">✦</span></Typography>
        <Typography sx={{ fontFamily: CY_FONT, fontSize: '0.68rem', color: 'var(--cy-muted)' }}>{photos ? `${photos.length}장` : ''}</Typography>
        {msg && <Typography role="status" sx={{ fontFamily: CY_FONT, fontSize: '0.68rem', fontWeight: 700, color: 'var(--cy-sub)', ml: 'auto', textAlign: 'right' }}>{msg}</Typography>}
      </Box>
      {/* 폴더 */}
      <Box sx={{ display: 'flex', gap: '4px', overflowX: 'auto', pb: '6px', scrollbarWidth: 'none', '&::-webkit-scrollbar': { display: 'none' } }}>
        {[{ id: '', name: '전체' }, ...fl].map((f) => (
          <Box key={f.id || 'all'} component="button" type="button" onClick={() => setSel(f.id)} aria-pressed={sel === f.id}
            sx={{ ...cyBtn, minHeight: 32, px: '8px', fontSize: '0.72rem', bgcolor: sel === f.id ? 'var(--cy-title)' : 'var(--cy-panel)', color: sel === f.id ? 'var(--cy-on)' : 'var(--cy-title)' }}>📁 {f.name}</Box>
        ))}
        {isOwner && newFolder == null && <Box component="button" type="button" onClick={() => setNewFolder('')} sx={{ ...cyBtn, minHeight: 32, px: '8px', fontSize: '0.72rem', borderStyle: 'dashed' }}>+ 폴더</Box>}
      </Box>
      {isOwner && newFolder != null && (
        <Box component="form" onSubmit={(e) => { e.preventDefault(); addFolder(); }} sx={{ display: 'flex', gap: '4px', mb: '6px' }}>
          <InputBase autoFocus value={newFolder} onChange={(e) => setNewFolder(e.target.value)} placeholder="폴더 이름(10자)" inputProps={{ maxLength: ALBUM.nameMax, 'aria-label': '새 폴더 이름' }} sx={{ ...cyInput, flex: 1 }} />
          <Box component="button" type="submit" sx={{ ...cyBtn, bgcolor: 'var(--cy-title)', color: 'var(--cy-on)' }}>만들기</Box>
          <Box component="button" type="button" onClick={() => setNewFolder(null)} sx={cyBtn}>취소</Box>
        </Box>
      )}
      {isOwner && (
        <Box sx={{ display: 'flex', gap: '4px', mb: '8px', flexWrap: 'wrap' }}>
          <Box component="button" type="button" disabled={busy} onClick={() => fileRef.current?.click()} sx={{ ...cyBtn, minHeight: 40, bgcolor: 'var(--cy-title)', color: 'var(--cy-on)' }}>{busy ? '올리는 중…' : '📷 사진 올리기'}</Box>
          <Box component="button" type="button" disabled={busy} onClick={() => setPick(true)} sx={{ ...cyBtn, minHeight: 40 }}>🖼 추억에서 고르기</Box>
          {sel && <Box component="button" type="button" onClick={delFolder} sx={{ ...cyBtn, minHeight: 40, ml: 'auto', color: 'var(--cy-muted)' }}>폴더 지우기</Box>}
          <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => { upload(e.target.files); e.target.value = ''; }} />
        </Box>
      )}
      {photos === null ? <Typography sx={{ py: 3, textAlign: 'center', fontFamily: CY_FONT, fontSize: '0.8rem', color: 'var(--cy-muted)' }}>불러오는 중…</Typography>
        : !shown.length ? <Typography sx={{ py: 3, textAlign: 'center', fontFamily: CY_FONT, fontSize: '0.8rem', color: 'var(--cy-muted)', wordBreak: 'keep-all' }}>{isOwner ? '아직 사진이 없어요. 사진을 올리거나 추억에서 골라 담아 보세요 📷' : '아직 사진이 없어요'}</Typography>
        : (
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' }}>
            {shown.map((p) => (
              <Box key={p.id} component="button" type="button" onClick={() => setView(p.id)} aria-label={p.caption || '사진 보기'}
                sx={{ p: '3px', border: '1px solid var(--cy-line)', bgcolor: 'var(--cy-panel)', cursor: 'pointer', textAlign: 'left', fontFamily: CY_FONT, minWidth: 0 }}>
                <Box sx={{ position: 'relative', width: '100%', aspectRatio: '1 / 1', overflow: 'hidden', bgcolor: '#eee' }}>
                  <Box component="img" src={p.url} alt="" loading="lazy" sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                  {(p.comments?.length ?? 0) > 0 && <Box sx={{ position: 'absolute', right: 2, bottom: 2, fontSize: '0.6rem', bgcolor: 'rgba(0,0,0,.55)', color: '#fff', borderRadius: '6px', px: '4px' }}>💬{p.comments.length}</Box>}
                </Box>
                <Typography noWrap sx={{ fontFamily: CY_FONT, fontSize: '0.62rem', color: p.caption ? 'var(--cy-text)' : 'var(--cy-muted)', mt: '2px' }}>{p.caption || '설명 없음'}</Typography>
              </Box>
            ))}
          </Box>
        )}
      <FramePhotoPicker open={pick} current={null} onPick={(u) => (u ? fromPool(u) : setPick(false))} onClose={() => setPick(false)} />
      {cur && <PhotoView p={cur} db={db} storage={storage} me={me} owner={owner} folders={fl} onClose={() => setView(null)} onMsg={setMsg} visiting={visiting} />}
    </Box>
  );
}

function PhotoView({ p, db, storage, me, owner, folders, onClose, onMsg }) {
  const isOwner = me === owner;
  const [cap, setCap] = useState(p.caption ?? '');
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const comments = Array.isArray(p.comments) ? p.comments : [];
  const saveCap = async () => {
    try { await updateDoc(p.ref, { caption: cleanCaption(cap) }); setEditing(false); } catch (e) { console.error('설명 저장 오류:', e); onMsg('설명을 저장하지 못했어요'); }
  };
  const move = async (folder) => { try { await updateDoc(p.ref, { folder }); } catch (e) { console.error('사진 옮기기 오류:', e); onMsg('옮기지 못했어요'); } };
  const send = async (e) => {
    e?.preventDefault?.();
    const t = cleanComment(text);
    if (!t || busy || comments.length >= ALBUM.commentsMax) return;
    setBusy(true);
    try {
      await updateDoc(p.ref, { comments: arrayUnion({ by: me, text: t, at: Date.now() }) });
      setText('');
      notify(db, me, notifType(me, owner), `${me}가 사진에 댓글을 남겼어요 💬 "${t.slice(0, 40)}"`);
    } catch (er) { console.error('댓글 오류:', er); onMsg('댓글을 못 남겼어요'); }
    finally { setBusy(false); }
  };
  const delComment = async (c) => { try { await updateDoc(p.ref, { comments: arrayRemove(c) }); } catch (e) { console.error('댓글 지우기 오류:', e); } };
  const delPhoto = async () => {
    if (!confirmDel) { setConfirmDel(true); return; }
    try {
      if (p.path) await deleteStorageFile(storage, { path: p.path });   // 직접 올린 사진만 파일까지(추억에서 고른 사진은 원본을 남긴다)
      await deleteDoc(p.ref); onClose(); onMsg('사진을 지웠어요');
    } catch (e) { console.error('사진 지우기 오류:', e); onMsg('지우지 못했어요. 잠시 뒤 다시 해 주세요'); }
  };
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs" PaperProps={{ className: 'cy-pop', sx: { borderRadius: '10px', border: '1px solid var(--cy-line)', m: '12px', maxHeight: 'calc(100% - 24px)' } }}>
      <Box sx={{ p: '10px', fontFamily: CY_FONT, overflowY: 'auto' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: '6px' }}>
          <Typography sx={{ flex: 1, fontFamily: CY_FONT, fontSize: '0.7rem', color: 'var(--cy-muted)' }}>{p.by} · {fmtStamp(p.createdAt)}</Typography>
          <Box component="button" type="button" onClick={onClose} aria-label="닫기" sx={{ ...cyBtn, minHeight: 40, minWidth: 40, border: 'none' }}>✕</Box>
        </Box>
        <Box sx={{ bgcolor: '#111', display: 'flex', justifyContent: 'center', borderRadius: '4px', overflow: 'hidden' }}>
          <Box component="img" src={p.url} alt={p.caption || '사진'} sx={{ maxWidth: '100%', maxHeight: '52vh', width: 'auto', height: 'auto', display: 'block' }} />
        </Box>
        {/* 한 줄 설명 */}
        {isOwner && editing ? (
          <Box component="form" onSubmit={(e) => { e.preventDefault(); saveCap(); }} sx={{ display: 'flex', gap: '4px', mt: '8px' }}>
            <InputBase autoFocus value={cap} onChange={(e) => setCap(e.target.value)} placeholder="한 줄 설명(60자)" inputProps={{ maxLength: ALBUM.captionMax, 'aria-label': '사진 설명' }} sx={{ ...cyInput, flex: 1 }} />
            <Box component="button" type="submit" sx={{ ...cyBtn, bgcolor: 'var(--cy-title)', color: 'var(--cy-on)' }}>저장</Box>
          </Box>
        ) : (
          <Box component={isOwner ? 'button' : 'div'} type={isOwner ? 'button' : undefined} onClick={isOwner ? () => { setCap(p.caption ?? ''); setEditing(true); } : undefined}
            sx={{ display: 'block', width: '100%', textAlign: 'left', mt: '8px', p: '6px 8px', border: '1px dashed var(--cy-line)', bgcolor: 'transparent', fontFamily: CY_FONT, fontSize: '0.84rem', color: p.caption ? 'var(--cy-text)' : 'var(--cy-muted)', cursor: isOwner ? 'pointer' : 'default', minHeight: 36 }}>
            {p.caption || (isOwner ? '✏️ 한 줄 설명을 적어 보세요' : '설명이 없어요')}
          </Box>
        )}
        {isOwner && folders.length > 0 && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: '4px', mt: '6px', flexWrap: 'wrap' }}>
            <Typography sx={{ fontFamily: CY_FONT, fontSize: '0.68rem', color: 'var(--cy-muted)' }}>폴더</Typography>
            {[{ id: '', name: '없음' }, ...folders].map((f) => (
              <Box key={f.id || 'none'} component="button" type="button" onClick={() => move(f.id)} aria-pressed={folderOfPhoto(p, folders) === f.id}
                sx={{ ...cyBtn, minHeight: 30, px: '6px', fontSize: '0.66rem', bgcolor: folderOfPhoto(p, folders) === f.id ? 'var(--cy-title)' : 'var(--cy-panel)', color: folderOfPhoto(p, folders) === f.id ? 'var(--cy-on)' : 'var(--cy-title)' }}>{f.name}</Box>
            ))}
          </Box>
        )}
        {/* 댓글 */}
        <Box sx={{ mt: '10px', borderTop: '1px dotted var(--cy-line)', pt: '6px' }}>
          {comments.map((c, i) => (
            <Box key={`${c.at}-${i}`} sx={{ display: 'flex', alignItems: 'flex-start', gap: '4px', py: '3px' }}>
              <Typography sx={{ flex: 1, fontFamily: CY_FONT, fontSize: '0.76rem', color: 'var(--cy-text)', wordBreak: 'break-all' }}>
                <Box component="span" sx={{ color: 'var(--cy-title)', fontWeight: 800 }}>{c.by}</Box> : {c.text} <Box component="span" sx={{ fontSize: '0.6rem', color: 'var(--cy-muted)' }}>{fmtStamp(c.at, true)}</Box>
              </Typography>
              {canDeleteComment(c, me, owner) && <Box component="button" type="button" onClick={() => delComment(c)} aria-label="댓글 지우기" sx={{ ...cyBtn, minHeight: 28, minWidth: 28, px: '4px', border: 'none', color: 'var(--cy-muted)' }}>✕</Box>}
            </Box>
          ))}
          <Box component="form" onSubmit={send} sx={{ display: 'flex', gap: '4px', mt: '4px' }}>
            <InputBase value={text} onChange={(e) => setText(e.target.value)} placeholder={comments.length >= ALBUM.commentsMax ? '댓글이 가득 찼어요' : '댓글 달기'} disabled={comments.length >= ALBUM.commentsMax}
              inputProps={{ maxLength: ALBUM.commentMax, 'aria-label': '댓글 쓰기' }} sx={{ ...cyInput, flex: 1, height: 40 }} />
            <Box component="button" type="submit" disabled={busy || !text.trim()} sx={{ ...cyBtn, minHeight: 40, bgcolor: 'var(--cy-title)', color: 'var(--cy-on)' }}>확인</Box>
          </Box>
        </Box>
        {canDeletePhoto(p, me, owner) && (
          <Box component="button" type="button" onClick={delPhoto} onBlur={() => setConfirmDel(false)} sx={{ ...cyBtn, mt: '10px', width: '100%', minHeight: 40, color: confirmDel ? '#c0392b' : 'var(--cy-muted)' }}>{confirmDel ? '한 번 더 누르면 지워져요' : '사진 지우기'}</Box>
        )}
      </Box>
    </Dialog>
  );
}
