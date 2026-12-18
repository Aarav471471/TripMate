import type { NearbyPlace, NearbyPlaceCategory } from "@/types/nearbyPlace";

export type PlaceCategoryFilter = NearbyPlaceCategory | "All";

export type PlaceFilterOptions = {
  category?: PlaceCategoryFilter | null;
  searchQuery?: string;
};

export type FilteredPlacesResult = {
  places: NearbyPlace[];
  count: number;
};

export const DEFAULT_PLACE_FILTERS: Readonly<Required<PlaceFilterOptions>> = {
  category: "All",
  searchQuery: "",
};

/**
 * Returns default filter settings with no active category or search text constraints.
 */
export function clearPlaceFilters(): Required<PlaceFilterOptions> {
  return { ...DEFAULT_PLACE_FILTERS };
}

/**
 * Filters places by category on already retrieved records without mutating the source array.
 */
export function filterPlacesByCategory(
  places: readonly NearbyPlace[],
  category?: PlaceCategoryFilter | null,
): NearbyPlace[] {
  if (!category || category === "All") {
    return [...places];
  }
  return places.filter((place) => place.category === category);
}

/**
 * Performs case-insensitive substring matching against place names on retrieved records.
 */
export function searchPlacesByName(
  places: readonly NearbyPlace[],
  searchQuery: string,
): NearbyPlace[] {
  const normalizedQuery = searchQuery.trim().toLowerCase();
  if (!normalizedQuery) {
    return [...places];
  }
  return places.filter((place) => place.name.toLowerCase().includes(normalizedQuery));
}

/**
 * Returns a new array sorted from nearest to farthest straight-line distance in metres.
 */
export function sortPlacesByDistance(places: readonly NearbyPlace[]): NearbyPlace[] {
  return [...places].sort(
    (a, b) => a.distanceMeters - b.distanceMeters || a.name.localeCompare(b.name),
  );
}

/**
 * Combines category filtering, case-insensitive name search, and nearest-distance sorting
 * strictly on locally retrieved results (no network requests).
 */
export function filterPlaces(
  places: readonly NearbyPlace[],
  options: PlaceFilterOptions = DEFAULT_PLACE_FILTERS,
): FilteredPlacesResult {
  const byCategory = filterPlacesByCategory(places, options.category);
  const byName =
    options.searchQuery !== undefined
      ? searchPlacesByName(byCategory, options.searchQuery)
      : byCategory;
  const sorted = sortPlacesByDistance(byName);

  return {
    places: sorted,
    count: sorted.length,
  };
}
