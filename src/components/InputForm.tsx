import React, { useState, useEffect } from "react";
import { CityOption, InputParams } from "../types";
import { WORLD_CITIES } from "../data/cities";
import { TimeInput } from "./TimeInput";
import {
  Calendar,
  MapPin,
  Compass,
  SlidersHorizontal,
  ChevronDown,
  Globe2,
  Sparkles,
  Search,
  Clock,
} from "lucide-react";

interface InputFormProps {
  onCalculate: (params: any) => void;
  isLoading: boolean;
  initialParams?: InputParams | null;
}

const HOUSE_SYSTEMS_LIST = [
  { code: "P", name: "Плацидус (Placidus)", desc: "Стандарт современной западной астрологии" },
  { code: "K", name: "Кох (Koch)", desc: "Пропорциональная система домов" },
  { code: "W", name: "Равнодомная от знака (Whole Sign)", desc: "Эллинистическая традиция (1 знак = 1 дом)" },
  { code: "E", name: "Равнодомная от ASC (Equal)", desc: "Каждый дом ровно 30° от градуса ASC" },
  { code: "R", name: "Региомонтанус (Regiomontanus)", desc: "Классическая хорарная система" },
  { code: "C", name: "Кампанус (Campanus)", desc: "Деление первого вертикала" },
  { code: "O", name: "Порфирий (Porphyry)", desc: "Равномерное деление квадрантов" },
  { code: "T", name: "Топоцентрическая (Topocentric)", desc: "Полич-Пейдж" },
  { code: "M", name: "Моринус (Morinus)", desc: "Экваториальная система" },
];

// Standard UTC/GMT offsets from -12 to +14 (half-hour steps), filtered to usual civil offsets
const UTC_OFFSETS: { value: string; label: string }[] = [
  "-12:00", "-11:00", "-10:00", "-09:30", "-09:00", "-08:00", "-07:00", "-06:00",
  "-05:00", "-04:30", "-04:00", "-03:30", "-03:00", "-02:00", "-01:00", "+00:00",
  "+01:00", "+02:00", "+03:00", "+03:30", "+04:00", "+04:30", "+05:00", "+05:30",
  "+05:45", "+06:00", "+06:30", "+07:00", "+08:00", "+08:45", "+09:00", "+09:30",
  "+10:00", "+10:30", "+11:00", "+12:00", "+12:45", "+13:00", "+14:00",
].map((o) => ({
  value: o === "+00:00" ? "±00:00" : o,
  label: `UTC/GMT ${o === "+00:00" ? "±00:00" : o}`,
}));

function formatOffsetCode(display: string): string {
  if (display === "±00:00") return "+00:00";
  return display;
}

function parseOffsetToHours(offsetStr: string): number {
  const code = formatOffsetCode(offsetStr);
  const m = code.match(/([+-])(\d{1,2}):?(\d{2})?/);
  if (!m) return 0;
  const sign = m[1] === "-" ? -1 : 1;
  const hrs = parseFloat(m[2]);
  const mins = m[3] ? parseFloat(m[3]) / 60 : 0;
  return sign * (hrs + mins);
}

// Detect fixed UTC offset strings like "+03:00", "-05:00", "UTC+04:00"
const FIXED_OFFSET_RE = /^([+-])?(\d{1,2}):(\d{2})$|^UTC(?:GMT)?\s*([+-])(\d{1,2}):(\d{2})$/i;

function isFixedOffset(tz: string): boolean {
  return FIXED_OFFSET_RE.test(tz.trim());
}

function offsetToManualValue(tz: string): string {
  const t = tz.trim();
  const m = t.match(/([+-])(\d{1,2}):(\d{2})/);
  if (!m) return "+00:00";
  const sign = m[1];
  const h = m[2].padStart(2, "0");
  const min = m[3];
  return `${sign}${h}:${min}`;
}

