# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

GymTrack — a personal fitness tracking web app. See `PRD.md` for full product requirements.

## Tech Stack

- Next.js 14 (App Router) + TypeScript (strict mode)
- Supabase (PostgreSQL + Auth + RLS)
- Tailwind CSS
- Docker + Docker Compose
- GitHub Actions CI/CD
- npm as package manager

## Commands

```bash
# Install dependencies
npm install

# Development
npm run dev              # Start Next.js dev server
docker compose up        # Start local environment via Docker

# Testing
npm test                 # Run all tests
npm test -- --watch      # Watch mode
npm test -- <path>       # Run a single test file

# Linting & Formatting
npm run lint             # ESLint (Airbnb rules)
npm run format           # Prettier
npm run type-check       # TypeScript strict checks

# Database
npm run seed             # One-time seed exercise_library from wger.de

# Docker
docker compose build     # Build image
docker compose up -d     # Run in background

# Deployment (handled by GitHub Actions on merge to prod)
```

## Coding Conventions

### TypeScript

- Strict mode enabled — no `any` types, strict null checks
- Use interfaces over types where possible
- Explicit return types on all functions

### Style & Linting

- ESLint with Airbnb rules
- Prettier for formatting
- Run lint + format before every commit (enforced via pre-commit hook)

### Commit Messages

- Follow Conventional Commits: `feat:`, `fix:`, `chore:`, `docs:`, `test:`, `refactor:`
- Example: `feat: add workout logging form with calorie calculation`

### Principles

- **TDD**: Write tests first, then implementation. All new features and bug fixes must have tests.
- **SOLID**: Single responsibility for components and functions. Depend on abstractions (interfaces), not concretions.
- **DRY**: Extract shared logic into reusable utilities or hooks. Do not duplicate code across components.

### File Naming

- Components: `PascalCase.tsx` (e.g., `WorkoutForm.tsx`)
- Utilities/hooks: `camelCase.ts` (e.g., `useWorkout.ts`, `calculateCalories.ts`)
- Test files: colocated as `*.test.ts` or `*.test.tsx`

### Git Workflow

- Branches: `develop` (active dev), `prod` (production)
- Feature branches → PR into `develop`
- Merge `develop` → `prod` triggers deploy to AWS EC2

## MCP Tools

This project uses the following MCP servers (configured in `.mcp.json`):

- **sequential-thinking**: Use for complex multi-step reasoning and architectural decisions
- **context7**: Use to fetch up-to-date documentation for Next.js, Supabase, Tailwind, and other libraries
- **shrimp-task-manager**: Use to break down features into tasks, track progress, and manage implementation order

## Architecture Notes

- All database access goes through Supabase client — no direct SQL from components
- Row Level Security (RLS) enforced on all tables — never bypass it
- Calorie calculation: `MET × weight(kg) × duration(hrs)` — computed server-side on save
- Exercise library is read from `exercise_library` table, seeded once from wger.de
- Auth flow: Register → Onboarding (profile setup, required) → Dashboard
- Two environments only: local (`localhost:3000`) and production (AWS EC2)
