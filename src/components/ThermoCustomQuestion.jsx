import { useEffect, useState } from 'react';
import { Box, Typography, TextField } from '@mui/material';
import { collection, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { db } from '../firebase';
import { alpha, B } from '../lib/constants';
import { thermoCustom, fmtMD, MAX_LEN } from '../lib/thermoClient';
import { vibrate } from '../touchEffects';

// "질문 작성하기" — 둘 다 쓸 수 있다. 판정은 서버(thermo.js submitCustom):
//   아무도 안 답했고 오늘이 아직 직접 만든 질문이 아니면 → 오늘 질문 즉시 교체, 아니면 → 비어 있는 가장 가까운 날로 예약(하루 1개).
// 작성자는 아무도 답하기 전까지 수정·취소. 상대가 예약한 질문은 그날까지 내용 비공개(깜짝).
const font = "'Noto Sans KR',sans-serif";
const jua = "'Jua',sans-serif";
const card = { bgcolor: B.surface, borderRadius: '20px', border: `1.5px solid ${alpha(B.pants, '22')}`, p: 2.25 };
const smallBtn = (color) => ({
  border: 'none', bgcolor: 'transparent', color, fontFamily: font, fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer', minHeight: 34, px: 1,
});

function Composer({ initial = '', submitLabel, note, onSubmit, onClose }) {
  const [text, setText] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const send = async () => {
    const t = text.trim();
    if (!t || busy) return;
    setBusy(true); setErr(''); vibrate([15, 10, 25]);
    try { await onSubmit(t); } catch (e) { setErr(e.message); setBusy(false); return; }
    setBusy(false);
  };
  return (
    <Box>
      <TextField fullWidth multiline minRows={2} maxRows={4} autoFocus value={text} onChange={(e) => setText(e.target.value.slice(0, MAX_LEN))}
        placeholder="예) 요즘 제일 듣고 싶은 말은 ____ 야."
        sx={{ '& .MuiOutlinedInput-root': { borderRadius: '14px', fontFamily: font, fontSize: '0.92rem', bgcolor: alpha(B.lavender, '33') } }} />
      <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1, mt: 0.5 }}>
        <Typography sx={{ fontFamily: font, fontSize: '0.68rem', color: alpha(B.dark, '77'), lineHeight: 1.45 }}>
          빈칸은 밑줄 4개(____)로 쓰면 밑줄 칸으로 보여요
        </Typography>
        <Typography sx={{ fontSize: '0.68rem', color: alpha(B.dark, '66'), flexShrink: 0 }}>{text.length}/{MAX_LEN}</Typography>
      </Box>
      {note && (
        <Box sx={{ mt: 1, px: 1.5, py: 1, borderRadius: '12px', bgcolor: alpha(B.accent, '12'), fontFamily: font, fontSize: '0.78rem', color: B.accent, fontWeight: 700, lineHeight: 1.5 }}>
          {note}
        </Box>
      )}
      <Box sx={{ display: 'flex', gap: 1, mt: 1.25 }}>
        <Box component="button" type="button" onClick={onClose}
          sx={{ flex: '0 0 auto', minHeight: 46, px: 2, borderRadius: '14px', border: `1.5px solid ${alpha(B.dark, '22')}`, bgcolor: 'transparent', color: alpha(B.dark, 'aa'), fontFamily: font, fontSize: '0.85rem', cursor: 'pointer' }}>
          닫기
        </Box>
        <Box component="button" type="button" onClick={send} disabled={!text.trim() || busy}
          sx={{ flex: 1, minHeight: 46, borderRadius: '14px', border: 'none', cursor: 'pointer', bgcolor: B.pants, color: '#fff', fontFamily: jua, fontSize: '0.98rem',
            '&:active': { transform: 'scale(0.97)' }, '&:disabled': { opacity: 0.5, cursor: 'default' } }}>
          {busy ? '올리는 중…' : submitLabel}
        </Box>
      </Box>
      {err && <Typography sx={{ fontSize: '0.76rem', color: B.danger, mt: 0.75, textAlign: 'center' }}>{err}</Typography>}
    </Box>
  );
}

