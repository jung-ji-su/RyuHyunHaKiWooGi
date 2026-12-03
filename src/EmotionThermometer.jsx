import { useEffect, useRef, useState } from 'react';
import { Box, Typography, CircularProgress, TextField } from '@mui/material';
import { collection, doc, getDoc, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import confetti from 'canvas-confetti';
import { db } from './firebase';
import { alpha, B } from './lib/constants';
import { vibrate } from './touchEffects';
import { recordCheckin } from './CharacterPet';
import { useThermo } from './hooks/useThermoState';
import ThermoRescueCard from './components/ThermoRescueCard';
import {
  otherOf, thermoToday, thermoAnswer, kstToday, addDays, fmtMD, fmtTemp, levelOf, fillOf,
  START_TEMP, LOSS, MAX_LEN,
} from './lib/thermoClient';
import buri1 from './assets/thermo/buri1.webp';
import buri2 from './assets/thermo/buri2.webp';
import buri3 from './assets/thermo/buri3.webp';
import buri4 from './assets/thermo/buri4.webp';
import buri5 from './assets/thermo/buri5.webp';
import buri6 from './assets/thermo/buri6.webp';
import buri7 from './assets/thermo/buri7.webp';
import buri8 from './assets/thermo/buri8.webp';
import buri9 from './assets/thermo/buri9.webp';
import buri10 from './assets/thermo/buri10.webp';

// 단계별 부리부리(나무통) — 1·2 얼음물, 3 기준(36.5°), 4~10 점점 빨개지다 끓어오름
const BURI = [null, buri1, buri2, buri3, buri4, buri5, buri6, buri7, buri8, buri9, buri10];

// 단계가 올라가면 한 번만 축하(사람별로 마지막으로 본 단계를 기기에 기억 — 처음 볼 땐 기억만 하고 축하 안 함)
function useLevelUp(name, level) {
  const [up, setUp] = useState(false);
  useEffect(() => {
    if (!name || !level) return undefined;
    const key = `thermoLevelSeen.${name}`;
    let seen = null;
    try { seen = Number(localStorage.getItem(key)) || null; localStorage.setItem(key, String(level)); } catch { /* 저장 불가: 축하 생략 */ }
    if (!seen || level <= seen) return undefined;
    const t0 = setTimeout(() => setUp(true), 0);
    const t1 = setTimeout(() => setUp(false), 2600);
    return () => { clearTimeout(t0); clearTimeout(t1); };
  }, [name, level]);
  return up;
}

// 감정 온도계 — 리뉴얼(2026-12-03): 매일 둘에게 같은 "오늘의 질문". 답하면 +1°, 안 하면 다음 날 0시 정산에서 −2°, 0°면 앱 잠금.
// 온도·잠금·날짜 판정은 전부 서버(functions/thermo.js). 이 화면은 질문을 보여주고 답을 보내기만 한다.
// 답은 둘 다 답해야 서로 보인다(화면에서 가림 — 규칙 변경 없음, 사용자 결정). 내 답은 상대가 답하기 전까지만 고칠 수 있다.
const font = "'Noto Sans KR',sans-serif";
const jua = "'Jua',sans-serif";
const card = { bgcolor: B.surface, borderRadius: '20px', border: `1.5px solid ${alpha(B.pants, '22')}`, p: 2.25 };

// 빈칸(____)을 밑줄 칸으로 강조
function QuestionText({ text, size = '1.08rem' }) {
  const parts = String(text || '').split('____');
  return (
    <Typography component="div" sx={{ fontFamily: jua, fontSize: size, lineHeight: 1.6, color: B.dark, wordBreak: 'keep-all' }}>
      {parts.map((p, i) => (
        <span key={i}>{p}{i < parts.length - 1 && (
          <Box component="span" sx={{ display: 'inline-block', minWidth: 54, mx: 0.5, borderBottom: `3px solid ${B.pants}`, transform: 'translateY(-3px)' }}>&nbsp;</Box>
        )}</span>
      ))}
    </Typography>
  );
}

// 세로 수은 온도계
function Thermometer({ name, s, today, me }) {
  const temp = s?.temp ?? START_TEMP;
  const st = levelOf(temp);
  const fill = fillOf(temp);
  const answeredToday = s?.lastAnswered === today;
  const up = useLevelUp(s ? name : null, st.level);
  useEffect(() => {
    if (up && me) confetti({ particleCount: 40, spread: 55, startVelocity: 25, origin: { y: 0.3 }, colors: [st.color, '#FFD54F', '#ffffff'], disableForReducedMotion: true });
  }, [up, me, st.color]);
  const H = 128, tubeTop = 8, tubeH = 92;
  return (
    <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: 0 }}>
      <Typography sx={{ fontFamily: jua, fontSize: '0.95rem', color: me ? B.pants : B.accent }}>{name}{me ? ' (나)' : ''}</Typography>
      <Box sx={{ position: 'relative', width: 108, height: 108, mt: 0.5 }}>
        <Box component="img" src={BURI[st.level]} alt={`${st.level}단계 ${st.label}`} width={108} height={108} draggable={false}
          sx={{ display: 'block', width: 108, height: 108, objectFit: 'contain', userSelect: 'none',
            animation: up ? 'thermoLvUp 0.9s ease-out' : 'none',
            '@keyframes thermoLvUp': { '0%': { transform: 'translateY(0) rotate(0)' }, '30%': { transform: 'translateY(-10px) rotate(-6deg)' }, '60%': { transform: 'translateY(0) rotate(5deg)' }, '100%': { transform: 'translateY(0) rotate(0)' } },
            '@media (prefers-reduced-motion: reduce)': { animation: 'none' } }} />
        {up && (
          <Box sx={{ position: 'absolute', top: -4, right: -6, px: 0.9, py: '2px', borderRadius: '999px', bgcolor: st.color, color: '#fff',
            fontFamily: jua, fontSize: '0.72rem', whiteSpace: 'nowrap', boxShadow: `0 2px 8px ${alpha(st.color, '66')}`,
            animation: 'thermoLvBadge 2.6s ease forwards',
            '@keyframes thermoLvBadge': { '0%': { opacity: 0, transform: 'translateY(6px)' }, '12%': { opacity: 1, transform: 'translateY(0)' }, '80%': { opacity: 1 }, '100%': { opacity: 0 } } }}>
            ⬆ Lv.{st.level}!
          </Box>
        )}
      </Box>
      <Box sx={{ position: 'relative', width: 64, height: H }} aria-label={`${name} 체온 ${fmtTemp(temp)}`}>
        <svg width="64" height={H} viewBox={`0 0 64 ${H}`}>
          <rect x="22" y={tubeTop} width="20" height={tubeH + 8} rx="10" fill={alpha(st.color, '1a')} stroke={alpha(st.color, '66')} strokeWidth="2" />
          <rect x="27" y={tubeTop + 4 + tubeH * (1 - fill)} width="10" height={tubeH * fill + 6} rx="5" fill={st.color}
            style={{ transition: 'y .8s ease, height .8s ease' }} />
          <circle cx="32" cy={H - 18} r="15" fill={st.color} stroke={alpha(st.color, '66')} strokeWidth="2" />
          <circle cx="27" cy={H - 23} r="4" fill="#fff" opacity="0.55" />
          {[0.3, 0.6].map((f) => <line key={f} x1="44" x2="50" y1={tubeTop + 4 + tubeH * (1 - f)} y2={tubeTop + 4 + tubeH * (1 - f)} stroke={alpha(B.dark, '44')} strokeWidth="1.5" />)}
        </svg>
      </Box>
      <Typography sx={{ fontFamily: jua, fontSize: '1.5rem', color: st.color, lineHeight: 1 }}>{fmtTemp(temp)}</Typography>
      <Typography sx={{ fontFamily: font, fontSize: '0.74rem', color: alpha(B.dark, '88'), mt: 0.4 }}>Lv.{st.level} {st.label}</Typography>
      <Box sx={{ display: 'flex', gap: 0.5, mt: 0.75, flexWrap: 'wrap', justifyContent: 'center' }}>
        {(s?.streak || 0) > 0 && <Chip text={`🔥 ${s.streak}일 연속`} color={B.accent} />}
        <Chip text={s?.locked ? '🧊 얼어붙음' : answeredToday ? '✓ 오늘 답함' : '… 아직'} color={answeredToday ? B.successBright : alpha(B.dark, '77')} />
      </Box>
    </Box>
  );
}
const Chip = ({ text, color }) => (
  <Box sx={{ px: 1, py: '2px', borderRadius: '999px', bgcolor: alpha(color, '18'), color, fontSize: '0.7rem', fontWeight: 700, fontFamily: font, whiteSpace: 'nowrap' }}>{text}</Box>
);

