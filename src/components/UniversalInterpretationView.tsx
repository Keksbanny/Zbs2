import React, { useState } from "react";
import { NatalChartResult } from "../types";
import { interpretComprehensivePlacement, ComprehensiveNatalInterpretation } from "../utils/interpretationEngine";
import { Sparkles, Compass, Home, Layers, CheckCircle2, AlertCircle, Info } from "lucide-react";

interface UniversalInterpretationViewProps {
  chart: NatalChartResult;
}

export const UniversalInterpretationView: React.FC<UniversalInterpretationViewProps> = ({ chart }) => {
  const interpretations: ComprehensiveNatalInterpretation[] = chart.celestial_bodies
    .filter((b) => b.house && b.sign_name_en)
    .map((b) => interpretComprehensivePlacement(chart, b));

  const [selectedPlanetId, setSelectedPlanetId] = useState<string>(
    interpretations[0]?.placement.planet || "Sun"
  );

  const currentInterp = interpretations.find((i) => i.placement.planet === selectedPlanetId) || interpretations[0];

  return (
    <div className="bg-slate-900/90 backdrop-blur-md border border-slate-800 rounded-2xl p-5 shadow-xl space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800">
        <div>
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-400" />
            <span>Универсальная натальная интерпретация</span>
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Четырёхслойная модель синтеза: Планета (WHAT) + Знак (HOW) + Дом (WHERE) + Аспекты + Управители с перекрёстной валидацией тем.
          </p>
        </div>
      </div>

      {/* Planet Selector Pills */}
      <div className="flex flex-wrap gap-2">
        {interpretations.map((item) => {
          const isSelected = item.placement.planet === selectedPlanetId;
          const body = chart.celestial_bodies.find((b) => b.id === item.placement.planet);
          return (
            <button
              key={item.placement.planet}
              onClick={() => setSelectedPlanetId(item.placement.planet)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition border ${
                isSelected
                  ? "bg-amber-500 text-slate-950 border-amber-400 shadow-md shadow-amber-500/20"
                  : "bg-slate-950 hover:bg-slate-800 border-slate-800 text-slate-300"
              }`}
            >
              <span className="text-base">{body?.glyph || "🪐"}</span>
              <span>{body?.name_ru || item.placement.planet}</span>
              <span className={`text-[10px] px-1.5 py-0.5 rounded ${isSelected ? "bg-slate-950/20 text-slate-950" : "bg-slate-900 text-slate-400"}`}>
                {item.placement.house}д {body?.sign_glyph}
              </span>
            </button>
          );
        })}
      </div>

      {/* Selected Planet Comprehensive Analysis */}
      {currentInterp && (
        <div className="space-y-6 animate-in fade-in duration-300">
          {/* Core Placement Card */}
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 text-xl font-bold">
                  {chart.celestial_bodies.find((b) => b.id === currentInterp.placement.planet)?.glyph || "🪐"}
                </div>
                <div>
                  <h4 className="text-base font-bold text-white">
                    {chart.celestial_bodies.find((b) => b.id === currentInterp.placement.planet)?.name_ru || currentInterp.placement.planet}
                    <span className="text-slate-400 font-normal text-sm ml-2">
                      в {currentInterp.placement.sign} ({currentInterp.placement.house} дом)
                    </span>
                  </h4>
                  <p className="text-xs text-amber-400/90 font-medium mt-0.5">
                    Синтез: Что (Планета) → Как (Знак) → Где (Дом)
                  </p>
                </div>
              </div>
            </div>

            {/* 3-Layer Breakdown */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {/* WHAT */}
              <div className="bg-slate-900/70 border border-slate-800/80 rounded-lg p-3.5 space-y-2">
                <div className="flex items-center gap-2 text-amber-400 text-xs font-bold uppercase tracking-wider">
                  <Compass className="w-3.5 h-3.5" />
                  <span>1. Функция (WHAT)</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {currentInterp.planetMeaning?.mainMeaning || "Базовый принцип планеты"}
                </p>
                <div className="text-[11px] text-slate-400 italic">
                  Принцип: {currentInterp.planetMeaning?.basicPrinciple}
                </div>
              </div>

              {/* HOW */}
              <div className="bg-slate-900/70 border border-slate-800/80 rounded-lg p-3.5 space-y-2">
                <div className="flex items-center gap-2 text-cyan-400 text-xs font-bold uppercase tracking-wider">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>2. Стиль (HOW)</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {currentInterp.signMeaning?.mainMeaning || "Способ проявления знака"}
                </p>
                <div className="text-[11px] text-slate-400 italic">
                  Стихия: {currentInterp.signMeaning?.element} | Модальность: {currentInterp.signMeaning?.modality}
                </div>
              </div>

              {/* WHERE */}
              <div className="bg-slate-900/70 border border-slate-800/80 rounded-lg p-3.5 space-y-2">
                <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold uppercase tracking-wider">
                  <Home className="w-3.5 h-3.5" />
                  <span>3. Сфера (WHERE)</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {currentInterp.houseMeaning.classicalMeanings.slice(0, 4).join(", ") || "Сферы дома"}
                </p>
                <div className="text-[11px] text-slate-400 italic">
                  Дом {currentInterp.placement.house} в натальной карте
                </div>
              </div>
            </div>

            {/* Placement Data (Planet in Sign & Planet in House) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
              <div className="bg-slate-900/40 border border-slate-800/60 rounded-lg p-3 space-y-1">
                <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Планета в знаке</div>
                <p className="text-xs text-slate-200">
                  {currentInterp.placementMeaning.planetInSign || "Нет прямых данных"}
                </p>
                <div className="text-[10px] text-slate-500 font-mono">source: planet-in-sign</div>
              </div>

              <div className="bg-slate-900/40 border border-slate-800/60 rounded-lg p-3 space-y-1">
                <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Планета в доме</div>
                <p className="text-xs text-slate-200">
                  {currentInterp.placementMeaning.planetInHouse || "Нет прямых данных"}
                </p>
                <div className="text-[10px] text-slate-500 font-mono">source: planet-in-house</div>
              </div>
            </div>

            {/* Rulership & Aspects */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
              {/* Rulership */}
              <div className="bg-slate-900/50 border border-slate-800 rounded-lg p-3 space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-400">
                  <Home className="w-3.5 h-3.5" />
                  <span>Управитель дома</span>
                </div>
                <p className="text-xs text-slate-300">
                  {currentInterp.rulership?.description || "Связи управителя не обнаружены"}
                </p>
                <div className="text-[10px] text-slate-500 font-mono">source: rulership</div>
              </div>

              {/* Aspects */}
              <div className="bg-slate-900/50 border border-slate-800 rounded-lg p-3 space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-400">
                  <Layers className="w-3.5 h-3.5" />
                  <span>Аспекты ({currentInterp.aspects.length})</span>
                </div>
                {currentInterp.aspects.length > 0 ? (
                  <ul className="space-y-1 max-h-28 overflow-y-auto">
                    {currentInterp.aspects.map((asp, idx) => (
                      <li key={idx} className="text-xs text-slate-300 flex items-center justify-between gap-2 bg-slate-950/60 px-2 py-1 rounded">
                        <span>{asp.description}</span>
                        <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
                          asp.nature === "positive" ? "bg-emerald-500/10 text-emerald-400" :
                          asp.nature === "challenging" ? "bg-red-500/10 text-red-400" : "bg-slate-800 text-slate-300"
                        }`}>
                          {asp.nature}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-slate-400">Нет мажорных аспектов с другими телами</p>
                )}
                <div className="text-[10px] text-slate-500 font-mono">source: aspect</div>
              </div>
            </div>

            {/* Weighted Recurring Themes */}
            <div className="space-y-2 pt-2 border-t border-slate-800">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                  Повторяющиеся темы (Cross-Validation Weights)
                </span>
                <span className="text-[10px] text-slate-500">Система взвешивания на основе независимых слоев</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {currentInterp.weightedThemes.slice(0, 10).map((wt, idx) => (
                  <span
                    key={idx}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border ${
                      wt.weight >= 2
                        ? "bg-amber-500/10 border-amber-500/30 text-amber-300 font-semibold"
                        : "bg-slate-900 border-slate-800 text-slate-300"
                    }`}
                  >
                    <span>{wt.theme}</span>
                    <span className="text-[10px] bg-slate-950 px-1 py-0.2 rounded text-slate-400">
                      w:{wt.weight}
                    </span>
                  </span>
                ))}
              </div>
            </div>

            {/* Categorized Traits */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div className="bg-emerald-950/20 border border-emerald-500/30 rounded-lg p-3 space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-400">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Положительные проявления</span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {currentInterp.categories.positive.slice(0, 6).map((trait, idx) => (
                    <span key={idx} className="text-[11px] bg-emerald-500/10 text-emerald-300 px-2 py-0.5 rounded">
                      {trait}
                    </span>
                  ))}
                </div>
              </div>

              <div className="bg-red-950/20 border border-red-500/30 rounded-lg p-3 space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-red-400">
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>Напряжённые проявления</span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {currentInterp.categories.challenging.slice(0, 6).map((trait, idx) => (
                    <span key={idx} className="text-[11px] bg-red-500/10 text-red-300 px-2 py-0.5 rounded">
                      {trait}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Final Comprehensive Synthesis Narrative */}
            <div className="space-y-2 pt-3 border-t border-slate-800">
              <div className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <Info className="w-3.5 h-3.5 text-amber-400" />
                <span>Итоговый смысловой синтез</span>
              </div>
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 text-xs text-slate-200 leading-relaxed whitespace-pre-line font-serif">
                {currentInterp.synthesis}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
