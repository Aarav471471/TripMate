export type CurrentWeather = {
  temperature: number;
  code: number;
  feelsLike: number | null;
  humidity: number | null;
  windSpeed: number | null;
  precipitation: number | null;
  isDay: boolean | null;
};

export type DailyForecast = {
  date: string;
  code: number;
  high: number;
  low: number;
  precipitationProbability: number | null;
};

export type WeatherData = {
  timezone: string;
  current: CurrentWeather;
  daily: DailyForecast[];
};

export type OpenMeteoResponse = {
  timezone: string;
  current: {
    temperature_2m: number;
    weather_code: number;
    apparent_temperature?: number | null;
    relative_humidity_2m?: number | null;
    wind_speed_10m?: number | null;
    precipitation?: number | null;
    is_day?: number | null;
  };
  daily: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_probability_max?: (number | null)[];
  };
};
