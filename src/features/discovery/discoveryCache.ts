import type { NearbyPlace } from "@/types/nearbyPlace";

export const DISCOVERY_CACHE_TTL_MS = 10 * 60 * 1000;
const MAX_CACHE_ENTRIES = 32;

type CacheEntry = {
  places: NearbyPlace[];
  expiresAt: number;
};

const responseCache = new Map<string, CacheEntry>();
const inflightRequests = new Map<string, Promise<NearbyPlace[]>>();

/**
 * Builds a deterministic cache key from normalized coordinates and search radius.
 */
export function buildDiscoveryCacheKey(
  latitude: number,
  longitude: number,
  radiusMeters: number,
): string {
  const latKey = Number(latitude.toFixed(5));
  const lonKey = Number(longitude.toFixed(5));
  const radiusKey = Math.round(radiusMeters);
  return `${latKey},${lonKey}:${radiusKey}`;
}

/**
 * Returns cached discovery results if present and unexpired, or shares/executes
 * a single in-flight loader per key to prevent duplicate simultaneous Overpass calls.
 */
export async function getOrLoadCachedPlaces(
  key: string,
  loader: () => Promise<NearbyPlace[]>,
  ttlMs: number = DISCOVERY_CACHE_TTL_MS,
): Promise<NearbyPlace[]> {
  const activeRequest = inflightRequests.get(key);
  if (activeRequest) {
    return activeRequest;
  }

  const cached = responseCache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.places;
  }

  responseCache.delete(key);

  const request = loader();
  inflightRequests.set(key, request);

  try {
    const places = await request;

    if (responseCache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = responseCache.keys().next().value;
      if (oldestKey !== undefined) {
        responseCache.delete(oldestKey);
      }
    }

    responseCache.set(key, {
      places,
      expiresAt: Date.now() + ttlMs,
    });

    return places;
  } finally {
    inflightRequests.delete(key);
  }
}

export function clearDiscoveryCache(): void {
  responseCache.clear();
  inflightRequests.clear();
}

export function getDiscoveryCacheSize(): number {
  return responseCache.size;
}
