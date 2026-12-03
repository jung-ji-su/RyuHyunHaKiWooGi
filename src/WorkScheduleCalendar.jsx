import { useState, useEffect, useRef, useContext } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Box, Typography, IconButton, Drawer, Stack, Button, CircularProgress } from '@mui/material';
import ChevronLeftIcon  from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import DateRangeIcon    from '@mui/icons-material/DateRange';
import AddTaskIcon      from '@mui/icons-material/AddTask';
import SwapHorizIcon    from '@mui/icons-material/SwapHoriz';
import { db } from './firebase';
import { collection, onSnapshot, doc, setDoc, deleteDoc, query, where, addDoc, serverTimestamp } from 'firebase/firestore';
import { getCalendarDays } from './lib/calendarGrid';
import { UserContext } from './lib/UserContext';
import { vibrate } from './touchEffects';
import {
  alpha, calendarColor as C, calendarFont as F, TOUCH_MIN,
  glass, glassSmallSx,
} from './lib/calendarTokens';
import { toIso } from './lib/date';
import { isHoliday as isKrHoliday } from './lib/holidays';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
const COUPLE_ID = 'jisu_hyunha';

const SCHEDULE_TYPES = [
  { type: 'DAY', label: 'DAY', time: '06~14시', color: '#F59E0B', bg: '#FFFBEB', emoji: '🌅' },
  { type: 'SW',  label: 'SW',  time: '14~22시', color: '#3B82F6', bg: '#EFF6FF', emoji: '🌇' },
  { type: 'GY',  label: 'GY',  time: '22~06시', color: '#6D28D9', bg: '#EDE9FE', emoji: '🌙' },
];

const SCHEDULE_MAP = Object.fromEntries(SCHEDULE_TYPES.map(s => [s.type, s]));

// 근무 스케줄 기억(모듈 수준, 2026-12-03) — 일상↔근무 캘린더를 뒤집을 때마다 이 컴포넌트는 새로 마운트되고,
// Firestore 메모리 캐시는 구독이 끊기면 문서를 버리므로 예전엔 매번 빈 달력에서 서버 응답을 기다렸다
// (앱 복귀 직후 연결이 죽어 있으면 몇 초간 "스케줄이 사라진" 것처럼 보였음).
// map: 지금까지 받은 날짜→근무 종류, confirmed: 서버가 확인해 준 격자 범위 키("from_to") — 확인 전엔 "불러오는 중".
const wsCache = { map: {}, confirmed: new Set() };

function isSameDay(a, b) {
  return a.getFullYear() === b.getFullYear()
    && a.getMonth() === b.getMonth()
    && a.getDate() === b.getDate();
}


