# GymTrack — Tasks & Subtasks

Broken down from `MILESTONES.md`. Each milestone is split into logical tasks, and each task into atomic subtasks.

---

## M0: Project Scaffolding

### M0-T1: Initialize Next.js Project

- [x] Run `npx create-next-app@14` with App Router + TypeScript
- [x] Configure `tsconfig.json` with `strict: true`, path aliases (`@/`)
- [x] Configure `next.config.js` with `output: 'standalone'`
- [x] Verify `npm run dev` starts without errors

### M0-T2: Configure Tailwind CSS

- [x] Install Tailwind CSS, PostCSS, Autoprefixer
- [x] Create/update `tailwind.config.ts` with content paths
- [x] Add Tailwind directives to `app/globals.css`
- [x] Verify Tailwind classes render correctly

### M0-T3: Configure Linting & Formatting

- [x] Install ESLint with Airbnb config + TypeScript parser
- [x] Install Prettier + `eslint-config-prettier`
- [x] Create `.eslintrc.json` with Airbnb rules
- [x] Create `.prettierrc`
- [x] Install Husky + lint-staged
- [x] Configure pre-commit hook to run lint + format
- [x] Add `npm run lint` and `npm run format` scripts
- [x] Verify `npm run lint` passes clean

### M0-T4: Install All Dependencies

- [x] Install production deps: `@supabase/supabase-js`, `@supabase/ssr`, `zod`, etc.
- [x] Install dev deps: `jest`, `@testing-library/react`, `@testing-library/jest-dom`, `ts-node`, etc.
- [x] Verify no version conflicts or peer dependency warnings

### M0-T5: Create Folder Structure

- [x] Create `app/(auth)/` — auth pages group
- [x] Create `app/(protected)/` — protected pages group
- [x] Create `app/api/` — API routes
- [x] Create `components/ui/` — shared UI components
- [x] Create `components/layout/` — layout components (Navbar, Footer)
- [x] Create `components/features/` — feature-specific components
- [x] Create `hooks/` — custom React hooks
- [x] Create `lib/supabase/` — Supabase client utils
- [x] Create `lib/types/` — TypeScript interfaces
- [x] Create `lib/validators/` — Zod schemas
- [x] Create `lib/calculations/` — business logic (calories, etc.)
- [x] Create `scripts/` — seed scripts
- [x] Create `supabase/migrations/` — SQL migration files
- [x] Create `__tests__/` — test utilities and setup

### M0-T6: Supabase Client Setup

- [x] Create `lib/supabase/client.ts` — browser client (createBrowserClient)
- [x] Create `lib/supabase/server.ts` — server client (createServerClient with cookies)
- [x] Create `lib/supabase/middleware.ts` — middleware client helper
- [x] Verify clients can connect with env vars

### M0-T7: TypeScript Database Types

- [x] Define `Profile` interface matching `profiles` table
- [x] Define `Exercise` interface matching `exercise_library` table
- [x] Define `Workout` interface matching `workouts` table
- [x] Define `WorkoutExercise` interface matching `workout_exercises` table
- [x] Define `Database` type for Supabase client generics
- [x] Export all types from `lib/types/database.ts`

### M0-T8: SQL Migrations

- [x] `001_profiles.sql` — create `profiles` table + RLS policies
- [x] `002_exercise_library.sql` — create `exercise_library` table + RLS policies
- [x] `003_workouts.sql` — create `workouts` table + RLS policies
- [x] `004_workout_exercises.sql` — create `workout_exercises` table + RLS policies
- [x] `005_functions.sql` — create any database functions (triggers, auto-timestamps)

### M0-T9: Environment & Config Files

- [x] Create `.env.local.example` with all required env var keys
- [x] Verify env vars load correctly in Next.js

### M0-T10: Docker Setup

- [x] Create `Dockerfile` — multi-stage build (deps → build → production)
- [x] Create `docker-compose.yml` — app service with env vars and port mapping
- [x] Create `.dockerignore` — exclude node_modules, .next, .env, .git
- [x] Verify `docker compose build` succeeds
- [x] Verify `docker compose up` starts the app

### M0-T11: CI/CD Pipelines

- [x] Create `.github/workflows/ci.yml` — on PR to `develop`: lint + type-check + test
- [x] Create `.github/workflows/deploy.yml` — on merge to `prod`: build Docker, SSH deploy to EC2
- [x] Verify CI workflow YAML is valid

