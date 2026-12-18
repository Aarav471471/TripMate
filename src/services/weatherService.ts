import { cachedWeather } from "../features/weather/weatherCache";
import type { OpenMeteoResponse, WeatherData } from "@/types/weather";

const endpoint = "https://api.open-meteo.com/v1/forecast";
const fields =
  "&current=temperature_2m,apparent_temperature,weather_code,relative_humidity_2m,wind_speed_10m,precipitation,is_day" +
  "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max" +
  "&timezone=auto&forecast_days=7&temperature_unit=celsius&wind_speed_unit=kmh&precipitation_unit=mm";

function reading(value: unknown, min = -Infinity, max = Infinity) {
  return typeof value === "number" && Number.isFinite(value) && value >= min && value <= max
    ? value
    : null;
}

function isCalendarDate(date: string) {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(date);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
}

function normalize(raw: OpenMeteoResponse): WeatherData {
  const { timezone, current, daily } = raw;
  if (
    typeof timezone !== "string" || !timezone.trim() ||
    !Number.isFinite(current?.temperature_2m) || !Number.isInteger(current?.weather_code) ||
    !Array.isArray(daily?.time) || !daily.time.length ||
    !Array.isArray(daily.weather_code) || !Array.isArray(daily.temperature_2m_max) ||
    !Array.isArray(daily.temperature_2m_min)
  ) {
    throw new Error("Weather unavailable");
  }

  const chances = daily.precipitation_probability_max;
  return {
    timezone,
    current: {
      temperature: current.temperature_2m,
      code: current.weather_code,
      feelsLike: reading(current.apparent_temperature),
      humidity: reading(current.relative_humidity_2m, 0, 100),
      windSpeed: reading(current.wind_speed_10m, 0),
      precipitation: reading(current.precipitation, 0),
      isDay: current.is_day === 1 ? true : current.is_day === 0 ? false : null,
    },
    daily: daily.time.slice(0, 7).map((date, i) => {
      const high = daily.temperature_2m_max[i];
      const low = daily.temperature_2m_min[i];
      const code = daily.weather_code[i];
      if (
        !isCalendarDate(date) ||
        (i > 0 && date <= daily.time[i - 1]) ||
        !Number.isInteger(code) || !Number.isFinite(high) || !Number.isFinite(low) || high < low
      ) {
        throw new Error("Invalid forecast");
      }
      return {
        date, code, high, low,
        precipitationProbability: Array.isArray(chances) ? reading(chances[i], 0, 100) : null,
      };
    }),
  };
}

async function fetchWeather(url: string) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error("Weather unavailable");
    return normalize(await response.json());
  } finally {
    clearTimeout(timeout);
  }
}

export async function getWeather(
  latitude: number,
  longitude: number,
  refresh = false,
): Promise<WeatherData> {
  if (reading(latitude, -90, 90) === null || reading(longitude, -180, 180) === null) {
    throw new RangeError("Invalid coordinates");
  }

  const location = `latitude=${latitude}&longitude=${longitude}`;
  return cachedWeather(location, () => fetchWeather(`${endpoint}?${location}${fields}`), refresh);
}
