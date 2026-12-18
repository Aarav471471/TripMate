import type { TripFormData, TripFormErrors } from "@/types/trip";
import { getLocalTodayISO, isValidISODate, validateDateRange } from "./tripUtils";

export const SUPPORTED_CURRENCIES = ["INR", "USD", "EUR", "GBP"] as const;

export function validateTripForm(data: TripFormData): TripFormErrors {
  const errors: TripFormErrors = {};

  if (!data.title.trim()) {
    errors.title = "Trip name is required";
  }

  if (!data.destination) {
    errors.destination = "Select a destination";
  }

  if (!data.startDate) {
    errors.startDate = "Start date is required";
  } else if (!isValidISODate(data.startDate)) {
    errors.startDate = "Invalid start date";
  }

  if (!data.endDate) {
    errors.endDate = "End date is required";
  } else if (!isValidISODate(data.endDate)) {
    errors.endDate = "Invalid end date";
  } else if (!validateDateRange(data.startDate, data.endDate)) {
    errors.endDate = "End date must be on or after start date";
  }

  const trimmedBudget = data.budget.trim();
  const budget = Number(trimmedBudget);
  if (!trimmedBudget) {
    errors.budget = "Budget is required";
  } else if (!Number.isFinite(budget)) {
    errors.budget = "Enter a valid budget amount";
  } else if (budget < 0) {
    errors.budget = "Budget cannot be negative";
  }

  const trimmedTravellers = data.travellers.trim();
  const travellers = Number(trimmedTravellers);
  if (!trimmedTravellers) {
    errors.travellers = "Traveller count is required";
  } else if (!Number.isFinite(travellers) || !Number.isInteger(travellers) || travellers < 1) {
    errors.travellers = "Minimum 1 traveller";
  }

  if (
    data.currency &&
    !(SUPPORTED_CURRENCIES as readonly string[]).includes(data.currency)
  ) {
    errors.currency = "Invalid currency";
  }

  return errors;
}

export function hasErrors(errors: TripFormErrors): boolean {
  return Object.values(errors).some((v) => v !== undefined);
}

export function getDefaultFormData(): TripFormData {
  const todayIso = getLocalTodayISO();
  const [y, m, d] = todayIso.split("-").map(Number);
  const tomorrow = new Date(Date.UTC(y, m - 1, d + 1));
  const tomorrowIso = `${tomorrow.getUTCFullYear()}-${String(
    tomorrow.getUTCMonth() + 1
  ).padStart(2, "0")}-${String(tomorrow.getUTCDate()).padStart(2, "0")}`;

  return {
    title: "",
    destination: null,
    startDate: todayIso,
    endDate: tomorrowIso,
    budget: "",
    currency: "INR",
    travellers: "1",
    notes: "",
  };
}
