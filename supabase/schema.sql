-- Run in Supabase > SQL Editor > New query
create table if not exists public.daily_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  log_date date not null,
  sleep_time time, wake_time time, sleep_hours numeric, breakfast_time time,
  pending_tasks text, cleaning boolean default false, clothes boolean default false, dishes boolean default false, chores_notes text,
  lunch_time time, gym boolean default false, gym_notes text,
  badminton boolean default false, badminton_end time, badminton_notes text, dinner_time time,
  home_time time, family_issue boolean default false, family_note text,
  anger boolean default false, anger_note text, sadness boolean default false, sadness_note text,
  porn_clean boolean,
  tomorrow_tasks text, tomorrow_notes text,
  custom_data jsonb not null default '{}',
  created_at timestamptz default now(), updated_at timestamptz default now(),
  unique (user_id, log_date)
);
create table if not exists public.custom_fields (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null, field_type text not null default 'text', active boolean not null default true,
  created_at timestamptz default now()
);
create table if not exists public.user_settings (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  targets jsonb not null default '{}', model text default 'nvidia/nemotron-3.5-lightning-30b-a3b',
  notifications boolean default false, updated_at timestamptz default now()
);
alter table public.daily_logs enable row level security;
alter table public.custom_fields enable row level security;
alter table public.user_settings enable row level security;
do $$ declare t text; begin
  foreach t in array array['daily_logs','custom_fields','user_settings'] loop
    execute format('drop policy if exists "own_%1$s" on public.%1$s', t);
    execute format('create policy "own_%1$s" on public.%1$s for all using (auth.uid() = user_id) with check (auth.uid() = user_id)', t);
  end loop;
end $$;

-- If you already ran an older version of this script, run this too:
alter table public.daily_logs add column if not exists tomorrow_tasks text;
alter table public.daily_logs add column if not exists tomorrow_notes text;
notify pgrst, 'reload schema';
