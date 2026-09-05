/**
 * Universal Interpretation Engine for ZBs2 Astrology Knowledge Base.
 * Supports natal method currently, with extensible architecture for future methods (transit, progression, solar_arc, etc.).
 * Keeps Classical astrology, Author system, Planets, and Houses strictly separated in reference data,
 * combining them dynamically during chart analysis.
 */

import { HOUSE_KNOWLEDGE_BASE } from "../data/astrology/houseMeanings";
import { getPlanetKnowledge, PlanetMeaningEntry } from "../data/astrology/planetMeanings";
import { getSignKnowledge, SignMeaningEntry } from "../data/astrology/signMeanings";
import { getPlanetInSign, getPlanetInHouse } from "../data/astrology/planetPlacementMeanings";
import { NatalChartResult, CelestialBody, HouseData } from "../types";

export type InterpretationMethod = "natal" | "transit" | "progression" | "solar_arc";

export interface HouseKnowledgeSummary {
  houseNumber: number;
  classicalMeanings: string[];
  authorMeanings: string[];
  rulerMeaning?: string;
  cuspMeaning?: string;
}

export interface PlanetInHouseAnalysis {
  planetId: string;
  planetNameRu: string;
  glyph: string;
  houseNumber: number;
  planetMeaning?: PlanetMeaningEntry;
  houseSummary: HouseKnowledgeSummary;
  synthesisSummary: string;
}

export interface HouseRulerAnalysis {
  houseNumber: number;
  traditionalRulerId?: string;
  traditionalRulerPlacementHouse?: number;
  modernRulerId?: string;
  modernRulerPlacementHouse?: number;
  traditionalRulerMeaning?: PlanetMeaningEntry;
  modernRulerMeaning?: PlanetMeaningEntry;
  synthesisSummary: string;
}

export interface StructuredNatalInterpretation {
  houseNumber: number;
  totalConnections: number;
  signRu: string;
  signGlyph: string;
  rulerTraditional?: string;
  rulerModern?: string;
  planetsInHouse: string[];
  classicalHighlights: string[];
  authorHighlights: string[];
  rulerText?: string;
  planetsAnalysis: PlanetInHouseAnalysis[];
  rulerAnalysis?: HouseRulerAnalysis;
}

export function getHouseKnowledge(houseNumber: number, _method: InterpretationMethod = "natal"): HouseKnowledgeSummary {
  const kb = HOUSE_KNOWLEDGE_BASE.find((h) => h.houseNumber === houseNumber);
  if (!kb) {
    return { houseNumber, classicalMeanings: [], authorMeanings: [] };
  }

  const classicalMeanings: string[] = [];
  const authorMeanings: string[] = [];
  let rulerMeaning: string | undefined;
  let cuspMeaning: string | undefined;

  for (const entry of kb.entries) {
    if (entry.source === "classical") {
      classicalMeanings.push(entry.meaning);
    } else if (entry.source === "author_system" || entry.category === "authors_system") {
      authorMeanings.push(entry.meaning);
    } else if (entry.source === "ruler") {
      rulerMeaning = entry.meaning;
    } else if (entry.source === "cusp") {
      cuspMeaning = entry.meaning;
    }
  }

  return {
    houseNumber,
    classicalMeanings,
    authorMeanings,
    rulerMeaning,
    cuspMeaning,
  };
}

export function analyzePlanetInHouse(
  chart: NatalChartResult,
  body: CelestialBody,
  houseNumber: number,
  method: InterpretationMethod = "natal"
): PlanetInHouseAnalysis {
  const planetMeaning = getPlanetKnowledge(body.id, method);
  const houseSummary = getHouseKnowledge(houseNumber, method);

  const synthesisSummary = `${body.glyph} ${body.name_ru} в ${houseNumber} доме: проявление принципа планеты (${planetMeaning?.mainMeaning || body.name_ru}) в сфере дел ${houseNumber} дома.`;

  return {
    planetId: body.id,
    planetNameRu: body.name_ru,
    glyph: body.glyph,
    houseNumber,
    planetMeaning,
    houseSummary,
    synthesisSummary,
  };
}

