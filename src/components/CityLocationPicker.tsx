import React, { useState, useEffect, useRef } from "react";
import { CityOption } from "../types";
import { WORLD_CITIES } from "../data/cities";
import {
  MapPin,
  Search,
  SlidersHorizontal,
  ChevronDown,
  Compass,
  Clock,
  Check,
  Globe2,
} from "lucide-react";

export interface LocationData {
  cityName: string;
  countryName: string;
  regionName?: string;
  latitude: number;
  longitude: number;
  timezoneStr: string;
  isManualTz?: boolean;
}

interface CityLocationPickerProps {
  location: LocationData;
  onChange: (newLoc: LocationData) => void;
  label?: string;
  placeholder?: string;
  compact?: boolean;
}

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

export const CityLocationPicker: React.FC<CityLocationPickerProps> = ({
  location,
  onChange,
  label = "Место / Город",
  placeholder = "Поиск города мира...",
  compact = false,
}) => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [showManualSetup, setShowManualSetup] = useState(false);
  const [suggestions, setSuggestions] = useState<CityOption[]>(WORLD_CITIES.slice(0, 15));

  const [latInput, setLatInput] = useState(location.latitude.toString());
  const [lonInput, setLonInput] = useState(location.longitude.toString());
  const [tzMode, setTzMode] = useState<"auto" | "manual">(location.isManualTz ? "manual" : "auto");
  const [manualOffset, setManualOffset] = useState("+03:00");
  const [resolvedOffset, setResolvedOffset] = useState("+03:00");
  const [resolvedTzName, setResolvedTzName] = useState(location.timezoneStr || "Europe/Moscow");
  const [isDst, setIsDst] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);

  // Sync inputs if prop location changes
  useEffect(() => {
    setLatInput(location.latitude.toString());
    setLonInput(location.longitude.toString());
  }, [location.latitude, location.longitude]);

  // Resolve timezone dynamically
  useEffect(() => {
    let isMounted = true;
    const timer = setTimeout(async () => {
      try {
        const res = await fetch("/api/resolve-timezone", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            timezone_str: location.timezoneStr?.startsWith("+") || location.timezoneStr?.startsWith("-") ? "" : location.timezoneStr,
            lat: location.latitude,
            lon: location.longitude,
          }),
        });
        if (res.ok && isMounted) {
          const data = await res.json();
          const autoOffset = data.utc_offset_formatted || "+03:00";
          setResolvedOffset(autoOffset);
          setResolvedTzName(data.timezone_name || location.timezoneStr || "Europe/Moscow");
          setIsDst(Boolean(data.is_dst));
          if (tzMode === "auto" && !location.isManualTz) {
            setManualOffset(autoOffset);
          }
        }
      } catch (err) {
        console.error("CityLocationPicker tz resolve failed:", err);
      }
    }, 150);
    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [location.latitude, location.longitude, location.timezoneStr, location.isManualTz, tzMode]);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSearchChange = (query: string) => {
    setSearchQuery(query);
    if (!query.trim()) {
      setSuggestions(WORLD_CITIES.slice(0, 15));
      setIsDropdownOpen(true);
      return;
    }

    const qNorm = query.toLowerCase().trim()
      .replace(/[ёе]/g, "е")
      .replace(/[^a-zа-я0-9\s]/gi, "");

    const matches = WORLD_CITIES.filter((c) => {
      const n = (c.name || "").toLowerCase().replace(/[ёе]/g, "е").replace(/[^a-zа-я0-9\s]/gi, "");
      const ne = (c.name_en || "").toLowerCase().replace(/[^a-z0-9\s]/gi, "");
      const co = (c.country || "").toLowerCase().replace(/[ёе]/g, "е").replace(/[^a-zа-я0-9\s]/gi, "");
      const coe = (c.country_en || "").toLowerCase().replace(/[^a-z0-9\s]/gi, "");
      const reg = (c.region || "").toLowerCase().replace(/[ёе]/g, "е").replace(/[^a-zа-я0-9\s]/gi, "");
      return n.includes(qNorm) || ne.includes(qNorm) || co.includes(qNorm) || coe.includes(qNorm) || reg.includes(qNorm);
    });
    setSuggestions(matches.slice(0, 30));
    setIsDropdownOpen(true);
  };

  const handleSelectCity = (c: CityOption) => {
    const newLoc: LocationData = {
      cityName: c.name,
      countryName: c.country,
      regionName: c.region || "",
      latitude: c.lat,
      longitude: c.lon,
      timezoneStr: tzMode === "manual" ? manualOffset : c.tz,
      isManualTz: tzMode === "manual",
    };
    setLatInput(c.lat.toString());
    setLonInput(c.lon.toString());
    onChange(newLoc);
    setIsDropdownOpen(false);
    setSearchQuery("");
  };

  const handleLatChange = (val: string) => {
    setLatInput(val);
    const num = parseFloat(val);
    if (!Number.isNaN(num) && num >= -90 && num <= 90) {
      onChange({
        ...location,
        latitude: num,
      });
    }
  };

  const handleLonChange = (val: string) => {
    setLonInput(val);
    const num = parseFloat(val);
    if (!Number.isNaN(num) && num >= -180 && num <= 180) {
      onChange({
        ...location,
        longitude: num,
      });
    }
  };

  const handleTzModeChange = (mode: "auto" | "manual") => {
    setTzMode(mode);
    if (mode === "auto") {
      // Look up timezone for city
      const matched = WORLD_CITIES.find((c) => c.name === location.cityName);
      const autoTz = matched?.tz || resolvedTzName || location.timezoneStr || "Europe/Moscow";
      onChange({
        ...location,
        timezoneStr: autoTz,
        isManualTz: false,
      });
    } else {
      const chosenOffset = manualOffset || resolvedOffset || "+03:00";
      onChange({
        ...location,
        timezoneStr: chosenOffset === "±00:00" ? "+00:00" : chosenOffset,
        isManualTz: true,
      });
    }
  };

  const handleManualOffsetChange = (offset: string) => {
    setManualOffset(offset);
    onChange({
      ...location,
      timezoneStr: offset === "±00:00" ? "+00:00" : offset,
      isManualTz: true,
    });
  };

  const displayLocationText = [
    location.cityName,
    location.regionName,
    location.countryName,
  ]
    .filter((s) => s && s.trim() && s !== "—")
    .join(", ");

  return (
    <div className="space-y-2">
      {/* Label and Header */}
      <div className="flex items-center justify-between">
        <label className="block text-xs font-semibold text-slate-300 flex items-center gap-1.5">
          <MapPin className="w-3.5 h-3.5 text-amber-400" />
          <span>{label}</span>
        </label>
        
        {/* Toggle Manual Settings */}
        <button
          type="button"
          onClick={() => setShowManualSetup(!showManualSetup)}
          className="text-[11px] text-amber-400/90 hover:text-amber-300 transition font-medium inline-flex items-center gap-1"
        >
          <SlidersHorizontal className="w-3 h-3" />
          <span>Настроить вручную</span>
          <ChevronDown
            className={`w-3 h-3 transform transition-transform ${showManualSetup ? "rotate-180" : ""}`}
          />
        </button>
      </div>

      {/* Main City Picker Box / Dropdown */}
      <div className="relative" ref={dropdownRef}>
        <div className="relative">
          <input
            type="text"
            value={isDropdownOpen ? searchQuery : displayLocationText || ""}
            onChange={(e) => handleSearchChange(e.target.value)}
            onFocus={() => {
              setIsDropdownOpen(true);
              if (!searchQuery) setSuggestions(WORLD_CITIES.slice(0, 15));
            }}
            placeholder={placeholder}
            className="w-full bg-slate-950 border border-slate-700/80 rounded-xl pl-9 pr-8 py-2.5 text-xs sm:text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-500 transition shadow-inner"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
          <button
            type="button"
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-200 transition"
          >
            <ChevronDown className="w-4 h-4" />
          </button>
        </div>

        {/* Dropdown Suggestions List */}
        {isDropdownOpen && (
          <div className="absolute left-0 right-0 top-full mt-1.5 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl z-50 max-h-60 overflow-y-auto divide-y divide-slate-800/60">
            <div className="p-2 bg-slate-950/80 text-[10px] uppercase font-bold tracking-wider text-slate-400 sticky top-0 flex items-center justify-between border-b border-slate-800">
              <span>Города мира ({suggestions.length})</span>
              <span className="text-slate-500 font-normal">Автоматические координаты и часовой пояс</span>
            </div>

            {suggestions.length === 0 ? (
              <div className="p-4 text-center text-xs text-slate-400">
                Город не найден. Вы можете ввести координаты вручную через кнопку «Настроить».
              </div>
            ) : (
              suggestions.map((c, idx) => {
                const isSelected =
                  c.name === location.cityName &&
                  c.country === location.countryName &&
                  (c.region || "") === (location.regionName || "");

                const locLabel = [c.name, c.region, c.country].filter(Boolean).join(", ");

                return (
                  <button
                    key={`${c.name}-${c.country}-${c.region || ""}-${idx}`}
                    type="button"
                    onClick={() => handleSelectCity(c)}
                    className={`w-full text-left px-3.5 py-2.5 hover:bg-slate-800/90 transition flex items-center justify-between text-xs ${
                      isSelected ? "bg-amber-500/15 text-amber-200" : "text-slate-200"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Globe2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <div>
                        <span className="font-semibold text-white">{c.name}</span>
                        <span className="text-slate-400 ml-1.5">
                          {c.region ? `${c.region}, ` : ""}
                          {c.country}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 text-[11px] text-slate-400 font-mono">
                      <span>{c.tz.replace(/^Europe\/|^Asia\/|^America\//, "")}</span>
                      <span>
                        {formatCoordDMS(c.lat, true).split(" ")[0]}, {formatCoordDMS(c.lon, false).split(" ")[0]}
                      </span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-amber-400" />}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* Manual Coordinates & Timezone Expansion Panel */}
      {showManualSetup && (
        <div className="mt-2.5 p-4 bg-slate-950/90 border border-slate-800 rounded-xl space-y-4 text-xs animate-in fade-in duration-200 shadow-lg">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800/80">
            <div className="text-slate-200 font-semibold flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-amber-400" />
              <span>Ручная настройка координат и пояса</span>
            </div>
            <div className="text-[11px] text-slate-400 font-mono">
              {formatCoordDMS(parseFloat(latInput) || 0, true)}, {formatCoordDMS(parseFloat(lonInput) || 0, false)}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Latitude */}
            <div>
              <label className="block text-slate-400 mb-1 font-medium">Широта (десятичные градусы, -90..+90)</label>
              <input
                type="number"
                step="any"
                value={latInput}
                onChange={(e) => handleLatChange(e.target.value)}
                placeholder="55.7558"
                className="w-full bg-slate-900 border border-slate-700/80 rounded-lg px-3 py-2 text-xs text-slate-100 font-mono focus:border-amber-500 focus:outline-none"
              />
              <div className="mt-1 text-[10px] text-slate-500 font-mono">
                {formatCoordDMS(parseFloat(latInput) || 0, true) || "0°00′00″ с. ш."}
              </div>
            </div>

            {/* Longitude */}
            <div>
              <label className="block text-slate-400 mb-1 font-medium">Долгота (десятичные градусы, -180..+180)</label>
              <input
                type="number"
                step="any"
                value={lonInput}
                onChange={(e) => handleLonChange(e.target.value)}
                placeholder="37.6173"
                className="w-full bg-slate-900 border border-slate-700/80 rounded-lg px-3 py-2 text-xs text-slate-100 font-mono focus:border-amber-500 focus:outline-none"
              />
              <div className="mt-1 text-[10px] text-slate-500 font-mono">
                {formatCoordDMS(parseFloat(lonInput) || 0, false) || "0°00′00″ в. д."}
              </div>
            </div>
          </div>

          {/* Timezone Mode Selection */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-slate-400 font-medium flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-400" />
                <span>Часовой пояс</span>
              </label>
              <div className="flex items-center gap-1 bg-slate-900 p-0.5 rounded-lg border border-slate-800">
                <button
                  type="button"
                  onClick={() => handleTzModeChange("auto")}
                  className={`px-2 py-0.5 text-[11px] rounded ${
                    tzMode === "auto"
                      ? "bg-amber-500/20 text-amber-300 font-semibold"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  Авто (по городу)
                </button>
                <button
                  type="button"
                  onClick={() => handleTzModeChange("manual")}
                  className={`px-2 py-0.5 text-[11px] rounded ${
                    tzMode === "manual"
                      ? "bg-amber-500/20 text-amber-300 font-semibold"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  Вручную (UTC)
                </button>
              </div>
            </div>

            {tzMode === "auto" ? (
              <div className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800 text-slate-300 text-xs font-mono flex items-center justify-between">
                <div>
                  <span className="font-semibold text-amber-300">UTC{resolvedOffset}</span>
                  <span className="text-slate-400 ml-2">{resolvedTzName}</span>
                </div>
                <span className="text-[10px] text-slate-500">{isDst ? "Летнее время (DST)" : "Стандартное время"}</span>
              </div>
            ) : (
              <div className="space-y-1.5">
                <select
                  value={manualOffset}
                  onChange={(e) => handleManualOffsetChange(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700/80 rounded-lg px-3 py-2 text-xs text-slate-100 font-mono focus:border-amber-500 focus:outline-none"
                >
                  {UTC_OFFSETS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
                <div className="text-[10px] text-slate-500">
                  Автоматический пояс был <span className="text-amber-400 font-mono">UTC{resolvedOffset}</span>. Вы можете выбрать любое смещение.
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
