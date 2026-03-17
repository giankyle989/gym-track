# TSD: GymTrack — Technical Specification Document

This document details the technical implementation for GymTrack. See `PRD.md` for product requirements and `CLAUDE.md` for coding conventions.

---

## 1. Project Folder Structure

```
gymtrack/
├── app/
│   ├── layout.tsx                        # Root layout: Supabase provider, Tailwind, global styles
│   ├── page.tsx                          # Landing page / auth redirect
│   ├── (auth)/
│   │   ├── login/page.tsx
│   │   ├── register/page.tsx
│   │   ├── forgot-password/page.tsx
│   │   ├── reset-password/page.tsx
│   │   └── callback/route.ts            # OAuth callback handler
│   ├── (protected)/
│   │   ├── layout.tsx                    # Auth guard + onboarding check
│   │   ├── onboarding/page.tsx
│   │   ├── dashboard/page.tsx
│   │   ├── history/page.tsx
│   │   └── settings/
│   │       └── profile/page.tsx
│   └── api/
│       ├── health/route.ts              # Health check endpoint
│       ├── workouts/route.ts            # GET (list), POST (create)
│       ├── workouts/[id]/route.ts       # GET (single), PUT (update), DELETE
│       ├── exercises/route.ts           # POST (create custom)
│       ├── exercises/[id]/route.ts      # DELETE (custom exercise)
│       ├── exercises/search/route.ts    # GET (autocomplete search)
│       └── profile/route.ts            # GET, PUT
├── components/
│   ├── ui/                              # Button, Input, Card, Modal, Select, Toggle
│   ├── auth/                            # LoginForm, RegisterForm, OAuthButton
│   ├── workout/                         # WorkoutForm, ExerciseSearch, ExerciseCard, WorkoutSummary
│   ├── history/                         # TimelineView, CalendarView, WorkoutDetail, ViewToggle
│   ├── onboarding/                      # OnboardingForm
│   └── layout/                          # Navbar, Footer
├── hooks/
│   ├── useAuth.ts
│   ├── useWorkouts.ts
│   ├── useExerciseSearch.ts
│   └── useProfile.ts
├── lib/
│   ├── supabase/
│   │   ├── client.ts                    # Browser client (createBrowserClient)
│   │   ├── server.ts                    # Server client (createServerClient)
│   │   └── middleware.ts                # Session refresh helper
│   ├── calculations/
│   │   └── calories.ts                  # MET calculation + unit conversions
│   ├── validators/
│   │   ├── profile.ts                   # Zod schema for profile
│   │   ├── workout.ts                   # Zod schema for workout + exercises
│   │   └── exercise.ts                  # Zod schema for custom exercise
│   └── types/
│       └── database.ts                  # TypeScript types for all DB tables
├── scripts/
│   └── seed-exercises.ts                # One-time wger.de import
├── supabase/
│   └── migrations/
│       ├── 001_profiles.sql
│       ├── 002_exercise_library.sql
│       ├── 003_workouts.sql
│       ├── 004_workout_exercises.sql
│       └── 005_rls_policies.sql
├── __tests__/                           # Shared test utilities
├── .github/
│   └── workflows/
│       ├── ci.yml
│       └── deploy.yml
├── middleware.ts                         # Next.js middleware (auth + onboarding guard)
├── Dockerfile
├── docker-compose.yml
├── .dockerignore
├── .env.local.example
├── tailwind.config.ts
├── tsconfig.json
├── next.config.js
├── jest.config.ts
├── .eslintrc.json
├── .prettierrc
├── package.json
├── PRD.md
├── TSD.md
└── CLAUDE.md
```

**Route groups**: `(auth)` contains public auth pages. `(protected)` requires authentication — enforced by the group layout and middleware.

---

## 2. Supabase SQL Migrations

### 001_profiles.sql

```sql
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  height FLOAT,
  weight FLOAT,
  age INT,
  gender TEXT CHECK (gender IN ('male', 'female', 'prefer_not_to_say')),
  fitness_goal TEXT CHECK (fitness_goal IN ('lose_weight', 'build_muscle', 'improve_endurance', 'stay_healthy')),
  unit_preference TEXT DEFAULT 'metric' CHECK (unit_preference IN ('metric', 'imperial')),
  onboarded BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Auto-create profile on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id) VALUES (NEW.id);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
```

