import { NatalChartResult, CelestialBody, HouseData, AspectData } from "../types";

export interface HouseFormulaResult {
  houseNumber: number;
  totalCount: number;
  positiveConnections: string[];
  neutralConnections: string[];
  negativeConnections: string[];
}

const PLANET_IDS = [
  "Sun",
  "Moon",
  "Mercury",
  "Venus",
  "Mars",
  "Jupiter",
  "Saturn",
  "Uranus",
  "Neptune",
  "Pluto",
];

const EVIL_HOUSES = [6, 8, 12];

export function classifyConnection(
  houseA: number,
  houseB: number,
  nature: "+" | "=" | "-" | "harmonious" | "dynamic" | "neutral"
): "+" | "=" | "-" {
  const hasEvil = EVIL_HOUSES.includes(houseA) || EVIL_HOUSES.includes(houseB);

  if (nature === "+" || nature === "harmonious") {
    return "+";
  }
  if (nature === "-" || nature === "dynamic") {
    return "-";
  }
  // Neutral ('=' or 'neutral')
  if (hasEvil) {
    return "-";
  }
  return "=";
}

export function calculateHouseFormulas(chart: NatalChartResult): HouseFormulaResult[] {
  const raw_cusps = chart.houses_data.raw_cusps;
  const houses = chart.houses_data.houses;

  const bodyMap = new Map<string, CelestialBody>();
  for (const b of chart.celestial_bodies) {
    bodyMap.set(b.id, b);
  }

  function getPlacementHouses(body: CelestialBody): number[] {
    const lon = body.longitude;
    let primaryHouse = body.house;
    if (!primaryHouse || primaryHouse < 1 || primaryHouse > 12) {
      primaryHouse = 1;
    }

    const housesSet = new Set<number>([primaryHouse]);

    const nextHouseNum = (primaryHouse % 12) + 1;
    const nextCuspLon = raw_cusps[nextHouseNum - 1];
    if (nextCuspLon !== undefined) {
      const dist = (nextCuspLon - lon + 360) % 360;
      if (dist > 0 && dist <= 5.0) {
        housesSet.add(nextHouseNum);
      }
    }

    return Array.from(housesSet);
  }

  function getRulershipHouses(planetId: string): number[] {
    const ruled: number[] = [];
    for (const h of houses) {
      if (h.ruler_modern === planetId || h.ruler_traditional === planetId) {
        ruled.push(h.number);
      }
    }
    return ruled;
  }

  // Storage for raw connection tuples per house: houseNum -> array of { target: number, sign: '+' | '=' | '-' }
  const houseConns: Record<number, Array<{ target: number; sign: "+" | "=" | "-" }>> = {};
  for (let i = 1; i <= 12; i++) {
    houseConns[i] = [];
  }

  function addConnection(h1: number, h2: number, sign: "+" | "=" | "-") {
    if (h1 >= 1 && h1 <= 12) {
      houseConns[h1].push({ target: h2, sign });
    }
    if (h2 >= 1 && h2 <= 12 && h2 !== h1) {
      houseConns[h2].push({ target: h1, sign });
    }
  }

  // 1. Placement + Rulership connections
  for (const pId of PLANET_IDS) {
    const body = bodyMap.get(pId);
    if (!body) continue;

    const placements = getPlacementHouses(body);
    const rulerships = getRulershipHouses(pId);

    for (const pl of placements) {
      for (const rule of rulerships) {
        const sign = classifyConnection(pl, rule, "=");
        if (pl === rule) {
          houseConns[pl].push({ target: pl, sign });
        } else {
          addConnection(pl, rule, sign);
        }
      }
    }
  }

  // 2. Aspect connections
  for (const asp of chart.aspects) {
    const b1 = bodyMap.get(asp.body1_id);
    const b2 = bodyMap.get(asp.body2_id);
    if (!b1 || !b2) continue;
    if (!PLANET_IDS.includes(b1.id) || !PLANET_IDS.includes(b2.id)) continue;

    const hSet1 = new Set<number>();
    for (const pl of getPlacementHouses(b1)) hSet1.add(pl);
    for (const r of getRulershipHouses(b1.id)) hSet1.add(r);

    const hSet2 = new Set<number>();
    for (const pl of getPlacementHouses(b2)) hSet2.add(pl);
    for (const r of getRulershipHouses(b2.id)) hSet2.add(r);

    let initialSign: "+" | "=" | "-" = "=";
    if (asp.aspect_id === "sextile" || asp.aspect_id === "trine" || asp.nature === "harmonious") {
      initialSign = "+";
    } else if (asp.aspect_id === "square" || asp.aspect_id === "opposition" || asp.nature === "dynamic") {
      initialSign = "-";
    } else if (asp.aspect_id === "conjunction" || asp.nature === "neutral") {
      initialSign = "=";
    }

    for (const h1 of hSet1) {
      for (const h2 of hSet2) {
        const sign = classifyConnection(h1, h2, initialSign);
        if (h1 === h2) {
          houseConns[h1].push({ target: h1, sign });
        } else {
          addConnection(h1, h2, sign);
        }
      }
    }
  }

  // 3. Build results for ALL 12 houses (without filtering)
  const results: HouseFormulaResult[] = [];

  for (let hNum = 1; hNum <= 12; hNum++) {
    const rawList = houseConns[hNum];
    const positiveConnections: string[] = [];
    const neutralConnections: string[] = [];
    const negativeConnections: string[] = [];

    for (const c of rawList) {
      const connStr = `${hNum}–${c.target}`;
      if (c.sign === "+") {
        positiveConnections.push(connStr);
      } else if (c.sign === "=") {
        neutralConnections.push(connStr);
      } else if (c.sign === "-") {
        negativeConnections.push(connStr);
      }
    }

    const totalCount = positiveConnections.length + neutralConnections.length + negativeConnections.length;

    results.push({
      houseNumber: hNum,
      totalCount,
      positiveConnections,
      neutralConnections,
      negativeConnections,
    });
  }

  return results;
}
