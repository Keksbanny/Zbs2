import { WesternFormulaResult } from "./western_formulas";
import { Polarity } from "./western_evaluation";

export interface WesternInterpretation {
  formulaId: string;
  houses: [number, number];
  polarity: Polarity;
  indicatorCount: number;
  interpretationKey: string;
  possibleManifestations: string[];
  riskDescription?: string;
  positiveManifestations?: string[];
  neutralManifestations?: string[];
}

// Data-driven templates, strictly based on calculation results.
const INTERPRETATION_DATA: Record<string, Omit<WesternInterpretation, 'formulaId' | 'houses' | 'polarity' | 'indicatorCount' | 'interpretationKey'>> = {
  "finance_positive": {
    possibleManifestations: ["Финансовая устойчивость", "Возможности для накопления", "Эффективное использование ресурсов"],
    positiveManifestations: ["Успех в финансовых начинаниях", "Приток ресурсов через сферу 2 дома"],
    neutralManifestations: ["Стабильный доход", "Планомерное управление бюджетом"]
  },
  "finance_negative": {
    possibleManifestations: ["Финансовые риски", "Необходимость тщательного контроля", "Возможные потери"],
    riskDescription: "Указывает на необходимость осторожности в управлении ресурсами.",
    neutralManifestations: ["Необходимость пересмотра финансовых стратегий"]
  }
};

export function interpretWesternFormula(formulaResult: WesternFormulaResult): WesternInterpretation {
  const data = INTERPRETATION_DATA[formulaResult.formulaId];
  
  if (!data) {
    return {
      formulaId: formulaResult.formulaId,
      houses: formulaResult.houses,
      polarity: formulaResult.polarity,
      indicatorCount: formulaResult.indicatorCount,
      interpretationKey: "default",
      possibleManifestations: ["Взаимосвязь между домами без специфической трактовки"]
    };
  }

  return {
    formulaId: formulaResult.formulaId,
    houses: formulaResult.houses,
    polarity: formulaResult.polarity,
    indicatorCount: formulaResult.indicatorCount,
    interpretationKey: formulaResult.formulaId,
    ...data
  };
}
