import React from "react";
import { ChevronLeft, ChevronRight, RotateCw, Clock, Calendar } from "lucide-react";

export type StepUnit = "m" | "h" | "d" | "w" | "M" | "y";

export interface StepOption {
  id: string;
  label: string;
  unit: StepUnit;
  amount: number;
}

export const PROGRESSION_STEP_OPTIONS: StepOption[] = [
  { id: "1d", label: "1 день", unit: "d", amount: 1 },
  { id: "1w", label: "1 неделя", unit: "w", amount: 1 },
  { id: "1M", label: "1 месяц", unit: "M", amount: 1 },
  { id: "1y", label: "1 год", unit: "y", amount: 1 },
  { id: "9y", label: "9 лет", unit: "y", amount: 9 },
];

export const TRANSIT_STEP_OPTIONS: StepOption[] = [
  { id: "1m", label: "1 минута", unit: "m", amount: 1 },
  { id: "5m", label: "5 минут", unit: "m", amount: 5 },
  { id: "10m", label: "10 минут", unit: "m", amount: 10 },
  { id: "30m", label: "30 минут", unit: "m", amount: 30 },
  { id: "1h", label: "1 час", unit: "h", amount: 1 },
  { id: "3h", label: "3 часа", unit: "h", amount: 3 },
  { id: "6h", label: "6 часов", unit: "h", amount: 6 },
  { id: "1d", label: "1 день", unit: "d", amount: 1 },
  { id: "1w", label: "1 неделя", unit: "w", amount: 1 },
  { id: "1M", label: "1 месяц", unit: "M", amount: 1 },
  { id: "1y", label: "1 год", unit: "y", amount: 1 },
  { id: "9y", label: "9 лет", unit: "y", amount: 9 },
];

/**
 * Shifts date and time string by specified unit, amount and direction (-1 or +1).
 */
export function shiftDateTimeString(
  dateStr: string,
  timeStr: string,
  unit: StepUnit,
  amount: number,
  direction: 1 | -1
): { newDate: string; newTime: string } {
  const [yStr, mStr, dStr] = (dateStr || "2026-01-01").split("-");
  const y = parseInt(yStr, 10) || 2026;
  const m = parseInt(mStr, 10) || 1;
  const d = parseInt(dStr, 10) || 1;

  const timeParts = (timeStr || "12:00:00").split(":").map((s) => parseInt(s, 10) || 0);
  const hh = timeParts[0] || 0;
  const mm = timeParts[1] || 0;
  const ss = timeParts[2] || 0;

  if (unit === "m" || unit === "h" || unit === "d" || unit === "w") {
    const dt = new Date(y, m - 1, d, hh, mm, ss);
    if (unit === "m") {
      dt.setMinutes(dt.getMinutes() + amount * direction);
    } else if (unit === "h") {
      dt.setHours(dt.getHours() + amount * direction);
    } else if (unit === "d") {
      dt.setDate(dt.getDate() + amount * direction);
    } else if (unit === "w") {
      dt.setDate(dt.getDate() + amount * direction * 7);
    }
    const newY = dt.getFullYear();
    const newM = String(dt.getMonth() + 1).padStart(2, "0");
    const newD = String(dt.getDate()).padStart(2, "0");
    const newH = String(dt.getHours()).padStart(2, "0");
    const newMin = String(dt.getMinutes()).padStart(2, "0");
    const newSec = String(dt.getSeconds()).padStart(2, "0");
    return {
      newDate: `${newY}-${newM}-${newD}`,
      newTime: `${newH}:${newMin}:${newSec}`,
    };
  }

  if (unit === "M") {
    let targetYear = y;
    let targetMonth = m - 1 + amount * direction; // 0-indexed
    targetYear += Math.floor(targetMonth / 12);
    targetMonth = ((targetMonth % 12) + 12) % 12;

    const maxDays = new Date(targetYear, targetMonth + 1, 0).getDate();
    const targetDay = Math.min(d, maxDays);

    const newY = targetYear;
    const newM = String(targetMonth + 1).padStart(2, "0");
    const newD = String(targetDay).padStart(2, "0");
    const newH = String(hh).padStart(2, "0");
    const newMin = String(mm).padStart(2, "0");
    const newSec = String(ss).padStart(2, "0");
    return {
      newDate: `${newY}-${newM}-${newD}`,
      newTime: `${newH}:${newMin}:${newSec}`,
    };
  }

  if (unit === "y") {
    const targetYear = y + amount * direction;
    const targetMonth = m - 1;
    const maxDays = new Date(targetYear, targetMonth + 1, 0).getDate();
    const targetDay = Math.min(d, maxDays);

    const newY = targetYear;
    const newM = String(targetMonth + 1).padStart(2, "0");
    const newD = String(targetDay).padStart(2, "0");
    const newH = String(hh).padStart(2, "0");
    const newMin = String(mm).padStart(2, "0");
    const newSec = String(ss).padStart(2, "0");
    return {
      newDate: `${newY}-${newM}-${newD}`,
      newTime: `${newH}:${newMin}:${newSec}`,
    };
  }

  return { newDate: dateStr, newTime: timeStr };
}

