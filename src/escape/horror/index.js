// 공포 테마 한 벌 — 엔진(src/escape/engine.js)과 화면(src/escape/EscapeDialog.jsx)은 이 객체만 본다.
// 새 테마(미스터리·호러·탐정 …)는 같은 모양으로 폴더를 하나 더 만들면 된다.
import { THEME_ID, ITEMS, ANSWERS, ROOMS, REWARD, CREDITS } from './data';
import { Room1, Room2, Room3 } from './scenes';
import * as Z from './zooms';
import { ItemIcon, ScareFace, HorrorBadge, Reaper } from './art';
import { themeName } from '../themes.js';

// 방 물건 → 확대 화면
const ZOOMS = {
  r1: { drawing: Z.R1Drawing, window: Z.R1Window, cages: Z.R1Cages, dresser: Z.R1Dresser, diary: Z.R1Diary, cabinet: Z.R1Cabinet, bed: Z.R1Bed, doll: Z.R1Doll, toybox: Z.R1Toybox, hatch: Z.R1Hatch, rug: Z.R1Rug, musicbox: Z.R1Musicbox },
  r2: { lightbox: Z.R2Lightbox, shelf: Z.R2Shelf, cabinet: Z.R2Cabinet, mirror: Z.R2Mirror, locker: Z.R2Locker, door: Z.R2Door, curtain: Z.R2Curtain, bed: Z.R2Bed, chart: Z.R2Chart, ledger: Z.R2Ledger, wheelchair: Z.R2Wheelchair },
  r3: { cages: Z.R3Cages, door: Z.R3Door, writing: Z.R3Writing, clock: Z.R3Clock, candles: Z.R3Candles, book: Z.R3Book, doll: Z.R3Doll, pool: Z.R3Pool, collars: Z.R3Collars, web: Z.R3Web },
};
// 확대 없이 바로 일어나는 물건
const INSTANT = { r2: { light: (api) => { api.set('r2.dark', api.flag('r2.dark') ? 0 : 1); api.quake(); } } };

export const HORROR = {
  id: THEME_ID, name: themeName(THEME_ID), items: ITEMS, answers: ANSWERS, rooms: ROOMS, reward: REWARD, credits: CREDITS,
  scenes: { r1: Room1, r2: Room2, r3: Room3 }, zooms: ZOOMS, instant: INSTANT, ItemView: Z.ItemView, ItemIcon, ScareFace, Badge: HorrorBadge, Reaper,
  look: { bg: '#050304', accent: '#b51414', text: '#d8cfc4', muted: '#7a6e66' },
};
export default HORROR;
