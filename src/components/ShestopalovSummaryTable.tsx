import React from "react";
import { NatalChartResult } from "../types";
import { calculateSummaryMatrix } from "../utils/shestopalov";

interface Props {
  chart: NatalChartResult;
}

export const ShestopalovSummaryTable: React.FC<Props> = ({ chart }) => {
  const matrix = calculateSummaryMatrix(chart);

  return (
    <div className="bg-slate-900 border border-slate-700 rounded-lg p-4 mt-4 overflow-x-auto">
      <h3 className="text-white font-bold mb-2">Сводная таблица связей домов (Шестопалов)</h3>
      <table className="w-full text-center border-collapse">
        <thead>
          <tr>
            <th className="p-2 border border-slate-700">Дом</th>
            {[...Array(12)].map((_, i) => (
              <th key={i} className="p-2 border border-slate-700">{i + 1}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {matrix.map((row, i) => (
            <tr key={i}>
              <td className="p-2 font-bold border border-slate-700 bg-slate-800">{i + 1}</td>
              {row.map((cell, j) => (
                <td key={j} className="p-2 border border-slate-700 font-mono text-sm" 
                    title={`+${cell.positive} / -${cell.negative} (Total: ${cell.total})\nDetails: ${cell.details.map(d => `${d.elementA}-${d.elementB} (${d.polarity})`).join(', ')}`}>
                  {cell.total > 0 ? (cell.positive - cell.negative) : "0"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
