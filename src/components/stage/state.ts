/**
 * Shared state of the 3D stage. GSAP writes `pose` from the scroll position,
 * pointer and showroom handlers write the rest, and the render loop reads all of
 * it every frame. Nothing here goes through React, so scrolling never re-renders.
 */
export type Pose = {
  /** Camera orbit around the look-at point: azimuth from the car's nose, elevation, distance. */
  az: number; el: number; dist: number;
  tx: number; ty: number; tz: number;
  /** 0 parked, 1 at speed. */
  drive: number;
  /** 0 night studio, 1 dusk on the road. */
  dusk: number;
  /** 0 the 3D car's set, 1 the showroom. */
  show: number;
  /** Extra darkness between sets. */
  dim: number;
  lamps: number;
  /** Position of the light rig around the car, in radians. */
  sweep: number;
  /** Reveal and sideways travel of the giant words standing behind the car. */
  wordA: number; wordB: number; wordX: number;
};

export const ARRIVAL: Pose = { az: 0.62, el: 0.075, dist: 8.3, tx: 0, ty: 0.5, tz: 0, drive: 0, dusk: 0, show: 0, dim: 0, lamps: 1, sweep: 0, wordA: 1, wordB: 0, wordX: 0 };
export const SHOWROOM: Pose = { ...ARRIVAL, az: 0, el: 0.05, dist: 11, ty: 1.02, show: 1, lamps: 0, wordA: 0 };

export type Slot = { slug: string; image: string; ratio: number; cutout: boolean; tone: [string, string] };

export const stage = {
  pose: { ...ARRIVAL },
  pointer: { x: 0, y: 0 },
  /** Showroom: which cars stand in the line-up and which position is in front. */
  lineup: [] as string[],
  lane: 0,
  /** Sideways shift of the front car, as a share of the half-width of the view. */
  shift: 0,
};

type Info = { ready: boolean; failed: boolean; progress: number };
let info: Info = { ready: false, failed: false, progress: 0 };
const listeners = new Set<() => void>();
export const stageInfo = {
  get: () => info,
  set(next: Partial<Info>) {
    info = { ...info, ...next };
    listeners.forEach((l) => l());
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => { listeners.delete(l); };
  },
};
