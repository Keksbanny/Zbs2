"""
AstroCalc Directions Module (Символические и Дирекции Солнечной Дуги)
Rigorous astronomical and astrological calculations for Directions (Символические дирекции 1°=1 год, Дирекции Солнечной дуги, Дуга Найбода)
using Swiss Ephemeris.
"""

from typing import Dict, Any, List, Optional
import math
import swisseph as swe
from .constants import (
    OBJECT_METADATA,
    ZODIAC_SIGNS,
    HOUSE_SYSTEMS,
    ASPECTS_DEFINITION,
    RUSSIAN_ZODIAC_PREPOSITIONAL,
    OBJECTS_GRAMMAR_RU
)
from .ephemeris import init_ephemeris
from .time_utils import (
    resolve_datetime_and_utc,
    parse_coordinate_string,
    format_coordinate_dms,
    deg_to_zodiac_dms,
    format_deg_to_dms
)
from .houses import get_house_for_longitude
from .aspects import calculate_angular_separation

TROPICAL_YEAR_DAYS = 365.24219879
NAIBOD_ARC_PER_YEAR = 360.0 / 365.24219879 # 0.985647 degrees / year (59'08")

def format_deg_min_short(deg_val: float) -> str:
    _, d, m, s, _ = deg_to_zodiac_dms(deg_val)
    if s >= 30:
        m += 1
        if m >= 60:
            m = 0
            d += 1
    return f"{d}°{m:02d}'"

def format_orb_short(orb_deg: float) -> str:
    d = int(orb_deg)
    m = int(round((orb_deg - d) * 60.0))
    if m >= 60:
        m = 0
        d += 1
    return f"{d}°{m:02d}'"

def format_dir_aspect_sentence_ru(
    dir_id: str,
    dir_lon: float,
    aspect_id: str,
    natal_id: str,
    natal_lon: float,
    orb_deg: float
) -> str:
    p_info = OBJECTS_GRAMMAR_RU.get(dir_id, {})
    p_name = p_info.get("prog_nominative", f"Дирекционный {dir_id}").replace("Прогрессивн", "Дирекционн").replace("Прогр.", "Дирекц.")
    if "House" in dir_id or "Дом" in dir_id:
        p_name = f"Дирекционный куспид {dir_id}"
    elif dir_id in ("ASC", "DSC", "MC", "IC", "Vertex"):
        p_name = f"Дирекционный {dir_id}"

    p_sign_idx, _, _, _, _ = deg_to_zodiac_dms(dir_lon)
    p_sign_prep = RUSSIAN_ZODIAC_PREPOSITIONAL[p_sign_idx]
    p_deg_str = format_deg_min_short(dir_lon)

    n_info = OBJECTS_GRAMMAR_RU.get(natal_id, {})
    n_sign_idx, _, _, _, _ = deg_to_zodiac_dms(natal_lon)
    n_sign_prep = RUSSIAN_ZODIAC_PREPOSITIONAL[n_sign_idx]
    n_deg_str = format_deg_min_short(natal_lon)

    if aspect_id == "conjunction":
        n_phrase = n_info.get("natal_instrumental", f"натальным {natal_id}")
        asp_str = f"соединение с {n_phrase}"
    elif aspect_id == "opposition":
        n_phrase = n_info.get("natal_dative", f"натальному {natal_id}")
        asp_str = f"оппозиция {n_phrase}"
    elif aspect_id == "trine":
        n_phrase = n_info.get("natal_genitive", f"натального {natal_id}")
        asp_str = f"тригон {n_phrase}"
    elif aspect_id == "square":
        n_phrase = n_info.get("natal_genitive", f"натального {natal_id}")
        asp_str = f"квадрат {n_phrase}"
    elif aspect_id == "sextile":
        n_phrase = n_info.get("natal_genitive", f"натального {natal_id}")
        asp_str = f"секстиль {n_phrase}"
    else:
        n_phrase = n_info.get("natal_genitive", f"натального {natal_id}")
        asp_str = f"{aspect_id} {n_phrase}"

    orb_str = format_orb_short(orb_deg)
    return f"{p_name} {p_sign_prep} {p_deg_str} {asp_str} {n_sign_prep} {n_deg_str} (орб: {orb_str})"

