// 햄찌홈피 사진첩 · 프로필(2026-12-09) — 순수 함수(정리·검증·D+ 계산). 화면은 components/MiniAlbum.jsx·MiniProfile.jsx.
//
// 사진첩: minihome/{주인}/albums/{id} = { name, createdAt }(폴더) · minihome/{주인}/photos/{id} = { url, path?, folder, caption, by, createdAt, comments[] }
//  - 사진은 홈피 주인만 올린다(새로 찍은/고른 파일은 Storage minihome/{주인}/photos/{id}.jpg, 추억(오늘의 기록·네컷)에서 고르면 그 주소만 — path 없음).
//  - 지울 때: path가 있을 때만 Storage 파일 먼저 → 문서(추억에서 고른 사진은 원본을 절대 안 지운다).
//  - 한 줄 설명(caption)은 주인만, 댓글(comments, arrayUnion)은 둘 다. 댓글 지우기는 쓴 사람·주인.
//  - 하위 컬렉션 + createdAt 단일 정렬 → 인덱스·규칙 변경 없음(minihome 와일드카드).
// 프로필: 커플 문서 <유저>.profile = { mode: 'hamster'|'photo', photo, msg, mood: { day, id } }(MONEY_KEYS — 통째 저장에서 빠짐)
//  - 사귄 날은 둘이 같이 쓰는 couple_config/jisu_hyunha.startDate(YYYY-MM-DD). D+는 사귄 날 = D+1(한국식).

export const ALBUM = { folderMax: 12, nameMax: 10, captionMax: 60, commentMax: 100, commentsMax: 50, photosShown: 240 };
export const PROFILE = { msgMax: 40 };
export const MOODS = [
  { id: 'happy', emoji: '😊', label: '행복' }, { id: 'love', emoji: '🥰', label: '사랑' }, { id: 'excited', emoji: '🤩', label: '신남' },
  { id: 'calm', emoji: '😌', label: '평온' }, { id: 'tired', emoji: '😪', label: '피곤' }, { id: 'sad', emoji: '😢', label: '슬픔' },
  { id: 'angry', emoji: '😤', label: '삐짐' }, { id: 'hungry', emoji: '🤤', label: '배고픔' }, { id: 'miss', emoji: '🥺', label: '보고싶음' },
];

const str = (v, n) => String(v ?? '').replace(/[\r\n]+/g, ' ').replace(/\s{2,}/g, ' ').trim().slice(0, n);
export const cleanFolderName = (v) => str(v, ALBUM.nameMax);
export const cleanCaption = (v) => str(v, ALBUM.captionMax);
export const cleanComment = (v) => str(v, ALBUM.commentMax);
export const cleanMsg = (v) => str(v, PROFILE.msgMax);
export const httpsOk = (u) => typeof u === 'string' && /^https:\/\/\S+$/.test(u) && u.length < 2000;
const isoOk = (d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d + 'T00:00:00Z'));

// 프로필 읽기(안전하게)
export function profileOf(u) {
  const p = u?.profile ?? {};
  const photo = httpsOk(p.photo) ? p.photo : null;
  return {
    mode: p.mode === 'photo' && photo ? 'photo' : 'hamster',
    photo,
    msg: cleanMsg(p.msg),
    mood: p.mood && isoOk(p.mood.day) && MOODS.some((m) => m.id === p.mood.id) ? { day: p.mood.day, id: p.mood.id } : null,
  };
}
export const moodToday = (u, today) => { const m = profileOf(u).mood; return m && m.day === today ? MOODS.find((x) => x.id === m.id) : null; };

// 프로필 고치기(순수) — 바꿀 것만 받아 정리한 profile 전체를 돌려준다(저장은 이 값 하나를 필드 경로로)
export function planProfile(u, change, today) {
  const cur = profileOf(u);
  const next = { ...cur };
  if ('mode' in change) next.mode = change.mode === 'photo' ? 'photo' : 'hamster';
  if ('photo' in change) next.photo = change.photo == null ? null : httpsOk(change.photo) ? change.photo : cur.photo;
  if ('msg' in change) next.msg = cleanMsg(change.msg);
  if ('mood' in change) next.mood = change.mood == null ? null : MOODS.some((m) => m.id === change.mood) ? { day: today, id: change.mood } : cur.mood;
  if (next.mode === 'photo' && !next.photo) next.mode = 'hamster';
  return { ok: true, profile: next };
}

// 사귄 날 → D+N (사귄 날 = D+1). 날짜가 틀리거나 미래면 null
export const cleanStart = (d) => (isoOk(d) ? d : null);
export function dPlus(start, today) {
  if (!isoOk(start) || !isoOk(today)) return null;
  const n = Math.round((Date.parse(today + 'T00:00:00Z') - Date.parse(start + 'T00:00:00Z')) / 86400000) + 1;
  return n >= 1 ? n : null;
}
export const fmtDot = (d) => (isoOk(d) ? d.replace(/-/g, '.') : '');

// 폴더 목록 정리(이름 중복·빈 이름 제거, 최대 개수)
export function canAddFolder(folders, name) {
  const nm = cleanFolderName(name);
  if (!nm) return { ok: false, error: 'name' };
  if (nm === '전체') return { ok: false, error: 'reserved' };
  if ((folders ?? []).length >= ALBUM.folderMax) return { ok: false, error: 'full' };
  if ((folders ?? []).some((f) => f.name === nm)) return { ok: false, error: 'dup' };
  return { ok: true, name: nm };
}
// 사진의 폴더 id가 지금 없는 폴더면 '' (= 전체에만 보임)
export const folderOfPhoto = (p, folders) => (p?.folder && (folders ?? []).some((f) => f.id === p.folder) ? p.folder : '');
export const canDeletePhoto = (p, me, owner) => me === owner || p?.by === me;
export const canDeleteComment = (c, me, owner) => me === owner || c?.by === me;
