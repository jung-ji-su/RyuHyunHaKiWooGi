// 부리부리랜드 방 물건 → 확대 화면(2026-12-19). 그림·동작은 zp1~zp4.jsx(방마다 하나).
import * as P from './zp1';
import * as Q from './zp2';
import * as R from './zp3';
import * as S from './zp4';

export const ZOOMS = {
  p1: { board: P.P1Board, register: P.P1Register, mic: P.P1Mic, hours: P.P1Hours, height: P.P1Height, popcorn: P.P1Popcorn, randy: P.P1Randy, trash: P.P1Trash, lost: P.P1Lost, door: P.P1Door },
  p2: { door: Q.P2Door, funhouse: Q.P2Funhouse, fog: Q.P2Fog, flash: Q.P2Flash, booth: Q.P2Booth, claw: Q.P2Claw },
  p3: { carousel: R.P3Carousel, organ: R.P3Organ, sheet: R.P3Sheet, booth: R.P3Booth, bench: R.P3Bench, cart: R.P3Cart, hatch: R.P3Hatch },
  p4: { breaker: S.P4Breaker, door: S.P4Door, boiler: S.P4Boiler, costume: S.P4Costume, generator: S.P4Generator, log: S.P4Log, toolbox: S.P4Toolbox, rats: S.P4Rats },
};
export const INSTANT = {};
