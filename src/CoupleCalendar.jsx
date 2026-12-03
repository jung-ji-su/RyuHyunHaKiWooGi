import { useState, useEffect, useMemo, useRef } from "react";
import { db } from "./firebase";
import {
  collection, addDoc, query, onSnapshot,
  serverTimestamp, deleteDoc, doc, updateDoc, orderBy, limit
} from "firebase/firestore";
import confetti from "canvas-confetti";
import { motion, AnimatePresence } from "framer-motion";

import ScheduleDetailDialog from "./ScheduleDetailDialog";
import DayPanel             from "./DayPanel";
import AiReport             from "./AiReport";
import CustomCalendar       from "./CustomCalendar";
import WorkScheduleCalendar from "./WorkScheduleCalendar";
import MemoryViewer         from "./components/MemoryViewer";
import { useMemoryPhotos }  from "./hooks/useMemoryPhotos";

import { Box, Typography, Button, Stack, Paper, IconButton, Fab } from "@mui/material";
import AddTaskIcon          from "@mui/icons-material/AddTask";
import AddIcon               from "@mui/icons-material/Add";
import SwapHorizIcon        from "@mui/icons-material/SwapHoriz";
import DateRangeIcon        from "@mui/icons-material/DateRange";
import EventIcon            from "@mui/icons-material/Event";
import FavoriteIcon         from "@mui/icons-material/Favorite";
import BarChartIcon         from "@mui/icons-material/BarChart";

import { createBuriPang, vibrate } from "./touchEffects";
import {
  calendarColor as C, calendarRadius, calendarFont as F, TOUCH_MIN,
  glassPanelSx, glassBorderSx, glassSmallSx,
} from "./lib/calendarTokens";
import { alpha, B } from "./lib/constants";
import { toIso } from "./lib/date";

// 리퀴드 글래스 카드 — CoupleCalendar 앞/뒷면(근무 스케줄) 공용, 화면당 backdrop-filter 패널은 이거 하나뿐.
const CARD_SX = {
  ...glassPanelSx(calendarRadius.xl),
  p: '16px 12px 16px', boxSizing: 'border-box',
  '&::before': glassBorderSx(),
};

// 캘린더에서는 온도(평균 온도) 표시를 하지 않는다(2026-12-03 사용자 요청) — 온도계 메뉴는 그대로.
function getRecapMessage(syncRate, scheduleCount) {
  if (syncRate >= 80) return `💑 싱크율 ${syncRate}%! 완벽한 한 달이에요 🎉`;
  if (scheduleCount >= 10) return `📅 ${scheduleCount}개 일정! 알차게 보내고 있어요`;
  if (syncRate >= 50) return `💜 함께 기록한 날이 ${syncRate}%예요`;
  if (scheduleCount > 0) return `📅 이번 달 일정 ${scheduleCount}개 — 차곡차곡 채워가요`;
  return '✨ 이번 달도 함께 채워가요!';
}

