import React, { useState } from "react";
import { NatalChartResult } from "../types";
import { calculateHouseFormulas } from "../utils/houseFormulas";
import { getNatalHouseInterpretation } from "../utils/interpretationEngine";
import { Calculator, ChevronDown, ChevronUp, Sparkles } from "lucide-react";

interface HouseFormulasViewProps {
  chart: NatalChartResult;
}

export const HouseFormulasView: React.FC<HouseFormulasViewProps> = ({ chart }) => {
  const formulas = calculateHouseFormulas(chart);
  const [expandedHouses, setExpandedHouses] = useState<Record<number, boolean>>({});

  const toggleHouse = (hNum: number) => {
    setExpandedHouses((prev) => ({
      ...prev,
      [hNum]: !prev[hNum],
    }));
  };

  return (
    <div className="bg-slate-900/90 backdrop-blur-md border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
      <div className="pb-4 border-b border-slate-800">
        <h3 className="text-lg font-bold text-white flex items-center gap-2">
          <Calculator className="w-5 h-5 text-amber-400" />
          <span>Формулы (Западная тропическая система ZBs2)</span>
        </h3>
        <p className="text-xs text-slate-400 mt-1">
          Таблица расчёта связей для всех 12 домов натальной карты.
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-800 text-slate-400 font-semibold uppercase text-[10px] tracking-wider">
              <th className="pb-3 pl-3">Дом</th>
              <th className="pb-3">Количество связей</th>
              <th className="pb-3 pr-3 text-right">Показать</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/50">
            {formulas.map((item) => {
              const hNum = item.houseNumber;
              const isExpanded = !!expandedHouses[hNum];
              const isCardinal = [1, 4, 7, 10].includes(hNum);

              return (
                <React.Fragment key={`house-row-${hNum}`}>
                  <tr className={`transition-colors hover:bg-slate-800/40 ${isExpanded ? "bg-slate-800/20" : ""}`}>
                    <td className="py-3 pl-3">
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs ${
                            isCardinal
                              ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                              : "bg-slate-800 text-slate-300 border border-slate-700"
                          }`}
                        >
                          {hNum}
                        </span>
                        <span className="font-bold text-white text-sm">{hNum} дом</span>
                      </div>
                    </td>
                    <td className="py-3 font-mono font-semibold text-amber-300 text-sm">
                      {item.totalCount}
                    </td>
                    <td className="py-3 pr-3 text-right">
                      <button
                        onClick={() => toggleHouse(hNum)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500/10 hover:bg-amber-500/25 text-amber-400 border border-amber-500/30 transition shadow-sm"
                      >
                        <span>{isExpanded ? "Скрыть" : "Показать"}</span>
                        {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>
                    </td>
                  </tr>

                  {isExpanded && (
                    <tr key={`house-expanded-${hNum}`} className="bg-slate-950/80 border-b border-slate-800">
                      <td colSpan={3} className="p-4 space-y-3">
                        <div className="text-xs font-semibold text-slate-300 flex items-center gap-2 pb-1 border-b border-slate-800">
                          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                          <span>{hNum} дом — {item.totalCount} связей</span>
                        </div>

                        <div className="space-y-2.5 font-mono text-xs">
                          {item.positiveConnections.length > 0 && (
                            <div className="bg-emerald-950/30 border border-emerald-500/20 rounded-lg p-3 space-y-1.5">
                              <div className="font-bold text-emerald-400 flex items-center gap-1.5 text-xs">
                                <span>+ Гармоничные связи ({item.positiveConnections.length})</span>
                              </div>
                              <div className="text-emerald-200 text-xs break-all leading-relaxed">
                                {item.positiveConnections.join(", ")}
                              </div>
                            </div>
                          )}

                          {item.neutralConnections.length > 0 && (
                            <div className="bg-slate-900/50 border border-slate-700/40 rounded-lg p-3 space-y-1.5">
                              <div className="font-bold text-slate-300 flex items-center gap-1.5 text-xs">
                                <span>= Нейтральные связи ({item.neutralConnections.length})</span>
                              </div>
                              <div className="text-slate-300 text-xs break-all leading-relaxed">
                                {item.neutralConnections.join(", ")}
                              </div>
                            </div>
                          )}

                          {item.negativeConnections.length > 0 && (
                            <div className="bg-red-950/30 border border-red-500/20 rounded-lg p-3 space-y-1.5">
                              <div className="font-bold text-red-400 flex items-center gap-1.5 text-xs">
                                <span>- Напряжённые связи ({item.negativeConnections.length})</span>
                              </div>
                              <div className="text-red-200 text-xs break-all leading-relaxed">
                                {item.negativeConnections.join(", ")}
                              </div>
                            </div>
                          )}

                          {item.totalCount === 0 && (
                            <div className="text-slate-500 italic py-2">Связей не обнаружено</div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* House Interpretations Block (Only houses with totalCount >= 20) */}
      <div className="pt-6 border-t border-slate-800 space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-amber-400" />
          <h4 className="text-base font-bold text-white">Интерпретация домов (Связей ≥ 20)</h4>
        </div>
        <p className="text-xs text-slate-400">
          Синтез натальных данных и внутренней базы знаний ZBs2 для домов с высоким уровнем связности (≥ 20).
        </p>

        {formulas.filter((item) => item.totalCount >= 20).length === 0 ? (
          <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 text-xs text-slate-400 italic">
            В данной натальной карте нет домов с количеством связей 20 и более.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {formulas
              .filter((item) => item.totalCount >= 20)
              .map((item) => {
                const interp = getNatalHouseInterpretation(chart, item.houseNumber, item.totalCount);
                return (
                  <div
                    key={`interp-house-${item.houseNumber}`}
                    className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                      <div className="flex items-center gap-2">
                        <span className="w-7 h-7 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 flex items-center justify-center font-bold text-xs">
                          {interp.houseNumber}
                        </span>
                        <div>
                          <h5 className="font-bold text-white text-sm">{interp.houseNumber} Дом</h5>
                          <p className="text-[11px] text-slate-400">
                            Знак: {interp.signRu} {interp.signGlyph}{" "}
                            {interp.rulerTraditional ? `| Упр: ${interp.rulerTraditional}` : ""}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-xs font-mono font-bold text-amber-300 bg-amber-500/10 px-2 py-1 rounded border border-amber-500/20">
                          {interp.totalConnections} связей
                        </span>
                      </div>
                    </div>

                    {interp.planetsInHouse.length > 0 && (
                      <div className="text-xs text-slate-300 flex items-center gap-1.5 bg-slate-900/60 px-2.5 py-1.5 rounded-lg border border-slate-800">
                        <span className="text-slate-400 font-semibold">Планеты в доме:</span>
                        <span className="font-mono text-amber-300">{interp.planetsInHouse.join(", ")}</span>
                      </div>
                    )}

                    <div className="space-y-1">
                      <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                        Классическая астрология:
                      </div>
                      <div className="text-xs text-slate-300 leading-relaxed bg-slate-900/40 p-2.5 rounded-lg border border-slate-800/60">
                        {interp.classicalHighlights.join(" • ")}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="text-[11px] font-semibold text-amber-400/90 uppercase tracking-wider">
                        Авторская система:
                      </div>
                      <div className="text-xs text-slate-300 leading-relaxed bg-amber-950/10 p-2.5 rounded-lg border border-amber-500/20">
                        {interp.authorHighlights.join(" • ")}
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>
        )}
      </div>
    </div>
  );
};
