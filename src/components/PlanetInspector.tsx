import React from "react";
import { CelestialBody, AspectData } from "../types";
import { X, Sparkles, Compass, Activity, ArrowUpRight, ArrowDownRight, Minus } from "lucide-react";

interface PlanetInspectorProps {
  body: CelestialBody | null;
  aspects: AspectData[];
  onClose: () => void;
  onSelectBody: (body: CelestialBody | null) => void;
  allBodies: CelestialBody[];
}

export const PlanetInspector: React.FC<PlanetInspectorProps> = ({
  body,
  aspects,
  onClose,
  onSelectBody,
  allBodies,
}) => {
  if (!body) return null;

  // Filter aspects for this specific planet
  const planetAspects = aspects.filter((a) => a.body1_id === body.id || a.body2_id === body.id);

  return (
    <div className="bg-slate-900/95 backdrop-blur-md border border-amber-500/40 rounded-2xl p-5 shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-200">
      <div className="flex items-center justify-between pb-3 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center font-serif text-2xl text-amber-400">
            {body.glyph}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-bold text-white">{body.name_ru}</h3>
              <span className="text-xs text-slate-400 font-normal">({body.name_en})</span>
              {body.is_retrograde && (
                <span className="px-2 py-0.5 rounded bg-red-500/20 text-red-300 border border-red-500/30 text-[10px] font-bold">
                  Ретроградное (℞)
                </span>
              )}
            </div>
            <p className="text-xs text-amber-400 font-medium">
              {body.sign_name_ru} ({body.sign_glyph}) {body.formatted_dms} • {body.house} Дом
            </p>
          </div>
        </div>

        <button
          onClick={onClose}
          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="bg-slate-950/70 border border-slate-800 p-3 rounded-xl">
          <span className="text-slate-500 block text-[11px]">Абсолютный градус</span>
          <span className="font-mono font-bold text-slate-200 text-sm mt-0.5 block">
            {body.longitude.toFixed(4)}°
          </span>
        </div>

        <div className="bg-slate-950/70 border border-slate-800 p-3 rounded-xl">
          <span className="text-slate-500 block text-[11px]">Эклиптическая широта</span>
          <span className="font-mono font-bold text-slate-200 text-sm mt-0.5 block">
            {body.latitude ? `${body.latitude.toFixed(4)}°` : "0.0000°"}
          </span>
        </div>

        <div className="bg-slate-950/70 border border-slate-800 p-3 rounded-xl">
          <span className="text-slate-500 block text-[11px]">Суточная скорость</span>
          <span className="font-mono font-bold text-slate-200 text-sm mt-0.5 block">
            {body.speed_formatted}
          </span>
        </div>

        <div className="bg-slate-950/70 border border-slate-800 p-3 rounded-xl">
          <span className="text-slate-500 block text-[11px]">Динамика скорости</span>
          <span className="font-bold text-amber-300 text-sm mt-0.5 block">
            {body.relative_speed_ru}
          </span>
        </div>
      </div>

      {/* Aspects List */}
      <div>
        <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-2 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          <span>Аспекты с другими планетами ({planetAspects.length})</span>
        </h4>

        {planetAspects.length === 0 ? (
          <p className="text-xs text-slate-500 italic">Нет активных аспектов в пределах установленных орбисов.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
            {planetAspects.map((asp, idx) => {
              const otherBodyId = asp.body1_id === body.id ? asp.body2_id : asp.body1_id;
              const otherBodyName = asp.body1_id === body.id ? asp.body2_name_ru : asp.body1_name_ru;
              const otherBodyGlyph = asp.body1_id === body.id ? asp.body2_glyph : asp.body1_glyph;

              return (
                <div
                  key={`planet-asp-${idx}`}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-xs hover:border-slate-700 transition"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-serif text-base" style={{ color: asp.color }}>
                      {asp.aspect_glyph}
                    </span>
                    <div>
                      <div className="font-semibold text-slate-200 flex items-center gap-1">
                        <span>{asp.aspect_name_ru}</span>
                        <span className="text-slate-400">к</span>
                        <span className="text-amber-400 font-serif">{otherBodyGlyph}</span>
                        <span>{otherBodyName}</span>
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono">
                        Орб: {asp.orb_formatted} ({asp.tightness_pct}%)
                      </div>
                    </div>
                  </div>

                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                      asp.is_applying ? "bg-emerald-500/20 text-emerald-300" : "bg-indigo-500/20 text-indigo-300"
                    }`}
                  >
                    {asp.status_ru}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
