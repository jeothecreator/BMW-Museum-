export interface HallDef {
  id: string;
  /** file name of the room model */
  room: string;
  no: number;
  name: string;
  years: string;
  intro: string;
  architecture: string;
  /** cars in the order of the plinths */
  cars: string[];
  /** which catalogue entries belong here besides the cars on show */
  tags: string[];
  /** how a car is dressed in this hall, when that differs from its standard form */
  dress?: Record<string, Partial<import('./types').CarConfig>>;
  nightGain?: number;
  dayGain?: number;
  startNight?: boolean;
}

export const HALLS: HallDef[] = [
  { id: 'origins', room: 'origins', no: 1, name: 'Origins and History', years: '1916–1959', cars: ['328', 'isetta-250'], tags: ['origins'], intro: 'From aircraft engines to motorcycles, from a licensed Austin to the finest sports car of the thirties, and back from the edge with a car that opened at the front.', architecture: 'A ribbed vault, lit from its spine.' },
  { id: 'classic', room: 'classic', no: 2, name: 'Classic BMW', years: '1955–1989', cars: ['507', '2002-turbo', 'e9-30csl'], tags: ['classic'], intro: 'The Neue Klasse gave BMW its shape: low waist, thin pillars, a forward lean at the corner of the window. These are the cars around it.', architecture: 'A rotunda under a coffered ring of daylight.' },
  { id: 'motorsport', room: 'motorsport', no: 3, name: 'Motorsport', years: '1972–today', cars: ['e30-m3', 'e9-30csl', 'e26-m1'], tags: ['motorsport'], dress: { 'e9-30csl': { spoiler: 'wing', splitter: true, paint: { name: 'Chamonix', hex: '#EDEBE1', finish: 'solid', code: '085' }, rimFinish: 'gold', rim: 'bbs' }, 'e26-m1': { paint: { name: 'White', hex: '#EFEFEA', finish: 'solid' }, spoiler: 'wing', splitter: true } }, intro: 'Touring cars, Procar and Formula One. Each of these road cars exists because a rulebook said so.', architecture: 'Five lanes of light, staggered like a starting grid.' },
  { id: 'm', nightGain: 0.65, room: 'mperformance', no: 4, name: 'M Performance', years: '1978–today', cars: ['e46-m3-csl', 'e39-m5', 'g82-m4'], tags: ['m'], intro: 'What happens when the racing department builds a car for Monday morning.', architecture: 'Angled blades that open as you walk.' },
  { id: 'sports', room: 'sports', no: 5, name: 'Sports Cars', years: '1936–today', cars: ['e52-z8', 'g42-m240i', 'i12-i8'], tags: ['sports'], intro: 'Roadsters and coupés with no excuse beyond the drive.', architecture: 'A glass pavilion beside still water.' },
  { id: 'sav', nightGain: 0.95, room: 'sav', no: 6, name: 'SUVs and SAVs', years: '1999–today', cars: ['e53-x5', 'na5-ix3'], tags: ['sav'], intro: 'BMW called the first X5 a Sports Activity Vehicle and meant it. Two cars, twenty-six years apart.', architecture: 'Stone terraces under a floating roof.' },
  { id: 'electric', room: 'electric', no: 7, name: 'Electric Vehicles', years: '1972–today', cars: ['i01-i3', 'i12-i8', 'na5-ix3'], tags: ['electric'], intro: 'The first electric BMW led the Olympic marathon in 1972 with lead batteries on board. It took four decades to put the idea into series production.', architecture: 'A seamless ellipse with rings of light.' },
  { id: 'concept', nightGain: 0.85, room: 'concept', no: 8, name: 'Concept Cars', years: '1972–today', cars: ['vision-neue-klasse', 'e25-turbo'], tags: ['concept'], intro: 'Cars made to ask a question. Fifty-one years separate these two.', architecture: 'Two shells, one cut.' },
  { id: 'future', nightGain: 0.75, room: 'future', no: 9, name: 'Future and Innovation', years: 'From 2025', cars: ['na5-ix3', 'vision-neue-klasse'], tags: ['future'], intro: 'New batteries, new electronics and a windscreen that has become the display.', architecture: 'A tunnel of frames, turning as it goes.' },
];
export const hallById = (id: string) => HALLS.find((h) => h.id === id);
