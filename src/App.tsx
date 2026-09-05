import React, { useState, useEffect } from "react";
import { NatalChartResult, CelestialBody } from "./types";
import { Header } from "./components/Header";
import { InputForm } from "./components/InputForm";
import { NatalWheel } from "./components/NatalWheel";
import { PlanetsTable } from "./components/PlanetsTable";
import { HousesAndAnglesTable } from "./components/HousesAndAnglesTable";
import { AspectsTable } from "./components/AspectsTable";
import { SpeedsTable } from "./components/SpeedsTable";
import { TextReportView } from "./components/TextReportView";
import { AstroSummaryCard } from "./components/AstroSummaryCard";
import { PlanetInspector } from "./components/PlanetInspector";
import { ProgressionsView } from "./components/ProgressionsView";
import { DirectionsView } from "./components/DirectionsView";
import { TransitsView } from "./components/TransitsView";
import { NatalDataBlock } from "./components/NatalDataBlock";
import { HouseFormulasView } from "./components/HouseFormulasView";
import { BinhuTable } from "./components/BinhuTable";
import { WesternTropicalTable } from "./components/WesternTropicalTable";
import { UniversalInterpretationView } from "./components/UniversalInterpretationView";
import {
  Compass,
  Sparkles,
  Home,
  Layers,
  Activity,
  FileText,
  AlertTriangle,
  TrendingUp,
  Calculator,
  MoveRight,
  Orbit,
} from "lucide-react";

