import { useEffect, useRef, useState } from 'react';
import { Box, Container, Typography, IconButton } from '@mui/material';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import { useNavigate } from 'react-router-dom';
import { B } from '../lib/constants';
import { vibrate } from '../touchEffects';

// 메뉴 화면 공통 머리(2026-12-07, 1.0.217) — 아이폰 기본 앱처럼:
//  - 배경 판 없음. 맨 위에는 유리 동그라미 ◀ 버튼만 떠 있고(오른쪽 위 🔔도 같은 유리 버튼, App.jsx), 그 아래 큰 제목이 왼쪽에.
//  - 스크롤해서 큰 제목이 지나가면 그때만 얇은 유리 바가 생기고 작은 제목이 가운데 나타난다(.sp-bar.on, index.css).
//  - 크리스마스엔 맨 위 30px 전구 띠를 비워 둔다(index.css).
export default function SubPage({ title, icon, children }) {
  const navigate = useNavigate();
  const ref = useRef(null);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const sc = ref.current?.closest('[data-app-scroll]');
    if (!sc) return undefined;
    const on = () => setScrolled(sc.scrollTop > 40);
    sc.addEventListener('scroll', on, { passive: true });
    return () => sc.removeEventListener('scroll', on);
  }, []);

  return (
    <Box ref={ref} sx={{ minHeight: '100vh' }}>
      <Box className={`sp-bar${scrolled ? ' on' : ''}`} sx={{ position: 'sticky', top: 0, zIndex: 100, height: 68, boxSizing: 'border-box', pt: '12px', px: '12px', display: 'flex', alignItems: 'flex-start' }}>
        <IconButton
          className="glass-btn"
          aria-label="뒤로가기"
          onPointerDown={() => vibrate(15)}
          onClick={() => setTimeout(() => navigate(-1), 50)}
          sx={{ color: B.pants, width: 44, height: 44, '&:active': { transform: 'scale(0.9)' } }}>
          <ChevronLeftIcon />
        </IconButton>
        {/* 스크롤했을 때만 보이는 작은 제목(가운데). 오른쪽 위 🔔(44px)와 안 겹치게 양쪽 64px 비움 */}
        <Typography aria-hidden={!scrolled} className="sp-mini" sx={{
          position: 'absolute', left: 64, right: 64, bottom: 12, height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontFamily: "'Jua',sans-serif", color: B.pants, fontSize: '1.02rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
          opacity: scrolled ? 1 : 0, transition: 'opacity 0.2s', pointerEvents: 'none',
        }}>
          {icon} {title}
        </Typography>
      </Box>

      {/* 큰 제목 */}
      <Typography component="h1" sx={{
        px: '20px', pt: '2px', pb: '2px', m: 0,
        fontFamily: "'Jua',sans-serif", color: B.pants, fontSize: '1.75rem', lineHeight: 1.25, letterSpacing: '-0.01em',
      }}>
        {icon} {title}
      </Typography>

      {/* 페이지 내용 */}
      <Container maxWidth="sm" sx={{ py: 1.5, pb: 4 }}>
        {children}
      </Container>
    </Box>
  );
}
