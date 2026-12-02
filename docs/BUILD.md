# Frent Prototype — Build Instructions

## 1. What the system is
Frent: Your Sabah Friend is a web app where **tourists book local "buddies"** (guides) for experiences in Sabah. It was generated with Lovable (AI-assisted) and later exported to GitHub.

Three user roles:
| Role | What they do | Main screens |
|---|---|---|
| Tourist | Browse experiences, book a buddy, pay, chat, review, report | `/`, `/booking`, `/payment`, `/my-booking`, `/tourist-messages`, `/review`, `/my-reports` |
| Buddy | Set up a profile, services, schedule; accept bookings; chat | `/buddy-dashboard`, `/buddy-profile`, `/buddy-bookings`, `/buddy-schedule`, `/buddy-messages` |
| Admin | Verify buddies, manage users, bookings, reports, chat flags, content; view activity logs | `/admin/*` (separate login at `/admin/login`) |

## 2. Stack
- Frontend: React 18 + TypeScript + Vite, Tailwind CSS, shadcn/ui, React Router, TanStack Query
- Backend: Supabase (PostgreSQL, Auth, Storage, Edge Functions). There is no separate backend server — the frontend calls Supabase directly.
- Tests: `bun test` (2 files in `tests/`); lint: `npm run lint`

## 3. How to run it
1. Create a free Supabase project (supabase.com, region Singapore).
2. SQL Editor → run `frent-schema-part1.sql`, then **as a separate query** run `frent-schema-part2.sql` (both are in `docs/`). (Part 1 ends by adding the `admin` role value; Postgres needs that saved before part 2 can use it.)
3. Copy `.env.example` to `.env` and fill in from Supabase → Project Settings → API:
   ```
   VITE_SUPABASE_URL=
   VITE_SUPABASE_PUBLISHABLE_KEY=
   VITE_SUPABASE_PROJECT_ID=
   ```
4. `npm install` then `npm run dev`.
5. Create test accounts by signing up in the app (new users start as tourists; a user becomes a buddy through the app's buddy setup).
6. Make one account an admin — in the SQL Editor:
   ```sql
   insert into public.user_roles (user_id, role)
   select id, 'admin' from auth.users where email = 'admin@test.com';
   ```
   Then log in at `/admin/login`.

Use fake test accounts only. Do not copy data from the original Lovable project.

## 4. Repository rules (until the CCB says otherwise)
- Default branch `main` = legacy baseline, tagged `v1.0`.
- No direct commits to `main` after the tag; all changes go through branches + pull requests.
- The repo is no longer synced with Lovable — do not reconnect it.