// showFab: 이 컴포넌트를 독립된 일정 전용 화면에 띄울 때만 true로 넘겨 FAB을 노출한다.
// 기본값 false — 홈 SectionCard처럼 다른 콘텐츠(리포트 라인 등)와 같은 카드 안에서 쓰일 때
// FAB이 그 콘텐츠를 가리는 문제가 있었다. 현재 이 컴포넌트의 호출부는 HomePage 한 곳뿐이라
// 실질적으로 FAB은 당분간 어디에도 노출되지 않는다(추후 독립 일정 페이지가 생기면 그쪽에서 true로 켠다).
const CoupleCalendar = ({ currentUser, showFab = false }) => {
  const [date,          setDate]         = useState(new Date());
  const [activeMonth,   setActiveMonth]  = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [schedules,     setSchedules]    = useState([]);
  const [temperatures,  setTemperatures] = useState([]);
  const [diaries,       setDiaries]      = useState([]);
  const [capsules,      setCapsules]     = useState([]);
  const [isMultiSelect, setIsMultiSelect] = useState(false);
  const [selectedDates, setSelectedDates] = useState([]);
  const [dayPanelOpen,  setDayPanelOpen] = useState(false);
  const [scheduleOpen,  setScheduleOpen] = useState(false);
  const [reportOpen,    setReportOpen]   = useState(false);
  const [memoryView,    setMemoryView]   = useState(null);   // { iso, origin:{x,y} } — 추억 사진 뷰어

  const [showSchedule, setShowSchedule] = useState(false);
  const flipDirRef = useRef(1);

  const [newPlan,      setNewPlan]      = useState('');
  const [category,     setCategory]     = useState('데이트');
  const [isImportant,  setIsImportant]  = useState(false);
  const [memo,         setMemo]         = useState('');
  const [location,     setLocation]     = useState('');
  const [participants, setParticipants] = useState('둘다');
  const [editTarget,   setEditTarget]   = useState(null);

  const resetForm = () => {
    setNewPlan(''); setCategory('데이트'); setIsImportant(false);
    setMemo('');
    setLocation(''); setParticipants('둘다'); setEditTarget(null);
  };

  useEffect(() => {
    const onErr = (label) => (err) => console.error(`CoupleCalendar ${label} 구독 실패:`, err);
    const u1 = onSnapshot(query(collection(db, 'schedules'),    orderBy('createdAt', 'desc'),  limit(500)), s => setSchedules(s.docs.map(d => ({ id: d.id, ...d.data() }))), onErr('schedules'));
    const u2 = onSnapshot(query(collection(db, 'temperatures'), orderBy('date', 'desc'),       limit(400)), s => setTemperatures(s.docs.map(d => ({ id: d.id, ...d.data() }))), onErr('temperatures'));
    const u3 = onSnapshot(query(collection(db, 'timeCapsules'), orderBy('createdAt', 'desc'), limit(100)), s => setCapsules(s.docs.map(d => ({ id: d.id, ...d.data() }))), onErr('timeCapsules'));
    const u4 = onSnapshot(query(collection(db, 'diaries'),      orderBy('createdAt', 'desc'), limit(200)), s => setDiaries(s.docs.map(d => ({ id: d.id, ...d.data() }))), onErr('diaries'));
    return () => { u1(); u2(); u3(); u4(); };
  }, []);

  useEffect(() => {
    if (scheduleOpen && !isMultiSelect && date instanceof Date) {
      const hasImportant = schedules.some(s => s.date === date.toDateString() && s.isImportant);
      if (hasImportant) confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 }, colors: [B.pants, B.skin, '#ffffff'] });
    }
  }, [scheduleOpen, date, schedules, isMultiSelect]);

  // 추억 하트: 사진이 있는 날 메타(이미지는 뷰어가 탭할 때 로드)
  const memories = useMemoryPhotos(diaries, activeMonth);
  const openMemories = (iso, origin) => setMemoryView({ iso, origin });
  const memLabel = (iso) => { const [y, m, d] = iso.split('-').map(Number); return `${y}년 ${m}월 ${d}일`; };

  const handleDateClick = (clickedDate) => {
    const dateStr = clickedDate.toDateString();
    if (isMultiSelect) {
      setSelectedDates(prev =>
        prev.includes(dateStr) ? prev.filter(d => d !== dateStr) : [...prev, dateStr]
      );
    } else {
      setDate(clickedDate);
      resetForm();
      setDayPanelOpen(true);
    }
  };

  const handleAdd = async () => {
    if (!newPlan.trim()) return;
    const targets = isMultiSelect ? selectedDates : [date.toDateString()];
    try {
      await Promise.all(targets.map(dateStr =>
        addDoc(collection(db, 'schedules'), {
          title: newPlan, category, isImportant,
          memo, location, participants,
          date: dateStr, dateIso: toIso(new Date(dateStr)), // [수정] date는 toDateString이라 정렬 불가 — ISO 정렬용 필드 병행 저장
          createdAt: serverTimestamp(), writer: currentUser,
        })
      ));
      await addDoc(collection(db, 'notifications'), {
        writer: currentUser, type: 'schedule',
        count: targets.length,
        content: targets.length === 1
          ? `${currentUser}가 ${new Date(targets[0]).getMonth()+1}월 ${new Date(targets[0]).getDate()}일 일정을 등록했어요! 📅`
          : `${currentUser}가 ${new Date(targets[0]).getMonth()+1}월 ${new Date(targets[0]).getDate()}일 외 ${targets.length-1}개 일정을 등록했어요! 📅`,
        createdAt: serverTimestamp(), isRead: false,
      });
      resetForm();
      setIsMultiSelect(false);
      setSelectedDates([]);
      setScheduleOpen(false);
    } catch (e) { console.error(e); }
  };

  const handleEdit = async () => {
    if (!editTarget || !newPlan.trim()) return;
    try {
      await updateDoc(doc(db, 'schedules', editTarget), {
        title: newPlan, category, isImportant,
        memo, location, participants,
      });
      resetForm();
    } catch (e) { console.error(e); }
  };

  const handleStartEdit = (s) => {
    setEditTarget(s.id);
    setNewPlan(s.title || ''); setCategory(s.category || '데이트');
    setIsImportant(s.isImportant || false); setMemo(s.memo || '');
    setLocation(s.location || ''); setParticipants(s.participants || '둘다');
  };

  const handleDelete = async (id) => {
    if (window.confirm('정말 삭제하시겠습니까?')) {
      await deleteDoc(doc(db, 'schedules', id));
      if (editTarget === id) resetForm();
    }
  };

  const handleFlip = () => {
    flipDirRef.current = showSchedule ? -1 : 1;
    setShowSchedule(v => !v);
    setIsMultiSelect(false);
    setSelectedDates([]);
  };

  const handleMultiToggle = () => {
    setIsMultiSelect(v => !v);
    setSelectedDates([]);
  };

  const handleFabAdd = () => {
    vibrate(15);
    resetForm();
    setScheduleOpen(true);
  };

  const { monthSchedules, syncRate } = useMemo(() => {
    const ay  = activeMonth.getFullYear();
    const am  = activeMonth.getMonth();
    const now = new Date();
    const isCurrMonth  = ay === now.getFullYear() && am === now.getMonth();
    const daysInPeriod = isCurrMonth ? now.getDate() : new Date(ay, am+1, 0).getDate();

    const mSchedules = schedules.filter(s => { const sd = new Date(s.date); return sd.getFullYear() === ay && sd.getMonth() === am; });

    let syncDays = 0;
    for (let day = 1; day <= daysInPeriod; day++) {
      const iso = `${ay}-${String(am+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
      const hj = temperatures.some(t => t.date === iso && t.author === '지수' && !t.isPenalty);
      const hh = temperatures.some(t => t.date === iso && t.author === '현하' && !t.isPenalty);
      if (hj && hh) syncDays++;
    }
    const rate = daysInPeriod > 0 ? Math.round((syncDays / daysInPeriod) * 100) : 0;

    return { monthSchedules: mSchedules, syncRate: rate };
  }, [activeMonth, schedules, temperatures]);

  const selectedDateSchedules = useMemo(() => schedules
    .filter(s => s.date === (date instanceof Date ? date.toDateString() : date)),
    [schedules, date]);

  const flipVariants = {
    initial: (dir) => ({ rotateY: dir * 90, opacity: 0 }),
    animate: { rotateY: 0, opacity: 1 },
    exit:    (dir) => ({ rotateY: dir * -90, opacity: 0 }),
  };

  // 아이콘 버튼: 비활성=작은 유리(backdrop-filter 없음), 활성=입체 그라데이션 채움 + 눌림 반응
  const ICON_BTN_SX = (active) => ({
    width: TOUCH_MIN, height: TOUCH_MIN, borderRadius: '50%',
    ...(active
      ? {
          background: `linear-gradient(150deg, ${C.person.jisu.from}, ${C.person.jisu.to})`,
          color: C.onAccent,
          boxShadow: `0 4px 14px ${alpha(C.accent, '55')}, inset 0 1px 1px rgba(255,255,255,.4), inset 0 -2px 3px rgba(0,0,0,.15)`,
        }
      : { ...glassSmallSx(), color: C.textSecondary }
    ),
    '&:active': { transform: 'scale(0.88)' },
    transition: 'transform .15s ease, box-shadow .15s ease',
  });

  return (
    <Box sx={{ position: 'relative' }}>
    <Box sx={{ perspective: '1200px' }}>
      <AnimatePresence mode="wait" initial={false} custom={flipDirRef.current}>
        {!showSchedule ? (
          <motion.div
            key="couple"
            custom={flipDirRef.current}
            variants={flipVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={{ duration: 0.32, ease: [0.77, 0, 0.175, 1] }} // --ease-in-out(animate 스킬 토큰) — 내장 easeInOut은 UI에 쓰기엔 약함
            style={{ transformOrigin: 'center center', willChange: 'transform, opacity' }}
          >
            <Paper elevation={0} sx={CARD_SX}>

              {/* 다중선택 확정 버튼 */}
              {isMultiSelect && (
                <Button fullWidth variant="contained"
                  startIcon={<AddTaskIcon />}
                  disabled={selectedDates.length === 0}
                  onClick={() => setScheduleOpen(true)}
                  onPointerDown={e => createBuriPang(e)}
                  sx={{
                    mb: 1.5, minHeight: TOUCH_MIN, borderRadius: 3, fontFamily: "'Jua',sans-serif",
                    background: `linear-gradient(150deg, ${C.person.hyunha.from}, ${C.accent})`,
                    boxShadow: `0 8px 22px ${alpha(C.accent, '40')}, inset 0 1px 1px rgba(255,255,255,.4)`,
                    '&:hover': { background: `linear-gradient(150deg, ${C.person.hyunha.from}, ${C.accent})` },
                    '&:active': { transform: 'scale(0.96)', boxShadow: `0 3px 8px ${alpha(C.accent, '35')}, inset 0 3px 8px rgba(0,0,0,.2)` },
                    '&.Mui-disabled': { bgcolor: alpha(C.accent, '55'), color: 'white' },
                  }}>
                  {selectedDates.length > 0 ? `${selectedDates.length}개 날짜에 일정 추가` : '날짜를 선택하세요'}
                </Button>
              )}

              {/* 커스텀 캘린더 */}
              <CustomCalendar
                selectedDate={date}
                selectedDates={selectedDates}
                schedules={schedules}
                temperatures={temperatures}
                capsules={capsules}
                multiSelectMode={isMultiSelect}
                onDateClick={handleDateClick}
                onMonthChange={setActiveMonth}
                memories={memories.counts}
                onMemoryOpen={isMultiSelect ? null : openMemories}
                leading={(
                  <IconButton onClick={handleMultiToggle} aria-label="여러 날짜 선택" aria-pressed={isMultiSelect} sx={ICON_BTN_SX(isMultiSelect)}>
                    <DateRangeIcon sx={{ fontSize: '1.1rem' }} />
                  </IconButton>
                )}
                trailing={(
                  <IconButton onClick={handleFlip} aria-label="근무 캘린더로 전환" sx={ICON_BTN_SX(true)}>
                    <SwapHorizIcon sx={{ fontSize: '1.1rem' }} />
                  </IconButton>
                )}
              />

              {/* 월간 인사이트 카드 — 색은 카테고리 구분에만 쓰므로 여기는 중성 톤, 작은 반복요소라 backdrop-filter 없이 유리풍만 */}
              <Stack direction="row" gap={1} sx={{ mt: 1.5 }}>
                {[
                  { Icon: EventIcon,            value: monthSchedules.length,               label: '이번달 일정' },
                  { Icon: FavoriteIcon,         value: `${syncRate}%`,                        label: '커플 싱크' },
                ].map((item) => (
                  <Box key={item.label} sx={{
                    flex: 1,
                    ...glassSmallSx(),
                    borderRadius: `${calendarRadius.md}px`, p: '10px 6px',
                    textAlign: 'center',
                  }}>
                    <item.Icon sx={{ fontSize: '1.05rem', color: C.textSecondary, mb: 0.3 }} />
                    <Typography sx={{
                      fontFamily: "'Jua',sans-serif", fontSize: '1.02rem', lineHeight: 1,
                      color: C.textPrimary,
                    }}>
                      {item.value}
                    </Typography>
                    <Typography sx={{ fontSize: F.micro, color: C.textFaint, fontFamily: "'Noto Sans KR',sans-serif", mt: 0.3 }}>
                      {item.label}
                    </Typography>
                  </Box>
                ))}
              </Stack>

              {/* 리포트 라인 */}
              <Box sx={{ mt: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Typography sx={{ fontSize: '0.72rem', color: C.textSecondary, fontFamily: "'Noto Sans KR',sans-serif", flex: 1 }}>
                  {getRecapMessage(syncRate, monthSchedules.length)}
                </Typography>
                <Button size="small" startIcon={<BarChartIcon sx={{ fontSize: '0.85rem' }} />} onClick={() => setReportOpen(true)}
                  sx={{
                    fontSize: '0.72rem', color: C.accent, fontFamily: "'Noto Sans KR',sans-serif",
                    px: 1, minWidth: TOUCH_MIN, minHeight: TOUCH_MIN, borderRadius: 2, flexShrink: 0,
                    '&:hover': { bgcolor: C.accentSoft },
                  }}>
                  리포트
                </Button>
              </Box>
            </Paper>
          </motion.div>
        ) : (
          <motion.div
            key="schedule"
            custom={flipDirRef.current}
            variants={flipVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={{ duration: 0.32, ease: [0.77, 0, 0.175, 1] }} // --ease-in-out(animate 스킬 토큰) — 내장 easeInOut은 UI에 쓰기엔 약함
            style={{ transformOrigin: 'center center', willChange: 'transform, opacity' }}
          >
            <Paper elevation={0} sx={CARD_SX}>
              <WorkScheduleCalendar onFlip={handleFlip} />
            </Paper>
          </motion.div>
        )}
      </AnimatePresence>
    </Box>

      {/* FAB — 일정 캘린더 화면(앞면)에만, 다중선택 중엔 숨김(전용 CTA가 이미 있음).
          카드 안에 절대위치로 scoped — fixed로 뷰포트에 고정하면 홈의 다른 섹션까지 따라다니게 되므로
          이 카드 하단 경계에만 살짝 걸치도록 배치(뒤이은 섹션과의 16px 간격 안에서만 겹침) */}
      {showFab && !showSchedule && !isMultiSelect && (
        <Fab
          aria-label="일정 추가"
          onClick={handleFabAdd}
          sx={{
            position: 'absolute', right: 10, bottom: -14, zIndex: 5,
            width: 52, height: 52, minHeight: 52,
            background: `linear-gradient(150deg, ${C.person.hyunha.from}, ${C.person.jisu.to})`,
            color: '#fff',
            boxShadow: `0 10px 24px ${alpha(C.accent, '45')}, 0 3px 8px ${alpha(C.person.hyunha.to, '35')}, inset 0 1px 2px rgba(255,255,255,.5), inset 0 -2px 4px rgba(0,0,0,.15)`,
            '&:hover': { background: `linear-gradient(150deg, ${C.person.hyunha.from}, ${C.person.jisu.to})` },
            '&:active': { transform: 'scale(0.9) translateY(2px)' },
            transition: 'transform .15s cubic-bezier(.34,1.56,.64,1), box-shadow .15s ease',
          }}
        >
          <AddIcon sx={{ fontSize: '1.6rem' }} />
        </Fab>
      )}

      {/* 모달들 */}
      <DayPanel
        open={dayPanelOpen}
        onClose={() => setDayPanelOpen(false)}
        date={date}
        schedules={selectedDateSchedules}
        temperatures={temperatures}
        diaries={diaries}
        capsules={capsules}
        currentUser={currentUser}
        onAddSchedule={() => setScheduleOpen(true)}
        memoryCount={date instanceof Date ? (memories.counts[toIso(date)] ?? 0) : 0}
        onOpenMemories={() => {
          // 패널이 내려간 뒤 화면 아래쪽(패널 자리)에서 튀어나온다
          const iso = toIso(date);
          setDayPanelOpen(false);
          setTimeout(() => openMemories(iso, { x: window.innerWidth / 2, y: window.innerHeight - 120 }), 260);
        }}
      />
      <MemoryViewer
        open={!!memoryView}
        items={memoryView ? (memories.byDate[memoryView.iso] ?? []) : []}
        origin={memoryView?.origin}
        dateLabel={memoryView ? memLabel(memoryView.iso) : ''}
        onClose={() => setMemoryView(null)}
      />
      <AiReport
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        temperatures={temperatures}
        diaries={diaries}
        schedules={schedules}
      />
      <ScheduleDetailDialog
        open={scheduleOpen}
        onClose={() => { resetForm(); setScheduleOpen(false); }}
        date={isMultiSelect ? `콕! 집은 ${selectedDates.length}일` : (date instanceof Date ? date.toLocaleDateString('ko-KR') : date)}
        selectedSchedules={isMultiSelect ? [] : selectedDateSchedules}
        newPlan={newPlan}           setNewPlan={setNewPlan}
        category={category}         setCategory={setCategory}
        isImportant={isImportant}   setIsImportant={setIsImportant}
        memo={memo}                 setMemo={setMemo}
        location={location}         setLocation={setLocation}
        participants={participants}  setParticipants={setParticipants}
        editTarget={editTarget}
        onAdd={handleAdd}
        onEdit={handleEdit}
        onStartEdit={handleStartEdit}
        onCancelEdit={resetForm}
        onDelete={handleDelete}
      />
    </Box>
  );
};

export default CoupleCalendar;