function Bubble({ who, text, mine, hidden, note }) {
  return (
    <Box sx={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '88%' }}>
      <Typography sx={{ fontFamily: font, fontSize: '0.7rem', color: alpha(B.dark, '77'), mb: 0.3, textAlign: mine ? 'right' : 'left' }}>{who}</Typography>
      <Box sx={{ px: 1.75, py: 1.1, borderRadius: mine ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
        bgcolor: hidden ? alpha(B.dark, '0d') : mine ? alpha(B.pants, '1c') : alpha(B.accent, '18'),
        border: `1px dashed ${hidden ? alpha(B.dark, '33') : 'transparent'}`,
        fontFamily: font, fontSize: '0.9rem', lineHeight: 1.5, color: hidden ? alpha(B.dark, '77') : B.dark, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
        {hidden ? '🔒 ' + hidden : text}
      </Box>
      {note && <Typography sx={{ fontFamily: font, fontSize: '0.68rem', color: B.successBright, mt: 0.3, textAlign: mine ? 'right' : 'left', fontWeight: 700 }}>{note}</Typography>}
    </Box>
  );
}

function PrevAnswers({ date, currentUser }) {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState(null);
  useEffect(() => { if (open && !data) getDoc(doc(db, 'thermoDays', date)).then((s) => setData(s.exists() ? s.data() : {})).catch(() => setData({})); }, [open, data, date]);
  const partner = otherOf(currentUser);
  const a = data?.answers || {};
  return (
    <Box sx={{ mt: 1.5 }}>
      <Box component="button" type="button" onClick={() => setOpen((o) => !o)}
        sx={{ border: 'none', bgcolor: 'transparent', p: 0, cursor: 'pointer', fontFamily: font, fontSize: '0.78rem', color: B.pants, fontWeight: 700 }}>
        🕰️ 지난번({fmtMD(date)}) 우리 답 {open ? '접기' : '보기'}
      </Box>
      {open && (
        <Box sx={{ mt: 1, display: 'flex', flexDirection: 'column', gap: 1 }}>
          {!data ? <CircularProgress size={18} /> : (
            <>
              <Bubble who={currentUser} mine text={a[currentUser]?.text || '(답 안 했음)'} />
              <Bubble who={partner} text={a[currentUser] && a[partner] ? a[partner].text : a[partner] ? null : '(답 안 했음)'} hidden={a[partner] && !a[currentUser] ? '내가 그때 답을 안 해서 볼 수 없어요' : null} />
            </>
          )}
        </Box>
      )}
    </Box>
  );
}

function QuestionCard({ currentUser, day, today, onAnswered }) {
  const partner = otherOf(currentUser);
  const mine = day?.answers?.[currentUser];
  const theirs = day?.answers?.[partner];
  const revealed = !!(mine && theirs);
  const [text, setText] = useState('');
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const boomRef = useRef('');

  // 공개되는 순간(둘 다 답함) 한 번 축하 — 같은 날 다시 열어도 반복하지 않게 기기에 기록
  useEffect(() => {
    if (!revealed || !day?.date || boomRef.current === day.date) return;
    boomRef.current = day.date;
    let seen = null; try { seen = localStorage.getItem('thermoRevealSeen'); } catch { /* 무시 */ }
    if (seen === day.date) return;
    try { localStorage.setItem('thermoRevealSeen', day.date); } catch { /* 무시 */ }
    confetti({ particleCount: 70, spread: 65, origin: { y: 0.45 }, colors: ['#FF8FB8', '#FFD54F', '#ffffff'] });
  }, [revealed, day?.date]);

  if (!day) return <Box sx={{ ...card, textAlign: 'center', py: 4 }}><CircularProgress size={26} sx={{ color: B.pants }} /></Box>;

  const send = async () => {
    const t = text.trim();
    if (!t || busy) return;
    setBusy(true); setErr(''); vibrate([20, 10, 30]);
    try {
      const r = await thermoAnswer({ text: t });
      if (!r.edited) { recordCheckin(currentUser).catch(console.error); onAnswered?.(r); }
      setEditing(false); setText('');
    } catch (e) { setErr(e.message); }
    setBusy(false);
  };

  const input = (
    <>
      <TextField fullWidth multiline minRows={2} maxRows={5} value={text} onChange={(e) => setText(e.target.value.slice(0, MAX_LEN))}
        placeholder="빈칸을 채워 줘 ✍️" sx={{ mt: 1.5, '& .MuiOutlinedInput-root': { borderRadius: '14px', fontFamily: font, fontSize: '0.92rem', bgcolor: alpha(B.lavender, '33') } }} />
      <Typography sx={{ fontSize: '0.68rem', color: alpha(B.dark, '66'), textAlign: 'right', mt: 0.4 }}>{text.length}/{MAX_LEN}</Typography>
      <Box component="button" type="button" onClick={send} disabled={!text.trim() || busy}
        sx={{ mt: 1, width: '100%', minHeight: 48, borderRadius: '14px', border: 'none', cursor: 'pointer', bgcolor: B.pants, color: '#fff',
          fontFamily: jua, fontSize: '1rem', boxShadow: `0 4px 14px ${alpha(B.pants, '44')}`, '&:active': { transform: 'scale(0.97)' }, '&:disabled': { opacity: 0.5, cursor: 'default' } }}>
        {busy ? '보내는 중…' : editing ? '고친 답 저장하기' : '답하고 +1° 받기 🔥'}
      </Box>
      {editing && (
        <Box component="button" type="button" onClick={() => { setEditing(false); setText(''); }}
          sx={{ mt: 0.75, width: '100%', minHeight: 40, border: 'none', bgcolor: 'transparent', color: alpha(B.dark, '88'), fontFamily: font, fontSize: '0.8rem', cursor: 'pointer' }}>
          취소
        </Box>
      )}
    </>
  );

  return (
    <Box sx={{ ...card, border: `2px solid ${alpha(B.pants, '33')}`, boxShadow: `0 6px 22px ${alpha(B.pants, '14')}` }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.25 }}>
        <Typography sx={{ fontFamily: jua, fontSize: '0.95rem', color: B.pants }}>💌 오늘의 질문</Typography>
        <Chip text={`${fmtMD(day.date)}${day.cycle > 1 ? ` · ${day.cycle}회차` : ''}`} color={B.pants} />
      </Box>
      <QuestionText text={day.text} />

      {!mine && (
        <>
          {theirs && (
            <Box sx={{ mt: 1.5, px: 1.5, py: 1, borderRadius: '12px', bgcolor: alpha(B.accent, '14'), fontFamily: font, fontSize: '0.8rem', color: B.accent, fontWeight: 700 }}>
              🔓 {partner}는 벌써 답했어요! 너도 답하면 공개돼요
            </Box>
          )}
          {input}
          <Typography sx={{ fontFamily: font, fontSize: '0.72rem', color: alpha(B.dark, '77'), mt: 1, textAlign: 'center' }}>
            자정까지 안 하면 체온이 {LOSS}° 내려가요 🥶
          </Typography>
        </>
      )}

      {mine && (
        <Box sx={{ mt: 2, display: 'flex', flexDirection: 'column', gap: 1.25 }}>
          {editing ? input : (
            <Bubble who={`${currentUser} (나)`} mine text={mine.text} note={day.date === today ? '+1° 🔥' : null} />
          )}
          {revealed
            ? <Bubble who={partner} text={theirs.text} />
            : <Bubble who={partner} hidden={`${partner} 답 기다리는 중… 👀`} />}
          {!revealed && !editing && (
            <Box component="button" type="button" onClick={() => { setText(mine.text); setEditing(true); }}
              sx={{ alignSelf: 'flex-end', border: 'none', bgcolor: 'transparent', color: alpha(B.dark, '88'), fontFamily: font, fontSize: '0.78rem', cursor: 'pointer', minHeight: 36, px: 1 }}>
              ✏️ {partner}가 답하기 전까지 고칠 수 있어요
            </Box>
          )}
          {revealed && <Typography sx={{ fontFamily: jua, fontSize: '0.85rem', color: B.successBright, textAlign: 'center' }}>✓ 둘 다 답했어요! 💑</Typography>}
        </Box>
      )}
      {err && <Typography sx={{ fontSize: '0.78rem', color: B.danger, mt: 1, textAlign: 'center' }}>{err}</Typography>}
      {day.prevDate && mine && <PrevAnswers date={day.prevDate} currentUser={currentUser} />}
    </Box>
  );
}

