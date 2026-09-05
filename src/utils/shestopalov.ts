import { NatalChartResult, AspectData } from "../types";

export type ElementType = 'PLANET_IN_HOUSE' | 'HOUSE_RULER' | 'SECOND_HOUSE_RULER' | 'LILITH' | 'LILITH_8TH';

export interface HouseElement {
  planet: string; // "Sun", "Moon", "Lilith", etc.
  type: ElementType;
  source: string; // Description of source
  houseNumber: number; // The house this element belongs to
}

export interface ConnectionDetail {
    elementA: string;
    elementB: string;
    aspectType: string | null;
    polarity: 'positive' | 'negative';
    connectionType: 'EXTERNAL' | 'INTERNAL';
    source: string;
}

export interface SummaryCell {
    positive: number;
    negative: number;
    total: number;
    details: ConnectionDetail[];
}

export interface ShestopalovHouseStructure {
  houseNumber: number;
  cuspSign: string;
  cuspDegree: number;
  elements: HouseElement[];
}

const ZODIAC_SIGNS = [
  "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
  "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"
];

const RULERS: Record<string, string[]> = {
  "Aries": ["Pluto", "Mars"],
  "Taurus": ["Venus"],
  "Gemini": ["Mercury"],
  "Cancer": ["Moon"],
  "Leo": ["Sun"],
  "Virgo": ["Mercury"],
  "Libra": ["Venus"],
  "Scorpio": ["Mars", "Pluto"],
  "Sagittarius": ["Jupiter", "Neptune"],
  "Capricorn": ["Saturn", "Uranus"],
  "Aquarius": ["Uranus", "Saturn"],
  "Pisces": ["Neptune", "Jupiter"],
};

const EVIL_PLANETS = new Set(["Mars", "Saturn", "Uranus", "Neptune", "Pluto", "Lilith"]);
const EVIL_HOUSES = new Set([6, 8, 12]);

function isEvilPlanet(planetName: string): boolean {
  return EVIL_PLANETS.has(planetName);
}

function isEvilHouse(houseNumber: number): boolean {
  return EVIL_HOUSES.has(houseNumber);
}

function getSignFromLon(lon: number): number {
  return Math.floor((lon % 360) / 30);
}

export function getShestopalovElements(chart: NatalChartResult): ShestopalovHouseStructure[] {
  const result: ShestopalovHouseStructure[] = [];
  const lilith = chart.celestial_bodies.find(b => b.name_en === "Lilith" || b.name_ru.includes("Лилит"));

  chart.houses_data.houses.forEach((house) => {
    const elements: HouseElement[] = [];

    // Planets in house
    house.planets.forEach(p => {
      elements.push({ planet: p.name_en, type: 'PLANET_IN_HOUSE', source: `In house ${house.number}`, houseNumber: house.number });
    });

    // Lilith rule
    if (lilith && lilith.house === house.number) {
      elements.push({ planet: 'Lilith', type: 'LILITH', source: `In house ${house.number}`, houseNumber: house.number });
    }
    if (house.number === 8 && lilith) {
      elements.push({ planet: 'Lilith', type: 'LILITH_8TH', source: `8th house`, houseNumber: house.number });
    }

    // Ruler calculation
    const cuspLon = house.cusp_longitude;
    const nextCuspLon = house.next_cusp_longitude;
    const houseSpan = (nextCuspLon - cuspLon + 360) % 360;

    const signsInHouse: { signIndex: number, span: number }[] = [];
    let currentLon = cuspLon;
    let remainingSpan = houseSpan === 0 ? 30 : houseSpan;
    
    while (remainingSpan > 0) {
      const currentSignIdx = getSignFromLon(currentLon);
      const endOfSign = (currentSignIdx + 1) * 30;
      const spanInSign = Math.min(remainingSpan, (endOfSign - currentLon + 360) % 360 || 30);
      signsInHouse.push({ signIndex: currentSignIdx, span: spanInSign });
      remainingSpan -= spanInSign;
      currentLon = (currentLon + spanInSign) % 360;
    }

    const cuspSignName = ZODIAC_SIGNS[house.sign_index];
    RULERS[cuspSignName].forEach((ruler, i) => {
        elements.push({ planet: ruler, type: i === 0 ? 'HOUSE_RULER' : 'SECOND_HOUSE_RULER', source: `Cusp ruler ${cuspSignName}`, houseNumber: house.number });
    });

    signsInHouse.slice(1).forEach((sign) => {
        let isIncluded = false;
        if (sign.span >= 30 || sign.span >= 13.5) {
            isIncluded = true;
        } else if (houseSpan < 30 && signsInHouse.length >= 2 && signsInHouse[1].span > signsInHouse[0].span) {
             isIncluded = true;
        }

        if (isIncluded) {
            const signName = ZODIAC_SIGNS[sign.signIndex];
            RULERS[signName].forEach((ruler, i) => {
                if (!elements.find(e => e.planet === ruler && e.type === (i === 0 ? 'HOUSE_RULER' : 'SECOND_HOUSE_RULER'))) {
                    elements.push({ planet: ruler, type: i === 0 ? 'HOUSE_RULER' : 'SECOND_HOUSE_RULER', source: `Included ruler ${signName}`, houseNumber: house.number });
                }
            });
        }
    });

    result.push({
      houseNumber: house.number,
      cuspSign: house.sign_name_en,
      cuspDegree: house.degree_in_sign,
      elements
    });
  });

  return result;
}

