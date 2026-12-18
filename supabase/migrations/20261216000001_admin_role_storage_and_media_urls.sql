-- 1. Dedicated Admin Role Table (server-managed; authenticated users can ONLY read their own row)
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  granted_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;
revoke all on public.admin_users from anon, authenticated;
grant select on public.admin_users to authenticated;

create policy "admin_users_select_own"
  on public.admin_users for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- 2. Audio & Media Asset Registry Table (BGM, SFX, Lullaby, Narration)
create table if not exists public.audio_assets (
  key text primary key,
  category text not null check (category in ('bgm', 'sfx', 'lullaby', 'narration')),
  label text not null,
  storage_path text not null,
  public_url text not null,
  mime_type text not null default 'audio/wav',
  size_bytes integer check (size_bytes is null or size_bytes >= 0),
  created_at timestamptz not null default now()
);

alter table public.audio_assets enable row level security;
grant select on public.audio_assets to anon, authenticated;
grant insert, update, delete on public.audio_assets to authenticated;

create policy "audio_assets_public_read"
  on public.audio_assets for select
  to anon, authenticated
  using (true);

create policy "audio_assets_admin_insert"
  on public.audio_assets for insert
  to authenticated
  with check (exists (select 1 from public.admin_users where user_id = (select auth.uid())));

create policy "audio_assets_admin_update"
  on public.audio_assets for update
  to authenticated
  using (exists (select 1 from public.admin_users where user_id = (select auth.uid())))
  with check (exists (select 1 from public.admin_users where user_id = (select auth.uid())));

create policy "audio_assets_admin_delete"
  on public.audio_assets for delete
  to authenticated
  using (exists (select 1 from public.admin_users where user_id = (select auth.uid())));

-- 3. Extend stories, story_pages, bedtime_tracks with cloud media URLs
alter table public.stories
  add column if not exists cover_image_url text,
  add column if not exists bgm_key text not null default 'bgm_timun_mas',
  add column if not exists bgm_audio_url text;

alter table public.story_pages
  add column if not exists image_url text,
  add column if not exists cue_image_url text,
  add column if not exists narration_audio_url text;

alter table public.bedtime_tracks
  add column if not exists cover_image_url text,
  add column if not exists audio_url text;

-- 4. Grant Admin CRUD on catalog tables (guarded strictly by RLS)
grant insert, update, delete on public.stories, public.story_pages, public.bedtime_tracks to authenticated;

create policy "stories_admin_insert"
  on public.stories for insert
  to authenticated
  with check (exists (select 1 from public.admin_users where user_id = (select auth.uid())));

create policy "stories_admin_update"
  on public.stories for update
  to authenticated
  using (exists (select 1 from public.admin_users where user_id = (select auth.uid())))
  with check (exists (select 1 from public.admin_users where user_id = (select auth.uid())));

create policy "stories_admin_delete"
  on public.stories for delete
  to authenticated
  using (exists (select 1 from public.admin_users where user_id = (select auth.uid())));

create policy "story_pages_admin_insert"
  on public.story_pages for insert
  to authenticated
  with check (exists (select 1 from public.admin_users where user_id = (select auth.uid())));

create policy "story_pages_admin_update"
  on public.story_pages for update
  to authenticated
  using (exists (select 1 from public.admin_users where user_id = (select auth.uid())))
  with check (exists (select 1 from public.admin_users where user_id = (select auth.uid())));

create policy "story_pages_admin_delete"
  on public.story_pages for delete
  to authenticated
  using (exists (select 1 from public.admin_users where user_id = (select auth.uid())));

create policy "bedtime_tracks_admin_insert"
  on public.bedtime_tracks for insert
  to authenticated
  with check (exists (select 1 from public.admin_users where user_id = (select auth.uid())));

create policy "bedtime_tracks_admin_update"
  on public.bedtime_tracks for update
  to authenticated
  using (exists (select 1 from public.admin_users where user_id = (select auth.uid())))
  with check (exists (select 1 from public.admin_users where user_id = (select auth.uid())));

create policy "bedtime_tracks_admin_delete"
  on public.bedtime_tracks for delete
  to authenticated
  using (exists (select 1 from public.admin_users where user_id = (select auth.uid())));

-- 5. Create public Storage bucket `story-media`
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'story-media',
  'story-media',
  true,
  20971520,
  array[
    'image/jpeg',
    'image/png',
    'image/webp',
    'audio/mpeg',
    'audio/mp3',
    'audio/wav',
    'audio/x-wav',
    'audio/wave',
    'audio/mp4',
    'audio/m4a',
    'audio/aac',
    'audio/ogg'
  ]
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Storage RLS Policies (SELECT + INSERT + UPDATE + DELETE)
create policy "story_media_public_read"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'story-media');

create policy "story_media_admin_insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'story-media'
    and exists (select 1 from public.admin_users where user_id = (select auth.uid()))
  );

create policy "story_media_admin_update"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'story-media'
    and exists (select 1 from public.admin_users where user_id = (select auth.uid()))
  )
  with check (
    bucket_id = 'story-media'
    and exists (select 1 from public.admin_users where user_id = (select auth.uid()))
  );

create policy "story_media_admin_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'story-media'
    and exists (select 1 from public.admin_users where user_id = (select auth.uid()))
  );
