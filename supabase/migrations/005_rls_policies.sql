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
