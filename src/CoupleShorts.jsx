import { useState, useEffect, useCallback } from 'react';
import { Box, Typography, Button, InputBase, CircularProgress } from '@mui/material';
import { httpsCallable } from 'firebase/functions';
import { collection, getDocs, orderBy, query, limit, addDoc, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';
import { db, functions } from './firebase';
import { B, alpha } from './lib/constants';
import ShortsPlayer from './components/ShortsPlayer';
import { SHORT_STYLES, styleOf } from './lib/shortStyles';

// 우리 숏폼(2026-12-07) — 노래를 직접 골라, 30초 미리듣기에 맞춰 둘이 올린 사진을 랜덤으로 넘기는 슬라이드쇼.
//  - 앱 안에서 재생만 한다. 영상 파일 내보내기·외부 공유 없음.
//  - 저장 = Firestore `shorts/{id}` { by, createdAt, style, song{id,title,artist,preview,small}, pics[] } — 사진은 원래 주소만 담는다
//    (Storage 파일을 새로 만들지 않음). 두 사람 모두 보관함에서 본다, 지우기는 만든 사람만(화면 기준). 규칙은 기존 와일드카드로 충분(변경 없음).
//    저장하면 상대에게 `shorts` 알림(→ /shorts).
//  - 노래: iTunes Search API를 Cloud Function `songSearch`로 대신 부른다 — 아이폰 브라우저에서 직접 부르면 301로 musics:// 앱 주소로
//    보내 fetch가 실패한다(1.0.200에서 실기기 검색 실패, curl로 아이폰 UA 재현). country=KR은 결과 0이라 US 스토어(국내 곡 원곡 확인).
//    firebase.json CSP img-src에 https://*.mzstatic.com 필요(앨범 그림). 미리듣기 오디오는 media-src 제한 없음.
//  - 사진: 오늘의 기록(diaries.imageUrl) 최근 300편 + 네컷(photobooth.url) 최근 120장에서 스타일별 장수만큼 무작위.

const songSearch = httpsCallable(functions, 'songSearch');
const COLL = 'shorts';

let poolCache = null;   // 페이지를 오가도 다시 읽지 않게(새로고침하면 다시 읽음)
async function loadPool() {
  if (poolCache) return poolCache;
  const [d, b] = await Promise.all([
    getDocs(query(collection(db, 'diaries'), orderBy('createdAt', 'desc'), limit(300))),
    getDocs(query(collection(db, 'photobooth'), orderBy('createdAt', 'desc'), limit(120))),
  ]);
  const urls = new Set();
  d.docs.forEach((x) => { const u = x.data().imageUrl; if (typeof u === 'string' && u) urls.add(u); });
  b.docs.forEach((x) => { const u = x.data().url; if (typeof u === 'string' && u) urls.add(u); });
  poolCache = [...urls];
  return poolCache;
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

async function searchSongs(term) {
  const r = await songSearch({ term });
  return (r.data?.results || []).filter((x) => x && x.preview);
}

const fmtDate = (ts) => { const d = ts?.toDate?.(); return d ? `${d.getMonth() + 1}/${d.getDate()}` : ''; };
const ymdOf = (ts) => { const d = ts?.toDate?.(); return d ? `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}` : undefined; };
const btn = { height: 44, borderRadius: '12px', fontWeight: 700 };

export default function CoupleShorts({ currentUser }) {
  const [tab, setTab] = useState(null);           // make | list (null = 보관함 불러오는 중)
  const [saved, setSaved] = useState(null);       // null=로딩
  const [viewing, setViewing] = useState(null);   // 보관함에서 연 숏폼

  const [term, setTerm] = useState('');
  const [results, setResults] = useState(null);
  const [searching, setSearching] = useState(false);
  const [searchErr, setSearchErr] = useState('');
  const [song, setSong] = useState(null);
  const [style, setStyle] = useState('basic');
  const [pool, setPool] = useState(null);
  const [poolErr, setPoolErr] = useState(false);
  const [pics, setPics] = useState([]);
  const [mixKey, setMixKey] = useState(0);
  const [saving, setSaving] = useState(false);
  const [savedKey, setSavedKey] = useState('');
  const [toast, setToast] = useState('');

  const loadSaved = useCallback(async () => {
    try {
      const s = await getDocs(query(collection(db, COLL), orderBy('createdAt', 'desc'), limit(60)));
      const list = s.docs.map((d) => ({ id: d.id, ...d.data() })).filter((x) => x.song?.preview && Array.isArray(x.pics) && x.pics.length);
      setSaved(list);
      setTab((t) => t ?? (list.length ? 'list' : 'make'));
    } catch (e) { console.error('숏폼 보관함 불러오기 오류:', e); setSaved([]); setTab((t) => t ?? 'make'); }
  }, []);
  useEffect(() => { loadSaved(); }, [loadSaved]);

  useEffect(() => {
    let alive = true;
    loadPool().then((p) => alive && setPool(p)).catch((e) => { console.error('숏폼 사진 불러오기 오류:', e); if (alive) setPoolErr(true); });
    return () => { alive = false; };
  }, []);
  useEffect(() => { if (!toast) return undefined; const t = setTimeout(() => setToast(''), 2400); return () => clearTimeout(t); }, [toast]);

  const mix = (st = style) => {
    if (!pool?.length) return;
    let list = shuffle(pool);
    const want = styleOf(st).count;
    while (list.length < Math.min(want, pool.length)) list = list.concat(shuffle(pool));
    setPics(list.slice(0, want));
    setMixKey((k) => k + 1);
  };

  const doSearch = async (e) => {
    e?.preventDefault?.();
    const q = term.trim();
    if (!q || searching) return;
    setSearching(true); setSearchErr('');
    try { setResults(await searchSongs(q)); }
    catch (err) { console.error('노래 검색 오류:', err); setSearchErr('검색이 안 됐어요. 잠시 뒤 다시 해 주세요.'); }
    finally { setSearching(false); }
  };

  const choose = (s) => { setSong(s); mix(); };
  const pickStyle = (id) => { if (id === style) return; setStyle(id); mix(id); };

  const curKey = `${mixKey}_${style}_${song?.id}`;
  const save = async () => {
    if (!song || !pics.length || saving || savedKey === curKey) return;
    setSaving(true);
    try {
      const songDoc = { id: song.id ?? null, title: song.title || '', artist: song.artist || '', preview: song.preview, small: song.small || '' };
      await addDoc(collection(db, COLL), { by: currentUser, createdAt: serverTimestamp(), style, song: songDoc, pics });
      setSavedKey(curKey);
      setToast('보관함에 저장했어요 💾');
      addDoc(collection(db, 'notifications'), { writer: currentUser, type: 'shorts', content: `${currentUser}가 숏폼을 만들었어요 🎬 ${styleOf(style).emoji} 「${song.title}」 보러 가요!`, createdAt: serverTimestamp(), isRead: false })
        .catch((e) => console.error('숏폼 알림 오류:', e));
      loadSaved();
    } catch (e) { console.error('숏폼 저장 오류:', e); setToast('저장하지 못했어요. 다시 해 주세요.'); }
    finally { setSaving(false); }
  };

  const remove = async (item) => {
    if (item.by !== currentUser) return;
    if (!window.confirm('이 숏폼을 보관함에서 지울까요? (사진은 그대로 남아요)')) return;
    try { await deleteDoc(doc(db, COLL, item.id)); setViewing(null); setSaved((l) => (l || []).filter((x) => x.id !== item.id)); setToast('지웠어요'); }
    catch (e) { console.error('숏폼 삭제 오류:', e); setToast('지우지 못했어요.'); }
  };

  return (
    <Box sx={{ px: 2, pb: 4, maxWidth: 480, mx: 'auto' }}>
      {/* 탭 */}
      <Box sx={{ display: 'flex', gap: 0.75, p: 0.5, mb: 1.5, borderRadius: '14px', bgcolor: alpha(B.pants, 0.08) }}>
        {[['make', '🎬 만들기'], ['list', `📦 보관함${saved?.length ? ` ${saved.length}` : ''}`]].map(([id, label]) => (
          <Box key={id} component="button" type="button" onClick={() => { setTab(id); setViewing(null); }}
            sx={{ flex: 1, height: 40, border: 'none', borderRadius: '10px', font: 'inherit', fontSize: 14, fontWeight: 700, cursor: 'pointer',
              bgcolor: tab === id ? B.surface : 'transparent', color: tab === id ? B.pants : 'text.secondary', boxShadow: tab === id ? '0 1px 4px rgba(0,0,0,.08)' : 'none' }}>
            {label}
          </Box>
        ))}
      </Box>

      {tab === null && <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress size={28} /></Box>}

      {/* ── 보관함 ── */}
      {tab === 'list' && !viewing && (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
          {saved?.length === 0 && <Typography sx={{ fontSize: 14, color: 'text.secondary', textAlign: 'center', py: 4 }}>아직 저장한 숏폼이 없어요.<br />만들기에서 하나 만들어 봐요 🎬</Typography>}
          {saved?.map((it) => {
            const st = styleOf(it.style);
            return (
              <Box key={it.id} component="button" type="button" onClick={() => setViewing(it)}
                sx={{ display: 'flex', alignItems: 'center', gap: 1.25, p: 1, border: 'none', borderRadius: '12px', bgcolor: B.surface, textAlign: 'left', cursor: 'pointer', color: 'inherit', font: 'inherit', minHeight: 64 }}>
                <Box sx={{ position: 'relative', width: 48, height: 48, flexShrink: 0 }}>
                  <Box component="img" src={it.pics[0]} alt="" loading="lazy" sx={{ width: 48, height: 48, borderRadius: '8px', objectFit: 'cover', display: 'block', bgcolor: alpha(B.pants, 0.1) }} />
                  <Box sx={{ position: 'absolute', right: -4, bottom: -4, fontSize: 16 }}>{st.emoji}</Box>
                </Box>
                <Box sx={{ minWidth: 0, flex: 1 }}>
                  <Typography sx={{ fontSize: 15, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{it.song.title}</Typography>
                  <Typography sx={{ fontSize: 12, color: 'text.secondary', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{st.label} · {it.by}가 만듦 · {fmtDate(it.createdAt)}</Typography>
                </Box>
                <Typography sx={{ fontSize: 20, color: B.pants, flexShrink: 0, pr: 0.5 }}>▶</Typography>
              </Box>
            );
          })}
        </Box>
      )}
      {tab === 'list' && viewing && (
        <Box>
          <Typography sx={{ fontSize: 13, color: 'text.secondary', textAlign: 'center', mb: 1 }}>{styleOf(viewing.style).emoji} {styleOf(viewing.style).label} · {viewing.by}가 만듦 · {fmtDate(viewing.createdAt)}</Typography>
          <ShortsPlayer key={viewing.id} song={viewing.song} pics={viewing.pics} style={viewing.style} dateLabel={ymdOf(viewing.createdAt)} />
          <Box sx={{ display: 'flex', gap: 1, mt: 1.5 }}>
            <Button fullWidth variant="outlined" onClick={() => setViewing(null)} sx={{ ...btn, borderColor: alpha(B.pants, 0.4), color: B.pants }}>← 목록</Button>
            {viewing.by === currentUser && (
              <Button fullWidth variant="outlined" onClick={() => remove(viewing)} sx={{ ...btn, borderColor: alpha(B.error, 0.4), color: B.error }}>🗑 지우기</Button>
            )}
          </Box>
        </Box>
      )}

      {/* ── 만들기 ── */}
      {tab === 'make' && (
        <>
          <Box component="form" onSubmit={doSearch} sx={{ display: 'flex', gap: 1, mb: 1.5 }}>
            <InputBase
              value={term} onChange={(e) => setTerm(e.target.value)} placeholder="노래 제목이나 가수"
              inputProps={{ enterKeyHint: 'search', 'aria-label': '노래 검색' }}
              sx={{ flex: 1, px: 1.5, height: 44, borderRadius: '12px', bgcolor: B.surface, border: `1.5px solid ${alpha(B.pants, 0.25)}`, fontSize: 16 }}
            />
            <Button type="submit" variant="contained" disabled={searching || !term.trim()}
              sx={{ minWidth: 64, height: 44, borderRadius: '12px', bgcolor: B.pants, fontWeight: 700, boxShadow: 'none' }}>
              {searching ? <CircularProgress size={18} sx={{ color: '#fff' }} /> : '찾기'}
            </Button>
          </Box>
          {searchErr && <Typography sx={{ fontSize: 13, color: B.error, mb: 1 }}>{searchErr}</Typography>}

          {results && !song && (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
              {results.length === 0 && <Typography sx={{ fontSize: 14, color: 'text.secondary', textAlign: 'center', py: 3 }}>미리듣기가 있는 노래를 못 찾았어요. 다른 이름으로 찾아 보세요.</Typography>}
              {results.map((s) => (
                <Box key={s.id} component="button" type="button" onClick={() => choose(s)}
                  sx={{ display: 'flex', alignItems: 'center', gap: 1.25, p: 1, border: 'none', borderRadius: '12px', bgcolor: B.surface, textAlign: 'left', cursor: 'pointer', color: 'inherit', font: 'inherit', minHeight: 60 }}>
                  <Box component="img" src={s.small} alt="" loading="lazy" sx={{ width: 48, height: 48, borderRadius: '8px', objectFit: 'cover', flexShrink: 0, bgcolor: alpha(B.pants, 0.1) }} />
                  <Box sx={{ minWidth: 0, flex: 1 }}>
                    <Typography sx={{ fontSize: 15, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.title}</Typography>
                    <Typography sx={{ fontSize: 13, color: 'text.secondary', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.artist}</Typography>
                  </Box>
                  <Typography sx={{ fontSize: 13, fontWeight: 700, color: B.pants, flexShrink: 0 }}>고르기</Typography>
                </Box>
              ))}
            </Box>
          )}

          {!results && !song && (
            <Typography sx={{ fontSize: 14, color: 'text.secondary', textAlign: 'center', py: 4, lineHeight: 1.7 }}>
              노래를 고르면 우리 사진으로<br />30초 숏폼을 만들어 줘요 🎬
            </Typography>
          )}

          {song && (
            <Box>
              {/* 스타일 */}
              <Box sx={{ display: 'flex', gap: 0.75, mb: 1.25 }}>
                {Object.values(SHORT_STYLES).map((s) => (
                  <Box key={s.id} component="button" type="button" onClick={() => pickStyle(s.id)}
                    sx={{ flex: 1, minHeight: 52, border: `1.5px solid ${style === s.id ? B.pants : alpha(B.pants, 0.2)}`, borderRadius: '12px', font: 'inherit', cursor: 'pointer',
                      bgcolor: style === s.id ? alpha(B.pants, 0.1) : B.surface, color: 'inherit', p: 0.5 }}>
                    <Typography sx={{ fontSize: 14, fontWeight: 800, color: style === s.id ? B.pants : 'inherit' }}>{s.emoji} {s.label}</Typography>
                    <Typography sx={{ fontSize: 10.5, color: 'text.secondary' }}>{s.desc}</Typography>
                  </Box>
                ))}
              </Box>

              {pool === null && !poolErr && <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress size={28} /></Box>}
              {poolErr && <Typography sx={{ fontSize: 14, color: B.error, textAlign: 'center', py: 4 }}>사진을 불러오지 못했어요.</Typography>}
              {pool && pool.length === 0 && <Typography sx={{ fontSize: 14, color: 'text.secondary', textAlign: 'center', py: 4 }}>아직 올린 사진이 없어요. 오늘의 기록이나 네컷에 사진을 올려 주세요.</Typography>}
              {pool && pool.length > 0 && pics.length === 0 && (
                <Button fullWidth variant="contained" onClick={() => mix()} sx={{ ...btn, bgcolor: B.pants }}>사진 고르기</Button>
              )}
              {pics.length > 0 && <ShortsPlayer key={curKey} song={song} pics={pics} style={style} />}

              <Box sx={{ display: 'flex', gap: 1, mt: 1.5 }}>
                <Button fullWidth variant="outlined" onClick={() => mix()} disabled={!pool?.length}
                  sx={{ ...btn, fontSize: 13, borderColor: alpha(B.pants, 0.4), color: B.pants }}>🔀 다시 섞기</Button>
                <Button fullWidth variant="outlined" onClick={() => { setSong(null); setPics([]); }}
                  sx={{ ...btn, fontSize: 13, borderColor: alpha(B.pants, 0.4), color: B.pants }}>🎵 다른 노래</Button>
                <Button fullWidth variant="contained" onClick={save} disabled={!pics.length || saving || savedKey === curKey}
                  sx={{ ...btn, fontSize: 13, bgcolor: B.pants, boxShadow: 'none' }}>
                  {saving ? <CircularProgress size={18} sx={{ color: '#fff' }} /> : savedKey === curKey ? '저장됨 ✓' : '💾 저장'}
                </Button>
              </Box>
              <Typography sx={{ fontSize: 12, color: 'text.secondary', textAlign: 'center', mt: 1 }}>
                미리듣기 30초 · 사진 {pool?.length ?? 0}장 중 {pics.length}장 랜덤 · 저장하면 {currentUser === '지수' ? '현하' : '지수'}도 볼 수 있어요
              </Typography>
            </Box>
          )}
        </>
      )}

      {toast && (
        <Box sx={{ position: 'fixed', left: '50%', bottom: 'calc(96px + env(safe-area-inset-bottom))', transform: 'translateX(-50%)', zIndex: 1500, px: 2, py: 1, borderRadius: 99, bgcolor: 'rgba(0,0,0,.78)', color: '#fff', fontSize: 13, fontWeight: 700, whiteSpace: 'nowrap' }}>
          {toast}
        </Box>
      )}
    </Box>
  );
}
