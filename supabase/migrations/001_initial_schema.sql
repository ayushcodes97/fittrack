-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ============================================================================
-- profiles — user account + settings
-- ============================================================================
create table profiles (
  id uuid references auth.users not null primary key,
  email text,
  name text,
  age integer,
  gender text check (gender in ('male', 'female', 'other')),
  height_cm numeric,
  weight_kg numeric,
  target_weight_kg numeric,
  goal text check (goal in ('lose', 'maintain', 'gain')) default 'lose',
  calorie_target integer default 0,
  protein_target integer default 0,
  water_target integer default 0,
  units text check (units in ('metric', 'imperial')) default 'metric',
  accent text default '#17795c',
  notifications jsonb default '{"meals": true, "water": true, "weekly": false}'::jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ============================================================================
-- foods — public nutrition database (curated, verified)
-- ============================================================================
create table foods (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  category text not null,
  serving_label text not null,
  serving_grams numeric not null default 100,
  calories_per_100g numeric not null default 0,
  protein_per_100g numeric not null default 0,
  carbs_per_100g numeric not null default 0,
  fat_per_100g numeric not null default 0,
  fiber_per_100g numeric default 0,
  sugar_per_100g numeric default 0,
  preparation_state text check (preparation_state in ('raw', 'cooked')) default 'cooked',
  data_source text default 'IFCT',
  verification_status text check (verification_status in ('verified', 'pending', 'user_created')) default 'verified',
  is_public boolean default true,
  created_by uuid references auth.users,
  created_at timestamptz default now()
);

create index idx_foods_category on foods(category);
create index idx_foods_name on foods(name);
create index idx_foods_public on foods(is_public);

-- ============================================================================
-- food_aliases — Hindi / Hinglish / English search aliases
-- ============================================================================
create table food_aliases (
  id uuid primary key default uuid_generate_v4(),
  alias text not null unique,
  food_id uuid references foods(id) on delete cascade not null,
  created_at timestamptz default now()
);

create index idx_food_aliases_alias on food_aliases(alias);

-- ============================================================================
-- recipes — user-created recipes
-- ============================================================================
create table recipes (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users not null,
  name text not null,
  description text,
  ingredients jsonb default '[]'::jsonb,
  servings integer default 1,
  calories_per_serving numeric default 0,
  protein_per_serving numeric default 0,
  carbs_per_serving numeric default 0,
  fat_per_serving numeric default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index idx_recipes_user on recipes(user_id);

-- ============================================================================
-- meal_entries — user's logged meals
-- ============================================================================
create table meal_entries (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users not null,
  food_id uuid references foods(id),
  recipe_id uuid references recipes(id),
  meal_type text check (meal_type in ('breakfast', 'lunch', 'dinner', 'snacks')) not null,
  date date not null,
  servings numeric not null default 1,
  consumed_at timestamptz default now()
);

create index idx_meal_entries_user_date on meal_entries(user_id, date);
create index idx_meal_entries_user on meal_entries(user_id);

-- ============================================================================
-- workouts — workout sessions
-- ============================================================================
create table workouts (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users not null,
  name text not null,
  date date not null,
  duration_minutes integer default 0,
  completed boolean default false,
  created_at timestamptz default now()
);

create index idx_workouts_user_date on workouts(user_id, date);

-- ============================================================================
-- workout_sets — individual sets (Hevy-style)
-- ============================================================================
create table workout_sets (
  id uuid primary key default uuid_generate_v4(),
  workout_id uuid references workouts(id) on delete cascade not null,
  exercise_id text not null,
  exercise_name text not null,
  muscle_group text not null,
  set_number integer not null default 1,
  weight_kg numeric default 0,
  reps integer default 0,
  rpe integer,
  rest_seconds integer,
  completed boolean default false,
  created_at timestamptz default now()
);

create index idx_workout_sets_workout on workout_sets(workout_id);
create index idx_workout_sets_exercise on workout_sets(exercise_id);

-- ============================================================================
-- weight_logs — body weight tracking
-- ============================================================================
create table weight_logs (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users not null,
  date date not null,
  weight_kg numeric not null,
  created_at timestamptz default now()
);

create unique index idx_weight_logs_user_date on weight_logs(user_id, date);

-- ============================================================================
-- body_measurements — chest, waist, hips, arms, thighs
-- ============================================================================
create table body_measurements (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users not null,
  date date not null,
  chest_cm numeric,
  waist_cm numeric,
  hips_cm numeric,
  biceps_cm numeric,
  thighs_cm numeric,
  neck_cm numeric,
  created_at timestamptz default now()
);

create index idx_body_measurements_user_date on body_measurements(user_id, date);

-- ============================================================================
-- water_logs — daily hydration
-- ============================================================================
create table water_logs (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users not null,
  date date not null,
  amount_ml integer not null,
  time text not null,
  created_at timestamptz default now()
);

create index idx_water_logs_user_date on water_logs(user_id, date);

-- ============================================================================
-- sync_logs — localStorage → cloud migration tracking
-- ============================================================================
create table sync_logs (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users not null,
  status text check (status in ('pending', 'completed', 'failed')) default 'pending',
  records_synced integer default 0,
  error text,
  created_at timestamptz default now()
);

-- ============================================================================
-- Row Level Security
-- ============================================================================
alter table profiles enable row level security;
alter table foods enable row level security;
alter table food_aliases enable row level security;
alter table recipes enable row level security;
alter table meal_entries enable row level security;
alter table workouts enable row level security;
alter table workout_sets enable row level security;
alter table weight_logs enable row level security;
alter table body_measurements enable row level security;
alter table water_logs enable row level security;
alter table sync_logs enable row level security;

-- Profiles: users can only see/edit their own
create policy profiles_select on profiles for select using (auth.uid() = id);
create policy profiles_insert on profiles for insert with check (auth.uid() = id);
create policy profiles_update on profiles for update using (auth.uid() = id);
create policy profiles_delete on profiles for delete using (auth.uid() = id);

-- Foods: public read, owner write for user-created
create policy foods_select_public on foods for select using (is_public = true);
create policy foods_insert_owner on foods for insert with check (auth.uid() = created_by);
create policy foods_update_owner on foods for update using (auth.uid() = created_by);
create policy foods_delete_owner on foods for delete using (auth.uid() = created_by);

-- Food aliases: read all
create policy food_aliases_select on food_aliases for select using (true);

-- Recipes: owner only
create policy recipes_select_owner on recipes for select using (auth.uid() = user_id);
create policy recipes_insert_owner on recipes for insert with check (auth.uid() = user_id);
create policy recipes_update_owner on recipes for update using (auth.uid() = user_id);
create policy recipes_delete_owner on recipes for delete using (auth.uid() = user_id);

-- Meal entries: owner only
create policy meal_entries_select_owner on meal_entries for select using (auth.uid() = user_id);
create policy meal_entries_insert_owner on meal_entries for insert with check (auth.uid() = user_id);
create policy meal_entries_update_owner on meal_entries for update using (auth.uid() = user_id);
create policy meal_entries_delete_owner on meal_entries for delete using (auth.uid() = user_id);

-- Workouts: owner only
create policy workouts_select_owner on workouts for select using (auth.uid() = user_id);
create policy workouts_insert_owner on workouts for insert with check (auth.uid() = user_id);
create policy workouts_update_owner on workouts for update using (auth.uid() = user_id);
create policy workouts_delete_owner on workouts for delete using (auth.uid() = user_id);

-- Workout sets: owner only (via workout)
create policy workout_sets_select_owner on workout_sets for select using (
  exists (select 1 from workouts where workouts.id = workout_sets.workout_id and workouts.user_id = auth.uid())
);
create policy workout_sets_insert_owner on workout_sets for insert with check (
  exists (select 1 from workouts where workouts.id = workout_sets.workout_id and workouts.user_id = auth.uid())
);
create policy workout_sets_update_owner on workout_sets for update using (
  exists (select 1 from workouts where workouts.id = workout_sets.workout_id and workouts.user_id = auth.uid())
);
create policy workout_sets_delete_owner on workout_sets for delete using (
  exists (select 1 from workouts where workouts.id = workout_sets.workout_id and workouts.user_id = auth.uid())
);

-- Weight logs: owner only
create policy weight_logs_select_owner on weight_logs for select using (auth.uid() = user_id);
create policy weight_logs_insert_owner on weight_logs for insert with check (auth.uid() = user_id);
create policy weight_logs_update_owner on weight_logs for update using (auth.uid() = user_id);
create policy weight_logs_delete_owner on weight_logs for delete using (auth.uid() = user_id);

-- Body measurements: owner only
create policy body_measurements_select_owner on body_measurements for select using (auth.uid() = user_id);
create policy body_measurements_insert_owner on body_measurements for insert with check (auth.uid() = user_id);
create policy body_measurements_update_owner on body_measurements for update using (auth.uid() = user_id);
create policy body_measurements_delete_owner on body_measurements for delete using (auth.uid() = user_id);

-- Water logs: owner only
create policy water_logs_select_owner on water_logs for select using (auth.uid() = user_id);
create policy water_logs_insert_owner on water_logs for insert with check (auth.uid() = user_id);
create policy water_logs_update_owner on water_logs for update using (auth.uid() = user_id);
create policy water_logs_delete_owner on water_logs for delete using (auth.uid() = user_id);

-- Sync logs: owner only
create policy sync_logs_select_owner on sync_logs for select using (auth.uid() = user_id);
create policy sync_logs_insert_owner on sync_logs for insert with check (auth.uid() = user_id);
create policy sync_logs_update_owner on sync_logs for update using (auth.uid() = user_id);

-- ============================================================================
-- Updated_at triggers
-- ============================================================================
create or replace function update_updated_at_column()
returns timestamptz as $$
begin
  return new;
end;
$$ language plpgsql;

create trigger profiles_updated_at before update on profiles
  for each row execute procedure update_updated_at_column();
create trigger recipes_updated_at before update on recipes
  for each row execute procedure update_updated_at_column();
create trigger foods_updated_at before update on foods
  for each row execute procedure update_updated_at_column();