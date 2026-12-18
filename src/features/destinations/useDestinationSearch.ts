import { useCallback, useEffect, useRef, useState } from "react";
import { searchDestinations } from "@/services/destinationService";
import type { Destination } from "@/types/destination";

export const MIN_SEARCH_LENGTH = 3;
export const SEARCH_DEBOUNCE_MS = 400;

export type DestinationSearchStatus =
  | "idle"
  | "too-short"
  | "loading"
  | "success"
  | "empty"
  | "error";

export function useDestinationSearch(debounceMs = SEARCH_DEBOUNCE_MS) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Destination[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<DestinationSearchStatus>("idle");
  const [retryCount, setRetryCount] = useState(0);

  // Monotonic counter prevents late responses from overwriting newer searches.
  const requestIdRef = useRef(0);
  const trimmedQuery = query.trim();

  useEffect(() => {
    const requestId = ++requestIdRef.current;

    if (trimmedQuery.length === 0) {
      setResults([]);
      setError(null);
      setLoading(false);
      setStatus("idle");
      return;
    }

    if (trimmedQuery.length < MIN_SEARCH_LENGTH) {
      setResults([]);
      setError(null);
      setLoading(false);
      setStatus("too-short");
      return;
    }

    setLoading(true);
    setError(null);
    setResults([]);
    setStatus("loading");

    const timer = setTimeout(async () => {
      try {
        const matches = await searchDestinations(trimmedQuery);
        if (requestId !== requestIdRef.current) return;

        setResults(matches);
        setError(null);
        setLoading(false);
        setStatus(matches.length > 0 ? "success" : "empty");
      } catch (err) {
        if (requestId !== requestIdRef.current) return;

        setResults([]);
        setError(
          err instanceof Error
            ? err.message
            : "Could not reach destination search. Check your connection and try again."
        );
        setLoading(false);
        setStatus("error");
      }
    }, debounceMs);

    return () => {
      requestIdRef.current += 1;
      clearTimeout(timer);
    };
  }, [trimmedQuery, retryCount, debounceMs]);

  const retry = useCallback(() => {
    if (trimmedQuery.length < MIN_SEARCH_LENGTH) return;
    setRetryCount((count) => count + 1);
  }, [trimmedQuery]);

  const clear = useCallback(() => {
    setQuery("");
  }, []);

  return {
    query,
    trimmedQuery,
    setQuery,
    results,
    loading,
    error,
    status,
    retry,
    clear,
  };
}
