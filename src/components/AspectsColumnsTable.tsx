import React from "react";
import { ProgressionAspectData } from "../types";

interface AspectsColumnsTableProps {
  aspects: ProgressionAspectData[];
}

export const AspectsColumnsTable: React.FC<AspectsColumnsTableProps> = ({ aspects }) => {
  const order: Record<string, number> = {
    "Sun": 1, "Moon": 2, "Mercury": 3, "Venus": 4, "Mars": 5,
    "Jupiter": 6, "Saturn": 7, "Uranus": 8, "Neptune": 9, "Pluto": 10
  };

  const getBodyColor = (id: string) => {
    const colors: Record<string, string> = {
      "Sun": "#fbbf24", "Moon": "#38bdf8", "Mercury": "#a78bfa",
      "Venus": "#f472b6", "Mars": "#f87171", "Jupiter": "#60a5fa",
      "Saturn": "#d1d5db", "Uranus": "#2dd4bf", "Neptune": "#818cf8", "Pluto": "#f59e0b"
    };
    return colors[id] || "#ffffff";
  };

  const sortedAspects = [...aspects].sort((a, b) => {
    const orderA = order[a.prog_body_id] || 99;
    const orderB = order[b.prog_body_id] || 99;
    return orderA - orderB;
  });

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs border-collapse">
        <thead>
          <tr className="border-b border-slate-800 text-slate-400">
            <th className="py-2.5 px-3 font-semibold">Прогр. объект</th>
            <th className="py-2.5 px-3 font-semibold">Град. (P)</th>
            <th className="py-2.5 px-3 font-semibold">Дом (P)</th>
            <th className="py-2.5 px-3 font-semibold">Знак (P)</th>
            <th className="py-2.5 px-3 font-semibold">Аспект</th>
            <th className="py-2.5 px-3 font-semibold">Нат. объект</th>
            <th className="py-2.5 px-3 font-semibold">Град. (N)</th>
            <th className="py-2.5 px-3 font-semibold">Дом (N)</th>
            <th className="py-2.5 px-3 font-semibold">Знак (N)</th>
            <th className="py-2.5 px-3 font-semibold">Орбис</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800/50">
          {sortedAspects.map((asp, idx) => (
            <tr key={idx} className="hover:bg-slate-800/40 transition">
              <td className="py-2.5 px-3">
                <div className="flex items-center gap-1.5" style={{ color: getBodyColor(asp.prog_body_id) }}>
                  <span className="font-bold">{asp.prog_body_glyph}</span>
                  <span className="font-semibold">{asp.prog_body_name_ru}</span>
                </div>
              </td>
              <td className="py-2.5 px-3 font-mono text-slate-300">{asp.prog_body_formatted_dms}</td>
              <td className="py-2.5 px-3 font-semibold text-amber-400">{asp.prog_body_house}</td>
              <td className="py-2.5 px-3 text-slate-300">{asp.prog_body_sign_name_ru}</td>
              <td className="py-2.5 px-3">
                <div className="flex items-center gap-1">
                  <span className="font-bold" style={{ color: asp.color }}>{asp.aspect_glyph}</span>
                  <span className="text-slate-300">{asp.aspect_name_ru}</span>
                </div>
              </td>
              <td className="py-2.5 px-3">
                <div className="flex items-center gap-1.5" style={{ color: getBodyColor(asp.natal_body_id) }}>
                  <span className="font-bold">{asp.natal_body_glyph}</span>
                  <span className="font-semibold">{asp.natal_body_name_ru}</span>
                </div>
              </td>
              <td className="py-2.5 px-3 font-mono text-slate-300">{asp.natal_body_formatted_dms}</td>
              <td className="py-2.5 px-3 font-semibold text-emerald-400">{asp.natal_body_house}</td>
              <td className="py-2.5 px-3 text-slate-300">{asp.natal_body_sign_name_ru}</td>
              <td className="py-2.5 px-3 font-mono text-amber-300">{asp.orb_short}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
