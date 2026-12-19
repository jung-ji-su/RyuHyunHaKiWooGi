// 부리부리랜드 방 물건 → 확대 화면(2026-12-19). 그림·동작은 zooms1.jsx(1·2방)·zooms2.jsx(3·4방).
import * as A from './zooms1';
import * as B from './zooms2';

export const ZOOMS = {
  p1: { board: A.P1Board, register: A.P1Register, mic: A.P1Mic, hours: A.P1Hours, height: A.P1Height, popcorn: A.P1Popcorn, randy: A.P1Randy, trash: A.P1Trash, lost: A.P1Lost, door: A.P1Door },
  p2: { door: A.P2Door, funhouse: A.P2Funhouse, fog: A.P2Fog, flash: A.P2Flash, booth: A.P2Booth, claw: A.P2Claw },
  p3: { carousel: B.P3Carousel, organ: B.P3Organ, sheet: B.P3Sheet, booth: B.P3Booth, bench: B.P3Bench, cart: B.P3Cart, hatch: B.P3Hatch },
  p4: { breaker: B.P4Breaker, door: B.P4Door, boiler: B.P4Boiler, costume: B.P4Costume, generator: B.P4Generator, log: B.P4Log, toolbox: B.P4Toolbox, rats: B.P4Rats },
};
export const INSTANT = {};