export default function ThermoCustomQuestion({ currentUser, day, today }) {
  const [open, setOpen] = useState(false);
  const [list, setList] = useState([]);
  const [editing, setEditing] = useState(null);   // date
  const [msg, setMsg] = useState('');

  useEffect(() => onSnapshot(query(collection(db, 'thermoCustom'), where('date', '>=', today), orderBy('date')),
    (s) => setList(s.docs.map((d) => ({ date: d.id, ...d.data() }))), () => {}), [today]);

  const answeredToday = Object.keys(day?.answers || {}).length > 0;
  const note = !day ? null
    : answeredToday ? '이미 답한 사람이 있어서 내일 질문으로 올라가요 (내일도 차 있으면 그다음 빈 날)'
      : day.custom ? '오늘은 이미 직접 만든 질문이라, 다음 빈 날 질문으로 예약돼요'
        : '올리면 바로 오늘 질문이 이걸로 바뀌어요. 둘 다 이 질문에 답해요!';

  const submit = async (text) => {
    const r = await thermoCustom({ op: 'submit', text });
    setOpen(false);
    setMsg(r.today ? '✍️ 오늘 질문이 바뀌었어요!' : `✍️ ${fmtMD(r.date)} 질문으로 예약했어요`);
  };
  const edit = async (date, text) => { await thermoCustom({ op: 'edit', date, text }); setEditing(null); setMsg('✏️ 질문을 고쳤어요'); };
  const cancel = async (date) => {
    if (!window.confirm(date === today ? '오늘 질문을 원래 질문으로 되돌릴까요?' : `${fmtMD(date)} 예약을 취소할까요?`)) return;
    try { await thermoCustom({ op: 'cancel', date }); setMsg('질문을 취소했어요'); } catch (e) { setMsg(e.message); }
  };

  return (
    <Box sx={card}>
      {!open ? (
        <Box component="button" type="button" onClick={() => { setOpen(true); setMsg(''); vibrate(10); }}
          sx={{ width: '100%', minHeight: 48, borderRadius: '14px', border: `2px dashed ${alpha(B.pants, '55')}`, bgcolor: alpha(B.pants, '0a'),
            color: B.pants, fontFamily: jua, fontSize: '1rem', cursor: 'pointer', '&:active': { transform: 'scale(0.98)' } }}>
          ✍️ 질문 작성하기
        </Box>
      ) : (
        <>
          <Typography sx={{ fontFamily: jua, fontSize: '0.95rem', color: B.pants, mb: 1 }}>✍️ 우리가 만드는 질문</Typography>
          <Composer submitLabel="질문 올리기" note={note} onSubmit={submit} onClose={() => setOpen(false)} />
        </>
      )}
      {msg && <Typography sx={{ fontFamily: font, fontSize: '0.8rem', color: B.successBright, fontWeight: 700, textAlign: 'center', mt: 1 }}>{msg}</Typography>}

      {list.length > 0 && (
        <Box sx={{ mt: 1.75 }}>
          <Typography sx={{ fontFamily: font, fontSize: '0.74rem', color: alpha(B.dark, '88'), fontWeight: 700, mb: 0.75 }}>📅 만든 질문</Typography>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            {list.map((c) => {
              const mine = c.author === currentUser;
              const isToday = c.date === today;
              const canChange = mine && (!isToday || !answeredToday);
              return (
                <Box key={c.date} sx={{ px: 1.5, py: 1.1, borderRadius: '14px', bgcolor: alpha(mine ? B.pants : B.accent, '10'), border: `1px solid ${alpha(mine ? B.pants : B.accent, '22')}` }}>
                  <Typography sx={{ fontFamily: font, fontSize: '0.7rem', color: alpha(B.dark, '88') }}>
                    {isToday ? '오늘' : fmtMD(c.date)} · {c.author}가 만든 질문
                  </Typography>
                  {editing === c.date ? (
                    <Box sx={{ mt: 0.75 }}>
                      <Composer initial={c.text} submitLabel="고친 질문 저장" onSubmit={(t) => edit(c.date, t)} onClose={() => setEditing(null)} />
                    </Box>
                  ) : (
                    <>
                      <Typography sx={{ fontFamily: font, fontSize: '0.88rem', color: B.dark, mt: 0.3, wordBreak: 'break-word', lineHeight: 1.5 }}>
                        {mine || isToday ? c.text : '🎁 그날 공개돼요'}
                      </Typography>
                      {canChange && (
                        <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 0.25 }}>
                          <Box component="button" type="button" onClick={() => { setEditing(c.date); setMsg(''); }} sx={smallBtn(alpha(B.dark, '99'))}>✏️ 수정</Box>
                          <Box component="button" type="button" onClick={() => cancel(c.date)} sx={smallBtn(B.danger)}>취소</Box>
                        </Box>
                      )}
                    </>
                  )}
                </Box>
              );
            })}
          </Box>
          {list.some((c) => c.author === currentUser && c.date === today) && answeredToday && (
            <Typography sx={{ fontFamily: font, fontSize: '0.68rem', color: alpha(B.dark, '66'), mt: 0.75 }}>오늘 질문은 이미 답이 달려서 고칠 수 없어요</Typography>
          )}
        </Box>
      )}
    </Box>
  );
}
