"""
AstroCalc Secondary Progressions Module (Вторичные Прогрессии)
Rigorous astronomical and astrological calculations for Secondary Progressions (Day-for-a-Year / День за Год)
using Swiss Ephemeris.
"""

from typing import Dict, Any, List, Optional, Tuple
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
from .ephemeris import init_ephemeris, get_ephemeris_info
from .time_utils import (
    resolve_datetime_and_utc,
    parse_coordinate_string,
    format_coordinate_dms,
    deg_to_zodiac_dms,
    format_deg_to_dms
)
from .houses import calculate_houses_and_angles, get_house_for_longitude
from .speeds import analyze_speed_and_motion
from .aspects import calculate_angular_separation

# Mean tropical year in days (Standard astronomical constant used in Swiss Ephemeris & Western astrology)
TROPICAL_YEAR_DAYS = 365.24219879

# Naibod constant: mean solar daily motion in Right Ascension (degrees per ephemeris day).
# = 360.0 / TROPICAL_YEAR_DAYS = 59'08" = 0.9856473354 deg/day.
# In day-for-a-year Secondary Progressions this is the rate (deg per progressed year)
# at which the Meridian/Angles (RAMC/ARMC) advance under the Naibod method.
NAIBOD_MEAN_SUN_RA_PER_DAY = 360.0 / TROPICAL_YEAR_DAYS

def format_deg_min_short(deg_val: float) -> str:
    """Formats degree value to exact D°MM' format (e.g., 20°22' or 2°50' or 0°05')."""
    _, d, m, s, _ = deg_to_zodiac_dms(deg_val)
    if s >= 30: # round to nearest minute
        m += 1
        if m >= 60:
            m = 0
            d += 1
    return f"{d}°{m:02d}'"

def format_orb_short(orb_deg: float) -> str:
    """Formats orb degree to D°MM' format (e.g. 2°17' or 0°05')."""
    d = int(orb_deg)
    m = int(round((orb_deg - d) * 60.0))
    if m >= 60:
        m = 0
        d += 1
    return f"{d}°{m:02d}'"

def format_prog_aspect_sentence_ru(
    prog_id: str,
    prog_lon: float,
    aspect_id: str,
    natal_id: str,
    natal_lon: float,
    orb_deg: float
) -> str:
    """
    Constructs the canonical Russian phrase for P -> N aspect according to exact guidelines:
    e.g.:
    'Прогрессивный ASC в Водолее 20°22\' тригон натального Меркурия в Близнецах 18°05\' (орб: 2°17\')'
    'Прогрессивное Солнце в Раке 2°50\' оппозиция натальному Сатурну в Козероге 1°33\' (орб: 1°16\')'
    'Прогрессивный Меркурий в Близнецах 18°10\' соединение с натальным Меркурием в Близнецах 18°05\' (орб: 0°05\')'
    """
    # 1. Progressed body
    p_info = OBJECTS_GRAMMAR_RU.get(prog_id, {})
    p_name = p_info.get("prog_nominative", f"Прогрессивный {prog_id}")
    p_sign_idx, _, _, _, _ = deg_to_zodiac_dms(prog_lon)
    p_sign_prep = RUSSIAN_ZODIAC_PREPOSITIONAL[p_sign_idx]
    p_deg_str = format_deg_min_short(prog_lon)

    # 2. Natal body
    n_info = OBJECTS_GRAMMAR_RU.get(natal_id, {})
    n_sign_idx, _, _, _, _ = deg_to_zodiac_dms(natal_lon)
    n_sign_prep = RUSSIAN_ZODIAC_PREPOSITIONAL[n_sign_idx]
    n_deg_str = format_deg_min_short(natal_lon)

    # 3. Aspect phrase with proper grammatical case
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

