import React from "react";
import { NatalChartResult } from "../types";
import { Calendar, Globe2, Clock, Compass, MapPin, Building2, Calculator, Sparkles, Navigation } from "lucide-react";

export interface CalcContextInfo {
  typeLabel: string; // e.g. "Вторичные прогрессии", "Символические дирекции", "Транзиты"
  targetDate: string;
  targetTime: string;
  cityName?: string;
  regionName?: string;
  countryName?: string;
  timezoneStr?: string;
  utcOffsetFormatted?: string;
  utcDatetimeStr?: string;
  extraDetail?: string;
}

interface NatalDataBlockProps {
  data?: NatalChartResult;
  natalData?: NatalChartResult;
  onOpenForm?: () => void;
  calcContext?: CalcContextInfo;
}

const MONTHS_RU = [
  "января", "февраля", "марта", "апреля", "мая", "июня",
  "июля", "августа", "сентября", "октября", "ноября", "декабря",
];

function formatRu(datetimeStr: string): string {
  if (!datetimeStr) return "—";
  const [datePart, timePart] = datetimeStr.split(" ");
  if (!datePart) return datetimeStr;
  const [y, m, d] = datePart.split("-").map(Number);
  const time = (timePart || "00:00:00").slice(0, 5);
  const monthName = MONTHS_RU[(m || 1) - 1] || "";
  return `${d} ${monthName} ${y} — ${time}`;
}

function formatUtcOffsetShort(offsetStr?: string): string {
  if (!offsetStr) return "+0";
  const cleaned = offsetStr.trim();
  const m = cleaned.match(/^([+-])?0?(\d+)(?::(\d{2}))?$/);
  if (m) {
    const sign = m[1] || "+";
    const hours = parseInt(m[2], 10);
    const mins = m[3] ? parseInt(m[3], 10) : 0;
    if (mins > 0) {
      return `${sign}${hours}:${String(mins).padStart(2, "0")}`;
    }
    return `${sign}${hours}`;
  }
  return cleaned;
}

function formatCoordsRu(latStr?: string, lonStr?: string): string {
  if (!latStr || !lonStr) return "—";
  const ru = (s: string) =>
    s
      .replace(/\s*[N]\s*$/i, " с. ш.")
      .replace(/\s*[S]\s*$/i, " ю. ш.")
      .replace(/\s*[E]\s*$/i, " в. д.")
      .replace(/\s*[W]\s*$/i, " з. д.");
  return `${ru(latStr)}, ${ru(lonStr)}`;
}

