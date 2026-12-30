import type { LeatherKind, RimStyle, SeatStyle, TrimKind, WheelFinish, WheelStyle } from './types';

export const RIMS: Record<RimStyle, string> = { bbs: 'Cross-spoke', m_double: 'M double-spoke', m_parallel: 'M parallel-spoke', csl: 'CSL ten-spoke', m_v: 'M V-spoke', star: 'Star-spoke', turbine: 'Turbine', aero: 'Aero disc', blade: 'Turbine blade', steel: 'Steel with hub cap', campagnolo: 'Five-hole alloy', knockoff: 'Centre-lock disc' };
export const RIM_FINISH: Record<WheelFinish, [string, string]> = { silver: ['Silver', '#b9bec3'], polished: ['Polished', '#eceff1'], graphite: ['Graphite', '#5b6066'], black: ['Black', '#17191c'], gold: ['Gold', '#b8923e'], bronze: ['Bronze', '#7a5a3c'], white: ['White', '#eef0f0'] };
export const SEATS: Record<SeatStyle, string> = { sport: 'Sports seat', bucket: 'Carbon bucket', modern: 'Integral seat', comfort: 'Comfort seat', classic: 'Classic', vintage: 'Low back' };
export const LEATHER: Record<LeatherKind, string> = { nappa: 'Nappa leather', merino: 'Merino leather', alcantara: 'Alcantara', cloth: 'Woven cloth' };
export const TRIMS: Record<TrimKind, string> = { aluminium: 'Brushed aluminium', carbon: 'Carbon fibre', piano: 'Piano black', walnut: 'Walnut', maple: 'Bird’s-eye maple', oak: 'Open-pore oak', body: 'Painted to match' };
export const WHEELS: Record<WheelStyle, string> = { m_sport: 'M three-spoke', m_classic: 'Classic three-spoke', m_modern: 'M flat-bottom', wood: 'Wood rim', yoke: 'Two-spoke' };
export const CALIPERS: [string, string][] = [['Plain metal', '#7C8187'], ['M blue', '#1D4FA0'], ['Red', '#B5121B'], ['Yellow', '#E2B714'], ['Gold', '#A98338'], ['Black', '#101114'], ['Orange', '#D9541E']];
export const DASHES: [string, string][] = [['Black', '#17181A'], ['Anthracite', '#3C3F42'], ['Slate blue', '#2A3442'], ['Mocha', '#3A2A20'], ['Sand', '#A89A82'], ['Stone', '#8D9296']];
export const GLOW: [string, string][] = [['Blue', '#5AA8FF'], ['White', '#F3F1EA'], ['Orange', '#FF8A4A'], ['Lilac', '#B49BFF'], ['Green', '#66D9A0'], ['Red', '#FF4A3D'], ['Gold', '#FFD27A']];
export const THREADS: [string, string][] = [['Tonal', '#2A2C30'], ['White', '#E8E9EA'], ['Blue', '#1477D4'], ['Red', '#B5121B'], ['Orange', '#D9541E'], ['Sand', '#B7A98F']];
