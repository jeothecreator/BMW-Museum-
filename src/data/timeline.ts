export type Kind = 'Company' | 'Design' | 'Engines' | 'Motorsport' | 'M' | 'Electric';
export interface Moment {
  year: number;
  title: string;
  kind: Kind;
  text: string;
  cars: string[];
  /** a year that gets a stop of its own on the line */
  major?: boolean;
  /** a smaller entry between the big ones */
  quiet?: boolean;
}
export const KINDS: Kind[] = ['Company', 'Design', 'Engines', 'Motorsport', 'M', 'Electric'];

export const TIMELINE: Moment[] = [
  { year: 1916, title: 'Aircraft in Munich', kind: 'Company', major: true, cars: [], text: 'Bayerische Flugzeugwerke is registered on 7 March 1916. BMW counts this as its founding day, though the name comes from a neighbour, the engine maker Rapp.' },
  { year: 1917, title: 'A name and a roundel', kind: 'Company', cars: [], text: 'Rapp Motorenwerke becomes Bayerische Motoren Werke. The trademark filed in October puts the Bavarian colours inside Rapp’s ring. The spinning propeller story came later, from an advertisement of 1929.' },
  { year: 1919, title: '9,760 metres', kind: 'Engines', cars: [], text: 'Franz Zeno Diemer climbs to 9,760 metres in an aircraft powered by a BMW IV engine, higher than anyone had flown. The Treaty of Versailles soon stops German aircraft engine production.' },
  { year: 1923, title: 'The R 32', kind: 'Engines', major: true, cars: [], text: 'Max Friz lays a flat twin across a motorcycle frame and drives the rear wheel by shaft. BMW’s boxer motorcycles still follow the plan.' },
  { year: 1928, title: 'A car factory in Eisenach', kind: 'Company', major: true, cars: ['3-15'], text: 'BMW buys the Dixi works and with it a licence to build the Austin Seven. The following year the car goes on sale as the BMW 3/15 PS.' },
  { year: 1933, title: 'Six cylinders and two kidneys', kind: 'Design', major: true, cars: ['303', '315-1'], text: 'The 303 brings BMW’s first straight-six and its first double-kidney grille. Both have lasted.' },
  { year: 1936, title: 'The 328 arrives', kind: 'Motorsport', major: true, cars: ['328', '326', '327-28'], text: 'Ernst Henne wins with an unannounced roadster at the Nürburgring in June. The 328 dominates two-litre racing until the war.' },
  { year: 1940, title: 'Mille Miglia', kind: 'Motorsport', cars: ['328'], text: 'A streamlined 328 coupé wins in Italy at an average of about 167 km/h, driven by Huschke von Hanstein and Walter Bäumer.' },
  { year: 1941, title: 'War production and forced labour', kind: 'Company', major: true, cars: ['335'], text: 'Car production ends and BMW builds aircraft engines for the regime. Tens of thousands of forced labourers, prisoners of war and concentration camp inmates are made to work in its plants. BMW acknowledges this part of its history publicly today.' },
  { year: 1948, title: 'Starting again', kind: 'Company', cars: [], text: 'The Eisenach plant is lost to the Soviet zone and Munich is in ruins. The single-cylinder R 24 motorcycle is the first post-war BMW.' },
  { year: 1952, title: 'The Baroque Angel', kind: 'Design', major: true, cars: ['501', '502'], text: 'Deliveries of the 501 saloon begin. It is comfortable, beautifully made and far too expensive for the Germany of its time. A light-alloy V8 follows in 1954.' },
  { year: 1955, title: 'One door, and two sports cars', kind: 'Design', major: true, cars: ['isetta-250', '503', '507', '600'], text: 'Within months BMW shows the bubble-shaped Isetta and the V8-powered 503 and 507. The small car keeps the lights on; the beautiful ones lose money.' },
  { year: 1959, title: 'The meeting that saved BMW', kind: 'Company', major: true, cars: ['700'], text: 'On 9 December small shareholders and dealers block a sale to Daimler-Benz. Herbert Quandt raises his stake and pays for a new range. The 700 buys time.' },
  { year: 1961, title: 'Neue Klasse', kind: 'Design', major: true, cars: ['1500', '1800-ti-sa', '2000-cs'], text: 'The 1500 fills the gap between small and large cars. Wilhelm Hofmeister’s team bends the window line forward at its foot, a kink that becomes a signature.' },
  { year: 1966, title: 'The two-door', kind: 'Design', cars: ['1600-2'], text: 'The 1600-2 is shown on BMW’s fiftieth birthday and begins the 02 Series.' },
  { year: 1968, title: '2002, and six cylinders again', kind: 'Engines', major: true, cars: ['2002', '2800', '2002-tii'], text: 'The two-litre 02 makes BMW’s name in America. The new M30 straight-six takes the brand back to large saloons and stays in production for almost three decades.' },
  { year: 1969, title: 'Turbo on track', kind: 'Motorsport', cars: ['2002'], text: 'Dieter Quester wins the European Touring Car Championship in a turbocharged 2002 TI.' },
  { year: 1972, title: 'Motorsport GmbH', kind: 'M', major: true, cars: ['e25-turbo', '1602-elektro', 'e12-520', '30-cs'], text: 'BMW Motorsport GmbH is founded in May. The first 5 Series goes on sale, the Turbo concept appears, and two electric 1602s lead the Olympic marathon in Munich.' },
  { year: 1973, title: 'Batmobile and turbo', kind: 'Motorsport', major: true, cars: ['e9-30csl', '2002-turbo'], text: 'The winged 3.0 CSL takes the European title. The 2002 turbo arrives with the oil crisis. BMW moves into its four-cylinder tower beside the new museum bowl.' },
  { year: 1975, title: 'The 3 Series', kind: 'Design', major: true, cars: ['e21-320', 'e21-323i'], text: 'The E21 replaces the 02 and turns its instrument panel towards the driver.' },
  { year: 1978, title: 'M1', kind: 'M', major: true, cars: ['e26-m1', 'm1-procar', 'm535i-e12'], text: 'The first car to carry the letter M alone. A year later Formula One drivers race identical M1s before Grands Prix.' },
  { year: 1983, title: 'World champion', kind: 'Motorsport', major: true, cars: ['e28-524td'], text: 'Nelson Piquet wins the Formula One title in a Brabham BMW, the first champion with a turbocharged engine. Its four-cylinder block comes from the M10 road car family.' },
  { year: 1984, title: 'The first M5', kind: 'M', cars: ['e28-m5', 'e24-m635csi', 'e23-745i'], text: 'The M1’s engine moves into a plain 5 Series and a coupé.' },
  { year: 1986, title: 'M3', kind: 'M', major: true, cars: ['e30-m3', 'e30-325ix', 'e30-m3-sport-evo'], text: 'Built to meet Group A rules, the E30 M3 wins the World Touring Car Championship in its first season.' },
  { year: 1987, title: 'Twelve cylinders', kind: 'Engines', cars: ['e32-750il', 'e31-850i'], text: 'The 750i has Germany’s first V12 car engine since the thirties, cast in aluminium.' },
  { year: 1989, title: 'Z1 and 8 Series', kind: 'Design', cars: ['z1', 'e31-850i', 'e34-m5'], text: 'BMW Technik’s Z1 drops its doors into the sills. The 850i arrives as the most complex coupé BMW has built.' },
  { year: 1992, title: 'VANOS', kind: 'Engines', major: true, cars: ['e36-m3', 'e31-850csi'], text: 'Variable valve timing appears on the M50 six and gives the second M3 its flexibility.' },
  { year: 1994, title: 'Built in Carolina', kind: 'Company', cars: ['e36-7-z3', 'e38-750il'], text: 'Production begins at Spartanburg, South Carolina. The same year BMW buys the Rover Group, which it gives up in 2000.' },
  { year: 1995, title: 'Le Mans, by proxy', kind: 'Motorsport', cars: ['e36-7-z3'], text: 'A McLaren F1 GTR wins Le Mans at the first attempt with Paul Rosche’s BMW V12 behind its three seats.' },
  { year: 1998, title: 'Diesel wins', kind: 'Motorsport', cars: ['e36-320d-24h', 'e39-m5', 'e36-8-m-coupe'], text: 'A 320d takes the Nürburgring 24 Hours, the first diesel to win a 24-hour race. The E39 M5 makes its debut in Geneva.' },
  { year: 1999, title: 'Le Mans, and the X5', kind: 'Motorsport', major: true, cars: ['v12-lmr', 'e53-x5', 'e52-z8'], text: 'The V12 LMR wins the 24 Hours of Le Mans outright. In Detroit BMW unveils the X5 and a new name for the type: Sports Activity Vehicle.' },
  { year: 2001, title: 'Valves without a throttle', kind: 'Engines', cars: ['e46-m3', 'e65-760i'], text: 'Valvetronic controls the engine by valve lift alone. The new 7 Series introduces iDrive and Chris Bangle’s most argued-over design.' },
  { year: 2003, title: 'CSL and xDrive', kind: 'M', major: true, cars: ['e46-m3-csl', 'e83-x3', 'e53-x5-48is', 'e85-z4'], text: 'The M3 CSL revives the lightweight name. xDrive replaces fixed torque splits with a clutch that reacts in a fraction of a second.' },
  { year: 2005, title: 'Ten cylinders', kind: 'M', cars: ['e60-m5', 'e63-m6', 'e87-130i'], text: 'The E60 M5 takes a V10 that revs to 8,250 rpm from the road car side of the Formula One years.' },
  { year: 2007, title: 'V8 M3, and BMW Welt', kind: 'M', major: true, cars: ['e92-m3', 'e90-335i', 'e92-m3-gts'], text: 'The fourth M3 gets an eight-cylinder engine for the only time. BMW Welt opens opposite the museum in October.' },
  { year: 2008, title: 'Montreal', kind: 'Motorsport', cars: ['e71-x6', 'gina'], text: 'Robert Kubica gives BMW Sauber its only Formula One victory at the Canadian Grand Prix.' },
  { year: 2009, title: 'Vision EfficientDynamics', kind: 'Electric', cars: ['vision-efficientdynamics', 'e70-x5m'], text: 'A diesel hybrid sports car concept points straight at the i8.' },
  { year: 2011, title: 'BMW i', kind: 'Electric', major: true, cars: ['e82-activee', 'e82-1m', 'f10-m5'], text: 'BMW founds a sub-brand for electric cars and builds a carbon-fibre plant in Moses Lake, Washington.' },
  { year: 2013, title: 'i3', kind: 'Electric', major: true, cars: ['i01-i3', 'i12-i8'], text: 'The first series-production BMW designed as an electric car leaves Leipzig in September. The i8 follows in 2014.' },
  { year: 2016, title: 'One hundred years', kind: 'Company', major: true, cars: ['vision-next-100', 'f82-m4-gts', 'f87-m2'], text: 'BMW marks its centenary with the Vision Next 100, a concept whose skin moves with its wheels.' },
  { year: 2019, title: 'S58', kind: 'Engines', cars: ['f97-x3m', 'g20-m340i', 'f92-m8', 'g07-x7'], text: 'A new M straight-six appears first in the X3 M, with a cylinder head cast around a 3D-printed core.' },
  { year: 2021, title: 'iX and i4', kind: 'Electric', major: true, cars: ['i20-ix', 'g26-i4-m50', 'g82-m4', 'g08-ix3'], text: 'Fifth-generation eDrive reaches a new flagship and a saloon. The i4 M50 is the first electric car from BMW M.' },
  { year: 2022, title: 'Fifty years of M', kind: 'M', major: true, cars: ['csl-2022', 'g82-m4-csl', 'g09-xm', 'g81-m3-touring', 'g70-i7'], text: 'BMW M celebrates with the M4 CSL, fifty hand-built 3.0 CSLs, the first M3 Touring and the XM.' },
  { year: 2023, title: 'Vision Neue Klasse', kind: 'Design', major: true, cars: ['vision-neue-klasse', 'i-vision-dee', 'g60-i5-m60', 'g87-m2'], text: 'A clean-sided saloon shown in Munich previews BMW’s largest investment.' },
  { year: 2024, title: 'Back at Le Mans', kind: 'Motorsport', cars: ['m-hybrid-v8', 'g90-m5', 'vision-nk-x', 'skytop'], text: 'The M Hybrid V8 returns BMW to the top class of the 24 Hours. The road-going M5 becomes a hybrid too.' },
  { year: 2025, title: 'The Neue Klasse goes into production', kind: 'Electric', major: true, cars: ['na5-ix3'], text: 'The iX3 is unveiled in September and built at a new plant in Debrecen, Hungary. It charges at up to 400 kW.' },
  { year: 2026, title: 'An electric 3 Series', kind: 'Electric', major: true, cars: ['na0-i3'], text: 'The i3 name returns in March on a saloon, the second car of the Neue Klasse, built in the main Munich plant.' },
];
