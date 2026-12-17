# TripMate Supabase Backend Setup

This document explains how to configure, migrate, type-check, and test the TripMate Supabase (PostgreSQL + Auth + RLS) backend foundation locally or against a personal development project.

## 1. Prerequisites

- Node.js 18+ and npm
- Expo CLI (`npx expo`)
- Either:
  - **Local Supabase CLI** (`npx supabase`) + Docker Desktop, **or**
  - A personal free-tier development project on Supabase

> Never use production credentials or commit `.env` files, service-role keys, or database passwords.

## 2. Dependency Installation

Application dependencies are installed using Expo's SDK-compatible installer:

```bash
npx expo install @supabase/supabase-js @react-native-async-storage/async-storage
```

- `@supabase/supabase-js` provides the typed client and Auth session handling.
- `@react-native-async-storage/async-storage` persists auth sessions on iOS and Android (web uses `window.localStorage` safely guarded for SSR).

## 3. Environment Configuration

Copy `.env.example` to `.env` (which is ignored by Git):

```bash
cp .env.example .env
```

Fill in your development project's **public** credentials:

```env
EXPO_PUBLIC_SUPABASE_URL=your-project-url
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-or-anon-key
```

### Graceful Fallback Without Credentials

`src/lib/supabase.ts` exports:

