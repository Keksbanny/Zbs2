export type Polarity = 'positive' | 'negative' | 'neutral' | 'mixed';

export interface ConnectionEvaluation {
  polarity: Polarity;
  strength: number | null; // Nullable for future expansion
  source: string;
}

// Strictly 5 major aspects
const MAJOR_ASPECTS = ['conjunction', 'sextile', 'square', 'trine', 'opposition'];

export function evaluateAspectPolarity(aspectType: string | null): Polarity {
  if (!aspectType || !MAJOR_ASPECTS.includes(aspectType)) return 'neutral';
  
  switch (aspectType) {
    case 'sextile':
    case 'trine':
      return 'positive';
    case 'square':
    case 'opposition':
      return 'negative';
    case 'conjunction':
      // Conjunction is inherently mixed/neutral in Western Tropical context
      return 'mixed';
    default:
      return 'neutral';
  }
}

// Evaluate total connection based on rules
export function evaluateConnection(
  aspectType: string | null,
  connectionType: string
): ConnectionEvaluation {
  // 1. Aspect polarity
  const aspectPolarity = evaluateAspectPolarity(aspectType);
  
  // 2. Connection polarity
  let polarity: Polarity = aspectPolarity;

  // Rules for non-aspect connections
  if (!aspectType) {
    // For non-aspect connections (e.g., ruler_in_house), default is neutral
    // unless specified otherwise by Western layer
    polarity = 'neutral';
  } else if (connectionType === 'mutual_reception') {
      // Rule: Mutual reception is explicitly positive
      polarity = 'positive';
  }

  // 5. Strength (placeholder)
  const strength = null;

  return {
    polarity,
    strength,
    source: `evaluation_layer_v1`
  };
}
