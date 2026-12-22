// 햄찌 방탈출 화면(2026-12-15) — 테마 객체(src/escape/<테마>/index.js)를 받아 추락 연출 → 방 1·2·3 → 탈출 엔딩까지 그린다.
// - 방 그림의 물건을 누르면 햄찌가 걸어가고 확대 화면이 열린다. 가방(아래 줄): 한 번 누르면 고르기(물건에 대면 쓰기), 고른 걸 또 누르면 크게 보기. 쪽지는 바로 읽기.
// - 타이머: 방 안에서 화면이 보일 때만 줄어든다. 앱을 닫거나(숨김) 나가면 멈추고 남은 시간을 저장(onSave). 끝나면 그 방만 처음으로(쪽지는 남음).
// - 방에 처음 들어가면(방마다 한 번, flags seen_<방>) 방을 천천히 훑으며 이야기 한 줄(ROOMS[].goal) — 누르면 건너뜀.
// - 힌트(2026-12-19): 저승사자가 다음에 볼 물건 옆에 나타나 낫으로 가리킨다(물건은 빛나지 않음). 같은 단계에서 두 번째부터는 말풍선에 필요한 물건 그림(steps[].show).
//   확대 화면을 닫고 45초 동안 진전이 없으면 저절로(공짜), 위 줄 힌트 버튼을 누르면 바로(하나 씀). 햄찌는 눌러도 깜짝 놀라기만 한다(2026-12-22).
// - 보상: 마지막 문을 열면 onClear()(트랜잭션, 첫 탈출만 코인·뱃지). 위치는 left/top %(transform으로 자리 잡지 않음).
// - 테마가 loop면 시간이 다 돼도 창을 닫지 않고 그 방의 밤이 다시 시작된다(engine.resetRoom이 night·loop_<방>을 센다).
// - 테마가 Finale(결말 장면)을 주면 크레딧 전에 한 번 보여 주고, CreditsBg는 크레딧 뒤에 깐다. badEnd면 끝난 뒤 미니룸 햄찌가 엎어져 있다(onDown).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Box, Dialog } from '@mui/material';
import { newRun, cleanRun, roomOf, has as hasItem, flag as hasFlag, give as giveItem, take as takeItem, setFlag, resetRoom, nextRoom, hintTarget, hintsLeft, spendHint, fmtLeft, checkAnswer } from './engine';
import { ESC_KF, font, reduceMotion } from './style';
import { walkSprite } from '../lib/pixelSprites';
import useActFrame from '../hooks/useActFrame';
import { buzz, sfx, isMuted, setMuted } from './fx';

const KF = {
  ...ESC_KF,
  '@keyframes escQuake': { '0%,100%': { transform: 'translate(0,0)' }, '15%': { transform: 'translate(-6px,3px)' }, '30%': { transform: 'translate(5px,-4px)' }, '45%': { transform: 'translate(-4px,-2px)' }, '60%': { transform: 'translate(3px,4px)' }, '80%': { transform: 'translate(-2px,1px)' } },
  '@keyframes escScareIn': { '0%': { transform: 'scale(1.6)', opacity: 0 }, '12%': { transform: 'scale(1)', opacity: 1 }, '70%': { transform: 'scale(1.04)', opacity: 1 }, '100%': { transform: 'scale(1.1)', opacity: 0 } },
  '@keyframes escFlicker': { '0%,100%': { opacity: 0 }, '4%': { opacity: 0.55 }, '6%': { opacity: 0 }, '41%': { opacity: 0 }, '42%': { opacity: 0.35 }, '44%': { opacity: 0 }, '70%': { opacity: 0 }, '71%': { opacity: 0.7 }, '72%': { opacity: 0.1 }, '73%': { opacity: 0.6 }, '75%': { opacity: 0 } },
  '@keyframes escFall': { '0%': { transform: 'translateY(-30vh) rotate(0deg)' }, '100%': { transform: 'translateY(110vh) rotate(720deg)' } },
  '@keyframes escWallUp': { '0%': { transform: 'translateY(0)' }, '100%': { transform: 'translateY(-50%)' } },
  '@keyframes escBug': { '0%': { transform: 'translate(0,0) rotate(var(--r))' }, '100%': { transform: 'translate(var(--dx),var(--dy)) rotate(var(--r))' } },
  '@keyframes escWiggle': { '0%,100%': { transform: 'rotate(-8deg)' }, '50%': { transform: 'rotate(8deg)' } },
  '@keyframes escTremble': { '0%,100%': { transform: 'translateX(0)' }, '25%': { transform: 'translateX(-2px)' }, '75%': { transform: 'translateX(2px)' } },
  '@keyframes escGhost': { '0%,100%': { opacity: 0 }, '30%,60%': { opacity: 0.5 } },
  '@keyframes escBlink': { '0%,100%': { opacity: 1 }, '50%': { opacity: 0.25 } },
  '@keyframes escTitle': { '0%': { opacity: 0, letterSpacing: '0.6em' }, '25%,75%': { opacity: 1, letterSpacing: '0.2em' }, '100%': { opacity: 0 } },
  '@keyframes escReaper': { '0%': { opacity: 0, transform: 'translateY(-6%) scale(.55)' }, '35%': { opacity: 1 }, '70%': { transform: 'translateY(4%) scale(1.05)' }, '100%': { opacity: 1, transform: 'translateY(6%) scale(1.25)' } },
  '@keyframes escSwallow': { '0%': { opacity: 0 }, '60%': { opacity: 0 }, '75%': { opacity: 1 }, '100%': { opacity: 1 } },
  '@keyframes escBlurOut': { '0%': { filter: 'blur(0)', opacity: 0 }, '70%': { opacity: 0 }, '100%': { filter: 'blur(6px)', opacity: 1 } },
  '@keyframes escCredits': { '0%': { transform: 'translateY(0)' }, '100%': { transform: 'translateY(-100%)' } },
  '@keyframes escWhite': { '0%': { opacity: 0 }, '20%': { opacity: 1 }, '100%': { opacity: 0 } },
  '@keyframes escCarry': { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-3px)' } },
  '@keyframes escHeld': { '0%,100%': { boxShadow: '0 0 10px 1px #b51414, 0 6px 0 rgba(0,0,0,.6)' }, '50%': { boxShadow: '0 0 18px 4px #ff3a2a, 0 6px 0 rgba(0,0,0,.6)' } },
  '@keyframes escHeart': { '0%,100%': { transform: 'scale(1)' }, '12%': { transform: 'scale(1.14)' }, '24%': { transform: 'scale(1)' }, '36%': { transform: 'scale(1.08)' } },
  '@keyframes escPan': { '0%': { transform: 'scale(1.5) translate(15%,9%)' }, '38%': { transform: 'scale(1.5) translate(-15%,9%)' }, '62%': { transform: 'scale(1.5) translate(-8%,-12%)' }, '100%': { transform: 'scale(1) translate(0,0)' } },
  '@keyframes escRh': { '0%': { opacity: 0, transform: 'translateY(6px)' }, '14%,84%': { opacity: 1, transform: 'translateY(0)' }, '100%': { opacity: 0 } },
  '@keyframes escScythe': { '0%,100%': { transform: 'rotate(0deg)' }, '50%': { transform: 'rotate(-9deg)' } },
  '@keyframes escLand': { '0%': { transform: 'scale(1.1)' }, '30%': { transform: 'scale(.96) translateY(6px)' }, '100%': { transform: 'scale(1)' } },
};
const VW = 360, VH = 480;
const pct = (v, t) => `${(v / t) * 100}%`;
const IDLE_MS = 45000;   // 이만큼 진전이 없으면 저승사자 힌트(공짜)
const fresh = (theme, r) => r.room === 0 && !Object.keys(r.flags).length && !r.docs.length && !r.inv.length && r.left[0] === theme.rooms[0].time * 1000;