export function analyzeHouseRuler(
  chart: NatalChartResult,
  houseData: HouseData,
  method: InterpretationMethod = "natal"
): HouseRulerAnalysis {
  const houseNumber = houseData.number;
  const tradRulerId = houseData.ruler_traditional;
  const modRulerId = houseData.ruler_modern;

  const bodyMap = new Map<string, CelestialBody>();
  for (const b of chart.celestial_bodies) {
    bodyMap.set(b.id, b);
    bodyMap.set(b.name_en, b);
  }

  let tradPlacement: number | undefined;
  let tradMeaning: PlanetMeaningEntry | undefined;
  if (tradRulerId) {
    tradMeaning = getPlanetKnowledge(tradRulerId, method);
    const body = bodyMap.get(tradRulerId);
    if (body) {
      tradPlacement = body.house;
    }
  }

  let modPlacement: number | undefined;
  let modMeaning: PlanetMeaningEntry | undefined;
  if (modRulerId) {
    modMeaning = getPlanetKnowledge(modRulerId, method);
    const body = bodyMap.get(modRulerId);
    if (body) {
      modPlacement = body.house;
    }
  }

  const parts: string[] = [];
  if (tradRulerId) {
    parts.push(`Традиционный управитель ${houseNumber} дома (${tradRulerId})${tradPlacement ? ` находится в ${tradPlacement} доме` : ""}.`);
  }
  if (modRulerId && modRulerId !== tradRulerId) {
    parts.push(`Современный управитель: ${modRulerId}${modPlacement ? ` в ${modPlacement} доме` : ""}.`);
  }

  return {
    houseNumber,
    traditionalRulerId: tradRulerId,
    traditionalRulerPlacementHouse: tradPlacement,
    modernRulerId: modRulerId,
    modernRulerPlacementHouse: modPlacement,
    traditionalRulerMeaning: tradMeaning,
    modernRulerMeaning: modMeaning,
    synthesisSummary: parts.join(" "),
  };
}

export function getNatalHouseInterpretation(
  chart: NatalChartResult,
  houseNumber: number,
  totalConnections: number,
  method: InterpretationMethod = "natal"
): StructuredNatalInterpretation {
  const kbSummary = getHouseKnowledge(houseNumber, method);
  const houseData = chart.houses_data.houses.find((h) => h.number === houseNumber);

  const signRu = houseData?.sign_name_ru || "";
  const signGlyph = houseData?.sign_glyph || "";
  const rulerTraditional = houseData?.ruler_traditional;
  const rulerModern = houseData?.ruler_modern;
  const planetsInHouse = houseData?.planets ? houseData.planets.map((p) => `${p.glyph} ${p.name_ru}`) : [];

  const classicalHighlights = kbSummary.classicalMeanings.slice(0, 4);
  const authorHighlights = kbSummary.authorMeanings.slice(0, 4);

  const bodyMap = new Map<string, CelestialBody>();
  for (const b of chart.celestial_bodies) {
    bodyMap.set(b.id, b);
  }

  const planetsAnalysis: PlanetInHouseAnalysis[] = [];
  if (houseData?.planets) {
    for (const occupant of houseData.planets) {
      const body = bodyMap.get(occupant.id);
      if (body) {
        planetsAnalysis.push(analyzePlanetInHouse(chart, body, houseNumber, method));
      }
    }
  }

  let rulerAnalysis: HouseRulerAnalysis | undefined;
  if (houseData) {
    rulerAnalysis = analyzeHouseRuler(chart, houseData, method);
  }

  return {
    houseNumber,
    totalConnections,
    signRu,
    signGlyph,
    rulerTraditional,
    rulerModern,
    planetsInHouse,
    classicalHighlights,
    authorHighlights,
    rulerText: kbSummary.rulerMeaning,
    planetsAnalysis,
    rulerAnalysis,
  };
}