### 002_exercise_library.sql

```sql
-- Enable pg_trgm extension first (required for fuzzy search index below)
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE TABLE public.exercise_library (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  primary_muscles TEXT[] DEFAULT '{}',
  secondary_muscles TEXT[] DEFAULT '{}',
  met_value FLOAT NOT NULL DEFAULT 3.5,
  equipment TEXT,
  is_custom BOOLEAN DEFAULT FALSE,
  created_by UUID REFERENCES auth.users(id) ON DELETE CASCADE
);

CREATE INDEX idx_exercise_library_name ON public.exercise_library USING gin (name gin_trgm_ops);
CREATE INDEX idx_exercise_library_category ON public.exercise_library (category);
CREATE INDEX idx_exercise_library_created_by ON public.exercise_library (created_by);
```

### 003_workouts.sql

```sql
CREATE TABLE public.workouts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_workouts_user_id ON public.workouts (user_id);
CREATE INDEX idx_workouts_date ON public.workouts (user_id, date DESC);
```

### 004_workout_exercises.sql

```sql
CREATE TABLE public.workout_exercises (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workout_id UUID NOT NULL REFERENCES public.workouts(id) ON DELETE CASCADE,
  exercise_id INT NOT NULL REFERENCES public.exercise_library(id),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,  -- denormalized for RLS performance
  sets INT NOT NULL,
  reps INT NOT NULL,
  weight FLOAT DEFAULT 0,
  duration_min FLOAT NOT NULL,
  calories_burned FLOAT NOT NULL,
  total_volume FLOAT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_workout_exercises_workout_id ON public.workout_exercises (workout_id);
CREATE INDEX idx_workout_exercises_user_id ON public.workout_exercises (user_id);
```

### 005_rls_policies.sql

```sql
-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exercise_library ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workout_exercises ENABLE ROW LEVEL SECURITY;

-- Profiles: users can read and update only their own
-- NOTE: No INSERT policy needed — profile rows are created by the handle_new_user()
-- trigger which uses SECURITY DEFINER to bypass RLS intentionally.
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- Exercise library: all authenticated users can read; users can insert/delete their own custom exercises
CREATE POLICY "Authenticated users can view all exercises"
  ON public.exercise_library FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can create custom exercises"
  ON public.exercise_library FOR INSERT TO authenticated
  WITH CHECK (is_custom = true AND created_by = auth.uid());
CREATE POLICY "Users can delete own custom exercises"
  ON public.exercise_library FOR DELETE TO authenticated
  USING (is_custom = true AND created_by = auth.uid());

-- Workouts: users can CRUD only their own
CREATE POLICY "Users can view own workouts"
  ON public.workouts FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create own workouts"
  ON public.workouts FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own workouts"
  ON public.workouts FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own workouts"
  ON public.workouts FOR DELETE USING (auth.uid() = user_id);

-- Workout exercises: uses denormalized user_id for direct RLS (avoids slow subquery joins)
CREATE POLICY "Users can view own workout exercises"
  ON public.workout_exercises FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create own workout exercises"
  ON public.workout_exercises FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own workout exercises"
  ON public.workout_exercises FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own workout exercises"
  ON public.workout_exercises FOR DELETE USING (auth.uid() = user_id);
```

---

## 3. API Routes

### POST /api/workouts

Create a workout session with exercises.

**Request body:**

```json
{
  "date": "2026-03-17",
  "notes": "Chest day",
  "exercises": [
    {
      "exercise_id": 42,
      "sets": 4,
      "reps": 10,
      "weight": 80,
      "duration_min": 15
    }
  ]
}
```

**Logic:**

1. Validate with Zod
2. Get user profile (weight) from Supabase
3. Insert into `workouts` table
4. For each exercise: fetch MET from `exercise_library`, compute `calories_burned` and `total_volume`, insert into `workout_exercises`
5. Return created workout with computed summaries

**Response:** `201 Created`

