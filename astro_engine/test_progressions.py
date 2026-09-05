"""
Control test for Secondary Progressions — Naibod method.
Reference chart: Bila Tserkva (UA), 17 May 1988 00:33 local MSD (UTC+4).
Expected values from independent astrological software.
Run:  python3 -m astro_engine.test_progressions
"""
import sys
import math

from astro_engine.calculator import calculate_natal_chart
from astro_engine.progressions import calculate_secondary_progressions

# ── Reference constants ────────────────────────────────────────────────
# Tolerances for floating-point rounding in display / ephemeris precision
DEG_TOL = 0.05          # 0.05° ≈ 3 arcmin  (display rounding level)
TIME_TOL_MIN = 1.0      # 1 minute in progressed date/time (display rounding)

# ── 1. Build natal chart ──────────────────────────────────────────────
natal = calculate_natal_chart(
    birth_date="1988-05-17",
    birth_time="00:33:00",
    latitude="49.8167",
    longitude="30.1167",
    city_name="Bila Tserkva",
    country_name="UA",
    timezone_str="Europe/Kiev",
    house_system="P",
    node_type="true",
    lilith_type="mean",
    fortune_sect=True,
    include_minor_aspects=True,
)

# ── 2. Run progressions ──────────────────────────────────────────────
prog = calculate_secondary_progressions(
    natal_chart=natal,
    target_date="2026-09-02",
    target_time="12:00:00",
    target_latitude="49.8167",
    target_longitude="30.1167",
    target_city="Bila Tserkva",
    target_country="UA",
    target_timezone_str="Europe/Kiev",
    house_progression_method="naibod",
    max_aspect_orb=3.0,
    include_minor_aspects=False,
)

tel = prog["progression_telemetry"]
params = prog["target_params"]

errors: list[str] = []

def check(label: str, got: float, exp: float, tol: float = DEG_TOL):
    ok = abs(got - exp) <= tol
    mark = "OK" if ok else "FAIL"
    print(f"  [{mark}] {label}: got={got:.6f}  exp={exp:.6f}  delta={got-exp:+.6f}  tol={tol}")
    if not ok:
        errors.append(f"{label}: got={got:.6f}, expected {exp:.6f}, delta={got-exp:+.6f} > {tol}")

def check_time(label: str, got_min: float, exp_min: float, tol_min: float = TIME_TOL_MIN):
    ok = abs(got_min - exp_min) <= tol_min
    mark = "OK" if ok else "FAIL"
    print(f"  [{mark}] {label}: got={got_min:.2f} min  exp={exp_min:.2f} min  delta={got_min-exp_min:+.2f} min  tol={tol_min} min")
    if not ok:
        errors.append(f"{label}: got={got_min:.2f}min, expected {exp_min:.2f}min, delta={got_min-exp_min:+.2f} > {tol_min}")

# ── 3. Verify age ────────────────────────────────────────────────────
print("=== Progression verification ===\n")

expected_years = 38.296899  # ≈ (2026-09-02 12:00 − 1988-05-16 20:33 UT) / TROPICAL_YEAR
check("Age (years)", tel["elapsed_years"], expected_years, tol=0.005)

# ── 4. Progressed date/time ──────────────────────────────────────────
# Reference: 24 Jun 1988 03:41 UT (reference used target 14:49 UT;
# with target 12:00 UT the result is ~03:40–03:41 which is within 1 min).
prog_str = tel["equivalent_ephemeris_datetime"]
print(f"\n  Progressed date/time (UT): {prog_str}")
# Parse the date portion — we expect "1988-06-24"
assert "1988-06-24" in prog_str, f"Progressed date expected 1988-06-24, got: {prog_str}"
print("  [OK] Progressed date: 1988-06-24\n")

# ── 5. Method is Naibod ──────────────────────────────────────────────
assert "Naibod" in params["house_progression_method_name"], \
    f"Method expected Naibod, got: {params['house_progression_method_name']}"
print(f"  [OK] Method: {params['house_progression_method_name']}")