export interface UniversalPlacementInterpretation {
  placement: {
    planet: string;
    sign: string;
    house: number;
  };
  planetMeaning?: PlanetMeaningEntry;
  signMeaning?: SignMeaningEntry;
  houseMeaning: HouseKnowledgeSummary;
  placementMeaning: {
    planetInSign?: string;
    planetInHouse?: string;
  };
  themes: string[];
  positive: string[];
  challenging: string[];
  synthesis: string;
}

export function interpretPlacement(
  planet: string,
  sign: string,
  house: number,
  method: InterpretationMethod = "natal"
): UniversalPlacementInterpretation {
  const planetMeaning = getPlanetKnowledge(planet, method);
  const signMeaning = getSignKnowledge(sign);
  const houseMeaning = getHouseKnowledge(house, method);

  const planetInSign = getPlanetInSign(planet, sign);
  const planetInHouse = getPlanetInHouse(planet, house);

  const themes: string[] = [];
  if (planetMeaning?.keywords) themes.push(...planetMeaning.keywords.slice(0, 3));
  if (signMeaning?.keywords) themes.push(...signMeaning.keywords.slice(0, 3));
  if (houseMeaning.classicalMeanings) themes.push(...houseMeaning.classicalMeanings.slice(0, 2));

  const positive: string[] = [];
  if (planetMeaning?.positiveManifestation) positive.push(...planetMeaning.positiveManifestation.slice(0, 2));
  if (signMeaning?.positiveManifestation) positive.push(...signMeaning.positiveManifestation.slice(0, 2));

  const challenging: string[] = [];
  if (planetMeaning?.tenseManifestation) challenging.push(...planetMeaning.tenseManifestation.slice(0, 2));
  if (signMeaning?.tenseManifestation) challenging.push(...signMeaning.tenseManifestation.slice(0, 2));

  const planetNameRu = planetMeaning?.name_ru || planet;
  const signNameRu = signMeaning?.name_ru || sign;

  const synthesis = [
    `Принцип планеты (${planetNameRu} — ЧТО): ${planetMeaning?.mainMeaning || planet}`,
    `Способ проявления (${signNameRu} — КАК): ${signMeaning?.mainMeaning || sign}`,
    `Сфера жизни (${house} дом — ГДЕ): ${(houseMeaning.classicalMeanings || []).join(", ")}`,
    planetInSign ? `Проявление в знаке: ${planetInSign}` : "",
    planetInHouse ? `Проявление в доме: ${planetInHouse}` : ""
  ].filter(Boolean).join(". ");

  return {
    placement: { planet, sign, house },
    planetMeaning,
    signMeaning,
    houseMeaning,
    placementMeaning: {
      planetInSign,
      planetInHouse
    },
    themes: Array.from(new Set(themes)),
    positive: Array.from(new Set(positive)),
    challenging: Array.from(new Set(challenging)),
    synthesis
  };
}

export function interpretChartPlacements(
  chart: NatalChartResult,
  method: InterpretationMethod = "natal"
): UniversalPlacementInterpretation[] {
  const results: UniversalPlacementInterpretation[] = [];
  for (const body of chart.celestial_bodies) {
    if (body.house && body.sign_name_en) {
      results.push(interpretPlacement(body.id, body.sign_name_en, body.house, method));
    }
  }
  return results;
}

export type EvidenceSource =
  | { source: "planet"; key: string }
  | { source: "sign"; key: string }
  | { source: "house"; key: number }
  | { source: "planet-in-sign"; planet: string; sign: string }
  | { source: "planet-in-house"; planet: string; house: number }
  | { source: "aspect"; body1: string; body2: string; aspect: string; nature: string }
  | { source: "rulership"; houseNumber: number; rulerId: string; rulerHouse?: number; rulerSign?: string };

