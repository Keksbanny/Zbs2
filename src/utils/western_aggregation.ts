import { WesternConnection, ConnectionType } from "./western_connections";
import { Polarity } from "./western_evaluation";

export interface AggregatedPair {
  houseA: number;
  houseB: number;
  positiveConnections: number;
  negativeConnections: number;
  neutralConnections: number;
  mixedConnections: number;
  totalConnections: number;
  signedValue: number;
  detailedConnections: WesternConnection[];
}

export interface AggregatedHouseData {
  total: number;
  positive: number;
  negative: number;
  neutral: number;
}

export interface WesternAggregationResult {
  pairs: AggregatedPair[];
  houseTotals: Record<number, AggregatedHouseData>;
}

export function aggregateWesternConnections(connections: WesternConnection[]): WesternAggregationResult {
  const pairMap: Record<string, AggregatedPair> = {};
  const houseTotals: Record<number, AggregatedHouseData> = {};
  
  for (let i = 1; i <= 12; i++) {
    houseTotals[i] = { total: 0, positive: 0, negative: 0, neutral: 0 };
  }

  // To avoid duplicate counting of the same symmetric connection,
  // we need a way to identify unique connections.
  const seenConnections = new Set<string>();

  connections.forEach(conn => {
    // Normalize houses: min, max
    const hA = Math.min(conn.houseA, conn.houseB);
    const hB = Math.max(conn.houseA, conn.houseB);
    
    // Create a unique identifier for this specific connection instance
    // Assuming the source + details is enough to identify a unique relationship
    const uniqueId = `${hA}-${hB}-${conn.elementA}-${conn.elementB}-${conn.connectionType}-${conn.aspectType}-${conn.source}`;
    
    if (seenConnections.has(uniqueId)) {
        return; // Skip duplicate
    }
    seenConnections.add(uniqueId);

    const key = `${hA}-${hB}`;

    if (!pairMap[key]) {
      pairMap[key] = {
        houseA: hA,
        houseB: hB,
        positiveConnections: 0,
        negativeConnections: 0,
        neutralConnections: 0,
        mixedConnections: 0,
        totalConnections: 0,
        signedValue: 0,
        detailedConnections: []
      };
    }

    const pair = pairMap[key];
    pair.detailedConnections.push(conn);
    pair.totalConnections++;

    // Update counts based on polarity
    switch (conn.polarity) {
      case 'positive':
        pair.positiveConnections++;
        break;
      case 'negative':
        pair.negativeConnections++;
        break;
      case 'neutral':
        pair.neutralConnections++;
        break;
      case 'mixed':
        pair.mixedConnections++;
        break;
    }
    pair.signedValue = pair.positiveConnections - pair.negativeConnections;

    // Update house totals
    const updateHouseTotals = (h: number, polarity: Polarity) => {
        if (!houseTotals[h]) return;
        houseTotals[h].total++;
        if (polarity === 'positive') houseTotals[h].positive++;
        if (polarity === 'negative') houseTotals[h].negative++;
        if (polarity === 'neutral') houseTotals[h].neutral++;
    };

    updateHouseTotals(hA, conn.polarity);
    if (hA !== hB) {
        updateHouseTotals(hB, conn.polarity);
    }
  });

  return {
    pairs: Object.values(pairMap),
    houseTotals
  };
}
