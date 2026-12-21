// 종점 없는 열차 확대 화면 목록(2026-12-21) — 그림·장치는 zt.jsx
import { T1Seat, T1Timetable, T1Watch, T1Trunk, T1Lamp, T1Window, T1Cup, T1Door, T2Menu, T2Table, T2Lift, T2Cabinet, T2Stove, T2News, T2Door, T3Log, T3Gauges, T3Firebox, T3Coal, T3Map, T3Brake, T3Whistle, T3Door } from './zt';

export const ZOOMS = {
  t1: { seat: T1Seat, timetable: T1Timetable, watch: T1Watch, window: T1Window, trunk: T1Trunk, lamp: T1Lamp, cup: T1Cup, door: T1Door },
  t2: { menu: T2Menu, table: T2Table, lift: T2Lift, cabinet: T2Cabinet, stove: T2Stove, news: T2News, door: T2Door },
  t3: { log: T3Log, gauges: T3Gauges, firebox: T3Firebox, coal: T3Coal, map: T3Map, brake: T3Brake, whistle: T3Whistle, door: T3Door },
};
export const INSTANT = {};
