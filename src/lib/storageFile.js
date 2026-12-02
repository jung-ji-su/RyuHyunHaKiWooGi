// Storage 파일 삭제 공용 — "파일 먼저(없으면 무시) → 문서" 순서로 써서 고아 파일을 안 만든다(네컷·음성 선물과 같은 패턴).
//  - 예전 일기처럼 path 없이 imageUrl(다운로드 주소)만 있어도 주소에서 경로를 뽑아 지운다.
import { ref as sRef, deleteObject } from 'firebase/storage';

// https://firebasestorage.googleapis.com/v0/b/<bucket>/o/<인코딩된 경로>?alt=media&token=… → "images/123_a.jpg"
export function pathFromDownloadUrl(url) {
  if (typeof url !== 'string' || !url) return null;
  try {
    const u = new URL(url);
    if (!/(^|\.)firebasestorage\.googleapis\.com$|(^|\.)storage\.googleapis\.com$/.test(u.hostname)) return null;
    const m = u.pathname.match(/\/o\/(.+)$/);
    return m ? decodeURIComponent(m[1]) : null;
  } catch { return null; }
}

// 우리 Storage 파일이 아니면(외부 주소 등) null → 지울 게 없다
export const storagePathOf = ({ path, url } = {}) => (typeof path === 'string' && path ? path : pathFromDownloadUrl(url));

// 이미 없으면 성공으로 본다. 그 밖의 실패(권한·네트워크)는 throw → 호출 쪽이 문서를 지우지 않고 다시 시도하게 한다.
export async function deleteStorageFile(storage, target) {
  const path = storagePathOf(target);
  if (!path) return { ok: true, skipped: true };
  try { await deleteObject(sRef(storage, path)); }
  catch (e) { if (e?.code !== 'storage/object-not-found') throw e; }
  return { ok: true, path };
}
