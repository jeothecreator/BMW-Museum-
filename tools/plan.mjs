// Writes src/data/plan.ts from the room files, so the floor plan always matches the rooms.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const dir = new URL('../public/halls/', import.meta.url);
const r = (n) => Math.round(n * 100) / 100;
const out = {};
for (const f of readdirSync(dir).filter((q) => q.endsWith('.json')).sort()) {
  const d = JSON.parse(readFileSync(new URL(f, dir), 'utf8'));
  if (d.id === 'studio' || d.id === 'atrium') continue;
  const v = d.view[0];
  const door = [...d.doors].sort((a, b) => Math.hypot(a.x - v[0], a.y - v[1]) - Math.hypot(b.x - v[0], b.y - v[1]))[0];
  out[d.id] = { ...(d.box ? { box: d.box } : { radius: d.radius }), door: [r(door.x), r(door.y)], plinths: d.platforms.map((p) => [r(p.x), r(p.y), r(p.r), r(p.turn)]) };
}
writeFileSync(new URL('../src/data/plan.ts', import.meta.url), `/* Made by tools/plan.mjs from public/halls. Metres, x to the right, y away from the entrance. */
export interface PlanRoom { box?: number[]; radius?: number; door: number[]; plinths: number[][] }
export const PLAN: Record<string, PlanRoom> = ${JSON.stringify(out)};
`);
console.log(Object.keys(out).join(' '));
