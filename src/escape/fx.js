// 방탈출 손맛(2026-12-16) — 진동 + 효과음. 누른 그 순간(사용자 동작 안)에 불러야 한다.
// 안드로이드는 navigator.vibrate, 아이폰(사파리·홈 화면 앱)은 vibrate가 없어서 숨긴 스위치 체크박스를 눌러 시스템 '틱'을 낸다(iOS 18+).
let lab = null;
function iosTick() {
  if (typeof document === 'undefined') return;
  if (!lab) {
    lab = document.createElement('label');
    lab.setAttribute('aria-hidden', 'true');
    lab.style.cssText = 'position:fixed;left:-200px;top:0;width:1px;height:1px;opacity:0;pointer-events:none;overflow:hidden';
    const i = document.createElement('input');
    i.type = 'checkbox'; i.setAttribute('switch', ''); i.tabIndex = -1;
    lab.appendChild(i); document.body.appendChild(lab);
  }
  lab.click();
}

// ── 효과음: 파일 없이 WebAudio로 합성. 끄기는 기기에 기억(localStorage escMute) ──
const MUTE_KEY = 'escMute';
let ac = null;
export function isMuted() { try { return localStorage.getItem(MUTE_KEY) === '1'; } catch { return false; } }
export function setMuted(m) { try { localStorage.setItem(MUTE_KEY, m ? '1' : '0'); } catch { /* 저장 못 함 */ } }
function ctx() {
  const C = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
  if (!C) return null;
  if (!ac) ac = new C();
  if (ac.state === 'suspended') ac.resume();   // 아이폰은 누른 순간 안에서 resume해야 소리가 난다
  return ac;
}
// 짧은 음 하나: 주파수 f→f2, 길이 d초, 세기 v, 파형 type, t초 뒤
function tone(a, { f, f2 = f, d = 0.1, v = 0.2, type = 'sine', t = 0 }) {
  const o = a.createOscillator(), g = a.createGain(), s = a.currentTime + t;
  o.type = type; o.frequency.setValueAtTime(f, s); o.frequency.exponentialRampToValueAtTime(Math.max(f2, 1), s + d);
  g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(v, s + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, s + d);
  o.connect(g); g.connect(a.destination); o.start(s); o.stop(s + d + 0.02);
}
// 잡음 한 번(문 끼익·바람): 대역 통과 필터를 f→f2로 쓸어 내림
function noise(a, { d = 0.3, v = 0.2, f = 800, f2 = f, q = 4, t = 0 }) {
  const n = Math.ceil(a.sampleRate * d), buf = a.createBuffer(1, n, a.sampleRate), ch = buf.getChannelData(0);
  for (let i = 0; i < n; i++) ch[i] = Math.random() * 2 - 1;
  const src = a.createBufferSource(), bp = a.createBiquadFilter(), g = a.createGain(), s = a.currentTime + t;
  src.buffer = buf; bp.type = 'bandpass'; bp.Q.value = q;
  bp.frequency.setValueAtTime(f, s); bp.frequency.exponentialRampToValueAtTime(Math.max(f2, 1), s + d);
  g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(v, s + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, s + d);
  src.connect(bp); bp.connect(g); g.connect(a.destination); src.start(s); src.stop(s + d + 0.02);
}
const SFX = {
  tap: (a) => { tone(a, { f: 190, f2: 110, d: 0.08, v: 0.22, type: 'triangle' }); noise(a, { d: 0.05, v: 0.08, f: 1400, q: 1 }); },   // 나무 톡
  tick: (a) => { tone(a, { f: 2400, f2: 1800, d: 0.03, v: 0.12, type: 'square' }); tone(a, { f: 900, d: 0.04, v: 0.08, t: 0.012 }); }, // 자물쇠 딸깍
  bad: (a) => { tone(a, { f: 120, f2: 55, d: 0.32, v: 0.35, type: 'sawtooth' }); tone(a, { f: 127, f2: 58, d: 0.32, v: 0.2, type: 'square' }); }, // 덜컥(틀림)
  good: (a) => { tone(a, { f: 2600, f2: 2000, d: 0.04, v: 0.16, type: 'square' }); tone(a, { f: 1700, f2: 1300, d: 0.05, v: 0.14, type: 'square', t: 0.09 }); tone(a, { f: 330, f2: 300, d: 0.5, v: 0.12, type: 'triangle', t: 0.16 }); }, // 철컥, 열림
  quake: (a) => { tone(a, { f: 48, f2: 30, d: 1.1, v: 0.45 }); noise(a, { d: 1, v: 0.12, f: 200, f2: 80, q: 1 }); },   // 쿵 — 방이 이상해짐
  heart: (a) => { tone(a, { f: 62, f2: 40, d: 0.14, v: 0.4 }); tone(a, { f: 58, f2: 38, d: 0.16, v: 0.3, t: 0.22 }); }, // 두근
  door: (a) => { noise(a, { d: 0.9, v: 0.16, f: 500, f2: 1300, q: 18 }); noise(a, { d: 0.6, v: 0.1, f: 900, f2: 600, q: 22, t: 0.5 }); }, // 끼이익
  // 부리부리랜드(2026-12-19)
  chime: (a) => { [784, 659, 523].forEach((f, i) => tone(a, { f, d: 0.5, v: 0.16, type: 'sine', t: i * 0.32 })); },   // 딩동댕
  pop: (a) => { noise(a, { d: 0.06, v: 0.3, f: 2200, f2: 700, q: 2 }); },   // 팝콘·풍선
  coin: (a) => { tone(a, { f: 1900, f2: 1700, d: 0.09, v: 0.12, type: 'square' }); tone(a, { f: 2500, d: 0.18, v: 0.08, t: 0.06 }); },   // 동전 짤랑
  punch: (a) => { noise(a, { d: 0.05, v: 0.25, f: 3000, q: 1 }); tone(a, { f: 160, f2: 90, d: 0.06, v: 0.2, type: 'triangle' }); },   // 펀치 딸깍
  hum: (a) => { tone(a, { f: 55, f2: 62, d: 1.4, v: 0.22, type: 'sawtooth' }); tone(a, { f: 110, f2: 124, d: 1.4, v: 0.08 }); },   // 발전기 웅
  spark: (a) => { noise(a, { d: 0.4, v: 0.35, f: 4000, f2: 400, q: 1 }); tone(a, { f: 70, f2: 30, d: 0.4, v: 0.3, type: 'square' }); },   // 퓨즈 펑
  laugh: (a) => { [0, 0.16, 0.32, 0.48].forEach((t, i) => tone(a, { f: 420 - i * 30, f2: 300 - i * 30, d: 0.12, v: 0.12, type: 'triangle', t })); },   // 키득키득
  box: (a) => { [1047, 1319, 1175, 1568, 1319, 1047].forEach((f, i) => tone(a, { f, f2: f * 0.98, d: 0.45, v: 0.07, type: 'sine', t: i * 0.22 })); },   // 오르골
  // 종점 없는 열차(2026-12-21)
  whistle: (a) => { [[587, 1.1], [740, 1.1], [880, 1.1]].forEach(([f, d]) => tone(a, { f, f2: f * 0.97, d, v: 0.07, type: 'sawtooth' })); noise(a, { d: 1.1, v: 0.08, f: 2400, q: 3 }); },   // 기적 뿌우
  knock: (a) => { [0, 0.22, 0.44].forEach((t) => { tone(a, { f: 120, f2: 70, d: 0.12, v: 0.4, type: 'triangle', t }); noise(a, { d: 0.06, v: 0.15, f: 600, q: 1, t }); }); },   // 쾅 쾅 쾅
  screech: (a) => { noise(a, { d: 1.6, v: 0.2, f: 3200, f2: 1800, q: 26 }); noise(a, { d: 1.2, v: 0.12, f: 2600, f2: 2200, q: 30, t: 0.2 }); },   // 브레이크 끼이익
  fire: (a) => { noise(a, { d: 0.7, v: 0.22, f: 400, f2: 160, q: 0.8 }); },   // 화륵
  // 오스테리아(2026-12-21)
  ding: (a) => { tone(a, { f: 2093, f2: 2080, d: 1.2, v: 0.14 }); tone(a, { f: 4186, d: 0.6, v: 0.04 }); },   // 주문 완료 종 땡
  sizzle: (a) => { noise(a, { d: 0.9, v: 0.12, f: 5200, f2: 3800, q: 1.2 }); },   // 지글
  munch: (a) => { [0, 0.18, 0.36].forEach((t) => noise(a, { d: 0.09, v: 0.22, f: 900, f2: 500, q: 2, t })); },   // 우물우물
  thud: (a) => { tone(a, { f: 90, f2: 40, d: 0.4, v: 0.45, type: 'triangle' }); noise(a, { d: 0.2, v: 0.15, f: 300, q: 1 }); },   // 털썩
  sniff: (a) => { noise(a, { d: 0.18, v: 0.1, f: 2400, f2: 3400, q: 3 }); noise(a, { d: 0.18, v: 0.1, f: 2400, f2: 3400, q: 3, t: 0.24 }); },   // 킁킁
  // 끝나지 않는 등대(2026-12-22)
  wave: (a) => { noise(a, { d: 1.6, v: 0.2, f: 500, f2: 240, q: 0.7 }); noise(a, { d: 1.2, v: 0.08, f: 2600, f2: 1400, q: 0.8, t: 0.5 }); },   // 철썩
  foghorn: (a) => { tone(a, { f: 98, f2: 92, d: 1.5, v: 0.3, type: 'sawtooth' }); tone(a, { f: 147, f2: 139, d: 1.5, v: 0.14, type: 'sawtooth' }); },   // 안개 나팔 부우
  bell: (a) => { tone(a, { f: 880, f2: 872, d: 1.4, v: 0.16 }); tone(a, { f: 2210, d: 0.7, v: 0.05 }); },   // 배 종
  static: (a) => { [0, 0.2, 0.34, 0.5].forEach((t) => noise(a, { d: 0.14, v: 0.16, f: 2800, f2: 1600, q: 0.8, t })); },   // 무전 치직
  chalk: (a) => { [0, 0.09, 0.19].forEach((t) => noise(a, { d: 0.07, v: 0.12, f: 3800, q: 5, t })); },   // 분필
  cloth: (a) => { noise(a, { d: 0.35, v: 0.14, f: 900, f2: 1800, q: 0.8 }); },   // 천·종이 스륵
  knock1: (a) => { tone(a, { f: 130, f2: 75, d: 0.12, v: 0.35, type: 'triangle' }); noise(a, { d: 0.05, v: 0.12, f: 700, q: 1 }); },   // 통
  squeak: (a) => { tone(a, { f: 700, f2: 980, d: 0.16, v: 0.06, type: 'sawtooth' }); tone(a, { f: 960, f2: 720, d: 0.14, v: 0.05, type: 'sawtooth', t: 0.15 }); },   // 밸브 끼익
  clank: (a) => { tone(a, { f: 1250, f2: 1180, d: 0.18, v: 0.1, type: 'square' }); tone(a, { f: 620, f2: 560, d: 0.22, v: 0.12, type: 'triangle' }); },   // 깡
  string: (a) => { tone(a, { f: 520, f2: 510, d: 0.22, v: 0.14, type: 'triangle' }); },   // 실 퉁
  splash: (a) => { noise(a, { d: 0.4, v: 0.22, f: 1500, f2: 500, q: 0.9 }); },   // 첨벙
  bubble: (a) => { [0, 0.1, 0.22].forEach((t, i) => tone(a, { f: 260 + i * 90, f2: 520 + i * 120, d: 0.09, v: 0.14, t })); },   // 보글
  doom: (a) => { tone(a, { f: 110, f2: 41, d: 1.8, v: 0.35, type: 'sawtooth' }); tone(a, { f: 116, f2: 43, d: 1.8, v: 0.25 }); noise(a, { d: 1.6, v: 0.12, f: 300, f2: 90, q: 2 }); }, // 저승사자
};
export function sfx(kind) {
  if (isMuted() || !SFX[kind]) return;
  try { const a = ctx(); if (a) SFX[kind](a); } catch { /* 소리 못 내는 기기 */ }
}

// kind: tap(가볍게) · bad(틀림) · good(맞음). snd = 같이 낼 소리(없으면 kind와 같은 이름)
export function buzz(kind = 'tap', snd = kind) {
  sfx(snd);
  try {
    if (typeof navigator !== 'undefined' && navigator.vibrate) { navigator.vibrate({ tap: 8, bad: [40, 50, 40], good: [15, 40, 70] }[kind] ?? 8); return; }
    iosTick();
  } catch { /* 진동 못 하는 기기 */ }
}

// 음 하나(오르간 건반): 주파수 f, 길이 d초
export function note(f, d = 0.42) {
  if (isMuted()) return;
  try { const a = ctx(); if (a) { tone(a, { f, f2: f * 0.995, d, v: 0.16, type: 'triangle' }); tone(a, { f: f * 2, d: d * 0.7, v: 0.04 }); } } catch { /* 소리 못 내는 기기 */ }
}
