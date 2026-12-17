import { useCallback, useEffect, useRef, useState } from "react";
import { getWeather } from "@/services/weatherService";
import type { WeatherData } from "@/types/weather";

type Result = {
  key: string;
  data?: WeatherData;
  error?: string;
};

export function useWeather(latitude: number, longitude: number) {
  const key = `${latitude},${longitude}`;
  const [result, setResult] = useState<Result>();
  const request = useRef(0);

  const load = useCallback((refresh: boolean) => {
    const id = ++request.current;
    setResult(undefined);
    getWeather(latitude, longitude, refresh).then(
      (data) => {
        if (id === request.current) setResult({ key, data });
      },
      (reason: unknown) => {
        if (id !== request.current) return;
        const error = reason instanceof RangeError
          ? "Check the destination coordinates."
          : "Couldn’t load the weather. Check your connection and try again.";
        setResult({ key, error });
      },
    );
  }, [latitude, longitude, key]);

  useEffect(() => {
    load(false);
    return () => { request.current++; };
  }, [load]);

  const current = result?.key === key ? result : undefined;
  return { data: current?.data, error: current?.error, loading: !current, refresh: () => load(true) };
}
