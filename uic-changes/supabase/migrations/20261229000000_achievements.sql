-- Additive: admin-curated student achievements. Names/avatars are copied here
-- so the public never needs access to profiles, emails or user ids.
create table if not exists public.achievements (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete restrict,
  rank int check (rank between 1 and 5),
  student_name text not null check (char_length(trim(student_name)) > 0),
  avatar_url text check (avatar_url ~* '^https?://'),
  project_name text not null check (char_length(trim(project_name)) > 0),
  description text not null default '',
  thumbnail_url text check (thumbnail_url ~* '^https?://'),
  live_url text check (live_url ~* '^https?://'),
  repo_url text check (repo_url ~* '^https?://'),
  published boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index if not exists achievements_event_rank
  on public.achievements (event_id, rank) where published;
alter table public.achievements enable row level security;
create policy achievements_read on public.achievements
  for select using (published or public.is_admin());
create policy achievements_admin on public.achievements
  for all using (public.is_admin()) with check (public.is_admin());
grant select on public.achievements to anon, authenticated;
grant insert, update, delete on public.achievements to authenticated;