function History({ currentUser, today }) {
  const [days, setDays] = useState(null);
  const partner = otherOf(currentUser);
  useEffect(() => onSnapshot(query(collection(db, 'thermoDays'), orderBy('date', 'desc'), limit(31)),
    (snap) => setDays(snap.docs.map((d) => d.data())), () => setDays([])), []);
  const past = (days || []).filter((d) => d.date < today).slice(0, 30);
  if (!past.length) return null;
  return (
    <Box sx={card}>
      <Typography sx={{ fontFamily: jua, fontSize: '0.95rem', color: B.pants, mb: 1.5 }}>📚 지난 질문</Typography>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.75 }}>
        {past.map((d) => {
          const a = d.answers || {};
          const both = !!(a[currentUser] && a[partner]);
          return (
            <Box key={d.date} sx={{ pb: 1.5, borderBottom: `1px dashed ${alpha(B.dark, '1a')}`, '&:last-child': { borderBottom: 'none', pb: 0 } }}>
              <Typography sx={{ fontFamily: font, fontSize: '0.7rem', color: alpha(B.dark, '77') }}>{fmtMD(d.date)}</Typography>
              <QuestionText text={d.text} size="0.88rem" />
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5, mt: 0.6 }}>
                <Line who={currentUser} text={a[currentUser]?.text} />
                <Line who={partner} text={both ? a[partner].text : null} locked={!!a[partner] && !a[currentUser]} />
              </Box>
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}
const Line = ({ who, text, locked }) => (
  <Typography sx={{ fontFamily: font, fontSize: '0.8rem', color: text ? B.dark : alpha(B.dark, '66'), lineHeight: 1.45, wordBreak: 'break-word' }}>
    <b>{who}</b> · {text || (locked ? '🔒 내가 안 답한 날이라 못 봐요' : '안 답했어요 🥶')}
  </Typography>
);

export default function EmotionThermometer({ currentUser }) {
  const st = useThermo();
  const partner = otherOf(currentUser);
  const [today, setToday] = useState(kstToday);
  const [day, setDay] = useState(null);
  const [err, setErr] = useState('');

  // 서버가 정한 오늘(KST)과 오늘 질문을 보장받고, 그 날짜 문서를 구독. 앱으로 돌아올 때마다 날짜를 다시 확인한다.
  useEffect(() => {
    let alive = true;
    const sync = () => thermoToday().then((r) => { if (alive && r?.today) setToday(r.today); setErr(''); })
      .catch((e) => { if (alive) setErr(e.message); });
    sync();
    const onVis = () => { if (document.visibilityState === 'visible') sync(); };
    document.addEventListener('visibilitychange', onVis);
    return () => { alive = false; document.removeEventListener('visibilitychange', onVis); };
  }, []);
  useEffect(() => onSnapshot(doc(db, 'thermoDays', today), (s) => setDay(s.exists() ? s.data() : null), () => {}), [today]);

  const me = st?.[currentUser];
  const answeredToday = !!day?.answers?.[currentUser];
  // 스트릭 위기: 어제까지 연속 중인데(lastAnswered가 어제) 오늘 아직 안 답함 — 예전엔 오늘부터 세서 항상 0일이던 버그
  const atRisk = !answeredToday && (me?.streak || 0) > 0 && me?.lastAnswered === addDays(today, -1);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <ThermoRescueCard currentUser={currentUser} sx={{ mb: 0 }} />

      <Box sx={card}>
        <Typography sx={{ fontFamily: jua, fontSize: '0.95rem', color: B.pants, mb: 1 }}>🌡️ 우리의 체온</Typography>
        {st === undefined ? <Box sx={{ textAlign: 'center', py: 3 }}><CircularProgress size={24} sx={{ color: B.pants }} /></Box> : (
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Thermometer name={currentUser} s={st?.[currentUser]} today={today} me />
            <Thermometer name={partner} s={st?.[partner]} today={today} />
          </Box>
        )}
        <Typography sx={{ fontFamily: font, fontSize: '0.7rem', color: alpha(B.dark, '66'), textAlign: 'center', mt: 1.25, lineHeight: 1.5 }}>
          답하면 +1° · 안 하면 다음 날 −{LOSS}° · 0°가 되면 얼어붙어요
        </Typography>
      </Box>

      {atRisk && (
        <Box sx={{ p: 1.75, borderRadius: '16px', bgcolor: alpha(B.danger, '12'), border: `1.5px solid ${alpha(B.danger, '44')}`, display: 'flex', gap: 1.25, alignItems: 'center' }}>
          <Typography sx={{ fontSize: '1.5rem' }}>🔥</Typography>
          <Box>
            <Typography sx={{ fontFamily: jua, fontSize: '0.9rem', color: B.danger }}>{me.streak}일 연속이 끊길 위기!</Typography>
            <Typography sx={{ fontFamily: font, fontSize: '0.74rem', color: alpha(B.dark, '99') }}>오늘 답하면 {me.streak + 1}일째가 돼요</Typography>
          </Box>
        </Box>
      )}

      {err && !day && <Typography sx={{ fontFamily: font, fontSize: '0.8rem', color: B.danger, textAlign: 'center' }}>{err}</Typography>}
      <QuestionCard currentUser={currentUser} day={day} today={today} />
      <History currentUser={currentUser} today={today} />
    </Box>
  );
}
