// 감정 온도계(오늘의 질문) 클라이언트 헬퍼 — 온도·잠금은 서버(functions/thermo.js)만 바꾸고, 여기선 호출·표시만 한다.
import { httpsCallable } from 'firebase/functions';
import { functions } from '../firebase';

export const USERS = ['지수', '현하'];
export const THERMO_ADMIN = '지수';
export const START_TEMP = 36.5;
export const LOSS = 2;
export const MAX_LEN = 100;
export const otherOf = (u) => (u === '지수' ? '현하' : '지수');

const call = (name) => async (data = {}) => {
  try {
    return (await httpsCallable(functions, name)(data)).data;
  } catch (e) {
    const err = new Error(e?.message || '잠시 후 다시 시도해 주세요');
    err.code = e?.details?.code || e?.code;
    throw err;
  }
};
export const thermoToday = call('thermoToday');
export const thermoAnswer = call('thermoAnswer');
export const thermoRescue = call('thermoRescue');
export const thermoSos = call('thermoSos');
export const thermoAdmin = call('thermoAdmin');

// 표시용 KST 날짜(서버 응답이 오기 전 임시값 — 판정은 서버가 한다)
export const kstToday = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(new Date());
export function addDays(iso, n) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}
export const fmtMD = (iso) => `${Number(iso.slice(5, 7))}/${Number(iso.slice(8, 10))}`;
export const fmtTemp = (t) => `${Number.isInteger(t) ? t : Number(t).toFixed(1)}°`;

// 체온 단계(36.5° 시작, 상한 1000°)
export function stageOf(t = START_TEMP) {
  if (t <= 0) return { label: '꽁꽁', emoji: '🧊', color: '#6FA8DC' };
  if (t < 20) return { label: '오들오들', emoji: '🥶', color: '#7FB3E6' };
  if (t < START_TEMP) return { label: '쌀쌀', emoji: '🌬️', color: '#85B7EB' };
  if (t < 50) return { label: '따끈', emoji: '☺️', color: '#EF9F27' };
  if (t < 100) return { label: '뜨끈', emoji: '🔥', color: '#F07A3A' };
  if (t < 300) return { label: '펄펄', emoji: '♨️', color: '#E5484D' };
  return { label: '용암', emoji: '🌋', color: '#C2185B' };
}
// 수은 높이(0~1) — 0~36.5는 아래 30%, ~100은 60%까지, 그 위는 로그로 1000에서 꽉 참
export function fillOf(t = START_TEMP) {
  const v = Math.max(0, t);
  if (v <= START_TEMP) return 0.04 + 0.26 * (v / START_TEMP);
  if (v <= 100) return 0.3 + 0.3 * ((v - START_TEMP) / (100 - START_TEMP));
  return Math.min(1, 0.6 + 0.4 * (Math.log10(v / 100)));
}
