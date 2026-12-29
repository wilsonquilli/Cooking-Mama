-- Cooking Mama schema. Passwords and sign-in live in Supabase's own auth.users table.
--
-- Row Level Security is on for every table with no policies. That blocks the public
-- Supabase key completely: only the Cooking Mama server can read or write this data.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 60),
  created_at timestamptz not null default now()
);

create table public.families (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 60),
  code text not null unique check (code ~ '^[A-Z2-9]{8}$'),
  head_id uuid references public.profiles (id) on delete set null, -- the Head of Household
  created_at timestamptz not null default now()
);

-- The server allows at most 3 families per person (see server/src/routes/families.js).
create table public.family_members (
  user_id uuid not null references public.profiles (id) on delete cascade,
  family_id uuid not null references public.families (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (user_id, family_id)
);
create index on public.family_members (family_id);

create table public.recipes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  ingredients text[] not null default '{}',
  steps jsonb not null default '[]' check (jsonb_typeof(steps) = 'array'),
  tags text[] not null default '{}',
  calories integer check (calories >= 0),
  photo_path text,
  is_public boolean not null default false,
  import_id text, -- set on recipes moved from a browser, so moving twice can't duplicate them
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, import_id)
);
create index on public.recipes (created_at desc) where is_public;

-- Which families a recipe is shared with. No rows here and not public means private.
create table public.recipe_families (
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  family_id uuid not null references public.families (id) on delete cascade,
  primary key (recipe_id, family_id)
);
create index on public.recipe_families (family_id);

create table public.saved_recipes (
  user_id uuid not null references public.profiles (id) on delete cascade,
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, recipe_id)
);
create index on public.saved_recipes (recipe_id);

-- Each family has its own meals and groceries, and each person also has personal ones.
create table public.meals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete cascade,
  family_id uuid references public.families (id) on delete cascade,
  scope_id uuid generated always as (coalesce(family_id, user_id)) stored,
  day date not null,
  type text not null check (type in ('Breakfast', 'Lunch', 'Dinner', 'Snack')),
  name text not null check (char_length(name) between 1 and 120),
  calories integer check (calories >= 0),
  recipe_id uuid references public.recipes (id) on delete set null,
  photo_path text,
  updated_at timestamptz not null default now(),
  check (num_nonnulls(user_id, family_id) = 1),
  unique (scope_id, day, type)
);
create index on public.meals (recipe_id);

create table public.groceries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete cascade,
  family_id uuid references public.families (id) on delete cascade,
  scope_id uuid generated always as (coalesce(family_id, user_id)) stored,
  name text not null check (char_length(name) between 1 and 120),
  category text not null,
  done boolean not null default false,
  created_at timestamptz not null default now(),
  check (num_nonnulls(user_id, family_id) = 1)
);
create index on public.groceries (scope_id);

-- One row per family edit, e.g. Brenda + "added Peanut Butter to Grocery List".
create table public.activity (
  id integer generated always as identity primary key,
  family_id uuid not null references public.families (id) on delete cascade,
  actor_id uuid references public.profiles (id) on delete set null,
  actor_name text not null,
  area text not null check (area in ('family', 'recipes', 'meals', 'groceries')),
  item_id uuid,
  message text not null,
  created_at timestamptz not null default now()
);
create index on public.activity (family_id, area, id desc);
create index on public.activity (item_id, id desc);

create table public.activity_seen (
  user_id uuid not null references public.profiles (id) on delete cascade,
  family_id uuid not null references public.families (id) on delete cascade,
  area text not null,
  last_id integer not null,
  primary key (user_id, family_id, area)
);
create index on public.activity_seen (family_id);

-- Nutrition is always private to one person, even inside a family.
create table public.nutrition_profiles (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  sex text check (sex in ('female', 'male')),
  birth_date date,
  height_in numeric(4, 1) check (height_in between 36 and 96),
  activity_level text check (activity_level in ('sedentary', 'light', 'moderate', 'very')),
  goal_weight_lb numeric(5, 1) check (goal_weight_lb between 50 and 1000),
  pace_lb_per_week numeric(2, 1) not null default 1 check (pace_lb_per_week in (0.5, 1, 1.5, 2)),
  goals jsonb not null default '{}'
);

create table public.daily_logs (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day date not null,
  calories numeric(7, 1) not null default 0 check (calories >= 0),
  protein numeric(6, 1) not null default 0 check (protein >= 0),
  carbs numeric(6, 1) not null default 0 check (carbs >= 0),
  fat numeric(6, 1) not null default 0 check (fat >= 0),
  water numeric(5, 2) not null default 0 check (water >= 0),
  steps integer not null default 0 check (steps >= 0),
  exercise integer not null default 0 check (exercise >= 0),
  sleep numeric(4, 2) not null default 0 check (sleep between 0 and 24),
  weight numeric(5, 1) check (weight between 50 and 1000),
  primary key (user_id, day)
);

-- Every new sign-up gets a profile, using the name typed on the Sign Up form.
create function public.create_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, left(coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
    nullif(split_part(new.email, '@', 1), ''),
    'Cook'), 60));
  return new;
end $$;

create trigger create_profile after insert on auth.users
  for each row execute function public.create_profile();

-- However someone leaves (by choice, removed, or account deleted): stop sharing their recipes
-- with that family, then delete the family if it is empty, or make the longest-standing member
-- the new Head of Household if the old one left.
create function public.after_member_left() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- Two people leaving at once take turns, so the last one out always sees an empty family.
  perform 1 from public.families where id = old.family_id for update;
  delete from public.recipe_families rf using public.recipes r
    where r.id = rf.recipe_id and r.owner_id = old.user_id and rf.family_id = old.family_id;
  if not exists (select 1 from public.family_members where family_id = old.family_id) then
    delete from public.families where id = old.family_id;
  else
    update public.families set head_id = (
      select user_id from public.family_members
      where family_id = old.family_id order by joined_at, user_id limit 1)
    where id = old.family_id and (head_id is null or head_id = old.user_id);
  end if;
  return null;
end $$;

create trigger after_member_left after delete on public.family_members
  for each row execute function public.after_member_left();

revoke execute on function public.create_profile() from public;
revoke execute on function public.after_member_left() from public;

alter table public.profiles enable row level security;
alter table public.families enable row level security;
alter table public.family_members enable row level security;
alter table public.recipes enable row level security;
alter table public.recipe_families enable row level security;
alter table public.saved_recipes enable row level security;
alter table public.meals enable row level security;
alter table public.groceries enable row level security;
alter table public.activity enable row level security;
alter table public.activity_seen enable row level security;
alter table public.nutrition_profiles enable row level security;
alter table public.daily_logs enable row level security;
