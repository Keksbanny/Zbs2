import React from "react";
import { Compass, Database, Moon, Sun } from "lucide-react";

interface HeaderProps {
  isDayChart?: boolean;
  ephemerisVersion?: string;
}

export const Header: React.FC<HeaderProps> = ({ isDayChart, ephemerisVersion = "v2.10.03" }) => {
  return (
    <header className="w-full border-b border-slate-800 bg-slate-950/80 backdrop-blur-md sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between">
        {/* Brand Logo & Title */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-500 to-amber-600 flex items-center justify-center shadow-lg shadow-amber-500/20">
            <Compass className="w-5 h-5 text-slate-950" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-lg font-extrabold text-white tracking-tight">
                AstroCalc <span className="text-amber-400 font-serif">Pro</span>
              </h1>
              <span className="px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/20 text-[10px] font-semibold">
                Swiss Ephemeris Core
              </span>
            </div>
            <p className="text-[11px] text-slate-400 hidden sm:block">
              Астрологический расчётный комплекс на базе точных эфемерид
            </p>
          </div>
        </div>

        {/* System & Ephemeris Badges */}
        <div className="flex items-center gap-2.5 text-xs">
          {/* Day / Night Sect Badge */}
          {isDayChart !== undefined && (
            <div
              className={`hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-medium ${
                isDayChart
                  ? "bg-amber-500/10 border-amber-500/30 text-amber-300"
                  : "bg-indigo-500/10 border-indigo-500/30 text-indigo-300"
              }`}
            >
              {isDayChart ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span>{isDayChart ? "Дневная карта" : "Ночная карта"}</span>
            </div>
          )}

          {/* Ephemeris Status */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 text-[11px]">
            <Database className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden sm:inline text-slate-400">Движок:</span>
            <span className="text-emerald-400 font-medium font-mono">Swiss Ephemeris {ephemerisVersion}</span>
          </div>
        </div>
      </div>
    </header>
  );
};
