"""
AstroCalc Aspects Calculation Module
Calculates precise angular separation, exact orbs, and rigorous Applying/Separating dynamics,
with comprehensive house assignments and natural-language Russian descriptions.
"""

from typing import List, Dict, Any, Optional
import swisseph as swe
from .constants import ASPECTS_DEFINITION, OBJECT_METADATA, ZODIAC_SIGNS
from .time_utils import format_deg_to_dms, deg_to_zodiac_dms

# Russian prepositional declension for zodiac signs
ZODIAC_PREP_RU = [
    "в Овне", "в Тельце", "в Близнецах", "в Раке",
    "во Льве", "в Деве", "в Весах", "в Скорпионе",
    "в Стрельце", "в Козероге", "в Водолее", "в Рыбах"
]

def format_house_prep_ru(house_num: int) -> str:
    """Formats house with correct Russian preposition."""
    if house_num == 2:
        return "во 2 доме"
    return f"в {house_num} доме"

def format_body_full_label(
    name_ru: str,
    degree_in_sign: int,
    minute_in_sign: int,
    house: int,
    sign_index: int,
    is_retrograde: bool = False,
    is_angle: bool = False,
    angle_code: str = ""
) -> str:
    """
    Creates an exact, canonical Russian description of a planet or angle:
    e.g. 'Солнце 26°10\' в 4 доме в Тельце'
    e.g. 'Асцендент 2°06\' в 1 доме в Козероге'
    e.g. 'Нептун (R) 9°52\' в 1 доме в Козероге'
    """
    sign_prep = ZODIAC_PREP_RU[sign_index % 12]
    house_prep = format_house_prep_ru(house)
    deg_str = f"{degree_in_sign}°{minute_in_sign:02d}'"
    retro_str = " (R)" if is_retrograde else ""
    
    if is_angle:
        if angle_code == "ASC":
            return f"Асцендент (1 дом) {deg_str} {sign_prep}"
        elif angle_code == "MC":
            return f"Середина Неба (10 дом MC) {deg_str} {sign_prep}"
        elif angle_code == "IC":
            return f"IC (4 дом Надир) {deg_str} {sign_prep}"
        elif angle_code == "DSC":
            return f"Десцендент (7 дом) {deg_str} {sign_prep}"
        elif angle_code == "Vertex":
            return f"Вертекс {deg_str} {house_prep} {sign_prep}"
        return f"{name_ru} {deg_str} {house_prep} {sign_prep}"
        
    return f"{name_ru}{retro_str} {deg_str} {house_prep} {sign_prep}"

def calculate_angular_separation(lon1: float, lon2: float) -> float:
    """Calculates shortest angular distance between two longitudes on 360° circle."""
    diff = abs(lon1 - lon2) % 360.0
    if diff > 180.0:
        diff = 360.0 - diff
    return diff