export const NatalDataBlock: React.FC<NatalDataBlockProps> = ({
  data,
  natalData,
  onOpenForm,
  calcContext,
}) => {
  const chart = data || natalData;
  if (!chart) return null;

  const { input_params, time_data, houses_data } = chart;

  const utcOffset = formatUtcOffsetShort(time_data.utc_offset_formatted);
  const birthDatetime = `${formatRu(time_data.local_datetime_str)} (UTC ${utcOffset})`;
  const utcDatetime = formatRu(time_data.utc_datetime_str);

  const cityLocation = [
    input_params.city_name,
    input_params.region_name,
    input_params.country_name,
  ]
    .filter((s) => s && s.trim() && s !== "—")
    .join(", ");

  const natalRows: { icon: React.ReactNode; label: string; value: string }[] = [
    {
      icon: <Calendar className="w-3.5 h-3.5" />,
      label: "Дата и время рождения",
      value: birthDatetime,
    },
    {
      icon: <Globe2 className="w-3.5 h-3.5" />,
      label: "Всемирное время рождения",
      value: utcDatetime,
    },
    {
      icon: <Clock className="w-3.5 h-3.5" />,
      label: "Местное звёздное время",
      value: time_data.lst_formatted,
    },
    {
      icon: <Compass className="w-3.5 h-3.5" />,
      label: "Система домов",
      value: houses_data.house_system_name,
    },
    {
      icon: <MapPin className="w-3.5 h-3.5" />,
      label: "Координаты рождения",
      value: formatCoordsRu(input_params.latitude_formatted, input_params.longitude_formatted),
    },
    {
      icon: <Building2 className="w-3.5 h-3.5" />,
      label: "Город рождения",
      value: cityLocation || input_params.city_name || "Не указан",
    },
  ];

  // Calculation target rows (if calcContext provided)
  const calcCity = [
    calcContext?.cityName,
    calcContext?.regionName,
    calcContext?.countryName,
  ]
    .filter((s) => s && s.trim() && s !== "—")
    .join(", ") || calcContext?.cityName || input_params.city_name || "По натальной карте";

  const calcTargetDatetimeStr = calcContext
    ? `${calcContext.targetDate} ${calcContext.targetTime.slice(0, 5)}`
    : "";
  const calcOffsetStr = calcContext?.utcOffsetFormatted
    ? ` (UTC ${formatUtcOffsetShort(calcContext.utcOffsetFormatted)})`
    : "";
  const formattedCalcDatetime = calcContext
    ? `${formatRu(calcTargetDatetimeStr)}${calcOffsetStr}`
    : "";

  return (
    <div className="bg-slate-900/90 backdrop-blur-md border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-bold text-white flex items-center gap-2">
          <Calendar className="w-4 h-4 text-amber-400" />
          <span>Исходные данные натальной карты</span>
          {calcContext && (
            <span className="text-[10px] px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 border border-amber-500/30 font-normal">
              + {calcContext.typeLabel}
            </span>
          )}
        </h2>
        {onOpenForm && (
          <button
            onClick={onOpenForm}
            className="flex items-center gap-1.5 text-xs text-pink-400 hover:text-pink-300 font-medium transition"
            title="Открыть форму для изменения данных рождения"
          >
            <Calculator className="w-3.5 h-3.5" />
            <span>Рассчитать натальную карту</span>
          </button>
        )}
      </div>

      {/* Natal Data Table */}
      <div className="rounded-xl border border-slate-800 bg-slate-950/60 divide-y divide-slate-800/70">
        {natalRows.map((row, idx) => (
          <div
            key={idx}
            className="flex flex-col sm:flex-row sm:items-center gap-0.5 sm:gap-4 px-4 py-2.5"
          >
            <div className="flex items-center gap-2 text-slate-400 text-xs w-full sm:w-56 shrink-0">
              <span className="text-amber-500/80">{row.icon}</span>
              <span className="font-medium">{row.label}</span>
            </div>
            <div className="text-sm text-slate-100 font-medium">{row.value}</div>
          </div>
        ))}
      </div>

      {/* Calculation Context Block (if active) */}
      {calcContext && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
              <Navigation className="w-3.5 h-3.5 text-amber-400" />
              <span>Параметры расчёта: {calcContext.typeLabel}</span>
            </span>
            <span className="text-[11px] font-mono text-amber-400/90 font-medium">
              {calcContext.targetDate} {calcContext.targetTime.slice(0, 5)}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
            <div className="bg-slate-950/80 border border-slate-800/90 rounded-lg p-2.5">
              <span className="text-slate-400 block text-[11px] mb-0.5">Дата и время расчёта:</span>
              <span className="text-slate-100 font-semibold">{formattedCalcDatetime}</span>
            </div>

            <div className="bg-slate-950/80 border border-slate-800/90 rounded-lg p-2.5">
              <span className="text-slate-400 block text-[11px] mb-0.5">Город расчёта:</span>
              <span className="text-slate-100 font-semibold truncate block" title={calcCity}>
                {calcCity}
              </span>
            </div>

            <div className="bg-slate-950/80 border border-slate-800/90 rounded-lg p-2.5">
              <span className="text-slate-400 block text-[11px] mb-0.5">Часовой пояс расчёта:</span>
              <span className="text-slate-100 font-mono font-medium truncate block">
                {calcContext.timezoneStr || "Автоматически"}
                {calcContext.utcOffsetFormatted ? ` (${calcContext.utcOffsetFormatted})` : ""}
              </span>
            </div>
          </div>

          {calcContext.extraDetail && (
            <div className="text-[11px] text-amber-200/90 bg-amber-500/10 border border-amber-500/20 rounded-lg px-3 py-1.5 flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>{calcContext.extraDetail}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

