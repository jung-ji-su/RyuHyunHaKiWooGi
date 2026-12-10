import React, { useState, useEffect, lazy, Suspense, useContext } from 'react';
import { BrowserRouter, Routes, Route, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import {
  Box, Typography, Snackbar, Alert,
  Dialog, DialogTitle, DialogContent, DialogActions, Button,
  IconButton, Badge,
} from '@mui/material';
import NotificationsIcon from '@mui/icons-material/Notifications';
import confetti from 'canvas-confetti';

import GlobalStyle          from './components/GlobalStyle';
import AmbientGlow          from './components/AmbientGlow';
import SnowFall             from './components/SnowFall';
import ChristmasDecor       from './components/ChristmasDecor';
import PetalFall            from './components/PetalFall';
import ShakeBurst           from './components/ShakeBurst';
import ThermoLockScreen     from './components/ThermoLockScreen';
import { useThermoState, ThermoContext } from './hooks/useThermoState';
import LoginScreen          from './components/LoginScreen';
import LoadingScreen        from './components/LoadingScreen';
import SubPage              from './components/SubPage';
import BottomNav            from './components/BottomNav';
import NotificationDrawer   from './components/NotificationDrawer';
import { UserContext } from './lib/UserContext';
import { useAuth }           from './hooks/useAuth';
import { useNotifications }  from './hooks/useNotifications';
import { alpha, B } from './lib/constants';
import { cssVar } from './lib/color';
import {
  buri8, buri9,
  buriShocked, buriTired,
  buriGirl, buriFlower,
} from './lib/buriAssets';
import { createRipple, createBuriPang } from './touchEffects';
import { useFCM }        from './hooks/useFCM';
import { useColorMode }  from './hooks/useColorMode';
import { usePrices } from './hooks/usePrices';
import { reportClient }  from './lib/clientHeartbeat';
import InstallPrompt     from './components/InstallPrompt';

// ── 페이지 lazy import (코드 스플리팅) ────────────────────────────
const HomePage          = lazy(() => import('./pages/HomePage'));
const ScheduleList      = lazy(() => import('./ScheduleList'));
const CoupleCoupons     = lazy(() => import('./CoupleCoupons'));
const SecretLetter      = lazy(() => import('./SecretLetter'));
const EmotionThermometer = lazy(() => import('./EmotionThermometer'));
const DiaryList         = lazy(() => import('./DiaryList'));
const BucketList        = lazy(() => import('./Bucketlist'));
const CoupleTamagotchi  = lazy(() => import('./CoupleTamagotchi'));
const CareLayout        = lazy(() => import('./CoupleTamagotchi').then((m) => ({ default: m.CareLayout })));
const VillagePage       = lazy(() => import('./CoupleTamagotchi').then((m) => ({ default: m.VillagePage })));
const PhotoBooth        = lazy(() => import('./PhotoBooth'));
const VoiceArchive      = lazy(() => import('./VoiceArchive'));
const CoupleShorts      = lazy(() => import('./CoupleShorts'));
const AdminPage         = lazy(() => import('./pages/AdminPage'));

// ── 페이지 로딩 fallback ─────────────────────────────────────────
function PageLoader() {
  return (
    <Box sx={{
      display: 'flex', justifyContent: 'center', alignItems: 'center',
      height: '50vh', flexDirection: 'column', gap: 1,
    }}>
      <Typography sx={{
        fontFamily: "'Jua',sans-serif", color: B.pants,
        fontSize: '0.9rem', animation: 'headBob 1s ease-in-out infinite',
      }}>🐷 로딩 중...</Typography>
    </Box>
  );
}

// ── 레이아웃 (Outlet + BottomNav) ───────────────────────────────
function Layout({ colorMode, setColorMode, season, setSeason }) {
  const { logout } = useContext(UserContext);
  const location = useLocation();
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100dvh' }}>
      <Box data-app-scroll sx={{ flex: 1, overflowY: 'auto', overflowX: 'hidden', minHeight: 0 }}>
        <AnimatePresence mode="wait" initial={false}>
          {/* x 숏핸드 대신 transform 풀스트링(하드웨어 가속), enter/exit 거리를
              12px로 대칭, easing은 animate 스킬의 --ease-out 토큰 사용 */}
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, transform: 'translateX(12px)' }}
            animate={{ opacity: 1, transform: 'translateX(0px)' }}
            exit={{ opacity: 0, transform: 'translateX(-12px)' }}
            transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
          >
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </Box>
      <BottomNav logout={logout} colorMode={colorMode} setColorMode={setColorMode} season={season} setSeason={setSeason} />
    </Box>
  );
}