export interface WeightedTheme {
  theme: string;
  weight: number;
  evidence: EvidenceSource[];
  nature: "positive" | "challenging" | "neutral";
}

export interface ComprehensiveNatalInterpretation extends UniversalPlacementInterpretation {
  aspects: {
    aspectId: string;
    aspectNameRu: string;
    partnerBodyId: string;
    nature: string;
    orb: number;
    description: string;
    evidence: EvidenceSource;
  }[];
  rulership?: {
    houseNumber: number;
    rulerId: string;
    rulerHouse?: number;
    rulerSign?: string;
    description: string;
    evidence: EvidenceSource;
  };
  weightedThemes: WeightedTheme[];
  categories: {
    positive: string[];
    challenging: string[];
    neutral: string[];
  };
}

export function interpretAspectsForBody(chart: NatalChartResult, bodyId: string) {
  if (!chart.aspects) return [];
  const aspects = chart.aspects.filter(
    (a) => a.body1_id.toLowerCase() === bodyId.toLowerCase() || a.body2_id.toLowerCase() === bodyId.toLowerCase()
  );

  return aspects.map((asp) => {
    const isBody1 = asp.body1_id.toLowerCase() === bodyId.toLowerCase();
    const partnerId = isBody1 ? asp.body2_id : asp.body1_id;
    const partnerName = isBody1 ? asp.body2_name_ru : asp.body1_name_ru;
    
    let natureCategory = "neutral";
    if (asp.nature === "harmonious") natureCategory = "positive";
    else if (asp.nature === "dynamic") natureCategory = "challenging";

    const description = `Аспект (${asp.aspect_name_ru}) с ${partnerName}: орбис ${asp.orb_formatted}, статус (${asp.status_ru}), характер: ${asp.nature}.`;

    const evidence: EvidenceSource = {
      source: "aspect",
      body1: asp.body1_id,
      body2: asp.body2_id,
      aspect: asp.aspect_id,
      nature: asp.nature
    };

    return {
      aspectId: asp.aspect_id,
      aspectNameRu: asp.aspect_name_ru,
      partnerBodyId: partnerId,
      nature: natureCategory,
      orb: asp.orb_deg,
      description,
      evidence
    };
  });
}

export function interpretRulershipForHouseOrPlanet(
  chart: NatalChartResult,
  bodyId: string,
  houseNumber?: number
) {
  let houseRulerInfo: { houseNumber: number; rulerId: string; rulerHouse?: number; rulerSign?: string; description: string; evidence: EvidenceSource } | undefined;

  if (houseNumber !== undefined && chart.houses_data?.houses) {
    const hData = chart.houses_data.houses.find((h) => h.number === houseNumber);
    if (hData && (hData.ruler_traditional || hData.ruler_modern)) {
      const rulerId = hData.ruler_traditional || hData.ruler_modern!;
      const bodyMap = new Map<string, CelestialBody>();
      for (const b of chart.celestial_bodies) {
        bodyMap.set(b.id.toLowerCase(), b);
        bodyMap.set(b.name_en.toLowerCase(), b);
      }
      const rulerBody = bodyMap.get(rulerId.toLowerCase());
      const rulerHouse = rulerBody?.house;
      const rulerSign = rulerBody?.sign_name_ru;

      const description = `Управитель ${houseNumber} дома (${rulerId}) находится в ${rulerHouse || "?"} доме (знак: ${rulerSign || "?"}), связывая темы ${houseNumber} дома с темами ${rulerHouse || "?"} дома.`;

      houseRulerInfo = {
        houseNumber,
        rulerId,
        rulerHouse,
        rulerSign,
        description,
        evidence: {
          source: "rulership",
          houseNumber,
          rulerId,
          rulerHouse,
          rulerSign
        }
      };
    }
  }

  return { houseRulerInfo };
}

