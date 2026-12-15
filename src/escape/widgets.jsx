// 방탈출 공용 퍼즐 부품(2026-12-15) — 숫자 자물쇠·방향 자물쇠·기호 다이얼·키패드·종이(쪽지/일기)·흔들림.
// 테마는 이 부품들에 그림·색만 입혀 쓴다. 정답 판정은 onTry(입력) → true/false를 돌려주는 쪽(테마 → engine.checkAnswer)이 한다.
// 움직임은 그림 안쪽 transform만(자리·크기는 px/%), 움직임 줄이기면 애니메이션 없음.
import { useEffect, useRef, useState } from 'react';
import { Box } from '@mui/material';

import { ESC_KF, font, kidFont, reduceMotion } from './style';

// ── 숫자 자물쇠(바퀴마다 위 반쪽 = +1, 아래 반쪽 = −1, 당기면 판정) ─────────────────────────────
export function DigitLock({ n = 3, onTry, tone = '#9a8f7a', dark = '#2b2620', open = false, init }) {
  const reduce = reduceMotion();
  const [v, setV] = useState(() => init ?? Array(n).fill(0));
  const [dirs, setDirs] = useState(() => Array(n).fill(0));
  const [jolt, setJolt] = useState(0);
  const turn = (i, d) => { if (open) return; setV((a) => a.map((x, j) => (j === i ? (x + d + 10) % 10 : x))); setDirs((a) => a.map((x, j) => (j === i ? x + (d > 0 ? 1 : -1) * 1 + 1000 : x))); };
  const pull = () => { if (open) return; if (!onTry(v.join(''))) setJolt((j) => j + 1); };
  return (
    <Box sx={{ ...ESC_KF, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
      {/* 고리(당기기) */}
      <Box component="button" type="button" aria-label="자물쇠 당기기" onClick={pull}
        sx={{ width: 34 + n * 30, height: 56, border: `9px solid ${tone}`, borderBottom: 'none', borderRadius: '40px 40px 0 0', bgcolor: 'transparent', cursor: 'pointer', p: 0, position: 'relative', top: open ? -18 : 0, transition: 'top .35s cubic-bezier(.3,1.6,.5,1)', boxShadow: `inset 0 3px 0 ${dark}` }} />
      <Box sx={{ mt: '-12px', display: 'flex', gap: '6px', p: '12px 14px', borderRadius: '14px', background: `linear-gradient(180deg, ${tone}, ${dark})`, boxShadow: '0 6px 0 rgba(0,0,0,.45), inset 0 2px 0 rgba(255,255,255,.18)', animation: jolt && !reduce ? `escShake .45s ease-in-out` : undefined }} key={jolt}>
        {v.map((d, i) => (
          <Box key={i} sx={{ position: 'relative', width: 40, height: 64, borderRadius: '8px', overflow: 'hidden', bgcolor: '#e9e2d0', boxShadow: 'inset 0 10px 10px -6px rgba(0,0,0,.6), inset 0 -10px 10px -6px rgba(0,0,0,.6)' }}>
            <Box key={dirs[i]} sx={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'Jua',sans-serif", fontSize: '1.9rem', color: '#1b1712', animation: reduce ? undefined : `${dirs[i] % 2 ? 'escRoll' : 'escRollDn'} .18s ease-out` }}>{d}</Box>
            <Box component="button" type="button" aria-label={`${i + 1}번째 숫자 올리기`} onClick={() => turn(i, 1)} sx={{ position: 'absolute', left: 0, right: 0, top: 0, height: '50%', border: 'none', bgcolor: 'transparent', cursor: 'pointer' }} />
            <Box component="button" type="button" aria-label={`${i + 1}번째 숫자 내리기`} onClick={() => turn(i, -1)} sx={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '50%', border: 'none', bgcolor: 'transparent', cursor: 'pointer' }} />
          </Box>
        ))}
      </Box>
    </Box>
  );
}

// ── 방향 자물쇠(조이스틱을 밀어 순서대로, 다 차면 판정) ─────────────────────────────
const ARROW = { U: '↑', D: '↓', L: '←', R: '→' };
export function DirLock({ len = 5, onTry, open = false }) {
  const reduce = reduceMotion();
  const [seq, setSeq] = useState([]), [jolt, setJolt] = useState(0), [push, setPush] = useState(null);
  const t = useRef(null);
  useEffect(() => () => clearTimeout(t.current), []);
  const press = (d) => {
    if (open) return;
    setPush(d); clearTimeout(t.current); t.current = setTimeout(() => setPush(null), 160);
    const s = [...seq, d];
    if (s.length < len) { setSeq(s); return; }
    if (onTry(s.join(','))) setSeq(s); else { setSeq([]); setJolt((j) => j + 1); }
  };
  const off = { U: [0, -10], D: [0, 10], L: [-10, 0], R: [10, 0] }[push] ?? [0, 0];
  const btn = (d, sx) => (
    <Box component="button" type="button" aria-label={`${ARROW[d]} 방향`} onClick={() => press(d)}
      sx={{ position: 'absolute', width: 54, height: 54, border: 'none', borderRadius: '12px', bgcolor: 'rgba(255,255,255,.06)', color: '#c9c4b5', fontSize: '1.4rem', cursor: 'pointer', ...sx }}>{ARROW[d]}</Box>
  );
  return (
    <Box sx={{ ...ESC_KF, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '14px' }}>
      <Box key={jolt} sx={{ display: 'flex', gap: '7px', animation: jolt && !reduce ? 'escShake .45s ease-in-out' : undefined }}>
        {Array.from({ length: len }, (_, i) => (
          <Box key={i} sx={{ width: 16, height: 16, borderRadius: '50%', bgcolor: i < seq.length ? (open ? '#7dff9a' : '#e0d9c4') : '#2a2722', border: '2px solid #55504a', transition: 'background-color .15s' }} />
        ))}
      </Box>
      <Box sx={{ position: 'relative', width: 180, height: 180, borderRadius: '50%', background: 'radial-gradient(circle at 40% 35%, #5a5650, #23211e 70%)', boxShadow: '0 8px 0 rgba(0,0,0,.5), inset 0 2px 0 rgba(255,255,255,.15)' }}>
        <Box sx={{ position: 'absolute', left: 90 - 22 + off[0], top: 90 - 22 + off[1], width: 44, height: 44, borderRadius: '50%', background: 'radial-gradient(circle at 35% 30%, #d8d2c2, #6c665c)', boxShadow: '0 4px 6px rgba(0,0,0,.6)', transition: 'left .12s, top .12s', pointerEvents: 'none' }} />
        {btn('U', { left: 63, top: 4 })}{btn('D', { left: 63, bottom: 4 })}{btn('L', { left: 4, top: 63 })}{btn('R', { right: 4, top: 63 })}
      </Box>
    </Box>
  );
}

// ── 기호 다이얼(누르면 다음 기호, 손잡이를 당기면 판정) ─────────────────────────────
export function SymbolDials({ symbols, n = 4, onTry, render, open = false, handleLabel = '고리 당기기', ring = '#6b4f2a' }) {
  const reduce = reduceMotion();
  const [v, setV] = useState(() => Array(n).fill(0)), [spin, setSpin] = useState(() => Array(n).fill(0)), [jolt, setJolt] = useState(0);
  const turn = (i) => { if (open) return; setV((a) => a.map((x, j) => (j === i ? (x + 1) % symbols.length : x))); setSpin((a) => a.map((x, j) => (j === i ? x + 1 : x))); };
  const pull = () => { if (open) return; if (!onTry(v.map((i) => symbols[i]).join(','))) setJolt((j) => j + 1); };
  return (
    <Box sx={{ ...ESC_KF, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '14px' }}>
      <Box key={jolt} sx={{ display: 'flex', gap: '10px', animation: jolt && !reduce ? 'escShake .45s ease-in-out' : undefined }}>
        {v.map((s, i) => (
          <Box key={i} component="button" type="button" aria-label={`${i + 1}번째 다이얼 돌리기`} onClick={() => turn(i)}
            sx={{ width: 60, height: 60, borderRadius: '50%', border: `5px solid ${ring}`, background: 'radial-gradient(circle at 40% 35%, #4a4038, #17120e 75%)', boxShadow: '0 5px 0 rgba(0,0,0,.6), inset 0 0 12px rgba(0,0,0,.8)', cursor: 'pointer', p: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Box key={spin[i]} sx={{ width: 36, height: 36, animation: reduce ? undefined : 'escPop .22s ease-out' }}>{render(symbols[s])}</Box>
          </Box>
        ))}
      </Box>
      <Box component="button" type="button" aria-label={handleLabel} onClick={pull}
        sx={{ width: 64, height: 64, borderRadius: '50%', border: `8px solid ${ring}`, bgcolor: 'transparent', cursor: 'pointer', boxShadow: '0 4px 0 rgba(0,0,0,.6), inset 0 0 6px rgba(0,0,0,.8)' }} />
    </Box>
  );
}

// ── 키패드(4자리, 다 누르면 판정) ─────────────────────────────
export function Keypad({ len = 4, onTry, open = false, disabled = false }) {
  const reduce = reduceMotion();
  const [s, setS] = useState(''), [jolt, setJolt] = useState(0), [bad, setBad] = useState(false);
  const t = useRef(null);
  useEffect(() => () => clearTimeout(t.current), []);
  const press = (d) => {
    if (open || disabled) return;
    if (d === 'C') { setS(''); return; }
    const v = s + d;
    if (v.length < len) { setS(v); return; }
    if (onTry(v)) setS(v);
    else { setS(v); setBad(true); setJolt((j) => j + 1); clearTimeout(t.current); t.current = setTimeout(() => { setS(''); setBad(false); }, 600); }
  };
  return (
    <Box sx={{ ...ESC_KF, width: 200, p: '12px', borderRadius: '12px', bgcolor: '#1c1f1d', boxShadow: '0 6px 0 rgba(0,0,0,.5), inset 0 1px 0 rgba(255,255,255,.12)', opacity: disabled ? 0.45 : 1 }}>
      <Box key={jolt} sx={{ height: 42, mb: '10px', borderRadius: '6px', bgcolor: bad ? '#3a0a0a' : '#0c1a10', color: open ? '#7dff9a' : bad ? '#ff5a5a' : '#58d06f', fontFamily: "'Courier New',monospace", fontSize: '1.6rem', letterSpacing: '0.3em', display: 'flex', alignItems: 'center', justifyContent: 'center', textShadow: '0 0 6px currentColor', animation: jolt && !reduce ? 'escShake .45s ease-in-out' : undefined }}>
        {(s + '____').slice(0, len).replace(/\d/g, '•')}
      </Box>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' }}>
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', ''].map((d, i) => (d ? (
          <Box key={i} component="button" type="button" aria-label={d === 'C' ? '지우기' : d} onClick={() => press(d)}
            sx={{ height: 40, border: 'none', borderRadius: '6px', bgcolor: '#3a3f3b', color: '#d6dbd4', fontFamily: font, fontWeight: 700, fontSize: '1rem', cursor: 'pointer', boxShadow: '0 3px 0 #111', '&:active': { transform: 'translateY(2px)', boxShadow: '0 1px 0 #111' } }}>{d}</Box>
        ) : <span key={i} />))}
      </Box>
    </Box>
  );
}