### M0-T12: Health Check & Testing Setup

- [x] Create `app/api/health/route.ts` — returns `{ status: "ok" }`
- [x] Create `jest.config.ts` with Next.js + TypeScript support
- [x] Create `__tests__/setup.ts` with jest-dom setup
- [x] Write a smoke test for the health endpoint
- [x] Add `npm test` script to `package.json`
- [x] Verify `npm test` passes

### M0-T13: Final Verification

- [x] `npm run lint` passes clean
- [x] `npm run type-check` passes clean
- [x] `npm test` passes
- [x] `docker compose build` succeeds

---

## M1: Auth & Onboarding

### M1-T1: Zod Validators & Business Logic

- [ ] Create `lib/validators/profile.ts` — profile schema (height, weight, age, gender, goal, unit_preference)
- [ ] Write unit tests for profile validator (valid data, missing fields, invalid ranges)
- [ ] Create `lib/calculations/calories.ts` — MET × weight(kg) × duration(hrs)
- [ ] Create unit conversion helpers (lbs→kg, ft/in→cm)
- [ ] Write unit tests for calorie calculation and unit conversions

### M1-T2: Shared UI Components

- [ ] Create `components/ui/Button.tsx` — variants (primary, secondary, outline, danger), sizes, loading state
- [ ] Create `components/ui/Input.tsx` — label, error message, forwarded ref
- [ ] Create `components/ui/Select.tsx` — label, options, error message
- [ ] Create `components/ui/Toggle.tsx` — for view switches (metric/imperial, timeline/calendar)
- [ ] Create `components/ui/Card.tsx` — container with padding and border
- [ ] Create `components/ui/Modal.tsx` — overlay dialog with close button
- [ ] Write component tests for each UI component

### M1-T3: Layout Components

- [ ] Create `components/layout/Navbar.tsx` — logo, nav links, logout button (responsive)
- [ ] Create `components/layout/Footer.tsx` — simple footer
- [ ] Create `app/(protected)/layout.tsx` — wraps protected pages with Navbar + auth guard
- [ ] Write component test for Navbar (renders links, logout)

### M1-T4: Middleware

- [ ] Create `middleware.ts` at project root
- [ ] Implement session refresh logic (Supabase SSR token refresh)
- [ ] Implement auth guard — redirect unauthenticated users to `/login`
- [ ] Implement onboarding redirect — redirect users with `onboarded: false` to `/onboarding`
- [ ] Allow public routes: `/`, `/login`, `/register`, `/forgot-password`, `/reset-password`
- [ ] Write unit test for middleware route matching logic

### M1-T5: Auth Callback Route

- [ ] Create `app/(auth)/callback/route.ts`
- [ ] Handle code exchange for OAuth and magic links
- [ ] Redirect to `/onboarding` (new user) or `/dashboard` (existing user)

### M1-T6: Login Page

- [ ] Create `LoginForm` component — email + password fields, validation, error display
- [ ] Create `OAuthButton` component — "Sign in with Google" button
- [ ] Assemble `app/(auth)/login/page.tsx` — LoginForm + OAuthButton + register link + forgot password link
- [ ] Wire up Supabase `signInWithPassword` and `signInWithOAuth`
- [ ] Write component tests for LoginForm (renders, validates, submits)

### M1-T7: Register Page

- [ ] Create `RegisterForm` component — email + password + confirm password, validation
- [ ] Assemble `app/(auth)/register/page.tsx` — RegisterForm + login link
- [ ] Wire up Supabase `signUp`
- [ ] Handle post-registration redirect to `/onboarding`
- [ ] Write component tests for RegisterForm

### M1-T8: Password Reset Pages

- [ ] Create `ForgotPasswordForm` component — email field + submit
- [ ] Assemble `app/(auth)/forgot-password/page.tsx`
- [ ] Wire up Supabase `resetPasswordForEmail`
- [ ] Create `ResetPasswordForm` component — new password + confirm
- [ ] Assemble `app/(auth)/reset-password/page.tsx`
- [ ] Wire up Supabase `updateUser` with new password
- [ ] Write component tests for both forms

### M1-T9: Profile API Routes