export function calculateSummaryMatrix(chart: NatalChartResult): SummaryCell[][] {
    const elements = getShestopalovElements(chart);
    const matrix: SummaryCell[][] = Array.from({ length: 12 }, () =>
        Array.from({ length: 12 }, () => ({ positive: 0, negative: 0, total: 0, details: [] }))
    );

    const aspectMap = new Map<string, AspectData>();
    chart.aspects.forEach(a => aspectMap.set(`${a.body1_id}-${a.body2_id}`, a));

    const isMajorAspect = (asp: string) => ['conjunction', 'sextile', 'square', 'trine', 'opposition'].includes(asp);

    for (let h1 = 1; h1 <= 12; h1++) {
        for (let h2 = 1; h2 <= 12; h2++) {
            const cell = matrix[h1 - 1][h2 - 1];
            const e1s = elements[h1 - 1].elements;
            const e2s = elements[h2 - 1].elements;

            // 1. Internal Connections
            e1s.forEach(el1 => {
                if (e2s.find(el2 => el2.planet === el1.planet)) {
                    const isNegative = isEvilPlanet(el1.planet) || isEvilHouse(h1) || isEvilHouse(h2);
                    const polarity = isNegative ? 'negative' : 'positive';
                    
                    cell[polarity]++;
                    cell.total++;
                    cell.details.push({
                        elementA: el1.planet,
                        elementB: el1.planet,
                        aspectType: null,
                        polarity,
                        connectionType: 'INTERNAL',
                        source: `${el1.source} / ${el1.planet} in both`
                    });
                }
            });

            // 2. External Connections
            e1s.forEach(el1 => {
                e2s.forEach(el2 => {
                    const asp = aspectMap.get(`${el1.planet}-${el2.planet}`) || aspectMap.get(`${el2.planet}-${el1.planet}`);
                    if (asp && isMajorAspect(asp.aspect_id)) {
                        let polarity: 'positive' | 'negative' = 'positive';
                        
                        if (asp.aspect_id === 'conjunction') {
                            const isNegative = isEvilPlanet(el1.planet) || isEvilPlanet(el2.planet) || isEvilHouse(h1) || isEvilHouse(h2);
                            polarity = isNegative ? 'negative' : 'positive';
                        } else if (asp.aspect_id === 'square' || asp.aspect_id === 'opposition') {
                            polarity = 'negative';
                        } else {
                            polarity = 'positive';
                        }

                        cell[polarity]++;
                        cell.total++;
                        cell.details.push({
                            elementA: el1.planet,
                            elementB: el2.planet,
                            aspectType: asp.aspect_id,
                            polarity,
                            connectionType: 'EXTERNAL',
                            source: `${el1.source} - ${el2.source}`
                        });
                    }
                });
            });
        }
    }
    return matrix;
}
