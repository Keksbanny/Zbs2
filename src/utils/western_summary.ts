import { WesternAggregationResult } from "./western_aggregation";
import { WesternFormulaResult } from "./western_formulas";

export interface WesternSummary {
  maxConnectionsHouse: number;
  maxStressedHouse: number;
  accentedSphereConnections: { house: number; connectedTo: number[] };
  activeFormulas: WesternFormulaResult[];
}

export function getWesternSummary(
  aggregation: WesternAggregationResult,
  formulas: WesternFormulaResult[]
): WesternSummary {
  // 1. Max connections
  let maxConnectionsHouse = 1;
  let maxConnections = -1;
  
  // 2. Max stressed
  let maxStressedHouse = 1;
  let maxStressed = -1;

  Object.entries(aggregation.houseTotals).forEach(([house, data]) => {
    const h = parseInt(house);
    if (data.total > maxConnections) {
      maxConnections = data.total;
      maxConnectionsHouse = h;
    }
    if (data.negative > maxStressed) {
      maxStressed = data.negative;
      maxStressedHouse = h;
    }
  });

  // 3. Accented sphere connections (sphere with max connections)
  const accentedSphereConnections = {
    house: maxConnectionsHouse,
    connectedTo: aggregation.pairs
      .filter(p => p.houseA === maxConnectionsHouse || p.houseB === maxConnectionsHouse)
      .map(p => (p.houseA === maxConnectionsHouse ? p.houseB : p.houseA))
  };

  // 4. Formulas with >= 3 indications
  const activeFormulas = formulas.filter(f => f.indicatorCount >= 3);

  return {
    maxConnectionsHouse,
    maxStressedHouse,
    accentedSphereConnections,
    activeFormulas
  };
}
