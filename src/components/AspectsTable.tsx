import React, { useState } from "react";
import { AspectData, CelestialBody, HouseData, AnglePoint } from "../types";
import {
  Sparkles,
  Grid,
  List,
  Home,
  Orbit,
  ArrowUpRight,
  ArrowDownRight,
  Search,
  CheckCircle2,
  Copy,
  Check
} from "lucide-react";

interface AspectsTableProps {
  aspects: AspectData[];
  bodies: CelestialBody[];
  houses?: HouseData[];
  angles?: Record<string, AnglePoint>;
}

export const AspectsTable: React.FC<AspectsTableProps> = ({
  aspects,
  bodies,
  houses = [],
  angles = {},
}) => {
  const [viewMode, setViewMode] = useState<"houses" | "planets" | "list" | "matrix">("houses");
  const [natureFilter, setNatureFilter] = useState<"all" | "harmonious" | "dynamic" | "neutral" | "minor">("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "applying" | "separating">("all");
  const [selectedPlanet, setSelectedPlanet] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyText = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const order: Record<string, number> = {
    "Sun": 1, "Moon": 2, "Mercury": 3, "Venus": 4, "Mars": 5,
    "Jupiter": 6, "Saturn": 7, "Uranus": 8, "Neptune": 9, "Pluto": 10
  };

  const getBodyColor = (id: string) => {
    const colors: Record<string, string> = {
      "Sun": "#fbbf24", "Moon": "#38bdf8", "Mercury": "#a78bfa",
      "Venus": "#f472b6", "Mars": "#f87171", "Jupiter": "#60a5fa",
      "Saturn": "#d1d5db", "Uranus": "#2dd4bf", "Neptune": "#818cf8", "Pluto": "#f59e0b"
    };
    return colors[id] || "#ffffff";
  };

  // Filter aspects based on user selections
  const filtered = aspects.filter((asp) => {
    if (natureFilter !== "all" && asp.nature !== natureFilter) return false;
    if (statusFilter === "applying" && !asp.is_applying) return false;
    if (statusFilter === "separating" && asp.is_applying) return false;
    if (selectedPlanet !== "all" && asp.body1_id !== selectedPlanet && asp.body2_id !== selectedPlanet) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const match1 = asp.body1_name_ru.toLowerCase().includes(q) || (asp.body1_sign_ru && asp.body1_sign_ru.toLowerCase().includes(q));
      const match2 = asp.body2_name_ru.toLowerCase().includes(q) || (asp.body2_sign_ru && asp.body2_sign_ru.toLowerCase().includes(q));
      const matchAsp = asp.aspect_name_ru.toLowerCase().includes(q);
      const matchFull = asp.formatted_full_ru?.toLowerCase().includes(q);
      if (!match1 && !match2 && !matchAsp && !matchFull) return false;
    }
    return true;
  });

  // Group aspects by houses (1..12)
  // If a house has no aspects, it will have length 0 and we omit it ("если нет аспекта в доме то не писать ничего")
  const houseAspectGroups: Array<{
    houseNum: number;
    houseData?: HouseData;
    occupants: CelestialBody[];
    aspects: Array<{
      asp: AspectData;
      fromPrimary: boolean;
      displayText: string;
      subjectLabel: string;
      targetLabel: string;
    }>;
  }> = [];

  for (let hNum = 1; hNum <= 12; hNum++) {
    const hData = houses.find((h) => h.number === hNum);
    const occupants = bodies.filter((b) => b.house === hNum);
    const houseAsps: Array<{
      asp: AspectData;
      fromPrimary: boolean;
      displayText: string;
      subjectLabel: string;
      targetLabel: string;
    }> = [];
    const seenAspectKeys = new Set<string>();

    filtered.forEach((asp) => {
      const b1H = asp.body1_house;
      const b2H = asp.body2_house;

      if (b1H === hNum) {
        const key = `${asp.body1_id}-${asp.aspect_id}-${asp.body2_id}`;
        if (!seenAspectKeys.has(key)) {
          seenAspectKeys.add(key);
          const subj = asp.body1_full_label || `${asp.body1_name_ru} в ${asp.body1_house} доме`;
          const targ = asp.body2_full_label || `${asp.body2_name_ru} в ${asp.body2_house} доме`;
          const txt = asp.formatted_full_ru || `${subj} — ${asp.aspect_name_ru} (${asp.aspect_angle}°) — ${targ} | Орбис: ${asp.orb_formatted} [${asp.status_ru}]`;
          houseAsps.push({
            asp,
            fromPrimary: true,
            displayText: txt,
            subjectLabel: subj,
            targetLabel: targ,
          });
        }
      } else if (b2H === hNum) {
        const key = `${asp.body2_id}-${asp.aspect_id}-${asp.body1_id}`;
        if (!seenAspectKeys.has(key)) {
          seenAspectKeys.add(key);
          const subj = asp.body2_full_label || `${asp.body2_name_ru} в ${asp.body2_house} доме`;
          const targ = asp.body1_full_label || `${asp.body1_name_ru} в ${asp.body1_house} доме`;
          const txt = `${subj} — ${asp.aspect_name_ru} (${asp.aspect_angle}°) — ${targ} | Орбис: ${asp.orb_formatted} [${asp.status_ru}]`;
          houseAsps.push({
            asp,
            fromPrimary: false,
            displayText: txt,
            subjectLabel: subj,
            targetLabel: targ,
          });
        }
      }
    });

    // Only add houses that actually have aspects
    if (houseAsps.length > 0) {
      houseAspectGroups.push({
        houseNum: hNum,
        houseData: hData,
        occupants,
        aspects: houseAsps,
      });
    }
  }

  // Group aspects by planet / angle
  const planetAspectGroups: Array<{
    id: string;
    nameRu: string;
    glyph: string;
    house?: number;
    signRu?: string;
    formattedDms?: string;
    aspects: Array<{
      asp: AspectData;
      fromPrimary: boolean;
      displayText: string;
    }>;
  }> = [];

  // Collect distinct objects from aspects
  const distinctObjectIds = Array.from(
    new Set([...filtered.map((a) => a.body1_id), ...filtered.map((a) => a.body2_id)])
  );

  distinctObjectIds.forEach((objId) => {
    const body = bodies.find((b) => b.id === objId);
    const angle = angles[objId];
    const nameRu = body?.name_ru || angle?.name_ru || objId;
    const glyph = body?.glyph || angle?.glyph || "•";
    const house = body?.house || (objId === "ASC" ? 1 : objId === "MC" ? 10 : objId === "IC" ? 4 : objId === "DSC" ? 7 : undefined);
    const signRu = body?.sign_name_ru || angle?.sign_name_ru;
    const formattedDms = body?.formatted_dms || angle?.formatted_dms;

    const objAsps: Array<{
      asp: AspectData;
      fromPrimary: boolean;
      displayText: string;
    }> = [];
    const seen = new Set<string>();

    filtered.forEach((asp) => {
      if (asp.body1_id === objId) {
        const key = `${asp.body1_id}-${asp.aspect_id}-${asp.body2_id}`;
        if (!seen.has(key)) {
          seen.add(key);
          const subj = asp.body1_full_label || asp.body1_name_ru;
          const targ = asp.body2_full_label || asp.body2_name_ru;
          const txt = asp.formatted_full_ru || `${subj} — ${asp.aspect_name_ru} (${asp.aspect_angle}°) — ${targ} | Орбис: ${asp.orb_formatted} [${asp.status_ru}]`;
          objAsps.push({ asp, fromPrimary: true, displayText: txt });
        }
      } else if (asp.body2_id === objId) {
        const key = `${asp.body2_id}-${asp.aspect_id}-${asp.body1_id}`;
        if (!seen.has(key)) {
          seen.add(key);
          const subj = asp.body2_full_label || asp.body2_name_ru;
          const targ = asp.body1_full_label || asp.body1_name_ru;
          const txt = `${subj} — ${asp.aspect_name_ru} (${asp.aspect_angle}°) — ${targ} | Орбис: ${asp.orb_formatted} [${asp.status_ru}]`;
          objAsps.push({ asp, fromPrimary: false, displayText: txt });
        }
      }
    });

    if (objAsps.length > 0) {
      planetAspectGroups.push({
        id: objId,
        nameRu,
        glyph,
        house,
        signRu,
        formattedDms,
        aspects: objAsps,
      });
    }
  });

  // Unique list of aspectable bodies for matrix view
  const matrixBodies = bodies.filter((b) => b.is_aspectable).slice(0, 14);

  // Aspect map for fast matrix lookup (key: "id1-id2")
  const aspectMap = new Map<string, AspectData>();
  aspects.forEach((asp) => {
    aspectMap.set(`${asp.body1_id}-${asp.body2_id}`, asp);
    aspectMap.set(`${asp.body2_id}-${asp.body1_id}`, asp);
  });

  return (
    <div className="bg-slate-900/90 backdrop-blur-md border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span>Аспекты натальной карты (Аспектарий)</span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Полный астрологический расчёт по домам, планетам и угловым точкам со сходимостью
          </p>
        </div>

        {/* View Switcher */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex bg-slate-950 p-0.5 rounded-lg border border-slate-800 text-xs">
            <button
              onClick={() => setViewMode("houses")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md transition font-medium ${
                viewMode === "houses"
                  ? "bg-amber-500 text-slate-950 font-bold shadow-sm"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Home className="w-3.5 h-3.5" />
              <span>По домам</span>
            </button>
            <button
              onClick={() => setViewMode("planets")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md transition font-medium ${
                viewMode === "planets"
                  ? "bg-amber-500 text-slate-950 font-bold shadow-sm"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Orbit className="w-3.5 h-3.5" />
              <span>По планетам</span>
            </button>
            <button
              onClick={() => setViewMode("list")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md transition font-medium ${
                viewMode === "list"
                  ? "bg-amber-500 text-slate-950 font-bold shadow-sm"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>Список ({filtered.length})</span>
            </button>
            <button
              onClick={() => setViewMode("matrix")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md transition font-medium ${
                viewMode === "matrix"
                  ? "bg-amber-500 text-slate-950 font-bold shadow-sm"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Grid className="w-3.5 h-3.5" />
              <span>Матрица</span>
            </button>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      {viewMode !== "matrix" && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-slate-950/60 rounded-xl border border-slate-800 text-xs">
          {/* Quick Search */}
          <div className="relative min-w-[200px] flex-1">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Поиск по планетам, домам, аспектам..."
              className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500"
            />
          </div>

          {/* Nature / Type Filter */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => setNatureFilter("all")}
              className={`px-2.5 py-1 rounded text-xs transition ${
                natureFilter === "all" ? "bg-slate-800 text-white font-semibold" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Все аспекты
            </button>
            <button
              onClick={() => setNatureFilter("harmonious")}
              className={`px-2.5 py-1 rounded text-xs transition ${
                natureFilter === "harmonious"
                  ? "bg-blue-500/20 text-blue-300 font-semibold border border-blue-500/40"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Гармоничные (△ ⚹)
            </button>
            <button
              onClick={() => setNatureFilter("dynamic")}
              className={`px-2.5 py-1 rounded text-xs transition ${
                natureFilter === "dynamic"
                  ? "bg-red-500/20 text-red-300 font-semibold border border-red-500/40"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Напряжённые (□ ☍)
            </button>
            <button
              onClick={() => setNatureFilter("neutral")}
              className={`px-2.5 py-1 rounded text-xs transition ${
                natureFilter === "neutral"
                  ? "bg-amber-500/20 text-amber-300 font-semibold border border-amber-500/40"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Соединения (☌)
            </button>
          </div>

          {/* Dynamic Status Filter */}
          <div className="flex items-center gap-1 bg-slate-900 px-1.5 py-0.5 rounded-lg border border-slate-800">
            <button
              onClick={() => setStatusFilter("all")}
              className={`px-2 py-0.5 rounded text-[11px] font-medium transition ${
                statusFilter === "all" ? "bg-slate-800 text-white" : "text-slate-400"
              }`}
            >
              Все
            </button>
            <button
              onClick={() => setStatusFilter("applying")}
              className={`px-2 py-0.5 rounded text-[11px] font-medium transition ${
                statusFilter === "applying" ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40" : "text-slate-400"
              }`}
            >
              Сходящиеся
            </button>
            <button
              onClick={() => setStatusFilter("separating")}
              className={`px-2 py-0.5 rounded text-[11px] font-medium transition ${
                statusFilter === "separating" ? "bg-indigo-500/20 text-indigo-300 border border-indigo-500/40" : "text-slate-400"
              }`}
            >
              Расходящиеся
            </button>
          </div>
        </div>
      )}

      {/* 1. HOUSE-BY-HOUSE VIEW (Primary User Requirement) */}
      {viewMode === "houses" && (
        <div className="space-y-4">
          {houseAspectGroups.length === 0 ? (
            <div className="text-center py-10 bg-slate-950/40 rounded-xl border border-slate-800 text-slate-400 text-xs">
              Аспектов, соответствующих выбранным фильтрам, не обнаружено.
            </div>
          ) : (
            houseAspectGroups.map((group) => {
              const signName = group.houseData?.sign_name_ru || "";
              const cuspDms = group.houseData?.formatted_dms || "";
              const occupantsList = group.occupants.map((o) => `${o.glyph} ${o.name_ru}${o.is_retrograde ? " (R)" : ""}`);

              return (
                <div
                  key={`house-group-${group.houseNum}`}
                  className="bg-slate-950/70 border border-slate-800 rounded-xl overflow-hidden shadow-sm"
                >
                  {/* House Title Bar */}
                  <div className="px-4 py-3 bg-slate-900/90 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="w-6 h-6 rounded-md bg-amber-500/20 text-amber-300 font-bold text-xs flex items-center justify-center border border-amber-500/30">
                        {group.houseNum}
                      </span>
                      <span className="font-bold text-white text-sm">
                        {group.houseNum} Дом {signName && `в ${signName}`} {cuspDms && `(${cuspDms})`}
                      </span>
                      {group.houseNum === 1 && (
                        <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 font-semibold">
                          ASC Асцендент
                        </span>
                      )}
                      {group.houseNum === 10 && (
                        <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 font-semibold">
                          MC Середина Неба
                        </span>
                      )}
                      {group.houseNum === 4 && (
                        <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 font-semibold">
                          IC Глубина Неба
                        </span>
                      )}
                      {group.houseNum === 7 && (
                        <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 font-semibold">
                          DSC Десцендент
                        </span>
                      )}
                    </div>

                    {occupantsList.length > 0 && (
                      <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                        <span className="text-slate-500">Планеты в доме:</span>
                        <span className="text-slate-200 font-medium">{occupantsList.join(", ")}</span>
                      </div>
                    )}
                  </div>

                  {/* House Aspects List */}
                  <div className="divide-y divide-slate-800/40">
                    {group.aspects
                      .map((item, idx) => ({
                        key: `house-${group.houseNum}-${idx}`,
                        item,
                        asp: item.asp,
                      }))
                      .sort((a, b) => {
                    const order1 = order[a.item.asp.body1_id] || 99;
                    const order2 = order[a.item.asp.body2_id] || 99;
                    const bodyA = order1 < order2 ? a.item.asp.body1_id : a.item.asp.body2_id;
                    const order1B = order[b.item.asp.body1_id] || 99;
                    const order2B = order[b.item.asp.body2_id] || 99;
                    const bodyB = order1B < order2B ? b.item.asp.body1_id : b.item.asp.body2_id;
                    return (order[bodyA] || 99) - (order[bodyB] || 99);
                  })
                  .map(({ key: copyKey, item, asp }) => {
                    const isCopied = copiedId === copyKey;
                    return (
                      <div
                        key={copyKey}
                        className="px-4 py-3 hover:bg-slate-900/40 transition-colors flex flex-wrap items-center justify-between gap-3 text-xs"
                      >
                        {/* Main descriptive sentence */}
                        <div className="flex-1 min-w-[280px]">
                          <div className="flex items-center gap-2 flex-wrap">
                            {/* Subject */}
                            <span className="font-semibold text-slate-100" style={{ color: getBodyColor(asp.body1_id) }}>
                              {item.subjectLabel}
                            </span>

                            {/* Aspect Badge */}
                            <span
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold border"
                              style={{
                                backgroundColor: `${asp.color}15`,
                                borderColor: `${asp.color}40`,
                                color: asp.color,
                              }}
                            >
                              <span className="font-serif">{asp.aspect_glyph}</span>
                              <span>{asp.aspect_name_ru}</span>
                              <span className="text-[9px] opacity-80">{asp.aspect_angle}°</span>
                            </span>

                            {/* Target */}
                            <span className="font-semibold text-slate-200" style={{ color: getBodyColor(asp.body2_id) }}>
                              {item.targetLabel}
                            </span>
                          </div>

                          {/* Full text line matching user's exact sentence style */}
                          <div className="text-[11px] text-slate-400 mt-1 font-mono">
                            {item.displayText}
                          </div>
                        </div>

                        {/* Stats & Actions */}
                        <div className="flex items-center gap-3 shrink-0">
                          {/* Orb */}
                          <div className="text-right">
                            <div className="text-[10px] text-slate-500 uppercase tracking-wider">Орбис</div>
                            <div className="font-mono text-slate-200 text-xs font-semibold">{asp.orb_formatted}</div>
                          </div>

                          {/* Tightness */}
                          <div className="w-16 hidden sm:block">
                            <div className="text-[10px] text-slate-500 text-right">{asp.tightness_pct}%</div>
                            <div className="w-full bg-slate-800 rounded-full h-1.5 mt-0.5 overflow-hidden">
                              <div
                                className="h-full rounded-full"
                                style={{
                                  width: `${asp.tightness_pct}%`,
                                  backgroundColor: asp.color,
                                }}
                              />
                            </div>
                          </div>

                          {/* Applying / Separating badge */}
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[10px] font-semibold border ${
                              asp.is_applying
                                ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/30"
                                : "bg-indigo-500/10 text-indigo-300 border-indigo-500/30"
                            }`}
                          >
                            {asp.is_applying ? (
                              <>
                                <ArrowUpRight className="w-3 h-3 text-emerald-400" />
                                <span>Сходящийся</span>
                              </>
                            ) : (
                              <>
                                <ArrowDownRight className="w-3 h-3 text-indigo-400" />
                                <span>Расходящийся</span>
                              </>
                            )}
                          </span>

                          {/* Copy Button */}
                          <button
                            onClick={() => handleCopyText(item.displayText, copyKey)}
                            className="p-1 rounded hover:bg-slate-800 text-slate-500 hover:text-slate-300 transition"
                            title="Скопировать формулировку аспекта"
                          >
                            {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* 2. GROUPED BY PLANET / OBJECT */}
      {viewMode === "planets" && (
        <div className="space-y-4">
          {planetAspectGroups.length === 0 ? (
            <div className="text-center py-10 bg-slate-950/40 rounded-xl border border-slate-800 text-slate-400 text-xs">
              Аспектов, соответствующих выбранным фильтрам, не обнаружено.
            </div>
          ) : (
            planetAspectGroups.map((pGroup) => (
              <div
                key={`planet-group-${pGroup.id}`}
                className="bg-slate-950/70 border border-slate-800 rounded-xl overflow-hidden shadow-sm"
              >
                {/* Planet Title Bar */}
                <div className="px-4 py-3 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-base font-serif text-amber-400 font-bold">{pGroup.glyph}</span>
                    <span className="font-bold text-white text-sm">{pGroup.nameRu}</span>
                    {pGroup.signRu && pGroup.formattedDms && (
                      <span className="text-xs text-slate-400 font-mono">
                        в {pGroup.signRu} ({pGroup.formattedDms})
                      </span>
                    )}
                    {pGroup.house && (
                      <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                        {pGroup.house} Дом
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-slate-400 font-mono">
                    Аспектов: {pGroup.aspects.length}
                  </span>
                </div>

                {/* Aspects list for planet */}
                <div className="divide-y divide-slate-800/40">
                  {pGroup.aspects
                    .sort((a, b) => {
                      const order1 = order[a.asp.body1_id] || 99;
                      const order2 = order[a.asp.body2_id] || 99;
                      const bodyA = order1 < order2 ? a.asp.body1_id : a.asp.body2_id;
                      const order1B = order[b.asp.body1_id] || 99;
                      const order2B = order[b.asp.body2_id] || 99;
                      const bodyB = order1B < order2B ? b.asp.body1_id : b.asp.body2_id;
                      return (order[bodyA] || 99) - (order[bodyB] || 99);
                    })
                    .map((item, idx) => {
                    const asp = item.asp;
                    const copyKey = `planet-${pGroup.id}-${idx}`;
                    const isCopied = copiedId === copyKey;

                    return (
                      <div
                        key={copyKey}
                        className="px-4 py-3 hover:bg-slate-900/40 transition-colors flex flex-wrap items-center justify-between gap-3 text-xs"
                      >
                        <div className="flex-1 min-w-[280px]">
                          <div className="font-mono text-slate-200 text-xs">
                             <span style={{ color: getBodyColor(asp.body1_id) }}>{asp.body1_name_ru}</span>
                             <span> {asp.aspect_glyph} </span>
                             <span style={{ color: getBodyColor(asp.body2_id) }}>{asp.body2_name_ru}</span>
                             <span> {asp.aspect_name_ru} ({asp.aspect_angle}°) </span>
                             <span className="text-slate-500">| Орбис: {asp.orb_formatted}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold border ${
                              asp.is_applying
                                ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/30"
                                : "bg-indigo-500/10 text-indigo-300 border-indigo-500/30"
                            }`}
                          >
                            {asp.is_applying ? "Сходящийся" : "Расходящийся"}
                          </span>
                          <button
                            onClick={() => handleCopyText(item.displayText, copyKey)}
                            className="p-1 rounded hover:bg-slate-800 text-slate-500 hover:text-slate-300 transition"
                            title="Скопировать"
                          >
                            {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* 3. STRUCTURED TABLE VIEW */}
      {viewMode === "list" && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 font-semibold uppercase text-[10px] tracking-wider">
                <th className="pb-3 pl-2">Объект 1</th>
                <th className="pb-3 text-center">Аспект</th>
                <th className="pb-3">Объект 2</th>
                <th className="pb-3">Орбис</th>
                <th className="pb-3">Точность (%)</th>
                <th className="pb-3 pr-2">Статус (Сходимость)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {filtered.map((asp, idx) => (
                <tr key={`aspect-${idx}`} className="hover:bg-slate-800/40 transition-colors">
                  {/* Body 1 */}
                  <td className="py-2.5 pl-2 font-medium text-slate-200">
                    <div className="flex items-center gap-1.5">
                      <span className="text-base font-serif text-amber-400">{asp.body1_glyph}</span>
                      <span>{asp.body1_name_ru}</span>
                      {asp.body1_house && (
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-400 font-mono">
                          {asp.body1_house}Д
                        </span>
                      )}
                    </div>
                  </td>

                  {/* Aspect */}
                  <td className="py-2.5 text-center">
                    <span
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-medium text-xs border"
                      style={{
                        backgroundColor: `${asp.color}15`,
                        borderColor: `${asp.color}40`,
                        color: asp.color,
                      }}
                    >
                      <span className="text-sm font-serif font-bold">{asp.aspect_glyph}</span>
                      <span>{asp.aspect_name_ru}</span>
                      <span className="text-[10px] opacity-75">({asp.aspect_angle}°)</span>
                    </span>
                  </td>

                  {/* Body 2 */}
                  <td className="py-2.5 font-medium text-slate-200">
                    <div className="flex items-center gap-1.5">
                      <span className="text-base font-serif text-amber-400">{asp.body2_glyph}</span>
                      <span>{asp.body2_name_ru}</span>
                      {asp.body2_house && (
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-400 font-mono">
                          {asp.body2_house}Д
                        </span>
                      )}
                    </div>
                  </td>

                  {/* Orb */}
                  <td className="py-2.5 font-mono text-slate-200">{asp.orb_formatted}</td>

                  {/* Tightness */}
                  <td className="py-2.5">
                    <div className="flex items-center gap-2">
                      <div className="w-16 bg-slate-800 rounded-full h-1.5 overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${asp.tightness_pct}%`,
                            backgroundColor: asp.color,
                          }}
                        />
                      </div>
                      <span className="font-mono text-[11px] text-slate-400">{asp.tightness_pct}%</span>
                    </div>
                  </td>

                  {/* Applying / Separating */}
                  <td className="py-2.5 pr-2">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold ${
                        asp.is_applying
                          ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                          : "bg-indigo-500/20 text-indigo-300 border border-indigo-500/30"
                      }`}
                    >
                      {asp.is_applying ? (
                        <>
                          <ArrowUpRight className="w-3 h-3" /> Сходящийся
                        </>
                      ) : (
                        <>
                          <ArrowDownRight className="w-3 h-3" /> Расходящийся
                        </>
                      )}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 4. ASPECT MATRIX VIEW */}
      {viewMode === "matrix" && (
        <div className="overflow-x-auto p-2 bg-slate-950/60 rounded-xl border border-slate-800">
          <table className="w-full border-collapse text-center text-xs">
            <thead>
              <tr>
                <th className="p-2 border border-slate-800 bg-slate-900/80"></th>
                {matrixBodies.map((b) => (
                  <th
                    key={`th-${b.id}`}
                    className="p-1.5 border border-slate-800 bg-slate-900/80 text-amber-400 font-serif text-sm font-bold min-w-[36px]"
                    title={b.name_ru}
                  >
                    {b.glyph}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {matrixBodies.map((rowBody, rowIndex) => (
                <tr key={`row-${rowBody.id}`}>
                  <th
                    className="p-1.5 border border-slate-800 bg-slate-900/80 text-amber-400 font-serif text-sm font-bold text-left flex items-center gap-1 min-w-[70px]"
                    title={rowBody.name_ru}
                  >
                    <span>{rowBody.glyph}</span>
                    <span className="text-[10px] font-sans font-normal text-slate-300 truncate">{rowBody.name_ru}</span>
                  </th>
                  {matrixBodies.map((colBody, colIndex) => {
                    if (colIndex > rowIndex) {
                      return <td key={`cell-${colBody.id}-${rowBody.id}`} className="border border-slate-800/30 bg-slate-950/20" />;
                    }
                    if (colIndex === rowIndex) {
                      return (
                        <td key={`cell-${colBody.id}-${rowBody.id}`} className="border border-slate-800 bg-slate-800/40 text-slate-600 font-mono text-[10px]">
                          —
                        </td>
                      );
                    }

                    const asp = aspectMap.get(`${rowBody.id}-${colBody.id}`);
                    if (!asp) {
                      return (
                        <td key={`cell-${colBody.id}-${rowBody.id}`} className="border border-slate-800/50 hover:bg-slate-800/30" />
                      );
                    }

                    return (
                      <td
                        key={`cell-${colBody.id}-${rowBody.id}`}
                        className="border border-slate-800/80 p-1 hover:bg-slate-800/80 cursor-pointer transition-colors"
                        title={`${asp.body1_name_ru} ${asp.aspect_name_ru} ${asp.body2_name_ru} (Орб: ${asp.orb_formatted}, ${asp.status_ru})`}
                      >
                        <div className="flex flex-col items-center justify-center">
                          <span className="font-serif font-bold text-sm leading-none" style={{ color: asp.color }}>
                            {asp.aspect_glyph}
                          </span>
                          <span className="font-mono text-[9px] text-slate-400 leading-none mt-0.5">
                            {asp.orb_deg.toFixed(1)}°
                          </span>
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
