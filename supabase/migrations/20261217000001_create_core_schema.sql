-- Migration 001: Core TripMate database schema, constraints, indexes, and triggers

-- Automatically keep updated_at in sync on row updates.
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- Table 1: profiles
-- 1-to-1 with auth.users; deleting an auth user cascades to their profile and owned data.
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  avatar_url TEXT,
  bio TEXT,
  home_city TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_profiles_set_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Automatically create a profile row whenever a new auth.users account is created.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, avatar_url)
  VALUES (
    NEW.id,
    NEW.raw_user_meta_data ->> 'full_name',
    NEW.raw_user_meta_data ->> 'avatar_url'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Table 2: trips
-- Trip status (upcoming / ongoing / completed) is computed from start_date and end_date at read time.
CREATE TABLE public.trips (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(btrim(title)) > 0),
  destination_id BIGINT NOT NULL,
  destination_name TEXT NOT NULL CHECK (char_length(btrim(destination_name)) > 0),
  destination_region TEXT,
  destination_country TEXT,
  latitude DOUBLE PRECISION NOT NULL CHECK (latitude >= -90 AND latitude <= 90),
  longitude DOUBLE PRECISION NOT NULL CHECK (longitude >= -180 AND longitude <= 180),
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  budget NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (budget >= 0),
  currency TEXT NOT NULL DEFAULT 'USD' CHECK (char_length(btrim(currency)) > 0),
  travellers INTEGER NOT NULL DEFAULT 1 CHECK (travellers >= 1),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT trips_dates_valid CHECK (end_date >= start_date)
);

CREATE INDEX idx_trips_user_id ON public.trips (user_id);
CREATE INDEX idx_trips_user_start_date ON public.trips (user_id, start_date DESC);

CREATE TRIGGER trg_trips_set_updated_at
  BEFORE UPDATE ON public.trips
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Table 3: saved_places
-- Text place_id supports both existing mock IDs and future OpenStreetMap IDs.
CREATE TABLE public.saved_places (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  place_id TEXT NOT NULL CHECK (char_length(btrim(place_id)) > 0),
  name TEXT NOT NULL CHECK (char_length(btrim(name)) > 0),
  category TEXT NOT NULL CHECK (char_length(btrim(category)) > 0),
  location TEXT,
  latitude DOUBLE PRECISION CHECK (latitude IS NULL OR (latitude >= -90 AND latitude <= 90)),
  longitude DOUBLE PRECISION CHECK (longitude IS NULL OR (longitude >= -180 AND longitude <= 180)),
  image_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT saved_places_user_place_unique UNIQUE (user_id, place_id)
);

CREATE INDEX idx_saved_places_user_id ON public.saved_places (user_id);

-- Table 4: itinerary_items
CREATE TABLE public.itinerary_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id UUID NOT NULL REFERENCES public.trips(id) ON DELETE CASCADE,
  place_id TEXT,
  title TEXT NOT NULL CHECK (char_length(btrim(title)) > 0),
  activity_date DATE NOT NULL,
  start_time TIME,
  end_time TIME,
  notes TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT itinerary_items_times_valid CHECK (
    start_time IS NULL OR end_time IS NULL OR end_time >= start_time
  )
);

CREATE INDEX idx_itinerary_items_trip_id ON public.itinerary_items (trip_id);
CREATE INDEX idx_itinerary_items_trip_date_order
  ON public.itinerary_items (trip_id, activity_date, sort_order);

CREATE TRIGGER trg_itinerary_items_set_updated_at
  BEFORE UPDATE ON public.itinerary_items
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Table 5: expenses
-- Uses the parent trip's currency for the initial implementation.
CREATE TABLE public.expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id UUID NOT NULL REFERENCES public.trips(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(btrim(title)) > 0),
  amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  category TEXT NOT NULL CHECK (char_length(btrim(category)) > 0),
  expense_date DATE NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_expenses_trip_id ON public.expenses (trip_id);
CREATE INDEX idx_expenses_trip_date ON public.expenses (trip_id, expense_date DESC);

CREATE TRIGGER trg_expenses_set_updated_at
  BEFORE UPDATE ON public.expenses
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();
