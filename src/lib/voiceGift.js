// 음성 선물상자(2026-12-02) — 상대 마을에 목소리를 두고 오면, 상대가 열 때 보낸 사람에게 코인이 간다.
//  - 선물은 voiceGifts/{id} 문서 + Storage 파일(voiceGifts/{id}.{ext}). 문서가 "상자"이자 "햄찌가왕 보관함"의 항목이다.
//  - 하루 1개(보내는 사람 기준)·마을당 최대 3개(안 열린 것)는 서버 트랜잭션이 판정한다. 기준 값은 커플 문서의
//    `<보낸이>.giftSent{day}` · `<받는이>.giftPending`(안 열린 상자 수) — 둘 다 이 파일의 트랜잭션으로만 쓴다(MONEY_KEYS라 통째 저장에서 빠짐).
//  - 코인 10은 상대가 상자를 "열었을 때" 보낸 사람에게 increment, 그 한 번뿐(문서의 openedAt이 이미 있으면 아무 일도 없음).
//  - 상대 문서에 쓰는 필드는 `<받는이>.giftPending`뿐(+ 열 때 `<보낸이>.coins` increment). 그 밖의 필드는 건드리지 않는다.
//  - Storage 파일은 문서를 지우기 "전에" 지운다(실패해도 문서가 남아 다시 지울 수 있다 — 고아 파일을 안 만든다).
import { doc, collection, runTransaction, serverTimestamp, increment, getDoc } from 'firebase/firestore';
import { ref as sRef, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';

export const GIFT = { coin: 10, maxSec: 10, maxPending: 3, bitrate: 32000, maxBytes: 600 * 1024, minSec: 0.8, coll: 'voiceGifts' };

const EXT = { 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/aac': 'aac', 'audio/mpeg': 'mp3', 'audio/webm': 'webm', 'audio/ogg': 'ogg', 'audio/wav': 'wav', 'audio/x-wav': 'wav' };
export const baseMime = (m) => String(m || '').split(';')[0].trim().toLowerCase();
export const extOf = (m) => EXT[baseMime(m)] ?? 'm4a';

// 녹음 형식: iOS Safari는 mp4(AAC)만 틀 수 있는 경우가 있어 mp4를 먼저 시도한다(크롬 126+도 지원). 안 되면 webm/ogg.
export function pickMime() {
  if (typeof MediaRecorder === 'undefined' || !MediaRecorder.isTypeSupported) return '';
  return ['audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus'].find((m) => MediaRecorder.isTypeSupported(m)) ?? '';
}

export const giftSentOn = (u, today) => u?.giftSent?.day === today;
export const pendingOf = (u) => Math.max(0, Math.min(GIFT.maxPending, Math.floor(Number(u?.giftPending) || 0)));

// 순수 판정
export function planSendGift(sender, owner, today) {
  if (giftSentOn(sender, today)) return { ok: false, error: 'done' };
  if (pendingOf(owner) >= GIFT.maxPending) return { ok: false, error: 'full' };
  return { ok: true };
}

// 문서 트랜잭션(보내기): 한도 판정 + 상자 문서 생성 + 내 giftSent / 상대 giftPending만 갱신
export async function sendGiftTx(db, coupleRef, giftRef, meta, today) {
  const { from, to } = meta;
  if (!from || !to || from === to) return { ok: false, error: 'self' };
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(coupleRef), g = await tx.get(giftRef);
    const all = snap.exists() ? snap.data() : null;
    if (!all?.[from] || !all?.[to] || g.exists()) return { ok: false, error: 'nodata' };
    const plan = planSendGift(all[from], all[to], today);
    if (!plan.ok) return plan;
    tx.set(giftRef, { from, to, path: meta.path, url: meta.url, mime: baseMime(meta.mime), dur: meta.dur, size: meta.size, day: today, createdAt: serverTimestamp(), openedAt: null });
    tx.update(coupleRef, { [`${from}.giftSent`]: { day: today }, [`${to}.giftPending`]: pendingOf(all[to]) + 1 });
    return { ok: true };
  });
}

