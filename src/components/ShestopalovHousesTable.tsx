import React from "react";
import { NatalChartResult } from "../types";
import { getShestopalovElements, ShestopalovHouseStructure } from "../utils/shestopalov";

interface Props {
  chart: NatalChartResult;
}

export const ShestopalovHousesTable: React.FC<Props> = ({ chart }) => {
  const data = getShestopalovElements(chart);

  return (
    <div className="bg-slate-900 border border-slate-700 rounded-lg p-4 mt-4">
      <h3 className="text-white font-bold mb-2">Элементы домов (Методика Шестопалова)</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
        {data.map((house) => (
          <div key={house.houseNumber} className="border border-slate-800 p-2 rounded">
            <div className="font-bold text-amber-400">Дом {house.houseNumber} ({house.cuspSign})</div>
            <ul className="list-disc ml-4 text-slate-300">
              {house.elements.map((el, i) => (
                <li key={i}>{el.planet} ({el.type}) - {el.source}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
};