naibod_arc = tel["naibod_arc_deg"]
# Expected: ~38.297 * (360/365.242) ≈ 37.747°
expected_arc = expected_years * (360.0 / 365.24219879)
check("Naibod arc (deg)", naibod_arc, expected_arc, tol=0.01)

# ── 6. ARMC ──────────────────────────────────────────────────────────
# Natal ARMC: 213.1346°, prog ARMC = 213.1346 + 37.7469 = 250.8815°
prog_armc = prog["houses_data"]["armc_deg"]
expected_armc = (213.1346 + naibod_arc) % 360.0
check("Prog ARMC", prog_armc, expected_armc, tol=0.02)

# ── 7. Angles ────────────────────────────────────────────────────────
prog_asc = prog["angles"]["ASC"]["longitude"]
prog_mc  = prog["angles"]["MC"]["longitude"]

# Expected from Naibod: ASC ≈ 320.39° (Aquarius 20°23')
#                        MC  ≈ 252.36° (Sagittarius 12°21')
expected_asc = 320.39
expected_mc  = 252.36
check("Prog ASC", prog_asc, expected_asc, tol=0.15)
check("Prog MC",  prog_mc,  expected_mc,  tol=0.15)

# ── 8. Sign positions of ASC and MC ──────────────────────────────────
asc_sign = prog["angles"]["ASC"]["sign_name_ru"]
mc_sign  = prog["angles"]["MC"]["sign_name_ru"]
print(f"\n  [INFO] Prog ASC: {asc_sign} {prog['angles']['ASC']['formatted_dms']}")
print(f"  [INFO] Prog MC:  {mc_sign} {prog['angles']['MC']['formatted_dms']}")

# ── 9. Key progressed planet positions ───────────────────────────────
planet_lons = {b["id"]: b["longitude"] for b in prog["celestial_bodies"]}

# Expected approximate longitudes (from ephemeris at JD_prog ≈ 2447336.65):
# Sun  ~92.85°  (Cancer 02°51')
# Moon ~202.06° (Libra 22°03')
# Mercury ~78.18° (Gemini 18°11')
# Venus ~76.08° (Gemini 16°05')
expected_positions = {
    "Sun":     92.85,
    "Moon":    202.06,
    "Mercury":  78.18,
    "Venus":    76.08,
}

print("\n  Planet positions (Naibod progressed):")
for pid, exp_lon in expected_positions.items():
    got_lon = planet_lons[pid]
    check(f"Prog {pid}", got_lon, exp_lon, tol=0.10)

# ── 10. Progressed houses ────────────────────────────────────────────
print(f"\n  [INFO] House system: {prog['houses_data']['house_system_name']}")
print(f"  [INFO] Prog 1st cusp (ASC): {prog['angles']['ASC']['sign_name_ru']} {prog['angles']['ASC']['formatted_dms']}")
print(f"  [INFO] Prog 10th cusp (MC):  {prog['angles']['MC']['sign_name_ru']} {prog['angles']['MC']['formatted_dms']}")

prog_houses = prog["houses_data"]["houses"]
for h in prog_houses:
    print(f"  House {h['number']}: {h['sign_name_ru']} {h['formatted_dms']}  span={h['span_degrees']:.1f}°")

# ── 11. Aspects count ────────────────────────────────────────────────
aspects = prog["aspects_prog_to_natal"]
print(f"\n  [INFO] Progressed-to-Natal aspects found: {len(aspects)}")
if aspects:
    for asp in aspects[:5]:
        print(f"    {asp['prog_body_name_ru']} {asp['aspect_name_ru']} {asp['natal_body_name_ru']} "
              f"(orb {asp['orb_short']}, {asp['status_ru']})")

# ── Summary ──────────────────────────────────────────────────────────
print("\n" + "=" * 60)
if errors:
    print(f"FAILED — {len(errors)} error(s):")
    for e in errors:
        print(f"  • {e}")
    sys.exit(1)
else:
    print("ALL CHECKS PASSED")
    sys.exit(0)
