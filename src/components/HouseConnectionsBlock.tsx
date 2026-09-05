import React, { useState, useMemo } from "react";
import { NatalChartResult } from "../types";
import { ShestopalovHousesTable } from "./ShestopalovHousesTable";
import { ShestopalovSummaryTable } from "./ShestopalovSummaryTable";
import { ChevronDown, ChevronUp, Table as TableIcon } from "lucide-react";

import { calculateWesternConnections } from "../utils/western_connections";
import { aggregateWesternConnections } from "../utils/western_aggregation";
import { calculateWesternFormulas } from "../utils/western_formulas";
import { getWesternSummary } from "../utils/western_summary";
import { interpretWesternFormula } from "../utils/western_interpretation";

interface HouseConnectionsBlockProps {
  chart: NatalChartResult;
}

export const HouseConnectionsBlock: React.FC<HouseConnectionsBlockProps> = ({ chart }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  
  const isKoch = chart.houses_data.house_system_code === 'K';
  
  // Западный расчёт (выполняется только для не-Коховских систем)
  const westernData = useMemo(() => {
    if (isKoch) return null;
    const connections = calculateWesternConnections(chart);
    const aggregation = aggregateWesternConnections(connections);
    const formulas = calculateWesternFormulas(aggregation);
    const summary = getWesternSummary(aggregation, formulas);
    const interpretations = formulas.map(f => interpretWesternFormula(f));
    
    return { summary, interpretations };
  }, [chart, isKoch]);

  return (
    <div className="bg-slate-900/90 backdrop-blur-md border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full text-left flex items-center justify-between p-2 hover:bg-slate-800/50 rounded-lg transition"
      >
        <h3 className="text-lg font-bold text-white flex items-center gap-2">
          <TableIcon className="w-5 h-5 text-amber-400" />
          <span>Связи домов</span>
        </h3>
        {isExpanded ? (
          <ChevronUp className="w-5 h-5 text-slate-400" />
        ) : (
          <ChevronDown className="w-5 h-5 text-slate-400" />
        )}
      </button>

      {isExpanded && (
        <div className="border-t border-slate-800 pt-4 overflow-x-auto text-xs text-slate-400">
          {isKoch ? (
            <div className="space-y-4">
              <ShestopalovHousesTable chart={chart} />
              <ShestopalovSummaryTable chart={chart} />
            </div>
          ) : westernData ? (
            <div className="p-4 text-slate-300 space-y-4">
               <h4 className="font-bold text-white">Активные формулы:</h4>
               {westernData.summary.activeFormulas.map(f => {
                 const interp = westernData.interpretations.find(i => i.formulaId === f.formulaId);
                 return (
                   <div key={f.formulaId} className="bg-slate-800/50 p-3 rounded border border-slate-700">
                     <p className="font-bold text-amber-400">{f.formulaName}</p>
                     <p className="text-sm">{f.description}</p>
                     {interp && (
                       <ul className="list-disc list-inside mt-2 text-slate-300">
                         {interp.possibleManifestations.map((m, i) => <li key={i}>{m}</li>)}
                       </ul>
                     )}
                   </div>
                 );
               })}
            </div>
          ) : null}

          <div className="mt-4 pt-2 border-t border-slate-700 text-[10px] text-pink-400">
            {isKoch ? (
              <span>Методика Шестопалова</span>
            ) : (
              <span>Западная тропическая система (Расчёт ZBs2)</span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