// ── 알림 타입 → 페이지 경로 매핑 (토스트 클릭 / iOS 딥링크) ─────
const TOAST_ROUTES = {
  diary: '/diary', comment: '/diary', like: '/diary',
  schedule: '/schedule',
  bucket: '/bucket', bucket_add: '/bucket',
  letter: '/letter', letter_reply: '/letter',
  thermo: '/thermo', hug: '/thermo', temp_diff: '/thermo',
  coupon: '/coupons', coupon_used: '/coupons',
  photo: '/photobooth', photo_done: '/photobooth',
  village_visit: '/village', hamster_visit: '/village', hamster_baby: '/village', arcade_duel: '/village?arcade=duel', kitchen_gift: '/village', voice_gift: '/village', voice_gift_open: '/hamzzigawang',
  minihome_ilchon: '/village', minihome_guest: '/village?tab=guest', minihome_reply_mine: '/village?tab=guest', minihome_reply_visit: '/village?home=visit&tab=guest', minihome_photo: '/village?tab=album', minihome_photo_visit: '/village?home=visit&tab=album',
  shorts: '/shorts',
};

// ── 알림 벨 버튼 — 다른 화면에선 우상단 고정(fixed), 홈에선 HomePage 헤더 줄 안에 인라인으로 들어간다.
// (2026-12-03) 홈에서 고정 벨이 스크롤되는 카드 모서리를 밟고 떠 있어서, 홈은 헤더 줄로 옮겼다.
function NotifBell({ unreadCount, onOpen }) {
  return (
    <Box sx={{
      // 무한 반복 대신 4회만 — 안 읽음 신호는 아래 Badge 숫자가 계속 담당하므로
      // 벨 자체는 눈에 띄게 한 번 알리고 멈춘다(계속 흔들리는 걸 막음).
      animation: unreadCount > 0 ? 'bellShake 1.2s ease-in-out 4' : 'none',
    }}>
      <IconButton
        onClick={onOpen}
        aria-label="알림"
        className="glass-btn"
        sx={{
          width: 44, height: 44,
          '&:active': { transform: 'scale(0.92)' },
        }}
      >
        <Badge
          badgeContent={unreadCount}
          color="error"
          max={99}
          sx={{ '& .MuiBadge-badge': { fontSize: '0.62rem', minWidth: 16, height: 16, p: '0 4px' } }}
        >
          <NotificationsIcon sx={{ color: B.pants, fontSize: '1.25rem' }} />
        </Badge>
      </IconButton>
    </Box>
  );
}

