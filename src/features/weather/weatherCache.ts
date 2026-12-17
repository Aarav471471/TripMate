import type { WeatherData } from "@/types/weather";

const tenMinutes = 10 * 60 * 1000;
const cache = new Map<string, { data: WeatherData; expires: number }>();
const pending = new Map<string, Promise<WeatherData>>();

export async function cachedWeather(key: string, load: () => Promise<WeatherData>, refresh: boolean) {
  const request = pending.get(key);
  if (request) return request;

  const saved = cache.get(key);
  if (!refresh && saved && saved.expires > Date.now()) return saved.data;

  cache.delete(key);
  const fresh = load();
  pending.set(key, fresh);
  try {
    const data = await fresh;
    const oldest = cache.keys().next().value;
    if (cache.size >= 32 && oldest !== undefined) cache.delete(oldest);
    cache.set(key, { data, expires: Date.now() + tenMinutes });
    return data;
  } finally {
    pending.delete(key);
  }
}
