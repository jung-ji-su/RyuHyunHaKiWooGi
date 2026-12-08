// 사진첩에 사진 한 장 올리기(2026-12-09) — 줄이기(긴 변 1600px JPEG) → Storage minihome/{주인}/photos/{id}.jpg → 문서.
// 문서 저장이 실패하면 방금 올린 파일을 지운다(고아 방지). 프로필 사진 올리기도 이 길로 사진첩에 같이 들어간다.
import { collection, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { ref as sRef, uploadBytes, getDownloadURL } from 'firebase/storage';
import { deleteStorageFile } from './storageFile';

export const compressImage = (file, max = 1600, q = 0.85) => new Promise((resolve, reject) => {
  const url = URL.createObjectURL(file), img = new Image();
  img.onload = () => {
    let { width: w, height: h } = img;
    const k = Math.min(1, max / Math.max(w, h)); w = Math.round(w * k); h = Math.round(h * k);
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    cv.getContext('2d').drawImage(img, 0, 0, w, h); URL.revokeObjectURL(url);
    cv.toBlob((b) => (b ? resolve(b) : reject(new Error('이미지 변환 실패'))), 'image/jpeg', q);
  };
  img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('이미지를 읽지 못했어요')); };
  img.src = url;
});

export async function uploadAlbumPhoto(db, storage, owner, by, file, folder = '', caption = '') {
  const dref = doc(collection(db, 'minihome', owner, 'photos')), path = `minihome/${owner}/photos/${dref.id}.jpg`;
  const blob = await compressImage(file);
  await uploadBytes(sRef(storage, path), blob, { contentType: 'image/jpeg' });
  try {
    const url = await getDownloadURL(sRef(storage, path));
    await setDoc(dref, { url, path, folder, caption, by, createdAt: serverTimestamp(), comments: [] });
    return { id: dref.id, url, path };
  } catch (e) {
    deleteStorageFile(storage, { path }).catch(() => {});
    throw e;
  }
}
