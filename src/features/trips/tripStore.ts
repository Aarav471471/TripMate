import { useCallback, useEffect, useSyncExternalStore } from "react";
import { InMemoryTripRepository } from "./inMemoryTripRepository";
import type { CreateTripInput, TripRepository } from "./tripRepository";
import type { TripFormData, TripWithStatus } from "@/types/trip";
import { computeTripStatus, computeDuration, formatDateDisplay } from "./tripUtils";

type StoreSnapshot = {
  trips: TripWithStatus[];
  loading: boolean;
  error: string | null;
};

let activeRepository: TripRepository = new InMemoryTripRepository();
let snapshot: StoreSnapshot = {
  trips: [],
  loading: false,
  error: null,
};
let initialized = false;
const listeners = new Set<() => void>();

function emit(next: Partial<StoreSnapshot>) {
  snapshot = { ...snapshot, ...next };
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): StoreSnapshot {
  return snapshot;
}

function toCreateInput(formData: TripFormData): CreateTripInput {
  return {
    title: formData.title.trim(),
    destination: { ...formData.destination! },
    startDate: formData.startDate,
    endDate: formData.endDate,
    budget: Number(formData.budget.trim()),
    currency: formData.currency,
    travellers: Number(formData.travellers.trim()),
    notes: formData.notes.trim() || undefined,
  };
}

function enrichTrip(trip: TripWithStatus): TripWithStatus {
  return {
    ...trip,
    status: computeTripStatus(trip.startDate, trip.endDate),
    duration: computeDuration(trip.startDate, trip.endDate),
    datesDisplay: formatDateDisplay(trip.startDate, trip.endDate),
  };
}

/**
 * Allows swapping in a Supabase-backed TripRepository without rewriting
 * any UI component or form.
 */
export function setTripRepository(repository: TripRepository) {
  activeRepository = repository;
  initialized = false;
}

async function loadTrips() {
  emit({ loading: true, error: null });
  try {
    const data = await activeRepository.getTrips();
    emit({ trips: data.map(enrichTrip), loading: false });
  } catch (e) {
    emit({
      loading: false,
      error: e instanceof Error ? e.message : "Failed to load trips",
    });
  }
}

async function createTrip(data: TripFormData): Promise<TripWithStatus> {
  emit({ error: null });
  try {
    const created = enrichTrip(await activeRepository.createTrip(toCreateInput(data)));
    emit({ trips: [created, ...snapshot.trips] });
    return created;
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Failed to create trip";
    emit({ error: msg });
    throw new Error(msg);
  }
}

async function updateTrip(id: string, data: TripFormData): Promise<TripWithStatus> {
  emit({ error: null });
  try {
    const updated = enrichTrip(
      await activeRepository.updateTrip(id, toCreateInput(data))
    );
    emit({
      trips: snapshot.trips.map((t) => (t.id === id ? updated : t)),
    });
    return updated;
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Failed to update trip";
    emit({ error: msg });
    throw new Error(msg);
  }
}

async function deleteTrip(id: string): Promise<void> {
  emit({ error: null });
  try {
    await activeRepository.deleteTrip(id);
    emit({
      trips: snapshot.trips.filter((t) => t.id !== id),
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Failed to delete trip";
    emit({ error: msg });
    throw new Error(msg);
  }
}

export function useTripStore() {
  const state = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  useEffect(() => {
    if (!initialized) {
      initialized = true;
      void loadTrips();
    }
  }, []);

  const refresh = useCallback(async () => {
    await loadTrips();
  }, []);

  return {
    trips: state.trips,
    loading: state.loading,
    error: state.error,
    createTrip,
    updateTrip,
    deleteTrip,
    refresh,
  };
}