```json
{
  "id": "uuid",
  "date": "2026-03-17",
  "notes": "Chest day",
  "exercises": [
    {
      "id": "uuid",
      "exercise_name": "Bench Press",
      "sets": 4,
      "reps": 10,
      "weight": 80,
      "duration_min": 15,
      "calories_burned": 87.5,
      "total_volume": 3200,
      "primary_muscles": ["Chest", "Triceps"]
    }
  ],
  "summary": {
    "total_calories": 87.5,
    "total_volume": 3200,
    "muscles_worked": ["Chest", "Triceps"]
  }
}
```

### GET /api/workouts

List user's workouts with pagination.

**Query params:** `?page=1&limit=10&from=2026-01-01&to=2026-03-17`

**Response:** `200 OK`

```json
{
  "workouts": [...],
  "total": 42,
  "page": 1,
  "limit": 10
}
```

### GET /api/workouts/[id]

Single workout with all exercises and summaries.

**Response:** `200 OK` — same shape as POST response.

### PUT /api/workouts/[id]

Update an existing workout session (notes, date, and/or exercises).

**Request body:** Same shape as POST. Replaces all exercises (delete existing, insert new).

**Logic:**

1. Validate with Zod
2. Verify workout belongs to user
3. Update `workouts` row (date, notes)
4. Delete existing `workout_exercises` for this workout
5. Re-insert exercises with recalculated calories and volume
6. Return updated workout with summaries

**Response:** `200 OK` — same shape as POST response.

### DELETE /api/workouts/[id]

Delete a workout and all its exercises (cascade).

**Response:** `204 No Content`

### GET /api/exercises/search

Autocomplete search for exercise library.

**Query params:** `?q=bench&limit=10`

**Logic:** Trigram similarity search (`%` operator) on `exercise_library.name`. Returns seeded + user's custom exercises.

**Response:** `200 OK`

```json
{
  "exercises": [
    {
      "id": 42,
      "name": "Bench Press",
      "category": "Chest",
      "primary_muscles": ["Chest", "Triceps"],
      "met_value": 3.5,
      "equipment": "barbell"
    }
  ]
}
```

### POST /api/exercises

Create a custom exercise.

**Request body:**

```json
{
  "name": "Cable Fly Variation",
  "category": "Chest",
  "primary_muscles": ["Chest"],
  "intensity": "moderate",
  "equipment": "cable"
}
```

**Logic:** Map intensity to MET value (low=2.5, moderate=4.0, high=6.0, very_high=8.0). Set `is_custom=true`, `created_by=auth.uid()`.

**Response:** `201 Created`

### DELETE /api/exercises/[id]

Delete a user's custom exercise. Only works if `is_custom = true` and `created_by = auth.uid()` (enforced by RLS).

**Response:** `204 No Content`

**Error:** `404` if exercise not found or not owned by user.

### GET /api/profile

Get current user's profile.

**Response:** `200 OK` — profile object.

### PUT /api/profile

Update profile. Used during onboarding and from settings page.

**Request body:**

```json
{
  "height": 175,
  "weight": 80,
  "age": 28,
  "gender": "male",
  "fitness_goal": "build_muscle",
  "unit_preference": "metric"
}
```

**Logic:** Validate with Zod. Convert imperial to metric if needed before storing. Set `onboarded = true`. Update profile row.

**Response:** `200 OK`

### GET /api/health

**Response:** `200 OK` `{ "status": "ok" }`

### Error Response Format (all routes)

```json
{
  "error": {
    "message": "Description of what went wrong",
    "code": "VALIDATION_ERROR"
  }
}
```

Codes: `VALIDATION_ERROR`, `NOT_FOUND`, `UNAUTHORIZED`, `INTERNAL_ERROR`

---

## 4. Component Tree

### Login Page (`/login`)

```
LoginPage
├── LoginForm
│   ├── Input (email)
│   ├── Input (password)
│   ├── Link → /forgot-password
│   ├── ErrorMessage (invalid credentials)
│   └── Button (submit, with loading spinner)
├── OAuthButton (Google)
└── Link → /register
```

### Forgot Password Page (`/forgot-password`)

