import { useCallback, useEffect, useState } from 'react';
import { Box, Typography, TextField, CircularProgress } from '@mui/material';
import { collection, doc, getDoc, getDocs, limit, orderBy, query, startAfter, where } from 'firebase/firestore';
import { db } from '../firebase';
import { alpha, B } from '../lib/constants';
import { otherOf, thermoLateAnswer, fmtMD, MAX_LEN } from '../lib/thermoClient';
import { vibrate } from '../touchEffects';

// 📖 우리의 문답집 — 지난 질문을 날짜 역순으로 쌓아 보여 준다(10개씩 "더 보기", 실시간 구독 없음 → 읽기 비용 최소).
// 쿼리는 date 한 필드(where < 오늘 + orderBy date)라 복합 인덱스 불필요.
// 한 명만 답한 날도 버리지 않는다: 안 답한 사람은 늦게라도 답할 수 있고(서버 thermoLateAnswer), 그러면 그날이 서로 공개된다.
// 늦은 답은 온도·연속·감점을 전혀 건드리지 않는다(그날 미션은 이미 끝남).
const font = "'Noto Sans KR',sans-serif";
const jua = "'Jua',sans-serif";
const PAGE = 10;
const WD = ['일', '월', '화', '수', '목', '금', '토'];
const weekday = (iso) => WD[new Date(`${iso}T12:00:00+09:00`).getUTCDay()];
const monthLabel = (iso) => `${iso.slice(0, 4)}년 ${Number(iso.slice(5, 7))}월`;

function Q({ text }) {
  const parts = String(text || '').split('____');
  return (
    <Typography component="div" sx={{ fontFamily: jua, fontSize: '0.98rem', lineHeight: 1.55, color: B.dark, wordBreak: 'keep-all' }}>
      {parts.map((p, i) => (
        <span key={i}>{p}{i < parts.length - 1 && (
          <Box component="span" sx={{ display: 'inline-block', minWidth: 40, mx: 0.4, borderBottom: `2.5px solid ${alpha(B.pants, '88')}`, transform: 'translateY(-3px)' }}>&nbsp;</Box>
        )}</span>
      ))}
    </Typography>
  );
}

function Answer({ who, mine, text, late, placeholder, locked }) {
  const color = mine ? B.pants : B.accent;
  return (
    <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
      <Typography sx={{ fontFamily: jua, fontSize: '0.78rem', color, flexShrink: 0, minWidth: 30, pt: '2px' }}>{who}</Typography>
      <Box sx={{ flex: 1, minWidth: 0, px: 1.25, py: 0.75, borderRadius: '12px', bgcolor: text ? alpha(color, '12') : alpha(B.dark, '08'),
        border: text ? 'none' : `1px dashed ${alpha(B.dark, '26')}` }}>
        <Typography sx={{ fontFamily: font, fontSize: '0.85rem', lineHeight: 1.5, color: text ? B.dark : alpha(B.dark, '88'), whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
          {text || `${locked ? '🔒 ' : ''}${placeholder}`}
        </Typography>
        {text && late && <Typography sx={{ fontFamily: font, fontSize: '0.64rem', color: alpha(B.dark, '77'), mt: 0.25 }}>⏰ 나중에 쓴 답</Typography>}
      </Box>
    </Box>
  );
}

function LateBox({ date, partnerAnswered, partner, onDone }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const send = async () => {
    const t = text.trim();
    if (!t || busy) return;
    setBusy(true); setErr(''); vibrate([15, 10, 25]);
    try { await thermoLateAnswer({ date, text: t }); setOpen(false); setText(''); await onDone(); }
    catch (e) { setErr(e.message); }
    setBusy(false);
  };
  if (!open) {
    return (
      <Box component="button" type="button" onClick={() => setOpen(true)}
        sx={{ mt: 1, width: '100%', minHeight: 40, borderRadius: '12px', border: `1.5px dashed ${alpha(B.pants, '66')}`, bgcolor: alpha(B.pants, '08'),
          color: B.pants, fontFamily: jua, fontSize: '0.88rem', cursor: 'pointer' }}>
        ✍️ 지금 답하기{partnerAnswered ? ` — 답하면 ${partner} 답도 열려요` : ''}
      </Box>
    );
  }
  return (
    <Box sx={{ mt: 1 }}>
      <TextField fullWidth multiline minRows={2} maxRows={4} autoFocus value={text} onChange={(e) => setText(e.target.value.slice(0, MAX_LEN))}
        placeholder="빈칸을 채워 줘 ✍️" sx={{ '& .MuiOutlinedInput-root': { borderRadius: '12px', fontFamily: font, fontSize: '0.88rem', bgcolor: alpha(B.lavender, '33') } }} />
      <Typography sx={{ fontFamily: font, fontSize: '0.68rem', color: alpha(B.dark, '77'), mt: 0.5 }}>
        지난 질문이라 체온은 안 올라가요 · 한 번 쓰면 못 고쳐요 · {text.length}/{MAX_LEN}
      </Typography>
      <Box sx={{ display: 'flex', gap: 1, mt: 0.75 }}>
        <Box component="button" type="button" onClick={() => setOpen(false)}
          sx={{ minHeight: 42, px: 2, borderRadius: '12px', border: `1.5px solid ${alpha(B.dark, '22')}`, bgcolor: 'transparent', color: alpha(B.dark, 'aa'), fontFamily: font, fontSize: '0.82rem', cursor: 'pointer' }}>
          닫기
        </Box>
        <Box component="button" type="button" onClick={send} disabled={!text.trim() || busy}
          sx={{ flex: 1, minHeight: 42, borderRadius: '12px', border: 'none', bgcolor: B.pants, color: '#fff', fontFamily: jua, fontSize: '0.92rem', cursor: 'pointer', '&:disabled': { opacity: 0.5, cursor: 'default' } }}>
          {busy ? '남기는 중…' : '답 남기기'}
        </Box>
      </Box>
      {err && <Typography sx={{ fontSize: '0.74rem', color: B.danger, mt: 0.5, textAlign: 'center' }}>{err}</Typography>}
    </Box>
  );
}

function Page({ d, currentUser, locked, onRefresh }) {
  const partner = otherOf(currentUser);
  const a = d.answers || {};
  const mine = a[currentUser], theirs = a[partner];
  const both = !!(mine && theirs);
  return (
    <Box sx={{ position: 'relative', pl: 1.75, py: 1.5, borderLeft: `3px solid ${both ? alpha(B.pants, '55') : alpha(B.dark, '1f')}` }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 0.5, flexWrap: 'wrap' }}>
        <Typography sx={{ fontFamily: font, fontSize: '0.72rem', fontWeight: 700, color: alpha(B.dark, '99') }}>{fmtMD(d.date)} ({weekday(d.date)})</Typography>
        {d.custom?.author && <Typography sx={{ fontFamily: font, fontSize: '0.66rem', color: B.accent, fontWeight: 700 }}>✍️ {d.custom.author}가 만든 질문</Typography>}
        {both && <Typography sx={{ fontFamily: font, fontSize: '0.66rem', color: B.successBright, fontWeight: 700 }}>💑 둘 다 답함</Typography>}
      </Box>
      <Q text={d.text} />
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75, mt: 1 }}>
        <Answer who="나" mine text={mine?.text} late={mine?.late} placeholder="아직 안 답했어요" />
        <Answer who={partner} text={both ? theirs.text : null} late={theirs?.late} locked={!!theirs && !mine}
          placeholder={theirs ? `${partner}는 답했어요 — 나도 답하면 서로 공개돼요` : mine ? `${partner}가 아직 답하지 않았어요 — ${partner}가 답하면 서로 공개돼요` : `${partner}도 아직 안 답했어요`} />
      </Box>
      {!mine && !locked && <LateBox date={d.date} partnerAnswered={!!theirs} partner={partner} onDone={onRefresh} />}
    </Box>
  );
}

