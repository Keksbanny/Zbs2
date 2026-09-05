import React, { useState } from "react";
import { NatalChartResult, AnglePoint } from "../types";
import { ChevronDown, ChevronUp, Table as TableIcon } from "lucide-react";
import { calculateBinhuPoints } from "../utils/binhu";
import { BinhuSummaryTable } from "./BinhuSummaryTable";

interface BinhuContentProps {
  chart: NatalChartResult;
}

const ZODIAC_SIGNS = [
  "Овен", "Телец", "Близнецы", "Рак", "Лев", "Дева", 
  "Весы", "Скорпион", "Стрелец", "Козерог", "Водолей", "Рыбы"
];

const COLUMN_COLORS = [
  "bg-orange-900/10", // Овен
  "bg-emerald-900/10", // Телец
  "bg-sky-900/10",     // Близнецы
  "bg-blue-900/10",    // Рак
  "bg-amber-900/10",   // Лев
  "bg-teal-900/10",    // Дева
  "bg-rose-900/10",    // Весы
  "bg-indigo-900/10",  // Скорпион
  "bg-violet-900/10",  // Стрелец
  "bg-stone-900/10",   // Козерог
  "bg-cyan-900/10",    // Водолей
  "bg-purple-900/10"   // Рыбы
];

const ASPECT_GLYPHS: Record<string, string> = {
  'conjunction': '☌',
  'sextile': '✶',
  'square': '□',
  'trine': '△',
  'opposition': '☍'
};

export const BinhuContent: React.FC<BinhuContentProps> = ({ chart }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  // Prepare table data
  const tableData: string[][] = Array.from({ length: 30 }, () =>
    Array(12).fill("")
  );

  const points = calculateBinhuPoints(chart);

  // Find glyph for an object by name
  const getGlyphForObject = (name_en: string) => {
    const body = chart.celestial_bodies.find(b => b.name_en === name_en);
    if (body) return body.glyph;
    
    // Исправление TypeScript ошибки: явное приведение типов
    const angles = Object.values(chart.angles) as AnglePoint[];
    const angle = angles.find((a: AnglePoint) => a.name_en === name_en);
    
    if (angle) return angle.glyph || angle.name_ru.charAt(0);
    if (name_en.startsWith("House")) return name_en.replace("House ", "");
    return "?";
  };

  points.forEach(point => {
    const glyph = getGlyphForObject(point.natalObject);
    if (point.isSensitive) {
      tableData[point.degree][point.signIndex] += `${glyph}*`;
    } else if (point.aspectType) {
      tableData[point.degree][point.signIndex] += `${glyph}${ASPECT_GLYPHS[point.aspectType]}`;
    }
  });

  return (
    <div className="bg-slate-900/90 backdrop-blur-md border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full text-left flex items-center justify-between p-2 hover:bg-slate-800/50 rounded-lg transition"
      >
        <h3 className="text-lg font-bold text-white flex items-center gap-2">
          <TableIcon className="w-5 h-5 text-amber-400" />
          <span>Таблица Бинху</span>
        </h3>
        {isExpanded ? (
          <ChevronUp className="w-5 h-5 text-slate-400" />
        ) : (
          <ChevronDown className="w-5 h-5 text-slate-400" />
        )}
      </button>

      {isExpanded && (
        <div className="border-t border-slate-800 pt-4 overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 font-semibold uppercase text-[10px] tracking-wider">
                <th className="py-2 px-3 bg-slate-800/20 border border-slate-800">№</th>
                {ZODIAC_SIGNS.map((sign, i) => (
                  <th
                    key={sign}
                    className={`py-2 px-3 border border-slate-800 ${COLUMN_COLORS[i]}`}
                  >
                    {sign}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {Array.from({ length: 30 }).map((_, rowIndex) => (
                <tr key={rowIndex} className="hover:bg-slate-800/20">
                  <td className="py-2 px-3 font-mono text-slate-500 bg-slate-800/20 border border-slate-800 text-center">
                    {rowIndex + 1}
                  </td>
                  {Array.from({ length: 12 }).map((_, colIndex) => (
                    <td
                      key={colIndex}
                      className={`py-2 px-3 border border-slate-800 ${COLUMN_COLORS[colIndex]} text-center font-serif text-amber-400`}
                    >
                      {tableData[rowIndex][colIndex]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>

          <BinhuSummaryTable chart={chart} />
        </div>
      )}
    </div>
  );
};