- `isSupabaseConfigured` — `true` only when both `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are non-empty.
- `supabase` — a single shared `SupabaseClient<Database> | null` instance (`null` when unconfigured so existing screens continue working without crashing).
- `getSupabaseClient()` — returns the singleton client or throws a clear setup error when backend features are explicitly invoked without `.env` configured.

## 4. Database Migrations

All database objects live in version-controlled SQL migrations under `supabase/migrations/`:

1. `20261217000001_create_core_schema.sql` — creates all 5 tables, constraints, indexes, `updated_at` triggers, and the `on_auth_user_created` trigger that provisions `public.profiles`.
2. `20261217000002_enable_rls_and_policies.sql` — enables Row Level Security (RLS) on all 5 user-owned tables and defines strict `SELECT`, `INSERT`, `UPDATE`, and `DELETE` policies for `authenticated` users.

### Run Locally With Supabase CLI

```bash
npx supabase start
npx supabase db reset
```

### Push to a Personal Development Project

```bash
npx supabase login
npx supabase link --project-ref <your-dev-project-ref>
npx supabase db push
```

## 5. Database Schema & Design Decisions

| Table | Purpose | Key Constraints & Notes |
| --- | --- | --- |
| `profiles` | 1-to-1 user profile linked to `auth.users` | Auto-created by `on_auth_user_created` trigger; `updated_at` trigger. |
| `trips` | User-owned trips | No stored `status` column (derived from `start_date`/`end_date` at read time). Enforces non-empty `title`, `end_date >= start_date`, `budget >= 0`, `travellers >= 1`, and valid lat/lng bounds. |
| `saved_places` | Bookmarked places per user | Text `place_id` supports both mock IDs and OpenStreetMap IDs. `UNIQUE (user_id, place_id)` prevents duplicates. Validates lat/lng when provided. |
| `itinerary_items` | Day-by-day activities for a trip | Ordered by `(trip_id, activity_date, sort_order)`. Enforces `end_time >= start_time` when both times are provided. |
| `expenses` | Trip expenses | Uses parent trip's currency for v1. Enforces strictly positive `amount > 0`. |

### Referential Integrity & Deletion Behaviour

- Deleting a user from `auth.users` cascades (`ON DELETE CASCADE`) to `profiles`, which cascades to `trips` and `saved_places`.
- Deleting a row from `trips` cascades (`ON DELETE CASCADE`) to its `itinerary_items` and `expenses`, preventing orphaned child records.

## 6. Entity Relationship Diagram

```mermaid
erDiagram
  auth_users ||--|| profiles : "id (1:1, cascade)"
  profiles ||--o{ trips : "user_id (1:N, cascade)"
  profiles ||--o{ saved_places : "user_id (1:N, cascade)"
  trips ||--o{ itinerary_items : "trip_id (1:N, cascade)"
  trips ||--o{ expenses : "trip_id (1:N, cascade)"

  profiles {
    uuid id PK
    text full_name
    text avatar_url
    text bio
    text home_city
    timestamptz created_at
    timestamptz updated_at
  }

  trips {
    uuid id PK
    uuid user_id FK
    text title
    bigint destination_id
    text destination_name
    text destination_region
    text destination_country
    double latitude
    double longitude
    date start_date
    date end_date
    numeric budget
    text currency
    int travellers
    text notes
    timestamptz created_at
    timestamptz updated_at
  }

  saved_places {
    uuid id PK
    uuid user_id FK
    text place_id
    text name
    text category
    text location
    double latitude
    double longitude
    text image_url
    timestamptz created_at
  }

  itinerary_items {
    uuid id PK
    uuid trip_id FK
    text place_id
    text title
    date activity_date
    time start_time
    time end_time
    text notes
    int sort_order
    timestamptz created_at
    timestamptz updated_at
  }

  expenses {
    uuid id PK
    uuid trip_id FK
    text title
    numeric amount
    text category
    date expense_date
    text notes
    timestamptz created_at
    timestamptz updated_at
  }
```

## 7. Row Level Security (RLS) Policies

RLS is enabled on `profiles`, `trips`, `saved_places`, `itinerary_items`, and `expenses`:

- **Unauthenticated (`anon`) access:** No policies are granted to `anon`, so unauthenticated requests cannot read or write any private records.
- **`profiles`:** `authenticated` users can `SELECT`, `INSERT`, and `UPDATE` only where `auth.uid() = id` (both `USING` and `WITH CHECK`).
- **`trips` & `saved_places`:** `authenticated` users have full CRUD only where `auth.uid() = user_id`. `UPDATE` policies include `WITH CHECK (auth.uid() = user_id)` so a user cannot reassign `user_id` to another user.
- **`itinerary_items` & `expenses`:** Every `SELECT`, `INSERT`, `UPDATE`, and `DELETE` policy checks parent trip ownership via `EXISTS (SELECT 1 FROM public.trips t WHERE t.id = trip_id AND t.user_id = auth.uid())`, preventing both unauthorized access and reparenting rows onto another user's trip.

## 8. Database Type Generation

`src/types/database.ts` keeps generated database types separate from frontend domain models (`src/types/destination.ts`). To regenerate after future migrations:

```bash
npx supabase gen types typescript --local > src/types/database.ts
```

Or from a linked development project:

```bash
npx supabase gen types typescript --linked > src/types/database.ts
```

## 9. Local Testing Instructions

### Database Validation & RLS Isolation Tests

Run the self-contained SQL verification suite against your migrated local database (executes inside a transaction and rolls back cleanly):

```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/rls_and_constraints_test.sql
```

This verifies:
- Valid trip creation, invalid date rejection, negative budget rejection, empty title rejection, invalid traveller count, invalid coordinates, non-positive expense amount rejection, and duplicate saved place rejection.
- Full User A / User B isolation across all 5 tables (reads, updates, deletes, cross-user inserts, and ownership transfer attempts).
- Unauthenticated (`anon`) access rejection across all 5 tables.

### TypeScript & Expo Compatibility Checks

```bash
npx tsc --noEmit
npx expo start
```

Verify existing screens load cleanly even without `.env` credentials configured.

## 10. Troubleshooting

- **Missing `.env` variables:** Existing screens stay functional because `supabase` resolves to `null`. Calling `getSupabaseClient()` throws a clear message listing the missing `EXPO_PUBLIC_*` variables.
- **RLS `new row violates row-level security policy`:** Confirm the client is authenticated and that `user_id` matches `auth.uid()` (or `trip_id` belongs to the authenticated user).
- **Duplicate `saved_places` error (`23505`):** Expected when saving the same `(user_id, place_id)` twice; use upsert or check saved state before inserting.
- **Docker / Supabase CLI port conflicts:** Stop other local Postgres instances on port `54322` or adjust ports in `supabase/config.toml`.
