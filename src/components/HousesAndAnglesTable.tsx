import React from "react";
import { HouseData, AnglePoint } from "../types";
import { Home, Compass, Shield } from "lucide-react";

interface HousesAndAnglesTableProps {
  houses: HouseData[];
  angles: Record<string, AnglePoint>;
  houseSystemName: string;
}

export const HousesAndAnglesTable: React.FC<HousesAndAnglesTableProps> = ({
  houses,
  angles,
  houseSystemName,
}) => {
  const angleList: AnglePoint[] = Object.values(angles || {});

  return (
    <div className="space-y-6">
      {/* 1. Chart Angles Cards */}
      <div className="bg-slate-900/90 backdrop-blur-md border border-slate-800 rounded-2xl p-5 shadow-xl">
        <div className="pb-3 mb-4 border-b border-slate-800">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Compass className="w-4 h-4 text-amber-400" />
            <span>Главные астрономические углы карты</span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Точки пересечения эклиптики с горизонтом и небесным меридианом
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {angleList.map((ang) => {
            const isCardinal = ["ASC", "MC"].includes(ang.id);
            return (
              <div
                key={ang.id}
                className={`p-3 rounded-xl border transition-all ${
                  isCardinal
                    ? "bg-amber-500/10 border-amber-500/30 text-amber-200"
                    : "bg-slate-950/60 border-slate-800 text-slate-300"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-extrabold text-xs tracking-wider text-amber-400 font-mono">
                    {ang.id}
                  </span>
                  <span className="text-base font-serif text-slate-300">{ang.sign_glyph}</span>
                </div>
                <div className="font-bold text-sm text-white truncate">{ang.name_ru}</div>
                <div className="text-xs text-slate-300 font-mono mt-1">
                  {ang.degree_in_sign}°{String(ang.minute_in_sign).padStart(2, "0")}&apos; {ang.sign_name_ru}
                </div>
                <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                  {ang.longitude.toFixed(3)}°
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. 12 Houses Table */}
      <div className="bg-slate-900/90 backdrop-blur-md border border-slate-800 rounded-2xl p-5 shadow-xl">
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-800">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Home className="w-4 h-4 text-amber-400" />
              <span>12 Астрологических Домов</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Система домов: <strong className="text-amber-300 font-medium">{houseSystemName}</strong>
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 font-semibold uppercase text-[10px] tracking-wider">
                <th className="pb-3 pl-2">Дом</th>
                <th className="pb-3">Куспид (Знак)</th>
                <th className="pb-3">Градус куспида (DMS)</th>
                <th className="pb-3">Протяжённость</th>
                <th className="pb-3">Управитель</th>
                <th className="pb-3 pr-2">Планеты в доме</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {houses.map((h) => {
                const isCardinal = [1, 4, 7, 10].includes(h.number);
                return (
                  <tr
                    key={`house-row-${h.number}`}
                    className={`transition-colors ${
                      isCardinal ? "bg-slate-800/20" : "hover:bg-slate-800/40"
                    }`}
                  >
                    {/* House Number */}
                    <td className="py-2.5 pl-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs ${
                            isCardinal
                              ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                              : "bg-slate-800 text-slate-300 border border-slate-700"
                          }`}
                        >
                          {h.number}
                        </span>
                        {isCardinal && (
                          <span className="text-[10px] font-bold text-amber-400">
                            {h.number === 1 ? "ASC" : h.number === 4 ? "IC" : h.number === 7 ? "DSC" : "MC"}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Sign */}
                    <td className="py-2.5">
                      <div className="flex items-center gap-1.5 font-medium text-slate-200">
                        <span className="text-sm font-serif text-slate-400">{h.sign_glyph}</span>
                        <span>{h.sign_name_ru}</span>
                      </div>
                    </td>

                    {/* DMS */}
                    <td className="py-2.5 font-mono text-slate-200">
                      {h.degree_in_sign}°{String(h.minute_in_sign).padStart(2, "0")}&apos;{String(h.second_in_sign).padStart(2, "0")}&quot;
                    </td>

                    {/* Span */}
                    <td className="py-2.5 font-mono text-slate-400">
                      {h.span_degrees.toFixed(2)}°
                    </td>

                    {/* Ruler */}
                    <td className="py-2.5 text-slate-300">
                      <span className="font-medium text-slate-200">{h.ruler_traditional}</span>
                      {h.ruler_modern !== h.ruler_traditional && (
                        <span className="text-slate-500 text-[11px] ml-1">({h.ruler_modern})</span>
                      )}
                    </td>

                    {/* Occupants */}
                    <td className="py-2.5 pr-2">
                      {h.planets.length > 0 ? (
                        <div className="flex flex-wrap items-center gap-1.5">
                          {h.planets.map((p) => (
                            <span
                              key={p.id}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700 text-slate-200 text-[11px]"
                            >
                              <span className="text-amber-400 font-serif">{p.glyph}</span>
                              <span>{p.name_ru}</span>
                              {p.is_retrograde && <span className="text-red-400 text-[10px]">℞</span>}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-slate-600 italic text-[11px]">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
