CREATE TABLE public.workout_exercises (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workout_id UUID NOT NULL REFERENCES public.workouts(id) ON DELETE CASCADE,
  exercise_id INT NOT NULL REFERENCES public.exercise_library(id),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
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
