import React from "react";
import { NatalChartResult } from "../types";
import { calculateHouseFormulas } from "../utils/houseFormulas";

interface BinhuSummaryTableProps {
  chart: NatalChartResult;
}

export const BinhuSummaryTable: React.FC<BinhuSummaryTableProps> = ({ chart }) => {
  const formulas = calculateHouseFormulas(chart);

  // We need to count connections: houseConns[h1] has {target: h2, sign: '+' | '=' | '-'}
  // Let's rebuild the connections matrix
  const matrix: Record<number, Record<number, { plus: number, minus: number, equal: number }>> = {};
  for (let i = 1; i <= 12; i++) {
    matrix[i] = {};
    for (let j = 1; j <= 12; j++) {
      matrix[i][j] = { plus: 0, minus: 0, equal: 0 };
    }
  }

  // We need to access the connections logic from houseFormulas.
  // Wait, I don't have access to the internal houseConns from houseFormulas.
  // But I can derive it from the formulas!
  // Each formula has positiveConnections, neutralConnections, negativeConnections
  // which are strings like "1–2"

  formulas.forEach((f) => {
    f.positiveConnections.forEach((conn) => {
      const [h1, h2] = conn.split("–").map(Number);
      if (h1 && h2) {
          matrix[h1][h2].plus++;
          if (h1 !== h2) matrix[h2][h1].plus++;
      }
    });
    f.neutralConnections.forEach((conn) => {
      const [h1, h2] = conn.split("–").map(Number);
      if (h1 && h2) {
          matrix[h1][h2].equal++;
          if (h1 !== h2) matrix[h2][h1].equal++;
      }
    });
    f.negativeConnections.forEach((conn) => {
      const [h1, h2] = conn.split("–").map(Number);
      if (h1 && h2) {
          matrix[h1][h2].minus++;
          if (h1 !== h2) matrix[h2][h1].minus++;
      }
    });
  });

  return (
    <div className="mt-6 border-t border-slate-800 pt-4 overflow-x-auto">
      <h4 className="text-sm font-semibold text-white mb-2">Сводная таблица Биндху</h4>
      <p className="text-xs text-slate-400 mb-4">Только дома / Числа<br/>Показывает количество связей между домами и используется для быстрого поиска формул.</p>
      
      <table className="w-full text-left text-xs border-collapse">
        <thead>
          <tr className="border-b border-slate-800 text-slate-400 font-semibold text-[10px] tracking-wider">
            <th className="py-2 px-3 bg-slate-800/20 border border-slate-800">Дом</th>
            {Array.from({ length: 12 }).map((_, i) => (
              <th key={i} className="py-2 px-3 border border-slate-800 text-center">{i + 1}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800/50">
          {Array.from({ length: 12 }).map((_, rowIdx) => {
            const h1 = rowIdx + 1;
            return (
              <tr key={rowIdx} className="hover:bg-slate-800/20">
                <td className="py-2 px-3 font-mono text-slate-500 bg-slate-800/20 border border-slate-800 text-center font-bold">
                  {h1}
                </td>
                {Array.from({ length: 12 }).map((_, colIdx) => {
                  const h2 = colIdx + 1;
                  const data = matrix[h1][h2];
                  return (
                    <td key={colIdx} className="py-2 px-3 border border-slate-800 text-center font-mono text-[10px]">
                      {data.plus > 0 && <span className="text-emerald-400">+{data.plus}</span>}
                      {data.minus > 0 && <span className="text-rose-400">-{data.minus}</span>}
                      {data.equal > 0 && <span className="text-slate-400">={data.equal}</span>}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
