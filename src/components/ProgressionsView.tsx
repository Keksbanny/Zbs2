import React, { useState, useEffect } from "react";
import { NatalChartResult, ProgressionsResult, ProgressionAspectData } from "../types";
import { TimeInput } from "./TimeInput";
import { CityLocationPicker, LocationData } from "./CityLocationPicker";
import { AspectsColumnsTable } from "./AspectsColumnsTable";
import {
  Calendar,
  Sparkles,
  Layers,
  Home,
  FileText,
  Copy,
  Check,
  Download,
  AlertCircle,
  TrendingUp,
  Compass,
} from "lucide-react";
import { NatalDataBlock } from "./NatalDataBlock";
import { TimeStepNavigator, PROGRESSION_STEP_OPTIONS } from "./TimeStepNavigator";

interface ProgressionsViewProps {
  natalData: NatalChartResult;
  onOpenForm: () => void;
}

export const ProgressionsView: React.FC<ProgressionsViewProps> = ({ natalData, onOpenForm }) => {
  // Target progression parameters
  const [targetDate, setTargetDate] = useState(() => {
    const today = new Date();
    return today.toISOString().slice(0, 10);
  });
  const [targetTime, setTargetTime] = useState("12:00:00");
  const [selectedStepId, setSelectedStepId] = useState("1y");

  const [location, setLocation] = useState<LocationData>({
    cityName: natalData.input_params.city_name || "Москва",
    countryName: natalData.input_params.country_name || "Россия",
    regionName: natalData.input_params.region_name || "",
    latitude: natalData.input_params.latitude,
    longitude: natalData.input_params.longitude,
    timezoneStr: natalData.input_params.timezone_str || "Europe/Moscow",
  });

  const [progData, setProgData] = useState<ProgressionsResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [subTab, setSubTab] = useState<"aspects" | "bodies" | "houses" | "report">("aspects");
  const [copied, setCopied] = useState(false);

  // Auto-calculate on initial tab load or when natal data changes
  const calculateProgressions = async (
    customTargetDate?: string,
    customTargetTime?: string,
    customLocation?: LocationData
  ) => {
    setIsLoading(true);
    setError(null);
    try {
      const loc = customLocation || location;
      const payload = {
        target_date: customTargetDate || targetDate,
        target_time: customTargetTime || targetTime,
        target_latitude: loc.latitude,
        target_longitude: loc.longitude,
        target_city: loc.cityName,
        target_country: loc.countryName,
        target_timezone: loc.timezoneStr,
        house_progression_method: "naibod",
        max_aspect_orb: 3.0,
        natal_chart: natalData,
      };

      const res = await fetch("/api/progressions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errJson = await res.json();
        throw new Error(errJson.message || `Ошибка сервера (${res.status})`);
      }

      const data: ProgressionsResult = await res.json();
      setProgData(data);
    } catch (err: any) {
      console.error("Progressions calculation failed:", err);
      setError(err.message || "Не удалось рассчитать вторичные прогрессии");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    calculateProgressions();
  }, [natalData.input_params.birth_date, natalData.input_params.birth_time]);

  // Stepper handler: automatically changes date & time and recalculates progressions
  const handleStepChange = (newDate: string, newTime: string) => {
    setTargetDate(newDate);
    setTargetTime(newTime);
    calculateProgressions(newDate, newTime);
  };

  const handleSetToday = () => {
    const today = new Date().toISOString().slice(0, 10);
    setTargetDate(today);
    calculateProgressions(today, targetTime);
  };

  const handleCopyReport = () => {
    if (!progData) return;
    navigator.clipboard.writeText(progData.formatted_text_ru);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadReport = () => {
    if (!progData) return;
    const blob = new Blob([progData.formatted_text_ru], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `progressions_${targetDate}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // ── Split aspects: classical planets → main table; additional points → "Другие аспекты" ──
  const mainPlanetIds = ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"];
  const aspects = progData?.aspects_prog_to_natal ?? [];
  const mainAspects = aspects.filter((a) => mainPlanetIds.includes(a.prog_body_id));
  const otherAspects = aspects.filter((a) => !mainPlanetIds.includes(a.prog_body_id));

  // Порядок планет
  const order: Record<string, number> = {
    "Sun": 1, "Moon": 2, "Mercury": 3, "Venus": 4, "Mars": 5,
    "Jupiter": 6, "Saturn": 7, "Uranus": 8, "Neptune": 9, "Pluto": 10
  };

  const sortedBodies = progData ? [...progData.celestial_bodies].sort((a, b) => {
    const orderA = order[a.id] || 99;
    const orderB = order[b.id] || 99;
    return orderA - orderB;
  }) : [];

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Natal Source Data Block with updated Calculation Context */}
      <NatalDataBlock
        data={natalData}
        onOpenForm={onOpenForm}
        calcContext={{
          typeLabel: "Вторичные прогрессии",
          targetDate: targetDate,
          targetTime: targetTime,
          cityName: location.cityName,
          regionName: location.regionName,
          countryName: location.countryName,
          timezoneStr: progData?.target_params.target_timezone || location.timezoneStr,
          utcOffsetFormatted: progData?.target_time_data.utc_offset_formatted,
          extraDetail: progData?.progression_telemetry
            ? `Возраст: ${progData.progression_telemetry.age_formatted} • Эфемеридный день: ${progData.progression_telemetry.equivalent_ephemeris_date} ${progData.progression_telemetry.equivalent_ephemeris_time}`
            : undefined,
        }}
      />

      {/* Control Panel */}
      <div className="bg-slate-900/90 backdrop-blur-md border border-slate-800 rounded-2xl p-5 shadow-xl">
        <div className="flex flex-wrap items-center justify-between pb-4 mb-4 border-b border-slate-800 gap-3">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-amber-400" />
              <span>Параметры вторичных прогрессий</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Символический ключ «День за Год» (1 эфемеридный день = 1 тропический год жизни)
            </p>
          </div>

          {/* Stepper Navigation: Period Selector + Arrows (replacing old age buttons) */}
          <TimeStepNavigator
            currentDate={targetDate}
            currentTime={targetTime}
            onStepChange={handleStepChange}
            onResetNow={handleSetToday}
            options={PROGRESSION_STEP_OPTIONS}
            selectedStepId={selectedStepId}
            onSelectStepId={setSelectedStepId}
            resetButtonLabel="Сегодня"
            isLoading={isLoading}
          />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            calculateProgressions();
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Target Date */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-amber-400" />
                <span>Целевая дата прогрессий</span>
              </label>
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                required
                className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-amber-500 transition font-mono"
              />
            </div>

            {/* Target Time */}
            <div>
              <TimeInput
                value={targetTime}
                onChange={setTargetTime}
                label="Время события (ЧЧ:ММ)"
                required={true}
              />
            </div>

            {/* City Location Picker with Dropdown and Manual Setup */}
            <div className="sm:col-span-2">
              <CityLocationPicker
                location={location}
                onChange={setLocation}
                label="Город прогрессий"
                placeholder="Поиск города мира..."
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="text-xs text-slate-400 flex items-center gap-2">
              <span className="text-slate-500">Натальный контекст:</span>
              <span className="text-slate-200 font-medium">
                {natalData.time_data.local_datetime_str} ({natalData.input_params.city_name || "Не указан"})
              </span>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold text-xs shadow-lg shadow-amber-500/20 transition flex items-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                  <span>Расчёт прогрессий...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5 fill-current" />
                  <span>Рассчитать вторичные прогрессии</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Error alert */}
      {error && (
        <div className="p-4 rounded-xl bg-red-950/80 border border-red-500/50 text-red-200 flex items-center gap-3 text-xs">
          <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Results Section */}
      {progData && (
        <>
          {/* Telemetry & Summary Banner */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800/80">
              <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                Возраст на дату
              </div>
              <div className="text-base font-bold text-amber-300 font-mono">
                {progData.progression_telemetry.age_formatted}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                {progData.progression_telemetry.elapsed_days.toFixed(1)} дней жизни
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800/80">
              <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                Эквивалент эфемерид UT
              </div>
              <div className="text-sm font-bold text-slate-100 font-mono">
                {progData.progression_telemetry.equivalent_ephemeris_date}
              </div>
              <div className="text-[11px] text-slate-400 mt-1 font-mono">
                {progData.progression_telemetry.equivalent_ephemeris_time}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800/80">
              <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                Юлианский день прогрессий
              </div>
              <div className="text-sm font-bold text-emerald-400 font-mono">
                {progData.progression_telemetry.jd_prog_ut.toFixed(6)}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                Натальный JD: {progData.progression_telemetry.jd_natal_ut.toFixed(4)}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800/80">
              <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                Солнечная дуга прямого восх.
              </div>
              <div className="text-sm font-bold text-indigo-300 font-mono">
                +{progData.progression_telemetry.solar_arc_ra_deg.toFixed(4)}°
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                Дуга долготы: +{progData.progression_telemetry.solar_arc_lon_deg.toFixed(4)}°
              </div>
            </div>
          </div>

          {/* Sub Navigation */}
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-900/90 border border-slate-800 rounded-xl">
            <button
              onClick={() => setSubTab("aspects")}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition ${
                subTab === "aspects"
                  ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
              }`}
            >
              <Layers className="w-4 h-4 text-amber-400" />
              <span>Аспекты P → N ({progData.aspects_prog_to_natal.length})</span>
            </button>

            <button
              onClick={() => setSubTab("bodies")}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition ${
                subTab === "bodies"
                  ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
              }`}
            >
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>Прогрессивные планеты ({progData.celestial_bodies.length})</span>
            </button>

            <button
              onClick={() => setSubTab("houses")}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition ${
                subTab === "houses"
                  ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
              }`}
            >
              <Home className="w-4 h-4 text-amber-400" />
              <span>Дома и Углы (P)</span>
            </button>

            <button
              onClick={() => setSubTab("report")}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition ${
                subTab === "report"
                  ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
              }`}
            >
              <FileText className="w-4 h-4 text-amber-400" />
              <span>Текстовый протокол</span>
            </button>
          </div>

          {/* 1. SubTab: Aspects Prog to Natal */}
          {subTab === "aspects" && (
            <>
              {/* ── Main table: classical planets → aspect → natal planet ── */}
              <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
                <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Layers className="w-4 h-4 text-amber-400" />
                    <span>Прогрессивные аспекты планет к натальной карте (P → N)</span>
                  </h3>
                  <span className="text-xs text-slate-400 font-mono">
                    Всего: {mainAspects.length}
                  </span>
                </div>

                {mainAspects.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-500">
                    В пределах заданного орбиса аспектов не найдено.
                  </div>
                ) : (
                  <AspectsColumnsTable aspects={mainAspects} />
                )}
              </div>

              {/* ── Other aspects: additional points ── */}
              {otherAspects.length > 0 && (
                <div className="border-2 border-pink-500/50 rounded-2xl overflow-hidden shadow-xl bg-slate-900/80">
                  <div className="px-5 py-3 bg-pink-500/10 border-b border-pink-500/30 flex items-center justify-between">
                    <h3 className="text-sm font-bold text-pink-300 flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-pink-400" />
                      <span>Другие аспекты</span>
                    </h3>
                    <span className="text-xs text-pink-300/70 font-mono">
                      Всего: {otherAspects.length}
                    </span>
                  </div>
                  <div className="p-5 space-y-3">
                    <p className="text-xs text-slate-400">
                      Аспекты дополнительных точек и объектов (узлы, Лилит, Хирон, углы).
                    </p>
                    <AspectsColumnsTable aspects={otherAspects} />
                  </div>
                </div>
              )}

              {/* ── Houses: natal vs progressed cusps ── */}
              <div className="border-2 border-pink-500/50 rounded-2xl overflow-hidden shadow-xl bg-slate-900/80">
                <div className="px-5 py-3 bg-pink-500/10 border-b border-pink-500/30 flex items-center justify-between">
                  <h3 className="text-sm font-bold text-pink-300 flex items-center gap-2">
                    <Home className="w-4 h-4 text-pink-400" />
                    <span>Дома</span>
                  </h3>
                </div>
                <div className="p-5">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-pink-500/30 text-slate-300">
                          <th className="py-2.5 px-3 font-semibold">Дом</th>
                          <th className="py-2.5 px-3 font-semibold">Натальный куспид</th>
                          <th className="py-2.5 px-3 font-semibold">Прогрессивный куспид</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/50">
                        {Array.from({ length: 12 }, (_, i) => i + 1).map((houseNum) => {
                          const natalHouse = natalData.houses_data.houses.find((h) => h.number === houseNum);
                          const progHouse = progData.houses_data.houses.find((h) => h.number === houseNum);
                          return (
                            <tr key={houseNum} className="hover:bg-slate-800/40 transition">
                              <td className="py-2.5 px-3 font-bold text-amber-400">{houseNum}</td>
                              <td className="py-2.5 px-3">
                                {natalHouse && (
                                  <span className="flex items-center gap-1.5">
                                    <span className="text-slate-400">{natalHouse.sign_glyph}</span>
                                    <span className="text-slate-200 font-medium">{natalHouse.sign_name_ru}</span>
                                    <span className="font-mono text-slate-300">{natalHouse.formatted_dms}</span>
                                  </span>
                                )}
                              </td>
                              <td className="py-2.5 px-3">
                                {progHouse && (
                                  <span className="flex items-center gap-1.5">
                                    <span className="text-slate-400">{progHouse.sign_glyph}</span>
                                    <span className="text-slate-200 font-medium">{progHouse.sign_name_ru}</span>
                                    <span className="font-mono text-amber-300">{progHouse.formatted_dms}</span>
                                  </span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* 2. SubTab: Bodies */}
          {subTab === "bodies" && (
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>Положения прогрессивных планет и точек</span>
                </h3>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400">
                      <th className="py-2.5 px-3 font-semibold">Тело</th>
                      <th className="py-2.5 px-3 font-semibold">Знак / Градус</th>
                      <th className="py-2.5 px-3 font-semibold">Дом (P)</th>
                      <th className="py-2.5 px-3 font-semibold">Дом (N)</th>
                      <th className="py-2.5 px-3 font-semibold">Скорость (в год)</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Движение</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/50">
                    {sortedBodies.map((b) => (
                      <tr key={b.id} className="hover:bg-slate-800/40 transition">
                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-2">
                            <span className="w-6 h-6 rounded bg-slate-800 border border-slate-700 text-amber-400 flex items-center justify-center font-bold text-xs">
                              {b.glyph}
                            </span>
                            <span className="font-semibold text-slate-200">{b.name_ru}</span>
                          </div>
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-1.5">
                            <span className="text-slate-400">{b.sign_glyph}</span>
                            <span className="text-slate-200">{b.sign_name_ru}</span>
                            <span className="font-mono text-amber-300 font-semibold">{b.formatted_dms}</span>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 font-semibold text-amber-400">
                          {b.prog_house} Дом
                        </td>
                        <td className="py-2.5 px-3 font-medium text-slate-400">
                          {b.natal_house} Дом
                        </td>
                        <td className="py-2.5 px-3 font-mono text-slate-300">
                          {b.speed_prog_year_formatted}
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                              b.is_retrograde
                                ? "bg-rose-500/10 text-rose-400 border border-rose-500/20"
                                : "bg-emerald-500/10 text-emerald-400"
                            }`}
                          >
                            {b.motion_status_ru}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 3. SubTab: Houses & Angles */}
          {subTab === "houses" && (
            <div className="space-y-6">
              {/* Angles */}
              <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
                <h3 className="text-sm font-bold text-white flex items-center gap-2 pb-2 border-b border-slate-800">
                  <Compass className="w-4 h-4 text-amber-400" />
                  <span>Прогрессивные кардинальные оси (Углы)</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {Object.entries(progData.angles).map(([k, ang]: [string, any]) => (
                    <div key={k} className="p-3 bg-slate-950/80 border border-slate-800 rounded-xl">
                      <div className="text-xs text-slate-400 font-semibold">{ang.name_ru}</div>
                      <div className="text-sm font-bold text-amber-300 mt-1 flex items-center gap-1.5">
                        <span>{ang.sign_glyph}</span>
                        <span>{ang.sign_name_ru}</span>
                        <span className="font-mono text-white">{ang.formatted_dms}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 12 Houses */}
              <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
                <h3 className="text-sm font-bold text-white flex items-center gap-2 pb-2 border-b border-slate-800">
                  <Home className="w-4 h-4 text-amber-400" />
                  <span>Куспиды 12 Прогрессивных Домов ({progData.houses_data.house_system_name})</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {progData.houses_data.houses.map((h) => (
                    <div key={h.number} className="p-3 bg-slate-950/80 border border-slate-800 rounded-xl">
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-bold text-amber-400">{h.number} Дом (P)</span>
                        <span className="text-[11px] text-slate-500 font-mono">{h.span_degrees.toFixed(1)}°</span>
                      </div>
                      <div className="text-xs text-slate-200 flex items-center gap-1.5">
                        <span>{h.sign_glyph}</span>
                        <span className="font-medium">{h.sign_name_ru}</span>
                        <span className="font-mono text-amber-300 font-semibold">{h.formatted_dms}</span>
                      </div>
                      {h.planets.length > 0 && (
                        <div className="mt-2 pt-1.5 border-t border-slate-800/80 flex items-center gap-1 flex-wrap">
                          {h.planets.map((p) => (
                            <span
                              key={p.id}
                              className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] text-amber-300 font-semibold flex items-center gap-1"
                            >
                              <span>{p.glyph}</span>
                              <span>{p.name_ru}</span>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 4. SubTab: Text Protocol */}
          {subTab === "report" && (
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <FileText className="w-4 h-4 text-amber-400" />
                    <span>Стандартизированный протокол вторичных прогрессий</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Формат данных для экспорта и последующего AI-анализа
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleCopyReport}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-200 text-xs font-medium transition"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-400">Скопировано!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-slate-400" />
                        <span>Копировать</span>
                      </>
                    )}
                  </button>

                  <button
                    onClick={handleDownloadReport}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-400 text-xs font-medium transition"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Скачать .txt</span>
                  </button>
                </div>
              </div>

              <pre className="w-full max-h-[500px] overflow-y-auto bg-slate-950 text-slate-300 p-4 rounded-xl border border-slate-800 font-mono text-xs leading-relaxed whitespace-pre-wrap">
                {progData.formatted_text_ru}
              </pre>
            </div>
          )}
        </>
      )}
    </div>
  );
};
