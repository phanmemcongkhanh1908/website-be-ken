-- BÉ KEN CMS 2.3 — Supabase schema (includes background music)
-- Run in Supabase SQL Editor. Do not expose service_role in frontend.
create extension if not exists pgcrypto;

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_ken_admin()
returns boolean language sql stable security definer
set search_path = public
as $$
  select exists(select 1 from public.admin_users where user_id = auth.uid());
$$;

revoke all on function public.is_ken_admin() from public;
grant execute on function public.is_ken_admin() to authenticated, anon;

create table if not exists public.media_assets (
  id uuid primary key default gen_random_uuid(),
  media_type text not null check (media_type in ('image','video')),
  title text not null,
  caption text not null default '',
  day_label text not null default '',
  milestone_date date,
  sort_order integer not null default 0,
  show_timeline boolean not null default false,
  is_published boolean not null default true,
  storage_path text not null unique,
  public_url text not null,
  content_type text,
  file_size bigint,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists media_assets_public_order_idx
on public.media_assets(is_published, sort_order, milestone_date, created_at);
create index if not exists media_assets_type_idx on public.media_assets(media_type);

alter table public.admin_users enable row level security;
alter table public.media_assets enable row level security;

drop policy if exists "admin users can read own admin row" on public.admin_users;
create policy "admin users can read own admin row" on public.admin_users
for select to authenticated using (user_id = auth.uid());

drop policy if exists "public read published media" on public.media_assets;
create policy "public read published media" on public.media_assets
for select to anon, authenticated using (is_published = true or public.is_ken_admin());

drop policy if exists "admin insert media" on public.media_assets;
create policy "admin insert media" on public.media_assets
for insert to authenticated with check (public.is_ken_admin());

drop policy if exists "admin update media" on public.media_assets;
create policy "admin update media" on public.media_assets
for update to authenticated using (public.is_ken_admin()) with check (public.is_ken_admin());

drop policy if exists "admin delete media" on public.media_assets;
create policy "admin delete media" on public.media_assets
for delete to authenticated using (public.is_ken_admin());

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('ken-media','ken-media',true,52428800,
 array['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm','video/quicktime'])
on conflict (id) do update set public=true,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;

drop policy if exists "public read ken media" on storage.objects;
create policy "public read ken media" on storage.objects
for select to anon, authenticated using (bucket_id='ken-media');

drop policy if exists "admin upload ken media" on storage.objects;
create policy "admin upload ken media" on storage.objects
for insert to authenticated with check (bucket_id='ken-media' and public.is_ken_admin());

drop policy if exists "admin update ken media" on storage.objects;
create policy "admin update ken media" on storage.objects
for update to authenticated using (bucket_id='ken-media' and public.is_ken_admin())
with check (bucket_id='ken-media' and public.is_ken_admin());

drop policy if exists "admin delete ken media" on storage.objects;
create policy "admin delete ken media" on storage.objects
for delete to authenticated using (bucket_id='ken-media' and public.is_ken_admin());

-- After creating the family admin account in Authentication > Users:
-- insert into public.admin_users(user_id) values ('AUTH-USER-UUID-HERE');
-- Note: public signup should be disabled unless intentionally required.


-- Background music playlist (v2.3)
create table if not exists public.music_tracks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  artist text not null default '',
  sort_order integer not null default 0,
  is_published boolean not null default true,
  storage_path text not null unique,
  public_url text not null,
  content_type text,
  file_size bigint,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists music_tracks_public_order_idx
on public.music_tracks(is_published, sort_order, created_at);
alter table public.music_tracks enable row level security;

drop policy if exists "public read published music" on public.music_tracks;
create policy "public read published music" on public.music_tracks
for select to anon, authenticated using (is_published = true or public.is_ken_admin());

drop policy if exists "admin insert music" on public.music_tracks;
create policy "admin insert music" on public.music_tracks
for insert to authenticated with check (public.is_ken_admin());

drop policy if exists "admin update music" on public.music_tracks;
create policy "admin update music" on public.music_tracks
for update to authenticated using (public.is_ken_admin()) with check (public.is_ken_admin());

drop policy if exists "admin delete music" on public.music_tracks;
create policy "admin delete music" on public.music_tracks
for delete to authenticated using (public.is_ken_admin());

-- Allow audio uploads to the existing public bucket (50 MB maximum).
update storage.buckets set public=true, file_size_limit=52428800,
 allowed_mime_types=array['image/jpeg','image/png','image/webp','image/gif',
 'video/mp4','video/webm','video/quicktime','audio/mpeg','audio/mp4',
 'audio/aac','audio/ogg','audio/wav','audio/webm','audio/x-m4a']
where id='ken-media';


-- v2.5: homepage hero/banner slideshow. Reuses public images already stored in media_assets.
create table if not exists public.hero_slides (
 id uuid primary key default gen_random_uuid(),
 media_asset_id uuid references public.media_assets(id) on delete set null,
 title text not null default '',
 image_url text not null,
 sort_order integer not null default 0,
 is_active boolean not null default true,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists hero_slides_active_order_idx on public.hero_slides(is_active, sort_order, created_at);
alter table public.hero_slides enable row level security;
drop policy if exists "public read active hero slides" on public.hero_slides;
create policy "public read active hero slides" on public.hero_slides for select to anon, authenticated using (is_active = true or public.is_ken_admin());
drop policy if exists "admin insert hero slides" on public.hero_slides;
create policy "admin insert hero slides" on public.hero_slides for insert to authenticated with check (public.is_ken_admin());
drop policy if exists "admin update hero slides" on public.hero_slides;
create policy "admin update hero slides" on public.hero_slides for update to authenticated using (public.is_ken_admin()) with check (public.is_ken_admin());
drop policy if exists "admin delete hero slides" on public.hero_slides;
create policy "admin delete hero slides" on public.hero_slides for delete to authenticated using (public.is_ken_admin());
