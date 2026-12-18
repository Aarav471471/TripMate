import type { Trip, TripWithStatus } from "@/types/trip";

export type CreateTripInput = Omit<Trip, "id" | "createdAt" | "updatedAt">;
export type UpdateTripInput = Partial<CreateTripInput>;

/**
 * Persistence contract for Trip management.
 *
 * Designed for drop-in Supabase integration in a follow-up issue:
 * A future `SupabaseTripRepository` implements this interface using
 * `supabase.from("trips")` and maps `Trip` camelCase fields to/from
 * snake_case columns:
 *   - `startDate`  <-> `start_date`
 *   - `endDate`    <-> `end_date`
 *   - `createdAt`  <-> `created_at`
 *   - `updatedAt`  <-> `updated_at`
 *   - `destination` stored as jsonb (including `latitude` & `longitude`)
 *
 * UI forms, cards, and `tripStore` depend only on this interface, so
 * swapping `InMemoryTripRepository` -> `SupabaseTripRepository` requires
 * zero UI changes.
 */
export interface TripRepository {
  getTrips(): Promise<TripWithStatus[]>;
  getTripById(id: string): Promise<TripWithStatus | null>;
  createTrip(input: CreateTripInput): Promise<TripWithStatus>;
  updateTrip(id: string, updates: UpdateTripInput): Promise<TripWithStatus>;
  deleteTrip(id: string): Promise<void>;
}
