# PRD: GymTrack — Personal Fitness Tracker

## Overview

A web-based fitness tracking application where users log their gym workouts, get automated summaries (calories burned, muscles worked, volume), and view their workout history over time. All data is private to each user.

---

## Tech Stack

- **Frontend + Backend**: Next.js 14 (App Router)
- **Database + Auth**: Supabase (PostgreSQL + Auth with Google OAuth)
- **Styling**: Tailwind CSS
- **Exercise summaries**: MET-based calculation (no external API)
- **Exercise data**: One-time import from wger.de API into Supabase
- **Containerization**: Docker (multi-stage build)
- **Deployment**: AWS EC2 (Docker)
- **Version Control**: Git + GitHub
- **CI/CD**: GitHub Actions

---

## Environments

| Environment    | Description                          | URL              |
| -------------- | ------------------------------------ | ---------------- |
| **Local**      | Developer machine via Docker Compose | `localhost:3000` |
| **Production** | AWS EC2 with Docker                  | TBD after deploy |

- No staging environment — just local and prod
- `.env.local` for local development
- GitHub Actions secrets for production env vars

---

## Branch Strategy

| Branch    | Purpose                                         | Deploys to                               |
| --------- | ----------------------------------------------- | ---------------------------------------- |
| `develop` | Active development, merge feature branches here | Local only                               |
| `prod`    | Production-ready code                           | AWS EC2 (auto-deploy via GitHub Actions) |

- Feature branches → PR into `develop`
- When ready to release: merge `develop` → `prod` triggers GitHub Actions deploy to EC2

---

## Features

### 1. Authentication

- Email/password register & login
- Google OAuth via Supabase Auth (configured in Supabase dashboard, not via app env vars)
- Password reset via email (Supabase built-in forgot password flow)
- Email confirmation optional (disabled by default for faster onboarding; can enable in Supabase dashboard)
- After registration → redirect to onboarding (profile setup)
- Logout clears session and redirects to landing page
- Protected routes — unauthenticated users redirected to login

### 2. Onboarding / Profile Setup

Required after registration before accessing the app:

- Height (cm or ft/in)
- Weight (kg or lbs)
- Age
- Gender (Male / Female / Prefer not to say)
- Fitness goal (Lose weight / Build muscle / Improve endurance / Stay healthy)
- Editable later from settings page

### 3. Exercise Library

- Pre-seeded from wger.de (one-time import into Supabase)
- Stored in `exercise_library` table with: name, category, muscles, MET value, equipment
- Users search via autocomplete when logging a workout
- Users can add custom exercises (pick intensity level + muscle group, system estimates MET)
- Users can delete their own custom exercises

### 4. Log a Workout

- Search/select exercise from the library
- Inputs: sets, reps, weight, duration (minutes)
- On save, auto-generates summary using profile + exercise data:
  - Calories burned (MET × weight in kg × duration in hrs)
  - Primary muscles targeted (from library)
  - Total volume (sets × reps × weight)
- Users can edit an existing workout (update exercises, weights, reps, etc.)
- Users can delete a workout

### 5. History Page

- **Timeline view**: chronological list, most recent first
- **Calendar view**: workouts marked on a monthly calendar
- Toggle between both views
- Each session expandable to show exercise details + summary

### 6. Responsive Design

- Mobile-first approach — gym users will primarily use their phones
- All pages must be fully functional on mobile screens
- Dashboard workout form optimized for quick input on phone

### 7. Data Privacy

- Supabase Row Level Security (RLS) on all user data
- Users can only read/write their own records

---

## Pages

| Route               | Description                                                                                        |
| ------------------- | -------------------------------------------------------------------------------------------------- |
| `/`                 | Landing page (app description + CTA for unauthenticated users; redirect to dashboard if logged in) |
| `/forgot-password`  | Password reset request form                                                                        |
| `/reset-password`   | Set new password (via Supabase magic link)                                                         |
| `/login`            | Login with email/password + Google OAuth + link to forgot password                                 |
| `/register`         | Register with email/password                                                                       |
| `/onboarding`       | Profile setup (required, one-time after registration)                                              |
| `/dashboard`        | Log workout + today's summary                                                                      |
| `/history`          | Timeline + calendar views of past workouts                                                         |
| `/settings/profile` | Edit profile (height, weight, age, gender, goal)                                                   |

---

## Database Schema

### `profiles` (extends Supabase Auth)

