-- Migration 002: Enable Row Level Security (RLS) and ownership policies on all user-owned tables
-- No policies are granted to `anon`, so unauthenticated users have zero access to private records.

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trips ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_places ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.itinerary_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;

-- ---------------------------------------------------------------------------
-- 1. profiles: users can read, insert, and update only their own profile
-- ---------------------------------------------------------------------------
CREATE POLICY "profiles_select_own"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "profiles_insert_own"
  ON public.profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY "profiles_update_own"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- ---------------------------------------------------------------------------
-- 2. trips: full CRUD restricted to owner; WITH CHECK blocks ownership transfer
-- ---------------------------------------------------------------------------
CREATE POLICY "trips_select_own"
  ON public.trips
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "trips_insert_own"
  ON public.trips
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "trips_update_own"
  ON public.trips
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "trips_delete_own"
  ON public.trips
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- 3. saved_places: full CRUD restricted to owner
-- ---------------------------------------------------------------------------
CREATE POLICY "saved_places_select_own"
  ON public.saved_places
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "saved_places_insert_own"
  ON public.saved_places
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "saved_places_update_own"
  ON public.saved_places
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "saved_places_delete_own"
  ON public.saved_places
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- 4. itinerary_items: access requires ownership of the parent trip
-- ---------------------------------------------------------------------------
CREATE POLICY "itinerary_items_select_own_trip"
  ON public.itinerary_items
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.trips t
      WHERE t.id = itinerary_items.trip_id
        AND t.user_id = auth.uid()
    )
  );

CREATE POLICY "itinerary_items_insert_own_trip"
  ON public.itinerary_items
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.trips t
      WHERE t.id = itinerary_items.trip_id
        AND t.user_id = auth.uid()
    )
  );

CREATE POLICY "itinerary_items_update_own_trip"
  ON public.itinerary_items
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.trips t
      WHERE t.id = itinerary_items.trip_id
        AND t.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.trips t
      WHERE t.id = itinerary_items.trip_id
        AND t.user_id = auth.uid()
    )
  );

CREATE POLICY "itinerary_items_delete_own_trip"
  ON public.itinerary_items
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.trips t
      WHERE t.id = itinerary_items.trip_id
        AND t.user_id = auth.uid()
    )
  );

-- ---------------------------------------------------------------------------
-- 5. expenses: access requires ownership of the parent trip
-- ---------------------------------------------------------------------------
CREATE POLICY "expenses_select_own_trip"
  ON public.expenses
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.trips t
      WHERE t.id = expenses.trip_id
        AND t.user_id = auth.uid()
    )
  );

CREATE POLICY "expenses_insert_own_trip"
  ON public.expenses
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.trips t
      WHERE t.id = expenses.trip_id
        AND t.user_id = auth.uid()
    )
  );

CREATE POLICY "expenses_update_own_trip"
  ON public.expenses
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.trips t
      WHERE t.id = expenses.trip_id
        AND t.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.trips t
      WHERE t.id = expenses.trip_id
        AND t.user_id = auth.uid()
    )
  );

CREATE POLICY "expenses_delete_own_trip"
  ON public.expenses
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.trips t
      WHERE t.id = expenses.trip_id
        AND t.user_id = auth.uid()
    )
  );