def calculate_secondary_progressions(
    natal_chart: Dict[str, Any],
    target_date: str,               # "YYYY-MM-DD"
    target_time: str = "12:00:00",   # "HH:MM:SS" or "HH:MM"
    target_latitude: Optional[Any] = None,
    target_longitude: Optional[Any] = None,
    target_city: str = "",
    target_country: str = "",
    target_timezone_str: str = "",
    house_progression_method: str = "naibod", # "naibod", "solar_arc_ra", "quotidian", "solar_arc_lon"
    max_aspect_orb: float = 3.0,
    include_minor_aspects: bool = False,
    custom_orbs: Optional[Dict[str, float]] = None
) -> Dict[str, Any]:
    """
    Computes Secondary Progressions for a given natal chart at a target date/time.
    Formula: 1 Ephemeris Day (UT) = 1 Tropical Year (365.24219879 days) of life.
    Strictly Major aspects only, maximum orb <= 3°00'.
    """
    init_ephemeris()

    natal_inp = natal_chart["input_params"]
    natal_time = natal_chart["time_data"]
    natal_houses = natal_chart["houses_data"]
    natal_angles = natal_chart["angles"]
    natal_bodies = natal_chart["celestial_bodies"]
    natal_raw_cusps = natal_houses["raw_cusps"]
    house_sys_code = natal_inp.get("house_system", "P")

    # 1. Target location coordinates (relocation or default natal place)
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

    # 2. Resolve target date/time to Julian Day UT
    target_time_data = resolve_datetime_and_utc(
        birth_date=target_date,
        birth_time=target_time or "12:00:00",
        timezone_str=tgt_tz,
        lat=tgt_lat,
        lon=tgt_lon
    )
    jd_target_ut = target_time_data["julian_day_ut"]
    jd_natal_ut = natal_time["julian_day_ut"]

    # 3. Calculate progression delta
    delta_days = jd_target_ut - jd_natal_ut
    elapsed_years = delta_days / TROPICAL_YEAR_DAYS

    # Break elapsed age into years, months, days
    total_days_abs = abs(delta_days)
    age_years = int(total_days_abs // TROPICAL_YEAR_DAYS)
    rem_days = total_days_abs % TROPICAL_YEAR_DAYS
    age_months = int(rem_days // (TROPICAL_YEAR_DAYS / 12.0))
    age_days = int(rem_days % (TROPICAL_YEAR_DAYS / 12.0))

    # 4. Calculate Progressed Julian Day (Universal Time)
    jd_prog_ut = jd_natal_ut + (delta_days / TROPICAL_YEAR_DAYS)

    # Convert progressed Julian Day back to calendar date and time (UT)
    y_p, m_p, d_p, ut_p = swe.revjul(jd_prog_ut)
    p_hour = int(ut_p)
    p_min_float = (ut_p - p_hour) * 60.0
    p_min = int(p_min_float)
    p_sec = int(round((p_min_float - p_min) * 60.0))
    if p_sec >= 60:
        p_sec = 0
        p_min += 1
    if p_min >= 60:
        p_min = 0
        p_hour += 1

    prog_ephemeris_date_str = f"{y_p:04d}-{m_p:02d}-{d_p:02d}"
    prog_ephemeris_time_str = f"{p_hour:02d}:{p_min:02d}:{p_sec:02d} UT"
    prog_datetime_full_str = f"{prog_ephemeris_date_str} {prog_ephemeris_time_str}"

    # 5. Calculate Progressed Sun & Natal Sun Equatorial Right Ascension for Solar Arc RA method
    ephe_flags_ecl = swe.FLG_SWIEPH | swe.FLG_SPEED
    ephe_flags_eq = swe.FLG_SWIEPH | swe.FLG_SPEED | swe.FLG_EQUATORIAL

    res_natal_sun_eq, _ = swe.calc_ut(jd_natal_ut, swe.SUN, ephe_flags_eq)
    natal_sun_ra = res_natal_sun_eq[0] % 360.0

    res_prog_sun_eq, _ = swe.calc_ut(jd_prog_ut, swe.SUN, ephe_flags_eq)
    prog_sun_ra = res_prog_sun_eq[0] % 360.0

    res_natal_sun_ecl, _ = swe.calc_ut(jd_natal_ut, swe.SUN, ephe_flags_ecl)
    natal_sun_lon = res_natal_sun_ecl[0] % 360.0

    res_prog_sun_ecl, _ = swe.calc_ut(jd_prog_ut, swe.SUN, ephe_flags_ecl)
    prog_sun_lon = res_prog_sun_ecl[0] % 360.0

    # Solar Arc differences
    solar_arc_ra = (prog_sun_ra - natal_sun_ra) % 360.0
    solar_arc_lon = (prog_sun_lon - natal_sun_lon) % 360.0

    # 6. Calculate Progressed Houses and Angles
    hsys_code = house_sys_code.upper()
    if hsys_code not in HOUSE_SYSTEMS:
        hsys_code = "P"

    if house_progression_method == "quotidian":
        prog_cusps_tuple, prog_ascmc_tuple = swe.houses_ex(jd_prog_ut, tgt_lat, tgt_lon, hsys_code.encode("ascii"))
        prog_raw_cusps = list(prog_cusps_tuple[:12])
        prog_asc_deg = prog_ascmc_tuple[0] % 360.0
        prog_mc_deg = prog_ascmc_tuple[1] % 360.0
        prog_armc_deg = prog_ascmc_tuple[2] % 360.0
        prog_vertex_deg = prog_ascmc_tuple[3] % 360.0
        prog_ep_deg = prog_ascmc_tuple[4] % 360.0
        method_desc = "Прямое звёздное время прогрессивного дня (Quotidian)"
    elif house_progression_method == "solar_arc_lon":
        natal_mc = natal_angles["MC"]["longitude"]
        prog_mc_deg = (natal_mc + solar_arc_lon) % 360.0
        prog_armc_deg = (natal_houses["armc_deg"] + solar_arc_lon) % 360.0
        prog_cusps_tuple, prog_ascmc_tuple = swe.houses_armc(prog_armc_deg, tgt_lat, 23.4392911, hsys_code.encode("ascii"))
        prog_raw_cusps = list(prog_cusps_tuple[:12])
        prog_asc_deg = prog_ascmc_tuple[0] % 360.0
        prog_vertex_deg = prog_ascmc_tuple[3] % 360.0
        prog_ep_deg = prog_ascmc_tuple[4] % 360.0
        method_desc = "Солнечная дуга долготы (Solar Arc in Longitude)"
    elif house_progression_method == "naibod":
        # Naibod method: advance the angles (RAMC/ARMC) by the MEAN solar motion in Right
        # Ascension, multiplied by the elapsed age in years. NOT a Solar Arc — no use of the
        # actual progressed Sun's RA difference. The progressed ARMC is then used to compute
        # Ascendant, MC and all 12 house cusps with the selected house system (Placidus etc.).
        natal_armc = natal_houses["armc_deg"]
        naibod_arc = elapsed_years * NAIBOD_MEAN_SUN_RA_PER_DAY
        prog_armc_deg = (natal_armc + naibod_arc) % 360.0
        eps_res, _ = swe.calc_ut(jd_prog_ut, swe.ECL_NUT, 0)
        eps = eps_res[0] if eps_res else 23.4392911

        prog_cusps_tuple, prog_ascmc_tuple = swe.houses_armc(prog_armc_deg, tgt_lat, eps, hsys_code.encode("ascii"))
        prog_raw_cusps = list(prog_cusps_tuple[:12])
        prog_asc_deg = prog_ascmc_tuple[0] % 360.0
        prog_mc_deg = prog_ascmc_tuple[1] % 360.0
        prog_vertex_deg = prog_ascmc_tuple[3] % 360.0
        prog_ep_deg = prog_ascmc_tuple[4] % 360.0
        method_desc = "Метод Найбода: продвижение RAMC/ARMC по среднему солнечному движению в прямом восхождении (Naibod)"
    else:
        # Default: True Solar Arc in Right Ascension (ARMC + RA Sun Arc)
        natal_armc = natal_houses["armc_deg"]
        prog_armc_deg = (natal_armc + solar_arc_ra) % 360.0
        eps_res, _ = swe.calc_ut(jd_prog_ut, swe.ECL_NUT, 0)
        eps = eps_res[0] if eps_res else 23.4392911
        
        prog_cusps_tuple, prog_ascmc_tuple = swe.houses_armc(prog_armc_deg, tgt_lat, eps, hsys_code.encode("ascii"))
        prog_raw_cusps = list(prog_cusps_tuple[:12])
        prog_asc_deg = prog_ascmc_tuple[0] % 360.0
        prog_mc_deg = prog_ascmc_tuple[1] % 360.0
        prog_vertex_deg = prog_ascmc_tuple[3] % 360.0
        prog_ep_deg = prog_ascmc_tuple[4] % 360.0
        method_desc = "Истинная солнечная дуга прямого восхождения (True Solar Arc in RA)"

    prog_dsc_deg = (prog_asc_deg + 180.0) % 360.0
    prog_ic_deg = (prog_mc_deg + 180.0) % 360.0

    def build_prog_angle_dict(id_str: str, name_en: str, name_ru: str, deg_val: float) -> Dict[str, Any]:
        sign_idx, d, m, s, formatted = deg_to_zodiac_dms(deg_val)
        sign_info = ZODIAC_SIGNS[sign_idx]
        return {
            "id": id_str,
            "name_en": f"{name_en} (P)",
            "name_ru": f"{name_ru} (P)",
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

    prog_angles = {
        "ASC": build_prog_angle_dict("ASC", "Prog. Ascendant", "Прогрессивный Асцендент", prog_asc_deg),
        "DSC": build_prog_angle_dict("DSC", "Prog. Descendant", "Прогрессивный Десцендент", prog_dsc_deg),
        "MC": build_prog_angle_dict("MC", "Prog. Midheaven", "Прогрессивный MC", prog_mc_deg),
        "IC": build_prog_angle_dict("IC", "Prog. Imum Coeli", "Прогрессивный IC", prog_ic_deg),
        "Vertex": build_prog_angle_dict("Vertex", "Prog. Vertex", "Прогрессивный Вертекс", prog_vertex_deg),
    }

    prog_houses_list: List[Dict[str, Any]] = []
    for i in range(12):
        house_num = i + 1
        cusp_deg = prog_raw_cusps[i] % 360.0
        next_cusp_deg = prog_raw_cusps[(i + 1) % 12] % 360.0
        span = (next_cusp_deg - cusp_deg) % 360.0
        if span == 0.0:
            span = 30.0

        sign_idx, d, m, s, formatted = deg_to_zodiac_dms(cusp_deg)
        sign_info = ZODIAC_SIGNS[sign_idx]

        prog_houses_list.append({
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
            "formatted_text": f"{house_num} House (P): {sign_info['name_en']} {formatted}",
            "formatted_text_ru": f"{house_num} Дом (P): {sign_info['name_ru']} {formatted}",
            "planets": [],
            "planet_count": 0,
        })

    # 7. Calculate Progressed Celestial Bodies at jd_prog_ut
    node_type = natal_inp.get("node_type", "true")
    lilith_type = natal_inp.get("lilith_type", "mean")

    node_id = swe.TRUE_NODE if node_type.lower() == "true" else swe.MEAN_NODE
    node_suffix = " (True)" if node_type.lower() == "true" else " (Mean)"

    lilith_id = swe.OSCU_APOG if lilith_type.lower() == "true" else swe.MEAN_APOG
    lilith_suffix = " (True)" if lilith_type.lower() == "true" else " (Mean)"

    calc_targets = [
        ("Sun", swe.SUN, "Prog. Sun", "Прогрессивное Солнце", "☉", True),
        ("Moon", swe.MOON, "Prog. Moon", "Прогрессивная Луна", "☽", True),
        ("Mercury", swe.MERCURY, "Prog. Mercury", "Прогрессивный Меркурий", "☿", True),
        ("Venus", swe.VENUS, "Prog. Venus", "Прогрессивная Венера", "♀", True),
        ("Mars", swe.MARS, "Prog. Mars", "Прогрессивный Марс", "♂", True),
        ("Jupiter", swe.JUPITER, "Prog. Jupiter", "Прогрессивный Юпитер", "♃", True),
        ("Saturn", swe.SATURN, "Prog. Saturn", "Прогрессивный Сатурн", "♄", True),
        ("Uranus", swe.URANUS, "Prog. Uranus", "Прогрессивный Уран", "♅", True),
        ("Neptune", swe.NEPTUNE, "Prog. Neptune", "Прогрессивный Нептун", "♆", True),
        ("Pluto", swe.PLUTO, "Prog. Pluto", "Прогрессивный Плутон", "♇", True),
        ("North Node", node_id, f"Prog. North Node{node_suffix}", f"Прогр. Сев. Узел{node_suffix}", "☊", True),
        ("Lilith", lilith_id, f"Prog. Lilith{lilith_suffix}", f"Прогр. Лилит{lilith_suffix}", "⚸", True),
        ("Chiron", swe.CHIRON, "Prog. Chiron", "Прогрессивный Хирон", "⚷", True),
    ]

    prog_bodies_list: List[Dict[str, Any]] = []
    p_sun_house = 1
    p_moon_lon = 0.0

    for obj_key, swe_id, name_en, name_ru, glyph, is_aspectable in calc_targets:
        try:
            res, _ = swe.calc_ut(jd_prog_ut, swe_id, ephe_flags_ecl)
        except Exception as e:
            # No silent fallback to the lower-precision Moshier ephemeris:
            # fail loudly so the caller gets a clear, actionable error.
            raise RuntimeError(
                "Ошибка расчёта прогрессивной позиции тела '{0}' через Swiss Ephemeris. "
                "Эфемеридные файлы повреждены или недоступны.".format(obj_key)
            ) from e

        lon = res[0] % 360.0
        lat = res[1]
        dist = res[2]
        speed_lon = res[3] # deg per ephemeris day = deg per progressed tropical year!

        if obj_key == "Moon":
            p_moon_lon = lon

        sign_idx, d, m, s, formatted = deg_to_zodiac_dms(lon)
        sign_info = ZODIAC_SIGNS[sign_idx]

        prog_house_num = get_house_for_longitude(lon, prog_raw_cusps)
        natal_house_num = get_house_for_longitude(lon, natal_raw_cusps)

        if obj_key == "Sun":
            p_sun_house = prog_house_num

        speed_info = analyze_speed_and_motion(obj_key, speed_lon)
        speed_prog_year_str = f"{speed_lon:+.4f}°/год"

        prog_body_dict = {
            "id": obj_key,
            "swe_id": swe_id,
            "name_en": name_en,
            "name_ru": name_ru,
            "glyph": glyph,
            "longitude": round(lon, 6),
            "latitude": round(lat, 6),
            "distance_au": round(dist, 6),
            "sign_index": sign_idx,
            "sign_name_en": sign_info["name_en"],
            "sign_name_ru": sign_info["name_ru"],
            "sign_glyph": sign_info["glyph"],
            "degree_in_sign": d,
            "minute_in_sign": m,
            "second_in_sign": s,
            "formatted_dms": formatted,
            "house": prog_house_num,
            "prog_house": prog_house_num,
            "natal_house": natal_house_num,
            "speed_deg_day": speed_lon,
            "speed_deg_prog_year": speed_lon,
            "speed_formatted": speed_info["speed_formatted"],
            "speed_prog_year_formatted": speed_prog_year_str,
            "is_retrograde": speed_info["is_retrograde"],
            "is_stationary": speed_info["is_stationary"],
            "motion_status": speed_info["motion_status"],
            "motion_status_ru": speed_info["motion_status_ru"],
            "motion_symbol": speed_info["motion_symbol"],
            "is_aspectable": is_aspectable,
            "formatted_text": f"{name_en} in {sign_info['name_en']} {formatted}, in {prog_house_num} House (P), {natal_house_num} House (N)",
            "formatted_text_ru": f"{name_ru} в {sign_info['name_ru']} {formatted}, в {prog_house_num} Доме (P), {natal_house_num} Доме (N)",
        }
        prog_bodies_list.append(prog_body_dict)

    # Add Progressed South Node
    p_nn = next((b for b in prog_bodies_list if b["id"] == "North Node"), None)
    if p_nn:
        p_sn_lon = (p_nn["longitude"] + 180.0) % 360.0
        p_sn_sign_idx, p_sn_d, p_sn_m, p_sn_s, p_sn_formatted = deg_to_zodiac_dms(p_sn_lon)
        p_sn_sign = ZODIAC_SIGNS[p_sn_sign_idx]
        p_sn_prog_house = get_house_for_longitude(p_sn_lon, prog_raw_cusps)
        p_sn_natal_house = get_house_for_longitude(p_sn_lon, natal_raw_cusps)

        prog_bodies_list.append({
            "id": "South Node",
            "swe_id": None,
            "name_en": f"Prog. South Node{node_suffix}",
            "name_ru": f"Прогр. Южный Узел{node_suffix}",
            "glyph": "☋",
            "longitude": round(p_sn_lon, 6),
            "latitude": round(-p_nn["latitude"], 6),
            "distance_au": p_nn["distance_au"],
            "sign_index": p_sn_sign_idx,
            "sign_name_en": p_sn_sign["name_en"],
            "sign_name_ru": p_sn_sign["name_ru"],
            "sign_glyph": p_sn_sign["glyph"],
            "degree_in_sign": p_sn_d,
            "minute_in_sign": p_sn_m,
            "second_in_sign": p_sn_s,
            "formatted_dms": p_sn_formatted,
            "house": p_sn_prog_house,
            "prog_house": p_sn_prog_house,
            "natal_house": p_sn_natal_house,
            "speed_deg_day": p_nn["speed_deg_day"],
            "speed_deg_prog_year": p_nn["speed_deg_day"],
            "speed_formatted": p_nn["speed_formatted"],
            "speed_prog_year_formatted": p_nn["speed_prog_year_formatted"],
            "is_retrograde": p_nn["is_retrograde"],
            "is_stationary": p_nn["is_stationary"],
            "motion_status": p_nn["motion_status"],
            "motion_status_ru": p_nn["motion_status_ru"],
            "motion_symbol": p_nn["motion_symbol"],
            "is_aspectable": True,
            "formatted_text": f"Prog. South Node in {p_sn_sign['name_en']} {p_sn_formatted}",
            "formatted_text_ru": f"Прогр. Южный Узел в {p_sn_sign['name_ru']} {p_sn_formatted}",
        })

    # Add Progressed Part of Fortune
    p_is_day = p_sun_house in (7, 8, 9, 10, 11, 12)
    fortune_sect = natal_inp.get("fortune_sect", True)
    if fortune_sect:
        if p_is_day:
            p_fortune_lon = (prog_asc_deg + p_moon_lon - prog_sun_lon) % 360.0
        else:
            p_fortune_lon = (prog_asc_deg + prog_sun_lon - p_moon_lon) % 360.0
    else:
        p_fortune_lon = (prog_asc_deg + p_moon_lon - prog_sun_lon) % 360.0

    p_f_idx, p_f_d, p_f_m, p_f_s, p_f_fmt = deg_to_zodiac_dms(p_fortune_lon)
    p_f_sign = ZODIAC_SIGNS[p_f_idx]
    p_f_prog_house = get_house_for_longitude(p_fortune_lon, prog_raw_cusps)
    p_f_natal_house = get_house_for_longitude(p_fortune_lon, natal_raw_cusps)

    prog_bodies_list.append({
        "id": "Fortune",
        "swe_id": None,
        "name_en": "Prog. Part of Fortune",
        "name_ru": "Прогрессивный Парс Фортуны",
        "glyph": "⊗",
        "longitude": round(p_fortune_lon, 6),
        "latitude": 0.0,
        "distance_au": 1.0,
        "sign_index": p_f_idx,
        "sign_name_en": p_f_sign["name_en"],
        "sign_name_ru": p_f_sign["name_ru"],
        "sign_glyph": p_f_sign["glyph"],
        "degree_in_sign": p_f_d,
        "minute_in_sign": p_f_m,
        "second_in_sign": p_f_s,
        "formatted_dms": p_f_fmt,
        "house": p_f_prog_house,
        "prog_house": p_f_prog_house,
        "natal_house": p_f_natal_house,
        "speed_deg_day": None,
        "speed_deg_prog_year": None,
        "speed_formatted": "N/A",
        "speed_prog_year_formatted": "N/A",
        "is_retrograde": False,
        "is_stationary": False,
        "motion_status": "Direct",
        "motion_status_ru": "Расчётная точка",
        "motion_symbol": "•",
        "is_aspectable": True,
        "formatted_text": f"Prog. Part of Fortune in {p_f_sign['name_en']} {p_f_fmt}",
        "formatted_text_ru": f"Прогр. Парс Фортуны в {p_f_sign['name_ru']} {p_f_fmt}",
    })

    # Add Progressed Vertex
    p_vx_idx, p_vx_d, p_vx_m, p_vx_s, p_vx_fmt = deg_to_zodiac_dms(prog_vertex_deg)
    p_vx_sign = ZODIAC_SIGNS[p_vx_idx]
    p_vx_prog_house = get_house_for_longitude(prog_vertex_deg, prog_raw_cusps)
    p_vx_natal_house = get_house_for_longitude(prog_vertex_deg, natal_raw_cusps)

    prog_bodies_list.append({
        "id": "Vertex",
        "swe_id": None,
        "name_en": "Prog. Vertex",
        "name_ru": "Прогрессивный Вертекс",
        "glyph": "Vx",
        "longitude": round(prog_vertex_deg, 6),
        "latitude": 0.0,
        "distance_au": 1.0,
        "sign_index": p_vx_idx,
        "sign_name_en": p_vx_sign["name_en"],
        "sign_name_ru": p_vx_sign["name_ru"],
        "sign_glyph": p_vx_sign["glyph"],
        "degree_in_sign": p_vx_d,
        "minute_in_sign": p_vx_m,
        "second_in_sign": p_vx_s,
        "formatted_dms": p_vx_fmt,
        "house": p_vx_prog_house,
        "prog_house": p_vx_prog_house,
        "natal_house": p_vx_natal_house,
        "speed_deg_day": None,
        "speed_deg_prog_year": None,
        "speed_formatted": "N/A",
        "speed_prog_year_formatted": "N/A",
        "is_retrograde": False,
        "is_stationary": False,
        "motion_status": "Direct",
        "motion_status_ru": "Угловая точка",
        "motion_symbol": "•",
        "is_aspectable": True,
        "formatted_text": f"Prog. Vertex in {p_vx_sign['name_en']} {p_vx_fmt}",
        "formatted_text_ru": f"Прогр. Вертекс в {p_vx_sign['name_ru']} {p_vx_fmt}",
    })

    # Assign occupants to progressed houses
    for h in prog_houses_list:
        h_num = h["number"]
        occ = [b for b in prog_bodies_list if b["prog_house"] == h_num]
        h["planets"] = [
            {
                "id": b["id"],
                "name_en": b["name_en"],
                "name_ru": b["name_ru"],
                "glyph": b["glyph"],
                "longitude": b["longitude"],
                "formatted_dms": b["formatted_dms"],
                "is_retrograde": b["is_retrograde"],
            }
            for b in occ
        ]
        h["planet_count"] = len(occ)

    # 8. Calculate Progressed-to-Natal Aspects (P -> N)
    # Strictly Major aspects only, max orb <= 3°00' (enforced limit)
    effective_max_orb = min(float(max_aspect_orb or 3.0), 3.0)

    # 18 Unified Objects for Progressions
    p_aspect_sources = list(prog_bodies_list)
    p_aspect_sources.append({
        "id": "ASC",
        "name_en": "Prog. Ascendant",
        "name_ru": "Прогрессивный Асцендент",
        "glyph": "ASC",
        "longitude": prog_asc_deg,
        "speed_deg_day": 1.0,
        "is_aspectable": True,
    })
    p_aspect_sources.append({
        "id": "MC",
        "name_en": "Prog. Midheaven",
        "name_ru": "Прогрессивный MC",
        "glyph": "MC",
        "longitude": prog_mc_deg,
        "speed_deg_day": 1.0,
        "is_aspectable": True,
    })

    # 18 Unified Objects for Natal Chart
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

    # Delta time for applying/separating test
    dt_prog = 0.05
    jd_prog_future = jd_prog_ut + dt_prog

    prog_to_natal_aspects: List[Dict[str, Any]] = []

    for pb in p_aspect_sources:
        p_id = pb["id"]
        p_lon = pb["longitude"]

        # Future position
        if pb.get("swe_id") is not None:
            try:
                res_fut, _ = swe.calc_ut(jd_prog_future, pb["swe_id"], swe.FLG_SWIEPH)
                p_fut_lon = res_fut[0] % 360.0
            except Exception:
                spd = pb.get("speed_deg_day") or 0.0
                p_fut_lon = (p_lon + spd * dt_prog) % 360.0
        else:
            spd = pb.get("speed_deg_day") or 0.0
            p_fut_lon = (p_lon + spd * dt_prog) % 360.0

        for nb in n_aspect_targets:
            n_id = nb["id"]
            n_lon = nb["longitude"]

            sep_now = calculate_angular_separation(p_lon, n_lon)
            sep_fut = calculate_angular_separation(p_fut_lon, n_lon)

            for asp_def in ASPECTS_DEFINITION:
                if not asp_def["is_major"]:
                    continue

                target_angle = asp_def["angle"]
                limit_orb = effective_max_orb

                if custom_orbs and asp_def["id"] in custom_orbs:
                    limit_orb = min(custom_orbs[asp_def["id"]], 3.0)

                orb_diff = abs(sep_now - target_angle)

                # Strict condition: <= 3°00' (0.050000 degrees margin for float precision)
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

                    formatted_sentence_ru = format_prog_aspect_sentence_ru(
                        prog_id=p_id,
                        prog_lon=p_lon,
                        aspect_id=asp_def["id"],
                        natal_id=n_id,
                        natal_lon=n_lon,
                        orb_deg=orb_diff
                    )

                    # Extract sign and formatted degree for progressive body
                    p_sign_idx, p_d, p_m, p_s, p_fmt = deg_to_zodiac_dms(p_lon)
                    p_sign_info = ZODIAC_SIGNS[p_sign_idx]
                    # House for progressed body
                    p_house = pb.get("prog_house", pb.get("house", 1 if p_id == "ASC" else 10 if p_id == "MC" else 1))
                    # Extract sign and formatted degree for natal body
                    n_sign_idx, n_d, n_m, n_s, n_fmt = deg_to_zodiac_dms(n_lon)
                    n_sign_info = ZODIAC_SIGNS[n_sign_idx]
                    # House for natal body
                    n_house = nb.get("house", 1 if n_id == "ASC" else 10 if n_id == "MC" else 1)

                    prog_to_natal_aspects.append({
                        "type": "prog_to_natal",
                        "prog_body_id": p_id,
                        "prog_body_name_en": pb["name_en"],
                        "prog_body_name_ru": pb["name_ru"],
                        "prog_body_glyph": pb["glyph"],
                        "prog_body_lon": round(p_lon, 6),
                        "prog_body_sign_name_ru": p_sign_info["name_ru"],
                        "prog_body_sign_glyph": p_sign_info["glyph"],
                        "prog_body_formatted_dms": p_fmt,
                        "prog_body_house": p_house,
                        "natal_body_id": n_id,
                        "natal_body_name_en": nb["name_en"],
                        "natal_body_name_ru": nb["name_ru"],
                        "natal_body_glyph": nb["glyph"],
                        "natal_body_lon": round(n_lon, 6),
                        "natal_body_sign_name_ru": n_sign_info["name_ru"],
                        "natal_body_sign_glyph": n_sign_info["glyph"],
                        "natal_body_formatted_dms": n_fmt,
                        "natal_body_house": n_house,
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
                        "formatted_text": f"Prog. {pb['name_en']} {asp_def['name_en']} Natal {nb['name_en']} (Orb: {format_orb_short(orb_diff)}, {status_str})",
                        "formatted_text_ru": formatted_sentence_ru,
                    })

    # Sort aspects by orb tightness (tightest first)
    prog_to_natal_aspects.sort(key=lambda x: x["orb_deg"])

    # 9. Build Structured Comparison Tables (Planets & Houses)
    # Comparison 1: All 18 unified bodies
    UNIFIED_OBJECT_KEYS = [
        "Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn",
        "Uranus", "Neptune", "Pluto", "North Node", "South Node", "Lilith",
        "Chiron", "Fortune", "Vertex", "ASC", "MC"
    ]

    planet_comparison: List[Dict[str, Any]] = []
    for obj_key in UNIFIED_OBJECT_KEYS:
        # Find in natal
        n_match = next((b for b in natal_bodies if b["id"] == obj_key), None)
        if not n_match:
            if obj_key == "ASC":
                n_match = {
                    "id": "ASC", "name_ru": "Асцендент", "glyph": "ASC",
                    "longitude": natal_angles["ASC"]["longitude"],
                    "house": 1, "sign_name_ru": natal_angles["ASC"]["sign_name_ru"],
                    "formatted_dms": natal_angles["ASC"]["formatted_dms"]
                }
            elif obj_key == "MC":
                n_match = {
                    "id": "MC", "name_ru": "Середина Неба (MC)", "glyph": "MC",
                    "longitude": natal_angles["MC"]["longitude"],
                    "house": 10, "sign_name_ru": natal_angles["MC"]["sign_name_ru"],
                    "formatted_dms": natal_angles["MC"]["formatted_dms"]
                }

        # Find in prog
        p_match = next((b for b in prog_bodies_list if b["id"] == obj_key), None)
        if not p_match:
            if obj_key == "ASC":
                p_match = {
                    "id": "ASC", "name_ru": "Прогрессивный Асцендент", "glyph": "ASC",
                    "longitude": prog_asc_deg,
                    "prog_house": 1,
                    "natal_house": get_house_for_longitude(prog_asc_deg, natal_raw_cusps),
                    "sign_name_ru": prog_angles["ASC"]["sign_name_ru"],
                    "formatted_dms": prog_angles["ASC"]["formatted_dms"],
                    "speed_prog_year_formatted": f"{(prog_asc_deg - natal_angles['ASC']['longitude']) / max(elapsed_years, 0.001):+.4f}°/год",
                    "motion_symbol": "D", "is_retrograde": False
                }
            elif obj_key == "MC":
                p_match = {
                    "id": "MC", "name_ru": "Прогрессивный MC", "glyph": "MC",
                    "longitude": prog_mc_deg,
                    "prog_house": 10,
                    "natal_house": get_house_for_longitude(prog_mc_deg, natal_raw_cusps),
                    "sign_name_ru": prog_angles["MC"]["sign_name_ru"],
                    "formatted_dms": prog_angles["MC"]["formatted_dms"],
                    "speed_prog_year_formatted": f"{solar_arc_ra / max(elapsed_years, 0.001):+.4f}°/год",
                    "motion_symbol": "D", "is_retrograde": False
                }

        if n_match and p_match:
            grammar_info = OBJECTS_GRAMMAR_RU.get(obj_key, {})
            shift_deg = (p_match["longitude"] - n_match["longitude"]) % 360.0
            if shift_deg > 180.0:
                shift_deg = shift_deg - 360.0

            planet_comparison.append({
                "id": obj_key,
                "name_ru": OBJECT_METADATA.get(obj_key, {}).get("name_ru", n_match.get("name_ru", obj_key)),
                "glyph": n_match.get("glyph", "•"),
                "natal_longitude": n_match["longitude"],
                "natal_sign_ru": n_match.get("sign_name_ru", ""),
                "natal_formatted_dms": n_match.get("formatted_dms", ""),
                "natal_house": n_match.get("house", 1),
                "prog_longitude": p_match["longitude"],
                "prog_sign_ru": p_match.get("sign_name_ru", ""),
                "prog_formatted_dms": p_match.get("formatted_dms", ""),
                "prog_house": p_match.get("prog_house", p_match.get("house", 1)),
                "natal_house_of_prog": p_match.get("natal_house", 1),
                "shift_degrees": round(shift_deg, 4),
                "speed_prog_year_formatted": p_match.get("speed_prog_year_formatted", "N/A"),
                "motion_symbol": p_match.get("motion_symbol", "D"),
                "is_retrograde": p_match.get("is_retrograde", False),
            })

    # Comparison 2: 12 Houses
    house_comparison: List[Dict[str, Any]] = []
    for i in range(12):
        h_num = i + 1
        n_house = natal_houses["houses"][i]
        p_house = prog_houses_list[i]

        shift = (p_house["cusp_longitude"] - n_house["cusp_longitude"]) % 360.0
        if shift > 180.0:
            shift = shift - 360.0

        house_comparison.append({
            "number": h_num,
            "natal_cusp_deg": n_house["cusp_longitude"],
            "natal_sign_ru": n_house["sign_name_ru"],
            "natal_formatted_dms": n_house["formatted_dms"],
            "natal_span_deg": n_house["span_degrees"],
            "prog_cusp_deg": p_house["cusp_longitude"],
            "prog_sign_ru": p_house["sign_name_ru"],
            "prog_formatted_dms": p_house["formatted_dms"],
            "prog_span_deg": p_house["span_degrees"],
            "shift_degrees": round(shift, 4),
            "shift_formatted": f"{shift:+.2f}°",
            "prog_planets": p_house["planets"],
        })

    # 10. Build Comprehensive Standardized Russian Text Report
    report_lines = []
    report_lines.append("=" * 72)
    report_lines.append("ВТОРИЧНЫЕ ПРОГРЕССИИ (ДЕНЬ ЗА ГОД / SECONDARY PROGRESSIONS)")
    report_lines.append("=" * 72)
    loc_str = f"{tgt_city}, {tgt_country}".strip(" ,") or "Не указано"
    report_lines.append(f"Натальные данные:         {natal_time['local_datetime_str']} ({natal_inp.get('city_name', '')})")
    report_lines.append(f"Целевая дата прогрессий: {target_time_data['local_datetime_str']} ({loc_str})")
    report_lines.append(f"Возраст на дату события: {elapsed_years:.4f} лет ({age_years}г {age_months}м {age_days}д)")
    report_lines.append(f"Эквивалентное время UT:  {prog_datetime_full_str}")
    report_lines.append(f"Прогрессивный JD (UT):   {jd_prog_ut:.6f} (Натальный JD: {jd_natal_ut:.6f})")
    report_lines.append(f"Метод расчёта домов:     {method_desc}")
    report_lines.append(f"Система домов:           {HOUSE_SYSTEMS[hsys_code]['name_ru']}")
    report_lines.append(f"Орбис аспектов:          Максимум 3°00' (Мажорные аспекты)")
    report_lines.append("")

    report_lines.append("-" * 72)
    report_lines.append("СРАВНИТЕЛЬНАЯ ТАБЛИЦА ПЛАНЕТ И ТОЧЕК (НАТАЛ vs ПРОГРЕССИИ):")
    report_lines.append("-" * 72)
    report_lines.append(f"{'Объект':<22} | {'Натальная позиция':<22} | {'Прогрессивная позиция':<22} | {'P-Дом':<5} | {'N-Дом':<5} | {'Скорость/год':<10}")
    report_lines.append("-" * 72)
    for row in planet_comparison:
        n_pos = f"{row['natal_sign_ru']} {row['natal_formatted_dms']}"
        p_pos = f"{row['prog_sign_ru']} {row['prog_formatted_dms']}"
        report_lines.append(
            f"{row['glyph']} {row['name_ru']:<19} | {n_pos:<22} | {p_pos:<22} | {row['prog_house']:<5} | {row['natal_house_of_prog']:<5} | {row['speed_prog_year_formatted']:<10}"
        )
    report_lines.append("")

    report_lines.append("-" * 72)
    report_lines.append(f"СРАВНИТЕЛЬНАЯ ТАБЛИЦА 12 ДОМОВ ({HOUSE_SYSTEMS[hsys_code]['name_ru']}):")
    report_lines.append("-" * 72)
    report_lines.append(f"{'Дом':<8} | {'Натальный куспид':<22} | {'Прогрессивный куспид':<22} | {'Смещение':<10} | {'Протяжённость (N / P)'}")
    report_lines.append("-" * 72)
    for row in house_comparison:
        n_cusp = f"{row['natal_sign_ru']} {row['natal_formatted_dms']}"
        p_cusp = f"{row['prog_sign_ru']} {row['prog_formatted_dms']}"
        spans = f"{row['natal_span_deg']:.1f}° / {row['prog_span_deg']:.1f}°"
        report_lines.append(
            f"{row['number']:2d} Дом   | {n_cusp:<22} | {p_cusp:<22} | {row['shift_formatted']:<10} | {spans}"
        )
    report_lines.append("")

    report_lines.append("-" * 72)
    report_lines.append(f"АСПЕКТЫ ПРОГРЕССИЙ К НАТАЛЬНОЙ КАРТЕ (P -> N, Найдено: {len(prog_to_natal_aspects)}, Орб <= 3°00'):")
    report_lines.append("-" * 72)
    if not prog_to_natal_aspects:
        report_lines.append("Мажорных аспектов в пределах орбиса 3°00' не обнаружено.")
    else:
        for idx, asp in enumerate(prog_to_natal_aspects, 1):
            report_lines.append(f"{idx:2d}. {asp['formatted_text_ru']}")
    report_lines.append("=" * 72)

    report_text_ru = "\n".join(report_lines)

    return {
        "target_params": {
            "target_date": target_date,
            "target_time": target_time,
            "target_latitude": tgt_lat,
            "target_longitude": tgt_lon,
            "target_city": tgt_city,
            "target_country": tgt_country,
            "target_timezone": tgt_tz,
            "house_progression_method": house_progression_method,
            "house_progression_method_name": method_desc,
            "max_aspect_orb": effective_max_orb,
        },
        "target_time_data": target_time_data,
        "progression_telemetry": {
            "elapsed_days": round(delta_days, 4),
            "elapsed_years": round(elapsed_years, 6),
            "age_years": age_years,
            "age_months": age_months,
            "age_days": age_days,
            "age_formatted": f"{age_years} лет {age_months} мес {age_days} дн ({elapsed_years:.2f} года)",
            "tropical_year_constant": TROPICAL_YEAR_DAYS,
            "jd_prog_ut": round(jd_prog_ut, 6),
            "jd_target_ut": round(jd_target_ut, 6),
            "jd_natal_ut": round(jd_natal_ut, 6),
            "equivalent_ephemeris_date": prog_ephemeris_date_str,
            "equivalent_ephemeris_time": prog_ephemeris_time_str,
            "equivalent_ephemeris_datetime": prog_datetime_full_str,
            "solar_arc_ra_deg": round(solar_arc_ra, 4),
            "solar_arc_lon_deg": round(solar_arc_lon, 4),
            "naibod_arc_deg": round(elapsed_years * NAIBOD_MEAN_SUN_RA_PER_DAY, 6),
        },
        "houses_data": {
            "house_system_code": hsys_code,
            "house_system_name": HOUSE_SYSTEMS[hsys_code]["name_ru"],
            "raw_cusps": prog_raw_cusps,
            "houses": prog_houses_list,
            "angles": prog_angles,
            "armc_deg": prog_armc_deg,
        },
        "angles": prog_angles,
        "celestial_bodies": prog_bodies_list,
        "aspects_prog_to_natal": prog_to_natal_aspects,
        "planet_comparison": planet_comparison,
        "house_comparison": house_comparison,
        "formatted_text_ru": report_text_ru,
    }
