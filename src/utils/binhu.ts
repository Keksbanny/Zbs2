import { NatalChartResult, CelestialBody, AnglePoint } from "../types";

export interface BinhuPoint {
  signIndex: number;
  degree: number; // 0-29
  absoluteLongitude: number; // 0-359.99
  natalObject: string; // "Sun", "Venus", etc.
  aspectType?: 'conjunction' | 'sextile' | 'square' | 'trine' | 'opposition';
  isSensitive: boolean;
  source: string;
}

const SENSITIVE_DEGREES = [3, 7, 11, 13, 14, 18, 25, 29];

export function calculateBinhuPoints(chart: NatalChartResult): BinhuPoint[] {
  const points: BinhuPoint[] = [];

  const addPoint = (
    lon: number, 
    label: string, 
    aspectType?: 'conjunction' | 'sextile' | 'square' | 'trine' | 'opposition', 
    isSensitive: boolean = false
  ) => {
    const signIndex = Math.floor(lon / 30);
    const degree = Math.floor(lon % 30);

    points.push({
      signIndex,
      degree,
      absoluteLongitude: lon,
      natalObject: label,
      aspectType,
      isSensitive,
      source: `${label} ${aspectType ? aspectType : 'position'}`
    });
  };

  const processObject = (lon: number, label: string) => {
    // 1. Mark actual object position if sensitive
    const degree = Math.floor(lon % 30);
    if (SENSITIVE_DEGREES.includes(degree)) {
      addPoint(lon, label, undefined, true);
    }

    // 2. Add aspect points
    const aspects = [
      { angle: 0, type: 'conjunction' as const },
      { angle: 60, type: 'sextile' as const },
      { angle: -60, type: 'sextile' as const },
      { angle: 90, type: 'square' as const },
      { angle: -90, type: 'square' as const },
      { angle: 120, type: 'trine' as const },
      { angle: -120, type: 'trine' as const },
      { angle: 180, type: 'opposition' as const },
    ];

    aspects.forEach(({ angle, type }) => {
      const targetLon = (lon + angle + 360) % 360;
      addPoint(targetLon, label, type, false);
    });
  };

  chart.celestial_bodies.forEach(b => processObject(b.longitude, b.name_en));
  Object.values(chart.angles).forEach((a: AnglePoint) => processObject(a.longitude, a.name_en));
  chart.houses_data.houses.forEach(h => processObject(h.cusp_longitude, `House ${h.number}`));

  return points;
}
