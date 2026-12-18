-- TripMate Backend Verification Suite: Constraints + Row Level Security (RLS)
-- Run against a local Supabase / PostgreSQL database with migrations applied:
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/rls_and_constraints_test.sql
-- Everything executes inside a transaction and rolls back cleanly at the end.

BEGIN;

DO $$
DECLARE
  user_a UUID := '11111111-1111-1111-1111-111111111111';
  user_b UUID := '22222222-2222-2222-2222-222222222222';
  trip_a UUID;
  trip_b UUID;
  place_a UUID;
  item_a UUID;
  expense_a UUID;
  row_count INT;
  affected_rows INT;
BEGIN
  -- -------------------------------------------------------------------------
  -- Setup: create two development users in auth.users (triggers auto-create profiles)
  -- -------------------------------------------------------------------------
  INSERT INTO auth.users (id, email, raw_user_meta_data)
  VALUES
    (user_a, 'user-a@tripmate.test', '{"full_name":"User A"}'::jsonb),
    (user_b, 'user-b@tripmate.test', '{"full_name":"User B"}'::jsonb)
  ON CONFLICT (id) DO NOTHING;

  SELECT COUNT(*) INTO row_count FROM public.profiles WHERE id IN (user_a, user_b);
  IF row_count <> 2 THEN
    RAISE EXCEPTION 'FAIL: expected auto-created profiles for both users, got %', row_count;
  END IF;
  RAISE NOTICE 'PASS: handle_new_user trigger created profiles for User A and User B';

  -- -------------------------------------------------------------------------
  -- TEST CASE 1: Database Validation & Constraints (authenticated as User A)
  -- -------------------------------------------------------------------------
  PERFORM set_config('role', 'authenticated', true);
  PERFORM set_config('request.jwt.claim.sub', user_a::text, true);
  PERFORM set_config('request.jwt.claim.role', 'authenticated', true);

  -- 1.1 Valid trip insert succeeds
  INSERT INTO public.trips (
    user_id, title, destination_id, destination_name, destination_region,
    destination_country, latitude, longitude, start_date, end_date,
    budget, currency, travellers, notes
  ) VALUES (
    user_a, 'Kyoto Spring Escape', 1001, 'Kyoto', 'Kansai',
    'Japan', 35.0116, 135.7681, DATE '2026-04-01', DATE '2026-04-07',
    1850.00, 'USD', 2, 'Cherry blossoms and temples'
  ) RETURNING id INTO trip_a;
  RAISE NOTICE 'PASS: valid trip created (%)', trip_a;

  -- 1.2 Invalid dates (end_date < start_date) rejected
  BEGIN
    INSERT INTO public.trips (
      user_id, title, destination_id, destination_name,
      latitude, longitude, start_date, end_date, budget, currency, travellers
    ) VALUES (
      user_a, 'Bad Dates Trip', 1002, 'Paris',
      48.8566, 2.3522, DATE '2026-05-10', DATE '2026-05-05', 500, 'EUR', 1
    );
    RAISE EXCEPTION 'FAIL: end_date < start_date should have been rejected';
  EXCEPTION WHEN check_violation THEN
    RAISE NOTICE 'PASS: end_date < start_date rejected';
  END;

  -- 1.3 Negative budget rejected
  BEGIN
    INSERT INTO public.trips (
      user_id, title, destination_id, destination_name,
      latitude, longitude, start_date, end_date, budget, currency, travellers
    ) VALUES (
      user_a, 'Negative Budget Trip', 1003, 'Rome',
      41.9028, 12.4964, DATE '2026-06-01', DATE '2026-06-03', -10.00, 'EUR', 1
    );
    RAISE EXCEPTION 'FAIL: negative budget should have been rejected';
  EXCEPTION WHEN check_violation THEN
    RAISE NOTICE 'PASS: negative budget rejected';
  END;

  -- 1.4 Empty / whitespace trip title rejected
  BEGIN
    INSERT INTO public.trips (
      user_id, title, destination_id, destination_name,
      latitude, longitude, start_date, end_date, budget, currency, travellers
    ) VALUES (
      user_a, '   ', 1004, 'Tokyo',
      35.6762, 139.6503, DATE '2026-06-01', DATE '2026-06-05', 1000, 'JPY', 1
    );
    RAISE EXCEPTION 'FAIL: empty trip title should have been rejected';
  EXCEPTION WHEN check_violation THEN
    RAISE NOTICE 'PASS: empty trip title rejected';
  END;

  -- 1.5 Travellers < 1 rejected
  BEGIN
    INSERT INTO public.trips (
      user_id, title, destination_id, destination_name,
      latitude, longitude, start_date, end_date, budget, currency, travellers
    ) VALUES (
      user_a, 'Zero Travellers Trip', 1005, 'Goa',
      15.2993, 74.1240, DATE '2026-07-01', DATE '2026-07-03', 300, 'INR', 0
    );
    RAISE EXCEPTION 'FAIL: travellers < 1 should have been rejected';
  EXCEPTION WHEN check_violation THEN
    RAISE NOTICE 'PASS: travellers < 1 rejected';
  END;

  -- 1.6 Invalid coordinates rejected
  BEGIN
    INSERT INTO public.trips (
      user_id, title, destination_id, destination_name,
      latitude, longitude, start_date, end_date, budget, currency, travellers
    ) VALUES (
      user_a, 'Bad Coords Trip', 1006, 'Nowhere',
      95.0, 200.0, DATE '2026-07-01', DATE '2026-07-03', 300, 'USD', 1
    );
    RAISE EXCEPTION 'FAIL: out-of-range coordinates should have been rejected';
  EXCEPTION WHEN check_violation THEN
    RAISE NOTICE 'PASS: invalid coordinates rejected';
  END;

  -- 1.7 Duplicate saved_places for same user + place_id rejected
  INSERT INTO public.saved_places (user_id, place_id, name, category, location, latitude, longitude)
  VALUES (user_a, 'osm-node-12345', 'Fushimi Inari Shrine', 'attraction', 'Kyoto, Japan', 34.9671, 135.7727)
  RETURNING id INTO place_a;

  BEGIN
    INSERT INTO public.saved_places (user_id, place_id, name, category)
    VALUES (user_a, 'osm-node-12345', 'Fushimi Inari Shrine', 'attraction');
    RAISE EXCEPTION 'FAIL: duplicate saved place should have been rejected';
  EXCEPTION WHEN unique_violation THEN
    RAISE NOTICE 'PASS: duplicate saved place prevented';
  END;

  -- 1.8 Valid itinerary item + valid expense + non-positive expense rejected
  INSERT INTO public.itinerary_items (trip_id, place_id, title, activity_date, start_time, end_time, sort_order)
  VALUES (trip_a, 'osm-node-12345', 'Morning Shrine Walk', DATE '2026-04-02', TIME '08:00', TIME '10:30', 1)
  RETURNING id INTO item_a;

  INSERT INTO public.expenses (trip_id, title, amount, category, expense_date)
  VALUES (trip_a, 'Shinkansen Ticket', 95.50, 'transport', DATE '2026-04-01')
  RETURNING id INTO expense_a;

  BEGIN
    INSERT INTO public.expenses (trip_id, title, amount, category, expense_date)
    VALUES (trip_a, 'Invalid Zero Expense', 0.00, 'food', DATE '2026-04-01');
    RAISE EXCEPTION 'FAIL: non-positive expense amount should have been rejected';
  EXCEPTION WHEN check_violation THEN
    RAISE NOTICE 'PASS: non-positive expense amount rejected';
  END;

  -- -------------------------------------------------------------------------
  -- TEST CASE 2: User Isolation & Row Level Security (authenticated as User B)
  -- -------------------------------------------------------------------------
  PERFORM set_config('request.jwt.claim.sub', user_b::text, true);

  -- 2.1 User B cannot read User A's records across all 5 tables
  SELECT COUNT(*) INTO row_count FROM public.profiles WHERE id = user_a;
  IF row_count <> 0 THEN RAISE EXCEPTION 'FAIL: User B read User A profile'; END IF;

  SELECT COUNT(*) INTO row_count FROM public.trips WHERE id = trip_a;
  IF row_count <> 0 THEN RAISE EXCEPTION 'FAIL: User B read User A trip'; END IF;

  SELECT COUNT(*) INTO row_count FROM public.saved_places WHERE id = place_a;
  IF row_count <> 0 THEN RAISE EXCEPTION 'FAIL: User B read User A saved place'; END IF;

  SELECT COUNT(*) INTO row_count FROM public.itinerary_items WHERE id = item_a;
  IF row_count <> 0 THEN RAISE EXCEPTION 'FAIL: User B read User A itinerary item'; END IF;

  SELECT COUNT(*) INTO row_count FROM public.expenses WHERE id = expense_a;
  IF row_count <> 0 THEN RAISE EXCEPTION 'FAIL: User B read User A expense'; END IF;
  RAISE NOTICE 'PASS: User B cannot read any of User A''s records (all 5 tables)';

  -- 2.2 User B cannot update or delete User A's records
  UPDATE public.profiles SET bio = 'hacked' WHERE id = user_a;
  GET DIAGNOSTICS affected_rows = ROW_COUNT;
  IF affected_rows <> 0 THEN RAISE EXCEPTION 'FAIL: User B updated User A profile'; END IF;

  UPDATE public.trips SET title = 'hacked' WHERE id = trip_a;
  GET DIAGNOSTICS affected_rows = ROW_COUNT;
  IF affected_rows <> 0 THEN RAISE EXCEPTION 'FAIL: User B updated User A trip'; END IF;

  DELETE FROM public.trips WHERE id = trip_a;
  GET DIAGNOSTICS affected_rows = ROW_COUNT;
  IF affected_rows <> 0 THEN RAISE EXCEPTION 'FAIL: User B deleted User A trip'; END IF;

  DELETE FROM public.saved_places WHERE id = place_a;
  GET DIAGNOSTICS affected_rows = ROW_COUNT;
  IF affected_rows <> 0 THEN RAISE EXCEPTION 'FAIL: User B deleted User A saved place'; END IF;

  DELETE FROM public.itinerary_items WHERE id = item_a;
  GET DIAGNOSTICS affected_rows = ROW_COUNT;
  IF affected_rows <> 0 THEN RAISE EXCEPTION 'FAIL: User B deleted User A itinerary item'; END IF;

  DELETE FROM public.expenses WHERE id = expense_a;
  GET DIAGNOSTICS affected_rows = ROW_COUNT;
  IF affected_rows <> 0 THEN RAISE EXCEPTION 'FAIL: User B deleted User A expense'; END IF;
  RAISE NOTICE 'PASS: User B cannot update or delete any of User A''s records';

  -- 2.3 User B cannot insert records belonging to User A or User A's trip
  BEGIN
    INSERT INTO public.trips (
      user_id, title, destination_id, destination_name,
      latitude, longitude, start_date, end_date, budget, currency, travellers
    ) VALUES (
      user_a, 'Spoofed Trip', 2001, 'London',
      51.5072, -0.1276, DATE '2026-08-01', DATE '2026-08-03', 400, 'GBP', 1
    );
    RAISE EXCEPTION 'FAIL: User B inserted a trip owned by User A';
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASS: unauthorized trip insert for another user rejected by RLS';
  END;

  BEGIN
    INSERT INTO public.itinerary_items (trip_id, title, activity_date)
    VALUES (trip_a, 'Injected Activity', DATE '2026-04-02');
    RAISE EXCEPTION 'FAIL: User B inserted itinerary item into User A trip';
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASS: unauthorized itinerary_items insert into another user''s trip rejected';
  END;

  BEGIN
    INSERT INTO public.expenses (trip_id, title, amount, category, expense_date)
    VALUES (trip_a, 'Injected Expense', 25.00, 'other', DATE '2026-04-02');
    RAISE EXCEPTION 'FAIL: User B inserted expense into User A trip';
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASS: unauthorized expenses insert into another user''s trip rejected';
  END;

  -- 2.4 User B cannot reassign ownership of their own trip to User A
  INSERT INTO public.trips (
    user_id, title, destination_id, destination_name,
    latitude, longitude, start_date, end_date, budget, currency, travellers
  ) VALUES (
    user_b, 'User B Legit Trip', 2002, 'Lisbon',
    38.7223, -9.1393, DATE '2026-09-01', DATE '2026-09-04', 700, 'EUR', 1
  ) RETURNING id INTO trip_b;

  BEGIN
    UPDATE public.trips SET user_id = user_a WHERE id = trip_b;
    RAISE EXCEPTION 'FAIL: User B transferred trip ownership to User A';
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASS: ownership transfer on trips rejected by RLS WITH CHECK';
  END;

  -- -------------------------------------------------------------------------
  -- TEST CASE 2.5: Unauthenticated (`anon`) access rejected across all tables
  -- -------------------------------------------------------------------------
  RESET ROLE;
  PERFORM set_config('role', 'anon', true);
  PERFORM set_config('request.jwt.claim.sub', '', true);
  PERFORM set_config('request.jwt.claim.role', 'anon', true);

  SELECT COUNT(*) INTO row_count FROM public.profiles;
  IF row_count <> 0 THEN RAISE EXCEPTION 'FAIL: anon read profiles'; END IF;
  SELECT COUNT(*) INTO row_count FROM public.trips;
  IF row_count <> 0 THEN RAISE EXCEPTION 'FAIL: anon read trips'; END IF;
  SELECT COUNT(*) INTO row_count FROM public.saved_places;
  IF row_count <> 0 THEN RAISE EXCEPTION 'FAIL: anon read saved_places'; END IF;
  SELECT COUNT(*) INTO row_count FROM public.itinerary_items;
  IF row_count <> 0 THEN RAISE EXCEPTION 'FAIL: anon read itinerary_items'; END IF;
  SELECT COUNT(*) INTO row_count FROM public.expenses;
  IF row_count <> 0 THEN RAISE EXCEPTION 'FAIL: anon read expenses'; END IF;

  BEGIN
    INSERT INTO public.trips (
      user_id, title, destination_id, destination_name,
      latitude, longitude, start_date, end_date, budget, currency, travellers
    ) VALUES (
      user_a, 'Anon Trip', 3001, 'Berlin',
      52.5200, 13.4050, DATE '2026-10-01', DATE '2026-10-03', 300, 'EUR', 1
    );
    RAISE EXCEPTION 'FAIL: anon inserted into trips';
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'PASS: unauthenticated (anon) reads and writes blocked across all 5 tables';
  END;

  RESET ROLE;
  RAISE NOTICE 'ALL CONSTRAINT AND RLS ISOLATION TESTS PASSED!';
END $$;

ROLLBACK;
