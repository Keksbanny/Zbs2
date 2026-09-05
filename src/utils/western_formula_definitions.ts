import { ConnectionType, WesternConnection } from "./western_connections";
import { Polarity } from "./western_evaluation";

export interface WesternFormulaDefinition {
  formulaId: string;
  name: string;
  houses: [number, number];
  minIndicators: number;
  allowedConnectionTypes: ConnectionType[];
  allowedPolarities: Polarity[];
  description: string;
  lifeArea: string;
}

export const FORMULA_DEFINITIONS: WesternFormulaDefinition[] = [
  {
    formulaId: "finance_positive",
    name: "Финансовый успех",
    houses: [2, 8], // Example pair, formula can be more complex, but sticking to pair-based for now.
    minIndicators: 3,
    allowedConnectionTypes: ['aspect', 'ruler_in_house', 'mutual_reception', 'ruler_rules_two', 'significator_in_house'],
    allowedPolarities: ['positive', 'neutral'],
    description: "Натальные указания на финансовую стабильность и успех.",
    lifeArea: "Финансы"
  },
  {
    formulaId: "finance_negative",
    name: "Финансовые риски",
    houses: [2, 8],
    minIndicators: 3,
    allowedConnectionTypes: ['aspect', 'ruler_in_house', 'mutual_reception', 'ruler_rules_two', 'significator_in_house'],
    allowedPolarities: ['negative', 'neutral'],
    description: "Натальные указания на финансовые потери или риски.",
    lifeArea: "Финансы"
  }
];
