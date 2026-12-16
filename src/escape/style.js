// 방탈출 공용 글꼴·움직임 줄이기·키프레임(2026-12-15)
export const font = "'Noto Sans KR',sans-serif";
export const kidFont = "'Gamja Flower','Hi Melody',cursive";
export const reduceMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export const ESC_KF = {
  '@keyframes escShake': { '0%,100%': { transform: 'translateX(0)' }, '20%': { transform: 'translateX(-7px) rotate(-1deg)' }, '40%': { transform: 'translateX(6px) rotate(1deg)' }, '60%': { transform: 'translateX(-4px)' }, '80%': { transform: 'translateX(3px)' } },
  '@keyframes escRoll': { '0%': { transform: 'translateY(-30%)', opacity: 0.2 }, '100%': { transform: 'translateY(0)', opacity: 1 } },
  '@keyframes escRollDn': { '0%': { transform: 'translateY(30%)', opacity: 0.2 }, '100%': { transform: 'translateY(0)', opacity: 1 } },
  '@keyframes escPop': { '0%': { transform: 'scale(.6)', opacity: 0 }, '70%': { transform: 'scale(1.08)', opacity: 1 }, '100%': { transform: 'scale(1)', opacity: 1 } },
  '@keyframes escFade': { from: { opacity: 0 }, to: { opacity: 1 } },
  '@keyframes escGlow': { '0%,100%': { boxShadow: '0 0 0 0 rgba(255,60,60,0)' }, '50%': { boxShadow: '0 0 18px 6px rgba(255,60,60,.55)' } },
  '@keyframes escWin': { '0%': { opacity: 0, transform: 'scale(.92)' }, '25%': { opacity: 1 }, '100%': { opacity: 0, transform: 'scale(1.12)' } },
  '@keyframes escBad': { '0%': { opacity: 0, boxShadow: 'inset 0 0 0 0 rgba(220,30,30,0)' }, '20%': { opacity: 1, boxShadow: 'inset 0 0 30px 6px rgba(220,30,30,.55), 0 0 18px 4px rgba(220,30,30,.4)' }, '100%': { opacity: 0 } },
  '@keyframes escPulse': { '0%,100%': { opacity: 0.35 }, '50%': { opacity: 1 } },
};