| Column          | Type        | Notes                                                         |
| --------------- | ----------- | ------------------------------------------------------------- |
| id              | uuid        | FK to auth.users, primary key                                 |
| height          | float       | In cm                                                         |
| weight          | float       | In kg                                                         |
| age             | int         |                                                               |
| gender          | text        | male / female / prefer_not_to_say                             |
| fitness_goal    | text        | lose_weight / build_muscle / improve_endurance / stay_healthy |
| unit_preference | text        | metric / imperial                                             |
| onboarded       | bool        | Default false, set true after onboarding                      |
| created_at      | timestamptz |                                                               |
| updated_at      | timestamptz |                                                               |

### `exercise_library` (seeded from wger.de)

| Column            | Type   | Notes                                             |
| ----------------- | ------ | ------------------------------------------------- |
| id                | serial | Primary key                                       |
| name              | text   | Exercise name                                     |
| category          | text   | e.g. Chest, Back, Legs, Cardio                    |
| primary_muscles   | text[] | Array of muscle names                             |
| secondary_muscles | text[] | Array of muscle names                             |
| met_value         | float  | Metabolic equivalent for calorie calc             |
| equipment         | text   | barbell / dumbbell / machine / bodyweight / cable |
| is_custom         | bool   | Default false, true for user-added exercises      |
| created_by        | uuid   | Null for seeded, user_id for custom               |

### `workouts` (a gym session)

| Column     | Type        | Notes                  |
| ---------- | ----------- | ---------------------- |
| id         | uuid        | Primary key            |
| user_id    | uuid        | FK to auth.users       |
| date       | date        | Workout date           |
| notes      | text        | Optional session notes |
| created_at | timestamptz |                        |

### `workout_exercises` (individual exercises within a session)

| Column          | Type        | Notes                                               |
| --------------- | ----------- | --------------------------------------------------- |
| id              | uuid        | Primary key                                         |
| workout_id      | uuid        | FK to workouts                                      |
| exercise_id     | int         | FK to exercise_library                              |
| user_id         | uuid        | FK to auth.users (denormalized for RLS performance) |
| sets            | int         |                                                     |
| reps            | int         |                                                     |
| weight          | float       | In kg                                               |
| duration_min    | float       | Duration in minutes                                 |
| calories_burned | float       | Computed on save                                    |
| total_volume    | float       | sets × reps × weight                                |
| created_at      | timestamptz |                                                     |

---

## Seed Script

A one-time Node.js script that:

1. Fetches exercises, muscles, and categories from `https://wger.de/api/v2/`
2. Maps MET values by category (strength ~3.5, cardio ~7.0, etc.)
3. Inserts into `exercise_library` table in Supabase

---

## Deployment & Infrastructure

### Docker

- Multi-stage Dockerfile (build stage + production stage)
- Docker Compose for local development
- `.dockerignore` to exclude node_modules, .next, .env

### AWS EC2

- Docker running on existing EC2 instance (t2.micro/t3.micro free tier)
- GitHub Actions: on merge to `prod` → SSH into EC2, pull new image, restart container
- Supabase remains hosted on cloud.supabase.com

### GitHub Actions Workflows

- `ci.yml` — on PR to `develop`: run linting + type checks
- `deploy.yml` — on merge to `prod`: build Docker image, deploy to EC2

### Environment Variables

```
# App (Supabase)
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
NEXT_PUBLIC_SITE_URL=              # App base URL (localhost:3000 local, production domain in prod)
SUPABASE_SERVICE_ROLE_KEY=         # Server-only, used by seed script

# AWS (GitHub Actions secrets)
AWS_EC2_HOST=
AWS_EC2_USER=
AWS_SSH_PRIVATE_KEY=
```

**Note:** Google OAuth credentials (Client ID, Client Secret) are configured directly in the Supabase dashboard under Authentication → Providers → Google. They are NOT app-level environment variables.

---

## Implementation Progress

### M0: Project Scaffolding

- [x] **T1** — Next.js 14 initialized (App Router, TypeScript, strict mode, `output: 'standalone'`)
- [x] **T2** — Tailwind CSS configured (content paths, globals.css directives)
- [x] **T3** — ESLint (Airbnb), Prettier, Husky + lint-staged configured
- [x] **T4** — All production and dev dependencies installed
- [ ] **T5** — Folder structure
- [ ] **T6** — Supabase client setup
- [ ] **T7** — TypeScript database types
- [ ] **T8** — SQL migrations
- [ ] **T9** — Environment & config files
- [ ] **T10** — Docker setup
- [ ] **T11** — CI/CD pipelines
- [ ] **T12** — Health check & testing setup
- [ ] **T13** — Final verification
