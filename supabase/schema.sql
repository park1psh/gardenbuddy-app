-- GardenBuddy community feed. Run once in Supabase Dashboard > SQL Editor.
create table if not exists public.community_posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null check (category in ('재배 질문', '수확 자랑', '정보 공유')),
  title text not null check (char_length(title) between 1 and 120),
  content text not null default '' check (char_length(content) <= 3000),
  author text not null default '가드너',
  region text not null default '양평',
  comments integer not null default 0,
  image_url text,
  created_at timestamptz not null default now()
);

alter table public.community_posts add column if not exists image_url text;

create index if not exists community_posts_created_at_idx
  on public.community_posts (created_at desc);

alter table public.community_posts enable row level security;
grant select, insert, delete on public.community_posts to authenticated;

drop policy if exists "Signed-in gardeners can read posts" on public.community_posts;
create policy "Signed-in gardeners can read posts"
  on public.community_posts for select to authenticated using (true);

drop policy if exists "Gardeners can create their own posts" on public.community_posts;
create policy "Gardeners can create their own posts"
  on public.community_posts for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Gardeners can delete their own posts" on public.community_posts;
create policy "Gardeners can delete their own posts"
  on public.community_posts for delete to authenticated
  using (auth.uid() = user_id);

create table if not exists public.community_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  author text not null default '가드너',
  content text not null check (char_length(content) between 1 and 1000),
  created_at timestamptz not null default now()
);

create index if not exists community_comments_post_created_idx
  on public.community_comments (post_id, created_at asc);

alter table public.community_comments enable row level security;
grant select, insert, delete on public.community_comments to authenticated;

drop policy if exists "Signed-in gardeners can read comments" on public.community_comments;
create policy "Signed-in gardeners can read comments"
  on public.community_comments for select to authenticated using (true);

drop policy if exists "Gardeners can create their own comments" on public.community_comments;
create policy "Gardeners can create their own comments"
  on public.community_comments for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Gardeners can delete their own comments" on public.community_comments;
create policy "Gardeners can delete their own comments"
  on public.community_comments for delete to authenticated
  using (auth.uid() = user_id);

create or replace function public.update_community_comment_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (TG_OP = 'INSERT') then
    update public.community_posts set comments = comments + 1 where id = new.post_id;
    return new;
  end if;
  update public.community_posts set comments = greatest(0, comments - 1) where id = old.post_id;
  return old;
end;
$$;

drop trigger if exists community_comment_count_trigger on public.community_comments;
create trigger community_comment_count_trigger
after insert or delete on public.community_comments
for each row execute function public.update_community_comment_count();

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('community-photos', 'community-photos', true, 6291456, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = excluded.public;

drop policy if exists "Community photos are viewable" on storage.objects;
create policy "Community photos are viewable"
  on storage.objects for select to public
  using (bucket_id = 'community-photos');

drop policy if exists "Gardeners can upload their own community photos" on storage.objects;
create policy "Gardeners can upload their own community photos"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'community-photos' and auth.uid()::text = (storage.foldername(name))[1]);

drop policy if exists "Gardeners can delete their own community photos" on storage.objects;
create policy "Gardeners can delete their own community photos"
  on storage.objects for delete to authenticated
  using (bucket_id = 'community-photos' and auth.uid()::text = (storage.foldername(name))[1]);

create table if not exists public.garden_leaderboard (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '가드너',
  region text not null default '양평군',
  harvest_kg numeric(8, 1) not null default 0 check (harvest_kg >= 0),
  tasks_completed integer not null default 0 check (tasks_completed >= 0),
  growth_photos integer not null default 0 check (growth_photos >= 0),
  crops_registered integer not null default 0 check (crops_registered >= 0),
  updated_at timestamptz not null default now()
);

alter table public.garden_leaderboard add column if not exists crops_registered integer not null default 0 check (crops_registered >= 0);

alter table public.garden_leaderboard enable row level security;
grant select, insert, update on public.garden_leaderboard to authenticated;

drop policy if exists "Gardeners can read the leaderboard" on public.garden_leaderboard;
create policy "Gardeners can read the leaderboard"
  on public.garden_leaderboard for select to authenticated using (true);

drop policy if exists "Gardeners can add their leaderboard stats" on public.garden_leaderboard;
create policy "Gardeners can add their leaderboard stats"
  on public.garden_leaderboard for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Gardeners can update their leaderboard stats" on public.garden_leaderboard;
create policy "Gardeners can update their leaderboard stats"
  on public.garden_leaderboard for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create or replace view public.garden_leaderboard_scores
with (security_invoker = true)
as
select user_id, display_name, region, harvest_kg, tasks_completed, growth_photos,
  round(harvest_kg * 120 + tasks_completed * 35 + growth_photos * 25 + crops_registered * 15)::integer as points,
  updated_at
from public.garden_leaderboard;

grant select on public.garden_leaderboard_scores to authenticated;
