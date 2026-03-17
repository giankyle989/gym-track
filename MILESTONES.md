# GymTrack — Milestones

## M0: Project Scaffolding

- [x] Init Next.js 14 (App Router) + TypeScript (strict mode)
- [x] Configure Tailwind CSS
- [x] Configure ESLint (Airbnb rules) + Prettier + Husky + lint-staged
- [x] Install all dependencies and dev dependencies per TSD Section 12
- [x] Set up `tsconfig.json` with strict mode
- [x] Set up `next.config.js` with `output: 'standalone'`
- [x] Create folder structure per TSD Section 1 (app/, components/, hooks/, lib/, scripts/, supabase/, **tests**/)
- [x] Supabase client setup: `lib/supabase/client.ts` (browser) and `lib/supabase/server.ts` (server)
- [x] Create `lib/types/database.ts` with TypeScript interfaces for all DB tables
- [x] Create SQL migration files under `supabase/migrations/` (001–005)
- [x] Create `.env.local.example`
- [x] Create `Dockerfile` (multi-stage build)
- [x] Create `docker-compose.yml`
- [x] Create `.dockerignore`
- [x] Create GitHub Actions: `.github/workflows/ci.yml` and `.github/workflows/deploy.yml`
- [x] Create health check endpoint: `app/api/health/route.ts`
- [x] Create `jest.config.ts` and test setup
- [x] Verify: `npm run lint`, `npm run type-check`, `npm test`, `docker compose build` all pass

---

## M1: Auth & Onboarding

- [ ] Create Zod validators: `lib/validators/profile.ts`
- [ ] Create MET calculation + unit conversions: `lib/calculations/calories.ts`
- [ ] Create middleware (`middleware.ts`): session refresh, auth guard, onboarding redirect
- [ ] Create auth callback route: `app/(auth)/callback/route.ts`
- [ ] Create UI components: `Button`, `Input`, `Select`, `Toggle`, `Card`, `Modal`
- [ ] Create layout components: `Navbar`, `Footer`
- [ ] Create `LoginForm` + `OAuthButton` → `app/(auth)/login/page.tsx`
- [ ] Create `RegisterForm` → `app/(auth)/register/page.tsx`
- [ ] Create `ForgotPasswordForm` → `app/(auth)/forgot-password/page.tsx`
- [ ] Create `ResetPasswordForm` → `app/(auth)/reset-password/page.tsx`
- [ ] Create API routes: `GET/PUT /api/profile`
- [ ] Create `OnboardingForm` → `app/(protected)/onboarding/page.tsx`
- [ ] Create protected layout: `app/(protected)/layout.tsx` (auth guard + onboarding check)
- [ ] Create `ProfileForm` → `app/(protected)/settings/profile/page.tsx`
- [ ] Create hooks: `useAuth.ts`, `useProfile.ts`
- [ ] Tests: unit tests for validators, calories.ts; component tests for all forms
- [ ] Verify: full auth flow works end-to-end (register → onboarding → dashboard redirect)

---

## M2: Exercise Library

- [ ] Create Zod validator: `lib/validators/exercise.ts`
- [ ] Create seed script: `scripts/seed-exercises.ts` (wger.de → Supabase)
- [ ] Add `npm run seed` script to `package.json`
- [ ] Create API route: `GET /api/exercises/search` (trigram search)
- [ ] Create API route: `POST /api/exercises` (create custom exercise)
- [ ] Create API route: `DELETE /api/exercises/[id]` (delete custom exercise)
- [ ] Create `ExerciseSearch` component (autocomplete, debounced 300ms)
- [ ] Create hook: `useExerciseSearch.ts`
- [ ] Tests: unit tests for exercise validator; integration tests for exercise API routes; component test for ExerciseSearch
- [ ] Verify: seed script runs, search returns results, custom exercises CRUD works

---

## M3: Workout Logging (Dashboard)

- [ ] Create Zod validator: `lib/validators/workout.ts`
- [ ] Create API route: `POST /api/workouts` (create workout + compute calories/volume)
- [ ] Create API route: `GET /api/workouts` (list with pagination + date filters)
- [ ] Create API route: `GET /api/workouts/[id]` (single workout with exercises)
- [ ] Create API route: `PUT /api/workouts/[id]` (update workout, recalculate)
- [ ] Create API route: `DELETE /api/workouts/[id]`
- [ ] Create hook: `useWorkouts.ts`
- [ ] Create `ExerciseCard` component (sets/reps/weight/duration inputs + remove)
- [ ] Create `WorkoutForm` component (add exercises, save workout)
- [ ] Create `WorkoutSummary` component (calories, volume, muscles)
- [ ] Create `TodaySummary` component (dashboard summary cards + skeleton loading)
- [ ] Create `EmptyState` and `RecentWorkouts` components
- [ ] Assemble `app/(protected)/dashboard/page.tsx`
- [ ] Tests: unit tests for workout validator; integration tests for all workout API routes; component tests for WorkoutForm, ExerciseCard
- [ ] Verify: can log a workout from dashboard, see summary update, edit/delete works

---

## M4: History Page

- [ ] Create `ViewToggle` component (timeline | calendar)
- [ ] Create `TimelineView` component (chronological list, expandable workout cards)
- [ ] Create `WorkoutDetail` component (exercise details + summary + edit/delete buttons)
- [ ] Create `CalendarView` component (month grid with workout indicator dots)
- [ ] Create `MonthNavigation` component (prev/next month)
- [ ] Create `DayCell` and `DayDetail` components
- [ ] Create skeleton/loading states: `SkeletonList`, `SkeletonCalendar`
- [ ] URL state management: `?view=timeline&month=2026-03` via `useSearchParams`
- [ ] Edit workout: open `WorkoutForm` pre-filled from history
- [ ] Delete workout: confirmation dialog
- [ ] Assemble `app/(protected)/history/page.tsx`
- [ ] Tests: component tests for TimelineView, CalendarView, ViewToggle
- [ ] Verify: both views render correctly, toggle works, edit/delete from history works

---

## M5: Landing Page & Polish

- [ ] Create landing page: `app/page.tsx` (app description + CTA; redirect if logged in)
- [ ] Responsive pass: verify all pages mobile-first (Tailwind `sm:`, `md:`, `lg:`)
- [ ] Dashboard form optimized for thumb-friendly mobile input
- [ ] Add loading/skeleton states for all data-fetching pages
- [ ] Add error states and error boundaries
- [ ] Add empty states ("No workouts yet", "No workouts logged today")
- [ ] Verify all RLS policies work (users can only access own data)
- [ ] Final lint pass: `npm run lint` clean
- [ ] Final type-check: `npm run type-check` clean
- [ ] Full test suite passes: `npm test`
- [ ] Docker build succeeds: `docker compose build`
- [ ] Manual smoke test: full user flow (register → onboard → log workout → view history → edit profile)
