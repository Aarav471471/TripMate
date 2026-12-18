import { useSyncExternalStore } from "react";
import {
  findMockOrDiscoveredPlace,
  getDiscoveredEntry,
  resolveNearbyPlace,
  type ResolvedPlace,
} from "@/features/places/placeRegistry";

let savedIds = new Set<string>();
let savedListCache: ResolvedPlace[] = [];
const savedSnapshots = new Map<string, ResolvedPlace>();
const listeners = new Set<() => void>();

function rebuildSavedList() {
  const list: ResolvedPlace[] = [];
  for (const id of savedIds) {
    const resolved = savedSnapshots.get(id) ?? findMockOrDiscoveredPlace(id);
    if (resolved) {
      savedSnapshots.set(id, resolved);
      list.push(resolved);
    }
  }
  savedListCache = list;
}

function emitChange() {
  rebuildSavedList();
  for (const listener of listeners) {
    listener();
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return savedIds;
}

function getSavedListSnapshot() {
  return savedListCache;
}

export function toggleSavedPlace(id: string, place?: ResolvedPlace) {
  const next = new Set(savedIds);
  if (next.has(id)) {
    next.delete(id);
  } else {
    next.add(id);
    if (place) {
      savedSnapshots.set(id, place);
    } else if (!savedSnapshots.has(id)) {
      const discovered = getDiscoveredEntry(id);
      if (discovered) {
        savedSnapshots.set(
          id,
          resolveNearbyPlace(
            discovered.place,
            discovered.destinationLabel,
            discovered.destinationName,
          ),
        );
      } else {
        const resolved = findMockOrDiscoveredPlace(id);
        if (resolved) {
          savedSnapshots.set(id, resolved);
        }
      }
    }
  }
  savedIds = next;
  emitChange();
}

export function removeSavedPlace(id: string) {
  if (savedIds.has(id)) toggleSavedPlace(id);
}

export function getSavedOrKnownPlace(id: string): ResolvedPlace | undefined {
  return savedSnapshots.get(id) ?? findMockOrDiscoveredPlace(id);
}

export function useSavedPlaceIds(): ReadonlySet<string> {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

export function useSavedPlaces(): readonly ResolvedPlace[] {
  return useSyncExternalStore(subscribe, getSavedListSnapshot, getSavedListSnapshot);
}

export function useIsPlaceSaved(id: string | undefined) {
  const ids = useSavedPlaceIds();
  return id ? ids.has(id) : false;
}
