// 방별 확대 화면 목록(5방은 1방과 같은 방의 둘째 밤이라 z1에 같이 있다)
import { buzz } from '../fx';
import * as z1 from './z1';
import * as z2 from './z2';
import * as z3 from './z3';
import * as z4 from './z4';
import * as z6 from './z6';
import * as z7 from './z7';

const Z1 = { seadoor: z1.SeaDoor, coat: z1.Coat, baro: z1.BaroZ, wall: z1.Wall, door: z1.Door, poster: z1.Poster, frame: z1.FrameZ, bottle: z1.BottleZ, desk: z1.Desk, lantern: z1.LanternZ, boots: z1.BootsZ };
const Z2 = { window: z2.WindowZ, dresser: z2.Dresser, clock: z2.ClockZ, mirror: z2.Mirror, paper: z2.PaperWall, bed: z2.Bed, chest: z2.Chest };
const Z3 = { barrels: z3.Barrels, sign: z3.Sign, valves: z3.Valves, sky: z3.SkyWall, door: z3.DoorZ, plank: z3.Plank, cans: z3.Cans };
const Z4 = { stove: z4.Stove, memo: z4.Memo, table: z4.TableZ, scale: z4.Scale, shelf: z4.Shelf, jar: z4.JarZ, radio: z4.Radio, glass: z4.Sandglass, hatch: z4.Hatch };
const Z6 = { sign: z6.SignZ, door: z6.DoorZ, diver: z6.DiverZ, paint: z6.Paint, guest: z6.Guest, show: z6.Show };
const Z7 = { sky: z7.Sky, horn: z7.Horn, diver: z7.DiverZ, lens: z7.LensZ, chart: z7.Chart, stairs: z7.Stairs };
export const ZOOMS = { b1: Z1, b2: Z2, b3: Z3, b4: Z4, b5: Z1, b6: Z6, b7: Z7 };

// 어둠의 방 매달린 등불: 확대 화면 없이 그 자리에서 켜고 끈다
const lamp = (api) => { buzz('tap', 'tick'); const d = !api.flag('b3.dark'); api.set('b3.dark', d ? 1 : 0); if (d) api.set('b3.seenDark'); };
export const INSTANT = { b3: { lamp } };