// ── 앱 내부 (BrowserRouter 안에서 실행) ──────────────────────────
function AppInner() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { currentUser, loading, login, logout } = useAuth();
  const { mode: colorMode, effective: effectiveColorMode, setMode: setColorMode, season, setSeason } = useColorMode(currentUser);
  const { requestPermission } = useFCM(currentUser);
  usePrices(currentUser);   // 관리자가 바꾼 상점 가격(appConfig/prices) 덮어쓰기 — 바뀌면 다시 그려진다
  const thermoState = useThermoState(currentUser);   // 온도계 체온·잠금(서버가 판정, 여기선 구독만)
  const [updateDialogOpen, setUpdateDialogOpen] = useState(false);

  const {
    allNotifications, unreadCount, markAllRead,
    toastOpen, toastData, setToastOpen,
    schedulePopupOpen, schedulePopupItem,
    setSchedulePopupOpen, handleSchedulePopupClick,
  } = useNotifications(currentUser);

  const [notifDrawerOpen, setNotifDrawerOpen] = useState(false);

  // 기기 현황 기록(30분에 한 번) — 규칙 배포 전 "새 번들 쓰는 기기" 점검용
  useEffect(() => { if (currentUser) reportClient(currentUser); }, [currentUser]);

  // 버전 업데이트 체크
  useEffect(() => {
    const check = async () => {
      try {
        const res = await fetch(`/version.json?v=${Date.now()}`);
        if (!res.ok) return;
        const { version: sv } = await res.json();
        const lv = localStorage.getItem('app_version');
        if (lv && lv !== sv) {
          const end = Date.now() + 3000;
          const frame = () => {
            confetti({ particleCount: 3, angle: 60,  spread: 55, origin: { x: 0, y: 0.7 }, colors: [cssVar('--c-skin', '#F5B8A0'), cssVar('--c-pants', '#7B4FA6'), cssVar('--c-accent', '#E8630A'), '#fff'], zIndex: 10000 });
            confetti({ particleCount: 3, angle: 120, spread: 55, origin: { x: 1, y: 0.7 }, colors: [cssVar('--c-skin', '#F5B8A0'), cssVar('--c-pants', '#7B4FA6'), cssVar('--c-accent', '#E8630A'), '#fff'], zIndex: 10000 });
            if (Date.now() < end) requestAnimationFrame(frame);
          };
          frame();
          if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
          setUpdateDialogOpen(true);
          localStorage.setItem('app_version', sv);
        } else if (!lv) {
          localStorage.setItem('app_version', sv);
        }
      } catch { /* 무시 */ }
    };
    check();
    const id = setInterval(check, 30000);
    return () => clearInterval(id);
  }, []);

  // SW postMessage → React Router 딥링크
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    const handler = (event) => {
      if (event.data?.type === 'NAVIGATE') {
        try {
          const url = new URL(event.data.url);
          navigate(url.pathname);
        } catch { /* 무시 */ }
      }
    };
    navigator.serviceWorker.addEventListener('message', handler);
    return () => navigator.serviceWorker.removeEventListener('message', handler);
  }, [navigate]);

  // iOS PWA: 알림 탭으로 앱이 열릴 때 __nav 쿼리 파라미터로 딥링크 처리
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const pendingNav = params.get('__nav');
    if (pendingNav) {
      window.history.replaceState({}, '', window.location.pathname);
      setTimeout(() => navigate(decodeURIComponent(pendingNav)), 0);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // 포그라운드 FCM 알림 → Firestore onSnapshot이 이미 처리하므로 별도 처리 불필요
  // (이 핸들러 제거: toastData 없이 setToastOpen(true)만 하면 빈 토스트가 표시될 수 있음)

  // localStorage 정리
  useEffect(() => {
    ['shownCalIds', 'shownDiaryIds'].forEach(key => {
      try {
        const arr = JSON.parse(localStorage.getItem(key) || '[]');
        if (arr.length > 100) localStorage.setItem(key, JSON.stringify(arr.slice(-100)));
      } catch { localStorage.removeItem(key); }
    });
  }, []);

  // 알림 드로어 열리면 토스트 닫기 (중복 표시 방지)
  useEffect(() => {
    if (notifDrawerOpen) setToastOpen(false);
  }, [notifDrawerOpen]);

  const handleUpdateConfirm = async () => {
    // 브라우저 캐시 전체 삭제 후 강제 새로고침
    try {
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map(k => caches.delete(k)));
      }
    } catch { /* 무시 */ }
    window.location.replace(window.location.pathname + '?_cb=' + Date.now());
  };

  if (loading)      return <><GlobalStyle /><AmbientGlow />{season === 'christmas' && <><SnowFall lifted /><ChristmasDecor lifted /></>}{season === 'sakura' && <PetalFall lifted />}<LoadingScreen /></>;
  if (!currentUser) return <><GlobalStyle /><AmbientGlow />{season === 'christmas' && <><SnowFall lifted /><ChristmasDecor lifted /></>}{season === 'sakura' && <PetalFall lifted />}<LoginScreen onLogin={login} /></>;


  // 체온 0° 잠금: 서버가 locked로 바꾸면 앱 대신 잠금 화면만(로그아웃·구해달라 요청만 가능)
  if (thermoState?.[currentUser]?.locked) return <><GlobalStyle /><AmbientGlow /><ThermoLockScreen currentUser={currentUser} state={thermoState} logout={logout} /></>;

  return (
    <UserContext.Provider value={{ currentUser, logout }}>
    <ThermoContext.Provider value={thermoState}>
      <GlobalStyle />
      <AmbientGlow />
      {season === 'christmas' && <><SnowFall /><ChristmasDecor /></>}
      {season === 'sakura' && <PetalFall />}
      <ShakeBurst season={season} />

      {/* 업데이트 다이얼로그 */}
      <Dialog open={updateDialogOpen} disableEscapeKeyDown
        PaperProps={{ sx: {
          borderRadius: 5, p: 1, textAlign: 'center', bgcolor: B.cream,
          border: `2px solid ${alpha(B.pants, '44')}`, boxShadow: `0 8px 40px ${alpha(B.pants, '44')}`, overflow: 'visible',
        }}}>
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: -4, gap: 1 }}>
          <Box component="img" src={buriFlower} alt="" sx={{ width: 52, filter: `drop-shadow(0 3px 10px ${alpha(B.pants, '55')})` }} />
          <Box component="img" src={buri8} alt=""      sx={{ width: 80, filter: `drop-shadow(0 4px 12px ${alpha(B.pants, '66')})` }} />
        </Box>
        <DialogTitle sx={{ fontFamily: "'Jua',sans-serif", color: B.pants, fontSize: '1.3rem', pt: 0.5 }}>
          ✨ 새로운 기능 업데이트!
        </DialogTitle>
        <DialogContent>
          <Typography sx={{ fontFamily: "'Noto Sans KR',sans-serif", color: B.dark }}>
            미니홈피가 더 예뻐지고 강력해졌어요!<br />지금 바로 확인해 보세요. 🐷💖
          </Typography>
        </DialogContent>
        <DialogActions sx={{ justifyContent: 'center', pb: 2.5 }}>
          <Button onClick={handleUpdateConfirm} variant="contained"
            onPointerDown={e => { createRipple(e); createBuriPang(e); }}
            sx={{
              bgcolor: B.pants, borderRadius: '999px', px: 4,
              fontFamily: "'Jua',sans-serif", fontWeight: 700, fontSize: '1rem',
              position: 'relative', overflow: 'hidden',
              boxShadow: `0 4px 16px ${alpha(B.pants, '55')}`, transition: 'transform 0.1s',
              '&:active': { transform: 'scale(0.94)' },
              '&:hover': { bgcolor: B.pantsHover },
            }}>
            업데이트 확인 🚀
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── 알림 벨 (fixed) — 홈('/')에서는 HomePage 헤더 줄에 들어가므로 여기선 안 띄운다 ── */}
      {!notifDrawerOpen && pathname !== '/' && (
        <Box className="bell-fixed" sx={{ position: 'fixed', top: 'calc(env(safe-area-inset-top, 0px) + 12px)', right: 12, zIndex: 1250 }}>
          <NotifBell unreadCount={unreadCount} onOpen={() => setNotifDrawerOpen(true)} />
        </Box>
      )}

      {/* ── 알림 드로어 ──────────────────────────────────────── */}
      <NotificationDrawer
        open={notifDrawerOpen}
        onClose={() => setNotifDrawerOpen(false)}
        notifications={allNotifications}
        onMarkAllRead={markAllRead}
      />

      {/* ── 일정 등록 팝업 ───────────────────────────────────── */}
      <Snackbar
        open={schedulePopupOpen} autoHideDuration={8000}
        onClose={(_, reason) => { if (reason !== 'clickaway') setSchedulePopupOpen(false); }}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
        sx={{ mt: 1, cursor: 'pointer' }} onClick={handleSchedulePopupClick}>
        <Alert
          icon={<Box component="img" src={buri9} sx={{ width: 24, height: 24, objectFit: 'contain' }} />}
          sx={{
            width: '100%', bgcolor: B.pants, color: 'white', fontWeight: 700,
            fontFamily: "'Noto Sans KR',sans-serif", borderRadius: 3,
            boxShadow: `0 4px 20px ${alpha(B.pants, '66')}`,
            '& .MuiAlert-icon': { alignItems: 'center' },
          }}>
          {schedulePopupItem
            ? `${schedulePopupItem.writer}가 일정을 ${schedulePopupItem.count ?? 1}개 등록했어요! 📅`
            : ''}
        </Alert>
      </Snackbar>

      {/* ── 일반 토스트 알림 ─────────────────────────────────── */}
      <Snackbar
        open={toastOpen} autoHideDuration={5000}
        onClose={() => setToastOpen(false)}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
        sx={{ mt: 1, cursor: TOAST_ROUTES[toastData?.type] ? 'pointer' : 'default' }}
        onClick={() => {
          const path = TOAST_ROUTES[toastData?.type];
          if (path) { setToastOpen(false); navigate(path); }
        }}>
        <Alert
          icon={<Box component="img" src={buriGirl} sx={{ width: 24, height: 24, objectFit: 'contain' }} />}
          onClose={(e) => { e.stopPropagation(); setToastOpen(false); }}
          sx={{
            width: '100%', bgcolor: B.accent, color: 'white', fontWeight: 700,
            fontFamily: "'Noto Sans KR',sans-serif", borderRadius: 3,
            boxShadow: `0 4px 20px ${alpha(B.accent, '66')}`,
            '& .MuiAlert-icon': { alignItems: 'center' },
            '& .MuiAlert-action': { color: 'white' },
          }}>
          {toastData?.content ?? ''}
        </Alert>
      </Snackbar>

      {/* 배경 플로팅 부리 */}
      <Box component="img" src={buriShocked} alt="" className="buri-float b2" />
      <Box component="img" src={buriTired}   alt="" className="buri-float b4" />

      {/* PWA 설치 / 알림 허용 프롬프트 */}
      <InstallPrompt onRequestPermission={requestPermission} />

      {/* ── 라우터 ── */}
      <Routes>
        <Route path="/" element={<Layout colorMode={colorMode} setColorMode={setColorMode} season={season} setSeason={setSeason} />}>
          <Route index element={
            <Suspense fallback={<PageLoader />}>
              <HomePage currentUser={currentUser} effectiveColorMode={effectiveColorMode} setColorMode={setColorMode}
                bell={<NotifBell unreadCount={unreadCount} onOpen={() => setNotifDrawerOpen(true)} />} />
            </Suspense>
          } />

          <Route path="schedule" element={
            <SubPage title="일정 한눈에 보기" icon="📅">
              <Suspense fallback={<PageLoader />}>
                <ScheduleList currentUser={currentUser} />
              </Suspense>
            </SubPage>
          } />

          <Route path="coupons" element={
            <SubPage title="쿠폰북" icon="🎟️">
              <Suspense fallback={<PageLoader />}>
                <CoupleCoupons currentUser={currentUser} />
              </Suspense>
            </SubPage>
          } />

          <Route path="letter" element={
            <SubPage title="몰래 편지함" icon="💌">
              <Suspense fallback={<PageLoader />}>
                <SecretLetter currentUser={currentUser} />
              </Suspense>
            </SubPage>
          } />

          <Route path="thermo" element={
            <SubPage title="감정 온도계" icon="🌡️">
              <Suspense fallback={<PageLoader />}>
                <EmotionThermometer currentUser={currentUser} />
              </Suspense>
            </SubPage>
          } />

          <Route path="diary" element={
            <SubPage title="전체 기록 보기" icon="📖">
              <Suspense fallback={<PageLoader />}>
                <DiaryList currentUser={currentUser} />
              </Suspense>
            </SubPage>
          } />

          <Route path="bucket" element={
            <SubPage title="버킷리스트" icon="🪣">
              <Suspense fallback={<PageLoader />}>
                <BucketList currentUser={currentUser} />
              </Suspense>
            </SubPage>
          } />

          {/* 햄찌 탭과 마을은 돌봄 상태를 공유한다(CareLayout이 한 번만 불러 Context로 내려줌) */}
          <Route element={<Suspense fallback={<PageLoader />}><CareLayout currentUser={currentUser} /></Suspense>}>
            <Route path="tamagotchi" element={
              <SubPage title="커플 다마고치" icon="🐾">
                <Suspense fallback={<PageLoader />}>
                  <CoupleTamagotchi currentUser={currentUser} />
                </Suspense>
              </SubPage>
            } />

            {/* 햄찌 마을 — SubPage 없이 전체 화면(자체 헤더+뒤로가기). 하단 탭바는 그대로(루돌프·눈 테두리가 탭바 기준이라) */}
            <Route path="village" element={
              <Suspense fallback={<PageLoader />}>
                <VillagePage currentUser={currentUser} />
              </Suspense>
            } />
          </Route>

          <Route path="hamzzigawang" element={
            <SubPage title="햄찌가왕" icon="👑">
              <Suspense fallback={<PageLoader />}>
                <VoiceArchive currentUser={currentUser} />
              </Suspense>
            </SubPage>
          } />

          <Route path="photobooth" element={
            <SubPage title="네컷 사진" icon="📸">
              <Suspense fallback={<PageLoader />}>
                <PhotoBooth currentUser={currentUser} />
              </Suspense>
            </SubPage>
          } />

          <Route path="shorts" element={
            <SubPage title="우리 숏폼" icon="🎬">
              <Suspense fallback={<PageLoader />}>
                <CoupleShorts currentUser={currentUser} />
              </Suspense>
            </SubPage>
          } />

          {currentUser === '지수' && (
            <Route path="admin" element={
              <Suspense fallback={<PageLoader />}>
                <AdminPage />
              </Suspense>
            } />
          )}
        </Route>
      </Routes>
    </ThermoContext.Provider>
    </UserContext.Provider>
  );
}

// ── 루트 (BrowserRouter 감싸기) ───────────────────────────────────
// reducedMotion="user": OS의 "동작 줄이기" 설정을 프레이머 모션 애니메이션
// 전체에 자동 적용한다 — 컴포넌트마다 따로 분기하지 않아도 됨.
export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <AppInner />
      </BrowserRouter>
    </MotionConfig>
  );
}
