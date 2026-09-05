import { NatalChartResult, AspectData } from "../types";
import { getWesternHouseElements, WesternHouseElement } from "./western_elements";
import { evaluateConnection, Polarity } from "./western_evaluation";

export type ConnectionType = 
  | 'aspect' 
  | 'ruler_in_house' 
  | 'mutual_reception' 
  | 'ruler_rules_two' 
  | 'significator_in_house';

export interface WesternConnection {
  houseA: number;
  houseB: number;
  elementA: string;
  elementB: string;
  elementTypeA: string;
  elementTypeB: string;
  connectionType: ConnectionType;
  aspectType: string | null;
  polarity: Polarity;
  strength: number | null;
  source: string;
}

const WESTERN_RULERS: Record<string, string> = {
  "Aries": "Mars", "Taurus": "Venus", "Gemini": "Mercury",
  "Cancer": "Moon", "Leo": "Sun", "Virgo": "Mercury",
  "Libra": "Venus", "Scorpio": "Pluto", "Sagittarius": "Jupiter",
  "Capricorn": "Saturn", "Aquarius": "Uranus", "Pisces": "Neptune"
};

const isMajorAspect = (asp: string) => ['conjunction', 'sextile', 'square', 'trine', 'opposition'].includes(asp);

export function calculateWesternConnections(chart: NatalChartResult): WesternConnection[] {
  const connections: WesternConnection[] = [];
  const elements = getWesternHouseElements(chart);

  // Helper: Find aspect
  const getAspect = (nameA: string, nameB: string): AspectData | undefined => {
    return chart.aspects.find(a => 
      (a.body1_name_en === nameA && a.body2_name_en === nameB) ||
      (a.body1_name_en === nameB && a.body2_name_en === nameA)
    );
  };

  // Group elements by house
  const houseElements: Record<number, WesternHouseElement[]> = {};
  for (let i = 1; i <= 12; i++) houseElements[i] = [];
  elements.forEach(el => houseElements[el.house].push(el));

  // Helper: Map planet to houses it rules
  const getPlanetRulerships = (planet: string): number[] => {
    const ruledHouses = new Set<number>();
    elements.forEach(el => {
      if (el.planet === planet && el.role === 'house_ruler') {
        ruledHouses.add(el.house);
      }
    });
    return Array.from(ruledHouses);
  };

  // Helper: Add connection with evaluation
  const addConnection = (
    hA: number, hB: number, 
    eA: string, eB: string, 
    typeA: string, typeB: string, 
    connType: ConnectionType, 
    aspect: string | null, 
    source: string
  ) => {
    const evaluation = evaluateConnection(aspect, connType);
    connections.push({
      houseA: hA, houseB: hB,
      elementA: eA, elementB: eB,
      elementTypeA: typeA, elementTypeB: typeB,
      connectionType: connType,
      aspectType: aspect,
      polarity: evaluation.polarity,
      strength: evaluation.strength,
      source: source
    });
  };

  // 1. & 2. & 3. & 5. & 6. Aspect-based connections
  for (let hA = 1; hA <= 12; hA++) {
    for (let hB = 1; hB <= 12; hB++) {
      const elA = houseElements[hA];
      const elB = houseElements[hB];

      elA.forEach(eA => {
        elB.forEach(eB => {
          const aspect = getAspect(eA.planet, eB.planet);
          if (aspect && isMajorAspect(aspect.aspect_id)) {
            addConnection(
              hA, hB, eA.planet, eB.planet, eA.role, eB.role,
              'aspect', aspect.aspect_id, `western_aspect_${eA.role}_${eB.role}`
            );
          }
        });
      });
    }
  }

  // 4. & 7. Ruler/Significator in house
  elements.forEach(el => {
    if (el.role === 'house_ruler' || el.role === 'significator') {
      const planetBody = chart.celestial_bodies.find(b => b.name_en === el.planet);
      if (planetBody && planetBody.house) {
        addConnection(
          el.house, planetBody.house, el.planet, el.planet, el.role, 'planet_in_house',
          'ruler_in_house', null, 'western_ruler_in_house'
        );
      }
    }
  });

  // 8. Planet rules two houses
  for (let hA = 1; hA <= 12; hA++) {
    for (let hB = hA + 1; hB <= 12; hB++) {
      const rulersA = houseElements[hA].filter(e => e.role === 'house_ruler').map(e => e.planet);
      const rulersB = houseElements[hB].filter(e => e.role === 'house_ruler').map(e => e.planet);
      
      rulersA.forEach(r => {
        if (rulersB.includes(r)) {
          addConnection(
            hA, hB, r, r, 'house_ruler', 'house_ruler',
            'ruler_rules_two', null, 'western_ruler_rules_two'
          );
        }
      });
    }
  }

  // 9. Significator rules house
  elements.forEach(eA => {
    if (eA.role === 'significator') {
      const rules = getPlanetRulerships(eA.planet);
      rules.forEach(houseB => {
        if (eA.house !== houseB) {
          addConnection(
            eA.house, houseB, eA.planet, eA.planet, 'significator', 'house_ruler',
            'ruler_in_house', null, 'western_significator_rules_house'
          );
        }
      });
    }
  });

  // 10. Mutual Reception
  const planets = chart.celestial_bodies;
  for (let i = 0; i < planets.length; i++) {
    for (let j = i + 1; j < planets.length; j++) {
      const p1 = planets[i];
      const p2 = planets[j];
      
      const rulerOfP1Sign = WESTERN_RULERS[p1.sign_name_en];
      const rulerOfP2Sign = WESTERN_RULERS[p2.sign_name_en];
      
      if (rulerOfP1Sign === p2.name_en && rulerOfP2Sign === p1.name_en) {
        const housesP1 = getPlanetRulerships(p1.name_en);
        const housesP2 = getPlanetRulerships(p2.name_en);
        
        housesP1.forEach(hA => {
          housesP2.forEach(hB => {
            addConnection(
              hA, hB, p1.name_en, p2.name_en, 'house_ruler', 'house_ruler',
              'mutual_reception', null, 'western_mutual_reception'
            );
          });
        });
      }
    }
  }

  return connections;
}
