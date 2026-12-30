import { CARS } from './cars';
import { RAW } from './vehicles.raw';

export type Fuel = 'petrol' | 'diesel' | 'hybrid' | 'electric' | 'hydrogen';
export interface Vehicle {
  id: string;
  name: string;
  full: string;
  series: string;
  gen: string | null;
  from: number;
  to: number | null;
  body: string;
  engine: string | null;
  fuel: Fuel;
  layout: string;
  cc: number | null;
  ps: number | null;
  nm: number | null;
  t100: number | null;
  vmax: number | null;
  gearbox: string | null;
  drive: string | null;
  kg: number | null;
  length: number | null;
  width: number | null;
  height: number | null;
  wheelbase: number | null;
  price: string | null;
  tags: string[];
  built: string | null;
  fact: string;
  model: string | null;
  era: string;
  pace: 'Unrated' | 'Gentle' | 'Brisk' | 'Fast' | 'Very fast';
}

const n = (v: string) => (v === '-' || v === '' ? null : Number(v));
const s = (v: string) => (v === '-' || v === '' ? null : v);
const era = (y: number) => (y < 1945 ? 'Before 1945' : y < 1962 ? '1945–1961' : y < 1980 ? '1962–1979' : y < 2000 ? '1980–1999' : y < 2015 ? '2000–2014' : 'Since 2015');
const pace = (t: number | null): Vehicle['pace'] => (t === null ? 'Unrated' : t >= 10 ? 'Gentle' : t >= 6.6 ? 'Brisk' : t >= 4.6 ? 'Fast' : 'Very fast');
const models = new Set(CARS.map((c) => c.id));

export const VEHICLES: Vehicle[] = RAW.trim()
  .split('\n')
  .map((line) => {
    const c = line.split('|');
    if (c.length !== 26) throw new Error(`Catalogue row ${c[0]} has ${c.length} fields`);
    const from = Number(c[4]);
    return {
      id: c[0], name: c[1], full: c[1].startsWith('Vision') || c[1].startsWith('GINA') ? `BMW ${c[1]}` : `BMW ${c[1]}`, series: c[2], gen: s(c[3]), from, to: n(c[5]), body: c[6], engine: s(c[7]), fuel: c[8] as Fuel, layout: c[9],
      cc: Number(c[10]) || null, ps: n(c[11]), nm: n(c[12]), t100: n(c[13]), vmax: n(c[14]), gearbox: s(c[15]), drive: s(c[16]), kg: n(c[17]), length: n(c[18]), width: n(c[19]), height: n(c[20]), wheelbase: n(c[21]),
      price: s(c[22]), tags: c[23].split(','), built: s(c[24]), fact: c[25], model: models.has(c[0]) ? c[0] : null, era: era(from), pace: pace(n(c[13])),
    };
  });

const index = new Map(VEHICLES.map((v) => [v.id, v]));
export const vehicle = (id: string) => index.get(id);
export const years = (v: Vehicle) => (v.to === null ? `Since ${v.from}` : v.to === v.from ? `${v.from}` : `${v.from}–${v.to}`);

export const LAYOUT: Record<string, string> = { I1: 'Single cylinder', B2: 'Flat twin', I3: 'Straight-three', I4: 'Straight-four', I6: 'Straight-six', V8: 'V8', V10: 'V10', V12: 'V12', EV: 'Electric motor', FC: 'Fuel cell' };
export const FUEL: Record<Fuel, string> = { petrol: 'Petrol', diesel: 'Diesel', hybrid: 'Hybrid', electric: 'Electric', hydrogen: 'Hydrogen' };
export const DRIVE: Record<string, string> = { RWD: 'Rear-wheel drive', AWD: 'All-wheel drive', FWD: 'Front-wheel drive' };

export const fmt = (v: number | null, unit = '', d = 0) => (v === null ? null : `${v.toLocaleString('en-GB', { minimumFractionDigits: d, maximumFractionDigits: Math.max(d, 1) })}${unit ? ` ${unit}` : ''}`);
