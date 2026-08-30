"""
AstroCalc Houses & Angles Module
Calculates 1-12 house cusps, chart angles (ASC, DSC, MC, IC, Vertex, East Point),
and provides rigorous house placement for any celestial longitude.
"""

from typing import List, Dict, Any, Tuple
import swisseph as swe
from .constants import ZODIAC_SIGNS, HOUSE_SYSTEMS
from .time_utils import deg_to_zodiac_dms, format_deg_to_dms

# Sign rulers
SIGN_RULERS_TRADITIONAL = {
    "Aries": "Mars",
    "Taurus": "Venus",
    "Gemini": "Mercury",
    "Cancer": "Moon",
    "Leo": "Sun",
    "Virgo": "Mercury",
    "Libra": "Venus",
    "Scorpio": "Mars",
    "Sagittarius": "Jupiter",
    "Capricorn": "Saturn",
    "Aquarius": "Saturn",
    "Pisces": "Jupiter",
}

SIGN_RULERS_MODERN = {
    "Aries": "Mars",
    "Taurus": "Venus",
    "Gemini": "Mercury",
    "Cancer": "Moon",
    "Leo": "Sun",
    "Virgo": "Mercury",
    "Libra": "Venus",
    "Scorpio": "Pluto",
    "Sagittarius": "Jupiter",
    "Capricorn": "Saturn",
    "Aquarius": "Uranus",
    "Pisces": "Neptune",
}

def calculate_houses_and_angles(
    jd_ut: float,
    lat: float,
    lon: float,
    house_system_code: str = "P"
) -> Dict[str, Any]:
    """
    Calculates 12 house cusps and cardinal angles using Swiss Ephemeris.
    """
    hsys_code = house_system_code.upper()
    if hsys_code not in HOUSE_SYSTEMS:
        hsys_code = "P"
        
    cusps_tuple, ascmc_tuple = swe.houses_ex(jd_ut, lat, lon, hsys_code.encode("ascii"))
    
    # 12 cusps (0-indexed in array -> houses 1 to 12)
    raw_cusps = list(cusps_tuple[:12])
    
    # Angles
    asc_deg = ascmc_tuple[0] % 360.0
    mc_deg = ascmc_tuple[1] % 360.0
    armc_deg = ascmc_tuple[2] % 360.0
    vertex_deg = ascmc_tuple[3] % 360.0
    east_point_deg = ascmc_tuple[4] % 360.0
    
    dsc_deg = (asc_deg + 180.0) % 360.0
    ic_deg = (mc_deg + 180.0) % 360.0
    antivertex_deg = (vertex_deg + 180.0) % 360.0
    
    def build_angle_dict(id_str: str, name_en: str, name_ru: str, deg_val: float) -> Dict[str, Any]:
        sign_idx, d, m, s, formatted = deg_to_zodiac_dms(deg_val)
        sign_info = ZODIAC_SIGNS[sign_idx]
        return {
            "id": id_str,
            "name_en": name_en,
            "name_ru": name_ru,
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
        
    angles = {
        "ASC": build_angle_dict("ASC", "Ascendant (ASC)", "Асцендент (ASC)", asc_deg),
        "DSC": build_angle_dict("DSC", "Descendant (DSC)", "Десцендент (DSC)", dsc_deg),
        "MC": build_angle_dict("MC", "Medium Coeli (MC)", "Середина Неба (MC)", mc_deg),
        "IC": build_angle_dict("IC", "Imum Coeli (IC)", "Глубина Неба (IC)", ic_deg),
        "Vertex": build_angle_dict("Vertex", "Vertex (Vx)", "Вертекс (Vx)", vertex_deg),
        "AntiVertex": build_angle_dict("AntiVertex", "Anti-Vertex (Av)", "Антивертекс (Av)", antivertex_deg),
        "EastPoint": build_angle_dict("EastPoint", "East Point (Equat. ASC)", "Восточная точка (EP)", east_point_deg),
    }
    
    # Process 12 houses
    houses_list: List[Dict[str, Any]] = []
    for i in range(12):
        house_num = i + 1
        cusp_deg = raw_cusps[i] % 360.0
        next_cusp_deg = raw_cusps[(i + 1) % 12] % 360.0
        
        # Calculate house span in degrees
        span = (next_cusp_deg - cusp_deg) % 360.0
        if span == 0.0:
            span = 30.0 # fallback for equal systems
            
        sign_idx, d, m, s, formatted = deg_to_zodiac_dms(cusp_deg)
        sign_info = ZODIAC_SIGNS[sign_idx]
        
        houses_list.append({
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
            "formatted_text": f"{house_num} House: {sign_info['name_en']} {formatted}",
            "formatted_text_ru": f"{house_num} Дом: {sign_info['name_ru']} {formatted}",
            "ruler_traditional": SIGN_RULERS_TRADITIONAL.get(sign_info["name_en"], ""),
            "ruler_modern": SIGN_RULERS_MODERN.get(sign_info["name_en"], ""),
        })
        
    return {
        "house_system_code": hsys_code,
        "house_system_name": HOUSE_SYSTEMS[hsys_code]["name_ru"],
        "house_system_desc": HOUSE_SYSTEMS[hsys_code]["desc"],
        "raw_cusps": raw_cusps,
        "houses": houses_list,
        "angles": angles,
        "armc_deg": armc_deg,
    }

def get_house_for_longitude(longitude: float, raw_cusps: List[float]) -> int:
    """
    Determines which of the 12 houses (1-12) a given celestial longitude falls into.
    Properly handles boundary crossing at 0° Aries.
    """
    lon = longitude % 360.0
    for i in range(12):
        c1 = raw_cusps[i] % 360.0
        c2 = raw_cusps[(i + 1) % 12] % 360.0
        
        if c1 < c2:
            if c1 <= lon < c2:
                return i + 1
        else: # house wraps across 360°/0° Aries
            if lon >= c1 or lon < c2:
                return i + 1
                
    return 1 # Fallback
