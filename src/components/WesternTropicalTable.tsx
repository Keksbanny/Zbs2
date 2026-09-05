import React from "react";
import { NatalChartResult } from "../types";
import { calculateWesternConnections, WesternConnection } from "../utils/western_connections";

interface Props {
  chart: NatalChartResult;
}

export const WesternTropicalTable: React.FC<Props> = ({ chart }) => {
  const connections = calculateWesternConnections(chart);

  return (
    <div className="bg-slate-900 border border-slate-700 rounded-lg p-4 mt-4">
      <h3 className="text-white font-bold mb-2">Западные тропические связи домов</h3>
      <div className="text-xs text-slate-300">
        {connections.length === 0 ? (
          <p>Связи не найдены</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
            {connections.map((conn, i) => (
              <div key={i} className="border border-slate-800 p-2 rounded">
                <div className="font-bold text-sky-400">
                  Дом {conn.houseA} - Дом {conn.houseB}
                </div>
                <div>{conn.elementA} ({conn.elementTypeA}) ↔ {conn.elementB} ({conn.elementTypeB})</div>
                <div>Тип: {conn.connectionType}</div>
                {conn.aspectType && <div>Аспект: {conn.aspectType} ({conn.polarity})</div>}
                <div className="text-slate-500 text-[10px]">Источник: {conn.source}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
