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
export const thermoLateAnswer = call('thermoLateAnswer');   // { date, text } 지난 질문 늦은 답(체온 변화 없음)
export const thermoCustom = call('thermoCustom');   // { op: 'submit'|'edit'|'cancel', text, date }

// 표시용 KST 날짜(서버 응답이 오기 전 임시값 — 판정은 서버가 한다)
export const kstToday = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(new Date());
export function addDays(iso, n) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}
export const fmtMD = (iso) => `${Number(iso.slice(5, 7))}/${Number(iso.slice(8, 10))}`;
export const fmtTemp = (t) => `${Number.isInteger(t) ? t : Number(t).toFixed(1)}°`;

// 체온 10단계·수은 높이(상한 365°)는 thermoLevels.js(순수 함수, 단위 테스트 있음)
export { LEVELS, levelOf, fillOf, MAX_TEMP, tempColor, isWarm } from './thermoLevels';
