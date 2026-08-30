"""
AstroCalc CLI & JSON API Bridge
Accepts JSON input via stdin or arguments and returns complete calculation data
for Natal Charts and Secondary Progressions using Swiss Ephemeris.
"""

import sys
import json
from astro_engine.calculator import calculate_natal_chart
from astro_engine.progressions import calculate_secondary_progressions
from astro_engine.directions import calculate_directions
from astro_engine.transits import calculate_transits
from astro_engine.formatter import format_natal_chart_text

def main():
    try:
        if len(sys.argv) > 1 and sys.argv[1] == "--version":
            from astro_engine.ephemeris import get_ephemeris_info
            print(json.dumps(get_ephemeris_info()))
            sys.exit(0)
            
        # Read JSON input from stdin
        raw_input = sys.stdin.read().strip()
        if not raw_input:
            # Default test sample (Moscow, 1990-05-15 14:30:00)
            input_data = {
                "type": "natal",
                "birth_date": "1990-05-15",
                "birth_time": "14:30:00",
                "latitude": 55.7558,
                "longitude": 37.6173,
                "city_name": "Moscow",
                "country_name": "Russia",
                "timezone_str": "Europe/Moscow",
                "house_system": "P",
                "node_type": "true",
                "lilith_type": "mean",
                "fortune_sect": True,
                "include_minor_aspects": True,
            }
        else:
            input_data = json.loads(raw_input)
            
        calc_type = input_data.get("type", "natal")

        if calc_type == "resolve_timezone":
            from astro_engine.time_utils import resolve_datetime_and_utc, find_timezone_by_coords
            birth_date = input_data.get("birth_date") or input_data.get("date") or "2000-01-01"
            birth_time = input_data.get("birth_time") or input_data.get("time") or "12:00:00"
            tz_str = input_data.get("timezone_str") or input_data.get("tz") or ""
            lat = input_data.get("latitude") or input_data.get("lat")
            lon = input_data.get("longitude") or input_data.get("lon")
            lat_f = float(lat) if lat is not None else None
            lon_f = float(lon) if lon is not None else None
            if not tz_str and lat_f is not None and lon_f is not None:
                tz_str = find_timezone_by_coords(lat_f, lon_f)
            
            res = resolve_datetime_and_utc(
                birth_date=birth_date,
                birth_time=birth_time,
                timezone_str=tz_str,
                lat=lat_f,
                lon=lon_f
            )
            out = {
                "timezone_name": res["timezone_name"],
                "utc_offset_hours": res["utc_offset_hours"],
                "utc_offset_formatted": res["utc_offset_formatted"],
                "is_dst": res["is_dst"],
                "local_datetime_str": res["local_datetime_str"],
                "utc_datetime_str": res["utc_datetime_str"],
                "description": f"UTC{res['utc_offset_formatted']} ({res['timezone_name']}{', летнее время' if res['is_dst'] else ''})"
            }
            print(json.dumps(out, ensure_ascii=False))
            sys.exit(0)

        if calc_type == "progressions":
            natal_chart = input_data.get("natal_chart")
            if not natal_chart:
                # If natal chart wasn't precalculated, calculate it first
                natal_chart = calculate_natal_chart(
                    birth_date=input_data.get("birth_date", "2000-01-01"),
                    birth_time=input_data.get("birth_time", "12:00:00"),
                    latitude=input_data.get("latitude", 55.75),
                    longitude=input_data.get("longitude", 37.61),
                    city_name=input_data.get("city_name", ""),
                    country_name=input_data.get("country_name", ""),
                    region_name=input_data.get("region_name", ""),
                    timezone_str=input_data.get("timezone_str", ""),
                    utc_offset=float(input_data["utc_offset"]) if input_data.get("utc_offset") else None,
                    house_system=input_data.get("house_system", "P"),
                    node_type=input_data.get("node_type", "true"),
                    lilith_type=input_data.get("lilith_type", "mean"),
                    fortune_sect=input_data.get("fortune_sect", True),
                    include_minor_aspects=input_data.get("include_minor_aspects", True),
                    custom_orbs=input_data.get("custom_orbs", None)
                )

            prog_result = calculate_secondary_progressions(
                natal_chart=natal_chart,
                target_date=input_data.get("target_date", "2025-01-01"),
                target_time=input_data.get("target_time", "12:00:00"),
                target_latitude=input_data.get("target_latitude"),
                target_longitude=input_data.get("target_longitude"),
                target_city=input_data.get("target_city", ""),
                target_country=input_data.get("target_country", ""),
                target_timezone_str=input_data.get("target_timezone", ""),
                house_progression_method=input_data.get("house_progression_method", "solar_arc_ra"),
                max_aspect_orb=input_data.get("max_aspect_orb", 3.0),
                include_minor_aspects=input_data.get("include_minor_aspects", False),
                custom_orbs=input_data.get("custom_orbs", None)
            )

            print(json.dumps(prog_result, ensure_ascii=False))
            sys.exit(0)

        if calc_type == "directions":
            natal_chart = input_data.get("natal_chart")
            if not natal_chart:
                natal_chart = calculate_natal_chart(
                    birth_date=input_data.get("birth_date", "2000-01-01"),
                    birth_time=input_data.get("birth_time", "12:00:00"),
                    latitude=input_data.get("latitude", 55.75),
                    longitude=input_data.get("longitude", 37.61),
                    city_name=input_data.get("city_name", ""),
                    country_name=input_data.get("country_name", ""),
                    region_name=input_data.get("region_name", ""),
                    timezone_str=input_data.get("timezone_str", ""),
                    utc_offset=float(input_data["utc_offset"]) if input_data.get("utc_offset") else None,
                    house_system=input_data.get("house_system", "P"),
                    node_type=input_data.get("node_type", "true"),
                    lilith_type=input_data.get("lilith_type", "mean"),
                    fortune_sect=input_data.get("fortune_sect", True),
                    include_minor_aspects=input_data.get("include_minor_aspects", True),
                    custom_orbs=input_data.get("custom_orbs", None)
                )

            dir_result = calculate_directions(
                natal_chart=natal_chart,
                target_date=input_data.get("target_date", "2025-01-01"),
                target_time=input_data.get("target_time", "12:00:00"),
                target_latitude=input_data.get("target_latitude"),
                target_longitude=input_data.get("target_longitude"),
                target_city=input_data.get("target_city", ""),
                target_country=input_data.get("target_country", ""),
                target_timezone_str=input_data.get("target_timezone", ""),
                direction_method=input_data.get("direction_method", "symbolic_degree"),
                max_aspect_orb=input_data.get("max_aspect_orb", 1.0),
                include_minor_aspects=input_data.get("include_minor_aspects", False),
                custom_orbs=input_data.get("custom_orbs", None)
            )

            print(json.dumps(dir_result, ensure_ascii=False))
            sys.exit(0)

        if calc_type == "transits":
            natal_chart = input_data.get("natal_chart")
            if not natal_chart:
                natal_chart = calculate_natal_chart(
                    birth_date=input_data.get("birth_date", "2000-01-01"),
                    birth_time=input_data.get("birth_time", "12:00:00"),
                    latitude=input_data.get("latitude", 55.75),
                    longitude=input_data.get("longitude", 37.61),
                    city_name=input_data.get("city_name", ""),
                    country_name=input_data.get("country_name", ""),
                    region_name=input_data.get("region_name", ""),
                    timezone_str=input_data.get("timezone_str", ""),
                    utc_offset=float(input_data["utc_offset"]) if input_data.get("utc_offset") else None,
                    house_system=input_data.get("house_system", "P"),
                    node_type=input_data.get("node_type", "true"),
                    lilith_type=input_data.get("lilith_type", "mean"),
                    fortune_sect=input_data.get("fortune_sect", True),
                    include_minor_aspects=input_data.get("include_minor_aspects", True),
                    custom_orbs=input_data.get("custom_orbs", None)
                )

            trans_result = calculate_transits(
                natal_chart=natal_chart,
                target_date=input_data.get("target_date", "2025-01-01"),
                target_time=input_data.get("target_time", "12:00:00"),
                target_latitude=input_data.get("target_latitude"),
                target_longitude=input_data.get("target_longitude"),
                target_city=input_data.get("target_city", ""),
                target_country=input_data.get("target_country", ""),
                target_timezone_str=input_data.get("target_timezone", ""),
                max_aspect_orb=input_data.get("max_aspect_orb", 3.0),
                include_minor_aspects=input_data.get("include_minor_aspects", False),
                custom_orbs=input_data.get("custom_orbs", None)
            )

            print(json.dumps(trans_result, ensure_ascii=False))
            sys.exit(0)

        # Default: Natal chart calculation
        result = calculate_natal_chart(
            birth_date=input_data.get("birth_date", "2000-01-01"),
            birth_time=input_data.get("birth_time", "12:00:00"),
            latitude=input_data.get("latitude", 55.75),
            longitude=input_data.get("longitude", 37.61),
            city_name=input_data.get("city_name", ""),
            country_name=input_data.get("country_name", ""),
            region_name=input_data.get("region_name", ""),
            timezone_str=input_data.get("timezone_str", ""),
            utc_offset=float(input_data["utc_offset"]) if input_data.get("utc_offset") else None,
            house_system=input_data.get("house_system", "P"),
            node_type=input_data.get("node_type", "true"),
            lilith_type=input_data.get("lilith_type", "mean"),
            fortune_sect=input_data.get("fortune_sect", True),
            include_minor_aspects=input_data.get("include_minor_aspects", True),
            custom_orbs=input_data.get("custom_orbs", None)
        )
        
        # Attach formatted Russian text report
        result["formatted_text_ru"] = format_natal_chart_text(result, lang="ru")
        
        # Output JSON to stdout
        print(json.dumps(result, ensure_ascii=False))
        sys.exit(0)
    except Exception as e:
        error_res = {
            "error": True,
            "message": str(e),
            "type": type(e).__name__
        }
        print(json.dumps(error_res, ensure_ascii=False), file=sys.stderr)
        sys.exit(1)

if __name__ == "__main__":
    main()
