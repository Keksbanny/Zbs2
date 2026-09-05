export interface CelestialBody {
  id: string;
  swe_id?: number | null;
  name_en: string;
  name_ru: string;
  glyph: string;
  longitude: number;
  latitude: number;
  distance_au: number;
  sign_index: number;
  sign_name_en: string;
  sign_name_ru: string;
  sign_glyph: string;
  degree_in_sign: number;
  minute_in_sign: number;
  second_in_sign: number;
  formatted_dms: string;
  house: number;
  prog_house?: number;
  natal_house?: number;
  speed_deg_day: number | null;
  speed_deg_prog_year?: number | null;
  speed_formatted: string;
  speed_prog_year_formatted?: string;
  is_retrograde: boolean;
  is_stationary: boolean;
  motion_status: "Direct" | "Retrograde" | "Stationary";
  motion_status_ru: string;
  motion_symbol: string;
  mean_speed_deg_day?: number | null;
  speed_ratio_percent?: number | null;
  relative_speed?: string;
  relative_speed_ru?: string;
  is_aspectable: boolean;
  formatted_text: string;
  formatted_text_ru: string;
  // Natal data fields (used by Transits & Progressions views)
  natal_longitude?: number;
  natal_sign_index?: number;
  natal_sign_name_en?: string;
  natal_sign_name_ru?: string;
  natal_sign_glyph?: string;
  natal_degree_in_sign?: number;
  natal_minute_in_sign?: number;
  natal_second_in_sign?: number;
  natal_formatted_dms?: string;
  natal_speed_deg_day?: number | null;
  natal_speed_formatted?: string;
  natal_is_retrograde?: boolean;
  natal_motion_status?: string;
  natal_motion_status_ru?: string;
  natal_motion_symbol?: string;
}

export interface AnglePoint {
  id: string;
  name_en: string;
  name_ru: string;
  glyph?: string;
  longitude: number;
  sign_index: number;
  sign_name_en: string;
  sign_name_ru: string;
  sign_glyph: string;
  degree_in_sign: number;
  minute_in_sign: number;
  second_in_sign: number;
  formatted_dms: string;
  formatted_text: string;
  formatted_text_ru: string;
}

export interface HouseOccupant {
  id: string;
  name_en: string;
  name_ru: string;
  glyph: string;
  longitude: number;
  formatted_dms: string;
  is_retrograde: boolean;
}

export interface HouseData {
  number: number;
  cusp_longitude: number;
  next_cusp_longitude: number;
  span_degrees: number;
  sign_index: number;
  sign_name_en: string;
  sign_name_ru: string;
  sign_glyph: string;
  degree_in_sign: number;
  minute_in_sign: number;
  second_in_sign: number;
  formatted_dms: string;
  formatted_text: string;
  formatted_text_ru: string;
  ruler_traditional?: string;
  ruler_modern?: string;
  planets: HouseOccupant[];
  planet_count: number;
}

export interface AspectData {
  body1_id: string;
  body1_name_en: string;
  body1_name_ru: string;
  body1_glyph: string;
  body1_longitude: number;
  body1_house?: number;
  body1_sign_ru?: string;
  body1_degree_in_sign?: number;
  body1_minute_in_sign?: number;
  body1_is_retrograde?: boolean;
  body1_is_angle?: boolean;
  body1_full_label?: string;

  body2_id: string;
  body2_name_en: string;
  body2_name_ru: string;
  body2_glyph: string;
  body2_longitude: number;
  body2_house?: number;
  body2_sign_ru?: string;
  body2_degree_in_sign?: number;
  body2_minute_in_sign?: number;
  body2_is_retrograde?: boolean;
  body2_is_angle?: boolean;
  body2_full_label?: string;

  aspect_id: string;
  aspect_name_en: string;
  aspect_name_ru: string;
  aspect_glyph: string;
  aspect_angle: number;
  actual_separation: number;
  orb_deg: number;
  orb_formatted: string;
  max_orb: number;
  tightness_pct: number;
  is_applying: boolean;
  status: "Applying" | "Separating" | "Exact";
  status_ru: string;
  nature: "harmonious" | "dynamic" | "neutral" | "minor";
  color: string;
  is_major: boolean;
  formatted_text: string;
  formatted_text_ru: string;
  formatted_full_ru?: string;
}

export interface ProgressionAspectData {
  type: string;
  prog_body_id: string;
  prog_body_name_en: string;
  prog_body_name_ru: string;
  prog_body_glyph: string;
  prog_body_lon: number;
  prog_body_sign_name_ru: string;
  prog_body_sign_glyph: string;
  prog_body_formatted_dms: string;
  prog_body_house: number;
  natal_body_id: string;
  natal_body_name_en: string;
  natal_body_name_ru: string;
  natal_body_glyph: string;
  natal_body_lon: number;
  natal_body_sign_name_ru: string;
  natal_body_sign_glyph: string;
  natal_body_formatted_dms: string;
  natal_body_house: number;
  aspect_id: string;
  aspect_name_en: string;
  aspect_name_ru: string;
  aspect_glyph: string;
  aspect_angle: number;
  actual_separation: number;
  orb_deg: number;
  orb_formatted: string;
  orb_short?: string;
  max_orb: number;
  tightness_pct: number;
  is_applying: boolean;
  status: "Applying" | "Separating" | "Exact";
  status_ru: string;
  nature: "harmonious" | "dynamic" | "neutral" | "minor";
  color: string;
  is_major: boolean;
  formatted_text: string;
  formatted_text_ru: string;
}