export function interpretComprehensivePlacement(
  chart: NatalChartResult,
  body: CelestialBody,
  method: InterpretationMethod = "natal"
): ComprehensiveNatalInterpretation {
  const base = interpretPlacement(body.id, body.sign_name_en, body.house || 1, method);
  const aspects = interpretAspectsForBody(chart, body.id);
  const { houseRulerInfo } = interpretRulershipForHouseOrPlanet(chart, body.id, body.house || 1);

  const themeMap = new Map<string, { count: number; nature: "positive" | "challenging" | "neutral"; evidence: EvidenceSource[] }>();

  function addTheme(theme: string, nature: "positive" | "challenging" | "neutral", ev: EvidenceSource) {
    const key = theme.trim().toLowerCase();
    if (!key) return;
    const existing = themeMap.get(key);
    if (existing) {
      existing.count += 1;
      existing.evidence.push(ev);
    } else {
      themeMap.set(key, { count: 1, nature, evidence: [ev] });
    }
  }

  if (base.planetMeaning) {
    const ev: EvidenceSource = { source: "planet", key: body.id };
    base.planetMeaning.qualities.forEach(q => addTheme(q, "neutral", ev));
    base.planetMeaning.positiveManifestation.forEach(p => addTheme(p, "positive", ev));
    base.planetMeaning.tenseManifestation.forEach(t => addTheme(t, "challenging", ev));
  }

  if (base.signMeaning) {
    const ev: EvidenceSource = { source: "sign", key: body.sign_name_en };
    base.signMeaning.qualities.forEach(q => addTheme(q, "neutral", ev));
    base.signMeaning.positiveManifestation.forEach(p => addTheme(p, "positive", ev));
    base.signMeaning.tenseManifestation.forEach(t => addTheme(t, "challenging", ev));
  }

  const evHouse: EvidenceSource = { source: "house", key: body.house || 1 };
  base.houseMeaning.classicalMeanings.forEach(m => addTheme(m, "neutral", evHouse));

  const positiveSet = new Set<string>(base.positive);
  const challengingSet = new Set<string>(base.challenging);

  const weightedThemes: WeightedTheme[] = Array.from(themeMap.entries()).map(([t, data]) => ({
    theme: t,
    weight: data.count,
    evidence: data.evidence,
    nature: data.nature
  })).sort((a, b) => b.weight - a.weight);

  const planetNameRu = base.planetMeaning?.name_ru || body.name_ru;
  const signNameRu = base.signMeaning?.name_ru || body.sign_name_ru;

  const synthesisParts = [
    `Функция планеты (${planetNameRu} — ЧТО): ${base.planetMeaning?.mainMeaning || body.name_ru}`,
    `Способ проявления (${signNameRu} — КАК): ${base.signMeaning?.mainMeaning || body.sign_name_en}`,
    `Сфера жизни (${body.house || 1} дом — ГДЕ): ${(base.houseMeaning.classicalMeanings || []).slice(0, 3).join(", ")}`,
    base.placementMeaning.planetInSign ? `Положение в знаке: ${base.placementMeaning.planetInSign}` : "",
    base.placementMeaning.planetInHouse ? `Положение в доме: ${base.placementMeaning.planetInHouse}` : "",
    houseRulerInfo ? `Управитель дома: ${houseRulerInfo.description}` : "",
    aspects.length > 0 ? `Аспекты (${aspects.length}): ${aspects.map(a => a.description).join(" ")}` : ""
  ].filter(Boolean);

  const synthesis = synthesisParts.join(". ") + ".";

  return {
    ...base,
    aspects,
    rulership: houseRulerInfo,
    weightedThemes,
    categories: {
      positive: Array.from(positiveSet),
      challenging: Array.from(challengingSet),
      neutral: Array.from(base.themes)
    },
    synthesis
  };
}

