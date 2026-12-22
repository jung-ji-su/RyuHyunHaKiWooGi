// 방탈출 뱃지 목록(2026-12-22) — 미니룸 뱃지 액자(components/BadgeFrame)가 이 순서로 보여 준다. 새 테마를 만들면 여기에 한 줄.
// vb = 뱃지 그림의 viewBox 폭·높이, line = 아직 못 얻었을 때 점선으로 그리는 겉모양(같은 좌표)
import { HorrorBadge } from './horror/art';
import { ParkBadge } from './park/art';
import { TrainBadge } from './train/art';
import { OsteriaBadge } from './osteria/art';
import { BeaconBadge } from './beacon/art';

export const BADGES = [
  { id: 'badge_horror', theme: 'horror', Art: HorrorBadge, vb: [64, 70], line: 'M8 6 h48 v30 q0 22 -24 32 q-24 -10 -24 -32z' },
  { id: 'badge_park', theme: 'park', Art: ParkBadge, vb: [100, 110], line: 'M50 8 L92 38 H84 V92 H88 V100 H12 V92 H16 V38 H8z' },
  { id: 'badge_train', theme: 'train', Art: TrainBadge, vb: [100, 110], line: 'M40 8 q10 -8 20 0 L68 12 L72 22 L74 28 V80 H78 L82 94 H18 L22 80 H26 V28 L28 22 L32 12z' },
  { id: 'badge_osteria', theme: 'osteria', Art: OsteriaBadge, vb: [100, 100], line: 'M90 50 A40 40 0 1 1 10 50 A40 40 0 1 1 90 50z M77 50 A27 27 0 1 1 23 50 A27 27 0 1 1 77 50z' },
  { id: 'badge_beacon', theme: 'beacon', Art: BeaconBadge, vb: [40, 44], line: 'M18 4.5 V1 H22 V4.5 A18.6 18.6 0 1 1 18 4.5z' },
];
