import React from "react";
import { NatalChartResult } from "../types";
import { Calendar, Globe2, Clock, Compass, MapPin, Building2, Pencil, Sparkles } from "lucide-react";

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

  const natalRows: { icon: React.ReactNode; label: string; value: string; isHighlight?: boolean }[] = [
    {
      icon: <Calendar className="w-3.5 h-3.5" />,
      label: "Дата и время рождения",
      value: birthDatetime,
    },
    {
      icon: <Globe2 className="w-3.5 h-3.5" />,
      label: "Всемирное время",
      value: utcDatetime,
    },
    {
      icon: <Clock className="w-3.5 h-3.5" />,
      label: "Звёздное время",
      value: time_data.lst_formatted,
    },
    {
      icon: <Compass className="w-3.5 h-3.5" />,
      label: "Система домов",
      value: houses_data.house_system_name,
    },
    {
      icon: <MapPin className="w-3.5 h-3.5" />,
      label: "Координаты",
      value: formatCoordsRu(input_params.latitude_formatted, input_params.longitude_formatted),
    },
  ];

  const editButton = onOpenForm && (
    <button
      onClick={onOpenForm}
      className="flex items-center gap-1.5 text-xs text-amber-400 hover:text-amber-300 font-medium transition px-2.5 py-1 rounded-lg bg-amber-500/10 hover:bg-amber-500/25 border border-amber-500/30 shadow-sm mt-2 w-full justify-center"
      title="Изменить данные рождения"
    >
      <Pencil className="w-3.5 h-3.5 text-amber-400" />
      <span>Изменить данные</span>
    </button>
  );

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

  const calcRows: { icon: React.ReactNode; label: string; value: string; isHighlight?: boolean }[] = [
    {
      icon: <Calendar className="w-3.5 h-3.5" />,
      label: "Дата и время рождения",
      value: birthDatetime,
    },
    {
      icon: <Building2 className="w-3.5 h-3.5" />,
      label: "Город рождения",
      value: cityLocation || input_params.city_name || "Не указан",
    },
    {
      icon: <Compass className="w-3.5 h-3.5" />,
      label: "Координаты и дома",
      value: `${formatCoordsRu(input_params.latitude_formatted, input_params.longitude_formatted)} • ${houses_data.house_system_name}`,
    },
    {
      icon: <Sparkles className="w-3.5 h-3.5" />,
      label: `Дата и время расчёта (${calcContext?.typeLabel || ""})`,
      value: formattedCalcDatetime,
      isHighlight: true,
    },
    {
      icon: <MapPin className="w-3.5 h-3.5" />,
      label: "Город расчёта",
      value: calcCity,
    },
    {
      icon: <Clock className="w-3.5 h-3.5" />,
      label: "Часовой пояс / телеметрия",
      value: `${calcContext?.timezoneStr || "Авто"} ${calcContext?.utcOffsetFormatted ? `(${calcContext.utcOffsetFormatted})` : ""}${calcContext?.extraDetail ? ` • ${calcContext.extraDetail}` : ""}`,
    },
  ];

  const rowsToDisplay = calcContext ? calcRows : natalRows;

  return (
    <div className="space-y-2 py-1">
      <div className="flex items-center justify-between pb-2 border-b border-slate-800/60">
        <h2 className="text-xs sm:text-sm font-bold text-slate-200 flex items-center gap-2">
          <Calendar className="w-4 h-4 text-amber-400" />
          <span>{calcContext ? `Исходные данные и расчёт (${calcContext.typeLabel})` : "Исходные данные натальной карты"}</span>
        </h2>
      </div>

      <div className="divide-y divide-slate-800/40 text-xs">
        {rowsToDisplay.map((row, idx) => (
          <div
            key={idx}
            className="flex flex-col sm:flex-row sm:items-center sm:justify-between py-2 px-0.5 gap-0.5 sm:gap-4"
          >
            <div className="flex items-center gap-2 text-slate-400 font-medium shrink-0">
              <span className="text-amber-400/80">{row.icon}</span>
              <span>{row.label}</span>
            </div>
            <div className={`font-medium sm:text-right ${row.isHighlight ? "text-amber-300 font-semibold" : "text-slate-100"}`}>
              {row.value}
            </div>
          </div>
        ))}
        {editButton}
      </div>
    </div>
  );
};
