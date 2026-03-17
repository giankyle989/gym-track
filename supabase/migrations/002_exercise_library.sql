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
