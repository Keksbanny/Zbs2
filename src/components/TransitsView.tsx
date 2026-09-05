import React, { useState, useEffect } from "react";
import { NatalChartResult, TransitsResult, AnglePoint } from "../types";
import { TimeInput } from "./TimeInput";
import { CityLocationPicker, LocationData } from "./CityLocationPicker";
import {
  Calendar,
  Clock,
  Sparkles,
  Layers,
  Home,
  FileText,
  Copy,
  Check,
  Download,
  AlertCircle,
  Orbit,
  RotateCw,
  Moon,
  Filter,
  Activity,
  Compass,
} from "lucide-react";
import { NatalDataBlock } from "./NatalDataBlock";
import { TimeStepNavigator, TRANSIT_STEP_OPTIONS } from "./TimeStepNavigator";

interface TransitsViewProps {
  natalData: NatalChartResult;
  onOpenForm: () => void;
}

export const TransitsView: React.FC<TransitsViewProps> = ({ natalData, onOpenForm }) => {
  // Target transit parameters
  const [targetDate, setTargetDate] = useState(() => {
    const today = new Date();
    return today.toISOString().slice(0, 10);
  });
  const [targetTime, setTargetTime] = useState(() => {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    return `${hh}:${mm}:00`;
  });
  const [selectedStepId, setSelectedStepId] = useState("1d");

  const [location, setLocation] = useState<LocationData>({
    cityName: natalData.input_params.city_name || "Москва",
    countryName: natalData.input_params.country_name || "Россия",
    regionName: natalData.input_params.region_name || "",
    latitude: natalData.input_params.latitude,
    longitude: natalData.input_params.longitude,
    timezoneStr: natalData.input_params.timezone_str || "Europe/Moscow",
  });

  const [transData, setTransData] = useState<TransitsResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [subTab, setSubTab] = useState<"aspects" | "bodies" | "houses" | "report">("aspects");
  const [aspectFilter, setAspectFilter] = useState<"all" | "harmonious" | "dynamic" | "exact">("all");
  const [copied, setCopied] = useState(false);

  // Auto-calculate on initial tab load or when natal data changes
  const calculateTransits = async (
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
        max_aspect_orb: 3.0,
        natal_chart: natalData,
      };

      const res = await fetch("/api/transits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errJson = await res.json();
        throw new Error(errJson.message || `Ошибка сервера (${res.status})`);
      }

      const data: TransitsResult = await res.json();
      setTransData(data);
    } catch (err: any) {
      console.error("Transits calculation failed:", err);
      setError(err.message || "Не удалось рассчитать транзиты");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    calculateTransits();
  }, [natalData.input_params.birth_date, natalData.input_params.birth_time]);

  // Stepper handler: automatically changes date & time and recalculates transits
  const handleStepChange = (newDate: string, newTime: string) => {
    setTargetDate(newDate);
    setTargetTime(newTime);
    calculateTransits(newDate, newTime);
  };

  const handleSetNow = () => {
    const now = new Date();
    const today = now.toISOString().slice(0, 10);
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    const timeStr = `${hh}:${mm}:00`;
    setTargetDate(today);
    setTargetTime(timeStr);
    calculateTransits(today, timeStr);
  };

  const handleCopyReport = () => {
    if (!transData) return;
    navigator.clipboard.writeText(transData.formatted_text_ru);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadReport = () => {
    if (!transData) return;
    const blob = new Blob([transData.formatted_text_ru], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `transits_${targetDate}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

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

  const filteredAspects = (transData?.aspects_transit_to_natal || [])
    .filter((asp) => {
      if (aspectFilter === "harmonious") return asp.nature === "harmonious";
      if (aspectFilter === "dynamic") return asp.nature === "dynamic";
      if (aspectFilter === "exact") return asp.tightness_pct >= 80;
      return true;
    })
    .sort((a, b) => {
      const orderA = order[a.prog_body_id] || 99;
      const orderB = order[b.prog_body_id] || 99;
      return orderA - orderB;
    });

  return (
    <div className="space-y-6">
      {/* Readonly Natal summary banner with updated Calculation Context */}
      <NatalDataBlock
        natalData={natalData}
        onOpenForm={onOpenForm}
        calcContext={{
          typeLabel: "Транзиты",
          targetDate: targetDate,
          targetTime: targetTime,
          cityName: location.cityName,
          regionName: location.regionName,
          countryName: location.countryName,
          timezoneStr: transData?.target_params.target_timezone || location.timezoneStr,
          utcOffsetFormatted: transData?.target_time_data.utc_offset_formatted,
          extraDetail: transData?.transit_telemetry
            ? `Фаза Луны: ${transData.transit_telemetry.moon_phase_ru} • Ретроградных планет: ${transData.transit_telemetry.retrograde_count}`
            : undefined,
        }}
      />

      {/* Transit Target Input Form Card */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400">
              <Orbit className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                <span>Транзиты (Transits)</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono">
                  Swiss Ephemeris Real-time
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                Реальное текущее движение планет по небу относительно натальной карты
              </p>
            </div>
          </div>

          {/* Stepper Navigation: Period Selector (with minutes/hours/days/etc) + Arrows */}
          <TimeStepNavigator
            currentDate={targetDate}
            currentTime={targetTime}
            onStepChange={handleStepChange}
            onResetNow={handleSetNow}
            options={TRANSIT_STEP_OPTIONS}
            selectedStepId={selectedStepId}
            onSelectStepId={setSelectedStepId}
            resetButtonLabel="Сейчас"
            isLoading={isLoading}
          />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            calculateTransits();
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Target Date */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-amber-400" />
                <span>Дата транзита</span>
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
                label="Точное время (ЧЧ:ММ)"
                required={true}
              />
            </div>

            {/* City Location Picker with Dropdown and Manual Setup */}
            <div className="sm:col-span-2">
              <CityLocationPicker
                location={location}
                onChange={setLocation}
                label="Город транзита"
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
                  <span>Расчёт транзитов...</span>
                </>
              ) : (
                <>
                  <Orbit className="w-3.5 h-3.5" />
                  <span>Рассчитать транзиты</span>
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
      {transData && (
        <>
          {/* Telemetry & Summary Banner */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800/80">
              <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <Moon className="w-3.5 h-3.5 text-amber-300" />
                <span>Фаза Луны</span>
              </div>
              <div className="text-sm font-bold text-amber-300 truncate">
                {transData.transit_telemetry.moon_phase_ru}
              </div>
              <div className="text-[11px] text-slate-500 mt-1 font-mono">
                Элонгация: {transData.transit_telemetry.moon_sun_elongation_deg.toFixed(1)}°
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800/80">
              <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-rose-400" />
                <span>Ретроградность</span>
              </div>
              <div className="text-base font-bold text-slate-100 font-mono">
                {transData.transit_telemetry.retrograde_count} планет [℞]
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                Обратное движение
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800/80">
              <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                Юлианский день (UT)
              </div>
              <div className="text-sm font-bold text-emerald-400 font-mono">
                {transData.transit_telemetry.jd_target_ut.toFixed(6)}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                Swiss Ephemeris precision
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800/80">
              <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                Транзитные аспекты T → N
              </div>
              <div className="text-base font-bold text-indigo-300 font-mono">
                {transData.aspects_transit_to_natal.length}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                Орбис: стандартный (до 3°)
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
              <span>Транзитные аспекты T → N ({transData.aspects_transit_to_natal.length})</span>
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
              <span>Транзитные планеты ({transData.celestial_bodies.length})</span>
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
              <span>Дома и Углы (T)</span>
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

          {/* 1. SubTab: Aspects Transit to Natal */}
          {subTab === "aspects" && (
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
                <div>
                  <h4 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                    <span>Транзитные аспекты к натальной карте (T → N)</span>
                    <span className="text-xs text-amber-400 font-mono">
                      [{filteredAspects.length} из {transData.aspects_transit_to_natal.length}]
                    </span>
                  </h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Влияние реального движения планет на чувствительные точки натальной карты
                  </p>
                </div>

                {/* Filter buttons */}
                <div className="flex items-center gap-1.5">
                  <Filter className="w-3.5 h-3.5 text-slate-500 mr-1" />
                  <button
                    onClick={() => setAspectFilter("all")}
                    className={`px-2.5 py-1 rounded-lg text-xs transition ${
                      aspectFilter === "all"
                        ? "bg-amber-500/20 text-amber-300 border border-amber-500/40 font-semibold"
                        : "text-slate-400 hover:bg-slate-800"
                    }`}
                  >
                    Все
                  </button>
                  <button
                    onClick={() => setAspectFilter("harmonious")}
                    className={`px-2.5 py-1 rounded-lg text-xs transition ${
                      aspectFilter === "harmonious"
                        ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 font-semibold"
                        : "text-slate-400 hover:bg-slate-800"
                    }`}
                  >
                    Гармоничные
                  </button>
                  <button
                    onClick={() => setAspectFilter("dynamic")}
                    className={`px-2.5 py-1 rounded-lg text-xs transition ${
                      aspectFilter === "dynamic"
                        ? "bg-rose-500/20 text-rose-300 border border-rose-500/40 font-semibold"
                        : "text-slate-400 hover:bg-slate-800"
                    }`}
                  >
                    Напряжённые
                  </button>
                  <button
                    onClick={() => setAspectFilter("exact")}
                    className={`px-2.5 py-1 rounded-lg text-xs transition ${
                      aspectFilter === "exact"
                        ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-semibold"
                        : "text-slate-400 hover:bg-slate-800"
                    }`}
                  >
                    Точные (&gt;80%)
                  </button>
                </div>
              </div>

              {filteredAspects.length === 0 ? (
                <div className="p-8 text-center text-slate-500 text-xs">
                  Нет транзитных аспектов, удовлетворяющих заданным критериям
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {filteredAspects.map((asp, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 hover:border-slate-700 transition space-y-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-base font-bold font-mono" style={{ color: getBodyColor(asp.prog_body_id) }}>
                            {asp.prog_body_glyph}
                          </span>
                          <span className="text-xs font-semibold" style={{ color: getBodyColor(asp.prog_body_id) }}>
                            {asp.prog_body_name_ru}
                          </span>
                          <span
                            className="text-sm font-bold px-1.5 py-0.5 rounded"
                            style={{ color: asp.color, backgroundColor: `${asp.color}15` }}
                          >
                            {asp.aspect_glyph}
                          </span>
                          <span className="text-xs font-semibold" style={{ color: getBodyColor(asp.natal_body_id) }}>
                            {asp.natal_body_name_ru}
                          </span>
                          <span className="text-base font-bold font-mono" style={{ color: getBodyColor(asp.natal_body_id) }}>
                            {asp.natal_body_glyph}
                          </span>
                        </div>

                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                            asp.status === "Exact"
                              ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                              : asp.status === "Applying"
                              ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                              : "bg-slate-800 text-slate-400"
                          }`}
                        >
                          {asp.status_ru}
                        </span>
                      </div>

                      <p className="text-xs text-slate-300 leading-relaxed font-sans">
                        {asp.formatted_text_ru}
                      </p>

                      <div className="flex items-center justify-between pt-1 text-[11px] text-slate-400 border-t border-slate-800/60 font-mono">
                        <div>
                          <span>Орбис: </span>
                          <span className="text-slate-200 font-semibold">{asp.orb_short}</span>
                          <span className="text-slate-500 ml-1.5">
                            (точность: {asp.tightness_pct}%)
                          </span>
                        </div>
                        <div className="text-slate-400">
                          {asp.nature === "harmonious" ? (
                            <span className="text-cyan-400 font-medium">Гармоничный</span>
                          ) : asp.nature === "dynamic" ? (
                            <span className="text-rose-400 font-medium">Динамический</span>
                          ) : (
                            <span className="text-amber-400 font-medium">Нейтральный</span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 2. SubTab: Transit Bodies */}
          {subTab === "bodies" && (
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl overflow-hidden">
              <h4 className="text-sm font-bold text-slate-100 mb-3 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span>Текущие астрономические координаты и скорость планет</span>
              </h4>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-wider text-[10px]">
                      <th className="py-2.5 px-3">Планета / Точка</th>
                      <th className="py-2.5 px-3" colSpan={3}>Натальное положение</th>
                      <th className="py-2.5 px-3" colSpan={5}>Транзитное положение</th>
                    </tr>
                    <tr className="border-b border-slate-800 text-slate-500 uppercase tracking-wider text-[10px]">
                      <th className="py-2 px-3">Планета</th>
                      <th className="py-2 px-3">Знак</th>
                      <th className="py-2 px-3">Градус</th>
                      <th className="py-2 px-3">Дом (N)</th>
                      <th className="py-2 px-3">Знак</th>
                      <th className="py-2 px-3">Градус</th>
                      <th className="py-2 px-3">Дом (T)</th>
                      <th className="py-2 px-3">Скорость</th>
                      <th className="py-2 px-3">Статус</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-mono">
                    {[...transData.celestial_bodies]
                      .sort((a, b) => (order[a.id] || 99) - (order[b.id] || 99))
                      .map((b) => (
                      <tr key={b.id} className="hover:bg-slate-800/30 transition">
                        <td className="py-2.5 px-3 font-sans font-medium flex items-center gap-2" style={{ color: getBodyColor(b.id) }}>
                          <span className="text-base">{b.glyph}</span>
                          <span>{b.name_ru}</span>
                        </td>
                        {/* Natal sign */}
                        <td className="py-2.5 px-3 text-slate-300 font-sans">
                          <span className="mr-1.5 text-emerald-400">{b.natal_sign_glyph}</span>
                          <span>{b.natal_sign_name_ru}</span>
                        </td>
                        {/* Natal degree */}
                        <td className="py-2.5 px-3 text-emerald-300 font-bold font-mono">
                          {b.natal_formatted_dms}
                        </td>
                        {/* Natal house */}
                        <td className="py-2.5 px-3 text-emerald-400 font-bold">
                          {b.natal_house} Дом
                        </td>
                        {/* Transit sign */}
                        <td className="py-2.5 px-3 text-slate-300 font-sans">
                          <span className="mr-1.5 text-amber-400">{b.sign_glyph}</span>
                          <span>{b.sign_name_ru}</span>
                        </td>
                        {/* Transit degree */}
                        <td className="py-2.5 px-3 text-amber-300 font-bold font-mono">
                          {b.formatted_dms}
                        </td>
                        {/* Transit house */}
                        <td className="py-2.5 px-3 text-indigo-300 font-bold">
                          {b.house} Дом
                        </td>
                        {/* Transit speed */}
                        <td className="py-2.5 px-3 text-slate-300">{b.speed_formatted}</td>
                        {/* Transit motion status */}
                        <td className="py-2.5 px-3 font-sans">
                          {b.is_retrograde ? (
                            <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30 text-[10px] font-semibold">
                              Ретроградная [℞]
                            </span>
                          ) : b.is_stationary ? (
                            <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-semibold">
                              Стационарная [S]
                            </span>
                          ) : (
                            <span className="text-slate-400 text-[11px]">
                              {b.motion_status_ru}
                            </span>
                          )}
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
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-6">
              {/* Angles */}
              <div>
                <h4 className="text-sm font-bold text-slate-100 mb-3 flex items-center gap-2">
                  <Compass className="w-4 h-4 text-amber-400" />
                  <span>Транзитные угловые оси для локации (Angles T)</span>
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono">
                  {(Object.values(transData.angles) as AnglePoint[]).map((ang) => (
                    <div
                      key={ang.id}
                      className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800/80 space-y-1"
                    >
                      <div className="text-xs font-bold text-amber-400 font-sans flex items-center justify-between">
                        <span>{ang.name_ru}</span>
                        <span className="text-slate-500 font-mono">{ang.id}</span>
                      </div>
                      <div className="text-sm font-bold text-slate-100">
                        {ang.sign_glyph} {ang.sign_name_ru} {ang.formatted_dms}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Houses */}
              <div>
                <h4 className="text-sm font-bold text-slate-100 mb-3 flex items-center gap-2">
                  <Home className="w-4 h-4 text-amber-400" />
                  <span>Транзитные куспиды домов (Cusps 1-12 T)</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {transData.houses_data.houses.map((h) => (
                    <div
                      key={h.number}
                      className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-amber-300">
                          {h.number} Дом (T)
                        </span>
                        <span className="text-xs font-mono text-slate-300 font-medium">
                          {h.sign_glyph} {h.sign_name_ru} {h.formatted_dms}
                        </span>
                      </div>
                      {h.planets && h.planets.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-800/50">
                          {h.planets.map((p) => (
                            <span
                              key={p.id}
                              className="text-[11px] px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-200 flex items-center gap-1"
                            >
                              <span className="text-amber-400">{p.glyph}</span>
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

          {/* 4. SubTab: Formatted Report */}
          {subTab === "report" && (
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-amber-400" />
                  <span className="text-sm font-bold text-slate-100">
                    Астрономический текстовый протокол транзитов
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleCopyReport}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700 flex items-center gap-1.5 transition"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? "Скопировано" : "Копировать"}</span>
                  </button>
                  <button
                    onClick={handleDownloadReport}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700 flex items-center gap-1.5 transition"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Скачать</span>
                  </button>
                </div>
              </div>

              <textarea
                readOnly
                value={transData.formatted_text_ru}
                rows={18}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-4 font-mono text-xs text-slate-300 focus:outline-none leading-relaxed"
              />
            </div>
          )}
        </>
      )}
    </div>
  );
};
