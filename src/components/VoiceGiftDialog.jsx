import { useState, useEffect, useRef } from 'react';
import { Box, Typography, Button, Dialog } from '@mui/material';
import { alpha, B } from '../lib/constants';
import { GIFT, pickMime, baseMime } from '../lib/voiceGift';

// 음성 선물 녹음 창 — 단계: idle → recording → recorded(미리듣기·다시 녹음·보내기) → sending
//  - 마이크 권한은 [녹음 시작]을 누르는 순간에만 묻는다(이 창을 열 때나 마을에 들어올 때는 묻지 않음).
//  - 한 번 녹음할 때마다 마이크를 바로 닫는다(끝나면 즉시 tracks.stop). 창을 닫거나 앱이 백그라운드로 가면 녹음을 버린다.
//  - 거부/미지원이면 안내와 함께 [음성 파일 고르기]로 대신할 수 있다(iOS 보이스메모 파일 등, 10초·600KB 이하).
const nowMs = () => Date.now();   // 이벤트 핸들러에서만 부른다

export default function VoiceGiftDialog({ open, onClose, onSend, toName }) {
  const [stage, setStage] = useState('idle');          // idle | recording | recorded | sending
  const [problem, setProblem] = useState('');          // '' | denied | unsupported | error | short | hidden | file | send
  const [msg, setMsg] = useState('');
  const [elapsed, setElapsed] = useState(0);
  const [clip, setClip] = useState(null);               // { blob, mime, dur, url }
  const streamRef = useRef(null), recRef = useRef(null), chunksRef = useRef([]), timerRef = useRef(0), t0Ref = useRef(0), cancelRef = useRef(false), clipUrlRef = useRef('');

  const stopStream = () => { streamRef.current?.getTracks().forEach((t) => t.stop()); streamRef.current = null; };
  const clearTimer = () => { if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = 0; } };
  const dropClip = () => { if (clipUrlRef.current) { URL.revokeObjectURL(clipUrlRef.current); clipUrlRef.current = ''; } setClip(null); };
  const abort = () => {   // 진행 중 녹음을 버리고 마이크를 닫는다
    cancelRef.current = true; clearTimer();
    try { if (recRef.current && recRef.current.state !== 'inactive') recRef.current.stop(); } catch { /* 이미 멈춤 */ }
    recRef.current = null; stopStream();
  };

  // 부모가 창을 닫을 때 이 컴포넌트를 통째로 내리므로(마운트 시에만 존재) 상태는 저절로 새로 시작하고, 아래 정리가 마이크·미리듣기 주소를 닫는다
  useEffect(() => () => { abort(); if (clipUrlRef.current) URL.revokeObjectURL(clipUrlRef.current); }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  // 녹음 중 앱이 백그라운드로 가면(iOS는 마이크가 끊긴다) 버리고 안내
  useEffect(() => {
    const onHide = () => { if (document.hidden && recRef.current) { abort(); setStage('idle'); setProblem('hidden'); } };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  const finish = (rec, mime) => {
    clearTimer(); stopStream(); recRef.current = null;
    if (cancelRef.current) { chunksRef.current = []; return; }
    const dur = Math.min(GIFT.maxSec, (nowMs() - t0Ref.current) / 1000);
    const blob = new Blob(chunksRef.current, { type: rec.mimeType || mime || 'audio/mp4' });
    chunksRef.current = [];
    if (dur < GIFT.minSec || blob.size < 500) { setStage('idle'); setProblem('short'); return; }
    if (blob.size > GIFT.maxBytes) { setStage('idle'); setProblem('file'); setMsg('녹음이 너무 커요. 더 짧게 녹음해 주세요'); return; }
    dropClip();
    const url = URL.createObjectURL(blob); clipUrlRef.current = url;
    setClip({ blob, mime: baseMime(blob.type) || 'audio/mp4', dur: Math.round(dur * 10) / 10, url });
    setStage('recorded');
  };

  const start = async () => {
    setProblem(''); setMsg(''); dropClip();
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') { setProblem('unsupported'); return; }
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }   // 여기서 처음 권한을 묻는다(버튼 탭 직후)
    catch (e) { setProblem(e?.name === 'NotAllowedError' || e?.name === 'SecurityError' ? 'denied' : 'error'); return; }
    try {
      streamRef.current = stream; cancelRef.current = false; chunksRef.current = [];
      const mime = pickMime();
      const rec = new MediaRecorder(stream, { ...(mime ? { mimeType: mime } : {}), audioBitsPerSecond: GIFT.bitrate });
      rec.ondataavailable = (e) => { if (e.data?.size) chunksRef.current.push(e.data); };
      rec.onstop = () => finish(rec, mime);
      rec.onerror = () => { abort(); setStage('idle'); setProblem('error'); };
      recRef.current = rec; t0Ref.current = nowMs(); setElapsed(0);
      rec.start(250);
      setStage('recording');
      timerRef.current = setInterval(() => {
        const s = (nowMs() - t0Ref.current) / 1000; setElapsed(s);
        if (s >= GIFT.maxSec) stop();
      }, 100);
    } catch (e) { console.error('녹음 시작 오류:', e); abort(); setStage('idle'); setProblem('error'); }
  };
  const stop = () => { clearTimer(); try { if (recRef.current && recRef.current.state !== 'inactive') recRef.current.stop(); } catch { /* 이미 멈춤 */ } };
  const cancelRecording = () => { abort(); setStage('idle'); setElapsed(0); };

  const pickFile = (e) => {
    const file = e.target.files?.[0]; e.target.value = '';
    if (!file) return;
    setProblem(''); setMsg('');
    if (file.size > GIFT.maxBytes) { setProblem('file'); setMsg('파일이 너무 커요(600KB 이하)'); return; }
    const url = URL.createObjectURL(file), a = new Audio();
    a.preload = 'metadata';
    a.onloadedmetadata = () => {
      const d = a.duration;
      if (!Number.isFinite(d) || d > GIFT.maxSec + 0.5 || d < GIFT.minSec) { URL.revokeObjectURL(url); setProblem('file'); setMsg(`${GIFT.maxSec}초 이하의 음성만 보낼 수 있어요`); return; }
      dropClip(); clipUrlRef.current = url;
      setClip({ blob: file, mime: baseMime(file.type) || 'audio/mp4', dur: Math.round(d * 10) / 10, url }); setStage('recorded');
    };
    a.onerror = () => { URL.revokeObjectURL(url); setProblem('file'); setMsg('이 파일은 쓸 수 없어요'); };
    a.src = url;
  };

  const send = async () => {
    if (!clip || stage === 'sending') return;
    setStage('sending'); setProblem(''); setMsg('');
    let r;
    try { r = await onSend({ blob: clip.blob, mime: clip.mime, dur: clip.dur }); } catch (e) { console.error('선물 보내기 오류:', e); r = { ok: false, error: 'net' }; }
    if (r?.ok) { onClose(true); return; }
    setStage('recorded'); setProblem('send');
    setMsg(r?.error === 'done' ? '오늘은 이미 선물을 보냈어요' : r?.error === 'full' ? `${toName}의 마을에 상자가 ${GIFT.maxPending}개 쌓여 있어서 더 놓을 수 없어요` : '보내지 못했어요. 잠시 후 다시 해 주세요');
  };

  const close = () => { if (stage === 'sending') return; if (stage === 'recording') abort(); onClose(false); };
  const PROBLEMS = {
    denied: '마이크 사용이 허용되지 않았어요. 기기 설정에서 이 앱(또는 Safari)의 마이크를 허용한 뒤 다시 눌러 주세요. 아니면 아래에서 음성 파일을 골라도 돼요.',
    unsupported: '이 기기에서는 앱 안 녹음을 쓸 수 없어요. 아래에서 음성 파일(보이스 메모 등)을 골라 주세요.',
    error: '녹음을 시작하지 못했어요. 다른 앱이 마이크를 쓰고 있는지 확인하고 다시 해 주세요.',
    short: '너무 짧아요. 1초 이상 말해 주세요.',
    hidden: '앱이 백그라운드로 가서 녹음을 멈췄어요. 다시 녹음해 주세요.',
  };
  const secLeft = Math.max(0, GIFT.maxSec - elapsed);
  const btn = { minHeight: 44, borderRadius: '999px', fontFamily: "'Jua',sans-serif", fontSize: '0.95rem', px: '18px' };
  const note = { fontSize: '0.78rem', lineHeight: 1.5, color: alpha(B.dark, 'bb'), fontFamily: "'Noto Sans KR',sans-serif", wordBreak: 'keep-all' };

  return (
    <Dialog open={open} onClose={close} PaperProps={{ sx: { m: '16px', width: 'calc(100% - 32px)', maxWidth: 380, borderRadius: '18px', bgcolor: B.cream } }}>
      <Box sx={{ p: '18px 16px 14px', textAlign: 'center' }}>
        <Typography sx={{ fontFamily: "'Jua',sans-serif", fontSize: '1.15rem', color: B.pants }}>🎁 {toName}에게 목소리 선물</Typography>
        <Typography sx={{ ...note, mt: '4px' }}>{GIFT.maxSec}초 안에 하고 싶은 말을 녹음해 두고 가요. 상대가 상자를 열면 코인 {GIFT.coin}개가 내게 와요. 하루에 하나만 보낼 수 있어요.</Typography>

        {stage === 'idle' && (
          <Box sx={{ mt: '16px' }}>
            <Button onClick={start} sx={{ ...btn, color: '#fff', bgcolor: '#E5594F', '&:hover': { bgcolor: '#C94940' } }}>🎙 녹음 시작</Button>
            <Typography sx={{ ...note, mt: '6px', fontSize: '0.72rem' }}>누르면 마이크 사용을 물어봐요. 녹음이 끝나면 바로 꺼져요.</Typography>
          </Box>
        )}

        {stage === 'recording' && (
          <Box sx={{ mt: '16px' }}>
            <Typography role="timer" sx={{ fontFamily: "'Jua',sans-serif", fontSize: '2rem', color: '#E5594F', lineHeight: 1.1 }}>🔴 {secLeft.toFixed(1)}</Typography>
            <Box sx={{ mt: '8px', height: 6, borderRadius: 3, bgcolor: alpha(B.dark, '14'), overflow: 'hidden' }}><Box sx={{ height: '100%', width: `${Math.min(100, (elapsed / GIFT.maxSec) * 100)}%`, bgcolor: '#E5594F' }} /></Box>
            <Box sx={{ mt: '14px', display: 'flex', gap: '8px', justifyContent: 'center' }}>
              <Button onClick={cancelRecording} sx={{ ...btn, color: B.dark, border: `1.5px solid ${alpha(B.dark, '33')}` }}>취소</Button>
              <Button onClick={stop} sx={{ ...btn, color: '#fff', bgcolor: B.pants, '&:hover': { bgcolor: B.pantsHover } }}>⏹ 다 했어요</Button>
            </Box>
          </Box>
        )}

        {(stage === 'recorded' || stage === 'sending') && clip && (
          <Box sx={{ mt: '14px' }}>
            <audio src={clip.url} controls preload="metadata" style={{ width: '100%' }} />
            <Typography sx={{ ...note, mt: '4px', fontSize: '0.72rem' }}>미리 들어 보고 보내요 · {clip.dur}초</Typography>
            <Box sx={{ mt: '12px', display: 'flex', gap: '8px', justifyContent: 'center', flexWrap: 'wrap' }}>
              <Button disabled={stage === 'sending'} onClick={() => { dropClip(); setStage('idle'); setProblem(''); setMsg(''); }} sx={{ ...btn, color: B.dark, border: `1.5px solid ${alpha(B.dark, '33')}` }}>다시 녹음</Button>
              <Button disabled={stage === 'sending'} onClick={send} sx={{ ...btn, color: '#fff', bgcolor: B.pants, '&:hover': { bgcolor: B.pantsHover }, '&.Mui-disabled': { bgcolor: alpha(B.pants, '88'), color: '#fff' } }}>{stage === 'sending' ? '보내는 중…' : '🎁 선물 두고 가기'}</Button>
            </Box>
          </Box>
        )}

        {(problem || msg) && (
          <Typography role="alert" sx={{ ...note, mt: '12px', color: '#B3261E', fontWeight: 700 }}>{PROBLEMS[problem] ?? ''}{msg && problem !== 'denied' && problem !== 'unsupported' ? msg : ''}</Typography>
        )}

        {stage === 'idle' && (
          <Box sx={{ mt: '10px' }}>
            <Button component="label" sx={{ minHeight: 44, color: alpha(B.dark, 'aa'), textDecoration: 'underline', fontFamily: "'Noto Sans KR',sans-serif", fontSize: '0.8rem' }}>
              음성 파일 고르기
              <input type="file" accept="audio/*" hidden onChange={pickFile} />
            </Button>
          </Box>
        )}

        <Button fullWidth onClick={close} disabled={stage === 'sending'} sx={{ mt: '6px', minHeight: 44, color: alpha(B.dark, 'aa'), fontFamily: "'Noto Sans KR',sans-serif" }}>{stage === 'recording' ? '녹음 취소하고 닫기' : '닫기'}</Button>
      </Box>
    </Dialog>
  );
}