export default function ThermoArchive({ currentUser, today, locked }) {
  const [days, setDays] = useState(null);
  const [cursor, setCursor] = useState(null);
  const [more, setMore] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (after) => {
    setBusy(true);
    try {
      const parts = [collection(db, 'thermoDays'), where('date', '<', today), orderBy('date', 'desc')];
      if (after) parts.push(startAfter(after));
      const snap = await getDocs(query(...parts, limit(PAGE)));
      const rows = snap.docs.map((x) => x.data());
      setDays((prev) => (after ? [...(prev || []), ...rows] : rows));
      setCursor(snap.docs[snap.docs.length - 1] || null);
      setMore(snap.docs.length === PAGE);
    } catch { setDays((prev) => prev || []); }
    setBusy(false);
  }, [today]);

  useEffect(() => {
    let alive = true;
    const t = setTimeout(() => { if (alive) load(null); }, 0);
    return () => { alive = false; clearTimeout(t); };
  }, [load]);

  // 늦은 답을 남긴 날만 다시 읽어 그 자리 갱신(목록 전체를 다시 부르지 않음)
  const refreshOne = async (date) => {
    try {
      const s = await getDoc(doc(db, 'thermoDays', date));
      if (s.exists()) setDays((prev) => (prev || []).map((x) => (x.date === date ? s.data() : x)));
    } catch { /* 다음 열 때 반영 */ }
  };

  if (days && !days.length) return null;
  return (
    <Box sx={{ bgcolor: B.surface, borderRadius: '20px', border: `1.5px solid ${alpha(B.pants, '22')}`, p: 2.25 }}>
      <Typography sx={{ fontFamily: jua, fontSize: '1.02rem', color: B.pants }}>📖 우리의 문답집</Typography>
      <Typography sx={{ fontFamily: font, fontSize: '0.72rem', color: alpha(B.dark, '88'), mt: 0.25, mb: 1.25, lineHeight: 1.5 }}>
        하루하루 쌓인 우리 질문과 답. 못 한 날은 지금이라도 답할 수 있어요 (체온 변화는 없어요)
      </Typography>
      {!days ? <Box sx={{ textAlign: 'center', py: 2 }}><CircularProgress size={22} sx={{ color: B.pants }} /></Box> : (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
          {days.map((d, i) => {
            const m = monthLabel(d.date);
            const head = i === 0 || monthLabel(days[i - 1].date) !== m;
            return (
              <Box key={d.date}>
                {head && (
                  <Typography sx={{ fontFamily: jua, fontSize: '0.82rem', color: alpha(B.dark, '99'), mt: 1, mb: 0.25, display: 'flex', alignItems: 'center', gap: 1,
                    '&::after': { content: '""', flex: 1, borderBottom: `1px dashed ${alpha(B.dark, '22')}` } }}>{m}</Typography>
                )}
                <Page d={d} currentUser={currentUser} locked={locked} onRefresh={() => refreshOne(d.date)} />
              </Box>
            );
          })}
        </Box>
      )}
      {more && (
        <Box component="button" type="button" disabled={busy} onClick={() => load(cursor)}
          sx={{ mt: 1.5, width: '100%', minHeight: 44, borderRadius: '12px', border: `1.5px solid ${alpha(B.pants, '33')}`, bgcolor: 'transparent',
            color: B.pants, fontFamily: jua, fontSize: '0.9rem', cursor: 'pointer', '&:disabled': { opacity: 0.6 } }}>
          {busy ? '불러오는 중…' : '📖 이전 질문 더 보기'}
        </Box>
      )}
    </Box>
  );
}