export default function EscapeDialog({ open, onClose, theme, initial, owner = '나', hamster = null, onSave, onClear, onDown, onWake, onExit }) {
  const reduce = reduceMotion();
  const T = theme.look;
  const [run, setRun] = useState(() => { const r = cleanRun(theme, initial); return r && !r.done ? r : newRun(theme); });
  const room = roomOf(theme, run);
  const [phase, setPhase] = useState(() => (fresh(theme, run) ? 'intro' : 'title'));
  const [zoom, setZoom] = useState(null);           // { obj } | { item }
  const [peek, setPeek] = useState(null);           // 확대 화면(자물쇠 등) 위에 겹쳐 보는 쪽지·물건 — 닫으면 밑의 장치가 입력하던 그대로 남아 있다
  const [sel, setSel] = useState(null);
  const [scare, setScare] = useState(null), [bugs, setBugs] = useState(null), [quake, setQuake] = useState(0), [toast, setToast] = useState(null);
  const [ham, setHam] = useState(() => ({ ...room.home, flip: false, walk: false, dur: 0 }));
  const [pose, setPose] = useState(null);
  const [rh, setRh] = useState(null);             // 저승사자 힌트 { target, lv, show, n }
  const hintLv = useRef({});                      // '방:물건' → 지금까지 보여 준 힌트 단계(1·2)
  const [result, setResult] = useState(null);
  const [stage, setStage] = useState(0);          // 남은 시간이 줄수록 0→3(방이 점점 이상해짐)
  const [credits, setCredits] = useState(false);  // 엔딩 크레딧이 끝났나
  const [finale, setFinale] = useState(false);    // 테마의 결말 장면(theme.Finale)을 다 봤나 — 오스테리아 '속은 결말'
  const endFinale = useCallback(() => setFinale(true), []);
  // 방 그림 상자: 남은 자리 안에 3:4로 꼭 맞게(px로 직접 — 폭이 좁은 폰에서 양옆이 잘리지 않게)
  const [stageEl, setStageEl] = useState(null), [box, setBox] = useState({ w: 0, h: 0 });
  useEffect(() => {
    if (!stageEl) return undefined;
    const fit = () => { const W = stageEl.clientWidth, H = stageEl.clientHeight; if (!W || !H) return; const w = Math.floor(Math.min(W, H * 0.75)); setBox({ w, h: Math.floor(w / 0.75) }); };
    fit(); const ro = new ResizeObserver(fit); ro.observe(stageEl); return () => ro.disconnect();
  }, [stageEl]);       // 엔딩: { first, coin }
  const leftRef = useRef(run.left[run.room]);
  const runRef = useRef(run);
  const seq = useRef(0), lastMove = useRef(0), timers = useRef([]), dirty = useRef(false), ended = useRef(false);
  const later = useCallback((fn, ms) => { const id = setTimeout(fn, ms); timers.current.push(id); return id; }, []);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // ── 저장 ──
  const snapshot = useCallback(() => { const r = runRef.current; return { ...r, left: r.left.map((v, i) => (i === r.room ? Math.round(leftRef.current) : v)) }; }, []);
  const save = useCallback(() => { dirty.current = false; if (!ended.current) onSave?.(snapshot()); }, [onSave, snapshot]);
  // 진행은 runRef가 늘 최신(바꿀 때 바로 넣는다) — 확대 화면이 그리는 도중에도, 연달아 누를 때도 같은 값을 본다
  const apply = useCallback((fn) => { const r = runRef.current, n = fn(r); if (n === r) return; runRef.current = n; dirty.current = true; lastMove.current = Date.now(); setRun(n); }, []);
  useEffect(() => { if (!dirty.current) return undefined; const t = setTimeout(save, 700); return () => clearTimeout(t); }, [run, save]);

  const running = open && phase === 'play';
  const [muted, setMutedS] = useState(isMuted);
  // 남은 시간이 35% 아래(stage 2~)면 심장 박동 — 마지막 단계는 더 빨리
  useEffect(() => {
    if (!running || stage < 2 || muted) return undefined;
    const id = setInterval(() => { if (!document.hidden) sfx('heart'); }, stage >= 3 ? 720 : 1100);
    return () => clearInterval(id);
  }, [running, stage, muted]);
  // ✕ = 저장하고 테마 고르기로(onExit). 시간 초과 연출 중엔 '방 처음으로'가 이미 저장돼 있어 덮어쓰지 않는다
  const close = () => { if (phase !== 'timeout') save(); onClose?.(); };
  const exit = () => { if (phase !== 'timeout') save(); (onExit ?? onClose)?.(); };
  const closeZoom = () => { setPeek(null); setZoom(null); };

  // ── 연출 ──
  const doScare = (kind) => { if (reduce) { setQuake((n) => n + 1); return; } setScare({ kind, n: ++seq.current }); setQuake((n) => n + 1); later(() => setScare(null), 900); };
  const doBugs = (kind) => { if (reduce) return; setBugs({ kind, n: ++seq.current }); later(() => setBugs(null), 2800); };
  const doQuake = () => setQuake((n) => n + 1);
  const say = (t) => { setToast({ t, n: ++seq.current }); later(() => setToast(null), 1700); };

  // ── 햄찌 ──
  const frame = useActFrame(ham.walk, pose, reduce);
  const hamSrc = (() => {
    if (hamster) return hamster(ham.walk ? frame : pose ? frame : null, ham.walk ? null : pose, false);
    return walkSprite('햄찌', false, ham.walk ? frame % 4 : 0);
  })();
  const walkTo = (at, then) => {
    const cur = ham, dx = at.x - cur.x, dy = at.y - cur.y, d = Math.hypot(dx, dy);
    const dur = reduce ? 0 : Math.min(650, d * 2.2);
    setPose(null);
    setHam({ x: at.x, y: at.y, flip: dx < -2 ? true : dx > 2 ? false : cur.flip, walk: dur > 0, dur });
    later(() => { setHam((h) => ({ ...h, walk: false })); then?.(); }, dur + 30);
  };

  // ── 힌트: 저승사자가 다음 물건 옆에서 낫으로 가리킨다 ──
  const doHint = (paid) => {
    const r = runRef.current;
    const t = hintTarget(theme, r);
    if (!t) return;
    if (paid) {
      if (rh || ham.walk) return;   // 이미 가리키는 중이면 또 쓰지 않는다
      if (hintsLeft(theme, r) <= 0) { setPose('shake'); later(() => setPose(null), 900); return; }
      apply(spendHint); closeZoom();
    }
    lastMove.current = Date.now();
    const key = `${r.room}:${t}`, lv = Math.min(2, (hintLv.current[key] ?? 0) + 1);
    hintLv.current[key] = lv;
    const step = roomOf(theme, r).steps.find((st) => st.target === t);
    const n = ++seq.current;
    setRh({ target: t, lv, show: lv >= 2 ? step?.show ?? null : null, n });
    later(() => setRh((h) => (h?.n === n ? null : h)), 5600);
    buzz('tap');
    const o = roomOf(theme, r).objects[t];
    setHam((h) => ({ ...h, flip: o.at.x < h.x }));
    setPose('surprise'); later(() => setPose(null), 1400);
  };
  // 방 첫 둘러보기 → 놀이
  const goPlay = () => {
    lastMove.current = Date.now();
    const r = runRef.current, id = roomOf(theme, r).id;
    setPhase(r.flags[`seen_${id}`] ? 'play' : 'look');
  };
  const endLook = () => {
    if (phase !== 'look') return;
    const id = roomOf(theme, runRef.current).id;
    apply((r) => setFlag(r, `seen_${id}`));
    setPhase('play');
  };

  // ── 물건 누르기 ──
  const sceneRef = useRef(null);
  const wobble = (id) => {
    buzz('tap');
    if (reduce) return;
    const el = sceneRef.current?.querySelector(`[data-o="${id}"]`);
    // 개별 translate 속성은 SVG transform 속성과 겹쳐 쌓인다(자리를 덮어쓰지 않음). 못 하면 흔들림만 빠진다.
    try { el?.animate?.([{ translate: '0 0' }, { translate: '-1.6px 0' }, { translate: '1.4px 0' }, { translate: '-0.8px 0' }, { translate: '0 0' }], { duration: 280, easing: 'ease-out' }); } catch { /* 없음 */ }
  };
  const tapObj = (id) => {
    if (phase !== 'play' || ham.walk) return;
    setRh(null);
    wobble(id);
    const o = room.objects[id];
    const inst = theme.instant?.[room.id]?.[id];
    walkTo(o.at, () => { if (inst) inst(api); else setZoom({ obj: id }); });
  };
  const api = {
    run, owner, reduce, sel,
    has: (id) => hasItem(runRef.current, id), flag: (k) => hasFlag(runRef.current, k), val: (k) => runRef.current.flags[k],
    set: (k, v = 1) => apply((r) => setFlag(r, k, v)),
    give: (id) => { if (hasItem(runRef.current, id)) return; apply((r) => giveItem(theme, r, id)); say(theme.items[id]?.name ?? ''); },
    take: (id) => { apply((r) => takeItem(r, id)); if (sel === id) setSel(null); },
    useSel: (id) => { if (sel === id) { setSel(null); return true; } return false; },
    check: (key, input) => checkAnswer(theme, key, input),
    scare: doScare, bugs: doBugs, quake: doQuake,
    read: (id) => viewItem(id),
    close: closeZoom,
    fail: () => { leftRef.current = 0; },   // 스스로 '실패'하는 길(끝나지 않는 등대의 나가는 문) — 타이머가 바로 시간 초과로 넘긴다
    ham: (p, f = 0) => (hamster ? hamster(f, p, false) : walkSprite('햄찌', false, 0)),
  };

  // ── 방 넘어가기·시간 초과·엔딩 ──
  const exitFlag = `${room.id}.exit`;
  const exited = !!run.flags[exitFlag];
  const exitGone = useRef(-1);   // 이 방의 나가기 연출을 이미 시작했나(저장된 진행을 이어 열 때도 한 번)
  useEffect(() => {
    if (!exited || phase !== 'play' || exitGone.current === run.room) return;
    exitGone.current = run.room;
    later(() => { closeZoom(); setSel(null); }, 0);
    later(() => sfx('door'), 250);
    const last = run.room >= theme.rooms.length - 1;
    const door = Object.entries(room.objects).find(([k]) => ['hatch', 'door'].includes(k))?.[1];
    later(() => walkTo(door?.at ?? room.home, () => setPhase(last ? 'ending' : 'leave')), 300);
  }, [exited, phase]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (phase === 'leave') {
      later(() => {
        const n = nextRoom(theme, runRef.current);
        leftRef.current = n.left[n.room];
        apply(() => n); runRef.current = n;
        setHam({ ...theme.rooms[n.room].home, flip: false, walk: false, dur: 0 });
        setPhase('title');
      }, reduce ? 200 : 1300);
    }
    if (phase === 'title') later(goPlay, reduce ? 600 : 2300);
    if (phase === 'look') later(endLook, reduce ? 2600 : 6200);
    if (phase === 'intro') later(() => setPhase('title'), reduce ? 400 : 4600);
    if (phase === 'ending') {
      save(); ended.current = true;
      Promise.resolve(onClear?.()).then((res) => {
        setResult(res ?? { first: false });
        const n = { ...newRun(theme) };
        onSave?.(n);
      }).catch(() => setResult({ first: false, error: true }));
    }
  }, [phase]);   // eslint-disable-line react-hooks/exhaustive-deps
  const timeUp = () => {
    sfx('doom'); closeZoom(); setSel(null); setPhase('timeout');
    const n0 = resetRoom(theme, runRef.current); onSave?.({ ...n0, left: n0.left });
    if (onDown && !theme.loop) { later(() => { const n = resetRoom(theme, runRef.current); leftRef.current = n.left[n.room]; apply(() => n); runRef.current = n; dirty.current = false; ended.current = true; onDown(); onClose?.(); }, reduce ? 1200 : 5600); return; }
    later(() => {
      const n = resetRoom(theme, runRef.current);
      leftRef.current = n.left[n.room]; apply(() => n); runRef.current = n;
      setHam({ ...roomOf(theme, n).home, flip: false, walk: false, dur: 0 });
      setPhase('title');
    }, reduce ? 800 : 3000);
  };

  // ── 타이머(화면이 보이고 방 안에 있을 때만) ──
    useEffect(() => {
    if (!running) return undefined;
    if (!zoom) lastMove.current = Date.now();   // 저절로 힌트는 확대 화면을 닫은 뒤부터 센다
    let last = performance.now(), sinceSave = 0;
    const id = setInterval(() => {
      const now = performance.now(), dt = now - last; last = now;
      if (document.hidden) return;
      leftRef.current = Math.max(0, leftRef.current - Math.min(dt, 1000));
      sinceSave += dt;
      if (sinceSave > 15000) { sinceSave = 0; save(); }
      const fr = leftRef.current / (theme.rooms[runRef.current.room].time * 1000), st = fr > 0.6 ? 0 : fr > 0.35 ? 1 : fr > 0.15 ? 2 : 3;
      setStage((v) => { if (v === st) return v; if (st > v) { setQuake((n) => n + 1); buzz('bad', 'quake'); } return st; });
      if (leftRef.current <= 0) { clearInterval(id); timeUp(); }
      else if (Date.now() - lastMove.current > (theme.idleMs ?? IDLE_MS) && !zoom) doHint(false);
    }, 250);
    const vis = () => { if (document.hidden) save(); else last = performance.now(); };
    document.addEventListener('visibilitychange', vis);
    window.addEventListener('pagehide', save);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', vis); window.removeEventListener('pagehide', save); };
  }, [running, zoom]);   // eslint-disable-line react-hooks/exhaustive-deps
  const Scene = theme.scenes[room.id];
  const Zoom = zoom?.obj ? theme.zooms[room.id]?.[zoom.obj] : null;
  const inv = [...run.inv, ...run.docs];   // 쓰는 물건이 앞(쪽지가 쌓여도 화면 밖으로 안 밀리게)
  const viewItem = (id) => (zoom?.obj ? setPeek(id) : setZoom({ item: id }));
  const hl = hintsLeft(theme, run);
  const sceneEl = <Scene run={run} reduce={reduce} look={ham.x} stage={stage} />;   // 방 그림은 memo라 run·위치가 바뀔 때만 다시 그린다

  return (
    <Dialog open={open} onClose={exit} fullScreen transitionDuration={0} PaperProps={{ sx: { bgcolor: T.bg, backgroundImage: 'none', color: T.text, overflow: 'hidden' } }}>
      <Box sx={{ ...KF, position: 'relative', display: 'flex', flexDirection: 'column', height: '100%', pt: 'env(safe-area-inset-top)', boxSizing: 'border-box', userSelect: 'none', WebkitUserSelect: 'none', fontFamily: font }}>
        {/* 위: 나가기 · 방 · 힌트 · 남은 시간 · 소리(확대 화면에서도 그대로 보인다) */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: '6px', height: 48, px: '6px', flexShrink: 0 }}>
          <Box component="button" type="button" onClick={exit} aria-label="나가기" sx={{ width: 44, height: 44, flexShrink: 0, border: 'none', bgcolor: 'transparent', color: T.muted, fontSize: '1.3rem', cursor: 'pointer', p: 0 }}>✕</Box>
          <Box sx={{ flex: 1, minWidth: 0, fontFamily: "'Noto Sans KR',sans-serif", fontWeight: 700, fontSize: '0.82rem', color: T.muted, letterSpacing: '0.06em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{room.no} · {room.name}</Box>
          <Box component="button" type="button" data-esc-hint="1" aria-label={`힌트 ${hl}번 남음`} disabled={!hl} onClick={() => { if (phase === 'play') doHint(true); }}
            sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px', minWidth: 56, height: 44, flexShrink: 0, px: '10px', borderRadius: '22px', border: '1.5px solid rgba(255,255,255,.22)', bgcolor: 'rgba(255,255,255,.1)', fontFamily: font, fontSize: '0.95rem', fontWeight: 800, color: hl ? T.text : T.muted, opacity: hl ? 1 : 0.45, whiteSpace: 'nowrap', cursor: hl ? 'pointer' : 'default', WebkitTapHighlightColor: 'transparent' }}>
            <span style={{ filter: hl ? 'none' : 'grayscale(1)' }}>{theme.hintIcon ?? '🕯️'}</span>{hl}
          </Box>
          <Approach stage={stage} reduce={reduce} running={running} Fig={theme.ApproachFig} />
          <TimerText init={run.left[run.room]} leftRef={leftRef} running={running} accent={T.accent} phase={phase} stage={stage} />
          <Box component="button" type="button" onClick={() => { const m = !muted; setMuted(m); setMutedS(m); if (!m) sfx('tap'); }} aria-label={muted ? '소리 켜기' : '소리 끄기'} aria-pressed={!muted} sx={{ width: 44, height: 44, flexShrink: 0, border: 'none', bgcolor: 'transparent', color: T.muted, fontSize: '1.05rem', cursor: 'pointer', opacity: muted ? 0.45 : 0.85, p: 0 }}>{muted ? '🔇' : '🔊'}</Box>
        </Box>
        {/* 방 */}
        <Box ref={setStageEl} sx={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
          <Box key={`q${quake}`} sx={{ position: 'relative', width: box.w, height: box.h, flexShrink: 0, overflow: 'hidden', animation: quake && !reduce ? 'escQuake .45s ease-in-out' : undefined }}>
            <Box ref={sceneRef} sx={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: '4px', animation: phase === 'look' && !reduce ? 'escPan 6s ease-in-out both' : undefined }}>
              {sceneEl}
              {/* 깜빡이는 불 */}
              {!reduce && <Box sx={{ position: 'absolute', inset: 0, bgcolor: '#000', pointerEvents: 'none', animation: `escFlicker ${7 + run.room * 1.5}s steps(1) infinite` }} />}
              <Ghosts roomId={room.id} at={theme.ghostAt} Fig={theme.Ghost} reduce={reduce} active={phase === 'play'} />
              {/* 누르는 자리 */}
              {Object.entries(room.objects).map(([id, o]) => (
                <Box key={id} role="button" aria-label={id} data-esc-obj={id} onClick={() => tapObj(id)}
                  sx={{ position: 'absolute', left: pct(o.rect[0], VW), top: pct(o.rect[1], VH), width: pct(o.rect[2], VW), height: pct(o.rect[3], VH), cursor: 'pointer', borderRadius: '10px', WebkitTapHighlightColor: 'transparent', zIndex: 2,
                    }} />
              ))}
              {/* 햄찌(누르는 자리 zIndex 2보다 아래 — 겹치면 뒤 물건이 눌린다) */}
              {phase !== 'intro' && (
                <Box role="button" aria-label="햄찌" data-esc-ham="1" onClick={() => { if (phase !== 'play' || ham.walk || pose) return; buzz('tap'); setPose('surprise'); later(() => setPose(null), 900); }}
                  sx={{ position: 'absolute', left: pct(ham.x - 22, VW), top: pct(ham.y - 44, VH), width: pct(44, VW), height: pct(44, VH), zIndex: 1, cursor: 'pointer', transition: `left ${ham.dur}ms linear, top ${ham.dur}ms linear`,
                    opacity: phase === 'leave' ? 0 : 1 }}>
                  <Box aria-hidden="true" sx={{ position: 'absolute', left: '-40%', right: '-40%', bottom: '-30%', height: '70%', borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(255,214,160,.16), transparent)', pointerEvents: 'none' }} />
                  <Box sx={{ position: 'absolute', left: '8%', right: '8%', bottom: '-4%', height: '16%', borderRadius: '50%', bgcolor: 'rgba(0,0,0,.55)' }} />
                  <Box sx={{ width: '100%', height: '100%', animation: pose === 'surprise' && !reduce ? 'escTremble .12s linear infinite' : undefined }}>
                    {hamSrc && <Box component="img" src={hamSrc} alt="" draggable={false} sx={{ width: '100%', height: '100%', imageRendering: 'pixelated', display: 'block', ...(ham.flip ? { scale: '-1 1' } : {}) }} />}
                  </Box>
                  {sel && pose !== 'surprise' && (
                    <Box aria-hidden="true" sx={{ position: 'absolute', left: '50%', top: '-46%', width: 26, height: 26, ml: '-13px', p: '3px', boxSizing: 'border-box', borderRadius: '50%', bgcolor: 'rgba(12,6,5,.85)', border: `1.5px solid ${T.accent}`, boxShadow: `0 0 8px ${T.accent}`, animation: reduce ? undefined : 'escCarry 1.6s ease-in-out infinite' }}>
                      <theme.ItemIcon id={sel} />
                    </Box>
                  )}
                  {pose === 'surprise' && <Box sx={{ position: 'absolute', left: '50%', top: '-34%', width: 20, ml: '-10px', textAlign: 'center', fontSize: '1rem', color: '#ff4a4a', fontWeight: 900, textShadow: '0 0 6px #000' }}>!</Box>}
                </Box>
              )}
              {phase === 'play' && rh && <ReaperHint key={rh.n} hint={rh} rect={room.objects[rh.target]?.hint ?? room.objects[rh.target]?.rect} theme={theme} reduce={reduce} />}
              {phase === 'play' && <LastTen leftRef={leftRef} reduce={reduce} />}
              {phase === 'timeout' && <ReaperScene theme={theme} reduce={reduce} hamX={ham.x} hamY={ham.y} />}
              {/* 방 넘어갈 때 어둠 */}
              {phase === 'leave' && <Box sx={{ position: 'absolute', inset: 0, bgcolor: '#000', zIndex: 6, animation: reduce ? undefined : 'escFade 1.2s ease-in both' }} />}
            </Box>
          </Box>
        </Box>
        {phase === 'look' && (
          <Box onClick={endLook} sx={{ position: 'absolute', inset: 0, zIndex: 34, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', pb: 'calc(104px + env(safe-area-inset-bottom))', background: 'linear-gradient(180deg, rgba(0,0,0,.55), transparent 22%, transparent 62%, rgba(0,0,0,.8))' }}>
            {room.goal && <Box sx={{ mx: '22px', px: '16px', py: '10px', borderRadius: '6px', bgcolor: 'rgba(8,4,4,.82)', borderLeft: `3px solid ${T.accent}`, fontFamily: "'Noto Serif KR',serif", fontSize: '1.02rem', lineHeight: 1.6, color: T.text, textAlign: 'center', wordBreak: 'keep-all', animation: reduce ? undefined : 'escFade 1.2s ease-out .5s both' }}>{room.goal}</Box>}
          </Box>
        )}
        {/* 가방 */}
        <Box sx={{ flexShrink: 0, position: 'relative', zIndex: 20, height: 78, pb: 'env(safe-area-inset-bottom)', display: 'flex', alignItems: 'center', gap: '6px', px: '8px', overflowX: 'auto', bgcolor: 'rgba(20,12,10,.96)', borderTop: '1px solid #2a1a16' }}>
          {inv.length === 0 && <Box sx={{ flex: 1 }} />}
          {inv.map((id) => {
            const it = theme.items[id], on = sel === id;
            return (
              <Box key={id} component="button" type="button" aria-label={`${it.name}${on ? ', 고름' : ''}`} aria-pressed={on} data-esc-inv={id}
                onClick={() => { buzz('tap'); if (it.doc) { setSel(null); viewItem(id); return; } if (on) viewItem(id); else setSel(id); }}
                sx={{ flexShrink: 0, position: 'relative', top: on ? -7 : 0, width: on ? 64 : 58, height: on ? 64 : 58, p: '6px', boxSizing: 'border-box', borderRadius: '10px', cursor: 'pointer', border: `2px solid ${on ? '#ff5a4a' : '#3a2a24'}`, bgcolor: on ? 'rgba(181,20,20,.28)' : '#120c0a', boxShadow: on ? `0 0 14px 2px ${T.accent}, 0 6px 0 rgba(0,0,0,.6)` : 'none', transition: 'top .15s, width .15s, height .15s', animation: on && !reduce ? 'escHeld 1.4s ease-in-out infinite' : undefined }}>
                <theme.ItemIcon id={id} />
              </Box>
            );
          })}
        </Box>
        {/* 고른 물건: 이름 + 크게 보기 */}
        {sel && !peek && zoom?.item !== sel && phase === 'play' && (
          <Box component="button" type="button" data-esc-look="1" aria-label={`${theme.items[sel].name} 크게 보기`} onClick={() => { buzz('tap'); viewItem(sel); }}
            sx={{ position: 'absolute', right: 14, bottom: 'calc(96px + env(safe-area-inset-bottom))', zIndex: 21, display: 'flex', alignItems: 'center', gap: '8px', height: 44, maxWidth: '58%', px: '14px', borderRadius: '22px', border: `1.5px solid ${T.accent}`, bgcolor: 'rgba(12,6,5,.94)', color: T.text, fontFamily: font, fontWeight: 700, fontSize: '0.92rem', whiteSpace: 'nowrap', cursor: 'pointer', WebkitTapHighlightColor: 'transparent' }}>
            {theme.items[sel].name}<span aria-hidden="true">🔍</span>
          </Box>
        )}
        {/* 확대 화면 */}
        {zoom && (
          <Box sx={{ position: 'absolute', left: 0, right: 0, top: 'calc(48px + env(safe-area-inset-top))', bottom: 'calc(78px + env(safe-area-inset-bottom))', zIndex: 15, bgcolor: '#030202', backgroundImage: 'radial-gradient(ellipse at 50% 45%, rgba(70,40,28,.35) 0%, rgba(20,10,8,.2) 45%, #000 85%), repeating-linear-gradient(17deg, rgba(255,255,255,.018) 0 2px, transparent 2px 5px)', display: 'flex', flexDirection: 'column', animation: reduce ? undefined : 'escFade .18s ease-out' }}>
            <Box sx={{ height: 8, flexShrink: 0 }} />
            <Box key={`${zoom.obj ?? zoom.item}`} sx={{ flex: 1, minHeight: 0, overflowY: 'auto', px: '16px', pb: '18px', display: 'flex', flexDirection: 'column', alignItems: 'center', '& > *': { my: 'auto', flexShrink: 0 } }}>
              {Zoom ? <Zoom api={api} /> : zoom.item ? <theme.ItemView api={api} id={zoom.item} /> : null}
            </Box>
            {/* 뒤로(닫기): 왼쪽 아래, 엄지가 닿는 자리에 크게(2026-12-16 사용자 요청) */}
            <Box sx={{ position: 'relative', zIndex: 1, display: 'flex', px: '14px', pb: '12px', flexShrink: 0 }}>
              <Box component="button" type="button" onClick={closeZoom} aria-label="뒤로"
                sx={{ display: 'flex', alignItems: 'center', gap: '8px', height: 56, minWidth: 128, px: '20px', borderRadius: '28px', border: '2px solid #4a3530', bgcolor: 'rgba(30,18,16,.92)', color: T.text, fontWeight: 700, fontSize: '1.1rem', cursor: 'pointer', boxShadow: '0 4px 0 rgba(0,0,0,.5)', WebkitTapHighlightColor: 'transparent', '&:active': { transform: 'translateY(2px)', boxShadow: '0 2px 0 rgba(0,0,0,.5)' } }}>
                <Box component="span" aria-hidden="true" sx={{ fontSize: '1.3rem', lineHeight: 1 }}>◀</Box>뒤로
              </Box>
            </Box>
            <Box aria-hidden="true" sx={{ position: 'absolute', inset: 0, pointerEvents: 'none', boxShadow: 'inset 0 0 90px 30px rgba(0,0,0,.85)', background: 'linear-gradient(180deg, rgba(0,0,0,.35), transparent 22%, transparent 78%, rgba(30,0,0,.4))' }} />
          </Box>
        )}
        {/* 겹쳐 보기: 장치 위에 쪽지·물건을 띄운다(밑의 확대 화면은 그대로 남아 입력하던 값이 지워지지 않는다) */}
        {peek && (
          <Box sx={{ position: 'absolute', left: 0, right: 0, top: 'calc(48px + env(safe-area-inset-top))', bottom: 'calc(78px + env(safe-area-inset-bottom))', zIndex: 16, bgcolor: 'rgba(3,2,2,.96)', display: 'flex', flexDirection: 'column', pt: '8px', animation: reduce ? undefined : 'escFade .15s ease-out' }}>
            <Box key={peek} sx={{ flex: 1, minHeight: 0, overflowY: 'auto', px: '12px', pb: '14px', display: 'flex', flexDirection: 'column', alignItems: 'center', '& > *': { my: 'auto', flexShrink: 0 } }}>
              <theme.ItemView api={api} id={peek} />
            </Box>
            <Box sx={{ display: 'flex', px: '14px', pb: '12px', flexShrink: 0 }}>
              <Box component="button" type="button" onClick={() => setPeek(null)} aria-label="뒤로"
                sx={{ display: 'flex', alignItems: 'center', gap: '8px', height: 56, minWidth: 128, px: '20px', borderRadius: '28px', border: '2px solid #4a3530', bgcolor: 'rgba(30,18,16,.92)', color: T.text, fontWeight: 700, fontSize: '1.1rem', cursor: 'pointer', boxShadow: '0 4px 0 rgba(0,0,0,.5)', WebkitTapHighlightColor: 'transparent' }}>
                <Box component="span" aria-hidden="true" sx={{ fontSize: '1.3rem', lineHeight: 1 }}>◀</Box>뒤로
              </Box>
            </Box>
          </Box>
        )}
        {/* 주운 물건 */}
        {toast && <Box key={toast.n} role="status" sx={{ position: 'absolute', left: 0, right: 0, mx: 'auto', width: 'fit-content', bottom: 'calc(92px + env(safe-area-inset-bottom))', zIndex: 30, px: '14px', py: '8px', borderRadius: '12px', bgcolor: 'rgba(40,10,10,.92)', border: `1px solid ${T.accent}`, color: '#f1e4dc', fontWeight: 700, fontSize: '0.86rem', animation: reduce ? undefined : 'escPop .25s ease-out' }}>＋ {toast.t}</Box>}
        {/* 벌레 떼 */}
        {bugs && <Bugs key={bugs.n} kind={bugs.kind} />}
        {/* 깜짝 */}
        {scare && <Box key={scare.n} sx={{ position: 'absolute', inset: 0, zIndex: 40, pointerEvents: 'none', animation: 'escScareIn .9s ease-out forwards' }}><theme.ScareFace kind={scare.kind} /></Box>}
        {/* 추락 */}
        {phase === 'intro' && <Fall words={theme.fall} hamSrc={hamster ? hamster(frame, 'surprise', false) : walkSprite('햄찌', false, 0)} onSkip={() => setPhase('title')} reduce={reduce} />}
        {/* 방 제목 */}
        {phase === 'title' && (
          <Box onClick={goPlay} sx={{ position: 'absolute', inset: 0, zIndex: 35, bgcolor: '#000', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '10px', animation: reduce ? undefined : 'escFade .4s ease-out' }}>
            <Box sx={{ fontFamily: "'Noto Serif KR',serif", fontSize: '3.2rem', color: T.accent, textShadow: `0 0 18px ${T.accent}`, animation: reduce ? undefined : 'escTitle 2.3s ease-in-out both' }}>{room.no}</Box>
            <Box sx={{ fontWeight: 700, fontSize: '1.05rem', color: T.text, animation: reduce ? undefined : 'escTitle 2.3s ease-in-out both' }}>{room.name}</Box>
            {theme.titleNote && <Box sx={{ fontFamily: "'Noto Serif KR',serif", fontSize: '0.95rem', color: T.muted }}>{theme.titleNote(run)}</Box>}
            <Box sx={{ fontFamily: 'monospace', fontSize: '0.9rem', color: T.muted }}>{fmtLeft(run.left[run.room])}</Box>
          </Box>
        )}
        {phase === 'ending' && (theme.Finale && !finale
          ? <theme.Finale reduce={reduce} skip={!!result && !result.first} onEnd={endFinale} hamSrc={(p, f) => (hamster ? hamster(f ?? 0, p, false) : walkSprite('햄찌', false, 0))} />
          : !credits
          ? <Credits theme={theme} owner={owner} result={result} reduce={reduce} onEnd={() => setCredits(true)} />
          : <Ending theme={theme} result={result} onDone={() => { close(); (theme.badEnd ? onDown : onWake)?.(); }} reduce={reduce} />)}
      </Box>
    </Dialog>
  );
}

// 저승사자 힌트: 물건 옆(자리가 나는 쪽)에 반투명하게 서서 낫 끝으로 물건을 가리킨다. 두 번째부터는 가까이 + 말풍선에 필요한 물건 그림.
function ReaperHint({ hint, rect, theme, reduce }) {
  if (!rect) return null;
  const [x, y, w, h] = rect, near = hint.lv >= 2, W = near ? 54 : 46, H = near ? 75 : 64;
  const right = x + w + W + 4 <= VW;
  const gap = near ? -16 : 4;
  const lx = right ? x + w + gap : x - W - gap;
  const ty = Math.max(30, Math.min(VH - H - 4, y + h / 2 - H / 2));
  return (
    <Box aria-hidden="true" sx={{ position: 'absolute', left: pct(lx, VW), top: pct(ty, VH), width: pct(W, VW), height: pct(H, VH), zIndex: 4, pointerEvents: 'none', opacity: near ? 0.92 : 0.7, animation: reduce ? undefined : 'escRh 5.6s ease-in-out both' }}>
      {theme.HintFig ? <Box sx={{ width: '100%', height: '100%', ...(right ? {} : { scale: '-1 1' }) }}><theme.HintFig /></Box> : <svg viewBox="0 0 46 64" width="100%" height="100%" style={{ display: 'block', overflow: 'visible', ...(right ? {} : { scale: '-1 1' }) }}>
        {/* 낫: 자루는 몸 앞, 날 끝이 물건 쪽(왼쪽) */}
        <g style={{ transformOrigin: '30px 56px', animation: reduce ? undefined : 'escScythe 1.1s ease-in-out infinite' }}>
          <path d="M31 60 L14 8" stroke="#5a4636" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M14 8 q-12 -2 -16 10 q8 -6 17 -4z" fill="#c9ccc8" stroke="#555" strokeWidth=".8" />
        </g>
        <path d="M23 6 q-13 3 -14 20 l-4 36 h36 l-4 -36 q-1 -17 -14 -20z" fill="#140c0e" stroke="#5a1a1a" strokeWidth="1.2" />
        <path d="M23 10 q-8 2 -8 12 q8 6 16 0 q0 -10 -8 -12z" fill="#000" />
        <ellipse cx="19.6" cy="18" rx="1.6" ry="1.1" fill="#ff2a2a" /><ellipse cx="26.4" cy="18" rx="1.6" ry="1.1" fill="#ff2a2a" />
        <path d="M11 34 q-6 4 -4 10" stroke="#140c0e" strokeWidth="4" strokeLinecap="round" fill="none" />
      </svg>}
      {hint.show && (
        <Box sx={{ position: 'absolute', left: '50%', bottom: '100%', width: 40, height: 40, ml: '-20px', mb: '4px', p: '5px', boxSizing: 'border-box', borderRadius: '12px', bgcolor: 'rgba(232,224,210,.92)', border: '1.5px solid #5a1a1a' }}>
          <theme.ItemIcon id={hint.show} />
          <Box sx={{ position: 'absolute', left: '50%', top: '100%', ml: '-5px', width: 0, height: 0, borderLeft: '5px solid transparent', borderRight: '5px solid transparent', borderTop: '6px solid rgba(232,224,210,.92)' }} />
        </Box>
      )}
    </Box>
  );
}

// 남은 시간 옆의 저승사자: 시간이 줄수록(stage 0~3) 한 걸음씩 다가온다 — 시간이 다 되면 그게 온다(ReaperScene)
function Approach({ stage, reduce, running, Fig }) {
  const h = (Fig ? [23, 25, 27.5, 30] : [14, 18, 23, 28])[stage] ?? 14, o = (Fig ? [1, 1, 1, 1] : [0.35, 0.55, 0.8, 1])[stage] ?? 0.35;
  return (
    <Box aria-hidden="true" sx={{ width: Fig ? 30 : 26, height: 30, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', opacity: running ? o : 0.25, transition: 'opacity .6s' }}>
      {Fig ? (
        <Box sx={{ width: h * 0.84, height: h, transition: 'width .6s, height .6s', filter: stage >= 2 ? 'drop-shadow(0 0 3px rgba(200,20,20,.7))' : undefined, animation: !reduce && stage >= 2 ? 'escTremble .5s linear infinite' : undefined }}><Fig stage={stage} /></Box>
      ) : (
      <svg viewBox="0 0 20 28" width={h * 0.72} height={h} style={{ display: 'block', transition: 'width .6s, height .6s', filter: stage >= 2 ? 'drop-shadow(0 0 3px rgba(200,20,20,.7))' : undefined, animation: !reduce && stage >= 2 ? 'escTremble .5s linear infinite' : undefined }}>
        <path d="M10 1 q-8 2 -8 12 v15 h16 v-15 q0 -10 -8 -12z" fill="#2b2124" stroke="#8a2626" strokeWidth="1.2" />
        <ellipse cx="7.4" cy="11" rx="1.3" ry=".9" fill={stage >= 2 ? '#ff2a2a' : '#9a2a2a'} /><ellipse cx="12.6" cy="11" rx="1.3" ry=".9" fill={stage >= 2 ? '#ff2a2a' : '#9a2a2a'} />
      </svg>
      )}
    </Box>
  );
}

// 남은 시간(자기 혼자 1초마다 다시 그림 — 방 전체는 안 다시 그린다)
function TimerText({ init, leftRef, running, accent, phase, stage = 0 }) {
  const [s, setS] = useState(() => Math.ceil(init / 1000));
  useEffect(() => { const id = setInterval(() => setS(Math.ceil(leftRef.current / 1000)), 250); return () => clearInterval(id); }, [leftRef, phase]);
  const low = s <= 60 || stage >= 3;
  return (
    <Box aria-label={`남은 시간 ${fmtLeft(s * 1000)}`} sx={{ minWidth: 62, textAlign: 'right', fontFamily: "'Courier New',monospace", fontWeight: 700, fontSize: '1.05rem', color: low ? accent : '#cfc6bc', textShadow: low ? `0 0 8px ${accent}` : 'none', opacity: running ? 1 : 0.55, animation: running ? (low ? 'escBlink 1s steps(1) infinite' : stage >= 2 ? 'escHeart 1.1s ease-in-out infinite' : undefined) : undefined }}>
      {fmtLeft(s * 1000)}
    </Box>
  );
}

// 가끔 스치는 그림자(방마다 자리 다름)
const GHOST_AT = { r1: [[150, 40, 60, 110], [8, 300, 50, 120]], r2: [[20, 236, 60, 130], [276, 100, 60, 150]], r3: [[30, 120, 70, 150], [230, 180, 60, 120]] };
function Ghosts({ roomId, at, Fig, reduce, active }) {
  const [g, setG] = useState(null);
  useEffect(() => {
    if (reduce || !active) return undefined;
    let t;
    const loop = () => { t = setTimeout(() => { const list = (at ?? GHOST_AT)[roomId] ?? []; setG({ at: list[Math.floor(Math.random() * list.length)], n: Date.now() }); t = setTimeout(() => { setG(null); loop(); }, 650); }, 18000 + Math.random() * 22000); };
    loop();
    return () => clearTimeout(t);
  }, [roomId, at, reduce, active]);
  if (!g?.at) return null;
  const [x, y, w, h] = g.at;
  return (
    <Box key={g.n} sx={{ position: 'absolute', left: pct(x, VW), top: pct(y, VH), width: pct(w, VW), height: pct(h, VH), pointerEvents: 'none', zIndex: 1, animation: 'escGhost .65s ease-in-out both' }}>
      {Fig ? <Fig /> : <svg viewBox="0 0 60 120" width="100%" height="100%" preserveAspectRatio="none"><path d="M8 120 L12 40 q18 -44 36 0 L52 120z" fill="#000" /><ellipse cx="23" cy="34" rx="3" ry="2" fill="#fff" /><ellipse cx="37" cy="34" rx="3" ry="2" fill="#fff" /></svg>}
    </Box>
  );
}

// 벌레 떼(바퀴벌레·거미·구더기)
function Bugs({ kind }) {
  const list = useMemo(() => Array.from({ length: kind === 'maggot' ? 26 : 22 }, (_, i) => {
    const fromLeft = i % 2 === 0, y = 8 + ((i * 37) % 84);
    return { i, x: fromLeft ? -12 : 108, y, dx: fromLeft ? '125vw' : '-125vw', dy: `${((i * 23) % 40) - 20}vh`, r: fromLeft ? 0 : 180, d: 0.9 + ((i * 7) % 10) / 10, dl: ((i * 13) % 10) / 12, s: 0.8 + ((i * 11) % 6) / 8 };
  }), [kind]);
  return (
    <Box sx={{ position: 'absolute', inset: 0, zIndex: 32, pointerEvents: 'none', overflow: 'hidden' }}>
      {list.map((b) => (
        <Box key={b.i} sx={{ position: 'absolute', left: `${b.x}%`, top: `${b.y}%`, width: 30 * b.s, height: 18 * b.s, '--dx': kind === 'maggot' ? '0px' : b.dx, '--dy': kind === 'maggot' ? '30vh' : b.dy, '--r': `${kind === 'maggot' ? 90 : b.r}deg`, animation: `escBug ${kind === 'maggot' ? b.d * 2.2 : b.d}s linear ${b.dl}s both` }}>
          <svg viewBox="-20 -12 40 24" width="100%" height="100%">
            {kind === 'roach' && <g><path d="M-7 -3 L-11 -9 M-7 3 L-11 9 M0 -4 L-2 -11 M0 4 L-2 11 M6 -3 L9 -10 M6 3 L9 10" stroke="#1b0f05" strokeWidth="1.2" /><ellipse rx="9" ry="5" fill="#3a2410" /><circle cx="9.5" r="2.6" fill="#1d1107" /><path d="M11 -1 Q17 -7 20 -4 M11 1 Q17 7 20 4" stroke="#1d1107" strokeWidth=".8" fill="none" /></g>}
            {kind === 'spider' && <g stroke="#0d0d0d" strokeWidth="1.6" fill="#0d0d0d"><circle r="5" /><circle cx="6" r="3" />{[-1, 1].map((s) => [-6, -2, 2, 6].map((x) => <path key={`${s}${x}`} d={`M${x / 2} 0 q${x} ${s * 8} ${x * 1.6} ${s * 11}`} fill="none" />))}</g>}
            {kind === 'maggot' && <g><ellipse rx="9" ry="3.6" fill="#ece4cc" /><path d="M-6 -3 v6 M-2 -3.4 v7 M2 -3.4 v7 M6 -3 v6" stroke="#c9bf9e" strokeWidth=".8" /></g>}
          </svg>
        </Box>
      ))}
    </Box>
  );
}

// 추락 연출: 할퀸 벽·낙서가 위로 스쳐 가고 햄찌가 빙글빙글 떨어진다 → 쿵
function Fall({ words = ['나가게 해 줘', '444', '돌아가', '엄마 아니야', '살려 줘', '444', '여기 있어'], hamSrc, onSkip, reduce }) {
  return (
    <Box onClick={onSkip} sx={{ position: 'absolute', inset: 0, zIndex: 50, bgcolor: '#000', overflow: 'hidden' }}>
      <Box sx={{ position: 'absolute', left: 0, right: 0, top: 0, height: '400%', animation: reduce ? undefined : 'escWallUp 4.2s cubic-bezier(.5,0,.9,.6) both',
        background: 'repeating-linear-gradient(180deg, #0b0606 0 80px, #120909 80px 160px)' }}>
        {Array.from({ length: 28 }, (_, i) => (
          <Box key={i} sx={{ position: 'absolute', left: `${(i * 37) % 80 + 4}%`, top: `${(i * 3.4) + 1}%`, color: i % 3 ? '#5e0909' : '#8a7a6a', fontFamily: "'Gamja Flower',cursive", fontSize: `${1 + (i % 4) * 0.4}rem`, transform: `rotate(${(i % 5) * 9 - 18}deg)`, opacity: 0.75 }}>
            {i % 2 ? words[i % words.length] : '〃〃〃'}
          </Box>
        ))}
      </Box>
      {hamSrc && <Box component="img" src={hamSrc} alt="" sx={{ position: 'absolute', left: '50%', top: 0, width: 72, height: 72, ml: '-36px', imageRendering: 'pixelated', animation: reduce ? undefined : 'escFall 4.2s cubic-bezier(.4,0,.8,.6) both' }} />}
      <Box sx={{ position: 'absolute', inset: 0, background: 'radial-gradient(circle at 50% 50%, transparent 30%, #000 80%)' }} />
    </Box>
  );
}

function Ending({ theme, result, onDone, reduce }) {
  const B = theme.Badge;
  return (
    <Box sx={{ position: 'absolute', inset: 0, zIndex: 45, bgcolor: result ? '#000' : '#fff', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '16px', transition: 'background-color 1.2s', p: '24px' }}>
      {result && (
        <>
          <Box sx={{ animation: reduce ? undefined : 'escPop .6s ease-out' }}><B size={140} /></Box>
          <Box sx={{ fontWeight: 900, fontSize: '1.5rem', color: theme.look.accent, textShadow: `0 0 14px ${theme.look.accent}`, animation: reduce ? undefined : 'escFade 1s ease-out' }}>{theme.endTitle ?? '탈출 성공'}</Box>
          <Box sx={{ fontFamily: "'Noto Serif KR',serif", fontSize: '0.95rem', color: theme.look.text }}>{theme.name}</Box>
          {result.first && <Box sx={{ fontFamily: "'Jua',sans-serif", fontSize: '1.3rem', color: '#ffd84d' }}>🪙 +{result.coin}</Box>}
          <Box component="button" type="button" onClick={onDone} sx={{ mt: '10px', minWidth: 180, height: 50, borderRadius: '25px', border: `2px solid ${theme.look.accent}`, bgcolor: 'transparent', color: theme.look.text, fontWeight: 700, fontSize: '1rem', cursor: 'pointer', fontFamily: font }}>미니룸으로</Box>
        </>
      )}
    </Box>
  );
}

// 마지막 10초: 가장자리가 붉어진다(자기 혼자 다시 그림). 화면은 어둡게 하지 않는다(2026-12-19)
function LastTen({ leftRef, reduce }) {
  const [s, setS] = useState(99);
  useEffect(() => { const id = setInterval(() => setS(Math.ceil(leftRef.current / 1000)), 200); return () => clearInterval(id); }, [leftRef]);
  if (s > 10) return null;
  const k = (10 - s) / 10;
  return (
    <Box sx={{ position: 'absolute', inset: 0, zIndex: 4, pointerEvents: 'none' }}>
      <Box sx={{ position: 'absolute', inset: 0, boxShadow: `inset 0 0 ${30 + k * 90}px ${10 + k * 40}px rgba(150,0,0,${0.35 + k * 0.5})`, animation: reduce ? undefined : 'escBlink 1s ease-in-out infinite' }} />
    </Box>
  );
}

// 시간 종료: 저승사자가 어둠 속에서 다가와 햄찌를 덮친다(그림자·흔들림만) → 흐려지며 끝
function ReaperScene({ theme, reduce, hamX, hamY }) {
  const Rp = theme.Reaper;
  return (
    <Box sx={{ position: 'absolute', inset: 0, zIndex: 8, pointerEvents: 'none', overflow: 'hidden' }}>
      <Box sx={{ position: 'absolute', inset: 0, bgcolor: '#000', opacity: 0.5, animation: reduce ? undefined : 'escFade .8s ease-in both' }} />
      {Rp && <Box sx={{ position: 'absolute', left: pct(hamX - 90, VW), top: pct(hamY - 250, VH), width: pct(180, VW), height: pct(270, VH), transformOrigin: '50% 100%', filter: 'drop-shadow(0 0 6px rgba(200,0,0,.85)) drop-shadow(0 0 18px rgba(120,0,0,.7))', animation: reduce ? undefined : 'escReaper 3.2s cubic-bezier(.6,0,.9,.5) both' }}><Rp /></Box>}
      <Box sx={{ position: 'absolute', inset: 0, bgcolor: '#000', animation: reduce ? undefined : 'escSwallow 3.6s linear both, escQuake .3s linear 2.4s 3' }} />
      <Box sx={{ position: 'absolute', inset: 0, background: 'radial-gradient(circle, rgba(60,0,0,.6), #000 70%)', backdropFilter: 'blur(4px)', animation: reduce ? undefined : 'escBlurOut 5.4s ease-in both' }} />
    </Box>
  );
}

// 탈출 엔딩 크레딧: 흰 빛 → 검은 화면에 이야기가 위로 흐른다. 처음 탈출은 끝까지, 다시 깰 땐 누르면 넘김
function Credits({ theme, owner, result, reduce, onEnd }) {
  const lines = useMemo(() => theme.credits?.(owner) ?? [], [theme, owner]);
  const dur = reduce ? 4 : Math.max(30, lines.length * 1.25);
  const skip = result && !result.first;
  useEffect(() => { const t = setTimeout(onEnd, (dur + 3.4) * 1000); return () => clearTimeout(t); }, [dur, onEnd]);
  return (
    <Box onClick={skip ? onEnd : undefined} sx={{ position: 'absolute', inset: 0, zIndex: 45, bgcolor: '#000', overflow: 'hidden', cursor: skip ? 'pointer' : 'default' }}>
      {theme.CreditsBg && <theme.CreditsBg />}
      <Box sx={{ position: 'absolute', left: 0, right: 0, top: '100%', animation: `escCredits ${dur}s linear 2.4s both` }}>
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px', px: '28px', pb: '40vh', textAlign: 'center' }}>
          {lines.map((l, i) => { const o = typeof l === 'string' ? { t: l } : l; return o.t ? (
            <Box key={i} sx={{ fontFamily: o.mono ? "'Courier New',monospace" : "'Noto Serif KR',serif", fontSize: o.big ? '1.35rem' : '0.98rem', fontWeight: o.big ? 700 : 400, color: o.red ? theme.look.accent : theme.look.text, textShadow: o.red ? `0 0 10px ${theme.look.accent}` : 'none', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>{o.t}</Box>
          ) : <Box key={i} sx={{ height: '18px' }} />; })}
        </Box>
      </Box>
      <Box sx={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: 'linear-gradient(#000 0%, transparent 18%, transparent 82%, #000 100%)' }} />
      <Box sx={{ position: 'absolute', inset: 0, bgcolor: '#fff', pointerEvents: 'none', animation: reduce ? undefined : 'escWhite 2.6s ease-out both', opacity: reduce ? 0 : undefined }} />
      {skip && <Box sx={{ position: 'absolute', right: 16, bottom: 'calc(20px + env(safe-area-inset-bottom))', color: theme.look.muted, fontSize: '0.8rem' }}>건너뛰기 ›</Box>}
    </Box>
  );
}
