import React, { useState } from "react";
import { CelestialBody } from "../types";
import { Compass, Sparkles, ArrowUpRight, ArrowDownRight, Minus } from "lucide-react";

interface PlanetsTableProps {
  bodies: CelestialBody[];
  selectedBodyId: string | null;
  onSelectBody: (body: CelestialBody | null) => void;
}

export const PlanetsTable: React.FC<PlanetsTableProps> = ({
  bodies,
  selectedBodyId,
  onSelectBody,
}) => {
  const [filterType, setFilterType] = useState<"all" | "planets" | "points">("all");

  // Порядок планет (светила, личные, социальные, высшие, узлы/точки)
  const order: Record<string, number> = {
    "Sun": 1, "Moon": 2, "Mercury": 3, "Venus": 4, "Mars": 5,
    "Jupiter": 6, "Saturn": 7, "Uranus": 8, "Neptune": 9, "Pluto": 10
  };

  const sortedBodies = [...bodies].sort((a, b) => {
    const orderA = order[a.id] || 99;
    const orderB = order[b.id] || 99;
    return orderA - orderB;
  });

  const filtered = sortedBodies.filter((b) => {
    if (filterType === "planets") return b.swe_id !== null && b.swe_id !== undefined;
    if (filterType === "points") return b.swe_id === null || b.swe_id === undefined;
    return true;
  });

  return (
    <div className="bg-slate-900/90 backdrop-blur-md border border-slate-800 rounded-2xl p-5 shadow-xl">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-slate-800">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span>Небесные тела и расчётные точки</span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Координаты Swiss Ephemeris с точностью до долей угловой секунды
          </p>
        </div>

        {/* Filters */}
        <div className="inline-flex bg-slate-950 p-0.5 rounded-lg border border-slate-800 text-xs">
          <button
            onClick={() => setFilterType("all")}
            className={`px-3 py-1 rounded-md transition font-medium ${
              filterType === "all" ? "bg-amber-500/20 text-amber-300 border border-amber-500/30" : "text-slate-400 hover:text-slate-200"
            }`}
          >
            Все ({bodies.length})
          </button>
          <button
            onClick={() => setFilterType("planets")}
            className={`px-3 py-1 rounded-md transition font-medium ${
              filterType === "planets" ? "bg-amber-500/20 text-amber-300 border border-amber-500/30" : "text-slate-400 hover:text-slate-200"
            }`}
          >
            Планеты
          </button>
          <button
            onClick={() => setFilterType("points")}
            className={`px-3 py-1 rounded-md transition font-medium ${
              filterType === "points" ? "bg-amber-500/20 text-amber-300 border border-amber-500/30" : "text-slate-400 hover:text-slate-200"
            }`}
          >
            Точки и Узлы
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-800 text-slate-400 font-semibold uppercase text-[10px] tracking-wider">
              <th className="pb-3 pl-2">Планета / Точка</th>
              <th className="pb-3">Знак Зодиака</th>
              <th className="pb-3">Положение (DMS)</th>
              <th className="pb-3">Дом</th>
              <th className="pb-3">Суточная скорость</th>
              <th className="pb-3">Движение</th>
              <th className="pb-3 pr-2 text-right">Абс. градус</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/50">
            {filtered.map((b) => {
              const isSelected = selectedBodyId === b.id;
              return (
                <tr
                  key={b.id}
                  onClick={() => onSelectBody(isSelected ? null : b)}
                  className={`cursor-pointer transition-colors ${
                    isSelected
                      ? "bg-amber-500/10 hover:bg-amber-500/15"
                      : "hover:bg-slate-800/50"
                  }`}
                >
                  {/* Name & Glyph */}
                  <td className="py-2.5 pl-2">
                    <div className="flex items-center gap-2">
                      <span className="text-base font-serif text-amber-400 w-5 text-center">
                        {b.glyph}
                      </span>
                      <div>
                        <div className="font-semibold text-slate-100 flex items-center gap-1.5">
                          <span>{b.name_ru}</span>
                          {b.is_retrograde && (
                            <span className="text-red-400 font-bold text-[11px]" title="Ретроградное движение">
                              ℞
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-500">{b.name_en}</div>
                      </div>
                    </div>
                  </td>

                  {/* Sign */}
                  <td className="py-2.5">
                    <div className="flex items-center gap-1.5 font-medium text-slate-200">
                      <span className="text-sm font-serif text-slate-400">{b.sign_glyph}</span>
                      <span>{b.sign_name_ru}</span>
                    </div>
                  </td>

                  {/* Degree DMS */}
                  <td className="py-2.5">
                    <span className="font-mono text-slate-200 font-medium">
                      {b.degree_in_sign}°{String(b.minute_in_sign).padStart(2, "0")}&apos;{String(b.second_in_sign).padStart(2, "0")}&quot;
                    </span>
                  </td>

                  {/* House */}
                  <td className="py-2.5">
                    <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 font-semibold text-[11px] border border-slate-700">
                      {b.house} дом
                    </span>
                  </td>

                  {/* Speed */}
                  <td className="py-2.5 font-mono text-slate-300">
                    <div className="flex items-center gap-1">
                      <span>{b.speed_formatted}</span>
                      {b.speed_ratio_percent !== null && (
                        <span className="text-[10px] text-slate-500">
                          ({b.speed_ratio_percent}%)
                        </span>
                      )}
                    </div>
                  </td>

                  {/* Motion Status */}
                  <td className="py-2.5">
                    {b.is_retrograde ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-500/20 text-red-300 border border-red-500/30 text-[10px] font-semibold">
                        <ArrowDownRight className="w-3 h-3" /> Ретро
                      </span>
                    ) : b.is_stationary ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-semibold">
                        <Minus className="w-3 h-3" /> Стац.
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-semibold">
                        <ArrowUpRight className="w-3 h-3" /> Директ
                      </span>
                    )}
                  </td>

                  {/* Absolute Longitude */}
                  <td className="py-2.5 pr-2 text-right font-mono text-slate-400">
                    {b.longitude.toFixed(4)}°
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
