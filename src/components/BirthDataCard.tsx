import React from "react";
import { NatalChartResult } from "../types";
import { Calendar, Clock, Compass, Globe, MapPin, Settings2, RefreshCw } from "lucide-react";

const RU_MONTHS = [
  "", "января", "февраля", "марта", "апреля", "мая", "июня",
  "июля", "августа", "сентября", "октября", "ноября", "декабря"
];

function formatRussianDate(dateStr: string): string {
  const parts = dateStr.split(" ");
  let year: string, monthNum: number, dayNum: number;
  if (parts.length >= 3) {
    const dateParts = parts[0].split("-");
    if (dateParts.length === 3) {
      year = dateParts[0];
      monthNum = parseInt(dateParts[1], 10);
      dayNum = parseInt(dateParts[2], 10);
    } else {
      year = parts[2];
      monthNum = parseInt(parts[1], 10);
      dayNum = parseInt(parts[0], 10);
    }
  } else {
    const dateParts = dateStr.split("-");
    if (dateParts.length === 3) {
      year = dateParts[0];
      monthNum = parseInt(dateParts[1], 10);
      dayNum = parseInt(dateParts[2], 10);
    } else {
      return dateStr;
    }
  }
  if (!isNaN(monthNum) && monthNum >= 1 && monthNum <= 12) {
    return `${dayNum} ${RU_MONTHS[monthNum]} ${year}`;
  }
  return dateStr;
}

function timeStrToParts(timeStr: string): string {
  const parts = timeStr.split(":");
  if (parts.length >= 2) {
    return `${parts[0].padStart(2, "0")}:${parts[1].padStart(2, "0")}`;
  }
  return timeStr;
}

function convertHemisphere(latFormatted: string, lonFormatted: string): string {
  const latRu = latFormatted.replace(/\bN\b/, "с. ш.").replace(/\bS\b/, "ю. ш.");
  const lonRu = lonFormatted.replace(/\bE\b/, "в. д.").replace(/\bW\b/, "з. д.");
  return `${latRu}, ${lonRu}`;
}

interface BirthDataCardProps {
  data: NatalChartResult;
  onRecalculate: () => void;
}

export const BirthDataCard: React.FC<BirthDataCardProps> = ({ data, onRecalculate }) => {
  const { input_params, time_data, houses_data } = data;

  const localDate = time_data.local_datetime_str.split(" ")[0]; // "1988-05-17"
  const localTime = time_data.local_datetime_str.split(" ")[1] || ""; // "00:33:00"
  const utcDate = time_data.utc_datetime_str.split(" ")[0];
  const utcTime = time_data.utc_datetime_str.split(" ")[1] || "";

  const utcOffsetRaw = time_data.utc_offset_formatted || "+00:00";
  const utcOffsetClean = utcOffsetRaw.replace(/^([+-])0?(\d+)(?::00)?$/, "$1$2");
  const tzShort = `(UTC ${utcOffsetClean})`;

  const cityDisplay = [
    input_params.city_name,
    input_params.region_name,
    input_params.country_name,
  ].filter(Boolean).join(", ");

  const coordDisplay = convertHemisphere(
    input_params.latitude_formatted,
    input_params.longitude_formatted
  );

  return (
    <div className="space-y-3">
      {/* Recalculate link */}
      <button
        onClick={onRecalculate}
        className="flex items-center gap-1.5 text-sm text-pink-400 hover:text-pink-300 transition font-medium py-1"
      >
        <RefreshCw className="w-3.5 h-3.5" />
        <span>Рассчитать натальную карту</span>
      </button>

      {/* Main data block */}
      <div className="bg-slate-900/90 backdrop-blur-md border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
        <h2 className="text-lg font-bold text-white flex items-center gap-2 mb-4 pb-3 border-b border-slate-800">
          <Settings2 className="w-5 h-5 text-amber-400" />
          <span>Исходные данные</span>
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
          {/* Дата рождения */}
          <div className="flex items-start gap-2">
            <Calendar className="w-3.5 h-3.5 text-amber-400 mt-0.5 shrink-0" />
            <div>
              <span className="text-[11px] text-slate-500 block">Дата рождения</span>
              <span className="text-sm text-white font-medium">
                {formatRussianDate(localDate)} — {timeStrToParts(localTime)} <span className="text-amber-400/90">{tzShort}</span>
              </span>
            </div>
          </div>

          {/* Время по Гринвичу */}
          <div className="flex items-start gap-2">
            <Clock className="w-3.5 h-3.5 text-amber-400 mt-0.5 shrink-0" />
            <div>
              <span className="text-[11px] text-slate-500 block">Время по Гринвичу</span>
              <span className="text-sm text-white font-medium">
                {formatRussianDate(utcDate)} — {timeStrToParts(utcTime)}
              </span>
            </div>
          </div>

          {/* Звёздное время */}
          <div className="flex items-start gap-2">
            <Compass className="w-3.5 h-3.5 text-amber-400 mt-0.5 shrink-0" />
            <div>
              <span className="text-[11px] text-slate-500 block">Звёздное время</span>
              <span className="text-sm text-white font-medium font-mono">
                {time_data.lst_formatted}
              </span>
            </div>
          </div>

          {/* Система домов */}
          <div className="flex items-start gap-2">
            <Globe className="w-3.5 h-3.5 text-amber-400 mt-0.5 shrink-0" />
            <div>
              <span className="text-[11px] text-slate-500 block">Система домов</span>
              <span className="text-sm text-white font-medium">
                {houses_data.house_system_name}
              </span>
            </div>
          </div>

          {/* Широта, долгота */}
          <div className="flex items-start gap-2 sm:col-span-2">
            <MapPin className="w-3.5 h-3.5 text-amber-400 mt-0.5 shrink-0" />
            <div>
              <span className="text-[11px] text-slate-500 block">Широта, долгота</span>
              <span className="text-sm text-white font-medium font-mono">
                {coordDisplay}
              </span>
            </div>
          </div>

          {/* Город рождения */}
          <div className="flex items-start gap-2 sm:col-span-2">
            <MapPin className="w-3.5 h-3.5 text-amber-400 mt-0.5 shrink-0" />
            <div>
              <span className="text-[11px] text-slate-500 block">Город рождения</span>
              <span className="text-sm text-white font-medium">
                {cityDisplay}
              </span>
            </div>
          </div>

          {/* Universal Time */}
          <div className="flex items-start gap-2 sm:col-span-2">
            <Clock className="w-3.5 h-3.5 text-slate-500 mt-0.5 shrink-0" />
            <div>
              <span className="text-[11px] text-slate-500 block">Universal Time</span>
              <span className="text-sm text-slate-300 font-mono">
                {time_data.utc_datetime_str.replace("T", " ")}
              </span>
            </div>
          </div>

          {/* Local Sidereal Time */}
          <div className="flex items-start gap-2">
            <Clock className="w-3.5 h-3.5 text-slate-500 mt-0.5 shrink-0" />
            <div>
              <span className="text-[11px] text-slate-500 block">Local Sidereal Time</span>
              <span className="text-sm text-slate-300 font-mono">
                {time_data.lst_formatted}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};