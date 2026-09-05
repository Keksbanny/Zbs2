/**
 * Extended Test script for Comprehensive Universal Natal Interpreter.
 */
import { interpretComprehensivePlacement } from "./interpretationEngine";
import { NatalChartResult } from "../types";

const mockChart: NatalChartResult = {
  input_params: {
    birth_date: "1990-01-01",
    birth_time: "12:00:00",
    latitude: 55.7558,
    longitude: 37.6173,
    latitude_formatted: "55°45'N",
    longitude_formatted: "37°37'E",
    city_name: "Moscow",
    country_name: "Russia",
    timezone_str: "Europe/Moscow",
    house_system: "Placidus",
    node_type: "True",
    lilith_type: "Mean",
    fortune_sect: true,
    include_minor_aspects: true,
  },
  time_data: {
    local_datetime_str: "1990-01-01 12:00:00",
    utc_datetime_str: "1990-01-01 09:00:00",
    utc_year: 1990,
    utc_month: 1,
    utc_day: 1,
    utc_dec_hour: 9.0,
    timezone_name: "Europe/Moscow",
    utc_offset_hours: 3,
    utc_offset_formatted: "+03:00",
    is_dst: false,
    julian_day_ut: 2447893.875,
    julian_day_et: 2447893.875,
    delta_t_seconds: 56.0,
    gst_hours: 18.0,
    lst_hours: 21.0,
    gst_formatted: "18h 00m",
    lst_formatted: "21h 00m",
  },
  is_day_chart: true,
  sect: "diurnal",
  ephemeris_info: {
    version: "2.10",
    engine: "Swiss Ephemeris",
    ephe_path: "/ephe",
    precision: "high",
  },
  houses_data: {
    house_system_code: "P",
    house_system_name: "Placidus",
    house_system_desc: "Placidus system",
    raw_cusps: [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330],
    houses: [
      {
        number: 7,
        cusp_longitude: 180,
        next_cusp_longitude: 210,
        span_degrees: 30,
        sign_index: 6,
        sign_name_en: "Libra",
        sign_name_ru: "Весы",
        sign_glyph: "♎",
        degree_in_sign: 0,
        minute_in_sign: 0,
        second_in_sign: 0,
        formatted_dms: "0°00' Libra",
        formatted_text: "7th House in Libra",
        formatted_text_ru: "7 дом в Весах",
        ruler_traditional: "Venus",
        ruler_modern: "Venus",
        planets: [],
        planet_count: 0,
      },
      {
        number: 10,
        cusp_longitude: 270,
        next_cusp_longitude: 300,
        span_degrees: 30,
        sign_index: 9,
        sign_name_en: "Capricorn",
        sign_name_ru: "Козерог",
        sign_glyph: "♑",
        degree_in_sign: 0,
        minute_in_sign: 0,
        second_in_sign: 0,
        formatted_dms: "0°00' Capricorn",
        formatted_text: "10th House in Capricorn",
        formatted_text_ru: "10 дом в Козероге",
        ruler_traditional: "Saturn",
        ruler_modern: "Saturn",
        planets: [],
        planet_count: 0,
      }
    ],
    angles: {},
    armc_deg: 210.0,
  },
  angles: {},
  celestial_bodies: [
    {
      id: "Venus",
      name_en: "Venus",
      name_ru: "Венера",
      glyph: "♀",
      longitude: 215.5,
      latitude: 1.2,
      distance_au: 0.7,
      sign_index: 7,
      sign_name_en: "Scorpio",
      sign_name_ru: "Скорпион",
      sign_glyph: "♏",
      degree_in_sign: 5,
      minute_in_sign: 30,
      second_in_sign: 0,
      formatted_dms: "5°30' Scorpio",
      house: 7,
      speed_deg_day: 1.2,
      speed_formatted: "1°12'",
      is_retrograde: false,
      is_stationary: false,
      motion_status: "Direct",
      motion_status_ru: "Директно",
      motion_symbol: "D",
      is_aspectable: true,
      formatted_text: "Venus in Scorpio, House 7",
      formatted_text_ru: "Венера в Скорпионе, 7 дом",
    },
    {
      id: "Sun",
      name_en: "Sun",
      name_ru: "Солнце",
      glyph: "☉",
      longitude: 280.0,
      latitude: 0.0,
      distance_au: 1.0,
      sign_index: 9,
      sign_name_en: "Capricorn",
      sign_name_ru: "Козерог",
      sign_glyph: "♑",
      degree_in_sign: 10,
      minute_in_sign: 0,
      second_in_sign: 0,
      formatted_dms: "10°00' Capricorn",
      house: 10,
      speed_deg_day: 1.0,
      speed_formatted: "1°00'",
      is_retrograde: false,
      is_stationary: false,
      motion_status: "Direct",
      motion_status_ru: "Директно",
      motion_symbol: "D",
      is_aspectable: true,
      formatted_text: "Sun in Capricorn, House 10",
      formatted_text_ru: "Солнце в Козероге, 10 дом",
    }
  ],
  aspects: [
    {
      body1_id: "Venus",
      body1_name_en: "Venus",
      body1_name_ru: "Венера",
      body1_glyph: "♀",
      body1_longitude: 215.5,
      body2_id: "Sun",
      body2_name_en: "Sun",
      body2_name_ru: "Солнце",
      body2_glyph: "☉",
      body2_longitude: 280.0,
      aspect_id: "trine",
      aspect_name_en: "Trine",
      aspect_name_ru: "Трин",
      aspect_glyph: "△",
      aspect_angle: 120,
      actual_separation: 120,
      orb_deg: 1.5,
      orb_formatted: "1°30'",
      max_orb: 8,
      tightness_pct: 81,
      is_applying: true,
      status: "Applying",
      status_ru: "Апликатный",
      nature: "harmonious",
      color: "#22c55e",
      is_major: true,
      formatted_text: "Venus Trine Sun",
      formatted_text_ru: "Венера Трин Солнце",
    }
  ],
  formatted_text_ru: "Mock Chart 2",
};

console.log("=== COMPREHENSIVE INTERPRETATION EXAMPLES ===");

for (const body of mockChart.celestial_bodies) {
  const interp = interpretComprehensivePlacement(mockChart, body);
  console.log(`\n----------------------------------------`);
  console.log(`Placement: ${interp.placement.planet} in ${interp.placement.sign}, House ${interp.placement.house}`);
  console.log(`Aspects count: ${interp.aspects.length}`);
  if (interp.aspects.length > 0) {
    console.log(`- Aspect Evidence:`, JSON.stringify(interp.aspects[0].evidence));
    console.log(`- Aspect Desc: ${interp.aspects[0].description}`);
  }
  console.log(`Rulership Info:`, interp.rulership ? JSON.stringify(interp.rulership.evidence) : "None");
  console.log(`Top 3 Weighted Themes:`, interp.weightedThemes.slice(0, 3).map(wt => `${wt.theme} (weight: ${wt.weight})`));
  console.log(`Categories: Positive (${interp.categories.positive.length}), Challenging (${interp.categories.challenging.length}), Neutral (${interp.categories.neutral.length})`);
  console.log(`Synthesis:\n${interp.synthesis}`);
}

console.log("\nALL EXAMPLES EXECUTED SUCCESSFULLY!");