interface TimeStepNavigatorProps {
  currentDate: string;
  currentTime: string;
  onStepChange: (newDate: string, newTime: string) => void;
  onResetNow?: () => void;
  options?: StepOption[];
  selectedStepId: string;
  onSelectStepId: (id: string) => void;
  resetButtonLabel?: string;
  isLoading?: boolean;
}

export const TimeStepNavigator: React.FC<TimeStepNavigatorProps> = ({
  currentDate,
  currentTime,
  onStepChange,
  onResetNow,
  options = PROGRESSION_STEP_OPTIONS,
  selectedStepId,
  onSelectStepId,
  resetButtonLabel = "Сегодня",
  isLoading = false,
}) => {
  const currentOption = options.find((o) => o.id === selectedStepId) || options[0];

  const handleStep = (direction: 1 | -1) => {
    if (isLoading) return;
    const { newDate, newTime } = shiftDateTimeString(
      currentDate,
      currentTime,
      currentOption.unit,
      currentOption.amount,
      direction
    );
    onStepChange(newDate, newTime);
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-[11px] text-slate-400 font-medium hidden sm:inline-flex items-center gap-1">
        <Clock className="w-3 h-3 text-amber-400" />
        <span>Шаг времени:</span>
      </span>

      {/* Stepper Group: [ < ] [ Выбор периода ] [ > ] */}
      <div className="inline-flex items-center rounded-xl bg-slate-950 border border-slate-700/90 p-1 shadow-inner">
        {/* Left Arrow (Backwards) */}
        <button
          type="button"
          onClick={() => handleStep(-1)}
          disabled={isLoading}
          title={`Сместить назад на ${currentOption.label}`}
          className="p-1.5 rounded-lg text-slate-300 hover:text-amber-300 hover:bg-slate-800 active:bg-amber-500/20 transition disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center group"
          aria-label={`Сместить назад на ${currentOption.label}`}
        >
          <ChevronLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
        </button>

        {/* Active Select Button / Dropdown */}
        <div className="relative mx-1">
          <select
            value={selectedStepId}
            onChange={(e) => onSelectStepId(e.target.value)}
            disabled={isLoading}
            className="appearance-none bg-slate-900/90 hover:bg-slate-800 text-amber-300 font-medium text-xs rounded-lg pl-3 pr-7 py-1.5 border border-slate-700/80 focus:outline-none focus:border-amber-500 transition cursor-pointer disabled:opacity-40"
            title="Выберите период смещения времени"
          >
            {options.map((opt) => (
              <option key={opt.id} value={opt.id} className="bg-slate-900 text-slate-100 py-1">
                {opt.label}
              </option>
            ))}
          </select>
          <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-amber-400/70">
            <svg className="w-3 h-3 fill-current" viewBox="0 0 20 20">
              <path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" />
            </svg>
          </div>
        </div>

        {/* Right Arrow (Forwards) */}
        <button
          type="button"
          onClick={() => handleStep(1)}
          disabled={isLoading}
          title={`Сместить вперёд на ${currentOption.label}`}
          className="p-1.5 rounded-lg text-slate-300 hover:text-amber-300 hover:bg-slate-800 active:bg-amber-500/20 transition disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center group"
          aria-label={`Сместить вперёд на ${currentOption.label}`}
        >
          <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
        </button>
      </div>

      {/* Today / Now Button */}
      {onResetNow && (
        <button
          type="button"
          onClick={onResetNow}
          disabled={isLoading}
          title="Сбросить на текущую дату и время"
          className="px-2.5 py-1.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-semibold transition flex items-center gap-1.5 disabled:opacity-40"
        >
          <RotateCw className="w-3 h-3" />
          <span>{resetButtonLabel}</span>
        </button>
      )}
    </div>
  );
};
