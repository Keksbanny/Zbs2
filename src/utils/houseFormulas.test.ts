import { classifyConnection, calculateHouseFormulas } from "./houseFormulas";
import { NatalChartResult } from "../types";

function runTests() {
  console.log("Running House Formulas unit tests...");

  // 1. Test classifyConnection
  assert(classifyConnection(1, 2, "=") === "=", "Neutral without 6/8/12 should be '='");
  assert(classifyConnection(1, 8, "=") === "-", "Neutral with 8 (evil) should be '-'");
  assert(classifyConnection(1, 3, "+") === "+", "Harmonious aspect should be '+'");
  assert(classifyConnection(1, 4, "-") === "-", "Tense aspect should be '-'");
  assert(classifyConnection(2, 6, "=") === "-", "Conjunction with evil house 6 should be '-'");

  console.log("classifyConnection tests passed!");

  // 2. Test calculateHouseFormulas with a mock chart
  const mockChart: NatalChartResult = {
    input_params: {
      birth_date: "1990-01-01",
      birth_time: "12:00:00",
      latitude: 55.7558,
      longitude: 37.6173,
      latitude_formatted: "55N45",
      longitude_formatted: "37E37",
      city_name: "Москва",
      country_name: "Россия",
      timezone_str: "Europe/Moscow",
      house_system: "P",
      node_type: "true",
      lilith_type: "mean",
      fortune_sect: true,
      include_minor_aspects: true,
    },
    time_data: {
      local_datetime_str: "1990-01-01 12:00:00",
      utc_datetime_str: "1990-01-01 09:00:00",
      utc_year: 1990,
      utc_month: 1,
      utc_day: 1,
      utc_dec_hour: 9,
      timezone_name: "Europe/Moscow",
      utc_offset_hours: 3,
      utc_offset_formatted: "+03:00",
      is_dst: false,
      julian_day_ut: 2447892.875,
      julian_day_et: 2447892.875,
      delta_t_seconds: 56,
      gst_hours: 18,
      lst_hours: 20,
      gst_formatted: "18:00:00",
      lst_formatted: "20:00:00",
    },
    is_day_chart: true,
    sect: "day",
    ephemeris_info: { version: "2.10", engine: "Swiss Ephemeris", ephe_path: "", precision: "high" },
    houses_data: {
      house_system_code: "P",
      house_system_name: "Плацидус",
      house_system_desc: "",
      raw_cusps: [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330],
      houses: [
        { number: 1, cusp_longitude: 0, next_cusp_longitude: 30, span_degrees: 30, sign_index: 0, sign_name_en: "Aries", sign_name_ru: "Овен", sign_glyph: "♈", degree_in_sign: 0, minute_in_sign: 0, second_in_sign: 0, formatted_dms: "", formatted_text: "", formatted_text_ru: "", ruler_traditional: "Mars", ruler_modern: "Mars", planets: [], planet_count: 0 },
        { number: 2, cusp_longitude: 30, next_cusp_longitude: 60, span_degrees: 30, sign_index: 1, sign_name_en: "Taurus", sign_name_ru: "Телец", sign_glyph: "♉", degree_in_sign: 0, minute_in_sign: 0, second_in_sign: 0, formatted_dms: "", formatted_text: "", formatted_text_ru: "", ruler_traditional: "Venus", ruler_modern: "Venus", planets: [], planet_count: 0 },
        { number: 3, cusp_longitude: 60, next_cusp_longitude: 90, span_degrees: 30, sign_index: 2, sign_name_en: "Gemini", sign_name_ru: "Близнецы", sign_glyph: "♊", degree_in_sign: 0, minute_in_sign: 0, second_in_sign: 0, formatted_dms: "", formatted_text: "", formatted_text_ru: "", ruler_traditional: "Mercury", ruler_modern: "Mercury", planets: [], planet_count: 0 },
        { number: 4, cusp_longitude: 90, next_cusp_longitude: 120, span_degrees: 30, sign_index: 3, sign_name_en: "Cancer", sign_name_ru: "Рак", sign_glyph: "♋", degree_in_sign: 0, minute_in_sign: 0, second_in_sign: 0, formatted_dms: "", formatted_text: "", formatted_text_ru: "", ruler_traditional: "Moon", ruler_modern: "Moon", planets: [], planet_count: 0 },
        { number: 5, cusp_longitude: 120, next_cusp_longitude: 150, span_degrees: 30, sign_index: 4, sign_name_en: "Leo", sign_name_ru: "Лев", sign_glyph: "♌", degree_in_sign: 0, minute_in_sign: 0, second_in_sign: 0, formatted_dms: "", formatted_text: "", formatted_text_ru: "", ruler_traditional: "Sun", ruler_modern: "Sun", planets: [], planet_count: 0 },
        { number: 6, cusp_longitude: 150, next_cusp_longitude: 180, span_degrees: 30, sign_index: 5, sign_name_en: "Virgo", sign_name_ru: "Дева", sign_glyph: "♍", degree_in_sign: 0, minute_in_sign: 0, second_in_sign: 0, formatted_dms: "", formatted_text: "", formatted_text_ru: "", ruler_traditional: "Mercury", ruler_modern: "Mercury", planets: [], planet_count: 0 },
        { number: 7, cusp_longitude: 180, next_cusp_longitude: 210, span_degrees: 30, sign_index: 6, sign_name_en: "Libra", sign_name_ru: "Весы", sign_glyph: "♎", degree_in_sign: 0, minute_in_sign: 0, second_in_sign: 0, formatted_dms: "", formatted_text: "", formatted_text_ru: "", ruler_traditional: "Venus", ruler_modern: "Venus", planets: [], planet_count: 0 },
        { number: 8, cusp_longitude: 210, next_cusp_longitude: 240, span_degrees: 30, sign_index: 7, sign_name_en: "Scorpio", sign_name_ru: "Скорпион", sign_glyph: "♏", degree_in_sign: 0, minute_in_sign: 0, second_in_sign: 0, formatted_dms: "", formatted_text: "", formatted_text_ru: "", ruler_traditional: "Mars", ruler_modern: "Pluto", planets: [], planet_count: 0 },
        { number: 9, cusp_longitude: 240, next_cusp_longitude: 270, span_degrees: 30, sign_index: 8, sign_name_en: "Sagittarius", sign_name_ru: "Стрелец", sign_glyph: "♐", degree_in_sign: 0, minute_in_sign: 0, second_in_sign: 0, formatted_dms: "", formatted_text: "", formatted_text_ru: "", ruler_traditional: "Jupiter", ruler_modern: "Jupiter", planets: [], planet_count: 0 },
        { number: 10, cusp_longitude: 270, next_cusp_longitude: 300, span_degrees: 30, sign_index: 9, sign_name_en: "Capricorn", sign_name_ru: "Козерог", sign_glyph: "♑", degree_in_sign: 0, minute_in_sign: 0, second_in_sign: 0, formatted_dms: "", formatted_text: "", formatted_text_ru: "", ruler_traditional: "Saturn", ruler_modern: "Saturn", planets: [], planet_count: 0 },
        { number: 11, cusp_longitude: 300, next_cusp_longitude: 330, span_degrees: 30, sign_index: 10, sign_name_en: "Aquarius", sign_name_ru: "Водолей", sign_glyph: "♒", degree_in_sign: 0, minute_in_sign: 0, second_in_sign: 0, formatted_dms: "", formatted_text: "", formatted_text_ru: "", ruler_traditional: "Saturn", ruler_modern: "Uranus", planets: [], planet_count: 0 },
        { number: 12, cusp_longitude: 330, next_cusp_longitude: 360, span_degrees: 30, sign_index: 11, sign_name_en: "Pisces", sign_name_ru: "Рыбы", sign_glyph: "♓", degree_in_sign: 0, minute_in_sign: 0, second_in_sign: 0, formatted_dms: "", formatted_text: "", formatted_text_ru: "", ruler_traditional: "Jupiter", ruler_modern: "Neptune", planets: [], planet_count: 0 },
      ],
      angles: {},
      armc_deg: 0,
    },
    angles: {},
    celestial_bodies: [
      { id: "Sun", name_en: "Sun", name_ru: "Солнце", glyph: "☉", longitude: 125, latitude: 0, distance_au: 1, sign_index: 4, sign_name_en: "Leo", sign_name_ru: "Лев", sign_glyph: "♌", degree_in_sign: 5, minute_in_sign: 0, second_in_sign: 0, formatted_dms: "", house: 5, speed_deg_day: 1, speed_formatted: "", is_retrograde: false, is_stationary: false, motion_status: "Direct", motion_status_ru: "", motion_symbol: "", is_aspectable: true, formatted_text: "", formatted_text_ru: "" },
      { id: "Moon", name_en: "Moon", name_ru: "Луна", glyph: "☽", longitude: 95, latitude: 0, distance_au: 1, sign_index: 3, sign_name_en: "Cancer", sign_name_ru: "Рак", sign_glyph: "♋", degree_in_sign: 5, minute_in_sign: 0, second_in_sign: 0, formatted_dms: "", house: 4, speed_deg_day: 13, speed_formatted: "", is_retrograde: false, is_stationary: false, motion_status: "Direct", motion_status_ru: "", motion_symbol: "", is_aspectable: true, formatted_text: "", formatted_text_ru: "" },
    ],
    aspects: [
      {
        body1_id: "Sun",
        body1_name_en: "Sun",
        body1_name_ru: "Солнце",
        body1_glyph: "☉",
        body1_longitude: 125,
        body2_id: "Moon",
        body2_name_en: "Moon",
        body2_name_ru: "Луна",
        body2_glyph: "☽",
        body2_longitude: 95,
        aspect_id: "trine",
        aspect_name_en: "Trine",
        aspect_name_ru: "Трин",
        aspect_glyph: "△",
        aspect_angle: 120,
        actual_separation: 30,
        orb_deg: 0,
        orb_formatted: "0°00'",
        max_orb: 8,
        tightness_pct: 100,
        is_applying: true,
        status: "Applying",
        status_ru: "",
        nature: "harmonious",
        color: "",
        is_major: true,
        formatted_text: "",
        formatted_text_ru: "",
      },
    ],
    formatted_text_ru: "",
  };

  const results = calculateHouseFormulas(mockChart);
  assert(results.length === 12, "Should return exactly all 12 houses");
  for (const r of results) {
    const sum = r.positiveConnections.length + r.neutralConnections.length + r.negativeConnections.length;
    assert(r.totalCount === sum, `House ${r.houseNumber} totalCount must equal sum of categories`);
  }
  console.log("All 12 houses calculation and totalCount tests passed successfully!");
}

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

runTests();
