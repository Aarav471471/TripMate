import type { Trip, TripWithStatus } from "@/types/trip";
import type {
  CreateTripInput,
  TripRepository,
  UpdateTripInput,
} from "./tripRepository";
import {
  computeTripStatus,
  computeDuration,
  formatDateDisplay,
} from "./tripUtils";

const generateId = () =>
  `trip-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const cloneTrip = (trip: Trip): Trip => ({
  ...trip,
  destination: { ...trip.destination },
});

const toTripWithStatus = (trip: Trip): TripWithStatus => {
  const cloned = cloneTrip(trip);
  return {
    ...cloned,
    status: computeTripStatus(cloned.startDate, cloned.endDate),
    duration: computeDuration(cloned.startDate, cloned.endDate),
    datesDisplay: formatDateDisplay(cloned.startDate, cloned.endDate),
  };
};

export class InMemoryTripRepository implements TripRepository {
  private trips = new Map<string, Trip>();

  constructor(initialTrips: Trip[] = []) {
    initialTrips.forEach((t) => this.trips.set(t.id, cloneTrip(t)));
  }

  async getTrips(): Promise<TripWithStatus[]> {
    return Array.from(this.trips.values())
      .map(toTripWithStatus)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async getTripById(id: string): Promise<TripWithStatus | null> {
    const trip = this.trips.get(id);
    return trip ? toTripWithStatus(trip) : null;
  }

  async createTrip(input: CreateTripInput): Promise<TripWithStatus> {
    const now = new Date().toISOString();
    const trip: Trip = cloneTrip({
      ...input,
      id: generateId(),
      createdAt: now,
      updatedAt: now,
    });
    this.trips.set(trip.id, trip);
    return toTripWithStatus(trip);
  }

  async updateTrip(
    id: string,
    updates: UpdateTripInput
  ): Promise<TripWithStatus> {
    const existing = this.trips.get(id);
    if (!existing) throw new Error("Trip not found");

    const updated: Trip = cloneTrip({
      ...existing,
      ...updates,
      destination: updates.destination
        ? { ...updates.destination }
        : { ...existing.destination },
      id: existing.id,
      createdAt: existing.createdAt,
      updatedAt: new Date().toISOString(),
    });
    this.trips.set(id, updated);
    return toTripWithStatus(updated);
  }

  async deleteTrip(id: string): Promise<void> {
    if (!this.trips.has(id)) throw new Error("Trip not found");
    this.trips.delete(id);
  }
}