```
ForgotPasswordPage
├── ForgotPasswordForm
│   ├── Input (email)
│   ├── ErrorMessage / SuccessMessage
│   └── Button (send reset link)
└── Link → /login
```

### Reset Password Page (`/reset-password`)

```
ResetPasswordPage
└── ResetPasswordForm
    ├── Input (new password)
    ├── Input (confirm new password)
    ├── ErrorMessage
    └── Button (reset password)
```

### Register Page (`/register`)

```
RegisterPage
├── RegisterForm
│   ├── Input (email)
│   ├── Input (password)
│   ├── Input (confirm password)
│   └── Button (submit)
├── OAuthButton (Google)
└── Link → /login
```

### Onboarding Page (`/onboarding`)

```
OnboardingPage
└── OnboardingForm
    ├── Toggle (metric / imperial)
    ├── Input (height)
    ├── Input (weight)
    ├── Input (age)
    ├── Select (gender)
    ├── Select (fitness goal)
    └── Button (save & continue)
```

### Dashboard Page (`/dashboard`)

```
DashboardPage
├── Navbar
├── TodaySummary
│   ├── Card (total calories)      ── or ── SkeletonCard (loading)
│   ├── Card (total volume)        ── or ── SkeletonCard (loading)
│   └── Card (muscles worked)      ── or ── SkeletonCard (loading)
├── WorkoutForm
│   ├── ExerciseSearch (autocomplete input + loading spinner)
│   ├── ExerciseCard[] (added exercises)
│   │   ├── Input (sets)
│   │   ├── Input (reps)
│   │   ├── Input (weight)
│   │   ├── Input (duration)
│   │   └── Button (remove)
│   ├── Button (add exercise)
│   ├── Button (save workout, with loading state)
│   └── ErrorMessage (save failed)
├── EmptyState ("No workouts logged today")
└── RecentWorkouts (last 3-5 sessions, compact)
```

### History Page (`/history`)

```
HistoryPage
├── Navbar
├── ViewToggle (timeline | calendar)
├── TimelineView
│   ├── WorkoutDetail[] (expandable cards)
│   │   ├── Date + notes
│   │   ├── ExerciseCard[] (name, sets, reps, weight, calories)
│   │   ├── WorkoutSummary (totals)
│   │   ├── Button (edit) → opens WorkoutForm pre-filled
│   │   └── Button (delete) → confirmation dialog
│   ├── SkeletonList (loading state)
│   └── EmptyState ("No workouts yet. Start logging!")
└── CalendarView
    ├── MonthNavigation (prev / next)
    ├── CalendarGrid
    │   └── DayCell[] (workout indicator dot)
    ├── DayDetail (expanded workout list on click)
    └── SkeletonCalendar (loading state)
```

### Settings/Profile Page (`/settings/profile`)

```
ProfilePage
├── Navbar
└── ProfileForm
    ├── Toggle (metric / imperial)
    ├── Input (height)
    ├── Input (weight)
    ├── Input (age)
    ├── Select (gender)
    ├── Select (fitness goal)
    └── Button (save)
```

---

## 5. State Management

- **Server Components** (default): Data fetching for workouts list, exercise library, profile. No client-side state needed.
- **Client Components** (`"use client"`): Forms, search autocomplete, view toggles, calendar interaction. Keep the `"use client"` boundary as low as possible.
- **Form state**: `react-hook-form` with Zod resolvers for onboarding, workout logging, and profile editing.
- **Search state**: `useExerciseSearch` hook with debounced input (300ms). Local state for search results.
- **URL state**: History page view toggle and month selection stored in URL params (`?view=timeline&month=2026-03`) via `useSearchParams`.
- **Auth state**: Supabase `onAuthStateChange` listener in a context provider at the root layout. Exposes `user`, `session`, and `signOut` to child components.
- **Responsive design**: Mobile-first approach using Tailwind breakpoints (`sm:`, `md:`, `lg:`). All pages must be fully functional on mobile — gym users will primarily use their phones. Dashboard workout form optimized for quick thumb-friendly input.

---

## 6. MET Calculation Logic

