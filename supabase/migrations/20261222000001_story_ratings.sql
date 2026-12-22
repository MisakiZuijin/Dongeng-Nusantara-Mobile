-- One rating per child profile and story. Raw ratings remain private; only aggregates are public.
create table if not exists public.story_ratings (
  user_id uuid not null references auth.users(id) on delete cascade,
  profile_id text not null,
  story_id text not null references public.stories(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  updated_at timestamptz not null default now(),
  primary key (profile_id, story_id),
  constraint story_ratings_profile_owner_fk
    foreign key (profile_id, user_id)
    references public.child_profiles (id, user_id)
    on delete cascade
);

create index if not exists story_ratings_story_id_idx on public.story_ratings (story_id);
grant insert, update, delete on public.story_ratings to authenticated;
alter table public.story_ratings enable row level security;

create policy "story_ratings_insert_own"
  on public.story_ratings for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "story_ratings_update_own"
  on public.story_ratings for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "story_ratings_delete_own"
  on public.story_ratings for delete to authenticated
  using ((select auth.uid()) = user_id);

create or replace view public.story_rating_summaries
with (security_invoker = false) as
  select story_id,
         round(avg(rating)::numeric, 1) as average_rating,
         count(*)::integer as rating_count
  from public.story_ratings
  group by story_id;

grant select on public.story_rating_summaries to anon, authenticated;
