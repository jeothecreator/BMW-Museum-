import { P, paint as p } from './paints';
import type { CarConfig, LeatherKind, Paint, RimStyle, SeatStyle, TrimKind, WheelStyle } from './types';

export interface Hotspot {
  at: 'engine' | 'grille' | 'headlight' | 'wheel' | 'door' | 'roof' | 'tail' | 'cabin' | 'boot' | 'flank';
  title: string;
  text: string;
}
export interface CarModel {
  id: string;
  /** catalogue entry */
  vehicle: string;
  name: string;
  short: string;
  year: string;
  plate: string;
  line: string;
  paints: Paint[];
  stock: CarConfig;
  rims: RimStyle[];
  seats: SeatStyle[];
  steering: WheelStyle[];
  trims: TrimKind[];
  leathers: LeatherKind[];
  /** colours that suit the period */
  hides: [string, string][];
  hotspots: Hotspot[];
  /** special words for unusual moving parts */
  labels?: Record<string, string>;
  exterior: ('roof' | 'mirrors' | 'hood' | 'brightwork' | 'glass')[];
}

const HIDE_CLASSIC: [string, string][] = [['Black', '#16171A'], ['Pearl', '#D7D2C6'], ['Navy', '#1E2A44'], ['Chestnut', '#6B3A1F'], ['Red', '#8E1B1B'], ['Forest', '#23382C']];
const HIDE_M: [string, string][] = [['Black', '#131416'], ['Silverstone', '#B9BDC1'], ['Imola Red', '#8E1218'], ['Cinnamon', '#8A4A24'], ['Laguna Blue', '#2A5D9E'], ['Anthracite', '#34373B']];
const HIDE_NOW: [string, string][] = [['Black', '#121315'], ['Silverstone', '#C2C6CA'], ['Kyalami Orange', '#C5501C'], ['Yas Marina Blue', '#1F6FB4'], ['Tartufo', '#5A4334'], ['Smoke White', '#E1E0DB']];
const HIDE_I: [string, string][] = [['Castanea', '#8A8478'], ['Carum Grey', '#A9ACAE'], ['Dalbergia', '#6E4A32'], ['Black', '#141517'], ['Ivory', '#DAD7CF'], ['Digital White', '#E6E8E9']];

const BASE: CarConfig = {
  paint: P.alpine, roof: 'body', mirrors: 'body', hood: 'body', brightwork: 'chrome', glass: 'clear', rim: 'steel', rimFinish: 'silver', caliper: '#7C8187',
  splitter: false, skirts: false, diffuser: false, spoiler: null, seat: 'classic', leather: 'nappa', leatherColor: '#16171A', leatherColor2: '#16171A', stitch: '#2A2C30',
  trim: 'piano', dash: '#17181A', ambient: '#5AA8FF', steering: 'm_classic',
};
const CLASSIC = {
  rims: ['steel', 'turbine', 'campagnolo', 'bbs', 'star'] as RimStyle[], seats: ['classic', 'sport', 'comfort'] as SeatStyle[], steering: ['m_classic', 'wood', 'm_sport'] as WheelStyle[],
  trims: ['walnut', 'piano', 'aluminium', 'carbon'] as TrimKind[], leathers: ['nappa', 'cloth', 'alcantara'] as LeatherKind[], hides: HIDE_CLASSIC, exterior: ['roof', 'brightwork', 'glass'] as CarModel['exterior'],
};
const MCAR = {
  rims: ['m_parallel', 'csl', 'm_double', 'm_v', 'star', 'bbs'] as RimStyle[], seats: ['sport', 'bucket', 'modern'] as SeatStyle[], steering: ['m_sport', 'm_classic', 'm_modern'] as WheelStyle[],
  trims: ['aluminium', 'carbon', 'piano', 'maple'] as TrimKind[], leathers: ['nappa', 'merino', 'alcantara', 'cloth'] as LeatherKind[], hides: HIDE_M, exterior: ['roof', 'mirrors', 'hood', 'brightwork', 'glass'] as CarModel['exterior'],
};
const NOW = { ...MCAR, rims: ['m_v', 'm_double', 'csl', 'star', 'aero', 'blade'] as RimStyle[], seats: ['modern', 'bucket', 'comfort'] as SeatStyle[], steering: ['m_modern', 'm_sport', 'yoke'] as WheelStyle[], trims: ['aluminium', 'carbon', 'piano', 'oak'] as TrimKind[], hides: HIDE_NOW };
const OPEN = { ...CLASSIC, rims: ['steel', 'knockoff', 'turbine', 'campagnolo'] as RimStyle[], seats: ['vintage', 'classic'] as SeatStyle[], steering: ['wood', 'm_classic'] as WheelStyle[], trims: ['body', 'walnut', 'aluminium'] as TrimKind[], exterior: ['brightwork'] as CarModel['exterior'] };
const cfg = (o: Partial<CarConfig>): CarConfig => ({ ...BASE, ...o });