// Format decimal degrees into astronomical DMS for display
function formatCoordDMS(deg: number, isLat: boolean): string {
  if (Number.isNaN(deg)) return "";
  const hemi =
    isLat
      ? (deg >= 0 ? "с. ш." : "ю. ш.")
      : (deg >= 0 ? "в. д." : "з. д.");
  const abs = Math.abs(deg);
  const d = Math.floor(abs);
  const mFull = (abs - d) * 60;
  const m = Math.floor(mFull);
  const s = Math.round((mFull - m) * 60);
  return `${d}°${String(m).padStart(2, "0")}′${String(s).padStart(2, "0")}″ ${hemi}`;
}

export const InputForm: React.FC<InputFormProps> = ({ onCalculate, isLoading, initialParams }) => {
  // Form states
  const [birthDate, setBirthDate] = useState(initialParams?.birth_date || "1990-05-15");
  const [birthTime, setBirthTime] = useState(initialParams?.birth_time || "14:30:00");
  const [cityName, setCityName] = useState(initialParams?.city_name || "Москва");
  const [countryName, setCountryName] = useState(initialParams?.country_name || "Россия");
  const [regionName, setRegionName] = useState(initialParams?.region_name || "");
  const [latitude, setLatitude] = useState(initialParams?.latitude ? initialParams.latitude.toString() : "55.7558");
  const [longitude, setLongitude] = useState(initialParams?.longitude ? initialParams.longitude.toString() : "37.6173");
  const [timezoneStr, setTimezoneStr] = useState(initialParams?.timezone_str || "Europe/Moscow");
  const [houseSystem, setHouseSystem] = useState(initialParams?.house_system || "P");

  // Advanced calculation parameters
  const [nodeType, setNodeType] = useState<"true" | "mean">((initialParams?.node_type as any) || "true");
  const [lilithType, setLilithType] = useState<"mean" | "true">((initialParams?.lilith_type as any) || "mean");
  const [fortuneSect, setFortuneSect] = useState(initialParams?.fortune_sect !== undefined ? initialParams.fortune_sect : true);
  const [includeMinorAspects, setIncludeMinorAspects] = useState(initialParams?.include_minor_aspects !== undefined ? initialParams.include_minor_aspects : true);

  // "Настроить" toggle reveals technical parameters
  const [showSetup, setShowSetup] = useState(false);

  // Dynamic historical timezone resolution states
  const [resolvedOffset, setResolvedOffset] = useState<string>("+03:00");
  const [resolvedTzName, setResolvedTzName] = useState<string>("Europe/Moscow");
  const [isDst, setIsDst] = useState<boolean>(false);
  const [isResolvingTz, setIsResolvingTz] = useState<boolean>(false);
  const [hasUserCustomOffset, setHasUserCustomOffset] = useState<boolean>(false);

  // Timezone mode: "auto" (auto-detected for city+date, handles DST) or "manual" (fixed UTC offset)
  const [tzMode, setTzMode] = useState<"auto" | "manual">("auto");
  const [manualOffset, setManualOffset] = useState<string>("+03:00");

  // City autocomplete search
  const [citySearch, setCitySearch] = useState(initialParams?.city_name ? `${initialParams.city_name}, ${initialParams.country_name}` : "Москва, Россия");
  const [citySuggestions, setCitySuggestions] = useState<CityOption[]>([]);
  const [isCityDropdownOpen, setIsCityDropdownOpen] = useState(false);
  const [loadingCitySuggestions, setLoadingCitySuggestions] = useState(false);

  // Resolve historical timezone from backend whenever date, time, timezone, or coords change
  useEffect(() => {
    let isMounted = true;
    const timer = setTimeout(async () => {
      try {
        setIsResolvingTz(true);
        const res = await fetch("/api/resolve-timezone", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            date: birthDate || "2000-01-01",
            time: birthTime || "12:00:00",
            timezone_str: isFixedOffset(timezoneStr) ? "" : timezoneStr,
            lat: parseFloat(latitude) || 55.7558,
            lon: parseFloat(longitude) || 37.6173,
          }),
        });

        if (res.ok && isMounted) {
          const data = await res.json();
          const autoOffset = data.utc_offset_formatted || "+03:00";
          const autoTz = data.timezone_name || timezoneStr || "Europe/Moscow";
          setResolvedOffset(autoOffset);
          setResolvedTzName(autoTz);
          setIsDst(Boolean(data.is_dst));

          // If in auto mode or user hasn't explicitly set a custom override, keep manualOffset pre-filled with the auto offset
          if (!hasUserCustomOffset) {
            setManualOffset(autoOffset);
          }
        }
      } catch (err) {
        console.error("Failed to resolve historical timezone:", err);
      } finally {
        if (isMounted) setIsResolvingTz(false);
      }
    }, 120);

    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [birthDate, birthTime, timezoneStr, latitude, longitude, hasUserCustomOffset]);

  // Sync if initialParams update
  useEffect(() => {
    if (initialParams) {
      setBirthDate(initialParams.birth_date);
      setBirthTime(initialParams.birth_time);
      setCityName(initialParams.city_name);
      setCountryName(initialParams.country_name);
      setRegionName(initialParams.region_name || "");
      setLatitude(initialParams.latitude.toString());
      setLongitude(initialParams.longitude.toString());
      setTimezoneStr(initialParams.timezone_str);
      setHouseSystem(initialParams.house_system);
      if (isFixedOffset(initialParams.timezone_str)) {
        setTzMode("manual");
        setHasUserCustomOffset(true);
        setManualOffset(offsetToManualValue(initialParams.timezone_str));
      } else {
        setTzMode("auto");
        setHasUserCustomOffset(false);
      }
      const cityLabel = [initialParams.city_name, initialParams.region_name, initialParams.country_name]
        .filter((s) => s && s.trim() && s !== "—")
        .join(", ");
      setCitySearch(cityLabel || "Москва, Россия");
    }
  }, [initialParams]);

  // Search filter for cities
  const fetchCitySuggestions = async (query: string) => {
    if (!query.trim()) return;
    setLoadingCitySuggestions(true);
    try {
      const res = await fetch(`/api/cities?q=${encodeURIComponent(query)}`);
      if (res.ok) {
        const data: any[] = await res.json();
        setCitySuggestions(data.slice(0, 25));
      }
    } catch (err) {
      console.error("Fetch city suggestions error:", err);
    } finally {
      setLoadingCitySuggestions(false);
    }
  };

  const handleCitySearchChange = (val: string) => {
    setCitySearch(val);
    if (!val.trim()) {
      setCitySuggestions(WORLD_CITIES.slice(0, 15));
      setIsCityDropdownOpen(true);
      return;
    }
    fetchCitySuggestions(val);
    setIsCityDropdownOpen(true);
  };

  const handleSelectCity = (c: CityOption) => {
    setCityName(c.name);
    setCountryName(c.country);
    setRegionName(c.region || "");
    setCitySearch(`${c.name}, ${c.region ? c.region + ", " : ""}${c.country}`);
    setLatitude(c.lat.toString());
    setLongitude(c.lon.toString());
    setTimezoneStr(c.tz);
    setTzMode("auto");
    setHasUserCustomOffset(false);
    setIsCityDropdownOpen(false);
  };

  // Submit calculation
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalTz = tzMode === "manual" ? formatOffsetCode(manualOffset) : (resolvedTzName || timezoneStr);
    const manualUtcOffsetHours = tzMode === "manual" ? parseOffsetToHours(manualOffset) : undefined;
    onCalculate({
      birth_date: birthDate,
      birth_time: birthTime,
      latitude: parseFloat(latitude) || 55.7558,
      longitude: parseFloat(longitude) || 37.6173,
      city_name: cityName,
      country_name: countryName,
      region_name: regionName,
      timezone_str: finalTz,
      utc_offset: manualUtcOffsetHours,
      house_system: houseSystem,
      node_type: nodeType,
      lilith_type: lilithType,
      fortune_sect: fortuneSect,
      include_minor_aspects: includeMinorAspects,
    });
  };

  // Preset sample charts
  const handleLoadPreset = (preset: "moscow" | "london" | "spb" | "now") => {
    setHasUserCustomOffset(false);
    setTzMode("auto");
    if (preset === "moscow") {
      setBirthDate("1990-05-15");
      setBirthTime("14:30:00");
      handleSelectCity(WORLD_CITIES[0]);
    } else if (preset === "london") {
      setBirthDate("2000-01-01");
      setBirthTime("12:00:00");
      const london = WORLD_CITIES.find((c) => c.name_en === "London" || c.name === "Лондон");
      if (london) handleSelectCity(london);
    } else if (preset === "spb") {
      setBirthDate("1985-06-22");
      setBirthTime("08:15:00");
      const spb = WORLD_CITIES.find((c) => c.name_en === "Saint Petersburg" || c.name === "Санкт-Петербург");
      if (spb) handleSelectCity(spb);
    } else if (preset === "now") {
      const now = new Date();
      setBirthDate(now.toISOString().slice(0, 10));
      setBirthTime(now.toTimeString().slice(0, 8));
    }
  };

  const selected = WORLD_CITIES.find((c) => c.name === cityName && c.country === countryName && (c.region || "") === regionName);

  return (
    <div className="bg-slate-900/90 backdrop-blur-md border border-slate-800 rounded-2xl p-5 shadow-xl">
      <div className="flex items-center justify-between pb-4 mb-5 border-b border-slate-800">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Compass className="w-5 h-5 text-amber-400" />
            <span>Данные рождения</span>
          </h2>
        </div>

        {/* Quick Presets */}
        <div className="hidden sm:flex items-center gap-1.5 text-xs">
          <span className="text-slate-500 mr-1">Примеры:</span>
          <button
            type="button"
            onClick={() => handleLoadPreset("moscow")}
            className="px-2 py-1 rounded bg-slate-950 border border-slate-800 text-slate-300 hover:text-amber-400 hover:border-amber-500/30 transition text-[11px]"
          >
            Москва 1990
          </button>
          <button
            type="button"
            onClick={() => handleLoadPreset("london")}
            className="px-2 py-1 rounded bg-slate-950 border border-slate-800 text-slate-300 hover:text-amber-400 hover:border-amber-500/30 transition text-[11px]"
          >
            Лондон 2000
          </button>
          <button
            type="button"
            onClick={() => handleLoadPreset("spb")}
            className="px-2 py-1 rounded bg-slate-950 border border-slate-800 text-slate-300 hover:text-amber-400 hover:border-amber-500/30 transition text-[11px]"
          >
            СПб 1985
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Only 3 main fields: Date, Time, City */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-amber-400" />
              <span>Дата рождения</span>
            </label>
            <input
              type="date"
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
              required
              className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-amber-500 transition font-mono"
            />
          </div>

          <div>
            <TimeInput
              value={birthTime}
              onChange={setBirthTime}
              label="Время рождения"
              required={true}
            />
          </div>

          {/* City search */}
          <div className="relative">
            <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-amber-400" />
              <span>Город рождения</span>
            </label>
            <div className="relative">
              <input
                type="text"
                value={citySearch}
                onChange={(e) => handleCitySearchChange(e.target.value)}
                onFocus={() => {
                  if (!citySearch) setCitySuggestions(WORLD_CITIES.slice(0, 15));
                  setIsCityDropdownOpen(true);
                }}
                placeholder="Поиск города..."
                className="w-full bg-slate-950 border border-slate-700/80 rounded-xl pl-9 pr-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-amber-500 transition"
              />
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
            </div>

            {/* Dropdown with suggestions */}
            {isCityDropdownOpen && (
              <div className="absolute left-0 right-0 top-full mt-1.5 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl z-30 max-h-56 overflow-y-auto">
                <div className="p-2 bg-slate-950/80 text-[10px] uppercase font-bold tracking-wider text-slate-400 sticky top-0 flex items-center justify-between border-b border-slate-800">
                  {loadingCitySuggestions ? (
                    <span className="text-slate-400 font-medium">Ищу город...</span>
                  ) : <span>Город рождения ({citySuggestions.length})</span>}
                  <span className="text-slate-500 font-normal">Автоматические координаты и часовой пояс</span>
                </div>
                {citySuggestions.map((c, idx) => {
                  const label = [c.name, c.region, c.country].filter(Boolean).join(", ");
                  return (
                    <button
                      key={`${c.name}-${c.country}-${c.region || ""}-${idx}`}
                      type="button"
                      onClick={() => handleSelectCity(c)}
                      className="w-full text-left px-3.5 py-2 hover:bg-slate-800/80 transition flex items-center justify-between text-xs border-b border-slate-800/50 last:border-0"
                    >
                      <div>
                        <span className="font-semibold text-white">{c.name}</span>
                        <span className="text-slate-400 ml-1.5">{c.region ? `${c.region}, ` : ""}{c.country}</span>
                      </div>
                      <span className="text-[11px] text-slate-500 font-mono">
                        {formatCoordDMS(c.lat, true).split(" ")[0]}, {formatCoordDMS(c.lon, false).split(" ")[0]}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Timezone Status Banner */}
        <div className="flex flex-wrap items-center justify-between text-xs px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-slate-800/80 text-slate-300 gap-2">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              Часовой пояс:{" "}
              <strong className="text-amber-300 font-mono font-bold">
                {tzMode === "auto" ? `UTC${resolvedOffset}` : `UTC${formatOffsetCode(manualOffset)}`}
              </strong>
              {tzMode === "auto" ? (
                <span className="text-slate-400 ml-1.5">
                  ({resolvedTzName}
                  {isDst ? ", летнее время / DST" : ", стандартное время"})
                </span>
              ) : (
                <span className="text-amber-400/90 ml-1.5">(пользовательский)</span>
              )}
            </span>
          </div>
          <div className="text-[11px]">
            {isResolvingTz ? (
              <span className="text-amber-400/80 animate-pulse font-medium">Определение пояса...</span>
            ) : tzMode === "auto" ? (
              <span className="text-emerald-400 font-medium">✓ Автоматически по дате и месту</span>
            ) : (
              <span className="text-amber-400 font-medium">✎ Задано вручную</span>
            )}
          </div>
        </div>

        {/* "Настроить" toggle */}
        <div>
          <button
            type="button"
            onClick={() => setShowSetup(!showSetup)}
            className="text-xs text-slate-400 hover:text-slate-200 transition font-medium py-1 inline-flex items-center gap-1.5"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400" />
            <span>Настроить</span>
            <ChevronDown className={`w-3.5 h-3.5 transform transition-transform ${showSetup ? "rotate-180" : ""}`} />
          </button>

          {showSetup && (
            <div className="mt-3 p-4 bg-slate-950/70 border border-slate-800 rounded-xl space-y-4 text-xs animate-in fade-in duration-200">
              {/* Географические координаты */}
              <div>
                <div className="text-slate-300 font-semibold mb-2 flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5 text-amber-400" />
                  <span>Географические координаты</span>
                </div>
                {selected && (
                  <p className="text-[11px] text-slate-500 mb-2">
                    {selected.name}{selected.region ? `, ${selected.region}` : ""}, {selected.country} — {formatCoordDMS(selected.lat, true)}, {formatCoordDMS(selected.lon, false)}
                  </p>
                )}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-400 mb-1">Широта (десятичная)</label>
                    <input
                      type="text"
                      value={latitude}
                      onChange={(e) => setLatitude(e.target.value)}
                      placeholder="55.7558"
                      required
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 font-mono focus:border-amber-500 focus:outline-none"
                    />
                    <div className="mt-1 text-[10px] text-slate-500 font-mono">
                      {formatCoordDMS(parseFloat(latitude), true)}
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">Долгота (десятичная)</label>
                    <input
                      type="text"
                      value={longitude}
                      onChange={(e) => setLongitude(e.target.value)}
                      placeholder="37.6173"
                      required
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 font-mono focus:border-amber-500 focus:outline-none"
                    />
                    <div className="mt-1 text-[10px] text-slate-500 font-mono">
                      {formatCoordDMS(parseFloat(longitude), false)}
                    </div>
                  </div>
                </div>
              </div>

              {/* Часовой пояс */}
              <div className="pt-2 border-t border-slate-800/80 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-slate-300 font-semibold flex items-center gap-1.5 cursor-pointer">
                    <Clock className="w-3.5 h-3.5 text-amber-400" />
                    <span>Часовой пояс</span>
                  </label>
                  <div className="inline-flex bg-slate-900 p-0.5 rounded-lg border border-slate-800 text-[11px]">
                    <button
                      type="button"
                      onClick={() => {
                        setTzMode("auto");
                        setHasUserCustomOffset(false);
                        setManualOffset(resolvedOffset);
                      }}
                      className={`px-3 py-1 rounded-md transition font-medium ${
                        tzMode === "auto" ? "bg-amber-500/20 text-amber-300 border border-amber-500/30" : "text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      Авто (по дате и городу)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTzMode("manual");
                        if (!hasUserCustomOffset) {
                          setManualOffset(resolvedOffset);
                        }
                      }}
                      className={`px-3 py-1 rounded-md transition font-medium ${
                        tzMode === "manual" ? "bg-amber-500/20 text-amber-300 border border-amber-500/30" : "text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      Вручную (UTC)
                    </button>
                  </div>
                </div>

                {tzMode === "auto" ? (
                  <div className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800 text-slate-300 text-xs">
                    <div className="flex items-center justify-between font-mono">
                      <span className="font-semibold text-amber-300">UTC{resolvedOffset}</span>
                      <span className="text-slate-400">{resolvedTzName}</span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500">
                      Автоматически учитывает исторические данные часовых поясов и сезонных переходов (DST) на дату {birthDate}.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span>Выберите или скорректируйте часовой пояс:</span>
                      <span className="text-amber-400 font-mono font-semibold">UTC{formatOffsetCode(manualOffset)}</span>
                    </div>
                    <select
                      value={manualOffset}
                      onChange={(e) => {
                        setManualOffset(e.target.value);
                        setHasUserCustomOffset(true);
                      }}
                      className="w-full bg-slate-900 border border-slate-700/80 rounded-lg px-3 py-2 text-xs text-slate-100 font-mono focus:border-amber-500 focus:outline-none"
                    >
                      {UTC_OFFSETS.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                    <p className="text-[11px] text-slate-400">
                      При переключении во «Вручную» изначально подставляется автоматически рассчитанный пояс (например, <strong className="text-amber-300 font-mono">UTC{resolvedOffset}</strong>). Если вы измените его, натальная карта будет перестроена с вашим смещением.
                    </p>
                  </div>
                )}
              </div>

              {/* Система домов */}
              <div className="pt-2 border-t border-slate-800/80">
                <label className="block text-slate-400 mb-1 font-medium">Система домов</label>
                <select
                  value={houseSystem}
                  onChange={(e) => setHouseSystem(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-100 focus:border-amber-500 focus:outline-none"
                >
                  {HOUSE_SYSTEMS_LIST.map((h) => (
                    <option key={h.code} value={h.code}>
                      {h.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>

        {/* Submit Button */}
        <div className="pt-2">
          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold text-sm shadow-lg shadow-amber-500/20 hover:shadow-amber-500/30 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <>
                <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin"></div>
                <span>Выполняется расчёт Swiss Ephemeris...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-slate-950 fill-current" />
                <span>Рассчитать</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
