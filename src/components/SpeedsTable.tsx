import React from "react";
import { CelestialBody } from "../types";
import { Activity, ArrowUpRight, ArrowDownRight, Minus, Gauge } from "lucide-react";

interface SpeedsTableProps {
  bodies: CelestialBody[];
}

export const SpeedsTable: React.FC<SpeedsTableProps> = ({ bodies }) => {
  const planetsWithSpeed = bodies.filter((b) => b.speed_deg_day !== null && b.mean_speed_deg_day !== null);

  return (
    <div className="bg-slate-900/90 backdrop-blur-md border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
      <div className="pb-3 border-b border-slate-800">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <Activity className="w-4 h-4 text-amber-400" />
          <span>Скорости планет и динамика движения</span>
        </h3>
        <p className="text-xs text-slate-400 mt-0.5">
          Сравнение фактической суточной скорости со средней орбитальной скоростью (Swiss Ephemeris FLG_SPEED)
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-800 text-slate-400 font-semibold uppercase text-[10px] tracking-wider">
              <th className="pb-3 pl-2">Планета</th>
              <th className="pb-3">Фактическая суточная скорость</th>
              <th className="pb-3">Средняя скорость</th>
              <th className="pb-3">Коэффициент (%)</th>
              <th className="pb-3">Состояние движения</th>
              <th className="pb-3 pr-2">Астрономическая оценка</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/50">
            {planetsWithSpeed.map((b) => {
              const ratio = b.speed_ratio_percent || 100;
              return (
                <tr key={`speed-${b.id}`} className="hover:bg-slate-800/40 transition-colors">
                  {/* Planet */}
                  <td className="py-2.5 pl-2">
                    <div className="flex items-center gap-2">
                      <span className="text-base font-serif text-amber-400">{b.glyph}</span>
                      <span className="font-semibold text-slate-200">{b.name_ru}</span>
                      {b.is_retrograde && <span className="text-red-400 text-[10px] font-bold">℞</span>}
                    </div>
                  </td>

                  {/* Current speed */}
                  <td className="py-2.5 font-mono text-slate-200">
                    <span className={b.is_retrograde ? "text-red-400 font-medium" : "text-emerald-400 font-medium"}>
                      {b.speed_formatted}
                    </span>
                    <span className="text-slate-500 text-[10px] ml-1.5">
                      ({b.speed_deg_day?.toFixed(4)}°/д)
                    </span>
                  </td>

                  {/* Mean speed */}
                  <td className="py-2.5 font-mono text-slate-400">
                    {b.mean_speed_deg_day?.toFixed(4)}°/сутки
                  </td>

                  {/* Ratio bar */}
                  <td className="py-2.5">
                    <div className="flex items-center gap-2">
                      <div className="w-20 bg-slate-800 rounded-full h-1.5 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            b.is_retrograde
                              ? "bg-red-500"
                              : ratio > 115
                              ? "bg-amber-400"
                              : ratio < 85
                              ? "bg-sky-400"
                              : "bg-emerald-500"
                          }`}
                          style={{ width: `${Math.min(150, Math.max(10, Math.abs(ratio)))}%` }}
                        />
                      </div>
                      <span className="font-mono text-[11px] text-slate-300 font-semibold">
                        {ratio}%
                      </span>
                    </div>
                  </td>

                  {/* Status Badge */}
                  <td className="py-2.5">
                    {b.is_retrograde ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-500/20 text-red-300 border border-red-500/30 text-[10px] font-semibold">
                        <ArrowDownRight className="w-3 h-3" /> Ретроградное
                      </span>
                    ) : b.is_stationary ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-semibold">
                        <Minus className="w-3 h-3" /> Стационарное
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-semibold">
                        <ArrowUpRight className="w-3 h-3" /> Прямое (Директ)
                      </span>
                    )}
                  </td>

                  {/* Relative Speed Text */}
                  <td className="py-2.5 pr-2">
                    <span
                      className={`text-xs font-medium ${
                        b.relative_speed === "Fast"
                          ? "text-amber-300"
                          : b.relative_speed === "Slow"
                          ? "text-sky-300"
                          : "text-slate-300"
                      }`}
                    >
                      {b.relative_speed_ru}
                    </span>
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
