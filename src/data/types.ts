export type Finish = 'solid' | 'metallic' | 'pearl' | 'matte' | 'frozen';
export type LeatherKind = 'nappa' | 'merino' | 'alcantara' | 'cloth';
export type TrimKind = 'aluminium' | 'carbon' | 'piano' | 'walnut' | 'maple' | 'oak' | 'body';
export type WheelFinish = 'silver' | 'polished' | 'graphite' | 'black' | 'gold' | 'bronze' | 'white';
export type RimStyle = 'bbs' | 'm_double' | 'm_parallel' | 'csl' | 'm_v' | 'star' | 'turbine' | 'aero' | 'blade' | 'steel' | 'campagnolo' | 'knockoff';
export type SeatStyle = 'sport' | 'bucket' | 'modern' | 'comfort' | 'classic' | 'vintage';
export type WheelStyle = 'm_sport' | 'm_classic' | 'm_modern' | 'wood' | 'yoke';

export interface Paint {
  name: string;
  hex: string;
  finish: Finish;
  code?: string;
  individual?: boolean;
}

/** Everything the configurator can change on one car. */
export interface CarConfig {
  paint: Paint;
  roof: 'body' | 'black' | 'carbon';
  mirrors: 'body' | 'black' | 'carbon';
  hood: 'body' | 'carbon';
  brightwork: 'chrome' | 'black';
  glass: 'clear' | 'privacy';
  rim: RimStyle;
  rimFinish: WheelFinish;
  caliper: string;
  splitter: boolean;
  skirts: boolean;
  diffuser: boolean;
  spoiler: string | null;
  seat: SeatStyle;
  leather: LeatherKind;
  leatherColor: string;
  leatherColor2: string;
  stitch: string;
  trim: TrimKind;
  dash: string;
  ambient: string;
  steering: WheelStyle;
}

/** Which lamps of the car are lit. */
export interface LightState {
  drl: boolean;
  head: boolean;
  tail: boolean;
  brake: boolean;
  hazard: boolean;
  fog: boolean;
}
export const LIGHTS_OFF: LightState = { drl: false, head: false, tail: false, brake: false, hazard: false, fog: false };
