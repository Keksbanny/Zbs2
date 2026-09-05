import { NatalChartResult } from "../types";

export type WesternRole = 'planet_in_house' | 'house_ruler' | 'significator';

export interface WesternHouseElement {
  house: number;
  planet: string;
  role: WesternRole;
  source: string;
}

const WESTERN_RULERS: Record<string, string> = {
  "Aries": "Mars",
  "Taurus": "Venus",
  "Gemini": "Mercury",
  "Cancer": "Moon",
  "Leo": "Sun",
  "Virgo": "Mercury",
  "Libra": "Venus",
  "Scorpio": "Pluto",
  "Sagittarius": "Jupiter",
  "Capricorn": "Saturn",
  "Aquarius": "Uranus",
  "Pisces": "Neptune"
};

export function getWesternHouseElements(chart: NatalChartResult): WesternHouseElement[] {
  const elements: WesternHouseElement[] = [];

  chart.houses_data.houses.forEach((house) => {
    // 1. Планеты в доме
    house.planets.forEach((p) => {
      elements.push({
        house: house.number,
        planet: p.name_en,
        role: 'planet_in_house',
        source: 'natal_house_position'
      });
    });

    // 2. Управитель знака на куспиде (house_ruler)
    const ruler = WESTERN_RULERS[house.sign_name_en];
    if (ruler) {
      elements.push({
        house: house.number,
        planet: ruler,
        role: 'house_ruler',
        source: 'cusp_ruler'
      });
      // 3. Сигнификатор (в данной реализации - тот же управитель)
      elements.push({
        house: house.number,
        planet: ruler,
        role: 'significator',
        source: 'house_significator'
      });
    }
  });

  return elements;
}