Located in `lib/calculations/calories.ts`.

### Formula

```
caloriesBurned = MET × weightKg × (durationMinutes / 60)
totalVolume = sets × reps × weight
```

### MET Values by Category

| Category              | MET | Source reference                     |
| --------------------- | --- | ------------------------------------ |
| Abs                   | 3.0 | General calisthenics, moderate       |
| Arms (Biceps/Triceps) | 3.5 | Weight training, light-moderate      |
| Back                  | 3.5 | Weight training, moderate            |
| Calves                | 3.5 | Weight training, moderate            |
| Cardio                | 7.0 | General aerobic exercise             |
| Chest                 | 3.5 | Weight training, moderate            |
| Legs                  | 5.0 | Weight training, vigorous (compound) |
| Shoulders             | 3.5 | Weight training, moderate            |
| Stretching            | 2.5 | Stretching, mild                     |

### Custom Exercise Intensity Mapping

| Intensity | MET |
| --------- | --- |
| low       | 2.5 |
| moderate  | 4.0 |
| high      | 6.0 |
| very_high | 8.0 |

### Unit Conversion Helpers

```typescript
function lbsToKg(lbs: number): number; // lbs × 0.453592
function kgToLbs(kg: number): number; // kg × 2.20462
function ftInToCm(ft: number, inches: number): number; // (ft × 12 + inches) × 2.54
function cmToFtIn(cm: number): { ft: number; inches: number };
```

### Edge Cases

- Duration = 0 → calories = 0
- Weight = 0 → valid for bodyweight exercises, total_volume = 0
- All calculations happen server-side in POST /api/workouts

---

## 7. Exercise Library Seed Script

Located in `scripts/seed-exercises.ts`. Run via `npm run seed`.

### Steps

1. Fetch categories from `https://wger.de/api/v2/exercisecategory/?format=json`
2. Fetch muscles from `https://wger.de/api/v2/muscle/?format=json`
3. Fetch equipment from `https://wger.de/api/v2/equipment/?format=json`
4. Fetch exercise translations from `https://wger.de/api/v2/exercisetranslation/?language=2&format=json&limit=200` (English names — the `/exercise/` endpoint only returns IDs, not translated names)
5. Paginate through all pages of translations (follow `next` URL in response)
6. Build lookup maps: category ID → name, muscle ID → name, equipment ID → name
7. For each translation: get the exercise's category, muscles, and equipment via the linked exercise ID
8. Transform: map IDs to human-readable names, assign MET value by category (using the table in Section 6)
9. Skip entries with missing or empty names
10. Upsert into `exercise_library` using Supabase service role key (bypasses RLS)
11. Log results: inserted count, skipped count

### Idempotency

Uses upsert on exercise name — safe to re-run without duplicates.

### Runtime

```bash
npx tsx scripts/seed-exercises.ts
```

Requires `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in environment.

---

## 8. Auth Flow

### Supabase Client Setup

- `lib/supabase/client.ts` — `createBrowserClient(url, anonKey)` for client components
- `lib/supabase/server.ts` — `createServerClient(url, anonKey, { cookies })` for server components and route handlers

### Email/Password Registration

1. User submits `RegisterForm` → calls `supabase.auth.signUp({ email, password })`
2. Supabase creates user in `auth.users`
3. Database trigger auto-creates row in `profiles` with `onboarded = false`
4. Redirect to `/onboarding`

### Google OAuth

1. User clicks `OAuthButton` → calls `supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: '${NEXT_PUBLIC_SITE_URL}/auth/callback' } })`
2. User authenticates with Google
3. Google redirects to `/auth/callback`
4. `app/(auth)/callback/route.ts` exchanges code for session using `supabase.auth.exchangeCodeForSession(code)`
5. Check profile `onboarded` status → redirect to `/onboarding` or `/dashboard`

### Login

1. `supabase.auth.signInWithPassword({ email, password })`
2. Check `onboarded` → redirect accordingly

### Forgot Password

1. User enters email on `/forgot-password`
2. Calls `supabase.auth.resetPasswordForEmail(email, { redirectTo: '${NEXT_PUBLIC_SITE_URL}/reset-password' })`
3. Supabase sends a password reset email with a magic link
4. User clicks link → lands on `/reset-password` with token in URL
5. `/reset-password` page calls `supabase.auth.updateUser({ password: newPassword })`
6. On success → redirect to `/login`

### Middleware (`middleware.ts`)

```
Every matched request:
  1. Refresh session (supabase.auth.getSession)
  2. If path is under (protected) and no session → redirect to /login
  3. If session exists and onboarded = false and path ≠ /onboarding → redirect to /onboarding
  4. If session exists and onboarded = true and path = /onboarding → redirect to /dashboard