export interface TimeData {
  local_datetime_str: string;
  utc_datetime_str: string;
  utc_year: number;
  utc_month: number;
  utc_day: number;
  utc_dec_hour: number;
  timezone_name: string;
  utc_offset_hours: number;
  utc_offset_formatted: string;
  is_dst: boolean;
  julian_day_ut: number;
  julian_day_et: number;
  delta_t_seconds: number;
  gst_hours: number;
  lst_hours: number;
  gst_formatted: string;
  lst_formatted: string;
}

export interface InputParams {
  birth_date: string;
  birth_time: string;
  latitude: number;
  longitude: number;
  latitude_formatted: string;
  longitude_formatted: string;
  city_name: string;
  country_name: string;
  region_name?: string;
  timezone_str: string;
  house_system: string;
  node_type: string;
  lilith_type: string;
  fortune_sect: boolean;
  include_minor_aspects: boolean;
}

export interface EphemerisInfo {
  version: string;
  engine: string;
  ephe_path: string;
  precision: string;
}

export interface NatalChartResult {
  input_params: InputParams;
  time_data: TimeData;
  is_day_chart: boolean;
  sect: string;
  ephemeris_info: EphemerisInfo;
  houses_data: {
    house_system_code: string;
    house_system_name: string;
    house_system_desc: string;
    raw_cusps: number[];
    houses: HouseData[];
    angles: Record<string, AnglePoint>;
    armc_deg: number;
  };
  angles: Record<string, AnglePoint>;
  celestial_bodies: CelestialBody[];
  aspects: AspectData[];
  formatted_text_ru: string;
  formatted_text_en?: string;
}

export interface ProgressionTelemetry {
  elapsed_days: number;
  elapsed_years: number;
  age_years: number;
  age_months: number;
  age_days: number;
  age_formatted: string;
  tropical_year_constant: number;
  jd_prog_ut: number;
  jd_target_ut: number;
  jd_natal_ut: number;
  equivalent_ephemeris_date: string;
  equivalent_ephemeris_time: string;
  equivalent_ephemeris_datetime: string;
  solar_arc_ra_deg: number;
  solar_arc_lon_deg: number;
  naibod_arc_deg: number;
}

export interface ProgressionsResult {
  target_params: {
    target_date: string;
    target_time: string;
    target_latitude: number;
    target_longitude: number;
    target_city: string;
    target_country: string;
    target_timezone: string;
    house_progression_method: string;
    house_progression_method_name: string;
  };
  target_time_data: TimeData;
  progression_telemetry: ProgressionTelemetry;
  houses_data: {
    house_system_code: string;
    house_system_name: string;
    raw_cusps: number[];
    houses: HouseData[];
    angles: Record<string, AnglePoint>;
    armc_deg: number;
  };
  angles: Record<string, AnglePoint>;
  celestial_bodies: CelestialBody[];
  aspects_prog_to_natal: ProgressionAspectData[];
  formatted_text_ru: string;
}

export interface DirectionTelemetry {
  elapsed_days: number;
  elapsed_years: number;
  age_years: number;
  age_months: number;
  age_days: number;
  age_formatted: string;
  direction_arc_deg: number;
  direction_arc_formatted: string;
  arc_rate_yearly: number;
  jd_target_ut: number;
  jd_natal_ut: number;
}

export interface DirectionsResult {
  target_params: {
    target_date: string;
    target_time: string;
    target_latitude: number;
    target_longitude: number;
    target_city: string;
    target_country: string;
    target_timezone: string;
    direction_method: string;
    direction_method_name: string;
  };
  target_time_data: TimeData;
  direction_telemetry: DirectionTelemetry;
  houses_data: {
    house_system_code: string;
    house_system_name: string;
    raw_cusps: number[];
    houses: HouseData[];
    angles: Record<string, AnglePoint>;
    armc_deg: number;
  };
  angles: Record<string, AnglePoint>;
  celestial_bodies: CelestialBody[];
  aspects_dir_to_natal: ProgressionAspectData[];
  aspects_prog_to_natal: ProgressionAspectData[];
  formatted_text_ru: string;
}

export interface TransitTelemetry {
  jd_target_ut: number;
  jd_natal_ut: number;
  moon_phase_ru: string;
  moon_sun_elongation_deg: number;
  retrograde_count: number;
}

export interface TransitsResult {
  target_params: {
    target_date: string;
    target_time: string;
    target_latitude: number;
    target_longitude: number;
    target_city: string;
    target_country: string;
    target_timezone: string;
  };
  target_time_data: TimeData;
  transit_telemetry: TransitTelemetry;
  houses_data: {
    house_system_code: string;
    house_system_name: string;
    raw_cusps: number[];
    houses: HouseData[];
    angles: Record<string, AnglePoint>;
    armc_deg: number;
  };
  angles: Record<string, AnglePoint>;
  celestial_bodies: CelestialBody[];
  aspects_transit_to_natal: ProgressionAspectData[];
  aspects_prog_to_natal: ProgressionAspectData[];
  formatted_text_ru: string;
}

export interface CityOption {
  name: string;
  country: string;
  name_en: string;
  country_en: string;
  name_local?: string;
  region?: string;
  lat: number;
  lon: number;
  tz: string;
}
