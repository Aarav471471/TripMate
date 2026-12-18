import { formatDestinationLocation } from "@/features/destinations/selectedDestination";
import { mockPlaces, type Place as MockPlace } from "@/features/places/mockPlaces";
import type { Destination } from "@/types/destination";
import type { NearbyPlace, NearbyPlaceCategory } from "@/types/nearbyPlace";

export type ResolvedPlace = {
  id: string;
  name: string;
  category: NearbyPlaceCategory;
  location: string;
  image?: number;
  description?: string;
  distanceMeters?: number;
  address?: string;
  website?: string;
  phone?: string;
  openingHours?: string;
  latitude?: number;
  longitude?: number;
  destinationName?: string;
  isLiveOsm: boolean;
};

type DiscoveredEntry = {
  place: NearbyPlace;
  destinationLabel: string;
  destinationName: string;
};

const discoveredPlaces = new Map<string, DiscoveredEntry>();

const CATEGORY_SYMBOLS: Record<NearbyPlaceCategory, string> = {
  Attractions: "✦",
  Hotels: "⌂",
  Restaurants: "◈",
  Cafes: "☕",
  Parks: "❀",
  Museums: "🏛",
};

export function getCategorySymbol(category: NearbyPlaceCategory): string {
  return CATEGORY_SYMBOLS[category] ?? "✳";
}

export function formatStraightLineDistance(distanceMeters: number): string {
  if (distanceMeters < 1000) {
    return `${Math.round(distanceMeters)} m · straight-line`;
  }
  return `${(distanceMeters / 1000).toFixed(1)} km · straight-line`;
}

export function registerDiscoveredPlaces(
  places: readonly NearbyPlace[],
  destination: Destination,
): void {
  const locationParts = formatDestinationLocation(destination);
  const destinationLabel = locationParts
    ? `${destination.name}, ${locationParts}`
    : destination.name;

  for (const place of places) {
    discoveredPlaces.set(place.id, {
      place,
      destinationLabel,
      destinationName: destination.name,
    });
  }
}

export function getDiscoveredEntry(id: string): DiscoveredEntry | undefined {
  return discoveredPlaces.get(id);
}

export function resolveMockPlace(place: MockPlace): ResolvedPlace {
  return {
    id: place.id,
    name: place.name,
    category: place.category,
    location: place.location,
    image: place.image,
    description: place.description,
    isLiveOsm: false,
  };
}

export function resolveNearbyPlace(
  place: NearbyPlace,
  destinationLabel?: string,
  destinationName?: string,
): ResolvedPlace {
  const fallbackLocation = destinationLabel ?? destinationName ?? `${place.latitude.toFixed(4)}, ${place.longitude.toFixed(4)}`;
  return {
    id: place.id,
    name: place.name,
    category: place.category,
    location: place.address ?? fallbackLocation,
    description: place.description,
    distanceMeters: place.distanceMeters,
    address: place.address,
    website: place.website,
    phone: place.phone,
    openingHours: place.openingHours,
    latitude: place.latitude,
    longitude: place.longitude,
    destinationName,
    isLiveOsm: true,
  };
}

export function findMockOrDiscoveredPlace(id: string): ResolvedPlace | undefined {
  const mockMatch = mockPlaces.find((item) => item.id === id);
  if (mockMatch) {
    return resolveMockPlace(mockMatch);
  }

  const discovered = discoveredPlaces.get(id);
  if (discovered) {
    return resolveNearbyPlace(
      discovered.place,
      discovered.destinationLabel,
      discovered.destinationName,
    );
  }

  return undefined;
}
