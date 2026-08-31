"""
AstroCalc Time & Coordinate Utilities
Accurate timezone conversions, Daylight Saving Time (DST) resolution, Julian Day calculation,
Delta T, Sidereal Time, and coordinate formatting.
"""

from datetime import datetime, timezone, timedelta
import math
import re
import json
import os
from typing import Tuple, Dict, Any, Optional
from zoneinfo import ZoneInfo
import swisseph as swe

_cities_cache = None

def load_cities_tz():
    global _cities_cache
    if _cities_cache is None:
        try:
            path = os.path.join(os.path.dirname(__file__), "data", "cities.json")
            if os.path.exists(path):
                with open(path, "r", encoding="utf-8") as f:
                    _cities_cache = json.load(f)
            else:
                _cities_cache = []
        except Exception:
            _cities_cache = []
    return _cities_cache

def get_timezone_finder():
    return None

def find_timezone_by_coords(lat: float, lon: float) -> str:
    """Find IANA timezone name from latitude and longitude using project city database."""
    cities = load_cities_tz()
    if not cities:
        offset_hours = round(lon / 15.0)
        sign = "+" if offset_hours >= 0 else "-"
        return f"Etc/GMT{sign}{abs(offset_hours)}" if offset_hours != 0 else "UTC"
    
    best_tz = "UTC"
    min_dist = float("inf")
    for c in cities:
        c_lat = c.get("lat", 0.0)
        c_lon = c.get("lon", 0.0)
        c_tz = c.get("tz")
        if not c_tz:
            continue
        dist = (c_lat - lat) ** 2 + (c_lon - lon) ** 2
        if dist < min_dist:
            min_dist = dist
            best_tz = c_tz
            
    return best_tz or "UTC"

def parse_coordinate_string(coord_str: str, is_lat: bool = True) -> float:
    """
    Parses coordinate string like "55.75", "55°45'07\"N", "55 45 07 N", "-37.61".
    Returns decimal degrees float.
    """
    if isinstance(coord_str, (int, float)):
        return float(coord_str)
    
    clean_str = str(coord_str).strip()
    if not clean_str:
        return 0.0
    
    # Try direct float conversion
    try:
        return float(clean_str)
    except ValueError:
        pass
    
    # Check hemisphere letter N/S/E/W
    sign = 1.0
    upper_str = clean_str.upper()
    if 'S' in upper_str or 'W' in upper_str:
        sign = -1.0
    
    # Extract all numbers (degrees, minutes, seconds)
    parts = re.findall(r"[-+]?\d*\.?\d+", clean_str)
    if not parts:
        raise ValueError(f"Cannot parse coordinate: {coord_str}")
    
    deg = float(parts[0])
    min_val = float(parts[1]) if len(parts) > 1 else 0.0
    sec_val = float(parts[2]) if len(parts) > 2 else 0.0
    
    val = abs(deg) + (min_val / 60.0) + (sec_val / 3600.0)
    if deg < 0:
        sign = -1.0
        
    return sign * val

def format_coordinate_dms(deg_val: float, is_lat: bool = True) -> str:
    """Format decimal degrees into pretty string like 55°45'07\" N"""
    is_neg = deg_val < 0
    abs_val = abs(deg_val)
    d = int(abs_val)
    m_full = (abs_val - d) * 60.0
    m = int(m_full)
    s = round((m_full - m) * 60.0)
    if s >= 60:
        s -= 60
        m += 1
    if m >= 60:
        m -= 60
        d += 1
    
    if is_lat:
        hemi = "S" if is_neg else "N"
    else:
        hemi = "W" if is_neg else "E"
        
    return f"{d:02d}°{m:02d}'{s:02d}\" {hemi}"

