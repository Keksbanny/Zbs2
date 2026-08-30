"""
AstroCalc Speeds & Motion Module
Computes speed formatting, direction (Direct/Retrograde/Stationary),
ratio vs astronomical mean velocity, and relative speed rating.
"""

from typing import Dict, Any, Optional
from .constants import OBJECT_METADATA
from .time_utils import format_deg_to_dms

def analyze_speed_and_motion(object_id: str, speed_lon: Optional[float]) -> Dict[str, Any]:
    """
    Analyzes daily longitudinal velocity (°/day).
    Returns speed in °/day, formatted DMS/day, direction, status, ratio to mean speed,
    and relative speed description.
    """
    if speed_lon is None:
        return {
            "speed_deg_day": None,
            "speed_formatted": "N/A",
            "is_retrograde": False,
            "is_stationary": False,
            "motion_status": "Direct",
            "motion_status_ru": "Директное",
            "motion_symbol": "D",
            "mean_speed_deg_day": None,
            "speed_ratio_percent": None,
            "relative_speed": "N/A",
            "relative_speed_ru": "Не применимо (геометрическая точка)",
        }
        
    speed = float(speed_lon)
    is_retrograde = speed < -0.0001
    is_stationary = abs(speed) <= 0.0001
    
    if is_stationary:
        motion_status = "Stationary"
        motion_status_ru = "Стационарное"
        motion_symbol = "S"
    elif is_retrograde:
        motion_status = "Retrograde"
        motion_status_ru = "Ретроградное"
        motion_symbol = "℞"
    else:
        motion_status = "Direct"
        motion_status_ru = "Директное"
        motion_symbol = "D"
        
    # Format speed into ° ' " / day
    sign_prefix = "-" if speed < 0 else "+"
    abs_speed = abs(speed)
    deg_int = int(abs_speed)
    min_full = (abs_speed - deg_int) * 60.0
    min_int = int(min_full)
    sec_int = round((min_full - min_int) * 60.0)
    if sec_int >= 60:
        sec_int -= 60
        min_int += 1
    if min_int >= 60:
        min_int -= 60
        deg_int += 1
    speed_formatted = f"{sign_prefix}{deg_int:02d}°{min_int:02d}'{sec_int:02d}\"/д"
    
    # Compare with astronomical mean velocity if defined
    meta = OBJECT_METADATA.get(object_id, {})
    mean_speed = meta.get("mean_speed")
    
    speed_ratio_percent: Optional[float] = None
    relative_speed = "Average"
    relative_speed_ru = "Средняя"
    
    if mean_speed is not None and abs(mean_speed) > 0.00001:
        ratio = (speed / abs(mean_speed)) * 100.0
        speed_ratio_percent = round(ratio, 1)
        
        if is_stationary:
            relative_speed = "Stationary"
            relative_speed_ru = "Стационарная (разворот)"
        elif is_retrograde:
            relative_speed = "Retrograde"
            relative_speed_ru = f"Ретроградная ({abs(speed_ratio_percent):.0f}% от средней)"
        elif ratio >= 115.0:
            relative_speed = "Fast"
            relative_speed_ru = f"Быстрая ({ratio:.0f}% от средней, >115%)"
        elif ratio <= 85.0:
            relative_speed = "Slow"
            relative_speed_ru = f"Медленная ({ratio:.0f}% от средней, <85%)"
        else:
            relative_speed = "Average"
            relative_speed_ru = f"Средняя ({ratio:.0f}% от средней, 85-115%)"
    else:
        if is_stationary:
            relative_speed = "Stationary"
            relative_speed_ru = "Стационарная"
        elif is_retrograde:
            relative_speed = "Retrograde"
            relative_speed_ru = "Ретроградная"
        else:
            relative_speed = "Normal"
            relative_speed_ru = "Обычная"
            
    return {
        "speed_deg_day": round(speed, 6),
        "speed_formatted": speed_formatted,
        "is_retrograde": is_retrograde,
        "is_stationary": is_stationary,
        "motion_status": motion_status,
        "motion_status_ru": motion_status_ru,
        "motion_symbol": motion_symbol,
        "mean_speed_deg_day": mean_speed,
        "speed_ratio_percent": speed_ratio_percent,
        "relative_speed": relative_speed,
        "relative_speed_ru": relative_speed_ru,
    }