export const CARS: CarModel[] = [
  {
    id: '328', vehicle: '328', name: 'BMW 328', short: '328', year: '1936', plate: 'M 328', line: 'The roadster that taught BMW to win.', ...OPEN,
    paints: [p('Ivory', '#E9E3D0', 'solid'), p('Black', '#0B0C0D', 'solid'), p('Dark red', '#6E1216', 'solid'), p('Silver', '#B9BDC0', 'metallic'), p('Dark green', '#1D3A2B', 'solid')],
    stock: cfg({ paint: p('Ivory', '#E9E3D0', 'solid'), rim: 'knockoff', seat: 'vintage', leatherColor: '#6B3A1F', leatherColor2: '#6B3A1F', stitch: '#3E2010', trim: 'body', steering: 'wood', dash: '#3A2417' }),
    hotspots: [
      { at: 'engine', title: 'Three carburettors in the vee', text: 'The 1,971 cc straight-six breathes through hemispherical chambers. Its valves are worked by short pushrods that cross the head, so BMW could keep a single camshaft low in the block. Output was 80 PS.' },
      { at: 'grille', title: 'Tall kidneys', text: 'BMW first wore the double-kidney grille on the 303 of 1933. On the 328 it is narrow and upright, with headlamps blended into the wings rather than mounted on stalks.' },
      { at: 'boot', title: 'Spare wheel under a strap', text: 'The car weighed about 830 kg. A tubular frame, leather straps and a recessed spare wheel kept it light and easy to work on at the roadside.' },
      { at: 'flank', title: 'Mille Miglia, 1940', text: 'A streamlined 328 coupé driven by Huschke von Hanstein and Walter Bäumer won outright, averaging about 167 km/h.' },
    ],
  },
  {
    id: 'isetta-250', vehicle: 'isetta-250', name: 'BMW Isetta 250', short: 'Isetta', year: '1955', plate: 'IS 250', line: 'One cylinder, one door, 161,000 owners.', ...OPEN, trims: ['body'], seats: [], rims: ['steel', 'turbine'], exterior: ['brightwork', 'roof'],
    paints: [p('Red', '#B5231F', 'solid'), p('Light blue', '#8FB6C9', 'solid'), p('Mint', '#A9C9B1', 'solid'), p('Ivory', '#E9E3CF', 'solid'), p('Grey', '#8D9294', 'solid')],
    stock: cfg({ paint: p('Red', '#B5231F', 'solid'), seat: 'vintage', leather: 'cloth', leatherColor: '#C9C2B2', leatherColor2: '#8E1B1B', trim: 'body', steering: 'wood', dash: '#2A2B2D' }),
    labels: { front_door: 'Front door', trunk: 'Engine cover' },
    hotspots: [
      { at: 'door', title: 'The front is the door', text: 'The whole nose swings open and the steering column moves with it. You step straight in from the pavement and sit down.' },
      { at: 'engine', title: 'A motorcycle engine', text: 'BMW replaced the Italian two-stroke with its own 247 cc four-stroke single, taken from the R 25 motorcycle. It gave 12 PS and about 85 km/h.' },
      { at: 'wheel', title: 'A narrow rear track', text: 'The rear wheels sit so close together that the axle needs no differential.' },
      { at: 'flank', title: 'The car that kept BMW alive', text: 'Built under licence from Iso of Milan from 1955, the Isetta reached 161,728 cars by 1962 while the big V8 saloons lost money.' },
    ],
  },
  {
    id: '507', vehicle: '507', name: 'BMW 507', short: '507', year: '1956', plate: 'M 507', line: 'Two hundred and fifty-one built. Every one a loss.', ...OPEN,
    paints: [p('Feather White', '#EDEAE0', 'solid'), p('Japan Red', '#9C1A1C', 'solid'), p('Silver', '#B8BCC0', 'metallic'), p('Black', '#0A0B0C', 'solid'), p('Pale blue', '#9DB4C4', 'solid')],
    stock: cfg({ paint: p('Silver', '#B8BCC0', 'metallic'), rim: 'steel', seat: 'vintage', leatherColor: '#8E1B1B', leatherColor2: '#8E1B1B', stitch: '#4C0C0C', trim: 'body', steering: 'wood', dash: '#1A1A1C' }),
    hotspots: [
      { at: 'grille', title: 'Kidneys turned on their side', text: 'Albrecht Graf Goertz stretched the grille across the whole nose. The idea returned on the Z8 more than forty years later.' },
      { at: 'engine', title: 'The light-alloy V8', text: 'The 3,168 cc aluminium V8 made 150 PS with two Zenith carburettors.' },
      { at: 'flank', title: 'Vents that became a signature', text: 'The gills behind the front wheels carry a roundel on their crossbar. BMW has quoted them on roadsters ever since.' },
      { at: 'cabin', title: 'Elvis Presley’s 507', text: 'Presley drove one while serving with the US Army in Germany. BMW Classic restored that car in Feather White in 2016.' },
    ],
  },
  {
    id: 'e9-30csl', vehicle: 'e9-30csl', name: 'BMW 3.0 CSL', short: '3.0 CSL', year: '1972', plate: 'M CSL 73', line: 'L for Leichtbau. Then came the wings.', ...CLASSIC, rims: ['turbine', 'bbs', 'campagnolo', 'steel', 'star'], seats: ['classic', 'sport', 'bucket'],
    paints: [P.chamonix, P.polaris, P.taiga, P.golf, P.fjord, P.verona, P.inka, P.atlantik],
    stock: cfg({ paint: P.chamonix, rim: 'turbine', leatherColor: '#16171A', leather: 'cloth', leatherColor2: '#2A2C30', trim: 'walnut' }),
    hotspots: [
      { at: 'roof', title: 'Thin steel, alloy panels', text: 'Doors, bonnet and boot lid were aluminium, side glass was thinner and sound-deadening was left out. The CSL came in around 200 kg below the standard coupé.' },
      { at: 'boot', title: 'The kit in the boot', text: 'The aerodynamic package of 1973 was not approved for German roads, so BMW delivered the rear wing loose in the boot. Fans called the car the Batmobile. Fit it in the studio.' },
      { at: 'engine', title: '3,153 cc', text: 'The last road cars had 206 PS. The racing version ran up to 3.5 litres and won the European Touring Car Championship in 1973 and every year from 1975 to 1979.' },
      { at: 'flank', title: 'First BMW with M stripes', text: 'Light blue, dark blue and red appeared on the works CSL in 1973, the first full season of BMW Motorsport GmbH.' },
    ],
  },
  {
    id: 'e25-turbo', vehicle: 'e25-turbo', name: 'BMW Turbo', short: 'Turbo', year: '1972', plate: '', line: 'Paul Bracq’s gift to the Olympic summer.', ...CLASSIC, rims: ['turbine', 'campagnolo', 'bbs'], seats: ['sport', 'classic'], exterior: ['glass'],
    paints: [p('Signal red', '#D2331C', 'solid'), p('Chamonix', '#EDEBE1', 'solid', '085'), p('Inka', '#E8761A', 'solid', '022'), P.polaris],
    stock: cfg({ paint: p('Signal red', '#D2331C', 'solid'), rim: 'turbine', seat: 'sport', leather: 'cloth', leatherColor: '#1B1C1F', leatherColor2: '#33363A', trim: 'aluminium' }),
    labels: { trunk: 'Engine cover', hood: 'Front lid' },
    hotspots: [
      { at: 'engine', title: 'Turbocharged, and in the middle', text: 'A 2.0-litre turbocharged four sat across the car behind the seats. BMW quoted up to 280 PS and a top speed of about 250 km/h.' },
      { at: 'cabin', title: 'A cockpit that watched the road', text: 'A radar warned the driver of the distance to the car ahead, long before production cars could do it. The angled dashboard set the pattern for the first 3 Series.' },
      { at: 'grille', title: 'Foam-filled bumpers', text: 'The nose and tail were deformable foam that could spring back after small knocks, painted in a colour chosen to be seen.' },
      { at: 'door', title: 'Gullwing doors', text: 'Two cars were built for the 1972 Olympic year. The shape led directly to the M1.' },
    ],
  },
  {
    id: '2002-turbo', vehicle: '2002-turbo', name: 'BMW 2002 turbo', short: '2002 turbo', year: '1973', plate: 'M TU 2002', line: 'Europe’s first production turbo.', ...CLASSIC,
    paints: [P.chamonix, P.polaris],
    stock: cfg({ paint: P.chamonix, rim: 'steel', leather: 'nappa', leatherColor: '#16171A', spoiler: 'lip', trim: 'piano' }),
    hotspots: [
      { at: 'engine', title: 'KKK and Kugelfischer', text: 'A KKK turbocharger and Kugelfischer mechanical injection took the 1,990 cc four to 170 PS and 240 Nm. Compression was dropped to 6.9:1 to survive the boost.' },
      { at: 'grille', title: 'Mirror writing', text: 'The word “turbo” ran backwards along the front spoiler so drivers ahead could read it in their mirrors. German politicians objected and it was soon dropped.' },
      { at: 'wheel', title: 'Bolted-on arches', text: 'Riveted wheel-arch extensions covered wider wheels, a look borrowed from the touring cars.' },
      { at: 'flank', title: 'Wrong autumn', text: 'It was shown weeks before the 1973 oil crisis. BMW ended production after 1,672 cars.' },
    ],
  },
  {
    id: 'e26-m1', vehicle: 'e26-m1', name: 'BMW M1', short: 'M1', year: '1978', plate: 'M E 26', line: 'The first car to carry the letter alone.', ...CLASSIC, rims: ['campagnolo', 'bbs', 'turbine', 'm_parallel'], seats: ['sport', 'bucket', 'classic'], leathers: ['nappa', 'cloth', 'alcantara'], exterior: ['mirrors', 'brightwork', 'glass'],
    paints: [p('Orange', '#E2571A', 'solid'), p('White', '#EFEFEA', 'solid'), p('Red', '#B81A1C', 'solid'), p('Dark blue', '#18294A', 'solid'), p('Black', '#0B0C0D', 'solid')],
    stock: cfg({ paint: p('Orange', '#E2571A', 'solid'), rim: 'campagnolo', seat: 'sport', leatherColor: '#16171A', leatherColor2: '#3A3D41', leather: 'cloth', mirrors: 'black', trim: 'piano' }),
    labels: { trunk: 'Engine cover', hood: 'Front lid' },
    hotspots: [
      { at: 'engine', title: 'M88', text: 'A 3,453 cc straight-six with four valves per cylinder, dry-sump lubrication and six throttles: 277 PS. The same family went on to power the M635CSi and the first M5.' },
      { at: 'tail', title: 'Two roundels', text: 'Giorgetto Giugiaro put a roundel at each rear corner. BMW has returned to the idea on the iX and XM.' },
      { at: 'flank', title: 'Procar', text: 'Too late for the championship it was built for, the M1 got a series of its own. Formula One drivers raced identical cars before Grands Prix in 1979 and 1980. Niki Lauda and Nelson Piquet took the titles.' },
      { at: 'cabin', title: '453 cars', text: 'That total includes the racing versions. It was BMW’s only mid-engined production car until the i8.' },
    ],
  },
  {
    id: 'e30-m3', vehicle: 'e30-m3', name: 'BMW M3', short: 'M3 E30', year: '1986', plate: 'M M 3', line: 'Built to race. Sold because it had to be.', ...MCAR, rims: ['bbs', 'm_parallel', 'csl', 'turbine', 'star'], exterior: ['roof', 'mirrors', 'hood', 'brightwork', 'glass'],
    paints: [P.alpine1, P.henna, P.zinnober, P.salmon, P.diamond, P.brilliant, P.macao, P.misano, P.sterling, P.nogaro],
    stock: cfg({ paint: P.henna, rim: 'bbs', rimFinish: 'silver', seat: 'sport', leather: 'cloth', leatherColor: '#1C1D20', leatherColor2: '#6A6E74', spoiler: 'wing', brightwork: 'black', trim: 'piano' }),
    hotspots: [
      { at: 'engine', title: 'S14', text: 'Four cylinders, 2,302 cc, four valves each and a racing appetite for revs: 200 PS, or 195 PS with a catalyst. Paul Rosche’s team had the first prototype running within two weeks.' },
      { at: 'wheel', title: 'Boxed arches', text: 'Only the bonnet and roof are shared with other two-door 3 Series. The flared wings cover race-width tyres and the wheels have five bolts instead of four.' },
      { at: 'roof', title: 'A rear window moved for air', text: 'The rear pillar is wider and the glass shallower so air reaches the wing cleanly.' },
      { at: 'flank', title: 'The most successful touring car', text: 'World Touring Car champion in 1987, DTM champion in 1987 and 1989, and winner of hundreds of races and hill climbs besides.' },
    ],
  },
  {
    id: 'e39-m5', vehicle: 'e39-m5', name: 'BMW M5', short: 'M5 E39', year: '1998', plate: 'M M 5', line: 'Eight throttles behind a quiet face.', ...MCAR,
    paints: [P.carbonblack, P.lemans, P.titan, P.imola, P.avus, P.anthracite, P.sterlinggrey, P.alpine, P.jet],
    stock: cfg({ paint: P.lemans, rim: 'm_parallel', rimFinish: 'graphite', seat: 'sport', leatherColor: '#B9BDC1', leatherColor2: '#B9BDC1', stitch: '#8A8D92', spoiler: 'lip', trim: 'aluminium', steering: 'm_sport' }),
    hotspots: [
      { at: 'engine', title: 'S62', text: 'The first V8 in an M car: 4,941 cc, 400 PS and 500 Nm, with a throttle for each cylinder and double VANOS.' },
      { at: 'tail', title: 'Four pipes', text: 'The quad exhaust began here and became the sign of an M car.' },
      { at: 'wheel', title: '18-inch M Parallel', text: 'Shadow-chrome wheels, 245 mm wide tyres in front and 275 mm behind.' },
      { at: 'cabin', title: 'One gearbox', text: 'A six-speed manual was the only choice. 20,482 cars were built by 2003.' },
    ],
  },
  {
    id: 'e46-m3-csl', vehicle: 'e46-m3-csl', name: 'BMW M3 CSL', short: 'M3 CSL', year: '2003', plate: 'M CS 46', line: '110 kilograms fewer than an M3.', ...MCAR, rims: ['csl', 'm_double', 'm_parallel', 'bbs', 'm_v'], seats: ['bucket', 'sport'],
    paints: [P.silvergrey, P.sapphire],
    stock: cfg({ paint: P.silvergrey, rim: 'csl', rimFinish: 'silver', seat: 'bucket', leather: 'alcantara', leatherColor: '#1B1C1E', leatherColor2: '#1B1C1E', roof: 'carbon', trim: 'carbon', diffuser: true, splitter: true }),
    hotspots: [
      { at: 'roof', title: 'Carbon where it counts', text: 'The CFRP roof saves six kilograms at the highest point of the car. The CSL weighed 1,385 kg.' },
      { at: 'engine', title: 'A carbon airbox you can hear', text: 'Bigger intakes, sharper cams and a carbon-fibre air collector lifted the S54 to 360 PS at 7,900 rpm.' },
      { at: 'boot', title: 'A tail pressed into shape', text: 'The boot lid has its spoiler moulded in. The floor beneath it was made from a paper honeycomb sandwich.' },
      { at: 'grille', title: 'One round hole', text: 'The opening on the left of the bumper feeds the intake directly.' },
    ],
  },
  {
    id: 'e52-z8', vehicle: 'e52-z8', name: 'BMW Z8', short: 'Z8', year: '2000', plate: 'M Z 8', line: 'If the 507 had never stopped.', ...MCAR, rims: ['star', 'm_parallel', 'm_double'], seats: ['modern', 'sport'], steering: ['m_classic', 'm_sport'], trims: ['body', 'aluminium', 'carbon'], exterior: ['mirrors', 'brightwork'],
    paints: [P.titan, P.brightred, P.jet, P.topaz, P.stratus],
    stock: cfg({ paint: P.titan, rim: 'star', seat: 'modern', leatherColor: '#8E1218', leatherColor2: '#16171A', stitch: '#4C0C0C', trim: 'body', steering: 'm_classic' }),
    hotspots: [
      { at: 'cabin', title: 'Instruments in the middle', text: 'The dials sit at the centre of the dashboard and lean towards the driver, leaving a clear view over the bonnet.' },
      { at: 'flank', title: 'Vents from the 507', text: 'Henrik Fisker drew the exterior. The side indicators hide inside the chrome bars of the vents.' },
      { at: 'engine', title: 'The M5’s V8', text: 'The 400 PS S62 sits behind the front axle line, giving 50:50 weight distribution and 0–100 km/h in 4.7 seconds.' },
      { at: 'door', title: 'Aluminium spaceframe', text: 'The frame was welded by hand at Dingolfing and the car finished in Munich. 5,703 were made.' },
    ],
  },
  {
    id: 'e53-x5', vehicle: 'e53-x5', name: 'BMW X5 4.4i', short: 'X5', year: '1999', plate: 'M X 5', line: 'BMW would not call it an SUV.', ...MCAR, rims: ['star', 'm_parallel', 'm_double', 'bbs'], seats: ['comfort', 'sport'], trims: ['walnut', 'maple', 'aluminium', 'carbon'], exterior: ['roof', 'mirrors', 'brightwork', 'glass'],
    paints: [P.titan, P.sapphire, P.alpine, P.topaz, P.imola, P.toledo, P.sterlinggrey, P.estoril],
    stock: cfg({ paint: P.topaz, rim: 'star', seat: 'comfort', leatherColor: '#B7A98F', leatherColor2: '#B7A98F', stitch: '#8E8068', trim: 'walnut', steering: 'm_sport' }),
    hotspots: [
      { at: 'flank', title: 'Sports Activity Vehicle', text: 'BMW coined the term to stress that this was a road car first, with a unitary body and independent suspension all round.' },
      { at: 'boot', title: 'A split tailgate', text: 'The upper part lifts and the lower part folds down to make a sill you can sit on.' },
      { at: 'wheel', title: 'Drive to all four', text: 'Early cars sent 38 percent of torque forward and 62 percent back at all times. xDrive arrived with the 2003 update.' },
      { at: 'engine', title: 'M62 V8', text: 'The launch car’s 4.4-litre V8 gave 286 PS and 440 Nm.' },
    ],
  },
  {
    id: 'g42-m240i', vehicle: 'g42-m240i', name: 'BMW M240i xDrive', short: 'M240i', year: '2021', plate: 'M M 240', line: 'A straight-six, a short wheelbase and a proper boot lid.', ...NOW,
    paints: [p('Thundernight', '#3B2149', 'metallic'), P.alpine, P.portimao, p('Brooklyn Grey', '#8B9093', 'metallic', 'C4P'), P.sapphire, p('Melbourne Red', '#8E1220', 'metallic', 'A75'), p('Mineral Grey', '#55585C', 'metallic', 'B39')],
    stock: cfg({ paint: p('Thundernight', '#3B2149', 'metallic'), rim: 'm_double', rimFinish: 'graphite', caliper: '#1D4FA0', seat: 'sport', leather: 'nappa', leatherColor: '#17181A', leatherColor2: '#17181A', stitch: '#2F6FC0', roof: 'body', mirrors: 'black', brightwork: 'black', spoiler: 'lip', trim: 'aluminium', steering: 'm_modern' }),
    hotspots: [
      { at: 'headlight', title: 'One round eye a side', text: 'Each headlamp has a single projector, a nod to the round lamps of the 1966 1600-2.' },
      { at: 'engine', title: 'B58', text: 'A 2,998 cc straight-six with one twin-scroll turbocharger, 374 PS and 500 Nm. It was the only car in its class with six cylinders.' },
      { at: 'grille', title: 'Kidneys that breathe', text: 'Upright flaps behind the frame open only when the engine needs cooling air.' },
      { at: 'wheel', title: 'Close to fifty-fifty', text: 'Rear-biased all-wheel drive, an M Sport differential and nearly equal weight on both axles.' },
    ],
  },
  {
    id: 'g82-m4', vehicle: 'g82-m4', name: 'BMW M4 Competition', short: 'M4', year: '2021', plate: 'M M 4', line: 'Five hundred and ten horsepower, and nothing shy about it.', ...NOW,
    paints: [P.saopaulo, P.isleofman, P.toronto, P.portimao, P.alpine, P.brooklyn, P.skyscraper, P.sapphire],
    stock: cfg({ paint: P.isleofman, rim: 'm_v', rimFinish: 'black', caliper: '#1D4FA0', seat: 'bucket', leather: 'merino', leatherColor: '#C5501C', leatherColor2: '#121315', stitch: '#E8E9EA', roof: 'carbon', mirrors: 'black', brightwork: 'black', spoiler: 'lip', trim: 'carbon', steering: 'm_modern' }),
    hotspots: [
      { at: 'grille', title: 'Kidneys at full height', text: 'The tall frameless grille recalls the 328 and feeds the radiators of a 510 PS engine.' },
      { at: 'engine', title: 'S58', text: 'A 2,993 cc straight-six with two turbochargers, a closed-deck block and a forged crankshaft. Its cylinder-head core is 3D-printed in sand.' },
      { at: 'roof', title: 'Carbon roof', text: 'Standard on the coupé, with two channels that guide air to the rear spoiler.' },
      { at: 'wheel', title: 'Ten-stage traction control', text: 'M Traction Control lets the driver choose how much the rear wheels may slip.' },
    ],
  },
  {
    id: 'i01-i3', vehicle: 'i01-i3', name: 'BMW i3', short: 'i3', year: '2013', plate: 'M I 3 E', line: 'A carbon-fibre city car, eight years early.', ...NOW, rims: ['blade', 'aero', 'star', 'turbine'], seats: ['modern', 'comfort'], steering: ['yoke', 'm_modern', 'm_sport'], trims: ['oak', 'piano', 'aluminium'], leathers: ['cloth', 'nappa', 'merino'], hides: HIDE_I, exterior: ['roof', 'mirrors', 'glass'],
    paints: [p('Capparis White', '#EDEEEC', 'solid'), p('Solar Orange', '#D9621E', 'metallic'), p('Ionic Silver', '#B7BCC0', 'metallic'), p('Fluid Black', '#0D0E10', 'solid'), p('Protonic Blue', '#1F6BC0', 'metallic'), p('Mineral Grey', '#55585C', 'metallic')],
    stock: cfg({ paint: p('Capparis White', '#EDEEEC', 'solid'), rim: 'blade', rimFinish: 'black', seat: 'modern', leather: 'cloth', leatherColor: '#A9ACAE', leatherColor2: '#8A8478', stitch: '#1477D4', roof: 'black', trim: 'oak', steering: 'yoke', dash: '#3C3F42' }),
    hotspots: [
      { at: 'door', title: 'No centre pillar', text: 'The rear doors are hinged at the back. The carbon-fibre cell is strong enough to leave the opening clear.' },
      { at: 'cabin', title: 'Life and Drive', text: 'A carbon-fibre passenger cell is bonded to an aluminium chassis that holds the battery and motor. The whole car weighed about 1,195 kg.' },
      { at: 'wheel', title: 'Tall, narrow tyres', text: 'Wheels of 19 inches with tyres only 155 mm wide cut drag without losing grip area.' },
      { at: 'engine', title: '170 PS at the back', text: 'BMW’s own synchronous motor drives the rear wheels. Around 250,000 i3s were built in Leipzig up to 2022.' },
    ],
  },
  {
    id: 'i12-i8', vehicle: 'i12-i8', name: 'BMW i8', short: 'i8', year: '2014', plate: 'M I 8 E', line: 'Three cylinders, one motor, doors that fly.', ...NOW, rims: ['blade', 'aero', 'star', 'm_v'], seats: ['modern', 'bucket'], hides: HIDE_I, exterior: ['roof', 'mirrors', 'glass'],
    paints: [p('Crystal White', '#EDEFF0', 'pearl'), p('Ionic Silver', '#B7BCC0', 'metallic'), p('Protonic Blue', '#1F6BC0', 'metallic'), p('Sophisto Grey', '#3E4044', 'metallic'), p('Protonic Red', '#A3121B', 'metallic'), p('E-Copper', '#B25A33', 'metallic')],
    stock: cfg({ paint: p('Protonic Blue', '#1F6BC0', 'metallic'), rim: 'blade', rimFinish: 'graphite', seat: 'modern', leatherColor: '#C2C6CA', leatherColor2: '#1D2126', stitch: '#1477D4', roof: 'black', trim: 'aluminium' }),
    labels: { trunk: 'Rear hatch' },
    hotspots: [
      { at: 'door', title: 'Swivel doors', text: 'The doors lift up and forward. Their inner structure is carbon-fibre-reinforced plastic under aluminium skin.' },
      { at: 'engine', title: 'Petrol behind, electric ahead', text: 'A 1.5-litre three-cylinder drives the rear wheels with 231 PS while a 131 PS motor drives the front. Together: 362 PS.' },
      { at: 'headlight', title: 'Laser light', text: 'The i8 was the first production car to be offered with laser high beam, reaching up to 600 metres.' },
      { at: 'tail', title: 'Air as bodywork', text: 'Air flows between roof and rear wing through open channels. The drag coefficient is 0.26.' },
    ],
  },
  {
    id: 'na5-ix3', vehicle: 'na5-ix3', name: 'BMW iX3 50 xDrive', short: 'iX3', year: '2025', plate: 'M IX 3 E', line: 'The first car of the Neue Klasse.', ...NOW, rims: ['aero', 'blade', 'star', 'm_v'], seats: ['modern', 'comfort'], hides: HIDE_I, trims: ['oak', 'aluminium', 'piano'], exterior: ['roof', 'mirrors', 'glass'],
    paints: [p('Ocean Wave Blue', '#2E5E86', 'metallic'), P.alpine, P.sapphire, p('Space Silver', '#B3B7BA', 'metallic'), p('Polarized Grey', '#6D7276', 'metallic'), p('Eucalyptus Green', '#7E8E7F', 'metallic')],
    stock: cfg({ paint: p('Ocean Wave Blue', '#2E5E86', 'metallic'), rim: 'aero', rimFinish: 'graphite', seat: 'modern', leatherColor: '#E6E8E9', leatherColor2: '#A9ACAE', stitch: '#8A8D92', roof: 'black', mirrors: 'black', brightwork: 'black', trim: 'oak', steering: 'm_modern', dash: '#8D9296', ambient: '#FF8A4A' }),
    labels: { hood: 'Front compartment' },
    hotspots: [
      { at: 'grille', title: 'Upright kidneys, drawn in light', text: 'Lit outlines replace chrome. The narrow upright shape goes back to the first Neue Klasse of the 1960s.' },
      { at: 'cabin', title: 'BMW Panoramic Vision', text: 'Information is projected on a dark band across the whole foot of the windscreen, where everyone in the car can see it.' },
      { at: 'engine', title: '800 volts', text: 'Sixth-generation eDrive charges at up to 400 kW. BMW quotes up to 805 km of WLTP range from a 108.7 kWh battery.' },
      { at: 'flank', title: 'Four superbrains', text: 'Four central computers run the car. The one called Heart of Joy handles drive, braking and recuperation together.' },
    ],
  },
  {
    id: 'vision-neue-klasse', vehicle: 'vision-neue-klasse', name: 'BMW Vision Neue Klasse', short: 'Vision', year: '2023', plate: '', line: 'A saloon with almost nothing left on it.', ...NOW, rims: ['aero', 'blade', 'turbine'], seats: ['modern', 'comfort'], hides: HIDE_I, steering: ['yoke', 'm_modern'], trims: ['oak', 'aluminium'], leathers: ['cloth', 'alcantara'], exterior: ['roof', 'mirrors', 'glass'],
    paints: [p('Joyous Bright', '#E9E6D4', 'pearl'), P.polaris, P.fjord, P.inka],
    stock: cfg({ paint: p('Joyous Bright', '#E9E6D4', 'pearl'), rim: 'aero', rimFinish: 'white', seat: 'modern', leather: 'cloth', leatherColor: '#D9C46A', leatherColor2: '#E4E2D8', stitch: '#8A8D92', trim: 'oak', steering: 'yoke', dash: '#CFCDC2', ambient: '#FFD27A' }),
    hotspots: [
      { at: 'grille', title: 'Grille and headlamps in one', text: 'The kidneys stretch across the front and merge with the lamps into a single lit surface, much like the 1960s saloons.' },
      { at: 'roof', title: 'More glass, less car', text: 'Large windows and a clean glasshouse recall the first Neue Klasse, the 1500 of 1961.' },
      { at: 'cabin', title: 'Without chrome or leather', text: 'BMW built the interior without either, to test what a car made mostly of recycled material might feel like.' },
      { at: 'wheel', title: 'Sixth-generation eDrive', text: 'BMW promised 30 percent more range, 30 percent faster charging and 25 percent better efficiency from the platform.' },
    ],
  },
];

export const carById = (id: string) => CARS.find((c) => c.id === id);
export const stockConfig = (id: string): CarConfig => ({ ...(carById(id)?.stock ?? BASE) });
