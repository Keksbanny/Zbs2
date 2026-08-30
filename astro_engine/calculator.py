"""
AstroCalc Master Calculator Engine
Computes complete astronomical and astrological natal chart state using Swiss Ephemeris.
"""

from typing import Dict, Any, List, Optional
import swisseph as swe
from .constants import OBJECT_METADATA, ZODIAC_SIGNS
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
from .aspects import calculate_aspects

def calculate_natal_chart(
    birth_date: str,           # "YYYY-MM-DD"
    birth_time: str,           # "HH:MM:SS" or "HH:MM"
    latitude: Any,             # float or DMS string
    longitude: Any,            # float or DMS string
    city_name: str = "",
    country_name: str = "",
    region_name: str = "",
    timezone_str: str = "",    # e.g. "Europe/Moscow", "America/New_York", "+03:00"
    utc_offset: Optional[float] = None,  # Manual UTC/GMT offset override in hours
    house_system: str = "P",   # 'P' Placidus, 'K' Koch, 'W' Whole Sign, etc.
    node_type: str = "true",   # "true" or "mean"
    lilith_type: str = "mean", # "mean" or "true"
    fortune_sect: bool = True, # Use Day/Night formula for Part of Fortune
    include_minor_aspects: bool = True,
    custom_orbs: Optional[Dict[str, float]] = None
) -> Dict[str, Any]:
    """
    Executes full Swiss Ephemeris calculation for a natal chart.
    """
    # 1. Initialize ephemeris
    init_ephemeris()
    
    # 2. Parse coordinates
    lat_val = parse_coordinate_string(latitude, is_lat=True)
    lon_val = parse_coordinate_string(longitude, is_lat=False)
    
    # 3. Resolve timezone and compute exact Julian Day & sidereal time
    time_data = resolve_datetime_and_utc(
        birth_date=birth_date,
        birth_time=birth_time,
        timezone_str=timezone_str,
        lat=lat_val,
        lon=lon_val,
        utc_offset=utc_offset,
    )
    jd_ut = time_data["julian_day_ut"]
    
    # 4. Calculate houses and angles
    houses_data = calculate_houses_and_angles(
        jd_ut=jd_ut,
        lat=lat_val,
        lon=lon_val,
        house_system_code=house_system
    )
    raw_cusps = houses_data["raw_cusps"]
    angles = houses_data["angles"]
    asc_deg = angles["ASC"]["longitude"]
    
    # 5. Calculate celestial bodies
    bodies_list: List[Dict[str, Any]] = []
    
    # Body selection table
    node_id = swe.TRUE_NODE if node_type.lower() == "true" else swe.MEAN_NODE
    node_name_suffix = " (True)" if node_type.lower() == "true" else " (Mean)"
    
    lilith_id = swe.OSCU_APOG if lilith_type.lower() == "true" else swe.MEAN_APOG
    lilith_name_suffix = " (True)" if lilith_type.lower() == "true" else " (Mean)"
    
    calc_targets = [
        ("Sun", swe.SUN, "Sun", "Солнце", "☉", True),
        ("Moon", swe.MOON, "Moon", "Луна", "☽", True),
        ("Mercury", swe.MERCURY, "Mercury", "Меркурий", "☿", True),
        ("Venus", swe.VENUS, "Venus", "Венера", "♀", True),
        ("Mars", swe.MARS, "Mars", "Марс", "♂", True),
        ("Jupiter", swe.JUPITER, "Jupiter", "Юпитер", "♃", True),
        ("Saturn", swe.SATURN, "Saturn", "Сатурн", "♄", True),
        ("Uranus", swe.URANUS, "Uranus", "Уран", "♅", True),
        ("Neptune", swe.NEPTUNE, "Neptune", "Нептун", "♆", True),
        ("Pluto", swe.PLUTO, "Pluto", "Плутон", "♇", True),
        ("North Node", node_id, f"North Node{node_name_suffix}", f"Северный Узел{node_name_suffix}", "☊", True),
        ("Lilith", lilith_id, f"Lilith{lilith_name_suffix}", f"Лилит{lilith_name_suffix}", "⚸", True),
        ("Chiron", swe.CHIRON, "Chiron", "Хирон", "⚷", True),
    ]
    
    ephe_flags = swe.FLG_SWIEPH | swe.FLG_SPEED
    
    sun_lon = 0.0
    moon_lon = 0.0
    sun_house = 1
    
    for obj_key, swe_id, name_en, name_ru, glyph, is_aspectable in calc_targets:
        try:
            res, _ = swe.calc_ut(jd_ut, swe_id, ephe_flags)
        except Exception as e:
            # No silent fallback to the lower-precision Moshier ephemeris:
            # fail loudly so the caller gets a clear, actionable error.
            raise RuntimeError(
                "Ошибка расчёта позиции тела '{0}' через Swiss Ephemeris. "
                "Эфемеридные файлы повреждены или недоступны.".format(obj_key)
            ) from e
            
        lon = res[0] % 360.0
        lat = res[1]
        dist = res[2]
        speed_lon = res[3]
        speed_lat = res[4]
        speed_dist = res[5]
        
        if obj_key == "Sun":
            sun_lon = lon
        elif obj_key == "Moon":
            moon_lon = lon
            
        sign_idx, d, m, s, formatted = deg_to_zodiac_dms(lon)
        sign_info = ZODIAC_SIGNS[sign_idx]
        house_num = get_house_for_longitude(lon, raw_cusps)
        
        if obj_key == "Sun":
            sun_house = house_num
            
        speed_info = analyze_speed_and_motion(obj_key, speed_lon)
        
        body_dict = {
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
            "house": house_num,
            "speed_deg_day": speed_info["speed_deg_day"],
            "speed_formatted": speed_info["speed_formatted"],
            "is_retrograde": speed_info["is_retrograde"],
            "is_stationary": speed_info["is_stationary"],
            "motion_status": speed_info["motion_status"],
            "motion_status_ru": speed_info["motion_status_ru"],
            "motion_symbol": speed_info["motion_symbol"],
            "mean_speed_deg_day": speed_info["mean_speed_deg_day"],
            "speed_ratio_percent": speed_info["speed_ratio_percent"],
            "relative_speed": speed_info["relative_speed"],
            "relative_speed_ru": speed_info["relative_speed_ru"],
            "is_aspectable": is_aspectable,
            "formatted_text": f"{name_en} in {sign_info['name_en']} {formatted}, in {house_num} House",
            "formatted_text_ru": f"{name_ru} в {sign_info['name_ru']} {formatted}, в {house_num} Доме",
        }
        bodies_list.append(body_dict)
        
    # 6. Add South Node (exact 180° from North Node)
    north_node = next((b for b in bodies_list if b["id"] == "North Node"), None)
    if north_node:
        sn_lon = (north_node["longitude"] + 180.0) % 360.0
        sn_sign_idx, sn_d, sn_m, sn_s, sn_formatted = deg_to_zodiac_dms(sn_lon)
        sn_sign = ZODIAC_SIGNS[sn_sign_idx]
        sn_house = get_house_for_longitude(sn_lon, raw_cusps)
        sn_speed_info = analyze_speed_and_motion("South Node", north_node["speed_deg_day"])
        
        bodies_list.append({
            "id": "South Node",
            "swe_id": None,
            "name_en": f"South Node{node_name_suffix}",
            "name_ru": f"Южный Узел{node_name_suffix}",
            "glyph": "☋",
            "longitude": round(sn_lon, 6),
            "latitude": round(-north_node["latitude"], 6),
            "distance_au": north_node["distance_au"],
            "sign_index": sn_sign_idx,
            "sign_name_en": sn_sign["name_en"],
            "sign_name_ru": sn_sign["name_ru"],
            "sign_glyph": sn_sign["glyph"],
            "degree_in_sign": sn_d,
            "minute_in_sign": sn_m,
            "second_in_sign": sn_s,
            "formatted_dms": sn_formatted,
            "house": sn_house,
            "speed_deg_day": sn_speed_info["speed_deg_day"],
            "speed_formatted": sn_speed_info["speed_formatted"],
            "is_retrograde": sn_speed_info["is_retrograde"],
            "is_stationary": sn_speed_info["is_stationary"],
            "motion_status": sn_speed_info["motion_status"],
            "motion_status_ru": sn_speed_info["motion_status_ru"],
            "motion_symbol": sn_speed_info["motion_symbol"],
            "mean_speed_deg_day": sn_speed_info["mean_speed_deg_day"],
            "speed_ratio_percent": sn_speed_info["speed_ratio_percent"],
            "relative_speed": sn_speed_info["relative_speed"],
            "relative_speed_ru": sn_speed_info["relative_speed_ru"],
            "is_aspectable": False,
            "formatted_text": f"South Node in {sn_sign['name_en']} {sn_formatted}, in {sn_house} House",
            "formatted_text_ru": f"Южный Узел в {sn_sign['name_ru']} {sn_formatted}, в {sn_house} Доме",
        })
        
    # 7. Calculate Part of Fortune (Pars Fortunae)
    # Day chart: Sun in houses 7, 8, 9, 10, 11, 12 (above horizon)
    # Night chart: Sun in houses 1, 2, 3, 4, 5, 6 (below horizon)
    is_day_chart = sun_house in (7, 8, 9, 10, 11, 12)
    
    if fortune_sect:
        if is_day_chart:
            # Day: Asc + Moon - Sun
            fortune_lon = (asc_deg + moon_lon - sun_lon) % 360.0
            fortune_formula_desc = "Day formula: ASC + Moon - Sun"
        else:
            # Night: Asc + Sun - Moon
            fortune_lon = (asc_deg + sun_lon - moon_lon) % 360.0
            fortune_formula_desc = "Night formula: ASC + Sun - Moon"
    else:
        # Classical constant formula
        fortune_lon = (asc_deg + moon_lon - sun_lon) % 360.0
        fortune_formula_desc = "Fixed formula: ASC + Moon - Sun"
        
    f_sign_idx, f_d, f_m, f_s, f_formatted = deg_to_zodiac_dms(fortune_lon)
    f_sign = ZODIAC_SIGNS[f_sign_idx]
    f_house = get_house_for_longitude(fortune_lon, raw_cusps)
    
    bodies_list.append({
        "id": "Fortune",
        "swe_id": None,
        "name_en": "Part of Fortune",
        "name_ru": "Парс Фортуны",
        "glyph": "⊗",
        "longitude": round(fortune_lon, 6),
        "latitude": 0.0,
        "distance_au": 1.0,
        "sign_index": f_sign_idx,
        "sign_name_en": f_sign["name_en"],
        "sign_name_ru": f_sign["name_ru"],
        "sign_glyph": f_sign["glyph"],
        "degree_in_sign": f_d,
        "minute_in_sign": f_m,
        "second_in_sign": f_s,
        "formatted_dms": f_formatted,
        "house": f_house,
        "speed_deg_day": None,
        "speed_formatted": "N/A",
        "is_retrograde": False,
        "is_stationary": False,
        "motion_status": "Direct",
        "motion_status_ru": "Расчётная точка",
        "motion_symbol": "•",
        "mean_speed_deg_day": None,
        "speed_ratio_percent": None,
        "relative_speed": "N/A",
        "relative_speed_ru": fortune_formula_desc,
        "is_aspectable": False,
        "formatted_text": f"Part of Fortune in {f_sign['name_en']} {f_formatted}, in {f_house} House",
        "formatted_text_ru": f"Парс Фортуны в {f_sign['name_ru']} {f_formatted}, в {f_house} Доме",
    })
    
    # 8. Add Vertex to bodies list for visualization
    vx_lon = angles["Vertex"]["longitude"]
    vx_sign_idx, vx_d, vx_m, vx_s, vx_formatted = deg_to_zodiac_dms(vx_lon)
    vx_sign = ZODIAC_SIGNS[vx_sign_idx]
    vx_house = get_house_for_longitude(vx_lon, raw_cusps)
    
    bodies_list.append({
        "id": "Vertex",
        "swe_id": None,
        "name_en": "Vertex",
        "name_ru": "Вертекс",
        "glyph": "Vx",
        "longitude": round(vx_lon, 6),
        "latitude": 0.0,
        "distance_au": 1.0,
        "sign_index": vx_sign_idx,
        "sign_name_en": vx_sign["name_en"],
        "sign_name_ru": vx_sign["name_ru"],
        "sign_glyph": vx_sign["glyph"],
        "degree_in_sign": vx_d,
        "minute_in_sign": vx_m,
        "second_in_sign": vx_s,
        "formatted_dms": vx_formatted,
        "house": vx_house,
        "speed_deg_day": None,
        "speed_formatted": "N/A",
        "is_retrograde": False,
        "is_stationary": False,
        "motion_status": "Direct",
        "motion_status_ru": "Угловая точка",
        "motion_symbol": "•",
        "mean_speed_deg_day": None,
        "speed_ratio_percent": None,
        "relative_speed": "N/A",
        "relative_speed_ru": "Угловая точка (электрический десцендент)",
        "is_aspectable": False,
        "formatted_text": f"Vertex in {vx_sign['name_en']} {vx_formatted}, in {vx_house} House",
        "formatted_text_ru": f"Вертекс в {vx_sign['name_ru']} {vx_formatted}, в {vx_house} Доме",
    })
    
    # 9. Assign list of occupants to each house
    for h in houses_data["houses"]:
        h_num = h["number"]
        occupants = [b for b in bodies_list if b["house"] == h_num]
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
            for b in occupants
        ]
        h["planet_count"] = len(occupants)
        
    # 10. Calculate all Aspects
    aspects = calculate_aspects(
        bodies=bodies_list,
        jd_ut=jd_ut,
        custom_orbs=custom_orbs,
        include_minor=include_minor_aspects,
        include_angles=True,
        angles_dict=angles
    )
    
    # 11. Compile summary metadata
    return {
        "input_params": {
            "birth_date": birth_date,
            "birth_time": birth_time,
            "latitude": lat_val,
            "longitude": lon_val,
            "latitude_formatted": format_coordinate_dms(lat_val, is_lat=True),
            "longitude_formatted": format_coordinate_dms(lon_val, is_lat=False),
            "city_name": city_name,
            "country_name": country_name,
            "region_name": region_name,
            "timezone_str": timezone_str,
            "utc_offset": str(utc_offset) if utc_offset is not None else "",
            "house_system": house_system,
            "node_type": node_type,
            "lilith_type": lilith_type,
            "fortune_sect": fortune_sect,
            "include_minor_aspects": include_minor_aspects,
        },
        "time_data": time_data,
        "is_day_chart": is_day_chart,
        "sect": "Day (Дневная карта)" if is_day_chart else "Night (Ночная карта)",
        "ephemeris_info": get_ephemeris_info(),
        "houses_data": houses_data,
        "angles": angles,
        "celestial_bodies": bodies_list,
        "aspects": aspects,
    }