def format_deg_to_dms(deg_val: float) -> str:
    """Format degrees to D°M'S\" format."""
    deg_val = deg_val % 360.0
    d = int(deg_val)
    m_full = (deg_val - d) * 60.0
    m = int(m_full)
    s = round((m_full - m) * 60.0, 1)
    if s >= 60.0:
        s -= 60.0
        m += 1
    if m >= 60:
        m -= 60
        d = (d + 1) % 360
    
    # Clean integer seconds if exact
    if s == int(s):
        return f"{d:02d}°{m:02d}'{int(s):02d}\""
    return f"{d:02d}°{m:02d}'{s:04.1f}\""

def deg_to_zodiac_dms(absolute_deg: float) -> Tuple[int, int, int, float, str]:
    """
    Converts absolute longitude (0-360°) to Zodiac sign index and degrees in sign.
    Returns: (sign_index, deg_in_sign, min_in_sign, sec_in_sign, formatted_str)
    """
    deg = (absolute_deg % 360.0 + 360.0) % 360.0
    sign_idx = int(deg // 30)
    deg_in_sign_float = deg % 30.0
    
    d = int(deg_in_sign_float)
    m_full = (deg_in_sign_float - d) * 60.0
    m = int(m_full)
    s = round((m_full - m) * 60.0, 2)
    
    if s >= 60.0:
        s -= 60.0
        m += 1
    if m >= 60:
        m -= 60
        d += 1
    if d >= 30:
        d -= 30
        sign_idx = (sign_idx + 1) % 12
    
    if s == int(s):
        formatted = f"{d:02d}°{m:02d}'{int(s):02d}\""
    else:
        formatted = f"{d:02d}°{m:02d}'{s:04.1f}\""
        
    return sign_idx, d, m, s, formatted

def resolve_datetime_and_utc(
    birth_date: str, # "YYYY-MM-DD"
    birth_time: str, # "HH:MM:SS" or "HH:MM"
    timezone_str: str, # "Europe/Moscow", "+03:00", etc.
    lat: Optional[float] = None,
    lon: Optional[float] = None,
    utc_offset: Optional[float] = None,  # Manual UTC offset override in hours
) -> Dict[str, Any]:
    """
    Resolves local date/time into exact UTC datetime, Julian Day UT, Julian Day ET,
    and returns comprehensive time metadata including DST status.
    If utc_offset is provided, it overrides timezone_str for UTC calculation.
    """
    # 1. Parse date and time
    date_parts = [int(p) for p in birth_date.strip().split("-")]
    year, month, day = date_parts[0], date_parts[1], date_parts[2]
    
    time_parts = birth_time.strip().split(":")
    hour = int(time_parts[0])
    minute = int(time_parts[1]) if len(time_parts) > 1 else 0
    second = float(time_parts[2]) if len(time_parts) > 2 else 0.0
    int_sec = int(second)
    microsec = int(round((second - int_sec) * 1_000_000))
    
    naive_dt = datetime(year, month, day, hour, minute, int_sec, microsec)
    
    is_dst = False
    utc_offset_hours = 0.0
    tz_name_resolved = timezone_str.strip() if timezone_str else ""
    
    # If manual UTC offset is provided, use it directly
    if utc_offset is not None:
        utc_offset_hours = utc_offset
        tz_fixed = timezone(timedelta(hours=utc_offset_hours))
        local_dt = naive_dt.replace(tzinfo=tz_fixed)
        utc_dt = local_dt.astimezone(timezone.utc)
        sign = "+" if utc_offset_hours >= 0 else "-"
        hrs = int(abs(utc_offset_hours))
        mins = int((abs(utc_offset_hours) - hrs) * 60)
        tz_name_resolved = f"UTC{sign}{hrs:02d}:{mins:02d}"
    else:
        # 2. Resolve timezone from timezone_str
        tz_str = tz_name_resolved if tz_name_resolved else ""
        if not tz_str and lat is not None and lon is not None:
            tz_str = find_timezone_by_coords(lat, lon)
        if not tz_str:
            tz_str = "UTC"
            
        # Check if tz_str is a fixed offset like "+03:00", "-05:00", "+3"
        match_offset = re.match(r"^([+-])(\d{1,2})(?::?(\d{2}))?$", tz_str)
        if match_offset:
            sign = -1.0 if match_offset.group(1) == "-" else 1.0
            hrs = float(match_offset.group(2))
            mins = float(match_offset.group(3) or 0)
            utc_offset_hours = sign * (hrs + mins / 60.0)
            tz_fixed = timezone(timedelta(hours=utc_offset_hours))
            local_dt = naive_dt.replace(tzinfo=tz_fixed)
            utc_dt = local_dt.astimezone(timezone.utc)
            tz_name_resolved = f"UTC{match_offset.group(1)}{int(hrs):02d}:{int(mins):02d}"
        else:
            try:
                tz = ZoneInfo(tz_str)
                local_dt = naive_dt.replace(tzinfo=tz)
                utc_dt = local_dt.astimezone(timezone.utc)
                tz_offset_sec = local_dt.utcoffset().total_seconds()
                utc_offset_hours = tz_offset_sec / 3600.0
                
                dst_delta = local_dt.dst()
                is_dst = bool(dst_delta and dst_delta.total_seconds() != 0)
                tz_name_resolved = getattr(tz, "key", tz_str)
            except Exception:
                local_dt = naive_dt.replace(tzinfo=timezone.utc)
                utc_dt = local_dt
                utc_offset_hours = 0.0
                tz_name_resolved = "UTC"
    
    # 3. Calculate Julian Day UT
    utc_dec_hour = utc_dt.hour + (utc_dt.minute / 60.0) + (utc_dt.second / 3600.0) + (utc_dt.microsecond / 3_600_000_000.0)
    jd_ut = swe.julday(utc_dt.year, utc_dt.month, utc_dt.day, utc_dec_hour)
    
    # 4. Delta T (Ephemeris Time vs Universal Time)
    delta_t = swe.deltat(jd_ut) # in days
    delta_t_seconds = delta_t * 86400.0
    jd_et = jd_ut + delta_t
    
    # 5. Greenwich Sidereal Time (GST) and Local Sidereal Time (LST)
    gst_hours = swe.sidtime(jd_ut) # in hours (0..24)
    lst_hours = (gst_hours + (lon or 0.0) / 15.0) % 24.0
    if lst_hours < 0:
        lst_hours += 24.0
        
    return {
        "local_datetime_str": naive_dt.strftime("%Y-%m-%d %H:%M:%S"),
        "utc_datetime_str": utc_dt.strftime("%Y-%m-%d %H:%M:%S"),
        "utc_year": utc_dt.year,
        "utc_month": utc_dt.month,
        "utc_day": utc_dt.day,
        "utc_dec_hour": utc_dec_hour,
        "timezone_name": tz_name_resolved,
        "utc_offset_hours": utc_offset_hours,
        "utc_offset_formatted": f"{'+' if utc_offset_hours >= 0 else '-'}{int(abs(utc_offset_hours)):02d}:{int((abs(utc_offset_hours)%1)*60):02d}",
        "is_dst": is_dst,
        "julian_day_ut": jd_ut,
        "julian_day_et": jd_et,
        "delta_t_seconds": round(delta_t_seconds, 3),
        "gst_hours": gst_hours,
        "lst_hours": lst_hours,
        "gst_formatted": format_hours_to_hms(gst_hours),
        "lst_formatted": format_hours_to_hms(lst_hours),
    }

def format_hours_to_hms(hours_val: float) -> str:
    """Format decimal hours to HH:MM:SS"""
    h = int(hours_val)
    m_full = (hours_val - h) * 60.0
    m = int(m_full)
    s = round((m_full - m) * 60.0)
    if s >= 60:
        s -= 60
        m += 1
    if m >= 60:
        m -= 60
        h = (h + 1) % 24
    return f"{h:02d}:{m:02d}:{s:02d}"
