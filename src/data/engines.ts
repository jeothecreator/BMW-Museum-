export interface EngineDef {
  id: string;
  name: string;
  years: string;
  layout: 'I6' | 'V8' | 'V10';
  bore: number;
  stroke: number;
  cc: number;
  cr: string;
  ps: string;
  redline: number;
  /** firing order, numbered the way BMW numbers cylinders */
  order: number[];
  air: 'Twin turbo' | 'Single twin-scroll turbo' | 'Naturally aspirated';
  headline: string;
  points: [string, string][];
  cars: string[];
}
export const ENGINES: EngineDef[] = [
  { id: 'b58', name: 'B58', years: 'Since 2015', layout: 'I6', bore: 82, stroke: 94.6, cc: 2998, cr: '11.0 : 1', ps: '326–387 PS', redline: 7000, order: [1, 5, 3, 6, 2, 4], air: 'Single twin-scroll turbo', headline: 'The everyday six, built like a race engine.',
    points: [['Closed deck', 'The top of the block is solid around the bores, so the cylinder walls hold their shape under boost.'], ['Cooler in the manifold', 'Charge air is cooled by water inside the intake manifold. The path is short, so response is quick.'], ['Insulated', 'Foam panels wrap the block and keep it warm for hours, which saves fuel at the next start.']], cars: ['g20-m340i', 'g29-z4', 'g07-x7'] },
  { id: 's58', name: 'S58', years: 'Since 2019', layout: 'I6', bore: 84, stroke: 90, cc: 2993, cr: '9.3 : 1', ps: '460–550 PS', redline: 7200, order: [1, 5, 3, 6, 2, 4], air: 'Twin turbo', headline: 'Two turbos, three cylinders each.',
    points: [['Printed core', 'The cylinder head is cast around a sand core made in a 3D printer. It allows coolant channels no drill could reach.'], ['Two small turbochargers', 'Each one serves three cylinders, so exhaust pulses stay evenly spaced.'], ['Forged crankshaft', 'A light forged crank and wire-sprayed bores in place of liners.']], cars: ['f97-x3m', 'g82-m4', 'g82-m4-csl', 'g87-m2', 'g81-m3-touring'] },
  { id: 's55', name: 'S55', years: '2014–2020', layout: 'I6', bore: 84, stroke: 89.6, cc: 2979, cr: '10.2 : 1', ps: '410–500 PS', redline: 7600, order: [1, 5, 3, 6, 2, 4], air: 'Twin turbo', headline: 'The turbo engine that replaced the V8.',
    points: [['Water injection', 'In the M4 GTS a fine spray of water cools the intake air and lets the engine take more boost: 500 PS.'], ['Track lubrication', 'A magnesium sump and an extra suction pump keep oil flowing in long corners.'], ['High for a turbo', 'It revs to 7,600 rpm, unusual for a turbocharged road engine.']], cars: ['f80-m3', 'f82-m4-gts', 'f87-m2-cs'] },
  { id: 'n55', name: 'N55', years: '2009–2018', layout: 'I6', bore: 84, stroke: 89.6, cc: 2979, cr: '10.2 : 1', ps: '306–370 PS', redline: 7000, order: [1, 5, 3, 6, 2, 4], air: 'Single twin-scroll turbo', headline: 'One turbo doing the work of two.',
    points: [['Twin scroll', 'Exhaust from two groups of three cylinders reaches the turbine through separate channels.'], ['TwinPower', 'The first BMW engine to combine a turbocharger, direct injection and Valvetronic.'], ['No throttle needed', 'Valvetronic varies the lift of the intake valves to meter air.']], cars: ['f87-m2'] },
  { id: 's54', name: 'S54', years: '2000–2008', layout: 'I6', bore: 87, stroke: 91, cc: 3246, cr: '11.5 : 1', ps: '325–360 PS', redline: 8000, order: [1, 5, 3, 6, 2, 4], air: 'Naturally aspirated', headline: 'Six throttles and 8,000 revs.',
    points: [['A throttle for each cylinder', 'Six butterflies sit right at the intake ports. Air has almost no distance to travel.'], ['Finger followers', 'Light followers instead of tappets let the valves keep up at high engine speed.'], ['Over 100 PS per litre', 'Without a turbocharger, and in series production.']], cars: ['e46-m3', 'e46-m3-csl', 'e86-z4m'] },
  { id: 's65', name: 'S65', years: '2007–2013', layout: 'V8', bore: 92, stroke: 75.2, cc: 3999, cr: '12.0 : 1', ps: '420 PS', redline: 8400, order: [1, 5, 4, 8, 7, 2, 6, 3], air: 'Naturally aspirated', headline: 'Four litres, eight throttles, 8,400 rpm.',
    points: [['Short stroke', 'With 92 mm bores and a 75.2 mm stroke the pistons travel slowly even at very high revs.'], ['Lighter than the six before it', 'At 202 kg it weighed about 15 kg less than the S54.'], ['Two oil pumps', 'They follow the oil as cornering forces push it sideways, up to 1.4 g.']], cars: ['e92-m3', 'e92-m3-gts'] },
  { id: 's85', name: 'S85', years: '2005–2010', layout: 'V10', bore: 92, stroke: 75.2, cc: 4999, cr: '12.0 : 1', ps: '507 PS', redline: 8250, order: [1, 6, 5, 10, 2, 7, 3, 8, 4, 9], air: 'Naturally aspirated', headline: 'Ten cylinders in a family saloon.',
    points: [['A bedplate', 'The lower crankcase is one stiff frame, a method taken from racing engines.'], ['Ten throttles', 'Two actuators move all ten butterflies.'], ['Uneven beat', 'The crankpins are shared without splits, so the firing intervals alternate and give the engine its voice.']], cars: ['e60-m5', 'e63-m6'] },
];