// ── 종이(쪽지·일기·차트) — 장을 넘긴다 ─────────────────────────────
export function Paper({ pages, kind = 'note', title }) {
  const reduce = reduceMotion();
  const [p, setP] = useState(0);
  const st = {
    diary: { bg: 'linear-gradient(180deg,#efe6cf,#ddd0ae)', line: 'repeating-linear-gradient(180deg, transparent 0 27px, rgba(80,110,160,.28) 27px 28px)', color: '#2c2a40', f: kidFont, fs: '1.18rem', lh: '28px' },
    note: { bg: 'linear-gradient(160deg,#e3dcc8,#c9bc99)', line: 'none', color: '#2a2018', f: kidFont, fs: '1.12rem', lh: 1.55 },
    chart: { bg: 'linear-gradient(180deg,#f1f2ee,#d6d8d0)', line: 'repeating-linear-gradient(180deg, transparent 0 25px, rgba(0,0,0,.08) 25px 26px)', color: '#1d2420', f: font, fs: '0.88rem', lh: '26px' },
    book: { bg: 'radial-gradient(circle at 50% 40%, #6b5236, #3a2a18 90%)', line: 'none', color: '#ecd9b0', f: "'Noto Serif KR','Noto Sans KR',serif", fs: '0.95rem', lh: 1.7 },
    blood: { bg: 'linear-gradient(160deg,#e0d3bd,#b9a27e)', line: 'none', color: '#5a0d0d', f: kidFont, fs: '1.15rem', lh: 1.55 },
  }[kind] ?? {};
  const text = pages[p] ?? '';
  return (
    <Box sx={{ ...ESC_KF, width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
      <Box key={p} sx={{ position: 'relative', width: '100%', maxWidth: 330, minHeight: 300, boxSizing: 'border-box', p: '22px 20px 26px', borderRadius: kind === 'book' ? '6px' : '3px', background: st.bg, boxShadow: '0 12px 30px rgba(0,0,0,.7)', animation: reduce ? undefined : 'escFade .25s ease-out', overflow: 'hidden' }}>
        <Box sx={{ position: 'absolute', inset: 0, backgroundImage: st.line, opacity: 0.9, pointerEvents: 'none' }} />
        {/* 얼룩 */}
        <Box sx={{ position: 'absolute', right: -20, bottom: -26, width: 120, height: 90, borderRadius: '50%', background: 'radial-gradient(circle, rgba(90,40,20,.35), transparent 70%)', pointerEvents: 'none' }} />
        {title && <Box sx={{ position: 'relative', fontFamily: st.f, fontWeight: 700, fontSize: '1.05rem', color: st.color, mb: '8px', borderBottom: kind === 'chart' ? '2px solid #1d2420' : 'none' }}>{title}</Box>}
        <Box sx={{ position: 'relative', whiteSpace: 'pre-wrap', wordBreak: 'keep-all', fontFamily: st.f, fontSize: st.fs, lineHeight: st.lh, color: st.color }}>
          {renderMarks(text)}
        </Box>
      </Box>
      {pages.length > 1 && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <PageBtn label="이전 장" dis={p === 0} onClick={() => setP((x) => Math.max(0, x - 1))}>◀</PageBtn>
          <Box sx={{ fontFamily: font, fontSize: '0.8rem', color: '#9a948a', minWidth: 40, textAlign: 'center' }}>{p + 1} / {pages.length}</Box>
          <PageBtn label="다음 장" dis={p === pages.length - 1} onClick={() => setP((x) => Math.min(pages.length - 1, x + 1))}>▶</PageBtn>
        </Box>
      )}
    </Box>
  );
}
function PageBtn({ children, dis, onClick, label }) {
  return <Box component="button" type="button" aria-label={label} disabled={dis} onClick={onClick} sx={{ width: 48, height: 44, borderRadius: '10px', border: '1px solid #4a453e', bgcolor: '#1e1b18', color: dis ? '#4a453e' : '#d8d1c2', fontSize: '1rem', cursor: dis ? 'default' : 'pointer' }}>{children}</Box>;
}
// {{빨강}} 글씨는 피로 쓴 것처럼, [[취소선]]은 그어 버린 글씨
function renderMarks(text) {
  const out = []; const re = /\{\{([^}]+)\}\}|\[\[([^\]]+)\]\]/g; let last = 0, m, k = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1]) out.push(<span key={k++} style={{ color: '#9b0d0d', fontWeight: 700, textShadow: '0 0 1px #4a0000' }}>{m[1]}</span>);
    else out.push(<span key={k++} style={{ textDecoration: 'line-through', textDecorationThickness: '3px', textDecorationColor: '#1a1a1a', opacity: 0.75 }}>{m[2]}</span>);
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}