- [ ] Create `app/api/profile/route.ts` — `GET` handler (fetch profile by auth user)
- [ ] Implement `PUT` handler (update profile, validate with Zod)
- [ ] Ensure RLS is respected (user can only access own profile)
- [ ] Write integration tests for GET and PUT profile endpoints

### M1-T10: Onboarding Page

- [ ] Create `OnboardingForm` component — all profile fields + unit toggle (metric/imperial)
- [ ] Handle unit conversion on form (display in selected unit, store in metric)
- [ ] Assemble `app/(protected)/onboarding/page.tsx`
- [ ] On submit: POST profile data, set `onboarded: true`, redirect to `/dashboard`
- [ ] Write component tests for OnboardingForm

### M1-T11: Settings / Profile Edit Page

- [ ] Create `ProfileForm` component — same fields as onboarding, pre-filled with current data
- [ ] Assemble `app/(protected)/settings/profile/page.tsx`
- [ ] Fetch current profile on load, allow updates via PUT
- [ ] Show success/error feedback on save
- [ ] Write component test for ProfileForm

### M1-T12: Auth Hooks

- [ ] Create `hooks/useAuth.ts` — login, register, logout, session state
- [ ] Create `hooks/useProfile.ts` — fetch profile, update profile
- [ ] Write unit tests for hooks (mock Supabase client)

### M1-T13: End-to-End Verification

- [ ] Register a new user → lands on onboarding
- [ ] Complete onboarding → redirected to dashboard
- [ ] Logout → redirected to landing page
- [ ] Login → redirected to dashboard
- [ ] Forgot password flow sends email
- [ ] Edit profile from settings → data persists

---

## M2: Exercise Library

### M2-T1: Exercise Validator

- [ ] Create `lib/validators/exercise.ts` — schema for custom exercise (name, category, muscles, intensity, equipment)
- [ ] Write unit tests for exercise validator

### M2-T2: Seed Script

- [ ] Create `scripts/seed-exercises.ts`
- [ ] Fetch exercises from `https://wger.de/api/v2/exercise/` (English only)
- [ ] Fetch muscle groups from `https://wger.de/api/v2/muscle/`
- [ ] Fetch categories from `https://wger.de/api/v2/exercisecategory/`
- [ ] Map categories to MET values (strength ~3.5, cardio ~7.0, stretching ~2.5)
- [ ] Insert into `exercise_library` table via Supabase service role client
- [ ] Add `"seed": "ts-node scripts/seed-exercises.ts"` to package.json
- [ ] Verify script runs successfully and populates table

### M2-T3: Exercise Search API

- [ ] Create `app/api/exercises/search/route.ts`
- [ ] Implement `GET` handler — query param `q`, trigram/ILIKE search on `exercise_library.name`
- [ ] Return matching exercises (limit 10) with all fields
- [ ] Filter: include seeded exercises + current user's custom exercises
- [ ] Write integration tests for search endpoint (empty query, partial match, no results)

### M2-T4: Custom Exercise CRUD API

- [ ] Create `app/api/exercises/route.ts` — `POST` handler for creating custom exercise
- [ ] Validate with Zod, estimate MET from intensity level
- [ ] Set `is_custom: true`, `created_by: user_id`
- [ ] Create `app/api/exercises/[id]/route.ts` — `DELETE` handler
- [ ] Ensure user can only delete their own custom exercises
- [ ] Write integration tests for create and delete

### M2-T5: ExerciseSearch Component

- [ ] Create `hooks/useExerciseSearch.ts` — debounced search (300ms), fetch from API
- [ ] Create `components/features/ExerciseSearch.tsx` — input + dropdown list of results
- [ ] Handle selection (pass exercise data to parent)
- [ ] Handle "no results" state with option to create custom exercise
- [ ] Write component tests for ExerciseSearch (renders, debounces, selects)

### M2-T6: Verification

- [ ] Seed script populates exercise_library
- [ ] Search returns relevant results with partial input
- [ ] Can create a custom exercise and find it via search
- [ ] Can delete own custom exercise
- [ ] Cannot delete seeded or other users' exercises

---

## M3: Workout Logging (Dashboard)

### M3-T1: Workout Validator

- [ ] Create `lib/validators/workout.ts` — schema for workout (date, notes, exercises array)
- [ ] Exercise sub-schema: exercise_id, sets, reps, weight, duration_min
- [ ] Write unit tests for workout validator