```

**Matcher config** (must be exported from `middleware.ts`):

```typescript
export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization)
     * - favicon.ico (favicon)
     * - public folder assets
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
```

### Logout

`supabase.auth.signOut()` → redirect to `/`

---

## 9. Onboarding Flow

- Single-page form (not multi-step — only 6 fields)
- Unit preference toggle at top: switches labels and validation between metric/imperial
- Validation (Zod):
  - height: 50–300 cm (or 1'0"–9'11")
  - weight: 20–500 kg (or 44–1100 lbs)
  - age: 13–120
  - gender: required, one of enum
  - fitness_goal: required, one of enum
- On submit: convert imperial to metric → PUT /api/profile → `onboarded = true`
- After save: redirect to `/dashboard`
- Guard: middleware redirects non-onboarded users to `/onboarding`

---

## 10. Docker Configuration

### Dockerfile

```dockerfile
# Stage 1: Dependencies
FROM node:20-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# Stage 2: Build
FROM node:20-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# Stage 3: Production
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public
EXPOSE 3000
CMD ["node", "server.js"]
```

Requires `next.config.js`:

```js
module.exports = { output: 'standalone' };
```

### docker-compose.yml

```yaml
services:
  gymtrack:
    build: .
    ports:
      - '3000:3000'
    env_file:
      - .env.local
    healthcheck:
      test: ['CMD', 'wget', '--spider', '-q', 'http://localhost:3000/api/health']
      interval: 30s
      timeout: 5s
      retries: 3
```

### .dockerignore

```
node_modules
.next
.env*
.git
supabase/
scripts/
__tests__/
*.md
```

---

## 11. GitHub Actions Workflows

### ci.yml

```yaml
name: CI
on:
  pull_request:
    branches: [develop]

jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
      - run: npm ci
      - run: npm run lint
      - run: npm run type-check
      - run: npm test
```

### deploy.yml

```yaml
name: Deploy
on:
  push:
    branches: [prod]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - name: Deploy on EC2
        run: |
          echo "${{ secrets.AWS_SSH_PRIVATE_KEY }}" > key.pem
          chmod 600 key.pem
          ssh -o StrictHostKeyChecking=no -i key.pem ${{ secrets.AWS_EC2_USER }}@${{ secrets.AWS_EC2_HOST }} << 'EOF'
            cd ~/gymtrack
            git fetch origin prod
            git checkout prod
            git pull origin prod
            docker build -t gymtrack:latest .
            docker stop gymtrack || true
            docker rm gymtrack || true
            docker run -d \
              --name gymtrack \
              -p 80:3000 \
              --env-file ~/.env.gymtrack \
              --restart unless-stopped \
              gymtrack:latest
            docker image prune -f
          EOF
          rm -f key.pem