def calculate_directions(
    natal_chart: Dict[str, Any],
    target_date: str,
    target_time: str = "12:00:00",
    target_latitude: Optional[Any] = None,
    target_longitude: Optional[Any] = None,
    target_city: str = "",
    target_country: str = "",
    target_timezone_str: str = "",
    direction_method: str = "symbolic_degree", # "symbolic_degree" (1°=1y), "solar_arc_lon", "solar_arc_ra", "naibod"
    max_aspect_orb: float = 1.0,
    include_minor_aspects: bool = False,
    custom_orbs: Optional[Dict[str, float]] = None
) -> Dict[str, Any]:
    """
    Calculates Primary/Symbolic Directions for a given natal chart at a target date.
    Methods:
    - symbolic_degree: 1° 00' 00" per tropical year
    - solar_arc_lon: True secondary progressed Sun elongation (Solar Arc in Longitude)
    - solar_arc_ra: Solar Arc in Right Ascension
    - naibod: Naibod Arc (59'08.33" per year = 0.985647°/year)
    """
    init_ephemeris()

    natal_inp = natal_chart["input_params"]
    natal_time = natal_chart["time_data"]
    natal_houses = natal_chart["houses_data"]
    natal_angles = natal_chart["angles"]
    natal_bodies = natal_chart["celestial_bodies"]
    natal_raw_cusps = natal_houses["raw_cusps"]
    house_sys_code = natal_inp.get("house_system", "P")

    # Target coordinates
    if target_latitude is not None and target_longitude is not None and str(target_latitude).strip() != "":
        tgt_lat = parse_coordinate_string(target_latitude, is_lat=True)
        tgt_lon = parse_coordinate_string(target_longitude, is_lat=False)
        tgt_city = target_city or natal_inp.get("city_name", "")
        tgt_country = target_country or natal_inp.get("country_name", "")
        tgt_tz = target_timezone_str or natal_inp.get("timezone_str", "")
    else:
        tgt_lat = natal_inp["latitude"]
        tgt_lon = natal_inp["longitude"]
        tgt_city = natal_inp.get("city_name", "")
        tgt_country = natal_inp.get("country_name", "")
        tgt_tz = natal_inp.get("timezone_str", "")

    # Target JD
    target_time_data = resolve_datetime_and_utc(
        birth_date=target_date,
        birth_time=target_time or "12:00:00",
        timezone_str=tgt_tz,
        lat=tgt_lat,
        lon=tgt_lon
    )
    jd_target_ut = target_time_data["julian_day_ut"]
    jd_natal_ut = natal_time["julian_day_ut"]

    delta_days = jd_target_ut - jd_natal_ut
    elapsed_years = delta_days / TROPICAL_YEAR_DAYS

    total_days_abs = abs(delta_days)
    age_years = int(total_days_abs // TROPICAL_YEAR_DAYS)
    rem_days = total_days_abs % TROPICAL_YEAR_DAYS
    age_months = int(rem_days // (TROPICAL_YEAR_DAYS / 12.0))
    age_days = int(rem_days % (TROPICAL_YEAR_DAYS / 12.0))
    age_formatted = f"{age_years} л. {age_months} мес. {age_days} дн."

    # Determine Direction Arc
    ephe_flags_ecl = swe.FLG_SWIEPH | swe.FLG_SPEED
    ephe_flags_eq = swe.FLG_SWIEPH | swe.FLG_SPEED | swe.FLG_EQUATORIAL

    if direction_method == "solar_arc_lon":
        # Progressed Sun longitude arc
        jd_prog_ut = jd_natal_ut + (delta_days / TROPICAL_YEAR_DAYS)
        res_nat_sun, _ = swe.calc_ut(jd_natal_ut, swe.SUN, ephe_flags_ecl)
        res_prog_sun, _ = swe.calc_ut(jd_prog_ut, swe.SUN, ephe_flags_ecl)
        dir_arc_deg = (res_prog_sun[0] - res_nat_sun[0]) % 360.0
        method_name_ru = "Дирекции солнечной дуги по долготе (Solar Arc Lon)"
        arc_rate_yearly = dir_arc_deg / elapsed_years if elapsed_years > 0 else 0.9856
    elif direction_method == "solar_arc_ra":
        # Solar Arc in Right Ascension
        jd_prog_ut = jd_natal_ut + (delta_days / TROPICAL_YEAR_DAYS)
        res_nat_sun_eq, _ = swe.calc_ut(jd_natal_ut, swe.SUN, ephe_flags_eq)
        res_prog_sun_eq, _ = swe.calc_ut(jd_prog_ut, swe.SUN, ephe_flags_eq)
        dir_arc_deg = (res_prog_sun_eq[0] - res_nat_sun_eq[0]) % 360.0
        method_name_ru = "Дирекции солнечной дуги по прямому восхождению (Solar Arc RA)"
        arc_rate_yearly = dir_arc_deg / elapsed_years if elapsed_years > 0 else 0.9856
    elif direction_method == "naibod":
        # Naibod Arc (59'08" / year)
        dir_arc_deg = elapsed_years * NAIBOD_ARC_PER_YEAR
        method_name_ru = "Дирекции дуги Найбода (59'08\" за год)"
        arc_rate_yearly = NAIBOD_ARC_PER_YEAR
    else:
        # Standard Symbolic Directions: 1 degree per 1 tropical year (1° = 1 год)
        dir_arc_deg = elapsed_years * 1.0
        method_name_ru = "Символические дирекции (1° = 1 год жизни)"
        arc_rate_yearly = 1.0

    dir_arc_formatted = format_deg_to_dms(dir_arc_deg)

    # 1. Advance all 12 House Cusps & Angles by dir_arc_deg
    dir_raw_cusps = [(c + dir_arc_deg) % 360.0 for c in natal_raw_cusps]
    
    dir_houses_list: List[Dict[str, Any]] = []
    for i in range(12):
        house_num = i + 1
        cusp_deg = dir_raw_cusps[i] % 360.0
        next_cusp_deg = dir_raw_cusps[(i + 1) % 12] % 360.0
        span = (next_cusp_deg - cusp_deg) % 360.0
        if span == 0.0:
            span = 30.0

        sign_idx, d, m, s, formatted = deg_to_zodiac_dms(cusp_deg)
        sign_info = ZODIAC_SIGNS[sign_idx]

        dir_houses_list.append({
            "number": house_num,
            "cusp_longitude": cusp_deg,
            "next_cusp_longitude": next_cusp_deg,
            "span_degrees": round(span, 4),
            "sign_index": sign_idx,
            "sign_name_en": sign_info["name_en"],
            "sign_name_ru": sign_info["name_ru"],
            "sign_glyph": sign_info["glyph"],
            "degree_in_sign": d,
            "minute_in_sign": m,
            "second_in_sign": s,
            "formatted_dms": formatted,
            "formatted_text": f"{house_num} House (D): {sign_info['name_en']} {formatted}",
            "formatted_text_ru": f"{house_num} Дом (D): {sign_info['name_ru']} {formatted}",
            "planets": [],
            "planet_count": 0,
        })

    def build_dir_angle_dict(id_str: str, name_en: str, name_ru: str, natal_deg: float) -> Dict[str, Any]:
        deg_val = (natal_deg + dir_arc_deg) % 360.0
        sign_idx, d, m, s, formatted = deg_to_zodiac_dms(deg_val)
        sign_info = ZODIAC_SIGNS[sign_idx]
        return {
            "id": id_str,
            "name_en": f"{name_en} (D)",
            "name_ru": f"{name_ru} (D)",
            "glyph": id_str,
            "longitude": deg_val,
            "sign_index": sign_idx,
            "sign_name_en": sign_info["name_en"],
            "sign_name_ru": sign_info["name_ru"],
            "sign_glyph": sign_info["glyph"],
            "degree_in_sign": d,
            "minute_in_sign": m,
            "second_in_sign": s,
            "formatted_dms": formatted,
            "formatted_text": f"{sign_info['name_en']} {formatted}",
            "formatted_text_ru": f"{sign_info['name_ru']} {formatted}",
        }

    dir_angles = {
        "ASC": build_dir_angle_dict("ASC", "Dir. Ascendant", "Дирекционный Асцендент", natal_angles["ASC"]["longitude"]),
        "DSC": build_dir_angle_dict("DSC", "Dir. Descendant", "Дирекционный Десцендент", natal_angles["DSC"]["longitude"]),
        "MC": build_dir_angle_dict("MC", "Dir. Midheaven", "Дирекционный MC", natal_angles["MC"]["longitude"]),
        "IC": build_dir_angle_dict("IC", "Dir. Imum Coeli", "Дирекционный IC", natal_angles["IC"]["longitude"]),
        "Vertex": build_dir_angle_dict("Vertex", "Dir. Vertex", "Дирекционный Вертекс", natal_angles["Vertex"]["longitude"] if "Vertex" in natal_angles else (natal_angles["ASC"]["longitude"] + 90.0) % 360.0),
    }

    # 2. Advance all Celestial Bodies by dir_arc_deg
    dir_bodies_list: List[Dict[str, Any]] = []

    for nb in natal_bodies:
        lon = (nb["longitude"] + dir_arc_deg) % 360.0
        sign_idx, d, m, s, formatted = deg_to_zodiac_dms(lon)
        sign_info = ZODIAC_SIGNS[sign_idx]

        dir_house_num = get_house_for_longitude(lon, dir_raw_cusps)
        natal_house_num = get_house_for_longitude(lon, natal_raw_cusps)

        name_ru_d = f"Дирекционн{'ое' if nb['id'] in ('Sun', 'Fortune') else ('ая' if nb['id'] in ('Moon', 'Venus', 'Lilith') else 'ый')} {nb['name_ru']}"

        dir_bodies_list.append({
            "id": nb["id"],
            "swe_id": nb.get("swe_id"),
            "name_en": f"Dir. {nb['name_en']}",
            "name_ru": name_ru_d,
            "glyph": nb["glyph"],
            "longitude": round(lon, 6),
            "latitude": nb.get("latitude", 0.0),
            "distance_au": nb.get("distance_au", 1.0),
            "sign_index": sign_idx,
            "sign_name_en": sign_info["name_en"],
            "sign_name_ru": sign_info["name_ru"],
            "sign_glyph": sign_info["glyph"],
            "degree_in_sign": d,
            "minute_in_sign": m,
            "second_in_sign": s,
            "formatted_dms": formatted,
            "house": dir_house_num,
            "prog_house": dir_house_num,
            "natal_house": natal_house_num,
            "speed_deg_day": arc_rate_yearly / 365.25,
            "speed_deg_prog_year": arc_rate_yearly,
            "speed_formatted": f"+{arc_rate_yearly:.4f}°/год",
            "speed_prog_year_formatted": f"+{arc_rate_yearly:.4f}°/год",
            "is_retrograde": False,
            "is_stationary": False,
            "motion_status": "Direct",
            "motion_status_ru": "Дирекционное движение",
            "motion_symbol": "D",
            "is_aspectable": nb.get("is_aspectable", True),
            "formatted_text": f"Dir. {nb['name_en']} in {sign_info['name_en']} {formatted}, in {dir_house_num} House (D), {natal_house_num} House (N)",
            "formatted_text_ru": f"{name_ru_d} в {sign_info['name_ru']} {formatted}, в {dir_house_num} Доме (D), {natal_house_num} Доме (N)",
        })

    # Assign occupants to houses
    for h in dir_houses_list:
        h_num = h["number"]
        occ = [b for b in dir_bodies_list if b["prog_house"] == h_num]
        h["planets"] = [
            {
                "id": b["id"],
                "name_en": b["name_en"],
                "name_ru": b["name_ru"],
                "glyph": b["glyph"],
                "longitude": b["longitude"],
                "formatted_dms": b["formatted_dms"],
                "is_retrograde": False,
            }
            for b in occ
        ]
        h["planet_count"] = len(occ)

    # 3. Calculate Direction-to-Natal Aspects (D → N)
    effective_max_orb = min(float(max_aspect_orb or 1.0), 3.0)

    d_aspect_sources = list(dir_bodies_list)
    d_aspect_sources.append({
        "id": "ASC",
        "name_en": "Dir. Ascendant",
        "name_ru": "Дирекционный Асцендент",
        "glyph": "ASC",
        "longitude": dir_angles["ASC"]["longitude"],
        "is_aspectable": True,
    })
    d_aspect_sources.append({
        "id": "MC",
        "name_en": "Dir. Midheaven",
        "name_ru": "Дирекционный MC",
        "glyph": "MC",
        "longitude": dir_angles["MC"]["longitude"],
        "is_aspectable": True,
    })

    n_aspect_targets = list(natal_bodies)
    if not any(b["id"] == "ASC" for b in n_aspect_targets):
        n_aspect_targets.append({
            "id": "ASC",
            "name_en": "Natal Ascendant",
            "name_ru": "Натальный Асцендент",
            "glyph": "ASC",
            "longitude": natal_angles["ASC"]["longitude"],
            "is_aspectable": True,
        })
    if not any(b["id"] == "MC" for b in n_aspect_targets):
        n_aspect_targets.append({
            "id": "MC",
            "name_en": "Natal Midheaven",
            "name_ru": "Натальный MC",
            "glyph": "MC",
            "longitude": natal_angles["MC"]["longitude"],
            "is_aspectable": True,
        })

    dir_to_natal_aspects: List[Dict[str, Any]] = []

    for db in d_aspect_sources:
        d_id = db["id"]
        d_lon = db["longitude"]

        # Future position (+0.05 year for direction dynamics)
        d_fut_lon = (d_lon + arc_rate_yearly * 0.05) % 360.0

        for nb in n_aspect_targets:
            n_id = nb["id"]
            n_lon = nb["longitude"]

            sep_now = calculate_angular_separation(d_lon, n_lon)
            sep_fut = calculate_angular_separation(d_fut_lon, n_lon)

            for asp_def in ASPECTS_DEFINITION:
                if not asp_def["is_major"]:
                    continue

                target_angle = asp_def["angle"]
                limit_orb = effective_max_orb
                if custom_orbs and asp_def["id"] in custom_orbs:
                    limit_orb = min(custom_orbs[asp_def["id"]], 3.0)

                orb_diff = abs(sep_now - target_angle)

                if orb_diff <= limit_orb and orb_diff <= 3.00001:
                    orb_fut = abs(sep_fut - target_angle)

                    if orb_fut < orb_diff - 1e-7:
                        is_applying = True
                        status_str = "Applying"
                        status_ru = "Сходящийся"
                    elif orb_fut > orb_diff + 1e-7:
                        is_applying = False
                        status_str = "Separating"
                        status_ru = "Расходящийся"
                    else:
                        is_applying = True
                        status_str = "Exact"
                        status_ru = "Точный"

                    tightness_pct = round((1.0 - (orb_diff / limit_orb)) * 100.0, 1)

                    # Calculate exact culmination time offset in years/months
                    # For directions, 1 degree = 1 year (or 1/arc_rate_yearly)
                    years_to_exact = (orb_diff if is_applying else -orb_diff) / (arc_rate_yearly or 1.0)
                    exact_age = elapsed_years + years_to_exact

                    formatted_sentence_ru = format_dir_aspect_sentence_ru(
                        dir_id=d_id,
                        dir_lon=d_lon,
                        aspect_id=asp_def["id"],
                        natal_id=n_id,
                        natal_lon=n_lon,
                        orb_deg=orb_diff
                    )

                    dir_to_natal_aspects.append({
                        "type": "dir_to_natal",
                        "prog_body_id": d_id,
                        "prog_body_name_en": db["name_en"],
                        "prog_body_name_ru": db["name_ru"],
                        "prog_body_glyph": db["glyph"],
                        "prog_body_lon": round(d_lon, 6),
                        "natal_body_id": n_id,
                        "natal_body_name_en": nb["name_en"],
                        "natal_body_name_ru": nb["name_ru"],
                        "natal_body_glyph": nb["glyph"],
                        "natal_body_lon": round(n_lon, 6),
                        "aspect_id": asp_def["id"],
                        "aspect_name_en": asp_def["name_en"],
                        "aspect_name_ru": asp_def["name_ru"],
                        "aspect_glyph": asp_def["glyph"],
                        "aspect_angle": target_angle,
                        "actual_separation": round(sep_now, 4),
                        "orb_deg": round(orb_diff, 4),
                        "orb_formatted": format_deg_to_dms(orb_diff),
                        "orb_short": format_orb_short(orb_diff),
                        "max_orb": limit_orb,
                        "tightness_pct": tightness_pct,
                        "is_applying": is_applying,
                        "status": status_str,
                        "status_ru": status_ru,
                        "nature": asp_def["nature"],
                        "color": asp_def["color"],
                        "is_major": True,
                        "exact_age_years": round(exact_age, 2),
                        "formatted_text": f"{db['name_en']} {asp_def['name_en']} {nb['name_en']} (orb: {format_orb_short(orb_diff)})",
                        "formatted_text_ru": formatted_sentence_ru,
                    })

    # Sort aspects by exactness (tightness_pct desc)
    dir_to_natal_aspects.sort(key=lambda x: x["orb_deg"])

    # 4. Formatted Russian Text Protocol
    text_lines = [
        "============================================================",
        "ПРОТОКОЛ АСТРОНОМИЧЕСКОГО РАСЧЁТА ДИРЕКЦИЙ (DIRECTIONS)",
        "Ядро расчёта: Swiss Ephemeris C-Core (Высокоточные эфемериды)",
        "============================================================",
        f"Метод дирекций : {method_name_ru}",
        f"Целевая дата   : {target_date} {target_time} ({tgt_city or 'Не указан'})",
        f"Возраст натива : {age_formatted} ({elapsed_years:.4f} тропических лет)",
        f"Дирекционная дуга : +{dir_arc_formatted} (+{dir_arc_deg:.6f}°)",
        "------------------------------------------------------------",
        "ДИРЕКЦИОННЫЕ ПОЛОЖЕНИЯ ТОЧЕК И КУСПИДОВ:",
    ]
    for b in dir_bodies_list:
        text_lines.append(f"  {b['glyph']} {b['name_ru']:<24}: {b['sign_name_ru']} {b['formatted_dms']} (Дом D: {b['prog_house']}, Дом N: {b['natal_house']})")
    text_lines.append("------------------------------------------------------------")
    text_lines.append(f"ДИРЕКЦИОННЫЕ АСПЕКТЫ К НАТАЛЬНОЙ КАРТЕ (Всего: {len(dir_to_natal_aspects)}):")
    for asp in dir_to_natal_aspects:
        text_lines.append(f"  • {asp['formatted_text_ru']} | Динамика: {asp['status_ru']} (Точность: {asp['tightness_pct']}%)")
    text_lines.append("============================================================")
    formatted_text_ru = "\n".join(text_lines)

    return {
        "target_params": {
            "target_date": target_date,
            "target_time": target_time,
            "target_latitude": tgt_lat,
            "target_longitude": tgt_lon,
            "target_city": tgt_city,
            "target_country": tgt_country,
            "target_timezone": tgt_tz,
            "direction_method": direction_method,
            "direction_method_name": method_name_ru,
        },
        "target_time_data": target_time_data,
        "direction_telemetry": {
            "elapsed_days": delta_days,
            "elapsed_years": elapsed_years,
            "age_years": age_years,
            "age_months": age_months,
            "age_days": age_days,
            "age_formatted": age_formatted,
            "direction_arc_deg": dir_arc_deg,
            "direction_arc_formatted": dir_arc_formatted,
            "arc_rate_yearly": arc_rate_yearly,
            "jd_target_ut": jd_target_ut,
            "jd_natal_ut": jd_natal_ut,
        },
        "houses_data": {
            "house_system_code": house_sys_code,
            "house_system_name": HOUSE_SYSTEMS.get(house_sys_code, {}).get("name_ru", "Плацидус"),
            "raw_cusps": dir_raw_cusps,
            "houses": dir_houses_list,
            "angles": dir_angles,
            "armc_deg": (natal_houses["armc_deg"] + dir_arc_deg) % 360.0,
        },
        "angles": dir_angles,
        "celestial_bodies": dir_bodies_list,
        "aspects_dir_to_natal": dir_to_natal_aspects,
        "aspects_prog_to_natal": dir_to_natal_aspects, # For compatibility
        "formatted_text_ru": formatted_text_ru,
    }