### M3-T2: Workout API — Create

- [ ] Create `app/api/workouts/route.ts` — `POST` handler
- [ ] Validate request body with Zod
- [ ] Create `workouts` row with user_id and date
- [ ] For each exercise: compute `calories_burned` (MET × weight_kg × duration_hrs) and `total_volume` (sets × reps × weight)
- [ ] Insert `workout_exercises` rows
- [ ] Return created workout with exercises
- [ ] Write integration tests for create workout

### M3-T3: Workout API — List & Read

- [ ] Implement `GET /api/workouts` — list user's workouts with pagination
- [ ] Support query params: `page`, `limit`, `date_from`, `date_to`
- [ ] Include exercise count and total calories per workout in list
- [ ] Create `app/api/workouts/[id]/route.ts` — `GET` handler
- [ ] Return workout with all exercises and computed summaries
- [ ] Write integration tests for list and get

### M3-T4: Workout API — Update & Delete

- [ ] Implement `PUT /api/workouts/[id]` — update workout and exercises
- [ ] Recalculate calories and volume on update
- [ ] Handle exercise additions/removals within the workout
- [ ] Implement `DELETE /api/workouts/[id]` — delete workout + cascade exercises
- [ ] Ensure RLS: user can only modify own workouts
- [ ] Write integration tests for update and delete

### M3-T5: Workout Hook

- [ ] Create `hooks/useWorkouts.ts`
- [ ] Functions: createWorkout, getWorkouts, getWorkout, updateWorkout, deleteWorkout
- [ ] Handle loading and error states
- [ ] Write unit tests for the hook

### M3-T6: ExerciseCard Component

- [ ] Create `components/features/ExerciseCard.tsx`
- [ ] Inputs: sets, reps, weight (with unit label), duration (minutes)
- [ ] Display exercise name + category
- [ ] Remove button to remove exercise from workout
- [ ] Write component test for ExerciseCard

### M3-T7: WorkoutForm Component

- [ ] Create `components/features/WorkoutForm.tsx`
- [ ] Integrate `ExerciseSearch` to add exercises
- [ ] Render list of `ExerciseCard` components for added exercises
- [ ] Date picker for workout date (default: today)
- [ ] Optional notes field
- [ ] Save button — calls create/update API
- [ ] Support edit mode (pre-filled with existing workout data)
- [ ] Write component tests for WorkoutForm

### M3-T8: Dashboard Summary Components

- [ ] Create `components/features/WorkoutSummary.tsx` — calories, volume, muscles worked
- [ ] Create `components/features/TodaySummary.tsx` — summary cards for today's workouts
- [ ] Create skeleton loading states for summary cards
- [ ] Create `components/features/EmptyState.tsx` — "No workouts logged today"
- [ ] Create `components/features/RecentWorkouts.tsx` — last 5 workouts list
- [ ] Write component tests for summary components

### M3-T9: Dashboard Page Assembly

- [ ] Assemble `app/(protected)/dashboard/page.tsx`
- [ ] Layout: TodaySummary at top, WorkoutForm below, RecentWorkouts sidebar/below
- [ ] Fetch today's workouts on load
- [ ] After saving a workout, refresh summary
- [ ] Verify full flow: add exercises → fill details → save → see summary update

### M3-T10: Verification

- [ ] Log a new workout with multiple exercises
- [ ] Calories and volume are calculated correctly
- [ ] Edit an existing workout — changes persist
- [ ] Delete a workout — removed from list
- [ ] Dashboard summary reflects current day's data

---

## M4: History Page

### M4-T1: ViewToggle Component

- [ ] Create `components/features/ViewToggle.tsx` — toggle between "Timeline" and "Calendar"
- [ ] Sync with URL search params (`?view=timeline` or `?view=calendar`)
- [ ] Write component test for ViewToggle

### M4-T2: Timeline View

- [ ] Create `components/features/TimelineView.tsx`
- [ ] Chronological list, most recent first
- [ ] Each workout card: date, exercise count, total calories, total volume
- [ ] Expandable: click to show full exercise details
- [ ] Create `components/features/WorkoutDetail.tsx` — exercise list + summary + edit/delete buttons
- [ ] Pagination or infinite scroll for older workouts
- [ ] Create `components/features/SkeletonList.tsx` — loading placeholder
- [ ] Write component tests for TimelineView and WorkoutDetail