```

**Why raw SSH instead of third-party actions:** No dependency on `appleboy/ssh-action` or any external action. Zero supply-chain risk — the SSH key exists only for the duration of the step, then gets deleted.

**EC2 prerequisites:**

- Git repo cloned at `~/gymtrack` with read access to the GitHub repo
- Docker installed
- Production env vars in `~/.env.gymtrack`

This approach builds directly on EC2, avoiding large image transfers that could overwhelm a t2.micro instance.

**Required GitHub Secrets:**

- `AWS_EC2_HOST` — EC2 public IP or domain
- `AWS_EC2_USER` — e.g. `ec2-user` or `ubuntu`
- `AWS_SSH_PRIVATE_KEY` — SSH private key for EC2 access

**On EC2:** Production env vars stored in `~/.env.gymtrack`.

---

## 12. Third-Party Packages

### Dependencies

| Package                 | Version | Purpose                            |
| ----------------------- | ------- | ---------------------------------- |
| `next`                  | 14.x    | Framework                          |
| `react`                 | 18.x    | UI library                         |
| `react-dom`             | 18.x    | React DOM                          |
| `@supabase/supabase-js` | 2.x     | Supabase client                    |
| `@supabase/ssr`         | 0.x     | Server-side Supabase for Next.js   |
| `zod`                   | 3.x     | Schema validation                  |
| `react-hook-form`       | 7.x     | Form state management              |
| `@hookform/resolvers`   | 3.x     | Zod resolver for react-hook-form   |
| `tailwindcss`           | 3.x     | Utility CSS                        |
| `clsx`                  | 2.x     | Conditional class merging          |
| `tailwind-merge`        | 2.x     | Tailwind class deduplication       |
| `lucide-react`          | latest  | Icons                              |
| `date-fns`              | 3.x     | Date formatting and calendar logic |

### Dev Dependencies

| Package                           | Version | Purpose                   |
| --------------------------------- | ------- | ------------------------- |
| `typescript`                      | 5.x     | Type checking             |
| `eslint`                          | 8.x     | Linting                   |
| `eslint-config-airbnb`            | 19.x    | Airbnb rules              |
| `eslint-config-airbnb-typescript` | 17.x    | Airbnb TS rules           |
| `eslint-config-next`              | 14.x    | Next.js ESLint rules      |
| `eslint-config-prettier`          | 9.x     | Disable conflicting rules |
| `prettier`                        | 3.x     | Code formatting           |
| `jest`                            | 29.x    | Test runner               |
| `@testing-library/react`          | 14.x    | Component testing         |
| `@testing-library/jest-dom`       | 6.x     | DOM matchers              |
| `tsx`                             | 4.x     | Run TS scripts (seed)     |
| `husky`                           | 9.x     | Git hooks                 |
| `lint-staged`                     | 15.x    | Run lint on staged files  |

---

## 13. Testing Strategy

Following TDD — write tests first, then implementation.

| Layer       | What to test                                         | Tool            |
| ----------- | ---------------------------------------------------- | --------------- |
| Unit        | `calories.ts` (MET formula, conversions, edge cases) | Jest            |
| Unit        | Zod validation schemas (valid/invalid inputs)        | Jest            |
| Integration | API route handlers (mock Supabase client)            | Jest            |
| Component   | `WorkoutForm`, `ExerciseSearch`, `OnboardingForm`    | Testing Library |
| Component   | `CalendarView`, `TimelineView`, `ViewToggle`         | Testing Library |

Test files colocated: `ComponentName.test.tsx` next to `ComponentName.tsx`.

---

## 14. Environment Variables

| Variable                        | Public | Local        | Prod              | Description                                                   |
| ------------------------------- | ------ | ------------ | ----------------- | ------------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`      | Yes    | `.env.local` | `~/.env.gymtrack` | Supabase project URL                                          |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes    | `.env.local` | `~/.env.gymtrack` | Supabase anon/public key                                      |
| `NEXT_PUBLIC_SITE_URL`          | Yes    | `.env.local` | `~/.env.gymtrack` | App base URL (used for OAuth redirects, password reset links) |
| `SUPABASE_SERVICE_ROLE_KEY`     | No     | `.env.local` | `~/.env.gymtrack` | Service role key (seed script only)                           |
| `AWS_EC2_HOST`                  | —      | —            | GitHub Secret     | EC2 IP/domain                                                 |
| `AWS_EC2_USER`                  | —      | —            | GitHub Secret     | EC2 SSH user                                                  |
| `AWS_SSH_PRIVATE_KEY`           | —      | —            | GitHub Secret     | EC2 SSH key                                                   |

**Note:** Google OAuth credentials (Client ID, Client Secret) are configured in the **Supabase dashboard** under Authentication → Providers → Google. They are not app-level environment variables.

### .env.local.example

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
NEXT_PUBLIC_SITE_URL=http://localhost:3000
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```
