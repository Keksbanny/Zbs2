import React, { useState, useMemo, useRef } from "react";
import { CelestialBody, AspectData, HouseData, AnglePoint } from "../types";
import { Download, ZoomIn, ZoomOut, RotateCcw, Filter, Sparkles, Compass } from "lucide-react";

interface NatalWheelProps {
  bodies: CelestialBody[];
  houses: HouseData[];
  angles: Record<string, AnglePoint>;
  aspects: AspectData[];
  houseSystemName: string;
  selectedBodyId: string | null;
  onSelectBody: (body: CelestialBody | null) => void;
}

const ELEMENT_COLORS: Record<string, { stroke: string; fill: string; text: string; bg: string }> = {
  Fire: { stroke: "#ef4444", fill: "rgba(239, 68, 68, 0.12)", text: "#f87171", bg: "#7f1d1d" },
  Earth: { stroke: "#10b981", fill: "rgba(16, 185, 129, 0.12)", text: "#34d399", bg: "#064e3b" },
  Air: { stroke: "#38bdf8", fill: "rgba(56, 189, 248, 0.12)", text: "#7dd3fc", bg: "#0c4a6e" },
  Water: { stroke: "#818cf8", fill: "rgba(129, 140, 248, 0.12)", text: "#a5b4fc", bg: "#312e81" },
};

const SIGN_GLYPHS = ["♈", "♉", "♊", "♋", "♌", "♍", "♎", "♏", "♐", "♑", "♒", "♓"];
const SIGN_NAMES_RU = [
  "Овен", "Телец", "Близнецы", "Рак", "Лев", "Дева",
  "Весы", "Скорпион", "Стрелец", "Козерог", "Водолей", "Рыбы"
];
const SIGN_ELEMENTS = [
  "Fire", "Earth", "Air", "Water", "Fire", "Earth",
  "Air", "Water", "Fire", "Earth", "Air", "Water"
];