### M4-T3: Calendar View

- [ ] Create `components/features/CalendarView.tsx` — monthly grid layout
- [ ] Create `components/features/MonthNavigation.tsx` — prev/next month buttons + current month label
- [ ] Create `components/features/DayCell.tsx` — day number + workout indicator dots
- [ ] Create `components/features/DayDetail.tsx` — popup/panel showing workouts for selected day
- [ ] Fetch workouts for the displayed month
- [ ] Sync month with URL params (`?month=2026-03`)
- [ ] Create `components/features/SkeletonCalendar.tsx` — loading placeholder
- [ ] Write component tests for CalendarView, DayCell, MonthNavigation

### M4-T4: Edit & Delete from History

- [ ] Edit: open WorkoutForm pre-filled with selected workout data
- [ ] Use a modal or navigate to a dedicated edit view
- [ ] Delete: confirmation dialog before deleting
- [ ] After edit/delete, refresh the current view
- [ ] Write tests for edit/delete interactions

### M4-T5: History Page Assembly

- [ ] Assemble `app/(protected)/history/page.tsx`
- [ ] ViewToggle at top, render TimelineView or CalendarView based on state
- [ ] URL state management via `useSearchParams`
- [ ] Default view: timeline
- [ ] Verify both views render correctly with data

### M4-T6: Verification

- [ ] Timeline shows workouts in reverse chronological order
- [ ] Expanding a workout shows full details
- [ ] Calendar shows dots on days with workouts
- [ ] Clicking a day shows that day's workouts
- [ ] Month navigation works correctly
- [ ] Edit from history opens pre-filled form
- [ ] Delete from history removes workout with confirmation

---

## M5: Landing Page & Polish

### M5-T1: Landing Page

- [ ] Create `app/page.tsx`
- [ ] Hero section: app name, tagline, description
- [ ] Feature highlights (3-4 key features)
- [ ] CTA buttons: "Get Started" → `/register`, "Sign In" → `/login`
- [ ] If user is authenticated, redirect to `/dashboard`
- [ ] Write component test for landing page

### M5-T2: Responsive Design Pass

- [ ] Audit all pages on mobile viewport (375px)
- [ ] Audit all pages on tablet viewport (768px)
- [ ] Audit all pages on desktop viewport (1280px)
- [ ] Fix any layout issues with Tailwind responsive classes (`sm:`, `md:`, `lg:`)
- [ ] Dashboard workout form: large touch targets, thumb-friendly spacing
- [ ] Navbar: hamburger menu on mobile
- [ ] Calendar view: compact layout on mobile

### M5-T3: Loading & Error States

- [ ] Add skeleton loading states on all data-fetching pages (dashboard, history, settings)
- [ ] Add error boundaries at route level (`error.tsx` files)
- [ ] Add global error page (`app/error.tsx`)
- [ ] Add not-found page (`app/not-found.tsx`)
- [ ] Add loading UI for form submissions (button loading spinners)

### M5-T4: Empty States

- [ ] Dashboard: "No workouts logged today — start your first workout!"
- [ ] History timeline: "No workouts yet — head to the dashboard to log your first!"
- [ ] History calendar: empty month with encouraging message
- [ ] Verify empty states render when user has no data

### M5-T5: RLS Verification

- [ ] Verify profiles RLS: user can only read/write own profile
- [ ] Verify workouts RLS: user can only read/write own workouts
- [ ] Verify workout_exercises RLS: user can only read/write own exercises
- [ ] Verify exercise_library RLS: all users can read, only creator can delete custom
- [ ] Test with two different user accounts

### M5-T6: Final Quality Checks

- [ ] `npm run lint` — zero warnings, zero errors
- [ ] `npm run type-check` — passes clean
- [ ] `npm test` — all tests pass
- [ ] `docker compose build` — builds successfully
- [ ] `docker compose up` — app starts and is accessible

### M5-T7: Smoke Test

- [ ] Register new user with email/password
- [ ] Complete onboarding form
- [ ] Log a workout with 3 exercises
- [ ] Verify dashboard summary is correct
- [ ] View history in timeline view
- [ ] View history in calendar view
- [ ] Edit a workout from history
- [ ] Delete a workout from history
- [ ] Edit profile from settings
- [ ] Logout and login again
- [ ] Verify all data persists
