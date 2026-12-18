import type { Destination } from "@/types/destination";

export type { Destination };

export type Trip = {
  id: string;
  title: string;
  destination: Destination;
  startDate: string;
  endDate: string;
  budget: number;
  currency: string;
  travellers: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
};

export type TripFormData = {
  title: string;
  destination: Destination | null;
  startDate: string;
  endDate: string;
  budget: string;
  currency: string;
  travellers: string;
  notes: string;
};

export type TripFormErrors = Partial<Record<keyof TripFormData, string>>;

export type TripStatus = "Upcoming" | "Ongoing" | "Completed";

export type TripWithStatus = Trip & {
  status: TripStatus;
  duration: string;
  datesDisplay: string;
};