export const NatalWheel: React.FC<NatalWheelProps> = ({
  bodies,
  houses,
  angles,
  aspects,
  houseSystemName,
  selectedBodyId,
  onSelectBody,
}) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const [hoveredBodyId, setHoveredBodyId] = useState<string | null>(null);
  const [hoveredAspect, setHoveredAspect] = useState<AspectData | null>(null);
  const [aspectFilter, setAspectFilter] = useState<"all" | "major" | "tight">("all");
  const [showPoints, setShowPoints] = useState(true);
  const [orientationMode, setOrientationMode] = useState<"asc_left" | "aries_left">("asc_left");
  const [zoom, setZoom] = useState(1);

  // Center & Radii dimensions
  const size = 700;
  const center = size / 2;
  const R_OUTER = 325;
  const R_ZODIAC_OUTER = 320;
  const R_ZODIAC_INNER = 270;
  const R_HOUSES_OUTER = 270;
  const R_HOUSES_INNER = 220;
  const R_PLANETS_TRACK = 185;
  const R_ASPECTS_INNER = 145;

  const ascLongitude = angles["ASC"]?.longitude || 0;

  // Convert absolute zodiac longitude (0-360°) to SVG coordinate angle (in radians)
  // In astrology wheels:
  // Standard ASC-left mode: ASC is fixed on the left horizontal axis (180° in SVG geometry, or 9 o'clock)
  // Degrees increase counter-clockwise around the wheel.
  const lonToAngle = (lon: number): number => {
    let relDeg: number;
    if (orientationMode === "asc_left") {
      // ASC is at 180° (left). Longitude higher than ASC goes counter-clockwise (increasing SVG mathematical angle)
      relDeg = (180 + (ascLongitude - lon)) % 360;
    } else {
      // 0° Aries is at 180° (left)
      relDeg = (180 - lon) % 360;
    }
    return (relDeg * Math.PI) / 180;
  };

  // Helper to convert polar coordinates (angle, radius) to Cartesian (x, y)
  const polarToCart = (angleRad: number, radius: number) => {
    return {
      x: center + radius * Math.cos(angleRad),
      y: center + radius * Math.sin(angleRad),
    };
  };

  // Filter bodies based on settings
  const visibleBodies = useMemo(() => {
    return bodies.filter((b) => {
      if (!showPoints && ["Fortune", "Vertex", "Lilith", "Chiron", "South Node"].includes(b.id)) {
        return false;
      }
      return true;
    });
  }, [bodies, showPoints]);

  // Anti-collision algorithm for planets in close conjunction
  const planetPositions = useMemo(() => {
    // Sort by longitude
    const sorted = [...visibleBodies].sort((a, b) => a.longitude - b.longitude);
    const result: Record<string, { angle: number; radius: number; exactAngle: number; isShifted: boolean }> = {};

    // Group close planets (< 5 degrees separation)
    const groups: CelestialBody[][] = [];
    let currentGroup: CelestialBody[] = [];

    for (let i = 0; i < sorted.length; i++) {
      const p = sorted[i];
      if (currentGroup.length === 0) {
        currentGroup.push(p);
      } else {
        const prev = currentGroup[currentGroup.length - 1];
        let diff = Math.abs(p.longitude - prev.longitude);
        if (diff > 180) diff = 360 - diff;

        if (diff < 5.5) {
          currentGroup.push(p);
        } else {
          groups.push(currentGroup);
          currentGroup = [p];
        }
      }
    }
    if (currentGroup.length > 0) groups.push(currentGroup);

    // Stagger radii for clustered planets
    groups.forEach((group) => {
      if (group.length === 1) {
        const p = group[0];
        const a = lonToAngle(p.longitude);
        result[p.id] = { angle: a, radius: R_PLANETS_TRACK, exactAngle: a, isShifted: false };
      } else {
        const offsets = [-14, 14, -26, 26, -38];
        group.forEach((p, idx) => {
          const exactA = lonToAngle(p.longitude);
          const rOffset = offsets[idx % offsets.length] || 0;
          result[p.id] = {
            angle: exactA,
            radius: R_PLANETS_TRACK + rOffset,
            exactAngle: exactA,
            isShifted: rOffset !== 0,
          };
        });
      }
    });

    return result;
  }, [visibleBodies, ascLongitude, orientationMode]);

  // Filter aspects
  const filteredAspects = useMemo(() => {
    return aspects.filter((asp) => {
      if (aspectFilter === "major" && !asp.is_major) return false;
      if (aspectFilter === "tight" && asp.orb_deg > 3.0) return false;
      // Filter out aspects connected to hidden bodies
      if (!showPoints) {
        const hiddenIds = ["Fortune", "Vertex", "Lilith", "Chiron", "South Node"];
        if (hiddenIds.includes(asp.body1_id) || hiddenIds.includes(asp.body2_id)) return false;
      }
      return true;
    });
  }, [aspects, aspectFilter, showPoints]);

  // Active highlighted body
  const activeBody = visibleBodies.find((b) => b.id === (hoveredBodyId || selectedBodyId));

  // Export SVG handler
  const handleExportSVG = () => {
    if (!svgRef.current) return;
    const svgData = new XMLSerializer().serializeToString(svgRef.current);
    const blob = new Blob([svgData], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `natal_chart_${new Date().toISOString().slice(0, 10)}.svg`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div id="natal-wheel-container" className="flex flex-col items-center w-full">
      {/* Interactive Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 w-full bg-slate-900/80 backdrop-blur border border-slate-800 rounded-xl p-3 mb-4 text-xs">
        <div className="flex items-center gap-2">
          <span className="text-slate-400 font-medium flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-amber-400" /> Аспекты:
          </span>
          <div className="inline-flex bg-slate-950 p-0.5 rounded-lg border border-slate-800">
            <button
              onClick={() => setAspectFilter("all")}
              className={`px-2.5 py-1 rounded-md transition font-medium ${
                aspectFilter === "all" ? "bg-amber-500/20 text-amber-300 border border-amber-500/30" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Все ({aspects.length})
            </button>
            <button
              onClick={() => setAspectFilter("major")}
              className={`px-2.5 py-1 rounded-md transition font-medium ${
                aspectFilter === "major" ? "bg-amber-500/20 text-amber-300 border border-amber-500/30" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Мажорные
            </button>
            <button
              onClick={() => setAspectFilter("tight")}
              className={`px-2.5 py-1 rounded-md transition font-medium ${
                aspectFilter === "tight" ? "bg-amber-500/20 text-amber-300 border border-amber-500/30" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Точные (&lt;3°)
            </button>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 cursor-pointer text-slate-300 hover:text-white select-none">
            <input
              type="checkbox"
              checked={showPoints}
              onChange={(e) => setShowPoints(e.target.checked)}
              className="rounded bg-slate-950 border-slate-700 text-amber-500 focus:ring-0 focus:ring-offset-0"
            />
            <span>Точки и Хирон</span>
          </label>

          <button
            onClick={() => setOrientationMode(orientationMode === "asc_left" ? "aries_left" : "asc_left")}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 hover:text-amber-400 transition"
            title="Переключить ориентацию колеса"
          >
            <Compass className="w-3.5 h-3.5 text-amber-400" />
            <span>{orientationMode === "asc_left" ? "ASC слева" : "0° Овна слева"}</span>
          </button>

          <div className="flex items-center gap-1 bg-slate-950 p-0.5 rounded-lg border border-slate-800">
            <button
              onClick={() => setZoom((z) => Math.max(0.8, z - 0.1))}
              className="p-1 text-slate-400 hover:text-white transition"
              title="Уменьшить"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setZoom(1)}
              className="px-1.5 py-0.5 text-[11px] text-slate-400 hover:text-white transition"
              title="Сбросить масштаб"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              onClick={() => setZoom((z) => Math.min(1.5, z + 0.1))}
              className="p-1 text-slate-400 hover:text-white transition"
              title="Увеличить"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            onClick={handleExportSVG}
            className="flex items-center gap-1.5 px-3 py-1 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded-lg font-medium transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>SVG</span>
          </button>
        </div>
      </div>

      {/* SVG Wheel Display */}
      <div className="relative flex items-center justify-center w-full max-w-[720px] aspect-square overflow-hidden select-none bg-slate-950/60 rounded-2xl border border-slate-800/80 shadow-2xl p-2">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${size} ${size}`}
          className="w-full h-full transform transition-transform duration-200"
          style={{ transform: `scale(${zoom})` }}
        >
          <defs>
            {/* Gradients and Filters */}
            <radialGradient id="centerGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#0f172a" stopOpacity="0.9" />
              <stop offset="80%" stopColor="#020617" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#020617" stopOpacity="1" />
            </radialGradient>
            <filter id="shadowFilter" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="1" stdDeviation="2" floodColor="#000" floodOpacity="0.7" />
            </filter>
            <filter id="glowGold" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>

          {/* Background Outer Ring */}
          <circle cx={center} cy={center} r={R_OUTER} fill="url(#centerGlow)" stroke="#334155" strokeWidth="1.5" />
          <circle cx={center} cy={center} r={R_ZODIAC_OUTER} fill="none" stroke="#1e293b" strokeWidth="1" />
          <circle cx={center} cy={center} r={R_ZODIAC_INNER} fill="none" stroke="#334155" strokeWidth="1.5" />
          <circle cx={center} cy={center} r={R_HOUSES_INNER} fill="none" stroke="#1e293b" strokeWidth="1" strokeDasharray="2 3" />
          <circle cx={center} cy={center} r={R_ASPECTS_INNER} fill="#020617" stroke="#334155" strokeWidth="1.5" />

          {/* 1. 12 Zodiac Signs Ring */}
          {Array.from({ length: 12 }).map((_, i) => {
            const startLon = i * 30;
            const endLon = (i + 1) * 30;
            const midLon = startLon + 15;

            const a1 = lonToAngle(startLon);
            const a2 = lonToAngle(endLon);
            const aMid = lonToAngle(midLon);

            const p1Outer = polarToCart(a1, R_ZODIAC_OUTER);
            const p2Outer = polarToCart(a2, R_ZODIAC_OUTER);
            const p1Inner = polarToCart(a1, R_ZODIAC_INNER);
            const p2Inner = polarToCart(a2, R_ZODIAC_INNER);

            const elem = SIGN_ELEMENTS[i];
            const elemStyle = ELEMENT_COLORS[elem];

            // Arc path for sign segment
            // Sweep flag calculation
            const pathData = [
              `M ${p1Inner.x} ${p1Inner.y}`,
              `L ${p1Outer.x} ${p1Outer.y}`,
              `A ${R_ZODIAC_OUTER} ${R_ZODIAC_OUTER} 0 0 0 ${p2Outer.x} ${p2Outer.y}`,
              `L ${p2Inner.x} ${p2Inner.y}`,
              `A ${R_ZODIAC_INNER} ${R_ZODIAC_INNER} 0 0 1 ${p1Inner.x} ${p1Inner.y}`,
              "Z",
            ].join(" ");

            const glyphPos = polarToCart(aMid, (R_ZODIAC_OUTER + R_ZODIAC_INNER) / 2);

            return (
              <g key={`zodiac-sign-${i}`} className="transition-opacity">
                {/* Sector fill */}
                <path d={pathData} fill={elemStyle.fill} stroke="#1e293b" strokeWidth="0.75" />

                {/* Sign boundary line */}
                <line
                  x1={p1Inner.x}
                  y1={p1Inner.y}
                  x2={p1Outer.x}
                  y2={p1Outer.y}
                  stroke={elemStyle.stroke}
                  strokeWidth="1.2"
                  opacity="0.6"
                />

                {/* Sign Glyph */}
                <text
                  x={glyphPos.x}
                  y={glyphPos.y + 6}
                  textAnchor="middle"
                  fill={elemStyle.text}
                  fontSize="21"
                  fontWeight="bold"
                  fontFamily="'Cinzel', serif"
                  className="cursor-default select-none pointer-events-none drop-shadow"
                >
                  {SIGN_GLYPHS[i]}
                </text>

                {/* Degree tick marks every 5° & 10° */}
                {[5, 10, 15, 20, 25].map((degOffset) => {
                  const tickLon = startLon + degOffset;
                  const tickAngle = lonToAngle(tickLon);
                  const is10 = degOffset % 10 === 0;
                  const tickLen = is10 ? 8 : 4;
                  const tOuter = polarToCart(tickAngle, R_ZODIAC_OUTER);
                  const tInner = polarToCart(tickAngle, R_ZODIAC_OUTER - tickLen);
                  return (
                    <line
                      key={`tick-${i}-${degOffset}`}
                      x1={tInner.x}
                      y1={tInner.y}
                      x2={tOuter.x}
                      y2={tOuter.y}
                      stroke={is10 ? "#64748b" : "#475569"}
                      strokeWidth={is10 ? "1" : "0.75"}
                      opacity="0.7"
                    />
                  );
                })}
              </g>
            );
          })}

          {/* 2. 12 House Cusps and Wedges */}
          {houses.map((house, idx) => {
            const cuspLon = house.cusp_longitude;
            const nextCuspLon = house.next_cusp_longitude;
            const cuspAngle = lonToAngle(cuspLon);
            const isCardinal = [1, 4, 7, 10].includes(house.number);

            const pOuter = polarToCart(cuspAngle, R_ZODIAC_INNER);
            const pInner = polarToCart(cuspAngle, R_ASPECTS_INNER);

            // Mid angle for house number
            let midDeg = (cuspLon + (house.span_degrees / 2)) % 360;
            const midAngle = lonToAngle(midDeg);
            const numPos = polarToCart(midAngle, (R_HOUSES_INNER + R_ASPECTS_INNER) / 2);

            return (
              <g key={`house-cusp-${house.number}`}>
                {/* Cusp Line */}
                <line
                  x1={pInner.x}
                  y1={pInner.y}
                  x2={pOuter.x}
                  y2={pOuter.y}
                  stroke={isCardinal ? "#f59e0b" : "#475569"}
                  strokeWidth={isCardinal ? "2" : "1"}
                  strokeDasharray={isCardinal ? "none" : "3 3"}
                  opacity={isCardinal ? "0.9" : "0.5"}
                />

                {/* House Number badge */}
                <circle
                  cx={numPos.x}
                  cy={numPos.y}
                  r="9"
                  fill="#090d16"
                  stroke={isCardinal ? "#f59e0b" : "#334155"}
                  strokeWidth="1"
                  opacity="0.8"
                />
                <text
                  x={numPos.x}
                  y={numPos.y + 3.5}
                  textAnchor="middle"
                  fill={isCardinal ? "#fbbf24" : "#94a3b8"}
                  fontSize="10"
                  fontWeight="bold"
                  fontFamily="'Plus Jakarta Sans', sans-serif"
                >
                  {house.number}
                </text>
              </g>
            );
          })}

          {/* 3. Highlighted Cardinal Axis Labels: ASC, DSC, MC, IC */}
          {/* ASC */}
          {(() => {
            const a = lonToAngle(ascLongitude);
            const p = polarToCart(a, R_OUTER + 12);
            return (
              <g>
                <circle cx={p.x} cy={p.y} r="14" fill="#f59e0b" filter="url(#shadowFilter)" />
                <text x={p.x} y={p.y + 4} textAnchor="middle" fill="#0f172a" fontSize="10" fontWeight="900">
                  ASC
                </text>
              </g>
            );
          })()}

          {/* DSC */}
          {(() => {
            const dscLon = (ascLongitude + 180) % 360;
            const a = lonToAngle(dscLon);
            const p = polarToCart(a, R_OUTER + 12);
            return (
              <g>
                <circle cx={p.x} cy={p.y} r="14" fill="#38bdf8" filter="url(#shadowFilter)" />
                <text x={p.x} y={p.y + 4} textAnchor="middle" fill="#0f172a" fontSize="10" fontWeight="900">
                  DSC
                </text>
              </g>
            );
          })()}

          {/* MC */}
          {(() => {
            const mcLon = angles["MC"]?.longitude || 0;
            const a = lonToAngle(mcLon);
            const p = polarToCart(a, R_OUTER + 12);
            return (
              <g>
                <circle cx={p.x} cy={p.y} r="14" fill="#f59e0b" filter="url(#shadowFilter)" />
                <text x={p.x} y={p.y + 4} textAnchor="middle" fill="#0f172a" fontSize="10" fontWeight="900">
                  MC
                </text>
              </g>
            );
          })()}

          {/* IC */}
          {(() => {
            const icLon = (angles["MC"]?.longitude + 180) % 360;
            const a = lonToAngle(icLon);
            const p = polarToCart(a, R_OUTER + 12);
            return (
              <g>
                <circle cx={p.x} cy={p.y} r="14" fill="#38bdf8" filter="url(#shadowFilter)" />
                <text x={p.x} y={p.y + 4} textAnchor="middle" fill="#0f172a" fontSize="10" fontWeight="900">
                  IC
                </text>
              </g>
            );
          })()}

          {/* 4. Aspect Lines in the Inner Circle */}
          {filteredAspects.map((asp, idx) => {
            const pos1 = planetPositions[asp.body1_id];
            const pos2 = planetPositions[asp.body2_id];
            if (!pos1 || !pos2) return null;

            const p1 = polarToCart(pos1.exactAngle, R_ASPECTS_INNER);
            const p2 = polarToCart(pos2.exactAngle, R_ASPECTS_INNER);

            const isHovered =
              hoveredAspect === asp ||
              hoveredBodyId === asp.body1_id ||
              hoveredBodyId === asp.body2_id ||
              selectedBodyId === asp.body1_id ||
              selectedBodyId === asp.body2_id;

            // Stroke weight based on orb tightness
            const baseWidth = Math.max(0.8, (asp.tightness_pct / 100) * 2.4);
            const strokeWidth = isHovered ? baseWidth + 1.5 : baseWidth;
            const opacity = isHovered ? 1.0 : Math.max(0.3, asp.tightness_pct / 130);

            return (
              <line
                key={`aspect-line-${idx}`}
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke={asp.color}
                strokeWidth={strokeWidth}
                strokeDasharray={asp.is_major ? "none" : "3 2"}
                strokeOpacity={opacity}
                className="transition-all cursor-pointer hover:stroke-white"
                onMouseEnter={() => setHoveredAspect(asp)}
                onMouseLeave={() => setHoveredAspect(null)}
              />
            );
          })}

          {/* 5. Celestial Bodies / Planets on Wheel */}
          {visibleBodies.map((body) => {
            const posInfo = planetPositions[body.id];
            if (!posInfo) return null;

            const exactTickOuter = polarToCart(posInfo.exactAngle, R_ZODIAC_INNER);
            const exactTickInner = polarToCart(posInfo.exactAngle, R_ZODIAC_INNER - 6);
            const badgePos = polarToCart(posInfo.angle, posInfo.radius);

            const isSelected = selectedBodyId === body.id;
            const isHovered = hoveredBodyId === body.id;
            const isHighlighted =
              isSelected ||
              isHovered ||
              (hoveredAspect && (hoveredAspect.body1_id === body.id || hoveredAspect.body2_id === body.id));

            return (
              <g
                key={`planet-glyph-${body.id}`}
                className="cursor-pointer transition-transform"
                onMouseEnter={() => setHoveredBodyId(body.id)}
                onMouseLeave={() => setHoveredBodyId(null)}
                onClick={() => onSelectBody(isSelected ? null : body)}
              >
                {/* Pointer tick to exact longitude */}
                <line
                  x1={exactTickInner.x}
                  y1={exactTickInner.y}
                  x2={exactTickOuter.x}
                  y2={exactTickOuter.y}
                  stroke={isHighlighted ? "#f59e0b" : "#94a3b8"}
                  strokeWidth={isHighlighted ? "2" : "1"}
                />

                {/* Stagger leader line if displaced */}
                {posInfo.isShifted && (
                  <line
                    x1={exactTickInner.x}
                    y1={exactTickInner.y}
                    x2={badgePos.x}
                    y2={badgePos.y}
                    stroke="#475569"
                    strokeWidth="0.75"
                    strokeDasharray="2 2"
                  />
                )}

                {/* Planet Badge Circle */}
                <circle
                  cx={badgePos.x}
                  cy={badgePos.y}
                  r={isHighlighted ? 15 : 12.5}
                  fill={isHighlighted ? "#1e293b" : "#090d16"}
                  stroke={isHighlighted ? "#f59e0b" : "#475569"}
                  strokeWidth={isHighlighted ? 2.5 : 1.2}
                  filter={isHighlighted ? "url(#shadowFilter)" : "none"}
                />

                {/* Planet Glyph */}
                <text
                  x={badgePos.x}
                  y={badgePos.y + 4.5}
                  textAnchor="middle"
                  fill={isHighlighted ? "#fbbf24" : "#f1f5f9"}
                  fontSize={isHighlighted ? "15" : "13"}
                  fontWeight="bold"
                  fontFamily="'Cinzel', serif"
                  className="select-none pointer-events-none"
                >
                  {body.glyph}
                </text>

                {/* Retrograde Symbol (℞) */}
                {body.is_retrograde && (
                  <text
                    x={badgePos.x + 9}
                    y={badgePos.y - 7}
                    textAnchor="middle"
                    fill="#ef4444"
                    fontSize="9"
                    fontWeight="bold"
                  >
                    ℞
                  </text>
                )}

                {/* Exact Degree-Minute text */}
                <text
                  x={badgePos.x}
                  y={badgePos.y + 19}
                  textAnchor="middle"
                  fill="#94a3b8"
                  fontSize="8.5"
                  fontWeight="600"
                  fontFamily="'JetBrains Mono', monospace"
                  className="select-none pointer-events-none"
                >
                  {body.degree_in_sign}°{body.minute_in_sign}&apos;
                </text>
              </g>
            );
          })}
        </svg>

        {/* Floating Tooltip for Aspect or Body */}
        {hoveredAspect && (
          <div className="absolute bottom-4 left-4 right-4 max-w-md mx-auto bg-slate-900/95 backdrop-blur-md border border-amber-500/40 text-slate-100 p-3 rounded-xl shadow-2xl text-xs flex items-center justify-between pointer-events-none transition-all z-20">
            <div className="flex items-center gap-2">
              <span className="text-base text-amber-400 font-bold">{hoveredAspect.aspect_glyph}</span>
              <div>
                <div className="font-semibold text-slate-100 flex items-center gap-1.5">
                  <span>{hoveredAspect.body1_name_ru}</span>
                  <span className="text-amber-400">{hoveredAspect.aspect_name_ru}</span>
                  <span>{hoveredAspect.body2_name_ru}</span>
                </div>
                <div className="text-[11px] text-slate-400">
                  Угол: {hoveredAspect.aspect_angle}° | Орб: {hoveredAspect.orb_formatted} ({hoveredAspect.tightness_pct}% точности)
                </div>
              </div>
            </div>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider ${
                hoveredAspect.is_applying ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30" : "bg-indigo-500/20 text-indigo-300 border border-indigo-500/30"
              }`}
            >
              {hoveredAspect.status_ru}
            </span>
          </div>
        )}

        {hoveredBodyId && !hoveredAspect && activeBody && (
          <div className="absolute bottom-4 left-4 right-4 max-w-md mx-auto bg-slate-900/95 backdrop-blur-md border border-slate-700/80 text-slate-100 p-3 rounded-xl shadow-2xl text-xs pointer-events-none transition-all z-20">
            <div className="flex items-center justify-between mb-1.5">
              <div className="flex items-center gap-2 font-bold text-sm text-amber-400">
                <span className="text-base">{activeBody.glyph}</span>
                <span>{activeBody.name_ru}</span>
                <span className="text-slate-400 text-xs font-normal">({activeBody.name_en})</span>
              </div>
              <span className="px-2 py-0.5 bg-amber-500/10 text-amber-300 border border-amber-500/20 rounded text-[10px] font-semibold">
                {activeBody.house} Дом
              </span>
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[11px] text-slate-300">
              <div>
                Знак: <strong className="text-white">{activeBody.sign_name_ru} ({activeBody.sign_glyph})</strong> {activeBody.formatted_dms}
              </div>
              <div>
                Движение: <strong className={activeBody.is_retrograde ? "text-red-400" : "text-emerald-400"}>{activeBody.motion_status_ru}</strong> {activeBody.is_retrograde && "(℞)"}
              </div>
              <div>
                Скорость: <strong className="text-slate-200">{activeBody.speed_formatted}</strong>
              </div>
              <div>
                Динамика: <span className="text-slate-400">{activeBody.relative_speed_ru}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Legend below the wheel */}
      <div className="flex flex-wrap items-center justify-center gap-4 mt-3 text-[11px] text-slate-400">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-red-500"></span>
          <span>Огонь</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
          <span>Земля</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-sky-400"></span>
          <span>Воздух</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-indigo-400"></span>
          <span>Вода</span>
        </div>
        <span className="text-slate-700">|</span>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-blue-500"></span>
          <span>Гармоничные (△ ⚹)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-red-500"></span>
          <span>Напряжённые (□ ☍)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-amber-400"></span>
          <span>Соединение (☌)</span>
        </div>
      </div>
    </div>
  );
};
