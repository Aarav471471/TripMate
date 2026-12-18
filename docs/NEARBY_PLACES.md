# Nearby Places Discovery (OpenStreetMap & Overpass API)

TripMate retrieves real nearby places around a destination's geographic coordinates using OpenStreetMap (OSM) data via the public Overpass API.

## Architecture & Files

- `src/types/nearbyPlace.ts` — `NearbyPlace` and `NearbyPlaceCategory` data contracts.
- `src/services/nearbyPlacesService.ts` — Public `getNearbyPlaces(latitude, longitude, radiusMeters?)` entry point and `NearbyPlacesError` error wrapper.
- `src/features/discovery/overpassQuery.ts` — Coordinate/radius validation, supported OSM tag rules, and bounded Overpass QL query builder.
- `src/features/discovery/normalizePlaces.ts` — Validates raw Overpass JSON, extracts node/way/relation coordinates, generates stable IDs, removes duplicates, and computes straight-line distances.
- `src/features/discovery/placeFilters.ts` — Local category filtering, case-insensitive name search, nearest-distance sorting, filter reset, and result counting.
- `src/features/discovery/discoveryCache.ts` — In-memory TTL cache and in-flight request deduplication.
- `src/utils/distance.ts` — Coordinate validation and Haversine straight-line distance utility.

## Overpass Endpoint & Query Structure

- **Endpoint:** `https://maps.mail.ru/osm/tools/overpass/api/interpreter` (`POST` form-urlencoded `data=<query>`, an official public Overpass API mirror listed on the [OpenStreetMap Overpass API wiki](https://wiki.openstreetmap.org/wiki/Overpass_API))
- **Default radius:** `3,000` metres
- **Maximum radius:** `5,000` metres
- **Timeouts & Limits:**
  - Server-side Overpass `[timeout:25]` seconds
  - Client-side `AbortController` timeout at `45,000` ms
  - Returned record cap: `out center 80;`

Example generated Overpass QL query (rules grouped by OSM tag key to minimize spatial scan passes):

```overpass
[out:json][timeout:25];
(
  nwr(around:3000,32.2432,77.1892)["tourism"~"^(museum|gallery|hotel|guest_house|hostel|resort|attraction|viewpoint)$"]["name"];
  nwr(around:3000,32.2432,77.1892)["amenity"~"^(restaurant|cafe)$"]["name"];
  nwr(around:3000,32.2432,77.1892)["leisure"~"^(park|garden)$"]["name"];
  nwr(around:3000,32.2432,77.1892)["historic"="monument"]["name"];
);
out center 80;
```

Using `nwr(...)` handles OpenStreetMap **nodes**, **ways**, and **relations** in one bounded union. `out center 80;` returns `lat`/`lon` for nodes and `center: { lat, lon }` for area/polyline ways and relations without downloading full node geometries.

## Supported Categories

`resolveCategoryFromOsmTags` evaluates rules in priority order so dual-tagged elements keep their most specific TripMate category:

| TripMate Category | Supported OSM Tags |
| --- | --- |
| `Museums` | `tourism=museum`, `tourism=gallery` |
| `Hotels` | `tourism=hotel`, `tourism=guest_house`, `tourism=hostel`, `tourism=resort` |
| `Restaurants` | `amenity=restaurant` |
| `Cafes` | `amenity=cafe` |
| `Parks` | `leisure=park`, `leisure=garden` |
| `Attractions` | `tourism=attraction`, `tourism=viewpoint`, `historic=monument` |

## Data Normalization & Accuracy

- Records missing a valid `type` (`node`, `way`, or `relation`), positive integer `id`, valid coordinates, supported category, or usable `name` (falling back to `name:en`) are skipped.
- Duplicate elements returned across multiple tag selectors are removed using the composite OSM identity (`osmType` + `osmId`).
- Optional metadata (`address`, `description`, `website`, `phone`, `openingHours`) is populated strictly from existing OSM tags (`addr:*`, `description`, `short_description`, `website`, `contact:website`, `url`, `phone`, `contact:phone`, `contact:mobile`, `opening_hours`).
- Synthetic values such as ratings, reviews, prices, images, availability, or travel times are never invented.

## Stable Place IDs

Because OpenStreetMap numeric IDs are only unique per element type (a node and a way can share the same `osmId`), TripMate assigns deterministic IDs in the format:

- `osm-node-<id>`
- `osm-way-<id>`
- `osm-relation-<id>`

Never rely on array indices or randomly generated IDs for saved places or navigation routes.

## Distance Calculation

`calculateDistanceMeters` in `src/utils/distance.ts` uses the **Haversine formula** over a spherical Earth radius of `6,371,000` metres:

- Returns `distanceMeters` in metres with full floating-point precision (no premature rounding).
- Returns `0` for identical coordinates and supports valid negative southern/western coordinates.
- Represents **approximate straight-line geographic distance** between coordinates — UI screens must **not** label this figure as walking or driving distance.

## Caching, Filtering & Error Handling

- **In-memory cache:** Keyed by normalized coordinates (`toFixed(5)`) and rounded radius (`buildDiscoveryCacheKey`), with a `10`-minute TTL (`DISCOVERY_CACHE_TTL_MS`) and a cap of `32` entries (oldest-evicted).
- **In-flight deduplication:** Concurrent identical calls share the active network promise rather than issuing duplicate Overpass requests.
- **No aggressive retries / endpoint rotation:** HTTP `429` (`RATE_LIMITED`), network errors (`NETWORK_ERROR`), aborts (`TIMEOUT`), non-2xx responses (`SERVER_ERROR`), and malformed JSON / Overpass error remarks (`INVALID_RESPONSE`) surface typed `NearbyPlacesError` instances immediately so screens can show a manual retry state without overloading public Overpass servers. Invalid coordinates or out-of-range radii throw `RangeError`.
- **Empty results vs. failures:** A valid response with `elements: []` resolves to `[]` rather than throwing.
- **Local filtering:** `filterPlaces`, `filterPlacesByCategory`, `searchPlacesByName`, `sortPlacesByDistance`, and `clearPlaceFilters` operate solely on already retrieved `NearbyPlace[]` arrays and never trigger API calls.

## Consuming the Service in UI Screens

```ts
import { getNearbyPlaces } from "@/services/nearbyPlacesService";
import { clearPlaceFilters, filterPlaces } from "@/features/discovery/placeFilters";

const rawPlaces = await getNearbyPlaces(32.2432, 77.1892, 3000);
const { places, count } = filterPlaces(rawPlaces, {
  category: "Cafes",
  searchQuery: "johnson",
});

// Resetting filters locally without any API request:
const reset = filterPlaces(rawPlaces, clearPlaceFilters());
```

## Required OpenStreetMap Attribution

Any screen displaying `NearbyPlace` data must include visible OpenStreetMap attribution in compliance with the OpenStreetMap copyright and Open Database License (ODbL):

> Data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) (ODbL)

## Known Limitations

- **OSM coverage varies by region:** Sparse regions may omit optional metadata (`address`, `openingHours`, `phone`, `website`), or classify landmarks under less common tags.
- **Result cap:** Responses are capped at `80` elements per query so mobile payloads stay small and fast. In dense city centers, places beyond the first 80 Overpass elements are omitted unless a smaller radius is queried.
- **Public Overpass rate limits:** Heavy concurrent traffic from shared IPs can return HTTP `429`; future production scaling should route queries through a dedicated backend or managed Overpass instance.
- **Session-scoped cache:** `discoveryCache.ts` stores results in memory for the current app session only.
