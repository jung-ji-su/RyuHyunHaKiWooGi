import { Box, Typography } from '@mui/material';
import { keyframes } from '@mui/material/styles';
import { transitionFor, TR_SEC } from '../lib/shortsFx';
import { buriSmile, buriHeart, buriShocked, buriFire, buriTongue, buriPig, buriGirl, buriFlower, buriCouple, buriClover } from '../lib/buriAssets';

// 우리 숏폼 추가 버전(2026-12-07): 싸이월드 / 영화 예고편 / 뉴스 속보 / 부리부리 / 폴라로이드.
// 공통 규칙: 크기·위치는 퍼센트·px로 직접, transform은 애니메이션(장식)에만. 화면을 누르는 건 재생기(ShortsPlayer)가 처리(여기는 전부 pointer-events 없음).
// 부리부리는 우리 캐릭터 그림(buriAssets)만 쓴다 — 산리오 등 기존 캐릭터는 넣지 않는다(CLAUDE.md IP 주의).

const IMG = { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', display: 'block' };
const LAYER = { position: 'absolute', inset: 0, pointerEvents: 'none' };
const ellipsis = { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' };
const ymd = (d) => `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

const kbIn = keyframes`from { transform: scale(1.02) } to { transform: scale(1.14) }`;
const fadeIn = keyframes`from { opacity: 0 } to { opacity: 1 }`;
const marquee = keyframes`from { transform: translateX(0) } to { transform: translateX(-50%) }`;
const blink = keyframes`0%, 49% { opacity: 1 } 50%, 100% { opacity: .15 }`;

// ── 싸이월드 ───────────────────────────────────────────
const cyGlitter = keyframes`from { background-position: 0% 50% } to { background-position: 200% 50% }`;
const cyStep = keyframes`0% { transform: scale(1.08); opacity: .4 } 100% { transform: scale(1); opacity: 1 }`;
const cyEq = keyframes`0%, 100% { height: 20% } 50% { height: 100% }`;
const cyTwinkle = keyframes`0%, 100% { opacity: .2; transform: scale(.7) } 50% { opacity: 1; transform: scale(1.1) }`;
const CY_TEXT = ['☆★ 우리 둘이 최고 ★☆', '..♥..사랑해..♥..', '~*오늘도 행복*~', '(*^^*) 넘 귀여워', 'ㅋㅋㅋ 레전드 ㅋㅋㅋ', '♡ 평생 일촌 ♡', '>_< 보고 싶다', '★ 우리 추억 ★'];
const CY_ILCHON = ['현하(애기) : 넘 귀엽다 >_<', '지수(자기) : 오늘도 최고였어 ♡', '현하(애기) : 사진 퍼가요~♡', '지수(자기) : 일촌평 남기고 가요 ^^', '현하(애기) : 우리 또 놀러가자!!', '지수(자기) : 미니홈피 꾸미기 완료 ㅋㅋ'];
const GULIM = '"Gulim","굴림","Dotum","돋움",sans-serif';

export function CyScene({ pics, idx, started, song, t, dur }) {
  const u = pics[idx];
  return (
    <Box sx={{ ...LAYER, bgcolor: '#dfe9f3', backgroundImage: 'radial-gradient(#b9cde3 1.2px, transparent 1.3px)', backgroundSize: '10px 10px', fontFamily: GULIM }}>
      {[[8, 30], [88, 22], [14, 70], [90, 66], [50, 15]].map(([x, y], i) => (
        <Box key={i} sx={{ position: 'absolute', left: `${x}%`, top: `${y}%`, color: '#ffd23f', fontSize: 14, animation: `${cyTwinkle} ${1 + i * 0.3}s ease-in-out infinite` }}>✦</Box>
      ))}
      {/* 머리 */}
      <Box sx={{ position: 'absolute', top: '6%', left: '5%', right: '5%', height: '8%', borderRadius: '6px', border: '2px dotted #fff', background: 'linear-gradient(#6aa7e8,#3f7fcf)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Typography sx={{ color: '#fff', fontFamily: GULIM, fontSize: 13, fontWeight: 700, ...ellipsis }}>♡ 지수♥현하의 미니홈피 ♡</Typography>
      </Box>
      <Box sx={{ position: 'absolute', top: '15%', left: '6%', right: '6%', display: 'flex', justifyContent: 'space-between' }}>
        <Typography sx={{ fontFamily: GULIM, fontSize: 10, color: '#f28c28', fontWeight: 700 }}>TODAY 1004 | TOTAL 99,999</Typography>
        <Typography sx={{ fontFamily: GULIM, fontSize: 10, color: '#8a5a2b', fontWeight: 700 }}>🌰 도토리 520개</Typography>
      </Box>
      {/* 사진 */}
      <Box sx={{ position: 'absolute', top: '19%', left: '7%', right: '7%', height: '44%', bgcolor: '#fff', border: '1px solid #9bb5d1', p: '4px', boxShadow: '2px 2px 0 #b9cde3' }}>
        <Box sx={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden' }}>
          {u && <Box key={idx} component="img" src={u} alt="" sx={{ ...IMG, filter: 'saturate(1.45) contrast(1.15) brightness(1.06)', animation: started ? `${cyStep} .5s steps(4) both` : 'none' }} />}
          <Box sx={{ ...LAYER, backgroundImage: 'repeating-linear-gradient(0deg, rgba(255,255,255,.08) 0 1px, transparent 1px 3px)' }} />
        </Box>
      </Box>
      {/* 반짝이 글씨 */}
      <Typography key={`c${idx}`} sx={{
        position: 'absolute', top: '65%', left: 0, right: 0, textAlign: 'center', fontFamily: GULIM, fontSize: 18, fontWeight: 900,
        background: 'linear-gradient(90deg,#ff4fa3,#ffd23f,#4fc3ff,#b14fff,#ff4fa3)', backgroundSize: '200% 100%',
        WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent', WebkitTextFillColor: 'transparent',
        animation: `${cyGlitter} 1.2s linear infinite, ${fadeIn} .3s steps(3) both`, ...ellipsis,
      }}>{CY_TEXT[idx % CY_TEXT.length]}</Typography>
      {/* 일촌평 */}
      <Box sx={{ position: 'absolute', top: '72%', left: '6%', right: '6%', bgcolor: '#fff', border: '1px solid #c9d8e8', px: 1, py: 0.5 }}>
        <Typography sx={{ fontFamily: GULIM, fontSize: 10, color: '#3f7fcf', fontWeight: 700 }}>[일촌평]</Typography>
        <Typography key={`i${idx}`} sx={{ fontFamily: GULIM, fontSize: 11, color: '#444', animation: `${fadeIn} .4s steps(3) both`, ...ellipsis }}>{CY_ILCHON[idx % CY_ILCHON.length]}</Typography>
      </Box>
      {/* BGM 플레이어 */}
      <Box sx={{ position: 'absolute', left: '5%', right: '5%', bottom: '5%', height: '9%', borderRadius: '4px', background: 'linear-gradient(#555,#2b2b2b)', border: '1px solid #111', display: 'flex', alignItems: 'center', gap: '6px', px: '8px', color: '#9cf' }}>
        <Typography sx={{ fontFamily: GULIM, fontSize: 10, fontWeight: 700, color: '#ffd23f', flexShrink: 0 }}>♬ BGM</Typography>
        <Box sx={{ flex: 1, minWidth: 0, overflow: 'hidden' }}>
          <Box sx={{ display: 'inline-flex', whiteSpace: 'nowrap', animation: `${marquee} 8s linear infinite` }}>
            {[0, 1].map((k) => <Typography key={k} component="span" sx={{ fontFamily: GULIM, fontSize: 11, color: '#cfe8ff', pr: 4 }}>{song.title} - {song.artist}</Typography>)}
          </Box>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: '2px', height: 14, flexShrink: 0 }}>
          {[0, 1, 2, 3].map((k) => <Box key={k} sx={{ width: 3, bgcolor: '#6f6', animation: `${cyEq} ${0.4 + k * 0.13}s ease-in-out infinite` }} />)}
        </Box>
        <Typography sx={{ fontFamily: GULIM, fontSize: 10, color: '#aaa', flexShrink: 0 }}>{mmss(t)}/{mmss(dur)}</Typography>
      </Box>
    </Box>
  );
}

// ── 영화 예고편 ────────────────────────────────────────
const trCard = keyframes`0% { opacity: 0; letter-spacing: 6px } 25%, 80% { opacity: 1 } 100% { opacity: 0; letter-spacing: 1px }`;
const trPush = keyframes`from { transform: scale(1.04) } to { transform: scale(1.18) }`;
const trFlash = keyframes`from { opacity: .85 } to { opacity: 0 }`;
const trTitle = keyframes`0% { opacity: 0; transform: scale(1.3); filter: blur(8px) } 100% { opacity: 1; transform: none; filter: blur(0) }`;
const TR_CAPS = ['올겨울,', '두 사람의 이야기가 시작된다', '아무도 예상하지 못했다', '이렇게 귀여울 줄은', '웃음과 설렘, 그리고', '가장 사랑스러운 순간들', '이번엔 진짜다', '지수 × 현하'];
const SERIF = '"Nanum Myeongjo","AppleMyungjo",serif';

export function TrailerScene({ pics, started, t, dur, dateLabel }) {
  const n = pics.length;
  const finalAt = Math.max(dur - 5, dur * 0.8);
  if (started && t >= finalAt) {
    return (
      <Box sx={{ ...LAYER, bgcolor: '#000', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 1.2 }}>
        <Typography sx={{ color: 'rgba(255,255,255,.7)', fontFamily: SERIF, fontSize: 13, letterSpacing: 4, animation: `${fadeIn} 1s ease both` }}>지수 × 현하</Typography>
        <Typography sx={{ color: '#fff', fontFamily: SERIF, fontWeight: 800, fontSize: 40, letterSpacing: 6, textShadow: '0 0 18px rgba(255,210,150,.7)', animation: `${trTitle} 1.4s ease-out both` }}>부리부리</Typography>
        <Typography sx={{ color: '#e6c07b', fontFamily: SERIF, fontSize: 15, letterSpacing: 2, animation: `${fadeIn} 1s ease .8s both` }}>{dateLabel || ymd(new Date())} 대개봉</Typography>
        <Typography sx={{ color: 'rgba(255,255,255,.55)', fontSize: 11, letterSpacing: 6, mt: 2, animation: `${fadeIn} 1s ease 1.4s both` }}>COMING SOON</Typography>
      </Box>
    );
  }
  const per = finalAt / Math.max(1, n);
  const slot = Math.min(n - 1, Math.floor(t / per));
  const frac = (t - slot * per) / per;
  const card = started && frac < 0.32;
  return (
    <Box sx={{ ...LAYER, bgcolor: '#000' }}>
      {!card && pics[slot] && (
        <Box key={`p${slot}`} sx={{ ...LAYER, overflow: 'hidden', animation: started ? `${fadeIn} .25s ease both` : 'none' }}>
          <Box component="img" src={pics[slot]} alt="" sx={{ ...IMG, filter: 'contrast(1.12) saturate(.75) brightness(.92)', animation: started ? `${trPush} ${per}s ease-out both` : 'none' }} />
          <Box sx={{ ...LAYER, background: 'linear-gradient(160deg, rgba(0,90,120,.35), rgba(255,140,60,.25))', mixBlendMode: 'overlay' }} />
          {started && <Box sx={{ ...LAYER, bgcolor: '#fff', animation: `${trFlash} .3s ease-out both` }} />}
        </Box>
      )}
      {card && (
        <Box key={`c${slot}`} sx={{ ...LAYER, display: 'flex', alignItems: 'center', justifyContent: 'center', px: 3 }}>
          <Typography sx={{ color: '#f3ead8', fontFamily: SERIF, fontSize: 20, fontWeight: 700, textAlign: 'center', animation: `${trCard} ${per * 0.32}s ease both` }}>{TR_CAPS[slot % TR_CAPS.length]}</Typography>
        </Box>
      )}
      <Box sx={{ position: 'absolute', left: 0, right: 0, top: 0, height: '14%', bgcolor: '#000', zIndex: 5 }} />
      <Box sx={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '14%', bgcolor: '#000', zIndex: 5 }} />
    </Box>
  );
}

// ── 뉴스 속보 ──────────────────────────────────────────
const nwWipe = keyframes`from { clip-path: inset(0 0 0 100%) } to { clip-path: inset(0 0 0 0) }`;
const nwSlide = keyframes`from { transform: translateX(-105%) } to { transform: none }`;
const NEWS = ['[속보] 현하, 오늘도 귀여움 갱신', '[단독] 지수, 현하 보고 웃다가 포착', '[긴급] 두 사람 데이트 현장 포착', '[속보] 커플 사진 또 레전드 경신', "[현장] '너무 귀엽다' 목격자 증언 잇따라", '[단독] 두 사람, 오늘도 서로 좋아해', "[속보] 전문가 '이 커플 찐이다'", '[날씨] 전국 곳곳 사랑 비 소식'];

export function NewsScene({ pics, idx, per, started }) {
  const head = NEWS[idx % NEWS.length];
  const [tag, ...rest] = head.split('] ');
  return (
    <Box sx={{ ...LAYER, bgcolor: '#111' }}>
      {pics[idx] && (
        <Box key={idx} sx={{ ...LAYER, overflow: 'hidden', animation: started ? `${nwWipe} .45s ease-out both` : 'none' }}>
          <Box component="img" src={pics[idx]} alt="" sx={{ ...IMG, animation: started ? `${kbIn} ${per}s linear both` : 'none' }} />
        </Box>
      )}
      <Box sx={{ position: 'absolute', top: '5%', left: '5%', display: 'flex', gap: '6px', alignItems: 'center', zIndex: 5 }}>
        <Box sx={{ px: '6px', py: '2px', bgcolor: '#0b3d91', color: '#fff', fontSize: 12, fontWeight: 900, borderRadius: '2px' }}>BNN 부리부리 뉴스</Box>
        <Box sx={{ px: '6px', py: '2px', bgcolor: '#d71920', color: '#fff', fontSize: 11, fontWeight: 900, borderRadius: '2px', display: 'flex', alignItems: 'center', gap: '4px' }}>
          <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: '#fff', animation: `${blink} 1s steps(1) infinite` }} />LIVE
        </Box>
      </Box>
      <Typography sx={{ position: 'absolute', top: '5%', right: '5%', zIndex: 5, color: '#fff', fontSize: 13, fontWeight: 800, textShadow: '0 1px 3px rgba(0,0,0,.8)' }}>21:00</Typography>
      {/* 자막 바 */}
      <Box key={`h${idx}`} sx={{ position: 'absolute', left: 0, right: 0, bottom: '11%', zIndex: 5, display: 'flex', animation: started ? `${nwSlide} .4s ease-out both` : 'none' }}>
        <Box sx={{ bgcolor: '#d71920', color: '#fff', fontWeight: 900, fontSize: 15, px: 1.2, display: 'flex', alignItems: 'center', flexShrink: 0 }}>{tag.replace('[', '')}</Box>
        <Box sx={{ flex: 1, minWidth: 0, bgcolor: 'rgba(255,255,255,.96)', px: 1.2, py: 1 }}>
          <Typography sx={{ color: '#111', fontWeight: 900, fontSize: 16, lineHeight: 1.25, wordBreak: 'keep-all' }}>{rest.join('] ')}</Typography>
        </Box>
      </Box>
      {/* 아래 흐르는 자막 */}
      <Box sx={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '8%', bgcolor: '#0b1f4a', zIndex: 5, display: 'flex', alignItems: 'center', overflow: 'hidden' }}>
        <Box sx={{ display: 'inline-flex', whiteSpace: 'nowrap', animation: `${marquee} 22s linear infinite` }}>
          {[0, 1].map((k) => <Typography key={k} component="span" sx={{ color: '#fff', fontSize: 12, fontWeight: 700, pr: 3 }}>{NEWS.map((x) => `▶ ${x}`).join('    ')}</Typography>)}
        </Box>
      </Box>
    </Box>
  );
}

// ── 부리부리 ───────────────────────────────────────────
const BURI = [buriSmile, buriHeart, buriShocked, buriFire, buriTongue, buriPig, buriGirl, buriFlower, buriCouple, buriClover];
const BURI_SAY = ['귀여워!!', '꺄아~♡', '이거 실화?', '나도 껴줘!', '럽스타 각', '부리부리~', '심장 멈춤', '너무 좋아!!', '완전 내 스타일', '또 보고 싶다'];
const buPeekL = keyframes`0% { transform: translateX(-120%) rotate(-20deg) } 15% { transform: translateX(8%) rotate(8deg) } 22%, 80% { transform: none } 90% { transform: rotate(-6deg) } 100% { transform: translateX(-120%) rotate(-20deg) }`;
const buPeekR = keyframes`0% { transform: translateX(120%) rotate(20deg) } 15% { transform: translateX(-8%) rotate(-8deg) } 22%, 80% { transform: none } 90% { transform: rotate(6deg) } 100% { transform: translateX(120%) rotate(20deg) }`;
const buPeekB = keyframes`0% { transform: translateY(110%) } 15% { transform: translateY(-6%) } 22%, 80% { transform: none } 100% { transform: translateY(110%) }`;
const buBubble = keyframes`0%, 18% { transform: scale(0); opacity: 0 } 28% { transform: scale(1.15); opacity: 1 } 34%, 80% { transform: scale(1); opacity: 1 } 90%, 100% { transform: scale(0); opacity: 0 }`;
const buHeart = keyframes`from { transform: translateY(0) scale(.6); opacity: 0 } 20% { opacity: 1 } to { transform: translateY(-260%) scale(1.2); opacity: 0 }`;

export function BuriScene({ pics, idx, per, started }) {
  const [fxIn, fxOut] = transitionFor(idx);
  const side = ['L', 'R', 'B'][idx % 3];
  const peek = side === 'L' ? buPeekL : side === 'R' ? buPeekR : buPeekB;
  const pos = side === 'L' ? { left: '-2%', bottom: '14%' } : side === 'R' ? { right: '-2%', bottom: '14%' } : { left: '29%', bottom: '-2%' };
  const bubblePos = side === 'L' ? { left: '30%', bottom: '44%' } : side === 'R' ? { right: '30%', bottom: '44%' } : { left: '50%', bottom: '38%', ml: '-60px' };
  return (
    <>
      {idx > 0 && started && (
        <Box key={`o${idx}`} sx={{ ...LAYER, overflow: 'hidden', zIndex: 1, animation: `${fxOut} ${TR_SEC}s ease-in both` }}>
          <Box component="img" src={pics[idx - 1]} alt="" sx={IMG} />
        </Box>
      )}
      <Box key={`i${idx}`} sx={{ ...LAYER, overflow: 'hidden', zIndex: 2, animation: started ? `${fxIn} ${TR_SEC + 0.1}s cubic-bezier(.2,.9,.3,1.15) both` : 'none' }}>
        <Box component="img" src={pics[idx]} alt="" sx={{ ...IMG, animation: started ? `${kbIn} ${per}s linear both` : 'none' }} />
      </Box>
      {started && (
        <Box key={`b${idx}`} sx={{ ...LAYER, zIndex: 6 }}>
          <Box component="img" src={BURI[idx % BURI.length]} alt="" sx={{ position: 'absolute', ...pos, width: '42%', height: 'auto', filter: 'drop-shadow(0 4px 8px rgba(0,0,0,.35))', animation: `${peek} ${per}s ease-in-out both` }} />
          <Box sx={{ position: 'absolute', ...bubblePos, width: 120, textAlign: 'center', bgcolor: '#fff', color: '#222', borderRadius: '16px', border: '2.5px solid #222', px: 1, py: 0.75, fontSize: 15, fontWeight: 900, boxShadow: '3px 3px 0 #222', animation: `${buBubble} ${per}s ease-out both` }}>
            {BURI_SAY[idx % BURI_SAY.length]}
          </Box>
          {[0, 1, 2, 3, 4].map((k) => (
            <Box key={k} sx={{ position: 'absolute', left: `${15 + k * 17}%`, bottom: '20%', fontSize: 22, animation: `${buHeart} 1.6s ease-out ${0.3 + k * 0.18}s both` }}>{['💗', '💕', '✨', '💖', '⭐'][k]}</Box>
          ))}
        </Box>
      )}
    </>
  );
}

// ── 폴라로이드 ─────────────────────────────────────────
const plDrop = keyframes`0% { transform: translateY(-160%) rotate(calc(var(--r) + 35deg)) scale(1.25) } 70% { transform: translateY(3%) rotate(calc(var(--r) - 3deg)) scale(.98) } 100% { transform: rotate(var(--r)) }`;
const PL_CAP = ['우리 ♡', '최고의 날', '또 가자!', '이 날 기억나?', '귀여움 주의', '♡♡♡', '행복했던 날', '찰칵!'];
const PEN = '"Nanum Pen Script","Nanum Brush Script","Apple SD Gothic Neo",cursive';

export function PolaroidScene({ pics, idx, started, song, dateLabel }) {
  const from = Math.max(0, idx - 4);
  const shown = pics.slice(from, idx + 1);
  return (
    <Box sx={{ ...LAYER, background: 'repeating-linear-gradient(92deg, #8b5a2b 0 14px, #94622f 14px 22px, #7f5126 22px 40px), #8b5a2b', overflow: 'hidden' }}>
      <Box sx={{ ...LAYER, background: 'radial-gradient(ellipse at 50% 40%, rgba(255,230,180,.25), rgba(0,0,0,.45))' }} />
      {shown.map((u, k) => {
        const i = from + k;
        const r = ((i * 37) % 22) - 11;
        const dx = ((i * 53) % 24) - 12, dy = ((i * 31) % 16) - 8;
        const top = i === idx;
        return (
          <Box key={i} sx={{
            position: 'absolute', width: '70%', left: `${15 + dx}%`, top: `${16 + dy}%`, zIndex: 10 + i,
            bgcolor: '#fbfaf6', p: '4.5% 4.5% 16% 4.5%', boxShadow: top ? '0 14px 28px rgba(0,0,0,.45)' : '0 6px 12px rgba(0,0,0,.35)',
            '--r': `${r}deg`, transform: `rotate(${r}deg)`, filter: top ? 'none' : 'brightness(.92)',
            animation: started && top ? `${plDrop} .9s cubic-bezier(.3,.8,.4,1) both` : 'none',
          }}>
            <Box sx={{ position: 'relative', width: '100%', aspectRatio: '1 / 1', overflow: 'hidden', bgcolor: '#ddd' }}>
              <Box component="img" src={u} alt="" sx={{ ...IMG, filter: 'saturate(1.1) contrast(1.05) sepia(.08)' }} />
            </Box>
            <Typography sx={{ position: 'absolute', left: 0, right: 0, bottom: '3%', textAlign: 'center', fontFamily: PEN, fontSize: 22, color: '#333', ...ellipsis }}>
              {i === 0 && dateLabel ? dateLabel : PL_CAP[i % PL_CAP.length]}
            </Typography>
            <Box sx={{ position: 'absolute', top: '-4%', left: '36%', width: '28%', height: '7%', bgcolor: 'rgba(255,240,180,.7)', transform: `rotate(${-r / 2}deg)` }} />
          </Box>
        );
      })}
      <Typography sx={{ position: 'absolute', left: 0, right: 0, bottom: '4%', textAlign: 'center', zIndex: 100, color: 'rgba(255,245,225,.9)', fontFamily: PEN, fontSize: 20, textShadow: '0 1px 3px rgba(0,0,0,.6)', px: 2, ...ellipsis }}>♪ {song.title}</Typography>
    </Box>
  );
}