export default function App() {
  const [chartData, setChartData] = useState<NatalChartResult | null>(null);
  const [selectedBody, setSelectedBody] = useState<CelestialBody | null>(null);
  const [mainSection, setMainSection] = useState<
    "natal" | "progressions" | "directions" | "transits"
  >("natal");
  const [activeTab, setActiveTab] = useState<
    "wheel" | "planets" | "houses" | "aspects" | "speeds" | "report" | "house_formulas" | "interpretation"
  >("wheel");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const openForm = () => {
    setMainSection("natal");
    setShowForm(true);
  };

  // Handle calculation request
  const handleCalculate = async (params: any) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/calculate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(params),
      });

      if (!response.ok) {
        const errJson = await response.json();
        throw new Error(errJson.message || `Ошибка сервера (${response.status})`);
      }

      const data: NatalChartResult = await response.json();
      setChartData(data);
      setSelectedBody(null);
      setShowForm(false);
      localStorage.setItem("astro_last_chart", JSON.stringify(data));
    } catch (err: any) {
      console.error("Calculation failed:", err);
      setError(err.message || "Не удалось выполнить астрономический расчёт");
    } finally {
      setIsLoading(false);
    }
  };

  // Perform initial calculation or load from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem("astro_last_chart");
    if (saved) {
      try {
        const parsed: NatalChartResult = JSON.parse(saved);
        if (parsed && parsed.input_params) {
          setChartData(parsed);
          return;
        }
      } catch (e) {
        console.error("Failed to parse saved chart from localStorage:", e);
      }
    }
    handleCalculate({
      birth_date: "1990-05-15",
      birth_time: "14:30:00",
      latitude: 55.7558,
      longitude: 37.6173,
      city_name: "Москва",
      country_name: "Россия",
      timezone_str: "Europe/Moscow",
      house_system: "P",
      node_type: "true",
      lilith_type: "mean",
      fortune_sect: true,
      include_minor_aspects: true,
    });
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-amber-500/30 selection:text-white">
      {/* Header */}
      <Header
        isDayChart={chartData?.is_day_chart}
        ephemerisVersion={chartData?.ephemeris_info?.version}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Error Alert */}
        {error && (
          <div className="p-4 rounded-xl bg-red-950/80 border border-red-500/50 text-red-200 flex items-start gap-3 text-xs shadow-lg animate-in fade-in">
            <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
            <div className="flex-1">
              <strong className="font-bold block text-sm text-red-300">Ошибка расчёта</strong>
              <span>{error}</span>
            </div>
            <button
              onClick={() => setError(null)}
              className="text-red-400 hover:text-white text-xs font-semibold px-2 py-1 bg-red-900/50 rounded"
            >
              Закрыть
            </button>
          </div>
        )}

        {/* Top-Level Section Switcher */}
        <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-slate-900/90 border border-slate-800 rounded-xl w-full">
          <button
            onClick={() => setMainSection("natal")}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition ${
              mainSection === "natal"
                ? "bg-amber-500 text-slate-950 font-bold border border-amber-400 shadow-lg shadow-amber-500/20"
                : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
            }`}
          >
            <Compass className="w-4 h-4" />
            <span>Натальная карта</span>
          </button>

          <button
            onClick={() => setMainSection("progressions")}
            disabled={!chartData}
            title={!chartData ? "Сначала рассчитайте натальную карту" : undefined}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition ${
              mainSection === "progressions"
                ? "bg-amber-500 text-slate-950 font-bold border border-amber-400 shadow-lg shadow-amber-500/20"
                : "text-amber-400 hover:text-amber-300 hover:bg-amber-500/10 border border-amber-500/30"
            } ${!chartData ? "opacity-50 cursor-not-allowed" : ""}`}
          >
            <TrendingUp className="w-4 h-4" />
            <span>Вторичные прогрессии</span>
          </button>

          <button
            onClick={() => setMainSection("directions")}
            disabled={!chartData}
            title={!chartData ? "Сначала рассчитайте натальную карту" : undefined}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition ${
              mainSection === "directions"
                ? "bg-amber-500 text-slate-950 font-bold border border-amber-400 shadow-lg shadow-amber-500/20"
                : "text-amber-400 hover:text-amber-300 hover:bg-amber-500/10 border border-amber-500/30"
            } ${!chartData ? "opacity-50 cursor-not-allowed" : ""}`}
          >
            <MoveRight className="w-4 h-4" />
            <span>Дирекции</span>
          </button>

          <button
            onClick={() => setMainSection("transits")}
            disabled={!chartData}
            title={!chartData ? "Сначала рассчитайте натальную карту" : undefined}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition ${
              mainSection === "transits"
                ? "bg-amber-500 text-slate-950 font-bold border border-amber-400 shadow-lg shadow-amber-500/20"
                : "text-amber-400 hover:text-amber-300 hover:bg-amber-500/10 border border-amber-500/30"
            } ${!chartData ? "opacity-50 cursor-not-allowed" : ""}`}
          >
            <Orbit className="w-4 h-4" />
            <span>Транзиты</span>
          </button>
        </div>

        {/* Progressions Section */}
        {mainSection === "progressions" && chartData && (
          <ProgressionsView natalData={chartData} onOpenForm={openForm} />
        )}

        {/* Directions Section */}
        {mainSection === "directions" && chartData && (
          <DirectionsView natalData={chartData} onOpenForm={openForm} />
        )}

        {/* Transits Section */}
        {mainSection === "transits" && chartData && (
          <TransitsView natalData={chartData} onOpenForm={openForm} />
        )}

        {/* Natal Chart Section */}
        {mainSection === "natal" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Birth Input Form or Data Block */}
          <div className="lg:col-span-5 space-y-6">
            {showForm ? (
              <InputForm
                onCalculate={handleCalculate}
                isLoading={isLoading}
                initialParams={chartData?.input_params || null}
              />
            ) : (
              chartData && (
                <NatalDataBlock data={chartData} onOpenForm={openForm} />
              )
            )}
          </div>

          {/* Right Column: Chart Results, Visual Wheel & Tabular Data */}
          <div className="lg:col-span-7 space-y-6">
            {chartData && (
              <>
                {/* 1. Summary & Telemetry card - Removed as requested */}
                {/* <AstroSummaryCard data={chartData} /> */}

                {/* 2. Planet Inspector Detail (shown when planet is selected) */}
                {selectedBody && (
                  <PlanetInspector
                    body={selectedBody}
                    aspects={chartData.aspects}
                    onClose={() => setSelectedBody(null)}
                    onSelectBody={setSelectedBody}
                    allBodies={chartData.celestial_bodies}
                  />
                )}

                {/* 3. Navigation Tabs */}
                <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-900/90 border border-slate-800 rounded-xl">
                  <button
                    onClick={() => setActiveTab("wheel")}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition ${
                      activeTab === "wheel"
                        ? "bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm"
                        : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
                    }`}
                  >
                    <Compass className="w-4 h-4 text-amber-400" />
                    <span>Натальная карта</span>
                  </button>

                  <button
                    onClick={() => setActiveTab("planets")}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition ${
                      activeTab === "planets"
                        ? "bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm"
                        : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
                    }`}
                  >
                    <Sparkles className="w-4 h-4 text-amber-400" />
                    <span>Планеты ({chartData.celestial_bodies.length})</span>
                  </button>

                  <button
                    onClick={() => setActiveTab("houses")}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition ${
                      activeTab === "houses"
                        ? "bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm"
                        : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
                    }`}
                  >
                    <Home className="w-4 h-4 text-amber-400" />
                    <span>Дома и Углы</span>
                  </button>

                  <button
                    onClick={() => setActiveTab("aspects")}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition ${
                      activeTab === "aspects"
                        ? "bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm"
                        : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
                    }`}
                  >
                    <Layers className="w-4 h-4 text-amber-400" />
                    <span>Аспекты ({chartData.aspects.length})</span>
                  </button>

                  <button
                    onClick={() => setActiveTab("house_formulas")}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition ${
                      activeTab === "house_formulas"
                        ? "bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm"
                        : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
                    }`}
                  >
                    <Calculator className="w-4 h-4 text-amber-400" />
                    <span>Формулы</span>
                  </button>

                  <button
                    onClick={() => setActiveTab("interpretation")}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition ${
                      activeTab === "interpretation"
                        ? "bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm"
                        : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
                    }`}
                  >
                    <Sparkles className="w-4 h-4 text-amber-400" />
                    <span>Интерпретация</span>
                  </button>

                  <button
                    onClick={() => setActiveTab("speeds")}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition ${
                      activeTab === "speeds"
                        ? "bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm"
                        : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
                    }`}
                  >
                    <Activity className="w-4 h-4 text-amber-400" />
                    <span>Скорости</span>
                  </button>

                  <button
                    onClick={() => setActiveTab("report")}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition ${
                      activeTab === "report"
                        ? "bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm"
                        : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
                    }`}
                  >
                    <FileText className="w-4 h-4 text-amber-400" />
                    <span>Протокол</span>
                  </button>
                </div>

                {/* 4. Tab Content */}
                <div>
                  {activeTab === "wheel" && (
                    <NatalWheel
                      bodies={chartData.celestial_bodies}
                      houses={chartData.houses_data.houses}
                      angles={chartData.angles}
                      aspects={chartData.aspects}
                      houseSystemName={chartData.houses_data.house_system_name}
                      selectedBodyId={selectedBody?.id || null}
                      onSelectBody={setSelectedBody}
                    />
                  )}

                  {activeTab === "planets" && (
                    <PlanetsTable
                      bodies={chartData.celestial_bodies}
                      selectedBodyId={selectedBody?.id || null}
                      onSelectBody={setSelectedBody}
                    />
                  )}

                  {activeTab === "houses" && (
                    <HousesAndAnglesTable
                      houses={chartData.houses_data.houses}
                      angles={chartData.angles}
                      houseSystemName={chartData.houses_data.house_system_name}
                    />
                  )}

                  {activeTab === "aspects" && (
                    <AspectsTable
                      aspects={chartData.aspects}
                      bodies={chartData.celestial_bodies}
                      houses={chartData.houses_data.houses}
                      angles={chartData.angles}
                    />
                  )}

                  {activeTab === "speeds" && (
                    <SpeedsTable bodies={chartData.celestial_bodies} />
                  )}

                  {activeTab === "report" && (
                    <TextReportView reportRu={chartData.formatted_text_ru} />
                  )}

                  {activeTab === "house_formulas" && (
                    <div className="space-y-6">
                      {chartData.houses_data.house_system_code === 'K' ? (
                        <>
                          <HouseFormulasView chart={chartData} />
                          <BinhuTable chart={chartData} />
                        </>
                      ) : (
                        <WesternTropicalTable chart={chartData} />
                      )}
                    </div>
                  )}

                  {activeTab === "interpretation" && (
                    <UniversalInterpretationView chart={chartData} />
                  )}
                </div>
              </>
            )}

            {!chartData && !isLoading && (
              <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-12 text-center text-slate-400">
                <Compass className="w-12 h-12 mx-auto text-amber-500/50 mb-3 animate-pulse" />
                <p className="text-sm font-medium">Введите данные рождения для расчёта натальной карты</p>
              </div>
            )}
          </div>
        </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 py-4 text-center text-[11px] text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div>
            AstroCalc Core • Точные астрономические эфемериды Swiss Ephemeris (C-Core)
          </div>
          <div>
            Натальная карта, Вторичные прогрессии, Символические дирекции и Реальные транзиты
          </div>
        </div>
      </footer>
    </div>
  );
}
