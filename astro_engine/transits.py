"""
AstroCalc Transits Module (Транзиты)
Real-time and historical astronomical calculation of Transits (Транзитные планеты к натальной карте)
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
from .houses import calculate_houses_and_angles, get_house_for_longitude
from .speeds import analyze_speed_and_motion
from .aspects import calculate_angular_separation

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

def format_transit_aspect_sentence_ru(
    transit_id: str,
    transit_lon: float,
    aspect_id: str,
    natal_id: str,
    natal_lon: float,
    orb_deg: float
) -> str:
    t_info = OBJECTS_GRAMMAR_RU.get(transit_id, {})
    t_name = t_info.get("prog_nominative", f"Транзитный {transit_id}").replace("Прогрессивн", "Транзитн").replace("Прогр.", "Транзитн.")
    if transit_id in ("ASC", "DSC", "MC", "IC", "Vertex"):
        t_name = f"Транзитный {transit_id}"

    t_sign_idx, _, _, _, _ = deg_to_zodiac_dms(transit_lon)
    t_sign_prep = RUSSIAN_ZODIAC_PREPOSITIONAL[t_sign_idx]
    t_deg_str = format_deg_min_short(transit_lon)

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
    return f"{t_name} {t_sign_prep} {t_deg_str} {asp_str} {n_sign_prep} {n_deg_str} (орб: {orb_str})"

def calculate_transits(
    natal_chart: Dict[str, Any],
    target_date: str,
    target_time: str = "12:00:00",
    target_latitude: Optional[Any] = None,
    target_longitude: Optional[Any] = None,
    target_city: str = "",
    target_country: str = "",
    target_timezone_str: str = "",
    max_aspect_orb: float = 3.0,
    include_minor_aspects: bool = False,
    custom_orbs: Optional[Dict[str, float]] = None
) -> Dict[str, Any]:
    """
    Computes Real-time Transits for a given natal chart at a target date and time.
    Calculates exact positions, daily velocities, houses (transit & natal),
    and Transit-to-Natal aspects with dynamic applying/separating classification.
    """
    init_ephemeris()

    natal_inp = natal_chart["input_params"]
    natal_time = natal_chart["time_data"]
    natal_houses = natal_chart["houses_data"]
    natal_angles = natal_chart["angles"]
    natal_bodies = natal_chart["celestial_bodies"]
    natal_raw_cusps = natal_houses["raw_cusps"]
    house_sys_code = natal_inp.get("house_system", "P")

    # Target location coordinates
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

    # 1. Calculate Transit Houses & Angles for target location
    hsys_code = house_sys_code.upper()
    if hsys_code not in HOUSE_SYSTEMS:
        hsys_code = "P"

    transit_houses_data = calculate_houses_and_angles(
        jd_ut=jd_target_ut,
        lat=tgt_lat,
        lon=tgt_lon,
        house_system_code=hsys_code
    )
    transit_raw_cusps = transit_houses_data["raw_cusps"]
    transit_angles = transit_houses_data["angles"]

    # 2. Calculate Transit Planetary Positions
    ephe_flags = swe.FLG_SWIEPH | swe.FLG_SPEED

    node_type = natal_inp.get("node_type", "true")
    lilith_type = natal_inp.get("lilith_type", "mean")

    node_id = swe.TRUE_NODE if node_type.lower() == "true" else swe.MEAN_NODE
    node_suffix = " (True)" if node_type.lower() == "true" else " (Mean)"

    lilith_id = swe.OSCU_APOG if lilith_type.lower() == "true" else swe.MEAN_APOG
    lilith_suffix = " (True)" if lilith_type.lower() == "true" else " (Mean)"

    # Build a lookup of all natal celestial bodies by their id so that
    # transit results can reference the *actual* pre-calculated natal
    # values (sign, degree, house, speed, retrograde flag, …) instead of
    # recomputing a "natal house" from the transit longitude (which was
    # the root cause of natal houses being overwritten by transit houses).
    natal_bodies_by_id: Dict[str, Dict[str, Any]] = {}
    for _nb in natal_bodies:
        natal_bodies_by_id[_nb["id"]] = _nb

    # Helper to pull the natal record for a given body id.
    def _natal_for(obj_key: str) -> Optional[Dict[str, Any]]:
        return natal_bodies_by_id.get(obj_key)

    calc_targets = [
        ("Sun", swe.SUN, "Transit Sun", "Транзитное Солнце", "☉", True),
        ("Moon", swe.MOON, "Transit Moon", "Транзитная Луна", "☽", True),
        ("Mercury", swe.MERCURY, "Transit Mercury", "Транзитный Меркурий", "☿", True),
        ("Venus", swe.VENUS, "Transit Venus", "Транзитная Венера", "♀", True),
        ("Mars", swe.MARS, "Transit Mars", "Транзитный Марс", "♂", True),
        ("Jupiter", swe.JUPITER, "Transit Jupiter", "Транзитный Юпитер", "♃", True),
        ("Saturn", swe.SATURN, "Transit Saturn", "Транзитный Сатурн", "♄", True),
        ("Uranus", swe.URANUS, "Transit Uranus", "Транзитный Уран", "♅", True),
        ("Neptune", swe.NEPTUNE, "Transit Neptune", "Транзитный Нептун", "♆", True),
        ("Pluto", swe.PLUTO, "Transit Pluto", "Транзитный Плутон", "♇", True),
        ("North Node", node_id, f"Transit North Node{node_suffix}", f"Транз. Сев. Узел{node_suffix}", "☊", True),
        ("Lilith", lilith_id, f"Transit Lilith{lilith_suffix}", f"Транз. Лилит{lilith_suffix}", "⚸", True),
        ("Chiron", swe.CHIRON, "Transit Chiron", "Транзитный Хирон", "⚷", True),
    ]

    transit_bodies_list: List[Dict[str, Any]] = []
    retrograde_count = 0
    t_sun_lon = 0.0
    t_moon_lon = 0.0

    for obj_key, swe_id, name_en, name_ru, glyph, is_aspectable in calc_targets:
        res, _ = swe.calc_ut(jd_target_ut, swe_id, ephe_flags)
        lon = res[0] % 360.0
        lat = res[1]
        dist = res[2]
        speed_lon = res[3]

        if obj_key == "Sun":
            t_sun_lon = lon
        elif obj_key == "Moon":
            t_moon_lon = lon

        sign_idx, d, m, s, formatted = deg_to_zodiac_dms(lon)
        sign_info = ZODIAC_SIGNS[sign_idx]

        t_house_num = get_house_for_longitude(lon, transit_raw_cusps)

        # --- N a t a l  data: pulled from the pre-calculated natal chart ---
        # Never recomputed from the transit longitude.
        t_body_id = obj_key
        n_body = _natal_for(t_body_id)
        if n_body is not None:
            n_sign_idx = n_body["sign_index"]
            n_sign_info = ZODIAC_SIGNS[n_sign_idx]
            n_house_num = n_body["house"]
            n_longitude = n_body["longitude"]
            n_sign_name_en = n_body["sign_name_en"]
            n_sign_name_ru = n_body["sign_name_ru"]
            n_sign_glyph = n_body["sign_glyph"]
            n_formatted_dms = n_body["formatted_dms"]
            n_degree_in_sign = n_body["degree_in_sign"]
            n_minute_in_sign = n_body["minute_in_sign"]
            n_second_in_sign = n_body["second_in_sign"]
            n_speed_deg_day = n_body["speed_deg_day"]
            n_speed_formatted = n_body["speed_formatted"]
            n_is_retrograde = n_body["is_retrograde"]
            n_motion_status = n_body["motion_status"]
            n_motion_status_ru = n_body["motion_status_ru"]
            n_motion_symbol = n_body["motion_symbol"]
        else:
            # Fallback: natal chart did not contain this body (shouldn't happen
            # for standard planets, but keep a safe default).
            n_house_num = get_house_for_longitude(lon, natal_raw_cusps)
            n_longitude = lon
            n_sign_info = sign_info
            n_sign_idx = sign_idx
            n_sign_name_en = sign_info["name_en"]
            n_sign_name_ru = sign_info["name_ru"]
            n_sign_glyph = sign_info["glyph"]
            n_formatted_dms = formatted
            n_degree_in_sign = d
            n_minute_in_sign = m
            n_second_in_sign = s
            n_speed_deg_day = speed_lon
            n_speed_formatted = speed_info["speed_formatted"]
            n_is_retrograde = False
            n_motion_status = "Direct"
            n_motion_status_ru = "Прямое"
            n_motion_symbol = speed_info["motion_symbol"]

        speed_info = analyze_speed_and_motion(obj_key, speed_lon)
        if speed_info["is_retrograde"]:
            retrograde_count += 1

        transit_bodies_list.append({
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
            "house": t_house_num,
            "prog_house": t_house_num,
            "natal_house": n_house_num,
            "natal_longitude": round(n_longitude, 6),
            "natal_sign_index": n_sign_idx,
            "natal_sign_name_en": n_sign_name_en,
            "natal_sign_name_ru": n_sign_name_ru,
            "natal_sign_glyph": n_sign_glyph,
            "natal_degree_in_sign": n_degree_in_sign,
            "natal_minute_in_sign": n_minute_in_sign,
            "natal_second_in_sign": n_second_in_sign,
            "natal_formatted_dms": n_formatted_dms,
            "natal_speed_deg_day": n_speed_deg_day,
            "natal_speed_formatted": n_speed_formatted,
            "natal_is_retrograde": n_is_retrograde,
            "natal_motion_status": n_motion_status,
            "natal_motion_status_ru": n_motion_status_ru,
            "natal_motion_symbol": n_motion_symbol,
            "speed_deg_day": speed_lon,
            "speed_formatted": speed_info["speed_formatted"],
            "is_retrograde": speed_info["is_retrograde"],
            "is_stationary": speed_info["is_stationary"],
            "motion_status": speed_info["motion_status"],
            "motion_status_ru": speed_info["motion_status_ru"],
            "motion_symbol": speed_info["motion_symbol"],
            "mean_speed_deg_day": speed_info.get("mean_speed"),
            "speed_ratio_percent": speed_info.get("speed_ratio_percent"),
            "relative_speed_ru": speed_info.get("relative_speed_ru"),
            "is_aspectable": is_aspectable,
            "formatted_text": f"{name_en} in {sign_info['name_en']} {formatted}, in {t_house_num} House (T), {n_house_num} House (N)",
            "formatted_text_ru": f"{name_ru} в {sign_info['name_ru']} {formatted}, в {t_house_num} Доме (T), {n_house_num} Доме (N)",
        })

    # Add Transit South Node
    t_nn = next((b for b in transit_bodies_list if b["id"] == "North Node"), None)
    if t_nn:
        t_sn_lon = (t_nn["longitude"] + 180.0) % 360.0
        t_sn_sign_idx, t_sn_d, t_sn_m, t_sn_s, t_sn_formatted = deg_to_zodiac_dms(t_sn_lon)
        t_sn_sign = ZODIAC_SIGNS[t_sn_sign_idx]
        t_sn_t_house = get_house_for_longitude(t_sn_lon, transit_raw_cusps)

        # Natal South Node data from the natal chart
        n_sn_body = _natal_for("South Node")
        if n_sn_body:
            t_sn_n_house = n_sn_body["house"]
            n_sn_sign_idx = n_sn_body["sign_index"]
            n_sn_sign_info = n_sn_body["sign_name_ru"]
            n_sn_formatted = n_sn_body["formatted_dms"]
            n_sn_speed = n_sn_body["speed_deg_day"]
            n_sn_is_retro = n_sn_body["is_retrograde"]
            n_sn_motion_status = n_sn_body["motion_status"]
            n_sn_motion_status_ru = n_sn_body["motion_status_ru"]
            n_sn_motion_symbol = n_sn_body["motion_symbol"]
        else:
            t_sn_n_house = get_house_for_longitude(t_sn_lon, natal_raw_cusps)
            n_sn_sign_idx = t_sn_sign_idx
            n_sn_sign_info = t_sn_sign["name_ru"]
            n_sn_formatted = t_sn_formatted
            n_sn_speed = t_nn["speed_deg_day"]
            n_sn_is_retro = t_nn["is_retrograde"]
            n_sn_motion_status = t_nn["motion_status"]
            n_sn_motion_status_ru = t_nn["motion_status_ru"]
            n_sn_motion_symbol = t_nn["motion_symbol"]

        transit_bodies_list.append({
            "id": "South Node",
            "swe_id": None,
            "name_en": f"Transit South Node{node_suffix}",
            "name_ru": f"Транз. Южный Узел{node_suffix}",
            "glyph": "☋",
            "longitude": round(t_sn_lon, 6),
            "latitude": round(-t_nn["latitude"], 6),
            "distance_au": t_nn["distance_au"],
            "sign_index": t_sn_sign_idx,
            "sign_name_en": t_sn_sign["name_en"],
            "sign_name_ru": t_sn_sign["name_ru"],
            "sign_glyph": t_sn_sign["glyph"],
            "degree_in_sign": t_sn_d,
            "minute_in_sign": t_sn_m,
            "second_in_sign": t_sn_s,
            "formatted_dms": t_sn_formatted,
            "house": t_sn_t_house,
            "prog_house": t_sn_t_house,
            "natal_house": t_sn_n_house,
            "natal_longitude": n_sn_body["longitude"] if n_sn_body else round(t_sn_lon, 6),
            "natal_sign_index": n_sn_sign_idx,
            "natal_sign_name_ru": n_sn_sign_info,
            "natal_formatted_dms": n_sn_formatted,
            "natal_speed_deg_day": n_sn_speed,
            "natal_is_retrograde": n_sn_is_retro,
            "natal_motion_status": n_sn_motion_status,
            "natal_motion_status_ru": n_sn_motion_status_ru,
            "natal_motion_symbol": n_sn_motion_symbol,
            "speed_deg_day": t_nn["speed_deg_day"],
            "speed_formatted": t_nn["speed_formatted"],
            "is_retrograde": t_nn["is_retrograde"],
            "is_stationary": t_nn["is_stationary"],
            "motion_status": t_nn["motion_status"],
            "motion_status_ru": t_nn["motion_status_ru"],
            "motion_symbol": t_nn["motion_symbol"],
            "is_aspectable": True,
            "formatted_text": f"Transit South Node in {t_sn_sign['name_en']} {t_sn_formatted}",
            "formatted_text_ru": f"Транз. Южный Узел в {t_sn_sign['name_ru']} {t_sn_formatted}",
        })

    # Add Transit Part of Fortune
    t_asc_deg = transit_angles["ASC"]["longitude"]
    t_sun_house = get_house_for_longitude(t_sun_lon, transit_raw_cusps)
    t_is_day = t_sun_house in (7, 8, 9, 10, 11, 12)
    fortune_sect = natal_inp.get("fortune_sect", True)
    if fortune_sect:
        if t_is_day:
            t_fortune_lon = (t_asc_deg + t_moon_lon - t_sun_lon) % 360.0
        else:
            t_fortune_lon = (t_asc_deg + t_sun_lon - t_moon_lon) % 360.0
    else:
        t_fortune_lon = (t_asc_deg + t_moon_lon - t_sun_lon) % 360.0

    t_f_idx, t_f_d, t_f_m, t_f_s, t_f_fmt = deg_to_zodiac_dms(t_fortune_lon)
    t_f_sign = ZODIAC_SIGNS[t_f_idx]
    t_f_t_house = get_house_for_longitude(t_fortune_lon, transit_raw_cusps)

    # Natal Part of Fortune from the natal chart (never recompute)
    t_f_n_house: Optional[int] = None
    n_fortune_body = _natal_for("Fortune")
    if n_fortune_body:
        t_f_n_house = n_fortune_body["house"]

    transit_bodies_list.append({
        "id": "Fortune",
        "swe_id": None,
        "name_en": "Transit Part of Fortune",
        "name_ru": "Транзитный Парс Фортуны",
        "glyph": "⊗",
        "longitude": round(t_fortune_lon, 6),
        "latitude": 0.0,
        "distance_au": 1.0,
        "sign_index": t_f_idx,
        "sign_name_en": t_f_sign["name_en"],
        "sign_name_ru": t_f_sign["name_ru"],
        "sign_glyph": t_f_sign["glyph"],
        "degree_in_sign": t_f_d,
        "minute_in_sign": t_f_m,
        "second_in_sign": t_f_s,
        "formatted_dms": t_f_fmt,
        "house": t_f_t_house,
        "prog_house": t_f_t_house,
        "natal_house": t_f_n_house,
        "natal_longitude": n_fortune_body["longitude"] if n_fortune_body else round(t_fortune_lon, 6),
        "natal_sign_index": n_fortune_body["sign_index"] if n_fortune_body else t_f_idx,
        "natal_sign_name_ru": n_fortune_body["sign_name_ru"] if n_fortune_body else t_f_sign["name_ru"],
        "natal_formatted_dms": n_fortune_body["formatted_dms"] if n_fortune_body else t_f_fmt,
        "natal_speed_deg_day": n_fortune_body["speed_deg_day"] if n_fortune_body else None,
        "natal_is_retrograde": n_fortune_body["is_retrograde"] if n_fortune_body else False,
        "natal_motion_status": n_fortune_body["motion_status"] if n_fortune_body else "Direct",
        "natal_motion_status_ru": n_fortune_body["motion_status_ru"] if n_fortune_body else "Расчётная точка",
        "natal_motion_symbol": n_fortune_body["motion_symbol"] if n_fortune_body else "•",
        "speed_deg_day": None,
        "speed_formatted": "N/A",
        "is_retrograde": False,
        "is_stationary": False,
        "motion_status": "Direct",
        "motion_status_ru": "Расчётная точка",
        "motion_symbol": "•",
        "is_aspectable": True,
        "formatted_text": f"Transit Part of Fortune in {t_f_sign['name_en']} {t_f_fmt}",
        "formatted_text_ru": f"Транз. Парс Фортуны в {t_f_sign['name_ru']} {t_f_fmt}",
    })

    # Moon phase calculation
    moon_sun_elongation = (t_moon_lon - t_sun_lon) % 360.0
    if moon_sun_elongation < 45.0:
        moon_phase_ru = "Новолуние / Молодая Луна"
    elif moon_sun_elongation < 90.0:
        moon_phase_ru = "1-я четверть (Растущий серп)"
    elif moon_sun_elongation < 135.0:
        moon_phase_ru = "Первая квадратура (Растущая Луна)"
    elif moon_sun_elongation < 180.0:
        moon_phase_ru = "Растущая Луна (Выпуклая)"
    elif moon_sun_elongation < 225.0:
        moon_phase_ru = "Полнолуние"
    elif moon_sun_elongation < 270.0:
        moon_phase_ru = "Убывающая Луна (Рассеивающая)"
    elif moon_sun_elongation < 315.0:
        moon_phase_ru = "Последняя квадратура (Убывающая)"
    else:
        moon_phase_ru = "Балзамическая Луна (Старый серп)"

    # Assign occupants to houses
    for h in transit_houses_data["houses"]:
        h_num = h["number"]
        occ = [b for b in transit_bodies_list if b["prog_house"] == h_num]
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

    # 3. Calculate Transit-to-Natal Aspects (T → N)
    effective_max_orb = min(float(max_aspect_orb or 3.0), 5.0)

    t_aspect_sources = list(transit_bodies_list)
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

    # Future transit step (+0.1 day for velocity and applying/separating detection)
    dt_transit = 0.1
    jd_transit_future = jd_target_ut + dt_transit

    transit_to_natal_aspects: List[Dict[str, Any]] = []

    for tb in t_aspect_sources:
        t_id = tb["id"]
        t_lon = tb["longitude"]

        if tb.get("swe_id") is not None:
            try:
                res_fut, _ = swe.calc_ut(jd_transit_future, tb["swe_id"], swe.FLG_SWIEPH)
                t_fut_lon = res_fut[0] % 360.0
            except Exception:
                spd = tb.get("speed_deg_day") or 0.0
                t_fut_lon = (t_lon + spd * dt_transit) % 360.0
        else:
            spd = tb.get("speed_deg_day") or 0.0
            t_fut_lon = (t_lon + spd * dt_transit) % 360.0

        for nb in n_aspect_targets:
            n_id = nb["id"]
            n_lon = nb["longitude"]

            sep_now = calculate_angular_separation(t_lon, n_lon)
            sep_fut = calculate_angular_separation(t_fut_lon, n_lon)

            for asp_def in ASPECTS_DEFINITION:
                if not asp_def["is_major"]:
                    continue

                target_angle = asp_def["angle"]
                limit_orb = effective_max_orb

                # Specialized realistic transit orbs if not overridden:
                # Sun/Moon: up to limit_orb; Saturn/Jupiter: up to limit_orb; Uranus/Neptune/Pluto: 1.5°
                if custom_orbs and asp_def["id"] in custom_orbs:
                    limit_orb = min(custom_orbs[asp_def["id"]], 5.0)

                orb_diff = abs(sep_now - target_angle)

                if orb_diff <= limit_orb:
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

                    formatted_sentence_ru = format_transit_aspect_sentence_ru(
                        transit_id=t_id,
                        transit_lon=t_lon,
                        aspect_id=asp_def["id"],
                        natal_id=n_id,
                        natal_lon=n_lon,
                        orb_deg=orb_diff
                    )

                    transit_to_natal_aspects.append({
                        "type": "transit_to_natal",
                        "prog_body_id": t_id,
                        "prog_body_name_en": tb["name_en"],
                        "prog_body_name_ru": tb["name_ru"],
                        "prog_body_glyph": tb["glyph"],
                        "prog_body_lon": round(t_lon, 6),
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
                        "formatted_text": f"{tb['name_en']} {asp_def['name_en']} {nb['name_en']} (orb: {format_orb_short(orb_diff)})",
                        "formatted_text_ru": formatted_sentence_ru,
                    })

    # Sort aspects by orb tightness
    transit_to_natal_aspects.sort(key=lambda x: x["orb_deg"])

    # 4. Formatted Russian Text Report
    text_lines = [
        "============================================================",
        "ПРОТОКОЛ АСТРОНОМИЧЕСКОГО РАСЧЁТА ТРАНЗИТОВ (TRANSITS)",
        "Ядро расчёта: Swiss Ephemeris C-Core (Высокоточные эфемериды)",
        "============================================================",
        f"Дата и время транзита: {target_date} {target_time} ({tgt_city or 'Не указан'})",
        f"Юлианский день (UT)  : {jd_target_ut:.6f}",
        f"Фаза Луны            : {moon_phase_ru} (Элонгация: {moon_sun_elongation:.1f}°)",
        f"Ретроградных планет  : {retrograde_count}",
        "------------------------------------------------------------",
        "ТЕКУЩИЕ ПОЛОЖЕНИЯ ТРАНЗИТНЫХ ПЛАНЕТ:",
    ]
    for b in transit_bodies_list:
        retro_str = " [℞]" if b["is_retrograde"] else ""
        text_lines.append(f"  {b['glyph']} {b['name_ru']:<22}: {b['sign_name_ru']} {b['formatted_dms']}{retro_str} (Дом T: {b['prog_house']}, Дом N: {b['natal_house']})")
    text_lines.append("------------------------------------------------------------")
    text_lines.append(f"ТРАНЗИТНЫЕ АСПЕКТЫ К НАТАЛЬНОЙ КАРТЕ (Всего: {len(transit_to_natal_aspects)}):")
    for asp in transit_to_natal_aspects:
        text_lines.append(f"  • {asp['formatted_text_ru']} | {asp['status_ru']} (Орбис: {asp['orb_short']}, Точность: {asp['tightness_pct']}%)")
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
        },
        "target_time_data": target_time_data,
        "transit_telemetry": {
            "jd_target_ut": jd_target_ut,
            "jd_natal_ut": jd_natal_ut,
            "moon_phase_ru": moon_phase_ru,
            "moon_sun_elongation_deg": round(moon_sun_elongation, 2),
            "retrograde_count": retrograde_count,
        },
        "houses_data": transit_houses_data,
        "angles": transit_angles,
        "celestial_bodies": transit_bodies_list,
        "aspects_transit_to_natal": transit_to_natal_aspects,
        "aspects_prog_to_natal": transit_to_natal_aspects, # For compatibility with common view components
        "formatted_text_ru": formatted_text_ru,
    }