def calculate_aspects(
    bodies: List[Dict[str, Any]],
    jd_ut: float,
    custom_orbs: Optional[Dict[str, float]] = None,
    include_minor: bool = True,
    include_angles: bool = True,
    angles_dict: Optional[Dict[str, Any]] = None
) -> List[Dict[str, Any]]:
    """
    Calculates all astrological aspects between celestial bodies and cardinal points/angles
    with exact orbs, applying/separating dynamics, and rich descriptive texts grouped by houses.
    """
    aspects_list: List[Dict[str, Any]] = []
    
    # Filter aspectable bodies
    targets: List[Dict[str, Any]] = []
    for b in bodies:
        if b.get("is_aspectable", True):
            targets.append({
                "id": b["id"],
                "swe_id": b.get("swe_id"),
                "name_en": b["name_en"],
                "name_ru": b["name_ru"],
                "glyph": b["glyph"],
                "longitude": b["longitude"],
                "speed_deg_day": b.get("speed_deg_day"),
                "sign_index": b.get("sign_index", int(b["longitude"] // 30)),
                "sign_name_ru": b.get("sign_name_ru", ""),
                "degree_in_sign": b.get("degree_in_sign", int(b["longitude"] % 30)),
                "minute_in_sign": b.get("minute_in_sign", int((b["longitude"] % 1) * 60)),
                "house": b.get("house", 1),
                "is_retrograde": b.get("is_retrograde", False),
                "is_angle": False,
                "angle_code": "",
            })
            
    # Include major cardinal angles and points (ASC, MC, IC, DSC, Vertex)
    if include_angles and angles_dict:
        angle_configs = [
            ("ASC", "Ascendant (ASC)", "Асцендент (1 дом)", "ASC", 1),
            ("MC", "Midheaven (MC)", "Середина Неба (10 дом MC)", "MC", 10),
            ("IC", "Imum Coeli (IC)", "IC (4 дом Надир)", "IC", 4),
            ("DSC", "Descendant (DSC)", "Десцендент (7 дом)", "DSC", 7),
            ("Vertex", "Vertex (Vx)", "Вертекс", "Vx", 7),
        ]
        for code, name_en, name_ru, glyph, house_num in angle_configs:
            if code in angles_dict:
                ang = angles_dict[code]
                targets.append({
                    "id": code,
                    "swe_id": None,
                    "name_en": name_en,
                    "name_ru": name_ru,
                    "glyph": glyph,
                    "longitude": ang["longitude"],
                    "speed_deg_day": 360.9856, # Earth diurnal rotation
                    "sign_index": ang["sign_index"],
                    "sign_name_ru": ang["sign_name_ru"],
                    "degree_in_sign": ang["degree_in_sign"],
                    "minute_in_sign": ang["minute_in_sign"],
                    "house": house_num,
                    "is_retrograde": False,
                    "is_angle": True,
                    "angle_code": code,
                })

    # Prepare delta time for Applying/Separating check (dt = 1 hour = 1/24 day)
    dt_day = 1.0 / 24.0
    jd_future = jd_ut + dt_day
    
    # Precompute future positions for all targets
    future_positions: Dict[str, float] = {}
    for b in targets:
        b_id = b["id"]
        if b.get("is_angle", False):
            # Angles rotate ~15.04107° per hour eastward
            future_positions[b_id] = (b["longitude"] + 15.04107) % 360.0
        elif b.get("swe_id") is not None:
            try:
                res_future, _ = swe.calc_ut(jd_future, b["swe_id"], swe.FLG_SWIEPH)
                future_positions[b_id] = res_future[0] % 360.0
            except Exception:
                speed = b.get("speed_deg_day") or 0.0
                future_positions[b_id] = (b["longitude"] + speed * dt_day) % 360.0
        else:
            speed = b.get("speed_deg_day") or 0.0
            future_positions[b_id] = (b["longitude"] + speed * dt_day) % 360.0
            
    # Iterate over all distinct pairs (i < j)
    num_bodies = len(targets)
    for i in range(num_bodies):
        for j in range(i + 1, num_bodies):
            b1 = targets[i]
            b2 = targets[j]
            
            # Skip aspect between two angles (e.g. ASC to DSC which is trivially 180°)
            if b1.get("is_angle") and b2.get("is_angle"):
                continue
                
            lon1 = b1["longitude"]
            lon2 = b2["longitude"]
            
            # Shortest angular separation
            sep_now = calculate_angular_separation(lon1, lon2)
            
            # Future separation for applying/separating test
            fut_lon1 = future_positions.get(b1["id"], lon1)
            fut_lon2 = future_positions.get(b2["id"], lon2)
            sep_future = calculate_angular_separation(fut_lon1, fut_lon2)
            
            # Luminaries get wider orbs
            has_luminary = (b1["id"] in ("Sun", "Moon")) or (b2["id"] in ("Sun", "Moon"))
            
            for asp_def in ASPECTS_DEFINITION:
                if not include_minor and not asp_def["is_major"]:
                    continue
                    
                target_angle = asp_def["angle"]
                
                # Base orb
                max_orb = asp_def["luminary_orb"] if has_luminary else asp_def["default_orb"]
                
                # Custom orb overrides if provided
                if custom_orbs and asp_def["id"] in custom_orbs:
                    max_orb = custom_orbs[asp_def["id"]]
                    
                orb_diff = abs(sep_now - target_angle)
                
                if orb_diff <= max_orb:
                    # Aspect is active!
                    orb_future = abs(sep_future - target_angle)
                    
                    # Applying vs Separating
                    if orb_future < orb_diff - 1e-5:
                        is_applying = True
                        status_str = "Applying"
                        status_ru = "Сходящийся"
                    elif orb_future > orb_diff + 1e-5:
                        is_applying = False
                        status_str = "Separating"
                        status_ru = "Расходящийся"
                    else:
                        is_applying = True
                        status_str = "Exact"
                        status_ru = "Точный"
                        
                    tightness_pct = round(max(0.0, min(100.0, (1.0 - (orb_diff / max_orb)) * 100.0)), 1)
                    orb_fmt = format_deg_to_dms(orb_diff)
                    
                    # Generate rich labels
                    b1_label = format_body_full_label(
                        name_ru=b1["name_ru"],
                        degree_in_sign=b1["degree_in_sign"],
                        minute_in_sign=b1["minute_in_sign"],
                        house=b1["house"],
                        sign_index=b1["sign_index"],
                        is_retrograde=b1["is_retrograde"],
                        is_angle=b1["is_angle"],
                        angle_code=b1["angle_code"]
                    )
                    
                    b2_label = format_body_full_label(
                        name_ru=b2["name_ru"],
                        degree_in_sign=b2["degree_in_sign"],
                        minute_in_sign=b2["minute_in_sign"],
                        house=b2["house"],
                        sign_index=b2["sign_index"],
                        is_retrograde=b2["is_retrograde"],
                        is_angle=b2["is_angle"],
                        angle_code=b2["angle_code"]
                    )
                    
                    formatted_full_ru = f"{b1_label} — {asp_def['name_ru']} ({int(target_angle)}°) — {b2_label} | Орбис: {orb_fmt} [{status_ru}]"
                    
                    aspects_list.append({
                        "body1_id": b1["id"],
                        "body1_name_en": b1["name_en"],
                        "body1_name_ru": b1["name_ru"],
                        "body1_glyph": b1["glyph"],
                        "body1_longitude": b1["longitude"],
                        "body1_house": b1["house"],
                        "body1_sign_ru": b1["sign_name_ru"],
                        "body1_degree_in_sign": b1["degree_in_sign"],
                        "body1_minute_in_sign": b1["minute_in_sign"],
                        "body1_is_retrograde": b1["is_retrograde"],
                        "body1_is_angle": b1["is_angle"],
                        "body1_full_label": b1_label,
                        
                        "body2_id": b2["id"],
                        "body2_name_en": b2["name_en"],
                        "body2_name_ru": b2["name_ru"],
                        "body2_glyph": b2["glyph"],
                        "body2_longitude": b2["longitude"],
                        "body2_house": b2["house"],
                        "body2_sign_ru": b2["sign_name_ru"],
                        "body2_degree_in_sign": b2["degree_in_sign"],
                        "body2_minute_in_sign": b2["minute_in_sign"],
                        "body2_is_retrograde": b2["is_retrograde"],
                        "body2_is_angle": b2["is_angle"],
                        "body2_full_label": b2_label,
                        
                        "aspect_id": asp_def["id"],
                        "aspect_name_en": asp_def["name_en"],
                        "aspect_name_ru": asp_def["name_ru"],
                        "aspect_glyph": asp_def["glyph"],
                        "aspect_angle": target_angle,
                        "actual_separation": round(sep_now, 4),
                        "orb_deg": round(orb_diff, 4),
                        "orb_formatted": orb_fmt,
                        "max_orb": max_orb,
                        "tightness_pct": tightness_pct,
                        "is_applying": is_applying,
                        "status": status_str,
                        "status_ru": status_ru,
                        "nature": asp_def["nature"],
                        "color": asp_def["color"],
                        "is_major": asp_def["is_major"],
                        "formatted_text": f"{b1['name_en']} {asp_def['name_en']} {b2['name_en']} (Orb: {orb_fmt}, {status_str})",
                        "formatted_text_ru": f"{b1['name_ru']} {asp_def['name_ru']} {b2['name_ru']} (Орб: {orb_fmt}, {status_ru})",
                        "formatted_full_ru": formatted_full_ru,
                    })
                    
    # Sort aspects by orb tightness (tightest first)
    aspects_list.sort(key=lambda x: x["orb_deg"])
    return aspects_list