// CustomCalendar.jsx의 day cell과 같은 문법: 선 없이 여백+그림자로 구조를 만들고,
// 일정 있는 날만 살짝 뜬 유리 표면, 오늘은 입체 그라데이션 원으로 표시.
function ScheduleDayCell({ d, current, today, schedule, isMultiSelected, onDateClick }) {
  const iso = toIso(d);
  const isToday   = isSameDay(d, today);
  const isHoliday = d.getDay() === 0 || isKrHoliday(iso);   // 일요일 + 공휴일/대체공휴일/선거일(lib/holidays.js)
  const sched     = schedule ? SCHEDULE_MAP[schedule] : null;
  const hasSched  = !!(sched && current);
  const holidayMark = current && isHoliday && (isToday || isMultiSelected);   // 채움 원 위에서는 숫자가 흰색이라 점으로 공휴일 표시

  let circleSx = {};
  let numColor = C.textPrimary;
  if (isMultiSelected) {
    circleSx = { bgcolor: C.accent };
    numColor = C.onAccent;
  } else if (isToday) {
    circleSx = {
      background: `linear-gradient(150deg, ${C.person.jisu.from}, ${C.person.jisu.to})`,
      boxShadow: `0 6px 16px ${alpha(C.accent, '55')}, inset 0 1px 1px rgba(255,255,255,.5), inset 0 -3px 4px rgba(0,0,0,.18)`,
    };
    numColor = C.onAccent;
  } else if (isHoliday && current) {
    numColor = C.holiday;
  }

  return (
    <Box
      onClick={() => { if (current) { vibrate(10); onDateClick(d); } }}
      sx={{
        position: 'relative',
        height: 62,
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        pt: '6px', pb: '4px',
        borderRadius: '14px',
        opacity: current ? 1 : 0,
        pointerEvents: current ? 'auto' : 'none',
        cursor: current ? 'pointer' : 'default',
        WebkitTapHighlightColor: 'transparent',
        '&:active': current ? { transform: 'scale(0.92)' } : {},
        transition: 'transform .12s ease',
        ...(hasSched ? {
          background: isMultiSelected ? `${alpha(C.accent, '1f')}` : 'rgba(255,255,255,.4)',
          boxShadow: isMultiSelected
            ? `inset 0 0 0 2px ${alpha(C.accent, '55')}`
            : '0 3px 10px rgba(123,79,166,.10), inset 0 1px 0 rgba(255,255,255,.7)',
        } : (isMultiSelected ? { background: `${alpha(C.accent, '14')}` } : {})),
      }}
    >
      {/* 날짜 원 */}
      <Box sx={{
        width: 30, height: 30, borderRadius: '50%',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexShrink: 0, transition: 'background-color .2s ease, background .2s ease, box-shadow .2s ease',
        ...circleSx, position: 'relative',
      }}>
        <Typography sx={{
          fontSize: '0.8rem',
          fontWeight: (isMultiSelected || isToday) ? 700 : 500,
          fontFamily: "'Noto Sans KR',sans-serif",
          lineHeight: 1,
          color: numColor,
        }}>
          {d.getDate()}
        </Typography>
        {holidayMark && <Box aria-hidden="true" sx={{ position: 'absolute', top: -1, right: -1, width: 8, height: 8, borderRadius: '50%', bgcolor: C.holiday, border: '1.5px solid #fff', boxSizing: 'border-box' }} />}
      </Box>

      {/* 근무 pill */}
      {sched ? (
        <>
          <Box sx={{
            mt: '4px', px: '6px', py: '1.5px', borderRadius: '999px',
            bgcolor: isMultiSelected ? `${alpha(sched.color, 'cc')}` : sched.color,
            boxShadow: `0 2px 6px ${alpha(sched.color, '40')}`,
            flexShrink: 0,
          }}>
            <Typography sx={{
              fontSize: '0.72rem', fontWeight: 700,
              color: 'white', lineHeight: 1,
              fontFamily: "'Noto Sans KR',sans-serif",
            }}>
              {sched.label}
            </Typography>
          </Box>
          <Typography sx={{
            fontSize: '0.42rem', color: sched.color,
            fontFamily: "'Noto Sans KR',sans-serif",
            lineHeight: 1, mt: '2px', flexShrink: 0,
          }}>
            {sched.time}
          </Typography>
        </>
      ) : (
        <Box sx={{ height: 22, flexShrink: 0 }} />
      )}
    </Box>
  );
}

