"""
AstroCalc Text Formatter Module
Generates precise standardized astrological text outputs, structured tables,
and copy-ready plain text reports (Russian standardized format).
"""

from typing import Dict, Any, List

def format_natal_chart_text(chart_data: Dict[str, Any], lang: str = "ru") -> str:
    """
    Builds a clean, human-readable astrological text report conforming strictly
    to standard astrological format specifications in Russian.
    """
    inp = chart_data["input_params"]
    time_info = chart_data["time_data"]
    houses_info = chart_data["houses_data"]
    angles = chart_data["angles"]
    bodies = chart_data["celestial_bodies"]
    aspects = chart_data["aspects"]
    ephe = chart_data["ephemeris_info"]
    
    lines = []
    
    # Header
    lines.append("=" * 60)
    lines.append("НАТАЛЬНАЯ КАРТА (NATAL CHART)")
    lines.append("=" * 60)
    loc_str = ", ".join(p for p in [inp.get("city_name", ""), inp.get("region_name", ""), inp.get("country_name", "")] if p and p != "—") or "Не указан"
    utc_off_raw = time_info.get("utc_offset_formatted", "+00:00")
    utc_off_clean = utc_off_raw.replace("+0", "+").replace("-0", "-")
    if utc_off_clean.endswith(":00"):
        utc_off_clean = utc_off_clean[:-3]
    lines.append(f"Дата и время рождения: {time_info['local_datetime_str']} (UTC {utc_off_clean})")
    lines.append(f"Время UTC:             {time_info['utc_datetime_str']}")
    lines.append(f"Город:                 {loc_str}")
    lines.append(f"Географические коорд.: {inp['latitude_formatted']}, {inp['longitude_formatted']}")
    lines.append(f"Юлианский день (UT):   {time_info['julian_day_ut']:.6f} (JD ET: {time_info['julian_day_et']:.6f}, ΔT = {time_info['delta_t_seconds']:.2f}с)")
    lines.append(f"Звёздное время (LST):  {time_info['lst_formatted']} (GST: {time_info['gst_formatted']})")
    lines.append(f"Система домов:         {houses_info['house_system_name']}")
    lines.append(f"Тип карты:             {chart_data['sect']}")
    lines.append(f"Эфемеридное ядро:      {ephe['engine']} v{ephe['version']}")
    lines.append("")
    
    # Celestial Bodies
    lines.append("-" * 60)
    lines.append("ПОЛОЖЕНИЯ ПЛАНЕТ И НЕБЕСНЫХ ТЕЛ:")
    lines.append("-" * 60)
    for b in bodies:
        status_tag = f" [{b['motion_symbol']}]" if b['is_retrograde'] else ""
        speed_str = f", Скорость: {b['speed_formatted']}" if b['speed_deg_day'] is not None else ""
        rel_spd = f" ({b['relative_speed_ru']})" if b['relative_speed_ru'] and b['speed_deg_day'] is not None else ""
        line = f"{b['name_ru']} в {b['sign_name_ru']} {b['formatted_dms']}, в {b['house']} Доме{status_tag}{speed_str}{rel_spd}"
        lines.append(line)
    lines.append("")
    
    # Angles
    lines.append("-" * 60)
    lines.append("КАРДИНАЛЬНЫЕ ТОЧКИ И УГЛЫ КАРТЫ:")
    lines.append("-" * 60)
    for key in ["ASC", "DSC", "MC", "IC", "Vertex", "EastPoint"]:
        if key in angles:
            ang = angles[key]
            lines.append(f"{ang['name_ru']:24}: {ang['sign_name_ru']} {ang['formatted_dms']} (Абс: {ang['longitude']:.4f}°)")
    lines.append("")
    
    # Houses
    lines.append("-" * 60)
    lines.append(f"КУСПИДЫ 12 ДОМОВ ({houses_info['house_system_name']}):")
    lines.append("-" * 60)
    for h in houses_info["houses"]:
        occ_str = ""
        if h["planets"]:
            occ_names = [f"{p['glyph']} {p['name_ru']}" for p in h["planets"]]
            occ_str = f"  -> Планеты в доме: {', '.join(occ_names)}"
        lines.append(f"{h['number']:2d} Дом: {h['sign_name_ru']:12} {h['formatted_dms']:12} (Протяжённость: {h['span_degrees']:.2f}°){occ_str}")
    lines.append("")
    
    # Aspects
    lines.append("-" * 60)
    lines.append(f"АСПЕКТЫ КАРТЫ ПО ДОМАМ И ОБЪЕКТАМ (Всего: {len(aspects)}):")
    lines.append("-" * 60)
    if not aspects:
        lines.append("Аспектов в пределах заданных орбисов не обнаружено.")
    else:
        # Group aspects by house (1 to 12)
        for h_num in range(1, 13):
            # Aspects where body1 is in this house or body2 is in this house
            house_aspects = []
            seen_keys = set()
            for asp in aspects:
                b1_h = asp.get("body1_house")
                b2_h = asp.get("body2_house")
                if b1_h == h_num:
                    key = f"{asp['body1_id']}-{asp['aspect_id']}-{asp['body2_id']}"
                    if key not in seen_keys:
                        seen_keys.add(key)
                        house_aspects.append(asp.get("formatted_full_ru") or asp.get("formatted_text_ru"))
                elif b2_h == h_num:
                    # Inverted perspective for this house
                    key = f"{asp['body2_id']}-{asp['aspect_id']}-{asp['body1_id']}"
                    if key not in seen_keys:
                        seen_keys.add(key)
                        b2_lbl = asp.get("body2_full_label") or asp.get("body2_name_ru")
                        b1_lbl = asp.get("body1_full_label") or asp.get("body1_name_ru")
                        asp_ru = asp.get("aspect_name_ru")
                        ang = int(asp.get("aspect_angle", 0))
                        orb = asp.get("orb_formatted")
                        st = asp.get("status_ru")
                        inv_str = f"{b2_lbl} — {asp_ru} ({ang}°) — {b1_lbl} | Орбис: {orb} [{st}]"
                        house_aspects.append(inv_str)
            
            # Only display house if it contains aspects ("если нет аспекта в доме то не писать ничего")
            if house_aspects:
                lines.append(f"\n[ ДОМ {h_num} ]")
                for h_asp in house_aspects:
                    lines.append(f"  • {h_asp}")

        lines.append("\n" + "-" * 60)
        lines.append("ПОЛНЫЙ СПИСОК АСПЕКТОВ:")
        lines.append("-" * 60)
        for asp in aspects:
            if "formatted_full_ru" in asp:
                lines.append(f"  • {asp['formatted_full_ru']}")
            else:
                lines.append(
                    f"{asp['body1_glyph']} {asp['body1_name_ru']:15} {asp['aspect_glyph']} {asp['aspect_name_ru']:14} "
                    f"{asp['body2_glyph']} {asp['body2_name_ru']:15} | Орб: {asp['orb_formatted']:8} "
                    f"[{asp['status_ru']}]"
                )
    lines.append("")
    
    # Speeds summary
    lines.append("-" * 60)
    lines.append("СКОРОСТИ И НАПРАВЛЕНИЯ ДВИЖЕНИЯ:")
    lines.append("-" * 60)
    for b in bodies:
        if b['speed_deg_day'] is not None:
            lines.append(
                f"{b['glyph']} {b['name_ru']:15}: {b['speed_formatted']:12} ({b['motion_status_ru']:12}) | {b['relative_speed_ru']}"
            )
    lines.append("=" * 60)
    
    return "\n".join(lines)
