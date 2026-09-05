import { WesternConnection } from "./western_connections";
import { Polarity } from "./western_evaluation";
import { WesternAggregationResult } from "./western_aggregation";
import { FORMULA_DEFINITIONS, WesternFormulaDefinition } from "./western_formula_definitions";

export interface WesternFormulaResult {
  formulaId: string;
  formulaName: string;
  houses: [number, number];
  indicators: WesternConnection[];
  indicatorCount: number;
  polarity: Polarity;
  isActive: boolean;
  description: string;
  lifeArea: string;
}

export function calculateWesternFormulas(aggregation: WesternAggregationResult): WesternFormulaResult[] {
  const results: WesternFormulaResult[] = [];

  FORMULA_DEFINITIONS.forEach(definition => {
    // Find the pair in aggregation that matches the formula's houses
    const pair = aggregation.pairs.find(p => 
      (p.houseA === definition.houses[0] && p.houseB === definition.houses[1]) ||
      (p.houseA === definition.houses[1] && p.houseB === definition.houses[0])
    );

    if (!pair) return;

    // Filter connections based on definition
    const filteredConnections = pair.detailedConnections.filter(conn => 
      definition.allowedConnectionTypes.includes(conn.connectionType) &&
      definition.allowedPolarities.includes(conn.polarity)
    );

    // Check minimum indicators
    if (filteredConnections.length >= definition.minIndicators) {
      // Determine formula polarity
      // If formula allows 'positive', polarity is 'positive', etc.
      // We need to pick a polarity for the result object.
      // Based on the definition, it's either 'positive' or 'negative'.
      const formulaPolarity = definition.allowedPolarities.includes('positive') 
        ? 'positive' 
        : definition.allowedPolarities.includes('negative') 
        ? 'negative' 
        : 'neutral';

      results.push({
        formulaId: definition.formulaId,
        formulaName: definition.name,
        houses: definition.houses,
        indicators: filteredConnections,
        indicatorCount: filteredConnections.length,
        polarity: formulaPolarity,
        isActive: true,
        description: definition.description,
        lifeArea: definition.lifeArea
      });
    }
  });

  return results;
}