export default function WorkScheduleCalendar({ onFlip }) {
  const { currentUser } = useContext(UserContext);
  const today = useRef(() => {
    const d = new Date(); d.setHours(0, 0, 0, 0); return d;
  }).current();

  const [viewYear,      setViewYear]      = useState(today.getFullYear());
  const [viewMonth,     setViewMonth]     = useState(today.getMonth());
  const [slideDir,      setSlideDir]      = useState(1);
  const [schedules,     setSchedules]     = useState(() => wsCache.map);   // 지난번 데이터로 바로 그림
  const [doneKey,       setDoneKey]       = useState(null);
  const [selectedDate,  setSelectedDate]  = useState(null);
  const [drawerOpen,    setDrawerOpen]    = useState(false);
  const [isMultiSelect, setIsMultiSelect] = useState(false);
  const [multiDates,    setMultiDates]    = useState([]);
  const touchX = useRef(null);

  // 보이는 달력(6주 격자) 범위만 구독한다 — 예전엔 coupleId만 걸어 모든 달을 영원히 받아왔다.
  // 복합 인덱스 workSchedules(coupleId ASC, date ASC)가 필요(firestore.indexes.json). 인덱스가 아직 배포 전이면
  // failed-precondition이 오는데, 그땐 예전 방식(전체 구독)으로 물러나 화면이 비지 않게 한다.
  // 받은 결과는 wsCache에 합친다: 서버 확정 스냅샷이면 그 범위를 통째로 교체(삭제 반영), 캐시발(오프라인 등) 스냅샷이면
  // 변경분만 반영 — 메모리 캐시가 비어 오는 빈 스냅샷이 기억해 둔 데이터를 지우거나 "일정 없음"으로 확정하지 않게.
  useEffect(() => {
    const grid = getCalendarDays(viewYear, viewMonth);
    const from = toIso(grid[0].date), to = toIso(grid[grid.length - 1].date);
    const key = `${from}_${to}`;
    const col = collection(db, 'workSchedules');
    const merge = (snap, lo, hi) => {
      const next = { ...wsCache.map };
      if (!snap.metadata.fromCache) {
        for (const k of Object.keys(next)) if (lo == null || (k >= lo && k <= hi)) delete next[k];
        snap.docs.forEach(d => { next[d.data().date] = d.data().type; });
      } else {
        snap.docChanges().forEach(ch => {
          const v = ch.doc.data();
          if (ch.type === 'removed') delete next[v.date]; else next[v.date] = v.type;
        });
      }
      wsCache.map = next;
      setSchedules(next);
      if (!snap.metadata.fromCache) { wsCache.confirmed.add(key); setDoneKey(key); }
    };
    const apply = (snap) => merge(snap, from, to);
    // includeMetadataChanges: 오프라인에서 먼저 온 캐시발 스냅샷과 서버 결과가 같으면(예: 둘 다 0건) 기본 설정에선
    // 서버 확인 스냅샷이 오지 않아 "불러오는 중"이 영원히 남는다 — fromCache true→false 전환도 받게 한다.
    const META = { includeMetadataChanges: true };
    let unsub = () => {}, dead = false;
    unsub = onSnapshot(
      query(col, where('coupleId', '==', COUPLE_ID), where('date', '>=', from), where('date', '<=', to)),
      META,
      apply,
      (err) => {
        if (dead) return;
        if (err?.code === 'failed-precondition') {
          console.warn('workSchedules 복합 인덱스 미배포 — 전체 구독으로 대체:', err.message);
          unsub = onSnapshot(query(col, where('coupleId', '==', COUPLE_ID)), META, (snap) => merge(snap, null, null), (e2) => console.error('WorkScheduleCalendar 구독 실패:', e2));
        } else console.error('WorkScheduleCalendar 구독 실패:', err);
      },
    );
    return () => { dead = true; unsub(); };
  }, [viewYear, viewMonth]);

  const navigate = (dir) => {
    setSlideDir(dir);
    let y = viewYear, m = viewMonth + dir;
    if (m < 0)  { m = 11; y--; }
    if (m > 11) { m = 0;  y++; }
    setViewYear(y); setViewMonth(m);
    vibrate(8);
  };

  const onTouchStart = (e) => { touchX.current = e.touches[0].clientX; };
  const onTouchEnd   = (e) => {
    if (touchX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchX.current;
    if (Math.abs(dx) > 44) navigate(dx > 0 ? -1 : 1);
    touchX.current = null;
  };

  const handleDateClick = (d) => {
    if (isMultiSelect) {
      const iso = toIso(d);
      setMultiDates(prev =>
        prev.includes(iso) ? prev.filter(i => i !== iso) : [...prev, iso]
      );
    } else {
      setSelectedDate(d);
      setDrawerOpen(true);
    }
  };

  const toggleMultiSelect = () => {
    setIsMultiSelect(v => !v);
    setMultiDates([]);
  };

  const handleScheduleSelect = async (type) => {
    const targets = isMultiSelect ? multiDates : (selectedDate ? [toIso(selectedDate)] : []);
    if (targets.length === 0) return;

    await Promise.all(targets.map(iso => {
      const docId = `${COUPLE_ID}_${iso}`;
      if (type === null) return deleteDoc(doc(db, 'workSchedules', docId));
      return setDoc(doc(db, 'workSchedules', docId), { date: iso, type, coupleId: COUPLE_ID });
    }));

    if (type !== null && currentUser) {
      const s = SCHEDULE_MAP[type];
      const dateLabel = targets.length === 1
        ? targets[0]
        : `${targets.length}개 날짜`;
      await addDoc(collection(db, 'notifications'), {
        writer: currentUser,
        type: 'schedule',
        content: `${currentUser}가 근무 스케줄을 등록했어요! ${s.emoji} ${s.label} (${s.time}) · ${dateLabel}`,
        createdAt: serverTimestamp(),
        isRead: false,
      });
    }

    setMultiDates([]);
    setIsMultiSelect(false);
    setDrawerOpen(false);
  };

  const days = getCalendarDays(viewYear, viewMonth);
  const rangeKey = `${toIso(days[0].date)}_${toIso(days[days.length - 1].date)}`;
  const confirmed = doneKey === rangeKey || wsCache.confirmed.has(rangeKey);   // 서버가 이 달 범위를 확인해 줬는지

  // 이번 달 집계
  const amp = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}`;
  const monthEntries = Object.entries(schedules).filter(([k]) => k.startsWith(amp));
  const counts = SCHEDULE_TYPES.reduce((acc, s) => {
    acc[s.type] = monthEntries.filter(([, v]) => v === s.type).length;
    return acc;
  }, {});

  const currentSchedule = !isMultiSelect && selectedDate ? schedules[toIso(selectedDate)] : null;

  const ICON_BTN_SX = (active, activeColor) => ({
    width: TOUCH_MIN, height: TOUCH_MIN, borderRadius: '50%',
    ...(active
      ? {
          background: `linear-gradient(150deg, ${activeColor}, ${activeColor})`,
          color: '#fff',
          boxShadow: `0 4px 14px ${alpha(activeColor, '55')}, inset 0 1px 1px rgba(255,255,255,.4)`,
        }
      : { ...glassSmallSx(), color: C.textSecondary }
    ),
    '&:active': { transform: 'scale(0.88)' },
    transition: 'transform .15s ease, box-shadow .15s ease',
  });

  return (
    <Box
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      sx={{ userSelect: 'none', WebkitUserSelect: 'none', touchAction: 'pan-y' }}
    >
      {/* ── 제목 + 다중선택 버튼 */}
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1 }}>
        <Box>
          <Typography sx={{ fontFamily: "'Jua',sans-serif", fontSize: '0.92rem', color: C.textPrimary }}>
            🏥 근무 스케줄
          </Typography>
          <Stack direction="row" gap={0.5} flexWrap="wrap" sx={{ mt: 0.3 }}>
            {SCHEDULE_TYPES.map(s => counts[s.type] > 0 && (
              <Box key={s.type} sx={{ px: '5px', py: '1.5px', borderRadius: '999px', bgcolor: alpha(s.color, '18') }}>
                <Typography sx={{ fontSize: '0.72rem', color: s.color, fontWeight: 700, fontFamily: "'Noto Sans KR',sans-serif" }}>
                  {s.emoji} {counts[s.type]}
                </Typography>
              </Box>
            ))}
            {/* 서버 확인 전 = 불러오는 중(기억해 둔 데이터가 있으면 그걸 먼저 보여줌) / 확인 후 0건 = 진짜 없음 */}
            {!confirmed ? (
              <Stack direction="row" alignItems="center" gap={0.5} role="status" aria-live="polite" sx={{ py: '1.5px' }}>
                <CircularProgress size={10} thickness={6} sx={{ color: C.textFaint }} />
                <Typography sx={{ fontSize: '0.72rem', color: C.textFaint, fontFamily: "'Noto Sans KR',sans-serif" }}>
                  불러오는 중…
                </Typography>
              </Stack>
            ) : monthEntries.length === 0 && (
              <Typography sx={{ fontSize: '0.72rem', color: C.textFaint, fontFamily: "'Noto Sans KR',sans-serif", py: '1.5px' }}>
                이번 달 등록된 근무 없음
              </Typography>
            )}
          </Stack>
        </Box>
      </Stack>

      {/* ── 다중선택 확정 버튼 */}
      {isMultiSelect && (
        <Button
          fullWidth
          variant="contained"
          startIcon={<AddTaskIcon />}
          disabled={multiDates.length === 0}
          onClick={() => setDrawerOpen(true)}
          sx={{
            mb: 1.5, minHeight: TOUCH_MIN, borderRadius: 3,
            fontFamily: "'Jua',sans-serif",
            background: `linear-gradient(150deg, ${C.person.jisu.from}, ${C.accent})`,
            boxShadow: `0 8px 22px ${alpha(C.accent, '40')}, inset 0 1px 1px rgba(255,255,255,.4)`,
            '&:active': { transform: 'scale(0.96)' },
            '&.Mui-disabled': { bgcolor: alpha(C.accent, '55'), color: 'white' },
          }}
        >
          {multiDates.length > 0 ? `${multiDates.length}개 날짜에 스케줄 적용` : '날짜를 선택하세요'}
        </Button>
      )}

      {/* ── 월 헤더: CustomCalendar와 같은 [다중선택] [prev/title/next] [전환] 한 줄 — 뒤집어도 전환 버튼 자리가 같다. 44pt 터치 타겟 */}
      <Box sx={{ display: 'grid', gridTemplateColumns: `${TOUCH_MIN}px 1fr ${TOUCH_MIN}px`, alignItems: 'center', mb: 1.5 }}>
      <Box sx={{ display: 'flex' }}>
        <IconButton onClick={toggleMultiSelect} aria-label="여러 날짜 선택" aria-pressed={isMultiSelect} sx={ICON_BTN_SX(isMultiSelect, C.accent)}>
          <DateRangeIcon sx={{ fontSize: '1.1rem' }} />
        </IconButton>
      </Box>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1 }}>
        <IconButton onClick={() => navigate(-1)} sx={{ width: TOUCH_MIN, height: TOUCH_MIN, color: C.textSecondary, ...glassSmallSx(), '&:active': { transform: 'scale(0.86)' } }}>
          <ChevronLeftIcon sx={{ fontSize: '1.05rem' }} />
        </IconButton>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${viewYear}-${viewMonth}`}
            initial={{ y: slideDir * 8, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -slideDir * 8, opacity: 0 }}
            transition={{ duration: 0.17 }}
            style={{ textAlign: 'center', minWidth: 108 }}
          >
            <Typography sx={{ fontFamily: "'Jua',sans-serif", fontSize: F.monthTitle, color: C.textPrimary, lineHeight: 1 }}>
              {viewYear}년 {viewMonth + 1}월
            </Typography>
          </motion.div>
        </AnimatePresence>
        <IconButton onClick={() => navigate(1)} sx={{ width: TOUCH_MIN, height: TOUCH_MIN, color: C.textSecondary, ...glassSmallSx(), '&:active': { transform: 'scale(0.86)' } }}>
          <ChevronRightIcon sx={{ fontSize: '1.05rem' }} />
        </IconButton>
      </Box>
      <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
        <IconButton onClick={onFlip} aria-label="일상 캘린더로 전환" sx={ICON_BTN_SX(true, '#16A34A')}>
          <SwapHorizIcon sx={{ fontSize: '1.1rem' }} />
        </IconButton>
      </Box>
      </Box>

      {/* ── 요일 헤더 */}
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', mb: '1px' }}>
        {WEEKDAYS.map((w, i) => (
          <Typography key={w} sx={{
            textAlign: 'center', fontSize: F.weekday, fontWeight: 700,
            fontFamily: "'Noto Sans KR',sans-serif",
            color: i === 0 ? alpha(C.holiday, 'aa') : C.textFaint,
            py: '4px',
          }}>
            {w}
          </Typography>
        ))}
      </Box>

      {/* ── 날짜 그리드: 선 없이 여백+그림자로만 구조를 만든다(부모 글래스 패널 위에 바로 얹힘) */}
      <Box sx={{ position: 'relative', height: 372, overflow: 'hidden' }}>
        <AnimatePresence initial={false}>
          <motion.div
            key={`${viewYear}-${viewMonth}`}
            initial={{ x: slideDir * 32, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -slideDir * 32, opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.25, 0.1, 0.25, 1] }}
            style={{
              position: 'absolute', top: 0, left: 0, right: 0,
              display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)',
              gap: '2px',
              willChange: 'transform, opacity',
            }}
          >
            {days.map(({ date: d, current }) => (
              <ScheduleDayCell
                key={`${toIso(d)}-${current}`}
                d={d} current={current}
                today={today}
                schedule={current ? schedules[toIso(d)] : undefined}
                isMultiSelected={isMultiSelect && multiDates.includes(toIso(d))}
                onDateClick={handleDateClick}
              />
            ))}
          </motion.div>
        </AnimatePresence>
      </Box>

      {/* ── 범례: 작은 반복 요소라 backdrop-filter 없이 유리풍만 */}
      <Box sx={{ display: 'flex', flexWrap: 'nowrap', gap: '6px', justifyContent: 'center', mt: 1.5, overflow: 'hidden' }}>
        {SCHEDULE_TYPES.map(s => (
          <Box key={s.type} sx={{
            display: 'flex', alignItems: 'center', gap: '4px',
            px: '8px', py: '4px', borderRadius: '999px',
            ...glassSmallSx(),
            flexShrink: 0,
          }}>
            <Box sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: s.color, boxShadow: `0 0 4px ${alpha(s.color, '99')}`, flexShrink: 0 }} />
            <Typography sx={{ fontSize: F.label, color: C.textSecondary, fontFamily: "'Noto Sans KR',sans-serif" }}>
              {s.emoji} <b>{s.label}</b> {s.time}
            </Typography>
          </Box>
        ))}
      </Box>

      {/* ── 스케줄 선택 Drawer — 유리 바텀시트 톤 (CoupleCalendar 카드 1장 + 이 시트 1장 = 최대 2장, 예산 내) */}
      <Drawer
        anchor="bottom"
        open={drawerOpen}
        onClose={() => { setDrawerOpen(false); }}
        PaperProps={{
          sx: {
            borderRadius: '24px 24px 0 0',
            background: glass.sheetBackground,
            backdropFilter: glass.sheetBlur,
            WebkitBackdropFilter: glass.sheetBlur,
            boxShadow: glass.sheetShadow,
            display: 'flex', flexDirection: 'column',
            overflow: 'hidden',
          },
        }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'center', pt: 1.4, pb: 0.5, flexShrink: 0 }}>
          <Box sx={{ width: 36, height: 4, borderRadius: 2, bgcolor: alpha(C.accent, '33') }} />
        </Box>

        <Box sx={{ px: 2.5, pt: 0.5, pb: 1, borderBottom: `1px solid ${C.border}`, flexShrink: 0 }}>
          <Typography sx={{ fontFamily: "'Jua',sans-serif", fontSize: '1rem', color: C.textPrimary }}>
            {isMultiSelect
              ? `🏥 ${multiDates.length}개 날짜 스케줄 설정`
              : `🏥 ${selectedDate?.toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' })} 스케줄 설정`
            }
          </Typography>
          {!isMultiSelect && currentSchedule && (
            <Typography sx={{ fontSize: '0.72rem', color: C.textFaint, mt: 0.2, fontFamily: "'Noto Sans KR',sans-serif" }}>
              현재: {SCHEDULE_MAP[currentSchedule]?.emoji} {currentSchedule} ({SCHEDULE_MAP[currentSchedule]?.time})
            </Typography>
          )}
          {isMultiSelect && (
            <Typography sx={{ fontSize: '0.72rem', color: C.textFaint, mt: 0.2, fontFamily: "'Noto Sans KR',sans-serif" }}>
              선택한 날짜 전체에 같은 스케줄이 적용돼요
            </Typography>
          )}
        </Box>

        <Box sx={{ px: 2, pt: 2, pb: 1 }}>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 1 }}>
            {SCHEDULE_TYPES.map(s => {
              const active = !isMultiSelect && currentSchedule === s.type;
              return (
                <Box
                  key={s.type}
                  onClick={() => handleScheduleSelect(s.type)}
                  sx={{
                    borderRadius: 3, py: 1.5, px: 0.5, minHeight: TOUCH_MIN,
                    bgcolor: active ? s.color : s.bg,
                    border: `2px solid ${active ? s.color : alpha(s.color, '44')}`,
                    textAlign: 'center', cursor: 'pointer',
                    boxShadow: active ? `0 4px 14px ${alpha(s.color, '44')}` : 'none',
                    transition: 'background-color 0.15s, border-color 0.15s, box-shadow 0.15s, transform 0.15s, opacity 0.15s',
                    '&:active': { transform: 'scale(0.95)', opacity: 0.8 },
                    WebkitTapHighlightColor: 'transparent',
                  }}
                >
                  <Typography sx={{ fontSize: '1.3rem', lineHeight: 1, mb: 0.4 }}>{s.emoji}</Typography>
                  <Typography sx={{
                    fontFamily: "'Jua',sans-serif", fontSize: '0.92rem', lineHeight: 1,
                    color: active ? 'white' : s.color,
                  }}>
                    {s.label}
                  </Typography>
                  <Typography sx={{
                    fontSize: '0.55rem', mt: 0.3,
                    color: active ? 'rgba(255,255,255,0.8)' : alpha(s.color, '99'),
                    fontFamily: "'Noto Sans KR',sans-serif",
                  }}>
                    {s.time}
                  </Typography>
                </Box>
              );
            })}
          </Box>

          {((!isMultiSelect && currentSchedule) || (isMultiSelect && multiDates.length > 0)) && (
            <Box
              onClick={() => {
                const msg = isMultiSelect
                  ? `선택한 ${multiDates.length}개 날짜의 스케줄을 삭제하시겠습니까?`
                  : '정말 삭제하시겠습니까?';
                if (window.confirm(msg)) handleScheduleSelect(null);
              }}
              sx={{
                mt: 1.5, py: 1, borderRadius: 2.5, textAlign: 'center', minHeight: TOUCH_MIN,
                border: '1.5px solid #EF444440',
                bgcolor: '#FEF2F2cc',
                cursor: 'pointer',
                transition: 'background-color 0.15s, transform 0.15s',
                '&:active': { bgcolor: '#FEE2E2', transform: 'scale(0.97)' },
                WebkitTapHighlightColor: 'transparent',
              }}
            >
              <Typography sx={{ fontSize: '0.76rem', fontWeight: 700, color: '#EF4444', fontFamily: "'Noto Sans KR',sans-serif" }}>
                🗑️ {isMultiSelect ? `${multiDates.length}개 날짜 스케줄 삭제` : '스케줄 삭제'}
              </Typography>
            </Box>
          )}
        </Box>
        <Box sx={{ height: 16 }} />
      </Drawer>
    </Box>
  );
}
