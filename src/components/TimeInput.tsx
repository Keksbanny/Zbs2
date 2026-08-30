import React, { useState, useEffect, useRef } from "react";
import { Clock } from "lucide-react";

interface TimeInputProps {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  id?: string;
  required?: boolean;
  className?: string;
  disabled?: boolean;
}

export const TimeInput: React.FC<TimeInputProps> = ({
  value,
  onChange,
  label = "Точное время (ЧЧ:ММ:СС)",
  id = "time-input",
  required = true,
  className = "",
  disabled = false,
}) => {
  const [displayValue, setDisplayValue] = useState(value || "");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Sync from props if external value changes (e.g., preset load)
  useEffect(() => {
    if (value !== displayValue) {
      setDisplayValue(value || "");
    }
  }, [value]);

  /**
   * Formats raw digits or typed text into HH:MM or HH:MM:SS with validation
   */
  const formatTimeDigits = (raw: string): string => {
    // Keep only digits
    const digits = raw.replace(/\D/g, "").slice(0, 6);

    if (digits.length === 0) return "";

    let formatted = "";

    // Hours (1 or 2 digits)
    if (digits.length === 1) {
      const h1 = parseInt(digits[0], 10);
      if (h1 > 2) {
        // e.g. typing '8' -> '08:'
        formatted = `0${h1}:`;
      } else {
        formatted = digits[0];
      }
    } else if (digits.length >= 2) {
      let h = parseInt(digits.slice(0, 2), 10);
      if (h > 23) h = 23;
      const hStr = h < 10 ? `0${h}` : `${h}`;
      formatted = `${hStr}:`;

      // Minutes (1 or 2 digits)
      if (digits.length === 3) {
        const m1 = parseInt(digits[2], 10);
        if (m1 > 5) {
          formatted += `0${m1}:`;
        } else {
          formatted += digits[2];
        }
      } else if (digits.length >= 4) {
        let m = parseInt(digits.slice(2, 4), 10);
        if (m > 59) m = 59;
        const mStr = m < 10 ? `0${m}` : `${m}`;
        formatted += `${mStr}`;

        // Seconds (if provided)
        if (digits.length === 5) {
          const s1 = parseInt(digits[4], 10);
          if (s1 > 5) {
            formatted += `:0${s1}`;
          } else {
            formatted += `:${digits[4]}`;
          }
        } else if (digits.length === 6) {
          let s = parseInt(digits.slice(4, 6), 10);
          if (s > 59) s = 59;
          const sStr = s < 10 ? `0${s}` : `${s}`;
          formatted += `:${sStr}`;
        }
      }
    }

    return formatted;
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawVal = e.target.value;

    // Detect if user deleted a character (backspace)
    if (rawVal.length < displayValue.length) {
      // If deleted a colon, remove the digit before it
      let newVal = rawVal;
      if (displayValue.endsWith(":") && !rawVal.endsWith(":")) {
        newVal = rawVal.slice(0, -1);
      }
      setDisplayValue(newVal);
      onChange(newVal);
      validateTime(newVal);
      return;
    }

    // Otherwise apply intelligent formatting
    const formatted = formatTimeDigits(rawVal);
    setDisplayValue(formatted);
    onChange(formatted);
    validateTime(formatted);
  };

  const validateTime = (val: string) => {
    if (!val && required) {
      setErrorMsg("Укажите время");
      return;
    }
    const parts = val.split(":");
    if (parts.length >= 2) {
      const h = parseInt(parts[0], 10);
      const m = parseInt(parts[1], 10);
      if (isNaN(h) || h < 0 || h > 23) {
        setErrorMsg("Часы должны быть от 00 до 23");
        return;
      }
      if (isNaN(m) || m < 0 || m > 59) {
        setErrorMsg("Минуты должны быть от 00 до 59");
        return;
      }
      if (parts.length === 3 && parts[2]) {
        const s = parseInt(parts[2], 10);
        if (isNaN(s) || s < 0 || s > 59) {
          setErrorMsg("Секунды должны быть от 00 до 59");
          return;
        }
      }
    }
    setErrorMsg(null);
  };

  const handleBlur = () => {
    if (!displayValue.trim()) return;

    // On blur, normalize incomplete values:
    // e.g. "14:30" -> "14:30:00"
    // e.g. "9" -> "09:00:00"
    const digits = displayValue.replace(/\D/g, "");
    let normalized = displayValue;

    if (digits.length === 1 || digits.length === 2) {
      let h = parseInt(digits, 10);
      if (h > 23) h = 23;
      normalized = `${h < 10 ? "0" + h : h}:00:00`;
    } else if (digits.length === 3 || digits.length === 4) {
      let h = parseInt(digits.slice(0, 2), 10);
      if (h > 23) h = 23;
      let m = parseInt(digits.slice(2, 4) || "0", 10);
      if (m > 59) m = 59;
      normalized = `${h < 10 ? "0" + h : h}:${m < 10 ? "0" + m : m}:00`;
    } else if (digits.length >= 5) {
      let h = parseInt(digits.slice(0, 2), 10);
      if (h > 23) h = 23;
      let m = parseInt(digits.slice(2, 4), 10);
      if (m > 59) m = 59;
      let s = parseInt(digits.slice(4, 6) || "0", 10);
      if (s > 59) s = 59;
      normalized = `${h < 10 ? "0" + h : h}:${m < 10 ? "0" + m : m}:${s < 10 ? "0" + s : s}`;
    }

    setDisplayValue(normalized);
    onChange(normalized);
    validateTime(normalized);
  };

  return (
    <div className={`space-y-1 ${className}`}>
      {label && (
        <label
          htmlFor={id}
          className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5"
        >
          <Clock className="w-3.5 h-3.5 text-amber-400" />
          <span>{label}</span>
        </label>
      )}

      <div className="relative">
        <input
          ref={inputRef}
          id={id}
          type="text"
          value={displayValue}
          onChange={handleInputChange}
          onBlur={handleBlur}
          disabled={disabled}
          placeholder="12:00:00 (или 1200)"
          required={required}
          maxLength={8}
          autoComplete="off"
          className={`w-full bg-slate-950 border ${
            errorMsg ? "border-red-500/80 focus:border-red-400" : "border-slate-700/80 focus:border-amber-500"
          } rounded-xl px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none transition font-mono`}
        />
      </div>

      {errorMsg && <p className="text-[11px] text-red-400 font-medium">{errorMsg}</p>}
    </div>
  );
};
