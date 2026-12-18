import {
  buildDiscoveryCacheKey,
  getOrLoadCachedPlaces,
} from "@/features/discovery/discoveryCache";
import { normalizeOverpassPlaces } from "@/features/discovery/normalizePlaces";
import {
  buildOverpassQuery,
  DEFAULT_SEARCH_RADIUS_METERS,
  OVERPASS_API_URL,
  OVERPASS_REQUEST_TIMEOUT_MS,
  validateSearchParams,
} from "@/features/discovery/overpassQuery";
import type { NearbyPlace } from "@/types/nearbyPlace";

export type NearbyPlacesErrorCode =
  | "NETWORK_ERROR"
  | "TIMEOUT"
  | "RATE_LIMITED"
  | "SERVER_ERROR"
  | "INVALID_RESPONSE";

export class NearbyPlacesError extends Error {
  readonly code: NearbyPlacesErrorCode;
  readonly status?: number;

  constructor(message: string, code: NearbyPlacesErrorCode, status?: number) {
    super(message);
    this.name = "NearbyPlacesError";
    this.code = code;
    this.status = status;
  }
}

async function fetchNearbyPlacesFromOverpass(
  latitude: number,
  longitude: number,
  radiusMeters: number,
): Promise<NearbyPlace[]> {
  const query = buildOverpassQuery(latitude, longitude, radiusMeters);
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), OVERPASS_REQUEST_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(OVERPASS_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
        "User-Agent": "TripMate/1.0 (https://github.com/opencodeiiita/TripMate)",
      },
      body: `data=${encodeURIComponent(query)}`,
      signal: controller.signal,
    });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new NearbyPlacesError(
        "Nearby places request timed out. Please try again shortly.",
        "TIMEOUT",
      );
    }
    throw new NearbyPlacesError(
      "Unable to reach OpenStreetMap Overpass API. Check your network connection.",
      "NETWORK_ERROR",
    );
  } finally {
    clearTimeout(timeoutId);
  }

  if (response.status === 429) {
    throw new NearbyPlacesError(
      "Overpass API rate limit reached (HTTP 429). Please wait before retrying.",
      "RATE_LIMITED",
      response.status,
    );
  }

  if (!response.ok) {
    throw new NearbyPlacesError(
      `Overpass API request failed with status ${response.status}.`,
      "SERVER_ERROR",
      response.status,
    );
  }

  let rawJson: unknown;
  try {
    rawJson = await response.json();
  } catch {
    throw new NearbyPlacesError(
      "Overpass API returned unreadable JSON.",
      "INVALID_RESPONSE",
      response.status,
    );
  }

  try {
    return normalizeOverpassPlaces(rawJson, latitude, longitude);
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Overpass API returned a malformed places payload.";
    throw new NearbyPlacesError(message, "INVALID_RESPONSE", response.status);
  }
}

/**
 * Retrieves real nearby places around a coordinate pair using OpenStreetMap Overpass API.
 *
 * Results are bounded (default 3,000 m, max 5,000 m), normalized into TripMate's
 * NearbyPlace contract, ordered by straight-line distance, and cached in memory.
 * Returns an empty array when a valid request finds no matching places.
 *
 * @throws {RangeError} When coordinates or radius fail validation.
 * @throws {NearbyPlacesError} On network, timeout, rate-limit, server, or malformed response errors.
 */
export async function getNearbyPlaces(
  latitude: number,
  longitude: number,
  radiusMeters: number = DEFAULT_SEARCH_RADIUS_METERS,
): Promise<NearbyPlace[]> {
  const params = validateSearchParams(latitude, longitude, radiusMeters);
  const cacheKey = buildDiscoveryCacheKey(
    params.latitude,
    params.longitude,
    params.radiusMeters,
  );

  return getOrLoadCachedPlaces(cacheKey, () =>
    fetchNearbyPlacesFromOverpass(params.latitude, params.longitude, params.radiusMeters),
  );
}
