import React from "react";
import { NatalChartResult } from "../types";
import { Sparkles, Compass, Clock, MapPin, Sun, Moon, Shield } from "lucide-react";

interface AstroSummaryCardProps {
  data: NatalChartResult;
}

export const AstroSummaryCard: React.FC<AstroSummaryCardProps> = ({ data }) => {
  const { input_params, time_data, celestial_bodies, angles, is_day_chart, sect } = data;

  const sun = celestial_bodies.find((b) => b.id === "Sun");
  const moon = celestial_bodies.find((b) => b.id === "Moon");
  const asc = angles["ASC"];
  const mc = angles["MC"];

  return (
    <div className="bg-slate-900/90 backdrop-blur-md border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
      {/* Top row: The Big 3 / Key astrological anchors */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* Sun */}
        {sun && (
          <div className="p-3.5 rounded-xl bg-gradient-to-br from-amber-500/10 to-transparent border border-amber-500/30 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center font-serif text-2xl font-bold">
              ☉
            </div>
            <div>
              <span className="text-[11px] text-amber-400 font-semibold uppercase tracking-wider block">
                Солнце (Sun)
              </span>
              <div className="font-bold text-sm text-white flex items-center gap-1.5 mt-0.5">
                <span>{sun.sign_glyph}</span>
                <span>{sun.sign_name_ru}</span>
                <span className="font-mono text-xs text-amber-200">
                  {sun.degree_in_sign}°{String(sun.minute_in_sign).padStart(2, "0")}&apos;
                </span>
              </div>
              <span className="text-[10px] text-slate-400 block mt-0.5">
                {sun.house} Дом • {sun.relative_speed_ru}
              </span>
            </div>
          </div>
        )}

        {/* Moon */}
        {moon && (
          <div className="p-3.5 rounded-xl bg-gradient-to-br from-sky-500/10 to-transparent border border-sky-500/30 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-500/20 text-sky-400 flex items-center justify-center font-serif text-2xl font-bold">
              ☽
            </div>
            <div>
              <span className="text-[11px] text-sky-400 font-semibold uppercase tracking-wider block">
                Луна (Moon)
              </span>
              <div className="font-bold text-sm text-white flex items-center gap-1.5 mt-0.5">
                <span>{moon.sign_glyph}</span>
                <span>{moon.sign_name_ru}</span>
                <span className="font-mono text-xs text-sky-200">
                  {moon.degree_in_sign}°{String(moon.minute_in_sign).padStart(2, "0")}&apos;
                </span>
              </div>
              <span className="text-[10px] text-slate-400 block mt-0.5">
                {moon.house} Дом • {moon.relative_speed_ru}
              </span>
            </div>
          </div>
        )}

        {/* Ascendant */}
        {asc && (
          <div className="p-3.5 rounded-xl bg-gradient-to-br from-indigo-500/10 to-transparent border border-indigo-500/30 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-serif text-lg font-bold">
              ASC
            </div>
            <div>
              <span className="text-[11px] text-indigo-400 font-semibold uppercase tracking-wider block">
                Асцендент (ASC)
              </span>
              <div className="font-bold text-sm text-white flex items-center gap-1.5 mt-0.5">
                <span>{asc.sign_glyph}</span>
                <span>{asc.sign_name_ru}</span>
                <span className="font-mono text-xs text-indigo-200">
                  {asc.degree_in_sign}°{String(asc.minute_in_sign).padStart(2, "0")}&apos;
                </span>
              </div>
              <span className="text-[10px] text-slate-400 block mt-0.5">
                Восходящий знак (1 Дом)
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Astronomical & Ephemeris Telemetry Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5 pt-3 border-t border-slate-800/80 text-[11px]">
        <div className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800/80">
          <span className="text-slate-500 block text-[10px]">Дата & Время UTC</span>
          <span className="font-mono font-medium text-slate-200 block mt-0.5">
            {time_data.utc_datetime_str.replace("T", " ")}
          </span>
        </div>

        <div className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800/80">
          <span className="text-slate-500 block text-[10px]">Координаты</span>
          <span className="font-mono font-medium text-slate-200 block mt-0.5">
            {input_params.latitude_formatted}, {input_params.longitude_formatted}
          </span>
        </div>
        {input_params.region_name && (
          <div className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800/80">
            <span className="text-slate-500 block text-[10px]">Город</span>
            <span className="font-mono font-medium text-slate-200 block mt-0.5">
              {input_params.city_name}{input_params.region_name ? `, ${input_params.region_name}` : ''}, {input_params.country_name}
            </span>
          </div>
        )}

        <div className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800/80">
          <span className="text-slate-500 block text-[10px]">Julian Day (UT)</span>
          <span className="font-mono font-medium text-amber-300 block mt-0.5">
            {time_data.julian_day_ut.toFixed(5)}
          </span>
        </div>

        <div className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800/80">
          <span className="text-slate-500 block text-[10px]">Звёздное время (LST)</span>
          <span className="font-mono font-medium text-slate-200 block mt-0.5">
            {time_data.lst_formatted}
          </span>
        </div>

        <div className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800/80">
          <span className="text-slate-500 block text-[10px]">Поправка ΔT (ET - UT)</span>
          <span className="font-mono font-medium text-slate-200 block mt-0.5">
            +{time_data.delta_t_seconds.toFixed(2)} сек
          </span>
        </div>

        <div className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800/80">
          <span className="text-slate-500 block text-[10px]">Секта карты (День/Ночь)</span>
          <span className="font-medium text-amber-400 block mt-0.5">
            {is_day_chart ? "☉ Дневная карта" : "☽ Ночная карта"}
          </span>
        </div>
      </div>
    </div>
  );
};
