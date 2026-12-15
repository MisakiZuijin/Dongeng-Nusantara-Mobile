-- Dongeng Nusantara: Core Schema with Strict Row Level Security (RLS)
-- Follows Supabase Postgres Best Practices (indexed FKs, (select auth.uid()), TO role clauses, USING + WITH CHECK)

create table if not exists public.parent_accounts (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.child_profiles (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  age_bracket text not null check (age_bracket in ('3-5', '6-8', '9-12')),
  age_years smallint not null default 6 check (age_years between 1 and 15),
  avatar_key text not null default 'kancil' check (avatar_key in ('kancil', 'cendrawasih', 'komodo', 'jalak')),
  reading_level smallint not null default 1 check (reading_level >= 1),
  streak_count integer not null default 0 check (streak_count >= 0),
  last_read_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id)
);

create table if not exists public.stories (
  id text primary key,
  slug text not null unique,
  title text not null,
  island text not null,
  province text not null,
  duration_minutes smallint not null check (duration_minutes > 0),
  age_min smallint not null check (age_min >= 0),
  age_max smallint not null check (age_max >= age_min),
  is_interactive boolean not null default true,
  is_featured boolean not null default false,
  narrator_name text not null,
  synopsis text not null,
  moral_message text not null,
  artwork_key text not null,
  total_pages smallint not null default 1 check (total_pages >= 1),
  sort_order smallint not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.story_pages (
  id text primary key,
  story_id text not null references public.stories(id) on delete cascade,
  page_number smallint not null check (page_number >= 1),
  artwork_key text not null,
  text text not null,
  highlight_phrase text not null default '',
  ambient_theme text,
  camera_preset text,
  scene_actor text,
  tap_cue jsonb,
  unique (story_id, page_number)
);

create table if not exists public.reading_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  profile_id text not null,
  story_id text not null references public.stories(id) on delete cascade,
  current_page smallint not null default 1 check (current_page >= 1),
  total_pages smallint not null default 1 check (total_pages >= 1),
  is_favorite boolean not null default false,
  is_completed boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (profile_id, story_id),
  constraint reading_progress_profile_owner_fk
    foreign key (profile_id, user_id)
    references public.child_profiles (id, user_id)
    on delete cascade
);

create table if not exists public.bedtime_tracks (
  id text primary key,
  title text not null,
  category text not null,
  description text not null,
  duration_seconds integer not null check (duration_seconds > 0),
  artwork_key text not null,
  audio_key text not null,
  sort_order smallint not null default 0
);

create index if not exists child_profiles_user_id_idx on public.child_profiles (user_id);
create index if not exists story_pages_story_id_idx on public.story_pages (story_id);
create index if not exists reading_progress_user_id_idx on public.reading_progress (user_id);
create index if not exists reading_progress_story_id_idx on public.reading_progress (story_id);
create index if not exists reading_progress_profile_user_idx on public.reading_progress (profile_id, user_id);

grant select on public.stories, public.story_pages, public.bedtime_tracks to anon, authenticated;
grant select, insert, update, delete on public.parent_accounts, public.child_profiles, public.reading_progress to authenticated;

alter table public.parent_accounts enable row level security;
alter table public.child_profiles enable row level security;
alter table public.stories enable row level security;
alter table public.story_pages enable row level security;
alter table public.reading_progress enable row level security;
alter table public.bedtime_tracks enable row level security;

create policy "parent_accounts_select_own"
  on public.parent_accounts for select to authenticated
  using ((select auth.uid()) = id);
create policy "parent_accounts_insert_own"
  on public.parent_accounts for insert to authenticated
  with check ((select auth.uid()) = id);
create policy "parent_accounts_update_own"
  on public.parent_accounts for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);
create policy "parent_accounts_delete_own"
  on public.parent_accounts for delete to authenticated
  using ((select auth.uid()) = id);

create policy "child_profiles_select_own"
  on public.child_profiles for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "child_profiles_insert_own"
  on public.child_profiles for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "child_profiles_update_own"
  on public.child_profiles for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "child_profiles_delete_own"
  on public.child_profiles for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "reading_progress_select_own"
  on public.reading_progress for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "reading_progress_insert_own"
  on public.reading_progress for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "reading_progress_update_own"
  on public.reading_progress for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "reading_progress_delete_own"
  on public.reading_progress for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "stories_public_read"
  on public.stories for select to anon, authenticated
  using (true);
create policy "story_pages_public_read"
  on public.story_pages for select to anon, authenticated
  using (true);
create policy "bedtime_tracks_public_read"
  on public.bedtime_tracks for select to anon, authenticated
  using (true);