// 열기(받는 사람): openedAt을 찍고, 그 한 번에만 보낸 사람에게 코인. 이미 열렸거나 내 상자가 아니면 아무 일도 없음.
export async function openGiftTx(db, coupleRef, giftRef, me) {
  return runTransaction(db, async (tx) => {
    const g = await tx.get(giftRef), snap = await tx.get(coupleRef);
    const d = g.exists() ? g.data() : null, all = snap.exists() ? snap.data() : null;
    if (!d || d.to !== me) return { ok: false, error: 'nobox' };
    if (d.openedAt) return { ok: false, error: 'opened' };
    if (!all?.[d.from]) return { ok: false, error: 'nodata' };
    tx.update(giftRef, { openedAt: serverTimestamp() });
    tx.update(coupleRef, { [`${d.from}.coins`]: increment(GIFT.coin), [`${me}.giftPending`]: Math.max(0, pendingOf(all[me]) - 1) });
    return { ok: true, from: d.from, coin: GIFT.coin };
  });
}

// 삭제 트랜잭션: 문서만(파일은 호출 전에 지운다). 안 열린 상자를 보낸 사람이 거두면 대기 수도 되돌린다. 받는 사람은 열린 것만 지울 수 있다.
export async function deleteGiftTx(db, coupleRef, giftRef, me) {
  return runTransaction(db, async (tx) => {
    const g = await tx.get(giftRef), snap = await tx.get(coupleRef);
    const d = g.exists() ? g.data() : null, all = snap.exists() ? snap.data() : null;
    if (!d) return { ok: true, gone: true };
    if (d.from !== me && d.to !== me) return { ok: false, error: 'forbidden' };
    if (!d.openedAt && d.to === me) return { ok: false, error: 'unopened' };
    tx.delete(giftRef);
    if (!d.openedAt && all?.[d.to]) tx.update(coupleRef, { [`${d.to}.giftPending`]: Math.max(0, pendingOf(all[d.to]) - 1) });
    return { ok: true };
  });
}

// ── Storage까지 포함한 흐름 ─────────────────────────────────────────
export async function sendVoiceGift(db, storage, coupleRef, { from, to, blob, mime, dur }, today) {
  const giftRef = doc(collection(db, GIFT.coll));
  const path = `${GIFT.coll}/${giftRef.id}.${extOf(mime)}`;
  const fileRef = sRef(storage, path);
  await uploadBytes(fileRef, blob, { contentType: baseMime(mime) || 'audio/mp4' });
  try {
    const url = await getDownloadURL(fileRef);
    const r = await sendGiftTx(db, coupleRef, giftRef, { from, to, path, url, mime, dur, size: blob.size }, today);
    if (!r.ok) await deleteObject(fileRef).catch(() => {});   // 한도에 걸렸으면 방금 올린 파일을 남기지 않는다
    return r;
  } catch (e) {
    await deleteObject(fileRef).catch(() => {});             // 문서 저장 실패 시에도
    throw e;
  }
}

// 삭제: 파일 먼저(없으면 무시) → 문서. 권한은 문서 쪽 트랜잭션이 최종 판정하되, 남의 안 열린 상자 파일을 먼저 지우지 않도록 미리 확인한다.
export async function removeVoiceGift(db, storage, coupleRef, gift, me) {
  const cur = await getDoc(doc(db, GIFT.coll, gift.id));
  if (!cur.exists()) return { ok: true, gone: true };
  const d = cur.data();
  if ((d.from !== me && d.to !== me) || (!d.openedAt && d.to === me)) return { ok: false, error: d.from !== me && d.to !== me ? 'forbidden' : 'unopened' };
  if (d.path) await deleteObject(sRef(storage, d.path)).catch((e) => { if (e?.code !== 'storage/object-not-found') throw e; });
  return deleteGiftTx(db, coupleRef, doc(db, GIFT.coll, gift.id), me);
}
