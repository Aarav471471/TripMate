import { useSyncExternalStore } from "react";
import type { Destination } from "@/types/destination";

const MAX_RECENT_DESTINATIONS = 5;

let selectedDestination: Destination | null = null;
let recentDestinations: readonly Destination[] = [];

const selectedListeners = new Set<() => void>();
const recentListeners = new Set<() => void>();

function notify(listeners: Set<() => void>) {
  for (const listener of listeners) {
    listener();
  }
}

function subscribeSelected(listener: () => void) {
  selectedListeners.add(listener);
  return () => {
    selectedListeners.delete(listener);
  };
}

function subscribeRecent(listener: () => void) {
  recentListeners.add(listener);
  return () => {
    recentListeners.delete(listener);
  };
}

function getSelectedSnapshot() {
  return selectedDestination;
}

function getRecentSnapshot() {
  return recentDestinations;
}

/**
 * Selects a live destination across the app and adds it to session history
 * without duplicates (capped at 5 entries, most recent first).
 */
export function setSelectedDestination(destination: Destination): void {
  selectedDestination = destination;
  recentDestinations = [
    destination,
    ...recentDestinations.filter((item) => item.id !== destination.id),
  ].slice(0, MAX_RECENT_DESTINATIONS);

  notify(selectedListeners);
  notify(recentListeners);
}

export function clearSelectedDestination(): void {
  if (selectedDestination === null) return;
  selectedDestination = null;
  notify(selectedListeners);
}

export function clearRecentDestinations(): void {
  if (recentDestinations.length === 0) return;
  recentDestinations = [];
  notify(recentListeners);
}

export function useSelectedDestination(): Destination | null {
  return useSyncExternalStore(
    subscribeSelected,
    getSelectedSnapshot,
    getSelectedSnapshot
  );
}

export function useRecentDestinations(): readonly Destination[] {
  return useSyncExternalStore(
    subscribeRecent,
    getRecentSnapshot,
    getRecentSnapshot
  );
}

export function formatDestinationLocation(destination: Destination): string {
  const parts = [destination.region, destination.country].filter(
    (value): value is string => Boolean(value && value.trim())
  );
  return Array.from(new Set(parts)).join(", ");
}
