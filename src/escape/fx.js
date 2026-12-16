// 방탈출 손맛(2026-12-16) — 진동. 누른 그 순간(사용자 동작 안)에 불러야 한다.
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
// kind: tap(가볍게) · bad(틀림) · good(맞음)
export function buzz(kind = 'tap') {
  try {
    if (typeof navigator !== 'undefined' && navigator.vibrate) { navigator.vibrate({ tap: 8, bad: [40, 50, 40], good: [15, 40, 70] }[kind] ?? 8); return; }
    iosTick();
  } catch { /* 진동 못 하는 기기 */ }
}
